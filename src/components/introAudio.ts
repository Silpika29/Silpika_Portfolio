/**
 * Procedural Web Audio foley engine for the 8-scene scroll-controlled katana intro.
 * Zero external audio files, zero anime audio, low smooth master volume with limiter.
 *
 * Scroll cue map:
 *   Darkness (0.00-0.15)  -> soft wind
 *   Fire (0.15-0.70)      -> fire rumble + soft crackling, slowly louder
 *   Sword open (0.45-0.65)-> metal sliding rasp (moves ONLY when scrolling)
 *   Full sword (0.65)     -> one clear metallic "shing" (hysteresis guarded)
 *   Slash (0.70)          -> fast whoosh (hysteresis guarded)
 *   Portal (0.78-0.95)    -> rushing wind sweep
 *   Arrival (0.95-1.00)   -> smooth 2-second fade out to silence
 */

const MASTER_LEVEL = 0.28;

function createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink', seconds = 2): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'white') {
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // Paul Kellet's warm pink-noise approximation
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
    b6 = white * 0.115926;
  }
  return buffer;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export class IntroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private fireGain: GainNode | null = null;
  private fireFilter: BiquadFilterNode | null = null;

  private metalGain: GainNode | null = null;
  private metalFilter: BiquadFilterNode | null = null;

  private portalGain: GainNode | null = null;
  private portalFilter: BiquadFilterNode | null = null;

  private whiteBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;

  private started = false;
  private muted = false;
  private stoppedForArrival = false;
  private tabHidden = false;

  private lastP = 0;
  private lastTime = 0;
  private crackleTimer: number | null = null;
  private fireCrackleAmount = 0;

  // One-shot hysteresis & cooldown guards (prevents repeated or overlapping triggers)
  private shingArmed = true;
  private lastShingMs = 0;
  private slashArmed = true;
  private lastSlashMs = 0;

  public start(): void {
    if (this.started && this.ctx) {
      this.stoppedForArrival = false;
      if (this.ctx.state === 'suspended' && !this.tabHidden && !this.muted) {
        void this.ctx.resume();
      }
      this.applyMasterGain(0.15);
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Gentle limiter so audio stays smooth and never spikes
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 24;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.18;

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterGain = master;

    this.whiteBuffer = createNoiseBuffer(ctx, 'white', 2);
    this.pinkBuffer = createNoiseBuffer(ctx, 'pink', 2.4);

    // 1. Soft wind bed (Darkness)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 280;
    windFilter.Q.value = 0.9;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.0001;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windFilter = windFilter;
    this.windGain = windGain;

    // 2. Fire rumble bed (Fire -> Moment)
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = this.pinkBuffer;
    fireSrc.loop = true;
    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 210;
    const fireGain = ctx.createGain();
    fireGain.gain.value = 0.0001;
    fireSrc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(master);
    fireSrc.start();
    this.fireFilter = fireFilter;
    this.fireGain = fireGain;

    // 3. Metal sliding bed (Sword opening — gain strictly follows scroll speed)
    const metalSrc = ctx.createBufferSource();
    metalSrc.buffer = this.whiteBuffer;
    metalSrc.loop = true;
    const metalFilter = ctx.createBiquadFilter();
    metalFilter.type = 'bandpass';
    metalFilter.frequency.value = 2200;
    metalFilter.Q.value = 4.2;
    const metalGain = ctx.createGain();
    metalGain.gain.value = 0.0001;
    metalSrc.connect(metalFilter);
    metalFilter.connect(metalGain);
    metalGain.connect(master);
    metalSrc.start();
    this.metalFilter = metalFilter;
    this.metalGain = metalGain;

    // 4. Portal rushing wind bed (Scene 7)
    const portalSrc = ctx.createBufferSource();
    portalSrc.buffer = this.pinkBuffer;
    portalSrc.loop = true;
    const portalFilter = ctx.createBiquadFilter();
    portalFilter.type = 'bandpass';
    portalFilter.frequency.value = 480;
    portalFilter.Q.value = 0.65;
    const portalGain = ctx.createGain();
    portalGain.gain.value = 0.0001;
    portalSrc.connect(portalFilter);
    portalFilter.connect(portalGain);
    portalGain.connect(master);
    portalSrc.start();
    this.portalFilter = portalFilter;
    this.portalGain = portalGain;

    // Gentle randomized fire crackle timer
    this.crackleTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        this.muted ||
        this.tabHidden ||
        this.stoppedForArrival ||
        this.fireCrackleAmount < 0.06
      ) {
        return;
      }
      if (Math.random() < this.fireCrackleAmount * 0.72) {
        this.triggerCracklePop(this.fireCrackleAmount);
      }
    }, 95);

    this.started = true;
    this.stoppedForArrival = false;
    this.lastTime = performance.now();
    void ctx.resume();
    this.applyMasterGain(0.35);
  }

  private applyMasterGain(timeConstant = 0.08): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted || this.tabHidden || this.stoppedForArrival ? 0.0001 : MASTER_LEVEL;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, timeConstant);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted && !this.started) {
      this.start();
      return;
    }
    if (this.ctx) {
      if (muted) {
        this.applyMasterGain(0.06);
      } else if (!this.tabHidden && !this.stoppedForArrival) {
        void this.ctx.resume();
        this.applyMasterGain(0.12);
      }
    }
  }

  public handleVisibilityChange(hidden: boolean): void {
    this.tabHidden = hidden;
    if (!this.ctx) return;
    if (hidden) {
      this.applyMasterGain(0.02);
      void this.ctx.suspend();
    } else if (!this.muted && !this.stoppedForArrival) {
      void this.ctx.resume();
      this.applyMasterGain(0.18);
    }
  }

  public stopAndFade(durationSec = 0.45): void {
    this.stoppedForArrival = true;
    this.fireCrackleAmount = 0;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, Math.max(0.05, durationSec / 4.2));
  }

  /**
   * Called every ScrollTrigger / progress update with scroll progress p in [0, 1].
   */
  public update(p: number): void {
    if (!this.started || !this.ctx || !this.masterGain) return;

    const nowMs = performance.now();
    const dt = Math.max(0.016, Math.min(0.15, (nowMs - this.lastTime) / 1000));
    const deltaP = p - this.lastP;
    const speed = Math.abs(deltaP) / dt;
    this.lastP = p;
    this.lastTime = nowMs;

    const now = this.ctx.currentTime;

    // Scene 8 Arrival (p >= 0.95): smooth 2-second fade out to silence
    if (p >= 0.95) {
      if (!this.stoppedForArrival) {
        this.stopAndFade(2.0);
      }
      return;
    }

    // If user scrolls back up from the Hero into the intro, gently re-enable
    if (this.stoppedForArrival && p < 0.92) {
      this.stoppedForArrival = false;
      if (!this.muted && !this.tabHidden) {
        void this.ctx.resume();
        this.applyMasterGain(0.25);
      }
    }

    if (this.muted || this.tabHidden) return;

    // 1. Soft wind bed (Darkness 0.00 -> subtle through 0.72 -> fades into portal)
    const windLevel = 0.24 * (1 - smoothstep(0.68, 0.88, p));
    if (this.windGain && this.windFilter) {
      this.windGain.gain.setTargetAtTime(Math.max(0.0001, windLevel), now, 0.14);
      this.windFilter.frequency.setTargetAtTime(240 + Math.sin(now * 0.45) * 45 + p * 120, now, 0.2);
    }

    // 2. Fire rumble + crackle (0.14 -> slowly louder to 0.68 -> fades in 0.74–0.92)
    const fireRise = smoothstep(0.14, 0.56, p);
    const fireFade = 1 - smoothstep(0.74, 0.92, p);
    const fireEnv = fireRise * fireFade;
    this.fireCrackleAmount = fireEnv;
    if (this.fireGain && this.fireFilter) {
      this.fireGain.gain.setTargetAtTime(Math.max(0.0001, fireEnv * 0.46), now, 0.18);
      this.fireFilter.frequency.setTargetAtTime(160 + fireEnv * 220, now, 0.2);
    }

    // 3. Metal sliding rasp (0.45–0.65) — sounds ONLY while scrolling!
    const inDraw = p >= 0.44 && p <= 0.655;
    const metalTarget = inDraw ? Math.min(0.42, speed * 0.95) : 0.0001;
    if (this.metalGain && this.metalFilter) {
      this.metalGain.gain.setTargetAtTime(Math.max(0.0001, metalTarget), now, inDraw ? 0.045 : 0.06);
      const slidePitch = 1650 + smoothstep(0.45, 0.65, p) * 1450;
      this.metalFilter.frequency.setTargetAtTime(slidePitch, now, 0.05);
    }

    // 4. Portal rushing wind (0.76–0.95)
    const portalEnv = smoothstep(0.76, 0.85, p) * (1 - smoothstep(0.90, 0.97, p));
    if (this.portalGain && this.portalFilter) {
      this.portalGain.gain.setTargetAtTime(Math.max(0.0001, portalEnv * 0.58), now, 0.12);
      this.portalFilter.frequency.setTargetAtTime(340 + portalEnv * 760, now, 0.15);
    }

    // 5. One-shot "shing" at full sword (p >= 0.65) with hysteresis & cooldown
    if (p < 0.58) {
      this.shingArmed = true;
    } else if (this.shingArmed && deltaP > 0 && p >= 0.65 && nowMs - this.lastShingMs > 1500) {
      this.shingArmed = false;
      this.lastShingMs = nowMs;
      this.triggerShing();
    }

    // 6. One-shot fast whoosh on slash (p >= 0.70) with hysteresis & cooldown
    if (p < 0.63) {
      this.slashArmed = true;
    } else if (this.slashArmed && deltaP > 0 && p >= 0.70 && nowMs - this.lastSlashMs > 1200) {
      this.slashArmed = false;
      this.lastSlashMs = nowMs;
      this.triggerSlashWhoosh();
    }
  }

  private triggerCracklePop(intensity: number): void {
    if (!this.ctx || !this.masterGain || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400 + Math.random() * 2600;
    filter.Q.value = 2.4;
    const gain = this.ctx.createGain();
    const peak = (0.04 + Math.random() * 0.08) * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.035);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.4, 0.08);
  }

  private triggerShing(): void {
    if (!this.ctx || !this.masterGain || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;

    // Clear crystalline metallic ring harmonics
    const freqs = [2120, 3185, 4760];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.015, now + 0.14);

      const g = this.ctx.createGain();
      const peak = idx === 0 ? 0.14 : idx === 1 ? 0.09 : 0.05;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95 - idx * 0.18);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.15);
    });

    // Brief silky high-frequency shimmer
    const n = this.ctx.createBufferSource();
    n.buffer = this.whiteBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3400;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.11, now + 0.02);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    n.connect(hp);
    hp.connect(ng);
    ng.connect(this.masterGain);
    n.start(now, Math.random() * 0.8, 0.42);
  }

  private triggerSlashWhoosh(): void {
    if (!this.ctx || !this.masterGain || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.28);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.38);
  }

  public destroy(): void {
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }
}

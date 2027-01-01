/**
 * Procedural Web Audio engine for the Off duty garage & endless 3D ride.
 * Zero external files, silent before user click, controlled strictly by site sound toggle,
 * stops cleanly on pause, exit, or hidden tab.
 */

const MASTER_GAIN = 0.22;

export class OffDutyAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engOsc: OscillatorNode | null = null;
  private engSub: OscillatorNode | null = null;
  private engGain: GainNode | null = null;
  private windSrc: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private brakeSrc: AudioBufferSourceNode | null = null;
  private brakeFilter: BiquadFilterNode | null = null;
  private brakeGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private enabled = false;
  private unlocked = false;
  private engineRunning = false;
  private lastHornMs = 0;
  private lastChimeMs = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(enabled ? MASTER_GAIN : 0, now, 0.04);
    }
    if (!enabled) this.stopEngine();
  }

  public unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = MASTER_GAIN;
      master.connect(ctx.destination);

      const len = Math.floor(ctx.sampleRate * 1.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.unlocked = true;
  }

  public startEngine(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.master) return;
    if (this.engineRunning) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 54;

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 27;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.16);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(g).connect(this.master);
    osc.start();
    sub.start();

    this.engOsc = osc;
    this.engSub = sub;
    this.engGain = g;

    if (this.noiseBuf) {
      const ws = ctx.createBufferSource();
      ws.buffer = this.noiseBuf;
      ws.loop = true;
      const wf = ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.value = 360;
      wf.Q.value = 0.85;
      const wg = ctx.createGain();
      wg.gain.value = 0.001;
      ws.connect(wf).connect(wg).connect(this.master);
      ws.start();
      this.windSrc = ws;
      this.windFilter = wf;
      this.windGain = wg;

      // Filtered brake hiss loop (gain stays 0 unless braking at speed)
      const bs = ctx.createBufferSource();
      bs.buffer = this.noiseBuf;
      bs.loop = true;
      const bf = ctx.createBiquadFilter();
      bf.type = 'bandpass';
      bf.frequency.value = 1850;
      bf.Q.value = 1.6;
      const bg = ctx.createGain();
      bg.gain.value = 0.0001;
      bs.connect(bf).connect(bg).connect(this.master);
      bs.start();
      this.brakeSrc = bs;
      this.brakeFilter = bf;
      this.brakeGain = bg;
    }

    this.engineRunning = true;
  }

  public updateEngine(speedNorm: number, gear: number, braking = false): void {
    if (!this.engineRunning || !this.ctx) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedNorm));
    const base = 52 + gear * 13 + clamped * 82;
    this.engOsc?.frequency.setTargetAtTime(base, now, 0.05);
    this.engSub?.frequency.setTargetAtTime(base * 0.5, now, 0.05);
    this.engGain?.gain.setTargetAtTime(0.16 + clamped * 0.18, now, 0.05);
    this.windFilter?.frequency.setTargetAtTime(320 + clamped * 1280, now, 0.07);
    this.windGain?.gain.setTargetAtTime(0.008 + clamped * 0.28, now, 0.07);
    const brakeVol = braking && clamped > 0.08 ? 0.08 + clamped * 0.12 : 0.0001;
    this.brakeFilter?.frequency.setTargetAtTime(1400 + clamped * 900, now, 0.05);
    this.brakeGain?.gain.setTargetAtTime(brakeVol, now, 0.04);
  }

  public stopEngine(): void {
    if (!this.engineRunning) return;
    const ctx = this.ctx;
    const now = ctx?.currentTime ?? 0;
    try {
      this.engGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      this.engOsc?.stop(now + 0.14);
      this.engSub?.stop(now + 0.14);
      this.windGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      this.windSrc?.stop(now + 0.14);
      this.brakeGain?.gain.setTargetAtTime(0.0001, now, 0.04);
      this.brakeSrc?.stop(now + 0.14);
    } catch {
      // safe
    }
    this.engOsc = null;
    this.engSub = null;
    this.engGain = null;
    this.windSrc = null;
    this.windFilter = null;
    this.windGain = null;
    this.brakeSrc = null;
    this.brakeFilter = null;
    this.brakeGain = null;
    this.engineRunning = false;
  }

  public playHorn(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.master) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHornMs < 280) return;
    this.lastHornMs = nowMs;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [420, 528].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1200;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.setValueAtTime(0.18, t + 0.19);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(lp).connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playStarChime(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.master) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChimeMs < 180) return;
    this.lastChimeMs = nowMs;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [659.25, 880, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const st = t + i * 0.055;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.16, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
      osc.connect(g).connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.4);
    });
  }

  public playBadgeChime(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.master) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChimeMs < 350) return;
    this.lastChimeMs = nowMs;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const st = t + i * 0.07;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.18, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.52);
      osc.connect(g).connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.56);
    });
  }

  public destroy(): void {
    this.stopEngine();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.master = null;
    this.noiseBuf = null;
    this.unlocked = false;
  }
}

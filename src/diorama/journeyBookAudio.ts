/**
 * Soft procedural Web Audio foley engine for the Journey "Living pop-up book".
 * Zero external files, low volume, strict cooldown guards (no overlapping repeats),
 * never initializes AudioContext before the visitor's first user gesture.
 */

type BookSfx =
  | 'cover'
  | 'swish'
  | 'popup'
  | 'bell'
  | 'switch'
  | 'cap'
  | 'pen';

const MASTER_VOLUME = 0.2;

export class JourneyBookAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private enabled = false;
  private unlocked = false;
  private lastPlayed = new Map<BookSfx, number>();

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(enabled ? MASTER_VOLUME : 0, now, 0.03);
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  /** Must be called only inside a direct click, touch, or keyboard gesture. */
  public unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = MASTER_VOLUME;
      master.connect(ctx.destination);

      // Shared 1.2s soft pink-ish noise buffer
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.08 * w) / 1.08;
        data[i] = last * 2.2;
      }

      this.ctx = ctx;
      this.master = master;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
  }

  private canPlay(id: BookSfx, cooldownMs: number): boolean {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.master) return false;
    if (this.ctx.state !== 'running') return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(id) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(id, now);
    return true;
  }

  /** Book thud + subtle leather creak. */
  public playCover(): void {
    if (!this.canPlay('cover', 260)) return;
    const ctx = this.ctx!;
    const out = this.master!;
    const t = ctx.currentTime;

    // Soft low thud
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.55, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.2);

    // Subtle creak
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 4.2;
      bp.frequency.setValueAtTime(280, t + 0.04);
      bp.frequency.linearRampToValueAtTime(460, t + 0.2);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t + 0.04);
      ng.gain.linearRampToValueAtTime(0.24, t + 0.09);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      src.connect(bp).connect(ng).connect(out);
      src.start(t + 0.04);
      src.stop(t + 0.25);
    }
  }

  /** Soft filtered paper page swish. */
  public playSwish(): void {
    if (!this.canPlay('swish', 220) || !this.noiseBuf) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(820, t);
    bp.frequency.exponentialRampToValueAtTime(2500, t + 0.12);
    bp.frequency.exponentialRampToValueAtTime(760, t + 0.29);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.45, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(bp).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + 0.31);
  }

  /** Soft paper rustle + gentle hollow pop. */
  public playPopup(): void {
    if (!this.canPlay('popup', 240)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.075);
    og.gain.setValueAtTime(0.001, t);
    og.gain.linearRampToValueAtTime(0.18, t + 0.015);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(og).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.1);

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1600;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.18, t + 0.05);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(hp).connect(ng).connect(this.master!);
      src.start(t);
      src.stop(t + 0.19);
    }
  }

  /** School bell harmonic ding. */
  public playBell(): void {
    if (!this.canPlay('bell', 380)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const freqs = [880, 1768, 2645];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const amp = idx === 0 ? 0.34 : idx === 1 ? 0.14 : 0.06;
      const dec = idx === 0 ? 0.8 : 0.45;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dec);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + dec + 0.02);
    });
  }

  /** Study window switch click. */
  public playSwitch(): void {
    if (!this.canPlay('switch', 180)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1420, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.032);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  /** Graduation cap toss: soft upward whoosh + light two-note chime. */
  public playCapToss(): void {
    if (!this.canPlay('cap', 420)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.8;
      bp.frequency.setValueAtTime(380, t);
      bp.frequency.exponentialRampToValueAtTime(1950, t + 0.24);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.32, t + 0.09);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      src.connect(bp).connect(ng).connect(this.master!);
      src.start(t);
      src.stop(t + 0.29);
    }
    [1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = t + 0.16 + i * 0.09;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.18, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
      osc.connect(g).connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.38);
    });
  }

  /** Last page: soft rhythmic fountain pen scratch. */
  public playPenScratch(): void {
    if (!this.canPlay('pen', 720) || !this.noiseBuf) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    [0, 0.14, 0.29, 0.46].forEach((offset, i) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf!;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2600 + i * 240;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(0.16, t + offset + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.11);
      src.connect(hp).connect(g).connect(this.master!);
      src.start(t + offset);
      src.stop(t + offset + 0.12);
    });
  }

  public destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.master = null;
    this.noiseBuf = null;
    this.unlocked = false;
  }
}

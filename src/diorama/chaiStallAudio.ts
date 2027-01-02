/**
 * Procedural Web Audio sounds for the Contact "Chai stall".
 * Zero external files, silent before user click, strictly gated by site sound toggle,
 * stops cleanly on mute, unmount, or leaving Contact.
 */

export class ChaiStallAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private noiseBuf: AudioBuffer | null = null;
  private radioTimer: number | null = null;
  private radioPlaying = false;
  private radioStep = 0;

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on && this.radioPlaying) {
      this.stopRadio();
    }
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      const len = Math.floor(this.ctx.sampleRate * 1.6);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Warm pouring chai stream with rising tumbler pitch. */
  public playPour(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(540, t);
    bp.frequency.exponentialRampToValueAtTime(1450, t + 1.15);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.12);
    g.gain.setValueAtTime(0.14, t + 0.92);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);

    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + 1.3);
  }

  /** Soft brass kettle steam whistle + hiss. */
  public playWhistle(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, t);
    osc.frequency.linearRampToValueAtTime(1760, t + 0.18);
    osc.frequency.linearRampToValueAtTime(1690, t + 0.85);
    osc.frequency.linearRampToValueAtTime(1320, t + 1.12);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.15);
    g.gain.setValueAtTime(0.055, t + 0.8);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.18);

    if (this.noiseBuf) {
      const s = ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.045, t + 0.12);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 1.12);
      s.connect(hp).connect(ng).connect(ctx.destination);
      s.start(t);
      s.stop(t + 1.16);
    }
  }

  /** Crisp glass tumbler clink on Delivered! */
  public playClink(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [2240, 3180, 4120].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = t + i * 0.008;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.1 : 0.045, st + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.42);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.45);
    });
  }

  /** Soft twin-tone motorcycle horn. */
  public playHorn(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [390, 495].forEach((freq) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.02);
      g.gain.setValueAtTime(0.05, t + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  /** Cheerful biscuit jar lid pop. */
  public playBiscuitPop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.075);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /** Gentle warm tail-wag ruff. */
  public playDogWag(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.14].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + off;
      osc.frequency.setValueAtTime(i === 0 ? 190 : 230, st);
      osc.frequency.exponentialRampToValueAtTime(110, st + 0.08);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.075, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.1);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.11);
    });
  }

  /** Warm soft night-chai-stall radio melody toggle. */
  public toggleRadio(): boolean {
    if (this.radioPlaying) {
      this.stopRadio();
      return false;
    }
    if (!this.enabled) {
      // Visual toggle state still flips without audio when muted
      this.radioPlaying = true;
      return true;
    }
    this.ensureCtx();
    this.radioPlaying = true;
    this.radioStep = 0;
    const melody = [392, 440, 493.88, 587.33, 493.88, 440, 392, 329.63];
    const playStep = () => {
      if (!this.radioPlaying) return;
      const ctx = this.ensureCtx();
      if (ctx) {
        const t = ctx.currentTime;
        const note = melody[this.radioStep % melody.length];
        const osc = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100;
        bp.Q.value = 1.2;
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = note;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.045, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(bp).connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.45);
        this.radioStep += 1;
      }
      this.radioTimer = window.setTimeout(playStep, 480);
    };
    playStep();
    return true;
  }

  public stopRadio(): void {
    this.radioPlaying = false;
    if (this.radioTimer !== null) {
      window.clearTimeout(this.radioTimer);
      this.radioTimer = null;
    }
  }

  public destroy(): void {
    this.stopRadio();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

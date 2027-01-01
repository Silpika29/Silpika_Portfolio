/**
 * Soft procedural Web Audio foley for the Skill Reactor lab.
 * Zero external files, cooldown-guarded (no stacking), never plays before first user click.
 */

type LabSfx = 'pick' | 'drop' | 'bubble' | 'crystal';

const MASTER_GAIN = 0.2;

export class SkillReactorAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private enabled = false;
  private unlocked = false;
  private lastPlayed = new Map<LabSfx, number>();

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(enabled ? MASTER_GAIN : 0, now, 0.03);
    }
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
      const len = Math.floor(ctx.sampleRate * 0.8);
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

  private canPlay(id: LabSfx, cooldownMs: number): boolean {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.master) return false;
    if (this.ctx.state !== 'running') return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(id) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(id, now);
    return true;
  }

  /** Soft glass tile click when picking an element. */
  public playPick(): void {
    if (!this.canPlay('pick', 120)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.05);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  /** Soft liquid plop when dropping an element into the reactor. */
  public playDrop(): void {
    if (!this.canPlay('drop', 160)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.09);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  /** Gentle bubbling burst during reactor mix. */
  public playBubbling(): void {
    if (!this.canPlay('bubble', 420)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    [0, 0.12, 0.26, 0.39].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = 280 + i * 65;
      osc.frequency.setValueAtTime(base, t + off);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + off + 0.075);
      g.gain.setValueAtTime(0.001, t + off);
      g.gain.linearRampToValueAtTime(0.16, t + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.085);
      osc.connect(g).connect(this.master!);
      osc.start(t + off);
      osc.stop(t + off + 0.09);
    });
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 620;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.07, t + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      src.connect(lp).connect(ng).connect(this.master!);
      src.start(t);
      src.stop(t + 0.5);
    }
  }

  /** Soft harmonic crystal chime when project crystals rise. */
  public playCrystal(): void {
    if (!this.canPlay('crystal', 420)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    [587.3, 880, 1174.6].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = t + i * 0.07;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.2 : 0.14, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.65);
      osc.connect(g).connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.68);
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

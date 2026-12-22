import { midiToFreq } from './theory';

export class LoomSynth {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  public wake(): void {
    this.ensure();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  /** Warm acoustic kick + subtle hi-hat tick for live rhythm pulse */
  public playBeat(beatIdx: number, bassMidi: number): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (beatIdx % 2 === 0) {
      // Soft deep kick on 1 and 3
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // Warm sub-bass note
      const bass = ctx.createOscillator();
      bass.type = 'triangle';
      bass.frequency.value = midiToFreq(bassMidi);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.055, now + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      bass.connect(lp);
      lp.connect(bg);
      bg.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.36);
    } else {
      // Crisp rim / hi-hat tick on 2 and 4
      const len = Math.floor(ctx.sampleRate * 0.035);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.03, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    }
  }

  /** Pluck a single string cleanly */
  public playPluck(midi: number): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = midiToFreq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /** Lush harmonic resolution chord on shattering a rift */
  public playChord(midis: number[], durationSec = 0.55): void {
    const ctx = this.ensure();
    if (!ctx || midis.length === 0) return;
    const now = ctx.currentTime;
    const gainPerVoice = Math.min(0.095, 0.24 / Math.max(1, midis.length));

    midis.forEach((m, idx) => {
      const t = now + idx * 0.018;
      const osc = ctx.createOscillator();
      osc.type = m < 56 ? 'triangle' : 'sine';
      osc.frequency.value = midiToFreq(m);

      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.value = midiToFreq(m) * 2;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPerVoice, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + durationSec);

      const og = ctx.createGain();
      og.gain.value = 0.14;

      osc.connect(lp);
      over.connect(og);
      og.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);

      osc.start(t);
      over.start(t);
      osc.stop(t + durationSec + 0.03);
      over.stop(t + durationSec + 0.03);
    });
  }

  /** Gritty dissonant buzz on clash or miss */
  public playClash(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [185, 196].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + 0.18);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

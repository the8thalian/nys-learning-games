import { midiToFreq } from './data';

export class StudioPianoSynth {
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

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public playChord(midis: number[], durationSec = 0.85, delaySec = 0): void {
    const ctx = this.ensure();
    if (!ctx || midis.length === 0) return;
    const start = ctx.currentTime + delaySec;
    const perVoice = Math.min(0.11, 0.28 / Math.max(1, midis.length));

    for (const m of midis) {
      const freq = midiToFreq(m);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;

      const over = ctx.createOscillator();
      over.type = 'sine';
      over.frequency.value = freq * 2;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, start);
      lp.frequency.exponentialRampToValueAtTime(880, start + durationSec);

      const og = ctx.createGain();
      og.gain.value = 0.14;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(perVoice, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0008, start + durationSec);

      osc.connect(lp);
      over.connect(og);
      og.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);

      osc.start(start);
      over.start(start);
      osc.stop(start + durationSec + 0.04);
      over.stop(start + durationSec + 0.04);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

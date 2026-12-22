export class LabAudio {
  private ctx: AudioContext | null = null;
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;

  // Continuous living room-tone & optical beam hum
  private ambientStarted = false;
  private droneGain: GainNode | null = null;
  private beamHarmonicOsc: OscillatorNode | null = null;
  private beamHarmonicGain: GainNode | null = null;
  private crackleGain: GainNode | null = null;

  private muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ambientStarted) {
      this.initAmbientRig(this.ctx);
    }
    return this.ctx;
  }

  private initAmbientRig(ctx: AudioContext): void {
    this.ambientStarted = true;
    const now = ctx.currentTime;

    // 1. Subtle deep subterranean optical-chamber drone (55Hz + 82.4Hz fifth, heavily low-passed)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 190;

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.exponentialRampToValueAtTime(0.032, now + 1.2);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55;

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 82.41;

    oscA.connect(lp);
    oscB.connect(lp);
    lp.connect(droneGain);
    droneGain.connect(ctx.destination);
    oscA.start(now);
    oscB.start(now);

    this.droneGain = droneGain;

    // 2. Reactive optical-beam shimmer harmonic (swells gently with bounce depth / portals / prisms)
    const beamOsc = ctx.createOscillator();
    beamOsc.type = 'sine';
    beamOsc.frequency.value = 220;

    const beamFilter = ctx.createBiquadFilter();
    beamFilter.type = 'bandpass';
    beamFilter.frequency.value = 380;
    beamFilter.Q.value = 2.5;

    const beamGain = ctx.createGain();
    beamGain.gain.value = 0.0001;

    beamOsc.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(ctx.destination);
    beamOsc.start(now);

    this.beamHarmonicOsc = beamOsc;
    this.beamHarmonicGain = beamGain;

    // 3. Looping high-pass noise bed for thermal crystal heating / laser sizzle
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 1.8;

    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.0001;

    noise.connect(bp);
    bp.connect(crackleGain);
    crackleGain.connect(ctx.destination);
    noise.start(now);

    this.crackleGain = crackleGain;
  }

  /** Call on first user gesture to awaken the subtle room tone */
  public wake(): void {
    this.ensureCtx();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (m) {
      this.chargeGain?.gain.setTargetAtTime(0.0001, now, 0.03);
      this.droneGain?.gain.setTargetAtTime(0.0001, now, 0.06);
      this.beamHarmonicGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      this.crackleGain?.gain.setTargetAtTime(0.0001, now, 0.04);
    } else {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.droneGain?.gain.setTargetAtTime(0.032, now, 0.35);
    }
  }

  /** Smoothly modulate chamber acoustics based on live beam energy, portals, and crystal heat */
  public updateAtmosphere(energyLevel: number, crystalHeat: number, portalActive: boolean): void {
    if (this.muted || !this.ctx || !this.ambientStarted) return;
    const now = this.ctx.currentTime;

    if (this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.026 + Math.min(1, energyLevel) * 0.016, now, 0.25);
    }
    if (this.beamHarmonicOsc && this.beamHarmonicGain) {
      const targetFreq = portalActive ? 293.66 : 220 + Math.min(6, energyLevel * 6) * 18;
      this.beamHarmonicOsc.frequency.setTargetAtTime(targetFreq, now, 0.18);
      const targetVol = 0.004 + Math.min(1, energyLevel) * 0.014 + (portalActive ? 0.008 : 0);
      this.beamHarmonicGain.gain.setTargetAtTime(targetVol, now, 0.16);
    }
    if (this.crackleGain) {
      const heatVol = crystalHeat > 0.03 ? 0.008 + crystalHeat * 0.026 : 0.0001;
      this.crackleGain.gain.setTargetAtTime(heatVol, now, 0.05);
    }
  }

  /** Heavy metallic relay clunk when entering a new chamber */
  public playChamberEnter(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Crisp magnetic detent click on angle snaps */
  public playSnap(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1080, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.016);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.048, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.024);
  }

  /** Glassy ping whose pitch rises cleanly with each bounce */
  public playBouncePing(bounceCount: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, bounceCount - 1))];

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Glass crystal shatter: crisp high-frequency sparkle burst + deep punch */
  public playCrystalShatter(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bass = ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(170, now);
    bass.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.11, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    bass.connect(bg);
    bg.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.2);

    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.09, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);

    [1760, 2349, 2793, 3520].forEach((freq, i) => {
      const t = now + i * 0.022;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  /** Hydraulic mechanical slide when a blast gate opens or closes */
  public playGateSlide(opening: boolean): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 110 : 195, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 220 : 88, now + 0.18);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Bright bell chime when slicing a bonus Star Shard */
  public playStarChime(count = 1): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 880 * Math.pow(1.12246, Math.min(4, count - 1));
    [base, base * 1.5].forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Resonant synth whoosh when a beam engages a translation portal */
  public playPortalWhoosh(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Rising harmonic hum while a receptor or crystal is charging (0..1) */
  public updateChargeHum(charge: number, active: boolean): void {
    if (this.muted || !active || charge <= 0.02 || charge >= 0.995) {
      if (this.chargeGain && this.ctx) {
        this.chargeGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (!this.chargeOsc || !this.chargeGain) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 260;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.chargeOsc = osc;
      this.chargeGain = gain;
    }
    const now = ctx.currentTime;
    this.chargeOsc.frequency.setTargetAtTime(280 + charge * 460, now, 0.04);
    this.chargeGain.gain.setTargetAtTime(0.045 * (0.4 + charge * 0.6), now, 0.04);
  }

  /** Satisfying glassy triad chime on solve */
  public playSolved(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.chargeGain) {
      this.chargeGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
    }
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      const t = now + idx * 0.068;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  /** Punchy optical bolt discharge */
  public playLaserFire(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.085);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(520, now + 0.085);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Deep crimson sentinel plasma shot */
  public playEnemyFire(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 880;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.048, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Thruster phase-dash air burst */
  public playDash(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, now);
    bp.frequency.exponentialRampToValueAtTime(1900, now + 0.11);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    noise.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    noise.start(now);
  }

  /** Metallic shield deflection clang */
  public playShieldClang(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1240, 1890].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.68, now + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  /** Deploy mirror pod lock-in */
  public playPodDrop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Satisfying sentinel / core shatter explosion */
  public playExplosion(bankBonus = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bass = ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(160, now);
    bass.frequency.exponentialRampToValueAtTime(36, now + 0.28);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.14, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    bass.connect(bg);
    bg.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.32);

    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);

    // Reward harmonic chime for bank shots!
    if (bankBonus >= 1) {
      const pitch = 659.25 * Math.pow(1.122, Math.min(5, bankBonus));
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(pitch, now + 0.03);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.06, now + 0.03);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      chime.connect(cg);
      cg.connect(ctx.destination);
      chime.start(now + 0.03);
      chime.stop(now + 0.38);
    }
  }

  /** Heavy hull hit crunch */
  public playPlayerHit(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.ambientStarted = false;
      this.chargeOsc = null;
      this.chargeGain = null;
      this.droneGain = null;
      this.beamHarmonicOsc = null;
      this.beamHarmonicGain = null;
      this.crackleGain = null;
    }
  }
}

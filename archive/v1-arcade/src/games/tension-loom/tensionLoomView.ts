import { mountSubjectMenu } from '../../shell/subjectMenu';
import { SubjectGameDef } from '../../shell/registry';
import { LoomSynth } from './synth';

const STORAGE_KEY = 'nys-tension-loom-action-v1';

// 8 diatonic strings from top (C5) to bottom (C4)
const STRINGS: Array<{ label: string; midi: number; degree: number; color: string }> = [
  { label: 'C5', midi: 72, degree: 8, color: '#34d399' },
  { label: 'B4', midi: 71, degree: 7, color: '#fb7185' },
  { label: 'A4', midi: 69, degree: 6, color: '#a78bfa' },
  { label: 'G4', midi: 67, degree: 5, color: '#38bdf8' },
  { label: 'F4', midi: 65, degree: 4, color: '#fbbf24' },
  { label: 'E4', midi: 64, degree: 3, color: '#34d399' },
  { label: 'D4', midi: 62, degree: 2, color: '#94a3b8' },
  { label: 'C4', midi: 60, degree: 1, color: '#34d399' },
];

interface StageDef {
  id: number;
  title: string;
  subtitle: string;
  bpm: number;
  targetClears: number;
  mode: 'intervals' | 'resolutions' | 'cadence' | 'storm' | 'endless';
}

const STAGES: StageDef[] = [
  { id: 1, title: '01 · Fifths & Unison', subtitle: 'Lock Consonant Intervals On The Beat', bpm: 96, targetClears: 10, mode: 'intervals' },
  { id: 2, title: '02 · Leading Tone', subtitle: 'Resolve B4→C5 & F4→E4 Tendency Pulls', bpm: 102, targetClears: 12, mode: 'resolutions' },
  { id: 3, title: '03 · Cadence Surge', subtitle: 'Strike I(C) · IV(F) · V(G) · vi(A) Roots', bpm: 108, targetClears: 14, mode: 'cadence' },
  { id: 4, title: '04 · Tritone Storm', subtitle: 'Rapid Voice-Leading & Harmonic Defense', bpm: 116, targetClears: 16, mode: 'storm' },
  { id: 5, title: 'Endless', subtitle: 'Escalating BPM Harmonic Survival', bpm: 104, targetClears: 9999, mode: 'endless' },
];

interface RiftOrb {
  id: number;
  x: number;
  spawnStringIdx: number;
  targetStringIdx: number;
  badge: string;
  chordMidis: number[];
  speed: number;
  color: string;
  resolved: boolean;
}

interface PulseWave {
  x: number;
  y: number;
  age: number;
  dur: number;
  color: string;
  maxR: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Callout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class TensionLoomView {
  private root: HTMLElement;
  private onSwitchSubject: (id: SubjectGameDef['id']) => void;
  private synth = new LoomSynth();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private dotsEl!: HTMLElement;
  private vitalsEl!: HTMLElement;
  private soundBtn!: HTMLButtonElement;

  private stageIdx = 0;
  private clearedStages = new Set<number>();
  private bestScore = 0;

  // Live action state
  private playerStringIdx = 7; // starts on C4
  private playerY = 300;
  private hp = 4;
  private readonly maxHp = 4;
  private score = 0;
  private combo = 0;
  private clearsInStage = 0;
  private rifts: RiftOrb[] = [];
  private nextRiftId = 1;

  // Rhythm clock & visual string vibration
  private bpm = 96;
  private beatTimer = 0;
  private beatCount = 0;
  private spawnBeatAccum = 0;
  private stringVib: number[] = new Array(8).fill(0);
  private stringGlow: number[] = new Array(8).fill(0);
  private shakeMag = 0;
  private stageFlash = 0;
  private respawnTimer = 0;
  private hasPlayed = false;

  private waves: PulseWave[] = [];
  private sparks: Spark[] = [];
  private callouts: Callout[] = [];
  private lastVitalsKey = '';

  private cssW = 960;
  private cssH = 560;
  private rafId: number | null = null;
  private lastMs = performance.now();
  private cleanupFns: Array<() => void> = [];

  constructor(container: HTMLElement, onSwitchSubject: (id: SubjectGameDef['id']) => void) {
    this.root = container;
    this.onSwitchSubject = onSwitchSubject;
    this.loadProgress();
    this.mount();
    this.loadStage(0, false);
    this.startLoop();
  }

  private get stage(): StageDef {
    return STAGES[this.stageIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { cleared?: number[]; bestScore?: number };
      if (Array.isArray(p.cleared)) this.clearedStages = new Set(p.cleared);
      if (typeof p.bestScore === 'number') this.bestScore = p.bestScore;
    } catch {
      // ignore
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cleared: Array.from(this.clearedStages), bestScore: this.bestScore })
      );
    } catch {
      // ignore
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="rig-viewport">
        <canvas class="rig-full-canvas" id="loom-canvas"></canvas>
        <header class="hud-top">
          <div class="hud-left-cluster">
            <div id="hud-subject-slot"></div>
            <div class="game-vitals" id="loom-vitals"></div>
          </div>
          <nav class="hud-dots" id="hud-dots"></nav>
          <div class="hud-icons">
            <button type="button" class="hud-icon-btn" id="btn-reset" title="Restart (R)" aria-label="Restart">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-sound" title="Sound (M)" aria-label="Sound">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
        </header>
      </div>
    `;

    this.canvas = this.root.querySelector('#loom-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.dotsEl = this.root.querySelector('#hud-dots')!;
    this.vitalsEl = this.root.querySelector('#loom-vitals')!;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    const unmount = mountSubjectMenu(
      this.root.querySelector('#hud-subject-slot')!,
      'tension-loom',
      (id) => {
        this.destroy();
        this.onSwitchSubject(id);
      }
    );
    this.cleanupFns.push(unmount);

    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.loadStage(this.stageIdx, false));
    this.soundBtn.addEventListener('click', () => {
      const next = !this.synth.isMuted();
      this.synth.setMuted(next);
      this.soundBtn.classList.toggle('active', !next);
    });

    const getStringFromY = (clientY: number): number => {
      const rect = this.canvas.getBoundingClientRect();
      const ly = clientY - rect.top;
      const topY = 92;
      const botY = this.cssH - 64;
      const step = (botY - topY) / (STRINGS.length - 1);
      return Math.max(0, Math.min(STRINGS.length - 1, Math.round((ly - topY) / step)));
    };

    const onMove = (ev: PointerEvent) => {
      this.playerStringIdx = getStringFromY(ev.clientY);
    };
    const onDown = (ev: PointerEvent) => {
      this.synth.wake();
      this.hasPlayed = true;
      this.playerStringIdx = getStringFromY(ev.clientY);
      this.fireResonancePulse();
    };
    const onKey = (ev: KeyboardEvent) => {
      this.synth.wake();
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        this.hasPlayed = true;
        this.playerStringIdx = Math.max(0, this.playerStringIdx - 1);
        this.synth.playPluck(STRINGS[this.playerStringIdx].midi);
        this.stringVib[this.playerStringIdx] = 0.45;
      } else if (k === 's' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        this.hasPlayed = true;
        this.playerStringIdx = Math.min(STRINGS.length - 1, this.playerStringIdx + 1);
        this.synth.playPluck(STRINGS[this.playerStringIdx].midi);
        this.stringVib[this.playerStringIdx] = 0.45;
      } else if (ev.key === ' ' || ev.key === 'Enter' || k === 'j') {
        ev.preventDefault();
        this.hasPlayed = true;
        this.fireResonancePulse();
      } else if (k === 'r') {
        this.loadStage(this.stageIdx, false);
      } else if (k === 'm') {
        this.soundBtn.click();
      }
    };

    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKey));
  }

  private getStringY(idx: number): number {
    const topY = 92;
    const botY = this.cssH - 64;
    return topY + ((botY - topY) / (STRINGS.length - 1)) * idx;
  }

  private loadStage(idx: number, keepScore = false): void {
    this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
    this.bpm = this.stage.bpm;
    this.hp = this.maxHp;
    this.clearsInStage = 0;
    this.rifts = [];
    this.waves = [];
    this.sparks = [];
    this.callouts = [];
    this.beatTimer = 0;
    this.beatCount = 0;
    this.spawnBeatAccum = 0;
    this.respawnTimer = 0;
    this.stageFlash = 0.35;
    if (!keepScore) {
      this.score = 0;
      this.combo = 0;
    }
    this.spawnRift();
    this.renderDots();
    this.renderVitals();
  }

  private spawnRift(): void {
    const mode =
      this.stage.mode === 'endless' || this.stage.mode === 'storm'
        ? (['intervals', 'resolutions', 'cadence'] as const)[this.nextRiftId % 3]
        : this.stage.mode;

    const speed = 165 + this.stageIdx * 20 + (this.stage.mode === 'endless' ? Math.min(120, this.clearsInStage * 4) : 0);
    const spawnX = Math.max(820, this.cssW - 30);

    if (mode === 'intervals') {
      const presets = [
        { s: 7, t: 3, badge: '+P5 (G4)', chord: [60, 67, 72], col: '#38bdf8' },
        { s: 7, t: 5, badge: '+M3 (E4)', chord: [60, 64, 67], col: '#34d399' },
        { s: 5, t: 1, badge: '+P5 (B4)', chord: [64, 71], col: '#38bdf8' },
        { s: 4, t: 0, badge: '+P5 (C5)', chord: [65, 72], col: '#fbbf24' },
        { s: 7, t: 0, badge: '+8va (C5)', chord: [60, 72], col: '#34d399' },
      ];
      const pick = presets[Math.floor(Math.random() * presets.length)];
      this.rifts.push({
        id: this.nextRiftId++,
        x: spawnX,
        spawnStringIdx: pick.s,
        targetStringIdx: pick.t,
        badge: pick.badge,
        chordMidis: pick.chord,
        speed,
        color: pick.col,
        resolved: false,
      });
    } else if (mode === 'resolutions') {
      const presets = [
        { s: 1, t: 0, badge: 'B4 ↑ C5', chord: [60, 64, 72], col: '#fb7185' },
        { s: 4, t: 5, badge: 'F4 ↓ E4', chord: [60, 64, 67], col: '#fbbf24' },
        { s: 6, t: 7, badge: 'D4 ↓ C4', chord: [60, 64, 67], col: '#38bdf8' },
        { s: 2, t: 3, badge: 'A4 ↓ G4', chord: [67, 71, 74], col: '#a78bfa' },
      ];
      const pick = presets[Math.floor(Math.random() * presets.length)];
      this.rifts.push({
        id: this.nextRiftId++,
        x: spawnX,
        spawnStringIdx: pick.s,
        targetStringIdx: pick.t,
        badge: pick.badge,
        chordMidis: pick.chord,
        speed,
        color: pick.col,
        resolved: false,
      });
    } else {
      const presets = [
        { s: 7, t: 7, badge: 'I · C maj', chord: [60, 64, 67], col: '#34d399' },
        { s: 4, t: 4, badge: 'IV · F maj', chord: [65, 69, 72], col: '#fbbf24' },
        { s: 3, t: 3, badge: 'V · G maj', chord: [67, 71, 74], col: '#38bdf8' },
        { s: 2, t: 2, badge: 'vi · A min', chord: [69, 72, 76], col: '#a78bfa' },
      ];
      const pick = presets[Math.floor(Math.random() * presets.length)];
      this.rifts.push({
        id: this.nextRiftId++,
        x: spawnX,
        spawnStringIdx: pick.s,
        targetStringIdx: pick.t,
        badge: pick.badge,
        chordMidis: pick.chord,
        speed,
        color: pick.col,
        resolved: false,
      });
    }
  }

  private fireResonancePulse(): void {
    if (this.respawnTimer > 0) return;
    const strikeX = 185;
    const sIdx = this.playerStringIdx;
    const py = this.getStringY(sIdx);
    this.stringVib[sIdx] = 1.0;
    this.stringGlow[sIdx] = 1.0;
    this.waves.push({ x: strikeX, y: py, age: 0, dur: 0.34, color: STRINGS[sIdx].color, maxR: 58 });

    // Check closest active rift within generous strike window [strikeX - 65 .. strikeX + 120]
    let best: RiftOrb | null = null;
    let bestDist = Infinity;
    for (const r of this.rifts) {
      if (r.resolved) continue;
      const dx = Math.abs(r.x - strikeX);
      if (dx <= 105 && dx < bestDist) {
        bestDist = dx;
        best = r;
      }
    }

    if (!best) {
      this.synth.playPluck(STRINGS[sIdx].midi);
      return;
    }

    if (best.targetStringIdx === sIdx) {
      best.resolved = true;
      this.combo += 1;
      const perfect = bestDist <= 38;
      const pts = (perfect ? 150 : 100) * Math.min(4, 1 + Math.floor(this.combo / 3));
      this.score += pts;
      this.clearsInStage += 1;
      this.shakeMag = Math.max(this.shakeMag, perfect ? 5.5 : 3.2);

      this.synth.playChord(best.chordMidis, 0.52);
      const ry = this.getStringY(sIdx);
      this.waves.push({ x: best.x, y: ry, age: 0, dur: 0.48, color: '#34d399', maxR: 92 });
      for (let i = 0; i < 20; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 170;
        this.sparks.push({
          x: best.x,
          y: ry,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.25,
          color: i % 2 === 0 ? '#fde047' : best.color,
        });
      }
      this.callouts.push({
        x: best.x,
        y: ry - 18,
        text: perfect ? `PERFECT +${pts}` : `RESOLVED +${pts}`,
        color: perfect ? '#fde047' : '#34d399',
        life: 0,
        maxLife: 0.9,
      });

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.saveProgress();
      }

      // Stage Clear check!
      if (this.stage.mode !== 'endless' && this.clearsInStage >= this.stage.targetClears) {
        this.clearedStages.add(this.stage.id);
        this.saveProgress();
        this.synth.playChord([60, 64, 67, 72, 76], 0.9);
        const nextIdx = (this.stageIdx + 1) % STAGES.length;
        this.loadStage(nextIdx, true);
      }
    } else {
      // Wrong harmonic string -> clash!
      this.combo = 0;
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this.synth.playClash();
      this.callouts.push({
        x: strikeX,
        y: py - 18,
        text: `TARGET ${STRINGS[best.targetStringIdx].label}`,
        color: '#fb7185',
        life: 0,
        maxLife: 0.85,
      });
    }
  }

  private renderDots(): void {
    this.dotsEl.innerHTML = STAGES.map((st, i) => {
      const active = i === this.stageIdx;
      const done = this.clearedStages.has(st.id);
      if (st.mode === 'endless') {
        return `<button type="button" class="hud-dot sandbox${active ? ' active' : ''}" data-idx="${i}">Endless</button>`;
      }
      return `<button type="button" class="hud-dot${active ? ' active' : ''}${done ? ' solved' : ''}" data-idx="${i}" title="${st.title}">
        <span>${st.id}</span>
        <i class="star-dot"></i>
      </button>`;
    }).join('');
    this.dotsEl.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadStage(Number(btn.dataset.idx), false));
    });
  }

  private renderVitals(): void {
    const key = `${this.hp}:${this.clearsInStage}:${this.stage.targetClears}:${this.score}:${this.combo}:${this.stageIdx}`;
    if (key === this.lastVitalsKey) return;
    this.lastVitalsKey = key;

    const pips = Array.from({ length: this.maxHp }, (_, i) =>
      `<i class="vital-pip${i < this.hp ? ' on' : ''}"></i>`
    ).join('');
    const prog =
      this.stage.mode === 'endless'
        ? `<span class="vital-wave">${Math.round(this.bpm)} BPM</span>`
        : `<span class="vital-wave">${this.clearsInStage}/${this.stage.targetClears}</span>`;
    const comboHtml = this.combo > 1 ? `<span class="vital-combo">×${this.combo}</span>` : '';

    this.vitalsEl.innerHTML = `
      <span class="vital-group">${pips}</span>
      <span class="vital-sep"></span>
      ${prog}
      <span class="vital-sep"></span>
      <span class="vital-score">${this.score}</span>
      ${comboHtml}
    `;
  }

  private startLoop(): void {
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastMs) / 1000);
      this.lastMs = now;
      const wallSec = now / 1000;

      // Sync canvas DPR
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.cssW = Math.max(320, Math.round(rect.width));
      this.cssH = Math.max(240, Math.round(rect.height));
      if (this.canvas.width !== Math.round(this.cssW * dpr) || this.canvas.height !== Math.round(this.cssH * dpr)) {
        this.canvas.width = Math.round(this.cssW * dpr);
        this.canvas.height = Math.round(this.cssH * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Update game physics
      if (this.respawnTimer > 0) {
        this.respawnTimer = Math.max(0, this.respawnTimer - dt);
        if (this.respawnTimer === 0) this.loadStage(this.stageIdx, false);
      } else {
        const beatDur = 60 / this.bpm;
        this.beatTimer += dt;
        if (this.beatTimer >= beatDur) {
          this.beatTimer -= beatDur;
          this.beatCount += 1;
          const bassProg = [48, 48, 53, 55];
          if (this.hasPlayed) {
            this.synth.playBeat(this.beatCount, bassProg[Math.floor(this.beatCount / 2) % bassProg.length]);
          }
          this.spawnBeatAccum += 1;
          const spawnEvery = this.stageIdx >= 3 ? 2 : 3;
          if (this.spawnBeatAccum >= spawnEvery) {
            this.spawnBeatAccum = 0;
            this.spawnRift();
          }
          if (this.stage.mode === 'endless') {
            this.bpm = Math.min(138, 104 + this.clearsInStage * 0.8);
          }
        }

        // Advance incoming Rifts
        const strikeX = 185;
        for (let i = this.rifts.length - 1; i >= 0; i--) {
          const r = this.rifts[i];
          if (r.resolved) {
            this.rifts.splice(i, 1);
            continue;
          }
          r.x -= r.speed * dt;
          if (r.x <= strikeX - 68) {
            this.rifts.splice(i, 1);
            this.hp -= 1;
            this.combo = 0;
            this.shakeMag = 8;
            this.synth.playClash();
            const ry = this.getStringY(r.targetStringIdx);
            this.waves.push({ x: strikeX - 40, y: ry, age: 0, dur: 0.4, color: '#f87171', maxR: 70 });
            this.callouts.push({ x: strikeX, y: ry - 14, text: 'DISSONANCE', color: '#f87171', life: 0, maxLife: 0.8 });
            if (this.hp <= 0) {
              this.respawnTimer = 0.9;
              this.callouts.push({ x: this.cssW * 0.5, y: this.cssH * 0.5, text: 'RESONANCE LOST', color: '#f87171', life: 0, maxLife: 0.9 });
            }
          }
        }
      }

      // Smooth player Y glide & string vibration decay
      const targetPy = this.getStringY(this.playerStringIdx);
      this.playerY += (targetPy - this.playerY) * Math.min(1, dt * 24);
      for (let i = 0; i < STRINGS.length; i++) {
        this.stringVib[i] = Math.max(0, this.stringVib[i] - dt * 2.6);
        this.stringGlow[i] = Math.max(0, this.stringGlow[i] - dt * 2.2);
      }
      this.shakeMag = Math.max(0, this.shakeMag - dt * 24);
      this.stageFlash = Math.max(0, this.stageFlash - dt);

      this.draw(wallSec, dt);
      this.renderVitals();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private draw(wallSec: number, dt: number): void {
    const ctx = this.ctx;
    const sx = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    ctx.fillStyle = '#070a13';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(sx, sy);

    // Acoustic chamber radial warmth
    const bg = ctx.createRadialGradient(185, this.playerY, 20, this.cssW * 0.5, this.cssH * 0.5, this.cssW * 0.75);
    bg.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
    bg.addColorStop(1, 'rgba(5, 8, 16, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Sweeping rhythmic beat bars
    const beatDur = 60 / this.bpm;
    const beatPhase = (this.beatTimer / beatDur) % 1;
    const barSpacing = 120;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
    ctx.lineWidth = 1;
    for (let bx = 185 + (1 - beatPhase) * barSpacing; bx < this.cssW; bx += barSpacing) {
      ctx.beginPath();
      ctx.moveTo(bx, 74);
      ctx.lineTo(bx, this.cssH - 46);
      ctx.stroke();
    }

    // Strike Zone glowing vertical harmonic bar
    const strikeX = 185;
    const beatPulse = Math.max(0, 1 - beatPhase * 3.5);
    const szGrad = ctx.createLinearGradient(strikeX - 38, 0, strikeX + 38, 0);
    szGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    szGrad.addColorStop(0.5, `rgba(56, 189, 248, ${(0.1 + beatPulse * 0.14).toFixed(2)})`);
    szGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = szGrad;
    ctx.fillRect(strikeX - 38, 72, 76, this.cssH - 116);

    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.35 + beatPulse * 0.45).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(strikeX, 74);
    ctx.lineTo(strikeX, this.cssH - 46);
    ctx.stroke();

    // 8 Vibrating Acoustic Strings
    for (let i = 0; i < STRINGS.length; i++) {
      const s = STRINGS[i];
      const y = this.getStringY(i);
      const vib = this.stringVib[i];
      const glow = this.stringGlow[i];
      const isPlayer = i === this.playerStringIdx;

      ctx.save();
      ctx.strokeStyle = isPlayer || glow > 0.1 ? s.color : 'rgba(148, 163, 184, 0.24)';
      ctx.globalAlpha = isPlayer ? 0.85 : 0.4 + glow * 0.5;
      ctx.lineWidth = isPlayer ? 2.4 : 1.4;
      ctx.beginPath();
      const amp = vib * 9 * Math.sin(wallSec * 58 + i);
      ctx.moveTo(76, y);
      ctx.quadraticCurveTo(this.cssW * 0.5, y + amp, this.cssW - 24, y);
      ctx.stroke();

      // Pitch label on left bridge
      ctx.globalAlpha = isPlayer ? 1 : 0.55;
      ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = isPlayer ? '#ffffff' : s.color;
      ctx.textAlign = 'right';
      ctx.fillText(s.label, 64, y + 4);
      ctx.restore();
    }

    // Incoming Rift Orbs + glowing resolution target trajectory arc!
    for (const r of this.rifts) {
      const spawnY = this.getStringY(r.spawnStringIdx);
      const targetY = this.getStringY(r.targetStringIdx);

      // Subtle dashed pull-guide from rift to its harmonic target string
      if (r.spawnStringIdx !== r.targetStringIdx) {
        ctx.save();
        ctx.strokeStyle = `${r.color}66`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(r.x, spawnY);
        ctx.lineTo(r.x, targetY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing target lock ring on the target string!
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, targetY, 12 + Math.sin(wallSec * 10) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Main pulsing Rift Orb
      const g = ctx.createRadialGradient(r.x, spawnY, 3, r.x, spawnY, 28);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, r.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(r.x, spawnY, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(r.x, spawnY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Interval / resolution label floating crisply above orb
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(r.badge, r.x, Math.min(spawnY, targetY) - 20);
    }

    // Playable Harmonic Resonator Avatar
    const ps = STRINGS[this.playerStringIdx];
    ctx.save();
    ctx.translate(strikeX, this.playerY);
    const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    pg.addColorStop(0, `${ps.color}88`);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(0, -13);
    ctx.lineTo(-14, 0);
    ctx.lineTo(0, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ps.color;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Shockwaves, sparks & callouts
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.age += dt;
      if (w.age >= w.dur) {
        this.waves.splice(i, 1);
        continue;
      }
      const p = w.age / w.dur;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath();
      ctx.arc(w.x, w.y, 10 + p * w.maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.93;
      sp.vy *= 0.93;
      ctx.save();
      ctx.globalAlpha = 1 - sp.life / sp.maxLife;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.y -= 34 * dt;
      if (c.life >= c.maxLife) {
        this.callouts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - c.life / c.maxLife;
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    // Subtle floor stencil
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.textAlign = 'left';
    ctx.fillText(
      `STAGE ${this.stage.title.toUpperCase()}  //  ${this.stage.subtitle.toUpperCase()}`,
      26,
      this.cssH - 18
    );

    if (!this.hasPlayed) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.textAlign = 'center';
      ctx.fillText('MOVE MOUSE / W·S TO PICK STRING  ·  CLICK / SPACE ON THE BEAT TO RESOLVE', this.cssW * 0.5, this.cssH - 18);
    }

    ctx.restore();

    if (this.stageFlash > 0) {
      ctx.fillStyle = `rgba(5, 8, 16, ${(this.stageFlash / 0.35) * 0.8})`;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.synth.dispose();
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }
}

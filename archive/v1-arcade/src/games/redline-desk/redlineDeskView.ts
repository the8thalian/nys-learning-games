import { mountSubjectMenu } from '../../shell/subjectMenu';
import { SubjectGameDef } from '../../shell/registry';
import { LabAudio } from '../refraction-rig/audio/sound';

const STORAGE_KEY = 'nys-redline-action-v1';

interface GalleyTemplate {
  text: string;
  flaw: string | null; // null = Clean verified fact
}

interface PressEdition {
  id: number;
  title: string;
  dossier: string;
  targetClears: number;
  speed: number;
  isEndless?: boolean;
  slips: GalleyTemplate[];
}

const EDITIONS: PressEdition[] = [
  {
    id: 1,
    title: '01 · Transit Op-Ed',
    dossier: 'FACT FILE: Bus lane cuts delay 18%  ·  42% merchants support  ·  3 options exist (full / peak / signal)',
    targetClears: 10,
    speed: 96,
    slips: [
      { text: 'Bus lane cut Route 9 peak travel time by 18%.', flaw: null },
      { text: 'Either approve 24-hr lanes today or transit dies!', flaw: 'FALSE DILEMMA' },
      { text: 'Every single merchant opposes the lane completely.', flaw: 'UNSUPPORTED' },
      { text: '42% of shop owners backed off-peak loading zones.', flaw: null },
      { text: 'City engineers outlined three transit proposals.', flaw: null },
      { text: 'Opponents only complain because they hate commuters.', flaw: 'AD HOMINEM' },
    ],
  },
  {
    id: 2,
    title: '02 · Civic Speech',
    dossier: 'FACT FILE: Exam-week library use rose 28 → 64 students  ·  90-min extension costs $6,400/yr',
    targetClears: 12,
    speed: 112,
    slips: [
      { text: 'Library use doubled from 28 to 64 on exam weeks.', flaw: null },
      { text: 'Treasurer Miller hates teenagers and never reads.', flaw: 'AD HOMINEM' },
      { text: 'Fork over the cash now or we roast you online!', flaw: 'TONE SHIFT' },
      { text: 'Extending hours 90 minutes requires $6,400/year.', flaw: null },
      { text: 'Either fund libraries or shut down the whole school.', flaw: 'FALSE DILEMMA' },
      { text: 'We respectfully request a spring pilot review.', flaw: null },
    ],
  },
  {
    id: 3,
    title: '03 · Water Report',
    dossier: 'FACT FILE: 1 of 18 stations (Oak Creek) had storm sediment  ·  Engineer: replace screen, main basin safe',
    targetClears: 14,
    speed: 126,
    slips: [
      { text: '1 of 18 stations showed elevated storm sediment.', flaw: null },
      { text: 'One creek sample means the ENTIRE county is toxic!', flaw: 'HASTY GEN.' },
      { text: 'Engineer wants residents to ignore broken pipes.', flaw: 'STRAW MAN' },
      { text: 'Main basin water remained within safety limits.', flaw: null },
      { text: 'Lab #402 urges replacing the Oak Creek filter screen.', flaw: null },
      { text: 'Officials are clueless clowns dodging the truth.', flaw: 'AD HOMINEM' },
    ],
  },
  {
    id: 4,
    title: 'Endless',
    dossier: 'NIGHT DESK: Catch fallacies, fake stats, ad hominem & tone breaks — let verified facts print!',
    targetClears: 9999,
    speed: 122,
    isEndless: true,
    slips: [
      { text: 'Audit verified an 18% peak commute reduction.', flaw: null },
      { text: 'Either ban all cars now or the city collapses!', flaw: 'FALSE DILEMMA' },
      { text: '42% of surveyed merchants supported peak lanes.', flaw: null },
      { text: 'One cloudy sample proves all water is poisoned!', flaw: 'HASTY GEN.' },
      { text: 'Critics are lazy fools who never check data.', flaw: 'AD HOMINEM' },
      { text: 'Wake up already and hand over the budget cash!', flaw: 'TONE SHIFT' },
      { text: 'Main reservoir met all state safety benchmarks.', flaw: null },
      { text: 'He said cut funding, so he wants schools closed.', flaw: 'STRAW MAN' },
    ],
  },
];

interface ActiveSlip {
  id: number;
  lane: number; // 0, 1, 2
  x: number;
  w: number;
  h: number;
  text: string;
  flaw: string | null;
  speed: number;
  stamped: 'none' | 'red' | 'green';
  stampAge: number;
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

export class RedlineDeskView {
  private root: HTMLElement;
  private onSwitchSubject: (id: SubjectGameDef['id']) => void;
  private audio = new LabAudio();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private dotsEl!: HTMLElement;
  private vitalsEl!: HTMLElement;
  private soundBtn!: HTMLButtonElement;

  private edIdx = 0;
  private clearedEds = new Set<number>();
  private bestScore = 0;

  private slips: ActiveSlip[] = [];
  private nextSlipId = 1;
  private spawnTimer = 0;
  private credibility = 4;
  private readonly maxCred = 4;
  private score = 0;
  private combo = 0;
  private handledCount = 0;
  private shakeMag = 0;
  private respawnTimer = 0;
  private mouse = { x: 480, y: 280 };
  private hasActed = false;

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
    this.loadEdition(0, false);
    this.startLoop();
  }

  private get edition(): PressEdition {
    return EDITIONS[this.edIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { cleared?: number[]; bestScore?: number };
      if (Array.isArray(p.cleared)) this.clearedEds = new Set(p.cleared);
      if (typeof p.bestScore === 'number') this.bestScore = p.bestScore;
    } catch {
      // ignore
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cleared: Array.from(this.clearedEds), bestScore: this.bestScore })
      );
    } catch {
      // ignore
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="rig-viewport">
        <canvas class="rig-full-canvas" id="rl-canvas"></canvas>
        <header class="hud-top">
          <div class="hud-left-cluster">
            <div id="hud-subject-slot"></div>
            <div class="game-vitals" id="rl-vitals"></div>
          </div>
          <nav class="hud-dots" id="hud-dots"></nav>
          <div class="hud-icons">
            <button type="button" class="hud-icon-btn" id="btn-reset" title="Restart Edition (R)" aria-label="Restart">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-sound" title="Sound (M)" aria-label="Sound">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
        </header>
      </div>
    `;

    this.canvas = this.root.querySelector('#rl-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.dotsEl = this.root.querySelector('#hud-dots')!;
    this.vitalsEl = this.root.querySelector('#rl-vitals')!;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;
    this.canvas.style.cursor = 'crosshair';

    const unmount = mountSubjectMenu(
      this.root.querySelector('#hud-subject-slot')!,
      'redline-desk',
      (id) => {
        this.destroy();
        this.onSwitchSubject(id);
      }
    );
    this.cleanupFns.push(unmount);

    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.loadEdition(this.edIdx, false));
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('active', !next);
    });

    const onMove = (ev: PointerEvent) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = ev.clientX - r.left;
      this.mouse.y = ev.clientY - r.top;
    };

    const onDown = (ev: PointerEvent) => {
      this.audio.wake();
      this.hasActed = true;
      const r = this.canvas.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const y = ev.clientY - r.top;
      this.mouse.x = x;
      this.mouse.y = y;

      const hit = this.findSlipAt(x, y);
      if (!hit) return;
      if (ev.button === 0) {
        this.stampSlip(hit, 'red');
      } else if (ev.button === 2) {
        this.stampSlip(hit, 'green');
      }
    };

    const onCtx = (ev: MouseEvent) => ev.preventDefault();

    const onKey = (ev: KeyboardEvent) => {
      this.audio.wake();
      const k = ev.key.toLowerCase();
      if (k === 'r') {
        this.loadEdition(this.edIdx, false);
      } else if (k === 'm') {
        this.soundBtn.click();
      } else if (ev.key === ' ') {
        ev.preventDefault();
        const hit = this.findSlipAt(this.mouse.x, this.mouse.y);
        if (hit) this.stampSlip(hit, 'green');
      }
    };

    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerdown', onDown);
    this.canvas.addEventListener('contextmenu', onCtx);
    window.addEventListener('keydown', onKey);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKey));
  }

  private getLaneY(lane: number): number {
    const top = 165;
    const bot = this.cssH - 92;
    return top + ((bot - top) / 2) * lane;
  }

  private findSlipAt(x: number, y: number): ActiveSlip | null {
    for (let i = this.slips.length - 1; i >= 0; i--) {
      const s = this.slips[i];
      if (s.stamped !== 'none') continue;
      const sy = this.getLaneY(s.lane);
      if (x >= s.x - 10 && x <= s.x + s.w + 10 && y >= sy - s.h * 0.5 - 8 && y <= sy + s.h * 0.5 + 8) {
        return s;
      }
    }
    return null;
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      this.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0, maxLife: 0.35, color });
    }
  }

  private stampSlip(slip: ActiveSlip, action: 'red' | 'green'): void {
    const sy = this.getLaneY(slip.lane);
    const cx = slip.x + slip.w * 0.5;
    slip.stamped = action;
    slip.stampAge = 0;

    if (action === 'red') {
      if (slip.flaw !== null) {
        // Caught a genuine fallacy/error!
        this.combo += 1;
        const pts = 150 * Math.min(4, 1 + Math.floor(this.combo / 3));
        this.score += pts;
        this.handledCount += 1;
        this.shakeMag = 5.5;
        this.audio.playCrystalShatter();
        this.spawnSparks(cx, sy, 18, '#fb7185');
        this.callouts.push({ x: cx, y: sy - 24, text: `CAUGHT ${slip.flaw} +${pts}`, color: '#fde047', life: 0, maxLife: 1.0 });
      } else {
        // Over-edited a verified fact!
        this.penalize(cx, sy, 'VERIFIED FACT CUT!');
      }
    } else {
      if (slip.flaw === null) {
        this.combo += 1;
        const pts = 120 * Math.min(4, 1 + Math.floor(this.combo / 3));
        this.score += pts;
        this.handledCount += 1;
        this.shakeMag = 2.8;
        this.audio.playStarChime(2);
        this.spawnSparks(cx, sy, 14, '#34d399');
        this.callouts.push({ x: cx, y: sy - 24, text: `PRINTED +${pts}`, color: '#34d399', life: 0, maxLife: 0.9 });
      } else {
        this.penalize(cx, sy, `PRINTED ${slip.flaw}!`);
      }
    }

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveProgress();
    }

    if (!this.edition.isEndless && this.handledCount >= this.edition.targetClears) {
      this.clearedEds.add(this.edition.id);
      this.saveProgress();
      this.audio.playSolved();
      const nextIdx = (this.edIdx + 1) % EDITIONS.length;
      this.loadEdition(nextIdx, true);
    }
  }

  private penalize(x: number, y: number, msg: string): void {
    this.credibility -= 1;
    this.combo = 0;
    this.shakeMag = 8.5;
    this.audio.playPlayerHit();
    this.spawnSparks(x, y, 20, '#f87171');
    this.callouts.push({ x, y: y - 24, text: msg, color: '#f87171', life: 0, maxLife: 1.05 });
    if (this.credibility <= 0) {
      this.respawnTimer = 0.95;
      this.callouts.push({
        x: this.cssW * 0.5,
        y: this.cssH * 0.5,
        text: 'EDITION PULLED · RESTARTING',
        color: '#f87171',
        life: 0,
        maxLife: 0.95,
      });
    }
  }

  private loadEdition(idx: number, keepScore = false): void {
    this.edIdx = Math.max(0, Math.min(EDITIONS.length - 1, idx));
    this.slips = [];
    this.sparks = [];
    this.callouts = [];
    this.credibility = this.maxCred;
    this.handledCount = 0;
    this.spawnTimer = 0.4;
    this.respawnTimer = 0;
    if (!keepScore) {
      this.score = 0;
      this.combo = 0;
    }
    this.spawnSlip();
    this.renderDots();
    this.renderVitals();
  }

  private spawnSlip(): void {
    const lane = this.nextSlipId % 3;
    const tpl = this.edition.slips[Math.floor(Math.random() * this.edition.slips.length)];
    const spd = this.edition.speed + (this.edition.isEndless ? Math.min(90, this.handledCount * 2.5) : 0);
    const w = Math.min(340, Math.max(250, tpl.text.length * 6.5));
    this.slips.push({
      id: this.nextSlipId++,
      lane,
      x: -w + 20,
      w,
      h: 56,
      text: tpl.text,
      flaw: tpl.flaw,
      speed: spd,
      stamped: 'none',
      stampAge: 0,
    });
  }

  private renderDots(): void {
    this.dotsEl.innerHTML = EDITIONS.map((ed, i) => {
      const active = i === this.edIdx;
      const done = this.clearedEds.has(ed.id);
      if (ed.isEndless) {
        return `<button type="button" class="hud-dot sandbox${active ? ' active' : ''}" data-idx="${i}">Endless</button>`;
      }
      return `<button type="button" class="hud-dot${active ? ' active' : ''}${done ? ' solved' : ''}" data-idx="${i}" title="${ed.title}">
        <span>${ed.id}</span>
        <i class="star-dot"></i>
      </button>`;
    }).join('');
    this.dotsEl.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadEdition(Number(btn.dataset.idx), false));
    });
  }

  private renderVitals(): void {
    const key = `${this.credibility}:${this.handledCount}:${this.score}:${this.combo}:${this.edIdx}`;
    if (key === this.lastVitalsKey) return;
    this.lastVitalsKey = key;

    const pips = Array.from({ length: this.maxCred }, (_, i) =>
      `<i class="vital-pip${i < this.credibility ? ' on' : ''}"></i>`
    ).join('');
    const prog = this.edition.isEndless
      ? `${this.handledCount}`
      : `${this.handledCount}/${this.edition.targetClears}`;
    const comboHtml = this.combo > 1 ? `<span class="vital-combo">×${this.combo}</span>` : '';

    this.vitalsEl.innerHTML = `
      <span class="vital-group" title="Public Credibility">${pips}</span>
      <span class="vital-sep"></span>
      <span class="vital-wave">${prog}</span>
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

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.cssW = Math.max(320, Math.round(rect.width));
      this.cssH = Math.max(240, Math.round(rect.height));
      if (this.canvas.width !== Math.round(this.cssW * dpr) || this.canvas.height !== Math.round(this.cssH * dpr)) {
        this.canvas.width = Math.round(this.cssW * dpr);
        this.canvas.height = Math.round(this.cssH * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.respawnTimer > 0) {
        this.respawnTimer = Math.max(0, this.respawnTimer - dt);
        if (this.respawnTimer === 0) this.loadEdition(this.edIdx, false);
      } else {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = Math.max(1.35, 2.35 - this.edIdx * 0.25);
          this.spawnSlip();
        }

        const rollerX = this.cssW - 64;
        for (let i = this.slips.length - 1; i >= 0; i--) {
          const s = this.slips[i];
          if (s.stamped === 'red') {
            s.stampAge += dt;
            if (s.stampAge >= 0.28) this.slips.splice(i, 1);
            continue;
          }
          if (s.stamped === 'green') {
            s.x += s.speed * 3.8 * dt;
            if (s.x > rollerX + 40) this.slips.splice(i, 1);
            continue;
          }

          s.x += s.speed * dt;
          if (s.x + s.w >= rollerX) {
            const sy = this.getLaneY(s.lane);
            this.slips.splice(i, 1);
            if (s.flaw !== null) {
              this.penalize(rollerX - 40, sy, `MISSED ${s.flaw}!`);
            } else {
              // Clean fact rolled safely into the press!
              this.score += 100;
              this.handledCount += 1;
              this.audio.playSnap();
              this.spawnSparks(rollerX, sy, 8, '#34d399');
              this.callouts.push({ x: rollerX - 45, y: sy - 20, text: 'PUBLISHED +100', color: '#34d399', life: 0, maxLife: 0.75 });
              if (!this.edition.isEndless && this.handledCount >= this.edition.targetClears) {
                this.clearedEds.add(this.edition.id);
                this.saveProgress();
                this.audio.playSolved();
                this.loadEdition((this.edIdx + 1) % EDITIONS.length, true);
                break;
              }
            }
          }
        }
      }

      this.shakeMag = Math.max(0, this.shakeMag - dt * 24);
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

    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(sx, sy);

    // Warm overhead newsroom desk lamp spotlight
    const lamp = ctx.createRadialGradient(this.cssW * 0.45, this.cssH * 0.48, 30, this.cssW * 0.48, this.cssH * 0.5, this.cssW * 0.65);
    lamp.addColorStop(0, 'rgba(251, 191, 36, 0.085)');
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Pinned Verified Dossier Fact Strip across the top of the light-table
    ctx.fillStyle = 'rgba(20, 25, 34, 0.92)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(24, 64, this.cssW - 48, 38, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(this.edition.dossier, this.cssW * 0.5, 87);

    // 3 Moving Conveyor Belts
    const rollerX = this.cssW - 64;
    for (let lane = 0; lane < 3; lane++) {
      const ly = this.getLaneY(lane);
      ctx.fillStyle = 'rgba(15, 22, 33, 0.72)';
      ctx.fillRect(0, ly - 38, rollerX, 76);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, ly - 38);
      ctx.lineTo(rollerX, ly - 38);
      ctx.moveTo(0, ly + 38);
      ctx.lineTo(rollerX, ly + 38);
      ctx.stroke();

      // Animated belt ribs
      const step = 44;
      const off = (wallSec * this.edition.speed) % step;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
      for (let bx = off; bx < rollerX; bx += step) {
        ctx.beginPath();
        ctx.moveTo(bx, ly - 36);
        ctx.lineTo(bx, ly + 36);
        ctx.stroke();
      }
    }

    // Roaring Iron Press Rollers on the right edge
    ctx.fillStyle = '#18202c';
    ctx.fillRect(rollerX, 114, 64, this.cssH - 150);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rollerX, 114);
    ctx.lineTo(rollerX, this.cssH - 36);
    ctx.stroke();

    // Spinning brass press gears
    for (let lane = 0; lane < 3; lane++) {
      const ly = this.getLaneY(lane);
      ctx.save();
      ctx.translate(rollerX + 32, ly);
      ctx.rotate(wallSec * 2.8 * (lane % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Newsprint Galley Slips scrolling across the belts!
    for (const s of this.slips) {
      const ly = this.getLaneY(s.lane);
      const hover =
        s.stamped === 'none' &&
        this.mouse.x >= s.x - 10 &&
        this.mouse.x <= s.x + s.w + 10 &&
        this.mouse.y >= ly - s.h * 0.5 - 8 &&
        this.mouse.y <= ly + s.h * 0.5 + 8;

      ctx.save();
      if (s.stamped === 'red') {
        ctx.globalAlpha = Math.max(0, 1 - s.stampAge / 0.28);
        ctx.translate(0, s.stampAge * 60);
      }

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(s.x + 3, ly - s.h * 0.5 + 4, s.w, s.h, 5);
      ctx.fill();

      // Aged newsprint paper slip
      ctx.fillStyle = hover ? '#f8f5ec' : '#ebe6d8';
      ctx.strokeStyle = s.stamped === 'red' ? '#dc2626' : s.stamped === 'green' ? '#059669' : hover ? '#f59e0b' : '#94a3b8';
      ctx.lineWidth = hover ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(s.x, ly - s.h * 0.5, s.w, s.h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 12.5px Georgia, "Times New Roman", serif';
      ctx.fillStyle = '#18181b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.text, s.x + s.w * 0.5, ly);

      // Physical ink stamp mark!
      if (s.stamped === 'red') {
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x + 14, ly);
        ctx.lineTo(s.x + s.w - 14, ly);
        ctx.stroke();
      } else if (s.stamped === 'green') {
        ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = '#059669';
        ctx.fillText('APPROVED', s.x + s.w - 42, ly - 16);
      }
      ctx.restore();
    }

    // Sparks & Callouts
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) { this.sparks.splice(i, 1); continue; }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      ctx.save();
      ctx.globalAlpha = 1 - sp.life / sp.maxLife;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.y -= 30 * dt;
      if (c.life >= c.maxLife) { this.callouts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = 1 - c.life / c.maxLife;
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    // Subtle floor stencil
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.textAlign = 'left';
    ctx.fillText(`PRESS ROOM ${this.edition.title.toUpperCase()}`, 26, this.cssH - 14);
    if (!this.hasActed) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.5)';
      ctx.textAlign = 'right';
      ctx.fillText('LEFT-CLICK = REDLINE FLAW  ·  RIGHT-CLICK / LET PASS = PRINT VERIFIED FACT', this.cssW - 26, this.cssH - 14);
    }

    ctx.restore();
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.audio.dispose();
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }
}

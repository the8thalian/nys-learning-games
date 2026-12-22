import { mountSubjectMenu } from '../../shell/subjectMenu';
import { SubjectGameDef } from '../../shell/registry';
import { LabAudio } from '../refraction-rig/audio/sound';

const STORAGE_KEY = 'nys-crossroads-action-v1';

interface CityNode {
  id: string;
  name: string;
  x: number; // 0..960
  y: number; // 0..560
  kind: 'home' | 'market' | 'oasis';
  exportGood?: string;
  payout: number;
  color: string;
}

interface HazardActor {
  id: string;
  kind: 'raider' | 'storm';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  homeX: number;
  homeY: number;
  patrolR: number;
}

interface EraDef {
  id: number;
  title: string;
  subtitle: string;
  craftName: string;
  targetSilver: number;
  timeLimitSec: number;
  windMode: 'none' | 'monsoon';
  bgTint: string;
  isEndless?: boolean;
  cities: CityNode[];
  hazards: Array<{ kind: 'raider' | 'storm'; x: number; y: number; r: number; patrolR: number; speed: number }>;
}

const ERAS: EraDef[] = [
  {
    id: 1,
    title: '01 · Silk Road',
    subtitle: '1250 CE · Haul Silk Past Pamir Blizzards & Steppe Raiders',
    craftName: 'Caravan',
    targetSilver: 450,
    timeLimitSec: 75,
    windMode: 'none',
    bgTint: '#14110c',
    cities: [
      { id: 'c1', name: 'CHANG’AN', x: 110, y: 290, kind: 'home', exportGood: 'SILK', payout: 0, color: '#fbbf24' },
      { id: 'c2', name: 'DUNHUANG OASIS', x: 340, y: 170, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'c3', name: 'KASHGAR OASIS', x: 520, y: 400, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'c4', name: 'SAMARKAND', x: 840, y: 210, kind: 'market', exportGood: 'HORSES', payout: 160, color: '#34d399' },
      { id: 'c5', name: 'BAGHDAD', x: 820, y: 440, kind: 'market', exportGood: 'GLASS', payout: 210, color: '#a78bfa' },
    ],
    hazards: [
      { kind: 'storm', x: 610, y: 185, r: 62, patrolR: 85, speed: 46 },
      { kind: 'raider', x: 440, y: 290, r: 18, patrolR: 150, speed: 115 },
      { kind: 'raider', x: 700, y: 340, r: 18, patrolR: 130, speed: 125 },
    ],
  },
  {
    id: 2,
    title: '02 · Monsoon Sea',
    subtitle: '1420 CE · Ride Shifting Indian Ocean Trade Winds',
    craftName: 'Dhow',
    targetSilver: 560,
    timeLimitSec: 80,
    windMode: 'monsoon',
    bgTint: '#08131d',
    cities: [
      { id: 'h1', name: 'HORMUZ', x: 120, y: 175, kind: 'home', exportGood: 'SILVER', payout: 0, color: '#fbbf24' },
      { id: 'h2', name: 'ADEN PORT', x: 260, y: 430, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'h3', name: 'CALICUT', x: 640, y: 245, kind: 'market', exportGood: 'PEPPER', payout: 180, color: '#34d399' },
      { id: 'h4', name: 'MALACCA', x: 855, y: 420, kind: 'market', exportGood: 'CLOVES', payout: 240, color: '#a78bfa' },
    ],
    hazards: [
      { kind: 'storm', x: 460, y: 270, r: 66, patrolR: 110, speed: 55 },
      { kind: 'raider', x: 480, y: 135, r: 19, patrolR: 145, speed: 125 },
      { kind: 'raider', x: 730, y: 350, r: 19, patrolR: 125, speed: 130 },
    ],
  },
  {
    id: 3,
    title: '03 · Steam & Coal',
    subtitle: '1848 CE · Feed Industrial Mills & Dodge Smog Fronts',
    craftName: 'Locomotive',
    targetSilver: 680,
    timeLimitSec: 80,
    windMode: 'none',
    bgTint: '#0e1015',
    cities: [
      { id: 'i1', name: 'LIVERPOOL', x: 110, y: 280, kind: 'home', exportGood: 'COTTON', payout: 0, color: '#fbbf24' },
      { id: 'i2', name: 'COAL DEPOT', x: 420, y: 145, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'i3', name: 'CANAL LOCK', x: 450, y: 435, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'i4', name: 'MANCHESTER', x: 830, y: 180, kind: 'market', exportGood: 'TEXTILES', payout: 210, color: '#34d399' },
      { id: 'i5', name: 'BIRMINGHAM', x: 830, y: 410, kind: 'market', exportGood: 'STEEL', payout: 240, color: '#a78bfa' },
    ],
    hazards: [
      { kind: 'storm', x: 630, y: 285, r: 64, patrolR: 115, speed: 60 },
      { kind: 'raider', x: 310, y: 280, r: 19, patrolR: 150, speed: 135 },
      { kind: 'raider', x: 660, y: 145, r: 19, patrolR: 130, speed: 135 },
    ],
  },
  {
    id: 4,
    title: 'Endless',
    subtitle: 'Endless Global Trade Run · Survive & Stack Silver',
    craftName: 'Merchant',
    targetSilver: 99999,
    timeLimitSec: 999,
    windMode: 'monsoon',
    bgTint: '#0b1119',
    isEndless: true,
    cities: [
      { id: 'e1', name: 'HOME PORT', x: 115, y: 280, kind: 'home', exportGood: 'CARGO', payout: 0, color: '#fbbf24' },
      { id: 'e2', name: 'NORTH OASIS', x: 460, y: 130, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'e3', name: 'SOUTH OASIS', x: 460, y: 435, kind: 'oasis', payout: 0, color: '#38bdf8' },
      { id: 'e4', name: 'EAST BAZAAR', x: 850, y: 185, kind: 'market', exportGood: 'SPICE', payout: 190, color: '#34d399' },
      { id: 'e5', name: 'GOLD HARBOR', x: 850, y: 395, kind: 'market', exportGood: 'SILK', payout: 230, color: '#a78bfa' },
    ],
    hazards: [
      { kind: 'storm', x: 620, y: 280, r: 62, patrolR: 130, speed: 58 },
      { kind: 'raider', x: 330, y: 280, r: 19, patrolR: 165, speed: 130 },
      { kind: 'raider', x: 700, y: 280, r: 19, patrolR: 160, speed: 135 },
    ],
  },
];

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

export class CrossroadsLedgerView {
  private root: HTMLElement;
  private onSwitchSubject: (id: SubjectGameDef['id']) => void;
  private audio = new LabAudio();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private dotsEl!: HTMLElement;
  private vitalsEl!: HTMLElement;
  private soundBtn!: HTMLButtonElement;

  private eraIdx = 0;
  private clearedEras = new Set<number>();
  private bestSilver = 0;

  // Live player craft state (960 x 560 logical map)
  private player = {
    x: 110,
    y: 290,
    vx: 0,
    vy: 0,
    angle: 0,
    boostTimer: 0,
    boostCd: 0,
    invuln: 0,
    cargo: '' as string,
    cargoValue: 0,
  };
  private keys = { up: false, down: false, left: false, right: false };
  private pointerTarget: { x: number; y: number } | null = null;

  private silver = 0;
  private supply = 100;
  private timeLeft = 75;
  private simSec = 0;
  private windX = 0;
  private hazards: HazardActor[] = [];
  private sparks: Spark[] = [];
  private callouts: Callout[] = [];
  private shakeMag = 0;
  private respawnTimer = 0;
  private hasMoved = false;
  private lastVitalsKey = '';

  private viewScale = 1;
  private offX = 0;
  private offY = 0;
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
    this.loadEra(0);
    this.startLoop();
  }

  private get era(): EraDef {
    return ERAS[this.eraIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { cleared?: number[]; bestSilver?: number };
      if (Array.isArray(p.cleared)) this.clearedEras = new Set(p.cleared);
      if (typeof p.bestSilver === 'number') this.bestSilver = p.bestSilver;
    } catch {
      // ignore
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cleared: Array.from(this.clearedEras), bestSilver: this.bestSilver })
      );
    } catch {
      // ignore
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="rig-viewport">
        <canvas class="rig-full-canvas" id="cl-canvas"></canvas>
        <header class="hud-top">
          <div class="hud-left-cluster">
            <div id="hud-subject-slot"></div>
            <div class="game-vitals" id="cl-vitals"></div>
          </div>
          <nav class="hud-dots" id="hud-dots"></nav>
          <div class="hud-icons">
            <button type="button" class="hud-icon-btn" id="btn-reset" title="Restart Era (R)" aria-label="Restart">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-sound" title="Sound (M)" aria-label="Sound">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
        </header>
      </div>
    `;

    this.canvas = this.root.querySelector('#cl-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.dotsEl = this.root.querySelector('#hud-dots')!;
    this.vitalsEl = this.root.querySelector('#cl-vitals')!;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    const unmount = mountSubjectMenu(
      this.root.querySelector('#hud-subject-slot')!,
      'crossroads-ledger',
      (id) => {
        this.destroy();
        this.onSwitchSubject(id);
      }
    );
    this.cleanupFns.push(unmount);

    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.loadEra(this.eraIdx));
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('active', !next);
    });

    const toBoard = (cx: number, cy: number) => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: (cx - r.left - this.offX) / this.viewScale,
        y: (cy - r.top - this.offY) / this.viewScale,
      };
    };

    const onDown = (ev: PointerEvent) => {
      this.audio.wake();
      this.hasMoved = true;
      this.pointerTarget = toBoard(ev.clientX, ev.clientY);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.buttons === 1) {
        this.pointerTarget = toBoard(ev.clientX, ev.clientY);
      }
    };
    const onUp = () => {
      this.pointerTarget = null;
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      this.audio.wake();
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') { this.keys.up = true; this.hasMoved = true; }
      else if (k === 's' || ev.key === 'ArrowDown') { this.keys.down = true; this.hasMoved = true; }
      else if (k === 'a' || ev.key === 'ArrowLeft') { this.keys.left = true; this.hasMoved = true; }
      else if (k === 'd' || ev.key === 'ArrowRight') { this.keys.right = true; this.hasMoved = true; }
      else if (ev.key === ' ') {
        ev.preventDefault();
        this.hasMoved = true;
        if (this.player.boostCd <= 0 && this.supply > 8) {
          this.player.boostTimer = 0.28;
          this.player.boostCd = 0.85;
          this.supply = Math.max(0, this.supply - 6);
          this.audio.playDash();
          this.spawnSparks(this.player.x, this.player.y, 12, '#fbbf24');
        }
      } else if (k === 'r') {
        this.loadEra(this.eraIdx);
      } else if (k === 'm') {
        this.soundBtn.click();
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') this.keys.up = false;
      else if (k === 's' || ev.key === 'ArrowDown') this.keys.down = false;
      else if (k === 'a' || ev.key === 'ArrowLeft') this.keys.left = false;
      else if (k === 'd' || ev.key === 'ArrowRight') this.keys.right = false;
    };

    this.canvas.addEventListener('pointerdown', onDown);
    this.canvas.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.cleanupFns.push(() => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 120;
      this.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0, maxLife: 0.4, color });
    }
  }

  private loadEra(idx: number): void {
    this.eraIdx = Math.max(0, Math.min(ERAS.length - 1, idx));
    const home = this.era.cities[0];
    this.player = {
      x: home.x,
      y: home.y,
      vx: 0,
      vy: 0,
      angle: 0,
      boostTimer: 0,
      boostCd: 0,
      invuln: 0.6,
      cargo: home.exportGood ?? 'GOODS',
      cargoValue: 0,
    };
    this.silver = 0;
    this.supply = 100;
    this.timeLeft = this.era.timeLimitSec;
    this.simSec = 0;
    this.respawnTimer = 0;
    this.sparks = [];
    this.callouts = [];
    this.hazards = this.era.hazards.map((h, i) => ({
      id: `hz-${i}`,
      kind: h.kind,
      x: h.x,
      y: h.y,
      vx: h.speed * (i % 2 === 0 ? 1 : -1) * 0.6,
      vy: h.speed * 0.7,
      radius: h.r,
      homeX: h.x,
      homeY: h.y,
      patrolR: h.patrolR,
    }));
    this.renderDots();
    this.renderVitals();
  }

  private renderDots(): void {
    this.dotsEl.innerHTML = ERAS.map((er, i) => {
      const active = i === this.eraIdx;
      const done = this.clearedEras.has(er.id);
      if (er.isEndless) {
        return `<button type="button" class="hud-dot sandbox${active ? ' active' : ''}" data-idx="${i}">Endless</button>`;
      }
      return `<button type="button" class="hud-dot${active ? ' active' : ''}${done ? ' solved' : ''}" data-idx="${i}" title="${er.title}">
        <span>${er.id}</span>
        <i class="star-dot"></i>
      </button>`;
    }).join('');
    this.dotsEl.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadEra(Number(btn.dataset.idx)));
    });
  }

  private renderVitals(): void {
    const sup = Math.round(this.supply);
    const t = Math.ceil(this.timeLeft);
    const windStr = this.era.windMode === 'monsoon' ? (this.windX >= 0 ? 'WIND →' : '← WIND') : '';
    const key = `${this.silver}:${sup}:${t}:${this.player.cargo}:${windStr}:${this.eraIdx}`;
    if (key === this.lastVitalsKey) return;
    this.lastVitalsKey = key;

    const goal = this.era.isEndless ? `${this.silver} Ag` : `${this.silver}/${this.era.targetSilver} Ag`;
    const supCol = sup < 28 ? '#fb7185' : sup < 55 ? '#fbbf24' : '#38bdf8';

    this.vitalsEl.innerHTML = `
      <span style="color:#fbbf24">${goal}</span>
      <span class="vital-sep"></span>
      <span style="color:${supCol}">SUP ${sup}%</span>
      <span class="vital-sep"></span>
      <span style="color:#34d399">${this.player.cargo || 'EMPTY'}</span>
      ${windStr ? `<span class="vital-sep"></span><span style="color:#7dd3fc">${windStr}</span>` : ''}
      ${!this.era.isEndless ? `<span class="vital-sep"></span><span class="vital-score">${t}s</span>` : ''}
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
      this.viewScale = Math.min((this.cssW - 32) / 960, (this.cssH - 86) / 560);
      this.offX = (this.cssW - 960 * this.viewScale) * 0.5;
      this.offY = 54 + (this.cssH - 86 - 560 * this.viewScale) * 0.5;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.respawnTimer > 0) {
        this.respawnTimer = Math.max(0, this.respawnTimer - dt);
        if (this.respawnTimer === 0) this.loadEra(this.eraIdx);
      } else {
        this.stepSim(dt);
      }

      this.shakeMag = Math.max(0, this.shakeMag - dt * 24);
      this.draw(wallSec, dt);
      this.renderVitals();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private stepSim(dt: number): void {
    this.simSec += dt;
    const p = this.player;
    p.boostTimer = Math.max(0, p.boostTimer - dt);
    p.boostCd = Math.max(0, p.boostCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);

    // Monsoon wind flips smoothly every 12 seconds!
    this.windX = this.era.windMode === 'monsoon' ? Math.sin(this.simSec * 0.45) * 95 : 0;

    // Movement input (WASD or Click-Drag follow)
    let ix = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    let iy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
    if (ix === 0 && iy === 0 && this.pointerTarget) {
      const dx = this.pointerTarget.x - p.x;
      const dy = this.pointerTarget.y - p.y;
      if (Math.hypot(dx, dy) > 12) {
        ix = dx;
        iy = dy;
      }
    }

    const maxSpd = p.boostTimer > 0 ? 350 : 215;
    if (ix !== 0 || iy !== 0) {
      const l = Math.hypot(ix, iy);
      p.vx += (ix / l) * 980 * dt;
      p.vy += (iy / l) * 980 * dt;
      const s = Math.hypot(p.vx, p.vy);
      if (s > maxSpd) {
        p.vx = (p.vx / s) * maxSpd;
        p.vy = (p.vy / s) * maxSpd;
      }
      p.angle = Math.atan2(p.vy, p.vx);
    } else {
      const drag = Math.pow(0.01, dt);
      p.vx *= drag;
      p.vy *= drag;
    }

    p.x = Math.max(26, Math.min(934, p.x + (p.vx + this.windX) * dt));
    p.y = Math.max(26, Math.min(534, p.y + p.vy * dt));

    // Drain supply & timer once underway
    if (this.hasMoved) {
      this.supply = Math.max(0, this.supply - 3.6 * dt);
      if (!this.era.isEndless) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
      }
      if (this.supply <= 0 || (!this.era.isEndless && this.timeLeft <= 0)) {
        this.respawnTimer = 0.95;
        this.shakeMag = 9;
        this.audio.playPlayerHit();
        this.callouts.push({
          x: p.x,
          y: p.y - 20,
          text: this.supply <= 0 ? 'OUT OF SUPPLIES' : 'SEASON ENDED',
          color: '#fb7185',
          life: 0,
          maxLife: 0.95,
        });
        return;
      }
    }

    // City docking & trade loop!
    for (const c of this.era.cities) {
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      if (d > 38) continue;

      if (c.kind === 'oasis') {
        if (this.supply < 99) {
          this.supply = Math.min(100, this.supply + 70 * dt);
          if (Math.random() < 0.25) this.spawnSparks(c.x, c.y, 1, '#38bdf8');
        }
      } else if (c.kind === 'market') {
        if (p.cargo && p.cargoValue === 0) {
          // Deliver export from home -> get paid + load valuable return goods!
          this.silver += c.payout;
          p.cargo = c.exportGood ?? 'SPICE';
          p.cargoValue = Math.round(c.payout * 0.85);
          this.supply = Math.min(100, this.supply + 30);
          this.audio.playStarChime(2);
          this.spawnSparks(c.x, c.y, 18, '#34d399');
          this.callouts.push({ x: c.x, y: c.y - 26, text: `+${c.payout} Ag · LOADED ${p.cargo}`, color: '#34d399', life: 0, maxLife: 1.1 });
        }
      } else if (c.kind === 'home') {
        this.supply = Math.min(100, this.supply + 65 * dt);
        if (p.cargoValue > 0) {
          this.silver += p.cargoValue;
          const earned = p.cargoValue;
          p.cargo = c.exportGood ?? 'SILK';
          p.cargoValue = 0;
          this.audio.playStarChime(3);
          this.spawnSparks(c.x, c.y, 22, '#fbbf24');
          this.callouts.push({ x: c.x, y: c.y - 26, text: `SOLD +${earned} Ag · LOADED ${p.cargo}`, color: '#fbbf24', life: 0, maxLife: 1.1 });
        }
      }

      if (this.silver > this.bestSilver) {
        this.bestSilver = this.silver;
        this.saveProgress();
      }

      if (!this.era.isEndless && this.silver >= this.era.targetSilver) {
        this.clearedEras.add(this.era.id);
        this.saveProgress();
        this.audio.playSolved();
        const nextIdx = (this.eraIdx + 1) % ERAS.length;
        this.loadEra(nextIdx);
        return;
      }
    }

    // Move Storms & Raiders!
    for (const h of this.hazards) {
      if (h.kind === 'raider') {
        const dp = Math.hypot(p.x - h.x, p.y - h.y);
        const dh = Math.hypot(h.x - h.homeX, h.y - h.homeY);
        if (dp < 165 && dh < h.patrolR + 40 && this.hasMoved) {
          // Chase player caravan!
          h.vx += ((p.x - h.x) / Math.max(1, dp)) * 220 * dt;
          h.vy += ((p.y - h.y) / Math.max(1, dp)) * 220 * dt;
        } else if (dh > h.patrolR) {
          h.vx += ((h.homeX - h.x) / Math.max(1, dh)) * 180 * dt;
          h.vy += ((h.homeY - h.y) / Math.max(1, dh)) * 180 * dt;
        }
        const spd = Math.hypot(h.vx, h.vy);
        if (spd > 135) {
          h.vx = (h.vx / spd) * 135;
          h.vy = (h.vy / spd) * 135;
        }
      } else {
        // Storm sweeps smoothly around its region
        const dh = Math.hypot(h.x - h.homeX, h.y - h.homeY);
        if (dh > h.patrolR) {
          h.vx += ((h.homeX - h.x) / Math.max(1, dh)) * 60 * dt;
          h.vy += ((h.homeY - h.y) / Math.max(1, dh)) * 60 * dt;
        }
      }

      h.x += h.vx * dt;
      h.y += h.vy * dt;

      const distP = Math.hypot(p.x - h.x, p.y - h.y);
      if (h.kind === 'storm' && distP < h.radius) {
        this.supply = Math.max(0, this.supply - 18 * dt);
        p.vx *= 0.92;
        p.vy *= 0.92;
      } else if (h.kind === 'raider' && distP < h.radius + 14 && p.invuln <= 0) {
        p.invuln = 1.4;
        this.supply = Math.max(0, this.supply - 26);
        this.silver = Math.max(0, this.silver - 40);
        this.shakeMag = 8;
        this.audio.playPlayerHit();
        this.spawnSparks(p.x, p.y, 18, '#fb7185');
        this.callouts.push({ x: p.x, y: p.y - 22, text: 'AMBUSH! -40 Ag', color: '#fb7185', life: 0, maxLife: 1.0 });
      }
    }
  }

  private draw(wallSec: number, dt: number): void {
    const ctx = this.ctx;
    const sx = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    ctx.fillStyle = '#06090e';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(this.offX + sx, this.offY + sy);
    ctx.scale(this.viewScale, this.viewScale);

    // Rich cartographic parchment-night map surface
    ctx.fillStyle = this.era.bgTint;
    ctx.fillRect(0, 0, 960, 560);

    // Latitude / longitude compass lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 80; x < 960; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 560);
      ctx.stroke();
    }
    for (let y = 70; y < 560; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Animated Monsoon Wind Streamlines (Era 2 & Endless)
    if (this.era.windMode === 'monsoon') {
      ctx.save();
      ctx.strokeStyle = this.windX >= 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1.8;
      for (let row = 0; row < 7; row++) {
        const y = 65 + row * 72;
        const offset = ((wallSec * this.windX * 2.2 + row * 130) % 960 + 960) % 960;
        ctx.beginPath();
        ctx.moveTo(offset - 36, y);
        ctx.lineTo(offset + 36, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Dashed trade corridors linking cities
    const home = this.era.cities[0];
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 8]);
    for (let i = 1; i < this.era.cities.length; i++) {
      const c = this.era.cities[i];
      ctx.beginPath();
      ctx.moveTo(home.x, home.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    ctx.restore();

    // Storms (blizzards / cyclones / smog clouds)
    for (const h of this.hazards) {
      if (h.kind !== 'storm') continue;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(wallSec * 1.1);
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, h.radius);
      g.addColorStop(0, 'rgba(148, 163, 184, 0.34)');
      g.addColorStop(0.7, 'rgba(56, 189, 248, 0.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.62, a, a + 1.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Trade Cities & Oases
    for (const c of this.era.cities) {
      const isGoal =
        (c.kind === 'market' && this.player.cargoValue === 0) ||
        (c.kind === 'home' && this.player.cargoValue > 0);
      ctx.save();
      ctx.translate(c.x, c.y);

      if (isGoal) {
        const ringR = 26 + ((wallSec * 24) % 18);
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = 1 - ((ringR - 26) / 18);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(c.name, 0, -30);

      ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = c.color;
      const sub =
        c.kind === 'oasis'
          ? 'REFILL SUPPLY'
          : c.kind === 'home'
            ? this.player.cargoValue > 0
              ? `SELL +${this.player.cargoValue} Ag`
              : `HOME · ${c.exportGood}`
            : `+${c.payout} Ag`;
      ctx.fillText(sub, 0, 36);
      ctx.restore();
    }

    // Patrolling Raiders / Pirate Dhows
    for (const h of this.hazards) {
      if (h.kind !== 'raider') continue;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(Math.atan2(h.vy, h.vx));
      ctx.fillStyle = '#2a0f18';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-12, -10);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player Caravan / Ship / Locomotive
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 38);
    g.addColorStop(0, p.boostTimer > 0 ? 'rgba(253,224,71,0.4)' : 'rgba(251,191,36,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = p.boostTimer > 0 ? '#fde047' : '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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
      ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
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

    // Perimeter border & subtle stencil
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, 958.5, 558.5);

    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.era.title.toUpperCase()}  //  ${this.era.subtitle.toUpperCase()}`, 18, 544);
    if (!this.hasMoved) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.5)';
      ctx.textAlign = 'right';
      ctx.fillText('WASD / DRAG TO STEER · SPACE BOOST · DELIVER GOODS BETWEEN CITIES', 942, 544);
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

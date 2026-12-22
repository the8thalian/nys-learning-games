import { mountSubjectMenu } from '../../shell/subjectMenu';
import { SubjectGameDef } from '../../shell/registry';
import { LabAudio } from '../refraction-rig/audio/sound';

const STORAGE_KEY = 'nys-sin-subtitulos-action-v1';

interface StationItem {
  id: string;
  label: string;
  x: number; // 0..960
  y: number; // 0..560
  color: string;
  shape: 'ticket' | 'cup' | 'plate' | 'bag' | 'umbrella' | 'key';
}

interface OrderDef {
  itemId: string;
  spanish: string;
  wrongReply: string;
  thanksReply: string;
}

interface PlazaScene {
  id: number;
  title: string;
  subtitle: string;
  floorColor: string;
  targetDeliveries: number;
  isEndless?: boolean;
  stations: StationItem[];
  orders: OrderDef[];
}

const SCENES: PlazaScene[] = [
  {
    id: 1,
    title: '01 · Atocha',
    subtitle: 'ESTACIÓN · RECOGE EL BILLETE CORRECTO Y ENTRÉGALO',
    floorColor: '#0e141f',
    targetDeliveries: 6,
    stations: [
      { id: 'toledo', label: 'TOLEDO · IDA Y VUELTA', x: 180, y: 120, color: '#38bdf8', shape: 'ticket' },
      { id: 'sevilla', label: 'SEVILLA · SOLO IDA', x: 480, y: 120, color: '#fbbf24', shape: 'ticket' },
      { id: 'cordoba', label: 'CÓRDOBA · ANDÉN 7', x: 780, y: 120, color: '#34d399', shape: 'ticket' },
      { id: 'mapa', label: 'MAPA DEL METRO', x: 820, y: 310, color: '#a78bfa', shape: 'ticket' },
    ],
    orders: [
      { itemId: 'toledo', spanish: '¡Un billete de ida y vuelta para Toledo!', wrongReply: '¡No! Necesito ida y vuelta para Toledo.', thanksReply: '¡Muchas gracias! ¡Al andén cuatro!' },
      { itemId: 'sevilla', spanish: 'Necesito solo de ida para Sevilla, por favor.', wrongReply: '¡Cuidado! Viajo solo de ida a Sevilla.', thanksReply: '¡Perfecto, buen día!' },
      { itemId: 'cordoba', spanish: '¿Tiene billete para Córdoba por el andén siete?', wrongReply: 'Ese no va a Córdoba… mire el tablero.', thanksReply: '¡Estupendo, gracias!' },
      { itemId: 'mapa', spanish: 'Perdone, busco un mapa del metro.', wrongReply: 'No necesito billete, solo el mapa.', thanksReply: '¡Mil gracias, qué amable!' },
    ],
  },
  {
    id: 2,
    title: '02 · Café Sol',
    subtitle: 'CAFETERÍA · SIRVE CADA PEDIDO ANTES DE QUE SE ENFRÍE',
    floorColor: '#16110e',
    targetDeliveries: 7,
    stations: [
      { id: 'avena', label: 'CAFÉ · LECHE DE AVENA', x: 165, y: 125, color: '#34d399', shape: 'cup' },
      { id: 'leche', label: 'CAFÉ · LECHE ENTERA', x: 400, y: 125, color: '#e2e8f0', shape: 'cup' },
      { id: 'te', label: 'TÉ VERDE', x: 635, y: 125, color: '#4ade80', shape: 'cup' },
      { id: 'tostada', label: 'TOSTADA CON TOMATE', x: 830, y: 125, color: '#fbbf24', shape: 'plate' },
    ],
    orders: [
      { itemId: 'avena', spanish: '¡Café con leche de avena! No tomo lactosa.', wrongReply: '¡Uy! Soy intolerante a la lactosa. Avena, por favor.', thanksReply: '¡Qué rico, gracias!' },
      { itemId: 'leche', spanish: 'Un café con leche normal, por favor.', wrongReply: 'Pedí un café con leche entera normal.', thanksReply: '¡Genial, muy amable!' },
      { itemId: 'te', spanish: 'Quiero un té verde caliente, por favor.', wrongReply: 'Mmm, eso no es té verde…', thanksReply: '¡Delicioso, gracias!' },
      { itemId: 'tostada', spanish: '¡Tengo hambre! Una tostada con tomate.', wrongReply: 'Quiero comer algo: tostada con tomate.', thanksReply: '¡Buenísimo, gracias!' },
    ],
  },
  {
    id: 3,
    title: '03 · Hallazgos',
    subtitle: 'OBJETOS PERDIDOS · ESCUCHA EL PASADO Y BUSCA EL OBJETO',
    floorColor: '#10121a',
    targetDeliveries: 7,
    stations: [
      { id: 'mochila', label: 'MOCHILA VERDE', x: 175, y: 125, color: '#34d399', shape: 'bag' },
      { id: 'maleta', label: 'MALETA ROJA', x: 410, y: 125, color: '#fb7185', shape: 'bag' },
      { id: 'paraguas', label: 'PARAGUAS NEGRO', x: 645, y: 125, color: '#94a3b8', shape: 'umbrella' },
      { id: 'llaves', label: 'LLAVES AZULES', x: 830, y: 125, color: '#38bdf8', shape: 'key' },
    ],
    orders: [
      { itemId: 'mochila', spanish: 'Ayer dejé mi mochila verde con un cuaderno.', wrongReply: 'No es mío… era una mochila verde.', thanksReply: '¡Sí, mi mochila! ¡Gracias!' },
      { itemId: 'maleta', spanish: 'Olvidé una maleta roja en el tren de las nueve.', wrongReply: 'Busco mi maleta roja, por favor.', thanksReply: '¡Qué alivio, mil gracias!' },
      { itemId: 'paraguas', spanish: 'Cuando llovía perdí un paraguas negro.', wrongReply: 'Eso no sirve para la lluvia… ¡paraguas negro!', thanksReply: '¡Exacto, muchas gracias!' },
      { itemId: 'llaves', spanish: 'Se me cayeron unas llaves azules ayer.', wrongReply: 'Solo busco mis llaves azules.', thanksReply: '¡Por fin! ¡Gracias!' },
    ],
  },
  {
    id: 4,
    title: 'Infinito',
    subtitle: 'HORA PUNTA · COMPRENSIÓN EN TIEMPO REAL',
    floorColor: '#12131c',
    targetDeliveries: 9999,
    isEndless: true,
    stations: [
      { id: 'toledo', label: 'BILLETE TOLEDO', x: 155, y: 120, color: '#38bdf8', shape: 'ticket' },
      { id: 'avena', label: 'CAFÉ AVENA', x: 370, y: 120, color: '#34d399', shape: 'cup' },
      { id: 'tostada', label: 'TOSTADA TOMATE', x: 590, y: 120, color: '#fbbf24', shape: 'plate' },
      { id: 'mochila', label: 'MOCHILA VERDE', x: 810, y: 120, color: '#a78bfa', shape: 'bag' },
    ],
    orders: [
      { itemId: 'toledo', spanish: '¡Rápido, billete de ida y vuelta a Toledo!', wrongReply: '¡No! Necesito el billete de Toledo.', thanksReply: '¡Gracias!' },
      { itemId: 'avena', spanish: '¡Un café sin lactosa con leche de avena!', wrongReply: '¡Sin lactosa! Leche de avena, por favor.', thanksReply: '¡Perfecto!' },
      { itemId: 'tostada', spanish: 'Para desayunar: ¡una tostada con tomate!', wrongReply: 'Pedí tostada con tomate.', thanksReply: '¡Qué rico!' },
      { itemId: 'mochila', spanish: 'Ayer perdí mi mochila verde en la estación.', wrongReply: 'Era una mochila verde.', thanksReply: '¡Mi mochila, gracias!' },
    ],
  },
];

interface CustomerNPC {
  id: number;
  slot: number; // 0, 1, 2
  x: number;
  y: number;
  order: OrderDef;
  patience: number;
  maxPatience: number;
  bubble: string;
  bubbleColor: string;
  leaving: boolean;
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

export class SinSubtitulosView {
  private root: HTMLElement;
  private onSwitchSubject: (id: SubjectGameDef['id']) => void;
  private audio = new LabAudio();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private dotsEl!: HTMLElement;
  private vitalsEl!: HTMLElement;
  private soundBtn!: HTMLButtonElement;

  private sceneIdx = 0;
  private clearedScenes = new Set<number>();
  private bestScore = 0;

  // Walkable avatar state (960 x 560 plaza space)
  private player = { x: 480, y: 290, vx: 0, vy: 0, facing: 0, carrying: null as StationItem | null };
  private keys = { up: false, down: false, left: false, right: false };
  private clickTarget: { x: number; y: number } | null = null;

  private customers: CustomerNPC[] = [];
  private nextNpcId = 1;
  private spawnTimer = 0.6;
  private hp = 4;
  private readonly maxHp = 4;
  private score = 0;
  private combo = 0;
  private delivered = 0;
  private shakeMag = 0;
  private respawnTimer = 0;
  private hasMoved = false;

  private sparks: Spark[] = [];
  private callouts: Callout[] = [];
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
    this.loadScene(0, false);
    this.startLoop();
  }

  private get scene(): PlazaScene {
    return SCENES[this.sceneIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { cleared?: number[]; bestScore?: number };
      if (Array.isArray(p.cleared)) this.clearedScenes = new Set(p.cleared);
      if (typeof p.bestScore === 'number') this.bestScore = p.bestScore;
    } catch {
      // ignore
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cleared: Array.from(this.clearedScenes), bestScore: this.bestScore })
      );
    } catch {
      // ignore
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="rig-viewport">
        <canvas class="rig-full-canvas" id="ss-canvas"></canvas>
        <header class="hud-top">
          <div class="hud-left-cluster">
            <div id="hud-subject-slot"></div>
            <div class="game-vitals" id="ss-vitals"></div>
          </div>
          <nav class="hud-dots" id="hud-dots"></nav>
          <div class="hud-icons">
            <button type="button" class="hud-icon-btn" id="btn-reset" title="Reiniciar (R)" aria-label="Reiniciar">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-sound" title="Sonido (M)" aria-label="Sonido">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
        </header>
      </div>
    `;

    this.canvas = this.root.querySelector('#ss-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.dotsEl = this.root.querySelector('#hud-dots')!;
    this.vitalsEl = this.root.querySelector('#ss-vitals')!;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    const unmount = mountSubjectMenu(
      this.root.querySelector('#hud-subject-slot')!,
      'sin-subtitulos',
      (id) => {
        this.destroy();
        this.onSwitchSubject(id);
      }
    );
    this.cleanupFns.push(unmount);

    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.loadScene(this.sceneIdx, false));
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
      this.clickTarget = toBoard(ev.clientX, ev.clientY);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.buttons === 1) this.clickTarget = toBoard(ev.clientX, ev.clientY);
    };
    const onUp = () => {
      this.clickTarget = null;
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      this.audio.wake();
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') { this.keys.up = true; this.hasMoved = true; this.clickTarget = null; }
      else if (k === 's' || ev.key === 'ArrowDown') { this.keys.down = true; this.hasMoved = true; this.clickTarget = null; }
      else if (k === 'a' || ev.key === 'ArrowLeft') { this.keys.left = true; this.hasMoved = true; this.clickTarget = null; }
      else if (k === 'd' || ev.key === 'ArrowRight') { this.keys.right = true; this.hasMoved = true; this.clickTarget = null; }
      else if (k === 'r') this.loadScene(this.sceneIdx, false);
      else if (k === 'm') this.soundBtn.click();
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
      const spd = 40 + Math.random() * 130;
      this.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0, maxLife: 0.4, color });
    }
  }

  private loadScene(idx: number, keepScore = false): void {
    this.sceneIdx = Math.max(0, Math.min(SCENES.length - 1, idx));
    this.player = { x: 480, y: 270, vx: 0, vy: 0, facing: Math.PI * 0.5, carrying: null };
    this.customers = [];
    this.sparks = [];
    this.callouts = [];
    this.hp = this.maxHp;
    this.delivered = 0;
    this.spawnTimer = 0.2;
    this.respawnTimer = 0;
    if (!keepScore) {
      this.score = 0;
      this.combo = 0;
    }
    this.spawnCustomer();
    this.renderDots();
    this.renderVitals();
  }

  private spawnCustomer(): void {
    const usedSlots = new Set(this.customers.filter((c) => !c.leaving).map((c) => c.slot));
    const freeSlots = [0, 1, 2].filter((s) => !usedSlots.has(s));
    if (freeSlots.length === 0) return;

    const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)];
    const order = this.scene.orders[Math.floor(Math.random() * this.scene.orders.length)];
    const slotX = 220 + slot * 260;
    const maxPat = Math.max(15, 25 - this.sceneIdx * 2);

    this.customers.push({
      id: this.nextNpcId++,
      slot,
      x: slotX,
      y: 445,
      order,
      patience: maxPat,
      maxPatience: maxPat,
      bubble: order.spanish,
      bubbleColor: '#f8fafc',
      leaving: false,
    });
  }

  private renderDots(): void {
    this.dotsEl.innerHTML = SCENES.map((sc, i) => {
      const active = i === this.sceneIdx;
      const done = this.clearedScenes.has(sc.id);
      if (sc.isEndless) {
        return `<button type="button" class="hud-dot sandbox${active ? ' active' : ''}" data-idx="${i}">Infinito</button>`;
      }
      return `<button type="button" class="hud-dot${active ? ' active' : ''}${done ? ' solved' : ''}" data-idx="${i}" title="${sc.title}">
        <span>${sc.id}</span>
        <i class="star-dot"></i>
      </button>`;
    }).join('');
    this.dotsEl.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadScene(Number(btn.dataset.idx), false));
    });
  }

  private renderVitals(): void {
    const carry = this.player.carrying ? this.player.carrying.label.split('·')[0].trim() : 'MANOS LIBRES';
    const key = `${this.hp}:${this.delivered}:${this.score}:${this.combo}:${carry}:${this.sceneIdx}`;
    if (key === this.lastVitalsKey) return;
    this.lastVitalsKey = key;

    const pips = Array.from({ length: this.maxHp }, (_, i) =>
      `<i class="vital-pip${i < this.hp ? ' on' : ''}"></i>`
    ).join('');
    const prog = this.scene.isEndless
      ? `${this.delivered}`
      : `${this.delivered}/${this.scene.targetDeliveries}`;
    const comboHtml = this.combo > 1 ? `<span class="vital-combo">×${this.combo}</span>` : '';

    this.vitalsEl.innerHTML = `
      <span class="vital-group">${pips}</span>
      <span class="vital-sep"></span>
      <span style="color:#fbbf24">${carry}</span>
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
      this.viewScale = Math.min((this.cssW - 32) / 960, (this.cssH - 86) / 560);
      this.offX = (this.cssW - 960 * this.viewScale) * 0.5;
      this.offY = 54 + (this.cssH - 86 - 560 * this.viewScale) * 0.5;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.respawnTimer > 0) {
        this.respawnTimer = Math.max(0, this.respawnTimer - dt);
        if (this.respawnTimer === 0) this.loadScene(this.sceneIdx, false);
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
    const p = this.player;
    let ix = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    let iy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
    if (ix === 0 && iy === 0 && this.clickTarget) {
      const dx = this.clickTarget.x - p.x;
      const dy = this.clickTarget.y - p.y;
      if (Math.hypot(dx, dy) > 10) {
        ix = dx;
        iy = dy;
      } else {
        this.clickTarget = null;
      }
    }

    if (ix !== 0 || iy !== 0) {
      const l = Math.hypot(ix, iy);
      p.vx = (ix / l) * 290;
      p.vy = (iy / l) * 290;
      p.facing = Math.atan2(p.vy, p.vx);
    } else {
      p.vx *= Math.pow(0.002, dt);
      p.vy *= Math.pow(0.002, dt);
    }

    p.x = Math.max(40, Math.min(920, p.x + p.vx * dt));
    p.y = Math.max(70, Math.min(485, p.y + p.vy * dt));

    // Auto-pickup when walking up to an item station!
    for (const st of this.scene.stations) {
      if (Math.hypot(p.x - st.x, p.y - st.y) < 42) {
        if (p.carrying?.id !== st.id) {
          p.carrying = st;
          this.audio.playPodDrop();
          this.spawnSparks(st.x, st.y, 10, st.color);
        }
      }
    }

    // Auto-deliver when walking up to a waiting Spanish NPC while carrying an item!
    for (const npc of this.customers) {
      if (npc.leaving) continue;
      if (this.hasMoved) {
        npc.patience = Math.max(0, npc.patience - dt);
      }
      if (npc.patience <= 0) {
        npc.leaving = true;
        this.hp -= 1;
        this.combo = 0;
        this.shakeMag = 7;
        this.audio.playPlayerHit();
        this.callouts.push({ x: npc.x, y: npc.y - 36, text: '¡DEMASIADO TARDE!', color: '#fb7185', life: 0, maxLife: 1.0 });
        if (this.hp <= 0) {
          this.respawnTimer = 0.95;
          return;
        }
        continue;
      }

      if (p.carrying && Math.hypot(p.x - npc.x, p.y - npc.y) < 56) {
        if (p.carrying.id === npc.order.itemId) {
          // Correct Spanish comprehension & delivery!
          npc.leaving = true;
          npc.bubble = npc.order.thanksReply;
          npc.bubbleColor = '#6ee7b7';
          p.carrying = null;
          this.combo += 1;
          const pts = 150 * Math.min(4, this.combo);
          this.score += pts;
          this.delivered += 1;
          this.shakeMag = 4;
          this.audio.playStarChime(this.combo);
          this.spawnSparks(npc.x, npc.y, 20, '#34d399');
          this.callouts.push({ x: npc.x, y: npc.y - 42, text: `¡BIEN! +${pts}`, color: '#34d399', life: 0, maxLife: 1.0 });

          if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.saveProgress();
          }

          if (!this.scene.isEndless && this.delivered >= this.scene.targetDeliveries) {
            this.clearedScenes.add(this.scene.id);
            this.saveProgress();
            this.audio.playSolved();
            this.loadScene((this.sceneIdx + 1) % SCENES.length, true);
            return;
          }
        } else {
          // Natural in-character Spanish correction (no red-X quiz popup!)
          npc.bubble = npc.order.wrongReply;
          npc.bubbleColor = '#fde047';
          p.carrying = null;
          this.combo = 0;
          this.shakeMag = 3.5;
          this.audio.playShieldClang();
          this.spawnSparks(npc.x, npc.y, 10, '#fbbf24');
        }
      }
    }

    // Remove leaving NPCs after they walk out
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      if (c.leaving) {
        c.y += 140 * dt;
        if (c.y > 575) this.customers.splice(i, 1);
      }
    }

    // Spawn new arriving travelers/customers
    const activeCount = this.customers.filter((c) => !c.leaving).length;
    if (activeCount < 2) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = Math.max(1.8, 3.2 - this.sceneIdx * 0.35);
        this.spawnCustomer();
      }
    }
  }

  private draw(wallSec: number, dt: number): void {
    const ctx = this.ctx;
    const sx = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    ctx.fillStyle = '#06080e';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(this.offX + sx, this.offY + sy);
    ctx.scale(this.viewScale, this.viewScale);

    // Warm Mediterranean tiled plaza floor
    ctx.fillStyle = this.scene.floorColor;
    ctx.fillRect(0, 0, 960, 560);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 60; x < 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 560);
      ctx.stroke();
    }
    for (let y = 60; y < 560; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Warm overhead lantern pools
    for (const lx of [220, 480, 740]) {
      const g = ctx.createRadialGradient(lx, 260, 15, lx, 260, 210);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.08)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, 260, 210, 0, Math.PI * 2);
      ctx.fill();
    }

    // Counter / Boarding Divider Line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(40, 365);
    ctx.lineTo(920, 365);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pickup Item Stations along the top counter
    for (const st of this.scene.stations) {
      const isHeld = this.player.carrying?.id === st.id;
      ctx.save();
      ctx.translate(st.x, st.y);

      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
      g.addColorStop(0, `${st.color}${isHeld ? '55' : '28'}`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = isHeld ? '#ffffff' : st.color;
      ctx.lineWidth = isHeld ? 3 : 2.2;
      ctx.beginPath();
      ctx.roundRect(-28, -22, 56, 44, 10);
      ctx.fill();
      ctx.stroke();

      // Draw crisp physical icon inside station
      ctx.fillStyle = st.color;
      if (st.shape === 'cup') {
        ctx.fillRect(-8, -6, 16, 14);
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(9, 1, 5, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
      } else if (st.shape === 'plate') {
        ctx.beginPath();
        ctx.ellipse(0, 2, 13, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (st.shape === 'bag') {
        ctx.fillRect(-10, -7, 20, 17);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-6, -12, 12, 6);
      } else if (st.shape === 'umbrella') {
        ctx.beginPath();
        ctx.arc(0, -1, 12, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.lineTo(0, 12);
        ctx.stroke();
      } else {
        ctx.fillRect(-13, -7, 26, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8, -2, 16, 4);
      }

      ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, 0, 38);
      ctx.restore();
    }

    // Waiting Spanish Customers / Travelers with live patience rings & speech bubbles!
    for (const npc of this.customers) {
      const ratio = Math.max(0, npc.patience / npc.maxPatience);
      const pCol = ratio < 0.3 ? '#fb7185' : ratio < 0.6 ? '#fbbf24' : '#34d399';
      ctx.save();
      ctx.translate(npc.x, npc.y);

      // Patience ring
      if (!npc.leaving) {
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = pCol;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }

      // NPC avatar circle
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -4, 6, 0, Math.PI * 2);
      ctx.fill();

      // Crisp diegetic Spanish speech callout right above NPC
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const tw = Math.min(250, ctx.measureText(npc.bubble).width + 22);
      ctx.fillStyle = 'rgba(10, 16, 26, 0.92)';
      ctx.strokeStyle = npc.leaving ? '#34d399' : 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, -66, tw, 30, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = npc.bubbleColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(npc.bubble, 0, -51, tw - 14);
      ctx.restore();
    }

    // Playable Walkable Avatar + Carried Item Orb!
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 10, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional visor dot
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 7, Math.sin(p.facing) * 7, 4, 0, Math.PI * 2);
    ctx.fill();

    // Carried item floating right in front of hands!
    if (p.carrying) {
      const ix = Math.cos(p.facing) * 24;
      const iy = Math.sin(p.facing) * 24;
      ctx.fillStyle = p.carrying.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ix, iy, 9 + Math.sin(wallSec * 8) * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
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
      c.y -= 28 * dt;
      if (c.life >= c.maxLife) { this.callouts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = 1 - c.life / c.maxLife;
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    // Border & Spanish-only floor stencil
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, 958.5, 558.5);

    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.scene.title.toUpperCase()}  //  ${this.scene.subtitle}`, 18, 544);
    if (!this.hasMoved) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.textAlign = 'right';
      ctx.fillText('WASD / CLIC PARA CAMINAR  ·  RECOGE ARRIBA Y ENTREGA ABAJO', 942, 544);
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

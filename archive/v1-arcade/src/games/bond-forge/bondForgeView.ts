import { mountSubjectMenu } from '../../shell/subjectMenu';
import { SubjectGameDef } from '../../shell/registry';
import { LabAudio } from '../refraction-rig/audio/sound';

const STORAGE_KEY = 'nys-bond-forge-action-v1';

type Elem = 'H' | 'O' | 'C' | 'N';

const ELEM_META: Record<Elem, { valence: number; radius: number; color: string; glow: string }> = {
  H: { valence: 1, radius: 17, color: '#e2e8f0', glow: 'rgba(226,232,240,0.4)' },
  O: { valence: 2, radius: 22, color: '#fb7185', glow: 'rgba(251,113,133,0.42)' },
  N: { valence: 3, radius: 22, color: '#38bdf8', glow: 'rgba(56,189,248,0.42)' },
  C: { valence: 4, radius: 24, color: '#fbbf24', glow: 'rgba(251,191,36,0.42)' },
};

interface Recipe {
  formula: string;
  name: string;
  counts: Partial<Record<Elem, number>>;
  needsDouble?: boolean;
  needsTriple?: boolean;
}

const RECIPES: Record<string, Recipe> = {
  H2O: { formula: 'H₂O', name: 'Water', counts: { H: 2, O: 1 } },
  O2: { formula: 'O₂', name: 'Oxygen Gas', counts: { O: 2 }, needsDouble: true },
  CO2: { formula: 'CO₂', name: 'Carbon Dioxide', counts: { C: 1, O: 2 }, needsDouble: true },
  NH3: { formula: 'NH₃', name: 'Ammonia', counts: { N: 1, H: 3 } },
  CH4: { formula: 'CH₄', name: 'Methane', counts: { C: 1, H: 4 } },
  HCN: { formula: 'HCN', name: 'Hydrogen Cyanide', counts: { H: 1, C: 1, N: 1 }, needsTriple: true },
  N2: { formula: 'N₂', name: 'Nitrogen Gas', counts: { N: 2 }, needsTriple: true },
};

interface ReactorStage {
  id: number;
  title: string;
  subtitle: string;
  queue: string[];
  pressureRate: number;
  isEndless?: boolean;
}

const STAGES: ReactorStage[] = [
  { id: 1, title: '01 · Octet Core', subtitle: 'Tractor-Snap Covalent Bonds · H₂O & CH₄', queue: ['H2O', 'H2O', 'CH4'], pressureRate: 2.2 },
  { id: 2, title: '02 · Double Bonds', subtitle: 'Compress Bonds (Space / Pull) · O₂ & CO₂', queue: ['O2', 'CO2', 'CO2'], pressureRate: 2.8 },
  { id: 3, title: '03 · Triple Forge', subtitle: 'High-Order Bonding · NH₃ · N₂ · HCN', queue: ['NH3', 'N2', 'HCN'], pressureRate: 3.3 },
  { id: 4, title: '04 · Exothermic', subtitle: 'High-Pressure Synthesis Gauntlet', queue: ['H2O', 'CO2', 'NH3', 'HCN', 'CH4'], pressureRate: 4.0 },
  { id: 5, title: 'Endless', subtitle: 'Endless Molecular Reactor Survival', queue: ['H2O'], pressureRate: 3.6, isEndless: true },
];

interface PhysAtom {
  id: number;
  elem: Elem;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

interface PhysBond {
  a: number;
  b: number;
  order: 1 | 2 | 3;
  pulse: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Ring {
  x: number;
  y: number;
  age: number;
  dur: number;
  color: string;
  maxR: number;
}

interface Callout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class BondForgeView {
  private root: HTMLElement;
  private onSwitchSubject: (id: SubjectGameDef['id']) => void;
  private audio = new LabAudio();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private dotsEl!: HTMLElement;
  private vitalsEl!: HTMLElement;
  private soundBtn!: HTMLButtonElement;

  private stageIdx = 0;
  private clearedStages = new Set<number>();
  private bestScore = 0;

  // Live physics chamber state
  private probe = { x: 480, y: 280, vx: 0, vy: 0 };
  private keys = { up: false, down: false, left: false, right: false };
  private mouse = { x: 480, y: 280, down: false };
  private grabbedAtomId: number | null = null;
  private atoms: PhysAtom[] = [];
  private bonds: PhysBond[] = [];
  private nextAtomId = 1;

  private recipeIdx = 0;
  private activeRecipe: Recipe = RECIPES.H2O;
  private pressure = 0; // 0..100
  private score = 0;
  private combo = 0;
  private synthesizedCount = 0;
  private shakeMag = 0;
  private respawnTimer = 0;
  private hasInteracted = false;

  private particles: Particle[] = [];
  private rings: Ring[] = [];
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

  private get stage(): ReactorStage {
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
        <canvas class="rig-full-canvas" id="bf-canvas"></canvas>
        <header class="hud-top">
          <div class="hud-left-cluster">
            <div id="hud-subject-slot"></div>
            <div class="game-vitals" id="bf-vitals"></div>
          </div>
          <nav class="hud-dots" id="hud-dots"></nav>
          <div class="hud-icons">
            <button type="button" class="hud-icon-btn" id="btn-reset" title="Restart Chamber (R)" aria-label="Restart">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-sound" title="Sound (M)" aria-label="Sound">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
        </header>
      </div>
    `;

    this.canvas = this.root.querySelector('#bf-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.dotsEl = this.root.querySelector('#hud-dots')!;
    this.vitalsEl = this.root.querySelector('#bf-vitals')!;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;
    this.canvas.style.cursor = 'crosshair';

    const unmount = mountSubjectMenu(
      this.root.querySelector('#hud-subject-slot')!,
      'bond-forge',
      (id) => {
        this.destroy();
        this.onSwitchSubject(id);
      }
    );
    this.cleanupFns.push(unmount);

    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.loadStage(this.stageIdx, false));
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
      this.hasInteracted = true;
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = ev.clientX - r.left;
      this.mouse.y = ev.clientY - r.top;

      if (ev.button === 0) {
        this.mouse.down = true;
        // Grab nearest atom within 48px of cursor
        let best: PhysAtom | null = null;
        let bestD = 52;
        for (const a of this.atoms) {
          const d = Math.hypot(a.x - this.mouse.x, a.y - this.mouse.y);
          if (d < bestD) {
            bestD = d;
            best = a;
          }
        }
        this.grabbedAtomId = best ? best.id : null;
        if (best) this.audio.playSnap();
      } else if (ev.button === 2) {
        // Right-click cleaves a nearby bond OR upgrades/pulses catalyst
        if (!this.cleaveBondNear(this.mouse.x, this.mouse.y)) {
          this.catalystPulse(this.mouse.x, this.mouse.y);
        }
      }
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.button === 0) {
        this.mouse.down = false;
        this.grabbedAtomId = null;
      }
    };

    const onCtx = (ev: MouseEvent) => ev.preventDefault();

    const onKeyDown = (ev: KeyboardEvent) => {
      this.audio.wake();
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') { this.keys.up = true; this.hasInteracted = true; }
      else if (k === 's' || ev.key === 'ArrowDown') { this.keys.down = true; this.hasInteracted = true; }
      else if (k === 'a' || ev.key === 'ArrowLeft') { this.keys.left = true; this.hasInteracted = true; }
      else if (k === 'd' || ev.key === 'ArrowRight') { this.keys.right = true; this.hasInteracted = true; }
      else if (ev.key === ' ') {
        ev.preventDefault();
        this.hasInteracted = true;
        this.catalystPulse(this.mouse.x, this.mouse.y);
      } else if (k === 'r') {
        this.loadStage(this.stageIdx, false);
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

    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    this.canvas.addEventListener('contextmenu', onCtx);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.cleanupFns.push(() => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  private getBondOrderSum(atomId: number): number {
    let sum = 0;
    for (const b of this.bonds) {
      if (b.a === atomId || b.b === atomId) sum += b.order;
    }
    return sum;
  }

  private getOpenValence(atom: PhysAtom): number {
    return ELEM_META[atom.elem].valence - this.getBondOrderSum(atom.id);
  }

  private cleaveBondNear(x: number, y: number): boolean {
    for (let i = this.bonds.length - 1; i >= 0; i--) {
      const b = this.bonds[i];
      const a1 = this.atoms.find((a) => a.id === b.a);
      const a2 = this.atoms.find((a) => a.id === b.b);
      if (!a1 || !a2) continue;
      const mx = (a1.x + a2.x) * 0.5;
      const my = (a1.y + a2.y) * 0.5;
      if (Math.hypot(x - mx, y - my) <= 32) {
        this.bonds.splice(i, 1);
        this.audio.playSnap();
        this.spawnSparks(mx, my, 10, '#fb7185');
        return true;
      }
    }
    return false;
  }

  /** Catalyst pulse: upgrades any nearby single/double bond if both atoms still have open valence electrons! */
  private catalystPulse(x: number, y: number): void {
    this.rings.push({ x, y, age: 0, dur: 0.34, color: '#38bdf8', maxR: 95 });
    let upgraded = false;
    for (const b of this.bonds) {
      const a1 = this.atoms.find((a) => a.id === b.a);
      const a2 = this.atoms.find((a) => a.id === b.b);
      if (!a1 || !a2) continue;
      const mx = (a1.x + a2.x) * 0.5;
      const my = (a1.y + a2.y) * 0.5;
      if (Math.hypot(mx - x, my - y) <= 110 && b.order < 3) {
        if (this.getOpenValence(a1) >= 1 && this.getOpenValence(a2) >= 1) {
          b.order = (b.order + 1) as 2 | 3;
          b.pulse = 1;
          upgraded = true;
          this.spawnSparks(mx, my, 14, '#fde047');
          this.callouts.push({
            x: mx,
            y: my - 16,
            text: b.order === 2 ? 'DOUBLE BOND =' : 'TRIPLE BOND ≡',
            color: '#fde047',
            life: 0,
            maxLife: 0.85,
          });
        }
      }
    }
    if (upgraded) {
      this.audio.playBouncePing(4);
      this.shakeMag = Math.max(this.shakeMag, 4);
      this.checkCompletedMolecules();
    } else {
      this.audio.playDash();
    }
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.3,
        color,
      });
    }
  }

  private loadStage(idx: number, keepScore = false): void {
    this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
    this.recipeIdx = 0;
    this.pressure = 0;
    this.synthesizedCount = 0;
    this.atoms = [];
    this.bonds = [];
    this.grabbedAtomId = null;
    this.respawnTimer = 0;
    if (!keepScore) {
      this.score = 0;
      this.combo = 0;
    }
    this.probe = { x: Math.max(300, this.cssW * 0.5), y: Math.max(220, this.cssH * 0.5), vx: 0, vy: 0 };
    this.pickNextRecipe();
    this.renderDots();
    this.renderVitals();
  }

  private pickNextRecipe(): void {
    const keys = Object.keys(RECIPES);
    const key = this.stage.isEndless
      ? keys[Math.floor(Math.random() * keys.length)]
      : this.stage.queue[this.recipeIdx % this.stage.queue.length];
    this.activeRecipe = RECIPES[key];
    this.ensureAtomsForRecipe(this.activeRecipe);
  }

  private ensureAtomsForRecipe(rec: Recipe): void {
    const curCounts: Record<Elem, number> = { H: 0, O: 0, C: 0, N: 0 };
    for (const a of this.atoms) curCounts[a.elem] += 1;

    const w = Math.max(760, this.cssW);
    const h = Math.max(460, this.cssH);

    for (const [el, need] of Object.entries(rec.counts) as Array<[Elem, number]>) {
      const deficit = Math.max(0, need - curCounts[el]);
      for (let i = 0; i < deficit; i++) {
        this.atoms.push({
          id: this.nextAtomId++,
          elem: el,
          x: 110 + Math.random() * (w - 220),
          y: 120 + Math.random() * (h - 220),
          vx: (Math.random() - 0.5) * 70,
          vy: (Math.random() - 0.5) * 70,
          radius: ELEM_META[el].radius,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    // Add 1 extra ambient distractor atom so the chamber feels alive
    if (this.atoms.length < 7) {
      const extra: Elem = (['H', 'O', 'C', 'N'] as Elem[])[this.nextAtomId % 4];
      this.atoms.push({
        id: this.nextAtomId++,
        elem: extra,
        x: 110 + Math.random() * (w - 220),
        y: 120 + Math.random() * (h - 220),
        vx: (Math.random() - 0.5) * 65,
        vy: (Math.random() - 0.5) * 65,
        radius: ELEM_META[extra].radius,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private checkCompletedMolecules(): void {
    // Find connected components of atoms
    const visited = new Set<number>();
    for (const start of this.atoms) {
      if (visited.has(start.id)) continue;
      const comp: PhysAtom[] = [];
      const stack = [start];
      visited.add(start.id);
      while (stack.length > 0) {
        const cur = stack.pop()!;
        comp.push(cur);
        for (const b of this.bonds) {
          const otherId = b.a === cur.id ? b.b : b.b === cur.id ? b.a : null;
          if (otherId !== null && !visited.has(otherId)) {
            const other = this.atoms.find((x) => x.id === otherId);
            if (other) {
              visited.add(otherId);
              stack.push(other);
            }
          }
        }
      }

      if (comp.length < 2) continue;
      // Check if every atom in this molecule has 0 open valence electrons (Octet / Duet complete!)
      if (!comp.every((a) => this.getOpenValence(a) === 0)) continue;

      // Check if composition matches activeRecipe
      const counts: Partial<Record<Elem, number>> = {};
      for (const a of comp) counts[a.elem] = (counts[a.elem] ?? 0) + 1;
      const targetCounts = this.activeRecipe.counts;
      const elems: Elem[] = ['H', 'O', 'C', 'N'];
      const matches = elems.every((e) => (counts[e] ?? 0) === (targetCounts[e] ?? 0));
      if (!matches) continue;

      // SYNTHESIS COMPLETE!!
      const cx = comp.reduce((s, a) => s + a.x, 0) / comp.length;
      const cy = comp.reduce((s, a) => s + a.y, 0) / comp.length;
      const compIds = new Set(comp.map((a) => a.id));

      this.atoms = this.atoms.filter((a) => !compIds.has(a.id));
      this.bonds = this.bonds.filter((b) => !compIds.has(b.a) && !compIds.has(b.b));
      if (this.grabbedAtomId && compIds.has(this.grabbedAtomId)) this.grabbedAtomId = null;

      this.combo += 1;
      const pts = 200 * Math.min(4, this.combo);
      this.score += pts;
      this.synthesizedCount += 1;
      this.pressure = Math.max(0, this.pressure - 34);
      this.shakeMag = 7.5;

      this.audio.playSolved();
      this.rings.push({ x: cx, y: cy, age: 0, dur: 0.6, color: '#34d399', maxR: 120 });
      this.spawnSparks(cx, cy, 30, '#34d399');
      this.spawnSparks(cx, cy, 16, '#fde047');
      this.callouts.push({
        x: cx,
        y: cy - 12,
        text: `${this.activeRecipe.formula} SYNTHESIZED +${pts}`,
        color: '#34d399',
        life: 0,
        maxLife: 1.2,
      });

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.saveProgress();
      }

      this.recipeIdx += 1;
      if (!this.stage.isEndless && this.synthesizedCount >= this.stage.queue.length) {
        this.clearedStages.add(this.stage.id);
        this.saveProgress();
        const nextIdx = (this.stageIdx + 1) % STAGES.length;
        this.loadStage(nextIdx, true);
        return;
      } else {
        this.pickNextRecipe();
      }
      return;
    }
  }

  private renderDots(): void {
    this.dotsEl.innerHTML = STAGES.map((st, i) => {
      const active = i === this.stageIdx;
      const done = this.clearedStages.has(st.id);
      if (st.isEndless) {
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
    const pPct = Math.round(this.pressure);
    const key = `${this.activeRecipe.formula}:${pPct}:${this.synthesizedCount}:${this.score}:${this.combo}:${this.stageIdx}`;
    if (key === this.lastVitalsKey) return;
    this.lastVitalsKey = key;

    const prog = this.stage.isEndless
      ? `${this.synthesizedCount}`
      : `${this.synthesizedCount}/${this.stage.queue.length}`;
    const pCol = pPct > 75 ? '#fb7185' : pPct > 45 ? '#fbbf24' : '#34d399';
    const comboHtml = this.combo > 1 ? `<span class="vital-combo">×${this.combo}</span>` : '';

    this.vitalsEl.innerHTML = `
      <span style="color:#fde047">FORGE ${this.activeRecipe.formula}</span>
      <span class="vital-sep"></span>
      <span style="color:${pCol}">BAR ${pPct}%</span>
      <span class="vital-sep"></span>
      <span class="vital-wave">${prog}</span>
      <span class="vital-sep"></span>
      <span class="vital-score">${this.score}</span>
      ${comboHtml}
    `;
  }

  private startLoop(): void {
    const step = (now: number) => {
      const dt = Math.min(0.04, (now - this.lastMs) / 1000);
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
        if (this.respawnTimer === 0) this.loadStage(this.stageIdx, false);
      } else {
        this.stepPhysics(dt);
      }

      this.shakeMag = Math.max(0, this.shakeMag - dt * 24);
      this.draw(wallSec, dt);
      this.renderVitals();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private stepPhysics(dt: number): void {
    // Move magnetic catalyst probe smoothly toward WASD or cursor
    const mx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const my = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
    if (mx !== 0 || my !== 0) {
      const l = Math.hypot(mx, my);
      this.probe.x += (mx / l) * 340 * dt;
      this.probe.y += (my / l) * 340 * dt;
      this.mouse.x = this.probe.x;
      this.mouse.y = this.probe.y;
    } else {
      this.probe.x += (this.mouse.x - this.probe.x) * Math.min(1, dt * 16);
      this.probe.y += (this.mouse.y - this.probe.y) * Math.min(1, dt * 16);
    }

    // Climb pressure slowly once player begins interacting
    if (this.hasInteracted) {
      this.pressure = Math.min(100, this.pressure + this.stage.pressureRate * dt);
      if (this.pressure >= 100) {
        this.respawnTimer = 0.9;
        this.shakeMag = 10;
        this.audio.playPlayerHit();
        this.callouts.push({
          x: this.cssW * 0.5,
          y: this.cssH * 0.5,
          text: 'REACTOR OVERPRESSURE',
          color: '#fb7185',
          life: 0,
          maxLife: 0.9,
        });
        return;
      }
    }

    // Tractor beam pull on grabbed atom
    if (this.grabbedAtomId !== null) {
      const ga = this.atoms.find((a) => a.id === this.grabbedAtomId);
      if (ga) {
        ga.vx += (this.mouse.x - ga.x) * 24 * dt;
        ga.vy += (this.mouse.y - ga.y) * 24 * dt;
        ga.vx *= 0.86;
        ga.vy *= 0.86;
      }
    }

    // Spring forces along covalent bonds
    for (const b of this.bonds) {
      b.pulse = Math.max(0, b.pulse - dt * 3);
      const a1 = this.atoms.find((a) => a.id === b.a);
      const a2 = this.atoms.find((a) => a.id === b.b);
      if (!a1 || !a2) continue;
      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const restLen = a1.radius + a2.radius + (b.order === 3 ? 12 : b.order === 2 ? 16 : 22);
      const force = (d - restLen) * 18;
      const fx = (dx / d) * force * dt;
      const fy = (dy / d) * force * dt;
      a1.vx += fx;
      a1.vy += fy;
      a2.vx -= fx;
      a2.vy -= fy;
    }

    // Pairwise atom collisions & automatic magnetic covalent bonding!
    for (let i = 0; i < this.atoms.length; i++) {
      for (let j = i + 1; j < this.atoms.length; j++) {
        const a1 = this.atoms[i];
        const a2 = this.atoms[j];
        const dx = a2.x - a1.x;
        const dy = a2.y - a1.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const minD = a1.radius + a2.radius + 8;

        const existingBond = this.bonds.find(
          (b) => (b.a === a1.id && b.b === a2.id) || (b.a === a2.id && b.b === a1.id)
        );

        // Snap a covalent bond when player actively brings two open-valence atoms together!
        const playerInvolved = this.grabbedAtomId === a1.id || this.grabbedAtomId === a2.id;
        if (playerInvolved && !existingBond && d < minD + 16) {
          const open1 = this.getOpenValence(a1);
          const open2 = this.getOpenValence(a2);
          if (open1 >= 1 && open2 >= 1) {
            // Auto-form higher bond order if both atoms belong to a multi-bond recipe & have room
            const order: 1 | 2 | 3 = 1;
            this.bonds.push({ a: a1.id, b: a2.id, order, pulse: 1 });
            this.audio.playBouncePing(Math.min(6, this.bonds.length));
            this.spawnSparks((a1.x + a2.x) * 0.5, (a1.y + a2.y) * 0.5, 12, '#7dd3fc');
            this.checkCompletedMolecules();
          }
        }

        // Soft elastic repulsion so atoms never stack on top of each other
        if (d < minD) {
          const push = (minD - d) * 0.45;
          const nx = dx / d;
          const ny = dy / d;
          a1.x -= nx * push;
          a1.y -= ny * push;
          a2.x += nx * push;
          a2.y += ny * push;
          a1.vx -= nx * 24 * dt;
          a1.vy -= ny * 24 * dt;
          a2.vx += nx * 24 * dt;
          a2.vy += ny * 24 * dt;
        }
      }
    }

    // Integrate positions & bounce off glass reactor walls
    const padL = 32;
    const padR = this.cssW - 32;
    const padT = 76;
    const padB = this.cssH - 42;
    for (const a of this.atoms) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vx *= Math.pow(0.55, dt);
      a.vy *= Math.pow(0.55, dt);
      if (Math.hypot(a.vx, a.vy) < 18 && a.id !== this.grabbedAtomId) {
        a.vx += (Math.random() - 0.5) * 35 * dt;
        a.vy += (Math.random() - 0.5) * 35 * dt;
      }
      if (a.x < padL + a.radius) { a.x = padL + a.radius; a.vx = Math.abs(a.vx) * 0.8; }
      if (a.x > padR - a.radius) { a.x = padR - a.radius; a.vx = -Math.abs(a.vx) * 0.8; }
      if (a.y < padT + a.radius) { a.y = padT + a.radius; a.vy = Math.abs(a.vy) * 0.8; }
      if (a.y > padB - a.radius) { a.y = padB - a.radius; a.vy = -Math.abs(a.vy) * 0.8; }
    }
  }

  private draw(wallSec: number, dt: number): void {
    const ctx = this.ctx;
    const sx = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    ctx.fillStyle = '#060a10';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(sx, sy);

    // Dark-field microscope chamber illumination + thermal pressure tint
    const pRatio = this.pressure / 100;
    const bg = ctx.createRadialGradient(
      this.cssW * 0.5,
      this.cssH * 0.5,
      30,
      this.cssW * 0.5,
      this.cssH * 0.5,
      Math.max(this.cssW, this.cssH) * 0.65
    );
    bg.addColorStop(0, pRatio > 0.65 ? 'rgba(251,113,133,0.14)' : 'rgba(56,189,248,0.09)');
    bg.addColorStop(1, 'rgba(5,9,15,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Glass reactor chamber rim
    ctx.strokeStyle = pRatio > 0.7 ? 'rgba(251,113,133,0.45)' : 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 66, this.cssW - 48, this.cssH - 102);

    // Subtle target recipe watermark in background
    ctx.save();
    ctx.font = '700 54px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.065)';
    ctx.textAlign = 'center';
    ctx.fillText(this.activeRecipe.formula, this.cssW * 0.5, this.cssH * 0.54);
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    const bondHint = this.activeRecipe.needsTriple
      ? ' · PRESS SPACE TO COMPRESS TRIPLE BOND ≡'
      : this.activeRecipe.needsDouble
        ? ' · PRESS SPACE TO COMPRESS DOUBLE BOND ='
        : '';
    ctx.fillText(
      `TARGET: ${this.activeRecipe.name.toUpperCase()} (${this.activeRecipe.formula})${bondHint}`,
      this.cssW * 0.5,
      90
    );
    ctx.restore();

    // Draw covalent bonds (single, double, triple plasma bridges)
    for (const b of this.bonds) {
      const a1 = this.atoms.find((a) => a.id === b.a);
      const a2 = this.atoms.find((a) => a.id === b.b);
      if (!a1 || !a2) continue;
      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / d;
      const ny = dx / d;
      const offsets = b.order === 1 ? [0] : b.order === 2 ? [-5, 5] : [-8, 0, 8];

      ctx.save();
      ctx.lineCap = 'round';
      for (const off of offsets) {
        ctx.strokeStyle = b.pulse > 0.1 ? '#fde047' : 'rgba(125, 211, 252, 0.78)';
        ctx.lineWidth = b.pulse > 0.1 ? 4 : 2.6;
        ctx.beginPath();
        ctx.moveTo(a1.x + nx * off, a1.y + ny * off);
        ctx.lineTo(a2.x + nx * off, a2.y + ny * off);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw magnetic tractor beam when grabbing an atom!
    if (this.grabbedAtomId !== null) {
      const ga = this.atoms.find((a) => a.id === this.grabbedAtomId);
      if (ga) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -wallSec * 65;
        ctx.beginPath();
        ctx.moveTo(this.probe.x, this.probe.y);
        ctx.lineTo(ga.x, ga.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw floating atoms with orbiting open valence electrons!
    for (const a of this.atoms) {
      const meta = ELEM_META[a.elem];
      const open = Math.max(0, this.getOpenValence(a));
      const satisfied = open === 0;
      const grabbed = a.id === this.grabbedAtomId;

      ctx.save();
      ctx.translate(a.x, a.y);

      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, a.radius + 16);
      g.addColorStop(0, satisfied ? 'rgba(52,211,153,0.45)' : meta.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius + 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = grabbed ? '#ffffff' : satisfied ? '#34d399' : meta.color;
      ctx.lineWidth = grabbed ? 3 : 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Orbiting open valence electrons (visually disappear as bonds satisfy the octet!)
      if (open > 0) {
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius + 7, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < open; i++) {
          const ang = wallSec * 2.4 + a.phase + (i * Math.PI * 2) / open;
          const ex = Math.cos(ang) * (a.radius + 7);
          const ey = Math.sin(ang) * (a.radius + 7);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = satisfied ? '#6ee7b7' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.elem, 0, 0.5);
      ctx.restore();
    }

    // Magnetic Catalyst Probe reticle
    ctx.save();
    ctx.translate(this.probe.x, this.probe.y);
    ctx.rotate(wallSec * 1.4);
    ctx.strokeStyle = this.grabbedAtomId ? '#fde047' : 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, a, a + 0.75);
      ctx.stroke();
    }
    ctx.restore();

    // Rings, particles & callouts
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.dur) { this.rings.splice(i, 1); continue; }
      const p = r.age / r.dur;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 12 + p * r.maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const sp = this.particles[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) { this.particles.splice(i, 1); continue; }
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
      if (c.life >= c.maxLife) { this.callouts.splice(i, 1); continue; }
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
    ctx.fillText(`REACTOR ${this.stage.title.toUpperCase()}  //  ${this.stage.subtitle.toUpperCase()}`, 26, this.cssH - 14);
    if (!this.hasInteracted) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.textAlign = 'right';
      ctx.fillText('DRAG ATOMS TOGETHER TO BOND · SPACE = DOUBLE/TRIPLE · R-CLICK = CUT', this.cssW - 26, this.cssH - 14);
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

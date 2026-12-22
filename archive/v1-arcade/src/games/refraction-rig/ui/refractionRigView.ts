import { mountSubjectMenu } from '../../../shell/subjectMenu';
import { SubjectGameDef } from '../../../shell/registry';
import { LabAudio } from '../audio/sound';
import { GAME_ARENAS } from '../game/arenas';
import { InputState, OpticalActionEngine } from '../game/gameEngine';
import { OpticalGameRenderer } from '../game/gameRenderer';

const STORAGE_KEY = 'nys-refraction-rig-action-v1';

interface SavedStats {
  cleared: number[];
  bestScore: number;
}

export class RefractionRigView {
  private root: HTMLElement;
  private onSwitchSubject: (id: SubjectGameDef['id']) => void;
  private audio = new LabAudio();
  private engine = new OpticalActionEngine();
  private renderer!: OpticalGameRenderer;
  private canvas!: HTMLCanvasElement;

  private arenaIdx = 0;
  private clearedArenas = new Set<number>();
  private bestScore = 0;
  private showAngles = true;
  private hasMoved = false;

  private input: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    mouseBoard: { x: 480, y: 280 },
    firing: false,
    shift: false,
  };

  private rafId: number | null = null;
  private lastFrameMs = performance.now();

  private dotsEl!: HTMLElement;
  private statsEl!: HTMLElement;
  private lastVitalsKey = '';
  private anglesBtn!: HTMLButtonElement;
  private soundBtn!: HTMLButtonElement;
  private cleanupFns: Array<() => void> = [];

  constructor(container: HTMLElement, onSwitchSubject: (id: SubjectGameDef['id']) => void) {
    this.root = container;
    this.onSwitchSubject = onSwitchSubject;
    this.loadProgress();
    this.mount();
    this.loadArena(0, false);
    this.startLoop();
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedStats>;
      if (Array.isArray(parsed.cleared)) this.clearedArenas = new Set(parsed.cleared);
      if (typeof parsed.bestScore === 'number') this.bestScore = parsed.bestScore;
    } catch {
      // ignore storage errors
    }
  }

  private saveProgress(): void {
    try {
      const payload: SavedStats = {
        cleared: Array.from(this.clearedArenas),
        bestScore: this.bestScore,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="rig-viewport">
        <canvas class="rig-full-canvas" id="rig-canvas"></canvas>

        <header class="hud-top">
          <div class="hud-left-cluster">
            <div id="hud-subject-slot"></div>
            <div class="game-vitals" id="game-vitals"></div>
          </div>

          <nav class="hud-dots" id="hud-dots" aria-label="Sectors"></nav>

          <div class="hud-icons">
            <button type="button" class="hud-icon-btn" id="btn-reset" title="Restart Sector (R)" aria-label="Restart">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-angles" title="Reflection Sightline Angle (G)" aria-label="Toggle angle readout">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M3 20 17 6"/><path d="M11 20a8 8 0 0 0-2.3-5.6"/></svg>
            </button>
            <button type="button" class="hud-icon-btn active" id="btn-sound" title="Sound (M)" aria-label="Toggle sound">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
            </button>
          </div>
        </header>
      </div>
    `;

    this.canvas = this.root.querySelector('#rig-canvas') as HTMLCanvasElement;
    this.dotsEl = this.root.querySelector('#hud-dots')!;
    this.statsEl = this.root.querySelector('#game-vitals')!;
    this.anglesBtn = this.root.querySelector('#btn-angles') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    this.renderer = new OpticalGameRenderer(this.canvas);
    this.canvas.style.cursor = 'crosshair';

    const unmountMenu = mountSubjectMenu(
      this.root.querySelector('#hud-subject-slot')!,
      'refraction-rig',
      (id) => {
        this.destroy();
        this.onSwitchSubject(id);
      }
    );
    this.cleanupFns.push(unmountMenu);

    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.loadArena(this.arenaIdx, false));
    this.anglesBtn.addEventListener('click', () => {
      this.showAngles = !this.showAngles;
      this.anglesBtn.classList.toggle('active', this.showAngles);
    });
    this.soundBtn.addEventListener('click', () => {
      const nextMuted = !this.audio.isMuted();
      this.audio.setMuted(nextMuted);
      this.soundBtn.classList.toggle('active', !nextMuted);
    });

    this.bindControls();
  }

  private bindControls(): void {
    const onPointerMove = (ev: PointerEvent) => {
      this.input.mouseBoard = this.renderer.clientToBoard(ev.clientX, ev.clientY);
    };

    const onPointerDown = (ev: PointerEvent) => {
      this.audio.wake();
      this.input.mouseBoard = this.renderer.clientToBoard(ev.clientX, ev.clientY);
      if (ev.button === 0) {
        this.hasMoved = true;
        this.input.firing = true;
        if (this.engine.firePlayerBolt()) {
          this.audio.playLaserFire();
          this.renderer.addShake(1.8);
        }
      } else if (ev.button === 2) {
        this.hasMoved = true;
        const pos = this.engine.deployMirrorPod();
        if (pos) {
          this.audio.playPodDrop();
          this.renderer.spawnRing(pos.x, pos.y, '#fbbf24', 36, 0.28);
        }
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button === 0) this.input.firing = false;
    };

    const onContextMenu = (ev: MouseEvent) => ev.preventDefault();

    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      this.audio.wake();
      const step = ev.shiftKey ? 5 : 15;
      const dir = ev.deltaY > 0 ? 1 : -1;
      this.engine.rotateNearestPod(dir * step);
      this.audio.playSnap();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      this.audio.wake();
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') {
        this.input.up = true;
        this.hasMoved = true;
      } else if (k === 's' || ev.key === 'ArrowDown') {
        this.input.down = true;
        this.hasMoved = true;
      } else if (k === 'a' || ev.key === 'ArrowLeft') {
        this.input.left = true;
        this.hasMoved = true;
      } else if (k === 'd' || ev.key === 'ArrowRight') {
        this.input.right = true;
        this.hasMoved = true;
      } else if (ev.key === ' ') {
        ev.preventDefault();
        this.hasMoved = true;
        const pos = this.engine.triggerDash(this.input);
        if (pos) {
          this.audio.playDash();
          this.renderer.addShake(2.4);
          this.renderer.spawnRing(pos.x, pos.y, '#38bdf8', 42, 0.25);
        }
      } else if (k === 'e') {
        this.hasMoved = true;
        const pos = this.engine.deployMirrorPod();
        if (pos) {
          this.audio.playPodDrop();
          this.renderer.spawnRing(pos.x, pos.y, '#fbbf24', 36, 0.28);
        }
      } else if (k === 'q') {
        this.engine.rotateNearestPod(ev.shiftKey ? 5 : 15);
        this.audio.playSnap();
      } else if (k === 'c') {
        this.engine.recallPods();
        this.audio.playSnap();
      } else if (k === 'r') {
        this.loadArena(this.arenaIdx, false);
      } else if (k === 'g') {
        this.anglesBtn.click();
      } else if (k === 'm') {
        this.soundBtn.click();
      } else if (ev.key === 'Shift') {
        this.input.shift = true;
      }
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (k === 'w' || ev.key === 'ArrowUp') this.input.up = false;
      else if (k === 's' || ev.key === 'ArrowDown') this.input.down = false;
      else if (k === 'a' || ev.key === 'ArrowLeft') this.input.left = false;
      else if (k === 'd' || ev.key === 'ArrowRight') this.input.right = false;
      else if (ev.key === 'Shift') this.input.shift = false;
    };

    const onBlur = () => {
      this.input.up = this.input.down = this.input.left = this.input.right = this.input.firing = false;
    };

    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('contextmenu', onContextMenu);
    this.canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    this.cleanupFns.push(() => {
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    });
  }

  public loadArena(idx: number, keepScore = false): void {
    this.arenaIdx = Math.max(0, Math.min(GAME_ARENAS.length - 1, idx));
    this.engine.loadArena(GAME_ARENAS[this.arenaIdx], keepScore);
    this.renderer.triggerTransition();
    this.audio.playChamberEnter();
    this.renderDots();
    this.renderVitals();
  }

  private renderDots(): void {
    this.dotsEl.innerHTML = GAME_ARENAS.map((ar, i) => {
      const active = i === this.arenaIdx;
      const done = this.clearedArenas.has(ar.id);
      if (ar.isEndless) {
        return `<button type="button" class="hud-dot sandbox${active ? ' active' : ''}" data-idx="${i}">Endless</button>`;
      }
      return `<button type="button" class="hud-dot${active ? ' active' : ''}${done ? ' solved' : ''}" data-idx="${i}" title="${ar.title}">
        <span>${ar.id}</span>
        <i class="star-dot"></i>
      </button>`;
    }).join('');

    this.dotsEl.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadArena(Number(btn.dataset.idx), false));
    });
  }

  private renderVitals(): void {
    const p = this.engine.player;
    const key = `${p.hp}:${p.maxHp}:${this.engine.pods.length}:${this.engine.arena.maxPods}:${this.engine.score}:${this.engine.combo}:${this.engine.wave}:${this.engine.arena.isEndless ? 1 : 0}`;
    if (key === this.lastVitalsKey) return;
    this.lastVitalsKey = key;
    const hearts = Array.from({ length: p.maxHp }, (_, i) =>
      `<i class="vital-pip${i < p.hp ? ' on' : ''}"></i>`
    ).join('');
    const pods = Array.from({ length: this.engine.arena.maxPods }, (_, i) =>
      `<i class="pod-pip${i < this.engine.pods.length ? ' placed' : ''}"></i>`
    ).join('');
    const comboHtml =
      this.engine.combo > 1 ? `<span class="vital-combo">×${this.engine.combo}</span>` : '';
    const waveHtml = this.engine.arena.isEndless
      ? `<span class="vital-wave">W${this.engine.wave}</span>`
      : '';

    this.statsEl.innerHTML = `
      <span class="vital-group" title="Hull Shields">${hearts}</span>
      <span class="vital-sep"></span>
      <span class="vital-group" title="Mirror Pods (Right-Click / E to drop, Scroll / Q to tilt)">${pods}</span>
      <span class="vital-sep"></span>
      ${waveHtml}
      <span class="vital-score">${this.engine.score}</span>
      ${comboHtml}
    `;
  }

  private startLoop(): void {
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastFrameMs) / 1000);
      this.lastFrameMs = now;
      const wallSec = now / 1000;

      const ev = this.engine.step(dt, this.input);

      if (ev.fired) {
        this.audio.playLaserFire();
        this.renderer.addShake(1.6);
      }
      if (ev.enemyFired) {
        this.audio.playEnemyFire();
      }
      if (ev.ricochetDepth) {
        this.audio.playBouncePing(ev.ricochetDepth);
      }
      if (ev.shieldClang) {
        this.audio.playShieldClang();
        this.renderer.spawnBurst(ev.shieldClang.x, ev.shieldClang.y, 8, '#cbd5e1', 120);
      }
      if (ev.crystalShattered) {
        this.audio.playCrystalShatter();
        this.renderer.addShake(6);
        this.renderer.spawnBurst(ev.crystalShattered.x, ev.crystalShattered.y, 18, '#7dd3fc', 170, true);
        this.renderer.spawnRing(ev.crystalShattered.x, ev.crystalShattered.y, '#7dd3fc', 68);
      }
      if (ev.gateToggled) {
        this.audio.playGateSlide(ev.gateToggled.opening);
        if (ev.gateToggled.opening) {
          const mx = (ev.gateToggled.a.x + ev.gateToggled.b.x) * 0.5;
          const my = (ev.gateToggled.a.y + ev.gateToggled.b.y) * 0.5;
          this.renderer.addShake(3);
          this.renderer.spawnRing(mx, my, ev.gateToggled.color, 52);
        }
      }
      if (ev.portalWarped) {
        this.audio.playPortalWhoosh();
        this.renderer.spawnRing(ev.portalWarped.x, ev.portalWarped.y, '#a855f7', 38, 0.25);
      }
      if (ev.enemyKilled) {
        this.audio.playExplosion(ev.enemyKilled.bank);
        this.renderer.addShake(7.5);
        this.renderer.spawnBurst(ev.enemyKilled.x, ev.enemyKilled.y, 26, '#fb7185', 210, true);
        this.renderer.spawnBurst(ev.enemyKilled.x, ev.enemyKilled.y, 14, '#fde047', 160, false);
        this.renderer.spawnRing(ev.enemyKilled.x, ev.enemyKilled.y, '#fde047', 88, 0.45);
      }
      if (ev.coreDestroyed) {
        this.audio.playExplosion(ev.coreDestroyed.bank + 1);
        this.renderer.addShake(6.5);
        this.renderer.spawnBurst(ev.coreDestroyed.x, ev.coreDestroyed.y, 24, '#34d399', 190, true);
        this.renderer.spawnRing(ev.coreDestroyed.x, ev.coreDestroyed.y, '#34d399', 82, 0.45);
      }
      if (ev.playerHit) {
        this.audio.playPlayerHit();
        this.renderer.addShake(9);
        this.renderer.spawnBurst(ev.playerHit.x, ev.playerHit.y, 20, '#f87171', 180);
        this.renderer.spawnRing(ev.playerHit.x, ev.playerHit.y, '#f87171', 64);
      }
      if (ev.exitUnlocked) {
        this.audio.playSolved();
        this.renderer.spawnRing(ev.exitUnlocked.x, ev.exitUnlocked.y, '#34d399', 110, 0.65);
        this.renderer.spawnBurst(ev.exitUnlocked.x, ev.exitUnlocked.y, 22, '#6ee7b7', 140);
      }
      if (ev.waveCleared) {
        this.audio.playSolved();
        if (this.engine.score > this.bestScore) {
          this.bestScore = this.engine.score;
          this.saveProgress();
        }
      }
      if (ev.chamberCleared) {
        this.clearedArenas.add(this.engine.arena.id);
        if (this.engine.score > this.bestScore) this.bestScore = this.engine.score;
        this.saveProgress();
        const nextIdx = (this.arenaIdx + 1) % GAME_ARENAS.length;
        this.loadArena(nextIdx, true);
      }

      // Modulate living dark-lab ambient hum with active action energy
      const energy = Math.min(1, this.engine.bolts.length / 6 + (this.engine.exitUnlocked ? 0.35 : 0));
      this.audio.updateAtmosphere(energy, 0, this.engine.exitUnlocked);

      const sight = this.engine.computeSightPreview();
      this.renderer.render(this.engine, sight, this.showAngles, this.hasMoved, wallSec, dt);
      this.renderVitals();

      this.rafId = requestAnimationFrame(step);
    };

    this.rafId = requestAnimationFrame(step);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.audio.dispose();
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }
}

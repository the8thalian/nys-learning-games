import { drawImageCover, getArtImage } from '../../shell/artLoader';
import { PlayableGameId, mountSubjectSwitcher } from '../../shell/subjectSwitcher';
import { FoleyAudio } from '../sin-subtitulos/engine/audio';
import {
  ConstructionStep,
  DRAFTING_STAGES,
  DraftingStage,
  EvaluatedBoard,
  PointEntity,
  dist,
  evaluateBoard,
} from './engine';

const STORAGE_KEY = 'drafting-table-v2-save';
const BOARD_W = 960;
const BOARD_H = 440;

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class DraftingTableGame {
  private root: HTMLElement;
  private onSwitchGame: (id: PlayableGameId) => void;
  private audio = new FoleyAudio();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;

  private stageIdx = 0;
  private completedStages = new Set<number>();
  private tool: 'compass' | 'line' = 'compass';
  private steps: ConstructionStep[] = [];
  private firstPointId: string | null = null;
  private hoveredPointId: string | null = null;
  private cursorBoard = { x: 480, y: 220 };

  private perturbRunning = false;
  private perturbPhase = 0;
  private stageSolved = false;
  private feedbackTone: 'neutral' | 'warn' | 'success' = 'neutral';
  private feedbackText = '';
  private codexOpen = false;

  private scale = 1;
  private offX = 0;
  private offY = 0;
  private rafId: number | null = null;
  private lastMs = performance.now();
  private cleanupFns: Array<() => void> = [];

  private navEl!: HTMLElement;
  private subEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private toolbarEl!: HTMLElement;
  private codexEl!: HTMLElement;
  private codexBtn!: HTMLButtonElement;
  private soundBtn!: HTMLButtonElement;

  constructor(container: HTMLElement, onSwitchGame: (id: PlayableGameId) => void) {
    this.root = container;
    this.onSwitchGame = onSwitchGame;
    this.loadProgress();
    this.mount();
    this.loadStage(this.stageIdx);
    this.startLoop();
  }

  private get stage(): DraftingStage {
    return DRAFTING_STAGES[this.stageIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { stageIdx?: number; completed?: number[] };
      if (typeof p.stageIdx === 'number') {
        this.stageIdx = Math.max(0, Math.min(DRAFTING_STAGES.length - 1, p.stageIdx));
      }
      if (Array.isArray(p.completed)) this.completedStages = new Set(p.completed);
    } catch (err) {
      console.warn('Could not read Drafting Table save:', err);
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ stageIdx: this.stageIdx, completed: Array.from(this.completedStages) })
      );
    } catch (err) {
      console.warn('Could not save Drafting Table progress:', err);
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="ss-app">
        <header class="ss-topbar">
          <div class="ss-brand">
            <div id="subject-switch-slot"></div>
            <span class="ss-location" id="dt-sub"></span>
          </div>

          <nav class="ss-stages" id="dt-stages" aria-label="Constructions"></nav>

          <div class="ss-controls">
            <button type="button" class="ss-btn" id="btn-codex" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>
              <span>Proof Codex</span>
              <span class="ss-codex-count" id="dt-codex-count">0/5</span>
            </button>
            <button type="button" class="ss-icon-btn" id="btn-sound" title="Audio (M)" aria-label="Toggle audio">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </header>

        <main class="ss-workspace">
          <section class="ss-stage-column">
            <div class="ss-canvas-wrap">
              <canvas class="ss-scene-canvas" id="dt-canvas"></canvas>
            </div>
            <section class="ss-dialogue-sheet" aria-live="polite">
              <div id="dt-status"></div>
              <div class="ss-composer" id="dt-toolbar"></div>
            </section>
          </section>
          <aside class="ss-codex hidden" id="dt-codex" aria-label="Proof Codex"></aside>
        </main>
      </div>
    `;

    this.canvas = this.root.querySelector('#dt-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.navEl = this.root.querySelector('#dt-stages')!;
    this.subEl = this.root.querySelector('#dt-sub')!;
    this.statusEl = this.root.querySelector('#dt-status')!;
    this.toolbarEl = this.root.querySelector('#dt-toolbar')!;
    this.codexEl = this.root.querySelector('#dt-codex')!;
    this.codexBtn = this.root.querySelector('#btn-codex') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    const unmountSwitcher = mountSubjectSwitcher(
      this.root.querySelector('#subject-switch-slot')!,
      'drafting-table',
      (id) => this.onSwitchGame(id)
    );
    this.cleanupFns.push(unmountSwitcher);

    this.codexBtn.addEventListener('click', () => this.toggleCodex());
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('muted', next);
    });

    const toBoard = (cx: number, cy: number) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: (cx - r.left - this.offX) / this.scale, y: (cy - r.top - this.offY) / this.scale };
    };

    const findNearPoint = (pt: { x: number; y: number }, board: EvaluatedBoard): PointEntity | null => {
      let best: PointEntity | null = null;
      let bestD = 18;
      for (const p of board.points) {
        const d = dist(pt, p);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    };

    const onMove = (ev: PointerEvent) => {
      this.cursorBoard = toBoard(ev.clientX, ev.clientY);
      const board = evaluateBoard(this.stage, this.steps, 0);
      const near = findNearPoint(this.cursorBoard, board);
      this.hoveredPointId = near ? near.id : null;
      this.canvas.style.cursor = near ? 'pointer' : 'crosshair';
    };

    const onDown = (ev: PointerEvent) => {
      if (this.perturbRunning) return;
      const pt = toBoard(ev.clientX, ev.clientY);
      const board = evaluateBoard(this.stage, this.steps, 0);
      const near = findNearPoint(pt, board);
      if (!near) {
        this.firstPointId = null;
        return;
      }

      if (!this.firstPointId) {
        this.firstPointId = near.id;
        this.audio.playTap();
      } else if (this.firstPointId !== near.id) {
        if (this.tool === 'compass') {
          this.steps.push({ kind: 'circle', center: this.firstPointId, through: near.id });
        } else {
          this.steps.push({ kind: 'line', a: this.firstPointId, b: near.id });
        }
        this.firstPointId = null;
        this.audio.playPencil();
        this.renderToolbar();
      } else {
        this.firstPointId = null;
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Tab') {
        ev.preventDefault();
        this.toggleCodex();
      } else if (ev.key === 'Escape') {
        if (this.codexOpen) this.toggleCodex(false);
        this.firstPointId = null;
      } else if (ev.key.toLowerCase() === 'z') {
        this.steps.pop();
        this.firstPointId = null;
        this.audio.playTap();
        this.renderToolbar();
      } else if (ev.key.toLowerCase() === 'm' && !(ev.target instanceof HTMLInputElement)) {
        this.soundBtn.click();
      }
    };

    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKeyDown);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKeyDown));
  }

  private loadStage(idx: number): void {
    this.stageIdx = Math.max(0, Math.min(DRAFTING_STAGES.length - 1, idx));
    this.steps = [];
    this.firstPointId = null;
    this.perturbRunning = false;
    this.perturbPhase = 0;
    this.stageSolved = this.completedStages.has(this.stage.id);
    this.feedbackTone = 'neutral';
    this.feedbackText = this.stage.prompt;
    this.saveProgress();

    this.subEl.textContent = this.stage.subtitle;
    this.renderNav();
    this.renderStatus();
    this.renderToolbar();
    this.renderCodex();
  }

  private runDragTestProof(): void {
    // Test symbolic construction across 3 perturbed positions (t = 0, -0.8, +0.8) so eyeballed guesses fail!
    const testTs = [0, -0.8, 0.8];
    for (const t of testTs) {
      const board = evaluateBoard(this.stage, this.steps, t);
      const res = this.stage.checkBoard(board);
      if (!res.ok) {
        this.audio.playMisunderstand();
        this.feedbackTone = 'warn';
        this.feedbackText = res.reason;
        this.renderStatus();
        return;
      }
    }

    // Passed all perturbations -> animate smooth drag-test proof & mark complete!
    this.perturbRunning = true;
    this.perturbPhase = 0;
    this.stageSolved = true;
    this.completedStages.add(this.stage.id);
    this.saveProgress();
    this.audio.playStageComplete();
    this.feedbackTone = 'success';
    this.feedbackText = this.stage.checkBoard(evaluateBoard(this.stage, this.steps, 0)).reason;
    this.renderNav();
    this.renderStatus();
    this.renderToolbar();
    this.renderCodex();
  }

  private renderNav(): void {
    this.navEl.innerHTML = DRAFTING_STAGES.map((st, i) => {
      const active = i === this.stageIdx;
      const done = this.completedStages.has(st.id);
      return `<button type="button" class="ss-stage-btn${active ? ' active' : ''}${done ? ' done' : ''}" data-dt="${i}">
        <span class="ss-stage-num">${st.id}</span>
        <span class="ss-stage-name">${escapeHtml(st.title)}</span>
      </button>`;
    }).join('');
    this.navEl.querySelectorAll<HTMLButtonElement>('[data-dt]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadStage(Number(btn.dataset.dt)));
    });
  }

  private renderStatus(): void {
    this.statusEl.innerHTML = `
      <div class="ss-speaker-row">
        <span class="ss-speaker">${escapeHtml(this.stage.title)}</span>
        <span class="ss-dialogue-hint">Steps: ${this.steps.length}</span>
      </div>
      <p class="ss-utterance ${this.feedbackTone === 'warn' ? 'misunderstand' : this.feedbackTone}">${escapeHtml(this.feedbackText)}</p>
    `;
  }

  private renderToolbar(): void {
    const hasNext = this.stageIdx < DRAFTING_STAGES.length - 1;
    this.toolbarEl.innerHTML = `
      <div class="ss-speak-row">
        <div class="bf-actions">
          <button type="button" class="ss-btn${this.tool === 'compass' ? ' active' : ''}" id="btn-tool-compass">Compass (Circle)</button>
          <button type="button" class="ss-btn${this.tool === 'line' ? ' active' : ''}" id="btn-tool-line">Straightedge (Line)</button>
          <button type="button" class="ss-btn" id="btn-dt-undo" ${this.steps.length === 0 ? 'disabled' : ''}>Undo</button>
          <button type="button" class="ss-btn" id="btn-dt-clear" ${this.steps.length === 0 ? 'disabled' : ''}>Clear</button>
          <button type="button" class="ss-btn" id="btn-dt-hint">Hint</button>
        </div>
        ${
          this.stageSolved
            ? hasNext
              ? `<button type="button" class="ss-primary-btn" id="btn-dt-next">Next Construction</button>`
              : `<button type="button" class="ss-primary-btn" id="btn-dt-first">Back to Stage 1</button>`
            : `<button type="button" class="ss-primary-btn" id="btn-dt-test">Drag-Test Proof</button>`
        }
      </div>
    `;

    this.toolbarEl.querySelector('#btn-tool-compass')?.addEventListener('click', () => {
      this.tool = 'compass';
      this.firstPointId = null;
      this.audio.playTap();
      this.renderToolbar();
    });
    this.toolbarEl.querySelector('#btn-tool-line')?.addEventListener('click', () => {
      this.tool = 'line';
      this.firstPointId = null;
      this.audio.playTap();
      this.renderToolbar();
    });
    this.toolbarEl.querySelector('#btn-dt-undo')?.addEventListener('click', () => {
      this.steps.pop();
      this.firstPointId = null;
      this.audio.playTap();
      this.renderStatus();
      this.renderToolbar();
    });
    this.toolbarEl.querySelector('#btn-dt-clear')?.addEventListener('click', () => {
      this.steps = [];
      this.firstPointId = null;
      this.stageSolved = false;
      this.audio.playTap();
      this.feedbackTone = 'neutral';
      this.feedbackText = this.stage.prompt;
      this.renderStatus();
      this.renderToolbar();
    });
    this.toolbarEl.querySelector('#btn-dt-hint')?.addEventListener('click', () => {
      this.feedbackTone = 'neutral';
      this.feedbackText = this.stage.hint;
      this.audio.playTap();
      this.renderStatus();
    });
    this.toolbarEl.querySelector('#btn-dt-test')?.addEventListener('click', () => this.runDragTestProof());
    this.toolbarEl.querySelector('#btn-dt-next')?.addEventListener('click', () => this.loadStage(this.stageIdx + 1));
    this.toolbarEl.querySelector('#btn-dt-first')?.addEventListener('click', () => this.loadStage(0));
  }

  private toggleCodex(force?: boolean): void {
    const next = force !== undefined ? force : !this.codexOpen;
    if (next !== this.codexOpen) this.audio.playPageFlip();
    this.codexOpen = next;
    this.codexEl.classList.toggle('hidden', !this.codexOpen);
    this.codexBtn.setAttribute('aria-expanded', String(this.codexOpen));
    this.codexBtn.classList.toggle('active', this.codexOpen);
    this.renderCodex();
  }

  private renderCodex(): void {
    const countEl = this.root.querySelector('#dt-codex-count');
    if (countEl) countEl.textContent = `${this.completedStages.size}/${DRAFTING_STAGES.length}`;
    if (!this.codexOpen) return;

    const entries = DRAFTING_STAGES.map((st) => {
      if (!this.completedStages.has(st.id)) {
        return `<div class="cx-detail">
          <div class="cx-detail-head">
            <strong>Stage ${st.id} · ${escapeHtml(st.title)}</strong>
            <span class="cx-pencil-tag">Unproved</span>
          </div>
          <p class="cx-picker-hint">Pass the drag-test proof to record this geometric theorem.</p>
        </div>`;
      }
      return `<div class="cx-detail verified">
        <div class="cx-detail-head">
          <strong>${escapeHtml(st.codexTitle)}</strong>
          <span class="cx-stamp">Proved</span>
        </div>
        <p class="cx-field-note">${escapeHtml(st.codexRule)}</p>
        <p class="cx-standard">${escapeHtml(st.standardCode)}</p>
      </div>`;
    }).join('');

    this.codexEl.innerHTML = `
      <div class="cx-header">
        <h2>Proof Codex</h2>
        <button type="button" class="cx-close" id="btn-close-codex" aria-label="Close">×</button>
      </div>
      <div class="cx-list">${entries}</div>
      <div class="cx-footer">
        <button type="button" class="cx-reset-link" id="btn-reset-dt">Reset Proofs</button>
      </div>
    `;
    this.codexEl.querySelector('#btn-close-codex')?.addEventListener('click', () => this.toggleCodex(false));
    this.codexEl.querySelector('#btn-reset-dt')?.addEventListener('click', () => {
      this.completedStages.clear();
      this.stageIdx = 0;
      this.saveProgress();
      this.loadStage(0);
    });
  }

  private startLoop(): void {
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastMs) / 1000);
      this.lastMs = now;
      if (this.perturbRunning) {
        this.perturbPhase += dt * 3.8;
        if (this.perturbPhase >= Math.PI * 2) {
          this.perturbRunning = false;
          this.perturbPhase = 0;
        }
      }
      const t = this.perturbRunning ? Math.sin(this.perturbPhase) * 0.85 : 0;
      this.drawBoard(t);
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private drawBoard(perturbT: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.scale = Math.min(w / BOARD_W, h / BOARD_H);
    this.offX = (w - BOARD_W * this.scale) * 0.5;
    this.offY = (h - BOARD_H * this.scale) * 0.5;

    ctx.fillStyle = '#D9C8AF';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);

    ctx.beginPath();
    ctx.rect(0, 0, BOARD_W, BOARD_H);
    ctx.clip();

    // Painted honey-oak architect's drafting table with pinned ivory vellum
    const deskArt = getArtImage('/art/geo-desk.jpg');
    if (deskArt.loaded) {
      drawImageCover(ctx, deskArt.img, 0, 0, BOARD_W, BOARD_H);
    } else {
      ctx.fillStyle = '#F7F3E9';
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    }

    // Subtle light architectural drafting grid inside the pinned vellum area
    ctx.strokeStyle = 'rgba(35, 85, 122, 0.075)';
    ctx.lineWidth = 1;
    for (let x = 128; x <= BOARD_W - 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x, BOARD_H - 30);
      ctx.stroke();
    }
    for (let y = 40; y <= BOARD_H - 40; y += 32) {
      ctx.beginPath();
      ctx.moveTo(116, y);
      ctx.lineTo(BOARD_W - 116, y);
      ctx.stroke();
    }

    const board = evaluateBoard(this.stage, this.steps, perturbT);

    // Draw hidden-center faint rim on Stage 5 so the circle is visually legible!
    if (this.stage.id === 5) {
      const cx = 480 + perturbT * 18;
      const cy = 225 + perturbT * 12;
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.45)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 112, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Construction circles
    for (const c of board.circles) {
      ctx.strokeStyle = 'rgba(35, 85, 122, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c.center.x, c.center.y, c.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Construction lines (extended subtly past endpoints like real drafting lines)
    for (const l of board.lines) {
      const dx = l.b.x - l.a.x;
      const dy = l.b.y - l.a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const isGiven = l.stepIdx < this.stage.buildGiven(0).givenLines.length;
      ctx.strokeStyle = isGiven ? '#1F1B16' : this.stageSolved ? '#2E5E4E' : '#23557A';
      ctx.lineWidth = isGiven ? 2.6 : 1.9;
      ctx.beginPath();
      if (isGiven) {
        ctx.moveTo(l.a.x, l.a.y);
        ctx.lineTo(l.b.x, l.b.y);
      } else {
        ctx.moveTo(l.a.x - ux * 600, l.a.y - uy * 600);
        ctx.lineTo(l.b.x + ux * 600, l.b.y + uy * 600);
      }
      ctx.stroke();
    }

    // Live Compass / Straightedge preview while placing second point
    if (this.firstPointId) {
      const p1 = board.points.find((p) => p.id === this.firstPointId);
      if (p1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(196, 91, 59, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        if (this.tool === 'compass') {
          const r = dist(p1, this.cursorBoard);
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(this.cursorBoard.x, this.cursorBoard.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Snappable points & intersections
    for (const p of board.points) {
      const hovered = p.id === this.hoveredPointId;
      const selected = p.id === this.firstPointId;
      const r = p.isGiven ? 5.5 : 4.2;
      if (hovered || selected) {
        ctx.strokeStyle = selected ? '#C45B3B' : '#23557A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = p.isGiven ? '#1F1B16' : '#C45B3B';
      ctx.strokeStyle = '#FAF7F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (p.label) {
        ctx.fillStyle = '#1F1B16';
        ctx.font = '700 14px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText(p.label, p.x + 10, p.y - 8);
      }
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

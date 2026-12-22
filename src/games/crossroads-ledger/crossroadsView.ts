import { PlayableGameId, mountSubjectSwitcher } from '../../shell/subjectSwitcher';
import { HistoricalAtlasRenderer } from './atlasCanvas';
import { AtlasAudio } from './audio';
import { CROSSROADS_CHAPTERS, CrossroadsChapter, MapNode, PolicyChoice } from './data';

const STORAGE_KEY = 'crossroads-ledger-v2-save';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class CrossroadsLedgerGame {
  private root: HTMLElement;
  private onSwitchGame: (id: PlayableGameId) => void;
  private audio = new AtlasAudio();
  private renderer!: HistoricalAtlasRenderer;
  private canvas!: HTMLCanvasElement;

  private chapIdx = 0;
  private completedChapters = new Set<number>();
  private treasury = 60;
  private supply = 60;
  private trust = 60;
  private chosenPolicy: PolicyChoice | null = null;
  private hoveredNodeId: string | null = null;
  private selectedNode: MapNode | null = null;
  private inspectedNodeIds = new Set<string>();
  private codexOpen = false;

  private rafId: number | null = null;
  private cleanupFns: Array<() => void> = [];

  private navEl!: HTMLElement;
  private regionEl!: HTMLElement;
  private metersEl!: HTMLElement;
  private scoutEl!: HTMLElement;
  private dispatchEl!: HTMLElement;
  private codexEl!: HTMLElement;
  private codexBtn!: HTMLButtonElement;
  private soundBtn!: HTMLButtonElement;

  constructor(container: HTMLElement, onSwitchGame: (id: PlayableGameId) => void) {
    this.root = container;
    this.onSwitchGame = onSwitchGame;
    this.loadProgress();
    this.mount();
    this.loadChapter(this.chapIdx);
    this.startLoop();
  }

  private get chapter(): CrossroadsChapter {
    return CROSSROADS_CHAPTERS[this.chapIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { chapIdx?: number; completed?: number[] };
      if (typeof p.chapIdx === 'number') {
        this.chapIdx = Math.max(0, Math.min(CROSSROADS_CHAPTERS.length - 1, p.chapIdx));
      }
      if (Array.isArray(p.completed)) this.completedChapters = new Set(p.completed);
    } catch (err) {
      console.warn('Could not read Crossroads Ledger save:', err);
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ chapIdx: this.chapIdx, completed: Array.from(this.completedChapters) })
      );
    } catch (err) {
      console.warn('Could not save Crossroads Ledger progress:', err);
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="ss-app">
        <header class="ss-topbar">
          <div class="ss-brand">
            <div id="subject-switch-slot"></div>
            <span class="ss-location" id="cl-region"></span>
          </div>

          <nav class="ss-stages" id="cl-stages" aria-label="Historical Eras"></nav>

          <div class="ss-controls">
            <button type="button" class="ss-btn" id="btn-codex" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>
              <span>Chronicle</span>
              <span class="ss-codex-count" id="cl-codex-count">0/5</span>
            </button>
            <button type="button" class="ss-icon-btn" id="btn-sound" title="Audio (M)" aria-label="Toggle audio">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </header>

        <main class="ss-workspace">
          <section class="ss-stage-column">
            <div class="ss-canvas-wrap">
              <canvas class="ss-scene-canvas" id="cl-canvas"></canvas>
              <div class="cl-meters-overlay" id="cl-meters"></div>
              <div class="cl-scout-card hidden" id="cl-scout"></div>
            </div>
            <section class="ss-dialogue-sheet" id="cl-dispatch" aria-live="polite"></section>
          </section>
          <aside class="ss-codex hidden" id="cl-codex" aria-label="Historical Chronicle"></aside>
        </main>
      </div>
    `;

    this.canvas = this.root.querySelector('#cl-canvas') as HTMLCanvasElement;
    this.navEl = this.root.querySelector('#cl-stages')!;
    this.regionEl = this.root.querySelector('#cl-region')!;
    this.metersEl = this.root.querySelector('#cl-meters')!;
    this.scoutEl = this.root.querySelector('#cl-scout')!;
    this.dispatchEl = this.root.querySelector('#cl-dispatch')!;
    this.codexEl = this.root.querySelector('#cl-codex')!;
    this.codexBtn = this.root.querySelector('#btn-codex') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    this.renderer = new HistoricalAtlasRenderer(this.canvas);

    const unmountSwitcher = mountSubjectSwitcher(
      this.root.querySelector('#subject-switch-slot')!,
      'crossroads-ledger',
      (id) => this.onSwitchGame(id)
    );
    this.cleanupFns.push(unmountSwitcher);

    this.codexBtn.addEventListener('click', () => this.toggleCodex());
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('muted', next);
    });

    const onMove = (ev: PointerEvent) => {
      const hit = this.renderer.hitTestNode(ev.clientX, ev.clientY, this.chapter);
      this.hoveredNodeId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    };

    const onDown = (ev: PointerEvent) => {
      const hit = this.renderer.hitTestNode(ev.clientX, ev.clientY, this.chapter);
      if (hit) {
        this.selectedNode = hit;
        this.inspectedNodeIds.add(hit.id);
        this.audio.playInspect();
        this.renderScoutCard();
      } else {
        this.selectedNode = null;
        this.renderScoutCard();
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Tab') {
        ev.preventDefault();
        this.toggleCodex();
      } else if (ev.key === 'Escape') {
        if (this.codexOpen) this.toggleCodex(false);
        this.selectedNode = null;
        this.renderScoutCard();
      } else if (ev.key.toLowerCase() === 'm' && !(ev.target instanceof HTMLInputElement)) {
        this.soundBtn.click();
      }
    };

    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKeyDown);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKeyDown));
  }

  private loadChapter(idx: number): void {
    this.chapIdx = Math.max(0, Math.min(CROSSROADS_CHAPTERS.length - 1, idx));
    this.chosenPolicy = null;
    this.selectedNode = null;
    this.inspectedNodeIds.clear();
    this.treasury = 60;
    this.supply = 60;
    this.trust = 60;
    this.saveProgress();

    this.regionEl.textContent = `${this.chapter.year} · ${this.chapter.region}`;
    this.renderNav();
    this.renderMeters();
    this.renderScoutCard();
    this.renderDispatch();
    this.renderCodex();
  }

  private renderScoutCard(): void {
    if (!this.selectedNode) {
      this.scoutEl.classList.add('hidden');
      this.scoutEl.innerHTML = '';
      return;
    }
    this.scoutEl.classList.remove('hidden');
    this.scoutEl.innerHTML = `
      <div class="cl-scout-head">
        <strong>${escapeHtml(this.selectedNode.name)}</strong>
        <button type="button" class="cl-scout-close" id="btn-close-scout" aria-label="Close report">×</button>
      </div>
      <p>${escapeHtml(this.selectedNode.scoutNote)}</p>
    `;
    this.scoutEl.querySelector('#btn-close-scout')?.addEventListener('click', () => {
      this.selectedNode = null;
      this.renderScoutCard();
    });
  }

  private renderNav(): void {
    this.navEl.innerHTML = CROSSROADS_CHAPTERS.map((ch, i) => {
      const active = i === this.chapIdx;
      const done = this.completedChapters.has(ch.id);
      return `<button type="button" class="ss-stage-btn${active ? ' active' : ''}${done ? ' done' : ''}" data-ch="${i}">
        <span class="ss-stage-num">${ch.id}</span>
        <span class="ss-stage-name">${escapeHtml(ch.title)}</span>
      </button>`;
    }).join('');
    this.navEl.querySelectorAll<HTMLButtonElement>('[data-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playPageTurn();
        this.loadChapter(Number(btn.dataset.ch));
      });
    });
  }

  private renderMeters(): void {
    const bar = (label: string, val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      const tone = clamped >= 65 ? 'good' : clamped <= 42 ? 'low' : 'mid';
      return `<div class="cl-meter">
        <span>${label}</span>
        <div class="cl-bar"><i class="${tone}" style="width:${clamped}%"></i></div>
        <strong>${clamped}</strong>
      </div>`;
    };
    this.metersEl.innerHTML = `${bar('Treasury', this.treasury)}${bar('Supply', this.supply)}${bar('Civic Trust', this.trust)}`;
  }

  private renderDispatch(): void {
    const ch = this.chapter;

    if (this.chosenPolicy) {
      const p = this.chosenPolicy;
      const hasNext = this.chapIdx < CROSSROADS_CHAPTERS.length - 1;
      const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`);
      this.dispatchEl.innerHTML = `
        <div>
          <div class="ss-speaker-row">
            <span class="ss-speaker">Season Outcome · ${escapeHtml(p.label)}</span>
            <span class="ss-dialogue-hint">Treasury ${fmt(p.deltaTreasury)} · Supply ${fmt(p.deltaSupply)} · Trust ${fmt(p.deltaTrust)}</span>
          </div>
          <p class="ss-utterance ${p.mapOutcome === 'thrive' ? 'success' : 'misunderstand'}">${escapeHtml(p.consequenceText)}</p>
        </div>

        <div class="cl-history-compare">
          <strong>Actual History Comparison (${escapeHtml(ch.year)})</strong>
          <p>${escapeHtml(ch.actualHistory)}</p>
        </div>

        <div class="ss-speak-row">
          <button type="button" class="ss-btn" id="btn-retry-ch">Try Another Policy</button>
          ${
            hasNext
              ? `<button type="button" class="ss-primary-btn" id="btn-next-ch">Next Crossroads</button>`
              : `<button type="button" class="ss-primary-btn" id="btn-first-ch">Back to 1285</button>`
          }
        </div>
      `;

      this.dispatchEl.querySelector('#btn-retry-ch')?.addEventListener('click', () => {
        this.audio.playPageTurn();
        this.loadChapter(this.chapIdx);
      });
      this.dispatchEl.querySelector('#btn-next-ch')?.addEventListener('click', () => {
        this.audio.playPageTurn();
        this.loadChapter(this.chapIdx + 1);
      });
      this.dispatchEl.querySelector('#btn-first-ch')?.addEventListener('click', () => {
        this.audio.playPageTurn();
        this.loadChapter(0);
      });
      return;
    }

    const choicesHtml = ch.choices
      .map(
        (pol) => `<button type="button" class="cl-policy-btn" data-pol="${pol.id}">
          <strong>${escapeHtml(pol.label)}</strong>
          <span>${escapeHtml(pol.summary)}</span>
        </button>`
      )
      .join('');

    this.dispatchEl.innerHTML = `
      <div>
        <div class="ss-speaker-row">
          <span class="ss-speaker">${escapeHtml(ch.dispatchSource)}</span>
          <span class="ss-dialogue-hint">Click any landmark on the map for scout reports</span>
        </div>
        <p class="ss-utterance">${escapeHtml(ch.dispatchText)}</p>
      </div>
      <div class="cl-policy-grid">${choicesHtml}</div>
    `;

    this.dispatchEl.querySelectorAll<HTMLButtonElement>('[data-pol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pol = ch.choices.find((x) => x.id === btn.dataset.pol);
        if (!pol) return;
        this.chosenPolicy = pol;
        this.treasury = Math.max(0, Math.min(100, this.treasury + pol.deltaTreasury));
        this.supply = Math.max(0, Math.min(100, this.supply + pol.deltaSupply));
        this.trust = Math.max(0, Math.min(100, this.trust + pol.deltaTrust));
        this.completedChapters.add(ch.id);
        this.saveProgress();
        this.audio.playSeal(pol.mapOutcome, ch.mapStyle);
        this.renderNav();
        this.renderMeters();
        this.renderDispatch();
        this.renderCodex();
      });
    });
  }

  private toggleCodex(force?: boolean): void {
    const next = force !== undefined ? force : !this.codexOpen;
    if (next !== this.codexOpen) this.audio.playPageTurn();
    this.codexOpen = next;
    this.codexEl.classList.toggle('hidden', !this.codexOpen);
    this.codexBtn.setAttribute('aria-expanded', String(this.codexOpen));
    this.codexBtn.classList.toggle('active', this.codexOpen);
    this.renderCodex();
  }

  private renderCodex(): void {
    const countEl = this.root.querySelector('#cl-codex-count');
    if (countEl) countEl.textContent = `${this.completedChapters.size}/${CROSSROADS_CHAPTERS.length}`;
    if (!this.codexOpen) return;

    const entries = CROSSROADS_CHAPTERS.map((ch) => {
      if (!this.completedChapters.has(ch.id)) {
        return `<div class="cx-detail">
          <div class="cx-detail-head">
            <strong>${escapeHtml(ch.year)} · ${escapeHtml(ch.title)}</strong>
            <span class="cx-pencil-tag">Unread</span>
          </div>
          <p class="cx-picker-hint">Weigh this dispatch to record the Enduring Issue.</p>
        </div>`;
      }
      return `<div class="cx-detail verified">
        <div class="cx-detail-head">
          <strong>${escapeHtml(ch.enduringIssue)}</strong>
          <span class="cx-stamp">${escapeHtml(ch.year)}</span>
        </div>
        <p class="cx-field-note">${escapeHtml(ch.codexRule)}</p>
        <p class="cx-standard">${escapeHtml(ch.standardCode)}</p>
      </div>`;
    }).join('');

    this.codexEl.innerHTML = `
      <div class="cx-header">
        <h2>Historical Chronicle</h2>
        <button type="button" class="cx-close" id="btn-close-codex" aria-label="Close">×</button>
      </div>
      <div class="cx-list">${entries}</div>
      <div class="cx-footer">
        <button type="button" class="cx-reset-link" id="btn-reset-cl">Reset Chronicle</button>
      </div>
    `;
    this.codexEl.querySelector('#btn-close-codex')?.addEventListener('click', () => this.toggleCodex(false));
    this.codexEl.querySelector('#btn-reset-cl')?.addEventListener('click', () => {
      this.completedChapters.clear();
      this.chapIdx = 0;
      this.saveProgress();
      this.loadChapter(0);
    });
  }

  private startLoop(): void {
    const step = (now: number) => {
      this.renderer.render({
        chapter: this.chapter,
        chosenPolicy: this.chosenPolicy,
        hoveredNodeId: this.hoveredNodeId,
        selectedNodeId: this.selectedNode?.id ?? null,
        inspectedNodeIds: this.inspectedNodeIds,
        wallSec: now / 1000,
      });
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

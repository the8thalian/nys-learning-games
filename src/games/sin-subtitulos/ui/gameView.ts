import { PlayableGameId, mountSubjectSwitcher } from '../../../shell/subjectSwitcher';
import {
  CODEX_WORDS,
  CodexWord,
  MEANING_OPTIONS,
  MeaningOption,
  STAGES,
  SceneProp,
  getWordById,
} from '../data/stages';
import { FoleyAudio } from '../engine/audio';
import { GameState } from '../engine/state';
import { SceneCanvasRenderer } from '../render/sceneCanvas';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMeaningIcon(icon: MeaningOption['icon']): string {
  const base = 'width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  switch (icon) {
    case 'ticket':
      return `<svg ${base}><rect x="3" y="6" width="18" height="12" rx="2"/><line x1="9" y1="6" x2="9" y2="18"/></svg>`;
    case 'roundtrip':
      return `<svg ${base}><path d="M4 9h16l-4-4"/><path d="M20 15H4l4 4"/></svg>`;
    case 'oneway':
      return `<svg ${base}><path d="M4 12h16"/><path d="m14 6 6 6-6 6"/></svg>`;
    case 'folder':
      return `<svg ${base}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>`;
    case 'platform':
      return `<svg ${base}><rect x="3" y="15" width="18" height="4" rx="1"/><path d="M6 15V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v7"/></svg>`;
    case 'right':
      return `<svg ${base}><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;
    case 'left':
      return `<svg ${base}><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>`;
    case 'pregnant':
      return `<svg ${base}><circle cx="11" cy="5" r="2.2"/><path d="M11 9v11"/><path d="M11 11c3.5 0 5 2 5 4.2S14 18 11 18"/></svg>`;
    case 'polite':
      return `<svg ${base}><path d="M12 20c4.5-2.6 7-5.8 7-9.5a4.5 4.5 0 0 0-7-3.7A4.5 4.5 0 0 0 5 10.5c0 3.7 2.5 6.9 7 9.5Z"/></svg>`;
    case 'oatmilk':
      return `<svg ${base}><path d="M7 10h10v10H7Z"/><path d="M7 10 9 5h6l2 5"/><line x1="12" y1="13" x2="12" y2="17"/></svg>`;
    case 'togo':
      return `<svg ${base}><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`;
    case 'attend':
      return `<svg ${base}><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>`;
    case 'past':
      return `<svg ${base}><circle cx="12" cy="12" r="8"/><path d="M12 8v4l-3 2"/></svg>`;
    case 'ongoing':
      return `<svg ${base}><path d="M4 12a8 8 0 0 1 13.7-5.6L20 9"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15"/></svg>`;
    case 'therewas':
      return `<svg ${base}><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/></svg>`;
    case 'notebook':
      return `<svg ${base}><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>`;
    case 'across':
      return `<svg ${base}><rect x="3" y="7" width="6" height="10" rx="1"/><rect x="15" y="7" width="6" height="10" rx="1"/><path d="M9 12h6"/></svg>`;
    case 'halfpast':
      return `<svg ${base}><circle cx="12" cy="12" r="8"/><path d="M12 12V17"/><path d="M12 12l3 2"/></svg>`;
    case 'wesaw':
      return `<svg ${base}><circle cx="9" cy="8" r="2.5"/><circle cx="16" cy="8" r="2.5"/><path d="M4 19c0-3 2.2-5 5-5s5 2 5 5"/><path d="M14 14c2.8 0 5 2 5 5"/></svg>`;
    case 'couldyou':
      return `<svg ${base}><path d="M4 6h16v10H9l-5 4V6Z"/><path d="M12 9.5a1.5 1.5 0 0 1 1.5 1.5c0 1-1.5 1.3-1.5 2.5"/></svg>`;
  }
}

export class SinSubtitulosGame {
  private root: HTMLElement;
  private onSwitchGame: (id: PlayableGameId) => void;
  private state = new GameState();
  private audio = new FoleyAudio();
  private renderer!: SceneCanvasRenderer;
  private canvas!: HTMLCanvasElement;

  private hoveredPropId: string | null = null;
  private activePropId: string | null = null;
  private inspectedProps = new Set<string>();
  private activeGesture: string | null = null;

  private speakerEs = '';
  private dialogueEs = '';
  private dialogueTone: 'neutral' | 'misunderstand' | 'success' = 'neutral';
  private stageSolved = false;
  private selectedSlotChoices: Record<string, string> = {};

  private codexOpen = false;
  private selectedCodexWordId: string | null = null;
  private verifyBanner: string | null = null;

  private rafId: number | null = null;
  private lastMs = performance.now();
  private cleanupFns: Array<() => void> = [];

  private navEl!: HTMLElement;
  private locationEl!: HTMLElement;
  private dialogueBoxEl!: HTMLElement;
  private composerEl!: HTMLElement;
  private codexDrawerEl!: HTMLElement;
  private codexBtn!: HTMLButtonElement;
  private soundBtn!: HTMLButtonElement;

  constructor(container: HTMLElement, onSwitchGame: (id: PlayableGameId) => void) {
    this.root = container;
    this.onSwitchGame = onSwitchGame;
    this.mount();
    this.loadStage(this.state.stageIdx);
    this.startLoop();
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="ss-app">
        <header class="ss-topbar">
          <div class="ss-brand">
            <div id="subject-switch-slot"></div>
            <span class="ss-location" id="ss-location"></span>
          </div>

          <nav class="ss-stages" id="ss-stages" aria-label="Escenas"></nav>

          <div class="ss-controls">
            <button type="button" class="ss-btn" id="btn-codex" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>
              <span>Cuaderno</span>
              <span class="ss-codex-count" id="codex-count">0/20</span>
            </button>
            <button type="button" class="ss-icon-btn" id="btn-sound" title="Audio (M)" aria-label="Toggle audio">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </header>

        <main class="ss-workspace">
          <section class="ss-stage-column">
            <div class="ss-canvas-wrap">
              <canvas class="ss-scene-canvas" id="ss-canvas"></canvas>
            </div>

            <section class="ss-dialogue-sheet" aria-live="polite">
              <div class="ss-dialogue-box" id="ss-dialogue"></div>
              <div class="ss-composer" id="ss-composer"></div>
            </section>
          </section>

          <aside class="ss-codex hidden" id="ss-codex" aria-label="Cuaderno de palabras"></aside>
        </main>
      </div>
    `;

    this.canvas = this.root.querySelector('#ss-canvas') as HTMLCanvasElement;
    this.navEl = this.root.querySelector('#ss-stages')!;
    this.locationEl = this.root.querySelector('#ss-location')!;
    this.dialogueBoxEl = this.root.querySelector('#ss-dialogue')!;
    this.composerEl = this.root.querySelector('#ss-composer')!;
    this.codexDrawerEl = this.root.querySelector('#ss-codex')!;
    this.codexBtn = this.root.querySelector('#btn-codex') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    this.renderer = new SceneCanvasRenderer(this.canvas);

    const unmountSwitcher = mountSubjectSwitcher(
      this.root.querySelector('#subject-switch-slot')!,
      'sin-subtitulos',
      (id) => this.onSwitchGame(id)
    );
    this.cleanupFns.push(unmountSwitcher);

    this.codexBtn.addEventListener('click', () => this.toggleCodex());
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('muted', next);
    });

    const onPointerMove = (ev: PointerEvent) => {
      const hit = this.renderer.hitTestProp(ev.clientX, ev.clientY, this.state.stage);
      this.hoveredPropId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    };

    const onPointerDown = (ev: PointerEvent) => {
      const hit = this.renderer.hitTestProp(ev.clientX, ev.clientY, this.state.stage);
      if (hit) this.inspectProp(hit);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Tab') {
        ev.preventDefault();
        this.toggleCodex();
      } else if (ev.key === 'Escape' && this.codexOpen) {
        this.toggleCodex(false);
      } else if (ev.key.toLowerCase() === 'm' && !(ev.target instanceof HTMLInputElement)) {
        this.soundBtn.click();
      }
    };

    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKeyDown));
  }

  private loadStage(idx: number): void {
    this.state.setStage(idx);
    const st = this.state.stage;
    this.activePropId = null;
    this.inspectedProps.clear();
    this.activeGesture = null;
    this.stageSolved = this.state.completedStages.has(st.id);
    this.selectedSlotChoices = {};
    this.verifyBanner = null;

    this.speakerEs = st.npcNameEs;
    this.dialogueEs = this.stageSolved ? st.npcSuccessEs : st.npcOpeningEs;
    this.dialogueTone = this.stageSolved ? 'success' : 'neutral';

    // Ensure opening words in NPC line are discoverable in Codex
    this.discoverWordsInText(this.dialogueEs);

    this.locationEl.textContent = st.locationEs;
    this.renderStageNav();
    this.renderDialogue();
    this.renderComposer();
    this.renderCodex();
  }

  private inspectProp(prop: SceneProp): void {
    this.audio.playTap();
    this.activePropId = prop.id;
    this.inspectedProps.add(prop.id);
    this.activeGesture = null;
    this.speakerEs = prop.speakerEs;
    this.dialogueEs = prop.utteranceEs;
    this.dialogueTone = 'neutral';

    this.state.discoverWords(prop.revealsWords);
    this.discoverWordsInText(prop.utteranceEs);
    this.renderDialogue();
    this.renderCodex();
  }

  private discoverWordsInText(text: string): void {
    const lower = text.toLowerCase();
    const found: string[] = [];
    for (const w of CODEX_WORDS) {
      if (w.matchForms.some((f) => lower.includes(f.toLowerCase()))) {
        found.push(w.id);
      }
    }
    this.state.discoverWords(found);
  }

  /** Annotate Spanish text with clickable underlined Codex words & inline ruby pencil/verified glosses. */
  private formatInteractiveSpanish(text: string): string {
    interface MatchSpan {
      start: number;
      end: number;
      word: CodexWord;
    }

    const lower = text.toLowerCase();
    const spans: MatchSpan[] = [];

    // Prefer longer phrases first (e.g. "ida y vuelta" before shorter words)
    const sortedWords = [...CODEX_WORDS].sort((a, b) => b.spanish.length - a.spanish.length);

    for (const w of sortedWords) {
      for (const form of w.matchForms) {
        const needle = form.toLowerCase();
        let pos = 0;
        while (pos < lower.length) {
          const found = lower.indexOf(needle, pos);
          if (found === -1) break;
          const end = found + needle.length;
          const overlaps = spans.some((s) => !(end <= s.start || found >= s.end));
          if (!overlaps) {
            spans.push({ start: found, end, word: w });
          }
          pos = end;
        }
      }
    }

    spans.sort((a, b) => a.start - b.start);

    let out = '';
    let cursor = 0;
    for (const sp of spans) {
      if (sp.start > cursor) {
        out += escapeHtml(text.slice(cursor, sp.start));
      }
      const rawSlice = escapeHtml(text.slice(sp.start, sp.end));
      const status = this.state.getWordStatus(sp.word.id);
      const guessedId = this.state.pencilGuesses[sp.word.id];
      const gloss =
        status === 'verified'
          ? sp.word.correctGloss
          : guessedId
            ? MEANING_OPTIONS.find((m) => m.id === guessedId)?.gloss ?? ''
            : '';

      out += `<button type="button" class="es-word ${status}" data-word-id="${sp.word.id}">`;
      if (gloss) {
        out += `<span class="es-gloss">${escapeHtml(gloss)}</span>`;
      }
      out += `<span class="es-surface">${rawSlice}</span></button>`;
      cursor = sp.end;
    }

    if (cursor < text.length) {
      out += escapeHtml(text.slice(cursor));
    }
    return out;
  }

  private renderStageNav(): void {
    this.navEl.innerHTML = STAGES.map((st, idx) => {
      const active = idx === this.state.stageIdx;
      const done = this.state.completedStages.has(st.id);
      return `<button type="button" class="ss-stage-btn${active ? ' active' : ''}${done ? ' done' : ''}" data-stage-idx="${idx}">
        <span class="ss-stage-num">${st.id}</span>
        <span class="ss-stage-name">${escapeHtml(st.titleEs)}</span>
      </button>`;
    }).join('');

    this.navEl.querySelectorAll<HTMLButtonElement>('[data-stage-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playPageFlip();
        this.loadStage(Number(btn.dataset.stageIdx));
      });
    });
  }

  private renderDialogue(): void {
    const bannerHtml = this.verifyBanner
      ? `<div class="ss-verify-toast">${escapeHtml(this.verifyBanner)}</div>`
      : '';

    this.dialogueBoxEl.innerHTML = `
      <div class="ss-speaker-row">
        <span class="ss-speaker">${escapeHtml(this.speakerEs)}</span>
        <span class="ss-dialogue-hint">Haz clic en cualquier palabra subrayada para anotarla en tu cuaderno</span>
      </div>
      <p class="ss-utterance ${this.dialogueTone}">${this.formatInteractiveSpanish(this.dialogueEs)}</p>
      ${bannerHtml}
    `;

    this.dialogueBoxEl.querySelectorAll<HTMLButtonElement>('[data-word-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wid = btn.dataset.wordId!;
        this.state.discoverWords([wid]);
        this.selectedCodexWordId = wid;
        this.toggleCodex(true);
      });
    });
  }

  private renderComposer(): void {
    const st = this.state.stage;

    if (this.stageSolved) {
      const hasNext = this.state.stageIdx < STAGES.length - 1;
      this.composerEl.innerHTML = `
        <div class="ss-solved-bar">
          <div class="ss-solved-text">
            <strong>Escena resuelta.</strong>
            <span>${escapeHtml(st.successNote)}</span>
          </div>
          ${
            hasNext
              ? `<button type="button" class="ss-primary-btn" id="btn-next-stage">Siguiente escena</button>`
              : `<button type="button" class="ss-primary-btn" id="btn-replay-stage">Volver al inicio</button>`
          }
        </div>
      `;

      this.composerEl.querySelector('#btn-next-stage')?.addEventListener('click', () => {
        this.audio.playPageFlip();
        this.loadStage(this.state.stageIdx + 1);
      });
      this.composerEl.querySelector('#btn-replay-stage')?.addEventListener('click', () => {
        this.audio.playPageFlip();
        this.loadStage(0);
      });
      return;
    }

    const allSelected = st.slots.every((sl) => Boolean(this.selectedSlotChoices[sl.id]));
    const assembledPreview = st.slots
      .map((sl) => {
        const cid = this.selectedSlotChoices[sl.id];
        const choice = sl.choices.find((c) => c.id === cid);
        return choice ? choice.spanish : '……';
      })
      .join(' ');

    const slotsHtml = st.slots
      .map((sl) => {
        const chosenId = this.selectedSlotChoices[sl.id];
        const choicesHtml = sl.choices
          .map((c) => {
            const active = c.id === chosenId;
            return `<button type="button" class="ss-tile${active ? ' active' : ''}" data-slot="${sl.id}" data-choice="${c.id}">
              ${escapeHtml(c.spanish)}
            </button>`;
          })
          .join('');
        return `<div class="ss-slot">
          <span class="ss-slot-label">${escapeHtml(sl.promptEs)}</span>
          <div class="ss-slot-choices">${choicesHtml}</div>
        </div>`;
      })
      .join('');

    this.composerEl.innerHTML = `
      <div class="ss-slots-row">${slotsHtml}</div>
      <div class="ss-speak-row">
        <div class="ss-preview">“${escapeHtml(assembledPreview)}”</div>
        <button type="button" class="ss-primary-btn" id="btn-speak" ${allSelected ? '' : 'disabled'}>Hablar</button>
      </div>
    `;

    this.composerEl.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playTap();
        const sid = btn.dataset.slot!;
        const cid = btn.dataset.choice!;
        this.selectedSlotChoices[sid] = cid;
        const slot = st.slots.find((s) => s.id === sid);
        const choice = slot?.choices.find((c) => c.id === cid);
        if (choice) this.discoverWordsInText(choice.spanish);
        this.renderComposer();
        this.renderCodex();
      });
    });

    this.composerEl.querySelector('#btn-speak')?.addEventListener('click', () => this.submitPhrase());
  }

  private submitPhrase(): void {
    const st = this.state.stage;
    this.verifyBanner = null;

    // Evaluate each slot in order; first flawed choice triggers an authentic causal in-world misunderstanding
    for (const sl of st.slots) {
      const cid = this.selectedSlotChoices[sl.id];
      const choice = sl.choices.find((c) => c.id === cid);
      if (!choice) return;
      if (!choice.isCorrect) {
        this.audio.playMisunderstand();
        this.activePropId = null;
        this.activeGesture = choice.wrongGesture ?? null;
        this.speakerEs = choice.wrongSpeaker ?? st.npcNameEs;
        this.dialogueEs = choice.wrongReplyEs ?? st.npcOpeningEs;
        this.dialogueTone = 'misunderstand';
        this.discoverWordsInText(this.dialogueEs);
        this.renderDialogue();
        this.renderCodex();
        return;
      }
    }

    // All slots accurate -> natural success & permanent ink verification!
    this.stageSolved = true;
    this.activePropId = null;
    this.activeGesture = null;
    const newlyVerified = this.state.completeCurrentStage();
    this.speakerEs = st.npcNameEs;
    this.dialogueEs = st.npcSuccessEs;
    this.dialogueTone = 'success';
    if (newlyVerified.length > 0) {
      this.verifyBanner = `Cuaderno verificado en tinta: ${newlyVerified.map((id) => getWordById(id)?.spanish ?? id).join(', ')}.`;
    }
    this.audio.playStageComplete();
    this.renderStageNav();
    this.renderDialogue();
    this.renderComposer();
    this.renderCodex();
  }

  private toggleCodex(force?: boolean): void {
    const next = force !== undefined ? force : !this.codexOpen;
    if (next !== this.codexOpen) {
      this.audio.playPageFlip();
    }
    this.codexOpen = next;
    this.codexDrawerEl.classList.toggle('hidden', !this.codexOpen);
    this.codexBtn.setAttribute('aria-expanded', String(this.codexOpen));
    this.codexBtn.classList.toggle('active', this.codexOpen);
    this.renderCodex();
  }

  private renderCodex(): void {
    const countEl = this.root.querySelector('#codex-count');
    if (countEl) {
      countEl.textContent = `${this.state.getVerifiedCount()}/${this.state.getTotalWordCount()}`;
    }

    if (!this.codexOpen) return;

    const currentStageWords = this.state.stage.wordIds;
    const visibleWords = CODEX_WORDS.filter(
      (w) => this.state.discoveredWords.has(w.id) || currentStageWords.includes(w.id)
    );

    if (!this.selectedCodexWordId || !visibleWords.some((w) => w.id === this.selectedCodexWordId)) {
      this.selectedCodexWordId = visibleWords[0]?.id ?? null;
    }

    const activeWord = visibleWords.find((w) => w.id === this.selectedCodexWordId) ?? null;

    // Meaning picker shows options for activeWord's stage + 2 neighboring options so the player genuinely deduces
    let pickerHtml = '';
    if (activeWord) {
      const status = this.state.getWordStatus(activeWord.id);
      if (status === 'verified') {
        pickerHtml = `
          <div class="cx-detail verified">
            <div class="cx-detail-head">
              <strong>${escapeHtml(activeWord.spanish)}</strong>
              <span class="cx-stamp">Verificado</span>
            </div>
            <p class="cx-verified-gloss">${escapeHtml(activeWord.correctGloss)}</p>
            <p class="cx-field-note">${escapeHtml(activeWord.fieldNote)}</p>
            <p class="cx-standard">${escapeHtml(activeWord.standardCode)}</p>
          </div>
        `;
      } else {
        const stageWordSet = new Set(
          CODEX_WORDS.filter((w) => w.stageId === activeWord.stageId).map((w) => w.meaningId)
        );
        // Include 2 extra options from adjacent stage so guesses aren't trivial process-of-elimination
        const extraIds = CODEX_WORDS.filter((w) => w.stageId !== activeWord.stageId)
          .slice(0, 2)
          .map((w) => w.meaningId);
        const optionIds = Array.from(new Set([...stageWordSet, ...extraIds]));
        const options = MEANING_OPTIONS.filter((m) => optionIds.includes(m.id));
        const currentGuess = this.state.pencilGuesses[activeWord.id];

        pickerHtml = `
          <div class="cx-detail">
            <div class="cx-detail-head">
              <strong>${escapeHtml(activeWord.spanish)}</strong>
              <span class="cx-pencil-tag">${currentGuess ? 'Anotado en lápiz' : 'Sin anotar'}</span>
            </div>
            <p class="cx-picker-hint">Elige tu hipótesis según lo que observaste en la escena. Cuando 3 notas en lápiz aciertan a la vez—o al completar la escena—se sellan en tinta.</p>
            <div class="cx-meaning-grid">
              ${options
                .map(
                  (opt) => `<button type="button" class="cx-meaning-btn${opt.id === currentGuess ? ' selected' : ''}" data-pick-meaning="${opt.id}">
                    ${renderMeaningIcon(opt.icon)}
                    <span>${escapeHtml(opt.gloss)}</span>
                  </button>`
                )
                .join('')}
            </div>
          </div>
        `;
      }
    }

    const listHtml = visibleWords
      .map((w) => {
        const st = this.state.getWordStatus(w.id);
        const sel = w.id === this.selectedCodexWordId;
        const guessId = this.state.pencilGuesses[w.id];
        const glossText =
          st === 'verified'
            ? w.correctGloss
            : guessId
              ? MEANING_OPTIONS.find((m) => m.id === guessId)?.gloss ?? '…'
              : '—';
        return `<button type="button" class="cx-word-row ${st}${sel ? ' selected' : ''}" data-select-word="${w.id}">
          <span class="cx-word-es">${escapeHtml(w.spanish)}</span>
          <span class="cx-word-gloss">${escapeHtml(glossText)}</span>
        </button>`;
      })
      .join('');

    this.codexDrawerEl.innerHTML = `
      <div class="cx-header">
        <h2>Cuaderno de campo</h2>
        <button type="button" class="cx-close" id="btn-close-codex" aria-label="Cerrar cuaderno">×</button>
      </div>
      ${pickerHtml}
      <div class="cx-list">${listHtml}</div>
      <div class="cx-footer">
        <button type="button" class="cx-reset-link" id="btn-reset-save">Reiniciar cuaderno</button>
      </div>
    `;

    this.codexDrawerEl.querySelector('#btn-close-codex')?.addEventListener('click', () => this.toggleCodex(false));

    this.codexDrawerEl.querySelectorAll<HTMLButtonElement>('[data-select-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playTap();
        this.selectedCodexWordId = btn.dataset.selectWord!;
        this.renderCodex();
      });
    });

    this.codexDrawerEl.querySelectorAll<HTMLButtonElement>('[data-pick-meaning]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!activeWord) return;
        const mId = btn.dataset.pickMeaning!;
        const res = this.state.setPencilGuess(activeWord.id, mId);
        if (res.newlyVerified.length > 0) {
          this.audio.playVerify();
          this.verifyBanner = `Sellado en tinta: ${res.newlyVerified.map((id) => getWordById(id)?.spanish ?? id).join(', ')}.`;
        } else {
          this.audio.playPencil();
        }
        this.renderDialogue();
        this.renderCodex();
      });
    });

    this.codexDrawerEl.querySelector('#btn-reset-save')?.addEventListener('click', () => {
      this.state.resetProgress();
      this.audio.playPageFlip();
      this.loadStage(0);
    });
  }

  private startLoop(): void {
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastMs) / 1000);
      this.lastMs = now;
      this.renderer.render(
        {
          stage: this.state.stage,
          hoveredPropId: this.hoveredPropId,
          activePropId: this.activePropId,
          inspectedProps: this.inspectedProps,
          activeGesture: this.activeGesture,
          stageSolved: this.stageSolved,
          wallSec: now / 1000,
        },
        dt
      );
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

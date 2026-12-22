import { PlayableGameId, mountSubjectSwitcher } from '../../shell/subjectSwitcher';
import { FoleyAudio } from '../sin-subtitulos/engine/audio';
import { REDLINE_CASES, RedlineCase } from './data';

const STORAGE_KEY = 'redline-desk-v2-save';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class RedlineDeskGame {
  private root: HTMLElement;
  private onSwitchGame: (id: PlayableGameId) => void;
  private audio = new FoleyAudio();

  private caseIdx = 0;
  private completedCases = new Set<number>();
  private flaggedSentenceId: string | null = null;
  private selectedParts: Record<string, string> = {};
  private feedbackSpeaker = '';
  private feedbackText = '';
  private feedbackTone: 'neutral' | 'warn' | 'success' = 'neutral';
  private caseSolved = false;
  private codexOpen = false;

  private cleanupFns: Array<() => void> = [];
  private navEl!: HTMLElement;
  private venueEl!: HTMLElement;
  private deskEl!: HTMLElement;
  private codexEl!: HTMLElement;
  private codexBtn!: HTMLButtonElement;
  private soundBtn!: HTMLButtonElement;

  constructor(container: HTMLElement, onSwitchGame: (id: PlayableGameId) => void) {
    this.root = container;
    this.onSwitchGame = onSwitchGame;
    this.loadProgress();
    this.mount();
    this.loadCase(this.caseIdx);
  }

  private get currentCase(): RedlineCase {
    return REDLINE_CASES[this.caseIdx];
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { caseIdx?: number; completed?: number[] };
      if (typeof p.caseIdx === 'number') {
        this.caseIdx = Math.max(0, Math.min(REDLINE_CASES.length - 1, p.caseIdx));
      }
      if (Array.isArray(p.completed)) this.completedCases = new Set(p.completed);
    } catch (err) {
      console.warn('Could not read Redline Desk save:', err);
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ caseIdx: this.caseIdx, completed: Array.from(this.completedCases) })
      );
    } catch (err) {
      console.warn('Could not save Redline Desk progress:', err);
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="ss-app">
        <header class="ss-topbar">
          <div class="ss-brand">
            <div id="subject-switch-slot"></div>
            <span class="ss-location" id="rl-venue"></span>
          </div>

          <nav class="ss-stages" id="rl-stages" aria-label="Cases"></nav>

          <div class="ss-controls">
            <button type="button" class="ss-btn" id="btn-codex" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>
              <span>Stylebook</span>
              <span class="ss-codex-count" id="rl-codex-count">0/5</span>
            </button>
            <button type="button" class="ss-icon-btn" id="btn-sound" title="Audio (M)" aria-label="Toggle audio">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </header>

        <main class="ss-workspace">
          <section class="rl-desk-column" id="rl-desk"></section>
          <aside class="ss-codex hidden" id="rl-codex" aria-label="Editorial Stylebook"></aside>
        </main>
      </div>
    `;

    this.navEl = this.root.querySelector('#rl-stages')!;
    this.venueEl = this.root.querySelector('#rl-venue')!;
    this.deskEl = this.root.querySelector('#rl-desk')!;
    this.codexEl = this.root.querySelector('#rl-codex')!;
    this.codexBtn = this.root.querySelector('#btn-codex') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    const unmountSwitcher = mountSubjectSwitcher(
      this.root.querySelector('#subject-switch-slot')!,
      'redline-desk',
      (id) => this.onSwitchGame(id)
    );
    this.cleanupFns.push(unmountSwitcher);

    this.codexBtn.addEventListener('click', () => this.toggleCodex());
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('muted', next);
    });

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
    window.addEventListener('keydown', onKeyDown);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKeyDown));
  }

  private loadCase(idx: number): void {
    this.caseIdx = Math.max(0, Math.min(REDLINE_CASES.length - 1, idx));
    const c = this.currentCase;
    this.caseSolved = this.completedCases.has(c.id);
    this.flaggedSentenceId = this.caseSolved ? c.sentences.find((s) => s.isFlawed)?.id ?? null : null;
    this.selectedParts = {};
    this.feedbackSpeaker = this.caseSolved ? c.panelApprovalSpeaker : 'Editorial Brief';
    this.feedbackText = this.caseSolved
      ? c.panelApprovalQuote
      : 'Step 1: Compare the draft against the Primary Dossier and click the flawed sentence to mark it in red pencil.';
    this.feedbackTone = this.caseSolved ? 'success' : 'neutral';

    this.saveProgress();
    this.venueEl.textContent = c.venue;
    this.renderNav();
    this.renderDesk();
    this.renderCodex();
  }

  private renderNav(): void {
    this.navEl.innerHTML = REDLINE_CASES.map((c, i) => {
      const active = i === this.caseIdx;
      const done = this.completedCases.has(c.id);
      return `<button type="button" class="ss-stage-btn${active ? ' active' : ''}${done ? ' done' : ''}" data-case-idx="${i}">
        <span class="ss-stage-num">${c.id}</span>
        <span class="ss-stage-name">${escapeHtml(c.title)}</span>
      </button>`;
    }).join('');
    this.navEl.querySelectorAll<HTMLButtonElement>('[data-case-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playPageFlip();
        this.loadCase(Number(btn.dataset.caseIdx));
      });
    });
  }

  private renderDesk(): void {
    const c = this.currentCase;
    const flawedFound = Boolean(this.flaggedSentenceId);

    const sentencesHtml = c.sentences
      .map((s) => {
        const isFlagged = s.id === this.flaggedSentenceId;
        return `<button type="button" class="rl-sentence${isFlagged ? ' flagged' : ''}" data-sent-id="${s.id}">
          ${escapeHtml(s.text)}
        </button>`;
      })
      .join(' ');

    const dossierHtml = c.dossier
      .map(
        (d) => `<div class="rl-record">
          <div class="rl-record-source">${escapeHtml(d.source)}</div>
          <p class="rl-record-body">${escapeHtml(d.excerpt)}</p>
        </div>`
      )
      .join('');

    let revisionHtml = '';
    if (this.caseSolved) {
      const hasNext = this.caseIdx < REDLINE_CASES.length - 1;
      revisionHtml = `
        <div class="ss-solved-bar">
          <div class="ss-solved-text">
            <strong>Hearing cleared (${escapeHtml(c.flawName)}).</strong>
            <span>${escapeHtml(c.codexRule)}</span>
          </div>
          ${
            hasNext
              ? `<button type="button" class="ss-primary-btn" id="btn-next-case">Next Case</button>`
              : `<button type="button" class="ss-primary-btn" id="btn-first-case">Back to Case 1</button>`
          }
        </div>
      `;
    } else if (flawedFound) {
      const allChosen = c.parts.every((p) => Boolean(this.selectedParts[p.id]));
      const preview = c.parts
        .map((p) => {
          const cid = this.selectedParts[p.id];
          return p.choices.find((x) => x.id === cid)?.text ?? '……';
        })
        .join(' ');

      const partsHtml = c.parts
        .map((p) => {
          const cur = this.selectedParts[p.id];
          return `<div class="ss-slot">
            <span class="ss-slot-label">${escapeHtml(p.label)}</span>
            <div class="ss-slot-choices">
              ${p.choices
                .map(
                  (ch) => `<button type="button" class="ss-tile${ch.id === cur ? ' active' : ''}" data-part="${p.id}" data-choice="${ch.id}">
                    ${escapeHtml(ch.text)}
                  </button>`
                )
                .join('')}
            </div>
          </div>`;
        })
        .join('');

      revisionHtml = `
        <div class="ss-slots-row">${partsHtml}</div>
        <div class="ss-speak-row">
          <div class="ss-preview">“${escapeHtml(preview)}”</div>
          <button type="button" class="ss-primary-btn" id="btn-present" ${allChosen ? '' : 'disabled'}>Present to Hearing</button>
        </div>
      `;
    } else {
      revisionHtml = `<p class="rl-step-note">Inspect the Primary Dossier on the right, then click the sentence in the draft that breaks factual or rhetorical standards.</p>`;
    }

    this.deskEl.innerHTML = `
      <div class="rl-paper-grid">
        <article class="rl-draft-sheet">
          <div class="rl-sheet-head">${escapeHtml(c.draftTitle)}</div>
          <div class="rl-draft-body">${sentencesHtml}</div>
        </article>

        <aside class="rl-dossier-folder">
          <div class="rl-sheet-head">Primary Dossier</div>
          <div class="rl-record-list">${dossierHtml}</div>
        </aside>
      </div>

      <section class="ss-dialogue-sheet" aria-live="polite">
        <div>
          <div class="ss-speaker-row">
            <span class="ss-speaker">${escapeHtml(this.feedbackSpeaker)}</span>
          </div>
          <p class="ss-utterance ${this.feedbackTone === 'warn' ? 'misunderstand' : this.feedbackTone}">${escapeHtml(this.feedbackText)}</p>
        </div>
        <div class="ss-composer">${revisionHtml}</div>
      </section>
    `;

    this.deskEl.querySelectorAll<HTMLButtonElement>('[data-sent-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.caseSolved) return;
        const sid = btn.dataset.sentId!;
        const sent = c.sentences.find((s) => s.id === sid);
        if (!sent) return;
        if (sent.isFlawed) {
          this.flaggedSentenceId = sent.id;
          this.audio.playPencil();
          this.feedbackSpeaker = 'Redline Marked';
          this.feedbackText = `Flagged "${c.flawName}". Step 2: Assemble a grounded replacement (Claim + Evidence + Reasoning) below.`;
          this.feedbackTone = 'neutral';
        } else {
          this.audio.playMisunderstand();
          this.feedbackSpeaker = 'Fact-Checker';
          this.feedbackText = sent.cleanPushback ?? 'That sentence matches the dossier.';
          this.feedbackTone = 'warn';
        }
        this.renderDesk();
      });
    });

    this.deskEl.querySelectorAll<HTMLButtonElement>('[data-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playTap();
        this.selectedParts[btn.dataset.part!] = btn.dataset.choice!;
        this.renderDesk();
      });
    });

    this.deskEl.querySelector('#btn-present')?.addEventListener('click', () => this.presentRevision());
    this.deskEl.querySelector('#btn-next-case')?.addEventListener('click', () => {
      this.audio.playPageFlip();
      this.loadCase(this.caseIdx + 1);
    });
    this.deskEl.querySelector('#btn-first-case')?.addEventListener('click', () => {
      this.audio.playPageFlip();
      this.loadCase(0);
    });
  }

  private presentRevision(): void {
    const c = this.currentCase;
    for (const p of c.parts) {
      const cid = this.selectedParts[p.id];
      const ch = p.choices.find((x) => x.id === cid);
      if (!ch) return;
      if (!ch.isCorrect) {
        this.audio.playMisunderstand();
        this.feedbackSpeaker = ch.challengerName ?? 'Hearing Panel';
        this.feedbackText = ch.challengeQuote ?? 'Re-examine the Primary Dossier.';
        this.feedbackTone = 'warn';
        this.renderDesk();
        return;
      }
    }

    this.caseSolved = true;
    this.completedCases.add(c.id);
    this.saveProgress();
    this.audio.playStageComplete();
    this.feedbackSpeaker = c.panelApprovalSpeaker;
    this.feedbackText = c.panelApprovalQuote;
    this.feedbackTone = 'success';
    this.renderNav();
    this.renderDesk();
    this.renderCodex();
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
    const countEl = this.root.querySelector('#rl-codex-count');
    if (countEl) countEl.textContent = `${this.completedCases.size}/${REDLINE_CASES.length}`;
    if (!this.codexOpen) return;

    const entries = REDLINE_CASES.map((c) => {
      if (!this.completedCases.has(c.id)) {
        return `<div class="cx-detail">
          <div class="cx-detail-head">
            <strong>Case ${c.id} · ${escapeHtml(c.title)}</strong>
            <span class="cx-pencil-tag">Open</span>
          </div>
          <p class="cx-picker-hint">Resolve this hearing to record the rhetorical rule.</p>
        </div>`;
      }
      return `<div class="cx-detail verified">
        <div class="cx-detail-head">
          <strong>${escapeHtml(c.flawName)}</strong>
          <span class="cx-stamp">Recorded</span>
        </div>
        <p class="cx-field-note">${escapeHtml(c.codexRule)}</p>
        <p class="cx-standard">${escapeHtml(c.standardCode)}</p>
      </div>`;
    }).join('');

    this.codexEl.innerHTML = `
      <div class="cx-header">
        <h2>Editorial Stylebook</h2>
        <button type="button" class="cx-close" id="btn-close-codex" aria-label="Close">×</button>
      </div>
      <div class="cx-list">${entries}</div>
      <div class="cx-footer">
        <button type="button" class="cx-reset-link" id="btn-reset-rl">Reset Progress</button>
      </div>
    `;

    this.codexEl.querySelector('#btn-close-codex')?.addEventListener('click', () => this.toggleCodex(false));
    this.codexEl.querySelector('#btn-reset-rl')?.addEventListener('click', () => {
      this.completedCases.clear();
      this.caseIdx = 0;
      this.saveProgress();
      this.loadCase(0);
    });
  }

  public destroy(): void {
    this.audio.dispose();
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }
}

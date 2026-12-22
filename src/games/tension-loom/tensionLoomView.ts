import { drawImageCover, getArtImage } from '../../shell/artLoader';
import { PlayableGameId, mountSubjectSwitcher } from '../../shell/subjectSwitcher';
import { LOOM_STAGES, LoomStage, PIANO_KEYS, midiLabel, midiToFreq } from './data';
import { StudioPianoSynth } from './synth';

const STORAGE_KEY = 'tension-loom-v2-save';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class TensionLoomGame {
  private root: HTMLElement;
  private onSwitchGame: (id: PlayableGameId) => void;
  private synth = new StudioPianoSynth();
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;

  private stageIdx = 0;
  private completedStages = new Set<number>();
  private editableMidis = new Set<number>();
  private stageSolved = false;
  private feedbackTone: 'neutral' | 'warn' | 'success' = 'neutral';
  private feedbackText = '';
  private codexOpen = false;
  private waveEnergy = 0;

  private rafId: number | null = null;
  private lastMs = performance.now();
  private cleanupFns: Array<() => void> = [];

  private navEl!: HTMLElement;
  private subEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private kbEl!: HTMLElement;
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

  private get stage(): LoomStage {
    return LOOM_STAGES[this.stageIdx];
  }

  private getActiveMidis(): number[] {
    return Array.from(new Set([...this.stage.lockedMidis, ...this.editableMidis])).sort((a, b) => a - b);
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw) as { stageIdx?: number; completed?: number[] };
      if (typeof p.stageIdx === 'number') {
        this.stageIdx = Math.max(0, Math.min(LOOM_STAGES.length - 1, p.stageIdx));
      }
      if (Array.isArray(p.completed)) this.completedStages = new Set(p.completed);
    } catch (err) {
      console.warn('Could not read Tension Loom save:', err);
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ stageIdx: this.stageIdx, completed: Array.from(this.completedStages) })
      );
    } catch (err) {
      console.warn('Could not save Tension Loom progress:', err);
    }
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="ss-app">
        <header class="ss-topbar">
          <div class="ss-brand">
            <div id="subject-switch-slot"></div>
            <span class="ss-location" id="tl-sub"></span>
          </div>

          <nav class="ss-stages" id="tl-stages" aria-label="Stages"></nav>

          <div class="ss-controls">
            <button type="button" class="ss-btn" id="btn-codex" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>
              <span>Harmony Codex</span>
              <span class="ss-codex-count" id="tl-codex-count">0/5</span>
            </button>
            <button type="button" class="ss-icon-btn" id="btn-sound" title="Audio (M)" aria-label="Toggle audio">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </header>

        <main class="ss-workspace">
          <section class="ss-stage-column">
            <div class="ss-canvas-wrap">
              <canvas class="ss-scene-canvas" id="tl-canvas"></canvas>
            </div>
            <section class="ss-dialogue-sheet" aria-live="polite">
              <div id="tl-status"></div>
              <div class="ss-composer" id="tl-kb"></div>
            </section>
          </section>
          <aside class="ss-codex hidden" id="tl-codex" aria-label="Harmony Codex"></aside>
        </main>
      </div>
    `;

    this.canvas = this.root.querySelector('#tl-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.navEl = this.root.querySelector('#tl-stages')!;
    this.subEl = this.root.querySelector('#tl-sub')!;
    this.statusEl = this.root.querySelector('#tl-status')!;
    this.kbEl = this.root.querySelector('#tl-kb')!;
    this.codexEl = this.root.querySelector('#tl-codex')!;
    this.codexBtn = this.root.querySelector('#btn-codex') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    const unmountSwitcher = mountSubjectSwitcher(
      this.root.querySelector('#subject-switch-slot')!,
      'tension-loom',
      (id) => this.onSwitchGame(id)
    );
    this.cleanupFns.push(unmountSwitcher);

    this.codexBtn.addEventListener('click', () => this.toggleCodex());
    this.soundBtn.addEventListener('click', () => {
      const next = !this.synth.isMuted();
      this.synth.setMuted(next);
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

  private loadStage(idx: number): void {
    this.stageIdx = Math.max(0, Math.min(LOOM_STAGES.length - 1, idx));
    const st = this.stage;
    this.stageSolved = this.completedStages.has(st.id);
    this.editableMidis = new Set(st.initialEditableMidis);
    this.feedbackTone = 'neutral';
    this.feedbackText = st.prompt;
    this.waveEnergy = 0.6;
    this.saveProgress();

    this.subEl.textContent = st.subtitle;
    this.renderNav();
    this.renderStatus();
    this.renderKeyboard();
    this.renderCodex();
  }

  private playProgression(): void {
    const st = this.stage;
    const mine = this.getActiveMidis();
    let delay = 0;
    if (st.precedingChord) {
      this.synth.playChord(st.precedingChord.midis, 0.72, delay);
      delay += 0.68;
    }
    if (mine.length > 0) {
      this.synth.playChord(mine, 0.85, delay);
      delay += 0.72;
    }
    if (st.followingChord) {
      this.synth.playChord(st.followingChord.midis, 0.9, delay);
    }
    this.waveEnergy = 1;
  }

  private checkAnswer(): void {
    const st = this.stage;
    this.playProgression();
    const res = st.validate(this.getActiveMidis());
    if (res.ok) {
      this.stageSolved = true;
      this.completedStages.add(st.id);
      this.saveProgress();
      this.feedbackTone = 'success';
      this.feedbackText = res.feedback;
      this.renderNav();
      this.renderStatus();
      this.renderKeyboard();
      this.renderCodex();
    } else {
      this.feedbackTone = 'warn';
      this.feedbackText = res.feedback;
      this.renderStatus();
    }
  }

  private renderNav(): void {
    this.navEl.innerHTML = LOOM_STAGES.map((st, i) => {
      const active = i === this.stageIdx;
      const done = this.completedStages.has(st.id);
      return `<button type="button" class="ss-stage-btn${active ? ' active' : ''}${done ? ' done' : ''}" data-st="${i}">
        <span class="ss-stage-num">${st.id}</span>
        <span class="ss-stage-name">${escapeHtml(st.title)}</span>
      </button>`;
    }).join('');
    this.navEl.querySelectorAll<HTMLButtonElement>('[data-st]').forEach((btn) => {
      btn.addEventListener('click', () => this.loadStage(Number(btn.dataset.st)));
    });
  }

  private renderStatus(): void {
    this.statusEl.innerHTML = `
      <div class="ss-speaker-row">
        <span class="ss-speaker">${escapeHtml(this.stage.title)}</span>
        <span class="ss-dialogue-hint">Notes: ${this.getActiveMidis().map(midiLabel).join(' · ') || 'none'}</span>
      </div>
      <p class="ss-utterance ${this.feedbackTone === 'warn' ? 'misunderstand' : this.feedbackTone}">${escapeHtml(this.feedbackText)}</p>
    `;
  }

  private renderKeyboard(): void {
    const st = this.stage;
    const lockedSet = new Set(st.lockedMidis);
    const activeSet = new Set(this.getActiveMidis());

    const keysHtml = PIANO_KEYS.map((k) => {
      const locked = lockedSet.has(k.midi);
      const on = activeSet.has(k.midi);
      return `<button type="button" class="tl-key ${k.isBlack ? 'black' : 'white'}${on ? ' on' : ''}${locked ? ' locked' : ''}" data-midi="${k.midi}" title="${k.label}">
        <span>${k.isBlack ? '' : k.label}</span>
      </button>`;
    }).join('');

    const hasNext = this.stageIdx < LOOM_STAGES.length - 1;
    const refBtn = st.referencePlay
      ? `<button type="button" class="ss-btn" id="btn-ref">Hear Target</button>`
      : '';

    this.kbEl.innerHTML = `
      <div class="tl-keyboard" role="group" aria-label="Playable keyboard">${keysHtml}</div>
      <div class="ss-speak-row">
        <div class="bf-actions">
          <button type="button" class="ss-btn" id="btn-listen">Play Phrase</button>
          ${refBtn}
          <button type="button" class="ss-btn" id="btn-clear-notes">Clear</button>
        </div>
        ${
          this.stageSolved
            ? hasNext
              ? `<button type="button" class="ss-primary-btn" id="btn-next-tl">Next Stage</button>`
              : `<button type="button" class="ss-primary-btn" id="btn-first-tl">Back to Stage 1</button>`
            : `<button type="button" class="ss-primary-btn" id="btn-check-tl">Verify Harmony</button>`
        }
      </div>
    `;

    this.kbEl.querySelectorAll<HTMLButtonElement>('[data-midi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const midi = Number(btn.dataset.midi);
        if (lockedSet.has(midi)) {
          this.synth.playChord([midi], 0.55);
          return;
        }
        if (this.editableMidis.has(midi)) {
          this.editableMidis.delete(midi);
        } else {
          this.editableMidis.add(midi);
        }
        this.synth.playChord(this.getActiveMidis(), 0.7);
        this.waveEnergy = 1;
        this.renderStatus();
        this.renderKeyboard();
      });
    });

    this.kbEl.querySelector('#btn-listen')?.addEventListener('click', () => this.playProgression());
    this.kbEl.querySelector('#btn-ref')?.addEventListener('click', () => {
      if (st.referencePlay) {
        this.synth.playChord(st.referencePlay, 0.9);
        this.waveEnergy = 1;
      }
    });
    this.kbEl.querySelector('#btn-clear-notes')?.addEventListener('click', () => {
      this.editableMidis.clear();
      this.renderStatus();
      this.renderKeyboard();
    });
    this.kbEl.querySelector('#btn-check-tl')?.addEventListener('click', () => this.checkAnswer());
    this.kbEl.querySelector('#btn-next-tl')?.addEventListener('click', () => this.loadStage(this.stageIdx + 1));
    this.kbEl.querySelector('#btn-first-tl')?.addEventListener('click', () => this.loadStage(0));
  }

  private toggleCodex(force?: boolean): void {
    const next = force !== undefined ? force : !this.codexOpen;
    this.codexOpen = next;
    this.codexEl.classList.toggle('hidden', !this.codexOpen);
    this.codexBtn.setAttribute('aria-expanded', String(this.codexOpen));
    this.codexBtn.classList.toggle('active', this.codexOpen);
    this.renderCodex();
  }

  private renderCodex(): void {
    const countEl = this.root.querySelector('#tl-codex-count');
    if (countEl) countEl.textContent = `${this.completedStages.size}/${LOOM_STAGES.length}`;
    if (!this.codexOpen) return;

    const entries = LOOM_STAGES.map((st) => {
      if (!this.completedStages.has(st.id)) {
        return `<div class="cx-detail">
          <div class="cx-detail-head">
            <strong>Stage ${st.id} · ${escapeHtml(st.title)}</strong>
            <span class="cx-pencil-tag">Undiscovered</span>
          </div>
          <p class="cx-picker-hint">Restore this harmonic passage to record the rule.</p>
        </div>`;
      }
      return `<div class="cx-detail verified">
        <div class="cx-detail-head">
          <strong>${escapeHtml(st.codexTitle)}</strong>
          <span class="cx-stamp">Recorded</span>
        </div>
        <p class="cx-field-note">${escapeHtml(st.codexRule)}</p>
        <p class="cx-standard">${escapeHtml(st.standardCode)}</p>
      </div>`;
    }).join('');

    this.codexEl.innerHTML = `
      <div class="cx-header">
        <h2>Harmony Codex</h2>
        <button type="button" class="cx-close" id="btn-close-codex" aria-label="Close">×</button>
      </div>
      <div class="cx-list">${entries}</div>
      <div class="cx-footer">
        <button type="button" class="cx-reset-link" id="btn-reset-tl">Reset Progress</button>
      </div>
    `;
    this.codexEl.querySelector('#btn-close-codex')?.addEventListener('click', () => this.toggleCodex(false));
    this.codexEl.querySelector('#btn-reset-tl')?.addEventListener('click', () => {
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
      this.waveEnergy = Math.max(0.25, this.waveEnergy - dt * 0.45);
      this.drawStudioCanvas(now / 1000);
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private drawStudioCanvas(wallSec: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Painted classical conservatory composer's walnut desk & parchment folio
    const studioArt = getArtImage('/art/music-studio.jpg');
    if (studioArt.loaded) {
      drawImageCover(ctx, studioArt.img, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#F3EFE6';
      ctx.fillRect(0, 0, w, h);
    }

    const st = this.stage;
    const midis = this.getActiveMidis();

    // Inset cleanly onto the painted parchment manuscript sheet
    const folioPadX = Math.max(48, w * 0.2);
    const folioW = w - folioPadX * 2;
    const staffLeft = folioPadX + 18;
    const staffW = Math.max(220, folioW * 0.54);
    const staffTop = h * 0.27;
    const lineGap = 14;

    ctx.strokeStyle = 'rgba(31, 27, 22, 0.24)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const y = staffTop + i * lineGap;
      ctx.beginPath();
      ctx.moveTo(staffLeft, y);
      ctx.lineTo(staffLeft + staffW, y);
      ctx.stroke();
    }

    const midiToStaffY = (m: number) => {
      // E4 (64) sits on bottom treble line (staffTop + 4*lineGap)
      const diatonicOffset: Record<number, number> = { 0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6 };
      const oct = Math.floor(m / 12) - 5;
      const stepPos = oct * 7 + diatonicOffset[m % 12] - 2; // E4 = 0
      return staffTop + 4 * lineGap - stepPos * (lineGap * 0.5);
    };

    const drawChordColumn = (cx: number, notes: number[], caption: string, color: string) => {
      for (const m of notes) {
        const ny = midiToStaffY(m);
        // Ledger line for middle C4 or lower
        if (m <= 61) {
          ctx.strokeStyle = 'rgba(31, 27, 22, 0.35)';
          ctx.beginPath();
          ctx.moveTo(cx - 14, ny);
          ctx.lineTo(cx + 14, ny);
          ctx.stroke();
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(cx, ny, 7.5, 5.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        if ([1, 3, 6, 8, 10].includes(m % 12)) {
          ctx.font = '700 12px Georgia, serif';
          ctx.fillText('#', cx - 16, ny + 4);
        }
      }
      ctx.fillStyle = '#5C5347';
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(caption, cx, staffTop + 5 * lineGap + 44);
    };

    const col1 = staffLeft + staffW * 0.22;
    const col2 = staffLeft + staffW * 0.52;
    const col3 = staffLeft + staffW * 0.82;

    if (st.precedingChord) {
      drawChordColumn(col1, st.precedingChord.midis, st.precedingChord.label, '#6E6458');
    }
    drawChordColumn(
      col2,
      midis,
      'Your Harmony',
      this.stageSolved ? '#2E5E4E' : '#23557A'
    );
    if (st.followingChord) {
      drawChordColumn(col3, st.followingChord.midis, st.followingChord.label, '#6E6458');
    }

    // Highlight parallel fifth lines on Stage 5 when D4-A4 is still present!
    if (st.id === 5 && st.precedingChord && midis.includes(62) && midis.includes(69)) {
      ctx.save();
      ctx.strokeStyle = '#C45B3B';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(col1, midiToStaffY(60));
      ctx.lineTo(col2, midiToStaffY(62));
      ctx.moveTo(col1, midiToStaffY(67));
      ctx.lineTo(col2, midiToStaffY(69));
      ctx.stroke();
      ctx.restore();
    }

    // Right side of the parchment folio: Live Acoustic Waveform Oscilloscope
    const ox = staffLeft + staffW + 24;
    const ow = Math.max(150, folioPadX + folioW - ox - 18);
    const oy = h * 0.18;
    const oh = h * 0.62;

    ctx.fillStyle = 'rgba(252, 249, 241, 0.86)';
    ctx.strokeStyle = 'rgba(31, 27, 22, 0.26)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(ox, oy, ow, oh, 8);
    ctx.fill();
    ctx.stroke();

    // Check if current chord contains a tritone (6 semitones) or minor 2nd (1 semitone)
    let hasDissonance = false;
    for (let i = 0; i < midis.length; i++) {
      for (let j = i + 1; j < midis.length; j++) {
        const diff = (midis[j] - midis[i]) % 12;
        if (diff === 6 || diff === 1 || diff === 11) hasDissonance = true;
      }
    }

    ctx.strokeStyle = hasDissonance ? '#C45B3B' : this.stageSolved ? '#2E5E4E' : '#23557A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const midY = oy + oh * 0.5;
    const amp = (oh * 0.34) * this.waveEnergy;
    const samples = Math.floor(ow - 24);
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      let ySum = 0;
      if (midis.length > 0) {
        for (const m of midis) {
          const f = midiToFreq(m) / 261.63; // normalized to C4
          ySum += Math.sin(t * Math.PI * 2 * f * 3 + wallSec * 4.5);
        }
        ySum /= midis.length;
      }
      const px = ox + 12 + i;
      const py = midY + ySum * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = '#5C5347';
    ctx.font = '600 11.5px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      midis.length === 0
        ? 'Acoustic Waveform · Play keys below'
        : hasDissonance
          ? 'Acoustic Waveform · Rough beating (dissonance)'
          : 'Acoustic Waveform · Smooth harmonic wave',
      ox + 14,
      oy + 22
    );
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.synth.dispose();
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];
  }
}

import { PlayableGameId, mountSubjectSwitcher } from '../../shell/subjectSwitcher';
import { LabBenchAudio } from './audio';
import { BenchCanvasRenderer, BondLink } from './benchCanvas';
import {
  BOND_FORGE_STAGES,
  ELEMENTS,
  ElementSymbol,
  MoleculeTask,
  computePanSummary,
  gcdArray,
} from './data';
import { BondForgeState } from './state';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export class BondForgeGame {
  private root: HTMLElement;
  private onSwitchGame: (id: PlayableGameId) => void;
  private state = new BondForgeState();
  private audio = new LabBenchAudio();
  private renderer!: BenchCanvasRenderer;
  private canvas!: HTMLCanvasElement;

  // Molecular Bench state (Stages 1-2)
  private taskIdx = 0;
  private bonds: BondLink[] = [];
  private selectedAtomId: string | null = null;
  private hoveredAtomId: string | null = null;
  private hoveredBondIdx: number | null = null;
  private dragStartAtomId: string | null = null;
  private dragCursor: { x: number; y: number } | null = null;
  private rejectAtomId: string | null = null;
  private rejectTimer = 0;
  private highlightUnpaired = false;
  private taskSolved = false;

  // Balance Scale & Reaction state (Stages 3-5)
  private reactantCoeffs: number[] = [];
  private productCoeffs: number[] = [];
  private burnerTempC = 250;
  private catalystOn = false;
  private reactionFired = false;
  private reactionProgress = 0;

  // Feedback & Codex
  private stageSolved = false;
  private codexOpen = false;

  private rafId: number | null = null;
  private lastMs = performance.now();
  private cleanupFns: Array<() => void> = [];

  private navEl!: HTMLElement;
  private subtitleEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private controlsEl!: HTMLElement;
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

  private get currentTask(): MoleculeTask | null {
    const st = this.state.stage;
    if (st.mode !== 'build' || !st.tasks) return null;
    return st.tasks[this.taskIdx] ?? st.tasks[0];
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="ss-app bf-theme">
        <header class="ss-topbar">
          <div class="ss-brand">
            <div id="subject-switch-slot"></div>
            <span class="ss-location" id="bf-subtitle"></span>
          </div>

          <nav class="ss-stages" id="bf-stages" aria-label="Lab stages"></nav>

          <div class="ss-controls">
            <button type="button" class="ss-btn" id="btn-codex" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5V4Z"/><line x1="9" y1="4" x2="9" y2="20"/></svg>
              <span>Lab Codex</span>
              <span class="ss-codex-count" id="bf-codex-count">0/5</span>
            </button>
            <button type="button" class="ss-icon-btn" id="btn-sound" title="Audio (M)" aria-label="Toggle audio">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
          </div>
        </header>

        <main class="ss-workspace">
          <section class="ss-stage-column">
            <div class="ss-canvas-wrap">
              <canvas class="ss-scene-canvas" id="bf-canvas"></canvas>
            </div>

            <section class="ss-dialogue-sheet" aria-live="polite">
              <div id="bf-status"></div>
              <div class="ss-composer" id="bf-controls"></div>
            </section>
          </section>

          <aside class="ss-codex hidden" id="bf-codex" aria-label="Lab Codex"></aside>
        </main>
      </div>
    `;

    this.canvas = this.root.querySelector('#bf-canvas') as HTMLCanvasElement;
    this.navEl = this.root.querySelector('#bf-stages')!;
    this.subtitleEl = this.root.querySelector('#bf-subtitle')!;
    this.statusEl = this.root.querySelector('#bf-status')!;
    this.controlsEl = this.root.querySelector('#bf-controls')!;
    this.codexDrawerEl = this.root.querySelector('#bf-codex')!;
    this.codexBtn = this.root.querySelector('#btn-codex') as HTMLButtonElement;
    this.soundBtn = this.root.querySelector('#btn-sound') as HTMLButtonElement;

    this.renderer = new BenchCanvasRenderer(this.canvas);

    const unmountSwitcher = mountSubjectSwitcher(
      this.root.querySelector('#subject-switch-slot')!,
      'bond-forge',
      (id) => this.onSwitchGame(id)
    );
    this.cleanupFns.push(unmountSwitcher);

    this.codexBtn.addEventListener('click', () => this.toggleCodex());
    this.soundBtn.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.soundBtn.classList.toggle('muted', next);
    });

    this.bindCanvasEvents();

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

  private bindCanvasEvents(): void {
    const onMove = (ev: PointerEvent) => {
      const task = this.currentTask;
      if (!task) {
        this.canvas.style.cursor = 'default';
        return;
      }
      const pt = this.renderer.clientToBench(ev.clientX, ev.clientY);
      const atom = this.renderer.hitTestAtom(pt.x, pt.y, task.atoms);
      this.hoveredAtomId = atom ? atom.id : null;
      this.hoveredBondIdx = atom ? null : this.renderer.hitTestBond(pt.x, pt.y, task.atoms, this.bonds);
      this.canvas.style.cursor = atom || this.hoveredBondIdx !== null ? 'pointer' : 'default';

      if (this.dragStartAtomId) {
        this.dragCursor = pt;
      }
    };

    const onDown = (ev: PointerEvent) => {
      const task = this.currentTask;
      if (!task || this.taskSolved) return;
      const pt = this.renderer.clientToBench(ev.clientX, ev.clientY);

      if (ev.button === 2) {
        const bIdx = this.renderer.hitTestBond(pt.x, pt.y, task.atoms, this.bonds);
        if (bIdx !== null) {
          this.bonds.splice(bIdx, 1);
          this.highlightUnpaired = false;
          this.audio.playBrassTick();
          this.setStatus('neutral', 'Bond removed.');
        }
        return;
      }

      const atom = this.renderer.hitTestAtom(pt.x, pt.y, task.atoms);
      if (atom) {
        if (this.selectedAtomId && this.selectedAtomId !== atom.id) {
          this.tryConnectOrUpgrade(this.selectedAtomId, atom.id);
          this.selectedAtomId = null;
          this.dragStartAtomId = null;
          this.dragCursor = null;
        } else {
          this.selectedAtomId = atom.id;
          this.dragStartAtomId = atom.id;
          this.dragCursor = pt;
          this.audio.playBrassTick();
        }
        return;
      }

      const bIdx = this.renderer.hitTestBond(pt.x, pt.y, task.atoms, this.bonds);
      if (bIdx !== null) {
        const bond = this.bonds[bIdx];
        this.selectedAtomId = null;
        this.tryConnectOrUpgrade(bond.a, bond.b);
        return;
      }

      this.selectedAtomId = null;
    };

    const onUp = (ev: PointerEvent) => {
      const task = this.currentTask;
      if (!task || !this.dragStartAtomId) return;
      const pt = this.renderer.clientToBench(ev.clientX, ev.clientY);
      const dropAtom = this.renderer.hitTestAtom(pt.x, pt.y, task.atoms);
      if (dropAtom && dropAtom.id !== this.dragStartAtomId) {
        this.tryConnectOrUpgrade(this.dragStartAtomId, dropAtom.id);
        this.selectedAtomId = null;
      }
      this.dragStartAtomId = null;
      this.dragCursor = null;
    };

    const onCtx = (ev: MouseEvent) => ev.preventDefault();

    this.canvas.addEventListener('pointermove', onMove);
    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    this.canvas.addEventListener('contextmenu', onCtx);
    this.cleanupFns.push(() => window.removeEventListener('pointerup', onUp));
  }

  private usedValence(atomId: string): number {
    return this.bonds.reduce((s, b) => (b.a === atomId || b.b === atomId ? s + b.order : s), 0);
  }

  private tryConnectOrUpgrade(idA: string, idB: string): void {
    const task = this.currentTask;
    if (!task) return;
    const atomA = task.atoms.find((a) => a.id === idA);
    const atomB = task.atoms.find((a) => a.id === idB);
    if (!atomA || !atomB) return;

    const infoA = ELEMENTS[atomA.element];
    const infoB = ELEMENTS[atomB.element];
    const openA = infoA.valence - this.usedValence(idA);
    const openB = infoB.valence - this.usedValence(idB);

    const existing = this.bonds.find(
      (b) => (b.a === idA && b.b === idB) || (b.a === idB && b.b === idA)
    );

    if (existing) {
      if (existing.order < 3 && openA >= 1 && openB >= 1) {
        existing.order = (existing.order + 1) as 2 | 3;
        this.highlightUnpaired = false;
        this.audio.playGlassTap(existing.order + 2);
        this.setStatus(
          'neutral',
          existing.order === 2
            ? `Shared a second electron pair between ${infoA.symbol} and ${infoB.symbol} (double bond =).`
            : `Shared a third electron pair between ${infoA.symbol} and ${infoB.symbol} (triple bond ≡).`
        );
      } else {
        // Cycle back down to single bond if maxed out, or explain valence cap
        if (existing.order > 1) {
          existing.order = 1;
          this.audio.playBrassTick();
          this.setStatus('neutral', `Reduced ${infoA.symbol}—${infoB.symbol} back to a single bond.`);
        } else {
          const fullAtom = openA <= 0 ? atomA : atomB;
          const fullInfo = ELEMENTS[fullAtom.element];
          this.rejectAtomId = fullAtom.id;
          this.rejectTimer = 0.35;
          this.audio.playReject();
          this.setStatus(
            'warn',
            `${fullInfo.name} (${fullInfo.symbol}) already has its full ${fullInfo.valence === 1 ? 'duet (1 bond max)' : `octet (${fullInfo.valence} bonds max)`}.`
          );
        }
      }
      return;
    }

    if (openA <= 0 || openB <= 0) {
      const fullAtom = openA <= 0 ? atomA : atomB;
      const fullInfo = ELEMENTS[fullAtom.element];
      this.rejectAtomId = fullAtom.id;
      this.rejectTimer = 0.35;
      this.audio.playReject();
      this.setStatus(
        'warn',
        `${fullInfo.name} (${fullInfo.symbol}) cannot accept another bond — its outer shell is full at ${fullInfo.valence} ${fullInfo.valence === 1 ? 'bond' : 'bonds'}.`
      );
      return;
    }

    this.bonds.push({ a: idA, b: idB, order: 1 });
    this.highlightUnpaired = false;
    this.audio.playGlassTap(this.bonds.length);
    this.setStatus('neutral', `Formed covalent bond ${infoA.symbol}—${infoB.symbol}.`);
  }

  private verifyCurrentMolecule(): void {
    const task = this.currentTask;
    if (!task) return;

    // 1. Check all atoms belong to one connected molecule
    const visited = new Set<string>();
    const stack = [task.atoms[0].id];
    visited.add(task.atoms[0].id);
    while (stack.length > 0) {
      const cur = stack.pop()!;
      for (const b of this.bonds) {
        const next = b.a === cur ? b.b : b.b === cur ? b.a : null;
        if (next && !visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }
    if (visited.size < task.atoms.length) {
      this.highlightUnpaired = true;
      this.audio.playReject();
      this.setStatus('warn', 'Some atoms are still disconnected. Bond every atom into a single molecule.');
      return;
    }

    // 2. Check every atom satisfies its exact valence duet/octet
    const unsatisfied = task.atoms.filter(
      (a) => this.usedValence(a.id) !== ELEMENTS[a.element].valence
    );
    if (unsatisfied.length > 0) {
      this.highlightUnpaired = true;
      this.audio.playReject();
      const first = unsatisfied[0];
      const info = ELEMENTS[first.element];
      const rem = info.valence - this.usedValence(first.id);
      this.setStatus(
        'warn',
        `${info.name} (${info.symbol}) still has ${rem} unpaired valence ${rem === 1 ? 'electron' : 'electrons'}. Click an existing bond to share another pair.`
      );
      return;
    }

    // Success!
    this.taskSolved = true;
    this.highlightUnpaired = false;
    this.audio.playComplete();

    const tasks = this.state.stage.tasks ?? [];
    if (this.taskIdx < tasks.length - 1) {
      this.setStatus('success', `${task.name} (${task.formula}) is stable — every outer shell is complete.`);
    } else {
      this.stageSolved = true;
      this.state.markCurrentCompleted();
      this.setStatus('success', `Stage complete. ${this.state.stage.codex.title} logged in the Lab Codex.`);
      this.renderStageNav();
      this.renderCodex();
    }
    this.renderControls();
  }

  private runReaction(): void {
    const rx = this.state.stage.reaction;
    if (!rx) return;

    const left = computePanSummary(rx.reactants, this.reactantCoeffs);
    const right = computePanSummary(rx.products, this.productCoeffs);

    // 1. Check conservation of every element
    const mismatches: string[] = [];
    for (const el of ['C', 'N', 'H', 'O'] as ElementSymbol[]) {
      if (left.counts[el] !== right.counts[el]) {
        mismatches.push(`${el} (${left.counts[el]} left vs. ${right.counts[el]} right)`);
      }
    }
    if (mismatches.length > 0) {
      this.audio.playReject();
      this.setStatus(
        'warn',
        `Balance scale is uneven: ${mismatches.join(', ')}. Matter cannot be created or destroyed.`
      );
      return;
    }

    // 2. Check simplest whole-number stoichiometric ratio
    const allCoeffs = [...this.reactantCoeffs, ...this.productCoeffs];
    const div = gcdArray(allCoeffs);
    if (div > 1) {
      this.audio.playReject();
      this.setStatus(
        'warn',
        `Mass is conserved, but all coefficients share a factor of ${div}. Reduce to the simplest whole-number ratio.`
      );
      return;
    }

    // 3. Check activation energy barrier (and catalyst requirement in Stage 5!)
    const neededTempC =
      this.catalystOn && rx.catalyzedEaTempC !== undefined ? rx.catalyzedEaTempC : rx.eaTempC;
    if (this.burnerTempC < neededTempC) {
      this.audio.playReject();
      if (rx.catalyzedEaTempC !== undefined && !this.catalystOn && this.burnerTempC >= rx.maxBurnerC) {
        this.setStatus(
          'warn',
          `Even at ${rx.maxBurnerC} °C, the N≡N triple bond requires ${rx.eaTempC} °C without a catalyst. Insert the ${rx.catalystLabel} to lower Ea to ${rx.catalyzedEaTempC} °C.`
        );
      } else {
        this.setStatus(
          'warn',
          `Collisions at ${this.burnerTempC} °C are below activation energy (${neededTempC} °C). Raise the burner${rx.catalyzedEaTempC && !this.catalystOn ? ' or engage the catalyst' : ''}.`
        );
      }
      return;
    }

    // Reaction proceeds cleanly!
    this.reactionFired = true;
    this.reactionProgress = 0;
    this.stageSolved = true;
    this.state.markCurrentCompleted();
    this.audio.playComplete();
    this.setStatus(
      'success',
      `${rx.name} complete: mass conserved (${left.massAmu} amu = ${right.massAmu} amu), ΔH = ${rx.deltaHKj} kJ/mol. Logged in the Lab Codex.`
    );
    this.renderStageNav();
    this.renderControls();
    this.renderCodex();
  }

  private loadStage(idx: number): void {
    this.state.setStage(idx);
    const st = this.state.stage;
    this.stageSolved = this.state.completedStages.has(st.id);
    this.taskIdx = 0;
    this.bonds = [];
    this.selectedAtomId = null;
    this.hoveredAtomId = null;
    this.hoveredBondIdx = null;
    this.highlightUnpaired = false;
    this.taskSolved = false;
    this.reactionFired = false;
    this.reactionProgress = 0;
    this.burnerTempC = 250;
    this.catalystOn = false;

    if (st.mode === 'reaction' && st.reaction) {
      this.reactantCoeffs = st.reaction.reactants.map(() => 1);
      this.productCoeffs = st.reaction.products.map(() => 1);
      this.setStatus('neutral', st.reaction.prompt);
    } else if (st.tasks?.[0]) {
      this.setStatus('neutral', st.tasks[0].prompt);
    }

    this.subtitleEl.textContent = st.subtitle;
    this.renderStageNav();
    this.renderControls();
    this.renderCodex();
  }

  private setStatus(tone: 'neutral' | 'warn' | 'success', text: string): void {
    this.statusEl.innerHTML = `
      <div class="ss-speaker-row">
        <span class="ss-speaker">${escapeHtml(this.state.stage.title)}</span>
      </div>
      <p class="ss-utterance ${tone === 'warn' ? 'misunderstand' : tone}">${escapeHtml(text)}</p>
    `;
  }

  private renderStageNav(): void {
    this.navEl.innerHTML = BOND_FORGE_STAGES.map((st, idx) => {
      const active = idx === this.state.stageIdx;
      const done = this.state.completedStages.has(st.id);
      return `<button type="button" class="ss-stage-btn${active ? ' active' : ''}${done ? ' done' : ''}" data-stage-idx="${idx}">
        <span class="ss-stage-num">${st.id}</span>
        <span class="ss-stage-name">${escapeHtml(st.title)}</span>
      </button>`;
    }).join('');

    this.navEl.querySelectorAll<HTMLButtonElement>('[data-stage-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playBrassTick();
        this.loadStage(Number(btn.dataset.stageIdx));
      });
    });
  }

  private renderControls(): void {
    const st = this.state.stage;

    if (st.mode === 'build' && st.tasks) {
      const hasNextTask = this.taskSolved && this.taskIdx < st.tasks.length - 1;
      const hasNextStage = this.stageSolved && this.state.stageIdx < BOND_FORGE_STAGES.length - 1;

      if (hasNextTask) {
        const nextTask = st.tasks[this.taskIdx + 1];
        this.controlsEl.innerHTML = `
          <div class="ss-solved-bar">
            <div class="ss-solved-text">
              <strong>Molecule verified.</strong>
              <span>Next on the bench: ${escapeHtml(nextTask.name)} (${escapeHtml(nextTask.formula)}).</span>
            </div>
            <button type="button" class="ss-primary-btn" id="btn-next-task">Next Molecule</button>
          </div>
        `;
        this.controlsEl.querySelector('#btn-next-task')?.addEventListener('click', () => {
          this.taskIdx += 1;
          this.bonds = [];
          this.taskSolved = false;
          this.selectedAtomId = null;
          this.highlightUnpaired = false;
          this.audio.playBrassTick();
          this.setStatus('neutral', st.tasks![this.taskIdx].prompt);
          this.renderControls();
        });
        return;
      }

      if (this.taskSolved && this.stageSolved) {
        this.controlsEl.innerHTML = `
          <div class="ss-solved-bar">
            <div class="ss-solved-text">
              <strong>Stage complete.</strong>
              <span>${escapeHtml(st.codex.rule)}</span>
            </div>
            ${
              hasNextStage
                ? `<button type="button" class="ss-primary-btn" id="btn-next-stage">Next Stage</button>`
                : `<button type="button" class="ss-primary-btn" id="btn-restart-all">Back to Stage 1</button>`
            }
          </div>
        `;
        this.controlsEl.querySelector('#btn-next-stage')?.addEventListener('click', () => {
          this.loadStage(this.state.stageIdx + 1);
        });
        this.controlsEl.querySelector('#btn-restart-all')?.addEventListener('click', () => {
          this.loadStage(0);
        });
        return;
      }

      this.controlsEl.innerHTML = `
        <div class="ss-speak-row">
          <button type="button" class="ss-btn" id="btn-clear-bonds">Clear Bonds</button>
          <button type="button" class="ss-primary-btn" id="btn-verify-mol">Verify Structure</button>
        </div>
      `;
      this.controlsEl.querySelector('#btn-clear-bonds')?.addEventListener('click', () => {
        this.bonds = [];
        this.selectedAtomId = null;
        this.highlightUnpaired = false;
        this.audio.playBrassTick();
        if (this.currentTask) this.setStatus('neutral', this.currentTask.prompt);
      });
      this.controlsEl.querySelector('#btn-verify-mol')?.addEventListener('click', () => {
        this.verifyCurrentMolecule();
      });
      return;
    }

    // Reaction & Balance Scale controls (Stages 3–5)
    const rx = st.reaction;
    if (!rx) return;

    const renderStepper = (side: 'r' | 'p', idx: number, formula: string, val: number) => `
      <div class="bf-stepper">
        <button type="button" class="bf-step-btn" data-side="${side}" data-idx="${idx}" data-delta="-1" aria-label="Decrease ${formula}">−</button>
        <span class="bf-coeff">${val}</span>
        <span class="bf-formula">${formula}</span>
        <button type="button" class="bf-step-btn" data-side="${side}" data-idx="${idx}" data-delta="1" aria-label="Increase ${formula}">+</button>
      </div>
    `;

    const rHtml = rx.reactants
      .map((sp, i) => renderStepper('r', i, sp.formula, this.reactantCoeffs[i]))
      .join('<span class="bf-eq-op">+</span>');
    const pHtml = rx.products
      .map((sp, i) => renderStepper('p', i, sp.formula, this.productCoeffs[i]))
      .join('<span class="bf-eq-op">+</span>');

    const catalystHtml = rx.catalystLabel
      ? `<button type="button" class="ss-btn${this.catalystOn ? ' active' : ''}" id="btn-catalyst">${escapeHtml(rx.catalystLabel)}: ${this.catalystOn ? 'Inserted' : 'Off'}</button>`
      : '';

    const hasNextStage = this.state.stageIdx < BOND_FORGE_STAGES.length - 1;
    const actionBtn = this.reactionFired
      ? hasNextStage
        ? `<button type="button" class="ss-primary-btn" id="btn-next-stage">Next Stage</button>`
        : `<button type="button" class="ss-primary-btn" id="btn-restart-all">Back to Stage 1</button>`
      : `<button type="button" class="ss-primary-btn" id="btn-run-rx">Run Reaction</button>`;

    this.controlsEl.innerHTML = `
      <div class="bf-eq-bar">
        ${rHtml}
        <span class="bf-eq-op">→</span>
        ${pHtml}
      </div>
      <div class="bf-heat-row">
        <label class="bf-burner-label">
          <span>Burner</span>
          <input type="range" id="bf-temp" min="100" max="${rx.maxBurnerC}" step="25" value="${this.burnerTempC}" />
          <strong id="bf-temp-val">${this.burnerTempC} °C</strong>
        </label>
        <div class="bf-actions">
          ${catalystHtml}
          ${actionBtn}
        </div>
      </div>
    `;

    this.controlsEl.querySelectorAll<HTMLButtonElement>('.bf-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.reactionFired) return;
        const side = btn.dataset.side!;
        const idx = Number(btn.dataset.idx);
        const delta = Number(btn.dataset.delta);
        const arr = side === 'r' ? this.reactantCoeffs : this.productCoeffs;
        arr[idx] = Math.max(1, Math.min(6, arr[idx] + delta));
        this.audio.playBrassTick();
        this.renderControls();
      });
    });

    const slider = this.controlsEl.querySelector('#bf-temp') as HTMLInputElement | null;
    const valEl = this.controlsEl.querySelector('#bf-temp-val');
    slider?.addEventListener('input', () => {
      this.burnerTempC = Number(slider.value);
      if (valEl) valEl.textContent = `${this.burnerTempC} °C`;
    });

    this.controlsEl.querySelector('#btn-catalyst')?.addEventListener('click', () => {
      if (this.reactionFired) return;
      this.catalystOn = !this.catalystOn;
      this.audio.playGlassTap(this.catalystOn ? 4 : 2);
      this.renderControls();
    });

    this.controlsEl.querySelector('#btn-run-rx')?.addEventListener('click', () => this.runReaction());
    this.controlsEl.querySelector('#btn-next-stage')?.addEventListener('click', () => {
      this.loadStage(this.state.stageIdx + 1);
    });
    this.controlsEl.querySelector('#btn-restart-all')?.addEventListener('click', () => {
      this.loadStage(0);
    });
  }

  private toggleCodex(force?: boolean): void {
    const next = force !== undefined ? force : !this.codexOpen;
    if (next !== this.codexOpen) this.audio.playBrassTick();
    this.codexOpen = next;
    this.codexDrawerEl.classList.toggle('hidden', !this.codexOpen);
    this.codexBtn.setAttribute('aria-expanded', String(this.codexOpen));
    this.codexBtn.classList.toggle('active', this.codexOpen);
    this.renderCodex();
  }

  private renderCodex(): void {
    const countEl = this.root.querySelector('#bf-codex-count');
    if (countEl) {
      countEl.textContent = `${this.state.completedStages.size}/${BOND_FORGE_STAGES.length}`;
    }
    if (!this.codexOpen) return;

    const entriesHtml = BOND_FORGE_STAGES.map((st) => {
      const unlocked = this.state.completedStages.has(st.id);
      if (!unlocked) {
        return `<div class="cx-detail">
          <div class="cx-detail-head">
            <strong>Stage ${st.id} · ${escapeHtml(st.title)}</strong>
            <span class="cx-pencil-tag">Undiscovered</span>
          </div>
          <p class="cx-picker-hint">Complete this lab bench stage to record the chemical law.</p>
        </div>`;
      }
      return `<div class="cx-detail verified">
        <div class="cx-detail-head">
          <strong>${escapeHtml(st.codex.title)}</strong>
          <span class="cx-stamp">Recorded</span>
        </div>
        <p class="cx-field-note">${escapeHtml(st.codex.rule)}</p>
        <p class="cx-standard">${escapeHtml(st.codex.standardCode)}</p>
      </div>`;
    }).join('');

    this.codexDrawerEl.innerHTML = `
      <div class="cx-header">
        <h2>Lab Codex</h2>
        <button type="button" class="cx-close" id="btn-close-codex" aria-label="Close codex">×</button>
      </div>
      <div class="cx-list">${entriesHtml}</div>
      <div class="cx-footer">
        <button type="button" class="cx-reset-link" id="btn-reset-bf">Reset Lab Progress</button>
      </div>
    `;

    this.codexDrawerEl.querySelector('#btn-close-codex')?.addEventListener('click', () => this.toggleCodex(false));
    this.codexDrawerEl.querySelector('#btn-reset-bf')?.addEventListener('click', () => {
      this.state.resetProgress();
      this.loadStage(0);
    });
  }

  private startLoop(): void {
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastMs) / 1000);
      this.lastMs = now;
      const wallSec = now / 1000;

      if (this.rejectTimer > 0) {
        this.rejectTimer = Math.max(0, this.rejectTimer - dt);
      }
      if (this.reactionFired && this.reactionProgress < 1) {
        this.reactionProgress = Math.min(1, this.reactionProgress + dt * 1.4);
      }

      const st = this.state.stage;
      if (st.mode === 'build' && this.currentTask) {
        const dragFromAtom = this.dragStartAtomId
          ? this.currentTask.atoms.find((a) => a.id === this.dragStartAtomId)
          : null;
        this.renderer.render(
          {
            mode: 'build',
            task: this.currentTask,
            bonds: this.bonds,
            selectedAtomId: this.selectedAtomId,
            hoveredAtomId: this.hoveredAtomId,
            hoveredBondIdx: this.hoveredBondIdx,
            dragLine:
              dragFromAtom && this.dragCursor
                ? { from: { x: dragFromAtom.x, y: dragFromAtom.y }, to: this.dragCursor }
                : null,
            rejectAtomId: this.rejectAtomId,
            rejectTimer: this.rejectTimer,
            highlightUnpaired: this.highlightUnpaired,
            solved: this.taskSolved,
            wallSec,
          },
          dt
        );
      } else if (st.reaction) {
        this.renderer.render(
          {
            mode: 'reaction',
            reaction: st.reaction,
            reactantCoeffs: this.reactantCoeffs,
            productCoeffs: this.productCoeffs,
            burnerTempC: this.burnerTempC,
            catalystOn: this.catalystOn,
            reactionFired: this.reactionFired,
            reactionProgress: this.reactionProgress,
            wallSec,
          },
          dt
        );
      }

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

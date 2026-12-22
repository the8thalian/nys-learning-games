import { drawImageCover, getArtImage } from '../../shell/artLoader';
import {
  AtomNodeDef,
  ELEMENTS,
  ElementSymbol,
  MoleculeTask,
  ReactionDef,
  SpeciesDef,
  computePanSummary,
} from './data';

export const BENCH_W = 960;
export const BENCH_H = 440;

export interface BondLink {
  a: string;
  b: string;
  order: 1 | 2 | 3;
}

export interface BuildRenderState {
  mode: 'build';
  task: MoleculeTask;
  bonds: BondLink[];
  selectedAtomId: string | null;
  hoveredAtomId: string | null;
  hoveredBondIdx: number | null;
  dragLine: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
  rejectAtomId: string | null;
  rejectTimer: number;
  highlightUnpaired: boolean;
  solved: boolean;
  wallSec: number;
}

export interface ReactionRenderState {
  mode: 'reaction';
  reaction: ReactionDef;
  reactantCoeffs: number[];
  productCoeffs: number[];
  burnerTempC: number;
  catalystOn: boolean;
  reactionFired: boolean;
  reactionProgress: number; // 0..1 smooth mercury/reaction swell
  wallSec: number;
}

export type BenchRenderState = BuildRenderState | ReactionRenderState;

export class BenchCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private scale = 1;
  private offX = 0;
  private offY = 0;
  private cssW = BENCH_W;
  private cssH = BENCH_H;
  private currentTiltRad = 0;
  private currentCatFactor = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
  }

  public clientToBench(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offX) / this.scale,
      y: (clientY - rect.top - this.offY) / this.scale,
    };
  }

  public hitTestAtom(x: number, y: number, atoms: AtomNodeDef[]): AtomNodeDef | null {
    for (let i = atoms.length - 1; i >= 0; i--) {
      const a = atoms[i];
      const r = ELEMENTS[a.element].radius + 8;
      if (Math.hypot(x - a.x, y - a.y) <= r) return a;
    }
    return null;
  }

  public hitTestBond(x: number, y: number, atoms: AtomNodeDef[], bonds: BondLink[]): number | null {
    for (let i = bonds.length - 1; i >= 0; i--) {
      const b = bonds[i];
      const a1 = atoms.find((n) => n.id === b.a);
      const a2 = atoms.find((n) => n.id === b.b);
      if (!a1 || !a2) continue;
      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) continue;
      const t = Math.max(0.15, Math.min(0.85, ((x - a1.x) * dx + (y - a1.y) * dy) / lenSq));
      const px = a1.x + dx * t;
      const py = a1.y + dy * t;
      if (Math.hypot(x - px, y - py) <= 16) return i;
    }
    return null;
  }

  private syncSize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(320, Math.round(rect.width));
    this.cssH = Math.max(220, Math.round(rect.height));

    if (this.canvas.width !== Math.round(this.cssW * dpr) || this.canvas.height !== Math.round(this.cssH * dpr)) {
      this.canvas.width = Math.round(this.cssW * dpr);
      this.canvas.height = Math.round(this.cssH * dpr);
    }

    this.scale = Math.min(this.cssW / BENCH_W, this.cssH / BENCH_H);
    this.offX = (this.cssW - BENCH_W * this.scale) * 0.5;
    this.offY = (this.cssH - BENCH_H * this.scale) * 0.5;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(state: BenchRenderState, dt: number): void {
    this.syncSize();
    const ctx = this.ctx;

    // Painted sunlit limestone & oak chemistry laboratory bench
    ctx.fillStyle = '#D9CBB5';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    ctx.save();
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);

    ctx.beginPath();
    ctx.rect(0, 0, BENCH_W, BENCH_H);
    ctx.clip();

    const benchArt = getArtImage('/art/chem-bench.jpg');
    if (benchArt.loaded) {
      drawImageCover(ctx, benchArt.img, 0, 0, BENCH_W, BENCH_H);
      // Soft readability veil over central stone surface
      ctx.fillStyle = 'rgba(249, 246, 239, 0.24)';
      ctx.fillRect(62, 54, BENCH_W - 124, BENCH_H - 96);
    } else {
      ctx.fillStyle = '#F5F2EA';
      ctx.fillRect(0, 0, BENCH_W, BENCH_H);
    }

    if (state.mode === 'build') {
      this.drawBuildBench(state);
    } else {
      this.drawReactionBench(state, dt);
    }

    ctx.restore();
  }

  /* ===================== MODE A: MOLECULAR BENCH ===================== */
  private drawBuildBench(state: BuildRenderState): void {
    const ctx = this.ctx;
    const { task, bonds } = state;

    // Subtle borosilicate glass Petri mat framing the workspace
    ctx.fillStyle = 'rgba(220, 233, 238, 0.28)';
    ctx.strokeStyle = 'rgba(35, 85, 122, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(120, 62, 720, 326, 22);
    ctx.fill();
    ctx.stroke();

    // Formula header etched lightly onto the glassware top
    ctx.fillStyle = '#1E242B';
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${task.name}  (${task.formula})`, BENCH_W * 0.5, 102);

    ctx.fillStyle = '#5B646E';
    ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('Click two atoms (or drag) to bond  ·  Click a bond to cycle single / double / triple  ·  Right-click bond to remove', BENCH_W * 0.5, 368);

    // Drag preview line
    if (state.dragLine) {
      ctx.save();
      ctx.strokeStyle = '#23557A';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(state.dragLine.from.x, state.dragLine.from.y);
      ctx.lineTo(state.dragLine.to.x, state.dragLine.to.y);
      ctx.stroke();
      ctx.restore();
    }

    // Draw covalent bonds
    bonds.forEach((b, idx) => {
      const a1 = task.atoms.find((n) => n.id === b.a);
      const a2 = task.atoms.find((n) => n.id === b.b);
      if (!a1 || !a2) return;
      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / d;
      const ny = dx / d;
      const offsets = b.order === 1 ? [0] : b.order === 2 ? [-5.5, 5.5] : [-9, 0, 9];
      const hovered = idx === state.hoveredBondIdx;

      ctx.save();
      ctx.lineCap = 'round';
      for (const off of offsets) {
        ctx.strokeStyle = state.solved ? '#2B634E' : hovered ? '#C45B3B' : '#2C343C';
        ctx.lineWidth = hovered ? 4.5 : 3.4;
        ctx.beginPath();
        ctx.moveTo(a1.x + nx * off, a1.y + ny * off);
        ctx.lineTo(a2.x + nx * off, a2.y + ny * off);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Draw atoms + exact remaining open valence electrons
    for (const a of task.atoms) {
      const info = ELEMENTS[a.element];
      const used = bonds.reduce((s, b) => (b.a === a.id || b.b === a.id ? s + b.order : s), 0);
      const open = Math.max(0, info.valence - used);
      const satisfied = open === 0;
      const selected = a.id === state.selectedAtomId;
      const hovered = a.id === state.hoveredAtomId;
      const jitter =
        a.id === state.rejectAtomId && state.rejectTimer > 0
          ? Math.sin(state.wallSec * 60) * 6 * (state.rejectTimer / 0.35)
          : 0;

      ctx.save();
      ctx.translate(a.x + jitter, a.y);

      // Soft contact shadow
      ctx.fillStyle = 'rgba(30, 36, 43, 0.1)';
      ctx.beginPath();
      ctx.arc(2, 4, info.radius + 2, 0, Math.PI * 2);
      ctx.fill();

      // Selection / Octet satisfaction outer ring
      if (selected || hovered || satisfied) {
        ctx.strokeStyle = satisfied ? '#2B634E' : selected ? '#23557A' : 'rgba(35, 85, 122, 0.45)';
        ctx.lineWidth = selected ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, info.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Atom body
      ctx.fillStyle = info.fill;
      ctx.strokeStyle = info.stroke;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, info.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Open valence electrons orbiting gently on outer shell
      if (open > 0) {
        ctx.strokeStyle = 'rgba(30, 36, 43, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, info.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < open; i++) {
          const ang = state.wallSec * 1.1 + (i * Math.PI * 2) / open;
          const ex = Math.cos(ang) * (info.radius + 12);
          const ey = Math.sin(ang) * (info.radius + 12);
          ctx.fillStyle = state.highlightUnpaired ? '#C45B3B' : '#B57E22';
          ctx.strokeStyle = '#FAF7F0';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ex, ey, state.highlightUnpaired ? 5 : 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Element symbol
      ctx.fillStyle = info.text;
      ctx.font = '700 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.symbol, 0, 1);

      // Valence capacity label quietly beneath atom
      ctx.font = '600 11px -apple-system, sans-serif';
      ctx.fillStyle = satisfied ? '#2B634E' : '#5B646E';
      ctx.fillText(`${used}/${info.valence} bonds`, 0, info.radius + 26);

      ctx.restore();
    }
  }

  /* ===================== MODE B: BRASS BALANCE & CALORIMETER ===================== */
  private drawReactionBench(state: ReactionRenderState, dt: number): void {
    const ctx = this.ctx;
    const rx = state.reaction;
    const left = computePanSummary(rx.reactants, state.reactantCoeffs);
    const right = computePanSummary(rx.products, state.productCoeffs);

    // Smoothly animate balance tilt based on real atomic mass difference (amu)
    const massDiff = right.massAmu - left.massAmu; // positive = right heavier
    const targetTilt = Math.max(-0.22, Math.min(0.22, massDiff * 0.012));
    this.currentTiltRad += (targetTilt - this.currentTiltRad) * Math.min(1, dt * 8);

    const targetCat = state.catalystOn ? 1 : 0;
    this.currentCatFactor += (targetCat - this.currentCatFactor) * Math.min(1, dt * 7);

    const pivotX = 315;
    const pivotY = 175;
    const armHalf = 175;

    // 1. Left section: Brass Analytical Balance Scale
    // Wooden base plinth
    ctx.fillStyle = '#7D5A3B';
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pivotX - 96, 354, 192, 24, 4);
    ctx.fill();
    ctx.stroke();

    // Central brass pillar
    ctx.fillStyle = '#B89552';
    ctx.fillRect(pivotX - 8, pivotY, 16, 180);
    ctx.strokeRect(pivotX - 8, pivotY, 16, 180);

    // Graduated equilibrium arc behind pointer
    ctx.strokeStyle = 'rgba(30, 36, 43, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 44, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();
    // Center zero notch
    ctx.strokeStyle = massDiff === 0 ? '#2B634E' : '#C45B3B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY - 49);
    ctx.lineTo(pivotX, pivotY - 38);
    ctx.stroke();

    // Tilting brass beam & pointer needle
    const leftEndX = pivotX - Math.cos(this.currentTiltRad) * armHalf;
    const leftEndY = pivotY - Math.sin(this.currentTiltRad) * armHalf;
    const rightEndX = pivotX + Math.cos(this.currentTiltRad) * armHalf;
    const rightEndY = pivotY + Math.sin(this.currentTiltRad) * armHalf;

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(this.currentTiltRad);
    // Pointer needle pointing straight up when balanced
    ctx.strokeStyle = massDiff === 0 ? '#2B634E' : '#C45B3B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -42);
    ctx.stroke();

    // Brass crossbar
    ctx.fillStyle = '#C9A863';
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-armHalf - 8, -5, armHalf * 2 + 16, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Pivot brass knob
    ctx.fillStyle = '#9E7B3B';
    ctx.strokeStyle = '#1E242B';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Suspended Left Pan (Reactants) & Right Pan (Products)
    this.drawBalancePan(leftEndX, leftEndY, 'Reactants', `${left.massAmu} amu`, rx.reactants, state.reactantCoeffs);
    this.drawBalancePan(rightEndX, rightEndY, 'Products', `${right.massAmu} amu`, rx.products, state.productCoeffs);

    // Per-element atom conservation ledger directly beneath the scale
    const activeElements = (['C', 'N', 'H', 'O'] as ElementSymbol[]).filter(
      (el) => left.counts[el] > 0 || right.counts[el] > 0
    );
    const pillW = 112;
    const totalW = activeElements.length * pillW + (activeElements.length - 1) * 10;
    let px = pivotX - totalW * 0.5;
    for (const el of activeElements) {
      const l = left.counts[el];
      const r = right.counts[el];
      const match = l === r;
      ctx.fillStyle = match ? 'rgba(43, 99, 78, 0.12)' : 'rgba(196, 91, 59, 0.12)';
      ctx.strokeStyle = match ? '#2B634E' : '#C45B3B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, 392, pillW, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = match ? '#2B634E' : '#9E3E22';
      ctx.font = '700 12.5px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${el}: ${l} ${match ? '=' : '≠'} ${r}`, px + pillW * 0.5, 407);
      px += pillW + 10;
    }

    // 2. Right section: Reaction Energy Profile Chart + Calorimeter Thermometer
    this.drawEnergyAndThermometer(state);
  }

  private drawBalancePan(
    hangX: number,
    hangY: number,
    title: string,
    massText: string,
    species: SpeciesDef[],
    coeffs: number[]
  ): void {
    const ctx = this.ctx;
    const panY = hangY + 105;
    const panW = 136;

    // Suspension chains
    ctx.strokeStyle = '#6C6458';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hangX, hangY + 5);
    ctx.lineTo(hangX - panW * 0.44, panY);
    ctx.moveTo(hangX, hangY + 5);
    ctx.lineTo(hangX + panW * 0.44, panY);
    ctx.stroke();

    // Miniature molecule clusters stacked on the pan
    const clusters: SpeciesDef[] = [];
    species.forEach((sp, idx) => {
      const count = coeffs[idx] ?? 1;
      for (let i = 0; i < count; i++) clusters.push(sp);
    });
    const cols = Math.min(3, Math.max(1, clusters.length));
    clusters.forEach((sp, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const spacing = clusters.length <= 2 ? 46 : 38;
      const mx = hangX + (col - (cols - 1) * 0.5) * spacing;
      const my = panY - 18 - row * 28;
      this.drawMiniMolecule(mx, my, sp);
    });

    // Brass weighing pan saucer
    ctx.fillStyle = '#C9A863';
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hangX - panW * 0.5, panY);
    ctx.lineTo(hangX + panW * 0.5, panY);
    ctx.quadraticCurveTo(hangX, panY + 18, hangX - panW * 0.5, panY);
    ctx.fill();
    ctx.stroke();

    // Pan caption & atomic mass readout
    ctx.fillStyle = '#1E242B';
    ctx.font = '600 11.5px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${title} · ${massText}`, hangX, panY + 26);
  }

  private drawMiniMolecule(cx: number, cy: number, sp: SpeciesDef): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    for (const [i, j, order] of sp.miniBonds) {
      const a = sp.miniAtoms[i];
      const b = sp.miniAtoms[j];
      ctx.strokeStyle = '#2C343C';
      ctx.lineWidth = order === 1 ? 1.8 : order === 2 ? 2.6 : 3.2;
      ctx.beginPath();
      ctx.moveTo(a.dx, a.dy);
      ctx.lineTo(b.dx, b.dy);
      ctx.stroke();
    }
    for (const a of sp.miniAtoms) {
      const info = ELEMENTS[a.el];
      const r = a.el === 'H' ? 5.2 : 7.2;
      ctx.fillStyle = info.fill;
      ctx.strokeStyle = info.stroke;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(a.dx, a.dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawEnergyAndThermometer(state: ReactionRenderState): void {
    const ctx = this.ctx;
    const rx = state.reaction;

    // Panel container
    const gx = 610;
    const gy = 34;
    const gw = 250;
    const gh = 330;

    ctx.fillStyle = '#FAF8F2';
    ctx.strokeStyle = 'rgba(30, 36, 43, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E242B';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Reaction Energy Profile', gx + 16, gy + 26);

    // Chart coordinate area
    const cx0 = gx + 22;
    const cy0 = gy + 48;
    const cw = gw - 44;
    const ch = 178;

    // Axes
    ctx.strokeStyle = 'rgba(30, 36, 43, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx0, cy0);
    ctx.lineTo(cx0, cy0 + ch);
    ctx.lineTo(cx0 + cw, cy0 + ch);
    ctx.stroke();

    const tempToY = (tempC: number) => cy0 + ch - (Math.min(920, Math.max(0, tempC)) / 920) * (ch - 14);
    const reactY = tempToY(240);
    const prodY = tempToY(rx.deltaHKj < 0 ? 110 : 340);
    const uncatalyzedPeakY = tempToY(rx.eaTempC);
    const activeEaC =
      rx.catalyzedEaTempC !== undefined
        ? rx.eaTempC + (rx.catalyzedEaTempC - rx.eaTempC) * this.currentCatFactor
        : rx.eaTempC;
    const activePeakY = tempToY(activeEaC);

    // Dotted uncatalyzed hill shadow when catalyst lowers Ea
    if (rx.catalyzedEaTempC !== undefined && this.currentCatFactor > 0.05) {
      ctx.save();
      ctx.strokeStyle = 'rgba(196, 91, 59, 0.35)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx0 + 6, reactY);
      ctx.bezierCurveTo(cx0 + cw * 0.3, reactY, cx0 + cw * 0.35, uncatalyzedPeakY, cx0 + cw * 0.5, uncatalyzedPeakY);
      ctx.bezierCurveTo(cx0 + cw * 0.65, uncatalyzedPeakY, cx0 + cw * 0.72, prodY, cx0 + cw - 6, prodY);
      ctx.stroke();
      ctx.restore();
    }

    // Active energy curve
    ctx.strokeStyle = state.reactionFired ? '#2B634E' : '#23557A';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx0 + 6, reactY);
    ctx.bezierCurveTo(cx0 + cw * 0.3, reactY, cx0 + cw * 0.35, activePeakY, cx0 + cw * 0.5, activePeakY);
    ctx.bezierCurveTo(cx0 + cw * 0.65, activePeakY, cx0 + cw * 0.72, prodY, cx0 + cw - 6, prodY);
    ctx.stroke();

    // Horizontal Burner Temperature line!
    const burnY = tempToY(state.burnerTempC);
    const clearsBarrier = state.burnerTempC >= activeEaC;
    ctx.save();
    ctx.strokeStyle = clearsBarrier ? '#2B634E' : '#C45B3B';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(cx0, burnY);
    ctx.lineTo(cx0 + cw, burnY);
    ctx.stroke();
    ctx.restore();

    ctx.font = '600 10.5px ui-monospace, Menlo, monospace';
    ctx.fillStyle = clearsBarrier ? '#2B634E' : '#C45B3B';
    ctx.textAlign = 'right';
    ctx.fillText(`Burner ${state.burnerTempC}°C`, cx0 + cw, burnY - 6);

    ctx.fillStyle = '#5B646E';
    ctx.textAlign = 'center';
    ctx.fillText(`Ea ${Math.round(activeEaC)}°C`, cx0 + cw * 0.5, activePeakY - 8);

    // Bond energy breakdown ledger below chart
    const ly = cy0 + ch + 22;
    ctx.textAlign = 'left';
    ctx.font = '600 11.5px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#8A4F2B';
    ctx.fillText(`Bonds broken: +${rx.brokenKj} kJ`, gx + 16, ly);
    ctx.fillStyle = '#23557A';
    ctx.fillText(`Bonds formed: −${rx.formedKj} kJ`, gx + 16, ly + 22);
    ctx.fillStyle = rx.deltaHKj < 0 ? '#2B634E' : '#C45B3B';
    ctx.font = '700 12.5px ui-monospace, Menlo, monospace';
    ctx.fillText(
      `Net ΔH: ${rx.deltaHKj} kJ/mol (${rx.deltaHKj < 0 ? 'Exothermic' : 'Endothermic'})`,
      gx + 16,
      ly + 48
    );

    // Glass Calorimeter Thermometer on far right
    const tx = 904;
    const topY = 58;
    const botY = 330;
    ctx.fillStyle = '#FAF8F2';
    ctx.strokeStyle = '#2C343C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx - 9, topY, 18, botY - topY, 9);
    ctx.fill();
    ctx.stroke();

    // Mercury bulb
    const mercRatio = Math.min(
      1,
      0.22 + (state.burnerTempC / 900) * 0.45 + (state.reactionFired ? state.reactionProgress * 0.3 : 0)
    );
    const mercTop = botY - 10 - mercRatio * (botY - topY - 22);
    ctx.fillStyle = state.reactionFired ? '#C45B3B' : '#B57E22';
    ctx.beginPath();
    ctx.roundRect(tx - 5, mercTop, 10, botY - mercTop, 4);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(tx, botY + 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E242B';
    ctx.font = '600 10.5px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.reactionFired ? 'WARM' : 'CALOR.', tx, 400);
  }
}

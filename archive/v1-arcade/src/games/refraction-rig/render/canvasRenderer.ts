import {
  BOARD_H,
  BOARD_W,
  degToRad,
  dist,
  getPieceSegment,
  getPrismVertices,
  getShutterSegment,
  normalizeAngleDeg,
  pointToSegmentDist,
  unitFromDeg,
} from '../engine/math';
import {
  BeamColor,
  BounceAnnotation,
  GateWall,
  LevelDef,
  MovingShutter,
  OpticalPiece,
  PortalPair,
  RaycastResult,
  RelaySwitch,
  ShatterCrystal,
  StarShard,
  TargetSensor,
  Vec2,
  WallObstacle,
} from '../engine/types';

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  isShard?: boolean;
  rot?: number;
  vrot?: number;
}

export interface FlashRing {
  x: number;
  y: number;
  age: number;
  duration: number;
  color: string;
  maxRadius: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

export interface RenderOptions {
  showAngles: boolean;
  showHint: boolean;
  hasInteracted: boolean;
  selectedId: string | null;
  draggingId: string | null;
  dragMode: 'move' | 'rotate' | 'emitter' | 'target' | 'crystal' | 'portalA' | 'portalB' | null;
  hoverId: string | null;
  snapDeg: number;
  fineMode: boolean;
  targetCharges: Record<string, number>;
  switchHolds: Record<string, number>;
  gateOpen: Record<string, number>;
  crystalCharges: Record<string, number>;
  brokenCrystals: Set<string>;
  extraTargets: TargetSensor[];
  extraWalls: WallObstacle[];
  extraPortals: PortalPair[];
  extraCrystals: ShatterCrystal[];
  emitterAngleDeg: number;
  simSec: number;
  wallSec: number;
  dt: number;
}

const BEAM_PALETTE: Record<BeamColor, { wash: string; glow: string; mid: string; core: string }> = {
  white: {
    wash: 'rgba(226, 232, 240, 0.085)',
    glow: 'rgba(226, 232, 240, 0.28)',
    mid: 'rgba(226, 232, 240, 0.85)',
    core: '#ffffff',
  },
  cyan: {
    wash: 'rgba(56, 189, 248, 0.1)',
    glow: 'rgba(56, 189, 248, 0.34)',
    mid: 'rgba(56, 189, 248, 0.9)',
    core: '#f0f9ff',
  },
  emerald: {
    wash: 'rgba(52, 211, 153, 0.1)',
    glow: 'rgba(52, 211, 153, 0.34)',
    mid: 'rgba(52, 211, 153, 0.9)',
    core: '#ecfdf5',
  },
  amber: {
    wash: 'rgba(251, 191, 36, 0.1)',
    glow: 'rgba(251, 191, 36, 0.34)',
    mid: 'rgba(251, 191, 36, 0.92)',
    core: '#fffbeb',
  },
};

const TARGET_COLORS: Record<BeamColor | 'any', string> = {
  any: '#38bdf8',
  white: '#e2e8f0',
  cyan: '#38bdf8',
  emerald: '#34d399',
  amber: '#fbbf24',
};

export class RigCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sparks: Spark[] = [];
  private flashes: FlashRing[] = [];
  private dust: DustMote[] = [];
  private sparkTimer = 0;
  private shakeMag = 0;
  private transitionTime = 0;
  private readonly transitionDuration = 0.36;

  private viewScale = 1;
  private offsetX = 0;
  private offsetY = 0;
  private cssW = 960;
  private cssH = 560;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D Canvas context unavailable');
    this.ctx = ctx;

    // Seed suspended laboratory dust motes (Tyndall effect in laser beams)
    for (let i = 0; i < 92; i++) {
      this.dust.push({
        x: Math.random() * BOARD_W,
        y: Math.random() * BOARD_H,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 6,
        r: 0.9 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public clientToBoard(clientX: number, clientY: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    return {
      x: (lx - this.offsetX) / this.viewScale,
      y: (ly - this.offsetY) / this.viewScale,
    };
  }

  public triggerChamberTransition(): void {
    this.transitionTime = this.transitionDuration;
    this.sparks.length = 0;
    this.flashes.length = 0;
  }

  public addShake(amount: number): void {
    this.shakeMag = Math.min(10, Math.max(this.shakeMag, amount));
  }

  public triggerSolveBurst(targets: TargetSensor[]): void {
    this.addShake(5);
    for (const t of targets) {
      const col = TARGET_COLORS[t.requiredColor];
      this.flashes.push({ x: t.x, y: t.y, age: 0, duration: 0.85, color: '#34d399', maxRadius: 112 });
      this.spawnSparks(t.x, t.y, 26, col);
    }
  }

  public triggerCrystalShatter(x: number, y: number): void {
    this.addShake(6.5);
    this.flashes.push({ x, y, age: 0, duration: 0.48, color: '#7dd3fc', maxRadius: 76 });
    this.spawnSparks(x, y, 18, '#bae6fd');
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
      const spd = 65 + Math.random() * 155;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.34,
        color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
        size: 4 + Math.random() * 4.5,
        isShard: true,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
  }

  public triggerGatePulse(a: Vec2, b: Vec2, color: string): void {
    this.addShake(2.8);
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    this.flashes.push({ x: mx, y: my, age: 0, duration: 0.38, color, maxRadius: 50 });
    this.spawnSparks(mx, my, 12, color);
  }

  public triggerStarPop(x: number, y: number): void {
    this.flashes.push({ x, y, age: 0, duration: 0.48, color: '#fbbf24', maxRadius: 48 });
    this.spawnSparks(x, y, 14, '#fde68a');
  }

  public spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 95;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.35,
        color,
        size: 1.7 + Math.random() * 1.1,
      });
    }
    if (this.sparks.length > 260) {
      this.sparks.splice(0, this.sparks.length - 260);
    }
  }

  private syncViewport(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    this.cssW = w;
    this.cssH = h;

    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }

    const padX = 28;
    const padTop = 58;
    const padBot = 50;
    const availW = Math.max(200, w - padX * 2);
    const availH = Math.max(160, h - padTop - padBot);
    this.viewScale = Math.min(availW / BOARD_W, availH / BOARD_H);
    this.offsetX = (w - BOARD_W * this.viewScale) * 0.5;
    this.offsetY = padTop + (availH - BOARD_H * this.viewScale) * 0.5;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(
    level: LevelDef,
    pieces: OpticalPiece[],
    trace: RaycastResult,
    opts: RenderOptions
  ): void {
    this.syncViewport();
    const ctx = this.ctx;

    this.shakeMag = Math.max(0, this.shakeMag - opts.dt * 24);
    const sx = this.shakeMag > 0.05 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeMag > 0.05 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    // 1. Deep subterranean laboratory surround
    ctx.fillStyle = '#05090f';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Subtle full-viewport drafting grid
    const gridStep = 24 * this.viewScale;
    const majorStep = gridStep * 4;
    const startX = ((this.offsetX % gridStep) + gridStep) % gridStep;
    const startY = ((this.offsetY % gridStep) + gridStep) % gridStep;

    ctx.lineWidth = 1;
    for (let x = startX; x < this.cssW; x += gridStep) {
      const isMajor = Math.abs(((x - this.offsetX) % majorStep + majorStep) % majorStep) < 1.5;
      ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.065)' : 'rgba(148, 163, 184, 0.022)';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.cssH);
      ctx.stroke();
    }
    for (let y = startY; y < this.cssH; y += gridStep) {
      const isMajor = Math.abs(((y - this.offsetY) % majorStep + majorStep) % majorStep) < 1.5;
      ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.065)' : 'rgba(148, 163, 184, 0.022)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.cssW, y);
      ctx.stroke();
    }

    // Transform into logical 960 x 560 optical bench space (+ micro recoil shake)
    ctx.save();
    ctx.translate(this.offsetX + sx, this.offsetY + sy);
    ctx.scale(this.viewScale, this.viewScale);

    // 2. Machined dark-steel optical breadboard table (recessed floor surface + threaded M6 mounting holes + bolts)
    this.drawOpticalBenchFloor(level, opts.wallSec);

    // 3. Dynamic Volumetric Light-Wash cast onto the bench floor by live laser beams!
    this.drawVolumetricLightWash(level, trace, opts);

    // 4. Hint ghost silhouettes
    if (opts.showHint) {
      for (const p of pieces) {
        if (p.hintPose) this.drawHintGhost(p);
      }
    }

    // 5. Recessed inlaid power conduits linking Relay Switches -> Blast Gates
    for (const gate of level.gates ?? []) {
      const sw = (level.switches ?? []).find((s) => s.id === gate.switchId);
      if (sw) {
        const active = (opts.switchHolds[sw.id] ?? 0) > 0.05;
        this.drawConduit(sw, gate, active, opts.wallSec);
      }
    }

    // 6. Machined slide rails
    for (const p of pieces) {
      if (!p.rail) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(2, 6, 12, 0.75)';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.rail.a.x, p.rail.a.y + 2);
      ctx.lineTo(p.rail.b.x, p.rail.b.y + 2);
      ctx.stroke();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(p.rail.a.x, p.rail.a.y);
      ctx.lineTo(p.rail.b.x, p.rail.b.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(p.rail.a.x, p.rail.a.y);
      ctx.lineTo(p.rail.b.x, p.rail.b.y);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Reflective circle chambers
    for (const ch of level.chambers) {
      this.drawCircleChamber(ch.center, ch.radius, ch.apertures);
    }

    // 8. Opaque steel bulkheads, Blast Gates & Moving Shutters (with contact shadows)
    const allWalls = [...level.walls, ...opts.extraWalls];
    for (const wall of allWalls) {
      this.drawWall(wall.a, wall.b);
    }
    for (const gate of level.gates ?? []) {
      this.drawBlastGate(gate, opts.gateOpen[gate.id] ?? 0);
    }
    for (const shutter of level.shutters ?? []) {
      this.drawMovingShutter(shutter, opts.simSec);
    }

    // 9. Translation Portals
    const allPortals = [...(level.portals ?? []), ...opts.extraPortals];
    for (const pair of allPortals) {
      const active = trace.portalHits.some((ph) => ph.color === pair.color);
      this.drawPortalPair(pair, active, opts.selectedId === pair.id || opts.hoverId === pair.id, opts.wallSec);
    }

    // 10. Multi-pass glowing laser beams + thermal wall scorch hotspots
    this.drawBeams(trace, opts.wallSec);
    this.drawBeamImpactHotspots(level, trace, opts);

    // 11. Tyndall-Effect Atmospheric Dust Motes (flare bright inside laser beams!)
    this.stepAndDrawDust(trace, opts.dt, opts.wallSec);

    // 12. Ambient bounce, wall-ember, & charge sparks
    this.sparkTimer += opts.dt;
    if (this.sparkTimer >= 0.08) {
      this.sparkTimer = 0;
      for (const b of trace.bounces) {
        if (Math.random() < 0.55) {
          this.spawnSparks(b.point.x, b.point.y, 1, BEAM_PALETTE[b.color].mid);
        }
      }
      for (const cid of trace.hitCrystalIds) {
        const c = [...(level.crystals ?? []), ...opts.extraCrystals].find((x) => x.id === cid);
        if (c && !opts.brokenCrystals.has(c.id)) {
          this.spawnSparks(c.x, c.y, 2, '#bae6fd');
        }
      }
      const allTargets = [...level.targets, ...opts.extraTargets];
      for (const t of allTargets) {
        const ch = opts.targetCharges[t.id] ?? 0;
        if (ch > 0.08 && ch < 0.98) {
          this.spawnSparks(t.x, t.y, 1, TARGET_COLORS[t.requiredColor]);
        }
      }
    }

    // 13. Geometric angle annotations
    if (opts.showAngles) {
      for (const b of trace.bounces) {
        this.drawBounceAnnotation(b);
      }
    }

    // 14. Bonus Star Shards
    for (const star of level.stars ?? []) {
      this.drawStarShard(star, trace.hitStarIds.has(star.id), opts.wallSec);
    }

    // 15. Shatter Crystals
    const allCrystals = [...(level.crystals ?? []), ...opts.extraCrystals];
    for (const c of allCrystals) {
      if (opts.brokenCrystals.has(c.id)) continue;
      this.drawShatterCrystal(
        c,
        opts.crystalCharges[c.id] ?? 0,
        trace.hitCrystalIds.has(c.id),
        opts.selectedId === c.id || opts.hoverId === c.id,
        opts.wallSec
      );
    }

    // 16. Relay Switches
    for (const sw of level.switches ?? []) {
      const hold = opts.switchHolds[sw.id] ?? 0;
      this.drawRelaySwitch(sw, hold, trace.hitSwitchIds.has(sw.id), opts.wallSec);
    }

    // 17. Emitter nozzle
    this.drawEmitter(
      level.emitter.x,
      level.emitter.y,
      opts.emitterAngleDeg,
      level.emitter.color,
      Boolean(level.isSandbox),
      opts.hoverId === '__emitter__' || opts.draggingId === '__emitter__',
      opts.wallSec
    );

    // 18. Target Receptors
    const allTargets = [...level.targets, ...opts.extraTargets];
    for (const target of allTargets) {
      const charge = opts.targetCharges[target.id] ?? 0;
      const isHit = trace.hitTargetIds.has(target.id);
      const isSel = opts.selectedId === target.id || opts.hoverId === target.id;
      this.drawReceptor(target, charge, isHit, isSel && Boolean(level.isSandbox), opts.wallSec);
    }

    // 19. Optical pieces (with grounded turret pedestals & live beam-lock indicator LEDs)
    for (const piece of pieces) {
      const isSelected = piece.id === opts.selectedId;
      const isHovered = piece.id === opts.hoverId;
      const isRotating = piece.id === opts.draggingId && opts.dragMode === 'rotate';
      const invitePulse = level.id === 1 && !opts.hasInteracted && piece.id === 'm1';
      const isLit = trace.bounces.some((b) => dist(b.point, { x: piece.x, y: piece.y }) <= piece.length * 0.65);
      this.drawOpticalPiece(
        piece,
        isSelected,
        isHovered,
        isRotating,
        invitePulse,
        isLit,
        opts.fineMode ? 1 : opts.snapDeg,
        opts.wallSec
      );
    }

    // 20. Sparks, glass shards & expanding shockwaves
    this.stepAndDrawEffects(opts.dt);

    ctx.restore();

    // 21. Outer atmospheric darkroom vignette (frames the illuminated bench cleanly)
    const vig = ctx.createRadialGradient(
      this.cssW * 0.5,
      this.cssH * 0.5,
      Math.min(this.cssW, this.cssH) * 0.3,
      this.cssW * 0.5,
      this.cssH * 0.5,
      Math.max(this.cssW, this.cssH) * 0.78
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 4, 8, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // 22. Smooth chamber-entry aperture fade
    if (this.transitionTime > 0) {
      this.transitionTime = Math.max(0, this.transitionTime - opts.dt);
      const alpha = (this.transitionTime / this.transitionDuration) * 0.85;
      ctx.fillStyle = `rgba(4, 7, 13, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }
  }

  private drawOpticalBenchFloor(level: LevelDef, wallSec: number): void {
    const ctx = this.ctx;

    // Anodized dark slate bench plate with subtle central overhead worklamp falloff
    const benchGrad = ctx.createRadialGradient(
      BOARD_W * 0.5,
      BOARD_H * 0.48,
      40,
      BOARD_W * 0.5,
      BOARD_H * 0.5,
      BOARD_W * 0.65
    );
    benchGrad.addColorStop(0, '#0d1520');
    benchGrad.addColorStop(1, '#070c13');
    ctx.fillStyle = benchGrad;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    // Precision Thorlabs-style threaded M6 optical breadboard mounting holes (48px pitch)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.095)';
    for (let x = 48; x < BOARD_W; x += 48) {
      for (let y = 48; y < BOARD_H; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle bench calibration ticks along top & bottom edges
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 48; x < BOARD_W; x += 48) {
      const major = x % 192 === 0;
      const tick = major ? 7 : 3.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tick);
      ctx.moveTo(x, BOARD_H);
      ctx.lineTo(x, BOARD_H - tick);
      ctx.stroke();
    }

    // Recessed corner mounting bolts
    for (const [bx, by] of [
      [16, 16],
      [BOARD_W - 16, 16],
      [16, BOARD_H - 16],
      [BOARD_W - 16, BOARD_H - 16],
    ]) {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(bx - 3, by - 2);
      ctx.lineTo(bx + 3, by + 2);
      ctx.stroke();
    }

    // Subtle etched floor stencil in bottom-left corner (diegetic, zero clutter)
    ctx.save();
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.textAlign = 'left';
    const tag = level.isSandbox
      ? 'OPTICAL BENCH // FREE SANDBOX'
      : `CHAMBER ${level.title.toUpperCase()}  //  ${level.conceptNote.toUpperCase()}`;
    ctx.fillText(tag, 32, BOARD_H - 16);

    // Subtle live emitter telemetry pulse dot on bottom-right corner
    const blink = 0.4 + Math.sin(wallSec * 2.5) * 0.25;
    ctx.fillStyle = `rgba(56, 189, 248, ${blink.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(BOARD_W - 36, BOARD_H - 19, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Chamfered steel bench perimeter rim
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, BOARD_W - 1.5, BOARD_H - 1.5);
  }

  private drawVolumetricLightWash(level: LevelDef, trace: RaycastResult, opts: RenderOptions): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // Wide soft atmospheric light-spill cast onto the steel floor beneath every laser segment
    for (const seg of trace.segments) {
      const pal = BEAM_PALETTE[seg.color];
      ctx.strokeStyle = pal.wash;
      ctx.lineWidth = seg.insideGlass ? 26 : 62;
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();
    }

    // Ambient emitter floor glow
    const emPal = BEAM_PALETTE[level.emitter.color];
    const emG = ctx.createRadialGradient(level.emitter.x, level.emitter.y, 4, level.emitter.x, level.emitter.y, 75);
    emG.addColorStop(0, emPal.wash);
    emG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = emG;
    ctx.beginPath();
    ctx.arc(level.emitter.x, level.emitter.y, 75, 0, Math.PI * 2);
    ctx.fill();

    // Soft caustic floor halo at every bounce point
    for (const b of trace.bounces) {
      const pal = BEAM_PALETTE[b.color];
      const rad = b.sourceKind === 'prism' ? 78 : 54;
      const g = ctx.createRadialGradient(b.point.x, b.point.y, 2, b.point.x, b.point.y, rad);
      g.addColorStop(0, pal.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.point.x, b.point.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Charging receptors cast emerald/colored light across the table
    for (const t of [...level.targets, ...opts.extraTargets]) {
      const ch = opts.targetCharges[t.id] ?? 0;
      if (ch <= 0.04) continue;
      const g = ctx.createRadialGradient(t.x, t.y, 6, t.x, t.y, 90 * ch + 20);
      g.addColorStop(0, `rgba(52, 211, 153, ${(0.18 * ch).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 90 * ch + 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBeamImpactHotspots(level: LevelDef, trace: RaycastResult, opts: RenderOptions): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const allTargets = [...level.targets, ...opts.extraTargets];
    const allSwitches = level.switches ?? [];
    const allPortals = [...(level.portals ?? []), ...opts.extraPortals];

    for (const seg of trace.segments) {
      if (seg.insideGlass) continue;
      const end = seg.to;
      // Skip endpoints that are bounce vertices, targets, switches, or portals
      const isBounce = trace.bounces.some((b) => dist(b.point, end) < 4);
      if (isBounce) continue;
      if (allTargets.some((t) => dist({ x: t.x, y: t.y }, end) <= t.radius + 4)) continue;
      if (allSwitches.some((s) => dist({ x: s.x, y: s.y }, end) <= s.radius + 4)) continue;
      if (allPortals.some((p) => dist(p.a, end) <= p.radius + 4 || dist(p.b, end) <= p.radius + 4)) continue;

      const pal = BEAM_PALETTE[seg.color];
      const pulse = 1 + Math.sin(opts.wallSec * 24 + end.x) * 0.18;
      const r = 13 * pulse;
      const g = ctx.createRadialGradient(end.x, end.y, 0.5, end.x, end.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, pal.mid);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(end.x, end.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Occasional tiny thermal wall ember
      if (Math.random() < opts.dt * 4.5) {
        this.spawnSparks(end.x, end.y, 1, pal.mid);
      }
    }

    ctx.restore();
  }

  private stepAndDrawDust(trace: RaycastResult, dt: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();

    for (const m of this.dust) {
      m.x += (m.vx + Math.sin(wallSec * 0.6 + m.phase) * 3) * dt;
      m.y += m.vy * dt;
      if (m.x < 4) m.x = BOARD_W - 4;
      if (m.x > BOARD_W - 4) m.x = 4;
      if (m.y < 4) m.y = BOARD_H - 4;
      if (m.y > BOARD_H - 4) m.y = 4;

      // Tyndall scatter check: measure closest distance to any active laser beam
      let bestDist = 999;
      let litColor: BeamColor | null = null;
      for (const seg of trace.segments) {
        if (seg.insideGlass) continue;
        const d = pointToSegmentDist({ x: m.x, y: m.y }, seg.from, seg.to);
        if (d < bestDist) {
          bestDist = d;
          litColor = seg.color;
        }
      }

      if (bestDist < 28 && litColor) {
        const intensity = 1 - bestDist / 28;
        const pal = BEAM_PALETTE[litColor];
        ctx.globalAlpha = 0.25 + intensity * 0.72;
        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (1 + intensity * 0.8), 0, Math.PI * 2);
        ctx.fill();

        if (intensity > 0.45) {
          ctx.globalAlpha = intensity * 0.35;
          ctx.fillStyle = pal.mid;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.globalAlpha = 0.08 + Math.sin(wallSec * 1.4 + m.phase) * 0.03;
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawConduit(sw: RelaySwitch, gate: GateWall, active: boolean, wallSec: number): void {
    const ctx = this.ctx;
    const gx = (gate.a.x + gate.b.x) * 0.5;
    const gy = (gate.a.y + gate.b.y) * 0.5;
    ctx.save();
    // Recessed channel trench in the floor
    ctx.strokeStyle = 'rgba(2, 6, 12, 0.7)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    ctx.strokeStyle = active ? sw.color : 'rgba(148, 163, 184, 0.18)';
    ctx.globalAlpha = active ? 0.85 : 0.75;
    ctx.lineWidth = active ? 2.4 : 1.3;
    ctx.setLineDash([7, 8]);
    ctx.lineDashOffset = active ? -wallSec * 52 : 0;
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.restore();
  }

  private drawBlastGate(gate: GateWall, openProgress: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(gate.a.x, gate.a.y);
    ctx.lineTo(gate.b.x, gate.b.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const open = Math.max(0, Math.min(1, openProgress));
    if (open < 0.96) {
      const curB = {
        x: gate.a.x + (gate.b.x - gate.a.x) * (1 - open),
        y: gate.a.y + (gate.b.y - gate.a.y) * (1 - open),
      };
      // Contact shadow
      ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(gate.a.x + 2, gate.a.y + 4);
      ctx.lineTo(curB.x + 2, curB.y + 4);
      ctx.stroke();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(gate.a.x, gate.a.y);
      ctx.lineTo(curB.x, curB.y);
      ctx.stroke();

      ctx.strokeStyle = gate.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(gate.a.x, gate.a.y);
      ctx.lineTo(curB.x, curB.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = gate.color;
    ctx.lineWidth = 1.6;
    for (const pt of [gate.a, gate.b]) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMovingShutter(shutter: MovingShutter, simSec: number): void {
    const ctx = this.ctx;
    const seg = getShutterSegment(shutter, simSec);
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.2)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(shutter.pathA.x, shutter.pathA.y);
    ctx.lineTo(shutter.pathB.x, shutter.pathB.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Drop shadow
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(seg.a.x + 3, seg.a.y + 5);
    ctx.lineTo(seg.b.x + 3, seg.b.y + 5);
    ctx.stroke();

    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(seg.a.x, seg.a.y);
    ctx.lineTo(seg.b.x, seg.b.y);
    ctx.stroke();

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(seg.a.x, seg.a.y);
    ctx.lineTo(seg.b.x, seg.b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawRelaySwitch(sw: RelaySwitch, holdRemaining: number, isHit: boolean, wallSec: number): void {
    const ctx = this.ctx;
    const ratio = sw.holdSec > 0 ? Math.max(0, Math.min(1, holdRemaining / sw.holdSec)) : isHit ? 1 : 0;
    const active = ratio > 0.02 || isHit;

    ctx.save();
    ctx.translate(sw.x, sw.y);

    // Contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(2, 4, sw.radius + 2, 0, Math.PI * 2);
    ctx.fill();

    if (active) {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, sw.radius + 20);
      g.addColorStop(0, `${sw.color}66`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, sw.radius + 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = active ? sw.color : '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * sw.radius;
      const py = Math.sin(a) * sw.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (ratio > 0.01) {
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sw.radius - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    const pulse = active ? 1 + Math.sin(wallSec * 10) * 0.14 : 1;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = active ? '#ffffff' : sw.color;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-5.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawShatterCrystal(
    c: ShatterCrystal,
    charge: number,
    isHit: boolean,
    highlighted: boolean,
    wallSec: number
  ): void {
    const ctx = this.ctx;
    const jitter = isHit ? (Math.random() - 0.5) * 4.5 * (0.3 + charge) : 0;
    const jitterY = isHit ? (Math.random() - 0.5) * 4.5 * (0.3 + charge) : 0;

    ctx.save();
    ctx.translate(c.x + jitter, c.y + jitterY);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(2, 5, c.radius * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(wallSec * 0.25);

    if (charge > 0.05 || highlighted) {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, c.radius + 22);
      g.addColorStop(0, `rgba(125, 211, 252, ${0.26 + charge * 0.55})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius + 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * c.radius;
      const py = Math.sin(a) * c.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = isHit ? `rgba(186, 230, 253, ${0.3 + charge * 0.48})` : 'rgba(56, 189, 248, 0.16)';
    ctx.fill();
    ctx.strokeStyle = charge > 0.5 ? '#ffffff' : highlighted ? '#fde68a' : '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = charge > 0.1 ? '#ffffff' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 1.2 + charge * 1.4;
    const cracks = charge > 0.1 ? Math.min(6, Math.ceil(charge * 6)) : 3;
    for (let i = 0; i < cracks; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(
        Math.cos(a) * c.radius * (0.45 + charge * 0.5),
        Math.sin(a) * c.radius * (0.45 + charge * 0.5)
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPortalPair(pair: PortalPair, active: boolean, highlighted: boolean, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.strokeStyle = active ? pair.color : 'rgba(168, 85, 247, 0.18)';
    ctx.globalAlpha = active ? 0.62 : 0.7;
    ctx.lineWidth = active ? 2 : 1.1;
    ctx.setLineDash([4, 8]);
    ctx.lineDashOffset = -wallSec * 32;
    ctx.beginPath();
    ctx.moveTo(pair.a.x, pair.a.y);
    ctx.lineTo(pair.b.x, pair.b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    for (const [idx, pt] of [pair.a, pair.b].entries()) {
      ctx.save();
      ctx.translate(pt.x, pt.y);

      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pair.radius + 18);
      g.addColorStop(0, `${pair.color}${active ? '77' : '38'}`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, pair.radius + 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(wallSec * (idx === 0 ? 1.8 : -1.8));
      ctx.strokeStyle = highlighted ? '#fde68a' : pair.color;
      ctx.lineWidth = active ? 3.2 : 2.2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, pair.radius, a, a + 1.35);
        ctx.stroke();
      }

      ctx.rotate(-wallSec * 3.4);
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = active ? 0.92 : 0.45;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 2; i++) {
        const a = i * Math.PI;
        ctx.beginPath();
        ctx.arc(0, 0, pair.radius * 0.56, a, a + 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawStarShard(star: StarShard, lit: boolean, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(star.x, star.y);
    ctx.rotate(wallSec * (lit ? 2.4 : 0.7));

    if (lit) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, star.radius * 2.8);
      g.addColorStop(0, 'rgba(253, 224, 71, 0.8)');
      g.addColorStop(0.5, 'rgba(251, 191, 36, 0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, star.radius * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const outer = star.radius * (lit ? 1.16 : 0.96);
    const inner = outer * 0.38;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = lit ? '#fde047' : 'rgba(251, 191, 36, 0.16)';
    ctx.fill();
    ctx.strokeStyle = lit ? '#ffffff' : 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = lit ? 1.8 : 1.4;
    ctx.stroke();
    ctx.restore();
  }

  private drawHintGhost(piece: OpticalPiece): void {
    const hp = piece.hintPose;
    if (!hp) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.62)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    if (piece.kind === 'prism') {
      const ghostPiece: OpticalPiece = { ...piece, x: hp.x, y: hp.y, angleDeg: hp.angleDeg };
      const [v0, v1, v2] = getPrismVertices(ghostPiece);
      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.closePath();
      ctx.stroke();
    } else {
      const t = unitFromDeg(hp.angleDeg);
      const half = piece.length * 0.5;
      ctx.beginPath();
      ctx.moveTo(hp.x - t.x * half, hp.y - t.y * half);
      ctx.lineTo(hp.x + t.x * half, hp.y + t.y * half);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWall(a: Vec2, b: Vec2): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    // Grounded drop shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(a.x + 3, a.y + 5);
    ctx.lineTo(b.x + 3, b.y + 5);
    ctx.stroke();

    // Heavy machined steel bulkhead
    ctx.strokeStyle = '#1a2434';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Specular metallic top bevel
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawCircleChamber(center: Vec2, radius: number, apertures: Array<[number, number]>): void {
    const ctx = this.ctx;
    ctx.save();
    const [apStart, apEnd] = apertures[0] ?? [0, 0];
    const startRad = apertures.length > 0 ? degToRad(apEnd) : 0;
    const endRad = apertures.length > 0 ? degToRad(apStart + 360) : Math.PI * 2;

    // Subtle recessed floor ring shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(center.x + 2, center.y + 4, radius, startRad, endRad);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, startRad, endRad);
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, startRad, endRad);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius - 2, startRad, endRad);
    ctx.stroke();
    ctx.restore();
  }

  private drawBeams(trace: RaycastResult, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';

    for (const seg of trace.segments) {
      const pal = BEAM_PALETTE[seg.color];

      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = seg.insideGlass ? 9 : 14;
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();

      ctx.strokeStyle = pal.mid;
      ctx.lineWidth = seg.insideGlass ? 3.2 : 4.8;
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();

      ctx.strokeStyle = pal.core;
      ctx.lineWidth = seg.insideGlass ? 1.4 : 2;
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();

      if (!seg.insideGlass) {
        const spacing = 46;
        const offset = (wallSec * 155) % spacing;
        const dx = (seg.to.x - seg.from.x) / Math.max(1, seg.length);
        const dy = (seg.to.y - seg.from.y) / Math.max(1, seg.length);
        ctx.fillStyle = '#ffffff';
        for (let d = offset; d < seg.length - 6; d += spacing) {
          ctx.beginPath();
          ctx.arc(seg.from.x + dx * d, seg.from.y + dy * d, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (const b of trace.bounces) {
      const pal = BEAM_PALETTE[b.color];
      const flareR = 7.5 + Math.sin(wallSec * 18) * 1.6;
      const grad = ctx.createRadialGradient(b.point.x, b.point.y, 1, b.point.x, b.point.y, flareR * 2.2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.42, pal.mid);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.point.x, b.point.y, flareR * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBounceAnnotation(b: BounceAnnotation): void {
    const ctx = this.ctx;
    ctx.save();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(b.point.x, b.point.y);
    if (b.sourceKind === 'circle' && b.circleCenter) {
      ctx.lineTo(b.circleCenter.x, b.circleCenter.y);
    } else if (b.sourceKind === 'prism') {
      ctx.moveTo(b.point.x - b.normal.x * 36, b.point.y - b.normal.y * 36);
      ctx.lineTo(b.point.x + b.normal.x * 36, b.point.y + b.normal.y * 36);
    } else {
      ctx.lineTo(b.point.x + b.normal.x * 46, b.point.y + b.normal.y * 46);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const normAng = Math.atan2(b.normal.y, b.normal.x);
    const inAng = Math.atan2(b.incomingDir.y, b.incomingDir.x);

    if (b.sourceKind === 'prism' && b.refractedDeg !== undefined) {
      const oppNormAng = Math.atan2(-b.normal.y, -b.normal.x);
      const refAng = Math.atan2(b.reflectedDir.y, b.reflectedDir.x);
      this.drawShortestArc(b.point, 20, normAng, inAng, 'rgba(251, 191, 36, 0.75)');
      this.drawShortestArc(b.point, 20, oppNormAng, refAng, 'rgba(52, 211, 153, 0.8)');
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(253, 230, 138, 0.92)';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${b.incidenceDeg.toFixed(0)}°→${b.refractedDeg.toFixed(0)}°`,
        b.point.x + b.normal.x * 34,
        b.point.y + b.normal.y * 34 + 3
      );
    } else {
      const refAng = Math.atan2(b.reflectedDir.y, b.reflectedDir.x);
      this.drawShortestArc(b.point, 21, normAng, inAng, 'rgba(251, 191, 36, 0.7)');
      this.drawShortestArc(b.point, 25, normAng, refAng, 'rgba(125, 211, 252, 0.7)');
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${b.incidenceDeg.toFixed(0)}°`,
        b.point.x + b.normal.x * 36,
        b.point.y + b.normal.y * 36 + 3
      );
    }
    ctx.restore();
  }

  private drawShortestArc(center: Vec2, r: number, a1: number, a2: number, color: string): void {
    let diff = a2 - a1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const ctx = this.ctx;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(center.x, center.y, r, a1, a1 + diff, diff < 0);
    ctx.stroke();
  }

  private drawEmitter(
    x: number,
    y: number,
    angleDeg: number,
    color: BeamColor,
    rotatable: boolean,
    highlighted: boolean,
    wallSec: number
  ): void {
    const ctx = this.ctx;
    const pal = BEAM_PALETTE[color];
    const pulse = 0.78 + Math.sin(wallSec * 5.5) * 0.22;

    ctx.save();
    ctx.translate(x, y);

    // Grounded mounting pedestal shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(2, 5, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(degToRad(angleDeg));

    ctx.fillStyle = '#162030';
    ctx.strokeStyle = highlighted ? '#fde68a' : '#64748b';
    ctx.lineWidth = highlighted ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.roundRect(-25, -15, 36, 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    for (const rx of [-17, -11, -5]) {
      ctx.beginPath();
      ctx.moveTo(rx, -11);
      ctx.lineTo(rx, 11);
      ctx.stroke();
    }

    // Glowing coolant core strip
    ctx.fillStyle = pal.mid;
    ctx.globalAlpha = 0.55 + pulse * 0.35;
    ctx.fillRect(-19, -2.5, 16, 5);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(9, -8, 10, 16, 2);
    ctx.fill();
    ctx.stroke();

    const g = ctx.createRadialGradient(17, 0, 1, 17, 0, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, pal.mid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(17, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    if (rotatable) {
      ctx.globalAlpha = 1;
      this.drawHandle(23, 0, highlighted, false);
    }

    ctx.restore();
  }

  private drawReceptor(
    target: TargetSensor,
    charge: number,
    isHit: boolean,
    highlighted: boolean,
    wallSec: number
  ): void {
    const ctx = this.ctx;
    const ringCol = charge >= 0.99 ? '#34d399' : TARGET_COLORS[target.requiredColor];
    const r = target.radius;

    ctx.save();
    ctx.translate(target.x, target.y);

    // Grounded chassis shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.arc(2, 5, r + 4, 0, Math.PI * 2);
    ctx.fill();

    if (charge > 0.04) {
      const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r + 24 * charge);
      g.addColorStop(0, charge >= 0.99 ? 'rgba(52, 211, 153, 0.5)' : 'rgba(56, 189, 248, 0.38)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r + 24 * charge, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer machined flange
    ctx.fillStyle = '#0c1320';
    ctx.strokeStyle = highlighted ? '#fde68a' : isHit || charge >= 0.99 ? ringCol : '#475569';
    ctx.lineWidth = highlighted ? 3 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (target.requiredColor !== 'any') {
      ctx.strokeStyle = TARGET_COLORS[target.requiredColor];
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (charge > 0.01) {
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
      ctx.stroke();
    }

    const spin = wallSec * (0.7 + charge * 7.5);
    ctx.rotate(spin);
    ctx.strokeStyle = charge >= 0.99 ? '#a7f3d0' : ringCol;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, a, a + 0.85);
      ctx.stroke();
    }

    ctx.fillStyle = charge >= 0.99 ? '#6ee7b7' : isHit ? '#ffffff' : '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5 + charge * 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawOpticalPiece(
    piece: OpticalPiece,
    isSelected: boolean,
    isHovered: boolean,
    isRotating: boolean,
    invitePulse: boolean,
    isLit: boolean,
    snapDeg: number,
    wallSec: number
  ): void {
    const ctx = this.ctx;
    const seg = getPieceSegment(piece);

    ctx.save();

    // Grounded circular turret pedestal beneath rotatable/movable optical mounts
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.arc(piece.x + 2, piece.y + 4, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = isSelected || isHovered ? 'rgba(251, 191, 36, 0.5)' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(piece.x, piece.y, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isRotating && piece.canRotate) {
      const r = piece.length * 0.56 + 20;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(piece.x, piece.y, r, 0, Math.PI * 2);
      ctx.stroke();

      const step = snapDeg >= 5 ? 15 : 5;
      for (let d = 0; d < 360; d += step) {
        const rad = degToRad(d);
        const major = d % 45 === 0;
        const inner = r - (major ? 8 : 4);
        ctx.strokeStyle = major ? 'rgba(251, 191, 36, 0.65)' : 'rgba(148, 163, 184, 0.22)';
        ctx.beginPath();
        ctx.moveTo(piece.x + Math.cos(rad) * inner, piece.y + Math.sin(rad) * inner);
        ctx.lineTo(piece.x + Math.cos(rad) * r, piece.y + Math.sin(rad) * r);
        ctx.stroke();
      }

      const dispAngle = Math.round(normalizeAngleDeg(piece.angleDeg) % (piece.kind === 'prism' ? 360 : 180));
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = snapDeg === 1 ? '#7dd3fc' : '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText(`${dispAngle}°${snapDeg === 1 ? ' FINE' : ''}`, piece.x, piece.y - r - 8);
    }

    if (invitePulse) {
      const phase = (wallSec * 0.95) % 1;
      ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - phase) * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(seg.b.x, seg.b.y, 9 + phase * 20, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (piece.kind === 'prism') {
      const [v0, v1, v2] = getPrismVertices(piece);

      // Soft glass base shadow
      ctx.beginPath();
      ctx.moveTo(v0.x + 3, v0.y + 5);
      ctx.lineTo(v1.x + 3, v1.y + 5);
      ctx.lineTo(v2.x + 3, v2.y + 5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(v0.x, v0.y, (v1.x + v2.x) * 0.5, (v1.y + v2.y) * 0.5);
      grad.addColorStop(0, isLit ? 'rgba(224, 242, 254, 0.28)' : 'rgba(186, 230, 253, 0.18)');
      grad.addColorStop(0.5, isLit ? 'rgba(52, 211, 153, 0.14)' : 'rgba(148, 163, 184, 0.08)');
      grad.addColorStop(1, isLit ? 'rgba(251, 191, 36, 0.22)' : 'rgba(56, 189, 248, 0.14)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = isSelected || isHovered ? '#fde68a' : isLit ? '#f8fafc' : '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(piece.x + (v0.x - piece.x) * 0.62, piece.y + (v0.y - piece.y) * 0.62);
      ctx.lineTo(piece.x + (v1.x - piece.x) * 0.62, piece.y + (v1.y - piece.y) * 0.62);
      ctx.lineTo(piece.x + (v2.x - piece.x) * 0.62, piece.y + (v2.y - piece.y) * 0.62);
      ctx.closePath();
      ctx.strokeStyle = isLit ? 'rgba(186, 230, 253, 0.55)' : 'rgba(125, 211, 252, 0.3)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      this.drawHandle(v0.x, v0.y, isSelected || isHovered, false);
      if (piece.canMove) this.drawHandle(piece.x, piece.y, isSelected || isHovered, true);
    } else if (piece.kind === 'splitter') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(seg.b.x, seg.b.y);
      ctx.stroke();

      ctx.strokeStyle = isSelected || isHovered ? '#fde68a' : '#7dd3fc';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(seg.b.x, seg.b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      this.drawHandle(piece.x, piece.y, isSelected || isHovered, piece.canMove, isLit);
      if (piece.canRotate) {
        this.drawHandle(seg.a.x, seg.a.y, isSelected || isHovered, false);
        this.drawHandle(seg.b.x, seg.b.y, isSelected || isHovered, false);
      }
    } else {
      // Mirror drop shadow
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(seg.a.x + 2, seg.a.y + 4);
      ctx.lineTo(seg.b.x + 2, seg.b.y + 4);
      ctx.stroke();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(seg.b.x, seg.b.y);
      ctx.stroke();

      ctx.strokeStyle = isSelected || isHovered ? '#f8fafc' : '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(seg.b.x, seg.b.y);
      ctx.stroke();

      ctx.strokeStyle = isSelected ? '#fbbf24' : isLit ? '#7dd3fc' : '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(seg.b.x, seg.b.y);
      ctx.stroke();

      this.drawHandle(piece.x, piece.y, isSelected || isHovered, piece.canMove, isLit);
      if (piece.canRotate) {
        this.drawHandle(seg.a.x, seg.a.y, isSelected || isHovered, false);
        this.drawHandle(seg.b.x, seg.b.y, isSelected || isHovered, false);
      }
    }

    ctx.restore();
  }

  private drawHandle(
    x: number,
    y: number,
    highlighted: boolean,
    isCenterMove: boolean,
    isLit = false
  ): void {
    const ctx = this.ctx;
    const r = isCenterMove ? 8.5 : 7;
    if (highlighted) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isCenterMove ? '#fbbf24' : highlighted ? '#fbbf24' : '#1e293b';
    ctx.strokeStyle = highlighted ? '#fef3c7' : '#94a3b8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Live optical lock status LED on turret pivot
    if (isLit) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private stepAndDrawEffects(dt: number): void {
    const ctx = this.ctx;
    ctx.save();

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      const alpha = 1 - s.life / s.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;

      if (s.isShard) {
        s.rot = (s.rot ?? 0) + (s.vrot ?? 0) * dt;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.moveTo(0, -s.size);
        ctx.lineTo(s.size * 0.7, s.size * 0.4);
        ctx.lineTo(-s.size * 0.6, s.size * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.age += dt;
      if (f.age >= f.duration) {
        this.flashes.splice(i, 1);
        continue;
      }
      const p = f.age / f.duration;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath();
      ctx.arc(f.x, f.y, 16 + p * f.maxRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

import {
  BOARD_H,
  BOARD_W,
  degToRad,
  getPrismVertices,
  getShutterSegment,
  pointToSegmentDist,
  unitFromDeg,
} from '../engine/math';
import { BeamColor, OpticalPiece, Vec2 } from '../engine/types';
import { OpticalActionEngine } from './gameEngine';
import { ArenaPrism, MirrorPod, PhotonBolt, SentinelState, SightPreview, VaultCoreState } from './types';

interface Particle {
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

interface ShockRing {
  x: number;
  y: number;
  age: number;
  duration: number;
  color: string;
  maxRadius: number;
}

interface DashGhost {
  x: number;
  y: number;
  angle: number;
  age: number;
  duration: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

const BOLT_PALETTE: Record<BeamColor | 'crimson', { wash: string; glow: string; mid: string; core: string }> = {
  white: { wash: 'rgba(226,232,240,0.12)', glow: 'rgba(226,232,240,0.35)', mid: '#e2e8f0', core: '#ffffff' },
  cyan: { wash: 'rgba(56,189,248,0.14)', glow: 'rgba(56,189,248,0.4)', mid: '#38bdf8', core: '#f0f9ff' },
  emerald: { wash: 'rgba(52,211,153,0.14)', glow: 'rgba(52,211,153,0.4)', mid: '#34d399', core: '#ecfdf5' },
  amber: { wash: 'rgba(251,191,36,0.14)', glow: 'rgba(251,191,36,0.4)', mid: '#fbbf24', core: '#fffbeb' },
  crimson: { wash: 'rgba(248,113,113,0.14)', glow: 'rgba(248,113,113,0.45)', mid: '#fb7185', core: '#fff1f2' },
};

const CORE_COLORS: Record<BeamColor | 'any', string> = {
  any: '#38bdf8',
  white: '#e2e8f0',
  cyan: '#38bdf8',
  emerald: '#34d399',
  amber: '#fbbf24',
};

export class OpticalGameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private rings: ShockRing[] = [];
  private ghosts: DashGhost[] = [];
  private dust: DustMote[] = [];

  private shakeMag = 0;
  private camOffX = 0;
  private camOffY = 0;
  private transitionTime = 0;
  private readonly transitionDuration = 0.35;
  private thrusterTimer = 0;
  private ghostTimer = 0;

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

    for (let i = 0; i < 84; i++) {
      this.dust.push({
        x: Math.random() * BOARD_W,
        y: Math.random() * BOARD_H,
        vx: (Math.random() - 0.5) * 10,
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
      x: (lx - (this.offsetX + this.camOffX)) / this.viewScale,
      y: (ly - (this.offsetY + this.camOffY)) / this.viewScale,
    };
  }

  public addShake(amount: number): void {
    this.shakeMag = Math.min(12, Math.max(this.shakeMag, amount));
  }

  public triggerTransition(): void {
    this.transitionTime = this.transitionDuration;
    this.particles.length = 0;
    this.rings.length = 0;
    this.ghosts.length = 0;
  }

  public spawnBurst(x: number, y: number, count: number, color: string, speed = 150, shards = false): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.3 + Math.random() * 0.9);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.35,
        color,
        size: shards ? 3.5 + Math.random() * 4.5 : 1.7 + Math.random() * 1.6,
        isShard: shards,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
    if (this.particles.length > 320) {
      this.particles.splice(0, this.particles.length - 320);
    }
  }

  public spawnRing(x: number, y: number, color: string, maxRadius = 64, duration = 0.4): void {
    this.rings.push({ x, y, age: 0, duration, color, maxRadius });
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

    const padX = 24;
    const padTop = 54;
    const padBot = 24;
    const availW = Math.max(200, w - padX * 2);
    const availH = Math.max(160, h - padTop - padBot);
    this.viewScale = Math.min(availW / BOARD_W, availH / BOARD_H);
    this.offsetX = (w - BOARD_W * this.viewScale) * 0.5;
    this.offsetY = padTop + (availH - BOARD_H * this.viewScale) * 0.5;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public render(
    engine: OpticalActionEngine,
    sight: SightPreview,
    showAngles: boolean,
    hasMoved: boolean,
    wallSec: number,
    dt: number
  ): void {
    this.syncViewport();
    const ctx = this.ctx;
    const arena = engine.arena;
    const p = engine.player;

    // Subtle camera look-ahead toward player & aim direction
    const targetCamX = ((BOARD_W * 0.5 - p.x) * 0.035 - Math.cos(p.aimAngleRad) * 9) * this.viewScale;
    const targetCamY = ((BOARD_H * 0.5 - p.y) * 0.035 - Math.sin(p.aimAngleRad) * 9) * this.viewScale;
    const lerp = Math.min(1, dt * 6);
    this.camOffX += (targetCamX - this.camOffX) * lerp;
    this.camOffY += (targetCamY - this.camOffY) * lerp;

    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    const sx = this.shakeMag > 0.05 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeMag > 0.05 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    // Thruster exhaust sparks & dash ghosts
    const speed = Math.hypot(p.vx, p.vy);
    this.thrusterTimer += dt;
    if (engine.respawnTimer <= 0 && speed > 55 && this.thrusterTimer >= 0.03) {
      this.thrusterTimer = 0;
      const moveAng = Math.atan2(p.vy, p.vx) + Math.PI;
      this.particles.push({
        x: p.x + Math.cos(moveAng) * 12 + (Math.random() - 0.5) * 4,
        y: p.y + Math.sin(moveAng) * 12 + (Math.random() - 0.5) * 4,
        vx: Math.cos(moveAng) * (40 + Math.random() * 50),
        vy: Math.sin(moveAng) * (40 + Math.random() * 50),
        life: 0,
        maxLife: 0.22 + Math.random() * 0.14,
        color: p.dashTimer > 0 ? '#fde047' : '#38bdf8',
        size: p.dashTimer > 0 ? 2.6 : 1.7,
      });
    }
    this.ghostTimer += dt;
    if (p.dashTimer > 0 && this.ghostTimer >= 0.025) {
      this.ghostTimer = 0;
      this.ghosts.push({ x: p.x, y: p.y, angle: p.aimAngleRad, age: 0, duration: 0.22 });
    }

    // 1. Deep void surround
    ctx.fillStyle = '#04070d';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Transform into logical arena coordinates
    ctx.save();
    ctx.translate(this.offsetX + this.camOffX + sx, this.offsetY + this.camOffY + sy);
    ctx.scale(this.viewScale, this.viewScale);

    // 2. Arena Chamber Floor
    this.drawChamberFloor(engine, hasMoved, wallSec);

    // 3. Dynamic volumetric lighting cast by player drone, flying bolts, exit portal, and prisms
    this.drawDynamicLighting(engine, wallSec);

    // 4. Recessed floor conduits (Switch -> Gate)
    for (const g of arena.gates) {
      const sw = arena.switches.find((s) => s.id === g.switchId);
      if (sw) {
        const active = (engine.switchHolds[sw.id] ?? 0) > 0.05;
        this.drawConduit(sw.x, sw.y, (g.a.x + g.b.x) * 0.5, (g.a.y + g.b.y) * 0.5, sw.color, active, wallSec);
      }
    }

    // 5. Exit Warp Portal (physical walkable goal!)
    if (!arena.isEndless) {
      this.drawExitPortal(arena.exitPortal, engine.exitUnlocked, wallSec);
    }

    // 6. Translation Portals
    for (const pair of arena.portals) {
      this.drawPortalPair(pair.a, pair.b, pair.radius, pair.color, wallSec);
    }

    // 7. Reflective circle chambers
    for (const ch of arena.chambers) {
      this.drawCircleChamber(ch.center, ch.radius, ch.apertures);
    }

    // 8. Arena Walls, Mirrored Walls, Blast Gates & Oscillating Shutters
    this.drawArenaPerimeter();
    for (const w of arena.walls) this.drawWall(w.a, w.b);
    for (const m of arena.mirrors) this.drawMirrorWall(m.a, m.b, m.kind);
    for (const g of arena.gates) this.drawBlastGate(g.a, g.b, g.color, engine.gateOpen[g.id] ?? 0);
    for (const sh of arena.shutters) {
      const seg = getShutterSegment(sh, engine.simSec);
      this.drawShutter(sh.pathA, sh.pathB, seg.a, seg.b);
    }

    // 9. Real Snell's Law Glass Prisms
    for (const pr of engine.prisms) {
      this.drawPrism(pr);
    }

    // 10. Deployed Tactical Mirror Pods
    for (const pod of engine.pods) {
      this.drawMirrorPod(pod, wallSec);
    }

    // 11. Relay Switches & Shatter Crystals
    for (const sw of arena.switches) {
      const hold = engine.switchHolds[sw.id] ?? 0;
      const ratio = sw.holdSec > 0 ? Math.min(1, hold / sw.holdSec) : 0;
      this.drawSwitch(sw.x, sw.y, sw.radius, sw.color, ratio, wallSec);
    }
    for (const c of arena.crystals) {
      if (!engine.brokenCrystals.has(c.id)) {
        this.drawCrystal(c.x, c.y, c.radius, wallSec);
      }
    }

    // 12. Vault Cores & Armored Sentinels (with red telegraph laser sightlines!)
    for (const core of engine.cores) {
      if (core.alive) this.drawVaultCore(core, wallSec);
    }
    for (const sen of engine.sentinels) {
      if (sen.alive) this.drawSentinel(sen, engine.player, wallSec);
    }

    // 13. Live Geometric Targeting Sightline & reflection angle arc
    if (engine.respawnTimer <= 0) {
      this.drawSightPreview(sight, showAngles);
    }

    // 14. Dash Afterimage Ghosts & Playable Optic Drone
    this.stepAndDrawGhosts(dt);
    if (engine.respawnTimer <= 0) {
      this.drawPlayerDrone(engine, wallSec);
    }

    // 15. High-velocity Photon Bolts with glowing light trails
    for (const b of engine.bolts) {
      this.drawBolt(b);
    }

    // 16. Tyndall Dust Motes (flare bright as bolts & drone pass!)
    this.stepAndDrawDust(engine, dt, wallSec);

    // 17. Explosions, Shards, Shockwaves & Combat Callouts
    this.stepAndDrawParticles(dt);
    this.drawCallouts(engine);

    ctx.restore();

    // 18. Darkroom atmospheric vignette
    const vig = ctx.createRadialGradient(
      this.cssW * 0.5,
      this.cssH * 0.5,
      Math.min(this.cssW, this.cssH) * 0.34,
      this.cssW * 0.5,
      this.cssH * 0.5,
      Math.max(this.cssW, this.cssH) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,4,9,0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // 19. Chamber warp fade
    if (this.transitionTime > 0) {
      this.transitionTime = Math.max(0, this.transitionTime - dt);
      const a = (this.transitionTime / this.transitionDuration) * 0.9;
      ctx.fillStyle = `rgba(4, 8, 15, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }
  }

  private drawChamberFloor(engine: OpticalActionEngine, hasMoved: boolean, wallSec: number): void {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(BOARD_W * 0.5, BOARD_H * 0.5, 40, BOARD_W * 0.5, BOARD_H * 0.5, BOARD_W * 0.68);
    g.addColorStop(0, '#0c1420');
    g.addColorStop(1, '#060a11');
    ctx.fillStyle = g;
    ctx.fillRect(18, 18, BOARD_W - 36, BOARD_H - 36);

    // Subtle tile lines + precision breadboard holes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.038)';
    ctx.lineWidth = 1;
    for (let x = 66; x < BOARD_W - 18; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x, BOARD_H - 18);
      ctx.stroke();
    }
    for (let y = 66; y < BOARD_H - 18; y += 48) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(BOARD_W - 18, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
    for (let x = 66; x < BOARD_W - 18; x += 48) {
      for (let y = 66; y < BOARD_H - 18; y += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Diegetic etched chamber title in floor
    ctx.save();
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.textAlign = 'left';
    ctx.fillText(
      `SECTOR ${engine.arena.title.toUpperCase()}  //  ${engine.arena.subtitle.toUpperCase()}`,
      34,
      BOARD_H - 28
    );

    // Subtle diegetic control decal on Chamber 1 floor (fades cleanly once player moves!)
    if (engine.arena.id === 1 && !hasMoved) {
      const pulse = 0.26 + Math.sin(wallSec * 3) * 0.08;
      ctx.fillStyle = `rgba(125, 211, 252, ${pulse.toFixed(2)})`;
      ctx.textAlign = 'center';
      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('WASD FLY  ·  CLICK FIRE  ·  R-CLICK MIRROR  ·  SPACE DASH', 210, 425);
    }
    ctx.restore();
  }

  private drawDynamicLighting(engine: OpticalActionEngine, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Drone headlights / engine glow on floor
    if (engine.respawnTimer <= 0) {
      const p = engine.player;
      const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 88);
      g.addColorStop(0, p.dashTimer > 0 ? 'rgba(253,224,71,0.22)' : 'rgba(56,189,248,0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 88, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flying photon bolts illuminate the chamber floor as they streak!
    for (const b of engine.bolts) {
      const pal = BOLT_PALETTE[b.color];
      const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 58);
      g.addColorStop(0, pal.wash);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 58, 0, Math.PI * 2);
      ctx.fill();
    }

    // Exit portal glow when unlocked
    if (engine.exitUnlocked && !engine.arena.isEndless) {
      const ex = engine.arena.exitPortal;
      const rad = 82 + Math.sin(wallSec * 4) * 10;
      const g = ctx.createRadialGradient(ex.x, ex.y, 8, ex.x, ex.y, rad);
      g.addColorStop(0, 'rgba(52, 211, 153, 0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawArenaPerimeter(): void {
    const ctx = this.ctx;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, BOARD_W - 36, BOARD_H - 36);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, BOARD_W - 36, BOARD_H - 36);
  }

  private drawWall(a: Vec2, b: Vec2): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(a.x + 3, a.y + 5);
    ctx.lineTo(b.x + 3, b.y + 5);
    ctx.stroke();

    ctx.strokeStyle = '#1a2536';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawMirrorWall(a: Vec2, b: Vec2, kind: 'mirror' | 'splitter'): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    if (kind === 'splitter') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMirrorPod(pod: MirrorPod, wallSec: number): void {
    const ctx = this.ctx;
    const t = unitFromDeg(pod.angleDeg);
    const half = pod.length * 0.5;
    const ax = pod.x - t.x * half;
    const ay = pod.y - t.y * half;
    const bx = pod.x + t.x * half;
    const by = pod.y + t.y * half;

    ctx.save();
    // Glowing tactical energy projection halo
    ctx.lineCap = 'round';
    ctx.strokeStyle = pod.hitFlash > 0.1 ? 'rgba(253,224,71,0.55)' : 'rgba(251,191,36,0.24)';
    ctx.lineWidth = 12 + pod.hitFlash * 5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.strokeStyle = pod.hitFlash > 0.1 ? '#ffffff' : '#fde68a';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Central hovering emitter drone pod
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pod.x, pod.y, 7.5 + Math.sin(wallSec * 6) * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // End emitter caps
    ctx.fillStyle = '#fbbf24';
    for (const [ex, ey] of [[ax, ay], [bx, by]]) {
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPrism(pr: ArenaPrism): void {
    const ctx = this.ctx;
    const piece: OpticalPiece = {
      id: pr.id,
      label: pr.id,
      kind: 'prism',
      x: pr.x,
      y: pr.y,
      length: pr.length,
      angleDeg: pr.angleDeg,
      canMove: false,
      canRotate: false,
    };
    const [v0, v1, v2] = getPrismVertices(piece);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(v0.x, v0.y);
    ctx.lineTo(v1.x, v1.y);
    ctx.lineTo(v2.x, v2.y);
    ctx.closePath();

    const grad = ctx.createLinearGradient(v0.x, v0.y, (v1.x + v2.x) * 0.5, (v1.y + v2.y) * 0.5);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.14)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0.22)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pr.x + (v0.x - pr.x) * 0.56, pr.y + (v0.y - pr.y) * 0.56);
    ctx.lineTo(pr.x + (v1.x - pr.x) * 0.56, pr.y + (v1.y - pr.y) * 0.56);
    ctx.lineTo(pr.x + (v2.x - pr.x) * 0.56, pr.y + (v2.y - pr.y) * 0.56);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  private drawConduit(x1: number, y1: number, x2: number, y2: number, color: string, active: boolean, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(2, 6, 12, 0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = active ? color : 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = active ? 2.4 : 1.3;
    ctx.setLineDash([7, 8]);
    ctx.lineDashOffset = active ? -wallSec * 52 : 0;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  private drawBlastGate(a: Vec2, b: Vec2, color: string, openProgress: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const open = Math.max(0, Math.min(1, openProgress));
    if (open < 0.94) {
      const curB = { x: a.x + (b.x - a.x) * (1 - open), y: a.y + (b.y - a.y) * (1 - open) };
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(curB.x, curB.y);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(curB.x, curB.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private drawShutter(pathA: Vec2, pathB: Vec2, a: Vec2, b: Vec2): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.18)';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(pathA.x, pathA.y);
    ctx.lineTo(pathB.x, pathB.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawSwitch(x: number, y: number, r: number, color: string, ratio: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = ratio > 0.02 ? color : '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (ratio > 0.01) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    const s = ratio > 0.02 ? 1 + Math.sin(wallSec * 10) * 0.14 : 1;
    ctx.scale(s, s);
    ctx.fillStyle = ratio > 0.02 ? '#ffffff' : color;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-5.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCrystal(x: number, y: number, r: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wallSec * 0.35);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPortalPair(a: Vec2, b: Vec2, r: number, color: string, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = `${color}38`;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 8]);
    ctx.lineDashOffset = -wallSec * 30;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const [idx, pt] of [a, b].entries()) {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 16);
      g.addColorStop(0, `${color}55`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r + 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(wallSec * (idx === 0 ? 2 : -2));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, ang, ang + 1.35);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawCircleChamber(center: Vec2, radius: number, apertures: Array<[number, number]>): void {
    const ctx = this.ctx;
    ctx.save();
    // Draw solid reflective arcs outside every aperture
    const step = 3;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#cbd5e1';
    for (let deg = 0; deg < 360; deg += step) {
      let inAp = false;
      for (const [s, e] of apertures) {
        const ns = ((s % 360) + 360) % 360;
        const ne = ((e % 360) + 360) % 360;
        if (ns <= ne ? deg >= ns && deg <= ne : deg >= ns || deg <= ne) {
          inAp = true;
          break;
        }
      }
      if (inAp) continue;
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius, degToRad(deg), degToRad(deg + step + 0.5));
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawExitPortal(pos: Vec2, unlocked: boolean, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Outer recessed frame
    ctx.fillStyle = '#09101a';
    ctx.strokeStyle = unlocked ? '#34d399' : '#334155';
    ctx.lineWidth = unlocked ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (unlocked) {
      ctx.rotate(wallSec * 2.6);
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(0, 0, 20, a, a + 0.9);
        ctx.stroke();
      }
      ctx.rotate(-wallSec * 5.2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, 11, a, a + 1.1);
        ctx.stroke();
      }
    } else {
      // Locked crossbars
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.lineTo(14, 14);
      ctx.moveTo(14, -14);
      ctx.lineTo(-14, 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawVaultCore(core: VaultCoreState, wallSec: number): void {
    const ctx = this.ctx;
    const col = CORE_COLORS[core.requiredColor];
    ctx.save();
    ctx.translate(core.x, core.y);

    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, core.radius + 18);
    g.addColorStop(0, `${col}55`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, core.radius + 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = core.hitFlash > 0.1 ? '#ffffff' : '#0f172a';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, core.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(wallSec * 2.2);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, core.radius * 0.56, a, a + 1.1);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSentinel(sen: SentinelState, player: { x: number; y: number }, wallSec: number): void {
    const ctx = this.ctx;
    const facingRad = degToRad(sen.angleDeg);

    // Red lock-on targeting laser when telegraphing a shot!
    if (sen.telegraph > 0.04) {
      ctx.save();
      ctx.strokeStyle = `rgba(251, 113, 133, ${(0.22 + sen.telegraph * 0.72).toFixed(2)})`;
      ctx.lineWidth = 1 + sen.telegraph * 2.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(sen.x + Math.cos(facingRad) * sen.radius, sen.y + Math.sin(facingRad) * sen.radius);
      ctx.lineTo(player.x, player.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sen.x, sen.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(2, 5, sen.radius + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(facingRad);

    // Exposed vulnerable REAR glowing power core (clearly invites flanking bank shots!)
    const rearPulse = 0.75 + Math.sin(wallSec * 8) * 0.25;
    const rg = ctx.createRadialGradient(-sen.radius * 0.65, 0, 1, -sen.radius * 0.65, 0, 15);
    rg.addColorStop(0, `rgba(253, 224, 71, ${rearPulse})`);
    rg.addColorStop(0.5, 'rgba(251, 113, 133, 0.55)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(-sen.radius * 0.65, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    // Armored turret hull
    ctx.fillStyle = sen.hitFlash > 0.1 ? '#ffffff' : '#182234';
    ctx.strokeStyle = sen.kind === 'boss' ? '#fb7185' : '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, sen.radius * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vulnerable rear core crystal
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-sen.radius * 0.62, 0, sen.kind === 'boss' ? 7 : 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Forward cannon muzzle
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.6;
    ctx.fillRect(4, -4, sen.radius * 0.75, 8);
    ctx.strokeRect(4, -4, sen.radius * 0.75, 8);

    // Thick metallic FRONT DEFLECTION SHIELD ARC (±80° = 160° arc)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, sen.radius + 4, -degToRad(78), degToRad(78));
    ctx.stroke();

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, 0, sen.radius + 4, -degToRad(78), degToRad(78));
    ctx.stroke();

    // Boss HP pips
    if (sen.maxHp > 1) {
      ctx.rotate(-facingRad);
      for (let i = 0; i < sen.maxHp; i++) {
        const px = -((sen.maxHp - 1) * 9) * 0.5 + i * 9;
        ctx.fillStyle = i < sen.hp ? '#fb7185' : '#1e293b';
        ctx.beginPath();
        ctx.arc(px, -sen.radius - 14, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawSightPreview(sight: SightPreview, showAngles: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    for (let i = 0; i < sight.segments.length; i++) {
      const seg = sight.segments[i];
      ctx.strokeStyle = i === 0 ? 'rgba(125, 211, 252, 0.28)' : 'rgba(253, 224, 71, 0.42)';
      ctx.lineWidth = i === 0 ? 1.4 : 1.6;
      ctx.setLineDash(i === 0 ? [5, 7] : [4, 5]);
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    if (showAngles && sight.bouncePoint && sight.bounceNormal && sight.bounceAngleDeg !== undefined) {
      const bp = sight.bouncePoint;
      const n = sight.bounceNormal;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(bp.x, bp.y);
      ctx.lineTo(bp.x + n.x * 36, bp.y + n.y * 36);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(sight.bounceAngleDeg)}°`, bp.x + n.x * 46, bp.y + n.y * 46 + 3);
    }
    ctx.restore();
  }

  private drawPlayerDrone(engine: OpticalActionEngine, wallSec: number): void {
    const ctx = this.ctx;
    const p = engine.player;
    const blink = p.invulnTimer > 0 && Math.floor(wallSec * 18) % 2 === 0;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Grounded hover shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dash readiness subtle ring
    if (p.dashCooldown <= 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(p.aimAngleRad);
    ctx.globalAlpha = blink ? 0.45 : 1;

    // Sleek delta-wing optical drone chassis
    ctx.fillStyle = p.dashTimer > 0 ? '#fef08a' : '#0f172a';
    ctx.strokeStyle = p.dashTimer > 0 ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright cockpit optic core
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBolt(b: PhotonBolt): void {
    const ctx = this.ctx;
    const pal = BOLT_PALETTE[b.color];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (b.trail.length >= 2) {
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(b.trail[0].x, b.trail[0].y);
      for (let i = 1; i < b.trail.length; i++) ctx.lineTo(b.trail[i].x, b.trail[i].y);
      ctx.stroke();

      ctx.strokeStyle = pal.mid;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(b.trail[0].x, b.trail[0].y);
      for (let i = 1; i < b.trail.length; i++) ctx.lineTo(b.trail[i].x, b.trail[i].y);
      ctx.stroke();
    }

    // White-hot bolt head
    ctx.fillStyle = pal.core;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.owner === 'enemy' ? 4.5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private stepAndDrawDust(engine: OpticalActionEngine, dt: number, wallSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    for (const m of this.dust) {
      m.x += (m.vx + Math.sin(wallSec * 0.6 + m.phase) * 3) * dt;
      m.y += m.vy * dt;
      if (m.x < 22) m.x = BOARD_W - 22;
      if (m.x > BOARD_W - 22) m.x = 22;
      if (m.y < 22) m.y = BOARD_H - 22;
      if (m.y > BOARD_H - 22) m.y = 22;

      let litCol: string | null = null;
      let intensity = 0;
      for (const b of engine.bolts) {
        if (b.trail.length >= 2) {
          const d = pointToSegmentDist({ x: m.x, y: m.y }, b.trail[0], { x: b.x, y: b.y });
          if (d < 34) {
            const k = 1 - d / 34;
            if (k > intensity) {
              intensity = k;
              litCol = BOLT_PALETTE[b.color].mid;
            }
          }
        }
      }

      if (litCol && intensity > 0.05) {
        ctx.globalAlpha = 0.25 + intensity * 0.72;
        ctx.fillStyle = litCol;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (1 + intensity * 1.1), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.08 + Math.sin(wallSec * 1.3 + m.phase) * 0.03;
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private stepAndDrawGhosts(dt: number): void {
    const ctx = this.ctx;
    ctx.save();
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.age += dt;
      if (g.age >= g.duration) {
        this.ghosts.splice(i, 1);
        continue;
      }
      const alpha = (1 - g.age / g.duration) * 0.42;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-11, -11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-11, 11);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private stepAndDrawParticles(dt: number): void {
    const ctx = this.ctx;
    ctx.save();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const s = this.particles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.93;
      s.vy *= 0.93;
      ctx.globalAlpha = 1 - s.life / s.maxLife;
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

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.age / r.duration;
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 12 + p * r.maxRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCallouts(engine: OpticalActionEngine): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (const c of engine.callouts) {
      const a = 1 - Math.pow(c.life / c.maxLife, 1.8);
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();
  }
}

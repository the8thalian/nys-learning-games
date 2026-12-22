import {
  BOARD_H,
  BOARD_W,
  EPS,
  angleInApertures,
  closestPointOnSegment,
  dist,
  dot,
  getPrismEdges,
  getShutterSegment,
  intersectRayCircleAll,
  intersectRaySegment,
  normalize,
  normalizeAngleDeg,
  radToDeg,
  reflect,
  refractSnell,
  sub,
  unitFromDeg,
} from '../engine/math';
import { BeamColor, OpticalPiece, PortalPair, Vec2 } from '../engine/types';
import {
  ArenaDef,
  ArenaPrism,
  FloatingCallout,
  GameEvents,
  MirrorPod,
  PhotonBolt,
  PlayerDrone,
  SentinelState,
  SightPreview,
  VaultCoreState,
} from './types';

const PRISM_IOR: Record<BeamColor, number> = {
  white: 1.4,
  amber: 1.24,
  emerald: 1.4,
  cyan: 1.56,
};

const BORDER_SEGMENTS: Array<[Vec2, Vec2]> = [
  [{ x: 18, y: 18 }, { x: BOARD_W - 18, y: 18 }],
  [{ x: BOARD_W - 18, y: 18 }, { x: BOARD_W - 18, y: BOARD_H - 18 }],
  [{ x: BOARD_W - 18, y: BOARD_H - 18 }, { x: 18, y: BOARD_H - 18 }],
  [{ x: 18, y: BOARD_H - 18 }, { x: 18, y: 18 }],
];

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  mouseBoard: Vec2;
  firing: boolean;
  shift: boolean;
}

export class OpticalActionEngine {
  public arena!: ArenaDef;
  public player!: PlayerDrone;
  public pods: MirrorPod[] = [];
  public bolts: PhotonBolt[] = [];
  public prisms: ArenaPrism[] = [];
  public sentinels: SentinelState[] = [];
  public cores: VaultCoreState[] = [];
  public brokenCrystals = new Set<string>();
  public switchHolds: Record<string, number> = {};
  public gateOpen: Record<string, number> = {};
  public gateWasOpen: Record<string, boolean> = {};
  public callouts: FloatingCallout[] = [];

  public simSec = 0;
  public hitStopTimer = 0;
  public exitUnlocked = false;
  public score = 0;
  public combo = 0;
  public comboTimer = 0;
  public wave = 1;
  public respawnTimer = 0;

  private nextBoltId = 1;
  private nextPodId = 1;

  public loadArena(arena: ArenaDef, keepScore = false): void {
    this.arena = arena;
    this.player = {
      x: arena.playerSpawn.x,
      y: arena.playerSpawn.y,
      vx: 0,
      vy: 0,
      radius: 15,
      aimAngleRad: 0,
      hp: 3,
      maxHp: 3,
      invulnTimer: 0.5,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: { x: 1, y: 0 },
      fireCooldown: 0,
      podAngleDeg: 45,
    };

    this.pods = [];
    this.bolts = [];
    this.prisms = arena.prisms.map((p) => ({ ...p }));
    this.brokenCrystals.clear();
    this.switchHolds = {};
    this.gateOpen = {};
    this.gateWasOpen = {};
    this.callouts = [];
    this.simSec = 0;
    this.hitStopTimer = 0;
    this.exitUnlocked = false;
    this.respawnTimer = 0;
    this.wave = 1;

    if (!keepScore) {
      this.score = 0;
      this.combo = 0;
      this.comboTimer = 0;
    }

    if (arena.isEndless) {
      this.sentinels = [];
      this.cores = [];
      this.spawnEndlessWave(1);
    } else {
      this.sentinels = arena.sentinels.map((s) => ({
        ...s,
        radius: s.kind === 'boss' ? 28 : 20,
        maxHp: s.hp,
        fireTimer: s.fireRateSec * (0.65 + Math.random() * 0.35),
        telegraph: 0,
        hitFlash: 0,
        alive: true,
        hasLOS: false,
      }));
      this.cores = arena.cores.map((c) => ({
        ...c,
        maxHp: c.hp,
        hitFlash: 0,
        alive: true,
      }));
    }
  }

  private spawnEndlessWave(waveNum: number): void {
    this.wave = waveNum;
    const count = Math.min(5, 1 + waveNum);
    const spots: Vec2[] = [
      { x: 650, y: 125 },
      { x: 650, y: 435 },
      { x: 785, y: 280 },
      { x: 540, y: 130 },
      { x: 540, y: 430 },
    ];
    this.sentinels = [];
    for (let i = 0; i < count; i++) {
      const pt = spots[i % spots.length];
      const isBoss = waveNum >= 3 && i === 0;
      this.sentinels.push({
        id: `ew-${waveNum}-${i}`,
        x: pt.x + (Math.random() - 0.5) * 28,
        y: pt.y + (Math.random() - 0.5) * 24,
        radius: isBoss ? 27 : 20,
        angleDeg: 180,
        kind: isBoss ? 'boss' : 'shielded',
        requiredColor: 'any',
        hp: isBoss ? 3 : 1,
        maxHp: isBoss ? 3 : 1,
        fireRateSec: Math.max(1.5, 2.7 - waveNum * 0.14),
        fireTimer: 1.2 + i * 0.45,
        turnSpeedDeg: 44 + waveNum * 4,
        telegraph: 0,
        hitFlash: 0,
        alive: true,
        hasLOS: false,
      });
    }
    if (waveNum % 2 === 0) {
      const cols: BeamColor[] = ['cyan', 'emerald', 'amber'];
      const col = cols[(waveNum / 2) % cols.length];
      this.cores = [
        {
          id: `ec-${waveNum}`,
          x: 825,
          y: waveNum % 4 === 0 ? 150 : 410,
          radius: 20,
          requiredColor: col,
          hp: 1,
          maxHp: 1,
          hitFlash: 0,
          alive: true,
        },
      ];
    } else {
      this.cores = [];
    }
    this.addCallout(BOARD_W * 0.5, 92, `WAVE ${waveNum}`, '#38bdf8');
  }

  public addCallout(x: number, y: number, text: string, color: string): void {
    this.callouts.push({ x, y, vy: -38, text, color, life: 0, maxLife: 1.05 });
  }

  public triggerDash(input: InputState): Vec2 | null {
    if (this.respawnTimer > 0 || this.player.dashCooldown > 0) return null;
    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.player.aimAngleRad);
      dy = Math.sin(this.player.aimAngleRad);
    }
    this.player.dashDir = normalize({ x: dx, y: dy });
    this.player.dashTimer = 0.15;
    this.player.dashCooldown = 0.68;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.24);
    return { x: this.player.x, y: this.player.y };
  }

  public deployMirrorPod(): Vec2 | null {
    if (this.respawnTimer > 0 || this.arena.maxPods <= 0) return null;
    const ahead = 52;
    const px = Math.max(46, Math.min(BOARD_W - 46, this.player.x + Math.cos(this.player.aimAngleRad) * ahead));
    const py = Math.max(46, Math.min(BOARD_H - 46, this.player.y + Math.sin(this.player.aimAngleRad) * ahead));
    // Default pod orientation: tilted 45° relative to aim so you can immediately bank off it!
    const angleDeg = normalizeAngleDeg(Math.round((radToDeg(this.player.aimAngleRad) + this.player.podAngleDeg) / 5) * 5);

    if (this.pods.length >= this.arena.maxPods) {
      this.pods.shift();
    }
    this.pods.push({
      id: `pod-${this.nextPodId++}`,
      x: px,
      y: py,
      length: 92,
      angleDeg,
      age: 0,
      hitFlash: 0,
    });
    return { x: px, y: py };
  }

  public rotateNearestPod(deltaDeg: number): boolean {
    if (this.pods.length === 0) {
      this.player.podAngleDeg = normalizeAngleDeg(this.player.podAngleDeg + deltaDeg);
      return false;
    }
    // Rotate pod closest to player (or most recently dropped)
    let best = this.pods[this.pods.length - 1];
    let bestD = Infinity;
    for (const p of this.pods) {
      const d = dist({ x: this.player.x, y: this.player.y }, { x: p.x, y: p.y });
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    best.angleDeg = normalizeAngleDeg(best.angleDeg + deltaDeg);
    return true;
  }

  public recallPods(): void {
    this.pods = [];
  }

  public firePlayerBolt(): boolean {
    if (this.respawnTimer > 0 || this.player.fireCooldown > 0) return false;
    this.player.fireCooldown = 0.26;
    const dir = { x: Math.cos(this.player.aimAngleRad), y: Math.sin(this.player.aimAngleRad) };
    const startX = this.player.x + dir.x * (this.player.radius + 6);
    const startY = this.player.y + dir.y * (this.player.radius + 6);
    const speed = 840;
    const color: BeamColor = this.prisms.length > 0 ? 'white' : 'cyan';

    this.bolts.push({
      id: this.nextBoltId++,
      owner: 'player',
      x: startX,
      y: startY,
      vx: dir.x * speed,
      vy: dir.y * speed,
      color,
      bounces: 0,
      maxBounces: 6,
      life: 2.8,
      trail: [{ x: startX, y: startY }],
      portalCooldown: 0,
    });
    return true;
  }

  private getSolidSegments(): Array<{ a: Vec2; b: Vec2; kind: 'wall' | 'mirror' | 'splitter' | 'gate' | 'shutter' | 'pod'; pod?: MirrorPod }> {
    const segs: Array<{ a: Vec2; b: Vec2; kind: 'wall' | 'mirror' | 'splitter' | 'gate' | 'shutter' | 'pod'; pod?: MirrorPod }> = [];

    for (const [a, b] of BORDER_SEGMENTS) {
      segs.push({ a, b, kind: 'wall' });
    }
    for (const w of this.arena.walls) {
      segs.push({ a: w.a, b: w.b, kind: 'wall' });
    }
    for (const m of this.arena.mirrors) {
      segs.push({ a: m.a, b: m.b, kind: m.kind });
    }
    for (const pod of this.pods) {
      const t = unitFromDeg(pod.angleDeg);
      const half = pod.length * 0.5;
      segs.push({
        a: { x: pod.x - t.x * half, y: pod.y - t.y * half },
        b: { x: pod.x + t.x * half, y: pod.y + t.y * half },
        kind: 'pod',
        pod,
      });
    }
    for (const g of this.arena.gates) {
      const open = Math.max(0, Math.min(1, this.gateOpen[g.id] ?? 0));
      if (open < 0.9) {
        const curB = {
          x: g.a.x + (g.b.x - g.a.x) * (1 - open),
          y: g.a.y + (g.b.y - g.a.y) * (1 - open),
        };
        segs.push({ a: g.a, b: curB, kind: 'gate' });
      }
    }
    for (const sh of this.arena.shutters) {
      const seg = getShutterSegment(sh, this.simSec);
      segs.push({ a: seg.a, b: seg.b, kind: 'shutter' });
    }
    return segs;
  }

  private prismAsPiece(p: ArenaPrism): OpticalPiece {
    return {
      id: p.id,
      label: p.id,
      kind: 'prism',
      x: p.x,
      y: p.y,
      length: p.length,
      angleDeg: p.angleDeg,
      canMove: false,
      canRotate: false,
    };
  }

  private hasLineOfSight(from: Vec2, to: Vec2, solids: Array<{ a: Vec2; b: Vec2 }>): boolean {
    const d = dist(from, to);
    if (d < 4) return true;
    const dir = { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
    for (const s of solids) {
      const hit = intersectRaySegment(from, dir, s.a, s.b);
      if (hit && hit.t < d - 8) return false;
    }
    for (const c of this.arena.crystals) {
      if (this.brokenCrystals.has(c.id)) continue;
      const hits = intersectRayCircleAll(from, dir, { x: c.x, y: c.y }, c.radius);
      if (hits.length > 0 && hits[0].t < d - 8) return false;
    }
    return true;
  }

  /** Compute live 1-bounce geometric targeting sightline for tactile bank-shot aiming */
  public computeSightPreview(): SightPreview {
    const solids = this.getSolidSegments();
    const dir0 = { x: Math.cos(this.player.aimAngleRad), y: Math.sin(this.player.aimAngleRad) };
    const start0 = {
      x: this.player.x + dir0.x * (this.player.radius + 5),
      y: this.player.y + dir0.y * (this.player.radius + 5),
    };
    const color: BeamColor = this.prisms.length > 0 ? 'white' : 'cyan';

    const castOne = (origin: Vec2, dir: Vec2, maxLen: number) => {
      let bestT = maxLen;
      let bestPoint: Vec2 = { x: origin.x + dir.x * maxLen, y: origin.y + dir.y * maxLen };
      let bestRefNormal: Vec2 | null = null;

      for (const s of solids) {
        const hit = intersectRaySegment(origin, dir, s.a, s.b);
        if (hit && hit.t < bestT) {
          bestT = hit.t;
          bestPoint = hit.point;
          if (s.kind === 'mirror' || s.kind === 'splitter' || s.kind === 'pod') {
            const tDir = normalize(sub(s.b, s.a));
            let n = { x: -tDir.y, y: tDir.x };
            if (dot(dir, n) > 0) n = { x: -n.x, y: -n.y };
            bestRefNormal = n;
          } else {
            bestRefNormal = null;
          }
        }
      }

      for (const ch of this.arena.chambers) {
        const hits = intersectRayCircleAll(origin, dir, ch.center, ch.radius);
        for (const h of hits) {
          if (h.t >= bestT) break;
          const ang = radToDeg(Math.atan2(h.point.y - ch.center.y, h.point.x - ch.center.x));
          if (angleInApertures(ang, ch.apertures)) continue;
          bestT = h.t;
          bestPoint = h.point;
          let n = normalize(sub(h.point, ch.center));
          if (dot(dir, n) > 0) n = { x: -n.x, y: -n.y };
          bestRefNormal = n;
          break;
        }
      }

      return { point: bestPoint, normal: bestRefNormal };
    };

    const h1 = castOne(start0, dir0, 440);
    const segments: Array<{ from: Vec2; to: Vec2; color: BeamColor }> = [{ from: start0, to: h1.point, color }];

    if (h1.normal) {
      const refDir = reflect(dir0, h1.normal);
      const inFromHit = { x: -dir0.x, y: -dir0.y };
      const cosI = Math.max(0, Math.min(1, dot(inFromHit, h1.normal)));
      const incidenceDeg = radToDeg(Math.acos(cosI));
      const h2 = castOne(
        { x: h1.point.x + refDir.x * 2, y: h1.point.y + refDir.y * 2 },
        refDir,
        240
      );
      segments.push({ from: h1.point, to: h2.point, color });
      return {
        segments,
        bounceAngleDeg: incidenceDeg,
        bouncePoint: h1.point,
        bounceNormal: h1.normal,
        incomingDir: inFromHit,
        reflectedDir: refDir,
      };
    }

    return { segments };
  }

  public step(dt: number, input: InputState): GameEvents {
    const events: GameEvents = {};

    // Hit-stop micro freeze-frame for punchy impacts!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return events;
    }

    this.simSec += dt;

    // Respawn delay after death
    if (this.respawnTimer > 0) {
      this.respawnTimer = Math.max(0, this.respawnTimer - dt);
      if (this.respawnTimer === 0) {
        this.loadArena(this.arena, false);
      }
      return events;
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    // Slowly spin animated prisms
    for (const pr of this.prisms) {
      if (pr.spinSpeed) {
        pr.angleDeg = normalizeAngleDeg(pr.angleDeg + pr.spinSpeed * dt);
      }
    }

    // Update callouts & pod flash timers
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.y += c.vy * dt;
      c.vy *= 0.95;
      if (c.life >= c.maxLife) this.callouts.splice(i, 1);
    }
    for (const p of this.pods) {
      p.age += dt;
      p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
    }

    // Update Relay Switches & Sliding Blast Gates
    for (const sw of this.arena.switches) {
      const cur = this.switchHolds[sw.id] ?? 0;
      this.switchHolds[sw.id] = Math.max(0, cur - dt);
    }
    for (const g of this.arena.gates) {
      const powered = (this.switchHolds[g.switchId] ?? 0) > 0.02;
      const was = this.gateWasOpen[g.id] ?? false;
      if (powered !== was) {
        this.gateWasOpen[g.id] = powered;
        events.gateToggled = { opening: powered, a: g.a, b: g.b, color: g.color };
      }
      const cur = this.gateOpen[g.id] ?? 0;
      this.gateOpen[g.id] = powered
        ? Math.min(1, cur + dt * 3.2)
        : Math.max(0, cur - dt * 2.0);
    }

    // Player timers & aim
    const p = this.player;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.aimAngleRad = Math.atan2(input.mouseBoard.y - p.y, input.mouseBoard.x - p.x);

    // Player movement & dash physics
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashDir.x * 760;
      p.vy = p.dashDir.y * 760;
    } else {
      const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (mx !== 0 || my !== 0) {
        const dir = normalize({ x: mx, y: my });
        p.vx += dir.x * 1850 * dt;
        p.vy += dir.y * 1850 * dt;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 285) {
          p.vx = (p.vx / spd) * 285;
          p.vy = (p.vy / spd) * 285;
        }
      } else {
        const drag = Math.pow(0.0005, dt);
        p.vx *= drag;
        p.vy *= drag;
        if (Math.hypot(p.vx, p.vy) < 4) {
          p.vx = 0;
          p.vy = 0;
        }
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Collide player cleanly against walls, closed gates, shutters, intact crystals, and circle chambers
    const solids = this.getSolidSegments();
    this.resolvePlayerCollisions(solids);

    // Continuous firing if holding mouse button
    if (input.firing && this.firePlayerBolt()) {
      events.fired = true;
    }

    // Step Sentinels (tracking + red telegraph + firing)
    for (const sen of this.sentinels) {
      if (!sen.alive) continue;
      sen.hitFlash = Math.max(0, sen.hitFlash - dt * 5);

      const toPlayer = { x: p.x - sen.x, y: p.y - sen.y };
      const targetAngle = normalizeAngleDeg(radToDeg(Math.atan2(toPlayer.y, toPlayer.x)));
      let diff = targetAngle - sen.angleDeg;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      const maxTurn = sen.turnSpeedDeg * dt;
      if (Math.abs(diff) <= maxTurn) {
        sen.angleDeg = targetAngle;
      } else {
        sen.angleDeg = normalizeAngleDeg(sen.angleDeg + Math.sign(diff) * maxTurn);
      }

      sen.hasLOS = this.hasLineOfSight({ x: sen.x, y: sen.y }, { x: p.x, y: p.y }, solids);
      if (sen.hasLOS && Math.abs(diff) < 28) {
        sen.fireTimer -= dt;
        if (sen.fireTimer <= 0.85 && sen.fireTimer > 0) {
          sen.telegraph = 1 - sen.fireTimer / 0.85;
        } else {
          sen.telegraph = 0;
        }
        if (sen.fireTimer <= 0) {
          sen.fireTimer = sen.fireRateSec;
          sen.telegraph = 0;
          const fDir = unitFromDeg(sen.angleDeg);
          const spd = sen.kind === 'boss' ? 445 : 390;
          const shots = sen.kind === 'boss' ? [-12, 0, 12] : [0];
          for (const offsetDeg of shots) {
            const d = unitFromDeg(sen.angleDeg + offsetDeg);
            const sx = sen.x + d.x * (sen.radius + 6);
            const sy = sen.y + d.y * (sen.radius + 6);
            this.bolts.push({
              id: this.nextBoltId++,
              owner: 'enemy',
              x: sx,
              y: sy,
              vx: d.x * spd,
              vy: d.y * spd,
              color: 'crimson',
              bounces: 0,
              maxBounces: 1,
              life: 3.2,
              trail: [{ x: sx, y: sy }],
              portalCooldown: 0,
            });
          }
          // Subtle muzzle kick direction unused
          void fDir;
          events.enemyFired = true;
        }
      } else {
        sen.telegraph = Math.max(0, sen.telegraph - dt * 3);
        sen.fireTimer = Math.min(sen.fireRateSec, sen.fireTimer + dt * 0.35);
      }
    }

    for (const core of this.cores) {
      core.hitFlash = Math.max(0, core.hitFlash - dt * 5);
    }

    // Step Photon Bolts with exact continuous ray collision!
    this.stepBolts(dt, solids, events);

    // Check Chamber Clear / Endless Wave Clear
    const allCleared =
      this.sentinels.every((s) => !s.alive) && this.cores.every((c) => !c.alive);

    if (allCleared) {
      if (this.arena.isEndless) {
        const nextWave = this.wave + 1;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
        this.spawnEndlessWave(nextWave);
        events.waveCleared = nextWave;
      } else if (!this.exitUnlocked) {
        this.exitUnlocked = true;
        events.exitUnlocked = { ...this.arena.exitPortal };
        this.addCallout(this.arena.exitPortal.x, this.arena.exitPortal.y - 34, 'EXIT OPEN', '#34d399');
      }
    }

    // Check if player physically flies into the open Exit Warp Portal!
    if (this.exitUnlocked && !this.arena.isEndless) {
      if (dist({ x: p.x, y: p.y }, this.arena.exitPortal) <= 34) {
        events.chamberCleared = true;
      }
    }

    return events;
  }

  private resolvePlayerCollisions(
    solids: Array<{ a: Vec2; b: Vec2; kind: string }>
  ): void {
    const p = this.player;
    p.x = Math.max(18 + p.radius, Math.min(BOARD_W - 18 - p.radius, p.x));
    p.y = Math.max(18 + p.radius, Math.min(BOARD_H - 18 - p.radius, p.y));

    for (let iter = 0; iter < 2; iter++) {
      for (const s of solids) {
        if (s.kind === 'pod') continue; // drone can smoothly glide past its own pods
        const cp = closestPointOnSegment({ x: p.x, y: p.y }, s.a, s.b);
        const dx = p.x - cp.x;
        const dy = p.y - cp.y;
        const d = Math.hypot(dx, dy);
        const minD = p.radius + 5;
        if (d < minD && d > 1e-5) {
          const push = minD - d;
          p.x += (dx / d) * push;
          p.y += (dy / d) * push;
        }
      }
      for (const c of this.arena.crystals) {
        if (this.brokenCrystals.has(c.id)) continue;
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const d = Math.hypot(dx, dy);
        const minD = p.radius + c.radius;
        if (d < minD && d > 1e-5) {
          p.x += (dx / d) * (minD - d);
          p.y += (dy / d) * (minD - d);
        }
      }
      for (const ch of this.arena.chambers) {
        const dx = p.x - ch.center.x;
        const dy = p.y - ch.center.y;
        const d = Math.hypot(dx, dy);
        const ang = radToDeg(Math.atan2(dy, dx));
        if (angleInApertures(ang, ch.apertures)) continue;
        const diff = Math.abs(d - ch.radius);
        if (diff < p.radius + 4 && d > 1e-5) {
          const sign = d < ch.radius ? -1 : 1;
          const targetD = ch.radius + sign * (p.radius + 4);
          p.x = ch.center.x + (dx / d) * targetD;
          p.y = ch.center.y + (dy / d) * targetD;
        }
      }
    }
  }

  private stepBolts(
    dt: number,
    solids: Array<{ a: Vec2; b: Vec2; kind: 'wall' | 'mirror' | 'splitter' | 'gate' | 'shutter' | 'pod'; pod?: MirrorPod }>,
    events: GameEvents
  ): void {
    const newBolts: PhotonBolt[] = [];

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.portalCooldown = Math.max(0, b.portalCooldown - dt);
      if (b.life <= 0) {
        this.bolts.splice(i, 1);
        continue;
      }

      let remaining = Math.hypot(b.vx, b.vy) * dt;
      let alive = true;
      let subSteps = 0;

      while (remaining > 0.1 && alive && subSteps < 4) {
        subSteps += 1;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd < 1) {
          alive = false;
          break;
        }
        const dir = { x: b.vx / spd, y: b.vy / spd };
        const origin = { x: b.x, y: b.y };

        type HitKind =
          | 'solid'
          | 'circle'
          | 'prism'
          | 'crystal'
          | 'switch'
          | 'portal'
          | 'sentinel'
          | 'core'
          | 'player';

        interface BoltHit {
          t: number;
          point: Vec2;
          kind: HitKind;
          solid?: (typeof solids)[number];
          prism?: ArenaPrism;
          prismNormal?: Vec2;
          circleCenter?: Vec2;
          crystalId?: string;
          crystalPos?: Vec2;
          switchId?: string;
          portal?: { pair: PortalPair; side: 'a' | 'b' };
          sentinel?: SentinelState;
          core?: VaultCoreState;
        }

        let best: BoltHit | null = null;

        const consider = (cand: BoltHit) => {
          if (cand.t <= EPS || cand.t > remaining) return;
          if (!best || cand.t < best.t) best = cand;
        };

        if (b.insidePrismId) {
          const pr = this.prisms.find((x) => x.id === b.insidePrismId);
          if (pr) {
            for (const edge of getPrismEdges(this.prismAsPiece(pr))) {
              const hit = intersectRaySegment(origin, dir, edge.a, edge.b);
              if (hit) {
                consider({
                  t: hit.t,
                  point: hit.point,
                  kind: 'prism',
                  prism: pr,
                  prismNormal: edge.outwardNormal,
                });
              }
            }
          }
        } else {
          // 1. Walls, mirrors, splitters, gates, shutters, pods
          for (const s of solids) {
            const hit = intersectRaySegment(origin, dir, s.a, s.b);
            if (hit) consider({ t: hit.t, point: hit.point, kind: 'solid', solid: s });
          }

          // 2. Circle chambers
          for (const ch of this.arena.chambers) {
            const hits = intersectRayCircleAll(origin, dir, ch.center, ch.radius);
            for (const h of hits) {
              const ang = radToDeg(Math.atan2(h.point.y - ch.center.y, h.point.x - ch.center.x));
              if (angleInApertures(ang, ch.apertures)) continue;
              consider({ t: h.t, point: h.point, kind: 'circle', circleCenter: ch.center });
              break;
            }
          }

          // 3. Real Snell's Law Prisms (player bolts only)
          if (b.owner === 'player') {
            for (const pr of this.prisms) {
              for (const edge of getPrismEdges(this.prismAsPiece(pr))) {
                const hit = intersectRaySegment(origin, dir, edge.a, edge.b);
                if (hit) {
                  consider({
                    t: hit.t,
                    point: hit.point,
                    kind: 'prism',
                    prism: pr,
                    prismNormal: edge.outwardNormal,
                  });
                }
              }
            }
          }

          // 4. Shatter Crystals
          for (const c of this.arena.crystals) {
            if (this.brokenCrystals.has(c.id)) continue;
            const hits = intersectRayCircleAll(origin, dir, { x: c.x, y: c.y }, c.radius);
            if (hits.length > 0) {
              consider({ t: hits[0].t, point: hits[0].point, kind: 'crystal', crystalId: c.id, crystalPos: { x: c.x, y: c.y } });
            }
          }

          // 5. Relay Switches (player bolts)
          if (b.owner === 'player') {
            for (const sw of this.arena.switches) {
              const hits = intersectRayCircleAll(origin, dir, { x: sw.x, y: sw.y }, sw.radius);
              if (hits.length > 0) {
                consider({ t: hits[0].t, point: hits[0].point, kind: 'switch', switchId: sw.id });
              }
            }
          }

          // 6. Translation Portals
          if (b.portalCooldown <= 0) {
            for (const pair of this.arena.portals) {
              const hA = intersectRayCircleAll(origin, dir, pair.a, pair.radius);
              if (hA.length > 0) consider({ t: hA[0].t, point: hA[0].point, kind: 'portal', portal: { pair, side: 'a' } });
              const hB = intersectRayCircleAll(origin, dir, pair.b, pair.radius);
              if (hB.length > 0) consider({ t: hB[0].t, point: hB[0].point, kind: 'portal', portal: { pair, side: 'b' } });
            }
          }

          // 7. Sentinels & Cores (player bolts)
          if (b.owner === 'player') {
            for (const sen of this.sentinels) {
              if (!sen.alive) continue;
              const hits = intersectRayCircleAll(origin, dir, { x: sen.x, y: sen.y }, sen.radius + 3);
              if (hits.length > 0) consider({ t: hits[0].t, point: hits[0].point, kind: 'sentinel', sentinel: sen });
            }
            for (const core of this.cores) {
              if (!core.alive) continue;
              const hits = intersectRayCircleAll(origin, dir, { x: core.x, y: core.y }, core.radius + 3);
              if (hits.length > 0) consider({ t: hits[0].t, point: hits[0].point, kind: 'core', core });
            }
          }

          // 8. Player Drone (enemy bolts)
          if (b.owner === 'enemy' && this.player.invulnTimer <= 0) {
            const hits = intersectRayCircleAll(origin, dir, { x: this.player.x, y: this.player.y }, this.player.radius + 2);
            if (hits.length > 0) consider({ t: hits[0].t, point: hits[0].point, kind: 'player' });
          }
        }

        if (!best) {
          b.x += dir.x * remaining;
          b.y += dir.y * remaining;
          remaining = 0;
          break;
        }

        const hit: BoltHit = best;
        b.trail.push({ ...hit.point });
        remaining -= hit.t;

        if (hit.kind === 'solid' && hit.solid) {
          const isReflective =
            hit.solid.kind === 'mirror' || hit.solid.kind === 'splitter' || hit.solid.kind === 'pod';
          if (isReflective && b.bounces < b.maxBounces) {
            const tDir = normalize(sub(hit.solid.b, hit.solid.a));
            let normal = { x: -tDir.y, y: tDir.x };
            if (dot(dir, normal) > 0) normal = { x: -normal.x, y: -normal.y };
            const refDir = reflect(dir, normal);
            if (hit.solid.pod) hit.solid.pod.hitFlash = 1;

            if (hit.solid.kind === 'splitter' && b.owner === 'player' && newBolts.length < 10) {
              newBolts.push({
                id: this.nextBoltId++,
                owner: 'player',
                x: hit.point.x + dir.x * 4,
                y: hit.point.y + dir.y * 4,
                vx: dir.x * spd,
                vy: dir.y * spd,
                color: b.color,
                bounces: b.bounces + 1,
                maxBounces: b.maxBounces,
                life: b.life,
                trail: [{ ...hit.point }],
                portalCooldown: 0,
              });
            }

            b.x = hit.point.x + refDir.x * 2.5;
            b.y = hit.point.y + refDir.y * 2.5;
            b.vx = refDir.x * spd;
            b.vy = refDir.y * spd;
            b.bounces += 1;
            events.ricochetDepth = Math.max(events.ricochetDepth ?? 0, b.bounces);
          } else {
            alive = false;
          }
        } else if (hit.kind === 'circle' && hit.circleCenter) {
          if (b.bounces < b.maxBounces) {
            let normal = normalize(sub(hit.point, hit.circleCenter));
            if (dot(dir, normal) > 0) normal = { x: -normal.x, y: -normal.y };
            const refDir = reflect(dir, normal);
            b.x = hit.point.x + refDir.x * 2.5;
            b.y = hit.point.y + refDir.y * 2.5;
            b.vx = refDir.x * spd;
            b.vy = refDir.y * spd;
            b.bounces += 1;
            events.ricochetDepth = Math.max(events.ricochetDepth ?? 0, b.bounces);
          } else {
            alive = false;
          }
        } else if (hit.kind === 'prism' && hit.prism && hit.prismNormal) {
          const entering = !b.insidePrismId;
          let normal = entering ? hit.prismNormal : { x: -hit.prismNormal.x, y: -hit.prismNormal.y };
          if (dot(dir, normal) > 0) normal = { x: -normal.x, y: -normal.y };

          if (entering) {
            const cols: BeamColor[] = b.color === 'white' ? ['amber', 'emerald', 'cyan'] : [b.color as BeamColor];
            // Mutate current bolt to first wavelength, spawn siblings for remaining wavelengths!
            let firstAssigned = false;
            for (const col of cols) {
              const refracted = refractSnell(dir, normal, 1.0, PRISM_IOR[col]);
              if (!refracted) continue;
              if (!firstAssigned) {
                firstAssigned = true;
                b.color = col;
                b.insidePrismId = hit.prism.id;
                b.x = hit.point.x + refracted.x * 2.5;
                b.y = hit.point.y + refracted.y * 2.5;
                b.vx = refracted.x * spd;
                b.vy = refracted.y * spd;
                b.bounces += 1;
              } else {
                newBolts.push({
                  id: this.nextBoltId++,
                  owner: 'player',
                  x: hit.point.x + refracted.x * 2.5,
                  y: hit.point.y + refracted.y * 2.5,
                  vx: refracted.x * spd,
                  vy: refracted.y * spd,
                  color: col,
                  bounces: b.bounces + 1,
                  maxBounces: b.maxBounces,
                  life: b.life,
                  trail: [{ ...hit.point }],
                  insidePrismId: hit.prism.id,
                  portalCooldown: 0,
                });
              }
            }
            events.ricochetDepth = Math.max(events.ricochetDepth ?? 0, b.bounces);
            if (!firstAssigned) alive = false;
          } else {
            const ior = PRISM_IOR[(b.color as BeamColor) in PRISM_IOR ? (b.color as BeamColor) : 'emerald'];
            const refracted = refractSnell(dir, normal, ior, 1.0);
            if (refracted) {
              b.insidePrismId = undefined;
              b.x = hit.point.x + refracted.x * 2.5;
              b.y = hit.point.y + refracted.y * 2.5;
              b.vx = refracted.x * spd;
              b.vy = refracted.y * spd;
            } else if (b.bounces < b.maxBounces) {
              const tir = reflect(dir, normal);
              b.x = hit.point.x + tir.x * 2.5;
              b.y = hit.point.y + tir.y * 2.5;
              b.vx = tir.x * spd;
              b.vy = tir.y * spd;
              b.bounces += 1;
            } else {
              alive = false;
            }
          }
        } else if (hit.kind === 'crystal' && hit.crystalId && hit.crystalPos) {
          if (b.owner === 'player') {
            this.brokenCrystals.add(hit.crystalId);
            this.hitStopTimer = 0.032;
            this.score += 50;
            events.crystalShattered = hit.crystalPos;
            this.addCallout(hit.crystalPos.x, hit.crystalPos.y - 14, 'SHATTER +50', '#7dd3fc');
          }
          alive = false;
        } else if (hit.kind === 'switch' && hit.switchId) {
          const sw = this.arena.switches.find((s) => s.id === hit.switchId);
          if (sw) {
            this.switchHolds[sw.id] = sw.holdSec;
            this.addCallout(sw.x, sw.y - 22, 'GATE OPEN', sw.color);
          }
          alive = false;
        } else if (hit.kind === 'portal' && hit.portal) {
          const exitCenter = hit.portal.side === 'a' ? hit.portal.pair.b : hit.portal.pair.a;
          const exitPt = {
            x: exitCenter.x + dir.x * (hit.portal.pair.radius + 4),
            y: exitCenter.y + dir.y * (hit.portal.pair.radius + 4),
          };
          b.x = exitPt.x;
          b.y = exitPt.y;
          b.trail = [exitPt];
          b.bounces += 1;
          b.portalCooldown = 0.08;
          events.portalWarped = exitPt;
        } else if (hit.kind === 'sentinel' && hit.sentinel) {
          const sen = hit.sentinel;
          const facing = unitFromDeg(sen.angleDeg);
          const fromSenToHit = normalize(sub(hit.point, { x: sen.x, y: sen.y }));
          const hitFrontDot = dot(facing, fromSenToHit);
          // Front 160° arc (cos(80°) ≈ 0.173) is armored shield!
          const blockedByShield = (sen.kind === 'shielded' || sen.kind === 'boss') && hitFrontDot > 0.173;
          const wrongColor = sen.requiredColor !== 'any' && sen.requiredColor !== b.color;

          if (blockedByShield || wrongColor) {
            // Deflect harmlessly off front shield!
            const refDir = reflect(dir, fromSenToHit);
            b.x = hit.point.x + refDir.x * 4;
            b.y = hit.point.y + refDir.y * 4;
            b.vx = refDir.x * spd * 0.7;
            b.vy = refDir.y * spd * 0.7;
            b.maxBounces = b.bounces; // dies on next wall
            events.shieldClang = hit.point;
            this.addCallout(sen.x, sen.y - sen.radius - 10, 'SHIELDED', '#94a3b8');
          } else {
            sen.hp -= 1;
            sen.hitFlash = 1;
            this.hitStopTimer = sen.hp <= 0 ? 0.05 : 0.025;
            if (sen.hp <= 0) {
              sen.alive = false;
              this.combo += 1;
              this.comboTimer = 4.2;
              const bankMult = Math.max(1, b.bounces + 1);
              const pts = 100 * bankMult * Math.min(4, this.combo);
              this.score += pts;
              const label =
                b.bounces >= 2
                  ? `BANK ×${b.bounces} +${pts}`
                  : b.bounces === 1
                    ? `FLANK +${pts}`
                    : `+${pts}`;
              this.addCallout(sen.x, sen.y - 24, label, b.bounces >= 1 ? '#fde047' : '#34d399');
              events.enemyKilled = { x: sen.x, y: sen.y, color: '#fb7185', bank: b.bounces };
            } else {
              this.addCallout(sen.x, sen.y - 26, `CRIT ${sen.hp}/${sen.maxHp}`, '#fbbf24');
              events.ricochetDepth = 5;
            }
            alive = false;
          }
        } else if (hit.kind === 'core' && hit.core) {
          const core = hit.core;
          if (core.requiredColor !== 'any' && core.requiredColor !== b.color) {
            events.shieldClang = hit.point;
            this.addCallout(core.x, core.y - 22, `${core.requiredColor.toUpperCase()} ONLY`, '#94a3b8');
          } else {
            core.hp -= 1;
            core.hitFlash = 1;
            if (core.hp <= 0) {
              core.alive = false;
              this.hitStopTimer = 0.045;
              this.combo += 1;
              this.comboTimer = 4.2;
              const pts = 150 * Math.max(1, b.bounces + 1);
              this.score += pts;
              this.addCallout(core.x, core.y - 24, `CORE +${pts}`, '#34d399');
              events.coreDestroyed = { x: core.x, y: core.y, color: '#34d399', bank: b.bounces };
            }
          }
          alive = false;
        } else if (hit.kind === 'player') {
          this.player.hp -= 1;
          this.player.invulnTimer = 1.1;
          this.combo = 0;
          this.hitStopTimer = 0.06;
          events.playerHit = { x: this.player.x, y: this.player.y };
          if (this.player.hp <= 0) {
            this.respawnTimer = 0.85;
            events.playerDied = true;
            this.addCallout(this.player.x, this.player.y - 20, 'HULL BREACHED', '#f87171');
          }
          alive = false;
        }
      }

      if (!alive) {
        this.bolts.splice(i, 1);
        continue;
      }

      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 10) b.trail.shift();
    }

    for (const nb of newBolts) {
      this.bolts.push(nb);
    }
  }
}

import { BeamColor, CircleChamber, GateWall, MovingShutter, PortalPair, RelaySwitch, ShatterCrystal, Vec2, WallObstacle } from '../engine/types';

export interface MirrorWall {
  id: string;
  a: Vec2;
  b: Vec2;
  kind: 'mirror' | 'splitter';
}

export interface ArenaPrism {
  id: string;
  x: number;
  y: number;
  length: number;
  angleDeg: number;
  spinSpeed?: number; // optional slow rotation in deg/s
}

export interface SentinelDef {
  id: string;
  x: number;
  y: number;
  angleDeg: number;
  /** 'shielded' deflects front 160° arc; 'color' only takes damage from requiredColor */
  kind: 'shielded' | 'color' | 'boss';
  requiredColor: BeamColor | 'any';
  hp: number;
  fireRateSec: number;
  turnSpeedDeg: number;
}

export interface VaultCoreDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  requiredColor: BeamColor | 'any';
  hp: number;
}

export interface ArenaDef {
  id: number;
  title: string;
  subtitle: string;
  isEndless?: boolean;
  playerSpawn: Vec2;
  maxPods: number;
  exitPortal: Vec2;
  walls: WallObstacle[];
  mirrors: MirrorWall[];
  prisms: ArenaPrism[];
  gates: GateWall[];
  switches: RelaySwitch[];
  crystals: ShatterCrystal[];
  portals: PortalPair[];
  shutters: MovingShutter[];
  chambers: CircleChamber[];
  sentinels: SentinelDef[];
  cores: VaultCoreDef[];
}

export interface PlayerDrone {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  aimAngleRad: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDir: Vec2;
  fireCooldown: number;
  podAngleDeg: number;
}

export interface MirrorPod {
  id: string;
  x: number;
  y: number;
  length: number;
  angleDeg: number;
  age: number;
  hitFlash: number;
}

export interface PhotonBolt {
  id: number;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BeamColor | 'crimson';
  bounces: number;
  maxBounces: number;
  life: number;
  trail: Vec2[];
  insidePrismId?: string;
  portalCooldown: number;
}

export interface SentinelState {
  id: string;
  x: number;
  y: number;
  radius: number;
  angleDeg: number;
  kind: 'shielded' | 'color' | 'boss';
  requiredColor: BeamColor | 'any';
  hp: number;
  maxHp: number;
  fireTimer: number;
  fireRateSec: number;
  turnSpeedDeg: number;
  telegraph: number; // 0..1 right before firing
  hitFlash: number;
  alive: boolean;
  hasLOS: boolean;
}

export interface VaultCoreState {
  id: string;
  x: number;
  y: number;
  radius: number;
  requiredColor: BeamColor | 'any';
  hp: number;
  maxHp: number;
  hitFlash: number;
  alive: boolean;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SightPreview {
  segments: Array<{ from: Vec2; to: Vec2; color: BeamColor }>;
  bounceAngleDeg?: number;
  bouncePoint?: Vec2;
  bounceNormal?: Vec2;
  incomingDir?: Vec2;
  reflectedDir?: Vec2;
}

export interface GameEvents {
  fired?: boolean;
  enemyFired?: boolean;
  ricochetDepth?: number;
  shieldClang?: Vec2;
  podDropped?: Vec2;
  dashed?: Vec2;
  crystalShattered?: Vec2;
  gateToggled?: { opening: boolean; a: Vec2; b: Vec2; color: string };
  portalWarped?: Vec2;
  enemyKilled?: { x: number; y: number; color: string; bank: number };
  coreDestroyed?: { x: number; y: number; color: string; bank: number };
  playerHit?: Vec2;
  exitUnlocked?: Vec2;
  chamberCleared?: boolean;
  waveCleared?: number;
  playerDied?: boolean;
}

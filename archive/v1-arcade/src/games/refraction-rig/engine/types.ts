export interface Vec2 {
  x: number;
  y: number;
}

export interface Segment {
  a: Vec2;
  b: Vec2;
}

export type BeamColor = 'white' | 'cyan' | 'emerald' | 'amber';
export type OpticalPieceKind = 'mirror' | 'splitter' | 'prism';

export interface OpticalPiece {
  id: string;
  label: string;
  kind: OpticalPieceKind;
  x: number;
  y: number;
  length: number;
  angleDeg: number;
  canMove: boolean;
  canRotate: boolean;
  rail?: { a: Vec2; b: Vec2 };
  /** Solution pose used strictly for visual ghost Hint */
  hintPose?: { x: number; y: number; angleDeg: number };
}

export interface WallObstacle {
  id: string;
  a: Vec2;
  b: Vec2;
}

export interface GateWall {
  id: string;
  a: Vec2;
  b: Vec2;
  switchId: string;
  color: string;
}

export interface RelaySwitch {
  id: string;
  x: number;
  y: number;
  radius: number;
  gateId: string;
  requiredColor: BeamColor | 'any';
  /** Seconds the switch holds power after losing the beam (enables sweeping/timing plays) */
  holdSec: number;
  color: string;
}

export interface ShatterCrystal {
  id: string;
  x: number;
  y: number;
  radius: number;
  /** Seconds of continuous laser contact needed to shatter */
  breakTime: number;
}

export interface PortalPair {
  id: string;
  a: Vec2;
  b: Vec2;
  radius: number;
  color: string;
}

export interface MovingShutter {
  id: string;
  /** Center oscillates smoothly between pathA and pathB */
  pathA: Vec2;
  pathB: Vec2;
  length: number;
  angleDeg: number;
  /** Angular frequency in rad/s */
  speed: number;
  phase: number;
}

export interface StarShard {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface CircleChamber {
  id: string;
  center: Vec2;
  radius: number;
  apertures: Array<[number, number]>;
}

export interface BeamEmitter {
  x: number;
  y: number;
  angleDeg: number;
  color: BeamColor;
}

export interface TargetSensor {
  id: string;
  x: number;
  y: number;
  radius: number;
  requiredColor: BeamColor | 'any';
}

export interface LevelDef {
  id: number;
  title: string;
  conceptNote: string;
  parBounces?: number;
  isSandbox?: boolean;
  emitter: BeamEmitter;
  targets: TargetSensor[];
  walls: WallObstacle[];
  gates?: GateWall[];
  switches?: RelaySwitch[];
  crystals?: ShatterCrystal[];
  portals?: PortalPair[];
  shutters?: MovingShutter[];
  stars?: StarShard[];
  chambers: CircleChamber[];
  initialPieces: OpticalPiece[];
}

export interface DynamicWorldState {
  /** 0 = fully closed, 1 = fully open */
  gateOpen: Record<string, number>;
  /** Crystal IDs that have already shattered this run */
  brokenCrystals: Set<string>;
  /** Current simulation clock in seconds (drives moving shutters) */
  simSec: number;
  /** Extra sandbox items */
  extraTargets?: TargetSensor[];
  extraWalls?: WallObstacle[];
  extraPortals?: PortalPair[];
  extraCrystals?: ShatterCrystal[];
  extraEmitterAngleDeg?: number;
}

export interface RaySegment {
  from: Vec2;
  to: Vec2;
  depth: number;
  length: number;
  color: BeamColor;
  insideGlass?: boolean;
}

export interface BounceAnnotation {
  point: Vec2;
  normal: Vec2;
  incomingDir: Vec2;
  reflectedDir: Vec2;
  surfaceDir: Vec2;
  incidenceDeg: number;
  grazingDeg: number;
  refractedDeg?: number;
  sourceKind: 'mirror' | 'splitter' | 'prism' | 'circle' | 'portal';
  color: BeamColor;
  circleCenter?: Vec2;
  chordLength?: number;
}

export interface RaycastResult {
  segments: RaySegment[];
  bounces: BounceAnnotation[];
  hitTargetIds: Set<string>;
  hitSwitchIds: Set<string>;
  hitCrystalIds: Set<string>;
  hitStarIds: Set<string>;
  portalHits: Array<{ from: Vec2; to: Vec2; color: string }>;
  solved: boolean;
}

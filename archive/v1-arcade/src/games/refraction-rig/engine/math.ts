import { MovingShutter, OpticalPiece, Segment, Vec2 } from './types';

export const EPS = 1e-4;
export const BOARD_W = 960;
export const BOARD_H = 560;

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function normalizeAngleDeg(deg: number): number {
  let a = deg % 360;
  if (a < 0) a += 360;
  return a;
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

export function len(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalize(v: Vec2): Vec2 {
  const l = Math.hypot(v.x, v.y);
  if (l < 1e-12) return { x: 1, y: 0 };
  return { x: v.x / l, y: v.y / l };
}

export function unitFromDeg(deg: number): Vec2 {
  const r = degToRad(deg);
  return { x: Math.cos(r), y: Math.sin(r) };
}

export function reflect(dir: Vec2, normal: Vec2): Vec2 {
  const dn = dot(dir, normal);
  return normalize({
    x: dir.x - 2 * dn * normal.x,
    y: dir.y - 2 * dn * normal.y,
  });
}

/**
 * Exact 2D Snell's Law refraction: n1 * sin(theta1) = n2 * sin(theta2).
 * `normal` must be a unit vector pointing AGAINST `incident` (dot(incident, normal) <= 0).
 * Returns null on Total Internal Reflection (sin^2(theta2) > 1).
 */
export function refractSnell(
  incident: Vec2,
  normal: Vec2,
  n1: number,
  n2: number
): Vec2 | null {
  const eta = n1 / n2;
  const cosI = Math.max(0, Math.min(1, -dot(incident, normal)));
  const sinT2 = eta * eta * (1 - cosI * cosI);
  if (sinT2 > 1 - 1e-7) return null; // Total internal reflection
  const cosT = Math.sqrt(Math.max(0, 1 - sinT2));
  return normalize({
    x: eta * incident.x + (eta * cosI - cosT) * normal.x,
    y: eta * incident.y + (eta * cosI - cosT) * normal.y,
  });
}

export function getPieceSegment(piece: OpticalPiece): Segment {
  const t = unitFromDeg(piece.angleDeg);
  const half = piece.length * 0.5;
  return {
    a: { x: piece.x - t.x * half, y: piece.y - t.y * half },
    b: { x: piece.x + t.x * half, y: piece.y + t.y * half },
  };
}

/** Exact equilateral triangle vertices & edges for a glass prism */
export function getPrismVertices(piece: OpticalPiece): [Vec2, Vec2, Vec2] {
  const r = piece.length * 0.56;
  const pts: Vec2[] = [];
  for (let i = 0; i < 3; i++) {
    const a = degToRad(piece.angleDeg + i * 120);
    pts.push({
      x: piece.x + Math.cos(a) * r,
      y: piece.y + Math.sin(a) * r,
    });
  }
  return [pts[0], pts[1], pts[2]];
}

export function getPrismEdges(piece: OpticalPiece): Array<{ a: Vec2; b: Vec2; outwardNormal: Vec2 }> {
  const [v0, v1, v2] = getPrismVertices(piece);
  const pairs: Array<[Vec2, Vec2]> = [
    [v0, v1],
    [v1, v2],
    [v2, v0],
  ];
  return pairs.map(([a, b]) => {
    const edge = normalize(sub(b, a));
    let n = { x: edge.y, y: -edge.x };
    const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
    const fromCenter = sub(mid, { x: piece.x, y: piece.y });
    if (dot(n, fromCenter) < 0) {
      n = { x: -n.x, y: -n.y };
    }
    return { a, b, outwardNormal: n };
  });
}

/** Current segment of an oscillating shutter at simSec */
export function getShutterSegment(shutter: MovingShutter, simSec: number): Segment {
  const u = 0.5 + 0.5 * Math.sin(simSec * shutter.speed + shutter.phase);
  const cx = shutter.pathA.x + (shutter.pathB.x - shutter.pathA.x) * u;
  const cy = shutter.pathA.y + (shutter.pathB.y - shutter.pathA.y) * u;
  const t = unitFromDeg(shutter.angleDeg);
  const half = shutter.length * 0.5;
  return {
    a: { x: cx - t.x * half, y: cy - t.y * half },
    b: { x: cx + t.x * half, y: cy + t.y * half },
  };
}

/**
 * Exact parametric ray-segment intersection.
 * Ray: origin + t * dir (dir is unit vector), t > EPS.
 * Segment: a + u * (b - a), 0 <= u <= 1.
 */
export function intersectRaySegment(
  origin: Vec2,
  dir: Vec2,
  segA: Vec2,
  segB: Vec2
): { t: number; point: Vec2; u: number } | null {
  const s = sub(segB, segA);
  const denom = cross(dir, s);
  if (Math.abs(denom) < 1e-9) return null;

  const qmp = sub(segA, origin);
  const t = cross(qmp, s) / denom;
  const u = cross(qmp, dir) / denom;

  if (t > EPS && u >= -1e-6 && u <= 1 + 1e-6) {
    return {
      t,
      u: Math.max(0, Math.min(1, u)),
      point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
    };
  }
  return null;
}

/**
 * Exact ray-circle intersection returning all positive hits (sorted ascending by t).
 */
export function intersectRayCircleAll(
  origin: Vec2,
  dir: Vec2,
  center: Vec2,
  radius: number
): Array<{ t: number; point: Vec2 }> {
  const m = sub(origin, center);
  const b = dot(m, dir);
  const c = dot(m, m) - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return [];

  const sqrtD = Math.sqrt(disc);
  const hits: Array<{ t: number; point: Vec2 }> = [];
  const t1 = -b - sqrtD;
  const t2 = -b + sqrtD;

  if (t1 > EPS) {
    hits.push({ t: t1, point: { x: origin.x + dir.x * t1, y: origin.y + dir.y * t1 } });
  }
  if (t2 > EPS && Math.abs(t2 - t1) > EPS) {
    hits.push({ t: t2, point: { x: origin.x + dir.x * t2, y: origin.y + dir.y * t2 } });
  }
  return hits;
}

/**
 * Check whether an angle (degrees) falls inside any [startDeg, endDeg] opening.
 */
export function angleInApertures(angleDeg: number, apertures: Array<[number, number]>): boolean {
  const a = normalizeAngleDeg(angleDeg);
  for (const [rawStart, rawEnd] of apertures) {
    const start = normalizeAngleDeg(rawStart);
    const end = normalizeAngleDeg(rawEnd);
    if (start <= end) {
      if (a >= start && a <= end) return true;
    } else {
      if (a >= start || a <= end) return true;
    }
  }
  return false;
}

export function closestPointOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const ab = sub(b, a);
  const abLenSq = dot(ab, ab);
  if (abLenSq < 1e-9) return { ...a };
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / abLenSq));
  return { x: a.x + ab.x * t, y: a.y + ab.y * t };
}

export function pointToSegmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  return dist(p, closestPointOnSegment(p, a, b));
}

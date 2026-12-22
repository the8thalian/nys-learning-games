export interface Vec2 {
  x: number;
  y: number;
}

export interface PointEntity {
  id: string;
  label?: string;
  x: number;
  y: number;
  isGiven?: boolean;
}

export type ConstructionStep =
  | { kind: 'line'; a: string; b: string }
  | { kind: 'circle'; center: string; through: string };

export interface ResolvedLine {
  stepIdx: number;
  a: Vec2;
  b: Vec2;
  aId: string;
  bId: string;
}

export interface ResolvedCircle {
  stepIdx: number;
  center: Vec2;
  radius: number;
  centerId: string;
  throughId: string;
}

export interface EvaluatedBoard {
  points: PointEntity[];
  lines: ResolvedLine[];
  circles: ResolvedCircle[];
}

export interface DraftingStage {
  id: number;
  title: string;
  subtitle: string;
  prompt: string;
  hint: string;
  standardCode: string;
  codexTitle: string;
  codexRule: string;
  /** Returns initial points & given construction steps at perturbation parameter t in [-1, 1] (0 = rest pose) */
  buildGiven: (t: number) => {
    points: PointEntity[];
    givenLines: Array<{ a: string; b: string }>;
    givenCircles: Array<{ center: string; through: string }>;
  };
  /** Verifies geometric property holds on evaluated board */
  checkBoard: (board: EvaluatedBoard) => { ok: boolean; reason: string };
}

const EPS = 1e-4;

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lineLineIntersection(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 | null {
  const x1 = a1.x, y1 = a1.y, x2 = a2.x, y2 = a2.y;
  const x3 = b1.x, y3 = b1.y, x4 = b2.x, y4 = b2.y;
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-6) return null;
  const px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
  const py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;
  if (Math.abs(px) > 2000 || Math.abs(py) > 2000) return null;
  return { x: px, y: py };
}

function lineCircleIntersections(p1: Vec2, p2: Vec2, c: Vec2, r: number): Vec2[] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const fx = p1.x - c.x;
  const fy = p1.y - c.y;
  const a = dx * dx + dy * dy;
  if (a < 1e-8) return [];
  const b = 2 * (fx * dx + fy * dy);
  const cc = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * cc;
  if (disc < -1e-6) return [];
  if (Math.abs(disc) <= 1e-6) {
    const t = -b / (2 * a);
    return [{ x: p1.x + t * dx, y: p1.y + t * dy }];
  }
  const s = Math.sqrt(disc);
  const t1 = (-b - s) / (2 * a);
  const t2 = (-b + s) / (2 * a);
  return [
    { x: p1.x + t1 * dx, y: p1.y + t1 * dy },
    { x: p1.x + t2 * dx, y: p1.y + t2 * dy },
  ];
}

function circleCircleIntersections(c1: Vec2, r1: number, c2: Vec2, r2: number): Vec2[] {
  const d = dist(c1, c2);
  if (d < EPS || d > r1 + r2 + EPS || d < Math.abs(r1 - r2) - EPS) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const hSq = Math.max(0, r1 * r1 - a * a);
  const h = Math.sqrt(hSq);
  const xm = c1.x + (a * (c2.x - c1.x)) / d;
  const ym = c1.y + (a * (c2.y - c1.y)) / d;
  if (h < EPS) return [{ x: xm, y: ym }];
  const rx = (-(c2.y - c1.y) * h) / d;
  const ry = ((c2.x - c1.x) * h) / d;
  return [
    { x: xm + rx, y: ym + ry },
    { x: xm - rx, y: ym - ry },
  ];
}

/** Deterministically evaluate given geometry + player construction steps, auto-creating exact intersection points. */
export function evaluateBoard(
  stage: DraftingStage,
  userSteps: ConstructionStep[],
  perturbT = 0
): EvaluatedBoard {
  const given = stage.buildGiven(perturbT);
  const points: PointEntity[] = given.points.map((p) => ({ ...p, isGiven: true }));
  const lines: ResolvedLine[] = [];
  const circles: ResolvedCircle[] = [];

  const findPt = (id: string): PointEntity | undefined => points.find((p) => p.id === id);

  const addIntersectionPoint = (id: string, pt: Vec2) => {
    if (pt.x < -300 || pt.x > 1260 || pt.y < -300 || pt.y > 760) return;
    if (points.some((p) => dist(p, pt) < 4)) return;
    points.push({ id, x: pt.x, y: pt.y });
  };

  const allSteps: Array<ConstructionStep & { isGiven?: boolean }> = [
    ...given.givenLines.map((l) => ({ kind: 'line' as const, a: l.a, b: l.b, isGiven: true })),
    ...given.givenCircles.map((c) => ({ kind: 'circle' as const, center: c.center, through: c.through, isGiven: true })),
    ...userSteps,
  ];

  allSteps.forEach((step, idx) => {
    if (step.kind === 'line') {
      const a = findPt(step.a);
      const b = findPt(step.b);
      if (!a || !b || dist(a, b) < EPS) return;
      const newLine: ResolvedLine = { stepIdx: idx, a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, aId: a.id, bId: b.id };

      // Intersect with existing lines & circles
      lines.forEach((ol, j) => {
        const hit = lineLineIntersection(newLine.a, newLine.b, ol.a, ol.b);
        if (hit) addIntersectionPoint(`i-ll-${idx}-${j}`, hit);
      });
      circles.forEach((oc, j) => {
        const hits = lineCircleIntersections(newLine.a, newLine.b, oc.center, oc.radius);
        hits.forEach((h, k) => addIntersectionPoint(`i-lc-${idx}-${j}-${k}`, h));
      });
      lines.push(newLine);
    } else {
      const c = findPt(step.center);
      const th = findPt(step.through);
      if (!c || !th) return;
      const r = dist(c, th);
      if (r < EPS) return;
      const newCircle: ResolvedCircle = { stepIdx: idx, center: { x: c.x, y: c.y }, radius: r, centerId: c.id, throughId: th.id };

      lines.forEach((ol, j) => {
        const hits = lineCircleIntersections(ol.a, ol.b, newCircle.center, newCircle.radius);
        hits.forEach((h, k) => addIntersectionPoint(`i-cl-${idx}-${j}-${k}`, h));
      });
      circles.forEach((oc, j) => {
        const hits = circleCircleIntersections(newCircle.center, newCircle.radius, oc.center, oc.radius);
        hits.forEach((h, k) => addIntersectionPoint(`i-cc-${idx}-${j}-${k}`, h));
      });
      circles.push(newCircle);
    }
  });

  return { points, lines, circles };
}

function pointOnLine(p: Vec2, l: ResolvedLine, tol = 2.5): boolean {
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const len = Math.hypot(dx, dy);
  if (len < EPS) return false;
  const cross = Math.abs((p.x - l.a.x) * dy - (p.y - l.a.y) * dx);
  return cross / len <= tol;
}

function lineAngleRad(l: ResolvedLine): number {
  return Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x);
}

export const DRAFTING_STAGES: DraftingStage[] = [
  {
    id: 1,
    title: 'Equilateral Triangle',
    subtitle: 'Euclid Book I, Prop. 1 · Compass Congruence',
    prompt: 'Construct an equilateral triangle on base AB: swing circles from A and B through each other, then draw straightedge lines to their intersection.',
    hint: 'Compass(A→B), Compass(B→A), then Line(A→top intersection) and Line(B→top intersection).',
    standardCode: 'NYS Geometry GEO-G.CO.1 · GEO-G.CO.12',
    codexTitle: 'Equilateral Construction via Equal Radii',
    codexRule: 'Every point on Circle(A, B) lies at distance AB from A, and every point on Circle(B, A) lies at distance AB from B—so their intersection C guarantees AC = BC = AB.',
    buildGiven: (t) => ({
      points: [
        { id: 'A', label: 'A', x: 370, y: 285 },
        { id: 'B', label: 'B', x: 560 + t * 28, y: 285 + t * 18 },
      ],
      givenLines: [{ a: 'A', b: 'B' }],
      givenCircles: [],
    }),
    checkBoard: (board) => {
      const A = board.points.find((p) => p.id === 'A')!;
      const B = board.points.find((p) => p.id === 'B')!;
      const side = dist(A, B);
      const vertex = board.points.find(
        (p) => p.id !== 'A' && p.id !== 'B' && Math.abs(dist(p, A) - side) < 3 && Math.abs(dist(p, B) - side) < 3
      );
      if (!vertex) {
        return { ok: false, reason: 'No third vertex C exists at distance AB from both A and B. Swing circles centered at A and B.' };
      }
      const hasAC = board.lines.some((l) => pointOnLine(A, l) && pointOnLine(vertex, l));
      const hasBC = board.lines.some((l) => pointOnLine(B, l) && pointOnLine(vertex, l));
      if (!hasAC || !hasBC) {
        return { ok: false, reason: 'Intersection C is marked — now connect both AC and BC with the Straightedge.' };
      }
      return { ok: true, reason: 'Exact equilateral triangle holds AC = BC = AB under vertex perturbation.' };
    },
  },

  {
    id: 2,
    title: 'Perpendicular Bisector',
    subtitle: 'Symmetry Locus · Exact 90° & Midpoint',
    prompt: 'Construct the perpendicular bisector of segment AB so it passes through the exact midpoint at 90°.',
    hint: 'Swing Compass(A→B) and Compass(B→A), then draw a Line connecting the upper and lower circle intersections.',
    standardCode: 'NYS Geometry GEO-G.CO.9 · GEO-G.CO.12',
    codexTitle: 'Perpendicular Bisector Theorem',
    codexRule: 'The line through the two intersections of equal-radius circles centered at A and B is the locus of all points equidistant from A and B, cutting AB at its midpoint at 90°.',
    buildGiven: (t) => ({
      points: [
        { id: 'A', label: 'A', x: 350, y: 235 - t * 14 },
        { id: 'B', label: 'B', x: 590 + t * 24, y: 235 + t * 22 },
      ],
      givenLines: [{ a: 'A', b: 'B' }],
      givenCircles: [],
    }),
    checkBoard: (board) => {
      const A = board.points.find((p) => p.id === 'A')!;
      const B = board.points.find((p) => p.id === 'B')!;
      const mid = { x: (A.x + B.x) * 0.5, y: (A.y + B.y) * 0.5 };
      const abDir = { x: B.x - A.x, y: B.y - A.y };
      const abLen = Math.hypot(abDir.x, abDir.y);

      const found = board.lines.some((l) => {
        if (!pointOnLine(mid, l, 3)) return false;
        const lx = l.b.x - l.a.x;
        const ly = l.b.y - l.a.y;
        const lLen = Math.hypot(lx, ly);
        if (lLen < EPS) return false;
        const cosAngle = Math.abs((lx * abDir.x + ly * abDir.y) / (lLen * abLen));
        return cosAngle < 0.03; // within ~1.7° of 90°
      });

      if (!found) {
        return { ok: false, reason: 'No line passes through the exact midpoint of AB at 90°. Connect both intersections of Circle(A,B) and Circle(B,A).' };
      }
      return { ok: true, reason: 'Line bisects AB at 90° and stays locked to the midpoint during drag-testing.' };
    },
  },

  {
    id: 3,
    title: 'Angle Bisector',
    subtitle: 'Congruent Triangles · Divide ∠BAC in Half',
    prompt: 'Points B and C lie at equal distance from vertex A. Construct the exact ray bisecting ∠BAC into two congruent halves.',
    hint: 'Swing Compass(B→C) and Compass(C→B) (or Compass(B→A) and Compass(C→A)), then draw a Line from A through their intersection.',
    standardCode: 'NYS Geometry GEO-G.CO.12',
    codexTitle: 'Angle Bisector via SSS Congruence',
    codexRule: 'Marking equal distances AB = AC and intersecting equal circles from B and C creates point D with BD = CD, giving congruent triangles ΔABD ≅ ΔACD and equal half-angles.',
    buildGiven: (t) => {
      const r = 175;
      const a1 = -0.42 - t * 0.12;
      const a2 = 0.48 + t * 0.14;
      return {
        points: [
          { id: 'A', label: 'A', x: 260, y: 230 },
          { id: 'B', label: 'B', x: 260 + Math.cos(a1) * r, y: 230 + Math.sin(a1) * r },
          { id: 'C', label: 'C', x: 260 + Math.cos(a2) * r, y: 230 + Math.sin(a2) * r },
        ],
        givenLines: [
          { a: 'A', b: 'B' },
          { a: 'A', b: 'C' },
        ],
        givenCircles: [],
      };
    },
    checkBoard: (board) => {
      const A = board.points.find((p) => p.id === 'A')!;
      const B = board.points.find((p) => p.id === 'B')!;
      const C = board.points.find((p) => p.id === 'C')!;
      const u1 = { x: (B.x - A.x) / dist(A, B), y: (B.y - A.y) / dist(A, B) };
      const u2 = { x: (C.x - A.x) / dist(A, C), y: (C.y - A.y) / dist(A, C) };
      const bis = { x: u1.x + u2.x, y: u1.y + u2.y };
      const bisLen = Math.hypot(bis.x, bis.y);
      const targetAngle = Math.atan2(bis.y / bisLen, bis.x / bisLen);

      const ok = board.lines.some((l) => {
        if (!pointOnLine(A, l, 3)) return false;
        const ang = lineAngleRad(l);
        const diff = Math.abs(Math.sin(ang - targetAngle));
        return diff < 0.03;
      });
      if (!ok) {
        return { ok: false, reason: 'Draw equal-radius circles from B and C, then connect vertex A through their intersection.' };
      }
      return { ok: true, reason: 'Angle bisector splits ∠BAC into two exact congruent angles across perturbation.' };
    },
  },

  {
    id: 4,
    title: 'Perpendicular at P',
    subtitle: 'Right Angle on a Given Line',
    prompt: 'Point P sits on line AB with PA = PB. Construct an exact 90° perpendicular line passing directly through P.',
    hint: 'Use Compass(A→B) and Compass(B→A), then connect their intersection to P with the Straightedge.',
    standardCode: 'NYS Geometry GEO-G.CO.9 · GEO-G.CO.12',
    codexTitle: 'Erecting a Perpendicular at a Point',
    codexRule: 'Choosing two points A and B equidistant from P reduces erecting a perpendicular at P to constructing the perpendicular bisector of AB.',
    buildGiven: (t) => {
      const r = 135;
      const ang = t * 0.14;
      return {
        points: [
          { id: 'P', label: 'P', x: 480, y: 265 },
          { id: 'A', label: 'A', x: 480 - Math.cos(ang) * r, y: 265 - Math.sin(ang) * r },
          { id: 'B', label: 'B', x: 480 + Math.cos(ang) * r, y: 265 + Math.sin(ang) * r },
        ],
        givenLines: [{ a: 'A', b: 'B' }],
        givenCircles: [],
      };
    },
    checkBoard: (board) => {
      const A = board.points.find((p) => p.id === 'A')!;
      const B = board.points.find((p) => p.id === 'B')!;
      const P = board.points.find((p) => p.id === 'P')!;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const abLen = Math.hypot(dx, dy);

      const ok = board.lines.some((l) => {
        if (!pointOnLine(P, l, 3)) return false;
        const lx = l.b.x - l.a.x;
        const ly = l.b.y - l.a.y;
        const lLen = Math.hypot(lx, ly);
        if (lLen < EPS) return false;
        return Math.abs((lx * dx + ly * dy) / (lLen * abLen)) < 0.03;
      });
      if (!ok) {
        return { ok: false, reason: 'Construct equal circles from A and B, then draw the line through P and their intersection.' };
      }
      return { ok: true, reason: 'Exact 90° perpendicular at P holds rigid as line AB tilts.' };
    },
  },

  {
    id: 5,
    title: 'Center of a Circle',
    subtitle: 'Circle Geometry · Intersecting Chord Bisectors',
    prompt: 'Points A, B, and C lie on the rim of a hidden-center circle. Construct the perpendicular bisectors of chord AB and chord BC to locate the exact center O.',
    hint: 'Bisect AB (Compass A→B, B→A, Line between hits) and bisect BC (Compass B→C, C→B, Line between hits). Their crossing is center O.',
    standardCode: 'NYS Geometry GEO-G.C.2',
    codexTitle: 'Perpendicular Bisector of a Chord Passes Through the Center',
    codexRule: 'Every point equidistant from a chord’s endpoints lies on its perpendicular bisector; therefore the perpendicular bisectors of any two non-parallel chords intersect at the circle’s exact center.',
    buildGiven: (t) => {
      const cx = 480 + t * 18;
      const cy = 225 + t * 12;
      const R = 112;
      return {
        points: [
          { id: 'A', label: 'A', x: cx + Math.cos(2.75) * R, y: cy + Math.sin(2.75) * R },
          { id: 'B', label: 'B', x: cx + Math.cos(-1.75) * R, y: cy + Math.sin(-1.75) * R },
          { id: 'C', label: 'C', x: cx + Math.cos(-0.2) * R, y: cy + Math.sin(-0.2) * R },
        ],
        givenLines: [
          { a: 'A', b: 'B' },
          { a: 'B', b: 'C' },
        ],
        givenCircles: [],
      };
    },
    checkBoard: (board) => {
      const A = board.points.find((p) => p.id === 'A')!;
      const B = board.points.find((p) => p.id === 'B')!;
      const C = board.points.find((p) => p.id === 'C')!;
      // Compute circumcenter of A, B, C
      const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
      if (Math.abs(d) < EPS) return { ok: false, reason: 'Collinear points.' };
      const ux =
        ((A.x * A.x + A.y * A.y) * (B.y - C.y) +
          (B.x * B.x + B.y * B.y) * (C.y - A.y) +
          (C.x * C.x + C.y * C.y) * (A.y - B.y)) /
        d;
      const uy =
        ((A.x * A.x + A.y * A.y) * (C.x - B.x) +
          (B.x * B.x + B.y * B.y) * (A.x - C.x) +
          (C.x * C.x + C.y * C.y) * (B.x - A.x)) /
        d;
      const center = { x: ux, y: uy };
      const hitCenter = board.points.some((p) => !p.isGiven && dist(p, center) < 4);
      if (!hitCenter) {
        return { ok: false, reason: 'Construct the perpendicular bisectors of BOTH chord AB and chord BC — their intersection reveals the exact center.' };
      }
      return { ok: true, reason: 'Both chord bisectors intersect at the exact circumcenter O — verified under shift perturbation.' };
    },
  },
];

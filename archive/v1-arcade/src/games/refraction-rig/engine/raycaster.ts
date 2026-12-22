import {
  BOARD_H,
  BOARD_W,
  EPS,
  angleInApertures,
  dist,
  dot,
  getPieceSegment,
  getPrismEdges,
  getShutterSegment,
  intersectRayCircleAll,
  intersectRaySegment,
  normalize,
  pointToSegmentDist,
  radToDeg,
  reflect,
  refractSnell,
  sub,
  unitFromDeg,
} from './math';
import {
  BeamColor,
  BounceAnnotation,
  DynamicWorldState,
  LevelDef,
  OpticalPiece,
  PortalPair,
  RaySegment,
  RaycastResult,
  RelaySwitch,
  ShatterCrystal,
  TargetSensor,
  Vec2,
} from './types';

interface ActiveRay {
  origin: Vec2;
  dir: Vec2;
  depth: number;
  color: BeamColor;
  insidePrismId?: string;
  lastCirclePoint?: Vec2;
  portalHops?: number;
}

interface HitCandidate {
  t: number;
  point: Vec2;
  kind: 'wall' | 'gate' | 'shutter' | 'border' | 'target' | 'switch' | 'crystal' | 'portal' | 'piece' | 'circle';
  target?: TargetSensor;
  relaySwitch?: RelaySwitch;
  crystal?: ShatterCrystal;
  portal?: { pair: PortalPair; side: 'a' | 'b' };
  piece?: OpticalPiece;
  prismOutwardNormal?: Vec2;
  circleCenter?: Vec2;
  surfaceDir?: Vec2;
}

const MAX_DEPTH = 18;
const MAX_RAYS = 72;

/** Dispersive flint-glass refractive indices by wavelength (real Cauchy dispersion order: amber < emerald < cyan) */
const PRISM_IOR: Record<BeamColor, number> = {
  white: 1.4,
  amber: 1.24,
  emerald: 1.4,
  cyan: 1.56,
};

const BORDER_SEGMENTS: Array<[Vec2, Vec2]> = [
  [{ x: 0, y: 0 }, { x: BOARD_W, y: 0 }],
  [{ x: BOARD_W, y: 0 }, { x: BOARD_W, y: BOARD_H }],
  [{ x: BOARD_W, y: BOARD_H }, { x: 0, y: BOARD_H }],
  [{ x: 0, y: BOARD_H }, { x: 0, y: 0 }],
];

function acceptsColor(required: BeamColor | 'any', rayColor: BeamColor): boolean {
  if (required === 'any') return true;
  return required === rayColor;
}

export function traceLevel(
  level: LevelDef,
  pieces: OpticalPiece[],
  world?: DynamicWorldState
): RaycastResult {
  const segments: RaySegment[] = [];
  const bounces: BounceAnnotation[] = [];
  const hitTargetIds = new Set<string>();
  const hitSwitchIds = new Set<string>();
  const hitCrystalIds = new Set<string>();
  const hitStarIds = new Set<string>();
  const portalHits: Array<{ from: Vec2; to: Vec2; color: string }> = [];

  const gateOpen = world?.gateOpen ?? {};
  const brokenCrystals = world?.brokenCrystals ?? new Set<string>();
  const simSec = world?.simSec ?? 0;

  const allTargets = world?.extraTargets?.length
    ? [...level.targets, ...world.extraTargets]
    : level.targets;
  const allWalls = world?.extraWalls?.length
    ? [...level.walls, ...world.extraWalls]
    : level.walls;
  const allPortals = world?.extraPortals?.length
    ? [...(level.portals ?? []), ...world.extraPortals]
    : (level.portals ?? []);
  const allCrystals = world?.extraCrystals?.length
    ? [...(level.crystals ?? []), ...world.extraCrystals]
    : (level.crystals ?? []);
  const allSwitches = level.switches ?? [];
  const allGates = level.gates ?? [];
  const allShutters = level.shutters ?? [];
  const allStars = level.stars ?? [];

  const emitAngle = world?.extraEmitterAngleDeg ?? level.emitter.angleDeg;

  const queue: ActiveRay[] = [
    {
      origin: { x: level.emitter.x, y: level.emitter.y },
      dir: unitFromDeg(emitAngle),
      depth: 0,
      color: level.emitter.color,
      portalHops: 0,
    },
  ];

  let processed = 0;

  while (queue.length > 0 && processed < MAX_RAYS) {
    const ray = queue.shift()!;
    processed += 1;
    if (ray.depth > MAX_DEPTH) continue;

    let best: HitCandidate | null = null;
    const consider = (cand: HitCandidate) => {
      if (cand.t <= EPS * 3) return;
      if (!best || cand.t < best.t) {
        best = cand;
      }
    };

    // If ray is currently travelling INSIDE a glass prism, only intersect that prism's own edges!
    if (ray.insidePrismId) {
      const prism = pieces.find((p) => p.id === ray.insidePrismId && p.kind === 'prism');
      if (prism) {
        const edges = getPrismEdges(prism);
        for (const edge of edges) {
          const hit = intersectRaySegment(ray.origin, ray.dir, edge.a, edge.b);
          if (hit) {
            consider({
              t: hit.t,
              point: hit.point,
              kind: 'piece',
              piece: prism,
              prismOutwardNormal: edge.outwardNormal,
              surfaceDir: normalize(sub(edge.b, edge.a)),
            });
          }
        }
      }
    } else {
      // 1. Bench borders
      for (const [a, b] of BORDER_SEGMENTS) {
        const hit = intersectRaySegment(ray.origin, ray.dir, a, b);
        if (hit) consider({ t: hit.t, point: hit.point, kind: 'border' });
      }

      // 2. Opaque walls
      for (const wall of allWalls) {
        const hit = intersectRaySegment(ray.origin, ray.dir, wall.a, wall.b);
        if (hit) consider({ t: hit.t, point: hit.point, kind: 'wall' });
      }

      // 3. Sliding blast gates (retract smoothly from b toward a as openProgress goes 0 -> 1)
      for (const gate of allGates) {
        const open = Math.max(0, Math.min(1, gateOpen[gate.id] ?? 0));
        if (open >= 0.92) continue; // fully open
        const curB = {
          x: gate.a.x + (gate.b.x - gate.a.x) * (1 - open),
          y: gate.a.y + (gate.b.y - gate.a.y) * (1 - open),
        };
        const hit = intersectRaySegment(ray.origin, ray.dir, gate.a, curB);
        if (hit) consider({ t: hit.t, point: hit.point, kind: 'gate' });
      }

      // 4. Moving oscillating shutters
      for (const shutter of allShutters) {
        const seg = getShutterSegment(shutter, simSec);
        const hit = intersectRaySegment(ray.origin, ray.dir, seg.a, seg.b);
        if (hit) consider({ t: hit.t, point: hit.point, kind: 'shutter' });
      }

      // 5. Intact shatter crystals (block ray until shattered!)
      for (const crystal of allCrystals) {
        if (brokenCrystals.has(crystal.id)) continue;
        const hits = intersectRayCircleAll(ray.origin, ray.dir, { x: crystal.x, y: crystal.y }, crystal.radius);
        if (hits.length > 0) {
          consider({ t: hits[0].t, point: hits[0].point, kind: 'crystal', crystal });
        }
      }

      // 6. Relay switches (pass-through OR terminal? Terminal feels cleaner and prevents unintended bleed, OR let's make switches absorb & power cleanly)
      for (const sw of allSwitches) {
        const hits = intersectRayCircleAll(ray.origin, ray.dir, { x: sw.x, y: sw.y }, sw.radius);
        if (hits.length > 0) {
          consider({ t: hits[0].t, point: hits[0].point, kind: 'switch', relaySwitch: sw });
        }
      }

      // 7. Translation Portals (A <-> B, preserve exact beam vector!)
      for (const pair of allPortals) {
        const hitsA = intersectRayCircleAll(ray.origin, ray.dir, pair.a, pair.radius);
        if (hitsA.length > 0) {
          consider({ t: hitsA[0].t, point: hitsA[0].point, kind: 'portal', portal: { pair, side: 'a' } });
        }
        const hitsB = intersectRayCircleAll(ray.origin, ray.dir, pair.b, pair.radius);
        if (hitsB.length > 0) {
          consider({ t: hitsB[0].t, point: hitsB[0].point, kind: 'portal', portal: { pair, side: 'b' } });
        }
      }

      // 8. Target receptors
      for (const target of allTargets) {
        const hits = intersectRayCircleAll(ray.origin, ray.dir, { x: target.x, y: target.y }, target.radius);
        if (hits.length > 0) {
          consider({ t: hits[0].t, point: hits[0].point, kind: 'target', target });
        }
      }

      // 9. Optical pieces (mirrors, splitters, exact triangle prisms)
      for (const piece of pieces) {
        if (piece.kind === 'prism') {
          const edges = getPrismEdges(piece);
          for (const edge of edges) {
            const hit = intersectRaySegment(ray.origin, ray.dir, edge.a, edge.b);
            if (hit) {
              consider({
                t: hit.t,
                point: hit.point,
                kind: 'piece',
                piece,
                prismOutwardNormal: edge.outwardNormal,
                surfaceDir: normalize(sub(edge.b, edge.a)),
              });
            }
          }
        } else {
          const seg = getPieceSegment(piece);
          const hit = intersectRaySegment(ray.origin, ray.dir, seg.a, seg.b);
          if (hit) {
            consider({
              t: hit.t,
              point: hit.point,
              kind: 'piece',
              piece,
              surfaceDir: unitFromDeg(piece.angleDeg),
            });
          }
        }
      }

      // 10. Reflective circular chambers
      for (const ch of level.chambers) {
        const hits = intersectRayCircleAll(ray.origin, ray.dir, ch.center, ch.radius);
        for (const h of hits) {
          const hitAngleDeg = radToDeg(Math.atan2(h.point.y - ch.center.y, h.point.x - ch.center.x));
          if (angleInApertures(hitAngleDeg, ch.apertures)) continue;
          const radial = normalize(sub(h.point, ch.center));
          const tangent = { x: -radial.y, y: radial.x };
          consider({
            t: h.t,
            point: h.point,
            kind: 'circle',
            circleCenter: ch.center,
            surfaceDir: tangent,
          });
          break;
        }
      }
    }

    if (!best) continue;
    const hit: HitCandidate = best;

    segments.push({
      from: ray.origin,
      to: hit.point,
      depth: ray.depth,
      length: dist(ray.origin, hit.point),
      color: ray.color,
      insideGlass: Boolean(ray.insidePrismId),
    });

    // Non-blocking Star Shards along this ray segment!
    if (!ray.insidePrismId && allStars.length > 0) {
      for (const star of allStars) {
        if (pointToSegmentDist({ x: star.x, y: star.y }, ray.origin, hit.point) <= star.radius + 3) {
          hitStarIds.add(star.id);
        }
      }
    }

    if (hit.kind === 'target' && hit.target) {
      if (acceptsColor(hit.target.requiredColor, ray.color)) {
        hitTargetIds.add(hit.target.id);
      }
      continue;
    }

    if (hit.kind === 'switch' && hit.relaySwitch) {
      if (acceptsColor(hit.relaySwitch.requiredColor, ray.color)) {
        hitSwitchIds.add(hit.relaySwitch.id);
      }
      continue;
    }

    if (hit.kind === 'crystal' && hit.crystal) {
      hitCrystalIds.add(hit.crystal.id);
      continue;
    }

    if (hit.kind === 'portal' && hit.portal) {
      const hops = ray.portalHops ?? 0;
      if (hops < 3) {
        const exitCenter = hit.portal.side === 'a' ? hit.portal.pair.b : hit.portal.pair.a;
        const exitPoint = {
          x: exitCenter.x + ray.dir.x * (hit.portal.pair.radius + 2.5),
          y: exitCenter.y + ray.dir.y * (hit.portal.pair.radius + 2.5),
        };
        portalHits.push({ from: hit.point, to: exitPoint, color: hit.portal.pair.color });
        queue.push({
          origin: exitPoint,
          dir: ray.dir, // Rigid vector translation!
          depth: ray.depth + 1,
          color: ray.color,
          portalHops: hops + 1,
        });
      }
      continue;
    }

    if (hit.kind === 'wall' || hit.kind === 'gate' || hit.kind === 'shutter' || hit.kind === 'border') {
      continue;
    }

    if (hit.kind === 'piece' && hit.piece && hit.surfaceDir) {
      // EXACT SNELL'S LAW GLASS PRISM
      if (hit.piece.kind === 'prism' && hit.prismOutwardNormal) {
        const entering = !ray.insidePrismId;
        // Normal must oppose ray.dir
        let normal = entering ? hit.prismOutwardNormal : { x: -hit.prismOutwardNormal.x, y: -hit.prismOutwardNormal.y };
        if (dot(ray.dir, normal) > 0) {
          normal = { x: -normal.x, y: -normal.y };
        }
        const incomingFromHit = { x: -ray.dir.x, y: -ray.dir.y };
        const cosI = Math.max(0, Math.min(1, dot(incomingFromHit, normal)));
        const incidenceDeg = radToDeg(Math.acos(cosI));

        if (entering) {
          const wavelengths: BeamColor[] =
            ray.color === 'white' ? ['cyan', 'emerald', 'amber'] : [ray.color];

          let primaryRefracted: Vec2 | null = null;
          let primaryRefDeg = 0;

          for (const col of wavelengths) {
            const nGlass = PRISM_IOR[col];
            const refracted = refractSnell(ray.dir, normal, 1.0, nGlass);
            if (refracted) {
              if (!primaryRefracted || col === 'emerald') {
                primaryRefracted = refracted;
                primaryRefDeg = radToDeg(Math.acos(Math.max(0, Math.min(1, dot(refracted, { x: -normal.x, y: -normal.y })))));
              }
              queue.push({
                origin: {
                  x: hit.point.x + refracted.x * EPS * 12,
                  y: hit.point.y + refracted.y * EPS * 12,
                },
                dir: refracted,
                depth: ray.depth + 1,
                color: col,
                insidePrismId: hit.piece.id,
                portalHops: ray.portalHops,
              });
            }
          }

          bounces.push({
            point: hit.point,
            normal,
            incomingDir: incomingFromHit,
            reflectedDir: primaryRefracted ?? ray.dir,
            surfaceDir: hit.surfaceDir,
            incidenceDeg,
            grazingDeg: Math.max(0, 90 - incidenceDeg),
            refractedDeg: primaryRefDeg,
            sourceKind: 'prism',
            color: ray.color,
          });
        } else {
          // Exiting glass -> air (or Total Internal Reflection!)
          const nGlass = PRISM_IOR[ray.color];
          const refracted = refractSnell(ray.dir, normal, nGlass, 1.0);
          if (refracted) {
            queue.push({
              origin: {
                x: hit.point.x + refracted.x * EPS * 12,
                y: hit.point.y + refracted.y * EPS * 12,
              },
              dir: refracted,
              depth: ray.depth + 1,
              color: ray.color,
              insidePrismId: undefined,
              portalHops: ray.portalHops,
            });
          } else {
            // Real Total Internal Reflection inside glass!
            const tirDir = reflect(ray.dir, normal);
            queue.push({
              origin: {
                x: hit.point.x + tirDir.x * EPS * 12,
                y: hit.point.y + tirDir.y * EPS * 12,
              },
              dir: tirDir,
              depth: ray.depth + 1,
              color: ray.color,
              insidePrismId: hit.piece.id,
              portalHops: ray.portalHops,
            });
          }
        }
        continue;
      }

      // Mirror or Beam Splitter
      const tDir = hit.surfaceDir;
      let normal = { x: -tDir.y, y: tDir.x };
      if (dot(ray.dir, normal) > 0) {
        normal = { x: -normal.x, y: -normal.y };
      }

      const incomingFromHit = { x: -ray.dir.x, y: -ray.dir.y };
      const reflectedDir = reflect(ray.dir, normal);
      const cosI = Math.max(0, Math.min(1, dot(incomingFromHit, normal)));
      const incidenceDeg = radToDeg(Math.acos(cosI));
      const grazingDeg = Math.max(0, 90 - incidenceDeg);

      bounces.push({
        point: hit.point,
        normal,
        incomingDir: incomingFromHit,
        reflectedDir,
        surfaceDir: tDir,
        incidenceDeg,
        grazingDeg,
        sourceKind: hit.piece.kind,
        color: ray.color,
      });

      queue.push({
        origin: {
          x: hit.point.x + reflectedDir.x * EPS * 6,
          y: hit.point.y + reflectedDir.y * EPS * 6,
        },
        dir: reflectedDir,
        depth: ray.depth + 1,
        color: ray.color,
        portalHops: ray.portalHops,
      });

      if (hit.piece.kind === 'splitter') {
        queue.push({
          origin: {
            x: hit.point.x + ray.dir.x * EPS * 10,
            y: hit.point.y + ray.dir.y * EPS * 10,
          },
          dir: ray.dir,
          depth: ray.depth + 1,
          color: ray.color,
          portalHops: ray.portalHops,
        });
      }
      continue;
    }

    if (hit.kind === 'circle' && hit.circleCenter && hit.surfaceDir) {
      let normal = normalize(sub(hit.point, hit.circleCenter));
      if (dot(ray.dir, normal) > 0) {
        normal = { x: -normal.x, y: -normal.y };
      }
      const incomingFromHit = { x: -ray.dir.x, y: -ray.dir.y };
      const reflectedDir = reflect(ray.dir, normal);
      const cosI = Math.max(0, Math.min(1, dot(incomingFromHit, normal)));
      const incidenceDeg = radToDeg(Math.acos(cosI));
      const grazingDeg = Math.max(0, 90 - incidenceDeg);

      bounces.push({
        point: hit.point,
        normal,
        incomingDir: incomingFromHit,
        reflectedDir,
        surfaceDir: hit.surfaceDir,
        incidenceDeg,
        grazingDeg,
        sourceKind: 'circle',
        color: ray.color,
        circleCenter: hit.circleCenter,
        chordLength: ray.lastCirclePoint ? dist(ray.lastCirclePoint, hit.point) : undefined,
      });

      queue.push({
        origin: {
          x: hit.point.x + reflectedDir.x * EPS * 8,
          y: hit.point.y + reflectedDir.y * EPS * 8,
        },
        dir: reflectedDir,
        depth: ray.depth + 1,
        color: ray.color,
        lastCirclePoint: hit.point,
        portalHops: ray.portalHops,
      });
    }
  }

  const solved =
    !level.isSandbox &&
    allTargets.length > 0 &&
    allTargets.every((t) => hitTargetIds.has(t.id));

  return {
    segments,
    bounces,
    hitTargetIds,
    hitSwitchIds,
    hitCrystalIds,
    hitStarIds,
    portalHits,
    solved,
  };
}

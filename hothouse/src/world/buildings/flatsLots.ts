import { clamp, yawOf } from '@/core/math';
import { Rng } from '@/core/rng';
import { distToPolyline, obb, type P2, type Poly } from '../geom';
import { isReserved } from '../interiors';
import type { RoadGraph, RoadKind } from '../roads/RoadGraph';
import type { Block } from '../roads/RoadMesher';
import type { Lot } from './lots';
import type { BuildingSpec, LotFrame } from './styles';

/** A wall along a block edge that faces a highway (Route 9): houses back onto it. */
export interface SoundWall {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  /** Unit normal pointing toward the highway. */
  readonly nx: number;
  readonly nz: number;
}

export interface FlatsBlockPlan {
  lots: Lot[];
  specs: BuildingSpec[];
  walls: SoundWall[];
}

/** Suburban form: lot frontage and depth, setbacks (metres). */
export const FLATS_FORM = {
  frontage: [19, 25] as const,
  depth: 38,
  /** Half-depth below which a block is split down the middle with no end lots. */
  splitBelow: 44,
  frontSetback: [6, 9] as const,
  sideGap: 2.0,
  backyard: 8,
  carport: 3.8,
};

interface Side {
  /** Outward normal (unit, world) and the along-side axis (unit, world). */
  nx: number;
  nz: number;
  ax: number;
  az: number;
  /** Lots run along [a0, a1] (OBB coordinate along the side) at normal offset [n0, n1]. */
  a0: number;
  a1: number;
  n0: number;
  n1: number;
  /** OBB axis the side runs along: 'u' (long sides) or 'v' (end sides). */
  along: 'u' | 'v';
  kind: RoadKind;
  /** Both ends meet a street (long sides); end sides abut back yards. */
  cornerEnds: boolean;
}

/**
 * Palmetto Flats blocks are double-loaded: lots face every street, back yards meet in the middle,
 * and a deep block keeps a short row of end lots between the long sides. Halcyon Boulevard
 * frontage becomes a strip of shops with parking, Route 9 gets a sound wall, and reserved ground
 * (landmarks, Ofelia's) is left empty for its owner to build.
 */
export function planFlatsBlock(block: Block, graph: RoadGraph, seed: number): FlatsBlockPlan {
  const rng = new Rng(seed ^ (block.id * 7919 + 17));
  const box = obb(block.inner);
  const U: P2 = [box.ux, box.uz];
  const V: P2 = [-box.uz, box.ux];
  const C: P2 = [box.cx, box.cz];
  const at = (u: number, v: number): P2 => [C[0] + U[0] * u + V[0] * v, C[1] + U[1] * u + V[1] * v];
  const { hu, hv } = box;
  const kindAt = (nx: number, nz: number, h: number): RoadKind => {
    const px = C[0] + nx * (h + 6), pz = C[1] + nz * (h + 6);
    let best: RoadKind = 'street';
    let bd = Infinity;
    for (const eid of block.edges) {
      const e = graph.edges[eid]!;
      const d = distToPolyline(px, pz, e.points);
      if (d < bd) {
        bd = d;
        best = e.kind;
      }
    }
    return best;
  };
  const split = hv <= FLATS_FORM.splitBelow;
  const dLong = split ? hv : FLATS_FORM.depth;
  const sides: Side[] = [
    { nx: V[0], nz: V[1], ax: U[0], az: U[1], a0: -hu, a1: hu, n0: hv - dLong, n1: hv, along: 'u', kind: kindAt(V[0], V[1], hv), cornerEnds: true },
    { nx: -V[0], nz: -V[1], ax: U[0], az: U[1], a0: -hu, a1: hu, n0: -hv, n1: -hv + dLong, along: 'u', kind: kindAt(-V[0], -V[1], hv), cornerEnds: true },
  ];
  if (!split && 2 * hv - 2 * dLong >= 14) {
    const dEnd = Math.min(34, hu - 12);
    if (dEnd >= 22) {
      sides.push(
        { nx: U[0], nz: U[1], ax: V[0], az: V[1], a0: -hv + dLong, a1: hv - dLong, n0: hu - dEnd, n1: hu, along: 'v', kind: kindAt(U[0], U[1], hu), cornerEnds: false },
        { nx: -U[0], nz: -U[1], ax: V[0], az: V[1], a0: -hv + dLong, a1: hv - dLong, n0: -hu, n1: -hu + dEnd, along: 'v', kind: kindAt(-U[0], -U[1], hu), cornerEnds: false },
      );
    }
  }
  const plan: FlatsBlockPlan = { lots: [], specs: [], walls: [] };
  for (const s of sides) {
    // A world point for a side: `a` along it, `n` along its normal axis (OBB coordinates).
    const pt = (a: number, n: number): P2 => (s.along === 'u' ? at(a, n) : at(n, a));
    if (s.kind === 'highway') {
      // Houses back onto a stucco sound wall instead of facing the highway.
      // Reserved ground (Ofelia's block) is someone else's: the wall stops at it.
      const edge = s.n1 > 0 ? s.n1 - 1.2 : s.n0 + 1.2;
      for (const [f0, f1] of freeIntervals(s.a0, s.a1, (a) => {
        const p = pt(a, edge);
        return isReserved(p[0], p[1]);
      })) {
        if (f1 - f0 < 6) continue;
        const p0 = pt(f0 + 0.5, edge), p1 = pt(f1 - 0.5, edge);
        plan.walls.push({ x0: p0[0], z0: p0[1], x1: p1[0], z1: p1[1], nx: s.nx, nz: s.nz });
      }
      continue;
    }
    // Free stretches along the side (reserved ground is someone else's).
    const midN = (s.n0 + s.n1) / 2;
    for (const [f0, f1] of freeIntervals(s.a0, s.a1, (a) => {
      const p = pt(a, midN);
      return isReserved(p[0], p[1]);
    })) {
      const len = f1 - f0;
      if (s.kind === 'boulevard') {
        if (len >= 34) commercialStrip(plan, s, f0, f1, pt, block, rng);
        else addEmptyLot(plan, s, f0, f1, pt, block);
        continue;
      }
      const target = rng.range(FLATS_FORM.frontage[0], FLATS_FORM.frontage[1]);
      const count = Math.max(1, Math.round(len / target));
      if (len / count < 14) {
        addEmptyLot(plan, s, f0, f1, pt, block);
        continue;
      }
      // Jittered widths that still tile the stretch exactly.
      const ws: number[] = [];
      for (let i = 0; i < count; i++) ws.push(1 + rng.range(-0.1, 0.1));
      const sum = ws.reduce((x, y) => x + y, 0);
      let a = f0;
      for (let i = 0; i < count; i++) {
        const w = (ws[i]! / sum) * len;
        const atStart = s.cornerEnds && i === 0 && f0 <= s.a0 + 0.01;
        const atEnd = s.cornerEnds && i === count - 1 && f1 >= s.a1 - 0.01;
        houseLot(plan, s, a, a + w, pt, block, rng, atStart, atEnd);
        a += w;
      }
    }
  }
  return plan;
}

/** Sub-ranges of [a0, a1] where `blocked` is false, sampled every 2 m. */
function freeIntervals(a0: number, a1: number, blocked: (a: number) => boolean): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let start: number | null = null;
  const step = 2;
  for (let a = a0; a <= a1 + 1e-6; a += step) {
    const aa = Math.min(a, a1);
    const b = blocked(aa);
    if (!b && start === null) start = aa;
    if (b && start !== null) {
      if (aa - start > 4) out.push([start, aa - step * 0.5]);
      start = null;
    }
    if (aa >= a1) break;
  }
  if (start !== null && a1 - start > 4) out.push([start, a1]);
  return out;
}

type Pt = (a: number, n: number) => P2;

function lotPoly(s: Side, a0: number, a1: number, pt: Pt): Poly {
  return [pt(a0, s.n0), pt(a1, s.n0), pt(a1, s.n1), pt(a0, s.n1)];
}

function addEmptyLot(plan: FlatsBlockPlan, s: Side, a0: number, a1: number, pt: Pt, block: Block): void {
  plan.lots.push({ poly: lotPoly(s, a0, a1, pt), block: block.id, district: block.district, frontage: false });
}

/** The house's frame: origin at the house front centre, yaw facing the street. */
function frameFor(s: Side, a0: number, a1: number, front: number, offset: number, pt: Pt): { ox: number; oz: number; yaw: number; Xx: number; Xz: number } {
  const mid = pt((a0 + a1) / 2, sideOuter(s));
  const yaw = yawOf(s.nx, s.nz);
  const Xx = Math.cos(yaw), Xz = -Math.sin(yaw);
  return { ox: mid[0] - s.nx * front + Xx * offset, oz: mid[1] - s.nz * front + Xz * offset, yaw, Xx, Xz };
}

/** OBB normal coordinate of the side's street edge (the extreme farthest from the block centre). */
function sideOuter(s: Side): number {
  return Math.abs(s.n1) >= Math.abs(s.n0) ? s.n1 : s.n0;
}

function localFrame(poly: Poly, f: { ox: number; oz: number; Xx: number; Xz: number }, nx: number, nz: number): { x0: number; x1: number; z0: number; z1: number } {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [px, pz] of poly) {
    const dx = px - f.ox, dz = pz - f.oz;
    const x = dx * f.Xx + dz * f.Xz;
    const z = -(dx * nx + dz * nz);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, x1, z0, z1 };
}

function houseLot(plan: FlatsBlockPlan, s: Side, a0: number, a1: number, pt: Pt, block: Block, rng: Rng, atStart: boolean, atEnd: boolean): void {
  const poly = lotPoly(s, a0, a1, pt);
  const lotW = a1 - a0;
  const lotD = Math.abs(s.n1 - s.n0);
  const front = rng.range(FLATS_FORM.frontSetback[0], FLATS_FORM.frontSetback[1]);
  const drive: -1 | 1 = rng.chance(0.5) ? 1 : -1;
  const roomForCarport = lotW - FLATS_FORM.carport - 2 * FLATS_FORM.sideGap;
  const W = clamp(rng.range(10.5, 15), 8, roomForCarport);
  const D = clamp(rng.range(9.5, 13), 8, lotD - front - FLATS_FORM.backyard);
  if (W < 8 || D < 8 || roomForCarport < 8) {
    plan.lots.push({ poly, block: block.id, district: block.district, frontage: false });
    return;
  }
  // Shift the house away from the driveway side so the carport fits beside it.
  const offset = -drive * (FLATS_FORM.carport / 2);
  const f = frameFor(s, a0, a1, front, offset, pt);
  const lf = localFrame(poly, f, s.nx, s.nz);
  // Which local side (−x / +x) is the block corner: the along axis may run either way in local x.
  const alongDotX = s.ax * f.Xx + s.az * f.Xz;
  const startIsLeft = alongDotX > 0;
  const frame: LotFrame = {
    ...lf, drive,
    streetLeft: startIsLeft ? atStart : atEnd,
    streetRight: startIsLeft ? atEnd : atStart,
  };
  plan.lots.push({ poly, block: block.id, district: block.district, frontage: true });
  plan.specs.push({
    style: 'bungalow', w: W, d: D, floors: 1, seed: rng.int(1, 1 << 30), corner: null,
    x: f.ox, y: 0, z: f.oz, yaw: f.yaw, lot: frame,
  });
}

function commercialStrip(plan: FlatsBlockPlan, s: Side, a0: number, a1: number, pt: Pt, block: Block, rng: Rng): void {
  const poly = lotPoly(s, a0, a1, pt);
  const lotD = Math.abs(s.n1 - s.n0);
  const len = a1 - a0;
  const front = clamp(rng.range(17, 21), 12, lotD - 16);
  const W = len - rng.range(6, 10);
  const D = clamp(rng.range(13, 16), 10, lotD - front - 3);
  const f = frameFor(s, a0, a1, front, 0, pt);
  const lf = localFrame(poly, f, s.nx, s.nz);
  plan.lots.push({ poly, block: block.id, district: block.district, frontage: true });
  plan.specs.push({
    style: 'stripMall', w: W, d: D, floors: 1, seed: rng.int(1, 1 << 30), corner: null,
    x: f.ox, y: 0, z: f.oz, yaw: f.yaw, lot: { ...lf, drive: 1, streetLeft: false, streetRight: false },
  });
}

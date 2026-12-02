import { Vector3 } from 'three';
import { clamp } from '@/core/math';
import type { Rng } from '@/core/rng';
import { SurfFlag, WinStyle, type MeshBuilder } from '@/render/geo/MeshBuilder';
import type { Poly } from '../geom';
import type { GlowCard } from '../props/streetProps';
import type { ShrubKind } from '../vegetation/Shrubs';
import { awning, facade, outward, parapetRoof, rectFootprint, roofClutter, slab, toWorld, type SignRequest } from './kit';
import type { BuildingResult, BuildingSpec } from './styles';

/** Rectangle between local x0…x1, z0…z1, oriented like `rectFootprint`. */
export function rect(x0: number, x1: number, z0: number, z1: number): Poly {
  return [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];
}

const BUNGALOW_WALLS = ['#BDE8D8', '#FFD1B5', '#FBE5A0', '#C9DDF2', '#E3D3F2', '#F9B6A6', '#F6F2EA', '#C9F0C0', '#FFE7C9', '#A9E3EB', '#F7C3D2'];
const BUNGALOW_DOORS = ['#21B7AA', '#FF6FA3', '#2E86C1', '#E9A93C', '#6F5BD8', '#F2665A', '#1F4E79', '#3E8E7E'];
const TILE_ROOFS = ['#C9673F', '#D07A4E', '#E8E2D6', '#B85A3A'];
const SHINGLE_ROOFS = ['#7D8187', '#6E6258', '#8C8A7C', '#5E6E66', '#9A7B63'];
const METAL_ROOFS = ['#C8D3D9', '#8FB5B0', '#B9BCC2'];

/** Original shop names for the Flats' strip malls. */
export const FLATS_SHOPS = [
  'Spin Cycle Laundry', 'Nailed It Nails', 'Cloud Nine-ish Vapes', 'Tax Relax', 'Donut Panic', 'Lucky Wok',
  'Cuts by Cookie', 'Pho Real', 'Bait & Switch Tackle', 'Mattress Mondo', 'Smile Gator Dental', 'Palm Tree Pawn',
  'Croqueta Express', 'Dolly’s Dry Cleaning', 'Copy Cat Printing', 'Vitamin Hut', 'Hurricane Shutter Depot',
  'Thrift Ahoy', 'Waffle Wagon', 'Bahama Tan', 'Insure-a-Palm', 'Liquor Lagoon', 'Dollar Daze', 'Kickin’ Chicken',
];

export interface FlatsCtx {
  b: MeshBuilder;
  s: BuildingSpec;
  rng: Rng;
  out: BuildingResult;
}

/** A sign in the building's local frame. */
export function signAt(ctx: FlatsCtx, req: Omit<SignRequest, 'position' | 'yaw' | 'seed'> & { x: number; y: number; z: number; yawLocal?: number }): void {
  const p = toWorld(ctx.b, req.x, req.y, req.z);
  ctx.out.signs.push({
    text: req.text, kind: req.kind, font: req.font, color: req.color, accent: req.accent, width: req.width, height: req.height,
    ...(req.vertical ? { vertical: true } : {}),
    position: p, yaw: ctx.s.yaw + (req.yawLocal ?? 0), seed: ctx.rng.int(0, 1 << 30),
  });
}

/** A solid (collision only) in the building's local frame. */
function solid(ctx: FlatsCtx, cx: number, y0: number, cz: number, sx: number, sy: number, sz: number): void {
  ctx.out.solids.push({ cx, cy: y0 + sy / 2, cz, hx: sx / 2, hy: sy / 2, hz: sz / 2 });
}

/** A planted thing at a local point. */
function plant(ctx: FlatsCtx, kind: ShrubKind, x: number, z: number, yawLocal: number, sx: number, sy = sx, sz = sx): void {
  const p = toWorld(ctx.b, x, 0, z);
  ctx.out.shrubs.push({ kind, x: p.x, y: p.y, z: p.z, yaw: ctx.s.yaw + yawLocal, sx, sy, sz });
}

/** A lamp pool on the ground under a local point. */
function glow(ctx: FlatsCtx, x: number, z: number, radius: number, color: string, intensity: number): void {
  const p = toWorld(ctx.b, x, 0, z);
  ctx.out.glows.push({ x: p.x, y: 0, z: p.z, radius, color, intensity } satisfies GlowCard);
}

/** Hip roof over a rectangle (centre cx, cz; half extents hx, hz) with its eaves at y. */
export function hipRoof2(b: MeshBuilder, cx: number, cz: number, hx: number, hz: number, y: number, pitch: number, color: string, fascia: string, style: number, cell: readonly [number, number]): void {
  const alongX = hx >= hz;
  const h = Math.min(hx, hz) * Math.tan(pitch);
  const r0 = alongX ? [cx - (hx - hz), y + h, cz] as const : [cx, y + h, cz - (hz - hx)] as const;
  const r1 = alongX ? [cx + (hx - hz), y + h, cz] as const : [cx, y + h, cz + (hz - hx)] as const;
  const c0 = [cx + hx, y, cz - hz] as const;
  const c1 = [cx - hx, y, cz - hz] as const;
  const c2 = [cx - hx, y, cz + hz] as const;
  const c3 = [cx + hx, y, cz + hz] as const;
  b.surface(color, 0.82, style === WinStyle.METAL_ROOF ? 0.5 : 0, 0, SurfFlag.WET).windows(cell[0], cell[1], style, 21);
  if (alongX) {
    b.quad(c0, c1, r0, r1);
    b.quad(c2, c3, r1, r0);
    tri(b, c1, c2, r0);
    tri(b, c3, c0, r1);
  } else {
    b.quad(c1, c2, r1, r0);
    b.quad(c3, c0, r0, r1);
    tri(b, c0, c1, r0);
    tri(b, c2, c3, r1);
  }
  b.surface(fascia, 0.75, 0, 0, SurfFlag.WET).noWindows();
  const ring: Poly = [[cx + hx, cz - hz], [cx - hx, cz - hz], [cx - hx, cz + hz], [cx + hx, cz + hz]];
  facade(b, ring, [{ y0: y - 0.24, y1: y }]);
  b.cap(ring, y - 0.24, -1);
}

/** Side-gabled roof: ridge along X over z0…z1, gables at x = ±w/2. */
function gable(b: MeshBuilder, w: number, z0: number, z1: number, y: number, pitch: number, color: string, gableColor: string, style: number): void {
  const cz = (z0 + z1) / 2, d = z1 - z0;
  const h = (d / 2) * Math.tan(pitch);
  const x0 = -w / 2, x1 = w / 2;
  b.surface(color, 0.65, style === WinStyle.METAL_ROOF ? 0.55 : 0, 0, SurfFlag.WET).windows(style === WinStyle.METAL_ROOF ? 0.6 : 0.9, 0.35, style, 3);
  b.quad([x1, y, z0], [x0, y, z0], [x0, y + h, cz], [x1, y + h, cz]);
  b.quad([x0, y, z1], [x1, y, z1], [x1, y + h, cz], [x0, y + h, cz]);
  b.noWindows();
  b.surface(gableColor, 0.88, 0, 0, SurfFlag.WET);
  tri(b, [x0, y, z0], [x0, y, z1], [x0, y + h, cz]);
  tri(b, [x1, y, z1], [x1, y, z0], [x1, y + h, cz]);
  // Soffit under the eaves.
  b.cap(outward(rect(x0, x1, z0, z1)), y - 0.02, -1);
}

function tri(b: MeshBuilder, p0: readonly number[], p1: readonly number[], p2: readonly number[]): void {
  const e1 = new Vector3(p1[0]! - p0[0]!, p1[1]! - p0[1]!, p1[2]! - p0[2]!);
  const e2 = new Vector3(p2[0]! - p0[0]!, p2[1]! - p0[1]!, p2[2]! - p0[2]!);
  const n = new Vector3().crossVectors(e1, e2).normalize();
  const l1 = e1.length();
  const u2 = e2.dot(e1) / (l1 || 1);
  const v2 = Math.sqrt(Math.max(0, e2.lengthSq() - u2 * u2));
  const a = b.vertex(p0[0]!, p0[1]!, p0[2]!, n.x, n.y, n.z, 0, 0);
  const c = b.vertex(p1[0]!, p1[1]!, p1[2]!, n.x, n.y, n.z, l1, 0);
  const d = b.vertex(p2[0]!, p2[1]!, p2[2]!, n.x, n.y, n.z, u2, v2);
  b.triangle(a, c, d);
}

type FenceKind = 'privacy' | 'picket' | 'wall' | 'none';

/** A straight fence run from (x0, z0) to (x1, z1) in local space. */
function fence(ctx: FlatsCtx, kind: FenceKind, x0: number, z0: number, x1: number, z1: number, wallColor: string): void {
  if (kind === 'none') return;
  const { b } = ctx;
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.5) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const h = kind === 'privacy' ? 1.8 : kind === 'wall' ? 1.15 : 1.05;
  const t = kind === 'wall' ? 0.2 : 0.07;
  if (kind === 'privacy') b.surface('#9C7A58', 0.9, 0, 0, SurfFlag.WET).windows(0.16, 0.16, WinStyle.DECK, 5);
  else if (kind === 'picket') b.surface('#F4F0E8', 0.8, 0, 0, SurfFlag.WET).windows(0.6, 1, WinStyle.STRIPES, 2);
  else b.surface(wallColor, 0.9, 0, 0, SurfFlag.WET).noWindows();
  b.boxOn(cx, 0, cz, alongX ? len : t, h, alongX ? t : len);
  if (kind === 'wall') {
    b.surface('#F4F0E8', 0.75, 0, 0, SurfFlag.WET).noWindows();
    b.boxOn(cx, h, cz, alongX ? len + 0.06 : t + 0.08, 0.06, alongX ? t + 0.08 : len + 0.06);
  }
  b.noWindows();
  solid(ctx, cx, 0, cz, alongX ? len : Math.max(t, 0.1), h, alongX ? Math.max(t, 0.1) : len);
}

// ── Bungalow ────────────────────────────────────────────────────────────────

/**
 * A single-storey Florida bungalow on its lot: pastel stucco on a raised stem wall, louvred or
 * punched windows, a hip, side-gabled or flat mid-century roof, an optional front porch, a carport
 * and driveway on one side, a front walk and mailbox, fences, an AC unit, sometimes a pool, and
 * garden planting along the front.
 */
export function bungalow(ctx: FlatsCtx): void {
  const { b, s, rng, out } = ctx;
  const lot = s.lot!;
  const W = s.w, D = s.d;
  const drive = lot.drive;
  const wall = rng.pick(BUNGALOW_WALLS);
  const trim = rng.chance(0.75) ? '#FFFFFF' : '#FFF7EC';
  const base = rng.pick(['#D8CFC2', '#CFC5B6', '#E2D8CA']);
  const door = rng.pick(BUNGALOW_DOORS);
  const plinth = rng.range(0.38, 0.58);
  const wallH = rng.range(2.75, 3.05);
  const top = plinth + wallH;
  out.name = 'house';
  const body = outward(rectFootprint(W, D));
  b.surface(base, 0.92, 0, 0, SurfFlag.WET).noWindows();
  facade(b, body, [{ y0: 0, y1: plinth }]);
  b.surface(wall, 0.9, 0, 0, SurfFlag.WET);
  const winStyle = rng.chance(0.62) ? WinStyle.SHUTTERED : WinStyle.PUNCHED;
  facade(b, body, [{ y0: plinth, y1: top, win: [rng.range(2.6, 3.2), wallH, winStyle, s.seed % 97] }], 1.2);
  // Front door with its stoop; a porch on about half the houses.
  const doorX = -drive * clamp(W * 0.16, 1.0, 2.4);
  const porch = rng.chance(0.55);
  const porchD = porch ? rng.range(1.8, 2.4) : 0;
  b.surface(door, 0.55, 0, 0, SurfFlag.WET);
  b.boxOn(doorX, plinth, -0.04, 1.0, 2.15, 0.1);
  b.surface(trim, 0.7, 0, 0, SurfFlag.WET);
  b.boxOn(doorX, plinth + 2.15, -0.06, 1.3, 0.14, 0.14);
  if (porch) {
    const pw = clamp(rng.range(3.8, 5.6), 3, W - 1.6);
    const px = clamp(doorX, -W / 2 + pw / 2 + 0.3, W / 2 - pw / 2 - 0.3);
    b.surface(base, 0.88, 0, 0, SurfFlag.WET).windows(0.6, 0.6, WinStyle.PAVERS, 4);
    slab(b, rect(px - pw / 2, px + pw / 2, -porchD, 0), 0, plinth);
    b.noWindows();
    b.surface(trim, 0.75, 0, 0, SurfFlag.WET);
    for (const x of [px - pw / 2 + 0.2, px + pw / 2 - 0.2]) {
      b.boxOn(x, plinth, -porchD + 0.18, 0.16, wallH - 0.06, 0.16);
      solid(ctx, x, 0, -porchD + 0.18, 0.2, top, 0.2);
    }
    b.surface(base, 0.9, 0, 0, SurfFlag.WET);
    b.boxOn(px, 0, -porchD - 0.45, 1.6, plinth * 0.5, 0.9);
  } else {
    b.surface(base, 0.9, 0, 0, SurfFlag.WET);
    b.boxOn(doorX, 0, -0.5, 1.5, plinth, 1.0);
  }
  // Roof: hip in tile or shingle, side gable, or a flat mid-century slab with a deep overhang.
  const roof = rng.weighted([['hipTile', 4], ['hipShingle', 2.4], ['gable', 3], ['flat', 1.4]] as const, ([, w]) => w)![0];
  const z0 = -porchD - 0.5, z1 = D + 0.55;
  if (roof === 'hipTile' || roof === 'hipShingle') {
    const tile = roof === 'hipTile';
    hipRoof2(b, 0, (z0 + z1) / 2, W / 2 + 0.55, (z1 - z0) / 2, top, rng.range(0.36, 0.46), rng.pick(tile ? TILE_ROOFS : SHINGLE_ROOFS), trim, tile ? WinStyle.BARREL_TILE : WinStyle.SHINGLE, tile ? [0.42, 0.34] : [0.9, 0.35]);
  } else if (roof === 'gable') {
    const metal = rng.chance(0.35);
    gable(b, W + 1.0, z0, z1, top, rng.range(0.38, 0.5), rng.pick(metal ? METAL_ROOFS : SHINGLE_ROOFS), wall, metal ? WinStyle.METAL_ROOF : WinStyle.SHINGLE);
  } else {
    b.surface(rng.pick(['#E9E2D8', '#DAD3C8']), 0.9, 0, 0, SurfFlag.WET).windows(1.2, 1.2, WinStyle.GRAVEL, 7);
    slab(b, rect(-W / 2 - 0.9, W / 2 + 0.9, z0 - 0.4, z1 + 0.3), top, top + 0.3, true);
    b.noWindows();
    b.surface(door, 0.7, 0, 0, SurfFlag.WET);
    facade(b, outward(rect(-W / 2 - 0.92, W / 2 + 0.92, z0 - 0.42, z1 + 0.32)), [{ y0: top + 0.12, y1: top + 0.3 }]);
  }
  out.boxes.push({ cx: 0, cy: top / 2 + 0.6, cz: D / 2, hx: W / 2, hy: top / 2 + 0.6, hz: D / 2 });
  out.height = Math.max(out.height, top + 2);

  // Carport and driveway on the drive side, a walk to the door, and the mailbox by the curb.
  const cw = 3.8;
  const cx = drive * (W / 2 + cw / 2 + 0.05);
  const hasCarport = rng.chance(0.75);
  if (hasCarport) {
    b.surface(trim, 0.75, 0, 0, SurfFlag.WET);
    const ox = drive * (W / 2 + cw - 0.15);
    for (const z of [0.5, 6.2]) {
      b.boxOn(ox, 0, z, 0.14, top - 0.3, 0.14);
      solid(ctx, ox, 0, z, 0.2, top - 0.3, 0.2);
    }
    b.surface(rng.pick([trim, '#E8E2D8']), 0.8, 0, 0, SurfFlag.WET);
    slab(b, rect(Math.min(cx - cw / 2, cx + cw / 2), Math.max(cx - cw / 2, cx + cw / 2), 0.2, 6.6), top - 0.32, top - 0.14, true);
  }
  b.surface('#CFC8BC', 0.88, 0, 0, SurfFlag.WET).windows(1.4, 1.4, WinStyle.CONCRETE, 3);
  b.cap(outward(rect(cx - 1.5, cx + 1.5, lot.z0, 6.6)), 0.012, 1);
  b.surface('#E2D6C2', 0.85, 0, 0, SurfFlag.WET).windows(0.5, 0.5, WinStyle.PAVERS, 6);
  const walkEnd = porch ? -porchD - 0.9 : -1.0;
  if (walkEnd - lot.z0 > 0.5) b.cap(outward(rect(doorX - 0.55, doorX + 0.55, lot.z0, walkEnd)), 0.01, 1);
  b.noWindows();
  const mx = cx + drive * 1.95, mz = lot.z0 + 0.45;
  b.surface('#6B5A4A', 0.8, 0, 0, SurfFlag.WET);
  b.boxOn(mx, 0, mz, 0.09, 1.0, 0.09);
  b.surface(rng.pick(['#2E4A6E', '#3E8E7E', '#F2F0EA', '#C9673F']), 0.5, 0.4, 0, SurfFlag.WET);
  b.boxOn(mx, 1.0, mz, 0.24, 0.24, 0.48);
  solid(ctx, mx, 0, mz, 0.24, 1.24, 0.3);
  // AC unit on the far side.
  b.surface('#C9CCD1', 0.55, 0.5, 0, SurfFlag.WET);
  b.boxOn(-drive * (W / 2 + 0.5), 0, D * 0.6, 0.8, 0.8, 0.8);

  // Fences: one side and the back (neighbours build the other side), low walls on street corners.
  const fk: FenceKind = rng.weighted([['privacy', 4], ['picket', 2.5], ['wall', 2], ['none', 1.2]] as const, ([, w]) => w)![0];
  const fz0 = clamp(D * 0.25, 1.5, D - 1);
  const backZ = lot.z1 - 0.3;
  fence(ctx, fk, lot.x0 + 0.3, backZ, lot.x1 - 0.3, backZ, wall);
  fence(ctx, lot.streetLeft ? 'wall' : fk, lot.x0 + 0.2, fz0, lot.x0 + 0.2, backZ, wall);
  if (lot.streetRight) fence(ctx, 'wall', lot.x1 - 0.2, fz0, lot.x1 - 0.2, backZ, wall);

  // Backyard pool for a few.
  const yard = lot.z1 - D;
  let pool: [number, number] | null = null;
  if (yard >= 11 && rng.chance(0.3)) {
    const pw = rng.range(3.4, 4.6), pl = rng.range(6, 8);
    const pz0 = D + 2.4;
    const px = rng.range(-W / 2 + pw / 2 + 1, W / 2 - pw / 2 - 1);
    pool = [px - pw / 2 - 1.6, px + pw / 2 + 1.6];
    b.surface('#EDE6DA', 0.85, 0, 0, SurfFlag.WET).windows(0.6, 0.6, WinStyle.PAVERS, 8);
    slab(b, rect(px - pw / 2 - 1.2, px + pw / 2 + 1.2, pz0 - 1.2, pz0 + pl + 1.2), 0, 0.05);
    b.surface('#3FD8E0', 0.06, 0, 0.3, SurfFlag.NIGHT).windows(0.25, 0.25, WinStyle.POOL, 9);
    b.cap(outward(rect(px - pw / 2, px + pw / 2, pz0, pz0 + pl)), 0.06, 1);
    b.noWindows();
  }

  // Planting: shrubs and crotons along the front, sometimes a hedge, a yard tree, bougainvillea.
  const skip0 = porch ? Math.min(doorX, 0) - 3.2 : doorX - 1.3;
  const skip1 = porch ? Math.max(doorX, 0) + 3.2 : doorX + 1.3;
  for (let x = -W / 2 + 0.8; x <= W / 2 - 0.7; x += rng.range(1.5, 2.1)) {
    if (x > skip0 && x < skip1) continue;
    plant(ctx, rng.chance(0.3) ? 'croton' : 'shrub', x, -0.85, rng.range(0, 6.28), rng.range(0.8, 1.15));
  }
  if (rng.chance(0.3)) {
    // A clipped hedge along the front lot line on the side away from the driveway.
    const hx0 = drive > 0 ? lot.x0 + 0.8 : doorX + 0.9;
    const hx1 = drive > 0 ? doorX - 0.9 : lot.x1 - 0.8;
    const len = hx1 - hx0;
    if (len > 2) plant(ctx, 'hedge', (hx0 + hx1) / 2, lot.z0 + 0.7, 0, len, rng.range(0.8, 1.05), 0.9);
  }
  if (rng.chance(0.72)) {
    const tx = drive > 0 ? lot.x0 + rng.range(3, 4.5) : lot.x1 - rng.range(3, 4.5);
    const kind = rng.weighted([['poinciana', 3], ['oak', 2], ['seagrape', 2]] as const, ([, w]) => w)![0];
    plant(ctx, kind, tx, lot.z0 + (-lot.z0) * rng.range(0.35, 0.6), rng.range(0, 6.28), rng.range(0.85, 1.15));
  }
  // Back yards: a shade tree over the fence line and shrubs against it.
  if (yard >= 8 && rng.chance(0.55)) {
    const kind = rng.weighted([['oak', 3], ['seagrape', 2], ['poinciana', 1]] as const, ([, w]) => w)![0];
    const tx = rng.range(lot.x0 + 2.5, lot.x1 - 2.5);
    if (!pool || tx < pool[0] || tx > pool[1]) plant(ctx, kind, tx, backZ - rng.range(2.2, 3.2), rng.range(0, 6.28), rng.range(0.8, 1.1));
  }
  for (let x = lot.x0 + 1.6; x < lot.x1 - 1.6; x += rng.range(3.5, 6)) {
    if (rng.chance(0.45)) plant(ctx, rng.chance(0.25) ? 'croton' : 'shrub', x, backZ - 0.9, rng.range(0, 6.28), rng.range(0.9, 1.3));
  }
  if (rng.chance(0.4)) plant(ctx, 'bougainvillea', lot.x0 + 1.0, backZ - 1.0, rng.range(0, 6.28), rng.range(0.8, 1.1));
  if (hasCarport && rng.chance(0.2)) plant(ctx, 'bougainvillea', drive * (W / 2 + cw), 6.9, 0, 0.9);
}

// ── Strip mall ─────────────────────────────────────────────────────────────

/** A light pole with a lamp head over a parking lot; returns nothing (adds a glow and a solid). */
export function parkingLight(ctx: FlatsCtx, x: number, z: number, flicker = false): void {
  const { b } = ctx;
  b.surface('#9AA0A8', 0.45, 0.7, 0, SurfFlag.WET);
  b.cylinder(x, 0, z, 0.16, 0.1, 8.2, 8, true);
  b.surface('#2B2F3A', 0.5, 0.5, 0, SurfFlag.WET);
  b.box(x, 8.25, z, 1.6, 0.16, 0.5);
  b.surface('#E8F0FF', 0.2, 0, 6, flicker ? SurfFlag.NIGHT | SurfFlag.FLICKER : SurfFlag.NIGHT);
  b.box(x, 8.15, z, 1.4, 0.04, 0.4);
  glow(ctx, x, z, 12, '#DDE8FF', flicker ? 0.35 : 0.5);
  solid(ctx, x, 0, z, 0.36, 3, 0.36);
}

/**
 * A one-storey strip of shops behind its own parking lot: storefront glass under a covered walk,
 * a sign per unit on the canopy fascia, a parapet with roof clutter, light poles and a pylon sign.
 */
export function stripMall(ctx: FlatsCtx): void {
  const { b, s, rng, out } = ctx;
  const lot = s.lot!;
  const W = s.w, D = s.d;
  const H = 5.0;
  const wall = rng.pick(['#F6F2EA', '#F2E1C8', '#E9E0F2', '#E2EEF0', '#FBE5A0', '#FFD1B5']);
  const accent = rng.pick(['#21B7AA', '#FF6FA3', '#2E86C1', '#F2665A', '#6F5BD8', '#3E8E7E']);
  const poly = rectFootprint(W, D);
  out.name = rng.pick(['Palmetto Square', 'Flamingo Corners', 'Mango Plaza', 'Seagrape Center', 'Coral Court Shops', 'Sunshine Strip']);
  b.surface(wall, 0.88, 0, 0, SurfFlag.WET);
  facade(b, outward(poly), [{ y0: 0, y1: 3.4, win: [4.6, 3.4, WinStyle.STOREFRONT, s.seed % 59] }, { y0: 3.4, y1: H }]);
  parapetRoof(b, poly, H, 0.9, '#B9B2A8', wall);
  roofClutter(b, W - 2, D - 2, H, rng, 1);
  // Covered walk with posts and an accent fascia that carries the signs.
  b.surface('#F4F0E8', 0.75, 0, 0, SurfFlag.WET);
  slab(b, rect(-W / 2, W / 2, -3.2, 0.05), 3.5, 3.72, true);
  b.surface(accent, 0.7, 0, 0, SurfFlag.WET);
  b.box(0, 4.1, -3.26, W, 0.8, 0.12);
  b.surface('#E8EBEF', 0.35, 0.6, 0, SurfFlag.WET);
  const posts = Math.max(2, Math.round(W / 6.5));
  for (let i = 0; i <= posts; i++) {
    const x = -W / 2 + 0.3 + (i * (W - 0.6)) / posts;
    b.boxOn(x, 0, -3.05, 0.2, 3.5, 0.2);
    solid(ctx, x, 0, -3.05, 0.24, 3.5, 0.24);
  }
  const units = Math.max(2, Math.round(W / 9));
  const uw = W / units;
  const names = rng.shuffle([...FLATS_SHOPS]);
  for (let i = 0; i < units; i++) {
    const ux = -W / 2 + (i + 0.5) * uw;
    const name = names[i % names.length]!;
    const neonSign = rng.chance(0.5);
    signAt(ctx, {
      text: name, kind: neonSign ? 'neon' : 'painted', font: neonSign ? rng.pick(['script', 'deco', 'motel']) : rng.pick(['slab', 'retro', 'block']),
      color: neonSign ? rng.pick(['#FF3D8B', '#17E0C8', '#FFD166', '#B8F54A', '#A77BFF']) : '#FFF4E3', accent,
      x: ux, y: 4.1, z: -3.34, width: Math.min(uw * 0.84, name.length * 0.42 + 0.6), height: 0.66,
    });
  }
  // Parking in front, two rows of stalls, light poles down the middle.
  const px0 = Math.max(lot.x0 + 0.6, -W / 2 - 4), px1 = Math.min(lot.x1 - 0.6, W / 2 + 4);
  b.surface('#4A454F', 0.86, 0, 0, SurfFlag.WET).windows(2.7, 5.2, WinStyle.PARKING, s.seed % 13);
  b.cap(outward(rect(px0, px1, lot.z0 + 0.4, -3.4)), 0.012, 1);
  b.noWindows();
  const lamps = Math.max(1, Math.round((px1 - px0) / 30));
  for (let i = 0; i < lamps; i++) parkingLight(ctx, px0 + ((i + 0.5) * (px1 - px0)) / lamps, (lot.z0 - 3.4) / 2);
  // Pylon sign near the street corner.
  const sx = px1 - 2.5, sz = lot.z0 + 1.6;
  b.surface('#E8EBEF', 0.35, 0.7, 0, SurfFlag.WET);
  b.boxOn(sx, 0, sz, 0.35, 6.2, 0.35);
  b.surface(accent, 0.6, 0, 0, SurfFlag.WET);
  slab(b, rect(sx - 1.9, sx + 1.9, sz - 0.35, sz + 0.35), 6.2, 9.4);
  signAt(ctx, { text: out.name.toUpperCase(), kind: 'marquee', font: 'retro', color: '#FFF4E3', accent, x: sx, y: 7.8, z: sz - 0.37, width: 3.5, height: 2.8 });
  solid(ctx, sx, 0, sz, 0.4, 6.2, 0.4);
  if (W > 30) awning(b, -W / 2 + 1, -W / 2 + 1 + Math.min(8, W * 0.2), 3.3, 1.2, 0.5, rng.pick(['#FF6B5E', '#17B8A8', '#F2B33D']));
  out.boxes.push({ cx: 0, cy: (H + 0.9) / 2, cz: D / 2, hx: W / 2, hy: (H + 0.9) / 2, hz: D / 2 });
  out.height = Math.max(out.height, H + 0.9);
  // Planters at the ends of the walk.
  plant(ctx, 'croton', -W / 2 - 0.9, -1.2, 0, 1);
  plant(ctx, 'croton', W / 2 + 0.9, -1.2, 0, 1);
}

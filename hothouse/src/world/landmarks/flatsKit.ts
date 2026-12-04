import { Color, Vector3 } from 'three';
import type { PlaceId } from '@/content/places';
import { Rng } from '@/core/rng';
import { SurfFlag, WinStyle, type MeshBuilder } from '@/render/geo/MeshBuilder';
import type { ChunkGrid } from '../ChunkGrid';
import { rect } from '../buildings/flatsStyles';
import { outward, parapetRoof, toWorld, type SignRequest } from '../buildings/kit';
import type { InteriorVolume } from '../interiors';
import type { GlowCard } from '../props/streetProps';
import { WALK_Y } from '../roads/RoadMesher';
import type { ShrubKind, ShrubRequest } from '../vegetation/Shrubs';
import type { Frame } from './FlatsSites';

/**
 * Building blocks for the Flats landmarks. A landmark works in a local frame (front at z = 0
 * facing −Z, ground at y = 0) on its chunk's builder; everything it places that the rest of the
 * world needs (colliders, signs, planting, light pools, rooms) is recorded in world space.
 */

/** A static box in world space (yaw about Y). */
export interface WorldBox {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
  yaw: number;
}

export interface SiteOutput {
  /** Walls and building masses: one Rapier box each. */
  readonly boxes: WorldBox[];
  /** Posts, fences, counters and poles, folded into the city's static trimesh. */
  readonly solids: WorldBox[];
  readonly signs: SignRequest[];
  readonly shrubs: ShrubRequest[];
  readonly glows: GlowCard[];
  readonly rooms: InteriorVolume[];
}

export function siteOutput(): SiteOutput {
  return { boxes: [], solids: [], signs: [], shrubs: [], glows: [], rooms: [] };
}

export interface Site {
  readonly b: MeshBuilder;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly rng: Rng;
  readonly out: SiteOutput;
}

/** Build a landmark in its frame on the chunk under the frame's origin. */
export function inSite(grid: ChunkGrid, out: SiteOutput, f: Frame, seed: number, build: (site: Site) => void): void {
  const b = grid.at(f.x, f.z, 'city');
  b.pushTRS(f.x, WALK_Y, f.z, f.yaw);
  build({ b, x: f.x, z: f.z, yaw: f.yaw, rng: new Rng(seed), out });
  b.pop();
}

/** A frame nested in a site (a wing, a kiosk): origin (lx, lz), turned by lyaw. */
export function nested(site: Site, lx: number, lz: number, lyaw: number, build: (inner: Site) => void): void {
  const p = toWorld(site.b, lx, 0, lz);
  site.b.pushTRS(lx, 0, lz, lyaw);
  build({ b: site.b, x: p.x, z: p.z, yaw: site.yaw + lyaw, rng: site.rng, out: site.out });
  site.b.pop();
}

function worldBox(site: Site, cx: number, y0: number, cz: number, sx: number, sy: number, sz: number): WorldBox {
  const p = toWorld(site.b, cx, y0 + sy / 2, cz);
  return { x: p.x, y: p.y, z: p.z, hx: sx / 2, hy: sy / 2, hz: sz / 2, yaw: site.yaw };
}

/** A wall or building mass (a box collider of its own). */
export function mass(site: Site, cx: number, y0: number, cz: number, sx: number, sy: number, sz: number): void {
  site.out.boxes.push(worldBox(site, cx, y0, cz, sx, sy, sz));
}

/** A small solid in the static trimesh. */
export function solid(site: Site, cx: number, y0: number, cz: number, sx: number, sy: number, sz: number): void {
  site.out.solids.push(worldBox(site, cx, y0, cz, sx, sy, sz));
}

/** Draw a box standing on y0 and make it solid. */
export function solidBox(site: Site, cx: number, y0: number, cz: number, sx: number, sy: number, sz: number): void {
  site.b.boxOn(cx, y0, cz, sx, sy, sz);
  solid(site, cx, y0, cz, sx, sy, sz);
}

type SignSpec = Omit<SignRequest, 'position' | 'yaw' | 'seed'> & { x: number; y: number; z: number; yawLocal?: number };

/** A sign in the site frame; its face looks along local −Z turned by yawLocal. */
export function sign(site: Site, req: SignSpec): void {
  const p = toWorld(site.b, req.x, req.y, req.z);
  site.out.signs.push({
    text: req.text, kind: req.kind, font: req.font, color: req.color, accent: req.accent, width: req.width, height: req.height,
    ...(req.vertical ? { vertical: true } : {}),
    position: p, yaw: site.yaw + (req.yawLocal ?? 0), seed: site.rng.int(0, 1 << 30),
  });
}

/** Planting at a local point (y lifts it onto a table or into a pot). */
export function plant(site: Site, kind: ShrubKind, x: number, z: number, sx: number, sy = sx, sz = sx, yawLocal = site.rng.range(0, 6.28), y = 0): void {
  const p = toWorld(site.b, x, y, z);
  site.out.shrubs.push({ kind, x: p.x, y: p.y, z: p.z, yaw: site.yaw + yawLocal, sx, sy, sz });
}

/** A pool of lamp light on the ground under a local point. */
export function glow(site: Site, x: number, z: number, radius: number, color: string, intensity: number): void {
  const p = toWorld(site.b, x, 0, z);
  site.out.glows.push({ x: p.x, y: 0, z: p.z, radius, color, intensity });
}

/** Register a walk-in room (local box) with the interiors. */
export function room(site: Site, place: PlaceId, name: string, x0: number, x1: number, z0: number, z1: number, h: number): void {
  const pts = [toWorld(site.b, x0, 0, z0), toWorld(site.b, x1, 0, z0), toWorld(site.b, x1, h, z1), toWorld(site.b, x0, h, z1)];
  site.out.rooms.push({
    place, room: name,
    minX: Math.min(...pts.map((p) => p.x)), maxX: Math.max(...pts.map((p) => p.x)),
    minY: Math.min(...pts.map((p) => p.y)), maxY: Math.max(...pts.map((p) => p.y)),
    minZ: Math.min(...pts.map((p) => p.z)), maxZ: Math.max(...pts.map((p) => p.z)),
  });
}

// ── Ground ─────────────────────────────────────────────────────────────────

/** A ground rectangle (asphalt, lawn, pavers) in the site frame. */
export function ground(site: Site, x0: number, x1: number, z0: number, z1: number, y: number, color: string, style: number, cell: number, seed: number, rough = 0.88): void {
  const { b } = site;
  b.surface(color, rough, 0, 0, SurfFlag.WET).windows(cell, cell, style, seed);
  b.cap(outward(rect(x0, x1, z0, z1)), y, 1);
  b.noWindows();
}

export const ASPHALT = '#4A454F';

/**
 * A row of painted stalls: the back line runs along x0…x1 at z = zBack and the stalls run 5.2 m
 * toward `dir`. Seeds from 1000 up paint them faded over cracked asphalt.
 */
export function stalls(site: Site, x0: number, x1: number, zBack: number, dir: 1 | -1, seed: number, y = 0.034, color = ASPHALT, width = 2.7): void {
  const { b } = site;
  b.pushTRS(0, 0, zBack, dir > 0 ? 0 : Math.PI);
  const a = dir > 0 ? x0 : -x1, c = dir > 0 ? x1 : -x0;
  b.surface(color, 0.86, 0, 0, SurfFlag.WET).windows(width, 5.2, WinStyle.PARKING, seed);
  b.cap(outward(rect(a, c, 0, 5.2)), y, 1);
  b.noWindows();
  b.pop();
}

/** A parking-lot light: pole, one or two heads, a light pool. Dead ones stay dark. */
export function lotLight(site: Site, x: number, z: number, opts: { flicker?: boolean; dead?: boolean; twin?: boolean; h?: number; yawLocal?: number } = {}): void {
  const { b } = site;
  const h = opts.h ?? 8.4;
  b.surface('#9AA0A8', 0.45, 0.7, 0, SurfFlag.WET);
  b.cylinder(x, 0, z, 0.17, 0.11, h, 8, true);
  b.surface('#7E848C', 0.6, 0.4, 0, SurfFlag.WET);
  b.cylinder(x, 0, z, 0.3, 0.3, 0.5, 8, true);
  const heads = opts.twin ? [-1, 1] : [1];
  const yawL = opts.yawLocal ?? 0;
  const ax = Math.cos(yawL), az = -Math.sin(yawL);
  for (const sgn of heads) {
    const hx = x + ax * sgn * 0.75, hz = z + az * sgn * 0.75;
    b.surface('#2B2F3A', 0.5, 0.5, 0, SurfFlag.WET);
    b.box(hx, h + 0.05, hz, 1.2, 0.18, 0.55);
    if (opts.dead) {
      b.surface('#3A3D44', 0.3, 0.2, 0, 0);
    } else {
      b.surface('#EAF1FF', 0.2, 0, 6, SurfFlag.NIGHT | (opts.flicker ? SurfFlag.FLICKER : 0));
    }
    b.box(hx, h - 0.06, hz, 1.0, 0.04, 0.42);
    if (!opts.dead) glow(site, hx, hz, 12, '#DDE8FF', opts.flicker ? 0.32 : 0.5);
  }
  solid(site, x, 0, z, 0.4, 3, 0.4);
}

/**
 * A painted-steel bar fence from (x0, z0) to (x1, z1): posts every 2.4 m, top and bottom rails,
 * pickets. Solid to cars and people.
 */
export function barFence(site: Site, x0: number, z0: number, x1: number, z1: number, h: number, color: string, spacing = 0.22): void {
  const { b } = site;
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.3) return;
  const yaw = Math.atan2(-(z1 - z0), x1 - x0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.pushTRS(cx, 0, cz, yaw);
  b.surface(color, 0.55, 0.5, 0, SurfFlag.WET).noWindows();
  const posts = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i <= posts; i++) b.boxOn(-len / 2 + (i * len) / posts, 0, 0, 0.09, h + 0.06, 0.09);
  b.box(0, h - 0.06, 0, len, 0.05, 0.05);
  b.box(0, 0.14, 0, len, 0.05, 0.05);
  // Pickets: four faces each, no caps (they are thin and meet the rails).
  for (let x = -len / 2 + spacing; x < len / 2 - spacing * 0.5; x += spacing) b.boxOn(x, 0.1, 0, 0.025, h - 0.16, 0.025, 1 | 2 | 16 | 32);
  b.pop();
  const p = toWorld(site.b, cx, h / 2, cz);
  site.out.solids.push({ x: p.x, y: p.y, z: p.z, hx: len / 2, hy: h / 2, hz: 0.06, yaw: site.yaw + yaw });
}

/** A bench: slats on two legs, facing local −Z turned by yawLocal. */
export function bench(site: Site, x: number, z: number, yawLocal: number, color = '#8A6A4E'): void {
  const { b } = site;
  b.pushTRS(x, 0, z, yawLocal);
  b.surface('#3A3E46', 0.5, 0.6, 0, SurfFlag.WET);
  b.boxOn(-0.75, 0, 0, 0.08, 0.45, 0.5);
  b.boxOn(0.75, 0, 0, 0.08, 0.45, 0.5);
  b.surface(color, 0.8, 0, 0, SurfFlag.WET);
  b.boxOn(0, 0.45, 0, 1.8, 0.06, 0.5);
  b.box(0, 0.75, 0.24, 1.8, 0.35, 0.05);
  b.pop();
  const p = toWorld(site.b, x, 0.4, z);
  site.out.solids.push({ x: p.x, y: p.y, z: p.z, hx: 0.9, hy: 0.4, hz: 0.28, yaw: site.yaw + yawLocal });
}

// ── Walk-in rooms ──────────────────────────────────────────────────────────

/** A ceiling fixture whose light is baked into the room's vertex colours. */
export interface Lamp {
  x: number;
  z: number;
  /** Strength at the fixture and the distance over which it falls to half. */
  k: number;
  r: number;
}

/** A gap in a wall: side 0 front (z0), 1 right (x1), 2 back (z1), 3 left (x0); centre `c` along it. */
export interface Opening {
  side: 0 | 1 | 2 | 3;
  c: number;
  w: number;
  y0: number;
  y1: number;
  /** Glazed windows get a pane; doors stay open. */
  glass?: boolean;
}

export interface RoomSpec {
  /** Clear inside of the room; the walls stand outside it. */
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
  t: number;
  outside: string;
  inside: string;
  floor: string;
  floorStyle: number;
  floorCell: number;
  ceiling: string;
  lamps: readonly Lamp[];
  ambient: number;
  openings: readonly Opening[];
  /** Parapet above the roof and its roof colour. */
  parapet: number;
  roof: string;
}

const _c = new Color();
const _p = new Vector3();

function lightAt(r: RoomSpec, x: number, y: number, z: number): number {
  let l = r.ambient;
  const ly = r.h - 0.1;
  for (const p of r.lamps) {
    const d2 = (x - p.x) ** 2 + (z - p.z) ** 2 + (y - ly) ** 2;
    l += (p.k * p.r * p.r) / (p.r * p.r + d2);
  }
  // Corners and the foot of each wall collect less light.
  const foot = 0.8 + 0.2 * Math.min(1, y / 0.7);
  return Math.min(1.75, l * foot);
}

/**
 * A grid of quads over a plane (origin o, axes u and v of lengths lu and lv) whose vertex colours
 * carry the room's baked light. u × v must point the way the face looks.
 */
function bakedPlane(b: MeshBuilder, r: RoomSpec, color: string, o: readonly [number, number, number], u: readonly [number, number, number], v: readonly [number, number, number], lu: number, lv: number, cell: number): void {
  const nu = Math.max(1, Math.ceil(lu / cell)), nv = Math.max(1, Math.ceil(lv / cell));
  const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
  _c.set(color);
  const base = _c.clone();
  const first = b.vertices;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const su = (i / nu) * lu, sv = (j / nv) * lv;
      _p.set(o[0] + u[0] * su + v[0] * sv, o[1] + u[1] * su + v[1] * sv, o[2] + u[2] * su + v[2] * sv);
      b.vertex(_p.x, _p.y, _p.z, nx, ny, nz, su, sv);
      const l = lightAt(r, _p.x, _p.y, _p.z);
      b.tintLast(base.r * l, base.g * l, base.b * l);
    }
  }
  const row = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = first + j * row + i;
      b.quadIdx(a, a + 1, a + row + 1, a + row);
    }
  }
}

/**
 * A walk-in room: four walls (thin box colliders, gaps for doors), glazed windows (solid, so the
 * camera and people stop at the glass), a baked-light floor, walls and ceiling, emissive fixtures
 * and a parapet roof. Never a solid footprint.
 */
export function roomShell(site: Site, r: RoomSpec): void {
  const { b } = site;
  const { x0, x1, z0, z1, h, t } = r;
  // Floor and ceiling.
  b.surface(r.floor, 0.5, 0, 0.3, 0).windows(r.floorCell, r.floorCell, r.floorStyle, 11);
  bakedPlane(b, r, r.floor, [x0, 0.02, z0], [0, 0, 1], [1, 0, 0], z1 - z0, x1 - x0, 1.2);
  b.noWindows();
  b.surface(r.ceiling, 0.9, 0, 0.4, 0);
  bakedPlane(b, r, r.ceiling, [x0, h - 0.01, z0], [1, 0, 0], [0, 0, 1], x1 - x0, z1 - z0, 1.5);
  // Walls side by side. Each side: its run along the wall and how to place a piece of it.
  type Side = { a0: number; a1: number; piece: (a0: number, a1: number, y0: number, y1: number) => void; pane: (a0: number, a1: number, y0: number, y1: number) => void };
  const sides: Side[] = [
    {
      a0: x0 - t, a1: x1 + t,
      piece: (a, c, ya, yb) => {
        b.surface(r.outside, 0.9, 0, 0, SurfFlag.WET);
        b.box((a + c) / 2, (ya + yb) / 2, z0 - t / 2, c - a, yb - ya, t, 63 & ~16);
        const ia = Math.max(a, x0), ic = Math.min(c, x1);
        if (ic > ia) { b.surface(r.inside, 0.85, 0, 0.32, 0); bakedPlane(b, r, r.inside, [ia, ya, z0], [1, 0, 0], [0, 1, 0], ic - ia, yb - ya, 1.4); }
        mass(site, (a + c) / 2, ya, z0 - t / 2, c - a, yb - ya, t);
      },
      pane: (a, c, ya, yb) => {
        b.box((a + c) / 2, (ya + yb) / 2, z0 - t / 2, c - a, yb - ya, 0.05);
        mass(site, (a + c) / 2, ya, z0 - t / 2, c - a, yb - ya, t);
      },
    },
    {
      a0: z0, a1: z1,
      piece: (a, c, ya, yb) => {
        b.surface(r.outside, 0.9, 0, 0, SurfFlag.WET);
        b.box(x1 + t / 2, (ya + yb) / 2, (a + c) / 2, t, yb - ya, c - a, 63 & ~2);
        b.surface(r.inside, 0.85, 0, 0.32, 0);
        bakedPlane(b, r, r.inside, [x1, ya, a], [0, 0, 1], [0, 1, 0], c - a, yb - ya, 1.4);
        mass(site, x1 + t / 2, ya, (a + c) / 2, t, yb - ya, c - a);
      },
      pane: (a, c, ya, yb) => {
        b.box(x1 + t / 2, (ya + yb) / 2, (a + c) / 2, 0.05, yb - ya, c - a);
        mass(site, x1 + t / 2, ya, (a + c) / 2, t, yb - ya, c - a);
      },
    },
    {
      a0: x0 - t, a1: x1 + t,
      piece: (a, c, ya, yb) => {
        b.surface(r.outside, 0.9, 0, 0, SurfFlag.WET);
        b.box((a + c) / 2, (ya + yb) / 2, z1 + t / 2, c - a, yb - ya, t, 63 & ~32);
        const ia = Math.max(a, x0), ic = Math.min(c, x1);
        if (ic > ia) { b.surface(r.inside, 0.85, 0, 0.32, 0); bakedPlane(b, r, r.inside, [ic, ya, z1], [-1, 0, 0], [0, 1, 0], ic - ia, yb - ya, 1.4); }
        mass(site, (a + c) / 2, ya, z1 + t / 2, c - a, yb - ya, t);
      },
      pane: (a, c, ya, yb) => {
        b.box((a + c) / 2, (ya + yb) / 2, z1 + t / 2, c - a, yb - ya, 0.05);
        mass(site, (a + c) / 2, ya, z1 + t / 2, c - a, yb - ya, t);
      },
    },
    {
      a0: z0, a1: z1,
      piece: (a, c, ya, yb) => {
        b.surface(r.outside, 0.9, 0, 0, SurfFlag.WET);
        b.box(x0 - t / 2, (ya + yb) / 2, (a + c) / 2, t, yb - ya, c - a, 63 & ~1);
        b.surface(r.inside, 0.85, 0, 0.32, 0);
        bakedPlane(b, r, r.inside, [x0, ya, c], [0, 0, -1], [0, 1, 0], c - a, yb - ya, 1.4);
        mass(site, x0 - t / 2, ya, (a + c) / 2, t, yb - ya, c - a);
      },
      pane: (a, c, ya, yb) => {
        b.box(x0 - t / 2, (ya + yb) / 2, (a + c) / 2, 0.05, yb - ya, c - a);
        mass(site, x0 - t / 2, ya, (a + c) / 2, t, yb - ya, c - a);
      },
    },
  ];
  sides.forEach((side, i) => {
    const gaps = r.openings.filter((o) => o.side === i).sort((p, q) => p.c - q.c);
    let a = side.a0;
    for (const g of gaps) {
      const ga = g.c - g.w / 2, gc = g.c + g.w / 2;
      if (ga > a + 0.01) side.piece(a, ga, 0, h);
      if (g.y0 > 0.01) side.piece(ga, gc, 0, g.y0);
      if (g.y1 < h - 0.01) side.piece(ga, gc, g.y1, h);
      if (g.glass) {
        b.surface('#CFE6EE', 0.06, 0.15, 0.5, SurfFlag.GLASS);
        side.pane(ga, gc, g.y0, g.y1);
      }
      a = gc;
    }
    if (side.a1 > a + 0.01) side.piece(a, side.a1, 0, h);
  });
  // Light fixtures.
  b.surface('#F6F8FF', 0.3, 0, 3.2, 0);
  for (const l of r.lamps) b.box(l.x, h - 0.05, l.z, 0.34, 0.06, 1.3);
  // Roof and parapet over the whole shell.
  parapetRoof(b, rect(x0 - t, x1 + t, z0 - t, z1 + t), h, r.parapet, r.roof, r.outside);
}

/** Gondola shelving along local Z: a run of shelves with stock on both faces. */
export function gondola(site: Site, x: number, za: number, zb: number, h: number, stock: readonly string[]): void {
  const { b, rng } = site;
  const len = zb - za;
  b.surface('#E4E6EA', 0.5, 0.3, 0.25, 0);
  b.boxOn(x, 0, (za + zb) / 2, 0.08, h, len);
  b.boxOn(x, 0, (za + zb) / 2, 0.9, 0.12, len);
  for (let y = 0.45; y < h - 0.2; y += 0.42) {
    b.surface('#D9DCE1', 0.5, 0.3, 0.25, 0);
    b.boxOn(x, y, (za + zb) / 2, 0.9, 0.03, len);
    for (let z = za + 0.12; z < zb - 0.2; ) {
      const w = rng.range(0.18, 0.5);
      b.surface(rng.pick(stock), 0.7, 0, 0.28, 0);
      b.boxOn(x - 0.24, y + 0.03, z + w / 2, 0.34, rng.range(0.16, 0.34), w * 0.9);
      b.surface(rng.pick(stock), 0.7, 0, 0.28, 0);
      b.boxOn(x + 0.24, y + 0.03, z + w / 2, 0.34, rng.range(0.16, 0.34), w * 0.9);
      z += w;
    }
  }
  solid(site, x, 0, (za + zb) / 2, 0.95, h, len);
}

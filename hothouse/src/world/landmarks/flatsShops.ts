import { Vector3 } from 'three';
import { SurfFlag, WinStyle } from '@/render/geo/MeshBuilder';
import type { ChunkGrid } from '../ChunkGrid';
import { rect } from '../buildings/flatsStyles';
import { awning, facade, neon, outward, parapetRoof, roofClutter, slab } from '../buildings/kit';
import type { ShrubKind } from '../vegetation/Shrubs';
import { FLATS_FRAMES, SOD_COUNTER, SOD_ROOM, YOLI_COUNTER, YOLI_ROOM } from './FlatsSites';
import {
  ASPHALT, bench, barFence, glow, gondola, ground, inSite, lotLight, mass, nested, plant, room, roomShell, sign, solid, solidBox, stalls,
  type Site, type SiteOutput,
} from './flatsKit';

const HALF_PI = Math.PI / 2;

// ── Shared pieces ──────────────────────────────────────────────────────────

/** A roadside pylon sign: two posts, a lit cabinet with the name, tenant panels below. */
export function pylon(site: Site, x: number, z: number, opts: { h: number; w: number; name: string; font: string; accent: string; panels?: readonly string[]; yawLocal?: number; dark?: boolean }): void {
  const { b } = site;
  const { h, w } = opts;
  const yawL = opts.yawLocal ?? 0;
  b.pushTRS(x, 0, z, yawL);
  b.surface('#E8EBEF', 0.4, 0.6, 0, SurfFlag.WET);
  b.boxOn(-w * 0.3, 0, 0, 0.45, h, 0.45);
  b.boxOn(w * 0.3, 0, 0, 0.45, h, 0.45);
  b.surface(opts.accent, 0.6, 0, 0, SurfFlag.WET);
  slab(b, rect(-w / 2, w / 2, -0.4, 0.4), h, h + 2.6);
  b.pop();
  const c = Math.cos(yawL), s = Math.sin(yawL);
  const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  const [fx, fz] = at(0, -0.43);
  sign(site, { text: opts.name, kind: opts.dark ? 'painted' : 'marquee', font: opts.font, color: '#FFF4E3', accent: opts.accent, x: fx, y: h + 1.3, z: fz, width: w - 0.4, height: 2.2, yawLocal: yawL });
  const panels = opts.panels ?? [];
  if (panels.length > 0) {
    b.pushTRS(x, 0, z, yawL);
    b.surface('#F6F2EA', 0.7, 0, 0, SurfFlag.WET);
    slab(b, rect(-w * 0.42, w * 0.42, -0.2, 0.2), h - 0.25 - panels.length * 0.8, h - 0.1);
    b.pop();
    panels.forEach((p, i) => {
      const [px, pz] = at(0, -0.23);
      sign(site, { text: p, kind: 'painted', font: 'block', color: '#2A2A33', accent: '#F6F2EA', x: px, y: h - 0.55 - i * 0.8, z: pz, width: w * 0.8, height: 0.6, yawLocal: yawL });
    });
  }
  for (const sx of [-w * 0.3, w * 0.3]) {
    const [px, pz] = at(sx, 0);
    solid(site, px, 0, pz, 0.5, h, 0.5);
  }
}

interface Unit {
  name: string;
  w: number;
  kind?: 'neon' | 'painted';
  font?: string;
  color?: string;
  /** Lettering on the shop window. */
  window?: string;
}

/**
 * One wing of shops (front at z = 0 facing −Z, `len` along X): storefront glass under a covered
 * walk, a sign per unit on the walk's fascia, pilasters between units and a parapet roof.
 */
function shopWing(site: Site, len: number, depth: number, h: number, wall: string, accent: string, units: readonly Unit[], walk: readonly [number, number], seed: number): void {
  const { b, rng } = site;
  const poly = rect(-len / 2, len / 2, 0, depth);
  b.surface(wall, 0.88, 0, 0, SurfFlag.WET);
  facade(b, outward(poly), [{ y0: 0, y1: 3.4, win: [4.2, 3.4, WinStyle.STOREFRONT, seed % 59] }, { y0: 3.4, y1: h }]);
  parapetRoof(b, poly, h, 0.9, '#B9B2A8', wall);
  roofClutter(b, len - 2, depth - 2, h, rng, 1);
  mass(site, 0, 0, depth / 2, len, h + 0.9, depth);
  // The covered walk: a raised slab, the canopy and its accent fascia, posts.
  const [w0, w1] = walk;
  b.surface('#D9D2C6', 0.85, 0, 0, SurfFlag.WET).windows(1.5, 1.5, WinStyle.CONCRETE, seed % 7);
  slab(b, rect(w0, w1, -3.2, 0), 0, 0.15);
  b.noWindows();
  solid(site, (w0 + w1) / 2, 0, -1.6, w1 - w0, 0.15, 3.2);
  b.surface('#F4F0E8', 0.75, 0, 0, SurfFlag.WET);
  slab(b, rect(w0, w1, -3.2, 0.05), 3.5, 3.72, true);
  b.surface(accent, 0.7, 0, 0, SurfFlag.WET);
  b.box((w0 + w1) / 2, 4.22, -3.26, w1 - w0, 1.04, 0.12);
  b.surface('#E8EBEF', 0.35, 0.6, 0, SurfFlag.WET);
  const posts = Math.max(2, Math.round((w1 - w0) / 6.5));
  for (let i = 0; i <= posts; i++) {
    const x = w0 + 0.3 + (i * (w1 - w0 - 0.6)) / posts;
    b.boxOn(x, 0.15, -3.05, 0.2, 3.35, 0.2);
    solid(site, x, 0, -3.05, 0.24, 3.5, 0.24);
  }
  // Units: pilasters between them, a sign each, window lettering.
  let x = -len / 2;
  for (const u of units) {
    const ux = x + u.w / 2;
    if (x > -len / 2 + 0.1) {
      b.surface(wall, 0.85, 0, 0, SurfFlag.WET);
      b.boxOn(x, 0, -0.12, 0.5, h, 0.3);
    }
    if (u.name && ux > w0 && ux < w1) {
      const neonSign = u.kind === 'neon';
      sign(site, {
        text: u.name, kind: neonSign ? 'neon' : 'painted', font: u.font ?? (neonSign ? 'script' : 'slab'),
        color: u.color ?? (neonSign ? '#FF3D8B' : '#FFF4E3'), accent, x: ux, y: 4.22, z: -3.34,
        width: Math.min(u.w * 0.9, u.name.length * 0.58 + 0.8), height: 0.92,
      });
      if (u.window) sign(site, { text: u.window, kind: 'painted', font: 'block', color: '#FFFFFF', accent: '#22303A', x: ux, y: 2.55, z: -0.07, width: Math.min(u.w * 0.7, u.window.length * 0.16 + 0.3), height: 0.3 });
    }
    x += u.w;
  }
}

/** A planted island at the end of a parking row: a curb, lawn, a tree and shrubs. */
function island(site: Site, x0: number, x1: number, z0: number, z1: number, tree: ShrubKind | null): void {
  const { b, rng } = site;
  b.surface('#CFC8BC', 0.85, 0, 0, SurfFlag.WET);
  slab(b, rect(x0, x1, z0, z1), 0, 0.16);
  b.surface('#7FA651', 0.95, 0, 0, SurfFlag.WET).windows(1.2, 1.2, WinStyle.LAWN, 4);
  b.cap(outward(rect(x0 + 0.25, x1 - 0.25, z0 + 0.25, z1 - 0.25)), 0.165, 1);
  b.noWindows();
  solid(site, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 0.16, z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (tree) plant(site, tree, cx, cz, rng.range(0.8, 1.0), rng.range(0.8, 1.0), rng.range(0.8, 1.0), rng.range(0, 6.28), 0.16);
  for (let i = 0; i < 3; i++) plant(site, rng.chance(0.5) ? 'croton' : 'shrub', cx + rng.range(-0.8, 0.8) * (x1 - x0) / 2, cz + rng.range(-0.8, 0.8) * (z1 - z0) / 2, rng.range(0.7, 1.0), undefined, undefined, undefined, 0.16);
}

/** A potted plant on a table or the floor: terracotta pot, shrub instance on top. */
function potted(site: Site, kind: ShrubKind, x: number, y: number, z: number, s: number): void {
  const { b } = site;
  b.surface('#B5653F', 0.85, 0, 0.18, 0);
  b.cylinder(x, y, z, 0.13 * s / 0.4, 0.17 * s / 0.4, 0.24 * s / 0.4, 7, true);
  plant(site, kind, x, z, s, s, s, site.rng.range(0, 6.28), y + 0.2 * s / 0.4);
}

// ── Palmetto Plaza ─────────────────────────────────────────────────────────

const PLAZA_SOUTH: readonly Unit[] = [
  { name: '', w: 40 },
  { name: 'Lint & Prosper', w: 12.6, kind: 'neon', font: 'script', color: '#17E0C8', window: 'COIN LAUNDRY · OPEN 24 HRS-ISH' },
  { name: 'Talon Show Nails', w: 12.6, kind: 'neon', font: 'deco', color: '#FF5FA2', window: 'WALK-INS & WALK-OUTS' },
  { name: 'Vapor Trail Mix', w: 12.6, kind: 'neon', font: 'motel', color: '#A77BFF', window: 'CLOUDS SOLD HERE' },
  { name: 'Taxes & Waxes', w: 12.6, kind: 'painted', font: 'slab', window: 'REFUNDS · BROWS · NO AUDITS' },
  { name: 'Donut Panic', w: 12.6, kind: 'painted', font: 'retro', window: 'HOT NOW · STAY CALM' },
  { name: 'Pho Real', w: 12.6, kind: 'neon', font: 'block', color: '#FF4A3D', window: 'SOUP OF THE DAY: PHO' },
  { name: 'Smile Gator Dental', w: 12.6, kind: 'painted', font: 'block', window: 'NEW PATIENTS · MANY TEETH' },
  { name: 'Palm Tree Pawn', w: 12.6, kind: 'painted', font: 'slab', window: 'WE BUY GOLD · AND FLAMINGOS' },
  { name: 'Croqueta Express', w: 12.6, kind: 'neon', font: 'script', color: '#FFD166', window: 'CROQUETAS · 6 FOR 5' },
  { name: 'For Lease', w: 12.6, kind: 'painted', font: 'stencil', window: 'YOUR DREAM HERE · CALL DOLORES' },
  { name: '', w: 14 },
];

const PLAZA_EAST: readonly Unit[] = [
  { name: 'Cuts by Cookie', w: 13, kind: 'neon', font: 'script', color: '#FF8FC8', window: 'FADES · PERMS · GOSSIP' },
  { name: 'Bahama Tan', w: 13, kind: 'painted', font: 'retro', window: 'BASE TAN · BASE JUMPING NOT INCLUDED' },
  { name: 'Dollar Daze', w: 13, kind: 'painted', font: 'block', window: 'EVERYTHING $1 · ALMOST' },
  { name: 'Waffle Wagon', w: 13, kind: 'neon', font: 'deco', color: '#FFB547', window: 'WAFFLES ALL DAY' },
];

function palmettoPlaza(site: Site): void {
  const { b, rng } = site;
  // Asphalt from the Parkway's planting strip to the shop walks; driveways across the verges.
  ground(site, -97, 82.8, -37.8, 26.8, 0.015, ASPHALT, WinStyle.PLAIN, 1, 7);
  ground(site, -101.3, -97, -6, 6, 0.015, ASPHALT, WinStyle.PLAIN, 1, 7);
  for (const [x0, x1] of [[-62, -50], [26, 38]] as const) ground(site, x0, x1, -47.6, -37.8, 0.015, ASPHALT, WinStyle.PLAIN, 1, 7);
  // Stall rows: along the south walk, three double rows, and one along the east wing.
  const seed = 5;
  stalls(site, -80, 68, 26.6, -1, seed);
  for (const zb of [9.2, -8.2, -25.6]) {
    stalls(site, -92, 68, zb, 1, seed);
    stalls(site, -92, 68, zb, -1, seed);
  }
  nested(site, 82.6, 0, -HALF_PI, (s) => stalls(s, -20, 20, 0, 1, seed));
  // Islands at the ends of the double rows; light poles down their spines.
  for (const zb of [9.2, -8.2, -25.6]) {
    island(site, -96.6, -92.2, zb - 5.2, zb + 5.2, rng.pick(['oak', 'seagrape', 'poinciana'] as const));
    island(site, 68.2, 72.6, zb - 5.2, zb + 5.2, rng.pick(['oak', 'seagrape', 'poinciana'] as const));
    for (const x of [-66, -30, 6, 42]) lotLight(site, x, zb, { twin: true, flicker: rng.chance(0.12) });
  }
  // The verge along Halcyon: hedges and shade trees between the driveways.
  for (const [x0, x1] of [[-97, -64], [-48, 24], [40, 100]] as const) {
    plant(site, 'hedge', (x0 + x1) / 2, -38.8, x1 - x0 - 2, 1.0, 1.0, 0);
    for (let x = x0 + 6; x < x1 - 4; x += 14) plant(site, rng.pick(['oak', 'poinciana'] as const), x, -43, rng.range(0.85, 1.1));
  }
  // The L: a long wing along the back of the block, a short one along its east side.
  nested(site, 10, 30, 0, (s) => {
    shopWing(s, 180, 15, 5.2, '#F6F2EA', '#21B7AA', PLAZA_SOUTH, [-90, 76], 0x51);
    // The anchor's raised front and its sign.
    b.surface('#F6F2EA', 0.88, 0, 0, SurfFlag.WET);
    b.boxOn(-70, 5.2, 0.4, 40, 3.2, 0.8);
    b.surface('#21B7AA', 0.7, 0, 0, SurfFlag.WET);
    b.boxOn(-70, 8.4, 0.4, 40.4, 0.3, 1.0);
    sign(s, { text: 'DISCOUNT DOLPHIN', kind: 'neon', font: 'retro', color: '#36C6FF', accent: '#21B7AA', x: -70, y: 6.8, z: -0.05, width: 26, height: 2.2 });
    sign(s, { text: 'GROCERIES · GADGETS · GUILT-FREE PRICES', kind: 'painted', font: 'block', color: '#1F4E79', accent: '#F6F2EA', x: -70, y: 2.55, z: -0.07, width: 14, height: 0.42 });
  });
  nested(site, 86, 4, HALF_PI, (s) => shopWing(s, 52, 14, 5.2, '#FBE5A0', '#FF6FA3', PLAZA_EAST, [-26, 26], 0x52));
  // Pylon at the corner of Halcyon and the Parkway.
  pylon(site, -92, -43, { h: 9.8, w: 6.4, name: 'PALMETTO PLAZA', font: 'retro', accent: '#21B7AA', panels: ['LINT & PROSPER', 'TALON SHOW NAILS', 'VAPOR TRAIL MIX', 'TAXES & WAXES'] });
  // A neon palm on top of the pylon cabinet.
  const top = 12.4;
  neon(b, [new Vector3(-92.6, top, -43.5), new Vector3(-92.3, top + 1.2, -43.5), new Vector3(-91.9, top + 2.3, -43.5)], '#7CFF6B', 6);
  for (const [dx, dy] of [[-1.2, -0.3], [-0.6, 0.4], [0.5, 0.45], [1.2, -0.25], [0.1, 0.7]] as const) {
    neon(b, [new Vector3(-91.9, top + 2.3, -43.5), new Vector3(-91.9 + dx * 0.6, top + 2.3 + dy * 0.9 + 0.25, -43.5), new Vector3(-91.9 + dx, top + 2.3 + dy, -43.5)], '#7CFF6B', 6);
  }
  // Cart corral and a pair of benches by the laundromat.
  bench(site, -20, 26.0, 0);
  bench(site, -14, 26.0, 0);
}

// ── Sod Almighty ───────────────────────────────────────────────────────────

const POTS = ['#B5653F', '#C9773F', '#8E5A3C', '#E8E1D2', '#5B7F4A', '#2E6E8E', '#D9B76A'];
const SEEDS = ['#FF6B5E', '#FFD166', '#7CC36E', '#B48BFF', '#FF9F43', '#4FC1E9', '#F78FB3', '#A0D468'];

/**
 * Sod Almighty's fittings beyond the counter and the shelves: green trusses with baskets hanging
 * from them, a pegboard of tools, the honey stand, end caps of watering cans and a tiered table of
 * this week's plants in the middle of the floor.
 */
function sodFixtures(site: Site): void {
  const { b, rng } = site;
  const R = SOD_ROOM;
  b.surface('#2F5D3A', 0.6, 0.3, 0.12, 0);
  for (const z of [5.6, 10.6, 15.6]) b.box(0, R.h - 0.32, z, R.x1 - R.x0, 0.22, 0.16);
  for (const z of [5.6, 10.6, 15.6]) {
    for (const x of [-9.6, -3.2, 3.4, 10.2]) {
      // Keep the PAY HERE board over the counter in view.
      if (z < 6 && x > 3) continue;
      const y = R.h - 1.45 - rng.range(0, 0.3);
      b.surface('#6B6F76', 0.5, 0.6, 0.1, 0);
      b.cylinder(x, y + 0.3, z, 0.012, 0.012, R.h - 0.43 - (y + 0.3), 4, false);
      b.surface('#5E7F4A', 0.85, 0, 0.16, 0);
      b.cylinder(x, y - 0.05, z, 0.16, 0.24, 0.24, 8, true);
      plant(site, rng.pick(['bougainvillea', 'croton', 'shrub'] as const), x, z, 0.26, 0.3, 0.26, rng.range(0, 6.28), y + 0.12);
    }
  }
  // The tool wall: a pegboard between the side door and the back corner.
  b.surface('#C8A97A', 0.9, 0, 0.22, 0).windows(0.1, 0.1, WinStyle.PUNCHED, 21);
  b.box(R.x0 + 0.03, 1.65, 14.8, 0.04, 1.7, 2.9);
  b.noWindows();
  for (let i = 0; i < 6; i++) {
    const z = 13.6 + i * 0.47;
    b.surface('#B48A5A', 0.8, 0, 0.2, 0);
    b.cylinder(R.x0 + 0.12, 0.75, z, 0.018, 0.018, 1.45, 5, true);
    b.surface(i % 3 === 0 ? '#2F7D4A' : i % 3 === 1 ? '#9AA0A8' : '#C0392B', 0.5, 0.5, 0.2, 0);
    if (i % 3 === 0) b.box(R.x0 + 0.12, 0.72, z, 0.05, 0.08, 0.36); // rake
    else if (i % 3 === 1) b.box(R.x0 + 0.12, 0.62, z, 0.03, 0.3, 0.22); // spade
    else b.box(R.x0 + 0.14, 0.7, z, 0.1, 0.05, 0.16); // hoe
  }
  sign(site, { text: 'TOOLS OF THE TRADE', kind: 'painted', font: 'block', color: '#2F5D3A', accent: '#F4E7B8', x: R.x0 + 0.06, y: 2.8, z: 14.8, width: 2.6, height: 0.36, yawLocal: -HALF_PI });
  // The honey stand by the counter: jars stacked in a little pyramid.
  b.surface('#7A5A3E', 0.85, 0, 0.26, 0);
  b.boxOn(2.6, 0, 6.2, 1.8, 0.86, 0.8);
  solid(site, 2.6, 0, 6.2, 1.8, 0.9, 0.8);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 4 - row; k++) {
      const x = 2.6 + (k - (3 - row) / 2) * 0.24;
      b.surface('#E8A33A', 0.25, 0, 0.4, 0);
      b.cylinder(x, 0.86 + row * 0.19, 6.2, 0.08, 0.08, 0.15, 8, false);
      b.surface('#F4E7B8', 0.7, 0, 0.3, 0);
      b.cylinder(x, 1.0 + row * 0.19, 6.2, 0.085, 0.085, 0.035, 8, true);
    }
  }
  sign(site, { text: 'LOCAL HONEY · BLESSED BY BEES', kind: 'painted', font: 'block', color: '#7A4A12', accent: '#F4E7B8', x: 2.6, y: 0.55, z: 5.79, width: 1.6, height: 0.3 });
  // End caps facing the door: watering cans.
  for (const x of [-8.4, -4.2]) {
    b.surface('#C9CDD3', 0.5, 0.4, 0.24, 0);
    b.boxOn(x, 0, 5.55, 0.9, 0.5, 0.7);
    solid(site, x, 0, 5.55, 0.9, 0.5, 0.7);
    for (const [dx, dz] of [[-0.22, -0.15], [0.22, -0.15], [0, 0.15]] as const) {
      b.surface(rng.pick(['#2E6E8E', '#5B7F4A', '#E86F4E', '#D9B76A']), 0.45, 0.3, 0.28, 0);
      b.cylinder(x + dx, 0.5, 5.55 + dz, 0.11, 0.11, 0.24, 8, true);
      b.box(x + dx + 0.13, 0.66, 5.55 + dz, 0.16, 0.03, 0.03);
    }
  }
  // This week's plants, on a three-step table in the middle of the floor.
  b.surface('#7A5A3E', 0.85, 0, 0.26, 0);
  // Lowest step toward the door so every row shows.
  for (const [i, h] of [0.45, 0.8, 1.15].entries()) b.boxOn(6, 0, 9.95 + i * 0.9, 4.6, h, 0.9);
  solid(site, 6, 0, 10.85, 4.6, 1.15, 2.7);
  for (const [i, h] of [0.45, 0.8, 1.15].entries()) {
    for (let x = 4.1; x <= 7.9; x += 0.76) potted(site, rng.pick(['croton', 'bougainvillea', 'shrub'] as const), x + rng.range(-0.08, 0.08), h, 9.95 + i * 0.9, 0.24);
  }
  sign(site, { text: 'THIS WEEK’S MIRACLES', kind: 'painted', font: 'serif', color: '#2F5D3A', accent: '#F4E7B8', x: 6, y: 0.28, z: 9.48, width: 2.6, height: 0.34 });
}

function sodAlmighty(site: Site): void {
  const { b, rng } = site;
  const R = SOD_ROOM, t = 0.25;
  // ── The shop floor ──
  roomShell(site, {
    x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, h: R.h, t,
    outside: '#B9D7B4', inside: '#DDE3CB', floor: '#A3998A', floorStyle: WinStyle.CONCRETE, floorCell: 2.4, ceiling: '#DAD8CE',
    lamps: [-8, 0, 8].flatMap((x) => [4, 9.5, 15].map((z) => ({ x, z, k: 0.4, r: 3.0 }))), ambient: 0.44,
    openings: [
      { side: 0, c: 0, w: 2.4, y0: 0, y1: 2.8 },
      { side: 0, c: -7.4, w: 9, y0: 0.6, y1: 3.3, glass: true },
      { side: 0, c: 7.4, w: 9, y0: 0.6, y1: 3.3, glass: true },
      { side: 3, c: 12, w: 1.8, y0: 0, y1: 2.5 },
      { side: 3, c: 5, w: 5, y0: 1.2, y1: 3.2, glass: true },
      { side: 1, c: 10, w: 6, y0: 1.2, y1: 3.2, glass: true },
      { side: 2, c: 9, w: 1.2, y0: 0, y1: 2.4 },
    ],
    parapet: 0.9, roof: '#B9B2A8',
  });
  room(site, 'sodAlmighty', 'shop', R.x0 - t, R.x1 + t, R.z0 - t, R.z1 + t, R.h);
  // Counter with a register, a cash tray and a little succulent; the clerk stands behind it.
  const C = SOD_COUNTER;
  b.surface('#8B5E3C', 0.7, 0, 0.3, 0);
  b.boxOn((C.x0 + C.x1) / 2, 0, (C.z0 + C.z1) / 2, C.x1 - C.x0, C.top - 0.05, C.z1 - C.z0);
  b.surface('#E8E1D2', 0.5, 0, 0.3, 0);
  b.boxOn((C.x0 + C.x1) / 2, C.top - 0.05, (C.z0 + C.z1) / 2 - 0.03, C.x1 - C.x0 + 0.1, 0.05, C.z1 - C.z0 + 0.12);
  solid(site, (C.x0 + C.x1) / 2, 0, (C.z0 + C.z1) / 2, C.x1 - C.x0, C.top, C.z1 - C.z0);
  b.surface('#3A3E46', 0.4, 0.4, 0.25, 0);
  b.boxOn(C.x0 + 1.2, C.top, 4.5, 0.45, 0.25, 0.4);
  b.surface('#7FE0A8', 0.3, 0, 1.4, 0);
  b.box(C.x0 + 1.2, C.top + 0.3, 4.62, 0.36, 0.16, 0.03);
  potted(site, 'croton', C.x1 - 0.5, C.top, 4.45, 0.3);
  sign(site, { text: 'PAY HERE', kind: 'painted', font: 'block', color: '#2F5D3A', accent: '#F4E7B8', x: (C.x0 + C.x1) / 2, y: 3.35, z: 4.45, width: 2.4, height: 0.5 });
  // Seed racks on the right wall: packets in rows.
  for (const zc of [8.4, 10.2, 12.0, 13.8, 15.6]) {
    b.surface('#C9CDD3', 0.5, 0.4, 0.3, 0);
    b.boxOn(R.x1 - 0.25, 0, zc, 0.45, 1.9, 1.6);
    solid(site, R.x1 - 0.25, 0, zc, 0.45, 1.9, 1.6);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 8; col++) {
        b.surface(rng.pick(SEEDS), 0.7, 0, 0.35, 0);
        b.box(R.x1 - 0.49, 0.45 + row * 0.24, zc - 0.7 + col * 0.2, 0.02, 0.17, 0.12, 2);
      }
    }
  }
  sign(site, { text: 'SEEDS OF FAITH', kind: 'painted', font: 'serif', color: '#2F5D3A', accent: '#F4E7B8', x: R.x1 - 0.06, y: 2.55, z: 12, width: 4, height: 0.55, yawLocal: HALF_PI });
  // Shelving runs of pots, fertiliser and tools.
  gondola(site, -4.2, 6, 14, 1.8, POTS);
  gondola(site, -8.4, 6, 14, 1.8, POTS);
  // Soil and mulch on pallets along the back wall.
  const bags = ['#5C4330', '#3F6B3A', '#C9A15A', '#6E5038'];
  for (const [i, x] of [-11, -8.6, -6.2, -3.8, 0.4].entries()) {
    b.surface('#A6844F', 0.9, 0, 0.25, 0);
    b.boxOn(x, 0, 17.1, 1.1, 0.14, 1.2);
    const col = bags[i % bags.length]!;
    for (let layer = 0; layer < 5; layer++) {
      b.surface(col, 0.95, 0, 0.28, 0);
      b.boxOn(x - 0.27, 0.14 + layer * 0.14, 17.1, 0.5, 0.13, 1.1);
      b.boxOn(x + 0.27, 0.14 + layer * 0.14, 17.1, 0.5, 0.13, 1.1);
    }
    solid(site, x, 0, 17.1, 1.1, 0.85, 1.2);
  }
  sign(site, { text: 'SOIL · MULCH · HOLY WATER (HOSE)', kind: 'painted', font: 'block', color: '#3E2A1E', accent: '#F4E7B8', x: -5, y: 2.6, z: R.z1 - 0.06, width: 6.5, height: 0.5 });
  sign(site, { text: 'PRAISE BE TO PERENNIALS', kind: 'painted', font: 'serif', color: '#2F5D3A', accent: '#F4E7B8', x: 4.5, y: 3.4, z: R.z1 - 0.06, width: 6.5, height: 0.7 });
  // Plant tables under the front windows and a tree in a pot by the door.
  for (const [x0, x1] of [[-11.5, -3.5]] as const) {
    b.surface('#7A5A3E', 0.85, 0, 0.28, 0);
    b.boxOn((x0 + x1) / 2, 0.76, 2.2, x1 - x0, 0.06, 1.3);
    for (const lx of [x0 + 0.2, x1 - 0.2]) for (const lz of [1.65, 2.75]) b.boxOn(lx, 0, lz, 0.08, 0.76, 0.08);
    solid(site, (x0 + x1) / 2, 0, 2.2, x1 - x0, 0.82, 1.3);
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.9) {
      potted(site, rng.pick(['croton', 'bougainvillea', 'shrub'] as const), x, 0.82, 1.85, 0.21);
      potted(site, rng.pick(['croton', 'shrub'] as const), x + 0.4, 0.82, 2.55, 0.19);
    }
  }
  potted(site, 'seagrape', -2.3, 0, 1.4, 0.55);
  solid(site, -2.3, 0, 1.4, 0.6, 0.9, 0.6);
  sodFixtures(site);

  // ── Front: sign band, halo, awnings, displays on the apron ──
  b.surface('#2F5D3A', 0.8, 0, 0, SurfFlag.WET);
  b.boxOn(0, 3.45, -0.17, 26.4, 0.95, 0.25);
  sign(site, { text: 'SOD ALMIGHTY', kind: 'painted', font: 'serif', color: '#F4E7B8', accent: '#2F5D3A', x: 0, y: 3.92, z: -0.31, width: 13, height: 0.85 });
  const halo: Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    halo.push(new Vector3(Math.cos(a) * 2.4, 6.6 + Math.sin(a) * 0.55, -0.5 + Math.sin(a) * 0.5));
  }
  neon(b, halo, '#FFE27A', 7, 0.07);
  b.surface('#9AA0A8', 0.5, 0.6, 0, SurfFlag.WET);
  for (const x of [-1.6, 1.6]) b.boxOn(x, 5.2, -0.3, 0.06, 1.0, 0.06);
  awning(b, -12, -2.9, 3.3, 1.3, 0.5, '#2F7D4A');
  awning(b, 2.9, 12, 3.3, 1.3, 0.5, '#2F7D4A');
  sign(site, { text: 'GARDEN CENTER · NURSERY · MIRACLES (SOME)', kind: 'painted', font: 'block', color: '#2F5D3A', accent: '#F3EFE3', x: R.x1 + t + 0.04, y: 3.6, z: 9, width: 11, height: 0.6, yawLocal: -HALF_PI });
  ground(site, R.x0 - t, R.x1 + t, -9.3, -0.05, 0.02, '#D9CCB4', WinStyle.PAVERS, 0.6, 5);
  for (const [x0, x1] of [[-11.5, -4.5], [4.5, 11.5]] as const) {
    b.surface('#7A5A3E', 0.85, 0, 0, SurfFlag.WET);
    b.boxOn((x0 + x1) / 2, 0.72, -3.6, x1 - x0, 0.06, 1.4);
    for (const lx of [x0 + 0.2, x1 - 0.2]) for (const lz of [-4.2, -3.0]) b.boxOn(lx, 0, lz, 0.08, 0.72, 0.08);
    solid(site, (x0 + x1) / 2, 0, -3.6, x1 - x0, 0.78, 1.4);
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.8) potted(site, rng.pick(['croton', 'bougainvillea', 'shrub'] as const), x, 0.78, -3.6 + rng.range(-0.3, 0.3), 0.26);
  }
  for (const x of [-12.4, 12.4]) {
    b.surface('#C9B79C', 0.85, 0, 0, SurfFlag.WET);
    b.cylinder(x, 0, -1.2, 0.75, 0.6, 0.7, 12, true);
    solid(site, x, 0, -1.2, 1.4, 0.7, 1.4);
    plant(site, 'bougainvillea', x, -1.2, 1.0, 1.2, 1.0, rng.range(0, 6.28), 0.7);
  }
  glow(site, 0, -3, 7, '#FFE2B0', 0.45);

  // ── Parking to the north (local +x) ──
  ground(site, R.x1 + t + 0.3, 46, -9.3, 26, 0.015, ASPHALT, WinStyle.PLAIN, 1, 9);
  stalls(site, 15, 45, 25.6, -1, 9);
  stalls(site, 15, 45, 6.4, 1, 9);
  lotLight(site, 30, 16, { twin: true, yawLocal: 0 });
  plant(site, 'hedge', 46.6, 8, 32, 1.1, 1.0, HALF_PI);

  // ── Nursery yard to the south (local −x) ──
  const yx0 = -45, yx1 = R.x0 - t, yz0 = -4, yz1 = 26;
  ground(site, yx0, yx1, yz0, yz1, 0.02, '#BDB29C', WinStyle.GRAVEL, 1, 3);
  const fc = '#2E5E3A', fh = 1.8;
  barFence(site, yx0, yz0, -24, yz0, fh, fc);
  barFence(site, -20, yz0, yx1, yz0, fh, fc);
  barFence(site, yx0, yz0, yx0, yz1, fh, fc);
  barFence(site, yx0, yz1, yx1, yz1, fh, fc);
  barFence(site, yx1, yz0, yx1, R.z0 - t, fh, fc);
  barFence(site, yx1, R.z1 + t, yx1, yz1, fh, fc);
  // Gate arch with its sign.
  b.surface(fc, 0.6, 0.4, 0, SurfFlag.WET);
  for (const x of [-24.1, -19.9]) solidBox(site, x, 0, yz0, 0.16, 2.9, 0.16);
  b.boxOn(-22, 2.6, yz0, 4.6, 0.5, 0.12);
  sign(site, { text: 'NURSERY · PLANTS SAVED DAILY', kind: 'painted', font: 'block', color: '#F4E7B8', accent: fc, x: -22, y: 2.85, z: yz0 - 0.08, width: 4.2, height: 0.4 });
  // Shade house: posts on a grid under a dark cloth.
  b.surface('#8E9298', 0.5, 0.6, 0, SurfFlag.WET);
  for (const x of [-42, -36, -30, -24, -18]) for (const z of [2, 12, 22]) solidBox(site, x, 0, z, 0.12, 3.2, 0.12);
  b.surface('#24452F', 0.95, 0, 0, SurfFlag.WET).windows(0.3, 0.3, WinStyle.STRIPES, 2);
  slab(b, rect(-43, -17, 1, 23), 3.2, 3.24, true);
  b.noWindows();
  // Benches of potted stock in rows under the cloth.
  for (const x of [-39, -33, -27, -21]) {
    b.surface('#7A6A58', 0.85, 0, 0, SurfFlag.WET);
    b.boxOn(x, 0.7, 12, 1.4, 0.06, 18);
    for (const z of [3.3, 8, 12, 16, 20.7]) for (const dx of [-0.6, 0.6]) b.boxOn(x + dx, 0, z, 0.07, 0.7, 0.07);
    solid(site, x, 0, 12, 1.4, 0.76, 18);
    for (let z = 3.6; z < 20.6; z += 1.2) {
      const kind = rng.weighted([['croton', 3], ['shrub', 3], ['bougainvillea', 2], ['hedge', 0]] as const, ([, w]) => w)![0];
      potted(site, kind, x + rng.range(-0.3, 0.3), 0.76, z, rng.range(0.24, 0.32));
    }
  }
  // Trees in big pots along the back fence, bougainvillea climbing the west fence.
  for (let x = -42; x <= -16; x += 5.2) potted(site, rng.pick(['oak', 'poinciana', 'seagrape'] as const), x, 0, 24.6, rng.range(0.4, 0.5));
  for (let z = 0; z <= 24; z += 4) plant(site, 'bougainvillea', yx0 + 0.8, z, 0.9, 1.5, 0.9);
  glow(site, -30, 8, 9, '#FFE2B0', 0.3);
  glow(site, -30, 18, 9, '#FFE2B0', 0.3);
}

// ── Mama Yoli's ────────────────────────────────────────────────────────────

const SNACKS = ['#E63946', '#F4A261', '#2A9D8F', '#E9C46A', '#264653', '#F1FAEE', '#8D5AA6', '#FF7F50', '#3A86FF'];

function mamaYolis(site: Site): void {
  const { b, rng } = site;
  const R = YOLI_ROOM, t = 0.22;
  roomShell(site, {
    x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, h: R.h, t,
    outside: '#F7D046', inside: '#F2E8D0', floor: '#EDE6D6', floorStyle: WinStyle.PAVERS, floorCell: 0.5, ceiling: '#F4F1EA',
    lamps: [-3.5, 2.5].flatMap((x) => [3, 8.5].map((z) => ({ x, z, k: 0.5, r: 2.6 }))), ambient: 0.6,
    openings: [
      { side: 0, c: -1, w: 1.1, y0: 0, y1: 2.4 },
      { side: 0, c: -3.9, w: 2.6, y0: 0.95, y1: 2.4, glass: true },
      { side: 0, c: 3.4, w: 5.6, y0: 0.9, y1: 2.5, glass: true },
      { side: 1, c: 4.5, w: 3, y0: 1.0, y1: 2.4, glass: true },
    ],
    parapet: 0.7, roof: '#B9B2A8',
  });
  room(site, 'mamaYolis', 'shop', R.x0 - t, R.x1 + t, R.z0 - t, R.z1 + t, R.h);
  // The counter: red laminate, a register, a pastry case glowing warm.
  const C = YOLI_COUNTER;
  b.surface('#C0392B', 0.55, 0, 0.3, 0);
  b.boxOn((C.x0 + C.x1) / 2, 0, (C.z0 + C.z1) / 2, C.x1 - C.x0, C.top - 0.05, C.z1 - C.z0);
  b.surface('#EDE6D6', 0.4, 0, 0.3, 0);
  b.boxOn((C.x0 + C.x1) / 2, C.top - 0.05, (C.z0 + C.z1) / 2, C.x1 - C.x0 + 0.08, 0.05, C.z1 - C.z0 + 0.1);
  solid(site, (C.x0 + C.x1) / 2, 0, (C.z0 + C.z1) / 2, C.x1 - C.x0, C.top, C.z1 - C.z0);
  b.surface('#3A3E46', 0.4, 0.4, 0.25, 0);
  b.boxOn(C.x0 + 0.6, C.top, 3.8, 0.42, 0.24, 0.38);
  b.surface('#FFD9A0', 0.2, 0, 1.2, 0);
  b.boxOn(C.x1 - 0.8, C.top, 3.72, 1.1, 0.42, 0.5);
  b.surface('#E9A93C', 0.8, 0, 0.6, 0);
  for (let i = 0; i < 4; i++) b.boxOn(C.x1 - 1.2 + i * 0.26, C.top + 0.06, 3.72, 0.18, 0.06, 0.12);
  // Lotto and cigarettes behind the clerk on the left wall.
  b.surface('#4A3A2E', 0.7, 0, 0.25, 0);
  b.boxOn(R.x0 + 0.25, 0, 6.2, 0.5, 2.2, 3.4);
  solid(site, R.x0 + 0.25, 0, 6.2, 0.5, 2.2, 3.4);
  for (let row = 0; row < 7; row++) for (let col = 0; col < 12; col++) {
    b.surface(rng.pick(SNACKS), 0.6, 0, 0.35, 0);
    b.box(R.x0 + 0.51, 0.9 + row * 0.18, 4.7 + col * 0.26, 0.02, 0.14, 0.2, 1);
  }
  sign(site, { text: 'NO FIADO', kind: 'painted', font: 'brush', color: '#C0392B', accent: '#FFF4D6', x: R.x0 + 0.06, y: 2.65, z: 6.2, width: 2.2, height: 0.5, yawLocal: -HALF_PI });
  sign(site, { text: 'HOY: PASTELITOS DE GUAYABA', kind: 'painted', font: 'brush', color: '#2A6F4F', accent: '#FFF4D6', x: -1.2, y: 2.9, z: 4.6, width: 3.6, height: 0.42 });
  // Aisles and the fridge wall.
  gondola(site, 1.0, 5.0, 9.6, 1.5, SNACKS);
  gondola(site, 4.0, 5.0, 9.6, 1.5, SNACKS);
  b.surface('#C9CDD3', 0.4, 0.6, 0.2, 0);
  b.boxOn(2.55, 0, 11.6, 8.1, 2.2, 0.8);
  solid(site, 2.55, 0, 11.6, 8.1, 2.2, 0.8);
  for (let i = 0; i < 5; i++) {
    const x = -1.05 + i * 1.62 + 0.81;
    b.surface('#D8F0FF', 0.1, 0, 1.15, 0);
    b.box(x, 1.1, 11.19, 1.46, 1.85, 0.02, 32);
    for (let shelf = 0; shelf < 4; shelf++) for (let k = 0; k < 6; k++) {
      b.surface(rng.pick(SNACKS), 0.4, 0, 0.5, 0);
      b.box(x - 0.6 + k * 0.24, 0.42 + shelf * 0.44, 11.17, 0.12, 0.26, 0.02, 32);
    }
  }
  b.surface('#F4F4F2', 0.5, 0.2, 0.3, 0);
  b.boxOn(6.2, 0, 2.4, 1.1, 0.9, 2.4);
  b.surface('#CFE9FF', 0.1, 0, 0.9, 0);
  b.boxOn(6.2, 0.9, 2.4, 1.0, 0.02, 2.3);
  solid(site, 6.2, 0, 2.4, 1.1, 0.92, 2.4);

  // ── Outside: hand-painted signs, the coffee window, bars, the ice chest ──
  sign(site, { text: 'MAMA YOLI’S', kind: 'painted', font: 'brush', color: '#C0392B', accent: '#FFF4D6', x: 0.5, y: 3.0, z: -0.3, width: 8, height: 0.9 });
  sign(site, { text: 'CAFECITO · PASTELITOS · LOTTO · HIELO', kind: 'painted', font: 'brush', color: '#1F4E79', accent: '#F7D046', x: R.x1 + t + 0.05, y: 3.0, z: 6.5, width: 9.5, height: 0.55, yawLocal: -HALF_PI });
  sign(site, { text: 'MAMA YOLI’S', kind: 'painted', font: 'brush', color: '#C0392B', accent: '#F7D046', x: R.x1 + t + 0.05, y: 1.65, z: 9.6, width: 3.6, height: 1.0, yawLocal: -HALF_PI });
  sign(site, { text: 'CAFECITO', kind: 'painted', font: 'script', color: '#6B3E26', accent: '#FFF4D6', x: -3.9, y: 2.7, z: -0.3, width: 2.4, height: 0.42 });
  sign(site, { text: 'CUSTOMER PARKING · MAMA IS WATCHING', kind: 'painted', font: 'block', color: '#C0392B', accent: '#FFF4D6', x: R.x0 - t - 0.05, y: 2.4, z: 6, width: 6, height: 0.5, yawLocal: HALF_PI });
  b.surface('#EDE6D6', 0.6, 0, 0, SurfFlag.WET);
  b.box(-3.9, 0.98, -0.43, 2.7, 0.06, 0.42);
  solid(site, -3.9, 0.6, -0.43, 2.7, 0.44, 0.42);
  awning(b, 0.4, 6.4, 2.75, 1.1, 0.4, '#D9412F');
  b.surface('#2B2B30', 0.5, 0.6, 0, SurfFlag.WET);
  for (const [c, w] of [[3.4, 5.6], [-3.9, 2.6]] as const) {
    for (let x = c - w / 2 + 0.12; x < c + w / 2; x += 0.16) b.boxOn(x, 0.9, -0.3, 0.025, 1.55, 0.025, 1 | 2 | 16 | 32);
    b.box(c, 1.6, -0.3, w, 0.04, 0.04);
  }
  b.surface('#F4F4F2', 0.6, 0.1, 0, SurfFlag.WET);
  solidBox(site, 5.2, 0, -1.0, 1.4, 1.1, 0.75);
  sign(site, { text: 'HIELO · ICE', kind: 'painted', font: 'block', color: '#2E86C1', accent: '#F4F4F2', x: 5.2, y: 0.7, z: -1.39, width: 1.2, height: 0.36 });
  bench(site, 1.8, -1.1, 0, '#2E86C1');
  ground(site, R.x0 - t, R.x1 + 2.2, -5.5, -t, 0.02, '#D6CEC0', WinStyle.CONCRETE, 1.4, 4);
  ground(site, -15, R.x0 - t, -5.5, 12, 0.015, ASPHALT, WinStyle.PLAIN, 1, 4);
  nested(site, -10.7, 12, Math.PI, (s) => stalls(s, -4.3, 4.3, 0, 1, 4));
  plant(site, 'hedge', -15.6, 14, 18, 1.1, 0.9, HALF_PI);
  plant(site, 'croton', -2.4, -0.7, 0.9);
  plant(site, 'oak', 1, 17.5, 1.0);
  glow(site, -1, -2.5, 6, '#FFE2B0', 0.5);
}

// ── Mangrove Mart ──────────────────────────────────────────────────────────

function mangroveMart(site: Site): void {
  const { b, rng } = site;
  const W = 24, D = 15, H = 4.6, wall = '#F2F0EA', green = '#1F7A5A';
  const poly = rect(-W / 2, W / 2, 0, D);
  b.surface(wall, 0.88, 0, 0, SurfFlag.WET);
  facade(b, outward(poly), [{ y0: 0, y1: 3.0, win: [3.0, 3.0, WinStyle.STOREFRONT, 23] }, { y0: 3.0, y1: H }]);
  parapetRoof(b, poly, H, 0.8, '#B9B2A8', wall);
  mass(site, 0, 0, D / 2, W, H + 0.8, D);
  b.surface(green, 0.7, 0, 0, SurfFlag.WET);
  b.boxOn(0, H - 0.3, -0.06, W + 0.1, 0.5, 0.12);
  b.surface('#F4F0E8', 0.75, 0, 0, SurfFlag.WET);
  slab(b, rect(-W / 2, W / 2, -2.6, 0.05), 3.1, 3.3, true);
  b.surface('#E8EBEF', 0.35, 0.6, 0, SurfFlag.WET);
  for (const x of [-11.6, -4, 4, 11.6]) solidBox(site, x, 0, -2.4, 0.2, 3.1, 0.2);
  sign(site, { text: 'MANGROVE MART', kind: 'neon', font: 'retro', color: '#3DFFB0', accent: green, x: 0, y: 4.25, z: -0.14, width: 10, height: 0.9 });
  sign(site, { text: 'OPEN 24 HOURS', kind: 'neon', font: 'block', color: '#FF4A3D', accent: '#111111', x: 5, y: 2.4, z: -0.07, width: 2.6, height: 0.4 });
  sign(site, { text: 'COLD BEER · ICE · LOTTO · LIVE BAIT', kind: 'painted', font: 'block', color: green, accent: wall, x: W / 2 + 0.05, y: 3.2, z: 7.5, width: 11, height: 0.6, yawLocal: -HALF_PI });
  sign(site, { text: 'MANGROVE MART', kind: 'painted', font: 'retro', color: green, accent: wall, x: W / 2 + 0.05, y: 1.8, z: 7.5, width: 9, height: 1.1, yawLocal: -HALF_PI });
  // Ice merchandiser, propane cage, a bench and a bin.
  b.surface('#F4F4F2', 0.6, 0.1, 0, SurfFlag.WET);
  solidBox(site, -9, 0, -0.75, 1.5, 2.0, 0.9);
  sign(site, { text: 'ICE', kind: 'painted', font: 'block', color: '#2E86C1', accent: '#F4F4F2', x: -9, y: 1.45, z: -1.22, width: 1.1, height: 0.5 });
  b.surface('#8E9298', 0.5, 0.6, 0, SurfFlag.WET);
  solidBox(site, -6.6, 0, -0.6, 1.3, 1.5, 0.7);
  sign(site, { text: 'PROPANE', kind: 'painted', font: 'stencil', color: '#C0392B', accent: '#E8EBEF', x: -6.6, y: 1.2, z: -0.97, width: 1.1, height: 0.25 });
  bench(site, 1.5, -1.3, 0, green);
  // Gas canopy with two pump islands.
  const gx0 = -36, gx1 = -16, gz0 = -14.5, gz1 = -4;
  b.surface('#E8EBEF', 0.4, 0.5, 0, SurfFlag.WET);
  for (const x of [gx0 + 2, gx1 - 2]) for (const z of [gz0 + 2, gz1 - 2]) solidBox(site, x, 0, z, 0.5, 4.8, 0.5);
  b.surface('#F6F6F4', 0.7, 0, 0, SurfFlag.WET);
  slab(b, rect(gx0, gx1, gz0, gz1), 4.8, 5.5, true);
  b.surface(green, 0.6, 0, 0, SurfFlag.WET);
  b.box((gx0 + gx1) / 2, 5.25, gz0 - 0.02, gx1 - gx0 + 0.04, 0.5, 0.04);
  b.box((gx0 + gx1) / 2, 5.25, gz1 + 0.02, gx1 - gx0 + 0.04, 0.5, 0.04);
  b.surface('#EEF4FF', 0.2, 0, 5, SurfFlag.NIGHT);
  for (const x of [-32, -26, -20]) for (const z of [-11.5, -7]) b.box(x, 4.78, z, 1.4, 0.04, 0.9);
  for (const x of [-30, -22]) {
    b.surface('#CFC8BC', 0.85, 0, 0, SurfFlag.WET);
    solidBox(site, x, 0, (gz0 + gz1) / 2, 1.0, 0.2, 5.4);
    for (const z of [-11.2, -7.3]) {
      b.surface(green, 0.5, 0.2, 0, SurfFlag.WET);
      solidBox(site, x, 0.2, z, 0.7, 1.7, 0.45);
      b.surface('#9FF5D0', 0.2, 0, 1.4, SurfFlag.NIGHT);
      b.box(x, 1.55, z - 0.24, 0.4, 0.25, 0.02, 32);
    }
    glow(site, x, (gz0 + gz1) / 2, 10, '#EEF4FF', 0.55);
  }
  ground(site, -44, 14.3, -15.2, -0.02, 0.015, '#8C8A86', WinStyle.CONCRETE, 3, 13);
  pylon(site, 12.5, -13.2, { h: 6.2, w: 4.4, name: 'MANGROVE MART', font: 'retro', accent: green, panels: ['GAS · BAIT · ICE', 'NO WORRIES'], yawLocal: -Math.PI / 4 });
  lotLight(site, 0, -10, { twin: true });
  plant(site, 'seagrape', -40, -2, 1.1);
  plant(site, 'seagrape', 13, 8, 1.0);
  for (let x = -10; x < 10; x += 2.2) plant(site, rng.chance(0.5) ? 'croton' : 'shrub', x, D + 0.9, 0.9);
}

// ── Palmetto Garage ────────────────────────────────────────────────────────

function palmettoGarage(site: Site): void {
  const { b, rng } = site;
  const W = 32, D = 15, H = 5.4, wall = '#E8E2D6', red = '#B3282D', inset = 1.2;
  const body = rect(-W / 2, W / 2, inset, D);
  b.surface(wall, 0.88, 0, 0, SurfFlag.WET);
  facade(b, outward(body), [{ y0: 0, y1: H }]);
  parapetRoof(b, body, H, 0.7, '#A9A49C', wall);
  mass(site, 0, 0, (inset + D) / 2, W, H + 0.7, D - inset);
  // Bays: piers and a header across the front; two doors down, two bays open.
  const bays = [-12.2, -7.6, -3.0, 1.6];
  const bw = 4.0;
  b.surface(wall, 0.88, 0, 0, SurfFlag.WET);
  b.boxOn(-5.3, 3.7, inset / 2, 21.4, H - 3.7, inset);
  let x = -W / 2;
  for (const c of bays) {
    if (c - bw / 2 > x + 0.01) b.boxOn((x + c - bw / 2) / 2, 0, inset / 2, c - bw / 2 - x, 3.7, inset);
    x = c + bw / 2;
  }
  b.boxOn((x + 5.4) / 2, 0, inset / 2, 5.4 - x, 3.7, inset);
  for (const [i, c] of bays.entries()) {
    if (i % 2 === 0) {
      b.surface('#EFE7D6', 0.6, 0.3, 0, SurfFlag.WET).windows(1, 0.12, WinStyle.CORRUGATED, 3);
      b.boxOn(c, 0, 0.9, bw, 3.7, 0.08);
      b.noWindows();
      mass(site, c, 0, 0.9, bw, 3.7, 0.1);
    } else {
      // An open bay: a dark shop, a two-post lift and a red tool chest.
      b.surface('#2C2A2E', 0.9, 0, 0.12, 0);
      b.boxOn(c, 0, inset - 0.02, bw, 3.7, 0.04);
      b.surface('#F2C230', 0.5, 0.4, 0, 0);
      for (const dx of [-1.6, 1.6]) b.boxOn(c + dx, 0, inset - 0.3, 0.25, 3.2, 0.25);
      b.boxOn(c, 1.0, inset - 0.45, 3.0, 0.12, 0.2);
      b.surface('#C0392B', 0.4, 0.3, 0, 0);
      b.boxOn(c + 1.1, 0, inset - 0.3, 0.7, 1.0, 0.45);
      b.surface('#FFE7B8', 0.2, 0, 2.5, SurfFlag.NIGHT);
      b.box(c, 3.55, inset - 0.6, 1.6, 0.04, 0.2);
      glow(site, c, -0.5, 5, '#FFE2B0', 0.35);
    }
  }
  // The office: a glazed front with a door.
  b.surface(wall, 0.88, 0, 0, SurfFlag.WET).windows(2.4, 3.0, WinStyle.STOREFRONT, 41);
  b.boxOn(10.7, 0, inset / 2, 10.6, 3.0, inset);
  b.noWindows();
  b.boxOn(10.7, 3.0, inset / 2, 10.6, H - 3.0, inset);
  mass(site, 10.7, 0, inset / 2, 10.6, H, inset);
  b.surface(red, 0.7, 0, 0, SurfFlag.WET);
  b.boxOn(0, H - 0.25, -0.03, W + 0.1, 0.3, 0.1);
  sign(site, { text: 'PALMETTO GARAGE', kind: 'painted', font: 'slab', color: red, accent: '#F6EBD9', x: -5.3, y: 4.65, z: -0.08, width: 16, height: 1.0 });
  sign(site, { text: 'BRAKES · TIRES · A/C · NO JUDGMENT', kind: 'painted', font: 'block', color: '#2A2A33', accent: '#F6EBD9', x: -5.3, y: 3.98, z: -0.08, width: 10, height: 0.36 });
  sign(site, { text: 'OFFICE', kind: 'painted', font: 'block', color: '#FFFFFF', accent: red, x: 10.7, y: 3.4, z: -0.08, width: 2.4, height: 0.4 });
  // Tyres, drums, an air pump and an A-frame.
  for (const [tx, tz] of [[-17.2, 2], [-17.2, 4], [-17.6, 6.4], [17.4, 3], [17.4, 5.2]] as const) {
    const n = rng.int(3, 5);
    b.surface('#1E1E22', 0.85, 0, 0, SurfFlag.WET);
    for (let i = 0; i < n; i++) b.cylinder(tx, i * 0.24, tz, 0.34, 0.34, 0.22, 10, true);
    solid(site, tx, 0, tz, 0.7, n * 0.24, 0.7);
  }
  for (const [dx, col] of [[0, '#2E86C1'], [0.7, '#C0392B'], [1.4, '#2E86C1']] as const) {
    b.surface(col, 0.6, 0.3, 0, SurfFlag.WET);
    b.cylinder(-17.4 + dx, 0, 9, 0.3, 0.3, 0.9, 10, true);
  }
  solid(site, -16.7, 0, 9, 2.1, 0.9, 0.7);
  b.surface('#C0392B', 0.5, 0.3, 0, SurfFlag.WET);
  solidBox(site, 15, 0, -3, 0.45, 1.4, 0.35);
  b.surface('#F6EBD9', 0.8, 0, 0, SurfFlag.WET);
  b.pushTRS(7, 0, -6, 0);
  b.quad([0.5, 0, -0.35], [-0.5, 0, -0.35], [-0.5, 1.0, 0], [0.5, 1.0, 0]);
  b.quad([-0.5, 0, 0.35], [0.5, 0, 0.35], [0.5, 1.0, 0], [-0.5, 1.0, 0]);
  b.pop();
  sign(site, { text: 'CHECK ENGINE? CHECK US.', kind: 'painted', font: 'block', color: red, accent: '#F6EBD9', x: 7, y: 0.55, z: -6.2, width: 0.9, height: 0.5 });
  ground(site, -22, 22, -19.2, -0.02, 0.015, '#A19D95', WinStyle.CONCRETE, 3, 17);
  lotLight(site, -20, -12, {});
  plant(site, 'seagrape', 21, 10, 1.0);
}

// ── Sudsy Flamingo ─────────────────────────────────────────────────────────

function sudsyFlamingo(site: Site): void {
  const { b, rng } = site;
  const L = 48, D = 9, H = 5.6, pink = '#F7A8C4', hot = '#FF5FA2';
  // Tunnel walls with portholes, open at both ends.
  for (const [z0, z1, out] of [[0, 0.3, true], [D - 0.3, D, false]] as const) {
    b.surface(pink, 0.85, 0, 0, SurfFlag.WET);
    const poly = rect(-L / 2, L / 2, z0, z1);
    facade(b, outward(poly), [{ y0: 0, y1: 0.6 }, { y0: 0.6, y1: 2.9, win: [3, 2.3, WinStyle.PORTHOLE, out ? 5 : 6] }, { y0: 2.9, y1: H }]);
    mass(site, 0, 0, (z0 + z1) / 2, L, H, z1 - z0);
  }
  b.surface('#FBE7EF', 0.8, 0, 0, SurfFlag.WET);
  slab(b, rect(-L / 2 - 0.3, L / 2 + 0.3, -0.3, D + 0.3), H, H + 0.4, true);
  b.surface(hot, 0.6, 0, 0, SurfFlag.WET);
  b.box(0, H + 0.2, -0.32, L + 0.7, 0.42, 0.05);
  // Inside: dark walls, a floor with guide rails, brushes, coloured strip lights.
  b.surface('#3B2E45', 0.9, 0, 0.15, 0);
  b.box(0, H / 2, 0.32, L, H, 0.02, 16);
  b.box(0, H / 2, D - 0.32, L, H, 0.02, 32);
  b.surface('#8E9298', 0.4, 0.6, 0, SurfFlag.WET);
  for (const z of [3.4, 5.6]) b.boxOn(0, 0, z, L, 0.12, 0.12);
  for (const x of [-14, -2, 10]) {
    b.surface(rng.pick(['#36C6FF', hot, '#B48BFF']), 0.9, 0, 0.2, 0);
    b.cylinder(x, 0.1, 1.2, 0.55, 0.55, 3.0, 12, true);
    b.cylinder(x, 0.1, D - 1.2, 0.55, 0.55, 3.0, 12, true);
    b.tube([new Vector3(x + 4, 3.7, 1.2), new Vector3(x + 4, 3.7, D - 1.2)], 0.45, 10);
  }
  for (const [z, col] of [[1, '#36C6FF'], [D - 1, '#FF5FA2']] as const) {
    b.surface(col, 0.3, 0, 4, 0);
    b.box(0, H - 0.08, z, L - 1, 0.05, 0.12);
  }
  // End arches.
  for (const x of [-L / 2 - 0.15, L / 2 + 0.15]) {
    const arch: Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      arch.push(new Vector3(x, 0.2 + Math.sin(a) * (H - 0.4), D / 2 - Math.cos(a) * (D / 2 - 0.2)));
    }
    b.surface(hot, 0.4, 0.2, 0.4, 0);
    b.tube(arch, 0.22, 8);
  }
  sign(site, { text: 'Sudsy Flamingo', kind: 'neon', font: 'script', color: hot, accent: '#2A1830', x: 4, y: 4.25, z: -0.12, width: 15, height: 1.6 });
  sign(site, { text: 'CAR WASH · BUBBLES INCLUDED · $7', kind: 'painted', font: 'retro', color: '#FFFFFF', accent: hot, x: 4, y: 3.2, z: -0.1, width: 9, height: 0.42 });
  // The flamingo on the roof, one leg up.
  const fx = -15, fz = 4.5, fy = H + 0.4;
  b.surface('#E84F8A', 0.5, 0.1, 0.1, SurfFlag.WET);
  b.cylinder(fx, fy, fz, 0.13, 0.11, 3.6, 8, true);
  b.tube([new Vector3(fx + 0.4, fy + 3.6, fz), new Vector3(fx + 1.1, fy + 2.6, fz + 0.1), new Vector3(fx + 0.5, fy + 2.0, fz + 0.1)], 0.1, 6);
  b.surface('#FF7FB0', 0.55, 0, 0.12, SurfFlag.WET);
  b.sphere(fx + 0.3, fy + 4.6, fz, 1.6, 14, 10, 0.68);
  b.sphere(fx + 0.6, fy + 4.75, fz - 1.05, 1.1, 10, 8, 0.4);
  b.sphere(fx + 0.6, fy + 4.75, fz + 1.05, 1.1, 10, 8, 0.4);
  const neck = [new Vector3(fx - 1.0, fy + 4.9, fz), new Vector3(fx - 1.9, fy + 6.0, fz), new Vector3(fx - 1.3, fy + 7.2, fz), new Vector3(fx - 1.7, fy + 8.3, fz)];
  b.tube(neck, (tt) => 0.42 - tt * 0.16, 10);
  b.sphere(fx - 1.75, fy + 8.5, fz, 0.55, 12, 8, 1);
  b.surface('#F4E1A8', 0.5, 0, 0, SurfFlag.WET);
  b.tube([new Vector3(fx - 2.2, fy + 8.5, fz), new Vector3(fx - 2.8, fy + 8.1, fz)], (tt) => 0.2 - tt * 0.08, 8);
  b.surface('#1E1E22', 0.4, 0, 0, SurfFlag.WET);
  b.tube([new Vector3(fx - 2.8, fy + 8.1, fz), new Vector3(fx - 3.1, fy + 7.75, fz)], (tt) => 0.12 - tt * 0.1, 8);
  for (const s of [-1, 1]) b.sphere(fx - 2.0, fy + 8.65, fz + s * 0.45, 0.09, 6, 4, 1);
  glow(site, fx, fz - 3, 6, '#FF8FC8', 0.35);
  // Vacuum bays under a striped canopy, the pay kiosk, lane lines.
  ground(site, -44, 44, -16.6, 30, 0.015, ASPHALT, WinStyle.PLAIN, 1, 21);
  b.surface('#E8EBEF', 0.4, 0.6, 0, SurfFlag.WET);
  for (const x of [-26, -13, 0, 13, 26]) solidBox(site, x, 0, 21.5, 0.2, 3.3, 0.2);
  b.surface(hot, 0.85, 0, 0, SurfFlag.WET).windows(1.0, 1, WinStyle.STRIPES, 1);
  slab(b, rect(-27, 27, 19.5, 23.5), 3.3, 3.42, true);
  b.noWindows();
  for (const x of [-20, -12, -4, 4, 12, 20]) {
    b.surface('#F2C230', 0.5, 0.3, 0, SurfFlag.WET);
    solidBox(site, x, 0, 22.6, 0.45, 1.7, 0.45);
    b.surface('#2B2B30', 0.6, 0, 0, SurfFlag.WET);
    b.tube([new Vector3(x, 1.6, 22.4), new Vector3(x - 0.4, 1.9, 21.6), new Vector3(x - 0.9, 0.8, 20.8)], 0.05, 6);
  }
  b.surface(pink, 0.8, 0, 0, SurfFlag.WET);
  solidBox(site, -32, 0, 4.5, 1.6, 2.4, 2.4);
  b.surface(hot, 0.6, 0, 0, SurfFlag.WET);
  slab(b, rect(-33.4, -30.6, 2.9, 6.1), 2.4, 2.6, true);
  sign(site, { text: 'PAY HERE · SMILE', kind: 'painted', font: 'block', color: hot, accent: '#FFFFFF', x: -32, y: 1.7, z: 3.27, width: 1.4, height: 0.4 });
  b.surface('#F4F0E8', 0.6, 0, 0, SurfFlag.WET);
  for (const z of [1.2, 7.8]) b.boxOn(-34, 0.015, z, 20, 0.01, 0.15);
  lotLight(site, -38, 14, { twin: true });
  lotLight(site, 36, 14, { twin: true });
  for (const x of [-42, -36, 36, 42]) plant(site, 'croton', x, -14.5, 1.0);
}

/** Every Flats shop landmark. */
export function buildFlatsShops(grid: ChunkGrid, out: SiteOutput): void {
  const F = FLATS_FRAMES;
  inSite(grid, out, F.palmettoPlaza, 0x504c415a, palmettoPlaza);
  inSite(grid, out, F.sodAlmighty, 0x534f4421, sodAlmighty);
  inSite(grid, out, F.mamaYolis, 0x594f4c49, mamaYolis);
  inSite(grid, out, F.mangroveMart, 0x4d415254, mangroveMart);
  inSite(grid, out, F.palmettoGarage, 0x47415241, palmettoGarage);
  inSite(grid, out, F.sudsyFlamingo, 0x53554453, sudsyFlamingo);
}

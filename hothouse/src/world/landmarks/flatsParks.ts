import { Color, Vector3 } from 'three';
import { curve, smoothstep } from '@/core/math';
import { SurfFlag, WinStyle } from '@/render/geo/MeshBuilder';
import type { ChunkGrid } from '../ChunkGrid';
import type { Poly } from '../geom';
import { hipRoof2, rect } from '../buildings/flatsStyles';
import { facade, outward, parapetRoof, slab } from '../buildings/kit';
import type { ShrubKind } from '../vegetation/Shrubs';
import { FLATS_FRAMES } from './FlatsSites';
import { pylon } from './flatsShops';
import { barFence, bench, glow, ground, inSite, lotLight, mass, nested, plant, sign, solid, solidBox, stalls, type Site, type SiteOutput } from './flatsKit';

const HALF_PI = Math.PI / 2;

/** An ellipse outline, oriented like `rect`. */
function ellipse(cx: number, cz: number, rx: number, rz: number, n = 28): Poly {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cz - Math.sin(a) * rz]);
  }
  return out;
}

/** A raised pond: a stone coping and a still, glossy surface brim-full inside it. */
function pond(site: Site, cx: number, cz: number, rx: number, rz: number, water = '#2C6C78'): void {
  const { b } = site;
  b.surface('#D6CBB8', 0.85, 0, 0, SurfFlag.WET).noWindows();
  slab(b, ellipse(cx, cz, rx + 0.6, rz + 0.6, 36), 0, 0.3);
  b.surface(water, 0.05, 0.1, 0.06, SurfFlag.WET);
  b.cap(outward(ellipse(cx, cz, rx, rz, 36)), 0.315, 1);
}

/** A short park lamp with a globe and a pool of light. */
function parkLamp(site: Site, x: number, z: number): void {
  const { b } = site;
  b.surface('#2B2F3A', 0.5, 0.6, 0, SurfFlag.WET);
  b.cylinder(x, 0, z, 0.08, 0.06, 3.4, 8, true);
  b.surface('#FFF1D6', 0.2, 0, 4, SurfFlag.NIGHT);
  b.sphere(x, 3.6, z, 0.26, 10, 6, 1);
  glow(site, x, z, 7, '#FFE2B0', 0.45);
  solid(site, x, 0, z, 0.2, 2.5, 0.2);
}

/** A bench at (x, z) turned to look at (tx, tz). */
function benchFacing(site: Site, x: number, z: number, tx: number, tz: number): void {
  bench(site, x, z, Math.atan2(-(tx - x), -(tz - z)));
}

/** A shopping cart left where it stopped. */
function cart(site: Site, x: number, z: number, yawLocal: number): void {
  const { b } = site;
  b.pushTRS(x, 0, z, yawLocal);
  b.surface('#A9AEB6', 0.4, 0.8, 0, SurfFlag.WET).windows(0.08, 0.08, WinStyle.STRIPES, 3);
  b.boxOn(0, 0.42, 0, 0.55, 0.45, 0.85);
  b.noWindows();
  b.box(0, 1.0, 0.5, 0.58, 0.04, 0.04);
  b.surface('#2B2B30', 0.7, 0, 0, SurfFlag.WET);
  for (const [dx, dz] of [[-0.24, -0.36], [0.24, -0.36], [-0.24, 0.36], [0.24, 0.36]] as const) b.boxOn(dx, 0, dz, 0.04, 0.42, 0.04);
  b.pop();
  solid(site, x, 0, z, 0.6, 0.9, 0.9);
}

// ── The Lot ────────────────────────────────────────────────────────────────

type Path = (t: number) => readonly [number, number];
const RUBBER = new Color('#18151B');
const _ink = new Color();

/**
 * One flat mark on the asphalt along `path` (local x, z for t in 0…1), `width` wide and `length`
 * metres long, laid just over the stall paint. Its colour runs from `base` toward `ink` by
 * `alpha`, fading in and out at the ends and breathing along the way like worn rubber or paint.
 */
function mark(site: Site, path: Path, length: number, width: number, alpha: number, base: Color, ink: Color, offset = 0): void {
  const { b, rng } = site;
  const n = Math.max(8, Math.ceil(length / 0.6));
  const phase = rng.range(0, 60);
  const wobble = rng.range(0.25, 0.45);
  b.surface(base, 0.92, 0, 0, SurfFlag.WET).noWindows();
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [x, z] = path(t);
    const [ax, az] = path(Math.max(0, t - 0.5 / n));
    const [bx, bz] = path(Math.min(1, t + 0.5 / n));
    const tl = Math.hypot(bx - ax, bz - az) || 1;
    // The side vector (−tz, tx): a strip from +side to −side faces up with this winding.
    const sx = -(bz - az) / tl, sz = (bx - ax) / tl;
    const cx = x + sx * offset, cz = z + sz * offset;
    const d = t * length;
    const breathe = 0.8 + 0.12 * Math.sin(d * 0.21 + phase) + 0.08 * Math.sin(d * 0.83 + phase * 1.7);
    const ends = smoothstep(0, 0.07, t) * smoothstep(1, 0.8, t);
    _ink.copy(base).lerp(ink, Math.min(1, alpha * ends * breathe));
    const w = width * (1 + wobble * 0.3 * Math.sin(d * 0.5 + phase));
    const a = b.vertex(cx + sx * w * 0.5, 0.05, cz + sz * w * 0.5, 0, 1, 0, 0, d);
    b.tintLast(_ink.r, _ink.g, _ink.b);
    const c = b.vertex(cx - sx * w * 0.5, 0.05, cz - sz * w * 0.5, 0, 1, 0, 1, d);
    b.tintLast(_ink.r, _ink.g, _ink.b);
    if (prev >= 0) b.quadIdx(prev, a, c, prev + 1);
    prev = a;
  }
}

/** A pair of tyre tracks a truck's width apart. */
function skid(site: Site, path: Path, length: number, alpha: number, base: Color): void {
  for (const side of [-0.85, 0.85]) mark(site, path, length, site.rng.range(0.3, 0.38), alpha * site.rng.range(0.85, 1), base, RUBBER, side);
}

/** Donuts: `loops` turns of a slowly wandering circle, the way a slide spins out. */
function donut(site: Site, cx: number, cz: number, r: number, loops: number, alpha: number, base: Color): void {
  const a0 = site.rng.range(0, Math.PI * 2);
  const dr = site.rng.range(-0.6, 0.9);
  const wx = site.rng.range(-1.6, 1.6), wz = site.rng.range(-1.2, 1.2);
  const path: Path = (t) => {
    const a = a0 + t * loops * Math.PI * 2;
    const rr = r + dr * t;
    return [cx + wx * t + Math.cos(a) * rr, cz + wz * t + Math.sin(a) * rr];
  };
  skid(site, path, loops * Math.PI * 2 * r, alpha, base);
}

/** A cubic Bézier through four local points. */
function bezier(p0: readonly [number, number], p1: readonly [number, number], p2: readonly [number, number], p3: readonly [number, number]): Path {
  return (t) => {
    const u = 1 - t;
    const k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
    return [k0 * p0[0] + k1 * p1[0] + k2 * p2[0] + k3 * p3[0], k0 * p0[1] + k1 * p1[1] + k2 * p2[1] + k3 * p3[1]];
  };
}

/**
 * The Lot is where the Flats slides after dark: donuts burned into the old stalls, long arcs
 * between them, a spray-painted circle round the favourite spot and chevrons from the gate by the
 * booth, so from Sawgrass Trail it reads as a place to drift before anyone says so.
 */
function driftMarks(site: Site, asphalt: string): void {
  const base = new Color(asphalt);
  // The circle by the gate: fresh, deep, several sessions on top of each other.
  donut(site, -30, -36, 4.8, 2.2, 0.85, base);
  donut(site, -28.6, -35.2, 5.4, 1.6, 0.7, base);
  donut(site, -31.2, -37, 4.3, 1.3, 0.55, base);
  // Older ones further in.
  donut(site, 16, -20, 5.0, 1.7, 0.5, base);
  donut(site, -58, -6, 4.6, 1.4, 0.42, base);
  donut(site, 52, -38, 5.2, 1.2, 0.35, base);
  // Long arcs: entries from the gate, a figure through the middle, an exit toward the trail.
  skid(site, bezier([-86, -41], [-66, -47], [-46, -46], [-35, -40]), 54, 0.6, base);
  skid(site, bezier([-24, -30], [-6, -14], [8, -30], [12, -24]), 44, 0.45, base);
  skid(site, bezier([22, -16], [40, -2], [70, -6], [80, -26]), 70, 0.4, base);
  skid(site, bezier([-50, -2], [-30, 8], [-6, 2], [6, -12]), 56, 0.35, base);
  // The painted circle (dashed, sun-faded pink) and three cyan chevrons from the gate.
  const pink = new Color('#E86FA0');
  const dashes = 22;
  for (let i = 0; i < dashes; i++) {
    const a0 = (i / dashes) * Math.PI * 2, a1 = a0 + (Math.PI * 2 / dashes) * 0.62;
    mark(site, (t) => [-30 + Math.cos(a0 + (a1 - a0) * t) * 10.5, -36 + Math.sin(a0 + (a1 - a0) * t) * 10.5], 1.9, 0.5, 0.85, base, pink);
  }
  const cyan = new Color('#4FC9E0');
  for (const x of [-80, -71, -62]) {
    for (const s of [-1, 1]) mark(site, (t) => [x - 1.6 + 2.4 * t, -42 + s * 2.2 * (1 - t)], 3.3, 0.55, 0.8, base, cyan);
  }
}

function theLot(site: Site): void {
  const { b, rng } = site;
  const asphalt = '#68626D';
  // The car park: cracked, sun-bleached, wide open in the middle.
  ground(site, -100.3, 103.5, -50.2, 12.4, 0.015, asphalt, WinStyle.CRACKED, 1, 1001);
  stalls(site, -92, 92, 12.2, -1, 1002, 0.034, asphalt);
  stalls(site, -95, 95, -49.6, 1, 1002, 0.034, asphalt);
  for (const zb of [-30, -12]) {
    stalls(site, -78, 78, zb, 1, 1003, 0.034, asphalt);
    stalls(site, -78, 78, zb, -1, 1003, 0.034, asphalt);
  }
  driftMarks(site, asphalt);
  // The walk along the shell, with its curb.
  b.surface('#BDB4A6', 0.88, 0, 0, SurfFlag.WET).windows(1.8, 1.8, WinStyle.CONCRETE, 7);
  slab(b, rect(-96, 96, 12.4, 18), 0, 0.15);
  b.noWindows();
  solid(site, 0, 0, 15.2, 192, 0.15, 5.6);
  // The shell: a long two-storey box, a central pavilion and two anchors, everything shut.
  const wall = '#E6D8C8';
  const shell = rect(-56, 56, 18, 44);
  b.surface(wall, 0.92, 0, 0, SurfFlag.WET);
  facade(b, outward(shell), [{ y0: 0, y1: 9.5 }]);
  parapetRoof(b, shell, 9.5, 0.9, '#A9A49C', wall);
  mass(site, 0, 0, 31, 112, 10.4, 26);
  for (const sx of [-1, 1]) {
    const anchor = rect(sx < 0 ? -88 : 56, sx < 0 ? -56 : 88, 16, 44);
    b.surface('#DCCBB8', 0.92, 0, 0, SurfFlag.WET);
    facade(b, outward(anchor), [{ y0: 0, y1: 11 }]);
    parapetRoof(b, anchor, 11, 0.8, '#A9A49C', '#DCCBB8');
    mass(site, sx * 72, 0, 30, 32, 11.8, 28);
  }
  // Faded 80s bands along the front.
  for (const [y, col] of [[6.1, '#A9CBC6'], [6.7, '#E8BDB8']] as const) {
    b.surface(col, 0.95, 0, 0, SurfFlag.WET);
    b.box(0, y, 17.96, 112, 0.36, 0.08);
  }
  // The pavilion: a tall arch, three roll-down grilles and the sign that lost its letters.
  b.surface('#E2D2C0', 0.92, 0, 0, SurfFlag.WET);
  b.boxOn(0, 0, 16, 28, 13, 4);
  mass(site, 0, 0, 16, 28, 13, 4);
  const arch: Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    arch.push(new Vector3(-Math.cos(a) * 10, 4 + Math.sin(a) * 6.2, 13.9));
  }
  b.surface('#9FC7C2', 0.9, 0, 0, SurfFlag.WET);
  b.tube(arch, 0.35, 8);
  for (const x of [-6, 0, 6]) {
    b.surface('#B9B6B0', 0.55, 0.5, 0, SurfFlag.WET).windows(1, 0.11, WinStyle.CORRUGATED, 2);
    b.boxOn(x, 0, 13.95, 3.8, 3.4, 0.1);
    b.noWindows();
  }
  sign(site, { text: 'SUNC AST GALLER A', kind: 'painted', font: 'deco', color: '#D98E9A', accent: '#E2D2C0', x: 0, y: 11.2, z: 13.9, width: 20, height: 1.9 });
  // Ghosts of the anchors' names, a lease banner, plywood and graffiti.
  sign(site, { text: 'BURDETTA’S', kind: 'painted', font: 'serif', color: '#CDBBA6', accent: '#DCCBB8', x: -72, y: 8.4, z: 15.94, width: 16, height: 2.2 });
  sign(site, { text: 'FOR LEASE · ALL OF IT', kind: 'painted', font: 'block', color: '#C0392B', accent: '#FFFFFF', x: 72, y: 8.0, z: 15.94, width: 18, height: 1.6 });
  sign(site, { text: 'GATOR WUZ HERE', kind: 'painted', font: 'brush', color: '#36C6FF', accent: wall, x: 30, y: 1.7, z: 17.94, width: 6, height: 1.0 });
  sign(site, { text: 'RIP SUNCOAST 1984–2011', kind: 'painted', font: 'brush', color: '#FF5FA2', accent: wall, x: -36, y: 1.9, z: 17.94, width: 7.5, height: 0.9 });
  b.surface('#C9A877', 0.95, 0, 0, SurfFlag.WET).windows(1.2, 2.4, WinStyle.DECK, 4);
  for (const x of [-48, -40, -24, 24, 40, 48]) b.boxOn(x, 0.6, 17.96, 5.2, 2.8, 0.06);
  b.noWindows();
  // Dead planters on the walk.
  for (const x of [-50, -20, 20, 50]) {
    b.surface('#C9C1B4', 0.9, 0, 0, SurfFlag.WET);
    solidBox(site, x, 0.15, 15.2, 3.2, 0.6, 1.4);
    plant(site, 'shrub', x - 0.8, 15.2, 0.45, 0.4, 0.45, rng.range(0, 6.28), 0.75);
  }
  // Light poles round the edge only: the middle is for drifting.
  for (const z of [-42, -22, -2]) {
    lotLight(site, -97, z, { flicker: rng.chance(0.4), dead: rng.chance(0.25), yawLocal: HALF_PI });
    lotLight(site, 100, z, { flicker: rng.chance(0.4), dead: rng.chance(0.25), yawLocal: HALF_PI });
  }
  for (const x of [-70, -35, 35, 70]) lotLight(site, x, 10, { flicker: rng.chance(0.4), dead: rng.chance(0.2) });
  lotLight(site, 0, -47.5, { flicker: true });
  // Weeds in the cracks, sea grape taking the edges.
  for (let i = 0; i < 70; i++) {
    const edge = rng.next();
    const x = edge < 0.5 ? rng.range(-98, 101) : rng.sign() * rng.range(60, 99);
    const z = edge < 0.5 ? rng.sign() > 0 ? rng.range(5, 11.5) : rng.range(-49.5, -40) : rng.range(-49, 11);
    plant(site, rng.chance(0.85) ? 'shrub' : 'seagrape', x, z, rng.range(0.25, 0.55));
  }
  for (const [x, z] of [[-99, -49], [102, -49], [-99, 8], [102, 6]] as const) plant(site, 'seagrape', x, z, rng.range(1.0, 1.3));
  // Carts left where they rolled; a corral with two more.
  for (const [x, z, a] of [[-84, -36, 0.7], [74, 4, 2.4], [88, -40, 1.2]] as const) cart(site, x, z, a);
  barFence(site, -86, -4, -86, 3, 1.0, '#9AA0A8', 1.2);
  barFence(site, -84, -4, -84, 3, 1.0, '#9AA0A8', 1.2);
  cart(site, -85, -1, 0);
  cart(site, -85, 1.2, 0);
  // The old pylon at the trail, and the security booth nobody staffs.
  pylon(site, 62, -46.5, { h: 8.6, w: 6.2, name: 'SUNCOAST GALLERIA', font: 'deco', accent: '#9FC7C2', panels: ['FOR LEASE', 'SPACE AVAILABLE'], dark: true });
  b.surface('#D9CDBC', 0.9, 0, 0, SurfFlag.WET).windows(1.0, 1.2, WinStyle.PUNCHED, 3);
  solidBox(site, -90, 0, -44, 2.2, 2.6, 2.2);
  b.noWindows();
  b.surface('#A9A49C', 0.9, 0, 0, SurfFlag.WET);
  slab(b, rect(-91.5, -88.5, -45.5, -42.5), 2.6, 2.8, true);
  sign(site, { text: 'SECURITY', kind: 'painted', font: 'block', color: '#8A8F98', accent: '#D9CDBC', x: -90, y: 2.2, z: -45.14, width: 1.8, height: 0.32 });
  // By the gate, facing the trail: the management's last order, obeyed by nobody.
  b.surface('#9AA0A8', 0.5, 0.6, 0, SurfFlag.WET);
  for (const x of [-83.4, -80.6]) {
    b.cylinder(x, 0, -47.6, 0.06, 0.06, 3.3, 6, true);
    solid(site, x, 0, -47.6, 0.14, 3.3, 0.14);
  }
  b.surface('#F2EEE6', 0.7, 0, 0, SurfFlag.WET);
  b.boxOn(-82, 1.9, -47.52, 3.4, 1.5, 0.06);
  solid(site, -82, 1.9, -47.55, 3.4, 1.5, 0.12);
  sign(site, { text: 'NO DRIFTING', kind: 'painted', font: 'block', color: '#C8312B', accent: '#F2EEE6', x: -82, y: 2.95, z: -47.58, width: 3.1, height: 0.62 });
  sign(site, { text: 'BY ORDER OF SUNCOAST GALLERIA MGMT', kind: 'painted', font: 'block', color: '#3A3D44', accent: '#F2EEE6', x: -82, y: 2.25, z: -47.58, width: 3.0, height: 0.3 });
}

// ── Palmetto Park ──────────────────────────────────────────────────────────

function palmettoPark(site: Site): void {
  const { b, rng } = site;
  const PX = -22, PZ = 4, RX = 18, RZ = 12;
  // Paths: four spokes to the street and a loop round the pond, lawn back over the loop's middle.
  const path = '#D3CABC';
  ground(site, -9.2, -6.8, -51.5, -10, 0.03, path, WinStyle.CONCRETE, 1.2, 2);
  ground(site, 2, 62.3, 2.8, 5.2, 0.03, path, WinStyle.CONCRETE, 1.2, 2);
  ground(site, PX - 1.2, PX + 1.2, 21, 51.5, 0.03, path, WinStyle.CONCRETE, 1.2, 2);
  ground(site, -66.5, -45, 2.8, 5.2, 0.03, path, WinStyle.CONCRETE, 1.2, 2);
  b.surface(path, 0.88, 0, 0, SurfFlag.WET).windows(1.2, 1.2, WinStyle.CONCRETE, 2);
  b.cap(outward(ellipse(PX, PZ, RX + 6.4, RZ + 6.4, 40)), 0.03, 1);
  // The inner lawn in world-aligned coordinates so its mowing stripes meet the block's.
  nested(site, -site.x, -site.z, 0, (w) => {
    w.b.surface('#7FA651', 0.95, 0, 0, SurfFlag.WET).windows(1.8, 1.8, WinStyle.LAWN, 3);
    w.b.cap(outward(ellipse(PX + site.x, PZ + site.z, RX + 4, RZ + 4, 40)), 0.07, 1);
    w.b.noWindows();
  });
  pond(site, PX, PZ, RX, RZ);
  // Fountain in the middle; a little dock.
  b.surface('#D6CBB8', 0.8, 0, 0, SurfFlag.WET);
  b.cylinder(PX, 0.3, PZ, 1.6, 1.4, 0.45, 16, true);
  b.surface('#EAF6FF', 0.2, 0, 0.45, 0);
  b.cylinder(PX, 0.75, PZ, 0.12, 0.04, 3.2, 8, true);
  b.cylinder(PX, 0.75, PZ, 1.25, 0.18, 1.6, 14, false);
  b.surface('#A9845E', 0.85, 0, 0, SurfFlag.WET).windows(0.25, 2.4, WinStyle.DECK, 3);
  slab(b, rect(-8.5, -3.2, 2.9, 5.1), 0.34, 0.46);
  b.noWindows();
  solid(site, -5.85, 0, 4, 5.3, 0.46, 2.2);
  // Benches round the loop looking at the water, lamps along the paths.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const x = PX + Math.cos(a) * (RX + 7.6), z = PZ - Math.sin(a) * (RZ + 7.6);
    if (Math.abs(z - 4) < 3 || Math.abs(x - PX) < 3) continue;
    benchFacing(site, x, z, PX, PZ);
  }
  for (const [x, z] of [[-5.6, -40], [-5.6, -24], [16, 6.6], [36, 6.6], [52, 6.6], [PX + 2.4, 32], [PX + 2.4, 44], [-56, 6.6], [-2, -9], [-40, 16]] as const) parkLamp(site, x, z);
  // Pickleball: a court inside a low fence.
  const kx = 34, kz = 26;
  ground(site, kx - 10, kx + 10, kz - 5.5, kz + 5.5, 0.03, '#3F7F6A', WinStyle.PLAIN, 1, 5, 0.7);
  ground(site, kx - 6.7, kx + 6.7, kz - 3.05, kz + 3.05, 0.045, '#2E6FA8', WinStyle.PLAIN, 1, 6, 0.65);
  b.surface('#F4F4F2', 0.6, 0, 0, 0);
  for (const x of [kx - 6.7, kx + 6.7, kx - 2.13, kx + 2.13]) b.boxOn(x, 0.046, kz, 0.05, 0.004, 6.1);
  for (const z of [kz - 3.05, kz + 3.05]) b.boxOn(kx, 0.046, z, 13.4, 0.004, 0.05);
  b.boxOn(kx - 4.415, 0.046, kz, 4.57, 0.004, 0.05);
  b.boxOn(kx + 4.415, 0.046, kz, 4.57, 0.004, 0.05);
  b.surface('#2B2B30', 0.7, 0.2, 0, SurfFlag.WET).windows(0.05, 0.05, WinStyle.STRIPES, 1);
  b.boxOn(kx, 0.05, kz, 0.03, 0.86, 6.6);
  b.noWindows();
  b.surface('#2B2F3A', 0.5, 0.6, 0, SurfFlag.WET);
  for (const z of [kz - 3.4, kz + 3.4]) solidBox(site, kx, 0, z, 0.08, 0.95, 0.08);
  const fc = '#2B4A3A';
  barFence(site, kx - 10, kz - 5.5, kx + 10, kz - 5.5, 1.2, fc);
  barFence(site, kx + 10, kz - 5.5, kx + 10, kz + 5.5, 1.2, fc);
  barFence(site, kx + 10, kz + 5.5, kx - 10, kz + 5.5, 1.2, fc);
  barFence(site, kx - 10, kz + 5.5, kx - 10, kz + 1.2, 1.2, fc);
  barFence(site, kx - 10, kz - 1.2, kx - 10, kz - 5.5, 1.2, fc);
  sign(site, { text: 'PICKLE ME THIS · COURT 1', kind: 'painted', font: 'block', color: '#F4F4F2', accent: '#2E6FA8', x: kx, y: 1.5, z: kz - 5.6, width: 4.2, height: 0.4 });
  b.surface(fc, 0.6, 0.4, 0, SurfFlag.WET);
  for (const x of [kx - 2.2, kx + 2.2]) b.boxOn(x, 0, kz - 5.56, 0.06, 1.7, 0.06);
  bench(site, kx - 12.2, kz, -HALF_PI);
  // Dog run: dirt, a fence with a double gate, agility kit, a hydrant.
  const dx0 = 18, dx1 = 54, dz0 = -46, dz1 = -26;
  ground(site, dx0, dx1, dz0, dz1, 0.03, '#B49E7E', WinStyle.GRAVEL, 1, 9);
  const dc = '#3A3E46';
  barFence(site, dx0, dz0, dx1, dz0, 1.3, dc);
  barFence(site, dx1, dz0, dx1, dz1, 1.3, dc);
  barFence(site, dx1, dz1, dx0, dz1, 1.3, dc);
  barFence(site, dx0, dz1, dx0, -34.6, 1.3, dc);
  barFence(site, dx0, -37.4, dx0, dz0, 1.3, dc);
  sign(site, { text: 'PAWS & REFLECT · DOG RUN', kind: 'painted', font: 'retro', color: '#F2C230', accent: dc, x: dx0 - 0.06, y: 1.75, z: -36, width: 4.6, height: 0.5, yawLocal: HALF_PI });
  b.surface('#F2C230', 0.6, 0, 0, SurfFlag.WET);
  b.pushTRS(30, 0, -36, 0.3);
  b.quad([1.2, 0, -1.1], [-1.2, 0, -1.1], [-1.2, 1.2, 0], [1.2, 1.2, 0]);
  b.quad([-1.2, 0, 1.1], [1.2, 0, 1.1], [1.2, 1.2, 0], [-1.2, 1.2, 0]);
  b.pop();
  solid(site, 30, 0, -36, 2.4, 1.2, 2.2);
  b.surface('#2E86C1', 0.6, 0, 0, SurfFlag.WET);
  for (let i = 0; i < 6; i++) b.cylinder(40 + i * 0.7, 0, -31, 0.03, 0.03, 1.0, 6, true);
  const hoop: Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    hoop.push(new Vector3(46 + Math.cos(a) * 0.45, 0.85 + Math.sin(a) * 0.45, -40));
  }
  b.surface('#FF6B5E', 0.5, 0, 0, SurfFlag.WET);
  b.tube(hoop, 0.04, 6);
  for (const x of [45.5, 46.5]) b.boxOn(x, 0, -40, 0.05, 0.85, 0.05);
  b.surface('#D93A2F', 0.5, 0.3, 0, SurfFlag.WET);
  b.cylinder(24, 0, -30, 0.16, 0.16, 0.6, 10, true);
  b.sphere(24, 0.62, -30, 0.17, 8, 5, 0.8);
  solid(site, 24, 0, -30, 0.36, 0.75, 0.36);
  bench(site, 50, -28, Math.PI);
  plant(site, 'oak', 36, -44, 1.0);
  // Picnic pavilion.
  const vx = -46, vz = -32;
  ground(site, vx - 6.5, vx + 6.5, vz - 4.5, vz + 4.5, 0.03, '#CFC8BC', WinStyle.CONCRETE, 2, 3);
  b.surface('#F4F0E8', 0.8, 0, 0, SurfFlag.WET);
  for (const x of [vx - 5.5, vx, vx + 5.5]) for (const z of [vz - 3.5, vz + 3.5]) solidBox(site, x, 0, z, 0.25, 3.0, 0.25);
  hipRoof2(b, vx, vz, 6.2, 4.2, 3.0, 0.42, '#C9673F', '#F4F0E8', WinStyle.BARREL_TILE, [0.32, 0.5]);
  for (const x of [vx - 3.2, vx, vx + 3.2]) {
    b.surface('#8A6A4E', 0.85, 0, 0, SurfFlag.WET);
    b.boxOn(x, 0.72, vz, 1.0, 0.06, 1.9);
    b.boxOn(x - 0.75, 0.42, vz, 0.32, 0.05, 1.9);
    b.boxOn(x + 0.75, 0.42, vz, 0.32, 0.05, 1.9);
    b.surface('#3A3E46', 0.5, 0.6, 0, SurfFlag.WET);
    b.boxOn(x, 0, vz - 0.7, 0.08, 0.72, 0.08);
    b.boxOn(x, 0, vz + 0.7, 0.08, 0.72, 0.08);
    solid(site, x, 0, vz, 1.9, 0.78, 1.9);
  }
  // Playground: mulch, a slide and swings.
  const gx = -48, gz = 32;
  ground(site, gx - 7, gx + 7, gz - 6, gz + 6, 0.03, '#8E6A4A', WinStyle.GRAVEL, 1, 11);
  b.surface('#F2665A', 0.6, 0, 0, SurfFlag.WET);
  solidBox(site, gx - 3, 0, gz, 1.4, 1.8, 1.4);
  b.surface('#FFD166', 0.4, 0.3, 0, SurfFlag.WET);
  b.quad([gx - 2.3, 1.8, gz - 0.4], [gx - 2.3, 1.8, gz + 0.4], [gx + 1.2, 0.2, gz + 0.4], [gx + 1.2, 0.2, gz - 0.4]);
  b.quad([gx + 1.2, 0.2, gz - 0.4], [gx + 1.2, 0.2, gz + 0.4], [gx - 2.3, 1.8, gz + 0.4], [gx - 2.3, 1.8, gz - 0.4]);
  b.surface('#21B7AA', 0.5, 0.4, 0, SurfFlag.WET);
  for (const z of [gz - 3.6, gz + 3.6]) {
    b.tube([new Vector3(gx + 3, 0, z - 0.9), new Vector3(gx + 3, 2.4, z)], 0.06, 6);
    b.tube([new Vector3(gx + 3, 0, z + 0.9), new Vector3(gx + 3, 2.4, z)], 0.06, 6);
    solid(site, gx + 3, 0, z, 0.2, 2.4, 1.8);
  }
  b.tube([new Vector3(gx + 3, 2.4, gz - 3.6), new Vector3(gx + 3, 2.4, gz + 3.6)], 0.06, 6);
  b.surface('#2B2B30', 0.6, 0, 0, SurfFlag.WET);
  for (const z of [gz - 1.4, gz + 1.4]) b.boxOn(gx + 3, 0.5, z, 0.4, 0.05, 0.6);
  // Monument at the north gate.
  b.surface('#E9C9A8', 0.9, 0, 0, SurfFlag.WET);
  solidBox(site, -15, 0, -48.6, 7, 1.3, 0.7);
  b.surface('#F4E7D2', 0.8, 0, 0, SurfFlag.WET);
  b.boxOn(-15, 1.3, -48.6, 7.3, 0.12, 0.9);
  sign(site, { text: 'PALMETTO PARK', kind: 'painted', font: 'deco', color: '#2F5D3A', accent: '#E9C9A8', x: -15, y: 0.72, z: -48.97, width: 6.2, height: 0.75 });
  for (let x = -18; x <= -12; x += 1.5) plant(site, rng.chance(0.5) ? 'croton' : 'bougainvillea', x, -50.2, 0.8);
  // Hedges round the edge with gaps at the paths, and trees across the lawns.
  const hedges: Array<[number, number, number, number]> = [
    [-66, -12, -50.6, 0], [-4, 62, -50.6, 0], [-66, PX - 3, 50.6, 0], [PX + 3, 62, 50.6, 0],
    [-65.6, -50.5, -2, HALF_PI], [-65.6, 9, 50, HALF_PI], [61.4, -50.5, -0.5, HALF_PI], [61.4, 8.5, 50, HALF_PI],
  ];
  for (const [a, c, d, yaw] of hedges) {
    if (yaw === 0) plant(site, 'hedge', (a + c) / 2, d, c - a, 1.0, 0.9, 0);
    else plant(site, 'hedge', a, (c + d) / 2, d - c, 1.0, 0.9, yaw);
  }
  const blocked = (x: number, z: number): boolean => {
    if (((x - PX) / (RX + 9)) ** 2 + ((z - PZ) / (RZ + 9)) ** 2 < 1) return true;
    if (Math.abs(x + 8) < 3.5 && z < -8) return true;
    if (Math.abs(z - 4) < 3.5 && (x > 0 || x < -44)) return true;
    if (Math.abs(x - PX) < 3.5 && z > 20) return true;
    const rects: Array<[number, number, number, number]> = [[kx - 12, kx + 12, kz - 7.5, kz + 7.5], [dx0 - 2, dx1 + 2, dz0 - 2, dz1 + 2], [vx - 8.5, vx + 8.5, vz - 6.5, vz + 6.5], [gx - 9, gx + 9, gz - 8, gz + 8], [-20, -10, -51.5, -45]];
    return rects.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  };
  let trees = 0;
  for (let tries = 0; tries < 400 && trees < 34; tries++) {
    const x = rng.range(-62, 58), z = rng.range(-47, 47);
    if (blocked(x, z)) continue;
    const kind = rng.weighted([['oak', 4.5], ['poinciana', 3.5], ['seagrape', 2]] as const, ([, w]) => w)![0];
    plant(site, kind, x, z, rng.range(0.9, 1.25));
    trees++;
  }
  for (let i = 0; i < 26; i++) {
    const a = rng.range(0, Math.PI * 2);
    const x = PX + Math.cos(a) * (RX + 1.6), z = PZ - Math.sin(a) * (RZ + 1.6);
    if (Math.abs(z - 4) < 3 && x > PX) continue;
    plant(site, rng.pick(['shrub', 'croton', 'bougainvillea'] as const), x, z, rng.range(0.7, 1.0), undefined, undefined, undefined, 0.07);
  }
}

// ── Gator Golf ─────────────────────────────────────────────────────────────

const FELT = '#3FAE49';
const FLAGS = ['#F2665A', '#FFD166', '#FF9F43', '#36C6FF', '#FF5FA2'];

/** One mini-golf hole inside a cell: fairway pieces with rails, a tee, a cup, a flag, a hazard. */
function hole(site: Site, n: number, cx: number, cz: number): void {
  const { b, rng } = site;
  const w = 2.4;
  // Fairway as a polyline of 2–3 points inside a 12 × 14 cell.
  const shapes: Array<Array<[number, number]>> = [
    [[-4.5, -5.5], [-4.5, 5.5]],
    [[-4.5, -5.5], [-4.5, 3.5], [4.5, 3.5]],
    [[4.5, -5.5], [4.5, 0], [-4.5, 0], [-4.5, 5.5]],
    [[-4.5, 5.5], [4.5, 5.5], [4.5, -5.5]],
    [[-4.5, -5.5], [4.5, -5.5], [4.5, 5.5], [-1, 5.5]],
  ];
  const pts = shapes[rng.int(0, shapes.length - 1)]!.map(([x, z]) => [cx + x, cz + z] as [number, number]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!;
    const x0 = Math.min(ax, bx) - w / 2, x1 = Math.max(ax, bx) + w / 2;
    const z0 = Math.min(az, bz) - w / 2, z1 = Math.max(az, bz) + w / 2;
    b.surface(FELT, 0.95, 0, 0, SurfFlag.WET).windows(0.5, 0.5, WinStyle.LAWN, n);
    b.cap(outward(rect(x0, x1, z0, z1)), 0.09 + i * 0.002, 1);
    b.noWindows();
    b.surface(i % 2 ? '#F4F0E8' : '#C9673F', 0.8, 0, 0, SurfFlag.WET);
    if (ax === bx) {
      b.boxOn(x0, 0, (z0 + z1) / 2, 0.16, 0.16, z1 - z0);
      b.boxOn(x1, 0, (z0 + z1) / 2, 0.16, 0.16, z1 - z0);
    } else {
      b.boxOn((x0 + x1) / 2, 0, z0, x1 - x0, 0.16, 0.16);
      b.boxOn((x0 + x1) / 2, 0, z1, x1 - x0, 0.16, 0.16);
    }
  }
  const [tx, tz] = pts[0]!, [ex, ez] = pts[pts.length - 1]!;
  b.surface('#2E7D32', 0.95, 0, 0, SurfFlag.WET);
  b.cap(outward(rect(tx - 0.8, tx + 0.8, tz - 0.6, tz + 0.6)), 0.1, 1);
  b.surface('#151515', 0.9, 0, 0, 0);
  b.disc(ex, 0.101, ez, 0.12, 10, 1);
  b.surface('#F4F4F2', 0.5, 0.3, 0, SurfFlag.WET);
  b.cylinder(ex, 0.1, ez, 0.02, 0.02, 1.5, 5, true);
  b.surface(FLAGS[n % FLAGS.length]!, 0.7, 0, 0.1, SurfFlag.WET);
  b.quad([ex, 1.2, ez], [ex + 0.55, 1.4, ez], [ex + 0.55, 1.4, ez], [ex, 1.6, ez]);
  b.quad([ex, 1.6, ez], [ex + 0.55, 1.4, ez], [ex + 0.55, 1.4, ez], [ex, 1.2, ez]);
  sign(site, { text: `HOLE ${n}`, kind: 'painted', font: 'retro', color: '#FFFFFF', accent: '#2E7D32', x: tx, y: 0.55, z: tz - 1.0, width: 0.9, height: 0.3 });
  b.surface('#F4F4F2', 0.5, 0.3, 0, SurfFlag.WET);
  b.boxOn(tx, 0, tz - 1.0, 0.05, 0.4, 0.05);
  // A hazard part-way along the longest piece, off to one side.
  const [hx, hz] = pts[1]!;
  const mx = (tx + hx) / 2 + (tx === hx ? rng.sign() * 0.55 : 0), mz = (tz + hz) / 2 + (tz === hz ? rng.sign() * 0.55 : 0);
  switch (n % 6) {
    case 0:
      b.surface('#8E9298', 0.9, 0, 0, SurfFlag.WET);
      b.sphere(mx, 0.3, mz, 0.6, 10, 6, 0.8);
      solid(site, mx, 0, mz, 1.0, 0.8, 1.0);
      break;
    case 1:
      b.surface('#F4F4F2', 0.5, 0, 0, SurfFlag.WET);
      b.cylinder(mx, 0.09, mz, 0.5, 0.36, 2.4, 10, true);
      b.surface('#E53935', 0.5, 0, 0, SurfFlag.WET);
      b.cylinder(mx, 0.9, mz, 0.46, 0.43, 0.6, 10, false);
      b.surface('#FFF4C2', 0.2, 0, 3, SurfFlag.NIGHT);
      b.cylinder(mx, 2.5, mz, 0.3, 0.3, 0.35, 8, true);
      solid(site, mx, 0, mz, 0.9, 2.8, 0.9);
      break;
    case 2:
      b.surface('#7A5A3E', 0.8, 0, 0, SurfFlag.WET);
      b.cylinder(mx, 0.09, mz, 0.38, 0.38, 0.9, 10, true);
      solid(site, mx, 0, mz, 0.76, 1.0, 0.76);
      break;
    case 3:
      b.surface('#F4F0E8', 0.6, 0, 0, SurfFlag.WET);
      b.sphere(mx, 0.55, mz, 0.42, 10, 7, 1.35);
      solid(site, mx, 0, mz, 0.8, 1.1, 0.8);
      break;
    case 4:
      b.surface('#A9845E', 0.85, 0, 0, SurfFlag.WET);
      b.boxOn(mx, 0.09, mz, 0.8, 1.6, 0.8);
      b.surface('#2B2B30', 0.5, 0, 0, SurfFlag.WET);
      for (const s of [-0.18, 0.18]) b.box(mx + s, 1.25, mz - 0.41, 0.14, 0.18, 0.02, 32);
      solid(site, mx, 0, mz, 0.8, 1.7, 0.8);
      break;
    default:
      b.surface('#C9673F', 0.85, 0, 0, SurfFlag.WET);
      b.boxOn(mx, 0.09, mz, 1.6, 0.5, 0.5);
      solid(site, mx, 0, mz, 1.6, 0.6, 0.5);
  }
}

/** The enormous fiberglass gator lounging in its lagoon, head up, putter in claw (drawn at scale k). */
function gator(site: Site, k: number): void {
  const { b } = site;
  const green = '#3E9B4F';
  const spine = [
    [30, 0.6, 40], [26, 1.1, 38.2], [21, 1.7, 36], [15, 2.3, 34.2], [9, 2.7, 33], [3, 2.9, 32],
    [-2, 3.2, 31], [-6.5, 4.2, 29.5], [-9.5, 6.2, 27.5], [-11, 8.3, 25.6],
  ].map(([x, y, z]) => new Vector3(x, y, z));
  const radius = (t: number): number => curve([[0, 0.3], [0.3, 2.2], [0.52, 3.2], [0.75, 3.0], [0.9, 2.5], [1, 2.25]], t);
  b.surface(green, 0.38, 0.05, 0.06, SurfFlag.WET);
  b.tube(spine, radius, 16);
  // Scutes: two rows of ridges down the back.
  b.surface('#2F7D3E', 0.45, 0.05, 0.06, SurfFlag.WET);
  const segs = spine.length - 1;
  for (let i = 4; i < 44; i++) {
    const t = i / 48;
    const f = t * segs, k = Math.min(segs - 1, Math.floor(f)), u = f - k;
    const p = spine[k]!.clone().lerp(spine[k + 1]!, u);
    const r = radius(t);
    for (const s of [-1, 1]) b.cylinder(p.x, p.y + r * 0.88, p.z + s * r * 0.32, 0.32, 0, 0.7, 4, false);
  }
  // Head: open jaws pointing north-west and up, a pink mouth, teeth, eyes that pop.
  const neck = spine[spine.length - 1]!;
  const dir = new Vector3(-0.42, 0.22, -1).normalize();
  const side = new Vector3(-dir.z, 0, dir.x).normalize();
  const upper0 = neck.clone().add(new Vector3(0, 0.7, 0)), upper1 = neck.clone().addScaledVector(dir, 7.4).add(new Vector3(0, 1.8, 0));
  const lower0 = neck.clone().add(new Vector3(0, -0.6, 0)), lower1 = neck.clone().addScaledVector(dir, 6.6).add(new Vector3(0, -2.2, 0));
  b.surface(green, 0.38, 0.05, 0.06, SurfFlag.WET);
  b.tube([upper0, upper0.clone().lerp(upper1, 0.5), upper1], (t) => 2.0 - t * 1.25, 14);
  b.sphere(upper1.x, upper1.y, upper1.z, 0.78, 12, 8, 0.8);
  b.tube([lower0, lower0.clone().lerp(lower1, 0.5), lower1], (t) => 1.5 - t * 0.95, 12);
  b.sphere(lower1.x, lower1.y, lower1.z, 0.56, 10, 6, 0.8);
  b.surface('#E8738A', 0.6, 0, 0.12, 0);
  const tongue = neck.clone().addScaledVector(dir, 3.2).add(new Vector3(0, -0.3, 0));
  b.sphere(tongue.x, tongue.y, tongue.z, 1.3, 12, 6, 0.42);
  b.surface('#FFFDF5', 0.4, 0, 0.1, SurfFlag.WET);
  for (let k = 1; k <= 7; k++) {
    const u = k / 8;
    const up = upper0.clone().lerp(upper1, u), lo = lower0.clone().lerp(lower1, u);
    const ru = 2.0 - u * 1.25, rl = 1.5 - u * 0.95;
    for (const s of [-1, 1]) {
      const a = up.clone().addScaledVector(side, s * ru * 0.72).add(new Vector3(0, -ru * 0.62, 0));
      b.cylinder(a.x, a.y - 0.55, a.z, 0, 0.17, 0.55, 5, false);
      const c = lo.clone().addScaledVector(side, s * rl * 0.7).add(new Vector3(0, rl * 0.6, 0));
      b.cylinder(c.x, c.y, c.z, 0.15, 0, 0.45, 5, false);
    }
  }
  for (const s of [-1, 1]) {
    const e = upper0.clone().addScaledVector(dir, 1.1).addScaledVector(side, s * 1.05).add(new Vector3(0, 1.7, 0));
    b.surface(green, 0.38, 0.05, 0.06, SurfFlag.WET);
    b.sphere(e.x, e.y - 0.2, e.z, 0.95, 12, 8, 0.9);
    b.surface('#FFFDF5', 0.3, 0, 0.12, 0);
    b.sphere(e.x + dir.x * 0.35, e.y + 0.05, e.z + dir.z * 0.35, 0.72, 12, 8, 1);
    b.surface('#151515', 0.2, 0, 0, 0);
    b.sphere(e.x + dir.x * 0.85, e.y + 0.1, e.z + dir.z * 0.85, 0.34, 10, 6, 1);
    const nn = upper1.clone().addScaledVector(side, s * 0.35).add(new Vector3(0, 0.55, 0));
    b.sphere(nn.x, nn.y, nn.z, 0.14, 6, 4, 1);
  }
  // Legs: three stand in the water; the right front leg holds up a putter.
  b.surface(green, 0.38, 0.05, 0.06, SurfFlag.WET);
  for (const [x, z] of [[18, 31.2], [18, 38.8], [-2.5, 34.6]] as const) b.tube([new Vector3(x, 2.2, z), new Vector3(x - 0.8, 0.2, z + (z > 33 ? 1.5 : -1.5))], 0.85, 10);
  const shoulder = new Vector3(-3.5, 3.6, 27.4), claw = new Vector3(-6.2, 6.4, 24.6);
  b.tube([shoulder, new Vector3(-4.6, 5.4, 25.8), claw], (t) => 0.95 - t * 0.35, 10);
  b.sphere(claw.x, claw.y, claw.z, 0.62, 10, 6, 0.85);
  b.surface('#C9CDD3', 0.3, 0.8, 0, SurfFlag.WET);
  const toe = new Vector3(-8.6, 0.6, 21.2);
  b.tube([claw.clone().add(new Vector3(0.3, 1.4, 0.3)), toe], 0.09, 6);
  b.boxOn(toe.x - 0.25, 0.32, toe.z, 0.9, 0.28, 0.3);
  // Colliders round the body and the raised head.
  mass(site, 21, 0, 36, 14 * k, 3.4 * k, 5.6 * k);
  mass(site, 6, 0, 32.5, 16 * k, 5.6 * k, 6.6 * k);
  mass(site, -7, 0, 28.5, 7 * k, 9.4 * k, 6.4 * k);
  // Uplights at night.
  for (const [x, z] of [[-14, 18], [4, 24], [20, 28]] as const) glow(site, x, z, 9, '#C9FF9E', 0.55);
}

function gatorGolf(site: Site): void {
  const { b, rng } = site;
  // Entrance plaza, clubhouse and parking toward the street.
  ground(site, -57, -14, -51.5, -29, 0.02, '#E2D6C2', WinStyle.PAVERS, 0.6, 12);
  ground(site, -14, 62, -51.5, -31, 0.015, '#4A454F', WinStyle.PLAIN, 1, 12);
  stalls(site, -10, 58, -31.2, -1, 12);
  const cw = '#F2E1C8';
  const club = rect(-46, -28, -44, -34);
  b.surface(cw, 0.88, 0, 0, SurfFlag.WET);
  facade(b, outward(club), [{ y0: 0, y1: 3.2, win: [3, 2.6, WinStyle.STOREFRONT, 31] }, { y0: 3.2, y1: 3.6 }]);
  hipRoof2(b, -37, -39, 9.8, 5.8, 3.6, 0.5, '#B48A55', '#6E5038', WinStyle.SHINGLE, [0.6, 0.35]);
  mass(site, -37, 0, -39, 18, 3.6, 10);
  b.surface('#3E9B4F', 0.6, 0, 0, SurfFlag.WET);
  b.boxOn(-37, 3.75, -44.7, 10, 1.3, 0.25);
  sign(site, { text: 'Gator Golf', kind: 'neon', font: 'script', color: '#7CFF6B', accent: '#1E3A24', x: -37, y: 4.4, z: -44.86, width: 9, height: 1.1 });
  sign(site, { text: '18 HOLES · 1 GATOR · 0 MERCY', kind: 'painted', font: 'retro', color: '#FFFFFF', accent: '#3E9B4F', x: -37, y: 2.7, z: -44.08, width: 7.5, height: 0.42 });
  pylon(site, -54, -48, { h: 8.2, w: 6, name: 'GATOR GOLF', font: 'retro', accent: '#3E9B4F', panels: ['MINI GOLF · ARCADE', 'OPEN TIL MIDNIGHT'] });
  // A stucco wall and hedge between the parking and the course.
  b.surface('#F2E1C8', 0.9, 0, 0, SurfFlag.WET);
  b.boxOn(23, 0, -29.6, 74, 0.9, 0.35);
  solid(site, 23, 0, -29.6, 74, 0.9, 0.35);
  plant(site, 'hedge', 23, -28.8, 72, 1.0, 0.9, 0);
  // The lagoon and its gator, a waterfall rock pile to the west.
  pond(site, 8, 32, 31, 17.5, '#2A7B86');
  // Scaled about the lagoon's centre so it towers over the rooftops.
  const k = 1.35;
  b.pushTRS(8 * (1 - k), 0, 32 * (1 - k), 0, k);
  gator(site, k);
  b.pop();
  b.surface('#8E9298', 0.95, 0, 0, SurfFlag.WET);
  for (let i = 0; i < 9; i++) {
    const x = -40 + rng.range(-3, 3), z = 38 + rng.range(-3, 3);
    b.sphere(x, rng.range(0.4, 2.2), z, rng.range(1.1, 2.0), 10, 6, 0.8);
  }
  solid(site, -40, 0, 38, 7, 3.4, 7);
  b.surface('#EAF6FF', 0.2, 0, 0.5, 0);
  b.box(-37.2, 1.5, 35.6, 2.2, 2.9, 0.08);
  pond(site, -36, 32, 4.5, 3);
  // Eighteen holes in cells round the lagoon.
  const cells: Array<[number, number]> = [];
  for (const cz of [-20, -5]) for (const cx of [-48, -34, -20, -6, 8, 22, 36, 50]) cells.push([cx, cz]);
  cells.push([-48, 11], [50, 11]);
  cells.forEach(([cx, cz], i) => hole(site, i + 1, cx, cz));
  // String lights round the course on poles.
  const poles: Array<[number, number]> = [[-56, -27], [-14, -27], [28, -27], [61, -27], [61, 12], [61, 49], [-56, 49], [-56, 12]];
  b.surface('#6E5038', 0.85, 0, 0, SurfFlag.WET);
  for (const [x, z] of poles) solidBox(site, x, 0, z, 0.22, 5.2, 0.22);
  for (let i = 0; i < poles.length; i++) {
    const [ax, az] = poles[i]!, [cx, cz] = poles[(i + 1) % poles.length]!;
    const len = Math.hypot(cx - ax, cz - az);
    const n = Math.max(4, Math.round(len / 1.6));
    const wire: Vector3[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      wire.push(new Vector3(ax + (cx - ax) * t, 5.0 - Math.sin(t * Math.PI) * 1.1, az + (cz - az) * t));
    }
    b.surface('#2B2B30', 0.7, 0, 0, 0);
    b.tube(wire, 0.015, 3);
    for (let k = 1; k < n; k++) {
      const p = wire[k]!;
      b.surface(FLAGS[k % FLAGS.length]!, 0.3, 0, 5, SurfFlag.NIGHT);
      b.box(p.x, p.y - 0.12, p.z, 0.12, 0.16, 0.12);
    }
  }
  // Planting round the edges.
  for (let x = -54; x < 60; x += rng.range(9, 13)) plant(site, rng.pick(['seagrape', 'poinciana'] as const), x, 50.6, rng.range(0.9, 1.15));
  for (let z = -24; z < 46; z += rng.range(10, 14)) {
    plant(site, 'seagrape', -57.5, z, rng.range(0.9, 1.1));
    plant(site, rng.pick(['oak', 'poinciana'] as const), 62, z, rng.range(0.9, 1.1));
  }
  for (const [x, z] of [[-22, 14], [34, 12], [-8, 50], [24, 51]] as const) plant(site, rng.pick(['croton', 'bougainvillea'] as const) as ShrubKind, x, z, 1.0);
  for (const [x, z] of [[-30, -32], [-44, -31], [-18, -46]] as const) lotLight(site, x, z, { twin: true });
}

/** The Flats' open-air landmarks. */
export function buildFlatsParks(grid: ChunkGrid, out: SiteOutput): void {
  const F = FLATS_FRAMES;
  inSite(grid, out, F.theLot, 0x4c4f5421, theLot);
  inSite(grid, out, F.palmettoPark, 0x5041524b, palmettoPark);
  inSite(grid, out, F.gatorGolf, 0x4741544f, gatorGolf);
}

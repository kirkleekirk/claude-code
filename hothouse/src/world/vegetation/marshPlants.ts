import { Color, Vector3, type BufferGeometry } from 'three';
import { clamp } from '@/core/math';
import { Rng } from '@/core/rng';
import { MeshBuilder, SurfFlag } from '@/render/geo/MeshBuilder';
import { lump } from './Shrubs';

/** Plants of the Sawgrass: sawgrass tufts, cattails, bald cypress and red mangrove. */
export type MarshKind = 'sawgrass' | 'cattail' | 'cypress' | 'mangrove';
export const MARSH_KINDS: readonly MarshKind[] = ['sawgrass', 'cattail', 'cypress', 'mangrove'];
export const MARSH_VARIANTS = 3;
/** Levels of detail per kind: grass has a near and a far tuft; trees add a bare silhouette for the far field. */
export const MARSH_LODS: Readonly<Record<MarshKind, number>> = { sawgrass: 2, cattail: 2, cypress: 3, mangrove: 3 };

/** The golden angle (rad): successive tufts spiral without lining up. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const _a = new Color();
const _b = new Color();
const _c = new Color();

/** Points along a quadratic curve from `a` through control `c` to `b`. */
function arc(a: Vector3, c: Vector3, b: Vector3, n: number): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(new Vector3(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z));
  }
  return out;
}

/**
 * A tuft of tapered blades rising from the origin and arching outward, dark at the base and pale
 * at the tips. Normals lean up so a field of them lights like a meadow; tips carry the sway.
 */
function blades(
  b: MeshBuilder, rng: Rng, n: number, segs: number, height: readonly [number, number], reach: readonly [number, number],
  width: number, base: string, tip: string,
): void {
  _a.set(base);
  _b.set(tip);
  b.surface(base, 0.9, 0, 0, SurfFlag.WET);
  for (let i = 0; i < n; i++) {
    const ang = rng.range(0, Math.PI * 2);
    const ox = Math.cos(ang), oz = Math.sin(ang);
    const tx = -oz, tz = ox;
    const r0 = rng.range(0, 0.24);
    const h = rng.range(height[0], height[1]);
    const out = rng.range(reach[0], reach[1]);
    const w0 = width * rng.range(0.75, 1.25);
    const shade = rng.range(0.78, 1.12);
    const start = b.vertices;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const r = r0 + out * t * t;
      const y = h * t * (1.2 - 0.2 * t);
      const w = w0 * (1 - t * 0.92);
      const cx = ox * r, cz = oz * r;
      _c.copy(_a).lerp(_b, clamp(t * 1.15 - 0.05, 0, 1)).multiplyScalar(shade);
      b.sway = t * t;
      b.vertex(cx - tx * w, y, cz - tz * w, ox * 0.4, 0.92, oz * 0.4, 0, t);
      b.tintLast(_c.r, _c.g, _c.b);
      b.vertex(cx + tx * w, y, cz + tz * w, ox * 0.4, 0.92, oz * 0.4, 1, t);
      b.tintLast(_c.r, _c.g, _c.b);
    }
    for (let s = 0; s < segs; s++) {
      const i0 = start + s * 2;
      b.quadIdx(i0, i0 + 1, i0 + 3, i0 + 2);
    }
  }
}

/** Spanish moss: a narrow cross of tapering grey-green strands hanging from a branch. */
function moss(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, len: number): void {
  _a.set('#7E8672');
  _b.set('#B9BEA6');
  b.surface('#9AA08A', 1, 0, 0, SurfFlag.WET);
  for (let k = 0; k < 2; k++) {
    const ang = rng.range(0, Math.PI) + k * Math.PI / 2;
    const tx = Math.cos(ang), tz = Math.sin(ang);
    const start = b.vertices;
    for (let s = 0; s <= 2; s++) {
      const t = s / 2;
      const w = 0.32 * (1 - t * 0.85);
      _c.copy(_b).lerp(_a, t);
      b.sway = 0.35 + t * 0.65;
      b.vertex(x - tx * w, y - len * t, z - tz * w, 0, 0.3, 1, 0, t);
      b.tintLast(_c.r, _c.g, _c.b);
      b.vertex(x + tx * w, y - len * t, z + tz * w, 0, 0.3, 1, 1, t);
      b.tintLast(_c.r, _c.g, _c.b);
    }
    for (let s = 0; s < 2; s++) b.quadIdx(start + s * 2, start + s * 2 + 1, start + s * 2 + 3, start + s * 2 + 2);
  }
}

/** Geometry for one kind / variant / LOD, standing at the origin. */
export function marshGeometry(kind: MarshKind, variant: number, lod: number): BufferGeometry {
  const rng = new Rng(`marsh-${kind}-${variant}`);
  const b = new MeshBuilder({ sway: true });
  const hi = lod === 0;
  switch (kind) {
    case 'sawgrass': {
      // A wide, waist-high tuft: olive at the base, sun-bleached gold at the tips.
      // Far tufts get fewer, wider blades so the stand keeps its cover once blades go sub-pixel.
      blades(b, rng, hi ? 18 : 8, hi ? 3 : 2, [1.0, 1.9], [0.4, 1.2], hi ? 0.055 : 0.09, '#3F4A24', variant === 2 ? '#D2BC72' : '#C2B062');
      break;
    }
    case 'cattail': {
      blades(b, rng, hi ? 10 : 5, hi ? 3 : 2, [1.2, 1.9], [0.08, 0.35], 0.032, '#2E4A26', '#86A44E');
      const heads = hi ? rng.int(3, 5) : 2;
      for (let i = 0; i < heads; i++) {
        const ang = rng.range(0, Math.PI * 2), r = rng.range(0.02, 0.2);
        const x = Math.cos(ang) * r, z = Math.sin(ang) * r;
        const h = rng.range(1.55, 2.15), lean = rng.range(-0.12, 0.12);
        b.surface('#6E8A44', 0.9, 0, 0, SurfFlag.WET);
        b.tube([new Vector3(x, 0, z), new Vector3(x + lean * 0.4, h * 0.5, z), new Vector3(x + lean, h, z + lean * 0.3)], 0.012, 4, (t) => t * t * 0.9);
        b.surface('#5B3D26', 0.95, 0, 0, SurfFlag.WET);
        b.tube([new Vector3(x + lean, h - 0.26, z + lean * 0.3), new Vector3(x + lean * 1.04, h, z + lean * 0.31)], 0.036, hi ? 6 : 4, () => 0.85);
      }
      break;
    }
    case 'cypress': {
      // Bald cypress: a buttressed base and knees in the water, a tall straight trunk, a feathery
      // layered crown and Spanish moss hanging from the lower limbs.
      const h = rng.range(13, 18);
      const lean = rng.range(-0.5, 0.5), leanZ = rng.range(-0.5, 0.5);
      b.surface('#7C6C5E', 0.95, 0, 0, SurfFlag.WET);
      b.sway = 0;
      if (lod === 2) {
        // Far silhouette: a bare pole and four tufts on the same spiral.
        b.cylinder(0, -0.4, 0, 0.45, 0.2, h * 0.75, 4, false);
        for (let i = 0; i < 4; i++) {
          const t = 0.55 + 0.15 * i;
          const ang = i * GOLDEN * 2;
          const d = (1.2 - t) * 1.6;
          lump(b, rng, lean * t + Math.cos(ang) * d, h * t + 0.3, leanZ * t + Math.sin(ang) * d, 2.1 * (1.32 - t * 0.62), 0.7, 5,
            '#3E5A30', variant === 1 ? '#9AAE5C' : '#86A452', null, 0, h + 1, 0.15);
        }
        break;
      }
      b.cylinder(0, -0.4, 0, 0.82, 0.44, 1.3, hi ? 10 : 6, false);
      b.tube([new Vector3(0, 0.8, 0), new Vector3(lean * 0.35, h * 0.5, leanZ * 0.35), new Vector3(lean, h, leanZ)], (t) => 0.42 - 0.3 * t, hi ? 7 : 5);
      if (hi) {
        const knees = rng.int(3, 6);
        for (let k = 0; k < knees; k++) {
          const ang = rng.range(0, Math.PI * 2), r = rng.range(1.1, 2.6);
          b.cylinder(Math.cos(ang) * r, -0.3, Math.sin(ang) * r, rng.range(0.1, 0.16), 0.03, rng.range(0.45, 0.85), 5, false);
        }
      }
      // Short limbs reaching out of the upper trunk.
      const limbs = hi ? 6 : 3;
      for (let i = 0; i < limbs; i++) {
        const t = 0.5 + (i / limbs) * 0.42;
        const ang = (i / limbs) * Math.PI * 2 * 1.618 + rng.range(-0.3, 0.3);
        const r = rng.range(1.6, 2.8) * (1.15 - t * 0.6);
        const bx = lean * t, bz = leanZ * t, by = h * t;
        b.surface('#6E5F52', 0.95, 0, 0, SurfFlag.WET);
        b.sway = 0.05;
        b.tube([new Vector3(bx, by, bz), new Vector3(bx + Math.cos(ang) * r, by + 0.5, bz + Math.sin(ang) * r)], 0.07, 4);
        if (hi && t < 0.8) moss(b, rng, bx + Math.cos(ang) * r * 0.8, by + 0.3, bz + Math.sin(ang) * r * 0.8, rng.range(1.0, 2.0));
      }
      // The crown: a narrow, feathery spire of overlapping tufts spiralling up the upper trunk,
      // widest low and drawing in to the leader, so no two tiers stack like plates.
      const tufts = hi ? 11 : 6;
      for (let i = 0; i < tufts; i++) {
        const t = 0.5 + 0.5 * (i / (tufts - 1));
        const ang = i * GOLDEN + rng.range(-0.4, 0.4);
        const d = rng.range(0.35, 1) * (1.2 - t) * 2.4;
        const r = rng.range(1.25, 1.85) * (1.32 - t * 0.62);
        lump(b, rng, lean * t + Math.cos(ang) * d, h * t + 0.3, leanZ * t + Math.sin(ang) * d, r, 0.62, hi ? 9 : 6,
          '#3E5A30', variant === 1 ? '#9AAE5C' : '#86A452', variant === 2 ? '#B0703E' : null, 0.08, h + 1, 0.22);
      }
      break;
    }
    case 'mangrove': {
      // Red mangrove: a low, dense dome that droops to meet the arching prop roots, which carry
      // it out over the water; trees on a bank merge into one dark fringe.
      const crownY = rng.range(1.7, 2.3);
      b.surface('#5E4C3C', 0.95, 0, 0, SurfFlag.WET);
      b.sway = 0;
      if (lod === 2) {
        // Far silhouette: one stout stem under a three-lump dome.
        b.cylinder(0, -0.45, 0, 0.5, 0.2, crownY + 0.45, 4, false);
        for (let i = 0; i < 3; i++) {
          const ang = i * 2.1, d = i === 0 ? 0 : 1.7;
          lump(b, rng, Math.cos(ang) * d, crownY + 0.9 - d * 0.18, Math.sin(ang) * d, 2, 0.6, 5, '#24402A', '#6A9650', null, 0, crownY + 2.6, 0.2);
        }
        break;
      }
      const roots = hi ? rng.int(10, 14) : 6;
      for (let i = 0; i < roots; i++) {
        const ang = (i / roots) * Math.PI * 2 + rng.range(-0.25, 0.25);
        const reach = rng.range(1.5, 2.8);
        const top = new Vector3(Math.cos(ang) * 0.15, rng.range(1.0, 1.5), Math.sin(ang) * 0.15);
        const foot = new Vector3(Math.cos(ang) * reach, -0.45, Math.sin(ang) * reach);
        const ctrl = new Vector3(Math.cos(ang) * reach * 0.7, top.y + 0.45, Math.sin(ang) * reach * 0.7);
        b.tube(arc(top, ctrl, foot, hi ? 5 : 3), (t) => 0.075 - 0.035 * t, hi ? 5 : 4);
      }
      const lx = rng.range(-0.3, 0.3), lz = rng.range(-0.3, 0.3);
      b.tube([new Vector3(0, 0.9, 0), new Vector3(lx, crownY, lz)], (t) => 0.16 - 0.06 * t, hi ? 7 : 5);
      const n = hi ? 11 : 6;
      for (let i = 0; i < n; i++) {
        const ang = i * GOLDEN + rng.range(-0.3, 0.3), d = i === 0 ? 0 : rng.range(0.9, 2.6);
        lump(b, rng, lx + Math.cos(ang) * d, crownY + rng.range(0.4, 1.4) - d * 0.18, lz + Math.sin(ang) * d, rng.range(1.3, 1.9), 0.58, hi ? 9 : 6,
          '#24402A', '#6A9650', null, 0, crownY + 2.6, 0.3);
      }
      break;
    }
  }
  return b.build();
}

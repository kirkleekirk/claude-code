import { Color, Vector3, type BufferGeometry } from 'three';
import { Rng } from '@/core/rng';
import type { FlowerForm, StrainLook } from '@/content/strains';
import { MeshBuilder, SurfFlag } from '@/render/geo/MeshBuilder';

/**
 * Procedural potted plants for every strain. Five visible growth stages plus a wilted one; each
 * strain's look (petal, centre and leaf colours, bloom form, petal count, height, bushiness)
 * drives the geometry. Vertices carry `sway` (0 at the soil, 1 at the tips) for the foliage wind.
 * Plants stand at the origin with the soil surface at y = 0.
 */

export const PLANT_STAGES = ['seedling', 'young', 'leafy', 'budding', 'ripe', 'wilted'] as const;
export type PlantStage = (typeof PLANT_STAGES)[number];

/** The stage shown for a plant's growth (0–1), ripeness and decay. */
export function stageFor(growth: number, ripeFor: number, peakWindow: number): PlantStage {
  if (growth >= 1) return ripeFor > peakWindow * 2.5 ? 'wilted' : 'ripe';
  if (growth < 0.12) return 'seedling';
  if (growth < 0.38) return 'young';
  if (growth < 0.72) return 'leafy';
  return 'budding';
}

const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _col = new Color();

export function plantGeometry(look: StrainLook, stage: PlantStage, variant: number): BufferGeometry {
  const b = new MeshBuilder({ sway: true });
  const rng = new Rng(`plant-${look.form}-${look.petal}-${stage}-${variant}`);
  const H = look.height;
  const growth = { seedling: 0.1, young: 0.32, leafy: 0.62, budding: 0.92, ripe: 1, wilted: 0.95 }[stage];
  const wilted = stage === 'wilted';
  const height = H * growth;
  const leafColor = wilted ? mixHex(look.leaf, '#8A7A4A', 0.55) : look.leaf;

  // Seedlings are a stub and two round seed leaves.
  if (stage === 'seedling') {
    b.surface(leafColor, 0.7, 0, 0, SurfFlag.WET);
    stem(b, new Vector3(0, 0, 0), new Vector3(0.005, 0.07, 0), 0.006, 0, 0.6);
    for (const s of [-1, 1]) leaf(b, new Vector3(0, 0.07, 0), new Vector3(s, 0.35, 0.1 * s).normalize(), 0.045, 0.03, 0.8, 0.9, rng);
    return b.build();
  }

  // Main stem with a gentle lean; branches up the stem, more for bushy strains.
  const lean = new Vector3(rng.range(-0.06, 0.06), 1, rng.range(-0.06, 0.06)).normalize();
  const top = lean.clone().multiplyScalar(height);
  b.surface(mixHex(leafColor, '#2A3A22', 0.25), 0.75, 0, 0, SurfFlag.WET);
  stem(b, new Vector3(0, 0, 0), top, 0.012 + 0.012 * growth, 0, 1);
  const branchCount = Math.round((2 + look.bushiness * 5) * Math.min(1, growth * 1.4));
  const tips: Array<{ p: Vector3; d: Vector3; sway: number }> = [{ p: top.clone(), d: lean.clone(), sway: 1 }];
  for (let i = 0; i < branchCount; i++) {
    const t = 0.35 + (i / Math.max(1, branchCount)) * 0.5 + rng.range(-0.05, 0.05);
    const a = i * 2.39996 + rng.range(-0.3, 0.3);
    const from = lean.clone().multiplyScalar(height * t);
    const dir = new Vector3(Math.cos(a), 0.9 + (1 - look.bushiness) * 0.8, Math.sin(a)).normalize();
    const len = height * (0.28 + 0.25 * look.bushiness) * (1 - t * 0.45);
    const end = from.clone().addScaledVector(dir, len);
    stem(b, from, end, 0.008 + 0.006 * growth, t, Math.min(1, t + 0.35));
    tips.push({ p: end, d: dir, sway: Math.min(1, t + 0.35) });
  }

  // Leaves along the stem and at the branches; they droop a little and fade when wilted.
  b.surface(leafColor, 0.65, 0, 0, SurfFlag.WET);
  const leafCount = Math.round((8 + look.bushiness * 14) * growth);
  for (let i = 0; i < leafCount; i++) {
    const t = 0.12 + (i / Math.max(1, leafCount)) * 0.78;
    const a = i * 2.39996 + rng.range(-0.4, 0.4);
    const at = lean.clone().multiplyScalar(height * t);
    const out = new Vector3(Math.cos(a), rng.range(0.05, 0.45) - (wilted ? 0.45 : 0), Math.sin(a)).normalize();
    const size = (0.09 + 0.09 * look.bushiness) * (0.6 + growth * 0.6) * (1 - t * 0.35);
    leaf(b, at, out, size, size * 0.42, t, Math.min(1, t + 0.25), rng);
  }
  for (const tip of tips.slice(1)) {
    for (let k = 0; k < 2; k++) {
      const a = rng.range(0, Math.PI * 2);
      const out = new Vector3(Math.cos(a), 0.3 - (wilted ? 0.4 : 0), Math.sin(a)).normalize();
      leaf(b, tip.p, out, 0.08 * (0.7 + growth * 0.5), 0.034, tip.sway, tip.sway, rng);
    }
  }

  // Buds and blooms at the tips.
  if (stage === 'budding' || stage === 'ripe' || stage === 'wilted') {
    for (const tip of tips) {
      const p = tip.p;
      if (stage === 'budding') {
        b.surface(mixHex(look.petal, look.leaf, 0.45), 0.6, 0, 0, SurfFlag.WET);
        b.sphere(p.x, p.y + 0.03, p.z, 0.035 + 0.01 * look.bushiness, 7, 5, 1.4);
        b.swayLast(tip.sway);
        continue;
      }
      bloom(b, look, p, tip.d, tip.sway, wilted, rng);
    }
  }
  return b.build();
}

/** A tapered stem from a to b; sway runs s0 → s1 along it. */
function stem(b: MeshBuilder, a: Vector3, c: Vector3, r: number, s0: number, s1: number): void {
  b.tube([a, c], (t) => r * (1 - t * 0.55), 5, (t) => s0 + (s1 - s0) * t);
}

/** A curved leaf: a spine with a bent blade, front and back. */
function leaf(b: MeshBuilder, at: Vector3, out: Vector3, length: number, width: number, s0: number, s1: number, rng: Rng): void {
  const side = _a.set(-out.z, 0, out.x).normalize();
  if (side.lengthSq() < 0.01) side.set(1, 0, 0);
  const segs = 4;
  const curl = rng.range(0.15, 0.4);
  const pts: Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(at.clone().addScaledVector(out, length * t).add(_c.set(0, -length * curl * t * t, 0)));
  }
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const hw0 = width * Math.sin(Math.PI * Math.min(0.98, t0 * 0.92 + 0.04)), hw1 = width * Math.sin(Math.PI * Math.min(0.98, t1 * 0.92 + 0.04));
    const p0 = pts[i]!, p1 = pts[i + 1]!;
    const a0 = p0.clone().addScaledVector(side, hw0), b0 = p0.clone().addScaledVector(side, -hw0);
    const a1 = p1.clone().addScaledVector(side, hw1), b1 = p1.clone().addScaledVector(side, -hw1);
    const base = b.vertices;
    b.quad([a0.x, a0.y, a0.z], [a1.x, a1.y, a1.z], [b1.x, b1.y, b1.z], [b0.x, b0.y, b0.z]);
    b.quad([b0.x, b0.y, b0.z], [b1.x, b1.y, b1.z], [a1.x, a1.y, a1.z], [a0.x, a0.y, a0.z]);
    // Vertices run (t0, t1, t1, t0) in both quads: sway grows toward the leaf tip.
    const w0 = s0 + (s1 - s0) * t0, w1 = s0 + (s1 - s0) * t1;
    for (let k = 0; k < 8; k++) b.setSway(base + k, k % 4 === 0 || k % 4 === 3 ? w0 : w1);
  }
}

/** One bloom in the strain's form, facing up and out along `d`. */
function bloom(b: MeshBuilder, look: StrainLook, p: Vector3, d: Vector3, sway: number, wilted: boolean, rng: Rng): void {
  const petal = wilted ? mixHex(look.petal, '#8A6A50', 0.6) : look.petal;
  const centre = wilted ? mixHex(look.center, '#6A5A40', 0.5) : look.center;
  const up = _b.copy(d).lerp(_c.set(0, 1, 0), 0.6).normalize().clone();
  const droop = wilted ? -0.6 : 0;
  const glow = wilted ? 0 : 0.18;
  const form: FlowerForm = look.form;
  const n = look.petals;
  const size = 0.06 + 0.035 * (1 - look.bushiness);
  const start = b.vertices;
  b.surface(petal, 0.55, 0, glow, SurfFlag.WET | SurfFlag.NIGHT);
  const tangent = new Vector3(1, 0, 0);
  if (Math.abs(up.x) > 0.9) tangent.set(0, 0, 1);
  const u = tangent.clone().cross(up).normalize();
  const v = up.clone().cross(u).normalize();
  const ring = (count: number, radius: number, lift: number, tilt: number, wide: number, twist = 0) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + twist + rng.range(-0.08, 0.08);
      const dir = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      const tip = p.clone().addScaledVector(dir, radius).addScaledVector(up, lift + tilt * radius + droop * radius);
      const side = up.clone().cross(dir).normalize().multiplyScalar(radius * wide);
      const mid = p.clone().addScaledVector(dir, radius * 0.5).addScaledVector(up, lift * 0.6);
      b.quad([p.x, p.y, p.z], [mid.x + side.x, mid.y + side.y, mid.z + side.z], [tip.x, tip.y, tip.z], [mid.x - side.x, mid.y - side.y, mid.z - side.z]);
      b.quad([p.x, p.y, p.z], [mid.x - side.x, mid.y - side.y, mid.z - side.z], [tip.x, tip.y, tip.z], [mid.x + side.x, mid.y + side.y, mid.z + side.z]);
    }
  };
  switch (form) {
    case 'star':
      ring(n, size * 1.3, 0.005, 0.15, 0.22);
      break;
    case 'ruffle':
      ring(n, size * 1.1, 0.01, 0.35, 0.55);
      ring(n, size * 0.75, 0.025, 0.7, 0.6, 0.4);
      ring(Math.max(5, n - 3), size * 0.45, 0.04, 1.1, 0.65, 0.8);
      break;
    case 'cup':
      ring(n, size * 1.0, 0.02, 1.3, 0.75);
      break;
    case 'spike':
      for (let k = 0; k < Math.min(n, 16); k++) {
        const t = k / Math.min(n, 16);
        const c = p.clone().addScaledVector(up, size * 2.6 * t);
        b.sphere(c.x, c.y, c.z, size * 0.32 * (1 - t * 0.6), 6, 4);
      }
      break;
    case 'puff':
      b.sphere(p.x + up.x * size * 0.6, p.y + up.y * size * 0.6, p.z + up.z * size * 0.6, size * 0.95, 10, 8);
      break;
    case 'orchid':
      ring(Math.max(4, n - 1), size * 1.2, 0.01, 0.25, 0.45);
      {
        const lip = p.clone().addScaledVector(v, -size * 1.1).addScaledVector(up, -size * 0.2);
        b.sphere(lip.x, lip.y, lip.z, size * 0.5, 8, 6, 0.6);
      }
      break;
    case 'trumpet': {
      const mouth = p.clone().addScaledVector(up, size * 2.0);
      b.tube([p, mouth], (t) => size * (0.18 + t * t * 0.75), 8);
      ring(n, size * 0.9, size * 2.0, 0.2, 0.5);
      break;
    }
    case 'fan':
      for (let i = 0; i < n; i++) {
        const a = (i / (n - 1) - 0.5) * Math.PI * 0.9;
        const dir = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a));
        const tip = p.clone().addScaledVector(dir, size * 1.8);
        const side = dir.clone().cross(v).normalize().multiplyScalar(size * 0.28);
        b.quad([p.x, p.y, p.z], [tip.x + side.x, tip.y + side.y, tip.z + side.z], [tip.x, tip.y + size * 0.15, tip.z], [tip.x - side.x, tip.y - side.y, tip.z - side.z]);
        b.quad([p.x, p.y, p.z], [tip.x - side.x, tip.y - side.y, tip.z - side.z], [tip.x, tip.y + size * 0.15, tip.z], [tip.x + side.x, tip.y + side.y, tip.z + side.z]);
      }
      break;
  }
  // Centre disc.
  if (form !== 'spike' && form !== 'puff') {
    b.surface(centre, 0.6, 0, glow * 0.6, SurfFlag.WET | SurfFlag.NIGHT);
    const c = p.clone().addScaledVector(up, form === 'trumpet' ? size * 1.9 : 0.012);
    b.sphere(c.x, c.y, c.z, size * 0.28, 7, 5, 0.6);
  }
  b.fillSway(start, sway);
}

function mixHex(a: string, c: string, t: number): string {
  _col.set(a).lerp(new Color(c), t);
  return `#${_col.getHexString()}`;
}

import { Color, Vector3, type BufferGeometry } from 'three';
import { Rng } from '@/core/rng';
import type { FlowerForm, StrainLook } from '@/content/strains';
import { MeshBuilder, SurfFlag } from '@/render/geo/MeshBuilder';

/**
 * Procedural potted plants for every strain: five growth stages plus a wilted one. A strain's look
 * (petal, centre and leaf colours, bloom form, petal count, height, bushiness) drives the geometry,
 * and the bloom form also picks the leaf shape, so each strain reads differently across the
 * greenhouse. Leaves and petals are smooth two-sided sheets whose shading normals lean outward
 * from the plant, so a bush shades as one soft volume (pair with the kit's `translucency`).
 * Vertices carry `sway` (0 at the soil, 1 at the tips) for the foliage wind. Plants stand at the
 * origin with the soil surface at y = 0.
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

export function plantGeometry(look: StrainLook, stage: PlantStage, variant: number): BufferGeometry {
  const b = new MeshBuilder({ sway: true });
  new Grower(b, new Rng(`plant-${look.form}-${look.petal}-${stage}-${variant}`), look, stage).build();
  return b.build();
}

/** Stem height as a fraction of the strain's full height. */
const GROWTH: Readonly<Record<PlantStage, number>> = { seedling: 0.1, young: 0.34, leafy: 0.64, budding: 0.9, ripe: 1, wilted: 0.94 };
const GOLDEN = 2.39996;
const UP = new Vector3(0, 1, 0);
const ORIGIN = new Vector3(0, 0, 0);
const WHITE = new Color(1, 1, 1);
const PETAL_FLAGS = SurfFlag.WET | SurfFlag.NIGHT;

type Profile = (t: number) => number;
type Shade = readonly [Color, Color, Color];

interface LeafKind {
  /** Blade width (0–1) along the leaf, t = 0 at the stalk … 1 at the tip. */
  readonly profile: Profile;
  /** Full width as a fraction of the length. */
  readonly aspect: number;
  /** Length multiplier. */
  readonly length: number;
  /** Basal lobes swept back past the stalk (heart-shaped leaves). */
  readonly lobe: number;
  /** Fold along the midrib: edge lift as a fraction of the half-width. */
  readonly fold: number;
}

type LeafShape = 'ovate' | 'lance' | 'heart' | 'strap' | 'round';

const LEAVES: Readonly<Record<LeafShape, LeafKind>> = {
  ovate: { profile: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85), aspect: 0.5, length: 1, lobe: 0, fold: 0.22 },
  lance: { profile: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.9)), 1.05), aspect: 0.26, length: 1.3, lobe: 0, fold: 0.3 },
  heart: { profile: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t)), 0.65) * (1 - 0.2 * t), aspect: 0.66, length: 0.92, lobe: 0.35, fold: 0.18 },
  strap: { profile: (t) => Math.sqrt(Math.min(1, t * 5) * Math.max(0, 1 - Math.pow(t, 6))), aspect: 0.28, length: 1.4, lobe: 0, fold: 0.34 },
  round: { profile: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.55), aspect: 0.64, length: 0.8, lobe: 0, fold: 0.16 },
};

/** Each bloom form brings its own foliage. */
const LEAF_OF: Readonly<Record<FlowerForm, LeafShape>> = {
  star: 'ovate', ruffle: 'heart', cup: 'strap', spike: 'lance', puff: 'round', orchid: 'strap', trumpet: 'heart', fan: 'round',
};

/** Petal outlines: width (0–1) along the petal. */
const POINTED: Profile = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 1.1);
const OBOVATE: Profile = (t) => Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.03 + 0.97 * Math.pow(t, 1.6))));
const ROUNDED: Profile = (t) => Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.05 + 0.95 * t)));

/** Leaf grid: rows along the blade, columns across it. */
const LEAF_ROWS = 6;
const LEAF_COLS = [-1, -0.5, 0, 0.5, 1] as const;
const PETAL_ROWS = 5;
const PETAL_COLS = [-1, 0, 1] as const;

interface Palette {
  readonly leaf: Color;
  readonly young: Color;
  readonly under: Color;
  readonly rib: Color;
  readonly dead: Color;
  readonly stem: Color;
  readonly bud: Color;
  readonly sepal: Shade;
  /** Petal base, body and tip. */
  readonly petal: Shade;
  readonly centre: Color;
}

function palette(look: StrainLook, wilted: boolean): Palette {
  const leaf = new Color(look.leaf);
  const petal = new Color(look.petal);
  const centre = new Color(look.center);
  if (wilted) {
    leaf.lerp(new Color('#8C7A45'), 0.45);
    petal.lerp(new Color('#8A6448'), 0.5);
    centre.lerp(new Color('#6A5A40'), 0.5);
  }
  const young = leaf.clone().lerp(new Color('#B5E05A'), wilted ? 0.08 : 0.3);
  const sepal = leaf.clone().lerp(new Color('#86B84C'), 0.3);
  return {
    leaf,
    young,
    under: leaf.clone().lerp(new Color('#C6D6B0'), 0.32),
    rib: leaf.clone().lerp(new Color('#DDF2A8'), 0.3),
    dead: new Color('#7A5A34'),
    stem: leaf.clone().lerp(new Color('#9CC255'), 0.38),
    bud: petal.clone().lerp(leaf, 0.42),
    sepal: [sepal.clone().multiplyScalar(0.8), sepal, sepal.clone().lerp(young, 0.4)],
    petal: [petal.clone().lerp(centre, 0.2).multiplyScalar(0.8), petal, petal.clone().lerp(WHITE, wilted ? 0.04 : 0.2)],
    centre,
  };
}

/** A growing tip: where a bud or bloom sits. */
interface Tip {
  readonly p: Vector3;
  /** Horizontal direction away from the plant's axis. */
  readonly out: Vector3;
  readonly sway: number;
}

class Grower {
  private readonly pal: Palette;
  private readonly kind: LeafKind;
  private readonly wilted: boolean;
  /** Night glow on petals (switched by the NIGHT flag). */
  private readonly glow: number;
  private height = 0.1;

  constructor(private readonly b: MeshBuilder, private readonly rng: Rng, private readonly look: StrainLook, private readonly stage: PlantStage) {
    this.wilted = stage === 'wilted';
    this.pal = palette(look, this.wilted);
    this.kind = LEAVES[LEAF_OF[look.form]];
    this.glow = this.wilted ? 0 : 0.16;
  }

  build(): void {
    const { look, rng, stage, wilted } = this;
    if (stage === 'seedling') {
      this.seedling();
      return;
    }
    const g = GROWTH[stage];
    const bush = look.bushiness;
    const H = (this.height = look.height * g);
    const leafLen = (0.16 + 0.09 * bush) * this.kind.length * (0.62 + 0.38 * Math.min(1, g * 1.5)) * (0.8 + 0.2 * look.height);

    // Main stem: a soft S-curve with a lean; a wilted plant slumps.
    const leanYaw = rng.range(0, Math.PI * 2);
    const leanDir = new Vector3(Math.cos(leanYaw), 0, Math.sin(leanYaw));
    const lean = rng.range(0.03, 0.09) + (wilted ? 0.16 : 0);
    const top = leanDir.clone().multiplyScalar(lean * H).setY(H * (wilted ? 0.9 : 1));
    const bend = leanDir.clone().multiplyScalar(-lean * H * 0.35).setY(H * 0.5);
    this.stem(bezPath(ORIGIN, bend, top, 7), 0.007 + 0.007 * g + 0.003 * bush, 0.0045);
    const tips: Tip[] = [{ p: top, out: leanDir, sway: this.swayAt(top.y) }];

    // Basal rosette: arching leaves that fill the pot from the young stage on.
    const rosette = Math.round(4 + bush * 5 * Math.min(1, g * 1.6));
    for (let k = 0; k < rosette; k++) {
      const yaw = (k / rosette) * Math.PI * 2 + rng.range(-0.3, 0.3);
      const at = new Vector3(Math.cos(yaw) * 0.012, 0.012 + (k % 2) * 0.008, Math.sin(yaw) * 0.012);
      this.leaf(at, yaw, leafLen * rng.range(1.15, 1.4), wilted ? 0.3 : 0.62, wilted ? 1.1 : 1.0, 0);
    }

    // Leaves up the main stem: opposite pairs on bushy strains, a spiral on lanky ones.
    const internode = 0.055 + 0.04 * (1 - bush);
    const nodes = Math.max(1, Math.floor((H * 0.88 - 0.06) / internode));
    const opposite = bush >= 0.55;
    let yaw = rng.range(0, Math.PI * 2);
    for (let i = 0; i < nodes; i++) {
      const t = Math.min(0.9, (0.06 + i * internode) / H);
      const at = bez(ORIGIN, bend, top, t);
      const len = leafLen * (1.15 - 0.6 * t) * rng.range(0.9, 1.08);
      const rise = 0.18 + 0.5 * t + rng.range(-0.1, 0.1) - (wilted ? 0.55 : 0);
      const droop = 0.55 + 0.45 * (1 - t) + (wilted ? 0.7 : 0);
      this.leaf(at, yaw, len, rise, droop, t * 0.6);
      if (opposite) this.leaf(at, yaw + Math.PI + rng.range(-0.25, 0.25), len * rng.range(0.9, 1.05), rise, droop, t * 0.6);
      yaw += (opposite ? Math.PI / 2 : GOLDEN) + rng.range(-0.2, 0.2);
    }

    // Side shoots: more on bushy strains as the plant fills out; each curves up to the light.
    const shoots = stage === 'young' ? 0 : Math.round(stage === 'leafy' ? 1 + bush * 2.2 : 2 + bush * 3.6);
    for (let i = 0; i < shoots; i++) {
      const t = 0.34 + (shoots === 1 ? 0.2 : (i / (shoots - 1)) * 0.4) + rng.range(-0.04, 0.04);
      const sy = leanYaw + Math.PI + i * GOLDEN + rng.range(-0.35, 0.35);
      const out = new Vector3(Math.cos(sy), 0, Math.sin(sy));
      const from = bez(ORIGIN, bend, top, t);
      const tilt = 0.45 + bush * 0.45 + rng.range(-0.08, 0.08);
      const len = H * (0.44 + 0.22 * bush) * (1 - 0.45 * t);
      const c = from.clone().addScaledVector(out, Math.sin(tilt) * len * 0.6).addScaledVector(UP, Math.cos(tilt) * len * 0.6);
      const end = c.clone().addScaledVector(out, len * 0.16).addScaledVector(UP, wilted ? -len * 0.1 : len * 0.36);
      this.stem(bezPath(from, c, end, 5), 0.006 + 0.003 * g, 0.0035);
      [0.3, 0.6, 0.88].forEach((k, j) => {
        const rise = 0.3 + rng.range(0, 0.2) - (wilted ? 0.5 : 0);
        this.leaf(bez(from, c, end, k), sy + (j % 2 ? -1.2 : 1.2) + rng.range(-0.3, 0.3), leafLen * (0.95 - 0.2 * k), rise, 0.7 + (wilted ? 0.6 : 0), 0.3 + 0.4 * k);
      });
      tips.push({ p: end, out, sway: this.swayAt(end.y) });
    }

    // A collar of young leaves under every tip.
    for (const tip of tips) {
      const n = 3 + (rng.next() < bush ? 1 : 0);
      const y0 = rng.range(0, Math.PI * 2);
      const at = tip.p.clone().addScaledVector(UP, -0.025);
      for (let k = 0; k < n; k++) this.leaf(at, y0 + (k / n) * Math.PI * 2, leafLen * 0.55, wilted ? 0 : 0.7, wilted ? 1.1 : 0.6, 0.9);
    }

    // Buds, then blooms; a wilted plant drops a few petals on the soil.
    const S = (0.062 + 0.03 * (1 - bush)) * (0.8 + 0.3 * look.height);
    if (stage === 'budding') for (const tip of tips) this.bud(tip, S);
    else if (stage === 'ripe' || wilted) tips.forEach((tip, i) => this.bloom(tip, S * (i === 0 ? 1.1 : 1)));
    if (wilted) this.fallenPetals(S);
  }

  /** A stub with two round seed leaves and the first true pair unfurling. */
  private seedling(): void {
    this.height = 0.08;
    const top = new Vector3(0.004, 0.06, 0);
    this.stem([ORIGIN.clone(), new Vector3(0.002, 0.03, 0), top], 0.005, 0.0035);
    const yaw = this.rng.range(0, Math.PI);
    for (const s of [0, Math.PI]) this.leaf(top, yaw + s, 0.05, 0.45, 0.5, 0.5, LEAVES.round);
    for (const s of [0, Math.PI]) this.leaf(top.clone().setY(0.064), yaw + Math.PI / 2 + s, 0.03, 1.0, 0.4, 1);
  }

  /** Wind weight for a point at height y. */
  private swayAt(y: number): number {
    return Math.min(1, Math.max(0, y / (this.height + 0.12)));
  }

  private stem(path: Vector3[], r0: number, r1: number): void {
    const b = this.b;
    b.surfaceLinear(this.pal.stem, 0.7, 0, 0, SurfFlag.WET);
    const ws = path.map((p) => this.swayAt(p.y));
    b.tube(path, (t) => r0 + (r1 - r0) * t, 6, (t) => {
      const f = t * (ws.length - 1);
      const i = Math.min(ws.length - 2, Math.floor(f));
      return ws[i]! + (ws[i + 1]! - ws[i]!) * (f - i);
    });
  }

  /**
   * One leaf from `at`, heading `yaw` about +Y. It starts `rise` radians above horizontal and
   * arches down by `droop` over its length; `youth` (0–1) tints it toward fresh growth.
   */
  private leaf(at: Vector3, yaw: number, length: number, rise: number, droop: number, youth: number, kind: LeafKind = this.kind): void {
    const { rng, pal } = this;
    const out = new Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const side0 = new Vector3(-out.z, 0, out.x);
    const halfW = length * kind.aspect * 0.5;
    const twist = rng.range(-0.3, 0.3);
    const base = pal.leaf.clone().lerp(pal.young, youth).offsetHSL(rng.range(-0.012, 0.012), rng.range(-0.05, 0.05), rng.range(-0.03, 0.03));
    const rib = base.clone().lerp(pal.rib, 0.55);
    const under = base.clone().lerp(pal.under, 0.5);
    const rot = this.wilted ? rng.range(0.5, 1) : 0;
    const s0 = this.swayAt(at.y);
    const reach = 0.1 + length * 1.4;
    const s = new Sheet(LEAF_ROWS, LEAF_COLS.length);
    const p = at.clone();
    const tan = new Vector3(), side = new Vector3(), nrm = new Vector3(), fold = new Vector3(), outward = new Vector3();
    for (let i = 0; i < LEAF_ROWS; i++) {
      const t = i / (LEAF_ROWS - 1);
      const phi = rise - droop * t;
      tan.copy(out).multiplyScalar(Math.cos(phi)).addScaledVector(UP, Math.sin(phi));
      nrm.crossVectors(side0, tan).normalize();
      const tw = twist * t;
      side.copy(side0).multiplyScalar(Math.cos(tw)).addScaledVector(nrm, Math.sin(tw));
      nrm.crossVectors(side, tan).normalize();
      if (i === LEAF_ROWS >> 1) s.facing.copy(nrm);
      const w = halfW * kind.profile(t);
      const sway = Math.min(1, s0 + reach * t);
      const brown = rot * Math.min(1, 0.15 + 0.85 * t * t);
      for (const c of LEAF_COLS) {
        const q = p.clone().addScaledVector(side, c * w).addScaledVector(nrm, kind.fold * w * c * c);
        if (kind.lobe > 0) q.addScaledVector(tan, -kind.lobe * halfW * Math.pow(Math.abs(c), 1.5) * Math.pow(1 - t, 3));
        if (q.y < 0.004) q.y = 0.004;
        // Shading: the fold's slope, leaned outward from the plant so the bush shades as a volume.
        fold.copy(nrm).addScaledVector(side, -2 * kind.fold * c).normalize();
        outward.set(q.x, 0.35 * Math.hypot(q.x, q.z) + 0.03, q.z).normalize();
        const mid = (1 - Math.abs(c)) ** 2;
        s.add(
          q,
          fold.clone().multiplyScalar(0.5).addScaledVector(outward, 0.5).normalize(),
          fold.clone().multiplyScalar(-0.4).addScaledVector(outward, 0.6).normalize(),
          base.clone().lerp(rib, mid * 0.7).lerp(pal.young, 0.12 * t).lerp(pal.dead, brown),
          under.clone().lerp(pal.dead, brown * 0.8),
          sway,
        );
      }
      p.addScaledVector(tan, length / (LEAF_ROWS - 1));
    }
    this.b.surfaceLinear(base, 0.6, 0, 0, SurfFlag.WET);
    s.emit(this.b);
  }

  /**
   * One petal from `o`, leaving along `radial` (perpendicular to the bloom `axis`) at `open`
   * radians above the bloom's plane and curling by `bend` toward the tip; `cup` lifts its edges.
   */
  private petal(o: Vector3, axis: Vector3, radial: Vector3, len: number, wid: number, open: number, bend: number, cup: number, profile: Profile, sway: number, shade: Shade = this.pal.petal, wave = 0): void {
    const side = new Vector3().crossVectors(axis, radial).normalize();
    const dir = new Vector3(), n = new Vector3();
    const p = o.clone();
    const phase = this.rng.range(0, Math.PI * 2);
    const s = new Sheet(PETAL_ROWS, PETAL_COLS.length);
    for (let i = 0; i < PETAL_ROWS; i++) {
      const t = i / (PETAL_ROWS - 1);
      const phi = open + bend * t;
      dir.copy(radial).multiplyScalar(Math.cos(phi)).addScaledVector(axis, Math.sin(phi));
      n.crossVectors(dir, side).normalize();
      if (i === PETAL_ROWS >> 1) s.facing.copy(n);
      const w = wid * 0.5 * profile(t);
      const colour = t < 0.5 ? shade[0].clone().lerp(shade[1], t * 2) : shade[1].clone().lerp(shade[2], t * 2 - 1);
      const back = colour.clone().lerp(shade[0], 0.35).multiplyScalar(0.92);
      const front = n.clone().multiplyScalar(0.6).addScaledVector(axis, 0.4).normalize();
      const rear = n.clone().multiplyScalar(-0.55).addScaledVector(radial, 0.25).addScaledVector(axis, 0.2).normalize();
      for (const c of PETAL_COLS) {
        const lift = cup * c * c + wave * Math.abs(c) * Math.sin(phase + t * 7);
        s.add(p.clone().addScaledVector(side, c * w).addScaledVector(n, lift * w), front, rear, colour, back, sway);
      }
      p.addScaledVector(dir, len / (PETAL_ROWS - 1));
    }
    this.b.surfaceLinear(shade[1], 0.5, 0, shade === this.pal.sepal ? 0 : this.glow, PETAL_FLAGS);
    s.emit(this.b);
  }

  private centre(at: Vector3, axis: Vector3, r: number, sway: number): void {
    const b = this.b;
    b.surfaceLinear(this.pal.centre, 0.6, 0, this.glow * 0.6, PETAL_FLAGS);
    b.sway = sway;
    const c = at.clone().addScaledVector(axis, r * 0.3);
    b.sphere(c.x, c.y, c.z, r, 8, 6, 0.75);
  }

  private stamens(at: Vector3, axis: Vector3, u: Vector3, v: Vector3, r: number, count: number, sway: number): void {
    const b = this.b;
    b.surfaceLinear(this.pal.centre.clone().lerp(WHITE, 0.4), 0.5, 0, this.glow, PETAL_FLAGS);
    b.sway = sway;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + 0.3;
      const c = at.clone().addScaledVector(axis, r * 1.1).addScaledVector(u, Math.cos(a) * r * 0.9).addScaledVector(v, Math.sin(a) * r * 0.9);
      b.sphere(c.x, c.y, c.z, r * 0.2, 5, 4);
    }
  }

  private bloom(tip: Tip, S: number): void {
    const { look, rng, wilted } = this;
    const sag = wilted ? -0.9 : 0;
    const keep = (k: number) => !wilted || k % 3 !== 1;
    const sideways = look.form === 'fan';
    const axis = tip.out.clone().multiplyScalar(sideways ? 0.8 : 0.32).addScaledVector(UP, sideways ? 0.45 : 1).normalize();
    if (wilted) axis.addScaledVector(tip.out, 0.6).addScaledVector(UP, -0.5).normalize();
    const { u, v } = basis(axis, tip.out);
    const ring = (k: number, count: number, twist = 0): Vector3 => {
      const a = (k / count) * Math.PI * 2 + twist + rng.range(-0.08, 0.08);
      return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    };
    const at = tip.p;
    const sw = tip.sway;
    const n = look.petals;
    switch (look.form) {
      case 'star':
        for (let k = 0; k < n; k++) if (keep(k)) this.petal(at, axis, ring(k, n), S * 1.35, S * 0.52, 0.16 + sag, 0.34 + sag * 0.4, 0.35, POINTED, sw);
        this.centre(at, axis, S * 0.22, sw);
        this.stamens(at, axis, u, v, S * 0.2, 7, sw);
        break;
      case 'ruffle': {
        // Three layers of wavy petals, each more upright than the last.
        const layers: ReadonlyArray<readonly [count: number, len: number, wid: number, open: number, bend: number, cup: number]> = [
          [n, 1.2, 0.95, 0.12, 0.5, 0.5],
          [n, 0.95, 0.9, 0.55, 0.55, 0.6],
          [Math.max(5, n - 3), 0.65, 0.8, 1.0, 0.45, 0.7],
        ];
        layers.forEach(([count, len, wid, open, bend, cup], l) => {
          const o = at.clone().addScaledVector(axis, S * 0.05 * l);
          for (let k = 0; k < count; k++) {
            if (keep(k + l)) this.petal(o, axis, ring(k, count, l * 0.55), S * len, S * wid, open + sag, bend + sag * 0.4, cup, OBOVATE, sw, this.pal.petal, 0.3);
          }
        });
        this.centre(at.clone().addScaledVector(axis, S * 0.12), axis, S * 0.14, sw);
        break;
      }
      case 'cup':
        for (let whorl = 0; whorl < 2; whorl++) {
          for (let k = 0; k < n; k++) {
            if (keep(k + whorl)) this.petal(at, axis, ring(k, n, (whorl * Math.PI) / n), S * (1.3 - 0.1 * whorl), S * (1.0 - 0.1 * whorl), 1.0 + 0.15 * whorl + sag * 1.4, 0.3, 0.55, OBOVATE, sw);
          }
        }
        this.centre(at, axis, S * 0.16, sw);
        break;
      case 'spike':
        this.spike(at, axis, u, v, S, sw, false);
        break;
      case 'puff':
        this.puff(at, axis, u, v, S * (wilted ? 0.85 : 1), sw, false);
        break;
      case 'orchid':
        this.orchidSpray(tip, S, false);
        break;
      case 'trumpet':
        this.trumpet(tip, S);
        break;
      case 'fan':
        // Petals spread in a half circle above the throat.
        for (let k = 0; k < n; k++) {
          if (!keep(k)) continue;
          const a = (k / Math.max(1, n - 1) - 0.5) * Math.PI * 0.95;
          const radial = v.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a));
          this.petal(at, axis, radial, S * 1.45, S * 0.56, 0.06 + sag, 0.12 + sag * 0.3, 0.25, OBOVATE, sw);
        }
        this.centre(at, axis, S * 0.15, sw);
        break;
    }
  }

  /** A column of florets (open at the bottom, green buds at the top). */
  private spike(at: Vector3, axis: Vector3, u: Vector3, v: Vector3, S: number, sway: number, bud: boolean): void {
    const { b, rng, pal } = this;
    const m = Math.round(16 + this.look.petals * 0.8);
    const len = S * (bud ? 2.4 : 3.6);
    b.surfaceLinear(pal.stem, 0.7, 0, 0, SurfFlag.WET);
    b.sway = sway;
    b.tube([at, at.clone().addScaledVector(axis, len)], S * 0.07, 5);
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1);
      const a = k * GOLDEN;
      const r = S * 0.34 * (1 - 0.6 * t) * (bud ? 0.7 : 1);
      const c = at.clone().addScaledVector(axis, S * 0.12 + len * 0.95 * t).addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
      if (this.wilted) c.y -= S * 0.25 * t;
      const open = bud ? 0 : 1 - Math.max(0, (t - 0.7) / 0.3);
      const col = pal.petal[1].clone().lerp(pal.petal[2], t * 0.6 * open).lerp(pal.petal[0], (1 - t) * 0.3).lerp(pal.sepal[1], (1 - open) * 0.65).offsetHSL(0, 0, rng.range(-0.03, 0.03));
      b.surfaceLinear(col, 0.55, 0, this.glow * open, PETAL_FLAGS);
      b.sway = sway;
      b.sphere(c.x, c.y, c.z, S * (0.21 - 0.1 * t) * (bud ? 0.75 : 1), 6, 4);
    }
  }

  /** A pom-pom: a core studded with florets (a green ball wrapped in bracts while in bud). */
  private puff(at: Vector3, axis: Vector3, u: Vector3, v: Vector3, S: number, sway: number, bud: boolean): void {
    const { b, rng, pal } = this;
    const R = S * (bud ? 0.55 : 0.8);
    const c0 = at.clone().addScaledVector(axis, R * 0.95);
    b.surfaceLinear(bud ? pal.bud : pal.petal[0], 0.6, 0, bud ? 0 : this.glow * 0.5, PETAL_FLAGS);
    b.sway = sway;
    b.sphere(c0.x, c0.y, c0.z, R * 0.84, 10, 8);
    if (bud) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.5;
        this.petal(at, axis, u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)), S * 0.75, S * 0.55, 0.95, 0.35, 0.45, POINTED, sway, pal.sepal);
      }
      return;
    }
    const m = Math.round(34 + this.look.petals * 0.5);
    for (let k = 0; k < m; k++) {
      const y = 1 - (2 * (k + 0.5)) / m;
      if (y < -0.55) continue;
      const r = Math.sqrt(1 - y * y);
      const a = k * GOLDEN;
      const d = u.clone().multiplyScalar(r * Math.cos(a)).addScaledVector(v, r * Math.sin(a)).addScaledVector(axis, y);
      const p = c0.clone().addScaledVector(d, R * 0.88);
      const col = pal.petal[1].clone().lerp(pal.petal[2], Math.max(0, y) * 0.55).lerp(pal.centre, rng.next() < 0.12 ? 0.35 : 0).offsetHSL(0, 0, rng.range(-0.035, 0.035));
      b.surfaceLinear(col, 0.55, 0, this.glow, PETAL_FLAGS);
      b.sway = sway;
      b.sphere(p.x, p.y, p.z, S * 0.2, 5, 4);
    }
  }

  /** An arching spray of orchid blooms (round buds before they open). */
  private orchidSpray(tip: Tip, S: number, bud: boolean): void {
    const { b, rng, pal } = this;
    const count = this.wilted ? 2 : 3;
    const side = new Vector3(-tip.out.z, 0, tip.out.x);
    const pts: Vector3[] = [tip.p.clone()];
    for (let k = 1; k <= count; k++) {
      pts.push(tip.p.clone().addScaledVector(tip.out, k * S * 1.55).addScaledVector(UP, S * (0.5 - 0.14 * k * k)).addScaledVector(side, Math.sin(k * 2.1) * S * 0.25));
    }
    b.surfaceLinear(pal.stem, 0.7, 0, 0, SurfFlag.WET);
    b.sway = tip.sway;
    b.tube(pts, S * 0.05, 5);
    for (let k = 0; k < count; k++) {
      const c = pts[k + 1]!.clone().addScaledVector(UP, -S * 0.3).addScaledVector(tip.out, S * 0.2);
      const sk = S * (1 - 0.12 * k);
      if (bud) {
        b.surfaceLinear(pal.bud, 0.55, 0, 0, SurfFlag.WET);
        b.sway = tip.sway;
        b.sphere(c.x, c.y, c.z, sk * 0.3, 7, 5);
        continue;
      }
      const axis = tip.out.clone().multiplyScalar(0.85).addScaledVector(UP, 0.2).addScaledVector(side, rng.range(-0.25, 0.25)).normalize();
      if (this.wilted) axis.addScaledVector(UP, -0.7).normalize();
      this.orchidBloom(c, axis, sk, tip.sway);
    }
  }

  private orchidBloom(c: Vector3, axis: Vector3, S: number, sway: number): void {
    const { b, pal } = this;
    const sag = this.wilted ? -0.7 : 0;
    const { u, v } = basis(axis, axis);
    // Dorsal sepal up, lateral sepals down-left and down-right, broad petals left and right.
    this.petal(c, axis, v, S * 1.05, S * 0.5, 0.05 + sag, -0.15, 0.18, POINTED, sway);
    for (const s of [-1, 1]) {
      this.petal(c, axis, v.clone().multiplyScalar(-0.72).addScaledVector(u, 0.7 * s).normalize(), S, S * 0.44, 0.05 + sag, -0.12, 0.18, POINTED, sway);
      this.petal(c, axis, u.clone().multiplyScalar(s).addScaledVector(v, 0.22).normalize(), S * 1.12, S * 1.05, 0.03 + sag, -0.1, 0.12, ROUNDED, sway);
    }
    // The lip: a cupped tongue in the centre colour, with the column above it.
    const lip: Shade = [pal.centre.clone().multiplyScalar(0.75), pal.centre, pal.centre.clone().lerp(WHITE, 0.25)];
    this.petal(c.clone().addScaledVector(axis, S * 0.08), axis, v.clone().negate(), S * 0.62, S * 0.62, 0.55, 0.65, 0.85, OBOVATE, sway, lip);
    b.surfaceLinear(pal.petal[2], 0.5, 0, this.glow, PETAL_FLAGS);
    b.sway = sway;
    const col = c.clone().addScaledVector(axis, S * 0.14).addScaledVector(v, S * 0.1);
    b.sphere(col.x, col.y, col.z, S * 0.12, 6, 5);
  }

  /** A flared, lobed trumpet nodding outward, with a glowing throat and a pistil. */
  private trumpet(tip: Tip, S: number): void {
    const { b, look, pal } = this;
    const at = tip.p;
    const axis = tip.out.clone().multiplyScalar(0.6).addScaledVector(UP, this.wilted ? -0.8 : 0.75).normalize();
    const { u, v } = basis(axis, tip.out);
    const lobes = Math.max(4, look.petals);
    const L = S * 2.3;
    const rows = 8;
    const cols = lobes * 4 + 1;
    const throat = pal.centre.clone().lerp(pal.petal[0], 0.45);
    const s = new Sheet(rows, cols);
    const radial = new Vector3();
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1);
      for (let j = 0; j < cols; j++) {
        const th = (j / (cols - 1)) * Math.PI * 2;
        const lobe = 0.5 + 0.5 * Math.cos(lobes * th);
        const r = S * (0.12 + 0.95 * Math.pow(t, 2.3) * (1 + 0.3 * lobe * t * t));
        const x = L * t - S * 0.4 * Math.pow(t, 5) * (0.4 + 0.9 * lobe) * (this.wilted ? -1.5 : 1);
        radial.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
        const nOut = radial.clone().addScaledVector(axis, -(0.2 + 1.5 * t * t)).normalize();
        if (i === (rows - 1) >> 1 && j === 0) s.facing.copy(nOut);
        const body = throat.clone().lerp(pal.petal[1], Math.min(1, t * 1.7)).lerp(pal.petal[2], Math.max(0, t - 0.75) * 4 * lobe * 0.8);
        s.add(
          at.clone().addScaledVector(axis, x).addScaledVector(radial, r),
          nOut,
          nOut.clone().multiplyScalar(-0.7).addScaledVector(axis, 0.3).normalize(),
          body.clone().multiplyScalar(0.92),
          body.clone().lerp(throat, (1 - t) * 0.6),
          tip.sway,
        );
      }
    }
    b.surfaceLinear(pal.petal[1], 0.5, 0, this.glow, PETAL_FLAGS);
    s.emit(b);
    // Pistil and anthers peeking out of the mouth.
    b.surfaceLinear(pal.centre.clone().lerp(WHITE, 0.3), 0.5, 0, this.glow, PETAL_FLAGS);
    b.sway = tip.sway;
    const p1 = at.clone().addScaledVector(axis, L * 1.02);
    b.tube([at.clone().addScaledVector(axis, L * 0.3), p1], S * 0.025, 4);
    b.surfaceLinear(pal.centre, 0.5, 0, this.glow, PETAL_FLAGS);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const c = p1.clone().addScaledVector(u, Math.cos(a) * S * 0.1).addScaledVector(v, Math.sin(a) * S * 0.1);
      b.sphere(c.x, c.y, c.z, S * 0.06, 5, 4);
    }
  }

  /** Sepals cupping a swelling bud with the petal colour showing at its tip. */
  private bud(tip: Tip, S: number): void {
    const { b, pal, look } = this;
    const axis = tip.out.clone().multiplyScalar(0.25).add(UP).normalize();
    const { u, v } = basis(axis, tip.out);
    const sw = tip.sway;
    if (look.form === 'spike') return this.spike(tip.p, axis, u, v, S, sw, true);
    if (look.form === 'puff') return this.puff(tip.p, axis, u, v, S, sw, true);
    if (look.form === 'orchid') return this.orchidSpray(tip, S, true);
    const long = look.form === 'trumpet';
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      this.petal(tip.p, axis, u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)), S * 0.55, S * 0.4, 1.15, 0.3, 0.4, POINTED, sw, pal.sepal);
    }
    b.surfaceLinear(pal.bud, 0.55, 0, 0, SurfFlag.WET);
    b.sway = sw;
    const body = tip.p.clone().addScaledVector(axis, S * (long ? 0.5 : 0.36));
    b.sphere(body.x, body.y, body.z, S * (long ? 0.2 : 0.29), 8, 6, long ? 2.6 : 1.45);
    b.surfaceLinear(pal.petal[1], 0.5, 0, this.glow * 0.5, PETAL_FLAGS);
    const peek = tip.p.clone().addScaledVector(axis, S * (long ? 0.95 : 0.66));
    b.sphere(peek.x, peek.y, peek.z, S * (long ? 0.13 : 0.17), 7, 5, 1.2);
  }

  private fallenPetals(S: number): void {
    const rng = this.rng;
    for (let k = 0; k < 3; k++) {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(0.05, 0.13);
      const yaw = rng.range(0, Math.PI * 2);
      this.petal(new Vector3(Math.cos(a) * r, 0.005, Math.sin(a) * r), UP, new Vector3(Math.cos(yaw), 0, Math.sin(yaw)), S * 0.9, S * 0.5, 0, 0.04, 0.2, OBOVATE, 0);
    }
  }
}

/**
 * A two-sided smooth grid (rows along, columns across) with separate front and back normals and
 * colours. Winding is chosen so the front faces `facing`.
 */
class Sheet {
  readonly facing = new Vector3(0, 1, 0);
  private readonly pos: Vector3[] = [];
  private readonly nf: Vector3[] = [];
  private readonly nb: Vector3[] = [];
  private readonly cf: Color[] = [];
  private readonly cb: Color[] = [];
  private readonly sw: number[] = [];

  constructor(private readonly rows: number, private readonly cols: number) {}

  add(p: Vector3, front: Vector3, back: Vector3, cFront: Color, cBack: Color, sway: number): void {
    this.pos.push(p);
    this.nf.push(front);
    this.nb.push(back);
    this.cf.push(cFront);
    this.cb.push(cBack);
    this.sw.push(sway);
  }

  /** Emit with the builder's current roughness, metalness, emissive and flags. */
  emit(b: MeshBuilder): void {
    const { rows, cols, pos } = this;
    const f0 = b.vertices;
    for (let k = 0; k < pos.length; k++) this.vertex(b, k, this.nf[k]!, this.cf[k]!);
    const b0 = b.vertices;
    for (let k = 0; k < pos.length; k++) this.vertex(b, k, this.nb[k]!, this.cb[k]!);
    const a = ((rows - 1) >> 1) * cols;
    _e1.subVectors(pos[a + 1]!, pos[a]!);
    _e2.subVectors(pos[a + cols + 1]!, pos[a]!);
    const ccw = _x.crossVectors(_e1, _e2).dot(this.facing) >= 0;
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < cols - 1; j++) {
        const q = i * cols + j, r = q + 1, s = q + cols + 1, t = q + cols;
        if (ccw) {
          b.quadIdx(f0 + q, f0 + r, f0 + s, f0 + t);
          b.quadIdx(b0 + q, b0 + t, b0 + s, b0 + r);
        } else {
          b.quadIdx(f0 + q, f0 + t, f0 + s, f0 + r);
          b.quadIdx(b0 + q, b0 + r, b0 + s, b0 + t);
        }
      }
    }
  }

  private vertex(b: MeshBuilder, k: number, n: Vector3, c: Color): void {
    const p = this.pos[k]!;
    b.color.copy(c);
    b.sway = this.sw[k]!;
    b.vertex(p.x, p.y, p.z, n.x, n.y, n.z, 0, 0);
  }
}

const _e1 = new Vector3();
const _e2 = new Vector3();
const _x = new Vector3();

/** In-plane "up" (v) and "side" (u) for a bloom facing `axis`. */
function basis(axis: Vector3, fallback: Vector3): { u: Vector3; v: Vector3 } {
  const v = UP.clone().addScaledVector(axis, -axis.y);
  if (v.lengthSq() < 1e-4) v.copy(fallback).addScaledVector(axis, -axis.dot(fallback));
  if (v.lengthSq() < 1e-6) v.set(1, 0, 0).addScaledVector(axis, -axis.x);
  v.normalize();
  return { u: new Vector3().crossVectors(v, axis).normalize(), v };
}

/** A point on the quadratic Bézier a → c → d. */
function bez(a: Vector3, c: Vector3, d: Vector3, t: number): Vector3 {
  const s = 1 - t;
  return new Vector3(s * s * a.x + 2 * s * t * c.x + t * t * d.x, s * s * a.y + 2 * s * t * c.y + t * t * d.y, s * s * a.z + 2 * s * t * c.z + t * t * d.z);
}

function bezPath(a: Vector3, c: Vector3, d: Vector3, n: number): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 0; i < n; i++) out.push(bez(a, c, d, i / (n - 1)));
  return out;
}

import { DoubleSide, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type Material, type PerspectiveCamera } from 'three';
import { clamp, smoothstep } from '@/core/math';
import { fbm2 } from '@/core/noise';
import { Rng } from '@/core/rng';
import { LAYER_REFLECTED } from '@/render/layers';
import type { MaterialKit } from '@/render/materials/MaterialKit';
import { distToPolyline, type P2 } from '../geom';
import { SAWGRASS_Z } from '../plan/cityPlan';
import { inSawgrass, sawgrassChannels, WORLD_HALF } from '../plan/coast';
import type { RoadGraph } from '../roads/RoadGraph';
import type { Heightfield } from '../terrain/Heightfield';
import { MARSH_KINDS, MARSH_LODS, MARSH_VARIANTS, marshGeometry, type MarshKind } from './marshPlants';
import type { ShrubRequest } from './Shrubs';
import type { PalmInstance } from './Vegetation';

/** Draw distances (m): each level of detail out to its cut, culled past the last. LOD 0 casts shadows. */
const RANGE: Readonly<Record<MarshKind, { cuts: readonly number[]; shadows: boolean }>> = {
  sawgrass: { cuts: [55, 210], shadows: false },
  cattail: { cuts: [40, 140], shadows: false },
  cypress: { cuts: [170, 450, 1000], shadows: true },
  mangrove: { cuts: [110, 320, 700], shadows: true },
};
/** Spatial buckets for culling (m). */
const CELL = 64;
const CELLS = Math.ceil((WORLD_HALF * 2) / CELL) + 2;

/** Keep-clear radius around places that will get buildings (m beyond their radius). */
const CLEARINGS: ReadonlyArray<readonly [number, number, number]> = [
  [300, 560, 36], [600, 640, 30], [100, 530, 30], [750, 620, 30],
];

interface KindData {
  x: number[];
  y: number[];
  z: number[];
  yaw: number[];
  s: number[];
  sy: number[];
  /** Thinning order 0–1: lower values survive lower effects density. */
  keep: number[];
}

export interface MarshPlan {
  readonly plants: Readonly<Record<MarshKind, KindData>>;
  /** Cabbage palms on the hammocks (added to the palm field). */
  readonly palms: PalmInstance[];
  /** Live oaks on the hammocks (added to the shrub field). */
  readonly shrubs: ShrubRequest[];
  /** Trunks cars and people stop at: x, z, radius, height. */
  readonly trunks: Array<readonly [number, number, number, number]>;
}

/** A coarse grid marking ground within `clear` metres of a road centreline. */
class RoadMask {
  private readonly cells: Uint8Array;
  private readonly x0 = -WORLD_HALF;
  private readonly z0 = SAWGRASS_Z - 40;
  private readonly res = 4;
  private readonly w: number;
  private readonly h: number;

  constructor(graph: RoadGraph, clear: number) {
    this.w = Math.ceil((WORLD_HALF * 2) / this.res);
    this.h = Math.ceil((WORLD_HALF - this.z0) / this.res);
    this.cells = new Uint8Array(this.w * this.h);
    for (const e of graph.edges) {
      const pts = e.points;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i]!, b = pts[i + 1]!;
        if (Math.max(a[1], b[1]) < this.z0 - clear) continue;
        this.stamp(a, b, clear);
      }
    }
  }

  private stamp(a: P2, b: P2, clear: number): void {
    const minX = Math.min(a[0], b[0]) - clear, maxX = Math.max(a[0], b[0]) + clear;
    const minZ = Math.min(a[1], b[1]) - clear, maxZ = Math.max(a[1], b[1]) + clear;
    const i0 = Math.max(0, Math.floor((minX - this.x0) / this.res)), i1 = Math.min(this.w - 1, Math.floor((maxX - this.x0) / this.res));
    const j0 = Math.max(0, Math.floor((minZ - this.z0) / this.res)), j1 = Math.min(this.h - 1, Math.floor((maxZ - this.z0) / this.res));
    const seg: P2[] = [a, b];
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const cx = this.x0 + (i + 0.5) * this.res, cz = this.z0 + (j + 0.5) * this.res;
        if (distToPolyline(cx, cz, seg) < clear) this.cells[j * this.w + i] = 1;
      }
    }
  }

  blocked(x: number, z: number): boolean {
    const i = Math.floor((x - this.x0) / this.res), j = Math.floor((z - this.z0) / this.res);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false;
    return this.cells[j * this.w + i] === 1;
  }
}

function emptyKind(): KindData {
  return { x: [], y: [], z: [], yaw: [], s: [], sy: [], keep: [] };
}

/**
 * Plant the Sawgrass. Sawgrass stands thick along the trail and thins into the distance (the
 * marsh colour carries the far field); cattails crowd the channel banks; red mangroves fringe the
 * channels; bald cypress grow in domes, tallest in the middle; cabbage palms and live oaks crown the
 * dry hammocks. Roads and the places waiting for buildings stay clear.
 */
export function planMarsh(hf: Heightfield, graph: RoadGraph, seed: number): MarshPlan {
  const rng = new Rng(seed);
  const grassMask = new RoadMask(graph, 9);
  const treeMask = new RoadMask(graph, 15);
  const plants: Record<MarshKind, KindData> = { sawgrass: emptyKind(), cattail: emptyKind(), cypress: emptyKind(), mangrove: emptyKind() };
  const palms: PalmInstance[] = [];
  const shrubs: ShrubRequest[] = [];
  const trunks: Array<readonly [number, number, number, number]> = [];
  const zTop = SAWGRASS_Z + 10;
  const cleared = (x: number, z: number, pad: number) => CLEARINGS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
  const marsh = (x: number, z: number) => z > zTop && inSawgrass(x, z + 20) && hf.heightAt(x, z) > -0.9;
  const add = (kind: MarshKind, x: number, z: number, s: number, sy: number) => {
    const k = plants[kind];
    k.x.push(x);
    k.y.push(Math.max(hf.heightAt(x, z), -0.6));
    k.z.push(z);
    k.yaw.push(rng.range(0, Math.PI * 2));
    k.s.push(s);
    k.sy.push(sy);
    k.keep.push(rng.next());
  };

  // Sawgrass: a jittered grid, dense near the trail where it is seen up close.
  const xMin = -760, xMax = WORLD_HALF - 8;
  for (let z = zTop; z < WORLD_HALF - 8;) {
    const near = z - SAWGRASS_Z;
    const step = near < 60 ? 2.4 : near < 150 ? 4.2 : near < 420 ? 6.5 : 11;
    for (let x = xMin; x < xMax; x += step) {
      const px = x + rng.range(-0.45, 0.45) * step, pz = z + rng.range(-0.45, 0.45) * step;
      if (!marsh(px, pz) || grassMask.blocked(px, pz) || cleared(px, pz, 0)) continue;
      const depth = hf.depthAt(px, pz);
      if (depth > 0.35) continue;
      // Meadows and gaps: the stand breaks up into patches with open water-mud between.
      const patch = fbm2(px * 0.018, pz * 0.018, 3, 4242);
      if (patch < 0.34 && rng.next() < 0.65) continue;
      const s = rng.range(0.85, 1.4) * (0.8 + patch * 0.5);
      add('sawgrass', px, pz, s, s * rng.range(0.85, 1.2));
    }
    z += step;
  }

  // Banks: cattails and the mangrove fringe where marsh meets channel.
  for (let z = zTop; z < WORLD_HALF - 8; z += 5) {
    for (let x = xMin; x < xMax; x += 5) {
      const px = x + rng.range(-2, 2), pz = z + rng.range(-2, 2);
      if (!inSawgrass(px, pz) || pz < zTop + 6 || cleared(px, pz, 4)) continue;
      const sd = hf.coastAt(px, pz);
      if (sd < -3.5 || sd > 3) continue;
      if (rng.next() < 0.34 && !treeMask.blocked(px, pz)) {
        const s = rng.range(0.8, 1.25);
        add('mangrove', px, pz, s, s * rng.range(0.9, 1.15));
        trunks.push([px, pz, 1.1 * s, 3]);
      } else if (sd > -1.2 && rng.next() < 0.3 && !grassMask.blocked(px, pz)) {
        const s = rng.range(0.8, 1.15);
        add('cattail', px, pz, s, s);
      }
    }
  }

  // Cypress domes: clusters on a jittered grid, tallest in the middle, standing in shallow water.
  for (let cz = zTop + 70; cz < WORLD_HALF - 40; cz += 150) {
    for (let cx = xMin + 60; cx < xMax - 40; cx += 150) {
      const dx = cx + rng.range(-55, 55), dz = cz + rng.range(-55, 55);
      if (!inSawgrass(dx, dz) || treeMask.blocked(dx, dz) || cleared(dx, dz, 30) || rng.next() < 0.22) continue;
      const radius = rng.range(16, 42);
      const n = Math.round(radius * rng.range(0.7, 1));
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * radius;
        const px = dx + Math.cos(a) * r, pz = dz + Math.sin(a) * r;
        if (!inSawgrass(px, pz) || pz < zTop + 25 || treeMask.blocked(px, pz) || cleared(px, pz, 10) || hf.depthAt(px, pz) > 1.4) continue;
        const dome = 1 - (r / radius) ** 2 * 0.6;
        const s = rng.range(0.85, 1.1) * dome;
        add('cypress', px, pz, s, s * rng.range(0.9, 1.15));
        trunks.push([px, pz, 0.55 * s, 6]);
      }
    }
  }

  // Hammocks: dry islands of cabbage palm and live oak.
  for (let cz = zTop + 120; cz < WORLD_HALF - 60; cz += 230) {
    for (let cx = xMin + 90; cx < xMax - 60; cx += 230) {
      const hx = cx + rng.range(-80, 80), hz = cz + rng.range(-80, 80);
      if (!inSawgrass(hx, hz) || treeMask.blocked(hx, hz) || cleared(hx, hz, 30) || sawgrassChannels(hx, hz) < 0.5) continue;
      const n = rng.int(4, 9);
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), r = rng.range(0, 22);
        const px = hx + Math.cos(a) * r, pz = hz + Math.sin(a) * r;
        if (hf.heightAt(px, pz) < 0.05 || treeMask.blocked(px, pz)) continue;
        const y = hf.heightAt(px, pz);
        if (i % 3 === 2) {
          const s = rng.range(0.85, 1.2);
          shrubs.push({ kind: 'oak', x: px, y, z: pz, yaw: rng.range(0, Math.PI * 2), sx: s, sy: s * rng.range(0.85, 1.1), sz: s });
          trunks.push([px, pz, 0.5 * s, 3]);
        } else {
          palms.push({ species: 'sabal', variant: rng.int(0, 2), x: px, y, z: pz, yaw: rng.range(0, Math.PI * 2), scale: rng.range(0.85, 1.25) });
        }
      }
    }
  }
  return { plants, palms, shrubs, trunks };
}

const _m = new Matrix4();
const _q = new Quaternion();
const _s = new Vector3();
const _p = new Vector3();
const _up = new Vector3(0, 1, 0);
const _fwd = new Vector3();

/**
 * The Sawgrass drawn: one instanced mesh per kind, variant and level of detail, refilled from
 * spatial buckets when the camera moves or turns. Grass thins with the effects density.
 */
export class MarshField {
  readonly group = new Group();
  readonly material: Material;
  /** Effects density from the quality profile (0–1): thins the grass and cattails. */
  density = 1;
  /** Draw-distance scale from the quality profile (0.5–1): grass in full, trees by half as much. */
  reach = 1;
  private readonly meshes: Array<Array<Array<InstancedMesh | null>>> = [];
  private readonly buckets: Array<Map<number, Int32Array>> = [];
  private readonly lastCam = new Vector3(Infinity, 0, 0);
  private lastYaw = Infinity;
  private lastDensity = -1;
  private lastReach = -1;
  private timer = 0;

  constructor(kit: MaterialKit, private readonly plan: MarshPlan) {
    this.group.name = 'marsh';
    this.material = kit.standard({ vertexColors: true, surfAttr: true, wind: 'grass', rim: 0.3, translucency: 0.55, side: DoubleSide, roughness: 1, metalness: 0 });
    MARSH_KINDS.forEach((kind, ki) => {
      const data = plan.plants[kind];
      const lists = new Map<number, number[]>();
      for (let i = 0; i < data.x.length; i++) {
        const key = cellKey(data.x[i]!, data.z[i]!);
        let l = lists.get(key);
        if (!l) lists.set(key, (l = []));
        l.push(i);
      }
      const bucket = new Map<number, Int32Array>();
      for (const [k, l] of lists) bucket.set(k, Int32Array.from(l));
      this.buckets[ki] = bucket;
      const perVariant = Math.ceil(data.x.length / MARSH_VARIANTS) + 1;
      this.meshes[ki] = [];
      for (let v = 0; v < MARSH_VARIANTS; v++) {
        this.meshes[ki]![v] = [];
        for (let l = 0; l < MARSH_LODS[kind]; l++) {
          if (data.x.length === 0) {
            this.meshes[ki]![v]![l] = null;
            continue;
          }
          const mesh = new InstancedMesh(marshGeometry(kind, v, l), this.material, perVariant);
          mesh.count = 0;
          mesh.frustumCulled = false;
          mesh.castShadow = RANGE[kind].shadows && l === 0;
          mesh.receiveShadow = true;
          mesh.layers.set(LAYER_REFLECTED);
          mesh.name = `marsh-${kind}-${v}-${l}`;
          this.meshes[ki]![v]![l] = mesh;
          this.group.add(mesh);
        }
      }
    });
  }

  /** How far sawgrass is drawn at the current reach (m). */
  get grassFar(): number {
    const c = RANGE.sawgrass.cuts;
    return c[c.length - 1]! * this.reach;
  }

  /** Instances and triangles drawn last update (for stats). */
  get drawn(): { instances: number; triangles: number } {
    let instances = 0, triangles = 0;
    for (const byVar of this.meshes) {
      for (const byLod of byVar) {
        for (const m of byLod) {
          if (!m) continue;
          instances += m.count;
          triangles += m.count * (m.geometry.index ? m.geometry.index.count / 3 : 0);
        }
      }
    }
    return { instances, triangles };
  }

  /** Instances per kind (for stats). */
  get counts(): Record<MarshKind, number> {
    const p = this.plan.plants;
    return { sawgrass: p.sawgrass.x.length, cattail: p.cattail.x.length, cypress: p.cypress.x.length, mangrove: p.mangrove.x.length };
  }

  update(camera: PerspectiveCamera, dtReal: number, force = false): void {
    this.timer += dtReal;
    camera.getWorldDirection(_fwd);
    const yaw = Math.atan2(_fwd.x, _fwd.z);
    const moved = camera.position.distanceToSquared(this.lastCam) > 64;
    const turned = Math.abs(yaw - this.lastYaw) > 0.3;
    const thinned = this.density !== this.lastDensity || this.reach !== this.lastReach;
    if (!force && !moved && !turned && !thinned && this.timer < 0.75) return;
    this.timer = 0;
    this.lastCam.copy(camera.position);
    this.lastYaw = yaw;
    this.lastDensity = this.density;
    this.lastReach = this.reach;
    const cx = camera.position.x, cz = camera.position.z;
    const fx = _fwd.x, fz = _fwd.z;
    const fl = Math.hypot(fx, fz) || 1;
    MARSH_KINDS.forEach((kind, ki) => {
      const byVar = this.meshes[ki]!;
      for (const byLod of byVar) for (const m of byLod) if (m) m.count = 0;
      const data = this.plan.plants[kind];
      if (data.x.length === 0) return;
      const grass = kind === 'sawgrass' || kind === 'cattail';
      const scale = grass ? this.reach : 0.5 + this.reach * 0.5;
      const cuts = RANGE[kind].cuts;
      const far = cuts[cuts.length - 1]! * scale;
      const thin = grass ? clamp(this.density, 0.15, 1) : 1;
      // Grass fades out over the last stretch by thinning, so the draw edge never reads as a line.
      const fadeFrom = far * 0.72;
      const bucket = this.buckets[ki]!;
      const r = Math.ceil(far / CELL);
      const ci = Math.floor((cx + WORLD_HALF) / CELL), cj = Math.floor((cz + WORLD_HALF) / CELL);
      for (let j = Math.max(0, cj - r); j <= Math.min(CELLS - 1, cj + r); j++) {
        for (let i = Math.max(0, ci - r); i <= Math.min(CELLS - 1, ci + r); i++) {
          const list = bucket.get(j * CELLS + i);
          if (!list) continue;
          for (let n = 0; n < list.length; n++) {
            const idx = list[n]!;
            const dx = data.x[idx]! - cx, dz = data.z[idx]! - cz;
            const d = Math.hypot(dx, dz);
            if (d > far) continue;
            if (d > 40 && (dx * fx + dz * fz) / (d * fl) < -0.25) continue;
            const keep = data.keep[idx]!;
            if (keep > thin * (1 - smoothstep(fadeFrom, far, d) * 0.85)) continue;
            let lod = 0;
            while (d > cuts[lod]! * scale) lod++;
            const mesh = byVar[idx % MARSH_VARIANTS]![lod];
            if (!mesh) continue;
            _q.setFromAxisAngle(_up, data.yaw[idx]!);
            const s = data.s[idx]!;
            _s.set(s, data.sy[idx]!, s);
            _p.set(data.x[idx]!, data.y[idx]!, data.z[idx]!);
            _m.compose(_p, _q, _s);
            mesh.setMatrixAt(mesh.count++, _m);
          }
        }
      }
      for (const byLod of byVar) for (const m of byLod) if (m && m.count > 0) m.instanceMatrix.needsUpdate = true;
    });
  }

  dispose(): void {
    for (const byVar of this.meshes) for (const byLod of byVar) for (const m of byLod) m?.geometry.dispose();
  }
}

function cellKey(x: number, z: number): number {
  return Math.floor((z + WORLD_HALF) / CELL) * CELLS + Math.floor((x + WORLD_HALF) / CELL);
}

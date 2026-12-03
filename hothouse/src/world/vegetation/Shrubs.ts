import { Color, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material, type PerspectiveCamera } from 'three';
import { clamp } from '@/core/math';
import { Rng } from '@/core/rng';
import { LAYER_REFLECTED } from '@/render/layers';
import { MeshBuilder, SurfFlag } from '@/render/geo/MeshBuilder';
import type { MaterialKit } from '@/render/materials/MaterialKit';

/** Garden plants: foundation shrubs, clipped hedges, crotons, bougainvillea, sea grape and yard trees. */
export type ShrubKind = 'shrub' | 'hedge' | 'croton' | 'bougainvillea' | 'seagrape' | 'poinciana' | 'oak';
export const SHRUB_KINDS: readonly ShrubKind[] = ['shrub', 'hedge', 'croton', 'bougainvillea', 'seagrape', 'poinciana', 'oak'];
const VARIANTS = 2;
const LODS = 2;

/** One planted thing, in world space. Hedges stretch along their local X (`sx` = length). */
export interface ShrubRequest {
  kind: ShrubKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  sx: number;
  sy: number;
  sz: number;
}

/** Trees get longer draw distances and cast shadows further out. */
const TREE: Readonly<Record<ShrubKind, boolean>> = {
  shrub: false, hedge: false, croton: false, bougainvillea: false, seagrape: false, poinciana: true, oak: true,
};

const _c = new Color();
const _a = new Color();
const _b = new Color();

/**
 * A lumpy leaf mass: a UV sphere with deterministic per-vertex bumps, coloured from `base` at the
 * bottom to `tip` on top with speckles of `flower`, and wind weight rising with height.
 */
export function lump(
  b: MeshBuilder, rng: Rng, cx: number, cy: number, cz: number, r: number, sy: number, seg: number,
  base: string, tip: string, flower: string | null, flowerShare: number, plantH: number, swayMax: number,
): void {
  const ws = seg, hs = Math.max(3, Math.round(seg * 0.6));
  const start = b.vertices;
  const bumps: number[] = [];
  for (let i = 0; i < 7; i++) bumps.push(rng.range(0, Math.PI * 2));
  _a.set(base);
  _b.set(tip);
  for (let j = 0; j <= hs; j++) {
    const v = j / hs;
    const phi = v * Math.PI;
    for (let i = 0; i <= ws; i++) {
      const u = i / ws;
      const th = u * Math.PI * 2;
      const nx = Math.sin(phi) * Math.cos(th), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(th);
      const bump = 1 + 0.13 * Math.sin(th * 3 + bumps[0]!) * Math.sin(phi * 2 + bumps[1]!) + 0.08 * Math.sin(th * 5 + bumps[2]!);
      const x = cx + nx * r * bump, y = cy + ny * r * bump * sy, z = cz + nz * r * bump;
      const h = clamp(y / Math.max(plantH, 0.1), 0, 1);
      b.sway = h * swayMax;
      b.vertex(x, y, z, nx, ny / Math.max(sy, 0.3), nz, u * 4, v * 2);
      // Leaf colour: shade by height and facing, with flower speckles near the top.
      const shade = 0.78 + 0.32 * (ny * 0.5 + 0.5);
      const t = clamp(0.25 + ny * 0.55 + (rng.next() - 0.5) * 0.3, 0, 1);
      _c.copy(_a).lerp(_b, t).multiplyScalar(shade * (0.88 + rng.next() * 0.2));
      if (flower && ny > -0.1 && rng.next() < flowerShare) _c.set(flower).multiplyScalar(0.9 + rng.next() * 0.2);
      b.tintLast(_c.r, _c.g, _c.b);
    }
  }
  const row = ws + 1;
  for (let j = 0; j < hs; j++) {
    for (let i = 0; i < ws; i++) {
      const a = start + j * row + i, c = a + row;
      b.quadIdx(a, a + 1, c + 1, c);
    }
  }
}

/** Woody trunk from the ground to `top`, tapering, with no sway at the base. */
function trunk(b: MeshBuilder, x0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number, color: string): void {
  b.surface(color, 0.92, 0, 0, SurfFlag.WET);
  // Trunks stay put; only the leaf masses move in the wind.
  b.sway = 0;
  b.tube([new Vector3(x0, 0, z0), new Vector3((x0 + x1) / 2, y1 * 0.55, (z0 + z1) / 2), new Vector3(x1, y1, z1)], (t) => r0 + (r1 - r0) * t, 7);
}

/** Geometry for one kind / variant / LOD. Base at the origin. */
export function shrubGeometry(kind: ShrubKind, variant: number, lod: number): BufferGeometry {
  const rng = new Rng(`shrub-${kind}-${variant}`);
  const b = new MeshBuilder({ sway: true });
  const seg = lod === 0 ? 10 : 6;
  const leaf = (color: string) => b.surface(color, 0.95, 0, 0, SurfFlag.WET);
  switch (kind) {
    case 'shrub': {
      leaf('#4F7F3A');
      const n = lod === 0 ? rng.int(3, 5) : 2;
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(0.2, 0.45);
        const r = rng.range(0.36, 0.52);
        lump(b, rng, Math.cos(a) * d, r * 0.85, Math.sin(a) * d, r, 0.85, seg, '#2F5A2A', '#7FAE4E', null, 0, 1.0, 0.5);
      }
      break;
    }
    case 'hedge': {
      // A clipped hedge 1 m long (stretched by instance scale), 1.1 m tall, 0.8 m deep.
      leaf('#4A7A36');
      const n = lod === 0 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? 0 : -0.33 + i * 0.33;
        lump(b, rng, x, 0.55, 0, n === 1 ? 0.6 : 0.42, 1.3, seg, '#2B5226', '#6E9F45', null, 0, 1.1, 0.25);
      }
      break;
    }
    case 'croton': {
      const n = lod === 0 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(0.15, 0.3);
        const r = rng.range(0.26, 0.36);
        leaf('#B8452C');
        lump(b, rng, Math.cos(a) * d, r * 1.4, Math.sin(a) * d, r, 1.5, seg, rng.pick(['#7A2A20', '#5C6B26']), rng.pick(['#F2B33D', '#E8602C', '#D9C23A']), '#C2272D', 0.25, 1.0, 0.45);
      }
      break;
    }
    case 'bougainvillea': {
      const n = lod === 0 ? 5 : 2;
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(0.35, 0.7);
        const r = rng.range(0.45, 0.7);
        leaf('#4C7A34');
        lump(b, rng, Math.cos(a) * d, r * 1.05 + (i === 0 ? 0.3 : 0), Math.sin(a) * d, r, 0.9, seg, '#2F5528', '#5E8C3A', variant === 0 ? '#E0338E' : '#F26AB4', 0.55, 1.8, 0.55);
      }
      break;
    }
    case 'seagrape': {
      trunk(b, 0, 0, rng.range(-0.2, 0.2), 1.1, rng.range(-0.2, 0.2), 0.12, 0.07, '#7A6250');
      const n = lod === 0 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(0.4, 0.8);
        const r = rng.range(0.6, 0.85);
        leaf('#6E8F3E');
        lump(b, rng, Math.cos(a) * d, 1.4 + rng.range(0, 0.6), Math.sin(a) * d, r, 0.85, seg, '#3F5E28', '#9BB25A', '#A8462E', 0.06, 2.6, 0.45);
      }
      break;
    }
    case 'poinciana': {
      // Royal poinciana: a short trunk, spreading limbs and a wide umbrella of red-orange flowers.
      const lean = rng.range(-0.4, 0.4);
      trunk(b, 0, 0, lean, 2.6, lean * 0.5, 0.24, 0.16, '#8A7666');
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + rng.range(-0.4, 0.4);
        b.surface('#8A7666', 0.92, 0, 0, SurfFlag.WET);
        b.sway = 0.1;
        b.tube([new Vector3(lean, 2.5, lean * 0.5), new Vector3(lean + Math.cos(a) * 1.6, 3.6, lean * 0.5 + Math.sin(a) * 1.6)], 0.09, 6);
      }
      const n = lod === 0 ? 7 : 3;
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(1.2, 2.4);
        const r = rng.range(1.2, 1.7);
        leaf('#4E7A32');
        lump(b, rng, lean + Math.cos(a) * d, 4.0 + rng.range(-0.2, 0.4), lean * 0.5 + Math.sin(a) * d, r, 0.48, seg, '#2F5426', '#6A9A3C', variant === 0 ? '#E8452C' : '#F0662E', 0.45, 5.0, 0.4);
      }
      break;
    }
    case 'oak': {
      // Live oak: a thick trunk, low heavy limbs and a broad dark canopy.
      trunk(b, 0, 0, rng.range(-0.3, 0.3), 3.0, rng.range(-0.3, 0.3), 0.42, 0.28, '#5E5046');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rng.range(-0.3, 0.3);
        b.surface('#5E5046', 0.92, 0, 0, SurfFlag.WET);
        b.sway = 0.08;
        b.tube([new Vector3(0, 2.6, 0), new Vector3(Math.cos(a) * 2.2, 3.9, Math.sin(a) * 2.2), new Vector3(Math.cos(a) * 3.2, 4.3, Math.sin(a) * 3.2)], 0.14, 6);
      }
      const n = lod === 0 ? 9 : 4;
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(1.4, 3.0);
        const r = rng.range(1.5, 2.1);
        leaf('#38582C');
        lump(b, rng, Math.cos(a) * d, 5.0 + rng.range(-0.4, 0.8), Math.sin(a) * d, r, 0.6, seg, '#22381F', '#56803A', null, 0, 6.5, 0.3);
      }
      break;
    }
  }
  return b.build();
}

const _m = new Matrix4();
const _q = new Quaternion();
const _s = new Vector3();
const _p = new Vector3();
const _up = new Vector3(0, 1, 0);
const _fwd = new Vector3();

/**
 * Instanced garden plants with two levels of detail and distance culling, re-bucketed when the
 * camera moves (like the palms). Shrubs are drawn to ~240 m, trees much further.
 */
export class ShrubField {
  readonly group = new Group();
  readonly material: Material;
  private readonly meshes: Array<Array<Array<InstancedMesh | null>>> = [];
  private readonly lastCam = new Vector3(Infinity, 0, 0);
  private lastYaw = Infinity;
  private timer = 0;

  constructor(kit: MaterialKit, readonly instances: readonly ShrubRequest[]) {
    this.group.name = 'shrubs';
    this.material = kit.standard({ vertexColors: true, surfAttr: true, wind: 'foliage', rim: 0.32, roughness: 1, metalness: 0 });
    const counts = new Map<string, number>();
    instances.forEach((p, i) => {
      const k = `${p.kind}|${i % VARIANTS}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });
    SHRUB_KINDS.forEach((kind, ki) => {
      this.meshes[ki] = [];
      for (let v = 0; v < VARIANTS; v++) {
        this.meshes[ki]![v] = [];
        const cap = counts.get(`${kind}|${v}`) ?? 0;
        for (let l = 0; l < LODS; l++) {
          if (cap === 0) {
            this.meshes[ki]![v]![l] = null;
            continue;
          }
          const mesh = new InstancedMesh(shrubGeometry(kind, v, l), this.material, cap);
          mesh.count = 0;
          mesh.frustumCulled = false;
          mesh.castShadow = l === 0;
          mesh.receiveShadow = true;
          mesh.layers.set(LAYER_REFLECTED);
          mesh.name = `shrub-${kind}-${v}-${l}`;
          this.meshes[ki]![v]![l] = mesh;
          this.group.add(mesh);
        }
      }
    });
  }

  update(camera: PerspectiveCamera, dtReal: number, force = false): void {
    this.timer += dtReal;
    camera.getWorldDirection(_fwd);
    const yaw = Math.atan2(_fwd.x, _fwd.z);
    const moved = camera.position.distanceToSquared(this.lastCam) > 100;
    const turned = Math.abs(yaw - this.lastYaw) > 0.35;
    if (!force && !moved && !turned && this.timer < 0.75) return;
    this.timer = 0;
    this.lastCam.copy(camera.position);
    this.lastYaw = yaw;
    for (const byKind of this.meshes) for (const byVar of byKind) for (const m of byVar) if (m) m.count = 0;
    const cx = camera.position.x, cz = camera.position.z;
    for (let i = 0; i < this.instances.length; i++) {
      const p = this.instances[i]!;
      const tree = TREE[p.kind];
      const near = tree ? 140 : 70, far = tree ? 700 : 240;
      const dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d > far) continue;
      if (d > 50 && (dx * _fwd.x + dz * _fwd.z) / d < -0.3) continue;
      const lod = d < near ? 0 : 1;
      const mesh = this.meshes[SHRUB_KINDS.indexOf(p.kind)]![i % VARIANTS]![lod];
      if (!mesh) continue;
      _q.setFromAxisAngle(_up, p.yaw);
      _s.set(p.sx, p.sy, p.sz);
      _p.set(p.x, p.y, p.z);
      _m.compose(_p, _q, _s);
      mesh.setMatrixAt(mesh.count++, _m);
    }
    for (const byKind of this.meshes) for (const byVar of byKind) for (const m of byVar) if (m && m.count > 0) m.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    for (const byKind of this.meshes) for (const byVar of byKind) for (const m of byVar) m?.geometry.dispose();
  }
}

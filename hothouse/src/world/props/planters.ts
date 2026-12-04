import { Rng } from '@/core/rng';
import { SurfFlag } from '@/render/geo/MeshBuilder';
import type { ChunkGrid, TrimeshAccumulator } from '../ChunkGrid';
import { centroid } from '../geom';
import { PLACE_SPOTS } from '../places';
import { WALK_Y, type Block, type MedianLine } from '../roads/RoadMesher';
import type { ShrubKind, ShrubRequest } from '../vegetation/Shrubs';
import { addBoxCollider } from './solids';

/** Something a planter must keep clear of (a palm, a pole). */
export interface Obstacle {
  readonly x: number;
  readonly z: number;
}

const SPOTS = Object.values(PLACE_SPOTS);

/**
 * Concrete planters along the Strand's and Deco Row's sidewalks, a croton or clipped hedge in
 * each, clear of palms, poles, crossings and the places people meet at. Solid to cars and people.
 */
export function placeSidewalkPlanters(blocks: readonly Block[], avoid: readonly Obstacle[], grid: ChunkGrid, col: TrimeshAccumulator, shrubs: ShrubRequest[], seed: number): number {
  const rng = new Rng(seed);
  const cell = 24;
  const buckets = new Map<string, Obstacle[]>();
  for (const o of avoid) {
    const k = `${Math.floor(o.x / cell)},${Math.floor(o.z / cell)}`;
    const list = buckets.get(k);
    if (list) list.push(o);
    else buckets.set(k, [o]);
  }
  const clear = (x: number, z: number, r: number): boolean => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const o of buckets.get(`${cx + i},${cz + j}`) ?? []) if (Math.hypot(o.x - x, o.z - z) < r) return false;
    }
    return !SPOTS.some((p) => Math.hypot(p.x - x, p.z - z) < 12);
  };
  let placed = 0;
  for (const block of blocks) {
    if (block.district !== 'strand' && block.district !== 'deco') continue;
    const [bx, bz] = centroid(block.curb);
    const ring = block.curb;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i]!, [cx, cz] = ring[(i + 1) % ring.length]!;
      const len = Math.hypot(cx - ax, cz - az);
      if (len < 40) continue;
      const ux = (cx - ax) / len, uz = (cz - az) / len;
      // Inward normal: the side the block's centre is on.
      let nx = -uz, nz = ux;
      if ((bx - ax) * nx + (bz - az) * nz < 0) { nx = -nx; nz = -nz; }
      const yaw = Math.atan2(-uz, ux);
      for (let s = 16 + rng.range(0, 8); s < len - 16; s += rng.range(26, 34)) {
        const x = ax + ux * s + nx * 1.15, z = az + uz * s + nz * 1.15;
        if (!clear(x, z, 3.2)) continue;
        const b = grid.at(x, z, 'city');
        b.pushTRS(x, WALK_Y, z, yaw);
        b.surface(rng.pick(['#E8DDD0', '#D9CFC4', '#F2E6D6', '#F07C68']), 0.85, 0, 0, SurfFlag.WET).noWindows();
        b.boxOn(0, 0, 0, 2.4, 0.55, 0.9);
        b.surface('#E9E2D6', 0.8, 0, 0, SurfFlag.WET);
        b.boxOn(0, 0.55, 0, 2.5, 0.06, 1.0);
        b.surface('#5B4A3A', 0.95, 0, 0, 0);
        b.boxOn(0, 0.58, 0, 2.2, 0.03, 0.7);
        b.pop();
        addBoxCollider(col, x, WALK_Y + 0.3, z, 1.25, 0.3, 0.5, yaw);
        const kind: ShrubKind = rng.weighted([['hedge', 3], ['croton', 2], ['bougainvillea', 1.5]] as const, ([, w]) => w)![0];
        if (kind === 'hedge') shrubs.push({ kind, x, y: WALK_Y + 0.6, z, yaw, sx: 2.1, sy: rng.range(0.6, 0.8), sz: 0.7 });
        else for (const o of [-0.6, 0.6]) shrubs.push({ kind, x: x + ux * o, y: WALK_Y + 0.6, z: z + uz * o, yaw: rng.range(0, 6.28), sx: 0.7, sy: 0.75, sz: 0.7 });
        placed++;
      }
    }
  }
  return placed;
}

/** Low shrubs under the royal palms on Halcyon Boulevard's median through the Flats. */
export function plantFlatsMedians(medians: readonly MedianLine[], shrubs: ShrubRequest[], seed: number): number {
  const rng = new Rng(seed);
  let planted = 0;
  for (const m of medians) {
    if (m.width < 2.5) continue;
    const pts = m.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i]!, [cx, cz] = pts[i + 1]!;
      const len = Math.hypot(cx - ax, cz - az);
      if (len < 1) continue;
      const ux = (cx - ax) / len, uz = (cz - az) / len;
      for (let s = rng.range(1, 3); s < len - 1; s += rng.range(4.5, 6.5)) {
        const x = ax + ux * s, z = az + uz * s;
        if (x < -110 || x > 990 || z < -20 || z > 480) continue;
        const kind = rng.weighted([['croton', 3], ['shrub', 2], ['bougainvillea', 2]] as const, ([, w]) => w)![0];
        shrubs.push({ kind, x, y: WALK_Y + 0.05, z, yaw: rng.range(0, 6.28), sx: rng.range(0.75, 1.0), sy: rng.range(0.6, 0.85), sz: rng.range(0.75, 1.0) });
        planted++;
      }
    }
  }
  return planted;
}

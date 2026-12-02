import type { PhysicsWorld } from '@/physics';
import { SurfFlag } from '@/render/geo/MeshBuilder';
import type { ChunkGrid, TrimeshAccumulator } from '../ChunkGrid';
import type { SignRequest } from '../buildings/kit';
import type { SoundWall } from '../buildings/flatsLots';
import type { Interiors } from '../interiors';
import type { GlowCard } from '../props/streetProps';
import { addBoxCollider } from '../props/solids';
import { WALK_Y } from '../roads/RoadMesher';
import type { ShrubRequest } from '../vegetation/Shrubs';
import { siteOutput } from './flatsKit';
import { buildFlatsParks } from './flatsParks';
import { buildFlatsShops } from './flatsShops';

export interface FlatsLandmarks {
  signs: SignRequest[];
  shrubs: ShrubRequest[];
  glows: GlowCard[];
}

/**
 * Palmetto Flats' landmarks: the plaza, the garden centre and the bodega (both walk-in), the dead
 * mall's car park, the park, mini golf and the corner businesses. Walls and masses become box
 * colliders, small solids join the city trimesh, rooms register with the interiors.
 */
export function buildFlatsLandmarks(grid: ChunkGrid, col: TrimeshAccumulator, physics: PhysicsWorld, interiors: Interiors): FlatsLandmarks {
  const out = siteOutput();
  buildFlatsShops(grid, out);
  buildFlatsParks(grid, out);
  for (const bx of out.boxes) physics.addStaticBox(bx.x, bx.y, bx.z, bx.hx, bx.hy, bx.hz, bx.yaw);
  for (const s of out.solids) addBoxCollider(col, s.x, s.y, s.z, s.hx, s.hy, s.hz, s.yaw);
  for (const r of out.rooms) interiors.add(r);
  return { signs: out.signs, shrubs: out.shrubs, glows: out.glows };
}

/** Stucco sound walls where Flats back yards meet Route 9, with a hedge on the highway side. */
export function buildSoundWalls(grid: ChunkGrid, col: TrimeshAccumulator, walls: readonly SoundWall[], shrubs: ShrubRequest[]): void {
  const H = 3.2, T = 0.32;
  for (const w of walls) {
    const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
    if (len < 4) continue;
    const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
    const yaw = Math.atan2(-(w.z1 - w.z0), w.x1 - w.x0);
    const b = grid.at(cx, cz, 'city');
    b.pushTRS(cx, WALK_Y, cz, yaw);
    b.surface('#E2D8CA', 0.9, 0, 0, SurfFlag.WET).noWindows();
    b.boxOn(0, 0, 0, len, H, T);
    b.surface('#F4F0E8', 0.75, 0, 0, SurfFlag.WET);
    b.boxOn(0, H, 0, len + 0.1, 0.12, T + 0.12);
    // Pilasters every 6 m break up the run.
    b.surface('#D8CDBE', 0.88, 0, 0, SurfFlag.WET);
    for (let x = -len / 2; x <= len / 2 + 0.01; x += 6) b.boxOn(x, 0, 0, 0.45, H + 0.2, T + 0.2);
    b.pop();
    addBoxCollider(col, cx, WALK_Y + H / 2, cz, len / 2, H / 2, T / 2 + 0.05, yaw);
    // A hedge along the highway face.
    const hx = cx + w.nx * 1.1, hz = cz + w.nz * 1.1;
    shrubs.push({ kind: 'hedge', x: hx, y: WALK_Y, z: hz, yaw, sx: len - 2, sy: 1.3, sz: 1.1 });
  }
}

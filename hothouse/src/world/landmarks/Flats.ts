import { SurfFlag } from '@/render/geo/MeshBuilder';
import type { ChunkGrid, TrimeshAccumulator } from '../ChunkGrid';
import type { SoundWall } from '../buildings/flatsLots';
import { addBoxCollider } from '../props/solids';
import { WALK_Y } from '../roads/RoadMesher';
import type { ShrubRequest } from '../vegetation/Shrubs';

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

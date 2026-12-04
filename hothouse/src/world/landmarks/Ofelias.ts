import { BufferGeometry, Mesh, Vector3, type Material } from 'three';
import { MeshBuilder, SurfFlag, WinStyle } from '@/render/geo/MeshBuilder';
import type { MaterialKit } from '@/render/materials/MaterialKit';
import { LAYER_REFLECTED } from '@/render/layers';
import type { PhysicsWorld } from '@/physics';
import type { ChunkGrid, TrimeshAccumulator } from '../ChunkGrid';
import type { Interiors } from '../interiors';
import type { SignRequest } from '../buildings/kit';
import type { GlowCard } from '../props/streetProps';
import { ROAD_Y } from '../roads/RoadMesher';

/**
 * Ofelia's Plants & Bait: the inherited nursery on Sawgrass Trail. A sun-faded shop faces the
 * trail; behind it the grow wing holds the property's Build Mode grid: a dusty glass greenhouse
 * (grid x 0–5), a divider with a doorway (x 6) and the back room (x 7–9). Grid cells are 1 m;
 * grid x runs north (−Z) from the shop's back door, grid y runs east (+X).
 */

/** Block ground level (lots sit on the raised block slab) and the floor inside. */
const GROUND = ROAD_Y + 0.15;
export const OFELIAS_FLOOR = GROUND + 0.2;

const SHOP = { x0: 848, x1: 866, z0: 444, z1: 452, h: 3.3 };
const WING = { x0: 854, x1: 860, z0: 434, z1: 444 };
const GLASS_Z = 438;
const DIVIDER_Z = 437.5;
const EAVE = 2.6;
const RIDGE = 4.1;

export const OFELIAS = {
  /** World position of the grid's (0, 0) corner; cells run −Z (grid x) and +X (grid y). */
  grid: { x0: WING.x0, z0: WING.z1, w: 10, h: 6 },
  floor: OFELIAS_FLOOR,
  shopDoor: { x: 857, z: SHOP.z1 },
  /** Where the player starts a new game: in the greenhouse, facing the ripe plant. */
  spawn: { x: 855.9, z: 442.5, yaw: Math.PI / 2 },
  /** The Gator's spot in the gravel yard, nose west toward the sunset drive. */
  gator: { x: 878, z: 459, yaw: Math.PI / 2 },
  counter: { x: 852, z: 447.2, yaw: Math.PI },
} as const;

/** Centre of grid cell (gx, gy) in world space (feet at the floor). */
export function ofeliasCell(gx: number, gy: number, out: Vector3): Vector3 {
  return out.set(OFELIAS.grid.x0 + gy + 0.5, OFELIAS_FLOOR, OFELIAS.grid.z0 - (gx + 0.5));
}

export interface OfeliasBuild {
  signs: SignRequest[];
  glows: GlowCard[];
  /** The greenhouse and window glass: translucent, casts no shadow so the sun streams in. */
  glass: Mesh;
  materials: Material[];
}

/** Build the property's static shell, props, colliders and interior volumes. */
export function buildOfelias(grid: ChunkGrid, col: TrimeshAccumulator, physics: PhysicsWorld, kit: MaterialKit, interiors: Interiors): OfeliasBuild {
  const signs: SignRequest[] = [];
  const glows: GlowCard[] = [];
  const glassB = new MeshBuilder();
  const wall = (b: MeshBuilder, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, collide = true) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = Math.abs(x1 - x0), sz = Math.abs(z1 - z0);
    b.box(cx, (y0 + y1) / 2, cz, sx, y1 - y0, sz);
    if (collide) physics.addStaticBox(cx, (y0 + y1) / 2, cz, sx / 2, (y1 - y0) / 2, sz / 2, 0);
  };

  // ── yard ────────────────────────────────────────────────────────────────
  {
    const b = grid.at(865, 458, 'city');
    // Crunchy gravel apron from the trail to the porch, and a worn path to the side gate.
    b.surface('#B7A48A', 0.97, 0, 0, SurfFlag.WET).windows(1, 1, WinStyle.GRAVEL, 11);
    b.quad([836, GROUND + 0.012, 465], [892, GROUND + 0.012, 465], [892, GROUND + 0.012, 452.2], [836, GROUND + 0.012, 452.2]);
    b.noWindows();
    // Tufts of lawn either side of the gravel.
    b.surface('#6F8F4E', 0.95, 0, 0, SurfFlag.WET).windows(1, 1, WinStyle.LAWN, 12);
    b.quad([814, GROUND + 0.006, 452.2], [836, GROUND + 0.006, 452.2], [836, GROUND + 0.006, 430], [814, GROUND + 0.006, 430]);
    b.quad([892, GROUND + 0.006, 452.2], [930, GROUND + 0.006, 452.2], [930, GROUND + 0.006, 430], [892, GROUND + 0.006, 430]);
    b.noWindows();
    // Roadside sign: two weathered posts and a hand-painted board.
    b.surface('#7A5C44', 0.9, 0, 0, SurfFlag.WET);
    for (const x of [841.2, 846.8]) b.box(x, GROUND + 1.6, 463.2, 0.16, 3.2, 0.16);
    b.surface('#F4E7C8', 0.85, 0, 0, SurfFlag.WET);
    b.box(844, GROUND + 2.55, 463.2, 6.4, 1.7, 0.12);
    signs.push({ text: 'Ofelia’s', kind: 'painted', font: 'script', color: '#E2486F', accent: '#3E8E7E', position: new Vector3(844, GROUND + 2.95, 463.27), yaw: Math.PI, width: 5.6, height: 0.95, seed: 31 });
    signs.push({ text: 'PLANTS · LIVE BAIT', kind: 'painted', font: 'slab', color: '#2E5E52', accent: '#F4E7C8', position: new Vector3(844, GROUND + 2.12, 463.27), yaw: Math.PI, width: 5.8, height: 0.62, seed: 32 });
    physics.addStaticBox(841.2, GROUND + 1.6, 463.2, 0.08, 1.6, 0.08, 0);
    physics.addStaticBox(846.8, GROUND + 1.6, 463.2, 0.08, 1.6, 0.08, 0);
    // A rusty mailbox and its post.
    b.surface('#6B4F3A', 0.9, 0, 0, SurfFlag.WET);
    b.box(838, GROUND + 0.55, 463.8, 0.1, 1.1, 0.1);
    b.surface('#5E8C9A', 0.6, 0.4, 0, SurfFlag.WET);
    b.box(838, GROUND + 1.2, 463.8, 0.26, 0.24, 0.48);
    // Chain-link side fence enclosing the back lot.
    b.surface('#A9B0B5', 0.5, 0.7, 0, SurfFlag.WET);
    for (let x = 866.5; x <= 892; x += 2.5) b.box(x, GROUND + 0.9, 452, 0.06, 1.8, 0.06);
    b.box(879.25, GROUND + 1.78, 452, 25.5, 0.05, 0.05);
    for (let z = 452; z >= 430; z -= 2.5) b.box(892, GROUND + 0.9, z, 0.06, 1.8, 0.06);
    b.box(892, GROUND + 1.78, 441, 0.05, 0.05, 22);
    glassB.surface('#C9D2D6', 0.6, 0.6, 0, 0);
    glassB.box(879.25, GROUND + 0.9, 452, 25.4, 1.7, 0.02);
    glassB.box(892, GROUND + 0.9, 441, 0.02, 1.7, 21.9);
    physics.addStaticBox(879.25, GROUND + 0.9, 452, 12.75, 0.9, 0.05, 0);
    physics.addStaticBox(892, GROUND + 0.9, 441, 0.05, 0.9, 11, 0);
  }

  // ── the shop ────────────────────────────────────────────────────────────
  {
    const b = grid.at(857, 448, 'city');
    const F = OFELIAS_FLOOR, H = SHOP.h;
    // Floor slab with a step up from the yard, checkerboard tile inside.
    b.surface('#C9BBA6', 0.9, 0, 0, 0);
    b.box(857, (GROUND + F) / 2, 448, 18.4, F - GROUND, 8.4);
    b.surface('#E9E2D2', 0.55, 0, 0, 0).windows(1, 1, WinStyle.PAVERS, 7);
    b.quad([SHOP.x0, F + 0.004, SHOP.z1], [SHOP.x1, F + 0.004, SHOP.z1], [SHOP.x1, F + 0.004, SHOP.z0], [SHOP.x0, F + 0.004, SHOP.z0]);
    b.noWindows();
    col.addQuad([SHOP.x0 - 0.2, F, SHOP.z1 + 3.2], [SHOP.x1 + 0.2, F, SHOP.z1 + 3.2], [SHOP.x1 + 0.2, F, SHOP.z0 - 0.2], [SHOP.x0 - 0.2, F, SHOP.z0 - 0.2]);
    // Sun-faded mint stucco walls; the front has a double door and two storefront windows.
    b.surface('#A9D8C6', 0.92, 0, 0, SurfFlag.WET);
    const t = 0.2;
    // Front (z1) in pieces around the door and windows.
    const yW0 = F + 0.9, yW1 = F + 2.45, yD1 = F + 2.35;
    wall(b, SHOP.x0, SHOP.z1 - t, 849.5, SHOP.z1, F, F + H);
    wall(b, 849.5, SHOP.z1 - t, 854.5, SHOP.z1, F, yW0);
    wall(b, 849.5, SHOP.z1 - t, 854.5, SHOP.z1, yW1, F + H, false);
    wall(b, 854.5, SHOP.z1 - t, 856, SHOP.z1, F, F + H);
    wall(b, 856, SHOP.z1 - t, 858, SHOP.z1, yD1, F + H, false);
    wall(b, 858, SHOP.z1 - t, 859.5, SHOP.z1, F, F + H);
    wall(b, 859.5, SHOP.z1 - t, 864.5, SHOP.z1, F, yW0);
    wall(b, 859.5, SHOP.z1 - t, 864.5, SHOP.z1, yW1, F + H, false);
    wall(b, 864.5, SHOP.z1 - t, SHOP.x1, SHOP.z1, F, F + H);
    // Window glass (collides so nobody walks through it).
    for (const [x0, x1] of [[849.5, 854.5], [859.5, 864.5]] as const) {
      glassB.surface('#9FB7BC', 0.08, 0, 0, SurfFlag.GLASS);
      glassB.box((x0 + x1) / 2, (yW0 + yW1) / 2, SHOP.z1 - 0.1, x1 - x0, yW1 - yW0, 0.03);
      physics.addStaticBox((x0 + x1) / 2, (yW0 + yW1) / 2, SHOP.z1 - 0.1, (x1 - x0) / 2, (yW1 - yW0) / 2, 0.05, 0);
    }
    // Sides and back; the back has the doorway into the greenhouse (grid door cells).
    wall(b, SHOP.x0, SHOP.z0, SHOP.x0 + t, SHOP.z1, F, F + H);
    wall(b, SHOP.x1 - t, SHOP.z0, SHOP.x1, SHOP.z1, F, F + H);
    wall(b, SHOP.x0, SHOP.z0, 856, SHOP.z0 + t, F, F + H);
    wall(b, 858, SHOP.z0, SHOP.x1, SHOP.z0 + t, F, F + H);
    wall(b, 856, SHOP.z0, 858, SHOP.z0 + t, yD1, F + H, false);
    // Inside: cream plaster over cedar wainscot with a chair rail, softly lit (baked warmth).
    const gapsFront: Gap[] = [[849.5, 854.5, yW0, yW1], [856, 858, F, yD1], [859.5, 864.5, yW0, yW1]];
    const gapsBack: Gap[] = [[856, 858, F, yD1]];
    interiorFace(b, 'z', SHOP.z1 - t - 0.006, SHOP.x0 + t, SHOP.x1 - t, F, F + H, -1, gapsFront);
    interiorFace(b, 'z', SHOP.z0 + t + 0.006, SHOP.x0 + t, SHOP.x1 - t, F, F + H, 1, gapsBack);
    interiorFace(b, 'x', SHOP.x0 + t + 0.006, SHOP.z0 + t, SHOP.z1 - t, F, F + H, 1, []);
    interiorFace(b, 'x', SHOP.x1 - t - 0.006, SHOP.z0 + t, SHOP.z1 - t, F, F + H, -1, []);
    // A shallow hip roof in faded terracotta, and a ceiling inside.
    b.surface('#C9785A', 0.85, 0, 0, SurfFlag.WET).windows(1, 1, WinStyle.BARREL_TILE, 13);
    const ry = F + H, rp = 1.25;
    const cx = (SHOP.x0 + SHOP.x1) / 2, cz = (SHOP.z0 + SHOP.z1) / 2;
    const ox0 = SHOP.x0 - 0.5, ox1 = SHOP.x1 + 0.5, oz0 = SHOP.z0 - 0.5, oz1 = SHOP.z1 + 0.5;
    const r0 = [cx - 4, ry + rp, cz] as const, r1 = [cx + 4, ry + rp, cz] as const;
    b.quad([ox0, ry, oz1], [ox1, ry, oz1], [...r1], [...r0]);
    b.quad([ox1, ry, oz0], [ox0, ry, oz0], [...r0], [...r1]);
    b.quad([ox0, ry, oz0], [ox0, ry, oz1], [...r0], [...r0]);
    b.quad([ox1, ry, oz1], [ox1, ry, oz0], [...r1], [...r1]);
    b.noWindows();
    b.surface('#EFE6D3', 0.95, 0, 0.12, 0);
    b.quad([SHOP.x0, ry - 0.02, SHOP.z0], [SHOP.x1, ry - 0.02, SHOP.z0], [SHOP.x1, ry - 0.02, SHOP.z1], [SHOP.x0, ry - 0.02, SHOP.z1]);
    // Porch: a deck, four posts and a shed roof.
    b.surface('#9C7C5E', 0.9, 0, 0, SurfFlag.WET).windows(0.25, 0.25, WinStyle.DECK, 5);
    b.quad([SHOP.x0, F + 0.003, SHOP.z1 + 3], [SHOP.x1, F + 0.003, SHOP.z1 + 3], [SHOP.x1, F + 0.003, SHOP.z1], [SHOP.x0, F + 0.003, SHOP.z1]);
    b.noWindows();
    b.surface('#F2EBDD', 0.8, 0, 0, SurfFlag.WET);
    for (const x of [848.4, 853.5, 860.5, 865.6]) {
      b.box(x, F + 1.4, SHOP.z1 + 2.8, 0.18, 2.8, 0.18);
      physics.addStaticBox(x, F + 1.4, SHOP.z1 + 2.8, 0.09, 1.4, 0.09, 0);
    }
    b.surface('#5E9C8F', 0.8, 0, 0, SurfFlag.WET);
    b.quad([SHOP.x0 - 0.3, F + 2.85, SHOP.z1 + 3.3], [SHOP.x1 + 0.3, F + 2.85, SHOP.z1 + 3.3], [SHOP.x1 + 0.3, F + 3.25, SHOP.z1], [SHOP.x0 - 0.3, F + 3.25, SHOP.z1]);
    b.quad([SHOP.x1 + 0.3, F + 2.8, SHOP.z1 + 3.3], [SHOP.x0 - 0.3, F + 2.8, SHOP.z1 + 3.3], [SHOP.x0 - 0.3, F + 3.2, SHOP.z1], [SHOP.x1 + 0.3, F + 3.2, SHOP.z1]);
    // Fascia sign across the front.
    signs.push({ text: 'OFELIA’S PLANTS & BAIT', kind: 'painted', font: 'retro', color: '#F4E7C8', accent: '#E2486F', position: new Vector3(857, F + 2.95, SHOP.z1 + 0.04), yaw: Math.PI, width: 9.5, height: 0.6, seed: 33 });
    // Porch light and two warm pools inside.
    b.surface('#FFE7B8', 0.2, 0, 4, SurfFlag.NIGHT);
    b.sphere(857, F + 2.65, SHOP.z1 + 0.25, 0.12, 8, 6);
    glows.push({ x: 857, y: F, z: SHOP.z1 + 1.5, radius: 4.5, color: '#FFD9A0', intensity: 0.55 });
    glows.push({ x: 852, y: F, z: 448, radius: 4.2, color: '#FFE2B0', intensity: 0.35 });
    glows.push({ x: 862, y: F, z: 448, radius: 4.2, color: '#FFE2B0', intensity: 0.35 });
    // Pendant lamps over the counter and the plant tables.
    for (const x of [852, 862]) {
      b.surface('#2E5E52', 0.6, 0.3, 0, 0);
      b.cylinder(x, F + 2.55, 448, 0.32, 0.12, 0.28, 12, true);
      b.surface('#FFE9C4', 0.2, 0, 3.5, 0);
      b.sphere(x, F + 2.5, 448, 0.11, 8, 6);
    }
    // Counter with an old register; the bait cooler; shelves of potted plants.
    b.surface('#8A6448', 0.75, 0, 0, 0);
    b.box(OFELIAS.counter.x, F + 0.5, OFELIAS.counter.z - 0.6, 3.2, 1.0, 0.8);
    physics.addStaticBox(OFELIAS.counter.x, F + 0.5, OFELIAS.counter.z - 0.6, 1.6, 0.5, 0.4, 0);
    b.surface('#C8C2B8', 0.4, 0.6, 0, 0);
    b.box(OFELIAS.counter.x - 0.8, F + 1.15, OFELIAS.counter.z - 0.6, 0.45, 0.3, 0.38);
    b.surface('#F4F1EA', 0.5, 0.1, 0, SurfFlag.WET);
    b.box(862.5, F + 0.45, SHOP.z1 + 0.9, 1.6, 0.9, 0.8);
    physics.addStaticBox(862.5, F + 0.45, SHOP.z1 + 0.9, 0.8, 0.45, 0.4, 0);
    signs.push({ text: 'LIVE BAIT', kind: 'painted', font: 'block', color: '#2B6CB0', accent: '#F4F1EA', position: new Vector3(862.5, F + 0.55, SHOP.z1 + 1.31), yaw: Math.PI, width: 1.3, height: 0.36, seed: 34 });
    shelfOfPlants(b, 861.5, F, 444.6, 7.5);
    shelfOfPlants(b, SHOP.x1 - 0.55, F, 448, 5.5, true);
    physics.addStaticBox(861.5, F + 1, 444.6, 3.75, 1, 0.3, 0);
    physics.addStaticBox(SHOP.x1 - 0.55, F + 1, 448, 0.3, 1, 2.75, 0);
    // The flamingo by the steps (the keys are under it).
    flamingo(b, 854.2, F, SHOP.z1 + 2.2);
    interiors.add({ place: 'ofelias', room: 'shop', minX: SHOP.x0, minY: F - 0.2, minZ: SHOP.z0, maxX: SHOP.x1, maxY: F + H, maxZ: SHOP.z1 });
  }

  // ── grow wing: greenhouse, divider, back room ───────────────────────────
  {
    const b = grid.at(857, 439, 'city');
    const F = OFELIAS_FLOOR;
    // Slab and floor (sealed concrete), shared by greenhouse and back room.
    b.surface('#C9BBA6', 0.9, 0, 0, 0);
    b.box(857, (GROUND + F) / 2, 438.9, 6.6, F - GROUND, 10.4);
    b.surface('#B9B3A8', 0.8, 0, 0, 0);
    b.quad([WING.x0, F + 0.004, WING.z1], [WING.x1, F + 0.004, WING.z1], [WING.x1, F + 0.004, WING.z0], [WING.x0, F + 0.004, WING.z0]);
    col.addQuad([WING.x0, F, WING.z1], [WING.x1, F, WING.z1], [WING.x1, F, WING.z0], [WING.x0, F, WING.z0]);
    // Greenhouse: stucco knee walls, white-painted mullions, dusty glass above, a glass gable roof.
    const knee = F + 0.7;
    b.surface('#E8DCC6', 0.92, 0, 0, SurfFlag.WET);
    wall(b, WING.x0 - 0.18, GLASS_Z, WING.x0, WING.z1, F, knee);
    wall(b, WING.x1, GLASS_Z, WING.x1 + 0.18, WING.z1, F, knee);
    b.surface('#F6F3EC', 0.7, 0, 0, SurfFlag.WET);
    for (let z = GLASS_Z; z <= WING.z1 + 0.01; z += 1) {
      for (const x of [WING.x0 - 0.09, WING.x1 + 0.09]) b.box(x, (knee + F + EAVE) / 2, z, 0.08, F + EAVE - knee, 0.08);
      // Rafters up to the ridge.
      b.tube([new Vector3(WING.x0 - 0.09, F + EAVE, z), new Vector3(857, F + RIDGE, z), new Vector3(WING.x1 + 0.09, F + EAVE, z)], 0.045, 4);
    }
    b.box(WING.x0 - 0.09, F + EAVE, (GLASS_Z + WING.z1) / 2, 0.1, 0.1, WING.z1 - GLASS_Z);
    b.box(WING.x1 + 0.09, F + EAVE, (GLASS_Z + WING.z1) / 2, 0.1, 0.1, WING.z1 - GLASS_Z);
    b.box(857, F + RIDGE, (GLASS_Z + WING.z1) / 2, 0.12, 0.12, WING.z1 - GLASS_Z);
    glassB.surface('#C6D4CF', 0.35, 0, 0, SurfFlag.GLASS);
    for (const x of [WING.x0 - 0.09, WING.x1 + 0.09]) glassB.box(x, (knee + F + EAVE) / 2, (GLASS_Z + WING.z1) / 2, 0.02, F + EAVE - knee, WING.z1 - GLASS_Z);
    for (const sx of [-1, 1]) {
      const xe = sx < 0 ? WING.x0 - 0.09 : WING.x1 + 0.09;
      glassB.quad([xe, F + EAVE, WING.z1], [857, F + RIDGE, WING.z1], [857, F + RIDGE, GLASS_Z], [xe, F + EAVE, GLASS_Z]);
      glassB.quad([857, F + RIDGE, WING.z1], [xe, F + EAVE, WING.z1], [xe, F + EAVE, GLASS_Z], [857, F + RIDGE, GLASS_Z]);
    }
    physics.addStaticBox(WING.x0 - 0.09, F + EAVE / 2, (GLASS_Z + WING.z1) / 2, 0.06, EAVE / 2, (WING.z1 - GLASS_Z) / 2, 0);
    physics.addStaticBox(WING.x1 + 0.09, F + EAVE / 2, (GLASS_Z + WING.z1) / 2, 0.06, EAVE / 2, (WING.z1 - GLASS_Z) / 2, 0);
    // Divider with the doorway at grid y 2–3, then the back room's solid walls and flat roof.
    b.surface('#E3C9A8', 0.92, 0, 0, SurfFlag.WET);
    wall(b, WING.x0, DIVIDER_Z - 0.1, 856, DIVIDER_Z + 0.1, F, F + 3.0);
    wall(b, 858, DIVIDER_Z - 0.1, WING.x1, DIVIDER_Z + 0.1, F, F + 3.0);
    wall(b, 856, DIVIDER_Z - 0.1, 858, DIVIDER_Z + 0.1, F + 2.3, F + 3.0, false);
    glassB.surface('#C6D4CF', 0.35, 0, 0, SurfFlag.GLASS);
    glassB.quad([WING.x0 - 0.09, F + 3.0, DIVIDER_Z + 0.11], [WING.x1 + 0.09, F + 3.0, DIVIDER_Z + 0.11], [WING.x1 + 0.09, F + EAVE, DIVIDER_Z + 0.11], [WING.x0 - 0.09, F + EAVE, DIVIDER_Z + 0.11]);
    b.surface('#E3C9A8', 0.92, 0, 0, SurfFlag.WET);
    wall(b, WING.x0 - 0.2, WING.z0 - 0.2, WING.x0, DIVIDER_Z, F, F + 3.0);
    wall(b, WING.x1, WING.z0 - 0.2, WING.x1 + 0.2, 435.2, F, F + 3.0);
    wall(b, WING.x1, 436.4, WING.x1 + 0.2, DIVIDER_Z, F, F + 3.0);
    wall(b, WING.x1, 435.2, WING.x1 + 0.2, 436.4, F, F + 1.1);
    wall(b, WING.x1, 435.2, WING.x1 + 0.2, 436.4, F + 2.1, F + 3.0, false);
    glassB.surface('#9FB7BC', 0.08, 0, 0, SurfFlag.GLASS);
    glassB.box(WING.x1 + 0.1, F + 1.6, 435.8, 0.03, 1.0, 1.2);
    wall(b, WING.x0 - 0.2, WING.z0 - 0.2, WING.x1 + 0.2, WING.z0, F, F + 3.0);
    b.surface('#7C6C62', 0.9, 0, 0, SurfFlag.WET);
    b.box(857, F + 3.05, (WING.z0 - 0.2 + DIVIDER_Z) / 2, 6.8, 0.12, DIVIDER_Z - WING.z0 + 0.6);
    b.surface('#EDE4D2', 0.95, 0, 0.12, 0);
    b.quad([WING.x0, F + 2.98, WING.z0], [WING.x1, F + 2.98, WING.z0], [WING.x1, F + 2.98, DIVIDER_Z], [WING.x0, F + 2.98, DIVIDER_Z]);
    // Inside faces: the back room in warm plaster, the greenhouse knee walls and divider too.
    interiorFace(b, 'x', WING.x0 + 0.006, WING.z0, DIVIDER_Z - 0.1, F, F + 3.0, 1, []);
    interiorFace(b, 'x', WING.x1 - 0.006, WING.z0, DIVIDER_Z - 0.1, F, F + 3.0, -1, [[435.2, 436.4, F + 1.1, F + 2.1]]);
    interiorFace(b, 'z', WING.z0 + 0.006, WING.x0, WING.x1, F, F + 3.0, 1, []);
    interiorFace(b, 'z', DIVIDER_Z - 0.106, WING.x0, WING.x1, F, F + 3.0, -1, [[856, 858, F, F + 2.3]]);
    interiorFace(b, 'z', DIVIDER_Z + 0.106, WING.x0, WING.x1, F, F + 3.0, 1, [[856, 858, F, F + 2.3]], 0.7);
    interiorFace(b, 'x', WING.x0 + 0.006, GLASS_Z, WING.z1, F, knee, 1, [], 0.7);
    interiorFace(b, 'x', WING.x1 - 0.006, GLASS_Z, WING.z1, F, knee, -1, [], 0.7);
    // A bare bulb in the back room; dappled light pools in the greenhouse.
    b.surface('#FFE9C4', 0.2, 0, 3.2, 0);
    b.sphere(857, F + 2.7, 435.8, 0.09, 8, 6);
    glows.push({ x: 857, y: F, z: 435.8, radius: 3.4, color: '#FFE0A8', intensity: 0.5 });
    glows.push({ x: 857, y: F, z: 441, radius: 4.5, color: '#FFF0C8', intensity: 0.18 });
    interiors.add({ place: 'ofelias', room: 'greenhouse', minX: WING.x0, minY: F - 0.2, minZ: DIVIDER_Z + 0.1, maxX: WING.x1, maxY: F + RIDGE, maxZ: WING.z1, skylit: true });
    // The back room's box runs to the outside of its 0.2 m walls and the greenhouse face of the divider.
    interiors.add({ place: 'ofelias', room: 'back room', minX: WING.x0 - 0.2, minY: F - 0.2, minZ: WING.z0 - 0.2, maxX: WING.x1 + 0.2, maxY: F + 3, maxZ: DIVIDER_Z + 0.1 });
  }

  // Glass: one translucent mesh, receives shadows but casts none so sunlight pours through.
  const glassMat = kit.standard({ vertexColors: true, surfAttr: true, wet: true, transparent: true, opacity: 0.3, depthWrite: false, roughness: 1, metalness: 1 });
  const glass = new Mesh(glassB.build() as BufferGeometry, glassMat);
  glass.name = 'ofelias-glass';
  glass.castShadow = false;
  glass.receiveShadow = true;
  glass.layers.set(LAYER_REFLECTED);
  return { signs, glows, glass, materials: [glassMat] };
}

/** Tiered plant stand with potted ferns, succulents and orchids for sale. */
function shelfOfPlants(b: MeshBuilder, x: number, floor: number, z: number, length: number, alongZ = false): void {
  const tiers = [0.35, 0.95, 1.55];
  const n = Math.floor(length / 0.55);
  b.surface('#6C5644', 0.8, 0, 0, 0);
  for (const y of tiers) {
    if (alongZ) b.box(x, floor + y, z, 0.55, 0.05, length);
    else b.box(x, floor + y, z, length, 0.05, 0.55);
  }
  for (let i = 0; i <= 1; i++) {
    const off = (i ? 1 : -1) * (length / 2 - 0.05);
    if (alongZ) b.box(x, floor + 0.9, z + off, 0.5, 1.8, 0.06);
    else b.box(x + off, floor + 0.9, z, 0.06, 1.8, 0.5);
  }
  const leaves = ['#3F7A4A', '#5E9C5A', '#7BB062', '#2F6B57'];
  const pots = ['#C9785A', '#E8DCC6', '#5E9C8F', '#F2B6C6'];
  for (const y of tiers) {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const px = alongZ ? x : x + t * length;
      const pz = alongZ ? z + t * length : z;
      const k = (i * 7 + Math.round(y * 10)) % 4;
      b.surface(pots[k]!, 0.8, 0, 0, 0);
      b.cylinder(px, floor + y + 0.025, pz, 0.12, 0.09, 0.18, 8, true);
      b.surface(leaves[(k + i) % 4]!, 0.85, 0, 0, 0);
      b.sphere(px, floor + y + 0.3, pz, 0.15 + ((i * 13) % 5) * 0.012, 7, 5, 0.85);
    }
  }
}

/** A pink plastic lawn flamingo on wire legs. */
function flamingo(b: MeshBuilder, x: number, floor: number, z: number): void {
  b.surface('#3A3A3A', 0.6, 0.6, 0, SurfFlag.WET);
  b.box(x - 0.04, floor + 0.3, z, 0.015, 0.6, 0.015);
  b.box(x + 0.04, floor + 0.3, z, 0.015, 0.6, 0.015);
  b.surface('#FF6FA5', 0.5, 0, 0.05, SurfFlag.WET);
  b.sphere(x, floor + 0.72, z, 0.2, 10, 8, 0.75);
  b.tube([new Vector3(x, floor + 0.8, z - 0.12), new Vector3(x, floor + 1.05, z - 0.18), new Vector3(x, floor + 1.15, z - 0.08)], 0.03, 6);
  b.sphere(x, floor + 1.17, z - 0.06, 0.06, 8, 6);
  b.surface('#1F1F1F', 0.5, 0, 0, 0);
  b.tube([new Vector3(x, floor + 1.16, z), new Vector3(x, floor + 1.1, z + 0.06)], 0.018, 4);
}

/** An opening in an interior face: [from, to] along the face, [bottom, top] in height. */
type Gap = readonly [number, number, number, number];

/**
 * The room-side skin of a wall: cedar wainscot to `rail` and cream plaster above, with openings
 * cut out. `axis` is the wall's normal axis ('z' runs along x at constant z), `dir` the side the
 * room is on. The plaster carries a little baked warmth so rooms read lit, not sky-tinted.
 */
function interiorFace(b: MeshBuilder, axis: 'x' | 'z', at: number, from: number, to: number, y0: number, y1: number, dir: 1 | -1, gaps: readonly Gap[], warmth = 1): void {
  const rail = y0 + 0.95;
  const cuts = new Set<number>([from, to]);
  for (const g of gaps) {
    cuts.add(Math.max(from, Math.min(to, g[0])));
    cuts.add(Math.max(from, Math.min(to, g[1])));
  }
  const xs = [...cuts].sort((p, q) => p - q);
  const rect = (u0: number, u1: number, v0: number, v1: number) => {
    if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return;
    const P = (u: number, v: number): [number, number, number] => (axis === 'z' ? [u, v, at] : [at, v, u]);
    // Wind the quad so its normal points into the room.
    const flip = axis === 'z' ? dir > 0 : dir < 0;
    if (flip) b.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1));
    else b.quad(P(u1, v0), P(u0, v0), P(u0, v1), P(u1, v1));
  };
  for (let i = 0; i < xs.length - 1; i++) {
    const u0 = xs[i]!, u1 = xs[i + 1]!, mid = (u0 + u1) / 2;
    // Vertical spans of this column not covered by an opening.
    let spans: Array<[number, number]> = [[y0, y1]];
    for (const g of gaps) {
      if (mid <= g[0] || mid >= g[1]) continue;
      const next: Array<[number, number]> = [];
      for (const [a, c] of spans) {
        if (g[3] <= a || g[2] >= c) next.push([a, c]);
        else {
          if (g[2] > a) next.push([a, g[2]]);
          if (g[3] < c) next.push([g[3], c]);
        }
      }
      spans = next;
    }
    for (const [a, c] of spans) {
      b.surface('#9A6A47', 0.8, 0, 0.05 * warmth, 0);
      rect(u0, u1, a, Math.min(c, rail));
      b.surface('#F3E6CF', 0.92, 0, 0.15 * warmth, 0);
      rect(u0, u1, Math.max(a, rail + 0.04), c);
      b.surface('#6C4A33', 0.7, 0, 0.04 * warmth, 0);
      rect(u0, u1, Math.max(a, rail), Math.min(c, rail + 0.04));
    }
  }
}

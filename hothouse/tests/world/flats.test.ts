import { beforeAll, describe, expect, it } from 'vitest';
import { MeshBasicMaterial, type Mesh } from 'three';
import { TimeSlicer } from '@/core/slicer';
import type { PhysicsWorld } from '@/physics';
import { ChunkGrid, TrimeshAccumulator } from '@/world/ChunkGrid';
import { planBuildings } from '@/world/buildings/lots';
import type { BuildingSpec } from '@/world/buildings/styles';
import { Interiors, RESERVED } from '@/world/interiors';
import { buildFlatsLandmarks } from '@/world/landmarks/Flats';
import { MAMA_YOLIS_SPOTS, SOD_ALMIGHTY_SPOTS, type ShopSpots } from '@/world/landmarks/FlatsSites';
import { buildCityGraph } from '@/world/plan/cityPlan';
import { carriageWidth, PROFILES } from '@/world/roads/RoadGraph';
import { meshBlocks, type Block } from '@/world/roads/RoadMesher';

const graph = buildCityGraph();
let blocks: Block[] = [];
beforeAll(async () => {
  blocks = await meshBlocks(graph, new ChunkGrid(192), new TrimeshAccumulator(), new TimeSlicer(1000));
});

const SEED = 0x48414c43;
const inFlats = (x: number, z: number): boolean => x > -125 && x < 1000 && z > 0 && z < 470;

interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }

function buildLandmarks(): { interiors: Interiors; boxes: Box[]; grid: ChunkGrid } {
  const interiors = new Interiors();
  const grid = new ChunkGrid(192);
  const boxes: Box[] = [];
  const physics = {
    addStaticBox: (x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw = 0) => {
      boxes.push({ x, y, z, hx, hy, hz, yaw });
    },
  } as unknown as PhysicsWorld;
  buildFlatsLandmarks(grid, new TrimeshAccumulator(), physics, interiors);
  return { interiors, boxes, grid };
}

/** Points round a building's local footprint, in world space. */
function outline(s: BuildingSpec, step = 1): Array<[number, number]> {
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  const pts: Array<[number, number]> = [];
  const corners: Array<[number, number]> = [[-s.w / 2, 0], [s.w / 2, 0], [s.w / 2, s.d], [-s.w / 2, s.d]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i]!, [bx, bz] = corners[(i + 1) % 4]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) {
      const lx = ax + ((bx - ax) * k) / n, lz = az + ((bz - az) * k) / n;
      pts.push([s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]);
    }
  }
  return pts;
}

function boxOutline(b: Box): Array<[number, number]> {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  const pts: Array<[number, number]> = [];
  for (const [lx, lz] of [[-b.hx, -b.hz], [b.hx, -b.hz], [b.hx, b.hz], [-b.hx, b.hz], [0, -b.hz], [0, b.hz], [-b.hx, 0], [b.hx, 0]] as const) {
    pts.push([b.x + lx * c + lz * s, b.z - lx * s + lz * c]);
  }
  return pts;
}

/** Distance from a point into the nearest carriageway (positive = clear of it). */
function clearance(x: number, z: number): number {
  let best = Infinity;
  for (const e of graph.edges) {
    const hw = carriageWidth(PROFILES[e.kind]) / 2;
    const p = e.points;
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, az] = p[i]!, [bx, bz] = p[i + 1]!;
      const dx = bx - ax, dz = bz - az;
      const len2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
      best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)) - hw);
    }
  }
  return best;
}

function reservedAt(x: number, z: number): string | null {
  for (const r of RESERVED) {
    const [x0, z0, x1, z1] = r.rect;
    if (x > x0 && x < x1 && z > z0 && z < z1) return r.id;
  }
  return null;
}

describe('Palmetto Flats lots', () => {
  it('plans the same suburb for the same seed', () => {
    const a = planBuildings(blocks, SEED, graph), b = planBuildings(blocks, SEED, graph);
    const flats = a.specs.filter((s) => inFlats(s.x, s.z));
    expect(flats.filter((s) => s.style === 'bungalow').length).toBeGreaterThan(200);
    expect(flats.some((s) => s.style === 'stripMall')).toBe(true);
    expect(JSON.stringify(a.specs)).toBe(JSON.stringify(b.specs));
    expect(JSON.stringify(a.walls)).toBe(JSON.stringify(b.walls));
  });

  it('leaves reserved ground to its landmarks, Ofelia’s block included', () => {
    const { specs, walls } = planBuildings(blocks, SEED, graph);
    for (const s of specs) {
      const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
      const cx = s.x + (s.d / 2) * sn, cz = s.z + (s.d / 2) * c;
      expect(reservedAt(cx, cz), `${s.style} at ${cx.toFixed(1)}, ${cz.toFixed(1)}`).toBeNull();
    }
    expect(walls.length).toBeGreaterThan(0);
    for (const w of walls) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const x = w.x0 + (w.x1 - w.x0) * t, z = w.z0 + (w.z1 - w.z0) * t;
        expect(reservedAt(x, z), `sound wall at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeNull();
      }
    }
  });

  it('keeps every Flats building and landmark mass off the carriageways', () => {
    const { specs } = planBuildings(blocks, SEED, graph);
    for (const s of specs.filter((sp) => inFlats(sp.x, sp.z))) {
      for (const [x, z] of outline(s)) expect(clearance(x, z), `${s.style} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).toBeGreaterThan(0);
    }
    for (const b of buildLandmarks().boxes) {
      for (const [x, z] of boxOutline(b)) expect(clearance(x, z), `landmark box at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`).toBeGreaterThan(0);
    }
  });
});

describe('Palmetto Flats landmarks', () => {
  it('registers the walk-in shops and puts their spots inside them', () => {
    const { interiors, boxes } = buildLandmarks();
    const places = interiors.all().map((r) => r.place);
    expect(places).toContain('sodAlmighty');
    expect(places).toContain('mamaYolis');
    const shops: Array<[string, ShopSpots]> = [['sodAlmighty', SOD_ALMIGHTY_SPOTS], ['mamaYolis', MAMA_YOLIS_SPOTS]];
    for (const [place, spots] of shops) {
      for (const p of [spots.counter, spots.clerk]) {
        expect(interiors.at(p.x, p.y + 1, p.z)?.place).toBe(place);
        // Nobody stands inside a wall.
        expect(boxes.some((b) => inBox(b, p.x, p.y + 1, p.z))).toBe(false);
      }
      // The door is open: no wall across it at head height.
      expect(boxes.some((b) => inBox(b, spots.door.x, spots.door.y + 1.6, spots.door.z))).toBe(false);
      // Walls are thin boxes round the room, never one solid footprint.
      const room = interiors.all().find((r) => r.place === place)!;
      const cx = (room.minX + room.maxX) / 2, cz = (room.minZ + room.maxZ) / 2;
      expect(boxes.some((b) => inBox(b, cx, room.minY + 1, cz))).toBe(false);
    }
  });

  it('builds finite geometry', () => {
    const { grid } = buildLandmarks();
    const m = new MeshBasicMaterial();
    const group = grid.finish({ city: m, road: m, cityMain: m });
    expect(group.children.length).toBeGreaterThan(0);
    for (const child of group.children) {
      const geo = (child as Mesh).geometry;
      for (const name of ['position', 'normal', 'color']) {
        const arr = geo.getAttribute(name)!.array;
        let bad = -1;
        for (let i = 0; i < arr.length; i++) {
          if (!Number.isFinite(arr[i]!)) {
            bad = i;
            break;
          }
        }
        expect(bad, `${child.name} ${name}`).toBe(-1);
      }
      const n = geo.getAttribute('normal')!;
      for (let i = 0; i < n.count; i++) {
        expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)), `${child.name} normal ${i}`).toBeGreaterThan(0.5);
      }
    }
  });
});

function inBox(b: Box, x: number, y: number, z: number): boolean {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  const dx = x - b.x, dz = z - b.z;
  // World → local: invert x' = x c + z s, z' = −x s + z c.
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) <= b.hx && Math.abs(y - b.y) <= b.hy && Math.abs(lz) <= b.hz;
}

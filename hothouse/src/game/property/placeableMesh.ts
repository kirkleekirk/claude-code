import { Vector3, type BufferGeometry } from 'three';
import type { PlaceableId } from '@/content/ids';
import { MeshBuilder, SurfFlag } from '@/render/geo/MeshBuilder';

/**
 * Models for Build Mode placeables. Each draws inside its footprint: local +X spans the item's
 * `w` cells, local +Z its `h` cells, origin at the footprint corner on the floor, and the item's
 * working face toward +Z (the property view turns it to face into the room). Pots and moving
 * parts are reported so the view can put plants and spinning blades on them.
 */
export interface PlaceableModel {
  geometry: BufferGeometry;
  /** Pot surface centres (local), in pot index order. */
  pots: Vector3[];
  /** Spinning parts: blades geometry and its hub (local), spun about local +Z. */
  spinner?: { geometry: BufferGeometry; hub: Vector3; rate: number };
  /** Box collider half extents and centre (local), for anything a person should not walk through. */
  collider?: { centre: Vector3; half: Vector3 };
  /** Light pool on the floor (local), for lamps. */
  glow?: { at: Vector3; radius: number; color: string; intensity: number };
}

type Builder = (b: MeshBuilder, w: number, h: number) => Omit<PlaceableModel, 'geometry'>;

const CEDAR = '#9A6A47';
const SOIL = '#3B2A22';
const TERRACOTTA = '#C9785A';

/** A pot sunk into a planter: rim, soil and a few pebbles. */
function sunkPot(b: MeshBuilder, x: number, y: number, z: number, r: number): void {
  b.surface(TERRACOTTA, 0.8, 0, 0, SurfFlag.WET);
  b.cylinder(x, y - 0.03, z, r, r * 0.98, 0.06, 14, true);
  b.surface(SOIL, 0.98, 0, 0, SurfFlag.WET);
  b.disc(x, y + 0.031, z, r * 0.86, 14);
}

const MODELS: Partial<Record<PlaceableId, Builder>> = {
  planterBox(b, w, h) {
    const top = 0.45;
    b.surface(CEDAR, 0.85, 0, 0, SurfFlag.WET);
    // Slatted cedar box on short legs.
    for (const y of [0.12, 0.24, 0.36]) b.box(w / 2, y, h / 2, w - 0.12, 0.1, h - 0.2);
    b.surface('#7E5638', 0.9, 0, 0, SurfFlag.WET);
    for (const x of [0.1, w - 0.1]) for (const z of [0.15, h - 0.15]) b.box(x, 0.21, z, 0.1, 0.42, 0.1);
    b.box(w / 2, top - 0.02, 0.12, w - 0.04, 0.05, 0.06);
    b.box(w / 2, top - 0.02, h - 0.12, w - 0.04, 0.05, 0.06);
    b.surface(SOIL, 0.98, 0, 0, SurfFlag.WET);
    b.box(w / 2, top - 0.05, h / 2, w - 0.16, 0.04, h - 0.28);
    const pots = [new Vector3(0.5, top, h / 2), new Vector3(1.5, top, h / 2)];
    for (const p of pots) sunkPot(b, p.x, p.y, p.z, 0.2);
    return { pots, collider: { centre: new Vector3(w / 2, 0.25, h / 2), half: new Vector3(w / 2 - 0.05, 0.25, h / 2 - 0.12) } };
  },
  planterTrough(b, w, h) {
    const top = 0.5;
    b.surface('#B9C1C6', 0.45, 0.8, 0, SurfFlag.WET);
    b.box(w / 2, 0.3, h / 2, w - 0.1, 0.36, h - 0.24);
    b.surface('#8E979C', 0.5, 0.8, 0, SurfFlag.WET);
    for (let x = 0.4; x < w; x += 1.2) b.box(x, 0.06, h / 2, 0.08, 0.12, h - 0.3);
    b.surface(SOIL, 0.98, 0, 0, SurfFlag.WET);
    b.box(w / 2, top - 0.03, h / 2, w - 0.16, 0.03, h - 0.3);
    const pots = [0, 1, 2, 3].map((i) => new Vector3(0.5 + i, top, h / 2));
    for (const p of pots) sunkPot(b, p.x, p.y, p.z, 0.19);
    return { pots, collider: { centre: new Vector3(w / 2, 0.25, h / 2), half: new Vector3(w / 2 - 0.05, 0.25, h / 2 - 0.12) } };
  },
  growLamp(b, w, h) {
    // A tripod stand with a hot-pink LED bar leaning over the planters.
    b.surface('#2B2D33', 0.5, 0.6, 0, 0);
    const c = new Vector3(w / 2, 0, h * 0.25);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      b.tube([new Vector3(c.x + Math.cos(a) * 0.3, 0, c.z + Math.sin(a) * 0.3), new Vector3(c.x, 0.9, c.z)], 0.015, 5);
    }
    b.tube([new Vector3(c.x, 0.9, c.z), new Vector3(c.x, 1.85, c.z), new Vector3(c.x, 1.95, h * 0.75)], 0.02, 6);
    b.surface('#1A1A22', 0.4, 0.5, 0, 0);
    b.box(w / 2, 1.93, h * 0.75, 0.9, 0.06, 0.16);
    b.surface('#FF5FCF', 0.3, 0, 6, 0);
    b.box(w / 2, 1.895, h * 0.75, 0.84, 0.015, 0.1);
    return { pots: [], glow: { at: new Vector3(w / 2, 0, h * 0.85), radius: 2.2, color: '#FF7AD8', intensity: 0.55 } };
  },
  feedStation(b, w, h) {
    // A blue drum with a hand pump, a coiled hose and a sack of feed.
    b.surface('#2F6FB5', 0.55, 0, 0, SurfFlag.WET);
    b.cylinder(w / 2, 0, h * 0.42, 0.28, 0.28, 0.85, 16, true);
    b.surface('#24569A', 0.55, 0, 0, SurfFlag.WET);
    for (const y of [0.25, 0.6]) b.cylinder(w / 2, y, h * 0.42, 0.295, 0.295, 0.04, 16, false);
    b.surface('#D8DCE0', 0.3, 0.8, 0, SurfFlag.WET);
    b.tube([new Vector3(w / 2, 0.85, h * 0.42), new Vector3(w / 2, 1.1, h * 0.42), new Vector3(w / 2 + 0.12, 1.12, h * 0.42)], 0.02, 6);
    b.surface('#3FA34D', 0.6, 0, 0, SurfFlag.WET);
    const coil: Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 4;
      coil.push(new Vector3(w / 2 + Math.cos(a) * 0.3, 0.45 + i * 0.004, h * 0.42 + Math.sin(a) * 0.3));
    }
    b.tube(coil, 0.018, 5);
    b.surface('#E8DCC0', 0.9, 0, 0, SurfFlag.WET);
    b.box(w * 0.78, 0.18, h * 0.85, 0.32, 0.36, 0.2);
    return { pots: [], collider: { centre: new Vector3(w / 2, 0.45, h * 0.45), half: new Vector3(0.32, 0.45, 0.32) } };
  },
  workbench(b, w, h) {
    const top = 0.92;
    // Ofelia's potting bench: thick top, shelf under, pegboard back with jars.
    b.surface('#8A6448', 0.8, 0, 0, SurfFlag.WET);
    b.box(w / 2, top - 0.03, h * 0.45, w - 0.06, 0.06, h * 0.7);
    b.box(w / 2, 0.25, h * 0.45, w - 0.16, 0.04, h * 0.62);
    for (const x of [0.08, w - 0.08]) for (const z of [0.15, h * 0.75]) b.box(x, top / 2, z, 0.08, top, 0.08);
    b.surface('#D9C7A8', 0.9, 0, 0, 0);
    b.box(w / 2, top + 0.55, 0.04, w - 0.06, 1.0, 0.04);
    b.surface('#8A6448', 0.8, 0, 0, 0);
    b.box(w / 2, top + 0.55, 0.12, w - 0.2, 0.03, 0.18);
    // Additive jars: a rainbow of mystery on the shelf.
    const jars = ['#FFD166', '#17E0C8', '#FF3D8B', '#B8F54A', '#9C7BFF', '#FF9A3C', '#F4F1EA'];
    jars.forEach((col, i) => {
      const x = 0.22 + i * ((w - 0.44) / (jars.length - 1));
      b.surface(col, 0.25, 0, 0.12, 0);
      b.cylinder(x, top + 0.565, 0.12, 0.055, 0.055, 0.14, 10, true);
      b.surface('#C9CDD2', 0.3, 0.8, 0, 0);
      b.cylinder(x, top + 0.705, 0.12, 0.058, 0.058, 0.025, 10, true);
    });
    // The mixing bowl, a mortar and Ofelia's Notebook.
    b.surface('#17A398', 0.35, 0, 0, SurfFlag.WET);
    b.lathe(w * 0.42, h * 0.5, [[0.05, top], [0.17, top + 0.02], [0.22, top + 0.1], [0.23, top + 0.16], [0.2, top + 0.16], [0.17, top + 0.05]], 18);
    b.surface('#E8E2D8', 0.6, 0, 0, 0);
    b.lathe(w * 0.72, h * 0.45, [[0.04, top], [0.08, top + 0.02], [0.09, top + 0.09], [0.07, top + 0.09], [0.05, top + 0.03]], 12);
    b.surface('#7A3E5C', 0.8, 0, 0, 0);
    b.box(w * 0.2, top + 0.025, h * 0.55, 0.24, 0.04, 0.3);
    b.surface('#F4E7C8', 0.9, 0, 0, 0);
    b.box(w * 0.2, top + 0.048, h * 0.55, 0.22, 0.008, 0.28);
    return { pots: [], collider: { centre: new Vector3(w / 2, top / 2, h * 0.45), half: new Vector3(w / 2 - 0.02, top / 2, h * 0.35) } };
  },
  shelf(b, w, h) {
    // Steel shelving: four tiers of bins, bags and jars.
    b.surface('#A9B0B5', 0.45, 0.75, 0, 0);
    for (const x of [0.05, w - 0.05]) for (const z of [0.05, h * 0.55]) b.box(x, 0.9, z, 0.04, 1.8, 0.04);
    const tiers = [0.12, 0.6, 1.08, 1.56];
    for (const y of tiers) b.box(w / 2, y, h * 0.3, w - 0.04, 0.03, h * 0.55);
    const goods = ['#E8DCC0', '#3E8E7E', '#C9785A', '#2B2650', '#FFD166', '#F4F1EA'];
    tiers.forEach((y, ti) => {
      for (let i = 0; i < 4; i++) {
        const col = goods[(ti * 3 + i) % goods.length]!;
        b.surface(col, 0.8, 0, 0, 0);
        const x = 0.28 + i * ((w - 0.56) / 3);
        if ((ti + i) % 2 === 0) b.box(x, y + 0.16, h * 0.3, 0.36, 0.3, 0.38);
        else b.cylinder(x, y + 0.015, h * 0.3, 0.11, 0.11, 0.26, 10, true);
      }
    });
    return { pots: [], collider: { centre: new Vector3(w / 2, 0.9, h * 0.3), half: new Vector3(w / 2, 0.9, h * 0.3) } };
  },
  boxFan(b, w, h) {
    const hub = new Vector3(w / 2, 0.42, h * 0.5);
    b.surface('#E9E6E2', 0.5, 0.1, 0, 0);
    // Square frame on two feet, grille rings front and back.
    for (const [x, y, sx, sy] of [[hub.x, 0.06, 0.62, 0.06], [hub.x, 0.78, 0.62, 0.06], [hub.x - 0.28, 0.42, 0.06, 0.72], [hub.x + 0.28, 0.42, 0.06, 0.72]] as const) b.box(x, y, hub.z, sx, sy, 0.16);
    b.surface('#C9CDD2', 0.3, 0.8, 0, 0);
    for (const dz of [-0.07, 0.07]) {
      for (const r of [0.12, 0.22]) {
        const ring: Vector3[] = [];
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          ring.push(new Vector3(hub.x + Math.cos(a) * r, hub.y + Math.sin(a) * r, hub.z + dz));
        }
        b.tube(ring, 0.006, 3);
      }
    }
    const blades = new MeshBuilder();
    blades.surface('#7FB6D8', 0.4, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tip = new Vector3(Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0);
      const side = new Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(0.07);
      blades.quad([0, 0, 0.012], [tip.x + side.x, tip.y + side.y, 0.012], [tip.x, tip.y, -0.012], [tip.x - side.x, tip.y - side.y, -0.012]);
      blades.quad([tip.x - side.x, tip.y - side.y, -0.012], [tip.x, tip.y, -0.012], [tip.x + side.x, tip.y + side.y, 0.012], [0, 0, 0.012]);
    }
    blades.surface('#E9E6E2', 0.5, 0.1, 0, 0);
    blades.sphere(0, 0, 0, 0.04, 8, 6);
    return { pots: [], spinner: { geometry: blades.build(), hub, rate: 14 } };
  },
  abuelaPortrait(b, w, _h) {
    // Abuela watches over the back room: an oval portrait over a little shelf with candles.
    const x = w / 2, z = 0.06;
    b.surface('#C9A24A', 0.35, 0.8, 0, 0);
    const oval: Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      oval.push(new Vector3(x + Math.cos(a) * 0.26, 1.62 + Math.sin(a) * 0.34, z));
    }
    b.tube(oval, 0.03, 5);
    b.surface('#F2B88C', 0.85, 0, 0.05, 0);
    b.box(x, 1.62, z - 0.01, 0.46, 0.62, 0.01);
    b.surface('#5A3A2A', 0.85, 0, 0, 0);
    b.sphere(x, 1.72, z + 0.005, 0.11, 10, 8, 1.15);
    b.surface('#E06A8A', 0.8, 0, 0, 0);
    b.box(x, 1.48, z + 0.005, 0.3, 0.16, 0.012);
    b.surface('#8A6448', 0.8, 0, 0, 0);
    b.box(x, 1.12, 0.12, 0.6, 0.04, 0.22);
    for (const dx of [-0.18, 0.18]) {
      b.surface('#F4F1EA', 0.6, 0, 0, 0);
      b.cylinder(x + dx, 1.14, 0.12, 0.025, 0.025, 0.12, 8, true);
      b.surface('#FFC46B', 0.3, 0, 5, 0);
      b.sphere(x + dx, 1.285, 0.12, 0.016, 6, 5, 1.6);
    }
    b.surface('#FF8FB1', 0.7, 0, 0, 0);
    b.sphere(x, 1.2, 0.12, 0.05, 8, 6);
    return { pots: [], glow: { at: new Vector3(x, 0, 0.5), radius: 1.6, color: '#FFC46B', intensity: 0.4 } };
  },
};

/** Whether the item has a model (every item a property can contain at this point in the game). */
export function hasModel(id: PlaceableId): boolean {
  return id in MODELS;
}

export function placeableModel(id: PlaceableId, w: number, h: number): PlaceableModel {
  const build = MODELS[id];
  if (!build) throw new Error(`no model for placeable "${id}"`);
  const b = new MeshBuilder();
  const rest = build(b, w, h);
  return { geometry: b.build(), ...rest };
}

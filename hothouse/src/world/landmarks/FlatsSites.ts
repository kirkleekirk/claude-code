import { wrapAngle } from '@/core/math';
import { WALK_Y } from '../roads/RoadMesher';

/**
 * Where the Palmetto Flats landmarks stand. Each frame is a landmark's front centre in world
 * metres and the way its front faces (yaw 0 faces −Z, north). The walk-in shops export the
 * points the game and the sim need: the door, where a customer stands at the counter, and where
 * the shopkeeper stands behind it. Everything here is fixed, so other code can import it without
 * building the world.
 */
export interface Frame {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

/** A point on a floor with a facing (yaw 0 faces −Z). */
export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/** A local point (and facing) in a frame, in world space, standing on the ground. */
export function spotIn(f: Frame, lx: number, lz: number, lyaw = 0): Spot {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return { x: f.x + lx * c + lz * s, y: WALK_Y, z: f.z - lx * s + lz * c, yaw: wrapAngle(f.yaw + lyaw) };
}

const N = 0;
const S = Math.PI;
const W = Math.PI / 2;

export const FLATS_FRAMES = {
  /** L-shaped strip mall at Halcyon Boulevard and Palmetto Parkway; the lot faces the boulevard. */
  palmettoPlaza: { x: 664, z: 63, yaw: N },
  /** Garden centre facing Palmetto Parkway, nursery yard to its south. */
  sodAlmighty: { x: 572, z: 300, yaw: W },
  /** Corner bodega at Lantern Street, facing the cross street. */
  mamaYolis: { x: 306, z: 134, yaw: N },
  /** The dead mall: its shell faces Sawgrass Trail across the empty car park. */
  theLot: { x: 437, z: 415, yaw: S },
  palmettoPark: { x: 100, z: 300, yaw: N },
  gatorGolf: { x: 437, z: 180, yaw: N },
  mangroveMart: { x: -98, z: 450, yaw: S },
  palmettoGarage: { x: 250, z: 446, yaw: S },
  sudsyFlamingo: { x: 900, z: 32, yaw: N },
  /** The drive-in's screen stands east of Route 9 and faces back toward it. */
  starlite: { x: 1088, z: 200, yaw: W },
} as const satisfies Record<string, Frame>;

/** Clear floor of each walk-in room in its landmark's frame (walls stand outside it). */
export const SOD_ROOM = { x0: -13, x1: 13, z0: 0.2, z1: 18, h: 4.4 } as const;
export const YOLI_ROOM = { x0: -6, x1: 7, z0: 0.2, z1: 12, h: 3.5 } as const;

/** The counter in Sod Almighty: a 4.5 m run parallel to the front, right of the door. */
export const SOD_COUNTER = { x0: 5.5, x1: 10, z0: 4.0, z1: 4.9, top: 1.0 } as const;
/** Mama Yoli's counter, just left of the door. */
export const YOLI_COUNTER = { x0: -5.6, x1: -2.4, z0: 3.4, z1: 4.1, top: 1.0 } as const;

export interface ShopSpots {
  /** Door centre, facing out. */
  readonly door: Spot;
  /** Where a customer stands at the counter, facing it. */
  readonly counter: Spot;
  /** Where the shopkeeper stands behind the counter, facing the customer. */
  readonly clerk: Spot;
}

const sod = FLATS_FRAMES.sodAlmighty;
const sodMid = (SOD_COUNTER.x0 + SOD_COUNTER.x1) / 2;
export const SOD_ALMIGHTY_SPOTS: ShopSpots & { readonly yardDoor: Spot } = {
  door: spotIn(sod, 0, SOD_ROOM.z0, 0),
  counter: spotIn(sod, sodMid, SOD_COUNTER.z0 - 0.85, S),
  clerk: spotIn(sod, sodMid, SOD_COUNTER.z1 + 0.85, 0),
  /** The side door from the shop floor into the fenced nursery yard. */
  yardDoor: spotIn(sod, SOD_ROOM.x0, 12, W),
};

const yoli = FLATS_FRAMES.mamaYolis;
const yoliMid = (YOLI_COUNTER.x0 + YOLI_COUNTER.x1) / 2;
export const MAMA_YOLIS_SPOTS: ShopSpots = {
  door: spotIn(yoli, -1, YOLI_ROOM.z0, 0),
  counter: spotIn(yoli, yoliMid, YOLI_COUNTER.z0 - 0.85, S),
  clerk: spotIn(yoli, yoliMid, YOLI_COUNTER.z1 + 0.85, 0),
};

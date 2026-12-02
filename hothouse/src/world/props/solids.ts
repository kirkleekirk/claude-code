import type { TrimeshAccumulator } from '../ChunkGrid';

/**
 * Static collision for small solid things (fences, posts, poles, trunks) folded into the city's
 * one static trimesh, so thousands of them cost a single collider.
 */

/** An oriented box (yaw about Y) as 12 triangles. */
export function addBoxCollider(col: TrimeshAccumulator, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw = 0): void {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Local (x, z) → world: x' = x c + z s, z' = −x s + z c (matching the building frames).
  const p = (x: number, y: number, z: number): [number, number, number] => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
  const v = [
    p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, -hy, hz), p(-hx, -hy, hz),
    p(-hx, hy, -hz), p(hx, hy, -hz), p(hx, hy, hz), p(-hx, hy, hz),
  ];
  const q = (a: number, b: number, cc: number, d: number) => col.addQuad(v[a]!, v[b]!, v[cc]!, v[d]!);
  q(0, 1, 5, 4);
  q(1, 2, 6, 5);
  q(2, 3, 7, 6);
  q(3, 0, 4, 7);
  q(4, 5, 6, 7);
  q(3, 2, 1, 0);
}

/** A vertical prism (poles, trunks) with `sides` faces and a top cap. */
export function addPrismCollider(col: TrimeshAccumulator, x: number, z: number, y0: number, y1: number, r: number, sides = 6): void {
  const ring: Array<[number, number]> = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    ring.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
  }
  for (let i = 0; i < sides; i++) {
    const a = ring[i]!, b = ring[(i + 1) % sides]!;
    col.addQuad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
  }
  for (let i = 1; i < sides - 1; i++) {
    const a = ring[0]!, b = ring[i]!, c = ring[i + 1]!;
    col.addTriangle([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]]);
  }
}

/** A pole or trunk a car must not pass through (world space). */
export interface PoleSolid {
  x: number;
  z: number;
  /** Base height and height of the solid part. */
  y: number;
  h: number;
  r: number;
}

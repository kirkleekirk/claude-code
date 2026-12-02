/**
 * Map view maths (pure and DOM-free so it can be unit-tested). World metres: +X east, −Z north;
 * the screen shows north up, so screen x follows world x and screen y follows world z.
 */

export interface MapView {
  /** World point at the centre of the canvas. */
  cx: number;
  cz: number;
  /** Pixels per metre. */
  scale: number;
}

export interface ViewLimits {
  /** The world spans −half…half on both axes. */
  half: number;
  minScale: number;
  maxScale: number;
}

export function toScreen(v: MapView, w: number, h: number, x: number, z: number): [number, number] {
  return [(x - v.cx) * v.scale + w / 2, (z - v.cz) * v.scale + h / 2];
}

export function toWorld(v: MapView, w: number, h: number, sx: number, sy: number): [number, number] {
  return [(sx - w / 2) / v.scale + v.cx, (sy - h / 2) / v.scale + v.cz];
}

/** The scale at which the whole world fits the canvas. */
export function fitScale(half: number, w: number, h: number): number {
  return Math.min(w, h) / (2 * half);
}

/** Keep the zoom inside its limits and the centre over the world. */
export function clampView(v: MapView, lim: ViewLimits): MapView {
  const scale = Math.min(lim.maxScale, Math.max(lim.minScale, v.scale));
  const cx = Math.min(lim.half, Math.max(-lim.half, v.cx));
  const cz = Math.min(lim.half, Math.max(-lim.half, v.cz));
  return { cx, cz, scale };
}

/** Zoom by `factor` around a screen point, keeping the world point under it in place. */
export function zoomAt(v: MapView, w: number, h: number, sx: number, sy: number, factor: number, lim: ViewLimits): MapView {
  const [wx, wz] = toWorld(v, w, h, sx, sy);
  const scale = Math.min(lim.maxScale, Math.max(lim.minScale, v.scale * factor));
  // After scaling, put (wx, wz) back under (sx, sy).
  const cx = wx - (sx - w / 2) / scale;
  const cz = wz - (sy - h / 2) / scale;
  return clampView({ cx, cz, scale }, lim);
}

/** Drag the map by screen pixels (the world moves with the pointer). */
export function panBy(v: MapView, dx: number, dy: number, lim: ViewLimits): MapView {
  return clampView({ cx: v.cx - dx / v.scale, cz: v.cz - dy / v.scale, scale: v.scale }, lim);
}

export interface Pickable {
  readonly x: number;
  readonly z: number;
}

/** The item drawn nearest a screen point, within `radius` pixels, or null. */
export function pickNearest<T extends Pickable>(items: readonly T[], v: MapView, w: number, h: number, sx: number, sy: number, radius: number): T | null {
  let best: T | null = null;
  let bestD = radius;
  for (const it of items) {
    const [px, py] = toScreen(v, w, h, it.x, it.z);
    const d = Math.hypot(px - sx, py - sy);
    if (d <= bestD) {
      bestD = d;
      best = it;
    }
  }
  return best;
}

/** Screen angle (radians, clockwise from up) of a facing where 0 faces −Z and yaw turns toward −X. */
export function headingAngle(yaw: number): number {
  return -yaw;
}

/** Axis-aligned bounds of a polyline, for culling. */
export function boundsOf(points: ReadonlyArray<readonly [number, number]>): [number, number, number, number] {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of points) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return [x0, z0, x1, z1];
}

/** True when the bounds touch the visible world rectangle (with a margin in pixels). */
export function visible(b: readonly [number, number, number, number], v: MapView, w: number, h: number, margin = 24): boolean {
  const [x0, z0] = toWorld(v, w, h, -margin, -margin);
  const [x1, z1] = toWorld(v, w, h, w + margin, h + margin);
  return b[2] >= x0 && b[0] <= x1 && b[3] >= z0 && b[1] <= z1;
}

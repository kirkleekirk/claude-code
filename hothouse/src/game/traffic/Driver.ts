import { clamp, smoothstep } from '@/core/math';
import type { Vehicle } from '@/vehicles/Vehicle';
import type { RoutePoint } from '@/world/roads/router';

/** A point on a lane path (x, z). */
export type PathPoint = readonly [number, number];

/** Something a driver must not run into: a car or a person, as a point with a radius. */
export interface Obstacle {
  x: number;
  z: number;
  radius: number;
}

/** Comfortable braking used to plan stops (m/s²). */
const DECEL = 3.2;
/** Gap kept to whatever is stopped ahead (m). */
const GAP = 6.5;
/** Width of the lane corridor checked for obstacles (m either side of the car's centreline). */
const CORRIDOR = 2.1;

/**
 * Offset a centreline route into its travel lane: each point moves `lanes[i]` metres to the right
 * of the direction of travel (traffic keeps right in Halcyon Bay).
 */
export function lanePath(points: readonly RoutePoint[], lanes: readonly number[]): PathPoint[] {
  const out: PathPoint[] = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)]!, b = points[Math.min(n - 1, i + 1)]!;
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    // Right of travel: facing −Z (north) the right is +X.
    const off = lanes[i] ?? 0;
    out.push([points[i]![0] - dz * off, points[i]![1] + dx * off]);
  }
  return out;
}

/**
 * An AI at the wheel. Pure-pursuit steering follows a lane path; cruise control slows for bends,
 * for anything in the lane ahead and for the end of the path, where the car stops and holds. It
 * writes `vehicle.controls` every fixed step and leaves the rest to the car's own physics, so AI
 * cars slide, bump and bounce exactly like the player's.
 */
export class Driver {
  /** Metres along the path to the car's nearest point. */
  progress = 0;
  /** Speed the driver wants on a straight (m/s). Scripts change it (a patrol slowing to look). */
  cruise: number;
  /** True once stopped at the end of the path. */
  done = false;
  readonly length: number;
  private seg = 0;
  private readonly cum: Float64Array;

  constructor(readonly vehicle: Vehicle, readonly path: readonly PathPoint[], cruise: number) {
    this.cruise = cruise;
    this.cum = new Float64Array(path.length);
    for (let i = 1; i < path.length; i++) this.cum[i] = this.cum[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]);
    this.length = this.cum[path.length - 1] ?? 0;
  }

  /** Point `s` metres along the path (clamped), written into `out`. */
  pointAt(s: number, out: { x: number; z: number }): { x: number; z: number } {
    const p = this.path;
    if (p.length < 2) {
      out.x = p[0]?.[0] ?? 0;
      out.z = p[0]?.[1] ?? 0;
      return out;
    }
    s = clamp(s, 0, this.length);
    let i = Math.min(this.seg, p.length - 2);
    while (i > 0 && this.cum[i]! > s) i--;
    while (i < p.length - 2 && this.cum[i + 1]! < s) i++;
    const segLen = this.cum[i + 1]! - this.cum[i]!;
    const t = segLen > 1e-6 ? (s - this.cum[i]!) / segLen : 0;
    out.x = p[i]![0] + (p[i + 1]![0] - p[i]![0]) * t;
    out.z = p[i]![1] + (p[i + 1]![1] - p[i]![1]) * t;
    return out;
  }

  /** Heading change (radians) between the path at `a` and at `b` metres. */
  private bend(a: number, b: number): number {
    const p0 = this.pointAt(a, { x: 0, z: 0 }), p1 = this.pointAt(a + 4, { x: 0, z: 0 });
    const q0 = this.pointAt(b, { x: 0, z: 0 }), q1 = this.pointAt(b + 4, { x: 0, z: 0 });
    const h0 = Math.atan2(p1.x - p0.x, p1.z - p0.z), h1 = Math.atan2(q1.x - q0.x, q1.z - q0.z);
    return Math.abs(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)));
  }

  /** Track progress: project the car onto the segments around the last one. */
  private track(x: number, z: number): void {
    const p = this.path;
    let best = Infinity;
    for (let i = Math.max(0, this.seg - 1); i < Math.min(p.length - 1, this.seg + 5); i++) {
      const ax = p[i]![0], az = p[i]![1], bx = p[i + 1]![0], bz = p[i + 1]![1];
      const dx = bx - ax, dz = bz - az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
      const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
      if (d < best) {
        best = d;
        this.seg = i;
        this.progress = this.cum[i]! + Math.sqrt(l2) * t;
      }
    }
  }

  /** Steer, throttle and brake for one fixed step. `obstacles` are checked in the lane ahead. */
  fixed(_dt: number, obstacles: readonly Obstacle[] = []): void {
    const v = this.vehicle;
    const c = v.controls;
    if (this.path.length < 2) {
      this.hold();
      return;
    }
    const pos = v.position;
    const yaw = v.yaw;
    this.track(pos.x, pos.z);
    const speed = v.speed;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);

    // Steering: pure pursuit on a point further ahead the faster we go.
    const look = clamp(4.5 + Math.abs(speed) * 0.85, 6, 22);
    const target = this.pointAt(this.progress + look, { x: 0, z: 0 });
    const dx = target.x - pos.x, dz = target.z - pos.z;
    const lat = dx * rx + dz * rz;
    const L2 = Math.max(dx * dx + dz * dz, 1);
    const h = v.def.handling;
    const delta = Math.atan((2 * lat * v.def.body.wheelbase) / L2);
    const lock = h.steerLock + (h.steerLockFast - h.steerLock) * smoothstep(0, 0.85, clamp(Math.abs(speed) / h.topSpeed, 0, 1.2));
    c.steer = clamp(delta / lock, -1, 1);

    // Speed: the slowest of cruise, the bend ahead, the end of the path and the lane ahead.
    const remaining = this.length - this.progress;
    let want = this.cruise;
    const turn = Math.max(this.bend(this.progress, this.progress + 14), this.bend(this.progress + 8, this.progress + 26));
    want = Math.min(want, Math.max(4.5, this.cruise * (1 - turn / 1.7)));
    want = Math.min(want, Math.sqrt(2 * DECEL * Math.max(0, remaining - 1.5)));
    for (const o of obstacles) {
      const ox = o.x - pos.x, oz = o.z - pos.z;
      const ahead = ox * fx + oz * fz;
      const side = ox * rx + oz * rz;
      if (ahead <= 0 || ahead > 40 || Math.abs(side) > CORRIDOR + o.radius) continue;
      want = Math.min(want, Math.sqrt(2 * DECEL * Math.max(0, ahead - GAP - o.radius)));
    }
    if (want < 0.4 && Math.abs(speed) < 1.2) {
      this.done = remaining < 3;
      this.hold();
      return;
    }
    c.handbrake = false;
    const err = want - speed;
    // A little throttle holds speed on a straight; braking near a standstill would select reverse.
    c.throttle = err > -0.3 ? clamp(err * 0.45 + 0.1, 0, 1) : 0;
    c.brake = err < -0.6 && speed > 1 ? clamp(-err * 0.28, 0, 1) : 0;
    c.boost = false;
  }

  /** Stand still: the handbrake holds the car (only ever pulled near a standstill). */
  hold(): void {
    const c = this.vehicle.controls;
    c.throttle = 0;
    c.brake = 0;
    c.steer = 0;
    c.boost = false;
    c.handbrake = true;
  }
}

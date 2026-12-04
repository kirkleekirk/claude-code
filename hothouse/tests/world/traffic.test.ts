import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { Driver, lanePath, type PathPoint } from '@/game/traffic/Driver';
import { PassingShower } from '@/game/weather/PassingShower';
import { WEATHER_PRESETS } from '@/render/env/weatherPresets';
import type { WeatherInput } from '@/render/api';
import { VEHICLES } from '@/vehicles/defs';
import type { Vehicle } from '@/vehicles/Vehicle';
import { buildCityGraph } from '@/world/plan/cityPlan';
import { PLACE_SPOTS } from '@/world/places';
import { Router } from '@/world/roads/router';

/** Just enough of a car for the driver: a pose, a speed and controls. */
function fakeCar(x: number, z: number, yaw: number, speed: number): Vehicle {
  return {
    position: new Vector3(x, 0, z), yaw, speed, def: VEHICLES.marshal!,
    controls: { throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false },
  } as unknown as Vehicle;
}

describe('lanePath', () => {
  it('keeps right: heading north the lane sits east of the centreline', () => {
    const p = lanePath([[0, 0], [0, -50], [0, -100]], [3, 3, 3]);
    for (const [x] of p) expect(x).toBeCloseTo(3);
  });

  it('heading east the lane sits south (+Z)', () => {
    const p = lanePath([[0, 0], [50, 0]], [2.5, 2.5]);
    for (const [, z] of p) expect(z).toBeCloseTo(2.5);
  });
});

describe('Driver', () => {
  const straight: PathPoint[] = [[0, 0], [0, -200]];

  it('steers toward the path: a car left of a northbound lane steers right', () => {
    const car = fakeCar(-3, -20, 0, 8);
    new Driver(car, straight, 10).fixed(1 / 60);
    expect(car.controls.steer).toBeGreaterThan(0.05);
  });

  it('accelerates below cruise and brakes well above it', () => {
    const slow = fakeCar(0, -20, 0, 2);
    new Driver(slow, straight, 12).fixed(1 / 60);
    expect(slow.controls.throttle).toBeGreaterThan(0.5);
    const fast = fakeCar(0, -20, 0, 24);
    new Driver(fast, straight, 12).fixed(1 / 60);
    expect(fast.controls.throttle).toBe(0);
    expect(fast.controls.brake).toBeGreaterThan(0);
  });

  it('slows for something stopped in the lane ahead, not for something beside it', () => {
    const car = fakeCar(0, -20, 0, 12);
    new Driver(car, straight, 12).fixed(1 / 60, [{ x: 0.5, z: -34, radius: 2.2 }]);
    expect(car.controls.brake).toBeGreaterThan(0);
    const clear = fakeCar(0, -20, 0, 12);
    new Driver(clear, straight, 12).fixed(1 / 60, [{ x: 6, z: -34, radius: 0.6 }]);
    expect(clear.controls.brake).toBe(0);
  });

  it('stops and holds at the end of the path', () => {
    const car = fakeCar(0, -199, 0, 0.3);
    const d = new Driver(car, straight, 12);
    d.fixed(1 / 60);
    expect(d.done).toBe(true);
    expect(car.controls.handbrake).toBe(true);
    expect(car.controls.throttle).toBe(0);
  });

  it('drives a real route: the patrol pass past the boardwalk follows the Strand', () => {
    const router = new Router(buildCityGraph());
    const b = PLACE_SPOTS.boardwalk;
    const road = router.snapHeading(b.x, b.z)!;
    expect(road).not.toBeNull();
    const r = router.route(road.x - road.dx * 150, road.z - road.dz * 150, road.x + road.dx * 150, road.z + road.dz * 150)!;
    expect(r.length).toBeGreaterThan(250);
    expect(r.length).toBeLessThan(400);
    const d = new Driver(fakeCar(0, 0, 0, 0), lanePath(r.points, r.lanes), 9);
    // The lane passes within a stone's throw of the boardwalk spot.
    let closest = Infinity;
    for (let s = 0; s <= d.length; s += 5) {
      const p = d.pointAt(s, { x: 0, z: 0 });
      closest = Math.min(closest, Math.hypot(p.x - b.x, p.z - b.z));
    }
    expect(closest).toBeLessThan(60);
  });
});

describe('PassingShower', () => {
  it('rains, soaks the streets, then dries and hands the weather back as it was', () => {
    const w: WeatherInput = { ...WEATHER_PRESETS.clear };
    const shower = new PassingShower(w);
    let peakRain = 0, peakWet = 0;
    for (let t = 0; t < 400 && !shower.done; t += 0.5) {
      shower.update(0.5);
      peakRain = Math.max(peakRain, w.rain);
      peakWet = Math.max(peakWet, w.wetness);
    }
    expect(peakRain).toBeGreaterThan(0.4);
    expect(peakWet).toBeGreaterThan(0.9);
    expect(shower.done).toBe(true);
    expect(w).toEqual(WEATHER_PRESETS.clear);
  });

  it('keeps the streets wet for minutes after the rain stops', () => {
    const w: WeatherInput = { ...WEATHER_PRESETS.clear };
    const shower = new PassingShower(w);
    for (let t = 0; t < 120; t += 0.5) shower.update(0.5);
    expect(w.rain).toBe(0);
    expect(w.wetness).toBeGreaterThan(0.5);
  });
});

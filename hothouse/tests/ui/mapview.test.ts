import { describe, expect, it } from 'vitest';
import { boundsOf, clampView, fitScale, headingAngle, panBy, pickNearest, toScreen, toWorld, visible, zoomAt, type MapView } from '@/ui/game/map/view';

const LIM = { half: 1400, minScale: 0.1, maxScale: 4 };
const W = 800;
const H = 500;

describe('map view', () => {
  const v: MapView = { cx: 100, cz: -200, scale: 0.5 };

  it('puts the view centre in the middle, north up and east right', () => {
    expect(toScreen(v, W, H, 100, -200)).toEqual([400, 250]);
    const [ex] = toScreen(v, W, H, 200, -200);
    expect(ex).toBeGreaterThan(400);
    const [, ny] = toScreen(v, W, H, 100, -300);
    expect(ny).toBeLessThan(250);
  });

  it('round-trips screen and world coordinates', () => {
    for (const [x, z] of [[0, 0], [-640, 330], [1200, -1200]] as const) {
      const [sx, sy] = toScreen(v, W, H, x, z);
      const [wx, wz] = toWorld(v, W, H, sx, sy);
      expect(wx).toBeCloseTo(x);
      expect(wz).toBeCloseTo(z);
    }
  });

  it('zooms around the pointer without moving the point under it', () => {
    const before = toWorld(v, W, H, 610, 90);
    const z = zoomAt(v, W, H, 610, 90, 2, LIM);
    expect(z.scale).toBeCloseTo(1);
    const after = toWorld(z, W, H, 610, 90);
    expect(after[0]).toBeCloseTo(before[0]);
    expect(after[1]).toBeCloseTo(before[1]);
  });

  it('clamps zoom and keeps the centre over the world', () => {
    expect(zoomAt(v, W, H, 400, 250, 100, LIM).scale).toBe(4);
    expect(zoomAt(v, W, H, 400, 250, 0.001, LIM).scale).toBe(0.1);
    const far = clampView({ cx: 9000, cz: -9000, scale: 1 }, LIM);
    expect(far.cx).toBe(1400);
    expect(far.cz).toBe(-1400);
  });

  it('drags the world with the pointer', () => {
    const p = panBy(v, 50, -20, LIM);
    expect(p.cx).toBeCloseTo(0);
    expect(p.cz).toBeCloseTo(-160);
  });

  it('fits the whole world in the smaller side', () => {
    expect(fitScale(1400, 800, 560)).toBeCloseTo(560 / 2800);
  });

  it('picks the nearest mark within the radius', () => {
    const items = [{ id: 'a', x: 100, z: -200 }, { id: 'b', x: 140, z: -200 }, { id: 'c', x: 900, z: 900 }];
    expect(pickNearest(items, v, W, H, 402, 251, 20)?.id).toBe('a');
    expect(pickNearest(items, v, W, H, 418, 250, 20)?.id).toBe('b');
    expect(pickNearest(items, v, W, H, 700, 20, 20)).toBeNull();
  });

  it('culls by bounds and turns the arrow toward the facing', () => {
    const b = boundsOf([[0, 0], [10, -5], [-3, 8]]);
    expect(b).toEqual([-3, -5, 10, 8]);
    expect(visible(b, { cx: 0, cz: 0, scale: 1 }, W, H)).toBe(true);
    expect(visible(b, { cx: 5000, cz: 0, scale: 1 }, W, H)).toBe(false);
    expect(headingAngle(0)).toBeCloseTo(0);
    expect(headingAngle(Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
  });
});

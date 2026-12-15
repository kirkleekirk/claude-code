/* Rampart Rumble — camera: multi-target framing with look-ahead, arena locks, trauma
   shake (smooth noise, offset + roll, settings-scaled), zoom punch, cinematic dollies. */
'use strict';

RR.Camera = function () {
  const C = {
    x: RR.W / 2, y: RR.H / 2, zoom: 1, tx: RR.W / 2, ty: RR.H / 2, tzoom: 1,
    px: RR.W / 2, py: RR.H / 2, pzoom: 1,              // previous (for interpolation)
    trauma: 0, shakeX: 0, shakeY: 0, roll: 0, t: Math.random() * 100,
    punch: RR.Spring.make(0), lock: null, minX: -1e9, maxX: 1e9,
    dolly: null, look: 0, // look-ahead
    get left() { return C.x - RR.W / 2 / C.zoom; }, get right() { return C.x + RR.W / 2 / C.zoom; },
    addTrauma(a) { C.trauma = Math.min(1, C.trauma + a); },
    kick(z) { C.punch.v += z; },
    setLock(x0, x1) { C.lock = x0 === null ? null : [x0, x1]; },
    snap() { C.x = C.tx; C.y = C.ty; C.zoom = C.tzoom; C.px = C.x; C.py = C.y; C.pzoom = C.zoom; },
    /** frame a set of points [{x, y, w}] (w = weight). Players weigh 1, enemies less. */
    frame(points, lead) {
      if (C.dolly) return;
      let x0 = 1e9, x1 = -1e9, sw = 0, sx = 0;
      for (const p of points) { if (p.w <= 0) continue; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); sx += p.x * p.w; sw += p.w; }
      if (!sw) return;
      C.look += ((lead || 0) - C.look) * 0.04;
      let cx = (x0 + x1) / 2 * 0.6 + (sx / sw) * 0.4 + C.look;
      const span = x1 - x0;
      // zoom out slightly when players spread (co-op), never below 0.86
      C.tzoom = RR.M.clamp(1 - Math.max(0, span - 900) / 4000, 0.86, 1);
      const half = RR.W / 2 / C.tzoom;
      let lo = C.minX + half, hi = C.maxX - half;
      if (C.lock) { lo = Math.max(lo, C.lock[0] + half); hi = Math.min(hi, C.lock[1] - half); }
      if (lo > hi) cx = (lo + hi) / 2; else cx = RR.M.clamp(cx, lo, hi);
      C.tx = cx;
    },
    update() {
      C.px = C.x; C.py = C.y; C.pzoom = C.zoom;
      if (C.dolly) {
        const d = C.dolly; d.t++;
        const u = RR.Ease[d.ease || 'inOutCubic'](RR.M.clamp01(d.t / d.dur));
        C.x = d.x0 + (d.x1 - d.x0) * u; C.y = d.y0 + (d.y1 - d.y0) * u; C.zoom = d.z0 + (d.z1 - d.z0) * u;
        if (d.t >= d.dur && !d.hold) C.dolly = null;
      } else {
        C.x += (C.tx - C.x) * 0.09; C.y += (C.ty - C.y) * 0.09; C.zoom += (C.tzoom - C.zoom) * 0.06;
      }
      RR.Spring.step(C.punch, 0, 0.2, 0.68);
      // trauma shake
      C.t += 1;
      const mult = RR.Settings ? RR.Settings.data.shake / 100 : 1;
      const s = C.trauma * C.trauma * mult;
      const n = (a, b) => Math.sin(C.t * a + b) * 0.6 + Math.sin(C.t * a * 2.13 + b * 1.7) * 0.4;
      C.shakeX = 22 * s * n(0.71, 1.3); C.shakeY = 16 * s * n(0.83, 4.1); C.roll = 0.028 * s * n(0.37, 2.2);
      C.trauma = Math.max(0, C.trauma - 1.6 / 60);
    },
    /** start a dolly: {x, y, zoom, dur, ease, hold} */
    dollyTo(o) { C.dolly = { x0: C.x, y0: C.y, z0: C.zoom, x1: o.x ?? C.x, y1: o.y ?? C.y, z1: o.zoom ?? C.zoom, dur: o.dur || 60, t: 0, ease: o.ease, hold: o.hold }; },
    release() { C.dolly = null; },
    /** apply view transform (interpolated) onto ctx already in logical base transform */
    apply(ctx, alpha, parallax = 1) {
      const x = C.px + (C.x - C.px) * alpha, y = C.py + (C.y - C.py) * alpha;
      const z = (C.pzoom + (C.zoom - C.pzoom) * alpha) * (1 + C.punch.x);
      ctx.translate(RR.W / 2, RR.H / 2);
      ctx.rotate(C.roll * parallax);
      ctx.scale(z, z);
      ctx.translate(-(x * parallax + C.shakeX * parallax), -(y + C.shakeY * parallax));
    },
    /** view x for a parallax layer (interpolated) */
    viewX(alpha) { return C.px + (C.x - C.px) * alpha; },
    viewZoom(alpha) { return (C.pzoom + (C.zoom - C.pzoom) * alpha) * (1 + C.punch.x); },
  };
  return C;
};

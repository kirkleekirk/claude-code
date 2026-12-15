/* Rampart Rumble — vector "pen": path commands, shape builders, and the
   two-pass outline + cel-shading display list (Art Bible §1.1, §1.2).

   Path commands are flat number arrays in part-local space:
     0 x y            moveTo
     1 x y            lineTo
     2 cx cy x y      quadraticCurveTo
     3 ax ay bx by x y bezierCurveTo
     4                closePath
   They are transformed point-by-point into world space at draw time, so a part
   can be squashed 60 % and its outline is still exactly 6 / 3.5 px wide. */
'use strict';

RR.Shape = (function () {
  const K = 0.5522847498;
  function bbox(c) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < c.length;) {
      const op = c[i++]; const n = op === 0 || op === 1 ? 2 : op === 2 ? 4 : op === 3 ? 6 : 0;
      for (let j = 0; j < n; j += 2) {
        const x = c[i + j], y = c[i + j + 1];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      i += n;
    }
    c.bb = [x0, y0, x1, y1];
    return c;
  }
  function ellipse(cx, cy, rx, ry, rot = 0) {
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const p = (x, y) => [cx + x * cs - y * sn, cy + x * sn + y * cs];
    const pts = [
      p(rx, 0), p(rx, ry * K), p(rx * K, ry), p(0, ry), p(-rx * K, ry), p(-rx, ry * K), p(-rx, 0),
      p(-rx, -ry * K), p(-rx * K, -ry), p(0, -ry), p(rx * K, -ry), p(rx, -ry * K), p(rx, 0)];
    const c = [0, pts[0][0], pts[0][1]];
    for (let i = 1; i < 13; i += 3) c.push(3, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]);
    c.push(4);
    return bbox(c);
  }
  const circle = (cx, cy, r) => ellipse(cx, cy, r, r);
  /* Smooth closed Catmull-Rom blob through points. A point [x, y, 1] is a sharp corner.
     k = tangent scale (1/6 = classic Catmull-Rom; higher = puffier). */
  function blob(pts, k = 1 / 6) {
    const n = pts.length, c = [0, pts[0][0], pts[0][1]];
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = p1[2] ? [p1[0], p1[1]] : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
      const c2 = p2[2] ? [p2[0], p2[1]] : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
      c.push(3, c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
    }
    c.push(4);
    return bbox(c);
  }
  /* open smooth curve (for strokes) */
  function curve(pts, k = 1 / 6) {
    const n = pts.length, c = [0, pts[0][0], pts[0][1]];
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      c.push(3, p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k,
        p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
    }
    return bbox(c);
  }
  function poly(pts, closed = true) {
    const c = [0, pts[0][0], pts[0][1]];
    for (let i = 1; i < pts.length; i++) c.push(1, pts[i][0], pts[i][1]);
    if (closed) c.push(4);
    return bbox(c);
  }
  function rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); const k = r * (1 - K);
    return bbox([0, x + r, y, 1, x + w - r, y, 3, x + w - k, y, x + w, y + k, x + w, y + r,
      1, x + w, y + h - r, 3, x + w, y + h - k, x + w - k, y + h, x + w - r, y + h,
      1, x + r, y + h, 3, x + k, y + h, x, y + h - k, x, y + h - r,
      1, x, y + r, 3, x, y + k, x + k, y, x + r, y, 4]);
  }
  /* tiny absolute SVG path parser: M L Q C Z H V (uppercase, absolute) */
  function svg(d) {
    const tok = d.match(/[MLQCZHV]|-?\d*\.?\d+(?:e-?\d+)?/gi);
    const c = []; let i = 0, cmd = '', cx = 0, cy = 0;
    const num = () => parseFloat(tok[i++]);
    while (i < tok.length) {
      if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++].toUpperCase();
      switch (cmd) {
        case 'M': cx = num(); cy = num(); c.push(0, cx, cy); cmd = 'L'; break;
        case 'L': cx = num(); cy = num(); c.push(1, cx, cy); break;
        case 'H': cx = num(); c.push(1, cx, cy); break;
        case 'V': cy = num(); c.push(1, cx, cy); break;
        case 'Q': { const a = num(), b = num(); cx = num(); cy = num(); c.push(2, a, b, cx, cy); break; }
        case 'C': { const a = num(), b = num(), e = num(), f = num(); cx = num(); cy = num(); c.push(3, a, b, e, f, cx, cy); break; }
        case 'Z': c.push(4); break;
        default: i++;
      }
    }
    return bbox(c);
  }
  /* Filled tapered stroke along a smooth centre-line (hand-inked lines). */
  function taper(pts, w, opts = {}) {
    const start = opts.start ?? 0.15, end = opts.end ?? 0.15, steps = opts.steps || 14;
    // sample the Catmull-Rom curve
    const S = [];
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      const seg = Math.max(2, Math.round(steps / (n - 1)));
      for (let s = 0; s < seg; s++) {
        const t = s / seg, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c2, d) => 0.5 * ((2 * b) + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
        S.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    S.push([pts[n - 1][0], pts[n - 1][1]]);
    const L = [], R = [];
    for (let i = 0; i < S.length; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const u = i / (S.length - 1);
      const prof = Math.min(1, start > 0 ? u / start : 1, end > 0 ? (1 - u) / end : 1);
      const hw = (w / 2) * (0.18 + 0.82 * Math.sin(Math.min(1, prof) * Math.PI / 2));
      L.push([S[i][0] - dy * hw, S[i][1] + dx * hw]); R.push([S[i][0] + dy * hw, S[i][1] - dx * hw]);
    }
    const c = [0, L[0][0], L[0][1]];
    for (let i = 1; i < L.length; i++) c.push(1, L[i][0], L[i][1]);
    for (let i = R.length - 1; i >= 0; i--) c.push(1, R[i][0], R[i][1]);
    c.push(4);
    return bbox(c);
  }
  function join(...parts) { const c = []; for (const p of parts) for (let i = 0; i < p.length; i++) c.push(p[i]); return bbox(c); }
  /* bake a transform into commands (authoring helper) */
  function xform(src, x = 0, y = 0, rot = 0, sx = 1, sy = 1) {
    const cs = Math.cos(rot), sn = Math.sin(rot), c = [];
    const T = (px, py) => { const X = px * sx, Y = py * sy; return [X * cs - Y * sn + x, X * sn + Y * cs + y]; };
    for (let i = 0; i < src.length;) {
      const op = src[i++]; c.push(op);
      const n = op === 0 || op === 1 ? 2 : op === 2 ? 4 : op === 3 ? 6 : 0;
      for (let j = 0; j < n; j += 2) { const p = T(src[i + j], src[i + j + 1]); c.push(p[0], p[1]); }
      i += n;
    }
    return bbox(c);
  }
  const mirrorX = src => xform(src, 0, 0, 0, -1, 1);
  return { ellipse, circle, blob, curve, poly, rrect, svg, taper, join, xform, mirrorX, bbox };
})();

/* ---------------------------------------------------------------- emit */
RR.Pen = (function () {
  const M = RR.Mat;
  /** Append cmds to ctx's current path, transformed by m and offset (dx, dy). */
  function emit(ctx, c, m, dx = 0, dy = 0) {
    const a = m[0], b = m[1], cc = m[2], d = m[3], e = m[4] + dx, f = m[5] + dy;
    for (let i = 0; i < c.length;) {
      switch (c[i++]) {
        case 0: { const x = c[i++], y = c[i++]; ctx.moveTo(a * x + cc * y + e, b * x + d * y + f); break; }
        case 1: { const x = c[i++], y = c[i++]; ctx.lineTo(a * x + cc * y + e, b * x + d * y + f); break; }
        case 2: {
          const x1 = c[i++], y1 = c[i++], x = c[i++], y = c[i++];
          ctx.quadraticCurveTo(a * x1 + cc * y1 + e, b * x1 + d * y1 + f, a * x + cc * y + e, b * x + d * y + f); break;
        }
        case 3: {
          const x1 = c[i++], y1 = c[i++], x2 = c[i++], y2 = c[i++], x = c[i++], y = c[i++];
          ctx.bezierCurveTo(a * x1 + cc * y1 + e, b * x1 + d * y1 + f, a * x2 + cc * y2 + e, b * x2 + d * y2 + f, a * x + cc * y + e, b * x + d * y + f); break;
        }
        case 4: ctx.closePath(); break;
        default: return;
      }
    }
  }
  const scratch = new Float64Array(2);

  /* ------------------------------------------------------ display list
     Item kinds:
       'shape' : cmds in local space + matrix; cel-shaded fill
       'tube'  : rubber-hose limb through 3 world points (a, joint, b)
       'fn'    : custom painter fn(ctx, item, pass) for odd parts
     Every item takes part in pass 1 (silhouette ink) unless sil === false. */
  function makeItem() {
    return {
      kind: 'shape', z: 0, m: M.make(), cmds: null, fill: '#ff00ff', sh: null, shade: 1, line: true, sil: true, sheen: true,
      hi: null, hiAlpha: 1, metal: false, detail: null, data: null, flat: false,
      ax: 0, ay: 0, jx: 0, jy: 0, bx: 0, by: 0, w: 10, fill2: null, bend: 0.8, cuff: 0, lames: null, fn: null, order: 0,
      ls: 1,
    };
  }
  function List(cap = 96) {
    const items = []; for (let i = 0; i < cap; i++) items.push(makeItem());
    const sorted = [];
    let n = 0;
    const L = {
      items, get count() { return n; },
      /* ink scale for the items added next: a puppet sets its own body scale here so its
         lines keep the same weight relative to the body at any size (Flash-style strokes) */
      ls: 1,
      reset() { n = 0; L.ls = 1; },
      /** add a shaded shape. m is copied. */
      shape(z, m, cmds, fill, opts) {
        const it = items[n] || (items[n] = makeItem()); n++;
        it.kind = 'shape'; it.z = z; it.order = n; it.ls = L.ls; M.copy(it.m, m); it.cmds = cmds; it.fill = fill;
        it.sh = RR.Color.shade(fill);
        it.shade = 1; it.line = true; it.sil = true; it.hi = null; it.hiAlpha = 1; it.metal = false;
        it.detail = null; it.data = null; it.flat = false;
        if (opts) Object.assign(it, opts);
        return it;
      },
      tube(z, ax, ay, jx, jy, bx, by, w, fill, fill2, opts) {
        const it = items[n] || (items[n] = makeItem()); n++;
        it.kind = 'tube'; it.z = z; it.order = n; it.ls = L.ls; it.ax = ax; it.ay = ay; it.jx = jx; it.jy = jy; it.bx = bx; it.by = by;
        it.w = w; it.fill = fill; it.fill2 = fill2 || fill; it.sh = RR.Color.shade(fill); it.bend = 0.8; it.cuff = 0;
        it.sil = true; it.line = true; it.flat = false; it.detail = null; it.data = null; it.sheen = true; it.lames = null;
        if (opts) Object.assign(it, opts);
        return it;
      },
      fn(z, m, fn, data, opts) {
        const it = items[n] || (items[n] = makeItem()); n++;
        it.kind = 'fn'; it.z = z; it.order = n; it.ls = L.ls; M.copy(it.m, m); it.fn = fn; it.data = data; it.sil = true;
        it.line = true; it.flat = false; it.detail = null;
        if (opts) Object.assign(it, opts);
        return it;
      },
      /** Draw: pass 1 silhouette ink, pass 2 z-ordered painted parts.
          o.flash: 0..1 white flash mix; o.tint: {col, a} colour wash; o.outline: false disables pass 1 */
      render(ctx, o) {
        const flash = o && o.flash || 0;
        sorted.length = 0;
        for (let i = 0; i < n; i++) sorted.push(items[i]);
        sorted.sort((p, q) => p.z - q.z || p.order - q.order);
        // Mitred joins: a corner authored sharp (poly vertex, blob point [x, y, 1]) keeps its
        // point through the ink instead of being rounded off. Very acute tips (< ~36°) fall
        // back to a bevel so they never grow long ink spikes. Smooth curves have no joins,
        // and tubes are single curves with round caps, so neither changes.
        ctx.lineJoin = 'miter'; ctx.miterLimit = MITER; ctx.lineCap = 'round';
        // ---- pass 1: silhouette (union of per-part dilations = exact outer outline)
        if (!(o && o.outline === false)) {
          ctx.fillStyle = RR.INK; ctx.strokeStyle = RR.INK;
          const os = RR.LINE.outer * 2 * (o && o.lineScale || 1);
          for (let i = 0; i < sorted.length; i++) {
            const it = sorted[i]; if (!it.sil) continue;
            const ow = os * it.ls; LS = it.ls;
            if (it.kind === 'shape') {
              ctx.beginPath(); emit(ctx, it.cmds, it.m); ctx.lineWidth = ow; ctx.fill(); ctx.stroke();
            } else if (it.kind === 'tube') {
              ctx.beginPath(); tubePath(ctx, it); ctx.lineWidth = it.w + ow; ctx.stroke();
            } else if (it.fn) it.fn(ctx, it, 0, o);
          }
        }
        // ---- pass 2: paint
        if (!(o && o.paint === false)) {
          for (let i = 0; i < sorted.length; i++) {
            const it = sorted[i]; LS = it.ls;
            if (it.kind === 'shape') paintShape(ctx, it, flash, o);
            else if (it.kind === 'tube') paintTube(ctx, it, flash, o);
            else if (it.fn) it.fn(ctx, it, 1, o);
          }
        }
        // hand the context back with the joins every other painter expects
        ctx.lineJoin = 'round'; ctx.miterLimit = 10; LS = 1;
      },
    };
    return L;
  }

  const MITER = 3.2;
  /* the ink scale of the item being painted (see List.ls); detail painters read it via lw() */
  let LS = 1;
  const lw = w => w * LS;
  function lightShift(k) { return [RR.LIGHT.x * k, RR.LIGHT.y * k]; }
  const FLASH = '#fff7ea';

  function paintShape(ctx, it, flash, o) {
    const c = it.cmds, m = it.m;
    ctx.beginPath(); emit(ctx, c, m);
    if (it.line) { ctx.lineWidth = RR.LINE.part * 2 * LS * (o && o.lineScale || 1); ctx.strokeStyle = RR.INK; ctx.stroke(); }
    const sh = it.sh;
    const base = flash > 0.5 ? FLASH : sh.base;
    if (it.flat || !it.shade) {
      ctx.fillStyle = base; ctx.fill();
      if (it.detail) { ctx.save(); ctx.clip(); it.detail(ctx, it, o); ctx.restore(); }
      return;
    }
    ctx.save(); ctx.clip();
    ctx.fillStyle = flash > 0.5 ? '#ffe9d6' : sh.shadow; ctx.fill();
    // base re-fill shifted toward the light: the uncovered crescent is the shadow
    const bb = c.bb, size = Math.min(bb[2] - bb[0], bb[3] - bb[1]) * RR.Mat.scaleOf(m);
    const k = RR.M.clamp(size * 0.16 * it.shade, 2.5 * LS, 14 * LS);
    const s = lightShift(k);
    ctx.beginPath(); emit(ctx, c, m, s[0], s[1]); ctx.fillStyle = base; ctx.fill();
    if (it.metal && flash <= 0.5) metalStrips(ctx, it);
    if (it.hi && flash <= 0.5) {
      ctx.beginPath(); emit(ctx, it.hi, m); ctx.globalAlpha = it.hiAlpha; ctx.fillStyle = sh.light; ctx.fill(); ctx.globalAlpha = 1;
    }
    if (it.detail) it.detail(ctx, it, o);
    ctx.restore();
  }

  /* crisp diagonal white shine strips on metal (clip already active): two short
     parallel strips in the lit (upper-left) quadrant plus a small star glint */
  function metalStrips(ctx, it) {
    const bb = it.cmds.bb, m = it.m;
    const w = bb[2] - bb[0], h = bb[3] - bb[1], size = Math.min(w, h);
    if (size * RR.Mat.scaleOf(m) < 10) return;
    const cx = bb[0] + w * 0.3, cy = bb[1] + h * 0.3;
    const L = size * 0.36, dx = 0.55, dy = -0.83, nx = -dy, ny = dx;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const strip = (off, width, len) => {
      const ox = cx + nx * off, oy = cy + ny * off;
      const P = (x, y) => [RR.Mat.tx(m, x, y), RR.Mat.ty(m, x, y)];
      const a = P(ox - dx * len, oy - dy * len), b = P(ox + dx * len, oy + dy * len);
      // tapered strip: pointed ends, fat middle (a crisp ink-free highlight)
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const q1 = P(ox + nx * width / 2, oy + ny * width / 2), q2 = P(ox - nx * width / 2, oy - ny * width / 2);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(q1[0] + (q1[0] - mx) * 0.4, q1[1] + (q1[1] - my) * 0.4, b[0], b[1]);
      ctx.quadraticCurveTo(q2[0] + (q2[0] - mx) * 0.4, q2[1] + (q2[1] - my) * 0.4, a[0], a[1]);
      ctx.fill();
    };
    const sw = RR.M.clamp(size * 0.1, 2.5, 7);
    strip(0, sw * 1.2, L);
    strip(sw * 2.0, sw * 0.6, L * 0.62);
    if (size > 40 && it.glint !== false) {
      const gx = RR.Mat.tx(m, bb[0] + w * 0.18, bb[1] + h * 0.18), gy = RR.Mat.ty(m, bb[0] + w * 0.18, bb[1] + h * 0.18);
      glint(ctx, gx, gy, RR.M.clamp(size * 0.09, 4, 9));
    }
  }

  /* rubber-hose curve: quadratic through (a, ctrl, b), ctrl pushed so the curve
     passes `bend` of the way from the chord midpoint to the joint. */
  function tubeCtrl(it, out) {
    const mx = (it.ax + it.bx) / 2, my = (it.ay + it.by) / 2;
    out[0] = mx + (it.jx - mx) * 2 * it.bend; out[1] = my + (it.jy - my) * 2 * it.bend;
    return out;
  }
  const C = new Float64Array(2);
  function tubePath(ctx, it, dx = 0, dy = 0) {
    tubeCtrl(it, C);
    ctx.moveTo(it.ax + dx, it.ay + dy); ctx.quadraticCurveTo(C[0] + dx, C[1] + dy, it.bx + dx, it.by + dy);
  }
  function halfPath(ctx, it, which, dx = 0, dy = 0) {
    tubeCtrl(it, C);
    const mx = 0.25 * it.ax + 0.5 * C[0] + 0.25 * it.bx, my = 0.25 * it.ay + 0.5 * C[1] + 0.25 * it.by;
    if (which === 0) {
      ctx.moveTo(it.ax + dx, it.ay + dy);
      ctx.quadraticCurveTo((it.ax + C[0]) / 2 + dx, (it.ay + C[1]) / 2 + dy, mx + dx, my + dy);
    } else {
      ctx.moveTo(mx + dx, my + dy);
      ctx.quadraticCurveTo((C[0] + it.bx) / 2 + dx, (C[1] + it.by) / 2 + dy, it.bx + dx, it.by + dy);
    }
    return [mx, my];
  }
  function paintTube(ctx, it, flash, o) {
    const w = it.w;
    if (it.line) {
      ctx.beginPath(); tubePath(ctx, it); ctx.lineWidth = w + RR.LINE.part * 2 * LS * (o && o.lineScale || 1); ctx.strokeStyle = RR.INK; ctx.stroke();
    }
    const sh1 = RR.Color.shade(it.fill), sh2 = RR.Color.shade(it.fill2);
    const s = lightShift(w * 0.19);
    let mid;
    for (let half = 0; half < 2; half++) {
      const sh = half === 0 ? sh1 : sh2;
      ctx.beginPath(); mid = halfPath(ctx, it, half);
      ctx.lineWidth = w; ctx.strokeStyle = flash > 0.5 ? '#ffe9d6' : (it.flat ? sh.base : sh.shadow); ctx.stroke();
      if (!it.flat) {
        ctx.beginPath(); halfPath(ctx, it, half, s[0], s[1]);
        ctx.lineWidth = w * 0.62; ctx.strokeStyle = flash > 0.5 ? FLASH : sh.base; ctx.stroke();
        if (flash <= 0.5 && it.sheen) {
          ctx.beginPath(); halfPath(ctx, it, half, s[0] * 1.75, s[1] * 1.75);
          ctx.lineWidth = w * 0.13; ctx.strokeStyle = sh.light; ctx.stroke();
        }
      }
    }
    // cuff: a short band where the two materials meet (gauntlet/greave edge)
    if (it.cuff && mid) {
      tubeCtrl(it, C);
      // direction of the curve at the midpoint is (b - a) for a quadratic at t = .5
      let dx = it.bx - it.ax, dy = it.by - it.ay; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const L = it.cuff;
      ctx.beginPath(); ctx.moveTo(mid[0] - dx * L * 0.1, mid[1] - dy * L * 0.1); ctx.lineTo(mid[0] + dx * L, mid[1] + dy * L);
      ctx.lineCap = 'butt';
      ctx.lineWidth = w + 5 * LS + RR.LINE.part * 2 * LS; ctx.strokeStyle = RR.INK; ctx.stroke();
      ctx.lineWidth = w + 5 * LS; ctx.strokeStyle = flash > 0.5 ? FLASH : sh2.base; ctx.stroke();
      ctx.lineCap = 'round';
    }
    // lames: the plate joints of an articulated limb, each an ink line across the tube that
    // bows toward the far end (it wraps a cylinder) with a lit edge just above it
    if (it.lames && flash <= 0.5) {
      tubeCtrl(it, C);
      const L = it.lames, lwd = RR.LINE.detail * LS;
      for (let i = 0; i < L.length; i++) {
        const t = L[i], u = 1 - t;
        const px = u * u * it.ax + 2 * u * t * C[0] + t * t * it.bx, py = u * u * it.ay + 2 * u * t * C[1] + t * t * it.by;
        let tx = 2 * u * (C[0] - it.ax) + 2 * t * (it.bx - C[0]), ty = 2 * u * (C[1] - it.ay) + 2 * t * (it.by - C[1]);
        const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        const hw = w / 2 + LS, bow = w * 0.2;
        ctx.beginPath(); ctx.moveTo(px - ty * hw, py + tx * hw);
        ctx.quadraticCurveTo(px + tx * bow * 2, py + ty * bow * 2, px + ty * hw, py - tx * hw);
        ctx.lineWidth = lwd; ctx.strokeStyle = RR.INK; ctx.stroke();
        const sh = t < 0.5 ? sh1 : sh2, k = 2.4 * LS, e = 3 * LS;
        ctx.beginPath(); ctx.moveTo(px - ty * (hw - e) - tx * k, py + tx * (hw - e) - ty * k);
        ctx.quadraticCurveTo(px + tx * (bow * 2 - k), py + ty * (bow * 2 - k), px + ty * (hw - e) - tx * k, py - tx * (hw - e) - ty * k);
        ctx.lineWidth = 1.6 * LS; ctx.strokeStyle = sh.light; ctx.stroke();
      }
    }
    if (it.detail) it.detail(ctx, it, o);
  }

  /* ----------------------------------------------- helpers for detail painters
     All take local-space coordinates and the item's matrix so line weight stays uniform. */
  function strokeLocal(ctx, m, cmds, w, col = RR.INK) {
    ctx.beginPath(); emit(ctx, cmds, m); ctx.lineWidth = w * LS; ctx.strokeStyle = col; ctx.stroke();
  }
  function fillLocal(ctx, m, cmds, col) { ctx.beginPath(); emit(ctx, cmds, m); ctx.fillStyle = col; ctx.fill(); }
  function lineLocal(ctx, m, x1, y1, x2, y2, w, col = RR.INK) {
    ctx.beginPath(); ctx.moveTo(RR.Mat.tx(m, x1, y1), RR.Mat.ty(m, x1, y1)); ctx.lineTo(RR.Mat.tx(m, x2, y2), RR.Mat.ty(m, x2, y2));
    ctx.lineWidth = w * LS; ctx.strokeStyle = col; ctx.stroke();
  }
  function dotLocal(ctx, m, x, y, r, col = RR.INK) {
    ctx.beginPath(); ctx.arc(RR.Mat.tx(m, x, y), RR.Mat.ty(m, x, y), r * RR.Mat.scaleOf(m), 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  }
  /* 4-point glint star (screen space) */
  function glint(ctx, x, y, r, col = '#ffffff') {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r * 0.7, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r * 0.7, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  }
  return { emit, List, strokeLocal, fillLocal, lineLocal, dotLocal, glint, tubePath, scratch, lw, get ls() { return LS; } };
})();

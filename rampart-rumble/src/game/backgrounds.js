/* Rampart Rumble — painted parallax backgrounds (Art Bible §1.6, revision 2).
   Every element is painted ONCE into a cached sprite. The look is a war-torn cartoon in muted
   earth tones: hazy khaki skies, olive and brown land, thick near-black ink on everything close
   to the lane (thinning and browning with distance), flat fills with a hard shadow band away
   from the light and only a faint lit edge, jagged hand-cut shapes instead of bubbly ones, and
   battle debris everywhere: spiked palisades, spent arrows, scorch marks, splintered planks,
   dead trees, smoke columns and crows.
   Live overlays: flames, smoke, crows, windmill sails, light shafts, foreground sway. */
'use strict';

RR.BG = (function () {
  const C = RR.Color, LT = RR.LIGHT, TAU = Math.PI * 2, BIG = 1e4;
  const INK = '#1e1612';      // near-layer line work
  const HAZE = '214,200,160'; // atmospheric haze (rgb)
  const LIT = 0.5;            // lit crescents are faint in this style
  const sprites = new Map();
  let grain = null;

  /* ------------------------------------------------------------ toolkit */
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function grainTex() {
    if (grain) return grain;
    grain = canvas(256, 256); const g = grain.getContext('2d');
    const img = g.createImageData(256, 256), rng = RR.Rng(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rng.next() - 0.5) * 110 + (rng.next() - 0.5) * 50;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return grain;
  }
  function applyGrain(ctx, w, h, a = 0.06) {
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a;
    ctx.fillStyle = ctx.createPattern(grainTex(), 'repeat'); ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /** cached sprite: painter(ctx, w, h, rng) on a w×h canvas; anchor = bottom-centre by default */
  function sprite(key, w, h, painter, ax = 0.5, ay = 1) {
    let s = sprites.get(key);
    if (s) return s;
    const cv = canvas(w, h), ctx = cv.getContext('2d');
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    painter(ctx, w, h, RR.Rng(hash(key)));
    applyGrain(ctx, w, h);
    s = { cv, w, h, ax: w * ax, ay: h * ay };
    sprites.set(key, s);
    return s;
  }
  const TONES = new Map();
  /** base / shadow / light / line tones for a background colour */
  function tones(col) {
    let t = TONES.get(col); if (t) return t;
    const sh = C.shade(col);
    t = { base: col, shadow: sh.shadow, light: C.mix(col, sh.light, 0.45), line: C.mix(sh.dark, INK, 0.7) };
    TONES.set(col, t); return t;
  }
  /** fill the current clip minus the shape shifted toward the light by k (k>0: far-side band, k<0: lit-side band) */
  function crescent(ctx, path, k, col) {
    ctx.save(); ctx.beginPath(); ctx.rect(-BIG, -BIG, 2 * BIG, 2 * BIG);
    ctx.translate(k * LT.x, k * LT.y); path(ctx);
    ctx.fillStyle = col; ctx.fill('evenodd'); ctx.restore();
  }
  /** one cel-painted shape: line (px outside), base, shadow band d, faint lit band e, marks */
  function cel(ctx, path, col, o = {}) {
    const t = o.t || tones(col), d = o.d ?? 7, e = (o.e ?? 0) * LIT;
    if (o.line) { ctx.beginPath(); path(ctx); ctx.lineWidth = o.line * 2; ctx.strokeStyle = o.lineCol || t.line; ctx.stroke(); }
    ctx.beginPath(); path(ctx); ctx.fillStyle = col; ctx.fill();
    if (!d && !e && !o.marks) return;
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    if (d) crescent(ctx, path, d, o.shadowCol || t.shadow);
    if (e) crescent(ctx, path, -e, o.lightCol || t.light);
    if (o.marks) o.marks(ctx, t);
    ctx.restore();
  }
  /** ink-lined cel shape: the default for anything near the lane */
  const ink = (ctx, path, col, o = {}) => cel(ctx, path, col, Object.assign({ line: 3.5, lineCol: INK }, o));
  const circ = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
  /** clumps [[x,y,r]…]: outline the union, then paint each clump with its own separation line and crescents */
  function clumps(ctx, list, col, o = {}) {
    const t = o.t || tones(col);
    if (o.line) { ctx.beginPath(); for (const [x, y, r] of list) circ(x, y, r)(ctx); ctx.lineWidth = o.line * 2; ctx.strokeStyle = o.lineCol || t.line; ctx.stroke(); }
    const order = list.slice().sort((a, b) => (o.topFirst ? a[1] - b[1] : b[1] - a[1]));
    for (const [x, y, r] of order) {
      const p = circ(x, y, r);
      if (o.sep) { ctx.beginPath(); p(ctx); ctx.lineWidth = o.sep * 2; ctx.strokeStyle = o.lineCol || t.line; ctx.stroke(); }
      cel(ctx, p, col, { t, d: r * (o.dk ?? 0.24), e: r * (o.ek ?? 0.14), shadowCol: t.shadow, lightCol: t.light });
    }
  }
  /** little leaf ticks / grass flicks scattered inside a clip */
  function ticks(ctx, rng, n, x0, y0, x1, y1, col, size = 8, w = 3, alpha = 0.8) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const x = rng.range(x0, x1), y = rng.range(y0, y1), s = size * rng.range(0.7, 1.3);
      ctx.beginPath(); ctx.moveTo(x - s * 0.5, y - s * 0.25); ctx.quadraticCurveTo(x, y + s * 0.35, x + s * 0.5, y - s * 0.3); ctx.stroke();
    }
    ctx.restore();
  }
  /** scratchy hatch: short parallel strokes (dirt, wood, shade) */
  function hatch(ctx, rng, n, x0, y0, x1, y1, col, len = 14, w = 2.2, ang = 1.15, alpha = 0.6) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = alpha; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = rng.range(x0, x1), y = rng.range(y0, y1), l = len * rng.range(0.6, 1.3), a = ang + rng.range(-0.15, 0.15);
      ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    ctx.stroke(); ctx.restore();
  }
  function poly(pts) { return c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }; }
  function smooth(pts, k = 1 / 6) {
    return c => {
      const n = pts.length; c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
      }
      c.closePath();
    };
  }
  /** hand-cut wobble: jitter every point a little */
  const rough = (pts, amp, rng) => pts.map(p => [p[0] + rng.range(-amp, amp), p[1] + rng.range(-amp, amp)]);
  /** jagged ring of points around an ellipse (foliage, splats, briars) */
  function jag(cx, cy, rx, ry, n, inner, rng) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rng.range(-0.08, 0.08), r = i % 2 ? inner * rng.range(0.9, 1.08) : rng.range(0.92, 1.08);
      pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
    }
    return pts;
  }
  function stoneBlob(x, y, w, h, rng) {
    const pts = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pts.push([x + Math.cos(a) * w * rng.range(0.85, 1.1), y + Math.sin(a) * h * rng.range(0.85, 1.1)]); }
    return smooth(pts);
  }
  /** tapered, gently bent limb (trunk, branch, stake) from (x0,y0) to (x1,y1) as a closed path */
  function limbPath(x0, y0, x1, y1, w0, w1, bend) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const P = [], N = 6;
    for (let i = 0; i <= N; i++) {
      const u = i / N, b = Math.sin(u * Math.PI) * bend * len;
      P.push([x0 + dx * u + nx * b, y0 + dy * u + ny * b, (w0 + (w1 - w0) * u) / 2]);
    }
    return c => {
      c.moveTo(P[0][0] + nx * P[0][2], P[0][1] + ny * P[0][2]);
      for (let i = 1; i <= N; i++) c.lineTo(P[i][0] + nx * P[i][2], P[i][1] + ny * P[i][2]);
      for (let i = N; i >= 0; i--) c.lineTo(P[i][0] - nx * P[i][2], P[i][1] - ny * P[i][2]);
      c.closePath();
    };
  }
  /** a spent arrow stuck in the ground or a log at (x, y), leaning by ang (0 = straight up) */
  function arrow(ctx, x, y, ang, len, mound) {
    if (mound) { ctx.fillStyle = mound; ctx.beginPath(); ctx.ellipse(x, y + 1, 9, 3.2, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -len); ctx.stroke();
    ctx.strokeStyle = '#7d5f3e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -len + 1.5); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -len + 15); ctx.lineTo(s * 7, -len + 5); ctx.lineTo(s * 7, -len - 3); ctx.lineTo(0, -len + 3); ctx.closePath();
      ctx.fillStyle = '#cfc4a6'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
    }
    ctx.restore(); ctx.lineCap = 'round';
  }
  /** a burnt splat on the ground */
  function scorch(ctx, x, y, r, rng) {
    const pts = []; const n = 16;
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU, rr = r * (k % 2 ? rng.range(0.3, 0.55) : rng.range(0.75, 1.35)); pts.push([x + Math.cos(a) * rr * 1.9, y + Math.sin(a) * rr * 0.5]); }
    ctx.beginPath(); poly(pts)(ctx); ctx.fillStyle = 'rgba(34,28,20,0.72)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.95, r * 0.24, 0, 0, TAU); ctx.fillStyle = 'rgba(16,12,9,0.6)'; ctx.fill();
  }
  /** a splintered plank lying on the ground */
  function plank(ctx, x, y, ang, len, wd, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const p = poly([[-len / 2, -wd / 2], [len / 2 - 7, -wd / 2], [len / 2, -wd / 2 + 3], [len / 2 - 5, 0], [len / 2 + 1, wd / 2 - 2], [len / 2 - 9, wd / 2], [-len / 2, wd / 2]]);
    ink(ctx, p, col, { line: 2.5, d: 3, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-len / 2 + 6, -1); c.lineTo(len / 2 - 12, 0); c.stroke(); } });
    ctx.restore();
  }
  /** a dry spiky tuft of grass, base at (x, y) */
  function dryTuft(ctx, rng, x, y, s, col) {
    const n = 3 + rng.int(0, 3);
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const dx = (k - (n - 1) / 2) * 4.5 * s, hh = rng.range(10, 21) * s, ln = rng.range(-8, 8) * s;
      ctx.moveTo(x + dx - 3 * s, y); ctx.lineTo(x + dx + ln, y - hh); ctx.lineTo(x + dx + 3 * s, y);
    }
    ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
  }
  /** a dead branchy tree drawn into ctx with its base at (x, y); returns nothing */
  function branches(ctx, rng, x, y, height, width, depth, col, LN) {
    const segs = [];
    const grow = (x0, y0, a, len, wd, d) => {
      const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
      segs.push(limbPath(x0, y0, x1, y1, wd, wd * 0.58, rng.range(-0.08, 0.08)));
      if (d <= 0 || len < 12) return;
      const n = d > 1 ? 2 : rng.int(1, 2);
      for (let i = 0; i < n; i++) grow(x1, y1, a + (i ? 1 : -1) * rng.range(0.32, 0.75), len * rng.range(0.55, 0.74), wd * 0.6, d - 1);
      if (rng.chance(0.35)) grow(x0 + (x1 - x0) * 0.5, y0 + (y1 - y0) * 0.5, a + rng.sign() * rng.range(0.7, 1.1), len * 0.45, wd * 0.45, 0);
    };
    grow(x, y, -Math.PI / 2 + rng.range(-0.12, 0.12), height, width, depth);
    // roots flare
    segs.push(c => { c.moveTo(x - width * 1.25, y); c.quadraticCurveTo(x - width * 0.4, y - 6, x - width * 0.35, y - height * 0.25); c.lineTo(x + width * 0.35, y - height * 0.25); c.quadraticCurveTo(x + width * 0.4, y - 6, x + width * 1.3, y); c.closePath(); });
    ctx.beginPath(); for (const p of segs) p(ctx); ctx.lineWidth = LN * 2; ctx.strokeStyle = INK; ctx.stroke();
    const t = tones(col);
    ctx.beginPath(); for (const p of segs) p(ctx); ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.beginPath(); for (const p of segs) p(ctx); ctx.clip();
    shadeUnion(ctx, c => { for (const p of segs) p(c); }, width * 0.45, col, t.shadow);
    hatch(ctx, rng, 10, x - width, y - height * 1.6, x + width, y, t.shadow, 16, 2, 1.45, 0.7);
    ctx.restore();
  }
  /** shadow band for a union of overlapping sub-paths (call inside its clip) */
  function shadeUnion(ctx, path, k, base, shadow) {
    ctx.fillStyle = shadow; ctx.fillRect(-BIG, -BIG, 2 * BIG, 2 * BIG);
    ctx.save(); ctx.translate(k * LT.x, k * LT.y); ctx.beginPath(); path(ctx); ctx.fillStyle = base; ctx.fill(); ctx.restore();
  }

  /* ----------------------------------------------------------- painters */
  const P = {};
  /* flat smoky strata: long low-contrast smears with a darker underside, no line work */
  P.cloud = (ctx, w, h, rng, o) => {
    const col = o.col || '#c9bd97', under = o.under || C.mix(col, '#5e5444', 0.3), base = h * 0.7, puffs = [];
    const n = 6 + rng.int(0, 3);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, bulge = 1 - Math.abs(u - 0.5) * 1.5;
      const r = h * rng.range(0.16, 0.22) * (0.5 + bulge * 0.7);
      puffs.push([w * (0.1 + u * 0.8), base - r * rng.range(0.1, 0.45), Math.min(r * rng.range(1.6, 2.2), w * 0.1), r]);
    }
    const shape = c => { for (const [x, y, rx, ry] of puffs) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, TAU); } c.rect(w * 0.12, base - 6, w * 0.76, 12); };
    ctx.beginPath(); shape(ctx); ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.beginPath(); shape(ctx); ctx.clip();
    ctx.fillStyle = under; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = col; ctx.beginPath();
    for (const [x, y, rx, ry] of puffs) { ctx.moveTo(x + rx * 0.84, y - ry * 0.2); ctx.ellipse(x - rx * 0.05, y - ry * 0.2, rx * 0.86, ry * 0.75, 0, 0, TAU); }
    ctx.fill();
    ctx.restore();
  };
  /* distant mountain range: a few big blunt masses with uneven flanks, flat khaki fills, a hard
     shadow over each right flank, fold creases, scratchy marks, brown ink ridge and dead snags.
     Seamless (tiles horizontally). */
  P.range = (ctx, w, h, rng, o) => {
    const foot = h * 0.94, n = o.peaks || 3, lo = o.lo ?? 0.1, hi = o.hi ?? 0.5, peaks = [];
    for (let i = 0; i < n; i++) {
      const main = i === 0 || rng.chance(0.3);
      peaks.push({ px: (i + rng.range(0.25, 0.75)) * (w / n), py: h * (main ? rng.range(lo, lo + 0.1) : rng.range((lo + hi) / 2, hi)), wl: rng.range(340, 560), wr: rng.range(420, 680) });
    }
    const ph = [rng.range(0, TAU), rng.range(0, TAU), rng.range(0, TAU)];
    const prof = d => 0.45 * d + 0.55 * (3 * d * d - 2 * d * d * d);
    const ridge = X => {
      let y = foot;
      for (const p of peaks) for (const off of [-w, 0, w]) {
        const dx = X - p.px - off, d = dx < 0 ? -dx / p.wl : dx / p.wr;
        if (d < 1) y = Math.min(y, p.py + (foot - p.py) * prof(d));
      }
      return y + Math.sin((X / w) * TAU * 13 + ph[0]) * 5 + Math.sin((X / w) * TAU * 29 + ph[1]) * 2.5 + Math.sin((X / w) * TAU * 61 + ph[2]) * 1.2;
    };
    const path = c => { c.moveTo(-4, h + 4); for (let X = -4; X <= w + 4; X += 6) c.lineTo(X, ridge(X)); c.lineTo(w + 4, h + 4); c.closePath(); };
    const t = tones(o.col), lc = o.lineCol || t.line;
    ctx.beginPath(); path(ctx); ctx.fillStyle = o.col; ctx.fill();
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    peaks.sort((a, b) => a.px - b.px);
    ctx.fillStyle = C.rgba(t.shadow, 0.8);
    peaks.forEach((p, i) => {
      const q = peaks[(i + 1) % n], qx = q.px + (i + 1 === n ? w : 0);
      let vx = p.px + p.wr, vy = -1;
      for (let X = p.px + 20; X < qx; X += 6) { const y = ridge(X); if (y > vy) { vy = y; vx = X; } }
      const ht = foot - p.py;
      for (const off of [-w, 0, w]) {
        const x = p.px + off;
        const bx = vx + off - (foot - vy) * 0.55;
        ctx.beginPath(); poly([[x, p.py - 12], [x + p.wr * 0.06, p.py + ht * 0.3], [x - p.wl * 0.05, p.py + ht * 0.6], [x + p.wr * 0.12, foot + 12], [bx, foot + 12], [vx + off, vy], [vx + off, -10], [x, -10]])(ctx); ctx.fill();
        p.crease = [vx, vy];
      }
    });
    ctx.strokeStyle = C.rgba(lc, 0.6); ctx.lineWidth = 2.5;
    for (const p of peaks) for (const off of [-w, 0, w]) {
      const [vx, vy] = p.crease; ctx.beginPath(); ctx.moveTo(vx + off, vy + 2); ctx.quadraticCurveTo(vx + off - (foot - vy) * 0.2, vy + (foot - vy) * 0.5, vx + off - (foot - vy) * 0.55, foot + 12); ctx.stroke();
    }
    ctx.strokeStyle = C.rgba(lc, 0.55); ctx.lineWidth = 2.5;
    for (const p of peaks) for (const off of [-w, 0, w]) {
      const x0 = p.px + off - p.wl * 0.42, ht = foot - p.py;
      ctx.beginPath(); ctx.moveTo(x0, ridge(x0 - off) + 3); ctx.quadraticCurveTo(x0 + p.wl * 0.12, p.py + ht * 0.55, x0 + p.wl * 0.3, p.py + ht * 0.78); ctx.stroke();
    }
    hatch(ctx, rng, 50, 0, h * 0.25, w, h, t.shadow, 18, 2.2, 1.2, 0.45);
    const hg = ctx.createLinearGradient(0, h * 0.55, 0, h); hg.addColorStop(0, `rgba(${HAZE},0)`); hg.addColorStop(1, `rgba(${HAZE},${o.haze ?? 0.45})`);
    ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);
    ctx.restore();
    ctx.beginPath(); for (let X = -4; X <= w + 4; X += 6) X === -4 ? ctx.moveTo(X, ridge(X)) : ctx.lineTo(X, ridge(X));
    ctx.lineWidth = o.line || 3; ctx.strokeStyle = lc; ctx.stroke();
    snags(ctx, rng, w, ridge, o.snags || 0, o.snagCol || lc, 0.8);
  };
  /** dead snags and bare bushes along a ridge function */
  function snags(ctx, rng, w, ridge, n, col, scale = 1) {
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = rng.next() * w, s = rng.range(0.6, 1.3) * scale, lean = rng.range(-0.25, 0.25), tall = rng.range(22, 40) * s;
      const br = []; for (let k = 0; k < 3; k++) br.push([rng.range(0.35, 0.85), rng.sign(), rng.range(5, 12)]);
      for (const off of [0, -w, w]) {
        const xx = x + off, y = ridge(x) + 2, top = y - tall;
        ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx + lean * tall, top); ctx.stroke();
        ctx.lineWidth = 1.7 * s; ctx.beginPath();
        for (const [u, side, len] of br) { const bx = xx + lean * tall * u, by = y - tall * u; ctx.moveTo(bx, by); ctx.lineTo(bx + side * len * s, by - len * 0.8 * s); }
        ctx.stroke();
      }
    }
  }
  /** a dense band of dead stalks and thorny brush along a ridge function (seamless across w) */
  function thicket(ctx, rng, w, ridge, n, col, hr) {
    const h0 = hr ? hr[0] : 16, h1 = hr ? hr[1] : 60;
    const mass = x => ridge(x) - 7 - 5 * Math.sin((x / w) * TAU * 37) - 3 * Math.sin((x / w) * TAU * 89 + 1);
    ctx.beginPath(); ctx.moveTo(-4, ridge(-4) + 40);
    for (let x = -4; x <= w + 4; x += 5) ctx.lineTo(x, mass(x));
    ctx.lineTo(w + 4, ridge(w + 4) + 40); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = (i + rng.next()) * (w / n), cl = 0.45 + 0.75 * Math.abs(Math.sin((x / w) * TAU * 6 + 0.7) * Math.sin((x / w) * TAU * 2 + 2.1));
      const hh = rng.range(h0, h1) * cl * (rng.chance(0.12) ? 1.45 : 1), lean = rng.range(-0.35, 0.35), wd = rng.range(2.2, 4.2);
      const forks = []; const nf = rng.int(0, 2);
      for (let k = 0; k < nf; k++) forks.push([rng.range(0.35, 0.8), rng.sign() * rng.range(0.5, 1.0), rng.range(0.25, 0.5)]);
      for (const off of [-w, 0, w]) {
        const bx = x + off, by = mass(x) + 6, tx = bx + Math.sin(lean) * hh, ty = by - Math.cos(lean) * hh;
        ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
        if (!forks.length) continue;
        ctx.lineWidth = wd * 0.6; ctx.beginPath();
        for (const [u, side, len] of forks) { const fx = bx + (tx - bx) * u, fy = by + (ty - by) * u; ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.sin(lean + side) * hh * len, fy - Math.cos(lean + side) * hh * len); }
        ctx.stroke();
      }
    }
  }
  /* seamless rolling hills: flat muted slopes, dark scrub and snags, burnt patches,
     scratchy furrows; o.haze bakes the atmospheric band over the bottom rows */
  P.hills = (ctx, w, h, rng, o) => {
    const waves = [[1, rng.range(0, TAU), 0.55], [2, rng.range(0, TAU), 0.3], [3, rng.range(0, TAU), 0.22], [5, rng.range(0, TAU), 0.1]];
    const ridge = x => h * (o.top + o.var * waves.reduce((s, [k, ph, a]) => s + a * Math.sin((TAU * k * x) / w + ph), 0));
    const path = c => { c.moveTo(-4, h + 4); for (let x = -4; x <= w + 4; x += 8) c.lineTo(x, ridge(x)); c.lineTo(w + 4, h + 4); c.closePath(); };
    const t = tones(o.col);
    const wrap = fn => { fn(0); fn(-w); fn(w); };
    ctx.beginPath(); path(ctx); ctx.fillStyle = o.col; ctx.fill();
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    const g = ctx.createLinearGradient(0, h * (o.top - o.var), 0, h);
    g.addColorStop(0, C.rgba(t.light, 0.12)); g.addColorStop(0.5, C.rgba(o.col, 0)); g.addColorStop(1, C.rgba(t.shadow, 0.45));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // dull field strips (no bright patchwork), lying on the slope
    if (o.fields) for (let i = 0; i < 14; i++) {
      const fx = rng.next() * w, fw = rng.range(120, 260), dy = rng.range(0.1, 0.5) * h, fh = rng.range(14, 30), col = rng.pick(o.fields), sk = rng.range(-26, 26);
      wrap(off => {
        const x = fx + off, y0 = ridge(fx) + dy, y1 = ridge(fx + fw) + dy;
        ctx.beginPath(); poly([[x, y0], [x + fw, y1], [x + fw + sk, y1 + fh], [x + sk, y0 + fh]])(ctx);
        ctx.globalAlpha = 0.55; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
        ctx.save(); ctx.clip(); ctx.strokeStyle = C.rgba(C.shade(col).shadow, 0.55); ctx.lineWidth = 2;
        for (let k = 6; k < fh + 20; k += 7) { ctx.beginPath(); ctx.moveTo(x - 30, y0 + k); ctx.lineTo(x + fw + 30, y1 + k); ctx.stroke(); }
        ctx.restore();
      });
    }
    // burnt patches
    for (let i = 0; i < (o.burns || 0); i++) {
      const bx = rng.next() * w, dy = rng.range(0.12, 0.6) * h, rx = rng.range(40, 110), seed = rng.int(0, 1e6);
      wrap(off => { const r2 = RR.Rng(seed); ctx.beginPath(); poly(jag(bx + off, ridge(bx) + dy, rx, rx * 0.22, 14, 0.7, r2))(ctx); ctx.fillStyle = 'rgba(46,38,28,0.42)'; ctx.fill(); });
    }
    hatch(ctx, rng, o.scratch ?? 40, 0, h * (o.top - o.var * 0.2), w, h, t.shadow, 16, 2, 1.25, 0.45);
    ctx.restore();
    if (o.line) { ctx.beginPath(); for (let x = -4; x <= w + 4; x += 8) x === -4 ? ctx.moveTo(x, ridge(x)) : ctx.lineTo(x, ridge(x)); ctx.lineWidth = o.line; ctx.strokeStyle = o.lineCol || t.line; ctx.stroke(); }
    if (o.thicket) thicket(ctx, rng, w, ridge, o.thicket, o.thicketCol || '#54443a', o.thicketH);
    // dark scrub trees: jagged canopies on short trunks
    const tc = tones(o.treeCol || o.col);
    const scrub = (x, y, s, r2) => {
      ctx.fillStyle = tc.line; ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
      const pts = jag(x, y - 15 * s, 11 * s, 9 * s, 12, 0.78, r2);
      ctx.beginPath(); poly(pts)(ctx);
      if (o.line) { ctx.lineWidth = 3; ctx.strokeStyle = o.lineCol || tc.line; ctx.stroke(); }
      ctx.fillStyle = o.treeCol; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = tc.shadow; ctx.beginPath(); ctx.ellipse(x + 4 * s, y - 10 * s, 11 * s, 7 * s, 0, 0, TAU); ctx.fill(); ctx.restore();
    };
    for (let i = 0; i < (o.trees || 0); i++) {
      const x = rng.next() * w, onRidge = o.ridgeOnly || rng.chance(0.45), s = rng.range(0.7, 1.25) * (o.treeScale || 1), seed = rng.int(0, 1e6);
      const y = onRidge ? ridge(x) + 4 : ridge(x) + rng.range(0.08, 0.5) * h;
      wrap(off => scrub(x + off, y, s, RR.Rng(seed)));
    }
    snags(ctx, rng, w, ridge, o.snags || 0, o.snagCol || tc.line, o.treeScale || 1);
    if (o.haze) {
      ctx.save(); ctx.globalCompositeOperation = 'source-atop';
      const hg = ctx.createLinearGradient(0, h - o.haze[0], 0, h);
      hg.addColorStop(0, `rgba(${HAZE},0)`); hg.addColorStop(1, `rgba(${HAZE},${o.haze[1]})`);
      ctx.fillStyle = hg; ctx.fillRect(0, h - o.haze[0], w, o.haze[0]); ctx.restore();
    }
  };
  /* dead tree: forked bare branches, thick ink, hard shadow band, bark scratches */
  P.deadTree = (ctx, w, h, rng, o) => {
    branches(ctx, rng, w * 0.5, h - 4, h * (o.far ? 0.34 : 0.36), w * (o.far ? 0.07 : 0.085), 3, o.col || '#5b4a3a', o.far ? 2.5 : 4);
  };
  /* scraggly olive tree: bare forked trunk under two or three jagged canopy masses */
  P.scrubTree = (ctx, w, h, rng, o) => {
    const leaf = o.col || '#6b6a3a', LN = o.far ? 2.6 : 4;
    branches(ctx, rng, w * 0.5, h - 4, h * 0.3, w * 0.075, 2, o.trunk || '#4e3e2e', LN);
    const masses = [[w * 0.5, h * 0.33, w * 0.36, h * 0.19], [w * 0.31, h * 0.42, w * 0.2, h * 0.12], [w * 0.69, h * 0.4, w * 0.22, h * 0.13]];
    if (rng.chance(0.5)) masses.push([w * 0.55, h * 0.18, w * 0.2, h * 0.11]);
    const shapes = masses.map(([x, y, rx, ry]) => poly(jag(x, y, rx, ry, 22, 0.84, rng)));
    const all = c => { for (const p of shapes) p(c); };
    ctx.beginPath(); all(ctx); ctx.lineWidth = LN * 2; ctx.strokeStyle = INK; ctx.stroke();
    const t = tones(leaf);
    for (const p of shapes) {
      ctx.beginPath(); p(ctx); ctx.fillStyle = leaf; ctx.fill();
      ctx.save(); ctx.beginPath(); p(ctx); ctx.clip();
      shadeUnion(ctx, p, w * 0.07, leaf, t.shadow);
      ctx.restore();
      ctx.beginPath(); p(ctx); ctx.lineWidth = LN * 0.7; ctx.strokeStyle = INK; ctx.stroke();
    }
    ctx.save(); ctx.beginPath(); all(ctx); ctx.clip();
    hatch(ctx, rng, 26, w * 0.15, h * 0.12, w * 0.85, h * 0.52, t.shadow, 12, 2.2, 1.9, 0.8);
    ctx.restore();
  };
  /* low jagged shrub */
  P.bush = (ctx, w, h, rng, o) => {
    const col = o.col || '#5f6236', LN = 3.5, t = tones(col);
    const masses = [];
    const n = 3 + rng.int(0, 1);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; masses.push([w * (0.18 + u * 0.64), h * rng.range(0.52, 0.62), w * rng.range(0.16, 0.22), h * rng.range(0.3, 0.4)]); }
    const shapes = masses.map(([x, y, rx, ry]) => poly(jag(x, y, rx, ry, 18, 0.8, rng)));
    const all = c => { for (const p of shapes) p(c); c.rect(w * 0.18, h * 0.6, w * 0.64, h * 0.36); };
    ctx.beginPath(); all(ctx); ctx.lineWidth = LN * 2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); all(ctx); ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.beginPath(); all(ctx); ctx.clip();
    shadeUnion(ctx, all, h * 0.18, col, t.shadow);
    hatch(ctx, rng, 14, w * 0.15, h * 0.3, w * 0.85, h * 0.95, t.line, 10, 2, 1.9, 0.6);
    ctx.restore();
  };
  /* briar: a tangle of thick thorny vines */
  P.briar = (ctx, w, h, rng, o) => {
    const col = o.col || '#4d4a2c', vines = [];
    for (let i = 0; i < 6; i++) {
      const x0 = rng.range(w * 0.1, w * 0.9), pts = [[x0, h - 2]];
      let x = x0, y = h - 2, a = -Math.PI / 2 + rng.range(-1, 1);
      for (let k = 0; k < 5; k++) { a += rng.range(-0.8, 0.8); x += Math.cos(a) * h * 0.18; y = Math.max(h * 0.08, y + Math.sin(a) * h * 0.18); pts.push([x, y]); }
      vines.push(pts);
    }
    const stroke = (wd, colr) => {
      ctx.lineWidth = wd; ctx.strokeStyle = colr; ctx.beginPath();
      for (const v of vines) { ctx.moveTo(v[0][0], v[0][1]); for (let i = 1; i < v.length - 1; i++) ctx.quadraticCurveTo(v[i][0], v[i][1], (v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2); }
      ctx.stroke();
    };
    stroke(13, INK); stroke(6, col);
    for (const v of vines) for (let i = 1; i < v.length; i++) {
      const [x, y] = v[i], s = rng.sign();
      ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + s * 9, y - 7); ctx.lineTo(x + 3, y + 1); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    }
  };
  /* spiked palisade: sharpened logs, lashing beams, a few arrows stuck in the wood */
  P.palisade = (ctx, w, h, rng, o) => {
    const wood = o.col || '#7a5a3a', LN = o.far ? 2.6 : 4, n = Math.round(w / (o.far ? 30 : 36)), lw = w / n;
    ink(ctx, poly(rough([[0, h * 0.34], [w, h * 0.3], [w, h * 0.3 + 15], [0, h * 0.34 + 15]], 1.5, rng)), '#5b4430', { line: LN, d: 5 });
    const tips = [];
    for (let i = 0; i < n; i++) {
      if (o.broken && rng.chance(0.12)) continue;
      const x = (i + 0.5) * lw + rng.range(-2, 2), half = lw * rng.range(0.5, 0.58), lean = rng.range(-7, 7);
      const top = h * rng.range(0.0, 0.2) + (o.broken && rng.chance(0.2) ? h * 0.25 : 0), sh = top + half * 2.4;
      const col = C.adjust(wood, rng.range(-0.06, 0.03));
      const log = poly(rough([[x - half, h + 2], [x - half + lean * 0.6, sh], [x + lean, top], [x + half + lean * 0.6, sh], [x + half, h + 2]], 1.1, rng));
      ink(ctx, log, col, {
        line: LN, d: half * 0.75,
        marks: (c, t) => {
          c.strokeStyle = t.shadow; c.lineWidth = 2; c.beginPath();
          for (let k = 0; k < 2; k++) { const yy = rng.range(sh + 12, h - 24); c.moveTo(x - half * 0.45, yy); c.lineTo(x - half * 0.15, yy + rng.range(12, 26)); }
          c.stroke();
          c.fillStyle = C.mix(col, '#e8dcc0', 0.3); c.beginPath(); c.moveTo(x + lean, top); c.lineTo(x - half + lean * 0.6, sh); c.lineTo(x - half * 0.2 + lean * 0.6, sh + 2); c.closePath(); c.fill();
        },
      });
      tips.push([x, sh]);
    }
    const by = h * 0.64;
    ink(ctx, poly(rough([[0, by], [w, by - 6], [w, by + 13], [0, by + 19]], 1.5, rng)), '#6a4f36', { line: LN, d: 6, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; c.beginPath(); c.moveTo(12, by + 8); c.lineTo(w * 0.4, by + 5); c.stroke(); } });
    for (const [x] of tips) if (rng.chance(0.5)) {
      ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x - 6, by - 3); ctx.lineTo(x + 6, by + 15); ctx.stroke();
      ctx.lineWidth = 2.6; ctx.strokeStyle = '#b5a275'; ctx.beginPath(); ctx.moveTo(x - 6, by - 3); ctx.lineTo(x + 6, by + 15); ctx.stroke();
    }
    if (!o.far) for (let i = 0; i < 2 + rng.int(0, 2); i++) arrow(ctx, rng.range(w * 0.1, w * 0.9), rng.range(h * 0.35, h * 0.6), rng.range(-1.4, -0.9) * rng.sign(), rng.range(26, 34), null);
  };
  /* broken cart: tilted bed, one wheel on, one wheel fallen, spilled sack */
  P.cart = (ctx, w, h, rng) => {
    const wood = '#8a6a44';
    const wheel = (x, y, r, flat) => {
      ctx.save(); ctx.translate(x, y); if (flat) ctx.scale(1, 0.32);
      ink(ctx, circ(0, 0, r), '#6e5236', { line: 3.5, d: r * 0.25 });
      ctx.fillStyle = C.adjust('#6e5236', -0.08); ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, TAU); ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, TAU); ctx.stroke();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = wood; ctx.stroke(); }
      ink(ctx, circ(0, 0, r * 0.2), '#4e3a28', { line: 2.5, d: 2 });
      ctx.restore();
    };
    wheel(w * 0.2, h - 12, 34, true);
    ctx.save(); ctx.translate(w * 0.55, h * 0.6); ctx.rotate(-0.2);
    ink(ctx, c => c.rect(-w * 0.36, -h * 0.17, w * 0.72, h * 0.2), wood, { line: 4, d: 8, marks: (c, t) => { c.strokeStyle = INK; c.lineWidth = 2.2; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(-w * 0.36 + k * w * 0.18, -h * 0.17); c.lineTo(-w * 0.36 + k * w * 0.18, h * 0.03); c.stroke(); } } });
    ink(ctx, c => c.rect(-w * 0.4, -h * 0.25, w * 0.08, h * 0.12), '#6e5236', { line: 3, d: 3 });
    ink(ctx, poly([[w * 0.3, -h * 0.06], [w * 0.5, -h * 0.12], [w * 0.5, -h * 0.07], [w * 0.31, h * 0.0]]), '#6e5236', { line: 3, d: 3 });
    ctx.restore();
    wheel(w * 0.7, h - 40, 38, false);
    ink(ctx, smooth([[w * 0.32, h - 6], [w * 0.36, h - 34], [w * 0.46, h - 38], [w * 0.5, h - 10]]), '#a89268', { line: 3, d: 6, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.38, h - 30); c.lineTo(w * 0.44, h - 30); c.stroke(); } });
  };
  /* sharpened stakes and a broken spear, leaning (foreground and near) */
  P.stakes = (ctx, w, h, rng, o) => {
    const col = o.col || '#4a3a2a';
    const n = o.n ? o.n + rng.int(0, 1) : 2 + rng.int(0, 2);
    for (let i = 0; i < n; i++) {
      const x = w * (0.25 + i * 0.5 / Math.max(1, n - 1)) + rng.range(-10, 10), lean = rng.range(-0.4, 0.4) + (o.n ? (i - (n - 1) / 2) * 0.35 : 0), len = h * rng.range(o.short ? 0.5 : 0.6, o.short ? 0.8 : 0.95), wd = rng.range(16, 22);
      const tx = x + Math.sin(lean) * len, ty = h - Math.cos(lean) * len;
      const ex = tx - Math.sin(lean) * wd * 1.2, ey = ty + Math.cos(lean) * wd * 1.2, nx = Math.cos(lean), ny = Math.sin(lean);
      const body = limbPath(x, h + 2, ex, ey, wd, wd * 0.9, 0.02);
      const tip = c => { c.moveTo(ex - nx * wd * 0.48, ey - ny * wd * 0.48); c.lineTo(tx, ty); c.lineTo(ex + nx * wd * 0.48, ey + ny * wd * 0.48); c.closePath(); };
      const all = c => { body(c); tip(c); };
      ctx.beginPath(); all(ctx); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); all(ctx); ctx.fillStyle = C.adjust(col, rng.range(-0.04, 0.04)); ctx.fill();
      ctx.save(); ctx.beginPath(); all(ctx); ctx.clip(); shadeUnion(ctx, all, wd * 0.45, C.adjust(col, 0), tones(col).shadow);
      ctx.fillStyle = C.mix(col, '#d8c59a', 0.4); ctx.beginPath(); ctx.moveTo(ex - nx * wd * 0.5, ey - ny * wd * 0.5); ctx.lineTo(tx, ty); ctx.lineTo(ex + nx * wd * 0.05, ey + ny * wd * 0.05); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = tones(col).line; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let k = 0; k < 3; k++) { const u = rng.range(0.15, 0.8), sx = x + (ex - x) * u - nx * wd * 0.15, sy = h + (ey - h) * u - ny * wd * 0.15; ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.sin(lean) * 22, sy - Math.cos(lean) * 22); }
      ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(ex - nx * wd * 0.5, ey - ny * wd * 0.5); ctx.lineTo(ex + nx * wd * 0.5, ey + ny * wd * 0.5); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    }
    if (o.rag) {
      ctx.beginPath(); ctx.moveTo(w * 0.52, h * 0.2); ctx.lineTo(w * 0.8, h * 0.24); ctx.lineTo(w * 0.72, h * 0.3); ctx.lineTo(w * 0.8, h * 0.36); ctx.lineTo(w * 0.53, h * 0.34); ctx.closePath();
      ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = o.rag; ctx.fill();
    }
  };
  /* stone wall section: heavy blocks with ink seams and cracks */
  P.wall = (ctx, w, h, rng, o) => {
    const col = o.col || '#6f7682', t = tones(col);
    ink(ctx, c => c.rect(4, h * 0.08, w - 8, h * 0.92), col, { line: 4, d: 0 });
    ctx.save(); ctx.beginPath(); ctx.rect(4, h * 0.08, w - 8, h * 0.92); ctx.clip();
    for (let y = h * 0.08, r = 0; y < h; y += 46, r++) {
      for (let x = 4 - (r % 2) * 40; x < w; x += rng.range(70, 100)) {
        const bw = rng.range(64, 96), seed = rng.int(0, 1e6);
        const block = poly(rough([[x + 3, y + 3], [x + bw - 3, y + 3], [x + bw - 3, y + 43], [x + 3, y + 43]], 2.5, RR.Rng(seed)));
        ink(ctx, block, C.adjust(col, rng.range(-0.05, 0.04)), { line: 2.5, d: 10, e: 4 });
        if (rng.chance(0.25)) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + bw * 0.3, y + 6); ctx.lineTo(x + bw * 0.4, y + 20); ctx.lineTo(x + bw * 0.34, y + 34); ctx.stroke(); }
      }
    }
    hatch(ctx, rng, 34, 4, h * 0.1, w - 4, h, t.line, 20, 2, 1.55, 0.35);
    const gg = ctx.createLinearGradient(0, h * 0.5, 0, h); gg.addColorStop(0, 'rgba(40,32,24,0)'); gg.addColorStop(1, 'rgba(40,32,24,0.5)');
    ctx.fillStyle = gg; ctx.fillRect(0, 0, w, h);
    ctx.restore();
    for (let x = 4; x < w - 30; x += 56) ink(ctx, c => c.rect(x, 0, 34, h * 0.1), col, { line: 4, d: 8 });
  };
  /* foreground: dark dry grass blades (closest to camera, in shadow) */
  P.tuft = (ctx, w, h, rng, o) => {
    const col = o.col || '#3c3a22', t = tones(col);
    const blades = [];
    for (let i = 0; i < 13; i++) blades.push([w * 0.5 + rng.range(-w * 0.34, w * 0.34), h * rng.range(0.45, 0.97), rng.range(-w * 0.3, w * 0.3), rng.range(7, 12)]);
    const blade = ([x, hh, lean, bw]) => c => { c.moveTo(x - bw, h); c.lineTo(x - bw * 0.25 + lean * 0.4, h - hh * 0.55); c.lineTo(x + lean, h - hh); c.lineTo(x + bw * 0.3 + lean * 0.4, h - hh * 0.5); c.lineTo(x + bw, h); c.closePath(); };
    ctx.beginPath(); for (const b of blades) blade(b)(ctx); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
    for (const b of blades) cel(ctx, blade(b), rng.chance(0.3) ? C.adjust(col, 0.05) : col, { d: 5, e: 0, t });
  };
  /* the walkable lane: dusty dirt with a ragged inked back edge, dirty patches, ruts, scratches,
     scorch marks, splintered planks, spent arrows and dry tufts (no pebble confetti) */
  P.ground = (ctx, w, h, rng, o) => {
    const dirt = o.dirt || '#a39467', t = tones(dirt), grass = o.grass || '#6c6a3c';
    const wrap = fn => { fn(0); fn(-w); fn(w); };
    const lip = x => 12 + Math.sin((x / w) * TAU * 7) * 3.5 + Math.sin((x / w) * TAU * 19 + 1) * 2 + Math.sin((x / w) * TAU * 41 + 2) * 1.2;
    const area = c => { c.moveTo(-10, h + 10); for (let x = -10; x <= w + 10; x += 8) c.lineTo(x, lip(x)); c.lineTo(w + 10, h + 10); c.closePath(); };
    ctx.save(); ctx.beginPath(); area(ctx); ctx.clip();
    ctx.fillStyle = dirt; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, C.rgba(t.shadow, 0.1)); g.addColorStop(0.3, C.rgba(dirt, 0)); g.addColorStop(1, C.rgba(t.shadow, 0.35));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // big dirty and dusty patches
    for (let i = 0; i < 18; i++) {
      const x = rng.next() * w, y = 30 + rng.next() * (h - 30), rx = rng.range(70, 200), dark = rng.chance(0.6), seed = rng.int(0, 1e6);
      wrap(off => { const r2 = RR.Rng(seed); ctx.beginPath(); smooth(jag(x + off, y, rx, rx * r2.range(0.14, 0.24), 12, 0.82, r2))(ctx); ctx.fillStyle = dark ? C.rgba(t.shadow, 0.3) : C.rgba(t.light, 0.22); ctx.fill(); });
    }
    // wheel ruts
    for (let i = 0; i < 6; i++) {
      const yy = h * rng.range(0.3, 0.82), x0 = rng.next() * w, len = rng.range(260, 560), amp = rng.range(2, 5), ph = rng.range(0, TAU);
      wrap(off => {
        const xa = x0 + off, xb = xa + len;
        const seg = (dy, col, lw, a) => {
          const gg = ctx.createLinearGradient(xa, 0, xb, 0);
          gg.addColorStop(0, C.rgba(col, 0)); gg.addColorStop(0.2, C.rgba(col, a)); gg.addColorStop(0.8, C.rgba(col, a)); gg.addColorStop(1, C.rgba(col, 0));
          ctx.beginPath(); for (let x = xa; x <= xb; x += 16) { const y = yy + dy + Math.sin((x - off) * 0.012 + ph) * amp; x === xa ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
          ctx.strokeStyle = gg; ctx.lineWidth = lw; ctx.stroke();
        };
        seg(0, t.line, 9, 0.35); seg(6, t.light, 3, 0.35);
      });
    }
    // scratchy dirt marks
    for (let i = 0; i < 60; i++) {
      const x = rng.next() * w, y = 26 + rng.next() * (h - 26), l = rng.range(8, 22), a = rng.range(-0.25, 0.25);
      wrap(off => { ctx.strokeStyle = C.rgba(t.line, 0.32); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x + off, y); ctx.lineTo(x + off + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); });
    }
    // the back bank: a darker earth band under the lip
    ctx.fillStyle = C.rgba(t.line, 0.4); ctx.beginPath(); ctx.moveTo(-10, 0); for (let x = -10; x <= w + 10; x += 8) ctx.lineTo(x, lip(x) + 14 + Math.sin((x / w) * TAU * 13) * 3); ctx.lineTo(w + 10, 0); ctx.fill();
    // scorch marks
    for (let i = 0; i < (o.scorch || 0); i++) { const x = rng.next() * w, y = h * rng.range(0.3, 0.85), r = rng.range(26, 46), seed = rng.int(0, 1e6); wrap(off => scorch(ctx, x + off, y, r, RR.Rng(seed))); }
    // stones (few, inked)
    for (let i = 0; i < 4; i++) {
      const x = rng.next() * w, y = h * 0.2 + rng.next() * h * 0.75, r = rng.range(4, 8), seed = rng.int(0, 1e6);
      wrap(off => ink(ctx, stoneBlob(x + off, y, r * 1.3, r, RR.Rng(seed)), '#8f8574', { line: 2, d: r * 0.5 }));
    }
    // splintered planks
    for (let i = 0; i < (o.planks || 0); i++) { const x = rng.next() * w, y = h * rng.range(0.25, 0.9), a = rng.range(-0.5, 0.5), l = rng.range(40, 80); wrap(off => plank(ctx, x + off, y, a, l, rng.range(9, 13), '#9c7848')); }
    // dry tufts
    for (let i = 0; i < (o.tufts ?? 7); i++) { const x = rng.next() * w, y = h * 0.14 + Math.pow(rng.next(), 1.5) * h * 0.8, s = rng.range(0.8, 1.3), seed = rng.int(0, 1e6); wrap(off => dryTuft(ctx, RR.Rng(seed), x + off, y, s, grass)); }
    // spent arrows
    for (let i = 0; i < (o.arrows || 0); i++) { const x = rng.next() * w, y = h * rng.range(0.2, 0.9), a = rng.range(-0.6, 0.6), l = rng.range(30, 44); wrap(off => arrow(ctx, x + off, y, a, l, C.rgba(t.line, 0.45))); }
    ctx.restore();
    // ink the lip and stick dry grass up from it
    ctx.beginPath(); for (let x = -10; x <= w + 10; x += 8) x === -10 ? ctx.moveTo(x, lip(x)) : ctx.lineTo(x, lip(x));
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    for (let x = rng.range(0, 30); x < w; x += rng.range(60, 150)) { const s = rng.range(0.7, 1.2), seed = rng.int(0, 1e6); wrap(off => dryTuft(ctx, RR.Rng(seed), x + off, lip(x) + 4, s, grass)); }
  };
  /* the flat battlefield between the horizon and the lane: hazy dirt with long flat streaks,
     burnt patches and small far debris (stuck arrows, dry tufts) scaled by depth */
  P.plain = (ctx, w, h, rng, o) => {
    const col = o.col, t = tones(col), top = h * (o.top ?? 0.2);
    const edge = x => top + Math.sin((x / w) * TAU * 3 + 1) * 4 + Math.sin((x / w) * TAU * 11) * 2;
    const path = c => { c.moveTo(-4, h + 4); for (let x = -4; x <= w + 4; x += 8) c.lineTo(x, edge(x)); c.lineTo(w + 4, h + 4); c.closePath(); };
    const wrap = fn => { fn(0); fn(-w); fn(w); };
    ctx.beginPath(); path(ctx); ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    const g = ctx.createLinearGradient(0, top, 0, h); g.addColorStop(0, C.rgba(t.light, 0.2)); g.addColorStop(1, C.rgba(t.shadow, 0.3));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const u = Math.pow(rng.next(), 1.3), y = top + 6 + u * (h - top - 6), x = rng.next() * w, len = rng.range(60, 260) * (0.4 + u), th = 1.5 + u * 7, dark = rng.chance(0.6);
      wrap(off => { ctx.fillStyle = dark ? C.rgba(t.shadow, 0.3) : C.rgba(t.light, 0.22); ctx.beginPath(); ctx.ellipse(x + off, y, len / 2, th / 2, 0, 0, TAU); ctx.fill(); });
    }
    for (let i = 0; i < (o.burns || 0); i++) {
      const x = rng.next() * w, u = rng.next(), y = top + 10 + u * (h - top - 20), r = 12 + u * 24, seed = rng.int(0, 1e6);
      wrap(off => scorch(ctx, x + off, y, r, RR.Rng(seed)));
    }
    for (let i = 0; i < (o.tufts || 0); i++) {
      const x = rng.next() * w, u = rng.next(), y = top + 8 + u * (h - top - 8), k = 0.35 + u * 0.55, seed = rng.int(0, 1e6);
      wrap(off => { ctx.save(); ctx.translate(x + off, y); ctx.scale(k, k); dryTuft(ctx, RR.Rng(seed), 0, 0, 1, o.grass || '#6c6a3c'); ctx.restore(); });
    }
    for (let i = 0; i < (o.arrows || 0); i++) {
      const x = rng.next() * w, u = rng.next(), y = top + 8 + u * (h - top - 8), k = 0.3 + u * 0.5, a = rng.range(-0.6, 0.6);
      wrap(off => { ctx.save(); ctx.translate(x + off, y); ctx.scale(k, k); arrow(ctx, 0, 0, a, 36, C.rgba(t.shadow, 0.5)); ctx.restore(); });
    }
    const hg = ctx.createLinearGradient(0, top, 0, top + (h - top) * 0.5); hg.addColorStop(0, `rgba(${HAZE},${o.haze ?? 0.4})`); hg.addColorStop(1, `rgba(${HAZE},0)`);
    ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);
    ctx.restore();
    ctx.beginPath(); for (let x = -4; x <= w + 4; x += 8) x === -4 ? ctx.moveTo(x, edge(x)) : ctx.lineTo(x, edge(x));
    ctx.lineWidth = 2.5; ctx.strokeStyle = o.lineCol || t.line; ctx.stroke();
  };
  /* distant castle on a crag: thin brown line work, flat slate fills, hard shadow sides, a breach */
  P.castle = (ctx, w, h, rng, o) => {
    const col = o.col || '#8d8f94', t = tones(col), lc = o.lineCol || t.line, LN = 2.5;
    const crag = c => { c.moveTo(0, h); c.quadraticCurveTo(w * 0.18, h * 0.66, w * 0.42, h * 0.6); c.quadraticCurveTo(w * 0.7, h * 0.56, w, h); c.closePath(); };
    cel(ctx, crag, o.crag || C.mix(col, '#8a7a58', 0.55), { line: LN, lineCol: lc, d: 14, marks: (c, tt) => hatch(c, rng, 30, 0, h * 0.6, w, h, tt.shadow, 14, 2, 1.2, 0.6) });
    const gy = h * 0.62;
    const tp = (x, tw, th, mer) => c => {
      c.moveTo(x, gy + 6); c.lineTo(x, gy - th);
      if (mer) {
        const n = Math.max(2, Math.round(tw / 16)), mw = tw / (2 * n - 1);
        for (let i = 0; i < n; i++) { const mx = x + i * 2 * mw; c.lineTo(mx, gy - th - 10); c.lineTo(mx + mw, gy - th - 10); if (i < n - 1) { c.lineTo(mx + mw, gy - th); c.lineTo(mx + 2 * mw, gy - th); } }
      }
      c.lineTo(x + tw, gy - th); c.lineTo(x + tw, gy + 6); c.closePath();
    };
    const tower = (x, tw, th, cone) => {
      cel(ctx, tp(x, tw, th, !cone), col, { line: LN, lineCol: lc, d: tw * 0.3, marks: c => { c.fillStyle = lc; for (let i = 0; i < 2; i++) c.fillRect(x + tw * 0.42, gy - th * (0.45 + i * 0.25), 4, 10); } });
      if (!cone) return;
      const apex = gy - th - tw * 1.25, mx = x + tw / 2;
      cel(ctx, poly([[x - 7, gy - th + 2], [mx, apex], [x + tw + 7, gy - th + 2]]), o.roof || '#6f6670', { line: LN, lineCol: lc, d: 8 });
      ctx.strokeStyle = lc; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, apex); ctx.lineTo(mx, apex - 20); ctx.stroke();
      ctx.fillStyle = o.flag || '#9e3b32'; ctx.beginPath(); ctx.moveTo(mx + 1, apex - 20); ctx.lineTo(mx + 18, apex - 16); ctx.lineTo(mx + 11, apex - 13); ctx.lineTo(mx + 17, apex - 9); ctx.lineTo(mx + 1, apex - 10); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 1.5; ctx.stroke();
    };
    const cx = w / 2;
    tower(cx - 130, 250, 74, false);
    tower(cx - 160, 46, 136, true); tower(cx + 112, 46, 124, true); tower(cx - 34, 60, 178, true); tower(cx + 44, 38, 116, true);
    ctx.beginPath(); poly(jag(cx - 72, gy - 36, 20, 15, 10, 0.6, rng))(ctx); ctx.fillStyle = C.mix(lc, '#000000', 0.3); ctx.fill();
    if (o.haze) { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(${o.haze})`; ctx.fillRect(0, 0, w, h); ctx.restore(); }
  };
  /* cottage: stone footing, grimy plaster and dark timber, black windows, rough thatch; the burnt
     variant has a caved-in roof with charred rafters, an ember rim and soot */
  P.cottage = (ctx, w, h, rng, o) => {
    const wall = o.wall || '#c9b791', timber = '#4e3626', thatch = o.burnt ? '#7e6238' : (o.thatch || '#a5884c'), LN = 4, tw = tones(wall);
    const bx = w * 0.15, bw = w * 0.7, by = h * 0.46, bh = h * 0.5, gy = by + bh;
    for (let x = bx - 6; x < bx + bw + 4; x += 26) ink(ctx, stoneBlob(x + 12, gy - 6, 14, 9, rng), '#968d80', { line: 2.5, d: 4 });
    ink(ctx, c => c.rect(bx, by, bw, bh - 10), wall, { line: LN, d: 0 });
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh - 10); ctx.clip();
    ctx.fillStyle = tw.shadow; ctx.fillRect(bx + bw * 0.74, by, bw, bh);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + 34); for (let x = bx + bw; x >= bx; x -= 18) ctx.lineTo(x, by + 30 + Math.sin(x * 0.4) * 3); ctx.closePath(); ctx.fill();
    hatch(ctx, rng, 26, bx, by + 30, bx + bw, gy, tw.shadow, 20, 2, 1.5, 0.55);
    if (o.burnt) { const sg = ctx.createLinearGradient(0, by, 0, by + bh * 0.7); sg.addColorStop(0, 'rgba(34,26,20,0.6)'); sg.addColorStop(1, 'rgba(34,26,20,0)'); ctx.fillStyle = sg; ctx.fillRect(bx, by, bw, bh); }
    const beams = c => {
      c.moveTo(bx + bw * 0.5, by); c.lineTo(bx + bw * 0.5, gy);
      c.moveTo(bx, by + bh * 0.47); c.lineTo(bx + bw, by + bh * 0.47);
      c.moveTo(bx + 8, by + bh * 0.47); c.lineTo(bx + bw * 0.24, by + 8);
      c.moveTo(bx + bw - 8, by + bh * 0.47); c.lineTo(bx + bw * 0.76, by + 8);
    };
    ctx.lineCap = 'butt';
    ctx.beginPath(); beams(ctx); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); beams(ctx); ctx.lineWidth = 6.5; ctx.strokeStyle = timber; ctx.stroke();
    ctx.lineCap = 'round';
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = LN; ctx.strokeRect(bx, by, bw, bh - 10);
    const win = (x, y, s) => {
      ink(ctx, c => c.rect(x, y, s, s), o.burnt ? '#2a1c18' : '#2f2c33', { line: 3, d: 0 });
      if (o.burnt) { ctx.fillStyle = 'rgba(255,130,40,0.45)'; ctx.fillRect(x + 3, y + s * 0.5, s - 6, s * 0.45); }
      ctx.strokeStyle = timber; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s / 2, y + s); ctx.moveTo(x, y + s / 2); ctx.lineTo(x + s, y + s / 2); ctx.stroke();
      ink(ctx, c => c.rect(x - 5, y + s, s + 10, 7), '#6e5236', { line: 2.5, d: 3 });
      if (rng.chance(0.45)) {
        ctx.save(); ctx.translate(x + s + 2, y + 2); ctx.rotate(rng.range(0.15, 0.4));
        ink(ctx, c => c.rect(0, 0, s * 0.42, s), '#6e5236', { line: 2.5, d: 4, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; c.beginPath(); c.moveTo(s * 0.21, 3); c.lineTo(s * 0.21, s - 3); c.stroke(); } });
        ctx.restore();
      }
    };
    win(bx + bw * 0.12, by + bh * 0.55, bw * 0.2); win(bx + bw * 0.14, by + bh * 0.1, bw * 0.17); win(bx + bw * 0.66, by + bh * 0.1, bw * 0.17);
    const dx = bx + bw * 0.6, dw = bw * 0.2, dt = by + bh * 0.56;
    const door = c => { c.moveTo(dx, gy - 8); c.lineTo(dx, dt + dw * 0.4); c.quadraticCurveTo(dx + dw / 2, dt - dw * 0.15, dx + dw, dt + dw * 0.4); c.lineTo(dx + dw, gy - 8); c.closePath(); };
    ink(ctx, door, '#5e4430', { line: 3.5, d: 6, marks: (c, t) => { c.strokeStyle = t.line; c.lineWidth = 2.5; c.beginPath(); c.moveTo(dx + dw * 0.35, dt); c.lineTo(dx + dw * 0.35, gy); c.moveTo(dx + dw * 0.68, dt); c.lineTo(dx + dw * 0.68, gy); c.stroke(); } });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(dx + dw * 0.8, dt + dw * 0.75, 3, 0, TAU); ctx.fill();
    ink(ctx, c => c.rect(w * 0.64, h * 0.08, w * 0.09, h * 0.26), '#857c72', { line: LN, d: 8, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; for (let y = h * 0.12; y < h * 0.34; y += 12) { c.beginPath(); c.moveTo(w * 0.64, y); c.lineTo(w * 0.73, y); c.stroke(); } } });
    const roof = c => { c.moveTo(w * 0.03, by + 14); c.quadraticCurveTo(w * 0.12, h * 0.2, w * 0.5, h * 0.13); c.quadraticCurveTo(w * 0.88, h * 0.2, w * 0.97, by + 14); c.quadraticCurveTo(w * 0.98, by + 30, w * 0.88, by + 26); c.quadraticCurveTo(w * 0.5, by + 40, w * 0.12, by + 26); c.quadraticCurveTo(w * 0.02, by + 30, w * 0.03, by + 14); c.closePath(); };
    ink(ctx, roof, thatch, {
      line: LN + 0.5, d: 16, e: 5,
      marks: (c, t) => {
        c.strokeStyle = t.shadow; c.lineWidth = 2.5;
        for (let i = 0; i < 70; i++) { const x = rng.range(w * 0.06, w * 0.94), y = rng.range(h * 0.16, by + 24), l = rng.range(10, 18); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x - w / 2) * 0.05, y + l); c.stroke(); }
        c.strokeStyle = t.line; c.lineWidth = 3; c.globalAlpha = 0.6;
        for (let i = 1; i <= 2; i++) { const y = h * 0.13 + i * (by - h * 0.13) / 3; c.beginPath(); c.moveTo(w * 0.08, y + 26); c.quadraticCurveTo(w * 0.5, y - 10, w * 0.92, y + 26); c.stroke(); }
        c.globalAlpha = 1;
        if (!o.burnt) return;
        const hole = smooth([[w * 0.28, h * 0.2], [w * 0.4, h * 0.16], [w * 0.5, h * 0.24], [w * 0.47, h * 0.36], [w * 0.36, h * 0.4], [w * 0.26, h * 0.32]]);
        c.beginPath(); hole(c); c.fillStyle = '#1a120e'; c.fill();
        c.save(); c.beginPath(); hole(c); c.clip();
        for (let i = 0; i < 4; i++) { const xx = w * (0.24 + i * 0.075); c.beginPath(); c.moveTo(xx - 20, h * 0.44); c.lineTo(xx + 30, h * 0.12); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#4a3324'; c.stroke(); }
        c.restore();
        c.beginPath(); hole(c); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#b4541e'; c.stroke();
        c.fillStyle = 'rgba(30,22,18,0.5)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(rng.range(w * 0.2, w * 0.8), rng.range(h * 0.18, by), rng.range(8, 16), 0, TAU); c.fill(); }
      },
    });
    if (o.burnt) { ctx.fillStyle = 'rgba(30,22,18,0.55)'; for (const xx of [bx + bw * 0.22, bx + bw * 0.74]) { ctx.beginPath(); ctx.moveTo(xx - 18, by + bh * 0.08); ctx.quadraticCurveTo(xx, by - 10, xx + 18, by + bh * 0.08); ctx.closePath(); ctx.fill(); } }
  };
  P.fence = (ctx, w, h, rng) => {
    const wood = '#8f7150', LN = 3.5, sag = rng.chance(0.5) ? h * 0.26 : 0;
    for (const y of [0.3, 0.6]) {
      const d = y < 0.5 ? sag : 0;
      ink(ctx, poly([[2, h * y], [w - 2, h * y - 7 + d], [w - 2, h * y + 8 + d], [2, h * y + 14]]), C.adjust(wood, 0.02), { line: LN, d: 5, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; c.beginPath(); c.moveTo(20, h * y + 6); c.lineTo(w * 0.45, h * y + 4 + d * 0.4); c.stroke(); } });
    }
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * (w - 28) / 2, top = h * 0.08 + rng.range(-5, 5), lean = rng.range(-4, 4);
      ink(ctx, poly([[x - 8, h - 3], [x - 8 + lean, top + 8], [x + lean, top], [x + 8 + lean, top + 8], [x + 8, h - 3]]), wood, { line: LN, d: 6, marks: c => { c.fillStyle = INK; c.beginPath(); c.arc(x, h * 0.33, 2.2, 0, TAU); c.arc(x, h * 0.63, 2.2, 0, TAU); c.fill(); } });
    }
  };
  P.hay = (ctx, w, h, rng) => {
    const shape = c => { c.moveTo(w * 0.06, h - 3); c.quadraticCurveTo(w * 0.0, h * 0.35, w * 0.3, h * 0.14); c.quadraticCurveTo(w * 0.5, h * 0.02, w * 0.7, h * 0.14); c.quadraticCurveTo(w * 1.0, h * 0.35, w * 0.94, h - 3); c.closePath(); };
    ink(ctx, shape, '#bf9c52', { line: 4, d: 16, e: 5, marks: (c, t) => {
      c.strokeStyle = t.shadow; c.lineWidth = 2.5;
      for (let i = 0; i < 55; i++) { const x = rng.range(w * 0.1, w * 0.9), y = rng.range(h * 0.15, h * 0.95), a = rng.range(1.2, 1.9); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); }
      c.strokeStyle = '#7e5f30'; c.lineWidth = 5; c.beginPath(); c.moveTo(w * 0.04, h * 0.55); c.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.96, h * 0.55); c.stroke();
    } });
  };
  P.windmill = (ctx, w, h, rng) => {
    const body = c => { c.moveTo(w * 0.28, h - 3); c.lineTo(w * 0.37, h * 0.3); c.lineTo(w * 0.63, h * 0.3); c.lineTo(w * 0.72, h - 3); c.closePath(); };
    ink(ctx, body, '#cfc2a2', { line: 4, d: 20, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; for (let y = h * 0.4; y < h; y += 26) { c.beginPath(); c.moveTo(w * 0.3, y); c.lineTo(w * 0.7, y); c.stroke(); } hatch(c, rng, 20, w * 0.3, h * 0.35, w * 0.7, h, t.shadow, 18, 2, 1.5, 0.5); } });
    ink(ctx, c => { c.moveTo(w * 0.46, h - 3); c.lineTo(w * 0.46, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.82, w * 0.54, h * 0.86); c.lineTo(w * 0.54, h - 3); c.closePath(); }, '#5e4430', { line: 3, d: 4 });
    ink(ctx, c => c.rect(w * 0.47, h * 0.5, w * 0.06, h * 0.07), '#2f2c33', { line: 3, d: 0 });
    ink(ctx, c => { c.moveTo(w * 0.33, h * 0.32); c.quadraticCurveTo(w * 0.36, h * 0.17, w * 0.5, h * 0.14); c.quadraticCurveTo(w * 0.64, h * 0.17, w * 0.67, h * 0.32); c.closePath(); }, '#7e4a34', { line: 4, d: 10 });
  };
  P.well = (ctx, w, h) => {
    const stone = '#948b80';
    ink(ctx, c => { c.moveTo(w * 0.12, h * 0.6); c.lineTo(w * 0.12, h - 6); c.quadraticCurveTo(w * 0.5, h + 2, w * 0.88, h - 6); c.lineTo(w * 0.88, h * 0.6); c.closePath(); }, stone, { line: 3.5, d: 12, marks: (c, t) => { c.strokeStyle = t.line; c.lineWidth = 2.2; for (let y = h * 0.68; y < h; y += 14) for (let x = w * 0.12 + ((y / 14) % 2) * 10; x < w * 0.88; x += 22) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 12); c.stroke(); } for (let y = h * 0.68; y < h; y += 14) { c.beginPath(); c.moveTo(w * 0.12, y); c.lineTo(w * 0.88, y); c.stroke(); } } });
    ink(ctx, c => c.ellipse(w * 0.5, h * 0.6, w * 0.38, h * 0.06, 0, 0, TAU), C.adjust(stone, 0.04), { line: 3.5, d: 0 });
    ctx.fillStyle = '#1e1a1c'; ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.605, w * 0.3, h * 0.035, 0, 0, TAU); ctx.fill();
    for (const x of [0.2, 0.8]) ink(ctx, c => c.rect(w * x - 5, h * 0.2, 10, h * 0.42), '#5e4430', { line: 3, d: 4 });
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w * 0.2, h * 0.3); ctx.lineTo(w * 0.8, h * 0.3); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.3); ctx.lineTo(w * 0.5, h * 0.44); ctx.stroke();
    ink(ctx, c => c.rect(w * 0.43, h * 0.44, w * 0.14, h * 0.09), '#6e5236', { line: 2.5, d: 4 });
    ink(ctx, poly([[w * 0.06, h * 0.24], [w * 0.5, h * 0.03], [w * 0.94, h * 0.24]]), '#7e4a34', { line: 4, d: 8 });
  };
  P.post = (ctx, w, h) => {
    ink(ctx, poly([[w * 0.3, h], [w * 0.3, h * 0.06], [w * 0.5, 2], [w * 0.7, h * 0.06], [w * 0.7, h]]), '#4e3a2a', { line: 4, d: 9, marks: (c, t) => { c.strokeStyle = t.line; c.lineWidth = 2.5; for (let y = h * 0.2; y < h; y += 46) { c.beginPath(); c.moveTo(w * 0.4, y); c.lineTo(w * 0.45, y + 24); c.stroke(); } } });
  };

  /* ---------------------------------------------------------- live overlays */
  function flame(ctx, x, y, s, t, seed) {
    const layers = [['#d9342a', 1], ['#ff8a2a', 0.78], ['#ffc43a', 0.55], ['#fff3b8', 0.3]];
    for (const [col, k] of layers) {
      ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const ph = t * 0.22 + seed + i * 2.1;
        const fx = x + (i - 1) * s * 0.32 * k, top = y - s * k * (1 + 0.35 * Math.sin(ph) + 0.2 * Math.sin(ph * 2.7));
        const wob = Math.sin(ph * 1.3) * s * 0.15;
        ctx.moveTo(fx - s * 0.3 * k, y); ctx.quadraticCurveTo(fx - s * 0.32 * k, y - s * 0.5 * k, fx + wob, top);
        ctx.quadraticCurveTo(fx + s * 0.32 * k, y - s * 0.5 * k, fx + s * 0.3 * k, y); ctx.closePath();
      }
      ctx.fill();
    }
  }
  function glow(ctx, x, y, r, col, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
  }
  /** soft smoke puff sprites: near (sooty) and far (hazed) */
  const puff = (key, col, top) => sprite(key, 128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, C.rgba(col, 1)); g.addColorStop(0.5, C.rgba(col, 0.92)); g.addColorStop(0.78, C.rgba(col, 0.45)); g.addColorStop(1, C.rgba(col, 0));
    c.fillStyle = g; c.fillRect(0, 0, w, w);
    const g2 = c.createRadialGradient(w * 0.4, w * 0.36, 0, w * 0.4, w * 0.36, w * 0.3);
    g2.addColorStop(0, C.rgba(top, 0.7)); g2.addColorStop(1, C.rgba(top, 0));
    c.fillStyle = g2; c.fillRect(0, 0, w, w);
  }, 0.5, 0.5);
  const smokePuff = far => (far ? puff('smokepuff:far', far.col || '#6b6458', far.top || '#7d7668') : puff('smokepuff', '#4f4945', '#68615b'));
  function sails(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.lineWidth = 3; ctx.strokeStyle = INK;
      ctx.fillStyle = '#5e4430'; ctx.beginPath(); ctx.rect(-3.5 * s, 0, 7 * s, 124 * s); ctx.fill(); ctx.stroke();
      const len = i === 1 ? 52 : 94;
      ctx.fillStyle = '#b8a67f'; ctx.beginPath(); ctx.moveTo(5 * s, 26 * s); ctx.lineTo(33 * s, 26 * s); ctx.lineTo(33 * s, (26 + len) * s);
      if (i === 1) { ctx.lineTo(26 * s, (26 + len - 10) * s); ctx.lineTo(19 * s, (26 + len + 4) * s); ctx.lineTo(11 * s, (26 + len - 8) * s); }
      ctx.lineTo(5 * s, (26 + len) * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(78,54,38,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); for (let k = 1; k < 4; k++) { const yy = (26 + k * 23.5) * s; if (yy < (26 + len - 4) * s) { ctx.moveTo(5 * s, yy); ctx.lineTo(33 * s, yy); } } ctx.moveTo(19 * s, 26 * s); ctx.lineTo(19 * s, (20 + len) * s); ctx.stroke();
    }
    ctx.fillStyle = '#4a3324'; ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  /** a flying arrow silhouette pointing along +x */
  function flyArrow(ctx, x, y, a, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
    ctx.strokeStyle = '#2a2119'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(16, 0); ctx.stroke();
    ctx.fillStyle = '#2a2119'; ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(14, -5); ctx.lineTo(16, 0); ctx.lineTo(14, 5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-25, -6); ctx.lineTo(-20, 0); ctx.lineTo(-25, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  /** a crow silhouette; flap in -1..1, dir ±1 */
  function crow(ctx, x, y, s, flap, dir) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
    const wy = flap * 11;
    ctx.fillStyle = '#231b17'; ctx.beginPath();
    ctx.moveTo(-3, 0); ctx.quadraticCurveTo(-11, -7 - wy * 0.5, -24, -2 - wy); ctx.quadraticCurveTo(-13, 1, -4, 4);
    ctx.moveTo(3, 0); ctx.quadraticCurveTo(9, -7 - wy * 0.5, 21, -3 - wy); ctx.quadraticCurveTo(11, 1, 4, 4);
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 2, 9, 4.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(8.5, -0.5, 3.8, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, -2); ctx.lineTo(17.5, 0.5); ctx.lineTo(11, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-7, 1); ctx.lineTo(-16, -2); ctx.lineTo(-15, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawFlyers(ctx, sc, camX, t) {
    for (const fl of sc.flyers) {
      const ox = camX * fl.f - RR.W / 2;
      if (fl.kind === 'volley') {
        const cyc = ((t + fl.off) / fl.period) % 1, U = cyc * 1.7;
        for (let i = 0; i < fl.n; i++) {
          const u = U - i * 0.035; if (u < 0 || u > 1) continue;
          const x = fl.x0 - ox + fl.dir * u * fl.span + ((i * 37) % 60) - 30, y = fl.y0 - Math.sin(u * Math.PI) * fl.arc + ((i * 53) % 44) - 22;
          flyArrow(ctx, x, y, Math.atan2(-Math.cos(u * Math.PI) * Math.PI * fl.arc, fl.dir * fl.span), fl.s);
        }
      } else {
        for (let i = 0; i < fl.n; i++) {
          const ang = t * fl.sp + i * 1.9 + fl.seed, R = fl.R * (1 + 0.25 * Math.sin(i * 2.3));
          const x = fl.x - ox + Math.cos(ang) * R, y = fl.y + Math.sin(ang) * R * 0.3 + i * 7;
          crow(ctx, x, y, fl.s * (0.85 + 0.15 * Math.sin(i * 1.7)), Math.sin(t * 0.32 + i * 1.7), -Math.sin(ang) >= 0 ? 1 : -1);
        }
      }
    }
  }

  /* -------------------------------------------------------------- scenery */
  const LAYERS = [
    { id: 'sky', f: 0 }, { id: 'far', f: 0.08 }, { id: 'hills', f: 0.18 }, { id: 'mid', f: 0.42 },
    { id: 'near', f: 0.75 }, { id: 'lane', f: 1 }, { id: 'fore', f: 1.25 },
  ];
  /** recipe → scenery. recipe: { theme, width, seed, laneTop, place:[{layer,type,x,y,o}] } */
  function build(recipe) {
    const rng = RR.Rng(recipe.seed || 11);
    const sc = { recipe, layers: {}, smoke: [], flames: [], flyers: [], bands: [], time: 0, width: recipe.width, laneTop: recipe.laneTop || RR.LANE.top, theme: recipe.theme };
    for (const L of LAYERS) sc.layers[L.id] = { f: L.f, items: [] };
    THEMES[recipe.theme].populate(sc, rng, recipe);
    for (const pl of recipe.place || []) add(sc, pl.layer, pl.type, pl.x, pl.y, pl.o || {});
    for (const id in sc.layers) sc.layers[id].items.sort((a, b) => a.x - b.x);
    return sc;
  }
  const withO = (p, d) => (c, w, h, r, o) => p(c, w, h, r, Object.assign({}, d, o));
  const TYPES = {
    cloud: { w: 520, h: 140, p: P.cloud, var: 4 },
    cottage: { w: 300, h: 290, p: P.cottage, var: 3 },
    cottageBurnt: { w: 300, h: 290, p: withO(P.cottage, { burnt: true }), var: 2 },
    deadTree: { w: 340, h: 420, p: P.deadTree, var: 4 },
    deadTreeFar: { w: 250, h: 300, p: withO(P.deadTree, { far: true, col: '#6a5a48' }), var: 3 },
    scrubTree: { w: 320, h: 380, p: P.scrubTree, var: 4 },
    scrubTreeFar: { w: 230, h: 270, p: withO(P.scrubTree, { far: true, col: '#6f6e48', trunk: '#5a4a38' }), var: 3 },
    tree: { w: 320, h: 380, p: P.scrubTree, var: 4 },
    treeDark: { w: 340, h: 420, p: withO(P.scrubTree, { col: '#4a5230', trunk: '#3e3226' }), var: 3 },
    treeFar: { w: 230, h: 270, p: withO(P.scrubTree, { far: true, col: '#59603f', trunk: '#4a3e30' }), var: 3 },
    bush: { w: 210, h: 130, p: P.bush, var: 3 },
    bushDark: { w: 210, h: 130, p: withO(P.bush, { col: '#454a2c' }), var: 3 },
    briar: { w: 260, h: 150, p: P.briar, var: 3 },
    briarFore: { w: 240, h: 140, p: withO(P.briar, { col: '#2e2c1c' }), var: 2 },
    fence: { w: 220, h: 96, p: P.fence, var: 2 },
    palisade: { w: 420, h: 300, p: P.palisade, var: 3 },
    palisadeFar: { w: 360, h: 200, p: withO(P.palisade, { far: true, broken: true, col: '#7a6448' }), var: 2 },
    cart: { w: 280, h: 170, p: P.cart, var: 2 },
    hay: { w: 170, h: 130, p: P.hay, var: 2 },
    windmill: { w: 230, h: 390, p: P.windmill, var: 1 },
    well: { w: 150, h: 180, p: P.well, var: 1 },
    wall: { w: 440, h: 300, p: P.wall, var: 2 },
    wallFar: { w: 380, h: 240, p: withO(P.wall, { col: '#646a74' }), var: 2 },
    tuft: { w: 170, h: 130, p: P.tuft, var: 3 },
    stakes: { w: 200, h: 260, p: P.stakes, var: 3 },
    stakesFore: { w: 240, h: 260, p: withO(P.stakes, { col: '#3a2c21', n: 2, short: true }), var: 3 },
    post: { w: 80, h: 340, p: P.post, var: 1 },
  };
  /** add an element; type selects a painter + sprite size; variants are cached by key */
  function add(sc, layer, type, x, y, o = {}) {
    const T = TYPES[type]; if (!T) return null;
    const v = o.v ?? ((((x * 7919) | 0) >>> 0) % T.var);
    const spr = sprite(type + ':' + v + ':' + (o.key || ''), T.w, T.h, (ctx, w, h, rng) => T.p(ctx, w, h, rng, o.paint || {}));
    const it = { type, x, y, s: o.s || 1, spr, flip: !!o.flip, sway: o.sway || 0, alpha: o.alpha ?? 1, fx: o.fx || null, seed: x * 0.013 };
    sc.layers[layer].items.push(it);
    return it;
  }
  /** a seamless parallax band (range, horizon brush, plain), drawn bottom-aligned at y */
  function band(sc, key, w, h, painter, o, f, y) {
    sc.bands.push({ spr: sprite(key, w, h, (c, ww, hh, r) => painter(c, ww, hh, r, o), 0, 1), f, y });
  }
  const pickW = (rng, table) => { let r = rng.next() * table.reduce((s, e) => s + e[1], 0); for (const [v, wt] of table) { r -= wt; if (r <= 0) return v; } return table[table.length - 1][0]; };
  /** fire + smoke on every burnt cottage of a layer */
  function burnCottages(sc, rng, layer, y) {
    for (const it of sc.layers[layer].items) if (it.type === 'cottageBurnt') {
      const f = it.flip ? -1 : 1;
      sc.flames.push({ layer, x: it.x - f * 30 * it.s, y: y - 214 * it.s, s: 44 * it.s, seed: rng.next() * 10 });
      sc.flames.push({ layer, x: it.x - f * 2 * it.s, y: y - 226 * it.s, s: 32 * it.s, seed: rng.next() * 10 });
      sc.smoke.push({ layer, x: it.x - f * 20 * it.s, y: y - 250 * it.s, s: it.s, seed: rng.next() * 100 });
    }
  }
  /** far smoke columns rising from behind the horizon */
  function plumes(sc, rng, n, far) {
    for (let i = 0; i < n; i++) sc.smoke.push({ layer: 'far', x: 120 + (i + rng.range(0.1, 0.9)) * (2300 / n), y: 540, s: rng.range(0.8, 1.25), seed: rng.next() * 100, n: 30, rise: 640, drift: 320, r0: 20, r1: 120, speed: 0.0011, a: 0.5, far });
  }
  function volleys(sc, rng, n) {
    for (let i = 0; i < n; i++) sc.flyers.push({ kind: 'volley', x0: rng.range(-300, 700), y0: rng.range(330, 440), span: rng.range(1500, 2300), arc: rng.range(140, 240), dir: 1, period: rng.range(300, 460), off: rng.range(0, 460), n: 6 + rng.int(0, 5), f: 0.05, s: rng.range(0.75, 1) });
  }
  function crows(sc, rng, n) {
    for (let i = 0; i < n; i++) sc.flyers.push({ kind: 'crows', x: rng.range(200, 1800), y: rng.range(150, 300), R: rng.range(70, 150), n: 3 + rng.int(0, 3), sp: rng.range(0.006, 0.011) * rng.sign(), f: 0.04, s: rng.range(0.6, 0.85), seed: rng.next() * 10 });
  }

  /* ------------------------------------------------------------- themes */
  const THEMES = {};
  /* Stage 1-1: a raided farming hamlet under a dusty khaki sky */
  THEMES.hamlet = {
    sky: [[0, '#b5a57a'], [0.36, '#c8b886'], [0.6, '#d6c693'], [0.72, '#dacb98']],
    sun: [420, 210, 34, '250,238,196', 0.4, 0],
    populate(sc, rng, rc) {
      const W = rc.width;
      band(sc, 'range:hamlet', 2400, 430, P.range, { col: '#a6967a', lineCol: '#5a4936', snags: 12, lo: 0.12, hi: 0.5, haze: 0.38 }, 0.05, 560);
      sc.castle = sprite('castle:hamlet', 900, 430, (c, w, h, r) => P.castle(c, w, h, r, { col: '#8f8e8c', roof: '#6f6468', crag: '#9a8c6c', flag: '#9e3b32', lineCol: '#4e4238', haze: '214,200,160,0.25' }), 0.5, 1);
      sc.castleX = 1560; sc.castleY = 620;
      plumes(sc, rng, 3, { col: '#6b6458', top: '#7d7668' });
      band(sc, 'brush:hamlet', 2400, 220, P.hills, { top: 0.64, var: 0.05, col: '#8c8160', thicket: 300, thicketCol: '#54443a', thicketH: [14, 58], trees: 12, ridgeOnly: true, treeCol: '#5e5c3c', snags: 10, line: 2.5, lineCol: '#4e4034', scratch: 0 }, 0.12, 600);
      band(sc, 'plain:hamlet', 2400, 260, P.plain, { col: '#a59a6c', top: 0.2, burns: 6, arrows: 12, tufts: 16, grass: '#6c6a3c', haze: 0.45 }, 0.22, 740);
      volleys(sc, rng, 2); crows(sc, rng, 1);
      for (let x = 160; x < W * 0.42 + 2400; x += rng.range(220, 360)) {
        const type = pickW(rng, [['cottageBurnt', 3], ['cottage', 1.2], ['deadTreeFar', 1.8], ['scrubTreeFar', 1.4], ['palisadeFar', 1.4], ['windmill', 0.5]]);
        add(sc, 'mid', type, x, 712, { s: rng.range(0.7, 0.86), flip: rng.chance(0.4) });
      }
      for (let x = 0; x < W * 0.75 + 2400; x += rng.range(220, 400)) {
        const type = pickW(rng, [['palisade', 2.4], ['deadTree', 1.3], ['scrubTree', 1.2], ['cart', 0.8], ['hay', 0.7], ['stakes', 1], ['fence', 0.9], ['well', 0.4], ['bush', 0.8]]);
        add(sc, 'near', type, x, 750, { s: rng.range(0.85, 1.02), flip: rng.chance(0.5) });
      }
      for (let x = 260; x < W * 1.25 + 2400; x += rng.range(650, 1150)) {
        const tuft = rng.chance(0.55);
        add(sc, 'fore', tuft ? 'tuft' : 'stakesFore', x, 1092, { s: rng.range(1, 1.3), sway: tuft ? 1 : 0, flip: rng.chance(0.5) });
      }
      sc.ground = sprite('ground:hamlet', 1200, RR.H - sc.laneTop + 30, (c, w, h, r) => P.ground(c, w, h, r, { dirt: '#9a8f5f', grass: '#5f5d34', arrows: 7, scorch: 2, planks: 3, tufts: 6 }), 0, 0);
      burnCottages(sc, rng, 'mid', 712);
      for (const it of sc.layers.mid.items) if (it.type === 'windmill') it.fx = 'sails';
    },
  };
  /* Stage 1-2: a murky olive wood of thorn and dead timber */
  THEMES.forest = {
    sky: [[0, '#5f6553'], [0.42, '#80846a'], [0.66, '#9e9874'], [0.76, '#9a9272']],
    sun: [1500, 150, 30, '236,226,180', 0.3, 0],
    populate(sc, rng, rc) {
      const W = rc.width;
      band(sc, 'range:forest', 2400, 400, P.hills, { top: 0.36, var: 0.1, col: '#5c6244', trees: 210, ridgeOnly: true, treeCol: '#646b48', treeScale: 2.4, snags: 16, line: 2.5, lineCol: '#3e4030', scratch: 10, haze: [160, 0.28] }, 0.06, 560);
      band(sc, 'brush:forest', 2400, 300, P.hills, { top: 0.5, var: 0.07, col: '#454b30', trees: 170, ridgeOnly: true, treeCol: '#4d5534', treeScale: 2.3, thicket: 200, thicketCol: '#33321f', thicketH: [20, 70], line: 3, lineCol: '#2a291b', scratch: 0 }, 0.12, 620);
      band(sc, 'plain:forest', 2400, 260, P.plain, { col: '#6c6749', top: 0.22, burns: 1, arrows: 4, tufts: 50, grass: '#424a28', haze: 0.16 }, 0.22, 740);
      crows(sc, rng, 2);
      for (let x = 80; x < W * 0.42 + 2400; x += rng.range(90, 170)) {
        const type = pickW(rng, [['treeFar', 3], ['deadTreeFar', 1.2], ['briar', 0.6]]);
        add(sc, 'mid', type, x, 716, { s: rng.range(0.85, 1.15), flip: rng.chance(0.5) });
      }
      for (let x = 0; x < W * 0.75 + 2400; x += rng.range(190, 340)) {
        const type = pickW(rng, [['treeDark', 2.6], ['deadTree', 1.2], ['briar', 1], ['bushDark', 1], ['stakes', 0.4]]);
        add(sc, 'near', type, x, 754, { s: rng.range(0.9, 1.2), flip: rng.chance(0.5) });
      }
      for (let x = 200; x < W * 1.25 + 2400; x += rng.range(520, 900)) {
        const type = pickW(rng, [['tuft', 2.4], ['briarFore', 0.8], ['stakesFore', 0.5]]);
        add(sc, 'fore', type, x, 1092, { s: rng.range(1.2, 1.6), sway: type === 'tuft' ? 1 : 0, flip: rng.chance(0.5), key: type === 'tuft' ? 'forest' : '', paint: type === 'tuft' ? { col: '#2f3320' } : {} });
      }
      sc.ground = sprite('ground:forest', 1200, RR.H - sc.laneTop + 30, (c, w, h, r) => P.ground(c, w, h, r, { dirt: '#7d7151', grass: '#424a28', arrows: 3, scorch: 0, planks: 2, tufts: 10 }), 0, 0);
      sc.shafts = true;
      sc.hazeA = 0.14;
    },
  };
  /* Stage 1-3: the warlord's gatehouse at dusk, burning */
  THEMES.gate = {
    sky: [[0, '#3f3a44'], [0.36, '#5e505a'], [0.6, '#8a6655'], [0.72, '#9c7458']],
    sun: [1380, 380, 44, '232,150,100', 0.5],
    populate(sc, rng, rc) {
      const W = rc.width;
      for (let x = -300; x < W * 0.04 + 2400; x += rng.range(520, 760)) add(sc, 'sky', 'cloud', x, rng.range(140, 320), { s: rng.range(0.9, 1.3), alpha: 0.7, key: 'gate', paint: { col: '#5c4e52', under: '#41363b' } });
      band(sc, 'range:gate', 2400, 430, P.range, { col: '#5d5258', lineCol: '#2e2628', snags: 18, lo: 0.1, hi: 0.4, haze: 0.2 }, 0.05, 560);
      sc.castle = sprite('castle:gate', 900, 430, (c, w, h, r) => P.castle(c, w, h, r, { col: '#57535e', roof: '#2f2a36', crag: '#4e463f', flag: '#7e2a30', lineCol: '#1e1a20' }), 0.5, 1);
      sc.castleX = 1320; sc.castleY = 640;
      plumes(sc, rng, 4, { col: '#3e3836', top: '#4e4744' });
      band(sc, 'brush:gate', 2400, 220, P.hills, { top: 0.64, var: 0.05, col: '#5e5448', thicket: 260, thicketCol: '#2e2620', thicketH: [14, 56], trees: 0, snags: 14, snagCol: '#2e2620', line: 2.5, lineCol: '#2a221c', scratch: 0 }, 0.12, 600);
      band(sc, 'plain:gate', 2400, 260, P.plain, { col: '#7d6f55', top: 0.2, burns: 14, arrows: 30, tufts: 24, grass: '#504c30', haze: 0.25 }, 0.22, 740);
      volleys(sc, rng, 3); crows(sc, rng, 1);
      for (let x = 100; x < W * 0.42 + 2400; x += rng.range(260, 420)) {
        const type = pickW(rng, [['cottageBurnt', 2], ['palisadeFar', 2], ['deadTreeFar', 1.2], ['wallFar', 1.2]]);
        add(sc, 'mid', type, x, 712, { s: rng.range(0.7, 0.88), flip: rng.chance(0.4) });
      }
      for (let x = 0; x < W * 0.75 + 2400; x += rng.range(240, 420)) {
        const type = pickW(rng, [['palisade', 2.4], ['wall', 1], ['stakes', 1.2], ['cart', 0.6], ['deadTree', 1]]);
        add(sc, 'near', type, x, 750, { s: rng.range(0.9, 1.02), flip: rng.chance(0.5) });
      }
      for (let x = 300; x < W * 1.25 + 2400; x += rng.range(650, 1100)) {
        const tuft = rng.chance(0.35);
        add(sc, 'fore', tuft ? 'tuft' : 'stakesFore', x, 1092, { s: rng.range(1.2, 1.6), sway: tuft ? 1 : 0, flip: rng.chance(0.5) });
      }
      sc.ground = sprite('ground:gate', 1200, RR.H - sc.laneTop + 30, (c, w, h, r) => P.ground(c, w, h, r, { dirt: '#887859', grass: '#504c30', arrows: 9, scorch: 3, planks: 4, tufts: 5 }), 0, 0);
      burnCottages(sc, rng, 'mid', 712);
      sc.hazeA = 0.12;
    },
  };

  /* ---------------------------------------------------------------- draw */
  /** sky gradient + dim sun are static: painted once into a screen-sized cache */
  function drawSky(ctx, sc) {
    if (!sc.skyCache) {
      const th = THEMES[sc.theme];
      sc.skyCache = sprite('sky:' + sc.theme, RR.W, RR.H, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); for (const [o, col] of th.sky) g.addColorStop(o, col);
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        if (th.sun) {
          const [x, y, r, col, a] = th.sun, sg = c.createRadialGradient(x, y, r * 0.8, x, y, r * 9);
          sg.addColorStop(0, `rgba(${col},${a * 0.8})`); sg.addColorStop(0.35, `rgba(${col},${a * 0.28})`); sg.addColorStop(1, `rgba(${col},0)`);
          c.fillStyle = sg; c.fillRect(x - r * 9, y - r * 9, r * 18, r * 18);
          const disc = th.sun[5] ?? a; if (disc) { c.globalAlpha = disc; c.fillStyle = `rgb(${col})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
        }
      }, 0, 0);
    }
    ctx.drawImage(sc.skyCache.cv, 0, 0);
  }
  function drawItem(ctx, it, ox, t) {
    const s = it.s, spr = it.spr, x = it.x - ox;
    if (x + spr.w * s < -100 || x - spr.w * s > RR.W + 100) return;
    ctx.save();
    ctx.translate(x, it.y);
    if (it.sway) ctx.transform(1, 0, Math.sin(t * 0.03 + it.seed * 7) * 0.07 * it.sway, 1, 0, 0);
    ctx.scale(it.flip ? -s : s, s);
    if (it.alpha < 1) ctx.globalAlpha = it.alpha;
    ctx.drawImage(spr.cv, -spr.ax, -spr.ay);
    ctx.restore();
    if (it.fx === 'sails') sails(ctx, x, it.y - spr.h * s * 0.79, s, t * 0.012 + it.seed);
  }
  function drawLayer(ctx, sc, id, camX, t) {
    const L = sc.layers[id], ox = camX * L.f - RR.W / 2;
    for (const it of L.items) drawItem(ctx, it, ox, t);
    for (const f of sc.flames) if (f.layer === id) {
      const x = f.x - ox; if (x < -200 || x > RR.W + 200) continue;
      glow(ctx, x, f.y - f.s * 0.5, f.s * 3.2, 'rgba(255,150,60,0.9)', 0.26 + 0.08 * Math.sin(t * 0.2 + f.seed));
      flame(ctx, x, f.y, f.s, t, f.seed);
    }
    for (const sm of sc.smoke) if (sm.layer === id) {
      const x = sm.x - ox; if (x < -500 || x > RR.W + 500) continue;
      const pf = smokePuff(sm.far), n = sm.n || 16, rise = sm.rise || 430, drift = sm.drift || 110, r0 = sm.r0 || 26, r1 = sm.r1 || 96, sp = sm.speed || 0.0035, A = sm.a || 0.42;
      for (let i = 0; i < n; i++) {
        const u = (t * sp + i / n + sm.seed) % 1, k = 0.8 + 0.4 * Math.sin(i * 2.4);
        const r = (r0 + u * r1) * sm.s * k, yy = sm.y - u * rise * sm.s, xx = x + Math.sin(u * 5 + sm.seed + i) * 22 * sm.s + u * u * drift * sm.s;
        ctx.globalAlpha = (u < 0.1 ? u / 0.1 : Math.pow(1 - (u - 0.1) / 0.9, 1.5)) * A;
        ctx.drawImage(pf.cv, xx - r, yy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    }
  }
  function haze(ctx, y0, y1, a) {
    const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${HAZE},0)`); g.addColorStop(1, `rgba(${HAZE},${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, y0, RR.W, y1 - y0);
  }
  function shafts(ctx, camX, t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 640 - camX * 0.5) % 2600 + 2600) % 2600 - 300;
      ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 0.01 + i);
      const g = ctx.createLinearGradient(x, 0, x + 300, 900); g.addColorStop(0, 'rgba(230,214,160,1)'); g.addColorStop(1, 'rgba(230,214,160,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -20); ctx.lineTo(x + 160, -20); ctx.lineTo(x + 520, 1000); ctx.lineTo(x + 260, 1000); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  /** everything behind the play lane (screen space; parallax per layer) */
  function drawBack(ctx, sc, cam, alpha) {
    const camX = cam.viewX(alpha), t = sc.time + alpha;
    drawSky(ctx, sc);
    drawLayer(ctx, sc, 'sky', camX, t);
    const tiles = (spr, f, y) => {
      const ox = camX * f - RR.W / 2, x0 = -((ox % spr.w) + spr.w) % spr.w;
      for (let x = x0; x < RR.W; x += spr.w) ctx.drawImage(spr.cv, x, y - spr.h);
    };
    const B = sc.bands;
    if (B[0]) tiles(B[0].spr, B[0].f, B[0].y);
    if (sc.castle) ctx.drawImage(sc.castle.cv, (sc.castleX || 1150) - camX * 0.08 - sc.castle.ax, (sc.castleY || 650) - sc.castle.h);
    drawLayer(ctx, sc, 'far', camX, t);
    drawFlyers(ctx, sc, camX, t);
    for (let i = 1; i < B.length; i++) tiles(B[i].spr, B[i].f, B[i].y);
    drawLayer(ctx, sc, 'hills', camX, t);
    drawLayer(ctx, sc, 'mid', camX, t);
    haze(ctx, 600, 742, sc.hazeA ?? 0.18);
    drawLayer(ctx, sc, 'near', camX, t);
    const g = sc.ground, ox = camX - RR.W / 2, gx0 = -((ox % g.w) + g.w) % g.w;
    for (let x = gx0; x < RR.W; x += g.w) ctx.drawImage(g.cv, x, sc.laneTop - 22);
    if (sc.shafts) shafts(ctx, camX, t);
  }
  /** foreground overlap layer + vignette (drawn after characters) */
  function drawFront(ctx, sc, cam, alpha) {
    drawLayer(ctx, sc, 'fore', cam.viewX(alpha), sc.time + alpha);
    vignette(ctx);
  }
  /* edge vignette: four linear fades that reach zero exactly where they end (the centre is
     never touched, which keeps the fill cost low); corners darken where two fades overlap */
  let vig = null;
  function vignette(ctx) {
    const T = 170, S = 300, col = 'rgba(26,18,12,', a = 0.32;
    if (!vig) {
      const lin = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, col + a + ')'); g.addColorStop(1, col + '0)'); return g; };
      vig = [[lin(0, 0, 0, T), 0, 0, RR.W, T], [lin(0, RR.H, 0, RR.H - T), 0, RR.H - T, RR.W, T], [lin(0, 0, S, 0), 0, 0, S, RR.H], [lin(RR.W, 0, RR.W - S, 0), RR.W - S, 0, S, RR.H]];
    }
    for (const [g, x, y, w, h] of vig) { ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
  }
  function update(sc) { sc.time++; }
  return { build, add, drawBack, drawFront, update, THEMES, TYPES, P, sprite, cel, clumps, tones, flame, glow, poly, smooth, ticks, crescent };
})();

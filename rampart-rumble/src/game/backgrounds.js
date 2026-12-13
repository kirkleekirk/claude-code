/* Rampart Rumble — painted parallax backgrounds (Art Bible §1.6).
   Every element is painted ONCE into a cached sprite. Look: bold cartoon shapes with
   coloured (not black) line work that thins with distance, flat cel fills with a crisp shadow
   crescent away from the light and a lit crescent toward it (same light as the characters),
   clumped foliage, hand marks (leaf ticks, thatch, grain, stones), light grain and haze bands.
   Far layers lose lines and saturation. Live overlays: flames, smoke, sails, shafts, sway. */
'use strict';

RR.BG = (function () {
  const C = RR.Color, LT = RR.LIGHT, TAU = Math.PI * 2, BIG = 1e4;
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
  function applyGrain(ctx, w, h, a = 0.055) {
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
    t = { base: col, shadow: sh.shadow, light: sh.light, line: C.mix(sh.dark, '#2a1a24', 0.3) };
    TONES.set(col, t); return t;
  }
  /** fill the current clip minus the shape shifted toward the light by k (k>0: far-side band, k<0: lit-side band) */
  function crescent(ctx, path, k, col) {
    ctx.save(); ctx.beginPath(); ctx.rect(-BIG, -BIG, 2 * BIG, 2 * BIG);
    ctx.translate(k * LT.x, k * LT.y); path(ctx);
    ctx.fillStyle = col; ctx.fill('evenodd'); ctx.restore();
  }
  /** one cel-painted shape: line (px outside), base, shadow crescent d, light crescent e, marks */
  function cel(ctx, path, col, o = {}) {
    const t = o.t || tones(col), d = o.d ?? 7, e = o.e ?? 0;
    if (o.line) { ctx.beginPath(); path(ctx); ctx.lineWidth = o.line * 2; ctx.strokeStyle = o.lineCol || t.line; ctx.stroke(); }
    ctx.beginPath(); path(ctx); ctx.fillStyle = col; ctx.fill();
    if (!d && !e && !o.marks) return;
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    if (d) crescent(ctx, path, d, o.shadowCol || t.shadow);
    if (e) crescent(ctx, path, -e, o.lightCol || t.light);
    if (o.marks) o.marks(ctx, t);
    ctx.restore();
  }
  const circ = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
  /** clumps [[x,y,r]…]: outline the union, then paint each clump with its own separation line and crescents */
  function clumps(ctx, list, col, o = {}) {
    const t = o.t || tones(col);
    if (o.line) { ctx.beginPath(); for (const [x, y, r] of list) circ(x, y, r)(ctx); ctx.lineWidth = o.line * 2; ctx.strokeStyle = t.line; ctx.stroke(); }
    const order = list.slice().sort((a, b) => (o.topFirst ? a[1] - b[1] : b[1] - a[1]));
    for (const [x, y, r] of order) {
      const p = circ(x, y, r);
      if (o.sep) { ctx.beginPath(); p(ctx); ctx.lineWidth = o.sep * 2; ctx.strokeStyle = t.line; ctx.stroke(); }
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
  function stoneBlob(x, y, w, h, rng) {
    const pts = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pts.push([x + Math.cos(a) * w * rng.range(0.85, 1.1), y + Math.sin(a) * h * rng.range(0.85, 1.1)]); }
    return smooth(pts);
  }

  /* ----------------------------------------------------------- painters */
  const P = {};
  /* puffy cumulus: soft halo, cream puffs lit from the upper-left, lilac undersides, flat base */
  P.cloud = (ctx, w, h, rng) => {
    const pad = 14, base = h * 0.78, n = 5 + rng.int(0, 2), puffs = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, bulge = 1 - Math.abs(u - 0.5) * 1.1;
      const r = h * rng.range(0.2, 0.27) * (0.55 + bulge * 0.65);
      puffs.push([w * (0.13 + u * 0.74), base - r * rng.range(0.35, 0.8), r]);
    }
    for (let i = 0; i < 2 + rng.int(0, 1); i++) { const r = h * rng.range(0.24, 0.32); puffs.push([w * rng.range(0.32, 0.66), base - h * 0.34 - r * 0.3, r]); }
    for (const p of puffs) { p[2] = Math.min(p[2], p[0] - pad, w - pad - p[0], p[1] - pad, base + p[2] * 0.2 - p[1] + 30); }
    const xs = puffs.map(p => p[0] - p[2] * 0.6), xe = puffs.map(p => p[0] + p[2] * 0.6);
    const x0 = Math.max(pad, Math.min(...xs)), x1 = Math.min(w - pad, Math.max(...xe));
    const t = { base: '#fffaf0', shadow: '#dcd2ea', light: '#ffffff', line: '#cfc4e0' };
    for (let x = x0 + 20; x < x1 - 20; x += 34) puffs.push([x, base - 16, rng.range(20, 26)]);
    const union = c => { for (const [x, y, r] of puffs) circ(x, y, r)(c); };
    ctx.save(); ctx.shadowColor = 'rgba(255,250,240,0.9)'; ctx.shadowBlur = 12; ctx.beginPath(); union(ctx); ctx.fillStyle = t.base; ctx.fill(); ctx.restore();
    clumps(ctx, puffs, t.base, { t, dk: 0.3, ek: 0.1, topFirst: true });
  };
  /* seamless rolling hills with patchwork fields, hedgerows and clumped trees.
     o.haze bakes the atmospheric band over the bottom rows (cheaper than a live overlay). */
  P.hills = (ctx, w, h, rng, o) => {
    const waves = [[1, rng.range(0, TAU), 0.55], [2, rng.range(0, TAU), 0.3], [3, rng.range(0, TAU), 0.22], [5, rng.range(0, TAU), 0.1]];
    const ridge = x => h * (o.top + o.var * waves.reduce((s, [k, ph, a]) => s + a * Math.sin((TAU * k * x) / w + ph), 0));
    const path = c => { c.moveTo(-4, h + 4); for (let x = -4; x <= w + 4; x += 8) c.lineTo(x, ridge(x)); c.lineTo(w + 4, h + 4); c.closePath(); };
    const t = tones(o.col);
    ctx.beginPath(); path(ctx); ctx.fillStyle = o.col; ctx.fill();
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    const g = ctx.createLinearGradient(0, h * (o.top - o.var), 0, h);
    g.addColorStop(0, C.rgba(t.light, 0.35)); g.addColorStop(0.5, C.rgba(o.col, 0)); g.addColorStop(1, C.rgba(t.shadow, 0.45));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const wrap = fn => { fn(0); fn(-w); fn(w); };
    // patchwork fields (lie on the slope: each patch follows the ridge offset)
    if (o.fields) for (let i = 0; i < 22; i++) {
      const fx = rng.next() * w, fw = rng.range(90, 230), dy = rng.range(0.07, 0.5) * h, fh = rng.range(16, 40), col = rng.pick(o.fields);
      const sk = rng.range(-26, 26);
      wrap(off => {
        const x = fx + off, y0 = ridge(fx) + dy, y1 = ridge(fx + fw) + dy;
        const quad = poly([[x, y0], [x + fw, y1], [x + fw + sk, y1 + fh], [x + sk, y0 + fh]]);
        ctx.beginPath(); quad(ctx); ctx.globalAlpha = 0.7; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
        if (o.hedges) { ctx.lineWidth = 2; ctx.strokeStyle = C.rgba(t.shadow, 0.65); ctx.stroke(); }
        if (o.furrows) { ctx.save(); ctx.clip(); ctx.strokeStyle = C.rgba(C.shade(col).shadow, 0.5); ctx.lineWidth = 2; for (let k = 6; k < fh + 20; k += 7) { ctx.beginPath(); ctx.moveTo(x - 30, y0 + k); ctx.lineTo(x + fw + 30, y1 + k); ctx.stroke(); } ctx.restore(); }
      });
    }
    // hedgerows: broken rows of little two-tone bush clumps
    if (o.hedges) for (let i = 0; i < o.hedges; i++) {
      const hx = rng.next() * w, dy = rng.range(0.1, 0.55) * h, len = rng.range(50, 150), tilt = rng.range(-0.08, 0.12);
      for (let k = 0; k < len; k += rng.range(6, 11)) {
        if (rng.chance(0.25)) continue;
        const r = rng.range(3, 7) * (o.treeScale || 1), seedY = rng.range(-2, 2);
        wrap(off => {
          const x = hx + k + off, y = ridge(hx + k) + dy + k * tilt + seedY;
          ctx.fillStyle = C.shade(o.treeCol).shadow; ctx.beginPath(); ctx.arc(x + r * 0.15, y + r * 0.1, r, 0, TAU); ctx.fill();
          ctx.fillStyle = o.treeCol; ctx.beginPath(); ctx.arc(x - r * 0.18, y - r * 0.22, r * 0.78, 0, TAU); ctx.fill();
        });
      }
    }
    ctx.restore();
    if (o.line) { ctx.beginPath(); for (let x = -4; x <= w + 4; x += 8) x === -4 ? ctx.moveTo(x, ridge(x)) : ctx.lineTo(x, ridge(x)); ctx.lineWidth = o.line; ctx.strokeStyle = C.rgba(t.line, 0.8); ctx.stroke(); }
    // clumped trees: on the ridge and scattered down the slope
    const tree = (x, y, s) => {
      const tc = tones(o.treeCol), cl = [[x - 7 * s, y - 9 * s, 8 * s], [x + 6 * s, y - 10 * s, 8.5 * s], [x - 1 * s, y - 17 * s, 9 * s]];
      ctx.fillStyle = C.shade('#6e4a30').shadow; ctx.fillRect(x - 1.5 * s, y - 6 * s, 3 * s, 8 * s);
      clumps(ctx, cl, o.treeCol, { t: tc, line: o.line ? 1.6 : 0, dk: 0.3, ek: 0.12 });
    };
    for (let i = 0; i < (o.trees || 0); i++) {
      const x = rng.next() * w, onRidge = rng.chance(0.45), s = rng.range(0.7, 1.25) * (o.treeScale || 1);
      const y = onRidge ? ridge(x) + 4 : ridge(x) + rng.range(0.08, 0.5) * h;
      wrap(off => tree(x + off, y, s));
    }
    if (o.haze) {
      ctx.save(); ctx.globalCompositeOperation = 'source-atop';
      const hg = ctx.createLinearGradient(0, h - o.haze[0], 0, h);
      hg.addColorStop(0, 'rgba(255,238,210,0)'); hg.addColorStop(1, `rgba(255,238,210,${o.haze[1]})`);
      ctx.fillStyle = hg; ctx.fillRect(0, h - o.haze[0], w, o.haze[0]); ctx.restore();
    }
  };
  /* distant castle on a crag: no line work, atmospheric */
  P.castle = (ctx, w, h, rng, o) => {
    const col = o.col || '#a6b4cf', t = tones(col);
    cel(ctx, c => { c.moveTo(0, h); c.quadraticCurveTo(w * 0.18, h * 0.66, w * 0.42, h * 0.6); c.quadraticCurveTo(w * 0.7, h * 0.56, w, h); c.closePath(); }, C.adjust(col, -0.02, 0.06, -45), { d: 0, e: 6 });
    const gy = h * 0.62;
    const tower = (x, tw, th, cone) => {
      cel(ctx, c => c.rect(x, gy - th, tw, th), col, { d: tw * 0.35, e: 0 });
      ctx.fillStyle = t.shadow; for (let i = 0; i < 2; i++) ctx.fillRect(x + tw * 0.42, gy - th * (0.45 + i * 0.25), 4, 9);
      if (cone) {
        cel(ctx, poly([[x - 7, gy - th], [x + tw / 2, gy - th - tw * 1.25], [x + tw + 7, gy - th]]), o.roof || '#8d7fae', { d: 8, e: 0 });
        ctx.strokeStyle = t.shadow; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + tw / 2, gy - th - tw * 1.25); ctx.lineTo(x + tw / 2, gy - th - tw * 1.25 - 20); ctx.stroke();
        ctx.fillStyle = o.flag || '#d87a8a'; ctx.beginPath(); ctx.moveTo(x + tw / 2 + 1, gy - th - tw * 1.25 - 20); ctx.lineTo(x + tw / 2 + 17, gy - th - tw * 1.25 - 15); ctx.lineTo(x + tw / 2 + 1, gy - th - tw * 1.25 - 10); ctx.fill();
      } else { ctx.fillStyle = col; for (let i = 0; i < tw; i += 12) ctx.fillRect(x + i, gy - th - 8, 7, 9); }
    };
    const cx = w / 2;
    tower(cx - 130, 250, 74, false);
    tower(cx - 160, 46, 136, true); tower(cx + 112, 46, 124, true); tower(cx - 34, 60, 178, true); tower(cx + 44, 38, 116, true);
  };
  /* cottage: stone footing, plaster + timber frame, windows, door, thatch, chimney; burnt variant */
  P.cottage = (ctx, w, h, rng, o) => {
    const wall = o.wall || '#f2e3c2', timber = '#7a4a2c', thatch = o.burnt ? '#b98a46' : (o.thatch || '#e0ad4f'), LN = 4;
    const bx = w * 0.15, bw = w * 0.7, by = h * 0.46, bh = h * 0.5, gy = by + bh;
    for (let x = bx - 6; x < bx + bw + 4; x += 26) cel(ctx, stoneBlob(x + 12, gy - 6, 14, 9, rng), '#b3aaa0', { line: 2.5, d: 4, e: 2 });
    // wall with eave shadow + right-side shade
    cel(ctx, c => c.rect(bx, by, bw, bh - 10), wall, { line: LN, d: 0, e: 0 });
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh - 10); ctx.clip();
    ctx.fillStyle = tones(wall).shadow; ctx.fillRect(bx + bw * 0.74, by, bw, bh);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + 34); for (let x = bx + bw; x >= bx; x -= 18) ctx.lineTo(x, by + 30 + Math.sin(x * 0.4) * 3); ctx.closePath(); ctx.fill();
    // timber frame
    ctx.strokeStyle = timber; ctx.lineWidth = 8; ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.5, by); ctx.lineTo(bx + bw * 0.5, gy);
    ctx.moveTo(bx, by + bh * 0.47); ctx.lineTo(bx + bw, by + bh * 0.47);
    ctx.moveTo(bx + 8, by + bh * 0.47); ctx.lineTo(bx + bw * 0.24, by + 8);
    ctx.moveTo(bx + bw - 8, by + bh * 0.47); ctx.lineTo(bx + bw * 0.76, by + 8);
    ctx.stroke();
    ctx.strokeStyle = C.shade(timber).dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx + bw * 0.5 + 4, by + 30); ctx.lineTo(bx + bw * 0.5 + 4, gy); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = tones(wall).line; ctx.lineWidth = LN; ctx.strokeRect(bx, by, bw, bh - 10);
    // windows
    const win = (x, y, s) => {
      cel(ctx, c => c.rect(x, y, s, s), o.burnt ? '#5a3a32' : '#3f4c6b', { line: 3, d: 0, e: 0, lineCol: '#4a2e1e' });
      ctx.fillStyle = o.burnt ? 'rgba(255,150,60,0.55)' : 'rgba(255,230,170,0.35)'; ctx.fillRect(x + 3, y + 3, s * 0.42, s * 0.42);
      ctx.strokeStyle = '#6e4a30'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s / 2, y + s); ctx.moveTo(x, y + s / 2); ctx.lineTo(x + s, y + s / 2); ctx.stroke();
      cel(ctx, c => c.rect(x - 5, y + s, s + 10, 7), '#9a6a42', { line: 2.5, d: 3 });
      if (!o.burnt) for (let i = 0; i < 4; i++) cel(ctx, circ(x + 4 + i * (s - 8) / 3, y + s - 2, 4.5), i % 2 ? '#e2413a' : '#f5c531', { line: 1.8, d: 2 });
    };
    win(bx + bw * 0.12, by + bh * 0.55, bw * 0.2); win(bx + bw * 0.14, by + bh * 0.1, bw * 0.17); win(bx + bw * 0.66, by + bh * 0.1, bw * 0.17);
    // door
    const dx = bx + bw * 0.6, dw = bw * 0.2, dt = by + bh * 0.56;
    const door = c => { c.moveTo(dx, gy - 8); c.lineTo(dx, dt + dw * 0.4); c.quadraticCurveTo(dx + dw / 2, dt - dw * 0.15, dx + dw, dt + dw * 0.4); c.lineTo(dx + dw, gy - 8); c.closePath(); };
    cel(ctx, door, '#8a5a34', { line: 3.5, d: 6, e: 3, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2.5; c.beginPath(); c.moveTo(dx + dw * 0.35, dt); c.lineTo(dx + dw * 0.35, gy); c.moveTo(dx + dw * 0.68, dt); c.lineTo(dx + dw * 0.68, gy); c.stroke(); } });
    ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(dx + dw * 0.8, dt + dw * 0.75, 3, 0, TAU); ctx.fill();
    // chimney
    cel(ctx, c => c.rect(w * 0.64, h * 0.08, w * 0.09, h * 0.26), '#a59a91', { line: LN, d: 8, e: 3, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; for (let y = h * 0.12; y < h * 0.34; y += 12) { c.beginPath(); c.moveTo(w * 0.64, y); c.lineTo(w * 0.73, y); c.stroke(); } } });
    // thatch
    const roof = c => { c.moveTo(w * 0.03, by + 14); c.quadraticCurveTo(w * 0.12, h * 0.2, w * 0.5, h * 0.13); c.quadraticCurveTo(w * 0.88, h * 0.2, w * 0.97, by + 14); c.quadraticCurveTo(w * 0.98, by + 30, w * 0.88, by + 26); c.quadraticCurveTo(w * 0.5, by + 40, w * 0.12, by + 26); c.quadraticCurveTo(w * 0.02, by + 30, w * 0.03, by + 14); c.closePath(); };
    cel(ctx, roof, thatch, {
      line: LN + 0.5, d: 16, e: 7,
      marks: (c, t) => {
        c.strokeStyle = t.shadow; c.lineWidth = 2.5;
        for (let i = 0; i < 70; i++) { const x = rng.range(w * 0.06, w * 0.94), y = rng.range(h * 0.16, by + 24), l = rng.range(10, 18); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x - w / 2) * 0.05, y + l); c.stroke(); }
        c.strokeStyle = t.line; c.lineWidth = 3; c.globalAlpha = 0.6;
        for (let i = 1; i <= 2; i++) { const y = h * 0.13 + i * (by - h * 0.13) / 3; c.beginPath(); c.moveTo(w * 0.08, y + 26); c.quadraticCurveTo(w * 0.5, y - 10, w * 0.92, y + 26); c.stroke(); }
        c.globalAlpha = 1;
        if (o.burnt) {
          const hole = smooth([[w * 0.28, h * 0.2], [w * 0.4, h * 0.16], [w * 0.5, h * 0.24], [w * 0.47, h * 0.36], [w * 0.36, h * 0.4], [w * 0.26, h * 0.32]]);
          c.beginPath(); hole(c); c.lineWidth = 7; c.strokeStyle = '#6b3a22'; c.stroke(); c.fillStyle = '#2e2024'; c.fill();
          c.fillStyle = 'rgba(46,32,36,0.55)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(rng.range(w * 0.2, w * 0.8), rng.range(h * 0.18, by), rng.range(8, 16), 0, TAU); c.fill(); }
        }
      },
    });
    if (o.burnt) { ctx.fillStyle = 'rgba(46,32,36,0.5)'; for (const xx of [bx + bw * 0.22, bx + bw * 0.74]) { ctx.beginPath(); ctx.moveTo(xx - 18, by + bh * 0.08); ctx.quadraticCurveTo(xx, by - 10, xx + 18, by + bh * 0.08); ctx.closePath(); ctx.fill(); } }
  };
  /* round-crowned tree: rooty trunk + clumped canopy with leaf ticks */
  P.tree = (ctx, w, h, rng, o) => {
    const leaf = o.col || '#5a9a3e', trunk = o.trunk || '#7a5236', LN = o.line ?? 4.5;
    const tx = w * 0.5, ty = h - 4, tw = w * 0.1;
    const trunkPath = c => {
      c.moveTo(tx - tw * 1.6, ty); c.quadraticCurveTo(tx - tw * 0.7, ty - 8, tx - tw * 0.55, ty - h * 0.2);
      c.lineTo(tx - tw * 0.45, h * 0.45); c.lineTo(tx + tw * 0.45, h * 0.45); c.lineTo(tx + tw * 0.6, ty - h * 0.2);
      c.quadraticCurveTo(tx + tw * 0.7, ty - 8, tx + tw * 1.7, ty); c.closePath();
    };
    cel(ctx, trunkPath, trunk, { line: LN, d: tw * 0.55, e: tw * 0.2, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const y = rng.range(h * 0.55, h * 0.9); c.beginPath(); c.moveTo(tx - tw * 0.3, y); c.quadraticCurveTo(tx, y - 6, tx + tw * 0.25, y + 2); c.stroke(); } } });
    // canopy clumps arranged on an ellipse + a crown
    const cx = w * 0.5, cy = h * 0.33, RX = w * 0.34, RY = h * 0.22, list = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rng.range(-0.2, 0.2);
      const r = w * rng.range(0.12, 0.16);
      list.push([cx + Math.cos(a) * (RX - r * 0.6), cy + Math.sin(a) * (RY - r * 0.5) * (Math.sin(a) > 0 ? 0.9 : 1), r]);
    }
    list.push([cx - w * 0.06, cy - h * 0.02, w * 0.19], [cx + w * 0.08, cy + h * 0.03, w * 0.18]);
    for (const p of list) { p[2] = Math.min(p[2], p[0] - LN - 3, w - LN - 3 - p[0], p[1] - LN - 3); }
    clumps(ctx, list, leaf, { line: LN, sep: LN * 0.55, dk: 0.3, ek: 0.16 });
    ctx.save(); ctx.beginPath(); for (const [x, y, r] of list) circ(x, y, r)(ctx); ctx.clip();
    const t = tones(leaf);
    ticks(ctx, rng, 16, cx - RX * 0.8, cy - RY * 0.5, cx + RX * 0.8, cy + RY * 0.9, t.shadow, 11, 3, 0.85);
    ticks(ctx, rng, 7, cx - RX * 0.8, cy - RY * 0.9, cx + RX * 0.2, cy, t.light, 9, 2.5, 0.9);
    ctx.restore();
  };
  /* bushy hedge: clumps + tiny flowers */
  P.bush = (ctx, w, h, rng, o) => {
    const col = o.col || '#5f9e42', LN = 4, list = [];
    const n = 5 + rng.int(0, 1);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const r = h * rng.range(0.24, 0.32) * (1 - Math.abs(u - 0.5) * 0.5); list.push([w * (0.14 + u * 0.72), h - r * rng.range(0.7, 1.1) - 6, r]); }
    list.push([w * 0.4, h * 0.42, h * 0.3], [w * 0.62, h * 0.45, h * 0.28]);
    for (const p of list) p[2] = Math.min(p[2], p[0] - LN - 2, w - LN - 2 - p[0], p[1] - LN - 2);
    clumps(ctx, list, col, { line: LN, sep: 2.2, dk: 0.32, ek: 0.15 });
    ctx.save(); ctx.beginPath(); for (const [x, y, r] of list) circ(x, y, r)(ctx); ctx.clip();
    ticks(ctx, rng, 8, w * 0.15, h * 0.3, w * 0.85, h * 0.9, tones(col).shadow, 9, 2.5);
    ctx.restore();
    if (o.flowers) for (let i = 0; i < 6; i++) {
      const x = w * rng.range(0.2, 0.8), y = h * rng.range(0.3, 0.7), fc = rng.pick(o.flowers);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 3.4, 0, TAU); ctx.fillStyle = fc; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = tones(fc).line; ctx.stroke(); }
      ctx.fillStyle = '#f5c531'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
    }
  };
  P.fence = (ctx, w, h, rng) => {
    const wood = '#c49461', LN = 3.5;
    for (const y of [0.3, 0.6]) cel(ctx, poly([[2, h * y], [w - 2, h * y - 7], [w - 2, h * y + 8], [2, h * y + 14]]), C.adjust(wood, 0.03), { line: LN, d: 5, e: 2, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; c.beginPath(); c.moveTo(20, h * y + 6); c.lineTo(w * 0.45, h * y + 3); c.stroke(); } });
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * (w - 28) / 2, top = h * 0.08 + rng.range(-5, 5);
      cel(ctx, poly([[x - 8, h - 3], [x - 8, top + 8], [x, top], [x + 8, top + 8], [x + 8, h - 3]]), wood, { line: LN, d: 6, e: 2.5, marks: c => { c.fillStyle = '#5a4a44'; c.beginPath(); c.arc(x, h * 0.33, 2.2, 0, TAU); c.arc(x, h * 0.63, 2.2, 0, TAU); c.fill(); } });
    }
  };
  P.hay = (ctx, w, h, rng) => {
    const shape = c => { c.moveTo(w * 0.06, h - 3); c.quadraticCurveTo(w * 0.0, h * 0.35, w * 0.3, h * 0.14); c.quadraticCurveTo(w * 0.5, h * 0.02, w * 0.7, h * 0.14); c.quadraticCurveTo(w * 1.0, h * 0.35, w * 0.94, h - 3); c.closePath(); };
    cel(ctx, shape, '#e8bf58', { line: 4, d: 16, e: 7, marks: (c, t) => {
      c.strokeStyle = t.shadow; c.lineWidth = 2.5;
      for (let i = 0; i < 55; i++) { const x = rng.range(w * 0.1, w * 0.9), y = rng.range(h * 0.15, h * 0.95), a = rng.range(1.2, 1.9); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); }
      c.strokeStyle = '#a8742e'; c.lineWidth = 5; c.beginPath(); c.moveTo(w * 0.04, h * 0.55); c.quadraticCurveTo(w * 0.5, h * 0.66, w * 0.96, h * 0.55); c.stroke();
    } });
  };
  P.windmill = (ctx, w, h) => {
    const body = c => { c.moveTo(w * 0.28, h - 3); c.lineTo(w * 0.37, h * 0.3); c.lineTo(w * 0.63, h * 0.3); c.lineTo(w * 0.72, h - 3); c.closePath(); };
    cel(ctx, body, '#ece0c6', { line: 4, d: 20, e: 6, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2; for (let y = h * 0.4; y < h; y += 26) { c.beginPath(); c.moveTo(w * 0.3, y); c.lineTo(w * 0.7, y); c.stroke(); } } });
    cel(ctx, c => { c.moveTo(w * 0.46, h - 3); c.lineTo(w * 0.46, h * 0.86); c.quadraticCurveTo(w * 0.5, h * 0.82, w * 0.54, h * 0.86); c.lineTo(w * 0.54, h - 3); c.closePath(); }, '#8a5a34', { line: 3, d: 4 });
    cel(ctx, c => c.rect(w * 0.47, h * 0.5, w * 0.06, h * 0.07), '#3f4c6b', { line: 3, d: 0 });
    cel(ctx, c => { c.moveTo(w * 0.33, h * 0.32); c.quadraticCurveTo(w * 0.36, h * 0.17, w * 0.5, h * 0.14); c.quadraticCurveTo(w * 0.64, h * 0.17, w * 0.67, h * 0.32); c.closePath(); }, '#b4643f', { line: 4, d: 10, e: 4 });
  };
  P.well = (ctx, w, h) => {
    const stone = '#b1a79c';
    cel(ctx, c => { c.moveTo(w * 0.12, h * 0.6); c.lineTo(w * 0.12, h - 6); c.quadraticCurveTo(w * 0.5, h + 2, w * 0.88, h - 6); c.lineTo(w * 0.88, h * 0.6); c.closePath(); }, stone, { line: 3.5, d: 12, e: 4, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2.2; for (let y = h * 0.68; y < h; y += 14) for (let x = w * 0.12 + ((y / 14) % 2) * 10; x < w * 0.88; x += 22) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 12); c.stroke(); } for (let y = h * 0.68; y < h; y += 14) { c.beginPath(); c.moveTo(w * 0.12, y); c.lineTo(w * 0.88, y); c.stroke(); } } });
    cel(ctx, c => c.ellipse(w * 0.5, h * 0.6, w * 0.38, h * 0.06, 0, 0, TAU), C.adjust(stone, 0.05), { line: 3.5, d: 0 });
    ctx.fillStyle = '#2e2632'; ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.605, w * 0.3, h * 0.035, 0, 0, TAU); ctx.fill();
    for (const x of [0.2, 0.8]) cel(ctx, c => c.rect(w * x - 5, h * 0.2, 10, h * 0.42), '#7a5236', { line: 3, d: 4 });
    ctx.strokeStyle = '#5a3c28'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w * 0.2, h * 0.3); ctx.lineTo(w * 0.8, h * 0.3); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.3); ctx.lineTo(w * 0.5, h * 0.44); ctx.stroke();
    cel(ctx, c => c.rect(w * 0.43, h * 0.44, w * 0.14, h * 0.09), '#9a6a42', { line: 2.5, d: 4 });
    cel(ctx, poly([[w * 0.06, h * 0.24], [w * 0.5, h * 0.03], [w * 0.94, h * 0.24]]), '#b4643f', { line: 4, d: 8, e: 3 });
  };
  /* foreground: big dark grass blades (they sit in shadow, closest to camera) */
  P.tuft = (ctx, w, h, rng, o) => {
    const col = o.col || '#3d6a2e', t = tones(col);
    const blades = [];
    for (let i = 0; i < 11; i++) blades.push([w * 0.5 + rng.range(-w * 0.32, w * 0.32), h * rng.range(0.45, 0.95), rng.range(-w * 0.28, w * 0.28), rng.range(9, 15)]);
    const blade = ([x, hh, lean, bw]) => c => { c.moveTo(x - bw, h); c.quadraticCurveTo(x - bw * 0.4 + lean * 0.25, h - hh * 0.55, x + lean, h - hh); c.quadraticCurveTo(x + bw * 0.4 + lean * 0.25, h - hh * 0.55, x + bw, h); c.closePath(); };
    ctx.beginPath(); for (const b of blades) blade(b)(ctx); ctx.lineWidth = 7; ctx.strokeStyle = t.line; ctx.stroke();
    for (const b of blades) cel(ctx, blade(b), rng.chance(0.3) ? C.adjust(col, 0.06) : col, { d: 5, e: 2.5 });
    if (o.flowers) for (let i = 0; i < 2; i++) { const b = rng.pick(blades); cel(ctx, circ(b[0] + b[2], h - b[1] + 4, 7), rng.pick(o.flowers), { line: 2.5, d: 2.5 }); }
  };
  P.post = (ctx, w, h) => {
    cel(ctx, poly([[w * 0.3, h], [w * 0.3, h * 0.06], [w * 0.5, 2], [w * 0.7, h * 0.06], [w * 0.7, h]]), '#6a4630', { line: 4, d: 9, e: 3, marks: (c, t) => { c.strokeStyle = t.shadow; c.lineWidth = 2.5; for (let y = h * 0.2; y < h; y += 46) { c.beginPath(); c.moveTo(w * 0.4, y); c.lineTo(w * 0.45, y + 24); c.stroke(); } } });
  };
  /* the walkable lane: grass fringe with an inked edge, dirt, wheel ruts, stones, tufts */
  P.ground = (ctx, w, h, rng, o) => {
    const dirt = o.dirt || '#caa06b', t = tones(dirt), fr = o.fringe || '#8fb54a', ft = tones(fr);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, C.adjust(dirt, 0.04, -0.06)); g.addColorStop(0.5, dirt); g.addColorStop(1, C.adjust(dirt, -0.07, 0.04));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const wrap = fn => { fn(0); fn(-w); fn(w); };
    for (let i = 0; i < 140; i++) {
      const x = rng.next() * w, y = 30 + rng.next() * (h - 30), l = rng.range(20, 70), dk = rng.chance(0.55), lw = rng.range(3, 8), a = rng.range(0.06, 0.13);
      wrap(off => { ctx.globalAlpha = a; ctx.strokeStyle = dk ? t.shadow : t.light; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x + off, y); ctx.lineTo(x + off + l, y + 1); ctx.stroke(); });
    }
    ctx.globalAlpha = 1;
    // wheel ruts: broken trough segments with a lit lower lip, fading in and out
    for (let i = 0; i < 7; i++) {
      const yy = h * rng.range(0.28, 0.82), x0 = rng.next() * w, len = rng.range(240, 560), amp = rng.range(2, 5), ph = rng.range(0, TAU);
      wrap(off => {
        const xa = x0 + off, xb = xa + len;
        const seg = (dy, col, lw) => {
          const g = ctx.createLinearGradient(xa, 0, xb, 0);
          g.addColorStop(0, C.rgba(col, 0)); g.addColorStop(0.2, C.rgba(col, lw > 4 ? 0.5 : 0.45)); g.addColorStop(0.8, C.rgba(col, lw > 4 ? 0.5 : 0.45)); g.addColorStop(1, C.rgba(col, 0));
          ctx.beginPath(); for (let x = xa; x <= xb; x += 16) { const y = yy + dy + Math.sin((x - off) * 0.012 + ph) * amp; x === xa ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
          ctx.strokeStyle = g; ctx.lineWidth = lw; ctx.stroke();
        };
        seg(0, t.shadow, 10); seg(6, t.light, 3);
      });
    }
    for (let i = 0; i < 34; i++) {
      const x = rng.next() * w, y = h * 0.16 + rng.next() * h * 0.8, r = rng.range(3, 7), col = rng.chance(0.5) ? '#d8c3a0' : '#b9a58a', seed = rng.int(0, 1e6);
      wrap(off => cel(ctx, stoneBlob(x + off, y, r * 1.3, r, RR.Rng(seed)), col, { line: 2, d: r * 0.45, e: r * 0.3, lineCol: t.line }));
    }
    for (let i = 0; i < 22; i++) {
      const x = rng.next() * w, y = h * 0.14 + Math.pow(rng.next(), 1.6) * h * 0.8, n = 3 + rng.int(0, 2), s = rng.range(0.8, 1.3);
      const bl = []; for (let k = 0; k < n; k++) bl.push([k * 5 - n * 2.5, rng.range(10, 20) * s, rng.range(-6, 6)]);
      wrap(off => {
        const xx = x + off;
        ctx.beginPath();
        for (const [dx, hh, ln] of bl) { ctx.moveTo(xx + dx - 3, y); ctx.quadraticCurveTo(xx + dx + ln * 0.3, y - hh * 0.6, xx + dx + ln, y - hh); ctx.quadraticCurveTo(xx + dx + ln * 0.3 + 1, y - hh * 0.5, xx + dx + 3, y); }
        ctx.lineWidth = 4; ctx.strokeStyle = ft.line; ctx.stroke(); ctx.fillStyle = fr; ctx.fill();
      });
    }
    const edge = x => 26 + Math.sin((x / w) * TAU * 9) * 4 + Math.sin((x / w) * TAU * 23 + 1) * 2.5;
    const fringe = c => {
      c.moveTo(-10, 0); c.lineTo(w + 10, 0); c.lineTo(w + 10, edge(w + 10));
      const n = 132, st = w / n;
      for (let i = n + 1; i >= -1; i--) { const x = i * st, k = ((i % n) + n) % n, tip = (k * 7) % 5 > 2 ? 14 : 7; c.lineTo(x, edge(x)); c.lineTo(x - st / 2, edge(x) + tip * (0.6 + 0.4 * Math.sin(k * 1.7))); }
      c.closePath();
    };
    ctx.fillStyle = C.rgba(t.shadow, 0.35); ctx.beginPath(); ctx.moveTo(-10, 0); for (let x = -10; x <= w + 10; x += 9) ctx.lineTo(x, edge(x) + 18); ctx.lineTo(w + 10, 0); ctx.fill();
    ctx.beginPath(); fringe(ctx); ctx.lineWidth = 7; ctx.strokeStyle = ft.line; ctx.stroke();
    ctx.fillStyle = fr; ctx.fill();
    ctx.save(); ctx.beginPath(); fringe(ctx); ctx.clip();
    ctx.fillStyle = ft.light; ctx.fillRect(-10, 0, w + 20, 7);
    ctx.fillStyle = C.rgba(ft.shadow, 0.8); for (let x = 0; x < w; x += 9) { ctx.beginPath(); ctx.moveTo(x, edge(x) + 6); ctx.lineTo(x + 3, 12); ctx.lineTo(x + 6, edge(x) + 6); ctx.fill(); }
    ctx.restore();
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
  const smokePuff = () => sprite('smokepuff', 128, 128, (c, w) => {
    c.save(); c.shadowColor = '#6f5f6c'; c.shadowBlur = 10;
    c.beginPath(); c.arc(w / 2, w / 2, w * 0.36, 0, TAU); c.fillStyle = '#6f5f6c'; c.fill(); c.restore();
    c.save(); c.beginPath(); c.arc(w / 2, w / 2, w * 0.36, 0, TAU); c.clip();
    c.beginPath(); c.arc(w / 2 - 10, w / 2 - 12, w * 0.3, 0, TAU); c.fillStyle = '#8d7d88'; c.fill(); c.restore();
  }, 0.5, 0.5);
  function sails(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.lineWidth = 3; ctx.strokeStyle = '#4a2e1e';
      ctx.fillStyle = '#7a5236'; ctx.beginPath(); ctx.rect(-3.5 * s, 0, 7 * s, 124 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f1e4c6'; ctx.beginPath(); ctx.rect(5 * s, 26 * s, 28 * s, 94 * s); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(122,82,54,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); for (let k = 1; k < 4; k++) { ctx.moveTo(5 * s, (26 + k * 23.5) * s); ctx.lineTo(33 * s, (26 + k * 23.5) * s); } ctx.moveTo(19 * s, 26 * s); ctx.lineTo(19 * s, 120 * s); ctx.stroke();
    }
    ctx.fillStyle = '#5a3c28'; ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2e1e16'; ctx.stroke();
    ctx.restore();
  }

  /* -------------------------------------------------------------- scenery */
  const LAYERS = [
    { id: 'sky', f: 0 }, { id: 'far', f: 0.08 }, { id: 'hills', f: 0.18 }, { id: 'mid', f: 0.42 },
    { id: 'near', f: 0.75 }, { id: 'lane', f: 1 }, { id: 'fore', f: 1.25 },
  ];
  /** recipe → scenery. recipe: { theme, width, seed, laneTop, place:[{layer,type,x,y,o}] } */
  function build(recipe) {
    const rng = RR.Rng(recipe.seed || 11);
    const sc = { recipe, layers: {}, smoke: [], flames: [], time: 0, width: recipe.width, laneTop: recipe.laneTop || RR.LANE.top, theme: recipe.theme };
    for (const L of LAYERS) sc.layers[L.id] = { f: L.f, items: [] };
    THEMES[recipe.theme].populate(sc, rng, recipe);
    for (const pl of recipe.place || []) add(sc, pl.layer, pl.type, pl.x, pl.y, pl.o || {});
    for (const id in sc.layers) sc.layers[id].items.sort((a, b) => a.x - b.x);
    return sc;
  }
  const TYPES = {
    cloud: { w: 440, h: 210, p: P.cloud, var: 4 },
    cottage: { w: 300, h: 290, p: P.cottage, var: 3 },
    cottageBurnt: { w: 300, h: 290, p: (c, w, h, r, o) => P.cottage(c, w, h, r, Object.assign({ burnt: true }, o)), var: 2 },
    tree: { w: 300, h: 380, p: P.tree, var: 4 },
    treeDark: { w: 330, h: 430, p: (c, w, h, r, o) => P.tree(c, w, h, r, Object.assign({ col: '#3f7f3a', trunk: '#5e4030' }, o)), var: 3 },
    treeFar: { w: 220, h: 260, p: (c, w, h, r, o) => P.tree(c, w, h, r, Object.assign({ col: '#7aa86a', trunk: '#8a6a50', line: 3.5 }, o)), var: 3 },
    bush: { w: 210, h: 130, p: (c, w, h, r, o) => P.bush(c, w, h, r, Object.assign({ flowers: ['#ffffff', '#ec6fa8', '#f5c531'] }, o)), var: 3 },
    fence: { w: 220, h: 96, p: P.fence, var: 2 },
    hay: { w: 170, h: 130, p: P.hay, var: 2 },
    windmill: { w: 230, h: 390, p: P.windmill, var: 1 },
    well: { w: 150, h: 180, p: P.well, var: 1 },
    tuft: { w: 170, h: 130, p: (c, w, h, r, o) => P.tuft(c, w, h, r, Object.assign({ flowers: ['#f5c531', '#ffffff'] }, o)), var: 3 },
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

  /* ------------------------------------------------------------- themes */
  const THEMES = {};
  THEMES.hamlet = {
    sky: [[0, '#6fb2e6'], [0.4, '#a5d4ef'], [0.62, '#f6e6c0'], [0.7, '#ffdca0']],
    sun: [360, 190],
    populate(sc, rng, rc) {
      const W = rc.width;
      for (let x = -300; x < W * 0.04 + 2400; x += rng.range(420, 640)) add(sc, 'sky', 'cloud', x, rng.range(190, 330), { s: rng.range(0.65, 1.15), flip: rng.chance(0.5) });
      sc.farHills = sprite('hills:far:hamlet', 2400, 430, (c, w, h, r) => P.hills(c, w, h, r, { top: 0.34, var: 0.13, col: '#a9c7b4', fields: ['#bcd19a', '#cfd59a', '#a6c49a', '#d9cf98'], hedges: 14, trees: 46, treeCol: '#86ab8e', treeScale: 0.75, haze: [140, 0.34] }), 0, 1);
      sc.nearHills = sprite('hills:near:hamlet', 2400, 390, (c, w, h, r) => P.hills(c, w, h, r, { top: 0.3, var: 0.15, col: '#98bd76', fields: ['#a9cc6a', '#c7d36c', '#8eb85c', '#dcc56a'], furrows: true, hedges: 18, trees: 34, treeCol: '#5f9c4a', line: 2.5 }), 0, 1);
      sc.castle = sprite('castle:hamlet', 900, 430, (c, w, h, r) => P.castle(c, w, h, r, { col: '#aab8d2', roof: '#8e83b2' }), 0.5, 1);
      sc.castleX = 1500;
      for (let x = 160; x < W * 0.42 + 2400; x += rng.range(250, 400)) {
        const r = rng.next();
        add(sc, 'mid', r < 0.34 ? 'treeFar' : r < 0.56 ? 'cottage' : r < 0.7 ? 'cottageBurnt' : r < 0.78 ? 'windmill' : 'treeFar', x, 712, { s: rng.range(0.7, 0.86), flip: rng.chance(0.4) });
      }
      for (let x = 0; x < W * 0.75 + 2400; x += rng.range(230, 420)) {
        const r = rng.next();
        add(sc, 'near', r < 0.28 ? 'fence' : r < 0.5 ? 'bush' : r < 0.6 ? 'hay' : r < 0.82 ? 'tree' : r < 0.88 ? 'well' : 'bush', x, 750, { s: rng.range(0.85, 1.02), flip: rng.chance(0.5) });
      }
      for (let x = 260; x < W * 1.25 + 2400; x += rng.range(650, 1200)) add(sc, 'fore', rng.chance(0.78) ? 'tuft' : 'post', x, 1092, { s: rng.range(1.05, 1.5), sway: 1, flip: rng.chance(0.5) });
      sc.ground = sprite('ground:hamlet', 1200, RR.H - sc.laneTop + 30, (c, w, h, r) => P.ground(c, w, h, r, { dirt: '#cba26c', fringe: '#8fb54a' }), 0, 0);
      for (const it of sc.layers.mid.items) if (it.type === 'cottageBurnt') {
        const f = it.flip ? -1 : 1;
        sc.flames.push({ layer: 'mid', x: it.x - f * 30 * it.s, y: 712 - 214 * it.s, s: 44 * it.s, seed: rng.next() * 10 });
        sc.flames.push({ layer: 'mid', x: it.x - f * 2 * it.s, y: 712 - 226 * it.s, s: 32 * it.s, seed: rng.next() * 10 });
        sc.smoke.push({ layer: 'mid', x: it.x - f * 20 * it.s, y: 712 - 250 * it.s, s: it.s, seed: rng.next() * 100 });
      }
      for (const it of sc.layers.mid.items) if (it.type === 'windmill') it.fx = 'sails';
    },
  };
  THEMES.forest = {
    sky: [[0, '#86c9bc'], [0.45, '#b5dfc6'], [0.66, '#f0e6b2'], [0.75, '#e6d59c']],
    sun: [1500, 140],
    populate(sc, rng, rc) {
      const W = rc.width;
      for (let x = -300; x < W * 0.04 + 2400; x += rng.range(560, 860)) add(sc, 'sky', 'cloud', x, rng.range(130, 250), { s: rng.range(0.55, 0.9) });
      sc.farHills = sprite('hills:far:forest', 2400, 470, (c, w, h, r) => P.hills(c, w, h, r, { top: 0.24, var: 0.1, col: '#93bba9', trees: 170, treeCol: '#76a08a', treeScale: 1.5, haze: [140, 0.34] }), 0, 1);
      sc.nearHills = sprite('hills:near:forest', 2400, 430, (c, w, h, r) => P.hills(c, w, h, r, { top: 0.2, var: 0.08, col: '#74a066', trees: 150, treeCol: '#558f4c', treeScale: 1.8, line: 2.5 }), 0, 1);
      for (let x = 80; x < W * 0.42 + 2400; x += rng.range(130, 220)) add(sc, 'mid', rng.chance(0.6) ? 'treeDark' : 'treeFar', x, 716, { s: rng.range(0.82, 1.15), flip: rng.chance(0.5) });
      for (let x = 0; x < W * 0.75 + 2400; x += rng.range(190, 360)) add(sc, 'near', rng.chance(0.5) ? 'treeDark' : 'bush', x, 754, { s: rng.range(0.9, 1.25), flip: rng.chance(0.5) });
      for (let x = 200; x < W * 1.25 + 2400; x += rng.range(500, 900)) add(sc, 'fore', rng.chance(0.65) ? 'tuft' : 'post', x, 1092, { s: rng.range(1.2, 1.7), sway: 1 });
      sc.ground = sprite('ground:forest', 1200, RR.H - sc.laneTop + 30, (c, w, h, r) => P.ground(c, w, h, r, { dirt: '#a98b5c', fringe: '#6f9a42' }), 0, 0);
      sc.shafts = true;
    },
  };
  THEMES.gate = {
    sky: [[0, '#5c6aa6'], [0.38, '#a88db6'], [0.62, '#f3b78c'], [0.72, '#ff9e6c']],
    sun: [1380, 330],
    populate(sc, rng, rc) {
      const W = rc.width;
      for (let x = -300; x < W * 0.04 + 2400; x += rng.range(480, 720)) add(sc, 'sky', 'cloud', x, rng.range(150, 300), { s: rng.range(0.7, 1.1) });
      sc.farHills = sprite('hills:far:gate', 2400, 430, (c, w, h, r) => P.hills(c, w, h, r, { top: 0.32, var: 0.14, col: '#9c90aa', trees: 30, treeCol: '#807a98', haze: [140, 0.3] }), 0, 1);
      sc.nearHills = sprite('hills:near:gate', 2400, 390, (c, w, h, r) => P.hills(c, w, h, r, { top: 0.3, var: 0.1, col: '#84896c', trees: 30, treeCol: '#62704f', line: 2.5 }), 0, 1);
      sc.castle = sprite('castle:gate', 900, 430, (c, w, h, r) => P.castle(c, w, h, r, { col: '#7f7192', roof: '#5f4f78', flag: '#c74a5a' }), 0.5, 1);
      sc.castleX = 1100;
      for (let x = 100; x < W * 0.42 + 2400; x += rng.range(300, 480)) add(sc, 'mid', rng.chance(0.5) ? 'treeFar' : 'cottageBurnt', x, 712, { s: rng.range(0.7, 0.88) });
      for (let x = 0; x < W * 0.75 + 2400; x += rng.range(260, 420)) add(sc, 'near', rng.chance(0.5) ? 'fence' : 'bush', x, 750, {});
      for (let x = 300; x < W * 1.25 + 2400; x += rng.range(700, 1200)) add(sc, 'fore', 'post', x, 1092, { s: rng.range(1.2, 1.6) });
      sc.ground = sprite('ground:gate', 1200, RR.H - sc.laneTop + 30, (c, w, h, r) => P.ground(c, w, h, r, { dirt: '#b8946a', fringe: '#809a4a' }), 0, 0);
      for (const it of sc.layers.mid.items) if (it.type === 'cottageBurnt') {
        sc.flames.push({ layer: 'mid', x: it.x - 24 * it.s, y: 712 - 214 * it.s, s: 42 * it.s, seed: rng.next() * 10 });
        sc.smoke.push({ layer: 'mid', x: it.x - 20 * it.s, y: 712 - 250 * it.s, s: it.s, seed: rng.next() * 100 });
      }
    },
  };

  /* ---------------------------------------------------------------- draw */
  /** sky gradient + sun are static: painted once into a screen-sized cache */
  function drawSky(ctx, sc) {
    if (!sc.skyCache) {
      const th = THEMES[sc.theme];
      sc.skyCache = sprite('sky:' + sc.theme, RR.W, RR.H, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); for (const [o, col] of th.sky) g.addColorStop(o, col);
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        if (th.sun) {
          const [x, y] = th.sun, sg = c.createRadialGradient(x, y, 40, x, y, 380);
          sg.addColorStop(0, 'rgba(255,250,228,0.75)'); sg.addColorStop(0.3, 'rgba(255,246,220,0.3)'); sg.addColorStop(1, 'rgba(255,246,220,0)');
          c.fillStyle = sg; c.fillRect(x - 400, y - 400, 800, 800);
          c.fillStyle = '#fffbea'; c.beginPath(); c.arc(x, y, 46, 0, TAU); c.fill();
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
      glow(ctx, x, f.y - f.s * 0.5, f.s * 3.2, 'rgba(255,150,60,0.9)', 0.3 + 0.08 * Math.sin(t * 0.2 + f.seed));
      flame(ctx, x, f.y, f.s, t, f.seed);
    }
    for (const sm of sc.smoke) if (sm.layer === id) {
      const x = sm.x - ox; if (x < -300 || x > RR.W + 300) continue;
      const puff = smokePuff();
      for (let i = 0; i < 11; i++) {
        const u = (t * 0.0035 + i / 11 + sm.seed) % 1, k = 0.8 + 0.4 * Math.sin(i * 2.4);
        const r = (26 + u * 96) * sm.s * k, yy = sm.y - u * 430 * sm.s, xx = x + Math.sin(u * 5 + sm.seed + i) * 22 * sm.s + u * u * 110 * sm.s;
        ctx.globalAlpha = (u < 0.1 ? u / 0.1 : Math.pow(1 - (u - 0.1) / 0.9, 1.5)) * 0.5;
        ctx.drawImage(puff.cv, xx - r, yy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    }
  }
  function haze(ctx, y0, y1, a) {
    const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(255,240,215,0)'); g.addColorStop(1, `rgba(255,238,210,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, y0, RR.W, y1 - y0);
  }
  function shafts(ctx, camX, t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 640 - camX * 0.5) % 2600 + 2600) % 2600 - 300;
      ctx.globalAlpha = 0.07 + 0.03 * Math.sin(t * 0.01 + i);
      const g = ctx.createLinearGradient(x, 0, x + 300, 900); g.addColorStop(0, 'rgba(255,248,210,1)'); g.addColorStop(1, 'rgba(255,248,210,0)');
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
      if (!spr) return;
      const ox = camX * f - RR.W / 2, x0 = -((ox % spr.w) + spr.w) % spr.w;
      for (let x = x0; x < RR.W; x += spr.w) ctx.drawImage(spr.cv, x, y - spr.h);
    };
    if (sc.castle) ctx.drawImage(sc.castle.cv, (sc.castleX || 1150) - (camX * 0.08 - RR.W / 2) - sc.castle.ax, 650 - sc.castle.h);
    tiles(sc.farHills, 0.12, 694);
    tiles(sc.nearHills, 0.22, 722);
    drawLayer(ctx, sc, 'mid', camX, t);
    haze(ctx, 640, 742, 0.2);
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
    const T = 170, S = 300, col = 'rgba(40,20,34,', a = 0.26;
    if (!vig) {
      const lin = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, col + a + ')'); g.addColorStop(1, col + '0)'); return g; };
      vig = [[lin(0, 0, 0, T), 0, 0, RR.W, T], [lin(0, RR.H, 0, RR.H - T), 0, RR.H - T, RR.W, T], [lin(0, 0, S, 0), 0, 0, S, RR.H], [lin(RR.W, 0, RR.W - S, 0), RR.W - S, 0, S, RR.H]];
    }
    for (const [g, x, y, w, h] of vig) { ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
  }
  function update(sc) { sc.time++; }
  return { build, add, drawBack, drawFront, update, THEMES, TYPES, P, sprite, cel, clumps, tones, flame, glow, poly, smooth, ticks, crescent };
})();

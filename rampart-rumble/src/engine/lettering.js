/* Rampart Rumble — "Rampart Hand": a stroke-based hand-lettering font (Art Bible §1.7).
   Glyphs are centre-line strokes in a box where y 0 = cap top, 1 = baseline.
   Stroke codes: "c ..." smooth curve (Catmull-Rom), "l ..." polyline, "d x,y" dot.
   Rendered as: hard drop shadow → heavy INK outline → flat colour with a darker lower band.
   Revision 2 (grittier): curves are chiselled into straight cuts, joins are mitred, terminals
   are square, every letter is slanted and nudged a little off its neighbours like hand-cut
   wood type, and there is no glossy highlight (o.soft restores the old rounded look). */
'use strict';

RR.Letter = (function () {
  const G = {
    A: [0.72, 'l 0,1 0.36,0 0.72,1', 'l 0.15,0.64 0.57,0.64'],
    B: [0.62, 'l 0,1 0,0', 'c 0,0 0.36,0 0.52,0.1 0.54,0.3 0.38,0.46 0,0.48', 'c 0.3,0.48 0.56,0.56 0.62,0.76 0.5,0.95 0.28,1 0,1'],
    C: [0.66, 'c 0.64,0.16 0.48,0.02 0.3,0 0.1,0.12 0,0.5 0.1,0.88 0.3,1 0.48,0.98 0.64,0.84'],
    D: [0.66, 'l 0,0 0,1', 'c 0,0 0.34,0 0.58,0.18 0.66,0.5 0.58,0.82 0.34,1 0,1'],
    E: [0.56, 'l 0.56,0 0,0 0,1 0.56,1', 'l 0,0.5 0.42,0.5'],
    F: [0.54, 'l 0.54,0 0,0 0,1', 'l 0,0.5 0.4,0.5'],
    G: [0.7, 'c 0.66,0.16 0.5,0.02 0.3,0 0.1,0.12 0,0.5 0.1,0.88 0.32,1 0.56,0.97 0.68,0.8 0.68,0.56', 'l 0.68,0.56 0.4,0.56'],
    H: [0.66, 'l 0,0 0,1', 'l 0.66,0 0.66,1', 'l 0,0.5 0.66,0.5'],
    I: [0.3, 'l 0.15,0 0.15,1', 'l 0,0 0.3,0', 'l 0,1 0.3,1'],
    J: [0.54, 'c 0.54,0 0.54,0.7 0.45,0.94 0.27,1 0.08,0.92 0,0.75'],
    K: [0.64, 'l 0,0 0,1', 'l 0.62,0 0,0.6', 'l 0.2,0.42 0.64,1'],
    L: [0.52, 'l 0,0 0,1 0.52,1'],
    M: [0.84, 'l 0,1 0.04,0 0.42,0.62 0.8,0 0.84,1'],
    N: [0.68, 'l 0,1 0,0 0.68,1 0.68,0'],
    O: [0.76, 'c 0.38,0 0.66,0.12 0.76,0.5 0.66,0.88 0.38,1 0.1,0.88 0,0.5 0.1,0.12 0.38,0'],
    P: [0.6, 'l 0,1 0,0', 'c 0,0 0.38,0 0.58,0.12 0.6,0.3 0.5,0.48 0.3,0.53 0,0.53'],
    Q: [0.78, 'c 0.38,0 0.66,0.12 0.76,0.5 0.66,0.88 0.38,1 0.1,0.88 0,0.5 0.1,0.12 0.38,0', 'l 0.48,0.7 0.8,1.04'],
    R: [0.64, 'l 0,1 0,0', 'c 0,0 0.38,0 0.58,0.12 0.6,0.3 0.5,0.48 0.3,0.53 0,0.53', 'l 0.28,0.53 0.64,1'],
    S: [0.6, 'c 0.58,0.14 0.42,0.01 0.2,0.02 0.04,0.16 0.08,0.36 0.3,0.48 0.52,0.6 0.6,0.8 0.46,0.97 0.22,1 0,0.86'],
    T: [0.66, 'l 0,0 0.66,0', 'l 0.33,0 0.33,1'],
    U: [0.66, 'c 0,0 0,0.68 0.1,0.92 0.33,1 0.56,0.92 0.66,0.68 0.66,0'],
    V: [0.7, 'l 0,0 0.35,1 0.7,0'],
    W: [0.94, 'l 0,0 0.22,1 0.47,0.32 0.72,1 0.94,0'],
    X: [0.66, 'l 0,0 0.66,1', 'l 0.66,0 0,1'],
    Y: [0.66, 'l 0,0 0.33,0.5 0.66,0', 'l 0.33,0.5 0.33,1'],
    Z: [0.62, 'l 0,0 0.62,0 0,1 0.62,1'],
    0: [0.62, 'c 0.31,0 0.54,0.12 0.62,0.5 0.54,0.88 0.31,1 0.08,0.88 0,0.5 0.08,0.12 0.31,0'],
    1: [0.42, 'l 0.02,0.2 0.24,0 0.24,1', 'l 0,1 0.44,1'],
    2: [0.6, 'c 0.02,0.2 0.16,0.03 0.36,0 0.54,0.12 0.56,0.32 0.4,0.55 0,1', 'l 0,1 0.6,1'],
    3: [0.58, 'c 0.02,0.1 0.2,0 0.42,0.02 0.54,0.18 0.46,0.4 0.25,0.48', 'c 0.25,0.48 0.5,0.55 0.58,0.76 0.46,0.95 0.22,1 0,0.88'],
    4: [0.62, 'l 0.46,1 0.46,0 0,0.68 0.62,0.68'],
    5: [0.58, 'l 0.56,0 0.08,0 0.04,0.44', 'c 0.04,0.44 0.3,0.38 0.52,0.48 0.58,0.72 0.46,0.94 0.24,1 0,0.9'],
    6: [0.6, 'c 0.54,0.06 0.34,0 0.12,0.12 0,0.45 0.04,0.8 0.22,0.99 0.45,0.98 0.6,0.8 0.56,0.58 0.36,0.48 0.14,0.52 0.02,0.65'],
    7: [0.58, 'l 0,0 0.58,0 0.2,1'],
    8: [0.6, 'c 0.3,0.48 0.08,0.38 0.06,0.14 0.3,0 0.54,0.14 0.52,0.38 0.3,0.48 0.04,0.6 0.02,0.86 0.3,1 0.58,0.86 0.56,0.6 0.3,0.48'],
    9: [0.6, 'c 0.58,0.4 0.46,0.52 0.24,0.52 0.04,0.38 0.04,0.14 0.24,0 0.46,0.02 0.6,0.2 0.58,0.55 0.48,0.88 0.26,1 0.06,0.94'],
    '!': [0.22, 'l 0.11,0 0.11,0.64', 'd 0.11,0.98'],
    '?': [0.54, 'c 0,0.18 0.16,0.02 0.36,0 0.52,0.14 0.5,0.34 0.27,0.5 0.27,0.66', 'd 0.27,0.98'],
    '.': [0.22, 'd 0.11,0.98'],
    '\u00b7': [0.22, 'd 0.11,0.55'],
    ',': [0.22, 'l 0.13,0.9 0.06,1.14'],
    "'": [0.2, 'l 0.1,0 0.08,0.26'],
    '-': [0.42, 'l 0,0.56 0.42,0.56'],
    ':': [0.22, 'd 0.11,0.36', 'd 0.11,0.96'],
    '+': [0.56, 'l 0,0.56 0.56,0.56', 'l 0.28,0.3 0.28,0.82'],
    '/': [0.42, 'l 0.42,0 0,1'],
    '×': [0.44, 'l 0,0.36 0.44,0.86', 'l 0.44,0.36 0,0.86'],
    '(': [0.28, 'c 0.26,-0.04 0.06,0.2 0,0.5 0.06,0.8 0.26,1.04'],
    ')': [0.28, 'c 0.02,-0.04 0.22,0.2 0.28,0.5 0.22,0.8 0.02,1.04'],
    '%': [0.66, 'l 0.6,0 0.06,1', 'd 0.08,0.12', 'd 0.58,0.88'],
    '&': [0.66, 'c 0.66,1 0.2,0.48 0.12,0.28 0.22,0.04 0.4,0.06 0.44,0.24 0.1,0.62 0.08,0.86 0.26,1 0.5,0.9 0.64,0.62'],
    '#': [0.6, 'l 0.2,0 0.12,1', 'l 0.48,0 0.4,1', 'l 0,0.34 0.6,0.34', 'l 0,0.68 0.6,0.68'],
    '>': [0.46, 'l 0,0.2 0.46,0.56 0,0.92'],
    '<': [0.46, 'l 0.46,0.2 0,0.56 0.46,0.92'],
    ' ': [0.34],
  };
  // parse into point arrays once
  const glyphs = {};
  for (const ch in G) {
    const [w, ...strokes] = G[ch];
    glyphs[ch] = {
      w, strokes: strokes.map(s => {
        const t = s[0], pts = s.slice(2).trim().split(/\s+/).map(p => p.split(',').map(Number));
        return { t, pts };
      }),
    };
  }

  /** uniform Catmull-Rom point between p1 and p2 */
  function cr(p0, p1, p2, p3, u) {
    const u2 = u * u, u3 = u2 * u;
    return [0, 1].map(j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u3));
  }
  function strokePath(ctx, st, x, y, sz, sx, facet) {
    const P = st.pts;
    const X = p => x + p[0] * sz * sx, Y = p => y + (p[1] - 1) * sz;
    if (st.t === 'd') { ctx.moveTo(X(P[0]), Y(P[0])); ctx.lineTo(X(P[0]) + 0.01, Y(P[0])); return; }
    ctx.moveTo(X(P[0]), Y(P[0]));
    if (st.t === 'l' || P.length < 3) { for (let i = 1; i < P.length; i++) ctx.lineTo(X(P[i]), Y(P[i])); return; }
    const n = P.length, k = 1 / 6;
    if (facet) { // chiselled: two straight cuts per span
      for (let i = 0; i < n - 1; i++) {
        const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
        const q = cr(p0, p1, p2, p3, 0.5); ctx.lineTo(X(q), Y(q)); ctx.lineTo(X(p2), Y(p2));
      }
      return;
    }
    for (let i = 0; i < n - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
      ctx.bezierCurveTo(X(p1) + (X(p2) - X(p0)) * k, Y(p1) + (Y(p2) - Y(p0)) * k,
        X(p2) - (X(p3) - X(p1)) * k, Y(p2) - (Y(p3) - Y(p1)) * k, X(p2), Y(p2));
    }
  }

  function glyphFor(ch) { return glyphs[ch] || glyphs[ch.toUpperCase()] || glyphs['?']; }
  function measure(text, size, o = {}) {
    const sp = o.spacing ?? 0.16, sx = o.squash || 1;
    let w = 0;
    for (const ch of text) w += (glyphFor(ch).w * sx + sp) * size;
    return Math.max(0, w - sp * size);
  }

  /** Draw lettering. Baseline at y. o: { fill, fill2, outline, ow, weight, align, wobble, bounce,
      time, tilt, spacing, shadow, hi, alpha, squash, stagger, out, rotate, slant, jitter, soft } */
  function draw(ctx, text, x, y, size, o = {}) {
    text = String(text);
    const soft = !!o.soft, fill = o.fill || '#ffffff', ink = o.outline || RR.INK;
    const weight = (o.weight || (soft ? 0.17 : 0.19)) * size;
    const ow = o.ow ?? Math.max(3, size * (soft ? 0.075 : 0.085));
    const slant = o.slant ?? (soft ? 0 : 0.1), jit = o.jitter ?? (soft ? 0 : 1);
    const fill2 = o.fill2 ?? (!soft && size >= 28 && /^#[0-9a-f]{6}$/i.test(fill) ? RR.Color.mix(fill, RR.Color.shade(fill).shadow, 0.8) : null);
    const sp = o.spacing ?? 0.16, sx = o.squash || 1;
    const total = measure(text, size, o);
    let cx = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
    const t = o.time || 0;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.rotate) { ctx.translate(x, y); ctx.rotate(o.rotate); ctx.translate(-x, -y); }
    ctx.lineJoin = soft ? 'round' : 'miter'; ctx.lineCap = soft ? 'round' : 'square'; ctx.miterLimit = 2.2;
    // layout each letter with its own wobble
    const letters = [];
    let i = 0;
    for (const ch of text) {
      const g = glyphFor(ch);
      const w = g.w * sx * size;
      const ph = i * 0.9;
      const h1 = Math.sin(i * 12.9898 + ch.charCodeAt(0) * 78.233) * 43758.5453, r1 = h1 - Math.floor(h1), r2 = (h1 * 7.13) - Math.floor(h1 * 7.13);
      const by = (o.bounce ? Math.sin(t * 6 + ph) * o.bounce * size : 0) + (r1 - 0.5) * 0.07 * size * jit;
      const rot = (o.wobble ? Math.sin(t * 4.3 + ph * 1.7) * o.wobble : 0) + (o.tilt ? (i % 2 ? 1 : -1) * o.tilt : 0) + (r2 - 0.5) * 0.09 * jit;
      let sc = 1 + (r2 - 0.5) * 0.06 * jit;
      if (o.stagger !== undefined) { // pop-in per letter: stagger = progress 0..1+
        const u = RR.M.clamp01((o.stagger * (text.length + 3) - i) / 3);
        sc = u <= 0 ? 0 : RR.Ease.outBackBig(u);
      }
      if (o.out !== undefined) { // pop-out per letter, last letter first: out = progress 0..1+
        const v = RR.M.clamp01((o.out * (text.length + 3) - (text.length - 1 - i)) / 3);
        sc *= 1 - RR.Ease.inBack(v);
      }
      letters.push({ g, x: cx, w, by, rot, sc });
      cx += w + sp * size;
      i++;
    }
    const pass = (lw, col, dx, dy, alpha) => {
      if (alpha !== undefined) ctx.globalAlpha = (o.alpha ?? 1) * alpha;
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      for (const L of letters) {
        if (!L.g.strokes.length || L.sc <= 0.01) continue;
        ctx.save();
        const pcx = L.x + L.w / 2, pcy = y - size * 0.5 + L.by;
        ctx.translate(pcx + dx, pcy + dy); ctx.rotate(L.rot); ctx.scale(L.sc, L.sc); if (slant) ctx.transform(1, 0, -slant, 1, 0, 0); ctx.translate(-pcx, -pcy);
        ctx.beginPath();
        for (const st of L.g.strokes) strokePath(ctx, st, L.x, y + L.by, size, sx, !soft);
        ctx.stroke();
        ctx.restore();
      }
    };
    if (o.shadow !== false) pass(weight + ow * 2, soft ? 'rgba(36,24,26,0.4)' : 'rgba(18,12,9,0.6)', size * 0.035, size * 0.075, 1);
    pass(weight + ow * 2, ink, 0, 0, 1);
    if (fill2) { // two-tone: darker lower band via clip
      pass(weight, fill, 0, 0, 1);
      ctx.save(); ctx.beginPath(); ctx.rect(x - total - 50, y - size * 0.36, total * 2 + 100, size); ctx.clip();
      pass(weight, fill2, 0, 0, 1); ctx.restore();
    } else pass(weight, fill, 0, 0, 1);
    if (o.hi ?? soft) pass(weight * 0.3, o.hiCol || 'rgba(255,255,255,0.75)', -weight * 0.18, -weight * 0.22, 1);
    ctx.restore();
    return total;
  }
  return { draw, measure, glyphs };
})();

/* System-font text with a thick outline (for body copy). */
RR.Text = (function () {
  const FONT = '"Trebuchet MS","Arial Black","Franklin Gothic Medium","Segoe UI",Inter,"DejaVu Sans",sans-serif';
  function draw(ctx, text, x, y, size, o = {}) {
    ctx.save();
    ctx.font = `${o.weight || 900} ${size}px ${FONT}`;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'alphabetic';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.lineJoin = 'round';
    const ow = o.ow ?? Math.max(2, size * 0.16);
    if (ow > 0) { ctx.lineWidth = ow * 2; ctx.strokeStyle = o.outline || RR.INK; ctx.strokeText(text, x, y); }
    ctx.fillStyle = o.fill || '#ffffff'; ctx.fillText(text, x, y);
    ctx.restore();
  }
  function measure(ctx, text, size, weight = 900) { ctx.save(); ctx.font = `${weight} ${size}px ${FONT}`; const w = ctx.measureText(text).width; ctx.restore(); return w; }
  /** word-wrapped paragraph; returns height used */
  function wrap(ctx, text, x, y, maxW, size, o = {}) {
    ctx.save(); ctx.font = `${o.weight || 900} ${size}px ${FONT}`;
    const words = String(text).split(' '); let line = '', yy = y; const lh = size * (o.lh || 1.25);
    const lines = [];
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    ctx.restore();
    for (const l of lines) { draw(ctx, l, x, yy, size, o); yy += lh; }
    return lines.length * lh;
  }
  return { draw, measure, wrap, FONT };
})();

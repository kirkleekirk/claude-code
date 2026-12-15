/* Rampart Rumble — shared character art: soft (spring-driven) shapes, eyes, emblems,
   mitten hands, boots. All painters follow the two-pass contract:
   pass 0 = silhouette ink (dilated), pass 1 = paint (stroke-under, cel shade, details). */
'use strict';

RR.Art = (function () {
  const S = RR.Shape, Pen = RR.Pen, Mx = RR.Mat, C = RR.Color;
  const INK = RR.INK;
  const EYE_WHITE = '#fbf6ec';

  /* ---------------------------------------------------------- soft shapes
     data = { emit(ctx, dx, dy, data), fill, shade (0..1), detail(ctx, data), flash } */
  function softPainter(ctx, it, pass, o) {
    const d = it.data;
    if (pass === 0) {
      ctx.beginPath(); d.emit(ctx, 0, 0, d);
      ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = RR.LINE.outer * 2 * Pen.ls; ctx.fill(); ctx.stroke();
      return;
    }
    const flash = o && o.flash > 0.5;
    const sh = C.shade(d.fill);
    ctx.beginPath(); d.emit(ctx, 0, 0, d);
    ctx.lineWidth = RR.LINE.part * 2 * Pen.ls; ctx.strokeStyle = INK; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = flash ? '#ffe9d6' : sh.shadow; ctx.fill();
    const k = (d.shadeK || 7) * Pen.ls;
    ctx.beginPath(); d.emit(ctx, RR.LIGHT.x * k, RR.LIGHT.y * k, d);
    ctx.fillStyle = flash ? '#fff7ea' : sh.base; ctx.fill();
    if (d.detail && !flash) d.detail(ctx, d, sh);
    ctx.restore();
  }

  /* Ribbon through world points P (flat array x0,y0,x1,y1…), half-widths W per point.
     end: 'round' | 'point' (a sharp tip) | 'zig' | 'flat' | 'notch' (a swallowtail) */
  function ribbon(ctx, P, W, n, dx, dy, end, startCap) {
    const L = ribbon.L, R = ribbon.R;
    for (let i = 0; i < n; i++) {
      const ax = P[Math.max(0, i - 1) * 2], ay = P[Math.max(0, i - 1) * 2 + 1];
      const bx = P[Math.min(n - 1, i + 1) * 2], by = P[Math.min(n - 1, i + 1) * 2 + 1];
      let tx = bx - ax, ty = by - ay; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const x = P[i * 2] + dx, y = P[i * 2 + 1] + dy, w = W[i];
      L[i * 2] = x - ty * w; L[i * 2 + 1] = y + tx * w; R[i * 2] = x + ty * w; R[i * 2 + 1] = y - tx * w;
    }
    // left edge (smooth via midpoints)
    ctx.moveTo(L[0], L[1]);
    for (let i = 1; i < n - 1; i++) {
      const mx = (L[i * 2] + L[(i + 1) * 2]) / 2, my = (L[i * 2 + 1] + L[(i + 1) * 2 + 1]) / 2;
      ctx.quadraticCurveTo(L[i * 2], L[i * 2 + 1], mx, my);
    }
    ctx.lineTo(L[(n - 1) * 2], L[(n - 1) * 2 + 1]);
    const ex = P[(n - 1) * 2] + dx, ey = P[(n - 1) * 2 + 1] + dy;
    const px = P[(n - 2) * 2] + dx, py = P[(n - 2) * 2 + 1] + dy;
    let fx = ex - px, fy = ey - py; const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
    const we = W[n - 1];
    if (end === 'point') { ctx.lineTo(ex + fx * we * 1.7, ey + fy * we * 1.7); ctx.lineTo(R[(n - 1) * 2], R[(n - 1) * 2 + 1]); }
    else if (end === 'notch') { ctx.lineTo(ex - fx * we * 0.7, ey - fy * we * 0.7); ctx.lineTo(R[(n - 1) * 2], R[(n - 1) * 2 + 1]); }
    else if (end === 'zig') {
      const lx = L[(n - 1) * 2], ly = L[(n - 1) * 2 + 1], rx = R[(n - 1) * 2], ry = R[(n - 1) * 2 + 1];
      const teeth = 3;
      for (let t = 1; t <= teeth * 2; t++) {
        const u = t / (teeth * 2), x = lx + (rx - lx) * u, y = ly + (ry - ly) * u;
        const out = t % 2 === 1 ? we * 0.55 : 0;
        ctx.lineTo(x + fx * out, y + fy * out);
      }
    } else if (end === 'flat') ctx.lineTo(R[(n - 1) * 2], R[(n - 1) * 2 + 1]);
    else ctx.quadraticCurveTo(ex + fx * we * 1.1, ey + fy * we * 1.1, R[(n - 1) * 2], R[(n - 1) * 2 + 1]);
    for (let i = n - 2; i >= 1; i--) {
      const mx = (R[i * 2] + R[(i - 1) * 2]) / 2, my = (R[i * 2 + 1] + R[(i - 1) * 2 + 1]) / 2;
      ctx.quadraticCurveTo(R[i * 2], R[i * 2 + 1], mx, my);
    }
    ctx.lineTo(R[0], R[1]);
    if (startCap) {
      const sx = P[0] + dx, sy = P[1] + dy;
      let gx = P[0] - P[2], gy = P[1] - P[3]; const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
      ctx.quadraticCurveTo(sx + gx * W[0] * 1.2, sy + gy * W[0] * 1.2, L[0], L[1]);
    }
    ctx.closePath();
  }
  ribbon.L = new Float64Array(64); ribbon.R = new Float64Array(64);

  /* ------------------------------------------------------------------ eyes
     Expressions (pose channel `eye`): 0 normal 1 closed 2 hurt 3 angry 4 dead 5 stunned
     6 happy 7 scared 8 effort 9 surprised. `style` customises 0 for knights. */
  const EXPR = { normal: 0, closed: 1, hurt: 2, angry: 3, dead: 4, stunned: 5, happy: 6, scared: 7, effort: 8, surprised: 9 };

  /* Draw one eye inside a dark visor/socket. m = head matrix; (cx, cy) centre; rx, ry radii;
     near: true for the eye closer to the camera; side: +1 near eye, -1 far eye */
  function eye(ctx, m, cx, cy, rx, ry, e, o) {
    const expr = o.expr, lid = o.lid || 0, px = o.px || 0, py = o.py || 0, style = o.style || 'determined';
    const side = o.side || 1, t = o.time || 0, pupilR = o.pupil || Math.min(rx, ry) * 0.48;
    const ink = o.ink || INK, white = o.white || EYE_WHITE, w = RR.LINE.detail * Pen.ls;
    const P = (x, y) => [Mx.tx(m, x, y), Mx.ty(m, x, y)];
    const s = Mx.scaleOf(m);
    const line = (pts, lw = w * 1.15) => {
      ctx.beginPath(); const a = P(pts[0][0], pts[0][1]); ctx.moveTo(a[0], a[1]);
      for (let i = 1; i < pts.length; i++) { const b = P(pts[i][0], pts[i][1]); ctx.lineTo(b[0], b[1]); }
      ctx.lineWidth = lw; ctx.strokeStyle = o.strokeCol || white; ctx.stroke();
    };
    const ellipse = (x, y, a, b, col) => { ctx.beginPath(); Pen.emit(ctx, S.ellipse(x, y, a, b), m); ctx.fillStyle = col; ctx.fill(); };
    if (expr === EXPR.dead) { // X eyes
      const r = Math.min(rx, ry) * 0.95;
      line([[cx - r, cy - r], [cx + r, cy + r]], w * 1.6); line([[cx - r, cy + r], [cx + r, cy - r]], w * 1.6);
      return;
    }
    if (expr === EXPR.closed || lid >= 0.95) { // shut: a soft arc
      line([[cx - rx, cy + 1], [cx, cy + ry * 0.35], [cx + rx, cy + 1]], w * 1.4); return;
    }
    if (expr === EXPR.hurt) { // > <
      const r = Math.min(rx, ry);
      if (side > 0) line([[cx + r * 0.8, cy - r * 0.7], [cx - r * 0.6, cy], [cx + r * 0.8, cy + r * 0.7]], w * 1.5);
      else line([[cx - r * 0.8, cy - r * 0.7], [cx + r * 0.6, cy], [cx - r * 0.8, cy + r * 0.7]], w * 1.5);
      return;
    }
    if (expr === EXPR.happy) { // ^ ^
      line([[cx - rx, cy + ry * 0.3], [cx, cy - ry * 0.55], [cx + rx, cy + ry * 0.3]], w * 1.6); return;
    }
    if (expr === EXPR.stunned) { // spirals
      ctx.beginPath();
      const turns = 2.2, rot = t * 0.25 * side;
      for (let i = 0; i <= 28; i++) {
        const u = i / 28, a = rot + u * turns * Math.PI * 2, r = u * Math.min(rx, ry) * 1.05;
        const p = P(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      ctx.lineWidth = w * 1.1; ctx.strokeStyle = white; ctx.stroke();
      return;
    }
    // open eye variants: white shape, then pupil, then lid cuts
    let erx = rx, ery = ry, pr = pupilR, ppx = px, ppy = py;
    if (expr === EXPR.scared || expr === EXPR.surprised) { erx *= 1.15; ery *= 1.15; pr *= expr === EXPR.scared ? 0.45 : 0.75; }
    if (style === 'derpy' && expr === 0) { if (side < 0) { erx *= 0.8; ery *= 0.8; ppx -= 2; ppy += 1.5; } else { erx *= 1.1; ery *= 1.1; ppy -= 1; } }
    ellipse(cx, cy, erx, ery, white);
    // pupil (clamped inside the eye)
    const maxX = erx - pr * 0.9, maxY = ery - pr * 0.9;
    const qx = cx + RR.M.clamp(ppx + (o.pupilBias || 1.6), -maxX, maxX), qy = cy + RR.M.clamp(ppy, -maxY, maxY);
    ellipse(qx, qy, pr, pr * 1.08, ink);
    if (pr > 2.6 && expr !== EXPR.scared) ellipse(qx - pr * 0.3, qy - pr * 0.35, pr * 0.32, pr * 0.32, white);
    // lids: shapes in the socket colour (o.lidCol) that cut the white
    const lc = o.lidCol || INK;
    const lidPoly = pts => { ctx.beginPath(); pts.forEach((q, i) => { const p = P(q[0], q[1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = lc; ctx.fill(); };
    let topCut = 0; // fraction of eye covered from the top (by blink / sleepy)
    let slant = 0;  // + = inner corner lower (angry/determined)
    if (expr === 0) {
      if (style === 'determined') slant = 0.42;
      else if (style === 'grumpy') { topCut = 0.42; slant = 0.12; }
      else if (style === 'sleepy') topCut = 0.5;
      else if (style === 'cheerful') { /* bottom smile-lid */ }
    } else if (expr === EXPR.angry) { slant = 0.85; topCut = 0.18; }
    else if (expr === EXPR.effort) { slant = 0.6; topCut = side > 0 ? 0.45 : 0.2; }
    topCut = Math.max(topCut, lid);
    const ex0 = cx - erx - 2, ex1 = cx + erx + 2, top = cy - ery - 2;
    if (topCut > 0 || slant > 0) {
      // inner corner is toward the nose: near eye inner = left (-x), far eye inner = right (+x)
      const yl = cy - ery + ery * 2 * topCut + (side > 0 ? slant : -slant * 0.2) * ery;
      const yr = cy - ery + ery * 2 * topCut + (side > 0 ? -slant * 0.2 : slant) * ery;
      lidPoly([[ex0, top - 6], [ex1, top - 6], [ex1, yr], [ex0, yl]]);
      const a = P(ex0 + 1, yl), b = P(ex1 - 1, yr);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineWidth = w; ctx.strokeStyle = o.lidLine || lc; ctx.stroke();
    }
    if (expr === 0 && style === 'cheerful') {
      // a smile-lid rising from below
      ctx.beginPath();
      const a = P(ex0, cy + ery * 0.55), b = P(cx, cy + ery * 0.05), c2 = P(ex1, cy + ery * 0.55);
      const d1 = P(ex1, cy + ery + 4), d2 = P(ex0, cy + ery + 4);
      ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c2[0], c2[1]); ctx.lineTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]); ctx.closePath();
      ctx.fillStyle = lc; ctx.fill();
    }
    void s;
  }

  /* ------------------------------------------------- deadpan dot eyes + mouths
     The classic brawler face: small black oval eyes with a pin-prick glint, drawn on skin
     in local (head) space. Lids are skin-coloured cuts with an ink edge, slanting down to
     the inner corner when cross. Mouths only show when an expression calls for one.
     s = size (1 = 4.6 × 7 units). side: +1 near eye, -1 far eye (face looks toward +x).
     o: { expr, lid, px, py, style, time, skin } */
  function dotEye(ctx, m, cx, cy, s, side, o) {
    const expr = o.expr | 0, style = o.style || 'determined', skin = o.skin || '#f6f0e6';
    const rx = 4.6 * s, ry = 7 * s, lw = 2.7 * s, inner = -side;
    ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = INK;
    const L = (pts, w = lw) => {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = w; ctx.stroke();
    };
    const open = expr === EXPR.normal || expr === EXPR.angry;
    if (expr === EXPR.dead) { const k = rx * 1.05; L([[cx - k, cy - k], [cx + k, cy + k]]); L([[cx - k, cy + k], [cx + k, cy - k]]); }
    else if (expr === EXPR.closed || (open && (o.lid || 0) >= 0.9)) L([[cx - rx * 1.25, cy + 0.5], [cx + rx * 1.25, cy + 1]]);
    else if (expr === EXPR.hurt || expr === EXPR.effort) {
      const k = rx * 1.15;
      L([[cx - inner * k, cy - k], [cx + inner * k * 0.75, cy], [cx - inner * k, cy + k]], lw * 1.1);
    } else if (expr === EXPR.happy) {
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.25, cy + ry * 0.3); ctx.quadraticCurveTo(cx, cy - ry * 0.95, cx + rx * 1.25, cy + ry * 0.3);
      ctx.lineWidth = lw; ctx.stroke();
    } else if (expr === EXPR.stunned) {
      ctx.beginPath(); const rot = (o.time || 0) * 0.25 * side;
      for (let i = 0; i <= 26; i++) {
        const u = i / 26, a = rot + u * 2.2 * Math.PI * 2, r = u * ry * 0.95;
        if (i) ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else ctx.moveTo(cx, cy);
      }
      ctx.lineWidth = lw * 0.75; ctx.stroke();
    } else if (expr === EXPR.scared || expr === EXPR.surprised) {
      // the one time the whites show: comic shock
      const k = expr === EXPR.scared ? 1.3 : 1.15;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.45 * k, ry * 1.1 * k, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = lw * 0.75; ctx.stroke();
      const pr = expr === EXPR.scared ? 1.9 * s : 3.3 * s;
      ctx.beginPath(); ctx.ellipse(cx + (o.px || 0) * 0.5, cy + (o.py || 0) * 0.5, pr, pr * 1.25, 0, 0, Math.PI * 2);
      ctx.fillStyle = INK; ctx.fill();
    } else {
      let erx = rx, ery = ry, top = 0, slant = 0, dy = 0;
      if (expr === EXPR.angry) { top = 0.34; slant = 0.6; }
      else if (style === 'determined') { top = 0.16; slant = 0.32; }
      else if (style === 'grumpy') { top = 0.46; slant = 0.14; }
      else if (style === 'sleepy') { top = 0.52; slant = -0.06; }
      else if (style === 'cheerful') { erx *= 1.12; ery *= 0.9; dy = -1; }
      else if (style === 'derpy') { const k = side > 0 ? 1.24 : 0.76; erx *= k; ery *= k; dy = side > 0 ? -1.5 : 2; }
      top = Math.max(top, (o.lid || 0) * 0.9);
      const x = cx + (o.px || 0) * 0.45, y = cy + dy + (o.py || 0) * 0.45;
      ctx.beginPath(); ctx.ellipse(x, y, erx, ery, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc(x - erx * 0.32, y - ery * 0.42, 1.35 * s, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      if (top > 0.01) {
        const yt = y - ery + top * 2 * ery, yIn = yt + slant * ery, yOut = yt - slant * ery * 0.35;
        const xi = x + inner * erx * 1.45, xo = x - inner * erx * 1.45;
        ctx.beginPath(); ctx.moveTo(xo, y - ery * 1.8); ctx.lineTo(xi, y - ery * 1.8); ctx.lineTo(xi, yIn); ctx.lineTo(xo, yOut); ctx.closePath();
        ctx.fillStyle = skin; ctx.fill();
        L([[xo + inner * erx * 0.2, yOut], [xi, yIn]], lw * 0.95);
      }
    }
    ctx.restore();
  }
  const MOUTH = { 2: 'grit', 4: 'flat', 6: 'grin', 7: 'wobble', 8: 'yell', 9: 'o' };
  /** expression mouth at (x, y) in local space; nothing for a calm face */
  function mouth(ctx, m, x, y, s, expr) {
    const kind = MOUTH[expr | 0]; if (!kind) return;
    ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 2.4 * s; ctx.strokeStyle = INK; ctx.fillStyle = INK;
    const tongue = (ty) => { ctx.beginPath(); ctx.ellipse(x, ty, 4 * s, 2.6 * s, 0, 0, Math.PI * 2); ctx.fillStyle = '#c8404a'; ctx.fill(); };
    if (kind === 'yell' || kind === 'grin') {
      ctx.beginPath();
      if (kind === 'yell') { ctx.moveTo(x - 7 * s, y - 4 * s); ctx.quadraticCurveTo(x, y - 7 * s, x + 7 * s, y - 4 * s); ctx.quadraticCurveTo(x + 7 * s, y + 9 * s, x, y + 9 * s); ctx.quadraticCurveTo(x - 7 * s, y + 9 * s, x - 7 * s, y - 4 * s); }
      else { ctx.moveTo(x - 9 * s, y - 3 * s); ctx.lineTo(x + 9 * s, y - 3 * s); ctx.quadraticCurveTo(x + 8 * s, y + 8 * s, x, y + 8 * s); ctx.quadraticCurveTo(x - 8 * s, y + 8 * s, x - 9 * s, y - 3 * s); }
      ctx.closePath(); ctx.fill(); ctx.save(); ctx.clip(); tongue(y + 7 * s); ctx.restore();
    } else if (kind === 'o') { ctx.beginPath(); ctx.ellipse(x, y, 3.2 * s, 4.2 * s, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'grit') {
      ctx.beginPath(); ctx.rect(x - 8 * s, y - 3.5 * s, 16 * s, 7 * s); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 8 * s, y); ctx.lineTo(x + 8 * s, y); for (const dx of [-3, 3]) { ctx.moveTo(x + dx * s, y - 3.5 * s); ctx.lineTo(x + dx * s, y + 3.5 * s); }
      ctx.lineWidth = 1.6 * s; ctx.stroke();
    } else if (kind === 'wobble') {
      ctx.beginPath(); ctx.moveTo(x - 7 * s, y); for (let i = 1; i <= 4; i++) ctx.lineTo(x - 7 * s + i * 3.5 * s, y + (i % 2 ? -2 : 2) * s); ctx.stroke();
    } else if (kind === 'flat') { ctx.beginPath(); ctx.moveTo(x - 6 * s, y); ctx.lineTo(x + 6 * s, y + 1); ctx.stroke(); }
    ctx.restore();
  }

  /* --------------------------------------------------------------- emblems
     20×20 box centred on 0,0 */
  const EMBLEMS = {
    chevron: S.poly([[-10, 4], [0, -6], [10, 4], [10, 10], [0, 0], [-10, 10]]),
    star: (() => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.6 : 10.5; p.push([Math.cos(a) * r, Math.sin(a) * r + 0.8, 1]); } return S.blob(p, 0); })(),
    cross: S.poly([[-3.5, -10], [3.5, -10], [3.5, -3.5], [10, -3.5], [10, 3.5], [3.5, 3.5], [3.5, 10], [-3.5, 10], [-3.5, 3.5], [-10, 3.5], [-10, -3.5], [-3.5, -3.5]]),
    moon: S.svg('M 4 -10 C -8 -10 -12 2 -6 8 C -1 12 7 11 10 6 C 2 8 -3 2 -2 -3 C -1 -7 1 -9 4 -10 Z'),
    tower: S.poly([[-8, 10], [-8, -5], [-10, -5], [-10, -10], [-6, -10], [-6, -7], [-2, -7], [-2, -10], [2, -10], [2, -7], [6, -7], [6, -10], [10, -10], [10, -5], [8, -5], [8, 10]]),
    crown: S.poly([[-10, 8], [-10, -6], [-5, 0], [0, -9], [5, 0], [10, -6], [10, 8]]),
    heart: S.svg('M 0 9 C -6 4 -11 0 -11 -4 C -11 -9 -5 -11 0 -5 C 5 -11 11 -9 11 -4 C 11 0 6 4 0 9 Z'),
    fish: S.svg('M -9 0 C -4 -7 4 -7 7 0 C 4 7 -4 7 -9 0 Z M 6 0 L 11 -6 L 11 6 Z'),
    sun: (() => { const p = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 6.5 : 10.5; p.push([Math.cos(a) * r, Math.sin(a) * r, 1]); } return S.blob(p, 0); })(),
    acorn: S.svg('M -7 -2 C -7 -8 7 -8 7 -2 Z M -6 -2 C -6 6 -2 10 0 10 C 2 10 6 6 6 -2 Z M -1 -7 L 1 -11 L 2 -7 Z'),
  };
  const EMBLEM_IDS = Object.keys(EMBLEMS);
  function emblem(ctx, m, id, x, y, size, col, bg) {
    const em = EMBLEMS[id] || EMBLEMS.chevron;
    const mm = Mx.compose(emblem.m, m, x, y, 0, size / 20, size / 20);
    if (bg) { ctx.beginPath(); Pen.emit(ctx, S.circle(0, 0, 13), mm); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = RR.LINE.detail * Pen.ls; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.beginPath(); Pen.emit(ctx, em, mm); ctx.fillStyle = col; ctx.fill();
    ctx.lineWidth = RR.LINE.detail * 0.9 * Pen.ls; ctx.strokeStyle = INK; ctx.stroke();
  }
  emblem.m = Mx.make();

  /* ---------------------------------------------------------- hands, boots */
  /* Hand-local: +x runs out along the forearm, -y is the thumb side. A blocky gauntlet fist:
     a rounded back, a square knuckle face with two crisp corners, finger splits, a thumb plate. */
  const HAND = {
    mitten: S.blob([[-10, -10], [2, -12.5], [11, -12, 1], [15.5, -5], [15.5, 6], [11, 12, 1], [-1, 12.5], [-11, 9.5], [-13, 0]], 0.17),
    thumb: S.taper([[-5, -9.5], [3, -6.5], [9, -10]], 3.4, { start: 0.25, end: 0.35 }),
    splits: [S.taper([[9, -2.5], [15.5, -2.5]], 2.6, { start: 0.5, end: 0 }), S.taper([[9, 4], [15.5, 4]], 2.6, { start: 0.5, end: 0 })],
    open: S.blob([[-9, -10], [4, -13], [16, -11, 1], [20, -3], [17, 6, 1], [6, 12], [-6, 11], [-12, 2]], 0.2),
  };
  function handDetail(ctx, it) {
    Pen.fillLocal(ctx, it.m, HAND.thumb, RR.INK);
    for (const sp of HAND.splits) Pen.fillLocal(ctx, it.m, sp, RR.INK);
  }
  function hand(DL, z, m, fill, opts) {
    return DL.shape(z, m, HAND.mitten, fill, Object.assign({ detail: handDetail }, opts));
  }
  const BOOT = {
    std: S.blob([[-10, -12], [9, -12], [13, -3], [24, 2], [33, 7], [34.5, 15, 1], [-14, 16, 1], [-15.5, 3]], 0.17),
    cuff: S.blob([[-13, -15], [12, -15], [13, -6], [-13, -6]], 0.12),
    soleLine: S.taper([[-13, 11], [10, 11.5], [33, 10.5]], 2.6, { start: 0.08, end: 0.1 }),
    toeHi: S.ellipse(22, 3, 7, 3.2, 0.3),
  };
  /* the classic small dark boot (sole at y = +12 below the ankle): a square-cut cuff, a toe
     that comes to a blunt point, a crisp black sole band and one toe-cap seam */
  BOOT.small = S.blob([[-11, -10, 1], [8, -10, 1], [10, -3], [17, 0], [23, 4], [26, 12, 1], [-13, 12, 1], [-13, 1]], 0.16);
  BOOT.smallSole = S.poly([[-14, 8.5], [27, 8.5], [27, 13], [-14, 13]]);
  BOOT.smallSeam = S.taper([[9, -4], [12, 2], [13, 8]], 2.6, { start: 0.3, end: 0.1 });
  function smallBootDetail(ctx, it) { Pen.fillLocal(ctx, it.m, BOOT.smallSole, RR.INK); Pen.fillLocal(ctx, it.m, BOOT.smallSeam, RR.INK); }
  function smallBoot(DL, z, m, fill) { return DL.shape(z, m, BOOT.small, fill, { shade: 0.7, detail: smallBootDetail }); }
  function boot(DL, z, m, fill, cuffCol, opts) {
    DL.shape(z, m, BOOT.std, fill, Object.assign({
      hi: BOOT.toeHi, hiAlpha: 0.8,
      detail: (ctx, it) => { Pen.fillLocal(ctx, it.m, BOOT.soleLine, RR.INK); },
    }, opts));
    if (cuffCol) DL.shape(z + 0.1, m, BOOT.cuff, cuffCol, { shade: 0.6 });
  }

  /* contact shadow under a character (drawn before it) */
  function groundShadow(ctx, x, y, w, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = '#2a1a2e';
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  return { softPainter, ribbon, eye, dotEye, mouth, EXPR, EMBLEMS, EMBLEM_IDS, emblem, HAND, hand, BOOT, boot, smallBoot, groundShadow, EYE_WHITE };
})();

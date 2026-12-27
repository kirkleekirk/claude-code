
// =====================================================================================
// THE ENDS OF THE WIDOW'S SPAN — abutments with their bridge seats, the arched concrete parapets, the 1931 end posts and their lanterns,
// sidewalk ramps, joints, and the pipe railing in between. u runs into the bridge, w away from the road; everything follows the slope of the deck (yAt)
// =====================================================================================
function agedCast(g, base, foot, seed, green = 1) {   // colours for old cast concrete, by place in the world: rain streaks from the top, moss at the foot and on flat tops
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), c = new THREE.Color(), moss = C(0x545b3a), soot = C(0x4d4a43), b = C(base);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = y - foot, k = x + z * 1.31, str = smooth(0.46, 0.74, fbm(k * 2.6, y * 0.35, 3, seed)), blot = fbm(k * 0.8, y * 1.1, 3, seed + 5);
    c.copy(b).multiplyScalar(0.86 + blot * 0.26).lerp(soot, str * 0.5 + (n.getY(i) > 0.7 ? 0.14 : 0)).lerp(moss, green * clamp(smooth(0.55, -0.1, h) * (0.35 + blot * 0.6) + (n.getY(i) > 0.7 ? smooth(0.5, 0.75, fbm(x * 2.1, z * 2.1, 3, seed + 9)) * 0.7 : 0), 0, 0.85)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function objectMarkerUV() {   // the yellow and black slanted stripes on narrow bridges
  const key = 'objectmarker'; if (SIGNA.cache.has(key)) return SIGNA.cache.get(key); const { x0, y0, cw: w, ch: h, uv, full } = signCell(0.34, 288), g = SIGNA.g; if (full) return uv;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#c9a019'; g.fillRect(0, 0, w, h); g.fillStyle = '#191713'; for (let y = -w; y < h + w; y += 72) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + w); g.lineTo(w, y + w + 36); g.lineTo(0, y + 36); g.fill(); }
  g.globalAlpha = 0.25; g.globalCompositeOperation = 'source-atop'; g.drawImage(NZ.mid, 0, 0, w, h); g.restore(); SIGNA.cache.set(key, uv); return uv;
}
function spanEnds(yAt, zAt, x0, x1, tA, tB) {
  const B = TOWN.b, I = new THREE.Matrix4(), STONE = 0xa9a498, HB = (w, h, d, sx = 1, sy = 1, sz = 1, tile = 2) => { const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5, ay = Math.abs(n.getY(i)) > 0.5; u.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / tile, (ay ? p.getZ(i) : p.getY(i)) / tile); } return g; };
  const frustum = (a, b, h) => { const g = HB(1, h, 1, 2, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getY(i) > 0 ? b : a; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
  const put = (g, x, y, z, foot, seed, green) => { g.translate(x, y, z); B.concreteV.addMatrix(agedCast(g, STONE, foot, seed, green), I, null, true); };
  // a shaft with three upright grooves in every face
  const fluted = (w, h) => { const s = new THREE.Shape(), a = w / 2, gr = 0.034, gw = 0.035, at = [-0.24, 0, 0.24]; s.moveTo(-a, -a); for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const ox = dx ? -dx * a : dy * a, oy = dy ? -dy * a : -dx * a, nx = -dy, ny = dx; for (const t of at) for (const [e, d] of [[-gw, 0], [-gw * 0.6, gr], [gw * 0.6, gr], [gw, 0]]) { const l = a + t + e; s.lineTo(ox + dx * l + nx * d, oy + dy * l + ny * d); } s.lineTo(ox + dx * w, oy + dy * w); }
    const g = new THREE.ExtrudeGeometry(s, { depth: h, steps: 5, bevelEnabled: false }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 2, u.getY(i) / 2); g.rotateX(-Math.PI / 2); return g; };
  const lantern = (F, y, lit, globe) => { F.add('paintedMetal', lathe([[0.17, 0], [0.17, 0.03], [0.1, 0.06], [0.075, 0.13], [0.12, 0.17], [0.13, 0.2]], 14), 0, y, 0, C(0x2c3a34)); if (!globe) { F.add('metal', cylGeo(0.02, 0.025, 0.09, 8), 0, y + 0.24, 0, C(0x3a3630)); return; }
    F.add(lit ? 'bulb' : 'paintedMetal', new THREE.SphereGeometry(0.19, 16, 12), 0, y + 0.37, 0, lit ? _white : C(0x9c9a8c)); F.add('paintedMetal', lathe([[0.085, 0], [0.075, 0.03], [0.03, 0.05], [0.018, 0.1], [0, 0.12]], 10), 0, y + 0.545, 0, C(0x2c3a34));
    if (lit) addAnchor({ pos: F.P(0, y + 0.42, 0), color: new THREE.Color(1.0, 0.75, 0.48), power: 46, distance: 13, glow: 0.24, kind: 'globe', group: 'street' }); };
  const ends = [[x0, tA, 1], [x1, tB, -1]], inner = []; let seed = 311;
  for (const [xe, xt, d] of ends) {
    const X = (u) => xe + d * u, L = Math.abs(xt - xe), zc = zAt(xe), yT = yAt(xt), yE = yAt(xe), follow = (g, y0, xm) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + yAt(xm + p.getX(i)) - y0); return g; };
    // abutment: the wall behind the trusses, the seat they stand on, and side walls that hold the fill under the approach
    const bw = L - 0.5, xb = X(bw - 1.85), top = yAt(X(bw)) - 0.74; put(HB(3.7, 11, 11.9, 4, 12, 12), xb, top - 5.5, zc, -2, seed++, 0.6);
    { const s0 = L - 4.2, s1 = L + 0.95, ys = yT - 1.74; put(HB(s1 - s0, 12, 13.8, 5, 14, 14), X((s0 + s1) / 2), ys - 6.36, zc, -2, seed++, 0.6); put(HB(s1 - s0 + 0.24, 0.36, 14.1, 5, 1, 14), X((s0 + s1) / 2), ys - 0.18, zc, -9, seed++, 0.6);
      for (const sd of [-1, 1]) { B.steel.add(boxGeo(0.9, 0.07, 0.8, 1), xt + d * 0.12, ys + 0.035, zc + sd * 6, 0, C(0x4a5049)); B.steel.add(boxGeo(0.5, 0.1, 0.56, 1), xt + d * 0.1, ys + 0.12, zc + sd * 6, 0, C(0x4f665c)); B.steel.add(boxGeo(0.34, 1.12, 0.4, 1), xt + d * 0.38, ys + 0.72, zc + sd * 6, 0, C(0x4f665c)); for (const e of [-1, 1]) for (const f of [-1, 1]) B.metal.add(cylGeo(0.03, 0.03, 0.08, 6), xt + d * 0.12 + e * 0.36, ys + 0.1, zc + sd * 6 + f * 0.31, 0, C(0x4a443c)); } }
    for (const sd of [-1, 1]) { const l = bw - 0.12, m = X(0.1 + l / 2); put(follow(HB(l, 9, 0.6, 8, 10, 1), yE, m), m, yE - 0.74 - 4.5, zc + sd * 5.68, -1, seed++, 1); }
    // the four corners
    for (const sd of [-1, 1]) {
      const up = X(0.45), zp = zc + sd * 5.6, yp = yAt(up) - 0.02, p2 = L - 1.0, x2 = X(p2), y2 = yAt(x2) - 0.02, z2 = zc + sd * 5.45, PF = new Frame(up, yp, zp, d > 0 ? -Math.PI / 2 : Math.PI / 2);
      // the end post: a foot, a fluted shaft, a stepped head, a lantern
      put(HB(1.16, 1.5, 1.16, 3, 5, 3), up, yp - 0.25, zp, yp, seed++); put(frustum(1.16, 0.98, 0.07), up, yp + 0.535, zp, yp - 1, seed++); put(fluted(0.96, 1.4), up, yp + 0.57, zp, yp - 1, seed++); put(frustum(0.96, 1.12, 0.09), up, yp + 2.015, zp, yp - 1, seed++); put(HB(1.12, 0.11, 1.12, 3, 1, 3), up, yp + 2.115, zp, yp - 1, seed++); put(HB(0.8, 0.13, 0.8, 3, 1, 3), up, yp + 2.235, zp, yp - 1, seed++); put(HB(0.52, 0.12, 0.52, 2, 1, 2), up, yp + 2.36, zp, yp - 1, seed++);
      lantern(PF, 2.42, d > 0 ? sd < 0 : sd > 0, !(d < 0 && sd < 0));
      { const pl = HB(0.64, 0.4, 0.05); pl.applyMatrix4(PF.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.5, 0.485))); B.concreteV.addMatrix(agedCast(pl, 0xb4afa2, yp - 1, seed++), I, null, true); cutLetters(PF, 0, 1.5, 0.5125, 0.54, 0.26, '1931', FONT_SERIF, '#37322a', null, '700'); }
      // the parapet: a plinth, little round arches, a coping
      { const a = X(0.93), b = X(p2 - 0.39), l = Math.abs(b - a), m = (a + b) / 2, z = zc + sd * 5.5, n = Math.max(4, Math.round(l / 0.46)), pt = l / n, r = pt * 0.29, S = new THREE.Shape(); S.moveTo(-l / 2, 0); S.lineTo(l / 2, 0); S.lineTo(l / 2, 0.7); S.lineTo(-l / 2, 0.7); S.closePath();
        for (let k = 0; k < n; k++) { const c = -l / 2 + (k + 0.5) * pt, H = new THREE.Path(); H.moveTo(c - r, 0.06); H.lineTo(c + r, 0.06); H.lineTo(c + r, 0.42); H.absarc(c, 0.42, r, 0, Math.PI, false); H.lineTo(c - r, 0.06); S.holes.push(H); }
        const g = new THREE.ExtrudeGeometry(S, { depth: 0.2, bevelEnabled: false, curveSegments: 7 }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 2, u.getY(i) / 2); g.translate(0, 0, -0.1); const ym = yAt(m), F0 = ym - 0.02;
        put(follow(g, ym, m), m, F0 + 0.34, z, F0 + 0.05, seed++, 0.8); put(follow(HB(l, 0.38, 0.36, 12, 2, 1), ym, m), m, F0 + 0.16, z, F0, seed++); put(follow(HB(l, 0.13, 0.4, 12, 1, 2), ym, m), m, F0 + 1.1, z, F0 - 1, seed++); put(follow(HB(l, 0.05, 0.3, 12, 1, 2), ym, m), m, F0 + 1.19, z, F0 - 1, seed++);
        COLLIDERS.push({ x0: Math.min(X(-0.13), x2), x1: Math.max(X(-0.13), x2), z0: z - 0.5, z1: z + 0.62 }); }
      // the lower post where the railing takes over
      put(HB(0.78, 1.5, 0.78, 2, 5, 2), x2, y2 + 0.6, z2, y2, seed++); put(frustum(0.78, 0.92, 0.07), x2, y2 + 1.385, z2, y2 - 1, seed++); put(HB(0.92, 0.09, 0.92, 2, 1, 2), x2, y2 + 1.465, z2, y2 - 1, seed++); put(frustum(0.72, 0.4, 0.14), x2, y2 + 1.58, z2, y2 - 1, seed++);
      // the sidewalk runs down to the gravel shoulder
      { const u0 = -0.95, u1 = 1.0, a = X(u0), b = X(u1), zm = zc + sd * 4.37, ya = drawnHeight(a, zm) - 0.03, yb = yAt(b) + 0.22, ytop = (x) => lerp(ya, yb, clamp((x - a) / (b - a), 0, 1)), g = HB(u1 - u0, 1, 1.3, 4, 1, 3), p = g.attributes.position, m = (a + b) / 2; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? ytop(m + p.getX(i)) : ytop(m + p.getX(i)) - 0.6); const q = g.toNonIndexed(); q.computeVertexNormals(); put(q, m, 0, zm, ya - 0.05, seed++);
        RAMPS.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: zm - 0.65, z1: zm + 0.65, f: (x) => ytop(x) }); }
      // a hazard marker in front of the post
      { const xm = X(-0.55), zm = zc + sd * 5.42, y = drawnHeight(xm, zm), F = new Frame(xm, y, zm, PF.ry ?? (d > 0 ? -Math.PI / 2 : Math.PI / 2)); F.box('metal', 0, 0.6, -0.03, 0.05, 1.7, 0.04, C(0x7e8484), 1); F.box('paintedMetal', 0, 1.0, -0.004, 0.31, 0.9, 0.006, C(0x8a8e90), 1); const uv = objectMarkerUV().slice(); if (sd * d < 0) [uv[0], uv[2]] = [uv[2], uv[0]]; F.sign(0, 1.0, 0.002, 0.3, 0.88, uv); }
      inner.push([X(p2 + 0.36), sd]);
    }
    // the finger joint where the road meets the deck
    B.metal.add(boxGeo(0.2, 0.02, 7.36, 1), X(0.02), yE + 0.034, zc, 0, C(0x4c4841));
  }
  // the railing: three pipes on steel posts
  const xa = inner[0][0], xb = inner[2][0], PC = C(0x5a6c62);
  for (const sd of [-1, 1]) { const n = Math.round((xb - xa) / 2.5), at = (i) => lerp(xa, xb, i / n), P = (x, h) => new THREE.Vector3(x, yAt(x) + h, zAt(x) + sd * 5.12);
    for (let i = 1; i < n; i++) { const x = at(i); B.steel.add(boxGeo(0.075, 1.12, 0.09, 1), x, yAt(x) + 0.74, zAt(x) + sd * 5.12, 0, PC); B.steel.add(boxGeo(0.2, 0.025, 0.17, 1), x, yAt(x) + 0.2325, zAt(x) + sd * 5.12, 0, PC); }
    for (let i = 0; i < n; i += 4) for (const h of [0.52, 0.88, 1.25]) { const a = P(at(i), h), b = P(at(Math.min(n, i + 4)), h), D = b.clone().sub(a), l = D.length(), r = h > 1 ? 0.042 : 0.03, g = cylGeo(r, r, l, 7, 1, true); B.steel.addMatrix(g, new THREE.Matrix4().compose(a.addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, D.normalize()), new THREE.Vector3(1, 1, 1)), PC); }
    COLLIDERS.push({ x0: xa, x1: xb, z0: zAt(x0) + sd * 5.12 - 0.1, z1: zAt(x0) + sd * 5.12 + 0.1, above: (x) => yAt(x) - 0.2 }); }
}

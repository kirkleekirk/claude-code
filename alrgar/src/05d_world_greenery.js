
// =====================================================================================
// WORLD — bare maples and alders, shrubs, shoreline rocks and driftwood
// =====================================================================================
function makeTwigTex() {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(5150); g.clearRect(0, 0, S, S); g.lineCap = 'round';
  const tw = (x, y, a, len, wd, depth) => {
    const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
    g.strokeStyle = `rgba(${48 + r() * 20 | 0},${40 + r() * 14 | 0},${34 + r() * 10 | 0},1)`; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
    if (depth > 0) { const n = 2 + (r() * 2 | 0); for (let i = 0; i < n; i++) tw(x + (x1 - x) * (0.4 + r() * 0.6), y + (y1 - y) * (0.4 + r() * 0.6), a + (r() - 0.5) * 1.6, len * (0.45 + r() * 0.25), wd * 0.62, depth - 1); }
  };
  for (let k = 0; k < 3; k++) tw(S * (0.1 + r() * 0.2), S * (0.4 + r() * 0.3), -0.3 + (r() - 0.5) * 0.6, S * 0.42, 3.2, 4);
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeLeafTex(palette, count = 70) {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(7171); g.clearRect(0, 0, S, S);
  for (let i = 0; i < count; i++) {
    const x = S * (0.12 + r() * 0.76), y = S * (0.12 + r() * 0.76), s = 7 + r() * 9, a = r() * 6.28; g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = pick(palette); g.beginPath();
    for (let k = 0; k < 10; k++) { const ang = k / 10 * Math.PI * 2, rad = k % 2 ? s * 0.45 : s; g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.9); }
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 1.3); g.stroke(); g.restore();
  }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function cylBetween(a, b, r0, r1, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
  const g = cylGeo(r1, r0, len, seg, 1.2, true); g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir)); g.translate(a.x, a.y, a.z); return g;
}
// The card sheet (assets/tex/maple): top left and right = maple twigs with late October leaves, bottom left = a nearly bare twig, bottom right = nine loose leaves.
function mapleTex() {
  if (SCAN.maple) return SCAN.maple;
  const c = mkCanvas(1024), g = c.getContext('2d'), a = makeTwigTex().image, b = makeLeafTex(['#b8862a', '#c9a033', '#9a6a22', '#d0a848', '#7a5a2a'], 46).image; g.clearRect(0, 0, 1024, 1024);
  for (const [x, y, l] of [[0, 0, 1], [512, 0, 1], [0, 512, 0]]) { g.save(); g.translate(x + 256, y + 512); g.rotate(-Math.PI / 2); g.drawImage(a, 0, -256, 512, 512); g.restore(); if (l) g.drawImage(b, x + 40, y + 20, 430, 430); }
  const one = makeLeafTex(['#b8862a', '#9a6a22', '#7a5a2a'], 1).image; for (let k = 0; k < 9; k++) g.drawImage(one, 512 + (k % 3) * 170, 512 + Math.floor(k / 3) * 170, 170, 170);
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function meshBuf() { return { pos: [], nor: [], uv: [], col: [], idx: [] }; }
function bufGeo(b) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', b.pos, 3], ['normal', b.nor, 3], ['uv', b.uv, 2], ['color', b.col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(b.idx); return g.toNonIndexed(); }
function bufTube(b, pts, rad, sides, rep, shade = [1, 1, 1], tile = 1.25) { // a bent, tapered limb with rings that share vertices, so the joints do not show
  const t = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), base = b.pos.length / 3; let v = 0; u.set(1, 0, 0.3).normalize();
  for (let i = 0; i < pts.length; i++) {
    t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-4) u.set(0, 0, 1).addScaledVector(t, -t.z); u.normalize(); w.crossVectors(t, u); if (i) v += pts[i].distanceTo(pts[i - 1]) / tile;
    for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s, q = rad[i]; b.pos.push(pts[i].x + nx * q, pts[i].y + ny * q, pts[i].z + nz * q); b.nor.push(nx, ny, nz); b.uv.push(k / sides * rep, v); const f = 0.86 + 0.14 * ny; b.col.push(shade[0] * f, shade[1] * f, shade[2] * f); }
    if (i) for (let k = 0; k < sides; k++) { const a = base + (i - 1) * (sides + 1) + k, d = a + sides + 1; b.idx.push(a, a + 1, d, a + 1, d + 1, d); }
  }
}
function fineRings(pts, rad, upTo, step) { // more rings along the first upTo metres of a limb, on a smooth curve through its points
  const P2 = [], R2 = []; let s = 0; const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < pts.length; i++) { P2.push(pts[i]); R2.push(rad[i]); if (i === pts.length - 1) break; const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], L = b.distanceTo(c), n = s < upTo ? Math.max(1, Math.round(L / step)) : 1; s += L;
    for (let k = 1; k < n; k++) { const t = k / n; P2.push(new THREE.Vector3(cat(a.x, b.x, c.x, d.x, t), cat(a.y, b.y, c.y, d.y, t), cat(a.z, b.z, c.z, d.z, t))); R2.push(lerp(rad[i], rad[i + 1], t)); } }
  return [P2, R2];
}
function weldWood(B, prims, k, ground) { // trunk, limbs and roots grown into one surface: every ring near a joint is moved onto the smooth union of them all. prims: { pts, rad, v0, v1, reach }
  const seg = []; prims.forEach((q, id) => { let s = 0; for (let i = 0; i < q.pts.length - 1 && s < q.reach; i++) { const a = q.pts[i], b = q.pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l2 = dx * dx + dy * dy + dz * dz; s += Math.sqrt(l2); seg.push([id, a.x, a.y, a.z, dx, dy, dz, l2, q.rad[i], q.rad[i + 1] - q.rad[i]]); } });
  const D = new Float64Array(prims.length), dist = (x, y, z) => { D.fill(9); for (const g of seg) { const px = x - g[1], py = y - g[2], pz = z - g[3], t = clamp((px * g[4] + py * g[5] + pz * g[6]) / g[7], 0, 1), d = Math.hypot(px - g[4] * t, py - g[5] * t, pz - g[6] * t) - g[8] - g[9] * t; if (d < D[g[0]]) D[g[0]] = d; } };
  const F = (x, y, z) => { dist(x, y, z); let e = 0; for (const d of D) if (d < 1) e += Math.exp(-d / k); return -k * Math.log(e + 1e-9) - 0.012 * (Math.sin(x * 11 + y * 2.3) + Math.sin(z * 10 - y * 3.1 + 1)); };   // the last part: old wood is never round
  prims.forEach((q, id) => { if (q.v1 === undefined) return; for (let i = q.v0; i < q.v1; i++) {
    const j = i * 3, o = [B.pos[j], B.pos[j + 1], B.pos[j + 2]], w = q.along[Math.floor((i - q.v0) / q.ring)], f = 1 - smooth(q.reach * 0.6, q.reach * 0.92, w); if (f <= 0) continue;
    dist(...o); let other = 9; D.forEach((d, m) => { if (m !== id && d < other) other = d; }); if (other < -0.13) continue;
    let [x, y, z] = o; const c = Math.min(0, other * 0.5), h = 0.004; let gx = 0, gy = 1, gz = 0; for (let n = 0; n < 3; n++) { const v = F(x, y, z); gx = (F(x + h, y, z) - v) / h; gy = (F(x, y + h, z) - v) / h; gz = (F(x, y, z + h) - v) / h; const g2 = Math.max(0.2, gx * gx + gy * gy + gz * gz), m = clamp((v - c) / g2, -0.12, 0.12); x -= gx * m; y -= gy * m; z -= gz * m; }
    const gl = Math.hypot(gx, gy, gz) || 1; [x, y, z].forEach((v, m) => { B.pos[j + m] = lerp(o[m], v, f); }); const nx = lerp(B.nor[j], gx / gl, f), ny = lerp(B.nor[j + 1], gy / gl, f), nz = lerp(B.nor[j + 2], gz / gl, f), nl = Math.hypot(nx, ny, nz) || 1; B.nor[j] = nx / nl; B.nor[j + 1] = ny / nl; B.nor[j + 2] = nz / nl;
    const sh = (1 - 0.2 * smooth(0.12, -0.02, other) * f) * lerp(0.82, 1, smooth(ground - 0.05, ground + 0.5, y)); for (let m = 0; m < 3; m++) B.col[j + m] *= sh; } });   // darker in the crotches and where it meets the soil
}
function makeDecidGeo(seed, kind) { // kind 0 yard maple (broad, half its leaves left), 1 alder (one pale leader, nearly bare), 2 roadside maple reaching out over the road (local +x), nearly bare
  const r = mulberry32(seed), B = meshBuf(), L = meshBuf(), V = (x, y, z) => new THREE.Vector3(x, y, z), rn = (a) => (r() - 0.5) * a, cy = kind === 1 ? 8 : 8.5, wood = [], fine = P().tex >= 1024;
  const card = (p, d, size, q) => { // a twig growing on from the branch tip; q: 0/1 leafy, 2 nearly bare
    if (q === 2) size *= kind === 2 ? 1.45 : 1.2; const side = V(rn(1), rn(1), rn(1)).cross(d).normalize(), n = V(p.x * 0.5, Math.max(0.5, (p.y - cy) * 0.35 + 1.4), p.z * 0.5).normalize(), sh = 0.7 + r() * 0.45, u0 = q === 1 ? 0.5 : 0, v0 = q === 2 ? 0 : 0.5, hw = size * 0.5, base = L.pos.length / 3;
    for (const [s, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { L.pos.push(p.x + side.x * s * hw + d.x * h * size, p.y + side.y * s * hw + d.y * h * size, p.z + side.z * s * hw + d.z * h * size); L.nor.push(n.x, n.y, n.z); L.uv.push(u0 + (s * 0.5 + 0.5) * 0.496 + 0.002, v0 + h * 0.496 + 0.002); if (q === 2) L.col.push(sh * 0.96, sh * 0.9, sh * 0.78); else L.col.push(sh, sh, sh); }
    L.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const leafy = kind === 0 ? 0.62 : kind === 2 ? 0.07 : 0.0;
  const grow = (p0, dir, len, r0, r1, segs, sides, bend, o = {}) => { // walks a branch; bend(t) nudges the direction; returns its points and directions
    const pts = [p0.clone()], rad = [r0], dirs = [dir.clone().normalize()], d = dir.clone().normalize(), p = p0.clone();
    for (let i = 1; i <= segs; i++) { const t = i / segs; d.add(V(rn(o.wob || 0.22), rn((o.wob || 0.22) * 0.8), rn(o.wob || 0.22))); if (bend) d.add(bend(t)); d.normalize(); p.addScaledVector(d, len / segs); pts.push(p.clone()); rad.push(lerp(r0, r1, Math.pow(t, 0.8))); dirs.push(d.clone()); }
    const s = o.shade || 1, g = o.grey || 0, b0 = B.pos.length / 3; if (o.flare) { rad[0] *= 1.42; rad[1] *= 1.07; } if (o.root) rad[1] *= 1.16;   // root: swells where it leaves the wood below
    if (o.crotch) { const e = pts[pts.length - 1], q = rad[rad.length - 1], v = dirs[dirs.length - 1]; for (const [h, k] of [[0.1, 0.86], [0.2, 0.55], [0.25, 0.06]]) { pts.push(e.clone().addScaledVector(v, h)); rad.push(q * k); } }
    const [tp, tr] = o.weld ? fineRings(pts, rad, o.weld, o.step || 0.14) : [pts, rad];
    bufTube(B, tp, tr, sides, Math.max(1, Math.round(r0 * 6.28 / 1.1)), [s * (1 - 0.06 * g), s * (1 - 0.15 * g), s * (1 + 0.18 * g)]);   // grey: how far the moss has thinned out on the way up
    if (o.weld) { let w = 0; wood.push({ pts, rad, v0: b0, v1: B.pos.length / 3, ring: sides + 1, reach: o.weld, along: tp.map((q, i) => (w += i ? q.distanceTo(tp[i - 1]) : 0)) }); }
    return { pts, rad, dirs, at: (t) => { const f = t * segs, i = Math.min(segs - 1, Math.floor(f)), k = f - i; return { p: pts[i].clone().lerp(pts[i + 1], k), d: dirs[Math.min(segs, i + 1)], r: lerp(rad[i], rad[i + 1], k) }; } };
  };
  const fork = (d, ang, roll) => { const a = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0), s = a.cross(d).normalize().applyAxisAngle(d, roll); return d.clone().applyAxisAngle(s, ang).normalize(); };
  const roots = (k, n) => { const q = mulberry32(seed + 77); for (let i = 0; i < n; i++) { const a = (i + 0.5 * q()) / n * 6.283 + seed, c = Math.cos(a), z = Math.sin(a), l = k * (0.75 + 0.5 * q()), w = 0.25 * (q() - 0.5), at = (d, y) => V((c - z * w * d) * d * l, y * k, (z + c * w * d) * d * l), hi = 0.7 + 0.6 * q(), pts = [at(0.1, 0.8 * hi), at(0.29, 0.34 * hi), at(0.47, 0.1), at(0.68, -0.05), at(0.95, -0.3)], rad = [0.09, 0.15, 0.13, 0.1, 0.05].map((v) => v * k), b0 = B.pos.length / 3, [tp, tr] = fineRings(pts, rad, 9, 0.16 * k + 0.02); let u = 0;
    bufTube(B, tp, tr, 7, 1); wood.push({ pts, rad, v0: b0, v1: B.pos.length / 3, ring: 8, reach: 9, along: tp.map(() => u) }); } };   // roots that run out of the foot and go under
  const twigs = (b, n, size) => { for (let k = 0; k < n; k++) { const t = k === 0 ? 1 : 0.35 + 0.6 * r(), e = b.at(t); card(e.p, k === 0 ? e.d.clone() : fork(e.d, 0.5 + r() * 0.5, r() * 6.28), size * (0.8 + r() * 0.5), r() < leafy ? (r() < 0.5 ? 0 : 1) : 2); } };
  if (kind === 1) {
    const H = 14 + r() * 2, T = grow(V(0, -0.3, 0), V(rn(0.1), 1, rn(0.1)), H, 0.2, 0.03, 10, 9, () => V(0, 0.12, 0), { wob: 0.1, weld: 1.3 }), n = 30; roots(0.5, 6); weldWood(B, wood, 0.03, 0.1);
    for (let k = 0; k < n; k++) { const t = 0.2 + 0.78 * k / n, e = T.at(t), l = lerp(3.4, 1.0, Math.pow((t - 0.2) / 0.78, 1.2)) * (0.7 + r() * 0.5), a = k * 2.4 + rn(0.6), b = grow(e.p, V(Math.cos(a), 0.5 + t * 0.5, Math.sin(a)), l, Math.min(e.r * 0.5, 0.055), 0.012, 5, 4, () => V(0, 0.1, 0), { shade: 0.95, wob: 0.36 }); twigs(b, 2, 1.1); for (let q = 0; q < 2; q++) { const f = b.at(0.4 + 0.4 * q + r() * 0.15); twigs(grow(f.p, fork(f.d, 0.6 + r() * 0.3, r() * 6.28), l * 0.36, 0.014, 0.006, 2, 3, null, { shade: 0.85 }), 1, 1.0); } }
  } else {   // a stout foot that parts into stems; they sweep out and turn up, crooked all the way. By the road, the ones on that side (local +x) arch over it
    const road = kind === 2, T = grow(V(0, -0.45, 0), V(road ? 0.1 : rn(0.12), 1, rn(0.2)), road ? 2.2 + r() * 0.8 : 2.7 + r() * 0.8, road ? 0.46 : 0.4, road ? 0.35 : 0.3, 5, fine ? 16 : 12, null, { wob: 0.14, flare: true, crotch: true, grey: 0.15, weld: 9, step: fine ? 0.13 : 0.18 }), a0 = road ? rn(0.7) : r() * 6.28, low = P().tex < 1024;
    const L0 = road ? [[0.9, 0.1, 0.42, 11.6, 0.26, 1], [0.76, 2.3, 0.55, 9.8, 0.215, 0], [0.7, -2.0, 0.62, 9.4, 0.2, 0], [0.82, -0.75, 0.75, 10, 0.21, 1.5], [0.64, 0.95, 0.85, 8.6, 0.17, 1.3]] : [[0.95, 0.4, 0.2, 7.6, 0.21, 0], [0.86, 0, 0.72, 7.0, 0.17, 0], [0.8, 1.3, 0.85, 6.6, 0.16, 0], [0.9, 2.55, 0.7, 7.0, 0.17, 0], [0.76, 3.8, 0.9, 6.4, 0.155, 0], [0.84, 5.05, 0.78, 6.8, 0.165, 0]];
    for (const [t, a, o, l, r0, arch] of L0.slice(0, L0.length - (seed % 2 ? 0 : 1))) {
      const A = a0 + a + (road ? 0 : rn(0.4)), e = T.at(t); e.p.y -= 0.12; const L2 = l * (0.88 + r() * 0.24), n2 = road ? (low ? 7 : 9) : low ? 6 : 7, st = grow(e.p, V(Math.cos(A) * o, 1, Math.sin(A) * o), L2, r0, 0.022, 10, fine ? 12 : 9, (q) => V(arch * 0.075 * q, q < 0.35 ? (road ? 0.1 : 0.05) : arch ? -0.05 * arch * q : 0.05, 0), { wob: 0.34, grey: road ? 0.3 : 0.2, weld: 1.9, step: fine ? 0.13 : 0.18 });
      for (let k = 0; k < n2; k++) { const f = st.at(0.24 + 0.74 * (k + r() * 0.6) / n2), l2 = L2 * (road ? 0.4 - 0.24 * k / n2 : 0.46 - 0.24 * k / n2) * (0.7 + r() * 0.6), c = grow(f.p, fork(f.d, 0.5 + r() * 0.55, k * 2.4 + rn(0.9)), l2, Math.min(f.r * 0.55, 0.075), 0.014, 5, 5, (q) => V(0, 0.09 - 0.05 * arch * q, 0), { shade: 0.86, wob: 0.42, grey: road ? 0.7 : 0.55 });
        twigs(c, 2, 1.25); for (let j = 0; j < 3; j++) { const h = c.at(0.25 + 0.65 * (j + r() * 0.7) / 3), g = grow(h.p, fork(h.d, 0.5 + r() * 0.5, j * 2.4 + r()), l2 * (0.36 + r() * 0.24), 0.02, 0.007, 3, 3, () => V(0, 0.07, 0), { shade: 0.76, wob: 0.5, grey: 1 }); twigs(g, road ? 1 : 2, 1.2); } }
      twigs(st, 3, 1.35); }
    roots(1, 7); weldWood(B, wood, 0.055, 0.1);
  }
  return BGU.mergeGeometries([bufGeo(B), bufGeo(L)], true);
}
const DECID = { hi: [], imp: null, list: [], last: new THREE.Vector3(1e9, 0, 0) }, DECIDIMP = { key: 'dec', tile: [176, 224], W: 11.5, H: 11, cy: 9.2, rows: [0, 0.62, 1.2], cut: [0.16, 0.42], color: 0xffffff, looks: [0, 1, 2, 3, 4, 5, 6].map((k) => [k, 0]) };
function buildDecid() {
  const tex = mapleTex(), geos = [makeDecidGeo(101, 0), makeDecidGeo(202, 0), makeDecidGeo(303, 1), makeDecidGeo(404, 1), makeDecidGeo(505, 2), makeDecidGeo(616, 2), makeDecidGeo(727, 2)], low = P().tex < 1024;
  const moss = windify(wetMat({ tex: TEX.barkmoss, vcol: true, color: 0xe6ecdc, wetDark: 0.62, wetRough: 0.6, wetScale: 0.6, wetReflect: 0.05, normalScale: 1.3 }), 0.3), pale = windify(wetMat({ tex: TEX.bark, vcol: true, norm: 0.27, neutral: 0.6, wetDark: 0.7, wetRough: 0.6, wetScale: 0.6, wetReflect: 0.05, normalScale: 0.7 }), 0.3);
  const leaf = windify(foliageMat({ map: tex, vcol: true, fold: 2, sheen: 0.4, rough: 0.6, cut: 0.4, bias: 0.8, thin: 0.16, spread: 0.46, env: 1, bare: 'vMapUv.x < 0.5 && vMapUv.y < 0.5' }), 0.5), cap = low ? 26 : 60;
  DECID.tris = geos.map((g) => g.attributes.position.count / 3); DECID.maxD = low ? 52 : 115;
  DECID.hi = geos.map((g, k) => { const im = new THREE.InstancedMesh(g, [k === 2 || k === 3 ? pale : moss, leaf], cap); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; shadowCount(im, im.userData); scene.add(im); return im; });
  const it = bakeImpostors(DECIDIMP, geos, (k, unlit) => [unlit((k === 2 || k === 3 ? TEX.bark : TEX.barkmoss).map, false), unlit(tex, true)]), quad = new THREE.PlaneGeometry(2, 2);
  DECID.look = new THREE.InstancedBufferAttribute(new Float32Array(YARD_TREES.length), 1); DECID.look.setUsage(THREE.DynamicDrawUsage); quad.setAttribute('aLook', DECID.look);
  DECID.imp = new THREE.InstancedMesh(quad, impostorMat(it, DECIDIMP), YARD_TREES.length); DECID.imp.frustumCulled = false; DECID.imp.renderOrder = 1; DECID.imp.count = 0; scene.add(DECID.imp); DECID.impTex = it;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  YARD_TREES.forEach((t, i) => {
    const y = drawnHeight(t.x, t.z), v = t.kind === 0 ? i % 2 : t.kind === 2 ? 4 + (i % 3) : 2 + (i % 2); q.setFromAxisAngle(UP, t.kind === 2 ? Math.atan2(-t.lz, t.lx) + Math.sin(t.x * 3.7 + t.z) * 0.22 : (t.x * 7.3 + t.z) % 6.28);
    if (t.lean && t.kind !== 2) q.premultiply(q2.setFromAxisAngle(new THREE.Vector3(t.lz, 0, -t.lx).normalize(), t.lean));
    m.compose(new THREE.Vector3(t.x, y - 0.1, t.z), q, new THREE.Vector3(t.s, t.s, t.s)); DECID.list.push({ x: t.x, z: t.z, v, lx: t.kind === 2 ? t.lx : 0, lz: t.kind === 2 ? t.lz : 0, f: i % 2 ? 1 : -1, m: Float32Array.from(m.elements) });
    COLLIDERS.push({ x0: t.x - 0.4, x1: t.x + 0.4, z0: t.z - 0.4, z1: t.z + 0.4 });
  });
}
function updateDecid(force) {
  if (!DECID.imp) return false; const c = camera.position; if (!force && DECID.wn === WEDGE.n && c.distanceToSquared(DECID.last) < 16) return false; DECID.last.copy(c); DECID.wn = WEDGE.n;
  DECID.nf = DECID.hi.map(() => 0); const nh = DECID.hi.map(() => 0), near = [], far2 = DECID.maxD * DECID.maxD; let ni = 0;
  const far = (t, dx, dz) => { DECID.look.array[ni] = (t.lx || t.lz ? (-dz * t.lx + dx * t.lz >= 0 ? 1 : -1) : t.f) * (1 + t.v); DECID.imp.instanceMatrix.array.set(t.m, ni++ * 16); };   // the lean of a roadside maple shows on the side it really has from here
  for (const t of DECID.list) { const dx = t.x - c.x, dz = t.z - c.z, d2 = dx * dx + dz * dz; if (d2 < far2) near.push([d2, t, dx, dz]); else if (d2 < 1.96e6 && inWedge(dx, dz, 9)) far(t, dx, dz); }
  near.sort((a, b) => a[0] - b[0]);
  const hiL = [], back = []; for (const q of near) { const t = q[1], H = DECID.hi[t.v], k = nh[t.v]; if (k < H.instanceMatrix.count) { nh[t.v]++; if (inWedge(q[2], q[3], 9)) { hiL.push(q); H.instanceMatrix.array.set(t.m, DECID.nf[t.v]++ * 16); } else back.push(t); } else if (inWedge(q[2], q[3], 9)) far(t, q[2], q[3]); }
  const nf = DECID.nf, end = nf.slice(); for (const t of back) DECID.hi[t.v].instanceMatrix.array.set(t.m, end[t.v]++ * 16);
  DECID.far = ni; for (const [, t, dx, dz] of hiL) far(t, dx, dz); DECID.all = ni; ni = DECID.far;   // the near ones too, for the mirror pass only
  DECID.hi.forEach((H, k) => { H.count = H.userData.seen = nf[k]; H.userData.all = nh[k]; H.visible = nh[k] > 0; sendOnly(H.instanceMatrix, nh[k]); }); DECID.imp.count = ni; sendOnly(DECID.imp.instanceMatrix, DECID.all); sendOnly(DECID.look, DECID.all); return true;
}
// A bush is a small thicket, not a dome: upright stems in the middle, and round them, at uneven distances, stems that arch over and hang down to the ground, so there is no cut edge anywhere.
// salal is low and spills outward; the garden shrubs (kind: which quarter of the garden sheet) stand up and stay full
const salalGeo = (n = 14, seed = 7) => clumpGeo(n, seed, { u: 0.256, v: 0.506, len: [0.8, 0.84, 0.3], d: [0.08, 0.3], t: [0.14, 0.34], bend: [0.32, 0.62], w: 0.36, lift: 0.10 });
const makeShrubGeo = (kind = 0, seed = 99, n = 11) => clumpGeo(n, seed, { u: (kind % 2) * 0.5 + 0.006, v: kind < 2 ? 0.506 : 0.006, len: [kind === 3 ? 0.86 : 0.98, kind === 3 ? 0.84 : 0.96, 0.32], d: [0.05, 0.22], t: [0.08, 0.26], bend: [0.2, 0.46], w: 0.36, lift: [0.08, 0.08, 0.1, 0.16][kind] });
function clumpGeo(n, seed, o) {
  const b = meshBuf(), r = mulberry32(seed), core = Math.max(3, Math.round(n * 0.28)), rows = 4;
  for (let k = 0; k < n; k++) {
    const mid = k < core, a = mid ? k / core * 3.14 + r() * 0.5 : (k - core + r() * 0.7) / (n - core) * 6.283, e = mid ? 0 : (k % 2 ? 0.15 : 0.5) + 0.36 * r(), lob = 0.82 + 0.3 * Math.sin(a * 2 + 0.7) + 0.12 * Math.sin(a * 3 + 2), d0 = mid ? (r() - 0.5) * 0.26 : (o.d[0] + o.d[1] * e) * lob, len = mid ? o.len[0] + 0.22 * r() : (o.len[1] - o.len[2] * e) * (0.82 + 0.3 * r()), w = (mid ? o.w + 0.06 : o.w) * (0.85 + 0.35 * r()), yaw = a + (mid ? 0 : (r() - 0.5) * 0.7);
    const t0 = mid ? (r() - 0.5) * 0.16 : o.t[0] + o.t[1] * e, bend = mid ? 0.14 : o.bend[0] + o.bend[1] * e, ca = Math.cos(yaw), sa = Math.sin(yaw), bx = Math.cos(a) * d0, bz = Math.sin(a) * d0, base = b.pos.length / 3, fl = r() < 0.5, lift = mid ? o.lift * 0.4 : o.lift + 0.1 * r(); let ou = 0, y = -0.13;
    for (let i = 0; i < rows; i++) { const v = i / (rows - 1); if (i) { const th = t0 + bend * (v - 0.5 / (rows - 1)); ou += Math.sin(th) * len / (rows - 1); y += Math.cos(th) * len / (rows - 1); }
      for (const q of [-1, 0, 1]) { const back = q * q * 0.13 * (0.4 + v), x = bx + ca * (ou - back) - sa * q * w, z = bz + sa * (ou - back) + ca * q * w, Y = y - q * q * 0.06 * v, nl = Math.hypot(x, 0.35 + Y, z), sh = lerp(0.36, 1.05, Math.pow(clamp((Y + 0.1) / 0.62, 0, 1), 0.8)) * (0.9 + 0.1 * r()), u = fl ? 1 - (q * 0.5 + 0.5) : q * 0.5 + 0.5; b.pos.push(x, Y, z); b.nor.push(x / nl, (0.35 + Y) / nl, z / nl); b.uv.push(o.u + u * 0.488, o.v + (lift + (1 - lift) * v) * 0.488); b.col.push(sh, sh, sh); } }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < 2; i++) { const c = base + j * 3 + i; b.idx.push(c, c + 1, c + 3, c + 3, c + 1, c + 4); }
  }
  return bufGeo(b);
}
function thicketTex() { // assets/tex/thicket: bare canes, or a drawn stand-in
  if (SCAN.thicket) return SCAN.thicket; const c = mkCanvas(256), g = c.getContext('2d'), r = mulberry32(61); g.clearRect(0, 0, 256, 256); g.lineCap = 'round';
  for (let i = 0; i < 60; i++) { let x = 128 + (r() - 0.5) * 130, y = 256, a = -1.57 + (x - 128) / 150 + (r() - 0.5) * 0.7; for (let k = 0; k < 9; k++) { const x1 = x + Math.cos(a) * 24 * (0.6 + r() * 0.5), y1 = y + Math.sin(a) * 24 * (0.6 + r() * 0.5), s = 40 + k * 7 + r() * 26; g.strokeStyle = `rgb(${s * 1.25 | 0},${s * 0.8 | 0},${s * 0.62 | 0})`; g.lineWidth = Math.max(0.9, 2.6 - k * 0.24); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); if (k > 2) { const b = a + (r() < 0.5 ? 0.8 : -0.8); g.lineTo(x1 + Math.cos(b) * 13, y1 + Math.sin(b) * 13); } g.stroke(); x = x1; y = y1; a += (r() - 0.5) * 0.4; } }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function bushTex() { // assets/tex/bush, or four drawn stand-ins
  if (SCAN.bush) return SCAN.bush; const c = mkCanvas(512), g = c.getContext('2d'), im = makeShrubTex().image; g.clearRect(0, 0, 512, 512);
  [null, 'rgba(90,96,50,0.35)', 'rgba(150,30,20,0.6)', 'rgba(130,96,60,0.5)'].forEach((q, i) => { const x = (i % 2) * 256, y = (i >> 1) * 256; g.drawImage(im, x, y); if (q) { g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = q; g.fillRect(x, y, 256, 256); g.restore(); } });
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function underTex() { // assets/tex/under: fern frond (left quarter), salal sprig, dead weeds, two grass tufts
  if (SCAN.under) return SCAN.under;
  const c = mkCanvas(1024), g = c.getContext('2d'), r = mulberry32(88); g.clearRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { const t = i / 59, y = 980 - 950 * t, w = 118 * Math.sin(Math.min(1, t * 3 + 0.2) * 1.57) * (1 - t * 0.9); g.fillStyle = `rgb(${40 + r() * 20 | 0},${66 + r() * 24 | 0},${28 + r() * 10 | 0})`; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, y - 6); g.lineTo(128 + s * w, y - w * 0.4); g.lineTo(128, y + 7); g.fill(); } }
  g.drawImage(makeShrubTex().image, 256, 0, 512, 512);
  for (const [x0, w, dry] of [[256, 384, 0.2], [640, 384, 0.6], [768, 256, 1]]) for (let i = 0; i < 90; i++) { const top = dry === 1 ? 512 : 1024, x = x0 + w * (0.3 + r() * 0.4), h = 200 + r() * 280, lean = (r() - 0.5) * w * 0.6; g.strokeStyle = r() < dry ? `rgb(${110 + r() * 40 | 0},${92 + r() * 30 | 0},56)` : `rgb(${60 + r() * 26 | 0},${82 + r() * 24 | 0},36)`; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + lean * 0.3, top - h * 0.6, clamp(x + lean, x0 + 4, x0 + w - 4), top - h); g.stroke(); }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeShrubTex() {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(3131); g.clearRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = S * 0.5 + (r() - 0.5) * S * 0.9 * Math.sqrt(r()), y = S * (0.15 + r() * 0.85), w = 6 + r() * 8, a = r() * 6.28;
    const k = 0.6 + r() * 0.6; g.fillStyle = `rgb(${28 * k | 0},${52 * k | 0},${30 * k | 0})`; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, w, w * 0.42, 0, 0, 7); g.fill(); g.restore(); }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// Photographs on loose shapes: every triangle takes its picture from the side it faces, in metres, so nothing is stretched. n: 0 round .. 1 faceted
function boxMapped(g0, tile = 1.2, facet = 0) {
  const g1 = BGU.mergeVertices(new THREE.BufferGeometry().setAttribute('position', g0.attributes.position.clone()), 1e-3); if (g0.index && !g1.index) g1.setIndex(g0.index); g1.computeVertexNormals(); const g = g1.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) { a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1); c.fromBufferAttribute(p, t + 2); b.sub(a); c.sub(a); b.cross(c).normalize(); const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z), k = ay > ax * 0.9 && ay > az * 0.9 ? 1 : ax > az ? 0 : 2;
    for (let i = t; i < t + 3; i++) { uv[i * 2] = (k === 0 ? p.getZ(i) : p.getX(i)) / tile; uv[i * 2 + 1] = (k === 1 ? p.getZ(i) : p.getY(i)) / tile; if (facet) { c.fromBufferAttribute(n, i).lerp(b, facet).normalize(); n.setXYZ(i, c.x, c.y, c.z); } } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const BEACH_CLEAR = [];   // built ground on the shore: no loose boulders or driftwood here { x0, x1, z0, z1 }
const beachFree = (t) => !BEACH_CLEAR.some((b) => t.x > b.x0 && t.x < b.x1 && t.z > b.z0 && t.z < b.z1);
function makeRockGeo(seed, detail = 2) {   // a boulder: a few flat breaks, worn round between them, half sunk in the beach
  const g0 = new THREE.IcosahedronGeometry(1, detail), p = g0.attributes.position, v = new THREE.Vector3(), r = mulberry32(Math.round(seed * 97)), cuts = Array.from({ length: 7 }, () => { const a = r() * 6.28, y = r() * 1.5 - 0.6, d = new THREE.Vector3(Math.cos(a), y, Math.sin(a)).normalize(); return [d, 0.66 + r() * 0.24]; });
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = vnoise(v.x * 1.7 + seed, v.y * 1.7 + v.z * 1.3 + seed * 2, seed) * 0.34 + vnoise(v.x * 4 + seed, v.z * 4 + v.y * 3, seed + 5) * 0.12, q = v.clone(); let l = 0.86 + n * 0.9; for (const [d, h] of cuts) { const e = q.dot(d) * l; if (e > h) l *= lerp(1, h / e, 0.86); } v.multiplyScalar(l); v.y *= 0.68; p.setXYZ(i, v.x, v.y, v.z); }
  const g = boxMapped(g0, 1.15, 0.3), n = g.attributes.normal, q = g.attributes.position, col = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) { const up = smooth(0.45, 0.9, n.getY(i)) * smooth(0.35, 0.6, vnoise(q.getX(i) * 2.3 + seed, q.getZ(i) * 2.3, seed)), lo = smooth(-0.3, 0.25, q.getY(i)); col[i * 3] = lerp(0.95, 0.72, up) * lerp(0.55, 1, lo); col[i * 3 + 1] = lerp(0.94, 0.86, up) * lerp(0.56, 1, lo); col[i * 3 + 2] = lerp(0.91, 0.5, up) * lerp(0.54, 1, lo); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// A log lying along x, one unit long and one thick, for stretching to size: out of round, a little bent, ends sawn, snapped or worn round by the sea
function makeLogGeo(seed, { sides = 14, rings = 7, worn = 0, taper = 0.24, bend = 0.5, rep = [3, 5], end = [1.5, 1.2, 0.9], moss = 0 } = {}) {
  const b = meshBuf(), r = mulberry32(seed), ph = r() * 6, ax = (t) => [Math.sin(t * 3.1 + ph) * bend * 0.5, Math.cos(t * 2.3 + ph) * bend * 0.35], row = (t, k, q) => { const a = k / sides * 6.28318, [oy, oz] = ax(t), m = q * (1 + 0.06 * Math.sin(a * 3 + ph) + 0.05 * Math.sin(a * 5 + t * 7 + ph * 2) + 0.04 * Math.sin(a * 2 - t * 11)); return [t - 0.5, oy + Math.cos(a) * m, oz + Math.sin(a) * m]; };
  for (let i = 0; i <= rings; i++) { const t = i / rings, e = worn ? Math.min(1, 0.55 + 0.45 * Math.sqrt(Math.min(1, Math.min(t, 1 - t) / 0.06))) : 1, q = (1 - taper * t) * e; for (let k = 0; k <= sides; k++) { const v = row(t, k === sides ? 0 : k, q); b.pos.push(...v); const a = k / sides * 6.28318; b.nor.push(0, Math.cos(a), Math.sin(a)); b.uv.push(k / sides * rep[0], t * rep[1]); const up = Math.max(0, Math.cos(a)), s = 0.62 + 0.42 * up; b.col.push(s * lerp(1, 0.8, moss * up), s * lerp(1, 1.12, moss * up), s * lerp(0.96, 0.6, moss * up)); }
    if (i) for (let k = 0; k < sides; k++) { const p = (i - 1) * (sides + 1) + k, d = p + sides + 1; b.idx.push(p, p + 1, d, p + 1, d + 1, d); } }
  for (const s of [0, 1]) { const e = worn ? 0.55 : 1, q = (1 - taper * s) * e, c0 = b.pos.length / 3, [oy, oz] = ax(s), nx = s ? 1 : -1; b.pos.push(s - 0.5 + nx * 0.004, oy, oz); b.nor.push(nx, 0, 0); b.uv.push(0.5, 0.5); b.col.push(end[0] * 0.62, end[1] * 0.62, end[2] * 0.62);
    for (let k = 0; k <= sides; k++) { const v = row(s, k === sides ? 0 : k, q), a = k / sides * 6.28318, j = worn ? 0 : 0.003 * Math.sin(k * 5.1 + ph); b.pos.push(v[0] + j, v[1], v[2]); b.nor.push(nx, 0, 0); b.uv.push(0.5 + Math.cos(a) * 0.16, 0.5 + Math.sin(a) * 0.16); const w = 0.9; b.col.push(end[0] * w, end[1] * w, end[2] * w); if (k) s ? b.idx.push(c0, c0 + k, c0 + k + 1) : b.idx.push(c0, c0 + k + 1, c0 + k); } }
  return bufGeo(b);
}
function buildGreenery() {
  // deciduous trees: yard trees plus alders along the water and road edges
  const r = mulberry32(2468);
  for (let z = -480; z < 420; z += 9) { if (r() < 0.45) continue; const x = shoreX(z) - 14 - r() * 18; if (occDiskFree(x, z, 3)) { YARD_TREES.push({ x, z, s: 0.7 + r() * 0.5, kind: 1 }); occDisk(x, z, 3, 5); } }
  for (const rd of ROADS) { if (!['hwy', 'rural'].includes(rd.spec.style) || rd.spec.late) continue; for (let i = 0; i < rd.S.length; i += 6) { if (r() < 0.55) continue; const q = rd.S[i], sd = r() < 0.5 ? 1 : -1, off = rd.spec.half + 5.5 + r() * 4; const x = q.x - q.tz * sd * off, z = q.z + q.tx * sd * off; if (occDiskFree(x, z, 3) && coreMask(x, z) < 0.3) { YARD_TREES.push({ x, z, s: 0.75 + r() * 0.5, kind: r() < 0.7 ? 1 : 0 }); occDisk(x, z, 3, 5); } } }
  YARD_TREES.push(...SCHOOL.trees); for (const t of SCHOOL.trees) occDisk(t.x, t.z, 1.2, 2);   // last, so that every other tree keeps its shape
  coastDress();   // the coast road across the water, after everything in town
  buildDecid();
  // garden shrubs: rhododendrons and box mostly, a burning bush gone red here and there, hydrangeas dried on the stem
  const shrubMat = windify(foliageMat({ map: bushTex(), vcol: true, fold: 2, sheen: 0.2, rough: 0.64, cut: 0.4, bias: 0.7, thin: 0.22, spread: 0.5 }), 0.3), kindOf = (t) => { const h = Math.abs(Math.sin(t.x * 12.9 + t.z * 4.7)); return h > 0.9 ? 2 : h > 0.76 ? 3 : h > 0.4 ? 0 : 1; }, near = P().tex < 1024 ? 170 : 320;
  { let moved = 0; const near = RAMPS.filter((o) => o.hx !== undefined); for (const t of SHRUBS) { // nothing grows through the steps or round a power pole: it stands beside them
    const R0 = 0.42 * t.s; for (let n = 0; n < 3; n++) { const o = near.find((q) => Math.abs(q.cx - t.x) < 9 && Math.abs(q.cz - t.z) < 9 && inObb(q, t.x, t.z, R0)), p = !o && POLES.find((q) => Math.hypot(q.x - t.x, q.z - t.z) < R0 + 0.3); if (!o && !p) break; moved++;
      if (o) { const c = Math.cos(o.ry), q = Math.sin(o.ry), lx = (t.x - o.cx) * c - (t.z - o.cz) * q, k = (lx < 0 ? -1 : 1) * (o.hx + R0 + 0.06) - lx; t.x += c * k; t.z -= q * k; } else { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1, k = (R0 + 0.36) / d; t.x = p.x + dx * k; t.z = p.z + dz * k; } } }
    SHRUBS.moved = moved; }
  for (let kd = 0; kd < 4; kd++) [0, 1].forEach((gi) => { const L = SHRUBS.filter((t, i) => i % 2 === gi && kindOf(t) === kd); if (L.length) instanced(makeShrubGeo(kd, 41 + kd * 7 + gi, 11 + gi * 2), shrubMat, L, (t, m) => m.compose(new THREE.Vector3(t.x, drawnHeight(t.x, t.z) - 0.05, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.x * 3.1 % 6.28), new THREE.Vector3(t.s, t.s * (0.85 + 0.3 * Math.abs(Math.sin(t.z * 5.1))), t.s)),
    { tint: (t) => { const h = Math.abs(Math.sin(t.x * 7.3 + t.z * 9.1)); return new THREE.Color().setRGB(1.25 + 0.3 * h, 1.3 + 0.2 * Math.abs(Math.sin(t.z * 3.3)), 1.15 + 0.2 * h); }, far: near, shadow: true }); });
  // shoreline rocks: boulders at the bluff toe, riprap at the cannery point and the breakwater
  const rocks = [];
  for (let z = -900; z < 700; z += 2.4) {
    const sx = shoreX(z), rr2 = mulberry32(Math.floor(z * 13 + 7));
    const n = 1 + Math.floor(rr2() * 3);
    for (let k = 0; k < n; k++) { const s = -4 + rr2() * 9; const x = sx + s; const sc = 0.4 + rr2() * 1.3 + (z > -70 && z < 30 ? 0.6 : 0); rocks.push({ x, z: z + rr2() * 2, s: sc, rot: rr2() * 6.28 }); }
  }
  for (let t = 0; t < 1; t += 0.012) { const z = lerp(150, 190, t), x = lerp(shoreX(150) + 4, 250, t) + Math.sin(t * 9) * 2; for (let k = 0; k < 3; k++) rocks.push({ x: x + (r() - 0.5) * 5, z: z + (r() - 0.5) * 4, s: 0.9 + r() * 1.2, rot: r() * 6 }); }
  const rockMat = wetMat({ tex: TEX.rock, vcol: true, color: SCAN.rock ? 0xe6e2d8 : 0x6a6a66, wetDark: 0.55, wetRough: 0.56, wetScale: 1.0, normalScale: 1.5, envI: 0.6 });
  const rockGeos = [1.3, 4.7, 9.1].map((s) => makeRockGeo(s, P().tex < 1024 ? 2 : 4)), rockLow = [1.3, 4.7, 9.1].map((s) => makeRockGeo(s, 1));
  rockGeos.forEach((g, gi) => instanced(g, rockMat, rocks.filter((t, i) => i % 3 === gi && beachFree(t)), (t, m) => m.compose(new THREE.Vector3(t.x, drawnHeight(t.x, t.z) - t.s * 0.25, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.rot, 0)), new THREE.Vector3(t.s * 1.3, t.s, t.s)), { shadow: true, far: 700, lod: rockLow[gi], lodAt: 45, chunk: 14000, tint: (t) => new THREE.Color().setScalar(underShade(t.x, t.z, drawnHeight(t.x, t.z))) }));
  buildShore(rocks); buildBank();
}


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
function makeDecidGeo(seed, kind) { // kind 0 yard maple (broad, half its leaves left), 1 alder (one pale leader, nearly bare), 2 roadside maple reaching out over the road (local +x), nearly bare
  const r = mulberry32(seed), B = meshBuf(), L = meshBuf(), V = (x, y, z) => new THREE.Vector3(x, y, z), rn = (a) => (r() - 0.5) * a, cy = kind === 1 ? 8 : 8.5;
  const card = (p, d, size, q) => { // a twig growing on from the branch tip; q: 0/1 leafy, 2 nearly bare
    const side = V(rn(1), rn(1), rn(1)).cross(d).normalize(), n = V(p.x * 0.5, Math.max(0.5, (p.y - cy) * 0.35 + 1.4), p.z * 0.5).normalize(), sh = 0.7 + r() * 0.45, u0 = q === 1 ? 0.5 : 0, v0 = q === 2 ? 0 : 0.5, hw = size * 0.5, base = L.pos.length / 3;
    for (const [s, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { L.pos.push(p.x + side.x * s * hw + d.x * h * size, p.y + side.y * s * hw + d.y * h * size, p.z + side.z * s * hw + d.z * h * size); L.nor.push(n.x, n.y, n.z); L.uv.push(u0 + (s * 0.5 + 0.5) * 0.496 + 0.002, v0 + h * 0.496 + 0.002); L.col.push(sh, sh, sh); }
    L.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const leafy = kind === 0 ? 0.62 : kind === 2 ? 0.26 : 0.0;
  const grow = (p0, dir, len, r0, r1, segs, sides, bend, o = {}) => { // walks a branch; bend(t) nudges the direction; returns its points and directions
    const pts = [p0.clone()], rad = [r0], dirs = [dir.clone().normalize()], d = dir.clone().normalize(), p = p0.clone();
    for (let i = 1; i <= segs; i++) { const t = i / segs; d.add(V(rn(o.wob || 0.22), rn((o.wob || 0.22) * 0.8), rn(o.wob || 0.22))); if (bend) d.add(bend(t)); d.normalize(); p.addScaledVector(d, len / segs); pts.push(p.clone()); rad.push(lerp(r0, r1, Math.pow(t, 0.8))); dirs.push(d.clone()); }
    const s = o.shade || 1; bufTube(B, pts, rad, sides, Math.max(1, Math.round(r0 * 6.28 / 1.1)), [s, s, s]); return { pts, rad, dirs, at: (t) => { const f = t * segs, i = Math.min(segs - 1, Math.floor(f)), k = f - i; return { p: pts[i].clone().lerp(pts[i + 1], k), d: dirs[Math.min(segs, i + 1)], r: lerp(rad[i], rad[i + 1], k) }; } };
  };
  const fork = (d, ang, roll) => { const a = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0), s = a.cross(d).normalize().applyAxisAngle(d, roll); return d.clone().applyAxisAngle(s, ang).normalize(); };
  const twigs = (b, n, size) => { for (let k = 0; k < n; k++) { const t = k === 0 ? 1 : 0.35 + 0.6 * r(), e = b.at(t); card(e.p, k === 0 ? e.d.clone() : fork(e.d, 0.5 + r() * 0.5, r() * 6.28), size * (0.8 + r() * 0.5), r() < leafy ? (r() < 0.5 ? 0 : 1) : 2); } };
  const limb = (p, d, len, r0, up, n2 = 5) => { // a main limb with its side branches
    const b = grow(p, d, len, r0, 0.035, 6, 6, up);
    for (let k = 0; k < n2; k++) { const e = b.at(0.28 + 0.72 * (k + r() * 0.6) / n2), l2 = len * (0.5 - 0.26 * (k / n2)) * (0.8 + r() * 0.5), c = grow(e.p, fork(e.d, 0.55 + r() * 0.45, k * 2.4 + rn(0.8)), l2, Math.min(e.r * 0.62, 0.07), 0.016, 4, 4, () => V(0, kind === 2 ? 0.02 : 0.05, 0), { shade: 0.9 });
      twigs(c, 2, 1.2); for (let q = 0; q < 3; q++) { const f = c.at(0.3 + 0.6 * (q + r() * 0.7) / 3), g = grow(f.p, fork(f.d, 0.5 + r() * 0.5, q * 2.4 + r()), l2 * (0.34 + r() * 0.2), 0.016, 0.006, 2, 3, null, { shade: 0.8 }); twigs(g, 2, 1.15); } }
    twigs(b, 2, 1.3); };
  if (kind === 1) {
    const H = 14 + r() * 2, T = grow(V(0, -0.3, 0), V(rn(0.1), 1, rn(0.1)), H, 0.2, 0.03, 10, 8, () => V(0, 0.12, 0), { wob: 0.1 }), n = 24;
    for (let k = 0; k < n; k++) { const t = 0.24 + 0.74 * k / n, e = T.at(t), l = lerp(3.4, 1.0, Math.pow((t - 0.24) / 0.74, 1.2)) * (0.7 + r() * 0.5), a = k * 2.4 + rn(0.6), b = grow(e.p, V(Math.cos(a), 0.5 + t * 0.5, Math.sin(a)), l, Math.min(e.r * 0.5, 0.055), 0.012, 4, 4, () => V(0, 0.09, 0), { shade: 0.95 }); twigs(b, 2, 1.1); for (let q = 0; q < 2; q++) { const f = b.at(0.4 + 0.4 * q + r() * 0.15); twigs(grow(f.p, fork(f.d, 0.6 + r() * 0.3, r() * 6.28), l * 0.36, 0.014, 0.006, 2, 3, null, { shade: 0.85 }), 1, 1.0); } }
  } else if (kind === 0) {
    const T = grow(V(0, -0.35, 0), V(rn(0.12), 1, rn(0.12)), 3.3 + r() * 0.9, 0.4, 0.27, 5, 9, null, { wob: 0.1 }); T.rad[0] = 0.55; const n = 4 + (r() < 0.5 ? 1 : 0), a0 = r() * 6.28;
    for (let k = 0; k < n; k++) { const e = T.at(k === 0 ? 1 : 0.72 + 0.28 * r()), a = a0 + k * 6.283 / n + rn(0.5), o = k === 0 ? 0.22 : 0.75; limb(e.p, V(Math.cos(a) * o, 0.85, Math.sin(a) * o), (k === 0 ? 7.2 : 6.2) * (0.85 + r() * 0.3), k === 0 ? 0.2 : 0.16, (t) => V(0, 0.07, 0), 5); }
  } else {
    const T = grow(V(0, -0.4, 0), V(0.14, 1, rn(0.12)), 9.5 + r() * 2, 0.36, 0.17, 8, 9, (t) => V(0.05, 0, 0), { wob: 0.12 });
    for (const [t, ox, oy, l] of [[0.42, 0.95, 0.55, 7.2], [0.55, -0.55, 0.8, 5.0], [0.66, 0.9, 0.75, 8.2], [0.78, 0.4, 0.9, 6.2], [0.9, 0.9, 0.85, 8.0], [1, 0.35, 1, 6.6]]) { const e = T.at(t); limb(e.p, V(ox, oy, rn(1.1)), l * (0.85 + r() * 0.3), Math.min(e.r * 0.72, 0.17), (q) => V(ox > 0 ? 0.05 : 0, q < 0.4 ? 0.04 : -0.05, 0), 5); }
  }
  return BGU.mergeGeometries([bufGeo(B), bufGeo(L)], true);
}
const DECID = { hi: [], imp: null, list: [], last: new THREE.Vector3(1e9, 0, 0) }, DECIDIMP = { key: 'dec', tile: [176, 224], W: 11.5, H: 11, cy: 9.2, rows: [0, 0.62, 1.2], cut: [0.16, 0.42], color: 0xffffff, looks: [0, 1, 2, 3, 4, 5, 6].map((k) => [k, 0]) };
function buildDecid() {
  const tex = mapleTex(), geos = [makeDecidGeo(101, 0), makeDecidGeo(202, 0), makeDecidGeo(303, 1), makeDecidGeo(404, 1), makeDecidGeo(505, 2), makeDecidGeo(616, 2), makeDecidGeo(727, 2)], low = P().tex < 1024;
  const moss = windify(wetMat({ tex: TEX.barkmoss, vcol: true, color: 0xb4b8a8, wetDark: 0.62, wetRough: 0.6, wetScale: 0.6, wetReflect: 0.05, normalScale: 1.3 }), 0.3), pale = windify(wetMat({ tex: TEX.bark, vcol: true, color: 0xfff4e6, wetDark: 0.7, wetRough: 0.6, wetScale: 0.6, wetReflect: 0.05, normalScale: 0.7 }), 0.3);
  const leaf = windify(foliageMat({ map: tex, vcol: true, fold: 2, sheen: 0.4, rough: 0.6, cut: 0.4, bias: 0.8, thin: 0.16, spread: 0.46, env: 1 }), 0.5), cap = low ? 26 : 60;
  DECID.tris = geos.map((g) => g.attributes.position.count / 3); DECID.maxD = low ? 62 : 115;
  DECID.hi = geos.map((g, k) => { const im = new THREE.InstancedMesh(g, [k === 2 || k === 3 ? pale : moss, leaf], cap); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im); return im; });
  const it = bakeImpostors(DECIDIMP, geos, (k, unlit) => [unlit((k === 2 || k === 3 ? TEX.bark : TEX.barkmoss).map, false), unlit(tex, true)]), quad = new THREE.PlaneGeometry(2, 2);
  DECID.look = new THREE.InstancedBufferAttribute(new Float32Array(YARD_TREES.length), 1); DECID.look.setUsage(THREE.DynamicDrawUsage); quad.setAttribute('aLook', DECID.look);
  DECID.imp = new THREE.InstancedMesh(quad, impostorMat(it, DECIDIMP), YARD_TREES.length); DECID.imp.frustumCulled = false; DECID.imp.count = 0; scene.add(DECID.imp); DECID.impTex = it;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  YARD_TREES.forEach((t, i) => {
    const y = terrainHeight(t.x, t.z), v = t.kind === 0 ? i % 2 : t.kind === 2 ? 4 + (i % 3) : 2 + (i % 2); q.setFromAxisAngle(UP, t.kind === 2 ? Math.atan2(-t.lz, t.lx) + Math.sin(t.x * 3.7 + t.z) * 0.22 : (t.x * 7.3 + t.z) % 6.28);
    if (t.lean && t.kind !== 2) q.premultiply(q2.setFromAxisAngle(new THREE.Vector3(t.lz, 0, -t.lx).normalize(), t.lean));
    m.compose(new THREE.Vector3(t.x, y - 0.1, t.z), q, new THREE.Vector3(t.s, t.s, t.s)); DECID.list.push({ x: t.x, z: t.z, v, lx: t.kind === 2 ? t.lx : 0, lz: t.kind === 2 ? t.lz : 0, f: i % 2 ? 1 : -1, m: Float32Array.from(m.elements) });
    COLLIDERS.push({ x0: t.x - 0.4, x1: t.x + 0.4, z0: t.z - 0.4, z1: t.z + 0.4 });
  });
}
function updateDecid(force) {
  if (!DECID.imp) return; const c = camera.position; if (!force && c.distanceToSquared(DECID.last) < 16) return; DECID.last.copy(c);
  const nh = DECID.hi.map(() => 0), near = [], far2 = DECID.maxD * DECID.maxD; let ni = 0;
  const far = (t, dx, dz) => { DECID.look.array[ni] = (t.lx || t.lz ? (-dz * t.lx + dx * t.lz >= 0 ? 1 : -1) : t.f) * (1 + t.v); DECID.imp.instanceMatrix.array.set(t.m, ni++ * 16); };   // the lean of a roadside maple shows on the side it really has from here
  for (const t of DECID.list) { const dx = t.x - c.x, dz = t.z - c.z, d2 = dx * dx + dz * dz; if (d2 < far2) near.push([d2, t, dx, dz]); else if (d2 < 1.96e6) far(t, dx, dz); }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, t, dx, dz] of near) { const H = DECID.hi[t.v]; if (nh[t.v] < H.instanceMatrix.count) H.instanceMatrix.array.set(t.m, nh[t.v]++ * 16); else far(t, dx, dz); }
  DECID.hi.forEach((H, k) => { H.count = nh[k]; H.instanceMatrix.needsUpdate = true; }); DECID.imp.count = ni; DECID.imp.instanceMatrix.needsUpdate = true; DECID.look.needsUpdate = true;
}
function makeShrubGeo(seed = 99, n = 9) { // a dome of leafy sprigs: an upright heart, the outer ones leaning out to the ground
  const b = meshBuf(), r = mulberry32(seed);
  for (let k = 0; k < n; k++) { const a = k * 2.4 + r(), out = k < 3 ? 0.12 : 0.42 + r() * 0.2, lean = k < 3 ? 0.12 : 0.55 + r() * 0.35, w = 0.62 + r() * 0.2, h = 0.95 + r() * 0.35, ca = Math.cos(a), sa = Math.sin(a), base = b.pos.length / 3;
    for (const [s, v] of [[-1, 0], [1, 0], [-1, 0.5], [1, 0.5], [-1, 1], [1, 1]]) { const rr2 = out * 0.5 + Math.sin(lean) * h * v + 0.1 * v * v, y = Math.cos(lean) * h * v - 0.05 - 0.12 * v * v * lean, sg = s * w * (0.8 + 0.2 * v), x = ca * rr2 - sa * sg, z = sa * rr2 + ca * sg, sh = lerp(0.42, 1.05, v); b.pos.push(x, y, z); const nl = Math.hypot(x, 0.8, z); b.nor.push(x / nl, 0.8 / nl, z / nl); b.uv.push(0.25 + (s * 0.5 + 0.5) * 0.5, 0.502 + v * 0.496); b.col.push(sh, sh, sh); }
    b.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3, base + 2, base + 3, base + 4, base + 4, base + 3, base + 5); }
  return bufGeo(b);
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
function makeRockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 1.7 + seed, v.y * 1.7 + seed * 2, seed) * 0.5 + vnoise(v.x * 4 + seed, v.z * 4, seed + 5) * 0.18; v.multiplyScalar(0.72 + n); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const up = g.attributes.normal.getY(i), m = smooth(0.35, 0.85, up); col[i * 3] = lerp(0.62, 0.42, m); col[i * 3 + 1] = lerp(0.6, 0.52, m); col[i * 3 + 2] = lerp(0.56, 0.36, m); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
function instanced(geo, mat, list, mk, { shadow = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const m = new THREE.Matrix4();
  list.forEach((it, i) => { mk(it, m); im.setMatrixAt(i, m); }); im.count = list.length; im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
}
function buildGreenery() {
  // deciduous trees: yard trees plus alders along the water and road edges
  const r = mulberry32(2468);
  for (let z = -480; z < 420; z += 9) { if (r() < 0.45) continue; const x = shoreX(z) - 14 - r() * 18; if (occDiskFree(x, z, 3)) { YARD_TREES.push({ x, z, s: 0.7 + r() * 0.5, kind: 1 }); occDisk(x, z, 3, 5); } }
  for (const rd of ROADS) { if (!['hwy', 'rural'].includes(rd.spec.style)) continue; for (let i = 0; i < rd.S.length; i += 6) { if (r() < 0.55) continue; const q = rd.S[i], sd = r() < 0.5 ? 1 : -1, off = rd.spec.half + 5.5 + r() * 4; const x = q.x - q.tz * sd * off, z = q.z + q.tx * sd * off; if (occDiskFree(x, z, 3) && coreMask(x, z) < 0.3) { YARD_TREES.push({ x, z, s: 0.75 + r() * 0.5, kind: r() < 0.7 ? 1 : 0 }); occDisk(x, z, 3, 5); } } }
  buildDecid();
  // shrubs: evergreen salal and laurel mostly, a burning bush gone red here and there, one left to go brown
  const shrubMat = windify(foliageMat({ map: underTex(), vcol: true, fold: 2, sheen: 0.7, rough: 0.5, cut: 0.4, bias: 0.7, thin: 0.22, spread: 0.5 }), 0.3), tints = [0xb8c4a8, 0x9cae90, 0xcfd0a8, 0xe0683c, 0xb89468], sg = [makeShrubGeo(99, 9), makeShrubGeo(41, 12)];
  sg.forEach((g, gi) => { const L = SHRUBS.filter((_, i) => i % 2 === gi), im = instanced(g, shrubMat, L, (t, m) => m.compose(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) - 0.05, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.x * 3.1 % 6.28), new THREE.Vector3(t.s, t.s * (0.85 + 0.3 * Math.abs(Math.sin(t.z * 5.1))), t.s)));
    L.forEach((t, i) => { const h = Math.abs(Math.sin(t.x * 12.9 + t.z * 4.7)); im.setColorAt(i, new THREE.Color(tints[h > 0.93 ? 3 : h > 0.86 ? 4 : Math.floor(h * 3.4)])); }); if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  // shoreline rocks: boulders at the bluff toe, riprap at the cannery point and the breakwater
  const rocks = [];
  for (let z = -900; z < 700; z += 2.4) {
    const sx = shoreX(z), rr2 = mulberry32(Math.floor(z * 13 + 7));
    const n = 1 + Math.floor(rr2() * 3);
    for (let k = 0; k < n; k++) { const s = -4 + rr2() * 9; const x = sx + s; const sc = 0.4 + rr2() * 1.3 + (z > -70 && z < 30 ? 0.6 : 0); rocks.push({ x, z: z + rr2() * 2, s: sc, rot: rr2() * 6.28 }); }
  }
  for (let t = 0; t < 1; t += 0.012) { const z = lerp(150, 190, t), x = lerp(shoreX(150) + 4, 250, t) + Math.sin(t * 9) * 2; for (let k = 0; k < 3; k++) rocks.push({ x: x + (r() - 0.5) * 5, z: z + (r() - 0.5) * 4, s: 0.9 + r() * 1.2, rot: r() * 6 }); }
  const rockMat = wetMat({ tex: TEX.rock, vcol: true, color: SCAN.rock ? 0xb0aea8 : 0x6a6a66, wetDark: 0.55, wetRough: 0.3, wetScale: 1.0, normalScale: 1.6 });
  const rockGeos = [makeRockGeo(1.3), makeRockGeo(4.7), makeRockGeo(9.1)];
  rockGeos.forEach((g, gi) => instanced(g, rockMat, rocks.filter((_, i) => i % 3 === gi), (t, m) => m.compose(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) - t.s * 0.25, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.rot, 0)), new THREE.Vector3(t.s * 1.3, t.s, t.s)), { shadow: true }));
  // driftwood on the beaches
  const logs = []; const rl = mulberry32(8642);
  for (let z = -600; z < 500; z += 5) { if (rl() < 0.55) continue; const s = 1 + rl() * 9, x = shoreX(z) + s; if (z > -70 && z < 30) continue; logs.push({ x, z, len: 3 + rl() * 9, r: 0.15 + rl() * 0.35, rot: rl() * 6.28, tilt: (rl() - 0.5) * 0.2 }); }
  const logGeo = cylGeo(1, 1, 1, 8, 1.2); logGeo.rotateZ(Math.PI / 2);
  const logMat = wetMat({ tex: TEX.wood, vcol: false, color: 0xb8b0a4, wetDark: 0.6, wetRough: 0.5, wetScale: 1.0 });
  instanced(logGeo, logMat, logs, (t, m) => m.compose(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) + t.r * 0.6, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.rot, t.tilt)), new THREE.Vector3(t.len, t.r, t.r)), { shadow: true });
}

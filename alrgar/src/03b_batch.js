
// =====================================================================================
// BATCHING — static geometry merged per material and cut into pieces the camera can skip, props split by place, far-off details switched off.
// The town is one big merged world; without this every wall, rock and road is sent to the graphics chip every frame, in view or not.
// =====================================================================================
const CHUNKS = [];   // { m: mesh, x, y, z, r, far }: pieces that disappear beyond `far` metres (or beyond the fog)
const STATICS = new Map();
function splitByPlace(items, maxTris, minSpan, maxSpan = 1e9) {   // items: { x, z, n: triangles }; cut in half along the longer side until the pieces are small enough
  const out = []; const go = (L) => {
    let n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of L) { n += q.n; if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.z < z0) z0 = q.z; if (q.z > z1) z1 = q.z; }
    const w = Math.max(x1 - x0, z1 - z0); if (L.length < 2 || (n <= maxTris && w <= maxSpan) || w < minSpan) { out.push(L); return; }
    const k = x1 - x0 > z1 - z0 ? 'x' : 'z'; L.sort((a, b) => a[k] - b[k]); let s = 0, i = 0; while (i < L.length - 1 && s + L[i].n / 2 < n / 2) s += L[i++].n; i = clamp(i, 1, L.length - 1); go(L.slice(0, i)); go(L.slice(i)); };
  if (items.length) go(items); return out;
}
function rangeSphere(p, from, to, index = null) {   // bounding sphere of a run of vertices (or of indices)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = from; i < to; i++) { const k = (index ? index[i] : i) * 3, x = p[k], y = p[k + 1], z = p[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
}
function piece(geo, mat, sphere, { shadow = false, receive = true, layer = 0, name = '', far = 0, cls = -1 } = {}) {   // cls: size class; its distance is stretched or cut with the height of the picture in pixels
  geo.boundingSphere = sphere; const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = shadow; m.receiveShadow = receive; m.matrixAutoUpdate = false; if (layer) m.layers.set(layer); scene.add(m);
  CHUNKS.push({ m, x: sphere.center.x, y: sphere.center.y, z: sphere.center.z, r: sphere.radius, far, cls, shadow }); return m;
}
// Puts triangle soup into as little memory as it needs: corners shared within a face are kept once, directions take 4 bytes (not 12), colours and light 8.
// The town is millions of corners, and a phone closes a page that asks for too much. The list of geometries is emptied on the way.
const HALF_ATTR = { color: 1, aLit: 1 };
function packStatic(geos) {
  const keys = Object.keys(geos[0].attributes), K = keys.length, W = 6; let n = 0; for (const g of geos) n += g.attributes.position.count;
  let ix = new Uint32Array(n), at = 0, m = 0; const last = new Int32Array(W);
  for (const g of geos) {   // first pass: which corners are new. A corner is looked for among the last few of the same part
    const A = keys.map((k) => g.attributes[k].array), Z = keys.map((k) => g.attributes[k].itemSize), c = g.attributes.position.count, p = A[keys.indexOf('position')], m0 = m;
    for (let i = 0; i < c; i++) { let f = -1; for (let q = m - 1, e = Math.max(m0, m - W); q >= e; q--) { const j = last[q % W]; if (p[j * 3] !== p[i * 3] || p[j * 3 + 1] !== p[i * 3 + 1] || p[j * 3 + 2] !== p[i * 3 + 2]) continue; let same = true; for (let k = 0; k < K && same; k++) { const a = A[k], z = Z[k]; for (let t = 0; t < z; t++) if (a[i * z + t] !== a[j * z + t]) { same = false; break; } } if (same) { f = q; break; } }
      if (f < 0) { f = m; last[m % W] = i; m++; } ix[at + i] = f; } at += c; }
  const out = {}, H = THREE.DataUtils.toHalfFloat; for (const k of keys) { const a = geos[0].attributes[k], z = a.itemSize; out[k] = k === 'normal' ? new Int8Array(m * 4) : HALF_ATTR[k] ? new Uint16Array(m * 4) : new a.array.constructor(m * z); }
  let next = 0; at = 0; const meta = keys.map((k) => ({ k, z: geos[0].attributes[k].itemSize, norm: geos[0].attributes[k].normalized, o: out[k], kind: k === 'normal' ? 1 : HALF_ATTR[k] ? 2 : 0 }));
  for (let gi = 0; gi < geos.length; gi++) { const g = geos[gi], c = g.attributes.position.count, start = next; geos[gi] = null;
    for (const { k, z, o, kind } of meta) { const a = g.attributes[k].array; let w = start, r0 = NaN, r1 = 0, r2 = 0, r3 = 0, h0 = 0, h1 = 0, h2 = 0, h3 = 0;
      for (let i = 0; i < c; i++) { if (ix[at + i] !== w) continue; const s = i * z, d = w * (kind ? 4 : z); w++;
        if (kind === 0) for (let t = 0; t < z; t++) o[d + t] = a[s + t];
        else if (kind === 1) { o[d] = Math.round(a[s] * 127); o[d + 1] = Math.round(a[s + 1] * 127); o[d + 2] = Math.round(a[s + 2] * 127); }
        else { const v3 = z > 3 ? a[s + 3] : 0; if (a[s] !== r0 || a[s + 1] !== r1 || a[s + 2] !== r2 || v3 !== r3) { r0 = a[s]; r1 = a[s + 1]; r2 = a[s + 2]; r3 = v3; h0 = H(r0); h1 = H(r1); h2 = H(r2); h3 = H(r3); } o[d] = h0; o[d + 1] = h1; o[d + 2] = h2; o[d + 3] = h3; } }
      if (k === 'position') next = w; } at += c; }
  if (m < 65536) ix = new Uint16Array(ix); const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(ix, 1));
  for (const { k, z, norm, o, kind } of meta) { if (!kind) { g.setAttribute(k, new THREE.BufferAttribute(o, z, norm)); continue; } const b = new THREE.InterleavedBuffer(o, 4); if (kind === 2) b.isFloat16BufferAttribute = true; g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, z, 0, kind === 1)); }
  return g;
}
const letGo = function () { this.array = null; };
function onlyOnChip(g) {   // once the graphics chip has these corners the page forgets its own copy (test pages keep it: the audits read it). A lost picture then needs a fresh start, see 08d_lost.js
  if (TEST_MODE) return g; for (const a of [g.index, ...Object.values(g.attributes)]) if (a) (a.data || a).onUpload(letGo); return g;
}
const shareGeo = (g) => { const s = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) s.setAttribute(k, g.attributes[k]); if (g.index) s.setIndex(g.index); return s; };   // the vertices stay in one buffer; the pieces only differ in what they draw
// roughness, metalness, wood grain, how much the rain darkens it
const SOLID = { trim: [0.62, 0, 0.3, 0.25], metal: [0.45, 0.85, 0, 0.6], paintedMetal: [0.5, 0.2, 0, 0.6], dark: [0.8, 0, 0, 0.5], awning: [0.85, 0, 0, 0.9], gloss: [0.09, 0, 0, 0], mirror: [0.05, 0.62, 0, 0] };   // gloss: wet or moulded things; mirror: panes with nothing behind them
function solidBucket(B) {
  const out = new Bucket('solid'); for (const [k, v] of Object.entries(SOLID)) { for (const g of B[k].geos) { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) a[i * 4 + j] = v[j] * 255; g.setAttribute('aPbr', new THREE.BufferAttribute(a, 4, true)); out.geos.push(g); } B[k].geos = []; } return out;
}
// how far off a part of this width is still worth drawing: past that it would be thinner than half a pixel
const FAR_OF = [80, 170, 360, 0], SPAN_OF = [90, 170, 340, 1e9], sizeClass = (w) => (w < 0.045 ? 0 : w < 0.095 ? 1 : w < 0.2 ? 2 : 3);
function buildBucket(bucket, material, { shadow = true, receive = true, layer = 0, far = 0, chunk = 12000, span = 60, loose = false } = {}) {
  if (loose) { const g = BGU.mergeGeometries(bucket.geos, false), m = new THREE.Mesh(g, material); bucket.geos = []; m.name = bucket.name; m.castShadow = shadow; m.receiveShadow = receive; return m; }   // a part that moves (a door): one mesh, not placed yet
  const cls = [[], [], [], []]; for (const g of bucket.geos) {
    const a = g.attributes.position.array; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 3) { if (a[i] < x0) x0 = a[i]; if (a[i] > x1) x1 = a[i]; if (a[i + 1] < y0) y0 = a[i + 1]; if (a[i + 1] > y1) y1 = a[i + 1]; if (a[i + 2] < z0) z0 = a[i + 2]; if (a[i + 2] > z1) z1 = a[i + 2]; }
    const e = [x1 - x0, y1 - y0, z1 - z0].sort((p, q) => p - q); cls[layer ? 3 : g.userData.cls ?? sizeClass(e[1])].push({ g, n: a.length / 9, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }); }
  const parts = cls.flatMap((L, k) => splitByPlace(L, chunk, k ? span : 40, SPAN_OF[k]).map((q) => [q, k])), g = packStatic(parts.flatMap(([L]) => L.map((q) => { const u = q.g; q.g = null; return u; }))), p = g.attributes.position.array, ix = g.index.array; let at = 0; bucket.geos = [];
  for (const [L, k] of parts) { const n = L.reduce((s, q) => s + q.n * 3, 0), s = shareGeo(g); s.setDrawRange(at, n); piece(s, material, rangeSphere(p, at, at + n, ix), { shadow: shadow && k > 0, receive, layer: layer || (k < 2 ? LAYER_FINE : 0), far: far || FAR_OF[k], cls: far ? -1 : k, name: bucket.name }); at += n; } onlyOnChip(g);
}
function chunkIndexed(g, mat, cell, opt = {}) {   // an indexed surface (terrain, roads, windows) cut along a square grid; opt.skip(x, z): drop triangles that lie wholly where this is true
  const p = g.attributes.position.array, ix = g.index.array, T = ix.length / 3, key = new Int32Array(T), cells = new Map(), sk = opt.skip;
  for (let t = 0; t < T; t++) { const a = ix[t * 3] * 3, b = ix[t * 3 + 1] * 3, c = ix[t * 3 + 2] * 3; if (sk && sk(p[a], p[a + 2]) && sk(p[b], p[b + 2]) && sk(p[c], p[c + 2])) { key[t] = -1; continue; } const k = Math.floor((p[a] + p[b] + p[c]) / 3 / cell + 500) * 1000 + Math.floor((p[a + 2] + p[b + 2] + p[c + 2]) / 3 / cell + 500); key[t] = k; cells.set(k, (cells.get(k) || 0) + 1); }
  const big = p.length / 3 > 65535, buf = new Map(); for (const [k, n] of cells) buf.set(k, { a: big ? new Uint32Array(n * 3) : new Uint16Array(n * 3), i: 0 });
  for (let t = 0; t < T; t++) { if (key[t] < 0) continue; const q = buf.get(key[t]); q.a[q.i++] = ix[t * 3]; q.a[q.i++] = ix[t * 3 + 1]; q.a[q.i++] = ix[t * 3 + 2]; }
  return [...buf.values()].map(({ a }) => { const s = shareGeo(g); s.setIndex(new THREE.BufferAttribute(a, 1)); return piece(s, mat, rangeSphere(p, 0, a.length, a), { receive: true, layer: LAYER_GROUND, ...opt }); });
}
function addStatic(geo, mat, matrix = null) {   // ground ribbons: collected per material, merged and cut once everything is laid
  const g = geo.index ? geo : BGU.mergeVertices(geo); if (matrix) g.applyMatrix4(matrix); if (!STATICS.has(mat)) STATICS.set(mat, []); STATICS.get(mat).push(g);
}
function flushStatics() {
  for (const [mat, L] of STATICS) { const sets = new Map(); for (const g of L) { const k = Object.keys(g.attributes).sort().join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(g); } for (const S of sets.values()) chunkIndexed(BGU.mergeGeometries(S, false), mat, 900, { name: 'ground' }); }
  STATICS.clear();
}
// instances split by place; opt: { shadow, tint(item) → colour, far, lod: a lighter shape for beyond lodAt metres, fine: not in the mirror }
function instanced(geo, mat, list, mk, { shadow = false, tint = null, far = 0, lod = null, lodAt = 30, fine = false, chunk = 9000, span = 70, maxSpan = 1e9 } = {}) {
  const per = (geo.index ? geo.index.count : geo.attributes.position.count) / 3, m = new THREE.Matrix4();
  return splitByPlace(list.map((t) => ({ t, x: t.x, z: t.z, n: per })), chunk, span, maxSpan).map((L) => {
    const im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { mk(q.t, m); im.setMatrixAt(i, m); if (tint) im.setColorAt(i, tint(q.t)); }); im.computeBoundingSphere(); const s = im.boundingSphere, c = { m: im, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, far }; let m2 = null;
    if (lod) { m2 = new THREE.InstancedMesh(lod, mat, L.length); m2.instanceMatrix = im.instanceMatrix; m2.instanceColor = im.instanceColor; m2.boundingSphere = s; m2.visible = false; c.m2 = m2; c.lodAt = lodAt; }
    for (const q of [im, m2]) if (q) { q.castShadow = shadow; q.receiveShadow = true; if (fine) q.layers.set(LAYER_FINE); scene.add(q); } CHUNKS.push(c); return im; });
}
function adoptMeshes() {   // everything else that stands still on its own (signs, tubes, interiors): small things are not drawn when they would be a few pixels
  const known = new Set(CHUNKS.map((c) => c.m)); for (const m of scene.children) {
    if (!m.isMesh || m.isInstancedMesh || known.has(m) || !m.frustumCulled || !m.visible || m.userData.car || m.layers.mask !== 1) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.updateMatrixWorld();
    const s = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (s.radius > 60) continue; const mt = m.material, glow = mt.isShaderMaterial || (mt.emissive && mt.emissive.getHex() !== 0); CHUNKS.push({ m, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, far: Math.max(90, s.radius * (glow ? 380 : 200)), own: true }); }
}
const CULL = { x: 1e9, z: 1e9, t: 0, fog: 0 };
function updateChunks(dt) {
  const p = camera.position; CULL.t -= dt; if (CULL.t > 0 && Math.hypot(p.x - CULL.x, p.z - CULL.z) < 5) return; CULL.t = 0.7; CULL.x = p.x; CULL.z = p.z;
  // how far the air lets you see: what is left of a thing's contrast falls to 1 % there
  const h = FOGU.uHFog.value, dens = scene.fog.density + h.x * Math.exp(-h.y * Math.max(0, p.y - 4)) * 0.8, see = clamp(4.6 / Math.max(dens, 1e-5), 260, 9000), K = clamp(renderer.domElement.height / 860, 0.5, 1.25), thin = P().shadow >= 2048 ? 0 : 1;   // thin: parts too slim for the shadow map throw no shadow
  for (const c of CHUNKS) { const d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) - c.r, f = c.far ? Math.min(c.cls >= 0 ? c.far * K : c.far, see) : see, vis = d < f; if (c.cls >= 0) c.m.castShadow = c.shadow && c.cls > thin; if (c.own) { if (c.off !== !vis) { if (!vis) { c.was = c.m.visible; c.m.visible = false; } else if (c.off) c.m.visible = c.was ?? true; c.off = !vis; } } else if (c.m2) { const nr = d < c.lodAt; c.m.visible = vis && nr; c.m2.visible = vis && !nr; } else c.m.visible = vis; }
}
// in the mirror of a wet road the trees close by are pictures too: the ripples hide the difference
function mirrorTrees(on) { for (const T of [FOREST, DECID]) if (T.imp && T.all) { T.imp.count = on ? T.all : T.far; for (const H of T.hi) H.visible = !on; } }

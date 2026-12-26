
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
// PACKS — all pieces that share a material are one mesh with a list of pieces (runs in its index). Each picture sends only the runs that are in view, near enough and not behind a building,
// nearest first, in one command (WEBGL_multi_draw; without it one plain draw per run, still with no other change in between).
const PACKS = [], PART = { n: 0, pack: [], x: [], y: [], z: [], r: [], rh: [], top: [], start: [], count: [], far: [], cls: [], near: null, hid: null, d: null, order: null };
const RUNS = { now: null, planes: new Float32Array(24), m: new THREE.Matrix4(), hits: 0 };
{ const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_multi_draw'), one = gl.drawElements.bind(gl);
  gl.drawElements = (mode, count, type, at) => { const q = RUNS.now; if (!q) return one(mode, count, type, at); if (q.n === 1) return one(mode, q.counts[0], type, q.starts[0]); if (!q.n) return; if (ext && QS.get('multi') !== '0') ext.multiDrawElementsWEBGL(mode, q.counts, 0, type, q.starts, 0, q.n); else for (let i = 0; i < q.n; i++) one(mode, q.counts[i], type, q.starts[i]); }; }
function packOf(geo, mat, { shadow = false, receive = true, layer = 0, name = '' } = {}) {
  const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = shadow; m.receiveShadow = receive; m.matrixAutoUpdate = false; m.frustumCulled = false; if (layer) m.layers.set(layer); scene.add(m); if (layer === LAYER_GROUND && !mat.transparent) m.renderOrder = name === 'terrain' ? 3 : 2;   // the ground after what stands on it, the sky last of all: hidden pixels cost nothing
  const K = { m, geo, bytes: geo.index.array.BYTES_PER_ELEMENT, all: geo.index.count, shadow, parts: [], list: [], main: { n: 0, tris: 0, starts: null, counts: null }, sh: { n: 0, tris: 0, starts: null, counts: null } }; m.userData.pack = K; PACKS.push(K);
  const go = (L) => { RUNS.now = L; geo.drawRange.start = 0; geo.drawRange.count = L.tris; }, done = () => { RUNS.now = null; };
  m.onBeforeRender = () => go(K.main); m.onAfterRender = done; m.onBeforeShadow = (R, o, cam, sc) => { shadowRuns(K, sc); go(K.sh); }; m.onAfterShadow = done; return K;
}
function packPart(K, p, ix, start, count, { far = 0, cls = -1 } = {}) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = start; i < start + count; i++) { const k = ix[i] * 3, x = p[k], y = p[k + 1], z = p[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const A = PART; K.parts.push(A.n++); A.pack.push(K); A.x.push((x0 + x1) / 2); A.y.push((y0 + y1) / 2); A.z.push((z0 + z1) / 2); A.r.push(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); A.rh.push(Math.hypot(x1 - x0, z1 - z0) / 2); A.top.push(y1); A.start.push(start * K.bytes); A.count.push(count); A.far.push(far); A.cls.push(cls);
}
function sealPacks() {   // once everything is built: lists as plain numbers
  const A = PART, n = A.n; for (const k of ['x', 'y', 'z', 'r', 'rh', 'top', 'far']) A[k] = Float32Array.from(A[k]); for (const k of ['start', 'count', 'cls']) A[k] = Int32Array.from(A[k]);
  A.bin = new Uint8Array(n).fill(1); A.order = Uint32Array.from({ length: n }, (_, i) => i);
  const lo = new THREE.Vector3(), hi = new THREE.Vector3();
  for (const K of PACKS) { lo.setScalar(1e9); hi.setScalar(-1e9); for (const i of K.parts) { const x = A.x[i], y = A.y[i], z = A.z[i], r = A.r[i]; lo.set(Math.min(lo.x, x - r), Math.min(lo.y, y - r), Math.min(lo.z, z - r)); hi.set(Math.max(hi.x, x + r), Math.max(hi.y, y + r), Math.max(hi.z, z + r)); }
    K.geo.boundingBox = new THREE.Box3(lo.clone(), hi.clone()); K.geo.boundingSphere = K.geo.boundingBox.getBoundingSphere(new THREE.Sphere());   // from the parts: by the time three.js asks, the corners themselves may be gone
    const L = K.parts.length; K.parts = Uint32Array.from(K.parts); K.n = K.nl = K.nw = L; K.list = K.parts.slice(); K.wide = K.parts.slice(); for (const q of [K.main, K.sh]) { q.starts = new Int32Array(L); q.counts = new Int32Array(L); } }
}
function fillRuns(K, q, list, nl, skipThin) {   // the runs of a pack inside RUNS.planes; neighbours in the index become one run
  const A = PART, P6 = RUNS.planes, S = q.starts, C = q.counts, b = K.bytes; let n = 0, tris = 0;
  for (let i = 0; i < nl; i++) { const k = list[i]; if (skipThin >= 0 && A.cls[k] >= 0 && A.cls[k] <= skipThin) continue; const x = A.x[k], y = A.y[k], z = A.z[k], r = -A.r[k]; let inside = true;
    for (let j = 0; j < 24; j += 4) if (P6[j] * x + P6[j + 1] * y + P6[j + 2] * z + P6[j + 3] < r) { inside = false; break; }
    if (!inside) continue; const s = A.start[k], c = A.count[k]; tris += c; if (n && S[n - 1] + C[n - 1] * b === s) C[n - 1] += c; else { S[n] = s; C[n++] = c; } }
  q.n = n; q.tris = tris;
}
function readPlanes(cam) {
  const e = RUNS.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, P6 = RUNS.planes; let j = 0;
  for (const s of [1, -1]) for (let a = 0; a < 3; a++) { const x = e[3] + s * e[a], y = e[7] + s * e[4 + a], z = e[11] + s * e[8 + a], w = e[15] + s * e[12 + a], l = 1 / Math.hypot(x, y, z); P6[j++] = x * l; P6[j++] = y * l; P6[j++] = z * l; P6[j++] = w * l; }
}
function shadowRuns(K, cam) { readPlanes(cam); fillRuns(K, K.sh, K.parts, K.n, P().shadow >= 2048 ? 0 : 1); }
scene.onBeforeRender = (R, s, cam) => {   // just before any picture is sorted: the main one, the mirror, the room captures
  if (!PART.bin) return; readPlanes(cam); const own = cam === camera, due = renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate;
  for (const K of PACKS) { if (own) fillRuns(K, K.main, K.list, K.nl, -1); else fillRuns(K, K.main, K.wide, K.nw, -1); K.m.visible = K.main.n > 0 || (due && K.shadow); }
};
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
  if (TEST_MODE && QS.get('drop') !== '1') return g; if (!g.boundingSphere) g.computeBoundingSphere();   // three.js still asks for its middle later on
  for (const a of [g.index, ...Object.values(g.attributes)]) if (a) (a.data || a).onUpload(letGo); return g;
}
// Every sheet and scan goes to the chip behind the loading screen, so none is sent while you walk; then the page's own copies (canvases, bitmaps) go. Sheets of numbers that change during play (people, animals) are floats and stay; a picture that is painted on during play says so: userData.live.
async function hangPictures(progress) {
  const all = new Set(), add = (t) => { if (Array.isArray(t)) t.forEach(add); else if (t && t.isTexture && t.version > 0 && !t.isRenderTargetTexture && !t.isDepthTexture && t.type === THREE.UnsignedByteType && t.image) all.add(t); }, props = renderer.properties;
  scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) { for (const v of Object.values(m)) add(v); for (const u of [m.uniforms, props.has(m) && props.get(m).uniforms]) if (u) for (const v of Object.values(u)) add(v && v.value); } });
  let n = 0, px = 0; for (const t of all) { renderer.initTexture(t); px += (t.image.width || 0) * (t.image.height || 0); if (progress) progress(++n / all.size); if (px > 6e6) { px = 0; await nextFrame(); } }
  if (!TEST_MODE || QS.get('drop') === '1') for (const src of new Set([...all].filter((t) => !t.userData.live).map((t) => t.source))) { const i = src.data; if (!i) continue; if (i.close) i.close(); else if (i.getContext) i.width = i.height = 0; else if (i.data && !i.getContext) i.data = null; }
  for (const t of all) if (t.mipmaps && t.mipmaps.length && (!TEST_MODE || QS.get('drop') === '1')) t.mipmaps = []; return all.size;
}
const shareGeo = (g) => { const s = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) s.setAttribute(k, g.attributes[k]); if (g.index) s.setIndex(g.index); return s; };   // the vertices stay in one buffer; the pieces only differ in what they draw
// roughness, metalness, wood grain, how much the rain darkens it
const SOLID = { trim: [0.62, 0, 0.3, 0.25], metal: [0.45, 0.85, 0, 0.6], paintedMetal: [0.5, 0.2, 0, 0.6], dark: [0.8, 0, 0, 0.5], awning: [0.85, 0, 0, 0.9], gloss: [0.09, 0, 0, 0], mirror: [0.05, 0.62, 0, 0] };   // gloss: wet or moulded things; mirror: panes with nothing behind them
function solidBucket(B) {
  const out = new Bucket('solid'); for (const [k, v] of Object.entries(SOLID)) { for (const g of B[k].geos) { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) a[i * 4 + j] = v[j] * 255; g.setAttribute('aPbr', new THREE.BufferAttribute(a, 4, true)); out.geos.push(g); } B[k].geos = []; } return out;
}
// how far off a part of this width is still worth drawing: past that it would be thinner than half a pixel
const FAR_OF = [80, 170, 360, 520, 0], SPAN_OF = [60, 60, 70, 70, 70], sizeClass = (w) => (w < 0.045 ? 0 : w < 0.095 ? 1 : w < 0.2 ? 2 : w < 0.42 ? 3 : 4);
function buildBucket(bucket, material, { shadow = true, receive = true, layer = 0, far = 0, chunk = 12000, span = 60, loose = false } = {}) {
  if (loose) { const g = BGU.mergeGeometries(bucket.geos, false), m = new THREE.Mesh(g, material); bucket.geos = []; m.name = bucket.name; m.castShadow = shadow; m.receiveShadow = receive; return m; }   // a part that moves (a door): one mesh, not placed yet
  const cls = [[], [], [], [], []]; for (const g of bucket.geos) {
    const a = g.attributes.position.array; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 3) { if (a[i] < x0) x0 = a[i]; if (a[i] > x1) x1 = a[i]; if (a[i + 1] < y0) y0 = a[i + 1]; if (a[i + 1] > y1) y1 = a[i + 1]; if (a[i + 2] < z0) z0 = a[i + 2]; if (a[i + 2] > z1) z1 = a[i + 2]; }
    const e = [x1 - x0, y1 - y0, z1 - z0].sort((p, q) => p - q); cls[layer ? 4 : g.userData.cls ?? sizeClass(e[1])].push({ g, n: a.length / 9, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }); }
  const parts = cls.flatMap((L, k) => splitByPlace(L, Math.min(chunk, 1400), k ? 9 : 14, SPAN_OF[k]).map((q) => [q, k])), g = packStatic(parts.flatMap(([L]) => L.map((q) => { const u = q.g; q.g = null; return u; }))), p = g.attributes.position.array, ix = g.index.array, by = new Map(); let at = 0; bucket.geos = [];
  for (const [L, k] of parts) { const n = L.reduce((s, q) => s + q.n * 3, 0), sh = shadow && k > 0, ly = layer || (k < 2 ? LAYER_FINE : 0), id = sh + '|' + ly; if (!by.has(id)) by.set(id, packOf(shareGeo(g), material, { shadow: sh, receive, layer: ly, name: bucket.name })); packPart(by.get(id), p, ix, at, n, { far: far || FAR_OF[k], cls: far ? -1 : k }); at += n; } onlyOnChip(g);
}
function chunkIndexed(g, mat, cell, opt = {}) {   // an indexed surface (terrain, roads, windows) cut along a square grid; opt.skip(x, z): drop triangles that lie wholly where this is true
  const p = g.attributes.position.array, ix = g.index.array, T = ix.length / 3, key = new Int32Array(T), cells = new Map(), sk = opt.skip;
  for (let t = 0; t < T; t++) { const a = ix[t * 3] * 3, b = ix[t * 3 + 1] * 3, c = ix[t * 3 + 2] * 3; if (sk && sk(p[a], p[a + 2]) && sk(p[b], p[b + 2]) && sk(p[c], p[c + 2])) { key[t] = -1; continue; } const k = Math.floor((p[a] + p[b] + p[c]) / 3 / cell + 500) * 1000 + Math.floor((p[a + 2] + p[b + 2] + p[c + 2]) / 3 / cell + 500); key[t] = k; cells.set(k, (cells.get(k) || 0) + 1); }
  let kept = 0; const at = new Map(); for (const [k, n] of cells) { at.set(k, { from: kept, i: kept, n: n * 3 }); kept += n * 3; } const big = p.length / 3 > 65535, out = big ? new Uint32Array(kept) : new Uint16Array(kept);
  for (let t = 0; t < T; t++) { if (key[t] < 0) continue; const q = at.get(key[t]); out[q.i++] = ix[t * 3]; out[q.i++] = ix[t * 3 + 1]; out[q.i++] = ix[t * 3 + 2]; }
  g.setIndex(new THREE.BufferAttribute(out, 1)); const K = packOf(g, mat, { receive: true, layer: LAYER_GROUND, ...opt }); for (const q of at.values()) packPart(K, p, out, q.from, q.n, opt); onlyOnChip(g); return [K.m];
}
function addStatic(geo, mat, matrix = null) {   // ground ribbons: collected per material, merged and cut once everything is laid
  const g = geo.index ? geo : BGU.mergeVertices(geo); if (matrix) g.applyMatrix4(matrix); if (!STATICS.has(mat)) STATICS.set(mat, []); STATICS.get(mat).push(g);
}
function flushStatics() {
  for (const [mat, L] of STATICS) { const sets = new Map(); for (const g of L) { const k = Object.keys(g.attributes).sort().join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(g); } for (const S of sets.values()) chunkIndexed(BGU.mergeGeometries(S, false), mat, 40, { name: 'ground' }); }
  STATICS.clear();
}
// instances split by place; opt: { shadow, tint(item) → colour, far, lod: a lighter shape for beyond lodAt metres, fine: not in the mirror }
function instanced(geo, mat, list, mk, { shadow = false, tint = null, far = 0, lod = null, lodAt = 30, fine = false, chunk = 9000, span = 70, maxSpan = 1e9 } = {}) {
  const per = (geo.index ? geo.index.count : geo.attributes.position.count) / 3, m = new THREE.Matrix4(); if (P().stillShadow) maxSpan = Math.min(maxSpan, 90);
  return splitByPlace(list.map((t) => ({ t, x: t.x, z: t.z, n: per })), chunk, span, maxSpan).map((L) => {
    const im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { mk(q.t, m); im.setMatrixAt(i, m); if (tint) im.setColorAt(i, tint(q.t)); }); im.computeBoundingSphere(); im.computeBoundingBox(); const s = im.boundingSphere, c = { m: im, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, far, top: im.boundingBox.max.y }; let m2 = null;
    if (lod) { m2 = new THREE.InstancedMesh(lod, mat, L.length); m2.instanceMatrix = im.instanceMatrix; m2.instanceColor = im.instanceColor; m2.boundingSphere = s; m2.visible = false; c.m2 = m2; c.lodAt = lodAt; }
    for (const q of [im, m2]) if (q) { q.castShadow = shadow; q.receiveShadow = true; if (fine) q.layers.set(LAYER_FINE); scene.add(q); } CHUNKS.push(c); return im; });
}
function holdStill() {   // lists of instances never move as a whole: nobody has to ask them where they are sixty times a second
  for (const m of scene.children) if (m.isInstancedMesh || m.userData.pack) { m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; }
}
function adoptMeshes() {   // everything else that stands still on its own (signs, tubes, interiors): small things are not drawn when they would be a few pixels
  const known = new Set(CHUNKS.map((c) => c.m)); for (const m of scene.children) {
    if (!m.isMesh || m.isInstancedMesh || m.userData.pack || known.has(m) || !m.frustumCulled || !m.visible || m.userData.car || m.layers.mask !== 1) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.updateMatrixWorld();
    const s = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (s.radius > 60) continue; const mt = m.material, glow = mt.isShaderMaterial || (mt.emissive && mt.emissive.getHex() !== 0); CHUNKS.push({ m, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, far: Math.max(90, s.radius * (glow ? 380 : 200)), own: true }); }
}
const CULL = { x: 1e9, y: 0, z: 1e9, t: 0, job: -1, jx: 0, jy: 0, jz: 0, see: 9000, K: 1, hide: false, tally: new Uint32Array(128) };
// HIDDEN — what stands behind a house or a shop is not drawn. For every direction round the eye (1024 of them) and a row of distances: how high up do buildings nearer than that close the view?
// The boxes are walls only, up to the eaves, and a little smaller than the building, so a step sideways between two checks can never uncover a hole.
const HIDE = { on: QS.get('hide') !== '0', N: 1024, D: [7, 10, 14, 19, 25, 32, 40, 50, 62, 78, 100, 130, 170, 230, 320, 450], h: null, box: [], step: 0.7, e0: null, e1: null };
function gatherWalls() {
  const add = (x, z, ry, w, d, top, l = 0, r = 0) => { const c = Math.cos(ry), n = Math.sin(ry), m = HIDE.step + 0.1, a = -w / 2 + (l ? 0 : m), b = w / 2 - (r ? 0 : m), hx = (b - a) / 2, hz = d / 2 - m, k = (a + b) / 2; if (hx > 1 && hz > 1) HIDE.box.push({ x: x + c * k - n * d / 2, z: z - n * k - c * d / 2, c, n, hx, hz, top: top - 0.2, R: Math.hypot(hx, hz) }); };
  for (const h of HOUSES) add(h.x, h.z, h.ang, h.w, h.d, h.floorY + h.H);
  for (const q of SHOPS) { const o = q.F.P(0, 0, 0), wall = (s) => { const e = q.F.P(s * (q.w / 2 + 0.25), 0, 0); return SHOPS.some((t) => t !== q && t.side === q.side && Math.abs(t.F.P(0, 0, 0).z - e.z) < t.w / 2 && Math.abs(t.d - q.d) < 6); }; add(o.x, o.z, q.F.ry, q.w, q.d, o.y + q.H, wall(-1), wall(1)); }   // two shops wall to wall leave no gap between them
  HIDE.h = Array.from(HIDE.D, () => new Float32Array(HIDE.N)); HIDE.e0 = new Float32Array(HIDE.N + 2); HIDE.e1 = new Float32Array(HIDE.N + 2);
}
function lookRound(ex, ey, ez) {
  const { N, D, h, e0, e1 } = HIDE, A = Math.PI * 2 / N; for (const H of h) H.fill(-1e9);
  for (const b of HIDE.box) { const dx = b.x - ex, dz = b.z - ez, dist = Math.hypot(dx, dz); if (dist > 420 || dist < 0.5) continue; const ox = -(dx * b.c - dz * b.n), oz = -(dx * b.n + dz * b.c); if (Math.abs(ox) < b.hx + 0.05 && Math.abs(oz) < b.hz + 0.05) continue;   // standing inside
    const mid = Math.atan2(dz, dx), half = dist > b.R ? Math.asin(b.R / dist) : Math.PI / 2, j0 = Math.ceil((mid - half) / A), j1 = Math.floor((mid + half) / A), n = Math.min(j1 - j0 + 1, N); if (n < 2) continue;
    for (let j = 0; j < n; j++) { const a = (j0 + j) * A, vx = Math.cos(a), vz = Math.sin(a), lx = vx * b.c - vz * b.n, lz = vx * b.n + vz * b.c, ix = 1 / (lx || 1e-9), iz = 1 / (lz || 1e-9), ax = (-Math.sign(ix) * b.hx - ox) * ix, bx = (Math.sign(ix) * b.hx - ox) * ix, az = (-Math.sign(iz) * b.hz - oz) * iz, bz = (Math.sign(iz) * b.hz - oz) * iz, t0 = Math.max(ax, az), t1 = Math.min(bx, bz); e0[j] = t1 > t0 && t0 > 0 ? t0 : -1; e1[j] = t1; }
    const up = b.top - ey; for (let j = 0; j + 1 < n; j++) { if (e0[j] < 0 || e0[j + 1] < 0) continue; const near = Math.max(e0[j], e0[j + 1]), from = Math.min(Math.max(e1[j], e1[j + 1]), near + 3), tan = up / (up > 0 ? near : Math.min(e0[j], e0[j + 1])); let k = 0; while (k < D.length && D[k] < from) k++; if (k === D.length) continue; const q = ((j0 + j) % N + N) % N, H = h[k]; if (tan > H[q]) H[q] = tan; } }
  for (let k = 1; k < h.length; k++) { const a = h[k - 1], b = h[k]; for (let q = 0; q < N; q++) if (a[q] > b[q]) b[q] = a[q]; }
}
function isHidden(dx, dz, dist, rh, up) {   // dx, dz, dist: from the eye to the middle of a thing, rh how wide it is, up how high it reaches above the eye
  const near = dist - rh, { D, N } = HIDE; if (near < D[0]) return false; let k = D.length - 1; while (D[k] > near) k--;
  const H = HIDE.h[k], A = N / (Math.PI * 2), s = rh / dist, mid = Math.atan2(dz, dx) * A, half = (s < 0.5 ? s * (1 + 0.19 * s * s) : Math.asin(Math.min(1, s))) * A, tan = up / (up > 0 ? near : dist + rh), j1 = Math.floor(mid + half);
  for (let j = Math.floor(mid - half); j <= j1; j++) if (H[(j + N) & (N - 1)] <= tan) return false; return true;
}
// What is near enough and not hidden, worked out again after every step. The sum is spread over six pictures, so no single one takes longer than the others; after a jump it is done at once.
function updateChunks(dt) {
  const p = camera.position, C = CULL, go = Math.hypot(p.x - C.x, p.y - C.y, p.z - C.z), rush = go > HIDE.step * 0.95 || dt >= 0.1 || !P().stillShadow; C.t -= dt;
  if (C.job < 0) { if (C.t > 0 && go < HIDE.step * (rush ? 1 : 0.4)) return; C.job = 0; }
  else if (rush && Math.hypot(p.x - C.jx, p.y - C.jy, p.z - C.jz) > HIDE.step * 0.5) C.job = 0;   // too far gone for the sum that is under way
  const late = (go / HIDE.step - 0.4) * 11; do { chunkJob(p); } while (C.job >= 0 && (rush || C.job < late));   // the faster you go, the more of it per picture
}
function chunkJob(p) {
  const C = CULL, A = PART, n = A.n, J = 3;
  if (C.job === 0) {
    C.jx = p.x; C.jy = p.y; C.jz = p.z; C.job = 1; 
    // how far the air lets you see: what is left of a thing's contrast falls to 1 % there
    const h = FOGU.uHFog.value, dens = scene.fog.density + h.x * Math.exp(-h.y * Math.max(0, p.y - 4)) * 0.8; C.see = clamp(4.6 / Math.max(dens, 1e-5), 260, 9000); C.K = clamp(renderer.domElement.height / 860, 0.5, P().stillShadow ? 0.95 : 1.25); C.hide = !!(HIDE.on && HIDE.h); if (C.hide) lookRound(p.x, p.y, p.z); return;
  }
  const { jx, jy, jz, see, K, hide } = C;
  if (C.job <= J) {
    const X = A.x, Y = A.y, Z = A.z, R = A.r, F = A.far, B = A.bin, cls = A.cls;   // bin: 0 out of sight, 1 to 127 how far, plus 128 when hidden
    for (let i = Math.floor(n * (C.job - 1) / J), e = Math.floor(n * C.job / J); i < e; i++) { const dx = X[i] - jx, dz = Z[i] - jz, dy = Y[i] - jy, f0 = F[i], f = f0 ? Math.min(cls[i] >= 0 ? f0 * K : f0, see) : see, r = R[i], q = dx * dx + dz * dz, d2 = q + dy * dy; if (d2 >= (f + r) * (f + r)) { B[i] = 0; continue; }
      const d = Math.sqrt(d2) - r, b = d < 0 ? 1 : d < 120 ? 1 + (d * 0.5 | 0) : Math.min(127, 46 + (d * 0.125 | 0)); B[i] = hide && isHidden(dx, dz, Math.sqrt(q), A.rh[i], A.top[i] - jy) ? b | 128 : b; }
    C.job++; return;
  }
  if (C.job === J + 1) { C.job++; for (const c of CHUNKS) { const dx = c.x - jx, dz = c.z - jz, dy = c.y - jy, dh = Math.sqrt(dx * dx + dz * dz), d = Math.sqrt(dh * dh + dy * dy) - c.r, f = c.far ? Math.min(c.far, see) : see, vis = d < f && !(hide && isHidden(dx, dz, dh, c.r, (c.top ?? c.y + c.r) - jy)); if (c.own) { if (c.off !== !vis) { if (!vis) { c.was = c.m.visible; c.m.visible = false; } else if (c.off) c.m.visible = c.was ?? true; c.off = !vis; } } else if (c.m2) { const nr = d < c.lodAt; c.m.visible = vis && nr; c.m2.visible = vis && !nr; } else c.m.visible = vis; } return; }
  C.job = -1; C.t = 0.7; C.x = jx; C.y = jy; C.z = jz; for (const Q of PACKS) { Q.nl = Q.nw = 0; }   // nearest first: what is drawn early saves the pixels behind it. Within two metres they keep the order of the index, so neighbours join into one run
  const B = A.bin, T = C.tally, O = A.order; T.fill(0); for (let i = 0; i < n; i++) T[B[i] & 127]++; let at = 0; T[0] = 0; for (let b = 1; b < 128; b++) { const c = T[b]; T[b] = at; at += c; } for (let i = 0; i < n; i++) { const b = B[i] & 127; if (b) O[T[b]++] = i; }
  for (let i = 0; i < at; i++) { const k = O[i], Q = A.pack[k]; Q.wide[Q.nw++] = k; if (B[k] < 128) Q.list[Q.nl++] = k; }
}
// WEDGE — plants and trees are sent only for the slice of land in front of the eye (a phone held upright sees a tenth of the circle), with a margin so they are there before you have turned to them
const WEDGE = { on: QS.get('wedge') !== '0', all: true, fx: 0, fz: -1, yaw: 0, half: 0, cos: 0, sin: 1, margin: 0.34, n: 0 }, _wv = new THREE.Vector3();
function readWedge() {
  const W = WEDGE; if (!W.on || !P().stillShadow) { if (!W.all) { W.all = true; W.n++; } return; } const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz); let half = 0;
  if (l < 0.35) half = 9; else { const yaw = Math.atan2(fz, fx), ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const x = fx + e[0] * a * tx + e[4] * b * ty, z = fz + e[2] * a * tx + e[6] * b * ty; half = Math.max(half, Math.abs(turnOf(Math.atan2(z, x) - yaw))); } W.now = yaw; }
  half += W.margin; const all = half > 1.45; if (all === W.all && (all || (Math.abs(turnOf(W.now - W.yaw)) < W.margin * 0.6 && Math.abs(half - W.half) < 0.1))) return;
  W.all = all; W.yaw = W.now; W.half = half; W.fx = Math.cos(W.yaw); W.fz = Math.sin(W.yaw); W.cos = Math.cos(half); W.sin = Math.sin(half); W.n++;   // n: everybody fills up again
}
const turnOf = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
function inWedge(dx, dz, r) { const W = WEDGE; if (W.all) return true; if (dx * dx + dz * dz < (r + 5) * (r + 5)) return true; const b = r / W.sin, x = dx + W.fx * b, z = dz + W.fz * b, k = x * W.fx + z * W.fz; return k > 0 && k * k >= W.cos * W.cos * (x * x + z * z); }
// SIGHT — people, dogs, birds and cars: worked out and sent only when they are in the picture and not behind a house (phones)
const SIGHT = { on: QS.get('sight') !== '0', f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere() };
function readSight() { camera.updateMatrixWorld(); SIGHT.f.setFromProjectionMatrix(SIGHT.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
function inSight(x, y, z, r) {
  if (!SIGHT.on || !P().stillShadow) return true; const s = SIGHT.s; s.center.set(x, y, z); s.radius = r; if (!SIGHT.f.intersectsSphere(s)) return false;
  if (!HIDE.on || !HIDE.h) return true; const c = camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); return d < 12 || !isHidden(dx, dz, d, r, y + r - c.y);
}
const sendOnly = (at, n) => { at.clearUpdateRanges(); if (n) { at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; } };   // only the part of the list that is in use goes to the chip
function shadowCount(im, tree) { im.onBeforeShadow = () => { im.count = tree.all ?? im.count; }; im.onAfterShadow = () => { im.count = tree.seen ?? im.count; }; }   // trees outside the slice still throw their shadow into it
// in the mirror of a wet road the trees close by are pictures too: the ripples hide the difference
function mirrorTrees(on) { for (const T of [FOREST, DECID]) if (T.imp && T.all) { T.imp.count = on ? T.all : T.far; for (const H of T.hi) H.visible = !on; } }

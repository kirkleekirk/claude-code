// =====================================================================================
// WORLD — what grows and lies on the ground near you: sword ferns, long grass, salal, dead
// weeds, fallen twigs, mossy logs and old stumps, loose maple leaves. Seeded 9 m cells around
// the camera, so it is the same every time and only what is close is ever drawn.
// =====================================================================================
const UNDER = { cs: 9, cells: new Map(), kinds: null, last: new THREE.Vector3(1e9, 0, 0), todo: false, trees: new Map() };
function fernGeo() {
  const b = meshBuf(), r = mulberry32(404), n = 9;
  for (let k = 0; k < n; k++) { const a = k / n * 6.283 + (r() - 0.5) * 0.5, L = 0.85 + r() * 0.4, el = 0.75 + r() * 0.35, w = 0.13 + r() * 0.03, ca = Math.cos(a), sa = Math.sin(a), sh0 = 0.8 + r() * 0.4, base = b.pos.length / 3; let x = 0.04, y = 0.02, e = el;
    for (let i = 0; i <= 4; i++) { const t = i / 4, ww = w * (0.35 + 1.1 * Math.min(1, t * 3)); for (const s of [-1, 1]) { b.pos.push(ca * x - sa * s * ww, y - Math.abs(s) * 0.02 * t, sa * x + ca * s * ww); b.nor.push(ca * 0.25 - sa * s * 0.2, 0.93, sa * 0.25 + ca * s * 0.2); b.uv.push(0.125 + s * 0.123, 0.01 + t * 0.98); const c = lerp(0.35, 1.1, Math.pow(t, 0.7)) * sh0; b.col.push(c, c, c); } if (i) { const q = base + i * 2; b.idx.push(q - 2, q - 1, q, q, q - 1, q + 1); } x += Math.cos(e) * L / 4; y += Math.sin(e) * L / 4; e -= 0.42 + r() * 0.12; } }
  return bufGeo(b);
}
function crossGeo(u0, v0, u1, v1, w, h, n, spread) { // n crossed cards; the normals point up so the plants take the light of the ground they stand on
  const b = meshBuf(), r = mulberry32(Math.round(u0 * 1000) + n);
  for (let k = 0; k < n; k++) { const a = k * Math.PI / n + r() * 0.4, ca = Math.cos(a), sa = Math.sin(a), ox = (r() - 0.5) * spread, oz = (r() - 0.5) * spread, ln = (r() - 0.5) * 0.25, base = b.pos.length / 3;
    for (const [s, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { b.pos.push(ox + ca * s * w / 2 - sa * ln * v, v * h, oz + sa * s * w / 2 + ca * ln * v); b.nor.push(-sa * 0.2, 0.98, ca * 0.2); b.uv.push(s < 0 ? u0 : u1, lerp(v0, v1, v)); const c = v ? 1.05 : 0.4; b.col.push(c, c, c); }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  return bufGeo(b);
}
function looseLeafGeo() { // a dozen single leaves, each a little curled
  const b = meshBuf(), r = mulberry32(1210);
  for (let k = 0; k < 13; k++) { const d = Math.sqrt(r()) * 1.25, a = r() * 6.28, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.075 + r() * 0.055, q = r() * 6.28, cq = Math.cos(q) * s, sq = Math.sin(q) * s, i = Math.floor(r() * 9), u = 0.5 + (i % 3) * 0.166, v = 0.5 - (Math.floor(i / 3) + 1) * 0.166, tl = r() * 0.05, base = b.pos.length / 3, sh = 0.75 + r() * 0.4;
    for (const [p, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.pos.push(x + cq * p - sq * w, 0.012 + (p > 0 ? tl : 0) + (w > 0 ? tl * 0.5 : 0), z + sq * p + cq * w); b.nor.push(0, 1, 0); b.uv.push(u + (p * 0.5 + 0.5) * 0.16, v + (w * 0.5 + 0.5) * 0.16); b.col.push(sh, sh, sh); }
    b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); }
  return bufGeo(b);
}
function logGeoMossy() { const g = cylGeo(0.86, 1, 1, 9, 1); g.rotateZ(Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getY(i)); uv.setXY(i, a / 6.283 * 3, p.getX(i) * 5); const k = 1 + 0.07 * Math.sin(a * 3); p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const n = g.attributes.normal, c = []; for (let i = 0; i < n.count; i++) { const e = Math.abs(n.getX(i)) > 0.8, k = e ? 0.42 : 0.62 + 0.4 * Math.max(0, n.getY(i)); c.push(k * (e ? 1.5 : 1), k * (e ? 1.1 : 1), k * (e ? 0.8 : 0.95)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
function stumpGeo() { // an old cut: flared foot, flat sawn top gone grey
  const b = meshBuf(), sides = 14, top = 0.92, prof = [[0, 1.5], [0.12, 1.2], [0.4, 1.02], [top, 0.96]];
  prof.forEach(([y, q], i) => { for (let k = 0; k <= sides; k++) { const a = k / sides * 6.283, rr2 = q * (1 + (i < 2 ? 0.2 : 0.05) * Math.sin(a * 5 + 1)), c = 0.55 + 0.35 * y; b.pos.push(Math.cos(a) * rr2, y - 0.1, Math.sin(a) * rr2); b.nor.push(Math.cos(a), 0.2, Math.sin(a)); b.uv.push(k / sides * 3, y * 0.7); b.col.push(c, c, c); } if (i) for (let k = 0; k < sides; k++) { const q2 = (i - 1) * (sides + 1) + k, d = q2 + sides + 1; b.idx.push(q2, d, q2 + 1, q2 + 1, d, d + 1); } });
  const c0 = b.pos.length / 3; b.pos.push(0, top - 0.08, 0); b.nor.push(0, 1, 0); b.uv.push(0.5, 0.5); b.col.push(1.5, 1.25, 1); for (let k = 0; k <= sides; k++) { const a = k / sides * 6.283, rr2 = 0.96 * (1 + 0.05 * Math.sin(a * 5 + 1)); b.pos.push(Math.cos(a) * rr2, top - 0.1, Math.sin(a) * rr2); b.nor.push(0, 1, 0); b.uv.push(0.5 + Math.cos(a) * 0.12, 0.5 + Math.sin(a) * 0.12); b.col.push(1.1, 0.95, 0.8); if (k) b.idx.push(c0, c0 + k + 1, c0 + k); }
  return bufGeo(b);
}
function nearGround(m, R, flutter) { // shrink to nothing at the edge of the drawn ring instead of popping; a little movement in the wind
  const prev = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.uniforms.uTime = U.time; sh.uniforms.uWindS = WINDU.strength;
    if (!sh.vertexShader.includes('uniform float uTime')) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWindS;');
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 gi = instanceMatrix[ 3 ].xyz; transformed *= 1.0 - smoothstep( ${(R * 0.7).toFixed(1)}, ${(R * 0.97).toFixed(1)}, distance( gi.xz, cameraPosition.xz ) );
      ${flutter ? `float gp = gi.x * 0.7 + gi.z * 0.5; transformed.xz += vec2( sin( uTime * 1.7 + gp + position.x * 2.0 ), cos( uTime * 1.3 + gp * 1.3 ) ) * position.y * position.y * ${flutter.toFixed(3)} * ( 0.4 + uWindS );` : ''} }`); };
  m.customProgramCacheKey = () => key + '|ng' + R + '|' + flutter; return m;
}
function buildUnder() {
  const low = P().tex < 1024, k = low ? 1 : 1.65, cap = low ? 1 : 2.6, tex = underTex(), plant = (R, f, o = {}) => nearGround(foliageMat({ map: tex, vcol: true, fold: 2, sheen: 0.45, rough: 0.6, cut: 0.4, bias: 0.7, thin: 0.22, spread: 0.5, ...o }), R, f);
  const wood = (R) => nearGround(wetMat({ tex: TEX.barkmoss, vcol: true, color: 0xc8c8ba, wetDark: 0.62, wetRough: 0.55, wetScale: 0.8, wetReflect: 0.05, normalScale: 1.4 }), R, 0);
  const def = { fern: [fernGeo(), plant(36 * k, 0.05), 36 * k, 300], tuft: [crossGeo(0.252, 0.002, 0.622, 0.5, 0.95, 0.82, low ? 2 : 3, 0.2), plant(27 * k, 0.1), 27 * k, 620], dry: [crossGeo(0.628, 0.002, 0.998, 0.5, 1.0, 0.95, low ? 2 : 3, 0.2), plant(30 * k, 0.1), 30 * k, 460], salal: [makeShrubGeo(77, 7), plant(44 * k, 0.03, { sheen: 0.7, rough: 0.5 }), 44 * k, 150], weed: [crossGeo(0.752, 0.502, 0.998, 0.998, 0.6, 1.15, 2, 0.1), plant(30 * k, 0.06), 30 * k, 170],
    stick: [(() => { const b = meshBuf(); bufTube(b, [V3(-0.5, 0.02, 0), V3(-0.1, 0.05, 0.04), V3(0.5, 0.03, -0.05)], [0.022, 0.017, 0.006], 3, 1, [0.8, 0.8, 0.8]); bufTube(b, [V3(0, 0.05, 0.03), V3(0.28, 0.07, 0.2)], [0.012, 0.004], 3, 1, [0.8, 0.8, 0.8]); return bufGeo(b); })(), nearGround(wetMat({ tex: TEX.bark, vcol: true, wetDark: 0.6, wetRough: 0.5 }), 24 * k, 0), 24 * k, 150], log: [logGeoMossy(), wood(85 * k), 85 * k, 60], stump: [stumpGeo(), wood(70 * k), 70 * k, 50],
    leaf: [looseLeafGeo(), nearGround(foliageMat({ map: mapleTex(), vcol: true, fold: 2, sheen: 0.8, rough: 0.42, cut: 0.4, bias: 0.5 }), 24 * k, 0), 24 * k, 170] };
  UNDER.kinds = Object.entries(def).map(([id, [geo, mat, R, n]]) => { const im = new THREE.InstancedMesh(geo, mat, Math.round(n * cap)); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = !low && ['fern', 'salal', 'log', 'stump'].includes(id); im.layers.set(LAYER_FINE); scene.add(im); return { id, im, R2: R * R }; });
  UNDER.R = Math.max(...UNDER.kinds.filter((q) => !['log', 'stump'].includes(q.id)).map((q) => Math.sqrt(q.R2))); UNDER.Rbig = 85 * k;
  for (const t of YARD_TREES) if (t.kind !== 1) { const key = Math.floor(t.x / 9) + ':' + Math.floor(t.z / 9); if (!UNDER.trees.has(key)) UNDER.trees.set(key, []); UNDER.trees.get(key).push(t); }
}
function underCell(ci, cj) {
  const cs = UNDER.cs, r = mulberry32(((ci * 73856093) ^ (cj * 19349663)) >>> 0), out = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const put = (id, x, y, z, sx, sy, sz, ry, tint = 1, tilt = 0, warm = 0) => { m.compose(pv.set(x, y, z), q.setFromEuler(e.set(tilt, ry, 0, 'YXZ')), sv.set(sx, sy, sz)); (out[id] || (out[id] = [])).push([x, z, Float32Array.from(m.elements), tint * (1 + warm), tint, tint * (1 - warm)]); };
  const maples = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = UNDER.trees.get((ci + i) + ':' + (cj + j)); if (L) maples.push(...L); }
  if (maples.length) for (let k = 0; k < 9; k++) { const x = (ci + r()) * cs, z = (cj + r()) * cs, g = occGet(x, z), ry = r() * 6.28, dm = Math.min(...maples.map((t) => Math.hypot(t.x - x, t.z - z) / t.s)); if (g === 2 || dm > 8.5 || r() < dm / 11) continue; const y = groundHeight(x, z); if (Math.abs(y - terrainHeight(x, z)) < 0.3) put('leaf', x, y + 0.012, z, 1, 1, 1, ry, 0.8 + r() * 0.35); }
  if (Math.abs((ci + 0.5) * cs) < 60 && (cj + 0.5) * cs > -222 && (cj + 0.5) * cs < 222) return out;       // downtown is paved
  for (let k = 0; k < 46; k++) {
    const x = (ci + r()) * cs, z = (cj + r()) * cs, a = r(), b = r(), ry = r() * 6.28, sz = 0.72 + r() * 0.6, tn = 0.78 + r() * 0.4; if (occGet(x, z)) continue;
    const nr = nearestRoad(x, z), d = nr ? nr.d - nr.half : 99; if (d < 1.2) continue; const s = Math.min(x - shoreX(z), mainlandX(z) - x); if (s > -3) continue;
    const lawn = clamp(Math.max(openAt(x, z), coreMask(x, z) * 0.9), 0, 1), wild = 1 - lawn, patch = fbm(x * 0.07, z * 0.07, 2, 61), y = () => terrainHeight(x, z) - 0.04; let id = null, f = 1;
    if (s > -15) id = a < 0.62 ? 'dry' : a < 0.74 ? 'weed' : a < 0.8 ? 'tuft' : null;                                                                    // the bluff above the beach
    else if (wild > 0.5 && d < 5.5) { const g = smooth(1.0, 2.4, d); id = a < 0.42 * g ? 'tuft' : a < 0.7 * g ? 'dry' : a < 0.8 * g ? 'weed' : a < 0.9 && d > 3.2 ? 'fern' : null; f = 0.55 + 0.45 * g; }  // the verge
    else if (wild > 0.5) id = a < 0.05 + 0.34 * smooth(0.36, 0.62, patch) ? 'fern' : a > 0.44 && a < 0.46 + 0.16 * smooth(0.42, 0.66, 1 - patch) ? 'salal' : a > 0.68 && a < 0.79 ? 'stick' : a > 0.79 && a < 0.86 ? 'tuft' : a > 0.985 ? (b < 0.4 ? 'stump' : 'log') : null;
    else { const wall = occGet(x + 2, z) === 2 || occGet(x - 2, z) === 2 || occGet(x, z + 2) === 2 || occGet(x, z - 2) === 2; if (wall ? a < 0.3 : a < 0.035 + 0.1 * smooth(0.6, 0.8, patch)) { id = b < 0.6 ? 'tuft' : b < 0.92 ? 'dry' : 'weed'; f = wall ? 0.5 : 0.4; } }   // lawns: only what the mower misses
    if (!id) continue; const w = (b - 0.5) * 0.14;
    if (id === 'log') { const len = 4 + r() * 9, R = 0.2 + r() * 0.3, c = Math.cos(ry), sn = Math.sin(ry); if (occRectMax(x, z, len + 1, 2, ry) || d < len / 2 + 1.5) continue; const h0 = terrainHeight(x - c * len / 2, z + sn * len / 2), h1 = terrainHeight(x + c * len / 2, z - sn * len / 2); m.compose(pv.set(x, (h0 + h1) / 2 + R * 0.55, z), q.setFromEuler(e.set(0, ry, Math.atan2(h1 - h0, len), 'YXZ')), sv.set(len, R, R)); (out.log || (out.log = [])).push([x, z, Float32Array.from(m.elements), tn, tn, tn]); }
    else if (id === 'stump') { const R = 0.34 + r() * 0.42; put(id, x, y(), z, R, 0.7 + r() * 0.5, R, ry, tn); }
    else if (id === 'stick') put(id, x, y() + 0.03, z, 0.8 + r() * 1.7, 1, 1, ry, tn);
    else put(id, x, y(), z, sz * f, sz * f * (0.85 + r() * 0.35), sz * f, ry, tn, 0, w);
  }
  return out;
}
function updateUnder(force) {
  if (!UNDER.kinds) return; const c = camera.position; if (!force && !UNDER.todo && c.distanceToSquared(UNDER.last) < 9) return; UNDER.last.copy(c);
  const cs = UNDER.cs, ci = Math.floor(c.x / cs), cj = Math.floor(c.z / cs), n = Math.ceil(UNDER.Rbig / cs), nn = Math.ceil(UNDER.R / cs) + 1, need = [], K = UNDER.kinds, cnt = K.map(() => 0), t0 = performance.now();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const d2 = i * i + j * j; if (d2 <= n * n) need.push([d2, ci + i, cj + j]); }
  need.sort((a, b) => a[0] - b[0]); UNDER.todo = false; let made = 0;
  for (const [d2, i, j] of need) {
    const key = i * 8192 + j; let C2 = UNDER.cells.get(key);
    if (!C2) { if (!force && (made > 3 || performance.now() - t0 > 4)) { UNDER.todo = true; continue; } C2 = underCell(i, j); UNDER.cells.set(key, C2); made++; }
    K.forEach((k, ki) => { const L = C2[k.id]; if (!L || (d2 > (nn + 1) * (nn + 1) && k.id !== 'log' && k.id !== 'stump')) return; for (const it of L) { const dx = it[0] - c.x, dz = it[1] - c.z; if (dx * dx + dz * dz > k.R2 || cnt[ki] >= k.im.instanceMatrix.count) continue; k.im.instanceMatrix.array.set(it[2], cnt[ki] * 16); k.im.instanceColor.array[cnt[ki] * 3] = it[3]; k.im.instanceColor.array[cnt[ki] * 3 + 1] = it[4]; k.im.instanceColor.array[cnt[ki] * 3 + 2] = it[5]; cnt[ki]++; } });
  }
  K.forEach((k, ki) => { k.im.count = cnt[ki]; k.im.instanceMatrix.needsUpdate = true; k.im.instanceColor.needsUpdate = true; });
  if (UNDER.cells.size > 1600) { for (const [key] of UNDER.cells) { const i = Math.round(key / 8192), j = key - i * 8192; if (Math.hypot(i - ci, j - cj) > n + 6) UNDER.cells.delete(key); } }
}

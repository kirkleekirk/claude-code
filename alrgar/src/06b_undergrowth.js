// =====================================================================================
// WORLD — what grows and lies on the ground near you: sword ferns, long grass, salal, dead
// weeds, fallen twigs, mossy logs and old stumps, loose maple leaves. Seeded 9 m cells around
// the camera, so it is the same every time and only what is close is ever drawn.
// =====================================================================================
const UNDER = { cs: 9, cells: new Map(), kinds: null, last: new THREE.Vector3(1e9, 0, 0), todo: false, trees: new Map(), firs: new Map() };
function fernGeo(low) { // a sword fern: narrow fronds from one crown, the young ones upright in the middle, the old ones arching over to the ground, some of them brown
  const b = meshBuf(), r = mulberry32(404), n = low ? 17 : 26, ns = low ? 4 : 6, X = low ? [-1, 1] : [-1, 0, 1], nx = X.length;
  for (let k = 0; k < n; k++) { const old = k / (n - 1), a = k * 2.39996 + (r() - 0.5) * 0.4, L = lerp(0.82, 1.12, Math.sqrt(old)) * (0.85 + r() * 0.3), w = (0.05 + r() * 0.013) * (low ? 1.12 : 1), ca = Math.cos(a), sa = Math.sin(a), tw = (r() - 0.5) * 0.5, sh0 = 0.72 + r() * 0.42, dead = old > 0.8 && r() < 0.45, base = b.pos.length / 3, bend = lerp(1.25, 1.95, old) * (0.85 + r() * 0.3) / ns; let x = 0.03 + 0.03 * old, y = 0.02, e = lerp(1.36, 0.7, old) + (r() - 0.5) * 0.16;
    for (let i = 0; i <= ns; i++) { const t = i / ns, ww = w * (0.55 + 0.75 * Math.min(1, t * 3)), px = -Math.sin(e), py = Math.cos(e); for (const s of X) { const lift = 0.3 * Math.abs(s) * ww, sx = s * ww, roll = tw * t * sx; b.pos.push(ca * (x + px * lift) - sa * sx, Math.max(0.015, y + py * lift + roll), sa * (x + px * lift) + ca * sx); b.nor.push(ca * (px * 0.8 + 0.1) - sa * s * 0.28, 0.35 + py * 0.75, sa * (px * 0.8 + 0.1) + ca * s * 0.28); b.uv.push(0.125 + s * 0.123, 0.01 + t * 0.98); const c = lerp(0.32, 1.08, Math.pow(t, 0.7)) * sh0; b.col.push(...(dead ? [c * 1.9, c * 0.86, c * 0.62] : [c, c, c])); }
      if (i) for (let j = 0; j < nx - 1; j++) { const q = base + i * nx + j; b.idx.push(q - nx, q - nx + 1, q, q, q - nx + 1, q + 1); } x += Math.cos(e) * L / ns; y += Math.sin(e) * L / ns; e -= bend * (0.6 + 0.8 * t); } }
  return bufGeo(b);
}
function crossGeo(u0, v0, u1, v1, w, h, n, spread, foot = 0.42) { // n crossed cards that fan out from a narrow foot; the normals point up so the plants take the light of the ground they stand on
  const b = meshBuf(), r = mulberry32(Math.round(u0 * 1000) + n), nx = 3;
  for (let k = 0; k < n; k++) { const a = k * Math.PI / n + r() * 0.4, ca = Math.cos(a), sa = Math.sin(a), ox = (r() - 0.5) * spread, oz = (r() - 0.5) * spread, ln = (r() - 0.5) * 0.25, base = b.pos.length / 3;
    for (const v of [0, 0.4, 1]) for (let i = 0; i <= nx; i++) { const s = i / nx * 2 - 1, f = lerp(foot, 1, Math.pow(v, 0.7)), bow = 0.05 * (1 - s * s) * (1 - v) * 0.5, y = v * h - 0.03 * (1 - v) * s * s; b.pos.push(ox * (0.4 + 0.6 * v) + ca * s * f * w / 2 - sa * (ln * v + bow), y, oz * (0.4 + 0.6 * v) + sa * s * f * w / 2 + ca * (ln * v + bow)); b.nor.push(-sa * 0.2, 0.98, ca * 0.2); b.uv.push(lerp(u0, u1, i / nx), lerp(v0, v1, v)); const c = [0.5, 0.86, 1.08][v === 0 ? 0 : v < 1 ? 1 : 2]; b.col.push(c, c, c); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < nx; i++) { const p = base + j * (nx + 1) + i; b.idx.push(p, p + 1, p + nx + 2, p, p + nx + 2, p + nx + 1); } }
  return bufGeo(b);
}
function swardGeo(n) { // two metres of rank grass as one piece: cards of green and bleached blades standing every way, tall in the middle and thinning to nothing at the rim
  const b = meshBuf(), r = mulberry32(515), nx = 3;
  for (let k = 0; k < n; k++) { const q = Math.sqrt((k + 0.4) / n), a = k * 2.4 + r() * 0.5, ox = Math.cos(a) * q * 0.95, oz = Math.sin(a) * q * 0.95, t = r() * 6.28, ca = Math.cos(t), sa = Math.sin(t), h = lerp(1.18, 0.6, q * q) * (0.8 + r() * 0.4), w = 0.72 + r() * 0.3, dry = r() < 0.45, u0 = dry ? 0.628 : 0.252, u1 = dry ? 0.998 : 0.622, fl = r() < 0.5, ln = (r() - 0.5) * 0.3, base = b.pos.length / 3, sh = 0.85 + r() * 0.25;
    for (const v of [0, 0.4, 1]) for (let i = 0; i <= nx; i++) { const s = i / nx * 2 - 1, f = lerp(1.25, 1, v); b.pos.push(ox + ca * s * f * w / 2 - sa * ln * v, v * h - 0.05, oz + sa * s * f * w / 2 + ca * ln * v); b.nor.push(-sa * 0.15, 0.98, ca * 0.15); b.uv.push(lerp(u0, u1, fl ? 1 - i / nx : i / nx), lerp(0.03, 0.5, v)); const c = [0.5, 0.95, 1.25][v === 0 ? 0 : v < 1 ? 1 : 2] * sh; b.col.push(c, c, c); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < nx; i++) { const p = base + j * (nx + 1) + i; b.idx.push(p, p + 1, p + nx + 2, p, p + nx + 2, p + nx + 1); } }
  return bufGeo(b);
}
function looseLeafGeo() { // a dozen single leaves, each a little curled
  const b = meshBuf(), r = mulberry32(1210);
  for (let k = 0; k < 13; k++) { const d = Math.sqrt(r()) * 1.25, a = r() * 6.28, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.075 + r() * 0.055, q = r() * 6.28, cq = Math.cos(q) * s, sq = Math.sin(q) * s, i = Math.floor(r() * 9), u = 0.5 + (i % 3) * 0.166, v = 0.5 - (Math.floor(i / 3) + 1) * 0.166, tl = r() * 0.05, base = b.pos.length / 3, sh = 0.75 + r() * 0.4;
    for (const [p, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.pos.push(x + cq * p - sq * w, 0.012 + (p > 0 ? tl : 0) + (w > 0 ? tl * 0.5 : 0), z + sq * p + cq * w); b.nor.push(0, 1, 0); b.uv.push(u + (p * 0.5 + 0.5) * 0.16, v + (w * 0.5 + 0.5) * 0.16); b.col.push(sh, sh, sh); }
    b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); }
  return bufGeo(b);
}
function litterGeo() { // needles and twigs shed under a tree: a loose-edged patch that lies on the lawn
  const b = meshBuf(), ed = [], R = 2.1, rg = [0, 0.4, 0.7, 1], n = 14; rg.forEach((q, i) => { for (let k = 0; k <= n; k++) { const a = k / n * 6.28318; b.pos.push(Math.cos(a) * q * R, i === 3 ? -0.03 : 0, Math.sin(a) * q * R); b.nor.push(0, 1, 0); b.uv.push(Math.cos(a) * q * R / 2.5, Math.sin(a) * q * R / 2.5); const c = lerp(0.82, 1.05, q); b.col.push(c, c, c); ed.push((1 - q) * R); if (i && k) { const d = i * (n + 1) + k, p = d - n - 1; b.idx.push(p - 1, d - 1 + 0, p, p, d - 1, d); } } });
  const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', b.pos, 3], ['normal', b.nor, 3], ['uv', b.uv, 2], ['color', b.col, 3], ['aEdge', ed, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); g.setIndex(b.idx.map((v, i) => (i % 3 === 1 ? b.idx[i + 1] : i % 3 === 2 ? b.idx[i - 1] : v))); if (up3(g) < 0) g.setIndex(b.idx); return g;
}
const up3 = (g) => { const p = g.attributes.position, ix = g.index.array, k = 30, A = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(p, ix[k * 3 + i])); return A[1].sub(A[0]).cross(A[2].sub(A[0])).y; };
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
  const def = { fern: [fernGeo(low), plant(36 * k, 0.05), 36 * k, 300], tuft: [crossGeo(0.252, 0.002, 0.622, 0.5, 0.95, 0.82, low ? 2 : 3, 0.2), plant(27 * k, 0.1), 27 * k, 620], dry: [crossGeo(0.628, 0.002, 0.998, 0.5, 1.0, 0.95, low ? 2 : 3, 0.2), plant(30 * k, 0.1), 30 * k, 460], salal: [makeShrubGeo(4, 7, low ? 13 : 20), plant(44 * k, 0.03, { sheen: 0.22, rough: 0.62 }), 44 * k, 150], sward: [swardGeo(low ? 8 : 14), plant(34 * k, 0.09), 34 * k, 230], weed: [crossGeo(0.752, 0.502, 0.998, 0.998, 0.6, 1.15, 2, 0.1, 0.7), plant(30 * k, 0.06), 30 * k, 170],
    stick: [(() => { const b = meshBuf(); bufTube(b, [V3(-0.5, 0.02, 0), V3(-0.1, 0.05, 0.04), V3(0.5, 0.03, -0.05)], [0.022, 0.017, 0.006], 3, 1, [0.8, 0.8, 0.8]); bufTube(b, [V3(0, 0.05, 0.03), V3(0.28, 0.07, 0.2)], [0.012, 0.004], 3, 1, [0.8, 0.8, 0.8]); return bufGeo(b); })(), nearGround(wetMat({ tex: TEX.bark, vcol: true, wetDark: 0.6, wetRough: 0.5 }), 24 * k, 0), 24 * k, 150], log: [makeLogGeo(31, { sides: low ? 10 : 14, rings: low ? 5 : 8, bend: 0.45, moss: 1, rep: [3, 6] }), wood(85 * k), 85 * k, 60], litter: [litterGeo(), nearGround(wetMat({ tex: SCAN.duff || TEX.ground, vcol: true, fray: 1.1, norm: 0.115, puddles: 0, wetDark: 0.7, wetRough: 0.85, wetReflect: 0.03, envI: 0.55, polygonOffset: true }), 60 * k, 0), 60 * k, 90], stump: [stumpGeo(), wood(70 * k), 70 * k, 50],
    leaf: [looseLeafGeo(), nearGround(foliageMat({ map: mapleTex(), vcol: true, fold: 2, sheen: 0.8, rough: 0.42, cut: 0.4, bias: 0.5 }), 24 * k, 0), 24 * k, 170] };
  UNDER.kinds = Object.entries(def).map(([id, [geo, mat, R, n]]) => { const im = new THREE.InstancedMesh(geo, mat, Math.round(n * cap)); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = !low && ['fern', 'salal', 'log', 'stump'].includes(id); im.layers.set(LAYER_FINE); scene.add(im); return { id, im, R2: R * R }; });
  for (const t of FOREST.list) { const key = Math.floor(t.x / 9) + ':' + Math.floor(t.z / 9); if (!UNDER.firs.has(key)) UNDER.firs.set(key, []); UNDER.firs.get(key).push(t); }
  buildTurf();
  UNDER.R = Math.max(...UNDER.kinds.filter((q) => !['log', 'stump', 'litter'].includes(q.id)).map((q) => Math.sqrt(q.R2))); UNDER.Rbig = 85 * k;
  for (const t of YARD_TREES) if (t.kind !== 1) { const key = Math.floor(t.x / 9) + ':' + Math.floor(t.z / 9); if (!UNDER.trees.has(key)) UNDER.trees.set(key, []); UNDER.trees.get(key).push(t); }
}
const WEEDS = [];   // what comes up through cracks and along old walls, planted by hand: [kind, x, y, z, size]
const addWeed = (kind, x, y, z, s = 1) => WEEDS.push([kind, x, y, z, s]);
function underCell(ci, cj) {
  const e0 = new THREE.Euler(), cs = UNDER.cs, r = mulberry32(((ci * 73856093) ^ (cj * 19349663)) >>> 0), out = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const put = (id, x, y, z, sx, sy, sz, ry, tint = 1, tilt = 0, warm = 0) => { m.compose(pv.set(x, y, z), q.setFromEuler(e.set(tilt, ry, 0, 'YXZ')), sv.set(sx, sy, sz)); (out[id] || (out[id] = [])).push([x, z, Float32Array.from(m.elements), tint * (1 + warm), tint, tint * (1 - warm)]); };
  if (WEEDS.length) { if (!WEEDS.cells) { WEEDS.cells = new Map(); for (const w of WEEDS) { const k = Math.floor(w[1] / cs) + ':' + Math.floor(w[3] / cs); if (!WEEDS.cells.has(k)) WEEDS.cells.set(k, []); WEEDS.cells.get(k).push(w); } } for (const [id, x, y, z, k] of WEEDS.cells.get(ci + ':' + cj) || []) { const h = Math.abs(Math.sin(x * 12.9 + z * 78.2)); put(id, x, y, z, k * (0.85 + 0.3 * h), k * (0.8 + 0.4 * h), k * (0.85 + 0.3 * h), h * 40, 0.75 + 0.3 * h); } }
  const maples = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = UNDER.trees.get((ci + i) + ':' + (cj + j)); if (L) maples.push(...L); }
  if (maples.length) for (let k = 0; k < 9; k++) { const x = (ci + r()) * cs, z = (cj + r()) * cs, g = occGet(x, z), ry = r() * 6.28, dm = Math.min(...maples.map((t) => Math.hypot(t.x - x, t.z - z) / t.s)); if (g === 2 || dm > 8.5 || r() < dm / 11) continue; const y = groundHeight(x, z); if (Math.abs(y - terrainHeight(x, z)) < 0.3) put('leaf', x, y + 0.012, z, 1, 1, 1, ry, 0.8 + r() * 0.35); }
  for (const t of UNDER.firs.get(ci + ':' + cj) || []) { // what gathers at the foot of a fir: shed needles where it stands on grass, ferns and dead sticks between the roots
    const lawn = clamp(Math.max(openAt(t.x, t.z), coreMask(t.x, t.z) * 0.9), 0, 1), R = 0.62 * t.s, h = (u, v) => drawnHeight(t.x + u, t.z + v), y0 = h(0, 0), S = t.s * (0.9 + r() * 0.35); if (y0 < WORLD.waterLevel + 1.5) continue;
    if (t.kind !== 3 && lawn > 0.55) { q.setFromUnitVectors(UP, pv.set(h(-1.4, 0) - h(1.4, 0), 2.8, h(0, -1.4) - h(0, 1.4)).normalize()); m.compose(pv.set(t.x, y0 + 0.045, t.z), q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * 6.28)), sv.set(S, 1, S)); const k = 0.85 + r() * 0.3; (out.litter || (out.litter = [])).push([t.x, t.z, Float32Array.from(m.elements), k, k, k]); }
    for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) { const a = r() * 6.28, d = R + 0.3 + r() * 0.8, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, b = r(), f = lawn > 0.5 ? 0.42 : 0.75 + r() * 0.35, tn = 0.75 + r() * 0.35; if (occGet(x, z) === 1 || occGet(x, z) === 3 || paved(x, z)) continue; put(lawn > 0.5 ? (b < 0.5 ? 'tuft' : 'dry') : b < 0.55 ? 'fern' : b < 0.8 ? 'stick' : 'tuft', x, h(Math.cos(a) * d, Math.sin(a) * d) - 0.04, z, f, f, f, r() * 6.28, tn); } }
  if (Math.abs((ci + 0.5) * cs) < 60 && (cj + 0.5) * cs > -222 && (cj + 0.5) * cs < 222) return out;       // downtown is paved
  for (let k = 0; k < 46; k++) {
    const x = (ci + r()) * cs, z = (cj + r()) * cs, a = r(), b = r(), ry = r() * 6.28, sz = 0.72 + r() * 0.6, tn = 0.78 + r() * 0.4; if (occGet(x, z)) continue;
    const nr = nearestRoad(x, z), d = nr ? nr.d - nr.half : 99; if (d < 1.2) continue; const s = Math.min(x - shoreX(z), mainlandX(z) - x); if (s > -3) continue;
    const lawn = clamp(Math.max(openAt(x, z), coreMask(x, z) * 0.9), 0, 1), wild = 1 - lawn, patch = fbm(x * 0.07, z * 0.07, 2, 61), y = () => drawnHeight(x, z) - 0.04; let id = null, f = 1;
    if (s > -15) id = a < 0.62 ? 'dry' : a < 0.74 ? 'weed' : a < 0.8 ? 'tuft' : null;                                                                    // the bluff above the beach
    else if (wild > 0.5 && d < 5.5 && !(nr && nr.road.spec.was)) { if (a > 0.86 && d > 3.0) id = 'fern'; else if (a < 0.1) id = 'weed'; else continue; }  // the verge: its grass comes below
    else if (wild > 0.5) id = a < 0.05 + 0.34 * smooth(0.36, 0.62, patch) ? 'fern' : a > 0.44 && a < 0.46 + 0.16 * smooth(0.42, 0.66, 1 - patch) ? 'salal' : a > 0.68 && a < 0.79 ? 'stick' : a > 0.79 && a < 0.86 ? 'tuft' : a > 0.985 ? (b < 0.4 ? 'stump' : 'log') : null;
    else { const wall = occGet(x + 2, z) === 2 || occGet(x - 2, z) === 2 || occGet(x, z + 2) === 2 || occGet(x, z - 2) === 2; if (!paved(x, z) && (wall ? a < 0.3 : a < 0.014 * smooth(0.62, 0.8, patch))) { id = b < 0.6 ? 'tuft' : b < 0.92 ? 'dry' : 'weed'; f = wall ? 0.42 : 0.26; } }   // lawns: only what the mower misses
    if (!id) continue; const w = (b - 0.5) * 0.14;
    if (id === 'log') { const len = 4 + r() * 9, R = 0.2 + r() * 0.3, c = Math.cos(ry), sn = Math.sin(ry); if (occRectMax(x, z, len + 1, 2, ry) || d < len / 2 + 1.5) continue; const H = [0, 1, 2, 3, 4, 5, 6].map((i) => { const u = (i / 6 - 0.5) * len; return drawnHeight(x + c * u, z - sn * u); }), h0 = H[0], h1 = H[6]; let gap = 0, rise = 0; H.forEach((v, i) => { const e = lerp(h0, h1, i / 6) - v; gap = Math.max(gap, e); rise = Math.max(rise, -e); }); if (gap + rise > R * 1.3) continue; m.compose(pv.set(x, (h0 + h1) / 2 - gap * 0.75 + R * 0.55, z), q.setFromEuler(e.set(0, ry, Math.atan2(h1 - h0, len), 'YXZ')), sv.set(len, R, R)); (out.log || (out.log = [])).push([x, z, Float32Array.from(m.elements), tn, tn, tn]); }
    else if (id === 'stump') { const R = 0.34 + r() * 0.42; put(id, x, y(), z, R, 0.7 + r() * 0.5, R, ry, tn); }
    else if (id === 'stick') put(id, x, y() + 0.03, z, 0.8 + r() * 1.7, 1, 1, ry, tn);
    else if (id === 'salal') put(id, x, y(), z, sz * (1.05 + 0.5 * b), sz * 1.25 * (0.75 + r() * 0.5), sz * (1.55 - 0.5 * b), ry, tn * 0.76, 0, w * 0.5 - 0.06);
    else put(id, x, y(), z, sz * f, sz * f * (0.85 + r() * 0.35), sz * f, ry, tn, 0, w);
  }
  // the verge: grass nobody mows, in drifts. Tall and thick in the middle of a drift, low and thin where it runs out, green in the damp stretches and bleached in the dry ones
  const mx = (ci + 0.5) * cs, mz = (cj + 0.5) * cs, near = nearestRoad(mx, mz); if (!near || near.d - near.half > 12) return out;
  const wildAt = (x, z) => Math.max(openAt(x, z), coreMask(x, z) * 0.9) < 0.5 && Math.min(x - shoreX(z), mainlandX(z) - x) < -15, side = (x, z) => { const n = nearestRoad(x, z); return n ? n.d - n.half : 99; }, thick = (x, z, d) => smooth(0.4, 0.6, fbm(x * 0.21, z * 0.21, 2, 33)) * smooth(1.6, 3.0, d) * (1 - 0.85 * smooth(4.6, 7.5, d)), up = new THREE.Vector3();
  for (let k = 0; k < 17; k++) {
    const x = (ci + r()) * cs, z = (cj + r()) * cs, a = r(), b = r(), ry = r() * 6.28, sz = 0.78 + r() * 0.42, d = side(x, z); if (d < 2.3 || d > 8 || !wildAt(x, z) || occGet(x, z) || occGet(x + 0.8, z) || occGet(x - 0.8, z) || occGet(x, z + 0.8) || occGet(x, z - 0.8)) continue; const q0 = thick(x, z, d); if (a > q0 * 1.15) continue;
    const e = 0.8; up.set(drawnHeight(x - e, z) - drawnHeight(x + e, z), 2 * e, drawnHeight(x, z - e) - drawnHeight(x, z + e)).normalize(); const h = lerp(0.6, 1.05, q0) * sz, tn = 0.86 + 0.3 * b; m.compose(pv.set(x, drawnHeight(x, z) - 0.02, z), new THREE.Quaternion().setFromUnitVectors(UP, up).multiply(q.setFromEuler(e0.set(0, ry, 0))), sv.set(sz, h, sz)); (out.sward || (out.sward = [])).push([x, z, Float32Array.from(m.elements), tn * 1.04, tn, tn * 0.94]);
  }
  for (let k = 0; k < 60; k++) {
    const x = (ci + r()) * cs, z = (cj + r()) * cs, a = r(), b = r(), ry = r() * 6.28, sz = 0.7 + r() * 0.5, d = side(x, z); if (d < 1.4 || d > 8 || occGet(x, z) || !wildAt(x, z)) continue; const q0 = Math.max(thick(x, z, d), 0.5 * thick(x, z, d + 1.1)); if (a > 0.05 + 0.75 * q0) continue;
    const h = lerp(0.34, 0.8, q0) * sz; put(fbm(x * 0.09, z * 0.09, 2, 34) + (b - 0.5) * 0.4 > 0.5 ? 'dry' : 'tuft', x, drawnHeight(x, z) - 0.06, z, sz, h, sz, ry, 0.74 + 0.36 * r(), 0, (b - 0.5) * 0.16);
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
    K.forEach((k, ki) => { const L = C2[k.id]; if (!L || (d2 > (nn + 1) * (nn + 1) && k.id !== 'log' && k.id !== 'stump' && k.id !== 'litter')) return; for (const it of L) { const dx = it[0] - c.x, dz = it[1] - c.z; if (dx * dx + dz * dz > k.R2 || cnt[ki] >= k.im.instanceMatrix.count) continue; k.im.instanceMatrix.array.set(it[2], cnt[ki] * 16); k.im.instanceColor.array[cnt[ki] * 3] = it[3]; k.im.instanceColor.array[cnt[ki] * 3 + 1] = it[4]; k.im.instanceColor.array[cnt[ki] * 3 + 2] = it[5]; cnt[ki]++; } });
  }
  K.forEach((k, ki) => { k.im.count = cnt[ki]; k.im.instanceMatrix.needsUpdate = true; k.im.instanceColor.needsUpdate = true; });
  if (UNDER.cells.size > 1600) { for (const [key] of UNDER.cells) { const i = Math.round(key / 8192), j = key - i * 8192; if (Math.hypot(i - ci, j - cj) > n + 6) UNDER.cells.delete(key); } }
}

// ---------- turf: grass blades round your feet wherever the ground is grass ----------
const TURF = { cs: 3.2, cells: new Map(), im: null, R: 0, last: new THREE.Vector3(1e9, 0, 0), todo: false };
function turfGeo(n) { // one patch 0.46 m across: every blade a single bent sliver, dark at the root
  const r = mulberry32(909), pos = [], nor = [], col = [];
  for (let k = 0; k < n; k++) { const x = (r() - 0.5) * 0.46, z = (r() - 0.5) * 0.46, a = r() * 6.28, w = 0.0028 + r() * 0.0024, h = 0.04 + r() * r() * 0.075, l = h * (0.25 + r() * 0.9), b = r() * 6.28, ca = Math.cos(a) * w, sa = Math.sin(a) * w, dry = r() < 0.2, t = dry ? [1.5, 1.16, 0.95] : [1.0, 1.14, 0.86], s = 0.85 + r() * 0.4;
    pos.push(x - ca, -0.012, z - sa, x + ca, -0.012, z + sa, x + Math.cos(b) * l, h, z + Math.sin(b) * l); for (let i = 0; i < 3; i++) { nor.push(Math.cos(b) * 0.22, 0.97, Math.sin(b) * 0.22); const c = (i < 2 ? 0.55 : 1.35) * s; col.push(c * t[0], c * t[1], c * t[2]); } }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
function buildTurf() {
  if (QS.get('turf') === '0' || !TERRA.mix) return; const low = P().tex < 1024, g = scanGain('grass') || [1, 1, 1], c = SCAN_CAL.grass, m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, envMapIntensity: 0.6, color: new THREE.Color(c[0] * g[0], c[1] * g[1], c[2] * g[2]).multiplyScalar(1.12) });
  TURF.R = low ? 6.5 : 11.5; TURF.cap = low ? 950 : 2700;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal ); nonPerturbedNormal = normal;'); };   // both sides of a blade take the light of the lawn
  m.customProgramCacheKey = () => 'turf';
  const im = TURF.im = new THREE.InstancedMesh(turfGeo(low ? 26 : 40), nearGround(m, TURF.R, 0.9), TURF.cap); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.layers.set(LAYER_FINE); scene.add(im);
}
function turfCell(ci, cj) {
  const cs = TURF.cs, r = mulberry32(((ci * 83492791) ^ (cj * 29765087)) >>> 0), n = 8, st = cs / n, x0 = ci * cs, z0 = cj * cs, out = [], c = new THREE.Color(), w = [0, 0, 0, 0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), nv = new THREE.Vector3(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), laid = LAWNS.filter((L) => L.x1 > x0 && L.x0 < x0 + cs && L.z1 > z0 && L.z0 < z0 + cs), near = laid.length ? COLLIDERS.filter((b) => b.x1 > x0 - 1 && b.x0 < x0 + cs + 1 && b.z1 > z0 - 1 && b.z0 < z0 + cs + 1) : [];
  if (!laid.length && Math.abs(x0 + cs / 2) < 9.5 && Math.abs(z0) < 206) return out;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i + r()) * st, z = z0 + (j + r()) * st, a = r(), b = r(), h = r(), L = laid.find((k) => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && (!k.in || k.in(x, z))), occ = occGet(x, z); if (paved(x, z)) continue; if (!L && (occ === 1 || occ === 2 || occ === 3 || occ === 4)) { if (occ !== 1) continue; }
    let y, g, tall = 1; if (L) { if (near.some((k) => (k.ry !== undefined ? inObb(k, x, z, 0.02) : x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1))) continue; y = L.y(x, z); g = 0.9; w[0] = 0; c.setRGB(1, 1, 1); nv.set(0, 1, 0); }
    else { y = drawnHeight(x, z); const e = 0.4; nv.set(terrainHeight(x - e, z) - terrainHeight(x + e, z), 2 * e, terrainHeight(x, z - e) - terrainHeight(x, z + e)); const sl = 1 - nv.y / nv.length(); nv.normalize(); TERRA.mix(x, y, z, sl, c, w); g = (1 - 0.92 * w[0]) * (1 - w[1]) * (1 - w[2]) * (1 - w[3]); const nr = nearestRoad(x, z), d = nr ? nr.d - nr.half : 9; if (d < 0.75) continue; tall = 1 + 0.9 * smooth(3.4, 1.4, d) + (occGet(x + 1, z) === 2 || occGet(x - 1, z) === 2 || occGet(x, z + 1) === 2 || occGet(x, z - 1) === 2 ? 0.7 : 0); }
    if (g < 0.12 || a > g * 1.15) continue; q.setFromUnitVectors(UP, nv).multiply(q2.setFromAxisAngle(UP, b * 6.28)); const s = 0.85 + h * 0.4; m.compose(pv.set(x, y, z), q, sv.set(s, s * tall * (0.7 + 0.6 * g) * (0.8 + 0.5 * h), s)); const k = 0.86 + b * 0.28; out.push([x, z, Float32Array.from(m.elements), c.r * k, c.g * k, c.b * k]); }
  return out;
}
function updateTurf(force) {
  const T = TURF, c = camera.position; if (!T.im) return; if (!force && !T.todo && Math.hypot(c.x - T.last.x, c.z - T.last.z) < 0.8 && Math.abs(c.y - T.last.y) < 2) return; T.last.copy(c); T.todo = false;
  if (c.y - terrainHeight(c.x, c.z) > 9) { T.im.count = 0; return; } const cs = T.cs, ci = Math.floor(c.x / cs), cj = Math.floor(c.z / cs), n = Math.ceil(T.R / cs), t0 = performance.now(), need = []; let k = 0;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const dx = Math.max(0, Math.abs((ci + i + 0.5) * cs - c.x) - cs / 2), dz = Math.max(0, Math.abs((cj + j + 0.5) * cs - c.z) - cs / 2); if (dx * dx + dz * dz < T.R * T.R) need.push([dx * dx + dz * dz, ci + i, cj + j]); } need.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of need) { const key = i * 8192 + j; let L = T.cells.get(key); if (!L) { if (!force && performance.now() - t0 > 3) { T.todo = true; continue; } T.cells.set(key, L = turfCell(i, j)); } for (const it of L) { if (k >= T.cap) break; const dx = it[0] - c.x, dz = it[1] - c.z; if (dx * dx + dz * dz > T.R * T.R) continue; T.im.instanceMatrix.array.set(it[2], k * 16); T.im.instanceColor.array[k * 3] = it[3]; T.im.instanceColor.array[k * 3 + 1] = it[4]; T.im.instanceColor.array[k * 3 + 2] = it[5]; k++; } }
  T.im.count = k; T.im.instanceMatrix.needsUpdate = true; T.im.instanceColor.needsUpdate = true; if (T.cells.size > 900) for (const key of [...T.cells.keys()].slice(0, 300)) T.cells.delete(key);
}

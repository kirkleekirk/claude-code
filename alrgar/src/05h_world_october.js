
// =====================================================================================
// WORLD — October 1996: pumpkins and jack-o'-lanterns, corn stalks, hay, scarecrows, fallen
// leaves, posters on every pole (MISSING: BECKY LINDQUIST), the festival banner over Main Street
// =====================================================================================
const OCT = { pumpkins: [], lanterns: [], bales: [], leaves: [], posters: [], stalks: [], lanternMat: null };
// a jack-o'-lantern to stand next to: the skin is laid rib by rib, the cuts follow it, their rims show the pale flesh and the light is hottest where the candle is
function carvedPumpkin(F, x, y, z, ry, s, skinB = 'rVinyl', glowB = 'rGlow') {
  const A = 60, N = 20, pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), skin = C(0xb8581a), deep = C(0x6a2a0a), pale = C(0x94702c);
  const at = (a, th, out = 0) => {   // a point of the skin: a runs round it (0 = the front), th from the crown down
    const f = ((a / 6.28319 * 10 + 0.5) % 1 + 1) % 1, rib = Math.sqrt(Math.sin(Math.PI * clamp(f, 0.004, 0.996))), si = Math.pow(Math.sin(th), 0.9), cy = Math.cos(th), n = 0.5 + 0.5 * Math.sin(a * 3 + 1.3) * Math.sin(th * 2.2 + a), r = 0.226 * si * (1 - 0.13 * (1 - rib) * Math.sqrt(si)) * (0.97 + 0.05 * n) + out;
    return { p: [Math.sin(a) * r, 0.136 + 0.166 * Math.sign(cy) * Math.pow(Math.abs(cy), 0.85) - (cy > 0 ? 0.055 : -0.03) * Math.exp(-(si * si) / 0.17), Math.cos(a) * r], rib, n, cy };
  };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) { const q = at(i / A * 6.28319, Math.PI * j / N); pos.push(...q.p); uv.push(i / A, 1 - j / N); c.copy(deep).lerp(skin, 0.25 + 0.75 * q.rib).lerp(pale, q.cy > 0.75 ? (q.cy - 0.75) * 1.4 : 0).multiplyScalar(0.84 + 0.26 * q.n); col.push(c.r, c.g, c.b); if (j < N && i < A) { const o = j * (A + 1) + i; idx.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2); } }
  { const o = pos.length / 3, S = 10, K = 6; for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) { const t = k / K, a = i / S * 6.28319, q = (k === 0 ? 0.05 : 0.026 - 0.004 * t + (k === K ? 0.008 : 0)) * (i % 2 ? 0.8 : 1); pos.push(0.05 * t * t + Math.cos(a) * q, 0.246 + 0.115 * t - 0.03 * t * t, 0.02 * t * t - Math.sin(a) * q); uv.push(0.75, 0.02); c.set(k === K ? 0x8a7650 : 0x4e4a22).multiplyScalar(i % 2 ? 0.7 : 1); col.push(c.r, c.g, c.b); if (k < K && i < S) { const e = o + k * (S + 1) + i; idx.push(e, e + 1, e + S + 1, e + 1, e + S + 2, e + S + 1); } }
    const e = pos.length / 3; pos.push(0.05, 0.333, 0.02); uv.push(0.75, 0.02); c.set(0x8a7650); col.push(c.r, c.g, c.b); for (let i = 0; i < S; i++) idx.push(e, e - S - 1 + i, e - S + i); }
  const M = F.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(s, s, s)));
  const put = (b, P, U, Co, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Co, 3)); g.setIndex(I); g.computeVertexNormals(); TOWN.b[b].addMatrix(g, M, null, true); };
  put(skinB, pos, uv, col, idx);
  // the face, cut by somebody who took their time: triangle eyes that look a little worried, a crooked grin with three teeth
  const k = 0.0122, mid = 1.62, eye = [[-36, 9], [-12, 13], [-22, 33]], grin = [[-41, -13], [-29, -20], [-26, -12], [-16, -13], [-15, -23], [-3, -24], [9, -23], [10, -14], [20, -13], [23, -20], [31, -18], [41, -10], [35, -28], [24, -37], [13, -41], [12, -33], [2, -33], [1, -42], [-12, -41], [-25, -36], [-34, -28]];
  const cuts = [eye, eye.map(([a, b]) => [-a + 1, b + 1.5]).reverse(), [[-6, -3], [6, -2], [0, 8]], grin], ccw = (P) => P.reduce((t, [a, b], i) => { const [e, f] = P[(i + 1) % P.length]; return t + a * f - e * b; }, 0) > 0;
  const lay = (P, out, shade, b) => { const Q = [], U = [], Co = [], I = [], tri = (a, b2, c2, d) => { if (d) { const h = (m, n) => [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2], e = h(a, b2), f = h(b2, c2), g = h(c2, a); tri(a, e, g, d - 1); tri(e, b2, f, d - 1); tri(g, f, c2, d - 1); tri(e, f, g, d - 1); return; } for (const v of [a, b2, c2]) { I.push(Q.length / 3); Q.push(...at(v[0] * k, mid - v[1] * k, out).p); U.push(0, 0); Co.push(...shade(v)); } };
    for (const [a, b2, c2] of THREE.ShapeUtils.triangulateShape(P.map(([a, b2]) => new THREE.Vector2(a, b2)), [])) tri(P[a], P[b2], P[c2], 3); put(b, Q, U, Co, I); };
  for (let P of cuts) { if (!ccw(P)) P = P.slice().reverse(); const n = P.length, wide = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e), lf = Math.hypot(...f), m = [e[1] / le + f[1] / lf, -e[0] / le - f[0] / lf], d = 2.1 * 2 / Math.max(0.9, m[0] * m[0] + m[1] * m[1]); return [p[0] + m[0] * d, p[1] + m[1] * d]; });
    lay(wide, 0.003, () => [0.42, 0.2, 0.05], skinB); lay(P, 0.0062, ([a, b]) => { const h = Math.exp(-(a * a + (b + 20) * (b + 20)) / 900), up = clamp((b + 45) / 90, 0, 1); return [lerp(0.95, 1.25, h), lerp(0.36, 0.78, h) * (1 - 0.15 * up), lerp(0.05, 0.24, h)]; }, glowB); }
}
function pumpkinGeo(far = false) {   // ten fat ribs pinched at the grooves, a sunken crown, a ridged stem bent over; the front rib carries the carved face
  const lo = far || P().tex < 1024, per = far ? 1 : lo ? 3 : 4, A = 10 * per, N = far ? 5 : lo ? 9 : 14, pos = [], uv = [], col = [], idx = [], skin = C(0xdc7420), deep = C(0x9c420e), pale = C(0xb08a34), c = new THREE.Color();
  for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) {
    const th = Math.PI * j / N, a = i / A * 6.28319, f = (i % per) / per, rib = far ? 0.75 : Math.sqrt(Math.sin(Math.PI * f)), s = Math.pow(Math.sin(th), 0.9), y = Math.cos(th), n = 0.5 + 0.5 * Math.sin(a * 3 + 1.3) * Math.sin(th * 2.2 + a), rr2 = 0.226 * s * (1 - 0.13 * (1 - rib) * Math.sqrt(s)) * (0.97 + 0.05 * n);
    pos.push(-Math.cos(a) * rr2, 0.152 + 0.166 * Math.sign(y) * Math.pow(Math.abs(y), 0.85) - (y > 0 ? 0.055 : -0.03) * Math.exp(-(s * s) / 0.17), Math.sin(a) * rr2); uv.push(i / A, 1 - j / N);
    c.copy(deep).lerp(skin, 0.25 + 0.75 * rib).lerp(pale, y > 0.75 ? (y - 0.75) * 1.4 : 0).multiplyScalar(0.86 + 0.24 * n); col.push(c.r, c.g, c.b);
    if (j < N && i < A) { const q = j * (A + 1) + i; idx.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } }
  { const o = pos.length / 3, S = far ? 3 : 6, L = far ? 1 : 5; for (let k = 0; k <= L; k++) for (let i = 0; i <= S; i++) { const t = k / L, a = i / S * 6.28319, q = (k === 0 ? 0.05 : 0.026 - 0.004 * t + (k === L ? 0.008 : 0)) * (i % 2 ? 0.78 : 1); pos.push(0.05 * t * t + Math.cos(a) * q, 0.262 + 0.115 * t - 0.03 * t * t + Math.sin(a * 0.5) * 0.004, 0.02 * t * t + Math.sin(a) * q); uv.push(0.75, 0.02); c.set(k === L ? 0xa8946a : 0x6f6a34).multiplyScalar(i % 2 ? 0.7 : 1); col.push(c.r, c.g, c.b); if (k < L && i < S) { const w = o + k * (S + 1) + i; idx.push(w, w + S + 1, w + 1, w + 1, w + S + 1, w + S + 2); } } const e = o + L * (S + 1); for (let i = 1; i < S - 1; i++) idx.push(e, e + i + 1, e + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function lanternFaceTex(kind, glow) { // glow: the light that comes out of the cuts; otherwise the cuts themselves, dark holes with a pale rim of flesh
  const c = mkCanvas(1024, 512), g = c.getContext('2d'); g.fillStyle = glow ? '#000' : '#fff'; g.fillRect(0, 0, 1024, 512); g.save(); g.translate(256, 262); g.scale(2, 2); g.lineJoin = 'round';
  const cut = (f) => { g.beginPath(); f(); g.closePath(); if (!glow) { g.strokeStyle = '#ffcf80'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#2a1206'; } else { const gr = g.createRadialGradient(0, 14, 4, 0, 14, 60); gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(1, '#ff9a30'); g.fillStyle = gr; } g.fill(); };
  const poly = (pts) => () => pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))), mir = (pts) => pts.map(([x, y]) => [-x, y]);
  if (kind === 0) { const e = [[-37, -10], [-13, -14], [-24, -34]]; cut(poly(e)); cut(poly(mir(e))); cut(poly([[-6, 2], [6, 2], [0, -9]])); cut(() => { g.moveTo(-42, 14); for (const [x, y] of [[-28, 20], [-24, 13], [-16, 22], [-4, 23], [0, 15], [6, 23], [18, 21], [24, 12], [29, 19], [42, 14]]) g.lineTo(x, y); for (const [x, y] of [[32, 30], [20, 37], [15, 30], [8, 40], [-10, 40], [-14, 33], [-20, 38], [-33, 30]]) g.lineTo(x, y); }); }
  else if (kind === 1) { for (const m of [-1, 1]) cut(() => { g.ellipse(m * 22, -20, 10, 13, m * 0.2, 0, 7); }); cut(poly([[-4, 0], [4, 0], [2, -7], [-2, -7]])); cut(() => { g.ellipse(0, 24, 27, 14, 0, 0, 7); }); if (!glow) { g.fillStyle = '#dc7420'; } else g.fillStyle = '#000'; g.fillRect(-13, 9, 9, 10); g.fillRect(6, 28, 9, 11); }
  else { const e = [[-40, -30], [-12, -14], [-16, -6], [-34, -12]]; cut(poly(e)); cut(poly(mir(e))); cut(() => { g.moveTo(-44, 6); g.quadraticCurveTo(0, 44, 44, 6); g.quadraticCurveTo(0, 26, -44, 6); }); g.fillStyle = glow ? '#000' : '#dc7420'; for (const x of [-22, 0, 22]) { g.beginPath(); g.moveTo(x - 4, 14 + 4 - Math.abs(x) * 0.12); g.lineTo(x + 4, 14 + 4 - Math.abs(x) * 0.12); g.lineTo(x, 27 - Math.abs(x) * 0.2); g.fill(); } }
  g.restore(); const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function strawTex() {
  const c = mkCanvas(256), g = c.getContext('2d'), r = mulberry32(411); g.fillStyle = '#8a6c34'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { const x = r() * 256, y = r() * 256, a = (r() - 0.5) * 0.5 + (r() < 0.12 ? 1.2 : 0), l = 14 + r() * 40, k = 0.55 + r() * 0.65; g.strokeStyle = `rgb(${200 * k | 0},${162 * k | 0},${88 * k | 0})`; g.lineWidth = 0.8 + r() * 1.5; for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.moveTo(x + ox - Math.cos(a) * l / 2, y + oy - Math.sin(a) * l / 2); g.lineTo(x + ox + Math.cos(a) * l / 2, y + oy + Math.sin(a) * l / 2); g.stroke(); } }
  return toTex(c, { srgb: true });
}
function baleGeo() {   // a square bale, corners knocked soft, squeezed by two runs of twine
  const g = new THREE.BoxGeometry(1.0, 0.45, 0.5, 12, 4, 4), p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal, h = (x, y, z) => { const q = Math.sin(x * 37.1 + y * 91.7 + z * 53.3) * 43758.5; return q - Math.floor(q); };
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); u.setXY(i, (nx > 0.5 ? z : x) * 2, (ny > 0.5 ? z : y) * 2); const ex = Math.abs(x) / 0.5, ey = Math.abs(y) / 0.225, ez = Math.abs(z) / 0.25, soft = 1 - 0.05 * (Math.pow(ex, 8) * Math.pow(ey, 8) + Math.pow(ey, 8) * Math.pow(ez, 8) + Math.pow(ex, 8) * Math.pow(ez, 8)), tw = 1 - 0.06 * Math.exp(-Math.pow((Math.abs(x) - 0.22) / 0.035, 2)), q = 0.012 * (h(x, y, z) - 0.5); p.setXYZ(i, x * soft + q, y * soft * tw + (y < -0.2 ? 0 : q), z * soft * tw + q); }
  g.translate(0, 0.225, 0); g.computeVertexNormals(); setColor(g, C(0xffffff)); const parts = [g.toNonIndexed()];
  for (const x of [-0.22, 0.22]) for (const [y, z, sy, sz] of [[0.449 - 0.012, 0, 0.012, 0.48], [0.225, 0.238, 0.43, 0.012], [0.225, -0.238, 0.43, 0.012]]) { const b = new THREE.BoxGeometry(0.012, sy, sz); b.translate(x, y, z); setColor(b, C(0x6a3a20)); parts.push(b.toNonIndexed()); }
  return BGU.mergeGeometries(parts, false);
}
function stalkGeo() {   // a shock of corn round a porch post: stalks leaning in to the twine and fanning out again, an outer ring and a fuller inner one
  const pos = [], uv = [], nor = [], idx = []; let n = 0;
  const wall = (K, r0, r1, hw, top, turn) => { for (let k = 0; k < K; k++) { const a = k / K * 6.2832 + turn + 0.16 * Math.sin(k * 7), c = Math.cos(a), s = Math.sin(a), H = top * (0.94 + 0.06 * Math.sin(k * 5)), flip = k % 2 ? -1 : 1; for (let j = 0; j <= 6; j++) { const t = j / 6, q = Math.max(0, t - 0.54) / 0.46, y = H * t, rad = lerp(r0, 0.062, smooth(0, 0.54, t)) + r1 * Math.pow(q, 1.4), w = hw * (t < 0.54 ? lerp(1, 0.42, t / 0.54) : lerp(0.42, 1.15, q)); for (const e of [-1, 1]) { pos.push(c * rad - s * w * e, y, s * rad + c * w * e); const nx = c - s * e * 0.55, nz = s + c * e * 0.55, l = Math.hypot(nx, 0.3, nz); nor.push(nx / l, 0.3 / l, nz / l); uv.push(0.5 + 0.5 * e * flip, 0.03 + t * 0.97); } if (j < 6) idx.push(n, n + 1, n + 3, n, n + 3, n + 2); n += 2; } } };
  wall(6, 0.17, 0.26, 0.19, 2.12, 0); wall(5, 0.1, 0.14, 0.16, 2.26, 0.5);
  for (const [y, r] of [[1.13, 0.127], [1.165, 0.122]]) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832, b = (k + 1) / 10 * 6.2832; for (const [q, dy] of [[a, -0.014], [b, -0.014], [a, 0.014], [b, 0.014]]) { pos.push(Math.cos(q) * r, y + dy, Math.sin(q) * r); nor.push(Math.cos(q), 0, Math.sin(q)); uv.push(q === a ? 0.1 : 0.9, dy < 0 ? 0.004 : 0.016); } idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4; }   // two turns of twine
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function stalkTex() {   // dry corn in late October: pale jointed stalks, long leaves that arch and hang, a few ears with the husk peeled back, tassels on top. The bottom rows are the twine
  const W = 256, H = 1024, c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(77), TAN = [[196, 176, 132], [178, 154, 108], [156, 130, 88], [134, 108, 74], [170, 158, 120]], tone = (q, k, al = 1) => `rgba(${q.map((v) => clamp(v * k, 0, 255) | 0).join(',')},${al})`; g.lineCap = g.lineJoin = 'round';
  const strap = (x, y, d, len, droop, wd, col, k) => {   // one leaf: up and out of its joint, then over and down
    const P = [], N = 16, wav = r() * 6, rise = 0.1 + 0.3 * r(); for (let i = 0; i <= N; i++) { const t = i / N; P.push([x + d * len * (0.62 * t - 0.12 * t * t) + 2.2 * Math.sin(t * 9 + wav), y - len * rise * Math.sin(Math.min(1, t * 1.9) * 1.571) * (1 - 0.4 * t) + droop * len * t * t * 1.15]); }
    const half = (t) => wd * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.8) * (0.82 + 0.18 * Math.sin(t * 21 + wav)), L = [], R = []; for (let i = 0; i <= N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = half(i / N); L.push([P[i][0] + nx * w, P[i][1] + ny * w]); R.unshift([P[i][0] - nx * w, P[i][1] - ny * w]); }
    const shape = (A) => { g.beginPath(); A.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); }; g.save(); g.shadowColor = 'rgba(30,20,10,0.55)'; g.shadowBlur = 5; g.shadowOffsetY = 3; shape([...L, ...R]); g.fillStyle = tone(col, k); g.fill(); g.restore(); shape([...L, ...P.slice().reverse()]); g.fillStyle = tone(col, k * 0.74, 0.7); g.fill(); g.strokeStyle = tone(col, k * 1.25, 0.8); g.lineWidth = 1.3; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
    if (r() < 0.5) { const q = P[10 + (r() * 5 | 0)]; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(q[0] - 1, q[1]); g.lineTo(q[0] + d * 9, q[1] - 7); g.lineTo(q[0] + d * 8, q[1] + 6); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; } };   // torn by the wind
  for (let layer = 0; layer < 3; layer++) { const k = [0.58, 0.86, 1.14][layer]; for (let i = 0; i < 4; i++) {
    const x0 = 28 + i * 58 + layer * 13 + (r() - 0.5) * 18, lean = (r() - 0.5) * 34, top = 60 + r() * 120, X = (y) => x0 + lean * (1 - y / H), col = TAN[r() * 5 | 0], w = 9 + r() * 3;
    g.strokeStyle = tone(col, k * 0.72); g.lineWidth = w; g.beginPath(); g.moveTo(X(H), H - 4); g.lineTo(X(top), top); g.stroke(); g.strokeStyle = tone(col, k * 1.02); g.lineWidth = w * 0.6; g.beginPath(); g.moveTo(X(H) - 1.5, H - 4); g.lineTo(X(top) - 1.5, top); g.stroke();
    for (let y = top + 40, d = r() < 0.5 ? 1 : -1; y < H - 60; y += 84 + r() * 26, d = -d) { g.strokeStyle = tone(col, k * 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(X(y) - w * 0.55, y); g.lineTo(X(y) + w * 0.55, y - 1); g.stroke(); strap(X(y), y, d, 120 + r() * 90, 1.0 + r() * 0.9, 7 + r() * 6, TAN[r() * 5 | 0], k * (0.88 + 0.24 * r())); }
    for (let t = 0; t < 9; t++) { const a = (t - 4) * 0.13 + (r() - 0.5) * 0.1, l = 52 + r() * 34; g.strokeStyle = tone(TAN[3], k * (0.9 + 0.3 * r())); g.lineWidth = 2.6; g.beginPath(); g.moveTo(X(top), top + 6); g.quadraticCurveTo(X(top) + Math.sin(a) * l * 0.5, top - l * 0.7, X(top) + Math.sin(a) * l * 1.3, top - l * Math.cos(a)); g.stroke(); }
    if (layer === 2 && i % 2 === 0) { const y = 560 + r() * 160, x = X(y) + 13, a = 0.35; g.save(); g.translate(x, y); g.rotate(a); const e = g.createLinearGradient(-12, 0, 12, 0); e.addColorStop(0, '#8a4a22'); e.addColorStop(0.4, '#d09a3c'); e.addColorStop(1, '#7a3c1e'); g.fillStyle = e; g.beginPath(); g.ellipse(0, -14, 10, 38, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(50,20,10,0.45)'; for (let u = -46; u < 20; u += 5) for (let v = -8; v <= 8; v += 5) g.fillRect(v + (u & 1), u, 1.4, 4); for (const q of [-1, 1]) { g.fillStyle = tone(TAN[0], q < 0 ? 0.86 : 1.04); g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(q * 20, 10, q * 24, -30); g.quadraticCurveTo(q * 9, -8, q * 3, 26); g.closePath(); g.fill(); } g.restore(); }
  } }
  g.clearRect(0, H - 30, W, 30); g.fillStyle = '#b09c78'; g.fillRect(0, H - 22, W, 22); g.strokeStyle = 'rgba(70,46,24,0.7)'; g.lineWidth = 3; for (let x = -20; x < W; x += 12) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 14, H - 22); g.stroke(); }
  return leafTex(c);
}
function mapleLeafPath(g, s, r) { // a bigleaf maple leaf, stem down, s from the stem to the tip: five deep lobes with a few blunt teeth
  const L = [[-2.35, 0.42], [-1.12, 0.8], [0, 1], [1.12, 0.8], [2.35, 0.42]].map(([a, l]) => [a + (r() - 0.5) * 0.16, l * (0.88 + 0.2 * r())]), P = (a, l) => [Math.sin(a) * l * s * 0.62, -Math.cos(a) * l * s * 0.62];
  g.beginPath(); g.moveTo(0, s * 0.06); L.forEach(([a, l], k) => { for (const [da, q] of [[-0.42, 0.56], [-0.42, 0.72], [-0.25, 0.73], [-0.2, 0.88], [0, 1], [0.2, 0.88], [0.25, 0.73], [0.42, 0.72], [0.42, 0.56]]) { const [x, y] = P(a + da * (0.9 + 0.25 * r()), l * q * (0.96 + 0.08 * r())); g.lineTo(x, y); } if (k < 4) { const [x, y] = P((a + L[k + 1][0]) / 2, 0.42); g.lineTo(x, y); } }); g.closePath(); return L.map(([a, l]) => P(a, l * 0.94));
}
const LEAF_BROWNS = [[82, 56, 40], [104, 72, 48], [128, 86, 52], [150, 100, 54], [172, 122, 58], [198, 152, 66]];
function paintMapleLeaf(g, s, r, base) { // one fallen leaf round the origin, stem down: veins, a fold along the middle, brown spots
  const v = 0.86 + r() * 0.26, col = (k, al = 1) => `rgba(${base.map((n) => clamp(n * v * k, 0, 255) | 0).join(',')},${al})`; g.save(); g.lineJoin = g.lineCap = 'round'; g.scale(1, 0.8 + r() * 0.25); g.translate(0, s * 0.2);
  const tips = mapleLeafPath(g, s, r); g.save(); g.shadowColor = 'rgba(14,9,5,0.5)'; g.shadowBlur = s * 0.14; g.shadowOffsetY = s * 0.02; g.fillStyle = col(1); g.fill(); g.restore();
  g.save(); g.clip(); const gr = g.createLinearGradient(-s * 0.6, 0, s * 0.6, (r() - 0.5) * s * 0.4); gr.addColorStop(0, col(1.22, 0.75)); gr.addColorStop(0.48, col(1.02, 0.4)); gr.addColorStop(0.52, col(0.74, 0.55)); gr.addColorStop(1, col(0.96, 0.4)); g.fillStyle = gr; g.fillRect(-s, -s * 1.2, s * 2, s * 2);
  for (let k = 0; k < 7; k++) { const x = (r() - 0.5) * s * 1.1, y = -s * r() * 0.9, w = s * (0.06 + 0.16 * r()), b = g.createRadialGradient(x, y, 0, x, y, w); b.addColorStop(0, `rgba(48,28,16,${0.25 + 0.4 * r()})`); b.addColorStop(1, 'rgba(48,28,16,0)'); g.fillStyle = b; g.fillRect(x - w, y - w, w * 2, w * 2); }
  g.strokeStyle = col(1.42, 0.8); g.lineWidth = Math.max(1, s * 0.022); for (const [x, y] of tips) { g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke(); } g.lineWidth = Math.max(0.6, s * 0.011); for (const [x, y] of tips) for (const t of [0.4, 0.62]) for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x * t, y * t); g.lineTo(x * (t + 0.2) - y * 0.16 * e, y * (t + 0.2) + x * 0.16 * e); g.stroke(); } g.restore();
  g.strokeStyle = col(0.9); g.lineWidth = Math.max(1.4, s * 0.034); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.06, s * 0.28, (r() - 0.5) * s * 0.3, s * (0.42 + 0.2 * r())); g.stroke(); g.restore();
}
function leafTex(c) { // a sheet whose empty parts carry the colour of the leaves beside them: a canvas makes them black, and from afar that black creeps into the leaves
  const W = c.width, H = c.height, g = c.getContext('2d'), I = g.getImageData(0, 0, W, H).data, n = 32, sm = mkCanvas(n), q = sm.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, n, n); const L = q.getImageData(0, 0, n, n).data, o = new Uint8Array(W * H * 4), av = [0, 0, 0, 0];
  for (let i = 0; i < L.length; i += 4) for (let k = 0; k < 4; k++) av[k] += k < 3 ? L[i + k] * L[i + 3] : L[i + 3];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, m = (Math.floor(y / H * n) * n + Math.floor(x / W * n)) * 4, a = I[i + 3], e = 1 - smooth(60, 120, a), h = L[m + 3] > 24; for (let k = 0; k < 3; k++) o[j + k] = lerp(I[i + k], h ? L[m + k] : av[k] / av[3], e); o[j + 3] = a; }
  const t = new THREE.DataTexture(o, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = MAX_ANISO; t.needsUpdate = true; return t;
}
function leafLitterTex() { // wet leaves lying flat, thickest in the middle of the drift: the undermost dark and sodden, the last ones to fall still yellow
  const S = P().tex < 1024 ? 768 : 1024, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(1031), N = 118; g.clearRect(0, 0, S, S);
  for (let i = 0; i < N; i++) { const q = Math.pow(r(), 0.62) * S * 0.44, a = r() * 6.28, s = S * (0.062 + r() * 0.052), base = LEAF_BROWNS[Math.min(5, Math.floor(clamp(i / N * 0.62 + r() * 0.5, 0, 0.999) * 6))]; g.save(); g.translate(S / 2 + Math.cos(a) * q, S / 2 + Math.sin(a) * q); g.rotate(r() * 6.28); paintMapleLeaf(g, s, mulberry32(r() * 1e6 | 0), base); g.restore(); }
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, q = S * (0.03 + r() * 0.07), gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(30,18,8,${0.1 + r() * 0.16})`); gr.addColorStop(1, 'rgba(30,18,8,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
  return leafTex(c);
}
function oneLeafTex() { // nine single leaves in a 3 x 3 sheet, for the ones that lie on their own
  const S = 768, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(1032); g.clearRect(0, 0, S, S); for (let k = 0; k < 9; k++) { g.save(); g.translate((k % 3 + 0.5) * 256, (Math.floor(k / 3) + 0.56) * 256); paintMapleLeaf(g, 165, mulberry32(1100 + k), LEAF_BROWNS[[5, 4, 5, 3, 5, 4, 2, 5, 3][k]]); g.restore(); }
  return leafTex(c);
}
function nightLeaves(mat) { // by night the eye sees how light a leaf is, not its colour: red and brown must not turn into black holes, nor yellow glow
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : ''; mat.onBeforeCompile = (sh, rr) => { prev.call(mat, sh, rr); sh.uniforms.uLeafN = U.night; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLeafN;').replace('#include <color_fragment>', `#include <color_fragment>
    { float ll = pow( dot( diffuseColor.rgb, vec3( 0.55, 0.38, 0.07 ) ), 0.72 ) * 0.52; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.2, 1.04, 0.86 ) * ll, uLeafN * 0.62 ); }`); };
  mat.customProgramCacheKey = () => 'leafnight' + key; return mat;
}
// ---------- posters ----------
const POSTERA = { becky: [], c: null, cw: 256, ch: 340, cols: 4, rows: 3 };
function posterAtlas() {
  const c = mkCanvas(1024, 1024), g = c.getContext('2d'); POSTERA.c = c; g.fillStyle = '#222'; g.fillRect(0, 0, 1024, 1024);
  const cell = (i, paper, draw) => { const x0 = (i % 4) * 256, y0 = Math.floor(i / 4) * 340; g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, 256, 340); g.clip(); g.fillStyle = paper; g.fillRect(4, 4, 248, 332); g.textAlign = 'center'; g.fillStyle = '#1a1a1a'; draw(); weather(i); g.restore(); };
  const weather = (i) => {   // two weeks of rain on copy paper: folds, runs, grime along the edges, a staple in each corner
    const r = mulberry32(400 + i); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.10; g.drawImage(NZ.fine, 0, 0, 512, 512); g.globalAlpha = 1; for (const [x0, y0, x1, y1, a] of [[0, 0, 0, 340, 0.2], [256, 0, 236, 0, 0.16], [0, 0, 20, 0, 0.16], [0, 0, 0, 16, 0.14]]) { const h = x0 === x1 ? (a === 0.2 ? g.createLinearGradient(0, 340, 0, 262) : g.createLinearGradient(0, 0, 0, 16)) : g.createLinearGradient(x0, 0, x1, 0); h.addColorStop(0, `rgba(126,104,70,${a})`); h.addColorStop(1, 'rgba(126,104,70,0)'); g.fillStyle = h; g.fillRect(0, 0, 256, 340); }
    for (let k = 0; k < 7; k++) { const x = 10 + r() * 236, y = r() * 200, l = 50 + r() * 130, h = g.createLinearGradient(0, y, 0, y + l); h.addColorStop(0, 'rgba(110,92,62,0)'); h.addColorStop(0.6, `rgba(110,92,62,${0.05 + r() * 0.07})`); h.addColorStop(1, 'rgba(110,92,62,0)'); g.fillStyle = h; g.fillRect(x, y, 2 + r() * 9, l); } g.globalCompositeOperation = 'source-over';
    for (const [x0, y0, x1, y1] of [[0, 168 + r() * 5, 256, 167 + r() * 6], [126 + r() * 4, 0, 127 + r() * 4, 340]]) { g.lineWidth = 1.3; g.strokeStyle = 'rgba(60,50,36,.20)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,255,250,.26)'; g.beginPath(); g.moveTo(x0 + 1.4, y0 + 1.4); g.lineTo(x1 + 1.4, y1 + 1.4); g.stroke(); }
    for (const [x, y] of [[15, 13], [241, 14], [16, 327], [240, 326]]) { const a = (r() - 0.5) * 0.9; g.strokeStyle = 'rgba(40,34,28,.8)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - 6 * Math.cos(a), y - 6 * Math.sin(a)); g.lineTo(x + 6 * Math.cos(a), y + 6 * Math.sin(a)); g.stroke(); g.fillStyle = 'rgba(150,74,30,.16)'; g.beginPath(); g.ellipse(x, y + 5, 7, 9, 0, 0, 7); g.fill(); } };
  const t = (txt, y, size, fam = FONT_BLOCK, col = '#1a1a1a') => { g.fillStyle = col; g.font = `400 ${fitFont(g, txt, fam, 400, 228, size)}px ${fam}`; g.fillText(txt, 128, y); };
  const face = (x, y, w, h) => { if (SCAN.becky) { g.drawImage(SCAN.becky, x, y, w, h); g.strokeStyle = 'rgba(20,18,16,.55)'; g.lineWidth = 1; g.strokeRect(x, y, w, h); return; } g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#6a6660'; g.fillRect(x, y, w, h); const gr = g.createRadialGradient(x + w / 2, y + h * 0.42, 4, x + w / 2, y + h * 0.42, w * 0.5); gr.addColorStop(0, '#9a948a'); gr.addColorStop(1, '#4a4642'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.42, w * 0.22, h * 0.26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + w / 2, y + h * 0.98, w * 0.4, h * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#2a2624'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.3, w * 0.27, h * 0.2, 0, Math.PI, 0); g.fill(); };
  cell(0, '#eeeadc', () => { t('BECKY LINDQUIST', 228, 30); t('MISSING', 52, 56, FONT_BLOCK, '#8a1a14'); t('AGE 16 · 5\'4" · BROWN HAIR', 256, 17); t('LAST SEEN OCT 3, NEAR HOLLOW PINE WOODS', 280, 15); t('SHERIFF\'S DEPT 555-0137', 312, 20); face(66, 64, 124, 137); });
  cell(1, '#f0e8c8', () => { t('LOST DOG', 52, 52); g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(128, 130, 64, 40, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(180, 100, 26, 22, 0, 0, 7); g.fill(); t('"BISCUIT" · BROWN LAB MIX', 214, 22); t('ANSWERS TO HIS NAME', 244, 18); t('REWARD · CALL 555-0192', 290, 22); });
  cell(2, '#e8a040', () => { t('HARVEST', 64, 60, FONT_WEST, '#2a1a10'); t('FESTIVAL', 120, 54, FONT_WEST, '#2a1a10'); t('111th FOUNDERS\' DAY', 168, 24); t('THURSDAY OCT 31', 202, 28); t('MAIN STREET · BONFIRE AT DUSK', 236, 18); t('PIE CONTEST · HAYRIDES', 262, 18); t('EVERYONE COMES HOME', 306, 20, FONT_SERIF); });
  cell(3, '#f4f2ec', () => { g.fillStyle = '#1c3a6a'; g.fillRect(4, 4, 248, 90); t('RE-ELECT', 62, 40, FONT_BLOCK, '#ffffff'); t('BOYD', 150, 64); t('TALLMAN', 214, 64); t('SHERIFF', 254, 30, FONT_BLOCK, '#8a1a14'); t('HE KEEPS ALRGAR SAFE', 300, 20, FONT_SERIF); });
  cell(4, '#f2f0e8', () => { t('NOTICE', 50, 44); t('CURFEW', 120, 70, FONT_BLOCK, '#8a1a14'); t('10 P.M.', 182, 56); t('MINORS OFF THE STREETS', 226, 20); t('UNTIL FURTHER NOTICE', 252, 20); t('BY ORDER OF THE SHERIFF', 300, 18, FONT_SERIF); });
  cell(5, '#e8e4f0', () => { t('PRAYER VIGIL', 60, 40, FONT_SERIF); t('FOR BECKY', 104, 40, FONT_SERIF); g.fillStyle = '#d8a040'; g.beginPath(); g.moveTo(128, 130); g.quadraticCurveTo(144, 160, 128, 180); g.quadraticCurveTo(112, 160, 128, 130); g.fill(); g.fillStyle = '#e8e4d8'; g.fillRect(120, 180, 16, 60); t('FRIDAY 7 PM', 270, 26); t('ST. BRENDAN\'S', 300, 22, FONT_SERIF); });
  cell(6, '#f0f0e0', () => { t('GARAGE SALE', 60, 40); t('SAT 8 AM', 110, 36); t('412 CEDAR ST', 150, 28); t('TOOLS · RECORDS · BABY STUFF', 200, 16); t('NO EARLY BIRDS', 240, 22, FONT_BLOCK, '#8a1a14'); });
  cell(7, '#e2ded0', () => { t('HAVE YOU', 54, 40); t('SEEN THIS?', 98, 40); g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.beginPath(); g.arc(128, 180, 48, 0, 7); g.moveTo(128, 120); g.lineTo(128, 240); g.moveTo(80, 165); g.lineTo(176, 210); g.moveTo(176, 165); g.lineTo(80, 210); g.stroke(); t('CARVED ON TREES · DOORS', 268, 17); t('TELL NO ONE · CALL JUNE', 296, 17); });
  cell(8, '#d8d2c0', () => { g.fillStyle = '#222'; g.fillRect(4, 180, 248, 160); g.fillStyle = '#d8d2c0'; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(k * 30, 180); g.lineTo(k * 30 + 15, 200 + (k % 3) * 14); g.lineTo(k * 30 + 30, 180); g.fill(); } t('MISSI', 60, 50, FONT_BLOCK, '#8a1a14'); t('LAST SEEN OCT', 120, 20); });
  cell(9, '#eeeadc', () => { t('MISSING', 52, 56, FONT_BLOCK, '#8a1a14'); t('BECKY LINDQUIST', 228, 30); t('PLEASE · ANY INFORMATION', 262, 18); t('$500 REWARD', 296, 28); face(66, 64, 124, 137); });
  cell(10, '#1a1a1a', () => { t('LIVE', 56, 44, FONT_BLOCK, '#e8c060'); t('THE STUMPGRINDERS', 120, 34, FONT_WEST, '#e8e0d0'); t('GUTTED SALMON · SAT', 176, 28, FONT_BLOCK, '#e8e0d0'); t('$3 COVER · 21+', 220, 22, FONT_BLOCK, '#e8c060'); t('NO FLANNEL NO SERVICE', 300, 16, FONT_BLOCK, '#a8a090'); });
  cell(11, '#f4f0e4', () => { t('PIANO', 60, 50, FONT_SERIF); t('LESSONS', 110, 44, FONT_SERIF); t('ALL AGES · ALL LEVELS', 160, 20); t('CALL JUNE PELLETIER', 200, 22); for (let k = 0; k < 7; k++) { g.save(); g.translate(18 + k * 34, 250); g.rotate(Math.PI / 2); g.font = `400 14px ${FONT_BLOCK}`; g.fillText('555-0164', 40, 0); g.restore(); } });
  return toTex(c, { srgb: true, repeat: false });
}
function posterUV(i) { const x0 = (i % 4) * 256, y0 = Math.floor(i / 4) * 340; return [x0 / 1024, 1 - (y0 + 340) / 1024, (x0 + 256) / 1024, 1 - y0 / 1024]; }
function addPoster(pos, normal, i, w = 0.36, tilt = 0, pole = 0) {   // pole: the radius of the pole to bend it round (pos is then the pole's middle)
  if (i === 0 || i === 9) POSTERA.becky.push([pos.clone(), normal.clone(), pole]);
  const uv = posterUV(i), g = quadGeo(w, w * 340 / 256, 1, uv[0], uv[1], uv[2], uv[3]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt));
  if (pole) { const hw = w / 2, hh = w * 340 / 512, n = 11, P = [], N = [], U = [], I = [], c = Math.cos(tilt), s = Math.sin(tilt); for (let k = 0; k <= n; k++) { const x = lerp(-hw, hw, k / n); for (const y of [-hh, hh]) { const A = (x * c - y * s) / pole; P.push(pole * Math.sin(A), x * s + y * c, pole * Math.cos(A)); N.push(Math.sin(A), 0, Math.cos(A)); U.push(lerp(uv[0], uv[2], k / n), y < 0 ? uv[1] : uv[3]); } if (k) { const i0 = k * 2 - 2; I.push(i0, i0 + 2, i0 + 3, i0, i0 + 3, i0 + 1); } }   // bent round it: paper follows a curve, not the corners of the pole
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal), ONE)); OCT.posters.push(G); return; } g.applyMatrix4(new THREE.Matrix4().compose(pos, q, ONE)); OCT.posters.push(g);
}
// ---------- decorating ----------
function buildOctober() {
  const r = mulberry32(1031), B = TOWN.b;
  const pumpkinAt = (p, lantern, s = 1, ry = null) => (lantern ? OCT.lanterns : OCT.pumpkins).push({ x: p.x, y: p.y, z: p.z, s: s * (0.8 + r() * 0.5), ry: ry ?? r() * 6.28 });
  const lanternLight = (p) => addAnchor({ pos: new THREE.Vector3(p.x, p.y + 0.28, p.z), color: new THREE.Color(1.0, 0.5, 0.16), power: 7, distance: 5, glow: 0.0, kind: 'jack', group: 'porch', onRange: [17.8, 23.8], flicker: 0.7 });
  // porches
  for (const h of HOUSES) {
    if (h.abandoned || r() > 0.55) continue;
    const F = new Frame(h.x, h.floorY, h.z, h.ang), porch = h.porch !== 'stoop', pz = porch ? 1.84 : 0.95, n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const lx = h.doorX + (k % 2 ? 1 : -1) * (porch ? 0.95 + Math.floor(k / 2) * 0.5 : 0.62), p = F.P(lx, porch ? -0.04 : -0.02, pz - (k > 1 ? 0.45 : 0)); const lan = r() < 0.55; pumpkinAt(p, lan, 1, h.ang + (r() - 0.5) * 0.6); if (lan && k < 2) lanternLight(p); }
    if (porch && r() < 0.4) { const pw = h.w, cx = h.porch === 'full' ? 0 : h.doorX, hw = h.porch === 'full' ? pw / 2 - 0.15 : Math.max(3.6, pw * 0.5) / 2 - 0.15; for (const sg of [-1, 1]) { const p = F.P(cx + sg * (hw - 0.21), -0.04, 1.92); OCT.stalks.push({ x: p.x, y: p.y, z: p.z, s: 0.9 + r() * 0.3, ry: r() * 3 }); } }
    if (r() < 0.12) { const p = F.P(h.doorX + 1.8, 0, porch ? 4.6 : 3.4), gy = drawnHeight(p.x, p.z); OCT.bales.push({ x: p.x, y: gy - 0.02, z: p.z, ry: h.ang + 0.2 }); pumpkinAt(new THREE.Vector3(p.x, gy + 0.45, p.z), r() < 0.5, 1, h.ang); }
  }
  // downtown doorways, the gas station, the school, the park
  for (const sh of SHOPS) { if (r() > 0.4) continue; const fy = sh.side === 'E' ? -Math.PI / 2 : Math.PI / 2, p = sh.F.P((r() < 0.5 ? -1 : 1) * (sh.s.w / 2 - 0.9), 0.0, 0.7); pumpkinAt(p, r() < 0.5, 1.2, fy); if (r() < 0.35) { OCT.bales.push({ x: p.x, y: p.y, z: p.z, ry: fy }); pumpkinAt(new THREE.Vector3(p.x, p.y + 0.45, p.z), true, 1.1, fy); lanternLight(new THREE.Vector3(p.x, p.y + 0.45, p.z)); } }
  if (PARK.bandstand) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, p = new THREE.Vector3(PARK.bandstand.x + Math.cos(a) * 4.7, 0.17, PARK.bandstand.z + Math.sin(a) * 4.7 + (k === 4 ? 1.9 : 0)); if (k % 2) { OCT.bales.push({ x: p.x, y: 0.175, z: p.z, ry: a }); pumpkinAt(p.clone().setY(0.62), true, 1.3, a + Math.PI / 2); lanternLight(p.clone().setY(0.62)); } else pumpkinAt(p, false, 1.6); }
  // scarecrows: the ball field, a few yards
  const crow = (x, z, ry) => { const a = pick([0x7a2a24, 0x3f5a40, 0x54487a]), b = pick([0x7a2a24, 0x3f5a40]); scarecrow(x, z, ry, a, a === 0x54487a ? a : b); };
  crow(92, 72, -1.2); crow(141, 70, 1.4);
  for (const h of HOUSES) if (!h.abandoned && r() < 0.035) { const F = new Frame(h.x, h.floorY, h.z, h.ang), p = F.P(-h.w / 2 - 2.5, 0, 4.5); if (occGet(p.x, p.z) === 0) crow(p.x, p.z, h.ang + 0.4); }
  // leaves under every maple, drifted into the gutters
  for (const t of YARD_TREES) { if (t.kind !== 0 || t.late) continue; const n = 10 + Math.floor(r() * 8); for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 6.5 * t.s; OCT.leaves.push({ x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d, s: 1.2 + r() * 1.6, ry: r() * 6.28 }); } }
  for (const rd of ROADS) if (['res', 'lane'].includes(rd.spec.style)) for (let i = 0; i < rd.S.length; i += 3) { if (r() > 0.18) continue; const q = rd.S[i], sd = r() < 0.5 ? 1 : -1, off = rd.spec.half - 0.35; OCT.leaves.push({ x: q.x - q.tz * sd * off, z: q.z + q.tx * sd * off, s: 0.8 + r() * 0.8, ry: r() * 6.28 }); }
  { const q = mulberry32(1909); for (const t of YARD_TREES) if (t.kind === 2) for (let k = 0, n = 9 + Math.floor(q() * 6); k < n; k++) { const a = q() * 6.28, d = 0.6 + Math.sqrt(q()) * 6.2, s = 1.1 + q() * 1.7, x = t.x + Math.cos(a) * d + t.lx * 1.2, z = t.z + Math.sin(a) * d + t.lz * 1.2, nr = nearestRoad(x, z); if (nr && nr.d < nr.half - 0.7) continue; OCT.leaves.push({ x, z, s: nr && nr.d < nr.half + 0.4 ? s * 0.6 : s, ry: q() * 6.28 }); } }   // and under the maples along Highway 9, kicked to the edge of the asphalt by the traffic
  // posters on the poles, facing the street; a bulletin board by the memorial
  POLES.forEach((p, i) => { if (r() > 0.42) return; const F = new Frame(p.x, p.y, p.z, p.ang); const k = r(), idx = k < 0.34 ? (r() < 0.5 ? 0 : 9) : k < 0.44 ? 4 : k < 0.52 ? 2 : k < 0.6 ? 3 : k < 0.66 ? 5 : k < 0.72 ? 1 : k < 0.78 ? 7 : k < 0.84 ? 8 : k < 0.9 ? 6 : k < 0.95 ? 10 : 11; p.paper = F.D(-1, 0, 0);
    addPoster(F.P(0, 1.75 + r() * 0.15, 0), F.D(-1, 0, 0), idx, 0.36, (r() - 0.5) * 0.08, 0.1702); if (r() < 0.3) addPoster(F.P(0, 1.25, 0), F.D(-1, 0, 0), r() < 0.5 ? 0 : 2, 0.33, (r() - 0.5) * 0.1, 0.1726); });
  if (PARK.memorial) { const m = PARK.memorial, sx = Math.sign(m.x), F = new Frame(sx * 9.55, 0.15, m.z + 4.3, sx > 0 ? -Math.PI / 2 : Math.PI / 2); noticeBoard(F);
    [0, 2, 4, 5, 6, 10, 11, 9].forEach((idx, k) => addPoster(F.P(-0.7 + (k % 4) * 0.47, 1.72 - Math.floor(k / 4) * 0.5, 0.012), F.D(0, 0, 1), idx, 0.34, (r() - 0.5) * 0.1)); }
  // the festival banner and pennants over Main Street
  buildFestivalBanner(-104); buildFestivalBanner(102);
  for (const z of [-170, -40, 32, 172]) pennants(z, r);
}
function bannerTex() {
  const c = mkCanvas(2048, 256), g = c.getContext('2d'); g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 2048, 256); g.fillStyle = '#c8641e'; g.fillRect(0, 0, 2048, 22); g.fillRect(0, 234, 2048, 22);
  g.textAlign = 'center'; g.fillStyle = '#2a1a10'; g.font = `400 118px ${FONT_WEST}`; g.fillText('Alrgar Harvest Festival', 1024, 140);
  g.font = `400 52px ${FONT_BLOCK}`; g.fillStyle = '#8a2a18'; g.fillText("111th FOUNDERS' DAY  ·  THURSDAY OCTOBER 31  ·  BONFIRE AT DUSK", 1024, 212);
  for (const x of [110, 1938]) { g.fillStyle = '#d86a1a'; g.beginPath(); g.ellipse(x, 128, 62, 52, 0, 0, 7); g.fill(); g.fillStyle = '#4a3a1a'; g.fillRect(x - 6, 62, 12, 22); }
  g.globalAlpha = 0.2; g.drawImage(NZ.fine, 0, 0, 2048, 256); return toTex(c, { srgb: true, repeat: false });
}
const BANNERS = [];
function buildFestivalBanner(z) {
  const B = TOWN.b; for (const sx of [-1, 1]) { B.wood.add(poleGeo(0.1, 0.13, 8.4, 8), sx * 6.7, 4.2, z, 0, C(0x5a4a3a)); COLLIDERS.push({ x0: sx * 6.7 - 0.15, x1: sx * 6.7 + 0.15, z0: z - 0.15, z1: z + 0.15 }); }
  BANNERS.push(z); addWire(new THREE.Vector3(-6.7, 7.9, z), new THREE.Vector3(6.7, 7.9, z), 0.12, 0.012);
}
function pennants(z, r) {
  const a = new THREE.Vector3(-8.8, 5.6, z + (r() - 0.5) * 2), b = new THREE.Vector3(8.8, 5.6, z + (r() - 0.5) * 2); addWire(a, b, 0.7, 0.008);
  const cols = [0xd86a1a, 0x1a1a1a, 0xe8dcc0, 0x9a2a1e], n = 22, flags = [];
  for (let k = 1; k < n; k++) { const t = k / n, p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= 4 * t * (1 - t) * 0.7;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0.03], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2));
    g.translate(p.x, p.y, p.z); setColor(g, C(cols[k % cols.length])); flags.push(g); }
  const m = new THREE.Mesh(BGU.mergeGeometries(flags, false), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 })); scene.add(m);
}
function finishOctober() {
  const pg = pumpkinGeo(), pgFar = pumpkinGeo(true), pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const place = (list, mat) => { if (!list.length) return null; return instanced(pg, mat, list, (t, mx) => mx.compose(v.set(t.x, t.y, t.z), q.setFromAxisAngle(UP, t.ry), new THREE.Vector3(t.s, t.s * (0.88 + 0.26 * fractOf(t.x * 3.7 + t.z * 1.9)), t.s)), { shadow: true, far: 150, lod: pgFar, lodAt: 16, chunk: 12000, span: 30, maxSpan: 60, tint: (t) => { const h = fractOf(t.x * 7.3 + t.z * 5.1); return _c1.setRGB(1, 0.82 + 0.26 * h, 0.72 + 0.4 * h).multiplyScalar(0.86 + 0.16 * fractOf(h * 17)); } }); };
  place(OCT.pumpkins, pmat); OCT.lanternMat = []; for (let k = 0; k < 3; k++) { const m = new THREE.MeshStandardMaterial({ map: lanternFaceTex(k, false), vertexColors: true, roughness: 0.48, emissive: 0xffa040, emissiveMap: lanternFaceTex(k, true), emissiveIntensity: 0 }); if (place(OCT.lanterns.filter((_, i) => i % 3 === k), m)) OCT.lanternMat.push(m); }
  // corn shocks and straw bales
  const smat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: stalkTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 })), 0.3);
  instanced(stalkGeo(), smat, OCT.stalks, (t, m) => m.compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.ry), new THREE.Vector3(t.s, Math.min(t.s, 1.04), t.s)), { far: 260, shadow: true });
  instanced(baleGeo(), new THREE.MeshStandardMaterial({ map: strawTex(), vertexColors: true, roughness: 0.95 }), OCT.bales, (t, m) => m.compose(v.set(t.x, t.y, t.z), q.setFromAxisAngle(UP, t.ry), ONE), { shadow: true, far: 260 });
  // leaf litter
  const lg = new THREE.PlaneGeometry(1, 1); lg.rotateX(-Math.PI / 2);
  const lmat = new THREE.MeshStandardMaterial({ map: leafLitterTex(), alphaTest: 0.35, roughness: 0.55, color: 0xc8c0b4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  nightLeaves(lmat);
  const lay = (x, z) => { const h = groundHeight(x, z); return Math.abs(h - terrainHeight(x, z)) < 0.02 ? drawnHeight(x, z) : h; };   // a drift lies along the slope; only a step or a fold in the ground is no place for one
  OCT.leaves = OCT.leaves.filter((t) => { const h = t.y = lay(t.x, t.z), k = t.s * 0.4, [a, b, c, d] = [[k, 0], [-k, 0], [0, k], [0, -k]].map(([u, v]) => lay(t.x + u, t.z + v)); t.n = new THREE.Vector3(b - a, 2 * k, d - c).normalize(); if (Math.max(Math.abs(a + b - 2 * h), Math.abs(c + d - 2 * h)) > 0.05 + 0.03 * k || t.n.y < 0.86) return false; return true; });
  instanced(lg, lmat, OCT.leaves, (t, m) => m.compose(new THREE.Vector3(t.x, t.y + 0.03, t.z), new THREE.Quaternion().setFromUnitVectors(UP, t.n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, t.ry)), new THREE.Vector3(t.s, 1, t.s)), { far: 170, chunk: 3000, maxSpan: 230, fine: true });
  // posters
  if (OCT.posters.length) { const m = new THREE.Mesh(BGU.mergeGeometries(OCT.posters, false), new THREE.MeshStandardMaterial({ map: posterAtlas(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; scene.add(m); }
  // banners: cloth that sags between its ropes, bellies out and is cut with wind flaps
  const bt = bannerTex(), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9 }), rope = new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: 0.9 });
  for (const z of BANNERS) { const shape = (x, v2) => [x, 7.0 + (v2 - 0.5) * 1.5 - 0.24 * (1 - Math.pow(x / 6.3, 2)) - 0.03 * Math.abs(Math.sin(x * 2.0)) * v2, z + 0.16 * Math.sin((1 - v2) * 2.2) * (0.6 + 0.4 * Math.sin(x * 0.9 + z)) + 0.035 * Math.sin(x * 3.1 + v2 * 2.0)];
    for (const f of [0, 1]) { const g = new THREE.PlaneGeometry(12.6, 1.5, 42, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [a, b, c] = shape(p.getX(i) * (f ? -1 : 1), p.getY(i) / 1.5 + 0.5); p.setXYZ(i, a, b, c + (f ? -0.006 : 0.006)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, bm); m.castShadow = !f; m.receiveShadow = true; scene.add(m); }
    const rg = []; for (const sx of [-1, 1]) for (const v2 of [0, 1]) { const a = new THREE.Vector3(...shape(sx * 6.3, v2)), b = new THREE.Vector3(sx * 6.62, v2 ? 7.95 : 6.05, z), g = new THREE.CylinderGeometry(0.01, 0.01, a.distanceTo(b), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); rg.push(g); } scene.add(new THREE.Mesh(BGU.mergeGeometries(rg, false), rope)); }
}

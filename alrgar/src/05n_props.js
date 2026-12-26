
// =====================================================================================
// STREET PROPS — hydrants, bins, news boxes, mailboxes, pay phones, parking meters, flags, the barber pole, yard cans, cobra-head lamps
// All in a Frame's local space (local +z is the front, y 0 the ground). Shapes are turned on a lathe or built from bevelled boxes, never a bare cylinder
// =====================================================================================
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
function roundBox(w, h, d, r = 0.03, seg = 2) {   // a box with its vertical and top edges rounded over
  const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.moveTo(-a, -d / 2); s.lineTo(a, -d / 2); s.absarc(a, -b, r, -Math.PI / 2, 0, false); s.lineTo(w / 2, b); s.absarc(a, b, r, 0, Math.PI / 2, false); s.lineTo(-a, d / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI, false); s.lineTo(-w / 2, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelOffset: -r * 0.9, bevelSegments: seg, curveSegments: seg + 1 }); g.rotateX(-Math.PI / 2); return g;   // stands on y = 0
}
const propCol = (F, r) => { const p = F.P(0, 0, 0); COLLIDERS.push({ x0: p.x - r, x1: p.x + r, z0: p.z - r, z1: p.z + r }); };

function propHydrant(F, body = 0xc9a326, cap = 0xd8d4c8) {
  const b = C(body), c = C(cap), K = 'paintedMetal';
  F.add(K, lathe([[0, 0], [0.165, 0], [0.165, 0.035], [0.125, 0.04], [0.118, 0.07], [0.105, 0.42], [0.105, 0.47], [0.142, 0.475], [0.142, 0.505], [0.12, 0.51]], 16), 0, 0, 0, b);
  F.add(K, lathe([[0.12, 0.51], [0.124, 0.53], [0.112, 0.6], [0.08, 0.655], [0.04, 0.68], [0.036, 0.69], [0.036, 0.735], [0, 0.735]], 16), 0, 0, 0, c);
  for (const s of [-1, 1]) { F.add(K, lathe([[0.05, 0], [0.05, 0.07], [0.066, 0.072], [0.066, 0.115], [0.055, 0.122], [0.022, 0.124], [0.022, 0.15], [0, 0.15]], 12), s * 0.09, 0.37, 0, c, 0, 0, -s * Math.PI / 2); }
  F.add(K, lathe([[0.066, 0], [0.066, 0.075], [0.088, 0.078], [0.088, 0.125], [0.074, 0.134], [0.024, 0.136], [0.024, 0.165], [0, 0.165]], 14), 0, 0.34, 0.09, c, 0, Math.PI / 2, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; F.add('metal', cylGeo(0.013, 0.013, 0.022, 6), Math.cos(a) * 0.145, 0.046, Math.sin(a) * 0.145, C(0x6a5a4a)); F.add('metal', cylGeo(0.011, 0.011, 0.05, 6), Math.cos(a) * 0.13, 0.49, Math.sin(a) * 0.13, C(0x7a6a58)); }
  propCol(F, 0.18);
}
function propNews(F, col, title, sub) {
  const c = C(col), d = C(0x1c1e20), K = 'paintedMetal'; F.add(K, roundBox(0.46, 0.92, 0.4, 0.025, 1), 0, 0.12, 0, c); F.box('metal', 0, 0.06, 0, 0.34, 0.12, 0.3, d); F.add(K, roundBox(0.5, 0.06, 0.44, 0.02, 1), 0, 1.03, 0, c.clone().multiplyScalar(0.8));
  new MeshBits().ring(-0.19, 0.19, 0.52, 0.94, 0.03, 0.2, 0.216).put(F, 'metal', C(0x9a9c9c)); F.sign(0, 0.73, 0.206, 0.32, 0.36, frontPageUV()); F.box('metal', 0, 0.485, 0.225, 0.24, 0.03, 0.04, C(0xa8aaaa)); F.sign(0, 0.33, 0.2015, 0.4, 0.13, signUV(title, 'block', 3.1, '#' + c.getHexString(), '#f2ecd8'));
  F.box('metal', 0.13, 1.13, 0.06, 0.14, 0.16, 0.12, C(0x8a8c8c)); F.box('dark', 0.13, 1.15, 0.122, 0.035, 0.06, 0.004, d); propCol(F, 0.24);
}
function frontPageUV() {   // Thursday's Herald
  const key = 'frontpage'; if (SIGNA.cache.has(key)) return SIGNA.cache.get(key); const { x0, y0, cw: w, ch: h, uv, full } = signCell(0.9, 288), g = SIGNA.g, r = mulberry32(96); if (full) return uv; g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#d9d3c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1816'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitFont(g, 'Hollow Sound Herald', FONT_SERIF, '600', w * 0.9, 34); g.fillText('Hollow Sound Herald', w / 2, 24); g.fillRect(10, 42, w - 20, 2); fitFont(g, 'FOURTH WEEK, NO TRACE', FONT_BLOCK, '400', w * 0.92, 44); g.fillText('FOURTH WEEK, NO TRACE', w / 2, 68); g.fillStyle = '#6a655c'; g.fillRect(w * 0.3, 96, w * 0.4, 84); g.fillStyle = '#2c2926'; g.beginPath(); g.ellipse(w / 2, 130, 17, 22, 0, 0, 7); g.fill(); g.fillStyle = '#b8b0a2'; g.beginPath(); g.ellipse(w / 2, 134, 11, 15, 0, 0, 7); g.fill(); g.fillStyle = '#2c2926'; g.fillRect(w / 2 - 28, 158, 56, 22);
  g.fillStyle = 'rgba(30,28,26,0.75)'; for (let c = 0; c < 4; c++) for (let y = c === 0 || c === 3 ? 98 : 188; y < h - 8; y += 6) g.fillRect(10 + c * (w - 14) / 4, y, (w - 14) / 4 - 7 - (r() < 0.2 ? 12 : 0), 2.4); g.restore(); SIGNA.cache.set(key, uv); return uv;
}
function propBin(F, col = 0x2c4034) {   // a slatted street bin with a hooded lid
  const c = C(col), n = 22; F.add('dark', cylGeo(0.235, 0.215, 0.8, 14, 1, true), 0, 0.445, 0, C(0x222624)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; F.box('paintedMetal', Math.sin(a) * 0.272, 0.46, Math.cos(a) * 0.272, 0.038, 0.8, 0.008, c, 1, a, 0.03); }
  for (const [y, r] of [[0.08, 0.262], [0.46, 0.282], [0.85, 0.296]]) F.add('paintedMetal', lathe([[r - 0.012, -0.018], [r + 0.012, -0.018], [r + 0.012, 0.018], [r - 0.012, 0.018], [r - 0.012, -0.018]], 20), 0, y, 0, c); F.add('metal', cylGeo(0.252, 0.25, 0.1, 14), 0, 0.03, 0, C(0x2a2c2c));
  F.add('paintedMetal', lathe([[0.305, 0.87], [0.31, 0.9], [0.27, 0.95], [0.17, 0.99], [0.15, 0.985], [0.145, 0.96]], 20), 0, 0, 0, c.clone().multiplyScalar(1.1)); F.add('dark', new THREE.CircleGeometry(0.148, 20).rotateX(-Math.PI / 2), 0, 0.962, 0, C(0x0c0d0d)); propCol(F, 0.3);
}
function propMail(F) {   // a 1990s USPS collection box
  const c = C(0x24457c), K = 'paintedMetal', w = 0.51, d = 0.5, h = 0.84, g = new THREE.CylinderGeometry(d / 2, d / 2, w, 18, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2 + Math.PI / 2);
  F.box(K, 0, 0.17 + h / 2, 0, w, h, d, c); { const m = new MeshBits(), N = 10, y0 = 0.17 + h; let py = 0, pz = d / 2; for (let i = 1; i <= N; i++) { const a = Math.PI * i / N, y = Math.sin(a) * d / 2 * 0.92, z = Math.cos(a) * d / 2; m.quad([-w / 2, y0 + py, pz], [w / 2, y0 + py, pz], [w / 2, y0 + y, z], [-w / 2, y0 + y, z]); m.quad([w / 2, y0, 0], [w / 2, y0 + py, pz], [w / 2, y0 + y, z], [w / 2, y0, 0]); m.quad([-w / 2, y0, 0], [-w / 2, y0 + y, z], [-w / 2, y0 + py, pz], [-w / 2, y0, 0]); py = y; pz = z; } m.put(F, K, c); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) F.box('metal', x * (w / 2 - 0.04), 0.085, z * (d / 2 - 0.04), 0.045, 0.17, 0.045, C(0x1c2a44)); F.box(K, 0, 0.19, 0, w + 0.02, 0.05, d + 0.02, c.clone().multiplyScalar(0.8));
  F.box('dark', 0, 1.115, d / 2 - 0.035, w - 0.1, 0.05, 0.05, C(0x0a0e16)); F.box(K, 0, 1.06, d / 2 + 0.012, w - 0.06, 0.1, 0.02, c.clone().multiplyScalar(1.15)); F.box('metal', 0, 1.02, d / 2 + 0.04, 0.2, 0.02, 0.04, C(0xa0a4a8)); F.sign(0, 0.74, d / 2 + 0.003, 0.44, 0.15, signUV('U.S. MAIL', 'block', 2.93, '#24457c', '#f2f2ee')); F.sign(0, 0.5, d / 2 + 0.003, 0.24, 0.16, signUV('PICKUP 4 PM', 'serif', 1.5, '#eeeae0', '#24457c', 'MON - SAT')); propCol(F, 0.27);
}
function propPhone(F) {   // a pay phone on a post with side panels
  const st = C(0x9a9ea2), bl = C(0x16181a); F.box('metal', 0, 1.0, -0.12, 0.1, 2.0, 0.1, st); F.box('metal', 0, 1.45, -0.05, 0.62, 0.95, 0.03, st); F.box('metal', 0, 1.96, 0.1, 0.72, 0.16, 0.36, C(0x1f3f7a)); for (const s of [-1, 1]) { F.box('metal', s * 0.33, 1.52, 0.09, 0.025, 0.78, 0.3, st); const S = sideFrame(F, s, s * 0.361); S.sign(s > 0 ? -0.1 : 0.1, 1.96, 0, 0.32, 0.13, signUV('PHONE', 'block', 2.4, '#1f3f7a', '#f4f4f0')); } F.sign(0, 1.96, 0.283, 0.66, 0.14, signUV('PAY PHONE', 'block', 4.7, '#1f3f7a', '#f4f4f0', ''));
  F.add('dark', roundBox(0.3, 0.52, 0.13, 0.02, 1), 0.04, 1.26, 0.03, bl); F.box('metal', 0.08, 1.62, 0.1, 0.17, 0.2, 0.012, C(0xa8acae)); for (let i = 0; i < 12; i++) F.box('trim', 0.035 + (i % 3) * 0.045, 1.685 - Math.floor(i / 3) * 0.04, 0.11, 0.03, 0.026, 0.012, C(0xd8d8d2)); F.box('metal', 0.12, 1.755, 0.1, 0.05, 0.012, 0.014, C(0xc0c2c2)); F.box('metal', 0.06, 1.36, 0.1, 0.1, 0.08, 0.02, C(0x8a8e90));
  F.box('dark', -0.17, 1.52, 0.115, 0.045, 0.2, 0.04, bl); for (const y of [1.4, 1.64]) F.add('dark', roundBox(0.07, 0.05, 0.075, 0.015, 1), -0.17, y - 0.02, 0.12, bl); { const m = C(0x8a8e92); let p = F.P(-0.17, 1.38, 0.13); for (const q of [[-0.19, 1.24, 0.15], [-0.14, 1.12, 0.16], [-0.06, 1.12, 0.14], [0.0, 1.26, 0.1]]) { const n = F.P(...q); segBox('metal', p, n, 0.011, 0.011, m); p = n; } } F.box('metal', 0, 0.97, 0.1, 0.58, 0.03, 0.26, st); F.box('dark', 0, 0.932, 0.1, 0.4, 0.05, 0.2, bl); propCol(F, 0.3);
}
function propMeter(F, tilt = 0) {
  const g = C(0x7c8284), K = 'paintedMetal'; F.add('metal', cylGeo(0.026, 0.03, 1.08, 8), 0, 0.54, 0, C(0x8e9294), 0, 0, tilt); F.add('metal', lathe([[0.075, 0], [0.075, 0.02], [0.035, 0.05]], 10), 0, 0, 0, C(0x6a6e70)); const x = -tilt * 1.08; F.add(K, lathe([[0, 1.08], [0.05, 1.08], [0.072, 1.12], [0.074, 1.3], [0.064, 1.32]], 14), x, 0, 0, g); F.add('dark', lathe([[0.062, 1.32], [0.061, 1.36], [0.045, 1.405], [0.02, 1.425], [0, 1.428]], 14), x, 0, 0, C(0x30383a)); F.box('trim', x, 1.355, 0.012, 0.085, 0.055, 0.075, C(0xe8e4d8)); F.box('metal', x + 0.0, 1.22, 0.072, 0.05, 0.07, 0.012, C(0xa8acae)); F.box('dark', x, 1.235, 0.079, 0.004, 0.024, 0.003, C(0x101010)); F.box('metal', x + 0.045, 1.17, 0.07, 0.03, 0.03, 0.03, C(0x9a9ea0));
}
function propCan(F, kind = 0) {   // yard cans: galvanised steel or green plastic
  if (kind === 0) { const n = 12, R = 0.24, m = new MeshBits(), c = C(0xa8aeb0); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283, b = (i + 1) / (n * 2) * 6.283, r0 = R * (i % 2 ? 0.975 : 1.0), r1 = R * (i % 2 ? 1.0 : 0.975); m.quad([Math.sin(a) * r0 * 0.9, 0.0, Math.cos(a) * r0 * 0.9], [Math.sin(b) * r1 * 0.9, 0.0, Math.cos(b) * r1 * 0.9], [Math.sin(b) * r1, 0.66, Math.cos(b) * r1], [Math.sin(a) * r0, 0.66, Math.cos(a) * r0]); } m.put(F, 'metal', c); F.add('metal', lathe([[0.243, 0.625], [0.252, 0.628], [0.255, 0.67], [0.238, 0.69], [0.16, 0.735], [0, 0.755]], 18), 0, 0, 0, c.clone().multiplyScalar(1.08)); F.box('metal', 0, 0.775, 0, 0.13, 0.016, 0.022, c); for (const s of [-1, 1]) { F.box('metal', s * 0.055, 0.762, 0, 0.012, 0.03, 0.022, c); F.box('metal', s * 0.242, 0.5, 0, 0.03, 0.018, 0.13, c); } }
  else { const c = C(kind === 1 ? 0x2f4a3a : 0x4a4038); F.add('paintedMetal', lathe([[0, 0.0], [0.19, 0.0], [0.2, 0.02], [0.245, 0.6], [0.262, 0.605], [0.262, 0.64]], 16), 0, 0, 0, c); F.add('paintedMetal', lathe([[0.265, 0.612], [0.27, 0.655], [0.255, 0.67], [0.12, 0.72], [0.1, 0.735], [0, 0.74]], 16), 0, 0, 0, c.clone().multiplyScalar(0.85)); F.box('paintedMetal', 0, 0.755, 0, 0.12, 0.03, 0.03, c); for (const s of [-1, 1]) F.box('paintedMetal', s * 0.252, 0.56, 0, 0.034, 0.03, 0.12, c); }
}
// ---------- a sheet of hand-painted boards. store: { cells, sheet, mat }; cell(id, x, y, w, h, colour, draw, age, bare, nails) paints one, board(F, id, …, { store }) puts it up ----------
function paintedSheet(store, W, H, seed) {
  const k = P().tex < 1024 ? 0.6 : 1, c = mkCanvas(W * k, H * k), g = c.getContext('2d'), r = mulberry32(seed); g.scale(k, k);
  const T = (t, x, y, px, font, col, o = {}) => { g.font = `${o.w || 400} ${px}px ${font}`; g.fillStyle = col; g.textAlign = o.a || 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(t).width; if (o.max && m > o.max) { g.save(); g.translate(x, y); g.scale(o.max / m, 1); g.fillText(t, 0, 0); g.restore(); } else g.fillText(t, x, y); };
  const cell = (id, x, y, w, h, bg, draw, age = 1, bare = '#6f675a', nails = true) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, w, h); draw(w, h);
    const pat = (n, sx, sy, mode, a) => { const p = g.createPattern(n, 'repeat'); p.setTransform(new DOMMatrix([sx, 0, 0, sy, r() * 500, r() * 500])); g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = p; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    pat(NZ.low, 1.7, 2.1, 'multiply', 0.32 * age); pat(NZ.streak, 0.8, 1.4, 'overlay', 0.45 * age);
    for (let i = 0; i < 26 * age * (w * h / 60000 + 0.4); i++) { const X = r() * w, Y = r() < 0.6 ? (r() < 0.5 ? r() ** 2 * h * 0.3 : h - r() ** 2 * h * 0.3) : r() * h, n = 3 + r() * 9; g.fillStyle = bare; g.globalAlpha = 0.75; g.beginPath(); for (let m = 0; m < 9; m++) { const a = m / 9 * 6.283, d = n * (0.35 + r() * 0.8); g[m ? 'lineTo' : 'moveTo'](X + Math.cos(a) * d * 1.8, Y + Math.sin(a) * d * 0.7); } g.fill(); g.globalAlpha = 1; }   // paint gone
    if (nails) for (const X of [w * 0.04, w * 0.96, ...(w > 700 ? [w * 0.35, w * 0.65] : [])]) for (const Y of [h * 0.1, h * 0.9]) { g.fillStyle = '#3a2214'; g.beginPath(); g.arc(X, Y, 2.6, 0, 7); g.fill(); const L = h * (0.12 + 0.3 * r()), G = g.createLinearGradient(0, Y, 0, Y + L); G.addColorStop(0, 'rgba(96,48,20,0.62)'); G.addColorStop(1, 'rgba(96,48,20,0)'); g.fillStyle = G; g.fillRect(X - 2.4, Y, 4.8, L); }   // nails, weeping rust
    g.restore(); const e = 1.5; store.cells[id] = [(x + e) / W, 1 - (y + h - e) / H, (x + w - e) / W, 1 - (y + e) / H]; };
  const done = (o = {}) => { store.canvas = c; store.mat = wetMat({ tex: { map: toTex(c, { srgb: true, repeat: false }) }, vcol: true, roughness: 0.72, wetDark: 0.72, wetRough: 0.5, wetScale: 0.6, ...o }); return store.sheet = new Bucket('painted boards'); };
  return { g, T, cell, done, r };
}
// ---------- lamp heads ----------
function cobraHead(x, y, z, dx, dz, big = 1) {   // points along (dx, dz), a cast housing with a prismatic bowl under it
  const F = new Frame(x, y, z, Math.atan2(dx, dz)), c = C(0x9a9ea0), g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(0.17 * big, 0.12 * big, 0.38 * big); F.add('metal', g, 0, 0, 0, c); const u = new THREE.CircleGeometry(1, 14); u.rotateX(Math.PI / 2); u.scale(0.17 * big, 1, 0.38 * big); F.add('metal', u, 0, 0, 0, c.clone().multiplyScalar(0.6)); F.add('metal', cylGeo(0.035, 0.05, 0.22, 8), 0, 0.02, -0.42 * big, c, 0, Math.PI / 2, 0);
  const b = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); b.scale(0.125 * big, 0.085 * big, 0.2 * big); F.add('emissive', b, 0, -0.004, 0.08 * big, C(0xffffff)); F.add('metal', cylGeo(0.028, 0.028, 0.06, 8), 0, 0.13 * big, -0.1, C(0x5a5e60));
}

// ---------- flags ----------
const FLAGS = { mats: [], u: { uTimeF: null } };
function flagTex(kind) {
  const W = 512, H = kind === 'us' ? 270 : 307, c = mkCanvas(W, H), g = c.getContext('2d');
  if (kind === 'us') { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#d8d4ca' : '#8e1c26'; g.fillRect(0, i * H / 13, W, H / 13 + 1); } g.fillStyle = '#1e2748'; g.fillRect(0, 0, W * 0.4, H * 7 / 13); g.fillStyle = '#e4e0d6'; const cw = W * 0.4 / 12, chh = H * 7 / 13 / 10; for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) { const x = cw * (1 + i * 2 + (j % 2)), y = chh * (1 + j); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.2 : 5.6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }
  else { g.fillStyle = '#1c2550'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9a13c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 46px ${FONT_BLOCK}`; g.fillText('STATE OF OREGON', W / 2, 38); g.font = `400 46px ${FONT_BLOCK}`; g.fillText('1859', W / 2, H - 34); g.lineWidth = 5; g.strokeStyle = '#c9a13c'; g.beginPath(); g.moveTo(W / 2 - 62, 82); g.lineTo(W / 2 + 62, 82); g.lineTo(W / 2 + 62, 160); g.quadraticCurveTo(W / 2 + 56, 206, W / 2, 232); g.quadraticCurveTo(W / 2 - 56, 206, W / 2 - 62, 160); g.closePath(); g.stroke(); g.fillRect(W / 2 - 60, 150, 120, 5); g.beginPath(); g.moveTo(W / 2 - 50, 148); g.lineTo(W / 2 - 22, 108); g.lineTo(W / 2 - 4, 130); g.lineTo(W / 2 + 18, 100); g.lineTo(W / 2 + 50, 148); g.fill(); g.fillRect(W / 2 - 34, 178, 68, 6); g.fillRect(W / 2 - 3, 164, 6, 40); for (let i = 0; i < 33; i++) { const a = i / 33 * 6.283; g.beginPath(); g.arc(W / 2 + Math.cos(a) * 92, 157 + Math.sin(a) * 86, 3, 0, 7); g.fill(); } }
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3; g.drawImage(NZ.mid, 0, 0, W, H); const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function flagMat(kind) {
  if (FLAGS[kind]) return FLAGS[kind]; const m = new THREE.MeshStandardMaterial({ map: flagTex(kind), side: THREE.DoubleSide, roughness: 0.85 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uTimeF = U.time; sh.uniforms.uWetF = U.wet; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n uniform float uTimeF, uWetF;')
    .replace('#include <beginnormal_vertex>', 'float fk = uv.x, fp = fk * 7.5 - uTimeF * 3.1 + uv.y * 1.3 + instPhase(), fa = 0.16 * fk * ( 1.0 - 0.45 * uWetF );\n vec3 objectNormal = normalize( vec3( - fa * 7.5 * cos( fp ) / 1.8, 0.0, 1.0 ) );\n #ifdef USE_TANGENT\n vec3 objectTangent = vec3( tangent.xyz );\n #endif')
    .replace('#include <begin_vertex>', 'vec3 transformed = vec3( position );\n transformed.z += fa * sin( fp ) + 0.05 * fk * sin( fp * 1.7 + 1.0 );\n transformed.y -= fk * fk * mix( 0.32, 0.85, uWetF ) + 0.05 * fk * sin( fp * 0.6 );\n transformed.x *= mix( 0.95, 0.72, uWetF * fk );')
    .replace('void main() {', 'float instPhase() { return modelMatrix[3].x * 1.7 + modelMatrix[3].z; }\n void main() {'); };
  m.customProgramCacheKey = () => 'flag'; return FLAGS[kind] = m;
}
function propFlagpole(F, kinds, h = 9) {   // kinds from the top down: 'us', 'or'
  F.add('metal', cylGeo(0.035, 0.062, h, 12), 0, h / 2, 0, C(0xc8cccc)); F.add('metal', new THREE.SphereGeometry(0.075, 12, 8), 0, h + 0.06, 0, C(0xc8a040)); F.add('concreteV', lathe([[0, 0], [0.24, 0], [0.24, 0.1], [0.2, 0.14], [0.08, 0.14]], 16), 0, 0, 0, C(0xb0aba0)); F.box('metal', 0.075, 1.25, 0, 0.03, 0.14, 0.03, C(0x8a8c8c)); { const a = F.P(0.07, 1.3, 0), b = F.P(0.045, h - 0.1, 0); segBox('metal', a, b, 0.009, 0.009, C(0xd8d4c8)); }
  let y = h - 0.18; for (const k of kinds) { const w = k === 'us' ? 1.9 : 1.7, fh = k === 'us' ? 1.0 : 1.02, g = new THREE.PlaneGeometry(w, fh, 18, 4); g.translate(w / 2 + 0.05, -fh / 2, 0); const m = new THREE.Mesh(g, flagMat(k)); const p = F.P(0, y, 0); m.position.copy(p); m.rotation.y = -0.45; m.castShadow = true; m.receiveShadow = true; scene.add(m); y -= fh + 0.12; }
  propCol(F, 0.15);
}
// ---------- the barber pole turns while the shop is open ----------
const BPOLE = { tex: null, mat: null };
function propBarberPole(F, x, y, z) {
  const c = mkCanvas(64, 128), g = c.getContext('2d'); g.fillStyle = '#ece8de'; g.fillRect(0, 0, 64, 128); for (let k = -2; k < 4; k++) { g.fillStyle = k % 2 ? '#a81c22' : '#24407c'; g.beginPath(); g.moveTo(0, k * 64); g.lineTo(64, k * 64 + 64); g.lineTo(64, k * 64 + 90); g.lineTo(0, k * 64 + 26); g.fill(); }
  BPOLE.tex = toTex(c, { srgb: true }); BPOLE.tex.repeat.set(2, 1.6); BPOLE.mat = new THREE.MeshStandardMaterial({ map: BPOLE.tex, emissiveMap: BPOLE.tex, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.18 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 18, 1, true), BPOLE.mat); m.position.copy(F.P(x, y, z)); m.castShadow = true; scene.add(m); const K = 'metal', cc = C(0xc4c8c8);
  F.add(K, lathe([[0.076, 0.31], [0.1, 0.315], [0.105, 0.35], [0.09, 0.38], [0.1, 0.42], [0.07, 0.49], [0.02, 0.54], [0.022, 0.57], [0, 0.59]], 16), x, y, z, cc); F.add(K, lathe([[0, -0.52], [0.03, -0.51], [0.06, -0.47], [0.09, -0.42], [0.085, -0.37], [0.105, -0.35], [0.1, -0.315], [0.076, -0.31]], 16), x, y, z, cc); for (const yy of [0.35, -0.35]) F.box(K, x, y + yy, z / 2 + 0.01, 0.05, 0.05, z, cc);
}
function updateProps() { if (BPOLE.tex) { const open = isOnHours(STATE.hour, [8, 18]); if (open) BPOLE.tex.offset.y = -(U.time.value * 0.35) % 1; BPOLE.mat.emissiveIntensity = open ? 0.28 : 0.03; } }

// ---------- where they stand on Main Street ----------
function buildStreetProps() {
  const at = (x, z, ry) => new Frame(x, 0.15, z, ry), r = mulberry32(6101), E = -Math.PI / 2, W = Math.PI / 2, mid = (z0, z1) => (z0 + z1) / 2;   // E: on the east walk, facing the street
  for (const [z0, z1] of BLOCKS) { propHydrant(at(6.55, z0 + 6, E)); propHydrant(at(-6.55, z1 - 7, W)); propBin(at(6.6, mid(z0, z1) + 3, 0)); propBin(at(-6.6, mid(z0, z1) - 9, 0)); }
  propNews(at(6.7, -106, W), 0x8e2420, 'HERALD', ''); propNews(at(6.7, -105.4, W), 0x24508c, 'OREGONIAN', ''); propNews(at(6.7, 22, W), 0xa88a24, 'NICKEL ADS', ''); propMail(at(-6.8, -186, W)); propMail(at(6.8, 42.6, E)); propPhone(at(7.6, -118, E));
  propFlagpole(at(-8.4, -193, 0), ['us']); propFlagpole(at(8.4, -165, 0), ['us', 'or']);
  // coin meters along the business blocks, one to a parking space
  for (const [z0, z1] of BLOCKS) for (let z = z0 + 7.3; z < z1 - 5; z += 6.6) for (const s of [-1, 1]) { const x = s * 6.24, zz = z + (s < 0 ? 3 : 0); if (Math.abs(zz) > 128 || r() < 0.16) continue; if (COLLIDERS.some((c) => c.x0 < x + 0.45 && c.x1 > x - 0.45 && c.z0 < zz + 0.45 && c.z1 > zz - 0.45)) continue; propMeter(at(x, zz, s > 0 ? W : E), r() < 0.12 ? (r() - 0.5) * 0.12 : 0); }
}

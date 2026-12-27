
// =====================================================================================
// WORLD — the north end of the slice: the Lantern Hours Diner on Highway 9, the road out to the
// Widow's Span (mossy guardrails, bare maples leaning in over the lanes, the welcome sign), the
// bridge itself, the storm checkpoint on the mainland side, and the Old Ferry Dock reached by a
// muddy path under the first span
// =====================================================================================
const DINER = { F: null, pos: new THREE.Vector3(), phone: new THREE.Vector3(), lightMat: null, tubeMat: null, lotMat: null, glassMat: null, seats: {}, cars: true, door: null, doorAng: 0, doorPos: new THREE.Vector3(), open: true, floorY: 0, inside: null, buzz: null, bell: 0, tubes: 1, blink: null };
const BRIDGE = { lamps: [], a: new THREE.Vector3(), b: new THREE.Vector3(), yAt: null, zc: 0 };
const CHECK = { pos: new THREE.Vector3(), eli: new THREE.Vector3(), eliYaw: 0, amber: [], red: null, blue: null, redA: null, blueA: null };
const northRoad = (id) => ROADS.find((r) => r.spec.id === id);
// a local rectangle of a frame turned by a multiple of 90 degrees, as a world collider / platform
function colL(F, lx0, lx1, lz0, lz1, on) { const a = F.P(lx0, 0, lz0), b = F.P(lx1, 0, lz1), c = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }; if (on) c.on = on; COLLIDERS.push(c); return c; }
function platL(F, lx0, lx1, lz0, lz1, y) { const a = F.P(lx0, 0, lz0), b = F.P(lx1, 0, lz1); PLATFORMS.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y }); }
function checkerTex() {
  const c = mkCanvas(256), g = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#1e1d1b' : '#e6e1d4'; g.fillRect(i * 32, j * 32, 32, 32); }
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.25; g.drawImage(NZ.fine, 0, 0, 256, 256); g.globalAlpha = 0.18; g.drawImage(NZ.mid, 0, 0, 256, 256);
  const t = toTex(c, { srgb: true, repeat: true }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function dinerMesh(geo, mat, F, x, y, z, ry = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), ONE)));
  m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
}
// neon script laid out word by word at one font size, so a single letter can have its own tube (and its own fault)
function neonWords(F, words, cx, y, z, h, color, core, intensity, onHours, colorHex, tubes) {
  const g = NEONA.g, S = NEONA.ch * 0.62; g.save(); g.font = `400 ${S}px ${FONT_SCRIPT}`;
  const W = words.map((w) => g.measureText(w.t).width), sp = g.measureText(' ').width * 1.8; g.restore();
  const k = h / NEONA.ch; let total = 0; words.forEach((w, i) => { total += W[i] * k + (w.gap ? sp * k : 0); });
  let x = cx - total / 2; const out = [], skip0 = WETGLOW.skip; WETGLOW.skip = true;
  words.forEach((w, i) => {
    const tw = W[i] * k, A = (W[i] / (0.84 * NEONA.ch)) * 1.04 + (w.flicker ? 0.42 : 0.14), qw = A * h, uv = neonUV(w.t, color, 'script', A, core), xc = x + tw / 2;
    F.neon(xc, y, z, qw, h, uv, intensity, onHours, colorHex, w.flicker || 0, 0); out.push(NEONS[NEONS.length - 1]);
    if (tubes) tubeSign(F, xc, y, z - 0.03, qw, h, w.t, A);
    x += tw + (w.gap ? sp * k : 0);
  }); WETGLOW.skip = skip0; addGlint(F, cx, y, z, total * 1.1, h, new THREE.Color(colorHex).lerp(new THREE.Color(1, 0.9, 0.9), 0.12).multiplyScalar(intensity * 0.18), () => out[0].mat.uniforms.uOn.value, { uv: neonUV(words.map((w) => w.t + (w.gap ? ' ' : '')).join('').trim(), color, 'script', total * 1.1 / h, core), i: intensity });   // the words shine on the ground as one
  return out;
}
function paintScriptUV(text, aspect, fg, edge) { // the letters a sign painter would have laid down under the tubes: same layout as neonUV, clear background
  const key = ['paintScript', text, aspect, fg, edge].join('|'); if (SIGNA.cache.has(key)) return SIGNA.cache.get(key);
  const { x0, y0, cw, ch, uv } = signCell(aspect), g = SIGNA.g;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.clearRect(0, 0, cw, ch);
  const sx = (cw / ch) / aspect; g.translate(cw / 2, ch / 2); g.scale(sx, 1);
  const size = fitFont(g, text, FONT_SCRIPT, '400', (cw * 0.84) / sx, ch * 0.62, 0);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = Math.max(2.5, size * 0.07) * 1.15; g.strokeText(text, 0, ch / 32); g.fillStyle = fg; g.fillText(text, 0, ch / 32);
  g.restore(); g.save(); g.beginPath(); g.rect(x0, y0, cw, ch); g.clip(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.28; g.drawImage(NZ.mid, x0, y0, 1024, 512); g.restore();
  SIGNA.cache.set(key, uv); return uv;
}
function tubeSign(F, x, y, z, w, h, text, aspect) { const uv = paintScriptUV(text, aspect, '#f2e8d2', '#b8406c'); const m = new THREE.Mesh(quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]), DINER.tubeMat); m.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z))); m.receiveShadow = true; scene.add(m); }
// an irregular gravel apron: a grid clipped to a rounded rectangle with a ragged, noisy edge
function gravelApron(cx, cz, w, d, rad, mat, yOff = 0.05) {
  surface('gravel', cx, cz, w / 2, d / 2);
  const sdf = (x, z) => { const qx = Math.abs(x - cx) - (w / 2 - rad), qz = Math.abs(z - cz) - (d / 2 - rad); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rad + (fbm(x * 0.21, z * 0.21, 2, 77) - 0.5) * 2.6 - 0.4; };
  patchGeo(mat, [cx, cz, w / 2 + 2.5, d / 2 + 2.5], 1.0, sdf, (x, z) => drawnHeight(x, z) + yOff, { edge: true, tile: 2.5 });
}

// ---------------------------------------------------------------- the Lantern Hours Diner
function dinerSkin(F, teal, chrome) {   // what makes it a diner: fluted stainless below the windows, enamel sheets with their joints above, rounded steel corners
  const S = sideFrame(F, -1, -11.2), steel = C(0xb2b7ba), joint = C(0xa8a698);
  const flutes = (G, a, b, y0, y1, z) => { const M = new MeshBits(), n = Math.round((y1 - y0) / 0.072), h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const y = y0 + i * h; M.face([a, y + h * 0.06, z + 0.004], [b, y + h * 0.06, z + 0.004], [b, y + h * 0.5, z + 0.026], [a, y + h * 0.5, z + 0.026], [0, -0.55, 0.84]); M.face([a, y + h * 0.5, z + 0.026], [b, y + h * 0.5, z + 0.026], [b, y + h * 0.94, z + 0.004], [a, y + h * 0.94, z + 0.004], [0, 0.55, 0.84]); } M.put(G, 'metal', steel); G.box('metal', (a + b) / 2, y0 - 0.02, z + 0.012, b - a, 0.04, 0.035, chrome, 1); };
  for (const [a, b] of [[-11.12, -4.62], [-3.48, 2.96]]) flutes(F, a, b, 0.1, 0.92, 0); flutes(S, -12.02, -0.08, 0.1, 0.92, 0);
  const J = new MeshBits(), K = new MeshBits(), T = new MeshBits(); for (let x = -10.0; x < 2.6; x += 1.22) J.bar(x - 0.014, x + 0.014, 2.67, 3.99, 0, 0.008, 'flr'); J.put(F, 'metal', joint); for (let z = -10.98; z < -0.4; z += 1.22) K.bar(z - 0.014, z + 0.014, 2.67, 3.99, 0, 0.008, 'flr'); for (const z of [-10.7, -6.0, -1.3]) K.bar(z - 0.014, z + 0.014, 1.07, 2.58, 0, 0.008, 'flr'); K.put(S, 'metal', joint);
  F.box('paintedMetal', -4.05, 2.77, 0.005, 14.1, 0.05, 0.02, teal, 1); S.box('paintedMetal', -6.05, 2.77, 0.005, 12.0, 0.05, 0.02, teal, 1);
  for (const [a, b] of [[-9.4, -7.0], [-5.0, -2.6]]) { const W = new MeshBits(), m = (a + b) / 2; W.ring(a - 0.05, b + 0.05, 1.0, 2.62, [0.07, 0.07, 0.07, 0.07], -0.16, 0.035); W.bar(m - 0.03, m + 0.03, 1.06, 2.56, -0.12, 0.02, 'flrk'); W.put(S, 'metal', chrome); S.box('metal', m, 1.075, 0.03, b - a + 0.16, 0.025, 0.13, chrome, 1); }
  F.box('paintedMetal', -11.12, 1.0, 0.03, 0.24, 0.14, 0.1, teal, 1); S.box('paintedMetal', -0.1, 1.0, 0.03, 0.2, 0.14, 0.1, teal, 1); S.box('metal', -0.1, 2.62, 0.03, 0.2, 0.08, 0.1, chrome, 1); F.box('metal', -11.15, 2.62, 0.03, 0.2, 0.08, 0.1, chrome, 1);   // the bands meet at the corner post
  for (const [x, z] of [[-11.17, -0.03], [-11.17, -12.07], [2.98, -0.03]]) { const pts = [[0.085, 0], [0.085, 3.98]]; F.add('metal', lathe(pts, 20), x, 0.02, z, steel); for (const y of [0.96, 1.08, 2.6, 2.7]) F.add('metal', lathe([[0.088, 0], [0.098, 0.012], [0.088, 0.024]], 20), x, y, z, chrome); }
}
function buildDiner() {
  const B = TOWN.b, cx = -26, cz = -322, r = mulberry32(1956);
  const gy = addFlat(-24.5, cz, 41, 46, 9), F = new Frame(cx, gy + 0.25, cz, Math.PI / 2); DINER.F = F; DINER.pos.copy(F.P(-4, 0, -6)); DINER.floorY = gy + 0.27;
  // local +z faces Highway 9 (east), local +x points north. Dining room: x -11..3, z -12..0. Kitchen with June's flat above: x 3.3..11.1, z -12..-1.
  const cream = C(0xe9e4d4), teal = C(0x2b7c79), chrome = C(0xc9cdd1), red = C(0xa4232a), dark = C(0x182426), slab = C(0x9a968e);
  DINER.tubeMat = letterMat({ color: 0xffffff, roughness: 0.55, envMapIntensity: 0.8 });
  DINER.lightMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffe0ae, emissiveIntensity: 2.4 });
  DINER.lotMat = wetMat({ color: 0xaaa296, tex: TEX.gravel, fray: 0.9, puddles: 1.8, reflect: true, wetDark: 0.36, wetRough: 0.62, wetReflect: 0.3, normalScale: 1.1, polygonOffset: true });
  gravelApron(-23.8, cz, 41, 45, 5, DINER.lotMat, 0.05);
  // foundation and the front step
  F.box('concreteV', -4.05, -0.25, -6.05, 14.5, 0.5, 12.5, slab, 2); F.box('concreteV', 7.2, -0.25, -6.5, 8.2, 0.5, 11.4, slab, 2);
  F.box('concreteV', -4.05, -0.13, 0.75, 2.4, 0.3, 1.1, C(0xa9a59b), 1); platL(F, -5.25, -2.85, 0, 1.3, gy + 0.27);
  // ---- the front: enamel panels, a teal band, two runs of booth windows, the door between them
  for (const [a, b] of [[-11, -4.58], [-3.52, 3.0]]) { const w = b - a, m = (a + b) / 2; F.box('paintedMetal', m, 0.5, -0.1, w, 1.0, 0.2, cream, 1); F.box('paintedMetal', m, 1.0, 0.03, w, 0.14, 0.1, teal, 1); }
  F.box('paintedMetal', -4.05, 3.25, -0.1, 14.1, 1.5, 0.2, cream, 1); F.box('metal', -4.05, 2.62, 0.03, 14.15, 0.08, 0.1, chrome, 1);
  for (const [a, b] of [[-11, -4.58], [-3.52, 3.0]]) F.box('metal', (a + b) / 2, 0.03, 0.02, b - a, 0.06, 0.08, chrome, 1);
  F.box('paintedMetal', -4.05, 2.38, -0.1, 1.06, 0.24, 0.2, cream, 1);
  for (const [x, w] of [[-10.8, 0.4], [-4.72, 0.26], [-3.38, 0.26], [2.8, 0.4]]) F.box('paintedMetal', x, 1.8, -0.1, w, 1.6, 0.2, cream, 1);
  const wins = [[-10.6, -4.85], [-3.25, 2.6]];
  for (const [a, b] of wins) { const n = Math.round((b - a) / 1.45); for (let k = 1; k < n; k++) F.box('metal', a + k * (b - a) / n, 1.8, -0.03, 0.07, 1.6, 0.1, chrome, 1); F.box('metal', (a + b) / 2, 1.04, 0.0, b - a, 0.05, 0.14, chrome, 1); }
  F.box('metal', -4.58, 1.13, 0.0, 0.07, 2.26, 0.12, chrome, 1); F.box('metal', -3.52, 1.13, 0.0, 0.07, 2.26, 0.12, chrome, 1); F.box('metal', -4.05, 2.24, 0.0, 1.13, 0.07, 0.12, chrome, 1);
  dinerSkin(F, teal, chrome);
  // ---- south wall with two windows, the back wall, the partition with the kitchen pass-through
  F.box('paintedMetal', -11.1, 0.5, -6.15, 0.2, 1.0, 11.9, cream, 1); F.box('paintedMetal', -11.1, 3.3, -6.15, 0.2, 1.4, 11.9, cream, 1);
  for (const [a, b] of [[-12.1, -9.4], [-7.0, -5.0], [-2.6, -0.2]]) F.box('paintedMetal', -11.1, 1.8, (a + b) / 2, 0.2, 1.6, b - a, cream, 1);
  F.box('paintedMetal', -11.23, 1.0, -6.15, 0.1, 0.14, 12.0, teal, 1); F.box('metal', -11.23, 2.62, -6.15, 0.1, 0.08, 12.0, chrome, 1);
  F.box('paintedMetal', -4.05, 2.0, -12.0, 14.3, 4.0, 0.2, cream, 1);
  F.box('paintedMetal', 3.15, 0.6, -6.05, 0.3, 1.2, 11.7, cream, 1); F.box('paintedMetal', 3.15, 3.2, -6.05, 0.3, 1.6, 11.7, cream, 1);
  for (const [a, b] of [[-11.9, -10.6], [-8.2, -0.2]]) F.box('paintedMetal', 3.15, 1.8, (a + b) / 2, 0.3, 1.2, b - a, cream, 1);
  // ---- roof, ceiling, the false front that carries the neon, a chrome eave
  F.box('roof', -4.05, 4.05, -6.05, 14.5, 0.2, 12.5, C(0x3a3c3e), 2);
  const panel = C(0x1d5452); F.box('paintedMetal', -4.05, 5.15, -0.05, 14.5, 2.1, 0.3, panel, 1); F.box('metal', -4.05, 6.24, -0.05, 14.6, 0.1, 0.36, chrome, 1); F.box('metal', -4.05, 4.08, 0.28, 14.7, 0.12, 0.62, chrome, 1);
  F.box('paintedMetal', -11.15, 5.15, -0.35, 0.2, 2.1, 0.4, panel, 1); F.box('paintedMetal', 3.05, 5.15, -0.35, 0.2, 2.1, 0.4, panel, 1);
  for (const x of [-9.2, -4.05, 1.1]) dinerMesh(cylGeo(0.13, 0.13, 0.03, 12), DINER.lightMat, F, x, 4.0, 0.42, 0, false);                 // canopy downlights under the eave
  const eave = addAnchor({ pos: F.P(-4.05, 3.95, 0.5), dir: F.D(0, -1, 0.35).normalize(), color: new THREE.Color(1.0, 0.86, 0.66), power: 120, angle: 1.15, penumbra: 0.8, distance: 10, glow: 0.04, kind: 'diner', group: 'diner' });
  for (const [a, b] of wins) addGlint(F, (a + b) / 2, 1.85, 0, b - a, 1.5, new THREE.Color(0.85, 0.6, 0.34), () => eave.level, { panes: Math.round((b - a) / 1.45) });
  { // the canopy strip: one warm yellow tube round the edge of the roof, front and south side, on with the sign. It washes the wall below it and lies in every puddle
    const y = 3.965, zf = 0.55, xs = -11.44, pts = [V3(3.2, y, zf), V3(-4, y, zf), V3(-11.1, y, zf), V3(-11.36, y, zf - 0.03), V3(xs, y, zf - 0.13), V3(xs, y, zf - 0.4), V3(xs, y, -6), V3(xs, y, -12.1)]; DINER.strip = [];
    DINER.stripMat = new THREE.MeshStandardMaterial({ color: 0xe9e2c4, roughness: 0.25, emissive: new THREE.Color(1.0, 0.74, 0.24), emissiveIntensity: 0 }); const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    F.box('metal', -11.4, 4.08, -5.95, 0.2, 0.12, 12.5, chrome, 1); dinerMesh(new THREE.TubeGeometry(path, 90, 0.024, 7), DINER.stripMat, F, 0, 0, 0, 0, false);
    const cl = []; for (let x = 2.9; x > -11.2; x -= 0.94) { const c = boxGeo(0.025, 0.07, 0.05); c.translate(x, y + 0.035, zf); cl.push(c); } for (let z = -0.3; z > -12; z -= 0.94) { const c = boxGeo(0.05, 0.07, 0.025); c.translate(xs, y + 0.035, z); cl.push(c); } F.add('metal', BGU.mergeGeometries(cl), 0, 0, 0, C(0x3c3f42));
    const lamp = (x, z, dx, dz) => DINER.strip.push(addAnchor({ pos: F.P(x, y - 0.05, z), dir: F.D(dx, -1, dz).normalize(), color: new THREE.Color(1.0, 0.72, 0.26), power: 7, angle: 1.45, penumbra: 0.95, distance: 10, glow: 0.05, kind: 'neon', group: 'blink' }));
    for (const x of [1.6, -1.2, -4, -6.8, -9.6]) lamp(x, zf + 1.0, 0, -0.1); for (const z of [-1.6, -4.6, -7.6, -10.6]) lamp(xs - 1.0, z, 0.1, 0);
    // the wash itself: an even glow on the wall, strongest right under the tube, laid over the panels and the ribbed foot (the glass between stays clear)
    const W = meshBuf(), glow = (p0, p1, y0, y1, n, off) => { const m = 9, b = W.pos.length / 3; for (let i = 0; i <= m; i++) for (const p of [p0, p1]) { const yy = lerp(y0, y1, i / m), h = y - yy + 0.04, v = off * off / (off * off + h * h) * (0.55 + 0.45 * off / Math.hypot(off, h)); W.pos.push(p[0], yy, p[1]); W.nor.push(...n); W.uv.push(0, 0); W.col.push(v, v, v); } for (let i = 0; i < m; i++) { const a = b + i * 2; W.idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } };
    glow([-11.2, 0.045], [3.0, 0.045], 2.66, 3.93, [0, 0, 1], 0.62); glow([-11.0, 0.12], [-4.62, 0.12], 0.1, 1.02, [0, 0, 1], 0.9); glow([-3.48, 0.12], [3.0, 0.12], 0.1, 1.02, [0, 0, 1], 0.9);
    glow([-11.245, -12.0], [-11.245, -0.05], 2.68, 3.93, [-1, 0, 0], 0.42); glow([-11.32, -12.0], [-11.32, -0.05], 0.1, 1.02, [-1, 0, 0], 0.7);
    DINER.washMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); DINER.wash = dinerMesh(bufGeo(W), DINER.washMat, F, 0, 0, 0, 0, false);
    const on = () => DINER.stripOn || 0, gc = new THREE.Color(5.5, 3.9, 1.2); addGlint(F, -4.1, y, zf + 0.04, 14.6, 0.09, gc, on, { pri: 0.3 }); const SF = subFrame(F, xs - 0.04, 0, -5.9, -Math.PI / 2); addGlint(SF, 0, y, 0, 12.2, 0.09, gc, on, { pri: 0.25 }); }
  const pink = '#ff4fa8', pinkCore = '#ffe6f2';
  const main = neonWords(F, [{ t: 'Lantern', gap: true }, { t: 'H', flicker: 0.35 }, { t: 'ours' }], -4.05, 5.16, 0.17, 1.85, pink, pinkCore, 6.5, [16.4, 31.2], 0xff4fa8, true);
  main[0].anchor = addAnchor({ pos: F.P(-4.05, 6.4, 1.6), dir: F.D(0, -0.7, 1).normalize(), color: new THREE.Color(0xff62ae), power: 62, angle: 1.2, penumbra: 0.85, distance: 26, glow: 0.2, kind: 'neon', group: 'neon' });
  F.neon(-9.0, 2.0, -0.32, 1.3, 0.5, neonUV('OPEN', '#ff3a2e', 'block', 2.6, '#ffe2da'), 4, [6, 22], 0xff3a2e, 0, 0);
  F.neon(1.0, 2.25, -0.32, 1.7, 0.48, neonUV('COFFEE · PIE', '#3fdcff', 'block', 3.5, '#e2fbff'), 3.5, [6, 22], 0x3fdcff, 0, 0);
  F.sign(-1.2, 1.38, -0.326, 0.85, 0.36, signUV('MARIONBERRY', 'painted', 2.4, '#efe9da', '#7a1a2a', 'PIE OF THE DAY'));
  // ---- kitchen and June's flat
  const sideC = C(0xd1cab6), trim = C(0xeeeae0);
  { const g = boxGeo(7.8, 7.0, 11, 2.4), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;   // open below the dining room's roof on the side where the hatch looks in
    for (let i = 0; i < p.count; i++) if (n.getX(i) < -0.5 && p.getY(i) < 0) { const v = Math.abs(uv.getY(i) * 2.4 - p.getY(i)) < 0.01; p.setY(i, 0.35); if (v) uv.setY(i, 0.35 / 2.4); else uv.setX(i, Math.sign(uv.getX(i)) * 0.35 / 2.4); } F.add('siding', g, 7.2, 3.5, -6.5, sideC); }
  F.box('trim', 7.2, 3.55, -0.97, 7.9, 0.14, 0.1, trim, 1); F.box('trim', 7.2, 6.95, -0.97, 7.9, 0.12, 0.1, trim, 1);
  { const rise = 2.6, half = 3.9, ang = Math.atan2(rise, half), ext = half + 0.6;
    for (const sg of [-1, 1]) { const xc = 7.2 + sg * ext / 2, yc = 7.0 + rise * (1 - (ext / 2) / half) + 0.08; F.box('roof', xc, yc, -6.5, ext / Math.cos(ang), 0.14, 11.8, C(0x3a3c3e), 3, 0, 0, -sg * ang); }
    for (const zz of [-1.06, -11.94]) F.add('siding', triPrism(7.8, rise, 0.12, 2.4), 7.2, 7.0, zz, sideC); }
  { const A = subFrame(F, 0, 0, -1.0, 0), S = sideFrame(F, 1, 11.1), w = { trim, up: true, variant: 5, lit: 5 }, M = new MeshBits(), N = new MeshBits();   // June's rooms, and the kitchen's own window under them
    for (const [x, room] of [[5.2, 'living3'], [8.9, 'living3']]) sashWin(A, x, 5.2, 1.05, 1.4, { ...w, room, cover: [1, 0.26], seed: 0.37 }); for (const [u, room] of [[4.4, 'kitchen2'], [9.2, 'bed1']]) sashWin(S, u, 5.2, 0.95, 1.4, { ...w, room }); sashWin(A, 7.3, 1.95, 1.5, 1.0, { trim, fixed: true, muntin: [4, 2], variant: 5, lit: 1, cover: [9, 1] });
    for (const x of [3.42, 10.98]) M.bar(x - 0.12, x + 0.12, 0, 7.0, 0, 0.03, 'flr'); M.put(A, 'trim', trim); for (const u of [1.1, 11.9]) N.bar(u - 0.1, u + 0.1, 0, 7.0, 0, 0.03, 'flr'); N.bar(1.2, 11.8, 6.86, 7.0, 0, 0.03, 'fb'); N.put(S, 'trim', trim); }
  F.box('metal', 9.5, 8.7, -9, 0.5, 2.2, 0.5, C(0x8a8a86), 1); F.box('metal', 9.5, 9.85, -9, 0.7, 0.1, 0.7, C(0x6a6a66), 1); SMOKE_SOURCES.push(F.P(9.5, 10.0, -9));
  F.box('metal', 4.6, 9.35, -7, 0.05, 3.5, 0.05, C(0x6a6a66), 1); for (const [hy, w] of [[10.8, 1.6], [10.35, 1.15], [9.95, 0.8]]) F.box('metal', 4.6, hy, -7, 0.04, 0.04, w, C(0x6a6a66), 1);
  // June's stair up the north side, her landing, door and bulb
  { const S = sideFrame(F, 1, 11.1), M = new MeshBits(), T = new MeshBits(), L = new MeshBits(), q = mulberry32(1931), at = (t) => [lerp(9.85, 2.9, t), lerp(-0.16, 3.55, t)], zi = 0.32, zo = 1.28, wood = C(0x74665a);   // u runs from the road to the back
    for (const z of [zi, zo]) M.strut([10.12, -0.42, z], [2.86, 3.42, z], 0.05, 0.27, true, true); const n = 18; for (let i = 0; i < n; i++) { const [u, y] = at((i + 0.7) / n), w = 0.008 * (q() - 0.5); for (const k of [0, 1]) T.bar(u - 0.15 + k * 0.146, u - 0.008 + k * 0.146, y - 0.035 + w, y + w, zi - 0.05, zo + 0.05, 'flrtb'); }
    // the landing on its posts
    for (let i = 0; i < 12; i++) { const u = 1.18 + i * 0.146; T.bar(u, u + 0.138, 3.51, 3.55, 0.02, 1.44 + 0.02 * q(), 'flrtb'); } M.bar(1.2, 2.9, 3.33, 3.51, 1.34, 1.4, 'flrbk'); for (const u of [1.2, 1.76, 2.32, 2.86]) M.bar(u, u + 0.045, 3.33, 3.51, 0, 1.34, 'lrb'); for (const u of [1.3, 2.78]) { M.taper(u, 1.32, -0.3, 3.33, 0.06, 0.06); M.strut([u + (u < 2 ? 0.02 : -0.02), 2.7, 1.32], [u + (u < 2 ? 0.55 : -0.55), 3.33, 1.32], 0.07, 0.07); S.box('concreteV', u, -0.22, 1.32, 0.34, 0.24, 0.34, C(0x8f8a7f), 1); } M.strut([1.3, 0.7, 1.32], [2.78, 2.6, 1.32], 0.09, 0.035, false, true);
    // rails: a post at each end, two balusters to a tread
    const post = (u, y, h = 1.0) => { M.taper(u, zo, y - 0.3, y + h, 0.045, 0.045); L.bar(u - 0.06, u + 0.06, y + h, y + h + 0.025, zo - 0.06, zo + 0.06, 'flrtbk'); }; for (const t of [0.02, 0.5]) post(...at(t)); for (const u of [1.24, 2.86]) post(u, 3.55, 1.03);
    { const [a, c] = at(0.02), [e, f] = at(1); L.strut([a, c + 0.92, zo], [e, f + 0.92, zo], 0.085, 0.045, true, true); M.strut([a, c + 0.16, zo], [e, f + 0.16, zo], 0.04, 0.06, false, true); for (let i = 1; i < 44; i++) { const [u, y] = at(0.02 + 0.98 * i / 44); if (i % 22) M.taper(u, zo, y + 0.16, y + 0.92, 0.015, 0.015); } }
    L.bar(1.2, 2.9, 4.47, 4.515, zo - 0.045, zo + 0.045, 'flrtbk'); M.bar(1.2, 2.9, 3.64, 3.69, zo - 0.02, zo + 0.02, 'ftbk'); for (let i = 1; i < 12; i++) M.taper(1.24 + i * 0.135, zo, 3.66, 4.48, 0.015, 0.015); L.bar(1.2, 1.28, 4.47, 4.515, 0.02, zo, 'flrtb'); M.bar(1.22, 1.26, 3.64, 3.69, 0.02, zo, 'lrtb'); for (let i = 1; i < 9; i++) M.taper(1.24, i * 0.14, 3.66, 4.48, 0.015, 0.015);
    M.put(S, 'wood', wood); T.put(S, 'wood', wood.clone().multiplyScalar(1.12)); L.put(S, 'wood', wood.clone().multiplyScalar(0.94));
    // her door, half glass with a net behind it, a mat, a lantern, geraniums gone over
    { const D = subFrame(S, 0, 3.56, 0.078, 0), x = 2.05, w = 0.86, R = new MeshBits(); houseDoor(D, x, w, 2.03, { q: mulberry32(77), kind: 'half', color: C(0x2f5a56), trim, lit: 5, hand: 1 }); R.ring(x - w / 2 - 0.11, x + w / 2 + 0.11, -0.01, 2.18, [0.11, 0.11, 0, 0.15], -0.078, 0.001); R.put(D, 'trim', trim); D.box('dark', x, 0.004, 0.38, 0.62, 0.016, 0.4, C(0x3a342c), 1); }
    for (const [u, z] of [[1.42, 0.2], [2.66, 0.18]]) { S.add('brick', lathe([[0.08, 0], [0.12, 0.2], [0.135, 0.2], [0.135, 0.245], [0.115, 0.245], [0.11, 0.21], [0, 0.21]], 14), u, 3.55, z, C(0xc08a6a)); for (let i = 0; i < 7; i++) { const a = i * 0.9 + u, r = 0.05 + 0.03 * (i % 3); S.add('dark', new THREE.SphereGeometry(0.045 + 0.012 * (i % 2), 6, 4), u + Math.cos(a) * r, 3.83 + 0.05 * (i % 3), z + Math.sin(a) * r, C(i % 3 ? 0x4a5434 : 0x7a3a2a)); } }
    shadeLamp(S, 1.36, 5.62, true, false); addAnchor({ pos: F.P(11.7, 5.8, -2.5), color: new THREE.Color(1.0, 0.72, 0.42), power: 10, distance: 8, glow: 0.02, kind: 'porch', group: 'porch', onRange: [18, 30.5] });
    colL(F, 11.1, 12.65, -9.9, -1.15); }
  // back: kitchen door and its bulb, the dumpster, the propane tank, milk crates
  { const K = subFrame(F, 0, 0, -12.1, Math.PI), sc = C(0x5e5a4c); steelDoor(K, 1.5, 0.95, 2.08, 0.02, { color: sc, trim: sc.clone().multiplyScalar(0.7), hand: 1, view: true }); K.box('concreteV', 1.5, -0.13, 0.5, 1.5, 0.24, 1.0, C(0x8f8a7f), 3); shadeLamp(K, 1.5, 2.44, true, false);
    // the back of the dining car: enamel sheets with their joints, the stripe carried round, a fan over the grill, the gutter
    const x0 = -3.0, x1 = 11.15, J = new MeshBits(), G = C(0x8d918f), dk = cream.clone().multiplyScalar(0.72); for (let u = x0 + 1.2; u < x1 - 0.3; u += 1.22) if (Math.abs(u - 1.5) > 0.6) J.bar(u - 0.022, u + 0.022, 0.42, 3.98, 0, 0.012, 'flr'); J.put(K, 'metal', C(0xa8a698)); for (const [a, b] of [[x0, 0.95], [2.05, x1]]) { K.box('paintedMetal', (a + b) / 2, 0.2, 0.008, b - a, 0.46, 0.04, dk, 1); K.box('paintedMetal', (a + b) / 2, 1.0, 0.01, b - a, 0.14, 0.05, teal, 1); }
    K.box('metal', (x0 + x1) / 2, 3.93, 0.12, x1 - x0, 0.1, 0.13, G, 1); rod(K, 'metal', [x1 - 0.3, 0.1, 0.09], [x1 - 0.3, 3.9, 0.09], 0.045, G, 9); for (const y of [1.4, 2.9]) K.box('metal', x1 - 0.3, y, 0.05, 0.15, 0.035, 0.1, G, 1);
    { const u = -1.4, y = 2.75; K.box('metal', u, y, 0.13, 0.86, 0.86, 0.26, G, 1); K.add('dark', new THREE.CircleGeometry(0.36, 24), u, y, 0.262, C(0x0f1010)); const I = new MeshBits(); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4, b = a + 0.9; I.face([u, y, 0.27], [u + Math.cos(a) * 0.32, y + Math.sin(a) * 0.32, 0.264], [u + Math.cos(b) * 0.32, y + Math.sin(b) * 0.32, 0.278], [u, y, 0.27], [0, 0, 1]); } I.put(K, 'metal', C(0x5a5a54)); for (const r of [0.12, 0.24, 0.36]) K.add('metal', new THREE.TorusGeometry(r, 0.008, 5, 26), u, y, 0.3, G); for (let i = 0; i < 4; i++) { const a = i * 0.7854; K.box('metal', u, y, 0.3, 0.74, 0.012, 0.012, G, 1, 0, 0, a); } }
    wallMeter(K, 4.4, -0.24, 3.75); acUnit(K, 6.4, 0.16, 0.5, false); K.box('concreteV', 6.4, -0.24, 0.5, 1.1, 0.14, 0.8, C(0x959084), 2); louvre(K, 8.2, 3.1, 0.6, 0.4, C(0x9a988c)); rod(K, 'paintedMetal', [3.4, -0.2, 0.08], [3.4, 4.7, 0.08], 0.045, C(0x70695f), 9);
    // the kitchen half and June's rooms over it
    { const Q = subFrame(F, 0, 0, -12.0, Math.PI), w = { trim, up: true, variant: 5 }; for (const [u, l] of [[-9.2, 5], [-5.4, 0]]) sashWin(Q, u, 5.25, 0.95, 1.35, { ...w, lit: l }); sashWin(Q, -9.0, 1.95, 1.3, 0.75, { trim, fixed: true, muntin: [3, 1], variant: 5, lit: 5, cover: [9, 1] }); const M = new MeshBits(); for (const [a, b] of [[-11.112, -10.96], [-3.45, -3.3]]) M.bar(a, b, 0.42, 7.0, 0, 0.03, 'flrt'); M.bar(-10.96, -3.45, 3.48, 3.62, 0, 0.03, 'ftb'); M.put(Q, 'trim', trim); Q.box('concreteV', -7.2, 0.1, 0.012, 7.8, 0.66, 0.05, C(0x8a857a), 3); louvre(Q, -7.2, 8.2, 0.7, 0.5, C(0x9a978a)); rod(Q, 'paintedMetal', [-4.0, -0.2, 0.08], [-4.0, 7.1, 0.08], 0.045, C(0x70695f), 9); louvre(Q, -7.3, 2.7, 0.4, 0.3, C(0x9a978a)); }
    // where June goes for a smoke: an upturned crate, a coffee can of butts
    milkCrate(K, 2.75, -0.24, 0.5, 0.3, 0x7a6a2c); K.add('metal', lathe([[0, 0], [0.065, 0], [0.065, 0.16], [0.06, 0.16], [0.06, 0.1], [0, 0.1]], 14), 3.1, -0.24, 0.62, C(0x8a3a2a)); }
  addAnchor({ pos: F.P(-1.5, 2.3, -12.6), color: new THREE.Color(1.0, 0.75, 0.45), power: 12, distance: 9, glow: 0.02, kind: 'porch', group: 'always' });
  dumpster(F, 5, -0.24, -14.2, Math.PI - 0.04, 0x2f4a36, -1); colL(F, 3.9, 6.1, -15.0, -13.4);
  { propaneTank(F, -7, -0.24, -14.2, Math.PI); colL(F, -8.3, -5.7, -14.8, -13.6); }
  for (let k = 0; k < 4; k++) milkCrate(F, 1 + (k % 2) * 0.36, -0.24 + Math.floor(k / 2) * 0.277, -12.5, k * 0.05 - 0.07, k % 3 ? 0x2a4470 : 0x7a2a22);
  dinerInside(F);   // see 05w_diner.js
  // glass you can see through: the booth windows, the side windows, the door
  { const gm = new THREE.MeshPhysicalMaterial({ color: 0x9ab0b0, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.14, envMapIntensity: 1.6, depthWrite: false, emissive: 0xffc890, emissiveIntensity: 0 }); DINER.glassMat = gm;
    for (const [a, b] of wins) dinerMesh(new THREE.PlaneGeometry(b - a, 1.55), gm, F, (a + b) / 2, 1.8, -0.06, 0, false).renderOrder = 3;
    for (const [a, b] of [[-9.4, -7.0], [-5.0, -2.6]]) dinerMesh(new THREE.PlaneGeometry(b - a, 1.55), gm, F, -11.1, 1.8, (a + b) / 2, -Math.PI / 2, false).renderOrder = 3; }
  // the door: a real leaf on a hinge; it swings in when you walk up while the diner is open, and the little bell rings
  { const db = new Bucket('dinerDoor'); db.add(boxGeo(0.06, 2.18, 0.05), -0.97, 1.09, 0, 0, chrome); db.add(boxGeo(0.06, 2.18, 0.05), -0.03, 1.09, 0, 0, chrome); db.add(boxGeo(1.0, 0.07, 0.05), -0.5, 2.15, 0, 0, chrome);
    db.add(boxGeo(1.0, 0.9, 0.04), -0.5, 0.47, 0, 0, C(0xb8bcc0)); db.add(boxGeo(0.7, 0.05, 0.05), -0.5, 1.05, 0.06, 0, chrome); db.add(boxGeo(0.7, 0.05, 0.05), -0.5, 1.05, -0.06, 0, chrome); for (const dx of [-0.8, -0.2]) db.add(boxGeo(0.04, 0.04, 0.1), dx, 1.05, 0, 0, chrome);
    const mesh = db.build(MATS.metal, { loose: true }), pv = new THREE.Group(); pv.position.copy(F.P(-3.56, 0.02, -0.1)); pv.rotation.y = F.ry; pv.add(mesh);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15), DINER.glassMat); gl.position.set(-0.5, 1.5, 0); gl.renderOrder = 3; pv.add(gl); scene.add(pv);
    DINER.door = pv; DINER.doorPos.copy(F.P(-4.05, 1.0, 0)); colL(F, -4.6, -3.5, -0.2, 0.0, () => !DINER.open); }
  // walls you can't walk through (the doorway is the gap between the two front pieces)
  colL(F, -11.3, -4.6, -0.22, 0.02); colL(F, -3.5, 3.3, -0.22, 0.02); colL(F, -11.25, -10.95, -12.2, -0.2); colL(F, -11.25, 3.3, -12.2, -11.9); colL(F, 2.95, 11.15, -12.2, -0.95);
  dryBox(F, -11.3, 3.1, -12.2, 0.55, 3.9); platL(F, -11.0, 3.0, -12.0, -0.15, gy + 0.27); { const a = F.P(-11, 0, -12), b = F.P(3, 0, 0); DINER.inside = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }; }
  // ---- out front: newspaper box and a bench by the door
  { const G = subFrame(F, 0, -0.2, 0, 0); propNews(subFrame(G, -6.1, 0, 0.75, 0), 0x24508c, 'HERALD', ''); parkBench(G, -1.9, 0.86, 0); }
  // ---- the lot: the payphone at the far corner by the road (forty paces from the door), two mercury lamps, the roadside sign
  { const px = -8.2, pz = -303.4, py = drawnHeight(px, pz), PF = new Frame(px, py, pz, -Math.PI / 2);
    gusPhone(PF); DINER.phoneF = PF; addAnchor({ pos: PF.P(0, 2.0, 0.42), color: new THREE.Color(0.8, 0.92, 1.0), power: 7, distance: 6, glow: 0.015, kind: 'fluor', group: 'street' });
    DINER.phone.set(px, py, pz); }
  for (const [lx, lz] of [[-12.5, -334], [-14.5, -306.5]]) { const y = drawnHeight(lx, lz); B.wood.add(poleGeo(0.12, 0.17, 9, 8), lx, y + 4.5, lz, 0, C(0x5a4a3a)); B.metal.add(boxGeo(1.2, 0.08, 0.08), lx + 0.6, y + 8.95, lz, 0, C(0x5a5a58));
    B.metal.add(boxGeo(0.7, 0.2, 0.36), lx + 1.1, y + 8.9, lz, 0, C(0x8d9094)); { if (!DINER.mercMat) DINER.mercMat = new THREE.MeshStandardMaterial({ color: 0xc4c8c6, roughness: 0.3, emissive: 0xc8fff0, emissiveIntensity: 0 }); const hm = new THREE.Mesh(boxGeo(0.52, 0.05, 0.28), DINER.mercMat); hm.position.set(lx + 1.1, y + 8.78, lz); scene.add(hm); }
    addAnchor({ pos: new THREE.Vector3(lx + 1.1, y + 8.7, lz), dir: new THREE.Vector3(0.15, -1, 0).normalize(), color: new THREE.Color(0.62, 0.92, 0.86), power: 250, angle: 1.05, penumbra: 0.95, distance: 32, glow: 0.5, kind: 'mercury', group: 'street' });
    COLLIDERS.push({ x0: lx - 0.25, x1: lx + 0.25, z0: lz - 0.25, z1: lz + 0.25 }); }
  { const sx0 = -6.0, sz0 = -310.6, y = drawnHeight(sx0, sz0), ry = 0.25, SF = new Frame(sx0, y, sz0, ry), SB = new Frame(sx0, y, sz0, ry + Math.PI);
    for (const sx of [-1.4, 1.4]) { SF.add('steel', cylGeo(0.12, 0.14, 7.6, 14), sx, 3.8, 0, C(0x7c8580)); const p = SF.P(sx, 0, 0); COLLIDERS.push({ x0: p.x - 0.2, x1: p.x + 0.2, z0: p.z - 0.2, z1: p.z + 0.2 }); }
    SF.box('paintedMetal', 0, 6.4, 0, 4.4, 2.0, 0.5, panel, 1); SF.box('metal', 0, 7.45, 0, 4.5, 0.1, 0.56, chrome, 1); SF.box('metal', 0, 5.35, 0, 4.5, 0.08, 0.56, chrome, 1);
    const uv = neonUV('Lantern Hours', pink, 'script', 3.2, pinkCore);
    for (const S of [SF, SB]) { S.neon(0, 6.45, 0.27, 4.0, 1.25, uv, 6, [16.4, 31.2], 0xff4fa8, 0, S === SF ? 60 : 0); if (S === SF) NEONS[NEONS.length - 1].anchor.glow = 0.07; tubeSign(S, 0, 6.45, 0.255, 4.0, 1.25, 'Lantern Hours', 3.2); }
    SF.box('paintedMetal', 0, 4.85, 0, 3.7, 0.85, 0.3, cream, 1);
    const suv = signUV('DINER · PIE · COFFEE', 'block', 4.4, '#e9e4d4', '#182426', 'OPEN 6 AM – 10 PM'); for (const S of [SF, SB]) S.sign(0, 4.85, 0.16, 3.5, 0.72, suv); }
  // the regulars' trucks nose-in to the building while it's open; June's car round the back, always
  { const nc = COLLIDERS.length, on = () => DINER.cars;
    [[-9.2, 0x6a2a22, 'truck', 'pickup'], [-6.4, 0x3a4a3a, 'truck', 'pickup'], [-0.4, 0x8a8470, 'sedan', 'square'], [2.3, 0x4a3a2a, 'sedan', 'round']].forEach(([lx, col, type, kind]) => { const p = F.P(lx, 0, 5.4); placeCar(type, p.x, p.z, -Math.PI / 2 + (r() - 0.5) * 0.08, col, { slope: true, kind, on }); });
    for (let i = nc; i < COLLIDERS.length; i++) COLLIDERS[i].on = on; }
  { const p = F.P(9.5, 0, -15.6); placeCar('sedan', p.x, p.z, Math.PI, 0x2a3a5a, { slope: true, kind: 'hatch' }); }
  for (const [x, z] of [[-46.5, -298.5], [-46.5, -345.5]]) YARD_TREES.push({ x, z, s: 1.05, kind: 0 });
  occRect(-24.5, cz, 41, 48, 0, 2);
  MYST.booth.copy(DINER.phone);
}
// ---------------------------------------------------------------- Highway 9: the coast road out to the bridge
const ROADSIGNS = [];   // firs beside these are the tall bare-trunked kind (06), so no bough hangs across a sign
function signPost(x, z, ang, w, h, uv, opts = {}) { // a road sign on one or two posts, facing local +z
  ROADSIGNS.push([x, z]);
  const y = drawnHeight(x, z), F = new Frame(x, y, z, ang), ph = opts.ph ?? 2.1, wood = !!opts.wood;
  for (const sx of (w > 1.4 ? [-w * 0.3, w * 0.3] : [0])) F.box(wood ? 'wood' : 'metal', sx, (opts.roof ? ph + h + 0.27 : ph + h / 2) / 2 - 0.15, -0.06, wood ? 0.16 : 0.07, (opts.roof ? ph + h + 0.27 : ph + h / 2) + 0.3, wood ? 0.16 : 0.07, C(wood ? 0x5a4030 : 0x8a8e90), 1);
  if (opts.diamond) { const g = quadGeo(w, w, 1, uv[0], uv[1], uv[2], uv[3]); g.rotateZ(Math.PI / 4); TOWN.b.signs.addMatrix(g, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, ph + w * 0.35, 0.02)), _white); F.box('paintedMetal', 0, ph + w * 0.35, -0.01, w * 0.72, w * 0.72, 0.02, C(0x8a8e90), 1, 0, 0, Math.PI / 4); }
  else { F.sign(0, ph + h / 2, wood ? 0.036 : -0.006, w, h, uv); F.box(wood ? 'wood' : 'paintedMetal', 0, ph + h / 2, -0.02, w + (wood ? 0.24 : 0.04), h + (wood ? 0.24 : 0.04), wood ? 0.1 : 0.02, C(wood ? 0x4a3020 : 0x8a8e90), 1); }
  if (opts.roof) { F.box('roof', 0, ph + h + 0.3, -0.06, w + 0.8, 0.08, 0.75, C(0x3a3028), 2, 0, 0.28); }
  COLLIDERS.push({ x0: x - 0.25, x1: x + 0.25, z0: z - 0.25, z1: z + 0.25 }); SIGNPOSTS.push({ x, z });
  return F;
}
const WPROF = [[-0.155, 0.012], [-0.125, 0.0], [-0.095, 0.03], [-0.07, 0.078], [-0.035, 0.078], [-0.012, 0.02], [0.012, 0.02], [0.035, 0.078], [0.07, 0.078], [0.095, 0.03], [0.125, 0.0], [0.155, 0.012]];   // height, depth toward the road
function wBeam(P, head, tail) {   // corrugated highway rail through the points P (each with the direction to the road); n: how each facet leans
  const a = P[0], b = P[1], y = P[P.length - 1], z = P[P.length - 2], end = (e, f, t, h) => ({ x: e.x + (e.x - f.x) * t, y: drawnHeight(e.x + (e.x - f.x) * t, e.z + (e.z - f.z) * t) + h, z: e.z + (e.z - f.z) * t, nx: e.nx, nz: e.nz, old: true }), L = [...(head || [end(a, b, 1.9, -0.2), end(a, b, 0.9, 0.36)]), ...P, ...(tail || [end(y, z, 0.9, 0.36), end(y, z, 1.9, -0.2)])];   // the free ends dive into the ground; head, tail: bolted to something instead
  const pos = [], nor = [], uv = [], put = (p, k, s) => { const [h, d] = WPROF[k]; pos.push(p.x + p.nx * d, p.y + h, p.z + p.nz * d); }, col = [];
  for (let i = 0; i + 1 < L.length; i++) { const p = L[i], q = L[i + 1], c = q.old ? C(0x84897a) : C(0x9b9f9b);
    for (let k = 0; k + 1 < WPROF.length; k++) { const dh = WPROF[k + 1][0] - WPROF[k][0], dd = WPROF[k + 1][1] - WPROF[k][1], l = Math.hypot(dh, dd), nn = (e) => [e.nx * dh / l, -dd / l, e.nz * dh / l];
      for (const back of [0, 1]) { const V = back ? [[p, k], [p, k + 1], [q, k + 1], [p, k], [q, k + 1], [q, k]] : [[p, k], [q, k + 1], [p, k + 1], [p, k], [q, k], [q, k + 1]]; const fx = (q.x - p.x), fz = (q.z - p.z), flip = (fx * p.nz - fz * p.nx) > 0; const W = flip ? V : [V[0], V[2], V[1], V[3], V[5], V[4]];
        for (const [e, m] of W) { put(e, m); const n = nn(e), g = back ? -1 : 1; nor.push(n[0] * g, n[1] * g, n[2] * g); uv.push(i * 2 + (e === q ? 2 : 0), WPROF[m][0]); col.push(c.r, c.g, c.b); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // cut into 24 m lengths so the batches stay local
  const per = (WPROF.length - 1) * 12, n = pos.length / 3; for (let s = 0; s < n; s += per * 12) { const e = Math.min(n, s + per * 12), h = new THREE.BufferGeometry(); for (const [k, z2] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) h.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(s * z2, e * z2), z2)); h.userData.cls = 2; TOWN.b.paintedMetal.addMatrix(h, new THREE.Matrix4(), null, true); }
}
const RAILS = [];   // the lines of the guardrails: [[x, y, z]…]
function railWalls() {   // once everything has its place (nothing should move because of it): what a car bumps into. Wade steps over one
  for (const L of RAILS) for (let i = 0; i + 1 < L.length;) { let j = i + 1; const dir = (a, b) => Math.atan2(L[b][0] - L[a][0], L[b][2] - L[a][2]), d0 = dir(i, j); while (j + 1 < L.length && j - i < 6 && Math.abs(wrapA(dir(j, j + 1) - d0)) < 0.06) j++;
    const a = L[i], b = L[j], hz = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.05, hx = 0.17, ry = Math.atan2(b[0] - a[0], b[2] - a[2]), cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2, ex = Math.abs(Math.cos(ry)) * hx + Math.abs(Math.sin(ry)) * hz, ez = Math.abs(Math.sin(ry)) * hx + Math.abs(Math.cos(ry)) * hz;
    COLLIDERS.push({ x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez, cx, cz, hx, hz, ry, high: (a[1] + b[1]) / 2 + 0.16, car: true, onRoad: true }); i = j; }
}
function roadsideDress(R, s0, s1, seed, bridge = 0, o = {}) {   // bridge: the end (1 last, -1 first) where the rail is bolted to the bridge's end posts. o.late: after the town was finished; o.rail(side, s), o.tree(side, s): only there
  // mossy guardrails, white delineators and bare maples leaning in over the lanes
  const B = TOWN.b, S = R.S, half = R.spec.half, r = mulberry32(seed), at = (s) => S[clamp(Math.round(s / 2), 0, S.length - 1)];
  const otherRoad = (x, z, m = 6) => { const n = nearestRoad(x, z); return n && n.road !== R && n.road.spec.id !== R.spec.joins && n.d < n.half + m; };
  for (const sd of [-1, 1]) { let run = [];
    const bolt = () => { const e = bridge > 0 ? BRIDGE.a : BRIDGE.b, at = (u) => ({ x: e.x + bridge * u, y: e.y + 0.68, z: e.z + sd * (5.1 - (u < 0 ? 0.03 : 0)), nx: 0, nz: -sd, old: false }); return bridge > 0 ? [at(-0.1), at(0.78)] : [at(0.78), at(-0.1)]; };
    const flush = (last) => { if (run.length > 2) { const h = bridge < 0 && run[0].s === s0 ? bolt() : null, t = bridge > 0 && last ? bolt() : null; wBeam(run, h, t); RAILS.push([...(h || []), ...run, ...(t || [])].map((p) => [p.x, p.y, p.z])); } run = []; };
    for (let s = s0; s <= s1; s += 2) {
      const q = at(s), px = q.x - q.tz * sd * (half + 1.15), pz = q.z + q.tx * sd * (half + 1.15), oc = occGet(px, pz);
      if (otherRoad(px, pz) || oc === 2 || oc === 4 || (o.rail && !o.rail(sd, s)) || terrainHeight(px, pz) < WORLD.waterLevel + 0.5) { flush(); continue; }
      const py = drawnHeight(px, pz), ang = Math.atan2(q.tx, q.tz), nx = q.tz * sd, nz = -q.tx * sd, pc = r() < 0.55 ? C(0x6c7258) : C(0x74644f);
      B.wood.add(boxGeo(0.16, 1.0, 0.2, 1), px, py + 0.38, pz, ang, pc); B.wood.add(boxGeo(0.15, 0.34, 0.16, 1), px + nx * 0.155, py + 0.66, pz + nz * 0.155, ang, pc);
      run.push({ s, x: px + nx * 0.235, y: py + 0.66, z: pz + nz * 0.235, nx, nz, old: run.length ? r() < 0.4 : false });
    } flush(true); }
  for (let s = s0; s < s1; s += 44) for (const sd of [-1, 1]) { const q = at(s), px = q.x - q.tz * sd * (half + 2.0), pz = q.z + q.tx * sd * (half + 2.0); if (otherRoad(px, pz) || occGet(px, pz) === 2) continue; const py = drawnHeight(px, pz), ang = Math.atan2(q.tx, q.tz);
    B.paintedMetal.add(boxGeo(0.1, 1.5, 0.06, 1), px, py + 0.395, pz, ang, C(0xe8e8e2)); B.paintedMetal.add(boxGeo(0.08, 0.16, 0.07, 1), px, py + 1.0, pz, ang, C(sd > 0 ? 0xd89020 : 0xe8e8e2)); }
  for (let s = s0; s < s1; s += 7 + r() * 5) for (const sd of [-1, 1]) {
    if (r() < 0.16 || (o.tree && !o.tree(sd, s))) continue; const q = at(s), off = half + 4.6 + r() * 2.4, px = q.x - q.tz * sd * off, pz = q.z + q.tx * sd * off;
    if (otherRoad(px, pz, 9) || !occDiskFree(px, pz, 1.4) || terrainHeight(px, pz) < WORLD.waterLevel + 1.5) continue;
    YARD_TREES.push({ x: px, z: pz, s: 0.92 + r() * 0.34, kind: 2, lx: q.tz * sd, lz: -q.tx * sd, ...(o.late ? { late: true } : null) }); if (!o.late) occDisk(px, pz, 1.2, 2);
  }
}
function buildHighway9() {
  const R = northRoad('hwyN'), L = R.len, M = northRoad('hwyMain');
  roadsideDress(R, 150, L - 4, 909, 1); roadsideDress(M, 4, M.len - 16, 919, -1);
  const sideAt = (RR, s, sd, off) => { const q = RR.S[clamp(Math.round(s / 2), 0, RR.S.length - 1)]; return { x: q.x - q.tz * sd * (RR.spec.half + off), z: q.z + q.tx * sd * (RR.spec.half + off), ang: Math.atan2(q.tx, q.tz) }; };
  // signs for traffic coming into town (sd -1, facing back along the road: ang) and for traffic heading out (sd +1, ang + PI)
  { const p = sideAt(R, L - 34, -1, 2.9); const F = signPost(p.x, p.z, p.ang - 0.18, 5.4, 2.1, signUV('WELCOME TO ALRGAR', 'serif', 5.4 / 2.1, '#4a2e1a', '#ecd9a8', 'EST. 1889  ·  LUCKY EVER SINCE'), { wood: true, ph: 0.9, roof: true });
    F.box('wood', 0, 0.28, 0.6, 4.6, 0.32, 0.7, C(0x5a4030), 1); for (const x of [-1.7, -0.6, 0.6, 1.7]) F.add('paintedMetal', cylGeo(0.13, 0.11, 0.24, 10), x, 0.56, 0.6, C(0xc8641a)); for (const x of [-1.15, 1.15]) F.add('paintedMetal', cylGeo(0.09, 0.08, 0.18, 10), x, 0.53, 0.6, C(0xd8a040));
    const uvw = signUV('WELCOME TO ALRGAR', 'serif', 5.4 / 2.1, '#4a2e1a', '#ecd9a8', 'EST. 1889  ·  LUCKY EVER SINCE'); DINER.welcomeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, emissive: 0xffd8a0, emissiveIntensity: 0 });
    { const m = new THREE.Mesh(quadGeo(5.4, 2.1, 1, uvw[0], uvw[1], uvw[2], uvw[3]), DINER.welcomeMat); m.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.9 + 1.05, 0.046))); scene.add(m); }
    for (const x of [-1.6, 1.6]) { F.box('metal', x, 0.15, 1.3, 0.22, 0.18, 0.26, C(0x2a2a28), 1, 0, -0.5); dinerMesh(boxGeo(0.16, 0.02, 0.1), DINER.lightMat, F, x, 0.24, 1.22, 0, false); } }
  { const p = sideAt(R, 152, -1, 2.6); signPost(p.x, p.z, p.ang, 0.75, 1.0, signUV('SPEED LIMIT', 'block', 0.75, '#f4f2ec', '#1a1a1a', '35')); }
  { const p = sideAt(R, 250, 1, 2.6); signPost(p.x, p.z, p.ang + Math.PI, 0.9, 0.9, signUV('DEER', 'block', 1, '#e8c020', '#1a1a1a', 'CROSSING'), { diamond: true }); }
  { const p = sideAt(R, 318, 1, 2.8); signPost(p.x, p.z, p.ang + Math.PI, 2.6, 1.1, signUV("WIDOW'S SPAN", 'block', 2.4, '#1f5a3a', '#f0f0ea', 'MAINLAND · HWY 9 NORTH')); }
  { const p = sideAt(R, L - 60, 1, 2.6); signPost(p.x, p.z, p.ang + Math.PI, 1.0, 1.0, signUV('BRIDGE', 'block', 1, '#e07a20', '#1a1a1a', 'CLOSED'), { diamond: true }); }
  { const p = sideAt(M, 40, -1, 2.8); signPost(p.x, p.z, p.ang + Math.PI, 2.4, 1.0, signUV('ALRGAR', 'block', 2.4, '#1f5a3a', '#f0f0ea', 'ISLAND · NEXT RIGHT')); }
  for (const s of [180, 330]) { const p = sideAt(R, s, -1, 2.2), y = drawnHeight(p.x, p.z); TOWN.b.paintedMetal.add(boxGeo(0.25, 0.9, 0.05, 1), p.x, y + 1.2, p.z, p.ang, C(0x1f5a3a)); TOWN.b.metal.add(boxGeo(0.06, 1.2, 0.06, 1), p.x, y + 0.6, p.z, 0, C(0x8a8e90)); }
}
// ---------------------------------------------------------------- the Widow's Span: three Pratt through-truss spans, 1931
function buildBridge() {
  const B = TOWN.b, R = northRoad('hwyN'), M = northRoad('hwyMain'), A = R.S[R.S.length - 1], E = M.S[0];
  const x0 = A.x, x1 = E.x, zc = A.z, len = x1 - x0, yA = A.y + 0.02, yB = E.y + 0.02, crown = 3.2;
  const yAt = (x) => { const t = clamp((x - x0) / len, 0, 1); return lerp(yA, yB, t) + crown * Math.sin(Math.PI * t); }, zAt = (x) => lerp(zc, E.z, clamp((x - x0) / len, 0, 1));
  BRIDGE.a.set(x0, yA, zc); BRIDGE.b.set(x1, yB, E.z); BRIDGE.yAt = yAt; BRIDGE.zc = zc;
  const green = C(0x4f665c), rust = C(0x5e5444), conc = C(0x9a968e), rr = mulberry32(1931), col = () => (rr() < 0.1 ? rust : rr() < 0.3 ? C(0x56685c) : green);
  // deck, road with its double yellow, curbs and sidewalks, railings
  const DS = []; for (let x = x0; x <= x1 + 0.01; x += 2) DS.push({ x, z: zAt(x), y: yAt(x), s: x - x0, tx: 1, tz: 0 });
  if (DS[DS.length - 1].x < x1 - 0.05) DS.push({ x: x1, z: zAt(x1), y: yAt(x1), s: x1 - x0, tx: 1, tz: 0 });
  addStatic(ribbonGeo(DS, 3.7, 0.03), MATS.roadHwy);
  for (let x = x0; x < x1 - 0.01; x += 10) { const xb = Math.min(x1, x + 10), a = new THREE.Vector3(x, yAt(x) - 0.37, zAt(x)), b = new THREE.Vector3(xb, yAt(xb) - 0.37, zAt(xb));
    segBox('concreteV', a, b, 12.2, 0.7, conc); { const g = B.concreteV.geos[B.concreteV.geos.length - 1], n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < n.count; i++) if (n.getY(i) < -0.5) c.setXYZ(i, c.getX(i) * 2.6, c.getY(i) * 2.5, c.getZ(i) * 2.3); }   // light thrown up from the water
    const wa = x === x0 ? a.clone().lerp(b, 1 / (xb - x)) : a, wb = xb === x1 ? b.clone().lerp(a, 1 / (xb - x)) : b; for (const sd of [-1, 1]) segBox('concreteV', wa.clone().add(new THREE.Vector3(0, 0.48, sd * 4.45)), wb.clone().add(new THREE.Vector3(0, 0.48, sd * 4.45)), 1.5, 0.22, C(0xa9a59b)); }
  RAMPS.push({ x0, x1, z0: zc - 5.3, z1: zc + 5.3, f: (x, z) => yAt(x) + 0.02 + (Math.abs(z - zc) > 3.7 ? 0.2 * clamp(Math.min(x - x0, x1 - x) + 0.35, 0, 1) : 0) });
  // the trusses
  const tA = x0 + 8, tB = x1 - 6, SL = (tB - tA) / 3, spans = [[tA, tA + SL], [tA + SL, tA + 2 * SL], [tA + 2 * SL, tB]], Ht = 11.5, W = 6.0;
  spans.forEach(([sa, sb], si) => {
    const n = 10, dx = (sb - sa) / n, node = (i, sd, top) => new THREE.Vector3(sa + i * dx, yAt(sa + i * dx) - 0.15 + (top ? Ht : 0), zAt(sa + i * dx) + sd * W);
    for (const sd of [-1, 1]) {
      for (let i = 0; i < n; i++) segBox('steel', node(i, sd, 0), node(i + 1, sd, 0), 0.5, 0.65, col());
      for (let i = 1; i < n - 1; i++) segBox('steel', node(i, sd, 1), node(i + 1, sd, 1), 0.55, 0.6, col());
      segBox('steel', node(0, sd, 0), node(1, sd, 1), 0.55, 0.6, col()); segBox('steel', node(n, sd, 0), node(n - 1, sd, 1), 0.55, 0.6, col());
      for (let i = 1; i < n; i++) segBox('steel', node(i, sd, 0), node(i, sd, 1), 0.36, 0.36, col());
      for (let i = 1; i < n - 1; i++) { const lft = i < n / 2, a = lft ? node(i, sd, 1) : node(i, sd, 0), b = lft ? node(i + 1, sd, 0) : node(i + 1, sd, 1); segBox('steel', a, b, 0.3, 0.3, col()); }
    }
    for (let i = 1; i < n; i++) { segBox('steel', node(i, -1, 1), node(i, 1, 1), 0.3, 0.35, green); if (i < n - 1) { segBox('steel', node(i, -1, 1), node(i + 1, 1, 1), 0.14, 0.14, green); segBox('steel', node(i, 1, 1), node(i + 1, -1, 1), 0.14, 0.14, green); } }
    for (let i = 0; i <= n; i++) segBox('steel', node(i, -1, 0).add(new THREE.Vector3(0, -0.95, 0)), node(i, 1, 0).add(new THREE.Vector3(0, -0.95, 0)), 0.4, 0.9, green);
    // under the deck: five stringers from floor beam to floor beam, and crossed angles below them
    for (let i = 0; i < n; i++) { const P = (k, w, h) => node(k, 0, 0).add(new THREE.Vector3(0, h, w)); for (const w of [-4.2, -2.1, 0, 2.1, 4.2]) { segBox('steel', P(i, w, -0.79), P(i + 1, w, -0.79), 0.05, 0.46, green); segBox('steel', P(i, w, -1.02), P(i + 1, w, -1.02), 0.26, 0.04, green); }
      segBox('steel', P(i, -5.6, -1.3), P(i + 1, 5.6, -1.3), 0.13, 0.05, green); segBox('steel', P(i, 5.6, -1.36), P(i + 1, -5.6, -1.36), 0.13, 0.05, green); }
    for (const i of [1, n - 1]) { const a = node(i, -1, 1), b = node(i, 1, 1); segBox('steel', a.clone().add(new THREE.Vector3(0, -0.95, 0)), b.clone().add(new THREE.Vector3(0, -0.95, 0)), 0.3, 1.5, green);
      for (const sd of [-1, 1]) segBox('steel', node(i, sd, 1).add(new THREE.Vector3(0, -2.7, 0)), new THREE.Vector3(a.x, a.y - 0.95, zAt(a.x) + sd * (W - 1.9)), 0.24, 0.24, green); }
    // lamps on the verticals, alternating sides, hanging out over the lanes
    for (const i of [2, 5, 8]) { const sd = (i === 5) ? 1 : -1, p = node(i, sd, 0), y = p.y + 7.2;
      segBox('metal', new THREE.Vector3(p.x, y, p.z - sd * 0.2), new THREE.Vector3(p.x, y + 0.25, p.z - sd * 2.0), 0.08, 0.08, C(0x5a5e5a));
      B.metal.add(boxGeo(0.34, 0.18, 0.6), p.x, y + 0.2, p.z - sd * 2.15, 0, C(0x8d9094)); loosely('bulbs', () => B.emissive.add(boxGeo(0.26, 0.05, 0.46), p.x, y + 0.1, p.z - sd * 2.15, 0, C(0xffffff)));   // from the island to the mainland, so that the far ones can go out first (spanLamps)
      BRIDGE.lamps.push(addAnchor({ pos: new THREE.Vector3(p.x, y + 0.02, p.z - sd * 2.15), dir: new THREE.Vector3(0, -1, sd * 0.25).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 340, angle: 1.0, penumbra: 0.6, distance: 30, glow: 0.42, kind: 'sodium', group: 'street' })); }
    // piers between spans: twin columns on a footing with cutwaters both sides, and a cap
    if (si < 2) { const px = sb, ty = yAt(px) - 1.05;
      for (const sd of [-1, 1]) B.concreteV.add(cylGeo(1.15, 1.3, ty + 14, 16, 2), px, (ty - 14) / 2, zAt(px) + sd * 4.3, 0, conc);
      B.concreteV.add(boxGeo(2.6, 1.6, 13.6, 2), px, ty - 0.25, zAt(px), 0, conc); B.concreteV.add(boxGeo(4.6, 3.0, 11.4, 2), px, WORLD.waterLevel - 0.6, zAt(px), 0, C(0x7e7a72));
      for (const sd of [-1, 1]) { const cw = cylGeo(2.3, 2.3, 2.88, 4, 1); cw.scale(1, 1, 1.4); cw.rotateY(Math.PI / 4); B.concreteV.add(cw, px, WORLD.waterLevel - 0.6, zAt(px) + sd * 5.7, 0, C(0x7e7a72)); }
      B.concreteV.add(boxGeo(4.7, 0.25, 11.5, 2), px, WORLD.waterLevel + 0.15, zAt(px), 0, C(0x4a5a46)); }
  });
  spanEnds(yAt, zAt, x0, x1, tA, tB);   // abutments, end posts, parapets, railing: 05ia_span_ends.js
  // name plates over the portals facing each approach
  for (const [si, face] of [[0, -1], [2, 1]]) { const [sa, sb] = spans[si], dx = (sb - sa) / 10, px = face < 0 ? sa + dx : sb - dx, y = yAt(px) - 0.15 + Ht - 1.1;
    const PF = new Frame(px + face * 0.157, y, zAt(px), face < 0 ? -Math.PI / 2 : Math.PI / 2); PF.sign(0, 0, 0, 7.6, 1.5, signUV("WIDOW'S SPAN", 'serif', 7.6 / 1.5, '#1c2a24', '#f4eed4', 'HOLLOW SOUND  ·  1931'));
    PF.box('metal', 0, 0.86, 0.12, 7.9, 0.08, 0.1, C(0x2a2e2c), 1); for (const lx of [-3.6, 0, 3.6]) PF.box('metal', lx, 0.9, 0.0, 0.08, 0.05, 0.34, C(0x2a2e2c), 1); for (const lx of [-2.6, 2.6]) { PF.box('metal', lx, 0.84, 0.28, 0.06, 0.06, 0.3, C(0x2a2e2c), 1); PF.box('bulb', lx, 0.76, 0.44, 0.22, 0.1, 0.22, C(0xffffff), 1); } }
  occRect((x0 + x1) / 2, zc, len + 10, 16, 0, 1);
}
// ---------------------------------------------------------------- the storm checkpoint on the mainland end
function blinkMesh(geo, color, m4) { const mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 0 }); const m = new THREE.Mesh(geo, mat); m.applyMatrix4(m4); scene.add(m); return m; }
function barricade(x, z, ang, w = 2.6, lamp = true) {
  const y = groundHeight(x, z), F = new Frame(x, y, z, ang);
  for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) for (const sz of [-1, 1]) F.box('wood', sx, 0.52, sz * 0.22, 0.07, 1.1, 0.07, C(0xe8e4da), 1, 0, -sz * 0.38, 0);
  for (const [hy, hz, tilt] of [[0.62, 0.243, -0.38], [0.98, 0, 0]]) { const n = 8; for (let k = 0; k < n; k++) F.box('paintedMetal', -w / 2 + (k + 0.5) * w / n, hy, hz, w / n, 0.22, 0.05, C(k % 2 ? 0xf0f0ea : 0xe0601a), 1, 0, tilt); }
  if (lamp) { F.box('paintedMetal', w / 2 - 0.25, 1.13, 0, 0.13, 0.12, 0.09, C(0xc8881c), 1); const lm = blinkMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12).rotateX(Math.PI / 2), 0xffb030, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(w / 2 - 0.25, 1.24, 0)));
    const a = addAnchor({ pos: F.P(w / 2 - 0.25, 1.3, 0.35), color: new THREE.Color(1.0, 0.68, 0.18), power: 4, distance: 6, glow: 0.05, kind: 'flash', group: 'blink' });
    CHECK.amber.push({ mat: lm.material, a, ph: CHECK.amber.length * 0.37 }); }
  const ex = Math.abs(Math.cos(ang)) * w / 2 + 0.25, ez = Math.abs(Math.sin(ang)) * w / 2 + 0.25;
  COLLIDERS.push({ x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez });
  return F;
}
function buildCheckpoint() {
  const M = northRoad('hwyMain'), q = M.S[Math.min(9, M.S.length - 1)], ang = Math.atan2(q.tx, q.tz), r = mulberry32(512);
  // sawhorses across both lanes, flares down the centre line toward the bridge, the cruiser angled across the eastbound lane
  for (const off of [-2.5, 0.25, 3.0]) loosely(off < 1 ? 'shut' : 'stay', () => barricade(q.x - q.tz * off, q.z + q.tx * off, ang + (r() - 0.5) * 0.12));   // while the bridge is open the lane to the island is clear: the first is put away, the middle one pulled aside
  loosely('lane', () => barricade(q.x - q.tz * 1.35 - q.tx * 1.7, q.z + q.tx * 1.35 - q.tz * 1.7, ang + 0.16));
  loosely('shut', () => { { const F = barricade(q.x - q.tz * 5.6 + q.tx * 1.2, q.z + q.tx * 5.6 + q.tz * 1.2, ang - 0.15, 2.2, false); F.sign(0, 1.58, 0.04, 2.1, 0.55, signUV('ROAD CLOSED', 'block', 3.8, '#f4f2ec', '#1a1a1a', 'BY ORDER OF THE SHERIFF')); for (const sx of [-0.8, 0.8]) F.box('wood', sx, 1.36, -0.025, 0.06, 0.8, 0.05, C(0xe8e4da), 1); F.box('paintedMetal', 0, 1.58, 0.017, 2.14, 0.59, 0.034, C(0xd8d4c8), 1); }
  { const F = barricade(q.x + q.tz * 5.4 + q.tx * 1.5, q.z - q.tx * 5.4 + q.tz * 1.5, ang + 0.12, 2.2, false); F.sign(0, 1.58, 0.04, 2.1, 0.55, signUV('BRIDGE CLOSED', 'block', 3.8, '#e07a20', '#1a1a1a', 'STORM · NO CROSSING')); for (const sx of [-0.8, 0.8]) F.box('wood', sx, 1.36, -0.025, 0.06, 0.8, 0.05, C(0xe8e4da), 1); F.box('paintedMetal', 0, 1.58, 0.017, 2.14, 0.59, 0.034, C(0xd8d4c8), 1); }
  });
  const fg = []; for (let k = 0; k < 5; k++) { const d = -4 - k * 4.4, x = q.x + q.tx * d + q.tz * (k % 2 ? 0.35 : -0.35), z = q.z + q.tz * d - q.tx * (k % 2 ? 0.35 : -0.35), y = groundHeight(x, z);
    const g = new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6); g.rotateZ(Math.PI / 2); g.rotateY(r() * 3); g.translate(x, y + 0.03, z); fg.push(g);
    if (k % 2 === 0) addAnchor({ pos: new THREE.Vector3(x, y + 0.3, z), color: new THREE.Color(1.0, 0.16, 0.05), power: 7, distance: 9, glow: 0.07, kind: 'flare', group: 'always', flicker: 0.55 }); }
  { const m = new THREE.Mesh(BGU.mergeGeometries(fg, false), new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff3010, emissiveIntensity: 6 })); scene.add(m); }
  const cp = new THREE.Vector3(q.x + q.tx * 7.5 + q.tz * 1.9, 0, q.z + q.tz * 7.5 - q.tx * 1.9), cry = ang + Math.PI + 0.55; placeCar('sedan', cp.x, cp.z, cry, 0xd8d8d2, { slope: true, kind: 'cruiser', on: () => !COAST.open }); { const c = COLLIDERS[COLLIDERS.length - 1]; c.onRoad = true; c.on = () => !COAST.open; } // parked across the lane on purpose
  // while the bridge is open he stands across the other lane, on the bridge side of the sawhorses
  { const x = q.x - q.tx * 5.6 - q.tz * 2.2, z = q.z - q.tz * 5.6 + q.tx * 2.2, ry = ang - 0.42; placeCar('sedan', x, z, ry, 0xd8d8d2, { slope: true, prop: true, kind: 'cruiser', on: () => COAST.open }); COLLIDERS.push({ cx: x, cz: z, hx: 1.0, hz: 2.65, ry, x0: x - 2.7, x1: x + 2.7, z0: z - 2.7, z1: z + 2.7, onRoad: true, top: groundHeight(x, z) + 1.45, high: groundHeight(x, z) + 1.45, on: () => COAST.open }); BARAT.open = new Frame(x, groundHeight(x, z), z, ry); }
  { const y = groundHeight(cp.x, cp.z), F = BARAT.shut = new Frame(cp.x, y, cp.z, cry); loosely('shut', () => F.box('metal', 0, 1.42, -0.2, 1.35, 0.06, 0.24, C(0x2a2a2a), 1)); loosely('lane', () => BARAT.open.box('metal', 0, 1.42, -0.2, 1.35, 0.06, 0.24, C(0x2a2a2a), 1)); GATES.lane.show = false;
    CHECK.red = blinkMesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), 0xff2010, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.32, 1.52, -0.2))); CHECK.blue = blinkMesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), 0x1040ff, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0.32, 1.52, -0.2)));
    CHECK.redA = addAnchor({ pos: F.P(-0.35, 1.8, -0.2), color: new THREE.Color(1, 0.08, 0.05), power: 24, distance: 18, glow: 0.09, kind: 'siren', group: 'blink' });
    CHECK.blueA = addAnchor({ pos: F.P(0.35, 1.8, -0.2), color: new THREE.Color(0.1, 0.25, 1), power: 26, distance: 18, glow: 0.09, kind: 'siren', group: 'blink' });
 }
  CHECK.pos.set(q.x, q.y, q.z);
  CHECK.eli.set(q.x - q.tx * 3.2 - q.tz * 1.6, 0, q.z - q.tz * 3.2 + q.tx * 1.6); CHECK.eli.y = groundHeight(CHECK.eli.x, CHECK.eli.z); CHECK.eliYaw = Math.atan2(-q.tx, -q.tz) + 0.25;
  loosely('slide', () => edgeBlock(M, M.S.length - 7, 1)); ROADFIRS[ROADFIRS.length - 1].gate = 'slide';   // came down that night
}
const ROADFIRS = [];   // laid down with the forest (layFallen in 06_world_nature), which owns the trees
function fallenTree(x, z, ang, len = 24, bare = 0) { // a fir across the road, roots torn up on one side
  const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)), a = new THREE.Vector3(x, 0, z).addScaledVector(dir, -len / 2), b = new THREE.Vector3(x, 0, z).addScaledVector(dir, len / 2);
  a.y = groundHeight(a.x, a.z) + 0.85; b.y = groundHeight(b.x, b.z) + 0.55; ROADFIRS.push({ a, b, len, bare });   // bare: so many metres of trunk above the roots without green
  const n = Math.ceil(len / 1.5); for (let k = 0; k <= n; k++) { const p = new THREE.Vector3().lerpVectors(a, b, k / n); COLLIDERS.push({ x0: p.x - 0.7, x1: p.x + 0.7, z0: p.z - 0.7, z1: p.z + 0.7 }); }
}
function edgeBlock(road, i, dirSign) { // where the slice ends: a fallen fir and a barricade, the road closed past it
  const q = road.S[clamp(i, 0, road.S.length - 1)], ang = Math.atan2(q.tx, q.tz);
  fallenTree(q.x + q.tx * 6 * dirSign, q.z + q.tz * 6 * dirSign, ang + Math.PI / 2 + 0.28, 26);
  const F = barricade(q.x - q.tx * 3 * dirSign, q.z - q.tz * 3 * dirSign, dirSign > 0 ? ang + Math.PI : ang, 3.2); F.sign(0, 1.58, 0.04, 2.6, 0.55, signUV('ROAD CLOSED', 'block', 4.6, '#f4f2ec', '#1a1a1a', 'SLIDE AHEAD · NO ACCESS')); for (const sx of [-1.0, 1.0]) F.box('wood', sx, 1.36, -0.025, 0.06, 0.8, 0.05, C(0xe8e4da), 1); F.box('paintedMetal', 0, 1.58, 0.017, 2.64, 0.59, 0.034, C(0xd8d4c8), 1);
}
function buildNorth() {
  buildDiner(); buildBridge(); buildCheckpoint(); buildFerryDock(); buildHighway9();
  const S = northRoad('hwyS'); edgeBlock(S, S.S.length - 14, 1);
}
function finishNorth() {
  if (DINER.tubeMat) { DINER.tubeMat.map = SIGNA.tex; DINER.tubeMat.needsUpdate = true; }
  if (DINER.welcomeMat) { DINER.welcomeMat.map = SIGNA.tex; DINER.welcomeMat.emissiveMap = SIGNA.tex; DINER.welcomeMat.needsUpdate = true; }
}
// ---------------------------------------------------------------- per frame: the door, the lights, the checkpoint, rain indoors
function spanLamps(dark = 0) { const m = GATES.bulbs?.mesh?.emissive; BRIDGE.lamps.forEach((a, i) => { a.mute = i >= BRIDGE.lamps.length - dark; }); if (m) m.geometry.setDrawRange(0, 36 * (BRIDGE.lamps.length - dark)); }   // so many of the bridge's lamps are out, counted from the mainland
function updateNorth(dt) {
  const h = STATE.hour, t = U.time.value, cam = camera.position; gateStep();
  DINER.open = isOnHours(h, [6, 22]); DINER.cars = isOnHours(h, [6.5, 21.6]);
  if (DINER.lightMat) DINER.lightMat.emissiveIntensity = DINER.blink !== null ? 0.02 + 2.4 * DINER.blink : DINER.open ? 2.4 : 0.25;
  if (DINER.strip) { const on = isOnHours(h, [16.4, 31.2]) ? DINER.tubes * 0.97 + 0.03 * DINER.tubes * Math.sin(t * 43) : 0; DINER.stripOn = on; DINER.stripMat.emissiveIntensity = on * 5.5; for (const a of DINER.strip) a.level = on; DINER.washMat.color.setRGB(1.0, 0.7, 0.25).multiplyScalar(on * 0.5 * Math.exp(-DINER.F.P(-4, 2, 0).distanceTo(cam) * 0.012)); DINER.wash.visible = on > 0; }
  for (const R of [DINE.room, DINE.kitchen]) if (R) { const want = DINER.open ? 1 : R === DINE.kitchen ? 0.05 : 0.015; R.level += (want - R.level) * (dt > 0 ? 1 - Math.exp(-dt * 3) : 1); if (DINER.blink !== null && R === DINE.room) R.level = Math.max(0.004, DINER.blink); }
  if (DINER.glassMat) DINER.glassMat.emissiveIntensity = DINER.open && !STATE.indoor ? 0.05 * (LOOK.night ?? 0) : 0; // the windows read warm from the lot after dark
  if (DINER.mercMat) DINER.mercMat.emissiveIntensity = (LOOK.lamps ?? 0) * 9;
  if (DINER.phoneMat) DINER.phoneMat.emissiveIntensity = (LOOK.lamps ?? 0) * 2.2;
  if (DINER.welcomeMat) DINER.welcomeMat.emissiveIntensity = (LOOK.lamps ?? 0) * 0.32;
  if (DINER.door) { const d = ME.distanceTo(DINER.doorPos), want = DINER.open && (d < 2.7 || DINER.hold) ? -1.35 : 0;
    if (want < 0 && DINER.doorAng > -0.05 && DINER.bell <= 0) { doorBell(0.5); DINER.bell = 1.5; } DINER.bell -= dt;
    DINER.doorAng = lerp(DINER.doorAng, want, 1 - Math.exp(-dt * (want < 0 ? 5 : 2.5))); DINER.door.rotation.y = DINER.F.ry + DINER.doorAng; }
  const I = DINER.inside; STATE.indoor = !!I && cam.x > I.x0 && cam.x < I.x1 && cam.z > I.z0 && cam.z < I.z1 && cam.y < DINER.floorY + 3.8;
  // the checkpoint: amber lamps blinking out of step, the cruiser's bar alternating red and blue
  for (const b of CHECK.amber) { const on = ((t * 1.15 + b.ph) % 1) < 0.42; b.mat.emissiveIntensity = on ? 7 : 0.25; b.a.level = on ? 1 : 0; }
  if (CHECK.red) { const ph = Math.floor(t * 2.7) % 2 === 0, s = Math.sin(t * 23) > -0.3; CHECK.red.material.emissiveIntensity = ph && s ? 10 : 0.3; CHECK.blue.material.emissiveIntensity = !ph && s ? 10 : 0.3; CHECK.redA.level = ph && s ? 1 : 0; CHECK.blueA.level = !ph && s ? 1 : 0; }
  // a faint neon buzz near the sign at night
  if (audioOn() && DINER.F) {
    if (!DINER.buzz || DINER.buzz.context !== AUDIO.ctx) DINER.buzz = neonHum(120);
    const sign = DINER.F.P(-4, 5, 0.5), d = cam.distanceTo(sign), on = isOnHours(h, [16.4, 31.2]) ? DINER.tubes * (1 - STORY.hush) : 0; DINER.buzz.gain.setTargetAtTime(on * 0.05 * Math.pow(clamp(1 - d / 26, 0, 1), 1.6) * (STORY.buzz ?? 1), AUDIO.ctx.currentTime, on ? 0.3 : 0.015); }
}

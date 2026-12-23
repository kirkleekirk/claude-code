
// =====================================================================================
// WORLD — the north end of the slice: the Lantern Hours Diner on Highway 9, the road out to the
// Widow's Span (mossy guardrails, bare maples leaning in over the lanes, the welcome sign), the
// bridge itself, the storm checkpoint on the mainland side, and the Old Ferry Dock reached by a
// muddy path under the first span
// =====================================================================================
const DINER = { F: null, pos: new THREE.Vector3(), phone: new THREE.Vector3(), lightMat: null, tubeMat: null, lotMat: null, glassMat: null, seats: {}, cars: true, door: null, doorAng: 0, doorPos: new THREE.Vector3(), open: true, floorY: 0, inside: null, buzz: null, bell: 0 };
const BRIDGE = { lamps: [], a: new THREE.Vector3(), b: new THREE.Vector3(), yAt: null, zc: 0 };
const CHECK = { pos: new THREE.Vector3(), eli: new THREE.Vector3(), eliYaw: 0, amber: [], red: null, blue: null, redA: null, blueA: null };
const FERRY = { pos: new THREE.Vector3() };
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
  let x = cx - total / 2; const out = [];
  words.forEach((w, i) => {
    const tw = W[i] * k, A = (W[i] / (0.84 * NEONA.ch)) * 1.04, qw = A * h, uv = neonUV(w.t, color, 'script', A, core), xc = x + tw / 2;
    F.neon(xc, y, z, qw, h, uv, intensity, onHours, colorHex, w.flicker || 0, 0); out.push(NEONS[NEONS.length - 1]);
    if (tubes) tubeSign(F, xc, y, z - 0.03, qw, h, w.t, A);
    x += tw + (w.gap ? sp * k : 0);
  });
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
  const sdf = (x, z) => { const qx = Math.abs(x - cx) - (w / 2 - rad), qz = Math.abs(z - cz) - (d / 2 - rad); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rad + (fbm(x * 0.21, z * 0.21, 2, 77) - 0.5) * 2.6 - 0.4; };
  patchGeo(mat, [cx, cz, w / 2 + 2.5, d / 2 + 2.5], 1.0, sdf, (x, z) => drawnHeight(x, z) + yOff, { edge: true, tile: 2.5 });
}

// ---------------------------------------------------------------- the Lantern Hours Diner
function buildDiner() {
  const B = TOWN.b, cx = -26, cz = -322, r = mulberry32(1956);
  const gy = addFlat(-24.5, cz, 41, 46, 9), F = new Frame(cx, gy + 0.25, cz, Math.PI / 2); DINER.F = F; DINER.pos.copy(F.P(-4, 0, -6)); DINER.floorY = gy + 0.27;
  // local +z faces Highway 9 (east), local +x points north. Dining room: x -11..3, z -12..0. Kitchen with June's flat above: x 3.3..11.1, z -12..-1.
  const cream = C(0xe9e4d4), teal = C(0x2b7c79), chrome = C(0xc9cdd1), red = C(0xa4232a), dark = C(0x182426), slab = C(0x9a968e);
  DINER.tubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.0, alphaTest: 0.5, envMapIntensity: 0.8 });
  DINER.lightMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffe0ae, emissiveIntensity: 2.4 });
  DINER.lotMat = wetMat({ color: 0xaaa296, tex: TEX.gravel, fray: 0.9, puddles: 1.0, reflect: true, wetDark: 0.55, wetRough: 0.3, wetReflect: 0.42, normalScale: 1.2, polygonOffset: true });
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
  // ---- south wall with two windows, the back wall, the partition with the kitchen pass-through
  F.box('paintedMetal', -11.1, 0.5, -6.15, 0.2, 1.0, 11.9, cream, 1); F.box('paintedMetal', -11.1, 3.3, -6.15, 0.2, 1.4, 11.9, cream, 1);
  for (const [a, b] of [[-12.1, -9.4], [-7.0, -5.0], [-2.6, -0.2]]) F.box('paintedMetal', -11.1, 1.8, (a + b) / 2, 0.2, 1.6, b - a, cream, 1);
  F.box('paintedMetal', -11.23, 1.0, -6.15, 0.1, 0.14, 12.0, teal, 1); F.box('metal', -11.23, 2.62, -6.15, 0.1, 0.08, 12.0, chrome, 1);
  F.box('paintedMetal', -4.05, 2.0, -12.0, 14.3, 4.0, 0.2, cream, 1);
  F.box('paintedMetal', 3.15, 0.6, -6.05, 0.3, 1.2, 11.7, cream, 1); F.box('paintedMetal', 3.15, 3.2, -6.05, 0.3, 1.6, 11.7, cream, 1);
  for (const [a, b] of [[-11.9, -10.6], [-8.2, -0.2]]) F.box('paintedMetal', 3.15, 1.8, (a + b) / 2, 0.3, 1.2, b - a, cream, 1);
  F.box('metal', 2.95, 1.22, -9.4, 0.5, 0.05, 2.5, chrome, 1);
  F.box('metal', 3.27, 1.8, -9.4, 0.02, 1.2, 2.4, C(0x3a3c3c), 1);                                     // the kitchen beyond: steel, a ticket rail, a heat lamp
  F.box('metal', 3.18, 2.2, -9.4, 0.14, 0.03, 2.3, C(0x9a9ea2), 1); for (let k = 0; k < 4; k++) F.box('paintedMetal', 3.2, 2.1, -10.3 + k * 0.55, 0.01, 0.16, 0.12, C(0xf0ece0), 1);
  dinerMesh(boxGeo(0.08, 0.04, 2.2), DINER.lightMat, F, 3.2, 2.35, -9.4, 0, false);
  // ---- roof, ceiling, the false front that carries the neon, a chrome eave
  F.box('roof', -4.05, 4.05, -6.05, 14.5, 0.2, 12.5, C(0x3a3c3e), 2);
  DINER.ceilMat = new THREE.MeshStandardMaterial({ color: 0xece8dc, roughness: 0.9, emissive: 0x6a5a44, emissiveIntensity: 0.6 }); dinerMesh(boxGeo(14.0, 0.06, 11.9), DINER.ceilMat, F, -4.05, 3.9, -6.05, 0, false);
  const panel = C(0x1d5452); F.box('paintedMetal', -4.05, 5.15, -0.05, 14.5, 2.1, 0.3, panel, 1); F.box('metal', -4.05, 6.24, -0.05, 14.6, 0.1, 0.36, chrome, 1); F.box('metal', -4.05, 4.08, 0.28, 14.7, 0.12, 0.62, chrome, 1);
  F.box('paintedMetal', -11.15, 5.15, -0.35, 0.2, 2.1, 0.4, panel, 1); F.box('paintedMetal', 3.05, 5.15, -0.35, 0.2, 2.1, 0.4, panel, 1);
  for (const x of [-9.2, -4.05, 1.1]) dinerMesh(cylGeo(0.13, 0.13, 0.03, 12), DINER.lightMat, F, x, 4.0, 0.42, 0, false);                 // canopy downlights under the eave
  addAnchor({ pos: F.P(-4.05, 3.95, 0.5), dir: F.D(0, -1, 0.35).normalize(), color: new THREE.Color(1.0, 0.86, 0.66), power: 120, angle: 1.15, penumbra: 0.8, distance: 10, glow: 0.04, kind: 'diner', group: 'diner' });
  const pink = '#ff4fa8', pinkCore = '#ffe6f2';
  const main = neonWords(F, [{ t: 'Lantern', gap: true }, { t: 'H', flicker: 0.35 }, { t: 'ours' }], -4.05, 5.16, 0.17, 1.85, pink, pinkCore, 6.5, [16.4, 31.2], 0xff4fa8, true);
  main[0].anchor = addAnchor({ pos: F.P(-4.05, 6.4, 1.6), dir: F.D(0, -0.7, 1).normalize(), color: new THREE.Color(0xff62ae), power: 62, angle: 1.2, penumbra: 0.85, distance: 26, glow: 0.2, kind: 'neon', group: 'neon' });
  F.neon(-9.0, 2.0, -0.32, 1.3, 0.5, neonUV('OPEN', '#ff3a2e', 'block', 2.6, '#ffe2da'), 4, [6, 22], 0xff3a2e, 0, 0);
  F.neon(1.0, 2.25, -0.32, 1.7, 0.48, neonUV('COFFEE · PIE', '#3fdcff', 'block', 3.5, '#e2fbff'), 3.5, [6, 22], 0x3fdcff, 0, 0);
  F.sign(-1.2, 1.38, -0.3, 0.85, 0.36, signUV('MARIONBERRY', 'painted', 2.4, '#efe9da', '#7a1a2a', 'PIE OF THE DAY'));
  // ---- kitchen and June's flat
  const sideC = C(0xd1cab6), trim = C(0xeeeae0);
  F.box('siding', 7.2, 3.5, -6.5, 7.8, 7.0, 11, sideC, 2.4); F.box('trim', 7.2, 3.55, -0.97, 7.9, 0.14, 0.1, trim, 1); F.box('trim', 7.2, 6.95, -0.97, 7.9, 0.12, 0.1, trim, 1);
  { const rise = 2.6, half = 3.9, ang = Math.atan2(rise, half), ext = half + 0.6;
    for (const sg of [-1, 1]) { const xc = 7.2 + sg * ext / 2, yc = 7.0 + rise * (1 - (ext / 2) / half) + 0.08; F.box('roof', xc, yc, -6.5, ext / Math.cos(ang), 0.14, 11.8, C(0x3a3c3e), 3, 0, 0, -sg * ang); }
    for (const zz of [-1.06, -11.94]) F.add('siding', triPrism(7.8, rise, 0.12, 2.4), 7.2, 7.0, zz, sideC); }
  for (const x of [5.2, 8.9]) { F.win(x, 5.2, -0.99, 1.1, 1.3, 3.2, 5, 5); frameWin(F, x, 5.2, -1.0, 1.1, 1.3, trim); }
  F.win(7.3, 1.95, -0.99, 1.5, 1.0, 2.5, 5, 1); frameWin(F, 7.3, 1.95, -1.0, 1.5, 1.0, trim);
  for (const z of [-4.4, -9.2]) { sideWin(F, 11.1, 5.2, z, 1, 1.0, 1.3, 5, 5); frameWin(F, 11.1, 5.2, z, 1.0, 1.3, trim, 1); }
  F.box('metal', 9.5, 8.7, -9, 0.5, 2.2, 0.5, C(0x8a8a86), 1); F.box('metal', 9.5, 9.85, -9, 0.7, 0.1, 0.7, C(0x6a6a66), 1); SMOKE_SOURCES.push(F.P(9.5, 10.0, -9));
  F.box('metal', 4.6, 9.35, -7, 0.05, 3.5, 0.05, C(0x6a6a66), 1); for (const [hy, w] of [[10.8, 1.6], [10.35, 1.15], [9.95, 0.8]]) F.box('metal', 4.6, hy, -7, 0.04, 0.04, w, C(0x6a6a66), 1);
  // June's stair up the north side, her landing, door and bulb
  { const bot = F.P(11.9, 0.0, -9.6), top = F.P(11.9, 3.49, -2.9); segBox('wood', bot, top, 1.0, 0.12, C(0x6a5a4a));
    for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13; F.box('wood', 11.9, lerp(0, 3.49, t) + 0.09, lerp(-9.6, -2.9, t), 0.95, 0.05, 0.3, C(0x7a6a58), 1); }
    F.box('wood', 11.9, 3.49, -2.05, 1.3, 0.12, 1.7, C(0x7a6a58), 1); for (const z of [-1.25, -2.85]) F.box('wood', 12.5, 1.72, z, 0.14, 3.44, 0.14, C(0x6a5a4a), 1);
    segBox('wood', F.P(12.4, 0.95, -9.6), F.P(12.4, 4.45, -2.9), 0.06, 0.06, C(0x5a4a3a)); F.box('wood', 12.5, 4.4, -2.05, 0.06, 0.06, 1.7, C(0x5a4a3a), 1); F.box('wood', 11.9, 4.4, -1.22, 1.3, 0.06, 0.06, C(0x5a4a3a), 1);
    F.box('dark', 11.13, 4.6, -2.05, 0.06, 2.1, 0.95, C(0x3a2a1e), 1); F.box('trim', 11.15, 5.7, -2.05, 0.08, 0.1, 1.15, trim, 1);
    F.box('bulb', 11.2, 5.95, -2.8, 0.12, 0.16, 0.12, C(0xffffff), 1); addAnchor({ pos: F.P(11.7, 5.8, -2.5), color: new THREE.Color(1.0, 0.72, 0.42), power: 10, distance: 8, glow: 0.02, kind: 'porch', group: 'porch', onRange: [18, 30.5] });
    colL(F, 11.1, 12.65, -9.9, -1.15); }
  // back: kitchen door and its bulb, the dumpster, the propane tank, milk crates
  F.box('dark', -1.5, 1.05, -12.13, 1.0, 2.1, 0.06, C(0x5a4a3a), 1); F.box('bulb', -1.5, 2.4, -12.2, 0.12, 0.16, 0.12, C(0xffffff), 1);
  addAnchor({ pos: F.P(-1.5, 2.3, -12.6), color: new THREE.Color(1.0, 0.75, 0.45), power: 12, distance: 9, glow: 0.02, kind: 'porch', group: 'always' });
  F.box('paintedMetal', 5, 0.7, -14.2, 2.0, 1.4, 1.3, C(0x2f4a36), 1); F.box('paintedMetal', 5, 1.45, -14.2, 2.1, 0.08, 1.4, C(0x1e3024), 1, 0, -0.15); colL(F, 3.9, 6.1, -15.0, -13.4);
  { const t = cylGeo(0.55, 0.55, 2.4, 14, 1); t.rotateZ(Math.PI / 2); F.add('paintedMetal', t, -7, 0.8, -14.2, C(0xe8e8e2)); for (const sx of [-0.7, 0.7]) F.box('concreteV', -7 + sx, 0.15, -14.2, 0.2, 0.3, 0.6, slab, 1); colL(F, -8.3, -5.7, -14.8, -13.6); }
  for (let k = 0; k < 4; k++) F.box('paintedMetal', 1 + (k % 2) * 0.48, 0.17 + Math.floor(k / 2) * 0.34, -13.0, 0.42, 0.32, 0.42, C(k % 3 ? 0x2a4a8a : 0x8a2a22), 1);
  // ---- inside: checkerboard floor, wainscot, the counter and nine stools, back bar with pies, six booths, jukebox, menu boards, the clock
  { const g = new THREE.PlaneGeometry(13.8, 11.7); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 13.8 / 2.4, uv.getY(i) * 11.7 / 2.4);
    dinerMesh(g, new THREE.MeshStandardMaterial({ map: checkerTex(), roughness: 0.22, metalness: 0.0, envMapIntensity: 0.9 }), F, -4.0, 0.02, -6.05, 0, false); }
  // painted plaster on the inside of the walls, warm with the room's own light (the light pool can't spare a lamp for every wall)
  DINER.wallMat = new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.85, emissive: 0x7a5c3c, emissiveIntensity: 0.32 });
  { const W = (x, y, z, sx, sy, sz) => dinerMesh(boxGeo(sx, sy, sz), DINER.wallMat, F, x, y, z, 0, false);
    W(-3.99, 2.495, -11.885, 13.94, 2.75, 0.01); W(-3.99, 3.235, -0.215, 13.94, 1.27, 0.01);
    W(-10.985, 3.235, -6.05, 0.01, 1.27, 11.7); for (const [a, b] of [[-11.88, -9.4], [-7.0, -5.0], [-2.6, -0.22]]) W(-10.985, 1.86, (a + b) / 2, 0.01, 1.48, b - a);
    W(2.985, 3.14, -6.05, 0.01, 1.46, 11.7); for (const [a, b] of [[-11.88, -10.6], [-8.2, -0.22]]) W(2.985, 1.8, (a + b) / 2, 0.01, 1.2, b - a); W(2.985, 0.6, -6.05, 0.01, 1.2, 11.7); }
  F.box('paintedMetal', -4.05, 0.55, -11.86, 13.8, 1.1, 0.04, teal, 1); F.box('paintedMetal', -10.96, 0.55, -6.05, 0.04, 1.1, 11.7, teal, 1); F.box('metal', -4.05, 1.12, -11.85, 13.8, 0.04, 0.05, chrome, 1);
  F.box('paintedMetal', -4.2, 0.55, -7.6, 11, 1.1, 0.7, red, 1); F.box('metal', -4.2, 0.08, -7.24, 11, 0.16, 0.04, chrome, 1); F.box('metal', -4.2, 0.85, -7.24, 11, 0.04, 0.03, chrome, 1);
  F.box('paintedMetal', -4.2, 1.14, -7.55, 11.3, 0.06, 0.95, C(0xdcd5c6), 1); F.box('metal', -4.2, 1.11, -7.06, 11.3, 0.05, 0.04, chrome, 1); colL(F, -9.8, 1.4, -8.0, -7.2);
  DINER.seats.counter = [];
  for (let k = 0; k < 9; k++) { const x = -9.2 + k * 1.24; F.add('metal', cylGeo(0.05, 0.13, 0.7, 8), x, 0.36, -6.55, chrome); F.add('paintedMetal', cylGeo(0.21, 0.2, 0.1, 14), x, 0.75, -6.55, red); F.add('metal', cylGeo(0.215, 0.215, 0.02, 14), x, 0.7, -6.55, chrome); DINER.seats.counter.push(F.P(x, 0, -6.55)); }
  // on the counter: register, a pie under glass, napkins, sugar
  F.box('dark', 0.6, 1.33, -7.7, 0.45, 0.32, 0.4, C(0x2a2a28), 1); F.box('metal', 0.6, 1.52, -7.78, 0.4, 0.06, 0.25, chrome, 1);
  F.add('paintedMetal', cylGeo(0.17, 0.17, 0.06, 16), -6.8, 1.2, -7.55, C(0x8a2a3a)); F.add('metal', new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), -6.8, 1.17, -7.55, C(0xd8e8ea));
  for (const x of [-8.6, -5.1, -2.6, -0.3]) { F.box('metal', x, 1.24, -7.4, 0.12, 0.14, 0.07, chrome, 1); F.add('metal', cylGeo(0.035, 0.035, 0.12, 8), x + 0.14, 1.23, -7.4, C(0xe8e8e8)); }
  F.box('wood', -4.2, 0.5, -11.3, 12, 1.0, 0.7, C(0x8a8478), 1); F.box('paintedMetal', -4.2, 1.02, -11.3, 12.1, 0.05, 0.75, C(0xdcd5c6), 1); colL(F, -10.3, 1.9, -11.7, -10.9);
  F.box('metal', -6.5, 1.36, -11.3, 1.5, 0.62, 0.6, C(0xd8e8e8), 1); for (let k = 0; k < 3; k++) for (const sh of [1.15, 1.45]) F.add('paintedMetal', cylGeo(0.17, 0.17, 0.07, 14), -7.0 + k * 0.5, sh, -11.3, C([0xa83a2a, 0xc8a050, 0x6a2a4a][(k + (sh > 1.3 ? 1 : 0)) % 3]));
  F.box('metal', -2.4, 1.45, -11.36, 1.1, 0.8, 0.5, C(0xb8bcc0), 1); for (const x of [-2.75, -2.05]) F.add('dark', cylGeo(0.09, 0.08, 0.22, 10), x, 1.16, -11.06, C(0x2a1a10));
  F.box('metal', 0.2, 1.27, -11.3, 0.42, 0.5, 0.42, C(0x8ac8c0), 1);
  ['BREAKFAST ALL DAY', 'PIE · COFFEE 50¢', 'CHOWDER · BURGERS'].forEach((t, k) => F.sign(-8.2 + k * 3.6, 2.72, -11.87, 3.0, 0.72, signUV(t, 'block', 4.2, '#1c1c1a', '#f0ece0')));
  { const cxk = -4.2, cyk = 3.45; F.add('paintedMetal', (() => { const g = cylGeo(0.3, 0.3, 0.05, 20); g.rotateX(Math.PI / 2); return g; })(), cxk, cyk, -11.87, C(0xf2eee2)); F.add('metal', (() => { const g = cylGeo(0.32, 0.32, 0.04, 20); g.rotateX(Math.PI / 2); return g; })(), cxk, cyk, -11.89, chrome);
    for (const [len, ang, wid] of [[0.17, (3 + 12 / 60) / 12 * Math.PI * 2, 0.035], [0.26, 12 / 60 * Math.PI * 2, 0.022]]) F.box('dark', cxk + Math.sin(ang) * len / 2, cyk + Math.cos(ang) * len / 2, -11.83, wid, len, 0.01, C(0x111111), 1, 0, 0, -ang); } // stopped at 3:12
  DINER.seats.booths = [];
  [-9.6, -7.7, -5.8, -2.3, -0.4, 1.5].forEach((x, k) => {
    F.box('paintedMetal', x, 0.74, -1.05, 0.75, 0.05, 1.15, C(0xdcd5c6), 1); F.box('metal', x, 0.715, -1.05, 0.77, 0.02, 1.17, chrome, 1); F.add('metal', cylGeo(0.05, 0.05, 0.72, 8), x, 0.37, -1.05, chrome);
    for (const sx of [-0.68, 0.68]) { F.box('paintedMetal', x + sx, 0.42, -1.05, 0.5, 0.18, 1.4, red, 1); F.box('paintedMetal', x + sx * 1.32, 0.86, -1.05, 0.12, 0.9, 1.4, red, 1); F.box('dark', x + sx, 0.17, -1.05, 0.5, 0.33, 1.3, C(0x2a2a28), 1); F.box('metal', x + sx * 1.32, 1.32, -1.05, 0.14, 0.03, 1.4, chrome, 1); }
    F.add('metal', cylGeo(0.03, 0.03, 0.13, 8), x + 0.15, 0.83, -0.66, C(0xe8e8e8)); F.add('paintedMetal', cylGeo(0.03, 0.03, 0.18, 8), x - 0.15, 0.86, -0.66, red); F.box('metal', x, 0.82, -0.62, 0.1, 0.12, 0.08, chrome, 1);
    DINER.seats.booths.push({ a: F.P(x - 0.68, 0, -1.05), b: F.P(x + 0.68, 0, -1.05) });
    colL(F, x - 0.98, x + 0.98, -1.78, -0.3);
    if (k === 5) { // booth six: three weeks of pancakes nobody ate, and a little book left open
      F.add('paintedMetal', cylGeo(0.17, 0.17, 0.012, 16), x - 0.1, 0.772, -1.25, C(0xf2f2ec)); for (let s = 0; s < 3; s++) F.add('paintedMetal', cylGeo(0.12, 0.12, 0.024, 14), x - 0.1, 0.79 + s * 0.025, -1.25, C(0xc8964a));
      F.box('dark', x + 0.18, 0.775, -0.92, 0.16, 0.012, 0.22, C(0xe8e0c8), 1, 0.35); F.box('dark', x + 0.18, 0.772, -0.92, 0.17, 0.006, 0.23, C(0x2a2018), 1, 0.35); }
  });
  { const jp = F.P(-10.45, 0, -4.6), J = new Frame(jp.x, jp.y, jp.z, F.ry + Math.PI / 2);
    J.box('wood', 0, 0.75, 0, 0.9, 1.5, 0.55, C(0x6a3a2a), 1); J.add('wood', (() => { const g = cylGeo(0.45, 0.45, 0.55, 16, 1); g.rotateX(Math.PI / 2); return g; })(), 0, 1.5, 0, C(0x7a4a32));
    J.neon(0, 1.15, 0.29, 0.7, 0.75, neonUV('♫', '#ffb040', 'block', 0.93, '#fff1d2'), 3, [6, 22], 0xffa040, 0.05, 0); J.box('metal', 0, 0.45, 0.28, 0.7, 0.3, 0.02, chrome, 1); colL(F, -10.95, -10.15, -5.1, -4.1); }
  F.box('paintedMetal', -10.55, 0.9, -9.6, 0.7, 1.8, 0.55, C(0x7a1a1a), 1); F.box('metal', -10.2, 1.2, -9.6, 0.02, 0.5, 0.45, chrome, 1); colL(F, -10.95, -10.15, -9.95, -9.25);
  for (const [x, z] of [[-9, -3.2], [-6, -3.2], [-3, -3.2], [0.4, -3.2], [-8, -9.2], [-4.2, -9.2], [-0.4, -9.2]]) { dinerMesh(new THREE.SphereGeometry(0.2, 14, 10), DINER.lightMat, F, x, 3.32, z, 0, false); F.box('metal', x, 3.65, z, 0.02, 0.5, 0.02, C(0x2a2a28), 1); F.add('metal', cylGeo(0.06, 0.09, 0.06, 10), x, 3.54, z, chrome); }
  for (const [x, z] of [[-7.4, -4.6], [-1.0, -4.6], [-4.2, -9.6]]) addAnchor({ pos: F.P(x, 3.7, z), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1.0, 0.8, 0.56), power: 150, angle: 1.3, penumbra: 0.9, distance: 12, glow: 0.0, kind: 'diner', group: 'diner' });
  addAnchor({ pos: F.P(-4.2, 2.5, -9.2), color: new THREE.Color(1.0, 0.82, 0.6), power: 26, distance: 7.5, glow: 0.0, kind: 'diner', group: 'diner' }); // warm fill on the back bar and walls
  // glass you can see through: the booth windows, the side windows, the door
  { const gm = new THREE.MeshPhysicalMaterial({ color: 0x9ab0b0, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.14, envMapIntensity: 1.6, depthWrite: false, emissive: 0xffc890, emissiveIntensity: 0 }); DINER.glassMat = gm;
    for (const [a, b] of wins) dinerMesh(new THREE.PlaneGeometry(b - a, 1.55), gm, F, (a + b) / 2, 1.8, -0.06, 0, false).renderOrder = 3;
    for (const [a, b] of [[-9.4, -7.0], [-5.0, -2.6]]) dinerMesh(new THREE.PlaneGeometry(b - a, 1.55), gm, F, -11.1, 1.8, (a + b) / 2, -Math.PI / 2, false).renderOrder = 3; }
  // the door: a real leaf on a hinge; it swings in when you walk up while the diner is open, and the little bell rings
  { const db = new Bucket('dinerDoor'); db.add(boxGeo(0.06, 2.18, 0.05), -0.97, 1.09, 0, 0, chrome); db.add(boxGeo(0.06, 2.18, 0.05), -0.03, 1.09, 0, 0, chrome); db.add(boxGeo(1.0, 0.07, 0.05), -0.5, 2.15, 0, 0, chrome);
    db.add(boxGeo(1.0, 0.9, 0.04), -0.5, 0.47, 0, 0, C(0xb8bcc0)); db.add(boxGeo(0.7, 0.05, 0.05), -0.5, 1.05, 0.06, 0, chrome); db.add(boxGeo(0.7, 0.05, 0.05), -0.5, 1.05, -0.06, 0, chrome);
    const mesh = db.build(MATS.metal, { loose: true }), pv = new THREE.Group(); pv.position.copy(F.P(-3.56, 0.02, -0.1)); pv.rotation.y = F.ry; pv.add(mesh);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15), DINER.glassMat); gl.position.set(-0.5, 1.5, 0); gl.renderOrder = 3; pv.add(gl); scene.add(pv);
    DINER.door = pv; DINER.doorPos.copy(F.P(-4.05, 1.0, 0)); colL(F, -4.6, -3.5, -0.2, 0.0, () => !DINER.open); }
  // walls you can't walk through (the doorway is the gap between the two front pieces)
  colL(F, -11.3, -4.6, -0.22, 0.02); colL(F, -3.5, 3.3, -0.22, 0.02); colL(F, -11.25, -10.95, -12.2, -0.2); colL(F, -11.25, 3.3, -12.2, -11.9); colL(F, 2.95, 11.15, -12.2, -0.95);
  dryBox(F, -11.3, 3.1, -12.2, 0.55, 3.9); platL(F, -11.0, 3.0, -12.0, -0.15, gy + 0.27); { const a = F.P(-11, 0, -12), b = F.P(3, 0, 0); DINER.inside = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }; }
  // ---- out front: newspaper box and a bench by the door
  F.box('paintedMetal', -6.1, 0.5, 0.75, 0.5, 1.0, 0.45, C(0x2a4a8a), 1); F.sign(-6.1, 0.82, 0.98, 0.42, 0.16, signUV('HERALD', 'block', 2.6, '#2a4a8a', '#ffffff')); colL(F, -6.4, -5.8, 0.5, 1.0);
  F.box('wood', -1.9, 0.45, 0.85, 1.8, 0.06, 0.45, C(0x6a4a32), 1); F.box('wood', -1.9, 0.75, 1.05, 1.8, 0.35, 0.05, C(0x6a4a32), 1); for (const sx of [-0.75, 0.75]) F.box('metal', -1.9 + sx, 0.22, 0.85, 0.06, 0.44, 0.4, C(0x1a1c1c), 1);
  // ---- the lot: the payphone at the far corner by the road (forty paces from the door), two mercury lamps, the roadside sign
  { const px = -8.2, pz = -303.4, py = drawnHeight(px, pz), PF = new Frame(px, py, pz, -Math.PI / 2);
    PF.box('metal', 0, 0.78, -0.05, 0.12, 1.56, 0.12, C(0x6a6a66), 1); PF.box('paintedMetal', 0, 1.55, 0.06, 0.5, 0.75, 0.32, C(0x8a9094), 1); PF.box('dark', 0, 1.5, 0.23, 0.24, 0.52, 0.05, C(0x111111), 1);
    PF.box('dark', -0.18, 1.62, 0.25, 0.08, 0.36, 0.08, C(0x1a1a1a), 1); PF.box('metal', 0.14, 1.72, 0.23, 0.1, 0.06, 0.04, chrome, 1);
    PF.box('paintedMetal', 0, 2.22, 0.08, 0.84, 0.08, 0.66, C(0x2a4a8a), 1); PF.sign(0, 2.07, 0.42, 0.76, 0.17, signUV('TELEPHONE', 'block', 4.4, '#2a4a8a', '#ffffff'));
    DINER.phoneMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xdff2ff, emissiveIntensity: 0 }); { const m = new THREE.Mesh(boxGeo(0.52, 0.03, 0.32), DINER.phoneMat); m.applyMatrix4(PF.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.165, 0.08))); scene.add(m); }
    addAnchor({ pos: PF.P(0, 2.05, 0.45), color: new THREE.Color(0.8, 0.92, 1.0), power: 7, distance: 6, glow: 0.015, kind: 'fluor', group: 'street' });
    DINER.phone.set(px, py, pz); COLLIDERS.push({ x0: px - 0.35, x1: px + 0.35, z0: pz - 0.35, z1: pz + 0.35 }); }
  for (const [lx, lz] of [[-12.5, -334], [-14.5, -306.5]]) { const y = drawnHeight(lx, lz); B.wood.add(cylGeo(0.12, 0.17, 9, 8), lx, y + 4.5, lz, 0, C(0x5a4a3a)); B.metal.add(boxGeo(1.2, 0.08, 0.08), lx + 0.6, y + 8.95, lz, 0, C(0x5a5a58));
    B.metal.add(boxGeo(0.7, 0.2, 0.36), lx + 1.1, y + 8.9, lz, 0, C(0x8d9094)); { if (!DINER.mercMat) DINER.mercMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xc8fff0, emissiveIntensity: 0 }); const hm = new THREE.Mesh(boxGeo(0.52, 0.05, 0.28), DINER.mercMat); hm.position.set(lx + 1.1, y + 8.78, lz); scene.add(hm); }
    addAnchor({ pos: new THREE.Vector3(lx + 1.1, y + 8.7, lz), dir: new THREE.Vector3(0.15, -1, 0).normalize(), color: new THREE.Color(0.62, 0.92, 0.86), power: 430, angle: 1.05, penumbra: 0.65, distance: 32, glow: 0.5, kind: 'mercury', group: 'street' });
    COLLIDERS.push({ x0: lx - 0.25, x1: lx + 0.25, z0: lz - 0.25, z1: lz + 0.25 }); }
  { const sx0 = -6.0, sz0 = -310.6, y = drawnHeight(sx0, sz0), ry = 0.25, SF = new Frame(sx0, y, sz0, ry), SB = new Frame(sx0, y, sz0, ry + Math.PI);
    for (const sx of [-1.4, 1.4]) { SF.add('metal', cylGeo(0.12, 0.14, 7.6, 8), sx, 3.8, 0, C(0x3a3a3a)); const p = SF.P(sx, 0, 0); COLLIDERS.push({ x0: p.x - 0.2, x1: p.x + 0.2, z0: p.z - 0.2, z1: p.z + 0.2 }); }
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
function signPost(x, z, ang, w, h, uv, opts = {}) { // a road sign on one or two posts, facing local +z
  const y = drawnHeight(x, z), F = new Frame(x, y, z, ang), ph = opts.ph ?? 2.1, wood = !!opts.wood;
  for (const sx of (w > 1.4 ? [-w * 0.3, w * 0.3] : [0])) F.box(wood ? 'wood' : 'metal', sx, (ph + h / 2) / 2, -0.06, wood ? 0.16 : 0.07, ph + h / 2, wood ? 0.16 : 0.07, C(wood ? 0x5a4030 : 0x8a8e90), 1);
  if (opts.diamond) { const g = quadGeo(w, w, 1, uv[0], uv[1], uv[2], uv[3]); g.rotateZ(Math.PI / 4); TOWN.b.signs.addMatrix(g, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, ph + w * 0.35, 0.02)), _white); F.box('paintedMetal', 0, ph + w * 0.35, -0.01, w * 0.72, w * 0.72, 0.02, C(0x8a8e90), 1, 0, 0, Math.PI / 4); }
  else { F.sign(0, ph + h / 2, 0.02, w, h, uv); F.box(wood ? 'wood' : 'paintedMetal', 0, ph + h / 2, -0.02, w + (wood ? 0.24 : 0.04), h + (wood ? 0.24 : 0.04), wood ? 0.1 : 0.02, C(wood ? 0x4a3020 : 0x8a8e90), 1); }
  if (opts.roof) { F.box('roof', 0, ph + h + 0.3, -0.06, w + 0.8, 0.08, 0.75, C(0x3a3028), 2, 0, 0.28); }
  COLLIDERS.push({ x0: x - 0.25, x1: x + 0.25, z0: z - 0.25, z1: z + 0.25 }); SIGNPOSTS.push({ x, z });
  return F;
}
const WPROF = [[-0.155, 0.012], [-0.125, 0.0], [-0.095, 0.03], [-0.07, 0.078], [-0.035, 0.078], [-0.012, 0.02], [0.012, 0.02], [0.035, 0.078], [0.07, 0.078], [0.095, 0.03], [0.125, 0.0], [0.155, 0.012]];   // height, depth toward the road
function wBeam(P) {   // corrugated highway rail through the points P (each with the direction to the road); n: how each facet leans
  const a = P[0], b = P[1], y = P[P.length - 1], z = P[P.length - 2], end = (e, f, t, h) => ({ x: e.x + (e.x - f.x) * t, y: drawnHeight(e.x + (e.x - f.x) * t, e.z + (e.z - f.z) * t) + h, z: e.z + (e.z - f.z) * t, nx: e.nx, nz: e.nz, old: true }), L = [end(a, b, 1.9, -0.2), end(a, b, 0.9, 0.36), ...P, end(y, z, 0.9, 0.36), end(y, z, 1.9, -0.2)];
  const pos = [], nor = [], uv = [], put = (p, k, s) => { const [h, d] = WPROF[k]; pos.push(p.x + p.nx * d, p.y + h, p.z + p.nz * d); }, col = [];
  for (let i = 0; i + 1 < L.length; i++) { const p = L[i], q = L[i + 1], c = q.old ? C(0x84897a) : C(0x9b9f9b);
    for (let k = 0; k + 1 < WPROF.length; k++) { const dh = WPROF[k + 1][0] - WPROF[k][0], dd = WPROF[k + 1][1] - WPROF[k][1], l = Math.hypot(dh, dd), nn = (e) => [e.nx * dh / l, -dd / l, e.nz * dh / l];
      for (const back of [0, 1]) { const V = back ? [[p, k], [p, k + 1], [q, k + 1], [p, k], [q, k + 1], [q, k]] : [[p, k], [q, k + 1], [p, k + 1], [p, k], [q, k], [q, k + 1]]; const fx = (q.x - p.x), fz = (q.z - p.z), flip = (fx * p.nz - fz * p.nx) > 0; const W = flip ? V : [V[0], V[2], V[1], V[3], V[5], V[4]];
        for (const [e, m] of W) { put(e, m); const n = nn(e), g = back ? -1 : 1; nor.push(n[0] * g, n[1] * g, n[2] * g); uv.push(i * 2 + (e === q ? 2 : 0), WPROF[m][0]); col.push(c.r, c.g, c.b); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // cut into 24 m lengths so the batches stay local
  const per = (WPROF.length - 1) * 12, n = pos.length / 3; for (let s = 0; s < n; s += per * 12) { const e = Math.min(n, s + per * 12), h = new THREE.BufferGeometry(); for (const [k, z2] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) h.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(s * z2, e * z2), z2)); h.userData.cls = 2; TOWN.b.paintedMetal.addMatrix(h, new THREE.Matrix4(), null, true); }
}
function roadsideDress(R, s0, s1, seed) { // mossy guardrails, white delineators and bare maples leaning in over the lanes
  const B = TOWN.b, S = R.S, half = R.spec.half, r = mulberry32(seed), at = (s) => S[clamp(Math.round(s / 2), 0, S.length - 1)];
  const otherRoad = (x, z, m = 6) => { const n = nearestRoad(x, z); return n && n.road !== R && n.d < n.half + m; };
  for (const sd of [-1, 1]) { let run = [];
    const flush = () => { if (run.length > 2) wBeam(run); run = []; };
    for (let s = s0; s <= s1; s += 2) {
      const q = at(s), px = q.x - q.tz * sd * (half + 1.15), pz = q.z + q.tx * sd * (half + 1.15), oc = occGet(px, pz);
      if (otherRoad(px, pz) || oc === 2 || oc === 4 || terrainHeight(px, pz) < WORLD.waterLevel + 0.5) { flush(); continue; }
      const py = drawnHeight(px, pz), ang = Math.atan2(q.tx, q.tz), nx = q.tz * sd, nz = -q.tx * sd, pc = r() < 0.55 ? C(0x6c7258) : C(0x74644f);
      B.wood.add(boxGeo(0.16, 1.0, 0.2, 1), px, py + 0.38, pz, ang, pc); B.wood.add(boxGeo(0.15, 0.34, 0.16, 1), px + nx * 0.155, py + 0.66, pz + nz * 0.155, ang, pc);
      run.push({ x: px + nx * 0.235, y: py + 0.66, z: pz + nz * 0.235, nx, nz, old: run.length ? r() < 0.4 : false });
    } flush(); }
  for (let s = s0; s < s1; s += 44) for (const sd of [-1, 1]) { const q = at(s), px = q.x - q.tz * sd * (half + 2.0), pz = q.z + q.tx * sd * (half + 2.0); if (otherRoad(px, pz) || occGet(px, pz) === 2) continue; const py = drawnHeight(px, pz), ang = Math.atan2(q.tx, q.tz);
    B.paintedMetal.add(boxGeo(0.1, 1.15, 0.06, 1), px, py + 0.57, pz, ang, C(0xe8e8e2)); B.paintedMetal.add(boxGeo(0.08, 0.16, 0.07, 1), px, py + 1.0, pz, ang, C(sd > 0 ? 0xd89020 : 0xe8e8e2)); }
  for (let s = s0; s < s1; s += 7 + r() * 5) for (const sd of [-1, 1]) {
    if (r() < 0.16) continue; const q = at(s), off = half + 4.6 + r() * 2.4, px = q.x - q.tz * sd * off, pz = q.z + q.tx * sd * off;
    if (otherRoad(px, pz, 9) || !occDiskFree(px, pz, 1.4) || terrainHeight(px, pz) < WORLD.waterLevel + 1.5) continue;
    YARD_TREES.push({ x: px, z: pz, s: 0.92 + r() * 0.34, kind: 2, lx: q.tz * sd, lz: -q.tx * sd }); occDisk(px, pz, 1.2, 2);
  }
}
function buildHighway9() {
  const R = northRoad('hwyN'), L = R.len, M = northRoad('hwyMain');
  roadsideDress(R, 150, L - 4, 909); roadsideDress(M, 4, M.len - 16, 919);
  const sideAt = (RR, s, sd, off) => { const q = RR.S[clamp(Math.round(s / 2), 0, RR.S.length - 1)]; return { x: q.x - q.tz * sd * (RR.spec.half + off), z: q.z + q.tx * sd * (RR.spec.half + off), ang: Math.atan2(q.tx, q.tz) }; };
  // signs for traffic coming into town (sd -1, facing back along the road: ang) and for traffic heading out (sd +1, ang + PI)
  { const p = sideAt(R, L - 34, -1, 2.9); const F = signPost(p.x, p.z, p.ang - 0.18, 5.4, 2.1, signUV('WELCOME TO ALRGAR', 'serif', 5.4 / 2.1, '#4a2e1a', '#ecd9a8', 'EST. 1889  ·  LUCKY EVER SINCE'), { wood: true, ph: 0.9, roof: true });
    F.box('wood', 0, 0.28, 0.6, 4.6, 0.32, 0.7, C(0x5a4030), 1); for (const x of [-1.7, -0.6, 0.6, 1.7]) F.add('paintedMetal', cylGeo(0.13, 0.11, 0.24, 10), x, 0.56, 0.6, C(0xc8641a)); for (const x of [-1.15, 1.15]) F.add('paintedMetal', cylGeo(0.09, 0.08, 0.18, 10), x, 0.53, 0.6, C(0xd8a040));
    const uvw = signUV('WELCOME TO ALRGAR', 'serif', 5.4 / 2.1, '#4a2e1a', '#ecd9a8', 'EST. 1889  ·  LUCKY EVER SINCE'); DINER.welcomeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, emissive: 0xffd8a0, emissiveIntensity: 0 });
    { const m = new THREE.Mesh(quadGeo(5.4, 2.1, 1, uvw[0], uvw[1], uvw[2], uvw[3]), DINER.welcomeMat); m.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.9 + 1.05, 0.03))); scene.add(m); }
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
  addStatic(ribbonGeo(DS, 3.7, 0.03), MATS.roadHwy);
  for (let x = x0; x < x1 - 0.01; x += 10) { const xb = Math.min(x1, x + 10), a = new THREE.Vector3(x, yAt(x) - 0.37, zAt(x)), b = new THREE.Vector3(xb, yAt(xb) - 0.37, zAt(xb));
    segBox('concreteV', a, b, 12.2, 0.7, conc); for (const sd of [-1, 1]) segBox('concreteV', a.clone().add(new THREE.Vector3(0, 0.48, sd * 4.45)), b.clone().add(new THREE.Vector3(0, 0.48, sd * 4.45)), 1.5, 0.22, C(0xa9a59b)); }
  RAMPS.push({ x0, x1, z0: zc - 5.3, z1: zc + 5.3, f: (x, z) => yAt(x) + 0.02 + (Math.abs(z - zc) > 3.7 ? 0.2 : 0) });
  for (let x = x0; x <= x1; x += 2.5) for (const sd of [-1, 1]) B.metal.add(boxGeo(0.07, 1.05, 0.07, 1), x, yAt(x) + 0.75, zAt(x) + sd * 5.12, 0, C(0x6a6e6a));
  for (let x = x0; x < x1 - 0.01; x += 10) { const xb = Math.min(x1, x + 10); for (const sd of [-1, 1]) for (const hy of [0.72, 1.24]) segBox('metal', new THREE.Vector3(x, yAt(x) + hy, zAt(x) + sd * 5.12), new THREE.Vector3(xb, yAt(xb) + hy, zAt(xb) + sd * 5.12), 0.06, 0.07, C(0x6a6e6a)); }
  for (const sd of [-1, 1]) COLLIDERS.push({ x0: x0 + 1, x1: x1 - 1, z0: zc + sd * 5.12 - 0.1, z1: zc + sd * 5.12 + 0.1 });
  // the trusses
  const tA = x0 + 8, tB = x1 - 6, SL = (tB - tA) / 3, spans = [[tA, tA + SL], [tA + SL, tA + 2 * SL], [tA + 2 * SL, tB]], Ht = 11.5, W = 6.0;
  spans.forEach(([sa, sb], si) => {
    const n = 10, dx = (sb - sa) / n, node = (i, sd, top) => new THREE.Vector3(sa + i * dx, yAt(sa + i * dx) - 0.15 + (top ? Ht : 0), zAt(sa + i * dx) + sd * W);
    for (const sd of [-1, 1]) {
      for (let i = 0; i < n; i++) segBox('paintedMetal', node(i, sd, 0), node(i + 1, sd, 0), 0.5, 0.65, col());
      for (let i = 1; i < n - 1; i++) segBox('paintedMetal', node(i, sd, 1), node(i + 1, sd, 1), 0.55, 0.6, col());
      segBox('paintedMetal', node(0, sd, 0), node(1, sd, 1), 0.55, 0.6, col()); segBox('paintedMetal', node(n, sd, 0), node(n - 1, sd, 1), 0.55, 0.6, col());
      for (let i = 1; i < n; i++) segBox('paintedMetal', node(i, sd, 0), node(i, sd, 1), 0.36, 0.36, col());
      for (let i = 1; i < n - 1; i++) { const lft = i < n / 2, a = lft ? node(i, sd, 1) : node(i, sd, 0), b = lft ? node(i + 1, sd, 0) : node(i + 1, sd, 1); segBox('paintedMetal', a, b, 0.3, 0.3, col()); }
    }
    for (let i = 1; i < n; i++) { segBox('paintedMetal', node(i, -1, 1), node(i, 1, 1), 0.3, 0.35, green); if (i < n - 1) { segBox('paintedMetal', node(i, -1, 1), node(i + 1, 1, 1), 0.14, 0.14, green); segBox('paintedMetal', node(i, 1, 1), node(i + 1, -1, 1), 0.14, 0.14, green); } }
    for (let i = 0; i <= n; i++) segBox('paintedMetal', node(i, -1, 0).add(new THREE.Vector3(0, -0.95, 0)), node(i, 1, 0).add(new THREE.Vector3(0, -0.95, 0)), 0.4, 0.9, green);
    for (const i of [1, n - 1]) { const a = node(i, -1, 1), b = node(i, 1, 1); segBox('paintedMetal', a.clone().add(new THREE.Vector3(0, -0.95, 0)), b.clone().add(new THREE.Vector3(0, -0.95, 0)), 0.3, 1.5, green);
      for (const sd of [-1, 1]) segBox('paintedMetal', node(i, sd, 1).add(new THREE.Vector3(0, -2.7, 0)), new THREE.Vector3(a.x, a.y - 0.95, zAt(a.x) + sd * (W - 1.9)), 0.24, 0.24, green); }
    // lamps on the verticals, alternating sides, hanging out over the lanes
    for (const i of [2, 5, 8]) { const sd = (i === 5) ? 1 : -1, p = node(i, sd, 0), y = p.y + 7.2;
      segBox('metal', new THREE.Vector3(p.x, y, p.z - sd * 0.2), new THREE.Vector3(p.x, y + 0.25, p.z - sd * 2.0), 0.08, 0.08, C(0x5a5e5a));
      B.metal.add(boxGeo(0.34, 0.18, 0.6), p.x, y + 0.2, p.z - sd * 2.15, 0, C(0x8d9094)); B.emissive.add(boxGeo(0.26, 0.05, 0.46), p.x, y + 0.1, p.z - sd * 2.15, 0, C(0xffffff));
      BRIDGE.lamps.push(addAnchor({ pos: new THREE.Vector3(p.x, y + 0.02, p.z - sd * 2.15), dir: new THREE.Vector3(0, -1, sd * 0.25).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 340, angle: 1.0, penumbra: 0.6, distance: 30, glow: 0.42, kind: 'sodium', group: 'street' })); }
    // piers between spans: twin columns on a footing with cutwaters both sides, and a cap
    if (si < 2) { const px = sb, ty = yAt(px) - 1.05;
      for (const sd of [-1, 1]) B.concreteV.add(cylGeo(1.15, 1.3, ty + 14, 16, 2), px, (ty - 14) / 2, zAt(px) + sd * 4.3, 0, conc);
      B.concreteV.add(boxGeo(2.6, 1.6, 13.6, 2), px, ty - 0.25, zAt(px), 0, conc); B.concreteV.add(boxGeo(4.6, 3.0, 11.4, 2), px, WORLD.waterLevel - 0.6, zAt(px), 0, C(0x7e7a72));
      for (const sd of [-1, 1]) { const cw = cylGeo(2.3, 2.3, 3.0, 4, 1); cw.scale(1, 1, 1.4); cw.rotateY(Math.PI / 4); B.concreteV.add(cw, px, WORLD.waterLevel - 0.6, zAt(px) + sd * 5.7, 0, C(0x7e7a72)); }
      B.concreteV.add(boxGeo(4.7, 0.25, 11.5, 2), px, WORLD.waterLevel + 0.15, zAt(px), 0, C(0x4a5a46)); }
  });
  // abutments
  for (const px of [x0 + 6, x1 - 4]) { const y = yAt(px); B.concreteV.add(boxGeo(4.4, y + 16, 14, 2), px, (y - 16) / 2 - 0.55, zAt(px), 0, conc); for (const sd of [-1, 1]) B.concreteV.add(boxGeo(10, y + 15, 0.8, 2), px + (px < 400 ? -3 : 3), (y - 15) / 2 - 0.6, zAt(px) + sd * 7.4, 0, conc); }
  // name plates over the portals facing each approach
  for (const [si, face] of [[0, -1], [2, 1]]) { const [sa, sb] = spans[si], dx = (sb - sa) / 10, px = face < 0 ? sa + dx : sb - dx, y = yAt(px) - 0.15 + Ht - 1.1;
    const PF = new Frame(px + face * 0.17, y, zAt(px), face < 0 ? -Math.PI / 2 : Math.PI / 2); PF.sign(0, 0, 0, 7.6, 1.5, signUV("WIDOW'S SPAN", 'serif', 7.6 / 1.5, '#1c2a24', '#f4eed4', 'HOLLOW SOUND  ·  1931'));
    PF.box('metal', 0, 0.86, 0.12, 7.9, 0.08, 0.1, C(0x2a2e2c), 1); for (const lx of [-2.6, 2.6]) { PF.box('metal', lx, 0.84, 0.28, 0.06, 0.06, 0.3, C(0x2a2e2c), 1); PF.box('bulb', lx, 0.76, 0.44, 0.22, 0.1, 0.22, C(0xffffff), 1); } }
  occRect((x0 + x1) / 2, zc, len + 10, 16, 0, 1);
}
// ---------------------------------------------------------------- the storm checkpoint on the mainland end
function blinkMesh(geo, color, m4) { const mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 0 }); const m = new THREE.Mesh(geo, mat); m.applyMatrix4(m4); scene.add(m); return m; }
function barricade(x, z, ang, w = 2.6, lamp = true) {
  const y = groundHeight(x, z), F = new Frame(x, y, z, ang);
  for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) for (const sz of [-1, 1]) F.box('wood', sx, 0.52, sz * 0.22, 0.07, 1.1, 0.07, C(0xe8e4da), 1, 0, sz * 0.38, 0);
  for (const hy of [0.62, 0.98]) { const n = 8; for (let k = 0; k < n; k++) F.box('paintedMetal', -w / 2 + (k + 0.5) * w / n, hy, 0, w / n, 0.22, 0.05, C(k % 2 ? 0xf0f0ea : 0xe0601a), 1); }
  if (lamp) { const lm = blinkMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12).rotateX(Math.PI / 2), 0xffb030, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(w / 2 - 0.25, 1.24, 0)));
    const a = addAnchor({ pos: F.P(w / 2 - 0.25, 1.3, 0.35), color: new THREE.Color(1.0, 0.68, 0.18), power: 4, distance: 6, glow: 0.05, kind: 'flash', group: 'blink' });
    CHECK.amber.push({ mat: lm.material, a, ph: CHECK.amber.length * 0.37 }); }
  const ex = Math.abs(Math.cos(ang)) * w / 2 + 0.25, ez = Math.abs(Math.sin(ang)) * w / 2 + 0.25;
  COLLIDERS.push({ x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez });
  return F;
}
function buildCheckpoint() {
  const M = northRoad('hwyMain'), q = M.S[Math.min(9, M.S.length - 1)], ang = Math.atan2(q.tx, q.tz), r = mulberry32(512);
  // sawhorses across both lanes, flares down the centre line toward the bridge, the cruiser angled across the eastbound lane
  for (const off of [-2.5, 0.25, 3.0]) barricade(q.x - q.tz * off, q.z + q.tx * off, ang + (r() - 0.5) * 0.12);
  { const F = barricade(q.x - q.tz * 5.6 + q.tx * 1.2, q.z + q.tx * 5.6 + q.tz * 1.2, ang - 0.15, 2.2, false); F.sign(0, 1.58, 0.04, 2.1, 0.55, signUV('ROAD CLOSED', 'block', 3.8, '#f4f2ec', '#1a1a1a', 'BY ORDER OF THE SHERIFF')); for (const sx of [-0.8, 0.8]) F.box('wood', sx, 1.45, -0.02, 0.06, 0.6, 0.05, C(0xe8e4da), 1); }
  { const F = barricade(q.x + q.tz * 5.4 + q.tx * 1.5, q.z - q.tx * 5.4 + q.tz * 1.5, ang + 0.12, 2.2, false); F.sign(0, 1.58, 0.04, 2.1, 0.55, signUV('BRIDGE CLOSED', 'block', 3.8, '#e07a20', '#1a1a1a', 'STORM · NO CROSSING')); for (const sx of [-0.8, 0.8]) F.box('wood', sx, 1.45, -0.02, 0.06, 0.6, 0.05, C(0xe8e4da), 1); }
  const fg = []; for (let k = 0; k < 5; k++) { const d = -4 - k * 4.4, x = q.x + q.tx * d + q.tz * (k % 2 ? 0.35 : -0.35), z = q.z + q.tz * d - q.tx * (k % 2 ? 0.35 : -0.35), y = groundHeight(x, z);
    const g = new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6); g.rotateZ(Math.PI / 2); g.rotateY(r() * 3); g.translate(x, y + 0.03, z); fg.push(g);
    if (k % 2 === 0) addAnchor({ pos: new THREE.Vector3(x, y + 0.3, z), color: new THREE.Color(1.0, 0.16, 0.05), power: 7, distance: 9, glow: 0.07, kind: 'flare', group: 'always', flicker: 0.55 }); }
  { const m = new THREE.Mesh(BGU.mergeGeometries(fg, false), new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff3010, emissiveIntensity: 6 })); scene.add(m); }
  const cp = new THREE.Vector3(q.x + q.tx * 7.5 + q.tz * 1.9, 0, q.z + q.tz * 7.5 - q.tx * 1.9), cry = ang + Math.PI + 0.55; placeCar('sedan', cp.x, cp.z, cry, 0xd8d8d2, { slope: true, kind: 'cruiser' }); COLLIDERS[COLLIDERS.length - 1].onRoad = true; // parked across the lane on purpose
  { const y = groundHeight(cp.x, cp.z), F = new Frame(cp.x, y, cp.z, cry); F.box('metal', 0, 1.42, -0.2, 1.35, 0.06, 0.24, C(0x2a2a2a), 1);
    CHECK.red = blinkMesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), 0xff2010, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.32, 1.52, -0.2))); CHECK.blue = blinkMesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), 0x1040ff, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0.32, 1.52, -0.2)));
    CHECK.redA = addAnchor({ pos: F.P(-0.35, 1.8, -0.2), color: new THREE.Color(1, 0.08, 0.05), power: 24, distance: 18, glow: 0.09, kind: 'siren', group: 'blink' });
    CHECK.blueA = addAnchor({ pos: F.P(0.35, 1.8, -0.2), color: new THREE.Color(0.1, 0.25, 1), power: 26, distance: 18, glow: 0.09, kind: 'siren', group: 'blink' });
 }
  CHECK.pos.set(q.x, q.y, q.z);
  CHECK.eli.set(q.x - q.tx * 3.2 - q.tz * 1.6, 0, q.z - q.tz * 3.2 + q.tx * 1.6); CHECK.eli.y = groundHeight(CHECK.eli.x, CHECK.eli.z); CHECK.eliYaw = Math.atan2(-q.tx, -q.tz) + 0.25;
  edgeBlock(M, M.S.length - 7, 1);
}
function fallenTree(x, z, ang, len = 24) { // a fir across the road, roots torn up on one side
  const B = TOWN.b, dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
  const a = new THREE.Vector3(x, 0, z).addScaledVector(dir, -len / 2), b = new THREE.Vector3(x, 0, z).addScaledVector(dir, len / 2);
  a.y = groundHeight(a.x, a.z) + 0.75; b.y = groundHeight(b.x, b.z) + 0.3;
  const g = cylGeo(0.62, 0.26, len, 10, 1.5); g.rotateX(Math.PI / 2); const m = new THREE.Matrix4().lookAt(b, a, UP); m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); B.wood.addMatrix(g, m, C(0x5a4636));
  const root = cylGeo(1.7, 1.5, 0.6, 12, 1); root.rotateX(Math.PI / 2); const rm = new THREE.Matrix4().lookAt(b, a, UP); rm.setPosition(a.x, a.y + 0.3, a.z); B.dark.addMatrix(root, rm, C(0x3a2e24));
  for (let k = 0; k < 11; k++) { const t = 0.25 + k * 0.065, p = new THREE.Vector3().lerpVectors(a, b, t), side = (k % 2 ? 1 : -1), up = 0.6 + (k % 3) * 0.35; segBox('wood', p, p.clone().add(new THREE.Vector3(-dir.z * side * (2.2 - t), up, dir.x * side * (2.2 - t))), 0.08, 0.08, C(0x4a3a2a)); }
  const n = Math.ceil(len / 1.5); for (let k = 0; k <= n; k++) { const p = new THREE.Vector3().lerpVectors(a, b, k / n); COLLIDERS.push({ x0: p.x - 0.7, x1: p.x + 0.7, z0: p.z - 0.7, z1: p.z + 0.7 }); }
}
function edgeBlock(road, i, dirSign) { // where the slice ends: a fallen fir and a barricade, the road closed past it
  const q = road.S[clamp(i, 0, road.S.length - 1)], ang = Math.atan2(q.tx, q.tz);
  fallenTree(q.x + q.tx * 6 * dirSign, q.z + q.tz * 6 * dirSign, ang + Math.PI / 2 + 0.28, 26);
  const F = barricade(q.x - q.tx * 3 * dirSign, q.z - q.tz * 3 * dirSign, dirSign > 0 ? ang + Math.PI : ang, 3.2); F.sign(0, 1.58, 0.04, 2.6, 0.55, signUV('ROAD CLOSED', 'block', 4.6, '#f4f2ec', '#1a1a1a', 'SLIDE AHEAD · NO ACCESS')); for (const sx of [-1.0, 1.0]) F.box('wood', sx, 1.45, -0.02, 0.06, 0.6, 0.05, C(0xe8e4da), 1);
}
// ---------------------------------------------------------------- the Old Ferry Dock, north of the bridge
function buildFerryDock() {
  const B = TOWN.b, zc = -534, sx = shoreX(zc), r = mulberry32(1959);
  const ax = sx - 1.0, ay = Math.max(terrainHeight(ax, zc), -2.6) + 0.35, ex = sx + 20, ey = WORLD.waterLevel + 0.55;
  // concrete abutment and the steel transfer span sloping down to where the ferry's bow used to meet it
  B.concreteV.add(boxGeo(5, 3.2, 11, 2), ax - 2.5, ay - 1.55, zc, 0, C(0x8e8a82));
  segBox('paintedMetal', new THREE.Vector3(ax, ay - 0.2, zc), new THREE.Vector3(ex, ey - 0.2, zc), 9, 0.4, C(0x4a5450));
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9; segBox('paintedMetal', new THREE.Vector3(lerp(ax, ex, t), lerp(ay, ey, t) - 0.05, zc - 4.3), new THREE.Vector3(lerp(ax, ex, t), lerp(ay, ey, t) - 0.05, zc + 4.3), 0.12, 0.08, C(0x6a7470)); }
  for (const sd of [-1, 1]) segBox('paintedMetal', new THREE.Vector3(ax, ay + 0.5, zc + sd * 4.6), new THREE.Vector3(ex, ey + 0.5, zc + sd * 4.6), 0.3, 1.0, C(0x3e4844));
  RAMPS.push({ x0: ax - 5, x1: ex, z0: zc - 4.4, z1: zc + 4.4, f: (x) => (x < ax ? ay + 0.05 : lerp(ay, ey, (x - ax) / (ex - ax)) + 0.05) });
  for (const sd of [-1, 1]) COLLIDERS.push({ x0: ax, x1: ex, z0: zc + sd * 4.6 - 0.15, z1: zc + sd * 4.6 + 0.15 }); COLLIDERS.push({ x0: ex - 0.3, x1: ex + 0.3, z0: zc - 4.6, z1: zc + 4.6 });
  // the lifting gantry over the outer end: two four-legged lattice towers braced on every face, rusting, with counterweights, cables and a caged work lamp
  for (const sd of [-1, 1]) { const tx = ex + 0.5, tz = zc + sd * 5.6, rust = (k) => C(0x5a6660).lerp(C(0x7a4a34), (r() * 0.5 + (k % 2) * 0.12));
    for (const ox of [-0.7, 0.7]) for (const oz of [-0.55, 0.55]) B.paintedMetal.add(boxGeo(0.3, 13, 0.3), tx + ox, ey + 3.5, tz + oz, 0, rust(Math.abs(ox) > 0 ? 1 : 0));
    for (let hh = 0; hh < 5; hh++) { const y0 = ey - 1 + hh * 2.6, y1 = y0 + 2.6, flip = (hh + (sd > 0 ? 1 : 0)) % 2 ? 1 : -1;
      for (const oz of [-0.55, 0.55]) { segBox('paintedMetal', new THREE.Vector3(tx - 0.7 * flip, y0, tz + oz), new THREE.Vector3(tx + 0.7 * flip, y1, tz + oz), 0.1, 0.1, rust(hh)); segBox('paintedMetal', new THREE.Vector3(tx + 0.7 * flip, y0, tz + oz), new THREE.Vector3(tx - 0.7 * flip, y1, tz + oz), 0.08, 0.08, rust(hh + 1)); }
      for (const ox of [-0.7, 0.7]) segBox('paintedMetal', new THREE.Vector3(tx + ox, y0, tz - 0.55 * flip), new THREE.Vector3(tx + ox, y1, tz + 0.55 * flip), 0.1, 0.1, rust(hh + 2));
      B.paintedMetal.add(boxGeo(1.5, 0.1, 1.2), tx, y1, tz, 0, rust(hh)); }
    B.paintedMetal.add(boxGeo(1.3, 2.0, 1.0), tx, ey + 6.5, tz + sd * 0.9, 0, C(0x3a3e3c)); addWire(new THREE.Vector3(tx, ey + 9.7, tz), new THREE.Vector3(ex - 0.3, ey + 0.8, zc + sd * 4.4), 0.05, 0.025);
    B.metal.add(boxGeo(0.08, 0.08, 0.5), tx, ey + 10.3, tz + sd * 0.8, 0, C(0x2a2e2c)); B.bulb.add(boxGeo(0.16, 0.2, 0.16), tx, ey + 10.1, tz + sd * 1.05, 0, C(0xffffff)); B.metal.add(boxGeo(0.28, 0.06, 0.28), tx, ey + 10.3, tz + sd * 1.05, 0, C(0x2a2e2c));
    addAnchor({ pos: new THREE.Vector3(tx, ey + 9.8, tz + sd * 1.3), dir: new THREE.Vector3(-0.3, -1, 0).normalize(), color: new THREE.Color(1.0, 0.78, 0.5), power: 110, angle: 1.0, penumbra: 0.8, distance: 22, glow: 0.05, kind: 'sodium', group: 'street', flicker: 0.15 });
    for (let k = 0; k < 5; k++) B.dark.add(boxGeo(0.05, 1.2 + r() * 2.4, 0.01), tx + (r() - 0.5) * 1.3, ey + 1.8 + r() * 6, tz - 0.58 * (k % 2 ? 1 : -1), 0, C(0x3a2218)); }                         // rust streaks
  segBox('paintedMetal', new THREE.Vector3(ex + 0.5, ey + 10, zc - 5.8), new THREE.Vector3(ex + 0.5, ey + 10, zc + 5.8), 0.6, 0.8, C(0x5a6660));
  // rotting timber wing walls flaring out to the slip mouth, and the dolphins
  for (const sd of [-1, 1]) { for (let t = 0; t <= 30; t += 1.3) { if (r() < 0.12) continue; const x = ex + 1 + t, z = zc + sd * (6.2 + t * 0.22); pilings(B, x, z, ey + 1.5 + (r() - 0.5) * 0.6 - (r() < 0.2 ? 1.2 : 0), 0.2); }
    for (const hy of [0.6, 1.4]) segBox('wood', new THREE.Vector3(ex + 1, ey + hy, zc + sd * 6.0), new THREE.Vector3(ex + 31, ey + hy - (hy > 1 ? 0.5 : 0), zc + sd * (6.0 + 30 * 0.22)), 0.25, 0.3, C(0x4a3e32));
    for (let k = 0; k < 7; k++) { const a = k / 6 * 6.28, rad = k ? 0.55 : 0, x = ex + 36 + Math.cos(a) * rad, z = zc + sd * 14.5 + Math.sin(a) * rad; pilings(B, x, z, ey + (k ? 1.6 : 2.4), 0.22); } }
  // the ticket shed above the beach, its sad schedule, and the plaque for the Constance
  const shx = sx - 4.5, shz = zc - 10, sy = drawnHeight(shx, shz), F = new Frame(shx, sy + 0.35, shz, -Math.PI / 2);
  F.box('wood', 0, -0.12, -1.5, 4.2, 0.2, 3.6, C(0x6a5a48), 1); for (const [px, pz] of [[-1.9, 0.1], [1.9, 0.1], [-1.9, -3.1], [1.9, -3.1], [0, 0.1], [0, -3.1]]) { const w = F.P(px, 0, pz), gy = terrainHeight(w.x, w.z), h = Math.max(0.9, sy + 0.35 - 0.22 - gy + 0.4);
    F.box('wood', px, -0.22 - h / 2 + 0.0, pz, 0.2, h, 0.2, C(0x4a3e32), 1); F.box('concreteV', px, -0.22 - h + 0.42, pz, 0.46, 0.24, 0.46, C(0x7a766e), 1); }
  F.box('siding', 0, 1.4, -1.5, 3.6, 2.8, 3.0, C(0x6a8a8a), 2.4); F.box('roof', 0, 2.98, -1.5, 4.3, 0.12, 3.7, C(0x3a3c3e), 3, 0, 0.12);
  F.win(-0.7, 1.6, 0.012, 1.2, 0.9, 1.5, 5, 0); frameWin(F, -0.7, 1.6, 0.0, 1.2, 0.9, C(0xd8d4c8)); F.box('dark', 1.0, 1.05, 0.03, 0.8, 2.0, 0.05, C(0x2a3a3a), 1);
  F.sign(0, 2.58, 0.05, 3.2, 0.36, signUV('HOLLOW SOUND FERRY', 'block', 8.6, '#e8e2cc', '#2e3e36'));
  F.sign(-0.7, 1.6, 0.03, 0.82, 0.52, signUV('NO SAILINGS', 'block', 1.6, '#f0ece0', '#8a1a14', 'OCT 1 – APR 30'));
  F.box('bulb', 0.4, 2.32, 0.12, 0.12, 0.16, 0.12, C(0xffffff), 1); addAnchor({ pos: F.P(0.4, 2.2, 0.5), color: new THREE.Color(1.0, 0.72, 0.42), power: 12, distance: 9, glow: 0.03, kind: 'porch', group: 'street', flicker: 0.4 });
  { const p = F.P(-2.6, 0, 1.2), y = drawnHeight(p.x, p.z), PF = new Frame(p.x, y, p.z, -Math.PI / 2); PF.box('concreteV', 0, 0.55, 0, 0.7, 1.1, 0.25, C(0x8a8680), 1); PF.sign(0, 0.82, 0.13, 0.56, 0.44, signUV('THE CONSTANCE', 'serif', 1.27, '#5a4a2a', '#e0c88a', 'OCT 31 1959 · 31 SOULS')); COLLIDERS.push({ x0: p.x - 0.4, x1: p.x + 0.4, z0: p.z - 0.4, z1: p.z + 0.4 }); }
  colL(F, -2.1, 2.1, -3.3, 0.2);
  // chain across the top of the ramp
  for (const sd of [-1, 1]) B.paintedMetal.add(cylGeo(0.07, 0.07, 1.0, 8), ax - 0.3, ay + 0.5, zc + sd * 4.4, 0, C(0xd8c020));
  addWire(new THREE.Vector3(ax - 0.3, ay + 0.92, zc - 4.4), new THREE.Vector3(ax - 0.3, ay + 0.92, zc + 4.4), 0.35, 0.02);
  // the muddy path: off the highway shoulder, down the bluff, along the beach, under the first span, out to the dock
  const H = northRoad('hwyN'), hq = H.S[Math.max(0, H.S.length - 24)], ux = BRIDGE.a.x + 16;
  const pts = [[hq.x - hq.tz * -4.6, hq.z + hq.tx * -4.6], [hq.x + 6, hq.z + 8.5], [hq.x + 20, hq.z + 12.5], [sx - 8, -489], [sx + 2, -492], [ux, -499], [ux + 1, -508], [ux - 1, -518], [ax - 4.5, zc + 6]];
  const P = []; for (let i = 0; i < pts.length - 1; i++) { const n = Math.max(2, Math.ceil(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / 1.5)); for (let k = 0; k < n; k++) { const t = k / n; P.push({ x: lerp(pts[i][0], pts[i + 1][0], t) + Math.sin((i * 7 + k) * 0.9) * 0.25, z: lerp(pts[i][1], pts[i + 1][1], t) }); } }
  P.push({ x: pts[pts.length - 1][0], z: pts[pts.length - 1][1] });
  let s = 0; P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); p.s = s; p.y = drawnHeight(p.x, p.z) + 0.04; const b = P[Math.min(P.length - 1, i + 1)], a = P[Math.max(0, i - 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
  addStatic(ribbonGeo(P, 1.05, 0.05, 2.5, 0, 0, 0.4), wetMat({ tex: SCAN.duff || TEX.ground, color: 0xcfc4b4, fray: 0.4, puddles: 1.0, wetDark: 0.55, wetRough: 0.3, wetReflect: 0.18, polygonOffset: true }));
  P.forEach((p, i) => occDisk(p.x, p.z, i < 8 ? 2.4 : 1.6, 4));
  occRect(sx + 6, zc, 46, 34, 0, 3); FERRY.pos.set(ax, ay, zc);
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
function doorBell(vol, pos = DINER.doorPos) { const ctx = AUDIO.ctx; if (!ctx || ctx.state !== 'running') return; const out = tsOut(vol, tsPan(pos)), t0 = ctx.currentTime;
  for (const [dt, a] of [[0, 1], [0.11, 0.7], [0.26, 0.45], [0.4, 0.25]]) for (const f of [2093, 3136, 4186, 5274]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
    g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(a * 0.25 / (f / 2093), t0 + dt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.9); o.connect(g); g.connect(out); o.start(t0 + dt); o.stop(t0 + dt + 1); } }
function updateNorth(dt) {
  const h = STATE.hour, t = U.time.value, cam = camera.position;
  DINER.open = isOnHours(h, [6, 22]); DINER.cars = isOnHours(h, [6.5, 21.6]);
  if (DINER.lightMat) DINER.lightMat.emissiveIntensity = DINER.open ? 2.4 : 0.25;
  if (DINER.ceilMat) DINER.ceilMat.emissiveIntensity = DINER.open ? 0.6 : 0.04;
  if (DINER.wallMat) DINER.wallMat.emissiveIntensity = DINER.open ? 0.32 : 0.02;
  if (DINER.glassMat) DINER.glassMat.emissiveIntensity = DINER.open && !STATE.indoor ? 0.32 * (LOOK.night ?? 0) : 0; // the windows read warm from the lot after dark
  if (DINER.mercMat) DINER.mercMat.emissiveIntensity = (LOOK.lamps ?? 0) * 9;
  if (DINER.phoneMat) DINER.phoneMat.emissiveIntensity = (LOOK.lamps ?? 0) * 2.2;
  if (DINER.welcomeMat) DINER.welcomeMat.emissiveIntensity = (LOOK.lamps ?? 0) * 0.32;
  if (DINER.door) { const d = cam.distanceTo(DINER.doorPos), want = DINER.open && d < 2.7 ? -1.35 : 0;
    if (want < 0 && DINER.doorAng > -0.05 && DINER.bell <= 0) { doorBell(0.5); DINER.bell = 1.5; } DINER.bell -= dt;
    DINER.doorAng = lerp(DINER.doorAng, want, 1 - Math.exp(-dt * (want < 0 ? 5 : 2.5))); DINER.door.rotation.y = DINER.F.ry + DINER.doorAng; }
  const I = DINER.inside; STATE.indoor = !!I && cam.x > I.x0 && cam.x < I.x1 && cam.z > I.z0 && cam.z < I.z1 && cam.y < DINER.floorY + 3.8;
  // the checkpoint: amber lamps blinking out of step, the cruiser's bar alternating red and blue
  for (const b of CHECK.amber) { const on = ((t * 1.15 + b.ph) % 1) < 0.42; b.mat.emissiveIntensity = on ? 7 : 0.25; b.a.level = on ? 1 : 0; }
  if (CHECK.red) { const ph = Math.floor(t * 2.7) % 2 === 0, s = Math.sin(t * 23) > -0.3; CHECK.red.material.emissiveIntensity = ph && s ? 10 : 0.3; CHECK.blue.material.emissiveIntensity = !ph && s ? 10 : 0.3; CHECK.redA.level = ph && s ? 1 : 0; CHECK.blueA.level = !ph && s ? 1 : 0; }
  // a faint neon buzz near the sign at night
  if (AUDIO.ctx && AUDIO.ctx.state === 'running' && DINER.F) {
    if (!DINER.buzz) { const ctx = AUDIO.ctx, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 120; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 4; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(AUDIO.master); o.start(); DINER.buzz = g; }
    const sign = DINER.F.P(-4, 5, 0.5), d = cam.distanceTo(sign), on = isOnHours(h, [16.4, 31.2]) ? 1 : 0; DINER.buzz.gain.setTargetAtTime(on * 0.035 * clamp(1 - d / 26, 0, 1) * (STATE.indoor ? 0.3 : 1), AUDIO.ctx.currentTime, 0.3); }
}

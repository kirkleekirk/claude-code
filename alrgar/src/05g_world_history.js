
// =====================================================================================
// WORLD — history: ghost signs, cornerstones, the historical marker, the Loggers' Memorial,
// the bandstand, the dead Ashgrove mill and its wigwam burner, rusting cars, abandoned houses
// Tithe years: 1885 founding, 1922 mill fire, 1959 the ferry Constance, 1996 now.
// =====================================================================================
const GHOSTA = { c: null, g: null, n: 0, W: 2048, H: 1024, cw: 512, ch: 256, quads: [] };
function ghostUV(lines, color = 'rgba(236,228,206,1)', accent = 'rgba(170,52,38,1)') {
  if (!GHOSTA.c) { GHOSTA.c = mkCanvas(GHOSTA.W, GHOSTA.H); GHOSTA.g = GHOSTA.c.getContext('2d'); }
  const i = GHOSTA.n++, cols = GHOSTA.W / GHOSTA.cw, x0 = (i % cols) * GHOSTA.cw, y0 = Math.floor(i / cols) * GHOSTA.ch, g = GHOSTA.g, cw = GHOSTA.cw, ch = GHOSTA.ch;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.clearRect(0, 0, cw, ch);
  // painted panel, then the lettering, then a century of weather taking it back
  g.fillStyle = 'rgba(40,38,34,0.55)'; g.fillRect(8, 8, cw - 16, ch - 16);
  const n = lines.length; let y = 18;
  lines.forEach((ln, k) => { const big = k === 0, hh = big ? (ch - 36) * (n > 2 ? 0.42 : 0.55) : (ch - 36) * (n > 2 ? 0.26 : 0.32);
    const fam = big ? FONT_WEST : FONT_BLOCK, size = fitFont(g, ln, fam, 400, cw - 40, hh); g.font = `400 ${size}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillStyle = big ? color : (k % 2 ? accent : color); g.fillText(ln, cw / 2, y); y += size * 1.05; });
  g.globalCompositeOperation = 'destination-out';
  const r = mulberry32(900 + i * 31);
  for (let k = 0; k < 1600; k++) { g.globalAlpha = 0.2 + r() * 0.6; g.fillRect(r() * cw, r() * ch, 2 + r() * 16, 1 + r() * 5); }
  for (let k = 0; k < 40; k++) { g.globalAlpha = 0.25; g.fillRect(0, r() * ch, cw, 1 + r() * 3); }
  for (let k = 0; k < 7; k++) { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * cw, r() * ch, 20 + r() * 60, 8 + r() * 24, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 0.35; g.drawImage(NZ.fine, 0, 0, cw, ch);
  g.restore();
  return [x0 / GHOSTA.W, 1 - (y0 + ch) / GHOSTA.H, (x0 + cw) / GHOSTA.W, 1 - y0 / GHOSTA.H];
}
function addGhost(pos, normal, w, h, uv) { // a quad laid flat on a wall
  const g = quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  g.applyMatrix4(new THREE.Matrix4().compose(pos, q, ONE)); GHOSTA.quads.push(g);
}
const GHOST_TEXTS = [
  ['Ashgrove Timber Co.', 'LUMBER · SHINGLES · LATH', 'EST. 1885'],
  ['Hotel Alrgar', 'ROOMS 75¢ · HOT BATHS'],
  ['Pelletier Bros.', 'FEED · SEED · HARDWARE'],
  ['Hollow Sound Creamery', 'ICE CREAM 5¢'],
  ['Buy War Bonds', 'KEEP EM SAILING'],
  ['Fresh Salmon', 'OYSTERS · CRAB · CLAMS'],
  ['Rebuilt 1923', 'ALRGAR WILL NOT BURN TWICE'],
  ['Ferry to Mainland', 'THE CONSTANCE · DAILY 7 AM'],
];
function buildGhostSigns() {
  const bySide = { E: [], W: [] }; for (const sh of SHOPS) bySide[sh.side].push(sh);
  let gi = 0; const r = mulberry32(1922);
  for (const side of ['E', 'W']) {
    const L = bySide[side].sort((a, b) => a.z0 - b.z0);
    L.forEach((sh, i) => {
      // north wall: local +x; south wall: local -x. Exposed when the neighbour is lower or missing.
      for (const [lx, nb] of [[1, L[i - 1]], [-1, L[i + 1]]]) {
        const touching = nb && (lx > 0 ? Math.abs(nb.z0 + nb.s.w - sh.z0) < 0.6 : Math.abs(sh.z0 + sh.s.w - nb.z0) < 0.6);
        const low = touching ? nb.H : 0, exposed = sh.H - low;
        // corner buildings at the cross streets get a cornerstone
        if (!touching && sh.brick) { const yrs = ['1889', '1904', '1911', '1923', '1923', '1926', '1931']; const yr = yrs[Math.floor(r() * yrs.length)];
          sh.F.box('concreteV', lx * (sh.s.w / 2 - 0.35), 0.45, 0.03, 0.62, 0.5, 0.08, C(0xb0a898), 1);
          sh.F.sign(lx * (sh.s.w / 2 - 0.35), 0.45, 0.08, 0.56, 0.42, signUV(yr, 'serif', 1.33, '#b0a898', '#4a463e')); }
        if (!touching) { const F = sh.F, X = lx * (sh.s.w / 2), n = F.D(lx, 0, 0), wy = sh.H > 6 ? (sh.H - 4.3) / 2 + 4.3 : 0;
          if (wy) for (let z = -2.4; z > -sh.d + 1.8; z -= 3.3) TOWN.glass.add(F.P(X + lx * 0.012, wy, z), n, 1.05, 1.5, 3, r() < 0.5 ? 5 : 3, r() < 0.6 ? 5 : 2);
          F.box('dark', X + lx * 0.03, 1.05, -sh.d + 2.6, 0.06, 2.1, 1.0, C(pick([0x3a2a1e, 0x2a3a2a, 0x5a2a22])), 1); F.box('trim', X + lx * 0.05, 2.2, -sh.d + 2.6, 0.08, 0.12, 1.2, C(0xd8d2c4), 1);
          F.box('bulb', X + lx * 0.12, 2.45, -sh.d + 2.6, 0.14, 0.18, 0.14, C(0xffffff), 1); addAnchor({ pos: F.P(X + lx * 0.4, 2.35, -sh.d + 2.6), color: new THREE.Color(1.0, 0.72, 0.42), power: 10, distance: 8, glow: 0.02, kind: 'porch', group: 'street' });
          F.add('metal', cylGeo(0.05, 0.05, sh.H, 6), X + lx * 0.07, sh.H / 2, -0.7, C(0x7a7c7a)); F.box('paintedMetal', X + lx * 0.09, 1.5, -sh.d + 4.4, 0.12, 0.4, 0.3, C(0x8a8c88), 1);
          if (sh.H > 6 && r() < 0.5) { for (let k = 0; k < 2; k++) F.box('metal', X + lx * 0.6, 4.6 + k * 0.02, -3.0 - k * 0.0, 1.1, 0.05, 2.6, C(0x2a2a28), 1); F.box('metal', X + lx * 1.12, 5.1, -3.0, 0.04, 1.0, 2.6, C(0x2a2a28), 1); segBox('metal', F.P(X + lx * 0.6, 4.6, -4.2), F.P(X + lx * 0.6, 0.6, -6.2), 0.6, 0.04, C(0x2a2a28)); } }
        if (exposed < 3.2 || (!sh.brick && r() < 0.6) || gi >= GHOST_TEXTS.length * 2) continue;
        if (r() < 0.35) continue;
        const w = Math.min(sh.d - 2.4, 13), h = Math.min(exposed - 1.2, 5.5); if (w < 5 || h < 2.2) continue;
        const uv = ghostUV(GHOST_TEXTS[gi % GHOST_TEXTS.length]); gi++;
        const y = low + 0.5 + (exposed - 0.9) / 2;
        addGhost(sh.F.P(lx * (sh.s.w / 2 + 0.015), y, -sh.d / 2), sh.F.D(lx, 0, 0), w, h, uv);
      }
    });
  }
}
function finishGhosts() {
  if (CHAIN.length) { const m = new THREE.Mesh(BGU.mergeGeometries(CHAIN, false), alphaMipFix(new THREE.MeshStandardMaterial({ map: chainTex(), alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5 }), 2.0)); scene.add(m); }
  if (!GHOSTA.quads.length) return;
  const tex = toTex(GHOSTA.c, { srgb: true, repeat: false });
  const m = new THREE.Mesh(BGU.mergeGeometries(GHOSTA.quads, false), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.58 }));
  m.renderOrder = 2; m.receiveShadow = true; scene.add(m);
}
// ---------- the historical marker at the north edge of downtown ----------
function markerTex() {
  const c = mkCanvas(1024, 640), g = c.getContext('2d');
  g.fillStyle = '#4a2e1a'; g.fillRect(0, 0, 1024, 640);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${30 + Math.random() * 30},${18 + Math.random() * 14},10,0.35)`; g.fillRect(0, Math.random() * 640, 1024, 1 + Math.random() * 3); }
  g.strokeStyle = '#d8b25a'; g.lineWidth = 6; g.strokeRect(18, 18, 988, 604);
  g.fillStyle = '#e2bd62'; g.textAlign = 'center'; g.font = `400 86px ${FONT_WEST}`; g.fillText('ALRGAR', 512, 112);
  g.font = `400 30px ${FONT_BLOCK}`; g.fillText('OREGON HISTORICAL MARKER', 512, 152);
  const body = ['Josiah Ashgrove built his mill on the shore of Hollow Sound in', '1885, and the town that grew around it and the cannery was', 'incorporated as Alrgar in 1889. In 1922 fire took the mill and the', 'waterfront; the town rebuilt within the year. In 1959 the ferry', 'Constance went down within sight of the harbor with thirty-one', 'aboard. Every one of them is remembered on Main Street.', '', '"We do not leave. We are not left."  — town motto'];
  g.font = `400 33px ${FONT_SERIF}`; body.forEach((ln, i) => g.fillText(ln, 512, 214 + i * 46));
  g.font = `400 24px ${FONT_BLOCK}`; g.fillText('ERECTED 1985 · CENTENNIAL COMMITTEE · OREGON TRAVEL INFORMATION COUNCIL', 512, 600);
  return toTex(c, { srgb: true, repeat: false });
}
function buildMarker() {
  const x = 10.6, z = -214, y = drawnHeight(x, z), F = new Frame(x, y, z, -Math.PI / 2 + 0.5);
  for (const sx of [-1.5, 1.5]) F.box('wood', sx, 1.2, 0, 0.18, 2.4, 0.18, C(0x5a3a22), 1);
  F.box('wood', 0, 1.62, -0.06, 3.35, 2.12, 0.12, C(0x4a2e1a), 1);
  F.box('roof', 0, 2.82, -0.05, 3.7, 0.08, 0.7, C(0x3a2a1e), 2, 0, 0.32);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshStandardMaterial({ map: markerTex(), roughness: 0.75 }));
  m.position.copy(F.P(0, 1.62, 0.005)); m.quaternion.setFromAxisAngle(UP, -Math.PI / 2 + 0.5); m.receiveShadow = true; scene.add(m);
  COLLIDERS.push({ x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6 });
}
// ---------- Loggers' Memorial park and the bandstand in the empty lots ----------
const PARK = { lamps: [], benches: [] };
function buildMemorialPark() {
  const lots = LOTS.filter((l) => l.w >= 10).sort((a, b) => b.w - a.w);
  if (!lots.length) return;
  const B = TOWN.b, l = lots[0], sx = Math.sign(l.x), cx = l.x, cz = l.z, ry = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
  const F = new Frame(cx, 0.15, cz, ry); l.used = true;
  lawnPatch(cx, 0.17, cz, l.w - 1.2, 18, Math.PI / 2, 0.35);
  // granite obelisk on a stepped base
  F.box('concreteV', 0, 0.2, -6, 3.2, 0.4, 3.2, C(0x8e8a84), 2); F.box('concreteV', 0, 0.6, -6, 2.2, 0.4, 2.2, C(0x86827c), 2);
  const ob = cylGeo(0.34, 0.62, 6.4, 4, 1.5); ob.rotateY(Math.PI / 4); F.add('concreteV', ob, 0, 4.0, -6, C(0x9a968e));
  const tip = cylGeo(0.0, 0.34, 0.6, 4, 1); tip.rotateY(Math.PI / 4); F.add('concreteV', tip, 0, 7.5, -6, C(0x9a968e));
  F.sign(0, 1.75, -6 + 0.58, 0.95, 1.1, signUV('LOGGERS MEMORIAL', 'serif', 0.86, '#6a5a3a', '#e0c88a', '1885 · 1922 · 1959'));
  F.sign(0, 1.75, -6 - 0.58, 0.95, 1.1, signUV('THE CONSTANCE', 'serif', 0.86, '#6a5a3a', '#e0c88a', '31 SOULS · OCT 31 1959'));
  // brick path, benches, flagpole, two lamps
  F.box('concreteV', 0, 0.18, -1.5, 1.6, 0.06, 8.5, C(0x8a5a48), 2);
  for (const bx of [-3.2, 3.2]) { const BF = (lx, lz) => { for (let k = 0; k < 4; k++) F.box('wood', lx, 0.45, lz - 0.15 + k * 0.1, 1.7, 0.035, 0.085, C(0x6a4a32), 1); for (let k = 0; k < 3; k++) F.box('wood', lx, 0.62 + k * 0.14, lz - 0.24, 1.7, 0.1, 0.035, C(0x6a4a32), 1); for (const s2 of [-0.75, 0.75]) { F.box('metal', lx + s2, 0.23, lz, 0.05, 0.46, 0.46, C(0x1a1c1c), 1); F.box('metal', lx + s2, 0.66, lz - 0.24, 0.05, 0.5, 0.05, C(0x1a1c1c), 1); F.box('metal', lx + s2, 0.68, lz + 0.02, 0.05, 0.04, 0.5, C(0x1a1c1c), 1); } };
    BF(bx, -3.2); PARK.benches.push(F.P(bx, 0.45, -3.2)); }
  { const fp = F.P(4.6, 0, -8.5); B.metal.add(cylGeo(0.06, 0.09, 10, 8), fp.x, 5.15, fp.z, 0, C(0xd8d8d0)); }
  for (const lx of [-2.2, 2.2]) { const lp = F.P(lx, 0, 0.4); B.metal.add(cylGeo(0.06, 0.09, 3.4, 8), lp.x, 1.85, lp.z, 0, C(0x1a1c1c)); B.emissive.add(new THREE.SphereGeometry(0.24, 12, 8), lp.x, 3.7, lp.z, 0, C(0xffe0b0));
    addAnchor({ pos: new THREE.Vector3(lp.x, 3.65, lp.z), color: new THREE.Color(1.0, 0.75, 0.48), power: 55, distance: 14, glow: 0.3, kind: 'globe', group: 'street' }); }
  COLLIDERS.push({ x0: F.P(0, 0, -6).x - 1.2, x1: F.P(0, 0, -6).x + 1.2, z0: F.P(0, 0, -6).z - 1.2, z1: F.P(0, 0, -6).z + 1.2 });
  YARD_TREES.push(...[F.P(-(l.w / 2) + 2.2, 0, -12), F.P(l.w / 2 - 2.2, 0, -11)].map((p) => ({ x: p.x, z: p.z, s: 1.05, kind: 0 })));
  PARK.memorial = F.P(0, 1.5, -6);
  if (lots[1]) buildBandstand(lots[1]);
}
function buildBandstand(l) {
  const B = TOWN.b, cx = l.x, cz = l.z, R = 3.6, H = 2.7, F = new Frame(cx, 0.15, cz, Math.PI / 2); l.used = true;
  lawnPatch(cx, 0.17, cz, l.w - 1.2, 18, Math.PI / 2, 0.35);
  dryBox(F, -R * 0.85, R * 0.85, -R * 0.85, R * 0.85, 0.85 + H);
  const oct = cylGeo(R + 0.3, R + 0.3, 0.8, 8, 2); F.add('concreteV', oct, 0, 0.4, 0, C(0xe8e4da));
  const floor = cylGeo(R + 0.25, R + 0.25, 0.1, 8, 2); F.add('wood', floor, 0, 0.85, 0, C(0x8a7a66));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, px = Math.cos(a) * R, pz = Math.sin(a) * R; F.box('trim', px, 0.85 + H / 2, pz, 0.16, H, 0.16, C(0xf0ece4), 1);
    const a2 = a + Math.PI / 4; if (k !== 2) segBox('trim', F.P(px, 1.65, pz), F.P(Math.cos(a2) * R, 1.65, Math.sin(a2) * R), 0.06, 0.08, C(0xf0ece4)); }
  const roof = cylGeo(0.15, R + 0.75, 1.7, 8, 2); roof.rotateY(Math.PI / 8); F.add('roof', roof, 0, 0.85 + H + 0.85, 0, C(0x3a4a3e));
  F.add('trim', cylGeo(0.05, 0.05, 1.2, 6), 0, 0.85 + H + 2.2, 0, C(0xd8c060));
  // festival string lights from the bandstand peak to the corners of the lot
  for (const [ex, ez] of [[-l.w / 2 + 1, -8], [l.w / 2 - 1, -8], [-l.w / 2 + 1, 8], [l.w / 2 - 1, 8]]) {
    const top = F.P(0, 0.85 + H + 1.6, 0), end = F.P(ex, 3.2, ez); F.add('wood', cylGeo(0.06, 0.08, 3.3, 6), ex, 1.65, ez, C(0x5a4a3a));
    const n = 10; for (let k = 1; k < n; k++) { const t = k / n, p = new THREE.Vector3().lerpVectors(top, end, t); p.y -= Math.sin(t * Math.PI) * 0.45; B.emissive.add(new THREE.SphereGeometry(0.07, 6, 4), p.x, p.y, p.z, 0, C(0xffe8b0)); }
    addWire(top, end, 0.45, 0.008);
  }
  addAnchor({ pos: F.P(0, 3.0, 0), color: new THREE.Color(1.0, 0.78, 0.5), power: 40, distance: 13, glow: 0.25, kind: 'string', group: 'street' });
  COLLIDERS.push({ x0: cx - R, x1: cx + R, z0: cz - R, z1: cz + R }); PLATFORMS.push({ x0: cx - R, x1: cx + R, z0: cz - R, z1: cz + R, y: 0.92 });
  PARK.bandstand = F.P(0, 1.0, 0);
}
// ---------- chain-link (the mill's own story is in 05r_mill.js) ----------
const CHAIN = [];
function addChain(a, b, h) { // a run of chain-link between two ground points, h tall
  const len = Math.hypot(b.x - a.x, b.z - a.z), g = new THREE.BufferGeometry(), u = len / 0.32, v = h / 0.32;
  g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + h, b.z, a.x, a.y + h, a.z], 3));
  const n = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize(); g.setAttribute('normal', new THREE.Float32BufferAttribute([n.x, 0, n.z, n.x, 0, n.z, n.x, 0, n.z, n.x, 0, n.z], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, v], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); CHAIN.push(g.toNonIndexed());
}
function chainTex() {   // galvanised wire, woven: every strand goes over one and under the next. One tile is 0.32 m, five diamonds
  const S = 256, n = 5, c = mkCanvas(S), g = c.getContext('2d'), p = S / n, seg = (x0, y0, x1, y1) => { for (const [w, col, o] of [[4.4, '#4e5250', 0], [3.0, '#878c8a', -0.3], [1.1, '#c2c7c4', -0.8]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.moveTo(x0 + dx + o, y0 + dy + o); g.lineTo(x1 + dx + o, y1 + dy + o); g.stroke(); } } };
  g.clearRect(0, 0, S, S); for (const pass of [0, 1]) for (let i = 0; i < n * 2; i++) for (let j = 0; j < n * 2; j++) { if ((i + j) % 2) continue; const x = i * p / 2, y = j * p / 2, up = (i % 2) ^ pass; if (up) seg(x, y, x + p / 2, y + p / 2); else seg(x + p / 2, y, x, y + p / 2); }
  const t = toTex(c, { srgb: true, repeat: true }); return t;
}
function buildHistory() { buildGhostSigns(); buildMarker(); buildMemorialPark(); buildMill(); }

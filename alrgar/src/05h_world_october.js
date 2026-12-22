
// =====================================================================================
// WORLD — October 1996: pumpkins and jack-o'-lanterns, corn stalks, hay, scarecrows, fallen
// leaves, posters on every pole (MISSING: MOLLY ASHGROVE), the festival banner over Main Street
// =====================================================================================
const OCT = { pumpkins: [], lanterns: [], leaves: [], posters: [], stalks: [], lanternMat: null };
function pumpkinGeo() {
  const g = new THREE.SphereGeometry(0.22, 18, 12), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), k = 1 + 0.07 * Math.cos(a * 8); v.x *= k; v.z *= k; v.y *= 0.78; v.y += 0.17; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const stem = cylGeo(0.022, 0.03, 0.09, 6, 1); stem.translate(0, 0.37, 0);
  setColor(g, C(0xd86a1a)); setColor(stem, C(0x5a4a22));
  const parts = [g, stem].map((q) => { const n = q.index ? q.toNonIndexed() : q; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) n.deleteAttribute(a); return n; });
  return BGU.mergeGeometries(parts, false);
}
function lanternFaceTex() { // emissive map: the carved face glows, the skin does not
  const c = mkCanvas(512, 256), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256);
  g.save(); g.translate(128, 128); g.fillStyle = '#ffd27a';
  const tri = (x, y, s, flip) => { g.beginPath(); g.moveTo(x - s, y + (flip ? -s : s) * 0.6); g.lineTo(x + s, y + (flip ? -s : s) * 0.6); g.lineTo(x, y - (flip ? -s : s) * 0.8); g.closePath(); g.fill(); };
  tri(-26, -22, 13, false); tri(26, -22, 13, false); tri(0, 2, 7, false);
  g.beginPath(); g.moveTo(-40, 22); for (let k = 0; k <= 8; k++) g.lineTo(-40 + k * 10, 22 + (k % 2 ? 10 : 0) + Math.sin(k / 8 * Math.PI) * 14); for (let k = 8; k >= 0; k--) g.lineTo(-40 + k * 10, 34 + Math.sin(k / 8 * Math.PI) * 18); g.closePath(); g.fill();
  g.restore(); const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function stalkTex() {
  const c = mkCanvas(128, 512), g = c.getContext('2d'), r = mulberry32(77); g.clearRect(0, 0, 128, 512);
  for (let k = 0; k < 7; k++) { const x = 20 + k * 14 + r() * 6; g.strokeStyle = `rgb(${170 + r() * 40 | 0},${140 + r() * 30 | 0},${80 + r() * 20 | 0})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 512); g.lineTo(x + (r() - 0.5) * 20, 20 + r() * 40); g.stroke();
    for (let j = 0; j < 6; j++) { const y = 120 + j * 60 + r() * 30; g.fillStyle = `rgb(${160 + r() * 50 | 0},${130 + r() * 40 | 0},${70 + r() * 30 | 0})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() < 0.5 ? -1 : 1) * 40, y - 30, x + (r() < 0.5 ? -1 : 1) * 55, y + 40); g.lineTo(x + 2, y + 8); g.closePath(); g.fill(); } }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function leafLitterTex() { // wet leaves lying flat, thickest in the middle of the drift
  const S = 512, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(1031), sheet = mapleTex(), im = sheet.image, flip = sheet.flipY === false; g.clearRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) { const q = Math.pow(r(), 0.62) * S * 0.45, a = r() * 6.28, s = 34 + r() * 26, k = Math.floor(r() * 9), sx = 512 + (k % 3) * 170, sy = 512 + Math.floor(k / 3) * 170; g.save(); g.translate(S / 2 + Math.cos(a) * q, S / 2 + Math.sin(a) * q); g.rotate(r() * 6.28); g.filter = 'none'; g.globalAlpha = 1; g.drawImage(im, sx, flip ? 1024 - sy - 170 : sy, 170, 170, -s / 2, -s / 2, s, s); g.restore(); }
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, q = 10 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(30,18,8,${0.16 + r() * 0.2})`); gr.addColorStop(1, 'rgba(30,18,8,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// ---------- posters ----------
const POSTERA = { c: null, cw: 256, ch: 340, cols: 4, rows: 3 };
function posterAtlas() {
  const c = mkCanvas(1024, 1024), g = c.getContext('2d'); POSTERA.c = c; g.fillStyle = '#222'; g.fillRect(0, 0, 1024, 1024);
  const cell = (i, paper, draw) => { const x0 = (i % 4) * 256, y0 = Math.floor(i / 4) * 340; g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, 256, 340); g.clip(); g.fillStyle = paper; g.fillRect(4, 4, 248, 332); g.textAlign = 'center'; g.fillStyle = '#1a1a1a'; draw(); g.globalAlpha = 0.25; g.drawImage(NZ.fine, 0, 0, 256, 340); g.restore(); };
  const t = (txt, y, size, fam = FONT_BLOCK, col = '#1a1a1a') => { g.fillStyle = col; g.font = `400 ${fitFont(g, txt, fam, 400, 228, size)}px ${fam}`; g.fillText(txt, 128, y); };
  const face = (x, y, w, h) => { g.fillStyle = '#6a6660'; g.fillRect(x, y, w, h); const gr = g.createRadialGradient(x + w / 2, y + h * 0.42, 4, x + w / 2, y + h * 0.42, w * 0.5); gr.addColorStop(0, '#9a948a'); gr.addColorStop(1, '#4a4642'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.42, w * 0.22, h * 0.26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + w / 2, y + h * 0.98, w * 0.4, h * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#2a2624'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.3, w * 0.27, h * 0.2, 0, Math.PI, 0); g.fill(); };
  cell(0, '#eeeadc', () => { t('MISSING', 52, 56, FONT_BLOCK, '#8a1a14'); face(68, 66, 120, 130); t('MOLLY ASHGROVE', 228, 30); t('AGE 16 · 5\'4" · BROWN HAIR', 256, 17); t('LAST SEEN OCT 3, NEAR HOLLOW PINE WOODS', 280, 15); t('SHERIFF\'S DEPT 555-0137', 312, 20); });
  cell(1, '#f0e8c8', () => { t('LOST DOG', 52, 52); g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(128, 130, 64, 40, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(180, 100, 26, 22, 0, 0, 7); g.fill(); t('"BISCUIT" · BROWN LAB MIX', 214, 22); t('ANSWERS TO HIS NAME', 244, 18); t('REWARD · CALL 555-0192', 290, 22); });
  cell(2, '#e8a040', () => { t('HARVEST', 64, 60, FONT_WEST, '#2a1a10'); t('FESTIVAL', 120, 54, FONT_WEST, '#2a1a10'); t('111th FOUNDERS\' DAY', 168, 24); t('THURSDAY OCT 31', 202, 28); t('MAIN STREET · BONFIRE AT DUSK', 236, 18); t('PIE CONTEST · HAYRIDES', 262, 18); t('EVERYONE COMES HOME', 306, 20, FONT_SERIF); });
  cell(3, '#f4f2ec', () => { g.fillStyle = '#1c3a6a'; g.fillRect(4, 4, 248, 90); t('RE-ELECT', 62, 40, FONT_BLOCK, '#ffffff'); t('BOYD', 150, 64); t('TALLMAN', 214, 64); t('SHERIFF', 254, 30, FONT_BLOCK, '#8a1a14'); t('HE KEEPS ALRGAR SAFE', 300, 20, FONT_SERIF); });
  cell(4, '#f2f0e8', () => { t('NOTICE', 50, 44); t('CURFEW', 120, 70, FONT_BLOCK, '#8a1a14'); t('10 P.M.', 182, 56); t('MINORS OFF THE STREETS', 226, 20); t('UNTIL FURTHER NOTICE', 252, 20); t('BY ORDER OF THE SHERIFF', 300, 18, FONT_SERIF); });
  cell(5, '#e8e4f0', () => { t('PRAYER VIGIL', 60, 40, FONT_SERIF); t('FOR MOLLY', 104, 40, FONT_SERIF); g.fillStyle = '#d8a040'; g.beginPath(); g.moveTo(128, 130); g.quadraticCurveTo(144, 160, 128, 180); g.quadraticCurveTo(112, 160, 128, 130); g.fill(); g.fillStyle = '#e8e4d8'; g.fillRect(120, 180, 16, 60); t('FRIDAY 7 PM', 270, 26); t('ST. BRENDAN\'S', 300, 22, FONT_SERIF); });
  cell(6, '#f0f0e0', () => { t('GARAGE SALE', 60, 40); t('SAT 8 AM', 110, 36); t('412 CEDAR ST', 150, 28); t('TOOLS · RECORDS · BABY STUFF', 200, 16); t('NO EARLY BIRDS', 240, 22, FONT_BLOCK, '#8a1a14'); });
  cell(7, '#e2ded0', () => { t('HAVE YOU', 54, 40); t('SEEN THIS?', 98, 40); g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.beginPath(); g.arc(128, 180, 48, 0, 7); g.moveTo(128, 120); g.lineTo(128, 240); g.moveTo(80, 165); g.lineTo(176, 210); g.moveTo(176, 165); g.lineTo(80, 210); g.stroke(); t('CARVED ON TREES · DOORS', 268, 17); t('TELL NO ONE · CALL JUNE', 296, 17); });
  cell(8, '#d8d2c0', () => { g.fillStyle = '#222'; g.fillRect(4, 180, 248, 160); g.fillStyle = '#d8d2c0'; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(k * 30, 180); g.lineTo(k * 30 + 15, 200 + (k % 3) * 14); g.lineTo(k * 30 + 30, 180); g.fill(); } t('MISSI', 60, 50, FONT_BLOCK, '#8a1a14'); t('LAST SEEN OCT', 120, 20); });
  cell(9, '#eeeadc', () => { t('MISSING', 52, 56, FONT_BLOCK, '#8a1a14'); face(68, 66, 120, 130); t('MOLLY ASHGROVE', 228, 30); t('PLEASE · ANY INFORMATION', 262, 18); t('$500 REWARD', 296, 28); });
  cell(10, '#1a1a1a', () => { t('LIVE', 56, 44, FONT_BLOCK, '#e8c060'); t('THE STUMPGRINDERS', 120, 34, FONT_WEST, '#e8e0d0'); t('GUTTED SALMON · SAT', 176, 28, FONT_BLOCK, '#e8e0d0'); t('$3 COVER · 21+', 220, 22, FONT_BLOCK, '#e8c060'); t('NO FLANNEL NO SERVICE', 300, 16, FONT_BLOCK, '#a8a090'); });
  cell(11, '#f4f0e4', () => { t('PIANO', 60, 50, FONT_SERIF); t('LESSONS', 110, 44, FONT_SERIF); t('ALL AGES · ALL LEVELS', 160, 20); t('CALL JUNE PELLETIER', 200, 22); for (let k = 0; k < 7; k++) { g.save(); g.translate(18 + k * 34, 250); g.rotate(Math.PI / 2); g.font = `400 14px ${FONT_BLOCK}`; g.fillText('555-0164', 40, 0); g.restore(); } });
  return toTex(c, { srgb: true, repeat: false });
}
function posterUV(i) { const x0 = (i % 4) * 256, y0 = Math.floor(i / 4) * 340; return [x0 / 1024, 1 - (y0 + 340) / 1024, (x0 + 256) / 1024, 1 - y0 / 1024]; }
function addPoster(pos, normal, i, w = 0.36, tilt = 0) {
  const uv = posterUV(i), g = quadGeo(w, w * 340 / 256, 1, uv[0], uv[1], uv[2], uv[3]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt));
  g.applyMatrix4(new THREE.Matrix4().compose(pos, q, ONE)); OCT.posters.push(g);
}
// ---------- decorating ----------
function buildOctober() {
  const r = mulberry32(1031), B = TOWN.b;
  const pumpkinAt = (p, lantern, s = 1, ry = null) => (lantern ? OCT.lanterns : OCT.pumpkins).push({ x: p.x, y: p.y, z: p.z, s: s * (0.8 + r() * 0.5), ry: ry ?? r() * 6.28 });
  const lanternLight = (p) => addAnchor({ pos: new THREE.Vector3(p.x, p.y + 0.28, p.z), color: new THREE.Color(1.0, 0.5, 0.16), power: 7, distance: 5, glow: 0.0, kind: 'jack', group: 'porch', onRange: [17.8, 23.8], flicker: 0.7 });
  // porches
  for (const h of HOUSES) {
    if (h.abandoned || r() > 0.55) continue;
    const F = new Frame(h.x, h.floorY, h.z, h.ang), porch = h.porch !== 'stoop', pz = porch ? 2.0 : 0.95, n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const lx = h.doorX + (k % 2 ? 1 : -1) * (0.95 + Math.floor(k / 2) * 0.5), p = F.P(lx, porch ? -0.04 : -0.02, pz - (k > 1 ? 0.45 : 0)); const lan = r() < 0.55; pumpkinAt(p, lan, 1, h.ang + (r() - 0.5) * 0.6); if (lan && k < 2) lanternLight(p); }
    if (porch && r() < 0.4) { const pw = h.w, cx = h.porch === 'full' ? 0 : h.doorX, hw = h.porch === 'full' ? pw / 2 - 0.15 : Math.max(3.6, pw * 0.5) / 2 - 0.15; for (const sg of [-1, 1]) { const p = F.P(cx + sg * hw, -0.04, 2.15); OCT.stalks.push({ x: p.x, y: p.y, z: p.z, s: 0.9 + r() * 0.3, ry: r() * 3 }); } }
    if (r() < 0.12) { const p = F.P(h.doorX + 1.8, 0, porch ? 4.6 : 3.4), gy = terrainHeight(p.x, p.z); B.wood.add(boxGeo(1.0, 0.45, 0.5, 1), p.x, gy + 0.22, p.z, h.ang + 0.2, C(0xc8a860)); pumpkinAt(new THREE.Vector3(p.x, gy + 0.45, p.z), r() < 0.5, 1, h.ang); }
  }
  // downtown doorways, the gas station, the school, the park
  for (const sh of SHOPS) { if (r() > 0.4) continue; const fy = sh.side === 'E' ? -Math.PI / 2 : Math.PI / 2, p = sh.F.P((r() < 0.5 ? -1 : 1) * (sh.s.w / 2 - 0.9), 0.0, 0.7); pumpkinAt(p, r() < 0.5, 1.2, fy); if (r() < 0.35) { B.wood.add(boxGeo(1.0, 0.45, 0.5, 1), p.x, p.y + 0.22, p.z + 0.0, fy, C(0xc8a860)); pumpkinAt(new THREE.Vector3(p.x, p.y + 0.45, p.z), true, 1.1, fy); lanternLight(new THREE.Vector3(p.x, p.y + 0.45, p.z)); } }
  if (PARK.bandstand) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, p = new THREE.Vector3(PARK.bandstand.x + Math.cos(a) * 4.4, 0.17, PARK.bandstand.z + Math.sin(a) * 4.4); if (k % 2) { B.wood.add(boxGeo(1.0, 0.45, 0.5, 1), p.x, 0.4, p.z, a, C(0xc8a860)); pumpkinAt(p.clone().setY(0.62), true, 1.3, a + Math.PI / 2); lanternLight(p.clone().setY(0.62)); } else pumpkinAt(p, false, 1.6); }
  // scarecrows: the ball field, a few yards
  const crow = (x, z, ry) => { const y = terrainHeight(x, z), F = new Frame(x, y, z, ry);
    F.add('wood', cylGeo(0.05, 0.06, 2.6, 6), 0, 1.3, 0, C(0x6a5a4a)); F.box('wood', 0, 1.75, 0, 1.5, 0.06, 0.06, C(0x6a5a4a), 1);
    F.box('awning', 0, 1.55, 0, 0.55, 0.62, 0.28, C(pick([0x8a2a22, 0x3a5a3a, 0x5a4a8a])), 1); F.box('awning', 0, 1.62, 0, 1.4, 0.16, 0.18, C(pick([0x8a2a22, 0x3a5a3a])), 1);
    F.box('awning', 0, 1.0, 0, 0.5, 0.55, 0.24, C(0x3a4a6a), 1); F.add('wood', new THREE.SphereGeometry(0.2, 10, 8), 0, 2.08, 0, C(0xc8b080));
    F.add('dark', cylGeo(0.12, 0.2, 0.22, 10), 0, 2.32, 0, C(0x2a2420)); F.add('dark', cylGeo(0.34, 0.34, 0.03, 14), 0, 2.21, 0, C(0x2a2420)); COLLIDERS.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 }); };
  crow(92, 72, -1.2); crow(141, 70, 1.4);
  for (const h of HOUSES) if (!h.abandoned && r() < 0.035) { const F = new Frame(h.x, h.floorY, h.z, h.ang), p = F.P(-h.w / 2 - 2.5, 0, 4.5); if (occGet(p.x, p.z) === 0) crow(p.x, p.z, h.ang + 0.4); }
  // leaves under every maple, drifted into the gutters
  for (const t of YARD_TREES) { if (t.kind !== 0) continue; const n = 10 + Math.floor(r() * 8); for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 6.5 * t.s; OCT.leaves.push({ x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d, s: 1.2 + r() * 1.6, ry: r() * 6.28 }); } }
  for (const rd of ROADS) if (['res', 'lane'].includes(rd.spec.style)) for (let i = 0; i < rd.S.length; i += 3) { if (r() > 0.18) continue; const q = rd.S[i], sd = r() < 0.5 ? 1 : -1, off = rd.spec.half - 0.35; OCT.leaves.push({ x: q.x - q.tz * sd * off, z: q.z + q.tx * sd * off, s: 0.8 + r() * 0.8, ry: r() * 6.28 }); }
  // posters on the poles, facing the street; a bulletin board by the memorial
  POLES.forEach((p, i) => { if (r() > 0.42) return; const F = new Frame(p.x, p.y, p.z, p.ang); const k = r(), idx = k < 0.34 ? (r() < 0.5 ? 0 : 9) : k < 0.44 ? 4 : k < 0.52 ? 2 : k < 0.6 ? 3 : k < 0.66 ? 5 : k < 0.72 ? 1 : k < 0.78 ? 7 : k < 0.84 ? 8 : k < 0.9 ? 6 : k < 0.95 ? 10 : 11;
    addPoster(F.P(-0.2, 1.75 + r() * 0.15, 0), F.D(-1, 0, 0), idx, 0.36, (r() - 0.5) * 0.08); if (r() < 0.3) addPoster(F.P(-0.205, 1.25, 0.02), F.D(-1, 0, 0), r() < 0.5 ? 0 : 2, 0.33, (r() - 0.5) * 0.1); });
  if (PARK.memorial) { const m = PARK.memorial, sx = Math.sign(m.x), F = new Frame(sx * 9.6, 0.15, m.z + 6.5, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const lx of [-0.9, 0.9]) F.box('wood', lx, 1.0, 0, 0.1, 2.0, 0.1, C(0x5a3a22), 1); F.box('wood', 0, 1.45, -0.02, 2.0, 1.1, 0.06, C(0x8a6a48), 1); F.box('roof', 0, 2.08, 0, 2.3, 0.06, 0.4, C(0x3a2a1e), 2, 0, 0.3);
    [0, 2, 4, 5, 6, 10, 11, 9].forEach((idx, k) => addPoster(F.P(-0.7 + (k % 4) * 0.47, 1.68 - Math.floor(k / 4) * 0.52, 0.02), F.D(0, 0, 1), idx, 0.34, (r() - 0.5) * 0.1)); }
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
  const B = TOWN.b; for (const sx of [-1, 1]) { B.wood.add(cylGeo(0.1, 0.13, 8.4, 8), sx * 6.7, 4.2, z, 0, C(0x5a4a3a)); COLLIDERS.push({ x0: sx * 6.7 - 0.15, x1: sx * 6.7 + 0.15, z0: z - 0.15, z1: z + 0.15 }); }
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
  const pg = pumpkinGeo(), pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  OCT.lanternMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0xffa040, emissiveMap: lanternFaceTex(), emissiveIntensity: 0 });
  const place = (list, mat) => instanced(pg, mat, list, (t, m) => m.compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.ry), new THREE.Vector3(t.s, t.s, t.s)), { shadow: true });
  place(OCT.pumpkins, pmat); OCT.lanternMesh = place(OCT.lanterns, OCT.lanternMat);
  // corn stalk bundles: three crossed cards
  const sg = []; for (let k = 0; k < 3; k++) { const q = quadGeo(0.7, 2.1, 1, 0, 0, 1, 1); q.translate(0, 1.05, 0); q.rotateY(k * Math.PI / 3); sg.push(q.toNonIndexed()); }
  const smat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: stalkTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 })), 0.3);
  instanced(BGU.mergeGeometries(sg, false), smat, OCT.stalks, (t, m) => m.compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.ry), new THREE.Vector3(t.s, t.s, t.s)));
  // leaf litter
  const lg = new THREE.PlaneGeometry(1, 1); lg.rotateX(-Math.PI / 2);
  const lmat = new THREE.MeshStandardMaterial({ map: leafLitterTex(), alphaTest: 0.35, roughness: 0.55, color: 0xc8c0b4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  instanced(lg, lmat, OCT.leaves, (t, m) => m.compose(new THREE.Vector3(t.x, groundHeight(t.x, t.z) + 0.03, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.ry), new THREE.Vector3(t.s, 1, t.s)));
  // posters
  if (OCT.posters.length) { const m = new THREE.Mesh(BGU.mergeGeometries(OCT.posters, false), new THREE.MeshStandardMaterial({ map: posterAtlas(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; scene.add(m); }
  // banners: double-sided cloth
  const bt = bannerTex(), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9 }); for (const z of BANNERS) for (const f of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 1.55), bm); m.position.set(0, 7.0, z + (f ? -0.01 : 0.01)); m.rotation.y = f; m.castShadow = true; scene.add(m); }
}

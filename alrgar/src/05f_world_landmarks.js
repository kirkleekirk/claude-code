
// =====================================================================================
// WORLD — landmarks between the streets: Olsen's gas, the union school and ball field,
// the water tower on the hill, cul-de-sac houses
// =====================================================================================
function padTop(cx, cz, w, d) { let mx = -1e9; for (let u = -w / 2; u <= w / 2; u += 1.5) for (let t = -d / 2; t <= d / 2; t += 1.5) mx = Math.max(mx, terrainHeight(cx + u, cz + t)); return mx + 0.06; }
function flatPad(B, cx, cz, w, d, ang, color, y) { // slab whose top is at y and whose skirt reaches the lowest ground under it
  let mn = 1e9; for (let u = -w / 2; u <= w / 2; u += 1.5) for (let t = -d / 2; t <= d / 2; t += 1.5) mn = Math.min(mn, terrainHeight(cx + u, cz + t));
  const th = Math.max(0.3, y - mn + 0.3); B.add(boxGeo(w, th, d, 3), cx, y - th / 2, cz, ang, color);
  PLATFORMS.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y });
}
function buildGasStation() {
  const B = TOWN.b, cx = 27, cz = -246, y = addFlat(cx, cz, 36, 32, 9) + 0.06;
  const F = new Frame(cx, y, cz, -Math.PI / 2); // local +z faces west, toward the highway
  // concrete apron and the pump islands under a flat canopy
  flatPad(B.pave, cx, cz, 34, 30, 0, C(0x8a8780), y - 0.02);
  for (const lx of [-4.5, 4.5]) {
    F.box('concreteV', lx, 0.12, 4.5, 1.2, 0.25, 5.0, C(0xb0aca2), 2);
    for (const lz of [3.3, 5.7]) { F.box('paintedMetal', lx, 0.95, lz, 0.6, 1.5, 0.45, C(0xd8d2c4), 1); F.box('dark', lx, 1.25, lz, 0.5, 0.35, 0.47, C(0x1a1c1c), 1); F.box('paintedMetal', lx, 1.78, lz, 0.64, 0.12, 0.5, C(0x9a2a22), 1); }
    F.box('metal', lx, 2.7, 4.5, 0.25, 5.2, 0.25, C(0xd8d8d0), 1);
  }
  F.box('paintedMetal', 0, 5.45, 4.5, 15, 0.7, 9.5, C(0xe8e4da), 2); F.box('roof', 0, 5.81, 4.5, 14.6, 0.04, 9.1, C(0x8a8884), 3); F.box('paintedMetal', 0, 5.12, 4.5, 15.1, 0.06, 9.6, C(0x9a2a22), 1);
  // canopy lights: fluorescent panels, cold and green-white, the brightest thing on the north road at night
  for (const lx of [-4.5, 0, 4.5]) for (const lz of [2.2, 6.8]) { F.box('fluor', lx, 5.08, lz, 1.4, 0.04, 0.5, C(0xffffff)); addAnchor({ pos: F.P(lx, 5.0, lz), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(0.78, 0.95, 1.0), power: 190, angle: 1.15, penumbra: 0.8, distance: 22, glow: 0.12, kind: 'fluor', group: 'gas' }); }
  // the station: office with big windows and a two-bay garage
  F.box('brick', -3, 2.0, -9.0, 16, 4.0, 7.5, C(0xe8e4da), 2.4); F.box('trim', -3, 4.1, -5.2, 16.4, 0.3, 0.2, C(0x9a2a22), 1);
  F.box('roof', -3, 4.15, -9.0, 16.6, 0.2, 8.1, C(0x3a3c3e), 3);
  for (const lx of [-8.5, -6.2]) { F.win(lx, 1.7, -5.24, 2.1, 2.2, 4, 0, 4); }
  F.box('dark', -10.4, 1.1, -5.22, 1.0, 2.1, 0.06, C(0x2a3a4a), 1);
  for (const lx of [-1.0, 3.6]) { F.box('wood', lx, 1.6, -5.22, 3.6, 3.1, 0.08, C(0xd8d2c4), 1); for (let k = 1; k < 5; k++) F.box('trim', lx, k * 0.62, -5.18, 3.6, 0.03, 0.03, C(0x8a8a86), 1); }
  F.sign(-3, 3.4, -5.15, 7.2, 0.9, signUV("OLSEN'S", 'block', 8, '#e8e4da', '#9a2a22', 'GAS  ·  TIRES  ·  BAIT'));
  // tall price sign by the road
  const sp = F.P(-7, 0, 13.5); const SF = new Frame(sp.x, terrainHeight(sp.x, sp.z), sp.z, -Math.PI / 2);
  SF.box('metal', 0, 4.0, 0, 0.3, 8, 0.3, C(0x8a8a86), 1);
  SF.box('paintedMetal', 0, 8.3, 0, 3.6, 1.6, 0.4, C(0xe8e4da), 1);
  SF.neon(0, 8.3, 0.21, 3.4, 1.4, neonUV("OLSEN'S", '#ff4433', 'block', 3.4 / 1.4, '#fff0e0'), 5, [6, 23], 0xff5533, 0, 0);
  SF.sign(0, 6.9, 0.21, 3.2, 1.0, signUV('REG 1.23⁹', 'block', 3.2, '#1a1c1c', '#f0e8d8', 'UNLEADED 1.31⁹'));
  SF.sign(0, 6.9, -0.21, 3.2, 1.0, signUV('REG 1.23⁹', 'block', 3.2, '#1a1c1c', '#f0e8d8', 'UNLEADED 1.31⁹'));
  // ice chest, air pump, an old phone booth
  F.box('paintedMetal', 2.8, 0.7, -4.6, 1.6, 1.3, 0.8, C(0xe8e8e8), 1); F.sign(2.8, 0.9, -4.19, 1.4, 0.4, signUV('ICE', 'block', 3.5, '#2a5a9a', '#ffffff'));
  F.box('paintedMetal', 9.5, 0.6, -2.0, 0.4, 1.2, 0.3, C(0x9a2a22), 1);
  F.box('metal', 11.5, 1.1, 6.0, 0.9, 2.2, 0.9, C(0x7a7c7e), 1); F.box('emissive', 11.5, 2.1, 6.0, 0.7, 0.1, 0.7, C(0xffffff));
  placeCar('truck', ...(() => { const p = F.P(4.5, 0, 9.5); return [p.x, p.z]; })(), -Math.PI / 2, 0x4a5a3a, { y: y + 0.02 });
  occRect(cx, cz, 38, 34, 0, 2); COLLIDERS.push({ x0: cx + 5, x1: cx + 13, z0: cz - 11, z1: cz + 5 });
  openMark(cx, cz, 30, 1);
}
function buildSchool() {
  const B = TOWN.b, cx = 104, cz = 38, ry = -Math.PI / 2; // front faces west to Water Street
  const y = addFlat(cx - 4, cz, 40, 64, 10) + 0.3, F = new Frame(cx, y, cz, ry), W = 52, D = 16, H = 4.4;
  flatPad(B.pave, cx - 6, cz, 12, W + 4, 0, C(0x7a7872), y - 0.25); F.box('concreteV', 0, -1.2, -D / 2, W + 0.3, 2.4, D + 0.3, C(0xa9a59b), 2);
  F.box('brick', 0, H / 2, -D / 2, W, H, D, C(0xffffff), 2.4); F.box('concreteV', 0, H + 0.25, -D / 2, W + 0.4, 0.5, D + 0.4, C(0xb8b2a6), 2); F.box('roof', 0, H + 0.52, -D / 2, W - 0.4, 0.06, D - 0.4, C(0x4a4844), 3);
  F.box('brick', 0, H + 1.4, -D / 2, 12, 2.4, D * 0.7, C(0xffffff), 2.4); F.box('concreteV', 0, H + 2.7, -D / 2, 12.4, 0.3, D * 0.7 + 0.4, C(0xb8b2a6), 2); F.box('roof', 0, H + 2.87, -D / 2, 11.8, 0.06, D * 0.7 - 0.2, C(0x4a4844), 3);
  for (let k = -5; k <= 5; k++) { if (k === 0) continue; const lx = k * 4.4; F.win(lx, 2.2, 0.012, 3.2, 2.0, 5, 3, k % 3 ? 1 : 0); F.box('concreteV', lx, 1.12, 0.12, 3.5, 0.12, 0.24, C(0xc8c2b6), 1); }
  F.box('dark', 0, 1.4, 0.04, 3.2, 2.8, 0.08, C(0x1a2230), 1); F.box('concreteV', 0, 3.5, 0.6, 5.6, 0.25, 2.0, C(0xb8b2a6), 1);
  F.sign(0, H + 1.4, -D / 2 + D * 0.35 + 0.03, 11, 1.1, signUV('ALRGAR UNION SCHOOL', 'serif', 10, '#e8e2d2', '#3a2a20', 'DISTRICT 7  ·  1938'));
  // flagpole and the reader board: "PICTURE DAY OCT 14 · GO LOGGERS"
  const fp = F.P(-9, 0, 7); B.metal.add(cylGeo(0.06, 0.1, 11, 8), fp.x, terrainHeight(fp.x, fp.z) + 5.5, fp.z, 0, C(0xd8d8d0));
  const rb = F.P(10, 0, 8); const RF = new Frame(rb.x, terrainHeight(rb.x, rb.z), rb.z, ry);
  RF.box('brick', 0, 0.5, 0, 3.6, 1.0, 0.5, C(0xffffff), 1); RF.box('paintedMetal', 0, 1.6, 0, 3.4, 1.2, 0.2, C(0x1a1c1c), 1);
  RF.sign(0, 1.6, 0.11, 3.2, 1.0, signUV('PICTURE DAY OCT 14', 'block', 3.2, '#f0ece0', '#1a1c1c', 'GO LOGGERS  ·  BE HOME BY DARK'));
  // ball field: home plate in the south-east corner of the block, the field opening to the north-west
  addFlat(110, 102, 52, 52, 10); const hx = 130, hz = 122, fy = terrainHeight(hx, hz) + 0.04;
  const quarter = (rad, yo, col) => { const g = new THREE.CircleGeometry(rad, 28, Math.PI / 2, Math.PI / 2); g.rotateX(-Math.PI / 2); planeUV(g); B.ground.add(g, hx, fy + yo, hz, 0, col); };
  quarter(41, 0.04, C(0x6a7a48)); quarter(24, 0.07, C(0x8a6a4a));
  { const g = new THREE.PlaneGeometry(17, 17); g.rotateX(-Math.PI / 2); planeUV(g); B.ground.add(g, hx - 8.5, fy + 0.09, hz - 8.5, 0, C(0x6a7a48)); }
  { const g = new THREE.CircleGeometry(2.6, 16); g.rotateX(-Math.PI / 2); planeUV(g, 3); B.ground.add(g, hx, fy + 0.1, hz, 0, C(0x8a6a4a)); B.ground.add(g, hx - 9, fy + 0.1, hz - 9, 0, C(0x8a6a4a)); }
  for (let k = 0; k <= 8; k++) { const a = Math.PI / 4 - 0.9 + k / 8 * 1.8, px = hx + Math.cos(a) * 6, pz = hz + Math.sin(a) * 6; B.metal.add(boxGeo(0.07, 4.2, 0.07), px, fy + 2.1, pz, 0, C(0x8a8a86));
    if (k < 8) { const a2 = a + 1.8 / 8; addChain(new THREE.Vector3(px, fy, pz), new THREE.Vector3(hx + Math.cos(a2) * 6, fy, hz + Math.sin(a2) * 6), 4.0); } }
  const bleach = (bx, bz, ry) => { const BF = new Frame(bx, terrainHeight(bx, bz), bz, ry); for (let k = 0; k < 4; k++) { BF.box('wood', 0, 0.45 + k * 0.42, -k * 0.55, 6.5, 0.08, 0.5, C(0x8a8478), 1); BF.box('metal', 0, 0.22 + k * 0.42, -k * 0.55, 6.6, 0.44 + k * 0.42 * 0 , 0.06, C(0x8a8a86), 1); } };
  bleach(137.5, 108, -Math.PI / 2); bleach(116, 129.5, Math.PI);
  for (const [lx, lz] of [[88, 119], [127, 80]]) { const ly = terrainHeight(lx, lz); B.wood.add(cylGeo(0.18, 0.25, 18, 8), lx, ly + 9, lz, 0, C(0x6a5a4a)); B.paintedMetal.add(boxGeo(2.6, 1.2, 0.4), lx, ly + 18, lz, Math.atan2(hx - 20 - lx, hz - 20 - lz), C(0x8a8a86)); }
  occRect(110, 102, 52, 52, 0, 2);
  occRect(cx + 1, cz, 38, W + 10, 0, 2);
  COLLIDERS.push({ x0: cx - D, x1: cx, z0: cz - W / 2, z1: cz + W / 2 });
  openMark(cx + 20, cz + 30, 55, 1);
}
function buildWaterTower() {
  const B = TOWN.b, cx = -208, cz = -112, g = terrainHeight(cx, cz), legH = 22, tr = 5.6, th = 7.2, ty = g + legH;
  const legC = C(0x9aa0a0), tankC = C(0xc8ccc8);
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, bx = cx + Math.cos(a) * 5.2, bz = cz + Math.sin(a) * 5.2, tx = cx + Math.cos(a) * 3.6, tz = cz + Math.sin(a) * 3.6;
    segBox('paintedMetal', new THREE.Vector3(bx, terrainHeight(bx, bz) - 0.3, bz), new THREE.Vector3(tx, ty + 0.5, tz), 0.36, 0.36, legC);
    B.concreteV.add(boxGeo(1.2, 0.8, 1.2), bx, terrainHeight(bx, bz) + 0.1, bz, 0, C(0x9a968e)); }
  for (let lvl = 0; lvl < 2; lvl++) { const yy = g + 7 + lvl * 7.5, rad = lerp(5.2, 3.6, (yy - g) / legH) * 0.98; for (let k = 0; k < 4; k++) { const a0 = Math.PI / 4 + k * Math.PI / 2, a1 = a0 + Math.PI / 2; segBox('paintedMetal', new THREE.Vector3(cx + Math.cos(a0) * rad, yy, cz + Math.sin(a0) * rad), new THREE.Vector3(cx + Math.cos(a1) * rad, yy, cz + Math.sin(a1) * rad), 0.14, 0.14, legC);
      segBox('paintedMetal', new THREE.Vector3(cx + Math.cos(a0) * rad, yy, cz + Math.sin(a0) * rad), new THREE.Vector3(cx + Math.cos(a1) * rad * 0.9, yy + 7.2, cz + Math.sin(a1) * rad * 0.9), 0.06, 0.06, legC); } }
  B.paintedMetal.add(cylGeo(0.5, 0.5, legH, 10), cx, g + legH / 2, cz, 0, legC);
  B.paintedMetal.add(cylGeo(tr, tr, th, 32, 2), cx, ty + th / 2, cz, 0, tankC);
  B.paintedMetal.add(cylGeo(tr * 0.92, tr, 0.9, 32, 2), cx, ty - 0.45, cz, 0, tankC);
  B.paintedMetal.add(cylGeo(0.4, tr + 0.25, 2.6, 32, 2), cx, ty + th + 1.3, cz, 0, C(0xa8aca8));
  B.metal.add(cylGeo(tr + 0.9, tr + 0.9, 0.08, 32), cx, ty + 0.1, cz, 0, C(0x7a7e7e));
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; B.metal.add(boxGeo(0.04, 1.0, 0.04), cx + Math.cos(a) * (tr + 0.85), ty + 0.6, cz + Math.sin(a) * (tr + 0.85), 0, C(0x7a7e7e)); }
  // ALRGAR painted on the town side: a band of the tank wall with the sign texture
  const uv = signUV('ALRGAR', 'block', 2.9, '#c8ccc8', '#2a3a4a');
  const band = new THREE.CylinderGeometry(tr + 0.02, tr + 0.02, 2.4, 24, 1, true, Math.PI / 2 - 0.62, 1.24); const bu = band.attributes.uv;
  for (let i = 0; i < bu.count; i++) bu.setXY(i, lerp(uv[0], uv[2], bu.getX(i)), lerp(uv[1], uv[3], bu.getY(i)));
  // the band faces +x (east, the town): CylinderGeometry theta 0 points at +z, so rotate it round
  TOWN.b.signs.add(band, cx, ty + th * 0.55, cz, Math.PI / 2 * 0 + 0, _white);
  // red aircraft warning light on the roof
  B.emissive.add(boxGeo(0.25, 0.25, 0.25), cx, ty + th + 2.75, cz, 0, C(0xffffff));
  addAnchor({ pos: new THREE.Vector3(cx, ty + th + 2.6, cz), color: new THREE.Color(1.0, 0.1, 0.06), power: 30, distance: 16, glow: 0.4, kind: 'beacon', group: 'always', flicker: 0 });
  occDisk(cx, cz, 9, 2); openMark(cx, cz, 26, 1);
  WATER_TOWER.pos.set(cx, ty, cz);
}
const WATER_TOWER = { pos: new THREE.Vector3() };
// houses arranged around a cul-de-sac bulb, all facing its centre
function placeHousesAroundBulb(road, seed) {
  const r = mulberry32(seed), e = road.S[road.S.length - 1], R = road.spec.bulb, base = Math.atan2(e.tx, e.tz);
  for (const da of [-1.25, -0.45, 0.45, 1.25]) {
    const a = base + da, dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), setback = R + 8 + r() * 3;
    const hx = e.x + dir.x * setback, hz = e.z + dir.z * setback, ang = Math.atan2(-dir.x, -dir.z);
    const plan = planHouse(r), lzc = (2.6 - plan.d) / 2, c = new THREE.Vector3(hx - dir.x * lzc, 0, hz - dir.z * lzc); if (occRectMax(c.x, c.z, plan.w + 2.4, plan.d + 4.8, ang) > 0) continue;
    const h = buildHouse(hx, hz, ang, r, plan); if (!h) continue; occRect(c.x, c.z, h.w + 2.4, h.d + 4.8, ang, 2);
    const F = h.F, a0 = F.P(0, 0, setback - R - 0.3), a1 = F.P(h.w / 2 + 2.0, 0, -1); const DS = []; const n = 8;
    for (let k = 0; k <= n; k++) { const t = k / n, x = lerp(a0.x, a1.x, t), z = lerp(a0.z, a1.z, t); DS.push({ x, z, y: terrainHeight(x, z) + 0.02, s: t * Math.hypot(a1.x - a0.x, a1.z - a0.z), tx: (a1.x - a0.x), tz: (a1.z - a0.z) }); }
    if (DS.slice(0, -2).some((d) => occGet(d.x, d.z) === 2)) { HOUSES[HOUSES.length - 1].road = road; continue; }
    for (const d of DS) { const l = Math.hypot(d.tx, d.tz) || 1; d.tx /= l; d.tz /= l; occDisk(d.x, d.z, 2, 4); }
    DRIVEWAYS.push(DS); if (r() < 0.6) { const cp = F.P(h.w / 2 + 2.0, 0, 1.5); placeCar(r() < 0.4 ? 'truck' : 'sedan', cp.x, cp.z, ang + Math.PI * 0.85, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0], { slope: true }); }
    const mp = F.P(-1.8, 0, setback - R - 1.0); mailbox(mp.x, mp.z, ang);
    HOUSES[HOUSES.length - 1].road = road;
  }
}
function buildLandmarks() { buildGasStation(); buildSchool(); buildWaterTower(); }

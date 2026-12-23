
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
function buildWaterTower() {
  const B = TOWN.b, cx = -208, cz = -112, g = terrainHeight(cx, cz), legH = 22, tr = 5.6, th = 7.2, ty = g + legH;
  const legC = C(0x9aa0a0), tankC = C(0xc8ccc8);
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, bx = cx + Math.cos(a) * 5.2, bz = cz + Math.sin(a) * 5.2, tx = cx + Math.cos(a) * 3.6, tz = cz + Math.sin(a) * 3.6;
    segBox('paintedMetal', new THREE.Vector3(bx, drawnHeight(bx, bz) - 0.3, bz), new THREE.Vector3(tx, ty + 0.5, tz), 0.36, 0.36, legC);
    B.concreteV.add(boxGeo(1.2, 0.8, 1.2), bx, drawnHeight(bx, bz) + 0.1, bz, 0, C(0x9a968e)); }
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
    const F = h.F, a0 = F.P(0, 0, setback - R + 0.35), a1 = F.P(h.w / 2 + 2.0, 0, -1); const nR = RAMPS.length, DS = layDrive(a0, a1, true);
    if (DS.slice(0, -2).some((d) => occGet(d.x, d.z) === 2)) { RAMPS.length = nR; HOUSES[HOUSES.length - 1].road = road; continue; }
    for (const d of DS) occDisk(d.x, d.z, 2, 4);
    DRIVEWAYS.push(DS); if (r() < 0.6) { const cp = F.P(h.w / 2 + 2.0, 0, 1.5); placeCar(r() < 0.4 ? 'truck' : 'sedan', cp.x, cp.z, ang + Math.PI * 0.85, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0], { slope: true }); }
    const mp = F.P(-1.8, 0, setback - R - 1.0); mailbox(mp.x, mp.z, ang);
    HOUSES[HOUSES.length - 1].road = road;
  }
}
function buildLandmarks() { buildGasStation(); buildSchool(); buildWaterTower(); }

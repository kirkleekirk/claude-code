
// =====================================================================================
// WORLD — landmarks between the streets: Olsen's gas, the union school and ball field,
// cul-de-sac houses (the water tower is in 05r_mill.js)
// =====================================================================================
function padTop(cx, cz, w, d) { let mx = -1e9; for (let u = -w / 2; u <= w / 2; u += 1.5) for (let t = -d / 2; t <= d / 2; t += 1.5) mx = Math.max(mx, terrainHeight(cx + u, cz + t)); return mx + 0.06; }
function flatPad(B, cx, cz, w, d, ang, color, y) { // slab whose top is at y and whose skirt reaches the lowest ground under it
  let mn = 1e9; for (let u = -w / 2; u <= w / 2; u += 1.5) for (let t = -d / 2; t <= d / 2; t += 1.5) mn = Math.min(mn, terrainHeight(cx + u, cz + t));
  const th = Math.max(0.3, y - mn + 0.3); B.add(boxGeo(w, th, d, 3), cx, y - th / 2, cz, ang, color);
  PLATFORMS.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y });
}
// houses arranged around a cul-de-sac bulb, all facing its centre
function placeHousesAroundBulb(road, seed) {
  const r = mulberry32(seed), e = road.S[road.S.length - 1], R = road.spec.bulb, base = Math.atan2(e.tx, e.tz);
  for (const da of [-1.25, -0.45, 0.45, 1.25]) {
    const a = base + da, dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), setback = R + 8 + r() * 3;
    const hx = e.x + dir.x * setback, hz = e.z + dir.z * setback, ang = Math.atan2(-dir.x, -dir.z);
    const plan = planHouse(r), lzc = (2.6 - plan.d) / 2, c = new THREE.Vector3(hx - dir.x * lzc, 0, hz - dir.z * lzc); if (occRectMax(c.x, c.z, plan.w + 2.4, plan.d + 4.8, ang) > 0) continue;
    const h = buildHouse(hx, hz, ang, r, plan); if (!h) continue; occRect(c.x, c.z, h.w + 2.4, h.d + 4.8, ang, 2);
    const F = h.F, a0 = F.P(0, 0, setback - R + 0.35), a1 = F.P(h.w / 2 + 2.0, 0, -1); const nR = RAMPS.length, DS = layDrive(a0, a1, true);
    if (DS.slice(0, -2).some((d) => occGet(d.x, d.z) === 2)) { RAMPS.length = nR; RAMPS.grid = null; HOUSES[HOUSES.length - 1].road = road; continue; }
    for (const d of DS) occDisk(d.x, d.z, 2, 4);
    DRIVEWAYS.push(DS); if (r() < 0.6) { const cp = F.P(h.w / 2 + 2.0, 0, 1.5); placeCar(r() < 0.4 ? 'truck' : 'sedan', cp.x, cp.z, ang + Math.PI * 0.85, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0], { slope: true }); }
    const mp = F.P(-1.8, 0, setback - R - 1.0); mailbox(mp.x, mp.z, ang);
    HOUSES[HOUSES.length - 1].road = road;
  }
}
function buildLandmarks() { buildGasStation(); buildSchool(); buildWaterTower(); }

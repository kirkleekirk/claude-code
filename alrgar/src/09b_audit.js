
// =====================================================================================
// AUDIT — geometric sanity checks over the whole town (test mode only)
// =====================================================================================
const POLES = [], PARKED = [], SIGNPOSTS = [];
function houseOBB(h, pad = 0) {
  const s = Math.sin(h.ang), c = Math.cos(h.ang), lzc = (2.6 - h.d) / 2;
  return { cx: h.x + s * lzc, cz: h.z + c * lzc, ax: [c, -s], az: [s, c], hw: h.w / 2 + pad, hd: (h.d + 2.6) / 2 + pad, h };
}
function boxOBB(cx, cz, ang, w, d, pad = 0) { const s = Math.sin(ang), c = Math.cos(ang); return { cx, cz, ax: [c, -s], az: [s, c], hw: w / 2 + pad, hd: d / 2 + pad }; }
function inOBB(b, x, z) { const dx = x - b.cx, dz = z - b.cz; return Math.abs(dx * b.ax[0] + dz * b.ax[1]) <= b.hw && Math.abs(dx * b.az[0] + dz * b.az[1]) <= b.hd; }
function obbCorners(b) { const o = []; for (const [su, st] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.push([b.cx + b.ax[0] * su * b.hw + b.az[0] * st * b.hd, b.cz + b.ax[1] * su * b.hw + b.az[1] * st * b.hd]); return o; }
function obbOverlap(a, b) {
  for (const B of [a, b]) for (const ax of [B.ax, B.az]) {
    const pa = obbCorners(a).map((p) => p[0] * ax[0] + p[1] * ax[1]), pb = obbCorners(b).map((p) => p[0] * ax[0] + p[1] * ax[1]);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}
function meshHeightDetail(x, z) { // the detail terrain grid as the GPU draws it (3 m cells, PlaneGeometry triangle split)
  const size = 1260, seg = 420, x0 = -120 - size / 2, z0 = -70 - size / 2, cs = size / seg;
  const fx = (x - x0) / cs, fz = (z - z0) / cs, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
  const H = (i, j) => terrainHeight(x0 + i * cs, z0 + j * cs);
  if (u + v <= 1) { const h00 = H(ix, iz); return h00 + (H(ix + 1, iz) - h00) * u + (H(ix, iz + 1) - h00) * v; }
  const h11 = H(ix + 1, iz + 1); return h11 + (H(ix, iz + 1) - h11) * (1 - u) + (H(ix + 1, iz) - h11) * (1 - v);
}
function runAudit() {
  const R = { houseHouse: [], houseRoad: [], houseWater: [], houseStilts: [], yardTree: [], forestTree: 0, forestSamples: [], pole: [], car: [], carFloat: [], collRoad: [], roadTerrain: [], drive: [], shrub: [], sign: [], site: [] };
  const HB = HOUSES.map((h) => houseOBB(h));
  // spatial hash of house boxes
  const hash = new Map(), key = (i, j) => i * 100003 + j, cs = 24;
  HB.forEach((b, k) => { const r = Math.hypot(b.hw, b.hd) + 2; for (let i = Math.floor((b.cx - r) / cs); i <= Math.floor((b.cx + r) / cs); i++) for (let j = Math.floor((b.cz - r) / cs); j <= Math.floor((b.cz + r) / cs); j++) { const kk = key(i, j); if (!hash.has(kk)) hash.set(kk, []); hash.get(kk).push(k); } });
  const housesNear = (x, z) => hash.get(key(Math.floor(x / cs), Math.floor(z / cs))) || [];
  const inHouse = (x, z, pad = 0) => { for (const k of housesNear(x, z)) { const b = pad ? houseOBB(HOUSES[k], pad) : HB[k]; if (inOBB(b, x, z)) return k; } return -1; };
  const rd = (x, z) => { const n = nearestRoad(x, z); return n ? n.d - n.half : 1e9; };
  const mainSt = (x, z) => Math.abs(x) < 6.2 && z > -201 && z < 201;
  // houses
  for (let a = 0; a < HB.length; a++) {
    for (let b = a + 1; b < HB.length; b++) { if (Math.hypot(HB[a].cx - HB[b].cx, HB[a].cz - HB[b].cz) > 40) continue; if (obbOverlap(HB[a], HB[b])) R.houseHouse.push([a, b, Math.round(HB[a].cx), Math.round(HB[a].cz)]); }
    const b = HB[a]; let minRd = 1e9, minG = 1e9, maxG = -1e9;
    for (let u = -b.hw; u <= b.hw; u += 1) for (let t = -b.hd; t <= b.hd; t += 1) { const x = b.cx + b.ax[0] * u + b.az[0] * t, z = b.cz + b.ax[1] * u + b.az[1] * t; minRd = Math.min(minRd, mainSt(x, z) ? -1 : rd(x, z)); const g = terrainHeight(x, z); minG = Math.min(minG, g); maxG = Math.max(maxG, g); }
    if (minRd < 0.5) R.houseRoad.push([a, Math.round(b.cx), Math.round(b.cz), +minRd.toFixed(2)]);
    if (b.cx > shoreX(b.cz) - 14) R.houseWater.push([a, Math.round(b.cx), Math.round(b.cz)]);
    if (HOUSES[a].floorY - minG > 2.4) R.houseStilts.push([a, Math.round(b.cx), Math.round(b.cz), +(HOUSES[a].floorY - minG).toFixed(1)]);
  }
  // yard trees and shrubs
  YARD_TREES.forEach((t, i) => { const k = inHouse(t.x, t.z, 1.2); const d = rd(t.x, t.z); if (k >= 0 || d < 1.0 || mainSt(t.x, t.z)) R.yardTree.push([i, Math.round(t.x), Math.round(t.z), k, +d.toFixed(1)]); });
  SHRUBS.forEach((t, i) => { let k = -1; for (const kk of housesNear(t.x, t.z)) { const h = HOUSES[kk], s = Math.sin(h.ang), c = Math.cos(h.ang); if (inOBB({ cx: h.x - s * h.d / 2, cz: h.z - c * h.d / 2, ax: [c, -s], az: [s, c], hw: h.w / 2, hd: h.d / 2 }, t.x, t.z)) k = kk; } const d = rd(t.x, t.z); if (k >= 0 || d < 0.6) R.shrub.push([i, Math.round(t.x), Math.round(t.z), k, +d.toFixed(1)]); });
  // forest
  for (const t of FOREST.list) { const k = inHouse(t.x, t.z, 2.5); const d = rd(t.x, t.z); if (k >= 0 || d < 1.5 || mainSt(t.x, t.z)) { R.forestTree++; if (R.forestSamples.length < 30) R.forestSamples.push([Math.round(t.x), Math.round(t.z), k, +d.toFixed(1)]); } }
  // oriented building sites (the motel): nothing may grow, stand or be built on them but their own parts
  for (const s of SITES) { const chk = (list, name) => list.forEach((t, i) => { if (inObb(s, t.x, t.z, 0.8)) R.site.push([name, i, Math.round(t.x), Math.round(t.z)]); });
    chk(FOREST.list, 'forest'); chk(YARD_TREES, 'yardTree'); chk(SHRUBS, 'shrub'); chk(POLES, 'pole'); chk(SIGNPOSTS, 'sign');
    HOUSES.forEach((h, i) => { if (inObb(s, h.x, h.z, 7)) R.site.push(['house', i, Math.round(h.x), Math.round(h.z)]); }); }
  // poles, signs, parked cars
  POLES.forEach((p, i) => { const d = mainSt(p.x, p.z) ? -1 : rd(p.x, p.z); const k = inHouse(p.x, p.z, 0.3); if (d < 0.25 || k >= 0) R.pole.push([i, Math.round(p.x), Math.round(p.z), +d.toFixed(2), k]); });
  SIGNPOSTS.forEach((p, i) => { const d = rd(p.x, p.z); const k = inHouse(p.x, p.z, 0.3); if (d < 0.3 || k >= 0) R.sign.push([i, Math.round(p.x), Math.round(p.z), +d.toFixed(2), k]); });
  const CB = PARKED.map((c) => boxOBB(c.x, c.z, c.ry, c.type === 'truck' ? 2.0 : 1.9, c.type === 'truck' ? 5.4 : 5.3));
  CB.forEach((b, i) => {
    for (const [x, z] of obbCorners(b)) { const k = inHouse(x, z); if (k >= 0) { R.car.push([i, 'house', Math.round(b.cx), Math.round(b.cz), k]); break; } }
    for (let j = i + 1; j < CB.length; j++) if (Math.hypot(CB[j].cx - b.cx, CB[j].cz - b.cz) < 7 && obbOverlap(b, CB[j])) R.car.push([i, 'car', Math.round(b.cx), Math.round(b.cz), j]);
    const P = PARKED[i]; let worst = 0; for (const [x, z] of obbCorners(b)) { const dx = x - P.x, dz = z - P.z, a = dx * Math.sin(P.ry) + dz * Math.cos(P.ry), bb = dx * Math.cos(P.ry) - dz * Math.sin(P.ry); const g = groundHeight(x, z); worst = Math.max(worst, Math.abs(g - (P.y + a * P.sa + bb * P.sb))); }
    if (worst > 0.3) R.carFloat.push([i, Math.round(b.cx), Math.round(b.cz), +worst.toFixed(2)]);
  });
  // downtown and landmark buildings over the new roads
  COLLIDERS.forEach((c, i) => { if ((c.x1 - c.x0) * (c.z1 - c.z0) < 6 || c.onRoad) return; for (let x = c.x0 + 0.5; x < c.x1; x += 1.5) for (let z = c.z0 + 0.5; z < c.z1; z += 1.5) { if (rd(x, z) < -0.3) { R.collRoad.push([i, Math.round((c.x0 + c.x1) / 2), Math.round((c.z0 + c.z1) / 2)]); return; } } });
  // driveways crossing houses
  DRIVEWAYS.forEach((DS, i) => { for (const q of DS) { const k = inHouse(q.x, q.z, 0.2); if (k >= 0) { R.drive.push([i, Math.round(q.x), Math.round(q.z), k]); break; } } });
  // terrain poking through road surfaces (as the GPU draws the 3 m grid)
  for (const r of ROADS) { let bad = 0, worst = 0, at = null;
    for (const q of r.S) for (const lat of [-0.95, -0.5, 0, 0.5, 0.95]) { const x = q.x - q.tz * lat * r.spec.half, z = q.z + q.tx * lat * r.spec.half; if (Math.abs(x + 120) > 625 || Math.abs(z + 70) > 625) continue; const over = meshHeightDetail(x, z) - (q.y + 0.05); if (over > -0.02) { bad++; if (over > worst) { worst = over; at = [Math.round(x), Math.round(z)]; } } }
    if (bad) R.roadTerrain.push([r.spec.id, bad, +worst.toFixed(2), at]); }
  const counts = {}; for (const k of Object.keys(R)) counts[k] = Array.isArray(R[k]) ? R[k].length : R[k];
  return { counts, R, totals: { houses: HOUSES.length, yard: YARD_TREES.length, shrubs: SHRUBS.length, forest: FOREST.list.length, poles: POLES.length, cars: PARKED.length, colliders: COLLIDERS.length, signs: SIGNPOSTS.length } };
}

function surveyViews(step = 70, side = false, only = null) { // eye-level cameras along every street (or just the ones named)
  const V = [];
  for (const r of ROADS) { if (only && !only.includes(r.spec.id)) continue; let k = 0;
    for (let s = 15; s < r.len - 10; s += step, k++) {
      const i = Math.min(r.S.length - 1, Math.round(s / 2)), q = r.S[i], dir = k % 2 ? -1 : 1, dx = q.tx * dir, dz = q.tz * dir;
      const x = q.x - dz * 1.8, z = q.z + dx * 1.8, y = groundHeight(x, z) + 1.7;
      let yaw = Math.atan2(-dx, -dz); if (side) yaw += (k % 2 ? 1 : -1) * 1.0;
      V.push([+x.toFixed(1), +y.toFixed(2), +z.toFixed(1), +yaw.toFixed(3), -0.04, r.spec.id + ' ' + Math.round(s)]);
    } }
  return V;
}


// =====================================================================================
// WORLD — the harbor (Ashgrove Cannery, marina, boats) and Pioneer Cemetery
// =====================================================================================
const BOATS = [];
function pilings(B, x, z, top, r = 0.22) { const b = WORLD.waterLevel - 3; B.wood.add(cylGeo(r, r * 1.1, top - b, 7, 1.2), x, (top + b) / 2, z, 0, C(0x4a3e32)); }
function segBox(bucket, a, b, t, h, color) { // thin box from a to b (Vector3), cross-section t x h
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); const g = boxGeo(t, h, len, 1);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d, UP); m.setPosition(a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2);
  TOWN.b[bucket].addMatrix(g, m, color);
}
function buildCannery() {
  const B = TOWN.b, zc = -22, L = 46, W = 26, deckY = 0.4, H = 9.5;
  const x0 = shoreX(zc) - 2, xc = x0 + L / 2;
  // pier deck on pilings over the beach and the water
  B.wood.add(boxGeo(L + 12, 0.35, W + 10, 2), xc + 4, deckY, zc, 0, C(0x6a5e50));
  for (let x = x0 - 2; x <= x0 + L + 10; x += 4) for (let z = zc - W / 2 - 4; z <= zc + W / 2 + 4; z += 4) { const g = terrainHeight(x, z); if (g < deckY - 0.3) pilings(B, x, z, deckY - 0.1); }
  // main shed: ridge runs east-west, board-and-batten siding, rusted roof
  const F = new Frame(xc, deckY + 0.18, zc, Math.PI / 2);
  const wallC = C(0xb8b2a6), rc = C(0x8a5a3a), trimC = C(0xe0dcd0);
  F.box('siding', 0, H / 2, 0, W, H, L, wallC, 2.4);
  const rise = 4.2, half = W / 2 + 0.6, ang = Math.atan2(rise, W / 2);
  for (const sg of [-1, 1]) F.box('roof', sg * half / 2, H + rise / 2, 0, half / Math.cos(ang), 0.16, L + 1.2, rc, 3, 0, 0, sg * -ang);
  for (const zz of [L / 2 - 0.05, -L / 2 + 0.05]) F.add('siding', triPrism(W, rise, 0.12, 2.4), 0, H, zz, wallC);
  // big doors at both ends, a row of windows down each side, monitor roof
  for (const end of [1, -1]) for (const xx of [-7, 0, 7]) { F.box('wood', xx, 2.4, end * (L / 2 + 0.06), 4.2, 4.6, 0.1, C(0x6a3a2a), 1); F.box('trim', xx, 4.85, end * (L / 2 + 0.1), 4.6, 0.2, 0.14, trimC, 1); }
  for (let k = -3; k <= 3; k++) { TOWN.glass.add(F.P(-W / 2 - 0.01, 6.4, k * 5.6), F.D(-1, 0, 0), 1.6, 1.4, 4, 4, k % 2 ? 4 : 0); TOWN.glass.add(F.P(W / 2 + 0.01, 6.4, k * 5.6), F.D(1, 0, 0), 1.6, 1.4, 4, 4, 0); }
  F.box('siding', 0, H + rise + 0.7, 0, 3.2, 1.4, L * 0.6, wallC, 2.4); F.box('roof', 0, H + rise + 1.5, 0, 4.2, 0.12, L * 0.62, rc, 3);
  // sign on the town end, under the gable
  const sF = new Frame(xc - L / 2 - 0.25, deckY + 0.18, zc, -Math.PI / 2);
  for (const lx of [-4.5, 4.5]) { sF.box('metal', lx, H + 0.15, 0.5, 0.08, 0.08, 1.0, C(0x3a3a36), 1); sF.box('metal', lx, H + 0.05, 1.0, 0.5, 0.25, 0.35, C(0x3a4a3a), 1); sF.box('emissive', lx, H - 0.08, 1.0, 0.36, 0.03, 0.24, C(0xffffff), 1);
    addAnchor({ pos: sF.P(lx, H - 0.15, 1.1), dir: sF.D(0, -0.9, -0.6).normalize(), color: new THREE.Color(1.0, 0.82, 0.55), power: 70, angle: 0.8, penumbra: 0.7, distance: 12, glow: 0.035, kind: 'goose', group: 'street' }); }
  sF.sign(0, H - 1.3, 0.05, 13.5, 1.7, signUV('ASHGROVE CANNERY', 'block', 13.5 / 1.7, '#e8e0cc', '#7a2218', 'SALMON  ·  CRAB  ·  SINCE 1889'));
  // stack, conveyor, crane, lamps
  B.metal.add(cylGeo(0.55, 0.65, 16, 12), xc + 8, deckY + 14, zc + 6, 0, C(0x5a4a42));
  B.metal.add(boxGeo(14, 0.5, 1.2), xc + L / 2 + 5, deckY + 3, zc - 6, 0, C(0x6a6a66), 0, 0, -0.18);
  B.paintedMetal.add(cylGeo(0.25, 0.3, 7, 8), xc + L / 2 + 7, deckY + 3.5, zc + 9, 0, C(0x8a6a2a));
  segBox('paintedMetal', new THREE.Vector3(xc + L / 2 + 7, deckY + 6.8, zc + 9), new THREE.Vector3(xc + L / 2 + 15, deckY + 9.5, zc + 9), 0.3, 0.3, C(0x8a6a2a));
  for (const [dx, dz] of [[-L / 2 - 2, -W / 2 - 3], [-L / 2 - 2, W / 2 + 3], [L / 2 + 6, -W / 2 - 3], [L / 2 + 6, W / 2 + 3]]) {
    B.wood.add(cylGeo(0.13, 0.16, 8, 8), xc + dx, deckY + 4, zc + dz, 0, C(0x5a4a3a));
    B.metal.add(boxGeo(0.7, 0.2, 0.34), xc + dx + 0.6, deckY + 8, zc + dz, 0, C(0x8d9094)); B.emissive.add(boxGeo(0.5, 0.05, 0.26), xc + dx + 0.6, deckY + 7.88, zc + dz, 0, C(0xffffff));
    addAnchor({ pos: new THREE.Vector3(xc + dx + 0.6, deckY + 7.8, zc + dz), dir: new THREE.Vector3(0.15, -1, 0).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 420, angle: 1.0, penumbra: 0.6, distance: 34, glow: 0.5, kind: 'sodium', group: 'street' });
  }
  // gravel apron from Front Street, and a ramp down onto the pier
  const ga = new THREE.Vector3(x0 - 15, 0, zc), gb = new THREE.Vector3(x0 - 1, deckY + 0.18, zc); ga.y = terrainHeight(ga.x, ga.z) + 0.05;
  segBox('wood', ga, gb, 6, 0.25, C(0x6a5e50));
  for (const sg of [-1, 1]) { const o = new THREE.Vector3(0, 1.0, sg * 3); segBox('wood', ga.clone().add(o), gb.clone().add(o), 0.08, 0.08, C(0x5a4a3a)); }
  occRect(xc + 4, zc, L + 16, W + 14, 0, 2); occRect((ga.x + gb.x) / 2, zc, 16, 8, 0, 2);
  COLLIDERS.push({ x0: xc - L / 2, x1: xc + L / 2, z0: zc - W / 2, z1: zc + W / 2 });
  PLATFORMS.push({ x0: x0 - 2, x1: x0 + L + 10, z0: zc - W / 2 - 5, z1: zc + W / 2 + 5, y: deckY + 0.18 });
  CANNERY.pos.set(xc, deckY, zc);
}
const CANNERY = { pos: new THREE.Vector3() };
function boatGeo(len, beam) {
  const hull = new THREE.BoxGeometry(len, 1.6, beam, 10, 2, 4), p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (x / len + 0.5); // 0 stern .. 1 bow
    const bow = smooth(0.62, 1.0, t); z *= (1 - bow * 0.92) * (y < 0 ? 0.62 + (y + 0.8) * 0.3 : 1.0); if (y > 0) y += bow * 0.45; if (t < 0.04) z *= 0.92; p.setXYZ(i, x, y, z); }
  hull.computeVertexNormals(); return hull;
}
function buildMarina() {
  const B = TOWN.b, zc = 118, sx = shoreX(zc), deckY = 0.5, fy = WORLD.waterLevel + 0.5;
  // fixed approach pier from the bluff edge out over the beach
  let xa = sx - 16; while (xa < sx && terrainHeight(xa, zc) > deckY) xa += 0.5;
  const xb = sx + 22;
  B.wood.add(boxGeo(xb - xa, 0.3, 3.2, 2), (xa + xb) / 2, deckY, zc, 0, C(0xa89c88));
  for (let x = xa + 2; x <= xb; x += 4) for (const dz of [-1.5, 1.5]) if (terrainHeight(x, zc + dz) < deckY - 0.3) pilings(B, x, zc + dz, deckY - 0.1, 0.18);
  for (const dz of [-1.55, 1.55]) { segBox('wood', new THREE.Vector3(xa, deckY + 1.0, zc + dz), new THREE.Vector3(xb, deckY + 1.0, zc + dz), 0.08, 0.1, C(0x5a4a3a)); for (let x = xa; x <= xb; x += 2.4) B.wood.add(boxGeo(0.09, 1.0, 0.09), x, deckY + 0.5, zc + dz, 0, C(0x5a4a3a)); }
  PLATFORMS.push({ x0: xa, x1: xb, z0: zc - 1.6, z1: zc + 1.6, y: deckY + 0.15 });
  { const top = new THREE.Vector3(xa - 9, 0, zc); top.y = terrainHeight(top.x, top.z) + 0.1; if (top.y > deckY + 0.4) { const bot = new THREE.Vector3(xa + 0.2, deckY + 0.15, zc); segBox('wood', top, bot, 2.2, 0.2, C(0xa89c88)); for (const sg of [-1.1, 1.1]) segBox('wood', top.clone().add(new THREE.Vector3(0, 0.95, sg)), bot.clone().add(new THREE.Vector3(0, 0.95, sg)), 0.08, 0.08, C(0x5a4a3a)); } }
  // harbor master's shack on a widened pier head
  B.wood.add(boxGeo(8, 0.3, 8, 2), xb - 2, deckY, zc + 5.6, 0, C(0xa89c88));
  for (let x = xb - 5.5; x <= xb + 1.5; x += 3.5) for (const dz of [2.5, 5.6, 9]) pilings(B, x, zc + dz, deckY - 0.1, 0.18);
  const F = new Frame(xb - 2, deckY + 0.15, zc + 7.5, Math.PI);
  F.box('siding', 0, 1.5, 0, 4.2, 3.0, 3.4, C(0x5a7a8a), 2.4); F.box('roof', 0, 3.15, 0, 4.9, 0.14, 4.1, C(0x3a3c3e), 3);
  TOWN.glass.add(F.P(-0.8, 1.7, 1.712), F.n, 1.6, 1.0, 2, 3, 4); F.box('dark', 1.1, 1.05, 1.72, 0.9, 2.0, 0.06, C(0x2a3a4a), 1);
  F.box('emissive', 1.1, 2.4, 1.85, 0.14, 0.2, 0.1, C(0xffffff));
  addAnchor({ pos: F.P(1.1, 2.3, 2.2), color: new THREE.Color(1.0, 0.8, 0.55), power: 45, distance: 12, glow: 0.08, kind: 'porch', group: 'always' });
  // gangway down to the floating docks
  const ga = new THREE.Vector3(xb, deckY + 0.15, zc), gb = new THREE.Vector3(xb + 12, fy + 0.2, zc);
  segBox('metal', ga, gb, 1.3, 0.12, C(0x8a8a86));
  for (const sg of [-0.65, 0.65]) segBox('metal', ga.clone().add(new THREE.Vector3(0, 1.0, sg)), gb.clone().add(new THREE.Vector3(0, 1.0, sg)), 0.05, 0.05, C(0x8a8a86));
  // floating main walk with finger slips both sides
  const x0 = xb + 12, x1 = x0 + 66;
  B.wood.add(boxGeo(x1 - x0, 0.3, 2.6, 2), (x0 + x1) / 2, fy, zc, 0, C(0xb0a490));
  B.paintedMetal.add(boxGeo(x1 - x0, 0.25, 2.5), (x0 + x1) / 2, fy - 0.27, zc, 0, C(0x2a2a28));
  for (let x = x0 + 6; x <= x1 - 3; x += 9) for (const sd of [-1, 1]) {
    B.wood.add(boxGeo(1.2, 0.25, 9, 2), x, fy - 0.02, zc + sd * 5.8, 0, C(0xb0a490));
    B.paintedMetal.add(cylGeo(0.14, 0.14, 4.2, 8), x + 0.4, fy + 0.6, zc + sd * 10.6, 0, C(0x3a3a36));
    B.paintedMetal.add(cylGeo(0.14, 0.14, 4.2, 8), x + 9 - 0.4, fy + 0.6, zc + sd * 1.8, 0, C(0x3a3a36));
  }
  // dock lamps
  for (let x = x0 + 4; x < x1; x += 20) { B.metal.add(cylGeo(0.06, 0.08, 3.6, 6), x, fy + 1.9, zc - 1.1, 0, C(0x3a3a36)); B.emissive.add(boxGeo(0.28, 0.28, 0.28), x, fy + 3.8, zc - 1.1, 0, C(0xffffff));
    addAnchor({ pos: new THREE.Vector3(x, fy + 3.6, zc - 1.1), color: new THREE.Color(1.0, 0.62, 0.3), power: 110, distance: 20, glow: 0.3, kind: 'sodium', group: 'street' }); }
  // boats in the slips
  const r = mulberry32(5511);
  for (let x = x0 + 6; x <= x1 - 9; x += 9) for (const sd of [-1, 1]) {
    if (r() < 0.28) continue;
    const big = r() < 0.4, len = big ? 11 + r() * 3 : 6.5 + r() * 2, beam = big ? 3.8 : 2.5, bx = x + 4.5, bz = zc + sd * (1.3 + 0.4 + len / 2 + 0.4);
    const ang = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.04, hc = C(pick([0xe8e4da, 0x2a4a6a, 0x8a2a22, 0x3a5a4a, 0xd8d0b8, 0xe8e4da]));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(bx, WORLD.waterLevel + 0.45, bz), new THREE.Quaternion().setFromAxisAngle(UP, ang + Math.PI / 2 * sd + Math.PI / 2), ONE);
    addBoat(B, m, len, beam, big, hc, r);
  }
  // a couple of boats on moorings out in the cove, and a skiff pulled up on the beach
  for (const [mx, mz, l, rot] of [[sx + 120, zc - 40, 13, 0.6], [sx + 150, zc + 30, 10, 2.1], [sx + 95, zc + 70, 8, 4.0]]) addBoat(B, new THREE.Matrix4().compose(new THREE.Vector3(mx, WORLD.waterLevel + 0.45, mz), new THREE.Quaternion().setFromAxisAngle(UP, rot), ONE), l, l > 9 ? 3.6 : 2.6, l > 9, C(pick([0xe8e4da, 0x2a4a6a, 0x8a2a22])), r);
  { const bx = sx + 3, bz = zc - 30, m = new THREE.Matrix4().compose(new THREE.Vector3(bx, terrainHeight(bx, bz) + 0.35, bz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 1.2, 0.18)), new THREE.Vector3(0.45, 0.5, 0.55)); B.paintedMetal.addMatrix(boatGeo(9, 3), m, C(0x3a5a4a)); }
  occRect((xa + x1) / 2, zc, x1 - xa + 6, 30, 0, 3);
  MARINA.x0 = x0; MARINA.x1 = x1; MARINA.z = zc;
}
const MARINA = { x0: 0, x1: 0, z: 0 };
function addBoat(B, m, len, beam, big, hc, r) {
  B.paintedMetal.addMatrix(boatGeo(len, beam), m, hc);
  const rub = boxGeo(len * 0.92, 0.1, beam * 1.02); rub.translate(-len * 0.02, 0.78, 0); B.wood.addMatrix(rub, m, C(0x5a4a3a));
  const cab = boxGeo(len * 0.3, big ? 2.0 : 1.2, beam * 0.7); cab.translate(-len * 0.08, big ? 1.8 : 1.3, 0); B.siding.addMatrix(cab, m, C(0xe8e4da));
  const wnd = boxGeo(len * 0.31, 0.42, beam * 0.72); wnd.translate(-len * 0.08, big ? 2.35 : 1.6, 0); B.dark.addMatrix(wnd, m, C(0x15191b));
  if (big) {
    const mast = cylGeo(0.08, 0.1, 8, 6); mast.translate(len * 0.12, 5.0, 0); B.metal.addMatrix(mast, m, C(0xb8b8b0));
    const boom = cylGeo(0.06, 0.06, 5.5, 6); boom.rotateZ(1.0); boom.translate(-len * 0.22, 3.9, 0); B.metal.addMatrix(boom, m, C(0xb8b8b0));
    const p = new THREE.Vector3(len * 0.12, 9.1, 0).applyMatrix4(m);
    addAnchor({ pos: p, color: new THREE.Color(1, 0.95, 0.85), power: 10, distance: 8, glow: 0.12, kind: 'mast', group: 'always' });
    const bulb = boxGeo(0.12, 0.12, 0.12); bulb.translate(len * 0.12, 9.05, 0); B.emissive.addMatrix(bulb, m, C(0xffffff));
  }
  BOATS.push({ m: m.clone(), len });
}
// ---------- Pioneer Cemetery (end of Spruce Lane) ----------
function buildCemetery() {
  const road = ROADS.find((r) => r.spec.id === 'spruce'), e = road.S[road.S.length - 1];
  const ang = Math.atan2(e.tx, e.tz), cx = e.x + e.tx * 26, cz = e.z + e.tz * 26; // beyond the end of the lane
  const W = 52, D = 40, B = TOWN.b, r = mulberry32(1885);
  const F = new Frame(cx, 0, cz, ang + Math.PI);
  const yAt = (lx, lz) => { const p = F.P(lx, 0, lz); return terrainHeight(p.x, p.z); };
  // wrought-iron fence with a gate facing the lane
  const fenceC = C(0x1a1c1c);
  const run = (ax, az, bx, bz, gate) => { const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.2);
    for (let i = 0; i <= n; i++) { const t = i / n, lx = lerp(ax, bx, t), lz = lerp(az, bz, t); if (gate && Math.abs(lx) < 2.2) continue; const y = yAt(lx, lz); const p = F.P(lx, 0, lz); B.metal.add(boxGeo(0.025, 1.6, 0.025), p.x, y + 0.75, p.z, 0, fenceC); B.metal.add(cylGeo(0.0, 0.035, 0.12, 4), p.x, y + 1.6, p.z, 0, fenceC); }
    const ns = Math.ceil(len / 2.5);
    for (let k = 0; k < ns; k++) { const t0 = k / ns, t1 = (k + 1) / ns, l0x = lerp(ax, bx, t0), l0z = lerp(az, bz, t0), l1x = lerp(ax, bx, t1), l1z = lerp(az, bz, t1);
      if (gate && Math.max(Math.abs(l0x), Math.abs(l1x)) < 2.2 + 2.5 && Math.min(Math.abs(l0x), Math.abs(l1x)) < 2.2) continue;
      const pa = F.P(l0x, 0, l0z), pb = F.P(l1x, 0, l1z); pa.y = yAt(l0x, l0z); pb.y = yAt(l1x, l1z);
      for (const hy of [0.3, 1.4]) segBox('metal', pa.clone().setY(pa.y + hy), pb.clone().setY(pb.y + hy), 0.04, 0.04, fenceC); } };
  run(-W / 2, D / 2, W / 2, D / 2, true); run(-W / 2, -D / 2, W / 2, -D / 2, false); run(-W / 2, -D / 2, -W / 2, D / 2, false); run(W / 2, -D / 2, W / 2, D / 2, false);
  // gate arch with name
  for (const sx of [-2.3, 2.3]) { const p = F.P(sx, 0, D / 2); B.brick.add(boxGeo(0.6, 2.6, 0.6, 1), p.x, yAt(sx, D / 2) + 1.3, p.z, 0, C(0xb0a89a)); }
  { const p = F.P(0, 0, D / 2); B.metal.add(boxGeo(5.0, 0.08, 0.08), p.x, yAt(0, D / 2) + 3.6, p.z, ang + Math.PI, fenceC);
    const sm = new THREE.Matrix4().compose(new THREE.Vector3(p.x, yAt(0, D / 2) + 3.2, p.z), new THREE.Quaternion().setFromAxisAngle(UP, ang + Math.PI), ONE);
    const uv = signUV('PIONEER CEMETERY', 'serif', 4.4 / 0.55, '#1a1c1c', '#c8c0b0', 'EST. 1885');
    TOWN.b.signs.addMatrix(quadGeo(4.4, 0.55, 1, uv[0], uv[1], uv[2], uv[3]), sm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05)), _white);
    TOWN.b.signs.addMatrix(quadGeo(4.4, 0.55, 1, uv[0], uv[1], uv[2], uv[3]), sm.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05)), _white); }
  { // grass with patches of moss and dry straw (vertex colours), UVs in metres so the ground texture isn't stretched across the whole yard
    const gp = new THREE.PlaneGeometry(W - 1, D - 1, 26, 20); gp.rotateX(-Math.PI / 2); const pp = gp.attributes.position, uu = gp.attributes.uv, n = pp.count, ca = new Float32Array(n * 3), cc = new THREE.Color(), c2 = new THREE.Color(), c3 = new THREE.Color();
    for (let i = 0; i < n; i++) { const lx = pp.getX(i), lz = pp.getZ(i); pp.setY(i, yAt(lx, lz) + 0.05); uu.setXY(i, lx / 6, lz / 6);
      const w = F.P(lx, 0, lz), t = fbm(w.x * 0.06, w.z * 0.06, 3, 31), t2 = fbm(w.x * 0.17 + 9, w.z * 0.17, 2, 32);
      cc.setHex(0x5c7634).lerp(c2.setHex(0x7e7c48), smooth(0.42, 0.72, t)).lerp(c3.setHex(0x44582c), smooth(0.5, 0.8, t2) * 0.7);
      ca[i * 3] = cc.r; ca[i * 3 + 1] = cc.g; ca[i * 3 + 2] = cc.b; }
    gp.setAttribute('color', new THREE.BufferAttribute(ca, 3)); gp.computeVertexNormals(); gp.applyMatrix4(F.m);
    const lawn = new THREE.Mesh(gp, wetMat({ tex: TEX.ground, vcol: true, puddles: 0.1, wetDark: 0.7, wetRough: 0.86, wetReflect: 0.04, normalScale: 0.8, envI: 0.55, polygonOffset: true })); lawn.receiveShadow = true; lawn.layers.set(LAYER_GROUND); scene.add(lawn); CEMETERY.lawn = lawn;
    // the gravel path from the gate to the crypt, pale and worn, with a darker wheel-rut edge
    const pa = new THREE.PlaneGeometry(2.2, D - 2, 1, 16); pa.rotateX(-Math.PI / 2); const p2 = pa.attributes.position, u2 = pa.attributes.uv; for (let i = 0; i < p2.count; i++) { p2.setY(i, yAt(p2.getX(i), p2.getZ(i)) + 0.08); u2.setXY(i, p2.getX(i) / 2.5, p2.getZ(i) / 2.5); } pa.computeVertexNormals(); pa.applyMatrix4(F.m);
    const path = new THREE.Mesh(pa, wetMat({ tex: TEX.gravel, color: 0xb4ac9e, puddles: 0.6, wetDark: 0.6, wetRough: 0.5, wetReflect: 0.2, normalScale: 1.2, polygonOffset: true })); path.receiveShadow = true; path.layers.set(LAYER_GROUND); scene.add(path); }
  { const lp = F.P(3.4, 0, D / 2 + 1.2), ly = terrainHeight(lp.x, lp.z); B.metal.add(cylGeo(0.07, 0.1, 3.6, 8), lp.x, ly + 1.8, lp.z, 0, C(0x1a1c1c)); B.metal.add(boxGeo(0.42, 0.55, 0.42), lp.x, ly + 3.85, lp.z, 0, C(0x1a1c1c)); B.emissive.add(boxGeo(0.3, 0.38, 0.3), lp.x, ly + 3.85, lp.z, 0, C(0xffd8a0));
    addAnchor({ pos: new THREE.Vector3(lp.x, ly + 3.8, lp.z), color: new THREE.Color(1.0, 0.7, 0.4), power: 70, distance: 20, glow: 0.35, kind: 'lantern', group: 'street', flicker: 0.25 }); }
  // headstones in uneven rows, leaning, mossy
  const stoneC = [0x8a8a84, 0x9a968c, 0x6e6e68, 0xb0aca2, 0x5a5e58];
  const r2 = mulberry32(1896), pick2 = (a) => a[Math.floor(r2() * a.length) % a.length], MOUND = new THREE.SphereGeometry(1, 10, 5), MUM = new THREE.SphereGeometry(0.15, 8, 5);
  for (let row = 0; row < 7; row++) for (let k = 0; k < 13; k++) {
    if (r() < 0.22) continue;
    const lx = -W / 2 + 3 + k * 3.7 + (r() - 0.5) * 1.2, lz = -D / 2 + 3.5 + row * 5 + (r() - 0.5) * 1.0; if (Math.abs(lx) < 2.5 && lz > D / 2 - 6) continue;
    const p = F.P(lx, 0, lz), y = yAt(lx, lz), col = C(pick(stoneC)), lean = (r() - 0.5) * 0.22, rot = ang + Math.PI + (r() - 0.5) * 0.15, t = r();
    if (t < 0.55) { const h = 0.7 + r() * 0.6; B.concreteV.add(boxGeo(0.6 + r() * 0.3, h, 0.14, 0.6), p.x, y + h / 2 - 0.1, p.z, rot, col, lean); if (r() < 0.6) B.concreteV.add(cylGeo(0.36, 0.36, 0.14, 12, 0.6), p.x, y + h - 0.1, p.z, rot, col, Math.PI / 2 + lean * 0, lean); }
    else if (t < 0.75) { B.concreteV.add(boxGeo(0.12, 1.2, 0.12, 0.6), p.x, y + 0.5, p.z, rot, col, lean); B.concreteV.add(boxGeo(0.62, 0.12, 0.12, 0.6), p.x, y + 0.75, p.z, rot, col, lean); }
    else if (t < 0.88) { B.concreteV.add(boxGeo(0.5, 0.4, 0.5, 0.6), p.x, y + 0.1, p.z, rot, col); B.concreteV.add(cylGeo(0.05, 0.22, 2.2, 4, 0.6), p.x, y + 1.4, p.z, rot + Math.PI / 4, col); }
    else { B.concreteV.add(boxGeo(0.9, 0.35, 1.9, 0.6), p.x, y + 0.1, p.z, rot, col); }
    if (t < 0.75) { // a low mound of turned earth in front of the stone, and now and then a pot of October mums
      const q = F.P(lx, 0, lz + 1.1), qy = yAt(lx, lz + 1.1), m2 = r2(); B.ground.add(MOUND, q.x, qy + 0.01, q.z, rot, C(m2 < 0.4 ? 0x4a4234 : m2 < 0.75 ? 0x5a4e3c : 0x3a3a2c), 0, 0, 0.34 + r2() * 0.1, 0.07 + r2() * 0.05, 0.85 + r2() * 0.25);
      if (r2() < 0.3) { const fy = qy + 0.1; B.concreteV.add(cylGeo(0.1, 0.07, 0.15, 8, 0.3), q.x, fy, q.z, 0, C(0x8a5a3a)); B.paintedMetal.add(MUM, q.x, fy + 0.15, q.z, 0, C(pick2([0xc87420, 0xd0a830, 0x8a2a30, 0xb8b0a0])), 0, 0, 1, 0.65, 1); }
    }
  }
  // the Ashgrove family crypt at the back
  { const MF = new Frame(F.P(0, 0, -D / 2 + 5).x, yAt(0, -D / 2 + 5) - 0.2, F.P(0, 0, -D / 2 + 5).z, ang + Math.PI);
    MF.box('concreteV', 0, 1.6, -2.5, 5, 3.2, 5, C(0x8e8a80), 2); MF.box('concreteV', 0, 3.35, -2.5, 5.6, 0.3, 5.6, C(0x7e7a70), 2);
    MF.add('concreteV', triPrism(5.4, 1.2, 0.4, 2), 0, 3.5, -0.1, C(0x8e8a80));
    for (const sx of [-1.8, 1.8]) MF.box('concreteV', sx, 1.6, 0.2, 0.5, 3.2, 0.5, C(0x9e9a90), 1);
    MF.box('metal', 0, 1.2, 0.05, 1.4, 2.3, 0.08, C(0x2a3a30), 1);
    MF.sign(0, 3.0, 0.12, 3.0, 0.4, signUV('ASHGROVE', 'serif', 7.5, '#8e8a80', '#2a2824')); }
  YARD_TREES.push({ ...(() => { const p = F.P(W / 2 - 6, 0, -D / 2 + 8); return { x: p.x, z: p.z }; })(), s: 1.35, kind: 0 });
  YARD_TREES.push({ ...(() => { const p = F.P(-W / 2 + 5, 0, 2); return { x: p.x, z: p.z }; })(), s: 1.1, kind: 1 });
  occRect(cx, cz, W + 8, D + 8, ang, 2);
  CEMETERY.center.set(cx, yAt(0, 0), cz); { const a = F.P(-6, 0, D / 2 - 3.5), b = F.P(1, 0, -D / 2 + 5); CEMETERY.inside.set(a.x, terrainHeight(a.x, a.z), a.z); CEMETERY.crypt.set(b.x, terrainHeight(b.x, b.z), b.z); } { const gp = F.P(0, 0, D / 2 + 5); CEMETERY.gate.set(gp.x, terrainHeight(gp.x, gp.z), gp.z); }
}
const CEMETERY = { center: new THREE.Vector3(), gate: new THREE.Vector3(), inside: new THREE.Vector3(), crypt: new THREE.Vector3() };

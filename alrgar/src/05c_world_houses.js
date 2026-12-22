
// =====================================================================================
// WORLD — neighbourhoods: houses, yards, fences, mailboxes, driveways, garages, poles, signs
// =====================================================================================
const HOUSES = [];          // {x,z,ang,w,d,eave:Vector3,chimney:Vector3|null}
const YARD_TREES = [];      // {x,z,s,kind}
const SHRUBS = [];          // {x,z,s}
const SMOKE_SOURCES = [];   // Vector3
const DRIVEWAYS = [];       // sample lists
const HOUSE_PAINTS = [0xe8e4da, 0xdcd3b8, 0xd8c98e, 0x8fa1ad, 0x8e9a7a, 0x8a4033, 0x7a6450, 0xa8bfa8, 0xc9a9a2, 0x6f7f88, 0xb9b2a4, 0x5d6b55];
const ROOF_COLS = [0x3a3c3e, 0x44423e, 0x353a36, 0x4c4440, 0x3e4642, 0x5a4a3e];

function triPrism(w, h, t, tile = 1) { // gable end: triangle in x-y, thickness t along z, centred
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}
function sideWin(F, lx, ly, lz, side, w, h, variant, lit) { // window on a side wall (side = -1 left, +1 right, local x)
  TOWN.glass.add(F.P(lx + side * 0.012, ly, lz), F.D(side, 0, 0), w, h, 3.2, variant, lit);
}
function frameWin(F, x, y, z, w, h, trimC, side = 0) { // trim boxes around a window (front if side=0)
  if (side === 0) {
    F.box('trim', x, y - h / 2 - 0.06, z + 0.04, w + 0.3, 0.09, 0.16, trimC, 1);
    F.box('trim', x, y + h / 2 + 0.07, z + 0.03, w + 0.3, 0.12, 0.1, trimC, 1);
    for (const sg of [-1, 1]) F.box('trim', x + sg * (w / 2 + 0.06), y, z + 0.03, 0.1, h + 0.1, 0.08, trimC, 1);
    F.box('trim', x, y, z + 0.02, w, 0.045, 0.04, trimC, 1);
  } else {
    F.box('trim', x + side * 0.04, y - h / 2 - 0.06, z, 0.16, 0.09, w + 0.3, trimC, 1);
    F.box('trim', x + side * 0.03, y + h / 2 + 0.07, z, 0.1, 0.12, w + 0.3, trimC, 1);
    for (const sg of [-1, 1]) F.box('trim', x + side * 0.03, y, z + sg * (w / 2 + 0.06), 0.08, h + 0.1, 0.1, trimC, 1);
  }
}
function gableRoof(F, w, d, wallH, pitch, ridgeAlongZ, rc, zc, over = 0.45) {
  // returns ridge height above wall top
  if (ridgeAlongZ) { // gable faces the street
    const half = w / 2 + over, rise = (w / 2) * Math.tan(pitch), len = Math.hypot(half, rise * (half / (w / 2)));
    const ang = Math.atan2(rise, w / 2);
    for (const sg of [-1, 1]) F.box('roof', sg * half / 2, wallH + rise / 2 + 0.08 - over * Math.tan(pitch) / 2, zc, half / Math.cos(ang), 0.14, d + over * 2, rc, 3, 0, 0, sg * -ang);
    return rise;
  } else { // ridge parallel to the street
    const half = d / 2 + over, rise = (d / 2) * Math.tan(pitch);
    const ang = Math.atan2(rise, d / 2);
    for (const sg of [-1, 1]) F.box('roof', 0, wallH + rise / 2 + 0.08 - over * Math.tan(pitch) / 2, zc + sg * half / 2, w + over * 2, 0.14, half / Math.cos(ang), rc, 3, 0, sg * ang);
    return rise;
  }
}
function planHouse(r) {
  const styles = ['bungalow', 'bungalow', 'farmhouse', 'cottage', 'ranch'];
  const style = styles[Math.floor(r() * styles.length)];
  let w, d, H, pitch, ridgeZ, porch;
  if (style === 'bungalow') { w = 9 + r() * 2.5; d = 10 + r() * 2.5; H = 2.9; pitch = 0.5 + r() * 0.12; ridgeZ = r() < 0.6; porch = 'full'; }
  else if (style === 'farmhouse') { w = 7.6 + r() * 1.6; d = 9 + r() * 2.5; H = 5.7; pitch = 0.72 + r() * 0.1; ridgeZ = false; porch = r() < 0.7 ? 'half' : 'full'; }
  else if (style === 'cottage') { w = 6.6 + r() * 1.4; d = 8 + r() * 2; H = 3.0; pitch = 0.82 + r() * 0.1; ridgeZ = true; porch = 'stoop'; }
  else { w = 13 + r() * 3; d = 8 + r() * 1.2; H = 2.75; pitch = 0.36 + r() * 0.08; ridgeZ = false; porch = r() < 0.5 ? 'half' : 'stoop'; }
  return { style, w, d, H, pitch, ridgeZ, porch, abandoned: r() < 0.06 };
}
function buildHouse(x, z, ang, r, plan = planHouse(r)) {
  const { style, w, d, H, pitch, ridgeZ, porch } = plan;
  // floor level from the ground under the footprint
  const ca = Math.cos(ang), sa = Math.sin(ang);
  let gMin = 1e9, gMax = -1e9;
  for (const [u, t] of [[-w / 2, 2.5], [w / 2, 2.5], [-w / 2, -d], [w / 2, -d], [0, -d / 2]]) { const gx = x + u * ca + t * sa, gz = z - u * sa + t * ca, h = terrainHeight(gx, gz); gMin = Math.min(gMin, h); gMax = Math.max(gMax, h); }
  if (gMax - gMin > 3.2) return null;
  const floorY = gMax + 0.5 + r() * 0.3, found = floorY - gMin + 0.4;
  const F = new Frame(x, floorY, z, ang);
  const AB = plan.abandoned, wallC0 = C(HOUSE_PAINTS[Math.floor(r() * HOUSE_PAINTS.length)]), wallC = AB ? wallC0.clone().lerp(C(0x8a8478), 0.6).multiplyScalar(0.8) : wallC0, trimC = r() < 0.8 ? C(0xece8de) : C(pick([0x3f5a46, 0x5a4636, 0x8a3a30])), rc = C(ROOF_COLS[Math.floor(r() * ROOF_COLS.length)]);
  // foundation and walls
  F.box('concreteV', 0, -found / 2 + 0.05, -d / 2, w + 0.1, found, d + 0.1, C(0xa9a59b), 2);
  F.box('siding', 0, H / 2, -d / 2, w, H, d, wallC, 2.4);
  if (found > 2.0) { // a daylight basement where the lot falls away
    const gAt = (u, t) => { const p = F.P(u, 0, t); return terrainHeight(p.x, p.z) - floorY; };
    for (let u = -w / 2 + 1.3; u <= w / 2 - 1.3; u += 2.6) if (gAt(u, 0.3) < -2.0) TOWN.glass.add(F.P(u, -1.05, 0.06), F.n, 0.9, 0.55, 2, 5, 5);
    for (const sg of [-1, 1]) for (let t = -1.3; t >= -d + 1.3; t -= 2.8) if (gAt(sg * (w / 2 + 0.3), t) < -2.0) TOWN.glass.add(F.P(sg * (w / 2 + 0.06), -1.05, t), F.D(sg, 0, 0), 0.9, 0.55, 2, 5, 5);
  }
  const rise = gableRoof(F, w, d, H, pitch, ridgeZ, rc, -d / 2);
  if (ridgeZ) { for (const zz of [-0.05, -d + 0.05]) F.add('siding', triPrism(w, rise, 0.1, 2.4), 0, H, zz, wallC); }
  else { for (const sg of [-1, 1]) F.add('siding', triPrism(d, rise, 0.1, 2.4), sg * (w / 2 - 0.05), H, -d / 2, wallC, Math.PI / 2); }
  // fascia and corner boards
  for (const sg of [-1, 1]) F.box('trim', sg * (w / 2 + 0.02), H / 2, 0.02, 0.16, H, 0.16, trimC, 1);
  F.box('trim', 0, H - 0.08, 0.05, w + 0.1, 0.16, 0.08, trimC, 1);
  // gutters
  if (!ridgeZ) F.box('metal', 0, H + 0.02, 0.5, w + 0.9, 0.1, 0.12, C(0x9a9c98), 1);
  // door
  const doorX = style === 'ranch' ? -w * 0.18 : (r() < 0.5 ? 0 : (r() < 0.5 ? -1 : 1) * w * 0.2);
  const INS = plan.insomniac, doorC = C(pick([0x3a2a1e, 0x6a2a24, 0x2a3a4a, 0x2f4a36, 0x5a5048]));
  if (INS) { const a = 1.25; F.box('dark', doorX - 0.475 + Math.cos(a) * 0.475, 1.05, -Math.sin(a) * 0.475, 0.95, 2.1, 0.05, doorC, 1, a); TOWN.glass.add(F.P(doorX, 1.05, 0.01), F.n, 0.95, 2.1, 3.0, 5, 4); }
  else F.box('dark', doorX, 1.05, 0.03, 0.95, 2.1, 0.06, doorC, 1);
  F.box('trim', doorX, 2.18, 0.06, 1.25, 0.12, 0.1, trimC, 1); for (const sg of [-1, 1]) F.box('trim', doorX + sg * 0.55, 1.05, 0.05, 0.1, 2.15, 0.08, trimC, 1);
  // front windows
  const lit = AB ? 0 : INS ? 4 : r() < 0.86 ? 5 : 0, v = r() < 0.5 ? 5 : 3;
  const board = (bx, by, bz, bw, bh, side = 0) => side ? F.box('wood', side * (w / 2 + 0.035), by, bz, 0.04, bh + 0.12, bw + 0.12, C(0x8e7e5e), 1) : F.box('wood', bx, by, bz + 0.035, bw + 0.12, bh + 0.12, 0.04, C(0x8e7e5e), 1);
  const fws = []; if (w > 8.5) { fws.push(doorX - 2.3, doorX + 2.3); if (w > 12) fws.push(doorX + 4.6); } else fws.push(doorX < 0 ? 1.9 : -1.9);
  for (const fx of fws) if (Math.abs(fx) < w / 2 - 0.8) { if (AB) board(fx, 1.55, 0.0, 1.15, 1.35); else F.win(fx, 1.55, 0.012, 1.15, 1.35, 3.4, v, lit); frameWin(F, fx, 1.55, 0.0, 1.15, 1.35, trimC); }
  if (style === 'farmhouse') for (const fx of [-w * 0.25, w * 0.25]) { if (AB) board(fx, 4.4, 0.0, 0.95, 1.3); else F.win(fx, 4.4, 0.012, 0.95, 1.3, 3.2, 5, r() < 0.5 ? 5 : 0); frameWin(F, fx, 4.4, 0.0, 0.95, 1.3, trimC); }
  if (ridgeZ && rise > 1.6) { F.win(0, H + rise * 0.38, 0.06, 0.7, 0.85, 2.2, 5, r() < 0.4 ? 5 : 0); frameWin(F, 0, H + rise * 0.38, 0.05, 0.7, 0.85, trimC); }
  // side windows
  for (const side of [-1, 1]) for (let k = 0; k < (d > 10 ? 2 : 1); k++) {
    const zz = -2.2 - k * (d - 4.4); const hgt = style === 'farmhouse' && k === 0 ? 4.4 : 1.55;
    if (AB) board(0, hgt, zz, 1.0, 1.3, side); else sideWin(F, side * w / 2, hgt, zz, side, 1.0, 1.3, 5, INS ? 4 : r() < 0.55 ? 5 : 0); frameWin(F, side * w / 2, hgt, zz, 1.0, 1.3, trimC, side);
  }
  // porch
  const porchC = C(pick([0x8a7a66, 0x6a5a4a, 0x9a8f80])), postC = trimC;
  if (porch === 'full' || porch === 'half') {
    const pw = porch === 'full' ? w : Math.max(3.6, w * 0.5), px = porch === 'full' ? 0 : doorX, pd = 2.3;
    F.box('wood', px, -0.12, pd / 2, pw, 0.16, pd, porchC, 1);
    F.box('concreteV', px, (-found + 0.3) / 2 - 0.1, pd / 2, pw - 0.1, found - 0.5, pd - 0.1, C(0xa9a59b), 2);   // stone-faced porch base, like the house foundation (it used to be a dark wood box that read as a black hole)
    const nposts = Math.max(2, Math.round(pw / 2.6) + 1);
    for (let i = 0; i < nposts; i++) { const xx = px - pw / 2 + 0.15 + (pw - 0.3) * i / (nposts - 1); F.box('trim', xx, 1.25, pd - 0.15, 0.18, 2.5, 0.18, postC, 1); }
    F.box('trim', px, 2.55, pd - 0.15, pw, 0.16, 0.2, postC, 1);
    F.box('roof', px, 2.78, pd / 2 - 0.05, pw + 0.3, 0.1, pd + 0.5, rc, 3, 0, 0.16);
    for (let i = 0; i < nposts - 1; i++) { const xa = px - pw / 2 + 0.15 + (pw - 0.3) * (i + 0.5) / (nposts - 1); if (Math.abs(xa - doorX) > 0.9) F.box('trim', xa, 0.75, pd - 0.15, (pw - 0.3) / (nposts - 1) - 0.2, 0.06, 0.06, postC, 1); }
    stepsDown(F, doorX, pd, -0.04, floorY, 'wood', porchC, 1.5);
  } else {
    const sp = F.P(doorX, 0, 0.7), sg = terrainHeight(sp.x, sp.z) - floorY;
    F.box('concreteV', doorX, (sg - 0.02) / 2 - 0.1, 0.65, 1.6, -0.02 - sg + 0.2, 1.3, C(0xa9a59b), 2);
    stepsDown(F, doorX, 1.3, -0.02, floorY, 'concreteV', C(0xa9a59b), 1.3);
    F.box('roof', doorX, 2.55, 0.5, 1.6, 0.08, 1.1, rc, 3, 0, 0.3);
  }
  // porch light
  const lp = F.P(doorX + 0.75, 2.0, 0.12);
  F.box('metal', doorX + 0.75, 2.0, 0.08, 0.16, 0.24, 0.06, C(0x2a2a28));
  const late = r() < 0.55, on = late ? [17.3 + r() * 1.3, 30.5] : [17.3 + r() * 1.3, 23.6];
  if (!AB && r() < 0.85) { F.box(late ? 'bulb' : 'bulbEve', doorX + 0.75, 2.0, 0.12, 0.12, 0.18, 0.1, C(0xffffff)); addAnchor({ pos: lp.clone().add(F.D(0, -0.1, 0.35)), color: new THREE.Color(1.0, 0.72, 0.42), power: 13, distance: 9, glow: 0.028, kind: 'porch', group: INS ? 'always' : 'porch', flicker: INS ? 0.85 : 0, onRange: on }); }
  // chimney
  let chim = null;
  if (r() < 0.75) {
    const cx = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.9), cz = -d * (0.3 + r() * 0.4), top = H + rise + 0.9;
    F.box('brick', cx, top / 2, cz, 0.7, top, 0.6, C(pick([0xffffff, 0xb0a89a])), 1);
    F.box('concreteV', cx, top + 0.05, cz, 0.8, 0.1, 0.7, C(0x8a8680), 1);
    chim = F.P(cx, top + 0.2, cz); if (lit && !AB && r() < 0.7) SMOKE_SOURCES.push(chim);
  }
  if (AB) { // nobody has lived here for years: a realtor's sign gone grey, the lawn left to the blackberries
    const sp = F.P(w / 2 - 1.0, 0, 6.5), sg = terrainHeight(sp.x, sp.z) - floorY; F.box('wood', w / 2 - 1.0, sg + 0.65, 6.5, 0.08, 1.3, 0.08, C(0x6a5a4a), 1, 0, 0, 0.12);
    F.sign(w / 2 - 0.92, sg + 1.15, 6.55, 0.9, 0.6, signUV('FOR SALE', 'block', 1.5, '#cfc8b8', '#7a2a22', 'HOLLOW SOUND REALTY'));
    for (let i = 0; i < 9; i++) { const p = F.P((r() - 0.5) * (w + 6), 0, 1 + r() * 6), nr = nearestRoad(p.x, p.z); if (!nr || nr.d > nr.half + 1.5) SHRUBS.push({ x: p.x, z: p.z, s: 0.9 + r() * 0.8 }); }
  }
  // shrubs along the foundation
  for (let i = 0; i < 2 + Math.floor(r() * 4); i++) { const xx = (r() - 0.5) * (w - 1), pz = (porch === 'stoop' ? 0.9 : 2.8) + r() * 0.6; const p = F.P(xx, 0, pz); if (Math.abs(xx - doorX) > 1.2) SHRUBS.push({ x: p.x, z: p.z, s: 0.7 + r() * 0.6 }); }
  const eave = F.P(-w / 2 + 0.3, H - 0.2, -0.3);
  HOUSES.push({ x, z, ang, w, d, eave, chimney: chim, floorY, abandoned: AB, doorX, porch, H, style, insomniac: INS });
  const a1 = F.P(-w / 2, 0, 2.6), a2 = F.P(w / 2, 0, -d);
  COLLIDERS.push({ x0: Math.min(a1.x, a2.x), x1: Math.max(a1.x, a2.x), z0: Math.min(a1.z, a2.z), z1: Math.max(a1.z, a2.z) });
  return { F, w, d, doorX, floorY, style, abandoned: AB };
}
function buildGarage(x, z, ang, r, gy) {
  const w = 3.8 + r() * 2.2, d = 5.8 + r() * 1.5, H = 2.6;
  const F = new Frame(x, gy, z, ang), c = C(pick(HOUSE_PAINTS)), rc = C(pick(ROOF_COLS));
  F.box('concreteV', 0, -0.2, -d / 2, w + 0.1, 0.5, d + 0.1, C(0xa9a59b), 2);
  F.box('siding', 0, H / 2, -d / 2, w, H, d, c, 2.4);
  const rise = gableRoof(F, w, d, H, 0.5, true, rc, -d / 2, 0.3);
  for (const zz of [-0.05, -d + 0.05]) F.add('siding', triPrism(w, rise, 0.1, 2.4), 0, H, zz, c);
  F.box('wood', 0, 1.05, 0.04, w - 0.8, 2.1, 0.06, C(pick([0xd8d0c0, 0x8a7a66, 0x6a3a2a])), 1);
  for (let i = 1; i < 4; i++) F.box('trim', 0, i * 0.52, 0.08, w - 0.8, 0.03, 0.02, C(0x3a3530), 1);
  const a1 = F.P(-w / 2, 0, 0.3), a2 = F.P(w / 2, 0, -d);
  COLLIDERS.push({ x0: Math.min(a1.x, a2.x), x1: Math.max(a1.x, a2.x), z0: Math.min(a1.z, a2.z), z1: Math.max(a1.z, a2.z) });
}
// steps from a porch or stoop (local y topY) down to the ground, marching out along local +z from zStart
function stepsDown(F, x, zStart, topY, floorY, bucket, color, width) {
  const gp = F.P(x, 0, zStart + 0.6), gy = terrainHeight(gp.x, gp.z) - floorY, rise = topY - gy;
  if (rise < 0.24) return;
  const n = Math.min(16, Math.round(rise / 0.19)), dr = rise / n;
  for (let i = 0; i < n - 1; i++) { const top = topY - (i + 1) * dr, z = zStart + 0.15 + i * 0.28; const gz = F.P(x, 0, z); const g2 = terrainHeight(gz.x, gz.z) - floorY - 0.1;
    F.box(bucket, x, (top + g2) / 2, z, width, Math.max(0.06, top - g2), 0.3, color, 1); }
}
// fence that follows the ground: posts every ~2.4 m, rails between them, pickets
function fenceRun(F, floorY, x0, x1, z, color, picket = true) {
  const len = x1 - x0; if (len < 0.8) return;
  const gy = (lx) => { const p = F.P(lx, 0, z); return terrainHeight(p.x, p.z) - floorY; };
  const nseg = Math.max(1, Math.round(len / 2.4)), sl = len / nseg;
  for (let k = 0; k <= nseg; k++) { const lx = x0 + k * sl; F.box('wood', lx, gy(lx) + 0.5, z, 0.09, 1.1, 0.09, color, 1); }
  for (let k = 0; k < nseg; k++) {
    const xa = x0 + k * sl, xb = xa + sl, ya = gy(xa), yb = gy(xb), ang = Math.atan2(yb - ya, sl);
    for (const hy of [0.32, 0.78]) F.box('wood', (xa + xb) / 2, (ya + yb) / 2 + hy, z - 0.04, Math.hypot(sl, yb - ya), 0.07, 0.04, color, 1, 0, 0, ang);
    if (picket) for (let x = xa + 0.1; x < xb - 0.05; x += 0.16) { const t = (x - xa) / sl; F.box('wood', x, lerp(ya, yb, t) + 0.5, z + 0.0, 0.08, 1.0, 0.025, color, 1); }
  }
}
function mailbox(x, z, ang) {
  const y = terrainHeight(x, z), F = new Frame(x, y, z, ang);
  F.box('wood', 0, 0.55, 0, 0.09, 1.2, 0.09, C(0x6a5a4a), 1);
  F.box('wood', 0, 1.1, 0, 0.28, 0.04, 0.5, C(0x6a5a4a), 1);
  F.box('paintedMetal', 0, 1.24, 0, 0.22, 0.24, 0.5, C(pick([0x2a2a2a, 0x8a8a86, 0x3a4a6a, 0x8a2a22, 0x2f4a36])), 1);
  F.box('paintedMetal', 0.12, 1.3, -0.1, 0.02, 0.2, 0.05, C(0xb02020), 1);
}
// lay lots along a road: side = +1 (right normal) or -1
function placeHousesAlong(road, side, opts = {}) {
  const r = mulberry32(opts.seed || 1), S = road.S, half = road.spec.half;
  let sNext = opts.start ?? 12, nPlaced = 0;
  for (let i = 0; i < S.length; i++) {
    const q = S[i]; if (q.s < sNext) continue;
    if (q.s > road.len - (opts.endPad ?? 10)) break;
    sNext = q.s + (opts.spacing ?? 17) + r() * 5;
    if (opts.zMin !== undefined && (q.z < opts.zMin || q.z > opts.zMax)) continue;
    if (r() < (opts.skip ?? 0.07)) { HDBG.skip++; continue; }
    const nx = -q.tz * side, nz = q.tx * side;                                  // outward from the road
    const setback = half + 6.8 + r() * 4;
    const ang = Math.atan2(-nx, -nz);                                           // local +z faces the road
    const plan = planHouse(r), hx = q.x + nx * setback, hz = q.z + nz * setback, lzc = (2.6 - plan.d) / 2;
    const tc = { x: hx - nx * lzc, z: hz - nz * lzc };
    if (occRectMax(tc.x, tc.z, plan.w + 2.4, plan.d + 4.8, ang) > 0) { HDBG.occ++; continue; }   // house, porch and steps on free ground
    if (baseHeight(tc.x, tc.z) < 0.2 && tc.x > 100) { HDBG.low++; continue; }
    if (opts.insomniacAt === nPlaced) { plan.insomniac = true; plan.abandoned = false; }
    const h = buildHouse(hx, hz, ang, r, plan); if (!h) { HDBG.slope++; continue; } HDBG.ok++; nPlaced++;
    const F = h.F, dside = h.doorX > 0 ? -1 : 1, dxl = dside * (h.w / 2 + 2.2);  // driveway beside the house (local x)
    const gl = (lx, lz) => { const p = F.P(lx, 0, lz); return terrainHeight(p.x, p.z) - h.floorY; };
    const dz0 = setback - half - 0.3, dz1 = -h.d * 0.55, dcen = F.P(dxl, 0, (dz0 + 3 + dz1) / 2);
    const drive = occRectMax(dcen.x, dcen.z, 3.0, dz0 - 3 - dz1, ang) < 2;
    const gc = F.P(dxl, 0, -h.d - 3 - 3.6), gFree = drive && r() < 0.6 && occRectMax(gc.x, gc.z, 6.4, 7.4, ang) === 0;
    const hc = F.P(0, 0, (2.6 - h.d) / 2); occRect(hc.x, hc.z, h.w + 2.4, h.d + 4.8, ang, 2);
    if (drive) {
      const a = F.P(dxl, 0, dz0), b = F.P(dxl, 0, dz1);
      const dl = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(dl / 2)), DS = [];
      for (let k = 0; k <= n; k++) { const t = k / n, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); DS.push({ x, z, y: terrainHeight(x, z) + 0.02, s: t * dl, tx: -nx, tz: -nz }); }
      DRIVEWAYS.push(DS); occRect(dcen.x, dcen.z, 3.0, dz0 - 3 - dz1, ang, 4);
      if (!h.abandoned && r() < 0.55) { const cp = F.P(dxl, 0, -h.d * 0.15); placeCar(r() < 0.3 ? 'truck' : 'sedan', cp.x, cp.z, ang + (r() < 0.5 ? 0 : Math.PI), CAR_PAINTS[(r() * CAR_PAINTS.length) | 0], { slope: true }); }
      if (gFree) { const gp = F.P(dxl, 0, -h.d - 3); buildGarage(gp.x, gp.z, ang, r, terrainHeight(gp.x, gp.z) + 0.15); occRect(gc.x, gc.z, 6.6, 7.6, ang, 2); }
    }
    // mailbox at the road edge, on the far side of the driveway
    { const mp = F.P(dxl + dside * 2.2, 0, setback - half - 1.0); mailbox(mp.x, mp.z, ang); }
    // picket fence or low rail along the front for some houses, with a gate gap at the walk and none across the driveway
    if (r() < 0.42) { const fz = setback - half - 2.2, fc = C(pick([0xece8de, 0xd8d2c4, 0x9a8a76, 0x6a5a4a])), pk = r() < 0.7;
      const xl = dside < 0 ? dxl + 1.9 : -h.w / 2 - 2.5, xr = dside > 0 ? dxl - 1.9 : h.w / 2 + 2.5;
      fenceRun(F, h.floorY, xl, h.doorX - 0.75, fz, fc, pk); fenceRun(F, h.floorY, h.doorX + 0.75, xr, fz, fc, pk);
      // front walk from the gate to the steps
      const w0 = F.P(h.doorX, 0, fz), w1 = F.P(h.doorX, 0, 2.4); const wl = Math.hypot(w1.x - w0.x, w1.z - w0.z), wn = Math.max(2, Math.ceil(wl / 1.5)), WS = [];
      for (let k = 0; k <= wn; k++) { const t = k / wn, x = lerp(w0.x, w1.x, t), z = lerp(w0.z, w1.z, t); WS.push({ x, z, y: terrainHeight(x, z) + 0.03, s: t * wl, tx: -nx, tz: -nz }); }
      WALKS.push(WS); }
    else { const w0 = F.P(h.doorX, 0, setback - half - 1.6), w1 = F.P(h.doorX, 0, 2.4); const wl = Math.hypot(w1.x - w0.x, w1.z - w0.z), wn = Math.max(2, Math.ceil(wl / 1.5)), WS = [];
      for (let k = 0; k <= wn; k++) { const t = k / wn, x = lerp(w0.x, w1.x, t), z = lerp(w0.z, w1.z, t); WS.push({ x, z, y: terrainHeight(x, z) + 0.03, s: t * wl, tx: -nx, tz: -nz }); }
      if (r() < 0.6) WALKS.push(WS); }
    // yard tree: front corner opposite the driveway, clear of the road, the roof and the neighbours
    if (r() < 0.75) { const tp = F.P(-dside * (h.w / 2 + 4.2 + r() * 1.5), 0, (setback - half) * 0.45);
      if (occDiskFree(tp.x, tp.z, 2.0)) { YARD_TREES.push({ x: tp.x, z: tp.z, s: 0.7 + r() * 0.45, kind: r() < 0.6 ? 0 : 1 }); occDisk(tp.x, tp.z, 1.2, 2); } }
    // backyard tree
    if (r() < 0.5) { const tp = F.P((r() - 0.5) * h.w, 0, -h.d - 6 - r() * 4); if (occDiskFree(tp.x, tp.z, 2.4)) { YARD_TREES.push({ x: tp.x, z: tp.z, s: 0.8 + r() * 0.4, kind: r() < 0.5 ? 0 : 1 }); occDisk(tp.x, tp.z, 1.2, 2); } }
    // clutter: woodpile under a tarp, trash can, a swing set or a boat on a trailer out back
    if (r() < 0.35) { const lx = -dside * (h.w / 2 + 0.7), lz = -h.d * 0.6, g = gl(lx, lz); F.box('wood', lx, g + 0.5, lz, 0.9, 1.1, 2.4, C(0x9a7a58), 1); F.box('awning', lx, g + 1.08, lz, 1.0, 0.04, 1.6, C(pick([0x2a4a7a, 0x3a5a3a, 0x6a6a6a])), 1); }
    if (r() < 0.4) { const lx = dxl + dside * 1.9, lz = -0.6, g = gl(lx, lz); F.add('paintedMetal', cylGeo(0.3, 0.27, 0.95, 10), lx, g + 0.47, lz, C(pick([0x2a3a2a, 0x3a3a3a, 0x5a6a7a]))); }
    if (r() < 0.15) { const lx = (r() - 0.5) * 3, lz = -h.d - 4, g = gl(lx, lz); for (const sx of [-1.6, 1.6]) for (const sz of [-0.6, 0.6]) F.box('metal', lx + sx, g + 1.0, lz + sz * 1.6, 0.05, 2.1, 0.05, C(0x8a8a86), 1, 0, sz * 0.5, 0); F.box('metal', lx, g + 2.05, lz, 3.4, 0.06, 0.06, C(0x8a8a86), 1); }
    HOUSES[HOUSES.length - 1].road = road; HOUSES[HOUSES.length - 1].side = side;
  }
}
const WALKS = []; const HDBG = { skip: 0, occ: 0, low: 0, slope: 0, ok: 0 };
// ---------- poles and wires along residential streets ----------
function buildPoleAt(x, y, z, ang, lamp, dirSign) {
  const F = new Frame(x, y, z, ang), pc = C(0x6a5a4a), h = 10.6; POLES.push({ x, z, y, ang });
  F.add('wood', cylGeo(0.12, 0.17, h, 8, 1.2), 0, h / 2, 0, pc);
  F.box('wood', 0, 9.8, 0, 2.3, 0.11, 0.11, pc, 1);
  for (const dx of [-0.95, 0.95]) F.add('paintedMetal', cylGeo(0.05, 0.06, 0.2, 6), dx, 9.96, 0, C(0x6a8a7a));
  if (lamp) {
    F.add('metal', cylGeo(0.035, 0.035, 2.3, 6), dirSign * 1.1, 8.0, 0, C(0x7a7d80), 0, 0, Math.PI / 2 - dirSign * 0.08);
    F.box('metal', dirSign * 2.35, 7.95, 0, 0.72, 0.18, 0.34, C(0x8d9094), 1);
    F.box('emissive', dirSign * 2.37, 7.84, 0, 0.5, 0.05, 0.26, C(0xffffff), 1);
    addAnchor({ pos: F.P(dirSign * 2.37, 7.76, 0), dir: F.D(dirSign * 0.2, -1, 0).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 460, angle: 1.0, penumbra: 0.55, distance: 38, glow: 0.5, kind: 'sodium', group: 'street' });
  }
  if (Math.random() < 0.3) F.add('paintedMetal', cylGeo(0.26, 0.26, 0.9, 10), 0.32, 8.4, 0, C(0x7a7c78)); // transformer can
  COLLIDERS.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 });
  return { top: [F.P(-0.95, 10.05, 0), F.P(0.95, 10.05, 0)], phone: F.P(0.15, 7.2, 0), drop: F.P(0, 9.0, 0) };
}
function polesAlong(road, side, every = 40, lampEvery = 2) {
  const S = road.S, half = road.spec.half; let prev = null, k = 0, last = -1e9, gap = 1.8; // gap: how far apart two poles may be and still be wired (wider across a building site)
  for (let i = 0; i < S.length; i++) {
    const q = S[i]; if (q.s - last < every) continue;
    if (Math.abs(q.x) < 14 && q.z > -214 && q.z < 214) continue;               // Main Street has its own poles
    const nx = -q.tz * side, nz = q.tx * side, px = q.x + nx * (half + 1.9), pz = q.z + nz * (half + 1.9);
    if (SITES.some((st) => inObb(st, px, pz, 1.2))) { gap = 3.4; continue; }      // not on the motel's lot
    const o = occGet(px, pz); if (o >= 2) continue;                              // not on a house, a driveway or in the water
    const nr = nearestRoad(px, pz); if (nr && nr.road !== road && nr.d < nr.half + 1.0) continue; // not in a crossing road
    last = q.s;
    const ang = Math.atan2(-nz, nx); // local x points away from the road
    const pole = buildPoleAt(px, terrainHeight(px, pz), pz, ang, k % lampEvery === 0, -1);
    if (prev && prev.s > q.s - every * gap) { addWire(prev.p.top[0], pole.top[0], 0.6, 0.011); addWire(prev.p.top[1], pole.top[1], 0.6, 0.011); addWire(prev.p.phone, pole.phone, 0.5, 0.02); }
    for (const hs of HOUSES) { if (hs.drop) continue; const dd = Math.hypot(hs.eave.x - px, hs.eave.z - pz); if (dd < 30) { hs.drop = true; addWire(pole.drop, hs.eave, 0.35, 0.009); } }
    prev = { p: pole, s: q.s }; k++; gap = 1.8;
  }
}
// ---------- street name signs and stop signs ----------
function stopSignUV() {
  const { x0, y0, uv } = atlasCell(SIGNA); const g = SIGNA.g, cw = SIGNA.cw, ch = SIGNA.ch;
  g.save(); g.translate(x0, y0); g.fillStyle = '#7a7c7e'; g.fillRect(0, 0, cw, ch); g.translate(cw / 2, ch / 2);
  const oct = (rad, col) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.closePath(); g.fillStyle = col; g.fill(); };
  oct(ch * 0.5, '#f2f0ea'); oct(ch * 0.45, '#a8191c');
  g.fillStyle = '#f4f2ec'; g.font = `400 ${Math.round(ch * 0.32)}px ${FONT_BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 0, ch * 0.03);
  g.restore(); return { uv, k: ch / cw };
}
function crossRoadAt(r, end) { // the other road that this road's end joins, if any
  const q = end ? r.S[r.S.length - 1] : r.S[0]; let best = null;
  for (const o of ROADS) { if (o === r) continue; for (let i = 0; i < o.S.length; i += 2) { const d = Math.hypot(o.S[i].x - q.x, o.S[i].z - q.z); if (d < o.spec.half + 4 && (!best || d < best.d)) best = { d, road: o }; } }
  if (!best && Math.abs(q.x) < 12 && q.z > -205 && q.z < 205) return { d: 0, road: { spec: { name: 'Main Street', style: 'main' } } };
  return best;
}
function buildStreetSigns() {
  const stop = stopSignUV();
  const blade = (F, name, rot, y) => { const uv = signUV(name.toUpperCase(), 'block', 6.5, '#1f5a3a', '#f0f0ea');
    const m = new THREE.Matrix4().compose(new THREE.Vector3(0, y, 0), new THREE.Quaternion().setFromAxisAngle(UP, rot), ONE);
    for (const fl of [0, Math.PI]) TOWN.b.signs.addMatrix(quadGeo(0.95, 0.16, 1, uv[0], uv[1], uv[2], uv[3]), F.m.clone().multiply(m).multiply(new THREE.Matrix4().makeRotationY(fl)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.013)), _white);
    F.box('metal', 0, y, 0, 0.012, 0.18, 0.012, C(0x8a8e90), 1, rot); };
  for (const r of ROADS) {
    if (!['res', 'front', 'lane', 'rural', 'gravel'].includes(r.spec.style)) continue;
    for (const end of [false, true]) {
      const cr = crossRoadAt(r, end); if (!cr) continue;
      const S = r.S, j = end ? Math.max(0, S.length - 6) : Math.min(5, S.length - 1), q0 = S[j];
      const tx = end ? -q0.tx : q0.tx, tz = end ? -q0.tz : q0.tz;                // pointing away from the junction
      const sx = q0.x + tz * (r.spec.half + 1.7), sz = q0.z - tx * (r.spec.half + 1.7);
      if (occGet(sx, sz) >= 3) continue;
      const F = new Frame(sx, terrainHeight(sx, sz), sz, Math.atan2(tx, tz)); SIGNPOSTS.push({ x: sx, z: sz });
      F.box('metal', 0, 1.5, 0, 0.06, 3.0, 0.06, C(0x8a8e90), 1);
      blade(F, cr.road.spec.name, 0, 3.02); blade(F, r.spec.name, Math.PI / 2, 2.82);
      const minor = !(['main', 'hwy', 'front'].includes(r.spec.style)) && (['main', 'hwy', 'front', 'rural'].includes(cr.road.spec.style) || r.spec.style === 'lane' || r.spec.style === 'gravel');
      if (minor || r.spec.style === 'res') {
        const so = new THREE.CircleGeometry(0.38, 8); so.rotateZ(Math.PI / 8); const p = so.attributes.position, uv = so.attributes.uv;
        for (let i = 0; i < p.count; i++) { const u = 0.5 + p.getX(i) / 0.38 * 0.5 * stop.k, v = 0.5 + p.getY(i) / 0.38 * 0.5; uv.setXY(i, lerp(stop.uv[0], stop.uv[2], u), lerp(stop.uv[1], stop.uv[3], v)); }
        TOWN.b.signs.addMatrix(so, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.2, 0.06)), _white);
        const back = cylGeo(0.385, 0.385, 0.03, 8, 1); back.rotateX(Math.PI / 2); back.rotateZ(Math.PI / 8); F.add('paintedMetal', back, 0, 2.2, 0.03, C(0x8a8e90));
      }
    }
  }
}
// soft "openness" field: yards and lawns thin the forest without hard edges
const OPEN = { x0: -1000, z0: -1000, cs: 8, nx: 250, nz: 225, a: null };
function openMark(x, z, rad, v) {
  if (!OPEN.a) OPEN.a = new Float32Array(OPEN.nx * OPEN.nz);
  const c = OPEN.cs, i0 = Math.floor((x - rad - OPEN.x0) / c), i1 = Math.floor((x + rad - OPEN.x0) / c), j0 = Math.floor((z - rad - OPEN.z0) / c), j1 = Math.floor((z + rad - OPEN.z0) / c);
  for (let j = Math.max(0, j0); j <= Math.min(OPEN.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(OPEN.nx - 1, i1); i++) {
    const cx = OPEN.x0 + (i + 0.5) * c, cz = OPEN.z0 + (j + 0.5) * c, d = Math.hypot(cx - x, cz - z), w = v * (1 - smooth(rad * 0.45, rad, d)); const k = j * OPEN.nx + i; if (w > OPEN.a[k]) OPEN.a[k] = w; }
}
function openAt(x, z) {
  if (!OPEN.a) return 0; const fx = (x - OPEN.x0) / OPEN.cs - 0.5, fz = (z - OPEN.z0) / OPEN.cs - 0.5, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
  const g = (ii, jj) => (ii < 0 || jj < 0 || ii >= OPEN.nx || jj >= OPEN.nz) ? 0 : OPEN.a[jj * OPEN.nx + ii];
  return lerp(lerp(g(i, j), g(i + 1, j), tx), lerp(g(i, j + 1), g(i + 1, j + 1), tx), tz);
}
// ---------- the neighbourhoods ----------
function buildNeighbourhoods() {
  const R = (id) => ROADS.find((r) => r.spec.id === id);
  // west side: Hemlock (both sides), Cedar, the numbered streets, Spruce Lane
  placeHousesAlong(R('hemlock'), 1, { seed: 11, zMin: -215, zMax: 260 });
  placeHousesAlong(R('hemlock'), -1, { seed: 12, zMin: -215, zMax: 260 });
  placeHousesAlong(R('cedar'), -1, { seed: 13, zMin: -205, zMax: 260, insomniacAt: 6 });
  placeHousesAlong(R('cedar'), 1, { seed: 14, zMin: -205, zMax: 260, skip: 0.4 });
  for (const [id, sd] of [['west1', 21], ['west2', 22], ['west3', 23], ['west4', 24], ['west5', 25]]) { placeHousesAlong(R(id), 1, { seed: sd, start: 18, spacing: 16 }); placeHousesAlong(R(id), -1, { seed: sd + 50, start: 18, spacing: 16 }); }
  placeHousesAlong(R('spruce'), 1, { seed: 31, start: 14, spacing: 27 }); placeHousesAlong(R('spruce'), -1, { seed: 32, start: 24, spacing: 30 });
  placeHousesAlong(R('alder'), 1, { seed: 33, start: 14, spacing: 20, endPad: 14 }); placeHousesAlong(R('alder'), -1, { seed: 34, start: 14, spacing: 20, endPad: 14 }); placeHousesAroundBulb(R('alder'), 35);
  placeHousesAlong(R('ridge'), 1, { seed: 36, start: 30, spacing: 45, skip: 0.3 }); placeHousesAlong(R('ridge'), -1, { seed: 37, start: 50, spacing: 55, skip: 0.4 });
  // east side: Water Street, the numbered streets, the land side of Front Street, Harbor Road
  placeHousesAlong(R('water'), 1, { seed: 41, zMin: -225, zMax: 260 }); placeHousesAlong(R('water'), -1, { seed: 42, zMin: -225, zMax: 260 });
  placeHousesAlong(R('sandpiper'), 1, { seed: 56, start: 10, spacing: 19 }); placeHousesAlong(R('sandpiper'), -1, { seed: 57, start: 10, spacing: 19 });
  for (const [id, sd] of [['east1', 51], ['east2', 52], ['east3', 53], ['east4', 54], ['east5', 55]]) { placeHousesAlong(R(id), 1, { seed: sd, start: 18, spacing: 16 }); placeHousesAlong(R(id), -1, { seed: sd + 50, start: 18, spacing: 16 }); }
  placeHousesAlong(R('front'), -1, { seed: 61, zMin: -440, zMax: 260, skip: 0.18 });
  placeHousesAlong(R('front'), 1, { seed: 62, zMin: -440, zMax: 260, skip: 0.55 });
  placeHousesAlong(R('harbor'), 1, { seed: 71, start: 26 }); placeHousesAlong(R('harbor'), -1, { seed: 72, start: 20 });
  placeHousesAlong(R('loop'), 1, { seed: 81, start: 60, spacing: 70, skip: 0.35 }); placeHousesAlong(R('loop'), -1, { seed: 82, start: 90, spacing: 85, skip: 0.4 });
  placeHousesAlong(R('hwyS'), 1, { seed: 94, start: 90, spacing: 60, skip: 0.4 }); placeHousesAlong(R('hwyN'), -1, { seed: 92, start: 60, spacing: 55, skip: 0.4 });
  // driveways and front walks
  for (const DS of DRIVEWAYS) { const m = new THREE.Mesh(ribbonGeo(DS, 1.45, 0.05), MATS.gravelRoad); m.receiveShadow = true; m.layers.set(LAYER_GROUND); scene.add(m); }
  const walkG = WALKS.map((WS) => ribbonGeo(WS, 0.55, 0.04, 2)); if (walkG.length) { const m = new THREE.Mesh(BGU.mergeGeometries(walkG, false), MATS.concrete); m.receiveShadow = true; m.layers.set(LAYER_GROUND); scene.add(m); }
  // poles and wires
  for (const [id, sd] of [['hemlock', 1], ['cedar', -1], ['water', 1], ['front', -1], ['west1', 1], ['west2', -1], ['west3', 1], ['west4', -1], ['west5', 1], ['east1', 1], ['east2', -1], ['east3', -1], ['east4', 1], ['east5', 1], ['harbor', 1], ['spruce', 1], ['hwyN', -1], ['hwyMain', -1], ['hwyS', 1], ['loop', 1], ['ridge', 1], ['sandpiper', -1], ['alder', 1]]) polesAlong(R(id), sd);
  buildStreetSigns();
  // the forest thins out around houses and along town streets
  for (const hs of HOUSES) openMark(hs.x, hs.z, 30, 1);
  for (const rd of ROADS) if (['res', 'front', 'lane'].includes(rd.spec.style)) for (let i = 0; i < rd.S.length; i += 4) openMark(rd.S[i].x, rd.S[i].z, 18, 0.75);
  // vacant downtown lots get a maple, not a fir
  for (const l of LOTS) if (l.w >= 10 && occDiskFree(l.x, l.z, 2)) YARD_TREES.push({ x: l.x, z: l.z, s: 0.9, kind: 0 });
}

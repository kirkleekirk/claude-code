
// =====================================================================================
// WORLD — neighbourhoods: houses, yards, fences, mailboxes, driveways, garages, poles, signs
// =====================================================================================
const HOUSES = [];          // {x,z,ang,w,d,eave:Vector3,chimney:Vector3|null}
const YARD_TREES = [];      // {x,z,s,kind}
const SHRUBS = [];          // {x,z,s}
const SMOKE_SOURCES = [];   // Vector3
const PAVED = new Set(), pavedKey = (x, z) => Math.floor(x * 2) * 65536 + Math.floor(z * 2), paved = (x, z) => PAVED.has(pavedKey(x, z));   // half-metre cells under garden walks and the like: no grass grows there
const pave = (a, b, half) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l; for (let s = -0.1; s <= l + 0.1; s += 0.22) for (let u = -half; u <= half; u += 0.22) PAVED.add(pavedKey(a.x + tx * s - tz * u, a.z + tz * s + tx * u)); };
const DRIVEWAYS = [];       // sample lists, from the road edge to beside the house
// A driveway lies on the ground as drawn, but where it leaves the road it rides over the ditch on a low bank (there is a culvert under it) and widens towards the asphalt.
function layDrive(a, b, wide) {
  const dl = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(3, Math.ceil(dl / 0.8)), tx = (b.x - a.x) / dl, tz = (b.z - a.z) / dl, nr = nearestRoad(a.x, a.z), y0 = (nr ? nr.y : drawnHeight(a.x, a.z)) + 0.012, DS = [];
  for (let k = 0; k <= n; k++) { const t = k / n, s = t * dl, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); let g = -1e9; for (const l of [-1.3, 0, 1.3]) g = Math.max(g, drawnHeight(x - tz * l, z + tx * l)); DS.push({ x, z, s, tx, tz, y: Math.max(g + 0.045, y0 - 0.1 * Math.max(0, s - 0.3)), w: 1.5 + (wide ? 0.9 * smooth(3.2, 0.2, s) : 0) }); }
  for (let k = n - 1; k > 0; k--) DS[k].y = Math.max(DS[k].y, (DS[k - 1].y + DS[k + 1].y) / 2 - 0.02);
  const f = (x, z) => { const s = (x - a.x) * tx + (z - a.z) * tz, l = Math.abs((x - a.x) * -tz + (z - a.z) * tx); if (s < 0 || s > dl) return -1e9; const q = s / dl * n, i = Math.min(n - 1, Math.floor(q)); return l > lerp(DS[i].w, DS[i + 1].w, q - i) + 0.1 ? -1e9 : lerp(DS[i].y, DS[i + 1].y, q - i); };
  RAMPS.push({ x0: Math.min(a.x, b.x) - 2.5, x1: Math.max(a.x, b.x) + 2.5, z0: Math.min(a.z, b.z) - 2.5, z1: Math.max(a.z, b.z) + 2.5, f, drive: true }); return DS;
}
function driveMesh(DS) { // gravel with loose edges and banks; on about half of them grass has come up between the wheel tracks
  const q = houseRand(DS[0].x, DS[0].z), strip = q() < 0.55, U = strip ? [-1, -0.66, -0.42, -0.17, 0.17, 0.42, 0.66, 1] : [-1, -0.6, 0, 0.6, 1], E = strip ? [0, 0.6, 0.5, -0.25, -0.25, 0.5, 0.6, 0] : [0, 0.7, 1.4, 0.7, 0], m = U.length, pos = [], uv = [], ed = [], idx = [];
  DS.forEach((p, i) => { const W = p.w + 0.55; U.forEach((u, k) => { const l = u * W, x = p.x - p.tz * l, z = p.z + p.tx * l, g = drawnHeight(x, z), rim = Math.abs(u) === 1, y = rim ? Math.max(g + 0.02, Math.min(p.y, p.y - 0.45)) : Math.max(p.y - Math.abs(u) * 0.03, g + 0.035); pos.push(x, y, z); uv.push(x / 2.5, z / 2.5); let e = E[k]; if (strip && Math.abs(u) < 0.2) e = lerp(0.5, e, smooth(2.6, 5, p.s)); if (i === DS.length - 1) e = Math.min(e, 0); ed.push(i === 0 && !rim ? 1 : e); });
    if (i) for (let k = 0; k < m - 1; k++) { const b = i * m + k, c = b - m; idx.push(c, b, c + 1, c + 1, b, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(m) < 0) { g.setIndex(idx.map((v, i) => (i % 3 === 1 ? idx[i + 1] : i % 3 === 2 ? idx[i - 1] : v))); g.computeVertexNormals(); } addStatic(g, MATS.gravelRoad);
}
function walkMesh([a, b]) { // a front walk of old concrete slabs, each settled a little differently
  const dl = Math.hypot(b.x - a.x, b.z - a.z); if (dl < 0.8) return; pave(a, b, 0.6); const n = Math.max(1, Math.round(dl / 1.22)), L = dl / n, tx = (b.x - a.x) / dl, tz = (b.z - a.z) / dl, q = houseRand(a.x + 3, a.z), geo = boxGeo(1.12, 0.12, L - 0.022, 3), tone = 0.86 + q() * 0.2, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * L, x = a.x + tx * s, z = a.z + tz * s, h = (u, v) => drawnHeight(x - tz * u + tx * v, z + tx * u + tz * v), f = L / 2, hs = [h(-0.56, -f), h(0.56, -f), h(-0.56, f), h(0.56, f)], mid = (hs[0] + hs[1] + hs[2] + hs[3]) / 4, gu = (hs[1] + hs[3] - hs[0] - hs[2]) / 2 / 1.12 + (q() - 0.5) * 0.018, gv = (hs[2] + hs[3] - hs[0] - hs[1]) / 2 / L + (q() - 0.5) * 0.024; let up = 0; hs.forEach((v, k) => { up = Math.max(up, v - (mid + gu * (k % 2 ? 0.56 : -0.56) + gv * (k > 1 ? f : -f))); });
    X.set(-tz, gu, tx).normalize(); Z.set(tx, gv, tz).normalize(); Y.crossVectors(Z, X).normalize(); if (Y.y < 0) { X.negate(); Y.negate(); } Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(x, mid + Math.min(up, 0.12) + 0.035 - 0.06, z); const w = q(), k = tone * (0.86 + w * 0.28), m = 0.05 * Math.abs(Math.sin(w * 47)); TOWN.b.walk.addMatrix(geo, M, new THREE.Color((0.45 - m) * k, 0.445 * k, (0.4 - m) * k)); }   // weathered grey, a slab here and there gone green
}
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
// lay lots along a road: side = +1 (right normal) or -1
const SWINGS = [];
const swingFits = (F, lx, lz) => { for (let u = -1.8; u <= 1.8; u += 0.6) for (let v = -1; v <= 1; v += 0.5) { const p = F.P(lx + u, 0, lz + v); if (occGet(p.x, p.z) === 1 || YARD_TREES.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 0.7) || COLLIDERS.some((b) => (b.ry !== undefined ? inObb(b, p.x, p.z, 0.15) : p.x > b.x0 - 0.15 && p.x < b.x1 + 0.15 && p.z > b.z0 - 0.15 && p.z < b.z1 + 0.15))) return false; } return true; };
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
    plan.num = 101 + 2 * Math.round(q.s / 4.2) + (side > 0 ? 0 : 1);   // odd numbers on one side of the street, even on the other
    const h = buildHouse(hx, hz, ang, r, plan); if (!h) { HDBG.slope++; continue; } HDBG.ok++; nPlaced++;
    const F = h.F, dside = h.doorX > 0 ? -1 : 1, dxl = dside * (h.w / 2 + 2.2);  // driveway beside the house (local x)
    const gl = (lx, lz) => { const p = F.P(lx, 0, lz); return drawnHeight(p.x, p.z) - h.floorY; };
    const dz0 = setback - half - 0.3, dz1 = -h.d * 0.55, dcen = F.P(dxl, 0, (dz0 + 3 + dz1) / 2);
    const drive = occRectMax(dcen.x, dcen.z, 3.0, dz0 - 3 - dz1, ang) < 2;
    const gc = F.P(dxl, 0, -h.d - 3 - 3.6), gFree = drive && r() < 0.6 && occRectMax(gc.x, gc.z, 6.4, 7.4, ang) === 0;
    const hc = F.P(0, 0, (2.6 - h.d) / 2); occRect(hc.x, hc.z, h.w + 2.4, h.d + 4.8, ang, 2);
    if (drive) {
      const a = F.P(dxl, 0, dz0 + 0.65), b = F.P(dxl, 0, dz1); DRIVEWAYS.push(layDrive(a, b, true)); occRect(dcen.x, dcen.z, 3.0, dz0 - 3 - dz1, ang, 4);
      if (!h.abandoned && r() < 0.55) { const cp = F.P(dxl, 0, -h.d * 0.15); placeCar(r() < 0.3 ? 'truck' : 'sedan', cp.x, cp.z, ang + (r() < 0.5 ? 0 : Math.PI), CAR_PAINTS[(r() * CAR_PAINTS.length) | 0], { slope: true }); }
      if (gFree) { const gp = F.P(dxl, 0, -h.d - 3); buildGarage(gp.x, gp.z, ang, r, drawnHeight(gp.x, gp.z) + 0.15); occRect(gc.x, gc.z, 6.6, 7.6, ang, 2); }
    }
    // mailbox at the road edge, on the far side of the driveway
    { const mp = F.P(dxl + dside * 2.2, 0, setback - half - 1.0); mailbox(mp.x, mp.z, ang, plan.num); }
    // picket fence or low rail along the front for some houses, with a gate gap at the walk and none across the driveway
    const foot = (z) => Math.min((F.front ?? 2.1) + 0.12, z - 0.1);
    if (r() < 0.42) { const fz = setback - half - 2.2, fc = C(pick([0xece8de, 0xd8d2c4, 0x9a8a76, 0x6a5a4a])), pk = r() < 0.7;
      const xl = dside < 0 ? dxl + 1.9 : -h.w / 2 - 2.5, xr = dside > 0 ? dxl - 1.9 : h.w / 2 + 2.5;
      fenceRun(F, h.floorY, xl, h.doorX - 0.75, fz, fc, pk); fenceRun(F, h.floorY, h.doorX + 0.75, xr, fz, fc, pk);
      // front walk from the gate to the foot of the steps
      WALKS.push([F.P(h.doorX, 0, fz), F.P(h.doorX, 0, foot(fz))]); }
    else { const w = [F.P(h.doorX, 0, setback - half - 1.5), F.P(h.doorX, 0, foot(setback - half - 1.5))]; if (r() < 0.6) WALKS.push(w); }
    // yard tree: front corner opposite the driveway, clear of the road, the roof and the neighbours
    if (r() < 0.75) { const tp = F.P(-dside * (h.w / 2 + 4.2 + r() * 1.5), 0, (setback - half) * 0.45);
      if (occDiskFree(tp.x, tp.z, 2.0)) { YARD_TREES.push({ x: tp.x, z: tp.z, s: 0.7 + r() * 0.45, kind: r() < 0.6 ? 0 : 1 }); occDisk(tp.x, tp.z, 1.2, 2); } }
    // backyard tree
    if (r() < 0.5) { const tp = F.P((r() - 0.5) * h.w, 0, -h.d - 6 - r() * 4); if (occDiskFree(tp.x, tp.z, 2.4)) { YARD_TREES.push({ x: tp.x, z: tp.z, s: 0.8 + r() * 0.4, kind: r() < 0.5 ? 0 : 1 }); occDisk(tp.x, tp.z, 1.2, 2); } }
    // clutter: woodpile under a tarp, trash can, a swing set or a boat on a trailer out back
    if (r() < 0.35) { const lx = -dside * (h.w / 2 + 1.0), lz = -h.d * 0.6, g = gl(lx, lz); clutter(F.P(lx, 0, lz), 1.5); woodPile(F, lx, g, lz, C(pick([0x2a4a7a, 0x3a5a3a, 0x6a6a6a]))); }
    if (r() < 0.4) { const lx = dxl + dside * 1.9, lz = -0.6, g = gl(lx, lz); clutter(F.P(lx, 0, lz - 0.3), 0.8); const k = pick([0, 1, 2]); for (let i = 0; i < 1 + (k === 0 ? 1 : 0); i++) { const p = F.P(lx, 0, lz - i * 0.62); propCan(new Frame(p.x, gl(lx, lz - i * 0.62) + F.m.elements[13], p.z, F.ry + i), k); } }
    if (r() < 0.15) { const lx = (r() - 0.5) * 3, lz = -h.d - 4; clutter(F.P(lx, 0, lz), 2.4); const b = F.back, X = [lx, ...(b ? [b.x - Math.sign(b.x) * 2.75, b.x + Math.sign(b.x) * 2.75] : []), lx - 1.6, lx + 1.6].find((x) => (!b || b.z < 2.7 || Math.abs(x - b.x) > 2.7) && swingFits(F, x, lz)); if (X !== undefined) { swingSet(F, X, gl(X, lz), lz); SWINGS.push([F.P(X, 0, lz), X - lx]); } }   // beside a long flight of back steps, not at the foot of it
    HOUSES[HOUSES.length - 1].road = road; HOUSES[HOUSES.length - 1].side = side;
  }
}
const WALKS = []; const HDBG = { skip: 0, occ: 0, low: 0, slope: 0, ok: 0 };
// ---------- poles and wires along residential streets ----------
function poleCan(F, q) {   // a pole transformer: tank with a clamped lid, porcelain on top with its lead to the crossarm, a fuse, three service lugs, hangers, a ground wire
  const paint = C([0x8b8f8a, 0x7d827f, 0x6f7a70][q() * 3 | 0]), X = 0.46, y0 = 7.92, iron = C(0x55585a), clay = C(0x4a2c1e), wire = C(0x1c1d1e);
  const can = F.add('paintedMetal', lathe([[0, 0], [0.2, 0], [0.225, 0.02], [0.235, 0.05], [0.235, 0.14], [0.235, 0.34], [0.235, 0.56], [0.235, 0.68], [0.235, 0.74], [0.25, 0.75], [0.25, 0.79], [0.235, 0.8], [0.2, 0.845], [0.1, 0.875], [0, 0.88]], 18), X, y0, 0, paint), col = can.attributes.color, cp = can.attributes.position, w0 = F.P(X, y0, 0), old = 0.35 + q() * 0.65;
  for (let i = 0; i < col.count; i++) { const h = cp.getY(i) - w0.y, n = fbm(cp.getX(i) * 7 + h * 1.5, cp.getZ(i) * 7 + h * 2.2, 3, 41), k = clamp((smooth(0.16, 0, h) * 0.8 + smooth(0.1, 0.02, Math.abs(h - 0.77)) * 0.9 + smooth(0.62, 0.3, h) * 0.15) * smooth(0.36, 0.62, n) * 1.5 * old, 0, 0.85), g = 1 - smooth(0.7, 0.1, h) * 0.16; col.setXYZ(i, lerp(col.getX(i) * g, 0.13, k), lerp(col.getY(i) * g, 0.052, k), lerp(col.getZ(i) * g, 0.022, k)); }   // rust starts at the seam and under the lid band
  for (const y of [0.16, 0.62]) { F.box('metal', 0.19, y0 + y, 0, 0.1, 0.09, 0.13, iron, 1); F.box('metal', 0.145, y0 + y, 0, 0.012, 0.26, 0.16, iron, 1); }   // hangers bolted to the pole
  F.add('gloss', lathe([[0, 0], [0.05, 0], [0.05, 0.03], [0.032, 0.05], [0.055, 0.075], [0.032, 0.1], [0.052, 0.125], [0.03, 0.15], [0.045, 0.175], [0.02, 0.2], [0.012, 0.25], [0, 0.25]], 10), X + 0.04, y0 + 0.855, 0, clay);
  const M = new MeshBits(), top = [X + 0.04, y0 + 1.1, 0], cut = [0.62, 9.6, 0.09], run = (a, b, sag, w = 0.012) => { let p = a; for (let i = 1; i <= 5; i++) { const t = i / 5, n = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t) + Math.sin(t * Math.PI) * sag * 0.6]; M.strut(p, n, w, w); p = n; } };
  run(top, cut, 0.07); run([0.62, 9.72, 0.1], [0.95, 10.0, 0], 0.04);
  for (let i = -1; i < 2; i++) { const a = i * 0.55 + Math.PI / 2, sx = X + Math.sin(a) * 0.235, sz = Math.cos(a) * 0.235; F.add('gloss', cylGeo(0.022, 0.03, 0.09, 7), X + Math.sin(a) * 0.27, y0 + 0.6, sz * 1.15, clay, 0, 0, -Math.PI / 2 * Math.sin(a)); run([sx + Math.sin(a) * 0.08, y0 + 0.6, sz * 1.35], [0.13, 9.0, 0.03 * i], -0.1, 0.014); }
  F.add('dark', M.geo(), 0, 0, 0, wire);
  F.box('metal', 0.62, 9.72, 0.075, 0.035, 0.1, 0.05, C(0x8a8d90), 1); F.add('gloss', lathe([[0, 0], [0.022, 0], [0.034, 0.05], [0.02, 0.09], [0.034, 0.13], [0.02, 0.17], [0.034, 0.21], [0.018, 0.25], [0, 0.25]], 8), 0.62, 9.47, 0.13, C(0x9a948a), 0, 0.22);   // the fuse under the crossarm
  { const G = new MeshBits(); G.strut([-0.02, 0.1, 0.176], [-0.02, 7.9, 0.142], 0.012, 0.012); F.add('dark', G.geo(), 0, 0, 0, C(0x4d5a4a)); }   // bare copper down to the ground rod, gone green
}
function buildPoleAt(x, y, z, ang, lamp, dirSign) {
  const F = new Frame(x, y, z, ang), pc = C(0x6a5a4a), h = 10.6; POLES.push({ x, z, y, ang }); perch('crow', 'pole', { x, y: y + h, z });
  F.add('wood', poleGeo(0.12, 0.175, h + 0.6, 12, 1.2), 0, h / 2 - 0.3, 0, pc);
  F.box('wood', 0, 9.8, 0, 2.3, 0.11, 0.11, pc, 1);
  for (const dx of [-0.95, 0.95]) { F.add('metal', cylGeo(0.012, 0.012, 0.13, 5), dx, 9.91, 0, C(0x4a4c4e)); F.add('gloss', lathe([[0.03, 0], [0.062, 0], [0.064, 0.02], [0.044, 0.045], [0.05, 0.06], [0.036, 0.085], [0.028, 0.1], [0.036, 0.115], [0.03, 0.135], [0, 0.14]], 9), dx, 9.935, 0, C(0x3f6f64)); }   // glass bells on steel pins
  { const B = new MeshBits(); for (const s of [-1, 1]) B.strut([s * 0.62, 9.76, 0.063], [s * 0.05, 9.2, 0.163], 0.035, 0.006); F.add('metal', B.geo(), 0, 0, 0, C(0x6a6d6e)); F.add('metal', cylGeo(0.03, 0.03, 0.03, 6), 0, 9.8, 0.07, C(0x5a5c5e), 0, Math.PI / 2); }   // flat braces and the bolt through the pole
  if (lamp) {
    F.add('metal', cylGeo(0.035, 0.035, 2.3, 6), dirSign * 1.1, 8.0, 0, C(0x7a7d80), 0, 0, Math.PI / 2 - dirSign * 0.08);
    { const p = F.P(dirSign * 2.35, 7.92, 0), d = F.D(dirSign, 0, 0); cobraHead(p.x, p.y, p.z, d.x, d.z, 0.95); }
    addAnchor({ pos: F.P(dirSign * 2.37, 7.76, 0), dir: F.D(dirSign * 0.2, -1, 0).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 460, angle: 1.0, penumbra: 0.55, distance: 38, glow: 0.5, kind: 'sodium', group: 'street' });
  }
  { const q = mulberry32((Math.round(x * 8) * 73856093 ^ Math.round(z * 8) * 19349663) >>> 0); if (q() < 0.3) poleCan(F, q); }   // its own dice: the same poles in every town
  COLLIDERS.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 });
  return { top: [F.P(-0.95, 10.05, 0), F.P(0.95, 10.05, 0)], phone: F.P(0.15, 7.2, 0), drop: F.P(0, 9.0, 0) };
}
function polesAlong(road, side, every = 40, lampEvery = 2) {
  const S = road.S, half = road.spec.half, onWalk = (x, z) => WALKS.some(([a, b]) => { const vx = b.x - a.x, vz = b.z - a.z, t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1); return Math.hypot(x - a.x - vx * t, z - a.z - vz * t) < 0.95; });
  let prev = null, k = 0, last = -1e9, due = null, gap = 1.8; // gap: how far apart two poles may be and still be wired (wider across a building site)
  for (let i = 0; i < S.length; i++) {
    const q = S[i]; if (q.s - last < every || (road.spec.id === 'hwyMain' && q.s < 14)) continue;   // the bridge's end posts stand there
    if (Math.abs(q.x) < 14 && q.z > -214 && q.z < 214) continue;               // Main Street has its own poles
    const nx = -q.tz * side, nz = q.tx * side, px = q.x + nx * (half + 1.9), pz = q.z + nz * (half + 1.9);
    if (SITES.some((st) => inObb(st, px, pz, 1.2))) { gap = 3.4; continue; }      // not on the motel's lot
    const o = occGet(px, pz); if (o >= 2) continue;                              // not on a house, a driveway or in the water
    const nr = nearestRoad(px, pz); if (nr && nr.road !== road && nr.d < nr.half + 1.0) continue; // not in a crossing road
    if (onWalk(px, pz)) { due = due ?? q.s; continue; }                          // nor in the middle of somebody's front path
    last = due ?? q.s; due = null;
    const ang = Math.atan2(-nz, nx); // local x points away from the road
    const pole = buildPoleAt(px, drawnHeight(px, pz), pz, ang, k % lampEvery === 0, -1);
    if (prev && prev.s > q.s - every * gap) { addWire(prev.p.top[0], pole.top[0], 0.6, 0.011); addWire(prev.p.top[1], pole.top[1], 0.6, 0.011); addWire(prev.p.phone, pole.phone, 0.5, 0.02); }
    for (const hs of HOUSES) { if (hs.drop) continue; const dd = Math.hypot(hs.eave.x - px, hs.eave.z - pz); if (dd < 30) { hs.drop = true; addWire(pole.drop, hs.eave, 0.35, 0.009); } }
    prev = { p: pole, s: q.s }; k++; gap = 1.8;
  }
}
// ---------- street name signs and stop signs ----------
function stopSignUV() {
  const { x0, y0, cw, ch, uv } = signCell(1), g = SIGNA.g;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.fillStyle = '#7a7c7e'; g.fillRect(0, 0, cw, ch); g.translate(cw / 2, ch / 2);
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
    for (const fl of [0, Math.PI]) TOWN.b.signs.addMatrix(quadGeo(0.95, 0.16, 1, uv[0], uv[1], uv[2], uv[3]), F.m.clone().multiply(m).multiply(new THREE.Matrix4().makeRotationY(fl)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.019)), _white);
    F.box('metal', 0, y, 0, 0.95, 0.16, 0.024, C(0x1f5a3a), 1, rot); F.box('metal', 0, y, 0, 0.05, 0.18, 0.034, C(0x8a8e90), 1, rot); };
  for (const r of ROADS) {
    if (!['res', 'front', 'lane', 'rural', 'gravel'].includes(r.spec.style)) continue;
    for (const end of [false, true]) {
      const cr = crossRoadAt(r, end); if (!cr) continue;
      const S = r.S; let j = end ? Math.max(0, S.length - 6) : Math.min(5, S.length - 1); if (r.spec.was && !end) while (j < 30 && !offRoads(S[j].x + S[j].tz * (r.spec.half + 1.7), S[j].z - S[j].tx * (r.spec.half + 1.7), 0.8)) j++; const q0 = S[j];   // the spur leaves at a slant: step along until the post is clear of both
      const tx = end ? -q0.tx : q0.tx, tz = end ? -q0.tz : q0.tz;                // pointing away from the junction
      const sx = q0.x + tz * (r.spec.half + 1.7), sz = q0.z - tx * (r.spec.half + 1.7);
      if (occGet(sx, sz) >= 3) continue;
      const F = new Frame(sx, drawnHeight(sx, sz), sz, Math.atan2(tx, tz)); SIGNPOSTS.push({ x: sx, z: sz });
      F.box('metal', 0, 1.5, 0, 0.06, 3.0, 0.06, C(0x8a8e90), 1);
      blade(F, cr.road.spec.name, 0, 3.02); blade(F, r.spec.name, Math.PI / 2, 2.82);
      const minor = !(['main', 'hwy', 'front'].includes(r.spec.style)) && (['main', 'hwy', 'front', 'rural'].includes(cr.road.spec.style) || r.spec.style === 'lane' || r.spec.style === 'gravel');
      if (minor || r.spec.style === 'res') {
        const so = new THREE.CircleGeometry(0.38, 8); so.rotateZ(Math.PI / 8); const p = so.attributes.position, uv = so.attributes.uv;
        for (let i = 0; i < p.count; i++) { const u = 0.5 + p.getX(i) / 0.38 * 0.5 * stop.k, v = 0.5 + p.getY(i) / 0.38 * 0.5; uv.setXY(i, lerp(stop.uv[0], stop.uv[2], u), lerp(stop.uv[1], stop.uv[3], v)); }
        TOWN.b.signs.addMatrix(so, F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.2, 0.06)), _white);
        const back = cylGeo(0.385, 0.385, 0.03, 8, 1); back.rotateX(Math.PI / 2); back.rotateZ(Math.PI / 8); F.add('metal', back, 0, 2.2, 0.03, C(0x77777a));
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
  DRIVEWAYS.forEach(driveMesh); WALKS.forEach(walkMesh);
  // poles and wires
  for (const [id, sd] of [['hemlock', 1], ['cedar', -1], ['water', 1], ['front', -1], ['west1', 1], ['west2', -1], ['west3', 1], ['west4', -1], ['west5', 1], ['east1', 1], ['east2', -1], ['east3', -1], ['east4', 1], ['east5', 1], ['harbor', 1], ['spruce', 1], ['hwyN', -1], ['hwyMain', -1], ['hwyS', 1], ['loop', 1], ['ridge', 1], ['sandpiper', -1], ['alder', 1]]) polesAlong(R(id), sd);
  buildStreetSigns();
  // the forest thins out around houses and along town streets
  for (const hs of HOUSES) openMark(hs.x, hs.z, 30, 1);
  for (const rd of ROADS) if (['res', 'front', 'lane'].includes(rd.spec.style)) for (let i = 0; i < rd.S.length; i += 4) openMark(rd.S[i].x, rd.S[i].z, 18, 0.75);
  // vacant downtown lots get a maple, not a fir
  for (const l of LOTS) if (l.w >= 10 && !l.used && occDiskFree(l.x, l.z, 2)) YARD_TREES.push({ x: l.x, z: l.z, s: 0.9, kind: 0 });
}

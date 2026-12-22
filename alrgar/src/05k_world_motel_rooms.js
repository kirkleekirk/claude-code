// =====================================================================================
// WORLD — Checkpoint 5, part two: Room 9 (Gus Fairweather's room, unlocked), and the motel's life (updateMotel).
// Room 9 is hollowed out of the short wing. Frame RF sits on its front wall: local +z faces out over the walkway
// (toward the long wing's end), local +x runs toward the road, the room runs back to z = -6.6.
//   front wall z 0..-0.2 (door at x 1.15, window at x -0.78), partition z -4.8 (bathroom behind it).
// Everything inside is lit by emissive "bounce" plus one lamp, a bathroom bulb and a TV, so it holds up in the dark.
// =====================================================================================

function r9Textures() {
  const M = MOTEL, R = M.R9;
  // salt: a thin, uneven line of grains. A second texture has a gap in it, where something came through the window
  const salt = (gap) => { const c = mkCanvas(256, 32), g = c.getContext('2d'), r = mulberry32(gap ? 41 : 17); g.clearRect(0, 0, 256, 32);
    for (let i = 0; i < 1500; i++) { const x = r() * 256, y = 16 + (r() + r() + r() - 1.5) * 6.5; if (gap && x > 96 && x < 146 && r() > 0.04) continue; g.fillStyle = `rgba(${236 + r() * 19 | 0},${236 + r() * 19 | 0},${228 + r() * 20 | 0},${0.7 + r() * 0.3})`; g.fillRect(x, y, 1 + r() * 1.6, 1 + r() * 1.6); }
    if (gap) for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(232,232,226,0.9)'; g.fillRect(150 + r() * 70, 8 + r() * 16, 1.5, 1.5); }
    return toTex(c, { srgb: true, repeat: false }); };
  R.saltDoor = new THREE.MeshStandardMaterial({ map: salt(false), transparent: true, alphaTest: 0.35, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  R.saltWin = R.saltDoor.clone(); R.saltWin.map = salt(true);
  // the mirror: fog, and a word wiped through it by a finger. Each letter is drawn stroke by stroke (no retraced paths, so an E stays an E)
  { const c = mkCanvas(256), g = c.getContext('2d'); g.fillStyle = 'rgba(168,184,186,0.62)'; g.fillRect(0, 0, 256, 256); const r = mulberry32(9);
    for (let i = 0; i < 360; i++) { g.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.04})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 8, 1 + r() * 3); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`; g.fillRect(r() * 256, r() * 90, 1.5, 10 + r() * 30); }   // beads of condensation near the top
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.96)'; g.strokeStyle = 'rgba(0,0,0,0.96)'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 11;
    const E = (x) => [[[x, 80], [x, 150]], [[x, 80], [x + 27, 80]], [[x, 115], [x + 23, 115]], [[x, 150], [x + 27, 150]]];
    const S = [[[[28, 80], [28, 150]], [[28, 150], [56, 150]]], E(78), [[[122, 150], [140, 80]], [[140, 80], [158, 150]], [[129, 125], [151, 125]]], [[[170, 80], [189, 150]], [[189, 150], [208, 80]]], E(220)];
    // a shaky finger: each stroke wobbles a little
    for (const L of S) for (const s of L) { g.beginPath(); s.forEach(([x, y], i) => { x = x * 0.96 + 4 + (r() - 0.5) * 2.6; y = y + (r() - 0.5) * 3.4; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
    g.lineWidth = 3; for (const x of [34, 84, 140, 190, 228]) { g.globalAlpha = 0.85; g.beginPath(); g.moveTo(x, 152); g.lineTo(x + (r() - 0.5) * 4, 152 + 22 + r() * 60); g.stroke(); }
    R.fogTex = toTex(c, { srgb: true, repeat: false }); }
  { const c = mkCanvas(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); R.puff = toTex(c, { srgb: true, repeat: false }); }
  { const c = mkCanvas(32, 128), g = c.getContext('2d'), r = mulberry32(3); g.clearRect(0, 0, 32, 128); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(210,235,245,${0.25 + r() * 0.6})`; g.fillRect(r() * 32, r() * 128, 0.8 + r() * 1.2, 5 + r() * 14); }
    R.rainTex = toTex(c, { srgb: true, repeat: true }); R.rainTex.wrapS = R.rainTex.wrapT = THREE.RepeatWrapping; R.rainTex.repeat.set(2, 1.5); }
  { const c = mkCanvas(64, 48), g = c.getContext('2d'), im = g.createImageData(64, 48), r = mulberry32(7); for (let i = 0; i < im.data.length; i += 4) { const v = 60 + r() * 150; im.data[i] = v * 0.95; im.data[i + 1] = v; im.data[i + 2] = v * 1.05; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
    R.snowTex = toTex(c, { srgb: true, repeat: true }); R.snowTex.wrapS = R.snowTex.wrapT = THREE.RepeatWrapping; R.snowTex.minFilter = THREE.NearestFilter; R.snowTex.magFilter = THREE.NearestFilter; }
}

// a pillow: a rounded, slightly pinched cushion (a superellipsoid, flattened) — not a disc
function pillowGeo(w, h, d) {
  const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position, sg = (v) => (v < 0 ? -1 : 1);
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); x = sg(x) * Math.pow(Math.abs(x), 0.62); z = sg(z) * Math.pow(Math.abs(z), 0.62); y = sg(y) * Math.pow(Math.abs(y), 0.9);
    const edge = Math.max(Math.abs(x), Math.abs(z)); y *= 1 - 0.18 * edge * edge; p.setXYZ(i, x * w / 2, y * h / 2, z * d / 2); }
  g.computeVertexNormals(); return g;
}

function buildRoom9(F, y0) {
  const M = MOTEL, { RW, WH, XB0, FZ } = M, FL = M.FL; motelTextures();
  const RF = new Frame(...F.P(XB0, FL, FZ + RW / 2).toArray(), F.ry - Math.PI / 2), R = M.R9 = { F: RF };
  const hw = RW / 2, D = 6.6, trim = C(MC.trim), bodyC = C(MC.siding), WX = -0.78, DX = 1.15, CH = 2.72;
  r9Textures();
  // the wings are solid: the long one, and rooms 10 to 12
  colO(F, M.XA0, M.XB1, FZ - M.WD, FZ); colO(F, XB0, M.XB1, FZ + RW, FZ + M.NB * RW);
  // ---------- the shell: front wall in pieces (a door and a window cut into it), the end wall
  const W = (x0, x1, ya, yb, z0, z1) => RF.box('siding', (x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2, x1 - x0, yb - ya, z1 - z0, bodyC, 2.4);
  W(-hw, -1.53, 0, WH, -0.2, 0); W(-0.03, 0.6, 0, WH, -0.2, 0); W(1.7, hw, 0, WH, -0.2, 0); W(-1.53, -0.03, 0, 0.96, -0.2, 0); W(-1.53, -0.03, 2.08, WH, -0.2, 0); W(0.6, 1.7, 2.2, WH, -0.2, 0);
  W(-hw, hw, 0, WH, -D, -D + 0.2);
  frameWin(RF, WX, 1.52, 0.0, 1.5, 1.12, trim); RF.box('trim', WX, 0.93, 0.1, 1.7, 0.06, 0.2, trim, 1);
  RF.box('trim', 0.57, 1.12, 0.05, 0.09, 2.26, 0.14, trim, 1); RF.box('trim', 1.73, 1.12, 0.05, 0.09, 2.26, 0.14, trim, 1); RF.box('trim', 1.15, 2.22, 0.05, 1.3, 0.1, 0.14, trim, 1);
  RF.box('metal', 1.15, 0.0, -0.1, 1.1, 0.04, 0.24, C(0x8a8a80), 1);       // the threshold
  mq(RF, DX, 2.4, 0.075, 0.27, 0.19, M.uv.num[8]);                          // the number plate
  // the bug light over the door: its bulb is switched by code (the porch light on this room is the one that dies)
  RF.box('metal', DX, 2.62, 0.14, 0.2, 0.06, 0.2, C(0x3a3a38), 1);
  R.bulbMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffd890, emissiveIntensity: 0 });
  { const b = dinerMesh(boxGeo(0.12, 0.17, 0.12), R.bulbMat, RF, DX, 2.5, 0.14, 0, false); R.bulb = b; }
  R.porch = addAnchor({ pos: RF.P(DX, 2.4, 0.5), color: new THREE.Color(1.0, 0.82, 0.44), power: 15, distance: 9.5, glow: 0.035, kind: 'porch', group: 'blink' });
  // ---------- surfaces: carpet, paper, ceiling, bathroom tile (own materials, so Room 9 keeps its own light)
  const own = {}; for (const k of ['carpet', 'tile', 'wall', 'pane', 'ceil']) own[k] = M.mat[k].clone(); R.mats = own; own.wall.emissiveIntensity = 0.2; own.carpet.emissiveIntensity = 0.26; own.pane.emissiveIntensity = 0.2; own.ceil.emissiveIntensity = 0.3; own.tile.emissiveIntensity = 0.3; R.fab = new THREE.MeshStandardMaterial({ color: 0x8a6a30, roughness: 0.95, emissive: 0x5a3c14, emissiveIntensity: 0.2, side: THREE.DoubleSide });
  const IZ1 = -D + 0.2, PZ = -4.8;
  motelFloor(RF, -hw, hw, PZ, -0.2, 0.012, own.carpet, 1.2); motelFloor(RF, -hw, hw, IZ1, PZ, 0.012, own.tile, 1.2);
  { const g = tiledQuad(2 * hw, IZ1 === 0 ? 1 : -0.2 - IZ1, 1.2, 1.2); g.rotateX(Math.PI / 2); dinerMesh(g, own.ceil, RF, 0, CH, (IZ1 - 0.2) / 2, 0, false); }
  const wp = (w, h, x, y, z, ry, mat = own.wall) => dinerMesh(tiledQuad(w, h, 1.6, 1.6), mat, RF, x, y, z, ry, false);
  wp(2 * hw, CH, 0, CH / 2, IZ1 + 0.005, 0); wp(2 * hw, CH, 0, CH / 2, -0.205, Math.PI);          // back wall, the front wall's inside
  wp(-0.2 - IZ1 + 0.0, CH, -hw + 0.01, CH / 2, (IZ1 - 0.2) / 2, Math.PI / 2); wp(-0.2 - IZ1, CH, hw - 0.01, CH / 2, (IZ1 - 0.2) / 2, -Math.PI / 2);
  { const g = new THREE.PlaneGeometry(0.01, 0.01); void g; }
  // the partition: a doorway to the bathroom, a bare opening
  { const px = (a, b) => { RF.box('siding', (a + b) / 2, CH / 2, PZ, b - a, CH, 0.1, bodyC, 2.4); wp(b - a, CH, (a + b) / 2, CH / 2, PZ + 0.051, 0); wp(b - a, CH, (a + b) / 2, CH / 2, PZ - 0.051, Math.PI); };
    px(-hw, -0.2); px(0.7, hw); RF.box('siding', 0.25, (2.05 + CH) / 2, PZ, 0.9, CH - 2.05, 0.1, bodyC, 2.4); wp(0.9, CH - 2.05, 0.25, (2.05 + CH) / 2, PZ + 0.051, 0); wp(0.9, CH - 2.05, 0.25, (2.05 + CH) / 2, PZ - 0.051, Math.PI); }
  // wainscot panelling in the bedroom (the dark strip along the walls), skirting
  for (const [x, z, w, ry] of [[(-hw - 0.2) / 2, PZ + 0.058, hw - 0.2, 0], [(0.7 + hw) / 2, PZ + 0.058, hw - 0.7, 0], [-hw + 0.03, -2.5, 4.3, Math.PI / 2], [hw - 0.03, -2.5, 4.3, -Math.PI / 2]]) wp(w, 0.95, x, 0.5, z, ry, own.pane);   // panelling on the bedroom side only (the bathroom is tiled)
  R.skirt = RF.box('dark', 0, 0.05, -2.5, 4.28, 0.1, 4.6, C(0x2a1e14), 1);
  // colliders and a floor
  colO(RF, -hw, -1.53, -0.2, 0); colO(RF, -1.53, -0.03, -0.2, 0); colO(RF, -0.03, 0.6, -0.2, 0); colO(RF, 1.7, hw, -0.2, 0); colO(RF, -hw, hw, -D, IZ1 - 0.0);
  colO(RF, -hw, -0.2, PZ - 0.06, PZ + 0.06); colO(RF, 0.7, hw, PZ - 0.06, PZ + 0.06);
  platO(RF, -hw, hw, -D, 0, y0 + FL);
  // ---------- a real window: glass, and the drapes drawn almost shut
  dinerMesh(new THREE.PlaneGeometry(1.5, 1.12), M.glassMat, RF, WX, 1.52, -0.08, 0, false).renderOrder = 3;
  for (const [x0, x1] of [[-1.53, -0.98], [-0.52, -0.03]]) { const w = x1 - x0, n = 9, g = new THREE.PlaneGeometry(w, 1.5, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w) * Math.PI * 2 * 3.5) * 0.035);
    const m = dinerMesh(g, R.fab, RF, (x0 + x1) / 2, 1.72, -0.32, 0, false); m.castShadow = false; }
  RF.box('metal', WX, 2.5, -0.28, 1.8, 0.03, 0.03, C(0x2a2a28), 1);
  // salt, lain along the door's threshold and the window sill. The window line is broken.
  dinerMesh(new THREE.PlaneGeometry(1.1, 0.07).rotateX(-Math.PI / 2), R.saltDoor, RF, DX, 0.03, -0.12, 0.0, false);
  dinerMesh(new THREE.PlaneGeometry(1.5, 0.07).rotateX(-Math.PI / 2), R.saltWin, RF, WX, 0.968, -0.1, 0.0, false);
  // ---------- the door: a leaf on its hinge at the room's side, ajar, swinging wide when someone comes near
  { const pv = hingedDoor(RF, 1.7, 0, -0.04, 1.08, 2.1, (db, w, h) => { const dc = C(MC.teal), t = C(MC.trim);
      db.add(boxGeo(w, h, 0.05), -w / 2, h / 2, 0, 0, dc); db.add(boxGeo(w - 0.2, 0.04, 0.02), -w / 2, 1.5, 0.03, 0, dc.clone().multiplyScalar(0.7)); db.add(boxGeo(w - 0.2, 0.04, 0.02), -w / 2, 0.6, 0.03, 0, dc.clone().multiplyScalar(0.7));
      db.add(boxGeo(0.05, 0.14, 0.05), -w + 0.12, 1.02, 0.06, 0, C(0xb8b8b0)); db.add(boxGeo(0.9, 0.18, 0.02), -w / 2, 0.1, 0.03, 0, C(0x8a8a80)); db.add(boxGeo(0.11, 0.11, 0.02), -w / 2, 1.5, -0.02, 0, C(0x1a1a18)); }, -0.34);
    R.door = pv; R.doorAng = -0.34; R.doorPos = RF.P(1.15, 1.0, 0.3); R.doorW = 1.08; }
  // ---------- the bedroom
  // the bed: headboard to the road-side wall, spread tucked, two pillows, a dent where somebody sat
  { const bx = 1.15, bz = -3.35; RF.box('wood', bx, 0.2, bz, 2.0, 0.3, 1.5, C(0x4a3424), 1); RF.box('paintedMetal', bx, 0.43, bz, 1.96, 0.16, 1.46, C(0x2d5a58), 1);
    mqr(RF, bx - 0.05, 0.512, bz, 1.86, 1.4, M.uv.bedspread, -Math.PI / 2, 0, 'bSign');
    RF.box('wood', hw - 0.05, 0.7, bz, 0.07, 1.1, 1.6, C(0x3a2a1c), 1);
    for (const dz of [-0.36, 0.36]) RF.add('trim', pillowGeo(0.46, 0.16, 0.62), 1.82, 0.605, bz + dz, C(0xe2dcc8), 0.0 + (dz < 0 ? 0.05 : -0.04));
    colO(RF, 0.15, hw, bz - 0.78, bz + 0.78); }
  // the nightstand with the lamp, the clock radio, the cassette player, and the torn page
  { const nx = 1.93, nz = -4.45; RF.box('wood', nx, 0.3, nz, 0.4, 0.6, 0.42, C(0x4a3424), 1); RF.box('dark', nx - 0.201, 0.43, nz, 0.01, 0.12, 0.3, C(0x1a120a), 1); colO(RF, nx - 0.21, hw, nz - 0.22, nz + 0.22);
    R.lampMat = new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.9, emissive: 0xffb860, emissiveIntensity: 1.2, side: THREE.DoubleSide });
    RF.add('metal', cylGeo(0.06, 0.07, 0.32, 10), nx + 0.04, 0.76, nz - 0.1, C(0x6a5a3a)); dinerMesh(cylGeo(0.12, 0.2, 0.22, 14, 1, true), R.lampMat, RF, nx + 0.04, 1.03, nz - 0.1, 0, false);
    R.lamp = addAnchor({ pos: RF.P(nx - 0.15, 1.0, nz - 0.05), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1.0, 0.72, 0.4), power: 16, angle: 1.45, penumbra: 0.95, distance: 7, glow: 0.0, kind: 'lamp', group: 'blink' });
    RF.box('dark', nx - 0.05, 0.64, nz + 0.1, 0.18, 0.08, 0.1, C(0x2a2a28), 1);
    R.clockMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff2a14, emissiveIntensity: 1.6 }); dinerMesh(boxGeo(0.1, 0.03, 0.01), R.clockMat, RF, nx - 0.05, 0.655, nz + 0.155, 0, false);
    RF.box('dark', nx + 0.04, 0.65, nz + 0.12, 0.2, 0.06, 0.12, C(0x1a1a1a), 1); mqr(RF, nx + 0.04, 0.683, nz + 0.12, 0.11, 0.07, M.uv.cass, -Math.PI / 2, 0.2, 'bSign');
    mqr(RF, nx - 0.02, 0.605, nz - 0.2, 0.17, 0.22, M.uv.page, -Math.PI / 2, 2.6, 'bSign'); M.clues.push({ id: 'page', room: 9, pos: RF.P(nx, 0.62, nz - 0.2), text: 'If I\'m gone, check the cabin. Salt the door, kid. — G.' }); M.clues.push({ id: 'cassette', room: 9, pos: RF.P(nx + 0.04, 0.68, nz + 0.12), text: 'DON\'T PLAY AFTER DARK' }); }
  // dresser with the television (it sits on static; the snow never quite stops)
  { const dx = -1.88, dz = -3.4; RF.box('wood', dx, 0.45, dz, 0.5, 0.9, 1.2, C(0x5a4030), 1); for (const yy of [0.2, 0.45, 0.7]) RF.box('dark', dx + 0.255, yy, dz, 0.01, 0.2, 1.1, C(0x2a1c10), 1);
    RF.box('dark', dx, 1.12, dz, 0.48, 0.44, 0.52, C(0x2a2a26), 1);
    R.tvMat = new THREE.MeshStandardMaterial({ map: R.snowTex, emissive: 0xffffff, emissiveMap: R.snowTex, emissiveIntensity: 0.9, color: 0x222222, roughness: 0.4 });
    dinerMesh(new THREE.PlaneGeometry(0.4, 0.31), R.tvMat, RF, dx + 0.246, 1.13, dz, Math.PI / 2, false);
    R.tvA = addAnchor({ pos: RF.P(dx + 0.7, 1.2, dz), color: new THREE.Color(0.62, 0.78, 1.0), power: 5, distance: 5, glow: 0.0, kind: 'tv', group: 'blink', flicker: 0.5 });
    colO(RF, -hw, dx + 0.26, dz - 0.62, dz + 0.62); }
  // the table by the window: Gus's coffee, his notebook, the thermos, a can of salt on its side, a box of shells
  { const tx = WX, tz = -1.15; RF.add('wood', cylGeo(0.45, 0.45, 0.04, 20), tx, 0.74, tz, C(0x6a5238)); RF.add('metal', cylGeo(0.04, 0.04, 0.72, 8), tx, 0.36, tz, C(0x2a2a28)); RF.add('metal', cylGeo(0.22, 0.24, 0.03, 12), tx, 0.015, tz, C(0x2a2a28));
    for (const [cx, cz, ry] of [[tx - 0.05, tz - 0.78, 0.2], [tx + 0.85, tz + 0.05, Math.PI / 2 - 0.6]]) { RF.box('wood', cx, 0.45, cz, 0.42, 0.04, 0.42, C(0x5a4636), 1, ry); RF.box('wood', cx - Math.sin(ry) * 0.0, 0.7, cz - 0.18 * Math.cos(ry), 0.42, 0.4, 0.04, C(0x5a4636), 1, ry); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) RF.box('metal', cx + a * 0.18, 0.22, cz + b * 0.18, 0.03, 0.44, 0.03, C(0x2a2a28), 1); }
    RF.box('paintedMetal', tx + 0.1, 0.77, tz - 0.05, 0.2, 0.016, 0.27, C(0x2a3a4a), 1, 0.4); RF.box('trim', tx + 0.1, 0.787, tz - 0.05, 0.19, 0.012, 0.25, C(0xd8d0b8), 1, 0.4);
    RF.add('paintedMetal', cylGeo(0.04, 0.035, 0.09, 10), tx - 0.2, 0.8, tz + 0.12, C(0xd0ccc0)); RF.add('paintedMetal', cylGeo(0.05, 0.05, 0.28, 10), tx - 0.28, 0.9, tz - 0.12, C(0x3a5a4a));
    RF.add('paintedMetal', cylGeo(0.045, 0.045, 0.13, 10), tx + 0.28, 0.79, tz + 0.2, C(0x3a5aa0), 0, 0, Math.PI / 2); RF.add('trim', cylGeo(0.047, 0.047, 0.03, 10), tx + 0.28, 0.79, tz + 0.2, C(0xe8e8e0), 0, 0, Math.PI / 2);
    for (let k = 0; k < 14; k++) RF.box('trim', tx + 0.18 + (k % 5) * 0.012 + Math.cos(k * 2.1) * 0.05, 0.764, tz + 0.28 + Math.sin(k * 1.7) * 0.05, 0.012, 0.012, 0.012, C(0xf0f0e8), 1);
    RF.box('paintedMetal', tx - 0.15, 0.78, tz + 0.2, 0.06, 0.11, 0.05, C(0xa83a22), 1, 0.3); RF.box('paintedMetal', tx - 0.09, 0.78, tz + 0.23, 0.06, 0.11, 0.05, C(0xa83a22), 1, -0.2);
    M.clues.push({ id: 'notebook', room: 9, pos: RF.P(tx + 0.1, 0.78, tz - 0.05), text: 'Gus\'s notebook' }); colO(RF, tx - 0.5, tx + 0.5, tz - 0.5, tz + 0.5); }
  // the corkboard on the partition: clippings, a sketch of the mountain, red string
  { const cw = 1.5, ch = 0.94, cx = -1.2; RF.box('wood', cx, 1.5, PZ + 0.07, cw + 0.1, ch + 0.1, 0.03, C(0x5a4030), 1); mq(RF, cx, 1.5, PZ + 0.09, cw, ch, M.uv.cork, 0, 'bSign'); M.clues.push({ id: 'cork', room: 9, pos: RF.P(cx, 1.5, PZ + 0.2), text: '1885 · 1922 · 1959 · KETTLE' }); }
  // luggage rack, a duffel, a jacket on the hook, the key with its tag
  { RF.box('metal', -0.1, 0.34, -3.35, 0.5, 0.03, 0.9, C(0x3a2a1a), 1); for (const z of [-3.75, -2.95]) for (const x of [-0.3, 0.1]) RF.box('metal', x, 0.17, z, 0.03, 0.34, 0.03, C(0x2a2a28), 1);
    RF.add('awning', (() => { const g = new THREE.BoxGeometry(0.34, 0.3, 0.7, 3, 3, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * (1 - 0.1 * Math.abs(p.getZ(i)))); } return g; })(), -0.1, 0.51, -3.35, C(0x3a3a2a));
    RF.box('metal', hw - 0.04, 1.7, -0.7, 0.04, 0.04, 0.4, C(0x2a2a28), 1); for (const z of [-0.55, -0.85]) RF.add('metal', cylGeo(0.012, 0.012, 0.1, 5), hw - 0.1, 1.72, z, C(0x6a6a60), 0, 0, Math.PI / 2);
    RF.box('awning', hw - 0.12, 1.3, -0.7, 0.1, 0.75, 0.42, C(0x6a2a22), 1); RF.box('awning', hw - 0.15, 1.52, -0.7, 0.05, 0.4, 0.38, C(0x2a2a1c), 1);
    mq(RF, hw - 0.03, 1.64, -0.43, 0.09, 0.045, M.uv.tag, -Math.PI / 2, 'bSign'); M.clues.push({ id: 'tag', room: 9, pos: RF.P(hw - 0.1, 1.6, -0.43), text: 'LOOP RD / SPUR 4' }); }
  // ---------- the bathroom: tile, a vanity light that stays on, a mirror that keeps fogging
  { const BZ = IZ1;
    RF.box('metal', -0.0, 0.07, BZ + 0.2, 4.2, 0.14, 0.04, C(0xd8d6cc), 1);
    for (const [a, b] of [[-hw, -0.2], [0.7, hw]]) { const w = b - a; dinerMesh(tiledQuad(w, 1.4, 1.2, 1.2), own.tile, RF, (a + b) / 2, 0.7, PZ - 0.058, Math.PI, false); }
    dinerMesh(tiledQuad(2 * hw, 1.4, 1.2, 1.2), own.tile, RF, 0, 0.7, BZ + 0.009, 0, false); dinerMesh(tiledQuad(IZ1 - PZ, 1.4, 1.2, 1.2), own.tile, RF, -hw + 0.015, 0.7, (IZ1 + PZ) / 2, Math.PI / 2, false);
    dinerMesh(tiledQuad(PZ - IZ1, 1.4, 1.2, 1.2), own.tile, RF, hw - 0.015, 0.7, (IZ1 + PZ) / 2, -Math.PI / 2, false);
    // toilet
    RF.add('trim', cylGeo(0.2, 0.17, 0.4, 14), -1.25, 0.2, BZ + 0.55, C(0xe8e6dc)); RF.box('trim', -1.25, 0.5, BZ + 0.22, 0.38, 0.4, 0.17, C(0xe8e6dc), 1); RF.box('trim', -1.25, 0.43, BZ + 0.5, 0.34, 0.03, 0.4, C(0xd8d4c8), 1); colO(RF, -1.5, -1.0, BZ, BZ + 0.8);
    // sink and mirror
    RF.box('trim', 0.2, 0.84, BZ + 0.22, 0.6, 0.1, 0.42, C(0xe8e6dc), 1); RF.add('trim', cylGeo(0.06, 0.12, 0.7, 10), 0.2, 0.42, BZ + 0.25, C(0xdad6cc)); RF.box('metal', 0.2, 0.93, BZ + 0.08, 0.04, 0.09, 0.05, C(0xb8b8b0), 1); colO(RF, -0.12, 0.52, BZ, BZ + 0.5);
    R.mirrorMat = new THREE.MeshStandardMaterial({ color: 0x4a5658, roughness: 0.42, metalness: 0.0, emissive: 0x161e20, emissiveIntensity: 0.12, envMapIntensity: 0.25 });
    dinerMesh(new THREE.PlaneGeometry(0.8, 1.0), R.mirrorMat, RF, 0.2, 1.62, BZ + 0.0215, 0, false); RF.box('metal', 0.2, 1.62, BZ + 0.0165, 0.86, 1.06, 0.011, C(0xc8c8c0), 1);
    R.fogMat = new THREE.MeshBasicMaterial({ map: R.fogTex, transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    dinerMesh(new THREE.PlaneGeometry(0.8, 0.8), R.fogMat, RF, 0.2, 1.54, BZ + 0.0235, 0, false).renderOrder = 4;
    R.vanityMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff0d0, emissiveIntensity: 1.3 }); dinerMesh(boxGeo(0.72, 0.07, 0.1), R.vanityMat, RF, 0.2, 2.22, BZ + 0.08, 0, false); RF.box('metal', 0.2, 2.27, BZ + 0.06, 0.76, 0.03, 0.14, C(0x9a9a92), 1);
    R.bathA = addAnchor({ pos: RF.P(0.2, 2.3, BZ + 1.0), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1.0, 0.9, 0.72), power: 14, angle: 1.4, penumbra: 0.9, distance: 6, glow: 0.0, kind: 'fluor', group: 'blink' });
    // the tub, rod, curtain, head
    { const tc = C(0xe4e2d8), ti = C(0xd6d6cc), tx = 1.44, tz = BZ + 0.36;   // the tub: a rim, four walls and a sloping floor (the inside is a little greyer, with a drain)
      RF.box('trim', tx, 0.07, tz, 1.4, 0.14, 0.72, tc, 1); RF.box('trim', tx, 0.3, BZ + 0.693, 1.4, 0.52, 0.054, tc, 1); RF.box('trim', tx, 0.3, BZ + 0.027, 1.4, 0.52, 0.054, tc, 1);
      RF.box('trim', 0.727, 0.3, tz, 0.054, 0.52, 0.72, tc, 1); RF.box('trim', 2.153, 0.3, tz, 0.054, 0.52, 0.72, tc, 1); RF.box('trim', tx, 0.575, BZ + 0.693, 1.4, 0.03, 0.074, tc, 1); RF.box('trim', tx, 0.575, BZ + 0.027, 1.4, 0.03, 0.074, tc, 1);
      RF.box('trim', 0.727, 0.575, tz, 0.074, 0.03, 0.72, tc, 1); RF.box('trim', 2.153, 0.575, tz, 0.074, 0.03, 0.72, tc, 1);
      RF.box('trim', tx, 0.158, tz, 1.29, 0.016, 0.61, ti, 1); RF.add('metal', cylGeo(0.035, 0.035, 0.006, 10), tx - 0.4, 0.168, tz, C(0x9a9a92)); RF.box('trim', tx - 0.62, 0.13, tz, 0.02, 0.05, 0.52, ti, 1);
      RF.add('metal', cylGeo(0.022, 0.022, 0.07, 8), 1.82, 0.7, BZ + 0.05, C(0xb0b0a8)); RF.box('metal', 1.82, 0.78, BZ + 0.05, 0.1, 0.03, 0.02, C(0xb0b0a8), 1); }
    colO(RF, 0.74, hw, BZ, BZ + 0.74);
    RF.box('metal', 1.44, 1.95, BZ + 0.76, 1.42, 0.02, 0.02, C(0xb0b0a8), 1);
    R.curtain = (() => { const w = 1.34, hh = 1.48, g = new THREE.PlaneGeometry(w, hh, 60, 2), p = g.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, ph = u * Math.PI * 2 * 6, y = p.getY(i) / hh + 0.5, k = 0.8 + 0.2 * y; p.setZ(i, Math.sin(ph) * 0.045 * (0.35 + 0.65 * y)); const sh = 0.8 + 0.2 * Math.cos(ph); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh * (0.9 + 0.1 * k); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const mt = new THREE.MeshStandardMaterial({ color: 0xb4cfd2, vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, transparent: true, opacity: 0.86, emissive: 0x2a4a50, emissiveIntensity: 0.22 }); return dinerMesh(g, mt, RF, 1.44, 1.22, BZ + 0.78, 0, false); })();
    RF.add('metal', cylGeo(0.02, 0.02, 0.2, 6), 1.82, 1.95, BZ + 0.08, C(0xb0b0a8), 0, Math.PI / 2 * 0.0, 0); RF.add('metal', cylGeo(0.05, 0.05, 0.02, 10), 1.82, 1.9, BZ + 0.2, C(0xc0c0b8));
    R.waterMat = new THREE.MeshBasicMaterial({ map: R.rainTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0x8ab8c8 });
    R.water = dinerMesh(cylGeo(0.05, 0.24, 1.35, 12, 1, true), R.waterMat, RF, 1.82, 1.2, BZ + 0.26, 0, false); R.water.visible = false;
    R.steam = []; for (let i = 0; i < 9; i++) { const m = new THREE.MeshBasicMaterial({ map: R.puff, transparent: true, depthWrite: false, opacity: 0, color: 0xdfe8ea }); const s = dinerMesh(new THREE.PlaneGeometry(0.9, 0.9), m, RF, 0.2 + (i % 3 - 1) * 0.5, 1.8, BZ + 0.6 + Math.floor(i / 3) * 0.55, 0, false); s.visible = false; R.steam.push({ mesh: s, mat: m, ph: i * 0.7, x0: s.position.clone() }); } }
  // the room's anchors and the inside test
  M.inside9 = obbOf(RF, -hw, hw, -D, 0); M.pos.room9 = RF.P(1.15, 0, 0.9);
  M.clues.push({ id: 'salt', room: 9, pos: RF.P(WX, 0.97, -0.1), text: 'the line is broken at the window' }, { id: 'mirror', room: 9, pos: RF.P(0.2, 1.6, IZ1 + 0.2), text: 'LEAVE' });
}

function finishRoom9() {
  const M = MOTEL, R = M.R9; if (!R) return;
  M.bGlow.build(M.glowMat, { shadow: false }); M.glowMat.map = M.sheetTex; M.glowMat.emissiveMap = M.sheetTex; M.glowMat.needsUpdate = true;
  // the do-not-disturb card hangs on the handle, outside, and goes wherever the door goes
  { const m = new THREE.Mesh(quadGeo(0.14, 0.2, 1, M.uv.dnd[0], M.uv.dnd[1], M.uv.dnd[2], M.uv.dnd[3]), M.signMat); m.position.set(-0.94, 0.86, 0.05); R.door.add(m); }
}

// ---------------------------------------------------------------- the motel's life: the sign and its stutter, the office hours, the door, Room 9's shower and its bulb
function updateMotel(dt) {
  const M = MOTEL; if (!M.F) return;
  const h = STATE.hour, t = U.time.value, cam = camera.position, night = LOOK.night ?? 0, lamps = LOOK.lamps ?? 0, R = M.R9;
  M.open = isOnHours(h, [7, 23]);
  // ---- the sign: Driftwood hums along; VACANCY is lit except for one dead letter, with a bad connection somewhere in the tubes
  const sOn = isOnHours(h, [16.4, 31.6]) ? 1 : 0, amp = lerp(0.55, 1, Math.min(1, night + 0.3));
  let vAny = 0;
  for (const v of M.vac) { const u = v.n.mat.uniforms.uOn; let f = 1;
    if (v.no) { u.value = 0; continue; }
    if (v.dead) { const k = (t + (v.i * 3.1)) % 31, tw = k > 29.8 && Math.sin(t * 37) > 0.2; f = tw ? 0.55 : 0; }
    else { const s = Math.sin(t * (8.2 + v.i * 1.7) + v.i * 2.3) * Math.sin(t * (3.1 + v.i * 0.6) + 1.3); f = s > 0.93 ? 0.12 : 1; const w = (t * 0.11 + 0.37) % 1; if (v.i === 4 && w > 0.968) f *= Math.sin(t * 61) > 0 ? 1 : 0.2; }
    u.value = sOn * f * amp; vAny = Math.max(vAny, u.value); }
  { const df = (Math.sin(t * 9.0 + 4.0) * Math.sin(t * 5.7) > 0.9) ? 0.35 : 1; for (const n of M.neons) n.mat.uniforms.uOn.value = sOn * df * amp; M.driftLevel = sOn * df; }
  if (M.vacLight) M.vacLight.level = vAny > 0 ? 0.55 + 0.45 * vAny : 0;
  if (M.driftLight) M.driftLight.level = M.driftLevel ?? 0;
  if (M.lampMat) M.lampMat.emissiveIntensity = lamps * 9;
  if (M.glowMat) M.glowMat.emissiveIntensity = lerp(0.35, 1.7, lamps);
  // ---- the office: lit while Lorraine is on, a night bell otherwise
  const op = M.open ? 1 : 0, MM = M.mat;
  if (MM) { MM.carpet.emissiveIntensity = op ? 0.3 : 0.015; MM.wall.emissiveIntensity = op ? 0.24 : 0.015; MM.pane.emissiveIntensity = op ? 0.2 : 0.01; MM.ceil.emissiveIntensity = op ? 0.3 : 0.02; MM.tile.emissiveIntensity = 0; }
  if (M.glassMat) M.glassMat.emissiveIntensity = op && !STATE.indoor ? 0.3 * night : 0;
  if (M.lobbyLights) for (const a of M.lobbyLights) a.level = op;
  if (M.lobbyTubeMat) M.lobbyTubeMat.emissiveIntensity = op ? 1.5 : 0;
  if (M.tvMat) M.tvMat.emissiveIntensity = op ? 0.9 + 0.9 * Math.max(0, Math.sin(t * 2.3) * Math.sin(t * 7.1)) + (Math.sin(t * 19) > 0.8 ? 0.5 : 0) : 0;
  if (M.tvAnchor) M.tvAnchor.level = op ? 0.7 + 0.3 * Math.sin(t * 5.3) : 0;
  if (M.door) { const d = cam.distanceTo(M.doorPos), want = M.open && d < 2.6 ? 1.4 : 0;
    if (want > 0 && M.doorAng < 0.05 && M.bell <= 0) { doorBell(0.45, M.doorPos); M.bell = 1.8; } M.bell -= dt;
    M.doorAng = lerp(M.doorAng, want, 1 - Math.exp(-dt * (want > 0 ? 5 : 2.5))); M.door.rotation.y = M.F.ry + M.doorAng; }
  // ---- Room 9
  if (R) {
    const near = cam.distanceTo(R.doorPos), want = near < 3.2 ? -1.55 : -0.34;
    R.doorAng = lerp(R.doorAng, want, 1 - Math.exp(-dt * (want < -1 ? 2.2 : 0.9))); R.door.rotation.y = R.F.ry + R.doorAng;
    // the porch light over this door: it dies, and comes back, on its own time
    const pOn = lamps > 0.3 && isOnHours(h, [17.4, 30.9]) ? 1 : 0, ph = t * 0.37; let f = 1;
    const dead = (ph % 1) > 0.78 && (ph % 1) < 0.9, stut = Math.sin(t * 29) * Math.sin(t * 4.3) > 0.6; if (dead) f = Math.sin(t * 53) > 0.55 ? 0.6 : 0; else if (stut) f = 0.1;
    R.bulbMat.emissiveIntensity = pOn * f * 2.6; R.porch.level = pOn * f;
    // lamp, TV, the clock radio's red digits and the bathroom light never go off: nobody has been in to switch them
    R.lamp.level = 1; R.bathA.level = 1; R.tvA.level = 0.8 + 0.2 * Math.sin(t * 9); R.tvMat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 13) * Math.sin(t * 3.1); R.snowTex.offset.set(Math.random(), Math.random());
    R.clockMat.emissiveIntensity = Math.sin(t * Math.PI) > 0 ? 1.6 : 0.25;
    // the shower: runs by itself at a quarter past seven and at three in the morning
    const SH = M.shower, wantOn = SH.force != null ? SH.force : (isOnHours(h, [19.05, 19.6]) || isOnHours(h, [3.0, 3.25])) ? 1 : 0;
    SH.on = lerp(SH.on, wantOn, 1 - Math.exp(-dt * 1.4)); SH.steam = lerp(SH.steam, wantOn, 1 - Math.exp(-dt * 0.25));
    R.water.visible = SH.on > 0.05; R.waterMat.opacity = SH.on * 0.55; R.rainTex.offset.y -= dt * 2.6; R.rainTex.offset.x += dt * 0.07;
    R.fogMat.opacity = 0.62 + 0.3 * SH.steam;
    for (const s of R.steam) { const k = (t * 0.12 + s.ph) % 1; s.mesh.visible = SH.steam > 0.03; s.mat.opacity = SH.steam * 0.5 * Math.sin(k * Math.PI); s.mesh.position.y = 1.2 + k * 1.2; s.mesh.rotation.z = s.ph + t * 0.05; s.mesh.scale.setScalar(0.8 + k * 1.0); }
    // the sound of it, through the wall
    if (AUDIO.ctx && AUDIO.ctx.state === 'running' && !M.audioFail) try {
      if (!M.showerNode) { const ctx = AUDIO.ctx, src = tsNoise(ctx, 3.0), f2 = ctx.createBiquadFilter(), g = ctx.createGain(); src.loop = true; f2.type = 'bandpass'; f2.frequency.value = 3400; f2.Q.value = 0.5; g.gain.value = 0; src.connect(f2); f2.connect(g); g.connect(ctx.destination); src.start(); M.showerNode = g; }
      const sp = R.F.P(1.8, 1.5, -6.0), d = cam.distanceTo(sp), inRoom = M.in9, wall = inRoom ? 1 : 0.35; M.showerNode.gain.setTargetAtTime(SH.on * 0.09 * clamp(1 - d / 16, 0, 1) * wall, AUDIO.ctx.currentTime, 0.2);
      if (!M.buzz && AUDIO.ctx) { const ctx = AUDIO.ctx, o = ctx.createOscillator(), f3 = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 118; f3.type = 'bandpass'; f3.frequency.value = 460; f3.Q.value = 5; g.gain.value = 0; o.connect(f3); f3.connect(g); g.connect(ctx.destination); o.start(); M.buzz = g; }
      const ss = M.F.P(3.5, 6.0, -6.4), ds = cam.distanceTo(ss); M.buzz.gain.setTargetAtTime(sOn * (vAny > 0.5 ? 1 : 0.4) * 0.03 * clamp(1 - ds / 24, 0, 1) * (STATE.indoor ? 0.25 : 1), AUDIO.ctx.currentTime, 0.1);
    } catch (e) { M.audioFail = true; console.warn('motel audio off', e.message); }
    const fy = M.y0 + M.FL; M.in9 = cam.y > fy - 0.1 && cam.y < fy + 3.6 && inObb(M.inside9, cam.x, cam.z);
  }
  { const o = M.officeO || (M.officeO = obbOf(M.F, M.office.lx0, M.office.lx1, M.inside.zB, M.inside.zL0));
    M.inOffice = cam.y > M.inside.floor - 0.1 && cam.y < M.inside.floor + 3.6 && inObb(o, cam.x, cam.z); }
  if (M.in9 || M.inOffice) { STATE.indoor = true; if (RAIN.mesh) RAIN.mesh.visible = false; }
}

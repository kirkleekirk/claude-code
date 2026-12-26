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
  R.saltWin = R.saltDoor.clone(); R.saltWin.map = salt(true); roomFill(R.saltDoor); roomFill(R.saltWin);
  // the mirror: fog, and a word wiped through it by a finger. Each letter is drawn stroke by stroke (no retraced paths, so an E stays an E)
  { const c = mkCanvas(256), g = c.getContext('2d'); g.fillStyle = 'rgba(196,206,202,0.78)'; g.fillRect(0, 0, 256, 256); const r = mulberry32(9);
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
  { const W = 256, H = 512, c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(3); g.clearRect(0, 0, W, H);   // threads of water that thin out and break into drops
    for (let i = 0; i < 150; i++) { const x = 2 + r() * (W - 4), y = r() * H, l = 26 + r() * r() * 190, w = 0.7 + r() * 1.1, a = 0.16 + r() * 0.5; for (const o of [0, -H]) { const q = g.createLinearGradient(0, y + o, 0, y + o + l); q.addColorStop(0, 'rgba(210,235,245,0)'); q.addColorStop(0.75, `rgba(214,236,245,${a})`); q.addColorStop(1, 'rgba(235,246,250,0)'); g.fillStyle = q; g.fillRect(x - w / 2, y + o, w, l); } }
    R.rainTex = toTex(c, { srgb: true, repeat: true }); R.rainTex.wrapS = R.rainTex.wrapT = THREE.RepeatWrapping; R.rainTex.repeat.set(1, 1.1); }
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
  sliderWin(RF, WX, 1.52, 1.5, 1.12, { trim, open: true });
  RF.box('trim', 0.57, 1.12, 0.05, 0.09, 2.26, 0.14, trim, 1); RF.box('trim', 1.73, 1.12, 0.05, 0.09, 2.26, 0.14, trim, 1); RF.box('trim', 1.15, 2.22, 0.05, 1.3, 0.1, 0.14, trim, 1);
  RF.box('metal', 1.15, 0.0, -0.1, 1.1, 0.04, 0.24, C(0x8a8a80), 1);       // the threshold
  roomPlate(RF, DX + 0.79, 9);                          // the number plate
  // the bug light over the door: its bulb is switched by code (the porch light on this room is the one that dies)
  RF.box('metal', DX, 2.62, 0.14, 0.2, 0.06, 0.2, C(0x3a3a38), 1);
  R.bulbMat = new THREE.MeshStandardMaterial({ roughness: 0.4, color: 0xcfcabd, emissive: 0xffd890, emissiveIntensity: 0 });
  { const b = dinerMesh(boxGeo(0.12, 0.17, 0.12), R.bulbMat, RF, DX, 2.5, 0.14, 0, false); R.bulb = b; }
  R.porch = addAnchor({ pos: RF.P(DX, 2.4, 0.5), color: new THREE.Color(1.0, 0.82, 0.44), power: 15, distance: 9.5, glow: 0.035, kind: 'porch', group: 'blink' });
  const IZ1 = -D + 0.2, PZ = -4.8;
  // colliders and a floor
  colO(RF, -hw, -1.53, -0.2, 0); colO(RF, -1.53, -0.03, -0.2, 0); colO(RF, -0.03, 0.6, -0.2, 0); colO(RF, 1.7, hw, -0.2, 0); colO(RF, -hw, hw, -D, IZ1 - 0.0);
  colO(RF, -hw, -0.2, PZ - 0.06, PZ + 0.06); colO(RF, 0.7, hw, PZ - 0.06, PZ + 0.06);
  platO(RF, -hw, hw, -D, 0, y0 + FL);
  // ---------- a real window
  dinerMesh(new THREE.PlaneGeometry(1.5, 1.12), M.glassMat, RF, WX, 1.52, -0.08, 0, false).renderOrder = 3;
  // salt, lain along the door's threshold and the window sill. The window line is broken.
  dinerMesh(new THREE.PlaneGeometry(1.1, 0.07).rotateX(-Math.PI / 2), R.saltDoor, RF, DX, 0.03, -0.12, 0.0, false);
  R.gap = [WX, 0.968, -0.1]; R.gapMesh = dinerMesh(new THREE.PlaneGeometry(1.5, 0.07).rotateX(-Math.PI / 2), R.saltWin, RF, WX, 0.968, -0.1, 0.0, false);
  // ---------- the door: a leaf on its hinge at the room's side, ajar, swinging wide when someone comes near
  { const pv = hingedDoor(RF, 1.7, 0, -0.04, 1.08, 2.1, (db, w, h) => { const dc = C(MC.teal), br = C(0x9a7a3c), M2 = new MeshBits(), b = (sx, sy, sz, x, y, z, c) => db.add(boxGeo(sx, sy, sz), x, y, z, 0, c);
      b(w, h, 0.044, -w / 2, h / 2, 0, dc); for (const s of [-1, 1]) { for (const [y0, y1] of [[0.28, 0.9], [1.12, 1.96]]) for (const [a, c, u, v] of [[-w + 0.14, -0.14, y0, y0 + 0.022], [-w + 0.14, -0.14, y1 - 0.022, y1], [-w + 0.14, -w + 0.162, y0, y1], [-0.162, -0.14, y0, y1]]) b(c - a, v - u, 0.01, (a + c) / 2, (u + v) / 2, s * 0.026, dc.clone().multiplyScalar(0.8));   // mouldings on both faces
        b(w - 0.08, 0.17, 0.003, -w / 2, 0.1, s * 0.0235, br); b(0.06, 0.2, 0.004, -w + 0.085, 1.0, s * 0.024, br); db.add(lathe([[0.012, 0], [0.012, 0.028], [0.027, 0.036], [0.03, 0.05], [0.02, 0.064], [0, 0.067]], 14).rotateX(s * Math.PI / 2), -w + 0.085, 1.0, s * 0.024, 0, br); db.add(cylGeo(0.018, 0.018, 0.014, 12).rotateX(Math.PI / 2), -w + 0.085, 1.075, s * 0.03, 0, C(0x6a5428)); db.add(cylGeo(0.012, 0.012, 0.012, 10).rotateX(Math.PI / 2), -w / 2, 1.52, s * 0.026, 0, C(0x14120e)); }
      b(0.12, 0.022, 0.012, -w + 0.12, 1.3, -0.028, br); for (let i = 0; i < 7; i++) b(0.006, 0.014, 0.004, -w + 0.07 + Math.sin(i) * 0.004, 1.285 - i * 0.018, -0.032, br); for (const y of [0.25, 1.05, 1.85]) b(0.03, 0.1, 0.01, -0.006, y, 0.026, br); }, -0.34, roomFill(wetMat({ vcol: true, wetScale: 0, roughness: 0.5 })));
    R.door = pv; R.doorAng = -0.34; R.doorPos = RF.P(1.15, 1.0, 0.3); R.doorW = 1.08; }
  // ---------- everything inside: see 05x_motel_inside.js. The real lights stay weak: the rooms carry their own
  const BZ = IZ1; room9Inside(RF, R); bath9Inside(RF, R);
  R.lamp = addAnchor({ pos: RF.P(1.8, 1.0, -4.45), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1.0, 0.72, 0.4), power: 12, angle: 1.45, penumbra: 0.95, distance: 7, glow: 0.0, kind: 'lamp', group: 'blink' });
  R.tvA = addAnchor({ pos: R.tvPos, color: new THREE.Color(0.62, 0.78, 1.0), power: 4, distance: 5, glow: 0.0, kind: 'tv', group: 'blink', flicker: 0.5 });
  R.key = addAnchor({ pos: RF.P(0.35, 1.95, -1.9), color: new THREE.Color(1.0, 0.8, 0.55), power: 5.5, distance: 6, glow: 0.0, kind: 'lamp', group: 'blink' }); R.key.level = 0; R.key.first = true;   // only in scenes: somebody in the doorway
  R.bathA = addAnchor({ pos: RF.P(0.2, 2.12, -6.12), dir: RF.D(0, -0.62, 0.78), color: new THREE.Color(1.0, 0.9, 0.72), power: 13, angle: 1.35, penumbra: 0.9, distance: 6, glow: 0.0, kind: 'fluor', group: 'blink' });
  colLow(RF, 0.18, hw, -3.99, -2.45, 0.66);   // the bed
  { // the curtain, and the water behind it
    R.curtain = (() => { const w = 1.34, hh = 1.48, g = new THREE.PlaneGeometry(w, hh, 60, 2), p = g.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, ph = u * Math.PI * 2 * 6, y = p.getY(i) / hh + 0.5, k = 0.8 + 0.2 * y; p.setZ(i, Math.sin(ph) * 0.045 * (0.35 + 0.65 * y)); const sh = 0.8 + 0.2 * Math.cos(ph); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh * (0.9 + 0.1 * k); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const mt = new THREE.MeshStandardMaterial({ color: 0xb4cfd2, vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, transparent: true, opacity: 0.86, emissive: 0x2a4a50, emissiveIntensity: 0.0 }); return dinerMesh(g, roomFill(mt), RF, 1.44, 1.22, BZ + 0.76, 0, false); })();
    R.waterMat = new THREE.MeshBasicMaterial({ map: R.rainTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0x8ab8c8 });
    R.water = dinerMesh(BGU.mergeGeometries([cylGeo(0.045, 0.23, 1.35, 20, 1, true), cylGeo(0.03, 0.13, 1.35, 14, 1, true).rotateY(1.3)]), R.waterMat, RF, 1.82, 1.2, BZ + 0.26, 0, false); R.water.visible = false;
    R.steam = []; for (let i = 0; i < 9; i++) { const m = new THREE.MeshBasicMaterial({ map: R.puff, transparent: true, depthWrite: false, opacity: 0, color: 0xdfe8ea }); const s = dinerMesh(new THREE.PlaneGeometry(0.9, 0.9), m, RF, 0.2 + (i % 3 - 1) * 0.5, 1.8, BZ + 0.6 + Math.floor(i / 3) * 0.55, 0, false); s.visible = false; R.steam.push({ mesh: s, mat: m, ph: i * 0.7, x0: s.position.clone() }); } }
  // the room's anchors and the inside test
  M.inside9 = obbOf(RF, -hw, hw, -D, 0); M.pos.room9 = RF.P(1.15, 0, 0.9);
  M.clues.push({ id: 'salt', room: 9, pos: RF.P(WX, 0.97, -0.1), text: 'the line is broken at the window' });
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
  const op = M.open ? 1 : 0;
  if (M.glassMat) M.glassMat.emissiveIntensity = op && !STATE.indoor ? 0.04 * night : 0;
  { const O = DRIFT.office; if (O) { const want = op ? 1 : 0.012; O.level += (want - O.level) * (dt > 0 ? 1 - Math.exp(-dt * 4) : 1); O.night = op ? 0.75 + 0.3 * Math.sin(t * 2.3) * Math.sin(t * 7.1) + (Math.sin(t * 0.7) > 0.6 ? 0.25 : 0) : 0.0; if (DRIFT.hands) { DRIFT.hands[0].rotation.z = -(h % 12) / 12 * 6.28318; DRIFT.hands[1].rotation.z = -(h % 1) * 6.28318; } } }
  if (M.lobbyLights) for (const a of M.lobbyLights) a.level = op;
  if (M.door) { const d = ME.distanceTo(M.doorPos), want = M.open && d < 2.6 ? 1.4 : 0;
    if (want > 0 && M.doorAng < 0.05 && M.bell <= 0) { doorBell(0.45, M.doorPos); M.bell = 1.8; } M.bell -= dt;
    M.doorAng = lerp(M.doorAng, want, 1 - Math.exp(-dt * (want > 0 ? 5 : 2.5))); M.door.rotation.y = M.F.ry + M.doorAng; }
  // ---- Room 9
  if (R) {
    const near = ME.distanceTo(R.doorPos), shut = room9Shut(), want = shut ? 0 : M.hold9 ?? (near < 3.2 ? -1.55 : -0.34); if (shut) R.doorAng = 0;
    R.doorAng = lerp(R.doorAng, want, 1 - Math.exp(-dt * (want < -1 ? 2.2 : 0.9))); R.door.rotation.y = R.F.ry + R.doorAng;
    // the porch light over this door: it dies, and comes back, on its own time
    const pOn = lamps > 0.3 && isOnHours(h, [17.4, 30.9]) ? 1 : 0, ph = t * 0.37; let f = 1;
    const dead = (ph % 1) > 0.78 && (ph % 1) < 0.9, stut = Math.sin(t * 29) * Math.sin(t * 4.3) > 0.6; if (dead) f = Math.sin(t * 53) > 0.55 ? 0.6 : 0; else if (stut) f = 0.1;
    R.bulbMat.emissiveIntensity = pOn * f * 2.6; R.porch.level = pOn * f;
    // lamp, TV, the clock radio's red digits and the bathroom light never go off: nobody has been in to switch them
    const dim = M.dim ?? 1; R.lamp.level = dim; R.bathA.level = 1; if (DRIFT.nine) DRIFT.nine.level = dim; if (DRIFT.nine) DRIFT.nine.night = 0.8 + 0.25 * Math.sin(t * 13) * Math.sin(t * 3.1) + 0.15 * Math.sin(t * 29); R.tvA.level = 0.8 + 0.2 * Math.sin(t * 9); R.tvMat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 13) * Math.sin(t * 3.1); R.snowTex.offset.set(Math.random(), Math.random());
    R.clockMat.emissiveIntensity = Math.sin(t * Math.PI) > 0 ? 1.6 : 0.25;
    // the shower: runs by itself at a quarter past seven and at three in the morning
    const SH = M.shower, wantOn = SH.force != null ? SH.force : room9Shut() ? 0 : (isOnHours(h, [19.05, 19.6]) || isOnHours(h, [3.0, 3.25])) ? 1 : 0;
    SH.on = lerp(SH.on, wantOn, 1 - Math.exp(-dt * 1.4)); SH.steam = lerp(SH.steam, wantOn, 1 - Math.exp(-dt * 0.25));
    R.water.visible = SH.on > 0.05; R.waterMat.opacity = SH.on * 0.55; R.rainTex.offset.y -= dt * 2.6; R.rainTex.offset.x += dt * 0.07;
    glassStep(dt); R.fogMat.opacity = (0.62 + 0.3 * SH.steam) * GLASS.k;
    for (const s of R.steam) { const k = (t * 0.12 + s.ph) % 1; s.mesh.visible = SH.steam > 0.03; s.mat.opacity = SH.steam * 0.16 * Math.sin(k * Math.PI) * (SH.steam > 0.03 ? 0.25 + 0.75 * smooth(0.35, 1.3, s.mesh.getWorldPosition(_b9v).distanceTo(camera.position)) : 1); s.mesh.position.y = 1.2 + k * 1.2; s.mesh.rotation.z = s.ph + t * 0.05; s.mesh.scale.setScalar(0.8 + k * 1.0); }
    // the sound of it, through the wall
    if (audioOn() && !M.audioFail) try {
      if (!M.showerNode || M.showerNode.context !== AUDIO.ctx) { const src = tsNoise(AUDIO.ctx, 3.0), g = gn(0); src.loop = true; chain(src, bq('bandpass', 3400, 0.5), bq('lowpass', 7600), g, AUDIO.master); src.start(); M.showerNode = g; }
      const sp = R.F.P(1.8, 1.5, -6.0), d = cam.distanceTo(sp), inRoom = M.in9, wall = inRoom ? 1 : 0.35; M.showerNode.gain.setTargetAtTime(SH.on * 0.09 * clamp(1 - d / 16, 0, 1) * wall, AUDIO.ctx.currentTime, 0.2);
      if (!M.buzz || M.buzz.context !== AUDIO.ctx) M.buzz = neonHum(118);
      const ss = M.F.P(3.5, 6.0, -6.4), ds = cam.distanceTo(ss); M.buzz.gain.setTargetAtTime(sOn * (vAny > 0.5 ? 1 : 0.4) * 0.045 * Math.pow(clamp(1 - ds / 24, 0, 1), 1.6), AUDIO.ctx.currentTime, 0.1);
    } catch (e) { M.audioFail = true; console.warn('motel audio off', e.message); }
    const fy = M.y0 + M.FL; M.in9 = cam.y > fy - 0.1 && cam.y < fy + 3.6 && inObb(M.inside9, cam.x, cam.z);
  }
  { const o = M.officeO || (M.officeO = obbOf(M.F, M.office.lx0, M.office.lx1, M.inside.zB, M.inside.zL0));
    M.inOffice = cam.y > M.inside.floor - 0.1 && cam.y < M.inside.floor + 3.6 && inObb(o, cam.x, cam.z); }
  if (M.in9 || M.inOffice) STATE.indoor = true;
}

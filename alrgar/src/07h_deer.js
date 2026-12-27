// =====================================================================================
// DEER — black-tailed does where the woods meet the road. Lamps find their eyes long before they find the deer.
//   deerHere([{ x, z, yaw, size }]) puts them there (missions), deerGone() takes them away. They lift their heads for a car, their eyes throw its light back,
//   and when something comes too close they go, the way their kind goes: all four feet at once.
//   One body, drawn with the dogs' skin (hidePatch) from the dogs' picture of bones (ANIM.data).
// =====================================================================================
const DEER = { list: [], set: null, max: 6, eye: [0.05, 1.214, 0.79], n: 10 };
const EB = { body: 0, neck: 1, head: 2, earL: 3, earR: 4, fu: 5, fl: 6, hu: 7, hl: 8, tail: 9 };
const EJ = { mid: [0, 0.72, -0.05], neck: [0, 0.82, 0.38], head: [0, 1.16, 0.68], ear: [0.042, 1.262, 0.685], fu: [0, 0.68, 0.3], fl: [0, 0.405, 0.302], hu: [0, 0.74, -0.42], hl: [0, 0.425, -0.565], tail: [0, 0.865, -0.575] };
function deerGeo(cell) {
  const F = new Flesh(), G = new Flesh(), H = new Hide(), b = EB, two = (n) => [n, n];
  // ribs, belly drawn up toward the loin, withers, croup
  F.egg(b.body, [0, 0.7, 0.17], [0.134, 0.2, 0.27], 0.07, { soft: 0.12 }).cone(b.body, [0, 0.745, 0.18], [0, 0.785, -0.26], 0.15, 0.112, 0.08, { sx: 0.8, soft: 0.12 }).egg(b.body, [0, 0.862, 0.24], [0.05, 0.062, 0.16], 0.06).egg(b.body, [0, 0.775, -0.42], [0.118, 0.148, 0.185], 0.06, { soft: 0.1 }).egg(b.body, [0, 0.66, 0.4], [0.085, 0.12, 0.1], 0.06, { soft: 0.1 });
  F.cone(b.neck, [0, 0.8, 0.4], [0, 1.15, 0.665], 0.112, 0.056, 0.07, { sx: 0.76, soft: 0.1 }).cone(b.neck, [0, 0.7, 0.45], [0, 1.05, 0.65], 0.07, 0.05, 0.07, { sx: 0.8, soft: 0.09 });
  // shoulder and forearm; thigh, stifle and the long tendon down to the hock
  F.egg(two(b.fu), [0.088, 0.67, 0.3], [0.046, 0.125, 0.092], 0.05, { soft: 0.07 }).cone(two(b.fu), [0.09, 0.6, 0.285], [0.088, 0.4, 0.302], 0.05, 0.026, 0.035, { soft: 0.05 });
  F.egg(two(b.hu), [0.082, 0.7, -0.4], [0.052, 0.165, 0.135], 0.05, { rot: [0.2, 0, 0], soft: 0.07 }).cone(two(b.hu), [0.09, 0.585, -0.375], [0.088, 0.44, -0.545], 0.066, 0.026, 0.04, { soft: 0.05 }).cone(two(b.hu), [0.084, 0.62, -0.51], [0.086, 0.43, -0.585], 0.034, 0.014, 0.04, { soft: 0.05 });
  // head: skull, brow, cheek, a long narrow face
  G.cone(b.neck, [0, 1.0, 0.56], [0, 1.15, 0.665], 0.074, 0.055, 0.04, { sx: 0.78, soft: 0.06 }).egg(b.head, [0, 1.212, 0.72], [0.054, 0.058, 0.082], 0.03, { rot: [0.35, 0, 0], soft: 0.04 }).cone(b.head, [0, 1.19, 0.77], [0, 1.107, 0.93], 0.046, 0.0235, 0.03, { soft: 0.04 }).egg([b.head, b.head], [0.03, 1.165, 0.745], [0.026, 0.04, 0.056], 0.03).egg(b.head, [0, 1.106, 0.944], [0.0235, 0.021, 0.02], 0.014).egg([b.head, b.head], [0.033, 1.237, 0.77], [0.021, 0.013, 0.03], 0.014);
  G.cut([0.05, 1.214, 0.792], [0.013, 0.012, 0.017], 0.012);
  const coat = lin(0x5b4a3a), back = lin(0x3a2f27), pale = lin(0xa89a86), white = lin(0xd2cabb), leg = lin(0x7a6046), black = lin(0x0d0b0a), grey = lin(0x6e655a), one = (n) => [[n, 1], [0, 0], [0, 0], [0, 0]];
  const wob = (p, s) => fbm(p[0] * s + 3.1, p[1] * s + p[2] * s * 1.3, 3, 71) - 0.5;
  H.add(F.skin([0.24, 0.385, 1.2, -0.68, 0.76], cell), (p, n) => {
    const e = wob(p, 11) * 0.3; let c = mixc(mixc(coat, leg, 0.35 * smooth(0.5, -0.4, n[1])), back, clamp(smooth(0.3, 0.95, n[1]) * 0.8 + e * 1.4 + wob(p, 38) * 0.35, 0, 1)); c = mixc(c, pale, smooth(-0.35, -0.9, n[1]) * smooth(0.72, 0.6, p[1]) * 0.8); c = mixc(c, leg, smooth(0.6, 0.45, p[1]) * 0.8);
    c = mixc(c, white, Math.max(smooth(-0.52, -0.6, p[2]) * smooth(0.075, 0.05, Math.abs(p[0])) * smooth(0.55, 0.66, p[1]) * smooth(-0.3, -0.75, n[2]), smooth(0.86, 0.94, p[1]) * smooth(0.5, 0.56, p[2]) * smooth(0.2, 0.75, n[2]) * smooth(0.05, 0.03, Math.abs(p[0])) * smooth(1.1, 1.02, p[1]))); return { bones: F.pull(...p), col: c, kind: 0 };
  });
  H.add(G.skin([0.09, 1.02, 1.3, 0.58, 0.98], cell * 0.56), (p, n) => {
    const u = clamp((p[2] - 0.7) / 0.24, 0, 1), eye = Math.hypot(Math.abs(p[0]) - 0.05, p[1] - 1.214, p[2] - 0.79); let c = mixc(coat, grey, smooth(0.1, 0.7, u)); c = mixc(c, back, smooth(0.35, 0.8, n[1]) * smooth(0.5, 0.2, u) * smooth(1.17, 1.21, p[1]) * 0.8); c = mixc(c, white, Math.max(smooth(0.032, 0.02, eye) * 0.55, smooth(-0.25, -0.7, n[1]) * smooth(0.2, 0.5, u) * 0.8, smooth(0.78, 0.86, u) * smooth(0.98, 0.93, u) * 0.75));
    c = mixc(c, black, Math.max(smooth(0.018, 0.0145, eye), smooth(0.948, 0.956, p[2]) * smooth(1.092, 1.1, p[1]))); return { bones: G.pull(...p), col: c, kind: p[2] > 0.95 && p[1] > 1.095 ? 1 : 0 };
  });
  for (const s of [1, -1]) {
    H.add(ballSkin([DEER.eye[0] * s * 0.955, DEER.eye[1], DEER.eye[2]], 0.0152, 10), () => ({ bones: one(b.head), col: lin(0x120b07), kind: 2 }));
    // ears nearly as long as the face: the kind is named for its tail, but known by these
    { const E = [[0, 0.013, 0.012], [0.035, 0.026, 0.013], [0.085, 0.041, 0.011], [0.13, 0.038, 0.008], [0.17, 0.023, 0.006], [0.196, 0.005, 0.003]], d = [0.78 * s, 0.6, -0.16], X = [0.52 * s, -0.75, 0.42], Y = [0.3 * s, -0.36, -0.88]; H.add(ringSkin(E.map(([l, w, t]) => ({ c: d.map((v, i) => v * l + EJ.ear[i] * (i ? 1 : s)), X: X.map((v) => v * w), Y: Y.map((v) => v * t) })), 10), (p, n) => ({ bones: one(s > 0 ? b.earL : b.earR), col: mixc(mixc(coat, back, 0.4), lin(0x9a8878), smooth(0.2, 0.7, n[2])), kind: 0 })); }
    // the thin lower legs, with knee, hock, dew claws and hoof
    const f = [[0.088, 0.43, 0.302, 0.0255], [0.088, 0.39, 0.305, 0.0262], [0.088, 0.34, 0.3, 0.0185], [0.088, 0.2, 0.299, 0.0152], [0.088, 0.115, 0.302, 0.0172], [0.088, 0.075, 0.314, 0.0158], [0.088, 0.05, 0.325, 0.021]], h = [[0.088, 0.47, -0.545, 0.0265], [0.088, 0.43, -0.575, 0.0265], [0.088, 0.37, -0.567, 0.0205], [0.088, 0.22, -0.54, 0.0165], [0.088, 0.12, -0.522, 0.0185], [0.088, 0.078, -0.51, 0.0165], [0.088, 0.05, -0.5, 0.021]];
    for (const [L, k] of [[f, b.fl], [h, b.hl]]) { const e = L[L.length - 1]; H.add(ropeSkin(L.map((q) => [q[0] * s, ...q.slice(1)]), 8), (p) => ({ bones: one(k), col: mixc(leg, back, smooth(0.14, 0.08, p[1]) * 0.6), kind: 0 }));
      for (const o of [-0.0105, 0.0105]) H.add(ropeSkin([[e[0] * s + o, 0.058, e[2] - 0.004, 0.0125, 0.02], [e[0] * s + o, 0.022, e[2] + 0.012, 0.0138, 0.026], [e[0] * s + o * 0.9, 0.002, e[2] + 0.017, 0.0135, 0.029]], 7), () => ({ bones: one(k), col: lin(0x15110e), kind: 6 })); }
  }
  H.add(ropeSkin([[0, 0.865, -0.575, 0.026, 0.018], [0, 0.825, -0.622, 0.036, 0.02], [0, 0.755, -0.645, 0.036, 0.018], [0, 0.69, -0.652, 0.012, 0.008]], 8), (p, n) => ({ bones: one(b.tail), col: n[2] < 0.1 ? back : white, kind: 0 })); return H.geo();
}
function buildDeer() {
  if (!ANIM.mats) return; const g = deerGeo(P().tex < 1024 ? 0.025 : 0.02), row = new THREE.InstancedBufferAttribute(new Float32Array(DEER.max * 2), 2); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', row); g.instanceCount = 0; const m = new THREE.Mesh(g, ANIM.mats.skin); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; scene.add(m); DEER.set = { m, row };
  DEER.M = Array.from({ length: DEER.n }, () => new THREE.Matrix4());
}
function deerHere(list) { DEER.list = list.slice(0, DEER.max).map((q, i) => ({ pos: new THREE.Vector3(q.x, drawnHeight(q.x, q.z), q.z), yaw: q.yaw, size: q.size || 1, out: q.out ?? q.yaw, st: 'graze', k: 0, t: i * 1.7, ny: 0, up: 0, hop: 0, seed: i * 2.3 + 0.7, gone: 0, hold: !!q.hold, wait: 0.15 + i * 0.35 })); }
function deerGone() { DEER.list.length = 0; }
const _deW = new THREE.Matrix4(), _deQ = new THREE.Quaternion(), _deE = new THREE.Euler(), _deV = new THREE.Vector3(), _deS = new THREE.Vector3(), _deD = new THREE.Vector3();
function drawDeer(dt) {   // called by updateDogs, which has just emptied the picture of bones
  const D = DEER, set = D.set; if (!set) return; const car = DRIVE.on || DRIVE.lit, cx = DRIVE.on ? DRIVE.p.x : ME.x, cz = DRIVE.on ? DRIVE.p.z : ME.z; let n = 0;
  for (const d of D.list) {
    d.t += dt; if (d.gone) continue; const dx = cx - d.pos.x, dz = cz - d.pos.z, far = Math.hypot(dx, dz);
    if (d.st === 'graze' && far < 62 && (d.wait -= dt) < 0) d.st = 'look'; if (d.st === 'look' && !d.hold && (far < (DRIVE.on ? 13 : 11) || D.scare)) { d.st = 'go'; d.wait = d.seed % 0.6; }
    if (d.st === 'go' && (d.wait -= dt) < 0) { d.yaw = lerpAngle(d.yaw, d.out, 1 - Math.exp(-dt * 4)); d.hop += dt * 1.9; const air = Math.sin(Math.PI * (d.hop % 1)); d.v = lerp(d.v || 0, 7.2, 1 - Math.exp(-dt * 3)) * (air > 0.12 ? 1 : 0.8); d.pos.x += Math.sin(d.yaw) * d.v * dt; d.pos.z += Math.cos(d.yaw) * d.v * dt; if ((d.run = (d.run || 0) + d.v * dt) > 46) { d.gone = 1; continue; } }
    d.pos.y = drawnHeight(d.pos.x, d.pos.z); if (far > 110 || n >= D.max || ANIM.used >= ANIM.rows || (far > 14 && !inSight(d.pos.x, d.pos.y + 0.7, d.pos.z, 2.5))) continue;
    const look = d.st !== 'graze', want = look ? 1 : 0, s = 1 - Math.exp(-dt * (look ? 7 : 2)); d.up += (want - d.up) * s; const rel = clamp(wrapA(Math.atan2(dx, dz) - d.yaw), -1.5, 1.5) * (d.st === 'look' ? 1 : 0); d.ny += (rel - d.ny) * (1 - Math.exp(-dt * 5));
    const go = d.v ? Math.min(1, d.v / 5) : 0, ph = d.hop % 1, air = go * Math.sin(Math.PI * ph), tip = go * Math.cos(Math.PI * ph) * 0.2, gz = 1 - d.up, chew = gz * 0.04 * Math.sin(d.t * 5.2 + d.seed), M = D.M, b = EB, J = EJ, ear = 0.16 * Math.max(0, Math.sin(d.t * 0.9 + d.seed)) * Math.sin(d.t * 13), fl = -1.0 * air, hl = 0.75 * air - 0.5 * go * Math.max(0, Math.cos(Math.PI * ph)) * 0.3;
    turnAt(M[b.body], null, J.mid, -tip, 0, 0, 0, 0.62 * air); turnAt(M[b.neck], M[b.body], J.neck, 1.28 * gz + 0.32 * go + chew * 0.3, d.ny * 0.62, 0); turnAt(M[b.head], M[b.neck], J.head, 0.42 * gz - 0.25 * go + chew, d.ny * 0.42, 0.06 * Math.sin(d.t * 0.37 + d.seed) * d.up); for (const s2 of [1, -1]) turnAt(M[s2 > 0 ? b.earL : b.earR], M[b.head], [J.ear[0] * s2, J.ear[1], J.ear[2]], 0, (look ? -0.35 : 0.15) * s2 + ear * (s2 > 0 ? 1 : 0.4), 0);
    turnAt(M[b.fu], M[b.body], J.fu, 0.55 * fl); turnAt(M[b.fl], M[b.fu], J.fl, 1.5 * air); turnAt(M[b.hu], M[b.body], J.hu, 0.9 * hl); turnAt(M[b.hl], M[b.hu], J.hl, 0.35 * air); turnAt(M[b.tail], M[b.body], J.tail, go * 1.9 + (look ? 0.12 : 0) + 0.25 * Math.max(0, Math.sin(d.t * 1.3 + d.seed) - 0.8) * Math.sin(d.t * 22), 0, 0);
    { const e = 0.35, a = drawnHeight(d.pos.x + Math.sin(d.yaw) * e, d.pos.z + Math.cos(d.yaw) * e), c = drawnHeight(d.pos.x - Math.sin(d.yaw) * e, d.pos.z - Math.cos(d.yaw) * e); _deE.set(Math.atan2(c - a, 2 * e), d.yaw, 0, 'YXZ'); _deW.compose(_deV.set(d.pos.x, (a + c) / 2 - 0.012, d.pos.z), _deQ.setFromEuler(_deE), _deS.setScalar(d.size)); }
    const row = ANIM.used++, A = ANIM.data; let o = row * ANIM.W * 4; for (let i = 0; i < D.n; i++) { const e = M[i].premultiply(_deW).elements; for (let r = 0; r < 3; r++) { A[o++] = e[r]; A[o++] = e[r + 4]; A[o++] = e[r + 8]; A[o++] = e[r + 12]; } } set.row.setXY(n++, row, 0);
    if (far < 34) { shadeSlope(d.pos.x, d.pos.z, d.pos.y); layShade(d.pos.x, d.pos.y, d.pos.z, d.yaw, 0.7 * d.size, 1.5 * d.size, 0.55 * (1 - smooth(24, 34, far)) * (1 - air)); } deerEyes(d, M[b.head], car);
  }
  set.m.visible = n > 0; set.m.geometry.instanceCount = n; if (n) { set.row.needsUpdate = true; ANIM.tex.needsUpdate = true; } D.scare = false;
}
function deerEyes(d, H, car) {   // light goes back the way it came: seen by whoever sits, or hangs, near the lamps
  const v = _deD, c = camera.position; for (const s of [1, -1]) {
    if (GLINT.n >= GLINT.max) return; v.set(DEER.eye[0] * s, DEER.eye[1], DEER.eye[2]).applyMatrix4(H); const dx = c.x - v.x, dy = c.y - v.y, dz = c.z - v.z, l = Math.hypot(dx, dy, dz); let lit = 0;
    if (car && DRIVE.lit) { const p = DRIVE.p, lx = v.x - p.x, lz = v.z - p.z, m = Math.hypot(lx, lz) || 1; lit = smooth(0.72, 0.93, (lx * Math.sin(DRIVE.yaw) + lz * Math.cos(DRIVE.yaw)) / m) * Math.exp(-m * 0.014) * smooth(0.9, 0.985, (-lx * dx - lz * dz) / (m * Math.hypot(dx, dz) || 1)); }
    if (flashOn) { camera.getWorldDirection(_deV); lit = Math.max(lit, smooth(0.9, 0.975, -(dx * _deV.x + dy * _deV.y + dz * _deV.z) / l) * Math.exp(-l * 0.022)); } if (lit < 0.01) continue;
    _deV.set(0.45 * s, 0, 1).transformDirection(H); const face = smooth(0.25, 0.75, (_deV.x * dx + _deV.y * dy + _deV.z * dz) / l), wink = (d.t * 0.31 + d.seed) % 1 < 0.035 ? 0 : 1; if (face * wink <= 0) continue; const n = GLINT.n++, k = 0.05 / l; GLINT.p.setXYZ(n, v.x + dx * k, v.y + dy * k, v.z + dz * k); GLINT.i.setX(n, 11 * lit * face);
  }
}

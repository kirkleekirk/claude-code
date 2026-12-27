// =====================================================================================
// IN AND OUT OF THE DEACON — one movement of 3.2 seconds, in the car's own space: hand on the handle, the door swings, left foot up to
// the car, right foot over the sill, down and in with the head tucked under the roof, left foot after it, hand on the armrest, door shut.
// Getting out is the same movement backwards. As with walking, the feet come first (IO.L, IO.R: where and when they stand), then hips,
// body and hands. DRIVE.act is what is going on: { kind: 'walk' to the door | 'in' | 'out', t: where in the movement }.
// ioStart/ioOut begin it, ioStep moves it on, ioPose poses Wade (drawn by wadeAtWheel). If the door cannot open they return false and
// 08e_deacon.js does it the quick way.
// =====================================================================================
const IO = { T: 3.2, SIT: 2.05, FREE: 1.95, R: new Float32Array(153), P: [0, 0, 0], at: [1.45, -0.52], yaw: -1.08, F: { R: new Float32Array(99), H: [0, 0, 0], on: false }, M: { R: new Float32Array(99), H: [0, 0, 0], k: 0 } };
function ioTrack(K) {   // a smooth line through keys [time, value], never beyond them
  const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m.push(0); for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) { m.push(0); continue; } const a = K[i][0] - K[i - 1][0], b = K[i + 1][0] - K[i][0], w1 = 2 * b + a, w2 = b + 2 * a; m.push((w1 + w2) / (w1 / d[i - 1] + w2 / d[i])); } m.push(0);
  return (t) => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], s = (t - K[i][0]) / h, q = s * s, c = q * s; return (2 * c - 3 * q + 1) * K[i][1] + (c - 2 * q + s) * h * m[i] + (3 * q - 2 * c) * K[i + 1][1] + (c - q) * h * m[i + 1]; };
}
const IOT = {   // the hips (metres in the car's space), which way he faces, how far he bends and tilts (toward the middle of the car), the door in degrees
  x: ioTrack([[0, 1.45], [0.35, 1.31], [0.72, 1.42], [1.08, 1.272], [1.34, 1.245], [1.58, 1.134], [1.8, 0.994], [2, 0.604], [2.2, 0.36], [2.42, 0.37]]),
  y: ioTrack([[0, 1], [0.35, 0.965], [0.72, 0.985], [1.08, 0.929], [1.34, 0.853], [1.58, 0.644], [1.8, 0.535], [2, 0.516], [2.2, 0.463], [2.42, 0.466]]),
  z: ioTrack([[0, -0.52], [0.35, -0.49], [0.72, -0.5], [1.08, -0.346], [1.34, -0.221], [1.58, -0.106], [1.8, -0.233], [2, -0.226], [2.2, -0.27], [2.42, -0.203]]),
  yaw: ioTrack([[0, -1.08], [0.6, -0.98], [1.1, -0.692], [1.5, -0.155], [1.8, 0.151], [2, 0]]), bend: ioTrack([[0, 0.02], [0.34, 0.4], [0.72, 0.1], [1.1, 0.155], [1.4, 0.171], [1.66, 0.29], [1.86, 0.363], [2.1, 0.617], [2.5, 0]]), tilt: ioTrack([[1.2, 0], [1.4, 0.209], [1.6, 0.381], [1.83, 0.756], [2.06, 0.377], [2.35, 0]]),
  duck: ioTrack([[1.2, 0], [1.4, -0.056], [1.7, -0.164], [1.95, -0.35], [2.3, 0]]), cant: ioTrack([[1.2, 0], [1.4, -0.261], [1.7, -0.485], [1.95, -0.779], [2.3, 0]]), door: ioTrack([[0.38, 0], [0.5, 7], [0.74, 32], [1.0, 60], [1.24, 66], [2.4, 66], [2.62, 50], [2.82, 20], [2.93, 0]]), pull: ioTrack([[2.0, 0], [2.36, 0.64], [2.6, 0.48], [2.95, 0]]),
  h1: ioTrack([[0.04, 0], [0.34, 1], [0.6, 1], [0.86, 0]]), h2: ioTrack([[0.86, 0], [1.24, 1], [1.5, 1], [1.98, 0]]), h3: ioTrack([[1.94, 0], [2.42, 1], [2.88, 1], [3.2, 0]]), wheel: ioTrack([[1.42, 0], [1.84, 1]]),
};
const _ioI = new THREE.Matrix4(), _ioM = new THREE.Matrix4(), _ioQ = [0, 0, 0], _ioS = [0, 0, 0], _ioV = new THREE.Vector3(), _ioW = new THREE.Vector3();
const ioRate = (t, sg) => (sg > 0 ? 1.12 - 0.14 * (1 - smooth(0.15, 0.55, t)) : 1.18) - 0.42 * smooth(1.2, 1.5, t) * (1 - smooth(2.05, 2.4, t));   // how fast the movement runs: letting oneself down takes its time
const ioScale = (t) => lerp(1, 0.94, smooth(1.2, 2.1, t));
const ioDoor = (t) => IOT.door(t) * Math.PI / 180;
function ioSeatFoot(s, K, out) {   // where his feet stand at the wheel (his own space, feet unscaled): left on the floor, right on the pedals
  const D = DRIVE, u = K.h / 1.75, hz = K.J[2], k = smooth(0, 1, D.toBrk); if (s > 0) { out[0] = 0.17 * u; out[1] = K.ankle + 0.03; out[2] = hz + 0.62 * u; out[3] = -0.25; } else { out[0] = -0.13 * (1 - k) * u; out[1] = K.ankle + 0.05 + 0.05 * Math.sin(Math.PI * k) * u; out[2] = hz + (0.66 + 0.02 * D.toe * (1 - k) - 0.05 * Math.sin(Math.PI * k)) * u; out[3] = -0.5 + 0.25 * D.toe; } return out;
}
function ioMan() { const D = DRIVE; if (!D.man) D.man = { ...HERO.body, pose: drivePose, scale: 0.94, drive: true, mode: 'sit', pos: new THREE.Vector3() }; return D.man; }
// ---------------------------------------------------------------- may the door open, and can he stand beside it?
function ioRoom() {
  const D = DRIVE, y = D.p.y; if (Math.abs(D.pp) + Math.abs(D.pr) > 0.3 || (D.wade || 0) > 0.25 || !FOLK.on || !CARSYS.kinds.deacon.door) return false; D.free = true; let ok = true; const p = [0, 0, 0];
  for (const a of [0.35, 0.7, 1.0, 1.15]) for (const r of [0.86, 0.5]) { doorPoint([DOOR.hinge[0], 0.8, DOOR.hinge[1] - r], a, p); carP(...p, _ioV); _ioW.copy(_ioV); _ioV.y = y + CAM.eye; collide(_ioV, 0.05); if (Math.hypot(_ioV.x - _ioW.x, _ioV.z - _ioW.z) > 0.015) ok = false; }
  for (const [x, z] of [[1.45, -0.52], [1.4, -0.12]]) { carP(x, 0, z, _ioV); if (!freeSpot(_ioV.x, _ioV.z, y) || Math.abs(groundHeight(_ioV.x, _ioV.z, y + 0.3) - _ioV.y) > 0.3) ok = false; } D.free = false; return ok;
}
// ---------------------------------------------------------------- to the door, round the nose or the tail if he stands on the other side
function ioStart() {
  const D = DRIVE, H = HERO; if (D.act || !ioRoom()) return false; const p = _ioV.copy(ME).applyMatrix4(_ioI.copy(D.mb).invert()), W = []; if (p.x < 1.2) { const e = p.x > 0 ? Math.sign(p.z || 1) : p.z + 0.5 > 0 ? 1 : -1; if (p.x < 0.9 && Math.abs(p.z) < 2.9) W.push([Math.min(p.x, -1.5), e * 3.15]); W.push([1.62, e * 3.15]); } W.push([1.46, IO.at[1]]);
  D.act = { kind: 'walk', t: 0, W, i: 0, held: true, age: 0, wait: 0 }; H.aimOn = false; USE.a = null; findUse(); return true;
}
function ioLook(dt) {   // the camera comes round so that the car never stands between him and us: it looks along the car toward the nose, from outside past whichever side he is on, and at last over his shoulder into the open door. Whoever turns the view himself keeps it
  const H = HERO, C = CAM, A = DRIVE.act; if (H.view === 2 || dt <= 0) return; if (H.quiet < (A.quiet ?? 0)) A.own = true; A.quiet = H.quiet; if (A.own) return; const D = DRIVE, w = 2.5, x = (ME.x - D.p.x) * Math.cos(D.yaw) - (ME.z - D.p.z) * Math.sin(D.yaw), d = wrapA(D.yaw + Math.PI - 0.42 * clamp(x / 1.3, -0.8, 1) - C.yaw); A.cv = (A.cv || 0) + clamp(w * w * d - 2 * w * (A.cv || 0), -5, 5) * dt; A.cv = clamp(A.cv, -1.8, 1.8); C.yaw = wrapA(C.yaw + A.cv * dt); C.pitch += (-0.16 - C.pitch) * (1 - Math.exp(-dt * 1.6));
}
function ioWalk(dt, f, s) {   // the thumb rests: he goes by himself. Push again and he does as he is told
  const D = DRIVE, H = HERO, A = D.act, push = Math.hypot(f, s) > 0.45; A.age += dt; if (!push) A.held = false; else if (!A.held) { D.act = null; return [f, s, false]; } if (A.age > 7) { D.act = null; driveEnter(false, true); return [0, 0, false]; }
  carP(A.W[A.i][0], 0, A.W[A.i][1], _ioV); let dx = _ioV.x - ME.x, dz = _ioV.z - ME.z, d = Math.hypot(dx, dz); const last = A.i === A.W.length - 1; if (H.view === 2 && last && d < 1.6) { const k = 1 - Math.exp(-dt * 3.2); CAM.yaw = wrapA(CAM.yaw + wrapA(D.yaw + IO.yaw + Math.PI - CAM.yaw) * k); CAM.pitch += (-0.3 - CAM.pitch) * k; }
  if (last && H.view !== 2 && (H.dock || d < 0.95)) {   // the last two steps: his feet go straight to where they will stand at the door, and he turns to it on the way
    ioLook(dt); if (!H.dock) { carP(IO.at[0], 0, IO.at[1], _ioV); H.dock = { x: _ioV.x, z: _ioV.z, yaw: wrapA(D.yaw + IO.yaw) }; } const g = H.body?.g; A.wait += dt; if (H.halt && (H.halt.t > 0 || H.speed < 0.4 && d < 0.1) && Math.abs(wrapA(H.dock.yaw - H.yaw)) < 0.12 && (!g || g.pl[0] && g.pl[1]) || A.wait > 2.4) ioBegin(); return [0, 0, false]; }
  if (last && d < 0.2) { ioLook(dt); const want = D.yaw + IO.yaw, off = H.view === 2 ? 0 : wrapA(want - H.yaw); A.wait += dt; if (H.view !== 2) H.yaw = wrapA(H.yaw + clamp(off, -5.5 * dt, 5.5 * dt)); if ((Math.abs(off) < 0.5 && H.speed < 0.7) || A.wait > 0.7) ioBegin(); return [0, 0, false]; }
  if (!last && d < 0.55) { A.i++; return ioWalk(0, 0, 0); } ioLook(dt); let far = d; for (let k = A.i; k < A.W.length - 1; k++) far += Math.hypot(A.W[k + 1][0] - A.W[k][0], A.W[k + 1][1] - A.W[k][1]); dx /= d; dz /= d; const jog = far > 4.2, m = jog ? 0.45 : last ? clamp(d * 1.5, 0.12, 1) : 1, fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw); return [(dx * fx + dz * fz) * m, (dz * fx - dx * fz) * m, jog];   // round the car at a jog, not at a sprint
}
// ---------------------------------------------------------------- the feet: where they stand and when they move. On the ground a place in the world, in the car a place in the car
const IOBALL = 0.13;   // from the ankle to the ball of the foot, over which the shoe rolls before it lifts
const _ioB = [0, 0, 0];
function ioSpot(x, z, a, K) { carP(x, 0, z, _ioV); return { w: [_ioV.x, groundHeight(_ioV.x, _ioV.z, DRIVE.p.y + 0.35) + K.ankle, _ioV.z], a, tip: 0 }; }
function ioFeet(K, now) {   // now: where both feet are at this moment (ankle, turn, pitch, in the air?), or null when he sits in the car
  const D = DRIVE, b = HERO.body, yaw = D.yaw + IO.yaw, L = [], R = [], P = carP(IO.at[0], 0, IO.at[1], new THREE.Vector3()), as = { pos: P, shift: b ? b.shift : 0 };
  const rest = (i) => { restSpot(as, K, i, yaw, 1, _ioB); return { w: [_ioB[0], groundHeight(_ioB[0], _ioB[1], D.p.y + 0.35) + K.ankle, _ioB[1]], a: wrapA(_ioB[2] - D.yaw), tip: 0 }; }, rs = [rest(0), rest(1)];
  if (now) {   // first both feet to the door: the one in the air, or the one that is further off, goes first
    const far = [0, 1].map((i) => (now[i].air ? 9 : 0) + Math.hypot(now[i].w[0] - rs[i].w[0], now[i].w[2] - rs[i].w[2]) + 0.25 * Math.abs(wrapA(now[i].a - rs[i].a)) + 0.3 * Math.abs(now[i].tip)), one = far[0] > far[1] ? 0 : 1;
    for (const i of [0, 1]) { const F = i ? R : L, first = i === one; F.push({ t0: -1, t1: -1, ...now[i] }); if (far[i] > 0.05) F.push({ t0: first ? 0 : 0.22, t1: first ? 0.26 : 0.5, lift: 0.045, roll: first ? -9 : 0.3, ...rs[i] }); }
  } else { L.push({ t0: -1, t1: -1, ...rs[0] }); R.push({ t0: -1, t1: -1, ...rs[1] }); }
  L.push({ t0: 0.76, t1: 1.12, lift: 0.06, roll: 0.45, ...ioSpot(1.4, -0.13, -0.42, K) }, { t0: 2.0, t1: 2.5, seat: 1, roll: 0.5, via: [[1.2, 0.36, 0.04], [0.98, 0.5, 0.2], [0.72, 0.46, 0.33]] }); R.push({ t0: 1.14, t1: 1.8, seat: -1, roll: 0.55, via: [[1.17, 0.27, -0.33], [1.02, 0.48, 0.0], [0.72, 0.47, 0.26], [0.42, 0.38, 0.42]] });
  IO.L = L; IO.R2 = R;
}
function ioTread(q, tip, o) {   // an ankle over a shoe that stands on the ground and rolls forward to this pitch
  const e = tip - q.tip, y = q.a + DRIVE.yaw, f = IOBALL * Math.cos(q.tip) - 0.06 * Math.sin(q.tip), h = IOBALL * Math.sin(q.tip) + 0.06 * Math.cos(q.tip), c = Math.cos(e), n = Math.sin(e), f1 = f * c - h * n, h1 = f * n + h * c;
  _ioW.set(q.w[0] + (f - f1) * Math.sin(y), q.w[1] + h1 - h, q.w[2] + (f - f1) * Math.cos(y)).applyMatrix4(_ioI); o[0] = _ioW.x; o[1] = _ioW.y; o[2] = _ioW.z; o[3] = q.a; o[4] = tip; return o;
}
function ioFoot(s, K, S, t, out) {   // the ankle now, in his own space: x, y, z, turn, pitch of the shoe, and how much of him it carries
  const L = s > 0 ? IO.L : IO.R2, seat = DK.seat; let i = 0; while (i < L.length - 1 && L[i + 1].t1 <= t) i++; const a = L[i], n = L[i + 1], A = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0];
  const at = (q, o, tip) => { if (!q.seat) return ioTread(q, tip, o); ioSeatFoot(s, K, _ioQ); o[0] = seat[0] + _ioQ[0] * S; o[1] = seat[1] + _ioQ[1] * S; o[2] = seat[2] + _ioQ[2] * S; o[3] = 0.08 * s; o[4] = _ioQ[3]; return o; };
  at(a, A, n ? lerp(a.tip, Math.max(a.tip, n.roll), smooth(Math.max(a.t1, n.t0 - 0.24), n.t0 + 1e-4, t)) : a.tip); for (let c = 0; c < 5; c++) out[c] = A[c];
  if (n && t > n.t0) {
    at(n, B, n.tip); const w = (t - n.t0) / (n.t1 - n.t0), e = n.via ? w * w * (3 - 2 * w) : swingEase(w, 0.2);
    if (n.via) { const P = [A, ...n.via, B], q = e * (P.length - 1), k = Math.min(P.length - 2, q | 0), r = q - k, g = (j) => P[clamp(j, 0, P.length - 1)]; for (let c = 0; c < 3; c++) { const a = g(k - 1)[c], b = g(k)[c], d = g(k + 1)[c], f = g(k + 2)[c]; out[c] = 0.5 * (2 * b + (d - a) * r + (2 * a - 5 * b + 4 * d - f) * r * r + (3 * b - a - 3 * d + f) * r * r * r); } }
    else { for (let c = 0; c < 3; c++) out[c] = lerp(A[c], B[c], e); out[1] += n.lift * Math.sin(Math.PI * w); }
    out[3] = A[3] + wrapA(B[3] - A[3]) * e; out[4] = lerp(A[4], B[4], smooth(0.1, 0.9, w)) + (n.via ? 0.35 : 0.12) * Math.sin(Math.PI * Math.min(1, w * 1.5)) * (w < 0.667 ? 1 : 0);
  }
  out[5] = a.seat ? 0 : (a.t1 < 0 ? 1 : smooth(a.t1, a.t1 + 0.16, t)) * (n ? 1 - smooth(n.t0 - 0.2, n.t0, t) : 1); for (let c = 0; c < 3; c++) out[c] = (out[c] - seat[c]) / S; return out;
}
// ---------------------------------------------------------------- the pose
const _ioL = [0, 0, 0, 0, 0, 0], _ioR = [0, 0, 0, 0, 0, 0], _ioH = [0, 0, 0];
function ioLay(b, F, k) {   // turn bone b toward the turn kept in F
  const o = b * 9, R = _fR; let x0 = lerp(R[o], F[o], k), x1 = lerp(R[o + 3], F[o + 3], k), x2 = lerp(R[o + 6], F[o + 6], k), y0 = lerp(R[o + 1], F[o + 1], k), y1 = lerp(R[o + 4], F[o + 4], k), y2 = lerp(R[o + 7], F[o + 7], k), l = 1 / (Math.hypot(y0, y1, y2) || 1); y0 *= l; y1 *= l; y2 *= l; const d = x0 * y0 + x1 * y1 + x2 * y2; x0 -= d * y0; x1 -= d * y1; x2 -= d * y2; l = 1 / (Math.hypot(x0, x1, x2) || 1); x0 *= l; x1 *= l; x2 *= l;
  R[o] = x0; R[o + 3] = x1; R[o + 6] = x2; R[o + 1] = y0; R[o + 4] = y1; R[o + 7] = y2; R[o + 2] = x1 * y2 - x2 * y1; R[o + 5] = x2 * y0 - x0 * y2; R[o + 8] = x0 * y1 - x1 * y0;
}
function ioReach(J, s, w, p, S, ex, ey, ez, rx, ry, sh = 'thin') {   // this hand goes to a point of the car, its fingers as sh says
  if (w < 0.004) return; fgTo(FOLK.K, s > 0 ? 0 : 1, sh, sh, 1, w); const a = s > 0 ? 5 : 8, Q = _fP, e = (a + 1) * 3, h = (a + 2) * 3, S0 = a * 3, k = smooth(0, 1, w), q = DK.seat, x = (p[0] - q[0]) / S, y = (p[1] - q[1]) / S, z = (p[2] - q[2]) / S; let mx = Q[e] - (Q[S0] + Q[h]) / 2, my = Q[e + 1] - (Q[S0 + 1] + Q[h + 1]) / 2, mz = Q[e + 2] - (Q[S0 + 2] + Q[h + 2]) / 2; const l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
  fIK(J, a, lerp(Q[h], x, k), lerp(Q[h + 1], y, k), lerp(Q[h + 2], z, k), lerp(mx, ex, k), lerp(my, ey, k), lerp(mz, ez, k)); fFollow(a + 2, rx * k, ry * k, 0);
}
function ioPose(p, K, t) {
  const D = DRIVE, A = D.act, J = K.J, S = p.scale, q = A.t, seat = DK.seat, wS = smooth(IO.FREE, 2.56, q), lean = IOT.pull(q), sit = _ioH; drivePose(p, K, t, lean); IO.R.set(_fR); for (let i = 0; i < 51; i++) IO.P[i] = _fP[i];
  if (wS < 1) {
    const fade = A.kind === 'in' ? 1 - smooth(0, 0.6, q) : 0, off = A.off, yaw = IOT.yaw(q) + off[3] * fade, bend = IOT.bend(q), tilt = IOT.tilt(q), duck = IOT.duck(q), cant = IOT.cant(q), up = A.up * (1 - smooth(1.2, 2.0, q));
    fRot(0, bend * 0.38, yaw, tilt * 0.3); fRot(1, bend * 0.3, 0.05 * bend, tilt * 0.34); fRot(2, bend * 0.34, 0.12 * bend, tilt * 0.36); fRot(3, 0.02 - bend * 0.12 + 0.45 * duck, 0, -tilt * 0.2 + 0.4 * cant); fRot(4, -0.02 - bend * 0.2 + 0.25 * duck, 0, -tilt * 0.35 + 0.35 * cant);
    for (const s of [1, -1]) { fRot(s > 0 ? 5 : 8, 0.03 - bend * 0.35, 0, -0.07 * s, true); fRot(s > 0 ? 6 : 9, -0.16 - bend * 0.25, -0.12 * s, 0, true); fRot(s > 0 ? 7 : 10, -0.06, 0, 0, true); for (const b of s > 0 ? [11, 12, 13] : [14, 15, 16]) fRot(b, 0, 0, 0, true); }
    sit[0] = (IOT.x(q) + off[0] * fade - seat[0]) / S; sit[1] = (IOT.y(q) + off[1] * fade + up - seat[1]) / S; sit[2] = (IOT.z(q) + off[2] * fade - seat[2]) / S; fSolve(J, sit[0], sit[1], sit[2]);
    if (fade > 0 && q < 0.42) { _pA.set(IO.F.R); for (let i = 0; i < 3; i++) _hA[i] = IO.F.H[i]; poseMix(J, smooth(0, 0.42, q)); }
    if (wS > 0) { poseKeep(); _fR.set(IO.R); for (let i = 0; i < 51; i++) _fP[i] = IO.P[i]; poseMix(J, wS); }
  }
  // ---- legs over the feet; a foot that carries him pulls the hips down if it cannot reach
  const L = ioFoot(1, K, S, q, _ioL), R = ioFoot(-1, K, S, q, _ioR), len = legOf(K) * 0.9955; let down = 0; for (const [F, a] of [[L, 11], [R, 14]]) if (F[5] > 0) { const ex = F[0] - _fP[a * 3], ez = F[2] - _fP[a * 3 + 2]; down = Math.max(down, F[5] * (_fP[a * 3 + 1] - F[1] - Math.sqrt(Math.max(0.1, len * len - ex * ex - ez * ez)))); } if (down > 0) for (let b = 0; b < 17; b++) _fP[b * 3 + 1] -= Math.min(down, 0.3);
  for (const [F, s] of [[L, 1], [R, -1]]) { const a = s > 0 ? 11 : 14, k = smooth(1.3, 1.9, q), y = F[3]; fIK(J, a, F[0], F[1], F[2], lerp(Math.sin(y) + 0.09 * s, 0.16 * s, k), lerp(0.1, 1, k), lerp(Math.cos(y), 0.35, k)); fRot(a + 2, F[4], y, 0); for (let i = 0; i < 9; i++) _fR[(a + 2) * 9 + i] = _fL[(a + 2) * 9 + i]; }
  // ---- hands: the handle, the edge of the door, the pull inside; the right one looks for the wheel
  const o = _ioS, th = D.door; doorPoint([DOOR.out[0] + 0.05, DOOR.out[1] + 0.085, DOOR.out[2] - 0.035], th, o); ioReach(J, 1, IOT.h1(q), o, S, 0.55, -0.8, -0.3, 0.25, -0.5); doorPoint([DOOR.edge[0] - 0.1, DOOR.edge[1] - 0.015, DOOR.edge[2] - 0.035], th, o); ioReach(J, 1, IOT.h2(q), o, S, 0.35, -0.9, -0.5, -0.25, 0.5); doorPoint([DOOR.pull[0] - 0.05, DOOR.pull[1] + 0.05, DOOR.pull[2] - 0.07], th, o); ioReach(J, 1, IOT.h3(q), o, S, 0.4, -0.8, -0.6, 0.1, -0.3);
  const wr = IOT.wheel(q); if (wr > 0 && wS < 1) { for (let i = 0; i < 3; i++) o[i] = seat[i] + IO.P[30 + i] * S; ioReach(J, -1, wr, o, S, -0.6, -0.9, -0.3, 0, 0, 'rim'); ioLay(10, IO.R, smooth(0.3, 1, wr)); }
}
const IOE = {   // through his eyes: a calmer way than the head's own, first a look at the handle, then at where he is going to sit, then ahead; a glance at the door while it shuts
  x: ioTrack([[0, 1.45], [0.35, 1.38], [0.75, 1.42], [1.2, 1.3], [1.55, 1.02], [1.85, 0.64], [2.15, 0.41], [2.42, 0.4], [2.62, 0.42], [3.0, DK.eye[0]]]), y: ioTrack([[0, CAM.eye], [0.35, CAM.eye - 0.13], [0.75, CAM.eye - 0.02], [1.2, 1.62], [1.55, 1.36], [1.85, 1.13], [2.15, 1.11], [2.5, DK.eye[1]]]),
  z: ioTrack([[0, -0.52], [0.75, -0.56], [1.2, -0.36], [1.55, -0.16], [1.85, -0.1], [2.15, -0.13], [2.5, DK.eye[2]]]), yaw: ioTrack([[0, -1.0], [0.3, -0.92], [0.8, -0.86], [1.3, -0.62], [1.75, -0.3], [2.1, 0.05], [2.42, 0.5], [2.75, 0.3], [3.12, 0]]), pitch: ioTrack([[0, -0.12], [0.3, -0.66], [0.75, -0.52], [1.25, -0.56], [1.7, -0.42], [2.1, -0.2], [2.42, -0.3], [2.75, -0.2], [3.12, -0.07]]),
};
function ioView(dt) {   // sets the camera of the first person
  const D = DRIVE, C = CAM, t = D.act.t, up = D.act.up * (1 - smooth(1.2, 2.0, t)), k = 1 - Math.exp(-dt * 5.5); carP(IOE.x(t), IOE.y(t) + up, IOE.z(t), camera.position); C.yaw = wrapA(C.yaw + wrapA(D.yaw + Math.PI + IOE.yaw(t) - C.yaw) * k); C.pitch += (IOE.pitch(t) - C.pitch) * k; camera.rotation.set(C.pitch, C.yaw, -0.1 * Math.sin(Math.PI * smooth(1.35, 2.2, t)), 'YXZ');
}
// ---------------------------------------------------------------- from one body to the other: Wade on his feet and Wade in the car's space are the same man
function ioTurn(e, from, to) { for (let b = 0; b < 11; b++) { const o = b * 9; for (let c = 0; c < 3; c++) { const x = from[o + c], y = from[o + 3 + c], z = from[o + 6 + c]; for (let r = 0; r < 3; r++) to[o + r * 3 + c] = e[r] * x + e[4 + r] * y + e[8 + r] * z; } } }   // every bone of the upper body turned by the matrix e
function ioBegin() {   // he stands at the door
  const D = DRIVE, H = HERO, A = D.act; if (H.view === 2 || !H.body) { const y = CAM.yaw + Math.PI, keep = CAM.pitch; heroAt(ME.x, ME.y, ME.z, y); H.body.yaw = y; CAM.pitch = keep; H.cam.copy(camera.position); } const p = H.body, K = FOLK.kinds[p.kind], m = ioMan(); if (flashOn) setFlash(false); H.torch = 0; heroPose(p, K, U.time.value); const g = p.g;
  _ioI.copy(D.mb).invert(); const q = DK.seat, c = Math.cos(H.yaw), s = Math.sin(H.yaw), to = (x, y, z) => _ioV.set(H.p.x + c * x + s * z, H.p.y + y, H.p.z - s * x + c * z).applyMatrix4(_ioI); to(_fP[0], _fP[1], _fP[2]); IO.F.H = [_ioV.x - q[0], _ioV.y - q[1], _ioV.z - q[2]]; const feet = [0, 1].map((i) => { const k = i ? 48 : 39; return { w: [H.p.x + c * _fP[k] + s * _fP[k + 2], H.p.y + _fP[k + 1], H.p.z - s * _fP[k] + c * _fP[k + 2]], a: wrapA(g.a[i] - D.yaw), tip: g.q[i], air: !g.pl[i] }; }); const yaw = wrapA(H.yaw - D.yaw); ioTurn(_ioM.makeRotationY(H.yaw).premultiply(_ioI).elements, _fR, IO.F.R);
  carP(IO.at[0], 0, IO.at[1], _ioW); A.up = clamp(groundHeight(_ioW.x, _ioW.z, D.p.y + 0.35) - _ioW.y, -0.3, 0.3); A.off = [_ioV.x - IOT.x(0), _ioV.y - IOT.y(0) - A.up, _ioV.z - IOT.z(0), wrapA(yaw - IO.yaw)]; m.scale = 1; m.pose = ioPose;
  ioFeet(K, feet); A.kind = 'in'; A.t = 0; H.dock = H.halt = H.nose = p.halt = null; D.moved = true; D.back = false; H.speed = H.anim = H.go = 0; H.v.set(0, 0, 0); if (H.view === 2) camFrom(0.35);
}
function ioOut() {   // sitting at the wheel, the car stands
  const D = DRIVE, K = D.man && FOLK.kinds[D.man.kind]; if (!K || !ioRoom()) return false; _ioI.copy(D.mb).invert(); carP(IO.at[0], 0, IO.at[1], _ioW); D.act = { kind: 'out', t: IO.T, off: [0, 0, 0, 0], up: clamp(groundHeight(_ioW.x, _ioW.z, D.p.y + 0.35) - _ioW.y, -0.3, 0.3) }; ioFeet(K, null); D.man.pose = ioPose; USE.a = null; findUse(); return true;
}
function ioDone() {   // back on his own feet beside the shut door; the first moment still carries the last pose
  const D = DRIVE, H = HERO, m = D.man, K = FOLK.kinds[m.kind]; ioPose(m, K, U.time.value); const q = DK.seat, R = new Float32Array(153), y = D.yaw + IO.yaw; R.set(_fR); const hp = [_fP[0], _fP[1], _fP[2]]; carP(IO.at[0], 0, IO.at[1], _ioW); D.act = null; D.free = true;
  const v = H.view, gx = _ioW.x, gz = _ioW.z; ME.set(gx, groundHeight(gx, gz, D.p.y + 0.35) + CAM.eye, gz); H.p.set(gx, ME.y - CAM.eye, gz); H.v.set(0, 0, 0); CAM.vel.set(0, 0, 0); H.speed = H.anim = H.turn = H.acc = H.bank = H.go = H.look = H.nod = H.idle = 0; H.yaw = wrapA(y); H.toward = H.face = H.halt = H.nose = H.dock = H.body.halt = null; H.let = 1; H.body.g = null; H.body.yaw = H.yaw; D.free = false; m.pose = drivePose; m.scale = 0.94;
  ioTurn(_ioM.makeRotationY(-H.yaw).multiply(D.mb).elements, R, IO.M.R); carP(q[0] + hp[0], q[1] + hp[1], q[2] + hp[2], _ioV).sub(H.p); { const c = Math.cos(H.yaw), s = Math.sin(H.yaw); IO.M.H = [c * _ioV.x - s * _ioV.z, _ioV.y, s * _ioV.x + c * _ioV.z]; } IO.M.k = 1; if (v === 2) { camera.position.copy(ME); H.cam.copy(camera.position); }
}
function ioStop() { const D = DRIVE; if (!D.act) return; D.act = null; if (D.man) { D.man.pose = drivePose; D.man.scale = 0.94; } }
// ---------------------------------------------------------------- one picture of it
function ioTick(dt) {   // the movement itself: time, door, sounds, and the two moments when the car takes over or gives back
  const D = DRIVE, A = D.act, was = A.t, sg = A.kind === 'in' ? 1 : -1; A.t = clamp(A.t + sg * dt * ioRate(was, sg), 0, IO.T); const t = A.t, past = (x) => (was - x) * (t - x) <= 0 && was !== t; _ioI.copy(D.mb).invert(); D.man.scale = ioScale(t); D.door = ioDoor(t);
  if (past(sg > 0 ? 0.36 : 2.93)) D.latch?.(false); if (past(sg > 0 ? 2.93 : 0.38)) { D.latch?.(true); D.vrl += 0.07; D.awake = true; if (sg > 0) { D.run = 0.01; D.click?.(); } } if (past(sg > 0 ? 1.86 : 1.75)) { D.vrl -= 0.16 * sg; D.vy -= 0.09 * sg; D.awake = true; }   // the springs take his weight
}
function ioStep(dt) {   // while he is not (or no longer) at the wheel: from updateCamera
  const D = DRIVE, A = D.act, H = HERO; if (camera.position.distanceToSquared(H.cam) > 1e-5) { ioStop(); return false; } ioTick(dt); const t = A.t; H.dt = dt; H.p.copy(carP(Math.max(IOT.x(t), 1.36), 0, IOT.z(t), _ioV)); H.p.y = groundHeight(H.p.x, H.p.z, D.p.y + 0.35); H.yaw = D.yaw + IOT.yaw(t); ME.copy(H.p); ME.y += CAM.eye; H.show = true;
  if (A.kind === 'in' && t >= IO.SIT) { driveSeat(); return driveStep(0, 0, 0); }
  if (A.kind === 'out' && t <= 0) { ioDone(); if (H.view !== 2) heroStep(dt, 0, 0, false); return true; }
  if (H.view === 2) { ioPose(D.man, FOLK.kinds[D.man.kind], U.time.value); ioView(dt); camBlend(dt); camera.updateMatrixWorld(); H.cam.copy(camera.position); heroTorch(); return true; }
  ioLook(dt); heroCamera(dt); return true;
}
function doorRest(dt) {   // nobody holds it: it falls shut. And his right foot travels between the pedals
  const D = DRIVE, e = 1 - Math.exp(-dt * 16), to = D.brk > D.gas ? 1 : D.gas > 0.02 ? 0 : D.toBrk; D.toBrk += clamp(to - D.toBrk, -7 * dt, 7 * dt); D.toe += (Math.max(D.gas, D.brk) - D.toe) * e; if (D.act && D.act.kind !== 'walk') { D.dome = lerp(D.dome || 0, D.door > 0.12 ? 1 : 0, 1 - Math.exp(-dt * (D.door > 0.12 ? 22 : 1.6))); return; } if (D.door > 0) { D.doorV = Math.min(3.4, (D.doorV || 0) + dt * 7); D.door -= D.doorV * dt; if (D.door <= 0) { D.door = 0; D.latch?.(true); D.vrl += 0.07; D.awake = true; } } else D.doorV = 0; D.dome = lerp(D.dome || 0, D.door > 0.12 ? 1 : 0, 1 - Math.exp(-dt * 1.6)); if (D.dome < 0.004) D.dome = 0;
}

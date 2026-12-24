// =====================================================================================
// PLAYER — Wade Calloway, 38. His body on the townsfolk's skeleton (07e_folk.js) with poses of his own, the way he
// moves (weight, turning, slopes, steps), and the camera that follows over his shoulder.
//   ME        where the player's eyes are. Everything that reacts to the player reads ME, never camera.position
//   HERO      the man himself: p feet, yaw facing (sin, cos), v speed, view 0 close, 1 far, 2 first person
//   Move the camera from outside (a shot, a save, the title) while CAM.mode is 'walk', and he stands there.
// =====================================================================================
const ME = new THREE.Vector3();
const HERO = { p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, turn: 0, speed: 0, anim: 0, go: 0, ph: 0, acc: 0, bank: 0, dir: 0, view: TEST_MODE ? 2 : 0, cam: new THREE.Vector3(1e9, 0, 0), piv: new THREE.Vector3(), boom: 2.4, side: 0.4, aim: 0, aimOn: false, lens: 55, quiet: 9, look: 0, nod: 0, torch: 0, idle: 0, wind: 0, fy: [0, 0], fs: [0, 0], drop: 0, dt: 0.016, body: null, show: false, row: -1, hand: new THREE.Vector3(), beam: new THREE.Vector3(0, 0, 1), locked: false };
const wrapA = (a) => { a = (a + Math.PI) % 6.283185307; return (a < 0 ? a + 6.283185307 : a) - Math.PI; };
const SPRINT = { hip: [[0, 36], [.1, 22], [.24, -4], [.36, -19], [.48, -10], [.66, 44], [.8, 56], [.92, 46], [1, 36]], knee: [[0, 24], [.12, 40], [.3, 16], [.38, 22], [.54, 86], [.66, 112], [.82, 70], [.94, 24], [1, 24]], ankle: [[0, 2], [.12, 18], [.32, -24], [.5, -18], [.75, 4], [1, 2]] };

// ---------------------------------------------------------------- one leg of the stride at this speed: thigh forward, knee bent, foot pitched (radians)
const _leg = [0, 0, 0];
function heroLeg(f, v) {
  const s = smooth(3.3, 5.0, v), w = 1 - smooth(2.0, 3.0, v), j = Math.max(0, 1 - s - w), A = clamp(0.44 + 0.38 * v, 0.5, 1.16); let h = 0, k = 0, a = 0;
  if (w > 0) { h += w * A * fKeys(GAIT.walk.hip, f); k += w * (0.35 + 0.65 * A) * fKeys(GAIT.walk.knee, f); a += w * A * fKeys(GAIT.walk.ankle, f); }
  if (j > 0) { h += j * fKeys(GAIT.jog.hip, f); k += j * fKeys(GAIT.jog.knee, f); a += j * fKeys(GAIT.jog.ankle, f); }
  if (s > 0) { h += s * fKeys(SPRINT.hip, f); k += s * fKeys(SPRINT.knee, f); a += s * fKeys(SPRINT.ankle, f); }
  _leg[0] = h * DEG; _leg[1] = k * DEG; _leg[2] = (-h + k - a) * DEG; return _leg;
}
function heroBones(K) {   // lengths of the leg, once
  const J = K.J, d = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]);
  return K.legs || (K.legs = { a: d(11, 12), b: d(12, 13), z: J[13 * 3 + 2] - J[11 * 3 + 2], x: Math.abs(J[13 * 3]), up: J[1] - J[11 * 3 + 1] });
}
const solePt = (y, th, ankle) => { const c = Math.cos(th), s = Math.sin(th); return y - c * ankle - Math.max(s * 0.15, -s * 0.055); };   // the lowest point of a shoe pitched by th whose ankle is at y
const hop = (ph, v) => { const x = (ph * 2) % 1, k = x > 0.66 ? Math.sin((x - 0.66) / 0.34 * Math.PI) : 0; return k * (0.045 * smooth(2.2, 3.2, v) + 0.03 * smooth(3.4, 5, v)); };   // between two steps a runner is in the air
let STRIDE = null;
function strideLen(v) {   // metres per stride (two steps) at speed v, read off the pose itself: exactly what the foot on the ground travels backwards, so it never slides
  if (!STRIDE) { const K = FOLK.kinds.wade, B = K ? heroBones(K) : { a: 0.44, b: 0.43 }, ank = K ? K.ankle : 0.1; STRIDE = [];
    for (let i = 0; i <= 14; i++) { const sp = i * 0.4, N = 96, q = []; for (let n = 0; n < N; n++) { const [h, k, th] = heroLeg(n / N, sp); q.push([B.a * Math.sin(h) + B.b * Math.sin(h - k), solePt(-(B.a * Math.cos(h) + B.b * Math.cos(h - k)), th, ank)]); }
      let sum = 0, m = 0; for (let n = 0; n < N; n++) { const o = q[(n + N / 2) % N]; if (q[n][1] <= o[1]) { const d = q[n][0] - q[(n + 1) % N][0]; const fly = hop(n / N, sp) > 0.012; if (!fly) { sum += d; m++; } } } STRIDE.push(Math.max(0.55, sum / Math.max(1, m) * N)); } }
  const x = clamp(v / 0.4, 0, 13.99), i = x | 0; return lerp(STRIDE[i], STRIDE[i + 1], x - i);
}

// ---------------------------------------------------------------- the pose: called by drawFolk in place of folkPose
const _hw = new THREE.Vector3();
function heroPose(p, K, t) {
  const H = HERO, J = K.J, g = K.girth, B = heroBones(K), u = K.h / 1.75, dt = H.dt, v = H.anim, m = H.go, ph = H.ph, cs = Math.cos(ph * 6.2832), sn = Math.sin(ph * 6.2832), run = smooth(2.2, 3.2, v), spr = smooth(3.4, 5, v), A = clamp(0.44 + 0.38 * v, 0.5, 1.16) * m, turnIn = H.shuffle || 0;
  const puff = 1.25 + 1.9 * H.wind, breathe = Math.sin(H.air = (H.air || 0) + dt * puff) * (0.011 + 0.024 * H.wind) * (1 - 0.6 * run);
  // ---- legs in a plane of their own: how high the hips ride over the foot that carries
  const F = [0, 0, 0, 0, 0, 0]; let low = 1e9; for (let i = 0; i < 2; i++) { const [h, k, th] = heroLeg(ph + i * 0.5, v), o = i * 3; F[o] = B.a * Math.sin(h) + B.b * Math.sin(h - k); F[o + 1] = -(B.a * Math.cos(h) + B.b * Math.cos(h - k)); F[o + 2] = th; low = Math.min(low, solePt(F[o + 1], th, K.ankle)); }
  const top = hop(ph, v) - low, stand = J[11 * 3 + 1] - 0.014, w1 = Math.sin(t * 0.13 + 2) > 0.1 ? 1 : -1; p.shift = lerp(p.shift ?? w1, w1, 1 - Math.exp(-dt * 1.4)); const q = p.shift * (1 - m), rest = (1 - m);
  let hy = lerp(stand, top, m) + B.up, hx = 0.035 * q + 0.018 * A * sn * (1 - 0.6 * run); const hz = J[2];
  // ---- body: into the speed, into the bend, and against each other from hip to shoulder
  const lean = m * (0.035 + 0.075 * run + 0.13 * spr) + clamp(H.acc * 0.022, -0.1, 0.12), bank = H.bank, ly = H.look, lp = H.nod, tw = (0.075 + 0.05 * run + 0.05 * spr) * A, aim = H.aim;
  fRot(0, lean * 0.35, -tw * cs + 0.05 * q + ly * 0.06 * rest, 0.035 * A * sn * (1 - 0.4 * run) + 0.05 * q + bank * 0.5);
  fRot(1, 0.02 + lean * 0.4, tw * 0.8 * cs + ly * 0.12, -0.03 * A * sn - 0.045 * q + bank * 0.35);
  fRot(2, 0.025 + lean * 0.35 + breathe - lp * 0.1, tw * 1.3 * cs + ly * (0.2 + 0.2 * H.torch), -0.02 * A * sn - 0.02 * q + bank * 0.15);
  fRot(3, 0.02 - lean * 0.35 - lp * 0.25, ly * 0.24 - tw * 0.6 * cs, -bank * 0.4);
  fRot(4, -0.02 - lean * 0.6 - lp * 0.45 + 0.012 * m * Math.cos(ph * 12.566) + 0.03 * Math.sin(t * 0.21) * rest, ly * 0.38 - tw * 0.55 * cs + (0.06 * Math.sin(t * 0.33 + 1) + smooth(4, 7, H.idle) * 0.5 * Math.sin(t * 0.37) * smooth(0.1, 0.5, Math.sin(t * 0.19))) * rest, 0.015 * q - bank * 0.4);
  for (const s of [1, -1]) { const L = s > 0, sw = Math.cos((ph + (L ? 0 : 0.5)) * 6.2832), a = L ? 5 : 8, swing = lerp(0.36, 0.62, run) + 0.3 * spr, back = 0.03 + lean * 0.5;
    fRot(a, m * (swing * Math.min(1, A) * sw + back * 0.6 + 0.1 * run) + 0.03 * rest, (-0.1 - 0.14 * run) * s * m, (-0.02 - 0.05 * rest - 0.06 * run) * s, true);
    fRot(a + 1, -lerp(0.15 + 0.05 * q * s, lerp(0.16 + 0.24 * Math.max(0, -sw), 1.42 + 0.22 * -sw + 0.18 * spr, run), m), -0.12 * s, 0, true); fRot(a + 2, -0.06, 0, 0, true); fRot(L ? 11 : 14, 0, 0, 0, true); fRot(L ? 12 : 15, 0, 0, 0, true); fRot(L ? 13 : 16, 0, 0, 0, true); }
  // ---- feet: along the way he goes, on the ground that is really there
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), sd = Math.sin(H.dir), cd = Math.cos(H.dir), G = [0, 0], X = [0, 0], Z = [0, 0], Y = [0, 0]; let sink = 0;
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, o = i * 3, step = F[o] * m, free = clamp(-q * s, 0, 1) * rest, wide = lerp(B.x + 0.014 + 0.028 * free, B.x * lerp(0.86, 0.5, run), m);
    X[i] = wide * s + step * sd; Z[i] = J[13 * 3 + 2] + step * cd + 0.055 * free * rest; const swingUp = turnIn * Math.max(0, Math.sin((ph + i * 0.5) * 6.2832)) * 0.05; Y[i] = lerp(K.ankle, top + F[o + 1], m) + swingUp;
    const wx = p.pos.x + cy * X[i] + sy * Z[i], wz = p.pos.z - sy * X[i] + cy * Z[i], near = groundHeight(wx, wz, p.pos.y + 0.12) - p.pos.y, slope = Math.atan2(groundHeight(wx + sy * 0.12, wz + cy * 0.12, p.pos.y + 0.12) - groundHeight(wx - sy * 0.1, wz - cy * 0.1, p.pos.y + 0.12), 0.22);
    H.fy[i] = lerp(H.fy[i], clamp(near, -0.42, 0.42), 1 - Math.exp(-dt * 20)); H.fs[i] = lerp(H.fs[i], clamp(slope, -0.6, 0.6), 1 - Math.exp(-dt * 14)); sink = Math.min(sink, H.fy[i]); }
  H.drop = lerp(H.drop, sink, 1 - Math.exp(-dt * 14)); hy += H.drop; fSolve(J, hx, hy, hz);
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, a = i ? 14 : 11, h = a + 2, down = 1 - smooth(0.02, 0.12, Y[i] - K.ankle); fIK(J, a, X[i] + hx * 0.4 * m, Y[i] + H.fy[i], Z[i], 0.1 * s * (1 - run) + sd * 0.5 * m, 0.08, 1); fRot(h, F[i * 3 + 2] * m * Math.max(0.25, cd) - H.fs[i] * down, (0.07 + 0.12 * rest) * s, 0); for (let n = 0; n < 9; n++) _fR[h * 9 + n] = _fL[h * 9 + n]; }
  // ---- the hand with the flashlight
  const reach = (s, w, x, y, z, ex, ey, ez, rx, ry) => { if (w < 0.004) return; const a = s > 0 ? 5 : 8, Q = _fP, e = (a + 1) * 3, h = (a + 2) * 3, S = a * 3, k = smooth(0, 1, w); let mx = Q[e] - (Q[S] + Q[h]) / 2, my = Q[e + 1] - (Q[S + 1] + Q[h + 1]) / 2, mz = Q[e + 2] - (Q[S + 2] + Q[h + 2]) / 2; const l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
    fIK(J, a, lerp(Q[h], x, k), lerp(Q[h + 1], y, k), lerp(Q[h + 2], z, k), lerp(mx, ex, k), lerp(my, ey, k), lerp(mz, ez, k)); fFollow(a + 2, rx * k, ry * k, 0); };
  if (H.torch > 0.003) { const S = 24, c = Math.cos(ly * 0.75), n = Math.sin(ly * 0.75), rx = 0.05 * u, fz = (0.31 + 0.05 * aim) * u, fy = (-0.31 + 0.12 * aim + 0.16 * lp) * u, bob = 0.012 * m * Math.cos(ph * 12.566) * (1 + run); reach(-1, H.torch, _fP[S] + rx * c + fz * n, _fP[S + 1] + fy + bob, _fP[S + 2] - rx * n + fz * c, -0.55, -0.85, -0.45, -0.2, 0); }
}

// ---------------------------------------------------------------- where he stands
function heroAt(x, eyeY, z, yaw) {   // put down here: feet on whatever is under those eyes
  const H = HERO; ME.set(x, eyeY, z); collide(ME, 0.33); const y = groundHeight(ME.x, ME.z, eyeY - CAM.eye + 0.3); H.p.set(ME.x, y, ME.z); ME.y = y + CAM.eye; H.v.set(0, 0, 0); CAM.vel.set(0, 0, 0); H.speed = H.anim = H.turn = H.acc = H.bank = H.go = H.look = H.nod = H.drop = 0; H.fy.fill(0); H.fs.fill(0); H.idle = 0; H.yaw = yaw; H.snap = true;
  if (!H.body) { H.body = { pos: H.p, yaw: 0, phase: 0, scale: 1, seedA: 0.4, kind: FOLK.on && FOLK.kinds.wade ? 'wade' : 'logger', mode: 'hero', pose: heroPose, tint: [[0.150, 0.118, 0.078], [0.60, 0.64, 0.72], [1, 1, 1]], hat: null, hours: [0, 24], top: 0x4a3c2c, pants: 0x2a3a5a, skin: 0xd8a888, hair: 0x33251b, look: 0 }; if (COLLIDERS[0].top === undefined) readWallTops(); }
}
function trunksNear(x, z, r, hit) {   // the firs whose trunk reaches into this circle
  const G = UNDER.firs; if (!G) return; const i0 = Math.floor((x - 2) / 9), i1 = Math.floor((x + 2) / 9), j0 = Math.floor((z - 2) / 9), j1 = Math.floor((z + 2) / 9);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = G.get(i + ':' + j); if (L) for (const t of L) { const dx = x - t.x, dz = z - t.z, R = FIR_KINDS[t.kind].trunk * t.s * 1.02 + r, d2 = dx * dx + dz * dz; if (d2 < R * R) hit(t, dx, dz, Math.sqrt(d2), R); } }
}
function heroStep(dt, f, s, run) {
  const H = HERO, C = CAM, ex = (r) => 1 - Math.exp(-dt * r); H.dt = dt;
  if (camera.position.distanceToSquared(H.cam) > 1e-5) heroAt(camera.position.x, camera.position.y, camera.position.z, C.yaw + Math.PI);
  const mag = H.locked ? 0 : Math.min(1, Math.hypot(f, s)), on = mag > 0.08, fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw), wx = fx * f - fz * s, wz = fz * f + fx * s, inside = STATE.indoor;
  H.aim += ((H.aimOn && !H.locked ? 1 : 0) - H.aim) * ex(9); if (Math.abs(H.aim - (H.aimOn ? 1 : 0)) < 0.004) H.aim = H.aimOn ? 1 : 0; const strafe = H.aimOn && !H.locked;
  // ---- how fast he means to go
  let want = !on ? 0 : strafe ? lerp(0.5, 1.45, mag) : run && mag > 0.3 ? lerp(2.7, inside ? 3.0 : 5.2, smooth(0.35, 0.95, mag)) : lerp(0.6, inside ? 1.6 : 1.9, (mag - 0.08) / 0.92);
  if (on) { const e = 0.6, l = Math.hypot(wx, wz) || 1, foot = H.p.y + 0.3, up = clamp((groundHeight(H.p.x + wx / l * e, H.p.z + wz / l * e, foot) - groundHeight(H.p.x - wx / l * e, H.p.z - wz / l * e, foot)) / (2 * e), -1, 1); H.hill = lerp(H.hill || 0, up, ex(4)); want *= clamp(1 - Math.max(0, H.hill) * 0.85 + Math.min(0, H.hill + 0.35) * 0.6, 0.45, 1); }
  // ---- turning: quick on the spot, a wide arc at a run; the feet follow the shoulders
  const face = strafe ? C.yaw + Math.PI : on ? Math.atan2(wx, wz) : H.yaw, off = wrapA(face - H.yaw), most = strafe ? 11 : lerp(9.5, 3.9, smooth(1.4, 5, H.speed)); H.turn = lerp(H.turn, clamp(off * (strafe ? 14 : 10), -most, most), ex(18)); const dy = Math.abs(H.turn * dt) > Math.abs(off) && H.turn * off > 0 ? off : H.turn * dt; H.yaw = wrapA(H.yaw + dy);
  // ---- speed: it takes a moment to get going and a moment to stop
  const back = Math.abs(off) > 1.9 && H.speed > 2.4; if (!strafe) want *= back ? 0.1 : 0.3 + 0.7 * Math.max(0, Math.cos(off)); const was = H.speed, up = lerp(5.2, 3.4, smooth(1.5, 4.5, H.speed)), dn = back ? 13 : lerp(6.5, 8.5, smooth(2, 5, H.speed)); H.speed += clamp(want - H.speed, -dn * dt, up * dt);
  if (strafe) { const l = Math.hypot(wx, wz) || 1; H.v.x = lerp(H.v.x, wx / l * want, ex(8)); H.v.z = lerp(H.v.z, wz / l * want, ex(8)); H.speed = Math.hypot(H.v.x, H.v.z); H.dir = H.speed > 0.08 ? wrapA(Math.atan2(H.v.x, H.v.z) - H.yaw) : 0; }
  else { H.v.set(Math.sin(H.yaw) * H.speed, 0, Math.cos(H.yaw) * H.speed); H.dir *= 1 - ex(10); }
  // ---- the step itself, and everything that is in the way
  const ox = H.p.x, oz = H.p.z; ME.set(ox + H.v.x * dt, H.p.y + C.eye, oz + H.v.z * dt); bumpPeople(ME, 0.6);
  for (let k = 0; k < 2; k++) { trunksNear(ME.x, ME.z, 0.27, (t, dx, dz, d, R) => { if (d > 1e-3) { ME.x = t.x + dx / d * R; ME.z = t.z + dz / d * R; } }); collide(ME, 0.33); }
  { const foot = H.p.y, edge = (x, z) => { const d = foot - groundHeight(x, z, foot); return d > 1.25 || (d > 0.45 && foot - d < WORLD.waterLevel + 0.15); }; if (edge(ME.x, ME.z)) { if (!edge(ME.x, oz)) ME.z = oz; else if (!edge(ox, ME.z)) ME.x = ox; else { ME.x = ox; ME.z = oz; } } }
  const went = Math.hypot(ME.x - ox, ME.z - oz); if (dt > 0) { const real = went / dt; if (real < H.speed * 0.8) H.speed = Math.max(real, Math.min(H.speed, real + 0.25)); H.anim = lerp(H.anim, Math.min(real, 6), ex(12)); }   // against a wall he stops walking instead of treading the air
  H.p.x = ME.x; H.p.z = ME.z; const gy = groundHeight(H.p.x, H.p.z, H.p.y + 0.1), dg = gy - H.p.y; H.p.y += dg * ex(Math.abs(dg) > 0.6 ? 9 : 15); ME.y = H.p.y + C.eye;
  // ---- what the body makes of it
  const spin = Math.abs(H.turn) * (1 - smooth(0.2, 0.8, H.anim)); H.shuffle = lerp(H.shuffle || 0, smooth(0.6, 2.5, spin), ex(10)); H.go = lerp(H.go, smooth(0.04, 0.45, H.anim), ex(11)); if (!on && H.speed < 0.05 && H.go < 0.02) H.go = 0;
  H.ph += went / strideLen(H.anim) + spin * dt * 0.16; if (H.ph > 4096) H.ph -= 4096; H.acc = lerp(H.acc, dt > 0 ? (H.speed - was) / dt : 0, ex(7)); H.bank = lerp(H.bank, clamp(-H.turn * H.speed * 0.012, -0.17, 0.17), ex(7)); H.wind = clamp(H.wind + (H.anim > 4 ? dt / 14 : -dt / 11), 0, 1); H.idle = on || H.speed > 0.1 || H.aimOn ? 0 : H.idle + dt;
  { const l = wrapA(C.yaw + Math.PI - H.yaw), k = 1 - smooth(1.7, 2.3, Math.abs(l)); H.look = lerp(H.look, clamp(l, -1.25, 1.25) * k * (1 - 0.35 * smooth(3, 5, H.anim)), ex(6)); H.nod = lerp(H.nod, clamp(C.pitch + 0.08, -0.7, 0.7) * k, ex(6)); }
  H.torch = clamp(H.torch + (flashOn ? 1 : -1) * dt * 3.2, 0, 1);
  C.vel.copy(H.v); C.bob = H.ph * 6.283185 - Math.PI / 4; H.show = true; heroCamera(dt);
}

// ---------------------------------------------------------------- the camera on its boom
let boomTop = 0;
function boomClear(ax, ay, az, bx, by, bz, r) {   // how far from a toward b (0 to 1) a ball of radius r gets before it meets something
  let best = 1; const dx = bx - ax, dy = by - ay, dz = bz - az, X0 = Math.min(ax, bx) - r, X1 = Math.max(ax, bx) + r, Z0 = Math.min(az, bz) - r, Z1 = Math.max(az, bz) + r;
  for (const c of COLLIDERS) {
    if (c.x0 > X1 || c.x1 < X0 || c.z0 > Z1 || c.z1 < Z0 || c.top < Math.min(ay, by) - r || (c.thin && c.top > ay - 0.2) || (c.on && !c.on())) continue;   // a pole or a tree in between only passes through the picture
    let px, pz, vx = dx, vz = dz, hx, hz; if (c.ry !== undefined) { const cs = Math.cos(c.ry), sn = Math.sin(c.ry), qx = ax - c.cx, qz = az - c.cz; px = qx * cs - qz * sn; pz = qx * sn + qz * cs; vx = dx * cs - dz * sn; vz = dx * sn + dz * cs; hx = c.hx + r; hz = c.hz + r; } else { px = ax - (c.x0 + c.x1) / 2; pz = az - (c.z0 + c.z1) / 2; hx = (c.x1 - c.x0) / 2 + r; hz = (c.z1 - c.z0) / 2 + r; }
    const top = c.top + r * 0.7, bot = c.above ? c.above(ax) - 1.2 : -1e9; if (Math.abs(px) < hx && Math.abs(pz) < hz && ay < top && ay > bot) continue; let t0 = 0, t1 = best;
    for (const [q, w, lo, hi] of [[px, vx, -hx, hx], [pz, vz, -hz, hz], [ay, dy, bot, top]]) { if (Math.abs(w) < 1e-9) { if (q < lo || q > hi) { t1 = -1; break; } } else { let a = (lo - q) / w, b = (hi - q) / w; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) break; } }
    if (t0 <= t1 && t0 < best) { best = t0; boomTop = c.top; }
  }
  return best;
}
function boomGround(ax, ay, az, bx, by, bz) {   // the same for the ground, a floor, and the underside of a roof
  const n = 10, foot = ME.y - CAM.eye + 0.9; for (let i = 1; i <= n; i++) { const t = i / n, x = lerp(ax, bx, t), y = lerp(ay, by, t), z = lerp(az, bz, t); let bad = y < groundHeight(x, z, foot) + 0.24;
    if (!bad) for (const o of DRY.near) if (y > o.y - 0.2 && y < o.y + 0.7) { const dx = x - o.cx, dz = z - o.cz; if (Math.abs(dx * o.c - dz * o.s) < o.hx && Math.abs(dx * o.s + dz * o.c) < o.hz) { bad = true; break; } }
    if (bad) return Math.max(0.12, (i - 0.9) / n); } return 1;
}
function sameRoom(x, y, z, fx, fy, fz, dist, dt) {   // he is in the room: the camera comes in too, and does not look on from behind the door. He is outside: it does not stay behind
  const H = HERO, inside = roomOf(H.p.x, y, H.p.z, -0.25); let t = dist; const n = 14; if (inside || !roomOf(H.p.x, y, H.p.z, 0.3)) for (let i = 1; i <= n; i++) { const d = dist * i / n, R = roomOf(x - fx * d, y - fy * d, z - fz * d, inside ? (i === n ? -0.14 : 0.06) : -0.05); if (!R === !!inside) { t = dist * Math.max(0.3, i - (inside ? 1.6 : 1.2)) / n; break; } }
  H.door = H.snap ? t : t < (H.door ?? dist) ? Math.max(t, lerp(H.door ?? dist, t, 1 - Math.exp(-dt * 7)) - dt) : lerp(H.door, t, 1 - Math.exp(-dt * 9)); return H.door;
}
function heroCamera(dt) {
  const H = HERO, C = CAM, ex = (r) => 1 - Math.exp(-dt * r), a = smooth(0, 1, H.aim), run = smooth(2.6, 5, H.anim), tall = camera.aspect < 1 ? 1 : 0, t = U.time.value;
  // ---- on a touch screen or a pad the camera comes round behind him by itself, as long as the thumb leaves it alone
  H.quiet += dt; if (C.soft && H.quiet > 1.1 && H.speed > 0.6 && !H.aimOn) { const d = wrapA(H.yaw + Math.PI - C.yaw); C.yaw += Math.sin(d) * 1.05 * dt * Math.min(1, H.speed / 2.2) * smooth(1.1, 2, H.quiet); C.pitch += (-0.1 - C.pitch) * dt * 0.35 * smooth(1.1, 2.5, H.quiet); }
  const lens = lerp(55, 41, a) + 3 * run; if (Math.abs(lens - H.lens) > 0.01) { H.lens = lerp(H.lens, lens, H.snap ? 1 : ex(7)); camera.fov = H.lens; camera.updateProjectionMatrix(); }
  const wide = Math.tan(H.lens * Math.PI / 360) * camera.aspect; const dist = lerp(H.view === 1 ? 4.0 : 2.75, 1.45 + 0.5 * tall, a) + 0.35 * run + tall * (1 - a) * 0.6, side = Math.min(lerp(H.view === 1 ? 0.5 : 0.5, 0.46, a), dist * wide * 0.4) * (STATE.indoor ? 0.75 : 1), tight = 1 - smooth(0.5, 1.25, H.boom), up = lerp(1.6, 1.62, a) + (H.view === 1 ? 0.12 : 0) - 0.04 * run + 0.1 * tight;   // squeezed against a wall it looks past his shoulder
  const k = H.snap ? 1 : ex(13); H.piv.x = lerp(H.piv.x, H.p.x, k); H.piv.z = lerp(H.piv.z, H.p.z, k); H.piv.y = lerp(H.piv.y, H.p.y, H.snap ? 1 : ex(8)); H.side = lerp(H.side, lerp(side, 0.52, tight), H.snap ? 1 : ex(6));
  const cp = Math.cos(C.pitch), fx = -Math.sin(C.yaw) * cp, fy = Math.sin(C.pitch), fz = -Math.cos(C.yaw) * cp, rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw), y0 = H.piv.y + up + 0.012 * run * Math.cos(H.ph * 12.566);
  let q = boomClear(H.p.x, y0, H.p.z, H.piv.x, y0, H.piv.z, 0.2); const ax = lerp(H.p.x, H.piv.x, q), az = lerp(H.p.z, H.piv.z, q); q = boomClear(ax, y0, az, ax + rx * H.side, y0, az + rz * H.side, 0.2); const sx = ax + rx * H.side * q, sz = az + rz * H.side * q;
  // ---- something low behind him (a car, a fence, a hedge): the camera climbs over it
  let need = 0; for (let i = 0; i < 2; i++) { const b = boomClear(sx, y0 + need, sz, sx - fx * dist, y0 + need - fy * dist, sz - fz * dist, 0.2); if (b > 0.97 || boomTop > y0 + 0.62 || STATE.indoor) { if (b <= 0.97) need = 0; break; } need = Math.max(need, boomTop + 0.2 - y0 + 0.02); } H.lift = lerp(H.lift || 0, clamp(need, 0, 0.8), H.snap ? 1 : ex(need > (H.lift || 0) ? 9 : 2.5)); const y = y0 + H.lift;
  const bx = sx - fx * dist, by = y - fy * dist, bz = sz - fz * dist; let free = Math.min(boomClear(sx, y, sz, bx, by, bz, 0.2), boomGround(sx, y, sz, bx, by, bz)) * dist;
  for (let i = 0; i < 4; i++) { let inTree = false; trunksNear(sx - fx * free, sz - fz * free, 0.22, () => { inTree = true; }); if (!inTree) break; free *= 0.78; }
  free = Math.min(free, sameRoom(sx, y, sz, fx, fy, fz, dist, dt));
  H.boom = H.snap ? free : free < H.boom ? Math.min(lerp(H.boom, free, ex(16)), free + 0.1) : lerp(H.boom, free, ex(3)); H.snap = false;
  camera.position.set(sx - fx * H.boom, y - fy * H.boom, sz - fz * H.boom); { const g = groundHeight(camera.position.x, camera.position.z, ME.y - C.eye + 0.9) + 0.2; if (camera.position.y < g) camera.position.y = g; }
  const s = 0.0016 + 0.0014 * run + 0.0006 * H.wind, w = (n, o) => Math.sin(t * n + o) * 0.6 + Math.sin(t * n * 2.13 + o * 1.7) * 0.4;   // nobody holds a camera quite still
  camera.rotation.set(C.pitch + s * w(0.71, 1) + 0.0022 * run * Math.sin(H.ph * 12.566), C.yaw + s * w(0.53, 4), s * 0.9 * w(0.43, 2) + 0.004 * run * Math.sin(H.ph * 6.2832) - H.bank * 0.06, 'YXZ'); camera.updateMatrixWorld(); H.cam.copy(camera.position); heroTorch();
}
const _tA = new THREE.Vector3(), _tB = new THREE.Vector3(), _tM = new THREE.Matrix4();
function heroTorch() {   // the light leaves his hand, not the lens, and lands where you look (as far as his arm can turn)
  const H = HERO, C = CAM; if (CAM.mode !== 'walk' || H.view === 2) { flashlight.position.set(0.25, -0.25, 0); flashlight.target.position.set(0.1, -0.35, -5); flashlight.updateMatrixWorld(); flashlight.target.updateMatrixWorld(); H.hand.setFromMatrixPosition(flashlight.matrixWorld); H.beam.setFromMatrixPosition(flashlight.target.matrixWorld).sub(H.hand).normalize(); torchRoom(); return; }
  const l = wrapA(C.yaw + Math.PI - H.yaw), yaw = H.yaw + clamp(l, -1.35, 1.35) * (1 - smooth(2.2, 2.9, Math.abs(l))), cp = Math.cos(C.pitch), far = 9; if (H.row < 0) H.hand.set(H.p.x - Math.cos(H.yaw) * 0.22 + Math.sin(H.yaw) * 0.34, H.p.y + 1.18, H.p.z + Math.sin(H.yaw) * 0.22 + Math.cos(H.yaw) * 0.34);
  _tB.copy(camera.position); _tB.x += Math.sin(yaw) * cp * far; _tB.y += Math.sin(C.pitch) * far; _tB.z += Math.cos(yaw) * cp * far; H.beam.subVectors(_tB, H.hand).normalize(); _tA.copy(H.hand).addScaledVector(H.beam, 0.16);
  _tM.copy(camera.matrixWorld).invert(); flashlight.position.copy(_tA).applyMatrix4(_tM); flashlight.target.position.copy(_tA).addScaledVector(H.beam, 5).applyMatrix4(_tM); flashlight.updateMatrixWorld(); flashlight.target.updateMatrixWorld(); torchRoom();
}
const _tL = new THREE.Vector3(), _tD = new THREE.Vector3();
function roomOf(x, y, z, grow) {   // the walk-in room this point is in (its box made bigger or smaller by grow)
  for (const R of LITROOMS) { const c = R.U.uProbe.value; if (Math.abs(c.x - x) > 14 || Math.abs(c.z - z) > 14) continue; _tL.set(x, y, z).applyMatrix4(R.U.uRoomInv.value); const b = R.box; if (_tL.x > b[0] - grow && _tL.x < b[1] + grow && _tL.z > b[4] - grow && _tL.z < b[5] + grow && _tL.y > b[2] - 0.6 && _tL.y < b[3] + 0.4) return R; } return null;
}
function torchRoom() {   // indoors the spot on the wall lights the rest of the room
  const H = HERO, B = ROOM_TORCH.uRBnc.value; TORCH.pos.copy(H.hand).addScaledVector(H.beam, 0.2); TORCH.dir.copy(H.beam); TORCH.glow = STATE.indoor ? 0.12 : 1.3; if (!flashOn) { B.w = 0; return; }
  const h = H.hand, g = boomClear(h.x, h.y, h.z, h.x + H.beam.x * 9, h.y + H.beam.y * 9, h.z + H.beam.z * 9, 0.01) * 9, R = roomOf(h.x, h.y, h.z, 0.1), gain = (d) => { const k = clamp((d + 0.45) / 3.6, 0.16, 1); H.gain = lerp(H.gain ?? k, k, 1 - Math.exp(-H.dt * 9)); flashlight.intensity = 330 * H.gain; };   // close to a wall the eye would shut down; here the lamp does
  if (!R) { B.w = 0; gain(g); return; } const b = R.box; _tD.copy(H.beam).transformDirection(R.U.uRoomInv.value); let t = 1e9, ax = 0; const q = [_tL.x, _tL.y, _tL.z], d = [_tD.x, _tD.y, _tD.z]; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-5) continue; const e = ((d[k] > 0 ? b[k * 2 + 1] : b[k * 2]) - q[k]) / d[k]; if (e < t) { t = e; ax = k; } }
  const N = ROOM_TORCH.uRBncN.value; if (g < t - 0.1) { t = g; N.copy(H.beam).negate(); } else { N.set(ax === 0 ? -Math.sign(d[0]) : 0, ax === 1 ? -Math.sign(d[1]) : 0, ax === 2 ? -Math.sign(d[2]) : 0).transformDirection(R.F.m); }
  gain(t); t = Math.max(0.15, t - 0.12); B.set(h.x + H.beam.x * t, h.y + H.beam.y * t, h.z + H.beam.z * t, 3.6 * H.gain);
}
function heroBone(b, x, y, z, out) { const D = FOLK.data, o = HERO.row * FOLK.W * 4 + b * 12; return out.set(D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3], D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7], D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11]); }
function heroTooClose() { const dx = camera.position.x - HERO.p.x, dz = camera.position.z - HERO.p.z, d = Math.hypot(dx, dz); return camera.position.y - HERO.p.y < 2.1 && (d < 0.36 || (d < 0.9 && dx * Math.sin(CAM.yaw) + dz * Math.cos(CAM.yaw) < 0.42)); }   // no room for the camera: you see through his eyes for a moment
function drawHero(t) {   // from updatePeople, among the others
  const H = HERO; if (!H.show || !H.body || TITLE.on || (CAM.mode === 'walk' && (H.view === 2 || heroTooClose()))) { H.row = -1; return; } H.body.yaw = H.yaw; H.body.phase = (H.ph % 1) * 6.2832; H.body.moving = H.go > 0.3;
  if (!FOLK.on) { drawPerson(H.body, t); H.hand.set(H.p.x + Math.sin(H.yaw) * 0.4, H.p.y + 1.15, H.p.z + Math.cos(H.yaw) * 0.4); return; }
  H.row = FOLK.used; drawFolk(H.body, t, H.p.distanceToSquared(camera.position)); const e = FOLK.kinds[H.body.kind].ends[1]; heroBone(10, e[0] + 0.012, e[1] + 0.045, e[2] + 0.02, H.hand);
  if (H.torch > 0.35) { _tA.copy(H.beam); _tB.set(0, 1, 0).cross(_tA).normalize(); const up = _hw.crossVectors(_tA, _tB); _tM.makeBasis(_tB, up, _tA).setPosition(H.hand.x - _tA.x * 0.06, H.hand.y - _tA.y * 0.06, H.hand.z - _tA.z * 0.06); FOLK.prop('torch', _tM); }
}

// ---------------------------------------------------------------- a gamepad, if there is one: sticks, A run, B or right stick the view, X use, Y or up the light, left trigger aim
const PAD = { on: false, x: 0, y: 0, lx: 0, ly: 0, run: false, was: [] };
function readPad(dt) {
  let g = null; try { for (const q of navigator.getGamepads?.() || []) if (q && q.connected && q.axes.length >= 4) { g = q; break; } } catch (e) { } if (!g) { if (PAD.on) { PAD.on = false; PAD.x = PAD.y = PAD.lx = PAD.ly = 0; PAD.run = false; HERO.aimOn = false; } return; } PAD.on = true;
  const dead = (x, y) => { const l = Math.hypot(x, y), k = l < 0.16 ? 0 : Math.min(1, (l - 0.16) / 0.8) / l; return [x * k, y * k]; }, [mx, my] = dead(g.axes[0], g.axes[1]), [lx, ly] = dead(g.axes[2], g.axes[3]), b = (i) => (g.buttons[i]?.value ?? 0) > 0.4, hit = (i) => b(i) && !PAD.was[i];
  PAD.x = mx; PAD.y = -my; if (lx || ly) { const k = lerp(2.7, 1.3, HERO.aim); CAM.yaw -= lx * Math.abs(lx) * k * dt; CAM.pitch = clamp(CAM.pitch - ly * Math.abs(ly) * k * 0.7 * dt, -1.2, 1.1); HERO.quiet = 0; CAM.soft = true; }
  if (mx || my) CAM.soft = true; if (hit(0)) PAD.run = !PAD.run; if (Math.hypot(mx, my) < 0.2) PAD.run = false; if (hit(2)) useIt(); if (hit(3) || hit(12)) setFlash(!flashOn); if (hit(11) || hit(1)) nextView(); if (hit(9)) togglePanel(); const lt = b(6); if (lt !== PAD.lt) { HERO.aimOn = lt; PAD.lt = lt; }
  PAD.was = g.buttons.map((q) => q.value > 0.4);
}
// ---------------------------------------------------------------- one button for whatever is in reach. Others add to ACTIONS: { at: Vector3 or () => Vector3, r, label or () => label, on: () => bool, run }
const ACTIONS = [], USE = { a: null, d: 0 };
function findUse() {
  let best = null, bd = 1e9; if (CAM.mode === 'walk' && !TITLE.on && !HERO.locked) for (const a of ACTIONS) { const q = typeof a.at === 'function' ? a.at() : a.at; if (!q) continue; const dx = q.x - ME.x, dz = q.z - ME.z, d = Math.hypot(dx, dz); if (d > a.r || Math.abs(q.y - ME.y) > 2.4 || (a.on && !a.on())) continue; const s = d + (d > 0.7 ? 0.8 * (1 - (dx * -Math.sin(CAM.yaw) + dz * -Math.cos(CAM.yaw)) / d) : 0); if (s < bd) { bd = s; best = a; } }
  const label = best ? (typeof best.label === 'function' ? best.label() : best.label) : ''; if (best !== USE.a || label !== USE.label) { USE.a = best; USE.label = label; const el = $('use'); el.classList.toggle('on', !!best); if (best) $('useText').textContent = label; }
}
function useIt() { if (USE.a && !HERO.locked) USE.a.run(); }
const VIEWS = ['Close behind', 'Further back', 'Through his eyes'];
function nextView() { if (CAM.mode !== 'walk') { CAM.mode = 'walk'; syncUI(); return; } const H = HERO; H.view = (H.view + 1) % 3; if (H.view === 2) { camera.position.copy(ME); camera.fov = 55; H.lens = 55; camera.updateProjectionMatrix(); CAM.yaw = wrapA(H.yaw + Math.PI); H.cam.copy(camera.position); } else if (H.view === 0) { H.yaw = CAM.yaw + Math.PI; H.snap = true; H.cam.copy(camera.position); } showToast(VIEWS[H.view]); }

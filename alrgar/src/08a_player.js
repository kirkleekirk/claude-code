// =====================================================================================
// PLAYER — Wade Calloway, 38. His body on the townsfolk's skeleton (07e_folk.js) with poses of his own, the way he
// moves (weight, turning, slopes, steps), and the camera that follows over his shoulder.
//   ME        where the player's eyes are. Everything that reacts to the player reads ME, never camera.position
//   HERO      the man himself: p feet, yaw facing (sin, cos), v speed, view 0 close, 1 far, 2 first person
//   Move the camera from outside (a shot, a save, the title) while CAM.mode is 'walk', and he stands there.
// =====================================================================================
const ME = new THREE.Vector3();
const WADETINT = [[0.150, 0.118, 0.078], [0.60, 0.64, 0.72], [1, 1, 1]];   // jacket, jeans, hair
const HERO = { p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, turn: 0, speed: 0, anim: 0, go: 0, ph: 0, acc: 0, bank: 0, dir: 0, view: TEST_MODE ? 2 : 0, cam: new THREE.Vector3(1e9, 0, 0), piv: new THREE.Vector3(), boom: 2.4, side: 0.4, aim: 0, aimOn: false, lens: 55, quiet: 9, look: 0, nod: 0, torch: 0, idle: 0, wind: 0, dt: 0.016, body: null, show: false, row: -1, hand: new THREE.Vector3(), beam: new THREE.Vector3(0, 0, 1), locked: false };
const wrapA = (a) => { a = (a + Math.PI) % 6.283185307; return (a < 0 ? a + 6.283185307 : a) - Math.PI; };

function heroBones(K) {   // lengths of the leg, once
  const J = K.J, d = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]);
  return K.legs || (K.legs = { a: d(11, 12), b: d(12, 13), z: J[13 * 3 + 2] - J[11 * 3 + 2], x: Math.abs(J[13 * 3]), up: J[1] - J[11 * 3 + 1] });
}
// ---------------------------------------------------------------- the pose: called by drawFolk in place of folkPose
const _hw = new THREE.Vector3();
function moveWade(p, K, G, m, dt) {   // the recorded movement for this moment: standing about and walking, laid over each other as much as he does of either. Returns how far his hips are to the side
  const slow = 1 - 0.3 * (HERO.old || 0); moveIdle(p, dt, HANDY.kind || WORK.k > 0 || GUN.id || HERO.torch > 0.5 || HERO.locked ? IDLES_CALM : IDLES_WADE, 1 - m); moveStride(movePhase(p, G, dt), G.v * slow * 0.87 / legOf(K), G.run, m, false); if (m < 0.5) { const x = clamp(MOVES.h[0] * K.leg / 0.04, -1, 1); p.shift = x; } return clamp(MOVES.h[0] * K.leg, -0.05, 0.05);
}
function heroPose(p, K, t) {
  const H = HERO, J = K.J, dt = H.dt, G = walkStep(p, K, 0), v = G.v, m = G.go, u = K.h / 1.75, ph = G.ph, cs = Math.cos(ph * 6.2832), sn = Math.sin(ph * 6.2832), run = G.run, spr = G.spr, A = clamp(0.3 + 0.5 * v, 0.35, 1.16) * m;
  const puff = 1.25 + 1.9 * H.wind, breathe = Math.sin(H.air = (H.air || 0) + dt * puff) * (0.011 + 0.024 * H.wind) * (1 - 0.6 * run);
  const w1 = Math.sin(t * 0.13 + 2) > 0.1 ? 1 : -1; if (!MOVES.on) p.shift = lerp(p.shift ?? w1, w1, 1 - Math.exp(-dt * 1.4)); const q = p.shift * (1 - m), rest = 1 - m, real = MOVES.on, lame = H.lame ? m * Math.max(0, Math.cos((ph - 0.79) * 6.2832)) ** 1.4 : 0, stoop = H.old || 0, hx = -0.012 * lame + (real ? moveWade(p, K, G, m, dt) : 0.035 * q + 0.02 * A * sn * (1 - 0.6 * run)), hy = lerp(J[1] - 0.012, walkHips(G, K), m) + G.drop - 0.017 * lame;
  // ---- body: into the speed, into the bend, and against each other from hip to shoulder
  const B = real ? 0 : 1, lean = m * (0.02 + 0.06 * run + 0.075 * spr) + clamp(H.acc * 0.022, -0.1, 0.12), bank = H.bank, ly = H.look, lp = H.nod, tw = (0.075 + 0.05 * run + 0.05 * spr) * A * B, aim = H.aim;
  fRot(0, lean * 0.35, -tw * cs + 0.05 * q * B + ly * 0.06 * rest, (0.035 * A * sn * (1 - 0.4 * run) + 0.05 * q) * B + bank * 0.5);
  fRot(1, 0.02 + 0.045 * stoop + lean * 0.4 + GUN.bl * 0.5 + WORK.bend * 0.55 - HP.k * 0.13 + HP.fall * 0.5, tw * 0.8 * cs + ly * 0.12 + GUN.by * 0.42 + WORK.tw * 0.45, (-0.03 * A * sn - 0.045 * q) * B + bank * 0.35 + 0.06 * lame);
  fRot(2, 0.025 + 0.075 * stoop + 0.03 * lame + lean * 0.35 + GUN.bl * 0.5 + WORK.bend * 0.45 - HP.k * 0.16 + HP.fall * 0.45 + breathe - lp * 0.1, tw * 1.3 * cs + ly * (0.2 + 0.2 * H.torch) + GUN.by * 0.58 + WORK.tw * 0.55, (-0.02 * A * sn - 0.02 * q) * B + bank * 0.15 + 0.045 * lame);
  fRot(3, 0.02 - lean * 0.35 - lp * 0.25 + 2 * GUN.bn + GUN.hd * 0.4, ly * 0.24 - tw * 0.6 * cs - GUN.by * 0.5, -bank * 0.4 + GUN.br * 0.4);
  fRot(4, -0.02 - 0.07 * stoop - HP.k * 0.2 + HP.fall * 0.4 - lean * 0.6 - lp * 0.45 - GUN.bn + GUN.hd * 0.6 + B * (0.012 * m * Math.cos(ph * 12.566) + 0.03 * Math.sin(t * 0.21) * rest), ly * 0.38 - tw * 0.55 * cs + B * (0.06 * Math.sin(t * 0.33 + 1) + smooth(4, 7, H.idle) * 0.5 * Math.sin(t * 0.37) * smooth(0.1, 0.5, Math.sin(t * 0.19))) * rest * (1 - aim) - GUN.by * 0.5, 0.015 * q * B - bank * 0.4 + GUN.br * 0.6 - 0.06 * lame);
  for (const s of [1, -1]) { const L = s > 0, sw = Math.cos((ph + (L ? 0 : 0.5)) * 6.2832), lag = Math.cos((ph + (L ? 0 : 0.5) - 0.045) * 6.2832), a = L ? 5 : 8, swing = lerp(0.29, 0.5, run) + 0.2 * spr, back = 0.1 + lean * 0.6, out = run * (0.5 + 0.5 * sw);   // out: a runner's hand passes the hip on the outside and comes in only in front
    fRot(a, m * (swing * Math.min(1, A) * sw + back * 0.6 + 0.1 * run) + 0.03 * rest, (-0.1 - 0.03 * run + 0.42 * out) * s * m, (-0.055 - 0.015 * rest - 0.13 * run - 0.05 * out) * s, true);
    fRot(a + 1, -lerp(0.2 + 0.05 * q * s, lerp(0.26 + 0.15 * (1 - lag) * Math.min(1, A), 1.5 - 0.16 * lag + 0.1 * spr, run), m), (-0.12 + 0.3 * out) * s, 0, true); fRot(a + 2, -0.06, 0, 0, true); fRot(L ? 11 : 14, 0, 0, 0, true); fRot(L ? 12 : 15, 0, 0, 0, true); fRot(L ? 13 : 16, 0, 0, 0, true); }
  fSolve(J, hx, hy - 0.46 * smooth(0, 1, HP.fall) - 0.1 * WORK.bend, J[2] - 0.06 * HP.k - 0.1 * WORK.bend); if (real) moveOn(K, 1 - 0.75 * Math.max(aim, WORK.bend, HP.fall)); if (IO.M.k > 0) { IO.M.k = Math.max(0, IO.M.k - dt / 0.4); _pA.set(IO.M.R); for (let i = 0; i < 3; i++) _hA[i] = IO.M.H[i]; poseMix(J, 1 - smooth(0, 1, IO.M.k)); } walkLegs(p, K, G);   // the legs over feet that stand still: 07eb_walk.js
  // ---- the hand with the flashlight
  if (H.torch > 0.003 && GUN.side < 0.8) { const g = GUN.side, S = 24, c = Math.cos(ly * 0.75), n = Math.sin(ly * 0.75), rx = 0.04 * u, fz = (0.27 + 0.05 * aim) * u, fy = (-0.42 + 0.1 * aim + 0.13 * lp) * u, bob = 0.012 * m * Math.cos(ph * 12.566) * (1 + run), cy = Math.cos(H.yaw), sy = Math.sin(H.yaw), b = H.beam;
    const P = torchPass([_fP[S] - rx * c + fz * n, _fP[S + 1] + fy + bob, _fP[S + 2] + rx * n + fz * c], K, u, smooth(0, 0.5, g)); torchHold(K, J, smooth(0, 1, H.torch) * (1 - smooth(0.5, 0.8, g)), P[0], P[1], P[2], [b.x * cy - b.z * sy, b.y, b.x * sy + b.z * cy]); }
  if (run > 0) for (let i = 0; i < 2; i++) FOLK.hold[i] = Math.max(FOLK.hold[i], 1.15 * run * m);   // half-closed fists at a run
  if (GUN.id || GUN.side > 0) gunPose(K, u, run);   // 08hb_gun_hands.js
  if (HP.k > 0.01) heldPose(K, u);   // 08ia_health.js
  if (WORK.k > 0) workPose(K, u);   // 08nc_work.js
  if (HANDY.kind) handyPose(K, u);   // a cigarette, a cup: 08gc_handy.js
}

// ---------------------------------------------------------------- where he stands
function heroAt(x, eyeY, z, yaw) {   // put down here: feet on whatever is under those eyes
  const H = HERO; lookStop(); ME.set(x, eyeY, z); collide(ME, 0.33); const y = groundHeight(ME.x, ME.z, eyeY - CAM.eye + 0.3); H.p.set(ME.x, y, ME.z); ME.y = y + CAM.eye; H.v.set(0, 0, 0); CAM.vel.set(0, 0, 0); H.speed = H.anim = H.turn = H.acc = H.bank = H.go = H.look = H.nod = 0; H.idle = 0; H.toward = H.halt = H.nose = H.dock = H.face = null; if (H.body) H.body.halt = null; H.yaw = yaw; H.snap = true; if (H.view === 2 && CAM.mode === 'walk') camera.position.copy(ME); if (H.body) H.body.g = null;   // through his eyes the camera is where he is
  if (!H.body) { H.body = { pos: H.p, yaw: 0, phase: 0, scale: 1, seedA: 0.4, kind: FOLK.on && FOLK.kinds.wade ? 'wade' : 'logger', mode: 'hero', pose: heroPose, tint: WADETINT, hat: null, hours: [0, 24], top: 0x4a3c2c, pants: 0x2a3a5a, skin: 0xd8a888, hair: 0x33251b, look: 0 }; if (COLLIDERS[0].top === undefined) readWallTops(); }
}
function trunksNear(x, z, r, hit) {   // the firs whose trunk reaches into this circle
  const G = UNDER.firs; if (!G) return; const i0 = Math.floor((x - 2) / 9), i1 = Math.floor((x + 2) / 9), j0 = Math.floor((z - 2) / 9), j1 = Math.floor((z + 2) / 9);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = G.get(i + ':' + j); if (L) for (const t of L) { const dx = x - t.x, dz = z - t.z, R = FIR_KINDS[t.kind].trunk * t.s * 1.02 + r, d2 = dx * dx + dz * dz; if (d2 < R * R) hit(t, dx, dz, Math.sqrt(d2), R); } }
}
const _edge = [0, 0, 0, 0];
function offTheEdge(x, z, y, ux, uz, along) {   // stopping half on a curb: a few centimetres further, and he stands on one level with both feet. along: he walks (that way): only what draws him along the edge counts
  const h = groundHeight(x, z, y), R = 0.24; let nx = 0, nz = 0, n = 0; _edge[0] = _edge[1] = 0; for (let k = 0; k < 8; k++) { const c = Math.cos(k * 0.7854), s = Math.sin(k * 0.7854), d = Math.abs(groundHeight(x + c * R, z + s * R, y) - h); if (d > 0.4) return false; if (d > 0.07) { nx -= c; nz -= s; n++; } } const l = Math.hypot(nx, nz); if (!n || l < 0.3) return false; nx /= l; nz /= l;
  if (along && Math.abs(nx * ux + nz * uz) > 0.38) return false; let D = 0; for (D = 0.03; D < 0.27; D += 0.03) { let ok = true; for (let k = 0; k < 8 && ok; k++) ok = Math.abs(groundHeight(x + nx * D + Math.cos(k * 0.7854) * R, z + nz * D + Math.sin(k * 0.7854) * R, y) - h) < 0.07; if (ok) break; } if (D >= 0.27) return false;
  _edge[2] = nx * D; _edge[3] = nz * D; const v = along ? 0.32 : clamp(D * 6, 0.26, 0.75); _edge[0] = nx * v; _edge[1] = nz * v; return true;
}
const _wall = { d: 9, x: 0, z: 0, into: 0 }, _wq = new THREE.Vector3();
function wallTouch(x, z) {   // how a body standing here would be pushed: _wq.y = how far, x and z = which way
  const y = HERO.p.y + CAM.eye; _wq.set(x, y, z); collide(_wq, 0.33); trunksNear(x, z, 0.27, (t, dx, dz, d, R) => { if (d > 1e-3) { _wq.x = t.x + dx / d * R; _wq.z = t.z + dz / d * R; } }); const dx = _wq.x - x, dz = _wq.z - z, l = Math.hypot(dx, dz); _wq.set(dx / (l || 1), l, dz / (l || 1)); return l > 0.003;
}
function wallAhead(ux, uz, far, ox = 0, oz = 0) {   // how far he gets this way before a wall, a car, a post or a tree stops him (_wall.d), which way it looks (x, z) and how squarely he meets it (into: 1 = head on). False: nothing within far
  const H = HERO, W = _wall, px = H.p.x + ox, pz = H.p.z + oz; let was = false, s0 = 0; for (let s = Math.min(0.2, far); ; s = Math.min(far, s + 0.24)) {
    const hit = wallTouch(px + ux * s, pz + uz * s); if (hit) { let d = s; if (!was) { let lo = s0; for (let i = 0; i < 4; i++) { const m = (lo + d) / 2; if (wallTouch(px + ux * m, pz + uz * m)) d = m; else lo = m; } wallTouch(px + ux * d, pz + uz * d); }   /* where he first touches it: further in, a corner looks the wrong way */
      const into = -(ux * _wq.x + uz * _wq.z); if (into > 0.12) { W.d = Math.max(0, d - _wq.y / into); W.x = _wq.x; W.z = _wq.z; W.into = into; return true; } } was = hit; s0 = s; if (!(s < far)) return false; }
}
function heroHalt(ux, uz) {   // the thumb lets go in the middle of a step: he finishes it. Where he comes to rest is over the foot that is on its way, or the one that stands in front; no foot has to come back
  const H = HERO, b = H.body, g = b && b.g, K = g && FOLK.on && FOLK.kinds[b.kind], v = H.speed; if (!K || !g.x) return null; let s = haltRun(b, K, v * v / 15, ux, uz); if (wallAhead(ux, uz, s + 0.1)) s = Math.min(s, _wall.d); if (s < 0.02) return null;
  const h = { x: H.p.x + ux * s, z: H.p.z + uz * s, a: clamp(v * v / (2 * s), 2.3, 12), t: 0, off: 0 }; if (offTheEdge(h.x, h.z, H.p.y + 0.3, 0, 0, false)) { h.x += _edge[2]; h.z += _edge[3]; } return h;
}
function heroStep(dt, f, s, run) {
  const H = HERO, C = CAM, ex = (r) => 1 - Math.exp(-dt * r); H.dt = dt;
  if (camera.position.distanceToSquared(H.cam) > 1e-5) heroAt(camera.position.x, camera.position.y, camera.position.z, C.yaw + Math.PI);
  const mag = H.locked || HP.by || HP.out ? 0 : Math.min(1, Math.hypot(f, s)), on = mag > 0.08, fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw), fw = fx * f - fz * s, gw = fz * f + fx * s, inside = STATE.indoor;
  H.aim += ((H.aimOn && !H.locked && !HP.by ? 1 : 0) - H.aim) * ex(9); if (Math.abs(H.aim - (H.aimOn ? 1 : 0)) < 0.004) H.aim = H.aimOn ? 1 : 0; const strafe = H.aimOn && !H.locked && !HP.by;
  // ---- something in the way: he goes along it, or round it if it is only a post, instead of pressing his nose against it
  let wx = fw, wz = gw; const his = !HERO.goal && !SALT.way && !DRIVE.act && !strafe && dt > 0;
  if (on && his) { const l = Math.hypot(wx, wz), ux = wx / l, uz = wz / l; if (wallAhead(ux, uz, 0.5 + 0.22 * H.speed)) { const W = _wall, near = 1 - smooth(0.12, 0.45 + 0.22 * H.speed, W.d), q = near * smooth(0.22, 0.55, Math.sqrt(1 - Math.min(1, W.into * W.into))); let nx = ux + W.x * W.into * q, nz = uz + W.z * W.into * q;
    if (q < 0.25 && near > 0) { const wd = W.d, c = H.way || (uz * W.x - ux * W.z > 0 ? 1 : -1); let go = 0, by = 0; for (let i = 0; i < 4 && !go; i++) { const k = i % 2 ? -c : c, a = i < 2 ? 0.3 : 0.62, sx = -uz * k, sz = ux * k; if (!wallAhead(sx, sz, a) && !wallAhead(ux, uz, wd + 0.5, sx * a, sz * a)) { go = k; by = a; } }   /* the smallest step aside that is free, and free beyond it */ H.way = go; if (go) { H.wayT = 0.6; const e = Math.atan2(by + 0.06, wd), c = Math.cos(e), n = Math.sin(e) * go; nx = ux * c - uz * n; nz = uz * c + ux * n; } } else if (q > 0.3) H.way = 0; const m = Math.hypot(nx, nz) || 1; wx = nx / m * l; wz = nz / m * l; } else if (!((H.wayT -= dt) > 0)) H.way = 0; }
  // ---- how fast he means to go
  let want = !on ? 0 : strafe ? lerp(0.5, 1.45, mag) * (1 - 0.34 * Math.abs(s) / Math.max(mag, 0.08) - (f < 0 ? 0.15 : 0)) : H.old ? (run && mag > 0.3 ? lerp(1.55, 1.02, H.wind) : lerp(0.42, 0.98, (mag - 0.08) / 0.92)) : run && mag > 0.3 ? lerp(2.7, (inside ? 3.0 : 4.8) * runTop(), smooth(0.35, 0.95, mag)) : lerp(0.6, inside ? 1.5 : 1.68, (mag - 0.08) / 0.92);
  if (on) { const e = 0.6, l = Math.hypot(wx, wz) || 1, foot = H.p.y + 0.3, up = clamp((groundHeight(H.p.x + wx / l * e, H.p.z + wz / l * e, foot) - groundHeight(H.p.x - wx / l * e, H.p.z - wz / l * e, foot)) / (2 * e), -1, 1); H.hill = lerp(H.hill || 0, up, ex(4)); want *= clamp(1 - Math.max(0, H.hill) * 0.85 + Math.min(0, H.hill + 0.35) * 0.6, 0.45, 1); }
  // ---- H.dock = { x, z, yaw }: the exact spot he is about to stand on (at a car door, before a shelf). His last two steps go straight there while he turns
  if (H.dock && !(DRIVE.act && DRIVE.act.kind === 'walk') && !HERO.goal || H.view === 2) H.dock = null; const dock = on ? null : H.dock; if (dock) H.toward = dock.yaw ?? H.yaw; if (H.halt && H.halt.dock && H.halt.dock !== dock) H.halt = null;
  // ---- turning: quick on the spot, a wide arc at a run; the feet follow the shoulders
  if (on || strafe) { H.toward = null; H.halt = null; H.let = 0; if (on && !strafe) { const a = Math.atan2(wx, wz); H.face = H.face == null ? a : wrapA(H.face + wrapA(a - H.face) * ex(14)); } } else { if (!H.let && H.toward == null && H.face != null && H.speed > 0.15) H.toward = H.face; H.let = (H.let || 0) + dt; H.face = null; }   /* let go: he still turns where the thumb pointed */
  const face = strafe ? C.yaw + Math.PI : on ? Math.atan2(wx, wz) : dock ? dock.yaw ?? H.yaw : H.toward ?? H.yaw, off = wrapA(face - H.yaw), most = strafe ? 11 : dock ? 3.8 : lerp(5.6, 3.5, smooth(1.4, 5, H.speed)); H.turn = lerp(H.turn, clamp(off * (strafe ? 14 : 8), -most, most), ex(strafe ? 18 : dock ? 9 : 13)); const dy = Math.abs(H.turn * dt) > Math.abs(off) && H.turn * off > 0 ? off : H.turn * dt; H.yaw = wrapA(H.yaw + dy);
  // ---- speed: it takes a moment to get going and a moment to stop
  let wall = 9; if (his && !H.halt && (on || H.speed > 0.4)) { const a = H.yaw, v = H.speed; if (wallAhead(Math.sin(a), Math.cos(a), 0.3 + v * v / 15)) wall = Math.max(Math.sqrt(15 * Math.max(0, _wall.d - 0.02)) / _wall.into, 1.7 * smooth(0.45, 0.9, Math.sqrt(1 - _wall.into * _wall.into))); if (wall < 0.3) wall = 0; }
  if (on && wall < 9 && _wall.into > 0.92 && H.speed < 2.3 && _wall.d < 0.7) { const n = H.nose || (H.nose = { x: 0, z: 0 }), d = Math.max(0, _wall.d - 0.02); n.x = H.p.x + Math.sin(H.yaw) * d; n.z = H.p.z + Math.cos(H.yaw) * d; } else H.nose = null;   // he will come to stand in front of it: his feet know where
  want *= 1 - 0.38 * (H.body.g?.st || 0);   // slower on stairs and steep ground
  want = Math.min(want, wall); const back = Math.abs(off) > 1.9 && H.speed > 2.4; if (!strafe) want *= back ? 0.1 : 0.3 + 0.7 * Math.max(0, Math.cos(off)); const was = H.speed, up = lerp(5.2, 3.4, smooth(1.5, 4.5, H.speed)), dn = wall < H.speed ? 16 : back ? 13 : lerp(6.5, 8.5, smooth(2, 5, H.speed)); const free = !on && !strafe && (dock || !HERO.goal && !SALT.way && !(DRIVE.act && DRIVE.act.kind === 'walk')) && !H.locked && !HP.by && !HP.out && H.view !== 2 && dt > 0; if (!free) H.halt = null; else if (dock) { if (!H.halt || !H.halt.dock) H.halt = { x: dock.x, z: dock.z, yaw: dock.yaw, a: clamp(H.speed * H.speed / (2 * Math.max(0.05, Math.hypot(dock.x - H.p.x, dock.z - H.p.z))), 1.5, 12), t: 0, off: 0, dock }; } else if (!H.halt && H.speed > 0.12 && H.speed < 2.3 && (Math.abs(off) < 0.35 || H.let > 0.3)) H.halt = heroHalt(Math.sin(H.yaw), Math.cos(H.yaw)); let hx = 0, hz = 0;
  if (H.halt) { const h = H.halt, dx = h.x - H.p.x, dz = h.z - H.p.z, d = Math.hypot(dx, dz); if (h.t || d < 0.012) { H.speed = 0; h.x = H.p.x; h.z = H.p.z; h.t += dt; if (h.t > 0.35 && !h.dock) H.halt = null; } else { H.speed = Math.min(d / dt, H.speed + clamp(Math.sqrt(2 * h.a * d) - H.speed, -14 * dt, 4.5 * dt)); hx = dx / d; hz = dz / d; } }
  else H.speed += clamp(want - H.speed, -(free && Math.abs(off) > 0.35 && wall >= H.speed ? 2 : dn) * dt, up * dt); if (H.body) H.body.halt = H.halt || H.nose;
  if (strafe) { const l = Math.hypot(wx, wz) || 1; H.v.x = lerp(H.v.x, wx / l * want, ex(8)); H.v.z = lerp(H.v.z, wz / l * want, ex(8)); H.speed = Math.hypot(H.v.x, H.v.z); H.dir = H.speed > 0.08 ? wrapA(Math.atan2(H.v.x, H.v.z) - H.yaw) : 0; }
  else { if (H.halt) H.v.set(hx * H.speed, 0, hz * H.speed); else H.v.set(Math.sin(H.yaw) * H.speed, 0, Math.cos(H.yaw) * H.speed); H.dir *= 1 - ex(10); }
  { const v = H.speed, go = !H.halt && !HERO.goal && !SALT.way && !DRIVE.act && !H.locked && !HP.by && dt > 0, ux = v > 0.05 ? H.v.x / v : 0, uz = v > 0.05 ? H.v.z / v : 0, stop = on ? 0.3 * v : v * v / 14; if (!go || v > 3 || !offTheEdge(H.p.x + ux * stop, H.p.z + uz * stop, H.p.y + 0.3, ux, uz, on)) _edge[0] = _edge[1] = 0; const e = ex(on ? 9 : 16); H.ex = (H.ex || 0) + (_edge[0] - (H.ex || 0)) * e; H.ez = (H.ez || 0) + (_edge[1] - (H.ez || 0)) * e; if (Math.abs(H.ex) + Math.abs(H.ez) < 0.004) H.ex = H.ez = 0; }
  // ---- the step itself, and everything that is in the way
  const ox = H.p.x, oz = H.p.z; ME.set(ox + (H.v.x + H.ex) * dt, H.p.y + C.eye, oz + (H.v.z + H.ez) * dt); bumpPeople(ME, 0.6);
  for (let k = 0; k < 2; k++) { trunksNear(ME.x, ME.z, 0.27, (t, dx, dz, d, R) => { if (d > 1e-3) { ME.x = t.x + dx / d * R; ME.z = t.z + dz / d * R; } }); collide(ME, 0.33); }
  { const foot = H.p.y, edge = (x, z) => { const d = foot - groundHeight(x, z, foot); return d > 1.25 || (d > 0.45 && foot - d < WORLD.waterLevel + 0.15); }; if (edge(ME.x, ME.z)) { if (!edge(ME.x, oz)) ME.z = oz; else if (!edge(ox, ME.z)) ME.x = ox; else { ME.x = ox; ME.z = oz; } } }
  const went = Math.hypot(ME.x - ox, ME.z - oz); if (dt > 0) { const real = went / dt; if (real < H.speed * 0.8) { H.speed = Math.max(real, Math.min(H.speed, real + 0.25)); if (H.halt && !H.halt.t && ++H.halt.off > 2) { H.halt.x = H.p.x; H.halt.z = H.p.z; } } H.anim = lerp(H.anim, Math.min(real, 6), ex(12)); }   // against a wall he stops walking instead of treading the air
  H.p.x = ME.x; H.p.z = ME.z; H.p.y = walkRise(H, groundHeight(H.p.x, H.p.z, (H.rise && Math.abs(H.rise.y - H.p.y) < 0.004 ? H.rise.g : H.p.y) + 0.1), H.p.y, went, dt); ME.y = H.p.y + C.eye;
  // ---- what the body makes of it
  H.go = lerp(H.go, smooth(0.04, 0.45, H.anim), ex(11)); if (!on && H.speed < 0.05 && H.go < 0.02) H.go = 0;
  { const b = H.body, K = FOLK.on && FOLK.kinds[b.kind]; b.yaw = H.yaw; if (K) H.ph = walkStep(b, K, dt).ph; else { gaitAt(H.anim, 0.87); H.ph += went / _G.len; } }   // his feet: 07eb_walk.js
  H.acc = lerp(H.acc, dt > 0 ? (H.speed - was) / dt : 0, ex(7)); H.bank = lerp(H.bank, clamp(-H.turn * H.speed * 0.012, -0.17, 0.17), ex(7)); H.wind = clamp(H.wind + (H.old ? (H.anim > 1.15 ? dt / 6 : -dt / 12) : H.anim > 4 ? dt / 14 : -dt / 11), 0, 1); H.idle = on || H.speed > 0.1 || H.aimOn ? 0 : H.idle + dt;
  { const l = wrapA(C.yaw + Math.PI - H.yaw), k = 1 - smooth(1.7, 2.3, Math.abs(l)); H.look = lerp(H.look, clamp(l, -1.25, 1.25) * k * (1 - 0.35 * smooth(3, 5, H.anim)), ex(6)); H.nod = lerp(H.nod, clamp(C.pitch + 0.08, -0.7, 0.7) * k, ex(6)); }
  H.torch = clamp(H.torch + (flashOn ? 1 : -1) * dt * 3.2, 0, 1);
  C.vel.copy(H.v); C.bob = H.ph * 6.283185 - Math.PI / 4; H.show = true; heroCamera(dt);
}

// ---------------------------------------------------------------- the camera on its boom
let boomTop = 0;
const HUNG = [];   // things that hang in a room at the height of the camera: x, y, z, how big
function boomClear(ax, ay, az, bx, by, bz, r) {   // how far from a toward b (0 to 1) a ball of radius r gets before it meets something
  let best = 1; const dx = bx - ax, dy = by - ay, dz = bz - az, X0 = Math.min(ax, bx) - r, X1 = Math.max(ax, bx) + r, Z0 = Math.min(az, bz) - r, Z1 = Math.max(az, bz) + r;
  for (const c of COLLIDERS) {
    if (c.x0 > X1 || c.x1 < X0 || c.z0 > Z1 || c.z1 < Z0 || c.top < Math.min(ay, by) - r || (c.thin && c.top > ay - 0.2) || (c.on && !c.on())) continue;   // a pole or a tree in between only passes through the picture
    let px, pz, vx = dx, vz = dz, hx, hz; if (c.ry !== undefined) { const cs = Math.cos(c.ry), sn = Math.sin(c.ry), qx = ax - c.cx, qz = az - c.cz; px = qx * cs - qz * sn; pz = qx * sn + qz * cs; vx = dx * cs - dz * sn; vz = dx * sn + dz * cs; hx = c.hx + r; hz = c.hz + r; } else { px = ax - (c.x0 + c.x1) / 2; pz = az - (c.z0 + c.z1) / 2; hx = (c.x1 - c.x0) / 2 + r; hz = (c.z1 - c.z0) / 2 + r; }
    const top = c.top + r * 0.7, bot = c.above ? c.above(ax) - 1.2 : -1e9; if (Math.abs(px) < hx && Math.abs(pz) < hz && ay < top && ay > bot) continue; let t0 = 0, t1 = best;
    for (const [q, w, lo, hi] of [[px, vx, -hx, hx], [pz, vz, -hz, hz], [ay, dy, bot, top]]) { if (Math.abs(w) < 1e-9) { if (q < lo || q > hi) { t1 = -1; break; } } else { let a = (lo - q) / w, b = (hi - q) / w; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) break; } }
    if (t0 <= t1 && t0 < best) { best = t0; boomTop = c.top; }
  }
  for (const q of HUNG) {   // a lamp on a chain is no wall, but it must not swallow the picture
    const ox = ax - q[0], oz = az - q[2]; if (Math.abs(ox) > 5 || Math.abs(oz) > 5) continue; const oy = ay - q[1], R = q[3] + r, a = dx * dx + dy * dy + dz * dz, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - R * R, D = b * b - a * c; if (c <= 0 || b >= 0 || D <= 0 || a < 1e-9) continue; const t = (-b - Math.sqrt(D)) / a; if (t < best) { best = t; boomTop = 1e3; }
  }
  return best;
}
const _bV = new THREE.Vector3();
function boomGround(ax, ay, az, bx, by, bz) {   // the same for the ground, a floor, and the underside of a roof
  const n = 10, foot = ME.y - CAM.eye + 0.9; for (let i = 1; i <= n; i++) { const t = i / n, x = lerp(ax, bx, t), y = lerp(ay, by, t), z = lerp(az, bz, t); let bad = y < groundHeight(x, z, foot) + 0.24;
    if (CABIN.in) bad = bad || CABIN.solid(_bV.set(x, y, z)); else if (!bad) for (const o of DRY.near) if (y > o.y - 0.2 && y < o.y + 0.7) { const dx = x - o.cx, dz = z - o.cz; if (Math.abs(dx * o.c - dz * o.s) < o.hx && Math.abs(dx * o.s + dz * o.c) < o.hz) { bad = true; break; } }
    if (bad) return Math.max(0.12, (i - 0.9) / n); } return 1;
}
function sameRoom(x, y, z, fx, fy, fz, dist, dt) {   // he is in the room: the camera comes in too, and does not look on from behind the door. He is outside: it does not stay behind
  const H = HERO, inside = roomOf(H.p.x, y, H.p.z, -0.25); let t = dist; const n = 14; if (inside || !roomOf(H.p.x, y, H.p.z, 0.3)) for (let i = 1; i <= n; i++) { const d = dist * i / n, R = roomOf(x - fx * d, y - fy * d, z - fz * d, inside ? (i === n ? -0.14 : 0.06) : -0.05); if (!R === !!inside) { t = dist * Math.max(0.3, i - (inside ? 1.6 : 1.2)) / n; break; } }
  H.door = H.snap ? t : t < (H.door ?? dist) ? Math.max(t, lerp(H.door ?? dist, t, 1 - Math.exp(-dt * 7)) - dt) : lerp(H.door, t, 1 - Math.exp(-dt * 9)); return H.door;
}
function heroCamera(dt) {
  const H = HERO, C = CAM, ex = (r) => 1 - Math.exp(-dt * r), a = smooth(0, 1, H.aim), run = smooth(2.6, 5, H.anim), tall = camera.aspect < 1 ? 1 : 0, t = U.time.value;
  // ---- on a touch screen or a pad the camera comes round behind him by itself, as long as the thumb leaves it alone
  H.quiet += dt; if (C.soft && H.quiet > 1.1 && H.speed > 0.6 && !H.aimOn && !DRIVE.act) { const d = wrapA(H.yaw + Math.PI - C.yaw); C.yaw += Math.sin(d) * 0.62 * dt * Math.min(1, H.speed / 2.8) * smooth(1.1, 2, H.quiet) * (1 - smooth(1.7, 2.5, Math.abs(d))); C.pitch += (-0.1 - C.pitch) * dt * 0.35 * smooth(1.1, 2.5, H.quiet); }
  const lens = lerp(55, 41, a) + 3 * run; if (Math.abs(lens - H.lens) > 0.01) { H.lens = lerp(H.lens, lens, H.snap ? 1 : ex(7)); camera.fov = H.lens; camera.updateProjectionMatrix(); }
  const wide = Math.tan(H.lens * Math.PI / 360) * camera.aspect; const dist = lerp(H.view === 1 ? 4.0 : 2.75, 1.45 + 0.5 * tall, a) + 0.35 * run + tall * (1 - a) * 0.6, side = Math.min(lerp(H.view === 1 ? 0.5 : 0.5, 0.46, a), dist * wide * 0.4) * (STATE.indoor ? 0.75 : 1) + 0.13 * tall * GUN.aim, tight = 1 - smooth(0.5, 1.25, H.boom), up = lerp(1.6, 1.62, a) + (H.view === 1 ? 0.12 : 0) - 0.04 * run + 0.1 * tight;   // squeezed against a wall it looks past his shoulder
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
  const low = NERVE.low + 0.6 * NERVE.jolt, s = 0.0016 + 0.0014 * run + 0.0006 * H.wind + 0.0034 * low, w = (n, o) => Math.sin(t * n + o) * 0.6 + Math.sin(t * n * 2.13 + o * 1.7) * 0.4;   // nobody holds a camera quite still
  camera.rotation.set(C.pitch + s * w(0.71, 1) + 0.0022 * run * Math.sin(H.ph * 12.566), C.yaw + s * w(0.53, 4) + 0.0011 * low * shiver(t, 1), s * 0.9 * w(0.43, 2) + 0.0009 * low * shiver(t, 2) + 0.004 * run * Math.sin(H.ph * 6.2832) - H.bank * 0.06, 'YXZ'); camBlend(dt); camera.updateMatrixWorld(); H.cam.copy(camera.position); heroTorch();
}
const _tA = new THREE.Vector3(), _tB = new THREE.Vector3(), _tM = new THREE.Matrix4();
function heroTorch() {   // the light leaves his hand, not the lens, and lands where you look (as far as his arm can turn)
  const H = HERO, C = CAM; if (CAM.mode !== 'walk' || H.view === 2) { flashlight.position.set(0.25, -0.25, 0); flashlight.target.position.set(0.1, -0.35, -5); flashlight.updateMatrixWorld(); flashlight.target.updateMatrixWorld(); H.hand.setFromMatrixPosition(flashlight.matrixWorld); H.beam.setFromMatrixPosition(flashlight.target.matrixWorld).sub(H.hand).normalize(); torchRoom(); return; }
  const l = wrapA(C.yaw + Math.PI - H.yaw), yaw = H.yaw + clamp(l, -1.35, 1.35) * (1 - smooth(2.2, 2.9, Math.abs(l))), cp = Math.cos(C.pitch), far = 9; if (H.row < 0) H.hand.set(H.p.x - Math.cos(H.yaw) * 0.22 + Math.sin(H.yaw) * 0.34, H.p.y + 1.18, H.p.z + Math.sin(H.yaw) * 0.22 + Math.cos(H.yaw) * 0.34);
  _tB.copy(camera.position); _tB.x += Math.sin(yaw) * cp * far; _tB.y += Math.sin(C.pitch) * far; _tB.z += Math.cos(yaw) * cp * far; { const q = far * 0.013 * (NERVE.low + 0.5 * NERVE.jolt); if (q > 0.001) { _tB.x += q * shiver(U.time.value, 3); _tB.y += q * shiver(U.time.value, 4); _tB.z += q * shiver(U.time.value, 5); } } H.beam.subVectors(_tB, H.hand).normalize();   // the beam trembles with him
  torchFrom();
}
function torchFrom() {   // from his hand (H.hand) along H.beam, in the camera's own measures
  const H = HERO; _tA.copy(H.hand).addScaledVector(H.beam, 0.16); _tM.copy(camera.matrixWorld).invert(); flashlight.position.copy(_tA).applyMatrix4(_tM); flashlight.target.position.copy(_tA).addScaledVector(H.beam, 5).applyMatrix4(_tM); flashlight.updateMatrixWorld(); flashlight.target.updateMatrixWorld(); torchRoom();
}
const _tL = new THREE.Vector3(), _tD = new THREE.Vector3();
function roomOf(x, y, z, grow) {   // the walk-in room this point is in (its box made bigger or smaller by grow)
  for (const R of LITROOMS) { const c = R.U.uProbe.value; if (Math.abs(c.x - x) > 14 || Math.abs(c.z - z) > 14) continue; _tL.set(x, y, z).applyMatrix4(R.U.uRoomInv.value); const b = R.box; if (_tL.x > b[0] - grow && _tL.x < b[1] + grow && _tL.z > b[4] - grow && _tL.z < b[5] + grow && _tL.y > b[2] - 0.6 && _tL.y < b[3] + 0.4) return R; } return null;
}
function beamBody(h, b) {   // somebody standing in the light, how near? (white sheets are not frightening)
  let best = 9; const see = (p) => { if (p.gone || p === HERO.body) return; const x = p.pos.x - h.x, z = p.pos.z - h.z; if (Math.abs(x) > 4.5 || Math.abs(z) > 4.5) return; const t = x * b.x + z * b.z; if (t < 0.1 || Math.abs(p.pos.y + 1.1 - h.y - b.y * t) > 1.2) return; const off = Math.sqrt(Math.max(0, x * x + z * z - t * t)); if (off < 0.35 + t * 0.32) best = Math.min(best, Math.max(0.1, t * 0.85 - 0.35) + Math.max(0, off - 0.35) * 1.2); };
  for (const p of FOES) if (p.pos) see(p); for (const p of PEOPLE.list) see(p); return best;
}
function torchRoom() {   // indoors the spot on the wall lights the rest of the room
  const H = HERO, B = ROOM_TORCH.uRBnc.value; TORCH.pos.copy(H.hand).addScaledVector(H.beam, 0.2); TORCH.dir.copy(H.beam); TORCH.glow = (STATE.indoor ? 0.12 : 1.3) * NERVE.cell; if (!flashOn) { B.w = 0; return; }
  const h = H.hand, g = Math.min(boomClear(h.x, h.y, h.z, h.x + H.beam.x * 9, h.y + H.beam.y * 9, h.z + H.beam.z * 9, 0.01) * 9, beamBody(h, H.beam)), R = roomOf(h.x, h.y, h.z, 0.1), gain = (d) => { const k = clamp((d + 0.45) / 3.6, 0.16, 1); H.gain = lerp(H.gain ?? k, k, 1 - Math.exp(-H.dt * 9)); flashlight.intensity = 330 * H.gain * NERVE.cell; };   // close to a wall the eye would shut down; here the lamp does
  if (!R) { B.w = 0; gain(g); return; } const b = R.box; _tD.copy(H.beam).transformDirection(R.U.uRoomInv.value); let t = 1e9, ax = 0; const q = [_tL.x, _tL.y, _tL.z], d = [_tD.x, _tD.y, _tD.z]; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-5) continue; const e = ((d[k] > 0 ? b[k * 2 + 1] : b[k * 2]) - q[k]) / d[k]; if (e < t) { t = e; ax = k; } }
  const N = ROOM_TORCH.uRBncN.value; if (g < t - 0.1) { t = g; N.copy(H.beam).negate(); } else { N.set(ax === 0 ? -Math.sign(d[0]) : 0, ax === 1 ? -Math.sign(d[1]) : 0, ax === 2 ? -Math.sign(d[2]) : 0).transformDirection(R.F.m); }
  gain(t); t = Math.max(0.15, t - 0.12); B.set(h.x + H.beam.x * t, h.y + H.beam.y * t, h.z + H.beam.z * t, 3.6 * H.gain * NERVE.cell);
}
function heroBone(b, x, y, z, out) { const D = FOLK.data, o = HERO.row * FOLK.W * 4 + b * 12; return out.set(D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3], D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7], D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11]); }
function heroTooClose() { if (STORY.shot) return false; const dx = camera.position.x - HERO.p.x, dz = camera.position.z - HERO.p.z, d = Math.hypot(dx, dz); return camera.position.y - HERO.p.y < 2.1 && (d < 0.36 || (d < 0.9 && dx * Math.sin(CAM.yaw) + dz * Math.cos(CAM.yaw) < 0.42)); }   // no room for the camera: you see through his eyes for a moment
const EYEARM = { drink: [-0.005, 0.14], smoke: [-0.084, 0.03] };   // seen through his own eyes the hands come this much higher and further ahead, or a cup at his lips would lie below the picture; a cigarette between his lips must run out of it at the bottom
function armsDraw(t) {   // through his eyes: his forearms and what they hold
  const H = HERO, b = H.body, x = b.pos.x, y = b.pos.y, z = b.pos.z, yaw = CAM.yaw + Math.PI, E = EYEARM[HANDY.kind] || EYEARM.drink; if (GLASS.man) { GLASS.man.visible = false; for (const q of GLASS.torch) q.visible = false; } b.yaw = yaw; b.phase = (H.ph % 1) * 6.2832; b.moving = H.go > 0.3; H.row = FOLK.used; if (H.row >= FOLK.rows) { H.row = -1; return; }
  b.pos.set(ME.x + Math.sin(yaw) * E[1], y + E[0], ME.z + Math.cos(yaw) * E[1]); drawFolk(b, t, 0.1); b.pos.set(x, y, z); H.thin = true; FOLK.thin.value = 0; handyDraw(); armsOnly(FOLK.kinds[b.kind], FOLK.data, H.row * FOLK.W * 4);
}
function drawHero(t) {   // from updatePeople, among the others
  if (LID.a > 0.002 && FOLK.on) bootDraw(); const H = HERO; if (GLASS.man) { GLASS.man.visible = false; for (const q of GLASS.torch) q.visible = false; } if ((DRIVE.on || (DRIVE.act && DRIVE.act.kind !== 'walk')) && CAM.mode === 'walk' && !TITLE.on) { H.row = -1; wadeAtWheel(t); return; } if (H.view === 2 && HANDY.kind && CAM.mode === 'walk' && FOLK.on && H.body && H.show && !TITLE.on && !STORY.shot && !STORY.hide) { armsDraw(t); return; } if (H.thin) { H.thin = false; FOLK.thin.value = 1; } if (!H.show || !H.body || TITLE.on || STORY.hide || (CAM.mode === 'walk' && (H.view === 2 || heroTooClose() || lookHides()))) { H.row = -1; if (H.show && GLASS.on) glassMan(t); return; } H.body.yaw = H.yaw; H.body.phase = (H.ph % 1) * 6.2832; H.body.moving = H.go > 0.3;
  if (!FOLK.on) { drawPerson(H.body, t); H.hand.set(H.p.x + Math.sin(H.yaw) * 0.4, H.p.y + 1.15, H.p.z + Math.cos(H.yaw) * 0.4); return; }
  H.row = FOLK.used; drawFolk(H.body, t, H.p.distanceToSquared(camera.position)); { const K = FOLK.kinds[H.body.kind], u = K.h / 1.75, c = GRIP.tube; if (GUN.side > 0.5) heroBone(7, K.J[21] + c[0] * u, K.J[22] + c[1] * u, K.J[23] + c[2] * u, H.hand); else heroBone(10, K.J[30] - c[0] * u, K.J[31] + c[1] * u, K.J[32] + c[2] * u, H.hand); gunDraw(K); }
  if (H.torch > 0.35) { _tA.copy(H.beam); _tB.set(0, 1, 0).cross(_tA).normalize(); const up = _hw.crossVectors(_tA, _tB); _tM.makeBasis(_tB, up, _tA).setPosition(H.hand.x - _tA.x * 0.095, H.hand.y - _tA.y * 0.095, H.hand.z - _tA.z * 0.095); drawTorch(_tM, flashOn ? NERVE.cell : 0); }
  handyDraw();
}

// ---------------------------------------------------------------- a gamepad, if there is one: sticks, A run, B or right stick the view, X use, Y or up the light, left trigger aim
const PAD = { on: false, x: 0, y: 0, lx: 0, ly: 0, run: false, was: [] };
function readPad(dt) {
  let g = null; try { for (const q of navigator.getGamepads?.() || []) if (q && q.connected && q.axes.length >= 4) { g = q; break; } } catch (e) { } if (!g) { if (PAD.on) { PAD.on = false; PAD.x = PAD.y = PAD.lx = PAD.ly = 0; PAD.run = false; HERO.aimOn = false; } return; } PAD.on = true;
  const dead = (x, y) => { const l = Math.hypot(x, y), k = l < 0.16 ? 0 : Math.min(1, (l - 0.16) / 0.8) / l; return [x * k, y * k]; }, [mx, my] = dead(g.axes[0], g.axes[1]), [lx, ly] = dead(g.axes[2], g.axes[3]), b = (i) => (g.buttons[i]?.value ?? 0) > 0.4, hit = (i) => b(i) && !PAD.was[i];
  PAD.x = mx; PAD.y = -my; if ((lx || ly) && !WHEEL.on) { const k = lerp(2.7 * SETTINGS.look, 1.3 * SETTINGS.aimLook, HERO.aim); CAM.yaw -= lx * Math.abs(lx) * k * dt; CAM.pitch = clamp(CAM.pitch - ly * Math.abs(ly) * k * (SETTINGS.invY ? -0.7 : 0.7) * dt, -1.2, 1.1); HERO.quiet = 0; CAM.soft = true; }
  if (mx || my) CAM.soft = true;
  if (STORY.scene && !TALK.ask) { if (hit(0) || hit(1) || hit(2)) sceneSkip(); if (hit(9)) menuOpen(); PAD.x = PAD.y = 0; PAD.run = false; PAD.was = g.buttons.map((q) => q.value > 0.4); return; }
  if (askPad(hit)) { PAD.was = g.buttons.map((q) => q.value > 0.4); return; }
  if (DRIVE.on) { const T = (i) => g.buttons[i]?.value ?? 0, G = DRIVE.pad; G.gas = T(7); G.brk = T(6); G.hand = b(0); if (hit(2)) useIt(); if (hit(3) || hit(12)) lightKey(); if (hit(11) || hit(1)) nextView(); if (hit(13)) wiperKey(); if (hit(15)) radioKey(1); if (hit(14)) radioKey(-1); if (hit(9)) menuOpen(); if (hit(8)) ledgerKey(); DRIVE.horn = b(4); PAD.run = false; PAD.lt = false; PAD.was = g.buttons.map((q) => q.value > 0.4); return; }   // triggers are the pedals, A the handbrake
  if (BOOT.on) { bootPad(hit, mx, my, dt); PAD.was = g.buttons.map((q) => q.value > 0.4); return; }
  if (HP.by) { if (g.buttons.some((q, i) => hit(i))) heldPull(); PAD.was = g.buttons.map((q) => q.value > 0.4); return; }
  if (hit(0)) PAD.run = !PAD.run; if (Math.hypot(mx, my) < 0.2) PAD.run = false; if (hit(2)) { if (USE.a || !GUN.id) useIt('pad'); else gunReload(); } if (hit(3) || hit(12)) flashKey(); if (hit(15)) smokeKey(); if (hit(14)) gunShell(1); if (hit(5)) gunKey(); { const f = b(7); if (f !== PAD.rt) { PAD.rt = f; fireKey(f); } const w = b(4); if (w !== PAD.lb) { PAD.lb = w; if (w) wheelOpen(); else wheelClose(); } if (WHEEL.on && Math.hypot(lx, ly) > 0.4) wheelPick(lx, ly); } if (hit(11) || hit(1)) nextView(); if (hit(10)) sightKey(); if (hit(9)) menuOpen(); if (hit(8)) ledgerKey(); const lt = b(6); if (lt !== PAD.lt) { HERO.aimOn = lt; PAD.lt = lt; }
  PAD.was = g.buttons.map((q) => q.value > 0.4);
}
// ---------------------------------------------------------------- one button for whatever is in reach. Others add to ACTIONS: { at: Vector3 or () => Vector3, r, label or () => label, on: () => bool, run }
const ACTIONS = [], USE = { a: null, d: 0 };
function findUse() {
  let best = null, bd = 1e9; if (DRIVE.act) best = null; else if (DRIVE.on) best = rideUse() || (Math.abs(DRIVE.u) < 2.5 && !DRIVE.out && !STORY.stay ? GETOUT : null); else if (CAM.mode === 'walk' && !TITLE.on && !HERO.locked) for (const a of ACTIONS) { const q = typeof a.at === 'function' ? a.at() : a.at; if (!q) continue; const dx = q.x - ME.x, dz = q.z - ME.z, d = Math.hypot(dx, dz); if (d > a.r || Math.abs(q.y - ME.y) > 2.4 || (a.on && !a.on()) || (storyOnly() && !a.story)) continue; const s = d + (d > 0.7 ? 0.8 * (1 - (dx * -Math.sin(CAM.yaw) + dz * -Math.cos(CAM.yaw)) / d) : 0) + (a.later ? a.later() : 0); if (s < bd) { bd = s; best = a; } }
  const label = best ? (typeof best.label === 'function' ? best.label() : best.label) : ''; if (best !== USE.a || label !== USE.label) { USE.a = best; USE.label = label; const el = $('use'); el.classList.toggle('on', !!best); if (best) $('useText').textContent = label; }
}
const GETOUT = { label: 'Get out', run: () => driveOut() };
function lightKey() { if (DRIVE.act && DRIVE.act.kind !== 'walk') return; if (DRIVE.on) carLights(); else flashKey(); }
function useIt(by = 'key') { if (BOOT.on) return bootUse(); if (LOOKC.on) return lookDone(); if (DRIVE.act) return; if (DRIVE.on) { const a = rideUse(); if (a) a.run(); else if (!HERO.locked) driveOut(); return; } if (TALK.ask) return; if (USE.a && !HERO.locked) { if (USE.a.hold) holdStart(USE.a, by); else USE.a.run(); } }
const VIEWS = ['Close behind', 'Further back', 'Through his eyes'], CARVIEWS = ['Behind the car', 'Further back', 'At the wheel'];
function nextView() { if (CAM.mode !== 'walk') { CAM.mode = 'walk'; syncUI(); return; } const H = HERO; WORK.eyes = false; if (DRIVE.on) { H.view = (H.view + 1) % 3; H.snap = true; H.quiet = 9; showToast(CARVIEWS[H.view]); return; } viewTo((H.view + 1) % 3); showToast(VIEWS[H.view]); }
function viewTo(v) { const H = HERO; H.view = v; if (H.view === 2) { camera.position.copy(ME); camera.fov = 55; H.lens = 55; camera.updateProjectionMatrix(); CAM.yaw = wrapA(H.yaw + Math.PI); H.cam.copy(camera.position); } else if (H.view === 0) { H.yaw = CAM.yaw + Math.PI; H.snap = true; H.cam.copy(camera.position); } }

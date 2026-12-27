// =====================================================================================
// P1 COAST ROAD — October 12, 1996, 4:40 in the afternoon. Wade drives the Deacon down Highway 9 while the opening credits run, past Deputy Haskett and out onto the Widow's Span.
//   Parts: 'road' (the opening, a kilometre of coast, Gus's tape), 'bridge' (the checkpoint) and 'span' (the crossing, the girl, the lamps, the sign).
//   P1S is what only this mission needs. The road it drives on is 05ic_coast.js, the mirror 08ed_mirror.js, the hand on the glass DROPS.print (08ea_deacon_rain.js). For scenes the car drives itself: DRIVE.auto, see pilot() in 08e_deacon.js.
//   s is always metres along P1S.rt: down the coast, over the bridge and on to Main Street.
// =====================================================================================
const P1S = { rt: null, mark: 0, sign: 0, girlS: 0, girl: null, eli: null, torch: null, key: null, cred: 0, tape: 0, wade: 0, out: '', t: 0, dark: 0, far: 0, astray: 0, jam: 0, print: null, breath: 0, end: 0, run: 0 };
let LANE = P1S;   // whose route laneAt, carS, carAt and wayStep go by: { rt, far, astray, jam, girlS, wrong, last }. Another mission that drives puts its own state here in set(); P1's clean() puts it back
const cabAt = (x, y, z) => () => carP(x, y, z, new THREE.Vector3());   // a spot in the Deacon, wherever it is by now
function laneAt(s, off = 1.75) { const q = routeAt(LANE.rt, s, {}); return { x: q.x - q.dz * off, z: q.z + q.dx * off, yaw: Math.atan2(q.dx, q.dz) }; }   // off: metres to the right of the middle
const byRoad = (s, side, up) => () => { const q = laneAt(s, side); return [q.x, groundHeight(q.x, q.z) + up, q.z]; };
const byMark = (x, y, z) => () => { const q = laneAt(P1S.mark), c = Math.cos(q.yaw), n = Math.sin(q.yaw); return [q.x + c * x + n * z, groundHeight(q.x, q.z) + y, q.z - n * x + c * z]; };   // measured like the car when it stands at the checkpoint: x to its left, z ahead
const carS = () => routeNear(LANE.rt, DRIVE.p.x, DRIVE.p.z).s;
function carAt(s, v, off = 1.75) {   // the Deacon is here now, on the road, this fast. Wade at the wheel
  const D = DRIVE, q = laneAt(s, off); if (!D.on) { storyPut(q.x, q.z, q.yaw); deaconPut(q.x, q.z, q.yaw); D.told = true; driveEnter(true); } else deaconPut(q.x, q.z, q.yaw);
  D.run = 1; D.v.set(Math.sin(q.yaw) * v, 0, Math.cos(q.yaw) * v); D.u = v; D.gear = v > 15 ? 3 : v > 8 ? 2 : 1; D.rpm = 1500; D.moved = true; D.lit = true; ME.set(D.p.x, D.p.y + CAM.eye, D.p.z); HERO.snap = true; HERO.quiet = 9; LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0);
}
const wadeLooks = (at, mood = null) => { const m = ioMan(); m.gaze = at; m.mood = mood; };

// ---------------------------------------------------------------- Deputy Haskett, 24, in the county's yellow slicker
function eliPose(p, K, t) {   // e: wave (the flashlight over his head, side to side), lean (down to the window, a hand on the door), go (waves them through), nod, turn
  const e = p.e, J = K.J, u = K.h / 1.75, s = p.scale * (p.kscale || 1), L = e.lean, b = Math.sin(t * 1.3) * 0.012, sway = 0.014 * Math.sin(t * 0.7) + 0.01 * Math.sin(t * 1.9 + 1), hop = e.wave * 0.012 * Math.sin(t * 7.4);
  fRot(0, 0.02 + 0.5 * L, 0.02, sway); fRot(1, 0.03 + 0.26 * L, 0, -sway * 0.6 + 0.05 * e.wave * Math.sin(t * 3.7)); fRot(2, 0.04 + b + 0.22 * L, 0.05 * L, 0); fRot(3, 0.03 - 0.12 * L, 0, 0); fRot(4, (e.nod || 0) - 0.5 * L + 0.02 * Math.sin(t * 0.9), e.turn || 0, 0.03 * Math.sin(t * 0.53) + (e.tilt || 0));
  for (const q of [1, -1]) { const a = q > 0; fRot(a ? 5 : 8, 0.04, 0, -0.04 * q, true); fRot(a ? 6 : 9, -0.25, 0, 0, true); fRot(a ? 7 : 10, -0.1, 0, 0, true); for (const k of a ? [11, 12, 13] : [14, 15, 16]) fRot(k, 0, 0, 0, true); }
  fSolve(J, sway * 0.6, J[1] - 0.016 - 0.05 * L + hop, J[2] - 0.2 * L); p.eyes = fOn(J, 4, ...K.ends[3]).slice(); for (const q of [1, -1]) { const a = q > 0 ? 11 : 14, h = a + 2; fIK(J, a, (0.115 + 0.015 * q) * q * u, K.ankle, J[13 * 3 + 2] + (q > 0 ? 0.06 : -0.07) * u - 0.05 * L, 0.14 * q, 0.1, 1); fRot(h, 0, 0.16 * q, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; }
  // the flashlight: over his head and across, or down beside his leg, or pointing the way over the bridge
  const a = Math.sin(t * 3.7) * 0.85, g = e.go, gs = Math.sin(t * 2.3) * 0.5 + 0.5, S3 = [_fP[24], _fP[25], _fP[26]], P0 = [S3[0] - 0.03 * u, S3[1] - 0.42 * u, S3[2] + (0.27 - 0.16 * L) * u], D0 = [0.05, -0.55, 0.85], P1 = [S3[0] + (-0.13 + 0.3 * Math.sin(a)) * u, S3[1] + (0.12 + 0.34 * Math.cos(a)) * u, S3[2] + 0.2 * u], D1 = [Math.sin(a) * 0.75, 0.42, 0.7], P2 = [S3[0] - lerp(0.12, 0.42, gs) * u, S3[1] - lerp(0.24, 0.02, gs) * u, S3[2] + lerp(0.34, 0.2, gs) * u], D2 = [lerp(-0.25, -0.95, gs), lerp(-0.1, 0.08, gs), lerp(0.95, 0.3, gs)];
  const mix = (A, B, C) => [0, 1, 2].map((i) => A[i] * (1 - e.wave - g) + B[i] * e.wave + C[i] * g), at = mix(P0, P1, P2), d = mix(D0, D1, D2), l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; torchHold(K, J, 1, ...at, d); e.tp = at.map((v) => v * s); e.td = d;
  // his left hand: on the top edge of the door while he leans, else at his side
  if (L > 0.02) { const A = gripAt(K, 1, GRIP.end, GRIP.tips, GRIP.up, [0.24 / s, 0.965 / s, 0.665 / s], [-0.25, -0.3, 0.92], [0.1, 0.94, 0.3]); gripTo(J, 1, A, A, 1, smooth(0.1, 0.9, L), 0.8, -0.6, -0.4); }
}
function eliHere(how) {   // 'wave' in the road, 'door' at Wade's window, 'go' stepping back
  const S = P1S; let p = S.eli; if (!p || !STORY.cast.includes(p)) { p = S.eli = actor({ kind: FOLK.kinds.eli ? 'eli' : 'slicker', mode: 'flash', pose: eliPose, tint: [[0.62, 0.42, 0.035], [0.1, 0.09, 0.075], [0.7, 0.62, 0.5]], hatKind: 'sou', hat: 0xc8a020, seedA: 0.3, lamp: { level: 1 }, e: { wave: 0, lean: 0, go: 0 } }); STORY.cast.push(p); }
  const yaw = laneAt(S.mark).yaw, [x, z, turn] = how === 'wave' ? [0.9, 4.6, Math.PI] : how === 'door' ? [1.6, 0.02, -Math.PI / 2] : [1.95, 0.35, -Math.PI / 2 - 0.35], q = byMark(x, 0, z)(); p.pos.set(q[0], groundHeight(q[0], q[2]), q[2]); p.yaw = yaw + turn; Object.assign(p.e, { wave: how === 'wave' ? 1 : 0, lean: how === 'door' ? 1 : 0, go: how === 'go' ? 1 : 0, nod: 0, turn: 0, tilt: 0 }); p.fc = null; p.gaze = how === 'door' ? () => wadeEyes() : () => ({ x: DRIVE.p.x, y: DRIVE.p.y + 1.1, z: DRIVE.p.z }); STORY.at.eli = p; STORY.at.wade = () => wadeEyes();
  tickOn('eli', () => { const c = Math.cos(p.yaw), n = Math.sin(p.yaw), e = p.e, T = S.torch; if (!e.tp) return; T.level = 1; T.pos.set(p.pos.x + c * e.tp[0] + n * e.tp[2], p.pos.y + e.tp[1], p.pos.z - n * e.tp[0] + c * e.tp[2]); T.dir.set(c * e.td[0] + n * e.td[2], e.td[1], -n * e.td[0] + c * e.td[2]).normalize(); T.pos.addScaledVector(T.dir, 0.14); });
}
const _p1W = new THREE.Vector3(), wadeEyes = () => carP(0.36, 1.13, -0.1, _p1W);

// ---------------------------------------------------------------- the opening credits, by the metre
const CREDITS = [[330, 'on the air', 'Dale Pruitt', false], [450, 'as herself', 'The Deacon', true], [640, 'on tape', 'Augustin Fairweather', true], [820, 'directing traffic', 'Deputy Eli Haskett', false], [960, 'not on speaking terms with the ferry', "The Widow's Span", true]];
function roadStep(dt) {   // while he has the wheel, on the coast
  const S = P1S, s = S.s = carS(), D = DRIVE; while (S.cred < CREDITS.length && s > CREDITS[S.cred][0]) { const c = CREDITS[S.cred++]; if (s < c[0] + 60) creditShow(c[1], c[2], c[3], 4.4); }
  if (s > 200 && !S.tip) { S.tip = 1; tip('p1radio', 'Wipers and radio', IS_TOUCH ? 'The two small buttons work the wipers and the radio.' : 'C works the wipers, R the radio. V changes the view.'); }
  // Gus's tape goes in by itself: the last words of it, and out again
  if (S.tape === 0 && s > 610 && RADIO.band !== 3) { S.tape = 1; RADIO.show = []; RADIO.cue = 3; radioTo(3); S.t = 0; } if (S.tape === 1 && (S.t += dt) > 1 && (RADIO.band !== 3 || S.t > 18)) { S.tape = 2; S.t = 0; if (RADIO.band === 3) radioTo(RADIO.back || 1); }
  if (S.tape === 2 && !S.wade && (S.t += dt) > 1.6 && s > 930 && !TALK.L) { S.wade = 1; talk(['P1_WADE_01']); }
  void D;
}
function keyStep() {   // for faces in the car: a little of the grey sky that falls through the windshield. Only while a scene's camera is inside
  const S = P1S, a = S.key, s = STORY.shot; if (!a) return; a.level = lerp(a.level, s?.in ? S.keyK ?? 1 : 0, 0.35); if (a.level < 0.01) { a.level = 0; return; } carP(0.1, 1.3, 0.85, a.pos); a.dir.copy(carP(0.42, 0.98, -0.25, _p1K)).sub(a.pos).normalize();
}
function wayStep(dt) {   // he cannot get lost out here: far off the road, stuck for good or a long way back, and the picture goes dark and he is on it again
  const S = LANE, D = DRIVE; if (STORY.scene || !D.on || HERO.locked) { S.astray = S.jam = 0; return; } const n = routeNear(S.rt, D.p.x, D.p.z), s = n.s, push = D.gas > 0.4 || D.brk > 0.4 && Math.abs(D.u) < 0.4; S.far = Math.max(S.far, s); const back = s < S.far - 170 || s < 6;
  S.astray = n.d > 15 || back ? S.astray + dt : 0; S.jam = push && Math.abs(D.u) < 0.5 && (n.d > 3.4 || Math.abs(wrapA(laneAt(s).yaw - D.yaw)) > 0.6) ? S.jam + dt : Math.max(0, S.jam - dt * 0.5); if (S.astray < 1.4 && S.jam < 4.5) return;
  const to = Math.min(clamp(back ? S.far : Math.min(s, S.far), 24, S.rt.len - 60), S.last ?? S.girlS - 60); S.astray = S.jam = 0; inTheDark(() => { carAt(to, 0); D.r = 0; EYE.snap = 3; }, 500); if (back) showToast(S.wrong || 'Alrgar is the other way');
}
const _p1K = new THREE.Vector3();
const stopNear = () => { const S = P1S, D = DRIVE, d = S.mark - carS(); return d < D.u * D.u / 11 + 12 && d > -30; };

// ---------------------------------------------------------------- halfway over
function girlPose(p, K, t) {   // she stands there. Arms down, feet together, wet to the skin
  const J = K.J, u = K.h / 1.75, b = Math.sin(t * 0.9) * 0.006; fRot(0, 0, 0, 0); fRot(1, 0.02, 0, 0); fRot(2, 0.03 + b, 0, 0); fRot(3, 0.05, 0, 0); fRot(4, 0.14, 0, 0.05); for (const s of [1, -1]) { fRot(s > 0 ? 5 : 8, 0.02, 0, 0.02 * s, true); fRot(s > 0 ? 6 : 9, -0.04, 0, 0, true); fRot(s > 0 ? 7 : 10, 0, 0, 0, true); for (const k of s > 0 ? [11, 12, 13] : [14, 15, 16]) fRot(k, 0, 0, 0, true); } fSolve(J, 0, J[1] - 0.006, J[2]); for (const s of [1, -1]) { const a = s > 0 ? 11 : 14, h = a + 2; fIK(J, a, 0.062 * s * u / 0.75, K.ankle, J[13 * 3 + 2], 0.05 * s, 0.1, 1); fRot(h, 0, 0.02 * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; }
}
function girlHere() { const S = P1S, q = laneAt(S.girlS); S.girl = actor({ kind: 'molly', pos: new THREE.Vector3(q.x, groundHeight(q.x, q.z), q.z), yaw: q.yaw, pose: girlPose, tint: [[0.6, 0.6, 0.56], [0.2, 0.19, 0.18], [0.3, 0.27, 0.25]], wet: 0.5, seedA: 0.2, headK: 0 }); STORY.cast.push(S.girl); }
function spanStep(dt) {   // on the bridge, until something has happened
  const S = P1S, D = DRIVE, s = S.s = carS(), d = S.girlS - s; S.t += dt; if (s < S.fade0) return; if (RADIO.band === 0) radioTo(1); const k = smooth(S.fade0, S.fade1, s); if (k > 0.05 && STORY.goal) STORY.goal.at = null; RADIO.fade = k; WIPES.k = lerp(1, 0.22, k); if (S.out) return; S.top = Math.max(S.top, D.u);
  const g = S.girl, dx = g.pos.x - D.p.x, dz = g.pos.z - D.p.z, side = Math.abs(dx * Math.cos(D.yaw) - dz * Math.sin(D.yaw)), ahead = dx * Math.sin(D.yaw) + dz * Math.cos(D.yaw);
  if (ahead < 3.1 && ahead > -3 && side < 1.35 && Math.abs(D.u) > 1.2) S.out = 'through'; else if (d < 46 && Math.abs(D.u) < 1.2) S.out = 'stop'; else if (d < -5) S.out = 'past';
}
const handOn = (o) => { DROPS.print = P1S.print = { size: 0.115, turn: 0, k: 0, run: 0, lum: o.pane ? 1.9 : 1, ...o }; let t = 0; tickOn('hand', (dt) => { t += dt; const h = P1S.print; if (!h) return tickOff('hand'); h.k = o.k * smooth(0, o.sec, t); h.run = smooth(1.4, 9, t) * 0.8; }); storySound('squeak', null, 0.8); };
function breathOn(k, sec, away = 0) { let t = 0; const B = () => DROPS.u?.uBreath; tickOn('breath', (dt) => { t += dt; const b = B(); if (!b) return; b.value = t < sec ? k * smooth(0, sec, t) : k * (away ? 1 - smooth(sec, sec + away, t) : 1); if (away && t > sec + away) { b.value = 0; tickOff('breath'); } }); }
function crossAuto(v) { const S = P1S; DRIVE.auto = { rt: S.rt, v: () => (S.pace ? S.pace() : v) }; }
function lampsGo() {   // section by section, from the mainland, and faster than he drives
  const S = P1S, n = BRIDGE.lamps.length; let t = 0; S.dark = 0; tickOn('lamps', (dt) => { t += dt; const w = Math.min(n, Math.floor(t / 0.66)); if (w > S.dark) { S.dark = w; spanLamps(w); const a = BRIDGE.lamps[n - w]; storySound('lampout', a.pos, 1); } if (w >= n) tickOff('lamps'); });
}
function spanClear() { RADIO.fade = 0; RADIO.duck = 0; WIPES.k = 1; DROPS.print = P1S.print = null; if (DROPS.u) DROPS.u.uBreath.value = 0; for (const k of ['hand', 'breath', 'lamps', 'span', 'credits']) tickOff(k); }

// ---------------------------------------------------------------- the mission
MISSIONS.push({
  id: 'P1', name: 'Coast Road', date: 'October 12, 1996', day: 0, hour: 16.67, drift: 0.1, till: 17.1, rain: 0.32, fog: 0.14, cars: 0, cut: true, maybe: ['P1_WADE_01'],
  build() {
    const S = P1S; S.rt = routeFrom([['coast', false], ['hwyMain', true], ['hwyN', true]], 14, 'coast'); const N = ROADS.find((r) => r.spec.id === 'hwyN'), at = (x, z) => routeNear(S.rt, x, z).s; S.mark = at(CHECK.pos.x + 3.6, CHECK.pos.z); S.girlS = at(326, BRIDGE.zc); S.fade0 = at(470, BRIDGE.zc); S.fade1 = at(415, BRIDGE.zc); S.sign = S.rt.len - N.len + 34;
    S.torch = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1, 0.9, 0.72), power: 26, angle: 0.36, penumbra: 1, distance: 20, glow: 0.09, kind: 'flashlight', group: 'blink', first: true }); S.torch.level = 0;
    S.key = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), color: new THREE.Color(0.72, 0.84, 1.0), power: 3.4, angle: 0.8, penumbra: 1, distance: 3.2, glow: 0, kind: 'lamp', group: 'blink', first: true }); S.key.level = 0; if (CHECK.man) CHECK.man.when = () => !(STORY.on && MISSIONS[STORY.m].id === 'P1'); rearBuild();
  },
  clean() { const S = LANE = P1S; if (!S.rt) return; spanClear(); DROPS.open = false; RADIO.show = []; RADIO.cue = 0; S.torch.level = S.key.level = 0; S.girl = S.eli = null; spanLamps(0); coastSet(false); STORY.stay = ''; },
  done() { P1S.torch && (P1S.torch.level = P1S.key.level = 0); },
  parts: [
    { id: 'road', set() { const S = P1S; coastSet(true); spanLamps(0); tickOn('key', keyStep); tickOn('way', wayStep); Object.assign(S, { cred: 0, tape: 0, wade: 0, tip: 0, t: 0, out: '', top: 0, far: 0 }); GAME.tips.law = GAME.tips.law || 0; carAt(14, 15); STORY.stay = 'Not out here'; WIPES.wet = 1; RADIO.band = 1; RADIO.tune = 88.1; RADIO.tape = 1; DRIVE.auto = { rt: S.rt, v: 15 }; }, steps: [
      { black: 1 },
      { scene: [
        () => { radioNow({ k: 'air', sec: 1.6 }, talkOf('P1_DALE_01', 'P1_CALLER_01', 'P1_DALE_02', 'P1_CALLER_02', 'P1_DALE_02B'), { k: 'air', sec: 0.9 }, talkOf('P1_DALE_03'), { k: 'air', sec: 900 }); let w = 0; tickOn('score', (dt) => { const c = RADIO.st[1]?.cur; if ((w += dt) > 45 || (!RADIO.show.length && c?.k === 'air' && c.sec > 99)) { scoreCue(); tickOff('score'); } }); wadeLooks(cabAt(0.3, 1.0, 12)); }, 1.6, { card: ['', 'Highway 9, Hollow Sound. October 12, 1996. 4:40 PM.'], sec: 4.2 }, 2.2, () => { carAt(34, 15); scorePlay('title'); },
        { shot: { from: byRoad(104, 3.75, 0.5), to: byRoad(104.6, 3.7, 0.48), look: () => { const p = DRIVE.p; return [p.x, p.y + 0.7, p.z]; }, lens: 34, sec: 7, tall: { lens: 40 } } }, { black: 0, sec: 1.1, go: true }, 1.4, () => creditShow('a game by', 'Shneegle', false, 4.0), 4.3,
        { shot: { in: true, from: cabAt(-0.36, 1.13, 0.5), to: cabAt(-0.3, 1.14, 0.52), look: cabAt(0.33, 1.09, -0.14), look2: cabAt(0.3, 1.09, -0.12), lens: 32, sec: 7, tall: { from: cabAt(-0.24, 1.12, 0.56), to: cabAt(-0.2, 1.13, 0.57), look: cabAt(0.36, 1.06, -0.14), look2: cabAt(0.36, 1.06, -0.14), lens: 31 } } }, 0.7, () => creditShow('driving', 'Wade Calloway', false, 4.4), 0.7, () => wadeLooks(cabAt(0.03, 0.86, 0.36)), 1.5, () => wadeLooks(cabAt(0.3, 1.0, 12), { smile: 0.35 }), 2.9,
        { shot: { in: true, from: cabAt(0.02, 1.2, -0.78), to: cabAt(0.03, 1.2, -0.7), look: cabAt(0.12, 1.0, 1.4), lens: 44, sec: 5.6, tall: { look: cabAt(0.2, 1.0, 1.4), lens: 52 } } }, 5.4,
      ], end(skipped) { const S = P1S; DRIVE.auto = null; wadeLooks(null); if (skipped) carAt(180, 15); } },
      () => tip('p1drive', 'The Deacon', IS_TOUCH ? 'Your left thumb steers. The pedals are on the right.' : 'W is the gas, S the brake. A and D steer.'), () => tickOn('credits', roadStep),
      { goal: 'Take the Widow\u2019s Span to Alrgar', at: () => { const q = laneAt(P1S.mark); return { x: q.x, y: CHECK.pos.y, z: q.z }; }, sign: 'A', till: stopNear, keep: true },
    ] },
    { id: 'bridge', hour: 16.8, set() { const S = P1S; coastSet(true); spanLamps(0); tickOn('key', keyStep); tickOn('way', wayStep); Object.assign(S, { cred: 9, tape: 2, wade: 1, tip: 1, out: '', top: 0, far: 0 }); carAt(S.mark - 30, 11); STORY.stay = 'Not out here'; WIPES.wet = 1; if (RADIO.band === 3) RADIO.band = 1; }, steps: [
      { scene: [
        () => { const S = P1S; tickOff('credits'); tickOff('score'); creditOff(); scoreOut(5); if (RADIO.band === 3) radioTo(1); RADIO.duck = 1; carAt(S.mark - 27, 11); DRIVE.auto = { rt: S.rt, v: (s) => Math.sqrt(Math.max(0, 2 * 2.35 * (S.mark - s - 0.02))) }; eliHere('wave'); wadeLooks(byMark(0.9, 1.4, 4.6)); },
        { shot: { from: byMark(-0.95, 1.5, 8.0), to: byMark(-0.85, 1.45, 7.6), look: byMark(0.62, 1.25, 0), look2: byMark(0.66, 1.18, 0), lens: 36, sec: 6, tall: { from: byMark(-0.3, 1.6, 8.8), to: byMark(-0.25, 1.55, 8.4), look: byMark(0.5, 1.2, 0), look2: byMark(0.5, 1.15, 0), lens: 40 } } }, 5.4,
        () => { eliHere('door'); DROPS.open = true; wadeLooks(() => eliEyes()); }, { shot: { in: true, from: cabAt(-0.4, 1.03, 0.42), to: cabAt(-0.37, 1.03, 0.4), look: cabAt(0.8, 1.13, -0.02), lens: 28, sec: 7, tall: { from: cabAt(-0.48, 1.03, 0.4), to: cabAt(-0.45, 1.03, 0.39), look: cabAt(0.8, 1.13, 0.0), lens: 34 } } }, () => storySound('crank'), 1.1, 'P1_ELI_01',
        { shot: { in: true, from: cabAt(1.5, 1.24, 0.5), to: cabAt(1.46, 1.23, 0.47), look: cabAt(0.37, 1.09, -0.15), lens: 30, sec: 4 } }, 0.35, 'P1_WADE_02', 0.15,
        { shot: { in: true, from: cabAt(0.34, 1.14, 0.3), to: cabAt(0.36, 1.14, 0.28), look: () => eliEyes(), lens: 30, sec: 4 } }, () => { P1S.eli.mood = { smile: 0.8, brow: 0.5 }; }, 'P1_ELI_02',
        () => wadeLooks(cabAt(0.75, 1.02, 0.9), { brow: 0.15 }), { shot: { in: true, from: cabAt(1.02, 1.17, 0.42), to: cabAt(0.98, 1.17, 0.4), look: cabAt(0.37, 1.1, -0.15), lens: 27, sec: 5 } }, 0.5, 'P1_WADE_03', 0.25, () => wadeLooks(() => eliEyes(), { brow: 0.15 }), 0.6,
        { shot: { in: true, from: cabAt(0.34, 1.14, 0.3), to: cabAt(0.38, 1.14, 0.26), look: () => eliEyes(), lens: 27, sec: 8 } }, () => { const p = P1S.eli; p.mood = { smile: 0.9, brow: 0.3 }; tickOn('eliface', () => { const t = STORY.shot?.t ?? 0; p.mood.smile = 0.9 * (1 - smooth(1.0, 1.9, t)) + 0.35 * smooth(2.2, 3, t) * (1 - smooth(3.6, 4, t)); p.mood.brow = 0.3 + 0.35 * smooth(3.7, 4.2, t); p.gaze = t > 3.6 && t < 5.2 ? byMark(-1, 1, 40) : () => wadeEyes(); }); }, 'P1_ELI_03', 0.2,
        { shot: { in: true, from: cabAt(1.42, 1.22, 0.42), to: cabAt(1.4, 1.22, 0.4), look: cabAt(0.37, 1.1, -0.15), lens: 26, sec: 3 } }, 0.25, 'P1_WADE_04', 0.35,
        () => { tickOff('eliface'); eliHere('go'); const p = P1S.eli; p.e.go = 0; p.mood = { smile: 0.6, brow: 0.6 }; p.gaze = () => wadeEyes(); }, { shot: { in: true, from: cabAt(0.64, 1.08, -0.16), to: cabAt(0.66, 1.08, -0.13), look: () => { const q = eliEyes(); return [q.x, q.y - 0.2, q.z]; }, lens: 40, sec: 6 } }, 'P1_ELI_04', 0.4,
      ], end() { const S = P1S; tickOff('eliface'); DROPS.open = false; DRIVE.auto = null; if (S.eli) S.eli.mood = null; wadeLooks(null); RADIO.duck = 0; carAt(S.mark, 0); eliHere('go'); goalSet(null); } },
    ] },
    { id: 'span', hour: 16.9, rain: 0.5, fog: 0.25, set() { const S = P1S; coastSet(true); spanLamps(0); tickOn('key', keyStep); tickOn('way', wayStep); Object.assign(S, { cred: 9, tape: 2, wade: 1, tip: 1, far: 0 }); carAt(S.mark, 0); eliHere('go'); STORY.stay = 'Not on the bridge'; WIPES.wet = 1; if (RADIO.band === 3) RADIO.band = 1; }, steps: [
      () => { const S = P1S; Object.assign(S, { out: '', top: 0, t: 0, pace: null }); STORY.stay = 'Not on the bridge'; girlHere(); if (RADIO.st[1]?.cur?.k !== 'song') radioNow({ k: 'song', key: 'lowtide' }); storyWeather(0.78, 0.62, 16); tickOn('span', spanStep); },
      { goal: 'Cross the Widow\u2019s Span', at: () => { const q = laneAt(P1S.sign - 34); return { x: q.x, y: BRIDGE.a.y, z: q.z }; }, sign: 'A', till: () => P1S.out, keep: true },
      { scene: [
        () => { const S = P1S, how = S.out; goalSet(null); S.girl.on = false; S.said = 0; const fwd = cabAt(0.32, 1.02, 9);
          const nope = [{ shot: { in: true, from: cabAt(0.0, 1.13, 0.5), to: cabAt(0.03, 1.13, 0.47), look: cabAt(0.37, 1.1, -0.15), lens: 28, sec: 5 } }];
          if (how === 'stop') { crossAuto(0); wadeLooks(fwd, { brow: 0.4, lids: -0.1 }); return [
            { shot: { in: true, from: cabAt(0.35, 1.14, -0.03), to: cabAt(0.34, 1.14, 0), look: cabAt(0.26, 1.05, 3), lens: 50, sec: 3 } }, 2.4, ...nope, 1.1, () => wadeLooks(cabAt(-0.7, 1.05, 0.16), { brow: 0.45, lids: -0.12 }), 1.0,
            { shot: { in: true, from: cabAt(0.1, 1.12, -0.16), to: cabAt(-0.06, 1.1, -0.08), look: cabAt(-0.78, 1.04, 0.14), lens: 25, sec: 5, tall: { lens: 30 } } }, 0.3, () => handOn({ pane: -1, x: 0.14, y: 0.15, turn: 0.1, k: 1, sec: 1.3 }), 3.3, ...nope, 0.9, 'P1_WADE_05', 0.7, () => { wadeLooks(fwd); S.pace = null; crossAuto(12); }]; }
          if (how === 'through') { crossAuto(Math.max(9, Math.min(17, DRIVE.u))); wadeLooks(fwd, { brow: 0.6, lids: -0.2 }); breathOn(0.97, 0.16, 0); storySound('through', null, 1); return [
            { shot: { in: true, from: cabAt(0.34, 1.14, -0.04), to: cabAt(0.28, 1.135, 0), look: cabAt(0.2, 1.07, 2), look2: cabAt(0.12, 1.08, 2), lens: 50, sec: 4 } }, 0.55, () => handOn({ pane: 0, x: 0.03, y: 0.38, turn: -0.08, k: -1, sec: 0.35 }), 2.5, ...nope, 0.8, 'P1_WADE_05', () => breathOn(0.97, 0.01, 5), 0.7]; }
          crossAuto(12); wadeLooks(cabAt(-0.7, 1.05, 0.16), { brow: 0.45 }); return [{ shot: { in: true, from: cabAt(0.1, 1.12, -0.16), to: cabAt(-0.06, 1.1, -0.08), look: cabAt(-0.78, 1.04, 0.14), lens: 25, sec: 5, tall: { lens: 30 } } }, 0.4, () => handOn({ pane: -1, x: 0.14, y: 0.15, turn: 0.1, k: 1, sec: 1.0 }), 2.9, ...nope, 0.8, 'P1_WADE_05', 0.7]; },
        // the radio comes back as if nothing had been
        () => { const S = P1S; tickOff('span'); RADIO.fade = 0; WIPES.k = 1; radioNow(talkOf('P1_AD_01'), { k: 'air', sec: 2.3 }, talkOf('P1_DALE_04'), { k: 'song', key: 'raincheck' }); S.t = 0; carAt(S.girlS + 12, 9); crossAuto(9.5); S.pace = null; },
        { shot: { in: true, from: cabAt(-0.2, 1.0, -0.08), to: cabAt(-0.17, 0.99, -0.04), look: cabAt(-0.01, 0.85, 0.36), lens: 32, sec: 4 } }, 2.6, () => { wadeLooks(cabAt(0.0, 0.85, 0.36), { brow: 0.1 }); },
        { shot: { in: true, from: cabAt(0.0, 1.13, 0.5), to: cabAt(0.02, 1.13, 0.48), look: cabAt(0.37, 1.1, -0.15), lens: 28, sec: 3 } }, 1.0, () => wadeLooks(cabAt(...REAR.c), { brow: 0.35 }), 1.1,
        () => { carAt(P1S.girlS + 34, 9.5); crossAuto(10); STATE.hour = 17.3; STORY.wx = null; STATE.fogExtra = 0.16; STATE.rain = 0.5; lampsGo(); }, { shot: { in: true, mirror: true, from: cabAt(0.233, 1.144, -0.096), to: cabAt(0.216, 1.15, -0.072), look: cabAt(0.0, 1.228, 0.232), lens: 25, sec: 8, tall: { from: cabAt(0.244, 1.14, -0.112), to: cabAt(0.23, 1.145, -0.092), lens: 32 } } }, 7.4,
        { shot: { in: true, from: cabAt(0.02, 1.13, 0.5), to: cabAt(0.05, 1.13, 0.46), look: cabAt(0.37, 1.1, -0.15), lens: 27, sec: 3 } }, 0.2, () => wadeLooks(cabAt(0.3, 1.0, 12), { smile: 0.2 }), 0.25, () => scoreSoon('sign'), 'P1_WADE_06', 0.35,
        // WELCOME TO ALRGAR
        () => { const S = P1S; S.dark = 9; spanLamps(9); carAt(S.sign - 44, 12.5); crossAuto(12.5); RADIO.duck = 1; scorePlay('sign'); }, { shot: { from: () => signCam(0), to: () => signCam(1), look: () => signLook(0), look2: () => signLook(1), lens: 40, sec: 9.5, tall: { lens: 46 } } }, 0.7, () => creditShow('written and directed by', 'Shneegle', true, 2.9), 3.6, () => { creditOff(); $('bigTitle').classList.add('on'); }, 5.0, { black: 1, sec: 0.7 }, 0.9,
      ], dark: true, end(skipped) { const S = P1S; scoreOut(skipped ? 0.8 : 4); for (const k of ['pace', 'eli', 'way']) tickOff(k); spanClear(); creditOff(); S.torch.level = 0; S.pace = null; DRIVE.auto = null; wadeLooks(null); const L = STORY.cast; for (const a of [S.girl, S.eli]) { const i = L.indexOf(a); if (i >= 0) L.splice(i, 1); } S.girl = S.eli = null; spanLamps(9); STATE.hour = 17.32; STORY.wx = null; STATE.rain = 0.42; STATE.fogExtra = 0.12; STORY.stay = ''; coastSet(false); carAt(S.sign + 70, 12); if (RADIO.show.length) radioNow({ k: 'song', key: 'raincheck' }); } },
      { black: 0, sec: 1.4, go: true },
    ] },
  ],
});
const eliEyes = () => { const p = P1S.eli, K = p && FOLK.kinds[p.kind]; if (!K) return byMark(1.2, 1.2, 0)(); const s = p.scale * (p.kscale || 1), L = p.e.lean, c = Math.cos(p.yaw), n = Math.sin(p.yaw), e = p.eyes || [0, lerp(K.ends[3][1] - 0.02, 1.2, L), lerp(K.ends[3][2], 0.44, L)]; return { x: p.pos.x + (c * e[0] + n * e[2]) * s, y: p.pos.y + e[1] * s, z: p.pos.z + (c * e[2] - n * e[0]) * s }; };
// on the shoulder before the sign: the Deacon comes from behind, lights it up and goes by into town
const signCam = (k) => { const S = P1S, a = byRoad(S.sign - 10.5, 4.0, 1.0)(), b = byRoad(S.sign - 9.8, 3.9, 1.05)(); return a.map((v, i) => lerp(v, b[i], k)); };
const signLook = (k) => { const S = P1S, a = byRoad(S.sign, 5.0, 1.65)(), b = byRoad(S.sign + 6, 3.6, 1.7)(); return a.map((v, i) => lerp(v, b[i], k)); };

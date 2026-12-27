// =====================================================================================
// P4 THREE KNOCKS — October 12, 1996, half past nine at night. Loop Road in the fog, Logging Spur 4, the fallen fir, Gus's cabin, and what comes to its door.
//   road     Wade drives (LANE = P4S: its route). Night Owls until the trees swallow the station, deer at the tree line, the fir across the ruts
//   walk     a hundred and fifty metres on foot. From here on Nerve and the battery stay on the screen (GAME.story.picks.meters). June's key opens the cabin (picks.cabin); before that it is locked: cabinShut()
//   cabin    the lamp, three things of Gus's (footlocker, salt, spirit box), then a line at the door and at both windows
//   knocks   three times three. Half a minute of silence nobody can skip, with the door barred (P4S.bar). It opens by itself. Prints that only come. The Watcher
//   phone    June, out of bed
//   go       back to the Deacon
// cb(x, y, z) is a point in the cabin's own space: +z out of the door and down the steps, y from the floor. cbYaw(0) looks out of the door.
// =====================================================================================
const P4S = { rt: null, mark: 0, far: 0, astray: 0, jam: 0, last: 0, wrong: 'The cabin is the other way', s: 0, hello: false, deer: 0, said: 0, wade: null, bar: false, t: 0, jolt: 0, opened: false, call: false, still: false, cord: null, near: 1e9, steps: 0, walked: 0, stood: 0, idle: 0, lift: 0 };
const cb = (x, y, z) => CABIN.F.P(x, y, z), cbAt = (x, y, z) => () => CABIN.F.P(x, y, z), cbYaw = (a = 0) => CABIN.F.ry + a;
function cabinShut() { return STORY.on && !storyPast('P4') && !GAME.story.picks.cabin; }   // locked until he stands there with the key from Room Nine
function cabinBar() { return cabinShut() || P4S.bar; }
function callDue() { return storyIs('P4') && ['cabin', 'phone'].includes(MISSIONS[STORY.m].parts[STORY.part].id); }   // the telephone is no clue then: it would push itself in front of what he is there for
function gusFirst() { return p4Here('cabin') && three4N() < 3; }   // first what Gus left, then the salt
const p4Here = (id) => storyIs('P4') && MISSIONS[STORY.m].parts[STORY.part].id === id && !STORY.scene && !TALK.L;

// ---------------------------------------------------------------- things: the receiver of Gus's telephone, and its cord
function cabinProps(mk, turn, box, all, c) {   // from handyProps. y along it, the ear at the upper end, both cups toward -z
  const paint = (g, k) => setColor(g.index ? g.toNonIndexed() : g, k), k = c(0x1c1c1f), L = [paint(rTube([[0, -0.105, 0], [0, -0.085, 0.03], [0, -0.03, 0.037], [0, 0.03, 0.037], [0, 0.085, 0.03], [0, 0.105, 0]], 0.0135, 20, 10), k)];
  for (const s of [-1, 1]) L.push(paint(lathe([[0, -0.018], [0.03, -0.018], [0.033, -0.004], [0.02, 0.018], [0, 0.022]], 14).rotateX(Math.PI / 2).translate(0, s * 0.1, 0.001), k)); return { handset: mk(all(L), 1) };
}
const _p4M = new THREE.Matrix4(), _p4N = new THREE.Matrix4(), _p4O = new THREE.Matrix4(), _p4Q = new THREE.Quaternion(), _p4S = new THREE.Vector3(), _p4A = new THREE.Vector3(), _p4B = new THREE.Vector3(), _p4C = new THREE.Vector3(), _p4D = new THREE.Vector3();
function earH(p, K, s) {   // where the receiver is when he listens, in his own space
  const e = K.ends[3], ear = headAt(p, K, K.head.hw * 0.93 * s, e[1] - 0.026, K.head.cz - 0.016), y = new THREE.Vector3(...headV(p, [0.24 * s, 0.64, -0.73])).normalize(), z = new THREE.Vector3(...headV(p, [s, -0.04, 0.3])); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z), M = new THREE.Matrix4().makeBasis(x, y, z), o = _p4A.set(0, 0.1, -0.017).applyMatrix4(M); return M.setPosition(ear[0] - o.x, ear[1] - o.y, ear[2] - o.z);
}
const cradleM = () => new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(0, 0.106, -0.036).premultiply(CABIN.phoneF.m);   // lying on the telephone
Object.assign(HOLDS, {
  ear: (p, K, s) => { const H = earH(p, K, s), g = _p4A.set(0, -0.018, 0.034).applyMatrix4(H), a = [g.x, g.y, g.z], d = _p4A.set(0, 1, 0).transformDirection(H); const e = [0.75 * s, -0.85, 0.35]; return { g: fistOn(K, s, a, [d.x, d.y, d.z], e, 0.6, [-0.35 * s, 0.4, 0.85], 0.8), e, c: 1 }; },
  cradle: (p, K, s) => { const M = cradleM(), a = inHis(p, _p4A.set(0, 0, 0.034).applyMatrix4(M).clone()), d = _p4A.set(0, 1, 0).transformDirection(M), c = Math.cos(p.yaw), n = Math.sin(p.yaw), D = [c * d.x - n * d.z, d.y, n * d.x + c * d.z], f = D[0] * s < 0 ? 1 : 1; return { g: tubeAt(K, s, a, D.map((v) => v * f), [0.05 * s, -0.62, 0.78]), e: [0.75 * s, -0.7, -0.2], c: 0.9 }; },
  dial: (p, K, s) => ({ g: gripAt(K, s, PHTIP, PHDIR, GRIP.up, inHis(p, p.ac.at.dial), [-0.1 * s, -0.8, 0.59], [-0.62 * s, 0.5, 0.6]), e: [0.8 * s, -0.45, -0.4], c: 0.2 }),   // the first finger in the holes of a telephone
  torch: (p, K, s) => { const u = K.h / 1.75, j = s > 0 ? 15 : 24, at = [_fP[j] + 0.03 * s * u, _fP[j + 1] + ((p.ac.at.up || 0) - 0.34) * u, _fP[j + 2] + 0.31 * u], b = inHis(p, p.ac.at.beam), d = b.map((v, i) => v - at[i]), l = Math.hypot(...d) || 1, D = d.map((v) => v / l), h = Math.hypot(D[0], D[2]) || 1; return { g: tubeAt(K, s, at, D, [D[0] / h * 0.6, -0.8, D[2] / h * 0.6]), e: [0.45 * s, -0.5, -0.8], c: 1 }; },   // a flashlight on whatever p.ac.at.beam is (at.up: held higher)
});
function coilThrough(a, b, da, sag) {   // the curly cord, from the telephone (a) to the receiver (b, leaving it along db)
  const S = P4S, G = S.cord.geometry, P3 = G.attributes.position, N3 = G.attributes.normal, n = P4C.n, m = P4C.m, up = _p4C.set(0, 1, 0), c1 = _p4A.copy(a).addScaledVector(up, -sag * 0.6), c2 = _p4B.copy(b).addScaledVector(da, 0.09).addScaledVector(up, -sag), q = (t, o) => { const s = 1 - t; return o.set(0, 0, 0).addScaledVector(a, s * s * s).addScaledVector(c1, 3 * s * s * t).addScaledVector(c2, 3 * s * t * t).addScaledVector(b, t * t * t); };
  const p = S.cp ||= Array.from({ length: n + 1 }, () => new THREE.Vector3()), u = S.cu ||= new THREE.Vector3(), v = S.cv ||= new THREE.Vector3(), w = S.cw ||= new THREE.Vector3(), x = S.cx ||= new THREE.Vector3(); u.set(0.3, 0.1, 1); for (let i = 0; i <= n; i++) { const t = i / n; q(t, x); q(Math.min(1, t + 0.01), v); v.sub(q(Math.max(0, t - 0.01), w)).normalize(); u.addScaledVector(v, -u.dot(v)).normalize(); w.crossVectors(v, u); const f = i / P4C.per * 6.28318, r = 0.0078 * smooth(0, 0.05, t) * smooth(1, 0.95, t); p[i].copy(x).addScaledVector(u, Math.cos(f) * r).addScaledVector(w, Math.sin(f) * r); }
  u.set(0.3, 0.1, 1); for (let i = 0; i <= n; i++) { v.subVectors(p[Math.min(n, i + 1)], p[Math.max(0, i - 1)]).normalize(); u.addScaledVector(v, -u.dot(v)); if (u.lengthSq() < 1e-6) u.set(1, 0, 0).addScaledVector(v, -v.x); u.normalize(); w.crossVectors(v, u); for (let j = 0; j <= m; j++) { const f = j / m * 6.28318, c = Math.cos(f), s = Math.sin(f), k = i * (m + 1) + j, nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s; N3.setXYZ(k, nx, ny, nz); P3.setXYZ(k, p[i].x + nx * 0.0021, p[i].y + ny * 0.0021, p[i].z + nz * 0.0021); } }
  P3.needsUpdate = N3.needsUpdate = true; S.cord.visible = true;
}
const P4C = { n: 340, m: 4, per: 8.5 };
function cordBuild() {
  const n = P4C.n, m = P4C.m, g = new THREE.BufferGeometry(), N = (n + 1) * (m + 1), I = []; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); const c = new THREE.Color(0x1c1c1f); for (let i = 0; i < N; i++) g.attributes.color.setXYZ(i, c.r, c.g, c.b); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(I);
  const q = P4S.cord = new THREE.Mesh(g, PAYPHONE.hand.material); q.frustumCulled = false; q.visible = false; q.receiveShadow = true; scene.add(q);
}
function phoneInHand(p) {   // the receiver goes with his hand, from the cradle to the ear and back; p.ph: he has it
  p.after = (row) => {
    gunOnBack(p, row); const K = FOLK.kinds[p.kind], S = sizeOf(p); if (!p.ph) { P4S.cord.visible = false; return; } const G = HOLDS.ear(p, K, 1, S).g, H = earH(p, K, 1); _p4M.compose(_p4A.set(G.x, G.y, G.z), G.q, _p4S.set(1, 1, 1)).invert().multiply(H); _p4N.makeTranslation(K.J[21], K.J[22], K.J[23]).multiply(_p4M); const M = boneM(row, 7, _p4O).multiply(_p4N); FOLK.prop('handset', M);
    coilThrough(CABIN.phoneF.P(-0.1, 0.018, 0.05).clone(), _p4D.set(0, -0.105, 0.012).applyMatrix4(M).clone(), new THREE.Vector3(0, -1, 0).transformDirection(M), 0.16);
  };
}
function torchMan(p, k = 1, g = 1) {   // k: how strong, g: how much of the beam hangs in the fog
    // the light of a scene comes out of his hand
  const L = STORY.lamp = { p: new THREE.Vector3(), d: new THREE.Vector3(0, 0, 1), k, g }; p.lamp = { level: 1 }; setFlash(true); p.after = (row) => { gunOnBack(p, row); if (STORY.lamp !== L) return; const K = FOLK.kinds[p.kind], m = tubeIn(K, -1, boneM(row, 10, _p4M), 0.095); L.p.set(0, 0, 0).applyMatrix4(m); L.d.set(0, 0, 1).transformDirection(m); if (p.mode !== 'flash') drawTorch(m, flashOn ? NERVE.cell : 0); };
}

// ---------------------------------------------------------------- the drive
const DEER4 = () => { const at = (s, side, o = {}) => { const q = laneAt(s, side); return { x: q.x, z: q.z, yaw: q.yaw + (o.turn ?? 1.3), size: o.size ?? 1, out: q.yaw - Math.sign(side) * 1.45, hold: !!o.hold }; }; return [at(332, 6.6, { turn: 2.6 }), at(337, 7.4, { turn: -1.9, size: 0.92 }), at(520, -6.8, { turn: -2.4 }), at(P4S.stare, -5.4, { turn: 2.2, hold: true, size: 1.06 })]; };
function spurStep() {   // from the moment he has the wheel
  const S = P4S, s = S.s = carS(), D = DRIVE; RADIO.fade = smooth(666, 712, s); if (RADIO.fade > 0.2 && S.tune !== 1) S.tune = 1;
  if (!S.hello && s > 570 && !RADIO.show.some((q) => q.k === 'talk')) { S.hello = true; if (RADIO.band === 1) radioNow(talkOf('P4_DALE_04'), { k: 'air', sec: 900 }); }
  if (!S.said && s > S.stare - 24 && s < S.stare + 3 && !TALK.L) { S.said = 1; talk(['P4_WADE_04'], { at: { wade: () => wadeEyes() } }); } void D;
}
const firCam = (ds, off, up, dl, ol, ul) => ({ from: () => { const q = laneAt(P4S.mark + ds, off); return [q.x, drawnHeight(q.x, q.z) + up, q.z]; }, look: () => { const q = laneAt(P4S.mark + dl, ol); return [q.x, drawnHeight(q.x, q.z) + ul, q.z]; } });   // a camera on the spur, measured from where the Deacon stops
const p4Near = () => { const S = P4S, D = DRIVE, d = S.mark - carS(); return d < D.u * D.u / 11 + 14 && d > -30; };
function firOver(skipped) {   // he stands beside the car, the lamps are out, and it is dark
  const S = P4S, D = DRIVE; D.auto = null; wadeLooks(null); RADIO.fade = 0; RADIO.show = []; if (RADIO.band) radioTo(0); carAt(S.mark, 0); D.lit = false; STORY.stay = ''; goalSet(null); tickOff('spur'); tickOff('way'); tickOff('key'); P1S.key.level = 0; deerGone(); if (skipped) { driveQuit(); putByCar(); } else driveOut();
}
function roundFir() {   // on the car's side of the fallen fir the letter hangs over the way round its roots, after that over the cabin
  const F = CABIN.fir, x = ME.x - F.ax, z = ME.z - F.az, v = z * F.dx - x * F.dz, u = x * F.dx + z * F.dz; if (v > 0.4 || v < -40 || Math.abs(u) > 30) return null; const q = _p4B4.set(F.ax - F.dx * 2.35, 0, F.az - F.dz * 2.35); q.y = drawnHeight(q.x, q.z) + 1.1; return q;
}
const _p4B4 = new THREE.Vector3();
function putByCar() { const D = DRIVE, c = Math.cos(D.yaw), n = Math.sin(D.yaw), x = D.p.x + c * 1.75 + n * 0.4, z = D.p.z - n * 1.75 + c * 0.4; storyPut(x, z, D.yaw); }

// ---------------------------------------------------------------- on foot
function walkStep4(dt) {   // something breaks behind him; and when he stops, it takes one step too many
  const S = P4S, d = Math.hypot(ME.x - CABIN.pos.x, ME.z - CABIN.pos.z); if (STORY.scene || DRIVE.on || DRIVE.act) return; S.near = Math.min(S.near, d); const back = (r, a) => { const y = Math.atan2(CABIN.pos.x - ME.x, CABIN.pos.z - ME.z) + Math.PI + a, x = ME.x + Math.sin(y) * r, z = ME.z + Math.cos(y) * r; return new THREE.Vector3(x, drawnHeight(x, z) + 0.1, z); };
  const go = HERO.speed > 0.6; if (go) { S.walked += dt; S.stood = 0; } else S.stood += dt;
  if (S.steps === 0 && S.near < 104) { S.steps = 1; storySound('twig', back(13, 0.7), 1); nerveShock(4); }
  if (S.steps >= 1 && S.steps < 3 && S.near < 88 && S.walked > 2.2 && S.stood > 0.42 && S.stood < 1.2) { S.walked = 0; storySound('tread', back(9 - 1.5 * S.steps, -0.5 + 0.8 * S.steps), 1); S.steps++; nerveShock(3); }
}
const LOCK4 = { at: null, r: 9, label: 'Unlock the door', hold: 1.25, work: 'key', start() { WORK.at = cb(1.215, 1.0, 4.62); P4S.key = 0; }, during(k) { if (!P4S.key && k > 0.22) { P4S.key = 1; storySound('key', WORK.at, 1); } }, run() { GAME.story.picks.cabin = 1; } };

// ---------------------------------------------------------------- the scenes in the cabin
const cutC = cut3((...v) => cb(...v));
const face4 = (dx = 0, dy = -0.03, dz = 0) => () => { const p = P4S.wade; if (!p || !FOLK.kinds[p.kind]) return cb(0.5, 1.6, 2.7); const e = eyesOn(p)(), d = CABIN.F.D(dx, 0, dz); return new THREE.Vector3(e.x + d.x, e.y + dy, e.z + d.z); };
function wade4(x, z, a, o = {}) {   // Wade as an actor, and the played one out of sight right there
  const S = P4S; lookStop(); if (HANDY.kind) handyEnd(); STORY.hide = true; STORY.cast.length = 0; STORY.things = {}; const p = S.wade = actor({ ...CAST_ME.wade, pos: cb(x, o.y ?? 0.012, z), yaw: cbYaw(a), headK: 0.9 }); if (o.walk) { p.mode = 'flash'; } else acts(p, { edge: false, ...o }); p.mood = { smile: 0, brow: 0.05, lids: 0.05, mouth: 0 }; p.after = (row) => gunOnBack(p, row); STORY.cast.push(p); STORY.at.wade = p; LIGHTS.timer = 0; return p;
}
function away4(x, z, a) { STORY.cast.length = 0; STORY.hide = false; STORY.lamp = null; STORY.things = {}; P4S.wade = null; if (P4S.cord) P4S.cord.visible = false; delete STORY.at.wade; const q = cb(x, 0, z); storyPut(q.x, q.z, cbYaw(a)); }
const insideScene = () => ({ scene: [
  () => { goalSet(null); const p = wade4(0.82, 5.55, Math.PI, { walk: true, y: -0.03 }); torchMan(p, 0.8); CABIN.open = 0; CABIN.doorAng = 0; CABIN.creaked = false; p.gaze = cbAt(0.6, 1.3, 1.5); },
  cutC([-0.62, 1.32, 0.35], [0.84, 1.36, 4.6], 38, { to: [-0.6, 1.3, 0.55], sec: 6, ease: 'lin', tall: { from: [0.15, 1.36, 0.2], to: [0.16, 1.34, 0.4], look: [0.84, 1.3, 4.6], lens: 40 } }), 0.9,
  () => { CABIN.open = 1.72; }, 1.55, () => { const w = (x, z) => { const q = cb(x, 0, z); return [q.x, q.z]; }; walkAlong(P4S.wade, [w(0.82, 5.5), w(0.8, 4.0), w(0.55, 2.75)], 0.95); }, 2.75,
  () => { const p = wade4(0.45, 2.2, 2.05, { at: { beam: cbAt(1.7, 0.6, 0.2) } }); handTo(p, -1, 'torch', 0); torchMan(p, 0.75); p.gaze = cbAt(2.05, 1.45, 1.6); CABIN.open = 0; let t = 0; P4S.face.level = 0.02; tickOn('beam', (dt) => { t += dt; const k = smooth(0.3, 2.6, t); p.ac.at.beam = cbAt(lerp(1.75, 2.1, k), lerp(0.6, 1.5, smooth(0.2, 1.2, t)), lerp(0.3, 2.15, smooth(1.0, 4.6, t))); }); },
  cutC([-0.35, 1.74, 2.95], [2.0, 1.42, 1.35], 40, { to: [-0.22, 1.73, 2.85], sec: 4, tall: { from: [-0.3, 1.74, 2.9], to: [-0.2, 1.73, 2.82], look: [1.9, 1.4, 1.5], lens: 44 } }), 2.5,
  cutC([0.75, 1.52, 1.25], [2.2, 1.5, 1.5], 36, { to: [0.8, 1.52, 1.75], look2: [2.2, 1.5, 1.95], sec: 3.6, ease: 'lin', tall: { lens: 40 } }), 2.7,
  cutC([1.55, 1.52, 1.35], face4(0, -0.05), 30, { to: [1.5, 1.52, 1.38], sec: 5, tall: { lens: 34 } }), () => { P4S.wade.gaze = cbAt(2.15, 1.5, 1.75); P4S.face.level = 0.5; }, 0.5, 'P4_WADE_07', 0.7,
], end() { tickOff('beam'); P4S.face.level = 0; away4(0.5, 2.55, Math.PI + 0.35); CABIN.open = null; if (GAME.cell > 0.02) setFlash(true); STATE.hour = Math.max(STATE.hour, 21.75); } });

// what hits the house, and what it does to it
function knock4(where, i) {
  const S = P4S, at = where === 'door' ? cb(0.8, 1.35, 4.62) : where === 'back' ? cb(0.05, 1.5, -4.6) : cb(-1.42, -0.12, -1.35), v = where === 'floor' ? 1.25 : 1; cabinKnock(at, v, where === 'floor' ? 0.62 : where === 'back' ? 1.45 : 1); nerveShock(i ? 2 : 5); S.hit = 1;
  if (where === 'door') { S.jolt = 1; for (let k = 0; k < 5; k++) { const q = cb(0.45 + 0.75 * Math.random(), 0.03, 4.28 + 0.04 * Math.random()); airPuff(q.x, q.y, q.z, 0, 0.14, 0, 0.035, 0.8, 0.16); } }
  if (where === 'floor') for (let k = 0; k < 16; k++) { const q = cb(-1.5 + 0.16 * Math.random(), 0.02, -1.95 + 1.2 * Math.random()); airPuff(q.x, q.y, q.z, 0.12 * (Math.random() - 0.5), 0.25 + 0.6 * Math.random() ** 2, 0.12 * (Math.random() - 0.5), 0.075 + 0.05 * Math.random(), 1.1 + 0.9 * Math.random(), 0.14); }
}
const three4 = (where, gap = 1.12) => () => { for (let i = 0; i < 3; i++) STORY.cues.push([0.01 + i * gap, () => knock4(where, i)]); };
function houseStep(dt) { const S = P4S; S.jolt = Math.max(0, S.jolt - dt * 5.5); CABIN.jolt = -0.017 * S.jolt * S.jolt * Math.abs(Math.sin(S.jolt * 21)); S.hit = Math.max(0, (S.hit || 0) - dt * 2.2); if (!S.still) CABIN.sink = 1 - 0.28 * S.hit * Math.abs(Math.sin(S.hit * 14)); }
const jolt4 = (g) => () => { const h = P4S.hit || 0; if (h < 0.02) return; camera.rotation.x += g * 0.011 * h * h * Math.sin(h * 24); camera.rotation.z += g * 0.006 * h * h * Math.sin(h * 19 + 1); camera.updateMatrixWorld(); };   // the boards hand the blow on to whoever looks
const knockScene = () => ({ scene: [
  () => { const S = P4S; goalSet(null); if (flashOn) setFlash(false); GAME.lamp = 1; CABIN.lampK = Math.max(CABIN.lampK, 0.95); S.bar = true; CABIN.open = 0; CABIN.doorAng = 0; tickOn('house', houseStep); const p = wade4(0.62, 2.62, 0.05, { lean: 0.12 }); p.gaze = cbAt(0.85, 0.1, 4.3); p.mood.lids = 0.25; },
  cutC([-0.85, 1.62, 0.55], [0.72, 1.22, 4.2], 38, { with: jolt4(0.6), to: [-0.72, 1.6, 0.75], sec: 7, ease: 'lin', tall: { from: [0.1, 1.68, 0.2], to: [0.12, 1.66, 0.4], look: [0.75, 1.2, 4.2], lens: 40 } }), 1.3, () => { actTo(P4S.wade, { lean: 0.02 }, 0.9); }, 1.1,
  three4('door', 1.25), 0.1, () => { const p = P4S.wade; p.gaze = cbAt(0.8, 1.4, 4.6); Object.assign(p.mood, { lids: -0.25, brow: 0.35 }); actTo(p, { lean: -0.06 }, 0.22); }, 0.95,
  cutC([0.18, 0.2, 3.62], [0.9, 0.2, 4.45], 40, { with: jolt4(1), to: [0.22, 0.19, 3.68], sec: 4, tall: { from: [0.5, 0.24, 3.3], to: [0.52, 0.23, 3.36], look: [0.85, 0.3, 4.45], lens: 40 } }), 2.1,
  cutC([1.18, 1.5, 3.75], face4(0, -0.04), 28, { to: [1.12, 1.5, 3.68], sec: 6, tall: { lens: 33 } }), 1.9, () => { P4S.wade.gaze = cbAt(0.3, 1.5, 4.5); }, 0.7, three4('back', 1.25), 0.12, () => { const p = P4S.wade; p.gaze = cbAt(-2.0, 1.6, 2.0); actTo(p, { turn: 0.25, look: 0.3 }, 0.6); }, 1.0,
  () => { const p = P4S.wade; p.yaw = cbYaw(Math.PI - 0.2); p.pos.copy(cb(0.55, 0.012, 2.3)); actTo(p, { turn: 0, look: 0 }, 0); p.gaze = cbAt(0.05, 1.45, -4.6); }, cutC([0.16, 1.5, -2.15], [0.0, 1.42, -4.55], 34, { with: jolt4(0.8), to: [0.13, 1.49, -2.55], sec: 4.5, ease: 'lin', tall: { from: [0.1, 1.5, -1.9], to: [0.08, 1.49, -2.3], look: [0.0, 1.35, -4.55], lens: 36 } }), 2.9,
  cutC([0.95, 1.52, 0.95], face4(0, -0.04), 28, { to: [0.9, 1.52, 1.02], sec: 6, tall: { lens: 33 } }), 2.6,
  cutC([0.02, 0.44, -1.28], [-1.45, 0.02, -1.42], 36, { with: jolt4(1.5), ev: 0.6, to: [-0.12, 0.4, -1.3], sec: 5, ease: 'lin', tall: { from: [-0.05, 0.55, -1.25], to: [-0.15, 0.5, -1.27], look: [-1.42, 0.04, -1.4], lens: 40 } }), 0.35, three4('floor', 1.25), 3.2,
  cutC([0.98, 1.44, 1.0], face4(0, -0.06), 29, { to: [0.94, 1.44, 1.06], sec: 6, tall: { lens: 33 } }), () => { const p = P4S.wade; p.gaze = cbAt(-1.3, 0.1, -1.2); actTo(p, { lean: 0.02, nod: 0.12 }, 0.4); }, 0.9, () => { const p = P4S.wade; p.gaze = cbAt(0.4, 1.5, -3); actTo(p, { nod: 0 }, 0.5); }, 0.2, 'P4_WADE_01', 0.6,
  () => { CABIN.loud = 5; CABIN.keyR = 1; storySound('static', CABIN.radioPos, 1); const p = P4S.wade; p.yaw = cbYaw(-0.95); p.pos.copy(cb(-0.05, 0.012, 2.3)); p.gaze = cbAt(-1.29, 0.95, 3.3); Object.assign(p.mood, { brow: 0.45, lids: -0.12 }); },
  cutC([-0.62, 1.22, 2.55], [-1.32, 0.9, 3.36], 32, { to: [-0.78, 1.15, 2.72], sec: 7, tall: { lens: 36 } }), 1.1, { cue: [[1.75, () => cut4ear()], [4.9, () => cut4box()]] }, 'P4_MOLLY_01', 0.35,
  () => { CABIN.loud = 0; STORY.hushTo = 1; STORY.hush = 1; storySound('stop', CABIN.radioPos, 0.7); }, cutC([-0.52, 1.42, 3.78], face4(0, -0.04), 26, { to: [-0.5, 1.42, 3.73], sec: 5, tall: { lens: 33 } }), 1.6,
], end() { const S = P4S; tickOn('house', houseStep); GAME.lamp = 1; S.bar = true; S.jolt = 0; CABIN.jolt = 0; CABIN.open = 0; CABIN.loud = 0; STORY.hushTo = 1; STORY.hush = 1; away4(0.1, 2.35, 0.25); STATE.hour = Math.max(STATE.hour, 22.5); } });
const cut4ear = () => shotSet(cutC([-1.2, 1.4, 3.16], face4(0, -0.05), 27, { to: [-1.13, 1.4, 3.1], sec: 6, tall: { lens: 34 } }).shot), cut4box = () => shotSet(cutC([-0.95, 1.05, 2.9], [-1.33, 0.9, 3.4], 30, { to: [-1.0, 1.03, 2.98], sec: 5, tall: { lens: 34 } }).shot);

// ---------------------------------------------------------------- half a minute
function stillBegin() { const S = P4S; S.t = 0; S.still = true; S.opened = false; tickOn('still', stillStep); }
function stillStep(dt) {
  const S = P4S, B = CABIN; if (STORY.scene) return; S.t += dt; const t = S.t; if (t < 30) { B.sink = lerp(1, 0.2, smooth(2, 27, t)) * (1 - 0.35 * Math.max(0, Math.sin(t * 5.1) * Math.sin(t * 1.7) - 0.55)); return; }
  if (!S.opened) { S.opened = true; S.bar = false; B.creaked = false; B.slow = true; B.open = 1.72; B.haunt = 1; B.keep = false; nerveShock(8); goalSet(null); }
  B.sink = 0.2 * (1 - smooth(31.4, 32.6, t)); if (t > 32.7 && !B.dead) { B.dead = true; GAME.lamp = 0; B.sink = 1; } if (t > 35) { S.still = false; B.slow = false; tickOff('still'); tickOff('house'); }
}
function openNow() { const S = P4S, B = CABIN; S.bar = false; S.still = false; S.opened = true; B.open = 1.72; B.haunt = 1; B.dead = true; GAME.lamp = 0; B.sink = 1; B.jolt = 0; B.loud = 0; STORY.hush = STORY.hushTo = 1; }

// ---------------------------------------------------------------- what stands at the edge of the trees
const SPOT4 = [-8.7, 0, 17.2];
function eyesPut(on) { const B = CABIN, E = B.eye, p = cb(...SPOT4); B.gaze = !!on; if (on) { B.eyes.position.set(p.x, drawnHeight(p.x, p.z) + 2.5, p.z); E.on = 1; E.k = 0; E.seen = 0; E.hold = true; } else { E.on = 0; E.wait = 1e6; E.hold = false; } }
const tree4 = (dy = 2.5, dx = 0) => () => { const p = cb(SPOT4[0] + dx, 0, SPOT4[2]); return [p.x, drawnHeight(p.x, p.z) + dy, p.z]; };
const watchScene = () => ({ scene: [
  () => { goalSet(null); const S = P4S, p = wade4(0.98, 6.62, -0.42, { y: -0.03, lean: 0.02, at: { up: 0.24, beam: cbAt(3.5, 0.4, 13) } }); handTo(p, -1, 'torch', 0); torchMan(p, 3.2, 0.5); p.roof = 0.45; if (GAME.cell < 0.12) GAME.cell = 0.12; CABIN.eye.wait = 1e6; let t = 0; const B = tree4(1.7);
    tickOn('beam', (dt) => { t += dt; const b = B(), k = t < 2.5 ? lerp(1, -0.22, smooth(0.2, 2.3, t)) : lerp(-0.22, 0.03, smooth(2.9, 3.6, t)), a = cb(3.2, 0, 15.5), c = tree4(1.7)(); p.ac.at.beam = () => new THREE.Vector3(lerp(c[0], a.x, k), lerp(b[1], b[1] - 1.1, Math.max(0, k)), lerp(c[2], a.z, k)); p.gaze = p.ac.at.beam; if (t > 1.9 && !S.eyes) { S.eyes = 1; eyesPut(true); } }); S.eyes = 0; },
  cutC([1.62, 1.86, 5.31], [-1.8, 0.95, 14.72], 40, { ev: -1.2, to: [1.58, 1.86, 5.37], look2: [-4.1, 0.75, 13.6], sec: 3, tall: { from: [1.42, 1.92, 5.27], to: [1.4, 1.92, 5.35], look: [-3.5, 0.6, 14.6], look2: [-5.7, 0.5, 13.6], lens: 46 } }), 3.6,
  () => { nerveShock(12); writePage('eyes'); Object.assign(P4S.wade.mood, { brow: 0.4, lids: -0.3 }); }, cutC([1.05, 1.72, 6.75], tree4(2.1), 17, { ev: -1.5, to: [0.98, 1.72, 6.85], lens2: 14, sec: 3, ease: 'lin', tall: { lens: 19, lens2: 16 } }), 2.5,
  cutC([0.12, 1.5, 7.42], face4(0, -0.05), 29, { ev: -0.8, to: [0.16, 1.5, 7.37], sec: 5, tall: { lens: 34 } }), 1.5,
  cutC([1.58, 1.86, 5.37], [-4.9, 0.6, 13.2], 34, { ev: -1.2, sec: 3, tall: { from: [1.4, 1.92, 5.35], look: [-5.7, 0.5, 13.6], lens: 42 } }), 0.75, () => { eyesPut(false); }, 1.25,
  cutC([0.12, 1.5, 7.42], face4(0, -0.05), 27, { ev: -0.8, to: [0.14, 1.5, 7.39], sec: 5, tall: { lens: 33 } }), () => { STORY.hushTo = 0; const p = P4S.wade; Object.assign(p.mood, { brow: 0.1, lids: 0.1 }); actTo(p, { nod: 0.1 }, 0.5); }, 0.8, 'P4_WADE_02', 0.9,
], end() { const S = P4S; tickOff('beam'); eyesPut(false); if (!GAME.seen.eyes) { writePage('eyes'); } CABIN.calm = true; STORY.hushTo = 0; STORY.hush = 0; away4(1.0, 5.7, Math.PI); setFlash(true); S.eyes = 0; STATE.hour = Math.max(STATE.hour, 22.85); ledgerHint(); } });

// ---------------------------------------------------------------- 4-0037
// his finger in the wheel: down to the stop, out, over to the next hole. jobs: [when, how long it winds, how long until the next, digit]
function dialHole(n, k, l) { const a = lerp(holeAt(n), PHSTOP, k); P4S.hole = [Math.cos(a) * 0.0315, Math.sin(a) * 0.0315, l]; }
function dialGo(L) { let t = 0; tickOn('dial', (dt) => { t += dt; let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; const [s, w, b, n] = L[i], u = t - s, m = L[i + 1]; if (u < w) dialHole(n, smooth(0, 1, u / w), 0.012 * (1 - smooth(0, 0.08, u))); else if (m) { const k = smooth(0, 1, (u - w) / b), a = lerp(PHSTOP, holeAt(m[3]), k); P4S.hole = [Math.cos(a) * 0.0315, Math.sin(a) * 0.0315, 0.012 * k + 0.018 * Math.sin(Math.PI * k)]; } else { dialHole(n, 1, 0.03 * smooth(0, 0.3, u - w)); if (u > w + 0.4) tickOff('dial'); } }); }
function callCast() {
  const p = wade4(1.4, 3.28, Math.PI / 2 - 0.08, { lean: 0.42, at: { cradle: 1, dial: () => { const h = P4S.hole; return CABIN.dialF.P(h[0], 0.006 + h[2], -h[1]); } } }); dialHole(4, 0, 0.02); p.ph = false; phoneInHand(p); setFlash(false); GAME.lamp = 1; CABIN.dead = false; CABIN.sink = 1; CABIN.lampK = 1; CABIN.open = 0; CABIN.doorAng = 0; p.gaze = () => CABIN.phoneF.P(0, 0.05, 0.05); STORY.at.junesleepy = () => CABIN.phoneF.P(0, 0.1, 0); return p;
}
const callScene = () => ({ scene: [
  { black: 1, sec: 0.35 }, () => { goalSet(null); callCast(); handTo(P4S.wade, 1, 'cradle', 0); }, cutC([1.0, 1.42, 4.1], [1.82, 0.92, 3.22], 36, { to: [1.04, 1.4, 4.06], sec: 6, tall: { from: [1.02, 1.5, 4.14], to: [1.05, 1.48, 4.1], look: [1.78, 0.95, 3.2], lens: 38 } }), { black: 0, sec: 0.4, go: true }, 0.7,
  () => { const p = P4S.wade; p.ph = true; CABIN.room.away('handset', true); storySound('lift', CABIN.phoneF.P(0, 0.1, 0), 0.8); handTo(p, 1, 'ear', 0.85, 0.05); }, 0.95, () => { handTo(P4S.wade, -1, 'dial', 0.6, 0.04); }, 0.6,
  () => { let t = 0.1; const L = []; for (const n of [4, 7, 1, 8]) { const w = 0.24 + ((n + 9) % 10) * 0.07, b = 0.1 * n + 0.1; STORY.cues.push([t, () => storySound('wind', CABIN.phoneF.P(0, 0.06, 0.06), w)], [t + w, () => storySound('pulses', CABIN.phoneF.P(0, 0.06, 0.06), n)]); L.push([t, w, b + 0.22, n]); t += w + b + 0.22; } P4S.dt = t; dialGo(L); }, 1.25,
  cutC([1.98, 1.44, 4.0], face4(0, -0.07), 33, { to: [1.95, 1.45, 3.95], sec: 14, ease: 'lin', tall: { from: [1.95, 1.46, 4.02], lens: 38 } }), 2.4,
  () => { const p = P4S.wade; handTo(p, -1, '', 0.8, 0.02); actTo(p, { lean: 0.05 }, 1); p.gaze = cbAt(0.8, 1.3, 4.5); storySound('ring', null, 1); }, 2.7, () => { storySound('ring', null, 1); P4S.wade.gaze = cbAt(2.2, 1.35, 3.6); }, 1.5, () => storySound('pick', null, 0.6), 0.9,
  'P4_JUNE_01', 0.35, cutC([1.9, 1.5, 2.72], face4(0, -0.06), 30, { to: [1.86, 1.5, 2.75], sec: 6, tall: { lens: 35 } }), () => { P4S.wade.gaze = cbAt(2.6, 1.3, 3.15); P4S.wade.mood.brow = 0.15; }, 0.3, 'P4_WADE_03', 0.4,
  cutC([1.98, 1.44, 4.0], face4(0, -0.06), 29, { to: [1.95, 1.45, 3.96], sec: 7, tall: { from: [1.95, 1.46, 4.02], lens: 35 } }), () => { P4S.wade.gaze = cbAt(2.1, 1.4, 3.5); }, 'P4_JUNE_02', 0.1, () => { Object.assign(P4S.wade.mood, { smile: 0.4, lids: 0.15 }); }, 1.1,
], end() { const S = P4S; CABIN.room.away('handset', false); if (S.wade) S.wade.ph = false; S.call = true; GAME.lamp = 1; CABIN.dead = false; CABIN.sink = 1; CABIN.open = null; away4(1.1, 3.3, 0.1); setFlash(true); STATE.hour = Math.max(STATE.hour, 23.0); }, });
const leaveScene = () => ({ scene: [
  () => { const S = P4S; goalSet(null); if (DRIVE.act) driveQuit(); let t = 0; carAt(S.mark, 0); DRIVE.lit = true; tickOn('back', (dt) => { t += dt; const v = 3.4 * smooth(0.6, 2.4, t); S.bk = (S.bk ?? 0) + v * dt; const q = laneAt(S.mark - S.bk, 1.75 - 1.75 * smooth(0, 8, S.bk)); deaconPut(q.x, q.z, q.yaw); DRIVE.lit = true; }); S.bk = 0; wadeLooks(cabAt(-0.5, 1.1, -6)); },
  { shot: { ...firCam(19.6, 1.2, 1.95, 6, 0.3, 0.75), lens: 29, sec: 7, tall: { ...firCam(20.4, 0.9, 2.1, 6, -0.1, 0.6), lens: 46 } } }, 4.6, { black: 1, sec: 1.4 },
], dark: true, end() { const S = P4S; tickOff('back'); wadeLooks(null); LANE = { rt: S.home }; if (DRIVE.act) driveQuit(); carAt(70, 9); LANE = S; STATE.hour = Math.max(STATE.hour, 23.2); } });

// ---------------------------------------------------------------- what is still to do in there
const THREE4 = { gun: () => clueAt(CABIN.clues, 'oldtestament'), sack: cbAt(1.72, 0.5, 4.02), radio: cbAt(-1.29, 0.9, 3.3) }, three4Done = (k) => (k === 'radio' ? !!GAME.seen.radio : !!GAME.took[k]), three4N = () => Object.keys(THREE4).filter(three4Done).length;
const LINES4 = ['door', 'win', 'bwin'], lines4N = () => LINES4.filter((k) => GAME.salted[k]).length;
const nearest4 = (L) => { let b = null, d = 1e9; for (const q of L) { const e = q.distanceTo(ME); if (e < d) { d = e; b = q; } } return b; };
function gusLeft() { const n = three4N(), S = P4S; if (n >= 3) return [{ till: () => !LOOKC.on && LOOKC.k <= 0 }]; S.idle = 0; return [{ goal: `See what Gus left (${n} of 3)`, sign: 'A', up: 0.3, keep: true, at: () => (S.idle < 14 && CABIN.in ? null : nearest4(Object.keys(THREE4).filter((k) => !three4Done(k)).map((k) => THREE4[k]()))), till: () => three4N() !== n }, gusLeft]; }
function saltLeft() { const n = lines4N(), at = (k) => { const q = SALTAT.find((o) => o.id === k); return q.a.clone().add(q.b).multiplyScalar(0.5); }; if (n >= 3) return [{ till: () => !HOLD.a }]; return [{ goal: `Salt the door and both windows (${n} of 3)`, sign: 'A', up: 0.45, keep: true, at: () => nearest4(LINES4.filter((k) => !GAME.salted[k]).map(at)), till: () => lines4N() !== n }, saltLeft]; }
function cabinCalm() { CABIN.quiet = true; CABIN.calm = true; CABIN.told = 0; }

MISSIONS.push({
  id: 'P4', name: 'Three Knocks', date: 'October 12, 1996', day: 0, hour: 21.5, drift: 0.04, till: 23.2, rain: 0.4, fog: 0.8, cars: 1, cut: true, maybe: ['P4_WADE_04'],
  build() {
    const S = P4S, F = CABIN.F; if (!F) return; S.rt = routeFrom([['loop', true, { to: [-371.6, -6] }], ['gus', false]], 13, 'gus'); S.home = routeFrom([['loop', false, { from: [-371.6, -6] }]], 13, 'home');   /* from the north end of Loop Road: from there the spur is a gentle fork, from the motel's side a hairpin */ S.mark = routeNear(S.rt, -432.8, 65.5).s - 12.6; S.last = S.mark - 40; S.stare = S.mark - 19; cordBuild(); S.face = addAnchor({ pos: cb(1.9, 1.35, 1.3), color: new THREE.Color(1, 0.8, 0.56), power: 5, distance: 5, glow: 0, kind: 'lamp', group: 'blink' }); S.face.level = 0; S.face.first = true;   // what the lit boards give back to his face (scenes only)
    { const o = colO(F, 0.28, 1.34, 4.46, 4.62, cabinBar); if (o) o.top = cb(0, 2.1, 0).y; }
    LOCK4.at = cb(1.2, 1.0, 4.65); { const q = cb(1.02, 0, 5.12); LOCK4.stand = { x: q.x, z: q.z, yaw: cbYaw(Math.PI) }; } ACTIONS.push({ at: LOCK4.at, r: 1.6, label: LOCK4.label, on: () => p4Here('walk') && !GAME.story.picks.cabin && !HOLD.a, run: () => holdStart(LOCK4, 'auto'), story: true });
    ACTIONS.push({ at: () => CABIN.phoneF.P(0, 0.06, 0), r: 1.45, label: 'Call June', on: () => p4Here('phone') && !P4S.call, run: () => { P4S.call = true; }, story: true });
  },
  clean() {
    const S = P4S, B = CABIN; if (!S.rt) return; Object.assign(S, { s: 0, far: 0, astray: 0, jam: 0, hello: false, said: 0, wade: null, bar: false, t: 0, jolt: 0, hit: 0, opened: false, call: false, still: false, near: 1e9, steps: 0, walked: 0, stood: 0, idle: 0, eyes: 0, key: 0, bk: 0 }); if (S.face) S.face.level = 0; if (S.cord) S.cord.visible = false; deerGone(); if (B.eye) { B.eye.on = 0; B.eye.hold = false; B.eye.wait = 20; } Object.assign(B, { quiet: false, calm: false, open: undefined, haunt: undefined, gaze: undefined, slow: false, dead: false, sink: 1, jolt: 0, loud: 1 }); B.room?.away('handset', false);
  },
  done() { const G = GAME, K = G.story.picks; for (const k of ['gun', 'radio', 'prints', 'eyes']) G.seen[k] = G.seen[k] || 1; if (!G.took.gun) { G.took.gun = 1; gunFound(); } if (!G.took.sack) { G.took.sack = 1; G.have.sack = Math.min(12, (G.have.sack || 0) + 3); } for (const k of LINES4) G.salted[k] = 1; K.cabin = K.meters = 1; G.lamp = 1; },
  parts: [
    { id: 'road', set() { road4(); carAt(138, 13); DRIVE.auto = { rt: P4S.rt, v: 13 }; }, steps: [
      { black: 1 },
      { scene: [
        () => { radioNow({ k: 'air', sec: 1.3 }, talkOf('P4_DALE_01', 'P4_CALLER_01', 'P4_DALE_02', 'P4_CALLER_02', 'P4_DALE_03'), { k: 'air', sec: 1.2 }, { k: 'song', key: 'lighthouse' }); wadeLooks(cabAt(0.3, 1.0, 12)); }, 0.5, { card: ['Three Knocks', 'Wade Calloway'], sec: 4.4 }, 2.6, () => carAt(158, 13),
        { shot: { from: byRoad(230, 3.5, 0.5), to: byRoad(230.4, 3.45, 0.48), look: () => { const p = DRIVE.p; return [p.x, p.y + 0.7, p.z]; }, lens: 34, sec: 7, tall: { lens: 40 } } }, { black: 0, sec: 1.2, go: true }, 5.4,
        { shot: { in: true, from: cabAt(-0.36, 1.13, 0.5), to: cabAt(-0.3, 1.14, 0.52), look: cabAt(0.33, 1.09, -0.14), look2: cabAt(0.31, 1.09, -0.12), lens: 32, sec: 7, tall: { from: cabAt(-0.24, 1.12, 0.56), to: cabAt(-0.2, 1.13, 0.57), look: cabAt(0.36, 1.06, -0.14), look2: cabAt(0.36, 1.06, -0.14), lens: 31 } } }, 1.0, () => wadeLooks(cabAt(0.03, 0.86, 0.36)), 1.6, () => wadeLooks(cabAt(0.3, 1.0, 12), { smile: 0.3 }), 2.2,
        { shot: { in: true, from: cabAt(0.02, 1.2, -0.78), to: cabAt(0.03, 1.2, -0.7), look: cabAt(0.12, 1.0, 1.4), lens: 44, sec: 5, tall: { look: cabAt(0.2, 1.0, 1.4), lens: 52 } } }, 2.8,
      ], end(skipped) { DRIVE.auto = null; wadeLooks(null); P4S.far = 0; if (skipped) carAt(314, 12); } },
      () => tickOn('spur', spurStep),
      { goal: 'Drive to Gus’s cabin', at: () => CABIN.F.P(0, 1.2, 5), sign: 'A', till: p4Near, keep: true },
      { scene: [
        () => { const S = P4S; goalSet(null); carAt(S.mark - 21, 8); DRIVE.auto = { rt: S.rt, off: 0, v: (s) => Math.sqrt(Math.max(0, 2 * 1.5 * (S.mark - s - 0.02))) }; wadeLooks(cabAt(0.3, 0.95, 9), { brow: 0.1 }); },
        { shot: { ...firCam(19.6, 1.2, 1.95, 6, 0.3, 0.75), to: firCam(19.3, 1.15, 1.8, 6, 0.3, 0.7).from, lens: 27, sec: 7, tall: { ...firCam(20.4, 0.9, 2.1, 6, -0.1, 0.6), to: firCam(20.1, 0.85, 1.95, 6, -0.1, 0.55).from, lens: 44 } } }, 5.8,
        { shot: { in: true, from: cabAt(-0.3, 1.12, 0.5), to: cabAt(-0.26, 1.12, 0.5), look: cabAt(0.33, 1.08, -0.14), lens: 31, sec: 5, tall: { from: cabAt(-0.2, 1.12, 0.57), to: cabAt(-0.17, 1.12, 0.57), look: cabAt(0.36, 1.06, -0.14), lens: 31 } } }, 1.2, () => wadeLooks(cabAt(0.0, 0.85, 0.36), { lids: 0.2 }), 0.35, () => { if (RADIO.band) radioTo(0); }, 1.2, () => wadeLooks(cabAt(0.3, 0.95, 9), { brow: 0.15 }), 0.5, 'P4_WADE_05', 0.3, () => { DRIVE.lit = false; storySound('relay', null, 0.3); }, 0.9,
      ], end: firOver },
    ] },
    { id: 'walk', hour: 21.62, fog: 0.72, set() { road4(); carAt(P4S.mark, 0); DRIVE.lit = false; STORY.stay = ''; RADIO.band = 0; driveQuit(); putByCar(); setFlash(GAME.cell > 0.02); }, steps: [
      () => { cabinCalm(); GAME.story.picks.meters = 1; STORY.stay = ''; P4S.near = 1e9; tickOn('walk', walkStep4); storyWeather(0.4, 0.72, 10); }, { till: () => !DRIVE.act, sec: 8 }, () => { if (!flashOn && GAME.cell > 0.02) flashKey(); tip('light4', 'Flashlight', IS_TOUCH ? 'The battery runs down. Its gauge stays on the screen from here on, and so does Nerve.' : 'F switches it. The battery runs down: its gauge stays on the screen from here on, and so does Nerve.'); },
      { goal: 'Walk up to the cabin', at: () => roundFir() || cb(0.85, 1.2, 4.7), sign: 'A', keep: true, till: () => Math.hypot(ME.x - CABIN.doorPos.x, ME.z - CABIN.doorPos.z) < 8.5 },
      () => { talk(['P4_WADE_06']); }, { goal: 'Unlock the door', at: cbAt(1.1, 1.2, 4.7), sign: 'A', keep: true, till: () => GAME.story.picks.cabin }, () => { tickOff('walk'); }, 0.2, insideScene(),
    ] },
    { id: 'cabin', hour: 21.78, fog: 0.62, set() { car4(); GAME.story.picks.cabin = GAME.story.picks.meters = 1; const q = cb(0.5, 0, 2.55); storyPut(q.x, q.z, cbYaw(Math.PI + 0.35)); setFlash(GAME.cell > 0.02); }, steps: [
      () => { cabinCalm(); tickOn('idle4', (dt) => { P4S.idle += dt; cabinCalm(); }); storyWeather(0.42, 0.62, 20); },
      () => (GAME.lamp ? null : [{ goal: 'Light the lamp', at: () => CABIN.lampAt, sign: 'A', up: 0.2, keep: true, till: () => GAME.lamp || three4N() > 0 }]), gusLeft,
      0.5, 'P4_WADE_08', () => { if ((GAME.have.sack || 0) < 3 - lines4N()) GAME.have.sack = 3 - lines4N(); tip('salt4', 'Salt', IS_TOUCH ? 'Hold the button at the door and at both windows. Nothing steps over a line without a gap.' : 'Hold E at the door and at both windows. Nothing steps over a line without a gap.'); }, saltLeft, 0.7,
    ] },
    { id: 'knocks', hour: 22.4, fog: 0.62, set() { car4(); p4Things(); GAME.lamp = 1; CABIN.lampK = 1; const q = cb(0.55, 0, 2.6); storyPut(q.x, q.z, cbYaw(0)); }, steps: [
      () => { cabinCalm(); STATE.hour = Math.max(STATE.hour, 22.4); tickOn('idle4', cabinCalm); storyWeather(0.5, 0.6, 12); }, knockScene(),
      () => { stillBegin(); }, { goal: 'Don’t open anything', sign: 'A', keep: true, till: () => P4S.opened }, { till: () => P4S.t > 33.5 || !CABIN.in, sec: 5 }, () => { if (!flashOn && GAME.cell > 0.02) setFlash(true); },
      { goal: 'See who knocked', at: cbAt(0.82, 0.3, 5.7), sign: 'A', up: 0.4, keep: true, till: () => !!GAME.seen.prints && !LOOKC.on && LOOKC.k <= 0 }, 0.7, watchScene(),
    ] },
    { id: 'phone', hour: 22.85, fog: 0.6, set() { car4(); p4Things(); GAME.lamp = 1; openNow(); STORY.hush = STORY.hushTo = 0; for (const k of ['prints', 'eyes']) if (!GAME.seen[k]) writePage(k); const q = cb(1.0, 0, 5.7); storyPut(q.x, q.z, cbYaw(Math.PI)); setFlash(GAME.cell > 0.02); }, steps: [
      () => { cabinCalm(); tickOn('idle4', cabinCalm); tickOff('still'); tickOff('house'); CABIN.dead = false; CABIN.slow = false; CABIN.open = null; CABIN.haunt = 1; CABIN.loud = 1; CABIN.sink = 1; P4S.bar = false; },
      { goal: 'Call June', at: () => CABIN.phoneF.P(0, 0.1, 0), sign: 'J', up: 0.35, keep: true, till: () => P4S.call }, callScene(),
    ] },
    { id: 'go', hour: 23.0, fog: 0.6, set() { car4(); p4Things(); GAME.lamp = 1; CABIN.haunt = 1; for (const k of ['prints', 'eyes']) if (!GAME.seen[k]) writePage(k); const q = cb(1.1, 0, 3.3); storyPut(q.x, q.z, cbYaw(0.1)); setFlash(GAME.cell > 0.02); }, steps: [
      () => { cabinCalm(); tickOn('idle4', cabinCalm); STORY.stay = ''; CABIN.haunt = 1; },
      { goal: 'Meet June at the Alrgar Public Library', at: () => ({ x: DRIVE.p.x, y: DRIVE.p.y + 0.9, z: DRIVE.p.z }), sign: 'J', keep: true, till: () => DRIVE.on && !DRIVE.act }, 0.4, leaveScene(),
    ] },
  ],
});
function road4() { const S = P4S; LANE = S; Object.assign(S, { far: 0, astray: 0, jam: 0, hello: false, said: 0 }); cabinCalm(); tickOn('key', keyStep); tickOn('way', wayStep); P1S.keyK = 0.34; STORY.stay = 'Not out here'; WIPES.wet = 1; RADIO.band = 1; RADIO.tune = 88.1; RADIO.fade = 0; deerHere(DEER4()); }
function car4() { LANE = P4S; const q = laneAt(P4S.mark, 0); deaconPut(q.x, q.z, q.yaw); DRIVE.lit = false; cabinCalm(); }   // where the Deacon waits
function p4Things() { const G = GAME, K = G.story.picks; K.cabin = K.meters = 1; for (const k of ['gun', 'radio']) if (!G.seen[k]) writePage(k); if (!G.took.gun) { G.took.gun = 1; gunFound(); } if (!G.took.sack) { G.took.sack = 1; G.have.sack = Math.min(12, (G.have.sack || 0) + 3); } for (const k of LINES4) G.salted[k] = 1; takenAway(); }

// =====================================================================================
// P2 BOTTOMLESS CUP — October 12, 1996, half past five. The Lantern Hours as its neon comes on: June behind the counter, coffee, cherry pie, and Sheriff Tallman on the next stool.
//   Parts: 'drive' (from the town sign to the diner), 'ask' (the regulars, if he likes, and the scene at the counter with its choice) and 'go' (down to the Driftwood).
//   Places are in the diner's own frame, DINER.F: x along the counter toward the kitchen's far end, z out to the lot; dn(x, y, z) is one in the world. Who sits, pours and eats is moved by 08qc_acting.js.
//   P2S is what only this mission needs. The regulars themselves are in 07c_people.js; the man in the sweater eats his celery the whole evening, mission or not.
// =====================================================================================
const P2S = { sat: false, acting: false, folk: {}, june: null, wade: null, tall: null, said: {}, neon: 0, mug: null, fill: 0, brim: 0, stream: 0, nine: 0, eat: 0, t: 0 };
const dn = (x, y, z) => DINER.F.P(x, y, z), dnAt = (x, y, z) => () => DINER.F.P(x, y, z), OUT_Y = Math.PI / 2, IN_Y = -Math.PI / 2;   // OUT_Y: facing the lot, IN_Y: facing the counter
const STOOL = [-1.76, -7.98], NEXT_ = [-0.52, -7.98], TOPY = 1.084;   // his stool, the sheriff's, the counter
const inDiner = (p = ME) => { const I = DINER.inside; return !!I && p.x > I.x0 && p.x < I.x1 && p.z > I.z0 && p.z < I.z1 && Math.abs(p.y - DINER.floorY - 1.3) < 2; };
function room9Shut() { return STORY.on && !storyPast('P3') && (!GAME.have.nine && !storyPast('P2') || !(storyIs('P3') && GAME.story.picks.r9)); }   // while the story runs, Room 9 stays locked until June's key turns in it (P3)

// ---------------------------------------------------------------- the things on the counter
function dinerProps(mk, turn, box, all, c) {   // from handyProps
  const paint = (g, k) => setColor(g.index ? g.toNonIndexed() : g, k), up = (g) => { g.rotateX(Math.PI / 2); return g; }, steel = c(0x9a9d9e), black = c(0x0e0e0f), brew = c(0x150a05), glass = c(0x4a4f4e), crust = c(0xa8733a), gold = c(0xbd8646), cherry = c(0x5c0a10), china = c(0xd6d0c0);
  // the pot: its handle is where the hand is, the top is +z, the spout looks along -y
  const body = (g) => up(g).translate(0, -0.108, 0), pot = all([body(turn([[0, -0.078], [0.056, -0.078], [0.069, -0.066], [0.0725, -0.03], [0.069, -0.004], [0.0665, 0.004]], brew, 22)), body(turn([[0.0665, 0.004], [0.057, 0.026], [0.047, 0.041]], glass, 22)), body(turn([[0.0475, 0.041], [0.05, 0.043], [0.05, 0.056], [0.047, 0.058]], steel, 22)), body(turn([[0.049, 0.057], [0.052, 0.062], [0.047, 0.07], [0, 0.072]], black, 22)), box(0.022, 0.034, 0.013, 0, -0.168, 0.06, black), box(0.019, 0.024, 0.118, 0, 0.002, -0.004, black), box(0.019, 0.075, 0.016, 0, -0.03, 0.05, black), box(0.02, 0.05, 0.012, 0, -0.026, 0.028, steel)]);
  const wedge = (r0) => { const R = 0.112, w = 0.4, P = r0 ? [[-0.36, r0 * 1.02], [-0.18, r0 * 0.9], [0, r0 * 1.12], [0.17, r0 * 0.95], [0.36, r0 * 1.06]].map(([a, r]) => [r * Math.sin(a), r * Math.cos(a)]) : [[0, 0.004]], O = []; for (let i = 0; i <= 8; i++) { const a = w - 2 * w * i / 8; O.push([R * Math.sin(a), R * Math.cos(a)]); } const Q = [...P, ...O], L = [], slab = (y0, y1, k, grow = 0, top = k) => { const p = [], C = [], n = Q.length, G = Q.map(([x, z]) => [x * (1 + grow), 0.055 + (z - 0.055) * (1 + grow)]), v = (q, y, k2) => { p.push(q[0], y, q[1]); C.push(k2.r, k2.g, k2.b); }; for (let i = 0; i < n; i++) { const a = G[i], b = G[(i + 1) % n]; v(a, y0, k); v(b, y0, k); v(b, y1, k); v(a, y0, k); v(b, y1, k); v(a, y1, k); } const m = [0, 0.07]; for (let i = 0; i < n; i++) { const a = G[i], b = G[(i + 1) % n]; v(m, y1, top); v(a, y1, top); v(b, y1, top); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); L.push(g); };
    slab(0, 0.007, crust); slab(0.007, 0.027, cherry, -0.02); slab(0.027, 0.034, crust, 0.005, gold); for (let i = 0; i < 9; i++) { const a = w * 0.93 - 2 * w * 0.93 * i / 8, g = new THREE.SphereGeometry(0.0078, 8, 6); g.scale(1.15, 0.95, 1); g.translate((R - 0.003) * Math.sin(a), 0.0355, (R - 0.003) * Math.cos(a)); L.push(paint(g, i % 2 ? gold : crust)); }
    for (const [x, z] of r0 ? [[-0.008, r0 * 0.86], [0.012, r0 * 0.8], [-0.026, 0.05], [0.031, 0.041]] : [[-0.021, 0.034], [0.019, 0.03], [0.033, 0.066]]) { const g = new THREE.SphereGeometry(0.0082, 9, 7); g.scale(1, 0.85, 1); g.translate(x, 0.0065, z); L.push(paint(g, c(0x6d0d14))); } for (const [x, z, a, l] of [[-0.012, 0.068, 0.55, 0.05], [0.016, 0.078, 0.55, 0.05], [0.0, 0.088, -0.55, 0.05]]) { const g = new THREE.BoxGeometry(0.006, 0.0026, l); g.rotateY(a); g.translate(x, 0.0345, z); L.push(paint(g, gold)); } for (const g of L) g.translate(0, 0.0085, -0.058); return L; };
  const plate = () => turn([[0, 0.003], [0.07, 0.003], [0.112, 0.0165], [0.1115, 0.0195], [0.072, 0.0085], [0, 0.0085]], china, 28), pie = all([plate(), ...wedge(0)]), bitten = all([plate(), ...wedge(0.052)]);
  const tines = []; for (const x of [-0.0075, -0.0025, 0.0025, 0.0075]) { const g = new THREE.BoxGeometry(0.0021, 0.0016, 0.046); g.rotateX(0.05); g.translate(x, 0.0012, -0.095); tines.push(paint(g, steel)); } const fork = all([...tines, box(0.019, 0.0019, 0.02, 0, 0.0035, -0.063, steel), box(0.0062, 0.0026, 0.05, 0, 0.0046, -0.03, steel), box(0.0085, 0.0028, 0.05, 0, 0.0046, 0.02, steel), box(0.013, 0.0028, 0.045, 0, 0.0046, 0.062, steel)]);
  const bit = all([box(0.019, 0.013, 0.02, 0, 0.007, -0.102, cherry), box(0.02, 0.004, 0.021, 0, 0.0155, -0.102, gold)]);
  const stalk = all([0, 1, 2, 3, 4].map((i) => { const a = (i - 2) * 0.5, g = new THREE.CylinderGeometry(0.0047, 0.0056, 0.19, 7); g.rotateX(Math.PI / 2); g.translate(0.0105 * Math.sin(a), 0.0105 * Math.cos(a) - 0.006, 0.011); return paint(g, c(i % 2 ? 0x8ba65a : 0x9db56b)); }));
  const flat = (w, l, y, k, turn2, x = 0, z = 0) => { const g = new THREE.BoxGeometry(w, 0.0007, l); g.rotateY(turn2); g.translate(x, y, z); return paint(g, k); }, paper = c(0x8f9580), ink = c(0x5a6650), bills = all([flat(0.066, 0.078, 0.0008, paper, 0.2), flat(0.054, 0.066, 0.0014, ink, 0.2), flat(0.066, 0.078, 0.0024, paper, -0.16, 0.012, 0.006), flat(0.054, 0.066, 0.003, ink, -0.16, 0.012, 0.006), flat(0.022, 0.03, 0.0036, paper, -0.16, 0.012, 0.006)]);
  // the key of Room 9: a diamond of aqua plastic with the number in white, a ring, a brass key
  const aqua = c(0x2f8f8a), white = c(0xe4e0d4), brass = c(0xa07c3c), ringG = (r, t, x, y, z, k, arc = 6.2832) => { const g = new THREE.TorusGeometry(r, t, 6, 18, arc); g.rotateX(-Math.PI / 2); g.translate(x, y, z); return paint(g, k); }, fob = (() => { const s = new THREE.CylinderGeometry(0.03, 0.03, 0.0042, 4); s.scale(0.72, 1, 1.35); s.translate(0, 0.0026, 0); return paint(s, aqua); })();
  const nine = all([fob, ringG(0.0066, 0.0016, 0, 0.0049, -0.006, white), box(0.0032, 0.0014, 0.017, 0.0066, 0.0052, 0.0025, white), box(0.0085, 0.0014, 0.0032, 0.0028, 0.0052, 0.0115, white), ringG(0.0085, 0.0009, 0, 0.0035, -0.045, steel), (() => { const g = new THREE.CylinderGeometry(0.0105, 0.0105, 0.0021, 16); g.translate(0.005, 0.0024, -0.061); return paint(g, brass); })(), box(0.0056, 0.0021, 0.03, 0.009, 0.0024, -0.083, brass), box(0.0044, 0.002, 0.005, 0.013, 0.0024, -0.093, brass), box(0.0036, 0.002, 0.004, 0.0125, 0.0024, -0.085, brass)]);
  const pour = new THREE.CylinderGeometry(0.0034, 0.0024, 1, 7, 1, true); pour.translate(0, -0.5, 0);
  return { pot: mk(pot, 2), pie: mk(pie, 1), pieBit: mk(bitten, 1), fork: mk(fork, 1), forkful: mk(bit, 1), stalk: mk(stalk, 1), bills: mk(bills, 1), nine: mk(nine, 1), pour: mk(paint(pour, c(0x2a1508)), 1) };
}

// ---------------------------------------------------------------- the regulars. Two loggers who talk, two old people who never do, and a man who eats celery
function regulars() {
  const F = P2S.folk; if (F.june || !DINER.F) return; const near = (kind, x, z) => PEOPLE.list.find((p) => p.kind === kind && Math.hypot(p.pos.x - dn(x, 0, z).x, p.pos.z - dn(x, 0, z).z) < 1);
  F.june = near('june', -3.2, -10.2); F.logger = near('logger', -8.38, -1.05); F.elder = near('elder', -7.02, -1.05); F.oldman = near('oldman', -2.98, -1.05); F.granny = near('granny', -1.62, -1.05); F.clear = near('clear', -4.24, -7.98);
  if (F.june) F.june.when = () => !P2S.acting; const q = F.clear; if (q) { acts(q, { sit: 1, seat: 0.8, rail: 0.2, desk: [TOPY, 0.52], lean: 0.12, at: { stalk: dnAt(-4.06, TOPY + 0.13, -8.68) } }); const pose = q.pose; q.pose = (p, K, t) => { celery(p, t); pose(p, K, t); }; q.after = (row) => { if (q.lod === 0) FOLK.prop('stalk', heldM(q, row, -1, 'stalk')); }; }
}
function celery(p, t) {   // a bite every eleven seconds, and he takes his time with it
  if (p.ac.h[0].to !== 'rest') { handTo(p, 1, 'rest', 0); handTo(p, -1, 'stalk', 0); p.next = t + 2; } const due = t - (p.next ?? 0); p.mood = p.mood || { smile: 0.12, brow: 0, lids: 0.1, mouth: 0 };
  if (due >= 0 && !p.biting) { p.biting = 1; actTo(p, { bite: 1, lean: 0.2 }, 0.8); } if (p.biting === 1 && due > 0.72) p.mood.mouth = 0.45; if (p.biting === 1 && due > 0.98) { p.biting = 2; if (ME.distanceTo(p.pos) < 9) storySound('crunch', eyesOnV(p), p.loud || 0.5); p.mood.mouth = 0; } if (p.biting === 2 && due > 1.3) { p.biting = 3; actTo(p, { bite: 0, lean: 0.12 }, 1.0); } if (p.biting === 3 && due > 7) { p.biting = 0; p.next = t + 4 + 2 * (p.seedA || 0.5); } if (due < -20) p.next = t;
  if (p.biting === 3) p.mood.mouth = p.still2 ? 0 : 0.11 * Math.max(0, Math.sin(due * 8.5));
}
const eyesOnV = (p) => { const e = eyesOn(p)(); return new THREE.Vector3(e.x, e.y, e.z); };
function regularsLook(who, at, mood = null) { const F = P2S.folk; for (const k of who) { const p = F[k]; if (!p) continue; p.gaze = at; p.headK = at ? 1 : undefined; if (k !== 'clear') p.mood = mood; } }
function loggersTalk(dt) {   // the talk under the talk: their jaws move, now one, now the other. `quiet` stops them in the middle of a word
  const S = P2S, F = S.folk, t = S.t += dt; if (S.quiet || !F.logger) return; const turn = Math.sin(t * 0.42) + 0.5 * Math.sin(t * 0.17 + 1); for (const [p, o, on] of [[F.logger, F.elder, turn > 0.12], [F.elder, F.logger, turn < -0.12]]) { if (!p || TALK.body === p) continue; p.gaze = p.gazed ? p.gaze : eyesOn(o); p.headK = 0.8; const m = p.mood && p.mood.own ? p.mood : (p.mood = { own: 1, smile: 0.1, brow: 0, lids: 0, mouth: 0 }); m.mouth = on ? 0.32 * Math.max(0, Math.sin(t * 13.1 + (p === F.elder ? 2 : 0)) * Math.sin(t * 4.3)) : 0; m.brow = on ? 0.2 : 0; }
}

// ---------------------------------------------------------------- the sign comes on: a relay, two false starts, the word, and the H last
function neonOn() { const S = P2S, at = dn(-4, 5.2, 0.4); S.neon = 0.0001; storySound('relay', at, 1.4); tickOn('neon', (dt) => { const t = S.neon += dt, f = (a, b) => (t > a && t < b ? 0.75 : 0), on = Math.max(f(0.05, 0.13), f(0.42, 0.62), t > 0.95 ? 0.9 + 0.1 * Math.sin(t * 61) * Math.exp(-(t - 0.95) * 2) : 0); DINER.tubes = P0S.neon = on; const h = Math.max(t > 1.9 && t < 2.0 ? 0.7 : 0, t > 2.35 && t < 2.42 ? 0.6 : 0, t > 3.1 ? 1 : 0); if (h && !S.h) storySound('tick', at, 0.6); S.h = h; P0S.h = h; if (t > 4) { P0S.neon = P0S.h = DINER.tubes = 1; tickOff('neon'); } }); }
function neonOff() { P2S.neon = 0; P2S.h = 0; P0S.neon = P0S.h = DINER.tubes = 0; }

// ---------------------------------------------------------------- who is at the counter
function counterCast() {
  const S = P2S, F = S.folk, J = F.june, L = STORY.cast; lookStop(); setFlash(false); if (HANDY.kind) handyEnd(); STORY.hide = true; S.acting = true; S.quiet = false; S.fill = 0; S.brim = 0; S.key = null; S.bites = 0; S.fix = new THREE.Vector3(); L.length = 0; STORY.things = {};
  S.june = acts(actor({ kind: 'june', scale: 0.98, seedA: J?.seedA ?? 0.4, tint: J ? J.tint || (J.tint = folkTint(J, FOLK.kinds.june)) : undefined, pos: dn(-1.98, 0.02, -9.58), yaw: OUT_Y, headK: 0.9 }), { desk: [TOPY, 0.16], at: { pot: () => { const q = dn(-1.93, 1.385, -8.9); q.x += S.fix.x; q.z += S.fix.z; return q; }, restL: dnAt(-1.87, TOPY, -9.2), restR: dnAt(-2.09, TOPY, -9.16), tips: () => S.slide || dn(-1.9, TOPY, -8.95), mug: () => S.mug } });
  S.wade = acts(actor({ ...CAST_ME.wade, pos: dn(STOOL[0], 0.02, STOOL[1]), yaw: IN_Y, headK: 0.85 }), { sit: 1, seat: 0.79, rail: 0.2, desk: [TOPY, 0.52], lean: 0.3, at: { mug: () => S.mug } }); for (const s of [1, -1]) handTo(S.wade, s, 'rest', 0);
  S.tall = actor({ kind: 'tallman', hatKind: 'peak', hat: 0x5a4630, top: 0xffffff, pants: 0x4e3f2c, seedA: 0.31, pos: dn(-4.05, 0.02, -0.95), yaw: IN_Y, on: false, headK: 0.9, stance: 0 }); L.push(S.june, S.wade, S.tall); Object.assign(STORY.at, { june: S.june, wade: S.wade, tallman: S.tall });
  S.june.gaze = eyesOn(S.wade); S.wade.gaze = eyesOn(S.june); S.june.mood = { smile: 0.1, brow: 0.1, lids: 0.16, mouth: 0 }; S.wade.mood = { smile: 0, brow: 0.05, lids: 0.1, mouth: 0 }; S.tall.mood = { smile: 0.25, brow: 0.1, lids: 0.08, mouth: 0 };
  S.mug = dn(-1.93, TOPY, -8.74); S.mugQ = mugTurn(S.wade); handTo(S.june, -1, 'pot', 0); handTo(S.june, 1, 'rest', 0); S.june.after = (row) => { if (S.june.ac && (S.june.ac.h[1].to === 'pot' || S.june.ac.h[1].from && S.potIn)) { const m = heldM(S.june, row, -1, 'tube'); FOLK.prop('pot', m); S.spout = _acS.set(0, -0.182, 0.064).applyMatrix4(m).clone(); if (S.june.ac.v.lift > 0.97 && S.june.ac.v.pour > 0.3) { S.fix.x = clamp(S.fix.x + (S.mug.x - S.spout.x) * 0.16, -0.25, 0.25); S.fix.z = clamp(S.fix.z + (S.mug.z - S.spout.z) * 0.16, -0.25, 0.25); } } };
  S.wade.after = (row) => mugDraw(S.wade.ac.h[0].to === 'held' || S.wade.ac.h[0].to === 'sip' || S.wade.ac.h[0].to === 'mug' && S.lifted ? heldM(S.wade, row, 1, 'cup') : null); LIGHTS.timer = 0;
}
function mugTurn(p) { const K = FOLK.kinds[p.kind], u = K.h / 1.75, g = HOLDS.mug({ ...p, ac: { at: { mug: () => p.pos } } }, K, 1).g, q = new THREE.Quaternion().setFromAxisAngle(UPV, p.yaw).multiply(g.q), m = _acM.makeRotationFromQuaternion(q).multiply(_hdQ.makeBasis(_hdX.set(0, 1, 0), _hdY.set(0, 0, 1), _hdZ.set(1, 0, 0))).multiply(_acN.makeRotationY(-Math.PI / 2)), x = new THREE.Vector3(1, 0, 0).transformDirection(m); return Math.atan2(-x.z, x.x); }   // how the cup must stand so that it does not turn when he picks it up
function mugDraw(m) {   // the cup, wherever it is, with as much coffee in it as she has poured
  const S = P2S; if (!S.mug) return; const M = m || lying(S.mug, S.mugQ, 1); FOLK.prop('mugE', M); if (S.fill > 0) { _acN.makeScale(0.93 + 0.06 * S.fill, 1, 0.93 + 0.06 * S.fill).setPosition(0, lerp(0.012, 0.0885, S.fill), 0); FOLK.prop('brew', _hdQ.copy(M).multiply(_acN)); }
  if (S.stream > 0 && S.spout) { const y = S.mug.y + lerp(0.012, 0.0885, S.fill), l = Math.max(0.01, S.spout.y - y); _hdQ.makeScale(S.stream * 0.72, l, S.stream * 0.72).setPosition(S.spout.x, S.spout.y, S.spout.z); FOLK.prop('pour', _hdQ); }
}
function pourIt() {   // and a beat too long: she is looking at booth six
  const S = P2S, J = S.june; actTo(J, { lift: 1, lean: 0.6 }, 0.75); let t = 0, on = 0; tickOn('pour', (dt) => { t += dt; if (t > 0.75 && t < 0.8) actTo(J, { pour: 0.78 }, 0.5); if (t > 1.15 && !on) { on = 1; storySound('pour', S.mug, 5.6); } if (t > 1.2 && !S.brim) { S.stream = Math.min(1, S.stream + dt * 6); S.fill = Math.min(1, S.fill + dt / 5.4); if (t > 3) actTo(J, { pour: 0.78 + 0.22 * S.fill }, 0.2); if (S.fill >= 1) S.brim = 1; } if (S.brim) { S.stream = Math.max(0, S.stream - dt * 7); if (S.brim === 1) { S.brim = 2; actTo(J, { pour: 0 }, 0.3); } if (S.stream <= 0) tickOff('pour'); } });
}
function potDown() { const S = P2S; tickOff('pour'); S.stream = 0; S.fill = 1; S.brim = 2; S.potIn = false; actTo(S.june, { pour: 0, lift: 0 }, 0); handTo(S.june, -1, 'rest', 0); const m = new THREE.Matrix4().makeRotationX(-Math.PI / 2); _acN.makeRotationY(-0.5); thing('pot', 'pot', new THREE.Matrix4().setPosition(dn(-2.62, TOPY + 0.079, -9.12)).multiply(_acN).multiply(m)); }
function sipIt() {   // he lifts the cup, drinks, puts it down
  const S = P2S, W = S.wade; let t = 0, n = 0; handTo(W, 1, 'mug', 0.45, 0.05); tickOn('sip', (dt) => { t += dt; const at = (k, s, f) => { if (n === k && t > s) { n++; f(); } }; at(0, 0.5, () => { S.lifted = true; handTo(W, 1, 'held', 0.55, 0.02); actTo(W, { lean: 0.2 }, 0.7); }); at(1, 1.05, () => handTo(W, 1, 'sip', 0.5, 0)); at(2, 1.5, () => { actTo(W, { sip: 0.5 }, 0.5); storySound('sip'); W.mood.lids = 0.45; }); at(3, 2.5, () => { actTo(W, { sip: 0 }, 0.35); S.fill = Math.min(S.fill, 0.86); W.mood.lids = 0.1; }); at(4, 2.9, () => handTo(W, 1, 'held', 0.45, 0)); at(5, 3.35, () => { handTo(W, 1, 'mug', 0.5, 0.02); actTo(W, { lean: 0.3 }, 0.6); }); at(6, 3.9, () => { S.lifted = false; storySound('set', S.mug, 0.6); tickOff('sip'); }); });
}
function slideTo(id, name, a, b, sec, turn = 0, off = [0, 0, 0]) {   // June pushes something across the counter with the ends of her fingers
  const S = P2S, J = S.june; let t = 0; S.slide = a.clone(); handTo(J, -1, 'tips', 0); storySound('slide', b, sec); const go = (dt) => { t += dt; const k = smooth(0, 1, t / sec), p = a.clone().lerp(b, k); thing(id, name, lying(p, turn)); S.slide.copy(p).add(DINER.F.D(off[0], off[1], off[2])); if (t > sec) { tickOff('slide'); handTo(J, -1, 'rest', 0.6, 0.06); } }; go(0); tickOn('slide', go);
}

// ---------------------------------------------------------------- the sheriff
function sheriffIn() { const S = P2S, p = S.tall; p.on = true; p.pos.copy(dn(-4.05, 0.02, -1.0)); p.yaw = IN_Y; p.pose = undefined; p.dg = null; p.g = null; p.gaze = eyesOn(S.wade); DINER.hold = true; }
function sheriffWalks() { const S = P2S, p = S.tall, w = (x, z) => { const q = dn(x, 0, z); return [q.x, q.z]; }; p.pos.copy(dn(-4.03, 0.02, -3.3)); walkAlong(p, [w(-3.95, -5.0), w(-2.6, -6.5), w(-0.75, -7.05), w(-0.36, -7.42)], 1.12); let n = 0; tickOn('boots', (dt) => { if (p.way && (n += dt) > 0.56) { n = 0; storySound('boot', p.pos.clone(), 1); } }); }
function sheriffSits() { const S = P2S, p = S.tall; tickOff('boots'); p.way = null; p.on = true; p.pos.copy(dn(NEXT_[0], 0.02, NEXT_[1])); p.yaw = IN_Y; acts(p, { sit: 1, seat: 0.79, rail: 0.2, desk: [TOPY, 0.52], lean: 0.22, turn: 0.22, at: { fork: () => S.forkAt || dn(NEXT_[0], TOPY + 0.05, -8.72), restL: dnAt(-0.68, TOPY, -8.6) } }); handTo(p, 1, 'rest', 0); handTo(p, -1, 'rest', 0); p.gaze = eyesOn(S.wade); DINER.hold = false; p.after = (row) => { const h = p.ac?.h[1]; if (h && h.to === 'fork') { const m = heldM(p, row, -1, 'fork'); FOLK.prop('fork', m); if (S.full) FOLK.prop('forkful', m); } }; S.wade.gaze = null; S.wade.ac && actTo(S.wade, { lean: 0.36 }, 0); }
function pieHere() { thing('pie', P2S.bites ? 'pieBit' : 'pie', lying(dn(NEXT_[0] + 0.02, TOPY, -8.74), IN_Y + 0.25)); }
function eatIt() {   // one forkful
  const S = P2S, p = S.tall; let t = 0, n = 0; handTo(p, -1, 'fork', 0.6, 0.05); S.forkAt = dn(NEXT_[0] + 0.03, TOPY + 0.045, -8.7); tickOn('eat', (dt) => { t += dt; const at = (k, s, f) => { if (n === k && t > s) { n++; f(); } }; at(0, 0.75, () => { S.forkAt = dn(NEXT_[0] + 0.02, TOPY + 0.02, -8.72); storySound('fork', S.forkAt); }); at(1, 1.15, () => { S.full = true; S.bites++; pieHere(); actTo(p, { bite: 1, lean: 0.3, nod: 0.05 }, 0.75); }); at(2, 1.75, () => { p.mood.mouth = 0.5; }); at(3, 2.05, () => { S.full = false; p.mood.mouth = 0; actTo(p, { bite: 0, lean: 0.2, nod: 0 }, 0.8); }); at(4, 3.0, () => tickOff('eat')); if (n === 4) p.mood.mouth = 0.1 * Math.max(0, Math.sin(t * 9)); });
}
function hatTip() { const p = P2S.tall; handTo(p, -1, 'hat', 0.45, 0.03); actTo(p, { nod: 0.16 }, 0.6); let t = 0, n = 0; tickOn('hat', (dt) => { t += dt; if (!n && t > 1.05) { n = 1; handTo(p, -1, 'rest', 0.6, 0.03); actTo(p, { nod: 0 }, 0.5); tickOff('hat'); } }); }
function sheriffStands() { const S = P2S, p = S.tall; tickOff('eat'); S.full = false; p.pos.copy(dn(-0.2, 0.02, -7.78)); p.yaw = IN_Y - 0.35; handTo(p, -1, '', 0); handTo(p, 1, '', 0); actTo(p, { sit: 0, lean: 0.06, turn: -0.1, nod: 0, bite: 0 }, 0); thing('fork', 'fork', lying(dn(NEXT_[0] + 0.1, TOPY + 0.018, -8.74), 0.4)); thing('bills', 'bills', lying(dn(-0.24, TOPY + 0.001, -8.66), IN_Y + 0.3)); }
function sheriffGoes() { const S = P2S, p = S.tall, w = (x, z) => { const q = dn(x, 0, z); return [q.x, q.z]; }; p.gaze = null; p.mood = { smile: 0.1, brow: 0, lids: 0.1, mouth: 0 }; p.after = null; p.pos.copy(dn(-1.1, 0.02, -6.75)); walkAlong(p, [w(-2.9, -6.3), w(-4.0, -4.6), w(-4.05, -1.9), w(-4.05, 1.2)], 1.2, () => { p.on = false; DINER.hold = false; }); let n = 0; tickOn('boots', (dt) => { if (p.way && (n += dt) > 0.54) { n = 0; storySound('boot', p.pos.clone(), 0.8); } const z = p.pos.distanceTo(dn(-4.05, 0.02, 0)); if (p.way && z < 2.6 && !DINER.hold) DINER.hold = true; if (!p.way) tickOff('boots'); }); }

function hushAll() { const S = P2S; S.quiet = true; STORY.hushTo = 1; for (const k of ['logger', 'elder']) if (S.folk[k]?.mood) S.folk[k].mood.mouth = 0; }
function hushOver() { const S = P2S; S.quiet = false; STORY.hush = STORY.hushTo = 0; regularsLook(['logger', 'elder', 'oldman', 'granny', 'clear'], null); }   // at exactly the volume they stopped
function counterAt(k) {   // whoever skips lands at the choice: everybody is where they are by then
  const S = P2S; counterCast(); for (const id of ['pour', 'sip', 'slide', 'eat', 'hat', 'boots']) tickOff(id); potDown(); S.lifted = false; S.june.pos.copy(dn(-3.05, 0.02, -9.85)); actTo(S.june, { lean: 0 }, 0); S.june.yaw = OUT_Y - 0.5; sheriffSits(); S.bites = 1; pieHere(); handTo(S.tall, -1, 'fork', 0); hushAll(); STORY.hush = 1; S.wade.gaze = eyesOn(S.tall); actTo(S.wade, { turn: -0.35 }, 0); for (const p of STORY.cast) if (p.ac) actNow(p); regularsLook(['logger', 'elder', 'oldman', 'granny'], eyesOn(S.tall));
}
function counterOver() {
  const S = P2S; for (const id of ['pour', 'sip', 'slide', 'eat', 'hat', 'boots']) tickOff(id); hushOver(); STORY.cast.length = 0; STORY.things = {}; STORY.hide = false; S.acting = false; S.june = S.wade = S.tall = S.mug = null; for (const k of ['june', 'wade', 'tallman']) delete STORY.at[k]; DINER.hold = false; S.sat = false; GAME.have.nine = 1; ledgerStale(); storyPut(...(({ x, z }) => [x, z])(dn(STOOL[0] - 0.02, 0, STOOL[1] + 0.72)), OUT_Y - 0.6); STATE.hour = Math.max(STATE.hour, 18.7); storyWeather(0.62, 0.22, 20);
}
// ---------------------------------------------------------------- pictures. l: from, look, lens, and what is different on an upright phone
const cut = (from, look, lens, o = {}) => { const T = o.tall, f = (v) => (typeof v === 'function' ? v : dnAt(...v)), s = { ...o, from: f(from), look: f(look), lens }; if (o.to) s.to = f(o.to); if (o.look2) s.look2 = f(o.look2); if (T) { s.tall = { ...T }; for (const k of ['from', 'to', 'look', 'look2']) if (T[k]) s.tall[k] = f(T[k]); } return { shot: s }; };
const face = (who, dx = 0, dy = -0.03, dz = 0) => () => { const p = P2S[who]; if (!p) return dn(-1.8, 1.45, -8.5); const e = eyesOn(p)(), d = DINER.F.D(dx, 0, dz); return new THREE.Vector3(e.x + d.x, e.y + dy, e.z + d.z); };
const CUTS = {
  june: () => cut([-1.02, 1.6, -7.32], [-1.95, 1.4, -9.5], 31, { to: [-1.08, 1.58, -7.42], sec: 9, tall: { from: [-1.3, 1.62, -7.25], to: [-1.34, 1.6, -7.35], look: [-1.93, 1.4, -9.5], lens: 34 } }),
  juneN: (sec = 6) => cut([-1.22, 1.5, -8.42], face('june', 0, -0.05), 27, { to: [-1.3, 1.5, -8.5], sec, tall: { from: [-1.42, 1.5, -8.35], to: [-1.48, 1.5, -8.42] } }),
  wade: (lens = 27) => cut([-2.5, 1.5, -9.3], face('wade', -0.02, -0.05), lens, { to: [-2.44, 1.5, -9.24], sec: 7, tall: { from: [-2.28, 1.5, -9.42], to: [-2.25, 1.5, -9.36], lens: lens + 3 } }),
  pour: () => cut([-2.62, 1.37, -8.62], [-1.93, 1.19, -8.8], 30, { to: [-2.58, 1.36, -8.63], sec: 5, tall: { lens: 34 } }),
  booth: () => cut([0.42, 1.42, -2.75], [1.55, 0.82, -1.1], 30, { to: [0.52, 1.36, -2.55], sec: 5, tall: { from: [0.75, 1.42, -2.7], to: [0.8, 1.36, -2.5], look: [1.56, 0.82, -1.1] } }),
  lean: () => cut([-0.05, 1.5, -8.98], [-1.86, 1.36, -8.94], 28, { to: [-0.2, 1.48, -8.97], sec: 6, tall: { from: [0.2, 1.62, -8.8], to: [0.1, 1.6, -8.8], look: [-1.86, 1.3, -8.62], lens: 47 } }),
  close: () => cut([-1.5, 1.47, -8.33], face('june', 0, -0.035), 25, { to: [-1.58, 1.46, -8.48], lens2: 21, sec: 15, tall: { from: [-1.6, 1.47, -8.3], to: [-1.66, 1.46, -8.44], lens: 26, lens2: 23 } }),
  door: () => cut([-3.72, 0.68, -2.8], [-4.04, 1.56, -1.0], 41, { to: [-3.75, 0.7, -2.72], sec: 4, tall: { from: [-3.82, 0.68, -2.85], to: [-3.84, 0.7, -2.77], look: [-4.04, 1.52, -1.0], lens: 47 } }),
  loggers: () => cut([-6.35, 1.35, -3.35], [-7.7, 1.02, -1.02], 30, { sec: 3, tall: { from: [-7.0, 1.4, -3.9], look: [-7.7, 1.0, -1.02], lens: 32 } }),
  couple: () => cut([-2.32, 1.24, -3.3], [-2.3, 1.05, -1.0], 30, { sec: 3, tall: { lens: 33, from: [-2.32, 1.3, -3.7] } }),
  celery: () => cut([-3.42, 1.6, -9.3], [-4.22, 1.5, -8.0], 29, { sec: 3, tall: { from: [-3.62, 1.6, -9.45], look: [-4.22, 1.47, -8.0], lens: 31 } }),
  behind: () => cut([-1.3, 1.47, -10.2], [-1.28, 1.4, -7.8], 33, { to: [-1.24, 1.47, -10.1], sec: 7, tall: { from: [-1.2, 1.5, -10.55], to: [-1.2, 1.5, -10.45], look: [-1.2, 1.36, -7.8], lens: 50 } }),
  tall: (lens = 27, sec = 8) => cut([-1.2, 1.58, -9.22], face('tall', 0, -0.05), lens, { to: [-1.14, 1.58, -9.14], sec, tall: { from: [-1.02, 1.58, -9.3], to: [-0.98, 1.58, -9.22], lens: lens + 3 } }),
  two: () => cut([-2.86, 1.55, -8.9], [-1.0, 1.5, -8.02], 29, { to: [-2.8, 1.55, -8.84], sec: 7, tall: { from: [-3.2, 1.58, -8.9], to: [-3.1, 1.58, -8.86], look: [-1.0, 1.48, -7.98], lens: 27 } }),
  wadeT: (lens = 27) => cut([-0.98, 1.52, -9.18], face('wade', 0, -0.05), lens, { to: [-1.02, 1.52, -9.12], sec: 7, tall: { from: [-1.16, 1.52, -9.3], to: [-1.18, 1.52, -9.24], lens: lens + 3 } }),
  stands: () => cut([-0.6, 1.33, -9.32], [-0.26, 1.7, -7.75], 35, { to: [-0.58, 1.35, -9.27], sec: 8, tall: { from: [-0.5, 1.33, -9.6], to: [-0.48, 1.35, -9.55], look: [-0.22, 1.62, -7.75], lens: 35 } }),
  key: () => cut([-1.35, 1.42, -8.32], [-1.86, 1.09, -8.92], 27, { sec: 4, tall: { lens: 31 } }),
};
const june = (o) => () => Object.assign(P2S.june.mood, o), wade = (o) => () => Object.assign(P2S.wade.mood, o), sheriff = (o) => () => Object.assign(P2S.tall.mood, o);

MISSIONS.push({
  id: 'P2', name: 'Bottomless Cup', date: 'October 12, 1996', day: 0, hour: 17.36, drift: 0.12, till: 17.9, rain: 0.42, fog: 0.12, cars: 3, maybe: ['P2_WADE_07', 'P2_TALL_06', 'P2_WADE_10', 'P2_LOG_01', 'P2_LOG_02', 'P2_LOG_03', 'P2_WADE_11', 'P2_WADE_12', 'P2_WADE_13', 'P2_CEL_01', 'P2_WADE_14', 'P2_CEL_02'],
  build() {
    regulars(); if (!DINER.F) return; const S = P2S, F = S.folk, here = () => STORY.on && MISSIONS[STORY.m].id === 'P2' && STORY.part === 1 && !STORY.scene && !TALK.L, ask = (id, at, r, label, run) => ACTIONS.push({ at, r, label, on: () => here() && !S.said[id], run: () => { S.said[id] = 1; run(); } });
    const both = (a, b, y) => _acA.copy(a).lerp(b, 0.5).setY(DINER.floorY + y).clone();
    ask('log', both(F.logger.pos, F.elder.pos, 1.1), 2.5, 'Ask the loggers about Gus', () => { for (const k of ['logger', 'elder']) { F[k].gazed = 1; F[k].gaze = () => ME; } talk(['P2_WADE_10', ['P2_LOG_01', -0.35], () => { F.elder.gaze = eyesOn(F.logger); }, ['P2_LOG_02', 0.5], () => { F.elder.gaze = dnAt(-7.4, 0.8, -1.1); F.elder.mood = { lids: 0.4, brow: -0.2, smile: -0.1, mouth: 0 }; }, 'P2_LOG_03', 0.6], { at: { oldtimer: F.elder, man: F.logger }, end: () => { F.logger.gazed = F.elder.gazed = 0; F.elder.mood = null; } }); });
    ask('old', both(F.oldman.pos, F.granny.pos, 1.05), 2.5, 'Say good evening', () => { HERO.toward = Math.atan2((F.oldman.pos.x + F.granny.pos.x) / 2 - HERO.p.x, (F.oldman.pos.z + F.granny.pos.z) / 2 - HERO.p.z); talk(['P2_WADE_11', 0.5, () => regularsLook(['oldman', 'granny'], () => ME), 2.6, () => { F.oldman.gaze = eyesOn(F.granny); F.granny.gaze = eyesOn(F.oldman); }, 1.0, 'P2_WADE_12', 0.3, () => regularsLook(['oldman', 'granny'], null)], { end: () => regularsLook(['oldman', 'granny'], null) }); });
    ask('cel', dn(-4.24, 1.35, -7.9), 1.9, 'Ask him about Gus', () => { const q = F.clear; q.loud = 1.2; q.next = U.time.value + 9; q.biting = 0; talk(['P2_WADE_13', () => { q.gaze = () => ME; q.biting = 0; q.next = U.time.value; }, 2.0, 'P2_CEL_01', 'P2_WADE_14', () => { q.biting = 0; q.next = U.time.value; }, 1.5, 'P2_CEL_02', 0.4], { at: { celery: q }, end: () => { q.gaze = null; q.loud = 0; } }); });
    ACTIONS.push({ at: dn(STOOL[0], 0.95, STOOL[1]), r: 1.45, label: 'Sit down at the counter', on: here, run: () => { S.sat = true; } });
    { const o = MOTEL.R9 && colO(MOTEL.R9.F, 0.62, 1.7, -0.08, 0.1, room9Shut); if (o) { o.top = MOTEL.R9.F.P(0, 2.1, 0).y; } }
  },
  clean() { const S = P2S; S.said = {}; S.sat = false; S.acting = false; S.quiet = false; S.june = S.wade = S.tall = S.mug = null; S.full = S.lifted = false; S.stream = 0; DINER.hold = false; if (S.folk.june) { regularsLook(['logger', 'elder', 'oldman', 'granny', 'clear'], null); for (const k of ['logger', 'elder']) S.folk[k].gazed = 0; } },
  done() { GAME.have.nine = 1; GAME.day = Math.max(GAME.day, 0); },
  parts: [
    { id: 'drive', set() { carAt(P1S.sign + 70, 12); }, steps: [
      () => { neonOff(); STORY.cars = 3; STORY.drift = 0.12; tickOn('room', loggersTalk); }, 1.2, { card: ['Bottomless Cup', 'Wade Calloway'], sec: 5 },
      { goal: 'Ask around about Gus', at: dnAt(-4.05, 1.4, 0.4), sign: 'A', till: () => { const S = P2S, p = DRIVE.on ? DRIVE.p : ME; if (!S.neon && Math.hypot(p.x - DINER.doorPos.x, p.z - DINER.doorPos.z) < 64) neonOn(); return !DRIVE.on && !DRIVE.act && inDiner(); }, keep: true },
    ] },
    { id: 'ask', hour: 17.55, set() { deaconPut(P2CAR[0], P2CAR[1], P2CAR[2]); const q = dn(-4.05, 0, -3.1); storyPut(q.x, q.z, IN_Y); }, steps: [
      () => { const S = P2S; if (!S.neon || !STORY.ticks.neon) { tickOff('neon'); P0S.neon = P0S.h = DINER.tubes = 1; S.neon = 9; } S.said = {}; S.sat = false; tickOn('room', loggersTalk); tip('p2food', 'Something warm', 'Pie and coffee steady your Nerve. June sells both at the counter.'); },
      { goal: 'Ask around about Gus', at: dnAt(STOOL[0], 1.05, STOOL[1]), sign: 'A', up: 0.55, till: () => P2S.sat, keep: true },
      { black: 1, sec: 0.35 },
      { scene: [
        () => { goalSet(null); counterCast(); }, CUTS.june(), { black: 0, sec: 0.5, go: true }, 0.7, 'P2_JUNE_01', 0.1,
        CUTS.wade(), 0.25, 'P2_WADE_01', 0.1,
        pourIt, CUTS.june(), 1.1, CUTS.pour(), 1.7, () => { const J = P2S.june; J.gaze = dnAt(1.4, 0.85, -1.1); J.mood.brow = 0.25; }, CUTS.juneN(3), 0.5, { cue: [[1.75, CUTS.booth()], [5.2, CUTS.pour()], [6.6, () => { P2S.june.gaze = eyesOn(P2S.wade); P2S.brim = P2S.brim || 1; }]] }, 'P2_JUNE_02', 0.35,
        () => { const S = P2S; tickOff('pour'); S.stream = 0; S.fill = 1; S.brim = 2; actTo(S.june, { pour: 0, lift: 0.25, lean: 0.12 }, 0.9); S.june.gaze = eyesOn(S.wade); }, CUTS.wade(), 0.3, 'P2_WADE_02', 0.1,
        CUTS.juneN(5), june({ smile: 0, brow: -0.1, lids: 0.12 }), 0.35, { cue: [[1.35, () => { actTo(P2S.june, { tilt: 0.12 }, 0.5); P2S.june.mood.brow = 0.35; }]] }, 'P2_JUNE_03', 0.1, () => actTo(P2S.june, { tilt: 0 }, 0.6),
        CUTS.wade(24), wade({ brow: 0.3 }), 0.35, 'P2_WADE_03', 0.45,
        CUTS.juneN(4), june({ smile: 0.3, brow: 0.2 }), { cue: [[2.35, () => { potDown(); const S = P2S; actTo(S.june, { lean: 0.85, turn: 0 }, 1.0); actTo(S.wade, { lean: 0.42 }, 1.2); june({ smile: 0, brow: 0.12, lids: 0.05 })(); wade({ brow: 0.05 })(); }], [2.36, CUTS.lean()], [5.4, CUTS.close()], [13.2, CUTS.wade(23)], [15.4, CUTS.close()]] }, 'P2_JUNE_04', 0.5,
        // the bell
        CUTS.lean(), sipIt, 1.3, () => { hushAll(); sheriffIn(); const S = P2S; S.june.gaze = eyesOn(S.tall); actTo(S.june, { lean: 0.05 }, 0.8); june({ brow: 0.1, lids: 0.1 })(); }, 0.75, CUTS.door(), 2.1,
        () => { regularsLook(['logger', 'elder'], eyesOn(P2S.tall)); regularsLook(['oldman', 'granny'], dnAt(-3.9, 1.72, -4.4)); }, CUTS.loggers(), 1.5, CUTS.couple(), 1.4, () => { const q = P2S.folk.clear; q.gaze = eyesOn(P2S.tall); q.loud = 1.5; q.biting = 0; q.next = U.time.value - 0.45; }, CUTS.celery(), 2.0,
        () => { const S = P2S; S.folk.clear.loud = 0; S.folk.clear.next = U.time.value + 40; S.folk.clear.still2 = 1; S.june.pos.copy(dn(-2.75, 0.02, -9.8)); S.june.gaze = eyesOn(S.tall); S.wade.gaze = dnAt(-1.9, 1.1, -8.8); wade({ lids: 0.2, brow: 0 })(); sheriffWalks(); }, CUTS.behind(), { till: () => !P2S.tall.way, sec: 9 }, 0.25,
        () => { const S = P2S; sheriffSits(); S.june.pos.copy(dn(-0.36, 0.02, -9.58)); S.june.yaw = OUT_Y; actTo(S.june, { lean: 0.66 }, 0); slideTo('pie', 'pie', dn(NEXT_[0] - 0.02, TOPY, -9.12), dn(NEXT_[0] + 0.02, TOPY, -8.74), 0.9, IN_Y + 0.25, [0, 0.008, -0.09]); }, cut([0.45, 1.5, -8.95], [-0.62, 1.12, -8.6], 31, { to: [0.4, 1.48, -8.93], sec: 3, tall: { from: [0.3, 1.5, -9.25], look: [-0.55, 1.12, -8.75], lens: 36 } }), 1.6,
        () => { const S = P2S; tickOff('slide'); pieHere(); S.june.pos.copy(dn(-3.05, 0.02, -9.85)); S.june.yaw = OUT_Y - 0.5; actTo(S.june, { lean: 0 }, 0); S.wade.gaze = eyesOn(S.tall); actTo(S.wade, { turn: -0.35, lean: 0.3 }, 0.9); }, CUTS.tall(), 0.5, sheriff({ smile: 0.6, brow: 0.2 }), 'P2_TALL_01', 0.2,
        CUTS.two(), { cue: [[5.4, CUTS.tall(25)], [2.4, sheriff({ smile: 0.75 })]] }, 'P2_TALL_02', 0.35,
        CUTS.wadeT(), wade({ brow: 0.1, lids: 0.12 }), 0.3, 'P2_WADE_04', 0.1,
        eatIt, CUTS.tall(27), sheriff({ smile: 0.3 }), 2.3, 'P2_TALL_03', 0.2,
        CUTS.wadeT(25), wade({ brow: 0.35 }), 0.25, 'P2_WADE_05', 0.5,
        CUTS.tall(23, 5), sheriff({ smile: 0.95, brow: 0.05, lids: 0.18 }), 0.9, 'P2_TALL_04', 1.1,
        { mark: (skipped) => { if (skipped) { goalSet(null); counterAt(); } } },
        CUTS.wadeT(25), wade({ brow: 0.1, lids: 0.15 }), 0.4,
        { ask: [
          ['Defuse', () => { GAME.story.picks.p2 = 'defuse'; return [wade({ smile: 0.35, brow: 0.15 }), 'P2_WADE_06', () => { shotSet(CUTS.tall(27).shot); hatTip(); }, 0.35, 'P2_TALL_05', 0.7]; }],
          ['Antagonize', () => { GAME.story.picks.p2 = 'antagonize'; return [wade({ brow: 0.45, lids: 0.05 }), 'P2_WADE_07', () => { shotSet(CUTS.tall(24, 5).shot); P2S.tall.mood.smile = 0.55; }, 0.7, () => { Object.assign(P2S.tall.mood, { smile: -0.05, lids: 0.05, brow: -0.15 }); }, 'P2_TALL_06', () => { const w = GAME.law; w.heat = Math.max(w.heat, 1.35); LAW.show = 9; LAW.fresh = 3; }, 0.7]; }]] },
        CUTS.tall(25), sheriff({ smile: 0.4, lids: 0.1, brow: 0.1 }), 0.3, 'P2_TALL_07', 0.15,
        CUTS.wadeT(21), wade({ smile: 0, brow: 0.4, lids: -0.1 }), 1.1, 'P2_WADE_08', 0.35,
        sheriffStands, () => { storySound('bills', P2S.tall.pos); P2S.tall.gaze = eyesOn(P2S.wade); }, CUTS.stands(), sheriff({ smile: 0.15, lids: 0.12, brow: 0.1 }), 0.9, { cue: [[2.55, () => { P2S.tall.gaze = eyesOn(P2S.june); P2S.tall.mood.smile = 0.8; hatTip(); }]] }, 'P2_TALL_08', 0.3,
        () => { sheriffGoes(); const S = P2S; S.wade.gaze = dnAt(-1.9, 1.05, -8.8); actTo(S.wade, { turn: 0, lean: 0.4 }, 0.8); }, CUTS.behind(), { till: () => !P2S.tall.way, sec: 11 }, 0.7, hushOver, 1.5,
        // the key
        () => { const S = P2S; S.june.pos.copy(dn(-1.95, 0.02, -9.57)); S.june.yaw = OUT_Y; S.june.gaze = eyesOn(S.wade); actTo(S.june, { lean: 0.8 }, 0); june({ smile: 0, brow: 0.15, lids: 0.1 })(); slideTo('nine', 'nine', dn(-2.0, TOPY, -9.14), dn(-1.86, TOPY, -8.86), 1.3, 0.35, [0.004, -0.012, 0.012]); S.wade.gaze = dnAt(-1.86, TOPY, -8.86); }, CUTS.key(), 1.7,
        CUTS.close(), () => { P2S.wade.gaze = eyesOn(P2S.june); }, 0.1, 'P2_JUNE_05', 0.2,
        CUTS.wade(25), wade({ brow: 0.25 }), 0.4, 'P2_WADE_09', 0.3,
        CUTS.close(), june({ brow: 0.3, smile: 0.05 }), 0.5, { cue: [[4.7, june({ smile: 0.25, brow: 0 })]] }, 'P2_JUNE_06', 0.5, { black: 1, sec: 0.4 },
      ], end: counterOver }, { black: 0, sec: 0.7, go: true },
    ] },
    { id: 'go', hour: 18.7, rain: 0.62, fog: 0.22, set() { deaconPut(P2CAR[0], P2CAR[1], P2CAR[2]); GAME.have.nine = 1; const q = dn(STOOL[0] - 0.02, 0, STOOL[1] + 0.72); storyPut(q.x, q.z, OUT_Y - 0.6); }, steps: [
      () => { P0S.neon = P0S.h = DINER.tubes = 1; STORY.cars = 4; STORY.drift = 0.3; STORY.till = 19.17; tickOn('room', loggersTalk); if (GAME.story.picks.p2 === 'antagonize') { LAW.show = 6; } P2S.folk.clear && (P2S.folk.clear.still2 = 0); },
      { goal: 'Go to the Driftwood Motor Lodge', at: () => MOTEL.doorPos, sign: 'A', till: nearTo(() => MOTEL.doorPos, 26) },
    ] },
  ],
});
const P2CAR = [-15.6, -324.5, 0.12];   // where the Deacon stands when somebody starts inside

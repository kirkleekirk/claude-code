// =====================================================================================
// P0 LONG DISTANCE — October 9, 1996, 3:12 in the morning. Gus in his truck on the lot of the closed diner, forty metres of rain to the pay phone, and the call that brings Wade home.
//   Parts: 'cab' (the notebook, the cruiser that rolls past, getting out, the walk up to where the sign goes dark) and 'call' (the rest of the walk, the phone).
//   P0S is what only this mission needs: the sign and its H, the light in the booth, the timeline of the call. Its truck is 05ld_gus_truck.js, its phone 05ua_phone.js, its sounds 09al_story_sound.js.
// =====================================================================================
const P0S = { neon: 1, h: 1, gus: null, sitter: null, sweep: null, page: null, pink: null, tracks: null, off: null, t: 0, said: {} };
const P0AT = { door: [-11.0, -342.55, 0.2], phone: new THREE.Vector3(-8.2, 1.31, -303.4), window: [-25.6, 2.72, -323.5] };
const knots = (t, L) => { let a = L[0]; for (const b of L) { if (t < b[0]) return lerp(a[1], b[1], smooth(a[0], b[0], t)); a = b; } return a[1]; };   // [[second, value], …], soft from one to the next
const onLot = (x, y, z) => () => DINER.phoneF.P(x, y, z);

// ---------------------------------------------------------------- behind the wheel, with a notebook and a pencil
const _p0A = new THREE.Vector3(), _p0B = new THREE.Vector3(), _p0C = new THREE.Vector3(), _p0M = new THREE.Matrix4();
function cabPose(p, K, t) {
  const c = p.cab, J = K.J, u = K.h / 1.75, S = p.scale * (p.kscale || 1), o = GCAB.seat, q = (x, y, z) => [(x - o[0]) / S, (y - o[1]) / S, (z - o[2]) / S], br = Math.sin(t * 1.05) * 0.013, w = c.lean;
  fRot(0, -0.16 + 0.1 * w, 0, 0); fRot(1, 0.02 + 0.16 * w, 0.02 * w, -0.02); fRot(2, 0.08 + br + 0.16 * w, 0.03 * w, -0.01); fRot(3, 0.1 + 0.12 * w, 0, 0); fRot(4, 0.02 + 0.3 * w + (c.nod || 0) + 0.01 * Math.sin(t * 0.7), c.turn || 0, 0.02 + 0.012 * Math.sin(t * 0.41));
  for (const s of [1, -1]) { fRot(s > 0 ? 5 : 8, -0.3, 0, -0.06 * s, true); fRot(s > 0 ? 6 : 9, -1.0, 0, 0, true); fRot(s > 0 ? 7 : 10, 0, 0, 0, true); fRot(s > 0 ? 11 : 14, -1.5, 0, 0, true); fRot(s > 0 ? 12 : 15, 1.4, 0, 0, true); fRot(s > 0 ? 13 : 16, 0, 0, 0, true); }
  fSolve(J, 0, (0.262 + 0.085 * u) / S, J[2]); for (const s of [1, -1]) { const a = s > 0 ? 11 : 14, h = a + 2; fIK(J, a, (s > 0 ? 0.15 : 0.11) * s, K.ankle + 0.004, (s > 0 ? 0.7 : 0.8) / S, 0.3 * s, 1, 0.35); fRot(h, -0.12, 0.16 * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; }
  // the pencil: its point lies on the page, or on the ring it is drawing
  { const R = GCAB.rings[c.ring || 0].at(c.ink || 0, _p0A), up = _p0B.set(-0.5, 0.78, -0.42).normalize(), lift = c.lift || 0, x = R.x + up.x * 0.03 * lift - 0.05 * lift, y = R.y + 0.045 * lift, z = R.z - 0.05 * lift, h = q(x + up.x * 0.042, y + up.y * 0.042, z + up.z * 0.042), G = gripAt(K, -1, GRIP.cig, GRIP.cigD, GRIP.tips, h, [up.x, up.y, up.z], [0.5, -0.62, 0.6]); gripTo(J, -1, G, G, 1, 1, -0.75, -0.8, -0.25); FOLK.hold[1] = 0.55; c.pen = [x, y, z, up.x, up.y, up.z]; }
  // the flashlight up beside his chin, aimed at the page; when it is out his fist sinks to the edge of the book
  { const d = c.dark || 0, a = [lerp(0.6, 0.52, d), lerp(1.34, 1.12, d), lerp(0.335, 0.4, d)], v = _p0A.set(lerp(0.34, 0.47, d) - a[0], lerp(1.04, 1.05, d) - a[1], lerp(0.46, 0.75, d) - a[2]).normalize(), h = q(...a), G = tubeAt(K, 1, h, [v.x, v.y, v.z], [0.35, -0.85, -0.25]); gripTo(J, 1, G, G, 1, 1, 0.28, -0.95, -0.3); c.torch = [...a, v.x, v.y, v.z]; }
}
function cabHands(p) {   // the pencil and the flashlight, where the hands are
  const c = p.cab; if (!c.torch) return; const m = GCAB.m, [x, y, z, a, b, d] = c.torch, Z = _p0A.set(a, b, d).transformDirection(m), X = _p0B.set(0, 1, 0).cross(Z).normalize(), Y = _p0C.crossVectors(Z, X), at = gcabP(x, y, z), M = _p0M.makeBasis(X, Y, Z).setPosition(at.x - Z.x * 0.095, at.y - Z.y * 0.095, at.z - Z.z * 0.095); drawTorch(M, flashOn ? 0.8 : 0); STORY.lamp = { p: at, d: Z.clone(), k: 0.055 };
  const P = GCAB.pencil; if (P) { const [px, py, pz, ux, uy, uz] = c.pen, U = _p0A.set(ux, uy, uz).transformDirection(m), S = _p0B.set(1, 0, 0).cross(U).normalize(), F = _p0C.crossVectors(S, U); P.matrix.makeBasis(S, U, F).setPosition(gcabP(px, py, pz, new THREE.Vector3())); P.visible = true; }
}
const eyesOf = (p) => { const K = FOLK.kinds[p.kind], o = p.headAt; return o || _p0A.set(p.pos.x, p.pos.y + K.ends[3][1] * p.scale, p.pos.z); };

// ---------------------------------------------------------------- the cruiser rolls past with everything out but its headlights
function cruiserGo(ahead, v) {   // ahead: how many metres before the truck it is now
  const c = TRAFFIC.cars[0], rt = TRAFFIC.routes[c.rt = 0], n = routeNear(rt, 0.6, GCAB.rec.z), o = routeAt(rt, n.s, {}); STORY.cars = 1; c.dir = o.dz >= 0 ? 1 : -1; c.s = n.s - c.dir * ahead; Object.assign(c, { v, act: true, held: 0, stun: 0, turnT: 0, off: 0, offP: 0, yawP: undefined, pass: false }); c.law = { v, flash: false }; if (!c.driver || c.driver.kind !== 'tallman') { const d = person({ pos: new THREE.Vector3(), yaw: 0, hours: [0, 24], still: true, mode: 'sit', seatH: 0.24, desk: 0.55, reach: 0.38, kind: FOLK.kinds.tallman ? 'tallman' : 'vest', hat: null, scale: 0.95, drive: true }); PEOPLE.list.splice(PEOPLE.list.indexOf(d), 1); castFolk(d); P0S.was = c.driver; c.driver = d; }
}
function cruiserAway() { const c = TRAFFIC.cars[0]; if (P0S.was !== undefined) { c.driver = P0S.was; delete P0S.was; } if (c.law && !LAW.car) c.law = null; STORY.cars = 0; }
function sweepStep(on) {   // its headlights, as much of them as the rear window lets in
  const a = P0S.sweep, c = TRAFFIC.cars[0]; if (!a) return; a.level = 0; if (!on || !c?.act || !c.mesh.visible) return; const W = gcabP(0.36, 1.46, 0.18, _p0A), P3 = c.head.pos, dx = W.x - P3.x, dy = W.y - P3.y, dz = W.z - P3.z, l = Math.hypot(dx, dy, dz), f = (dx * c.head.dir.x + dz * c.head.dir.z) / l, L = _p0B.copy(P3).applyMatrix4(_p0M.copy(GCAB.m).invert()), ux = L.x - 0.36, uz = L.z - 0.18; if (uz > -0.2) return;
  const rear = 0.36 + ux * (0.3 / -uz), side = ux > 0 ? 0.18 + uz * (0.42 / ux) : -9, D = 2.6, open = Math.max(smooth(0.64, 0.5, Math.abs(rear)), smooth(-0.06, 0.1, side));   // through the rear window, then a moment behind the pillar, then through the one beside him
  a.pos.set(W.x - dx / l * D, W.y - dy / l * D + 0.1, W.z - dz / l * D); a.dir.set(dx, dy - 0.1 * l / D, dz).normalize(); a.level = open * smooth(0.55, 0.97, f) * clamp(34 / l, 0, 1) * smooth(95, 60, l);
}

// ---------------------------------------------------------------- the lot goes dark
function neonOut() { const S = P0S; S.off = 0; storySound('tick', DINER.F.P(-4, 5, 0.5)); tickOn('neon', (dt) => { S.off += dt; const t = S.off, k = t < 0.5 ? (Math.sin(t * 71) * Math.sin(t * 43 + 1) > -0.1 ? 0.75 : 0.12) : t < 0.62 ? 0.3 : 0; S.neon = S.h = DINER.tubes = k; STORY.hushTo = 1; if (t > 0.7) { S.neon = S.h = DINER.tubes = 0; tickOff('neon'); } }); }
function neonDead() { P0S.neon = P0S.h = DINER.tubes = 0; STORY.hush = STORY.hushTo = 1; }
function boothBlink() {   // one second of light, and somebody in booth six
  const S = P0S; let t = 0; S.sitter.on = true; storySound('relay', DINER.F.P(-1, 2.6, -2), 0.9); tickOn('booth', (dt) => { t += dt; const on = t < 0.07 ? 1 : t < 0.15 ? 0.15 : t < 0.22 ? 0.8 : t < 0.28 ? 0.3 : t < 1.28 ? 0.92 + 0.05 * Math.sin(t * 60) : 0; DINER.blink = on; if (t > 1.28) { DINER.blink = 0; S.sitter.on = false; } if (t > 1.6) { DINER.blink = null; storySound('tick', DINER.F.P(-1, 2.6, -2)); tickOff('booth'); } });
}
function sitterPose(p, K, t) {   // upright, square to the glass, nothing moves
  const J = K.J, u = K.h / 1.75; fRot(0, -0.02, 0, 0); fRot(1, 0.02, 0, 0); fRot(2, 0.03, 0, 0); fRot(3, 0.04, 0, 0); fRot(4, 0.03, 0, 0.05); for (const s of [1, -1]) { fRot(s > 0 ? 5 : 8, -0.12, 0, -0.03 * s, true); fRot(s > 0 ? 6 : 9, -0.75, 0, 0, true); fRot(s > 0 ? 7 : 10, 0, 0, 0, true); fRot(s > 0 ? 11 : 14, -1.5, 0, 0, true); fRot(s > 0 ? 12 : 15, 1.5, 0, 0, true); fRot(s > 0 ? 13 : 16, 0, 0, 0, true); } fSolve(J, 0, 0.52 + 0.06 * u, J[2]); for (const s of [1, -1]) fIK(J, s > 0 ? 11 : 14, 0.1 * s, K.ankle, 0.3, 0.1 * s, 1, 0.4);
}

// ---------------------------------------------------------------- the call
const CALL = [   // what his body does, second by second of the scene
  ['grab', [[0.5, 0], [1.15, 1], [900, 1]]], ['lift', [[1.35, 0], [2.35, 1], [900, 1]]],
];
function callStep(dt) {
  const S = P0S, p = S.gus, c = p.call, t = S.t += dt, v = c.v; phoneStep(dt); const once = (id, at, f) => { if (t >= at && !v[id]) { v[id] = 1; f(); } };
  if (!c.done) { for (const [k, L] of CALL) c[k] = knots(t, L); once('lift', 1.3, () => storySound('lift')); }
  // the right hand: a dime out of his pocket, the slot, the wheel, then it holds on to the shelf
  const slot = [PAYPHONE.x + 0.052, 1.63, PAYPHONE.z + 0.035], rest = [0.26, 1.0, 0.06], dial = PAYPHONE.jobs.length ? PAYPHONE.tip : [PAYPHONE.x + 0.05, PAYPHONE.yd + 0.03, PAYPHONE.z + 0.06], a = smooth(3.1, 3.7, t), b = smooth(S.hung ?? 1e9, (S.hung ?? 1e9) + 0.7, t); const w = v.dialled ? b : 0;
  c.right = { at: [0, 1, 2].map((i) => lerp(lerp(slot[i], dial[i], a), rest[i], w)), k: smooth(1.7, 2.45, t), down: lerp(-0.22, -0.32, w), flat: w > 0.5 }; once('coin', 2.6, () => storySound('coin'));
  if (S.steps) { const q = S.steps; q.t += dt; if (q.t > q.next && q.n < 6) { q.n++; q.next = q.t + 1.02 + 0.16 * q.n; const d = lerp(8.5, 2.1, q.n / 6), P3 = DINER.phoneF.P(-0.9 + 0.1 * q.n, 0.05, 0.5 + d); storySound('gravel', P3, 0.8 + 0.1 * q.n); q.at = P3; } }
  const f = S.fear || 0; c.breath = f; c.nod += ((S.nod ?? 0.06) - c.nod) * Math.min(1, dt * 2.2); c.turn += ((S.turn ?? 0.05) - c.turn) * Math.min(1, dt * 2); c.tilt = 0.05; c.slump += ((S.slump ?? 0.2) - c.slump) * Math.min(1, dt * 1.2);
  if (S.bye !== undefined) { S.bye += dt; const k = S.bye; c.done = true; c.lift = 1 - smooth(0.1, 1.0, k); c.grab = 1 - smooth(1.12, 1.6, k); once('hang', 0, () => {}); if (k > 1.0 && !v.hung) { v.hung = 1; storySound('hang'); } if (k > 1.12 && PAYPHONE.st === 'ear') phoneHook(); if (k > 1.5) { p.yaw = Math.PI / 2 - 2.5 * smooth(1.5, 2.5, k); S.turn = -0.5 * smooth(1.45, 1.9, k); c.right.k *= 1 - smooth(1.3, 1.8, k); } }
}
function callBegin() {
  const S = P0S, F = DINER.phoneF, at = F.P(0.03, 0, 0.6); at.y = groundHeight(at.x, at.z); S.t = 0; S.steps = null; S.bye = undefined; S.hung = undefined; S.fear = 0; S.nod = 0.1; S.turn = 0.08; S.slump = 0.2; STORY.hide = true; setFlash(false); phoneHook();
  S.gus = actor({ ...CAST_ME.gus, pos: at, yaw: Math.PI / 2, pose: phonePose, call: { grab: 0, lift: 0, nod: 0.1, turn: 0.05, tilt: 0, lean: 0, slump: 0.2, breath: 0, right: null, v: {} }, gaze: onLot(0.06, 1.42, -0.1), headK: 0.55 }); STORY.cast.push(S.gus); STORY.at.gus = S.gus; S.rim.level = 1; tickOn('call', callStep); LIGHTS.timer = 0;
}
function callEnd() {   // nobody there, and the receiver swings
  const S = P0S; tickOff('call'); S.rim.level = 0; const i = STORY.cast.indexOf(S.gus); if (i >= 0) STORY.cast.splice(i, 1); PAYPHONE.st = 'swing'; PAYPHONE.sw.t = 0; PAYPHONE.sw.a = 0.55; PAYPHONE.jobs.length = 0; let n = 0; tickOn('swing', (dt) => { phoneStep(dt); n -= dt; if (n < 0) { n = 0.69; storySound('sway', S.off3 ? null : P0AT.phone, Math.exp(-PAYPHONE.sw.t / 9)); } });
}
function tyreTracks() {   // two wet ruts across the gravel, close behind where he stood. Nobody heard an engine
  const c = mkCanvas(128, 256), g = c.getContext('2d'), q = mulberry32(37); g.clearRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 8) for (let x = 0; x < 4; x++) { g.fillStyle = `rgba(0,0,0,${0.55 + 0.35 * q()})`; g.fillRect(14 + x * 26 + (y % 16 ? 5 : 0), y + 1, 18, 5 + q() * 2); } g.globalCompositeOperation = 'destination-over'; const s = g.createLinearGradient(0, 0, 128, 0); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.14, 'rgba(0,0,0,.42)'); s.addColorStop(0.86, 'rgba(0,0,0,.42)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 256); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${q() * 0.5})`; g.beginPath(); g.arc(q() * 128, q() * 256, 1 + q() * 6, 0, 7); g.fill(); }
  const tex = toTex(c, { srgb: true, repeat: true }), L = new THREE.CatmullRomCurve3([[-2.4, -296.5], [-6.4, -297.6], [-10.2, -300.2], [-12.1, -304.4], [-12.0, -309.4], [-9.6, -313.6], [-5.6, -316.2], [-1.8, -317.6]].map(([x, z]) => new THREE.Vector3(x, 0, z))), p = [], uv = [], I = [], n = 90, a = new THREE.Vector3(), d = new THREE.Vector3(); let s0 = 0; const len = L.getLength();
  for (const o of [-0.78, 0.78]) { const b = p.length / 3; for (let i = 0; i <= n; i++) { L.getPointAt(i / n, a); L.getTangentAt(i / n, d); s0 = i / n * len; for (const e of [-0.105, 0.105]) { const x = a.x - d.z * (o + e), z = a.z + d.x * (o + e); p.push(x, drawnHeight(x, z) + lerp(0.014, 0.064, smooth(-2.6, -4.2, x) * smooth(-299, -301, z)), z); uv.push(e > 0 ? 1 : 0, s0 / 0.42); } if (i < n) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(I); G.computeVertexNormals(); const m = P0S.tracks = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide })); m.renderOrder = 4; m.visible = false; m.frustumCulled = false; scene.add(m);
}

// ---------------------------------------------------------------- the mission
function p0World() {   // whatever part begins: his truck stands there, the sign is on
  const S = P0S; STORY.truck = true; S.neon = S.h = DINER.tubes = 1; DINER.blink = null; GCAB.group.visible = true; S.tracks.visible = false; STORY.pane = GCAB.pane; STORY.dry = GCAB.dry; phoneHook(); S.sitter = actor({ kind: 'slicker', wet: 1, tint: [[0.014, 0.016, 0.017], [0.01, 0.01, 0.012], [0.05, 0.045, 0.045]], hatKind: 'sou', hat: 0x101314, pos: new THREE.Vector3(-26.98, DINER.floorY - 0.02, -323.52), yaw: Math.PI / 2, scale: 1.04, pose: sitterPose, on: false, gaze: () => ME }); STORY.cast.push(S.sitter);
}
function cabBegin() {
  const S = P0S, y = Math.atan2(GCAB.m.elements[8], GCAB.m.elements[10]), p = S.gus = actor({ ...CAST_ME.gus, mode: 'sit', drive: false, pos: gcabP(...GCAB.seat), yaw: y, pose: cabPose, after: () => cabHands(p), cab: { lean: 0.42, ring: 0, ink: 0, lift: 0.8, dark: 0, nod: 0, turn: 0 }, headK: 0 }); STORY.cast.push(p); STORY.at.gus = p; STORY.cab = 1; STORY.hide = true; WIPES.t.fill(-1e3); WIPES.wet = 1; setFlash(true); gcabInk(0, 0); gcabInk(1, 0); LIGHTS.timer = 0; let gone = 0;
  const at = (x, y1, z) => gcabP(x, y1, z), look = { x: 0, y: 0, z: 0 }; tickOn('cab', (dt) => { const t = STORY.st, c = p.cab, once = (id, s, f) => { if (t >= s && !S.said[id]) { S.said[id] = 1; f(); } };
    const a = smooth(6.6, 8.5, t), b = smooth(9.7, 11.1, t); c.ring = t < 9.1 ? 0 : 1; c.ink = c.ring ? b : a; c.lift = knots(t, [[5.9, 0.9], [6.5, 0], [8.55, 0], [9.0, 1], [9.15, 1], [9.65, 0], [11.15, 0], [11.7, 1]]); gcabInk(0, t < 6.6 ? 0 : a); gcabInk(1, b); once('r0', 6.6, () => storySound('pencil', null, 1.9)); once('r1', 9.7, () => storySound('pencil', null, 1.4));
    once('go', 7.2, () => cruiserGo(98, 9)); once('off', 12.5, () => { setFlash(false); storySound('tick', null); }); c.dark = smooth(12.7, 13.7, t); c.lean = 0.42 - 0.4 * smooth(12.3, 13.9, t); { const f = Math.sin(U.time.value * 11) * Math.sin(U.time.value * 6.1 + 2) > 0.82 ? 0.45 : 1; S.glow.level = f * smooth(11.5, 13.5, t); } sweepStep(t > 9 && t < 20);
    const k = TRAFFIC.cars[0].mesh.position, ahead = _p0A.copy(k).applyMatrix4(_p0M.copy(GCAB.m).invert()).z; if (t > 13) { p.headK = smooth(13, 13.6, t) * (ahead < -3 ? 0.55 : 1); if (ahead < -3) Object.assign(look, at(0.02, 1.57, 0.87)); else Object.assign(look, { x: k.x, y: k.y + 0.7, z: k.z }); p.gaze = look; }
    S.page.level = flashOn ? 1 : 0; p.mood = { brow: 0.1 + 0.25 * smooth(12, 13, t), smile: t > 27 ? 0.2 : 0, lids: 0.12 }; });
}
function cabOver() { const S = P0S; tickOff('cab'); STORY.cab = 0; STORY.hide = false; STORY.lamp = null; S.said = {}; S.page.level = S.sweep.level = S.glow.level = 0; const i = STORY.cast.indexOf(S.gus); if (i >= 0) STORY.cast.splice(i, 1); GCAB.pencil.visible = false; gcabInk(0, 1); gcabInk(1, 1); setFlash(false); cruiserAway(); storyPut(...P0AT.door); }
MISSIONS.push({
  id: 'P0', name: 'Long Distance', date: 'October 9, 1996', who: 'gus', day: -3, hour: 3.2, drift: 0.02, till: 3.6, rain: 0.86, fog: 0.12, cars: 0, cut: true,
  build() {
    gusCabBuild(); tyreTracks(); const S = P0S; S.sweep = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), color: new THREE.Color(1.0, 0.9, 0.72), power: 95, angle: 0.19, penumbra: 0.5, distance: 9, glow: 0, kind: 'lamp', group: 'blink', first: true }); S.glow = addAnchor({ pos: gcabP(-1.5, 2.1, 3.1), dir: new THREE.Vector3(1.86, -0.62, -2.95).transformDirection(GCAB.m), color: new THREE.Color(0xff62ae), power: 13, angle: 0.3, penumbra: 0.9, distance: 9, glow: 0, kind: 'lamp', group: 'blink', first: true }); S.page = addAnchor({ pos: gcabP(0.35, 1.06, 0.4), color: new THREE.Color(1.0, 0.83, 0.62), power: 4.5, distance: 2.4, glow: 0, kind: 'lamp', group: 'blink', first: true }); S.rim = addAnchor({ pos: DINER.phoneF.P(-1.7, 3.0, 3.3), dir: DINER.phoneF.D(1.7, -1.35, -2.75).normalize(), color: new THREE.Color(1.0, 0.8, 0.52), power: 95, angle: 0.24, penumbra: 0.8, distance: 9, glow: 0, kind: 'lamp', group: 'blink', first: true }); S.pink = addAnchor({ pos: DINER.F.P(-4.05, 6.4, 1.6), dir: DINER.F.D(0, -0.7, 1).normalize(), color: new THREE.Color(0xff62ae), power: 18, angle: 1.2, penumbra: 0.85, distance: 22, glow: 0.1, kind: 'neon', group: 'blink' });
    const c = new THREE.Vector3(); for (const n of NEONS) { n.mesh.geometry.computeBoundingSphere?.(); n.mesh.updateWorldMatrix(true, false); c.copy(n.mesh.geometry.boundingSphere.center).applyMatrix4(n.mesh.matrixWorld); if (Math.hypot(c.x + 18, c.z + 317) < 26) n.dim = n.flicker === 0.35 ? () => Math.max(P0S.neon, P0S.h) : () => P0S.neon; }
  },
  clean() { const S = P0S; S.calls = false; STORY.truck = false; S.neon = S.h = DINER.tubes = 1; DINER.blink = null; S.said = {}; if (!GCAB.group) return; GCAB.group.visible = GCAB.pencil.visible = S.tracks.visible = false; S.page.level = S.sweep.level = S.pink.level = S.glow.level = S.rim.level = 0; STORY.pane = STORY.dry = null; if (PAYPHONE.F) phoneHook(); if (P0S.was !== undefined || TRAFFIC.cars[0]?.law && !LAW.car) cruiserAway(); },
  parts: [
    { id: 'cab', set() { p0World(); storyPut(...P0AT.door); }, steps: [
      { black: 1 },
      { scene: [
        cabBegin, { card: ['', 'Alrgar, Oregon. October 9, 1996. 3:12 AM.'], sec: 4.4 }, 4.9,
        { shot: { from: () => gcabP(0.375, 1.4, 0.37), to: () => gcabP(0.365, 1.35, 0.375), look: () => gcabP(0.345, 1.045, 0.475), lens: 46, sec: 8, shake: 1.2, tall: { from: () => gcabP(0.37, 1.43, 0.36), to: () => gcabP(0.36, 1.4, 0.365), lens: 46 } } }, { black: 0, sec: 1.4, go: true }, 8,
        { shot: { from: () => gcabP(0.02, 1.27, 0.93), to: () => gcabP(0.05, 1.28, 0.9), look: () => gcabP(0.35, 1.485, 0.18), lens: 40, sec: 7 } }, 6.6,
        { shot: { from: () => gcabP(0.16, 1.47, 0.2), to: () => gcabP(0.15, 1.46, 0.24), look: () => gcabP(0.42, 1.34, 2.2), look2: () => gcabP(-0.4, 1.56, 2.2), lens: 42, lens2: 48, sec: 6.4, tall: { look2: () => gcabP(-0.85, 1.58, 2.2) } } }, 6.4,
        { shot: { from: () => gcabP(0.08, 1.42, 0.92), to: () => gcabP(0.12, 1.43, 0.86), look: () => gcabP(0.35, 1.545, 0.18), lens: 32, sec: 8 } }, 0.9, 'P0_GUS_01', 0.7,
        { black: 1, sec: 0.7 }, () => storySound('cabdoor', null, 1), 1.5, () => storySound('cabdoor', null, 0), 0.9,
      ], end: cabOver },
      { black: 0, sec: 1.2, go: true }, { card: ['Long Distance', 'Gus Fairweather'], sec: 5 },
      { goal: 'Get to the payphone', at: () => P0AT.phone, sign: 'A', till: nearTo(P0AT.phone, 20.5), keep: true },
      neonOut, 2.6,
      { scene: [
        () => { const H = HERO, w = P0AT.window, a = Math.atan2(w[0] - H.p.x, w[2] - H.p.z), c = Math.cos(a), s = Math.sin(a); H.toward = a; P0S.look = [camera.position.clone(), new THREE.Vector3(camera.position.x - Math.sin(CAM.yaw) * 8, camera.position.y - 0.6, camera.position.z - Math.cos(CAM.yaw) * 8), new THREE.Vector3(H.p.x - s * 2.3 - c * 0.56, H.p.y + 1.72, H.p.z - c * 2.3 + s * 0.56)]; return [{ shot: { from: P0S.look[0], to: P0S.look[2], look: P0S.look[1], look2: w, lens: 55, lens2: 18, sec: 1.9, soft: true } }]; }, 2.0,
        boothBlink, 3.3, 'P0_GUS_02', 0.4,
      ], bars: false, noskip: true, back: 0.9, end() { DINER.blink = null; tickOff('booth'); P0S.sitter.on = false; } },
    ] },
    { id: 'call', set() { p0World(); neonDead(); storyPut(-10.4, -323.6, 0.11); }, steps: [
      { goal: 'Get to the payphone', at: () => P0AT.phone, sign: 'A', till: () => P0S.calls, keep: true },
      { scene: [
        callBegin,
        { shot: { from: onLot(0.98, 1.78, 1.42), to: onLot(0.86, 1.74, 1.3), look: onLot(-0.02, 1.5, 0.05), lens: 40, sec: 3.4 } }, 3.05,
        { shot: { from: onLot(-0.07, 1.63, 0.24), to: onLot(-0.05, 1.61, 0.22), look: onLot(0.07, 1.385, -0.1), lens: 42, sec: 5 } }, 0.7, () => [phoneDial([5, 4, 7])], () => { P0S.hung = P0S.t + 0.15; P0S.gus.call.v.dialled = 1; P0S.gus.gaze = onLot(-0.45, 1.5, -0.9); },
        { shot: { from: onLot(0.21, 1.69, -0.07), to: onLot(0.18, 1.68, -0.05), look: onLot(0.01, 1.61, 0.5), lens: 38, sec: 9, tall: { look: onLot(-0.06, 1.6, 0.5) } } }, 0.5, () => storySound('ring'), 4.0, () => storySound('ring'), 1.3, () => storySound('pick'), 0.55,
        { shot: { from: [-21.6, 2.5, -318.2], to: [-21.1, 2.45, -317.5], look: [-8.4, 2.1, -303.6], lens: 26, sec: 9, ease: 'lin' } }, 'P0_WADE_01', () => storySound('beep'), 0.5,
        { shot: { from: onLot(0.2, 1.69, -0.06), to: onLot(0.12, 1.67, 0.02), look: onLot(0.01, 1.61, 0.5), lens: 36, sec: 26, ease: 'lin', tall: { look: onLot(-0.06, 1.6, 0.5), look2: onLot(-0.05, 1.6, 0.5) } } }, 0.5,
        'P0_GUS_03', () => { P0S.steps = { t: 0, next: 0.2, n: 0 }; }, 1.5, () => { const S = P0S; S.fear = 1; S.nod = 0; S.slump = 0; S.turn = 0.02; S.gus.gaze = onLot(-0.7, 1.62, 0.44); S.gus.headK = 0.22; S.gus.mood = { brow: 0.45, lids: -0.1 }; }, 6.4,
        ['P0_GUS_04', 0.1], () => { const S = P0S; S.gus.gaze = null; S.gus.mood = null; S.bye = 0; S.hung = S.t + 90; }, 2.05,
        { shot: { from: onLot(0.1, 1.64, 0.75), to: onLot(0.35, 1.62, 1.9), look: () => { const t = STORY.shot ? STORY.shot.t : 0, a = lerp(-0.35, -Math.PI - 0.2, smooth(2.6, 7.4, t)), p = DINER.phoneF.P(0.3, 0, 1.6), q = DINER.phoneF.D(Math.sin(a), 0, Math.cos(a)); const z = smooth(6.6, 9.4, t), w = DINER.phoneF.P(-0.03, 0.88, 0.1); return [lerp(p.x + q.x * 6, w.x, z), lerp(p.y + lerp(0.72, 0.75, smooth(3.5, 7.4, t)), w.y, z), lerp(p.z + q.z * 6, w.z, z)]; }, lens: 46, lens2: 38, sec: 7.6 } }, () => { callEnd(); P0S.tracks.visible = true; }, 10.4,
        { shot: { from: onLot(0.79, 0.42, -0.4), to: onLot(0.76, 0.43, -0.37), look: onLot(-2.81, 1.12, 3.1), lens: 40, sec: 5, tall: { from: onLot(0.86, 0.36, -0.44), to: onLot(0.83, 0.37, -0.41) } } }, 1.8, () => { const S = P0S; let t = 0; storySound('relay', DINER.F.P(-4, 5, 0.5), 1.4); tickOn('h', (dt) => { t += dt; S.h = t < 0.1 ? 0.8 : t < 0.2 ? 0 : t < 0.32 ? 1 : t < 0.42 ? 0.1 : 1; S.pink.level = S.h; }); }, 2.2,
        { black: 1 }, () => { STORY.hushTo = 0; }, 2.4,
      ], dark: true, end() { tickOff('call'); tickOff('swing'); tickOff('h'); P0S.calls = false; P0S.rim.level = 0; } },
    ] },
  ],
});
ACTIONS.push({ id: 'p0phone', at: () => P0AT.phone, r: 1.5, label: 'Use the payphone', story: true, on: () => STORY.on && MISSIONS[STORY.m].id === 'P0' && STORY.part === 1 && !P0S.calls, run() { P0S.calls = true; } });

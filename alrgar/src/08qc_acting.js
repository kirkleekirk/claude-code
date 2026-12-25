// =====================================================================================
// ACTING — people in a scene who do something with their hands: sit at a counter, pour, drink, eat, push something across. For the missions.
//   acts(p, { sit, seat, rail, desk, … })   gives somebody from STORY.cast (or a townsman) a body that is moved by numbers:
//       lean (forward), side, turn (upper body, left is +), look (the head on top of that), nod, tilt, sit (1: on a seat `seat` metres high with his feet on a rail at height `rail`, 0: standing), sip, pour, bite, lift: how far a hand is with what it does
//   actTo(p, { lean: 0.4 }, sec)            goes there softly; actNow(p) finishes everything at once
//   handTo(p, 1 or -1, 'mug', sec, arc)     the left (1) or right hand goes from what it does to that, over an arc so many metres high. '' lets the arm hang
//   HOLDS[name](p, K, s, S)                 where that is, in his own space: { g: grip, e: which way the elbow points, c: how closed the hand is }. p.ac.at[name]: the place in the world it means (Vector3 or function)
//   walkAlong(p, [[x, z], …], speed, then)  with real steps; storyStep moves him (wayGo)
//   An elbow that would go through the counter (p.ac.desk: height, how far ahead its edge is) is lifted onto it; { edge: false } leaves that out
//   heldM(p, row, s, 'cup')                 the matrix of what sits in that hand; thing(id, name, matrix) lays something down in the scene until thing(id)
//   eyesOn(p)                               a function for gaze: into his eyes, wherever they are by now
// =====================================================================================
const ACV = { sit: 0, lean: 0, side: 0, turn: 0, look: 0, nod: 0, tilt: 0, shift: 0, sip: 0, pour: 0, bite: 0, lift: 0, up: 0 }, _acA = new THREE.Vector3(), _acM = new THREE.Matrix4(), _acN = new THREE.Matrix4(), _acQ = new THREE.Quaternion(), _acS = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
const sizeOf = (p) => p.scale * (p.kscale || 1);
function acts(p, o = {}) { const v = { ...ACV }; for (const k in o) if (k in v) v[k] = o[k]; p.ac = { v, m: {}, h: [{ to: '', t: 1, sec: 1 }, { to: '', t: 1, sec: 1 }], at: o.at || {}, seat: o.seat ?? 0.45, rail: o.rail ?? 0, edge: o.edge, desk: o.desk || [0.77, 0.4], foot: o.foot ?? 0.5 }; p.pose = actPose; p.dg = p.g = null; return p; }
function actTo(p, to, sec = 0.6) { const A = p.ac; for (const k in to) { if (sec > 0) A.m[k] = [A.v[k], to[k], 0, sec]; else { A.v[k] = to[k]; delete A.m[k]; } } }
function handTo(p, s, what, sec = 0.6, arc = 0.03) { const h = p.ac.h[s > 0 ? 0 : 1]; if (h.to === what && h.t >= h.sec) return; h.from = sec > 0 ? h.now || null : null; h.to = what; h.t = sec > 0 ? 0 : 1; h.sec = sec > 0 ? sec : 1; h.arc = arc; }
function actNow(p) { const A = p.ac; if (!A) return; for (const k in A.m) A.v[k] = A.m[k][1]; A.m = {}; for (const h of A.h) { h.t = h.sec; h.from = null; } }
function inHis(p, q) { const v = typeof q === 'function' ? q() : q, S = sizeOf(p), dx = v.x - p.pos.x, dz = v.z - p.pos.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw); return [(c * dx - n * dz) / S, (v.y - p.pos.y) / S, (n * dx + c * dz) / S]; }   // a place of the world in his own space
const eyesOn = (p) => () => { const e = p.eyes, S = sizeOf(p), K = FOLK.kinds[p.kind], x = e ? e[0] : 0, y = e ? e[1] : K.ends[3][1], z = e ? e[2] : K.ends[3][2], c = Math.cos(p.yaw), n = Math.sin(p.yaw); return { x: p.pos.x + (c * x + n * z) * S, y: p.pos.y + y * S, z: p.pos.z + (c * z - n * x) * S }; };
// the head turns to what he looks at after the pose is made, so whatever goes to mouth or hat asks where the head really was a moment ago
function headAt(p, K, x, y, z) { return p.headM ? inHis(p, _acA.set(x, y, z).applyMatrix4(p.headM)) : fOn(K.J, 4, x, y, z).slice(); }
function headV(p, v) { if (!p.headM) return headDir(v); const d = _acA.set(...v).transformDirection(p.headM), c = Math.cos(p.yaw), n = Math.sin(p.yaw); return [c * d.x - n * d.z, d.y, n * d.x + c * d.z]; }
const HOLDS = {
  rest: (p, K, s, S) => { const A = p.ac, q = A.at[s > 0 ? 'restL' : 'restR'], a = q ? inHis(p, q) : [0.115 * s / S, A.desk[0] / S, (A.desk[1] + 0.095 + 0.03 * s) / S]; return { g: gripAt(K, s, [0, 0, 0], GRIP.out, GRIP.curl, [a[0], a[1] + 0.052, a[2]], [-0.78 * s, -0.14, 0.6], [-0.5 * s, -0.8, -0.3]), e: [0.95 * s, -0.62, -0.3], c: 0.35 }; },   // the forearm lies on the counter, the hand on its little finger's side
  mug: (p, K, s) => ({ g: gripAt(K, s, GRIP.cup, GRIP.up, GRIP.out, inHis(p, p.ac.at.mug), [0, 1, 0], [-0.3 * s, -0.04, 0.95]), e: [0.8 * s, -0.75, -0.3], c: 1 }),
  held: (p, K, s) => { const u = K.h / 1.75, a = fOn(K.J, 2, 0.1 * u * s, K.girth.waistY + 0.2 * u, K.girth.bellyZ + 0.27 * u).slice(); return { g: gripAt(K, s, GRIP.cup, GRIP.up, GRIP.out, a, [0, 1, 0], [-0.45 * s, 0.1, 0.88]), e: [0.8 * s, -0.85, -0.25], c: 1 }; },
  sip: (p, K, s) => { const m = LIPS(K), t = 0.42 + 0.42 * p.ac.v.sip, U = [0, Math.cos(t), -Math.sin(t)], l = headAt(p, K, 0, m[1] - 0.008, m[2] + 0.004); return { g: gripAt(K, s, GRIP.cup, GRIP.up, GRIP.out, [l[0], l[1] - U[1] * 0.092 + 0.0405 * Math.sin(t), l[2] - U[2] * 0.092 + 0.0405 * Math.cos(t)], U, [-0.62 * s, 0.35, 0.7]), e: [0.8 * s, -0.85, -0.25], c: 1 }; },
  pot: (p, K, s) => { const v = p.ac.v.pour, a = inHis(p, p.ac.at.pot), h = [0.27 * s, K.girth.waistY + 0.06, 0.24], w = p.ac.v.lift, t = 1.08 * v, c = Math.cos(t), n = Math.sin(t), y = lerp(0.35 * s, 0, w), at = a.map((q, i) => lerp(h[i], q, w)); return { g: tubeAt(K, s, at, [0, c, n], [-0.12 * s - y * 0.2, -n, c]), e: [0.75 * s, -0.7, -0.45], c: 1.3 }; },   // a glass pot by its handle: beside her at first, over the cup with `lift`, tipped with `pour`
  tips: (p, K, s) => ({ g: gripAt(K, s, PHTIP, GRIP.tips, GRIP.up, inHis(p, p.ac.at.tips), [-0.12 * s, -0.8, 0.6], [-0.82 * s, 0.32, 0.42]), e: [0.8 * s, -0.4, -0.5], c: 0.2 }),   // the ends of his fingers on something flat
  hat: (p, K, s) => { const e = K.head, a = headAt(p, K, 0.13 * s, e.brow + 0.012, e.cz + e.hd * 1.02); return { g: gripAt(K, s, PHTIP, GRIP.tips, GRIP.up, a, headV(p, [-0.62 * s, 0.1, -0.78]), headV(p, [-0.3 * s, 0.93, 0.2])), e: [0.95 * s, -0.35, 0.2], c: 0.7 }; },
  fork: (p, K, s) => { const b = p.ac.v.bite, a = inHis(p, p.ac.at.fork), m = LIPS(K), l = headAt(p, K, 0.012 * s, m[1], m[2] + 0.012), k = b, P = a.map((q, i) => lerp(q, l[i], k)), U0 = [0.36 * s, 0.86, -0.36], U1 = [0.52 * s, -0.16, 0.84], U = U0.map((q, i) => lerp(q, U1[i], k)), n = Math.hypot(...U), up = U.map((q) => q / n), h = P.map((q, i) => q + up[i] * 0.118); h[2] += 0.05 * Math.sin(Math.PI * k); const T = [lerp(-0.5 * s, -0.5 * s, k), lerp(-0.62, 0.72, k), lerp(0.6, -0.48, k)]; p.ac.tine = up; return { g: gripAt(K, s, GRIP.cig, GRIP.cigD, GRIP.tips, h, up, T), e: [0.85 * s, -0.7, -0.2], c: 0.55 }; },
  stalk: (p, K, s) => { const b = p.ac.v.bite, a = inHis(p, p.ac.at.stalk), m = LIPS(K), l = headAt(p, K, 0.004 * s, m[1] - 0.004, m[2] + 0.004), P = a.map((q, i) => lerp(q, l[i], b)), U = [lerp(0.5, 0.42, b) * s, lerp(-0.1, -0.42, b), lerp(-0.6, 0.8, b)], n = Math.hypot(...U), up = U.map((q) => q / n), h = P.map((q, i) => q + up[i] * 0.085); return { g: gripAt(K, s, GRIP.cig, GRIP.cigD, GRIP.tips, h, up, [-0.55 * s, lerp(-0.5, 0.6, b), lerp(0.55, -0.35, b)]), e: [0.85 * s, -0.7, -0.2], c: 0.6 }; },
  lap: (p, K, s, S) => { const u = K.h / 1.75; return { g: gripAt(K, s, [0, 0, 0], GRIP.out, GRIP.curl, [0.13 * s * u, _fP[1] + 0.105 * u, _fP[2] + K.thigh * 0.62], [-0.2 * s, -0.2, 0.95], [-0.3 * s, -0.9, -0.2]), e: [0.95 * s, -0.2, -0.8], c: 0.3 }; },
};
function actPose(p, K, t) {
  const A = p.ac, v = A.v, J = K.J, u = K.h / 1.75, S = sizeOf(p), dt = Math.min(FOLK.dt || 0.016, 0.1), k0 = (p.seedA || 0) * 20;
  for (const k in A.m) { const m = A.m[k]; m[2] += dt; const q = Math.min(1, m[2] / m[3]); v[k] = lerp(m[0], m[1], q * q * (3 - 2 * q)); if (q >= 1) delete A.m[k]; }
  const L = v.lean, T = v.turn, sit = v.sit, br = 0.012 * Math.sin(t * 1.25 + k0), sw = (1 - 0.6 * sit) * (0.012 * Math.sin(t * 0.7 + k0) + 0.008 * Math.sin(t * 1.9 + k0 * 2)), hx = (v.shift + 0.5 * sw) * (1 - sit), hy = lerp(J[1] - 0.012 - 0.03 * L, A.seat / S + 0.085 * u, sit), hz = J[2] - 0.12 * L * (1 - sit);
  fRot(0, lerp(0.3 * L, 0.02 + 0.22 * L, sit), T * 0.12, sw * 0.5 + 0.9 * v.shift * (1 - sit)); fRot(1, 0.04 + 0.27 * L, T * 0.3, -0.7 * v.shift * (1 - sit) + v.side * 0.4 - sw * 0.4); fRot(2, 0.05 + 0.3 * L + br, T * 0.4, v.side * 0.5); fRot(3, 0.03 - 0.16 * L, T * 0.12, 0); fRot(4, v.nod - 0.55 * L + 0.02 * Math.sin(t * 0.8 + k0), T * 0.06 + v.look, v.tilt + 0.012 * Math.sin(t * 0.47 + k0));
  for (const s of [1, -1]) { const a = s > 0; fRot(a ? 5 : 8, 0.03, 0, -0.03 * s, true); fRot(a ? 6 : 9, -0.16, -0.1 * s, 0, true); fRot(a ? 7 : 10, 0, 0, 0, true); for (const q of a ? [11, 12, 13] : [14, 15, 16]) fRot(q, 0, 0, 0, true); }
  fSolve(J, hx, hy, hz); p.eyes = fOn(J, 4, ...K.ends[3]).slice();
  for (const s of [1, -1]) { const a = s > 0 ? 11 : 14, h = a + 2, fx = lerp(Math.abs(J[39]) * 0.74 + 0.012, 0.12 * u, sit), fz = lerp(J[41], hz + A.foot / S + (s > 0 ? 0.02 : -0.03), sit), fy = lerp(0, A.rail / S, sit); fIK(J, a, fx * s, K.ankle + fy, fz, (0.12 + 0.12 * sit) * s, 0.1 + 0.5 * sit, 1); fRot(h, 0, 0.09 * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; }
  for (const s of [1, -1]) {
    const h = A.h[s > 0 ? 0 : 1], B = h.to ? HOLDS[h.to](p, K, s, S) : null; h.t = Math.min(h.sec, h.t + dt); const q = smooth(0, 1, h.t / h.sec), F = h.from, wa = F ? 1 : 0, wb = B ? 1 : 0, w = lerp(wa, wb, q); if (q >= 1) h.from = null; if (!B && !F || w < 0.004) { h.now = null; continue; }
    const G0 = F && F.g || B.g, G1 = B && B.g || F.g, e0 = F && F.e || B.e, e1 = B && B.e || F.e, k = F && B ? q : B ? 1 : 0, y = Math.sin(Math.PI * q) * (h.arc || 0) * (F && B ? 1 : 0), a = { q: G0.q, x: G0.x, y: G0.y + y, z: G0.z }, b = { q: G1.q, x: G1.x, y: G1.y + y, z: G1.z }; const ex = lerp(e0[0], e1[0], k), ey = lerp(e0[1], e1[1], k), ez = lerp(e0[2], e1[2], k), el = s > 0 ? 18 : 27, lay = () => { gripTo(J, s, a, b, k, w, ex, ey, ez); return A.edge === false || _fP[el + 2] * S < A.desk[1] - 0.01 || _fP[el + 1] * S > A.desk[0] + 0.05; };
    if (!lay()) { let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2, y = lerp(ey, 0.75, m); gripTo(J, s, a, b, k, w, ex, y, ez); if (_fP[el + 1] * S > A.desk[0] + 0.05) hi = m; else lo = m; } gripTo(J, s, a, b, k, w, ex, lerp(ey, 0.75, hi), ez); }
    FOLK.hold[s > 0 ? 0 : 1] = lerp(F ? F.c : 0, B ? B.c : 0, q);
    h.now = { g: { q: a.q.clone().slerp(b.q, k), x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) }, e: [0, 1, 2].map((i) => lerp(e0[i], e1[i], k)), c: FOLK.hold[s > 0 ? 0 : 1] };
  }
}
// ---------------------------------------------------------------- what they hold, and what lies about
function boneM(row, b, out) { const D = FOLK.data, o = row * FOLK.W * 4 + b * 12; return out.set(D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5], D[o + 6], D[o + 7], D[o + 8], D[o + 9], D[o + 10], D[o + 11], 0, 0, 0, 1); }
function heldM(p, row, s, how, out = _acM) {   // cup: something standing in the fist, its foot below. cig: something thin between the fingers, its far end the way the back of the hand looks. tube: through the fist
  const K = FOLK.kinds[p.kind], u = K.h / 1.75, h = s > 0 ? 7 : 10, j = h * 3; boneM(row, h, out); if (how === 'tube') return tubeIn(K, s, out, 0); if (how === 'cig') return cigInHand(K, s, out);
  const c = GRIP[how]; return out.multiply(_hdQ.makeBasis(_hdX.set(0, 1, 0), _hdY.set(0, 0, 1), _hdZ.set(1, 0, 0)).setPosition(K.J[j] + c[0] * u * s, K.J[j + 1] + c[1] * u, K.J[j + 2] + c[2] * u)).multiply(_acN.makeRotationY(-s * Math.PI / 2));
}
function thing(id, name = null, m = null) { if (!name) delete STORY.things[id]; else STORY.things[id] = { name, m: m.clone() }; }
const lying = (v, yaw = 0, k = 1) => new THREE.Matrix4().compose(v, new THREE.Quaternion().setFromAxisAngle(UPV, yaw), new THREE.Vector3(k, k, k));
// ---------------------------------------------------------------- walking
function walkAlong(p, pts, v = 1.2, then = null) { p.pose = undefined; p.ac = null; p.eyes = null; p.g = null; p.dg = [0, 0]; p.way = { L: pts, i: 0, v, u: 0, then }; const q = pts[0]; p.yaw = Math.atan2(q[0] - p.pos.x, q[1] - p.pos.z); }
function wayGo(p, dt) {   // from storyStep
  const W = p.way, q = W.L[W.i], dx = q[0] - p.pos.x, dz = q[1] - p.pos.z, d = Math.hypot(dx, dz), last = W.i === W.L.length - 1; let left = d; for (let i = W.i + 1; i < W.L.length; i++) left += Math.hypot(W.L[i][0] - W.L[i - 1][0], W.L[i][1] - W.L[i - 1][1]);
  if (last ? left < 0.03 : d < 0.4) { if (!last) { W.i++; return; } p.way = null; W.then?.(); return; }
  const turn = wrapA(Math.atan2(dx, dz) - p.yaw), go = Math.min(W.v, Math.sqrt(2 * 0.9 * left) + 0.05) * Math.max(0.35, Math.cos(turn)); W.u += clamp(go - W.u, -2.2 * dt, 1.5 * dt); p.yaw = wrapA(p.yaw + clamp(turn * 4.5, -2.4, 2.4) * dt); const s = Math.min(d, W.u * dt); p.pos.x += dx / d * s; p.pos.z += dz / d * s;
}

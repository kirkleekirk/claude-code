// =====================================================================================
// REAL MOVEMENT — how people really carry themselves: hips, spine, shoulders, head and arms of recorded people (the CMU Graphics Lab
// Motion Capture Database, mocap.cs.cmu.edu), prepared by tools/make_moves.py. The feet stay with 07eb_walk.js, which plants them on
// the real ground; this file says what everything above the legs does meanwhile.
//   moveStride(ph, v, run)   one moment of a stride at this speed      -> MOVES.q (eleven turns), MOVES.h (hips)
//   moveIdle(p, dt)          somebody standing about, in his own time  -> the same
//   moveOn(K, w, wa)         puts it on the pose that is in _fR/_fP (which gives lean, stoop, where he looks): w trunk, wa arms
// =====================================================================================
const MOVES = { on: false, A: null, S: [], C: {}, q: new Float32Array(44), h: [0, 0, 0], b: new Float32Array(44), bh: [0, 0, 0] };
async function loadMoves() {
  const b = packBytes('people/moves'); if (!b || QS.get('moves') === '0') return;
  try {
    const raw = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), V = new DataView(raw), n = V.getUint32(0, true), N = V.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, n))), B = new Uint8Array(raw, 8 + n), M = N * 36, A = MOVES.A = new Int16Array(M);
    for (let c = 0; c < 36; c++) { let a = 0; for (let i = 0; i < N; i++) { const j = c * N + i, z = B[j] | (B[M + j] << 8); a = (a + ((z >>> 1) ^ -(z & 1))) << 16 >> 16; A[i * 36 + c] = a; } }
    for (const e of head) if (e.v) MOVES.S.push(e); else MOVES.C[e.id] = e; MOVES.on = true;
  } catch (e) { console.warn('movement pack', e.message); }
}
function moveAt(i, j, f, Q, H, w) {   // between moments i and j, added to Q and H with weight w; Q keeps to the side it is on
  const A = MOVES.A, a = i * 36, b = j * 36, m = 1 / 32767; for (let k = 0; k < 11; k++) { const o = k * 3, x0 = A[a + o] * m, y0 = A[a + o + 1] * m, z0 = A[a + o + 2] * m, x1 = A[b + o] * m, y1 = A[b + o + 1] * m, z1 = A[b + o + 2] * m; let w0 = Math.sqrt(Math.max(0, 1 - x0 * x0 - y0 * y0 - z0 * z0)), w1 = Math.sqrt(Math.max(0, 1 - x1 * x1 - y1 * y1 - z1 * z1)); const s = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0 ? -f : f, g = 1 - f; const x = x0 * g + x1 * s, y = y0 * g + y1 * s, z = z0 * g + z1 * s, v = w0 * g + w1 * s, q = k * 4, d = Q[q] * x + Q[q + 1] * y + Q[q + 2] * z + Q[q + 3] * v < 0 ? -w : w; Q[q] += x * d; Q[q + 1] += y * d; Q[q + 2] += z * d; Q[q + 3] += v * d; }
  for (let k = 0; k < 3; k++) H[k] += lerp(A[a + 33 + k], A[b + 33 + k], f) / 8000 * w;
}
function moveStride(ph, v, run, k = 1, fresh = true) {   // ph: 0 the left foot lands, 1 one stride later. Up to a brisk walk from the walks, from a jog on from the runs, the change between them as the legs make it
  const { S, q, h } = MOVES; if (fresh) { q.fill(0); h[0] = h[1] = h[2] = 0; } if (k < 0.004) return; const one = (e, w) => { if (w < 0.004) return; const x = (ph - Math.floor(ph)) * e.n, i = Math.floor(x) % e.n; moveAt(e.at + i, e.at + (i + 1) % e.n, x - Math.floor(x), q, h, w); }, two = (a, b, w) => { const f = clamp((v - S[a].v) / (S[b].v - S[a].v), 0, 1); one(S[a], w * (1 - f)); one(S[b], w * f); };
  if (run < 0.998) { if (v < S[1].v) two(0, 1, k * (1 - run)); else two(1, 2, k * (1 - run)); } if (run > 0.002) two(3, 4, k * run);
}
const IDLES = ['quiet', 'look', 'wait', 'easy', 'look', 'hips'], IDLES_CALM = ['quiet', 'easy'], IDLES_WADE = ['quiet', 'look', 'easy', 'wait', 'look'], SAYS = ['say1', 'say2', 'say3'];
function moveClip(id, t, Q, H, w) { const e = MOVES.C[id], x = Math.max(0, t) * e.fps % e.n, i = Math.floor(x); moveAt(e.at + i, e.at + (i + 1) % e.n, x - i, Q, H, w); }
function moveIdle(p, dt, list = IDLES, k = 1, fresh = true) {   // one thing after the other, each flowing into the next; everybody somewhere else in it. While he talks, his hands say it too
  const { q, h, C } = MOVES, m = p.mv || (p.mv = (() => { const s = (p.seedA ?? 0.5) * 97.3, i = Math.floor(s) % list.length; return { i, c: list[i], t: (s % 1) * 4, f: 1, pc: '', pt: 0, say: 0, sc: 'say1', st: 0 }; })()), E = C[m.c], next = (c) => { m.pc = m.c; m.pt = m.t; m.c = c; m.t = 0; m.f = 0; };
  m.t += dt; if (m.f < 1) { m.f = Math.min(1, m.f + dt / 0.9); m.pt += dt; } else if (!list.includes(m.c)) next(list[0]); else if (m.t > E.n / E.fps * (m.c === 'hips' ? 3 : 1) - 0.9) { m.i++; next(list[m.i % list.length]); }
  const on = TALK.body === p && TALK.id && !p.path; if (on && m.say < 0.02) { m.sc = SAYS[Math.floor(Math.random() * 3)]; m.st = Math.random() * 6; } m.st += dt; m.say += ((on ? 1 : 0) - m.say) * (1 - Math.exp(-dt * (on ? 3.2 : 2.2)));
  if (fresh) { q.fill(0); h[0] = h[1] = h[2] = 0; } if (k < 0.004) return; const s = m.say > 0.01 ? 0.72 * m.say : 0, f = m.f * m.f * (3 - 2 * m.f), w = k * (1 - s); moveClip(m.c, m.t, q, h, w * f); if (f < 1) moveClip(m.pc, m.pt, q, h, w * (1 - f)); if (s) moveClip(m.sc, m.st, q, h, k * s);
}
function movePhase(p, g, dt) {   // the moment of the stride the upper body is at: the feet may skip a little when somebody slows down, shoulders and arms may not
  const d = g.ph - (p.mph ?? 1e9), most = dt * (0.45 + 0.75 * g.v); return p.mph = Math.abs(d) > 0.6 ? g.ph : p.mph + clamp(d, -most, most);
}
function restArms(K) {   // how this body's hanging arms turn into arms hanging straight down, elbows bending forward: three 3 x 3 for the left, three for the right
  const J = K.J, out = K.rest = new Float32Array(54); for (let i = 0; i < 6; i++) { const b = i < 3 ? 5 + i : 5 + i, s = i < 3 ? 1 : -1, end = i % 3 === 2, T = end ? [K.ends[0][0] * s, K.ends[0][1], K.ends[0][2]] : [J[b * 3 + 3], J[b * 3 + 4], J[b * 3 + 5]]; let x = T[0] - J[b * 3], y = T[1] - J[b * 3 + 1], z = T[2] - J[b * 3 + 2]; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; let hx = 1 - x * x, hy = -x * y, hz = -x * z; const m = Math.hypot(hx, hy, hz); hx /= m; hy /= m; hz /= m; out.set([hx, hy, hz, -x, -y, -z, hy * -z - hz * -y, hz * -x - hx * -z, hx * -y - hy * -x], i * 9); }
  return out;
}
const _mR = new Float32Array(9), _mX = new Float32Array(99);
function moveOn(K, w = 1, wa = w, hips = true) {
  const R = _fR, X = _mX, Q = MOVES.q, P = _fP, J = K.J, A = K.rest || restArms(K); for (let i = 0; i < 99; i++) X[i] = R[i];
  for (let b = 0; b < 11; b++) { const arm = b > 4, W = arm ? wa : w; if (W < 0.003 || !b && !hips) continue; const o = b * 4; let x = Q[o], y = Q[o + 1], z = Q[o + 2], v = Q[o + 3]; if (!arm) { if (v < 0) { x = -x; y = -y; z = -z; v = -v; } const l = 1 / (Math.hypot(x, y, z, v) || 1); x *= l * W; y *= l * W; z *= l * W; v = v * l * W + 1 - W; } const l = 1 / (Math.hypot(x, y, z, v) || 1); x *= l; y *= l; z *= l; v *= l;
    const m = _mR; m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y - z * v); m[2] = 2 * (x * z + y * v); m[3] = 2 * (x * y + z * v); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z - x * v); m[6] = 2 * (x * z - y * v); m[7] = 2 * (y * z + x * v); m[8] = 1 - 2 * (x * x + y * y);
    const e = (arm ? 2 : b) * 9, r = b * 9; if (!arm) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[r + i * 3 + j] = X[e + i * 3] * m[j] + X[e + i * 3 + 1] * m[3 + j] + X[e + i * 3 + 2] * m[6 + j]; continue; }
    const a = (b - 5) * 9; for (let i = 0; i < 3; i++) { const q0 = X[e + i * 3] * m[0] + X[e + i * 3 + 1] * m[3] + X[e + i * 3 + 2] * m[6], q1 = X[e + i * 3] * m[1] + X[e + i * 3 + 1] * m[4] + X[e + i * 3 + 2] * m[7], q2 = X[e + i * 3] * m[2] + X[e + i * 3 + 1] * m[5] + X[e + i * 3 + 2] * m[8]; for (let j = 0; j < 3; j++) { const n = q0 * A[a + j] + q1 * A[a + 3 + j] + q2 * A[a + 6 + j]; R[r + i * 3 + j] = W < 0.997 ? lerp(X[r + i * 3 + j], n, W) : n; } }
    if (W < 0.997) squareUp(r); }
  for (let b = 1; b < 15; b++) { if (b > 11 && b < 14) continue; const a = FPAR[b] * 9, q = FPAR[b] * 3, dx = J[b * 3] - J[q], dy = J[b * 3 + 1] - J[q + 1], dz = J[b * 3 + 2] - J[q + 2]; for (let i = 0; i < 3; i++) P[b * 3 + i] = P[q + i] + R[a + i * 3] * dx + R[a + i * 3 + 1] * dy + R[a + i * 3 + 2] * dz; }
}
function squareUp(o) { const R = _fR; let y0 = R[o + 1], y1 = R[o + 4], y2 = R[o + 7], x0 = R[o], x1 = R[o + 3], x2 = R[o + 6], l = 1 / (Math.hypot(y0, y1, y2) || 1); y0 *= l; y1 *= l; y2 *= l; const d = x0 * y0 + x1 * y1 + x2 * y2; x0 -= d * y0; x1 -= d * y1; x2 -= d * y2; l = 1 / (Math.hypot(x0, x1, x2) || 1); x0 *= l; x1 *= l; x2 *= l; R[o] = x0; R[o + 3] = x1; R[o + 6] = x2; R[o + 1] = y0; R[o + 4] = y1; R[o + 7] = y2; R[o + 2] = x1 * y2 - x2 * y1; R[o + 5] = x2 * y0 - x0 * y2; R[o + 8] = x0 * y1 - x1 * y0; }

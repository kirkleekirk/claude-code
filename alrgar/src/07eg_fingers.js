// =====================================================================================
// FINGERS — every hand has real joints: a hand can hang, point, pinch, close round a handle, a mug, a receiver or a wheel.
//   tools/make_people.py (fingers) says which finger every point of a hand belongs to and where the joints of the left hand are; the shader of 07e_folk.js bends them, the right hand is the mirror image.
//   A shape is 20 numbers, four for each finger from the thumb to the little one. Fingers: how far the three joints are bent (0 is straight), and to the side (toward the thumb is +).
//     Thumb: bent at the root, bent at the end, round in front of the palm, toward the fingers; all counted from the hanging hand.
//   HANDS[name](K) makes a shape once for each body. It is not drawn by hand: fgWrap closes the fingers round a round thing until they touch it, fgReach brings the soft sides of the fingers to places.
//   A grip (gripAt, tubeAt: 08gc_handy.js) carries the name of its shape in .sh; gripTo opens the hand on the way there and closes it when it arrives. A pose without one sets FOLK.hold (0 hanging, 1 half closed, 2 a fist).
//   Places in here: measured from the wrist of the left hand at rest, x to his left, y up, z ahead (that is the thumb's side), for somebody 1.75 m tall. test/hands.py shows every shape with its thing in it.
// =====================================================================================
const FG = { base: 69, t: [new Float32Array(20), new Float32Array(20)], on: [false, false], th: [0.0098, 0.0082, 0.0084, 0.008, 0.007] }, FGMAX = [1.5, 1.8, 1.15], FGL = [-0.55, -0.35, -0.7, -0.7], FGH = [0.95, 1.2, 1.35, 0.75];
const _fgP = Array.from({ length: 6 }, () => [0, 0, 0]);
function fgSpin(p, h, a, w) { if (!w) return; const c = Math.cos(w), s = Math.sin(w), x = p[0] - h[0], y = p[1] - h[1], z = p[2] - h[2], d = (a[0] * x + a[1] * y + a[2] * z) * (1 - c); p[0] = h[0] + x * c + (a[1] * z - a[2] * y) * s + a[0] * d; p[1] = h[1] + y * c + (a[2] * x - a[0] * z) * s + a[1] * d; p[2] = h[2] + z * c + (a[0] * y - a[1] * x) * s + a[2] * d; }
function fgTable(K, F, row) {   // from buildFolk: the joints of this body, for the game and for the graphics card
  const u = K.h / 1.75, J = K.J, un = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, sub = (a, b) => a.map((q, i) => q - b[i]), X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], bend = (a, b, ax) => Math.atan2(dot(X(a, b), ax), dot(a, b));
  K.fg = F.map((r) => r.map((v, i) => (i < 4 ? v.map((q, k) => (q - J[21 + k]) / u) : v))); const D = un(K.fg[2][0]);
  K.fr = K.fg.map((r, f) => { if (!f) return [0, 0, 0, 0]; const s = [0, 1, 2].map((k) => un(sub(r[k + 1], r[k]))), d = un(sub(D, r[4].map((q) => q * dot(D, r[4])))); return [bend(d, s[0], r[4]), bend(s[0], s[1], r[5]), bend(s[1], s[2], r[6]), 0]; }); K.hs = {};
  const T = FOLK.data, o = row * FOLK.W * 4; F.forEach((r, f) => [0, 1, 2, 4, 5, 6, 7, 8].forEach((c, i) => { for (let k = 0; k < 3; k++) T[o + (f * 8 + i) * 4 + k] = r[c][k]; }));
}
// where the joints of finger f are when it is bent like that: _fgP 0 to 3 the three joints and the tip, 4 a point on its soft side
function fgPts(K, f, a, o = 0) {
  const T = K.fg[f], P = _fgP, R = K.fr[f]; for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) P[i][k] = T[i][k]; const s = [P[3][0] - P[2][0], P[3][1] - P[2][1], P[3][2] - P[2][2]], x = T[6], l = Math.hypot(...s), th = FG.th[f] / l; const pad = P[4];
  pad[0] = P[2][0] + s[0] * 0.72 + (x[1] * s[2] - x[2] * s[1]) * th; pad[1] = P[2][1] + s[1] * 0.72 + (x[2] * s[0] - x[0] * s[2]) * th; pad[2] = P[2][2] + s[2] * 0.72 + (x[0] * s[1] - x[1] * s[0]) * th;
  const d3 = f ? a[o + 2] - R[2] : a[o + 1], d2 = a[o + 1] - R[1], d1 = a[o] - R[0]; fgSpin(P[3], T[2], T[6], d3); fgSpin(pad, T[2], T[6], d3); for (const i of [2, 3, 4]) fgSpin(P[i], T[1], T[5], d2);
  for (const i of [1, 2, 3, 4]) { fgSpin(P[i], T[0], T[4], d1); fgSpin(P[i], T[0], T[7], a[o + 3]); if (!f) fgSpin(P[i], T[0], T[8], a[o + 2]); } return P;
}
const fgSeg = (P, k, i, n) => { const r = i / n; return [P[k][0] + (P[k + 1][0] - P[k][0]) * r, P[k][1] + (P[k + 1][1] - P[k][1]) * r, P[k][2] + (P[k + 1][2] - P[k][2]) * r]; };
const fgOff = (p, c, d) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], t = x * d[0] + y * d[1] + z * d[2]; return Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t); };
const fgNorm = (d) => { const l = Math.hypot(...d); return d.map((q) => q / l); };
function fgSeek(a, o, n, cost, lo, hi, step = 0.35) {   // turns the joints until cost is smallest
  let best = cost(); for (let s = step; s > 0.008; s *= 0.55) for (let go = true, g = 0; go && g < 12; g++) { go = false; for (let i = 0; i < n; i++) for (const q of [s, -s]) { const was = a[o + i]; a[o + i] = clamp(was + q, lo[i], hi[i]); const c = cost(); if (c < best - 1e-10) { best = c; go = true; } else a[o + i] = was; } } return best;
}
function fgThumb(K, a, spots, c, d, r, free = 0) {   // its soft side on one of these spots, going through neither the thing nor the other fingers
  const F = []; for (let f = 1; f < 5; f++) { const P = fgPts(K, f, a, f * 4); for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) F.push(fgSeg(P, k, i + 0.5, 3)); } let best = 1e9, keep = null;
  for (const S of spots) { a[0] = 0; a[1] = 0.1; a[2] = 0.4; a[3] = 0;
    const cost = () => { const P = fgPts(K, 0, a, 0), g = P[4]; let e = (g[0] - S[0]) ** 2 + (g[1] - S[1]) ** 2 + (g[2] - S[2]) ** 2 + 4e-6 * (a[0] * a[0] + (a[1] - 0.25) ** 2 + 0.4 * a[2] * a[2] + a[3] * a[3]); for (let k = 0; k < 3; k++) for (let i = 1; i < 5; i++) { const q = fgSeg(P, k, i, 4); if (c && k) { const m = r + FG.th[0] - fgOff(q, c, d); if (m > 0) e += 3 * m * m; } if (k && !free) for (const p of F) { const m = 0.0158 - Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (m > 0) e += 2 * m * m; } } return e; };
    const e = fgSeek(a, 0, 4, cost, FGL, FGH); if (e < best) { best = e; keep = [a[0], a[1], a[2], a[3]]; } }
  for (let i = 0; i < 4; i++) a[i] = keep[i]; return a;
}
// the fingers close round something r thick that runs through c along d. from: which finger is the first to take part (the others stay as `rest` says); thumb: false leaves it, z: how far along the thing it presses
function fgWrap(K, c, d, r, o = {}) {
  d = fgNorm(d); const u = K.h / 1.75, a = o.rest ? Float32Array.from(handOf(K, o.rest)) : new Float32Array(20); r /= u;
  for (let f = o.from || 1; f <= (o.to || 4); f++) { const q = f * 4, stop = [false, false, false], hit = () => { const P = fgPts(K, f, a, q); for (let k = 0; k < 3; k++) for (let i = k ? 0 : 1; i < 5; i++) if (fgOff(fgSeg(P, k, i, 4), c, d) < r + FG.th[f] - 0.0012) return true; return false; };
    a[q] = -0.1; a[q + 1] = 0; a[q + 2] = 0; a[q + 3] = o.fan ? o.fan * (2.4 - f) : 0; if (hit()) a[q] = -0.35; for (let n = 0; n < 90 && !(stop[0] && stop[1] && stop[2]); n++) for (let k = 0; k < 3; k++) { if (stop[k]) continue; const w = [0.05, 0.045, 0.03][k]; a[q + k] += w; if (hit()) { a[q + k] -= w; stop[k] = true; } else if (a[q + k] > FGMAX[k] * (o.most || 1)) stop[k] = true; } }
  if (o.thumb !== false) { const e = [1, 0, 0], t = e[0] * d[0], ep = fgNorm([1 - d[0] * t, -d[1] * t, -d[2] * t]), ew = fgNorm([d[1] * ep[2] - d[2] * ep[1], d[2] * ep[0] - d[0] * ep[2], d[0] * ep[1] - d[1] * ep[0]]), sg = ew[1] > 0 ? 1 : -1, P = fgPts(K, 1, a, 4), m = P[2], z = o.z ?? (m[0] - c[0]) * d[0] + (m[1] - c[1]) * d[1] + (m[2] - c[2]) * d[2]; fgThumb(K, a, (o.phi || [1.75, 2.2, 2.7]).map((p) => [0, 1, 2].map((i) => c[i] + d[i] * z + r * (Math.cos(p) * ep[i] + Math.sin(p) * sg * ew[i]))), c, d, r); } return a;
}
function fgReach(K, S, rest = 'pinchRest') {   // the soft sides of these fingers at these places: { 0: thumb, 1: first finger, … }
  const a = Float32Array.from(handOf(K, rest)); for (const f of [1, 2, 3, 4]) { const s = S[f], q = f * 4; if (!s) continue; a[q] = 0.7; a[q + 1] = 0.8; a[q + 2] = 0.4; a[q + 3] = 0; fgSeek(a, q, 4, () => { const p = fgPts(K, f, a, q)[4]; return (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2 + 3e-6 * ((a[q + 2] - 0.45 * a[q + 1]) ** 2 * 6 + (a[q] - 0.75) ** 2 + a[q + 3] ** 2 * 4); }, [-0.1, 0.25, 0.08, -0.3], [1.5, 1.75, 0.95, 0.3]); }
  return S[0] ? fgThumb(K, a, [S[0]], null, null, 0, 1) : a;
}
const fgSet = (...L) => () => Float32Array.from(L.flat());
const HANDS = {
  loose: (K) => Float32Array.from(K.fr.flat()),
  half: (K) => Float32Array.from(K.fr.flatMap((r, f) => (f ? [r[0] + 0.24, r[1] + 0.2, r[2] + 0.14, 0] : [0.12, 0.25, 0.3, 0]))),
  fist: fgSet([0.35, 0.75, 0.75, 0.2], [1.38, 1.72, 0.95, 0], [1.42, 1.74, 0.95, 0], [1.44, 1.72, 0.95, 0], [1.44, 1.66, 0.95, 0]),
  open: fgSet([-0.25, 0, 0.35, -0.35], [0.22, 0.3, 0.16, 0.08], [0.22, 0.34, 0.18, 0.02], [0.26, 0.36, 0.2, -0.03], [0.3, 0.38, 0.2, -0.1]),
  flat: fgSet([-0.1, 0, 0, -0.1], [0.06, 0.1, 0.06, 0.05], [0.05, 0.1, 0.06, 0], [0.06, 0.1, 0.06, -0.03], [0.08, 0.12, 0.08, -0.09]),
  point: fgSet([0.3, 0.55, 0.55, 0.35], [0.28, 0.3, 0.16, 0], [1.12, 1.3, 0.7, 0], [1.24, 1.36, 0.75, 0], [1.28, 1.3, 0.75, 0]),
  pinchRest: fgSet([0, 0, 0, 0], [0.7, 0.8, 0.4, 0], [0.85, 0.95, 0.5, 0], [0.98, 1.05, 0.55, 0], [1.05, 1.05, 0.55, -0.05]),
  tube: (K) => fgWrap(K, GRIP.tube, GRIP.tubeD, 0.0165), thin: (K) => fgWrap(K, GRIP.tube, GRIP.tubeD, 0.0095), thick: (K) => fgWrap(K, GRIP.tube, GRIP.tubeD, 0.021),
  rim: (K) => fgWrap(K, GRIP.tube, GRIP.tubeD, 0.0125, { phi: [1.85, 2.15], z: 0.064 }), drum: (K) => fgWrap(K, [GRIP.drum[0], GRIP.drum[1], 0], [0, 0, 1], 0.0415),   // the rim of a steering wheel; a fat round box
  trigger: (K) => Object.assign(fgWrap(K, GRIP.tube, GRIP.tubeD, 0.018, { from: 2, phi: [2.3, 2.8, 3.3], z: 0.02 }), { 4: 0.45, 5: 0.8, 6: 0.35, 7: 0.1 }),   // a stock, the first finger at the trigger
  trigRev: (K) => { const a = Float32Array.from(handOf(K, 'tube')); a[4] = 0.62; a[5] = 0.8; a[6] = 0.35; a[7] = -0.32; return a; },   // the same on a handgun, where the trigger sits lower
  thumbUp: (K) => { const a = Float32Array.from(handOf(K, 'fist')); a[0] = -0.45; a[1] = -0.3; a[2] = -0.3; a[3] = -0.45; return a; }, claw: fgSet([-0.1, 0.35, 0.6, -0.3], [0.5, 0.8, 0.5, 0.1], [0.5, 0.85, 0.5, 0.02], [0.55, 0.85, 0.5, -0.05], [0.6, 0.8, 0.5, -0.14]),
  mug: (K) => { const c = GRIP.cup; return fgWrap(K, [c[0] + 0.0615, c[1], c[2] + 0.047], [0, 0, 1], 0.0062, { thumb: true, phi: [1.6, 2], z: 0.03 }); },   // the first fingers through the handle, the thumb on top of it
  can: (K) => fgWrap(K, [GRIP.can[0], GRIP.can[1], 0], [0, 0, 1], 0.0335), paper: (K) => fgWrap(K, [GRIP.paper[0], GRIP.paper[1], 0], [0, 0, 1], 0.0355),
  zip: (K) => { const c = GRIP.zip, a = fgWrap(K, [c[0], c[1], 0.03], [0, 0, 1], 0.0095, { thumb: false }); return fgThumb(K, a, [[c[0] - 0.005, c[1] + 0.012, c[2] + 0.052]], [c[0], c[1], 0.03], [0, 0, 1], 0.007); },   // the thumb on the little wheel
 
  cig: (K) => {   // between the first two fingers, which close on it
    const a = Float32Array.from([-0.05, 0.2, 0.1, 0, 0.1, 0.24, 0.14, 0.12, 0.14, 0.28, 0.16, -0.1, 0.5, 0.66, 0.34, 0, 0.7, 0.8, 0.4, 0]), at = (f) => { const P = fgPts(K, f, a, f * 4); return [0, 1, 2].map((i) => P[2][i] * 0.75 + P[3][i] * 0.25); };
    for (let n = 0; n < 60; n++) { const p = at(1), q = at(2); if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.0225) break; a[7] -= 0.01; a[11] += 0.007; } return a;
  },
  coin: (K) => { const c = GRIP.coin; return fgReach(K, { 0: [c[0] - 0.002, c[1] + 0.004, c[2] + 0.001], 1: [c[0] + 0.001, c[1] - 0.003, c[2]] }); },   // something small between thumb and first finger
  pen: (K) => { const c = GRIP.pen, at = (x, y, z) => [c[0] + x * 0.005, c[1] + y * 0.005, c[2] + z * 0.005]; return fgReach(K, { 0: at(-0.55, 0.5, 0.66), 1: at(0.75, -0.65, 0.2), 2: at(-0.1, -0.1, -1) }); },
  tips: fgSet([0.05, 0.25, 0.25, 0.05], [0.5, 0.55, 0.3, 0.06], [0.52, 0.62, 0.32, 0.01], [0.55, 0.62, 0.32, -0.02], [0.6, 0.55, 0.3, -0.07]),   // the ends of all fingers on something flat
};
function fgPlaces(K) {   // from buildFolk: where things lie in a hand, taken from its shapes
  const P = (f, n) => fgPts(K, f, handOf(K, n), f * 4).map((q) => q.slice()), sub = (a, b) => fgNorm([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), a = P(1, 'cig'), b = P(2, 'cig'), d = sub(a[3], a[1]), mid = (k) => [0, 1, 2].map((i) => ((a[2][i] * k + a[3][i] * (1 - k)) + (b[2][i] * k + b[3][i] * (1 - k))) / 2);
  Object.assign(GRIP.cig, mid(0.75)); const l = Math.hypot(d[0], d[1]); { const c = Math.cos(0.34) / l, n = Math.sin(0.34) / l; GRIP.cigD.splice(0, 3, -d[1] * c - d[0] * n, d[0] * c - d[1] * n, 0); } GRIP.tips.splice(0, 3, d[0] / l, d[1] / l, 0); const p = P(1, 'point'); Object.assign(PHTIP, p[3]); Object.assign(PHDIR, sub(p[3], p[2])); const t = P(2, 'tips'); Object.assign(GRIP.end, t[3]);
  for (const n of ['tube', 'thin', 'thick', 'trigger', 'trigRev', 'rim', 'mug', 'paper', 'can', 'zip', 'coin', 'drum']) handOf(K, n);   // his own while the game loads: each takes a few thousandths of a second
}
const handOf = (K, n) => (typeof n === 'string' ? K.hs[n] || (K.hs[n] = HANDS[n](K)) : n);
function fgHold(K, v, t) { const A = handOf(K, v <= 1 ? 'loose' : 'half'), B = handOf(K, v <= 1 ? 'half' : 'fist'), k = v <= 1 ? v : Math.min(1, v - 1); for (let i = 0; i < 20; i++) t[i] = A[i] + (B[i] - A[i]) * k; }
function fgBegin(K) { FG.on[0] = FG.on[1] = false; FOLK.K = K; }
// from gripTo: from shape A to shape B (k), from whatever the hand did to that (w). It opens on the way and closes at the end
function fgTo(K, i, A, B, k, w) {
  if (!K || !A && !B) return; const t = FG.t[i], O = handOf(K, 'open'); if (!FG.on[i]) { fgHold(K, 0.3, t); FG.on[i] = true; } A = handOf(K, A || B); B = handOf(K, B || A); const m = smooth(0.35, 0.8, k), gape = A === B ? 0 : 0.6 * Math.sin(Math.PI * clamp(k, 0, 1)), far = smooth(0.12, 0.55, w), near = smooth(0.7, 0.99, w);
  for (let j = 0; j < 20; j++) { let v = A[j] + (B[j] - A[j]) * m; v += (O[j] - v) * gape; const o = v + (O[j] - v) * 0.6; t[j] += (o + (v - o) * near - t[j]) * far; }
}
function fgSend(p, K, D, o0, lod) {   // from drawFolk: into this person's row
  const S = p.fing || (p.fing = new Float32Array(40)), first = !p.fingOn, e = first ? 1 : 1 - Math.exp(-(FOLK.dt || 0.016) * 16), o = o0 + FG.base * 4; p.fingOn = true;
  for (let i = 0; i < 2; i++) { const t = FG.t[i]; if (!FG.on[i]) fgHold(K, FOLK.hold[i], t); for (let f = 0; f < 5; f++) { const R = K.fr[f]; for (let k = 0; k < 4; k++) { const j = f * 4 + k, q = i * 20 + j; S[q] += (t[j] - S[q]) * e; D[o + q] = S[q] - R[k]; } } }
}
const FG_GLSL = (rows) => `
  void fgBend( inout vec3 p, inout vec3 n, ivec2 at, int h, int a, float w ) { if ( w == 0.0 ) return; vec3 o = texelFetch( uBones, at + ivec2( h, 0 ), 0 ).xyz, x = texelFetch( uBones, at + ivec2( a, 0 ), 0 ).xyz, v = p - o; float c = cos( w ), s = sin( w ); p = o + v * c + cross( x, v ) * s + x * dot( x, v ) * ( 1.0 - c ); n = n * c + cross( x, n ) * s + x * dot( x, n ) * ( 1.0 - c ); }
  void fgHand( inout vec3 p, inout vec3 n, vec3 g, int row ) { int f = int( g.x * 127.0 + 0.5 ) - 1; float t = g.y * 127.0 / 40.0; bool l = p.x > 0.0; vec3 m = vec3( l ? 1.0 : - 1.0, 1.0, 1.0 ); ivec2 at = ivec2( f * 8, ${rows} + int( g.z * 127.0 + 0.5 ) ); vec4 b = texelFetch( uBones, ivec2( ${FG.base} + f + ( l ? 0 : 5 ), row ), 0 ); p *= m; n *= m;
    fgBend( p, n, at, 2, 5, ( f == 0 ? b.y : b.z ) * clamp( t - 2.0, 0.0, 1.0 ) ); fgBend( p, n, at, 1, 4, b.y * clamp( t - 1.0, 0.0, 1.0 ) ); t = min( t, 1.0 ); fgBend( p, n, at, 0, 3, b.x * t ); fgBend( p, n, at, 0, 6, b.w * t ); if ( f == 0 ) fgBend( p, n, at, 0, 7, b.z * t ); p *= m; n *= m; }`;

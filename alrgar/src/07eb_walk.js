// =====================================================================================
// WALKING — one way of moving for everybody, Wade included. A foot that carries stands still on one spot of the ground until it lifts;
// the body travels over it. Length and number of steps follow speed and leg length as on real walkers, and a turn on the spot,
// a start and a stop are made of steps too.
//   walkStep(p, K, dt)   moves the feet of person p along with p.pos and p.yaw. State in p.g: ph (1 = one stride, 0 = left foot lands), v speed, go 0 standing to 1 walking
//   townPose             the townspeople: standing pose and walking pose flow into each other
//   walkLegs             puts hips and legs of the pose in _fR/_fP over those feet
// =====================================================================================
function glide1(T) {   // a smooth line through the keys, never beyond them: 65 values
  const n = T.length, h = [], s = [], m = new Array(n), out = new Float32Array(65); for (let i = 0; i < n - 1; i++) { h[i] = T[i + 1][0] - T[i][0]; s[i] = (T[i + 1][1] - T[i][1]) / h[i]; }
  m[0] = s[0]; m[n - 1] = s[n - 2]; for (let i = 1; i < n - 1; i++) { if (s[i - 1] * s[i] <= 0) m[i] = 0; else { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / s[i - 1] + b / s[i]); } }
  for (let j = 0; j < 65; j++) { const x = T[0][0] + (T[n - 1][0] - T[0][0]) * j / 64; let i = 0; while (i < n - 2 && x > T[i + 1][0]) i++; const t = (x - T[i][0]) / h[i], u = t * t, w = u * t; out[j] = (2 * w - 3 * u + 1) * T[i][1] + (w - 2 * u + t) * h[i] * m[i] + (3 * u - 2 * w) * T[i + 1][1] + (w - u) * h[i] * m[i + 1]; }
  return out;
}
const onLine = (L, x) => { const q = clamp(x, 0, 1) * 64, i = Math.min(63, q | 0); return L[i] + (L[i + 1] - L[i]) * (q - i); };
// how the shoe is pitched, in degrees, heel up counting positive: while it carries (0 lands, 1 leaves) and in the air (0 leaves, 1 lands)
const ROLL = {
  walk: [glide1([[0, -19], [0.07, -9], [0.16, 0], [0.5, 0], [0.66, 6], [0.82, 22], [1, 50]]), glide1([[0, 50], [0.1, 57], [0.25, 45], [0.42, 19], [0.6, -2], [0.8, -15], [1, -19]])],
  run: [glide1([[0, -5], [0.12, 0], [0.4, 0], [0.6, 11], [0.8, 32], [1, 56]]), glide1([[0, 56], [0.16, 76], [0.32, 82], [0.5, 48], [0.7, 7], [0.86, -8], [1, -5]])],
  back: [glide1([[0, 26], [0.2, 0], [0.8, 0], [1, -7]]), glide1([[0, -7], [0.3, 8], [0.7, 24], [1, 26]])],
};
const KICK = glide1([[0, 0], [0.02, 0.01], [0.08, 0.16], [0.19, 0.58], [0.35, 1], [0.52, 0.74], [0.74, 0.2], [0.9, 0.03], [1, 0]]), STEPUP = glide1([[0, 0], [0.02, 0.015], [0.09, 0.24], [0.24, 0.88], [0.4, 1], [0.62, 0.72], [0.82, 0.3], [0.97, 0.02], [1, 0]]);   // how a runner's foot is thrown up behind and comes down in front
const HEELZ = -0.055, TOEZ = 0.15;   // the two edges a shoe rolls over, measured from the ankle
const _G = { n: 2, len: 1.4, duty: 0.6, con: 0.85, xf: 0.35, run: 0, spr: 0, lift: 0.03 };
function gaitAt(v, L, age = 0) {   // the stride of somebody with legs of L metres at v metres a second
  const l = L / 0.87, R = smooth(2.1, 2.75, v), G = _G; G.run = R; G.spr = smooth(3.2, 4.8, v); G.n = lerp(Math.max(0.95, 1.68 * Math.sqrt(v)) * Math.pow(l, -0.75) * (1 + 0.12 * age), (2.6 + 0.1 * v) / Math.sqrt(l), R); G.len = Math.max(0.3 * l, 2 * v / G.n);
  G.con = Math.min(lerp(G.len * (0.66 - 0.05 * v + 0.03 * age), (0.55 + 0.04 * v) * l, R), G.len * 0.72); G.duty = G.con / G.len; G.xf = G.con * lerp(0.375, 0.29, R); G.lift = lerp(0.022 + 0.008 * v, 0.115 + 0.1 * G.spr, R) * l; return G;
}
const FOLKAGE = { granny: 1, oldman: 0.7, elder: 0.35, gus: 0.45 };   // shorter steps, both feet longer on the ground
const PACEOF = { granny: 0.62, oldman: 0.72, elder: 0.86, lady: 0.94, kid: 0.9 };
const legOf = (K) => { const B = heroBones(K); return B.a + B.b; };
const swingEase = (w, m) => { const u = w * w, c = u * w; return (c - 2 * u + w) * m + 3 * u - 2 * c; };   // from one spot to the next: off with a little speed, down with none
function treadAt(x, z, y) {   // the stair under this point, if any
  for (const r of atPlace(RAMPS, x, z)) { const q = r.stair; if (!q || !inObb(r, x, z)) continue; const d = (x - q.ox) * q.s + (z - q.oz) * q.c - q.z0; if (d < 0 || Math.abs(r.f(x, z) - y) > 0.7) continue; _td.i = Math.min(q.n - 1, Math.floor(d / q.run)); _td.off = (_td.i + 0.5) * q.run - d; _td.y = q.y - _td.i * q.dr; _td.q = q; return _td; } return null;
}
const _td = { i: 0, off: 0, y: 0, q: null };
function shoeLevel(x, z, s, c, y) {   // does the whole shoe stand on one level here? Heel, toes and both edges of the ball; a curb between them says no. y: about how high he stands
  const h = groundHeight(x, z, y); for (let k = 0; k < 4; k++) { const f = k === 0 ? 0.165 : k === 1 ? -0.085 : 0.08, o = k < 2 ? 0 : k === 2 ? 0.045 : -0.045, t = groundHeight(x + s * f + c * o, z + c * f - s * o, y); if (Math.abs(t - h) > 0.062) return false; } return true;
}
const SHOEBY = [[-0.04, 0], [0.04, 0], [0, 0.04], [0, -0.03], [-0.08, 0], [0.08, 0], [0, 0.08], [-0.12, 0], [0.12, 0], [0, 0.12], [-0.08, 0.06], [0.08, 0.06], [0, -0.06], [-0.16, 0], [0.16, 0], [0, 0.16], [-0.2, 0], [0, 0.2]];   // where else to set it down, nearest first: ahead (or behind), and outward
function walkGround(g, i, x, z, a, y) {   // the ground under a foot, and how it slopes along the shoe
  const s = Math.sin(a), c = Math.cos(a), td = treadAt(x + s * 0.05, z + c * 0.05, y); if (td) { const bx = td.q.s * td.off, bz = td.q.c * td.off; g.tx[i] += bx - g.bx[i]; g.tz[i] += bz - g.bz[i]; g.bx[i] = bx; g.bz[i] = bz; g.ty[i] = td.y; g.ts[i] = 0; return; }   // the shoe goes on the middle of a tread
  let bx = 0, bz = 0; g.half[i] = 0; if (!shoeLevel(x, z, s, c, y + 0.35)) { let n = -1; if ((g.bx[i] || g.bz[i]) && shoeLevel(x + g.bx[i], z + g.bz[i], s, c, y + 0.35)) { bx = g.bx[i]; bz = g.bz[i]; } else { const e = i ? -1 : 1; for (n = 0; n < SHOEBY.length; n++) { const f = SHOEBY[n][0], o = SHOEBY[n][1] * e; bx = s * f + c * o; bz = c * f - s * o; if (shoeLevel(x + bx, z + bz, s, c, y + 0.35)) break; } if (n === SHOEBY.length) { bx = bz = 0; g.half[i] = 1; } } }   // half on a curb, half beside it: a little shorter, longer or wider, and the whole shoe stands on one level
  g.tx[i] += bx - g.bx[i]; g.tz[i] += bz - g.bz[i]; g.bx[i] = bx; g.bz[i] = bz; x += bx; z += bz; const h = groundHeight(x, z, y + 0.35); g.ty[i] = Math.abs(h - y) < 0.6 ? h : y; const f = groundHeight(x + s * 0.13, z + c * 0.13, h + 0.12), b = groundHeight(x - s * 0.07, z - c * 0.07, h + 0.12); g.ts[i] = Math.abs(f - b) < 0.09 ? Math.atan2(f - b, 0.2) : 0;
}
function restSpot(p, K, i, yaw, S, out) {   // where this foot stands when he stands
  const J = K.J, s = i ? -1 : 1, free = clamp(-(p.shift || 0) * s, 0, 1), X = s * (Math.abs(J[39]) + 0.012 + 0.028 * free) * S, Z = (J[41] + 0.05 * free) * S, c = Math.cos(yaw), n = Math.sin(yaw); out[0] = p.pos.x + c * X + n * Z; out[1] = p.pos.z - n * X + c * Z; out[2] = yaw + (0.06 + 0.13 * free) * s; return out;
}
const _rs = [0, 0, 0], _halt = { pos: null, shift: 0 };
function haltRun(p, K, s, ux, uz) {   // how far on (that way) he comes to stand: at least s, over the foot that is in the air or the one in front
  const g = p.g, r = (K.J[41] || 0) * p.scale * (p.kscale || 1), at = (x, z) => (x - p.pos.x) * ux + (z - p.pos.z) * uz - r; for (let i = 0; i < 2; i++) { const c = at(g.x[i], g.z[i]); s = Math.max(s, g.pl[i] ? c : Math.max(c + 0.05, clamp(at(g.tx[i], g.tz[i]) * 0.9, 0, 0.55))); } return Math.min(s, 0.75);
}
function walkStep(p, K, dt) {   // p.lame: his right leg hurts, so he is off it sooner
  const S = p.scale * (p.kscale || 1), J = K.J, L = legOf(K) * S, HF = p.lame ? 0.44 : 0.5, now = U.time.value, x = p.pos.x, z = p.pos.z, y = p.pos.y, age = p.age ?? (FOLKAGE[p.kind] || 0); let g = p.g;
  const gone = g ? Math.hypot(x - g.px, z - g.pz) : 0; if (g && g.now === now && gone < 1e-4 && Math.abs(wrapA(p.yaw - g.yaw)) < 1e-4) return g;
  if (!g || now - g.now > 0.35 || now < g.now || gone > 0.5 + 9 * dt) return walkPlace(p, K, S, L, age); g.now = now; if (dt <= 0) return g;
  // ---- how he really moves, whatever moved him
  const halt = p.halt && Math.abs(p.halt.x - x) + Math.abs(p.halt.z - z) < 1.3 ? p.halt : null, e = 1 - Math.exp(-dt * 15); g.vx += ((x - g.px) / dt - g.vx) * e; g.vz += ((z - g.pz) / dt - g.vz) * e; g.v = Math.hypot(g.vx, g.vz); g.yr += (wrapA(p.yaw - g.yaw) / dt - g.yr) * e; if (gone > 1e-3) g.gr += (clamp((y - g.py) / gone, -1, 1) - g.gr) * (1 - Math.exp(-dt * 9)); else if (!g.on) g.gr *= 1 - Math.min(1, dt * 4); g.py = y; g.px = x; g.pz = z; g.yaw = p.yaw;
  const v = g.v, G = gaitAt(v, L, age), was = g.on; g.r1 += (G.run - g.r1) * (1 - Math.exp(-dt * 13)); if (Math.abs(G.run - g.r1) > 0.002) G.run = g.r1; g.on = !halt && v > (was ? 0.1 : 0.17); let rp = p, hy = p.yaw; if (halt) { if (halt.yaw !== undefined) hy += clamp(wrapA(halt.yaw - hy), -0.8, 0.8); _halt.pos = halt; _halt.shift = p.shift; rp = _halt; if (was) for (let i = 0; i < 2; i++) if (!g.pl[i]) { g.dur = clamp(1 / g.wv[i], 0.28, 0.5); g.keep = g.w[i] > 0.4 ? i : -1; } }   /* p.halt: where he will come to rest. The feet go straight there, while the body is still on its way; one that has nearly landed (g.keep) lands where it was going */ const ux = v > 0.02 ? g.vx / v : Math.sin(p.yaw), uz = v > 0.02 ? g.vz / v : Math.cos(p.yaw), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), sd = ux * cy - uz * sy, fd = ux * sy + uz * cy; const side = (1 - G.run) * smooth(0.3, 0.95, Math.abs(sd)) * Math.sign(sd); if (side) { const k = Math.abs(side); G.len = lerp(G.len, Math.min(G.len, 0.58 * L / 0.87), k); G.con = lerp(G.con, 0.62 * G.len, k); G.duty = G.con / G.len; G.xf = lerp(G.xf, 0.5 * G.con, k); }   // sideways: short quick steps, one foot leads and the other closes up, never crossing
  const steep = g.st = smooth(0.24, 0.58, Math.abs(g.gr)); if (steep) { const k = 1 - 0.3 * steep; G.len *= k; G.con *= k; G.xf *= k; }   // on stairs: short steps
  g.dt = dt; g.go += (smooth(0.08, 0.75, v) - g.go) * (1 - Math.exp(-dt * (v > g.lv ? 9 : 6))); g.lv = v; g.run = G.run; g.spr = G.spr; g.sd = sd; g.fd = fd; g.duty = G.duty; g.xf = G.xf / S; g.con = G.con / S;
  if (g.on && !was) { let k = -1; for (let i = 0; i < 2; i++) if (!g.pl[i]) k = i; let f = G.duty; if (k >= 0) f += g.w[k] * (1 - G.duty); else { const b0 = (g.x[0] - x) * ux + (g.z[0] - z) * uz, b1 = (g.x[1] - x) * ux + (g.z[1] - z) * uz; k = Math.abs(b0 - b1) > 0.03 ? (b0 < b1 ? 0 : 1) : g.last ? 0 : 1; } const ph = f - k * HF; g.ph = Math.ceil(g.ph - ph) + ph; }   // off with the foot that is behind
  if (fd < -0.2 && !G.run) { const k = smooth(0.2, 0.8, -fd); G.len *= 1 - 0.2 * k; G.con *= 1 - 0.2 * k; G.xf = lerp(G.xf, 0.5 * G.con, k); g.con = G.con / S; g.xf = G.xf / S; }
  if (g.on) { g.ph += gone / G.len; if (g.pl[0] && g.pl[1] && was) for (let i = 0; i < 2; i++) { let f = g.ph + i * HF; f -= Math.floor(f); if (f < 0.5 * G.duty || f >= G.duty) continue; const s = (i ? -1 : 1) * Math.abs(J[33]) * S, d = Math.hypot(g.x[i] - x - cy * s - sy * J[35] * S, g.z[i] - z + sy * s - cy * J[35] * S); if (d > Math.max(G.con - G.xf, 0.26 * L) + 0.09 * L) { g.ph += G.duty - f + 1e-4; break; } } }   // left behind in a sudden stop or turn: it lifts early
  g.calm = !g.on && g.pl[0] && g.pl[1] ? (g.calm || 0) + dt : 0;   // both feet down for a while: he does not shuffle again for a few centimetres
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, o = 1 - i; let f = 0, leave = false, land = false;
    if (g.on) { f = g.ph + i * HF; f -= Math.floor(f); if (f < G.duty) { if (!g.pl[i]) { if (g.w[i] < 0.95 && (g.w[i] > 0.5 || f < 0.5 * G.duty)) g.w[i] = Math.min(1, g.w[i] + dt * 6); land = g.w[i] >= 0.95; } } else { leave = g.pl[i]; const w = leave ? 0 : g.w[i], even = v / Math.max(0.1, G.len * (1 - G.duty)); if (leave) g.wv[i] = clamp(even, 1.4, 4.6); g.wv[i] += (clamp((clamp((f - G.duty) / (1 - G.duty), w, 1) - w) / dt, Math.min(even, 1.4), 4.6) - g.wv[i]) * (1 - Math.exp(-dt * 22)); g.w[i] = Math.min(1, w + dt * g.wv[i]); } }   // a foot in the air keeps moving: it neither waits nor shoots forward when the stride changes under it
    else if (!g.pl[i]) { g.w[i] = Math.min(1, g.w[i] + dt / g.dur); land = g.w[i] >= 1; }
    else if (g.pl[o]) { restSpot(rp, K, i, hy, S, _rs); const d = Math.hypot(_rs[0] - g.x[i], _rs[1] - g.z[i]), a = Math.abs(wrapA(_rs[2] - g.a[i])); restSpot(rp, K, o, hy, S, _rs); const d2 = Math.hypot(_rs[0] - g.x[o], _rs[1] - g.z[o]) + 0.2 * Math.abs(wrapA(_rs[2] - g.a[o])); if ((d > (g.calm > 0.35 ? 0.13 : 0.075) * S || a > 0.38) && d + 0.2 * a >= d2 && (d > 0.27 * S || a > 0.38 || g.half[i] || (restSpot(rp, K, i, hy, S, _rs), shoeLevel(_rs[0], _rs[1], Math.sin(_rs[2]), Math.cos(_rs[2]), y + 0.35)))) {   /* beside a curb a foot may stand a little off: it stands well, and stays */ leave = true; g.w[i] = 0; g.dur = halt && v > 0.3 ? clamp(0.3 + 0.24 * d, 0.34, 0.48) : lerp(0.44, 0.24, clamp(Math.abs(g.yr) / 6 + (d > 0.4 ? 0.3 : 0), 0, 1)); } }
    if (leave) { g.pl[i] = false; g.fx[i] = g.x[i]; g.fz[i] = g.z[i]; g.fy[i] = g.y[i]; g.fa[i] = g.a[i]; g.fs[i] = g.s[i]; g.ty[i] = g.y[i]; g.seen[i] = 0; g.tl[i] = g.on && was ? 9 : 0; }
    if (!g.pl[i]) {   // ---- through the air, to where the body will need it
      g.tl[i] += dt; const soft = g.ev[i] = land || g.tl[i] > 0.17 ? 1 : smooth(0, 0.17, g.tl[i]) ** 1.5;   // off a straight leg the first moments go gently: a centimetre at the foot is seven at the knee
      const w = land ? 1 : g.w[i]; let tx, tz, ta;
      if (g.on) { const rem = (1 - w) * (1 - G.duty) * G.len / Math.max(v, 0.1), yw = p.yaw + clamp(g.yr * rem, -0.8, 0.8), c = Math.cos(yw), n = Math.sin(yw), X = s * lerp(lerp(Math.abs(J[39]) + 0.01, Math.abs(J[39]) * lerp(0.74, 0.4, G.run), g.go), Math.abs(J[39]) + 0.012, Math.abs(sd)) * S, Z = J[35] * S, D = G.xf + 0.03 * side * s * L; tx = x + g.vx * rem + c * X + n * Z + ux * D; tz = z + g.vz * rem - n * X + c * Z + uz * D; ta = yw + 0.06 * s; }
      else { restSpot(rp, K, i, hy === p.yaw ? hy + clamp(g.yr * 0.22, -0.45, 0.45) : hy, S, _rs); tx = _rs[0]; tz = _rs[1]; ta = _rs[2]; if (g.keep === i && halt) { tx = g.tx[i] - g.bx[i]; tz = g.tz[i] - g.bz[i]; ta = g.ta[i]; } }
      if (leave) g.bx[i] = g.bz[i] = g.cx[i] = g.cz[i] = 0; else { tx += g.bx[i]; tz += g.bz[i]; } if (leave) { g.tx[i] = tx; g.tz[i] = tz; g.ta[i] = g.a[i] + wrapA(ta - g.a[i]); } else { const k = 1 - Math.exp(-dt * 20); g.tx[i] += (tx - g.tx[i]) * k; g.tz[i] += (tz - g.tz[i]) * k; g.ta[i] += wrapA(ta - g.ta[i]) * k; }
      if (land || w > g.seen[i]) { walkGround(g, i, g.tx[i] - g.bx[i], g.tz[i] - g.bz[i], g.ta[i], y); g.seen[i] = w + 0.34; }
      if (w < 0.3) { g.cx[i] = g.bx[i]; g.cz[i] = g.bz[i]; g.gy[i] = g.ty[i]; } else { const X = g.bx[i] - g.cx[i], Z = g.bz[i] - g.cz[i], Y = g.ty[i] - g.gy[i], d = Math.hypot(X, Z), k = Math.min(1, 3.6 * dt / Math.max(d, 1e-6)); g.cx[i] += X * k; g.cz[i] += Z * k; g.gy[i] += clamp(Y, -2.6 * dt, 2.6 * dt); if (land && (d * (1 - k) > 0.004 || Math.abs(g.ty[i] - g.gy[i]) > 0.004)) { land = false; g.w[i] = Math.min(g.w[i], 0.999); if (!g.on) g.w[i] = 0.99; } }   // the place changes when the foot is nearly there: it gets there a moment later, and does not jump
      const E = swingEase(Math.min(1, w / lerp(0.97, 0.92, g.on ? G.run : 0)), g.on ? lerp(0.17, 0.12, G.run) : 0.12) * soft, up = g.gy[i] > g.fy[i]; g.x[i] = g.fx[i] + (g.tx[i] - g.bx[i] + g.cx[i] - g.fx[i]) * E; g.z[i] = g.fz[i] + (g.tz[i] - g.bz[i] + g.cz[i] - g.fz[i]) * E; g.a[i] = g.fa[i] + (g.ta[i] - g.fa[i]) * smooth(0, 0.9, w); g.y[i] = lerp(g.fy[i], g.gy[i], up ? smooth(0, 0.38, w) : smooth(0.3, 1, w)); g.s[i] = lerp(g.fs[i], g.ts[i], w); let o = 0; if (Math.abs(g.gy[i] - g.fy[i]) > 0.04) { const t = 0.12 * S; for (let e = 0; e < 3; e++) { const q = e === 0 ? -0.5 : e === 1 ? 1 : 1.9, h = groundHeight(g.x[i] + Math.sin(g.a[i]) * t * q, g.z[i] + Math.cos(g.a[i]) * t * q, y + 0.35); if (h > g.y[i] && h < g.y[i] + 0.4) o = Math.max(o, (h - g.y[i]) * smooth(0, 0.2, w) * (1 - smooth(0.6, 1, w))); } } if (leave) g.ov[i] = 0; g.ov[i] += clamp(o - g.ov[i], -2.4 * dt, 3 * dt); g.y[i] += g.ov[i];   // over the edge of a curb, not through it
      g.l[i] = lerp(onLine(STEPUP, w), onLine(KICK, w), g.on ? G.run : 0) * (g.on ? G.lift / S : 0.035) + (up ? 0.3 * (g.ty[i] - g.fy[i]) * Math.sin(Math.PI * w) : 0);
      g.l[i] *= soft; if (land) { if (g.keep === i) g.keep = -1; g.pl[i] = true; g.l[i] = 0; g.last = i; g.lands++; }
    }
    if (g.pl[i]) {   // ---- it carries: only a sharp turn or a push drags it along
      const lim = 0.62, da = wrapA(g.a[i] - p.yaw); if (Math.abs(da) > lim) g.a[i] = p.yaw + Math.sign(da) * lim; const hx = x + cy * s * Math.abs(J[33]) * S + sy * J[35] * S, hz = z - sy * s * Math.abs(J[33]) * S + cy * J[35] * S, ex = g.x[i] - hx, ez = g.z[i] - hz, d = Math.hypot(ex, ez), far = 0.65 * L; g.st2[i] = smooth(0.5, 0.64, d / L); if (d > far) { g.x[i] = hx + ex / d * far; g.z[i] = hz + ez / d * far; }
    }
    // ---- the shoe rolls from heel to toe
    g.tf[i] = g.on && g.pl[i] ? Math.min(1, f / G.duty) : 0; let q = 0; if (g.on) { const k = g.pl[i] ? 0 : 1, t = k ? g.w[i] : f / G.duty, A = clamp(0.42 + 0.42 * v, 0.45, 1.12), B = smooth(0.25, -0.25, fd); q = lerp(lerp(onLine(ROLL.walk[k], t) * A, onLine(ROLL.run[k], t) * (0.86 + 0.14 * G.spr), G.run) * lerp(0.45, 1, Math.abs(fd)), onLine(ROLL.back[k], t) * A, B); } if (steep && g.on) { if (q < 0) q *= 1 - steep; if (g.gr < 0) q += 17 * steep * (g.pl[i] ? 1 - smooth(0, 0.22, f / G.duty) : smooth(0.55, 1, g.w[i])); } else if (!g.on && !g.pl[i]) { const k = smooth(0.4, 1.3, v) * Math.max(0, fd); q = lerp(24, 46, k) * Math.sin(Math.PI * Math.min(1, g.w[i] * 1.5)) * (g.w[i] < 0.667 ? 1 : 0) - 13 * k * smooth(0.6, 0.95, g.w[i]); }
    else if (!g.on && v > 0.1) { const b = ((x - g.x[i]) * ux + (z - g.z[i]) * uz) / L * (0.7 + 0.3 * Math.max(0, fd)); g.tf[i] = 0.5 + 0.5 * smooth(0.1, 0.4, b); q = 32 * smooth(0.12, 0.46, b); }   // coming to a stop he still rolls off the foot behind him: flat on the ground it would pull his hips down
    if (g.pl[i]) q = Math.max(q, 34 * g.st2[i]);   // the far foot comes up on its toes, or the hips would sink after it
    g.q[i] += (q * DEG - g.q[i]) * (1 - Math.exp(-dt * (20 + 11 * v))) * (g.pl[i] ? 1 : g.ev[i]);
  }
  if (!g.pl[0] && !g.pl[1] && !g.on) { const i = g.w[0] > g.w[1] ? 0 : 1; g.w[i] = Math.max(g.w[i], 0.99); }
  const low = (i) => g.pl[i] ? g.y[i] : g.gy[i] < y - 0.03 && g.seen[i] > 0 ? lerp(y, g.gy[i], smooth(0.2, 0.92, g.w[i])) : 1e9, dip = Math.min(low(0), low(1)), dy =   // on the way down to a lower step the hips go along with the foot, not after it
    dip < 1e8 ? clamp((dip - y) / S, -0.4, 0.05) : g.drop; { const w = 19, e = Math.exp(-w * dt), t = Math.min(0, dy), o = g.drop - t, j = (g.vd + w * o) * dt; g.vd = (g.vd - w * j) * e; g.drop = t + (o + j) * e; } return g;
}
function walkPlace(p, K, S, L, age) {   // seen for the first time, or put somewhere else: both feet where they belong at this moment of the stride
  const old = p.g, n2 = () => [0, 0], g = p.g = old || { x: n2(), z: n2(), y: n2(), a: n2(), s: n2(), l: n2(), q: n2(), w: [1, 1], pl: [true, true], fx: n2(), fz: n2(), fy: n2(), fa: n2(), fs: n2(), tx: n2(), tz: n2(), ty: n2(), ta: n2(), ts: n2(), seen: n2(), bx: n2(), bz: n2(), cx: n2(), cz: n2(), gy: n2(), ov: n2(), half: n2(), wv: [2.5, 2.5], st2: n2(), tl: [9, 9], ev: [1, 1], tf: n2(), xq: n2(), ph: Math.floor((p.phase || 0) * 97) % 16 / 16, last: 0, lands: 0, dur: 0.4 };
  const v = p.v || 0, J = K.J, HF = p.lame ? 0.44 : 0.5, G = gaitAt(v, L, age), ux = Math.sin(p.yaw), uz = Math.cos(p.yaw), cy = uz, sy = ux; Object.assign(g, { px: p.pos.x, pz: p.pos.z, yaw: p.yaw, yr: 0, vx: ux * v, vz: uz * v, v, lv: v, r1: G.run, py: p.pos.y, gr: 0, st: 0, on: v > 0.17, go: smooth(0.08, 0.75, v), run: G.run, spr: G.spr, sd: 0, fd: 1, down: 0, dv: 0, vd: 0, dt: 0, duty: G.duty, xf: G.xf / S, con: G.con / S, drop: 0, now: U.time.value });
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; g.l[i] = g.q[i] = g.xq[i] = 0; g.seen[i] = g.bx[i] = g.bz[i] = g.cx[i] = g.cz[i] = 0; g.w[i] = 0; g.pl[i] = true; if (!g.on) { restSpot(p, K, i, p.yaw, S, _rs); g.x[i] = _rs[0]; g.z[i] = _rs[1]; g.a[i] = _rs[2]; }
    else { let f = g.ph + i * HF; f -= Math.floor(f); const X = s * Math.abs(J[39]) * lerp(0.74, 0.4, G.run) * S, at = (d) => { const Z = J[35] * S + d; return [p.pos.x + cy * X + sy * Z, p.pos.z - sy * X + cy * Z]; }; g.a[i] = p.yaw + 0.06 * s; if (f < G.duty) [g.x[i], g.z[i]] = at(G.xf - f / G.duty * G.con); else { const w = (f - G.duty) / (1 - G.duty), D = G.xf + (1 - w) * (1 - G.duty) * G.len; g.pl[i] = false; g.w[i] = w; [g.tx[i], g.tz[i]] = at(D); [g.fx[i], g.fz[i]] = at(D - G.len); g.fa[i] = g.ta[i] = g.a[i]; const E = swingEase(w, 0.48); g.x[i] = lerp(g.fx[i], g.tx[i], E); g.z[i] = lerp(g.fz[i], g.tz[i], E); } }
    walkGround(g, i, g.x[i], g.z[i], g.a[i], p.pos.y); if (g.pl[i]) { g.x[i] += g.bx[i]; g.z[i] += g.bz[i]; } g.cx[i] = g.bx[i]; g.cz[i] = g.bz[i]; g.gy[i] = g.y[i] = g.fy[i] = g.ty[i]; g.s[i] = g.fs[i] = g.ts[i]; }
  return g;
}
// ---------------------------------------------------------------- how high somebody stands. A slope is followed as it comes; a step (a curb, a doorstep) lifts or lowers the body like a weight, never in one go
function walkRise(p, gy, y, went, dt) {   // p.rise = { g: the ground last time, f: followed, o: how far still to go, v: how fast, y: where he was put }
  let R = p.rise; if (!R || Math.abs(R.y - y) > 0.004 || Math.abs(gy - R.g) > 0.9) R = p.rise = { g: gy, f: y, o: 0, v: 0, y };
  const d = gy - R.g, most = went * 0.75 + 0.012, jump = d - clamp(d, -most, most); R.g = gy; R.f += jump; R.o -= jump; R.f += (gy - R.f) * (1 - Math.exp(-dt * 15));
  const w = 11, e = Math.exp(-w * dt), j = (R.v + w * R.o) * dt; R.v = (R.v - w * j) * e; R.o = (R.o + j) * e; return R.y = R.f + R.o;
}
// ---------------------------------------------------------------- hips over the feet, then the legs
function walkHips(g, K) {   // height of the hips' joint at this moment of the stride, over flat ground
  const J = K.J, B = heroBones(K), L = B.a + B.b, st = J[34] - 0.012, lo = K.ankle * 1.1 + Math.sqrt(Math.max(0.2, (L * 0.991) ** 2 - (g.xf - 0.03) ** 2)), hi = Math.min(st, lo + 0.056), walk = (lo + hi) / 2 - (hi - lo) / 2 * Math.cos((g.ph - 0.035) * 12.566), l = L / 0.87, run = K.ankle + 0.93 * L - (0.034 - 0.006 * g.spr) * l * Math.cos((g.ph - g.duty / 2) * 12.566);
  return lerp(walk, run, g.run) + B.up;
}
const _wl = [[0, 0, 0], [0, 0, 0]];
function preSwing(p, K, g, L, S, cy, sy) {   // the knee of the leg behind is already bent when its toes leave the ground: the heel comes up as far as that takes (g.xq, on top of the roll)
  const W = (1 - g.run) * (1 - (g.st || 0)) * (g.on ? smooth(0.3, 0.8, g.fd) : 1) * g.go, Q = _fP, dt = g.dt;
  for (let i = 0; i < 2; i++) { const w = W * smooth(0.5, 1, g.tf[i]), q0 = g.q[i]; let q = q0; if (g.pl[i] && w > 0.004 && q0 > 0.02) { const a = i ? 14 : 11, cap = L * lerp(1, 0.956, w), dx = (g.x[i] - p.pos.x) / S, dz = (g.z[i] - p.pos.z) / S, h = wrapA(g.a[i] - p.yaw), X0 = dx * cy - dz * sy - Q[a * 3], Y0 = (g.y[i] - p.pos.y) / S - Q[a * 3 + 1], Z0 = dx * sy + dz * cy - Q[a * 3 + 2], sh = Math.sin(h), ch = Math.cos(h);
      for (let n = 0; n < 5; n++) { const c = Math.cos(q), s = Math.sin(q), off = TOEZ + K.ankle * s - TOEZ * c, X = X0 + off * sh, Y = Y0 + K.ankle * c + TOEZ * s, Z = Z0 + off * ch, d = Math.hypot(X, Y, Z); if (d <= cap + 1e-4) break; const o = K.ankle * c + TOEZ * s, dd = (X * o * sh + Y * (TOEZ * c - K.ankle * s) + Z * o * ch) / d; if (dd > -0.02) break; q = Math.min(Math.max(q0, 1.08), q + Math.min(0.2, (cap - d) / dd)); } }
    g.xq[i] += clamp(q - q0 - g.xq[i], -5 * dt, 7 * dt); }
}
function walkLegs(p, K, g) {   // the body is posed and stands at _fP[0..2]; the feet say where the legs go, and pull the hips down if they cannot reach
  const J = K.J, S = p.scale * (p.kscale || 1), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), L = legOf(K), Q = _fP; let down = 0; preSwing(p, K, g, L, S, cy, sy);
  for (let i = 0; i < 2; i++) { const dx = (g.x[i] - p.pos.x) / S, dz = (g.z[i] - p.pos.z) / S, h = wrapA(g.a[i] - p.yaw), q = g.q[i] + g.xq[i], c = Math.cos(q), n = Math.sin(q), e = q > 0 ? TOEZ : HEELZ, off = e + K.ankle * n - e * c, T = _wl[i], a = i ? 14 : 11; T[0] = dx * cy - dz * sy + off * Math.sin(h); T[1] = (g.y[i] - p.pos.y) / S + g.l[i] + K.ankle * c + e * n; T[2] = dx * sy + dz * cy + off * Math.cos(h);
    const hold = g.pl[i] ? 1 : smooth(0.75, 1, g.w[i]); if (!g.pl[i]) {   // a foot in the air never pulls its knee quite straight: the last few centimetres come softer and softer
      const X = T[0] - Q[a * 3], Y = T[1] - Q[a * 3 + 1], Z = T[2] - Q[a * 3 + 2], d = Math.hypot(X, Y, Z), A = L * 0.93, m = L * 0.05; if (d > A) { const k = lerp(1, (A + m * (1 - Math.exp((A - d) / m))) / d, smooth(0, 0.1, g.w[i]) * g.ev[i] * (1 - smooth(0.88, 1, g.w[i]))); T[0] = Q[a * 3] + X * k; T[1] = Q[a * 3 + 1] + Y * k; T[2] = Q[a * 3 + 2] + Z * k; } }
    if (hold > 0) { const ex = T[0] - Q[a * 3], ez = T[2] - Q[a * 3 + 2], top = T[1] + Math.sqrt(Math.max(0.12, (L * 0.9955) ** 2 - ex * ex - ez * ez)); down = Math.max(down, (Q[a * 3 + 1] - top) * hold); } }
  { const w = down > g.down ? 30 : 11, e = Math.exp(-w * g.dt), o = g.down - down, j = (g.dv + w * o) * g.dt; g.dv = (g.dv - w * j) * e; g.down = Math.max(0, down + (o + j) * e); } g.dt = 0; down = Math.min(g.down, 0.34); if (down > 1e-4) for (let b = 0; b < 17; b++) Q[b * 3 + 1] -= down;   // down fast, up again gently
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, a = i ? 14 : 11, b = a + 2, T = _wl[i], h = wrapA(g.a[i] - p.yaw); fIK(J, a, T[0], T[1], T[2], Math.sin(h * 0.75) + 0.09 * s * (1 - g.run), 0.08, Math.cos(h * 0.75)); fRot(b, g.q[i] + g.xq[i] - g.s[i], h, 0); for (let n = 0; n < 9; n++) _fR[b * 9 + n] = _fL[b * 9 + n]; }
}
// ---------------------------------------------------------------- two poses flow into each other
const _pA = new Float32Array(99), _hA = [0, 0, 0];
function poseKeep() { for (let i = 0; i < 99; i++) _pA[i] = _fR[i]; _hA[0] = _fP[0]; _hA[1] = _fP[1]; _hA[2] = _fP[2]; }
function poseMix(J, k) {   // from the kept pose (0) to the one in _fR (1): body and arms; the joints follow
  const R = _fR, Q = _fP, A = _pA; for (let b = 0; b < 11; b++) { const o = b * 9; let x0 = lerp(A[o], R[o], k), x1 = lerp(A[o + 3], R[o + 3], k), x2 = lerp(A[o + 6], R[o + 6], k), y0 = lerp(A[o + 1], R[o + 1], k), y1 = lerp(A[o + 4], R[o + 4], k), y2 = lerp(A[o + 7], R[o + 7], k), l = 1 / (Math.hypot(y0, y1, y2) || 1); y0 *= l; y1 *= l; y2 *= l; const d = x0 * y0 + x1 * y1 + x2 * y2; x0 -= d * y0; x1 -= d * y1; x2 -= d * y2; l = 1 / (Math.hypot(x0, x1, x2) || 1); x0 *= l; x1 *= l; x2 *= l;
    R[o] = x0; R[o + 3] = x1; R[o + 6] = x2; R[o + 1] = y0; R[o + 4] = y1; R[o + 7] = y2; R[o + 2] = x1 * y2 - x2 * y1; R[o + 5] = x2 * y0 - x0 * y2; R[o + 8] = x0 * y1 - x1 * y0; }
  for (let i = 0; i < 3; i++) Q[i] = lerp(_hA[i], Q[i], k); for (let b = 1; b < 15; b++) { if (b > 11 && b < 14) continue; const a = FPAR[b] * 9, q = FPAR[b] * 3, dx = J[b * 3] - J[q], dy = J[b * 3 + 1] - J[q + 1], dz = J[b * 3 + 2] - J[q + 2]; for (let i = 0; i < 3; i++) Q[b * 3 + i] = Q[q + i] + R[a + i * 3] * dx + R[a + i * 3 + 1] * dy + R[a + i * 3 + 2] * dz; }
}
const leadHand = (K, at) => { const A = tubeAt(K, 1, at, [0.12, -0.25, 0.96], [0, -0.86, 0.5], 'thin'); gripTo(K.J, 1, A, A, 1, 1, 0.4, -0.2, -1); };   // the loop of the dog's lead in his fist
function strollPose(p, K, t, g) {   // the upper body of somebody walking or jogging, and the hips
  const J = K.J, u = K.h / 1.75, G = K.girth, ph = g.ph * 6.2832, c = Math.cos(ph), s1 = Math.sin(ph), R = g.run, age = FOLKAGE[p.kind] || 0, A = clamp(0.3 + 0.5 * g.v, 0.35, 1.15) * (1 - 0.35 * age), k = p.seedA || 0, look = p.look || 0, carry = 1, own = 0.85 + 0.3 * ((k * 7.7) % 1), b = Math.sin(t * 1.25 + k * 20) * 0.012;
  if (MOVES.on) {   // recorded walkers above the hips: 07ee_moves.js
    fRot(0, 0.015 + 0.05 * R + 0.02 * age, 0, 0); fRot(1, 0.015 + 0.035 * age, 0, 0); fRot(2, 0.02 + 0.06 * R + 0.045 * age + b, 0, 0); fRot(3, -0.02 - 0.05 * age, look * 0.2, 0); fRot(4, -0.03 - 0.07 * R - 0.06 * age, look * 0.5 + Math.sin(t * 0.37 + k * 9) * 0.13, 0); for (let q = 5; q < 17; q++) fRot(q, 0, 0, 0, true);
    moveStride(movePhase(p, g, FOLK.dt || 0), g.v * own * (1 - 0.3 * age) * 0.87 / (legOf(K) * (p.scale || 1) * (p.kscale || 1)), R); fSolve(J, clamp(MOVES.h[0] * K.leg, -0.035, 0.035), walkHips(g, K) + g.drop, J[2]); moveOn(K);
    if (p.dogRef) { leadHand(K, fOn(J, 0, K.shape.hip + 0.1, J[1], G.hipZ + 0.2).slice()); } return; }
  fRot(0, lerp(0.02, 0.08, R) + 0.02 * age, -0.085 * A * c, 0.032 * A * s1); fRot(1, 0.015 + 0.035 * age, 0.07 * A * c, -0.03 * A * s1); fRot(2, lerp(0.025, 0.08, R) + 0.045 * age + b, 0.12 * A * c * own, -0.018 * A * s1); fRot(3, -0.02 - 0.05 * age, -0.05 * A * c + look * 0.2, 0); fRot(4, lerp(-0.04, -0.1, R) - 0.06 * age + 0.012 * Math.cos(ph * 2 + 0.6), -0.05 * A * c + look * 0.5 + Math.sin(t * 0.37 + k * 9) * 0.13, 0);
  for (const s of [1, -1]) { const L = s > 0, lag = Math.cos(ph + (L ? 0 : Math.PI) - 0.25), sw = Math.cos(ph + (L ? 0 : Math.PI)); fRot(L ? 5 : 8, (lerp(0.29, 0.5, R) * A * sw * own + 0.05) * carry + 0.02, -0.12 * s, (-0.045 - 0.03 * R) * s, true); fRot(L ? 6 : 9, lerp(-0.24 - 0.27 * A * (0.5 - 0.5 * lag), -1.55 + 0.16 * lag, R), -0.16 * s, 0, true); fRot(L ? 7 : 10, -0.05 + 0.06 * A * lag, 0, 0, true); for (const q of L ? [11, 12, 13] : [14, 15, 16]) fRot(q, 0, 0, 0, true); }
  fSolve(J, 0.02 * A * Math.sin(ph) * (1 - 0.5 * R), walkHips(g, K) + g.drop, J[2]);
  if (p.dogRef) { leadHand(K, fOn(J, 0, G.hipX * 1.25, J[1], G.hipZ + 0.22).slice()); }
}
function townPose(p, K, t) {
  if (p.mode === 'sit' || !(p.path || p.dg)) { folkPose(p, K, t); return; } if (p.seedA === undefined) folkPose(p, K, t); const g = walkStep(p, K, FOLK.dt), go = g.go;
  if (go < 0.996) { FOLK.mix = true; folkPose(p, K, t); FOLK.mix = false; for (let b = 0; b < 17; b++) _fP[b * 3 + 1] += g.drop; if (go > 0.004) poseKeep(); } if (go > 0.004) { strollPose(p, K, t, g); if (go < 0.996) poseMix(K.J, go * go * (3 - 2 * go)); if (p.mode === 'flash') { const u = K.h / 1.75; torchHold(K, K.J, 1, _fP[24] - 0.03 * u, _fP[25] - 0.4 * u, _fP[26] + 0.3 * u, [0.05, -0.3, 0.95]); } }   // the light stays up while he walks
  if (p.stance === 2 && p.mode !== 'flash' && p.mode !== 'smoke' && p.mode !== 'fish' && !p.dogRef) foldArms(p, K, t); walkLegs(p, K, g);
}

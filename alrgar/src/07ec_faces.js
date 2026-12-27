// =====================================================================================
// FACES — what a face does while its owner stands there: it blinks, the eyes jump from one thing to the next and stay on whoever is talking, the mouth makes the words, the brows help.
//   The ways every corner of a face can move come from tools/make_people.py (face_moves) and lie in aGrip, whose .w says which part it is; how far each goes stands in the bone texture:
//   column 68 = mouth open, lids shut, smile (below 0: lips pushed forward), brows up · 61.w and 63.w = where the eyes look (sideways, up) · 65.w = how far an eye is from the middle
//   For scenes: p.gaze = { x, y, z } or a function (what he looks at), p.mood = { smile, brow, lids, mouth }
// =====================================================================================
const FACES = { hz: 60, open: null, wide: null, n: 0, id: null, cap: 0.5 };
const SHAPES = { a: [1, 0.1], o: [0.8, -0.6], e: [0.55, 0.35], i: [0.45, 0.45], u: [0.4, -0.7], y: [0.4, 0.4], w: [0.25, -0.8], m: [0, 0], b: [0, 0], p: [0, 0], f: [0.12, 0.1], v: [0.12, 0.1], l: [0.4, 0], r: [0.3, -0.3], h: [0.4, 0] };
const NUMS = 'oh one two thri fo faiv siks seven eit nain'.split(' ');
function wordShape(text, len, buf) {   // the whole line at once: sixty values a second. The letters say which shape, the recording says when and how strongly
  const n = Math.max(2, Math.ceil(len * FACES.hz)), env = new Float32Array(n), open = new Float32Array(n), wide = new Float32Array(n), S = []; let W = 0;
  const say = text.toLowerCase().replace(/[0-9]/g, (d) => NUMS[d] + ' '); for (let i = 0; i < say.length; i++) { const c = say[i], v = SHAPES[c], stop = /[.,;:!?…]/.test(c), w = stop ? (buf ? 0 : c === ',' ? 2.4 : 4.5) : /[\s'"’“”-]/.test(c) ? 0.25 : v && v[0] > 0.35 ? 1.7 : 0.9; if (say[i + 1] === c || w === 0) continue; W += w; S.push([W, stop ? 0 : v ? v[0] : c > ' ' ? 0.22 : 0.15, v ? v[1] : 0.1]); }
  if (buf) { const d = buf.getChannelData(0), k = d.length / buf.duration / FACES.hz; let top = 0; for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.floor(i * k), e = Math.min(d.length, Math.floor((i + 1) * k)); j < e; j += 3) { s += d[j] * d[j]; m++; } env[i] = m ? Math.sqrt(s / m) : 0; } const q = Float32Array.from(env).sort(); top = q[Math.floor(n * 0.93)] || 1e-4; for (let i = 0; i < n; i++) env[i] = Math.min(1.15, env[i] / top); }
  else env.fill(0.8);
  let all = 0; for (let i = 0; i < n; i++) all += env[i] > 0.1 ? 1 : 0; for (let i = 0, done = 0, j = 0; i < n; i++) { if (env[i] > 0.1) done++; const at = done / Math.max(1, all) * W; while (j < S.length - 1 && S[j][0] < at) j++; const s = S[j] || [0, 0, 0], e = Math.min(1, env[i] * 1.25); open[i] = s[1] * e; wide[i] = s[2] * Math.min(1, env[i] * 2); }
  const soft = (a, up, down) => { for (let i = 1; i < n; i++) a[i] = a[i - 1] + (a[i] - a[i - 1]) * (a[i] > a[i - 1] ? up : down); for (let i = n - 2; i >= 0; i--) a[i] = a[i + 1] + (a[i] - a[i + 1]) * (a[i] > a[i + 1] ? 0.75 : 0.5); }; soft(open, 0.6, 0.42); soft(wide, 0.3, 0.3); return { open, wide, n };
}
function mouthLine(id, buf) { const T = TALK, W = LINES[id]; T.mouth = W ? wordShape(W[1], buf ? buf.duration : talkLen(id), buf) : null; }
const _fq = [0, 0, 0];
function gazeAt(p) {   // what somebody looks at: a scene's wish, whoever he is talking with, or Wade when he stands close
  let g = typeof p.gaze === 'function' ? p.gaze() : p.gaze; if (g) { _fq[0] = g.x; _fq[1] = g.y; _fq[2] = g.z; return _fq; }
  const T = TALK, me = p === HERO.body; if (T.L) { if (me) { const b = T.body && T.body !== p ? T.body : null, q = b ? b.pos : T.face ? talkPlace(T.face) : null; if (!q) return null; _fq[0] = q.x; _fq[1] = q.y + (b ? FOLK.kinds[b.kind].ends[3][1] * b.scale - (b.mode === 'sit' ? 0.42 : 0) : 1.62); _fq[2] = q.z; return _fq; } if (T.body === p || T.cast?.has(p)) { _fq[0] = ME.x; _fq[1] = ME.y; _fq[2] = ME.z; return _fq; } }
  if (me || p.mode === 'watch') return null; const dx = ME.x - p.pos.x, dz = ME.z - p.pos.z; if (dx * dx + dz * dz > 16) return null; const F = p.fc; if (!F || F.sees < 0) return null; _fq[0] = ME.x; _fq[1] = ME.y; _fq[2] = ME.z; return _fq;
}
function eyeX(K) {   // how far his eyes are from the middle of the face
  const A = K.meshes[0].geometry.attributes, V = A.position.array, N = A.aNr.array, G = A.aGrip.array, e = K.ends[3]; let a = 9, b = 0; for (let i = 0; i < N.length / 4; i++) { const x = V[i * 3]; if (N[i * 4 + 3] === 0 && G[i * 4 + 3] === 0 && x > 0.004 && x < 0.06 && Math.abs(V[i * 3 + 1] - e[1]) < 0.018 && V[i * 3 + 2] > e[2] - 0.03) { a = Math.min(a, x); b = Math.max(b, x); } } return b > a ? (a + b) / 2 : 0.031;
}
function faceStep(p, K, D, o0, lod) {
  const q = o0 + 68 * 4, e = K.ends[3], cx = o0 + 61 * 4 + 3; D[o0 + 65 * 4 + 3] = K.eyeX ?? (K.eyeX = eyeX(K)); if (lod || p.ghost) { D[q] = D[q + 1] = D[q + 2] = D[q + 3] = D[cx] = D[cx + 8] = 0; return; }
  if (p.wet) { D[q] = 0.55 + 0.25 * Math.sin(FOLK.now * 0.9 + (p.seedA || 0) * 40); D[q + 1] = 0.1; D[q + 2] = -0.2; D[q + 3] = 0; D[cx] = D[cx + 8] = 0; return; }   // the drowned: the jaw hangs, nothing blinks
  const F = p.fc || (p.fc = { b: Math.random() * 4, x: 0, y: 0, tx: 0, ty: 0, sw: 0, m: 0, w: 0, br: 0, sees: 1 }), dt = Math.min(FOLK.dt || 0.016, 0.1), T = TALK, M = p.mood, talks = T.body === p && T.id && T.mouth, k = (r) => 1 - Math.exp(-dt * r);
  let m = 0, w = 0, br = 0; if (talks) { const i = Math.floor((T.node && T.t0 != null ? AUDIO.ctx.currentTime - T.t0 : T.run || 0) * FACES.hz); if (i >= 0 && i < T.mouth.n) { m = T.mouth.open[i]; w = T.mouth.wide[i] * 0.5; br = 0.5 * Math.max(0, Math.sin(i * 0.031 + (p.seedA || 0) * 9)) * smooth(0.35, 0.9, m) + 0.12 * m; } }
  F.m += (m + (M?.mouth || 0) - F.m) * k(38); F.w += (w + (M?.smile || 0) - F.w) * k(16); F.br += (br + (M?.brow || 0) - F.br) * k(9);
  if ((F.sw -= dt) < 0) { F.sw = 0.5 + Math.random() * 2.4; F.sees = Math.random() - (talks || T.body ? 0.12 : 0.55); F.jx = (Math.random() - 0.5) * 0.09; F.jy = (Math.random() - 0.5) * 0.05; F.tx = (Math.random() - 0.5) * 0.55; F.ty = (Math.random() - 0.6) * 0.2; }
  const g = gazeAt(p); let x = F.tx, y = F.ty; if (g) { const o = o0 + 4 * 12, hx = D[o + 1] * e[1] + D[o + 2] * e[2] + D[o + 3], hy = D[o + 5] * e[1] + D[o + 6] * e[2] + D[o + 7], hz = D[o + 9] * e[1] + D[o + 10] * e[2] + D[o + 11], vx = g[0] - hx, vy = g[1] - hy, vz = g[2] - hz, lx = D[o] * vx + D[o + 4] * vy + D[o + 8] * vz, ly = D[o + 1] * vx + D[o + 5] * vy + D[o + 9] * vz, lz = D[o + 2] * vx + D[o + 6] * vy + D[o + 10] * vz, a = Math.atan2(lx, lz), b = Math.atan2(ly, Math.hypot(lx, lz)); if (Math.abs(a) < 0.95 && Math.abs(b) < 0.7) { x = a + F.jx * 0.5; y = b + F.jy * 0.5; } }
  x = clamp(x, -0.5, 0.5); y = clamp(y, -0.32, 0.26); const far = Math.hypot(x - F.x, y - F.y); if (far > 0.35 && F.b > 0.3 && Math.random() < 0.3) F.b = 0; F.x += (x - F.x) * k(28); F.y += (y - F.y) * k(28);
  F.b -= dt; let lid = 0; if (F.b < 0) { const u = -F.b; lid = u < 0.07 ? u / 0.07 : u < 0.11 ? 1 : Math.max(0, 1 - (u - 0.11) / 0.13); if (u > 0.24) F.b = (Math.random() < 0.12 ? 0.12 : 1.4 + Math.random() * 4.2) * (talks ? 0.75 : 1); }
  D[q] = Math.min(1.1, F.m); D[q + 1] = Math.max(lid, clamp((M?.lids || 0) - F.y * 0.75, 0, 1)); D[q + 2] = F.w; D[q + 3] = F.br - 0.35 * lid; D[cx] = F.x; D[cx + 8] = F.y;
}
// ---------- the head goes where the eyes want to go: part of the way in the neck, the rest in the head, eyes first. Called between pose and bones; leaves everybody alone who has nothing to look at
const _hdN = new Float32Array(9);
function headStep(p, K) {
  const F = p.fc; if (!F || p.wet || p.ghost) return; const T = TALK, me = p === HERO.body, dt = Math.min(FOLK.dt || 0.016, 0.1), free = me ? HERO.view !== 2 && !HERO.aimOn && !HERO.locked || !!p.gaze : !p.drive && !p.path || !!p.gaze || T.body === p;
  const g = free && (p.gaze || T.L && (me ? T.face && T.body !== undefined : T.cast?.has(p))) ? gazeAt(p) : null, R = _fR, Q = _fP, J = K.J, H = F.h || (F.h = { k: 0, y: 0, p: 0, vy: 0, vp: 0, r: 0 }); let on = 0, ty = H.y, tp = H.p;
  if (g) { const s = p.scale * (p.kscale || 1), dx = g[0] - p.pos.x, dy = (g[1] - p.pos.y) / s - Q[13] - (K.ends[3][1] - J[13]), dz = g[2] - p.pos.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw), x = (c * dx - n * dz) / s - Q[12], z = (n * dx + c * dz) / s - Q[14], a = Math.atan2(x, z); if (Math.abs(a) < 1.9) { on = p.headK ?? 1; ty = clamp(a * 0.92, -1.15, 1.15); tp = clamp(Math.atan2(dy, Math.hypot(x, z)) * 0.8, -0.55, 0.45); } }
  if (H.k < 0.002) { H.y = ty; H.p = tp; H.vy = H.vp = 0; if (H.k === 0 && on) { H.y = Math.atan2(R[38], R[44]); H.p = Math.asin(clamp(R[41], -1, 1)); } }   // starts from where the head is
  H.k += (on - H.k) * (1 - Math.exp(-dt * (on > H.k ? 6 : 3))); if (H.k < 0.002) { H.k = 0; return; }
  for (let t = dt; t > 1e-5; t -= 0.02) { const h = Math.min(t, 0.02); H.vy += ((ty - H.y) * 46 - H.vy * 12.5) * h; H.y += H.vy * h; H.vp += ((tp - H.p) * 40 - H.vp * 12) * h; H.p += H.vp * h; }
  const talk = T.body === p && T.id ? 1 : 0, now = FOLK.now, a = (p.seedA || 0) * 20, nod = -H.p + talk * (0.035 * Math.sin(now * 3.1 + a) * Math.sin(now * 0.9 + a) + 0.05 * (F.m - 0.3)) + (p.mood?.nod || 0), yaw = H.y + 0.02 * Math.sin(now * 0.7 + a), tilt = (p.mood?.tilt || 0) + 0.03 * Math.sin(now * 0.43 + a) + talk * 0.03 * Math.sin(now * 1.7 + a);
  const mix = (b, y, n2, z, k) => { fRot(b, n2, y, z); const o = b * 9; for (let i = 0; i < 9; i++) R[o + i] += (_fL[o + i] - R[o + i]) * k; let l = Math.hypot(R[o], R[o + 3], R[o + 6]) || 1; for (let i = 0; i < 3; i++) R[o + i * 3] /= l; const d = R[o] * R[o + 1] + R[o + 3] * R[o + 4] + R[o + 6] * R[o + 7]; for (let i = 0; i < 3; i++) R[o + i * 3 + 1] -= d * R[o + i * 3]; l = Math.hypot(R[o + 1], R[o + 4], R[o + 7]) || 1; for (let i = 0; i < 3; i++) R[o + i * 3 + 1] /= l; R[o + 2] = R[o + 3] * R[o + 7] - R[o + 6] * R[o + 4]; R[o + 5] = R[o + 6] * R[o + 1] - R[o] * R[o + 7]; R[o + 8] = R[o] * R[o + 4] - R[o + 3] * R[o + 1]; };
  const cy = Math.atan2(R[20], R[26]), cp = Math.asin(clamp(-R[23], -1, 1)); mix(3, lerp(cy, yaw, 0.45), lerp(cp, nod, 0.35), tilt * 0.4, H.k); const o = 27; for (let i = 0; i < 3; i++) Q[12 + i] = Q[9 + i] + R[o + i * 3] * (J[12] - J[9]) + R[o + i * 3 + 1] * (J[13] - J[10]) + R[o + i * 3 + 2] * (J[14] - J[11]); mix(4, yaw, nod, tilt, H.k);
}

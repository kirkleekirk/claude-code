// =====================================================================================
// THE EDGE — nobody leaves Alrgar on foot. Walk far enough into the woods and the fog rises out of the ground, the birds go quiet, and then there is nothing to see at all.
// Keep walking. When it thins you are on your way back to town, and you never turned round.
// The line is found, not drawn: it runs 58 m behind the last road or building, all the way round the island and the mainland landing.
// =====================================================================================
const EDGE = { k: 0, depth: -99, back: null, turn: 0, turned: 0, on: true, D: null, x0: -1100, z0: -1300, cs: 20, nx: 112, nz: 130, begin: 58, deep: 46 };
function buildEdge() {   // for every 20 m square: how far it is to the nearest road or building, but 0 wherever the sea or the town lies all round
  const E = EDGE, src = new Map(), add = (x, z) => src.set(Math.round(x / 14) + ',' + Math.round(z / 14), [x, z]);
  for (const r of ROADS) for (const p of r.S) if (!r.spec.late || p.s > 74) add(p.x, p.z); for (const c of COLLIDERS) if (!c.on) add(c.cx ?? (c.x0 + c.x1) / 2, c.cz ?? (c.z0 + c.z1) / 2);
  const L = [...src.values()], n = E.nx * E.nz, D = E.D = new Float32Array(n), out = new Uint8Array(n);
  for (let j = 0; j < E.nz; j++) for (let i = 0; i < E.nx; i++) { const x = E.x0 + i * E.cs, z = E.z0 + j * E.cs; let m = 1e12; for (let q = 0; q < L.length; q++) { const dx = L[q][0] - x, dz = L[q][1] - z, d = dx * dx + dz * dz; if (d < m) m = d; } D[j * E.nx + i] = Math.sqrt(m); }
  const st = []; for (let i = 0; i < E.nx; i++) st.push(i, (E.nz - 1) * E.nx + i); for (let j = 0; j < E.nz; j++) st.push(j * E.nx, j * E.nx + E.nx - 1);   // from the rim inwards: a pocket of deep wood in the middle of the island is not the edge of it
  while (st.length) { const v = st.pop(); if (out[v] || D[v] < E.begin - E.cs) continue; out[v] = 1; const i = v % E.nx, j = (v / E.nx) | 0; if (i) st.push(v - 1); if (i < E.nx - 1) st.push(v + 1); if (j) st.push(v - E.nx); if (j < E.nz - 1) st.push(v + E.nx); }
  for (let v = 0; v < n; v++) { const x = E.x0 + (v % E.nx) * E.cs, z = E.z0 + ((v / E.nx) | 0) * E.cs; if (!out[v]) D[v] = Math.min(D[v], E.begin - 1); if (x > shoreX(z) - 6 && x < mainlandX(z) + 6) D[v] = Math.min(D[v], 30); }
}
function edgeDist(x, z) { const E = EDGE, u = clamp((x - E.x0) / E.cs, 0, E.nx - 1.001), v = clamp((z - E.z0) / E.cs, 0, E.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, D = E.D, k = j * E.nx + i; return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + E.nx] * (1 - a) + D[k + E.nx + 1] * a) * b; }
function updateEdge(dt) {
  const E = EDGE, p = ME; if (!E.D) return;
  const active = E.on && CAM.mode === 'walk' && !TITLE.on, d = E.depth = active ? edgeDist(p.x, p.z) - E.begin : -99, want = smooth(0, E.deep, d);
  E.k += (want - E.k) * (1 - Math.exp(-dt * (want > E.k ? 2.2 : 0.42))); if (E.k < 0.001) E.k = 0;   // it comes in quickly and takes its time to leave
  if (active && d < -10 && d > -40) E.back = [p.x, p.z];
  if (E.turn > 0) {   // blind for a moment, and in that moment you are somewhere else
    const t0 = E.turn; E.turn += dt; E.k = 1; if (t0 < 0.9 && E.turn >= 0.9) edgeReturn(); if (E.turn > 1.7) E.turn = 0;
  } else if (active && d > E.deep + 6 && E.k > 0.95) E.turn = 1e-4;
  E.blind = E.turn > 0 ? smooth(0, 0.8, E.turn) * (1 - smooth(1.05, 1.7, E.turn)) : 0;
}
function edgeReturn() {
  if (DRIVE.on) { carReturn(); return; }
  const E = EDGE, p = ME; let b = E.back, hx, hz;
  const near = (x, z) => { let m = 1e12, r = null; for (const q of ROADS) for (const s of q.S) { const e = (s.x - x) ** 2 + (s.z - z) ** 2; if (e < m) { m = e; r = s; } } return [r, Math.sqrt(m)]; };
  if (!b) { const [r, m] = near(p.x, p.z), k = Math.min(1, 38 / m); b = [lerp(r.x, p.x, k), lerp(r.z, p.z, k)]; }
  const [r] = near(b[0], b[1]); hx = r.x - b[0]; hz = r.z - b[1]; const l = Math.hypot(hx, hz) || 1, yaw = Math.atan2(-hx / l, -hz / l) + 0.22 * Math.sin(p.x * 0.1), turn = yaw - CAM.yaw, v = CAM.vel, c = Math.cos(turn), s = Math.sin(turn);
  { const free = (x, z) => { let ok = true; for (let d = 0; ok && d <= 9; d += 1.5) trunksNear(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, 0.5, () => { ok = false; }); return ok; }; for (const o of [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6]) { const x = b[0] + Math.cos(yaw) * o, z = b[1] - Math.sin(yaw) * o; if (free(x, z)) { b = [x, z]; break; } } }   // not with his nose against a tree
  p.set(b[0], groundHeight(b[0], b[1]) + CAM.eye, b[1]); CAM.vel.set(v.x * c + v.z * s, 0, v.z * c - v.x * s); CAM.yaw = yaw; collide(p); p.y = groundHeight(p.x, p.z) + CAM.eye; { const h = wrapA(HERO.yaw + turn), sp = HERO.speed, go = HERO.go; camera.position.copy(p); if (HERO.view !== 2) { heroAt(p.x, p.y, p.z, h); HERO.speed = HERO.anim = sp; HERO.go = go; HERO.cam.copy(p); } }
  camera.rotation.set(CAM.pitch, CAM.yaw, 0, 'YXZ'); camera.updateMatrixWorld(); LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0); E.turned++;
  const say = ['The woods bring you back', 'You never turned round', 'It wants you in town']; setTimeout(() => showToast(say[Math.min(E.turned - 1, 2)]), 3800);
}
function edgeFog() {   // called at the end of the fog setup, so it covers sky and ground alike
  const e = EDGE.k, b = EDGE.blind || 0; if (!e) return; const F = FOGU.uHFog.value; const up = Math.exp(F.y * Math.max(camera.position.y, 0)); F.x = lerp(F.x, 0.2 * up, Math.pow(e, 2.3)) + b * 2.6 * up;   /* the fog thins with height, and the woods are high up */ F.w = lerp(1.5, 0, Math.max(b, e * 0.6)); FOGU.uHFog2.value.x = 0.55 * (1 - b * 0.9); SKYU.uHF.value.x = F.x; SKYU.uCloud.value *= 1 - e;
}

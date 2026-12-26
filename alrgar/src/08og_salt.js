// =====================================================================================
// SALT LINES — hold E and he pours one: across a doorway, along a window sill, or across his own way when something wet is coming. The Drowned do not cross it.
//   GAME.have.sack     how many lines are left in the sack (Rook sells it, Gus's stands by his cabin door); GAME.salted[id] = 1: a door or window that has its line, for good
//   SALT.L             the lines there are: { a, b, k (how much of it is poured, from a), wear (0 whole … 1 gone), y, dry, id }. Rain takes one out of doors in about two minutes, a dry night leaves it lying
//   SALT.at            where the grains fall just now; workPose (08nc) brings the spout there
//   GAME.lamp and the kerosene lamp in the cabin are in 05y_cabin.js
//   SALTAT             doors and sills: { id, a, b, y, stand, yaw, label, on }. Missions mark them; saltAll() says whether the whole cabin is shut
//   saltBar(x0, z0, x1, z1, y)   the line somebody would have to step over; saltWay(p, L, x, z) the way round it, or null
// The picture of the grains has four rows, from whole to nearly nothing: a line that wears moves down a row, so no new shader is needed.
// =====================================================================================
const SALT = { N: 12, SEG: 18, L: [], cur: null, at: null, mesh: null, dirty: false, hiss: 0, ask: 0, aim: null, want: false }, SALTAT = [], _slA = new THREE.Vector3(), _slB = new THREE.Vector3();
function saltTex() {
  const c = mkCanvas(512, 256), g = c.getContext('2d'), r = mulberry32(1959), P = []; for (let i = 0; i < 5200; i++) P.push([r() * 512, (r() + r() + r() - 1.5) * (r() < 0.86 ? 9 : 27), 1 + r() * 1.7, 226 + r() * 29 | 0, r()]);
  const holes = [[90, 34], [214, 22], [322, 46], [451, 30]]; [1, 0.62, 0.3, 0.09].forEach((share, row) => { for (const [x, y, s, v, q] of P) { if (q > share) continue; if (row > 1 && holes.some(([h, w]) => Math.abs(x - h) < w * (row - 0.7)) && q > 0.02) continue; g.fillStyle = `rgba(${v},${v},${v - 6},${0.78 + q * 0.2})`; g.fillRect(x, row * 64 + 32 + clamp(y, -29, 29), s, s); } });
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = THREE.RepeatWrapping; return t;
}
function buildSalt() {
  const S = SALT, n = S.N * (S.SEG + 1) * 2, g = new THREE.BufferGeometry(), I = []; for (let l = 0; l < S.N; l++) for (let i = 0; i < S.SEG; i++) { const a = (l * (S.SEG + 1) + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
  const m = (MOTEL.R9?.saltDoor || new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.35, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })).clone(); m.map = saltTex(); roomFill(m); S.mesh = new THREE.Mesh(g, m); S.mesh.frustumCulled = false; S.mesh.receiveShadow = true; S.mesh.renderOrder = 2; scene.add(S.mesh);
  // doors and sills: a is the end he begins at, and he walks along it with his left side to it. off: how far from the line he goes, p0 and p1: from where to where along it
  const F = CABIN.F, { door, win, bwin } = CABIN, R = MOTEL.R9?.F, put = (id, F, x0, x1, y, z, off, label, on, p0 = 0.2, p1 = 0.8) => { const a = F.P(x0, y, z), b = F.P(x1, y, z), at = (k) => { const c = F.P(lerp(x0, x1, k), 0, z + off); return [c.x, c.z]; }, from = at(p0), to = at(p1), yaw = Math.atan2(to[0] - from[0], to[1] - from[1]); SALTAT.push({ id, a, b, y: a.y, floor: y < 0.3, stand: { x: from[0], z: from[1], yaw, max: 5 }, way: { from, to }, out: Math.atan2(F.P(0, 0, z).x - F.P(0, 0, z + off).x, F.P(0, 0, z).z - F.P(0, 0, z + off).z) + (x0 + x1 < -1 ? -0.42 : 0.42), label, on }); };
  put('door', F, door[1] - 0.02, door[0] + 0.05, 0.017, 4.27, -0.5, 'Salt the door', null, 0.22, 0.85); put('win', F, win[1] - 0.03, win[0] + 0.03, win[2] + 0.004, 4.4, -0.42, 'Salt the window'); put('bwin', F, bwin[0] + 0.03, bwin[1] - 0.03, bwin[2] + 0.004, -4.4, 0.87, 'Salt the window'); if (R && MOTEL.R9.gap) put('r9', R, MOTEL.R9.gap[0] + 0.74, MOTEL.R9.gap[0] - 0.74, MOTEL.R9.gap[1] - 0.001, MOTEL.R9.gap[2], -0.47, 'Close the line', () => !!GAME.seen.salt, 0.3, 0.75);
  for (const q of SALTAT) {
    const at = _slA.addVectors(q.a, q.b).multiplyScalar(0.5).clone(); at.y = q.floor ? q.y + 0.6 : q.y; const own = { at, r: 1.5, label: () => q.label, on: () => HOLD.a === own || (GAME.have.sack || 0) > 0 && !GAME.salted[q.id] && !HANDY.kind && !gusFirst() && (!q.on || q.on()), hold: 9, work: 'pour', stand: q.stand, start: () => { SALT.cur = saltLay(q.a, q.b, { id: q.id, dry: true }); SALT.at = null; SALT.way = q.way; SALT.out = q.out; }, during: saltWalk, prog: () => (SALT.cur ? SALT.cur.k : 1), stop: () => saltStop(), later: () => (HOLD.a === own ? -9 : -0.4),
      run: () => { saltStop(true); GAME.salted[q.id] = 1; if (q.id === 'door') CABIN.keep = true; saltSpend(); saveGame(); if (q.id === 'r9') { MOTEL.R9.gapMesh.visible = false; nerveGive(12); setTimeout(() => showToast('No gaps'), 700); } else setTimeout(() => showToast(saltAll() ? 'Door and windows. Nothing comes in tonight' : `${3 - ['door', 'win', 'bwin'].filter((i) => GAME.salted[i]).length} to go`), 700); } }; ACTIONS.push(own);
  }
  // across his own way: only offered while something is coming, or while he waits for it
  buildLamp(); const own = { at: () => ME, r: 9, label: 'Pour a line of salt', on: () => HOLD.a === own || (GAME.have.sack || 0) > 0 && !HANDY.kind && saltNeed() && !!saltAim(), hold: 9, work: 'pour', get stand() { const A = SALT.aim; return A ? { x: A.from[0], z: A.from[1], yaw: A.yaw } : { x: HERO.p.x, z: HERO.p.z }; }, start: () => { const A = SALT.aim; if (!A) return; SALT.cur = saltLay(A.a, A.b, { dry: A.dry }); SALT.at = null; SALT.way = A; }, during: saltWalk, prog: () => (SALT.cur ? Math.min(1, SALT.cur.k / 0.985) : 1), stop: () => { if (SALT.cur && SALT.cur.k > 0.25) saltSpend(); saltStop(); }, run: () => { saltStop(true); saltSpend(); tip('line', 'A line of salt', 'They do not step over it. They will look for the end of it, and rain takes it away.'); }, later: () => (HOLD.a === own ? -9 : 3.5) }; ACTIONS.push(own);
  { const at = F.P(1.72, 0.5, 4.02); ACTIONS.push({ at, r: 1.6, label: 'Take the salt', on: () => !GAME.took.sack && !!CABIN.room, run: () => { GAME.took.sack = 1; CABIN.room.away('sack'); GAME.have.sack = Math.min(12, (GAME.have.sack || 0) + 6); takeSound('sack'); saltSound('sack', at); ledgerStale(); showToast('A sack of salt. Six lines, if he doesn’t spill'); saveGame(); }, later: () => 0.2 }); }
  JUMPS.push({ name: 'Salt: two of them on the pier', run: () => inTheDark(() => { if (DRIVE.on || DRIVE.act) driveQuit(); setHour(0.5); STATE.rain = 0.2; GAME.have.sack = 12; ledgerStale(); const y = CASES.dock.y; heroAt(257, y + CAM.eye, 118, Math.PI / 2); CAM.yaw = -Math.PI / 2; CAM.pitch = -0.08; HERO.snap = true; drownClear(); for (const [x, z] of [[11, -0.6], [13.5, 0.6]]) { const p = drownOne(257 + x, 118 + z); if (p) { p.pos.set(257 + x, y, 118 + z); p.st = 'come'; p.t = 1; p.late = 1.5; p.g = null; } } syncUI(); }, 700) });
  saltBack();
}
const saltAll = () => ['door', 'win', 'bwin'].every((i) => GAME.salted[i]);
function saltSpend() { GAME.have.sack = Math.max(0, (GAME.have.sack || 0) - 1); ledgerStale(); }
function saltBack() {   // after a save has been read, or a new game begun: the lines that stay
  const S = SALT; S.L.length = 0; S.cur = null; for (const q of SALTAT) if (GAME.salted[q.id]) { const L = saltLay(q.a, q.b, { id: q.id, dry: true }); L.k = 1; } if (MOTEL.R9?.gapMesh) MOTEL.R9.gapMesh.visible = !GAME.salted.r9; S.dirty = true;
}
function saltLay(a, b, o = {}) {
  const S = SALT; for (let i = S.L.length - 1; i >= 0; i--) if (o.id && S.L[i].id === o.id) S.L.splice(i, 1); if (S.L.length >= S.N) { let k = S.L.findIndex((l) => !l.id); S.L.splice(Math.max(0, k), 1); }
  const L = { a: a.clone(), b: b.clone(), k: 0, wear: 0, y: (a.y + b.y) / 2, id: o.id || '', dry: !!o.dry, len: Math.hypot(b.x - a.x, b.z - a.z), u: Math.random(), wob: Math.random() * 6.28, h: null }; if (!L.id) { L.h = []; for (let i = 0; i <= S.SEG; i++) { const t = i / S.SEG, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); L.h.push(groundHeight(x, z, a.y + 0.4) + 0.012); } } { const ex = (b.x - a.x) / L.len, ez = (b.z - a.z) / L.len; L.shut = [-1, 1].map((s) => { const q = s < 0 ? a : b; return !saltFree(q.x + ex * s * 0.4, q.z + ez * s * 0.4, HERO.p.y) || !saltFree(q.x + ex * s * 0.62, q.z + ez * s * 0.62, HERO.p.y); }); } S.L.push(L); S.dirty = true; return L;
}
function saltStop(done) { const S = SALT, L = S.cur; S.cur = S.at = S.way = null; if (!L) return; if (done) L.k = 1; else if (L.id || L.k < 0.08) S.L.splice(S.L.indexOf(L), 1); S.dirty = true; }
function saltPour(k) { const L = SALT.cur; if (!L) return; L.k = Math.max(L.k, k); SALT.at = (SALT.at || new THREE.Vector3()).lerpVectors(L.a, L.b, k); SALT.at.y = L.y; SALT.sill = !!L.id && L.a.y - (HERO.p.y) > 0.5; SALT.dirty = true; }
// ---------------------------------------------------------------- across his way
function saltNeed() { if (SALT.want) return true; const y = HERO.p.y; if (DROWN.list.some((q) => !q.gone && q.st !== 'fall' && !q.gift && Math.hypot(q.pos.x - ME.x, q.pos.z - ME.z) < 26 && Math.abs(q.pos.y - y) < 5)) return !DROWN.held && !HP.by; return NIGHT.id === 'arne' && NIGHT.phase < 3; }
function saltAim() {   // from wall to wall or edge to edge ahead of him, at most three metres; he walks along it with the spout on that side
  const S = SALT, H = HERO; if (HOLD.a?.work === 'pour' && S.aim || S.askT === U.time.value) return S.aim; S.askT = U.time.value; const yaw = H.view === 2 ? CAM.yaw + Math.PI : H.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), y = H.p.y, lx = fz, lz = -fx, cx = H.p.x + fx * 0.75, cz = H.p.z + fz * 0.75; S.aim = null;
  const ok = (x, z, gap) => { const g = groundHeight(x, z, y + 0.35); if (Math.abs(g - y) > 0.3 || g < WORLD.waterLevel + 0.04) return false; _slA.set(x, y + 1, z); collide(_slA, gap); return Math.hypot(_slA.x - x, _slA.z - z) < 0.01; }; if (!ok(cx, cz, 0.05) || saltBar(H.p.x, H.p.z, H.p.x + fx * 1.4, H.p.z + fz * 1.4, y)) return null;
  const run = (s) => { let d = 0; while (d < 1.5 && ok(cx + lx * s * (d + 0.1), cz + lz * s * (d + 0.1), 0.02)) d += 0.1; return d; }, L = run(1), R = run(-1); if (L + R < 0.6) return null; const p = (d, w) => new THREE.Vector3(cx + lx * d - fx * w, 0, cz + lz * d - fz * w), a = p(L, 0), b = p(-R, 0), foot = (d) => { const q = p(d, 0.44); _slB.set(q.x, y + 1, q.z); collide(_slB, 0.32); return [_slB.x, _slB.z]; }; a.y = b.y = y;
  S.aim = { a, b, len: L + R, from: foot(L > 0.35 ? L - 0.3 : L * 0.2), to: foot(R > 0.35 ? 0.3 - R : -R * 0.2), yaw: wrapA(yaw - Math.PI / 2), dry: !!STATE.indoor || saltDry(cx, y, cz) }; return S.aim;
}
const saltDry = (x, y, z) => DRY.list.some((d) => { const ex = x - d.cx, ez = z - d.cz, u = ex * d.c - ez * d.s, v = ex * d.s + ez * d.c; return Math.abs(u) < d.hx && Math.abs(v) < d.hz && y < d.y; });
function saltWalk(_, dt) {   // one step beside the other, and the spout goes from one end of the line to the other
  const S = SALT, A = S.way, L = S.cur; if (!A || !L) return; const tx = A.to[0] - A.from[0], tz = A.to[1] - A.from[1], l = Math.hypot(tx, tz), t = l > 0.05 ? clamp(((HERO.p.x - A.from[0]) * tx + (HERO.p.z - A.from[1]) * tz) / (l * l), 0, 1) : 1; HOLD.p = [ME.x, ME.z];
  S.go = Math.min(1, HOLD.t / 0.7, HOLD.t > 0.5 ? 1 : 0.8); const most = l > 0.05 ? smooth(0, 1, HOLD.t / 0.8) * 0.2 + t * 0.9 : HOLD.t / 1.4; saltPour(Math.min(1, L.k + Math.min(Math.max(0, most - L.k), dt * 0.66 / L.len)));
}
function saltStride(f, s) {   // from the walking code while he pours: along the line, slowly
  const A = SALT.way, H = HERO; if (!A || !SALT.cur || H.goal) return [f, s, false]; const dx = A.to[0] - H.p.x, dz = A.to[1] - H.p.z, d = Math.hypot(dx, dz); if (d < 0.04) return [0, 0, false]; const all = Math.hypot(A.to[0] - A.from[0], A.to[1] - A.from[1]), m = Math.min(clamp(d * 2, 0.12, 0.42), clamp(0.4 * all / SALT.cur.len, 0.16, 0.42)) / d * smooth(0.25, 0.8, HOLD.t), fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw); return [(dx * fx + dz * fz) * m, (dz * fx - dx * fz) * m, false];
}
// ---------------------------------------------------------------- what it does to them
function saltBar(x0, z0, x1, z1, y) {
  for (const L of SALT.L) { if (L.wear > 0.74 || L.k < 0.12 || Math.abs(y - L.y) > 1) continue; const ex = (L.b.x - L.a.x) * L.k, ez = (L.b.z - L.a.z) * L.k, dx = x1 - x0, dz = z1 - z0, q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const wx = L.a.x - x0, wz = L.a.z - z0, t = (wx * ez - wz * ex) / q, u = (wx * dz - wz * dx) / q, w = L.len * L.k || 1; if (t >= 0 && t <= 1 && u >= -(L.shut[0] ? 0.7 : 0.03) / w && u <= 1 + (L.k > 0.96 && L.shut[1] ? 0.7 : 0.03) / w) return L; }
  return null;
}
// can anybody stand here beside the end of a line? If not, the line reaches as far as the wall or the edge of the dock
function saltFree(x, z, y) { if (Math.abs(drownBed(x, z, y + 0.35) - y) > 0.5) return false; _slA.set(x, y + 1, z); collide(_slA, 0.28, true); return Math.hypot(_slA.x - x, _slA.z - z) < 0.12; }
function saltWay(p, L, x, z) {   // round the nearer end, if he can stand there
  let best = null, bd = 1e9; const ex = (L.b.x - L.a.x) / L.len, ez = (L.b.z - L.a.z) / L.len, w = L.len * L.k; for (const s of [-0.55, w + 0.55]) { const qx = L.a.x + ex * s, qz = L.a.z + ez * s, free = saltFree(qx, qz, p.pos.y); if (!free) continue; const d = Math.hypot(qx - p.pos.x, qz - p.pos.z) + Math.hypot(qx - x, qz - z); if (d < bd) { bd = d; best = [qx, qz]; } } return best;
}
function saltStep(dt) {
  const S = SALT, wet = STATE.rain, A = HOLD.a; if (S.cur && A?.work !== 'pour') saltStop(); if (S.cur?.id && CAM.mode === 'walk' && HERO.quiet > 0.3) {   // the camera comes round to where one sees the sill and his hand
    const o = wrapA(S.out + Math.PI - CAM.yaw); CAM.yaw = wrapA(CAM.yaw + clamp(o * 2.4, -2.2, 2.2) * dt); CAM.pitch += ((SALT.sill ? -0.2 : -0.34) - CAM.pitch) * dt * 2;
  } for (let i = S.L.length - 1; i >= 0; i--) { const L = S.L[i]; if (L.id || L === S.cur) continue; const was = L.wear; L.wear += dt * (L.dry ? 1 / 900 : 1 / 600 + wet / 130); if ((L.wear * 4 | 0) !== (was * 4 | 0) || L.wear > 1) S.dirty = true; if (L.wear > 1 || Math.hypot(L.a.x - ME.x, L.a.z - ME.z) > 140) { S.L.splice(i, 1); S.dirty = true; } }
  if (S.at && S.cur && !HERO.goal && WORK.k > 0.5) { if ((S.hiss -= dt) < 0) { S.hiss = 0.13; saltSound('pour', S.at); } }
  if (S.dirty) { S.dirty = false; saltDraw(); }
}
function saltDraw() {
  const S = SALT, G = S.mesh.geometry, P = G.attributes.position, V = G.attributes.uv, M = S.SEG + 1; P.array.fill(-999); S.L.forEach((L, l) => { const ex = (L.b.x - L.a.x) / L.len, ez = (L.b.z - L.a.z) / L.len, row = Math.min(3, L.wear * 4 | 0); for (let i = 0; i < M; i++) { const t = i / S.SEG * L.k, d = t * L.len, end = Math.min(1, (d + 0.02) / 0.1, (L.len * L.k - d + 0.02) / 0.1), w = (L.id ? 0.05 : 0.082) * (0.35 + 0.65 * end), off = L.id ? 0 : 0.014 * Math.sin(d * 5.3 + L.wob) + 0.008 * Math.sin(d * 13.7 + L.wob * 2), x = L.a.x + ex * d, z = L.a.z + ez * d, y = L.h ? lerp(L.h[Math.floor(t * S.SEG)], L.h[Math.min(S.SEG, Math.floor(t * S.SEG) + 1)], t * S.SEG % 1) : L.y, o = (l * M + i) * 2; for (const s of [0, 1]) { const e = off + (s ? w : -w); P.setXYZ(o + s, x - ez * e, y, z + ex * e); V.setXY(o + s, L.u + d / 1.15, 1 - (row + (s ? 0.94 : 0.06)) / 4); } } });
  P.needsUpdate = V.needsUpdate = true; G.setDrawRange(0, S.L.length * S.SEG * 6); S.mesh.visible = S.L.length > 0;
}
function saltFlow(m) {   // from workDraw: the thin white fall between the spout and the ground
  const S = SALT; if (!S.at || !S.cur || HERO.goal || WORK.k < 0.7) return; _slA.set(0.017, 0, 0.162).applyMatrix4(m); const h = _slA.y - S.at.y; if (h < 0.02) return; for (let i = 0; i < 2; i++) { const n = 0.8 + 0.5 * Math.random(), k = 0.93 + 0.07 * Math.random(); FOLK.prop('grains', _slM.makeRotationY(Math.random() * 6.28).scale(_slB.set(n, h * k, n)).setPosition(_slA.x, S.at.y + h * (1 - k) * Math.random(), _slA.z)); } if (Math.random() < 0.25) airPuff(_slA.x, S.at.y + 0.03, _slA.z, (Math.random() - 0.5) * 0.2, 0.06, (Math.random() - 0.5) * 0.2, 0.05, 0.6, 0.16);
}
const _slM = new THREE.Matrix4();

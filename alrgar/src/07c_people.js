
// =====================================================================================
// LIFE — townsfolk on schedules (walkers, dog walkers, a jogger, bench sitters, porch sitters,
// a smoker outside the Rialto, a fisherman, the man at the pumps), the sheriff's cruiser,
// and the Watcher at the edge of the woods (their dogs, and the birds: 07g_animals_live.js)
// =====================================================================================
const PEOPLE = { list: [], meshes: {}, dogs: [], watcher: null, N: 90 };
const PAL = {
  top: [0x8a2a22, 0x2f4a36, 0x3a4a6a, 0xc8a020, 0x8a6a40, 0x6a6a6a, 0x1c2a44, 0x1a1a1a, 0xd8d4cc, 0x5a1a22, 0x6a3a2a, 0x3a5a5a],
  pants: [0x2a3a5a, 0x1c2434, 0x8a7a5a, 0x1a1a1a, 0x4a3a2a, 0x2a3a5a, 0x3a3a3a],
  skin: [0xe8c0a0, 0xd8a888, 0xc08868, 0x9a6a4a, 0x7a4a30, 0x5a3624, 0xf0c8a8],
  hair: [0x2a1a10, 0x4a2a14, 0x8a6a3a, 0x1a1a1a, 0xb0a890, 0x6a3a1a, 0x3a2a1a],
  hat: [0x8a2a22, 0x2f4a36, 0x1c2a44, 0x1a1a1a, 0xc86a1a, 0x6a5a3a],
  dog: [0x8a6a44, 0x2a2420, 0xc8a878, 0x5a4a3a, 0xe8e0d0],
};
function partGeos() {
  const top = (g, len) => { g.translate(0, -len / 2, 0); return g; };
  return {
    hips: new THREE.BoxGeometry(0.32, 0.17, 0.2), torso: new THREE.CapsuleGeometry(0.16, 0.3, 4, 10), head: new THREE.SphereGeometry(0.105, 12, 10),
    hat: new THREE.SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), arm: top(new THREE.CapsuleGeometry(0.048, 0.24, 3, 6), 0.3),
    fore: top(new THREE.CapsuleGeometry(0.042, 0.22, 3, 6), 0.28), thigh: top(new THREE.CapsuleGeometry(0.072, 0.3, 3, 8), 0.42), shin: top(new THREE.CapsuleGeometry(0.056, 0.32, 3, 8), 0.42),
    foot: (() => { const g = new THREE.BoxGeometry(0.1, 0.07, 0.25); g.translate(0, -0.03, 0.06); return g; })(),
    ember: new THREE.SphereGeometry(0.012, 6, 4), leash: (() => { const g = new THREE.BoxGeometry(0.008, 0.008, 1); g.translate(0, 0, 0.5); return g; })(),
  };
}
const PART_COUNT = { hips: 1, torso: 1, head: 1, hat: 1, arm: 2, fore: 2, thigh: 2, shin: 2, foot: 2, ember: 1, leash: 2 };
function buildPeopleMeshes() {
  const G = partGeos();
  const mk = (k, n, mat) => { const m = new THREE.InstancedMesh(G[k], mat || roomFill(new THREE.MeshStandardMaterial({ roughness: 0.85 })), n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.setColorAt(0, _white); scene.add(m); PEOPLE.meshes[k] = m; };
  for (const [k, c] of Object.entries(PART_COUNT)) mk(k, PEOPLE.N * c, k === 'ember' ? new THREE.MeshBasicMaterial({ color: 0xff6020 }) : k === 'leash' ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }) : null);
  PEOPLE.meshes.ember.castShadow = false; PEOPLE.meshes.leash.castShadow = false;
}
// ---------- paths ----------
function roadPath(id, side, off = 0.9) { const rd = ROADS.find((r) => r.spec.id === id); return rd.S.map((q) => new THREE.Vector3(q.x - q.tz * side * (rd.spec.half + off), 0, q.z + q.tx * side * (rd.spec.half + off))); }
function mainPath(side, z0 = -194, z1 = 194) { const P = []; for (let z = z0; z <= z1; z += 4) P.push(new THREE.Vector3(side * (7.2 + Math.random() * 0.9), 0.15, z)); return P; }
function pathLen(P) { let s = 0; P[0].s = 0; for (let i = 1; i < P.length; i++) { s += P[i].distanceTo(P[i - 1]); P[i].s = s; } P.len = s; return P; }
function pathAt(P, s, out) { s = clamp(s, 0, P.len); let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; } const a = P[lo], b = P[hi], t = (s - a.s) / Math.max(1e-4, b.s - a.s); out.set(lerp(a.x, b.x, t), 0, lerp(a.z, b.z, t)); return Math.atan2(b.x - a.x, b.z - a.z); }
// ---------- nobody walks through a parking meter ----------
function gapTo(c, x, z) { if (c.cx !== undefined) { const co = Math.cos(c.ry), si = Math.sin(c.ry), dx = x - c.cx, dz = z - c.cz, u = Math.abs(dx * co - dz * si) - c.hx, v = Math.abs(dx * si + dz * co) - c.hz; return u > 0 || v > 0 ? Math.hypot(Math.max(u, 0), Math.max(v, 0)) : Math.max(u, v); }
  const u = Math.max(c.x0 - x, x - c.x1), v = Math.max(c.z0 - z, z - c.z1); return u > 0 || v > 0 ? Math.hypot(Math.max(u, 0), Math.max(v, 0)) : Math.max(u, v); }
function clearPath(P, room = 0.34) {   // the same walk, stepping round whatever stands in it
  const step = 0.7, Q = [], len = P.len ?? pathLen(P).len, v = new THREE.Vector3(); for (let s = 0; s <= len; s += step) { const yaw = pathAt(P, s, v); Q.push({ x: v.x, z: v.z, y: P[0].y, nx: Math.cos(yaw), nz: -Math.sin(yaw), o: 0 }); }
  let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; for (const q of Q) { X0 = Math.min(X0, q.x); X1 = Math.max(X1, q.x); Z0 = Math.min(Z0, q.z); Z1 = Math.max(Z1, q.z); }
  const near = COLLIDERS.filter((c) => !c.on && !c.above && !c.onRoad && c.x1 > X0 - 3 && c.x0 < X1 + 3 && c.z1 > Z0 - 3 && c.z0 < Z1 + 3), free = (q, o) => { const x = q.x + q.nx * o, z = q.z + q.nz * o; for (const c of near) if (x > c.x0 - 0.5 && x < c.x1 + 0.5 && z > c.z0 - 0.5 && z < c.z1 + 0.5 && gapTo(c, x, z) < room) return false; return true; };
  for (let pass = 0; pass < 3; pass++) { const add = new Float32Array(Q.length); let any = false;
    for (let i = 0; i < Q.length; i++) { if (free(Q[i], Q[i].o)) continue; let j = i; while (j + 1 < Q.length && (!free(Q[j + 1], Q[j + 1].o) || (j + 2 < Q.length && !free(Q[j + 2], Q[j + 2].o)))) j++;
      let best = null; for (const sg of [1, -1]) { let m = 0; for (let k = i; k <= j && m < 99; k++) { let o = 0; while (o < 3.2 && !free(Q[k], Q[k].o + sg * o)) o += 0.08; m = o >= 3.2 ? 99 : Math.max(m, o); } if (m < 99 && (!best || m < Math.abs(best))) best = sg * m; }
      if (best !== null) { any = true; for (let k = Math.max(0, i - 4); k <= Math.min(Q.length - 1, j + 4); k++) { const d = k < i ? i - k : k > j ? k - j : 0, w = 1 - d / 5, o = best * w * w * (3 - 2 * w); if (Math.abs(o) > Math.abs(add[k])) add[k] = o; } } i = j; }
    if (!any) break; for (let k = 0; k < Q.length; k++) Q[k].o += add[k]; }
  return pathLen(Q.map((q) => new THREE.Vector3(q.x + q.nx * q.o, q.y, q.z + q.nz * q.o)));
}
// ---------- the cast ----------
function person(o) {
  const r = Math.random, p = Object.assign({ pos: new THREE.Vector3(), yaw: 0, phase: r() * 6.28, s: 0, dir: 1, speed: 1.25 + r() * 0.35, scale: 0.95 + r() * 0.12, hours: [7, 19], mode: 'walk',
    top: pick(PAL.top), pants: pick(PAL.pants), skin: pick(PAL.skin), hair: pick(PAL.hair), hat: r() < 0.45 ? pick(PAL.hat) : null, wait: 0, look: 0, active: false }, o);
  p.own = { top: 'top' in o, pants: 'pants' in o, hat: 'hat' in o }; if (p.path) { pathLen(p.path); p.s = r() * p.path.len; } if (p.still && p.pos.y === 0) p.pos.y = groundHeight(p.pos.x, p.pos.z); PEOPLE.list.push(p); return p;
}
function buildCast() {
  const r = mulberry32(4242);
  // Main Street sidewalks: the busiest place in town by day, a few stragglers at night
  for (let k = 0; k < 40; k++) { const c = -130 + r() * 260, half = 30 + r() * 70; person({ path: mainPath(k % 2 ? 1 : -1, Math.max(-194, c - half), Math.min(194, c + half)), hours: k < 24 ? [7.5, 19.5] : k < 34 ? [9, 22.5] : [11, 24.8], dir: k % 3 ? 1 : -1, browse: true }); }
  for (let k = 0; k < 3; k++) person({ path: mainPath(k % 2 ? -1 : 1), hours: [6.5, 18], scale: 0.72, speed: 1.5, kid: true, hat: null, top: pick([0xc86a1a, 0x3a6a9a, 0x8a2a22, 0x2a7a4a]) });
  // residential streets
  const res = [['hemlock', 1], ['hemlock', -1], ['cedar', 1], ['water', -1], ['water', 1], ['west2', 1], ['west4', -1], ['east1', 1], ['sandpiper', 1], ['alder', -1], ['east5', -1], ['spruce', 1]];
  res.forEach(([id, sd], k) => person({ path: roadPath(id, sd), hours: k % 3 === 0 ? [6.5, 10] : k % 3 === 1 ? [9, 18.5] : [15.5, 21], dog: k % 2 === 0 }));
  person({ path: roadPath('front', -1, 0.8), hours: [6.2, 8.6], speed: 2.9, jog: true, top: 0x8a2a22, pants: 0x1a1a1a, hat: null });
  person({ path: roadPath('front', -1, 0.8), hours: [17, 19.2], speed: 2.7, jog: true, top: 0xd8d4cc, pants: 0x2a3a5a });
  person({ path: roadPath('water', 1, 0.9), hours: [22.3, 26.5], speed: 1.05, top: 0x1a1a1a, pants: 0x1c2434, hat: 0x1a1a1a, night: true });
  // people who stay put
  const st = (pos, yaw, hours, mode, extra = {}) => person(Object.assign({ pos: pos.clone(), yaw, hours, mode, still: true }, extra));
  if (PARK.benches) PARK.benches.forEach((b, i) => st(b.clone().setY(0.15), Math.atan2(-Math.sign(b.x), 0), i ? [10, 17] : [12, 19.5], 'sit', { top: i ? 0x6a3a2a : 0x3a4a6a, hair: 0xb0a890 }));
  { const rialto = SHOPS.find((s) => /GUTTED SALMON/i.test(s.s.sign || '')) || SHOPS[Math.floor(SHOPS.length / 2)]; const p = rialto.F.P(rialto.s.w / 2 - 0.7, 0.0, 0.9); st(p, Math.atan2(-Math.sign(p.x), 0.3), [19, 25.3], 'smoke', { top: 0x2a2a2a, hat: 0x1c2a44 }); const p2 = rialto.F.P(-rialto.s.w / 2 + 1.2, 0.0, 1.4); st(p2, Math.atan2(-Math.sign(p2.x), -0.4), [20, 24], 'idle', { top: 0x5a1a22 }); }
  st(MARINA.fish.clone(), Math.PI, [5, 11.5], 'fish', { top: 0xc8a020, hat: 0xc8a020 });
  st(new THREE.Vector3(23.2, 0, -240.55), 0.4, [6, 23], 'idle', { kind: 'overall', hatKind: 'cap', top: 0x8a6a40, hat: 0x8a2a22 });
  st(new THREE.Vector3(CANNERY.pos.x - 24.5, CANNERY.pos.y + 0.18, CANNERY.pos.z + 8), -Math.PI / 2, [16, 23.5], 'smoke', { top: 0x3a5a5a, hat: 0x1a1a1a });
  if (DINER.F) { const D = DINER, fy = D.floorY, b2 = D.seats.booths[1], b4 = D.seats.booths[3];
    st(D.F.P(-3.2, 0, -10.2), Math.PI / 2, [6, 22], 'idle', { kind: 'june', stance: 3, top: 0x7aa8a0, pants: 0x2a2a2a, hair: 0x6a3a1a, hat: null, scale: 0.98 });                       // June, behind the counter
    if (MOTEL.pos.lorraine) { const M = MOTEL;                                                                                          // Lorraine, behind the glass, with the fishing show on
      st(M.pos.lorraine, M.ry - Math.PI / 2, [7, 23], 'sit', { kind: 'lorraine', seatH: 0.5, top: 0x5a83b4, pants: 0x4a3a34, hair: 0xb58c5e, hat: null, scale: 1 });
      st(M.F.P(-9.6, 0.0, -24.8).setY(groundHeight(M.F.P(-9.6, 0, -24.8).x, M.F.P(-9.6, 0, -24.8).z) + 0.05), M.ry + Math.PI * 0.8, [18.2, 23.4], 'smoke', { kind: 'logger', hatKind: 'cap', top: 0x4a5a3a, pants: 0x2a2a2a, hat: 0x2f4a36 }); }          // a logger by his truck, smoking in the rain
    st(b2.a, Math.PI, [6.5, 21.5], 'sit', { kind: 'logger', hatKind: 'cap', desk: 0.77, seatH: 0.52, top: 0x7a2620, hat: 0x2f4a36 }); st(b2.b, 0, [6.5, 21.5], 'sit', { kind: 'elder', desk: 0.77, seatH: 0.52, top: 0x3a4a3a, hat: 0x5e4a30, hatKind: 'beanie' }); // two loggers
    st(b4.a, Math.PI, [7, 19.5], 'sit', { kind: 'oldman', desk: 0.77, seatH: 0.52, top: 0x5a5a62, hair: 0xb0a890, hat: null }); st(b4.b, 0, [7, 19.5], 'sit', { kind: 'granny', desk: 0.77, seatH: 0.52, top: 0x7a5a5a, hair: 0xc8c0b0, hat: null }); // the old couple who never speak
    st(D.seats.counter[4], -Math.PI / 2, [11, 21], 'sit', { kind: 'clear', desk: 1.08, seatH: 0.8, top: 0x8ea8b8, pants: 0xd8d4c8, hat: null }); }                     // the man in the Clearwater sweater, with his celery
  if (CHECK.eli.lengthSq() > 0) { const e = CHECK.man = st(CHECK.eli.clone(), CHECK.eliYaw, [0, 24], 'flash', { top: 0xd8b020, pants: 0x2a2a2a, hat: 0xd8b020 }); const f = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw));
    e.lamp = addAnchor({ pos: e.pos.clone().add(new THREE.Vector3(-f.z * 0.2, 1.02, f.x * 0.2)).addScaledVector(f, 0.62), dir: f.clone().setY(-0.33).normalize(), color: new THREE.Color(1, 0.9, 0.72), power: 13, angle: 0.4, penumbra: 1, distance: 24, glow: 0.08, kind: 'flashlight', group: 'street' }); }
  // porch sitters at dusk
  let ps = 0; const chairs = [];
  for (const h of HOUSES) { if (ps >= 7 || h.abandoned || h.porch === 'stoop' || r() > 0.08) continue; const F = new Frame(h.x, h.floorY, h.z, h.ang); st(F.P(h.doorX + 1.35, -0.04, 1.02), h.ang, ps % 2 ? [16, 21.5] : [7, 9.5], 'sit', { seatH: 0.44 });
    // the porch chair under them: a seat, a back, four legs and two arms (a plain kitchen chair carried out)
    const bx = (w, hh, d, x, y, z) => { const g = new THREE.BoxGeometry(w, hh, d); g.translate(x, y, z); g.applyMatrix4(F.m); chairs.push(g.toNonIndexed()); }, cx = h.doorX + 1.35, cz = 1.0;
    bx(0.5, 0.05, 0.48, cx, -0.04 + 0.42, cz); bx(0.5, 0.52, 0.04, cx, -0.04 + 0.7, cz - 0.24); for (const sx of [-0.22, 0.22]) { for (const sz of [-0.21, 0.21]) bx(0.04, 0.4, 0.04, cx + sx, -0.04 + 0.2, cz + sz); bx(0.04, 0.04, 0.44, cx + sx * 1.15, -0.04 + 0.62, cz); } ps++; }
  if (chairs.length) { const m = new THREE.Mesh(BGU.mergeGeometries(chairs.map((g) => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); return g; }), false), new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: 0.9 })); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  PEOPLE.sitters = ps; schoolFolk(st);
  for (const p of PEOPLE.list) if (p.path) { p.path = clearPath(p.path); p.s = Math.min(p.s, p.path.len); }
  PEOPLE.list.forEach((p) => { if (p.dog) PEOPLE.dogs.push({ owner: p, pos: new THREE.Vector3(), yaw: 0, phase: 0, col: pick(PAL.dog), size: 0.8 + Math.random() * 0.5 }); });
  // the Watcher: never on a schedule anyone wrote down
  const spots = [];
  if (CEMETERY.watch) spots.push(CEMETERY.watch.clone());
  { const a = ROADS.find((x) => x.spec.id === 'alder'), e = a.S[a.S.length - 1]; spots.push(new THREE.Vector3(e.x + e.tx * 34, 0, e.z + e.tz * 34)); }
  { const s = ROADS.find((x) => x.spec.id === 'spruce'), e = s.S[s.S.length - 1]; spots.push(new THREE.Vector3(e.x - e.tz * 16, 0, e.z + e.tx * 16)); }
  spots.push(MILL.burner.clone().add(new THREE.Vector3(-14, 0, 8)), new THREE.Vector3(84, 0, 132), new THREE.Vector3(-66, 0, -300));
  for (const h of HOUSES) if (spots.length < 14 && Math.random() < 0.05) { const F = new Frame(h.x, h.floorY, h.z, h.ang), p = F.P(0, 0, -h.d - 22); if (occGet(p.x, p.z) === 0) spots.push(p.setY(0)); }
  PEOPLE.watcher = person({ pos: spots[0].clone().setY(0), mode: 'watch', still: true, hours: [21, 29.5], top: 0x050505, pants: 0x050505, skin: 0x0a0a0a, hair: 0x050505, hat: null, scale: 1.17, thin: true, spots, spot: 0, seen: 0, gone: 0 });
}
// ---------- the sheriff's cruiser rides with the traffic ----------
function sheriffize() {
  const c = TRAFFIC.cars[0]; if (!c) return; c.sheriff = true; c.vmax *= 0.8;
  const bar = new THREE.Group(); const mk = (col, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.0, roughness: 0.3 })); m.position.set(x, 1.5, -0.28); bar.add(m); return m; };
  { const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.24), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6 })); base.position.set(0, 1.44, -0.28); bar.add(base); }
  c.barR = mk(0xff2010, -0.28); c.barB = mk(0x1040ff, 0.28); c.mesh.add(bar);
  c.red = addAnchor({ pos: new THREE.Vector3(), color: new THREE.Color(1, 0.08, 0.05), power: 60, distance: 22, glow: 0.4, kind: 'siren', group: 'car' });
  c.blue = addAnchor({ pos: new THREE.Vector3(), color: new THREE.Color(0.1, 0.25, 1), power: 70, distance: 22, glow: 0.4, kind: 'siren', group: 'car' });
}
// ---------- animation ----------
const _M = new THREE.Matrix4(), _P = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _C = new THREE.Color(), _Z = new THREE.Matrix4().makeScale(0, 0, 0);
const PC = {}; function pcReset() { for (const k in PEOPLE.meshes) PC[k] = 0; }
function put(k, m, col) { const mesh = PEOPLE.meshes[k], i = PC[k]++; if (i >= mesh.instanceMatrix.count) return; mesh.setMatrixAt(i, m); if (col !== undefined) mesh.setColorAt(i, _C.setHex(col)); }
function rel(base, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _E.set(rx, ry, rz, 'YXZ'); _Q.setFromEuler(_E); _P.compose(_V.set(x, y, z), _Q, _S.set(sx, sy, sz)); return base.clone().multiply(_P); }
function drawPerson(p, t) {
  const k = p.scale, base = new THREE.Matrix4().compose(p.pos, _Q.setFromAxisAngle(UP, p.yaw), _S.set(k * (p.thin ? 0.82 : 1), k, k * (p.thin ? 0.82 : 1)));
  const walking = p.moving, jog = p.jog && walking, sit = p.mode === 'sit', ph = p.phase;
  const amp = walking ? (jog ? 0.75 : 0.42) : 0, sw = Math.sin(ph) * amp, bob = walking ? Math.abs(Math.cos(ph)) * (jog ? 0.06 : 0.03) : Math.sin(t * 1.3 + p.yaw) * 0.004;
  const hipY = sit ? (p.seatH ?? 0.45) + 0.05 : 0.95 + bob, lean = jog ? 0.18 : walking ? 0.04 : 0;
  put('hips', rel(base, 0, hipY, 0), p.pants);
  const torso = rel(base, 0, hipY + 0.27, 0, lean); put('torso', torso.clone().multiply(new THREE.Matrix4().makeScale(1, 1, 0.68)), p.top);
  const headYaw = p.mode === 'watch' ? 0 : Math.sin(t * 0.37 + p.phase) * (walking ? 0.15 : 0.6) + p.look;
  const head = rel(base, 0, hipY + 0.7, lean * 0.4, 0, headYaw); put('head', head, p.skin); put('hat', rel(head, 0, 0.015, 0, -0.1), p.hat ?? p.hair);
  for (const s of [-1, 1]) {
    const flat = sit && (p.seatH ?? 0.45) < 0.2, legA = sit ? 1.45 : sw * s, knee = sit ? (flat ? 0.12 : 1.45) : walking ? Math.max(0, Math.sin(ph * 1 + (s > 0 ? 0 : Math.PI) + 0.9)) * (jog ? 1.2 : 0.65) : 0.02;
    const thigh = rel(base, s * 0.09, hipY - 0.04, 0, -legA); put('thigh', thigh, p.pants);
    const shin = rel(thigh, 0, -0.42, 0, knee); put('shin', shin, p.pants); put('foot', rel(shin, 0, -0.42, 0, sit ? -0.2 : -knee * 0.4), 0x1a1612);
    let armA = walking ? -sw * s * 0.85 : 0.06, foreA = walking ? (jog ? -1.3 : -0.25) : -0.12, armZ = s * 0.1;
    if (p.mode === 'smoke' && s > 0) { armA = -0.35; foreA = -2.1; armZ = 0.05; }
    if (p.mode === 'fish' && s > 0) { armA = -0.9; foreA = -0.6; }
    if (p.mode === 'flash' && s > 0) { armA = -1.05; foreA = -0.25; armZ = 0.02; }
    if (sit) { armA = -0.35; foreA = -0.7; }
    if (p.mode === 'watch') { armA = 0; foreA = 0; armZ = s * 0.04; }
    const arm = rel(torso, s * 0.2, 0.2, 0, armA, 0, armZ); put('arm', arm, p.top);
    const fore = rel(arm, 0, -0.3, 0, foreA); put('fore', fore, p.mode === 'watch' ? 0x050505 : (p.jog ? p.skin : p.top));
    if (p.mode === 'smoke' && s > 0) { const e = rel(fore, 0, -0.29, 0.04); put('ember', e); }
    if (p.mode === 'fish' && s > 0) put('leash', rel(fore, 0, -0.28, 0, -0.5, 0, 0, 1, 1, 3.2), 0x3a3026);
    if (p.dogRef && s < 0) (p.hand || (p.hand = new THREE.Vector3())).setFromMatrixPosition(rel(fore, 0, -0.28, 0));
  }
}
function updatePeople(dt) {
  if (!PEOPLE.meshes.hips) return; FOLK.dt = dt;
  const t = U.time.value, h = STATE.hour, cam = ME; pcReset(); if (SHADES.m) SHADES.m.count = 0; if (FOLK.on) folkBegin();
  for (const p of LAB.on ? LAB.list : PEOPLE.list) {   // the animation lab shows one body and nobody else: 08kb_lab.js
    if (p.drive && !LAB.on) { p.active = false; continue; }   // drivers are drawn with their cars
    let on = isOnHours(h, p.hours) && (!p.night || STATE.rain < 0.9) && (p.still || STATE.rain < 0.85 || p.browse) && (!p.when || p.when());
    if (p.mode === 'watch') on = on && updateWatcher(p, dt);
    p.active = on; if (!on) continue;
    p.moving = false; if (p.flee > 0) p.flee -= dt;   // a gun went off: 08ha_guns.js
    if (p.path) {
      if (p.wait > 0) { p.wait -= dt; p.look = p.meet > 0 ? lerp(p.look || 0, clamp(p.face || 0, -0.9, 0.9), 1 - Math.exp(-dt * 6)) : Math.sin(t * 0.5 + p.phase * 3) * 0.7; } else { p.look = 0; if (p.browse && !(p.flee > 0) && Math.random() < dt * 0.04) p.wait = 3 + Math.random() * 7; }
      // getting going, slowing down before the end of the way, and no step before he faces it
      const left = p.dir > 0 ? p.path.len - p.s : p.s, face = p.face ?? 0, go = p.wait > 0 || p.blocked || Math.abs(face) > 1 ? 0 : Math.min(p.flee > 0 ? 3.5 * (PACEOF[p.kind] || 1) : p.speed * (PACEOF[p.kind] || 1), Math.max(0.42, Math.sqrt(1.7 * Math.max(0, left)))) * Math.max(0.3, Math.cos(face)) * p.dir; const pull = dt * (p.blocked ? 5 : p.flee > 0 ? 3.4 : 2.1); const was = p.vs ?? go; p.vs = was + clamp(go - was, -pull, pull);
      if (go !== 0 || !FOLK.on) p.halt = null; else if (p.halt) { const h = p.halt, rem = Math.max(0, h.s - Math.abs(was) * dt); h.s = rem; p.vs = rem < 0.004 ? 0 : h.d * Math.min(rem / dt, Math.sqrt(2 * h.a * rem)); } else if (Math.abs(was) > 0.25 && p.g && p.g.on && t - p.g.now < 0.2 && !p.blocked && FOLK.kinds[p.kind]) { const g = p.g, l = Math.hypot(g.vx, g.vz) || 1, room = was > 0 ? p.path.len - p.s : p.s, s = Math.min(room, haltRun(p, FOLK.kinds[p.kind], was * was / 4.2, g.vx / l, g.vz / l)); if (s > 0.03) { p.halt = { x: 0, z: 0, ux: g.vx / l, uz: g.vz / l, s, d: Math.sign(was), a: was * was / (2 * s) }; p.vs = was; } }   // he finishes his step: 07eb_walk.js
      p.s = clamp(p.s + p.vs * dt, 0, p.path.len); p.v = Math.abs(p.vs); p.moving = p.v > 0.12; if (!FOLK.on) p.phase += p.vs * dt * 4.4; if (left < 0.06 && p.wait <= 0) { p.dir *= -1; p.wait = 1.2 + Math.random() * 4 + Math.max(0, p.flee || 0); }
      const yaw = p.walkYaw = pathAt(p.path, p.s, p.pos); if (!DRIVE.on && !LAB.on && Math.abs(p.pos.x - cam.x) < 9 && Math.abs(p.pos.z - cam.z) < 9) stepRound(p, cam, dt); else p.o = p.os = 0, p.blocked = false; { const way = yaw + (p.dir < 0 ? Math.PI : 0) + (p.wait > 0 && p.browse ? Math.sign(p.pos.x) * Math.PI / 2 : 0), to = p.meet > 0 ? meetTurn(p, dt) : way; if (p.yr === undefined) { p.yaw = to; p.yr = 0; } p.face = wrapA(to - p.yaw); p.yr += (clamp(p.face * 4, -2.6, 2.6) - p.yr) * (1 - Math.exp(-dt * 7)); p.yaw = wrapA(p.yaw + p.yr * dt); if (p.halt) { p.halt.x = p.pos.x + p.halt.ux * p.halt.s; p.halt.z = p.pos.z + p.halt.uz * p.halt.s; } }   // he turns, with steps, at a pace a person can
      { const y = groundHeight(p.pos.x, p.pos.z); p.ys = p.ys === undefined || Math.abs(y - p.ys) > 0.7 ? y : walkRise(p, y, p.ys, Math.abs(p.vs || 0) * dt, dt); p.pos.y = p.ys; }
    } else { if (p.meet > 0) meetTurn(p, dt); if (!p.still) p.pos.y = groundHeight(p.pos.x, p.pos.z); }
    if (DRIVE.moved && p.mode !== 'sit' && p.mode !== 'watch') carDodge(p, dt);
    const d2 = p.pos.distanceToSquared(cam); if (d2 > 260 * 260 || (d2 > 150 && !inSight(p.pos.x, p.pos.y + 1, p.pos.z, p.dogRef ? 4 : 1.7))) continue;
    if (FOLK.on) drawFolk(p, t, d2); else drawPerson(p, t);
  }
  if (!LAB.on) { drownDraw(t); updateDogs(dt); }
  for (const k in PEOPLE.meshes) { const m = PEOPLE.meshes[k]; m.count = Math.min(PC[k], m.instanceMatrix.count); sendRows(m); }
  drawHero(t); if (FOLK.on && !LAB.on) { strangerDraw(); storyDraw(t); } sightDraw(t); if (FOLK.on) { if (!LAB.on) drawDrivers(t); folkEnd(); } sendShades();
  PEOPLE.meshes.ember.material.color.setRGB(1.5, 0.2 + 0.1 * Math.sin(t * 3), 0.05);
}
// ---------- manners: walkers step round you, and give you a look as they pass ----------
function stepRound(p, cam, dt) {
  const s = p.dir < 0 ? -1 : 1, yaw = p.walkYaw + (s < 0 ? Math.PI : 0), fx = Math.sin(yaw), fz = Math.cos(yaw), nx = fz, nz = -fx, dx = cam.x - p.pos.x, dz = cam.z - p.pos.z, along = dx * fx + dz * fz, lat = dx * nx + dz * nz, up = cam.y - groundHeight(p.pos.x, p.pos.z, cam.y);
  let want = 0; p.blocked = false; const R = 0.95, o = p.o || 0;
  if (up > 0.2 && up < 2.9 && along > -1.1 && along < 3.2 + p.speed * 1.5 && Math.abs(lat) < R + 0.05) {
    if (!p.os || along > 1.2 && Math.abs(lat + p.os * R) > 1.9) { const pref = lat > 0 ? -1 : 1, ok = (sg) => { const q = lat + sg * R, x = p.pos.x + fx * along + nx * q, z = p.pos.z + fz * along + nz * q; if (Math.abs(q) > 1.8 || Math.abs(groundHeight(x, z, cam.y) - groundHeight(p.pos.x, p.pos.z, cam.y)) > 0.3) return false; for (const c of COLLIDERS) if (x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3 && gapTo(c, x, z) < 0.28 && (!c.on || c.on())) return false; return true; }; p.os = ok(pref) ? pref : ok(-pref) ? -pref : 0; }
    if (p.os) want = lat + p.os * R; else if (along > 0 && along < 1.5) p.blocked = true;
  } else p.os = 0;
  p.o = Math.hypot(along, lat - o) < 0.6 && want ? want : o + clamp(want - o, -dt * 1.1, dt * 1.1); p.pos.x += nx * p.o; p.pos.z += nz * p.o;
  if (along > 0.2 && along < 5 && Math.abs(lat) < 3 && up < 2.9) p.look = clamp(((Math.atan2(cam.x - p.pos.x, cam.z - p.pos.z) - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, -1, 1) * smooth(5, 3, along) * 0.8;
}
function bumpPeople(q, r = 0.62) { for (const p of PEOPLE.list) if (p.active && !p.drive && Math.abs(q.y - 1 - p.pos.y) < 1.5) { const dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-3) { q.x += dx / d * (r - d); q.z += dz / d * (r - d); } } }
function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
function updateWatcher(p, dt) { // stands where the woods begin and watches you; never there when you get close
  const cam = ME; if (p.gone > 0) { p.gone -= dt; return false; }
  const sp = p.spots[p.spot]; p.pos.set(sp.x, groundHeight(sp.x, sp.z), sp.z);
  const to = new THREE.Vector3().subVectors(cam, p.pos), dist = to.length(); p.yaw = Math.atan2(to.x, to.z);
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); const looking = fwd.dot(to.clone().normalize().negate()) > 0.93;
  if (dist < 26 || (looking && (p.seen += dt) > 3.5) || dist > 170) { if (dist < 170) { p.gone = 40 + Math.random() * 80; p.seen = 0; } p.spot = (p.spot + 1 + Math.floor(Math.random() * (p.spots.length - 1))) % p.spots.length; return false; }
  return true;
}
function buildTownsfolk() { buildPeopleMeshes(); buildCast(); buildFolk(); if (FOLK.on) PEOPLE.list.forEach(castFolk); sheriffize(); buildPack(); }

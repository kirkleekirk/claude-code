
// =====================================================================================
// LIFE — townsfolk on schedules (walkers, dog walkers, a jogger, bench sitters, porch sitters,
// a smoker outside the Rialto, a fisherman, the man at the pumps), the sheriff's cruiser,
// crows on the wires, and the Watcher at the edge of the woods
// =====================================================================================
const PEOPLE = { list: [], meshes: {}, dogs: [], perched: [], perchGroups: [], watcher: null, N: 90, ND: 10 };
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
    dbody: (() => { const g = new THREE.CapsuleGeometry(0.15, 0.42, 4, 8); g.rotateX(Math.PI / 2); return g; })(), dhead: (() => { const g = new THREE.BoxGeometry(0.16, 0.16, 0.24); g.translate(0, 0, 0.06); return g; })(),
    dleg: top(new THREE.CapsuleGeometry(0.035, 0.24, 3, 6), 0.3), dtail: (() => { const g = new THREE.CapsuleGeometry(0.025, 0.24, 3, 5); g.translate(0, 0.14, 0); return g; })(),
    ember: new THREE.SphereGeometry(0.012, 6, 4), leash: (() => { const g = new THREE.BoxGeometry(0.008, 0.008, 1); g.translate(0, 0, 0.5); return g; })(),
  };
}
const PART_COUNT = { hips: 1, torso: 1, head: 1, hat: 1, arm: 2, fore: 2, thigh: 2, shin: 2, foot: 2, ember: 1, leash: 1 };
function buildPeopleMeshes() {
  const G = partGeos();
  const mk = (k, n, mat) => { const m = new THREE.InstancedMesh(G[k], mat || new THREE.MeshStandardMaterial({ roughness: 0.85 }), n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.setColorAt(0, _white); scene.add(m); PEOPLE.meshes[k] = m; };
  for (const [k, c] of Object.entries(PART_COUNT)) mk(k, PEOPLE.N * c, k === 'ember' ? new THREE.MeshBasicMaterial({ color: 0xff6020 }) : k === 'leash' ? new THREE.MeshStandardMaterial({ color: 0x8a2a22 }) : null);
  mk('dbody', PEOPLE.ND); mk('dhead', PEOPLE.ND); mk('dleg', PEOPLE.ND * 4); mk('dtail', PEOPLE.ND);
  PEOPLE.meshes.ember.castShadow = false; PEOPLE.meshes.leash.castShadow = false;
}
// ---------- paths ----------
function roadPath(id, side, off = 0.9) { const rd = ROADS.find((r) => r.spec.id === id); return rd.S.map((q) => new THREE.Vector3(q.x - q.tz * side * (rd.spec.half + off), 0, q.z + q.tx * side * (rd.spec.half + off))); }
function mainPath(side, z0 = -194, z1 = 194) { const P = []; for (let z = z0; z <= z1; z += 4) P.push(new THREE.Vector3(side * (7.2 + Math.random() * 0.9), 0.15, z)); return P; }
function pathLen(P) { let s = 0; P[0].s = 0; for (let i = 1; i < P.length; i++) { s += P[i].distanceTo(P[i - 1]); P[i].s = s; } P.len = s; return P; }
function pathAt(P, s, out) { s = clamp(s, 0, P.len); let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; } const a = P[lo], b = P[hi], t = (s - a.s) / Math.max(1e-4, b.s - a.s); out.set(lerp(a.x, b.x, t), 0, lerp(a.z, b.z, t)); return Math.atan2(b.x - a.x, b.z - a.z); }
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
  st(new THREE.Vector3(MARINA.x0 - 12.5, 0.65, MARINA.z + 1.1), Math.PI / 2, [5, 11.5], 'fish', { top: 0xc8a020, hat: 0xc8a020 });
  st(new THREE.Vector3(23.2, 0, -241.5), 0.4, [6, 23], 'idle', { top: 0x8a6a40, hat: 0x8a2a22 });
  st(new THREE.Vector3(CANNERY.pos.x - 24.5, CANNERY.pos.y + 0.18, CANNERY.pos.z + 8), -Math.PI / 2, [16, 23.5], 'smoke', { top: 0x3a5a5a, hat: 0x1a1a1a });
  if (DINER.F) { const D = DINER, fy = D.floorY, b2 = D.seats.booths[1], b4 = D.seats.booths[3];
    st(D.F.P(-3.2, 0, -9.3), Math.PI / 2, [6, 22], 'idle', { kind: 'june', stance: 3, top: 0x7aa8a0, pants: 0x2a2a2a, hair: 0x6a3a1a, hat: null, scale: 0.98 });                       // June, behind the counter
    if (MOTEL.pos.lorraine) { const M = MOTEL;                                                                                          // Lorraine, behind the glass, with the fishing show on
      st(M.pos.lorraine, M.ry - Math.PI / 2, [7, 23], 'sit', { kind: 'granny', seatH: 0.5, top: 0x6a3a4c, pants: 0x2a2a3a, hair: 0xc8c0b0, hat: null, scale: 1 });
      st(M.F.P(-9.6, 0.0, -24.8), M.ry + Math.PI * 0.8, [18.2, 23.4], 'smoke', { kind: 'logger', hatKind: 'cap', top: 0x4a5a3a, pants: 0x2a2a2a, hat: 0x2f4a36 }); }          // a logger by his truck, smoking in the rain
    st(b2.a, Math.PI, [6.5, 21.5], 'sit', { kind: 'logger', hatKind: 'cap', desk: 0.77, seatH: 0.52, top: 0x7a2620, hat: 0x2f4a36 }); st(b2.b, 0, [6.5, 21.5], 'sit', { kind: 'elder', desk: 0.77, seatH: 0.52, top: 0x3a4a3a, hat: 0x5e4a30, hatKind: 'beanie' }); // two loggers
    st(b4.a, Math.PI, [7, 19.5], 'sit', { kind: 'oldman', desk: 0.77, seatH: 0.52, top: 0x5a5a62, hair: 0xb0a890, hat: null }); st(b4.b, 0, [7, 19.5], 'sit', { kind: 'granny', desk: 0.77, seatH: 0.52, top: 0x7a5a5a, hair: 0xc8c0b0, hat: null }); // the old couple who never speak
    st(D.seats.counter[4], -Math.PI / 2, [11, 21], 'sit', { kind: 'clear', desk: 1.08, seatH: 0.8, top: 0x8ea8b8, pants: 0xd8d4c8, hat: null }); }                     // the man in the Clearwater sweater, with his celery
  if (CHECK.eli.lengthSq() > 0) { const e = st(CHECK.eli.clone(), CHECK.eliYaw, [0, 24], 'flash', { top: 0xd8b020, pants: 0x2a2a2a, hat: 0xd8b020 }); const f = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw));
    addAnchor({ pos: e.pos.clone().add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(f, 0.55), dir: f.clone().setY(-0.45).normalize(), color: new THREE.Color(1, 0.95, 0.85), power: 55, angle: 0.3, penumbra: 0.6, distance: 24, glow: 0.08, kind: 'flashlight', group: 'street' }); }
  // porch sitters at dusk
  let ps = 0; const chairs = [];
  for (const h of HOUSES) { if (ps >= 7 || h.abandoned || h.porch === 'stoop' || r() > 0.08) continue; const F = new Frame(h.x, h.floorY, h.z, h.ang); st(F.P(h.doorX + 0.5, -0.04, 2.2), h.ang, ps % 2 ? [16, 21.5] : [7, 9.5], 'sit', { seatH: 0.44 });
    // the porch chair under them: a seat, a back, four legs and two arms (a plain kitchen chair carried out)
    const bx = (w, hh, d, x, y, z) => { const g = new THREE.BoxGeometry(w, hh, d); g.translate(x, y, z); g.applyMatrix4(F.m); chairs.push(g.toNonIndexed()); }, cx = h.doorX + 0.5, cz = 2.2 - 0.02;
    bx(0.5, 0.05, 0.48, cx, -0.04 + 0.42, cz); bx(0.5, 0.52, 0.04, cx, -0.04 + 0.7, cz - 0.24); for (const sx of [-0.22, 0.22]) { for (const sz of [-0.21, 0.21]) bx(0.04, 0.4, 0.04, cx + sx, -0.04 + 0.2, cz + sz); bx(0.04, 0.04, 0.44, cx + sx * 1.15, -0.04 + 0.62, cz); } ps++; }
  if (chairs.length) { const m = new THREE.Mesh(BGU.mergeGeometries(chairs.map((g) => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); return g; }), false), new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: 0.9 })); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  PEOPLE.list.forEach((p) => { if (p.dog) PEOPLE.dogs.push({ owner: p, pos: new THREE.Vector3(), yaw: 0, phase: 0, col: pick(PAL.dog), size: 0.8 + Math.random() * 0.5 }); });
  // the Watcher: never on a schedule anyone wrote down
  const spots = [];
  if (CEMETERY.crypt) spots.push(CEMETERY.crypt.clone());
  { const a = ROADS.find((x) => x.spec.id === 'alder'), e = a.S[a.S.length - 1]; spots.push(new THREE.Vector3(e.x + e.tx * 34, 0, e.z + e.tz * 34)); }
  { const s = ROADS.find((x) => x.spec.id === 'spruce'), e = s.S[s.S.length - 1]; spots.push(new THREE.Vector3(e.x - e.tz * 16, 0, e.z + e.tx * 16)); }
  spots.push(MILL.burner.clone().add(new THREE.Vector3(-14, 0, 8)), new THREE.Vector3(84, 0, 132), new THREE.Vector3(-66, 0, -300));
  for (const h of HOUSES) if (spots.length < 14 && Math.random() < 0.05) { const F = new Frame(h.x, h.floorY, h.z, h.ang), p = F.P(0, 0, -h.d - 22); if (occGet(p.x, p.z) === 0) spots.push(p.setY(0)); }
  PEOPLE.watcher = person({ pos: spots[0].clone(), mode: 'watch', still: true, hours: [21, 29.5], top: 0x050505, pants: 0x050505, skin: 0x0a0a0a, hair: 0x050505, hat: null, scale: 1.17, thin: true, spots, spot: 0, seen: 0, gone: 0 });
}
// ---------- the sheriff's cruiser rides with the traffic ----------
function sheriffize() {
  const c = TRAFFIC.cars[0]; if (!c) return; c.sheriff = true; c.vmax *= 0.8;
  const bar = new THREE.Group(); const mk = (col, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.0, roughness: 0.3 })); m.position.set(x, 1.5, -0.28); bar.add(m); return m; };
  { const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.24), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6 })); base.position.set(0, 1.44, -0.28); bar.add(base); }
  c.barR = mk(0xff2010, -0.28); c.barB = mk(0x1040ff, 0.28); c.mesh.add(bar);
  c.mesh.material = c.mesh.material.slice(); c.mesh.material[0] = new THREE.MeshPhysicalMaterial({ color: 0xe8e8e4, roughness: 0.38, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 });
  c.red = addAnchor({ pos: new THREE.Vector3(), color: new THREE.Color(1, 0.08, 0.05), power: 60, distance: 22, glow: 0.4, kind: 'siren', group: 'car' });
  c.blue = addAnchor({ pos: new THREE.Vector3(), color: new THREE.Color(0.1, 0.25, 1), power: 70, distance: 22, glow: 0.4, kind: 'siren', group: 'car' });
}
// ---------- crows on the wires ----------
function perchGeo() { const b = new THREE.SphereGeometry(0.09, 8, 6); b.scale(0.8, 0.9, 1.6); const h = new THREE.SphereGeometry(0.055, 8, 6); h.translate(0, 0.07, 0.12); const t = new THREE.BoxGeometry(0.06, 0.02, 0.16); t.translate(0, -0.03, -0.18); t.rotateX(0.5);
  return BGU.mergeGeometries([b, h, t].map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal'].includes(a)) n.deleteAttribute(a); return n; }), false); }
function buildPerched() {
  const r = mulberry32(31337), list = [];
  for (const w of WIRES) { if (w.r > 0.013 || r() > 0.07) continue; const n = 3 + Math.floor(r() * 7), g = { birds: [], c: w.pts[8].clone(), away: 0 };
    for (let k = 0; k < n; k++) { const t = 0.2 + r() * 0.6, i = Math.min(w.pts.length - 2, Math.floor(t * (w.pts.length - 1))), f = t * (w.pts.length - 1) - i, p = new THREE.Vector3().lerpVectors(w.pts[i], w.pts[i + 1], f); const d = new THREE.Vector3().subVectors(w.pts[i + 1], w.pts[i]);
      g.birds.push(list.length); list.push({ p: p.add(new THREE.Vector3(0, 0.08, 0)), yaw: Math.atan2(d.x, d.z) + Math.PI / 2 * (r() < 0.5 ? 1 : -1) + (r() - 0.5) * 0.4 }); }
    PEOPLE.perchGroups.push(g); }
  PEOPLE.perched = list;
  const m = new THREE.InstancedMesh(perchGeo(), new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.6 }), Math.max(1, list.length)); m.frustumCulled = false; scene.add(m); PEOPLE.perchMesh = m;
}
// ---------- animation ----------
const _M = new THREE.Matrix4(), _P = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _V = new THREE.Vector3(), _S = new THREE.Vector3(), _C = new THREE.Color(), _Z = new THREE.Matrix4().makeScale(0, 0, 0);
const PC = {}; function pcReset() { for (const k of Object.keys(PEOPLE.meshes)) PC[k] = 0; }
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
    if (p.mode === 'fish' && s > 0) put('leash', rel(fore, 0, -0.28, 0, -0.5, 0, 0, 1, 1, 3.2), undefined);
    if (p.dogRef && s < 0) { const hand = rel(fore, 0, -0.28, 0); const hp = new THREE.Vector3().setFromMatrixPosition(hand), dp = p.dogRef.pos.clone().add(new THREE.Vector3(0, 0.42 * p.dogRef.size, 0)); const d = dp.clone().sub(hp), L = d.length();
      const m = new THREE.Matrix4().lookAt(hp, dp, UP); m.setPosition(hp); m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); m.multiply(new THREE.Matrix4().makeScale(1, 1, L)); put('leash', m); }
  }
}
function drawDog(d, t) {
  const k = d.size, base = new THREE.Matrix4().compose(d.pos, _Q.setFromAxisAngle(UP, d.yaw), _S.set(k, k, k)), mv = d.moving, ph = d.phase;
  put('dbody', rel(base, 0, 0.42, 0), d.col); put('dhead', rel(base, 0, 0.58 + (mv ? Math.sin(ph * 2) * 0.01 : 0), 0.38, mv ? 0.15 : -0.05, mv ? 0 : Math.sin(t * 0.8) * 0.4), d.col);
  for (const [x, z, o] of [[-0.09, 0.24, 0], [0.09, 0.24, Math.PI], [-0.09, -0.24, Math.PI], [0.09, -0.24, 0]]) put('dleg', rel(base, x, 0.36, z, mv ? Math.sin(ph + o) * 0.6 : 0), d.col);
  put('dtail', rel(base, 0, 0.5, -0.36, -0.7 + Math.sin(t * (mv ? 9 : 4)) * 0.1, 0, Math.sin(t * 7) * 0.35), d.col);
}
function updatePeople(dt) {
  if (!PEOPLE.meshes.hips) return;
  const t = U.time.value, h = STATE.hour, cam = camera.position; pcReset(); if (FOLK.on) folkBegin();
  for (const p of PEOPLE.list) {
    let on = isOnHours(h, p.hours) && (!p.night || STATE.rain < 0.9) && (p.still || STATE.rain < 0.85 || p.browse);
    if (p.mode === 'watch') on = on && updateWatcher(p, dt);
    p.active = on; if (!on) continue;
    p.moving = false;
    if (p.path) {
      if (p.wait > 0) { p.wait -= dt; p.look = Math.sin(t * 0.5) * 0.8; }
      else { p.s += p.speed * dt * p.dir; p.moving = true; p.look = 0;
        if (p.s > p.path.len || p.s < 0) { p.dir *= -1; p.s = clamp(p.s, 0, p.path.len); p.wait = 1 + Math.random() * 4; }
        if (p.browse && Math.random() < dt * 0.04) p.wait = 3 + Math.random() * 7; }
      const yaw = pathAt(p.path, p.s, p.pos); p.yaw = lerpAngle(p.yaw, yaw + (p.dir < 0 ? Math.PI : 0) + (p.wait > 0 && p.browse ? Math.sign(p.pos.x) * Math.PI / 2 : 0), Math.min(1, dt * 5));
      p.pos.y = groundHeight(p.pos.x, p.pos.z) - (p.pos.x * p.pos.x < 100 && Math.abs(p.pos.z) < 201 ? 0 : 0.05);
      if (p.moving) p.phase += dt * p.speed * (p.jog ? 3 : 4.4) * (p.kid ? 1.3 : 1);
    } else if (!p.still) p.pos.y = groundHeight(p.pos.x, p.pos.z);
    const d2 = p.pos.distanceToSquared(cam); if (d2 > 260 * 260) continue;
    if (FOLK.on) drawFolk(p, t, d2); else drawPerson(p, t);
  }
  for (const d of PEOPLE.dogs) { const o = d.owner; if (!o.active) continue; o.dogRef = d;
    const back = new THREE.Vector3(-Math.sin(o.yaw) * 1.6 + Math.cos(o.yaw) * 0.7, 0, -Math.cos(o.yaw) * 1.6 - Math.sin(o.yaw) * 0.7).add(o.pos);
    if (d.pos.lengthSq() < 1) d.pos.copy(back); const dv = back.sub(d.pos), dist = dv.length(); d.moving = dist > 0.25;
    if (d.moving) { d.pos.addScaledVector(dv.normalize(), Math.min(dist, (o.speed + dist * 1.5) * dt)); d.yaw = lerpAngle(d.yaw, Math.atan2(dv.x, dv.z), Math.min(1, dt * 6)); d.phase += dt * 11; }
    d.pos.y = groundHeight(d.pos.x, d.pos.z); if (d.pos.distanceToSquared(cam) < 260 * 260) drawDog(d, t); }
  for (const [k, m] of Object.entries(PEOPLE.meshes)) { m.count = PC[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  if (FOLK.on) folkEnd();
  PEOPLE.meshes.ember.material.color.setRGB(1, 0.35 + 0.25 * Math.sin(t * 3), 0.1);
  updatePerched(dt);
}
function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
function updateWatcher(p, dt) { // stands where the woods begin and watches you; never there when you get close
  const cam = camera.position; if (p.gone > 0) { p.gone -= dt; return false; }
  const sp = p.spots[p.spot]; p.pos.set(sp.x, groundHeight(sp.x, sp.z), sp.z);
  const to = new THREE.Vector3().subVectors(cam, p.pos), dist = to.length(); p.yaw = Math.atan2(to.x, to.z);
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); const looking = fwd.dot(to.clone().normalize().negate()) > 0.93;
  if (dist < 26 || (looking && (p.seen += dt) > 3.5) || dist > 170) { if (dist < 170) { p.gone = 40 + Math.random() * 80; p.seen = 0; } p.spot = (p.spot + 1 + Math.floor(Math.random() * (p.spots.length - 1))) % p.spots.length; return false; }
  return true;
}
function updatePerched(dt) {
  const m = PEOPLE.perchMesh; if (!m) return; const day = isOnHours(STATE.hour, [7, 18.2]) && STATE.rain < 0.7, cam = camera.position, M = new THREE.Matrix4();
  for (const g of PEOPLE.perchGroups) { if (g.away > 0) g.away -= dt; if (day && g.away <= 0 && g.c.distanceTo(cam) < 11) g.away = 90; const vis = day && g.away <= 0;
    for (const i of g.birds) { const b = PEOPLE.perched[i]; if (vis) M.compose(b.p, _Q.setFromAxisAngle(UP, b.yaw + Math.sin(U.time.value * 0.7 + i) * 0.25), ONE); else M.copy(_Z); m.setMatrixAt(i, M); } }
  m.instanceMatrix.needsUpdate = true;
}
function buildTownsfolk() { buildPeopleMeshes(); buildCast(); buildFolk(); if (FOLK.on) PEOPLE.list.forEach(castFolk); sheriffize(); buildPerched(); }

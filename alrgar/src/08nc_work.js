// =====================================================================================
// WORK FOR HIS HANDS — everything he does while a button is held (HOLD, 08n_talk.js): he walks up to it, turns to it, and his left hand does it. The flashlight stays in the right one.
//   walkTo({ x, z, yaw, then })   he goes there by himself and turns that way; pushing the stick calls it off (not with firm: true)
//   WORK.kind: 'pry' (a tire iron at a lock), 'pour' (salt out of a can), 'dig' (a spade, both hands; WORK.lay is where his flashlight lies meanwhile)
// Also here: forcing Rook's door at night.
// =====================================================================================
const WORK = { kind: '', k: 0, t: 0, heave: 0, card: null, lay: null, bend: 0 };
function walkTo(g) { HERO.goal = Object.assign({ t: 0, max: 6 }, g); return true; }
function goalWalk(dt, f, s) {   // from the walking code: what the stick would have to say
  const H = HERO, G = H.goal; if (!G.firm && Math.hypot(f, s) > 0.35 || HP.by || HP.out || DRIVE.on || DRIVE.act) { H.goal = null; G.off?.(); return [f, s, false]; } G.t += dt; const dx = G.x - H.p.x, dz = G.z - H.p.z, d = Math.hypot(dx, dz);
  if (d < 0.05 || G.near || G.t > G.max) { G.near = true; if (G.yaw !== undefined) { H.toward = G.yaw; if (H.view === 2) { const o = wrapA(G.yaw + Math.PI - CAM.yaw); CAM.yaw = wrapA(CAM.yaw + clamp(o, -3 * dt, 3 * dt)); } }   /* through his eyes the eyes turn */ if (H.speed < 0.12 && (G.yaw === undefined || Math.abs(wrapA(G.yaw - H.yaw)) < 0.1 || G.t > G.max + 1.5)) { H.goal = null; G.then?.(); } return [0, 0, false]; }
  const m = clamp(d * 1.5, 0.2, G.pace || 0.85) / d, fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw); return [(dx * fx + dz * fz) * m, (dz * fx - dx * fz) * m, false];
}
function workStep(dt) {   // from holdStep's place in the step
  const W = WORK, a = HOLD.a, on = !!(a?.work && !HERO.goal); if (on) { if (W.kind !== a.work) { W.kind = a.work; W.t = 0; } W.t += dt; } W.k = clamp(W.k + (on ? dt / 0.45 : -dt / 0.4), 0, 1);
  if (on && W.kind === 'pry') { const h = Math.max(0, Math.sin(W.t * 4.4)) ** 2; if (h > 0.55 && W.heave <= 0.55) lockSound('pry'); W.heave = h; }
  let bend = 0; if (W.kind === 'dig') { const c = W.t / DIG.T % 1; bend = W.k * digLine(DIG.bend, c); if (on) { if (c > 0.17 && W.c <= 0.17) folkSound('dig', _lwA.set(ME.x, ME.y - 1.2, ME.z), 1); if (c > 0.68 && W.c <= 0.68) folkSound('throw', GRAVE.pile ? GRAVE.put(1.3, 0, 0.3) : ME, 1); W.c = c; } } W.bend += (bend - W.bend) * (1 - Math.exp(-dt * 14));
}
// one spadeful: stands ready, into the ground, his weight on it, up, over to the heap, back. t, where the left hand is (x, y, z), which way the blade points
const DIG = { T: 2.5, at: [[0, 0.06, 0.84, 0.38, 0.0, -0.8, 0.6], [0.09, 0.05, 0.9, 0.36, 0.0, -0.86, 0.5], [0.19, 0.03, 0.64, 0.46, 0.0, -0.84, 0.54], [0.3, 0.03, 0.6, 0.45, 0.0, -0.82, 0.57], [0.42, 0.06, 0.66, 0.52, 0.02, -0.4, 0.92], [0.54, 0.12, 0.84, 0.5, 0.2, -0.16, 0.96], [0.68, 0.2, 0.95, 0.46, 0.42, 0.06, 0.9], [0.76, 0.2, 0.92, 0.46, 0.44, -0.24, 0.86], [0.9, 0.09, 0.85, 0.4, 0.08, -0.7, 0.7], [1, 0.06, 0.84, 0.38, 0.0, -0.8, 0.6]], bend: [[0, 0.3], [0.09, 0.26], [0.19, 0.62], [0.3, 0.7], [0.42, 0.62], [0.54, 0.4], [0.68, 0.22], [0.8, 0.24], [1, 0.3]] };
function digLine(L, c, j = 1) { let i = 0; while (i < L.length - 2 && L[i + 1][0] < c) i++; const n = L.length - 1, p1 = L[i], p2 = L[i + 1], p0 = L[i ? i - 1 : n - 1], p3 = L[i + 2 > n ? 1 : i + 2], h = p2[0] - p1[0], k = clamp((c - p1[0]) / h, 0, 1), m1 = (p2[j] - p0[j]) / (((p1[0] - p0[0] + 1) % 1 || h) + h) * h, m2 = (p3[j] - p1[j]) / (((p3[0] - p2[0] + 1) % 1 || h) + h) * h, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * p1[j] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2[j] + (k3 - k2) * m2; }
function workPose(K, u) {   // from heroPose, in his own space
  const W = WORK, J = K.J, w = smooth(0, 1, W.k); if (w < 0.004) return; const free = 1 - smooth(0, 1, HERO.torch);
  if (W.kind === 'pry') { const h = W.heave, d = [-0.2 + 0.3 * h, 0.06, 0.96], b = [0.17 * u - 0.05 * h, 1.0 * u + 0.012 * Math.sin(W.t * 13) * h, 0.31 * u - 0.03 * h], L = tubeAt(K, 1, b, d, [-0.2, -0.5, 0.84]); if (free > 0.01) { const R = tubeAt(K, -1, [b[0] - d[0] * 0.13, b[1] - 0.008, b[2] - d[2] * 0.13], d, [0.25, -0.5, 0.82]); gripTo(J, -1, R, R, 1, w * free, -0.75, -0.55, -0.35); } gripTo(J, 1, L, L, 1, w, 0.8, -0.55, -0.3); }
  else if (W.kind === 'dig') { const c = W.t / DIG.T % 1, A = DIG.at, b = [1, 2, 3].map((j) => digLine(A, c, j) * u), d = [4, 5, 6].map((j) => digLine(A, c, j)), l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; const h = 0.44 * u, L = tubeAt(K, 1, b, d, [-0.5, -0.45, 0.6]), R = tubeAt(K, -1, [b[0] - d[0] * h, b[1] - d[1] * h, b[2] - d[2] * h], d, [0.55, -0.35, 0.6]); gripTo(J, -1, R, R, 1, w, -0.8, -0.35, -0.5); gripTo(J, 1, L, L, 1, w, 0.8, -0.5, -0.35); }
  else { const n = Math.sin(W.t * 2.1), L = tubeAt(K, 1, [0.2 * u + 0.1 * n, 0.8 * u, 0.36 * u], [0.12 * n, -0.86, 0.5], [0.1, -0.6, 0.8]); gripTo(J, 1, L, L, 1, w, 0.85, -0.45, -0.3); }
}
function workDraw() { const W = WORK; if (W.k < 0.35) return; const K = FOLK.kinds[HERO.body.kind]; if (W.kind === 'pry') FOLK.prop('tire', tubeIn(K, 1, heroM(7, _hdM), 0.17)); else if (W.kind === 'dig') FOLK.prop('spade', tubeIn(K, 1, heroM(7, _hdM), 0.5)); else if (W.kind === 'pour') FOLK.prop('shaker', tubeIn(K, 1, heroM(7, _hdM), 0.075)); }
function workProps(mk, turn, box, all, c) {   // from handyProps: a tire iron, 44 cm along +z, its flat end ahead; a round can of salt with its spout ahead
  const iron = c(0x2b2c2e), worn = c(0x6e7073), blue = c(0x23407a), white = c(0xd9d6cc), tin = c(0xa9abab), z = (g) => { g.rotateX(Math.PI / 2); return g; };
  const tire = all([z(turn([[0, 0], [0.0115, 0.002], [0.0125, 0.012], [0.0125, 0.03], [0.0085, 0.036]], worn)), z(turn([[0.0085, 0.036], [0.0085, 0.36], [0.0078, 0.385]], iron)), (() => { const g = box(0.0165, 0.0055, 0.07, 0, 0.0035, 0.415, worn); return g; })()]);
  const shaker = all([z(turn([[0, 0], [0.04, 0], [0.0415, 0.002], [0.0415, 0.006]], tin, 24)), z(turn([[0.0408, 0.006], [0.0408, 0.03]], blue, 24)), z(turn([[0.0409, 0.03], [0.0409, 0.095]], white, 24)), z(turn([[0.0408, 0.095], [0.0408, 0.142]], blue, 24)), z(turn([[0.0415, 0.142], [0.0415, 0.146], [0.039, 0.147], [0, 0.146]], tin, 24)), box(0.02, 0.011, 0.016, 0.017, 0, 0.152, tin)]);
  return { ...strangerProps(mk, turn, box, all, c), tire: mk(tire, 1), shaker: mk(shaker, 1) };
}

// ---------------------------------------------------------------- Rook's door, after nine. Once
function buildBreakIn() {
  const S = SHOPS.find((q) => q.s.room === 'hardware'); if (!S || !S.F.door) return; const F = S.F, D = F.door, lock = F.P(D.x + (D.hand > 0 ? -1 : 1) * (D.w / 2 - 0.08), 1.05, D.z + 0.05), in_ = (x, z) => F.P(D.x + (D.hand > 0 ? -1 : 1) * (D.w / 2 - 0.08) + x, 0, D.z + z), st = in_(-0.13, 0.62), face = F.P(D.x, 0, D.z - 1), yaw = Math.atan2(face.x - F.P(D.x, 0, D.z).x, face.z - F.P(D.x, 0, D.z).z);
  ACTIONS.push({ at: lock, r: 1.75, label: 'Force the lock', on: () => !rookOpen() && !(GAME.law.rob > 0) && LAW.mode !== 'talk' && !HANDY.kind, hold: 5.2, work: 'pry', stand: { x: st.x, z: st.z, yaw }, run: rookBreak });
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#cdbf9d'; g.fillRect(0, 0, 320, 200); const r = mulberry32(77); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,70,40' : '255,245,220'},.08)`; g.fillRect(r() * 320, r() * 200, 1 + r() * 9, 1); } g.fillStyle = 'rgba(214,206,176,.8)'; g.fillRect(118, 0, 84, 15); g.fillStyle = '#1d1a18'; g.textAlign = 'center'; [['TO WHOEVER IT WAS:', 24, 46], ['The salt is paid for.', 30, 88], ['The lock was my father’s.', 30, 124], ['Knock next time.  A.R.', 30, 164]].forEach(([t, s, y], i) => { g.save(); g.translate(160, y); g.rotate((r() - 0.5) * 0.03); g.font = i ? `italic ${s}px Georgia, serif` : `700 ${s}px Georgia, serif`; g.fillText(t, 0, 0); g.restore(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1875), new THREE.MeshStandardMaterial({ map: toTex(c, { srgb: true, repeat: false }), roughness: 0.9 })), p = F.P(D.x, 1.5, D.z + 0.03); m.position.copy(p); m.rotation.y = Math.atan2(F.n.x, F.n.z); m.rotation.z = -0.03; m.visible = false; scene.add(m); WORK.card = m;
}
function rookBreak() {   // two minutes in the dark with a flashlight in his teeth
  lockSound('give'); const A = GAME.arms, H = GAME.have; suspect(0.35); lawCall(0.95, ME.x, ME.z); setTimeout(() => inTheDark(() => {
    passTime(0.1, true); const got = [], add = (id, n, name) => { const k = Math.min(n, id === 'cells' ? 4 - (H.cells || 0) : pocketRoom(id)); if (k > 0) { if (id === 'cells') H.cells = (H.cells || 0) + k; else A.n[id] += k; got.push(`${k} ${name}`); } }; add('salt', 5, 'salt'); add('iron', 5, 'iron'); add('cells', 1, 'batteries'); GAME.law.rob = GAME.day + 1; trust(-10, true); ledgerStale(); bootSound('shells', 4); saveGame(); setTimeout(() => showToast(got.length ? 'Took ' + got.join(', ') + '. Left the till alone' : 'His pockets were full. He looked at the shelves for a while'), 900);
  }, 1500), 350);
}
function cardStep() { const c = WORK.card; if (c) c.visible = GAME.law.rob > 0 && GAME.day >= GAME.law.rob; }   // the next morning there is a card behind the glass

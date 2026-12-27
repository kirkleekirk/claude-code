// =====================================================================================
// STRANGERS — three people with a question mark over their heads. Each is one small case: somebody asks, he looks into it at night, somebody pays.
//   arne   the marina: something leaves shoes on his dock (the Drowned, and one of them who does not fight)
//   lois   the pay phone at the diner: her husband calls, three weeks after the funeral (a spade, the grave with the fish, a set of teeth)
//   lyle   Main Street: he walks in his sleep, always to the water (follow him, wake him in time)
//   GAME.folk[id]: 0 not met, 1 he said yes, 2 the night's work is done and they have not talked about it, 3 over and paid, 4 over and badly
// =====================================================================================
const NIGHT = { id: null, t: 0, phase: 0, foes: [], k: 0, extra: null }, CASES = {};
const caseAt = (id) => GAME.folk[id] || 0;
function caseSet(id, n) { GAME.folk[id] = n; ledgerStale(); saveGame(); }
function earn(c) { pay(-c); NERVE.cashShow = 5; $('mCash').textContent = cashText(GAME.cash); setTimeout(() => showToast('+ ' + cashText(c)), 700); }
function stranger(id, o) {   // o: { person, voice, on, run, label, mark }
  const p = person({ still: true, mode: 'idle', cast: true, scale: 1, hours: [0, 24], hat: null, ...o.person }); if (FOLK.on) castFolk(p); p.when = () => !STORY.on && o.on() && NIGHT.gone !== id; CASES[id] = { ...o, p };
  ACTIONS.push({ at: () => _stA.set(p.pos.x, ME.y, p.pos.z), r: 2.5, label: o.label || 'Talk', on: () => p.active && !TALK.L && !NIGHT.id && Math.abs(p.pos.y + 1.6 - ME.y) < 1.2 && (!o.may || o.may()), run: () => { p.meet = 60; o.run(); }, later: () => -0.7 });
  MARKS.list.push({ id, sign: '?', at: () => p.pos, on: () => p.active && o.mark() && !NIGHT.id }); return p;
}
const _stA = new THREE.Vector3(), _stB = new THREE.Vector3(), _stM = new THREE.Matrix4(), _stQ = new THREE.Quaternion(), _stE = new THREE.Euler(), _stS = new THREE.Vector3(1, 1, 1);
const saying = (id, steps, end) => { const c = CASES[id]; talk(steps, { at: { [c.voice]: () => mouthOf(c.p) }, end: (over) => { c.p.meet = 0.6; end?.(over); } }); };
const lateNow = () => STATE.hour >= 23 || STATE.hour < 4;

// ---------------------------------------------------------------- Arne Halvorsen, the shoes
const SHOES = { at: [], n: 7 };
function buildArne() {
  const M = MARINA, y = WORLD.waterLevel + 0.65, x = M.x1; if (!M.z) return; const r = mulberry32(1959); CASES.dock = { x: x + 1.55, z: M.z + 0.55, y }; for (const [z, w, d, h, cx] of [[M.z - 1.26, 0.27, 0.66, 0.85, 2.4], [M.z + 3.41, 0.88, 0.7, 0.4, 1.5]]) { const c = colO(new Frame(x + cx, y, z, 0), -w, w, -d, d); c.top = c.high = y + h; }   // the bench and the heap of net
  for (let i = 0; i < 9; i++) SHOES.at.push([x + 2.62 + (r() - 0.5) * 0.05, M.z - 0.27 + i * 0.36 + (r() - 0.5) * 0.06, Math.PI / 2 + (r() - 0.5) * 0.35, 0.93 + r() * 0.14]);   // in a row along the edge, toes to the water, all of them left ones
  const day = () => isOnHours(STATE.hour, [7, 22.6]);
  const p = stranger('arne', { voice: 'arne', person: { pos: new THREE.Vector3(CASES.dock.x, y, CASES.dock.z), yaw: -Math.PI / 2, kind: 'arne', seedA: 0.42, top: 0xc8a020, hat: 0xb8921c, stance: 2 },
    on: () => (caseAt('arne') === 0 || caseAt('arne') === 3 ? day() : caseAt('arne') === 1 ? day() || STATE.hour > 20 || STATE.hour < 4.2 : false), mark: () => caseAt('arne') < 2,
    may: () => caseAt('arne') < 2, label: () => (caseAt('arne') === 1 && STATE.hour >= 19 && STATE.hour < 23 ? 'Wait with him till eleven' : 'Talk to him'), run: arneTalk });
  p.yaw0 = p.yaw;
}
function arneTalk() {
  const st = caseAt('arne'); if (st === 1) { if (STATE.hour >= 19 && STATE.hour < 23) return void inTheDark(() => { passTime(Math.max(0.05, 23.04 - STATE.hour), true); CASES.arne.p.meet = 0; }, 900); if (!lateNow()) return saying('arne', ['A_ARNE_05']); return; }
  const yes = ['A_WADE_03', 'A_ARNE_05', () => { caseSet('arne', 1); showToast('Be at the end of the marina after eleven'); }], again = GAME.folk.arneMet;
  const ask = { ask: [['I’ll stand with you', yes], ...(GAME.folk.arneNo ? [['Not now', []]] : [['Have you tried moving?', ['A_WADE_04', 'A_ARNE_06', () => { GAME.folk.arneNo = 1; return [ask]; }]]])], sec: 0 };
  GAME.folk.arneMet = 1; saying('arne', again ? ['A_ARNE_04', ask] : ['A_ARNE_01', 0.2, 'A_WADE_01', 'A_ARNE_02', 0.3, 'A_WADE_02', 0.2, 'A_ARNE_03', 0.5, 'A_ARNE_04', ask]);
}
function nightEnd(id) { const N = NIGHT; N.id = null; N.phase = N.t = 0; N.foes.length = 0; N.extra = null; DROWN.wild = N.wild; LAW.hush = false; }
function nightBegin(id) { const N = NIGHT; N.id = id; N.phase = N.t = 0; N.wild = DROWN.wild; DROWN.wild = false; LAW.hush = true; saveGame(); }
function arneNight(dt) {
  const N = NIGHT, c = CASES.dock, p = CASES.arne.p, d = Math.hypot(c.x - ME.x, c.z - ME.z); if (HP.out || HERO.locked && N.phase || d > 95) { drownClear(); talkStop(); nightEnd(); showToast('Arne went in. He will be back tomorrow night'); return; } N.t += dt; p.meet = Math.max(p.meet || 0, 0.5);
  const say = (steps, then) => { N.hold = true; saying('arne', steps, () => { N.hold = false; then?.(); }); }, on = (n) => { N.phase = n; N.t = 0; };
  if (N.phase === 0) { on(1); say(['A_ARNE_07', 1.6, 'A_ARNE_08'], () => { N.t = 0; }); }
  else if (N.phase === 1) { if (!N.hold && N.t > 0.4) { const n = drownCall(3, c.x, c.z, { near: 5.5, far: 26, gap: 5 }); for (const q of DROWN.list) N.foes.push(q); if (!n) return on(3); on(2); } }
  else if (N.phase === 2) { if (N.foes.every((q) => q.gone || q.st === 'fall') || N.t > 170) { if (N.t > 170) drownClear(); on(3); } }
  else if (N.phase === 3) { if (N.t > 3.4 && !DROWN.held) { const o = SHOES.at[SHOES.n], room = (e) => Math.min(Math.hypot(e.x - c.x, e.z - c.z), Math.hypot(e.x - HERO.p.x, e.z - HERO.p.z)), E = drownEdges(8, o[0] - 0.55, o[1], 1.7, 8).sort((a, b) => room(b) - room(a))[0], f = N.extra = drownOne(E ? E.x : c.x + 9, E ? E.z : c.z - 5); if (E) riseAt(f, E); f.kind = 'slicker'; f.hatKind = 'sou'; f.hat = 0x5e4c16; f.tint = [[0.2, 0.135, 0.022], [0.05, 0.05, 0.05], [0.07, 0.07, 0.06]]; f.scale = 1; f.gift = true; f.hit = false; f.to = [o[0] - 0.55, o[1]]; f.pace = 0.72; f.struck = function (w, ...a) { this.hit = true; this.gift = false; drownStruck.call(this, w, ...a); if (this.st === 'come' || this.st === 'reel') this.leaving = true; }; on(4); } }
  else if (N.phase === 4) { const f = N.extra; if (f.hit) return on(8); if (!N.saw && (f.pos.y > c.y - 0.6 || N.t > 9) && Math.hypot(f.pos.x - ME.x, f.pos.z - ME.z) < 16) { N.saw = true; say(['A_ARNE_09']); } if (f.set || N.t > 75) { N.saw = false; if (!f.set) f.gone = true; f.set = true; on(5); } }
  else if (N.phase === 5) { const f = N.extra; if (f.hit) return on(8); if (!N.hold && N.t > 1.2 && !N.told) { N.told = true; say(['A_ARNE_10'], () => { f.go = true; N.t = 0; }); } if (N.told && f.go && (f.gone || N.t > 12)) { N.told = false; on(6); } }
  else if (N.phase === 6) { if (N.t > 1) { on(7); say(['A_WADE_05', 0.4, 'A_ARNE_11', 0.9, 'A_ARNE_12'], () => { earn(40); trust(14); caseSet('arne', 3); writePage('arne'); setTimeout(ledgerHint, 3500); nightEnd(); }); } }
  else if (N.phase === 8) { if (N.t > 2.2) { on(9); say([1.2, 'A_ARNE_13'], () => { if (N.extra) N.extra.leaving = true; trust(-8); caseSet('arne', 4); nightEnd(); }); } }
}
function giftMove(p) {   // from drownMove: one of them who has brought something. -> where he goes and how fast, or null when he is like the others
  if (p.stay) { const q = p.stay, L = LYLE.p.pos, d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); return p.st !== 'come' ? null : q.v > 0 || d < 0.35 ? [L.x, L.z, q.v] : [q.x, q.z, 0.85 * smooth(0, 1.2, d) + 0.05]; }   // they stand in the water and wait for somebody else
  if (p.leaving) { if (p.st !== 'leave' && p.st !== 'fall' && p.st !== 'reel' && p.st !== 'climb' && p.st !== 'kneel') drownGo(p, 'leave'); return null; } if (!p.gift || p.st === 'climb') return null;
  const d = Math.hypot(p.to[0] - p.pos.x, p.to[1] - p.pos.z); if (p.st === 'kneel') { if (p.t > 2.1 && !p.set) { p.set = true; SHOES.n++; drownSound('step', p.pos, 0.7); } return null; } if (p.set) { if (p.go) { p.gift = false; p.leaving = true; drownGo(p, 'leave'); } return [CASES.arne.p.pos.x, CASES.arne.p.pos.z, 0]; }
  if (d < 0.3) { p.sp = 0; drownGo(p, 'kneel', 4.6); return null; } { const x = HERO.p.x - p.pos.x, z = HERO.p.z - p.pos.z, f = Math.hypot(x, z); if (f < 1.15 && p.round <= 0 && x * Math.sin(p.yaw) + z * Math.cos(p.yaw) > 0.3 * f) { p.side = x * Math.cos(p.yaw) - z * Math.sin(p.yaw) > 0 ? -1 : 1; p.round = 0.9; } }   // somebody stands in his way: round him
  return [p.to[0], p.to[1], p.pace * smooth(0.05, 0.9, d + 0.25)];
}

// ---------------------------------------------------------------- what stands about because of them
function strangerDraw() {   // from updatePeople: the small things, only near by
  meetDraw();
  if (WORK.lay) { const q = WORK.lay; _stQ.setFromUnitVectors(_stB.set(0, 0, 1), q.d); _stM.compose(_stA.copy(q.p), _stQ, _stS.set(1, 1, 1)); drawTorch(_stM, 1); }
  const L = CASES.dock; if (L && Math.hypot(L.x - ME.x, L.z - ME.z) < 46) { const n = caseAt('arne') === 3 ? 8 : NIGHT.id === 'arne' ? SHOES.n : (SHOES.n = 7); for (let i = 0; i < n; i++) { const [x, z, a, s] = SHOES.at[i]; _stM.compose(_stA.set(x, L.y + 0.001, z), _stQ.setFromEuler(_stE.set(0, a, 0)), _stS.set(s, s, s)); FOLK.prop('shoe', _stM); }
    if (caseAt('arne') === 3) { _stM.makeTranslation(L.x + 0.75, L.y + 0.43, L.z - 1.5); FOLK.prop('hurricane', _stM); if (LOOK.night > 0.1) { _stM.makeScale(1.5, 1.5 + 0.12 * Math.sin(U.time.value * 9) * Math.sin(U.time.value * 5.3), 1.5).setPosition(L.x + 0.75, L.y + 0.525, L.z - 1.5); FOLK.prop('flame', _stM); } } }
}
function strangerProps(mk, turn, box, all, c) {   // from workProps
  const hide = c(0x2c1f15), sole = c(0x15100c), inside = c(0x070504), lace = c(0x6d6250), steel = c(0x2f4a3a), rust = c(0x4a3a2c), wood = c(0x7a6244), iron = c(0x3c3a38), paint = (g, k) => setColor(g.index ? g.toNonIndexed() : g, k), ring = (rows) => softLoft(rows.map(([y, rx, rz, z, x = 0]) => ({ x, z, rx, rz, y, p: 2.5 })), 20, { flip: true });
  const shoe = all([paint(softLoft([[0, 0.043, 0.138, 0], [0.004, 0.0465, 0.142, 0], [0.02, 0.0465, 0.142, 0], [0.022, 0.044, 0.139, 0]].map(([y, rx, rz, z]) => ({ x: 0.004, z, rx, rz, y, p: 2.7 })), 20, { flip: true }), sole), paint(ring([[0.022, 0.0425, 0.136, 0.001, 0.004], [0.036, 0.0432, 0.134, 0.0, 0.004], [0.05, 0.0418, 0.122, -0.011, 0.003], [0.062, 0.0395, 0.103, -0.028, 0.002], [0.076, 0.0372, 0.083, -0.047], [0.092, 0.0348, 0.066, -0.064], [0.112, 0.0338, 0.056, -0.073], [0.124, 0.0345, 0.054, -0.076], [0.126, 0.0318, 0.05, -0.076]]), hide),
    paint(softLoft([[0.125, 0.0318, 0.05], [0.09, 0.03, 0.054], [0.045, 0.029, 0.06]].map(([y, rx, rz]) => ({ x: 0, z: -0.072, rx, rz, y, p: 2.4 })), 14, { cap: 1 }), inside), ...[0, 1, 2, 3].map((i) => { const g = new THREE.BoxGeometry(0.036 - i * 0.002, 0.0045, 0.006); g.rotateX(0.62); g.translate(0, 0.074 + i * 0.0115, 0.033 - i * 0.0155); return paint(g, lace); }), ...[-1, 1].map((s) => { const g = new THREE.TorusGeometry(0.0115, 0.0021, 5, 9); g.rotateX(1.1); g.rotateZ(s * 0.5); g.translate(s * 0.0135, 0.117, -0.016); return paint(g, lace); }), box(0.009, 0.007, 0.009, 0, 0.117, -0.017, lace)]);
  const hurricane = all([turn([[0, 0], [0.072, 0], [0.076, 0.006], [0.076, 0.03], [0.066, 0.05], [0.03, 0.058], [0.03, 0.074], [0.036, 0.078]], steel), turn([[0.036, 0.19], [0.044, 0.196], [0.03, 0.212], [0.034, 0.235], [0.02, 0.252], [0, 0.254]], steel), ...[-1, 1].flatMap((s) => [box(0.011, 0.19, 0.014, s * 0.071, 0.13, 0, steel, s * 0.02), box(0.045, 0.01, 0.014, s * 0.052, 0.222, 0, steel, s * -0.35)]), ...[0, 1.5708].map((a) => { const g = new THREE.TorusGeometry(0.05, 0.0014, 4, 20); g.scale(0.94, 1.12, 1); g.rotateY(a); g.translate(0, 0.134, 0); return paint(g, rust); }), (() => { const g = new THREE.TorusGeometry(0.078, 0.0018, 4, 18, Math.PI); g.rotateX(-0.9); g.translate(0, 0.225, 0); return paint(g, rust); })()]);
  const z = (g) => { g.rotateX(Math.PI / 2); return g; }, ash = c(0x8a6d46), dull = c(0x57504a), bright = c(0x8b8d8e), spade = all([z(turn([[0.0, 0.028], [0.0155, 0.03], [0.0165, 0.1], [0.0165, 0.62], [0.0185, 0.66]], ash, 10)), (() => { const g = new THREE.CylinderGeometry(0.0135, 0.0135, 0.12, 9); g.rotateZ(Math.PI / 2); g.translate(0, 0, 0.012); return paint(g, ash); })(), z(turn([[0.0205, 0.6], [0.021, 0.72], [0.012, 0.8]], dull, 10)), (() => { const g = new THREE.BoxGeometry(0.19, 0.004, 0.27, 6, 1, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getZ(i); p.setY(i, p.getY(i) - 0.55 * x * x - 0.1 * Math.max(0, v) ** 2); p.setX(i, x * (1 - 0.1 * (v / 0.27 + 0.5))); p.setZ(i, v + 0.885 + (v > 0.13 ? 0.014 * (1 - (x / 0.095) ** 2) : 0)); } g.computeVertexNormals(); const q = paint(g, dull), C3 = q.attributes.color, P3 = q.attributes.position; for (let i = 0; i < C3.count; i++) { const k = smooth(0.9, 1.01, P3.getZ(i)); C3.setXYZ(i, lerp(dull.r, bright.r, k), lerp(dull.g, bright.g, k), lerp(dull.b, bright.b, k)); } return q; })()]);
  return { ...meetProps(mk, turn, box, all, c), shoe: mk(shoe, 9), hurricane: mk(hurricane, 2), spade: mk(spade, 1) };
}
function buildStrangers() {
  buildArne(); buildLois(); buildLyle(); buildMeetings(); buildSightings(); buildSalt(); if (CASES.dock) CASES.lamp = addAnchor({ pos: new THREE.Vector3(CASES.dock.x + 0.75, CASES.dock.y + 0.6, CASES.dock.z - 1.5), color: new THREE.Color(1, 0.58, 0.22), power: 13, distance: 9, glow: 0.05, kind: 'lamp', group: 'blink', level: 0, flicker: 0.12 });
}
function strangerStep(dt) {
  saltStep(dt); if (STORY.on) return;   // in a mission nobody turns up who does not belong in it
  meetStep(dt);
  const N = NIGHT; loisStep(dt); lyleStep(dt); if (CASES.lamp) CASES.lamp.level = caseAt('arne') === 3 ? LOOK.night : 0;
  if (N.id) { if (N.id === 'arne') arneNight(dt); return; } if (TALK.L || HERO.locked || DRIVE.on || HP.out || TITLE.on) return;
  if (caseAt('arne') === 1 && lateNow() && CASES.dock && Math.hypot(CASES.dock.x - ME.x, CASES.dock.z - ME.z) < 5.5) nightBegin('arne');
}

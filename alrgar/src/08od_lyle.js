// =====================================================================================
// LYLE BRANDT, WHO WALKS IN HIS SLEEP — by day outside the laundromat. From half past twelve he comes out of his house on the south end of the shore road and walks into the Sound.
//   LYLE.way is his path (house, road, bank, beach, knee deep). Follow him, wake him at the water, keep the two who came for him busy. Too early: nothing is learned, he goes home. Not at all: he is gone.
// =====================================================================================
const LYLE = { way: null, p: null, top: 0, away: 0, gone: false };   // top: how far along his way the top of the bank is
function buildLyle() {
  const S = SHOPS.find((q) => q.s.room === 'laundry'), h = HOUSES.find((q) => Math.abs(q.x - 124.3) < 1 && Math.abs(q.z - 157.3) < 1); if (!S || !h) return; const v = S.F.P(2.1, 0, 0.5), F = new Frame(h.x, h.floorY, h.z, h.ang), d = F.P(h.doorX, 0, 4.3), pts = [[d.x, d.z], [125.4, 150], [131, 148.3], [140, 147.6], [150, 147], [160, 146.6], [172, 146.4], [182, 146.4], [192, 146.6], [201.5, 147]];
  stranger('lyle', { voice: 'lyle', person: { pos: new THREE.Vector3(v.x, groundHeight(v.x, v.z), v.z), yaw: Math.atan2(S.F.n.x, S.F.n.z), kind: 'logger', seedA: 0.58, stance: 3 }, on: () => caseAt('lyle') < 2 && isOnHours(STATE.hour, [15, 22]), mark: () => caseAt('lyle') === 0, label: 'Talk to him', run: lyleTalk });
  const P = clearPath(pathLen(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)))); LYLE.way = P; LYLE.top = (P.find((q) => q.x > 169.5) || P[0]).s; const p = LYLE.p = person({ pos: P[0].clone(), yaw: 0, path: P, s: 0, speed: 0.92, scale: 1, kind: 'logger', seedA: 0.58, hat: null, hours: [0.3, 5], cast: true, pose: sleepPose, when: () => lyleOut() }); if (FOLK.on) castFolk(p); p.s = 0; p.wait = 1e9;
  CASES.sleeper = { voice: 'lyle', p }; MARKS.list.push({ id: 'lyleHome', sign: '?', at: () => (NIGHT.id === 'lyle' ? (NIGHT.phase === 4 ? p.pos : null) : p.active ? p.pos : _stB.set(d.x, F.P(0, 0, 0).y, d.z)), far: 34, on: () => caseAt('lyle') === 1 && (STATE.hour > 22 || STATE.hour < 3.6) && GAME.folk.lyleDay !== GAME.day });
  ACTIONS.push({ at: () => _stB.set(p.pos.x, ME.y, p.pos.z), r: 1.9, label: 'Wake him', on: () => NIGHT.id === 'lyle' && NIGHT.phase < 3 && p.active && !TALK.ask, run: lyleWake });
}
const lyleOut = () => (NIGHT.id === 'lyle' || LYLE.away > 0 || caseAt('lyle') === 1 && STATE.hour < 3.5 && GAME.folk.lyleDay !== GAME.day) && !LYLE.gone;
function sleepPose(p, K, t) {   // his arms hang and do not swing; everything else walks
  if (!p.awake) p.look = 0; townPose(p, K, t); if (p.awake) return; const J = K.J, G = K.girth, u = K.h / 1.75; for (const s of [1, -1]) { const q = fOn(J, 0, G.hipX * 1.16 * s, J[1] - 0.075 * u, 0.05 * u + 0.006 * Math.sin(t * 1.1 + s)), a = s > 0 ? 5 : 8; fIK(J, a, q[0], q[1], q[2], 0.55 * s, 0, -1); fFollow(a + 2, 0.05, 0, 0); }
}
function lyleTalk() {
  if (caseAt('lyle') === 1) return saying('lyle', ['B_LYLE_04']); const ask = { ask: [['I’ll walk behind you', ['B_WADE_02', 0.4, 'B_LYLE_05', () => { caseSet('lyle', 1); setTimeout(() => showToast('Lyle’s house, south end of the shore road. After midnight'), 500); }]], ...(GAME.folk.lyleNo ? [['Not now', []]] : [['Try a longer rope', ['B_WADE_03', 'B_LYLE_06', () => { GAME.folk.lyleNo = 1; return [ask]; }]]])], sec: 0 };
  const again = GAME.folk.lyleMet; GAME.folk.lyleMet = 1; saying('lyle', again ? ['B_LYLE_04', ask] : ['B_LYLE_01', 0.2, 'B_WADE_01', 0.2, 'B_LYLE_02', 0.4, 'B_LYLE_03', 0.5, 'B_LYLE_04', ask]);
}
function lyleHome(p) { p.awake = true; p.dir = -1; p.wait = 0; p.speed = 1.35; p.meet = 0; LYLE.away = 1; }
function lyleWake() {
  const N = NIGHT, p = LYLE.p; p.meet = 6; p.wait = 6; HERO.toward = Math.atan2(p.pos.x - HERO.p.x, p.pos.z - HERO.p.z);
  if (N.phase === 0) { p.awake = true; talk(['B_WADE_04', 0.3, 'B_LYLE_09'], { at: { lyle: () => mouthOf(p) }, end: () => { lyleHome(p); GAME.folk.lyleDay = GAME.day; drownClear(); nightEnd(); showToast('Too soon. He will walk again tomorrow night'); saveGame(); } }); N.phase = 9; return; }
  N.phase = 3; N.t = 0; p.awake = true; nerveShock(6); talk(['B_WADE_04', 0.1, 'B_LYLE_09'], { at: { lyle: () => mouthOf(p) }, end: () => { p.dir = -1; p.wait = 0; p.meet = 0; p.speed = 2.3; } });
  for (const q of N.foes) { q.stay = null; q.cool = 1.5; q.pace = 0.8; }
}
function lyleNight(dt) {
  const N = NIGHT, p = LYLE.p, P = p.path, d = Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z), say = (L, end) => talk(L, { at: { lyle: () => mouthOf(p) }, end }), on = (n) => { N.phase = n; N.t = 0; }; N.t += dt;
  if (HP.out) { drownClear(); talkStop(); GAME.folk.lyleDay = GAME.day; LYLE.away = 0; p.s = 0; nightEnd(); return; }
  if (N.phase < 3 && d > 110) return lyleLost(true);
  if (N.phase === 0) { p.dir = 1; if (!N.foes.length && p.s > P.len - 28) { const e = P[P.length - 1]; for (const [x, z, sx, sz] of [[21, -2.2, 6.4, -1.1], [22, 2.6, 7.6, 1.3]]) { const q = drownOne(e.x + x, e.z + z); q.stay = { x: e.x + sx, z: e.z + sz, v: 0 }; N.foes.push(q); } } if (p.s > P.len - 15) { on(1); say(['B_LYLE_07']); } }
  if (N.phase < 3 && p.s > P.len - 0.9) { p.wait = 1e9; if (N.phase === 1) { on(2); if (!TALK.L) say(['B_LYLE_08']); } }
  if (N.phase === 2) { let near = 9; for (const q of N.foes) if (q.stay && !q.gone && q.st !== 'fall') { const e = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z); near = Math.min(near, e); q.stay.v = N.t > 4 && e > 1.05 ? 0.42 : 0; if (N.t > 4 && e <= 1.05) q.stay.v = 1e-4; } if (near < 1.15) lyleLost(); }
  if (N.phase === 3) { if (p.dir < 0 && p.s < LYLE.top) { p.wait = 1e9; p.speed = 0.9; } const live = N.foes.filter((q) => !q.gone && q.st !== 'fall' && q.st !== 'leave'); if (!live.length || N.t > 90) { for (const q of live) q.leaving = true; on(4); } }
  if (N.phase === 4) { if (p.s < LYLE.top) { p.wait = 1e9; p.speed = 0.9; } if (d < 3.4 && N.t > 1 && !TALK.L && !DRIVE.on && HERO.speed < 3 && p.s < LYLE.top + 0.1) { on(5); p.meet = 90; say(['B_LYLE_10', 0.6, 'B_LYLE_11', 0.5, 'B_WADE_05', 0.6, 'B_LYLE_12'], () => { earn(18); trust(14); caseSet('lyle', 3); writePage('lyle'); setTimeout(ledgerHint, 3500); lyleHome(p); nightEnd(); }); } else if (d > 90 && N.t > 40) { GAME.folk.lyleDay = GAME.day; lyleHome(p); nightEnd(); } }
}
function lyleLost(far = false) {   // nobody woke him. far: Wade was not even there
  const N = NIGHT, p = LYLE.p; talkStop(); if (!far) { drownSound('gone', p.pos, 1); nerveShock(18); for (let i = 0; i < 26; i++) sprayPuff(p.pos.x + (Math.random() - 0.5) * 0.6, WORLD.waterLevel + 0.05, p.pos.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * 1.6, 0.1, 0.7, 0.5, 0); } for (const q of N.foes) { q.stay = null; if (far) q.gone = true; else q.leaving = true; }
  LYLE.gone = true; trust(-12); caseSet('lyle', 4); writePage('lyleLost'); setTimeout(ledgerHint, 4000); nightEnd();
}
function lyleNoise(x, z) { const p = LYLE.p; if (NIGHT.id === 'lyle' && NIGHT.phase < 3 && p.active && Math.hypot(x - p.pos.x, z - p.pos.z) < 14 && !TALK.ask) lyleWake(); }   // a shot beside his ear does it too
function lyleStep(dt) {
  const L = LYLE, p = L.p; if (!p) return; if (L.away > 0) { const d = Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z); if (p.s < 0.4) p.wait = 1e9; if (d > 90 || p.s < 0.4 && (d > 34 || !inSight(p.pos.x, p.pos.y + 1, p.pos.z, 1.2))) L.away = 0; if (L.away <= 0) { p.awake = false; p.s = 0; p.dir = 1; p.speed = 0.92; p.wait = 1e9; } return; } if (NIGHT.id === 'lyle') return lyleNight(dt);
  if (!p.active) { if (p.s > 0) { p.s = 0; p.dir = 1; } p.wait = 1e9; return; } if (p.awake || NIGHT.id || TALK.L || HP.out || TITLE.on || HERO.locked) return;
  if (STATE.hour > 0.45 && Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z) < 24) { nightBegin('lyle'); NIGHT.foes.length = 0; p.dir = 1; p.wait = 0; p.speed = 0.92; showToast('He is asleep. Stay behind him'); }
}

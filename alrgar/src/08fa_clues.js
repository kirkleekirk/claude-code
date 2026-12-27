// =====================================================================================
// CLUES — the things Wade stops for. A closer look (the camera leaves his shoulder and goes there), and a page in the Ledger.
// at: where it is · r: from how far · look: [from, to, lens in degrees] · on: when it can be seen at all · auto: written down without a button.
// The same looks are drawn as the pencil sketches (tools/make_sketches.py), so a view that is changed here needs its sketch made again.
// =====================================================================================
const CLUES = {}, LOOKC = { on: false, id: null, k: 0, t: 0, card: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 55, tp: new THREE.Vector3(), tq: new THREE.Quaternion(), tf: 42, spot: new THREE.Vector3(), kept: false, dim: 0, ev: 0 };   // ev: how many stops darker or lighter the eye makes it there
const _lE = new THREE.Euler(), _lV = new THREE.Vector3(), _lQ = new THREE.Quaternion();
function clueAt(list, id) { const c = list.find((k) => k.id === id); return c && c.pos; }
const lookIn = (F, p, q, fov = 42) => () => [F.P(...p), F.P(...q), fov];
const nearestOf = (list, max) => { let b = null, bd = max * max; for (const e of list) { const q = e[0], d = (q.x - ME.x) ** 2 + (q.z - ME.z) ** 2 + ((q.y - ME.y) * 0.7) ** 2; if (d < bd) { bd = d; b = e; } } return b; };
const _b9 = new THREE.Matrix4(), _b9v = new THREE.Vector3(); function inBath9(p) { const R = MOTEL.R9; return !!R && MOTEL.in9 && _b9v.copy(p).applyMatrix4(_b9.copy(R.F.m).invert()).z < -4.85; }   // beyond the wall with the board
function buildClues() {
  const A = (id, o) => { CLUES[id] = { id, r: 1.6, label: 'Look', ...o }; }, R9 = MOTEL.R9.F, CF = CABIN.F, DF = DINER.F, m = (id) => clueAt(MOTEL.clues, id);
  // ---- Room 9
  A('salt', { at: m('salt'), look: lookIn(R9, [-0.55, 1.5, -0.68], [-0.74, 0.98, -0.07]), label: 'Look at the window', dim: 1 });
  A('cork', { on: () => !inBath9(ME), at: m('cork'), r: 1.9, look: lookIn(R9, [-1.12, 1.54, -3.42], [-1.2, 1.515, -5], 44), label: 'Look at the board' });
  A('tape', { on: () => !GAME.took.tape, at: m('cassette'), look: lookIn(R9, [1.56, 1.02, -4.28], [1.84, 0.64, -4.53], 36), ev: -1.3, label: 'Look at the tape' });
  A('page', { at: m('page'), look: lookIn(R9, [1.52, 1.1, -4.4], [1.808, 0.6, -4.409], 34), ev: -1.7, label: 'Read the note' });
  A('key', { on: () => !GAME.took.key, at: m('tag'), look: lookIn(R9, [1.52, 1.66, -1.28], [2.1, 1.61, -1.35], 36), label: 'Look at the key' });
  A('book', { at: m('notebook'), look: lookIn(R9, [-0.42, 1.36, -1.92], [-0.72, 0.74, -1.38], 44), label: 'Look at his notes' });
  A('mirror', { on: () => !storyIs('P3') || !!GAME.seen.mirror, at: m('mirror'), look: lookIn(R9, [0.32, 1.62, -5.3], [0.2, 1.56, -6.4], 46), label: 'Look at the mirror' });
  { const T = MOTEL.truck, P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(T.m); A('truck', { at: T.tail, r: 2.2, look: () => [P(0.42, 1.42, -4.1), P(-0.05, 0.86, -2.6), 42], label: 'Look at the tailgate', dim: 1 }); }
  // ---- the diner
  A('booth', { at: DF.P(1.6, 0.9, -1.1), r: 1.8, look: lookIn(DF, [0.86, 1.58, -0.28], [1.6, 0.78, -1.1], 44), label: 'Look at booth six' });
  A('clock', { at: DF.P(-4.2, 1.6, -9.6), r: 2.6, look: lookIn(DF, [-3.9, 2.05, -8.7], [-4.2, 2.66, -11.8], 30), label: 'Look at the clock' });
  A('phone', { at: DINER.phone, r: 1.8, look: lookIn(DINER.phoneF, [0.42, 1.62, 1.12], [0.02, 1.4, -0.1], 46), label: 'Look at the phone', dim: 1, ev: -0.4 });
  // ---- his cabin
  A('frames', { at: CF.P(2.0, 1.5, 1.7), r: 2.0, look: lookIn(CF, [0.25, 1.56, 1.5], [2.5, 1.56, 1.75], 48), label: 'Look at the pictures', dim: 1 });
  A('gun', { at: clueAt(CABIN.clues, 'oldtestament'), r: 1.7, look: lookIn(CF, [-0.86, 1.22, 0.86], [-1.62, 0.28, 0.85], 46), label: 'Look in the footlocker', dim: 1 });
  A('radio', { at: CF.P(-1.29, 0.9, 3.3), r: 1.7, look: lookIn(CF, [-0.72, 1.44, 2.66], [-1.32, 0.8, 3.32], 44), label: 'Look at the radio', dim: 1 });
  A('dial', { on: () => !callDue(), at: clueAt(CABIN.clues, 'phone'), r: 1.5, look: lookIn(CF, [1.52, 1.14, 3.24], [1.88, 0.775, 3.29], 34), label: 'Look at the telephone', dim: 1 });
  A('prints', { at: CF.P(...CLUE_PORCH[1]), r: 2.4, on: () => CABIN.prints && CABIN.prints.visible, look: lookIn(CF, CLUE_PORCH[0], CLUE_PORCH[1], 48), label: 'Look at the steps', dim: 1 });
  A('eyes', { auto: true, look: () => [ME.clone(), CABIN.eyes.position.clone(), 30] });
  // ---- the town and what lies around it
  A('sign', { at: PARK.sign.P(0, 1.6, 1.2), r: 2.6, look: lookIn(PARK.sign, [0.1, 1.66, 3.1], [0, 1.66, 0], 46), label: 'Read the marker', dim: 1 });
  A('blank', { at: PARK.F.P(0, 1.5, -7.6), r: 2.2, look: lookIn(PARK.F, [-0.62, 1.66, -8.9], [0.02, 1.58, -6.7], 44), label: 'Look at the fourth tablet', dim: 1 });
  A('stone', { at: FERRY.stone.P(0, 1, 0.7), r: 2.2, look: lookIn(FERRY.stone, [0.55, 1.5, 2.5], [0, 0.78, 0.1], 42), label: 'Read the stone', dim: 1 });
  A('ruin', { at: RUIN.F.P(0, 0.8, 1.2), r: 3.4, look: lookIn(RUIN.F, [3.4, 1.7, 8.6], [0.3, 2.5, -3], 52), label: 'Look at what is left', dim: 1, ev: 0.8 });
  { const C = CEMETERY.F, p = CEMETERY.molly, l = p.clone().applyMatrix4(C.m.clone().invert()); A('grave', { at: C.P(l.x, l.y + 0.5, l.z + 0.7), r: 2.2, look: lookIn(C, [l.x - 0.25, l.y + 1.02, l.z + 1.7], [l.x, l.y + 0.3, l.z], 42), label: 'Read the stone', dim: 1 }); }
  A('mark', { at: () => { const e = nearestOf(MYST.marks, 3); return e && e[0]; }, r: 2.1, look: () => { const [p, n, s] = nearestOf(MYST.marks, 6) || MYST.marks[0], d = Math.max(0.75, s * 3.4); return [p.clone().addScaledVector(n, d).add(_lV.set(n.z * d * 0.28, d * 0.12, -n.x * d * 0.28)), p, 40]; }, label: 'Look at the mark', dim: 1, ev: -0.4 });
  A('becky', { at: () => { const e = nearestOf(POSTERA.becky, 3); return e && e[0]; }, r: 1.8, look: () => { const [p, n, w] = nearestOf(POSTERA.becky, 6) || POSTERA.becky[0], c = p.clone().addScaledVector(n, w || 0); return [c.clone().addScaledVector(n, 0.95).add(_lV.set(n.z * 0.2, 0.06, -n.x * 0.2)), c, 40]; }, label: 'Read the poster', dim: 1, ev: -0.7 });
  A('crow', { at: () => { const e = nearestOf(CROWS.map((c) => [new THREE.Vector3(c.x, drawnHeight(c.x, c.z) + 1.5, c.z), c]), 4); return e && e[0]; }, r: 2.6, on: () => { const h = STATE.hour; return h > 0.5 && h < 4.5; }, look: () => { const [p, c] = nearestOf(CROWS.map((k) => [new THREE.Vector3(k.x, drawnHeight(k.x, k.z) + 1.5, k.z), k]), 8), a = c.mesh ? c.mesh.rotation.y : c.ry, y = drawnHeight(p.x, p.z); return [new THREE.Vector3(p.x + Math.sin(a) * 2.3 + Math.cos(a) * 0.4, y + 1.5, p.z + Math.cos(a) * 2.3 - Math.sin(a) * 0.4), new THREE.Vector3(p.x, y + 1.42, p.z), 46]; }, label: 'Look at the scarecrow', dim: 1 });
  for (const c of Object.values(CLUES)) if (c.at) ACTIONS.push({ at: c.at, r: c.r, on: c.on, label: () => (GAME.seen[c.id] ? 'Look again' : c.label), run: () => lookAt(c.id), later: () => (GAME.seen[c.id] ? 1.3 : 0) });
}
const CLUE_PORCH = [[1.42, 1.92, 6.75], [0.8, 0.02, 5.62]];

// ---------------------------------------------------------------- the closer look
function lookAim(id) {   // where the camera goes: with a phone held upright, or a wide screen, the page covers part of the picture and the thing moves out from under it
  const L = LOOKC, [p, q, fov] = CLUES[id].look(), a = camera.aspect, tall = a < 1, t = Math.tan(fov * Math.PI / 360), want = t * (tall ? 1.02 : 1) * Math.min(1.333, Math.max(a, 1.0)); L.spot.copy(q); L.tp.copy(p); L.ev = CLUES[id].ev || 0;
  const v = tall ? Math.min(Math.tan(37 * Math.PI / 180), want / a) : t * 1.12; L.tf = Math.atan(v) * 360 / Math.PI; const y = lookAtYP(p, q), off = L.page ? 1 : 0; _lE.set(y.pitch - (tall ? Math.atan(0.52 * v) * off : 0), y.yaw - (tall ? 0 : Math.atan(0.42 * v * a) * off), 0, 'YXZ'); L.tq.setFromEuler(_lE);
}
function lookAt(id) {
  const L = LOOKC, c = CLUES[id]; if (L.on || HERO.locked || !c) return; Object.assign(L, { on: true, id, t: 0, card: 0, page: !GAME.seen[id] }); HERO.locked = true; HERO.aimOn = false; if (c.dim && !flashOn && (LOOK.night > 0.35 || CABIN.in)) setFlash(true); lookAim(id); if (L.page) inkSheet(id); document.body.classList.add('look'); $('lookHint').textContent = IS_TOUCH ? 'Tap to step back' : 'E   step back'; if (!L.page) setTimeout(() => { if (L.on && L.id === id) $('lookHint').classList.add('on'); }, 1500); else $('lookHint').classList.remove('on'); $('lookTap').classList.remove('hidden');
}
function lookDone() { const L = LOOKC; if (!L.on || L.t < 0.5) return; if (L.card === 1 && noteHurry()) return; L.on = false; HERO.locked = false; document.body.classList.remove('look'); $('lookTap').classList.add('hidden'); $('lookHint').classList.remove('on'); if (L.card) { noteAway(); L.card = 0; ledgerHint(); saveGame(); } }
function lookBack() { const L = LOOKC; if (!L.kept) return; L.kept = false; camera.position.copy(L.p); camera.quaternion.copy(L.q); if (camera.fov !== L.fov) { camera.fov = L.fov; camera.updateProjectionMatrix(); } }   // before anything moves: the camera as it was over his shoulder
function lookOver(dt) {   // after everything has moved: from there to the thing itself
  const L = LOOKC; if (!L.on && L.k <= 0) { L.dim = 0; return; } L.t += dt; if (L.on && !L.page && L.t > 1.3 && TAKES[L.id] && !GAME.took[L.id] && !leftThere(L.id)) takeThing(L.id);   // a save from before it could be taken
  L.k = clamp(L.k + (L.on ? dt / 1.15 : -dt / 0.75), 0, 1); if (L.k <= 0) { L.dim = 0; return; } if (L.on && L.page && !L.card && L.t > 1.7) { L.card = 1; if (writePage(L.id)) nerveShock(SCARES[L.id] || 0); noteShow(L.id); }
  if (L.card) noteStep(dt);
  const e = L.k * L.k * L.k * (L.k * (L.k * 6 - 15) + 10), t = U.time.value; L.p.copy(camera.position); L.q.copy(camera.quaternion); L.fov = camera.fov; L.kept = true; camera.position.lerp(L.tp, e); camera.quaternion.slerp(L.tq, e);
  _lE.set(0.0016 * Math.sin(t * 0.7) * e, 0.002 * Math.sin(t * 0.47 + 1) * e, 0, 'YXZ'); camera.quaternion.multiply(_lQ.setFromEuler(_lE)); camera.fov = lerp(L.fov, L.tf, e); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); L.dim = e;
  if (flashOn) {   // he holds the light up beside his head, half a step back, so that it covers what he looks at and not one spot of it
    const H = HERO; _lV.subVectors(L.spot, camera.position); const d = _lV.length() || 1, back = clamp(1.7 - d, 0.1, 1.2); _lV.multiplyScalar(-back / d).add(camera.position); _lV.x += Math.cos(CAM.yaw) * 0.16; _lV.z -= Math.sin(CAM.yaw) * 0.16; _lV.y += 0.1; H.hand.lerp(_lV, e); H.beam.subVectors(L.spot, H.hand).normalize(); torchFrom(); flashlight.intensity *= lerp(1, clamp(H.hand.distanceTo(L.spot) / 9, 0.12, 0.5), e); }
}
function lookStop() { const L = LOOKC; if (!L.on && L.k <= 0) return; if (L.on) { HERO.locked = false; document.body.classList.remove('look'); $('lookTap').classList.add('hidden'); $('lookHint').classList.remove('on'); if (L.card) { noteAway(); L.card = 0; } } lookBack(); L.on = false; L.k = L.dim = 0; }   // at once, because he is about to be somewhere else
const lookHides = () => LOOKC.k > 0.3;   // he would stand in front of it
function writePage(id) { if (GAME.seen[id]) return false; GAME.seen[id] = [GAME.day, +STATE.hour.toFixed(2), ++GAME.n]; ledgerStale(); return true; }
function clueStep(dt) {   // what he writes down without being asked
  const E = CABIN.eye; if (!GAME.seen.eyes && E && E.on && E.k > 0.5) { const p = CABIN.eyes.position; _lV.subVectors(p, camera.position).normalize(); if (_lV.x * -Math.sin(CAM.yaw) + _lV.z * -Math.cos(CAM.yaw) > 0.86) CLUES.eyes.saw = (CLUES.eyes.saw || 0) + dt; }
  if (CLUES.eyes && CLUES.eyes.saw > 1.2 && !GAME.seen.eyes && (!E.on || E.k < 0.1)) { writePage('eyes'); ledgerHint(); saveGame(); }
}

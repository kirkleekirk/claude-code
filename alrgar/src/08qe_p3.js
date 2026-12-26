// =====================================================================================
// P3 ROOM NINE — October 12, 1996, ten past seven. Lorraine behind her glass, Room 9 and what Gus left in it, the shower that runs by itself, the mirror, the towels.
//   office   Wade at the counter. She is quicker than the bell
//   room     June's key in the lock, then five things to find in any order (FIVE): the salt, the board, the tape, the cabin's key, the page. The board starts the shower (P3S.wet), the tape is played (tapeScene). Everything done lies in GAME.seen and GAME.story.picks (r9, tape, shower), so a save in the middle goes on where he was
//   go       to Gus's cabin
// rn(x, y, z) is a point in Room 9's own space (+z out over the walkway, +x toward the road), mo(x, y, z) one in the motel's, y from the office floor. MOTEL.hold9 holds the door of Room 9 at an angle, MOTEL.dim is the lamp by the bed.
// Always there, also without the mission: Lorraine smokes, the jerky machine sells, her scissors lie on the table, the steam on the mirror can be wiped away.
// =====================================================================================
const P3S = { rung: false, wet: false, ct: 0, wiped: false, shot: 0, lor: null, wade: null, vis: null, hum: null, idle: 0, near: '', done: false };
const rn = (x, y, z) => MOTEL.R9.F.P(x, y, z), rnAt = (x, y, z) => () => MOTEL.R9.F.P(x, y, z), mo = (x, y, z) => MOTEL.F.P(x, MOTEL.FL + y, z), moAt = (x, y, z) => () => mo(x, y, z), r9Yaw = (a = 0) => MOTEL.R9.F.ry + a, moYaw = (a = 0) => MOTEL.F.ry + a;   // yaw 0: looking out of the door
const FIVE = ['salt', 'cork', 'tape', 'key', 'page'], FIVEAT = { salt: [-0.74, 1.0, -0.2], cork: [-1.2, 1.5, -4.7], tape: [1.84, 0.7, -4.5], key: [2.05, 1.6, -1.35], page: [1.8, 0.66, -4.4] };
const fiveDone = (k) => (k === 'tape' ? !!GAME.story.picks.tape : !!GAME.seen[k]), fiveN = () => FIVE.filter(fiveDone).length;
function leftThere(id) { return id === 'tape' && storyIs('P3') && !GAME.story.picks.tape; }   // he looks at the tape, but he is going to play it first

// ---------------------------------------------------------------- things
function roomProps(mk, turn, box, all, c) {   // from handyProps
  const paint = (g, k) => setColor(g.index ? g.toNonIndexed() : g, k), L = []; [0.97, 1, 0.93, 1.03].forEach((k, i) => {   // bath towels, folded in three: a round fold on one side, three loose edges on the other
    const y = i * 0.0465, d = i % 2 ? -1 : 1, col = (m) => c(0xc0b79f).multiplyScalar(k * m), put = (g) => { g.rotateY(i % 2 ? 0.05 : -0.035); g.translate((i - 1.5) * 0.005, y, (i % 2) * 0.004); L.push(g); };
    [0, 1, 2].forEach((j) => { const g = rBox(0.36 - j * 0.004, 0.0152, 0.226 + (j === 1 ? -0.008 : 0.004 * j), 0.0074, 2).clone(); g.translate((j - 1) * 0.0015, j * 0.0154, -d * (0.012 + 0.002 * j)); put(paint(g, col(j === 1 ? 0.86 : 1))); });
    const f = new THREE.CylinderGeometry(1, 1, 0.354, 10, 1, false, 0, Math.PI); f.rotateX(0); f.rotateZ(Math.PI / 2); f.scale(1, 0.0232, 0.019); if (d < 0) f.rotateY(Math.PI); { const P = f.attributes.position; let m = 0; for (let v = 0; v < P.count; v++) m += P.getZ(v); if (m * d < 0) f.rotateY(Math.PI); } f.computeVertexNormals(); f.translate(0, 0.0231, d * 0.099); put(paint(f, col(0.98)));
  });
  const S = shearsBits(0.1).map(([g, k]) => { const q = paint(g, c(k ? 0x101011 : 0xa4a8a9)); q.translate(0, 0, -0.066); return q; });
  return { towels: mk(all(L), 2), shears: mk(all(S), 1) };
}

// ---------------------------------------------------------------- Lorraine, who is never without one
function lorraineSits() {
  const S = P3S, p = PEOPLE.list.find((q) => q.kind === 'lorraine'); if (!p || S.lor) return; S.lor = p; acts(p, { sit: 1, seat: 0.5, desk: [0.3, 0.9], edge: false, lean: 0.05, at: { restL: moAt(-19.9, 0.66, -31.4) } }); handTo(p, 1, 'lap', 0); smokes(p, -1); p.gaze = moAt(-23.1, 1.2, -31.6); p.headK = 0.9;
}
function lorBack() { const p = P3S.lor; if (!p) return; p.gaze = moAt(-23.1, 1.2, -31.6); p.mood = null; p.smk.wait = false; actTo(p, { turn: 0, look: 0, lean: 0.05, nod: 0 }, 1.1); }

// ---------------------------------------------------------------- the machine
function jerky() {
  if (!pay(1)) { showToast('It wants a dollar'); return; } const at = MOTEL.pos.jerky; HERO.toward = moYaw(Math.PI); storySound('vend', at, 1); const first = !GAME.story.picks.jerky; GAME.story.picks.jerky = 1;
  STORY.on ? STORY.cues.push([2.3, eatJerky, true]) : setTimeout(eatJerky, 2300); function eatJerky() { healed(20); if (first) talk(['P3_WADE_01']); else showToast('Sasquatch Jerky'); }
}

// ---------------------------------------------------------------- the office
function officeCast() {
  const S = P3S, L = STORY.cast; lookStop(); setFlash(false); if (HANDY.kind) handyEnd(); STORY.hide = true; L.length = 0; STORY.things = {};
  S.wade = acts(actor({ ...CAST_ME.wade, pos: mo(-19.02, 0, -29.38), yaw: moYaw(Math.PI), headK: 0.9 }), { lean: 0.12, desk: [1.06, 0.3], at: { restL: moAt(-19.33, 1.06, -29.92), tips: moAt(-18.6, 1.17, -30.1) } }); handTo(S.wade, 1, 'rest', 0); S.wade.gaze = moAt(-18.55, 1.1, -30.1); S.wade.mood = { smile: 0, brow: 0.05, lids: 0.1, mouth: 0 }; L.push(S.wade); Object.assign(STORY.at, { wade: S.wade, lorraine: S.lor });
  if (S.lor) { S.lor.mood = { smile: 0, brow: 0.05, lids: 0.22, mouth: 0 }; S.lor.smk.wait = true; } LIGHTS.timer = 0;
}
function lorLooks() { const p = P3S.lor; if (!p) return; actTo(p, { turn: 0.62, look: 0.15 }, 0.75); p.gaze = eyesOn(P3S.wade); p.mood.brow = 0.25; p.mood.lids = 0.15; }
function officeOver() {
  const S = P3S; STORY.cast.length = 0; STORY.hide = false; S.wade = null; delete STORY.at.wade; delete STORY.at.lorraine; lorBack(); S.rung = true; const q = mo(-19.05, 0, -29.3); storyPut(q.x, q.z, moYaw(0.5));
}
const face3 = (who, dx = 0, dy = -0.03, dz = 0, F = 'R') => () => { const p = P3S[who]; if (!p || !FOLK.kinds[p.kind]) return rn(0.4, 1.5, -2); const e = eyesOn(p)(), d = (F === 'R' ? MOTEL.R9.F : MOTEL.F).D(dx, 0, dz); return new THREE.Vector3(e.x + d.x, e.y + dy, e.z + d.z); };
const cut3 = (P) => (from, look, lens, o = {}) => { const T = o.tall, f = (v) => (typeof v === 'function' ? v : () => P(...v)), s = { ...o, from: f(from), look: f(look), lens }; if (o.to) s.to = f(o.to); if (o.look2) s.look2 = f(o.look2); if (T) { s.tall = { ...T }; for (const k of ['from', 'to', 'look', 'look2']) if (T[k]) s.tall[k] = f(T[k]); } return { shot: s }; }, cutR = cut3((...v) => rn(...v)), cutM = cut3((...v) => mo(...v));
const SHOT3 = {
  sign: () => { const q = () => P3S.sign || (P3S.sign = mshot(24, 1.6, 1.65, 3.5, -6.4, 6.4)); return { shot: { from: () => q().pos, look: () => q().at, lens: 40, to: () => q().pos.clone().lerp(q().at, 0.05), sec: 5, ease: 'lin', tall: { lens: 34 } } }; },
  over: () => cutM([-20.02, 1.56, -27.62], [-19.5, 1.3, -31.4], 27, { to: [-19.98, 1.55, -27.8], sec: 8, tall: { from: [-19.72, 1.6, -27.15], to: [-19.7, 1.59, -27.3], look: [-19.4, 1.28, -31.4], lens: 31 } }),
  lor: (lens = 27) => cutM([-20.62, 1.24, -30.78], face3('lor', 0, -0.05, 0, 'M'), lens, { to: [-20.56, 1.24, -30.8], sec: 7, tall: { from: [-20.72, 1.24, -30.7], to: [-20.68, 1.24, -30.72], lens: lens + 5 } }),
  wade: (lens = 27) => cutM([-19.62, 1.42, -31.0], face3('wade', 0, -0.05, 0, 'M'), lens, { to: [-19.58, 1.42, -30.96], sec: 6, tall: { lens: lens + 4 } }),
};

// ---------------------------------------------------------------- June's key
const LOCK9 = { at: null, r: 9, label: 'Unlock Room Nine', hold: 1.25, work: 'key', start() { WORK.at = rn(0.705, 1.075, 0.02); P3S.key = 0; }, during(k) { if (!P3S.key && k > 0.22) { P3S.key = 1; storySound('key', WORK.at, 1); } }, run() { GAME.story.picks.r9 = 1; storySound('creak', rn(1.2, 1.2, -0.2), 1); if (!flashOn && GAME.cell > 0.02) flashKey(); } };

// ---------------------------------------------------------------- the shower
function showerOn(at = 1) { const S = P3S; if (S.wet) return; S.wet = true; S.wiped = false; storySound('pipes', rn(0.9, 1.6, -6.2), 1); STORY.cues.push([0.55, () => { MOTEL.shower.force = at; GLASS.kTo = 1; GLASS.kV = 0.22; fogFill(); }, true]); }
function showerTick(dt) { const S = P3S, L = LOOKC; if (!GAME.seen.cork || GAME.story.picks.shower || S.wet) return; S.ct += dt; if (S.ct > (L.on && L.id === 'cork' ? 2.4 : 0.8)) showerOn(); }
// three strokes with the flat of the hand, each a little lower
function lookTo(q) { const dx = q.x - ME.x, dz = q.z - ME.z; return (dx * -Math.sin(CAM.yaw) + dz * -Math.cos(CAM.yaw)) / Math.max(0.05, Math.hypot(dx, dz)); }   // 1: straight at it
const VALVE = rnAt(2.07, 0.965, -5.9);   // the hot tap in the tub
const wipePath = (k) => { const n = Math.min(2.999, k * 3), i = Math.floor(n), f = n - i, e = smooth(0, 1, f); return [(i % 2 ? 1 - 2 * e : 2 * e - 1) * 0.235 + 0.01, 0.17 - 0.135 * (i + smooth(0.55, 1, f) * 0.999) - 0.02 * Math.sin(Math.PI * f)]; };
const wipeMay = () => (storyIs('P3') ? P3S.wet && !P3S.wiped && !STORY.scene : !STORY.on && !!GAME.seen.mirror && (HOLD.a?.work === 'wipe' || MOTEL.shower.steam > 0.4 && !GLASS.wiped));
function wipeAction() {
  const R = MOTEL.R9; if (!R || !GLASS.mesh) return; const st = rn(0.25, 0, -5.6);
  ACTIONS.push({ at: rn(0.2, 1.5, -6.2), r: 1.45, label: 'Wipe the mirror', story: true, on: wipeMay, hold: 2.5, work: 'wipe', stand: { x: st.x, z: st.z, yaw: r9Yaw(Math.PI) },
    start() { const S = P3S; S.shot = 0; S.lit = flashOn; S.k = 0; S.st = -1; WORK.wipe = wipePath(0); WORK.wx = undefined; },
    during(k) { const S = P3S; if (!S.shot) { S.shot = 1; if (flashOn) setFlash(false); shotSet({ from: rnAt(0.66, 1.72, -4.72), to: rnAt(0.6, 1.71, -4.86), look: rnAt(0.17, 1.6, -6.37), lens: 40, sec: 3, soft: true, tall: { from: rnAt(0.6, 1.72, -4.5), to: rnAt(0.55, 1.71, -4.62), lens: 36 } }); } if (WORK.k < 0.8) return; for (let u = S.k; u < k; u += 0.012) { const [x, y] = wipePath(u); fogWipe(x, y); } S.k = k; WORK.wipe = wipePath(k); const i = Math.floor(k * 3); if (i !== S.st && i < 3) { S.st = i; storySound('rub', rn(0.2, 1.6, -6.3), 0.8 + 0.2 * i); } },
    stop() { const S = P3S; if (S.shot) handBack(0.5); S.shot = 0; if (S.lit) setFlash(true); if (GLASS.wiped) GLASS.back = 9; }, run() { const S = P3S; S.shot = 0; S.wiped = true; if (storyIs('P3')) return; GLASS.back = 40; handBack(0.7); if (S.lit) setFlash(true); } });
}

// ---------------------------------------------------------------- the mirror, and who knocks
function mirrorCast() {
  const S = P3S, L = STORY.cast; setFlash(false); if (HANDY.kind) handyEnd(); STORY.hide = true; L.length = 0; const palm = wipePath(1); if (!GLASS.wiped) for (let u = 0; u < 1; u += 0.012) fogWipe(...wipePath(u)); GLASS.back = 0;
  S.wade = acts(actor({ ...CAST_ME.wade, pos: rn(0.25, 0, -5.6), yaw: r9Yaw(Math.PI), headK: 0.55 }), { lean: 0.22, edge: false, at: { palm: () => rn(GLASS.c[0] + palm[0], GLASS.c[1] + palm[1], GLASS.c[2]), tips: VALVE } }); handTo(S.wade, 1, 'palm', 0); S.wade.mood = { smile: 0, brow: 0.12, lids: 0, mouth: 0.02 }; S.wade.gaze = rnAt(0.2, 1.66, -6.5);
  S.vis = acts(actor({ kind: 'lorraine', scale: 1, seedA: S.lor?.seedA ?? 0.4, tint: S.lor ? S.lor.tint || (S.lor.tint = folkTint(S.lor, FOLK.kinds.lorraine)) : undefined, top: 0x5a83b4, pants: 0x4a3a34, pos: rn(1.2, 0, 0.12), yaw: r9Yaw(Math.PI) + 0.12, headK: 0.9, on: false }), { lean: 0.04, edge: false, at: { knock: rnAt(1.655, 1.34, -0.24) } }); handTo(S.vis, 1, 'carry', 0); handTo(S.vis, -1, 'knock', 0); S.vis.mood = { smile: -0.05, brow: -0.1, lids: 0.05, mouth: 0 }; S.vis.gaze = eyesOn(S.wade);
  S.vis.after = () => { const p = S.vis; if (!S.load) return; const K = FOLK.kinds.lorraine, k = sizeOf(p), q = _acA.set(0.03, K.girth.waistY + 0.125, K.girth.bellyZ + 0.155).multiplyScalar(k).applyAxisAngle(UPV, p.yaw).add(p.pos); FOLK.prop('towels', lying(q, p.yaw + 0.04)); };
  S.load = true; L.push(S.wade, S.vis); STORY.at.lorraine = S.vis; STORY.at.wade = S.wade; if (S.lor) S.lor.when = () => !S.vis; MOTEL.R9.key.level = 1; LIGHTS.timer = 0;
}
function knockThree() { const p = P3S.vis; let t = 0, n = 0; STORY.hush = STORY.hushTo = 0; p.on = true; storySound('knock', rn(1.66, 1.34, -0.24), 1); tickOn('knock', (dt) => { t += dt; const u = t / 0.34, f = u % 1; actTo(p, { lift: u < 3 ? Math.max(0, 1 - Math.abs(f - 0.5) * 2) : 0 }, 0); if (t > 1.1 && !n) { n = 1; actTo(p, { lift: 0 }, 0); tickOff('knock'); } }); }
function mirrorOver(skipped) {
  const S = P3S, K = GAME.story.picks; K.shower = 1; if (GAME.have.scissors) giveScissors(); STORY.cast.length = 0; STORY.hide = false; S.wade = S.vis = null; S.wet = false; S.wiped = true; S.load = false; if (S.lor) S.lor.when = null; delete STORY.at.lorraine; delete STORY.at.wade; for (const k of ['knock', 'steps']) tickOff(k); MOTEL.R9.key.level = 0; MOTEL.shower.force = 0; MOTEL.hold9 = null; STORY.hush = STORY.hushTo = 0; towelsLie();
  if (!GAME.seen.mirror) { writePage('mirror'); nerveShock(SCARES.mirror); } GLASS.back = 26; const q = rn(0.25, 0, -4.35); storyPut(q.x, q.z, r9Yaw(0.25)); if (!flashOn && GAME.cell > 0.02) setFlash(true);
}
function towelsLie() { const q = rn(0.62, TOWELY, -2.85); thing('towels', 'towels', lying(q, r9Yaw(Math.PI / 2 + 0.12))); }
const TOWELY = 0.655;
function giveScissors() { GAME.have.scissors = 0; GAME.story.picks.shears = 1; trust(4, true); ledgerStale(); }
Object.assign(SHOT3, {
  mirror: () => cutR([0.6, 1.71, -4.86], [0.17, 1.6, -6.37], 40, { to: [0.76, 1.7, -5.12], look2: [0.4, 1.655, -6.37], lens2: 27, sec: 4.6, tall: { from: [0.7, 1.72, -4.92], to: [0.78, 1.7, -5.16], look: [0.24, 1.6, -6.37], look2: [0.38, 1.64, -6.37], lens: 40, lens2: 32 } }),
  turns: (lens = 30) => cutR([0.02, 1.62, -4.5], face3('wade', 0.02, -0.04), lens, { to: [0.03, 1.62, -4.56], sec: 5, tall: { from: [0.1, 1.62, -4.35], to: [0.1, 1.62, -4.4], lens: lens + 2 } }),
  door: (lens = 33) => cutR([0.12, 1.56, -3.1], [1.16, 1.34, 0.1], lens, { to: [0.16, 1.55, -2.95], sec: 6, tall: { from: [0.35, 1.56, -3.2], to: [0.38, 1.55, -3.05], look: [1.2, 1.32, 0.1], lens: 34 } }),
  vis: (lens = 25) => cutR([0.62, 1.52, -1.75], face3('vis', 0, -0.06), lens, { to: [0.64, 1.52, -1.7], sec: 6, tall: { lens: lens + 5 } }),
  bath: () => cutR([1.3, 1.24, -6.1], [2.1, 0.97, -5.93], 38, { to: [1.34, 1.22, -6.09], sec: 4, tall: { from: [1.36, 1.24, -6.1], to: [1.4, 1.22, -6.09], look: [2.1, 0.98, -5.92], lens: 38 } }),
  leaves: () => cutR([-0.55, 1.42, -3.95], [1.0, 0.98, -0.6], 36, { to: [-0.52, 1.42, -3.9], sec: 5, tall: { from: [-0.2, 1.5, -4.3], look: [0.95, 0.95, -0.6], lens: 36 } }),
});
const mirrorScene = () => ({ scene: [
  () => { goalSet(null); mirrorCast(); STORY.hushTo = 1; }, SHOT3.mirror(), 1.5, () => { P3S.wade.gaze = rnAt(0.62, 1.6, -9.5); P3S.wade.mood.lids = -0.1; handTo(P3S.wade, 1, '', 1.2, 0); actTo(P3S.wade, { lean: 0.08 }, 1.2); }, 2.0, () => { P3S.wade.gaze = rnAt(-0.1, 1.55, -8.6); }, 1.35,
  () => { MOTEL.hold9 = -1.55; MOTEL.R9.doorAng = -1.5; knockThree(); nerveShock(SCARES.mirror); writePage('mirror'); P3S.wade.mood.brow = 0.6; P3S.wade.mood.lids = -0.35; }, 0.22,
  () => { const W = P3S.wade; handTo(W, 1, '', 0); W.headK = 0.9; W.yaw = r9Yaw(0.42); actTo(W, { turn: 0.85, look: 0.35, lean: 0.03 }, 0); actTo(W, { turn: -0.12, look: 0 }, 0.6); W.gaze = eyesOn(P3S.vis); }, SHOT3.turns(), 1.35,
  SHOT3.door(), () => { handTo(P3S.vis, -1, '', 0.7, 0.02); }, 0.35, { cue: [[2.35, SHOT3.vis()]] }, 'P3_LOR_02', 0.25,
  SHOT3.turns(27), () => { Object.assign(P3S.wade.mood, { brow: 0.2, lids: 0.05 }); }, 0.45, 'P3_WADE_03', 0.5,
  SHOT3.bath(), () => { const W = P3S.wade; W.pos.copy(rn(1.74, 0, -5.36)); W.yaw = r9Yaw(Math.PI); W.gaze = VALVE; actTo(W, { turn: 0, look: 0, lean: 0.3 }, 0); handTo(W, -1, 'lap', 0); handTo(W, -1, 'tips', 0.75, 0.04); }, 0.9, () => { storySound('tap', VALVE(), 1); MOTEL.shower.force = 0; }, 1.4,
  () => { const W = P3S.wade; W.pos.copy(rn(0.25, 0, -5.6)); W.yaw = r9Yaw(0.42); W.gaze = eyesOn(P3S.vis); handTo(W, -1, '', 0); actTo(W, { turn: -0.12, lean: 0.03 }, 0); },
  SHOT3.vis(24), () => { P3S.vis.mood.brow = 0.05; }, 0.4, 'P3_LOR_03', 0.4,
  () => (GAME.have.scissors ? [SHOT3.turns(27), () => { const W = P3S.wade; W.yaw = r9Yaw(0.2); W.gaze = eyesOn(P3S.vis); actTo(W, { turn: 0.1 }, 0); W.mood.smile = 0.25; W.ac.at.show = [0.33, 0.17, 0.12]; handTo(W, -1, 'show', 0.6, 0.05); W.after = (row) => { if (W.ac.h[1].to === 'show') FOLK.prop('shears', heldM(W, row, -1, 'pinch')); }; storySound('snip', W.pos, 1); }, 0.5, 'P3_WADE_05', 0.2, SHOT3.vis(24), () => { P3S.vis.mood.brow = 0.45; P3S.vis.mood.smile = 0.2; }, 'P3_LOR_05', 0.3, () => { giveScissors(); }] : null),
  () => { const p = P3S.vis; P3S.load = false; towelsLie(); const w = (x, z) => { const q = rn(x, 0, z); return [q.x, q.z]; }; p.gaze = null; p.after = null; p.pos.copy(rn(0.95, 0, 0.35)); walkAlong(p, [w(0.3, 0.85), w(-1.6, 1.0), w(-6, 1.0)], 1.05); P3S.wade.gaze = eyesOn(p); }, SHOT3.leaves(), 2.9,
], end: mirrorOver, back: 0 });

// ---------------------------------------------------------------- the tape
const RECAT = (x, y, z) => () => MOTEL.R9.rec.P(x, y, z), PLAYKEY = RECAT(-0.05, 0.062, 0.085);
function tapeCast() {
  const S = P3S, L = STORY.cast; setFlash(false); if (HANDY.kind) handyEnd(); STORY.hide = true; L.length = 0;
  S.wade = acts(actor({ ...CAST_ME.wade, pos: rn(1.22, 0, -3.98), yaw: r9Yaw(Math.PI), headK: 0.8 }), { sit: 1, seat: BEDY, foot: 0.44, lean: 0.24, edge: false, desk: [0.64, 0.3], at: { tips: PLAYKEY } }); handTo(S.wade, 1, 'lap', 0); handTo(S.wade, -1, 'lap', 0); S.wade.gaze = PLAYKEY; S.wade.mood = { smile: 0, brow: 0.05, lids: 0.12, mouth: 0 }; L.push(S.wade); STORY.at.wade = S.wade; LIGHTS.timer = 0;
}
const BEDY = 0.55;
function dimTo(k, sec) { const a = MOTEL.dim ?? 1; let t = 0; tickOn('dim', (dt) => { t += dt; MOTEL.dim = lerp(a, k, smooth(0, 1, t / sec)) * (t < sec ? 1 : 1); if (t > sec) tickOff('dim'); }); }
function tapeOver(skipped) {
  const S = P3S; STORY.cast.length = 0; STORY.hide = false; S.wade = null; delete STORY.at.wade; S.hum?.stop(); S.hum = null; tickOff('dim'); MOTEL.dim = 1; STORY.hush = STORY.hushTo = 0; if (skipped) nerveShock(14); GAME.story.picks.tape = 1; if (!GAME.took.tape) takeThing('tape'); const q = rn(0.75, 0, -4.35); storyPut(q.x, q.z, r9Yaw(-1.9)); if (GAME.cell > 0.02) setFlash(true);
  tip('nerve', 'Nerve', 'The dark wears you down, and so does what lives in it. Light, coffee, a cigarette or the car radio will steady you.');
}
Object.assign(SHOT3, {
  sits: (lens = 37) => cutR([0.5, 1.2, -4.7], face3('wade', 0.03, -0.09), lens, { to: [0.53, 1.19, -4.69], sec: 6, tall: { from: [0.46, 1.2, -4.7], to: [0.48, 1.2, -4.7], lens: lens + 2 } }),
  key: () => cutR([1.38, 0.98, -4.7], [1.8, 0.69, -4.46], 36, { to: [1.4, 0.97, -4.69], sec: 4, tall: { lens: 34 } }),
  room: () => cutR([-1.45, 1.5, -1.0], [1.25, 0.9, -4.0], 38, { to: [-1.3, 1.48, -1.2], sec: 7, ease: 'lin', tall: { from: [-0.9, 1.5, -0.7], to: [-0.8, 1.5, -0.85], look: [1.2, 0.95, -4.0], lens: 36 } }),
  push: () => cutR([0.46, 1.17, -4.7], face3('wade', 0.03, -0.07), 38, { to: [0.76, 1.15, -4.72], lens2: 30, sec: 9, ease: 'lin', tall: { lens: 40, lens2: 32 } }),
});
const tapeScene = () => ({ scene: [
  () => { goalSet(null); tapeCast(); }, SHOT3.sits(), 0.7, { cue: [[1.1, () => { P3S.wade.gaze = rnAt(-0.78, 1.5, 0.4); }], [2.6, () => { P3S.wade.gaze = PLAYKEY; }]] }, 'P3_WADE_02', 0.35,
  () => { handTo(P3S.wade, -1, 'tips', 0.75, 0.05); actTo(P3S.wade, { lean: 0.5, turn: -0.3 }, 0.8); }, 0.35, SHOT3.key(), 0.55, () => { storySound('play', PLAYKEY(), 1); }, 0.25, () => { P3S.hum = storySound('tape', PLAYKEY(), 1); handTo(P3S.wade, -1, 'lap', 0.9, 0.04); actTo(P3S.wade, { lean: 0.26, turn: 0 }, 1.1); }, 1.6,
  SHOT3.room(), () => { P3S.wade.gaze = rnAt(1.5, 0.4, -4.6); STORY.hushTo = 0.6; dimTo(0.42, 9); }, 1.6, { cue: [[3.4, SHOT3.push()]] }, 'P3_HUM_01', 0.9,
  { cue: [[0.35, () => { nerveShock(14); const W = P3S.wade; W.mood.lids = -0.3; W.mood.brow = 0.45; W.gaze = PLAYKEY; MOTEL.dim = 0.2; }]] }, 'P3_TAPE_01', 0.35,
  () => { handTo(P3S.wade, -1, 'tips', 0.3, 0.04); actTo(P3S.wade, { lean: 0.55, turn: -0.3 }, 0.3); }, 0.32, () => { P3S.hum?.stop(); P3S.hum = null; storySound('stop', PLAYKEY(), 1.2); STORY.hush = STORY.hushTo = 0; dimTo(1, 0.4); }, 1.5,
  SHOT3.sits(33), () => { const W = P3S.wade; handTo(W, -1, 'lap', 0.8, 0.03); actTo(W, { lean: 0.2, turn: 0 }, 0.8); W.gaze = rnAt(0.3, 0.9, -4.7); Object.assign(W.mood, { lids: 0.15, brow: 0.05, smile: 0.12 }); }, 0.8, 'P3_WADE_07', 0.6,
], end: tapeOver });

// ---------------------------------------------------------------- what is still to find
const tapeDue = () => !!GAME.seen.tape && !GAME.story.picks.tape && !LOOKC.on && !P3S.wet && MOTEL.in9;
function fiveGoal() { const S = P3S, n = fiveN(); S.idle = 0; S.count = n; return { goal: `Look around Room Nine (${n} of 5)`, sign: 'A', up: 0.3, at: fiveAt, keep: true, till: roomMoved }; }
function fiveAt() { const S = P3S; if (!MOTEL.in9) return rn(1.15, 1.2, 0); if (S.idle < 35) return null; let b = null, d = 1e9; for (const k of FIVE) { if (fiveDone(k)) continue; const q = rn(...FIVEAT[k]), e = q.distanceTo(ME); if (e < d) { d = e; b = q; } } return b; }
function roomMoved() { return tapeDue() || P3S.wet && !GAME.story.picks.shower || fiveN() !== P3S.count; }
function roomNext() {   // what comes next, from what he has seen so far. Puts itself back at the end, until everything is done
  const K = GAME.story.picks; if (tapeDue()) return [0.3, tapeScene(), roomNext]; if (P3S.wet && P3S.wiped) return [mirrorScene(), roomNext];
  if (P3S.wet) return [{ goal: 'Somebody is running the shower', at: rnAt(0.2, 1.3, -5.9), sign: 'A', up: 0.4, keep: true, till: () => P3S.wiped }, roomNext];
  if (fiveN() < 5 || !K.shower) return [fiveGoal(), roomNext]; return [{ till: () => !LOOKC.on }];
}

MISSIONS.push({
  id: 'P3', name: 'Room Nine', date: 'October 12, 1996', day: 0, hour: 19.17, drift: 0.05, till: 20.9, rain: 0.62, fog: 0.22, cars: 3, maybe: ['P3_WADE_01', 'P3_WADE_05', 'P3_LOR_05'],
  build() {
    lorraineSits(); glassBuild(); wipeAction(); if (!MOTEL.R9) return; const M = MOTEL, here = (n) => storyIs('P3') && STORY.part === n && !STORY.scene && !TALK.L;
    if (M.pos.jerky) ACTIONS.push({ at: M.pos.jerky, r: 1.3, label: 'Sasquatch Jerky, $1', on: () => !storyOnly() && !(P3S.jt > U.time.value), run: () => { P3S.jt = U.time.value + 4; jerky(); }, story: true });
    ACTIONS.push({ at: mo(-18.8, 1.1, -30), r: 1.75, label: 'Ring the bell', on: () => here(0) && !P3S.rung && M.open, run: () => { P3S.rung = true; }, story: true });
    LOCK9.at = rn(0.705, 1.05, 0.05); { const q = rn(0.93, 0, 0.5); LOCK9.stand = { x: q.x, z: q.z, yaw: r9Yaw(Math.PI) }; } ACTIONS.push({ at: LOCK9.at, r: 1.5, label: LOCK9.label, on: () => here(1) && !GAME.story.picks.r9 && !HOLD.a, run: () => holdStart(LOCK9, 'auto'), story: true });
    if (M.R9.shears) ACTIONS.push({ at: M.R9.shears.P(0, 0, 0), r: 1.15, later: () => (storyIs('P3') && !GAME.seen.salt && lookTo(CLUES.salt.at) > lookTo(M.R9.shears.P(0, 0, 0)) ? 0.7 : 0), label: 'Take the scissors', on: () => !GAME.took.shears && !LOOKC.on, run: () => { takeThing('shears'); GAME.have.scissors = 1; ledgerStale(); storySound('snip', ME, 1); showToast('Lorraine’s good scissors'); }, story: true });
    ACTIONS.push({ at: mo(-19.2, 1.2, -30), r: 1.7, label: 'Give her the scissors', on: () => GAME.have.scissors > 0 && M.open && !TALK.L && !here(0), run: () => { const p = P3S.lor; actTo(p, { turn: 0.62, look: 0.15 }, 0.8); p.gaze = () => ME; p.smk.wait = true; talk(['P3_WADE_05', 0.2, () => { giveScissors(); storySound('snip', ME, 1); }, 'P3_LOR_05'], { at: { lorraine: p }, end: lorBack }); }, story: true });
    MARKS.list.push({ id: 'gtruck', sign: 'G', at: () => M.truck?.tail, on: () => storyIs('P3') && !STORY.scene && !GAME.seen.truck, far: 70 });
  },
  clean() { const S = P3S; S.rung = S.wet = S.wiped = false; S.ct = S.idle = S.shot = 0; S.hum?.stop(); S.hum = null; S.wade = S.vis = null; S.load = false; if (S.lor) { S.lor.when = null; lorBack(); actNow(S.lor); } if (!MOTEL.R9) return; MOTEL.shower.force = null; MOTEL.hold9 = null; MOTEL.dim = 1; MOTEL.R9.key.level = 0; GLASS.k = GLASS.kTo = 1; fogFill(); },
  done() { const G = GAME, K = G.story.picks; for (const k of [...FIVE, 'mirror']) G.seen[k] = G.seen[k] || 1; for (const k of ['key', 'tape']) G.took[k] = 1; K.r9 = K.tape = K.shower = 1; G.have.nine = 1; G.day = Math.max(G.day, 0); },
  parts: [
    { id: 'office', set() { carP3(); const q = mo(-19.2, 0, -26.2); storyPut(q.x, q.z, moYaw(Math.PI)); }, steps: [
      () => { p3Quiet(); STORY.cars = 3; STORY.drift = 0.05; }, 0.8, { card: ['Room Nine', 'Wade Calloway'], sec: 5 },
      { goal: 'Check in with Lorraine', at: () => MOTEL.pos.counter, sign: 'A', up: 1.6, keep: true, till: () => P3S.rung },
      { black: 1, sec: 0.3 },
      { scene: [
        () => { goalSet(null); officeCast(); }, SHOT3.sign(), { black: 0, sec: 0.4, go: true }, 2.5,
        SHOT3.over(), 0.35, () => { handTo(P3S.wade, -1, 'tips', 0.8, 0.05); }, 0.45,
        { cue: [[0.35, () => { P3S.wade.gaze = eyesOn(P3S.lor); }], [1.0, () => handTo(P3S.wade, -1, '', 0.9, 0)], [2.75, SHOT3.lor(27)], [3.1, lorLooks], [5.25, SHOT3.over()], [7.8, SHOT3.lor(24)]] }, 'P3_LOR_01', 0.35,
        SHOT3.wade(), () => { P3S.wade.mood.brow = 0.25; }, 0.3, 'P3_WADE_04', 0.2,
        SHOT3.lor(26), { cue: [[1.5, () => { const p = P3S.lor; actTo(p, { turn: 0, look: 0 }, 1.0); p.gaze = moAt(-23.1, 1.2, -31.6); p.mood.lids = 0.25; p.mood.brow = -0.05; }], [4.6, () => { P3S.lor.smk.wait = false; P3S.lor.smk.t = 0.05; }]] }, 'P3_LOR_04', 2.3,
      ], end: officeOver },
    ] },
    { id: 'room', hour: 19.35, set() { carP3(); p3Quiet(); const K = GAME.story.picks, q = K.r9 ? rn(0.7, 0, -1.7) : mo(-19.2, 0, -26); storyPut(q.x, q.z, K.r9 ? r9Yaw(Math.PI) : moYaw(0)); }, steps: [
      () => { p3Quiet(); STORY.drift = 0.05; },
      () => (GAME.story.picks.r9 ? null : [{ goal: 'Go to Room Nine', at: rnAt(0.9, 1.1, 0.2), sign: 'A', keep: true, till: () => GAME.story.picks.r9 }, { goal: 'Go to Room Nine', at: rnAt(1.15, 1.1, 0), sign: 'A', keep: true, till: () => MOTEL.in9 }]),
      () => { P3S.count = -1; tickOn('shower', showerTick); tickOn('idle', (dt) => { P3S.idle += dt; }); tip('look', 'Take your time', IS_TOUCH ? 'Look at things that catch the light. What matters goes into the Ledger.' : 'Look at things that catch the light. What matters goes into the Ledger, J.'); }, roomNext,
    ] },
    { id: 'go', hour: 20.4, set() { carP3(); p3Quiet(); MISSIONS[STORY.m].done(); takenAway(); const q = rn(0.6, 0, -1.7); storyPut(q.x, q.z, r9Yaw(0)); }, steps: [
      () => { p3Quiet(); GAME.story.picks.shower = GAME.story.picks.tape = 1; STORY.drift = 0.3; STORY.till = 21.5; STORY.cars = 2; }, 0.6,
      { goal: 'Drive to Gus’s cabin', at: () => CABIN.F.P(0, 1.2, 5), sign: 'A', keep: true, till: () => DRIVE.on && Math.hypot(DRIVE.p.x - MOTEL.doorPos.x, DRIVE.p.z - MOTEL.doorPos.z) > 95 },
      { black: 1, sec: 1.1 },
    ] },
  ],
});
function carP3() { const q = mo(-12, 0, -13); deaconPut(q.x, q.z, moYaw(-Math.PI / 2)); }   // where the Deacon stands when somebody starts here
function p3Quiet() { if (P3S.wet) return; MOTEL.shower.force = 0; if (!GAME.story.picks.shower) { GLASS.k = GLASS.kTo = 0; MOTEL.shower.on = MOTEL.shower.steam = 0; } }   // the shower keeps still until he has read the board

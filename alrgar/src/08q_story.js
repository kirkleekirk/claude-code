// =====================================================================================
// STORY — the missions as data, and what plays them: scenes with camera shots, spoken lines, objectives, checkpoints. The missions themselves are 08qa_… and after.
//   MISSIONS.push({ id, name, date, who, day, hour, rain, fog, drift, parts: [{ id, set, steps }], done })
//     who: 'gus' or 'wade'   day, hour, rain, fog: how the world is when it begins; hour then creeps on by `drift` hours a minute, and no further than `till`
//     a part is a stretch between two checkpoints: it is saved when it begins. set() puts everything right when somebody starts exactly there (a save, the debug menu, a new try); it does not run when the part before just ended
//     done(): what he has afterwards; the debug menu uses it to jump past a mission
//   Steps, one after another:
//     1.5                          wait            () => { … }   do something; a list it returns is played next
//     'ID', ['ID', pause], { ask } talking, as in 08n_talk.js; who stands where comes from STORY.at (set it with { at: { eli: person } })
//     { goal: 'Get to the payphone', at, sign, till, sec }   an objective: written on the screen, marked in the world, over when till() says so. goal: '' clears it
//     { till: () => bool, sec }    wait for something, sec seconds at most
//     { scene: [steps], end }      a cutscene: he stands still, no buttons, a second tap or Space skips it. end(skipped) sets the world to how it is afterwards, whichever way it ended
//     { shot: { from, to, look, look2, lens, lens2, sec, ease, shake, tall } }   the camera, from here on (it does not wait). Places are [x, y, z], a Vector3 or a function; tall: other values for a phone held upright
//       in: true   the camera is inside the Deacon (no glass in the way, rain on it, his whole head to be seen)   mirror: true   its rear-view mirror shows what is behind (08ed_mirror.js)
//     { hand: sec }                the camera goes back to the player within sec seconds
//     { black: 0 or 1, sec, go }   fade to black or out of it; go: true does not wait for it
//     { card: [name, line], sec }  the name of the mission
//     { cue: [[sec, step], …] }    things that happen meanwhile, counted from now
//     { mark: (skipped) => { … } } a place inside a scene where skipping stops: whoever skips lands here, mark(true) sets the stage for it (a choice nobody may miss)
//   storyGo(m, part) starts anywhere, storyRetry() goes back to the last checkpoint, storyHalt() leaves the story.
// =====================================================================================
const STORY = { on: false, m: -1, part: 0, who: 'wade', run: [], wait: 0, hold: null, cues: [], ticks: {}, at: {}, goal: null, scene: null, shot: null, st: 0, kept: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 55, view: 0, black: 0, blackTo: 0, blackV: 1, hush: 0, hushTo: 0, cab: 0, cars: null, cast: [], things: {}, snap: null, skip: 0, drift: 0, till: 24, wx: null, name: '' };
const MISSIONS = [];
function newStory() { return { at: -1, part: 0, done: 0, picks: {} }; }   // at: the mission that is on, -1: none. done: how many are behind him. picks: what he answered
const missionNow = () => (STORY.on ? MISSIONS[STORY.m] : null), storyPast = (id) => GAME.story.done > MISSIONS.findIndex((m) => m.id === id);
function storyIs(id) { return STORY.on && MISSIONS[STORY.m]?.id === id; }
const storyOnly = () => STORY.on && STORY.who !== 'wade';   // somebody else is being played: no Ledger, no guns, only what the mission offers

// ---------------------------------------------------------------- beginning, going on, leaving
function storyClean() {   // nothing of the part before stays
  const S = STORY; if (TALK.L) talkStop(); sceneOver(); S.run = []; S.cues = []; S.ticks = {}; S.wait = 0; S.hold = null; S.at = {}; S.shot = null; S.hushTo = S.hush = 0; S.cab = 0; S.cars = null; S.cast.length = 0; S.things = {}; S.lamp = null; S.hide = false; S.wx = null; S.stay = ''; DRIVE.auto = null; DRIVE.manTo = 0; if (DRIVE.man) DRIVE.man.gaze = DRIVE.man.mood = null; creditOff(); if (SCORE.id) scoreOut(0.8); HERO.toward = null; goalSet(null); $('card').classList.remove('on'); for (const M of MISSIONS) M.clean?.();
}
function storyGo(m, part = 0, flow = false) {   // flow: straight from the part before, so the world is already as it should be
  const S = STORY, M = MISSIONS[m]; if (!M) return storyHalt(true); if (!flow) { storyClean(); lookStop(); if (DRIVE.on || DRIVE.act) driveQuit(); if (HP.by) heldEnd(); drownClear(); }
  const fresh = !flow || S.m !== m; S.on = true; S.m = m; S.part = part; S.who = M.who || 'wade'; GAME.story.at = m; GAME.story.part = part; document.body.classList.add('story'); document.body.classList.toggle('other', S.who !== 'wade');
  if (fresh) { STATE.clockRun = false; STATE.speed = 1; if (MEET.now) { MEET.car && (MEET.car.law = null); MEET.car = null; meetOver(null, false); } S.drift = M.drift ?? 0; LAW.hush = true; DROWN.wild = false; playAs(S.who); }
  const P = M.parts[part]; if (!flow) { const h = P.hour ?? M.hour; GAME.day = P.day ?? M.day; if (h !== undefined) STATE.hour = h; S.cars = P.cars ?? M.cars ?? null; if (S.cars !== null) TRAFFIC.cars.forEach((c, i) => { if (i >= S.cars) c.act = c.mesh.visible = false; }); STATE.rain = P.rain ?? M.rain ?? STATE.rain; STATE.fogExtra = P.fog ?? M.fog ?? 0; STATE.wet = clamp(0.55 + STATE.rain * 0.6, 0, 1); S.black = S.blackTo = 1; P.set?.(); LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0); EYE.snap = 3; }
  else if (fresh) storyWeather(P.rain ?? M.rain, P.fog ?? M.fog, 8);
  S.till = M.till ?? 24; S.run = [{ L: P.steps.slice(), i: -1 }]; if (!flow && P.fade !== false && !(P.steps[0]?.black === 1)) S.run.push({ L: [{ black: 0, sec: 1.2, go: true }], i: -1 }); storySave(); syncUI();
}
function storySave() { STORY.snap = JSON.stringify(GAME); saveGame('check'); }   // a checkpoint: also what storyRetry goes back to
function storyNext() {   // the part is over
  const S = STORY, M = MISSIONS[S.m]; if (S.part + 1 < M.parts.length) return storyGo(S.m, S.part + 1, true);
  M.done?.(); GAME.story.done = Math.max(GAME.story.done, S.m + 1); if (S.m + 1 < MISSIONS.length) storyGo(S.m + 1, 0, !MISSIONS[S.m + 1].cut); else { storyHalt(true); if (M.id === 'P4') setTimeout(() => { if (!STORY.on) tip('sofar', 'That is the story so far', 'June and the library come with the next piece. Until then the whole island is open, day and night.'); }, 4000); }   // goes when P5 is in
}
function storyHalt(free = true) {   // out of the story, and the island is his
  const S = STORY; if (!S.on && !S.scene) return; storyClean(); S.on = false; S.m = -1; S.blackTo = 0; S.blackV = 1; document.body.classList.remove('story', 'other', 'away'); S.away = false; playAs('wade'); S.who = 'wade'; LAW.hush = false; DROWN.wild = true; if (free) { GAME.story.at = -1; GAME.story.part = 0; STATE.clockRun = true; saveGame('check'); } syncUI();
}
function storyRetry() { const S = STORY; if (!S.on || !S.snap) return false; const g = JSON.parse(S.snap); for (const k of Object.keys(GAME)) if (g[k] !== undefined) GAME[k] = g[k]; HP.out = 0; HP.fall = 0; gunGone(); takenAway(); ledgerStale(); storyGo(GAME.story.at, GAME.story.part); return true; }   // he went down: back to the checkpoint with what he had there
function storyJump(m) {   // the debug menu: as if everything before it had been played
  storyHalt(false); Object.assign(GAME, newGame()); gunGone(); for (let i = 0; i < m; i++) MISSIONS[i].done?.(); GAME.story.done = m; takenAway(); ledgerStale(); storyGo(m, 0);
}
function readStory(g) { const N = newStory(); if (!g || typeof g !== 'object') return N; for (const k of ['at', 'part', 'done']) if (Number.isInteger(g[k])) N[k] = g[k]; if (g.picks && typeof g.picks === 'object') N.picks = g.picks; N.at = clamp(N.at, -1, MISSIONS.length - 1); N.done = clamp(N.done, 0, MISSIONS.length); N.part = Math.max(0, N.part); return N; }   // from a save
function storyResume() {   // from the title screen, when the picture of the title has gone
  const a = GAME.story.at; if (a < 0) return false; if (!MISSIONS[a]) { GAME.story.at = -1; return false; } storyGo(a, Math.min(GAME.story.part, MISSIONS[a].parts.length - 1)); return true;
}

// ---------------------------------------------------------------- who is being played
const CAST_ME = {
  wade: { kind: 'wade', tint: WADETINT, hatKind: null, hat: null, seedA: 0.4, lame: 0, old: 0 },
  gus: { kind: 'gus', tint: [[0.34, 0.075, 0.05], [0.12, 0.105, 0.085], [1, 1, 1]], hatKind: 'beanie', hat: 0x3a434f, hatK: 0.96, seedA: 0.62, lame: 1, old: 1 },
};
function playAs(who) { const b = HERO.body, c = CAST_ME[who]; if (!b || !c) return; const kind = FOLK.on && FOLK.kinds[c.kind] ? c.kind : b.kind; if (b.kind === kind && HERO.lame === c.lame) return; Object.assign(b, c, { kind, g: null }); b.fc = null; HERO.lame = c.lame; HERO.old = c.old; HERO.wind = 0; HERO.snap = true; gunGone(); }

// ---------------------------------------------------------------- the runner
function storyStep(dt) {   // from step, just before the talking
  blackStep(dt); const S = STORY; if (!S.on || TITLE.on) return; S.st += dt; hushStep(dt); if (S.skip > 0) { S.skip -= dt; if (S.skip <= 0) skipAway(); }
  if (S.drift && !S.scene) STATE.hour = Math.min(S.till, STATE.hour + S.drift * dt / 60); if (S.wx) { const w = S.wx, k = Math.min(1, dt / w.left); STATE.rain += (w.rain - STATE.rain) * k; STATE.fogExtra += (w.fog - STATE.fogExtra) * k; if ((w.left -= dt) <= 0) S.wx = null; }
  for (const k of Object.keys(S.ticks)) S.ticks[k]?.(dt); if (!S.on) return; for (const a of S.cast) if (a.way) wayGo(a, dt); if (S.away !== !!S.stay) document.body.classList.toggle('away', S.away = !!S.stay);
  for (let i = 0; i < S.cues.length; i++) { const c = S.cues[i]; if ((c[0] -= dt) <= 0) { S.cues.splice(i--, 1); storyDo(c[1], true); if (!S.on) return; } }
  if (S.goal) goalStep(dt); if (S.wait > 0) { S.wait -= dt; if (S.wait > 0) return; } if (S.hold) { if (!S.hold(dt)) return; S.hold = null; }
  for (let n = 0; n < 60 && S.on; n++) {
    const F = S.run[S.run.length - 1]; if (!F) return storyNext(); if (++F.i >= F.L.length) { S.run.pop(); if (F.scene) { sceneOver(); F.scene.end?.(false); } if (!S.run.length) return storyNext(); continue; }
    storyDo(F.L[F.i], false, F); if (S.wait > 0 || S.hold) return;
  }
}
const spoken = (s) => typeof s === 'string' || Array.isArray(s) && typeof s[0] === 'string' || s && s.ask;
function storyDo(s, aside = false, F = null) {   // aside: a cue, which must not hold up what is going on
  const S = STORY; if (typeof s === 'number') { S.wait = s; return; }
  if (typeof s === 'function') { const q = s(); if (Array.isArray(q) && F) F.L.splice(F.i + 1, 0, ...q); return; }
  if (spoken(s)) { const L = [s]; while (F && F.i + 1 < F.L.length && (spoken(F.L[F.i + 1]) || typeof F.L[F.i + 1] === 'number')) L.push(F.L[++F.i]); let over = false; talk(L, { at: S.at, end: () => { over = true; } }); if (!aside) S.hold = () => over || !TALK.L; return; }
  if (s.at && !s.goal && s.goal !== '') Object.assign(S.at, s.at);
  if (s.mark) { s.mark(false); return; }
  if (s.goal !== undefined) { goalSet(s.goal ? s : null); if (s.till && !aside) { let t = s.sec ?? 1e9; S.hold = (dt) => { if (!s.till() && (t -= dt) > 0) return false; if (!s.keep) goalSet(null); return true; }; } return; }
  if (s.till) { let t = s.sec ?? 1e9; S.hold = (dt) => s.till() || (t -= dt) <= 0; return; }
  if (s.scene) { sceneBegin(s); S.run.push({ L: s.scene.slice(), i: -1, scene: s }); return; }
  if (s.shot) { shotSet(s.shot); if (s.wait) S.wait = s.wait === true ? s.shot.sec : s.wait; return; }
  if (s.hand !== undefined) { handBack(s.hand); return; }
  if (s.black !== undefined) { S.blackTo = s.black; S.blackV = 1 / Math.max(0.001, s.sec ?? 0.8); if (!s.sec) blackPut(s.black); if (!s.go && s.sec) S.wait = s.sec; return; }
  if (s.card) { cardShow(s.card, s.sec ?? 5); return; }
  if (s.cue) { for (const c of s.cue) S.cues.push([c[0], c[1]]); }
}
function storyWeather(rain = STATE.rain, fog = STATE.fogExtra, sec = 6) { STORY.wx = { rain, fog, left: sec }; }
function tickOn(id, f) { STORY.ticks[id] = f; } function tickOff(id) { delete STORY.ticks[id]; }

// ---------------------------------------------------------------- objectives
function goalSet(g) {
  const S = STORY, el = $('goal'); if (!g) { S.goal = null; el.classList.remove('on', 'new'); return; } const same = S.goal?.goal === g.goal; S.goal = Object.assign({}, g, { t: 0 }); $('goalText').textContent = g.goal; $('goalSign').textContent = g.sign || 'A'; el.classList.add('on'); document.documentElement.style.setProperty('--goal', `${Math.max(22, el.offsetHeight)}px`); if (!same) { el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); if (audioOn()) goalSound(); }
}
function goalStep(dt) { const G = STORY.goal; G.t += dt; const dim = G.t > 9; if (dim !== G.dim) { G.dim = dim; $('goal').classList.toggle('dim', dim); } }
const goalPlace = () => { const G = STORY.goal; if (!G || !G.at) return null; return typeof G.at === 'function' ? G.at() : G.at; };
function goalSound() { const ctx = AUDIO.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = gn(0); o.type = 'triangle'; o.frequency.setValueAtTime(392, t); o.frequency.exponentialRampToValueAtTime(330, t + 0.25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.7); chain(o, bq('lowpass', 1600, 0.6), g, AUDIO.fx || AUDIO.master); o.start(t); o.stop(t + 0.75); }
function storyPut(x, z, yaw, pitch = -0.08) { storyBack(); const y = groundHeight(x, z) + CAM.eye; CAM.mode = 'walk'; CAM.yaw = wrapA(yaw + Math.PI); CAM.pitch = pitch; camera.position.set(x, y, z); heroAt(x, y, z, yaw); HERO.snap = true; HERO.cam.copy(camera.position); }   // the player stands here
const nearTo = (at, r) => () => { const q = typeof at === 'function' ? at() : at; return !!q && Math.hypot(q.x - ME.x, q.z - ME.z) < r; };   // for till: he has got there

// ---------------------------------------------------------------- scenes
function sceneBegin(s) {
  const S = STORY; if (S.scene) { S.scene = s; return; } S.scene = s; S.skip = 0; S.st = 0; lookStop(); if (HOLD.a) holdEnd(); HERO.goal = null; HERO.aimOn = false; gunGone(); if (HANDY.kind) handyEnd(); if (SECOND.on) sightEnd(); if (WHEEL.on) wheelClose(); HERO.locked = true; S.view = HERO.view; if (HERO.view === 2 && !DRIVE.on && !s.eyes) { viewTo(0); HERO.snap = true; } document.body.classList.add('scene'); if (s.bars === false) document.body.classList.add('nobars');
}
function sceneOver() {   // back in the player's hands
  const S = STORY; if (!S.scene) return; const s = S.scene; S.scene = null; S.cues = S.cues.filter((c) => c[2]); if (S.shot) handBack(s.back ?? 0); HERO.locked = false; HERO.act = null; if (S.view === 2 && HERO.view !== 2 && !DRIVE.on) viewTo(2); document.body.classList.remove('scene', 'nobars'); skipAway(); $('card').classList.remove('on');
}
function sceneSkip() {   // the first tap asks, the second does it
  const S = STORY; if (!S.scene || S.scene.noskip || S.st < 0.6) return false; if (S.skip <= 0) { S.skip = 3.2; $('skip').textContent = IS_TOUCH ? 'Tap again to skip' : PAD.on ? 'Press again to skip' : 'Space again to skip'; $('skip').classList.add('on'); document.body.classList.add('skipping'); return true; }
  const at = S.run.findIndex((f) => f.scene); if (at < 0) return false; const f = S.run[at], s = f.scene, m = f.L.findIndex((q, i) => i > f.i && q && q.mark);
  if (m >= 0) { S.run.length = at + 1; f.i = m; S.cues = []; S.wait = 0; S.hold = null; if (TALK.L) talkStop(); blackPut(1); $('card').classList.remove('on'); S.hush = S.hushTo = 0; S.st = 0; skipAway(); f.L[m].mark(true); S.blackTo = 0; S.blackV = 1 / 0.6; return true; }
  S.run.length = at; S.cues = []; S.wait = 0; S.hold = null; if (TALK.L) talkStop(); blackPut(1); S.shot = null; S.hushTo = 0; sceneOver(); s.end?.(true); if (S.on && S.blackTo === 1 && !s.dark) { S.blackTo = 0; S.blackV = 1 / 0.7; } return true;
}
function skipAway() { STORY.skip = 0; $('skip').classList.remove('on'); document.body.classList.remove('skipping'); }
function sceneKeys(e) {   // true: the key was meant for the scene
  if (!STORY.scene || e.type !== 'keydown') return false; if (e.code === 'Escape' || e.code === 'Backquote') return false; if (TALK.ask) return false; if (!e.repeat && ['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code)) sceneSkip(); return true;
}
function handBack(sec = 0) { const S = STORY; if (!S.shot) return; if (DRIVE.on && (HERO.view === 2) !== !!S.shot.in) sec = 0; S.shot = null; if (sec > 0) camFrom(sec); HERO.snap = true; }

// ---------------------------------------------------------------- the camera of a scene: laid over the player's own, which goes on working underneath
const _syA = new THREE.Vector3(), _syB = new THREE.Vector3(), _syE = new THREE.Euler();
const spot3 = (v, out) => { const q = typeof v === 'function' ? v() : v; return Array.isArray(q) ? out.set(q[0], q[1], q[2]) : out.copy(q); };
function shotSet(s) { const S = STORY, T = camera.aspect < 1 && s.tall ? { ...s, ...s.tall } : s; S.shot = { ...T, t: 0 }; if (!s.soft) { EYE.snap = 2; LIGHTS.cut = 2; } HERO.snap = true; }
const lensFor = (deg) => { const a = camera.aspect, t = Math.tan(deg * Math.PI / 360); return a >= 1.25 ? deg : Math.min(66, Math.atan(t * Math.pow(1.25 / a, 0.62)) * 360 / Math.PI); };   // an upright phone sees less to the sides, so it stands a little further back
function storyBack() { const S = STORY; if (!S.kept) return; S.kept = false; camera.position.copy(S.p); camera.quaternion.copy(S.q); if (camera.fov !== S.fov) { camera.fov = S.fov; camera.updateProjectionMatrix(); } }   // before anything moves
function storyShot(dt) {   // after everything has moved
  const S = STORY, s = S.shot; if (!s) return; S.p.copy(camera.position); S.q.copy(camera.quaternion); S.fov = camera.fov; S.kept = true; s.t += dt; const k = s.sec ? clamp(s.t / s.sec, 0, 1) : 0, e = s.ease === 'lin' ? k : s.ease === 'out' ? 1 - (1 - k) * (1 - k) : s.ease === 'in' ? k * k : k * k * (3 - 2 * k), t = U.time.value;
  spot3(s.from, _syA); if (s.to) _syA.lerp(spot3(s.to, _syB), e); camera.position.copy(_syA); spot3(s.look, _syB); if (s.look2) { const x = _syB.x, y = _syB.y, z = _syB.z; spot3(s.look2, _syB); _syB.set(lerp(x, _syB.x, e), lerp(y, _syB.y, e), lerp(z, _syB.z, e)); }
  const y = lookAtYP(camera.position, _syB), h = s.shake ?? 1, w = (n, o) => Math.sin(t * n + o) * 0.6 + Math.sin(t * n * 2.17 + o * 1.7) * 0.4; camera.rotation.copy(_syE.set(y.pitch + 0.0016 * h * w(0.71, 1), y.yaw + 0.0019 * h * w(0.53, 4), (s.roll || 0) + 0.001 * h * w(0.43, 2), 'YXZ')); camera.fov = lensFor(lerp(s.lens ?? 40, s.lens2 ?? s.lens ?? 40, e)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); s.with?.(s.t, dt); if (S.lamp) { HERO.hand.copy(S.lamp.p); HERO.beam.copy(S.lamp.d); } if (flashOn) { torchFrom(); if (S.lamp) { flashlight.intensity *= S.lamp.k ?? 1; TORCH.glow *= S.lamp.g ?? 1; } }
}
// whoever only plays in a scene: { kind, pos, yaw, scale, tint, pose, hatKind, hat, gaze, mood, on, after(row, t) }. Things that lie about in it: STORY.things (08qc_acting.js). Put them into STORY.cast; they are gone with the part
function storyDraw(t) {   // from updatePeople
  const S = STORY; if (S.shot) { FOLK.thin.value = 0; S.thin = true; } else if (S.thin) { FOLK.thin.value = 1; S.thin = false; }
  for (const a of S.cast) { if (a.on === false || typeof a.on === 'function' && !a.on()) continue; drawFolk(a, t, a.pos.distanceToSquared(camera.position)); }
  for (const k in S.things) { const q = S.things[k]; if (q) FOLK.prop(q.name, q.m); }
}
const actor = (o) => Object.assign({ kind: 'wade', pos: new THREE.Vector3(), yaw: 0, scale: 1, phase: 0, seedA: 0.5, still: true, mode: 'idle', look: 0, hat: null, hatKind: null }, o);

// ---------------------------------------------------------------- black, bars, the name of the mission, and silence
function blackPut(k) { const S = STORY; S.black = S.blackTo = k; $('black').style.opacity = k; $('black').style.display = k > 0 ? 'block' : 'none'; document.body.classList.toggle('blackout', k > 0.4); }
function blackStep(dt) { const S = STORY; if (S.black === S.blackTo && S.blackSeen === S.black) return; const d = S.blackTo - S.black; S.black = Math.abs(d) <= S.blackV * dt ? S.blackTo : S.black + Math.sign(d) * S.blackV * dt; S.blackSeen = S.black; const el = $('black'); el.style.opacity = S.black.toFixed(3); el.style.display = S.black > 0 ? 'block' : 'none'; document.body.classList.toggle('blackout', S.black > 0.4); }
function cardShow([name, line], sec) { const el = $('card'); $('cardName').textContent = name || ''; $('cardLine').textContent = line || ''; el.classList.toggle('bare', !name); el.classList.add('on'); STORY.cues.push([sec, () => $('card').classList.remove('on'), true]); }
function creditShow(small, big, right = false, sec = 4.2) { const el = $('credit'); $('creditSmall').textContent = small; $('creditBig').textContent = big; el.classList.toggle('right', right); el.classList.add('on'); document.body.classList.add('credits'); clearTimeout(creditShow.t); creditShow.t = setTimeout(creditGone, sec * 1000); }   // the opening credits, over the drive
function creditGone() { $('credit').classList.remove('on'); document.body.classList.remove('credits'); }
function creditOff() { clearTimeout(creditShow.t); creditGone(); $('bigTitle').classList.remove('on'); }
function hushStep(dt) { const S = STORY; S.hush += clamp(S.hushTo - S.hush, -dt / 1.6, dt / 0.12); }   // hush 1: everything but the rain has stopped. It goes at once and comes back slowly
function buildStory() {   // the last of the building
  MARKS.list.push({ id: 'story', get sign() { return STORY.goal?.sign || 'A'; }, at: goalPlace, on: () => !!STORY.goal?.at && !STORY.scene, get up() { return STORY.goal?.up ?? 2.15; }, goal: true }); for (const M of MISSIONS) M.build?.();
  MISSIONS.forEach((M, i) => JUMPS.splice(i, 0, { name: `${M.id}  ${M.name}`, run: () => storyJump(i) }));
  const el = $('sceneTap'), may = () => STORY.scene && !TALK.ask && !MENU.on; let asked = 0; el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && may()) { e.preventDefault(); sceneSkip(); } });
  el.addEventListener('click', (e) => { if (e.pointerType && e.pointerType !== 'mouse' || !may()) return; if (!asked && !IS_TOUCH) { asked = 1; canvasEl.requestPointerLock?.(); } else sceneSkip(); });   // with a mouse the first click only takes the pointer, as it does on the picture
}

// =====================================================================================
// THE LAW — Suspicion, from nothing to three stars. People hear gunfire and call; a deputy comes by in the county's one cruiser and is sorry to bother him; on the third star the sheriff does not come after anybody. He is already there.
//   suspect(n, x, z)      that much more suspicion, about something at that place        lawCall(n, x, z)   the same, but somebody has to get to a telephone first
//   gunHeard(x, z, id)    from gunFire: who is near enough to hear it?                    LAW.hush = true    keeps them all away (missions)
//   GAME.law = { heat, eli, tal, rob }: heat is 0 to 3.3, its whole part the stars; eli and tal say how often he has met them, rob the day after he forced Rook's door.
//   The cruiser is car 0 of the traffic. c.law = { v: how fast, flash, siren, park: [x, z, yaw], lamp } takes the wheel out of the traffic's hands (07b_life.js asks for it).
// =====================================================================================
const LAW = { on: true, hush: false, mode: null, stars: 0, calls: [], next: 0, calm: 0, show: 0, fresh: 0, car: null, man: null, beam: null, t: 0, s0: 0, look: 0, sees: false, at: [0, 0], shown: 0, aimT: 0, miss: 0, key: '', stuck: 0, said: false, near: null }, _lwA = new THREE.Vector3(), _lwB = new THREE.Vector3(), _lwP = {};
function newLaw() { return { heat: 0, eli: 0, tal: 0, rob: 0 }; }   // asked for while the page loads
function readLaw(l) { const N = newLaw(); for (const k of Object.keys(N)) if (!Number.isFinite(l?.[k]) || l[k] < 0) (l ||= {})[k] = N[k]; l.heat = Math.min(l.heat, 3.3); return l; }
function buildLaw() {
  const W = LAW, c = TRAFFIC.cars[0]; if (!c || !c.sheriff) return; W.car = c; const p = W.man = person({ pos: new THREE.Vector3(0, -50, 0), yaw: 0, hours: [0, 24], still: true, mode: 'idle', kind: 'tallman', stance: 3, scale: 1, seedA: 0.31, top: 0xffffff, pants: 0x4e3f2c, hat: 0x5a4630, when: () => LAW.mode === 'wait' }); if (FOLK.on) castFolk(p);
  W.back = addAnchor({ pos: new THREE.Vector3(0, -60, 0), color: new THREE.Color(1, 0.93, 0.82), power: 5.5, distance: 6, glow: 0, kind: 'lamp', group: 'blink', level: 0, first: true, flicker: 0 });   // what his coat and the wet street give back of the lamp: the face of whoever stands beside it
  W.beam = addAnchor({ pos: new THREE.Vector3(0, -60, 0), dir: new THREE.Vector3(0, 0, 1), color: new THREE.Color(1, 0.95, 0.84), power: 520, angle: 0.13, penumbra: 0.5, distance: 48, glow: 0.3, kind: 'head', group: 'blink', level: 0, first: true, flicker: 0 });
}
// ---------------------------------------------------------------- what they hear and see
function suspect(n, x = ME.x, z = ME.z) { const W = LAW, G = GAME.law; if (!W.on || W.hush || n <= 0) return; const s = Math.floor(G.heat); G.heat = Math.min(3.3, G.heat + n); W.calm = 0; W.at = [x, z]; W.show = 9; if (Math.floor(G.heat) > s) { W.fresh = 3; if (!W.mode) W.next = Math.min(Math.max(W.next, 5), 14); lawTip(); } }
function lawTip() { if (GAME.tips.law) return; setTimeout(() => tip('law', 'Suspicion', 'People here notice gunfire, drawn guns and broken locks. One star, and a deputy drives by. Three, and the sheriff comes himself. Stay out of sight and it blows over. So does a night’s sleep.'), 900); }
function lawCall(n, x, z) { const W = LAW, c = W.calls.at(-1); if (!W.on || W.hush) return; if (c && c.t > 0) { c.n = Math.min(1.35, c.n + n * 0.25); c.x = x; c.z = z; } else W.calls.push({ t: 5 + Math.random() * 7, n, x, z }); }
const deadHours = () => STATE.hour > 0.9 && STATE.hour < 4.4;   // after one o'clock nobody in Alrgar calls about noises
function gunHeard(x, z, id) { lyleNoise(x, z);
  const W = LAW; if (!W.on || W.hush || id === 'blade') return; const loud = (id === 'gun' ? 130 : id === 'rev' ? 95 : 42) * (STATE.indoor ? 0.5 : 1) * (1 - 0.35 * STATE.rain), c = W.car?.mesh; let ears = 0;
  for (const p of PEOPLE.list) if (p.active && !p.foe && p.mode !== 'watch' && !p.kid && Math.abs(p.pos.x - x) < loud && Math.abs(p.pos.z - z) < loud && Math.hypot(p.pos.x - x, p.pos.z - z) < loud) ears++;
  if (ears > 2 && U.time.value - (W.shotAt ?? -99) > 25) { W.shotAt = U.time.value; trust(-2, true); }   // nobody likes it on Main Street
  if (!deadHours()) for (const h of HOUSES) if (!h.abandoned && Math.hypot(h.x - x, h.z - z) < loud * 0.55) ears++;
  if (c?.visible && Math.hypot(c.position.x - x, c.position.z - z) < loud && !W.mode) { suspect(0.8, x, z); return ears + 1; } if (ears) lawCall(0.7, x, z); return ears;
}
function showGuns(dt) {   // a gun in his hand among people: at first they only look
  const W = LAW, S = GUN, H = HERO; if (!S.id || !S.want || S.id === 'blade' || DRIVE.on || !lawFree()) { W.shown = Math.min(W.shown, 0); W.aimT = Math.min(W.aimT, 0); return; } W.shown = Math.max(W.shown, -40); if ((W.look -= dt) <= 0) { W.look = 0.4; W.near = null; let bd = 12; for (const p of PEOPLE.list) { if (!p.active || p.foe || p.mode === 'watch' || p === W.man || p.flee > 0) continue; const d = Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z); if (d < bd && Math.abs(p.pos.y - H.p.y) < 2.5 && openLine(p.pos, ME)) { bd = d; W.near = p; } } }
  if (S.friend && H.aim > 0.5) { if ((W.aimT += dt) > 0.8) { W.aimT = -18; peopleScare(ME.x, ME.z, 16); lawCall(0.75, ME.x, ME.z); lawTip(); } } else W.aimT = W.aimT < 0 ? Math.min(0, W.aimT + dt) : 0;
  if (W.near) { if ((W.shown += dt) > 5) { W.shown = -35; const p = W.near; peopleScare(p.pos.x, p.pos.z, 7); lawCall(0.45, ME.x, ME.z); } } else W.shown = Math.min(W.shown + dt, Math.max(0, W.shown - dt));
}
function lawHit(c, n) { if (n < 1.2 || LAW.rammed > U.time.value) return; LAW.rammed = U.time.value + 6; if (c === LAW.car) suspect(0.9, ME.x, ME.z); else lawCall(n > 5 ? 0.7 : 0.35, ME.x, ME.z); }   // from carMeets: he ran into somebody
const lawFree = () => CAM.mode === 'walk' && !TITLE.on && !HERO.locked && !LOOKC.on && !BOOT.on && !HP.out && !HP.by && !(TALK.L && !LAW.mode);

// ---------------------------------------------------------------- every picture
function lawStep(dt) {
  const W = LAW, G = GAME.law; if (!W.car) return; sirenStep(dt); lawHUD(dt); if (TITLE.on || !W.on) return; if (W.hush) { if (W.mode) lawGone(); W.calls.length = 0; return; }
  for (let i = W.calls.length - 1; i >= 0; i--) { const c = W.calls[i]; if ((c.t -= dt) <= 0) { W.calls.splice(i, 1); suspect(c.n, c.x, c.z); } }
  showGuns(dt); W.calm += dt; if (G.heat > 0 && W.calm > 40 && !(W.mode && W.sees)) { G.heat = Math.max(0, G.heat - dt / 95); if (G.heat < 0.03) G.heat = 0; }
  W.next -= dt; const s = Math.floor(G.heat + 1e-6); if (!W.mode) { if (s >= 1 && W.next <= 0 && lawFree()) if (!(s >= 3 ? tallWait() : eliCome(s))) W.next = 3; } else if (W.mode === 'wait') tallStep(dt); else eliStep(dt); lawBeam(dt);
}
function lawHUD(dt) {
  const W = LAW, G = GAME.law; W.show -= dt; W.fresh -= dt; const h = G.heat, s = Math.floor(h + 1e-6), on = h > 0.3 && (s > 0 || W.show > 0), key = [on, s, h % 1 > 0.35, W.fresh > 0].join(); if (key === W.key) return; W.key = key; hudShow('mLaw', on); const el = $('mLaw'); el.classList.toggle('new', W.fresh > 0); [...el.querySelectorAll('path')].forEach((p, i) => p.setAttribute('class', i < s ? 'full' : i === s && h % 1 > 0.35 ? 'half' : ''));
}
function lawGone() { const W = LAW, c = W.car; c.law = null; W.mode = null; W.sees = false; W.t = 0; W.beam.level = W.back.level = 0; }
function lawSees(r = 48) { const q = LAW.car.mesh.position, d = Math.hypot(q.x - ME.x, q.z - ME.z); return d < r && !STATE.indoor && openLine(q, ME); }
const openLine = (a, b) => boomClear(a.x, groundHeight(a.x, a.z, a.y + 0.5) + 1.95, a.z, b.x, groundHeight(b.x, b.z, b.y + 0.1) + 1.95, b.z, 0.03) > 0.96;   // over parked cars and hedges, not through houses

// ---------------------------------------------------------------- one and two stars: Deputy Haskett, who would rather be home
function routeNear(rt, x, z) { let b = 1e9, s = 0; const P = rt.P; for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i], dx = c.x - a.x, dz = c.z - a.z, l2 = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), d = (a.x + dx * t - x) ** 2 + (a.z + dz * t - z) ** 2; if (d < b) { b = d; s = a.s + (c.s - a.s) * t; } } return { d: Math.sqrt(b), s }; }
function eliCome(stars) {   // he turns into the street a good way off, where nobody is looking
  const W = LAW, c = W.car, q = c.mesh.position; if (c.mesh.visible && Math.hypot(q.x - ME.x, q.z - ME.z) < 95) return false; const T = stars > 1 ? [ME.x, ME.z] : W.at, R = TRAFFIC.routes.map((rt, i) => ({ i, rt, ...routeNear(rt, T[0], T[1]) })).sort((a, b) => a.d - b.d); if (R[0].d > 120) { W.next = 25; return true; }
  for (const { i, rt, s, d } of R) { if (d > R[0].d + 12) break; for (const L of [150, 195, 240, 290]) for (const dir of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
    let a = s - dir * L; if (rt.loop) a = ((a % rt.len) + rt.len) % rt.len; else if (a < 3 || a > rt.len - 3) continue; routeAt(rt, a, _lwP); const m = Math.hypot(_lwP.x - ME.x, _lwP.z - ME.z); if (m < 98 || (m < 180 && inSight(_lwP.x, _lwP.y + 1, _lwP.z, 4) && LOOK.night < 0.4)) continue;
    if (TRAFFIC.cars.some((o) => o !== c && o.act && Math.hypot(o.mesh.position.x - _lwP.x, o.mesh.position.z - _lwP.z) < 14)) continue;
    Object.assign(c, { rt: i, dir, s: a, v: 8, turnT: 0, off: 0, offP: 0, act: true, held: 0, stun: 0, yawP: undefined, pass: false }); c.law = { v: stars > 1 ? 17 : 11.5, flash: true, siren: stars > 1 }; W.mode = 'come'; W.with = stars; W.t = 0; W.s0 = s; W.stuck = 0; W.said = false; W.find = 0; return true; } }
  return false;
}
function eliStep(dt) {
  const W = LAW, c = W.car, rt = TRAFFIC.routes[c.rt], G = GAME.law, q = c.mesh.position, d = Math.hypot(q.x - ME.x, q.z - ME.z); W.t += dt; if (!c.law) return lawGone();
  if (W.mode === 'come') {
    if ((W.find -= dt) <= 0) { W.find = 0.35; W.sees = lawSees(); const T = W.with > 1 || (W.sees && Math.hypot(ME.x - W.at[0], ME.z - W.at[1]) < 50) ? [ME.x, ME.z] : W.at; W.s0 = routeNear(rt, T[0], T[1]).s; }
    let rem = (W.s0 - c.s) * c.dir; if (rt.loop) { if (rem < -rt.len / 2) rem += rt.len; if (rem > rt.len / 2) rem -= rt.len; } rem -= 6.5; c.law.v = Math.min(W.with > 1 ? 17 : 11.5, Math.sqrt(4.4 * Math.max(0, rem)) + (rem > 0.6 ? 0.5 : 0)); W.stuck = c.v < 0.4 ? W.stuck + dt : 0;
    if (rem < 0.7 && c.v < 1 || (W.stuck > 4 && d < 45)) { W.mode = 'look'; W.t = 0; W.seen = 0; c.law.v = 0; if (c.law.siren) { c.law.siren = false; sirenOff(); } } else if (W.t > 80 || rem < -25) { W.next = 12; eliLeave(); }
  } else if (W.mode === 'look') {
    c.law.v = 0; if ((W.find -= dt) <= 0) { W.find = 0.3; W.sees = lawSees(); } W.seen = W.sees && lawFree() ? W.seen + dt : 0; if (W.seen > 0.9) return eliTalk(); if (W.t > 6 && !W.said) { W.said = true; if (d < 90) talk(['L_ELI_17'], { at: { eli: eliMouth }, wait: 0.3 }); } if (W.t > 13) { G.heat = Math.max(0, G.heat - 0.75); W.next = 30; eliLeave(); }
  } else if (W.mode === 'talk') { c.law.v = 0; W.sees = true; if (d > 42 || (DRIVE.on && Math.abs(DRIVE.u) > 3.5) || STATE.indoor) eliLeft(); else if (HP.by || HP.out || HERO.locked) { talkStop(); eliLeave(); } }
  else if (W.mode === 'leave') { W.sees = false; if (d > 75 || W.t > 40) { lawGone(); } }
}
const eliMouth = () => { const q = LAW.car.mesh.position; return _lwA.set(q.x, q.y + 1.5, q.z); };
function eliLeave() { const W = LAW, c = W.car; W.mode = 'leave'; W.t = 0; if (c.law) c.law = { v: 10, flash: false, siren: false }; }
function eliLeft() { const W = LAW, G = GAME.law; talkStop(); if (W.with > 1) { talk(['L_ELI_16'], { at: { eli: eliMouth } }); G.heat = Math.max(G.heat, 3.05); W.show = 9; W.fresh = 3; W.next = 26 + Math.random() * 14; } else { G.heat = Math.max(0.5, G.heat - 0.4); W.next = 45; } W.calm = 0; eliLeave(); }
function eliTalk() {
  const W = LAW, G = GAME.law, two = W.with > 1, armed = () => !!(GUN.id && GUN.want && GUN.id !== 'blade'), fine = () => { G.heat = 0; W.next = 60; }, n = G.eli++; W.mode = 'talk'; W.t = 0; paClick();
  const car = [() => 'She backfires', ['L_WADE_01', 'L_ELI_03', 'L_WADE_02', 'L_ELI_04', fine]], thing = ['There was something out there', ['L_WADE_03', 'L_ELI_05', ['L_WADE_04', 0.1], 'L_ELI_06', fine]], deer = ['Deer', ['L_WADE_05', 'L_ELI_09', fine]];
  const L = !two ? [...(n ? ['L_ELI_08'] : ['L_ELI_01', 'L_ELI_02']), { ask: n ? [deer, car] : [car, thing], sec: 16, none: [n ? 'L_ELI_09' : 'L_ELI_06', fine] }]
    : [['L_ELI_10', 0.5], () => (armed() ? ['L_ELI_11', { till: () => !armed(), sec: 12 }, () => { if (armed()) eliLeft(); }] : null), 'L_ELI_12', () => (GAME.cash >= 10 ? [{ ask: [['Pay the ten dollars', ['L_WADE_06', 'L_ELI_13', () => { pay(10); fine(); }]], ['Not tonight', ['L_WADE_07', 'L_ELI_14', () => { G.heat = 3.05; W.fresh = 3; W.next = 24 + Math.random() * 12; W.calm = 0; }]]], sec: 18, none: 1 }] : ['L_WADE_08', 'L_ELI_15', fine])];
  talk(L, { at: { eli: eliMouth }, end: (over) => { if (over && W.mode === 'talk') eliLeave(); } });
}

// ---------------------------------------------------------------- three stars: the cruiser stands at the side of the road, lamps out, and he leans in the rain beside it as if he had been waiting an hour
function roadPlaces(x, z, r0, r1) {   // places at the right edge of a road where a car can stand, nearest first: [x, z, yaw, distance]
  const out = []; for (const R of ROADS) { const S = R.S; if (!S || R.spec.late) continue; for (let i = 1; i < S.length - 1; i += 2) { const p = S[i], d = Math.hypot(p.x - x, p.z - z); if (d < r0 || d > r1) continue; const a = S[i + 1], yaw = Math.atan2(a.x - p.x, a.z - p.z), half = nearestRoad(p.x, p.z)?.half ?? 3.4; for (const s of [1, -1]) { const y = s > 0 ? yaw : yaw + Math.PI, l = Math.max(1.6, half - 1.15), px = p.x - Math.cos(y) * l, pz = p.z + Math.sin(y) * l; out.push([px, pz, y, d]); } } } return out.sort((a, b) => a[3] - b[3]);
}
function carFits(x, z, yaw) { for (const s of [-2.2, -0.9, 0.9, 2.2]) { const p = _lwA.set(x + Math.sin(yaw) * s, groundHeight(x, z) + 1, z + Math.cos(yaw) * s), q = p.clone(); collide(q, 1.05); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.02) return false; } if (Math.hypot(DRIVE.p.x - x, DRIVE.p.z - z) < 6) return false; return !TRAFFIC.cars.some((o) => o !== LAW.car && o.act && o.mesh.visible && Math.hypot(o.mesh.position.x - x, o.mesh.position.z - z) < 7); }
function tallWait(close = false) {
  const W = LAW, c = W.car, q = c.mesh.position; if (!close && c.mesh.visible && Math.hypot(q.x - ME.x, q.z - ME.z) < 80 && inSight(q.x, q.y + 1, q.z, 4)) return false; const go = DRIVE.on && Math.abs(DRIVE.u) > 3, hx = Math.sin(go ? DRIVE.yaw : CAM.yaw + Math.PI), hz = Math.cos(go ? DRIVE.yaw : CAM.yaw + Math.PI);
  const all = roadPlaces(ME.x, ME.z, close ? 6 : go ? 95 : 17, close ? 60 : go ? 150 : 40); for (const open of go || close ? [0] : [1, 0]) for (const [x, z, yaw, d] of all) {   // best in the open, behind him; else round a corner
    const y = groundHeight(x, z), f = ((x - ME.x) * hx + (z - ME.z) * hz) / d; if (go && f < 0.8) continue; const see = !go && !close && openLine(_lwB.set(x, y, z), ME); if (open && !see || see && inSight(x, y + 1, z, 5)) continue; if (!carFits(x, z, yaw)) continue;
    const s = Math.sin(yaw), k = Math.cos(yaw), side = ((ME.x - x) * k - (ME.z - z) * s) > 0 ? 1 : -1, mx = x + k * 1.42 * side + s * 1.75, mz = z - s * 1.42 * side + k * 1.75, m = _lwA.set(mx, groundHeight(mx, mz) + CAM.eye, mz).clone(), o = m.clone(); collide(m, 0.3); if (Math.hypot(m.x - o.x, m.z - o.z) > 0.03) continue;
    Object.assign(c, { v: 0, turnT: 0, act: true, off: 0, offP: 0, yawP: yaw }); c.law = { v: 0, park: [x, z, yaw], flash: false, siren: false, lamp: 0 }; W.man.pos.set(mx, groundHeight(mx, mz), mz); W.man.yaw = Math.atan2(ME.x - mx, ME.z - mz); W.man.look = 0; if (W.man.g) W.man.g = null; W.mode = 'wait'; W.t = 0; W.lit = false; W.talked = false; W.sees = false; W.far = d; return true; }
  return false;
}
function tallStep(dt) {
  const W = LAW, c = W.car, p = W.man, d = Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z), vis = d < 70 && inSight(p.pos.x, p.pos.y + 1, p.pos.z, 1); W.t += dt; W.sees = true; { const to = wrapA(Math.atan2(ME.x - p.pos.x, ME.z - p.pos.z) - p.yaw); if (Math.abs(to) > 0.7) W.turn = 1; if (W.turn) { p.yaw = wrapA(p.yaw + clamp(to, -1.5 * dt, 1.5 * dt)); if (Math.abs(to) < 0.08) W.turn = 0; } p.look = lerp(p.look || 0, clamp(to, -1, 1), 1 - Math.exp(-dt * 4)); }
  if (!W.lit && W.t > 1 && ((vis && d < 42) || W.t > 9)) { W.lit = true; c.law.lamp = 1; lampClick(c.mesh.position); nerveShock(5); }
  if (W.lit && !W.talked && d < 11 && lawFree() && (!DRIVE.on || Math.abs(DRIVE.u) < 1.2)) return tallTalk();
  if (W.talked) { if (d > 22 && !W.done) { talkStop(); W.talked = false; W.miss++; W.snub = true; } return; }
  if (!vis && (d > 62 || W.t > 75 || W.snub && d > 30)) { W.snub = false; W.miss++; lawGone(); W.car.act = false; W.car.mesh.visible = false; W.next = 12 + Math.random() * 14; if (W.miss >= 3) { W.miss = 0; W.next = 1e9; tallTaken(); } }
}
function tallTaken() { const W = LAW; if (!inTheDark(() => { if (DRIVE.on || DRIVE.act) driveQuit(); if (tallWait(true)) { const p = W.man, f = p.yaw; const x = p.pos.x + Math.sin(f) * 2.3, z = p.pos.z + Math.cos(f) * 2.3; heroAt(x, groundHeight(x, z) + CAM.eye, z, wrapA(f + Math.PI)); CAM.yaw = f; CAM.pitch = -0.04; HERO.snap = true; HERO.cam.copy(camera.position); W.lit = true; W.car.law.lamp = 1; p.yaw = Math.atan2(ME.x - p.pos.x, ME.z - p.pos.z); setFlash(false); } W.next = 5; }, 1500)) W.next = 2; }
function tallTalk() {
  const W = LAW, G = GAME.law, A = GAME.arms, first = G.tal++ === 0, bag = () => ['salt', 'iron', 'buck', 'rev', 'flare'].some((k) => A.n[k] > 0) || A.in.some(Boolean), boot = Object.values(GAME.trunk.n).some((n) => n > 0); W.talked = true; W.done = false; W.miss = 0;
  const eve = STORY.on && !storyPast('P2') ? 'L_TAL_01B' : 'L_TAL_01', L = first ? [eve, 0.4, 'L_TAL_02', 'L_TAL_03', { ask: [['You know what’s out there', ['L_WADE_10', 0.4, 'L_TAL_04']], ['Won’t happen again', ['L_WADE_11', 'L_TAL_05']]], sec: 16, none: ['L_TAL_05'] }] : [eve, 0.3, 'L_TAL_09'];
  talk([...L, 0.3, () => (bag() ? ['L_TAL_06', ...(boot ? ['L_TAL_07'] : [])] : null), 'L_TAL_08', 0.2], { at: { tallman: () => _lwA.set(W.man.pos.x, W.man.pos.y + 1.7, W.man.pos.z) }, end: (over) => { if (!over) return; W.done = true; if (!inTheDark(() => tallTakes(bag()), 1100)) tallTakes(bag()); } });
}
function tallTakes(any) { const W = LAW, G = GAME, A = G.arms, fine = Math.min(G.cash, 20); if (any) { for (const k of Object.keys(A.n)) A.n[k] = 0; A.in = [0, 0]; A.drum = 0; A.tube = 0; } G.cash = Math.round((G.cash - fine) * 100) / 100; G.law.heat = 0; G.nerve = Math.max(6, G.nerve - 14); passTime(0.2); W.talked = W.done = false; lawGone(); W.car.act = false; W.car.mesh.visible = false; W.next = 90; ledgerStale(); saveGame(); setTimeout(() => showToast(any ? (fine ? `He kept the shells, and ${cashText(fine)}` : 'He kept the shells') : fine ? `He kept ${cashText(fine)}` : 'He is gone'), 1400); }

// ---------------------------------------------------------------- the lamp on the pillar of the windshield: a hard white circle that finds him
function lawBeam(dt) {
  const W = LAW, c = W.car, b = W.beam, q = c.mesh.position, on = (W.mode === 'look' || W.mode === 'talk' || W.mode === 'wait' && W.lit) && LOOK.night > 0.15, p = W.man; { const e = W.back, near = W.mode === 'wait' ? Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z) : 99; e.level = lerp(e.level, on && near < 8 ? 1 : 0, 1 - Math.exp(-dt * 4)); if (e.level < 0.01) e.level = 0; else { const f = Math.min(1.7, near * 0.55) / Math.max(near, 0.1); e.pos.set(p.pos.x + (ME.x - p.pos.x) * f, ME.y - 0.45, p.pos.z + (ME.z - p.pos.z) * f); } }
  b.level = lerp(b.level, on ? 1 : 0, 1 - Math.exp(-dt * 9)); if (b.level < 0.01) { b.level = 0; return; } const y = c.yawP ?? 0, s = Math.sin(y), k = Math.cos(y); b.pos.set(q.x + k * 0.85 + s * 0.7, q.y + 1.22, q.z - s * 0.85 + k * 0.7);
  const sw = W.sees ? 0 : Math.sin(W.t * 0.9) * 13, tx = W.sees ? ME.x : W.at[0] + k * sw, tz = W.sees ? ME.z : W.at[1] - s * sw, ty = (W.sees ? ME.y - 0.5 : groundHeight(tx, tz) + 0.8); _lwA.set(tx, ty, tz).sub(b.pos).normalize(); b.dir.lerp(_lwA, 1 - Math.exp(-dt * 5)).normalize();
}

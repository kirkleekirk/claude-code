// =====================================================================================
// NERVE — how steady Wade is: GAME.nerve, 100 down to 0. Darkness wears it down, whatever should not be there wears it down faster, and some things cost
// a piece of it at once (nerveShock). Light, a cup of coffee, a cigarette, the car radio and sleep bring it back.
//   NERVE.low   0 steady … 1 gone; everything you notice hangs on it: the edges of the picture, his hands, the heart, what he hears (08gb_nerve_sound.js)
//   NERVE.on    the story can switch it off
//   EERIE       what is wrong in Alrgar: { at: () => place or null, r: how far it is felt, k: how strongly, 0 to 1 }. Missions add their own
//   The flashlight lives on GAME.cell (1 full … 0 dead); NERVE.cell is how bright it burns at this moment.
// =====================================================================================
const NERVE = { on: true, lit: 1, eerie: 0, low: 0, jolt: 0, give: 0, beat: 0, pulse: 0, acc: 0, zero: 0, lost: false, cell: 1, dip: 0, fresh: 0, show: 0, cellShow: 0, cashShow: 0, was: 100, breath: 2, told: 0, w: false, e: false, music: 0 };
const EERIE = [];
const CELL_LIFE = 720;   // seconds of light in a set of batteries: six hours in Alrgar

function buildEerie() {
  const night = () => LOOK.night > 0.7, add = (r, k, at) => EERIE.push({ r, k, at }), hour = (a, b) => STATE.hour > a && STATE.hour < b, bath = MOTEL.R9.F.P(0.1, 1.2, -6), grave = CEMETERY.F.P(0, 0, 0), pay = DINER.phone;
  add(64, 0.45, () => (PEOPLE.watcher?.active ? PEOPLE.watcher.pos : null)); add(60, 0.75, () => (CABIN.eye?.on ? CABIN.eyes.position : null)); add(11, 0.4, () => (CABIN.told > 15 && CABIN.in && !saltAll() ? CABIN.pos : null)); add(7, 0.5, () => (MOTEL.shower.on > 0.2 ? bath : null));
  add(50, 0.16, () => (night() ? grave : null)); add(24, 0.34, () => (night() ? FERRY.end : null)); add(26, 0.34, () => (hour(2.6, 3.25) ? RUIN.F.P(0, 1, 0) : null)); add(24, 0.3, () => (MYST.ring > 0 && night() ? pay : null)); add(46, 0.13, () => (night() ? MILL.pos : null));
  add(12, 0.36, () => { if (!hour(0.5, 4.5)) return null; let b = null, d = 144; for (const c of CROWS) { const q = (c.x - ME.x) ** 2 + (c.z - ME.z) ** 2; if (q < d) { d = q; b = c; } } return b && NERVE.at.set(b.x, ME.y, b.z); });
}
NERVE.at = new THREE.Vector3();

// ---------------------------------------------------------------- what falls on him
function lightHere() {   // 0 pitch dark … 1 a lit room, a street lamp, the day
  let A = 0; const x = ME.x, y = ME.y, z = ME.z, R = roomOf(x, y - 0.6, z, 0.1); for (const a of LIGHTS.anchors) { if (a.level < 0.02 || a.kind === 'tail' || (!R && (a.kind === 'diner' || a.kind === 'tv' || a.kind === 'lamp'))) continue; const dx = x - a.pos.x, dz = z - a.pos.z, f = dx * dx + dz * dz; if (f > 900) continue; const dy = y - a.pos.y, d2 = f + dy * dy; let w = a.power * a.level / (d2 + 8); if (a.dir) { const c = (dx * a.dir.x + dy * a.dir.y + dz * a.dir.z) / (Math.sqrt(d2) || 1); w *= 0.12 + 0.88 * smooth(Math.cos(Math.min(1.5, a.angle * 1.15)), Math.cos(a.angle * 0.6), c); } A += w; }
  const day = (1 - smooth(0.3, 0.95, LOOK.night)) * (R && R.level < 0.5 ? 0.6 : 1), room = R ? Math.max(clamp(R.level, 0, 1), 0.3 * R.night) : 0; NERVE.safe = day > 0.7 || room > 0.7 || DRIVE.on;
  return Math.max(day, room, smooth(0.12, 1.7, A), DRIVE.on ? 0.52 : 0, flashOn ? 0.4 * NERVE.cell : 0);
}
function nerveFlow(dt) {   // five times a second: what comes and what goes
  const N = NERVE, h = STATE.hour; N.lit = lightHere(); let e = 0; for (const q of EERIE) { const p = q.at(); if (!p) continue; const d = Math.hypot(p.x - ME.x, p.z - ME.z); if (d < q.r) e = Math.max(e, q.k * (1 - smooth(q.r * 0.25, q.r, d))); } N.eerie = e;
  let up = 0, top = N.safe ? 100 : 72; const music = DRIVE.on && (RADIO.band === 1 || RADIO.band === 2) && RADIO.fade < 0.5 && RADIO.sig > 0.4 && SETTINGS.sound !== false; N.music = music ? 1 : 0;   // a street lamp steadies him, but only so far
  if (N.lit > 0.5 && GAME.nerve < top) up += 0.3 * (N.lit - 0.45) / 0.55; if (music) up += 0.5; if (N.lit < 0.5) up -= 0.2 * (0.55 - N.lit) / 0.55 * (h > 3 && h < 4 ? 1.7 : 1); up -= 1.2 * e; GAME.nerve = clamp(GAME.nerve + up * dt, 0, 100);
  // ---- things that go right through him, once each
  const W = PEOPLE.watcher; if (W) { if (!W.active) { N.w = false; N.ws = W.seen || 0; } else if (!N.w && (W.seen || 0) > (N.ws || 0) + 0.3) { N.w = true; if (W.pos.distanceTo(ME) < 120) nerveShock(9); } }
  const E = CABIN.eye; if (E) { if (E.on && E.seen > 0.35) { if (!N.e) { N.e = true; nerveShock(10); } } else if (!E.on) N.e = false; } const t = CABIN.told; if (t >= 16 && N.told < 16 && t < 17) nerveShock(5); if (t >= 23 && N.told < 23 && t < 24) nerveShock(6); N.told = t;
}
function nerveShock(n) { const N = NERVE; if (!N.on || TITLE.on) return; GAME.nerve = Math.max(0, GAME.nerve - n); N.jolt = Math.min(1, N.jolt + n / 13); N.show = 6; if (N.beat > 0.5) N.beat = 1; shockSound(n); }
function nerveGive(n) { NERVE.give += n; NERVE.show = Math.max(NERVE.show, 5); }   // it comes over a few seconds, not at once
const SCARES = { mirror: 9, prints: 8, mark: 5, crow: 6, frames: 4, grave: 4, ruin: 3, eyes: 0 };   // what a first look costs
const nerveSteady = () => 1 - NERVE.low;

// ---------------------------------------------------------------- the flashlight and its batteries
function flashKey() {
  const N = NERVE, G = GAME; if (N.fresh > 0) return; N.cellShow = 3.5; if (!flashOn && G.cell < 0.07 && G.have.cells > 0) return freshCells();
  torchClick(!flashOn); if (!flashOn && G.cell < 0.012) { tip('dead', 'Dead batteries', 'Rook’s Hardware on Main Street sells them till nine, Olsen’s till half past seven. Left alone for a while, the old ones give a little more.'); return; } setFlash(!flashOn);
}
function freshCells() { const N = NERVE; setFlash(false); N.fresh = 1.7; cellSound(); }
function cellStep(dt, walk) {
  const N = NERVE, G = GAME; if (N.fresh > 0) { N.cellShow = 3.5; if ((N.fresh -= dt) <= 0) { N.fresh = 0; G.have.cells = Math.max(0, G.have.cells - 1); G.cell = 1; ledgerStale(); if (!DRIVE.on) { torchClick(true); setFlash(true); } } }
  if (flashOn && walk) { G.cell = Math.max(0, G.cell - dt / CELL_LIFE); if (G.cell <= 0) { setFlash(false); torchClick(false); N.cellShow = 6; if (G.have.cells > 0) tip('swap', 'The light is gone', IS_TOUCH ? 'Tap the flashlight to put in fresh batteries.' : 'F puts in fresh batteries.'); } } else if (!flashOn && G.cell < 0.06) G.cell = Math.min(0.06, G.cell + dt * 0.0005);   // old batteries come back a little when they are left alone
  if (!flashOn) { N.cell = 1; return; }
  // weak batteries burn low and yellow and cut out for a moment; near the wrong things even fresh ones do
  const c = G.cell, weak = 1 - smooth(0, 0.2, c); if ((N.dip -= dt) < -0.02 && Math.random() < dt * (0.5 * smooth(0.45, 1, weak) + 1.6 * smooth(0.25, 0.7, N.eerie))) N.dip = 0.05 + Math.random() * Math.random() * 0.5;
  const want = lerp(1, 0.2, weak * weak * (3 - 2 * weak)) * (N.dip > 0 ? 0.12 + 0.3 * Math.random() : 1); N.cell = lerp(N.cell, want, 1 - Math.exp(-dt * 38)); const w = 1 - N.cell; flashlight.color.setRGB(1, 0.88 - 0.3 * w, 0.72 - 0.5 * w); TORCH.color.setRGB(1, 0.94 - 0.28 * w, 0.84 - 0.52 * w);
}

// ---------------------------------------------------------------- every picture
function nerveStep(dt) {
  const N = NERVE, G = GAME, walk = CAM.mode === 'walk' && !TITLE.on, calm = 1 - LOOKC.k; if (N.on && walk && (N.acc += dt) > 0.2) { const d = N.acc; N.acc = 0; if (!LOOKC.on && !HERO.locked && !LEDG.on && !storyOnly()) nerveFlow(d); }
  if (N.give > 0) { const g = Math.min(N.give, dt * 6.5); N.give -= g; G.nerve = Math.min(100, G.nerve + g); } cellStep(dt, walk);
  const low = N.on && walk ? smooth(56, 6, G.nerve) : 0; N.low = Math.abs(low - N.low) < 0.0005 ? low : lerp(N.low, low, 1 - Math.exp(-dt * 0.9)); N.jolt = N.jolt < 0.004 ? 0 : N.jolt * Math.exp(-dt / 1.7);
  const loud = Math.max(smooth(0.2, 0.7, N.low), N.jolt * 0.9); if ((N.beat += dt * (58 + 62 * N.low + 34 * N.jolt) / 60) >= 1) { N.beat %= 1; if (loud > 0.03) heartSound(loud); } N.pulse = loud * (Math.exp(-N.beat * 9) + (N.beat > 0.26 ? 0.55 * Math.exp(-(N.beat - 0.26) * 10) : 0));
  if (gradePass) { const u = gradePass.uniforms, f = walk ? clamp(N.low * 0.9 + N.jolt * 0.35, 0, 1) * calm : 0; u.uFear.value = f + (walk ? N.zero * 0.09 : 0); u.uPulse.value = f > 0 ? N.pulse * calm : 0; }   // above 1 the dark closes in for good
  if (G.nerve < 0.5 && N.on && walk && !DRIVE.on && !DRIVE.act && !HERO.locked && !LOOKC.on) { if ((N.zero += dt) > 9) lostHours(); } else if (N.zero > 0 && !N.lost && G.nerve > 2) N.zero = Math.max(0, N.zero - dt * 3);
  if (walk && dt < 0.2) coldBreath(dt); if (walk) { nerveHear(dt); handyStep(dt); } if (G.nerve < 68 && walk) tip('nerve', 'Nerve', 'The dark wears you down, and so does what lives in it. Light, coffee, a cigarette or the car radio will steady you.');
}
// what trembles: his hands and the light in them, and whoever holds the camera
function shiver(t, k) { return Math.sin(t * 31.7 + k * 9.1) * 0.5 + Math.sin(t * 47.3 + k * 4.7) * 0.3 + Math.sin(t * 19.1 + k * 2.3) * 0.4; }

// his breath in the cold, and it is always colder near them
const _nM = new THREE.Vector3();
function heroMouth(out) { if (HERO.row >= 0 && FOLK.on && HERO.view !== 2) return heroBone(4, 0, FOLK.kinds[HERO.body.kind].ends[3][1] - 0.052, FOLK.kinds[HERO.body.kind].ends[3][2] + 0.03, out); const f = 0.3; return out.set(ME.x - Math.sin(CAM.yaw) * f, ME.y - 0.12, ME.z - Math.cos(CAM.yaw) * f); }
function coldBreath(dt) {
  const N = NERVE; if (DRIVE.on || DRIVE.act || LOOKC.k > 0 || HERO.view === 2 || (HANDY.kind && HANDY.lips)) return; const cold = (STATE.indoor ? 0 : 0.3 * smooth(0.55, 1, LOOK.night)) + 0.75 * smooth(0.22, 0.6, N.eerie); if (cold < 0.05) return;
  if ((N.breath -= dt * (1 + 0.9 * HERO.wind + 0.6 * N.low)) > 0) return; if (N.breath < -0.55) { N.breath = 3.1 + Math.random() * 0.8; return; } if ((N.puff = (N.puff || 0) - dt) > 0) return; N.puff = 0.07; heroMouth(_nM); const y = HERO.yaw + HERO.look * 0.8, v = 0.5 + 0.2 * Math.random(); airPuff(_nM.x + HERO.v.x * 0.02, _nM.y, _nM.z + HERO.v.z * 0.02, Math.sin(y) * v + HERO.v.x * 0.8, 0.02, Math.cos(y) * v + HERO.v.z * 0.8, 0.07, 1.5, 0.11 * cold);
}
const airPuff = (x, y, z, vx, vy, vz, size, life, alpha) => sprayPuff(x, y, z, vx, vy, vz, size, life, alpha, STATE.indoor ? -2 : -1);   // breath and smoke: rises, and may come close to the lens

// ---------------------------------------------------------------- nothing left: the night goes on without him
function lostHours() {
  const N = NERVE; if (N.lost) return; N.lost = true; handyEnd(); if (!inTheDark(() => {
    const h = STATE.hour; passTime(h > 6.6 && h < 15 ? 5 : (30.65 - h + 24) % 24); STATE.rain = Math.min(STATE.rain, 0.12); STATE.fogExtra = Math.max(STATE.fogExtra, 0.12); setFlash(false); GAME.nerve = 44; N.low = 0.2; N.jolt = N.zero = 0; const p = FERRY.end; CAM.mode = 'walk'; heroAt(p.x, groundHeight(p.x, p.z) + CAM.eye, p.z, Math.PI / 2); CAM.yaw = -Math.PI / 2; CAM.pitch = -0.12; HERO.snap = true; HERO.cam.copy(camera.position); FOREST.last.set(1e9, 0, 0); syncUI(); N.lost = false;
    if (writePage('lost')) setTimeout(ledgerHint, 2600); saveGame(); }, 2400)) N.lost = false;
}

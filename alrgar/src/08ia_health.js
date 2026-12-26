// =====================================================================================
// HEALTH AND BREATH — GAME.health, 100 down to 0. What takes it: hurt(n). By itself it comes back to half; the rest is food and a bed.
//   HP.held 0 to 1: somebody has hold of him (heldStart, heldEnd). He cannot walk; pressing anything, or pulling the stick about, shakes them off sooner
//   At nothing he falls, and wakes the next morning in Room 9, ten dollars poorer. Nothing else is lost.
//   HERO.wind      how far out of breath, 0 to 1 (08a_player.js counts it): after about a quarter of a minute he cannot run flat out until he has it back
// =====================================================================================
const HP = { on: true, k: 0, by: null, pull: 0, t: 0, calm: 20, show: 0, was: 100, red: 0, blown: false, slow: 0, out: false, fall: 0, bite: 0, key: '', sx: 0, sy: 0, op: -1, pant: 0, god: false };
function hurtable() { return HP.on && !HP.out && !HERO.locked && !TITLE.on; }
function hurt(n) {
  const G = GAME; if (!hurtable() || HP.god) return; G.health = Math.max(0, G.health - n); HP.calm = 0; HP.show = 7; HP.red = Math.min(1, HP.red + 0.25 + n / 26); NERVE.jolt = Math.min(1, NERVE.jolt + n / 22); hurtSound(n); try { if (IS_TOUCH) navigator.vibrate?.(Math.min(90, 25 + n * 4)); } catch (e) { }
  if (G.health < 45) tip('health', 'You are hurt', 'Left alone it gets half better by itself. For the rest: something to eat at the diner, or a bed.'); if (G.health <= 0) faint();
}
function healed(n) { GAME.health = Math.min(100, GAME.health + n); HP.show = 6; }
// ---------------------------------------------------------------- somebody has him
function heldStart(p) { if (LOOKC.on) lookStop(); HP.by = p; HP.t = 0; HP.pull = 0; HP.bite = 0.45; DROWN.held = p; HERO.aimOn = false; GUN.held = false; if (WHEEL.on) wheelClose(false); handyEnd(); nerveShock(12); hurt(8); drownSound('grab', p.pos, 1); tip('held', 'It has hold of you', IS_TOUCH ? 'Tap and pull at the screen to tear loose.' : 'Hammer E or any key to tear loose.'); }
function heldEnd() { const p = HP.by; HP.by = null; DROWN.held = null; DROWN.free = 1.9; if (!p || p.gone) return; const s = Math.sin(p.yaw), c = Math.cos(p.yaw); if (p.st === 'grab') { drownGo(p, 'reel', 1.5); p.px -= s * 2.6; p.pz -= c * 2.6; p.rv += 8; p.cool = 1.6; } HERO.speed = 0; drownSound('pass', p.pos, 0.8); }
function heldPull() { if (!HP.by) return false; HP.pull += 0.17; NERVE.jolt = Math.min(1, NERVE.jolt + 0.06); return true; }   // from every key, tap and button
function heldStep(dt) {
  const H = HERO, p = HP.by; HP.k += ((p ? 1 : 0) - HP.k) * (1 - Math.exp(-dt * (p ? 13 : 6))); if (HP.k < 0.003) HP.k = 0; if (!p) return; if (p.gone || p.st !== 'grab' || DRIVE.on || H.locked && !HP.out) { heldEnd(); return; } HP.t += dt; HP.pull = Math.max(0, HP.pull - dt * 0.25);
  const off = wrapA(Math.atan2(p.pos.x - H.p.x, p.pos.z - H.p.z) - H.yaw); H.yaw = wrapA(H.yaw + off * (1 - Math.exp(-dt * 7))); { const l = Math.abs(PAD.x) + Math.abs(PAD.y) + Math.abs(CAM.jx || 0) + Math.abs(CAM.jy || 0); if (Math.abs(l - HP.sx) > 0.5) { HP.sx = l; HP.pull += 0.1; } }
  if ((HP.bite -= dt) < 0) { HP.bite = 0.42; hurt(4.7); } if (HP.by && (HP.pull >= 1 || HP.t > 1.75)) heldEnd();
}
// ---------------------------------------------------------------- every picture
function healthStep(dt) {
  const G = GAME, H = HERO, walk = CAM.mode === 'walk' && !TITLE.on; heldStep(dt); if (HP.k > 0.15 && H.view === 2 && !DRIVE.on && !STORY.shot) { FOLK.thin.value = 0; HP.thin = true; } else if (HP.thin) { FOLK.thin.value = 1; HP.thin = false; }   // whoever stands in the way of the camera thins out, but not the thing that has hold of him
  HP.calm += dt; if (walk && HP.calm > 7 && G.health < 50 && !HP.out) G.health = Math.min(50, G.health + dt * 1.5); HP.red *= Math.exp(-dt * 1.5);
  if (H.wind >= 0.995) HP.blown = true; else if (H.wind < 0.5) HP.blown = false; HP.slow += ((HP.blown ? 1 : 0) - HP.slow) * (1 - Math.exp(-dt * 1.6)); if (H.wind > 0.55 && walk && !DRIVE.on && (HP.pant -= dt * (0.8 + 0.6 * H.wind)) < 0) { HP.pant = 1.15; pantSound(smooth(0.5, 1, H.wind)); }
  if (HP.fall > 0 && HP.fall < 1) HP.fall = Math.min(1, HP.fall + dt / 0.9);
  const o = walk ? clamp(HP.red * 0.85 + 0.42 * smooth(42, 5, G.health) * (0.85 + 0.15 * Math.sin(U.time.value * 2.2)), 0, 1) : 0, q = Math.round(o * 50) / 50; if (q !== HP.op) { HP.op = q; const e = $('hurt'); e.style.opacity = q; e.style.display = q > 0 ? 'block' : 'none'; }
}
const runTop = () => lerp(1, 0.6, HP.slow) * (GAME.health < 26 ? 0.86 : 1);   // how much of his speed is left when he runs
function healthHUD(dt) {
  const G = GAME, n = G.health, w = HERO.wind; if (Math.abs(n - HP.was) > 0.8) { HP.was = n; HP.show = Math.max(HP.show, 3.5); } HP.show -= dt; const on = HP.show > 0 || n < 46, air = w > 0.42 || HP.blown, key = [on, air, Math.round(n), Math.round(w * 30), HP.blown].join(); if (key === HP.key) return; HP.key = key;
  hudShow('mHealth', on || air); $('mHealth').classList.toggle('low', n < 30); $('mHealth').classList.toggle('blown', HP.blown); $('mHealthR').style.strokeDashoffset = (119.4 * (1 - n / 100)).toFixed(1); $('mAirR').style.strokeDashoffset = (94.3 * w).toFixed(1); $('mAirR').style.opacity = air ? 1 : 0;
}
// ---------------------------------------------------------------- the end of the night, for him
function faint() {
  if (HP.out) return; HP.out = true; HP.fall = 0.01; if (HP.by) { const p = HP.by; HP.t = 0; HP.bite = 9; } handyEnd(); gunGone(); HERO.aimOn = false; if (LEDG.on) ledgerClose(); lookStop();
  const go = () => inTheDark(() => { const h = STATE.hour; heldEnd(); drownClear(); if (STORY.on) { Object.assign(HP, { red: 0, k: 0, fall: 0, by: null, out: false, calm: 9, blown: false }); HERO.wind = 0; NERVE.jolt = 0; storyRetry(); return; } passTime((31.6 - h) % 24 || 24); STATE.rain = Math.min(STATE.rain, 0.25); setFlash(false); GAME.health = 55; GAME.nerve = Math.max(52, Math.min(GAME.nerve, 70)); GAME.cash = Math.max(0, Math.round((GAME.cash - 10) * 100) / 100); NERVE.low = 0.1; NERVE.jolt = 0; NERVE.cashShow = 9; $('mCash').textContent = cashText(GAME.cash); HP.red = HP.k = HP.fall = 0; HP.by = null; HP.out = false; HP.calm = 9; HERO.wind = 0; HP.blown = false;
    const at = MOTEL.R9.F.P(1.05, 0, -1.7), y = groundHeight(at.x, at.z, MOTEL.R9.F.P(0, 0.4, 0).y + 0.3), to = MOTEL.R9.F.P(0.2, 0, 3); CAM.mode = 'walk'; const yaw = Math.atan2(to.x - at.x, to.z - at.z); heroAt(at.x, y + CAM.eye, at.z, yaw); CAM.yaw = yaw + Math.PI; CAM.pitch = -0.1; HERO.snap = true; HERO.cam.copy(camera.position); FOREST.last.set(1e9, 0, 0); GAME.fell = (GAME.fell || 0) + 1; ledgerStale(); syncUI(); writePage('towel'); saveGame(); setTimeout(() => { subSay('', 'Lorraine found you on the step. She charged for the towel.', null, 5.5); setTimeout(ledgerHint, 7200); }, 2600); }, 2600);
  setTimeout(() => { if (!go()) { HERO.locked = false; go(); } }, 950);
}
addEventListener('touchstart', () => { heldPull(); }, { capture: true, passive: true }); addEventListener('mousedown', () => { heldPull(); }, true);
// ---------------------------------------------------------------- his body while it is held, and when it gives way (from heroPose, before and after the bones are chained)
const _hpM = new THREE.Matrix4(), _hpV = new THREE.Vector3();
function heldPose(K, u) {
  const p = HP.by || HP.last, k = HP.k; if (HP.by) HP.last = HP.by; if (k <= 0.01 || !p) return; const J = K.J, armed = GUN.id && GUN.k > 0.3, S = 1, cy = Math.cos(HERO.yaw), sy = Math.sin(HERO.yaw), t = U.time.value, sh = 0.03 * Math.sin(t * 23) + 0.02 * Math.sin(t * 37);
  if (armed) return; const dx = p.pos.x - HERO.p.x, dz = p.pos.z - HERO.p.z, x0 = dx * cy - dz * sy, z0 = dx * sy + dz * cy, y0 = (FOLK.kinds[p.kind].J[7]) * p.scale + p.pos.y - HERO.p.y;
  if (p.rowT === FOLK.now) {   // both palms against its chest, pushing it off
    const D = FOLK.kinds[p.kind], g = D.girth, v = D.h / 1.75; for (const s of [1, -1]) { const y = g.chestY - (s > 0 ? 0.03 : 0.1) * v + 0.4 * sh * s, z = g.chestZ + 0.006, at = (dz) => { boneM(p.row, 2, _hpM); _hpV.set(-0.095 * s * v, y, z + dz).applyMatrix4(_hpM); _hpV.sub(HERO.body.pos).divideScalar(HERO.body.scale * (HERO.body.kscale || 1)); return [_hpV.x * cy - _hpV.z * sy, _hpV.y, _hpV.x * sy + _hpV.z * cy]; }, B = at(0), A = at(-0.1);
      const G = palmAt(K, s, B, [A[0] - B[0], A[1] - B[1], A[2] - B[2]], [0.22 * s, 0.9, 0.2]); gripTo(J, s, G, G, 1, k, 0.55 * s, -0.8, -0.25); } return; }
  for (const s of [1, -1]) { const a = s > 0 ? 5 : 8, h = a + 2, tx = x0 + 0.14 * s, ty = y0 + (s > 0 ? 0.02 : -0.1) + sh, tz = z0 - 0.15; fIK(J, a, lerp(_fP[h * 3], tx, k), lerp(_fP[h * 3 + 1], ty, k), lerp(_fP[h * 3 + 2], tz, k), 0.7 * s, -0.6, -0.3); fFollow(h, -0.85 * k, -0.3 * s * k, 0); }
}

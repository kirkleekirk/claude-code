// =====================================================================================
// THE DEBUG MENU — backtick, or Menu > Debug menu on a phone. The game goes on behind it. For trying things out: go anywhere at any hour, weather, no harm, everything in his pockets.
// SPOTS are places to stand; the missions add their own beginnings to JUMPS ({ name, run }) and appear above them.
// =====================================================================================
const JUMPS = [], DBG = { full: false };
const spotAt = (F, x, z, tx, tz, y = 0) => { const p = F.P(x, 0, z), q = F.P(tx, 0, tz); return [p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), F.P(0, y, 0).y]; };   // stands at x, z of a building and looks towards tx, tz
const SPOTS = [   // name, [x, z, the way he faces, floor] , hour, rain, fog
  ['Main Street', () => [1, 60, Math.PI], 17.6, 0.5, 0.12], ['Lantern Hours', () => spotAt(DINER.F, 0.4, 10.6, 0, 0), 17.5, 0.4, 0.12],
  ['Room 9', () => spotAt(MOTEL.R9.F, 1.05, -1.7, 0.2, 3, 0.3), 19.17, 0.5, 0.15], ['Gus\u2019s cabin', () => spotAt(CABIN.F, 0.4, 12, 0, 0), 20.6, 0.2, 0.3],
  ['Ferry dock', () => [232, -534, Math.PI / 2], 1.25, 0.2, 0.25], ['The shore', () => [191.6, -270, Math.PI / 2], 1.2, 0.1, 0.2],
  ['Pioneer Cemetery', () => { const p = CEMETERY.F.P(0, 0, 0), g = [p.x + 16, p.z + 8]; return [g[0], g[1], Math.atan2(p.x - g[0], p.z - g[1])]; }, 1.5, 0, 0.35], ['Cascade House', () => [-11, 187.5, -1.4], 2.8, 0, 0.12],
  ['Hemlock Street', () => [-86.8, 38, Math.PI], 18.4, 0.15, 0.08], ['The marina', () => [MARINA.x0 - 17, MARINA.z + 3.7, -2.08], 9.2, 0, 0.12],
  ['Widow\u2019s Span', () => [212, -505.5, Math.PI / 2], 16.6, 0.1, 0.25], ['The sawmill', () => [176, -388, 2.7], 17.9, 0.1, 0.2],
];
function jumpTo(name) {
  const s = SPOTS.find((q) => q[0] === name); if (!s) return false; return inTheDark(() => {
    if (DRIVE.on || DRIVE.act) driveQuit(); sightEnd(); drownClear(); handyEnd(); const [x, z, yaw, y] = s[1](); setHour(s[2]); STATE.rain = s[3]; STATE.fogExtra = s[4]; STATE.fogScale = 1; STATE.wet = s[3] > 0.03 ? clamp(0.55 + s[3] * 0.6, 0, 1) : 0.4;
    CAM.mode = 'walk'; CAM.yaw = yaw + Math.PI; CAM.pitch = -0.06; camera.position.set(x, (y === undefined ? groundHeight(x, z) : groundHeight(x, z, y + 0.3)) + CAM.eye, z); heroAt(x, camera.position.y, z, yaw); HERO.snap = true; HERO.cam.copy(camera.position); FOREST.last.set(1e9, 0, 0); LIGHTS.timer = 0; currentShot = null; syncUI(); showToast(name);
  }, 900);
}
function setHour(h) { if (h < STATE.hour - 12) GAME.day++; STATE.hour = h; }   // from the evening to one in the morning is the next day
function deaconHere() {   // his car, on the nearest piece of road, pointing along it
  if (DRIVE.on || DRIVE.act) return false; const h = HERO.p, f = [Math.sin(HERO.yaw), Math.cos(HERO.yaw)]; for (const d of [7, 10, 5, 14, 20, 28, 40]) for (const a of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4, 3.1]) {
    const x = h.x + d * (f[0] * Math.cos(a) + f[1] * Math.sin(a)), z = h.z + d * (f[1] * Math.cos(a) - f[0] * Math.sin(a)), n = nearestRoad(x, z); if (!n || n.d > n.half - 1.2 || Math.abs(groundHeight(x, z) - h.y) > 3) continue;
    const a0 = n.road?.S?.[n.i], a1 = n.road?.S?.[n.i + 1]; if (!a0 || !a1) continue; const yaw = Math.atan2(a1.x - a0.x, a1.z - a0.z); let free = true; for (const s of [-2.2, -0.9, 0.9, 2.2]) { const p = new THREE.Vector3(x + Math.sin(yaw) * s, groundHeight(x, z) + 1, z + Math.cos(yaw) * s), q = p.clone(); collide(q, 1.05); if (q.distanceTo(p) > 0.02) free = false; } if (!free) continue; deaconPut(x, z, yaw); DRIVE.moved = true; showToast('The Deacon'); return true; }
  showToast('No road near'); return false;
}
function debugStep() { if (HP.god) { GAME.health = Math.max(GAME.health, 100); GAME.nerve = Math.max(GAME.nerve, 90); } if (DBG.full) { const n = GAME.arms.n; for (const k of Object.keys(n)) n[k] = Math.max(n[k], 12); GAME.cell = Math.max(GAME.cell, 0.9); } }   // from gameStep
function debugArm() { const A = GAME.arms; GAME.have.sack = 12; for (const id of Object.keys(GUNS)) { A.has[id] = 1; GAME.trunk[id] = 0; } if (!A.on) A.on = 'gun'; for (const [k, n] of [['salt', 16], ['iron', 12], ['buck', 12], ['rev', 24], ['flare', 6]]) A.n[k] = Math.max(A.n[k], n); A.in = A.in.map((s) => s || 'salt'); A.drum = A.drum || 6; A.tube = A.tube || 1; GAME.took.gun = 1; takenAway(); ledgerStale(); showToast('Everything Gus owned'); }
function initDebug() {
  const put = (id, name, run) => { const b = document.createElement('button'); b.className = 'sbtn'; b.textContent = name; b.onclick = () => { run(); if (IS_TOUCH || CAM.lockWant) togglePanel(false); }; $(id).append(b); return b; };
  if (JUMPS.length) { $('dJumps').classList.remove('hidden'); for (const j of JUMPS) put('jumpList', j.name, j.run); } for (const s of SPOTS) put('spotList', s[0], () => jumpTo(s[0]));
  const press = (id, run) => { $(id).onclick = run; }, tog = (id, get, set) => { const e = $(id); e.checked = get(); e.onchange = () => set(e.checked); };
  tog('dGod', () => HP.god, (v) => { HP.god = v; }); tog('dFull', () => DBG.full, (v) => { DBG.full = v; }); tog('dWild', () => DROWN.wild, (v) => { DROWN.wild = v; }); tog('dFps', () => SETTINGS.showFps, (v) => { SETTINGS.showFps = v; saveSettings(); $('fps').textContent = ''; });
  $('nerveSlider').oninput = (e) => { GAME.nerve = +e.target.value; NERVE.show = 4; syncDebug(); }; press('dWhole', () => { GAME.health = 100; GAME.nerve = 100; GAME.cell = 1; HP.show = NERVE.show = 4; syncDebug(); }); press('dArm', () => { debugArm(); if (IS_TOUCH) togglePanel(false); });
  press('dDrown', () => { const n = drownCall(3, HERO.p.x, HERO.p.z); if (!n || n.length === 0) showToast('No water near'); else if (IS_TOUCH) togglePanel(false); }); press('dClear', drownClear); press('dDeacon', deaconHere); initLab(); press('dFlash', () => { STATE.flashT = 0.5; AUDIO.thunder?.(0.8); });
}
function syncDebug() { $('nerveSlider').value = GAME.nerve; $('nerveVal').textContent = Math.round(GAME.nerve); $('dGod').checked = HP.god; $('dFull').checked = DBG.full; $('dWild').checked = DROWN.wild; $('dFps').checked = SETTINGS.showFps; }

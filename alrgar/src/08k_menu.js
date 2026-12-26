// =====================================================================================
// THE MENU — the world stops and dims: sound, picture, controls, subtitles, thanks. Escape, Start or the three lines.
// Every line of a page is one small object (slide, flip, pick, act); mouse, finger, keys and gamepad all go through menuRow().
// The picture page leaves the frozen town in sight and draws it again after every change. The debug menu is 08ka_debug.js.
// =====================================================================================
const MENU = { on: false, at: 0, row: -1, rows: [], fresh: 0, lock: false, dirty: false, want: null, sure: 0, keys: '', dir: '', rep: 0, drag: null, page: '' };
const PRESET_NAMES = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' };
const SUB_SIZES = [['Small', 0.86], ['Normal', 1], ['Large', 1.25], ['Very large', 1.5]];
const mPercent = (v) => Math.round(v * 100) + '%';
const slide = (key, label, hint, o = {}) => ({ k: 'slide', key, label, hint, lo: 0, hi: 1, step: 0.05, show: mPercent, ...o });
const flip = (key, label, hint, done) => ({ k: 'flip', key, label, hint, done });
const again = () => { MENU.fresh = 3; };
const MPAGES = [
  ['go', () => (TITLE.on ? 'Back' : 'Resume')],
  ['sound', () => 'Sound', () => [
    slide('vAll', 'Everything', 'All of it together.', { done: volSet }),
    slide('vWorld', 'The town', 'Rain, steps, engines, guns, and whatever is in the water.', { done: volSet }),
    slide('vMusic', 'Music', 'Songs on the car radio and Gus\u2019s tape.', { done: volSet }),
    flip('speech', 'Spoken voices', 'Made by a computer, and it shows. Off: people move their lips and you read what they say.', speechSet),
    slide('vVoice', 'Voices', 'How loud everybody is who speaks, on the air or behind you.', { done: volSet }),
    flip('sound', 'Sound', 'Off means not a thing.', volSet)]],
  ['picture', () => 'Picture', () => [
    { k: 'pick', label: 'Quality', hint: 'Low is made for phones. A change needs a fresh start; the place and the hour are kept.', list: Object.entries(PRESET_NAMES), get: () => MENU.want ?? SETTINGS.preset, set: (v) => { MENU.want = v; menuBuild(); } },
    ...(MENU.want && MENU.want !== SETTINGS.preset ? [{ k: 'act', label: `Start again on ${PRESET_NAMES[MENU.want]}`, hint: 'Loads the town once more. You stand where you stood.', run: () => { SETTINGS.preset = MENU.want; reloadHere(); } }] : []),
    slide('bright', 'Brightness', 'Right when you can only just make out the darkest corner.', { lo: -1, hi: 1, step: 0.1, show: (v) => (Math.abs(v) < 0.04 ? 'Normal' : (v > 0 ? '+' : '\u2212') + Math.round(Math.abs(v) * 10)), done: again }),
    ...(P().refl ? [flip('refl', 'Mirrored streets', 'Neon and windows in the wet road.', () => { initReflections(); again(); })] : []),
    flip('vol', 'Light in the fog', 'Beams and halos round the lamps.', () => { fogLightPass.u.uStrength.value = SETTINGS.vol && P().vol ? 1 : 0; again(); }),
    flip('bloom', 'Glow', 'Bright things spill a little, as in a camera.', () => { bloomPass.enabled = SETTINGS.bloom; again(); }),
    ...(P().ao ? [flip('ao', 'Fine corner shadows', 'Costs a lot. For strong machines.', () => { buildComposer(); again(); })] : []),
    flip('grain', 'Film grain', '', again),
    flip('showFps', 'Show the frame rate', 'Pictures a second, how long the game works on one, the longest wait, and the sharpness.', () => { $('fps').textContent = ''; })]],
  ['controls', () => 'Controls', () => [
    slide('look', 'Look speed', 'How far the view turns for a move of the mouse, the thumb or the stick.', { lo: 0.2, hi: 3, step: 0.1, show: (v) => v.toFixed(1) }),
    slide('aimLook', 'Look speed, aiming', 'The same while he looks down the barrel.', { lo: 0.2, hi: 3, step: 0.1, show: (v) => v.toFixed(1) }),
    flip('invY', 'Invert up and down', 'Up looks down, as in a plane.'),
    { k: 'pick', label: 'Buttons', hint: '', list: [['touch', 'Touch'], ['keys', 'Keyboard'], ['pad', 'Gamepad']], get: () => MENU.keys, set: (v) => { MENU.keys = v; menuBuild(); } },
    { k: 'list', of: () => MKEYS[MENU.keys] }]],
  ['words', () => 'Subtitles', () => [
    flip('subs', 'Subtitles', 'For everything that is said.'),
    { k: 'pick', label: 'Size', hint: '', list: SUB_SIZES.map((s, i) => [i, s[0]]), get: () => SETTINGS.subSize, set: (v) => { SETTINGS.subSize = v; MENU.dirty = true; subSize(); } },
    { k: 'html', html: '<div class="mSample"><b>GUS</b> This is how large the words will be.</div>' }]],
  ['thanks', () => 'Credits', () => [{ k: 'html', html: `<div class="mText"><p>ALRGAR is made by Shneegle.</p>
    <p><i>Recordings from freesound.org.</i> Under CC BY 4.0, cut and mixed for the game: rain by Alex (alex36917), thunder by Digifish Music, surf by Luftrum. Free of any rights: wind by Felix Blume, running water by Gluckose, birds by Kevin Garlic, crickets by Lisa Redfern, the diner by stephan, the crow by davidworksonline, neon hum by kaligari.</p>
    <p><i>Radio voices.</i> Kokoro, an open speech model. The radio hosts do not exist.</p><p><i>People.</i> Built with MakeHuman. How they walk, run and stand was recorded from real people: the data used in this project was obtained from mocap.cs.cmu.edu, the database was created with funding from NSF EIA-0196217. <i>Scanned surfaces.</i> Poly Haven and ambientCG. <i>Drawn with</i> three.js.</p></div>` }]],
  ['debug', () => 'Debug menu', null, () => !TITLE.on],
  ['quit', () => (MENU.sure ? (STORY.on ? 'Sure? The last checkpoint is saved' : 'Sure? It is saved') : 'Quit to the title'), null, () => !TITLE.on],
];
const MKEYS = {   // a button of the touch screen shows its own picture
  touch: [['Left thumb', 'Walk. Pull it far out to run'], ['Right thumb', 'Look round'], ['#tRun', 'Keep running'], ['#tFlash', 'Flashlight. In the car: headlights'], ['#tView', 'Camera: close, further back, his eyes'], ['#tSight', 'Second Sight. Costs Nerve'], ['#tGun', 'Gun out or away. Held: choose another'], ['#tAim', 'Aim'], ['#tFire', 'Fire. Hold and slide to aim'], ['The shells', 'Tap them to load'], ['#tSmoke', 'A cigarette, when it would help'], ['#bookBtn', 'The Ledger, with the map'], ['A word below', 'Tap it to use, open, take or look'], ['Something has him', 'Hammer the screen'],
    ['#tGas', 'In the car: gas'], ['#tBrake', 'Brake, then backwards'], ['#tHand', 'Handbrake'], ['#tWipe', 'Wipers'], ['#tRadio', 'Radio and tape']],
  keys: [['W A S D', 'Walk'], ['Mouse', 'Look round'], ['Shift', 'Run'], ['E', 'Use, open, take, look'], ['F', 'Flashlight'], ['Right button', 'Aim'], ['Left button', 'Fire'], ['R', 'Load'], ['Tab', 'Held: choose a weapon. The wheel changes shells'], ['1 to 5', 'A weapon at once'], ['Q', 'Second Sight. Costs Nerve'], ['C', 'A cigarette'], ['J', 'The Ledger'], ['M', 'Its map'], ['V', 'Camera: close, further back, his eyes'], ['Any key', 'Tear loose when something has him'],
    ['W S', 'In the car: gas, brake and backwards'], ['A D', 'Steer'], ['Space', 'Handbrake'], ['F', 'Headlights'], ['C', 'Wipers'], ['R', 'Radio and tape'], ['H', 'Horn'], ['E', 'Get out']],
  pad: [['Left stick', 'Walk'], ['Right stick', 'Look round'], ['A', 'Run'], ['X', 'Use, open, take; load'], ['Y', 'Flashlight'], ['B', 'Camera: close, further back, his eyes'], ['LT', 'Aim'], ['RT', 'Fire'], ['RB', 'Gun out or away'], ['LB', 'Held: choose a weapon with the right stick'], ['Left on the cross', 'Other shells'], ['Right on the cross', 'A cigarette'], ['Left stick, pressed', 'Second Sight. Costs Nerve'], ['Back', 'The Ledger'], ['Start', 'This menu'], ['Any button', 'Tear loose when something has him'],
    ['RT LT', 'In the car: gas, brake and backwards'], ['A', 'Handbrake'], ['X', 'Get out'], ['Y', 'Headlights'], ['Down on the cross', 'Wipers'], ['Left, right', 'Radio and tape'], ['LB', 'Horn']],
};
function subSize() { document.documentElement.style.setProperty('--subs', SUB_SIZES[SETTINGS.subSize]?.[1] ?? 1); }
const menuList = () => (ROOK.on ? ROOKPAGES : MPAGES).filter((p) => !p[3] || p[3]());
const mEl = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

// ---------------------------------------------------------------- open and shut
const menuMay = () => !MENU.on && !GONE.on && !LEDG.on && !LOOKC.on && !(HERO.locked && !HP.by && !STORY.scene) && !HP.out && !(TITLE.on && TITLE.leave);
function menuOpen(page = '') {
  const M = MENU; if (!menuMay()) return false; M.on = true; M.want = null; M.sure = 0; M.row = -1; M.keys = M.keys || (IS_TOUCH ? 'touch' : PAD.on ? 'pad' : 'keys'); CAM.keys = {}; CAM.stick.x = CAM.stick.y = 0; CAM.push = false; HERO.aimOn = false; GUN.held = false; wheelClose(false); DRIVE.horn = false; Object.assign(DRIVE.touch, { gas: 0, brk: 0, hand: false });
  M.lock = CAM.locked; if (document.pointerLockElement) document.exitPointerLock(); togglePanel(false); document.body.classList.add('paused'); const el = $('pause'); el.classList.remove('hidden'); $('pDate').textContent = TITLE.on ? '' : `${dateLine(GAME.day, true)}, ${fmtHour(STATE.hour)}`; M.at = 0; M.page = ''; M.in = false;
  if (page) { M.at = menuList().findIndex((p) => p[0] === page); M.in = true; } menuBuild(); void el.offsetWidth; el.classList.add('on'); menuLoud(); menuTick(1500); return true;
}
function menuClose() {
  const M = MENU; if (!M.on) return; M.on = false; rookLeave(); if (M.dirty) { M.dirty = false; saveSettings(); } const el = $('pause'); el.classList.remove('on'); document.body.classList.remove('paused'); setTimeout(() => { if (!M.on) el.classList.add('hidden'); }, 220); menuTick(1100); if (AUDIO.master) glide(AUDIO.master.gain, loudNow(), 0.15);
  if (M.lock) { M.lock = false; try { canvasEl.requestPointerLock?.()?.catch?.(() => { }); } catch (e) { /* the browser wants a click first */ } }
}
function menuKey(page) { if (MENU.on) menuClose(); else menuOpen(page); }
function menuLoud() { if (AUDIO.master) glide(AUDIO.master.gain, loudNow() * (MENU.page === 'sound' ? 1 : 0.32), 0.12); }   // on the sound page one has to hear what one does
function menuTick(f) { if (!audioOn()) return; tick(nearOut(0.13), AUDIO.ctx.currentTime + 0.002, f, 2.4, 1, 0.016); }
function reloadHere() {   // the page starts again, he stands where he stood
  saveSettings(); if (!TITLE.on) { saveGame(); try { localStorage.setItem(GONE.key, JSON.stringify({ ...placeNow(), t: Date.now() })); } catch (e) { /* private window */ } } GONE.on = true; const u = new URL(location.href); if (u.searchParams.has('preset')) { u.searchParams.delete('preset'); location.replace(u.href); } else location.reload();
}

// ---------------------------------------------------------------- what it shows
function menuBuild() {
  const M = MENU, L = menuList(), list = $('pList'), page = $('pRows'); M.at = clamp(M.at, 0, L.length - 1); const [id, name, rows] = L[M.at], same = M.page === id, top = page.scrollTop; M.page = id; list.textContent = '';
  L.forEach(([key, label], i) => { const b = mEl('button', 'pi' + (i === M.at ? ' on' : ''), label()); b.dataset.id = key; b.onclick = () => { M.at = i; M.row = -1; menuGo(); }; b.onpointerenter = (e) => { if (e.pointerType === 'mouse' && M.at !== i && !M.in && !M.drag) { M.at = i; M.row = -1; menuBuild(); } }; list.append(b); });
  const el = $('pause').classList; el.toggle('in', M.in && !!rows); el.toggle('pic', (id === 'picture' && !TITLE.on) || ROOK.on); el.toggle('shop', ROOK.on); page.textContent = ''; $('pName').textContent = rows ? name() : ''; M.rows = [];
  for (const r of rows ? rows() : []) {
    if (r.k === 'html') { page.append(mEl('div', 'pt', r.html)); continue; }
    if (r.k === 'list') { const t = mEl('div', 'pk'); for (const [a, b] of r.of()) { const c = mEl('span', 'pc'); if (a[0] === '#') { const s = document.querySelector(a + ' svg'); c.append(s.cloneNode(true)); c.classList.add('pic'); } else c.textContent = a; t.append(c, mEl('span', '', b)); } page.append(t); continue; }
    const i = M.rows.length, e = mEl('div', 'pr p-' + r.k), v = mEl('span', 'pv'); r.el = e; r.v = v; e.append(mEl('span', 'pl', r.label)); M.rows.push(r); e.onpointerenter = (q) => { if (q.pointerType === 'mouse' && !M.drag) menuRow(i); };
    if (r.k === 'slide') { const bar = r.bar = mEl('span', 'pbar', '<i></i><b></b>'); e.append(bar, v); const to = (q) => { const b = bar.getBoundingClientRect(); menuSet(r, r.lo + clamp((q.clientX - b.left - 8) / (b.width - 16), 0, 1) * (r.hi - r.lo)); }; bar.onpointerdown = (q) => { M.drag = r; menuRow(i); try { bar.setPointerCapture(q.pointerId); } catch (x) { /* a finger that is gone */ } to(q); }; bar.onpointermove = (q) => { if (M.drag === r) to(q); }; bar.onpointerup = bar.onpointercancel = () => { if (M.drag === r) { M.drag = null; menuKeep(); } }; }
    else if (r.k === 'pick') { const a = mEl('button', 'pa', '\u2039'), b = mEl('button', 'pa', '\u203a'); a.setAttribute('aria-label', 'Before'); b.setAttribute('aria-label', 'Next'); a.onclick = () => { menuRow(i); menuTurn(r, -1); }; b.onclick = () => { menuRow(i); menuTurn(r, 1); }; const c = mEl('span', 'pp'); c.append(a, v, b); e.append(c); }
    else { e.append(v); e.onclick = () => { menuRow(i); menuTurn(r, 0); }; }
    menuShow(r); page.append(e);
  }
  page.scrollTop = same ? top : 0; menuRow(M.in ? clamp(M.row, 0, M.rows.length - 1) : -1, false); menuLoud();
}
function menuShow(r) {
  if (r.k === 'slide') { const v = SETTINGS[r.key], f = (v - r.lo) / (r.hi - r.lo) * 100; r.v.textContent = r.show(v); r.bar.style.setProperty('--f', f); r.bar.style.setProperty('--m', r.lo < 0 ? 50 : 0); }
  else if (r.k === 'flip') { r.v.textContent = SETTINGS[r.key] ? 'On' : 'Off'; r.v.classList.toggle('off', !SETTINGS[r.key]); }
  else if (r.k === 'pick') r.v.textContent = r.list.find(([k]) => k === r.get())?.[1] ?? '';
  else { r.v.textContent = r.right ? r.right() : '\u203a'; r.el.classList.toggle('dim', !!r.off?.()); }
}
function menuRow(i, see = true) {   // this line is meant
  const M = MENU; M.row = i; M.rows.forEach((r, j) => r.el.classList.toggle('on', i === j)); const r = M.rows[i]; $('pHint').textContent = r?.hint ?? ''; if (i >= 0) M.in = true; if (r && see && !M.drag) r.el.scrollIntoView({ block: 'nearest' });
}
function menuSet(r, v) { v = clamp(Math.round(v / r.step) * r.step, r.lo, r.hi); v = Math.round(v * 1000) / 1000; if (v === SETTINGS[r.key]) return; SETTINGS[r.key] = v; MENU.dirty = true; r.done?.(); menuShow(r); menuLoud(); }
function menuKeep() { if (MENU.dirty) { MENU.dirty = false; saveSettings(); } }
function menuTurn(r, d) {   // one step to the left or right; 0: pressed
  if (r.k === 'slide') { if (d) { menuSet(r, SETTINGS[r.key] + d * r.step); menuTick(1900); } }
  else if (r.k === 'flip') { SETTINGS[r.key] = !SETTINGS[r.key]; MENU.dirty = true; r.done?.(); menuShow(r); menuLoud(); menuTick(1900); }
  else if (r.k === 'pick') { const n = r.list.length, i = r.list.findIndex(([k]) => k === r.get()); r.set(r.list[(i + (d || 1) + n) % n][0]); if (r.el.isConnected) menuShow(r); menuTick(1900); }
  else if (d >= 0) { menuTick(1500); r.run(); } menuKeep();
}
function menuGo() {   // the line on the left was pressed
  const M = MENU, [id, , rows] = menuList()[M.at]; menuTick(1500); if (rows) { M.in = true; M.row = 0; menuBuild(); if (IS_TOUCH) menuRow(-1); return; }
  if (id === 'go') menuClose(); else if (id === 'debug') { M.lock = false; menuClose(); togglePanel(true); } else if (!M.sure) { M.sure = 1; M.in = false; menuBuild(); saveGame(); setTimeout(() => { M.sure = 0; if (M.on && !M.in) menuBuild(); }, 5000); } else { saveSettings(); saveGame(); GONE.on = true; location.reload(); }
}
function menuBack() { const M = MENU; if (M.in && M.page !== 'go' && !ROOK.on) { M.in = false; M.row = -1; menuBuild(); menuTick(1100); } else menuClose(); }
function menuMove(dir) {   // up, down, left, right, ok, back
  const M = MENU, L = menuList(); if (dir === 'back') return menuBack(); const r = M.rows[M.row], y = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
  if (!M.in) { if (y) { M.at = (M.at + y + L.length) % L.length; menuBuild(); menuTick(1300); } else if (dir === 'ok' || (dir === 'right' && L[M.at][2])) menuGo(); return; }
  if (y) { if (M.rows.length) { const to = M.row + y; if (to >= 0 && to < M.rows.length) menuRow(to); else $('pRows').scrollTop += y * 90; } else $('pRows').scrollTop += y * 90; }
  else if (!r) { if (dir === 'left') menuBack(); } else if (dir === 'ok') menuTurn(r, 0); else if (r.k === 'act') { if (dir === 'left') menuBack(); } else menuTurn(r, dir === 'left' ? -1 : 1);
}

// ---------------------------------------------------------------- keys and gamepad
const MKEYDIR = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyE: 'ok', Escape: 'back', Backspace: 'back' };
function menuKeys(e) {   // true: the key was meant for the menu
  if (!MENU.on) { if (e.code !== 'Escape' || e.repeat || LEDG.on || LOOKC.on) return false; if ($('panel').classList.contains('open')) { togglePanel(false); return true; } if (TITLE.on || !menuMay()) return false; menuOpen(); return true; }
  const d = MKEYDIR[e.code]; if (d) { e.preventDefault(); if (!e.repeat || (d !== 'ok' && d !== 'back')) menuMove(d); } else if (e.code === 'Tab' || e.code === 'Backquote') e.preventDefault(); return true;
}
function menuPad(dt) {   // while the world stands, and on the first screen
  let g = null; try { for (const q of navigator.getGamepads?.() || []) if (q && q.connected && q.axes.length >= 4) { g = q; break; } } catch (e) { } if (!g) return; const M = MENU, now = g.buttons.map((q) => q.value > 0.4), hit = (i) => now[i] && !PAD.was[i], x = g.axes[0], y = g.axes[1]; PAD.on = true;
  let dir = now[12] || y < -0.6 ? 'up' : now[13] || y > 0.6 ? 'down' : now[14] || x < -0.6 ? 'left' : now[15] || x > 0.6 ? 'right' : ''; if (dir !== M.dir) { M.dir = dir; M.rep = 0.38; } else if (dir && (M.rep -= dt) < 0) M.rep = 0.11; else dir = '';
  if (M.on) { if (dir) menuMove(dir); if (hit(0) || hit(2)) menuMove('ok'); else if (hit(1)) menuMove('back'); else if (hit(9)) menuClose(); } else if (TITLE.on && !TITLE.leave) { if (hit(0) || hit(9)) $('enter').click(); else if (hit(3)) menuOpen(); } PAD.was = now;
}
function menuFrame(dt) { menuPad(dt); updateAudio(dt); }   // in place of a step of the game
function stillFrame() { if (MENU.fresh > 0) { MENU.fresh--; applyTimeAndWeather(0); renderFrame(0); } }   // the standing picture, once more
function initMenu() {
  subSize(); $('menuBtn').onclick = () => menuOpen(); $('pBack').onclick = () => menuBack(); $('titleSet').onclick = () => menuOpen(); $('pause').addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('resize', () => { MENU.fresh = 3; });
}

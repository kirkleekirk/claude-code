// =====================================================================================
// THE TRUNK, IN USE — E at the back of the Deacon: the lid goes up, the camera leans in, and what lies there is taken or put back.
// GAME.trunk is what is in it, GAME.arms what he has on him; POCKET says how much his pockets hold. The car itself: 05lc_deacon_trunk.js.
// BOOTS: one entry per thing. arm: a weapon, there is one of it. shell: a tray of them, moved by the handful. Neither: he only looks at it.
// It borrows the closer look (LOOKC, 08fa_clues.js), so everything that waits for that waits for this too.
// =====================================================================================
const BOOT = { on: false, sel: 'rev', k: 0, t: 0, sx: 0, sz: 0, up: {}, key: '', mx: 0, my: 0, no: 0, said: '', told: false, el: {}, hot: null }, POCKET = { shells: 20, rev: 18, flare: 4 }, TRAY = { salt: 25, iron: 25, buck: 25, rev: 50, flare: 9 };
const BOOTS = {
  gun: { name: 'Old Testament', arm: 'gun', say: 'Gus\u2019s double-barrel. Takes salt, iron or buckshot.', at: [0.02, 0.03], r: 0.3, box: [0.52, 0.075] },
  blade: { name: 'Machete', arm: 'blade', say: 'Shoves them off you. Never needs loading.', at: [0.32, 0.02], r: 0.2, box: [0.32, 0.05] },
  rev: { name: 'Revolver', arm: 'rev', say: 'A .38. The living mind it. The dead do not.', at: [-0.2, 0.03], r: 0.13, box: [0.145, 0.085] },
  flare: { name: 'Flare gun', arm: 'flare', say: 'Red light for a quarter of a minute.', at: [-0.5, 0.03], r: 0.13, box: [0.125, 0.09] },
  danny: { name: 'Danny\u2019s box', say: 'Taped shut since October of \u201990.', at: [0.325, 0.1], r: 0.15, box: [0.175, 0.105], h: 0.05 },
  salt: { name: 'Rock salt', shell: 'salt', some: 4, say: 'Shotgun. Staggers the dead.', r: 0.08 }, iron: { name: 'Iron', shell: 'iron', some: 4, say: 'Shotgun. Puts the dead down.', r: 0.08 }, buck: { name: 'Buckshot', shell: 'buck', some: 4, say: 'Shotgun. For whatever still breathes.', r: 0.08 },
  cart: { name: '.38 Special', shell: 'rev', some: 6, say: 'Six to a drum.', r: 0.08 }, star: { name: 'Flares', shell: 'flare', some: 1, say: 'One at a time.', r: 0.08 },
};
function newTrunk() { return { gun: 0, rev: 1, flare: 1, blade: 1, n: { salt: 10, iron: 4, buck: 10, rev: 18, flare: 3 } }; }
function readTrunk(t, A) {   // from a save: only what makes sense, and no gun in two places
  const N = newTrunk(); if (!t || typeof t !== 'object') { for (const id of Object.keys(A.has)) N[id] = 0; return N; } for (const id of ['gun', 'rev', 'flare', 'blade']) N[id] = t[id] && !A.has[id] ? 1 : 0; for (const k of Object.keys(N.n)) { const v = t.n && t.n[k]; N.n[k] = Number.isFinite(v) ? clamp(Math.round(v), 0, TRAY[k]) : N.n[k]; } return N;
}
const pocketed = (k) => { const n = GAME.arms.n; return SHELLS[k] ? n.salt + n.iron + n.buck : n[k]; }, pocketMost = (k) => (SHELLS[k] ? POCKET.shells : POCKET[k]);
const pocketRoom = (k) => Math.max(0, pocketMost(k) - pocketed(k));
const bootShow = (id) => id !== 'gun' || GAME.arms.has.gun || GAME.trunk.gun, bootList = () => Object.keys(BOOTS).filter(bootShow);
const bootAt = (id) => { const B = BOOTS[id], q = BOOTAT[id]; return B.at ? [B.at[0], LID.bed + B.at[1], 2.65 - (q ? q[1] : 4.49)] : [q[0], LID.bed + 0.05, 2.65 - q[1]]; };

// ---------------------------------------------------------------- taking and putting back
function bootTake(id = BOOT.sel) {
  const B = BOOTS[id], A = GAME.arms, T = GAME.trunk; if (!B) return false; if (B.arm) { if (!T[B.arm]) return false; T[B.arm] = 0; A.has[B.arm] = 1; if (!A.has[A.on]) A.on = B.arm; bootSound(B.arm === 'blade' ? 'blade' : 'metal'); } else if (B.shell) { const n = Math.min(B.some, T.n[B.shell], pocketRoom(B.shell)); if (n <= 0) { if (T.n[B.shell] > 0) bootNo('Your pockets are full.'); return false; } T.n[B.shell] -= n; A.n[B.shell] += n; bootSound('shells', n); } else { bootNo('Not tonight.'); return false; } ledgerStale(); BOOT.key = ''; return true;
}
function bootPut(id = BOOT.sel) {
  const B = BOOTS[id], A = GAME.arms, T = GAME.trunk; if (!B) return false; if (B.arm) { if (!A.has[B.arm]) return false; delete A.has[B.arm]; T[B.arm] = 1; if (GUN.id === B.arm || GUN.want === B.arm) gunGone(); if (A.on === B.arm) A.on = Object.keys(A.has)[0] || ''; bootSound(B.arm === 'blade' ? 'blade' : 'metal', 1); } else if (B.shell) { const n = Math.min(B.some, A.n[B.shell], TRAY[B.shell] - T.n[B.shell]); if (n <= 0) { if (A.n[B.shell] > 0) bootNo('The box is full.'); return false; } A.n[B.shell] -= n; T.n[B.shell] += n; bootSound('shells', n); } else return false; ledgerStale(); BOOT.key = ''; return true;
}
function bootNo(t) { BOOT.said = t; BOOT.no = 2.4; BOOT.key = ''; dsClick(0.04, 700); }
const bootUse = () => { const B = BOOTS[BOOT.sel]; if (B.arm) return GAME.trunk[B.arm] ? bootTake() : bootPut(); return bootTake(); };
function bootPick(id) { if (!BOOTS[id] || id === BOOT.sel || !bootShow(id)) return; BOOT.sel = id; BOOT.no = 0; BOOT.key = ''; bootSound('tick'); }
function bootGo(dx, dy) {   // the next thing that way, as it lies in the picture
  const [x, , z] = bootAt(BOOT.sel); let best = null, bd = 1e9; for (const id of bootList()) { if (id === BOOT.sel) continue; const [a, , c] = bootAt(id), ex = x - a, ey = (c - z) * 1.6, f = ex * dx + ey * dy, s = Math.abs(ex * dy) + Math.abs(ey * dx); if (f < 0.04) continue; const d = f + s * (dx ? 1.1 : 0.7); if (d < bd) { bd = d; best = id; } } if (best) bootPick(best); else if (dx) { const L = bootList().sort((a, b) => bootAt(b)[0] - bootAt(a)[0]); bootPick(dx > 0 ? L[0] : L[L.length - 1]); }
}
const bootNext = (d) => { const L = bootList().sort((a, b) => Math.round((bootAt(a)[2] - bootAt(b)[2]) * 8) || bootAt(b)[0] - bootAt(a)[0]), i = L.indexOf(BOOT.sel); bootPick(L[(i + d + L.length) % L.length]); };

// ---------------------------------------------------------------- up and down
const bootMay = () => { const D = DRIVE; return !!D.obj && !D.on && !D.act && Math.abs(D.u) < 0.1 && (D.wade || 0) < 0.25 && Math.abs(D.pp) + Math.abs(D.pr) < 0.45 && !!CARSYS.kinds.deacon?.lid && bootRoom(); };
function bootRoom() { const B = BOOT, t = U.time.value; if (t < B.roomT && t > B.roomT - 0.6) return B.room; B.roomT = t + 0.5; const q = carP(0, 0, -3.24, _btX); B.room = freeSpot(q.x, q.z, groundHeight(q.x, q.z, DRIVE.p.y + 0.5)); return B.room; }   // somebody has to be able to stand there
function bootOpen() {
  const L = LOOKC, B = BOOT; if (L.on || L.k > 0 || HERO.locked || !bootMay()) return false; if (HANDY.kind) handyEnd(); if (GUN.id) gunWant(''); Object.assign(L, { on: true, id: 'trunk', t: 0, card: 0, page: false, ev: 0 }); HERO.locked = true; HERO.aimOn = false; BOOT.lit = !flashOn && LOOK.night > 0.3;
  if (!bootShow(B.sel) || !BOOTS[B.sel].arm) B.sel = 'rev'; Object.assign(B, { on: true, t: 0, key: '', no: 0, mx: 0, my: 0 }); [B.sx, , B.sz] = bootAt(B.sel); B.sx *= 0.5; CAM.keys = {}; CAM.stick.x = CAM.stick.y = 0; bootAim(1); document.body.classList.add('look', 'boot'); $('boot').classList.remove('hidden'); $('lookHint').classList.remove('on'); bootSound('open'); return true;
}
function bootShut(now = false) { const B = BOOT; if (!B.on || (!now && LOOKC.t < 0.6)) return; B.on = false; document.body.classList.remove('boot'); $('boot').classList.add('hidden'); $('boot').classList.remove('on'); if (!now) { lookDone(); bootTip(); saveGame(); } }
function bootTip() { const A = GAME.arms; if (!GAME.tips.arms && Object.keys(A.has).length) setTimeout(() => { if (!LEDG.on && !LOOKC.on && !TITLE.on) tip('arms', 'What you carry', IS_TOUCH ? 'Tap the gun button to draw or put away. Hold it to choose.' : PAD.on ? 'RB draws and puts away. Hold LB to choose.' : 'Hold Tab to choose, or press 1 to 4. R loads.'); }, 1100); }
function bootAim(dt) {   // where the camera is: over the sill, a little after whatever is chosen. The words stand below it (a phone held upright) or on the right, so the trunk moves out from under them
  const B = BOOT, L = LOOKC, [x, y, z] = bootAt(B.sel), e = 1 - Math.exp(-dt * 6), a = camera.aspect, tall = a < 1; B.sx = lerp(B.sx, x, e); B.sz = lerp(B.sz, z, e);
  const v = tall ? 0.62 : clamp(0.72 / a, 0.42, 0.6), px = tall ? clamp(B.sx * 0.8, -0.42, 0.42) : B.sx * 0.1 - lerp(0.21, 0.3, smooth(1.8, 2.1, a)) * v * a * 1.32, p = carP(px, tall ? 1.55 : 1.52, tall ? -3.03 : -2.98, _btA), q = carP(px, tall ? 0.5 : 0.6, tall ? lerp(-2.12, B.sz, 0.35) : lerp(-2.1, B.sz, 0.12), _btB), w = lookAtYP(p, q); L.tp.copy(p); L.tf = Math.atan(v) * 360 / Math.PI; _btE.set(w.pitch - (tall ? Math.atan(0.3 * v) : 0.02), w.yaw, 0, 'YXZ'); L.tq.setFromEuler(_btE); carP(x, y, z, L.spot);
}
function bootLamp() {   // from updateDeacon: the small lamp under the lid borrows the one in the roof
  const D = DRIVE; carP(-0.02, 1.02, -1.86, D.lampIn.pos); D.lampIn.dir.set(Math.sin(D.yaw) * -0.5, -0.86, Math.cos(D.yaw) * -0.5); D.lampIn.level = smooth(0.12, 0.5, LID.a) * smooth(0.05, 0.6, LOOK.night ?? 0) * 0.9;
}
const _btA = new THREE.Vector3(), _btB = new THREE.Vector3(), _btE = new THREE.Euler(), _btM = new THREE.Matrix4(), _btN = new THREE.Matrix4(), _btX = new THREE.Vector3(), _btY = new THREE.Vector3(), _btZ = new THREE.Vector3();
function bootStep(dt) {   // from step(), before the closer look moves the camera
  const B = BOOT, L = LOOKC, D = DRIVE; if (B.on && !(L.on && L.id === 'trunk')) bootShut(true); if (!B.on && B.k <= 0) return;
  if (B.on) { B.t += dt; if (B.lit && B.t > 0.95) { B.lit = false; setFlash(true); } B.k = clamp((B.t - 0.22) / 1.05, 0, 1); bootAim(dt); if (B.t > 0.75 && !B.shown) { B.shown = true; $('boot').classList.add('on'); } if (B.no > 0 && (B.no -= dt) <= 0) B.key = ''; bootCard(); } else { B.shown = false; const far = !D.obj || D.on || D.act || ME.distanceToSquared(D.p) > 144; B.k = far ? 0 : Math.max(0, B.k - dt / 0.62); if (B.k <= 0) { LID.a = 0; if (!far) { bootSound('shut'); D.vy -= 0.12; D.vpt -= 0.05; D.awake = true; } } }
  for (const id of Object.keys(BOOTS)) { const on = B.on && id === B.sel && B.shown ? 1 : 0; B.up[id] = lerp(B.up[id] || 0, on, 1 - Math.exp(-dt * 9)); }
  const k = B.k; LID.a = LID.max * (B.on ? k * k * (3 - 2 * k) + 0.035 * Math.sin(k * Math.PI) * k : 1 - Math.pow(1 - k, 2.3));
}

// ---------------------------------------------------------------- what lies in there, drawn with the props of the townsfolk (from drawHero)
const BOOTLIE = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)), STAND = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)), _btC = new THREE.Color(0xb8481c);   // on its side, barrel to the right; and a shell on its brass
function bootDraw() {
  const T = GAME.trunk, by = LID.bed, up = (id) => (BOOT.up[id] || 0), put = (x, y, u, m, turn = 0) => _btM.copy(DRIVE.mb).multiply(_btN.makeRotationY(turn).setPosition(x, y, 2.65 - u)).multiply(m);
  const lie = (id, y, turn) => put(BOOTAT[id][0], by + y + 0.03 * up(id), BOOTAT[id][1], BOOTLIE, turn); if (T.gun) gunParts('gun', _gnW.copy(lie('gun', 0.0225, 0.03)), 0); if (T.rev) FOLK.prop('rev', lie('rev', 0.0205, -0.09)); if (T.flare) FOLK.prop('flareGun', lie('flare', 0.0205, 0.07)); if (T.blade) { FOLK.prop('blade', lie('blade', 0.0165, -0.035)); FOLK.prop('sheath', _btM); }
  for (const k of ['salt', 'iron', 'buck']) { const [x, u] = BOOTAT[k], h = by + 0.0375 + 0.014 * up(k); for (let i = 0; i < Math.min(25, T.n[k]); i++) { const c = 4 - (i / 5 | 0), r = i % 5; shellAt(put(x + (2 - r) * 0.0238, h + 0.0012 * ((i * 7) % 3), u + (c - 2) * 0.0238, STAND, i * 1.3), k); } }
  { const [x, u] = BOOTAT.cart; for (let i = 0; i < Math.min(50, T.n.rev); i++) { const c = 4 - (i / 10 | 0), r = i % 10; put(x + (4.5 - r) * 0.0122, by + 0.033 + 0.012 * up('cart'), u + (c - 2) * 0.0162, STAND, Math.PI); _btM.scale(_btX.set(0.5, -0.5, 0.5)); FOLK.prop('shellHead', _btM); } }
  { const [x, u] = BOOTAT.star; for (let i = 0; i < Math.min(9, T.n.flare); i++) { const c = 2 - (i / 3 | 0), r = i % 3; put(x + (1 - r) * 0.038, by + 0.05 + 0.014 * up('star'), u + (c - 1) * 0.038, STAND, i); _btM.scale(_btX.set(1.36, 1.36, 1.36)); FOLK.prop('shell', _btM, _btC); FOLK.prop('shellHead', _btM); } }
}

// ---------------------------------------------------------------- the words beside it, and every way to choose: a finger, the mouse, keys, a gamepad
function bootCard() {
  const B = BOOT, I = BOOTS[B.sel], A = GAME.arms, T = GAME.trunk, here = I.arm ? T[I.arm] : I.shell ? T.n[I.shell] : 0, me = I.arm ? (A.has[I.arm] ? 1 : 0) : I.shell ? A.n[I.shell] : 0, room = I.shell ? pocketRoom(I.shell) : 1, key = [B.sel, here, me, room, B.no > 0 ? B.said : ''].join('|'); if (key === B.key) return; B.key = key; const E = B.el;
  E.name.textContent = I.name; E.num.innerHTML = I.shell ? `<b>${me}</b> on you <i>\u00b7</i> <b>${here}</b> here` : I.arm ? (me ? { gun: 'On your back', rev: 'In your coat', flare: 'In your coat', blade: 'On your belt' }[I.arm] : 'In the trunk') : ''; E.say.textContent = B.no > 0 ? B.said : I.say; E.say.classList.toggle('no', B.no > 0);
  E.pocket.textContent = I.shell ? `Pockets: ${pocketed(I.shell)} of ${pocketMost(I.shell)}${SHELLS[I.shell] ? ' shells' : ''}` : ''; E.take.textContent = I.arm || I.shell ? 'Take' : 'Open it'; E.take.disabled = I.arm || I.shell ? !here || (I.shell && room <= 0) : false; E.put.disabled = !me; E.put.classList.toggle('gone', !I.arm && !I.shell);
}
function bootNear(cx, cy, far) {   // the thing under a finger or the mouse
  const w = innerWidth, h = innerHeight; let best = null, bd = 1; for (const id of bootList()) { carP(...bootAt(id), _btA); _btB.copy(_btA).project(camera); if (_btB.z > 1) continue; const px = (_btB.x * 0.5 + 0.5) * w, py = (0.5 - _btB.y * 0.5) * h, s = BOOTS[id].r / _btA.distanceTo(camera.position) / Math.tan(camera.fov * Math.PI / 360) * h / 2, d = Math.hypot((cx - px) / Math.max(far, s), (cy - py) / Math.max(far, Math.min(s, 0.09 * h + far * 0.4))); if (d < bd) { bd = d; best = id; } } return best;
}
function bootMark() {   // after the camera has moved: four corners round what is chosen
  const B = BOOT, el = B.el.mark; if (!el) return; const on = B.on && B.shown; if (on !== B.marked) { B.marked = on; el.style.opacity = on ? 1 : 0; } if (!on) return; const [x, y, z] = bootAt(B.sel), [w, d] = BOOTS[B.sel].box || [0.085, 0.085]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [i, j, k] of [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]]) { carP(x + i * w, y + (k ? BOOTS[B.sel].h ?? 0.03 : -0.02), z + j * d, _btB).project(camera); x0 = Math.min(x0, _btB.x); x1 = Math.max(x1, _btB.x); y0 = Math.min(y0, _btB.y); y1 = Math.max(y1, _btB.y); }
  const e = B.t > 0.95 ? 0.3 : 1, R = B.box || (B.box = [0, 0, 0, 0]), T = [(x0 * 0.5 + 0.5) * innerWidth, (0.5 - y1 * 0.5) * innerHeight, (x1 - x0) * 0.5 * innerWidth, (y1 - y0) * 0.5 * innerHeight]; { const m = 9, a = Math.max(m, T[0]), b = Math.min(innerWidth - m, T[0] + T[2]); T[0] = a; T[2] = Math.max(20, b - a); } for (let i = 0; i < 4; i++) R[i] = lerp(R[i], T[i], e); el.style.transform = `translate(${R[0].toFixed(1)}px,${R[1].toFixed(1)}px)`; el.style.width = R[2].toFixed(1) + 'px'; el.style.height = R[3].toFixed(1) + 'px';
}
function bootKeys(e) {
  const c = e.code; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault(); if (['KeyA', 'ArrowLeft'].includes(c)) bootGo(-1, 0); else if (['KeyD', 'ArrowRight'].includes(c)) bootGo(1, 0); else if (['KeyW', 'ArrowUp'].includes(c)) bootGo(0, 1); else if (['KeyS', 'ArrowDown'].includes(c)) bootGo(0, -1); else if (['KeyE', 'Enter', 'Space'].includes(c)) { if (LOOKC.t > 0.7) bootUse(); } else if (c === 'KeyQ' || c === 'KeyR') bootPut(); else if (!e.repeat && ['Escape', 'Backspace', 'KeyJ', 'KeyX', 'Tab'].includes(c)) bootShut(); return true;
}
function bootPad(hit, mx, my, dt) { const B = BOOT, far = Math.hypot(mx, my); if (hit(14)) bootGo(-1, 0); if (hit(15)) bootGo(1, 0); if (hit(12)) bootGo(0, 1); if (hit(13)) bootGo(0, -1); if (far > 0.55) { if ((B.rep = (B.rep || 0) - dt) <= 0) { B.rep = 0.32; if (Math.abs(mx) > Math.abs(my)) bootGo(Math.sign(mx), 0); else bootGo(0, -Math.sign(my)); } } else B.rep = 0; if (hit(0) || hit(2)) { if (LOOKC.t > 0.7) bootUse(); } if (hit(3)) bootPut(); if (hit(1) || hit(9)) bootShut(); }
function initBoot() {
  const E = BOOT.el, el = $('boot'), hitEl = $('bootHit'); for (const k of ['name', 'num', 'say', 'pocket', 'take', 'put', 'shut', 'prev', 'next']) E[k] = $('boot_' + k); E.mark = $('bootMark'); const on = (b, f) => b.addEventListener('click', (e) => { e.stopPropagation(); f(); b.blur(); }); on(E.take, () => bootTake()); on(E.put, () => bootPut()); on(E.shut, () => bootShut()); on(E.prev, () => bootNext(-1)); on(E.next, () => bootNext(1)); $('bootKeys').textContent = IS_TOUCH ? '' : 'Arrows choose  \u00b7  E takes  \u00b7  Q puts back  \u00b7  Esc shuts it';
  hitEl.addEventListener('pointerdown', (e) => { if (!BOOT.on || LOOKC.t < 0.9 || CAM.locked) return; e.preventDefault(); const id = bootNear(e.clientX, e.clientY, e.pointerType === 'mouse' ? 26 : 34); if (!id) return; if (e.button === 2) { bootPick(id); bootPut(); return; } if (id !== BOOT.sel) { bootPick(id); if (e.pointerType !== 'mouse') return; } bootUse(); });
  hitEl.addEventListener('pointermove', (e) => { if (!BOOT.on || !BOOT.shown || CAM.locked || e.pointerType !== 'mouse') return; const id = bootNear(e.clientX, e.clientY, 26); if (id) bootPick(id); }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  // with the mouse caught by the game: a push to one side is one thing further, as with the weapon wheel
  addEventListener('mousemove', (e) => { const B = BOOT; if (!B.on || !B.shown || !CAM.locked) return; B.mx += e.movementX; B.my += e.movementY; if (Math.abs(B.mx) > 70) { bootGo(Math.sign(B.mx), 0); B.mx = B.my = 0; } else if (Math.abs(B.my) > 70) { bootGo(0, -Math.sign(B.my)); B.mx = B.my = 0; } });
  addEventListener('mousedown', (e) => { if (!BOOT.on || !BOOT.shown || !CAM.locked) return; if (e.button === 0) bootUse(); else if (e.button === 2) bootPut(); }); addEventListener('wheel', (e) => { if (BOOT.on && BOOT.shown && Math.abs(e.deltaY) > 4) bootNext(Math.sign(e.deltaY)); }, { passive: true }); document.addEventListener('pointerlockchange', () => { if (BOOT.on && !document.pointerLockElement && BOOT.held) bootShut(); BOOT.held = !!document.pointerLockElement; });
  ACTIONS.push({ at: () => carP(0, 1.05, -2.78, _btZ), r: 1.45, label: 'Open the trunk', on: () => LID.a < 0.01 && bootMay(), run: bootOpen });
}

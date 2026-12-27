// =====================================================================================
// ROOK'S COUNTER — shells, flares and batteries over one counter, eight till nine. A page of the menu (08k_menu.js) with the shop window as its picture.
// Father Amos Rook knows more than he says. What he says stands above the goods; it is spoken when his voice is recorded.
// STOCK: what lies there. n: how many for that money. Pockets hold only so much (POCKET, 08l_trunk.js); the rest belongs in the trunk.
// =====================================================================================
const ROOK = { on: false, say: '', p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, cells: false };
const STOCK = [
  { id: 'salt', name: 'Rock salt, five shells', price: 4, n: 5, hint: 'Shotgun. Staggers the dead.', say: 'I fill those myself. Sundays. Old habit.' },
  { id: 'iron', name: 'Iron, five shells', price: 9, n: 5, hint: 'Shotgun. Puts the dead down.', say: 'Nails from a church floor, cut small. Don\u2019t ask which church.' },
  { id: 'buck', name: 'Buckshot, five shells', price: 3, n: 5, hint: 'Shotgun. The dead do not mind it.', say: 'For deer. I\u2019m writing down deer.' },
  { id: 'rev', name: '.38 Special, six', price: 5, n: 6, hint: 'For the revolver.', say: 'Six is what comes in the box. It\u2019s never the right number.' },
  { id: 'flare', name: 'Flares, two', price: 6, n: 2, hint: 'For the flare gun.', say: 'Point the red end at the sky. God can take a joke.' },
  { id: 'sack', name: 'Sack of salt', price: 5, n: 6, hint: 'Six lines on the ground. The dead do not cross one.', say: 'Doors first. Then windows. Then whatever you\u2019re still afraid of.' },
  { id: 'cells', name: 'Batteries', price: 3.5, n: 1, hint: 'One set, for the flashlight.', say: 'They all come back for batteries. The ones who come back.' },
];
const ROOKHI = ['You don\u2019t have to tell me what it\u2019s for.', 'Rope, nails, shells and salt. In that order, most weeks.', 'Mind the bell. It\u2019s older than the building.', 'This week you buy one bag of salt and get one bag of salt.'];
const rookOpen = () => isOnHours(STATE.hour, [8, 21]), rookHas = (g) => (g.id === 'cells' || g.id === 'sack' ? GAME.have[g.id] || 0 : GAME.arms.n[g.id]), rookRoom = (g) => (g.id === 'cells' ? 4 - rookHas(g) : g.id === 'sack' ? 12 - rookHas(g) : pocketRoom(g.id)) >= g.n;
function rookBuy(g) {
  if (!rookRoom(g)) ROOK.say = g.id === 'cells' ? 'Four is plenty. It gets light in the morning. Mostly.' : g.id === 'sack' ? 'That\u2019s a lot of doors. Use some first.' : 'You\u2019ll rattle. Put some in the car and come back.'; else if (!pay(priceOf(g.price))) ROOK.say = 'I took a vow of poverty once. I\u2019m not taking yours.'; else { if (g.id === 'cells') { GAME.have.cells = rookHas(g) + 1; ROOK.cells = true; } else if (g.id === 'sack') { GAME.have.sack = rookHas(g) + g.n; saltSound('sack', ME); } else GAME.arms.n[g.id] += g.n; ROOK.say = g.say; if (SHELLS[g.id] || g.id === 'rev' || g.id === 'flare') bootSound('shells', 4); ledgerStale(); } menuBuild();
}
const ROOKPAGES = [
  ['rook', () => 'Rook\u2019s counter', () => [{ k: 'html', html: `<div class="mRook"><p>\u201c${ROOK.say}\u201d</p><span>${cashText(GAME.cash)} on you</span></div>` },
    ...STOCK.map((g) => ({ k: 'act', label: g.name, get hint() { return `${g.hint} ${rookHas(g)} on you${rookRoom(g) ? '.' : ', and no room for more.'}`; }, right: () => cashText(priceOf(g.price)), off: () => GAME.cash + 1e-6 < priceOf(g.price) || !rookRoom(g), run: () => rookBuy(g) }))]],
  ['go', () => 'Leave'],
];
function rookEnter() {   // the bell over the door, a few minutes of his time
  const S = SHOPS.find((q) => q.s.room === 'hardware'); inTheDark(() => { passTime(0.08); HERO.locked = false; if (!menuMay()) return; ROOK.on = true; ROOK.say = GAME.law.rob > 0 && !GAME.tips.rob ? (GAME.tips.rob = 1, 'Somebody forced my door. Took salt, left the till. I decided I know who. I decided it\u2019s forgiven. Once.') : trustLevel() > 0 && !GAME.tips.rookOff ? (GAME.tips.rookOff = 1, 'People say you show up. Ten percent off. Don\u2019t thank me. I\u2019d have to charge you for it.') : trustLevel() < 0 && !GAME.tips.rookUp ? (GAME.tips.rookUp = 1, 'Prices went up. Not everybody\u2019s.') : !GAME.tips.rook ? 'You\u2019d be Gus\u2019s. You have his way of looking at a shelf.' : STATE.hour > 20.4 ? 'Be quick. I shut at nine, and I mean the bolt.' : ROOKHI[Math.floor(Math.random() * ROOKHI.length)]; GAME.tips.rook = 1; rookCam(S); menuOpen('rook'); syncUI(); }, 380);
}
function rookCam(S) {   // at the glass, looking at the counter with the till on it. On an upright phone the page covers the lower part of the picture
  const R = ROOK, F = S.F, x = S.s.doorX ?? 0, tall = camera.aspect < 1, a = F.P(x + (tall ? 2.5 : 1.9), 1.62, tall ? 1.9 : 2.2), b = F.P(x + (tall ? 2.9 : 0.9), tall ? -0.55 : 1.2, -4), w = lookAtYP(a, b); R.p.copy(camera.position); R.q.copy(camera.quaternion); R.fov = camera.fov; camera.position.copy(a); camera.rotation.set(w.pitch, w.yaw, 0, 'YXZ'); camera.fov = tall ? 56 : 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); MENU.fresh = 3;
}
function rookLeave() { const R = ROOK; if (!R.on) return; R.on = false; camera.position.copy(R.p); camera.quaternion.copy(R.q); camera.fov = R.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); HERO.snap = true; saveGame(); if (R.cells) { R.cells = false; setTimeout(() => tip('cells', 'Batteries', IS_TOUCH ? 'When the light goes out, tap the flashlight to change them.' : 'When the light goes out, F changes them.'), 900); } }

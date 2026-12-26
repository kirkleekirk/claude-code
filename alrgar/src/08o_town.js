// =====================================================================================
// TRUST — what the island thinks of him, and what people say when he says hello.
//   GAME.trust      0 to 100. A stranger starts at 30. trust(n) changes it, trustLevel() is -1 (they lock the door), 0, 1 (they nod), 2 (one of theirs)
//   priceOf(c)      what that makes of a price: a quarter more, or ten or twenty percent off (Rook, June, the gas station; machines do not care)
//   HELLO           E beside somebody in the street: he says good evening and gets an answer. With trust there are tips in it and warnings (stars, the water)
// =====================================================================================
const TRUSTWORDS = ['People have stopped looking at him', 'He is a stranger here', 'People have started to nod at him', 'The town counts him as one of theirs'];
function trustLevel() { const t = GAME.trust; return t < 18 ? -1 : t < 45 ? 0 : t < 70 ? 1 : 2; }
function trust(n, quiet = false) {
  const a = trustLevel(), was = GAME.trust; GAME.trust = clamp(was + n, 0, 100); const b = trustLevel(); if (GAME.trust === was) return; ledgerStale();
  if (b !== a) setTimeout(() => showToast(TRUSTWORDS[b + 1]), quiet ? 400 : 2600); else if (!quiet) setTimeout(() => showToast(n > 0 ? 'Word gets around. Trust went up' : 'Word gets around. Trust went down'), 2600);
}
function priceOf(c) { return Math.max(0.05, Math.round(c * [1.25, 1, 0.9, 0.8][trustLevel() + 1] * 20) / 20); }

// ---------------------------------------------------------------- good evening
const HELLO = { p: null, busy: 0, met: new WeakMap(), said: [], day: 0, up: 0, warned: -1e9 };
const VOICEOF = { lady: 'lady', mia: 'lady', student: 'lady', june: null, granny: 'gran', oldman: 'oldtimer', elder: 'oldtimer', tallman: null, kid: null, wade: null };
const SAID = {   // what they say: plain, tips (level 1 and up), cold (level -1), a warning when the law is looking, a warning about the water after dark
  man: { plain: ['S_MAN_01', 'S_MAN_02', 'S_MAN_03'], tip: ['S_MAN_05'], cold: ['S_MAN_06'], law: ['S_MAN_07'], sea: ['S_MAN_04'] },
  oldtimer: { plain: ['S_OLD_01', 'S_OLD_02'], tip: ['S_OLD_03', 'S_OLD_04'], cold: ['S_OLD_05'], law: ['S_OLD_06'], sea: ['S_OLD_04'] },
  lady: { plain: ['S_LADY_01', 'S_LADY_02', 'S_LADY_03'], tip: ['S_LADY_05', 'S_LADY_04'], cold: ['S_LADY_06'], law: ['S_LADY_07'], sea: ['S_LADY_04'] },
  gran: { plain: ['S_GRAN_01', 'S_GRAN_02'], tip: ['S_GRAN_02'], cold: ['S_GRAN_03'], law: ['S_GRAN_04'], sea: ['S_GRAN_02'] },
};
const voiceOf = (p) => (p.kind in VOICEOF ? VOICEOF[p.kind] : 'man');
function helloMay(p) { return p.active && !p.foe && !p.ghost && !p.kid && !p.jog && !p.drive && !p.cast && p.scale > 0.86 && !(p.flee > 0) && (p.path || ['idle', 'smoke', 'fish'].includes(p.mode)) && voiceOf(p) && HELLO.met.get(p) !== GAME.day; }
function helloFind() {   // somebody within reach, in front of him: looked for a few times a second
  const H = HELLO; H.p = null; if (TALK.L || HOLD.a || HERO.speed > 2.6 || STATE.indoor && !DINER.open || GUN.id || DROWN.near < 30 || LAW.mode === 'talk') return; const fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw); let best = 2.3;
  for (const p of PEOPLE.list) { const dx = p.pos.x - ME.x, dz = p.pos.z - ME.z; if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4 || Math.abs(p.pos.y + 1.6 - ME.y) > 0.8 || !helloMay(p)) continue; const d = Math.hypot(dx, dz); if (d < best && (dx * fx + dz * fz) / d > 0.45) { best = d; H.p = p; } }
}
function helloPick(v) {
  const L = trustLevel(), S = SAID[v], h = STATE.hour, H = HELLO, fresh = (l) => l.filter((id) => !H.said.includes(id)), now = U.time.value; let from = L < 0 ? S.cold : S.plain; if (L < 0) return from[0];
  if (Math.floor(GAME.law.heat) >= 1 && LAW.on && now - H.warned > 90) { H.warned = now; return S.law[0]; }
  if (L > 0 && (h > 18 || h < 4) && Math.random() < 0.35 && fresh(S.sea).length) from = fresh(S.sea); else if (L > 0 && Math.random() < 0.55 && fresh(S.tip).length) from = fresh(S.tip); else if (fresh(S.plain).length) from = fresh(S.plain);
  const id = from[Math.floor(Math.random() * from.length)]; H.said.push(id); if (H.said.length > 9) H.said.shift(); return id;
}
function helloSay() {
  const H = HELLO, p = H.p, v = p && voiceOf(p); if (!p || !v) return; const h = STATE.hour, L = trustLevel(), id = helloPick(v); H.met.set(p, GAME.day); if (H.day !== GAME.day) { H.day = GAME.day; H.up = 0; }
  p.meet = 9; talk([h > 4 && h < 11.5 ? 'S_WADE_01' : h > 16.5 || h <= 4 ? 'S_WADE_02' : 'S_WADE_03', 0.15, id, 0.4], { at: { [v]: () => mouthOf(p) }, end: () => { p.meet = 0.6; if (L >= 0 && H.up < 4) { H.up++; trust(0.7, true); } } });
}
const _mthA = new THREE.Vector3();
function mouthOf(p) { return _mthA.set(p.pos.x, p.pos.y + 1.55 * p.scale * (p.kscale || 1) - (p.mode === 'sit' ? 0.5 : 0), p.pos.z); }
function meetTurn(p, dt) {   // somebody who is being talked to: he stands, turns to Wade with steps, and looks at him. From updatePeople, for everyone with p.meet
  p.meet -= dt; const to = Math.atan2(ME.x - p.pos.x, ME.z - p.pos.z); if (p.path) { p.wait = Math.max(p.wait, 0.5); return to; } p.look = lerp(p.look || 0, p.meet > 0.3 ? clamp(wrapA(to - p.yaw), -1.05, 1.05) : 0, 1 - Math.exp(-dt * 5)); return null;
}
function buildHello() { ACTIONS.push({ at: () => (HELLO.p ? _mthB.set(HELLO.p.pos.x, ME.y, HELLO.p.pos.z) : null), r: 2.6, label: 'Say hello', on: () => !!HELLO.p, run: helloSay, later: () => 1.1 }); }
const _mthB = new THREE.Vector3();
function townStep(dt) { const H = HELLO; if ((H.busy -= dt) <= 0) { H.busy = 0.22; helloFind(); } }

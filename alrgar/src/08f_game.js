// =====================================================================================
// GAME — what has happened so far, and keeping it: the day, the pages of the Ledger, what Wade carries, and the save.
// It saves by itself when something is written down, when the page is put away and every two minutes; by hand: go to bed.
// =====================================================================================
const newGame = () => ({ day: 0, n: 0, seen: {}, read: -1, zones: {}, took: {}, have: { torch: 1, smokes: 11, lighter: 1, keys: 1, cells: 1, sack: 3 }, cash: 43, nerve: 100, health: 100, cell: 1, tips: {}, arms: newArms(), trunk: newTrunk(), law: newLaw(), trust: 30, folk: {}, salted: {}, lamp: 0, story: newStory() });   // seen[id] = [day, hour, which page it was]
const GAME = newGame();
const SAVE = { key: 'alrgar.save', v: 1, on: !TEST_MODE || QS.get('save') === '1', next: 120, look: 0, at: 0, found: null, placed: false, up: [] };   // up[n] makes a save of version n into one of version n + 1
const DAY0 = Date.UTC(1996, 9, 12), DAYNAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHNAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dateLine(day, short) { const d = new Date(DAY0 + day * 864e5), w = DAYNAMES[d.getUTCDay()], m = MONTHNAMES[d.getUTCMonth()]; return short ? `${w.slice(0, 3)}. ${m.slice(0, 3)} ${d.getUTCDate()}` : `${w}, ${m} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; }
function passTime(hours, quick = false) { const t = STATE.hour + hours; if (!quick) { GAME.law.heat = Math.max(0, GAME.law.heat - hours * 0.5); LAW.calls.length = 0; } GAME.day += Math.floor(t / 24); STATE.hour = ((t % 24) + 24) % 24; }

// ---------------------------------------------------------------- writing it down, and reading it back
function saveGame(kind = 'auto') {
  if (!SAVE.on || TITLE.on || GONE.on) return false; SAVE.next = 120; if (STORY.on && kind !== 'check') return false;   // in a mission only its checkpoints count
  SAVE.at = performance.now();
  try { const s = JSON.stringify({ v: SAVE.v, t: Date.now(), kind, game: GAME, place: { ...placeNow(), run: STATE.clockRun } }); if (kind !== 'auto') { const old = localStorage.getItem(SAVE.key); if (old) localStorage.setItem(SAVE.key + '.before', old); } localStorage.setItem(SAVE.key, s); return true; } catch (e) { return false; }   // private windows may not keep anything: the game goes on without
}
function readSave(key) {
  try {
    let d = JSON.parse(localStorage.getItem(key) || 'null'); if (!d || typeof d.v !== 'number' || !d.game || typeof d.game !== 'object') return null; if (d.v > SAVE.v) return null;
    while (d.v < SAVE.v) { d = SAVE.up[d.v](d); d.v++; } const g = d.game, N = newGame(), had = !!g.trunk; for (const k of Object.keys(N)) if (typeof g[k] !== typeof N[k] || g[k] === null) g[k] = N[k];
    for (const [id, s] of Object.entries(g.seen)) if (!Array.isArray(s) || s.length < 3 || !s.every(Number.isFinite)) delete g.seen[id]; g.law = readLaw(g.law); g.story = readStory(g.story); g.trust = Number.isFinite(g.trust) ? clamp(g.trust, 0, 100) : 30; for (const [k, v] of Object.entries(g.folk)) if (!Number.isFinite(v)) delete g.folk[k]; g.arms = readArms(g.arms); g.trunk = readTrunk(d.v && had ? g.trunk : null, g.arms); g.nerve = clamp(g.nerve, 0, 100); g.health = clamp(g.health, 1, 100); g.cell = clamp(g.cell, 0, 1); if (!Number.isFinite(g.have.cells)) g.have.cells = 1; return d;
  } catch (e) { return null; }
}
function findSave() { return SAVE.on ? readSave(SAVE.key) || readSave(SAVE.key + '.before') : null; }
function takeSave(d) { for (const k of Object.keys(GAME)) if (d.game[k] !== undefined) GAME[k] = d.game[k]; gunGone(); takenAway(); ledgerStale(); if (d.place) { if (!SAVE.placed) placeTo(d.place); if (d.place.run !== undefined) STATE.clockRun = !!d.place.run; } }
function dropSave() { try { localStorage.removeItem(SAVE.key); localStorage.removeItem(SAVE.key + '.before'); } catch (e) { } Object.assign(GAME, newGame()); gunGone(); takenAway(); ledgerStale(); }
function gameStep(dt) { if (TITLE.on) return; debugStep(); if ((SAVE.look -= dt) < 0) { SAVE.look = 0.7; placesSeen(); } if ((SAVE.next -= dt) < 0 && !DRIVE.act && !LOOKC.on && !HERO.locked) saveGame(); }
if (SAVE.on) { const put = () => { if (performance.now() - SAVE.at > 500) saveGame(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) put(); }); addEventListener('pagehide', put); }

// the first screen: go on, or begin again. Beginning again asks once more, on the same button
function saveButtons() {
  const go = $('enter'), again = $('again'), roam = $('roam'), fresh = () => { go.textContent = 'Begin'; $('savedAt').classList.add('hidden'); again.classList.add('hidden'); roam.classList.remove('hidden'); GAME.story.at = 0; roam.onclick = () => { GAME.story.at = -1; go.click(); }; }, d = SAVE.found = findSave(); if (!d) return fresh(); go.textContent = 'Continue'; const n = Object.keys(d.game.seen).length;
  const el = $('savedAt'); el.textContent = `${dateLine(d.game.day, true)}, ${fmtHour(d.place?.hour ?? 17.6)}  ·  ${n} page${n === 1 ? '' : 's'} in the Ledger`; el.classList.remove('hidden'); again.classList.remove('hidden');
  const yet = !(d.game.story && (d.game.story.at >= 0 || d.game.story.done > 0)), word = yet ? 'Begin the story' : 'Start over'; again.textContent = word;   // a save from before there was a story to begin
  let sure = 0; again.onclick = () => { if (!sure) { again.textContent = 'Really? The Ledger will be empty.'; again.classList.add('sure'); sure = setTimeout(() => { sure = 0; again.textContent = word; again.classList.remove('sure'); }, 5000); return; } clearTimeout(sure); dropSave(); SAVE.found = null; fresh(); if (yet) go.click(); };
}

// ---------------------------------------------------------------- a bed: the way to the next morning, or to the night
function inTheDark(then, ms = 1300) {   /* ms may be a function: dark until it says yes */ const H = HERO; if (H.locked) return false; H.locked = true; const el = $('dark'); el.classList.add('on'); setTimeout(() => { then(); LIGHTS.timer = 0; const mine = H.locked, up = () => { el.classList.remove('on'); if (mine && !STORY.scene) H.locked = false; }; if (typeof ms === 'number') setTimeout(up, ms); else { const look = setInterval(() => { if (ms()) { clearInterval(look); up(); } }, 150); } }, 800); return true; }
const bedTime = () => { const h = STATE.hour; return h >= 6 && h < 17 ? [18 - h, 'Sleep till dark'] : [(31 - h) % 24, 'Sleep till morning']; };
function sleepHere() { const [h] = bedTime(); inTheDark(() => { passTime(h); GAME.nerve = GAME.health = 100; if (h > 6) STATE.rain = [0.15, 0.55, 0.05, 0.35, 0.7, 0.25][GAME.day % 6]; syncUI(); saveGame('bed'); showToast(`${fmtHour(STATE.hour)}  ·  saved`); }); }
function buildBeds() { for (const at of [MOTEL.R9.F.P(0.05, 0.6, -3.1), CABIN.F.P(-1.2, 0.6, -2.9)]) ACTIONS.push({ at, r: 1.25, label: () => bedTime()[1], on: () => !STORY.on, run: sleepHere, later: () => 0.7 }); }

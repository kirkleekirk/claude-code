// Shared mutable game state. Systems register themselves here so modules can talk
// without circular-import gymnastics.
export const ARENA = 43;        // player can roam |x|,|z| <= ARENA
export const WORLD = 62;        // ground half-size

export const QUALITY = {
  low:    { maxPR: 1.0,  minPR: 0.6, shadows: false, shadowSize: 1024, spotShadow: false, bloom: false, msaa: 0, fireLights: false, rain: 260, parts: 0.55, post: false },
  medium: { maxPR: 1.35, minPR: 0.65, shadows: true,  shadowSize: 1024, spotShadow: false, bloom: true,  msaa: 0, fireLights: true,  rain: 520, parts: 0.8,  post: true },
  high:   { maxPR: 1.75, minPR: 0.75, shadows: true,  shadowSize: 2048, spotShadow: true,  bloom: true,  msaa: 4, fireLights: true,  rain: 900, parts: 1.0,  post: true },
};

export const G = {
  // rendering
  renderer: null, scene: null, camera: null, post: null, q: QUALITY.medium, qName: 'medium',
  // timing
  time: 0, dt: 0, timeScale: 1, slowmo: 0, hitstop: 0,
  // flow: boot | menu | play | levelup | paused | over
  mode: 'boot',
  // systems (assigned at init)
  world: null, player: null, zombies: null, fx: null, combat: null, pickups: null,
  waves: null, weapons: null, ui: null, audio: null, input: null, save: null,
  // run stats
  run: null,
  // camera control
  cam: { x: 0, z: 0, shake: 0, zoom: 1, kick: 0, menuT: 0 },
  // settings mirror (filled from save)
  settings: { quality: 'auto', music: true, sfx: true, vibe: true, nums: true, fps: false },
};

export function newRun(heroId) {
  return {
    heroId, wave: 0, kills: 0, time: 0, level: 1, xp: 0, xpNext: 6,
    bossesKilled: 0, damageDealt: 0, combo: 0, comboT: 0, bestCombo: 0,
    pendingLevels: 0, pendingCrates: 0, rerolls: 0, free: 0, lvlTurn: 0,
    // special cards: the deck brought into this run and their levels; extra rarity luck; gear bonus
    deck: [], deckLv: {}, luck: 0, gearBonus: 0,
    // gears from bounties; the lowest rarity of stat cards (Loaded Dice)
    gearExtra: 0, minRarity: 0,
    // the survivor's record wave when the run began (new-best gear bonus); gears already announced
    rec: null, gearsSeen: 0,
  };
}

// Game-time scheduler: callbacks respect pause, slow motion and the level-up freeze.
export const timers = [];
export function later(delay, fn) { timers.push({ t: delay, fn }); }
export function runTimers(dt) {
  for (let i = 0; i < timers.length; i++) {
    const tm = timers[i];
    tm.t -= dt;
    if (tm.t <= 0) { timers.splice(i--, 1); tm.fn(); }
  }
}

export function vibrate(pattern) {
  if (!G.settings.vibe) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate && navigator.vibrate(pattern); } catch (e) { /* ignore */ }
}

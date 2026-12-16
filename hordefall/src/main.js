// Hordefall: boot, render loop, camera, game flow (menu -> run -> level-ups -> death).
import * as THREE from 'three';
import { G, QUALITY, newRun, vibrate, timers, runTimers } from './state.js';
import { buildWorld, disposeWorld } from './world.js';
import { MAP, mapOf, mapRec } from './maps.js';
import { createFX } from './fx.js';
import { createZombies } from './zombies.js';
import { createCombat } from './combat.js';
import { createPlayer, xpFor } from './player.js';
import { createWeapons } from './weapons.js';
import { createPickups } from './pickups.js';
import { createWaves } from './waves.js';
import { rollCards, rollSet, deckLeft, SET_INFO } from './cards.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';
import { createPost } from './post.js';
import { createSave } from './save.js';
import { HEROES, gearPayout } from './data.js';
import { SPECIALS, SPECIAL } from './specials.js';
import { STRAIN_WAVE, MUTATE_WAVE } from './strains.js';
import * as meta from './meta.js';
import { buildBoss, buildHive, buildJuggernaut, buildDrone, buildTurret, buildCrate } from './models.js';
import { clamp, damp } from './util.js';

const params = new URLSearchParams(location.search);
const PITCH = THREE.MathUtils.degToRad(54);
const SIN_P = Math.sin(PITCH), COS_P = Math.cos(PITCH);
const HERO_SPOT = { x: 8.2, z: 8.0 };
const ZERO = { x: 0, z: 0 };
const LDIR = new THREE.Vector3(14, -34, 20).normalize();
const LR = new THREE.Vector3().crossVectors(LDIR, new THREE.Vector3(0, 1, 0)).normalize();
const LU = new THREE.Vector3().crossVectors(LR, LDIR).normalize();
const _f = new THREE.Vector3(), _look = new THREE.Vector3();

let renderer, scene, camera;
let heroIdx = 0, viewD = 30, focusBias = 0, menuT = 0, dyingT = 0, curPR = 1, lastT = 0;
let needsRender = true;
let frameAcc = 0, frameN = 0, fastWin = 0, slowWin = 0, autoDowngraded = false, fpsT = 0, fpsN = 0;
let W = 1, H = 1;

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const $ = (id) => document.getElementById(id);

function resolveQuality() {
  const forced = params.get('q');
  if (forced && QUALITY[forced]) return forced;
  const s = G.settings.quality;
  if (s !== 'auto' && QUALITY[s]) return s;
  const ua = navigator.userAgent;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (!mobile) return 'high';
  if (mem <= 3 || cores <= 4) return 'low';
  return 'medium';
}

// ------------------------------------------------------------------ boot ----
async function boot() {
  const store = createSave();
  G.store = store; G.save = store.data; G.settings = store.data.settings;
  // the Black Market's stock: filled on first boot, and seeded with an older save's deals
  { const sh = G.save.shop, fill = sh.fresh || !sh.stock.length; delete sh.fresh; if (fill) { meta.rollShop(sh.stock); store.write(); } }
  const bootUI = (f, m) => { $('bootFill').style.width = Math.round(f * 100) + '%'; if (m) $('bootMsg').textContent = m; };
  bootUI(0.05, 'Waking the dead...');
  try { await Promise.race([document.fonts.load('20px "Bebas Neue"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fonts are optional */ }
  await nextFrame();

  G.qName = resolveQuality(); G.q = QUALITY[G.qName];
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false });
  } catch (e) {
    bootUI(0, 'Hordefall needs WebGL 2, which this browser does not provide. On Android, update Chrome and Android System WebView from the Play Store.');
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = G.q.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x05080b, 1);
  renderer.info.autoReset = false;
  $('gl').appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); bootUI(0, 'Graphics reset, reloading...'); $('boot').classList.remove('done', 'hidden'); setTimeout(() => location.reload(), 600); });
  G.renderer = renderer;

  scene = new THREE.Scene(); G.scene = scene;
  camera = new THREE.PerspectiveCamera(44, 1, 0.5, 160); G.camera = camera;
  scene.add(camera);

  bootUI(0.12, 'Spilling blood...');
  await nextFrame();
  G.fx = createFX(scene);
  // the map: ?map= for testing, else the one picked last time
  G.mapId = MAP[params.get('map')] ? params.get('map') : MAP[G.save.map] ? G.save.map : 'city';
  bootUI(0.25, G.mapId === 'frost' ? 'Freezing the outpost...' : 'Burning the city...');
  await nextFrame();
  G.world = buildWorld(scene, G.mapId);
  bootUI(0.6, 'Raising the horde...');
  await nextFrame();
  G.zombies = createZombies(scene);
  G.combat = createCombat(scene);
  G.pickups = createPickups(scene);
  G.weapons = createWeapons(scene);
  G.waves = createWaves();
  G.audio = createAudio();
  G.audio.setWeather(G.world.weather);
  G.post = createPost(renderer, scene, camera);
  G.input = createInput({ onAbility: () => handlers.ability(), onAbilityUp: () => handlers.abilityUp(), onPause: () => handlers.togglePause() });
  G.ui = createUI(handlers);

  const want = params.get('hero') || G.save.hero;
  heroIdx = Math.max(0, HEROES.findIndex((d) => d.id === want));
  makePlayer(HEROES[heroIdx], HERO_SPOT.x, HERO_SPOT.z);

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  resize();
  G.post.build();
  resize();

  bootUI(0.8, 'Compiling shaders...');
  await nextFrame();
  warmup();
  bootUI(1, '');
  await nextFrame();

  toMenu(true);
  const unlock = () => { if (G.audio) G.audio.unlock(); };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
  // Backgrounding pauses the run and silences audio. The Android shell also calls these directly
  // from onPause / onResume, since WebView does not always fire visibilitychange.
  const appPause = () => { if (G.mode === 'play') handlers.pause(); G.audio.suspend(); };
  const appResume = () => { G.audio.resume(); lastT = performance.now(); needsRender = true; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) appPause(); else appResume(); });
  window.hordefallAppPause = appPause;
  window.hordefallAppResume = appResume;
  window.hordefallBack = back;
  window.__hf = G;
  if (params.has('debug')) {
    window.__sim = simulate;
    // every signature card at max and every special card at level 3, to test effects together.
    // only: a list of special card ids to give instead of all of them
    window.__give = (only) => {
      const p = G.player;
      if (!only) for (const c of p.heroCards) while ((p.cards[c.id] || 0) < c.max) { c.apply(p); p.cards[c.id] = (p.cards[c.id] || 0) + 1; }
      for (const c of SPECIALS) {
        if (only ? !only.includes(c.id) : c.id === 'windfall' || c.id === 'headstart') continue;
        if (p.specials[c.id] || (c.hero && c.hero !== p.def.id) || (c.kit && !G.weapons.canAdd())) continue;
        c.apply(p, c.vals[2], G.run); p.specials[c.id] = 3;
      }
      G.ui.updateSlots();
    };
    window.__roll = (opts) => rollCards(G.player, 3, opts || {});
    window.__SPECIAL = SPECIAL;
    // start a fresh run as a survivor (tests)
    window.__restart = (heroId) => { const i = HEROES.findIndex((x) => x.id === heroId); if (i >= 0) heroIdx = i; startRun(); };
    window.__cards = () => openPrepare(false);
  }
  lastT = performance.now();
  requestAnimationFrame(loop);
  G.ui.bootDone();
  if (params.has('autoplay')) handlers.play();
}

// Draw every kind of object once behind the boot screen so no shader compiles mid-fight.
function warmup() {
  const extra = [buildBoss().root, buildHive().root, buildJuggernaut().root, buildDrone().root, buildTurret().root, buildCrate()];
  extra.forEach((o, i) => { o.position.set(HERO_SPOT.x + (i - 1.5) * 1.5, 0, HERO_SPOT.z - 2); scene.add(o); });
  ['health', 'magnet', 'nuke'].forEach((t, i) => G.pickups.drop(t, HERO_SPOT.x - 3 + i * 1.5, HERO_SPOT.z - 3.5));
  G.zombies.spawn('walker', HERO_SPOT.x - 2, HERO_SPOT.z - 1, { rise: false });
  G.fx.explosion(HERO_SPOT.x, HERO_SPOT.z - 3, 2);
  G.fx.zap(HERO_SPOT.x, 1, HERO_SPOT.z, HERO_SPOT.x + 2, 1, HERO_SPOT.z - 2);
  G.fx.tracer(HERO_SPOT.x, 1.2, HERO_SPOT.z, 0, -1, 2, 0.1, 4, 3, 1);
  G.fx.ring(HERO_SPOT.x, HERO_SPOT.z, 0.5, 3, 0.5);
  menuCamera(0);
  G.fx.update(0.016); G.zombies.update(0.016);
  try { renderer.compile(scene, camera); } catch (e) { /* not fatal */ }
  G.post.render(0.016);
  for (const o of extra) scene.remove(o);
  G.pickups.clear(); G.zombies.clear(); G.fx.clear();
}

// ---------------------------------------------------------------- sizing ----
function resize() {
  W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const maxPR = Math.min(G.q.maxPR, window.devicePixelRatio || 1);
  curPR = clamp(curPR > 0.1 ? curPR : maxPR, Math.min(G.q.minPR, maxPR), maxPR);
  if (!resize.done) { curPR = maxPR; resize.done = true; }
  if (params.get('pr')) curPR = parseFloat(params.get('pr'));
  renderer.setPixelRatio(curPR);
  renderer.setSize(W, H, false);
  G.post.setSize(W, H);
  G.fx.resize(W, H);
  // keep the same play area visible in portrait and landscape
  const a = camera.aspect, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfW = a < 1 ? 6.9 : 12, halfH = a < 1 ? 11 : 8.2;
  viewD = clamp(Math.max(halfW / (t * a), halfH / t), 16, 50);
  focusBias = a < 1 ? 1.2 : 0.3;
  needsRender = true;
}
function setPR(pr) {
  curPR = pr;
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false); G.post.setSize(W, H);
}
function updateDynRes(rawDt) {
  frameAcc += rawDt; frameN++;
  if (frameAcc < 1) return;
  const avg = frameAcc / frameN; frameAcc = 0; frameN = 0;
  const maxPR = Math.min(G.q.maxPR, window.devicePixelRatio || 1), minPR = Math.min(G.q.minPR, maxPR);
  if (params.get('pr')) return;
  if (avg > 1 / 47 && curPR > minPR + 0.01) { setPR(Math.max(minPR, curPR - 0.12)); fastWin = 0; }
  else if (avg < 1 / 57) { if (++fastWin >= 3 && curPR < maxPR - 0.01) { setPR(Math.min(maxPR, curPR + 0.06)); fastWin = 0; } }
  else fastWin = 0;
  if (G.settings.quality === 'auto' && !params.get('q') && !autoDowngraded && avg > 1 / 36 && curPR <= minPR + 0.01) {
    if (++slowWin >= 4) { autoDowngraded = true; const order = ['low', 'medium', 'high']; const i = order.indexOf(G.qName); if (i > 0) applyQuality(order[i - 1]); }
  } else slowWin = 0;
}
function applyQuality(name) {
  G.qName = name; G.q = QUALITY[name];
  const q = G.q, Wd = G.world;
  renderer.shadowMap.enabled = q.shadows;
  Wd.moon.castShadow = q.shadows;
  if (Wd.moon.shadow.mapSize.x !== q.shadowSize) {
    Wd.moon.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    if (Wd.moon.shadow.map) { Wd.moon.shadow.map.dispose(); Wd.moon.shadow.map = null; }
  }
  if (G.player) G.player.spot.castShadow = q.spotShadow;
  for (const f of Wd.fires) if (f.light) f.light.visible = q.fireLights;
  if (Wd.setRain) Wd.setRain(q.rain);
  resize.done = false; resize();
  G.post.build(); G.post.setSize(W, H);
  needsRender = true;
}

// ---------------------------------------------------------------- camera ----
function gameCamera(rawDt) {
  const p = G.player, C = G.cam;
  C.x = damp(C.x, p.x + p.vx * 0.2, 5, rawDt);
  C.z = damp(C.z, p.z + p.vz * 0.2, 5, rawDt);
  C.shake = Math.max(0, C.shake - rawDt * 2.4);
  const zoomT = G.mode === 'dying' || G.mode === 'over' ? 0.62 : (G.camZoom || 1);
  C.zoom = damp(C.zoom, zoomT, G.mode === 'play' ? 2.2 : 1.4, rawDt);
  const D = viewD * C.zoom;
  const s = C.shake * C.shake * 0.55, tt = performance.now() * 0.001;
  const sx = (Math.sin(tt * 37.3) + Math.sin(tt * 61.7) * 0.5) * s;
  const sz = (Math.sin(tt * 43.1 + 1.3) + Math.sin(tt * 71.9) * 0.5) * s;
  camera.position.set(C.x + sx, D * SIN_P + sz * 0.3, C.z + D * COS_P + sz);
  _look.set(C.x + sx * 0.5, 0.6, C.z - focusBias * C.zoom + sz * 0.5);
  camera.lookAt(_look);
  scene.fog.density = 0.44 / D * G.world.fogK * (1 + G.world.gust * 0.6);
}
function menuCamera(t) {
  const portrait = camera.aspect < 1;
  const a = 2.35 + Math.sin(t * 0.11) * 0.5;
  const r = portrait ? 9.0 : 6.6;
  camera.position.set(HERO_SPOT.x + Math.sin(a) * r, 2.6 + Math.sin(t * 0.07) * 0.25, HERO_SPOT.z + Math.cos(a) * r);
  // landscape: aim to the survivor's side so they stand left of the centred menu
  const side = portrait ? 0 : Math.min(3, 0.9 * camera.aspect);
  camera.lookAt(HERO_SPOT.x + Math.cos(a) * side, portrait ? 0.55 : 1.05, HERO_SPOT.z - Math.sin(a) * side);
  scene.fog.density = 0.032 * G.world.fogK;
  return a;
}
function shadowFocus(x, z) {
  const moon = G.world.moon, texel = 52 / G.q.shadowSize;
  _f.set(x, 0, z - 4);
  const r = Math.round(_f.dot(LR) / texel) * texel, u = Math.round(_f.dot(LU) / texel) * texel, l = _f.dot(LDIR);
  _f.copy(LR).multiplyScalar(r).addScaledVector(LU, u).addScaledVector(LDIR, l);
  moon.target.position.copy(_f); moon.target.updateMatrixWorld();
  moon.position.copy(_f).addScaledVector(LDIR, -42);
}

// ------------------------------------------------------------------ flow ----
function makePlayer(def, x, z) {
  if (G.player) G.player.dispose();
  G.player = createPlayer(scene, def, { perks: G.save.perks, tree: G.save.trees[def.id] });
  G.player.x = x; G.player.z = z;
}
function resetWorldState() {
  G.zombies.clear(); G.combat.clear(); G.pickups.clear(); G.weapons.clear(); G.fx.clear();
  timers.length = 0;
  G.slowmo = 0; G.hitstop = 0; G.cam.shake = 0;
}
function toMenu(first) {
  resetWorldState();
  G.run = null; G.waves.state = 'idle';
  makePlayer(HEROES[heroIdx], HERO_SPOT.x, HERO_SPOT.z);
  G.mode = 'menu'; menuT = 0;
  G.ui.closeAllModals(); G.ui.hide('hud'); G.ui.show('menu'); G.ui.renderMenu(heroIdx);
  G.post.desat = 0; G.post.low = 0;
  G.audio.setIntensity(0); G.audio.flame(false);
  G.input.reset();
  if (!first) needsRender = true;
}
// Switch the arena from the menu: the old world is disposed and the new one built behind the
// loading screen, then its shaders are compiled so the first frames do not hitch.
let switching = false;
async function switchMap(id) {
  if (!MAP[id] || id === G.mapId || switching || G.mode !== 'menu') return;
  switching = true;
  G.save.map = id; G.store.write();
  const boot = $('boot');
  boot.classList.remove('done', 'hidden');
  G.ui.boot(0.35, id === 'frost' ? 'Into the whiteout...' : 'Back to the city...');
  await nextFrame(); await nextFrame();
  disposeWorld(G.world);
  G.mapId = id;
  G.world = buildWorld(scene, id);
  G.audio.setWeather(G.world.weather);
  G.ui.boot(0.85, 'Compiling shaders...');
  await nextFrame();
  menuCamera(menuT);
  try { renderer.compile(scene, camera); } catch (e) { /* not fatal */ }
  G.ui.boot(1, '');
  G.ui.renderMenu(heroIdx);
  needsRender = true;
  G.ui.bootDone();
  switching = false;
}

function startRun() {
  const def = HEROES[heroIdx];
  if (!G.save.unlocked.includes(def.id) && !params.has('debug')) return;
  G.save.hero = def.id; G.store.write();
  resetWorldState();
  const run = G.run = newRun(def.id);
  const M = mapOf(G.mapId);
  run.map = M.id; run.gearMul = M.gears; run.xpMul = M.xp;
  run.rec = mapRec(G.save, M.id).heroRec[def.id] || 0;  // waves past this pay the new-best bonus
  run.rerolls = 1 + (G.save.perks.luck || 0);
  run.deck = G.save.deck.slice();
  for (const id of run.deck) run.deckLv[id] = G.save.cards[id] || 1;
  makePlayer(def, 0, 0);
  if (G.player.veteran) { run.rerolls++; run.level = 2; run.pendingLevels = 1; run.xpNext = xpFor(2); }
  // START cards from the deck: kits fill the weapon slots, Head Start hands out level-ups
  for (const id of run.deck) {
    const c = SPECIAL[id];
    if (!c || !c.start || (c.hero && c.hero !== def.id) || (c.kit && !G.weapons.canAdd())) continue;
    const lv = run.deckLv[id] || 1;
    c.apply(G.player, c.vals[lv - 1], run);
    G.player.specials[id] = lv;
  }
  if (params.has('god')) G.player.st.armor = 0.75;
  Object.assign(G.cam, { x: 0, z: 0, zoom: 1.35, shake: 0 });
  G.input.reset();
  G.ui.startRun(def);
  G.post.desat = 0; G.post.low = 0;
  G.mode = 'play';
  G.waves.onPrepare = () => openPrepare(false);
  vibrate(20);
  openPrepare(true);
}
// the first wave starts once the opening draft is done
function beginWaves() {
  G.waves.start();
  const w0 = parseInt(params.get('wave'), 10);
  if (w0 > 1) { G.waves.wave = w0 - 1; G.waves.next(); }
}
function startDying() {
  G.mode = 'dying'; dyingT = 0;
  G.audio.setIntensity(0); G.audio.flame(false);
  G.ui.clearBanners();
}
function endRun(abandoned) {
  const r = G.run, s = G.save;
  const pay = gearPayout(r);
  s.gears += pay.total; s.runs = (s.runs || 0) + 1; s.totalKills = (s.totalKills || 0) + r.kills;
  meta.newStock();
  const rec = mapRec(s, r.map), b = rec.best;  // records are kept per map
  const record = r.wave > b.wave || (r.wave === b.wave && r.kills > b.kills);
  if (record) Object.assign(b, { wave: r.wave, kills: r.kills, time: Math.floor(r.time), level: r.level });
  const hb = rec.heroBest[r.heroId] || 0; if (r.wave > hb) rec.heroBest[r.heroId] = r.wave;
  if (r.wave > (rec.heroRec[r.heroId] || 0)) rec.heroRec[r.heroId] = r.wave;
  G.store.write();
  G.mode = 'over';
  $('over').querySelector('h2').textContent = abandoned ? 'RUN OVER' : 'YOU DIED';
  G.ui.showGameOver({ wave: r.wave, kills: r.kills, time: r.time, level: r.level, bosses: r.bossesKilled, combo: r.bestCombo, pay, gearBonus: r.gearBonus, gearExtra: r.gearExtra, record, map: r.map });
}

// ------------------------------------------------------- prepare phase ----
// Cards are dealt between waves (and once before wave 1) in sets of ONE kind. Each level gained
// during the wave is one set: the wave's first is an ARSENAL pick (on Black Market waves a deck
// pick comes first), the rest take turns as ABILITY and TRAINING sets. Supply crates add a set
// each. The Strain is chosen before wave 4 and mutates before wave 7. Each phase comes with two
// free refreshes.
const marketWave = (w) => w === 3 || w === 7 || (w >= 9 && w % 2 === 1);
const FREE_REFRESH = 2;
let phase = null, lastCards = null;

function openPrepare(opening) {
  const run = G.run, p = G.player, w = opening ? 1 : run.wave + 1;
  const q = [];
  if (opening) {
    // gear up: one signature card and a first weapon (Card Shark: deck picks first)
    for (let i = 0; i < (p.sp.openMarket || 0); i++) q.push({ type: 'market' });
    q.push({ type: 'ability' }, { type: 'arsenal' });
  } else {
    if (w === STRAIN_WAVE && !p.strain) q.push({ type: 'strain' });
    if (w === MUTATE_WAVE && p.strain && p.strain.stage === 1) q.push({ type: 'mutate' });
  }
  phase = { w, opening, queue: q, step: 0, market: !opening && marketWave(w), didMarket: false, didArsenal: opening };
  run.free = FREE_REFRESH;
  G.mode = 'levelup'; G.input.reset(); p.holdAb = false;
  G.ui.clearBanners();
  if (p.flameOn) { p.flameOn = false; G.audio.flame(false); }
  G.audio.play('levelup'); vibrate(25);
  nextSet();
}
// the kind of set the next level gained deals in this phase
function levelType() {
  if (phase.market && !phase.didMarket && deckLeft(G.player).length) { phase.didMarket = true; return 'market'; }
  if (!phase.didArsenal) { phase.didArsenal = true; return 'arsenal'; }
  return G.run.lvlTurn++ % 2 ? 'training' : 'ability';
}
// banked level-ups, then crates, join the end of the queue (a pick can add more, e.g. Windfall)
function bankToQueue() {
  const run = G.run, q = phase.queue;
  while (run.pendingLevels > 0) { run.pendingLevels--; q.push({ type: levelType(), level: run.level - run.pendingLevels }); }
  while (run.pendingCrates > 0) { run.pendingCrates--; q.push({ type: 'crate', take: G.player.sp.crateN || 1 }); }
}
function nextSet() {
  bankToQueue();
  const set = phase.queue.shift();
  if (!set) { endPrepare(); return; }
  phase.cur = set; phase.step++;
  dealSet(false);
}
function dealSet(rerolled) {
  const set = phase.cur, p = G.player;
  const n = set.type === 'mutate' ? 1 : Math.random() < p.sp.wide ? 4 : 3;
  const opts = set.type === 'crate' ? { minRarity: p.sp.crateMin || 1, luck: 0.8 } : {};
  if (set.type === 'strain' && rerolled && set.cards) opts.not = set.cards.map((c) => c.key.slice(3));
  const r = rollSet(p, set.type, n, opts);
  set.cards = r.cards; set.kind = r.kind;
  if (!r.cards.length) { nextSet(); return; }
  if (rerolled) G.audio.play('pick');
  showSet();
}
function showSet() {
  const set = phase.cur, info = SET_INFO[set.kind];
  lastCards = set.cards;
  let title = info.title, sub = info.sub;
  if (set.type === 'crate') { title = 'SUPPLY CRATE'; sub = (set.kind === 'market' ? 'Deck cards inside' : 'Rare finds inside') + (set.take > 1 ? `  ·  take ${set.take}` : ''); }
  if (set.level) sub = `Level ${set.level}  ·  ${sub}`;
  const steps = phase.step + phase.queue.length + G.run.pendingLevels + G.run.pendingCrates;
  G.ui.showCards(set.cards, {
    title, sub, kind: set.kind, crate: set.type === 'crate',
    head: phase.opening ? 'GEAR UP' : `PREPARE  ·  WAVE ${phase.w}`, step: phase.step, steps,
    noReroll: set.type === 'mutate',
  }, pickCard);
}
function pickCard(card) {
  card.apply();
  G.audio.play('pick'); vibrate(12);
  const set = phase.cur;
  // a crate with Quartermaster: take more cards from the same set
  if (set.take > 1) {
    set.take--;
    set.cards = set.cards.filter((c) => c !== card);
    if (set.cards.length) { showSet(); return; }
  }
  nextSet();
}
function endPrepare() {
  const opening = phase.opening;
  phase = null;
  G.ui.hideCards();
  G.mode = 'play';
  const p = G.player;
  p.invuln = Math.max(p.invuln, 0.9);
  G.fx.ring(p.x, p.z, 0.4, 4.8, 0.45, 0.8, 3.2, 1.2);
  lastT = performance.now();
  if (opening) beginWaves(); else G.waves.ready();
}

const handlers = {
  play() { if (G.mode === 'menu') startRun(); },
  retry() { if (G.mode === 'over') startRun(); },
  toMenu() { toMenu(false); },
  heroIdx: () => heroIdx,
  map(id) { switchMap(id); },
  hero(dir) {
    if (G.mode !== 'menu') return;
    heroIdx = (heroIdx + dir + HEROES.length) % HEROES.length;
    makePlayer(HEROES[heroIdx], HERO_SPOT.x, HERO_SPOT.z);
    G.ui.renderMenu(heroIdx);
  },
  unlock() {
    const d = HEROES[heroIdx], s = G.save;
    if (s.unlocked.includes(d.id) || s.gears < d.cost) return;
    s.gears -= d.cost; s.unlocked.push(d.id);
    bought([20, 40, 20]);
  },
  // purchases between runs; each returns whether it went through
  buyPerk(id) { return meta.buyPerk(id) && bought(15); },
  buyNode(nodeId) { return meta.buyNode(HEROES[heroIdx], nodeId) && bought([15, 30, 15], `.node[data-id="${nodeId}"] .n-ring`); },
  buyCard(id) { return meta.buyCard(id) && bought([20, 40, 20], `.stile[data-id="${id}"]`); },
  toggleDeck(id) {
    if (!meta.toggleDeck(id)) return false;
    G.store.write(); G.audio.play('pick'); vibrate(10);
    G.ui.refreshMeta(heroIdx);
    return true;
  },
  expandDeck() { return meta.expandDeck() && bought(15); },
  restock() {
    if (!meta.restock()) return false;
    G.store.write(); G.audio.play('crate'); vibrate([15, 30, 15]);
    G.ui.refreshMeta(heroIdx);
    return true;
  },
  // saved loadouts
  savePreset(i) { if (!meta.savePreset(i)) return false; G.store.write(); G.audio.play('pick'); vibrate(10); G.ui.refreshMeta(heroIdx); return true; },
  loadPreset(i) {
    const left = meta.loadPreset(i);
    if (left < 0) return false;
    G.store.write(); G.audio.play('pick'); vibrate(10); G.ui.refreshMeta(heroIdx);
    return left;
  },
  clearPreset(i) { meta.clearPreset(i); G.store.write(); G.ui.refreshMeta(heroIdx); return true; },
  // the ability button went down / came up. A held ability (Rivet's missiles) fires while it is down.
  ability() {
    const p = G.player;
    if (G.mode !== 'play' || !p) return;
    if (p.def.ability.hold) p.holdAb = true; else p.useAbility();
  },
  abilityUp() { if (G.player) G.player.holdAb = false; },
  pause() {
    if (G.mode !== 'play') return;
    G.mode = 'paused'; G.input.reset(); G.player.holdAb = false;
    if (G.player.flameOn) { G.player.flameOn = false; G.audio.flame(false); }
    G.ui.showPause();
  },
  resume() { if (G.mode === 'paused') { G.ui.hide('pause'); G.mode = 'play'; lastT = performance.now(); } },
  togglePause() { if (G.mode === 'play') handlers.pause(); else if (G.mode === 'paused' && !G.ui.isShown('settings')) handlers.resume(); },
  quit() { if (G.mode === 'paused') { G.ui.hide('pause'); endRun(true); } },
  reroll() {
    const run = G.run;
    if (G.mode !== 'levelup' || !run || !phase || !phase.cur || phase.cur.type === 'mutate') return;
    if (run.free > 0) run.free--; else if (run.rerolls > 0) run.rerolls--; else return;
    dealSet(true);
  },
  settings(key) {
    G.store.write();
    if (key === 'quality') { autoDowngraded = false; applyQuality(resolveQuality()); }
    if (key === 'music' || key === 'sfx') G.audio.applySettings();
    if (key === 'sfx' && !G.settings.sfx) G.audio.flame(false);
  },
  resetProgress() {
    const d = G.store.reset();
    G.save = d; G.settings = d.settings;
    meta.newStock(); G.store.write();
    heroIdx = 0;
    if (G.mode === 'menu') { makePlayer(HEROES[0], HERO_SPOT.x, HERO_SPOT.z); G.ui.renderMenu(0); }
  },
};

// a purchase went through: save, celebrate, refresh whatever screen is open
function bought(buzz, sel) {
  G.store.write();
  G.audio.play('buy'); vibrate(buzz);
  G.ui.refreshMeta(heroIdx);
  G.ui.pop('#sheetBox .sh-ico' + (sel ? ', ' + sel : ''));
  return true;
}

function back() {
  const ui = G.ui;
  if (ui.isShown('sheet')) { ui.closeSheet(); return true; }
  if (ui.isShown('settings')) { document.querySelector('#settings [data-close]').click(); return true; }
  for (const id of ['skills', 'deck', 'shop', 'bunker', 'how']) if (ui.isShown(id)) { ui.hide(id); ui.renderMenu(heroIdx); return true; }
  if (G.mode === 'play') { handlers.pause(); return true; }
  if (G.mode === 'paused') { handlers.resume(); return true; }
  if (G.mode === 'over') { toMenu(false); return true; }
  if (G.mode === 'levelup' || G.mode === 'dying') return true;
  return false;
}

// ------------------------------------------------------------------ loop ----
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  renderer.info.reset();
  fpsT += rawDt; fpsN++;
  if (fpsT >= 0.5) { if (G.settings.fps) G.ui.fps(`${Math.round(fpsN / fpsT)} fps · ${G.qName} · ${curPR.toFixed(2)}x · ${renderer.info.render.calls} dc`); fpsT = 0; fpsN = 0; }

  if (G.mode === 'play' || G.mode === 'dying' || G.mode === 'over') stepGame(rawDt);
  else if (G.mode === 'menu') stepMenu(rawDt);
  else if (needsRender) { G.post.render(0); needsRender = false; }
}

function stepGame(rawDt, sim) {
  let ts = 1;
  if (G.slowmo > 0) { G.slowmo -= rawDt; ts = 0.3; }
  if (G.mode === 'dying') ts = 0.4;
  const dt = rawDt * ts;
  G.dt = dt; G.time += dt;
  const run = G.run, p = G.player;
  if (G.mode === 'play') {
    run.time += dt;
    if (run.comboT > 0) { run.comboT -= dt; if (run.comboT <= 0) run.combo = 0; }
    G.input.update(rawDt);
  }
  runTimers(dt);
  p.update(dt, G.mode === 'play' ? (sim ? sim.input : G.input) : ZERO);
  G.zombies.update(dt);
  G.combat.update(dt);
  G.weapons.update(dt);
  G.pickups.update(dt);
  if (G.mode === 'play') G.waves.update(dt);
  G.world.update(dt, G.time, G.cam.x, G.cam.z);
  G.fx.update(dt);
  gameCamera(rawDt);
  shadowFocus(G.cam.x, G.cam.z);
  const f = p.alive ? p.hp / p.st.maxHp : 0;
  G.post.low = p.alive && f < 0.3 ? (0.3 - f) / 0.3 * 0.5 * (0.6 + 0.4 * Math.sin(G.time * 7.5)) : 0;
  G.post.light = G.world.flash;
  if (!sim) { G.post.render(rawDt); G.fx.drawOverlay(camera); }
  if (G.mode === 'play') {
    if (!sim) G.ui.hud(rawDt);
    if (!p.alive) startDying();
  } else if (G.mode === 'dying') {
    dyingT += rawDt;
    G.post.desat = Math.min(1, dyingT / 1.6);
    if (dyingT > 2.4) endRun(false);
  }
  if (!sim) updateDynRes(rawDt);
}

// Debug-only (?debug): fast headless simulation with a simple kiting bot, used to tune balance.
function simulate(seconds, opts = {}) {
  const dt = 1 / 30, input = { x: 0, z: 0 }, sim = { input }, log = [], sets = {};
  let t = 0, lastWave = 0;
  while (t < seconds && G.mode !== 'over') {
    if (G.mode === 'levelup') {
      const pref = (c) => (c.kind === 'evo' ? 5 : c.kind === 'special' ? 3.2 : c.kind === 'weapon' ? 3 : c.kind === 'hero' ? 2.5 : c.kind === 'heal' ? 2 : 1) + Math.random();
      const c = lastCards.slice().sort((a, b) => pref(b) - pref(a))[0];
      sets[phase.cur.kind] = (sets[phase.cur.kind] || 0) + 1;
      pickCard(c);
      continue;
    }
    const p = G.player;
    if (G.mode === 'play' && p.alive) {
      let ax = 0, az = 0, near = 99;
      for (const z of G.zombies.list) {
        if (!z.alive) continue;
        const dx = p.x - z.x, dz = p.z - z.z, d2 = dx * dx + dz * dz;
        near = Math.min(near, d2);
        if (z.boss) { if (d2 < 196) { const w = 9 / (d2 + 0.6); ax += dx * w; az += dz * w; } continue; }
        if (d2 < 81) { const w = 1 / (d2 + 0.6); ax += dx * w; az += dz * w; }
      }
      const l = Math.hypot(ax, az);
      if (l > 1e-4) { ax /= l; az /= l; const k = near < 9 ? 1 : 0.35; const tx = -az, tz = ax; ax = (ax * 0.8 + tx * 0.6) * k; az = (az * 0.8 + tz * 0.6) * k; }
      ax -= p.x * 0.02; az -= p.z * 0.02;
      const m = Math.hypot(ax, az); input.x = m > 1 ? ax / m : ax; input.z = m > 1 ? az / m : az;
      // a held ability: keep the button down while anything is within 10m
      if (p.def.ability.hold) p.holdAb = near < 100;
      else if (near < 30 && p.abilityReady()) p.useAbility();
    }
    stepGame(dt, sim);
    t += dt;
    if (G.run && G.run.wave !== lastWave) { lastWave = G.run.wave; log.push({ w: lastWave, t: +G.run.time.toFixed(0), lv: G.run.level, k: G.run.kills, hp: Math.round(p.hp), max: Math.round(p.st.maxHp) }); }
  }
  const r = G.run;
  return { mode: G.mode, wave: r.wave, time: +r.time.toFixed(1), level: r.level, kills: r.kills, hp: Math.round(G.player.hp), gear: G.weapons.owned.map((w) => w.id + w.lv).join(','), cards: Object.keys(G.player.cards).length, strain: G.player.strain ? G.player.strain.id + G.player.strain.stage : '', sets, log };
}

function stepMenu(rawDt) {
  G.dt = rawDt; G.time += rawDt; menuT += rawDt;
  const a = menuCamera(menuT);
  const p = G.player;
  p.yaw = p.aimYaw = a - 0.45;
  p.update(rawDt, ZERO);
  // key light: the survivor's lantern swings in front of them so they read against the dark street
  p.lantern.position.set(HERO_SPOT.x + Math.sin(a) * 2.2, 2.6, HERO_SPOT.z + Math.cos(a) * 2.2);
  p.lantern.intensity = 26;
  G.world.update(rawDt, G.time, HERO_SPOT.x, HERO_SPOT.z);
  G.fx.update(rawDt);
  shadowFocus(HERO_SPOT.x, HERO_SPOT.z + 4);
  G.cam.x = HERO_SPOT.x; G.cam.z = HERO_SPOT.z;
  G.post.light = G.world.flash; G.post.low = 0;
  G.post.render(rawDt);
  G.fx.drawOverlay(camera);
  updateDynRes(rawDt);
}

boot();

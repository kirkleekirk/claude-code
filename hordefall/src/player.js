// The survivor: movement, auto-aim + auto-fire primary, ability, damage, XP, plus the effects
// of skill-tree nodes, special (deck) cards and the signature cards the tree unlocks.
import * as THREE from 'three';
import { G, ARENA, vibrate, later } from './state.js';
import { buildHero } from './models.js';
import { heroTree, heroCards, MAX_WEAPONS } from './data.js';
import { rand, clamp, damp, dampAngle, angleDiff, TAU, chance } from './util.js';

export const xpFor = (L) => Math.round(3 + 2.6 * L + 0.5 * Math.pow(L, 1.8));
const _v = new THREE.Vector3();

// meta: { perks: bunker perk levels, tree: this survivor's skill-tree ranks }
export function createPlayer(scene, def, meta = {}) {
  const model = buildHero(def.look);
  scene.add(model.root);
  const perks = meta.perks || {}, tree = meta.tree || {};
  const pk = (id) => perks[id] || 0;

  // flashlight (spot) + soft lantern so the area around the survivor reads in the dark
  const spot = new THREE.SpotLight(0xfff1dc, 90, 26, 0.52, 0.55, 1.3);
  spot.castShadow = G.q.spotShadow;
  spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -0.0008; spot.shadow.camera.near = 0.5; spot.shadow.camera.far = 26;
  scene.add(spot, spot.target);
  const lantern = new THREE.PointLight(0xffd6a0, 9, 10, 1.6);
  scene.add(lantern);

  const p = {
    def, model, spot, lantern, x: 0, z: 0, vx: 0, vz: 0, kx: 0, kz: 0, r: 0.42, alive: true,
    yaw: 0, aimYaw: 0, target: null, shooting: false, fireCd: 0.3, recoil: 0, phase: 0, hurtT: 0, invuln: 0,
    st: {
      maxHp: def.stats.hp * (1 + 0.08 * pk('tough')), regen: 0, armor: (def.stats.armor || 0) + 0.025 * pk('plate'),
      speed: 1 + 0.03 * pk('agile'), dmgAll: 1 + 0.06 * pk('fire'), pDmg: 1, aDmg: 1, fireRate: 1,
      crit: 0.05 + (def.stats.crit || 0), critDmg: 1.8, magnet: 2.8, xpGain: 1 + 0.08 * pk('scav'), cdr: 0, area: 1, multishot: 0, lifesteal: 0,
    },
    mods: {
      pierce: 0, rate: 1, pellets: 0, range: 1, ignite: 0, cluster: 0, abilityCount: 1, doubleTap: 0, pointBlank: 0,
      dashFire: false, charges: 1, chain: 0, teslaTurret: false, slowOnHit: 0, capacitor: 0, turretTime: 0, turretRate: 1,
      ricochet: 0, strikeExtra: 0, execute: 0, extraTargets: 0, dmg: 1, cone: 1, burnMult: 1, burnSpread: false, firewall: false,
      firewallMul: 1, firewallTime: 5,
      // signature cards unlocked in the skill tree
      fragRounds: 0, grenadeRound: 0, grenadeStun: 0, grenadeDmg: 1, shrapnel: 0,
      fragSlug: 0, doubleBarrel: false, dashZap: 0, blink: 0,
      arcStun: 0, storm: 0, turretBoom: false, turretRockets: false,
      mark: 0, hyper: 0, strikeFire: false, sortie: false,
      scorched: false, backdraft: false, aftershock: false, napalmHeal: 0,
      // Nova
      orbSize: 1, orbBlast: false, fission: 0, orbPull: false, supernova: 0,
      holeR: 1, holePull: 1, holeDmg: 1, holeMark: 0, hawking: false,
      // Rivet: barrel spin-up, HE shells, the shoulder gun, Redline; missile pods, warheads, Autoloader
      spinRate: 1, spinTop: 0, heShell: 0, shoulder: false, redline: false,
      ammo: 0, reload: 1, mslDmg: 1, mslR: 1, mslCluster: 0, autoloader: false,
      // special cards: ability damage and recharge multipliers, survivor specials, Absolute Zero
      abMul: 1, cdMul: 1, fireSupport: 0, suppress: 0, dashStun: 0, dashMul: 1, twinHole: 0, shatter: 0,
    },
    // special (deck) card effects; see SPECIALS in data.js
    sp: {
      phoenix: 0, phoenixUsed: false, shield: 0, shieldT: 0, pulseT: 0, cryo: 0, cryoT: 0, orbital: 0, orbitalT: 0,
      chain: 0, chainN: 0, chainWin: 0, berserk: 0, momentum: 0, hunter: 0, surge: 0, surgeT: 0, thorns: 0, medic: 0, supply: 0,
      dodge: 0, lastStand: 0, entrench: 0, hazmat: 0, stoic: 0, stoicN: 0, guard: 0, hasteT: 0, cull: 0, scav: 0,
      crateN: 0, crateMin: 0, deckEvery: 0, wide: 0,
    },
    // card hooks: lists of functions run on events (see p.on below)
    hk: { kill: [], hit: [], dmg: [], hurt: [], ability: [], wave: [], clear: [], tick: [], shot: [], empty: [] },
    tempShield: 0, stillT: 0, calmT: 0,
    cards: {}, specials: {}, hp: 0, abCd: 0, charges: 1, shotN: 0, dash: null, flameOn: false, flameTick: 0, throwT: 0, deathT: 0,
    auraSlow: 0, auraR: 0, maxWeapons: MAX_WEAPONS, gearMul: 1, veteran: false, moving: false,
    blinkShots: 0, stormT: 1, scorchT: 0,
    // Rivet: one state per arm (target, cooldown, rounds fired, aim, recoil), the shoulder gun,
    // how far the barrels have spun up, and the missile pods (held button, missiles loaded, lock)
    arms: [{ t: null, cd: 0, n: 0, yaw: 0, pitch: -1.1, rec: 0 }, { t: null, cd: 0.08, n: 0, yaw: 0, pitch: -1.1, rec: 0 }],
    sh: { t: null, cd: 0, yaw: 0 }, target2: null, t2T: 0, spin: 0,
    holdAb: false, ammo: 0, podLock: false, reloadWait: 0, mslT: 0, mslN: 0, mslSide: 0, salvoN: 0, freeVolley: 0, freeT: 0,
  };
  for (const n of heroTree(def)) if (n.kind === 'stat' && tree[n.id]) n.apply(p, tree[n.id]);
  // signature cards this survivor can roll, after skill-tree upgrades and unlocks
  p.heroCards = heroCards(def, tree);
  p.hp = p.st.maxHp;

  const prim = def.primary, ab = def.ability;
  p.range = () => prim.range * p.mods.range;
  p.abilityMax = () => ab.cd * (1 - Math.min(0.6, p.st.cdr)) * p.mods.cdMul;
  // A held ability (Rivet's missile pods) has a magazine instead of charges: extra charges make the
  // pods bigger, and a full reload takes as long as another survivor's cooldown.
  p.ammoMax = () => Math.round(((ab.ammo || 0) + p.mods.ammo) * (1 + 0.5 * (p.mods.charges - 1)));
  p.reloadTime = () => p.abilityMax() / p.mods.reload;
  p.ammo = p.lastMax = p.ammoMax();
  p.abilityReady = () => (ab.hold ? !p.podLock && p.ammo >= 1 : p.charges > 0 && !p.dash);
  // cards that cut the recharge (Kill Switch, Pain Engine) load missiles into the pods instead
  p.cutRecharge = (sec) => {
    if (ab.hold) { const max = p.ammoMax(); p.ammo = Math.min(max, p.ammo + max / p.reloadTime() * sec); return; }
    if (p.charges < p.mods.charges && p.abCd > 0) p.abCd = Math.max(0.01, p.abCd - sec);
  };
  const rateMul = () => p.st.fireRate * p.mods.rate * (p.sp.surgeT > 0 ? 1 + p.sp.surge : 1);
  const lowHp = () => p.hp < p.st.maxHp * 0.5;
  // Card hooks. Events and their arguments:
  //   kill (zombie, hit options, overkill)   hit (zombie, damage, hit options): direct hits only
  //   dmg (zombie, hit options) -> damage multiplier   hurt (damage, source, dot): after taking damage
  //   ability (free): after a cast   wave: a wave starts   clear: a wave is cleared
  //   tick (dt): every frame   shot: the primary fires
  // A hook that damages zombies must defer itself with later(): most events fire inside loops
  // over zombies.
  p.on = (evt, fn) => { p.hk[evt].push(fn); };
  p.emit = (evt, a, b, c) => { for (const fn of p.hk[evt]) fn(a, b, c); };
  // situational damage from special cards, applied to every hit the survivor lands
  p.dmgVs = (z, o) => {
    const S = p.sp; let m = 1;
    if (S.berserk && lowHp()) m *= 1 + S.berserk;
    if (S.momentum && p.moving) m *= 1 + S.momentum;
    if (S.hunter && (z.elite || z.boss)) m *= 1 + S.hunter;
    for (const fn of p.hk.dmg) m *= fn(z, o || {});
    return m;
  };

  p.heal = (v, silent) => {
    if (!p.alive || v <= 0) return;
    const before = p.hp; p.hp = Math.min(p.st.maxHp, p.hp + v);
    if (!silent && p.hp > before + 0.5) { G.fx.heal(p.x, p.z); G.fx.number(p.x, 2.4, p.z, p.hp - before, '#7dff7a'); }
  };
  p.knock = (dx, dz, f) => { const d = Math.hypot(dx, dz) || 1; p.kx += dx / d * f; p.kz += dz / d * f; };
  // Whiteout: a zombie's blow chills you (slower for a moment); frost crystals mark it
  p.chillT = 0;
  p.chill = (t) => {
    if (!p.alive) return;
    if (p.chillT <= 0) { G.fx.ring(p.x, p.z, 0.4, 1.3, 0.75, 0.9, 1.3, 1.6); G.fx.text(p.x, 2.4, p.z, 'CHILLED', '#aee8ff', 13, 0.6); }
    p.chillT = Math.max(p.chillT, t);
  };
  p.takeDamage = (amount, src, dot = false, blast = false) => {
    if (!p.alive || G.mode !== 'play') return;
    if (!dot && (p.invuln > 0 || p.dash)) return;
    const S = p.sp;
    if (!dot && S.dodge && chance(S.dodge)) {
      // Evasion
      p.invuln = 0.15;
      G.fx.text(p.x, 2.7, p.z, 'DODGE', '#bfe8ff', 17, 0.7);
      for (let i = 0; i < 8 * G.q.parts; i++) G.fx.smk.spawn(p.x + rand(-0.4, 0.4), rand(0.4, 1.6), p.z + rand(-0.4, 0.4), rand(-1.5, 1.5), 0.3, rand(-1.5, 1.5), 0.45, 0.4, 0.9, 0.6, 0.65, 0.7, 0.45, 0, 0, 2);
      if (G.audio) G.audio.play('whoosh');
      return;
    }
    if (!dot && S.shield && S.shieldT <= 0) {
      // Energy Shield eats the hit
      S.shieldT = S.shield; p.invuln = 0.4;
      G.fx.ring(p.x, p.z, 0.5, 2.3, 0.35, 0.8, 2.6, 5);
      G.fx.sparks(p.x, 1.2, p.z, 14, 1, 2.5, 5, 5);
      if (G.audio) G.audio.play('zap');
      vibrate(12);
      return;
    }
    if (!dot && S.stoic && ++S.stoicN >= S.stoic) {
      // Stoic: every Nth hit is shrugged off
      S.stoicN = 0; p.invuln = 0.22;
      G.fx.text(p.x, 2.7, p.z, 'SHRUGGED OFF', '#d8c8a8', 16, 0.8);
      G.fx.ring(p.x, p.z, 0.4, 1.6, 0.3, 2.4, 2.2, 1.8);
      if (G.audio) G.audio.play('clang');
      return;
    }
    if (!dot && S.thorns && src && src.maxHp && src.alive) {
      // Barbed Plating: deferred a frame so a zombie never dies in the middle of its own update
      const z = src, v = p.st.maxHp * S.thorns;
      later(0, () => {
        if (!z.alive) return;
        const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || 1;
        C().damageZombie(z, v, { kx: dx / d, kz: dz / d, knock: 5, src: 'special', color: '#ffc27a' });
      });
    }
    amount *= 1 - Math.min(0.75, p.st.armor);
    // Hazmat Suit: acid, spit, blasts and shockwaves (anything that is not a zombie's own swing)
    if (S.hazmat && (blast || !src || !src.maxHp)) amount *= 1 - S.hazmat;
    if (S.lastStand && p.hp < p.st.maxHp * 0.3) amount *= 1 - S.lastStand;
    if (S.entrench && p.stillT > 0.6) amount *= 1 - S.entrench;
    if (S.guard && !dot) amount = Math.min(amount, p.st.maxHp * S.guard);
    if (p.tempShield > 0) {
      // Overshield soaks damage first
      const a = Math.min(p.tempShield, amount);
      p.tempShield -= a; amount -= a;
      if (!dot) { G.fx.sparks(p.x, 1.3, p.z, 6, 1.4, 3, 5, 4); if (p.tempShield <= 0) { G.fx.ring(p.x, p.z, 0.4, 2, 0.35, 1.4, 3, 5); G.fx.text(p.x, 2.7, p.z, 'SHIELD DOWN', '#7fd8ff', 16, 0.9); } }
    }
    p.calmT = 0;
    if (amount <= 0) { if (!dot) p.invuln = 0.22; return; }
    p.hp -= amount; p.hurtT = 0.3;
    if (!dot) {
      p.invuln = 0.22;
      G.fx.shake(0.14); vibrate(22);
      G.fx.number(p.x, 2.5, p.z, amount, '#ff4a3a');
      if (G.audio) G.audio.play('hurt');
      if (G.post) G.post.hurt(Math.min(1, amount / 20));
    }
    if (p.hp <= 0) {
      if (S.phoenix && !S.phoenixUsed) { rise(); return; }
      p.hp = 0; die(); return;
    }
    if (p.hk.hurt.length) p.emit('hurt', amount, src, dot);
  };
  // Phoenix Protocol: back from the dead in a ring of fire
  function rise() {
    p.sp.phoenixUsed = true;
    p.hp = p.st.maxHp * p.sp.phoenix; p.invuln = 2.5;
    const R = 7 * p.st.area;
    G.fx.ring(p.x, p.z, 0.5, R, 0.6, 4, 1.6, 0.3);
    G.fx.ring(p.x, p.z, 0.3, R * 0.6, 0.45, 4, 2.4, 0.6);
    for (let i = 0; i < 50 * G.q.parts; i++) { const a = rand(0, TAU), d = rand(0.5, R); G.fx.fire(p.x + Math.cos(a) * d, 0.2, p.z + Math.sin(a) * d, 1.3); }
    const tmp = [];
    G.zombies.query(p.x, p.z, R, tmp);
    for (const z of tmp) {
      const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || 1;
      C().damageZombie(z, dmgSpecial(150) + z.maxHp * (z.boss ? 0.05 : 0.5), { kx: dx / d, kz: dz / d, knock: 14, ignite: 1, burnDps: dmgSpecial(20), src: 'special' });
    }
    G.slowmo = 1.2; G.fx.shake(0.8); vibrate([40, 30, 90]);
    if (G.post) G.post.flash(0.8);
    if (G.audio) G.audio.play('nuke');
    if (G.ui) G.ui.banner('PHOENIX PROTOCOL', 'Back from the dead', 2.4);
  }
  function die() {
    p.alive = false; p.deathT = 0; p.dash = null;
    G.fx.gore(p.x, p.z, 1.2); G.fx.shake(0.6); vibrate([80, 60, 200]);
    if (G.audio) { G.audio.play('playerdie'); G.audio.flame(false); }
    spot.intensity = 0;
  }
  p.addXP = (v) => {
    const run = G.run; run.xp += v * p.st.xpGain * (run.xpMul || 1);
    let up = false;
    while (run.xp >= run.xpNext) { run.xp -= run.xpNext; run.level++; run.xpNext = xpFor(run.level); run.pendingLevels++; up = true; }
    // the cards wait for the prepare phase after the wave; for now, a cue
    if (up && G.mode === 'play') {
      G.fx.text(p.x, 2.9, p.z, 'LEVEL UP', '#9dff6a', 20, 1.1);
      G.fx.ring(p.x, p.z, 0.3, 2.4, 0.4, 1.2, 3.2, 1);
      if (G.audio) G.audio.play('levelup');
    }
  };

  // ------------------------------------------------------------ weapons ----
  const muzzlePos = new THREE.Vector3();
  function muzzle() { model.muzzle.getWorldPosition(muzzlePos); return muzzlePos; }
  const dmgPrimary = () => prim.dmg * p.st.pDmg * p.st.dmgAll * p.mods.dmg;
  const dmgAbility = (base) => base * p.st.aDmg * p.st.dmgAll * p.mods.abMul;
  // timed special cards (Cryo Nova, Orbital Laser, Phoenix) grow with ability damage too
  const dmgSpecial = (base) => base * p.st.aDmg * p.st.dmgAll;

  // mul scales damage; second marks the follow-up blast of Double Barrel
  function fire(target, mul = 1, second = false) {
    const m = muzzle();
    const dx0 = target.x - m.x, dz0 = target.z - m.z, d0 = Math.hypot(dx0, dz0) || 1;
    const baseA = Math.atan2(dz0 / d0, dx0 / d0);
    const range = p.range() + 1.5;
    p.recoil = 1; p.shotN++;
    if (p.hk.shot.length) p.emit('shot');
    let blink = false;
    if (p.blinkShots > 0) { p.blinkShots--; blink = true; mul *= 2; }
    if (prim.kind === 'bullet') {
      const n = prim.pellets + p.mods.pellets + p.st.multishot + (blink ? 2 : 0);
      const fan = [];
      if (prim.pellets > 1) {
        const tot = prim.spread * (1 + p.mods.pellets * 0.05);
        for (let i = 0; i < n; i++) fan.push(baseA + (n === 1 ? 0 : (i / (n - 1) - 0.5) * tot) + rand(-0.05, 0.05));
      } else {
        for (let i = 0; i < n; i++) fan.push(baseA + (i - (n - 1) / 2) * 0.13 + rand(-prim.spread, prim.spread) * 0.5);
        if (p.mods.doubleTap && p.shotN % p.mods.doubleTap === 0) { fan.push(baseA - 0.16, baseA + 0.16); }
      }
      const dmg = dmgPrimary() * mul;
      const frag = p.mods.fragRounds ? { r: 1.3, dmg: dmg * p.mods.fragRounds, color: [4, 2.2, 0.8], heavy: 0.25, quiet: true } : 0;
      for (const a of fan) {
        C().bullet(m.x, 1.25, m.z, Math.cos(a), Math.sin(a), {
          speed: prim.speed * rand(0.95, 1.05), dmg, pierce: p.mods.pierce, range, knock: prim.knock, color: prim.color, width: prim.width,
          len: prim.pellets > 1 ? 1.1 : 1.8, ignite: p.mods.ignite, burnDps: dmg * 0.7, pointBlank: p.mods.pointBlank, src: 'primary', explode: frag,
          slow: p.mods.suppress || 0,
        });
      }
      if (p.mods.fragSlug && p.shotN % p.mods.fragSlug === 0) {
        C().bullet(m.x, 1.25, m.z, Math.cos(baseA), Math.sin(baseA), {
          speed: 40, dmg: dmg * 3, range, knock: 3, color: [5, 2.4, 0.8], width: 0.2, len: 1.8, src: 'primary',
          explode: { r: 2.4, dmg: dmg * 4, color: [4.5, 1.8, 0.4], heavy: 0.8 },
        });
      }
      if (p.mods.grenadeRound && p.shotN % p.mods.grenadeRound === 0) C().lob('grenade', m.x, m.z, target.x, target.z, { dmg: dmg * 3, r: 2.2, y: 1.3 });
      G.fx.muzzle(m.x, 1.25, m.z, dx0 / d0, dz0 / d0, prim.color[0], prim.color[1], prim.color[2], (prim.pellets > 1 ? 1.5 : 1) * (blink ? 1.6 : 1));
      const side = { x: -dz0 / d0, z: dx0 / d0 };
      G.fx.shell(m.x - dx0 / d0 * 0.5, 1.3, m.z - dz0 / d0 * 0.5, side);
      if (prim.pellets > 1) G.fx.shake(0.06);
    } else if (prim.kind === 'arc') {
      let dmg = dmgPrimary() * mul, width = 0.13, mega = false;
      if (p.mods.capacitor && p.shotN % p.mods.capacitor === 0) { dmg *= 4; width = 0.3; mega = true; }
      const hit = C().arc(m.x, 1.3, m.z, target, dmg, prim.chain + p.mods.chain, prim.chainRange, { slow: p.mods.slowOnHit, width, stun: p.mods.arcStun });
      if (mega) C().explode(target.x, target.z, 2.6, dmg * 0.6, { color: [1.5, 3.5, 6], src: 'primary', knock: 6 });
      for (let i = 0; i < p.st.multishot + p.mods.extraTargets; i++) {
        const t2 = G.zombies.nearest(p.x, p.z, p.range(), (e) => !hit.includes(e));
        if (t2) hit.push(...C().arc(m.x, 1.3, m.z, t2, dmg * 0.8, prim.chain + p.mods.chain, prim.chainRange, { slow: p.mods.slowOnHit, stun: p.mods.arcStun }));
      }
      G.fx.muzzle(m.x, 1.3, m.z, dx0 / d0, dz0 / d0, 1.4, 3.6, 6.5, 0.8);
    } else if (prim.kind === 'orb') {
      const nova = p.mods.supernova && p.shotN % p.mods.supernova === 0;
      const n = 1 + p.st.multishot, dmg = dmgPrimary() * mul;
      for (let i = 0; i < n; i++) {
        const a = baseA + (i - (n - 1) / 2) * 0.16;
        orb(m.x, m.z, Math.cos(a), Math.sin(a), dmg, nova && i === 0);
      }
      G.fx.muzzle(m.x, 1.25, m.z, dx0 / d0, dz0 / d0, prim.color[0], prim.color[1], prim.color[2], nova ? 2.2 : 1.1);
      if (nova) { G.fx.shake(0.18); if (G.audio) G.audio.play('implode'); }
    } else if (prim.kind === 'rail') {
      const hyper = p.mods.hyper && p.shotN % p.mods.hyper === 0;
      const dmg = dmgPrimary() * mul * (hyper ? 3 : 1), mark = p.mods.mark;
      let hits = C().rail(m.x, m.z, dx0 / d0, dz0 / d0, range, dmg, { color: hyper ? [7, 2.6, 1.6] : prim.color, knock: prim.knock * (hyper ? 2.5 : 1), wide: hyper ? 1.0 : 0, mark });
      if (hyper) G.fx.shake(0.3);
      const all = [...hits];
      let from = hits.length ? hits[hits.length - 1] : null;
      for (let r = 0; r < p.mods.ricochet && from; r++) {
        const nx = G.zombies.nearest(from.x, from.z, 10, (e) => !all.includes(e));
        if (!nx) break;
        const ddx = nx.x - from.x, ddz = nx.z - from.z, dd = Math.hypot(ddx, ddz) || 1;
        hits = C().rail(from.x, from.z, ddx / dd, ddz / dd, 10, dmg * 0.75, { color: prim.color, skip: all, mark });
        all.push(...hits); from = hits.length ? hits[hits.length - 1] : null;
      }
      for (let i = 0; i < p.mods.extraTargets + p.st.multishot; i++) {
        const t2 = G.zombies.nearest(p.x, p.z, p.range(), (e) => !all.includes(e));
        if (!t2) break;
        const ddx = t2.x - m.x, ddz = t2.z - m.z, dd = Math.hypot(ddx, ddz) || 1;
        all.push(...C().rail(m.x, m.z, ddx / dd, ddz / dd, range, dmg, { color: prim.color, mark }));
      }
      G.fx.muzzle(m.x, 1.25, m.z, dx0 / d0, dz0 / d0, 6, 1.5, 1.2, 1.6);
      G.fx.shake(0.12);
    }
    if (G.audio) G.audio.play(prim.sound);
    if (p.mods.doubleBarrel && !second) {
      later(0.14, () => {
        if (!p.alive || G.mode !== 'play') return;
        const t = p.target && p.target.alive ? p.target : G.zombies.nearest(p.x, p.z, p.range());
        if (t) fire(t, 0.8, true);
      });
    }
  }

  // one plasma orb. Supernova makes a giant one; Hawking Radiation fires them out of a singularity.
  function orb(x, z, dx, dz, dmg, giant = false, src = 'primary') {
    const size = p.mods.orbSize * (giant ? 2.6 : 1);
    C().bullet(x, 1.25, z, dx, dz, {
      speed: prim.speed * (giant ? 0.75 : 1), dmg: dmg * (giant ? 3 : 1), pierce: giant ? 999 : prim.pierce + p.mods.pierce, range: p.range() + 1.5,
      knock: prim.knock * (giant ? 2 : 1), color: giant ? [4.5, 2.2, 7] : prim.color, src, orb: true, rad: prim.rad * size,
      end: giant ? { r: 3.4, dmg: dmg * 3, color: [3.2, 1.5, 7], heavy: 1.1 } : p.mods.orbBlast ? { r: 1.7, dmg: dmg * 0.8, color: [1.5, 0.7, 3.2], heavy: 0.3, quiet: true } : 0,
      fission: giant ? 0 : p.mods.fission, pull: p.mods.orbPull ? 1 : 0,
    });
  }

  // ---- Rivet: an autocannon on each arm, each on its own zombie ----
  // The second arm looks for a zombie in another direction (close, and well round from the first),
  // so the two guns fire two ways at once. Both arms can swing about 75 degrees off the body, and
  // the body faces between the two targets.
  const twinTmp = [];
  function twinTargets(dt, tgt, range) {
    const t2 = p.target2;
    if (!tgt) { p.target2 = null; return; }
    const keep = t2 && t2.alive && t2 !== tgt && t2.y > -0.8 && (t2.x - p.x) ** 2 + (t2.z - p.z) ** 2 < (range + 0.6) ** 2;
    if (keep && (p.t2T -= dt) > 0) return;
    p.t2T = 0.35;
    const a0 = Math.atan2(tgt.x - p.x, tgt.z - p.z);
    G.zombies.query(p.x, p.z, range, twinTmp);
    let best = null, bs = Infinity;
    for (const z of twinTmp) {
      if (z === tgt || z.y < -0.8 || z.state === 'burrow') continue;
      const d = Math.hypot(z.x - p.x, z.z - p.z);
      if (d > range) continue;
      const da = Math.abs(angleDiff(Math.atan2(z.x - p.x, z.z - p.z), a0));
      if (da > 2.5) continue; // too far round for the arms to reach both
      const sc = d - Math.min(da, 0.9) * 3.5 - (z.elite || z.boss ? 2 : 0);
      if (sc < bs) { bs = sc; best = z; }
    }
    p.target2 = best;
  }
  function twinUpdate(dt, tgt) {
    const A = p.arms, t2 = p.target2 || tgt;
    // the target further to the survivor's +x side goes to that arm
    let t0 = tgt, t1 = t2;
    if (tgt && t2 !== tgt && angleDiff(p.yaw, Math.atan2(tgt.x - p.x, tgt.z - p.z)) > angleDiff(p.yaw, Math.atan2(t2.x - p.x, t2.z - p.z))) { t0 = t2; t1 = tgt; }
    A[0].t = t0; A[1].t = t1;
    // the barrels spin up while there is something to shoot, and wind down when there is not
    p.spin = clamp(p.spin + (tgt ? 0.45 * p.mods.spinRate : -0.7) * dt, 0, 1);
    const rate = prim.rate * rateMul() * (0.6 + (0.7 + p.mods.spinTop) * p.spin);
    for (let i = 0; i < 2; i++) {
      const arm = A[i];
      arm.cd -= dt;
      const aw = arm.t ? Math.atan2(arm.t.x - p.x, arm.t.z - p.z) : p.yaw;
      arm.yaw = dampAngle(arm.yaw, clamp(angleDiff(p.yaw, aw), -1.3, 1.3), 16, dt);
      if (!arm.t || arm.cd > 0 || p.dash) continue;
      if (Math.abs(angleDiff(aw, p.yaw + arm.yaw)) > 0.45) continue;
      arm.cd = (arm.cd < -0.2 ? 0 : arm.cd) + 1 / rate;
      fireArm(i, arm.t);
    }
    if (p.mods.shoulder) shoulderGun(dt, rate);
  }
  const _m = new THREE.Vector3();
  function twinShot(x, z, t, dmg, he, red, scale) {
    const dx0 = t.x - x, dz0 = t.z - z, d0 = Math.hypot(dx0, dz0) || 1;
    const baseA = Math.atan2(dz0 / d0, dx0 / d0);
    const n = 1 + p.st.multishot;
    for (let k = 0; k < n; k++) {
      const a = baseA + (k - (n - 1) / 2) * 0.12 + rand(-prim.spread, prim.spread) * 0.5;
      C().bullet(x, 1.25, z, Math.cos(a), Math.sin(a), {
        speed: prim.speed * rand(0.96, 1.04), dmg: dmg * (he ? 1.4 : 1), pierce: p.mods.pierce, range: p.range() + 1.5, knock: prim.knock * (he ? 2.5 : 1),
        color: he ? [6, 2.2, 0.6] : red ? [6, 1.7, 0.35] : prim.color, width: he ? 0.17 : prim.width, len: 1.5,
        ignite: red ? 1 : p.mods.ignite, burnDps: dmg * 0.8, src: 'primary', slow: p.mods.suppress || 0,
        explode: he ? { r: 1.6, dmg: dmg * 1.6, color: [4.5, 2, 0.5], heavy: 0.35, quiet: true }
          : red ? { r: 1.0, dmg: dmg * 0.4, color: [5, 1.6, 0.3], heavy: 0.12, quiet: true } : 0,
      });
    }
    G.fx.muzzle(x, 1.25, z, dx0 / d0, dz0 / d0, prim.color[0], prim.color[1], prim.color[2], scale * (he ? 1.5 : 1));
    return { dx: dx0 / d0, dz: dz0 / d0 };
  }
  function fireArm(i, t) {
    const arm = p.arms[i];
    (i ? model.muzzleR : model.muzzleL).getWorldPosition(_m);
    arm.n++; p.shotN++; arm.rec = 1; p.recoil = Math.max(p.recoil, 0.35);
    if (p.hk.shot.length) p.emit('shot');
    const he = p.mods.heShell && arm.n % p.mods.heShell === 0;
    const d = twinShot(_m.x, _m.z, t, dmgPrimary(), he, p.mods.redline && p.spin > 0.97, 0.9);
    const sg = i ? 1 : -1;
    if (Math.random() < 0.5) G.fx.shell(_m.x - d.dx * 0.5, 1.3, _m.z - d.dz * 0.5, { x: d.dz * sg, z: -d.dx * sg });
    if (G.audio) G.audio.play(prim.sound);
  }
  // Shoulder Mount: a small gun on the back takes a third zombie, at 60% of the arms' rate
  function shoulderGun(dt, rate) {
    const S = p.sh, range = p.range();
    S.cd -= dt;
    let t = S.t;
    if (!t || !t.alive || t.y < -0.8 || t === p.arms[0].t || t === p.arms[1].t || (t.x - p.x) ** 2 + (t.z - p.z) ** 2 > (range + 0.6) ** 2) {
      t = S.t = G.zombies.nearest(p.x, p.z, range, (e) => e !== p.arms[0].t && e !== p.arms[1].t) || p.arms[1].t;
    }
    const aw = t ? Math.atan2(t.x - p.x, t.z - p.z) : p.yaw;
    S.yaw = dampAngle(S.yaw, angleDiff(p.yaw, aw), 12, dt);
    if (!t || S.cd > 0 || p.dash || Math.abs(angleDiff(aw, p.yaw + S.yaw)) > 0.5) return;
    S.cd = (S.cd < -0.2 ? 0 : S.cd) + 1 / (rate * 0.6);
    model.muzzleS.getWorldPosition(_m);
    twinShot(_m.x, _m.z, t, dmgPrimary() * 0.8, false, p.mods.redline && p.spin > 0.97, 0.7);
    if (G.audio) G.audio.play(prim.sound);
  }

  function flameTick(dt, target) {
    const m = muzzle();
    let dx = Math.sin(p.yaw), dz = Math.cos(p.yaw);
    const range = p.range(), cone = prim.cone * p.mods.cone;
    p.flameTick -= dt;
    if (p.flameTick <= 0) {
      p.flameTick = 1 / (prim.rate * rateMul());
      const dmg = dmgPrimary();
      C().flame(m.x, m.z, dx, dz, range, cone, dmg, { burnDps: dmg * 0.9 });
      if (p.mods.backdraft) C().flame(m.x, m.z, -dx, -dz, range * 0.85, cone, dmg * 0.8, { burnDps: dmg * 0.7 });
      for (let i = 0; i < p.st.multishot; i++) {
        const a = p.yaw + (i % 2 ? 1 : -1) * (cone * 1.6) * (1 + (i >> 1));
        C().flame(m.x, m.z, Math.sin(a), Math.cos(a), range * 0.8, cone * 0.8, dmg * 0.7, { burnDps: dmg * 0.7 });
      }
    }
    const n = Math.ceil(4 * G.q.parts);
    for (let i = 0; i < n * (p.mods.backdraft ? 1.5 : 1); i++) {
      const a = (i >= n ? p.yaw + Math.PI : p.yaw) + rand(-cone, cone) * 0.8, sp = range * rand(2.0, 2.7) * (i >= n ? 0.85 : 1);
      G.fx.add.spawn(m.x, 1.2, m.z, Math.sin(a) * sp + p.vx, rand(-0.3, 0.6), Math.cos(a) * sp + p.vz, rand(0.3, 0.42), rand(0.25, 0.4), rand(1.1, 1.7), 4, rand(1.0, 1.8), 0.25, 0.9, 0, -2, 2.2, rand(-3, 3));
    }
    if (p.mods.scorched) {
      p.scorchT -= dt;
      if (p.scorchT <= 0) {
        p.scorchT = 0.45;
        const d = range * rand(0.55, 0.85);
        C().area('fire', m.x + dx * d, m.z + dz * d, 1.2 * p.st.area, dmgPrimary() * 1.5, 2.4);
      }
    }
    if (Math.random() < 0.4) G.fx.smk.spawn(m.x + dx * range * 0.8, 1.4, m.z + dz * range * 0.8, dx * 2, 1.2, dz * 2, 1.2, 0.6, 2, 0.06, 0.05, 0.05, 0.35, 0, 0, 0.6);
    G.fx.muzzle(m.x, 1.2, m.z, dx, dz, 4, 1.6, 0.3, 0.5);
  }

  // ------------------------------------------------------------ ability ----
  function densest(range) {
    let best = null, bc = 0;
    const list = G.zombies.list; const tmp = [];
    for (let i = 0; i < list.length; i += Math.max(1, Math.floor(list.length / 40))) {
      const z = list[i];
      if (!z.alive || z.y < -0.8) continue;
      if ((z.x - p.x) ** 2 + (z.z - p.z) ** 2 > range * range) continue;
      const c = G.zombies.query(z.x, z.z, 3, tmp).length + (z.boss ? 6 : 0) + (z.elite ? 3 : 0);
      if (c > bc) { bc = c; best = z; }
    }
    return best;
  }
  p.densest = densest;
  p.useAbility = () => {
    if (ab.hold || !p.alive || !p.abilityReady() || G.mode !== 'play') return false;
    p.charges--;
    if (p.charges < p.mods.charges && p.abCd <= 0) p.abCd = p.abilityMax();
    vibrate(15);
    cast(false);
    return true;
  };
  // a cast that costs no charge (Echo, Meltdown)
  p.castFree = () => { if (p.alive && !p.dash) cast(true); };
  // gives back one ability charge (Dead or Alive); half a magazine for the missile pods
  p.refundCharge = () => {
    if (ab.hold) { p.ammo = Math.min(p.ammoMax(), p.ammo + p.ammoMax() * 0.5); return; }
    if (p.charges >= p.mods.charges) return;
    p.charges++;
    if (p.charges >= p.mods.charges) p.abCd = 0;
  };
  function cast(free) {
    if (p.sp.surge) p.sp.surgeT = 4;
    const id = ab.id;
    if (id === 'grenade') {
      for (let i = 0; i < p.mods.abilityCount; i++) {
        const t = densest(14) || G.zombies.nearest(p.x, p.z, 14);
        const tx = t ? t.x + rand(-1, 1) * i : p.x + Math.sin(p.yaw) * 7, tz = t ? t.z + rand(-1, 1) * i : p.z + Math.cos(p.yaw) * 7;
        later((i * 140) / 1000, () => {
          if (!p.alive) return;
          C().lob('grenade', p.x, p.z, tx, tz, { dmg: dmgAbility(ab.dmg) * p.mods.grenadeDmg, r: ab.radius, cluster: p.mods.cluster, y: 1.6, stun: p.mods.grenadeStun, shrapnel: p.mods.shrapnel });
        });
        // Fire Support: mortar shells follow the grenade in
        if (i === 0) for (let k = 0; k < p.mods.fireSupport; k++) {
          later(0.9 + k * 0.28, () => {
            if (G.mode !== 'play') return;
            const sx = tx + rand(-2.2, 2.2), sz = tz + rand(-2.2, 2.2);
            C().lob('mortar', sx + 0.4, sz + 0.4, sx, sz, { y: 16, flight: 0.6, arc: 0, dmg: dmgAbility(ab.dmg) * 0.55, r: 2.2, src: 'ability', tele: true });
          });
        }
      }
      p.throwT = 0.35;
      if (G.audio) G.audio.play('throw');
    } else if (id === 'dash') {
      let dx = p.vx, dz = p.vz; const l = Math.hypot(dx, dz);
      if (l < 0.5) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); } else { dx /= l; dz /= l; }
      p.dash = { dx, dz, t: 0, dur: 0.24, hit: [], fireT: 0, free };
      p.invuln = 0.4;
      if (G.audio) G.audio.play('dash');
    } else if (id === 'turret') {
      const n = p.mods.abilityCount;
      for (let i = 0; i < n; i++) {
        const a = p.yaw + (n === 1 ? 0.9 : (i / (n - 1) - 0.5) * 1.8);
        let tx = p.x + Math.sin(a) * 1.6, tz = p.z + Math.cos(a) * 1.6;
        if (G.world.colliders.blocked(tx, tz, 0.4)) { tx = p.x; tz = p.z; }
        G.weapons.addTurret(tx, tz, {
          dmg: dmgAbility(ab.dmg), dur: ab.duration + p.mods.turretTime, rate: 7 * p.mods.turretRate, tesla: p.mods.teslaTurret,
          boom: p.mods.turretBoom ? dmgAbility(110) : 0, rockets: p.mods.turretRockets ? dmgAbility(55) : 0,
        });
      }
      if (G.audio) G.audio.play('deploy');
    } else if (id === 'singularity') {
      const t = densest(14) || G.zombies.nearest(p.x, p.z, 14);
      const x = t ? t.x : clamp(p.x + Math.sin(p.yaw) * 6, -ARENA + 2, ARENA - 2), z = t ? t.z : clamp(p.z + Math.cos(p.yaw) * 6, -ARENA + 2, ARENA - 2);
      const hole = (hx, hz, k) => C().singularity(hx, hz, {
        R: ab.radius * p.mods.holeR * p.st.area * (k < 1 ? 0.8 : 1), pull: 3.2 * p.mods.holePull, dur: ab.duration,
        dmg: dmgAbility(ab.dmg) * p.mods.holeDmg * k, blastR: 3.2 * Math.sqrt(p.mods.holeR), dps: dmgAbility(ab.dmg) * 0.15 * k, mark: p.mods.holeMark,
        radiate: p.mods.hawking ? (rx, rz, tg) => {
          const dx = tg.x - rx, dz = tg.z - rz, d = Math.hypot(dx, dz) || 1;
          orb(rx + dx / d * 0.6, rz + dz / d * 0.6, dx / d, dz / d, dmgPrimary() * 0.7 * k, false, 'ability');
        } : null,
      });
      hole(x, z, 1);
      if (p.mods.twinHole) {
        // Twin Singularity: a second hole over another crowd, or beside the first
        const far = G.zombies.nearest(p.x, p.z, 16, (e) => (e.x - x) ** 2 + (e.z - z) ** 2 > 36);
        const a = rand(0, TAU);
        const x2 = far ? far.x : clamp(x + Math.cos(a) * 6, -ARENA + 2, ARENA - 2), z2 = far ? far.z : clamp(z + Math.sin(a) * 6, -ARENA + 2, ARENA - 2);
        later(0.25, () => { if (G.mode === 'play') hole(x2, z2, p.mods.twinHole); });
      }
      p.throwT = 0.35;
    } else if (id === 'airstrike') airstrike(false);
    else if (id === 'napalm') napalm(1, false);
    else if (id === 'missiles') {
      // a cast that is not a held trigger (Echo) empties a free half-magazine on its own
      p.freeVolley += Math.ceil(p.ammoMax() * 0.5);
    }
    if (p.hk.ability.length) p.emit('ability', free);
  }

  // ------------------------------------------------- Rivet's missile pods ----
  // While the button is held the pods fire ab.rate missiles a second, alternating shoulders. Let go
  // and they reload after a short pause; empty them and they lock until they are full again.
  // Every magazine's worth of missiles counts as one use of the ability for cards (Surge, Stim...),
  // counted from the first missile so the cards kick in as you open fire.
  function holdUpdate(dt) {
    const max = p.ammoMax();
    // bigger pods (cards, Spare Battery) come loaded
    if (max !== p.lastMax) { if (max > p.lastMax) p.ammo += max - p.lastMax; p.lastMax = max; }
    if (p.ammo > max) p.ammo = max;
    const play = G.mode === 'play';
    if (p.freeVolley > 0 && play && (p.freeT -= dt) <= 0) { p.freeT = 1 / ab.rate; p.freeVolley--; launchMissile(); }
    if (play && p.holdAb && !p.podLock && p.ammo >= 1) {
      p.mslT -= dt;
      while (p.mslT <= 0 && p.ammo >= 1) {
        p.mslT += 1 / ab.rate;
        p.ammo -= 1;
        if (--p.salvoN < 0) {
          p.salvoN = max - 1;
          if (p.sp.surge) p.sp.surgeT = 4;
          if (p.hk.ability.length) p.emit('ability', false);
        }
        launchMissile();
      }
      p.reloadWait = 0.5;
      if (p.ammo < 1) {
        p.podLock = true;
        G.fx.text(p.x, 2.9, p.z, 'RELOADING', '#ffb46a', 16, 1.0);
        if (G.audio) G.audio.play('reload');
        if (p.hk.empty.length) p.emit('empty');
      }
    } else {
      p.mslT = 0;
      if (p.reloadWait > 0) p.reloadWait -= dt;
      else if (p.ammo < max) p.ammo = Math.min(max, p.ammo + max / p.reloadTime() * dt);
    }
    if (p.podLock && p.ammo >= max) { p.podLock = false; if (G.audio) G.audio.play('ready'); }
  }
  // zombies worth a missile: the closest dozen, refreshed a few times a second; missiles take turns
  // across them so a volley spreads out, and a boss in reach draws every third one
  const mslList = [];
  let mslListT = -1, mslIdx = 0;
  function missileTarget() {
    if (G.time - mslListT > 0.2 || G.time < mslListT) {
      mslListT = G.time;
      G.zombies.query(p.x, p.z, 13, mslList);
      for (let i = mslList.length - 1; i >= 0; i--) { const z = mslList[i]; if (z.y < -0.8 || z.state === 'burrow') mslList.splice(i, 1); }
      mslList.sort((a, b) => ((a.x - p.x) ** 2 + (a.z - p.z) ** 2) - ((b.x - p.x) ** 2 + (b.z - p.z) ** 2));
      if (mslList.length > 12) mslList.length = 12;
    }
    const boss = mslList.find((z) => z.boss && z.alive);
    if (boss && p.mslN % 3 === 0) return boss;
    for (let k = 0; k < mslList.length; k++) { const z = mslList[mslIdx++ % mslList.length]; if (z.alive) return z; }
    return null;
  }
  const _pod = new THREE.Vector3();
  function launchMissile() {
    const side = (p.mslSide ^= 1);
    (side ? model.podR : model.podL).getWorldPosition(_pod);
    p.mslN++;
    const t = missileTarget();
    // up and out of the pod, a little forward; with nothing to hit it comes down on the ground ahead
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), sgn = side ? 1 : -1, sx = Math.cos(p.yaw) * sgn, sz = -Math.sin(p.yaw) * sgn;
    const out = rand(1.5, 4.5), fwd = rand(0.5, 3), a = p.yaw + rand(-0.5, 0.5), d = rand(6, 10);
    C().missile(_pod.x, _pod.y, _pod.z, t, {
      vx: fx * fwd + sx * out, vy: rand(5, 8), vz: fz * fwd + sz * out, tx: p.x + Math.sin(a) * d, tz: p.z + Math.cos(a) * d,
      dmg: dmgAbility(ab.dmg) * p.mods.mslDmg, r: ab.radius * p.mods.mslR, cluster: p.mods.mslCluster,
    });
    G.fx.add.spawn(_pod.x, _pod.y + 0.1, _pod.z, 0, 1.5, 0, 0.09, 0.45, 0.1, 4.5, 2.4, 0.8, 1, 0);
    G.fx.smk.spawn(_pod.x, _pod.y, _pod.z, sx * 0.8, 0.8, sz * 0.8, 0.7, 0.2, 0.8, 0.4, 0.4, 0.42, 0.45, 0, 0, 1);
    if (G.audio) G.audio.play('missile');
  }
  p.launchMissile = launchMissile;
  // Autoloader: a zombie killed by a missile puts one back in the pods
  if (ab.hold) p.on('kill', (z, o) => { if (p.mods.autoloader && o.tag === 'msl' && p.ammo < p.ammoMax()) p.ammo = Math.min(p.ammoMax(), p.ammo + 1); });
  function airstrike(second) {
    const t = densest(18) || G.zombies.nearest(p.x, p.z, 18);
    if (second && !t) return;
    const cx = t ? t.x : p.x + Math.sin(p.yaw) * 8, cz = t ? t.z : p.z + Math.cos(p.yaw) * 8;
    const n = ab.count + p.mods.strikeExtra;
    const tele = G.fx.telegraph(cx, cz, 4.6, 0.8, 0xff7a20);
    if (G.audio) G.audio.play('jet');
    for (let i = 0; i < n; i++) {
      later((750 + i * (1300 / n)) / 1000, () => {
        if (G.mode !== 'play' && G.mode !== 'levelup') return;
        const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 4.6;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        C().explode(x, z, ab.radius, dmgAbility(ab.dmg), { src: 'ability', knock: 8, color: [4, 1.5, 0.35] });
        if (p.mods.strikeFire && i % 2 === 0) C().area('fire', x, z, 1.5 * p.st.area, dmgAbility(ab.dmg) * 0.3, 4);
        if (i === n - 1) G.fx.endTelegraph(tele);
      });
    }
    if (p.mods.sortie && !second) later(2.3, () => { if (p.alive && G.mode === 'play') airstrike(true); });
  }
  function napalm(scale, second) {
    const R = ab.radius * p.st.area * scale;
    G.fx.ring(p.x, p.z, 0.5, R, 0.45, 4, 1.4, 0.2);
    G.fx.ring(p.x, p.z, 0.3, R * 0.7, 0.35, 4, 2, 0.4);
    for (let i = 0; i < 60 * G.q.parts; i++) { const a = rand(0, TAU), d = rand(0.6, R); G.fx.fire(p.x + Math.cos(a) * d, 0.2, p.z + Math.sin(a) * d, 1.2); }
    const tmp = [];
    G.zombies.query(p.x, p.z, R, tmp);
    for (const z of tmp) {
      const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || 1;
      C().damageZombie(z, dmgAbility(ab.dmg), { kx: dx / d, kz: dz / d, knock: 6, ignite: 1, burnDps: dmgAbility(ab.dmg) * 0.25, src: 'ability', aoe: true });
    }
    if (p.mods.napalmHeal && tmp.length) p.heal(Math.min(tmp.length, 25) * p.mods.napalmHeal);
    if (p.mods.firewall && !second) {
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; C().area('fire', p.x + Math.cos(a) * R * 0.7, p.z + Math.sin(a) * R * 0.7, 1.6, dmgAbility(ab.dmg) * 0.4 * p.mods.firewallMul, p.mods.firewallTime); }
    }
    G.fx.shake(0.35);
    if (G.audio) G.audio.play('whoosh');
    if (p.mods.aftershock && !second) later(1.0, () => { if (p.alive && G.mode === 'play') napalm(1.3, true); });
  }

  // ------------------------------------------------- timed card effects ----
  function cryoNova() {
    const R = 5.5 * p.st.area, tmp = [];
    G.zombies.query(p.x, p.z, R, tmp);
    if (!tmp.length) { p.sp.cryoT = 0.5; return; }
    p.sp.cryoT = p.sp.cryo;
    G.fx.ring(p.x, p.z, 0.4, R, 0.5, 1.2, 2.6, 5);
    G.fx.ring(p.x, p.z, 0.3, R * 0.6, 0.4, 2, 3.5, 6);
    G.fx.sparks(p.x, 0.6, p.z, 28 * G.q.parts, 1.5, 3, 5, R * 1.6);
    for (const z of tmp) { C().damageZombie(z, dmgSpecial(45), { stun: 2, slow: 0.6, slowT: 3.5, noKnock: true, src: 'special', color: '#aee8ff' }); if (z.alive) C().freeze(z, 2); }
    if (G.audio) G.audio.play('zap');
  }
  function orbitalStrike() {
    const t = densest(16);
    if (!t) { p.sp.orbitalT = 0.6; return; }
    p.sp.orbitalT = p.sp.orbital;
    const x = t.x, z = t.z, R = 3.4;
    const tele = G.fx.telegraph(x, z, R * p.st.area, 0.7, 0xff2a6a);
    later(0.7, () => {
      G.fx.endTelegraph(tele);
      if (G.mode !== 'play') return;
      G.fx.bolt([x, 22, z, x, 0.2, z], 0.9, 6, 1.5, 3.5, 0.35);
      G.fx.bolt([x, 22, z, x, 0.2, z], 0.3, 8, 8, 8, 0.25);
      C().explode(x, z, R, dmgSpecial(240), { src: 'special', knock: 9, color: [5, 1.2, 2.8], heavy: 1.2 });
      G.fx.shake(0.3);
    });
  }
  function stormStrike() {
    const tmp = [];
    G.zombies.query(p.x, p.z, 10, tmp);
    const live = tmp.filter((z) => z.alive && z.y > -1);
    if (!live.length) { p.stormT = 0.3; return; }
    p.stormT = p.mods.storm;
    const z = live[(Math.random() * live.length) | 0];
    G.fx.zap(z.x + rand(-1, 1), 16, z.z + rand(-1, 1), z.x, 0.4, z.z, 0.22, [1.6, 3.6, 7], 0.22);
    C().explode(z.x, z.z, 2.0, dmgPrimary() * 3, { src: 'primary', knock: 5, color: [1.5, 3.5, 6], heavy: 0.7, quiet: true });
    if (G.audio) G.audio.play('thunderZap', z.x, z.z);
  }

  // ------------------------------------------------------------- update ----
  p.update = (dt, input) => {
    const M = model;
    if (!p.alive) {
      p.deathT += dt;
      const k = Math.min(1, p.deathT / 0.6);
      M.root.rotation.x = -k * 1.4; M.root.position.y = 0;
      lantern.intensity = 9 * (1 - k);
      return;
    }
    // ability recharge (a held ability reloads its missile pods instead)
    if (ab.hold) holdUpdate(dt);
    else if (p.charges < p.mods.charges) {
      p.abCd -= dt;
      if (p.abCd <= 0) { p.charges++; p.abCd = p.charges < p.mods.charges ? p.abilityMax() : 0; if (G.audio) G.audio.play('ready'); }
    }
    p.invuln -= dt; p.hurtT -= dt; p.throwT -= dt; p.calmT += dt;
    if (p.st.regen > 0) p.hp = Math.min(p.st.maxHp, p.hp + p.st.regen * dt);

    // special cards and mastery cards that act on a timer
    const S = p.sp;
    if (S.surgeT > 0) S.surgeT -= dt;
    if (S.hasteT > 0) S.hasteT -= dt;
    if (p.hk.tick.length) p.emit('tick', dt);
    S.chainWin -= dt; if (S.chainWin <= 0) { S.chainWin = 0.5; S.chainN = 0; }
    if (S.shield) {
      if (S.shieldT > 0) {
        S.shieldT -= dt;
        if (S.shieldT <= 0) { G.fx.ring(p.x, p.z, 0.4, 1.7, 0.4, 0.8, 2.6, 5); if (G.audio) G.audio.play('ready'); }
      } else if ((S.pulseT -= dt) <= 0) { S.pulseT = 1.6; G.fx.ring(p.x, p.z, 0.75, 1.1, 0.55, 0.35, 1.1, 2.2); }
    }
    if (S.cryo && (S.cryoT -= dt) <= 0) cryoNova();
    if (S.orbital && (S.orbitalT -= dt) <= 0) orbitalStrike();
    if (p.mods.storm && (p.stormT -= dt) <= 0) stormStrike();

    // movement
    if (p.chillT > 0) p.chillT -= dt;
    const maxSp = def.stats.speed * p.st.speed * (S.berserk && lowHp() ? 1.15 : 1) * (S.hasteT > 0 ? 1.25 : 1) * (p.chillT > 0 ? 0.72 : 1);
    let ix = input.x, iz = input.z;
    if (p.dash) {
      const d = p.dash; d.t += dt;
      p.vx = d.dx * 24; p.vz = d.dz * 24;
      const tmp = [];
      G.zombies.query(p.x, p.z, 1.3, tmp);
      for (const z of tmp) if (!d.hit.includes(z)) {
        d.hit.push(z);
        C().damageZombie(z, dmgAbility(ab.dmg), { kx: -d.dz * Math.sign((z.x - p.x) * -d.dz + (z.z - p.z) * d.dx || 1), kz: d.dx * Math.sign((z.x - p.x) * -d.dz + (z.z - p.z) * d.dx || 1), knock: 7, src: 'ability', crit: false });
      }
      d.fireT -= dt;
      if (p.mods.dashFire && d.fireT <= 0) { d.fireT = 0.05; C().area('fire', p.x, p.z, 1.3, dmgAbility(ab.dmg) * 0.35, 3.5); }
      G.fx.add.spawn(p.x, 1, p.z, 0, 0, 0, 0.25, 1.1, 0.3, 2.5, 1.2, 0.8, 0.5, 0);
      if (d.t >= d.dur) {
        p.dash = null;
        const R = ab.radius * p.st.area;
        G.fx.ring(p.x, p.z, 0.4, R, 0.35, 3, 2, 1.2);
        G.fx.dirt(p.x, p.z, 12); G.fx.shake(0.25);
        G.zombies.query(p.x, p.z, R, tmp);
        const stun = p.mods.dashStun;
        for (const z of tmp) { const dx = z.x - p.x, dz = z.z - p.z, dd = Math.hypot(dx, dz) || 1; C().damageZombie(z, dmgAbility(ab.dmg) * 0.7 * p.mods.dashMul, { kx: dx / dd, kz: dz / dd, knock: 12, src: 'ability', aoe: true, stun }); }
        if (stun) {
          // Thunderclap
          G.fx.ring(p.x, p.z, 0.3, R * 1.1, 0.3, 1.6, 3.2, 7);
          for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r2 = rand(1, R); G.fx.zap(p.x + Math.cos(a) * r2, 9, p.z + Math.sin(a) * r2, p.x + Math.cos(a) * r2, 0.3, p.z + Math.sin(a) * r2, 0.12, [1.6, 3.2, 7], 0.16); }
          if (G.audio) G.audio.play('thunderZap');
        }
        if (p.mods.dashZap) {
          const first = G.zombies.nearest(p.x, p.z, 7);
          if (first) C().arc(p.x, 1.2, p.z, first, dmgAbility(ab.dmg) * 0.7, p.mods.dashZap - 1, 5, { src: 'ability', stun: 0.4, width: 0.16 });
        }
        if (p.mods.blink) p.blinkShots = p.mods.blink;
        if (G.audio) G.audio.play('boomSmall');
        p.vx *= 0.2; p.vz *= 0.2;
      }
    } else {
      const il = Math.hypot(ix, iz);
      if (il > 1) { ix /= il; iz /= il; }
      p.vx = damp(p.vx, ix * maxSp, 14, dt); p.vz = damp(p.vz, iz * maxSp, 14, dt);
    }
    p.kx *= Math.exp(-6 * dt); p.kz *= Math.exp(-6 * dt);
    p.x += (p.vx + p.kx) * dt; p.z += (p.vz + p.kz) * dt;
    G.world.collide(p, p.r);
    G.world.clampArena(p, p.r);

    // targeting: closest zombie within range (sticky so the aim does not jitter)
    const range = p.range();
    if (p.target && (!p.target.alive || (p.target.x - p.x) ** 2 + (p.target.z - p.z) ** 2 > (range + 0.6) ** 2)) p.target = null;
    const best = G.zombies.nearest(p.x, p.z, range);
    if (best && (!p.target || (best !== p.target && (best.x - p.x) ** 2 + (best.z - p.z) ** 2 < 0.6 * ((p.target.x - p.x) ** 2 + (p.target.z - p.z) ** 2)))) p.target = best;
    const tgt = p.target;
    const twin = prim.kind === 'twin';
    if (twin) twinTargets(dt, tgt, range);
    const speedNow = Math.hypot(p.vx, p.vz);
    p.moving = speedNow > 1.2;
    p.stillT = speedNow < 0.5 && !p.dash ? p.stillT + dt : 0;
    if (tgt && twin && p.target2) {
      // face between the two targets so both arms can reach
      const t2 = p.target2, d1 = Math.hypot(tgt.x - p.x, tgt.z - p.z) || 1, d2 = Math.hypot(t2.x - p.x, t2.z - p.z) || 1;
      p.aimYaw = Math.atan2((tgt.x - p.x) / d1 + (t2.x - p.x) / d2, (tgt.z - p.z) / d1 + (t2.z - p.z) / d2);
    } else if (tgt) p.aimYaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
    else if (speedNow > 0.4) p.aimYaw = Math.atan2(p.vx, p.vz);
    p.yaw = dampAngle(p.yaw, p.aimYaw, tgt ? 20 : 10, dt);

    // firing
    p.fireCd -= dt;
    const aligned = tgt && Math.abs(angleDiff(p.yaw, p.aimYaw)) < 0.35;
    if (twin) twinUpdate(dt, tgt);
    else if (prim.kind === 'flame') {
      const on = !!tgt && !p.dash;
      if (on !== p.flameOn) { p.flameOn = on; if (G.audio) G.audio.flame(on); }
      if (on) flameTick(dt, tgt);
    } else if (tgt && aligned && p.fireCd <= 0 && !p.dash) {
      p.fireCd = 1 / (prim.rate * rateMul());
      fire(tgt);
    }

    // ---- animation ----
    const sp01 = Math.min(1, speedNow / Math.max(0.1, maxSp));
    p.phase += dt * (5 + speedNow * 1.9) * (sp01 > 0.05 ? 1 : 0);
    M.root.position.set(p.x, 0, p.z);
    M.root.rotation.set(0, p.yaw, 0);
    // legs move relative to facing
    const fwd = (p.vx * Math.sin(p.yaw) + p.vz * Math.cos(p.yaw)) / Math.max(1, maxSp);
    const side = (p.vx * Math.cos(p.yaw) - p.vz * Math.sin(p.yaw)) / Math.max(1, maxSp);
    const sw = Math.sin(p.phase) * 0.85 * sp01;
    M.legL.rotation.set(sw * Math.sign(fwd || 1), 0, side * 0.25 * Math.sin(p.phase));
    M.legR.rotation.set(-sw * Math.sign(fwd || 1), 0, -side * 0.25 * Math.sin(p.phase));
    M.body.position.y = Math.abs(Math.cos(p.phase)) * 0.07 * sp01 + Math.sin(G.time * 2.2) * 0.008;
    p.recoil = Math.max(0, p.recoil - dt * 9);
    M.torso.rotation.set(fwd * 0.16 - p.recoil * 0.08, 0, -side * 0.1);
    if (M.suit) {
      // the arms swing onto their own targets and kick back on every round; the barrels spin
      for (let i = 0; i < 2; i++) {
        const a = p.arms[i], arm = i ? M.armR : M.armL;
        a.rec = Math.max(0, a.rec - dt * 12);
        a.pitch = damp(a.pitch, a.t ? -1.5 : -1.05, 7, dt);
        arm.rotation.set(a.pitch + a.rec * 0.07, a.yaw, 0);
        arm.position.z = M.armZ - a.rec * 0.06;
        (i ? M.barrelsR : M.barrelsL).rotation.y += dt * (1.5 + 34 * p.spin);
      }
      M.shoulder.visible = !!p.mods.shoulder;
      if (p.mods.shoulder) M.shoulder.rotation.y = p.sh.yaw;
      // the chest reactor breathes, and burns hotter as the guns spin up and the pods fire
      const hot = 2.6 + Math.sin(G.time * 2.4) * 0.5 + p.spin * 1.2 + (p.holdAb && !p.podLock ? 1.4 : 0);
      M.coreMat.color.copy(M.coreCol).multiplyScalar(hot);
      M.podMat.color.copy(M.coreCol).multiplyScalar(p.podLock ? 0.25 : 0.6 + 1.4 * (p.ammo / Math.max(1, p.ammoMax())));
    } else {
      M.gun.position.z = 0.3 - p.recoil * 0.12;
      M.armR.rotation.x = -1.25 + p.recoil * 0.15 - (p.throwT > 0 ? Math.sin((0.35 - p.throwT) / 0.35 * Math.PI) * 1.6 : 0);
      M.armL.rotation.x = -1.32 + p.recoil * 0.12;
    }
    M.head.rotation.y = Math.sin(G.time * 0.7) * 0.1;
    if (p.dash) M.root.rotation.x = 0.35;
    // hurt flash
    const hf = Math.max(0, p.hurtT / 0.3);
    for (const m of M.mats) m.emissive.setRGB(hf * 0.9, hf * 0.08, hf * 0.05);

    // lights
    M.lightPt.getWorldPosition(_v);
    spot.position.copy(_v);
    spot.target.position.set(p.x + Math.sin(p.yaw) * 11, 0, p.z + Math.cos(p.yaw) * 11);
    lantern.position.set(p.x, 3.2, p.z + 0.4);

    // HP bar above the head
    const f = p.hp / p.st.maxHp;
    G.fx.bar(p.x, 2.45, p.z, f, 46, f > 0.5 ? '#6dff5a' : f > 0.25 ? '#ffc93a' : '#ff3a2a');
    if (p.tempShield > 0.5) G.fx.bar(p.x, 2.45, p.z, Math.min(1, p.tempShield / p.st.maxHp), 46, '#7fd8ff', 'rgba(0,0,0,.65)', -9);
  };

  p.dispose = () => { scene.remove(model.root, spot, spot.target, lantern); if (G.audio) G.audio.flame(false); };
  p.setVisible = (v) => { model.root.visible = v; spot.visible = v; lantern.visible = v; };
  return p;
}

const C = () => G.combat;

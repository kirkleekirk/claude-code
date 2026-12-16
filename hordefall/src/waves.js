// Wave director: endless scaling waves, a boss every 5th wave, short breathers.
import { G } from './state.js';
import { waveMix, GEARS, ZTYPES, bossFor } from './data.js';
import { weightedPick, chance, rand } from './util.js';
import { mapOf } from './maps.js';

export function createWaves() {
  const W = {
    wave: 0, state: 'idle', toSpawn: 0, spawned: 0, total: 0, spawnT: 0, breakT: 0, bossPending: false, bossT: 0, quietT: 0, stallT: 0,
    scale: { hp: 1, dmg: 1, spd: 1 },
    // the map's toughness, applied on top of the wave curve when zombies spawn (ability damage
    // keeps following the wave curve alone, so a hard map stays hard)
    map: mapOf('city'),
    get remaining() { return W.toSpawn + G.zombies.alive; },
    get isBoss() { return W.wave % 5 === 0; },
    start() { W.wave = 0; W.next(); },
    next() {
      W.wave++;
      const w = W.wave, k = w - 1, late = Math.max(0, k - 8);
      const M = W.map = mapOf(G.run && G.run.map);
      // Gentle until wave 9, then the night turns: health and damage compound every wave, so
      // even a fully upgraded survivor is overrun somewhere past wave 20.
      W.scale = {
        hp: (1 + 0.2 * k + 0.012 * k * k) * Math.pow(1.075, late),
        dmg: (1 + 0.07 * k) * Math.pow(1.035, late),
        spd: 1 + Math.min(0.45, 0.015 * k + 0.01 * Math.max(0, k - 14)),
      };
      let total = Math.round((12 + 6 * w + Math.pow(w, 1.5)) * M.count);
      W.bossPending = W.isBoss; W.bossT = 2.5;
      if (W.isBoss) total = Math.round(total * 0.55);
      W.total = total + (W.isBoss ? 1 : 0); W.toSpawn = total; W.spawned = 0;
      W.spawnT = 1.4; W.state = 'active';
      if (G.run) G.run.wave = w;
      if (G.player && G.player.hk.wave.length) G.player.emit('wave');
      if (G.ui) {
        if (W.isBoss) G.ui.banner(`WAVE ${w}`, 'Something big is coming...', 2.6, true);
        else G.ui.banner(`WAVE ${w}`, w === 1 ? 'Survive the night' : `${total} undead approaching`, 2.2);
        // past this survivor's record: every wave from here pays the new-best bonus
        if (G.run && G.run.rec > 0 && w === G.run.rec + 1) G.ui.banner('NEW BEST', `+${Math.round(GEARS.record * (G.run.gearMul || 1))} gears for every wave from here`, 2.4);
      }
      if (G.audio) G.audio.play(W.isBoss ? 'bossWave' : 'wave');
      if (G.audio) G.audio.setIntensity(W.isBoss ? 2 : 1);
    },
    update(dt) {
      if (W.state === 'active') {
        const p = G.player;
        const M = W.map, cap = Math.min(150, Math.round((26 + W.wave * 7) * M.count));
        W.spawnT -= dt;
        if (W.toSpawn > 0 && W.spawnT <= 0 && G.zombies.alive < cap) {
          W.spawnT = Math.max(0.16, 1.05 - W.wave * 0.05) * rand(0.7, 1.3) / M.count;
          const group = chance(0.22) ? Math.min(W.toSpawn, 3 + ((Math.random() * 4) | 0)) : 1;
          const [gx, gz] = G.zombies.findSpawn(p.x, p.z, 13, 20);
          const mix = waveMix(W.wave), types = Object.keys(mix);
          for (let i = 0; i < group; i++) {
            let type = weightedPick(types, (t) => mix[t]);
            if (ZTYPES[type].cap && G.zombies.countAlive(type) >= ZTYPES[type].cap) type = 'walker';
            const elite = W.wave >= M.eliteFrom && chance(Math.min(0.16, (W.wave - M.eliteFrom + 1) * 0.008) * M.elite);
            const x = gx + (group > 1 ? rand(-2, 2) : 0), z = gz + (group > 1 ? rand(-2, 2) : 0);
            if (G.world.colliders.blocked(x, z, 0.5)) continue;
            G.zombies.spawn(type, x, z, { elite });
            W.toSpawn--; W.spawned++;
          }
        }
        if (W.bossPending) {
          W.bossT -= dt;
          if (W.bossT <= 0) {
            W.bossPending = false;
            const [bx, bz] = G.zombies.findSpawn(p.x, p.z, 10, 14);
            const boss = G.zombies.spawnBoss(bx, bz, bossFor(W.wave));
            if (G.ui) G.ui.bossSpawn(boss);
          }
        }
        // stragglers: point at the last few and pull any that are lost back into the fight
        if (W.toSpawn <= 0 && !W.bossPending && G.zombies.alive > 0 && G.zombies.alive <= 4) {
          W.quietT += dt; W.stallT += dt;
          // a last resort for a wave that will not end (a zombie wedged or tunnelling in place, a
          // boss stuck far behind props): bring them back to the survivor
          const stalled = W.stallT > 30;
          for (const z of G.zombies.list) {
            if (!z.alive) continue;
            G.fx.arrow(z.x, z.z, z.boss ? '#ff2a2a' : '#ff6a4a');
            const d = Math.hypot(z.x - p.x, z.z - p.z);
            z.farT = d > 14 ? (z.farT || 0) + dt : 0;
            if (z.boss) { if (z.farT > 15) { z.farT = 0; G.zombies.relocate(z, 8, 11); } }
            else if ((W.quietT > 12 && d > 11) || stalled) G.zombies.relocate(z, 8, 11);
          }
          if (W.quietT > 12) W.quietT = 0;
          if (stalled) W.stallT = 0;
        } else { W.quietT = 0; W.stallT = 0; }
        if (W.toSpawn <= 0 && !W.bossPending && G.zombies.alive <= 0) {
          // a short breather to pull in the gems, then the prepare phase deals this wave's cards
          W.state = 'break'; W.breakT = 1.5;
          if (G.ui) G.ui.waveCleared(W.wave);
          if (G.audio) { G.audio.play('clear'); G.audio.setIntensity(0); }
          if (G.pickups) { G.pickups.vacuumAll(); G.pickups.collectCrates(); }
          const p = G.player;
          if (p) {
            p.heal(p.st.maxHp * (0.08 + p.sp.medic));
            if (p.sp.supply && !W.isBoss && W.wave % p.sp.supply === 0) supplyDrop();
            if (p.hk.clear.length) p.emit('clear');
          }
        }
      } else if (W.state === 'break') {
        W.breakT -= dt;
        if (W.breakT <= 0) { W.state = 'prep'; if (W.onPrepare) W.onPrepare(); else W.ready(); }
      } else if (W.state === 'count') {
        W.breakT -= dt;
        if (W.breakT <= 0) W.next();
      }
    },
    onKill() { W.quietT = 0; W.stallT = 0; },
    // the prepare phase is over: a short countdown, then the next wave
    ready() { W.state = 'count'; W.breakT = 2.4; if (G.ui) G.ui.banner(`WAVE ${W.wave + 1}`, W.isBossNext ? 'Something big is coming...' : 'Get ready', 2.0, W.isBossNext); },
    get isBossNext() { return (W.wave + 1) % 5 === 0; },
  };
  // Supply Line: a crate comes with the wave's cards
  function supplyDrop() {
    G.run.pendingCrates = (G.run.pendingCrates || 0) + 1;
    if (G.ui) G.ui.banner('SUPPLY LINE', 'A crate arrives with your cards', 1.8);
  }
  return W;
}

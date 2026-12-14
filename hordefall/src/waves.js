// Wave director: endless scaling waves, a boss every 5th wave, short breathers.
import { G, ARENA } from './state.js';
import { waveMix, GEARS, ZTYPES, bossFor } from './data.js';
import { weightedPick, chance, rand, clamp } from './util.js';

export function createWaves() {
  const W = {
    wave: 0, state: 'idle', toSpawn: 0, spawned: 0, total: 0, spawnT: 0, breakT: 0, bossPending: false, bossT: 0, quietT: 0,
    scale: { hp: 1, dmg: 1, spd: 1 },
    get remaining() { return W.toSpawn + G.zombies.alive; },
    get isBoss() { return W.wave % 5 === 0; },
    start() { W.wave = 0; W.next(); },
    next() {
      W.wave++;
      const w = W.wave, k = w - 1, late = Math.max(0, k - 8);
      // Gentle until wave 9, then the night turns: health and damage compound every wave, so
      // even a fully upgraded survivor is overrun somewhere past wave 20.
      W.scale = {
        hp: (1 + 0.2 * k + 0.012 * k * k) * Math.pow(1.075, late),
        dmg: (1 + 0.07 * k) * Math.pow(1.035, late),
        spd: 1 + Math.min(0.45, 0.015 * k + 0.01 * Math.max(0, k - 14)),
      };
      let total = Math.round(12 + 6 * w + Math.pow(w, 1.5));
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
        if (G.run && G.run.rec > 0 && w === G.run.rec + 1) G.ui.banner('NEW BEST', `+${GEARS.record} gears for every wave from here`, 2.4);
      }
      if (G.audio) G.audio.play(W.isBoss ? 'bossWave' : 'wave');
      if (G.audio) G.audio.setIntensity(W.isBoss ? 2 : 1);
    },
    update(dt) {
      if (W.state === 'active') {
        const p = G.player;
        const cap = Math.min(150, 26 + W.wave * 7);
        W.spawnT -= dt;
        if (W.toSpawn > 0 && W.spawnT <= 0 && G.zombies.alive < cap) {
          W.spawnT = Math.max(0.16, 1.05 - W.wave * 0.05) * rand(0.7, 1.3);
          const group = chance(0.22) ? Math.min(W.toSpawn, 3 + ((Math.random() * 4) | 0)) : 1;
          const [gx, gz] = G.zombies.findSpawn(p.x, p.z, 13, 20);
          const mix = waveMix(W.wave), types = Object.keys(mix);
          for (let i = 0; i < group; i++) {
            let type = weightedPick(types, (t) => mix[t]);
            if (ZTYPES[type].cap && G.zombies.countAlive(type) >= ZTYPES[type].cap) type = 'walker';
            const elite = W.wave >= 5 && chance(Math.min(0.16, (W.wave - 4) * 0.008));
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
          W.quietT += dt;
          for (const z of G.zombies.list) {
            if (!z.alive) continue;
            G.fx.arrow(z.x, z.z, z.boss ? '#ff2a2a' : '#ff6a4a');
            if (W.quietT > 12 && !z.boss && Math.hypot(z.x - p.x, z.z - p.z) > 11) G.zombies.relocate(z, 8, 11);
          }
          if (W.quietT > 12) W.quietT = 0;
        } else W.quietT = 0;
        if (W.toSpawn <= 0 && !W.bossPending && G.zombies.alive <= 0) {
          W.state = 'break'; W.breakT = 4.2;
          if (G.ui) G.ui.waveCleared(W.wave);
          if (G.audio) { G.audio.play('clear'); G.audio.setIntensity(0); }
          if (G.pickups) G.pickups.vacuumAll();
          const p = G.player;
          if (p) {
            p.heal(p.st.maxHp * (0.08 + p.sp.medic));
            if (p.sp.supply && !W.isBoss && W.wave % p.sp.supply === 0) supplyDrop(p);
            if (p.hk.clear.length) p.emit('clear');
          }
        }
      } else if (W.state === 'break') {
        W.breakT -= dt;
        if (W.breakT <= 0) W.next();
      }
    },
    onKill() { W.quietT = 0; },
  };
  // Supply Line: a crate lands a few steps from the survivor
  function supplyDrop(p) {
    for (let i = 0; i < 12; i++) {
      const a = rand(0, Math.PI * 2), d = rand(3, 5);
      const x = clamp(p.x + Math.cos(a) * d, -ARENA + 2, ARENA - 2), z = clamp(p.z + Math.sin(a) * d, -ARENA + 2, ARENA - 2);
      if (!G.world.colliders.blocked(x, z, 0.9)) { G.pickups.drop('crate', x, z); return; }
    }
    G.pickups.drop('crate', p.x, p.z);
  }
  return W;
}

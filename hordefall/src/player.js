// The survivor: movement, auto-aim + auto-fire primary, ability, damage, XP.
import * as THREE from 'three';
import { G, ARENA, vibrate, later } from './state.js';
import { buildHero } from './models.js';
import { rand, clamp, damp, dampAngle, angleDiff, TAU, chance } from './util.js';

export const xpFor = (L) => Math.round(3 + 2.6 * L + 0.5 * Math.pow(L, 1.8));
const _v = new THREE.Vector3();

export function createPlayer(scene, def, perks = {}) {
  const model = buildHero(def.look);
  scene.add(model.root);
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
    },
    cards: {}, hp: 0, abCd: 0, charges: 1, shotN: 0, dash: null, flameOn: false, flameTick: 0, throwT: 0, deathT: 0,
    auraSlow: 0, auraR: 0,
  };
  p.hp = p.st.maxHp;

  const prim = def.primary, ab = def.ability;
  p.range = () => prim.range * p.mods.range;
  p.abilityMax = () => ab.cd * (1 - Math.min(0.6, p.st.cdr));
  p.abilityReady = () => p.charges > 0 && !p.dash;

  p.heal = (v, silent) => {
    if (!p.alive || v <= 0) return;
    const before = p.hp; p.hp = Math.min(p.st.maxHp, p.hp + v);
    if (!silent && p.hp > before + 0.5) { G.fx.heal(p.x, p.z); G.fx.number(p.x, 2.4, p.z, p.hp - before, '#7dff7a'); }
  };
  p.knock = (dx, dz, f) => { const d = Math.hypot(dx, dz) || 1; p.kx += dx / d * f; p.kz += dz / d * f; };
  p.takeDamage = (amount, src, dot = false) => {
    if (!p.alive || G.mode !== 'play') return;
    if (!dot && (p.invuln > 0 || p.dash)) return;
    amount *= 1 - Math.min(0.75, p.st.armor);
    p.hp -= amount; p.hurtT = 0.3;
    if (!dot) {
      p.invuln = 0.22;
      G.fx.shake(0.14); vibrate(22);
      G.fx.number(p.x, 2.5, p.z, amount, '#ff4a3a');
      if (G.audio) G.audio.play('hurt');
      if (G.post) G.post.hurt(Math.min(1, amount / 20));
    }
    if (p.hp <= 0) { p.hp = 0; die(); }
  };
  function die() {
    p.alive = false; p.deathT = 0; p.dash = null;
    G.fx.gore(p.x, p.z, 1.2); G.fx.shake(0.6); vibrate([80, 60, 200]);
    if (G.audio) { G.audio.play('playerdie'); G.audio.flame(false); }
    spot.intensity = 0;
  }
  p.addXP = (v) => {
    const run = G.run; run.xp += v * p.st.xpGain;
    while (run.xp >= run.xpNext) { run.xp -= run.xpNext; run.level++; run.xpNext = xpFor(run.level); run.pendingLevels++; }
  };

  // ------------------------------------------------------------ weapons ----
  const muzzlePos = new THREE.Vector3();
  function muzzle() { model.muzzle.getWorldPosition(muzzlePos); return muzzlePos; }
  const dmgPrimary = () => prim.dmg * p.st.pDmg * p.st.dmgAll * p.mods.dmg;
  const dmgAbility = (base) => base * p.st.aDmg * p.st.dmgAll;

  function fire(target) {
    const m = muzzle();
    const dx0 = target.x - m.x, dz0 = target.z - m.z, d0 = Math.hypot(dx0, dz0) || 1;
    const baseA = Math.atan2(dz0 / d0, dx0 / d0);
    const range = p.range() + 1.5;
    p.recoil = 1; p.shotN++;
    if (prim.kind === 'bullet') {
      const n = prim.pellets + p.mods.pellets + p.st.multishot;
      const fan = [];
      if (prim.pellets > 1) {
        const tot = prim.spread * (1 + p.mods.pellets * 0.05);
        for (let i = 0; i < n; i++) fan.push(baseA + (n === 1 ? 0 : (i / (n - 1) - 0.5) * tot) + rand(-0.05, 0.05));
      } else {
        for (let i = 0; i < n; i++) fan.push(baseA + (i - (n - 1) / 2) * 0.13 + rand(-prim.spread, prim.spread) * 0.5);
        if (p.mods.doubleTap && p.shotN % p.mods.doubleTap === 0) { fan.push(baseA - 0.16, baseA + 0.16); }
      }
      const dmg = dmgPrimary();
      for (const a of fan) {
        C().bullet(m.x, 1.25, m.z, Math.cos(a), Math.sin(a), {
          speed: prim.speed * rand(0.95, 1.05), dmg, pierce: p.mods.pierce, range, knock: prim.knock, color: prim.color, width: prim.width,
          len: prim.pellets > 1 ? 1.1 : 1.8, ignite: p.mods.ignite, burnDps: dmg * 0.7, pointBlank: p.mods.pointBlank, src: 'primary',
        });
      }
      G.fx.muzzle(m.x, 1.25, m.z, dx0 / d0, dz0 / d0, prim.color[0], prim.color[1], prim.color[2], prim.pellets > 1 ? 1.5 : 1);
      const side = { x: -dz0 / d0, z: dx0 / d0 };
      G.fx.shell(m.x - dx0 / d0 * 0.5, 1.3, m.z - dz0 / d0 * 0.5, side);
      if (prim.pellets > 1) G.fx.shake(0.06);
    } else if (prim.kind === 'arc') {
      let dmg = dmgPrimary(), width = 0.13, mega = false;
      if (p.mods.capacitor && p.shotN % p.mods.capacitor === 0) { dmg *= 4; width = 0.3; mega = true; }
      const hit = C().arc(m.x, 1.3, m.z, target, dmg, prim.chain + p.mods.chain, prim.chainRange, { slow: p.mods.slowOnHit, width });
      if (mega) C().explode(target.x, target.z, 2.6, dmg * 0.6, { color: [1.5, 3.5, 6], src: 'primary', knock: 6 });
      for (let i = 0; i < p.st.multishot + p.mods.extraTargets; i++) {
        const t2 = G.zombies.nearest(p.x, p.z, p.range(), (e) => !hit.includes(e));
        if (t2) hit.push(...C().arc(m.x, 1.3, m.z, t2, dmg * 0.8, prim.chain + p.mods.chain, prim.chainRange, { slow: p.mods.slowOnHit }));
      }
      G.fx.muzzle(m.x, 1.3, m.z, dx0 / d0, dz0 / d0, 1.4, 3.6, 6.5, 0.8);
    } else if (prim.kind === 'rail') {
      const dmg = dmgPrimary();
      let hits = C().rail(m.x, m.z, dx0 / d0, dz0 / d0, range, dmg, { color: prim.color, knock: prim.knock });
      const all = [...hits];
      let from = hits.length ? hits[hits.length - 1] : null;
      for (let r = 0; r < p.mods.ricochet && from; r++) {
        const nx = G.zombies.nearest(from.x, from.z, 10, (e) => !all.includes(e));
        if (!nx) break;
        const ddx = nx.x - from.x, ddz = nx.z - from.z, dd = Math.hypot(ddx, ddz) || 1;
        hits = C().rail(from.x, from.z, ddx / dd, ddz / dd, 10, dmg * 0.75, { color: prim.color, skip: all });
        all.push(...hits); from = hits.length ? hits[hits.length - 1] : null;
      }
      for (let i = 0; i < p.mods.extraTargets + p.st.multishot; i++) {
        const t2 = G.zombies.nearest(p.x, p.z, p.range(), (e) => !all.includes(e));
        if (!t2) break;
        const ddx = t2.x - m.x, ddz = t2.z - m.z, dd = Math.hypot(ddx, ddz) || 1;
        all.push(...C().rail(m.x, m.z, ddx / dd, ddz / dd, range, dmg, { color: prim.color }));
      }
      G.fx.muzzle(m.x, 1.25, m.z, dx0 / d0, dz0 / d0, 6, 1.5, 1.2, 1.6);
      G.fx.shake(0.12);
    }
    if (G.audio) G.audio.play(prim.sound);
  }

  function flameTick(dt, target) {
    const m = muzzle();
    let dx = Math.sin(p.yaw), dz = Math.cos(p.yaw);
    const range = p.range(), cone = prim.cone * p.mods.cone;
    p.flameTick -= dt;
    if (p.flameTick <= 0) {
      p.flameTick = 1 / (prim.rate * p.st.fireRate * p.mods.rate);
      const dmg = dmgPrimary();
      C().flame(m.x, m.z, dx, dz, range, cone, dmg, { burnDps: dmg * 0.9 });
      for (let i = 0; i < p.st.multishot; i++) {
        const a = p.yaw + (i % 2 ? 1 : -1) * (cone * 1.6) * (1 + (i >> 1));
        C().flame(m.x, m.z, Math.sin(a), Math.cos(a), range * 0.8, cone * 0.8, dmg * 0.7, { burnDps: dmg * 0.7 });
      }
    }
    const n = Math.ceil(4 * G.q.parts);
    for (let i = 0; i < n; i++) {
      const a = p.yaw + rand(-cone, cone) * 0.8, sp = range * rand(2.0, 2.7);
      G.fx.add.spawn(m.x, 1.2, m.z, Math.sin(a) * sp + p.vx, rand(-0.3, 0.6), Math.cos(a) * sp + p.vz, rand(0.3, 0.42), rand(0.25, 0.4), rand(1.1, 1.7), 4, rand(1.0, 1.8), 0.25, 0.9, 0, -2, 2.2, rand(-3, 3));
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
  p.useAbility = () => {
    if (!p.alive || !p.abilityReady() || G.mode !== 'play') return false;
    p.charges--;
    if (p.charges < p.mods.charges && p.abCd <= 0) p.abCd = p.abilityMax();
    const id = ab.id;
    vibrate(15);
    if (id === 'grenade') {
      for (let i = 0; i < p.mods.abilityCount; i++) {
        const t = densest(14) || G.zombies.nearest(p.x, p.z, 14);
        const tx = t ? t.x + rand(-1, 1) * i : p.x + Math.sin(p.yaw) * 7, tz = t ? t.z + rand(-1, 1) * i : p.z + Math.cos(p.yaw) * 7;
        later((i * 140) / 1000, () => {
          if (!p.alive) return;
          C().lob('grenade', p.x, p.z, tx, tz, { dmg: dmgAbility(ab.dmg), r: ab.radius, cluster: p.mods.cluster, y: 1.6 });
        });
      }
      p.throwT = 0.35;
      if (G.audio) G.audio.play('throw');
    } else if (id === 'dash') {
      let dx = p.vx, dz = p.vz; const l = Math.hypot(dx, dz);
      if (l < 0.5) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); } else { dx /= l; dz /= l; }
      p.dash = { dx, dz, t: 0, dur: 0.24, hit: [], fireT: 0 };
      p.invuln = 0.4;
      if (G.audio) G.audio.play('dash');
    } else if (id === 'turret') {
      for (let i = 0; i < p.mods.abilityCount; i++) {
        const a = p.yaw + (i === 0 ? 0.9 : -0.9);
        let tx = p.x + Math.sin(a) * 1.6, tz = p.z + Math.cos(a) * 1.6;
        if (G.world.colliders.blocked(tx, tz, 0.4)) { tx = p.x; tz = p.z; }
        G.weapons.addTurret(tx, tz, { dmg: dmgAbility(ab.dmg), dur: ab.duration + p.mods.turretTime, rate: 7 * p.mods.turretRate, tesla: p.mods.teslaTurret });
      }
      if (G.audio) G.audio.play('deploy');
    } else if (id === 'airstrike') {
      const t = densest(18) || G.zombies.nearest(p.x, p.z, 18);
      const cx = t ? t.x : p.x + Math.sin(p.yaw) * 8, cz = t ? t.z : p.z + Math.cos(p.yaw) * 8;
      const n = ab.count + p.mods.strikeExtra;
      const tele = G.fx.telegraph(cx, cz, 4.6, 0.8, 0xff7a20);
      if (G.audio) G.audio.play('jet');
      for (let i = 0; i < n; i++) {
        later((750 + i * (1300 / n)) / 1000, () => {
          if (G.mode !== 'play' && G.mode !== 'levelup') return;
          const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 4.6;
          C().explode(cx + Math.cos(a) * d, cz + Math.sin(a) * d, ab.radius, dmgAbility(ab.dmg), { src: 'ability', knock: 8, color: [4, 1.5, 0.35] });
          if (i === n - 1) G.fx.endTelegraph(tele);
        });
      }
    } else if (id === 'napalm') {
      const R = ab.radius * p.st.area;
      G.fx.ring(p.x, p.z, 0.5, R, 0.45, 4, 1.4, 0.2);
      G.fx.ring(p.x, p.z, 0.3, R * 0.7, 0.35, 4, 2, 0.4);
      for (let i = 0; i < 60 * G.q.parts; i++) { const a = rand(0, TAU), d = rand(0.6, R); G.fx.fire(p.x + Math.cos(a) * d, 0.2, p.z + Math.sin(a) * d, 1.2); }
      const tmp = [];
      G.zombies.query(p.x, p.z, R, tmp);
      for (const z of tmp) {
        const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || 1;
        C().damageZombie(z, dmgAbility(ab.dmg), { kx: dx / d, kz: dz / d, knock: 6, ignite: 1, burnDps: dmgAbility(ab.dmg) * 0.25, src: 'ability' });
      }
      if (p.mods.firewall) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; C().area('fire', p.x + Math.cos(a) * R * 0.7, p.z + Math.sin(a) * R * 0.7, 1.6, dmgAbility(ab.dmg) * 0.4, 5); }
      G.fx.shake(0.35);
      if (G.audio) G.audio.play('whoosh');
    }
    return true;
  };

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
    // ability recharge
    if (p.charges < p.mods.charges) {
      p.abCd -= dt;
      if (p.abCd <= 0) { p.charges++; p.abCd = p.charges < p.mods.charges ? p.abilityMax() : 0; if (G.audio) G.audio.play('ready'); }
    }
    p.invuln -= dt; p.hurtT -= dt; p.throwT -= dt;
    if (p.st.regen > 0) p.hp = Math.min(p.st.maxHp, p.hp + p.st.regen * dt);

    // movement
    const maxSp = def.stats.speed * p.st.speed;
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
        for (const z of tmp) { const dx = z.x - p.x, dz = z.z - p.z, dd = Math.hypot(dx, dz) || 1; C().damageZombie(z, dmgAbility(ab.dmg) * 0.7, { kx: dx / dd, kz: dz / dd, knock: 12, src: 'ability' }); }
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
    const speedNow = Math.hypot(p.vx, p.vz);
    if (tgt) p.aimYaw = Math.atan2(tgt.x - p.x, tgt.z - p.z);
    else if (speedNow > 0.4) p.aimYaw = Math.atan2(p.vx, p.vz);
    p.yaw = dampAngle(p.yaw, p.aimYaw, tgt ? 20 : 10, dt);

    // firing
    p.fireCd -= dt;
    const aligned = tgt && Math.abs(angleDiff(p.yaw, p.aimYaw)) < 0.35;
    if (prim.kind === 'flame') {
      const on = !!tgt && !p.dash;
      if (on !== p.flameOn) { p.flameOn = on; if (G.audio) G.audio.flame(on); }
      if (on) flameTick(dt, tgt);
    } else if (tgt && aligned && p.fireCd <= 0 && !p.dash) {
      p.fireCd = 1 / (prim.rate * p.st.fireRate * p.mods.rate);
      fire(tgt);
    }

    // ---- animation ----
    const sp01 = Math.min(1, speedNow / maxSp);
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
    M.gun.position.z = 0.3 - p.recoil * 0.12;
    M.armR.rotation.x = -1.25 + p.recoil * 0.15 - (p.throwT > 0 ? Math.sin((0.35 - p.throwT) / 0.35 * Math.PI) * 1.6 : 0);
    M.armL.rotation.x = -1.32 + p.recoil * 0.12;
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
  };

  p.dispose = () => { scene.remove(model.root, spot, spot.target, lantern); if (G.audio) G.audio.flame(false); };
  p.setVisible = (v) => { model.root.visible = v; spot.visible = v; lantern.visible = v; };
  return p;
}

const C = () => G.combat;

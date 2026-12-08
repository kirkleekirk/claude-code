// Projectiles, hit detection, damage, explosions, ground hazards and kill rewards.
import * as THREE from 'three';
import { G, ARENA, vibrate, later } from './state.js';
import { rand, chance, segPointDist2, TAU, clamp } from './util.js';
import { GEO } from './models.js';
import { makeDiscTexture } from './textures.js';

export function createCombat(scene) {
  const shots = [];      // player bullets / pellets
  const lobs = [];       // grenades, bomblets, molotovs, spit, rockets
  const areas = [];      // fire / acid pools
  const mines = [];
  const near = [];

  // ---- mesh pools ----
  const pools = {};
  const mkPool = (kind, geo, mat, scale) => { pools[kind] = { geo, mat, scale, free: [] }; };
  mkPool('grenade', GEO.sph, new THREE.MeshStandardMaterial({ color: 0x2a3220, roughness: 0.5, metalness: 0.4 }), 0.24);
  mkPool('bomblet', GEO.sph, new THREE.MeshStandardMaterial({ color: 0x3a3a2a, roughness: 0.5 }), 0.16);
  mkPool('molotov', GEO.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.55, 0.15).multiplyScalar(3) }), 0.16);
  mkPool('spit', GEO.sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1, 0.15).multiplyScalar(3) }), 0.3);
  mkPool('rocket', GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.4, metalness: 0.6 }), 0.14);
  mkPool('mine', GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x2b3024, roughness: 0.6, metalness: 0.4 }), 0.5);
  const mineLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.1, 0.05).multiplyScalar(5) });
  function takeMesh(kind) {
    const p = pools[kind];
    let m = p.free.pop();
    if (!m) {
      m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true;
      if (kind === 'rocket') m.scale.set(0.14, 0.55, 0.14);
      else if (kind === 'molotov') m.scale.set(0.12, 0.32, 0.12);
      else if (kind === 'mine') { m.scale.set(0.5, 0.1, 0.5); const led = new THREE.Mesh(GEO.sph, mineLedMat); led.scale.set(0.25, 1.2, 0.25); led.position.y = 0.6; m.add(led); m.userData.led = led; }
      else m.scale.setScalar(p.scale);
      scene.add(m);
    }
    m.visible = true; return m;
  }
  function freeMesh(kind, m) { m.visible = false; pools[kind].free.push(m); }

  // ground hazard discs
  const discTex = makeDiscTexture(128);
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
  const discs = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.visible = false; m.renderOrder = 3; scene.add(m); discs.push(m);
  }

  const P = () => G.player;
  const C = {
    shots, lobs, areas, mines,
    clear() {
      shots.length = 0;
      for (const l of lobs) if (l.mesh) freeMesh(l.kind, l.mesh);
      lobs.length = 0;
      for (const a of areas) if (a.disc) a.disc.visible = false;
      areas.length = 0;
      for (const m of mines) freeMesh('mine', m.mesh);
      mines.length = 0;
    },

    // ---------------------------------------------------------- damage ----
    damageZombie(z, amount, o = {}) {
      if (!z.alive || amount <= 0) return 0;
      const p = P();
      if (z.state === 'rise' && z.y < -1.2) amount *= 0.5;
      if (p && o.src !== 'bloater' && o.src !== 'nuke') amount *= p.dmgVs(z);
      if (z.markT > G.time) amount *= 1 + z.markK;
      if (o.src === 'primary' && p && p.mods.execute && !z.boss && (z.hp - amount) / z.maxHp < p.mods.execute) amount = Math.max(amount, z.hp);
      z.hp -= amount; z.flash = Math.max(z.flash, o.silent || o.burn ? 0.3 : 1);
      if (G.run) G.run.damageDealt += amount;
      if (!o.silent || o.crit) G.fx.number(z.x, 2.1 * z.scale * (z.boss ? 1.6 : 1), z.z, amount, o.crit ? '#ffd23a' : (o.color || '#ffffff'), !!o.crit);
      else if (o.burn && chance(0.35)) G.fx.number(z.x, 2.0 * z.scale, z.z, amount, '#ff9a3a', false);
      if (!o.noKnock && o.knock) {
        const k = o.knock / Math.sqrt(z.mass);
        z.kx += (o.kx || 0) * k * 4; z.kz += (o.kz || 0) * k * 4;
      }
      if (o.ignite && chance(o.ignite)) { z.burnT = 3.2; z.burnDps = Math.max(z.burnDps, (o.burnDps || 6) * (p ? p.mods.burnMult : 1) * (G.waves ? Math.sqrt(G.waves.scale.hp) : 1)); }
      if (o.slow) { z.slowT = Math.max(z.slowT, o.slowT || 1.5); z.slowK = Math.max(z.slowK, o.slow); }
      if (o.stun && !z.boss) z.stunT = Math.max(z.stunT, o.stun);
      if (!o.burn && !o.noBlood) G.fx.blood(z.x, 1.1 * z.scale, z.z, o.kx || rand(-1, 1), o.kz || rand(-1, 1), o.crit ? 9 : 4, z.boss ? 1.6 : 1);
      if (!o.burn && G.audio) G.audio.play(o.crit ? 'crit' : 'hit', z.x, z.z);
      if (z.hp <= 0) C.killZombie(z, o);
      return amount;
    },

    killZombie(z, o = {}) {
      if (!z.alive) return;
      z.alive = false; z.deadT = 0; z.hp = 0; z.fuse = -1;
      G.zombies.alive--;
      const p = P(), run = G.run;
      if (z.d.explode) {
        G.fx.gore(z.x, z.z, 1.4, [0.35, 0.3, 0.03]);
        C.explode(z.x, z.z, z.d.explode.r, z.d.explode.dmg * (G.waves ? G.waves.scale.dmg : 1), { hurtsPlayer: true, color: [3, 2.6, 0.4], knock: 10, src: 'bloater', zombieDmgMul: 2.5 });
      } else G.fx.gore(z.x, z.z, z.boss ? 3 : z.scale);
      if (G.audio) G.audio.play(z.boss ? 'bossdie' : 'death', z.x, z.z);
      // rewards
      if (G.pickups) {
        G.pickups.dropXP(z.x, z.z, z.xp);
        const r = Math.random(), lowHp = p ? 1 - p.hp / p.st.maxHp : 0;
        if (z.boss) {
          G.pickups.drop('crate', z.x, z.z);
          for (let i = 0; i < 8; i++) G.pickups.dropXP(z.x + rand(-2, 2), z.z + rand(-2, 2), 5);
        } else if (z.elite) {
          G.pickups.drop(chance(0.5) ? 'health' : 'magnet', z.x, z.z);
        } else if (r < 0.010 + lowHp * 0.02) G.pickups.drop('health', z.x, z.z);
        else if (r < 0.0135 + lowHp * 0.02) G.pickups.drop('magnet', z.x, z.z);
        else if (r < 0.0155 + lowHp * 0.02) G.pickups.drop('nuke', z.x, z.z);
      }
      if (run) {
        run.kills++; run.combo++; run.comboT = 2.5; if (run.combo > run.bestCombo) run.bestCombo = run.combo;
        if (z.boss) run.bossesKilled++;
      }
      if (p && p.st.lifesteal > 0) p.heal(p.st.lifesteal, true);
      // Chain Reaction: the corpse goes off a moment later (budgeted so a crowd cannot cascade forever)
      if (p && p.sp.chain && o.src !== 'nuke' && p.sp.chainN < 8 && chance(p.sp.chain)) {
        p.sp.chainN++;
        const x = z.x, zz = z.z, dmg = z.maxHp * 0.35 + 25 * p.st.aDmg * p.st.dmgAll;
        later(0.1, () => { if (G.mode === 'play') C.explode(x, zz, 2.3, dmg, { src: 'chain', color: [3.5, 1.2, 4.5], knock: 7, heavy: 0.6 }); });
      }
      if (p && p.mods.burnSpread && z.burnT > 0) {
        G.zombies.query(z.x, z.z, 2.8, near);
        for (const o2 of near) if (o2 !== z) { o2.burnT = 3.2; o2.burnDps = Math.max(o2.burnDps, z.burnDps); }
        G.fx.ring(z.x, z.z, 0.3, 2.8, 0.3, 3, 1.2, 0.2);
      }
      if (G.waves) G.waves.onKill(z);
      if (z.boss) {
        G.fx.explosion(z.x, z.z, 4, [3, 0.6, 0.3], 1.5);
        G.slowmo = 1.2; G.fx.shake(1); vibrate([60, 40, 120]);
        if (G.ui) G.ui.bossDead();
      }
    },

    explode(x, z, r, dmg, o = {}) {
      const p = P();
      const area = r * (o.src === 'bloater' ? 1 : (p ? p.st.area : 1));
      G.fx.explosion(x, z, area, o.color || [4, 1.6, 0.4], o.heavy || 1);
      if (!o.quiet) {
        if (G.audio) G.audio.play(area > 3 ? 'boom' : 'boomSmall', x, z);
        vibrate(area > 3 ? 35 : 15);
      }
      G.zombies.query(x, z, area, near);
      for (const zz of near) {
        const dx = zz.x - x, dz = zz.z - z, d = Math.hypot(dx, dz) || 0.01;
        const fall = 1 - 0.45 * Math.min(1, d / area);
        let amount = dmg * fall * (o.zombieDmgMul || 1);
        let crit = false;
        if (p && o.src !== 'bloater' && chance(p.st.crit * 0.5)) { amount *= p.st.critDmg; crit = true; }
        C.damageZombie(zz, amount, { kx: dx / d, kz: dz / d, knock: o.knock ?? 6, crit, ignite: o.ignite, burnDps: o.burnDps, src: o.src, noBlood: false, stun: o.stun, slow: o.stun ? 0.5 : 0, slowT: (o.stun || 0) + 0.5 });
      }
      if (o.hurtsPlayer && p && p.alive) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < area + p.r) { p.takeDamage(dmg * (1 - 0.4 * d / area), { x, z }); p.knock(p.x - x, p.z - z, 8); }
      }
    },

    area(kind, x, z, r, dps, life, o = {}) {
      const disc = discs.find((d) => !d.visible) || null;
      if (disc) {
        disc.visible = true; disc.position.set(x, 0.05 + areas.length * 0.002, z); disc.scale.set(r * 2.3, 1, r * 2.3);
        disc.material.color.copy(kind === 'acid' ? new THREE.Color(0.25, 1.2, 0.1) : new THREE.Color(1.6, 0.55, 0.1));
      }
      areas.push({ kind, x, z, r, dps, life, max: life, tick: 0, disc, hurtsPlayer: !!o.hurtsPlayer, src: o.src || 'gear' });
    },

    // --------------------------------------------------- player weapons ----
    bullet(x, y, z, dx, dz, o) {
      shots.push({
        x, y, z, ox: x, oz: z, vx: dx * o.speed, vz: dz * o.speed, dx, dz, dmg: o.dmg, pierce: o.pierce || 0, range: o.range, trav: 0,
        hits: [], knock: o.knock || 0.5, color: o.color, width: o.width || 0.1, len: o.len || 1.6, ignite: o.ignite || 0, burnDps: o.burnDps,
        slow: o.slow, src: o.src || 'primary', crit: o.crit ?? (P() ? P().st.crit : 0), critDmg: o.critDmg ?? (P() ? P().st.critDmg : 2), pointBlank: o.pointBlank || 0,
        explode: o.explode || 0,
      });
    },

    // hitscan beam that pierces every zombie in line
    rail(x0, z0, dx, dz, range, dmg, o = {}) {
      const x1 = x0 + dx * range, z1 = z0 + dz * range;
      const hits = [];
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      G.zombies.query(mx, mz, range / 2 + 1.5, near);
      for (const zz of near) {
        if (o.skip && o.skip.includes(zz)) continue;
        if (segPointDist2(x0, z0, x1, z1, zz.x, zz.z) < (zz.r + 0.25 + (o.wide || 0)) ** 2) hits.push(zz);
      }
      hits.sort((a, b) => ((a.x - x0) ** 2 + (a.z - z0) ** 2) - ((b.x - x0) ** 2 + (b.z - z0) ** 2));
      const p = P();
      for (const zz of hits) {
        let amount = dmg, crit = false;
        if (chance(p.st.crit)) { amount *= p.st.critDmg; crit = true; }
        C.damageZombie(zz, amount, { kx: dx, kz: dz, knock: o.knock || 1.5, crit, src: 'primary', ignite: p.mods.ignite });
        if (o.mark && zz.alive) { if (!(zz.markT > G.time)) G.fx.ring(zz.x, zz.z, 0.3, 1.0, 0.35, 4, 0.4, 0.3); zz.markT = G.time + 4; zz.markK = o.mark; }
      }
      const col = o.color || [6, 1.2, 1];
      G.fx.bolt([x0, 1.25, z0, x1, 1.25, z1], 0.14 + (o.wide || 0) * 0.45, col[0], col[1], col[2], 0.22 + (o.wide || 0) * 0.15);
      G.fx.bolt([x0, 1.26, z0, x1, 1.26, z1], 0.045, 6, 6, 6, 0.16);
      for (let i = 0; i < 6; i++) { const t = Math.random(); G.fx.add.spawn(x0 + (x1 - x0) * t, 1.25, z0 + (z1 - z0) * t, rand(-0.5, 0.5), rand(0, 1), rand(-0.5, 0.5), 0.3, 0.25, 0.02, col[0], col[1], col[2], 0.8, 0); }
      for (const zz of hits) G.fx.sparks(zz.x, 1.2, zz.z, 4, col[0], col[1], col[2], 5);
      return hits;
    },

    // chain lightning from a point to a first target, hopping to neighbours
    arc(x0, y0, z0, first, dmg, chains, chainRange, o = {}) {
      const p = P();
      let prev = [x0, y0, z0], cur = first; const hit = [];
      for (let i = 0; i <= chains && cur; i++) {
        hit.push(cur);
        const ty = 1.2 * cur.scale * (cur.boss ? 1.5 : 1);
        G.fx.zap(prev[0], prev[1], prev[2], cur.x, ty, cur.z, o.width || 0.13, o.color || [1.4, 3.6, 6.5], 0.16);
        let amount = dmg * (i === 0 ? 1 : 0.85), crit = false;
        if (chance(p.st.crit)) { amount *= p.st.critDmg; crit = true; }
        C.damageZombie(cur, amount, { kx: 0, kz: 0, knock: 0, crit, src: o.src || 'primary', slow: o.slow, slowT: 1.5, stun: o.stun, color: '#9fe6ff' });
        prev = [cur.x, ty, cur.z];
        const from = cur;
        cur = G.zombies.nearest(from.x, from.z, chainRange, (e) => !hit.includes(e));
      }
      if (G.audio) G.audio.play('zap');
      return hit;
    },

    // flamethrower tick: damage everything in a cone
    flame(x, z, dx, dz, range, cone, dmg, o = {}) {
      G.zombies.query(x + dx * range * 0.5, z + dz * range * 0.5, range * 0.6 + 1, near);
      const p = P();
      const cosC = Math.cos(cone);
      for (const zz of near) {
        const ex = zz.x - x, ez = zz.z - z, d = Math.hypot(ex, ez) || 0.01;
        if (d > range + zz.r) continue;
        if ((ex * dx + ez * dz) / d < cosC && d > zz.r + 0.6) continue;
        let amount = dmg, crit = false;
        if (chance(p.st.crit)) { amount *= p.st.critDmg; crit = true; }
        C.damageZombie(zz, amount, { kx: ex / d, kz: ez / d, knock: o.knock || 0.15, crit, src: 'primary', ignite: 1, burnDps: o.burnDps || 6, silent: !crit, noBlood: true, color: '#ffb36a' });
      }
    },

    lob(kind, x, z, tx, tz, o = {}) {
      const d = Math.hypot(tx - x, tz - z);
      const flight = o.flight || clamp(0.35 + d * 0.06, 0.4, 0.95);
      const l = { kind, x, z, y: o.y ?? 1.4, sx: x, sz: z, sy: o.y ?? 1.4, tx, tz, t: 0, flight, arc: o.arc ?? (1.5 + d * 0.18), o, mesh: takeMesh(kind) };
      lobs.push(l);
      return l;
    },
    rocket(x, z, dx, dz, o) {
      lobs.push({ kind: 'rocket', x, z, y: 1.4, vx: dx * 6, vz: dz * 6, t: 0, o, target: null, mesh: takeMesh('rocket') });
    },
    spit(zz, tx, tz) {
      const l = C.lob('spit', zz.x, zz.z, tx + rand(-0.6, 0.6), tz + rand(-0.6, 0.6), { y: 1.5 * zz.scale, dmg: zz.dmg, flight: 0.85, arc: 3.2 });
      if (G.audio) G.audio.play('spit', zz.x, zz.z);
      return l;
    },
    mine(x, z, o) {
      const m = takeMesh('mine'); m.position.set(x, 0.05, z);
      mines.push({ x, z, o, mesh: m, arm: 0.6, fuse: -1, t: 0 });
      if (mines.length > o.max) { const old = mines.shift(); C.explodeMine(old); }
    },
    explodeMine(m) {
      freeMesh('mine', m.mesh);
      C.explode(m.x, m.z, m.o.r, m.o.dmg, { color: [4, 2, 0.5], knock: 8, src: 'gear' });
    },

    // ------------------------------------------------------------ update ----
    update(dt) {
      const p = P();
      // bullets
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        const ox = s.x, oz = s.z;
        s.x += s.vx * dt; s.z += s.vz * dt;
        const step = Math.hypot(s.x - ox, s.z - oz); s.trav += step;
        let dead = s.trav > s.range || Math.abs(s.x) > ARENA + 8 || Math.abs(s.z) > ARENA + 8;
        if (!dead) {
          G.zombies.query((ox + s.x) / 2, (oz + s.z) / 2, step / 2 + 0.3, near);
          for (let k = 0; k < near.length && !dead; k++) {
            const zz = near[k];
            if (s.hits.includes(zz)) continue;
            if (zz.y < -1.0) continue;
            const rr = zz.r * (zz.boss ? 1.1 : 1) + 0.12;
            if (segPointDist2(ox, oz, s.x, s.z, zz.x, zz.z) > rr * rr) continue;
            s.hits.push(zz);
            let amount = s.dmg, crit = false;
            if (s.pointBlank && p && Math.hypot(zz.x - p.x, zz.z - p.z) < 4) amount *= 1 + s.pointBlank;
            if (chance(s.crit)) { amount *= s.critDmg; crit = true; }
            C.damageZombie(zz, amount, { kx: s.dx, kz: s.dz, knock: s.knock, crit, ignite: s.ignite, burnDps: s.burnDps, slow: s.slow, src: s.src });
            if (s.explode) C.explode(zz.x, zz.z, s.explode.r, s.explode.dmg, { src: s.src, color: s.explode.color || [2, 3, 6], heavy: s.explode.heavy, quiet: s.explode.quiet });
            if (s.pierce-- <= 0) dead = true;
          }
        }
        if (dead) {
          if (s.trav <= s.range) G.fx.sparks(s.x, 1.2, s.z, 2, s.color[0], s.color[1], s.color[2], 3);
          shots.splice(i, 1); continue;
        }
        G.fx.tracer(s.x, 1.25, s.z, s.dx, s.dz, Math.min(s.len, s.trav + 0.2), s.width, s.color[0], s.color[1], s.color[2]);
      }

      // lobbed things + rockets
      for (let i = lobs.length - 1; i >= 0; i--) {
        const l = lobs[i];
        l.t += dt;
        if (l.kind === 'rocket') {
          const o = l.o;
          if (!l.target || !l.target.alive) l.target = G.zombies.nearest(l.x, l.z, 16);
          const sp = Math.min(17, 6 + l.t * 30);
          let dx = l.vx, dz = l.vz;
          if (l.target) {
            const tx = l.target.x - l.x, tz = l.target.z - l.z, td = Math.hypot(tx, tz) || 1;
            dx += (tx / td * sp - dx) * Math.min(1, dt * 6); dz += (tz / td * sp - dz) * Math.min(1, dt * 6);
          }
          const dl = Math.hypot(dx, dz) || 1; l.vx = dx / dl * sp; l.vz = dz / dl * sp;
          l.x += l.vx * dt; l.z += l.vz * dt;
          l.mesh.position.set(l.x, 1.3, l.z); l.mesh.rotation.order = 'YXZ'; l.mesh.rotation.set(Math.PI / 2, Math.atan2(l.vx, l.vz), 0);
          G.fx.add.spawn(l.x - l.vx / sp * 0.35, 1.3, l.z - l.vz / sp * 0.35, 0, 0, 0, 0.12, 0.35, 0.1, 4, 1.8, 0.5, 1, 0);
          if (Math.random() < 0.7) G.fx.smk.spawn(l.x - l.vx / sp * 0.5, 1.3, l.z - l.vz / sp * 0.5, rand(-0.2, 0.2), 0.3, rand(-0.2, 0.2), 0.7, 0.18, 0.6, 0.4, 0.4, 0.42, 0.5, 0, 0, 1);
          let boom = l.t > 3.2;
          if (l.target && Math.hypot(l.target.x - l.x, l.target.z - l.z) < l.target.r + 0.35) boom = true;
          if (boom) { freeMesh('rocket', l.mesh); lobs.splice(i, 1); C.explode(l.x, l.z, o.r, o.dmg, { src: 'gear', knock: 7 }); }
          continue;
        }
        const k = Math.min(1, l.t / l.flight);
        l.x = l.sx + (l.tx - l.sx) * k; l.z = l.sz + (l.tz - l.sz) * k;
        l.y = l.sy * (1 - k) + Math.sin(k * Math.PI) * l.arc;
        l.mesh.position.set(l.x, l.y, l.z);
        l.mesh.rotation.x += dt * 12; l.mesh.rotation.z += dt * 7;
        if (l.kind === 'molotov') G.fx.fire(l.x, l.y, l.z, 0.35);
        if (l.kind === 'spit') G.fx.add.spawn(l.x, l.y, l.z, 0, 0, 0, 0.25, 0.4, 0.05, 0.6, 2.4, 0.3, 0.7, 0);
        if (k >= 1) {
          freeMesh(l.kind, l.mesh); lobs.splice(i, 1);
          land(l);
        }
      }

      // mines
      for (let i = mines.length - 1; i >= 0; i--) {
        const m = mines[i];
        m.t += dt; m.arm -= dt;
        m.mesh.userData.led.visible = (m.t * (m.fuse >= 0 ? 12 : 2)) % 1 < 0.5;
        if (m.arm > 0) continue;
        if (m.fuse < 0) {
          if (G.zombies.nearest(m.x, m.z, 1.25)) { m.fuse = 0.12; }
        } else {
          m.fuse -= dt;
          if (m.fuse <= 0) { mines.splice(i, 1); C.explodeMine(m); }
        }
      }

      // ground hazards
      for (let i = areas.length - 1; i >= 0; i--) {
        const a = areas[i];
        a.life -= dt; a.tick -= dt;
        const fade = Math.min(1, a.life / 0.6, (a.max - a.life) / 0.2 + 0.2);
        if (a.disc) { a.disc.material.opacity = 0.75 * fade * (0.85 + Math.sin(G.time * 18 + i) * 0.15); }
        if (a.kind === 'fire') { if (Math.random() < dt * 22 * a.r * G.q.parts) { const ang = rand(0, TAU), d = Math.sqrt(Math.random()) * a.r; G.fx.fire(a.x + Math.cos(ang) * d, 0.1, a.z + Math.sin(ang) * d, 0.8); } }
        else if (Math.random() < dt * 10) G.fx.acid(a.x, a.z, a.r);
        if (a.tick <= 0) {
          a.tick = 0.25;
          if (a.kind === 'fire') {
            G.zombies.query(a.x, a.z, a.r, near);
            for (const zz of near) C.damageZombie(zz, a.dps * 0.25, { burn: true, noKnock: true, silent: true, ignite: 0.35, burnDps: a.dps * 0.4, src: a.src });
          }
          if (a.hurtsPlayer && p && p.alive && Math.hypot(p.x - a.x, p.z - a.z) < a.r + p.r * 0.5) p.takeDamage(a.dps * 0.25, null, true);
        }
        if (a.life <= 0) { if (a.disc) a.disc.visible = false; areas.splice(i, 1); }
      }
    },
  };

  function land(l) {
    const o = l.o;
    if (l.kind === 'grenade' || l.kind === 'bomblet') {
      C.explode(l.x, l.z, o.r, o.dmg, { src: 'ability', knock: 8, heavy: l.kind === 'bomblet' ? 0.6 : 1, stun: o.stun });
      if (l.kind === 'grenade' && o.cluster) {
        for (let i = 0; i < o.cluster; i++) {
          const a = (i / o.cluster) * TAU + rand(-0.3, 0.3), d = rand(2.2, 3.6);
          C.lob('bomblet', l.x, l.z, l.x + Math.cos(a) * d, l.z + Math.sin(a) * d, { y: 0.4, dmg: o.dmg * 0.45, r: o.r * 0.6, flight: 0.45, arc: 1.6, stun: o.stun ? o.stun * 0.6 : 0 });
        }
      }
      if (l.kind === 'grenade' && o.shrapnel) {
        // Shrapnel Storm: piercing fragments in a ring
        const off = rand(0, TAU);
        for (let i = 0; i < o.shrapnel; i++) {
          const a = off + (i / o.shrapnel) * TAU;
          C.bullet(l.x, 1.0, l.z, Math.cos(a), Math.sin(a), { speed: 30, dmg: o.dmg * 0.35, pierce: 2, range: 7.5, knock: 1, color: [4, 2.4, 1], width: 0.07, len: 0.9, src: 'ability' });
        }
      }
    } else if (l.kind === 'molotov') {
      if (G.audio) G.audio.play('glass', l.x, l.z);
      G.fx.sparks(l.x, 0.3, l.z, 10, 4, 1.6, 0.3, 5);
      const r = o.r * (P() ? P().st.area : 1);
      C.area('fire', l.x, l.z, r, o.dps, o.dur, { src: 'gear' });
    } else if (l.kind === 'spit') {
      if (G.audio) G.audio.play('splat', l.x, l.z);
      const p = P();
      G.fx.acid(l.x, l.z, 1.2);
      for (let i = 0; i < 10; i++) G.fx.drp.spawn(l.x, 0.3, l.z, rand(-3, 3), rand(1, 3), rand(-3, 3), 0.5, 0.12, 0.05, 0.3, 1.0, 0.1, 1, 1, 12, 0.5);
      if (p && p.alive && Math.hypot(p.x - l.x, p.z - l.z) < 1.3 + p.r) p.takeDamage(o.dmg, { x: l.x, z: l.z });
      C.area('acid', l.x, l.z, 1.4, o.dmg * 0.55, 2.6, { hurtsPlayer: true, src: 'enemy' });
    }
  }

  return C;
}

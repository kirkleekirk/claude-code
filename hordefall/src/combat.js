// Projectiles, hit detection, damage, explosions, ground hazards and kill rewards.
import * as THREE from 'three';
import { G, ARENA, vibrate, later } from './state.js';
import { rand, chance, segPointDist2, TAU, clamp } from './util.js';
import { GEO } from './models.js';
import { makeDiscTexture, makeSwirlTexture } from './textures.js';

export function createCombat(scene) {
  const shots = [];      // player bullets / pellets
  const lobs = [];       // grenades, bomblets, molotovs, spit, rockets
  const areas = [];      // fire / acid pools
  const mines = [];
  const holes = [];      // open singularities (Nova)
  const near = [], pullNear = [], holeNear = [];

  // ---- mesh pools ----
  const pools = {};
  const mkPool = (kind, geo, mat, scale) => { pools[kind] = { geo, mat, scale, free: [] }; };
  mkPool('grenade', GEO.sph, new THREE.MeshStandardMaterial({ color: 0x2a3220, roughness: 0.5, metalness: 0.4 }), 0.24);
  mkPool('bomblet', GEO.sph, new THREE.MeshStandardMaterial({ color: 0x3a3a2a, roughness: 0.5 }), 0.16);
  mkPool('molotov', GEO.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.55, 0.15).multiplyScalar(3) }), 0.16);
  mkPool('spit', GEO.sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1, 0.15).multiplyScalar(3) }), 0.3);
  mkPool('rocket', GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.4, metalness: 0.6 }), 0.14);
  mkPool('mine', GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x2b3024, roughness: 0.6, metalness: 0.4 }), 0.5);
  mkPool('flak', GEO.sph, new THREE.MeshStandardMaterial({ color: 0x4a4436, roughness: 0.45, metalness: 0.6, emissive: 0x3a1a04 }), 0.26);
  mkPool('mortar', GEO.sph, new THREE.MeshStandardMaterial({ color: 0x2e3326, roughness: 0.5, metalness: 0.5, emissive: 0x401606 }), 0.3);
  mkPool('acid', GEO.sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.6, 0.15).multiplyScalar(2.2) }), 0.26);
  // Rivet's micro-missiles: a slim grey body with a hot exhaust trail
  mkPool('micro', GEO.cyl, new THREE.MeshStandardMaterial({ color: 0xb4bac0, roughness: 0.4, metalness: 0.3, emissive: 0x5a2a08 }), 1);
  const mineLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.1, 0.05).multiplyScalar(5) });
  function takeMesh(kind) {
    const p = pools[kind];
    let m = p.free.pop();
    if (!m) {
      m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true;
      if (kind === 'rocket') m.scale.set(0.14, 0.55, 0.14);
      else if (kind === 'micro') m.scale.set(0.09, 0.42, 0.09);
      else if (kind === 'mortar') m.scale.set(0.24, 0.42, 0.24);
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
  for (let i = 0; i < 32; i++) {
    const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.visible = false; m.renderOrder = 3; scene.add(m); discs.push(m);
  }

  // singularity visuals: a black core in a violet halo with a spinning accretion disc, hovering
  // over the crowd it drags in, and a dark swirl on the ground. Pooled.
  const HOLE_Y = 2.6;
  const holeVis = [];
  let swirlTex = null;
  function holeMesh() {
    let v = holeVis.find((h) => !h.root.visible);
    if (v) { v.root.visible = true; return v; }
    swirlTex = swirlTex || makeSwirlTexture(256);
    const root = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex, color: new THREE.Color(0.75, 0.32, 1.9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    const disc = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: swirlTex, color: new THREE.Color(0.6, 0.26, 1.4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    const acc = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: swirlTex, color: new THREE.Color(1.3, 0.55, 2.8), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false }));
    const shade = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: discTex, color: 0x000000, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
    core.renderOrder = 8; halo.renderOrder = 7; acc.renderOrder = 6; disc.renderOrder = 3; shade.renderOrder = 2;
    core.position.y = halo.position.y = HOLE_Y; acc.position.y = HOLE_Y - 0.04; acc.rotation.x = 0.35;
    disc.position.y = 0.08; shade.position.y = 0.04;
    root.add(shade, disc, acc, halo, core); scene.add(root);
    v = { root, core, halo, disc, acc, shade };
    holeVis.push(v);
    return v;
  }

  const P = () => G.player;
  const C = {
    shots, lobs, areas, mines, holes,
    // Nova's black hole. o: R (pull radius), pull, dur, dps (inner half), dmg + blastR (implosion),
    // mark (Dark Matter), radiate(x, z, target) (Hawking Radiation)
    singularity(x, z, o) {
      const vis = holeMesh();
      vis.root.position.set(x, 0, z);
      holes.push({ x, z, o, vis, t: 0, tick: 0, ringT: 0, radT: 0.3 });
      if (G.audio) G.audio.play('vortex', x, z);
    },
    clear() {
      for (const h of holes) h.vis.root.visible = false;
      holes.length = 0;
      shots.length = 0;
      for (const l of lobs) { if (l.mesh) freeMesh(l.kind, l.mesh); if (l.tele) G.fx.endTelegraph(l.tele); }
      lobs.length = 0;
      for (const a of areas) if (a.disc) a.disc.visible = false;
      areas.length = 0;
      for (const m of mines) freeMesh('mine', m.mesh);
      mines.length = 0;
    },

    // ---------------------------------------------------------- damage ----
    damageZombie(z, amount, o = {}) {
      if (!z.alive || amount <= 0) return 0;
      if (z.state === 'burrow' || z.state === 'emerge') return 0; // tunnelling: untouchable
      const p = P();
      if (z.state === 'rise' && z.y < -1.2) amount *= 0.5;
      if (p && o.src !== 'bloater' && o.src !== 'nuke') amount *= p.dmgVs(z, o);
      if (z.markT > G.time) amount *= 1 + z.markK;
      if (o.src === 'primary' && p && p.mods.execute && !z.boss && (z.hp - amount) / z.maxHp < p.mods.execute) amount = Math.max(amount, z.hp);
      if (z.armor) amount *= 1 - z.armor; // boss plating
      // Cull the Herd: any hit finishes off a zombie left below the threshold
      if (p && p.sp.cull && !z.boss && z.hp > amount && (z.hp - amount) / z.maxHp < p.sp.cull && o.src !== 'bloater') {
        amount = z.hp;
        G.fx.text(z.x, 2.4 * z.scale, z.z, 'CULLED', '#ff6a4a', 15, 0.7);
      }
      // Riot shield: bullets, blades and beams that hit it from the front mostly hit the shield.
      // Blasts, fire, lightning, auras and anything from the side or back go around it.
      if (z.shieldHp > 0 && !o.aoe && !o.burn && !o.arc && !o.dot && o.src !== 'special' && o.src !== 'nuke') {
        let hx = o.kx || 0, hz = o.kz || 0;
        if (!hx && !hz && p) { hx = z.x - p.x; hz = z.z - p.z; }
        const hl = Math.hypot(hx, hz);
        if (hl > 1e-4 && (hx * Math.sin(z.yaw) + hz * Math.cos(z.yaw)) / hl < -0.3) {
          const soak = amount * 0.85;
          z.shieldHp -= soak * (o.rail ? 2 : 1); amount -= soak;
          const sx = z.x + Math.sin(z.yaw) * 0.75 * z.scale, sz = z.z + Math.cos(z.yaw) * 0.75 * z.scale;
          G.fx.sparks(sx, 1.0 * z.scale, sz, 3, 3, 2.8, 2.2, 4);
          if (G.audio) G.audio.play('clang', z.x, z.z);
          if (z.shieldHp <= 0) breakShield(z);
          o = { ...o, knock: (o.knock || 0) * 0.2, noBlood: true, color: o.crit ? o.color : '#9fb8d0' };
        }
      }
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
      // overkill: how far past zero this hit went (Overkill carries it on)
      const over = -z.hp;
      if (z.hp <= 0) C.killZombie(z, o, over);
      // card hooks for direct hits (not damage over time, blasts from cards or enemy sources)
      if (p && p.hk.hit.length && !o.dot && !o.burn && o.src !== 'special' && o.src !== 'nuke' && o.src !== 'bloater' && o.src !== 'chain') p.emit('hit', z, amount, o);
      return amount;
    },

    // ---------------------------------------------------- status effects ----
    // poison stacks up to 5 times; each stack deals dps for dur seconds (ticked in zombies.js)
    poison(z, dps, dur) {
      if (!z.alive) return;
      z.psn = Math.min(5, (z.psnT > 0 ? z.psn : 0) + 1);
      z.psnDps = Math.max(z.psnT > 0 ? z.psnDps : 0, dps);
      z.psnT = Math.max(z.psnT || 0, dur); z.psnTick = z.psnTick || 0.5;
    },
    // frozen solid: cannot move or attack. Bosses are only slowed.
    freeze(z, t) {
      if (!z.alive) return;
      if (!z.boss) z.stunT = Math.max(z.stunT, t);
      z.slowT = Math.max(z.slowT, t + 0.8); z.slowK = Math.max(z.slowK, z.boss ? 0.45 : 0.8);
      if (!(z.frozenT > G.time)) G.fx.sparks(z.x, 1.1 * z.scale, z.z, 6, 1.8, 3.4, 5.5, 3);
      z.frozenT = Math.max(z.frozenT || 0, G.time + t);
    },
    ignite(z, dps) {
      if (!z.alive) return;
      const p = P();
      z.burnT = 3.2; z.burnDps = Math.max(z.burnDps, dps * (p ? p.mods.burnMult : 1) * (G.waves ? Math.sqrt(G.waves.scale.hp) : 1));
    },
    // exposed: takes k more damage from everything for t seconds
    mark(z, k, t) {
      if (!z.alive) return;
      if (!(z.markT > G.time)) G.fx.ring(z.x, z.z, 0.3, 1.0, 0.35, 4, 0.4, 0.3);
      z.markK = Math.max(z.markT > G.time ? z.markK : 0, k); z.markT = Math.max(z.markT || 0, G.time + t);
    },

    killZombie(z, o = {}, over = 0) {
      if (!z.alive) return;
      z.alive = false; z.deadT = 0; z.hp = 0; z.fuse = -1;
      if (z.tele) { G.fx.endTelegraph(z.tele); z.tele = null; }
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
        const r = Math.random() / (1 + (p ? p.sp.scav : 0)), lowHp = p ? 1 - p.hp / p.st.maxHp : 0;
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
      // Absolute Zero: frozen zombies shatter into ice shards
      if (p && p.mods.shatter && z.frozenT > G.time && o.src !== 'nuke' && p.sp.chainN < 8) {
        p.sp.chainN++;
        const x = z.x, zz = z.z, dmg = p.mods.shatter + z.maxHp * 0.15;
        later(0, () => {
          if (G.mode !== 'play') return;
          G.fx.sparks(x, 1.0, zz, 14, 2, 3.6, 6, 6);
          C.explode(x, zz, 1.9, dmg, { src: 'chain', color: [1.4, 3, 6], heavy: 0.4, knock: 4, quiet: true });
          if (G.audio) G.audio.play('shatter', x, zz);
        });
      }
      if (G.waves) G.waves.onKill(z);
      if (p && p.hk.kill.length) p.emit('kill', z, o, Math.max(0, over));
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
        C.damageZombie(zz, amount, { kx: dx / d, kz: dz / d, knock: o.knock ?? 6, crit, ignite: o.ignite, burnDps: o.burnDps, src: o.src, noBlood: false, stun: o.stun, slow: o.stun ? 0.5 : 0, slowT: (o.stun || 0) + 0.5, aoe: true, tag: o.tag });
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
        disc.material.color.copy(kind === 'acid' ? new THREE.Color(0.25, 1.2, 0.1) : kind === 'bio' ? new THREE.Color(0.55, 1.35, 0.08) : new THREE.Color(1.6, 0.55, 0.1));
      }
      areas.push({ kind, x, z, r, dps, life, max: life, tick: 0, disc, hurtsPlayer: !!o.hurtsPlayer, src: o.src || 'gear', o });
    },

    // --------------------------------------------------- player weapons ----
    // orb: drawn as a glowing ball of radius rad; end: blast when it stops; fission: splits on its
    // first hit; pull: drags zombies along its path; skip: zombies it must not hit
    // onHit(zombie, shot): called after each hit; home: a zombie it steers toward; eliteMul: damage
    // multiplier against elites and bosses. Returns the shot; shot.done is set when it is gone.
    bullet(x, y, z, dx, dz, o) {
      const s = {
        x, y, z, ox: x, oz: z, vx: dx * o.speed, vz: dz * o.speed, dx, dz, dmg: o.dmg, pierce: o.pierce || 0, range: o.range, trav: 0,
        rad: o.rad || 0.12, orb: !!o.orb, end: o.end || 0, fission: o.fission || 0, pull: o.pull || 0, split: false,
        hits: o.skip ? o.skip.slice() : [], knock: o.knock || 0.5, color: o.color, width: o.width || 0.1, len: o.len || 1.6, ignite: o.ignite || 0, burnDps: o.burnDps,
        slow: o.slow, src: o.src || 'primary', crit: o.crit ?? (P() ? P().st.crit : 0), critDmg: o.critDmg ?? (P() ? P().st.critDmg : 2), pointBlank: o.pointBlank || 0,
        explode: o.explode || 0, onHit: o.onHit || null, home: o.home || null, stun: o.stun || 0, slowT: o.slowT, eliteMul: o.eliteMul || 1,
        speed: o.speed, done: false,
      };
      shots.push(s);
      return s;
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
        C.damageZombie(zz, amount, { kx: dx, kz: dz, knock: o.knock || 1.5, crit, src: o.src || 'primary', ignite: o.src ? 0 : p.mods.ignite, rail: true });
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
        C.damageZombie(cur, amount, { kx: 0, kz: 0, knock: 0, crit, src: o.src || 'primary', slow: o.slow, slowT: 1.5, stun: o.stun, color: '#9fe6ff', arc: true });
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
        C.damageZombie(zz, amount, { kx: ex / d, kz: ez / d, knock: o.knock || 0.15, crit, src: 'primary', ignite: 1, burnDps: o.burnDps || 6, silent: !crit, noBlood: true, color: '#ffb36a', aoe: true });
      }
    },

    lob(kind, x, z, tx, tz, o = {}) {
      const d = Math.hypot(tx - x, tz - z);
      const flight = o.flight || clamp(0.35 + d * 0.06, 0.4, 0.95);
      const l = { kind, x, z, y: o.y ?? 1.4, sx: x, sz: z, sy: o.y ?? 1.4, tx, tz, t: 0, flight, arc: o.arc ?? (1.5 + d * 0.18), o, mesh: takeMesh(kind) };
      if (o.tele) l.tele = G.fx.telegraph(tx, tz, o.r * (P() ? P().st.area : 1), flight, o.teleColor || 0xff7a20);
      lobs.push(l);
      return l;
    },
    rocket(x, z, dx, dz, o) {
      lobs.push({ kind: 'rocket', x, z, y: 1.4, vx: dx * 6, vz: dz * 6, t: 0, o, target: null, mesh: takeMesh('rocket') });
    },
    // A micro-missile: it leaves the pod with o.vx/vy/vz (up and out), then turns and dives onto
    // its target. With no target it comes down on o.tx, o.tz. o: dmg, r, cluster, loud
    missile(x, y, z, target, o) {
      lobs.push({ kind: 'micro', x, y, z, vx: o.vx, vy: o.vy, vz: o.vz, t: 0, o, target, mesh: takeMesh('micro') });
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
      // Cluster Field: the blast throws bomblets around it
      for (let i = 0; i < (m.o.cluster || 0); i++) {
        const a = (i / m.o.cluster) * TAU + rand(-0.3, 0.3), d = rand(2.4, 3.8);
        C.lob('bomblet', m.x, m.z, m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, { y: 0.4, dmg: m.o.dmg * 0.4, r: m.o.r * 0.6, flight: 0.45, arc: 1.8, src: 'gear' });
      }
    },

    // ------------------------------------------------------------ update ----
    update(dt) {
      const p = P();
      // bullets
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        const ox = s.x, oz = s.z;
        if (s.home) {
          // homing: turn toward the target while it lives
          if (!s.home.alive) s.home = null;
          else {
            const tx = s.home.x - s.x, tz = s.home.z - s.z, td = Math.hypot(tx, tz) || 1, k = Math.min(1, dt * 7);
            let ndx = s.dx + (tx / td - s.dx) * k, ndz = s.dz + (tz / td - s.dz) * k;
            const nl = Math.hypot(ndx, ndz) || 1; ndx /= nl; ndz /= nl;
            s.dx = ndx; s.dz = ndz; s.vx = ndx * s.speed; s.vz = ndz * s.speed;
          }
        }
        s.x += s.vx * dt; s.z += s.vz * dt;
        const step = Math.hypot(s.x - ox, s.z - oz); s.trav += step;
        let dead = s.trav > s.range || Math.abs(s.x) > ARENA + 8 || Math.abs(s.z) > ARENA + 8;
        if (!dead) {
          G.zombies.query((ox + s.x) / 2, (oz + s.z) / 2, step / 2 + 0.3, near);
          for (let k = 0; k < near.length && !dead; k++) {
            const zz = near[k];
            if (s.hits.includes(zz)) continue;
            if (zz.y < -1.0) continue;
            const rr = zz.r * (zz.boss ? 1.1 : 1) + s.rad;
            if (segPointDist2(ox, oz, s.x, s.z, zz.x, zz.z) > rr * rr) continue;
            s.hits.push(zz);
            let amount = s.dmg, crit = false;
            if (s.pointBlank && p && Math.hypot(zz.x - p.x, zz.z - p.z) < 4) amount *= 1 + s.pointBlank;
            if (chance(s.crit)) { amount *= s.critDmg; crit = true; }
            if (s.eliteMul !== 1 && (zz.elite || zz.boss)) amount *= s.eliteMul;
            C.damageZombie(zz, amount, { kx: s.dx, kz: s.dz, knock: s.knock, crit, ignite: s.ignite, burnDps: s.burnDps, slow: s.slow, slowT: s.slowT, stun: s.stun, src: s.src });
            if (s.onHit) s.onHit(zz, s);
            if (s.explode) C.explode(zz.x, zz.z, s.explode.r, s.explode.dmg, { src: s.src, color: s.explode.color || [2, 3, 6], heavy: s.explode.heavy, quiet: s.explode.quiet });
            if (s.fission && !s.split) {
              // Fission: the orb splits into smaller orbs that fan out from the zombie it hit
              s.split = true;
              const a0 = Math.atan2(s.dz, s.dx), sp = Math.hypot(s.vx, s.vz);
              for (let f = 0; f < s.fission; f++) {
                const a = a0 + (s.fission === 1 ? 0 : (f / (s.fission - 1) - 0.5) * 1.5);
                C.bullet(zz.x, s.y, zz.z, Math.cos(a), Math.sin(a), { speed: sp, dmg: s.dmg * 0.6, pierce: 1, range: 5.5, knock: s.knock, color: s.color, src: s.src, orb: true, rad: s.rad * 0.65, skip: [zz], crit: s.crit, critDmg: s.critDmg });
              }
            }
            if (s.pierce-- <= 0) dead = true;
          }
        }
        if (s.pull && !dead) {
          // Gravity Rounds: zombies near the orb are dragged along behind it, and slowed
          G.zombies.query(s.x, s.z, 2.0 + s.rad, pullNear);
          for (const zz of pullNear) {
            if (zz.boss || zz.y < -1) continue;
            const ex = s.x - zz.x, ez = s.z - zz.z, d = Math.hypot(ex, ez) || 1;
            const st = Math.min(d * 0.5, 3.4 * dt / Math.sqrt(zz.mass || 1));
            zz.x += ex / d * st; zz.z += ez / d * st;
            zz.slowT = Math.max(zz.slowT, 0.6); zz.slowK = Math.max(zz.slowK, 0.35);
          }
        }
        if (dead) {
          if (s.trav <= s.range) G.fx.sparks(s.x, 1.2, s.z, s.orb ? 6 : 2, s.color[0], s.color[1], s.color[2], s.orb ? 4 : 3);
          shots.splice(i, 1); s.done = true;
          if (s.end) C.explode(s.x, s.z, s.end.r, s.end.dmg, { src: s.src, color: s.end.color, heavy: s.end.heavy, quiet: s.end.quiet, knock: 5 });
          continue;
        }
        if (s.orb) {
          // a hot white core in a coloured glow, shedding sparks
          const c = s.color, R = s.rad;
          G.fx.add.spawn(s.x, 1.22, s.z, 0, 0, 0, 0.06, R * 3.6, R * 3.1, c[0], c[1], c[2], 0.85, 0.45);
          G.fx.add.spawn(s.x, 1.22, s.z, 0, 0, 0, 0.05, R * 1.5, R * 1.3, 4, 3.4, 5, 1, 0.8);
          if (Math.random() < 0.6 * G.q.parts) G.fx.add.spawn(s.x + rand(-R, R), 1.22 + rand(-R, R) * 0.6, s.z + rand(-R, R), -s.vx * 0.06, rand(0, 0.5), -s.vz * 0.06, rand(0.25, 0.4), R * 1.2, 0.04, c[0], c[1], c[2], 0.8, 0);
        } else G.fx.tracer(s.x, 1.25, s.z, s.dx, s.dz, Math.min(s.len, s.trav + 0.2), s.width, s.color[0], s.color[1], s.color[2]);
      }

      // lobbed things + rockets
      for (let i = lobs.length - 1; i >= 0; i--) {
        const l = lobs[i];
        l.t += dt;
        if (l.kind === 'micro') {
          if (missileStep(l, dt)) { freeMesh('micro', l.mesh); lobs.splice(i, 1); }
          continue;
        }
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
          if (boom) {
            freeMesh('rocket', l.mesh); lobs.splice(i, 1); C.explode(l.x, l.z, o.r, o.dmg, { src: 'gear', knock: 7 });
            if (o.fire) C.area('fire', l.x, l.z, o.r * 0.55, o.dmg * 0.22, 3, { src: 'gear' }); // Hellfire
          }
          continue;
        }
        const k = Math.min(1, l.t / l.flight);
        l.x = l.sx + (l.tx - l.sx) * k; l.z = l.sz + (l.tz - l.sz) * k;
        l.y = l.sy * (1 - k) + Math.sin(k * Math.PI) * l.arc;
        l.mesh.position.set(l.x, l.y, l.z);
        l.mesh.rotation.x += dt * 12; l.mesh.rotation.z += dt * 7;
        if (l.kind === 'molotov') G.fx.fire(l.x, l.y, l.z, 0.35);
        if (l.kind === 'spit') G.fx.add.spawn(l.x, l.y, l.z, 0, 0, 0, 0.25, 0.4, 0.05, 0.6, 2.4, 0.3, 0.7, 0);
        else if (l.kind === 'flak') G.fx.add.spawn(l.x, l.y, l.z, 0, 0, 0, 0.16, 0.32, 0.05, 3, 1.5, 0.4, 0.8, 0);
        else if (l.kind === 'mortar') { if (Math.random() < 0.6) G.fx.smk.spawn(l.x, l.y + 0.3, l.z, 0, 0.3, 0, 0.5, 0.2, 0.6, 0.3, 0.3, 0.3, 0.5, 0, 0, 1); }
        else if (l.kind === 'acid') G.fx.add.spawn(l.x, l.y, l.z, 0, 0, 0, 0.22, 0.38, 0.05, 1, 2.6, 0.2, 0.8, 0);
        if (k >= 1) {
          freeMesh(l.kind, l.mesh); lobs.splice(i, 1);
          if (l.tele) G.fx.endTelegraph(l.tele);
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

      // singularities: pull, burn, then implode
      for (let i = holes.length - 1; i >= 0; i--) {
        const h = holes[i], o = h.o, v = h.vis;
        h.t += dt;
        const grow = Math.min(1, h.t / 0.35), shrink = Math.max(0, (h.t - o.dur + 0.25) / 0.25), s = grow * (1 - 0.85 * shrink);
        v.core.scale.setScalar(0.5 * s * (1 + Math.sin(G.time * 23) * 0.04));
        v.halo.scale.setScalar(2.7 * s);
        v.disc.scale.set(o.R * 1.05 * s, 1, o.R * 1.05 * s); v.disc.rotation.y -= dt * (2.5 + 5 * shrink);
        v.acc.scale.set(2.6 * s, 1, 2.6 * s); v.acc.rotation.y -= dt * (7 + 8 * shrink);
        v.shade.scale.set(o.R * 1.6 * s, 1, o.R * 1.6 * s);
        G.zombies.query(h.x, h.z, o.R, holeNear);
        const caught = holeNear.slice();
        for (const zz of caught) {
          if (!zz.alive || zz.y < -1) continue;
          const dx = h.x - zz.x, dz = h.z - zz.z, d = Math.hypot(dx, dz);
          if (d > 0.35) {
            // stronger near the core; bosses barely budge
            const f = o.pull * (1.4 + 3.6 * (1 - d / o.R)) / Math.sqrt((zz.mass || 1) * (zz.boss ? 6 : 1));
            const st = Math.min(d - 0.3, f * dt);
            zz.x += dx / d * st; zz.z += dz / d * st;
          }
          if (o.mark) { zz.markK = Math.max(zz.markT > G.time ? zz.markK : 0, o.mark); zz.markT = Math.max(zz.markT || 0, G.time + 5); }
        }
        h.tick -= dt;
        if (h.tick <= 0) {
          h.tick = 0.25;
          for (const zz of caught) if (zz.alive && Math.hypot(zz.x - h.x, zz.z - h.z) < o.R * 0.5) C.damageZombie(zz, o.dps * 0.25, { noKnock: true, silent: true, noBlood: true, src: 'ability', dot: true, color: '#c9a0ff' });
        }
        // matter spiralling in, and rings closing on the core
        if (Math.random() < dt * 45 * G.q.parts) {
          const a = rand(0, TAU), r = o.R * rand(0.55, 1), life = rand(0.45, 0.7), inV = (r / life) * 0.85, tV = r * 1.6, y0 = rand(0.3, 1.7);
          G.fx.add.spawn(h.x + Math.cos(a) * r, y0, h.z + Math.sin(a) * r, -Math.cos(a) * inV - Math.sin(a) * tV * 0.5, (HOLE_Y - y0) / life * 0.85, -Math.sin(a) * inV + Math.cos(a) * tV * 0.5, life, 0.13, 0.03, 1.3, 0.55, 3.2, 0.9, 0);
        }
        if ((h.ringT -= dt) <= 0) { h.ringT = 0.34; G.fx.ring(h.x, h.z, o.R, 0.5, 0.5, 0.8, 0.35, 2.0); }
        if (o.radiate && (h.radT -= dt) <= 0) {
          h.radT = 0.22;
          const tg = G.zombies.nearest(h.x, h.z, 9, (e) => (e.x - h.x) ** 2 + (e.z - h.z) ** 2 > 1.4);
          if (tg) o.radiate(h.x, h.z, tg);
        }
        if (h.t >= o.dur) {
          v.root.visible = false; holes.splice(i, 1);
          C.explode(h.x, h.z, o.blastR, o.dmg, { src: 'ability', knock: 13, color: [2.6, 1.2, 6], heavy: 1.3, quiet: true });
          G.fx.ring(h.x, h.z, 0.3, o.blastR * 1.6, 0.45, 2.6, 1.2, 5.5);
          G.fx.sparks(h.x, HOLE_Y, h.z, 26, 3, 1.6, 6, 8);
          G.fx.shake(0.35); vibrate(25);
          if (G.audio) G.audio.play('implode', h.x, h.z);
        }
      }

      // ground hazards. Many fire pools at once share one particle budget, so stacked
      // pools never wash the screen out.
      let nFire = 0;
      for (const a of areas) if (a.kind === 'fire') nFire++;
      const fireK = Math.min(1, 5 / Math.max(1, nFire));
      for (let i = areas.length - 1; i >= 0; i--) {
        const a = areas[i];
        a.life -= dt; a.tick -= dt;
        const fade = Math.min(1, a.life / 0.6, (a.max - a.life) / 0.2 + 0.2);
        if (a.disc) { a.disc.material.opacity = 0.75 * fade * (0.85 + Math.sin(G.time * 18 + i) * 0.15) * (a.kind === 'fire' ? 0.3 + 0.7 * Math.min(1, 4 / Math.max(1, nFire)) : 1); }
        if (a.kind === 'fire') { if (Math.random() < dt * 22 * a.r * G.q.parts * fireK) { const ang = rand(0, TAU), d = Math.sqrt(Math.random()) * a.r; G.fx.fire(a.x + Math.cos(ang) * d, 0.1, a.z + Math.sin(ang) * d, 0.8); } }
        else if (Math.random() < dt * 10) G.fx.acid(a.x, a.z, a.r);
        if (a.tick <= 0) {
          a.tick = 0.25;
          if (a.kind === 'fire') {
            G.zombies.query(a.x, a.z, a.r, near);
            for (const zz of near) C.damageZombie(zz, a.dps * 0.25, { burn: true, noKnock: true, silent: true, ignite: 0.35, burnDps: a.dps * 0.4, src: a.src });
          } else if (a.kind === 'bio') {
            // Bio Launcher: acid eats at everything inside and leaves it exposed
            G.zombies.query(a.x, a.z, a.r, near);
            const bo = a.o;
            for (const zz of near) {
              if (zz.y < -1) continue;
              if (bo.corrode) C.mark(zz, bo.corrode, 0.6);
              if (bo.slow) { zz.slowT = Math.max(zz.slowT, 0.5); zz.slowK = Math.max(zz.slowK, bo.slow); }
              if (bo.poison && chance(0.25)) C.poison(zz, bo.poison, 3);
              C.damageZombie(zz, a.dps * 0.25, { dot: true, noKnock: true, silent: true, noBlood: true, src: a.src, color: '#b6ff4a' });
            }
          }
          if (a.hurtsPlayer && p && p.alive && Math.hypot(p.x - a.x, p.z - a.z) < a.r + p.r * 0.5) p.takeDamage(a.dps * 0.25, null, true);
        }
        if (a.life <= 0) { if (a.disc) a.disc.visible = false; areas.splice(i, 1); }
      }
    },
  };

  // a riot shield gives out: sparks, shrapnel, and the zombie behind it gets faster
  function breakShield(z) {
    z.shieldHp = 0; z.speed *= 1.2;
    const sx = z.x + Math.sin(z.yaw) * 0.8 * z.scale, sz = z.z + Math.cos(z.yaw) * 0.8 * z.scale;
    G.fx.sparks(sx, 1.0 * z.scale, sz, 18, 3, 2.8, 2.2, 7);
    for (let i = 0; i < 10 * G.q.parts; i++) G.fx.drp.spawn(sx, 1.0 * z.scale, sz, rand(-3, 3), rand(1.5, 4), rand(-3, 3), 0.8, 0.13, 0.06, 0.16, 0.19, 0.23, 1, 1, 14, 0.8);
    G.fx.text(z.x, 2.7 * z.scale, z.z, 'SHIELD BROKEN', '#9fd8ff', 17, 1.0);
    if (G.audio) G.audio.play('shatter', z.x, z.z);
  }

  // Rivet's micro-missiles. For a moment they keep their launch velocity (up and out of the pod),
  // then they steer harder and harder onto the target and dive. Returns true once it has blown up.
  const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3();
  function missileStep(l, dt) {
    const o = l.o;
    let tg = l.target;
    if (tg && (!tg.alive || tg.y < -0.9 || tg.state === 'burrow')) tg = l.target = null;
    // lost its target: lock onto whatever is nearest to where it is, else come down on the aim point
    if (!tg && !l.dumb) { tg = l.target = G.zombies.nearest(l.x, l.z, 6) || null; if (!tg) l.dumb = true; }
    const sp = Math.min(25, 10 + l.t * 30);
    const tall = tg ? (tg.scale || 1) * (tg.boss ? 1.6 : 1) : 1;
    const tx = tg ? tg.x : o.tx, ty = tg ? 0.9 * tall : 0, tz = tg ? tg.z : o.tz;
    if (l.t > 0.1) {
      const dx = tx - l.x, dy = ty - l.y, dz = tz - l.z, d = Math.hypot(dx, dy, dz) || 1;
      const k = Math.min(1, dt * (3 + l.t * 14));
      l.vx += (dx / d * sp - l.vx) * k; l.vy += (dy / d * sp - l.vy) * k; l.vz += (dz / d * sp - l.vz) * k;
      const vl = Math.hypot(l.vx, l.vy, l.vz) || 1, s = sp / vl;
      l.vx *= s; l.vy *= s; l.vz *= s;
    }
    l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt;
    // the body points along its flight; a hot flare and a thin smoke trail behind it
    const vl = Math.hypot(l.vx, l.vy, l.vz) || 1;
    _dir.set(l.vx / vl, l.vy / vl, l.vz / vl);
    l.mesh.position.set(l.x, l.y, l.z); l.mesh.quaternion.setFromUnitVectors(_up, _dir);
    const bx = l.x - _dir.x * 0.22, by = l.y - _dir.y * 0.22, bz = l.z - _dir.z * 0.22;
    G.fx.add.spawn(bx, by, bz, 0, 0, 0, 0.1, 0.5, 0.12, 5, 2.4, 0.7, 1, 0);
    G.fx.add.spawn(bx - _dir.x * 0.25, by - _dir.y * 0.25, bz - _dir.z * 0.25, 0, 0, 0, 0.16, 0.26, 0.05, 4, 1.4, 0.35, 0.8, 0);
    if (Math.random() < 0.8 * G.q.parts) G.fx.smk.spawn(bx, by, bz, rand(-0.2, 0.2), 0.25, rand(-0.2, 0.2), 0.75, 0.14, 0.55, 0.5, 0.5, 0.52, 0.5, 0, 0, 1);
    // it blows up next to its target, on the ground, or when the fuel runs out
    let boom = l.y < 0.12 || l.t > 2.6;
    if (tg && (tg.x - l.x) ** 2 + (tg.z - l.z) ** 2 < (tg.r + 0.3) ** 2 && l.y < 2.2 * tall) boom = true;
    if (!boom) return false;
    C.explode(l.x, l.z, o.r, o.dmg, { src: 'ability', knock: 3.5, color: [4.2, 2.0, 0.55], heavy: 0.32, quiet: true, tag: 'msl' });
    if (G.audio) G.audio.play('mslHit', l.x, l.z);
    for (let k = 0; k < (o.cluster || 0); k++) {
      const a = rand(0, TAU), d = rand(1.4, 2.6);
      C.lob('bomblet', l.x, l.z, l.x + Math.cos(a) * d, l.z + Math.sin(a) * d, { y: 0.5, dmg: o.dmg * 0.4, r: o.r * 0.7, flight: 0.4, arc: 1.4 });
    }
    return true;
  }

  function land(l) {
    const o = l.o;
    if (l.kind === 'grenade' || l.kind === 'bomblet') {
      C.explode(l.x, l.z, o.r, o.dmg, { src: o.src || 'ability', knock: 8, heavy: l.kind === 'bomblet' ? 0.6 : 1, stun: o.stun });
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
    } else if (l.kind === 'flak') {
      // a small blast, then a ring of shrapnel
      C.explode(l.x, l.z, o.r, o.dmg, { src: 'gear', knock: 4, heavy: 0.5, color: [3, 2.2, 1.2], quiet: true });
      if (G.audio) G.audio.play('boomSmall', l.x, l.z);
      const off = rand(0, TAU);
      for (let i = 0; i < o.shards; i++) {
        const a = off + (i / o.shards) * TAU;
        C.bullet(l.x, 1.0, l.z, Math.cos(a), Math.sin(a), { speed: 26, dmg: o.shardDmg, pierce: 1, range: 6.5, knock: 0.6, color: [4, 2.6, 1.2], width: 0.07, len: 0.8, src: 'gear' });
      }
    } else if (l.kind === 'mortar') {
      C.explode(l.x, l.z, o.r, o.dmg, { src: o.src || 'gear', knock: 9, heavy: 0.9, color: [4.2, 1.8, 0.45], stun: o.stun });
      G.fx.dirt(l.x, l.z, 14); G.fx.shake(0.12);
    } else if (l.kind === 'acid') {
      if (G.audio) G.audio.play('splat', l.x, l.z);
      for (let i = 0; i < 10 * G.q.parts; i++) G.fx.drp.spawn(l.x, 0.3, l.z, rand(-3, 3), rand(1, 3), rand(-3, 3), 0.5, 0.12, 0.05, 0.5, 1.4, 0.1, 1, 1, 12, 0.5);
      const r = o.r * (P() ? P().st.area : 1);
      C.area('bio', l.x, l.z, r, o.dps, o.dur, { src: 'gear', corrode: o.corrode, slow: o.slow, poison: o.poison });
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

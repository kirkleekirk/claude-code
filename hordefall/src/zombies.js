// Zombie horde: AI, separation, status effects, attacks, special types, the boss.
// Every regular zombie is one instance of a single GPU-animated mesh.
import * as THREE from 'three';
import { G, ARENA } from './state.js';
import { ZTYPES, BOSSES, FRENZY } from './data.js';
import { buildZombieGeometry, makeZombieMaterials, buildBoss, buildHive, buildJuggernaut } from './models.js';
import { SpatialHash } from './spatial.js';
import { makeDiscTexture } from './textures.js';
import { rand, pick, clamp, damp, dampAngle, TAU, smooth, chance } from './util.js';
const ONE = { hp: 1, dmg: 1, spd: 1, chill: 0 };

const MAX = 260;
const GROUND_DISC = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const glowTex = makeDiscTexture(128), glowMats = {};
const glowMat = (def) => glowMats[def.id] || (glowMats[def.id] = new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(...def.glow), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export function createZombies(scene) {
  const geo = buildZombieGeometry();
  const { mat, depth } = makeZombieMaterials();
  const attr = (k) => new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage);
  const aAnim = attr(4), aColors = attr(3), aFx = attr(4), aFeat = attr(4), aFeat2 = attr(4);
  geo.setAttribute('iAnim', aAnim); geo.setAttribute('iColors', aColors); geo.setAttribute('iFx', aFx); geo.setAttribute('iFeat', aFeat); geo.setAttribute('iFeat2', aFeat2);
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false; mesh.count = 0;
  scene.add(mesh);

  const hash = new SpatialHash(2.5);
  const near = [];
  let bossObj = null;

  const Z = {
    list: [], hash, mesh, alive: 0, boss: null,
    clear() {
      for (const z of Z.list) if (z.boss && z.model) scene.remove(z.model.root);
      Z.list.length = 0; Z.alive = 0; Z.boss = null; mesh.count = 0; hash.clear(); Z.clearQuakes();
    },

    spawn(type, x, z, opts = {}) {
      if (Z.list.length >= MAX - 2) return null;
      const d = ZTYPES[type];
      const w = G.waves ? G.waves.scale : { hp: 1, dmg: 1, spd: 1 }, M = G.waves ? G.waves.map : ONE;
      const elite = !!opts.elite;
      const s = rand(d.scale[0], d.scale[1]) * (elite ? 1.28 : 1) * (opts.scaleMul || 1);
      const hp = d.hp * w.hp * M.hp * (elite ? 4.2 : 1) * (opts.hpMul || 1);
      const burrow = !!d.burrow && opts.rise !== false;
      const zz = {
        type, d, x, z, vx: 0, vz: 0, kx: 0, kz: 0, y: opts.rise === false ? 0 : -1.7,
        yaw: rand(0, TAU), speed: rand(d.speed[0], d.speed[1]) * w.spd * M.spd * (elite ? 1.08 : 1),
        hp, maxHp: hp, r: d.radius * s / ((d.scale[0] + d.scale[1]) / 2), scale: s, mass: d.mass * (elite ? 2.5 : 1),
        dmg: d.dmg * w.dmg * M.dmg * (elite ? 1.4 : 1), xp: (opts.xp ?? d.xp) * (elite ? 5 : 1), elite,
        phase: rand(0, TAU), seed: rand(0, 100), state: burrow ? 'burrow' : opts.rise === false ? 'walk' : 'rise', stateT: 0, riseDur: 1,
        atkCd: rand(0.3, 1), atkT: 0, flash: 0, burnT: 0, burnDps: 0, burnTick: 0, slowT: 0, slowK: 0, stunT: 0,
        deadT: 0, fuse: -1, spitCd: rand(1, 2.5), wander: rand(-0.6, 0.6), stuckT: 0, progT: rand(0, 2), lastDist: 99, noProg: 0,
        skin: pick(d.skins), shirt: pick(d.shirts), pants: pick(d.pants),
        eye: elite ? 0xff2aff : d.eye, alive: true, boss: false, hitId: 0,
        // riot shield, screamer frenzy, burrower tunnelling
        shieldHp: d.shield ? hp * d.shield : 0, frenzyT: 0, screamCd: rand(2.5, 4.5), screamT: 0, burrowT: 0, surfT: 0, rumbleT: 0, tele: null,
      };
      if (elite) zz.shirt = 0x2a1a2e;
      Z.list.push(zz); Z.alive++;
      if (zz.state === 'rise' && G.fx) G.fx.dirt(x, z, 8);
      if (zz.state === 'burrow' && G.fx) G.fx.dirt(x, z, 4);
      return zz;
    },

    spawnBoss(x, z, kind = 'abomination') {
      const def = BOSSES[kind] || BOSSES.abomination;
      const w = G.waves ? G.waves.scale : { hp: 1, dmg: 1, spd: 1 }, M = G.waves ? G.waves.map : ONE;
      const model = def.id === 'hive' ? buildHive() : def.id === 'juggernaut' ? buildJuggernaut() : buildBoss(pick([0x5b6650, 0x665648, 0x4c5a58]));
      model.root.scale.setScalar(def.scale);
      // coloured glow under the boss so it always reads, even in the dark
      const glow = new THREE.Mesh(GROUND_DISC, glowMat(def));
      glow.scale.set(5.5 / def.scale, 1, 5.5 / def.scale); glow.position.y = 0.06; glow.renderOrder = 3;
      model.root.add(glow);
      scene.add(model.root);
      const bk = (v) => 1 + (v - 1) * 0.7;  // bosses take the map's toughness at 70%
      const hp = def.hp * w.hp * bk(M.hp) * (1 + (G.run ? G.run.bossesKilled : 0) * 0.35);
      const P = G.player;
      const b = {
        type: 'boss', kind: def.id, d: def, x, z, vx: 0, vz: 0, kx: 0, kz: 0, y: -3.5, yaw: P ? Math.atan2(P.x - x, P.z - z) : 0, speed: def.speed * Math.min(1.3, w.spd),
        hp, maxHp: hp, r: def.radius, scale: def.scale, mass: 40, dmg: def.dmg * w.dmg * bk(M.dmg), xp: def.xp, elite: false,
        phase: 0, seed: 0, state: 'rise', stateT: 0, atkCd: 3, atkT: 0, flash: 0, burnT: 0, burnDps: 0, burnTick: 0,
        slowT: 0, slowK: 0, stunT: 0, deadT: 0, alive: true, boss: true, model, act: null, actT: 0, tele: null, lane: null, enraged: false, hitId: 0,
        nextAct: 3.5, chargeDir: [0, 0], windT: 0.9, chargeN: 0, shots: 0, trailT: 1.5, wave2T: 0,
        armor: def.armor ? def.armor[0] : 0, stage: 0, tag: def.armor ? 'ARMORED' : '',
      };
      Z.list.push(b); Z.alive++; Z.boss = b;
      if (G.fx) { G.fx.dirt(x, z, 30); G.fx.shake(0.6); }
      if (G.audio) G.audio.play(def.id === 'hive' ? 'screech' : 'roar');
      return b;
    },

    // Random spawn point around (px,pz): outside the view when possible, never inside props.
    findSpawn(px, pz, minD = 14, maxD = 22) {
      const W = G.world;
      for (let i = 0; i < 24; i++) {
        const a = rand(0, TAU), d = rand(minD, maxD);
        let x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
        x = clamp(x, -ARENA + 1, ARENA - 1); z = clamp(z, -ARENA + 1, ARENA - 1);
        const dd = Math.hypot(x - px, z - pz);
        if (dd < minD * 0.6) continue;
        if (W.colliders.blocked(x, z, 0.9)) continue;
        return [x, z];
      }
      return [clamp(px + rand(-20, 20), -ARENA, ARENA), clamp(pz + rand(-20, 20), -ARENA, ARENA)];
    },

    relocate(z, minD, maxD) {
      const P = G.player; if (!P) return;
      const [sx, sz] = Z.findSpawn(P.x, P.z, minD, maxD);
      z.x = sx; z.z = sz; z.kx = z.kz = 0; z.state = z.d.burrow ? 'burrow' : 'rise'; z.stateT = 0; z.burrowT = 0; z.y = -1.7; z.lastDist = 99; z.noProg = 0;
      if (z.tele) { G.fx.endTelegraph(z.tele); z.tele = null; }
      if (G.fx) G.fx.dirt(sx, sz, 6);
    },

    countAlive(type) { let n = 0; for (const z of Z.list) if (z.alive && z.type === type) n++; return n; },

    // nearest live zombie to (x,z) within r
    nearest(x, z, r, filter) { return hash.nearest(x, z, r, (e) => e.alive && e.y > -0.9 && (!filter || filter(e))); },
    query(x, z, r, out) { hash.query(x, z, r, out); for (let i = out.length - 1; i >= 0; i--) if (!out[i].alive) out.splice(i, 1); return out; },

    update(dt) {
      const P = G.player, t = G.time;
      hash.clear();
      for (const z of Z.list) if (z.alive) hash.insert(z);

      for (let i = 0; i < Z.list.length; i++) {
        const z = Z.list[i];
        if (!z.alive) {
          z.deadT += dt; z.flash = Math.max(0, z.flash - dt * 7);
          if (z.boss) { updateBossDeath(z, dt); if (z.deadT > 4) { scene.remove(z.model.root); Z.list.splice(i--, 1); } continue; }
          if (z.deadT > 2.6) { Z.list.splice(i--, 1); }
          continue;
        }
        z.flash = Math.max(0, z.flash - dt * 7);
        // status effects
        if (z.burnT > 0) {
          z.burnT -= dt; z.burnTick -= dt;
          if (z.burnTick <= 0) { z.burnTick = 0.33; G.combat.damageZombie(z, z.burnDps * 0.33, { burn: true, noKnock: true, color: '#ff9a3a', silent: true }); if (!z.alive) continue; }
          if (chance(dt * 14 * G.q.parts)) G.fx.fire(z.x + rand(-0.2, 0.2), 1.0 * z.scale, z.z + rand(-0.2, 0.2), 0.6 * z.scale);
        }
        if (z.psnT > 0) {
          // poison (Venom Rounds, Blight): stacks tick together every half second
          z.psnT -= dt; z.psnTick -= dt;
          if (z.psnTick <= 0) {
            z.psnTick = 0.5;
            G.combat.damageZombie(z, z.psnDps * z.psn * 0.5, { dot: true, noKnock: true, silent: true, noBlood: true, src: 'special', color: '#9dff6a' });
            if (chance(0.3)) G.fx.number(z.x, 2.0 * z.scale, z.z, z.psnDps * z.psn * 0.5, '#9dff6a', false);
            if (!z.alive) continue;
          }
          if (chance(dt * 7 * G.q.parts)) G.fx.add.spawn(z.x + rand(-0.25, 0.25), 1.3 * z.scale, z.z + rand(-0.25, 0.25), 0, rand(0.5, 1.1), 0, 0.6, 0.2, 0.04, 0.5, 2.4, 0.3, 0.75, 0);
        }
        if (z.slowT > 0) z.slowT -= dt;
        if (z.stunT > 0) z.stunT -= dt;
        if (z.atkCd > 0) z.atkCd -= dt;

        if (z.state === 'burrow') { updateBurrow(z, dt, P); continue; }
        if (z.state === 'emerge') { updateEmerge(z, dt, P); continue; }
        if (z.state === 'dig') {
          z.stateT += dt;
          z.y = -1.7 * smooth(Math.min(1, z.stateT / 0.55));
          if (chance(dt * 30)) G.fx.dirt(z.x, z.z, 2);
          if (z.stateT >= 0.55) { z.state = 'burrow'; z.burrowT = 0; z.y = -1.7; }
          continue;
        }
        if (z.state === 'rise') {
          z.stateT += dt;
          const k = smooth(Math.min(1, z.stateT / (z.boss ? 2.0 : z.riseDur)));
          z.y = (z.boss ? -3.5 : -1.7) * (1 - k);
          if (chance(dt * 10)) G.fx.dirt(z.x, z.z, 2);
          if (k >= 1) { z.state = 'walk'; z.y = 0; }
          if (P) z.yaw = Math.atan2(P.x - z.x, P.z - z.z);
          continue;
        }
        if (z.boss) { updateBoss(z, dt, P); continue; }

        // --- steering ---
        let dx = 0, dz = 0, dist = 99;
        if (P && P.alive) { dx = P.x - z.x; dz = P.z - z.z; dist = Math.hypot(dx, dz) || 0.001; dx /= dist; dz /= dist; }
        else { dx = Math.sin(z.seed + t * 0.2); dz = Math.cos(z.seed + t * 0.2); }
        // a little personal wander so the horde does not move as one block
        const wa = z.wander * Math.sin(t * 0.7 + z.seed);
        const cw = Math.cos(wa), sw = Math.sin(wa);
        let mx = dx * cw - dz * sw, mz = dx * sw + dz * cw;
        let spd = z.speed * (z.slowT > 0 ? 1 - z.slowK : 1) * (z.stunT > 0 ? 0 : 1);
        if (G.player && G.player.auraSlow && dist < G.player.auraR + z.r) spd *= 1 - G.player.auraSlow;
        const frenzy = z.frenzyT > t;
        if (frenzy) spd *= 1 + FRENZY.haste;

        if (z.d.scream) { // screamer: hangs back behind the horde and whips it into a frenzy
          const S = z.d.scream;
          if (dist < S.keep[1]) spd *= dist < S.keep[0] ? -0.5 : 0.1;
          if (z.screamT > 0) {
            z.screamT -= dt; spd = 0;
            if (z.screamT <= 0) scream(z);
          } else if ((z.screamCd -= dt) <= 0 && z.stunT <= 0 && dist < 17 && P && P.alive) {
            z.screamT = 0.85; z.screamCd = S.cd * rand(0.9, 1.15);
            G.fx.ring(z.x, z.z, S.r * 0.9, 0.4, 0.85, 1.2, 0.5, 2.6);
          }
        }
        if (z.d.burrow) { // burrower: dives back underground when the survivor runs off
          z.surfT += dt;
          if (z.surfT > 6 && dist > 8 && z.stunT <= 0 && z.atkT <= 0) {
            z.state = 'dig'; z.stateT = 0; z.surfT = 0; z.burnT = 0; z.slowT = 0;
            G.fx.dirt(z.x, z.z, 12); if (G.audio) G.audio.play('rumble', z.x, z.z);
            continue;
          }
        }

        if (z.d.ranged && dist < z.d.ranged.range) { // spitter keeps its distance
          spd *= dist < z.d.ranged.range * 0.55 ? -0.45 : 0.08;
          z.spitCd -= dt;
          if (z.spitCd <= 0 && P && P.alive && z.stunT <= 0) {
            z.spitCd = z.d.ranged.cd * rand(0.85, 1.2); z.atkT = 0.45;
            G.combat.spit(z, P.x, P.z);
          }
        }
        if (z.d.explode && z.fuse < 0 && dist < 1.9 && P && P.alive) { z.fuse = 0.65; if (G.audio) G.audio.play('fuse', z.x, z.z); }
        if (z.fuse >= 0) {
          z.fuse -= dt; spd *= 0.3; z.flash = 0.5 + 0.5 * Math.sin(t * 40);
          if (z.fuse <= 0) { G.combat.killZombie(z, { explode: true }); continue; }
        }

        // melee
        const reach = z.r + (P ? P.r : 0.4) + 0.38;
        if (z.atkT > 0) {
          z.atkT -= dt; spd *= 0.25;
          if (z.atkT <= 0 && !z.d.ranged && P && P.alive && dist < reach + 0.45) {
            P.takeDamage(z.dmg * (frenzy ? 1 + FRENZY.dmg : 1), z);
            if (G.waves.map.chill) P.chill(G.waves.map.chill);  // Whiteout: frostbitten hands slow you
          }
        } else if (!z.d.ranged && dist < reach && z.atkCd <= 0 && z.stunT <= 0) {
          z.atkT = 0.34; z.atkCd = 1.05;
          if (z.type === 'brute' && G.audio) G.audio.play('growl', z.x, z.z);
        }

        // integrate
        z.vx = damp(z.vx, mx * spd, 6, dt); z.vz = damp(z.vz, mz * spd, 6, dt);
        z.kx *= Math.exp(-7 * dt); z.kz *= Math.exp(-7 * dt);
        const ox = z.x, oz = z.z;
        z.x += (z.vx + z.kx) * dt; z.z += (z.vz + z.kz) * dt;

        // separation from neighbours (positional, mass weighted)
        hash.query(z.x, z.z, z.r + 0.9, near, 0.9);
        for (let k = 0; k < near.length; k++) {
          const o = near[k]; if (o === z || !o.alive || o.y < -1) continue;
          const ddx = z.x - o.x, ddz = z.z - o.z, rr = z.r + o.r, d2 = ddx * ddx + ddz * ddz;
          if (d2 < rr * rr && d2 > 1e-6) {
            const d = Math.sqrt(d2), push = (rr - d) * 0.5, w = o.mass / (o.mass + z.mass);
            z.x += (ddx / d) * push * w * 1.6; z.z += (ddz / d) * push * w * 1.6;
          }
        }
        // don't overlap the player
        if (P && P.alive) {
          const ddx = z.x - P.x, ddz = z.z - P.z, rr = z.r + P.r, d2 = ddx * ddx + ddz * ddz;
          if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); z.x += (ddx / d) * (rr - d); z.z += (ddz / d) * (rr - d); }
        }
        if (G.world.collide(z, z.r)) {
          // slide around obstacles: nudge sideways relative to the goal
          z.stuckT += dt;
          if (z.stuckT > 0.35) { z.x += -dz * Math.sign(z.wander || 1) * spd * dt * 0.9; z.z += dx * Math.sign(z.wander || 1) * spd * dt * 0.9; }
        } else z.stuckT = Math.max(0, z.stuckT - dt);
        const lim = ARENA + 4;
        z.x = clamp(z.x, -lim, lim); z.z = clamp(z.z, -lim, lim);

        // facing + gait
        const mvx = z.x - ox, mvz = z.z - oz, moved = Math.hypot(mvx, mvz) / Math.max(dt, 1e-4);
        // riot zombies turn slowly behind their shield: circle them to hit their backs
        if (dist < 30) z.yaw = dampAngle(z.yaw, Math.atan2(dx, dz), z.shieldHp > 0 ? z.d.turn : 8, dt);
        z.phase += dt * (1.2 + moved * (z.type === 'runner' ? 2.2 : 2.6)) * (z.d.gait === 3 ? 0.75 : 1);

        // too far behind, or wedged behind a fence / building? bring it back near the action
        if (P && P.alive) {
          if (dist > 30 && chance(dt * 0.6)) Z.relocate(z, 14, 19);
          z.progT += dt;
          if (z.progT > 2) {
            z.progT = 0;
            const stalled = dist > 12 && z.lastDist - dist < 0.6 && (!z.d.ranged || dist > z.d.ranged.range + 3);
            z.noProg = stalled ? z.noProg + 1 : 0;
            z.lastDist = dist;
            if (z.noProg >= 3) { z.noProg = 0; Z.relocate(z, 11, 16); }
          }
        }

        if (z.elite && chance(dt * 6 * G.q.parts)) G.fx.add.spawn(z.x + rand(-0.5, 0.5), rand(0.3, 2), z.z + rand(-0.5, 0.5), 0, 1, 0, 0.6, 0.3, 0.05, 2.5, 0.4, 3, 0.8, 0);
        if (frenzy && chance(dt * 4 * G.q.parts)) G.fx.add.spawn(z.x + rand(-0.4, 0.4), rand(1.2, 1.9) * z.scale, z.z + rand(-0.4, 0.4), 0, 1.2, 0, 0.5, 0.22, 0.04, 1.4, 0.7, 3.4, 0.8, 0);
      }
      updateQuakes(dt);
      writeInstances(t);
    },
  };

  function writeInstances(t) {
    const A = aAnim.array, C = aColors.array, F = aFx.array, E = aFeat.array, E2 = aFeat2.array;
    let n = 0;
    for (const z of Z.list) {
      if (z.boss) { renderBoss(z, t); continue; }
      if (n >= MAX) break;
      let pitch = 0, roll = 0, legs = 0, armL = -1.45, armR = -1.5, head = Math.sin(t * 0.9 + z.seed) * 0.22, y = z.y;
      const d = z.d;
      if (z.alive) {
        const ph = z.phase;
        const shielded = z.shieldHp > 0;
        if (d.gait === 2) { // runner
          pitch = d.lean; legs = Math.sin(ph) * 0.75; armL = -1.2 + Math.sin(ph) * 0.6; armR = -1.2 - Math.sin(ph) * 0.6;
        } else if (d.gait === 4 && shielded) { // riot: shield braced in front, baton arm swinging
          legs = Math.sin(ph) * 0.42; armL = -1.0 + Math.sin(ph) * 0.05; armR = -0.35 - Math.sin(ph) * 0.3; roll = Math.sin(ph) * 0.04; pitch = 0.06;
        } else if (d.gait === 5) { // burrower: hunched over, raking with its claws
          pitch = 0.36; legs = Math.sin(ph) * 0.55; armL = -0.95 + Math.sin(ph) * 0.45; armR = -0.95 - Math.sin(ph) * 0.45;
        } else if (d.gait === 3) { // heavy
          legs = Math.sin(ph) * 0.4; armL = -0.45 + Math.sin(ph) * 0.35; armR = -0.45 - Math.sin(ph) * 0.35; roll = Math.sin(ph) * 0.06; pitch = 0.12;
        } else {
          legs = Math.sin(ph) * 0.5; roll = Math.sin(ph * 0.5) * 0.09;
          armL += Math.sin(ph * 0.5 + 1) * 0.16; armR += Math.sin(ph * 0.5) * 0.16;
        }
        y += Math.abs(Math.sin(ph)) * 0.04;
        if (z.atkT > 0) {
          const k = z.atkT / 0.34;
          if (d.gait === 4 && shielded) armR = -2.6 * k - 0.4 * (1 - k); else armL = armR = -2.5 * k - 0.4 * (1 - k);
          pitch += 0.25 * (1 - k);
        }
        if (z.screamT > 0) { pitch = -0.38; armL = -2.4 + Math.sin(t * 40) * 0.1; armR = -2.3 + Math.cos(t * 38) * 0.1; head = Math.sin(t * 50) * 0.12; }
        if (z.state === 'rise') { armL = -2.8 + Math.sin(t * 9 + z.seed) * 0.2; armR = -2.7 + Math.cos(t * 8 + z.seed) * 0.2; pitch = -0.2; }
        if (z.stunT > 0) { roll = Math.sin(t * 30) * 0.12; }
      } else { // falling backwards, then sinking
        const k = smooth(Math.min(1, z.deadT / 0.45));
        pitch = -1.45 * k; armL = -2.6; armR = -2.2; legs = 0.3 * k;
        y = z.deadT > 1.3 ? -(z.deadT - 1.3) * 0.5 : 0;
      }
      _e.set(pitch, z.yaw, roll, 'YXZ'); _q.setFromEuler(_e);
      const shape = d.shape;
      _m.compose(_p.set(z.x, y, z.z), _q, shape ? _s.set(z.scale * shape[0], z.scale * shape[1], z.scale * shape[0]) : _s.set(z.scale, z.scale, z.scale));
      mesh.setMatrixAt(n, _m);
      const o4 = n * 4, o3 = n * 3;
      A[o4] = legs; A[o4 + 1] = armL; A[o4 + 2] = armR; A[o4 + 3] = head;
      C[o3] = z.skin; C[o3 + 1] = z.shirt; C[o3 + 2] = z.pants;
      F[o4] = z.flash; F[o4 + 1] = z.burnT > 0 ? 0.55 + Math.sin(t * 20 + z.seed) * 0.2 : 0; F[o4 + 2] = z.frozenT > t ? 2.2 : z.psnT > 0 ? -0.55 - 0.08 * z.psn : z.slowT > 0 ? 0.5 : 0;
      const frenzy = z.alive && z.frenzyT > t;
      F[o4 + 3] = frenzy ? 1 : z.alive ? 0.5 + 0.5 * Math.sin(t * 3 + z.seed) : Math.max(0, 1 - z.deadT * 2);
      const swell = z.fuse >= 0 ? 1 + (0.65 - z.fuse) * 0.6 : 1;
      E[o4] = d.belly ? swell : 0; E[o4 + 1] = d.sac ? 1 + Math.sin(t * 5 + z.seed) * 0.08 : 0; E[o4 + 2] = d.spikes || z.elite ? 1 : 0;
      E[o4 + 3] = z.alive ? (frenzy ? FRENZY.eye : z.eye) : 0;
      E2[o4] = z.shieldHp > 0 ? 1 : 0;
      E2[o4 + 1] = d.maw ? (z.screamT > 0 ? 1.3 + Math.sin(t * 40) * 0.12 : 1) : 0;
      E2[o4 + 2] = d.claws ? 1 : 0;
      E2[o4 + 3] = d.shield ? 1 : 0;
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    for (const a of [aAnim, aColors, aFx, aFeat, aFeat2]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16);
  }

  // ------------------------------------------------------- special types --
  // Screamer: a shriek that heals the zombies around it and sends them into a frenzy.
  function scream(z) {
    const S = z.d.scream, t = G.time;
    G.fx.ring(z.x, z.z, 0.4, S.r, 0.5, 1.6, 0.7, 4.2);
    G.fx.ring(z.x, z.z, 0.2, S.r * 0.6, 0.35, 2.4, 1.0, 5);
    if (G.audio) G.audio.play('scream', z.x, z.z);
    hash.query(z.x, z.z, S.r, near, 0.5);
    for (const o of near) {
      if (!o.alive || o === z || o.boss || o.y < -1) continue;
      if (!(o.frenzyT > t)) G.fx.sparks(o.x, 1.7 * o.scale, o.z, 3, 1.4, 0.7, 3.4, 3);
      o.frenzyT = t + S.dur;
      o.hp = Math.min(o.maxHp, o.hp + o.maxHp * S.heal);
    }
    const P = G.player;
    if (P && P.alive && Math.hypot(P.x - z.x, P.z - z.z) < S.r + 3) G.fx.shake(0.18);
  }
  // Burrower: tunnels toward the survivor, untouchable, then bursts out under their feet.
  function updateBurrow(z, dt, P) {
    const B = z.d.burrow;
    z.burrowT += dt;
    let dx = 0, dz = 0, dist = 99;
    if (P && P.alive) { dx = P.x - z.x; dz = P.z - z.z; dist = Math.hypot(dx, dz) || 0.001; dx /= dist; dz /= dist; }
    const spd = B.speed * Math.min(1.25, G.waves ? G.waves.scale.spd : 1);
    const arrived = dist < 2.0 || z.burrowT > 7 || !P || !P.alive;
    const blocked = G.world.colliders.blocked(z.x, z.z, 0.6);
    if (arrived && blocked && z.burrowT > 9) G.world.collide(z, 0.8);  // wedged against props: squeeze out and surface
    else if (!arrived || blocked) {
      const wob = arrived ? 0 : Math.sin(G.time * 2.3 + z.seed) * 0.55, c = Math.cos(wob), s = Math.sin(wob);
      z.x += (dx * c - dz * s) * spd * dt; z.z += (dx * s + dz * c) * spd * dt;
      const lim = ARENA - 1; z.x = clamp(z.x, -lim, lim); z.z = clamp(z.z, -lim, lim);
      z.yaw = Math.atan2(dx, dz);
      if (chance(dt * 24 * G.q.parts)) G.fx.dirt(z.x + rand(-0.3, 0.3), z.z + rand(-0.3, 0.3), 1);
      if ((z.rumbleT -= dt) <= 0) { z.rumbleT = 0.8; if (G.audio && dist < 22) G.audio.play('rumble', z.x, z.z); }
      return;
    }
    z.state = 'emerge'; z.stateT = 0;
    z.tele = G.fx.telegraph(z.x, z.z, B.erupt, B.warn, 0xff7a1a);
  }
  function updateEmerge(z, dt, P) {
    const B = z.d.burrow;
    z.stateT += dt;
    if (chance(dt * 30 * G.q.parts)) G.fx.dirt(z.x + rand(-0.8, 0.8), z.z + rand(-0.8, 0.8), 1);
    if (z.stateT < B.warn) return;
    G.fx.endTelegraph(z.tele); z.tele = null;
    G.fx.dirt(z.x, z.z, 24); G.fx.ring(z.x, z.z, 0.3, B.erupt * 1.15, 0.35, 2.2, 1.3, 0.5); G.fx.shake(0.2);
    if (G.audio) G.audio.play('erupt', z.x, z.z);
    if (P && P.alive && Math.hypot(P.x - z.x, P.z - z.z) < B.erupt + P.r) { P.takeDamage(z.dmg * B.dmg, z); P.knock(P.x - z.x, P.z - z.z, 11); }
    z.state = 'rise'; z.stateT = 0; z.riseDur = 0.3; z.surfT = 0; z.atkCd = 0.5;
  }

  // ------------------------------------------------------------------ boss --
  // Every boss shares movement, the contact swipe, enrage and death; BOSS_AI holds what differs:
  // pick (choose the next attack), start / act (run it), optional idle, stage and render.
  function updateBoss(b, dt, P) {
    const AI = BOSS_AI[b.kind];
    b.flash = Math.max(0, b.flash - dt * 6);
    if (b.d.enrage && !b.enraged && b.hp < b.maxHp * 0.5) {
      b.enraged = true; b.speed *= 1.25; b.tag = 'ENRAGED';
      if (G.audio) G.audio.play(b.kind === 'hive' ? 'screech' : 'roar'); G.fx.shake(0.4);
      if (G.ui) G.ui.banner('ENRAGED', b.d.enrage, 1.6, true);
    }
    if (AI.stage) AI.stage(b);
    let dx = P.x - b.x, dz = P.z - b.z; const dist = Math.hypot(dx, dz) || 0.001; dx /= dist; dz /= dist;
    b.nextAct -= dt;
    const spd = b.speed * (b.slowT > 0 ? 1 - b.slowK * 0.5 : 1);
    if (b.act === null) {
      b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 3, dt);
      if (P.alive && b.nextAct <= 0) { const a = AI.pick(b, dist); if (a) startAct(b, a); else b.nextAct = 0.6; }
      // swipe when touching
      if (P.alive && dist < b.r + P.r + 0.7 && b.atkCd <= 0) { b.atkCd = 1.4; b.swipeT = 0.35; P.takeDamage(b.dmg * 0.6, b); G.fx.shake(0.2); }
      b.vx = damp(b.vx, dx * spd, 4, dt); b.vz = damp(b.vz, dz * spd, 4, dt);
      if (AI.idle) AI.idle(b, dt, P);
    } else {
      b.actT += dt;
      AI.act(b, dt, P, dx, dz, dist);
    }
    b.kx *= Math.exp(-5 * dt); b.kz *= Math.exp(-5 * dt);
    b.x += (b.vx + b.kx * 0.2) * dt; b.z += (b.vz + b.kz * 0.2) * dt;
    b.hitWall = G.world.collide(b, b.r * 0.85);
    const lim = ARENA;
    if (Math.abs(b.x) > lim || Math.abs(b.z) > lim) b.hitWall = true;
    b.x = clamp(b.x, -lim, lim); b.z = clamp(b.z, -lim, lim);
    if (P.alive) { // push player out
      const ddx = P.x - b.x, ddz = P.z - b.z, rr = b.r + P.r, d2 = ddx * ddx + ddz * ddz;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); P.x += (ddx / d) * (rr - d); P.z += (ddz / d) * (rr - d); }
    }
    if (b.act === 'charge' && b.actT >= b.windT) b.yaw = Math.atan2(b.chargeDir[0], b.chargeDir[1]);
    b.phase += dt * (1 + Math.hypot(b.vx, b.vz) * 1.4);
    b.atkCd -= dt; if (b.swipeT > 0) b.swipeT -= dt;
  }
  function startAct(b, a) {
    b.act = a; b.actT = 0; b.didHit = false; b.shots = 0;
    BOSS_AI[b.kind].start(b, a);
  }
  function endAct(b) {
    if (b.lane) { G.fx.endLane(b.lane); b.lane = null; }
    if (b.tele) { G.fx.endTelegraph(b.tele); b.tele = null; }
    b.act = null; b.nextAct = rand(2.2, 3.8) * (b.enraged || b.stage >= 2 ? 0.7 : 1);
  }
  const play = (name, x, z) => { if (G.audio) G.audio.play(name, x, z); };
  const ahead = (b, d) => [b.x + Math.sin(b.yaw) * d, b.z + Math.cos(b.yaw) * d];
  const inArena = (x, z) => [clamp(x, -ARENA + 1, ARENA - 1), clamp(z, -ARENA + 1, ARENA - 1)];

  // Charge: wind up while a lane shows the path, then run it down. Returns true when the run is over.
  function charge(b, dt, P, dx, dz, speed, dmgMul) {
    if (b.actT < b.windT) {
      b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
      // aim tracks the survivor during the first half of the wind-up, then locks
      if (b.actT < b.windT * 0.5) { b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 6, dt); b.chargeDir = [Math.sin(b.yaw), Math.cos(b.yaw)]; }
      if (!b.lane) b.lane = G.fx.lane(b.x, b.z, b.chargeDir[0], b.chargeDir[1], 22, 2.6, b.windT + 1.4);
      b.lane.m.position.set(b.x + b.chargeDir[0] * 11, 0.07, b.z + b.chargeDir[1] * 11);
      b.lane.m.rotation.y = Math.atan2(b.chargeDir[0], b.chargeDir[1]) - Math.PI / 2;
      return false;
    }
    b.vx = b.chargeDir[0] * speed; b.vz = b.chargeDir[1] * speed;
    if (chance(dt * 30)) G.fx.dirt(b.x, b.z, 2);
    if (P.alive && !b.didHit && Math.hypot(P.x - b.x, P.z - b.z) < b.r + P.r + 0.4) {
      b.didHit = true; P.takeDamage(b.dmg * dmgMul, b); P.knock(b.chargeDir[0], b.chargeDir[1], 14); G.fx.shake(0.5);
    }
    // plough through zombies
    hash.query(b.x, b.z, b.r + 0.6, near);
    for (const o of near) if (o !== b && o.alive) { o.kx += b.chargeDir[0] * 10 - b.chargeDir[1] * 4; o.kz += b.chargeDir[1] * 10 + b.chargeDir[0] * 4; }
    return b.actT > b.windT + 1.2 || b.hitWall;
  }

  // Juggernaut shockwaves: a ring that rolls outward; jump it with a dash or be inside / outside it.
  const quakes = [];
  function quake(x, z, dmg) {
    quakes.push({ x, z, t: 0, life: 1.25, r0: 0.8, r1: 13, dmg, hit: false });
    G.fx.ring(x, z, 0.8, 13, 1.25, 1.1, 0.55, 0.14, 0.15, true);
  }
  function updateQuakes(dt) {
    const P = G.player;
    for (let i = quakes.length - 1; i >= 0; i--) {
      const q = quakes[i]; q.t += dt;
      const R = q.r0 + (q.r1 - q.r0) * Math.min(1, q.t / q.life);
      if (!q.hit && P && P.alive) {
        const d = Math.hypot(P.x - q.x, P.z - q.z);
        if (Math.abs(d - R) < 0.55 + P.r) { q.hit = true; P.takeDamage(q.dmg, { x: q.x, z: q.z }); P.knock(P.x - q.x, P.z - q.z, 8); }
      }
      if (chance(dt * 40 * G.q.parts)) { const a = rand(0, TAU); G.fx.dirt(q.x + Math.cos(a) * R, q.z + Math.sin(a) * R, 1); }
      if (q.t >= q.life) quakes.splice(i, 1);
    }
  }
  Z.clearQuakes = () => { quakes.length = 0; };
  Z.debugAct = (b, a) => startAct(b, a); // debug builds only (tests force a boss attack)
  // Juggernaut plating comes off in two stages
  function shedArmor(b, s) {
    for (const m of b.model.armor[s]) m.visible = false;
    const y = (s === 0 ? 3.3 : 2.3) * b.scale;
    for (let i = 0; i < 18 * G.q.parts; i++) G.fx.drp.spawn(b.x + rand(-1, 1), y, b.z + rand(-1, 1), rand(-5, 5), rand(3, 7), rand(-5, 5), 1.1, rand(0.15, 0.3), 0.1, 0.25, 0.26, 0.28, 1, 1, 16, 0.4);
    G.fx.sparks(b.x, y, b.z, 26, 3, 2.6, 2, 8);
    G.fx.shake(0.5);
    play('shatter', b.x, b.z); play('roar');
  }
  const countBrood = () => { let n = 0; for (const z of Z.list) if (z.alive && z.brood) n++; return n; };

  const BOSS_AI = {
    // The Abomination: ground slam, charge, and a pack of runners once enraged.
    abomination: {
      pick(b, dist) {
        if (dist < 7) return 'slam';
        if (dist < 20 && chance(0.6)) return 'charge';
        if (b.enraged && chance(0.5)) return 'summon';
        return null;
      },
      start(b, a) {
        if (a === 'slam') { const [sx, sz] = ahead(b, 1.8); b.tele = G.fx.telegraph(sx, sz, 4.2, 0.95); play('growl', b.x, b.z); }
        else if (a === 'charge') { b.windT = 0.9; play('roar'); }
        else play('roar');
      },
      act(b, dt, P, dx, dz) {
        if (b.act === 'slam') {
          b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
          if (b.actT >= 0.95 && !b.didHit) {
            b.didHit = true;
            const [sx, sz] = ahead(b, 1.8), R = 4.2;
            G.fx.explosion(sx, sz, 2.2, [2.5, 1.8, 1.0], 0.6); G.fx.ring(sx, sz, 0.5, R * 1.2, 0.5, 2, 1.2, 0.6);
            G.fx.dirt(sx, sz, 25); G.fx.shake(0.7);
            play('slam');
            if (P.alive && Math.hypot(P.x - sx, P.z - sz) < R + P.r) { P.takeDamage(b.dmg, b, false, true); P.knock(P.x - sx, P.z - sz, 9); }
            G.fx.endTelegraph(b.tele); b.tele = null;
          }
          if (b.actT > 1.5) endAct(b);
        } else if (b.act === 'charge') {
          if (charge(b, dt, P, dx, dz, 14, 0.75)) { G.fx.shake(0.3); endAct(b); }
        } else if (b.act === 'summon') {
          b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
          if (b.actT > 0.8 && !b.didHit) {
            b.didHit = true;
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU, x = b.x + Math.cos(a) * 3.5, z = b.z + Math.sin(a) * 3.5;
              if (!G.world.colliders.blocked(x, z, 0.5)) Z.spawn('runner', ...inArena(x, z));
            }
          }
          if (b.actT > 1.6) endAct(b);
        }
      },
      render(b, M) {
        const ph = b.phase, sp = Math.min(1, Math.hypot(b.vx, b.vz) / 3);
        M.legL.rotation.x = Math.sin(ph) * 0.45 * sp; M.legR.rotation.x = -Math.sin(ph) * 0.45 * sp;
        M.body.position.y = Math.abs(Math.sin(ph)) * 0.12 * sp;
        let armR = -0.2 + Math.sin(ph) * 0.3 * sp, armL = -0.1 - Math.sin(ph) * 0.3 * sp, torso = 0.45, head = 0;
        if (b.act === 'slam') {
          const k = b.actT;
          if (k < 0.85) { armR = -2.6 * smooth(k / 0.85); torso = 0.45 - 0.35 * smooth(k / 0.85); }
          else { const j = Math.min(1, (k - 0.85) / 0.12); armR = -2.6 + 2.9 * j; torso = 0.1 + 0.6 * j; }
        } else if (b.act === 'charge') {
          const run = b.actT >= b.windT;
          torso = run ? 0.85 : 0.45 - Math.sin(b.actT * 20) * 0.05; head = run ? 0 : -0.5;
          if (run) { armR = -1.2; armL = -1.2; }
        } else if (b.act === 'summon') { torso = 0.05; head = -0.7; armR = -2.8; armL = -2.8; }
        if (b.swipeT > 0) armR = -1.8 * (b.swipeT / 0.35);
        M.armR.rotation.x = armR; M.armL.rotation.x = armL; M.torso.rotation.x = torso; M.head.rotation.x = head;
      },
    },

    // The Hive Mother: acid barrages, broodling litters, a scythe lunge up close, an acid trail.
    hive: {
      pick(b, dist) {
        if (dist < 5.5 && chance(0.75)) return 'lunge';
        if (countBrood() < (b.enraged ? 12 : 8) && chance(0.45)) return 'brood';
        if (dist < 17) return 'barrage';
        return null;
      },
      start(b, a) {
        if (a === 'lunge') { b.at = ahead(b, 2.1); b.tele = G.fx.telegraph(b.at[0], b.at[1], 3.0, 0.6, 0x9aff2a); play('growl', b.x, b.z); }
        else if (a === 'barrage') play('screech');
        else play('brood', b.x, b.z);
      },
      act(b, dt, P) {
        b.vx = damp(b.vx, 0, 6, dt); b.vz = damp(b.vz, 0, 6, dt);
        if (b.act === 'lunge') {
          if (b.actT >= 0.6 && !b.didHit) {
            b.didHit = true; G.fx.endTelegraph(b.tele); b.tele = null;
            const [sx, sz] = b.at;
            G.fx.ring(sx, sz, 0.4, 3.3, 0.3, 1.2, 2.6, 0.5); G.fx.dirt(sx, sz, 14); G.fx.shake(0.35);
            play('slam', sx, sz);
            if (P.alive && Math.hypot(P.x - sx, P.z - sz) < 3.0 + P.r) { P.takeDamage(b.dmg * 0.9, b, false, true); P.knock(P.x - b.x, P.z - b.z, 10); }
          }
          if (b.actT > 1.05) endAct(b);
        } else if (b.act === 'barrage') {
          // a volley of acid lobbed from the egg sac: one at the survivor, the rest around them
          const n = b.enraged ? 9 : 6;
          while (b.shots < n && b.actT >= 0.7 + b.shots * 0.08) {
            const i = b.shots++;
            let tx = P.x + P.vx * 0.35, tz = P.z + P.vz * 0.35;
            if (i > 0) { const a = rand(0, TAU), d = rand(2.2, 4.8); tx += Math.cos(a) * d; tz += Math.sin(a) * d; }
            [tx, tz] = inArena(tx, tz);
            const flight = rand(0.95, 1.3), [ax, az] = ahead(b, -1.6);
            G.combat.lob('spit', ax, az, tx, tz, { y: 3.4, dmg: b.dmg * 0.6, flight, arc: 4.5 });
            G.fx.telegraph(tx, tz, 1.3, flight, 0x8aff2a);
          }
          if (b.actT > 1.2 + n * 0.08) endAct(b);
        } else if (b.act === 'brood') {
          if (b.actT >= 0.9 && !b.didHit) {
            b.didHit = true;
            const [ax, az] = ahead(b, -2.3);
            G.fx.gore(ax, az, 1.3, [0.25, 0.5, 0.05]); G.fx.acid(ax, az, 1.5);
            for (let i = 0, n = b.enraged ? 6 : 4; i < n; i++) {
              const a = rand(0, TAU);
              const s = Z.spawn('runner', ...inArena(ax + Math.cos(a) * 0.8, az + Math.sin(a) * 0.8), { rise: false, scaleMul: 0.66, hpMul: 0.45, xp: 0.5 });
              if (s) { s.brood = true; s.skin = 0x9aa860; s.shirt = 0x4a5a2a; s.pants = 0x3a4a22; s.eye = 0x8aff2a; s.kx = Math.cos(a) * 9; s.kz = Math.sin(a) * 9; }
            }
            play('splat', ax, az);
          }
          if (b.actT > 1.5) endAct(b);
        }
      },
      // she leaves a trail of acid wherever she crawls
      idle(b, dt) {
        if ((b.trailT -= dt) > 0) return;
        b.trailT = b.enraged ? 0.9 : 1.3;
        G.combat.area('acid', ...ahead(b, -2.4), 1.15, b.dmg * 0.4, 4.5, { hurtsPlayer: true, src: 'enemy' });
      },
      render(b, M, t) {
        const ph = b.phase, sp = Math.min(1, Math.hypot(b.vx, b.vz) / 2.5);
        M.legs.forEach((l, i) => {
          const s = Math.sin(ph * 1.6 + (i % 2 ? Math.PI : 0) + (i % 3) * 0.7);
          l.rotation.y = l.userData.y0 + s * 0.3 * sp;
          l.rotation.z = l.userData.sx * Math.max(0, -s) * 0.22 * sp;
        });
        M.body.position.y = Math.abs(Math.sin(ph * 1.6)) * 0.07 * sp;
        let abd = 0, pulse = 1 + Math.sin(t * 2.2) * 0.03, armL = -0.3 + Math.sin(ph * 1.6) * 0.15, armR = -0.3 - Math.sin(ph * 1.6) * 0.15, torso = 0.35, head = 0;
        if (b.act === 'barrage') { const k = smooth(Math.min(1, b.actT / 0.6)); abd = 0.45 * k; head = -0.3 * k; pulse += Math.sin(t * 30) * 0.03 * k; }
        else if (b.act === 'brood') { const k = Math.min(1, b.actT / 0.9); pulse += Math.sin(t * 24) * 0.08 * k + 0.08 * k; abd = 0.15 * k; }
        else if (b.act === 'lunge') {
          if (b.actT < 0.55) { const k = smooth(b.actT / 0.55); armL = armR = -2.4 * k; torso = 0.35 - 0.25 * k; }
          else { const j = Math.min(1, (b.actT - 0.55) / 0.1); armL = armR = -2.4 + 2.9 * j; torso = 0.1 + 0.55 * j; }
        }
        if (b.swipeT > 0) armR = -1.8 * (b.swipeT / 0.35);
        M.abdomen.rotation.x = abd; M.abdomen.scale.setScalar(pulse);
        M.armL.rotation.x = armL; M.armR.rotation.x = armR; M.torso.rotation.x = torso; M.head.rotation.x = head;
      },
    },

    // The Juggernaut: chained charges, a slam that sends out shockwaves, riot escorts. Armor plates
    // soak damage and fall off at 2/3 and 1/3 health, and each time it gets faster.
    juggernaut: {
      pick(b, dist) {
        if (dist < 8 && chance(0.6)) return 'quake';
        if (dist < 22 && chance(0.65)) return 'charge';
        if (b.stage >= 1 && Z.countAlive('riot') < 3 && chance(0.5)) return 'summon';
        return dist < 13 ? 'quake' : null;
      },
      start(b, a) {
        if (a === 'quake') { b.at = ahead(b, 2.3); b.wave2T = 0; b.tele = G.fx.telegraph(b.at[0], b.at[1], 2.6, 1.0, 0xff7a10); play('growl', b.x, b.z); }
        else if (a === 'charge') { b.chargeN = b.stage >= 2 ? 3 : 2; b.windT = 0.85; play('roar'); }
        else play('roar');
      },
      act(b, dt, P, dx, dz) {
        if (b.act === 'quake') {
          b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
          if (b.actT >= 1.0 && !b.didHit) {
            b.didHit = true; G.fx.endTelegraph(b.tele); b.tele = null;
            const [sx, sz] = b.at;
            G.fx.explosion(sx, sz, 2.0, [2.4, 1.6, 0.8], 0.6); G.fx.dirt(sx, sz, 25); G.fx.shake(0.8);
            play('slam');
            if (P.alive && Math.hypot(P.x - sx, P.z - sz) < 2.6 + P.r) { P.takeDamage(b.dmg, b, false, true); P.knock(P.x - sx, P.z - sz, 9); }
            quake(sx, sz, b.dmg * 0.55);
            if (b.stage >= 2) b.wave2T = 0.5;
          }
          if (b.wave2T > 0 && (b.wave2T -= dt) <= 0) quake(b.at[0], b.at[1], b.dmg * 0.55);
          if (b.actT > 1.7 && b.wave2T <= 0) endAct(b);
        } else if (b.act === 'charge') {
          if (charge(b, dt, P, dx, dz, 16, 0.8)) {
            G.fx.shake(0.3);
            if (--b.chargeN > 0) { // turn around and go again
              b.actT = 0; b.didHit = false; b.windT = 0.5;
              if (b.lane) { G.fx.endLane(b.lane); b.lane = null; }
              play('growl', b.x, b.z);
            } else endAct(b);
          }
        } else if (b.act === 'summon') {
          b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
          if (b.actT > 0.8 && !b.didHit) {
            b.didHit = true;
            for (const side of [-1, 1]) {
              const a = b.yaw + side * 1.2, x = b.x + Math.sin(a) * 3.2, z = b.z + Math.cos(a) * 3.2;
              if (!G.world.colliders.blocked(x, z, 0.6)) Z.spawn('riot', ...inArena(x, z));
            }
          }
          if (b.actT > 1.5) endAct(b);
        }
      },
      stage(b) {
        const want = b.hp < b.maxHp / 3 ? 2 : b.hp < b.maxHp * 2 / 3 ? 1 : 0;
        if (want <= b.stage) return;
        for (let s = b.stage; s < want; s++) shedArmor(b, s);
        b.speed *= want - b.stage > 1 ? 1.3 : want === 2 ? 1.18 : 1.1;
        b.stage = want; b.armor = b.d.armor[want]; b.tag = want === 2 ? 'EXPOSED' : 'CRACKED';
        if (G.ui) G.ui.banner('ARMOR BROKEN', want === 2 ? 'It is exposed. Hit it with everything' : 'Its plating is cracking', 1.8, true);
      },
      render(b, M) {
        const ph = b.phase, sp = Math.min(1, Math.hypot(b.vx, b.vz) / 3);
        M.legL.rotation.x = Math.sin(ph) * 0.4 * sp; M.legR.rotation.x = -Math.sin(ph) * 0.4 * sp;
        M.body.position.y = Math.abs(Math.sin(ph)) * 0.1 * sp;
        let armR = -0.15 + Math.sin(ph) * 0.25 * sp, armL = -0.35 - Math.sin(ph) * 0.2 * sp, torso = 0.2, head = 0;
        if (b.act === 'quake') {
          const k = b.actT;
          if (k < 0.95) { armR = -3.0 * smooth(k / 0.95); torso = 0.2 - 0.3 * smooth(k / 0.95); }
          else { const j = Math.min(1, (k - 0.95) / 0.1); armR = -3.0 + 3.4 * j; torso = -0.1 + 0.6 * j; }
        } else if (b.act === 'charge') {
          const run = b.actT >= b.windT;
          torso = run ? 0.75 : 0.25 - Math.sin(b.actT * 20) * 0.05; head = run ? 0 : -0.4;
          armL = run ? -1.3 : -0.8; armR = run ? -0.5 : -0.2;
        } else if (b.act === 'summon') { torso = -0.1; head = -0.6; armR = -2.6; armL = -2.6; }
        if (b.swipeT > 0) armR = -1.8 * (b.swipeT / 0.35);
        M.armR.rotation.x = armR; M.armL.rotation.x = armL; M.torso.rotation.x = torso; M.head.rotation.x = head;
      },
    },
  };

  function renderBoss(b, t) {
    const M = b.model;
    if (!b.alive) return; // death pose handled in updateBossDeath
    M.root.position.set(b.x, b.y, b.z);
    M.root.rotation.y = b.yaw;
    BOSS_AI[b.kind].render(b, M, t);
    const f = b.flash;
    for (const m of M.mats) m.emissive.setRGB(f * 0.9 + (b.burnT > 0 ? 0.3 : 0), f * 0.8 + (b.burnT > 0 ? 0.08 : 0), f * 0.7);
  }
  function updateBossDeath(b, dt) {
    const M = b.model;
    if (b.lane) { G.fx.endLane(b.lane); b.lane = null; }
    const k = smooth(Math.min(1, b.deadT / 1.2));
    M.root.rotation.z = k * 1.4; M.root.position.y = b.deadT > 2 ? -(b.deadT - 2) * 0.8 : 0;
    if (b.deadT < 1.6 && chance(dt * 20)) G.fx.gore(b.x + rand(-1.5, 1.5), b.z + rand(-1.5, 1.5), 1.2, b.kind === 'hive' ? [0.25, 0.45, 0.04] : undefined);
  }

  return Z;
}

// Zombie horde: AI, separation, status effects, attacks, special types, the boss.
// Every regular zombie is one instance of a single GPU-animated mesh.
import * as THREE from 'three';
import { G, ARENA } from './state.js';
import { ZTYPES, BOSS } from './data.js';
import { buildZombieGeometry, makeZombieMaterials, buildBoss } from './models.js';
import { SpatialHash } from './spatial.js';
import { makeDiscTexture } from './textures.js';
import { rand, pick, clamp, damp, dampAngle, TAU, smooth, chance } from './util.js';

const MAX = 260;
const GROUND_DISC = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const bossGlowMat = new THREE.MeshBasicMaterial({ map: makeDiscTexture(128), color: new THREE.Color(1.4, 0.08, 0.04), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export function createZombies(scene) {
  const geo = buildZombieGeometry();
  const { mat, depth } = makeZombieMaterials();
  const attr = (k) => new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage);
  const aAnim = attr(4), aColors = attr(3), aFx = attr(4), aFeat = attr(4);
  geo.setAttribute('iAnim', aAnim); geo.setAttribute('iColors', aColors); geo.setAttribute('iFx', aFx); geo.setAttribute('iFeat', aFeat);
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
      Z.list.length = 0; Z.alive = 0; Z.boss = null; mesh.count = 0; hash.clear();
    },

    spawn(type, x, z, opts = {}) {
      if (Z.list.length >= MAX - 2) return null;
      const d = ZTYPES[type];
      const w = G.waves ? G.waves.scale : { hp: 1, dmg: 1, spd: 1 };
      const elite = !!opts.elite;
      const s = rand(d.scale[0], d.scale[1]) * (elite ? 1.28 : 1);
      const hp = d.hp * w.hp * (elite ? 4.2 : 1) * (opts.hpMul || 1);
      const zz = {
        type, d, x, z, vx: 0, vz: 0, kx: 0, kz: 0, y: opts.rise === false ? 0 : -1.7,
        yaw: rand(0, TAU), speed: rand(d.speed[0], d.speed[1]) * w.spd * (elite ? 1.08 : 1),
        hp, maxHp: hp, r: d.radius * s / ((d.scale[0] + d.scale[1]) / 2), scale: s, mass: d.mass * (elite ? 2.5 : 1),
        dmg: d.dmg * w.dmg * (elite ? 1.4 : 1), xp: d.xp * (elite ? 5 : 1), elite,
        phase: rand(0, TAU), seed: rand(0, 100), state: opts.rise === false ? 'walk' : 'rise', stateT: 0,
        atkCd: rand(0.3, 1), atkT: 0, flash: 0, burnT: 0, burnDps: 0, burnTick: 0, slowT: 0, slowK: 0, stunT: 0,
        deadT: 0, fuse: -1, spitCd: rand(1, 2.5), wander: rand(-0.6, 0.6), stuckT: 0, progT: rand(0, 2), lastDist: 99, noProg: 0,
        skin: pick(d.skins), shirt: pick(d.shirts), pants: pick(d.pants),
        eye: elite ? 0xff2aff : d.eye, alive: true, boss: false, hitId: 0,
      };
      if (elite) zz.shirt = 0x2a1a2e;
      Z.list.push(zz); Z.alive++;
      if (zz.state === 'rise' && G.fx) G.fx.dirt(x, z, 8);
      return zz;
    },

    spawnBoss(x, z) {
      const w = G.waves ? G.waves.scale : { hp: 1, dmg: 1, spd: 1 };
      const model = buildBoss(pick([0x5b6650, 0x665648, 0x4c5a58]));
      model.root.scale.setScalar(1.15);
      // blood-red glow under the boss so it always reads, even in the dark
      const glow = new THREE.Mesh(GROUND_DISC, bossGlowMat);
      glow.scale.set(5.5, 1, 5.5); glow.position.y = 0.06; glow.renderOrder = 3;
      model.root.add(glow);
      scene.add(model.root);
      const hp = BOSS.hp * w.hp * (1 + (G.run ? G.run.bossesKilled : 0) * 0.35);
      const b = {
        type: 'boss', d: BOSS, x, z, vx: 0, vz: 0, kx: 0, kz: 0, y: -3.5, yaw: 0, speed: BOSS.speed * Math.min(1.3, w.spd),
        hp, maxHp: hp, r: BOSS.radius, scale: 1.15, mass: 40, dmg: BOSS.dmg * w.dmg, xp: BOSS.xp, elite: false,
        phase: 0, seed: 0, state: 'rise', stateT: 0, atkCd: 3, atkT: 0, flash: 0, burnT: 0, burnDps: 0, burnTick: 0,
        slowT: 0, slowK: 0, stunT: 0, deadT: 0, alive: true, boss: true, model, act: null, actT: 0, tele: null, enraged: false, hitId: 0,
        nextAct: 3.5, chargeDir: [0, 0],
      };
      Z.list.push(b); Z.alive++; Z.boss = b;
      if (G.fx) { G.fx.dirt(x, z, 30); G.fx.shake(0.6); }
      if (G.audio) G.audio.play('roar');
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
      z.x = sx; z.z = sz; z.kx = z.kz = 0; z.state = 'rise'; z.stateT = 0; z.y = -1.7; z.lastDist = 99; z.noProg = 0;
      if (G.fx) G.fx.dirt(sx, sz, 6);
    },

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
        if (z.slowT > 0) z.slowT -= dt;
        if (z.stunT > 0) z.stunT -= dt;
        if (z.atkCd > 0) z.atkCd -= dt;

        if (z.state === 'rise') {
          z.stateT += dt;
          const k = smooth(Math.min(1, z.stateT / (z.boss ? 2.0 : 1.0)));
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
          if (z.atkT <= 0 && !z.d.ranged && P && P.alive && dist < reach + 0.45) P.takeDamage(z.dmg, z);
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
          const o = near[k]; if (o === z || !o.alive) continue;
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
        if (dist < 30) z.yaw = dampAngle(z.yaw, Math.atan2(dx, dz), 8, dt);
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
      }
      writeInstances(t);
    },
  };

  function writeInstances(t) {
    const A = aAnim.array, C = aColors.array, F = aFx.array, E = aFeat.array;
    let n = 0;
    for (const z of Z.list) {
      if (z.boss) { renderBoss(z, t); continue; }
      if (n >= MAX) break;
      let pitch = 0, roll = 0, legs = 0, armL = -1.45, armR = -1.5, head = Math.sin(t * 0.9 + z.seed) * 0.22, y = z.y;
      const d = z.d;
      if (z.alive) {
        const ph = z.phase;
        if (d.gait === 2) { // runner
          pitch = d.lean; legs = Math.sin(ph) * 0.75; armL = -1.2 + Math.sin(ph) * 0.6; armR = -1.2 - Math.sin(ph) * 0.6;
        } else if (d.gait === 3) { // heavy
          legs = Math.sin(ph) * 0.4; armL = -0.45 + Math.sin(ph) * 0.35; armR = -0.45 - Math.sin(ph) * 0.35; roll = Math.sin(ph) * 0.06; pitch = 0.12;
        } else {
          legs = Math.sin(ph) * 0.5; roll = Math.sin(ph * 0.5) * 0.09;
          armL += Math.sin(ph * 0.5 + 1) * 0.16; armR += Math.sin(ph * 0.5) * 0.16;
        }
        y += Math.abs(Math.sin(ph)) * 0.04;
        if (z.atkT > 0) { const k = z.atkT / 0.34; armL = armR = -2.5 * k - 0.4 * (1 - k); pitch += 0.25 * (1 - k); }
        if (z.state === 'rise') { armL = -2.8 + Math.sin(t * 9 + z.seed) * 0.2; armR = -2.7 + Math.cos(t * 8 + z.seed) * 0.2; pitch = -0.2; }
        if (z.stunT > 0) { roll = Math.sin(t * 30) * 0.12; }
      } else { // falling backwards, then sinking
        const k = smooth(Math.min(1, z.deadT / 0.45));
        pitch = -1.45 * k; armL = -2.6; armR = -2.2; legs = 0.3 * k;
        y = z.deadT > 1.3 ? -(z.deadT - 1.3) * 0.5 : 0;
      }
      _e.set(pitch, z.yaw, roll, 'YXZ'); _q.setFromEuler(_e);
      _m.compose(_p.set(z.x, y, z.z), _q, _s.set(z.scale, z.scale, z.scale));
      mesh.setMatrixAt(n, _m);
      const o4 = n * 4, o3 = n * 3;
      A[o4] = legs; A[o4 + 1] = armL; A[o4 + 2] = armR; A[o4 + 3] = head;
      C[o3] = z.skin; C[o3 + 1] = z.shirt; C[o3 + 2] = z.pants;
      F[o4] = z.flash; F[o4 + 1] = z.burnT > 0 ? 0.55 + Math.sin(t * 20 + z.seed) * 0.2 : 0; F[o4 + 2] = z.slowT > 0 ? 0.5 : 0;
      F[o4 + 3] = z.alive ? 0.5 + 0.5 * Math.sin(t * 3 + z.seed) : Math.max(0, 1 - z.deadT * 2);
      const swell = z.fuse >= 0 ? 1 + (0.65 - z.fuse) * 0.6 : 1;
      E[o4] = d.belly ? swell : 0; E[o4 + 1] = d.sac ? 1 + Math.sin(t * 5 + z.seed) * 0.08 : 0; E[o4 + 2] = d.spikes || z.elite ? 1 : 0;
      E[o4 + 3] = z.alive ? z.eye : 0;
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    for (const a of [aAnim, aColors, aFx, aFeat]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16);
  }

  // ------------------------------------------------------------------ boss --
  function updateBoss(b, dt, P) {
    const t = G.time;
    b.flash = Math.max(0, b.flash - dt * 6);
    if (!b.enraged && b.hp < b.maxHp * 0.5) {
      b.enraged = true; b.speed *= 1.25;
      if (G.audio) G.audio.play('roar'); G.fx.shake(0.4);
      if (G.ui) G.ui.banner('ENRAGED', 'The abomination is furious', 1.6, true);
    }
    let dx = P.x - b.x, dz = P.z - b.z; const dist = Math.hypot(dx, dz) || 0.001; dx /= dist; dz /= dist;
    b.nextAct -= dt;
    let spd = b.speed * (b.slowT > 0 ? 1 - b.slowK * 0.5 : 1);
    if (b.act === null) {
      b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 3, dt);
      if (P.alive && b.nextAct <= 0) {
        if (dist < 7) startAct(b, 'slam');
        else if (dist < 20 && chance(0.6)) startAct(b, 'charge');
        else if (b.enraged && chance(0.5)) startAct(b, 'summon');
        else b.nextAct = 0.6;
      }
      // swipe when touching
      if (P.alive && dist < b.r + P.r + 0.7 && b.atkCd <= 0) { b.atkCd = 1.4; b.swipeT = 0.35; P.takeDamage(b.dmg * 0.6, b); G.fx.shake(0.2); }
      b.vx = damp(b.vx, dx * spd, 4, dt); b.vz = damp(b.vz, dz * spd, 4, dt);
    } else {
      b.actT += dt;
      if (b.act === 'slam') {
        b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
        if (b.actT >= 0.95 && !b.didHit) {
          b.didHit = true;
          const sx = b.x + Math.sin(b.yaw) * 1.8, sz = b.z + Math.cos(b.yaw) * 1.8, R = 4.2;
          G.fx.explosion(sx, sz, 2.2, [2.5, 1.8, 1.0], 0.6); G.fx.ring(sx, sz, 0.5, R * 1.2, 0.5, 2, 1.2, 0.6);
          G.fx.dirt(sx, sz, 25); G.fx.shake(0.7);
          if (G.audio) G.audio.play('slam');
          if (P.alive && Math.hypot(P.x - sx, P.z - sz) < R + P.r) { P.takeDamage(b.dmg, b); P.knock(P.x - sx, P.z - sz, 9); }
          G.fx.endTelegraph(b.tele);
        }
        if (b.actT > 1.5) endAct(b);
      } else if (b.act === 'charge') {
        if (b.actT < 0.9) {
          b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
          // aim tracks the survivor during the first half of the wind-up, then locks
          if (b.actT < 0.45) { b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 6, dt); b.chargeDir = [Math.sin(b.yaw), Math.cos(b.yaw)]; }
          if (!b.lane) b.lane = G.fx.lane(b.x, b.z, b.chargeDir[0], b.chargeDir[1], 22, 2.6, 2.6);
          b.lane.m.position.set(b.x + b.chargeDir[0] * 11, 0.07, b.z + b.chargeDir[1] * 11);
          b.lane.m.rotation.y = Math.atan2(b.chargeDir[0], b.chargeDir[1]) - Math.PI / 2;
        } else {
          const cs = 14;
          b.vx = b.chargeDir[0] * cs; b.vz = b.chargeDir[1] * cs;
          if (chance(dt * 30)) G.fx.dirt(b.x, b.z, 2);
          if (P.alive && !b.didHit && Math.hypot(P.x - b.x, P.z - b.z) < b.r + P.r + 0.4) {
            b.didHit = true; P.takeDamage(b.dmg * 0.75, b); P.knock(b.chargeDir[0], b.chargeDir[1], 14); G.fx.shake(0.5);
          }
          // plough through zombies
          hash.query(b.x, b.z, b.r + 0.6, near);
          for (const o of near) if (o !== b && o.alive) { o.kx += b.chargeDir[0] * 10 - b.chargeDir[1] * 4; o.kz += b.chargeDir[1] * 10 + b.chargeDir[0] * 4; }
          if (b.actT > 2.1 || b.hitWall) { G.fx.shake(0.3); endAct(b); }
        }
      } else if (b.act === 'summon') {
        b.vx = damp(b.vx, 0, 8, dt); b.vz = damp(b.vz, 0, 8, dt);
        if (b.actT > 0.8 && !b.didHit) {
          b.didHit = true;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU, x = b.x + Math.cos(a) * 3.5, z = b.z + Math.sin(a) * 3.5;
            if (!G.world.colliders.blocked(x, z, 0.5)) Z.spawn('runner', clamp(x, -ARENA, ARENA), clamp(z, -ARENA, ARENA));
          }
        }
        if (b.actT > 1.6) endAct(b);
      }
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
    if (b.act === 'charge' && b.actT >= 0.8) b.yaw = Math.atan2(b.chargeDir[0], b.chargeDir[1]);
    b.phase += dt * (1 + Math.hypot(b.vx, b.vz) * 1.4);
    b.atkCd -= dt; if (b.swipeT > 0) b.swipeT -= dt;
  }
  function startAct(b, a) {
    b.act = a; b.actT = 0; b.didHit = false;
    if (a === 'slam') {
      const sx = b.x + Math.sin(b.yaw) * 1.8, sz = b.z + Math.cos(b.yaw) * 1.8;
      b.tele = G.fx.telegraph(sx, sz, 4.2, 0.95);
      if (G.audio) G.audio.play('growl', b.x, b.z);
    } else if (a === 'charge') {
      b.tele = null; if (G.audio) G.audio.play('roar');
    } else if (a === 'summon') { if (G.audio) G.audio.play('roar'); }
  }
  function endAct(b) {
    if (b.lane) { G.fx.endLane(b.lane); b.lane = null; }
    b.act = null; b.nextAct = rand(2.2, 3.8) * (b.enraged ? 0.7 : 1);
  }

  function renderBoss(b, t) {
    const M = b.model;
    if (!b.alive) return; // death pose handled in updateBossDeath
    M.root.position.set(b.x, b.y, b.z);
    M.root.rotation.y = b.yaw;
    const ph = b.phase, sp = Math.min(1, Math.hypot(b.vx, b.vz) / 3);
    M.legL.rotation.x = Math.sin(ph) * 0.45 * sp; M.legR.rotation.x = -Math.sin(ph) * 0.45 * sp;
    M.body.position.y = Math.abs(Math.sin(ph)) * 0.12 * sp;
    let armR = -0.2 + Math.sin(ph) * 0.3 * sp, armL = -0.1 - Math.sin(ph) * 0.3 * sp, torso = 0.45, head = 0;
    if (b.act === 'slam') {
      const k = b.actT;
      if (k < 0.85) { armR = -2.6 * smooth(k / 0.85); torso = 0.45 - 0.35 * smooth(k / 0.85); }
      else { const j = Math.min(1, (k - 0.85) / 0.12); armR = -2.6 + 2.9 * j; torso = 0.1 + 0.6 * j; }
    } else if (b.act === 'charge') {
      torso = b.actT < 0.8 ? 0.45 - Math.sin(b.actT * 20) * 0.05 : 0.85; head = b.actT < 0.8 ? -0.5 : 0;
      if (b.actT >= 0.8) { armR = -1.2; armL = -1.2; }
    } else if (b.act === 'summon') { torso = 0.05; head = -0.7; armR = -2.8; armL = -2.8; }
    if (b.swipeT > 0) armR = -1.8 * (b.swipeT / 0.35);
    M.armR.rotation.x = armR; M.armL.rotation.x = armL; M.torso.rotation.x = torso; M.head.rotation.x = head;
    const f = b.flash;
    for (const m of M.mats) m.emissive.setRGB(f * 0.9 + (b.burnT > 0 ? 0.3 : 0), f * 0.8 + (b.burnT > 0 ? 0.08 : 0), f * 0.7);
  }
  function updateBossDeath(b, dt) {
    const M = b.model;
    const k = smooth(Math.min(1, b.deadT / 1.2));
    M.root.rotation.z = k * 1.4; M.root.position.y = b.deadT > 2 ? -(b.deadT - 2) * 0.8 : 0;
    if (b.deadT < 1.6 && chance(dt * 20)) G.fx.gore(b.x + rand(-1.5, 1.5), b.z + rand(-1.5, 1.5), 1.2);
  }

  return Z;
}

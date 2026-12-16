// XP shards (instanced) and item drops: medkits, magnets, nukes, supply crates.
import * as THREE from 'three';
import { G, vibrate } from './state.js';
import { GEO, buildCrate } from './models.js';
import { makeDiscTexture } from './textures.js';
import { rand, TAU, clamp } from './util.js';

const MAXG = 420;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

function gemColor(v) {
  if (v >= 25) return [2.6, 1.6, 0.35];
  if (v >= 8) return [1.6, 0.55, 2.6];
  if (v >= 3) return [0.4, 1.15, 2.8];
  return [0.45, 2.4, 0.7];
}

export function createPickups(scene) {
  const gemGeo = new THREE.OctahedronGeometry(0.2, 0);
  gemGeo.scale(1, 1.5, 1);
  const gemMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const gems = new THREE.InstancedMesh(gemGeo, gemMat, MAXG);
  gems.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  gems.setColorAt(0, _c.setRGB(1, 1, 1)); gems.instanceColor.setUsage(THREE.DynamicDrawUsage);
  gems.count = 0; gems.frustumCulled = false; gems.renderOrder = 2;
  scene.add(gems);
  const list = [];   // {x,z,v,vx,vz,mag,t}
  const items = [];  // {type,x,z,mesh,t}
  const glowTex = makeDiscTexture(64);
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);

  function itemMesh(type) {
    const g = new THREE.Group();
    let col;
    if (type === 'health') {
      const box = new THREE.Mesh(GEO.box, new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.5 })); box.scale.set(0.6, 0.38, 0.45); box.castShadow = true; g.add(box);
      const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.15, 0.1) });
      const a = new THREE.Mesh(GEO.box, red); a.scale.set(0.36, 0.03, 0.11); a.position.y = 0.2; g.add(a);
      const b = new THREE.Mesh(GEO.box, red); b.scale.set(0.11, 0.03, 0.36); b.position.y = 0.2; g.add(b);
      col = [2, 0.3, 0.25];
    } else if (type === 'magnet') {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd02020, roughness: 0.4, metalness: 0.5 }));
      t.rotation.z = Math.PI; g.add(t);
      for (const sx of [-0.3, 0.3]) { const tip = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.5, 2.8) })); tip.scale.set(0.2, 0.16, 0.2); tip.position.set(sx, 0.06, 0); g.add(tip); }
      col = [0.6, 1.2, 3];
    } else if (type === 'nuke') {
      const s = new THREE.Mesh(GEO.sph, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.6 })); s.scale.setScalar(0.5); g.add(s);
      const band = new THREE.Mesh(GEO.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.2) })); band.scale.set(0.52, 0.1, 0.52); g.add(band);
      col = [3, 2.2, 0.3];
    } else {
      const c = buildCrate(); g.add(c);
      col = [3, 2, 0.5];
    }
    const glow = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(...col).multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.scale.set(type === 'crate' ? 4 : 2.2, 1, type === 'crate' ? 4 : 2.2); glow.position.y = 0.04;
    const holder = new THREE.Group(); holder.add(g); holder.add(glow); holder.userData.body = g; holder.userData.glow = glow;
    scene.add(holder);
    return holder;
  }

  let vacuum = 0, pickSeq = 0, pickSeqT = 0;
  const PK = {
    gems: list, items,
    clear() { list.length = 0; gems.count = 0; for (const it of items) scene.remove(it.mesh); items.length = 0; vacuum = 0; },
    dropXP(x, z, v) {
      if (list.length >= MAXG) { // merge into the closest shard
        let best = list[0], bd = 1e9;
        for (let i = 0; i < list.length; i += 3) { const g = list[i]; const d = (g.x - x) ** 2 + (g.z - z) ** 2; if (d < bd) { bd = d; best = g; } }
        best.v += v; return;
      }
      const a = rand(0, TAU);
      list.push({ x, z, v, vx: Math.cos(a) * rand(1, 2.6), vz: Math.sin(a) * rand(1, 2.6), y: 0.8, vy: rand(2, 4), mag: false, t: 0, seed: rand(0, 10) });
    },
    // quiet: no SUPPLY DROP banner (the caller shows its own)
    drop(type, x, z, quiet = false) {
      if (type !== 'crate' && items.filter((i) => i.type === type).length >= 3) return;
      const mesh = itemMesh(type);
      mesh.position.set(x, 0, z);
      items.push({ type, x, z, mesh, t: 0 });
      if (type === 'crate') { G.fx.ring(x, z, 0.4, 3, 0.6, 3, 2, 0.5); if (G.ui && !quiet) G.ui.banner('SUPPLY DROP', 'Grab the crate for a rare upgrade', 2); }
    },
    vacuumAll() { vacuum = 3; for (const g of list) g.mag = true; },
    // a cleared wave: crates still lying around are collected, so none is lost to the prepare phase
    collectCrates() {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.type !== 'crate') continue;
        scene.remove(it.mesh); items.splice(i, 1);
        collect('crate', it.x, it.z);
      }
    },
    update(dt) {
      const p = G.player;
      pickSeqT -= dt; if (pickSeqT <= 0) pickSeq = 0;
      if (vacuum > 0) vacuum -= dt;
      const mr = p ? p.st.magnet : 0;
      let n = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const g = list[i];
        g.t += dt;
        if (g.y > 0.35 || g.vy > 0) { // initial pop
          g.vy -= 14 * dt; g.y += g.vy * dt; g.x += g.vx * dt; g.z += g.vz * dt;
          if (g.y < 0.35) { g.y = 0.35; g.vy = 0; }
        }
        if (p && p.alive) {
          const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz);
          if (!g.mag && d < mr) g.mag = true;
          if (g.mag) {
            const sp = Math.min(28, 6 + g.t * 2 + (vacuum > 0 ? 18 : 0));
            g.x += dx / (d || 1) * sp * dt; g.z += dz / (d || 1) * sp * dt;
            if (d < 0.55) {
              p.addXP(g.v); list.splice(i, 1);
              pickSeq++; pickSeqT = 0.35;
              if (G.audio) G.audio.pickup(pickSeq);
              G.fx.add.spawn(p.x, 1.3, p.z, 0, 1, 0, 0.18, 0.5, 0.05, ...gemColor(g.v), 0.6, 0);
              continue;
            }
          }
        }
      }
      // write instances
      for (let i = 0; i < list.length && n < MAXG; i++) {
        const g = list[i];
        const s = clamp(0.8 + Math.log2(g.v + 1) * 0.28, 0.8, 2.2);
        _e.set(0, G.time * 2.5 + g.seed, 0.25); _q.setFromEuler(_e);
        _m.compose(_p.set(g.x, g.y + Math.sin(G.time * 3 + g.seed) * 0.08, g.z), _q, _s.set(s, s, s));
        gems.setMatrixAt(n, _m);
        const c = gemColor(g.v); gems.setColorAt(n, _c.setRGB(c[0], c[1], c[2]));
        n++;
      }
      gems.count = n; gems.instanceMatrix.needsUpdate = true; gems.instanceColor.needsUpdate = true;

      // items
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.t += dt;
        const body = it.mesh.userData.body;
        body.position.y = 0.5 + Math.sin(it.t * 3) * 0.12; body.rotation.y += dt * 1.5;
        if (it.type === 'crate') { body.position.y = 0; body.rotation.y = 0.3; }
        it.mesh.userData.glow.material.opacity = 0.7 + Math.sin(it.t * 5) * 0.3;
        if (it.type !== 'crate' && it.t > 28) { scene.remove(it.mesh); items.splice(i, 1); continue; }
        if (it.type !== 'crate' && it.t > 24) it.mesh.visible = Math.floor(it.t * 8) % 2 === 0;
        if (it.type === 'crate') G.fx.arrow(it.x, it.z, '#ffb63a');
        if (p && p.alive && Math.hypot(p.x - it.x, p.z - it.z) < (it.type === 'crate' ? 1.3 : 1.0) + p.r) {
          scene.remove(it.mesh); items.splice(i, 1);
          collect(it.type, it.x, it.z);
        }
      }
    },
  };

  function collect(type, x, z) {
    const p = G.player;
    vibrate(30);
    if (type === 'health') { p.heal(p.st.maxHp * 0.3 * (p.sp.medic ? 1.5 : 1)); if (G.audio) G.audio.play('heal'); }
    else if (type === 'magnet') { PK.vacuumAll(); if (G.audio) G.audio.play('magnet'); G.fx.ring(p.x, p.z, 0.5, 12, 0.6, 0.8, 1.5, 4); }
    else if (type === 'nuke') {
      if (G.audio) G.audio.play('nuke');
      G.post.flash(1); G.fx.shake(1); vibrate([50, 30, 120]);
      G.fx.ring(p.x, p.z, 0.5, 26, 0.9, 4, 3, 1.5);
      const tmp = []; G.zombies.query(p.x, p.z, 24, tmp);
      for (const zz of tmp) {
        if (zz.boss) G.combat.damageZombie(zz, zz.maxHp * 0.12, { src: 'nuke' });
        else G.combat.killZombie(zz, { src: 'nuke' });
      }
    } else if (type === 'crate') {
      if (G.audio) G.audio.play('crate');
      G.fx.ring(x, z, 0.3, 4, 0.5, 4, 3, 1);
      G.fx.sparks(x, 1, z, 30, 4, 3, 1, 6);
      // opened in the next prepare phase (Quartermaster: take several cards from it)
      G.run.pendingCrates = (G.run.pendingCrates || 0) + 1;
      if (G.ui) G.ui.banner('SUPPLY CRATE', 'Opens when the wave is cleared', 1.8);
    }
  }

  return PK;
}

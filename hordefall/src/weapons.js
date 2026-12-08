// Weapons (called "gear" in code): secondary weapons that work on their own, plus deployed sentry turrets.
import * as THREE from 'three';
import { G, later } from './state.js';
import { WEAPONS } from './data.js';
import { buildDrone, buildTurret, GEO } from './models.js';
import { makeDiscTexture } from './textures.js';
import { rand, TAU, pick } from './util.js';

export function createWeapons(scene) {
  const owned = [];          // { id, lv, t, ...state }
  const turrets = [];
  const near = [];
  const C = () => G.combat;
  const P = () => G.player;
  const gearDmg = (v) => v * P().st.aDmg * P().st.dmgAll * P().gearMul;

  // saw blade mesh
  const sawGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14);
  const sawMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.9, roughness: 0.25, emissive: 0x401008 });
  const sawEdge = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.35, 0.1).multiplyScalar(2.2), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  // aura disc
  const auraMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: makeDiscTexture(128), color: new THREE.Color(0.22, 0.75, 0.16), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  auraMesh.visible = false; auraMesh.renderOrder = 4; scene.add(auraMesh);

  const W = {
    owned, turrets,
    level(id) { const w = owned.find((o) => o.id === id); return w ? w.lv : 0; },
    canAdd() { return owned.length < P().maxWeapons; },
    add(id) {
      let w = owned.find((o) => o.id === id);
      if (w) { w.lv = Math.min(5, w.lv + 1); } else { w = { id, lv: 1, t: 0.5, ang: 0, objs: [], hitT: new Map() }; owned.push(w); }
      sync(w);
      if (G.ui) G.ui.updateSlots();
      return w;
    },
    clear() {
      for (const w of owned) for (const o of w.objs) scene.remove(o.root || o);
      owned.length = 0;
      for (const t of turrets) scene.remove(t.model.root);
      turrets.length = 0;
      auraMesh.visible = false;
    },
    addTurret(x, z, o) {
      const model = buildTurret();
      model.root.position.set(x, 0, z); scene.add(model.root);
      turrets.push({ x, z, model, t: o.dur, fireT: 0.4, rocketT: 1, o, yaw: 0, spawnT: 0 });
      G.fx.dirt(x, z, 6);
    },
    update(dt) {
      const p = P(); if (!p) return;
      for (const w of owned) UPDATE[w.id](w, WEAPONS[w.id].lv[w.lv - 1], dt, p);
      for (let i = turrets.length - 1; i >= 0; i--) {
        const t = turrets[i];
        t.t -= dt; t.spawnT += dt;
        t.model.root.scale.setScalar(Math.min(1, t.spawnT * 4));
        const tg = G.zombies.nearest(t.x, t.z, 11);
        if (tg) {
          const want = Math.atan2(tg.x - t.x, tg.z - t.z);
          t.yaw += Math.atan2(Math.sin(want - t.yaw), Math.cos(want - t.yaw)) * Math.min(1, dt * 14);
          t.model.head.rotation.y = t.yaw;
          t.fireT -= dt;
          if (t.fireT <= 0) {
            const m = new THREE.Vector3(); t.model.muzzle.getWorldPosition(m);
            const dx = Math.sin(t.yaw), dz = Math.cos(t.yaw);
            if (t.o.tesla) {
              t.fireT = 0.5;
              C().arc(m.x, m.y, m.z, tg, t.o.dmg * 2.2, 3, 4, { src: 'ability', width: 0.1 });
            } else {
              t.fireT = 1 / t.o.rate;
              C().bullet(m.x, 1.0, m.z, dx + rand(-0.04, 0.04), dz + rand(-0.04, 0.04), { speed: 40, dmg: t.o.dmg, range: 12, knock: 0.4, color: [4.5, 1.8, 1.0], width: 0.08, src: 'ability', len: 1.2 });
              G.fx.muzzle(m.x, 1.0, m.z, dx, dz, 4.5, 2, 1, 0.7);
              if (G.audio) G.audio.play('turret', t.x, t.z);
            }
          }
          if (t.o.rockets && (t.rocketT -= dt) <= 0) {
            t.rocketT = 2.2;
            C().rocket(t.x, t.z, Math.sin(t.yaw), Math.cos(t.yaw), { dmg: t.o.rockets, r: 2.4 });
            if (G.audio) G.audio.play('rocket', t.x, t.z);
          }
        }
        if (t.t <= 0) {
          if (t.o.boom) C().explode(t.x, t.z, 3.2, t.o.boom, { src: 'ability', knock: 10, color: [2, 3.2, 6] });
          G.fx.sparks(t.x, 0.8, t.z, 14, 3, 3, 3, 4); G.fx.smk.spawn(t.x, 0.6, t.z, 0, 0.8, 0, 1, 0.5, 1.5, 0.2, 0.2, 0.2, 0.6, 0); scene.remove(t.model.root); turrets.splice(i, 1); }
      }
    },
  };

  // build / rebuild visual objects for weapons that have them
  function sync(w) {
    const L = WEAPONS[w.id].lv[w.lv - 1];
    if (w.id === 'drone') {
      while (w.objs.length < L.n) { const d = buildDrone(); scene.add(d.root); d.fireT = rand(0, 0.5); w.objs.push(d); }
    } else if (w.id === 'saws') {
      while (w.objs.length < L.n) {
        const root = new THREE.Group();
        const blade = new THREE.Mesh(sawGeo, sawMat); blade.castShadow = true; root.add(blade);
        const glow = new THREE.Mesh(GEO.torus, sawEdge); glow.rotation.x = Math.PI / 2; glow.scale.set(0.85, 0.85, 0.3); root.add(glow);
        scene.add(root); w.objs.push({ root, blade });
      }
    } else if (w.id === 'aura') auraMesh.visible = true;
  }

  const UPDATE = {
    drone(w, L, dt, p) {
      w.ang += dt * 1.6;
      w.objs.forEach((d, i) => {
        const a = w.ang + (i / w.objs.length) * TAU;
        const x = p.x + Math.cos(a) * 1.7, z = p.z + Math.sin(a) * 1.7, y = 2.3 + Math.sin(G.time * 3 + i) * 0.12;
        d.root.position.set(x, y, z);
        for (const r of d.rotors) r.rotation.y += dt * 40;
        d.fireT -= dt;
        const tg = G.zombies.nearest(x, z, 9.5);
        if (tg) {
          d.root.rotation.y = Math.atan2(tg.x - x, tg.z - z);
          if (d.fireT <= 0) {
            d.fireT = L.cd;
            const dx = tg.x - x, dz = tg.z - z, dd = Math.hypot(dx, dz) || 1;
            C().bullet(x, 1.6, z, dx / dd, dz / dd, { speed: 38, dmg: gearDmg(L.dmg), range: 11, knock: 0.3, color: [0.8, 4.5, 2.2], width: 0.08, src: 'gear', len: 1.0, crit: p.st.crit });
            G.fx.muzzle(x, y - 0.1, z, dx / dd, dz / dd, 0.8, 4, 2, 0.5);
            if (G.audio) G.audio.play('drone', x, z);
          }
        }
      });
    },
    molotov(w, L, dt, p) {
      w.t -= dt;
      if (w.t > 0) return;
      w.t = L.cd;
      const pool = []; G.zombies.query(p.x, p.z, 11, pool);
      for (let i = 0; i < L.n; i++) {
        const tg = pool.length ? pool[(Math.random() * pool.length) | 0] : null;
        const a = rand(0, TAU), tx = tg ? tg.x : p.x + Math.cos(a) * rand(3, 6), tz = tg ? tg.z : p.z + Math.sin(a) * rand(3, 6);
        later((i * 120) / 1000, () => { if (P() && P().alive) C().lob('molotov', P().x, P().z, tx, tz, { dps: gearDmg(L.dps), r: L.r, dur: L.dur, y: 1.6 }); });
      }
      if (G.audio) G.audio.play('throw');
    },
    tesla(w, L, dt, p) {
      w.t -= dt;
      if (w.t > 0) return;
      const pool = []; G.zombies.query(p.x, p.z, L.range, pool);
      if (!pool.length) { w.t = 0.3; return; }
      w.t = L.cd;
      for (let i = 0; i < L.n && pool.length; i++) {
        const k = (Math.random() * pool.length) | 0, z = pool.splice(k, 1)[0];
        const sx = z.x + rand(-1.5, 1.5), sz = z.z + rand(-1.5, 1.5);
        G.fx.zap(sx, 14, sz, z.x, 0.6, z.z, 0.2, [2.2, 3.2, 7], 0.18);
        G.fx.ring(z.x, z.z, 0.2, 1.4, 0.25, 1.5, 2.5, 6);
        C().damageZombie(z, gearDmg(L.dmg), { knock: 0, stun: L.stun || 0, src: 'gear', color: '#9fd8ff' });
      }
      if (G.audio) G.audio.play('thunderZap');
    },
    saws(w, L, dt, p) {
      w.ang += dt * L.spd;
      const r = L.r * p.st.area;
      w.objs.forEach((s, i) => {
        const a = w.ang + (i / w.objs.length) * TAU;
        const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        s.root.position.set(x, 0.9, z);
        s.blade.rotation.y += dt * 30;
        G.zombies.query(x, z, 0.5, near);
        for (const zz of near) {
          const key = zz;
          const last = w.hitT.get(key) || -1;
          if (G.time - last < 0.33) continue;
          w.hitT.set(key, G.time);
          const dx = zz.x - p.x, dz = zz.z - p.z, d = Math.hypot(dx, dz) || 1;
          C().damageZombie(zz, gearDmg(L.dmg), { kx: dx / d, kz: dz / d, knock: 1.2, src: 'gear' });
          G.fx.sparks(x, 0.9, z, 4, 4, 2.5, 1, 4);
          if (G.audio) G.audio.play('saw', x, z);
        }
      });
      if (w.hitT.size > 400) w.hitT.clear();
    },
    mines(w, L, dt, p) {
      w.t -= dt;
      if (w.t > 0) return;
      w.t = L.cd;
      C().mine(p.x, p.z, { dmg: gearDmg(L.dmg), r: L.r, max: L.max });
    },
    aura(w, L, dt, p) {
      const r = L.r * p.st.area;
      p.auraSlow = L.slow; p.auraR = r;
      auraMesh.position.set(p.x, 0.08, p.z);
      const pulse = 1 + Math.sin(G.time * 3) * 0.04;
      auraMesh.scale.set(r * 2.3 * pulse, 1, r * 2.3 * pulse);
      if (Math.random() < dt * 14 * G.q.parts) {
        const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r;
        G.fx.add.spawn(p.x + Math.cos(a) * d, 0.2, p.z + Math.sin(a) * d, 0, rand(0.6, 1.4), 0, rand(0.8, 1.4), rand(0.25, 0.45), 0.05, 0.6, 2.4, 0.4, 0.6, 0, 0, 0.3);
      }
      w.t -= dt;
      if (w.t > 0) return;
      w.t = 0.25;
      G.zombies.query(p.x, p.z, r, near);
      for (const zz of near) C().damageZombie(zz, gearDmg(L.dps) * 0.25, { noKnock: true, silent: true, noBlood: true, slow: L.slow, slowT: 0.4, src: 'gear', color: '#9dff6a' });
    },
    rockets(w, L, dt, p) {
      w.t -= dt;
      if (w.t > 0) return;
      if (!G.zombies.nearest(p.x, p.z, 15)) { w.t = 0.3; return; }
      w.t = L.cd;
      for (let i = 0; i < L.n; i++) {
        const a = p.yaw + Math.PI + (i - (L.n - 1) / 2) * 0.5 + rand(-0.15, 0.15);
        later((i * 110) / 1000, () => { const pp = P(); if (pp && pp.alive) C().rocket(pp.x, pp.z, Math.sin(a), Math.cos(a), { dmg: gearDmg(L.dmg), r: L.r }); });
      }
      if (G.audio) G.audio.play('rocket');
    },
  };

  return W;
}

export function weaponCardInfo(id, lvNext) {
  const def = WEAPONS[id];
  return { name: def.name, icon: def.icon, desc: lvNext === 1 ? def.desc : def.lv[lvNext - 1].text };
}
export const WEAPON_IDS = Object.keys(WEAPONS);
export { pick };

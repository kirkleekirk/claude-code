// The arenas: Crossroads, a ruined crossroads on a rainy night, and Whiteout, a snowed-in outpost
// in a blizzard. Static geometry is merged into a few draw calls; animated lights (fires,
// flickering lamps, police bar, beacons) stay separate. Everything a world adds hangs under one
// root group, so switching maps disposes the old world and builds the new one.
import * as THREE from 'three';
import { G, ARENA, WORLD } from './state.js';
import { StaticBatch, GEO, mat4 } from './models.js';
import {
  makeGroundTextures, makeSnowGroundTextures, makeGrainNormal, makeFacadeTextures, makeCrateTexture, makeDiscTexture, makeWispTexture,
} from './textures.js';
import { mulberry32, rand } from './util.js';

// ---------------------------------------------------------------------------
// Collision world (static circles and axis aligned boxes on a coarse grid)
// ---------------------------------------------------------------------------
const CELL = 4, GN = Math.ceil((WORLD * 2 + 8) / CELL);
class Colliders {
  constructor() { this.cells = Array.from({ length: GN * GN }, () => []); this.all = []; }
  _cells(minx, minz, maxx, maxz, fn) {
    const o = WORLD + 4;
    const x0 = Math.max(0, Math.floor((minx + o) / CELL)), x1 = Math.min(GN - 1, Math.floor((maxx + o) / CELL));
    const z0 = Math.max(0, Math.floor((minz + o) / CELL)), z1 = Math.min(GN - 1, Math.floor((maxz + o) / CELL));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) fn(this.cells[z * GN + x]);
  }
  circle(x, z, r) { const c = { t: 0, x, z, r }; this.all.push(c); this._cells(x - r, z - r, x + r, z + r, (l) => l.push(c)); return c; }
  box(minx, minz, maxx, maxz) { const c = { t: 1, minx, minz, maxx, maxz }; this.all.push(c); this._cells(minx, minz, maxx, maxz, (l) => l.push(c)); return c; }
  // rotated rectangle approximated by a row of circles
  capsule(x, z, len, wid, rot) {
    const n = Math.max(1, Math.round(len / wid));
    const r = wid / 2, dx = Math.sin(rot), dz = Math.cos(rot);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * (len - wid);
      this.circle(x + dx * t, z + dz * t, r * 1.05);
    }
  }
  // Push a circle (pos with x,z) out of static geometry. Returns true if it hit something.
  resolve(p, r) {
    const o = WORLD + 4;
    const cx = Math.floor((p.x + o) / CELL), cz = Math.floor((p.z + o) / CELL);
    if (cx < 0 || cz < 0 || cx >= GN || cz >= GN) return false;
    let hit = false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const X = cx + dx, Z = cz + dz;
      if (X < 0 || Z < 0 || X >= GN || Z >= GN) continue;
      const list = this.cells[Z * GN + X];
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c.t === 0) {
          const ddx = p.x - c.x, ddz = p.z - c.z, rr = r + c.r, d2 = ddx * ddx + ddz * ddz;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 0.0001, push = rr - d;
            p.x += (ddx / d) * push; p.z += (ddz / d) * push; hit = true;
          }
        } else {
          const qx = Math.max(c.minx, Math.min(p.x, c.maxx)), qz = Math.max(c.minz, Math.min(p.z, c.maxz));
          const ddx = p.x - qx, ddz = p.z - qz, d2 = ddx * ddx + ddz * ddz;
          if (d2 < r * r) {
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2), push = r - d;
              p.x += (ddx / d) * push; p.z += (ddz / d) * push;
            } else { // centre inside the box: leave by the shortest side
              const l = p.x - c.minx, rr2 = c.maxx - p.x, t = p.z - c.minz, b = c.maxz - p.z;
              const m = Math.min(l, rr2, t, b);
              if (m === l) p.x = c.minx - r; else if (m === rr2) p.x = c.maxx + r; else if (m === t) p.z = c.minz - r; else p.z = c.maxz + r;
            }
            hit = true;
          }
        }
      }
    }
    return hit;
  }
  // Is a point inside any collider (with margin)? Used to keep spawns and drops out of props.
  blocked(x, z, r) { const p = { x, z }; return this.resolve(p, r); }
}

// ---------------------------------------------------------------------------
const POOL = 0.45; // brightness of the fake light pools on the ground

// Per-map look: sky and fog, the light rig, and what falls from the sky.
const THEMES = {
  city: {
    bg: 0x05080b, fog: 0x070b0e, fogK: 1, hemi: [0x5f76a0, 0x1c1612, 0.95], moon: [0xa9bcff, 1.5], skirt: 0x030405,
    facades: [[11, '#3b3631'], [22, '#2f3336'], [33, '#43352c']], wisp: 0x5d6b78, weather: 'rain',
  },
  frost: {
    bg: 0x1c2531, fog: 0x253141, fogK: 0.95, hemi: [0x86a0c8, 0x1e242c, 0.78], moon: [0xd2e0ff, 1.9], skirt: 0x4b5867,
    facades: [[11, '#4a4e55', true], [22, '#3b4148', true], [33, '#564e47', true]], wisp: 0xc9d6e4, weather: 'snow',
  },
};
const SNOW = 0xdbe5ef, SNOW2 = 0xc4d0dc;

export function buildWorld(scene, mapId = 'city') {
  const frost = mapId === 'frost', T = THEMES[frost ? 'frost' : 'city'];
  const W = {
    id: frost ? 'frost' : 'city', weather: T.weather, fogK: T.fogK,
    colliders: new Colliders(), fires: [], flicker: [], lamps: [], police: [], hazards: [], wisps: [], beacons: [],
    lightningT: -1, lightningNext: frost ? Infinity : rand(12, 25), flash: 0, rain: null, splash: null,
    gust: 0, gustT: rand(18, 30), gustPh: 0, aurora: null,
  };
  const root = new THREE.Group(); root.name = 'world';
  scene.add(root); W.root = root;
  const R = mulberry32(frost ? 7331 : 2024);
  const C = W.colliders;
  const q = G.q;

  // ---- sky / fog ----
  scene.background = new THREE.Color(T.bg);
  scene.fog = new THREE.FogExp2(T.fog, 0.021);

  // ---- lights ----
  W.hemi = new THREE.HemisphereLight(...T.hemi);
  W.hemiI = T.hemi[2]; W.moonI = T.moon[1];
  root.add(W.hemi);
  W.moon = new THREE.DirectionalLight(...T.moon);
  W.moon.position.set(-14, 34, -20);
  W.moon.castShadow = q.shadows;
  W.moon.shadow.mapSize.set(q.shadowSize, q.shadowSize);
  const sc = W.moon.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90;
  W.moon.shadow.bias = -0.0006; W.moon.shadow.normalBias = 0.04;
  root.add(W.moon); root.add(W.moon.target);

  // ---- ground ----
  const { map, rough } = frost ? makeSnowGroundTextures(2048) : makeGroundTextures(2048);
  const grain = makeGrainNormal(256);
  grain.repeat.set(70, 70);
  const groundMat = new THREE.MeshStandardMaterial({
    map, roughnessMap: rough, normalMap: grain, normalScale: new THREE.Vector2(frost ? 0.45 : 0.7, frost ? 0.45 : 0.7), roughness: 1, metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2, WORLD * 2), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  root.add(ground);
  // skirt beyond the world edge: darkness in the city, snow in the whiteout
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: T.skirt }));
  skirt.rotation.x = -Math.PI / 2; skirt.position.y = -0.05; root.add(skirt);

  // ---- materials for merged statics ----
  const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55 });
  const emisMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  emisMat.userData.noShadow = true;
  const crateMat = new THREE.MeshStandardMaterial({ map: makeCrateTexture(), vertexColors: true, roughness: 0.85 });
  const facades = T.facades.map(([seed, col, fr]) => makeFacadeTextures(seed, col, fr)).map(({ map: m, emap }) => new THREE.MeshStandardMaterial({
    map: m, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 2.2, roughness: 0.92, vertexColors: true,
  }));
  const B = new StaticBatch();
  const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

  // helpers -----------------------------------------------------------------
  const piece = (m, mat, color, geo, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    B.add(geo, mat, color, new THREE.Matrix4().multiplyMatrices(m, mat4(x, y, z, rx, ry, rz, sx, sy, sz)));

  function car(x, z, rot, color, burnt = false, police = false) {
    const m = mat4(x, 0, z, 0, rot, 0);
    const body = burnt ? 0x1c1917 : color, glass = burnt ? 0x0a0a0a : frost ? 0x4f5d6b : 0x10171c;
    piece(m, metalMat, body, GEO.box, 0, 0.62, 0, 1.9, 0.62, 4.3);
    piece(m, metalMat, glass, GEO.box, 0, 1.16, -0.2, 1.7, 0.52, 2.3);
    piece(m, metalMat, body, GEO.box, 0, 1.44, -0.2, 1.72, 0.07, 2.1);
    piece(m, propMat, 0x151515, GEO.box, 0, 0.42, 2.17, 1.95, 0.22, 0.1);
    piece(m, propMat, 0x151515, GEO.box, 0, 0.42, -2.17, 1.95, 0.22, 0.1);
    for (const [wx, wz] of [[0.92, 1.35], [-0.92, 1.35], [0.92, -1.35], [-0.92, -1.35]])
      piece(m, propMat, 0x0d0d0d, GEO.cyl, wx, 0.36, wz, 0.72, 0.26, 0.72, 0, 0, Math.PI / 2);
    if (!burnt) {
      const on = R() < 0.35;
      piece(m, on ? emisMat : propMat, on ? hdr(0xfff1c8, 3) : 0x777766, GEO.box, 0.62, 0.7, 2.16, 0.36, 0.14, 0.05);
      piece(m, on ? emisMat : propMat, on ? hdr(0xfff1c8, 3) : 0x777766, GEO.box, -0.62, 0.7, 2.16, 0.36, 0.14, 0.05);
      piece(m, emisMat, hdr(0xff1a0a, 1.2), GEO.box, 0.66, 0.72, -2.16, 0.3, 0.12, 0.05);
      piece(m, emisMat, hdr(0xff1a0a, 1.2), GEO.box, -0.66, 0.72, -2.16, 0.3, 0.12, 0.05);
      if (on) W.lamps.push({ x: x + Math.sin(rot) * 5, z: z + Math.cos(rot) * 5, r: 3.4, rot, color: 0xffe3a8, cone: true, k: 0.32 });
    } else {
      piece(m, propMat, 0x3a1d0c, GEO.box, 0, 1.0, 1.6, 1.6, 0.08, 0.9, 0.1); // rusted hood
    }
    if (frost) {
      piece(m, propMat, SNOW, GEO.box, 0, 1.52, -0.2, 1.66, 0.12, 2.0);
      piece(m, propMat, SNOW, GEO.box, 0, 0.97, 1.45, 1.8, 0.09, 1.25);
      piece(m, propMat, SNOW, GEO.box, 0, 0.97, -1.72, 1.8, 0.09, 0.8);
      piece(m, propMat, SNOW2, GEO.hemi, R() < 0.5 ? 1.05 : -1.05, 0, (R() - 0.5) * 1.2, 1.3, 1.3, 3.4);
    }
    if (police) {
      piece(m, metalMat, 0xdedede, GEO.box, 0, 0.66, 0.0, 1.92, 0.3, 1.6);
      const bar = new THREE.Group(); bar.position.set(x, 1.55, z); bar.rotation.y = rot;
      const red = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0xff1010, 6) }));
      red.scale.set(0.5, 0.12, 0.25); red.position.x = -0.3;
      const blue = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0x1040ff, 6) }));
      blue.scale.set(0.5, 0.12, 0.25); blue.position.x = 0.3;
      bar.add(red, blue); root.add(bar);
      W.police.push({ red, blue, x, z });
    }
    C.capsule(x, z, 4.3, 2.0, rot);
  }

  function bus(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, metalMat, 0x9a7a1a, GEO.box, 0, 1.55, 0, 2.6, 2.3, 9.6);
    piece(m, propMat, 0x0c1013, GEO.box, 0, 2.05, 0, 2.64, 0.75, 8.6);
    piece(m, propMat, 0x222222, GEO.box, 0, 0.55, 0, 2.5, 0.4, 9.7);
    piece(m, metalMat, 0x6d5512, GEO.box, 0, 2.75, 0, 2.5, 0.12, 9.4);
    for (const wz of [3.4, -3.2]) for (const wx of [1.2, -1.2]) piece(m, propMat, 0x0d0d0d, GEO.cyl, wx, 0.5, wz, 1.0, 0.3, 1.0, 0, 0, Math.PI / 2);
    piece(m, emisMat, hdr(0xffa040, 2.5), GEO.box, 1.0, 1.0, 4.82, 0.3, 0.2, 0.05);
    if (frost) { piece(m, propMat, SNOW, GEO.box, 0, 2.86, 0, 2.48, 0.14, 9.2); piece(m, propMat, SNOW2, GEO.hemi, -1.4, 0, 1, 1.6, 1.6, 6); }
    W.hazards.push({ x: x + Math.sin(rot) * 4.9, z: z + Math.cos(rot) * 4.9 });
    C.capsule(x, z, 9.8, 2.7, rot);
  }

  function barrel(x, z, burning = false, light = false) {
    const m = mat4(x, 0, z, 0, R() * 6, 0);
    piece(m, metalMat, burning ? 0x3a2414 : pickC([0x4a3a26, 0x2f4a5a, 0x5a2a1e]), GEO.cyl, 0, 0.48, 0, 0.7, 0.96, 0.7);
    piece(m, metalMat, 0x221a12, GEO.cyl, 0, 0.3, 0, 0.73, 0.05, 0.73);
    piece(m, metalMat, 0x221a12, GEO.cyl, 0, 0.7, 0, 0.73, 0.05, 0.73);
    if (burning) {
      piece(m, emisMat, hdr(0xff7a20, 4), GEO.cyl, 0, 0.94, 0, 0.6, 0.04, 0.6);
      const f = { x, z, y: 1.05, light: null, phase: R() * 10 };
      if (light && q.fireLights) {
        f.light = new THREE.PointLight(0xff8a3a, 22, 13, 1.8);
        f.light.position.set(x, 1.8, z); root.add(f.light);
      }
      W.fires.push(f);
      W.lamps.push({ x, z, r: 4.6, color: 0xff7a2a, k: 0.2 });
    } else if (frost) piece(m, propMat, SNOW, GEO.cyl, 0, 1.0, 0, 0.68, 0.07, 0.68);
    C.circle(x, z, 0.42);
  }

  function streetlight(x, z, rot, state = 'on') {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, metalMat, 0x2a2d30, GEO.cyl6, 0, 2.8, 0, 0.16, 5.6, 0.16);
    piece(m, metalMat, 0x2a2d30, GEO.box, 0, 5.55, 0.7, 0.1, 0.1, 1.5);
    piece(m, metalMat, 0x1d1f21, GEO.box, 0, 5.5, 1.45, 0.34, 0.14, 0.6);
    if (frost) { piece(m, propMat, SNOW, GEO.box, 0, 5.6, 1.45, 0.36, 0.06, 0.62); piece(m, propMat, SNOW2, GEO.hemi, 0, 0, 0, 0.9, 0.5, 0.9); }
    C.circle(x, z, 0.18);
    const lx = x + Math.sin(rot) * 1.45, lz = z + Math.cos(rot) * 1.45;
    if (state === 'off') { piece(m, propMat, 0x333333, GEO.box, 0, 5.42, 1.45, 0.26, 0.03, 0.46); return; }
    const bulb = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0xffd9a0, 5) }));
    bulb.position.set(lx, 5.42, lz); bulb.rotation.y = rot; bulb.scale.set(0.26, 0.03, 0.46);
    root.add(bulb);
    const lamp = { x: lx, z: lz, r: 6.0, color: 0xffcf8a, k: 0.34, bulb, flick: state === 'flicker', base: 5 };
    W.lamps.push(lamp);
    if (lamp.flick) W.flicker.push(lamp);
  }

  function barrier(x, z, rot, len = 3) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, propMat, 0x6d6a62, GEO.box, 0, 0.18, 0, 0.62, 0.36, len);
    piece(m, propMat, 0x77746b, GEO.box, 0, 0.62, 0, 0.3, 0.55, len);
    piece(m, propMat, 0x8a3a20, GEO.box, 0, 0.62, 0, 0.32, 0.12, len * 0.95);
    if (frost) piece(m, propMat, SNOW, GEO.box, 0, 0.92, 0, 0.36, 0.08, len * 0.98);
    C.capsule(x, z, len, 0.7, rot);
  }

  function sandbags(x, z, rot, n = 6) {
    const m = mat4(x, 0, z, 0, rot, 0);
    for (let row = 0; row < 3; row++) for (let i = 0; i < n - (row % 2); i++) {
      const off = (i - (n - 1) / 2 + (row % 2) * 0.5) * 0.56;
      piece(m, propMat, pickC([0x6b5d3f, 0x5f5236, 0x73644a]), GEO.sphLo, off, 0.13 + row * 0.22, 0, 0.6, 0.26, 0.4, 0, R() * 0.2);
    }
    if (frost) piece(m, propMat, SNOW, GEO.box, 0, 0.66, 0, n * 0.56, 0.08, 0.36);
    C.capsule(x, z, n * 0.56, 0.5, rot + Math.PI / 2);
  }

  function crate(x, z, rot, s = 1) {
    B.add(GEO.box, crateMat, pickC([0xffffff, 0xd8d0c0, 0xbfb6a6]), mat4(x, 0.5 * s, z, 0, rot, 0, s), true);
    if (frost) piece(mat4(x, s, z, 0, rot, 0), propMat, SNOW, GEO.box, 0, 0.03, 0, s * 1.02, 0.07, s * 1.02);
    C.circle(x, z, 0.62 * s);
  }

  function tree(x, z, s = 1) {
    const col = 0x1f1813;
    const branch = (m, depth, len, rad) => {
      piece(m, propMat, col, GEO.cyl6, 0, len / 2, 0, rad, len, rad);
      if (depth <= 0) return;
      const nb = 2 + (R() * 2) | 0;
      for (let i = 0; i < nb; i++) {
        const m2 = new THREE.Matrix4().multiplyMatrices(m, mat4(0, len * (0.6 + R() * 0.35), 0, 0.5 + R() * 0.5, R() * 6.28, 0));
        branch(m2, depth - 1, len * 0.62, rad * 0.6);
      }
    };
    branch(mat4(x, 0, z, 0, R() * 6, 0, s), 2, 3.2, 0.34);
    C.circle(x, z, 0.3 * s);
  }

  function grave(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot + (R() - 0.5) * 0.3, (R() - 0.5) * 0.25);
    const stone = pickC([0x5e5d58, 0x4d4c48, 0x6a675f]);
    if (R() < 0.3) { // cross
      piece(m, propMat, stone, GEO.box, 0, 0.6, 0, 0.14, 1.2, 0.14);
      piece(m, propMat, stone, GEO.box, 0, 0.85, 0, 0.6, 0.14, 0.14);
    } else {
      piece(m, propMat, stone, GEO.box, 0, 0.45, 0, 0.62, 0.9, 0.18);
      piece(m, propMat, stone, GEO.cyl, 0, 0.9, 0, 0.62, 0.18, 0.62, Math.PI / 2);
    }
    piece(m, propMat, frost ? SNOW2 : 0x2a2118, GEO.box, 0, 0.02, 0.9, 0.8, 0.06, 1.6); // dirt mound
    C.circle(x, z, 0.35);
  }

  function fenceLine(x0, z0, x1, z1, gapAt = null) {
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    const rot = Math.atan2(x1 - x0, z1 - z0);
    let segs = [[0, len]];
    if (gapAt) { const tg = (gapAt[0] - x0) * ux + (gapAt[1] - z0) * uz; segs = [[0, tg - 2.2], [tg + 2.2, len]]; }
    for (const [a, b] of segs) {
      const l = b - a; if (l <= 0.4) continue;
      const n = Math.max(1, Math.floor(l / 0.35));
      for (let i = 0; i <= n; i++) {
        const t = a + l * i / n, px = x0 + ux * t, pz = z0 + uz * t;
        piece(mat4(px, 0, pz), metalMat, 0x15161a, GEO.box, 0, 0.75, 0, 0.05, 1.5, 0.05);
        if (i % 3 === 0) piece(mat4(px, 0, pz), metalMat, 0x15161a, GEO.cone, 0, 1.58, 0, 0.09, 0.16, 0.09);
      }
      const mid = (a + b) / 2, mx = x0 + ux * mid, mz = z0 + uz * mid;
      piece(mat4(mx, 0, mz, 0, rot), metalMat, 0x15161a, GEO.box, 0, 1.35, 0, 0.05, 0.05, l);
      piece(mat4(mx, 0, mz, 0, rot), metalMat, 0x15161a, GEO.box, 0, 0.3, 0, 0.05, 0.05, l);
      C.capsule(mx, mz, l, 0.25, rot);
    }
  }

  function building(x0, z0, x1, z1, h, variant) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv, nrm = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
      const across = nx > 0.5 ? d : w;
      if (ny > 0.5) { uv.setXY(i, 0, 0); continue; }
      uv.setXY(i, uv.getX(i) * across / 12, uv.getY(i) * h / 12);
    }
    B.add(geo, facades[variant], 0xffffff, mat4(cx, h / 2, cz), true);
    geo.dispose();
    // roof + parapet + clutter
    const roofC = frost ? SNOW : 0x1b1c1d, parC = frost ? SNOW2 : 0x2b2a28;
    piece(mat4(cx, h, cz), propMat, roofC, GEO.box, 0, frost ? 0.2 : 0.05, 0, w + 0.1, frost ? 0.4 : 0.1, d + 0.1);
    piece(mat4(cx, h, cz), propMat, parC, GEO.box, 0, 0.35, d / 2, w, 0.6, 0.25);
    piece(mat4(cx, h, cz), propMat, parC, GEO.box, 0, 0.35, -d / 2, w, 0.6, 0.25);
    piece(mat4(cx, h, cz), propMat, parC, GEO.box, w / 2, 0.35, 0, 0.25, 0.6, d);
    piece(mat4(cx, h, cz), propMat, parC, GEO.box, -w / 2, 0.35, 0, 0.25, 0.6, d);
    const nAc = 1 + (R() * 3) | 0;
    for (let i = 0; i < nAc; i++) {
      const ax = cx + (R() - 0.5) * (w - 2), az = cz + (R() - 0.5) * (d - 2);
      piece(mat4(ax, h, az), metalMat, 0x55585a, GEO.box, 0, 0.5, 0, 1.2, 1, 1.0);
      if (frost) piece(mat4(ax, h, az), propMat, SNOW, GEO.box, 0, 1.04, 0, 1.24, 0.08, 1.04);
    }
    if (frost && h < 7) for (const sd of [-1, 1]) piece(mat4(cx, 0, cz + sd * d / 2), propMat, SNOW2, GEO.hemi, 0, 0, 0, w * 0.9, 1.6, 1.8); // drifts against the walls
    if (R() < 0.35 && h > 9) { // water tower
      const tx = cx + (R() - 0.5) * (w - 3), tz = cz + (R() - 0.5) * (d - 3);
      for (const [a, b] of [[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) piece(mat4(tx + a, h, tz + b), propMat, 0x2a2320, GEO.box, 0, 1.2, 0, 0.12, 2.4, 0.12);
      piece(mat4(tx, h, tz), propMat, 0x4a3426, GEO.cyl, 0, 3.4, 0, 2.4, 2.2, 2.4);
      piece(mat4(tx, h, tz), propMat, 0x3a2a20, GEO.cone, 0, 4.9, 0, 2.6, 0.9, 2.6);
    }
    if (R() < 0.4) piece(mat4(cx + (R() - 0.5) * w * 0.6, h, cz), emisMat, hdr(0xff2020, 3), GEO.box, 0, 2.2, 0, 0.12, 0.12, 0.12); // antenna light
    C.box(x0, z0, x1, z1);
  }

  function pickC(arr) { return arr[(R() * arr.length) | 0]; }

  // ---- Whiteout props ------------------------------------------------------
  // snow-laden pine: a trunk and stacked tiers, each green cone wearing a white one
  const pineCone = new THREE.ConeGeometry(0.5, 1, 7, 1, true);  // open: the undersides never show
  function pine(x, z, s = 1, collide = true, tiers = 3 + (R() < 0.4 ? 1 : 0)) {
    const m = mat4(x, 0, z, 0, R() * 6, 0, s);
    piece(m, propMat, 0x2a1e16, GEO.cyl6, 0, 0.6, 0, 0.32, 1.2, 0.32);
    const green = pickC([0x22392c, 0x274231, 0x2c4636]);
    for (let i = 0; i < tiers; i++) {
      const k = 1 - i / (tiers + 0.6), y = 1.1 + i * 1.35;
      piece(m, propMat, green, pineCone, 0, y + k, 0, 3.0 * k, 2.2 * k + 0.4, 3.0 * k);
      piece(m, propMat, i === tiers - 1 ? SNOW : pickC([SNOW, SNOW2]), pineCone, 0, y + 1.25 * k + 0.12, 0, 2.3 * k, 1.5 * k + 0.25, 2.3 * k);
    }
    if (collide) C.circle(x, z, 0.45 * s);
  }
  // a band of trees outside the arena (no colliders: nobody walks there)
  function forest(x0, z0, x1, z1, n, s0 = 0.85, s1 = 1.35) {
    for (let i = 0; i < n; i++) pine(x0 + R() * (x1 - x0), z0 + R() * (z1 - z0), s0 + R() * (s1 - s0), false, 3);
  }
  // a low wall of piled snow
  function snowbank(x, z, len, rot, h = 1, step = 1.8) {
    const m = mat4(x, 0, z, 0, rot, 0), n = Math.max(2, Math.round(len / step)), k = step / 1.8;
    piece(m, propMat, SNOW2, GEO.sphLo, 0, 0, 0, 2.2 * k, h * 1.25, len);  // the ridge
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1) - 0.5) * (len - 2 * k);
      piece(m, propMat, pickC([SNOW, 0xd0dbe6]), GEO.sphLo, (R() - 0.5) * 0.4, 0, t, (1.8 + R() * 0.5) * k, h * (1.2 + R() * 0.7), (2.4 + R() * 0.8) * k);
    }
    C.capsule(x, z, len, 1.5, rot);
  }
  function rock(x, z, s = 1, collide = true) {
    const m = mat4(x, 0, z, (R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4);
    piece(m, propMat, pickC([0x464a50, 0x3c4046, 0x51555b]), GEO.sphLo, 0, 0.25 * s, 0, 1.5 * s, 1.0 * s, 1.2 * s);
    piece(m, propMat, SNOW, GEO.sphLo, 0, 0.55 * s, 0, 1.2 * s, 0.45 * s, 0.95 * s);
    if (collide) C.circle(x, z, 0.62 * s);
  }
  // A-frame cabin with warm windows. rot is 0, PI/2, PI or -PI/2 (front faces local +z).
  function cabin(x, z, rot, w = 5, d = 6) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, propMat, pickC([0x4a3222, 0x3e2a1c, 0x553a26]), GEO.box, 0, 1.2, 0, w, 2.4, d);
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2 - 0.55, 0); shape.lineTo(0, 2.7); shape.lineTo(w / 2 + 0.55, 0); shape.lineTo(-w / 2 - 0.55, 0);
    const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 0.8, bevelEnabled: false });
    rg.translate(0, 2.35, -(d + 0.8) / 2);
    B.add(rg, propMat, SNOW, m); rg.dispose();
    const eave = new THREE.ExtrudeGeometry(shape, { depth: d + 0.7, bevelEnabled: false });
    eave.translate(0, 2.25, -(d + 0.7) / 2);
    B.add(eave, propMat, 0x2a1d14, m); eave.dispose();
    piece(m, propMat, 0x3a3a3c, GEO.box, w * 0.25, 4.0, -d * 0.2, 0.6, 1.8, 0.6);
    piece(m, propMat, SNOW, GEO.box, w * 0.25, 4.93, -d * 0.2, 0.68, 0.1, 0.68);
    for (const wx of [-w * 0.28, w * 0.28]) {
      piece(m, propMat, 0x23170f, GEO.box, wx, 1.45, d / 2 + 0.01, 0.95, 0.85, 0.05);
      piece(m, emisMat, hdr(0xffa850, 2.6), GEO.box, wx, 1.45, d / 2 + 0.03, 0.8, 0.7, 0.04);
      piece(m, propMat, SNOW, GEO.box, wx, 1.02, d / 2 + 0.08, 1.0, 0.08, 0.16);
    }
    piece(m, propMat, 0x2a1a10, GEO.box, 0, 0.95, d / 2 + 0.02, 0.9, 1.9, 0.05);
    piece(m, propMat, SNOW2, GEO.sphLo, -w / 2 - 0.2, 0, 0, 1.6, 1.4, d * 0.9);
    piece(m, propMat, SNOW2, GEO.sphLo, w / 2 + 0.2, 0, 0, 1.6, 1.4, d * 0.9);
    const fx = Math.sin(rot), fz = Math.cos(rot);
    W.lamps.push({ x: x + fx * (d / 2 + 1.4), z: z + fz * (d / 2 + 1.4), r: 3.2, color: 0xffa860, k: 0.24 });
    const side = Math.abs(fx) > 0.5;
    const hw = (side ? d : w) / 2 + 0.15, hd = (side ? w : d) / 2 + 0.15;
    C.box(x - hw, z - hd, x + hw, z + hd);
  }
  // ice-fishing shack
  function shack(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, propMat, pickC([0x6a2a1e, 0x2e4a5a, 0x5a4a2a]), GEO.box, 0, 1.0, 0, 2.0, 2.0, 2.4);
    piece(m, propMat, SNOW, GEO.box, 0, 2.08, 0, 2.3, 0.18, 2.7);
    piece(m, emisMat, hdr(0xffb060, 2.2), GEO.box, 0, 1.3, 1.21, 0.6, 0.45, 0.04);
    W.lamps.push({ x: x + Math.sin(rot) * 2, z: z + Math.cos(rot) * 2, r: 2.4, color: 0xffa860, k: 0.18 });
    C.capsule(x, z, 2.4, 2.1, rot);
  }
  // vertical fuel tank with a dome of snow
  function tank(x, z, r, h) {
    const m = mat4(x, 0, z, 0, R() * 6, 0);
    piece(m, metalMat, 0x6d747c, GEO.cyl, 0, h / 2, 0, r * 2, h, r * 2);
    for (const y of [0.3, 0.7]) piece(m, metalMat, 0x565c63, GEO.cyl, 0, h * y, 0, r * 2 + 0.06, 0.14, r * 2 + 0.06);
    piece(m, propMat, 0x9a2a1e, GEO.box, 0, h * 0.5, r - 0.02, r * 1.1, 0.55, 0.06);
    piece(m, propMat, SNOW, GEO.sphLo, 0, h, 0, r * 2.02, 1.1, r * 2.02);
    for (let y = 0.3; y < h; y += 0.45) piece(m, metalMat, 0x3a3d42, GEO.box, r + 0.12, y, 0, 0.06, 0.05, 0.5);
    C.circle(x, z, r + 0.12);
  }
  // radio mast: a lattice with two blinking beacons
  function mast(x, z, h) {
    const m = mat4(x, 0, z, 0, 0.4, 0);
    const col = 0x3a3d42;
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) piece(m, metalMat, col, GEO.box, a * 0.5, h / 2, b * 0.5, 0.1, h, 0.1);
    for (let y = 1.2; y < h; y += 1.5) {
      piece(m, metalMat, col, GEO.box, 0, y, 0.5, 1.0, 0.06, 0.06); piece(m, metalMat, col, GEO.box, 0, y, -0.5, 1.0, 0.06, 0.06);
      piece(m, metalMat, col, GEO.box, 0.5, y, 0, 0.06, 0.06, 1.0); piece(m, metalMat, col, GEO.box, -0.5, y, 0, 0.06, 0.06, 1.0);
      piece(m, metalMat, col, GEO.box, 0, y + 0.75, 0.5, 0.05, 1.7, 0.05, 0, 0, 0.6);
    }
    piece(m, metalMat, 0xa4aab0, GEO.hemi, 0.75, h * 0.72, 0, 1.2, 0.5, 1.2, 0, 0, -Math.PI / 2);
    piece(m, metalMat, 0xa4aab0, GEO.hemi, -0.7, h * 0.55, 0.2, 0.9, 0.4, 0.9, 0, 0, Math.PI / 2);
    for (const [y, ph] of [[h + 0.25, 0], [h * 0.6, 0.5]]) {
      const bulb = new THREE.Mesh(GEO.sph, new THREE.MeshBasicMaterial({ color: hdr(0xff2020, 6) }));
      bulb.position.set(x, y, z); bulb.scale.setScalar(0.32); root.add(bulb);
      W.beacons.push({ bulb, ph });
    }
    C.circle(x, z, 0.95);
  }
  // wooden watchtower with a searchlight sweeping the snow
  function watchtower(x, z, aim) {
    const m = mat4(x, 0, z);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { piece(m, propMat, 0x3a2a1c, GEO.box, a * 1.1, 2.3, b * 1.1, 0.22, 4.6, 0.22); C.circle(x + a * 1.1, z + b * 1.1, 0.2); }
    piece(m, propMat, 0x4a3524, GEO.box, 0, 4.5, 0, 2.9, 0.2, 2.9);
    piece(m, propMat, SNOW, GEO.box, 0, 4.63, 0, 2.9, 0.06, 2.9);
    for (const [a, b, sx, sz] of [[0, 1.4, 2.9, 0.08], [0, -1.4, 2.9, 0.08], [1.4, 0, 0.08, 2.9], [-1.4, 0, 0.08, 2.9]]) piece(m, propMat, 0x3a2a1c, GEO.box, a, 5.1, b, sx, 0.9, sz);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) piece(m, propMat, 0x3a2a1c, GEO.box, a * 1.35, 5.9, b * 1.35, 0.12, 2.6, 0.12);
    piece(m, propMat, 0x2e2318, GEO.cone, 0, 7.6, 0, 4.2, 1.3, 4.2, 0, Math.PI / 8, 0);
    piece(m, propMat, SNOW, GEO.cone, 0, 7.85, 0, 3.6, 1.0, 3.6, 0, Math.PI / 8, 0);
    const lx = x + Math.sin(aim) * 1.2, lz = z + Math.cos(aim) * 1.2;
    const bulb = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0xeaf2ff, 6) }));
    bulb.position.set(lx, 5.3, lz); bulb.rotation.y = aim; bulb.scale.set(0.5, 0.4, 0.12); root.add(bulb);
    W.lamps.push({ x: x + Math.sin(aim) * 7, z: z + Math.cos(aim) * 7, r: 4.2, rot: aim, color: 0xe4eeff, cone: true, k: 0.4 });
  }
  // tracked snowcat
  function snowcat(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot, 0);
    for (const sx of [-1, 1]) {
      piece(m, propMat, 0x161616, GEO.box, sx * 1.1, 0.45, 0, 0.75, 0.9, 4.3);
      for (const wz of [-1.5, 0, 1.5]) piece(m, propMat, 0x2a2a2a, GEO.cyl, sx * 1.1, 0.45, wz, 0.8, 0.78, 0.8, 0, 0, Math.PI / 2);
    }
    piece(m, metalMat, 0xb8461e, GEO.box, 0, 1.35, -0.4, 2.0, 1.0, 3.4);
    piece(m, metalMat, 0xb8461e, GEO.box, 0, 2.15, 0.6, 1.9, 0.95, 1.9);
    piece(m, metalMat, 0x4f5d6b, GEO.box, 0, 2.2, 1.56, 1.7, 0.6, 0.05);
    piece(m, propMat, SNOW, GEO.box, 0, 2.68, 0.6, 1.92, 0.12, 1.92);
    piece(m, propMat, SNOW, GEO.box, 0, 1.9, -1.3, 1.95, 0.1, 1.6);
    for (const hx of [-0.65, 0.65]) piece(m, emisMat, hdr(0xfff1c8, 3), GEO.box, hx, 1.55, 1.31, 0.3, 0.18, 0.05);
    W.lamps.push({ x: x + Math.sin(rot) * 5, z: z + Math.cos(rot) * 5, r: 3.4, rot, color: 0xffe3a8, cone: true, k: 0.32 });
    C.capsule(x, z, 4.4, 2.7, rot);
  }
  // snowplow with a salt spreader, stalled across the road; its amber light still turns
  function snowplow(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, propMat, 0x1f1f1f, GEO.box, 0, 0.6, 0, 2.3, 0.4, 7.0);
    for (const wz of [2.2, -1.2, -2.6]) for (const wx of [1.15, -1.15]) piece(m, propMat, 0x0d0d0d, GEO.cyl, wx, 0.55, wz, 1.1, 0.4, 1.1, 0, 0, Math.PI / 2);
    piece(m, metalMat, 0xd08a14, GEO.box, 0, 1.65, 2.2, 2.4, 1.9, 2.0);
    piece(m, metalMat, 0x4f5d6b, GEO.box, 0, 2.05, 3.21, 2.1, 0.7, 0.05);
    piece(m, propMat, SNOW, GEO.box, 0, 2.66, 2.2, 2.42, 0.12, 2.02);
    piece(m, metalMat, 0x6e747b, GEO.box, 0, 1.6, -1.4, 2.5, 1.7, 3.8);
    piece(m, propMat, SNOW, GEO.box, 0, 2.5, -1.4, 2.5, 0.14, 3.8);
    piece(m, metalMat, 0xd8a020, GEO.box, 0, 0.8, 3.75, 3.8, 1.2, 0.22, 0.2, 0.35, 0);
    piece(m, propMat, SNOW2, GEO.sphLo, 0.4, 0, 4.6, 3.4, 1.6, 1.8);
    piece(m, emisMat, hdr(0xffa020, 3), GEO.box, 0, 2.8, 2.6, 0.3, 0.2, 0.3);
    W.hazards.push({ x: x + Math.sin(rot) * 2.6, z: z + Math.cos(rot) * 2.6 });
    C.capsule(x, z, 8.0, 2.7, rot);
  }
  // fuel tanker, jackknifed
  function tanker(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, propMat, 0x1f1f1f, GEO.box, 0, 0.55, -0.5, 2.2, 0.35, 8.4);
    for (const wz of [3.2, -2.4, -3.6]) for (const wx of [1.1, -1.1]) piece(m, propMat, 0x0d0d0d, GEO.cyl, wx, 0.5, wz, 1.0, 0.36, 1.0, 0, 0, Math.PI / 2);
    piece(m, metalMat, 0xa3aab2, GEO.cyl, 0, 1.75, -1.3, 2.3, 6.2, 2.3, Math.PI / 2);
    piece(m, propMat, SNOW, GEO.box, 0, 2.92, -1.3, 1.3, 0.12, 6.0);
    piece(m, propMat, 0x9a2a1e, GEO.box, 0, 1.75, 1.82, 1.2, 1.2, 0.05);
    piece(m, metalMat, 0x2c4a6a, GEO.box, 0, 1.45, 3.3, 2.3, 1.9, 1.7);
    piece(m, metalMat, 0x4f5d6b, GEO.box, 0, 1.85, 4.16, 2.0, 0.6, 0.05);
    piece(m, propMat, SNOW, GEO.box, 0, 2.45, 3.3, 2.32, 0.12, 1.72);
    C.capsule(x, z, 9.2, 2.5, rot);
  }
  function campfire(x, z, light) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; piece(mat4(x + Math.cos(a) * 0.8, 0.1, z + Math.sin(a) * 0.8, 0, a, 0), propMat, 0x4a4d52, GEO.sphLo, 0, 0, 0, 0.42, 0.3, 0.34); }
    for (const a of [0.3, 1.4, 2.5]) piece(mat4(x, 0.16, z, 0, a, 0), propMat, 0x3a2414, GEO.cyl6, 0, 0, 0, 0.2, 1.2, 0.2, Math.PI / 2);
    piece(mat4(x, 0, z), emisMat, hdr(0xff7a20, 3.4), GEO.cyl, 0, 0.14, 0, 1.0, 0.05, 1.0);
    const f = { x, z, y: 0.35, light: null, phase: R() * 10 };
    if (light && q.fireLights) { f.light = new THREE.PointLight(0xff8a3a, 22, 13, 1.8); f.light.position.set(x, 1.3, z); root.add(f.light); }
    W.fires.push(f); W.lamps.push({ x, z, r: 5.2, color: 0xff7a2a, k: 0.24 });
    for (const a of [0.5, 2.6, 4.4]) { // log benches
      const bx = x + Math.cos(a) * 2.3, bz = z + Math.sin(a) * 2.3;
      piece(mat4(bx, 0.24, bz, 0, -a, 0), propMat, 0x4a3020, GEO.cyl6, 0, 0, 0, 0.46, 1.8, 0.46, 0, 0, Math.PI / 2);
      piece(mat4(bx, 0.5, bz, 0, -a, 0), propMat, SNOW, GEO.box, 0, 0, 0, 0.12, 0.06, 1.7);
    }
    C.circle(x, z, 1.0);
  }
  function woodpile(x, z, rot) {
    const m = mat4(x, 0, z, 0, rot, 0);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) piece(m, propMat, pickC([0x5a3a22, 0x4a2e1a, 0x6a4628]), GEO.cyl6, (i - (5 - row) / 2) * 0.36, 0.18 + row * 0.32, 0, 0.34, 1.6, 0.34, Math.PI / 2);
    piece(m, propMat, SNOW, GEO.box, 0, 1.05, 0, 1.4, 0.08, 1.5);
    C.capsule(x, z, 2.2, 1.6, rot + Math.PI / 2);
  }

  // ---- Crossroads layout ---------------------------------------------------
  function layoutCity() {
    // perimeter buildings
    let x = -60;
    while (x < 60) { // north: tall
      const w = 7 + R() * 7; const x1 = Math.min(60, x + w);
      if (!(x < 7 && x1 > -7)) building(x, -60, x1, -46 - R() * 2, 10 + R() * 9, (R() * 3) | 0);
      x = x1 + 0.6 + R() * 1.2;
    }
    x = -60;
    while (x < 60) { // south: low shops so they never hide the player
      const w = 6 + R() * 6; const x1 = Math.min(60, x + w);
      if (!(x < 7 && x1 > -7)) building(x, 47.5 + R(), x1, 60, 3.2 + R() * 1.6, (R() * 3) | 0);
      x = x1 + 0.8 + R();
    }
    let z = -45;
    while (z < 46) { // east / west: medium
      const d = 6 + R() * 7; const z1 = Math.min(46, z + d);
      if (!(z < 7 && z1 > -7)) {
        building(46 + R() * 1.5, z, 60, z1, 6 + R() * 7 * (z < 0 ? 1.4 : 0.7), (R() * 3) | 0);
        building(-60, z, -46 - R() * 1.5, z1, 6 + R() * 7 * (z < 0 ? 1.4 : 0.7), (R() * 3) | 0);
      }
      z = z1 + 0.6 + R();
    }

    // road exits: barricades
    for (const [bx, bz, rot] of [[0, -44.5, Math.PI / 2], [0, 44.5, Math.PI / 2], [-44.5, 0, 0], [44.5, 0, 0]]) {
      for (let i = -2; i <= 2; i++) {
        const along = i * 3.1;
        barrier(bx + (rot ? along : 0), bz + (rot ? 0 : along), rot, 3);
      }
    }
    car(-2.2, -48.5, 1.45, 0x3a4a5a, true); car(2.5, 48.8, 1.7, 0x5a3a2a, true);
    car(-48.6, 2.1, 0.15, 0x4a4a4a, true); car(48.5, -1.6, -0.2, 0x2a3a2a, true);

    // vehicles on the roads
    bus(-19, 2.2, Math.PI / 2 + 0.12);
    car(4.2, -15, 0.35, 0xdedede, false, true);
    car(15, -3.4, Math.PI / 2 - 0.05, 0x7a1e1e);
    car(25, 3.2, Math.PI / 2 + 0.25, 0x2d2f33, true);
    car(-3.6, 21, 0.1, 0x2f4c6b);
    car(3.2, 33, -0.35, 0x5b5f63);
    car(-31, -3.3, Math.PI / 2 - 0.1, 0x4b5b2b);
    car(36, 2.4, Math.PI / 2 + 0.08, 0x6a5a3a);
    car(-3.8, -30, Math.PI + 0.15, 0x3a3a3a, true);
    car(2.8, -38, 0.2, 0x76704f);
    // parking lot
    car(14.5, -31, 0.02, 0x2e4e3e); car(20.5, -31.2, -0.05, 0x6b6b6b); car(35.5, -30.6, 0.04, 0x47313b, true);
    car(17.5, -17.4, 0.03, 0x34485e); car(29.5, -17, 3.12, 0x8a7a50);
    barrel(26, -24, false); barrel(26.8, -23.4, false); crate(38.5, -22, 0.3);

    // checkpoint at the intersection
    barrier(10.2, -10.4, 0.8); barrier(-10.4, 10.5, 0.75); barrier(-11.5, -9.6, -0.6, 2.4);

    // SE military camp
    sandbags(14.5, 14.2, 0.2); sandbags(19.8, 18.6, Math.PI / 2 + 0.1, 5); sandbags(27, 13, -0.3, 7);
    sandbags(33.5, 23.5, 1.2, 6); sandbags(15, 28, 0.6, 5);
    crate(24, 21.5, 0.2); crate(25.3, 21.9, -0.3); crate(24.6, 22.95, 0.5, 0.8); crate(36, 34, 0.1); crate(37.2, 34.6, 0.7);
    { // tent
      const m = mat4(30, 0, 31, 0, 0.3, 0);
      const shape = new THREE.Shape(); shape.moveTo(-2.4, 0); shape.lineTo(0, 2.3); shape.lineTo(2.4, 0); shape.lineTo(-2.4, 0);
      const tg = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false });
      tg.translate(0, 0, -2.5);
      B.add(tg, propMat, 0x3e4529, m); tg.dispose();
      C.capsule(30, 31, 5.2, 4.6, 0.3);
    }
    { // military truck
      const m = mat4(19, 0, 33, 0, 0.5, 0);
      piece(m, propMat, 0x3b4228, GEO.box, 0, 1.2, -1, 2.4, 1.6, 4.4);
      piece(m, propMat, 0x434a2e, GEO.box, 0, 1.25, 2.1, 2.3, 1.7, 1.9);
      piece(m, propMat, 0x0e1213, GEO.box, 0, 1.6, 3.06, 2.0, 0.6, 0.05);
      for (const [wx, wz] of [[1.15, 2.1], [-1.15, 2.1], [1.15, -0.4], [-1.15, -0.4], [1.15, -2.2], [-1.15, -2.2]])
        piece(m, propMat, 0x0d0d0d, GEO.cyl, wx, 0.5, wz, 1.0, 0.36, 1.0, 0, 0, Math.PI / 2);
      C.capsule(19, 33, 6.4, 2.5, 0.5);
    }

    // SW gas station
    {
      const cx = -24, cz = 21;
      for (const [px, pz] of [[-5, -3.2], [5, -3.2], [-5, 3.2], [5, 3.2]]) { piece(mat4(cx + px, 0, cz + pz), propMat, 0x8a8478, GEO.box, 0, 2.2, 0, 0.45, 4.4, 0.45); C.circle(cx + px, cz + pz, 0.35); }
      piece(mat4(cx, 4.5, cz), propMat, 0xb8b2a4, GEO.box, 0, 0, 0, 12, 0.5, 8);
      piece(mat4(cx, 4.5, cz), propMat, 0x8a1d1d, GEO.box, 0, 0, 4.02, 12, 0.5, 0.05);
      for (const px of [-3, 3]) {
        piece(mat4(cx + px, 0, cz), metalMat, 0x7a2222, GEO.box, 0, 0.75, 0, 0.7, 1.5, 0.5);
        piece(mat4(cx + px, 0, cz), propMat, 0x555555, GEO.box, 0, 0.1, 0, 1.4, 0.2, 2.6);
        C.circle(cx + px, cz, 0.6);
      }
      for (const px of [-3.8, 0, 3.8]) {
        const tube = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0xd8f0ff, 4) }));
        tube.position.set(cx + px, 4.23, cz); tube.scale.set(0.12, 0.05, 6); root.add(tube);
        const lamp = { x: cx + px, z: cz, r: 4.5, color: 0xcfe8ff, k: 0.2, bulb: tube, flick: px === 3.8, base: 4 };
        W.lamps.push(lamp); if (lamp.flick) W.flicker.push(lamp);
      }
      building(-33, 30, -15, 36, 4.2, 2);
      piece(mat4(-24, 0, 29.9), emisMat, hdr(0x30ff60, 2.2), GEO.box, 0, 3.3, 0, 4, 0.5, 0.06);
      barrel(-30.5, 27.5); barrel(-31.2, 26.6); barrel(-17, 27.4);
    }

    // NW cemetery
    fenceLine(-44, -11, -11.5, -11, [-22, -11]);
    fenceLine(-11.5, -11, -11.5, -44, [-11.5, -26]);
    for (let gx = -40; gx <= -16; gx += 3.4) for (let gz = -40; gz <= -16; gz += 3.6) {
      if (R() < 0.22) continue;
      if (Math.abs(gx + 22) < 2 || Math.abs(gz + 26) < 2) continue; // paths
      grave(gx + (R() - 0.5), gz + (R() - 0.5), 0);
    }
    tree(-20, -19.5, 1.1); tree(-34, -28, 1.3); tree(-15.5, -35, 0.9); tree(-38.5, -15, 1.0); tree(-27, -41, 1.2);
    { // mausoleum
      const m = mat4(-29, 0, -36, 0, 0, 0);
      piece(m, propMat, 0x56544e, GEO.box, 0, 1.8, 0, 6, 3.6, 4.4);
      piece(m, propMat, 0x4a4843, GEO.box, 0, 3.8, 0, 6.6, 0.4, 5);
      for (const px of [-2.2, -0.75, 0.75, 2.2]) piece(m, propMat, 0x6a6862, GEO.cyl, px, 1.6, 2.45, 0.4, 3.2, 0.4);
      piece(m, propMat, 0x0a0a0a, GEO.box, 0, 1.2, 2.21, 1.4, 2.2, 0.05);
      piece(m, emisMat, hdr(0x80ff90, 2.0), GEO.box, 0, 0.12, 2.3, 1.2, 0.05, 0.3);
      C.box(-32.2, -38.4, -25.8, -33.2);
    }

    // street lights
    for (const zz of [-36, -21, 21, 36]) streetlight(7.7, zz, -Math.PI / 2, zz === 21 ? 'flicker' : 'on');
    for (const zz of [-28, 13, 29]) streetlight(-7.7, zz, Math.PI / 2, zz === -28 ? 'off' : zz === 29 ? 'flicker' : 'on');
    for (const xx of [-36, -14, 22, 37]) streetlight(xx, 7.7, Math.PI, xx === -36 ? 'off' : 'on');
    for (const xx of [-28, 14, 30]) streetlight(xx, -7.7, 0, xx === 30 ? 'flicker' : 'on');

    // fires (three of them light the scene)
    barrel(-9.6, -10.4, true, true);
    barrel(11.2, 10.6, true, true);
    barrel(-15.8, 12.8, true, true);
    barrel(31, -9.6, true, false);
    barrel(-34, 9.4, true, false);
    barrel(9.4, 26, true, false);

    // clutter: tires, cones, trash bags, debris
    for (let i = 0; i < 70; i++) {
      const px = (R() * 2 - 1) * 42, pz = (R() * 2 - 1) * 42;
      if (C.blocked(px, pz, 0.8)) continue;
      const t = R();
      if (t < 0.25) piece(mat4(px, 0.12, pz, Math.PI / 2, R() * 6, 0), propMat, 0x0f0f0f, GEO.torus, 0, 0, 0, 0.7, 0.7, 0.9);
      else if (t < 0.42 && (Math.abs(px) < 9 || Math.abs(pz) < 9)) {
        piece(mat4(px, 0, pz, R() < 0.3 ? Math.PI / 2 : 0, R() * 6, 0), propMat, 0xd2541c, GEO.cone, 0, 0.35, 0, 0.4, 0.7, 0.4);
      } else if (t < 0.7) {
        for (let k = 0; k < 3; k++) piece(mat4(px + (R() - 0.5) * 0.8, 0.22, pz + (R() - 0.5) * 0.8, 0, R() * 6, 0), propMat, 0x0b0b0c, GEO.sphLo, 0, 0, 0, 0.6, 0.45, 0.5);
      } else {
        for (let k = 0; k < 5; k++) piece(mat4(px + (R() - 0.5) * 1.5, 0.08, pz + (R() - 0.5) * 1.5, R(), R() * 6, R()), propMat, pickC([0x5a564e, 0x6b4a3a, 0x3d3a36]), GEO.box, 0, 0, 0, 0.3 + R() * 0.4, 0.15, 0.2 + R() * 0.3);
      }
    }
    // papers on the ground
    for (let i = 0; i < 50; i++) {
      const px = (R() * 2 - 1) * 42, pz = (R() * 2 - 1) * 42;
      piece(mat4(px, 0.015, pz, 0, R() * 6, 0), propMat, pickC([0x8a877c, 0x6e6b62, 0x9a9488]), GEO.box, 0, 0, 0, 0.35, 0.01, 0.45);
    }
  }

  // ---- Whiteout layout -----------------------------------------------------
  function layoutFrost() {
    // north: the research station's blocks with pine forest either side
    building(-34, -60, -12, -47, 9, 0);
    building(10, -60, 32, -47.5, 12, 1);
    forest(-60, -60, -35, -46, 30); forest(33, -60, 60, -46, 30); forest(-11.5, -60, -7.5, -48, 3); forest(7.5, -60, 9.5, -48, 2);
    // west: forest and a cabin; east: a warehouse, a garage, forest
    forest(-60, -45, -47, -8, 26); forest(-60, 8, -47, 45, 22);
    cabin(-51, 24, Math.PI / 2, 5, 6);
    building(47, -40, 60, -24, 7, 2);
    building(47.5, 22, 60, 36, 5.5, 0);
    forest(47, -21, 60, -8, 12); forest(47, 8, 60, 20, 9); forest(47, 38, 60, 45, 6);
    // south: low sheds and young pines, so nothing hides the survivor
    cabin(-38, 53, Math.PI, 5, 5.5); cabin(-22, 52.5, Math.PI, 4.5, 5); cabin(21, 53, Math.PI, 5, 5.5); cabin(36, 52.5, Math.PI, 4.5, 5);
    for (const [a, b] of [[-60, -42], [-34, -26], [-16, -8], [8, 16], [26, 31], [41, 60]]) forest(a, 47.5, b, 60, Math.round((b - a) / 4), 0.5, 0.68);
    snowbank(-26, 46.6, 34, Math.PI / 2, 0.8, 3.4); snowbank(26, 46.6, 34, Math.PI / 2, 0.8, 3.4);

    // road exits: barricades, buried cars
    for (const [bx, bz, rot] of [[0, -44.5, Math.PI / 2], [0, 44.5, Math.PI / 2], [-44.5, 0, 0], [44.5, 0, 0]]) {
      for (let i = -2; i <= 2; i++) { const along = i * 3.1; barrier(bx + (rot ? along : 0), bz + (rot ? 0 : along), rot, 3); }
    }
    car(-2.2, -48.5, 1.45, 0x3a4a5a, true); car(2.5, 48.8, 1.7, 0x5a3a2a, true);
    car(-48.6, 2.1, 0.15, 0x4a4a4a, true); car(48.5, -1.6, -0.2, 0x2a3a2a, true);

    // the roads: a stalled snowplow, a jackknifed tanker, cars under snow
    snowplow(-3.0, -25, 0.38);
    tanker(-27, 2.6, Math.PI / 2 + 0.16);
    car(4.2, -15, 0.35, 0xdedede, false, true);
    car(15, -3.4, Math.PI / 2 - 0.05, 0x7a1e1e);
    car(26, 3.3, Math.PI / 2 + 0.25, 0x2d2f33, true);
    car(-3.6, 21, 0.1, 0x2f4c6b);
    car(3.4, 34, -0.35, 0x5b5f63);
    car(36, 2.4, Math.PI / 2 + 0.08, 0x6a5a3a);
    car(2.8, -38, 0.2, 0x76704f);
    car(-38, -2.8, Math.PI / 2 - 0.12, 0x4b5b2b, true);
    barrier(10.2, -10.4, 0.8); barrier(-10.4, 10.5, 0.75); barrier(-11.5, -9.6, -0.6, 2.4);
    // banks of plowed snow at the corners of the crossroads (gaps let you through)
    for (const [bx, bz, len, rot] of [[-17, -7.9, 7, Math.PI / 2], [-33, -7.9, 6, Math.PI / 2], [17, 7.9, 6, Math.PI / 2],
      [-7.9, 17, 7, 0], [-7.9, -36, 6, 0], [7.9, -20, 6, 0], [7.9, 27, 7, 0], [-20, 7.9, 6, Math.PI / 2], [-7.9, 33, 5, 0]]) snowbank(bx, bz, len, rot, 0.85);

    // NW: the frozen lake with fishing shacks, a dock and rocks on the shore
    const LX = -26, LZ = -26, LA = 13, LB = 10.5;
    shack(-30, -23, 0.4); shack(-21, -31, -0.5); shack(-33.5, -30.5, 2.4);
    for (let i = 0; i < 10; i++) { // dock
      piece(mat4(-11.8 - i * 0.6, 0.3, -24, 0, (R() - 0.5) * 0.05, 0), propMat, pickC([0x5a4430, 0x4e3a28]), GEO.box, 0, 0, 0, 0.5, 0.08, 2.0);
      piece(mat4(-11.8 - i * 0.6, 0.36, -24), propMat, SNOW, GEO.box, 0, 0, 0, 0.5, 0.04, 1.7);
    }
    for (const dx of [-12, -14.5, -17]) for (const dz of [-25.05, -22.95]) piece(mat4(dx, 0, dz), propMat, 0x3a2a1c, GEO.cyl6, 0, 0.35, 0, 0.22, 0.7, 0.22);
    for (let a = 0; a < 6.28; a += 0.32 + R() * 0.25) {
      if (Math.abs(a) < 0.35 || Math.abs(a - 6.28) < 0.35) continue; // the dock side
      const k = 1.06 + R() * 0.12;
      rock(LX + Math.cos(a) * LA * k, LZ + Math.sin(a) * LB * k, 0.6 + R() * 0.7);
    }
    for (let i = 0; i < 14; i++) { // pines round the lake
      const a = R() * 6.28, k = 1.3 + R() * 0.4, x = LX + Math.cos(a) * LA * k, z = LZ + Math.sin(a) * LB * k;
      if (x > -9 || z > -9 || x < -43 || z < -43 || C.blocked(x, z, 1.4)) continue;
      pine(x, z, 0.8 + R() * 0.5);
    }

    // NE: the fuel depot behind a fence, a radio mast, prefab huts
    fenceLine(12, -11.5, 41, -11.5, [26, -11.5]);
    tank(19, -33, 2.6, 4.6); tank(26.5, -33.5, 2.6, 4.6); tank(33.5, -34, 2.2, 4.0);
    building(14, -22, 22, -17, 3.4, 1);
    building(30, -22.5, 38.5, -16.5, 3.6, 2);
    mast(38, -27, 15);
    crate(24, -24, 0.2); crate(25.2, -24.4, -0.3); crate(24.6, -24, 0.5, 0.8); crate(16, -27, 0.1); crate(17.2, -27.5, 0.7);
    barrel(28, -26.5); barrel(28.7, -25.8); barrel(13.6, -36); barrel(40, -38);

    // SW: cabins round a campfire, firewood, a sled
    cabin(-31, 19, 0, 5, 6);
    cabin(-17.5, 31, -Math.PI / 2, 5, 6);
    cabin(-37, 35, 0, 4.5, 5.5);
    campfire(-25, 28, true);
    woodpile(-26, 19, 0.2); woodpile(-14, 22, 1.4);
    { const m = mat4(-21, 0, 20, 0, 0.6, 0); // sled
      for (const sx of [-0.45, 0.45]) piece(m, metalMat, 0x2a2d30, GEO.box, sx, 0.1, 0, 0.06, 0.06, 2.0);
      piece(m, propMat, 0x7a2a1a, GEO.box, 0, 0.32, 0, 1.0, 0.08, 1.7); piece(m, propMat, SNOW, GEO.box, 0, 0.38, 0, 0.9, 0.05, 1.4); }

    // SE: the army camp: sandbags, canvas tents, a snowcat and a watchtower
    sandbags(14.5, 14.2, 0.2); sandbags(19.8, 18.6, Math.PI / 2 + 0.1, 5); sandbags(27, 13, -0.3, 7);
    sandbags(33.5, 23.5, 1.2, 6); sandbags(15, 28, 0.6, 5);
    crate(24, 21.5, 0.2); crate(25.3, 21.9, -0.3); crate(24.6, 22.95, 0.5, 0.8); crate(37, 35, 0.1); crate(38.2, 35.6, 0.7);
    for (const [tx, tz, tr] of [[30, 31, 0.3], [23.5, 36.5, -0.2]]) {
      const m = mat4(tx, 0, tz, 0, tr, 0);
      const shape = new THREE.Shape(); shape.moveTo(-2.4, 0); shape.lineTo(0, 2.3); shape.lineTo(2.4, 0); shape.lineTo(-2.4, 0);
      const tg = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false }); tg.translate(0, 0, -2.5);
      B.add(tg, propMat, 0x8d958c, m); tg.dispose();
      const sg = new THREE.ExtrudeGeometry(shape, { depth: 5.1, bevelEnabled: false }); sg.scale(0.75, 0.42, 1); sg.translate(0, 1.36, -2.55);
      B.add(sg, propMat, SNOW, m); sg.dispose();
      C.capsule(tx, tz, 5.2, 4.6, tr);
    }
    snowcat(19, 33, 0.5);
    watchtower(35, 15, -2.4);

    // street lights, a few dead
    for (const [x, z, rot, st] of [[7.7, -36, -Math.PI / 2, 'on'], [7.7, 21, -Math.PI / 2, 'flicker'], [-7.7, -28, Math.PI / 2, 'off'], [-7.7, 29, Math.PI / 2, 'on'],
      [-36, 7.7, Math.PI, 'on'], [22, 7.7, Math.PI, 'on'], [-28, -7.7, 0, 'on'], [30, -7.7, 0, 'flicker']]) streetlight(x, z, rot, st);

    // fires at the crossroads (two light the scene, the campfire is the third)
    barrel(-9.6, -10.4, true, true);
    barrel(11.2, 10.6, true, true);
    barrel(31, -9.4, true, false);
    barrel(9.4, 26, true, false);

    // pines through the open ground, then snow mounds, rocks and buried junk
    for (let i = 0; i < 70; i++) {
      const x = (R() * 2 - 1) * 41, z = (R() * 2 - 1) * 41;
      if (Math.abs(x) < 9 || Math.abs(z) < 9) continue;
      if (((x - LX) / LA) ** 2 + ((z - LZ) / LB) ** 2 < 1.5) continue;
      if (Math.hypot(x - 8.2, z - 8) < 6 || C.blocked(x, z, 2.2)) continue;
      pine(x, z, 0.75 + R() * 0.55);
    }
    for (let i = 0; i < 60; i++) {
      const px = (R() * 2 - 1) * 42, pz = (R() * 2 - 1) * 42;
      if (C.blocked(px, pz, 0.8)) continue;
      const t = R();
      if (t < 0.4) piece(mat4(px, 0, pz, 0, R() * 6, 0), propMat, pickC([SNOW, SNOW2]), GEO.sphLo, 0, 0, 0, 1.4 + R() * 2, 0.5 + R() * 0.5, 1.2 + R() * 1.6);
      else if (t < 0.55) { if (Math.abs(px) > 8 && Math.abs(pz) > 8) rock(px, pz, 0.5 + R() * 0.5); }
      else if (t < 0.7) piece(mat4(px, 0.1, pz, Math.PI / 2, R() * 6, 0), propMat, 0x0f0f0f, GEO.torus, 0, 0, 0, 0.7, 0.7, 0.9);
      else if (t < 0.85) { // a body half under the snow
        piece(mat4(px, 0.12, pz, 0, R() * 6, 0), propMat, pickC([0x2a2622, 0x3a2a24, 0x232a30]), GEO.sphLo, 0, 0, 0, 0.6, 0.35, 1.5);
        piece(mat4(px, 0.2, pz, 0, R() * 6, 0), propMat, SNOW, GEO.sphLo, 0, 0, 0, 0.8, 0.25, 0.9);
      } else for (let k = 0; k < 4; k++) piece(mat4(px + (R() - 0.5) * 1.5, 0.08, pz + (R() - 0.5) * 1.5, R(), R() * 6, R()), propMat, pickC([0x5a564e, 0x6b4a3a, 0x3d3a36]), GEO.box, 0, 0, 0, 0.3 + R() * 0.4, 0.15, 0.2 + R() * 0.3);
    }
  }

  if (frost) layoutFrost(); else layoutCity();
  pineCone.dispose();

  B.build(root);

  // ---- ground light pools (cheap fake lighting under lamps / fires) ----
  const disc = makeDiscTexture(128), poolK = frost ? 0.7 : 1;
  const poolGeo = new THREE.PlaneGeometry(1, 1); poolGeo.rotateX(-Math.PI / 2);
  for (const l of W.lamps) {
    const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({
      map: disc, color: new THREE.Color(l.color).multiplyScalar(l.k * POOL * poolK), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    m.position.set(l.x, 0.03, l.z); m.scale.set(l.r * 2, 1, l.r * 2 * (l.cone ? 1.6 : 1));
    if (l.cone) m.rotation.y = l.rot;
    m.renderOrder = 1;
    root.add(m); l.pool = m; l.poolBase = l.k * POOL * poolK;
  }
  for (const h of W.hazards) {
    const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: disc, color: new THREE.Color(0xff8a20).multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(h.x, 0.04, h.z); m.scale.set(5, 1, 5); root.add(m); h.pool = m;
  }
  for (const p of W.police) {
    const mr = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: disc, color: new THREE.Color(0xff1010).multiplyScalar(0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const mb = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: disc, color: new THREE.Color(0x1030ff).multiplyScalar(0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    mr.position.set(p.x - 1.2, 0.05, p.z); mb.position.set(p.x + 1.2, 0.05, p.z);
    mr.scale.set(7, 1, 7); mb.scale.set(7, 1, 7); root.add(mr, mb); p.poolR = mr; p.poolB = mb;
  }

  // ---- fog wisps ----
  const wispTex = makeWispTexture(128);
  const wispGeo = new THREE.PlaneGeometry(1, 1); wispGeo.rotateX(-Math.PI / 2);
  for (let i = 0, n = frost ? 13 : 9; i < n; i++) {
    const m = new THREE.Mesh(wispGeo, new THREE.MeshBasicMaterial({ map: wispTex, color: T.wisp, transparent: true, opacity: (0.07 + R() * 0.08) * (frost ? 1.4 : 1), depthWrite: false, fog: true }));
    const s = 8 + R() * 7;
    m.scale.set(s, 1, s * 0.6); m.position.set((R() * 2 - 1) * 40, 0.4 + R() * 1.4, (R() * 2 - 1) * 40);
    m.rotation.y = R() * 6.28; m.renderOrder = 2;
    m.userData.v = (0.3 + R() * 0.5) * (frost ? 4 : 1);
    root.add(m); W.wisps.push(m);
  }

  // ---- rain or snow (fully animated in the vertex shader) ----
  // allocated for the highest quality; the draw range follows the current setting
  if (frost) {
    W.rain = makeSnow(1400);
    root.add(W.rain);
    W.setRain = (n) => { W.rain.geometry.setDrawRange(0, Math.round(n * 1.5)); };
    // the aurora: a curtain low in the sky behind the survivor on the menu
    W.aurora = makeAurora();
    W.aurora.position.set(-72, 14, 86); W.aurora.rotation.y = 2.35;
    root.add(W.aurora);
  } else {
    W.rain = makeRain(900);
    root.add(W.rain);
    W.splash = makeSplashes(225);
    root.add(W.splash);
    W.setRain = (n) => { W.rain.geometry.setDrawRange(0, n * 2); W.splash.geometry.setDrawRange(0, Math.round(n * 0.25)); };
  }
  W.setRain(q.rain);

  W.update = (dt, t, fx, fz) => updateWorld(W, dt, t, fx, fz);
  W.collide = (p, r) => {
    const hit = C.resolve(p, r);
    return hit;
  };
  W.clampArena = (p, r = 0) => {
    const lim = ARENA - r;
    if (p.x < -lim) p.x = -lim; else if (p.x > lim) p.x = lim;
    if (p.z < -lim) p.z = -lim; else if (p.z > lim) p.z = lim;
  };
  W.triggerLightning = () => { W.lightningT = 0; };
  return W;
}

function makeRain(n) {
  const pos = new Float32Array(n * 2 * 3), seed = new Float32Array(n * 2 * 4), tip = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const s = [Math.random(), Math.random(), Math.random(), Math.random()];
    for (let k = 0; k < 2; k++) { seed.set(s, (i * 2 + k) * 4); tip[i * 2 + k] = k; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uSize: { value: 44 }, uHeight: { value: 22 }, uOpacity: { value: 0.5 } },
    vertexShader: /* glsl */`
      uniform float uTime, uSize, uHeight; uniform vec3 uCenter;
      attribute vec4 seed; attribute float tip; varying float vA;
      void main(){
        float fall = 24.0 + seed.w * 10.0;
        float y = mod(seed.z * uHeight - uTime * fall, uHeight);
        float bx = seed.x * uSize, bz = seed.y * uSize;
        float x = uCenter.x + mod(bx - uCenter.x + uSize * 0.5, uSize) - uSize * 0.5;
        float z = uCenter.z + mod(bz - uCenter.z + uSize * 0.5, uSize) - uSize * 0.5;
        vec3 p = vec3(x, y, z) + tip * vec3(0.18, 0.95, 0.12);
        vA = mix(0.55, 0.0, tip) * smoothstep(0.0, 2.0, y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity; varying float vA;
      void main(){ gl_FragColor = vec4(0.7, 0.78, 0.9, vA * uOpacity); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(g, m);
  lines.frustumCulled = false; lines.renderOrder = 5;
  return lines;
}

// Snowfall: soft round flakes that drift with the wind and sway as they fall. uWind rises in
// the blizzard's gusts.
function makeSnow(n) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uSize: { value: 46 }, uHeight: { value: 20 },
      uWind: { value: 0 }, uScale: { value: 1 }, uOpacity: { value: 0.8 },
    },
    vertexShader: /* glsl */`
      uniform float uTime, uSize, uHeight, uWind, uScale; uniform vec3 uCenter;
      attribute vec4 seed; varying float vA;
      void main(){
        float fall = 2.0 + seed.w * 2.4;
        float y = mod(seed.z * uHeight - uTime * fall, uHeight);
        float bx = seed.x * uSize + uWind * (0.7 + seed.w * 0.6) + sin(uTime * (0.5 + seed.y) + seed.z * 40.0) * 0.6;
        float bz = seed.y * uSize + cos(uTime * (0.4 + seed.x) + seed.w * 30.0) * 0.5;
        float x = uCenter.x + mod(bx - uCenter.x + uSize * 0.5, uSize) - uSize * 0.5;
        float z = uCenter.z + mod(bz - uCenter.z + uSize * 0.5, uSize) - uSize * 0.5;
        vec4 mv = viewMatrix * vec4(x, y, z, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(26.0, uScale * (0.8 + seed.w * 1.5) * 46.0 / max(2.0, -mv.z));
        vA = smoothstep(0.0, 1.2, y) * smoothstep(uHeight, uHeight - 3.0, y);
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity; varying float vA;
      void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.92, 0.95, 1.0, smoothstep(0.5, 0.12, r) * vA * uOpacity); }`,
    transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false; pts.renderOrder = 5;
  return pts;
}

// Aurora: a slow curtain of green and violet light. Only the menu camera ever looks this high.
function makeAurora() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime; varying vec2 vUv;
      void main(){
        float x = vUv.x * 7.0, t = uTime;
        float wave = sin(x * 1.1 + t * 0.21) * 0.5 + sin(x * 2.7 - t * 0.15) * 0.25 + sin(x * 0.5 + t * 0.09) * 0.4;
        float base = 0.22 + wave * 0.1;
        float edge = exp(-pow((vUv.y - base) * 9.0, 2.0));
        float body = smoothstep(base - 0.02, base + 0.08, vUv.y) * (1.0 - smoothstep(base + 0.05, 0.95, vUv.y));
        float rays = 0.55 + 0.45 * sin(vUv.x * 160.0 + sin(vUv.x * 11.0 + t * 0.35) * 4.0);
        float ends = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float pulse = 0.65 + 0.35 * sin(t * 0.27 + x * 0.8);
        vec3 col = mix(vec3(0.15, 1.0, 0.6), vec3(0.45, 0.35, 1.0), smoothstep(base, 0.9, vUv.y));
        float a = (edge * 1.1 + body * 0.45) * rays * ends * pulse;
        gl_FragColor = vec4(col * a * 0.55, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 40), m);
  mesh.renderOrder = -1;
  return mesh;
}

// Free everything a world created (its geometry, materials, textures and shadow maps), except
// the shared primitive geometry the rest of the game uses too.
export function disposeWorld(W) {
  if (!W || !W.root) return;
  if (W.root.parent) W.root.parent.remove(W.root);
  const shared = new Set(Object.values(GEO)), geos = new Set(), mats = new Set(), texs = new Set();
  W.root.traverse((o) => {
    if (o.geometry && !shared.has(o.geometry)) geos.add(o.geometry);
    if (o.material) for (const m of [].concat(o.material)) mats.add(m);
    if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
  });
  for (const m of mats) {
    for (const k of ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'alphaMap']) if (m[k]) texs.add(m[k]);
    if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value && u.value.isTexture) texs.add(u.value);
  }
  geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose());
  W.root = null;
}

function makeSplashes(n) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uSize: { value: 40 }, uScale: { value: 1 } },
    vertexShader: /* glsl */`
      uniform float uTime, uSize, uScale; uniform vec3 uCenter; attribute vec4 seed; varying float vA;
      void main(){
        float ph = fract(uTime * (1.6 + seed.w) + seed.z);
        float cyc = floor(uTime * (1.6 + seed.w) + seed.z);
        float bx = fract(seed.x + cyc * 0.618) * uSize, bz = fract(seed.y + cyc * 0.382) * uSize;
        float x = uCenter.x + mod(bx - uCenter.x + uSize * 0.5, uSize) - uSize * 0.5;
        float z = uCenter.z + mod(bz - uCenter.z + uSize * 0.5, uSize) - uSize * 0.5;
        vA = (1.0 - ph) * step(ph, 0.35);
        vec4 mv = viewMatrix * vec4(x, 0.05, z, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + ph * 10.0) * uScale;
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); float ring = smoothstep(0.5, 0.35, r) * smoothstep(0.15, 0.3, r);
        gl_FragColor = vec4(0.75, 0.82, 0.95, ring * vA * 0.5); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false; pts.renderOrder = 5;
  return pts;
}

function updateWorld(W, dt, t, fx, fz) {
  // fires flicker
  for (const f of W.fires) {
    const k = 0.75 + Math.sin(t * 13 + f.phase) * 0.12 + Math.sin(t * 29 + f.phase * 2) * 0.08 + Math.random() * 0.1;
    if (f.light) f.light.intensity = 22 * k;
    if (G.fx && Math.random() < dt * 30 * G.q.parts) G.fx.fire(f.x, f.y, f.z, 1);
  }
  // broken lamps
  for (const l of W.flicker) {
    if (!l.state) l.state = { on: true, t: 0 };
    l.state.t -= dt;
    if (l.state.t <= 0) {
      l.state.on = !l.state.on;
      l.state.t = l.state.on ? (Math.random() < 0.3 ? 0.05 + Math.random() * 0.1 : 0.4 + Math.random() * 2.5) : 0.03 + Math.random() * (Math.random() < 0.2 ? 0.8 : 0.12);
    }
    const k = l.state.on ? 1 : 0.05;
    l.bulb.material.color.setHex(l.color).multiplyScalar(l.base * k);
    l.pool.material.color.setHex(l.color).multiplyScalar(l.poolBase * k);
  }
  // police bar
  for (const p of W.police) {
    const ph = (t * 2.6) % 1, a = ph < 0.25 || (ph > 0.33 && ph < 0.42), b = (ph > 0.5 && ph < 0.75) || (ph > 0.83 && ph < 0.92);
    p.red.material.color.setRGB(a ? 6 : 0.3, a ? 0.3 : 0.02, a ? 0.3 : 0.02);
    p.blue.material.color.setRGB(b ? 0.4 : 0.02, b ? 0.8 : 0.05, b ? 6 : 0.3);
    p.poolR.material.opacity = a ? 1 : 0.0; p.poolB.material.opacity = b ? 1 : 0.0;
  }
  const blink = (t * 1.4) % 1 < 0.5;
  for (const h of W.hazards) h.pool.material.opacity = blink ? 1 : 0;
  // fog wisps drift (blowing snow races along in a gust)
  for (const w of W.wisps) {
    w.position.x += w.userData.v * dt * (1 + (W.gust || 0) * 2.5);
    if (w.position.x > fx + 45) w.position.x = fx - 45;
    if (w.position.x < fx - 45) w.position.x = fx + 45;
    if (w.position.z > fz + 45) w.position.z = fz - 45;
    if (w.position.z < fz - 45) w.position.z = fz + 45;
  }
  // rain / snow follow focus
  const ru = W.rain.material.uniforms;
  ru.uTime.value = t;
  ru.uCenter.value.set(fx, 0, fz - 4);
  if (W.splash) {
    W.splash.material.uniforms.uTime.value = t;
    W.splash.material.uniforms.uCenter.value.set(fx, 0, fz - 2);
    W.splash.material.uniforms.uScale.value = G.renderer ? G.renderer.getPixelRatio() : 1;
  }
  if (W.weather === 'snow') {
    // the blizzard comes in gusts: snow streams sideways, the fog closes in, the wind howls
    W.gustT -= dt;
    if (W.gustT <= 0 && !W.gustPh) { W.gustT = 24 + Math.random() * 20; W.gustPh = 1e-4; }
    if (W.gustPh) {
      const p = (W.gustPh += dt);
      W.gust = p < 2.5 ? p / 2.5 : p < 8 ? 1 : Math.max(0, 1 - (p - 8) / 3.5);
      if (p > 11.5) { W.gustPh = 0; W.gust = 0; }
    }
    W.windX = (W.windX || 0) + dt * (1.6 + W.gust * 9);
    ru.uWind.value = W.windX;
    ru.uScale.value = G.renderer ? G.renderer.getPixelRatio() : 1;
    if (G.audio && G.audio.gust) G.audio.gust(W.gust);
    if (W.aurora) W.aurora.material.uniforms.uTime.value = t;
    for (const b of W.beacons) {
      const on = ((t * 0.8 + b.ph) % 1) < 0.18;
      b.bulb.material.color.setRGB(on ? 6 : 0.25, on ? 0.35 : 0.02, on ? 0.3 : 0.02);
    }
  }
  // lightning
  W.lightningNext -= dt;
  if (W.lightningNext <= 0) { W.lightningNext = 18 + Math.random() * 28; W.lightningT = 0; if (G.audio) G.audio.thunder(0.6 + Math.random() * 1.6); }
  let flash = 0;
  if (W.lightningT >= 0) {
    W.lightningT += dt;
    const lt = W.lightningT;
    flash = (lt < 0.08 ? 1 : lt < 0.16 ? 0.15 : lt < 0.24 ? 0.85 : lt < 0.6 ? Math.max(0, 0.6 - (lt - 0.24) * 1.6) : 0);
    if (lt > 0.8) W.lightningT = -1;
  }
  W.flash = flash;
  W.moon.intensity = W.moonI + flash * 5;
  W.hemi.intensity = W.hemiI + flash * 1.6;
}

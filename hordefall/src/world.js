// The arena: a ruined crossroads at night. Static geometry is merged into a few
// draw calls; animated lights (fires, flickering lamps, police bar) stay separate.
import * as THREE from 'three';
import { G, ARENA, WORLD } from './state.js';
import { StaticBatch, GEO, mat4 } from './models.js';
import {
  makeGroundTextures, makeGrainNormal, makeFacadeTextures, makeCrateTexture, makeDiscTexture, makeWispTexture,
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

export function buildWorld(scene) {
  const W = {
    colliders: new Colliders(), fires: [], flicker: [], lamps: [], police: [], hazards: [], wisps: [],
    lightningT: -1, lightningNext: rand(12, 25), flash: 0, rain: null, splash: null,
  };
  const R = mulberry32(2024);
  const C = W.colliders;
  const q = G.q;

  // ---- sky / fog ----
  scene.background = new THREE.Color(0x05080b);
  scene.fog = new THREE.FogExp2(0x070b0e, 0.021);

  // ---- lights ----
  W.hemi = new THREE.HemisphereLight(0x5f76a0, 0x1c1612, 0.95);
  scene.add(W.hemi);
  W.moon = new THREE.DirectionalLight(0xa9bcff, 1.5);
  W.moon.position.set(-14, 34, -20);
  W.moon.castShadow = q.shadows;
  W.moon.shadow.mapSize.set(q.shadowSize, q.shadowSize);
  const sc = W.moon.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90;
  W.moon.shadow.bias = -0.0006; W.moon.shadow.normalBias = 0.04;
  scene.add(W.moon); scene.add(W.moon.target);

  // ---- ground ----
  const { map, rough } = makeGroundTextures(2048);
  const grain = makeGrainNormal(256);
  grain.repeat.set(70, 70);
  const groundMat = new THREE.MeshStandardMaterial({
    map, roughnessMap: rough, normalMap: grain, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 1, metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2, WORLD * 2), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  // darkness skirt beyond the world edge
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x030405 }));
  skirt.rotation.x = -Math.PI / 2; skirt.position.y = -0.05; scene.add(skirt);

  // ---- materials for merged statics ----
  const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 });
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55 });
  const emisMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  emisMat.userData.noShadow = true;
  const crateMat = new THREE.MeshStandardMaterial({ map: makeCrateTexture(), vertexColors: true, roughness: 0.85 });
  const facades = [
    makeFacadeTextures(11, '#3b3631'), makeFacadeTextures(22, '#2f3336'), makeFacadeTextures(33, '#43352c'),
  ].map(({ map: m, emap }) => new THREE.MeshStandardMaterial({
    map: m, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 2.2, roughness: 0.92, vertexColors: true,
  }));
  const B = new StaticBatch();
  const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

  // helpers -----------------------------------------------------------------
  const piece = (m, mat, color, geo, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    B.add(geo, mat, color, new THREE.Matrix4().multiplyMatrices(m, mat4(x, y, z, rx, ry, rz, sx, sy, sz)));

  function car(x, z, rot, color, burnt = false, police = false) {
    const m = mat4(x, 0, z, 0, rot, 0);
    const body = burnt ? 0x1c1917 : color, glass = burnt ? 0x0a0a0a : 0x10171c;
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
    if (police) {
      piece(m, metalMat, 0xdedede, GEO.box, 0, 0.66, 0.0, 1.92, 0.3, 1.6);
      const bar = new THREE.Group(); bar.position.set(x, 1.55, z); bar.rotation.y = rot;
      const red = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0xff1010, 6) }));
      red.scale.set(0.5, 0.12, 0.25); red.position.x = -0.3;
      const blue = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0x1040ff, 6) }));
      blue.scale.set(0.5, 0.12, 0.25); blue.position.x = 0.3;
      bar.add(red, blue); scene.add(bar);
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
        f.light.position.set(x, 1.8, z); scene.add(f.light);
      }
      W.fires.push(f);
      W.lamps.push({ x, z, r: 4.6, color: 0xff7a2a, k: 0.2 });
    }
    C.circle(x, z, 0.42);
  }

  function streetlight(x, z, rot, state = 'on') {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, metalMat, 0x2a2d30, GEO.cyl6, 0, 2.8, 0, 0.16, 5.6, 0.16);
    piece(m, metalMat, 0x2a2d30, GEO.box, 0, 5.55, 0.7, 0.1, 0.1, 1.5);
    piece(m, metalMat, 0x1d1f21, GEO.box, 0, 5.5, 1.45, 0.34, 0.14, 0.6);
    C.circle(x, z, 0.18);
    const lx = x + Math.sin(rot) * 1.45, lz = z + Math.cos(rot) * 1.45;
    if (state === 'off') { piece(m, propMat, 0x333333, GEO.box, 0, 5.42, 1.45, 0.26, 0.03, 0.46); return; }
    const bulb = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color: hdr(0xffd9a0, 5) }));
    bulb.position.set(lx, 5.42, lz); bulb.rotation.y = rot; bulb.scale.set(0.26, 0.03, 0.46);
    scene.add(bulb);
    const lamp = { x: lx, z: lz, r: 6.0, color: 0xffcf8a, k: 0.34, bulb, flick: state === 'flicker', base: 5 };
    W.lamps.push(lamp);
    if (lamp.flick) W.flicker.push(lamp);
  }

  function barrier(x, z, rot, len = 3) {
    const m = mat4(x, 0, z, 0, rot, 0);
    piece(m, propMat, 0x6d6a62, GEO.box, 0, 0.18, 0, 0.62, 0.36, len);
    piece(m, propMat, 0x77746b, GEO.box, 0, 0.62, 0, 0.3, 0.55, len);
    piece(m, propMat, 0x8a3a20, GEO.box, 0, 0.62, 0, 0.32, 0.12, len * 0.95);
    C.capsule(x, z, len, 0.7, rot);
  }

  function sandbags(x, z, rot, n = 6) {
    const m = mat4(x, 0, z, 0, rot, 0);
    for (let row = 0; row < 3; row++) for (let i = 0; i < n - (row % 2); i++) {
      const off = (i - (n - 1) / 2 + (row % 2) * 0.5) * 0.56;
      piece(m, propMat, pickC([0x6b5d3f, 0x5f5236, 0x73644a]), GEO.sphLo, off, 0.13 + row * 0.22, 0, 0.6, 0.26, 0.4, 0, R() * 0.2);
    }
    C.capsule(x, z, n * 0.56, 0.5, rot + Math.PI / 2);
  }

  function crate(x, z, rot, s = 1) {
    B.add(GEO.box, crateMat, pickC([0xffffff, 0xd8d0c0, 0xbfb6a6]), mat4(x, 0.5 * s, z, 0, rot, 0, s), true);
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
    piece(m, propMat, 0x2a2118, GEO.box, 0, 0.02, 0.9, 0.8, 0.06, 1.6); // dirt mound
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
    piece(mat4(cx, h, cz), propMat, 0x1b1c1d, GEO.box, 0, 0.05, 0, w + 0.1, 0.1, d + 0.1);
    piece(mat4(cx, h, cz), propMat, 0x2b2a28, GEO.box, 0, 0.35, d / 2, w, 0.6, 0.25);
    piece(mat4(cx, h, cz), propMat, 0x2b2a28, GEO.box, 0, 0.35, -d / 2, w, 0.6, 0.25);
    piece(mat4(cx, h, cz), propMat, 0x2b2a28, GEO.box, w / 2, 0.35, 0, 0.25, 0.6, d);
    piece(mat4(cx, h, cz), propMat, 0x2b2a28, GEO.box, -w / 2, 0.35, 0, 0.25, 0.6, d);
    const nAc = 1 + (R() * 3) | 0;
    for (let i = 0; i < nAc; i++) piece(mat4(cx + (R() - 0.5) * (w - 2), h, cz + (R() - 0.5) * (d - 2)), metalMat, 0x55585a, GEO.box, 0, 0.5, 0, 1.2, 1, 1.0);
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

  // ---------------------------------------------------------------- layout --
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
      tube.position.set(cx + px, 4.23, cz); tube.scale.set(0.12, 0.05, 6); scene.add(tube);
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

  B.build(scene);

  // ---- ground light pools (cheap fake lighting under lamps / fires) ----
  const disc = makeDiscTexture(128);
  const poolGeo = new THREE.PlaneGeometry(1, 1); poolGeo.rotateX(-Math.PI / 2);
  for (const l of W.lamps) {
    const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({
      map: disc, color: new THREE.Color(l.color).multiplyScalar(l.k * POOL), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    m.position.set(l.x, 0.03, l.z); m.scale.set(l.r * 2, 1, l.r * 2 * (l.cone ? 1.6 : 1));
    if (l.cone) m.rotation.y = l.rot;
    m.renderOrder = 1;
    scene.add(m); l.pool = m; l.poolBase = l.k * POOL;
  }
  for (const h of W.hazards) {
    const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: disc, color: new THREE.Color(0xff8a20).multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(h.x, 0.04, h.z); m.scale.set(5, 1, 5); scene.add(m); h.pool = m;
  }
  for (const p of W.police) {
    const mr = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: disc, color: new THREE.Color(0xff1010).multiplyScalar(0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const mb = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: disc, color: new THREE.Color(0x1030ff).multiplyScalar(0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    mr.position.set(p.x - 1.2, 0.05, p.z); mb.position.set(p.x + 1.2, 0.05, p.z);
    mr.scale.set(7, 1, 7); mb.scale.set(7, 1, 7); scene.add(mr, mb); p.poolR = mr; p.poolB = mb;
  }

  // ---- fog wisps ----
  const wispTex = makeWispTexture(128);
  const wispGeo = new THREE.PlaneGeometry(1, 1); wispGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(wispGeo, new THREE.MeshBasicMaterial({ map: wispTex, color: 0x5d6b78, transparent: true, opacity: 0.07 + R() * 0.08, depthWrite: false, fog: true }));
    const s = 8 + R() * 7;
    m.scale.set(s, 1, s * 0.6); m.position.set((R() * 2 - 1) * 40, 0.4 + R() * 1.4, (R() * 2 - 1) * 40);
    m.rotation.y = R() * 6.28; m.renderOrder = 2;
    m.userData.v = 0.3 + R() * 0.5;
    scene.add(m); W.wisps.push(m);
  }

  // ---- rain (fully animated in the vertex shader) ----
  // allocated for the highest quality; the draw range follows the current setting
  W.rain = makeRain(900);
  scene.add(W.rain);
  W.splash = makeSplashes(225);
  scene.add(W.splash);
  W.setRain = (n) => { W.rain.geometry.setDrawRange(0, n * 2); W.splash.geometry.setDrawRange(0, Math.round(n * 0.25)); };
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
  // fog wisps drift
  for (const w of W.wisps) {
    w.position.x += w.userData.v * dt;
    if (w.position.x > fx + 45) w.position.x = fx - 45;
    if (w.position.x < fx - 45) w.position.x = fx + 45;
    if (w.position.z > fz + 45) w.position.z = fz - 45;
    if (w.position.z < fz - 45) w.position.z = fz + 45;
  }
  // rain follows focus
  W.rain.material.uniforms.uTime.value = t;
  W.rain.material.uniforms.uCenter.value.set(fx, 0, fz - 4);
  W.splash.material.uniforms.uTime.value = t;
  W.splash.material.uniforms.uCenter.value.set(fx, 0, fz - 2);
  W.splash.material.uniforms.uScale.value = G.renderer ? G.renderer.getPixelRatio() : 1;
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
  W.moon.intensity = 1.5 + flash * 5;
  W.hemi.intensity = 0.95 + flash * 1.6;
}

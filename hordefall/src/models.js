// Procedural low-poly models: survivors, the GPU-animated zombie body, the boss,
// and static prop pieces that get merged into a few big draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const _E = new THREE.Euler(), _Q = new THREE.Quaternion(), _V = new THREE.Vector3(), _S = new THREE.Vector3();
export function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _E.set(rx, ry, rz, 'YXZ'); _Q.setFromEuler(_E);
  return new THREE.Matrix4().compose(_V.set(x, y, z), _Q, _S.set(sx, sy, sz));
}

// ---------------------------------------------------------------------------
// Static batching: geometry with baked vertex colours, merged per material.
// ---------------------------------------------------------------------------
export class StaticBatch {
  constructor() { this.groups = new Map(); }
  add(geo, material, color, matrix, keepUV = false) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!keepUV) g.deleteAttribute('uv');
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (matrix) g.applyMatrix4(matrix);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!this.groups.has(material)) this.groups.set(material, []);
    this.groups.get(material).push(g);
  }
  build(parent, { cast = true, receive = true } = {}) {
    const meshes = [];
    for (const [material, list] of this.groups) {
      const merged = mergeGeometries(list, false);
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(merged, material);
      m.castShadow = cast && !material.userData.noShadow;
      m.receiveShadow = receive;
      m.matrixAutoUpdate = false; m.updateMatrix();
      parent.add(m); meshes.push(m);
      list.forEach((g) => g.dispose());
    }
    this.groups.clear();
    return meshes;
  }
}

// Shared geometry primitives (unit sized, transformed by matrices).
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  sph: new THREE.SphereGeometry(0.5, 10, 8),
  sphLo: new THREE.SphereGeometry(0.5, 7, 5),
  torus: new THREE.TorusGeometry(0.5, 0.18, 6, 12),
  hemi: new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
};

// ---------------------------------------------------------------------------
// Survivors
// ---------------------------------------------------------------------------
const matCache = new Map();
function std(hex, opts = {}) {
  const key = hex + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75, metalness: 0.05, ...opts }));
  return matCache.get(key);
}

function part(parent, geo, material, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = false;
  parent.add(m);
  return m;
}

function buildGun(type, look) {
  const gun = new THREE.Group();
  const metal = std(0x1c1e20, { roughness: 0.45, metalness: 0.6 });
  const metal2 = std(0x3a3d40, { roughness: 0.5, metalness: 0.5 });
  const wood = std(0x5a3a1e, { roughness: 0.8 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(look.glow || 0x66ffff).multiplyScalar(4) });
  let len = 0.9, lightY = -0.06;
  if (type === 'rifle') {
    part(gun, GEO.box, metal, 0, 0, 0.12, 0.09, 0.13, 0.5);
    part(gun, GEO.cyl, metal, 0, 0.02, 0.6, 0.045, 0.45, 0.045, Math.PI / 2);
    part(gun, GEO.box, metal2, 0, -0.12, 0.16, 0.06, 0.18, 0.09, 0.25);
    part(gun, GEO.box, metal, 0, -0.03, -0.22, 0.07, 0.11, 0.24);
    part(gun, GEO.cyl, metal2, 0, 0.11, 0.12, 0.05, 0.2, 0.05, Math.PI / 2);
    len = 0.83;
  } else if (type === 'shotgun') {
    part(gun, GEO.cyl, metal, 0, 0.03, 0.42, 0.06, 0.9, 0.06, Math.PI / 2);
    part(gun, GEO.cyl, metal2, 0, -0.04, 0.38, 0.07, 0.36, 0.07, Math.PI / 2);
    part(gun, GEO.box, metal, 0, 0, 0.0, 0.1, 0.14, 0.26);
    part(gun, GEO.box, wood, 0, -0.04, -0.25, 0.08, 0.13, 0.3, 0.15);
    len = 0.88;
  } else if (type === 'arc') {
    part(gun, GEO.box, metal2, 0, 0, 0.1, 0.16, 0.17, 0.5);
    for (let i = 0; i < 3; i++) part(gun, GEO.torus, glow, 0, 0, 0.18 + i * 0.13, 0.2, 0.2, 0.2);
    part(gun, GEO.cyl, metal, 0, 0, 0.55, 0.05, 0.25, 0.05, Math.PI / 2);
    part(gun, GEO.sph, glow, 0, 0, 0.7, 0.08, 0.08, 0.08);
    part(gun, GEO.box, metal, 0, -0.02, -0.22, 0.09, 0.12, 0.2);
    len = 0.72;
  } else if (type === 'sniper') {
    part(gun, GEO.box, metal, 0, 0, 0.1, 0.09, 0.12, 0.55);
    part(gun, GEO.cyl, metal, 0, 0.02, 0.75, 0.04, 0.8, 0.04, Math.PI / 2);
    part(gun, GEO.cyl, metal2, 0, 0.14, 0.12, 0.07, 0.36, 0.07, Math.PI / 2);
    part(gun, GEO.box, wood, 0, -0.03, -0.28, 0.08, 0.14, 0.32);
    part(gun, GEO.sph, glow, 0, 0.14, 0.31, 0.05, 0.05, 0.02);
    len = 1.15;
  } else if (type === 'flamer') {
    part(gun, GEO.box, metal2, 0, 0, 0.1, 0.12, 0.14, 0.45);
    part(gun, GEO.cyl, metal, 0, 0.01, 0.48, 0.07, 0.4, 0.07, Math.PI / 2);
    part(gun, GEO.cyl, std(0xb33a12, { roughness: 0.5 }), 0, -0.1, 0.12, 0.09, 0.3, 0.09, Math.PI / 2);
    part(gun, GEO.sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4f8cff).multiplyScalar(5) }), 0, -0.02, 0.69, 0.035, 0.035, 0.035);
    len = 0.7;
  }
  // under-barrel flashlight
  part(gun, GEO.cyl, metal, 0, lightY, 0.42, 0.045, 0.14, 0.045, Math.PI / 2);
  const lens = part(gun, GEO.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.8).multiplyScalar(6) }), 0, lightY, 0.5, 0.04, 0.01, 0.04, Math.PI / 2);
  lens.castShadow = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, len); gun.add(muzzle);
  const lightPt = new THREE.Object3D(); lightPt.position.set(0, lightY, 0.52); gun.add(lightPt);
  return { gun, muzzle, lightPt };
}

function buildHeadgear(head, look) {
  const c = std(look.hat ?? 0x333333);
  const hair = std(look.hair ?? 0x2a1d12);
  switch (look.head) {
    case 'helmet':
      part(head, GEO.hemi, c, 0, 0.27, 0, 0.36, 0.3, 0.38);
      part(head, GEO.box, c, 0, 0.27, 0.02, 0.37, 0.04, 0.4);
      part(head, GEO.box, std(0x111111), 0, 0.22, 0.155, 0.26, 0.06, 0.03);
      break;
    case 'cap':
      part(head, GEO.hemi, c, 0, 0.27, 0, 0.32, 0.18, 0.32);
      part(head, GEO.box, c, 0, 0.28, 0.2, 0.26, 0.03, 0.16);
      part(head, GEO.box, hair, 0, 0.16, -0.14, 0.27, 0.16, 0.05);
      break;
    case 'beanie':
      part(head, GEO.hemi, c, 0, 0.25, 0, 0.33, 0.34, 0.33);
      part(head, GEO.box, std(look.hat2 ?? 0x555555), 0, 0.26, 0, 0.33, 0.06, 0.33);
      break;
    case 'hood':
      part(head, GEO.hemi, c, 0, 0.22, -0.02, 0.4, 0.38, 0.42);
      part(head, GEO.box, c, 0, 0.1, -0.15, 0.36, 0.3, 0.12);
      part(head, GEO.box, std(0x111111), 0, 0.17, 0.16, 0.24, 0.12, 0.02);
      break;
    case 'bandana':
      part(head, GEO.box, hair, 0, 0.29, -0.02, 0.31, 0.1, 0.3);
      part(head, GEO.box, c, 0, 0.21, 0, 0.32, 0.06, 0.32);
      part(head, GEO.box, c, 0, 0.18, -0.19, 0.06, 0.14, 0.08, 0.4);
      break;
    case 'gasmask':
      part(head, GEO.box, std(0x1b1d1c), 0, 0.12, 0.13, 0.22, 0.16, 0.1);
      part(head, GEO.cyl, std(0x2a2d2b), 0, 0.06, 0.22, 0.09, 0.08, 0.09, Math.PI / 2);
      part(head, GEO.sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a00).multiplyScalar(3) }), -0.06, 0.18, 0.18, 0.06, 0.05, 0.02);
      part(head, GEO.sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a00).multiplyScalar(3) }), 0.06, 0.18, 0.18, 0.06, 0.05, 0.02);
      part(head, GEO.hemi, c, 0, 0.25, -0.01, 0.34, 0.24, 0.34);
      break;
    default:
      part(head, GEO.box, hair, 0, 0.3, -0.02, 0.31, 0.08, 0.31);
  }
}

export function buildHero(look) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skin = std(look.skin), jacket = std(look.jacket), pants = std(look.pants), accent = std(look.accent), boots = std(0x17130f);

  const hips = new THREE.Group(); hips.position.y = 0.92; body.add(hips);
  const legL = new THREE.Group(); legL.position.set(-0.13, 0, 0); hips.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.13, 0, 0); hips.add(legR);
  for (const leg of [legL, legR]) {
    part(leg, GEO.box, pants, 0, -0.4, 0, 0.19, 0.8, 0.21);
    part(leg, GEO.box, boots, 0, -0.85, 0.05, 0.21, 0.15, 0.32);
    part(leg, GEO.box, accent, 0, -0.42, 0.11, 0.15, 0.13, 0.03);
  }
  const torso = new THREE.Group(); torso.position.y = 0.92; body.add(torso);
  part(torso, new RoundedBoxGeometry(1, 1, 1, 2, 0.12), jacket, 0, 0.3, 0, 0.5, 0.6, 0.29);
  part(torso, new RoundedBoxGeometry(1, 1, 1, 2, 0.1), accent, 0, 0.33, 0.01, 0.55, 0.42, 0.33);
  part(torso, GEO.box, std(0x16130f), 0, 0.03, 0, 0.52, 0.08, 0.3);
  part(torso, GEO.box, std(look.pack ?? 0x3b3326), 0, 0.33, -0.23, 0.38, 0.44, 0.17);
  part(torso, GEO.box, std(0x24201a), 0, 0.56, -0.22, 0.34, 0.1, 0.19);
  if (look.weapon === 'flamer') { // fuel tanks on back
    const tank = std(0xb33a12, { roughness: 0.45, metalness: 0.3 });
    part(torso, GEO.cyl, tank, -0.1, 0.36, -0.34, 0.14, 0.55, 0.14);
    part(torso, GEO.cyl, tank, 0.1, 0.36, -0.34, 0.14, 0.55, 0.14);
  }
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.02); torso.add(head);
  part(head, GEO.box, skin, 0, 0.02, 0, 0.13, 0.08, 0.13);
  part(head, new RoundedBoxGeometry(1, 1, 1, 2, 0.14), skin, 0, 0.17, 0.01, 0.28, 0.3, 0.28);
  buildHeadgear(head, look);

  const armR = new THREE.Group(); armR.position.set(0.31, 0.52, 0.02); torso.add(armR);
  const armL = new THREE.Group(); armL.position.set(-0.31, 0.52, 0.02); torso.add(armL);
  for (const arm of [armL, armR]) {
    part(arm, GEO.box, jacket, 0, -0.15, 0, 0.15, 0.32, 0.15);
    part(arm, GEO.box, accent, 0, -0.38, 0, 0.13, 0.2, 0.13);
    part(arm, GEO.box, skin, 0, -0.53, 0, 0.12, 0.11, 0.12);
  }
  armR.rotation.set(-1.25, 0, 0.12);
  armL.rotation.set(-1.32, 0.15, 0.42);

  const { gun, muzzle, lightPt } = buildGun(look.weapon, look);
  gun.position.set(0.1, 0.36, 0.3);
  torso.add(gun);

  // collect materials for hit flash (clones so the cache stays clean)
  const mats = [];
  root.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.material = o.material.clone(); mats.push(o.material);
    }
  });
  return { root, body, hips, legL, legR, torso, head, armL, armR, gun, muzzle, lightPt, mats };
}

// ---------------------------------------------------------------------------
// Zombie: one merged geometry, limbs animated in the vertex shader.
// Per-vertex aPart = (pivot.xyz, code) where code = part + 10*tone + 100*emissive.
// parts: 0 torso 1 head 2 armL 3 armR 4 legL 5 legR 6 belly 7 sac 8 spikes
// tones: 0 skin 1 shirt 2 pants 3 fixed (aCol only)
// ---------------------------------------------------------------------------
function zpart(list, geo, partId, pivot, tone, emis, colHex, matrix) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  if (matrix) g.applyMatrix4(matrix);
  const n = g.attributes.position.count;
  const aPart = new Float32Array(n * 4), aCol = new Float32Array(n * 3);
  const c = new THREE.Color(colHex);
  const code = partId + tone * 10 + emis * 100;
  for (let i = 0; i < n; i++) {
    aPart[i * 4] = pivot[0]; aPart[i * 4 + 1] = pivot[1]; aPart[i * 4 + 2] = pivot[2]; aPart[i * 4 + 3] = code;
    aCol[i * 3] = c.r; aCol[i * 3 + 1] = c.g; aCol[i * 3 + 2] = c.b;
  }
  g.setAttribute('aPart', new THREE.BufferAttribute(aPart, 4));
  g.setAttribute('aCol', new THREE.BufferAttribute(aCol, 3));
  list.push(g);
}

export function buildZombieGeometry() {
  const L = [];
  const lean = 0.22, hipY = 0.84;
  const rotAboutHip = (x, y, z) => { // rotate a point forward (about X) around the hip pivot
    const dy = y - hipY;
    return [x, hipY + dy * Math.cos(lean) - z * Math.sin(lean), dy * Math.sin(lean) + z * Math.cos(lean)];
  };
  const torsoM = (x, y, z, sx, sy, sz) => {
    const p = rotAboutHip(x, y, z);
    return mat4(p[0], p[1], p[2], lean, 0, 0, sx, sy, sz);
  };
  const W = 0xffffff;
  // legs + shoes
  for (const [id, sx] of [[4, -1], [5, 1]]) {
    const piv = [0.12 * sx, hipY, 0];
    zpart(L, GEO.box, id, piv, 2, 0, W, mat4(0.12 * sx, 0.44, 0, 0, 0, 0, 0.17, 0.8, 0.19));
    zpart(L, GEO.box, id, piv, 0, 0, 0xb0b0b0, mat4(0.12 * sx, 0.16, 0.0, 0, 0, 0, 0.175, 0.22, 0.195)); // torn pants: shin skin
    zpart(L, GEO.box, id, piv, 3, 0, 0x16120e, mat4(0.12 * sx, 0.05, 0.05, 0, 0, 0, 0.18, 0.1, 0.27));
  }
  // torso
  const rb = new RoundedBoxGeometry(1, 1, 1, 2, 0.1);
  zpart(L, rb, 0, [0, hipY, 0], 1, 0, W, torsoM(0, hipY + 0.32, 0, 0.5, 0.64, 0.29));
  zpart(L, GEO.box, 0, [0, hipY, 0], 2, 0, 0xcccccc, torsoM(0, hipY + 0.03, 0, 0.49, 0.1, 0.3));
  zpart(L, GEO.box, 0, [0, hipY, 0], 3, 0, 0x2e0404, torsoM(0.08, hipY + 0.36, 0.147, 0.2, 0.2, 0.01));
  zpart(L, GEO.box, 0, [0, hipY, 0], 0, 0, 0x9a8a7a, torsoM(-0.12, hipY + 0.22, 0.147, 0.12, 0.12, 0.01)); // ripped shirt hole
  // ribs on one side
  for (let i = 0; i < 3; i++) zpart(L, GEO.box, 0, [0, hipY, 0], 3, 0, 0xd8cfb4, torsoM(-0.13, hipY + 0.28 + i * 0.07, 0.15, 0.13, 0.025, 0.012));
  // head
  const neck = rotAboutHip(0, hipY + 0.64, 0);
  const headLean = 0.35;
  const hm = (x, y, z, sx, sy, sz) => {
    const c = Math.cos(headLean), s = Math.sin(headLean);
    return mat4(neck[0] + x, neck[1] + y * c - z * s, neck[2] + y * s + z * c, headLean, 0, 0, sx, sy, sz);
  };
  zpart(L, GEO.box, 1, neck, 0, 0, 0xcfcfcf, hm(0, 0.03, 0, 0.12, 0.1, 0.12));
  zpart(L, new RoundedBoxGeometry(1, 1, 1, 2, 0.13), 1, neck, 0, 0, W, hm(0, 0.19, 0.03, 0.3, 0.33, 0.3));
  zpart(L, GEO.box, 1, neck, 3, 1, 0x000000, hm(-0.07, 0.22, 0.18, 0.07, 0.045, 0.03));
  zpart(L, GEO.box, 1, neck, 3, 1, 0x000000, hm(0.07, 0.22, 0.18, 0.07, 0.045, 0.03));
  zpart(L, GEO.box, 1, neck, 3, 0, 0x150202, hm(0, 0.08, 0.18, 0.15, 0.06, 0.02));
  zpart(L, GEO.box, 1, neck, 3, 0, 0x1d1712, hm(0, 0.35, 0.0, 0.31, 0.07, 0.28));
  // arms (hanging pose, rotated in shader)
  for (const [id, sx] of [[2, -1], [3, 1]]) {
    const sh = rotAboutHip(0.31 * sx, hipY + 0.56, 0);
    zpart(L, GEO.box, id, sh, 1, 0, W, mat4(sh[0], sh[1] - 0.15, sh[2], 0, 0, 0, 0.15, 0.31, 0.15));
    zpart(L, GEO.box, id, sh, 0, 0, W, mat4(sh[0], sh[1] - 0.44, sh[2], 0, 0, 0, 0.12, 0.3, 0.12));
    zpart(L, GEO.box, id, sh, 0, 0, 0xb5b5b5, mat4(sh[0], sh[1] - 0.63, sh[2], 0, 0, 0, 0.13, 0.11, 0.14));
  }
  // bloater belly + glowing pustules
  const bc = [0, 1.02, 0.17];
  zpart(L, GEO.sph, 6, bc, 0, 0, 0xd8d0b8, mat4(bc[0], bc[1], bc[2], 0, 0, 0, 0.7, 0.66, 0.6));
  for (const [x, y, z, r] of [[0.15, 1.12, 0.42, 0.08], [-0.18, 0.95, 0.4, 0.07], [0.05, 0.86, 0.44, 0.06], [-0.05, 1.26, 0.36, 0.06], [0.25, 0.92, 0.3, 0.05]])
    zpart(L, GEO.sphLo, 6, bc, 3, 1, 0x000000, mat4(x, y, z, 0, 0, 0, r * 2));
  // spitter sac (glows)
  const sc = [0.1, 1.42, 0.14];
  zpart(L, GEO.sph, 7, sc, 3, 1, 0x103010, mat4(sc[0], sc[1], sc[2], 0, 0, 0, 0.34, 0.3, 0.3));
  zpart(L, GEO.sphLo, 7, sc, 3, 1, 0x103010, mat4(-0.12, 1.4, 0.1, 0, 0, 0, 0.22));
  // spikes (brutes / elites)
  const kc = [0, 1.3, 0];
  for (const [x, y, z, rx, rz] of [[-0.2, 1.45, -0.1, -0.6, 0.5], [0.2, 1.45, -0.1, -0.6, -0.5], [0, 1.35, -0.2, -1.0, 0], [0, 1.15, -0.2, -1.2, 0]])
    zpart(L, GEO.cone, 8, kc, 3, 0, 0xcbbf9c, mat4(x, y, z, rx, 0, rz, 0.12, 0.34, 0.12));

  const g = mergeGeometries(L, false);
  L.forEach((x) => x.dispose());
  g.computeBoundingSphere();
  return g;
}

const Z_COMMON = /* glsl */`
attribute vec4 aPart;
attribute vec4 iAnim;
attribute vec4 iFeat;
mat3 zRotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 zRotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
float zPartId(){ return mod(aPart.w, 10.0); }
mat3 zRot(){
  float p = zPartId();
  if (p < 0.5) return mat3(1.0);
  if (p < 1.5) return zRotZ(iAnim.w);
  if (p < 2.5) return zRotX(iAnim.y);
  if (p < 3.5) return zRotX(iAnim.z);
  if (p < 4.5) return zRotX(iAnim.x);
  if (p < 5.5) return zRotX(-iAnim.x);
  return mat3(1.0);
}
float zScale(){
  float p = zPartId();
  if (p < 5.5) return 1.0;
  if (p < 6.5) return iFeat.x;
  if (p < 7.5) return iFeat.y;
  return iFeat.z;
}
`;
const Z_COLOR = /* glsl */`
attribute vec3 aCol;
attribute vec3 iColors;
attribute vec4 iFx;
varying vec3 vZCol;
varying vec3 vZEmis;
vec3 zUnpack(float f){ vec3 c = vec3(floor(f/65536.0), mod(floor(f/256.0),256.0), mod(f,256.0)) / 255.0; return pow(c, vec3(2.2)); }
`;

export function makeZombieMaterials() {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + Z_COMMON + Z_COLOR)
      .replace('#include <beginnormal_vertex>', 'mat3 zR = zRot();\nvec3 objectNormal = zR * normal;')
      .replace('#include <begin_vertex>', `vec3 transformed = zR * ((position - aPart.xyz) * zScale()) + aPart.xyz;
        float zTone = floor(mod(aPart.w, 100.0) / 10.0);
        vec3 zTc = zTone < 0.5 ? zUnpack(iColors.x) : (zTone < 1.5 ? zUnpack(iColors.y) : (zTone < 2.5 ? zUnpack(iColors.z) : vec3(1.0)));
        vZCol = aCol * zTc;
        float zE = floor(aPart.w / 100.0);
        vZEmis = zE * zUnpack(iFeat.w) * 5.0 * (0.6 + 0.4 * iFx.w) + iFx.x * vec3(1.0, 0.95, 0.9) + iFx.y * vec3(0.95, 0.28, 0.04) + iFx.z * vec3(0.04, 0.14, 0.36);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vZCol;\nvarying vec3 vZEmis;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vZCol;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // sickly rim light so the horde reads against the dark street
        float zRim = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2);
        totalEmissiveRadiance += vZEmis + zRim * (vec3(0.05, 0.08, 0.06) + vZCol * 0.55);`);
  };
  mat.customProgramCacheKey = () => 'zombie-body-v2';

  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + Z_COMMON)
      .replace('#include <begin_vertex>', 'vec3 transformed = zRot() * ((position - aPart.xyz) * zScale()) + aPart.xyz;');
  };
  depth.customProgramCacheKey = () => 'zombie-depth-v1';
  return { mat, depth };
}

// ---------------------------------------------------------------------------
// Boss: the Abomination (a normal scene graph, animated in JS).
// ---------------------------------------------------------------------------
export function buildBoss(tint = 0x4b5442) {
  const root = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: tint });
  const flesh = new THREE.MeshLambertMaterial({ color: 0x6a1c1c });
  const bone = new THREE.MeshLambertMaterial({ color: 0xd2c6a4 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1714 });
  const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.08, 0.02).multiplyScalar(8) });
  const pus = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1, 0.1).multiplyScalar(4.5) });
  const mk = (p, geo, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => part(p, geo, m, x, y, z, sx, sy, sz, rx, ry, rz);

  const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 1.3; body.add(hips);
  const legL = new THREE.Group(); legL.position.set(-0.45, 0, 0); hips.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.45, 0, 0); hips.add(legR);
  for (const lg of [legL, legR]) {
    mk(lg, new RoundedBoxGeometry(1, 1, 1, 2, 0.2), skin, 0, -0.62, 0, 0.5, 1.3, 0.55);
    mk(lg, GEO.box, dark, 0, -1.22, 0.12, 0.55, 0.18, 0.75);
  }
  const torso = new THREE.Group(); torso.position.y = 1.3; torso.rotation.x = 0.45; body.add(torso);
  mk(torso, new RoundedBoxGeometry(1, 1, 1, 3, 0.3), skin, 0, 0.9, 0, 1.75, 1.7, 1.2);
  mk(torso, GEO.sph, flesh, 0.3, 0.7, 0.45, 0.9, 0.9, 0.6);
  mk(torso, GEO.sph, skin, 0, 0.3, 0.3, 1.5, 0.9, 1.0);
  for (let i = 0; i < 5; i++) mk(torso, GEO.cone, bone, -0.55 + i * 0.27, 1.65 - Math.abs(i - 2) * 0.08, -0.35, 0.18, 0.7, 0.18, -0.7);
  for (let i = 0; i < 4; i++) mk(torso, GEO.box, bone, -0.35, 0.65 + i * 0.16, 0.58, 0.5, 0.05, 0.05);
  for (const [x, y, z, r] of [[0.55, 1.2, 0.55, 0.16], [-0.6, 0.5, 0.5, 0.13], [0.2, 0.25, 0.75, 0.12], [-0.2, 1.45, 0.4, 0.1], [0.7, 0.5, 0.2, 0.12]])
    mk(torso, GEO.sphLo, pus, x, y, z, r * 2, r * 2, r * 2);
  const head = new THREE.Group(); head.position.set(0, 1.55, 0.55); torso.add(head);
  mk(head, new RoundedBoxGeometry(1, 1, 1, 2, 0.15), skin, 0, 0.1, 0.15, 0.6, 0.55, 0.6);
  mk(head, GEO.box, dark, 0, -0.08, 0.44, 0.42, 0.14, 0.05);
  for (let i = 0; i < 5; i++) mk(head, GEO.cone, bone, -0.16 + i * 0.08, -0.03, 0.46, 0.04, 0.09, 0.04, Math.PI);
  for (const [x, y] of [[-0.15, 0.2], [0.15, 0.2], [-0.07, 0.3], [0.07, 0.3]]) mk(head, GEO.sphLo, eye, x, y, 0.45, 0.08, 0.06, 0.04);
  // big club arm (right) and smaller left arm
  const armR = new THREE.Group(); armR.position.set(1.0, 1.4, 0.1); torso.add(armR);
  mk(armR, new RoundedBoxGeometry(1, 1, 1, 2, 0.2), skin, 0, -0.55, 0, 0.6, 1.2, 0.6);
  mk(armR, new RoundedBoxGeometry(1, 1, 1, 2, 0.25), flesh, 0, -1.5, 0.05, 0.95, 1.1, 0.9);
  for (let i = 0; i < 4; i++) mk(armR, GEO.cone, bone, (i % 2 ? 0.35 : -0.35), -1.4 - (i >> 1) * 0.4, 0.2, 0.15, 0.5, 0.15, 0, 0, (i % 2 ? -1.2 : 1.2));
  const armL = new THREE.Group(); armL.position.set(-0.95, 1.35, 0.1); torso.add(armL);
  mk(armL, new RoundedBoxGeometry(1, 1, 1, 2, 0.15), skin, 0, -0.5, 0, 0.4, 1.0, 0.4);
  mk(armL, GEO.box, skin, 0, -1.1, 0.05, 0.36, 0.3, 0.4);
  for (let i = 0; i < 3; i++) mk(armL, GEO.cone, bone, -0.1 + i * 0.1, -1.32, 0.12, 0.05, 0.2, 0.05, Math.PI);
  const mats = [skin, flesh];
  return { root, body, hips, legL, legR, torso, head, armL, armR, mats };
}

// ---------------------------------------------------------------------------
// Small dynamic models
// ---------------------------------------------------------------------------
export function buildDrone() {
  const g = new THREE.Group();
  const dark = std(0x1d2124, { metalness: 0.6, roughness: 0.4 });
  part(g, GEO.box, dark, 0, 0, 0, 0.36, 0.1, 0.36);
  part(g, GEO.box, dark, 0, 0, 0, 0.7, 0.04, 0.06, 0, Math.PI / 4);
  part(g, GEO.box, dark, 0, 0, 0, 0.7, 0.04, 0.06, 0, -Math.PI / 4);
  const rotorMat = new THREE.MeshBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.35 });
  const rotors = [];
  for (const [x, z] of [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) {
    const r = part(g, GEO.cyl, rotorMat, x, 0.06, z, 0.26, 0.01, 0.26); r.castShadow = false; rotors.push(r);
  }
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1, 0.6).multiplyScalar(5) });
  part(g, GEO.sph, led, 0, -0.04, 0.17, 0.07, 0.07, 0.07);
  return { root: g, rotors, led };
}

export function buildTurret() {
  const g = new THREE.Group();
  const metal = std(0x2c3236, { metalness: 0.6, roughness: 0.4 });
  const olive = std(0x4a5530);
  for (let i = 0; i < 3; i++) part(g, GEO.box, metal, Math.sin(i * 2.1) * 0.35, 0.25, Math.cos(i * 2.1) * 0.35, 0.06, 0.6, 0.06, Math.cos(i * 2.1) * 0.5, 0, -Math.sin(i * 2.1) * 0.5);
  const head = new THREE.Group(); head.position.y = 0.62; g.add(head);
  part(head, GEO.box, olive, 0, 0, 0, 0.42, 0.3, 0.5);
  part(head, GEO.cyl, metal, 0.08, 0.02, 0.45, 0.05, 0.55, 0.05, Math.PI / 2);
  part(head, GEO.cyl, metal, -0.08, 0.02, 0.45, 0.05, 0.55, 0.05, Math.PI / 2);
  part(head, GEO.box, metal, 0, -0.05, -0.32, 0.3, 0.25, 0.2);
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.2, 0.1).multiplyScalar(5) });
  part(head, GEO.sph, led, 0, 0.17, 0.12, 0.06, 0.06, 0.06);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, 0.75); head.add(muzzle);
  return { root: g, head, muzzle };
}

export function buildCrate() {
  const g = new THREE.Group();
  const olive = std(0x3f4a2a, { roughness: 0.7 });
  const band = std(0x1c1f17);
  part(g, GEO.box, olive, 0, 0.4, 0, 1.0, 0.8, 0.8);
  part(g, GEO.box, band, 0, 0.4, 0, 1.03, 0.12, 0.83);
  part(g, GEO.box, band, 0.3, 0.4, 0, 0.1, 0.83, 0.83);
  part(g, GEO.box, band, -0.3, 0.4, 0, 0.1, 0.83, 0.83);
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.2).multiplyScalar(4) });
  part(g, GEO.box, glow, 0, 0.82, 0, 0.5, 0.04, 0.12);
  return g;
}

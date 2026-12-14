// Visual effects: GPU billboard particles, ground decals, tracers, lightning
// ribbons, shockwave rings, telegraphs, light flashes and the 2D overlay
// (damage numbers, health bars, off-screen arrows).
import * as THREE from 'three';
import { G } from './state.js';
import { makeGlowTexture, makeSmokeTexture, makeDropTexture, makeDecalAtlas, makeTracerTexture, makeRingTexture, makeDiscTexture } from './textures.js';
import { rand, TAU, clamp } from './util.js';

const PVERT = /* glsl */`
attribute vec3 iPos; attribute vec4 iCol; attribute vec2 iSR;
varying vec2 vUv; varying vec4 vCol;
void main(){
  vUv = uv; vCol = iCol;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  float c = cos(iSR.y), s = sin(iSR.y);
  vec2 p = position.xy * iSR.x;
  mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  gl_Position = projectionMatrix * mv;
}`;
const PFRAG = /* glsl */`
uniform sampler2D map;
varying vec2 vUv; varying vec4 vCol;
void main(){
  vec4 t = texture2D(map, vUv);
  gl_FragColor = vec4(vCol.rgb * t.rgb, vCol.a * t.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

class Particles {
  constructor(scene, max, map, blending, order = 10) {
    this.max = max; this.n = 0;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aSR = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iCol', this.aCol); g.setAttribute('iSR', this.aSR);
    g.instanceCount = 0;
    this.geo = g;
    const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, blending });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
    scene.add(this.mesh);
    const F = (k) => new Float32Array(max * k);
    this.p = F(3); this.v = F(3); this.life = F(1); this.maxLife = F(1); this.size = F(2); this.col = F(4);
    this.a = F(2); this.phys = F(2); this.rot = F(2); this.flags = new Uint8Array(max);
  }
  // flags: 1 = stick to ground (leave blood decal sometimes), 2 = stretch with velocity (unused), 4 = no fade-in
  spawn(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a0, a1, grav = 0, drag = 0, spin = 0, flags = 0) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.life[i] = life; this.maxLife[i] = life; this.size[i * 2] = s0; this.size[i * 2 + 1] = s1;
    this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b;
    this.a[i * 2] = a0; this.a[i * 2 + 1] = a1; this.phys[i * 2] = grav; this.phys[i * 2 + 1] = drag;
    this.rot[i * 2] = Math.random() * TAU; this.rot[i * 2 + 1] = spin; this.flags[i] = flags;
  }
  kill(i) {
    const j = --this.n;
    if (i === j) return;
    const cp = (arr, k) => { for (let q = 0; q < k; q++) arr[i * k + q] = arr[j * k + q]; };
    cp(this.p, 3); cp(this.v, 3); cp(this.life, 1); cp(this.maxLife, 1); cp(this.size, 2); cp(this.col, 4);
    cp(this.a, 2); cp(this.phys, 2); cp(this.rot, 2); this.flags[i] = this.flags[j];
  }
  update(dt, onGround) {
    const P = this.aPos.array, C = this.aCol.array, S = this.aSR.array;
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.kill(i); i--; continue; }
      const drag = Math.max(0, 1 - this.phys[i * 2 + 1] * dt);
      this.v[i * 3] *= drag; this.v[i * 3 + 2] *= drag; this.v[i * 3 + 1] = this.v[i * 3 + 1] * drag - this.phys[i * 2] * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      if (this.p[i * 3 + 1] < 0.03 && this.phys[i * 2] > 0) {
        this.p[i * 3 + 1] = 0.03; this.v[i * 3] = this.v[i * 3 + 1] = this.v[i * 3 + 2] = 0;
        if (this.flags[i] & 1) { this.flags[i] = 0; if (onGround) onGround(this, i); }
      }
      this.rot[i * 2] += this.rot[i * 2 + 1] * dt;
    }
    for (let i = 0; i < this.n; i++) {
      const t = 1 - this.life[i] / this.maxLife[i];
      P[i * 3] = this.p[i * 3]; P[i * 3 + 1] = this.p[i * 3 + 1]; P[i * 3 + 2] = this.p[i * 3 + 2];
      const fadeIn = t < 0.08 ? t / 0.08 : 1;
      C[i * 4] = this.col[i * 4]; C[i * 4 + 1] = this.col[i * 4 + 1]; C[i * 4 + 2] = this.col[i * 4 + 2];
      C[i * 4 + 3] = (this.a[i * 2] + (this.a[i * 2 + 1] - this.a[i * 2]) * t) * fadeIn;
      S[i * 2] = this.size[i * 2] + (this.size[i * 2 + 1] - this.size[i * 2]) * t; S[i * 2 + 1] = this.rot[i * 2];
    }
    this.geo.instanceCount = this.n;
    for (const a of [this.aPos, this.aCol, this.aSR]) {
      a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true;
    }
  }
  clear() { this.n = 0; this.geo.instanceCount = 0; }
}

// Flat ground decals (blood, scorch). Ring buffer, slow fade.
class Decals {
  constructor(scene, max, atlas) {
    this.max = max; this.i = 0; this.count = 0;
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    this.uv = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iUV', this.uv); geo.setAttribute('iCol', this.col);
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas } },
      vertexShader: /* glsl */`
        attribute vec2 iUV; attribute vec4 iCol; varying vec2 vUv; varying vec4 vCol;
        void main(){ vUv = uv * 0.5 + iUV; vCol = iCol; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
        void main(){ float a = texture2D(map, vUv).a * vCol.a; gl_FragColor = vec4(vCol.rgb, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.mesh = new THREE.InstancedMesh(geo, m, max);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.count = 0;
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max); this.alpha = new Float32Array(max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
  }
  add(x, z, size, type, r, g, b, alpha = 0.9, life = 40) {
    const i = this.i; this.i = (this.i + 1) % this.max; this.count = Math.min(this.max, this.count + 1);
    this._q.setFromAxisAngle(this._up, Math.random() * TAU);
    this._m.compose(this._p.set(x, 0.02 + (i % 7) * 0.001, z), this._q, this._s.set(size, 1, size));
    this.mesh.setMatrixAt(i, this._m); this.mesh.instanceMatrix.needsUpdate = true;
    this.uv.setXY(i, (type % 2) * 0.5, type < 2 ? 0.5 : 0); this.uv.needsUpdate = true;
    this.col.setXYZW(i, r, g, b, alpha);
    this.life[i] = life; this.maxLife[i] = life; this.alpha[i] = alpha;
    this.mesh.count = this.count;
  }
  update(dt) {
    const C = this.col.array;
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) { C[i * 4 + 3] = 0; continue; }
      this.life[i] -= dt;
      const f = clamp(this.life[i] / (this.maxLife[i] * 0.35), 0, 1);
      C[i * 4 + 3] = this.alpha[i] * f;
    }
    this.col.needsUpdate = true;
  }
  clear() { this.count = 0; this.i = 0; this.mesh.count = 0; this.life.fill(0); }
}

export function createFX(scene) {
  const glow = makeGlowTexture(64), smoke = makeSmokeTexture(128), drop = makeDropTexture(32);
  const add = new Particles(scene, 2600, glow, THREE.AdditiveBlending, 12);
  const smk = new Particles(scene, 900, smoke, THREE.NormalBlending, 11);
  const drp = new Particles(scene, 1400, drop, THREE.NormalBlending, 10);
  const decals = new Decals(scene, 240, makeDecalAtlas(512));

  // tracers
  const trGeo = new THREE.PlaneGeometry(1, 1); trGeo.rotateX(-Math.PI / 2);
  const trMat = new THREE.MeshBasicMaterial({ map: makeTracerTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const tracers = new THREE.InstancedMesh(trGeo, trMat, 500);
  tracers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tracers.setColorAt(0, new THREE.Color(1, 1, 1));
  tracers.instanceColor.setUsage(THREE.DynamicDrawUsage);
  tracers.frustumCulled = false; tracers.count = 0; tracers.renderOrder = 13;
  scene.add(tracers);

  // lightning ribbons
  const BOLT_V = 6000;
  const boltGeo = new THREE.BufferGeometry();
  const bPos = new Float32Array(BOLT_V * 3), bCol = new Float32Array(BOLT_V * 3);
  boltGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3).setUsage(THREE.DynamicDrawUsage));
  boltGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3).setUsage(THREE.DynamicDrawUsage));
  boltGeo.setDrawRange(0, 0);
  const boltMesh = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  boltMesh.frustumCulled = false; boltMesh.renderOrder = 14;
  scene.add(boltMesh);
  const bolts = [];

  // rings + telegraphs
  const flatGeo = new THREE.PlaneGeometry(1, 1); flatGeo.rotateX(-Math.PI / 2);
  const ringTex = makeRingTexture(256), discTex = makeDiscTexture(256, 0.0);
  const rings = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.visible = false; m.renderOrder = 6; scene.add(m); rings.push({ m, t: 0, life: 0, r0: 0, r1: 0, y: 0.1 });
  }
  // charge lanes (long red strips on the ground)
  const laneCv = document.createElement('canvas'); laneCv.width = 256; laneCv.height = 32;
  { const g = laneCv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(0, 4, 256, 24);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, 2, 256, 3); g.fillRect(0, 27, 256, 3);
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4;
    for (let x = 14; x < 250; x += 34) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 12, 16); g.lineTo(x, 24); g.stroke(); } }
  const laneTex = new THREE.CanvasTexture(laneCv);
  const laneMat = new THREE.MeshBasicMaterial({ map: laneTex, color: 0xff2a10, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const lanes = [];
  for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(flatGeo, laneMat.clone()); m.visible = false; m.renderOrder = 6; scene.add(m); lanes.push({ m, t: 0, dur: 0, active: false }); }
  const teles = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false, color: 0xff2010, blending: THREE.AdditiveBlending, fog: false }));
    const edge = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, color: 0xff3020, blending: THREE.AdditiveBlending, fog: false }));
    m.visible = edge.visible = false; m.renderOrder = edge.renderOrder = 6; scene.add(m, edge);
    teles.push({ m, edge, t: 0, dur: 0, active: false });
  }

  // dynamic lights (count fixed so shaders never recompile)
  const muzzleLight = new THREE.PointLight(0xffb060, 0, 9, 1.6);
  const boomLight = new THREE.PointLight(0xff7a30, 0, 16, 1.5);
  scene.add(muzzleLight, boomLight);
  let muzzleT = 0, boomT = 0, boomI = 0;

  // overlay canvas (numbers, bars, arrows)
  const cv = document.getElementById('overlay');
  const ctx = cv.getContext('2d');
  let cw = 0, ch = 0, cdpr = 1;
  const nums = [];
  const bars = [];
  const arrows = [];
  const marks = [];
  const V = new THREE.Vector3();

  const fx = {
    add, smk, drp, decals,
    resize(w, h) {
      cdpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = w; ch = h; cv.width = Math.round(w * cdpr); cv.height = Math.round(h * cdpr);
    },
    clear() {
      add.clear(); smk.clear(); drp.clear(); decals.clear(); nums.length = 0; bolts.length = 0;
      for (const r of rings) { r.m.visible = false; r.life = 0; }
      for (const t of teles) { t.active = false; t.m.visible = t.edge.visible = false; }
      for (const l of lanes) fx.endLane(l);
      tracers.count = 0;
    },

    // ---------- emitters ----------
    blood(x, y, z, dx, dz, n = 8, scale = 1) {
      n = Math.ceil(n * G.q.parts);
      for (let i = 0; i < n; i++) {
        const a = Math.atan2(dz, dx) + rand(-0.9, 0.9), sp = rand(1.5, 5.5) * scale;
        const red = rand(0.25, 0.45);
        drp.spawn(x, y, z, Math.cos(a) * sp, rand(1, 4.5), Math.sin(a) * sp, rand(0.4, 0.8), rand(0.07, 0.16) * scale, 0.05, red, 0.01, 0.01, 1, 0.9, 14, 0.5, 0, 1);
      }
      smk.spawn(x, y, z, dx * 0.8, 0.4, dz * 0.8, 0.5, 0.3 * scale, 1.1 * scale, 0.35, 0.02, 0.02, 0.55, 0, 0, 2);
    },
    gore(x, z, scale = 1, col = [0.3, 0.02, 0.02]) {
      const n = Math.ceil(14 * G.q.parts * scale);
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), sp = rand(1, 6);
        drp.spawn(x, rand(0.6, 1.4), z, Math.cos(a) * sp, rand(2, 6), Math.sin(a) * sp, rand(0.5, 1.0), rand(0.08, 0.2) * scale, 0.06, col[0], col[1], col[2], 1, 0.9, 16, 0.4, 0, 1);
      }
      decals.add(x + rand(-0.3, 0.3), z + rand(-0.3, 0.3), rand(1.4, 2.4) * scale, (Math.random() * 3) | 0, col[0] * 0.5, col[1], col[2], 0.85, 45);
    },
    sparks(x, y, z, n, r = 4, g = 2.5, b = 1, speed = 6) {
      n = Math.ceil(n * G.q.parts);
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), sp = rand(0.3, 1) * speed;
        add.spawn(x, y, z, Math.cos(a) * sp, rand(0.5, 4), Math.sin(a) * sp, rand(0.15, 0.4), rand(0.08, 0.16), 0.02, r, g, b, 1, 0, 9, 1.5);
      }
    },
    muzzle(x, y, z, dx, dz, r = 4, g = 2.6, b = 1.2, size = 1) {
      add.spawn(x, y, z, 0, 0, 0, 0.05, 0.75 * size, 1.0 * size, r, g, b, 1, 0, 0, 0);
      add.spawn(x + dx * 0.25, y, z + dz * 0.25, dx * 3, 0, dz * 3, 0.06, 0.5 * size, 0.2, r, g * 0.8, b * 0.6, 1, 0, 0, 0);
      smk.spawn(x + dx * 0.3, y, z + dz * 0.3, dx * 1.2 + rand(-0.3, 0.3), 0.6, dz * 1.2 + rand(-0.3, 0.3), 0.6, 0.25 * size, 0.9 * size, 0.5, 0.5, 0.52, 0.18, 0, 0, 1);
      muzzleLight.position.set(x, y + 0.3, z); muzzleLight.color.setRGB(Math.min(1, r / 4), Math.min(1, g / 4), Math.min(1, b / 4));
      muzzleT = 0.05;
    },
    shell(x, y, z, side) { // ejected casing
      if (Math.random() > G.q.parts) return;
      drp.spawn(x, y, z, side.x * rand(1.5, 2.5), rand(2, 3), side.z * rand(1.5, 2.5), 0.7, 0.06, 0.06, 1.0, 0.7, 0.25, 1, 1, 14, 0.5, 18, 0);
    },
    fire(x, y, z, scale = 1) {
      add.spawn(x + rand(-0.15, 0.15) * scale, y, z + rand(-0.15, 0.15) * scale, rand(-0.2, 0.2), rand(1.2, 2.4) * scale, rand(-0.2, 0.2), rand(0.35, 0.7), rand(0.35, 0.6) * scale, 0.1, 4, rand(1.1, 1.8), 0.25, 0.9, 0, -1.5, 0.5, rand(-2, 2));
      if (Math.random() < 0.25) smk.spawn(x, y + 0.8 * scale, z, rand(-0.2, 0.2), rand(0.8, 1.5), rand(-0.2, 0.2), rand(1, 2), 0.4 * scale, 1.6 * scale, 0.05, 0.05, 0.05, 0.4, 0, 0, 0.3, rand(-1, 1));
      if (Math.random() < 0.08) add.spawn(x, y + 0.5, z, rand(-0.6, 0.6), rand(1.5, 3), rand(-0.6, 0.6), rand(0.8, 1.6), 0.07, 0.03, 4, 1.5, 0.3, 1, 0, -0.5, 0.2);
    },
    explosion(x, z, radius = 3, col = [4, 1.6, 0.4], heavy = 1) {
      const p = G.q.parts;
      add.spawn(x, 0.8, z, 0, 0, 0, 0.12, radius * 1.2, radius * 2.6, col[0] * 1.5, col[1] * 1.5, col[2] * 1.5, 1, 0, 0, 0);
      const n = Math.ceil(24 * p * heavy);
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), sp = rand(0.4, 1) * radius * 2.4;
        add.spawn(x, rand(0.3, 1.2), z, Math.cos(a) * sp, rand(0.5, 4), Math.sin(a) * sp, rand(0.25, 0.55), rand(0.6, 1.2) * radius * 0.45, 0.1, col[0], col[1], col[2], 1, 0, -1, 3);
      }
      for (let i = 0; i < Math.ceil(14 * p * heavy); i++) {
        const a = rand(0, TAU), sp = rand(0.3, 1) * radius * 1.1;
        smk.spawn(x, rand(0.4, 1.4), z, Math.cos(a) * sp, rand(0.6, 2.2), Math.sin(a) * sp, rand(1.2, 2.4), radius * 0.4, radius * 1.3, 0.06, 0.055, 0.05, 0.75, 0, -0.2, 1.2, rand(-1, 1));
      }
      fx.sparks(x, 0.6, z, 18 * heavy, 5, 3, 1.2, radius * 4);
      for (let i = 0; i < Math.ceil(8 * p * heavy); i++) {
        const a = rand(0, TAU), sp = rand(2, 8);
        drp.spawn(x, 0.6, z, Math.cos(a) * sp, rand(3, 8), Math.sin(a) * sp, rand(0.6, 1.2), rand(0.08, 0.15), 0.08, 0.08, 0.07, 0.06, 1, 1, 18, 0.2);
      }
      decals.add(x, z, radius * 1.6, 3, 0.02, 0.02, 0.02, 0.9, 30);
      fx.ring(x, z, 0.3, radius * 1.25, 0.35, col[0] * 0.6, col[1] * 0.6, col[2] * 0.6);
      boomLight.position.set(x, 2.2, z); boomLight.color.setRGB(1, 0.5 + col[1] * 0.08, 0.25); boomI = 60 * Math.min(1.6, radius / 3); boomT = 0.35;
      fx.shake(0.25 * Math.min(1.5, radius / 3) * heavy);
    },
    acid(x, z, r) {
      for (let i = 0; i < 10 * G.q.parts; i++) {
        const a = rand(0, TAU), d = rand(0, r);
        add.spawn(x + Math.cos(a) * d, 0.15, z + Math.sin(a) * d, 0, rand(0.3, 1), 0, rand(0.4, 0.8), rand(0.2, 0.45), 0.05, 0.5, 2.6, 0.3, 0.7, 0, -0.5, 0.5);
      }
    },
    dirt(x, z, n = 10) {
      for (let i = 0; i < n * G.q.parts; i++) {
        const a = rand(0, TAU), sp = rand(0.5, 2.5);
        drp.spawn(x, 0.1, z, Math.cos(a) * sp, rand(1.5, 4), Math.sin(a) * sp, rand(0.4, 0.8), rand(0.06, 0.14), 0.05, 0.09, 0.07, 0.05, 1, 1, 14, 0.5);
      }
      smk.spawn(x, 0.3, z, 0, 0.4, 0, 1.0, 0.6, 1.6, 0.09, 0.08, 0.06, 0.5, 0, 0, 0.5);
    },
    heal(x, z) {
      for (let i = 0; i < 16; i++) {
        const a = rand(0, TAU), d = rand(0.2, 0.8);
        add.spawn(x + Math.cos(a) * d, rand(0.2, 1.4), z + Math.sin(a) * d, 0, rand(1.5, 3), 0, rand(0.5, 0.9), 0.18, 0.05, 0.4, 3, 0.8, 1, 0, 0, 0.5);
      }
    },

    tracerList: [],
    tracer(x, y, z, dx, dz, len, width, r, g, b) { this.tracerList.push(x, y, z, dx, dz, len, width, r, g, b); },

    bolt(pts, width = 0.14, r = 1.5, g = 3.5, b = 6, life = 0.14) { bolts.push({ pts, width, r, g, b, life, max: life }); },
    // jagged bolt between two points
    zap(x0, y0, z0, x1, y1, z1, width = 0.14, col = [1.5, 3.5, 6], life = 0.14) {
      const segs = Math.max(3, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7));
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, j = i === 0 || i === segs ? 0 : 0.35;
        pts.push(x0 + (x1 - x0) * t + rand(-j, j), y0 + (y1 - y0) * t + rand(-j, j) * 0.5, z0 + (z1 - z0) * t + rand(-j, j));
      }
      fx.bolt(pts, width, col[0], col[1], col[2], life);
      add.spawn(x1, y1, z1, 0, 0, 0, life, 0.9, 1.4, col[0], col[1], col[2], 0.9, 0, 0, 0);
    },
    // lin: expand at a constant speed and stay bright (shockwaves the survivor has to dodge)
    ring(x, z, r0, r1, life, r = 3, g = 2, b = 1, y = 0.12, lin = false) {
      const ring = rings.find((q) => q.life <= 0) || rings[0];
      ring.t = 0; ring.life = life; ring.r0 = r0; ring.r1 = r1; ring.y = y; ring.lin = lin;
      ring.m.position.set(x, y, z); ring.m.material.color.setRGB(r, g, b); ring.m.visible = true;
    },
    telegraph(x, z, r, dur, color = 0xff2010) {
      const t = teles.find((q) => !q.active) || teles[0];
      t.active = true; t.t = 0; t.dur = dur; t.r = r;
      t.m.position.set(x, 0.06, z); t.edge.position.set(x, 0.07, z);
      t.m.material.color.setHex(color); t.edge.material.color.setHex(color);
      t.m.visible = t.edge.visible = true;
      return t;
    },
    endTelegraph(t) { if (t) { t.active = false; t.m.visible = t.edge.visible = false; } },
    lane(x, z, dx, dz, len, width, dur) {
      const l = lanes.find((q) => !q.active) || lanes[0];
      l.active = true; l.t = 0; l.dur = dur;
      l.m.position.set(x + dx * len * 0.5, 0.07, z + dz * len * 0.5);
      l.m.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
      l.m.scale.set(len, 1, width); l.m.visible = true;
      return l;
    },
    endLane(l) { if (l) { l.active = false; l.m.visible = false; } },
    shake(a) { G.cam.shake = Math.min(1.2, G.cam.shake + a); },

    number(x, y, z, val, color = '#ffffff', crit = false) {
      if (!G.settings.nums) return;
      if (nums.length > 70) nums.shift();
      nums.push({ x, y, z, txt: String(Math.round(val)), color, crit, t: 0, life: crit ? 0.9 : 0.65, ox: rand(-12, 12) });
    },
    text(x, y, z, txt, color = '#fff', size = 22, life = 1.2) {
      if (nums.length > 70) nums.shift();
      nums.push({ x, y, z, txt, color, crit: false, size, t: 0, life, ox: 0 });
    },
    // oy: offset in screen pixels, for stacking bars
    bar(x, y, z, frac, w, color, back = 'rgba(0,0,0,.65)', oy = 0) { bars.push(x, y, z, frac, w, color, back, oy); },
    arrow(x, z, color) { arrows.push(x, z, color); },
    // a bobbing pointer over something worth hunting (Bounty Board)
    marker(x, y, z, color) { marks.push(x, y, z, color); },

    update(dt) {
      const groundBlood = (sys, i) => {
        if (Math.random() < 0.18) decals.add(sys.p[i * 3], sys.p[i * 3 + 2], rand(0.25, 0.6), (Math.random() * 3) | 0, sys.col[i * 4] * 0.6, 0.01, 0.01, 0.8, 25);
      };
      add.update(dt); smk.update(dt); drp.update(dt, groundBlood); decals.update(dt);
      // tracers
      const L = fx.tracerList, n = Math.min(500, L.length / 10);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const o = i * 10;
        q.setFromAxisAngle(up, -Math.atan2(L[o + 4], L[o + 3]));
        p.set(L[o] - L[o + 3] * L[o + 5] * 0.5, L[o + 1], L[o + 2] - L[o + 4] * L[o + 5] * 0.5);
        m.compose(p, q, s.set(L[o + 5], 1, L[o + 6]));
        tracers.setMatrixAt(i, m); tracers.setColorAt(i, c.setRGB(L[o + 7], L[o + 8], L[o + 9]));
      }
      tracers.count = n; tracers.instanceMatrix.needsUpdate = true; if (tracers.instanceColor) tracers.instanceColor.needsUpdate = true;
      L.length = 0;
      // bolts
      let v = 0;
      for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= dt; if (bolts[i].life <= 0) bolts.splice(i, 1); }
      for (const bo of bolts) {
        const k = bo.life / bo.max, pts = bo.pts, w = bo.width * (0.6 + 0.4 * k);
        for (let i = 0; i + 5 < pts.length && v + 6 <= BOLT_V; i += 3) {
          const ax = pts[i], ay = pts[i + 1], az = pts[i + 2], bx = pts[i + 3], by = pts[i + 4], bz = pts[i + 5];
          let nx = -(bz - az), nz = bx - ax; const l = Math.hypot(nx, nz) || 1; nx = nx / l * w; nz = nz / l * w;
          const quad = [ax - nx, ay, az - nz, ax + nx, ay, az + nz, bx + nx, by, bz + nz, ax - nx, ay, az - nz, bx + nx, by, bz + nz, bx - nx, by, bz - nz];
          bPos.set(quad, v * 3);
          const fl = (0.7 + Math.random() * 0.6) * k;
          for (let j = 0; j < 6; j++) { bCol[(v + j) * 3] = bo.r * fl; bCol[(v + j) * 3 + 1] = bo.g * fl; bCol[(v + j) * 3 + 2] = bo.b * fl; }
          v += 6;
        }
      }
      boltGeo.setDrawRange(0, v);
      boltGeo.attributes.position.needsUpdate = true; boltGeo.attributes.color.needsUpdate = true;
      // rings
      for (const r of rings) {
        if (r.life <= 0) continue;
        r.t += dt; const k = r.t / r.life;
        if (k >= 1) { r.life = 0; r.m.visible = false; continue; }
        const rad = r.r0 + (r.r1 - r.r0) * (r.lin ? k : 1 - (1 - k) * (1 - k));
        r.m.scale.set(rad * 2, 1, rad * 2); r.m.material.opacity = r.lin ? Math.min(1, (1 - k) * 5) : 1 - k;
      }
      for (const l of lanes) {
        if (!l.active) continue;
        l.t += dt;
        l.m.material.opacity = (0.45 + 0.4 * Math.sin(l.t * 22)) * Math.min(1, l.t * 6);
        if (l.t > l.dur) fx.endLane(l);
      }
      for (const t of teles) {
        if (!t.active) continue;
        t.t += dt; const k = Math.min(1, t.t / t.dur);
        t.m.scale.set(t.r * 2 * k, 1, t.r * 2 * k); t.m.material.opacity = 0.25 + 0.25 * Math.sin(t.t * 20);
        t.edge.scale.set(t.r * 2.1, 1, t.r * 2.1); t.edge.material.opacity = 0.8;
        if (t.t > t.dur + 0.1) fx.endTelegraph(t);
      }
      // lights
      muzzleT -= dt; muzzleLight.intensity = muzzleT > 0 ? 26 : 0;
      boomT -= dt; boomLight.intensity = boomT > 0 ? boomI * (boomT / 0.35) : 0;
    },

    drawOverlay(camera) {
      ctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      if (G.mode === 'menu') { bars.length = 0; arrows.length = 0; nums.length = 0; marks.length = 0; return; }
      const proj = (x, y, z) => { V.set(x, y, z).project(camera); return [(V.x * 0.5 + 0.5) * cw, (-V.y * 0.5 + 0.5) * ch, V.z]; };
      // bars
      for (let i = 0; i < bars.length; i += 8) {
        const [sx, sy0] = proj(bars[i], bars[i + 1], bars[i + 2]);
        const w = bars[i + 4], h = 6, f = clamp(bars[i + 3], 0, 1), sy = sy0 + bars[i + 7];
        ctx.fillStyle = bars[i + 6]; ctx.fillRect(sx - w / 2 - 1, sy - 1, w + 2, h + 2);
        ctx.fillStyle = bars[i + 5]; ctx.fillRect(sx - w / 2, sy, w * f, h);
      }
      bars.length = 0;
      // markers
      for (let i = 0; i < marks.length; i += 4) {
        const [sx, sy, sz] = proj(marks[i], marks[i + 1], marks[i + 2]);
        if (sz > 1) continue;
        const bob = Math.sin(G.time * 6) * 4, y = sy - 8 + bob;
        ctx.save();
        ctx.fillStyle = marks[i + 3]; ctx.shadowColor = marks[i + 3]; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(sx, y + 12); ctx.lineTo(sx - 10, y - 4); ctx.lineTo(sx + 10, y - 4); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
      marks.length = 0;
      // numbers
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (let i = nums.length - 1; i >= 0; i--) {
        const n = nums[i]; n.t += G.dt > 0 ? G.dt : 1 / 60;
        if (n.t >= n.life) { nums.splice(i, 1); continue; }
        const [sx, sy, sz] = proj(n.x, n.y, n.z);
        if (sz > 1) continue;
        const k = n.t / n.life;
        const pop = n.t < 0.12 ? 1 + (1 - n.t / 0.12) * (n.crit ? 0.9 : 0.5) : 1;
        const size = (n.size || (n.crit ? 26 : 18)) * pop;
        ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
        ctx.font = `${size}px 'Bebas Neue', sans-serif`;
        const yy = sy - 18 - k * 40, xx = sx + n.ox * k;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(n.txt, xx, yy);
        ctx.fillStyle = n.color; ctx.fillText(n.txt, xx, yy);
      }
      ctx.globalAlpha = 1;
      // off-screen arrows
      for (let i = 0; i < arrows.length; i += 3) {
        const [sx, sy, sz] = proj(arrows[i], 1, arrows[i + 1]);
        const margin = 30;
        if (sx > margin && sx < cw - margin && sy > margin + 90 && sy < ch - margin && sz < 1) continue;
        const cx = cw / 2, cy = ch / 2; let dx = sx - cx, dy = sy - cy;
        if (sz > 1) { dx = -dx; dy = -dy; }
        const a = Math.atan2(dy, dx);
        const kx = (cw / 2 - margin) / Math.abs(Math.cos(a) || 1e-3), ky = (ch / 2 - margin - 50) / Math.abs(Math.sin(a) || 1e-3);
        const d = Math.min(kx, ky);
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        ctx.save(); ctx.translate(px, py); ctx.rotate(a);
        ctx.fillStyle = arrows[i + 2]; ctx.shadowColor = arrows[i + 2]; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      arrows.length = 0;
    },
  };
  return fx;
}

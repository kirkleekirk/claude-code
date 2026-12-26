// =====================================================================================
// THE DEACON'S REAR-VIEW MIRROR — what really lies behind the car, for the shots of a scene that look into it (shot: { in: true, mirror: true }).
//   The rest of the time the glass shows the plain grey it was painted with: it is the size of a thumbnail then, and this costs a second picture of the world.
//   The world is drawn once more from the eye's image behind the glass, through a window of exactly the mirror's size: so the picture lies on it without any sums in a shader.
// =====================================================================================
const REAR = { rt: null, cam: null, mesh: null, c: [0, 1.232, 0.232], n: null, up: null, x: null, hw: 0.114, hh: 0.0271, bulbs: null };
function rearBuild() {
  const R = REAR, V = (a) => new THREE.Vector3(...a), n = R.n = V([0.3, -0.1, -0.95]).normalize(), up = R.up = new THREE.Vector3(0, 1, 0).addScaledVector(n, 0.1).normalize(), x = R.x = new THREE.Vector3().crossVectors(up, n).negate(), big = P().tex >= 1024;   // x: to the right in the picture the mirror's camera takes, looking backwards out of the glass
  R.rt = new THREE.WebGLRenderTarget(big ? 1280 : 768, big ? 304 : 182, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, samples: big ? 4 : 0 }); R.cam = new THREE.PerspectiveCamera(); R.cam.matrixAutoUpdate = false; R.cam.matrixWorldAutoUpdate = false;
  const p = [], uv = [], I = [], sq = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k), q = new THREE.Vector3(), N = 40, put = (a, b) => { q.set(...R.c).addScaledVector(x, a * R.hw).addScaledVector(up, b * R.hh).addScaledVector(n, 0.0042); p.push(q.x, q.y, q.z); uv.push(a * 0.5 + 0.5, b * 0.5 + 0.5); }; put(0, 0); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; put(sq(Math.cos(a), 0.45), sq(Math.sin(a), 0.45)); if (i) I.push(0, i, i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); const m = R.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: R.rt.texture, color: 0xc4cbc8, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m);
  // the bridge's lamps as the wet back window shows them: a soft star each, and its shine on the road under it. Only the mirror sees them
  const cv = mkCanvas(128, 128), c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, a] of [[0, 1], [0.07, 0.9], [0.14, 0.34], [0.3, 0.11], [0.6, 0.026], [1, 0]]) gr.addColorStop(k, `rgba(255,255,255,${a})`); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.NoColorSpace;
  const b = R.bulbs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), Math.max(1, BRIDGE.lamps.length) * 2); b.setColorAt(0, new THREE.Color(1, 1, 1)); b.frustumCulled = false; b.renderOrder = 20; scene.add(b); for (let i = 0; i < b.count; i++) b.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
}
const _reQ = new THREE.Quaternion(), _reP = new THREE.Vector3(), _reS = new THREE.Vector3(), _reK = new THREE.Color(), _reN = new THREE.Matrix4();
function rearLamps(cam) {
  const b = REAR.bulbs, L = BRIDGE.lamps, e = _reP.setFromMatrixPosition(cam.matrixWorld).clone(), q = _reQ.setFromRotationMatrix(cam.matrixWorld), n = LOOK.lamps ?? 0; b.visible = true;
  L.forEach((a, i) => { const d = a.pos.distanceTo(e), on = a.mute ? 0 : n * Math.exp(-d / 150), y = BRIDGE.yAt(a.pos.x); b.setMatrixAt(i * 2, _reN.compose(a.pos, q, _reS.setScalar(3.2 + d * 0.012))); b.setColorAt(i * 2, _reK.setRGB(9.5 * on, 4.6 * on, 1.5 * on)); _reP.set(a.pos.x, y - (a.pos.y - y) * 0.55, a.pos.z); b.setMatrixAt(i * 2 + 1, _reN.compose(_reP, q, _reS.set(2.4, 11, 1))); b.setColorAt(i * 2 + 1, _reK.setRGB(1.1 * on, 0.5 * on, 0.15 * on)); }); b.instanceMatrix.needsUpdate = true; b.instanceColor.needsUpdate = true;
}
const _reE = new THREE.Vector3(), _reC = new THREE.Vector3(), _reM = new THREE.Matrix4(), _reZ = new THREE.Vector3();
function rearDraw() {   // before the picture itself, from renderFrame
  glassDraw(); const R = REAR, on = !!(STORY.shot?.mirror && DRIVE.on && R.mesh); if (!R.mesh) return; R.mesh.visible = R.bulbs.visible = false; if (!on) return;
  if (!behindGlass(R, DRIVE.mb, camera.far, rearLamps)) return; R.bulbs.visible = false; R.mesh.matrix.copy(DRIVE.mb); R.mesh.matrixWorld.copy(DRIVE.mb); R.mesh.visible = true;
}
function behindGlass(R, mb, far, first) {   // R: a glass in the space of mb (middle c, facing n, up, x to the right for somebody who looks out of it, half sizes). Its picture goes into R.rt; false: the eye is behind it
  const C = _reC.set(...R.c), E = _reE.copy(camera.position).applyMatrix4(_reM.copy(mb).invert()), h = (E.x - C.x) * R.n.x + (E.y - C.y) * R.n.y + (E.z - C.z) * R.n.z; if (h < 0.02) return false;
  E.addScaledVector(R.n, -2 * h); const dx = (C.x - E.x) * R.x.x + (C.y - E.y) * R.x.y + (C.z - E.z) * R.x.z, dy = (C.x - E.x) * R.up.x + (C.y - E.y) * R.up.y + (C.z - E.z) * R.up.z, near = h + 0.012, k = near / h, cam = R.cam;
  cam.near = near; cam.far = far; cam.projectionMatrix.makePerspective((dx - R.hw) * k, (dx + R.hw) * k, (dy + R.hh) * k, (dy - R.hh) * k, near, far, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.matrixWorld.makeBasis(R.x, R.up, _reZ.copy(R.n).negate()).setPosition(E).premultiply(mb); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.matrix.copy(cam.matrixWorld);
  first?.(cam); const was = U.reflOn.value, sm = renderer.shadowMap, due = sm.needsUpdate, t = renderer.getRenderTarget(); U.reflOn.value = 0; sm.needsUpdate = false; renderer.setRenderTarget(R.rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(t); U.reflOn.value = was; sm.needsUpdate = due; return true;
}

// =====================================================================================
// THE MIRROR OVER THE BASIN IN ROOM 9 — a real one, drawn the same way whenever somebody can see it. Over it lies the steam with its word (R9.fogMat); GLASS.mask says where a hand has wiped it away.
//   GLASS.k: how much steam lies on it at all (0: a clean mirror, before the shower has run in P3). fogWipe(x, y) takes it off round a point (metres from the middle of the glass), fogBack(sec) lets it creep back, word and all.
//   Through his own eyes there is no body in the picture, so glassMan() puts one there that only the mirror sees (LAYER_GLASS).
// =====================================================================================
const LAYER_GLASS = 4, GLASS = { rt: null, cam: null, mesh: null, c: [0.2, 1.62, -6.366], n: null, up: null, x: null, hw: 0.39, hh: 0.42, on: false, turn: 0, N: 96, mask: null, tex: null, k: 1, kTo: 1, kV: 0.2, back: 0, wiped: 0, load: 0, man: null, torch: null };
function glassBuild() {
  const R = GLASS, M = MOTEL.R9; if (!M || R.mesh || !M.fogMesh) return; { const q = M.fogMesh.getWorldPosition(new THREE.Vector3()).applyMatrix4(M.F.m.clone().invert()); R.c = [q.x, q.y, q.z - 0.0045]; } const big = P().tex >= 1024; R.n = new THREE.Vector3(0, 0, 1); R.up = new THREE.Vector3(0, 1, 0); R.x = new THREE.Vector3(-1, 0, 0);
  R.rt = new THREE.WebGLRenderTarget(big ? 832 : 448, big ? 896 : 480, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, samples: big ? 4 : 0 }); R.cam = new THREE.PerspectiveCamera(); R.cam.matrixAutoUpdate = false; R.cam.matrixWorldAutoUpdate = false; for (const l of [2, 3, LAYER_GLASS]) R.cam.layers.enable(l);
  const p = [], uv = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(R.c[0] - a * R.hw, R.c[1] + b * R.hh, R.c[2]); uv.push(a * 0.5 + 0.5, b * 0.5 + 0.5); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = R.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: R.rt.texture, color: 0xb9c2bc, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.applyMatrix4(M.F.m); m.frustumCulled = false; m.visible = false; m.layers.set(LAYER_FINE); scene.add(m);
  R.mask = new Uint8Array(R.N * R.N * 4).fill(255); R.tex = new THREE.DataTexture(R.mask, R.N, R.N, THREE.RGBAFormat); R.tex.minFilter = R.tex.magFilter = THREE.LinearFilter; R.tex.userData.live = true; R.tex.needsUpdate = true; M.fogMat.alphaMap = R.tex; M.fogMat.needsUpdate = true;
  const K = FOLK.on && FOLK.kinds.wade; if (K) { const s = K.meshes[0], q = new THREE.InstancedBufferGeometry(); for (const k in s.geometry.attributes) if (k !== 'aRow') q.setAttribute(k, s.geometry.attributes[k]); q.setIndex(s.geometry.index); q.setAttribute('aRow', new THREE.InstancedBufferAttribute(new Float32Array(1), 1)); q.instanceCount = 1; const w = R.man = new THREE.Mesh(q, s.material); w.frustumCulled = false; w.visible = false; w.receiveShadow = true; w.layers.set(LAYER_GLASS); scene.add(w);
    R.torch = ['torch', 'lens'].map((n) => { const t = FOLK.props[n], u = new THREE.InstancedMesh(t.geometry, t.material, 1); u.setColorAt(0, _white); u.frustumCulled = false; u.visible = false; u.layers.set(LAYER_GLASS); scene.add(u); return u; }); }
}
function glassSeen() {   // can this camera see it? Through the doorway of the bathroom, or from inside
  const R = GLASS, F = MOTEL.R9.F; if (!MOTEL.in9 || CAM.mode !== 'walk' && !STORY.shot && !TEST_MODE) return false; const e = _reE.copy(camera.position).applyMatrix4(_reM.copy(F.m).invert()); if (e.z < R.c[2] + 0.06) return false; _reC.set(...R.c).applyMatrix4(F.m).sub(camera.position); const d = _reC.length(); camera.getWorldDirection(_reZ); if (_reZ.dot(_reC) < 0.2 * d && d > 0.9) return false;
  if (e.z > -4.85) { const k = (e.z + 4.85) / (e.z - R.c[2]), x = lerp(e.x, R.c[0], k), w = R.hw * k; if (x + w < -0.2 || x - w > 0.7) return false; } return true;
}
function glassDraw() {
  const R = GLASS; if (!R.mesh) return; const on = glassSeen(); if (!on) { R.on = R.mesh.visible = false; return; } if (R.on && P().tex < 1024 && (R.turn ^= 1)) return;   // a phone takes a new picture of it every second time
  R.on = true; R.mesh.visible = false; const f = MOTEL.R9.fogMesh, was = f && f.visible; if (f) f.visible = false; R.mesh.visible = behindGlass(R, MOTEL.R9.F.m, 16); if (f) f.visible = was;
}
function glassMan(t) {   // from drawHero, when he is not drawn for the player
  const R = GLASS, H = HERO; if (!R.man) return; const on = R.on && FOLK.on && H.body && H.body.kind === 'wade' && !STORY.hide && !TITLE.on && CAM.mode === 'walk'; R.man.visible = on; for (const q of R.torch) q.visible = on && H.torch > 0.35; if (!on || FOLK.used >= FOLK.rows) return;
  const row = FOLK.used, K = FOLK.kinds.wade; H.body.yaw = H.yaw; H.body.phase = (H.ph % 1) * 6.2832; H.body.moving = H.go > 0.3; drawFolk(H.body, t, 0); K.n[0]--; const a = R.man.geometry.attributes.aRow; a.array[0] = row; a.needsUpdate = true;
  if (H.torch > 0.35) { const m = tubeIn(K, -1, boneM(row, 10, _acN), 0.095), v = flashOn ? NERVE.cell : 0; R.torch[0].setMatrixAt(0, m); R.torch[1].setMatrixAt(0, m); R.torch[1].setColorAt(0, _reK.setRGB(0.2 + 6.8 * v, 0.2 + 5.8 * v, 0.2 + 4.4 * v)); for (const q of R.torch) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; } }
}
function fogWipe(x, y, r = 0.082, sx = 0, sy = 0) {   // round this point, metres from the middle, x to the right for whoever stands before it. sx, sy: which way the hand is going, for the streaks
  const R = GLASS, N = R.N, D = R.mask, cx = (x / R.hw * 0.5 + 0.5) * N, cy = (y / R.hh * 0.5 + 0.5) * N, rx = r / R.hw * 0.5 * N, ry = r / R.hh * 0.5 * N; for (let j = Math.max(0, Math.floor(cy - ry)); j < Math.min(N, cy + ry); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i < Math.min(N, cx + rx); i++) { const d = Math.hypot((i + 0.5 - cx) / rx, (j + 0.5 - cy) / ry); if (d >= 1) continue; const o = (j * N + i) * 4, st = 9 + 16 * Math.max(0, Math.sin(j * 2.3 + 1.7 * Math.sin(i * 0.11)) * Math.sin(j * 0.71)), v = lerp(st, 255, smooth(0.72, 1, d)); if (v < D[o + 1]) D[o] = D[o + 1] = D[o + 2] = v; } R.load = 1; R.wiped = 1;
}
function fogFill(v = 255) { const R = GLASS; if (!R.mask) return; for (let i = 0; i < R.mask.length; i += 4) R.mask[i] = R.mask[i + 1] = R.mask[i + 2] = v; R.load = 1; R.wiped = v < 250 ? 1 : 0; R.back = 0; }
function glassStep(dt) {   // from updateMotel
  const R = GLASS; if (!R.mesh) return; R.k += clamp(R.kTo - R.k, -dt * R.kV, dt * R.kV); if (R.wiped && R.back > 0 && (R.t = (R.t || 0) + dt) > 0.2) { const n = Math.max(1, Math.round(255 * R.t / R.back)); R.t = 0; let low = 0; for (let i = 0; i < R.mask.length; i += 4) { const v = Math.min(255, R.mask[i] + n); R.mask[i] = R.mask[i + 1] = R.mask[i + 2] = v; if (v < 255) low = 1; } R.load = 1; if (!low) { R.wiped = 0; R.back = 0; } } if (R.load) { R.load = 0; R.tex.needsUpdate = true; }
}

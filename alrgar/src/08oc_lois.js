// =====================================================================================
// LOIS FINCH AND THE TEETH — the grave with the fish can be dug up: GRAVE is its heap of loose earth, the pit under it and the earth thrown out beside it.
//   GRAVE.stage   0 as it was, 1 open (he has dug down to the lid)
//   moundTo(m, k) lets a heap grow or shrink (0 to 1). The pit is one flat piece: its shader looks down into a box (sides, lid, mud), so the lawn needs no hole
// =====================================================================================
const GRAVE = { stage: 0, heap: null, clods: null, pile: null, pit: null, lamp: null, k: 1 };
function moundOwn(g, H, mat) {   // a heap that is not baked into the town: remembers the lawn under it
  const p = g.attributes.position, n = p.count, y0 = new Float32Array(n); for (let i = 0; i < n; i++) y0[i] = p.getY(i) - H[i]; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; g.computeBoundingSphere(); m.y0 = y0; m.H = H; scene.add(m); return m;
}
function moundTo(m, k) { const p = m.geometry.attributes.position; m.visible = k > 0.01; if (!m.visible) return; for (let i = 0; i < p.count; i++) p.setY(i, m.y0[i] + m.H[i] * k - (1 - k) * 0.012); p.needsUpdate = true; }
const earthMat = () => wetMat({ tex: TEX.gravel, vcol: true, color: 0xffffff, fray: 0.5, wetDark: 0.55, wetRough: 0.62, wetReflect: 0.05, puddles: 0, normalScale: 1.3, polygonOffset: true });
function pitMat() {   // soil and lid are the town's own scans, read through the shader: tone is their middle brightness
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), tone = (T) => { const c = T.scan && SCAN_CAL[T.scan]; return c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : 0.2; }, size = (T) => T.map?.image?.width || 512;
  m.onBeforeCompile = (s) => {
    s.uniforms.tSoil = { value: TEX.gravel.map }; s.uniforms.tLid = { value: TEX.wood.map }; s.uniforms.uPitK = { value: new THREE.Vector4(1 / tone(TEX.gravel), 1 / tone(TEX.wood), size(TEX.gravel), size(TEX.wood)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPt, vPe, vBx, vBy, vBz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt = position; vPe = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vBx = normalMatrix * vec3(1.0, 0.0, 0.0); vBy = normalMatrix * vec3(0.0, 1.0, 0.0); vBz = normalMatrix * vec3(0.0, 0.0, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPt, vPe, vBx, vBy, vBz; vec3 pitN; uniform sampler2D tSoil, tLid; uniform vec4 uPitK;
float pH(vec2 p) { p = fract(p * vec2(0.1031, 0.1373)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 17.3); }
float pV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), f.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + 1.0), f.x), f.y); }
float pF(vec2 p) { return pV(p) * 0.5 + pV(p * 2.3 + 7.0) * 0.3 + pV(p * 5.1 + 3.0) * 0.2; }
float pSoil(vec2 u, float far) { vec3 a = textureLod(tSoil, u, log2(max(0.2, far) * 0.0011 * uPitK.z)).rgb, b = textureLod(tSoil, u.yx * 1.9 + 0.37, log2(max(0.2, far) * 0.0021 * uPitK.z)).rgb; return dot(a * 0.62 + b * 0.38, vec3(0.2126, 0.7152, 0.0722)) * uPitK.x; }`).replace('#include <map_fragment>', `
vec3 ro = vPt, rd = normalize(vPt - vPe); float X = 0.40 + 0.075 * pF(vec2(ro.z * 4.0, 1.0)), Z = 1.04 + 0.08 * pF(vec2(ro.x * 4.0, 4.0)), D = 1.42;
if (abs(ro.x) > X || abs(ro.z) > Z) discard;
rd.y = min(rd.y, -1e-3); float tx = ((rd.x > 0.0 ? X : -X) - ro.x) / (abs(rd.x) < 1e-4 ? 1e-4 : rd.x), tz = ((rd.z > 0.0 ? Z : -Z) - ro.z) / (abs(rd.z) < 1e-4 ? 1e-4 : rd.z), ty = (-D - ro.y) / rd.y, t = min(min(tx, tz), ty); vec3 q = ro + rd * t, c; float deep = clamp(-q.y / D, 0.0, 1.0), far = distance(q, vPe), rim = min(X - abs(q.x), Z - abs(q.z));
if (t == ty) { float w = 0.315 - 0.075 * smoothstep(0.35, -0.95, -q.z), mud = pF(q.xz * 3.2 + 2.0), g = pSoil(q.xz * 1.1, far), in_ = smoothstep(0.004, -0.004, abs(q.x) - w) * smoothstep(0.004, -0.004, abs(q.z) - 0.96); pitN = vec3(0.0, 1.0, 0.0); vec3 dirt = vec3(0.036, 0.025, 0.016) * (0.12 + 0.88 * pow(g, 1.35)) * clamp(1.0 + 1.4 * (g - pSoil(q.xz * 1.1 + vec2(0.006, 0.010), far)), 0.5, 1.7);
  float n = dot(textureLod(tLid, vec2(q.x * 2.6, q.z * 0.8), log2(far * 0.0028 * uPitK.w)).rgb, vec3(0.2126, 0.7152, 0.0722)) * uPitK.y, bev = abs(abs(q.x) - w * 0.72), seam = smoothstep(0.010, 0.003, bev) + smoothstep(0.018, 0.004, abs(abs(q.x) - w + 0.008)); vec3 wood = vec3(0.074, 0.030, 0.014) * (0.3 + 0.7 * n) * (1.0 - 0.75 * min(1.0, seam)); wood *= 1.0 + 0.5 * smoothstep(0.006, 0.0, abs(bev - 0.014));
  vec2 pl = abs(q.xz - vec2(0.0, -0.42)); float plate = step(pl.x, 0.082) * step(pl.y, 0.045); wood = mix(wood, vec3(0.20, 0.145, 0.06) * (0.55 + 0.45 * n) * (1.0 - 0.6 * step(0.076, pl.x) - 0.6 * step(0.039, pl.y) * step(pl.x, 0.076)), plate);
  c = mix(dirt, mix(wood, dirt * 1.15, smoothstep(0.47, 0.60, mud + 0.10 * (g - 1.0) + 0.22 * smoothstep(0.75, 1.0, abs(q.z)))), in_); c *= mix(0.45, 1.0, smoothstep(0.0, 0.03, abs(abs(q.x) - w) + (1.0 - in_) * 0.02)); }
else { vec2 u = t == tx ? vec2(q.z, q.y) : vec2(q.x + 3.1, q.y); pitN = normalize(t == tx ? vec3(-sign(rd.x), 0.35, 0.0) : vec3(0.0, 0.35, -sign(rd.z))); vec2 k = u * vec2(0.95, 1.0); float g = pSoil(k, far), e = g - pSoil(k + vec2(0.004, 0.011), far), n = pF(u * vec2(3.0, 5.0)), lay = smoothstep(0.14, 0.36, deep + 0.22 * (n - 0.5));
  float sx = u.x * 5.2 + 1.6 * pF(vec2(u.x * 2.3, u.y * 1.7)), mark = (0.66 + 0.55 * pV(vec2(sx, u.y * 0.9 + 4.0))) * (0.78 + 0.44 * pF(u * vec2(7.0, 9.0) + 5.0));
  c = mix(vec3(0.034, 0.025, 0.017), vec3(0.092, 0.061, 0.036), lay) * 0.62 * (0.08 + 0.92 * pow(g, 1.35)) * mark * clamp(1.0 + 1.5 * e, 0.45, 1.7); float hair = smoothstep(0.012, 0.003, abs(fract(u.x * 7.0 + 0.35 * pV(vec2(u.x * 9.0, u.y * 6.0))) - 0.5) / 7.0 * 2.0) * step(0.62, pH(vec2(floor(u.x * 7.0), 3.0))) * smoothstep(0.05 + 0.24 * pH(vec2(floor(u.x * 7.0), 8.0)), 0.02, -q.y); c = mix(c, vec3(0.070, 0.055, 0.036), hair * 0.6); float sod = 0.035 + 0.055 * pV(vec2(u.x * 46.0, 2.0)) + 0.03 * pV(vec2(u.x * 9.0, 7.0)); c = mix(c, vec3(0.026, 0.030, 0.012) * (0.45 + 0.9 * pV(vec2(u.x * 95.0, u.y * 14.0))), smoothstep(sod, sod * 0.6, -q.y)); rim = t == tx ? Z - abs(q.z) : X - abs(q.x); }
diffuseColor.rgb = c * mix(1.0, 0.42, deep) * mix(0.38, 1.0, smoothstep(0.0, 0.14, rim)) * (t == ty ? 1.0 : mix(0.5, 1.0, smoothstep(0.0, 0.16, q.y + D)));`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vBx * pitN.x + vBy * pitN.y + vBz * pitN.z); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '');
  }; m.customProgramCacheKey = () => 'pit'; return m;
}
function openGrave(F, lx, lz, ry, yAt, g, H, clods) {   // from freshGrave, for the one with the fish
  const G = GRAVE, mat = earthMat(), cs = Math.cos(ry), sn = Math.sin(ry), at = (x, z, y = 0) => F.P(lx + x * cs + z * sn, yAt(lx + x * cs + z * sn, lz - x * sn + z * cs) + y, lz - x * sn + z * cs); G.heap = moundOwn(g, H, mat); G.at = at(0, 0); G.yaw = Math.atan2(at(1, 0).x - at(0, 0).x, at(1, 0).z - at(0, 0).z); G.stand = at(-0.92, 0.15); G.put = at;
  { const m = BGU.mergeGeometries(clods); m.applyMatrix4(F.m); G.clods = new THREE.Mesh(m, mat); G.clods.receiveShadow = true; scene.add(G.clods); }
  { const w = 1.5, l = 2.5, nx = 14, nz = 20, q = new THREE.PlaneGeometry(w, l, nx, nz); q.rotateX(-Math.PI / 2); const p = q.attributes.position, u = q.attributes.uv, c = new Float32Array(p.count * 3), al = new Float32Array(p.count), h = new Float32Array(p.count), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = fbm(x * 2.6 + 31, z * 2.6 + 9, 4, 17), f = fbm(x * 9 + 13, z * 9, 3, 29), d = Math.hypot(x / (0.56 + 0.14 * (n - 0.5)), z / (1.02 + 0.2 * (n - 0.5))), k = (0.62 + 0.7 * f); h[i] = 0.62 * Math.pow(Math.max(0, 1 - d), 0.8) * (0.8 + 0.4 * n) + (d < 1.05 ? (f - 0.5) * 0.1 : 0); v.copy(at(1.34 + x, 0.05 + z, 0.03)); p.setXYZ(i, v.x, v.y + h[i], v.z); u.setXY(i, v.x / 1.1, v.z / 1.1); for (let j = 0; j < 3; j++) c[i * 3 + j] = [0.25, 0.185, 0.125][j] * k; al[i] = 1 - smooth(0.98, 1.22, d + (f - 0.5) * 0.3); }
    q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setAttribute('aEdge', new THREE.Float32BufferAttribute(al, 1)); q.computeVertexNormals(); G.pile = moundOwn(q, h, mat); }
  { const q = new THREE.PlaneGeometry(1.1, 2.4, 6, 12); q.rotateX(-Math.PI / 2); const p = q.attributes.position, o = at(0, 0); for (let i = 0; i < p.count; i++) p.setY(i, at(p.getX(i), p.getZ(i)).y - o.y + 0.035); G.pit = new THREE.Mesh(q, pitMat()); G.pit.position.copy(o); G.pit.rotation.y = F.ry + ry; G.pit.receiveShadow = true; scene.add(G.pit); }
}
function graveAt(x, z) { const G = GRAVE; if (!G.at) return false; const dx = x - G.at.x, dz = z - G.at.z, a = dx * Math.sin(G.yaw) + dz * Math.cos(G.yaw), b = dx * Math.cos(G.yaw) - dz * Math.sin(G.yaw); return Math.abs(a) < 0.55 && Math.abs(b) < 1.2; }   // no lawn grows over the hole
function graveStage(n) { const G = GRAVE; if (!G.heap) return; G.stage = n; moundTo(G.heap, G.k = n ? 0 : 1); G.clods.visible = !n; moundTo(G.pile, n ? 1 : 0); G.pit.visible = !!n; }
function buildLois() {
  const PF = DINER.phoneF, G = GRAVE; if (!PF || !G.heap) return; graveStage(0); { const c = colO(new Frame(G.at.x, G.at.y, G.at.z, G.pit.rotation.y), -0.36, 0.36, -1.0, 1.0, () => GRAVE.stage === 1); c.top = c.high = G.at.y + 0.02; } const v = PF.P(-0.62, 0, 1.12), face = PF.P(0, 0, 0.1);
  stranger('lois', { voice: 'lois', person: { pos: new THREE.Vector3(v.x, groundHeight(v.x, v.z), v.z), yaw: Math.atan2(face.x - v.x, face.z - v.z), kind: 'granny', seedA: 0.77, stance: 1, scale: 1 }, on: () => caseAt('lois') < 3 && isOnHours(STATE.hour, [12, 21]), mark: () => caseAt('lois') === 0 || caseAt('lois') === 2, label: 'Talk to her', run: loisTalk });
  const c = G.at.clone(); c.y += 0.9; const dark = () => STATE.hour >= 20 || STATE.hour < 5, may = () => caseAt('lois') === 1 && dark() && !TALK.L && LAW.mode !== 'talk', stand = { x: G.stand.x, z: G.stand.z, yaw: G.yaw };
  MARKS.list.push({ id: 'grave', sign: '?', at: () => c, up: 0.6, far: 30, on: () => caseAt('lois') === 1 && !HOLD.a && G.stage === 0 });
  ACTIONS.push({ at: c, r: 2.1, label: 'Dig', on: () => may() && G.stage === 0, hold: 7.5, work: 'dig', stand, start: digStart, stop: () => { WORK.lay = null; }, during: (k) => { if (G.k - (1 - k * 0.85) > 0.012) { moundTo(G.heap, G.k = 1 - k * 0.85); moundTo(G.pile, k * 0.35); } if (k > 0.3) G.clods.visible = false; }, run: digDown });
  ACTIONS.push({ at: c, r: 2.1, label: 'Open it', on: () => may() && G.stage === 1, hold: 1.6, stand, run: haroldOpen });
  G.lamp = addAnchor({ pos: G.at.clone(), dir: new THREE.Vector3(0, -0.5, 1), color: new THREE.Color(1, 0.86, 0.62), power: 42, angle: 0.62, penumbra: 0.9, distance: 9, glow: 0.03, kind: 'flashlight', group: 'blink', level: 0, first: true, flicker: 0 });
}
function digStart() {   // both hands are needed: the flashlight lies on the stone and shines on the work
  const G = GRAVE; if (flashOn) setFlash(false); const p = G.put(-0.05, -1.32, 0.86), t = G.put(0.05, 0.35, 0.1); WORK.lay = { p, d: t.clone().sub(p).normalize() };
  if (STATE.hour > 5 && STATE.hour < 23) { lawCall(0.75, ME.x, ME.z); tip('dig', 'Somebody saw a light', 'Digging in the cemetery before eleven gets the deputy out of his chair.'); }
}
function digDown() { inTheDark(() => { graveStage(1); passTime(0.7, true); }, 1500); }
function haroldOpen() {
  const G = GRAVE; let over = false; folkSound('lid', G.at, 1); document.body.classList.add('heard'); inTheDark(() => {
    nerveShock(7); talk([0.9, 'F_WADE_05', 0.7, () => folkSound('teeth', G.at, 1), 2.1, 'F_HAROLD_01', 1.5, 'F_WADE_06', 0.8], { at: { harold: () => G.at }, end: () => {
      over = true; graveStage(0); WORK.lay = null; passTime(0.8, true); delete GAME.have.teeth; caseSet('lois', 2); trust(4, true); document.body.classList.remove('heard'); setTimeout(() => showToast('He put the earth back as well as he could'), 1200); } });
  }, () => over);
}
function loisTalk() {
  const st = caseAt('lois'); if (st === 1) return saying('lois', ['F_LOIS_06']); if (st === 2) return saying('lois', ['F_LOIS_08', 0.7, 'F_LOIS_09'], () => { earn(25); trust(12); caseSet('lois', 3); writePage('lois'); setTimeout(ledgerHint, 3500); });
  const ask = { ask: [['Give me the teeth', ['F_WADE_03', 'F_LOIS_06', () => { GAME.have.teeth = 1; caseSet('lois', 1); setTimeout(() => showToast('Pioneer Cemetery, the stone with the fish. At night'), 400); }]], ...(GAME.folk.loisNo ? [['Not now', []]] : [['Have you tried unplugging the phone?', ['F_WADE_04', 'F_LOIS_07', () => { GAME.folk.loisNo = 1; return [ask]; }]]])], sec: 0 };
  const again = GAME.folk.loisMet; GAME.folk.loisMet = 1; saying('lois', again ? ['F_LOIS_05', ask] : ['F_LOIS_01', 0.2, 'F_WADE_01', 'F_LOIS_02', 0.3, 'F_WADE_02', 0.2, 'F_LOIS_03', 0.7, 'F_LOIS_04', 0.4, 'F_LOIS_05', ask]);
}
function loisStep(dt) {
  const G = GRAVE, W = WORK; if (!G.lamp) return; const on = W.lay ? 1 : 0; G.lamp.level += (on - G.lamp.level) * (1 - Math.exp(-dt * 8)); if (on) { G.lamp.pos.copy(W.lay.p); G.lamp.dir.copy(W.lay.d); if (Math.hypot(W.lay.p.x - ME.x, W.lay.p.z - ME.z) > 6) W.lay = null; }
  if (!HERO.locked && !HOLD.a && (G.stage || G.k < 1) && Math.hypot(G.at.x - ME.x, G.at.z - ME.z) > (G.stage ? 30 : 9)) { graveStage(0); W.lay = null; }   // he left it: by the next night it is filled in
}


// =====================================================================================
// WEATHER AND TIME — time-of-day keyframes, rain, splashes, lightning, wetness
// =====================================================================================
const STATE = { expMul: 1, indoor: false, hour: 17.6, rain: 0.6, fogExtra: 0.0, clockRun: false, wet: 0.9, flash: 0, nextFlash: 20, flashT: 0 };
const TOD = [
  { h: 0.0, fog: '#172324', fogH: 0.011, fogB: 0.0017, skyZ: '#050809', cloud: '#0b1112', sunI: 0.05, sunCol: '#8aa0bf', elev: 40, envI: 0.22, exp: 1.55, lamps: 1, win: 0.7, night: 1, sat: 0.8, con: 1.06, lift: [0.008, 0.016, 0.02], gain: [1, 1, 1], sh: [0.9, 1.03, 1.06], hi: [1.06, 1.0, 0.9], vig: 0.45, hem: 13, amb: 0.0 },
  { h: 2.5, fog: '#151f20', fogH: 0.018, fogB: 0.0022, skyZ: '#040607', cloud: '#090d0e', sunI: 0.04, sunCol: '#8aa0bf', elev: 40, envI: 0.18, exp: 1.5, lamps: 1, win: 0.3, night: 1, sat: 0.7, con: 1.08, lift: [0.006, 0.012, 0.016], gain: [1, 1, 1], sh: [0.9, 1.02, 1.06], hi: [1.04, 1.0, 0.92], vig: 0.5, hem: 12, amb: 0.0 },
  { h: 3.5, fog: '#131b1c', fogH: 0.028, fogB: 0.003, skyZ: '#030505', cloud: '#080b0c', sunI: 0.03, sunCol: '#8aa0bf', elev: 40, envI: 0.15, exp: 1.45, lamps: 1, win: 0.2, night: 1, sat: 0.6, con: 1.1, lift: [0.004, 0.01, 0.012], gain: [1, 1, 1], sh: [0.9, 1.02, 1.05], hi: [1.02, 1.0, 0.95], vig: 0.55, hem: 11, amb: 0.0 },
  { h: 5.3, fog: '#1d2729', fogH: 0.016, fogB: 0.002, skyZ: '#0b1012', cloud: '#141b1d', sunI: 0.08, sunCol: '#9aaac0', elev: 10, envI: 0.25, exp: 1.5, lamps: 1, win: 0.25, night: 0.95, sat: 0.72, con: 1.06, lift: [0.008, 0.014, 0.02], gain: [1, 1, 1], sh: [0.92, 1.02, 1.06], hi: [1.03, 1.0, 0.95], vig: 0.45, hem: 12, amb: 0.02 },
  { h: 6.6, fog: '#4f5b62', fogH: 0.012, fogB: 0.0016, skyZ: '#36424c', cloud: '#4a565e', sunI: 0.55, sunCol: '#b9c3d0', elev: 12, envI: 0.6, exp: 1.25, lamps: 0.6, win: 0.4, night: 0.4, sat: 0.72, con: 1.04, lift: [0.01, 0.015, 0.02], gain: [1, 1, 1], sh: [0.95, 1.0, 1.04], hi: [1.0, 1.0, 0.98], vig: 0.38, hem: 8, amb: 0.12 },
  { h: 8.0, fog: '#9aa3a2', fogH: 0.0030, fogB: 0.0008, skyZ: '#b9c1c1', cloud: '#aab1b1', sunI: 1.4, sunCol: '#e2e8ec', elev: 30, envI: 1.0, exp: 1.0, lamps: 0, win: 0.12, night: 0, sat: 0.87, con: 1.08, lift: [0.012, 0.016, 0.016], gain: [1, 1, 1], sh: [0.97, 1.01, 1.02], hi: [1.01, 1.0, 0.98], vig: 0.3, hem: 1.6, amb: 0.3 },
  { h: 12.0, fog: '#aeb6b4', fogH: 0.0024, fogB: 0.0007, skyZ: '#cdd3d2', cloud: '#bcc2c1', sunI: 1.9, sunCol: '#eef2f4', elev: 48, envI: 1.1, exp: 0.95, lamps: 0, win: 0.1, night: 0, sat: 0.87, con: 1.08, lift: [0.012, 0.016, 0.016], gain: [1, 1, 1], sh: [0.97, 1.01, 1.02], hi: [1.01, 1.0, 0.98], vig: 0.28, hem: 0.4, amb: 0.34 },
  { h: 15.8, fog: '#9ea6a4', fogH: 0.0027, fogB: 0.0008, skyZ: '#b5bcbc', cloud: '#a5abab', sunI: 1.45, sunCol: '#e6e6e2', elev: 28, envI: 0.95, exp: 1.0, lamps: 0, win: 0.2, night: 0, sat: 0.87, con: 1.08, lift: [0.012, 0.016, 0.016], gain: [1, 1, 1], sh: [0.97, 1.01, 1.02], hi: [1.02, 1.0, 0.97], vig: 0.3, hem: 0.5, amb: 0.3 },
  { h: 17.2, fog: '#59666d', fogH: 0.0048, fogB: 0.0011, skyZ: '#3a4652', cloud: '#4f5b64', sunI: 0.55, sunCol: '#cdbfae', elev: 10, envI: 0.6, exp: 1.2, lamps: 1, win: 0.85, night: 0.35, sat: 0.78, con: 1.05, lift: [0.01, 0.016, 0.022], gain: [1, 1, 1], sh: [0.93, 1.0, 1.06], hi: [1.06, 1.0, 0.9], vig: 0.38, hem: 1.4, amb: 0.14 },
  { h: 18.6, fog: '#26333a', fogH: 0.008, fogB: 0.0014, skyZ: '#121a21', cloud: '#1c252c', sunI: 0.14, sunCol: '#8fa0b8', elev: 20, envI: 0.32, exp: 1.45, lamps: 1, win: 0.95, night: 0.8, sat: 0.8, con: 1.06, lift: [0.008, 0.015, 0.022], gain: [1, 1, 1], sh: [0.9, 1.02, 1.07], hi: [1.07, 1.0, 0.9], vig: 0.42, hem: 8, amb: 0.03 },
  { h: 21.0, fog: '#182425', fogH: 0.011, fogB: 0.0017, skyZ: '#060909', cloud: '#0c1213', sunI: 0.06, sunCol: '#8aa0bf', elev: 40, envI: 0.24, exp: 1.55, lamps: 1, win: 0.85, night: 1, sat: 0.8, con: 1.06, lift: [0.008, 0.016, 0.02], gain: [1, 1, 1], sh: [0.9, 1.03, 1.06], hi: [1.06, 1.0, 0.9], vig: 0.45, hem: 13, amb: 0.0 },
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function sampleTOD(h) {
  h = ((h % 24) + 24) % 24;
  let a = TOD[TOD.length - 1], b = TOD[0], ah = a.h - 24, bh = b.h;
  for (let i = 0; i < TOD.length; i++) { const k = TOD[i], n = TOD[(i + 1) % TOD.length]; const nh = i + 1 < TOD.length ? n.h : n.h + 24; if (h >= k.h && h < nh) { a = k; b = n; ah = k.h; bh = nh; break; } }
  if (h < TOD[0].h) { a = TOD[TOD.length - 1]; b = TOD[0]; ah = a.h - 24; bh = b.h; }
  const t = smooth(0, 1, (h - ah) / (bh - ah));
  const o = {};
  for (const key of Object.keys(a)) {
    const va = a[key], vb = b[key];
    if (typeof va === 'string') o[key] = new THREE.Color(va).lerp(_c2.set(vb), t);
    else if (Array.isArray(va)) o[key] = va.map((x, i) => lerp(x, vb[i], t));
    else o[key] = lerp(va, vb, t);
  }
  return o;
}
function isOnHours(h, on) { const [a, b] = on; return (h >= a && h < b) || (h + 24 >= a && h + 24 < b); }

const LOOK = {}; // current derived look, used by other systems
const ADAPT = { t: 0, A: 0, target: 0 };
function applyTimeAndWeather(dt) {
  if (STATE.clockRun) STATE.hour = (STATE.hour + dt / 30) % 24;   // 30 s per game hour
  const k = sampleTOD(STATE.hour), rain = STATE.rain;
  Object.assign(LOOK, k);
  // fog
  const fogMul = (1 + rain * 0.5) * (1 + STATE.fogExtra * 4.0) * (STATE.fogScale ?? 1) * (STATE.indoor ? 0.28 : 1); // indoors the air is clear; the fog stays outside the glass
  const fc = k.fog.clone();
  if (rain > 0) fc.lerp(_c1.copy(fc).multiplyScalar(0.88), rain * 0.5);
  scene.fog.color.copy(fc); scene.fog.density = k.fogB * fogMul;
  FOGU.uHFog.value.x = k.fogH * fogMul; FOGU.uHFog.value.y = 0.032; FOGU.uHFog.value.z = 0.0; FOGU.uHFog.value.w = 1.5;
  SKYU.uFogCol.value.copy(scene.fog.color); SKYU.uHF.value.set(FOGU.uHFog.value.x, FOGU.uHFog.value.y); SKYU.uCamY.value = camera.position.y;
  FOGU.uHFog2.value.x = 0.55; FOGU.uHFog2.value.y = U.time.value;
  // sky
  SKYU.uHorizon.value.copy(fc); SKYU.uZenith.value.copy(k.skyZ).lerp(fc, rain * 0.3); SKYU.uCloudCol.value.copy(k.cloud).lerp(fc, 0.2);
  SKYU.uCloud.value = 0.65 + rain * 0.3; SKYU.uNight.value = k.night;
  SKYU.uGlowCol.value.setRGB(0.07, 0.045, 0.02).multiplyScalar(1 + rain);
  // sun / moon
  const el = THREE.MathUtils.degToRad(k.elev), az = THREE.MathUtils.degToRad(215);
  _shTmp.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  sun.position.copy(sun.target.position).addScaledVector(_shTmp, 200);
  sun.color.copy(k.sunCol); sun.intensity = k.sunI * (1 - rain * 0.35) + STATE.flash * 6;
  if (sun.shadow) sun.shadow.intensity = 0.5 * (1 - rain * 0.4) * smooth(0.2, 0.8, k.sunI);
  scene.environmentIntensity = k.envI * (1 - rain * 0.15) * (STATE.indoor ? 0.4 : 1);
  STATE.expMul = lerp(STATE.expMul, STATE.indoor ? 0.66 : 1.0, 1 - Math.exp(-dt * 1.6));   // the eye adapts: a lit room is not judged by the dusk outside
  renderer.toneMappingExposure = k.exp * STATE.expMul;
  // local light adaptation: the more lamp and neon light around you, the less of the moonlit shade you notice (a dark road stays readable, a lit street does not wash out)
  ADAPT.t -= dt;
  if (ADAPT.t <= 0) { ADAPT.t = 0.25; let A = 0; const cp = camera.position;
    for (const a of LIGHTS.anchors) { if (a.level < 0.01 || a.group === 'car' || a.group === 'blink') continue; const dx = a.pos.x - cp.x, dy = a.pos.y - cp.y, dz = a.pos.z - cp.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 6400) continue; A += a.power * a.level / (d2 + 144); }
    ADAPT.target = A; }
  ADAPT.A = lerp(ADAPT.A, ADAPT.target, dt > 0 ? 1 - Math.exp(-dt * 1.2) : 1);
  const adapt = 1 / (1 + 0.15 * ADAPT.A);
  { const sk = _c1.copy(fc).multiplyScalar(1.7).lerp(_c2.set('#3f5a6a'), 0.35 + k.night * 0.45), gr = sk.clone().multiplyScalar(0.16);   // sky-lit tops, darker sides
    hemi.color.copy(sk); hemi.groundColor.copy(gr); hemi.intensity = k.hem * (1 - rain * 0.12) * (STATE.indoor ? 0.22 : 1) * adapt; }
  // town lights
  const lamps = k.lamps, win = k.win, h = STATE.hour;
  const ease = dt > 0 ? 1 - Math.exp(-dt * 2.2) : 1, lampsOn = smooth(0.5, 1.0, lamps);   // street lamps are on a photocell: dusk, not mid-afternoon; levels ease instead of snapping
  U.windows.value = win; U.night.value = k.night;
  { const hh = ((h % 24) + 24) % 24; // share of households already in bed: lights go out from ~10 pm, the early risers come back on before dawn
    const bed = hh >= 21.5 ? smooth(21.5, 24, hh) * 0.82 : hh < 5.5 ? lerp(0.82, 0.9, smooth(1, 3.5, hh)) : lerp(0.9, 0.0, smooth(5.5, 7.5, hh));
    GLASSU.bed.value = bed; GLASSU.tv.value = isOnHours(h, [18.3, 25.8]) ? 1 : 0; }
  { const g = (a, b) => (isOnHours(h, [a, b]) ? 1 : 0.08), gv = GLASSU.groups.value; GLASSU.tgt = [g(8, 18), g(8, 21), g(10, 25), 1]; if (!GLASSU.cur) GLASSU.cur = GLASSU.tgt.slice(); for (let i = 0; i < 4; i++) GLASSU.cur[i] += (GLASSU.tgt[i] - GLASSU.cur[i]) * ease; gv.set(GLASSU.cur[0], GLASSU.cur[1], GLASSU.cur[2], GLASSU.cur[3]); } GLASSU.dayAmb.value = k.amb * 0.8; GLASSU.bright.value = lerp(1.2, 2.6, k.night);
  for (const a of LIGHTS.anchors) {
    let t = null;
    if (a.group === 'street') t = lampsOn;
    else if (a.group === 'shop') t = win > 0.3 && isOnHours(h, [16, 23.5]) ? 1 : 0;
    else if (a.group === 'always') t = 1;
    else if (a.group === 'gas') t = lampsOn;
    else if (a.group === 'diner') t = isOnHours(h, [6, 22]) ? 1 : 0.1;
    else if (a.group === 'porch') t = lampsOn > 0.3 && isOnHours(h, a.onRange || [17.5, 30.5]) ? 1 : 0;
    if (t !== null) a.level += (t - a.level) * ease;   // lamps warm up and go out over a second or so, they do not snap
  }
  for (const n of NEONS) {
    if (n.manual) continue; // a sign with a fault of its own (the motel's VACANCY) is driven by its owner
    n.onSm = (n.onSm ?? 0) + ((isOnHours(h, n.on) ? 1 : 0) - (n.onSm ?? 0)) * ease; const on = n.onSm; let f = 1;
    if (n.flicker > 0) { const t = U.time.value * 1.0 + n.phase; f = (Math.sin(t * 11.0) * Math.sin(t * 6.1 + 2.0) > 0.82) ? 0.08 : 1.0; f = lerp(1, f, n.flicker); }
    const day = 1 - k.night * 0.0; n.mat.uniforms.uOn.value = on * f * lerp(0.55, 1, Math.min(1, k.night + 0.3)) * day;
    if (n.anchor) n.anchor.level = on * f;
  }
  if (TOWN.emissiveMat) TOWN.emissiveMat.emissiveIntensity = lampsOn * 9;
  if (TOWN.fluorMat) TOWN.fluorMat.emissiveIntensity = lampsOn * 7;
  if (TOWN.bulbMat) { TOWN.bulbMat.emissiveIntensity = lampsOn * 2.6; TOWN.bulbEveMat.emissiveIntensity = lampsOn * 2.6 * (isOnHours(h, [17, 23.6]) ? 1 : 0); }
  if (TOWN.emissiveEveMat) TOWN.emissiveEveMat.emissiveIntensity = lampsOn * 9 * (isOnHours(h, [17, 23.6]) ? 1 : 0);
  if (CARMATS.tail) CARMATS.tail.emissiveIntensity = 0.0;
  // rain and wetness
  U.rain.value = rain;
  const wetTarget = rain > 0.03 ? clamp(0.55 + rain * 0.6, 0, 1) : Math.max(0.0, STATE.wet - dt * 0.002);
  STATE.wet = lerp(STATE.wet, Math.max(wetTarget, rain > 0.03 ? wetTarget : STATE.wet), Math.min(1, dt * 0.2));
  U.wet.value = STATE.wet; U.pudTh.value = lerp(0.66, 0.5, clamp(rain, 0, 1)) + (1 - STATE.wet) * 0.3;
  WINDU.strength.value = 0.35 + rain * 0.9;
  // lightning in heavy rain
  if (rain > 0.75) {
    STATE.nextFlash -= dt;
    if (STATE.nextFlash <= 0) { STATE.flashT = 0.45; STATE.nextFlash = rr(18, 55); AUDIO.thunder?.(rr(1.5, 5)); }
  }
  if (STATE.flashT > 0) { STATE.flashT -= dt; const t = STATE.flashT; STATE.flash = (t > 0.35 || (t > 0.12 && t < 0.2)) ? 1 : 0; } else STATE.flash = 0;
  SKYU.uFlash.value = STATE.flash;
  // grade
  if (gradePass) {
    const gu = gradePass.uniforms;
    gu.uSat.value = Math.min(1.05, k.sat * 1.12) * (1 - rain * 0.06); gu.uContrast.value = k.con; gu.uLift.value.set(...k.lift); gu.uGain.value.set(...k.gain);
    gu.uShadowTint.value.set(...k.sh); gu.uHighTint.value.set(...k.hi); gu.uVignette.value = k.vig; gu.uGrain.value = SETTINGS.grain ? 0.04 : 0.0;
  }
  VOL.density = 0.06 * fogMul * (0.6 + k.night * 0.6) * (1 + rain * 0.4) * (STATE.indoor ? 0.3 : 1);
  if (bloomPass) { bloomPass.strength = lerp(0.34, 0.6, k.night); bloomPass.threshold = lerp(1.15, 1.5, k.night); bloomPass.radius = 0.5; }
}

// ---------- rain streaks ----------
const RAIN = { mesh: null, mat: null, box: new THREE.Vector3(36, 24, 36), splash: null };
function buildRain() {
  if (RAIN.mesh) { scene.remove(RAIN.mesh); RAIN.mesh.geometry.dispose(); }
  const N = P().rain, base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const off = new Float32Array(N * 4), r = mulberry32(12); for (let i = 0; i < N; i++) { off[i * 4] = r(); off[i * 4 + 1] = r(); off[i * 4 + 2] = r(); off[i * 4 + 3] = r(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uBox: { value: RAIN.box }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(1.2, -9.5, 0.4) }, uLen: { value: 0.55 }, uWidth: { value: 0.0038 },
    uCount: { value: 0.5 }, uAmb: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLN: { value: 0 }, uPix: { value: 800 }, uAlpha: { value: 0.5 } }]);
  Object.assign(u, FOGU);
  RAIN.mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    vertexShader: `attribute vec4 aOff; uniform float uTime; uniform vec3 uBox; uniform vec3 uCam; uniform vec3 uVel; uniform float uLen; uniform float uWidth; uniform float uCount; uniform vec3 uAmb;
      uniform vec3 uLP[8]; uniform vec3 uLC[8]; uniform int uLN; uniform float uPix;
      varying vec2 vUv; varying vec3 vCol; varying float vA;
      
${THREE.ShaderChunk.fog_pars_vertex}

      void main() {
        float on = step( aOff.w, uCount );
        vec3 v = uVel * ( 0.85 + aOff.w * 0.3 );
        vec3 origin = uCam - uBox * 0.5;
        vec3 p = mod( aOff.xyz * uBox + v * uTime - origin, uBox ) + origin;
        vec3 dir = normalize( v );
        vec3 toCam = normalize( cameraPosition - p );
        vec3 side = normalize( cross( dir, toCam ) );
        float dist = length( cameraPosition - p );
        float w = uWidth; float pixW = w * uPix / dist; float aa = 1.0;
        if ( pixW < 1.0 ) { aa = max( pixW, 0.05 ); w = w / aa; }
        float len = uLen * ( 0.7 + aOff.w * 0.6 );
        vec3 transformed = p + side * position.x * w + dir * ( position.y + 0.5 ) * len;
        vUv = uv;
        vec3 c = uAmb;
        for ( int i = 0; i < 8; i ++ ) { if ( i >= uLN ) break; vec3 d = uLP[ i ] - p; c += uLC[ i ] / ( 1.0 + dot( d, d ) * 0.06 ); }
        vCol = c;
        vA = on * aa * smoothstep( 0.35, 1.4, dist ) * ( 1.0 - smoothstep( uBox.x * 0.38, uBox.x * 0.5, length( ( p - uCam ).xz ) ) );
        vec4 mvPosition = viewMatrix * vec4( transformed, 1.0 );
        gl_Position = projectionMatrix * mvPosition;
        
${THREE.ShaderChunk.fog_vertex}

      }`,
    fragmentShader: `uniform float uAlpha; varying vec2 vUv; varying vec3 vCol; varying float vA;
      
${THREE.ShaderChunk.fog_pars_fragment}

      void main() {
        float across = 1.0 - abs( vUv.x - 0.5 ) * 2.0;
        float along = smoothstep( 0.0, 0.3, vUv.y ) * smoothstep( 1.0, 0.55, vUv.y );
        float a = across * along * vA * uAlpha;
        float f = 0.0;
        #ifdef USE_FOG
          f = alrgarFog( vFogWorldPos );
        #endif
        gl_FragColor = vec4( vCol * a * ( 1.0 - f * 0.8 ), 1.0 );
      }` });
  RAIN.mesh = new THREE.Mesh(g, RAIN.mat); RAIN.mesh.frustumCulled = false; RAIN.mesh.layers.set(LAYER_RAIN); RAIN.mesh.renderOrder = 10; scene.add(RAIN.mesh);
  buildSplashes();
}
function updateRain(dt) {
  const u = RAIN.mat.uniforms, k = LOOK;
  u.uTime.value = U.time.value; u.uCam.value.copy(camera.position);
  u.uCount.value = clamp(STATE.rain * 1.15, 0, 1);
  u.uVel.value.set(U.wind.value.x * (0.6 + STATE.rain), -9.5, U.wind.value.y * (0.6 + STATE.rain));
  const fl = STATE.flash * 2.5;
  const ambL = (k.envI || 0.3) * 0.11 + fl; u.uAmb.value.set(ambL * 0.95, ambL, ambL * 1.02);
  u.uPix.value = (viewH * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); WIREU.uPix.value = u.uPix.value;
  u.uAlpha.value = 0.38;
  // nearest lights tint the drops
  const cp = camera.position; const list = LIGHTS.anchors.filter((a) => a.level > 0.01).map((a) => ({ a, d: a.pos.distanceToSquared(cp) })).sort((x, y) => x.d - y.d).slice(0, 8);
  list.forEach(({ a }, i) => { u.uLP.value[i].copy(a.pos); const s = anchorLevel(a) * Math.min(2.2, a.power * 0.004); u.uLC.value[i].set(a.color.r * s, a.color.g * s, a.color.b * s); });
  u.uLN.value = list.length;
  RAIN.mesh.visible = STATE.rain > 0.01;
  updateSplashes(dt);
}
// ---------- ground splashes (ring buffer, CPU-spawned on the real ground height) ----------
function buildSplashes() {
  const N = Math.round(P().rain / 30);
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) a[i * 4 + 3] = -100;
  const attr = new THREE.InstancedBufferAttribute(a, 4); attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aS', attr); g.instanceCount = N;
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uAmb: { value: new THREE.Vector3(0.1, 0.1, 0.1) } }]); Object.assign(u, FOGU);
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    vertexShader: `attribute vec4 aS; uniform float uTime; varying vec2 vUv; varying float vAge; 
${THREE.ShaderChunk.fog_pars_vertex}

      void main() { float age = ( uTime - aS.w ) / 0.3; vAge = age; vec3 c = aS.xyz; vec3 toCam = normalize( vec3( cameraPosition.x - c.x, 0.0, cameraPosition.z - c.z ) ); vec3 side = vec3( toCam.z, 0.0, - toCam.x );
        float s = 0.05 + 0.13 * clamp( age, 0.0, 1.0 ); vec3 transformed = c + side * position.x * s * 1.6 + vec3( 0.0, ( position.y + 0.5 ) * s, 0.0 );
        if ( age < 0.0 || age > 1.0 ) transformed = vec3( 0.0, - 1000.0, 0.0 );
        vUv = uv; vec4 mvPosition = viewMatrix * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition; 
${THREE.ShaderChunk.fog_vertex}
 }`,
    fragmentShader: `uniform vec3 uAmb; varying vec2 vUv; varying float vAge; 
${THREE.ShaderChunk.fog_pars_fragment}

      void main() { vec2 p = vUv - vec2( 0.5, 0.0 ); float r = length( p * vec2( 1.0, 1.4 ) ); float crown = smoothstep( 0.09, 0.0, abs( r - 0.38 * clamp( vAge * 1.6, 0.0, 1.0 ) ) ) * step( 0.02, p.y );
        float a = crown * ( 1.0 - vAge ) * 0.9; float f = 0.0;
        #ifdef USE_FOG
          f = alrgarFog( vFogWorldPos );
        #endif
        gl_FragColor = vec4( uAmb * 2.2 * a * ( 1.0 - f ), 1.0 ); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.layers.set(LAYER_RAIN); m.renderOrder = 11; scene.add(m);
  RAIN.splash = { mesh: m, mat, attr, N, head: 0, acc: 0 };
}
function updateSplashes(dt) {
  const S = RAIN.splash; if (!S) return; S.mat.uniforms.uTime.value = U.time.value; S.mat.uniforms.uAmb.value.copy(RAIN.mat.uniforms.uAmb.value).addScalar(LOOK.night > 0.5 ? 0.05 : 0);
  S.acc += dt * STATE.rain * S.N * 2.6; const n = Math.min(S.N, Math.floor(S.acc)); S.acc -= n;
  const a = S.attr.array, c = camera.position;
  for (let i = 0; i < n; i++) { const ang = rand() * 6.283, rad = Math.sqrt(rand()) * 15 + 0.6; const x = c.x + Math.cos(ang) * rad, z = c.z + Math.sin(ang) * rad;
    const k = S.head; S.head = (S.head + 1) % S.N; a[k * 4] = x; a[k * 4 + 1] = groundHeight(x, z) + 0.02; a[k * 4 + 2] = z; a[k * 4 + 3] = U.time.value - rand() * 0.05; }
  if (n) S.attr.needsUpdate = true;
  S.mesh.visible = STATE.rain > 0.02;
}

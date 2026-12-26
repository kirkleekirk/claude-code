
// =====================================================================================
// WEATHER AND TIME — time-of-day keyframes, rain, splashes, lightning, wetness
// =====================================================================================
const HOUR_SEC = 120;   // seconds per game hour: a day is 48 minutes
const STATE = { expMul: 1, indoor: false, hour: 17.6, rain: 0.6, fogExtra: 0.0, clockRun: false, wet: 0.9, flash: 0, nextFlash: 20, flashT: 0 };
// fog/skyZ/cloud: colours of the air, zenith and clouds. fogH/fogB: ground fog and even haze per metre. sunI: the overcast "key" from high up (soft shadows under cars, awnings and trees).
// gam: mid-tone weight of the grade (below 1 = deeper), con/sat: contrast and saturation, hem: moonlit/sky fill, amb: daylight inside windows.
const TOD = [
  { h: 0.0, ev: -5.85, fog: '#142021', fogH: 0.0075, fogB: 0.0011, skyZ: '#050809', cloud: '#0b1112', sunI: 0.05, sunCol: '#8aa0bf', elev: 58, envI: 0.22, exp: 1.55, lamps: 1, win: 0.7, night: 1, sat: 0.9, con: 1.08, gam: 0.97, lift: [0.002, 0.006, 0.009], gain: [1, 1, 1], sh: [0.9, 1.03, 1.06], hi: [1.06, 1.0, 0.9], vig: 0.45, hem: 14, amb: 0.0 },
  { h: 2.5, ev: -6.15, fog: '#121c1d', fogH: 0.013, fogB: 0.0018, skyZ: '#040607', cloud: '#090d0e', sunI: 0.04, sunCol: '#8aa0bf', elev: 58, envI: 0.18, exp: 1.45, lamps: 1, win: 0.3, night: 1, sat: 0.8, con: 1.1, gam: 0.95, lift: [0.002, 0.005, 0.008], gain: [1, 1, 1], sh: [0.9, 1.02, 1.06], hi: [1.04, 1.0, 0.92], vig: 0.5, hem: 12, amb: 0.0 },
  { h: 3.5, ev: -6.3, fog: '#111819', fogH: 0.025, fogB: 0.0026, skyZ: '#030505', cloud: '#080b0c', sunI: 0.03, sunCol: '#8aa0bf', elev: 58, envI: 0.15, exp: 1.4, lamps: 1, win: 0.2, night: 1, sat: 0.7, con: 1.12, gam: 0.95, lift: [0.002, 0.006, 0.008], gain: [1, 1, 1], sh: [0.9, 1.02, 1.05], hi: [1.02, 1.0, 0.95], vig: 0.55, hem: 11, amb: 0.0 },
  { h: 5.3, ev: -5.75, fog: '#1a2426', fogH: 0.011, fogB: 0.0014, skyZ: '#0b1012', cloud: '#141b1d', sunI: 0.08, sunCol: '#9aaac0', elev: 58, envI: 0.25, exp: 1.5, lamps: 1, win: 0.25, night: 0.95, sat: 0.82, con: 1.08, gam: 0.96, lift: [0.002, 0.006, 0.009], gain: [1, 1, 1], sh: [0.92, 1.02, 1.06], hi: [1.03, 1.0, 0.95], vig: 0.45, hem: 12, amb: 0.02 },
  { h: 6.6, ev: -4.95, fog: '#48545b', fogH: 0.006, fogB: 0.0009, skyZ: '#36424c', cloud: '#46525a', sunI: 0.5, sunCol: '#b9c3d0', elev: 62, envI: 0.6, exp: 1.45, lamps: 0.6, win: 0.5, night: 0.4, sat: 0.94, con: 1.16, gam: 0.9, lift: [0.002, 0.004, 0.006], gain: [1, 1, 1], sh: [0.94, 1.0, 1.05], hi: [1.0, 1.0, 0.98], vig: 0.38, hem: 6, amb: 0.1 },
  { h: 8.0, ev: -3.5, fog: '#82888b', fogH: 0.0012, fogB: 0.00026, skyZ: '#9ca2a6', cloud: '#80868a', sunI: 1.15, sunCol: '#dfe6ea', elev: 64, envI: 0.96, exp: 1.62, lamps: 0, win: 0.45, night: 0, sat: 1.08, con: 1.38, gam: 0.86, lift: [0.0, 0.001, 0.002], gain: [1, 1, 1], sh: [0.96, 1.0, 1.04], hi: [1.01, 1.0, 0.99], vig: 0.3, hem: 0.8, amb: 0.16 },
  { h: 12.0, ev: -3.3, fog: '#92979a', fogH: 0.0007, fogB: 0.00018, skyZ: '#b7bbbe', cloud: '#959a9d', sunI: 1.5, sunCol: '#eaeff1', elev: 68, envI: 0.98, exp: 1.55, lamps: 0, win: 0.35, night: 0, sat: 1.08, con: 1.4, gam: 0.85, lift: [0.0, 0.001, 0.002], gain: [1, 1, 1], sh: [0.96, 1.0, 1.04], hi: [1.01, 1.0, 0.99], vig: 0.28, hem: 0.3, amb: 0.18 },
  { h: 15.8, ev: -3.55, fog: '#83888b', fogH: 0.0009, fogB: 0.00022, skyZ: '#9da1a5', cloud: '#81868a', sunI: 1.15, sunCol: '#e6e6e0', elev: 64, envI: 0.96, exp: 1.68, lamps: 0, win: 0.5, night: 0, sat: 1.07, con: 1.4, gam: 0.85, lift: [0.0, 0.001, 0.002], gain: [1, 1, 1], sh: [0.96, 1.0, 1.04], hi: [1.015, 1.0, 0.985], vig: 0.3, hem: 0.4, amb: 0.16 },
  { h: 16.7, ev: -4.15, fog: '#69747a', fogH: 0.0013, fogB: 0.0003, skyZ: '#76818a', cloud: '#687279', sunI: 0.9, sunCol: '#dcd8cf', elev: 63, envI: 0.87, exp: 1.72, lamps: 0.3, win: 0.7, night: 0.1, sat: 1.06, con: 1.36, gam: 0.86, lift: [0.0, 0.002, 0.004], gain: [1, 1, 1], sh: [0.93, 1.0, 1.06], hi: [1.025, 1.0, 0.965], vig: 0.33, hem: 0.9, amb: 0.14 },
  { h: 17.2, ev: -4.65, fog: '#4c585f', fogH: 0.0021, fogB: 0.00045, skyZ: '#3a4652', cloud: '#48545d', sunI: 0.55, sunCol: '#cdc3b6', elev: 62, envI: 0.69, exp: 1.9, lamps: 1, win: 0.9, night: 0.35, sat: 1.0, con: 1.33, gam: 0.87, lift: [0.001, 0.003, 0.005], gain: [1, 1, 1], sh: [0.92, 1.0, 1.07], hi: [1.06, 1.0, 0.9], vig: 0.38, hem: 2.2, amb: 0.1 },
  { h: 18.6, ev: -5.35, fog: '#212d34', fogH: 0.0046, fogB: 0.0008, skyZ: '#121a21', cloud: '#1c252c', sunI: 0.14, sunCol: '#8fa0b8', elev: 58, envI: 0.32, exp: 1.6, lamps: 1, win: 0.95, night: 0.8, sat: 0.94, con: 1.16, gam: 0.95, lift: [0.002, 0.006, 0.009], gain: [1, 1, 1], sh: [0.9, 1.02, 1.07], hi: [1.07, 1.0, 0.9], vig: 0.42, hem: 12, amb: 0.03 },
  { h: 21.0, ev: -5.8, fog: '#152021', fogH: 0.0075, fogB: 0.0011, skyZ: '#060909', cloud: '#0c1213', sunI: 0.06, sunCol: '#8aa0bf', elev: 58, envI: 0.24, exp: 1.55, lamps: 1, win: 0.85, night: 1, sat: 0.9, con: 1.08, gam: 0.97, lift: [0.002, 0.006, 0.009], gain: [1, 1, 1], sh: [0.9, 1.03, 1.06], hi: [1.06, 1.0, 0.9], vig: 0.45, hem: 14, amb: 0.0 },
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
function isOnHours(h, on) { const a = on[0], b = on[1]; return (h >= a && h < b) || (h + 24 >= a && h + 24 < b); }

const LOOK = {}; // current derived look, used by other systems
const ADAPT = { t: 0, A: 0, target: 0 };
function applyTimeAndWeather(dt) {
  if (STATE.clockRun && !TITLE.on) passTime(dt / HOUR_SEC);
  const k = sampleTOD(STATE.hour), rain = STATE.rain;
  Object.assign(LOOK, k);
  // fog
  const fogMul = (1 + rain * (0.5 + (1 - k.night) * 0.2)) * (1 + STATE.fogExtra * 4.0) * (STATE.fogScale ?? 1) * (STATE.indoor ? 0.28 : 1); // indoors the air is clear; the fog stays outside the glass
  const fc = k.fog.clone();
  const gloom = 1 - 0.3 * smooth(0, 0.8, rain) * (1 - k.night);   // rain clouds: the whole sky darkens by day
  fc.multiplyScalar(gloom); k.skyZ.multiplyScalar(gloom); k.cloud.multiplyScalar(gloom);
  scene.fog.color.copy(fc); scene.fog.density = k.fogB * fogMul;
  FOGU.uHFog.value.x = k.fogH * fogMul; FOGU.uHFog.value.y = 0.032; FOGU.uHFog.value.z = 0.0; FOGU.uHFog.value.w = 1.5;
  SKYU.uFogCol.value.copy(scene.fog.color); SKYU.uHF.value.set(FOGU.uHFog.value.x, FOGU.uHFog.value.y); SKYU.uCamY.value = camera.position.y;
  FOGU.uHFog2.value.x = 0.55; FOGU.uHFog2.value.y = U.time.value; FOGU.uHFog2.value.z = lerp(78, 34, smooth(0, 0.7, rain) * 0.8 + STATE.fogExtra * 0.5); FOGU.uHFog2.value.w = (STATE.fogScale ?? 1) < 0.5 ? 0 : (0.55 + 0.4 * smooth(0, 0.6, rain)) * (1 - 0.35 * k.night);   // low cloud sits on the hilltops
  // sky
  SKYU.uHorizon.value.copy(fc); SKYU.uZenith.value.copy(k.skyZ).lerp(fc, rain * 0.3); SKYU.uCloudCol.value.copy(k.cloud).lerp(fc, 0.2);
  SKYU.uCloud.value = 0.65 + rain * 0.3; SKYU.uNight.value = k.night; edgeFog();
  SKYU.uGlowCol.value.setRGB(0.07, 0.045, 0.02).multiplyScalar(1 + rain);
  // sun / moon
  const el = THREE.MathUtils.degToRad(k.elev), az = THREE.MathUtils.degToRad(215);
  _shTmp.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  sun.position.copy(sun.target.position).addScaledVector(_shTmp, 200);
  sun.color.copy(k.sunCol); sun.intensity = k.sunI * gloom + STATE.flash * 6;
  if (sun.shadow) sun.shadow.intensity = 0.74;
  scene.environmentIntensity = k.envI * (STATE.indoor ? 0.4 : 1);
  STATE.expMul = lerp(STATE.expMul, STATE.indoor ? 0.66 : 1.0, 1 - Math.exp(-dt * 1.6));   // the eye adapts: a lit room is not judged by the dusk outside
  renderer.toneMappingExposure = k.exp * STATE.expMul; EYE.target = k.ev - (STATE.indoor ? 0.5 : 0);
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
  const lamps = k.lamps, win = Math.min(1, k.win + 0.25 * rain * (1 - k.night)), h = STATE.hour;
  const ease = dt > 0 ? 1 - Math.exp(-dt * 2.2) : 1, lampsOn = smooth(0.5, 1.0, lamps);   // street lamps are on a photocell: dusk, not mid-afternoon; levels ease instead of snapping
  U.windows.value = win; U.night.value = k.night;
  { const hh = ((h % 24) + 24) % 24; // share of households already in bed: lights go out from ~10 pm, the early risers come back on before dawn
    const bed = hh >= 21.5 ? smooth(21.5, 24, hh) * 0.82 : hh < 5.5 ? lerp(0.82, 0.9, smooth(1, 3.5, hh)) : lerp(0.9, 0.0, smooth(5.5, 7.5, hh));
    GLASSU.bed.value = bed; GLASSU.tv.value = isOnHours(h, [18.3, 25.8]) ? 1 : 0; }
  { const g = (a, b) => (isOnHours(h, [a, b]) ? 1 : 0.08), gv = GLASSU.groups.value; GLASSU.tgt = [g(8, 18), g(8, 21), g(10, 25), 1]; if (!GLASSU.cur) GLASSU.cur = GLASSU.tgt.slice(); for (let i = 0; i < 4; i++) GLASSU.cur[i] += (GLASSU.tgt[i] - GLASSU.cur[i]) * ease; gv.set(GLASSU.cur[0], GLASSU.cur[1], GLASSU.cur[2], GLASSU.cur[3]); } GLASSU.bright.value = lerp(GLASSU.lamp[0], GLASSU.lamp[1], k.night);
  for (const a of LIGHTS.anchors) {
    let t = null;
    if (a.group === 'street') t = lampsOn;
    else if (a.group === 'shop') t = win > 0.3 && isOnHours(h, [16, 23.5]) ? 1 : 0;
    else if (a.group === 'always') t = 1;
    else if (a.group === 'gas') t = lampsOn;
    else if (a.group === 'diner') { if (DINER.blink !== null) a.level = DINER.blink; else t = isOnHours(h, [6, 22]) ? 1 : 0.1; }
    else if (a.group === 'porch') t = lampsOn > 0.3 && isOnHours(h, a.onRange || [17.5, 30.5]) ? 1 : 0;
    if (a.mute) { if (t !== null) t = 0; else a.level = 0; }   // put away or dead
    if (t !== null) { a.level += (t - a.level) * ease; if (t === 0 && a.level < 0.004) a.level = 0; }   // lamps warm up and go out over a second or so, they do not snap
  }
  for (const n of NEONS) {
    if (n.manual) continue; // a sign with a fault of its own (the motel's VACANCY) is driven by its owner
    n.onSm = (n.onSm ?? 0) + ((isOnHours(h, n.on) ? 1 : 0) - (n.onSm ?? 0)) * ease; const on = n.onSm * (n.dim ? n.dim() : 1); let f = 1;
    if (n.flicker > 0) { const t = U.time.value * 1.0 + n.phase; f = (Math.sin(t * 11.0) * Math.sin(t * 6.1 + 2.0) > 0.82) ? 0.08 : 1.0; f = lerp(1, f, n.flicker); }
    const day = 1 - k.night * 0.0; n.mat.uniforms.uOn.value = on * f * lerp(0.55, 1, Math.min(1, k.night + 0.3)) * day;
    if (n.anchor) n.anchor.level = on * f * lerp(0.25, 1, smooth(0, 0.45, k.night));   // daylight drowns most of a tube's light
  }
  if (TOWN.emissiveMat) TOWN.emissiveMat.emissiveIntensity = lampsOn * 9;
  if (TOWN.fluorMat) TOWN.fluorMat.emissiveIntensity = lampsOn * 7;
  if (TOWN.bulbMat) { TOWN.bulbMat.emissiveIntensity = lampsOn * 2.6; TOWN.bulbEveMat.emissiveIntensity = lampsOn * 2.6 * (isOnHours(h, [17, 23.6]) ? 1 : 0); }
  if (TOWN.emissiveEveMat) TOWN.emissiveEveMat.emissiveIntensity = lampsOn * 9 * (isOnHours(h, [17, 23.6]) ? 1 : 0);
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
    gu.uSat.value = k.sat; gu.uDim.value = STATE.indoor ? 0 : smooth(0.3, 0.95, k.night); { const wd = smooth(0, 0.35, rain) * (1 - k.night) * (STATE.indoor ? 0 : 1); gu.uContrast.value = k.con + 0.1 * wd; gu.uGamma.value.setScalar((k.gam - 0.03 * wd) * (1 + 0.3 * SETTINGS.bright)); }   // rain washes the haze out of the air: wet things are dark and clear
    gu.uShadowTint.value.set(...k.sh); gu.uHighTint.value.set(...k.hi); gu.uVignette.value = k.vig; gu.uGrain.value = SETTINGS.grain ? 0.04 : 0.0;
  }
  VOL.density = 0.06 * fogMul * (0.6 + k.night * 0.6) * (1 + rain * 0.4) * (STATE.indoor ? 0.3 : 1);
  if (bloomPass) { bloomPass.strength = lerp(0.34, 0.6, k.night) * lampGlare(); bloomPass.threshold = lerp(1.15, 1.5, k.night); bloomPass.radius = 0.5; }
}

// ---------- rain streaks ----------
const RAIN = { mesh: null, mat: null, box: new THREE.Vector3(36, 24, 36), splash: null };
// ---------- roofs the rain stops at: porches, awnings, canopies, rooms you can walk into ----------
const DRY = { list: [], near: [], at: new THREE.Vector3(1e9, 0, 0), a: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, b: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, n: { value: 0 } };
function dryBox(F, x0, x1, z0, z1, y) { const c = F.P((x0 + x1) / 2, y, (z0 + z1) / 2); DRY.list.push({ cx: c.x, cz: c.z, y: c.y, hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2, c: Math.cos(F.ry), s: Math.sin(F.ry) }); }   // y: underside of the roof, in the frame's own height
function updateDry(p) {   // the eight nearest go to the rain shader
  if (STORY.cab > 0 && STORY.dry) { const q = STORY.dry, i = Math.min(7, DRY.near.length); DRY.a.value[i].set(q[0], q[1], q[2], q[3]); DRY.b.value[i].set(q[4], q[5], q[6], 0); DRY.n.value = i + 1; DRY.car = true; } else if (DRIVE.inside) { const D = DRIVE, i = Math.min(7, DRY.near.length); DRY.a.value[i].set(D.p.x - Math.sin(D.yaw) * 0.45, D.p.z - Math.cos(D.yaw) * 0.45, 0.8, 1.15); DRY.b.value[i].set(Math.cos(D.yaw), Math.sin(D.yaw), D.p.y + 1.32, 0); DRY.n.value = i + 1; DRY.car = true; } else if (DRY.car) { DRY.car = false; DRY.at.set(1e9, 0, 0); }   // it does not rain inside the Deacon
  if (p.distanceToSquared(DRY.at) < 0.4) return; DRY.at.copy(p); const far = (o) => { const r = Math.max(o.hx, o.hz); return Math.hypot(Math.max(0, Math.abs(o.cx - p.x) - r), Math.max(0, Math.abs(o.cz - p.z) - r)); };
  DRY.near = DRY.list.map((o) => [o, far(o)]).filter((q) => q[1] < 20).sort((u, v) => u[1] - v[1]).slice(0, 8).map((q) => q[0]); DRY.near.forEach((o, i) => { DRY.a.value[i].set(o.cx, o.cz, o.hx, o.hz); DRY.b.value[i].set(o.c, o.s, o.y, 0); }); DRY.n.value = Math.max(DRY.near.length, DRY.car ? DRY.n.value : 0);
}
const isDry = (x, y, z) => DRY.near.some((o) => { const dx = x - o.cx, dz = z - o.cz; return y < o.y && Math.abs(dx * o.c - dz * o.s) < o.hx && Math.abs(dx * o.s + dz * o.c) < o.hz; });
function buildRain() {
  if (RAIN.mesh) { scene.remove(RAIN.mesh); RAIN.mesh.geometry.dispose(); }
  const N = P().rain, base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const off = new Float32Array(N * 4), r = mulberry32(12); for (let i = 0; i < N; i++) { off[i * 4] = r(); off[i * 4 + 1] = r(); off[i * 4 + 2] = r(); off[i * 4 + 3] = r(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uBox: { value: RAIN.box }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(1.2, -9.5, 0.4) }, uGo: { value: new THREE.Vector3() }, uLen: { value: 0.55 }, uWidth: { value: 0.0038 },
    uCount: { value: 0.5 }, uAmb: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLN: { value: 0 }, uPix: { value: 800 }, uAlpha: { value: 0.5 } }]);
  Object.assign(u, FOGU, { uDryA: DRY.a, uDryB: DRY.b, uDryN: DRY.n });
  RAIN.mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    vertexShader: `attribute vec4 aOff; uniform float uTime; uniform vec3 uBox; uniform vec3 uCam; uniform vec3 uVel, uGo; uniform float uLen; uniform float uWidth; uniform float uCount; uniform vec3 uAmb;
      uniform vec3 uLP[8]; uniform vec3 uLC[8]; uniform int uLN; uniform float uPix; uniform vec4 uDryA[8], uDryB[8]; uniform int uDryN;
      varying vec2 vUv; varying vec3 vCol; varying float vA;
      
${THREE.ShaderChunk.fog_pars_vertex}

      void main() {
        float on = step( aOff.w, uCount );
        vec3 v = uVel * ( 0.85 + aOff.w * 0.3 );
        vec3 origin = uCam - uBox * 0.5;
        vec3 p = mod( aOff.xyz * uBox + v * uTime - origin, uBox ) + origin;
        for ( int i = 0; i < 8; i ++ ) { if ( i >= uDryN ) break; vec2 d = p.xz - uDryA[ i ].xy; vec4 b = uDryB[ i ]; if ( p.y < b.z && abs( d.x * b.x - d.y * b.y ) < uDryA[ i ].z && abs( d.x * b.y + d.y * b.x ) < uDryA[ i ].w ) on = 0.0; }
        vec3 rel = v - uGo, dir = normalize( rel );   /* seen from a moving car it comes at you */
        vec3 toCam = normalize( cameraPosition - p );
        vec3 side = normalize( cross( dir, toCam ) );
        float dist = length( cameraPosition - p );
        float w = uWidth; float pixW = w * uPix / dist; float aa = 1.0;
        if ( pixW < 1.0 ) { aa = max( pixW, 0.05 ); w = w / aa; }
        float len = uLen * ( 0.7 + aOff.w * 0.6 ) * min( 2.2, length( rel ) / length( v ) );
        vec3 transformed = p + side * position.x * w + dir * ( position.y + 0.5 ) * len;
        vUv = uv;
        vec3 c = uAmb;
        for ( int i = 0; i < 8; i ++ ) { if ( i >= uLN ) break; vec3 d = uLP[ i ] - p; c += uLC[ i ] / ( 1.0 + dot( d, d ) * 0.06 ); }
        vCol = c;
        vA = ( on * aa * smoothstep( 0.35, 1.4, dist ) * ( 1.0 - smoothstep( uBox.x * 0.38, uBox.x * 0.5, length( ( p - uCam ).xz ) ) ) ) * smoothstep( 0.7, 3.2, length( cameraPosition - transformed ) );   // a drop right at the lens is a blur, not a white wire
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
  updateDry(camera.position); u.uTime.value = U.time.value; u.uCam.value.copy(camera.position);
  u.uCount.value = clamp(STATE.rain * 1.15, 0, 1);
  u.uVel.value.set(U.wind.value.x * (0.6 + STATE.rain), -9.5, U.wind.value.y * (0.6 + STATE.rain));
  if (DRIVE.on) u.uGo.value.copy(DRIVE.v); else u.uGo.value.set(0, 0, 0); const fl = STATE.flash * 2.5;
  const ambL = (k.envI || 0.3) * 0.11 + fl; u.uAmb.value.set(ambL * 0.95, ambL, ambL * 1.02);
  u.uPix.value = (viewH * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); WIREU.uPix.value = u.uPix.value; GLASSU.pix.value = 1 / u.uPix.value;
  u.uAlpha.value = 0.38;
  // nearest lights tint the drops
  const cp = camera.position; if ((RAIN.wait = (RAIN.wait || 0) - dt) <= 0 || dt >= 0.1) { RAIN.wait = 0.15; RAIN.lamps = LIGHTS.anchors.filter((a) => a.level > 0.01).map((a) => ({ a, d: a.pos.distanceToSquared(cp) })).sort((x, y) => x.d - y.d).slice(0, 8); } const list = RAIN.lamps;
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
    const gy = groundHeight(x, z), k = S.head; if (isDry(x, gy, z)) continue; S.head = (S.head + 1) % S.N; a[k * 4] = x; a[k * 4 + 1] = gy + 0.02; a[k * 4 + 2] = z; a[k * 4 + 3] = U.time.value - rand() * 0.05; }
  if (n) S.attr.needsUpdate = true;
  S.mesh.visible = STATE.rain > 0.02;
}

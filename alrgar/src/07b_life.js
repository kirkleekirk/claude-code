
// =====================================================================================
// LIFE — traffic with headlights, chimney smoke, crows and gulls, harbor sounds, zone names
// =====================================================================================
const TRAFFIC = { routes: [], cars: [], pool: [], timer: 0 };
function routeFrom(parts, speed, name, loop = false) {
  const P = [];
  for (const [id, rev, cut] of parts) {
    let S;
    if (id === 'main') { S = []; for (let z = 200; z >= -200; z -= 4) S.push({ x: 0, y: 0, z }); }
    else S = ROADS.find((r) => r.spec.id === id).S.map((q) => ({ x: q.x, y: q.y, z: q.z }));
    if (rev) S = S.slice().reverse();
    const near = (pt) => { let bi = 0, bd = 1e9; S.forEach((q, i) => { const d = Math.hypot(q.x - pt[0], q.z - pt[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
    if (cut && cut.from) S = S.slice(near(cut.from)); if (cut && cut.to) S = S.slice(0, near(cut.to) + 1);
    if (P.length) S = S.slice(1);
    P.push(...S);
  }
  if (loop) P.push({ ...P[0] });
  let s = 0; P[0].s = 0; for (let i = 1; i < P.length; i++) { s += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); P[i].s = s; }
  return { P, len: s, speed, name, loop };
}
function routeAt(rt, s, out) { // position and direction at distance s
  const P = rt.P; let lo = 0, hi = P.length - 1; s = clamp(s, 0, rt.len);
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; }
  const a = P[lo], b = P[hi], t = (s - a.s) / Math.max(1e-3, b.s - a.s);
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t);
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; out.dx = (b.x - a.x) / l; out.dz = (b.z - a.z) / l; out.dy = (b.y - a.y) / l; return out;
}
function buildTraffic() {
  const R = TRAFFIC.routes;
  R.push(routeFrom([['main', false], ['hwyN', false, { to: [16, -437] }], ['loop', true], ['hwyS', true, { from: [-4, 300] }]], 13, 'Highway 9', true));
  R.push(routeFrom([['front', false], ['harbor', true], ['hwyS', true, { from: [2, 258] }], ['main', false], ['hwyN', false, { to: [140, -500] }]], 11, 'Front Street', true));
  R.push(routeFrom([['water', false]], 10, 'Water Street'));
  R.push(routeFrom([['hemlock', false]], 10, 'Hemlock Street'));
  R.push(routeFrom([['main', false], ['hwyN', false, { to: [16, -437] }], ['loop', true], ['hwyS', true, { from: [-4, 300] }]], 14, 'Loop Road', true));
  R.push(routeFrom([['cedar', false]], 9, 'Cedar Street'));
  const types = ['sedan', 'sedan', 'truck', 'sedan', 'truck', 'sedan', 'sedan', 'truck', 'sedan', 'sedan', 'sedan', 'truck'];
  types.forEach((t, i) => TRAFFIC.pool.push(carMover(t, i === 0 ? 0xd8d8d2 : CAR_PAINTS[(i * 5 + 2) % CAR_PAINTS.length], i)));
  const r = mulberry32(777);
  TRAFFIC.pool.forEach((mesh, i) => {
    const head = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -0.1, 1), color: new THREE.Color(1.0, 0.86, 0.62), power: 420, angle: 0.5, penumbra: 0.75, distance: 40, glow: 0.12, kind: 'head', group: 'car' });
    const tail = addAnchor({ pos: new THREE.Vector3(), color: new THREE.Color(1.0, 0.08, 0.04), power: 6, distance: 7, glow: 0.12, kind: 'tail', group: 'car' });
    const rt = (i % R.length);
    TRAFFIC.cars.push({ mesh, head, tail, rt, dir: r() < 0.5 ? 1 : -1, s: r() * R[rt].len, v: R[rt].speed, vmax: R[rt].speed * (0.85 + r() * 0.3), wait: 0, p: {} });
  });
}
const _tq = new THREE.Quaternion(), _te = new THREE.Euler();
function updateTraffic(dt) {
  if (!TRAFFIC.cars.length) return;
  const k = LOOK, lightsOn = (k.lamps ?? 0) > 0.12 || STATE.rain > 0.5 || STATE.fogExtra > 0.4;
  const h = STATE.hour, want = Math.round(isOnHours(h, [7, 19]) ? 12 : isOnHours(h, [19, 23.5]) ? 7 : isOnHours(h, [5, 7]) ? 5 : 3);
  const cam = camera.position;
  TRAFFIC.cars.forEach((c, i) => {
    const rt = TRAFFIC.routes[c.rt];
    // cars join and leave the roads out of sight: a car only appears or vanishes more than 90 m from the camera
    const far = !c.mesh.visible || c.mesh.position.distanceToSquared(cam) > 90 * 90;
    if (i < want) { if (!c.act && far) c.act = true; } else if (c.act && far) c.act = false;
    if (!c.act) { c.mesh.visible = false; c.head.level = 0; c.tail.level = 0; return; }
    // keep distance from the car ahead on the same route and direction
    let vt = c.vmax;
    for (const o of TRAFFIC.cars) { if (o === c || o.rt !== c.rt || o.dir !== c.dir || !o.mesh.visible) continue; const ahead = (o.s - c.s) * c.dir; if (ahead > 0 && ahead < 16) vt = Math.min(vt, o.v * (ahead < 9 ? 0.4 : 0.95)); }
    let x, z, dx, dz, p;
    if (c.turnT > 0) { // a U-turn at the end of a street: pull forward, swing across to the other lane, come back the other way
      c.turnT -= dt; const k = smooth(0, 1, 1 - Math.max(0, c.turnT) / 2.6); p = routeAt(rt, c.s, c.p);
      const ax = p.dx * c.dir, az = p.dz * c.dir, lane = 1.75 * Math.cos(Math.PI * k), fwd = Math.sin(Math.PI * k) * 3.2, a = Math.atan2(ax, az) + Math.PI * k;
      x = p.x - az * lane + ax * fwd; z = p.z + ax * lane + az * fwd; dx = Math.sin(a); dz = Math.cos(a);
      if (c.turnT <= 0) { c.dir *= -1; c.v = 1.5; }
    } else {
      c.v = lerp(c.v, vt, Math.min(1, dt * 1.5)); c.s += c.v * dt * c.dir;
      if (c.s < 0 || c.s > rt.len) { if (rt.loop) c.s = (c.s % rt.len + rt.len) % rt.len; else { c.s = clamp(c.s, 0, rt.len); c.turnT = 2.6; c.v = 0; } }
      p = routeAt(rt, c.s, c.p); dx = p.dx * c.dir; dz = p.dz * c.dir;
      let off = 0;   // someone is standing in the road: ease off and steer around them, toward whichever side is closer
      { const lx = p.x - dz * 1.75, lz = p.z + dx * 1.75, ex = cam.x - lx, ez = cam.z - lz, ahead = ex * dx + ez * dz, side = ex * -dz + ez * dx, low = cam.y - p.y < 3.2;   // side > 0: they are to the right of the lane centre
        if (low && ahead > -4 && ahead < 26 && Math.abs(side) < 2.3) { off = side > -0.35 ? side - 2.3 : side + 2.3; if (off > 1.3) off = side - 2.3; c.v = Math.min(c.v, lerp(c.v, ahead < 14 ? 4 : 7, Math.min(1, dt * 2.5))); } }
      c.off = lerp(c.off || 0, off, 1 - Math.exp(-dt * (off ? 2.6 : 0.9)));
      const slew = (c.off - (c.offP ?? c.off)) / Math.max(dt, 1e-3) / Math.max(c.v, 3); c.offP = c.off;
      x = p.x - dz * (1.75 + c.off); z = p.z + dx * (1.75 + c.off);              // drive on the right
      if (Math.abs(slew) > 1e-3) { const a = clamp(slew, -0.35, 0.35), nx = dx - dz * a, nz = dz + dx * a, nl = Math.hypot(nx, nz); dx = nx / nl; dz = nz / nl; }   // the nose follows the swerve
    }
    const y = (Math.abs(x) < 8 && z > -205 && z < 205) ? 0.03 : groundHeight(x, z) + 0.02;
    c.mesh.visible = true; c.mesh.position.set(x, y, z);
    _te.set(c.turnT > 0 ? 0 : -Math.atan(p.dy * c.dir), Math.atan2(dx, dz), 0, 'YXZ'); c.mesh.quaternion.setFromEuler(_te);
    { const rec = c.mesh.userData.car, yaw = Math.atan2(dx, dz); let dy = yaw - (c.yawP ?? yaw); if (dy > Math.PI) dy -= 6.2832; if (dy < -Math.PI) dy += 6.2832; c.yawP = yaw; const vv = c.turnT > 0 ? 3 : c.v, acc = (c.v - (c.vP ?? c.v)) / Math.max(dt, 1e-3); c.vP = c.v;
      rec.spin = (rec.spin + vv * dt / CARK[rec.kind].wr) % 6.2832; rec.steer = lerp(rec.steer, clamp(dy / Math.max(dt, 1e-3) * 2.9 / Math.max(vv, 2), -0.55, 0.55), Math.min(1, dt * 5));
      c.brake = lerp(c.brake || 0, acc < -0.5 || c.turnT > 0 ? 1 : 0, Math.min(1, dt * 6)); rec.lamp[0] = lightsOn ? 4 : 0; rec.lamp[1] = (lightsOn ? 1.1 : 0) + c.brake * 2.4; rec.lamp[2] = c.turnT > 0 && U.time.value % 0.8 < 0.4 ? 2.6 : 0; }
    c.head.pos.set(x + dx * 2.7, y + 0.72, z + dz * 2.7); c.head.dir.set(dx, -0.12, dz).normalize();
    { const tx = cam.x - x, tz = cam.z - z, tl = Math.hypot(tx, tz) + 1e-3, face = smooth(0.55, 0.97, (tx * dx + tz * dz) / tl) * smooth(60, 14, tl); c.head.level = lightsOn ? 1 - 0.78 * face : 0; }   // dipped beams: an oncoming car dazzles, it does not flood the road white
    c.tail.pos.set(x - dx * 2.8, y + 0.75, z - dz * 2.8); c.tail.level = lightsOn ? 1 : 0;
    if (c.sheriff) { const tt = U.time.value, flash = (LOOK.night ?? 0) > 0.4 && Math.floor(tt / 75) % 3 === 0, ph = Math.sin(tt * 11) > 0;
      c.barR.material.emissiveIntensity = flash && ph ? 8 : 0.0; c.barB.material.emissiveIntensity = flash && !ph ? 8 : 0.0;
      c.red.pos.set(x - dz * 0.3, y + 1.7, z + dx * 0.3); c.blue.pos.set(x + dz * 0.3, y + 1.7, z - dx * 0.3); c.red.level = flash && ph ? 1 : 0; c.blue.level = flash && !ph ? 1 : 0; }
  });
}
// ---------- chimney smoke and steam: torn wisps that take the colour of the air behind them ----------
const SMOKE = { mesh: null, srcs: [], timer: 0, N: 12, mat: null };   // a source is a Vector3; .steam = 1 for white steam, .big = how much larger the plume is
function makeSmokeTex() {   // four different wisps: red the density, green which side of it the sky lights
  const T = 128, S = T * 2, c = mkCanvas(S), g = c.getContext('2d'), im = g.createImageData(S, S), D = new Float32Array(T * T);
  for (let k = 0; k < 4; k++) {
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const u = x / T * 2 - 1, v = y / T * 2 - 1, wx = fbm(x * 0.03, y * 0.03, 3, 40 + k) - 0.5, wy = fbm(x * 0.03, y * 0.03, 3, 60 + k) - 0.5, r = Math.hypot(u + wx * 0.7, v + wy * 0.7), n = fbm(x * 0.055 + wx * 2.5, y * 0.055 + wy * 2.5, 5, 80 + k * 7); D[y * T + x] = clamp((1 - r * 1.12) * 1.25, 0, 1) * clamp(0.1 + 1.5 * (n - 0.16), 0, 1) * smooth(1.0, 0.82, Math.max(Math.abs(u), Math.abs(v))); }
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const d = D[y * T + x], up = D[Math.max(0, y - 7) * T + Math.max(0, x - 3)], i = ((y + (k >> 1) * T) * S + x + (k & 1) * T) * 4; im.data[i] = d * 255; im.data[i + 1] = clamp(0.55 + (d - up) * 1.3, 0, 1) * 255; im.data[i + 2] = 0; im.data[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0); const t = toTex(c, { srgb: false, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function buildSmoke() {
  if (SETTINGS.preset === 'low') SMOKE.N = 8;
  const mat = SMOKE.mat = new THREE.MeshBasicMaterial({ map: makeSmokeTex(), transparent: true, depthWrite: false, color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = ( uv + vec2( mod( float( gl_InstanceID ), 2.0 ), mod( floor( float( gl_InstanceID ) / 2.0 ), 2.0 ) ) ) * 0.5;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `vec4 px = texture2D( map, vMapUv );   // vColor: strength, age, steam
      diffuseColor.a = vColor.r * smoothstep( vColor.g * 0.62, vColor.g * 0.62 + 0.5, px.r * 1.25 );
      diffuseColor.rgb *= mix( vec3( 0.66, 0.69, 0.74 ), vec3( 1.5 ), vColor.b ) * mix( 0.7, 1.12, px.g );`); };
  mat.customProgramCacheKey = () => 'smoke2';
  const n = 64 * SMOKE.N; SMOKE.mesh = new THREE.InstancedMesh(quadGeo(1, 1, 1, 0, 0, 1, 1), mat, n); SMOKE.mesh.frustumCulled = false; SMOKE.mesh.count = 0; SMOKE.mesh.renderOrder = 3;
  SMOKE.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(SMOKE.mesh);
}
const _sm = new THREE.Matrix4(), _sp = new THREE.Vector3(), _ss = new THREE.Vector3(), _sc = new THREE.Color(), _sq = new THREE.Quaternion(), _sr = new THREE.Quaternion(), _sz = new THREE.Vector3(0, 0, 1);
function updateSmoke(dt) {
  if (!SMOKE.mesh) return;
  SMOKE.timer -= dt; const cp = camera.position;
  if (SMOKE.timer <= 0) { SMOKE.timer = 1.0; SMOKE.srcs = SMOKE_SOURCES.map((p) => [p.distanceToSquared(cp) / (p.big || 1) ** 2, p]).filter((a) => a[0] < 220 * 220).sort((a, b) => a[0] - b[0]).slice(0, 64).map((a) => a[1]).sort((a, b) => b.distanceToSquared(cp) - a.distanceToSquared(cp)); }
  const t = U.time.value, w = U.wind ? U.wind.value : { x: 1, y: 0.3 }, wl = Math.hypot(w.x, w.y) || 1, wx = w.x / wl, wz = w.y / wl; let n = 0;
  const night = LOOK.night ?? 0, base = lerp(1.0, 0.55, night); SMOKE.mat.color.copy(scene.fog.color);
  for (let si = 0; si < SMOKE.srcs.length; si++) {
    const src = SMOKE.srcs[si], big = src.big || 1, life = 11 * (0.6 + 0.4 * big), fade = 1 - smooth(130, 220, src.distanceTo(cp) / big), id = (src.x * 7.31 + src.z * 3.17) % 100; if (fade <= 0) continue;
    for (let k = 0; k < SMOKE.N; k++) {
      const u = (t * 0.8 + k * life / SMOKE.N + Math.abs(id)) / life, a = u % 1, gen = Math.floor(u) * 1.7 + k * 2.4 + id;   // each puff differs from the one before it
      const drift = (a * 0.45 + a * a * 0.9) * life * 0.95, rise = (1 - Math.exp(-a * 2.1)) * 5.2 * big, sway = Math.sin(t * 0.5 + src.x + a * 5) * a * 0.7 * big;
      _sp.set(src.x + wx * drift - wz * sway + Math.sin(gen * 5.1) * a * 0.5 * big, src.y + rise + 0.12 * big, src.z + wz * drift + wx * sway + Math.cos(gen * 3.7) * a * 0.5 * big);
      const sc = (0.55 + a * 5.2 + Math.sin(gen * 9.1) * a * 1.1) * big; _ss.set(sc, sc, sc);
      _sr.setFromAxisAngle(_sz, gen * 4.3 + a * Math.sin(gen * 2.9) * 1.1); _sq.copy(camera.quaternion).multiply(_sr);
      _sm.compose(_sp, _sq, _ss); SMOKE.mesh.setMatrixAt(n, _sm);
      _sc.setRGB(Math.min(1, a * 9) * (1 - a) ** 1.25 * (src.steam ? 0.95 : 0.6) * base * fade, a, src.steam ? 1 : 0); SMOKE.mesh.setColorAt(n, _sc); n++;
    }
  }
  SMOKE.mesh.count = n; SMOKE.mesh.instanceMatrix.needsUpdate = true; if (SMOKE.mesh.instanceColor) SMOKE.mesh.instanceColor.needsUpdate = true;
}
// ---------- crows over the town, gulls over the harbor ----------
const BIRDS = { meshes: [], flocks: [] };
function birdGeo(span) {
  const p = [0, 0, 0.35, -span, 0.05, -0.1, 0, 0, -0.25, 0, 0, 0.35, 0, 0, -0.25, span, 0.05, -0.1, 0, 0.02, 0.45, -0.07, 0, -0.4, 0.07, 0, -0.4];
  const wing = [0, 1, 0, 0, 0, 1, 0, 0, 0];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(wing, 1)); g.computeVertexNormals(); return g;
}
function buildBirds() {
  const mk = (n, span, color, cx, cy, cz, rad, speed) => {
    const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wing; uniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = float(gl_InstanceID) * 1.93; transformed.y += wing * sin(uTime * 9.0 + ph) * 0.42 * abs(position.x);'); };
    mat.customProgramCacheKey = () => 'bird' + span;
    const m = new THREE.InstancedMesh(birdGeo(span), mat, n); m.frustumCulled = false; scene.add(m);
    const f = { m, n, cx, cy, cz, rad, speed, b: Array.from({ length: n }, (_, i) => ({ ph: i * 2.399, r: rad * (0.6 + (i % 5) * 0.12), h: (i % 4) * 2.5 })) };
    BIRDS.flocks.push(f);
  };
  mk(11, 0.55, 0x141414, -30, 42, -60, 36, 0.32);   // crows over Main Street
  mk(9, 0.6, 0x181818, -150, 55, 40, 44, 0.27);     // crows over the west hill
  mk(10, 0.85, 0xc8ccd0, 225, 26, 60, 52, 0.2);     // gulls over the harbor
  mk(7, 0.85, 0xc0c4c8, 250, 20, -30, 30, 0.24);    // gulls round the cannery
}
const _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bv = new THREE.Vector3(), _bs = new THREE.Vector3(1, 1, 1);
function updateBirds() {
  const t = U.time.value, day = isOnHours(STATE.hour, [6.6, 18.6]) && STATE.rain < 0.85;
  for (const f of BIRDS.flocks) {
    f.m.visible = day; if (!day) continue;
    f.b.forEach((b, i) => {
      const a = t * f.speed + b.ph, rr2 = b.r + Math.sin(t * 0.13 + i) * 8;
      _bv.set(f.cx + Math.cos(a) * rr2, f.cy + b.h + Math.sin(t * 0.4 + i * 1.3) * 3, f.cz + Math.sin(a) * rr2 * 0.7);
      const dx = -Math.sin(a), dz = Math.cos(a) * 0.7; _be.set(0, Math.atan2(dx, dz), Math.sin(t + i) * 0.3, 'YXZ'); _bq.setFromEuler(_be);
      _sm.compose(_bv, _bq, _bs); f.m.setMatrixAt(i, _sm);
    });
    f.m.instanceMatrix.needsUpdate = true;
  }
}
// ---------- zone names from where you stand ----------
function zoneFromRoads(p) {
  if (p.x > shoreX(p.z) - 2) return { name: 'Hollow Sound', sub: 'Alrgar Island' };
  if (CEMETERY.center && p.distanceTo(CEMETERY.center) < 40) return { name: 'Pioneer Cemetery', sub: 'Alrgar, Oregon' };
  if (Math.abs(p.x - CANNERY.pos.x) < 40 && Math.abs(p.z - CANNERY.pos.z) < 30) return { name: 'Ashgrove Cannery', sub: 'The Waterfront' };
  if (p.x > MARINA.x0 - 40 && Math.abs(p.z - MARINA.z) < 30) return { name: 'Alrgar Marina', sub: 'The Waterfront' };
  if (Math.abs(p.x) < 30 && p.z > -215 && p.z < 215) return { name: 'Main Street', sub: 'Alrgar, Oregon' };
  const n = nearestRoad(p.x, p.z);
  if (n && n.d < n.half + 30) { const nm = n.road.spec.name; const sub = n.road.spec.style === 'hwy' ? 'Hollow Sound' : (p.x < 0 ? 'West Hill, Alrgar' : 'East Side, Alrgar'); return { name: nm, sub }; }
  if (p.x < -60) return { name: 'Hollow Pine Woods', sub: 'Alrgar Island' };
  return { name: 'Alrgar', sub: 'Hollow Sound, Oregon' };
}
// ---------- harbor sounds: a foghorn out on the point and a bell buoy ----------
function harborAudio() {
  if (!AUDIO.ctx || AUDIO.horn) return; const ctx = AUDIO.ctx;
  AUDIO.hornG = ctx.createGain(); AUDIO.hornG.gain.value = 0; AUDIO.hornG.connect(AUDIO.master);
  AUDIO.horn = () => { const t = ctx.currentTime, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(AUDIO.hornG);
    for (const [f, d] of [[110, 0], [82.4, 2.9]]) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.004; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.32, t + d + 0.35); g.gain.setValueAtTime(0.32, t + d + 2.1); g.gain.exponentialRampToValueAtTime(0.001, t + d + 2.8); o.connect(g); o2.connect(g); g.connect(lp); o.start(t + d); o2.start(t + d); o.stop(t + d + 3); o2.stop(t + d + 3); } };
  AUDIO.bell = () => { const t = ctx.currentTime; for (const [f, a] of [[612, 0.2], [1094, 0.12], [1563, 0.08], [2210, 0.05]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 3.5); o.connect(g).connect(AUDIO.hornG); o.start(t); o.stop(t + 3.6); } };
  AUDIO.nextHorn = 6; AUDIO.nextBell = 3;
}
function updateLife(dt) {
  updateTraffic(dt); updateSmoke(dt); updateBirds(); updatePeople(dt); updateTownSounds(dt);
  updateNorth(dt); updateMotel(dt); updateRooms(dt);
  if (OCT.lanternMat) { const t = U.time.value; OCT.lanternMat.forEach((m, k) => { m.emissiveIntensity = (LOOK.lamps ?? 0) * (2.4 + 0.5 * Math.sin(t * (17 - k * 2.3) + k) * Math.sin(t * (7.3 + k))); }); }
  if (AUDIO.ctx) {
    harborAudio(); const cp = camera.position, dWater = Math.max(0, shoreX(cp.z) - cp.x), near = clamp(1 - dWater / 500, 0.12, 1);
    AUDIO.hornG.gain.setTargetAtTime(near * (0.4 + Math.min(1, STATE.fogExtra * 2 + LOOK.night * 0.5) * 0.6), AUDIO.ctx.currentTime, 1.0);
    AUDIO.nextHorn -= dt; if (AUDIO.nextHorn <= 0) { AUDIO.nextHorn = 28 + Math.random() * 6; AUDIO.horn(); }
    AUDIO.nextBell -= dt; if (AUDIO.nextBell <= 0) { AUDIO.nextBell = 2.5 + Math.random() * 7; AUDIO.bell(); }
  }
}
function buildLife() { buildTraffic(); buildSmoke(); buildBirds(); }

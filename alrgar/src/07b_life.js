
// =====================================================================================
// LIFE — traffic with headlights, chimney smoke, harbor sounds, zone names (the birds and dogs: 07f, 07g)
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
    const tail = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -0.3, -1), angle: 1.45, penumbra: 0.5, color: new THREE.Color(1.0, 0.08, 0.04), power: 6, distance: 7, glow: 0.12, kind: 'tail', group: 'car' });
    const rt = (i % R.length);
    TRAFFIC.cars.push({ mesh, head, tail, rt, dir: r() < 0.5 ? 1 : -1, s: r() * R[rt].len, v: R[rt].speed, vmax: R[rt].speed * (0.85 + r() * 0.3), wait: 0, p: {} });
  });
}
const _tq = new THREE.Quaternion(), _te = new THREE.Euler();
const _lead = { v: 99, meets: false };
function aheadOf(c, i) {   // how fast this car may go behind whoever is in its lane, whatever route they are on; meets: somebody comes the other way
  const L = _lead, m = c.mesh.position, yaw = c.yawP; L.v = 99; L.meets = false; if (yaw === undefined || !c.mesh.visible) return L; const hx = Math.sin(yaw), hz = Math.cos(yaw);
  TRAFFIC.cars.forEach((o, j) => { if (o === c || !o.act || !o.mesh.visible || o.yawP === undefined) return; const q = o.mesh.position, ex = q.x - m.x, ez = q.z - m.z; let a = ex * hx + ez * hz; if (a > 65 || a < -9) return; const side = Math.abs(ex * hz - ez * hx), same = Math.sin(o.yawP) * hx + Math.cos(o.yawP) * hz; if (Math.abs(a) < 0.05) a = j < i ? 0.1 : -0.1;
    if (same < -0.3) { if (side < 6 && (o.v > 0.3 || a < 13 || j < i)) L.meets = true; return; } if (a <= 0 || a > 45 || same < 0.3 || side > 1.7) return; const gap = a - 5.1, room = 1.8 + 0.55 * c.v, v = o.turnT > 0 ? 0 : o.v; L.v = Math.min(L.v, gap < room ? Math.max(0, v - (room - gap) * 1.1 - (gap < 0.8 ? 1.5 : 0)) : Math.sqrt(v * v + 6 * (gap - room))); }); return L;
}
function updateTraffic(dt) {
  if (!TRAFFIC.cars.length) return;
  const k = LOOK, lit = (k.lamps ?? 0) > 0.12 || STATE.rain > 0.5 || STATE.fogExtra > 0.4;
  const h = STATE.hour, want = STORY.cars ?? Math.round(isOnHours(h, [7, 19]) ? 12 : isOnHours(h, [19, 23.5]) ? 7 : isOnHours(h, [5, 7]) ? 5 : 3);
  const cam = ME;   // the player, not the camera behind him
  const siren = LAW.car?.law?.siren && LAW.car.mesh.visible ? LAW.car : null;
  TRAFFIC.cars.forEach((c, i) => {
    const rt = TRAFFIC.routes[c.rt];
    // cars join and leave the roads out of sight: a car only appears or vanishes more than 90 m from the camera
    const far = !c.mesh.visible || c.mesh.position.distanceToSquared(cam) > 90 * 90;
    if (i < want) { if (!c.act && far) c.act = true; } else if (c.act && far) c.act = false;
    if (!c.act) { c.mesh.visible = false; c.head.level = 0; c.tail.level = 0; if (c.red) c.red.level = c.blue.level = 0; return; }
    // keep distance from the car ahead on the same route and direction
    let vt = c.law ? c.law.v : c.vmax; if (siren && c !== siren) { const q = siren.mesh.position, m = c.mesh.position, e = Math.hypot(q.x - m.x, q.z - m.z); c.yield = e < 60 ? 1.2 : 0; if (e < 60) vt = Math.min(vt, 3); } else c.yield = 0;   // a siren: everybody to the side
    const lead = aheadOf(c, i); if (c === siren && lead.v < 90) { lead.v = Math.max(lead.v, 6); c.yield = -1.6; } vt = Math.min(vt, Math.max(lead.v, 0));
    let x, z, dx, dz, p;
    if (c.law?.park) { [x, z] = c.law.park; dx = Math.sin(c.law.park[2]); dz = Math.cos(c.law.park[2]); c.v = 0; p = { dy: (c.law.dy || 0) * c.dir }; }   // the sheriff stands and waits: 08nb_law.js
    else if (c.turnT > 0) { // a U-turn at the end of a street: pull forward, swing across to the other lane, come back the other way
      c.turnT -= dt; const k = smooth(0, 1, 1 - Math.max(0, c.turnT) / 2.6); p = routeAt(rt, c.s, c.p);
      const ax = p.dx * c.dir, az = p.dz * c.dir, lane = 1.75 * Math.cos(Math.PI * k), fwd = Math.sin(Math.PI * k) * 3.2, a = Math.atan2(ax, az) + Math.PI * k;
      x = p.x - az * lane + ax * fwd; z = p.z + ax * lane + az * fwd; dx = Math.sin(a); dz = Math.cos(a);
      if (c.turnT <= 0) { c.dir *= -1; c.v = 1.5; }
    } else {
      const v0 = c.v; c.v = lerp(c.v, vt, Math.min(1, dt * 1.5)); if (c.v > lead.v) c.v = Math.max(lead.v, Math.min(v0, c.v) - 8.5 * dt); c.s += v0 * dt * c.dir;   // by the speed it ended up with last time, or a waiting car creeps
      if (c.s < 0 || c.s > rt.len) { if (rt.loop) c.s = (c.s % rt.len + rt.len) % rt.len; else { c.s = clamp(c.s, 0, rt.len); c.turnT = 2.6; c.v = 0; } }
      p = routeAt(rt, c.s, c.p); dx = p.dx * c.dir; dz = p.dz * c.dir;
      let off = c.yield || 0;   // someone is standing in the road: ease off and steer around them, toward whichever side is closer
      { const lx = p.x - dz * 1.75, lz = p.z + dx * 1.75, ex = cam.x - lx, ez = cam.z - lz, ahead = ex * dx + ez * dz, side = ex * -dz + ez * dx, low = cam.y - p.y < 3.2;   // side > 0: they are to the right of the lane centre
        if (low && !DRIVE.on && ahead > -4 && ahead < 26 && Math.abs(side) < 2.3) { off = side > -0.35 ? side - 2.3 : side + 2.3; if (off > 1.3) off = side - 2.3; c.v = Math.min(c.v, lerp(c.v, ahead < 14 ? 4 : 7, Math.min(1, dt * 2.5))); } }
      { const B = deaconInWay(p.x - dz * 1.75, p.z + dx * 1.75, dx, dz, c.v); if (c.stun > 0) c.stun -= dt; if (c.shoved > 0) c.shoved -= dt;   /* somebody who only keeps shoving does not make it stand there for ever */   // the Deacon ahead: up to it, wait, lean on the horn, and round it if nobody moves it
        if (B) { c.held = c.v < 0.6 ? (c.held || 0) + dt : Math.max(0, (c.held || 0) - dt * 0.3); if (B.still && B.way !== null && ((c.held > 5 && (!lead.meets || B.way > 0)) || c.pass)) { c.pass = true; off = B.way; c.v = Math.min(c.v, Math.min(3.4, 0.8 + 1.1 * Math.abs(c.off || 0))); } else { c.pass = false; if (c.v > B.v) c.v = Math.max(B.v, Math.min(v0, c.v) - 8.5 * dt); } if (c.held > 3 && !(c.honk > 0)) { c.honk = 5 + Math.random() * 8; DRIVE.beep?.(c); } } else { c.held = 0; c.pass = false; } c.honk = (c.honk || 0) - dt; if (c.stun > 0) c.v = Math.max(0, Math.min(v0, c.v) - 7 * dt); }
      c.off = lerp(c.off || 0, off, 1 - Math.exp(-dt * (off ? 2.6 : 0.9)));
      const slew = (c.off - (c.offP ?? c.off)) / Math.max(dt, 1e-3) / Math.max(c.v, 3); c.offP = c.off;
      x = p.x - dz * (1.75 + c.off); z = p.z + dx * (1.75 + c.off);              // drive on the right
      if (Math.abs(slew) > 1e-3) { const a = clamp(slew, -0.35, 0.35), nx = dx - dz * a, nz = dz + dx * a, nl = Math.hypot(nx, nz); dx = nx / nl; dz = nz / nl; }   // the nose follows the swerve
    }
    const y = (Math.abs(x) < 8 && z > -205 && z < 205) ? 0.03 : groundHeight(x, z) + 0.02;
    c.mesh.visible = true; c.mesh.position.set(x, y, z);
    _te.set(c.turnT > 0 ? 0 : -Math.atan(p.dy * c.dir), Math.atan2(dx, dz), c.law?.roll || 0, 'YXZ'); c.mesh.quaternion.setFromEuler(_te);
    const lightsOn = c.law?.park ? c.law.lamp > 0 : lit;
    { const rec = c.mesh.userData.car, yaw = Math.atan2(dx, dz); let dy = yaw - (c.yawP ?? yaw); if (dy > Math.PI) dy -= 6.2832; if (dy < -Math.PI) dy += 6.2832; c.yawP = yaw; const vv = c.turnT > 0 ? 3 : c.v, acc = (c.v - (c.vP ?? c.v)) / Math.max(dt, 1e-3); c.vP = c.v;
      rec.spin = (rec.spin + vv * dt / CARK[rec.kind].wr) % 6.2832; rec.steer = lerp(rec.steer, clamp(dy / Math.max(dt, 1e-3) * 2.9 / Math.max(vv, 2), -0.55, 0.55), Math.min(1, dt * 5));
      c.brake = lerp(c.brake || 0, acc < -0.5 || c.turnT > 0 ? 1 : 0, Math.min(1, dt * 6)); rec.lamp[0] = lightsOn ? 4 : 0; rec.lamp[1] = (lightsOn ? 1.1 : 0) + c.brake * 2.4; rec.lamp[2] = (c.turnT > 0 || c.law?.haz) && U.time.value % 0.8 < 0.4 ? 2.6 : 0; }
    c.head.pos.set(x + dx * 2.7, y + 0.72, z + dz * 2.7); c.head.dir.set(dx, -0.12, dz).normalize();
    { const tx = cam.x - x, tz = cam.z - z, tl = Math.hypot(tx, tz) + 1e-3, face = smooth(0.55, 0.97, (tx * dx + tz * dz) / tl) * smooth(60, 14, tl); c.head.level = lightsOn ? 1 - 0.78 * face : 0; }   // dipped beams: an oncoming car dazzles, it does not flood the road white
    c.tail.dir.set(-dx * 0.96, -0.28, -dz * 0.96); c.tail.pos.set(x - dx * 2.8, y + 0.75, z - dz * 2.8); c.tail.level = lightsOn ? 1 : 0;
    if (c.sheriff) { const tt = U.time.value, flash = c.law ? c.law.flash : (LOOK.night ?? 0) > 0.4 && Math.floor(tt / 75) % 3 === 0, ph = Math.sin(tt * 11) > 0;
      c.barR.material.emissiveIntensity = flash && ph ? 8 : 0.0; c.barB.material.emissiveIntensity = flash && !ph ? 8 : 0.0;
      c.red.pos.set(x - dz * 0.3, y + 1.7, z + dx * 0.3); c.blue.pos.set(x + dz * 0.3, y + 1.7, z - dx * 0.3); const near = lerp(0.3, 1, smooth(2.5, 10, Math.hypot(ME.x - x, ME.z - z)));   // passing close by it must not dye a person red from head to foot
      c.red.level = flash && ph ? near : 0; c.blue.level = flash && !ph ? near : 0; }
  });
}
// ---------- chimney smoke and steam: one ribbon per chimney that rises, bends with the wind, tears and thins out ----------
const SMOKE = { mesh: null, srcs: [], timer: 0, MAX: 64, mat: null, a: null };   // a source is a Vector3; .steam = 1 for white steam, .big = how much larger the plume is
function buildSmoke() {
  const rows = 22, g = new THREE.BufferGeometry(), P = [], I = []; for (let i = 0; i <= rows; i++) for (const x of [-1, 0, 1]) P.push(x, i / rows, 0);
  for (let i = 0; i < rows; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; I.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  SMOKE.a = new THREE.InstancedBufferAttribute(new Float32Array(SMOKE.MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSm', SMOKE.a);   // strength, its own number, steam, size
  const mat = SMOKE.mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xffffff, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind; sh.uniforms.uSmN = { value: TEX.noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform vec2 uWind; attribute vec4 aSm; varying vec4 vSm; varying vec3 vSu;
      vec3 smAt( float a, vec3 src, float big, float life, vec2 w ) { /* where smoke of age a (0 to 1) has got to: up fast, then along with the wind, in lazy bends that travel with it */
        float drift = ( a * 0.45 + a * a * 0.9 ) * life * 0.95, rise = ( 1.0 - exp( - a * 2.1 ) ) * 5.2 * big, sway = ( sin( uTime * 0.5 + src.x + a * 5.0 ) * 0.6 + sin( a * 11.0 - uTime * 0.8 + src.z ) * 0.35 ) * a * big;
        return vec3( w.x * drift - w.y * sway, rise + 0.02 + sin( a * 14.0 - uTime * 1.0 + src.x * 2.0 ) * 0.16 * a * big, w.y * drift + w.x * sway ); }`)
      .replace('#include <begin_vertex>', `vec3 src = instanceMatrix[ 3 ].xyz; float sBig = aSm.w, sLife = 11.0 * ( 0.6 + 0.4 * sBig ), sa = position.y; vec2 sw = uWind / max( length( uWind ), 1e-4 );
      vec3 sc = smAt( sa, src, sBig, sLife, sw ), st = smAt( sa + 0.03, src, sBig, sLife, sw ) - sc, sv = src + sc - cameraPosition, ss = cross( normalize( st ), normalize( sv ) ); float sl = length( ss );
      ss = sl > 0.02 ? ss / sl : vec3( 0.0, 1.0, 0.0 );
      vec3 transformed = sc + ss * position.x * ( 0.2 + 1.9 * sa ) * sBig; vSm = aSm; vSu = vec3( position.x, sa, sa - uTime * 0.8 / sLife );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSmN; varying vec4 vSm; varying vec3 vSu;').replace('#include <map_fragment>', `
      float sa = vSu.y, sx = vSu.x; vec2 sq = vec2( sx * ( 0.05 + 0.10 * sa ) + vSm.y, vSu.z * 0.62 );
      float s1 = texture2D( uSmN, sq ).g, s2 = texture2D( uSmN, sq * vec2( 2.3, 2.7 ) + vec2( s1 * 0.11, 0.37 ) ).b, s3 = texture2D( uSmN, sq * vec2( 6.1, 7.3 ) + s2 * 0.08 ).g;
      float sn = s1 * 0.45 + s2 * 0.35 + s3 * 0.2, se = 1.0 - abs( sx + ( s2 - 0.5 ) * 1.5 * smoothstep( 0.0, 0.25, sa ) ), sd = smoothstep( 0.02, 0.75, se + ( s3 - 0.5 ) * 0.5 ) * smoothstep( 1.0, 0.8, abs( sx ) );
      sd *= smoothstep( mix( - 0.1, 0.44, sqrt( sa ) ), mix( 0.3, 0.72, sqrt( sa ) ), sn );
      diffuseColor.a = vSm.x * sd * min( 1.0, sa * 40.0 ) * pow( 1.0 - sa, 0.85 );
      diffuseColor.rgb *= mix( vec3( 0.66, 0.69, 0.74 ), vec3( 1.5 ), vSm.z ) * mix( 0.78, 1.14, smoothstep( 0.3, 0.7, s2 ) );`); };
  mat.customProgramCacheKey = () => 'smoke3';
  SMOKE.mesh = new THREE.InstancedMesh(g, mat, SMOKE.MAX); SMOKE.mesh.frustumCulled = false; SMOKE.mesh.count = 0; SMOKE.mesh.renderOrder = 3; scene.add(SMOKE.mesh);
}
const _sm = new THREE.Matrix4();
function updateSmoke(dt) {
  if (!SMOKE.mesh) return;
  SMOKE.timer -= dt; const cp = camera.position;
  if (SMOKE.timer <= 0) { SMOKE.timer = 1.0; SMOKE.srcs = SMOKE_SOURCES.map((p) => [p.distanceToSquared(cp) / (p.big || 1) ** 2, p]).filter((a) => a[0] < 220 * 220).sort((a, b) => a[0] - b[0]).slice(0, SMOKE.MAX).map((a) => a[1]).sort((a, b) => b.distanceToSquared(cp) - a.distanceToSquared(cp)); }
  const base = lerp(1.0, 0.7, LOOK.night ?? 0); SMOKE.mat.color.copy(scene.fog.color); let n = 0;
  for (const src of SMOKE.srcs) { const big = src.big || 1, fade = 1 - smooth(130, 220, src.distanceTo(cp) / big); if (fade <= 0) continue;
    SMOKE.mesh.setMatrixAt(n, _sm.makeTranslation(src.x, src.y, src.z)); SMOKE.a.setXYZW(n++, (src.steam ? 1 : 0.92) * base * fade, Math.abs(src.x * 7.31 + src.z * 3.17) % 1, src.steam ? 1 : 0, big); }
  SMOKE.mesh.count = n; SMOKE.mesh.instanceMatrix.needsUpdate = true; SMOKE.a.needsUpdate = true;
}
// ---------- zone names from where you stand ----------
function zoneFromRoads(p) {
  const near = (id, r) => { const q = PLACES[id][1](); return q && Math.hypot(p.x - q[0], p.z - q[1]) < r; };
  if (p.x > BRIDGE.a.x + 6 && p.x < BRIDGE.b.x - 6 && Math.abs(p.z - BRIDGE.zc) < 9 && p.y > BRIDGE.a.y - 2) return { name: 'The Widow’s Span', sub: 'Highway 9' };
  if (near('ferry', 42) && p.x > 196) return { name: 'The Old Ferry Dock', sub: 'Hollow Sound' };
  if (near('mill', 42)) return { name: 'Ashgrove Timber Co.', sub: 'Mill No. 1' };
  if (near('ruin', 17)) return { name: 'The Cascade House', sub: '1891 to 1922' };
  if (CEMETERY.center && p.distanceTo(CEMETERY.center) < 40) return { name: 'Pioneer Cemetery', sub: 'Alrgar, Oregon' };
  if (Math.abs(p.x - CANNERY.pos.x) < 40 && Math.abs(p.z - CANNERY.pos.z) < 30) return { name: 'Ashgrove Cannery', sub: 'The Waterfront' };
  if (p.x > MARINA.x0 - 40 && Math.abs(p.z - MARINA.z) < 30) return { name: 'Alrgar Marina', sub: 'The Waterfront' };
  if (p.x > shoreX(p.z) - 2) return { name: 'Hollow Sound', sub: 'Alrgar Island' };
  if (Math.abs(p.x) < 30 && p.z > -215 && p.z < 215) return { name: 'Main Street', sub: 'Alrgar, Oregon' };
  if (CABIN.pos && Math.hypot(p.x - CABIN.pos.x, p.z - CABIN.pos.z) < 26) return { name: 'Gus Fairweather’s Cabin', sub: 'Hollow Pine Woods' };
  { const q = PLACES.diner[1](); if (Math.hypot(p.x - q[0], p.z - q[1]) < 27) return { name: 'Lantern Hours Diner', sub: 'Highway 9' }; }
  { const q = PLACES.motel[1](); if (Math.hypot(p.x - q[0], p.z - q[1]) < 34) return { name: 'Driftwood Motor Lodge', sub: 'Highway 9' }; }
  if (Math.hypot(p.x - 27, p.z + 246) < 17) return { name: 'Olsen’s Gas & Repair', sub: 'Highway 9' };
  const n = nearestRoad(p.x, p.z);
  if (n && n.road.spec.id === 'gus' && n.d < 40) return { name: 'Logging Spur 4', sub: 'Hollow Pine Woods' };
  if (n && n.d < n.half + 30) { const nm = n.road.spec.name; const sub = n.road.spec.style === 'hwy' ? 'Hollow Sound' : (p.x < 0 ? 'West Hill, Alrgar' : 'East Side, Alrgar'); return { name: nm, sub }; }
  if (p.x < -60) return { name: 'Hollow Pine Woods', sub: 'Alrgar Island' };
  return { name: 'Alrgar', sub: 'Hollow Sound, Oregon' };
}
function updateLife(dt) {
  updateTraffic(dt); updateSmoke(dt); updateBirds(dt); updatePeople(dt); updateTownSounds(dt);
  updateNorth(dt); updateMotel(dt); updateCabin(dt); updateBoughs(dt); updateKettle(dt); updateRooms(dt); updateRuin(); updateCrows();
  if (OCT.lanternMat) { const t = U.time.value; OCT.lanternMat.forEach((m, k) => { m.emissiveIntensity = (LOOK.lamps ?? 0) * (2.4 + 0.5 * Math.sin(t * (17 - k * 2.3) + k) * Math.sin(t * (7.3 + k))); }); }
  if (audioOn()) harborSounds(dt);
}
function buildLife() { buildTraffic(); buildSmoke(); buildBirds(); }

// =====================================================================================
// THE DEACON — Wade's black 1967 Marlowe Deacon, two tons of it. How it drives (engine, gears, grip, weight), what it hits, how it
// rocks on its springs, the camera that hangs behind it, its lamps, Wade at the wheel, and getting in and out.
//   DRIVE     the car: p on the ground between its wheels, yaw facing (sin, cos), v in the world, u forward speed, on = he sits in it
//   Car space: +z nose, +x the driver's side (his left), y up. A turn to the left is positive everywhere: yaw, steer, side force.
// =====================================================================================
const DRIVE = { on: false, door: 0, toBrk: 1, toe: 0, rec: null, obj: null, col: null, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, u: 0, w: 0, r: 0, sn: 0, steer: 0, gas: 0, brk: 0, hand: 0, back: false, backT: 0, gear: 1, shift: 0, rpm: 0, run: 0, crank: 0, load: 0, lit: false, helm: 0,
  ax: 0, ay: 0, slip: 0, spin: 0, mu: 8, roll: 0.18, kind: 'asphalt', wy: [0, 0, 0, 0], fall: [0, 0, 0, 0], y: 0, vy: 0, pt: 0, vpt: 0, rl: 0, vrl: 0, py: 0, pp: 0, pr: 0, moved: false, awake: false, jolt: 0, hit: 0, dmg: 0, near: [], cars: [], out: false, tick: 0, horn: false,
  pad: { gas: 0, brk: 0, steer: 0, hand: false }, touch: { gas: 0, brk: 0, hand: false }, cam: { yaw: 0, pull: 0, y: 0, lens: 55, dist: 6, lift: 0, bank: 0, free: 1 }, man: null, streak: [], mb: new THREE.Matrix4(), m: new THREE.Matrix4(), head: null, tail: null };
const DK = { wz: [1.69, -1.31], wx: 0.94, wb: 3.0, hx: 1.0, hz: 2.68, I: 2.9, wr: 0.345, gears: [2.9, 1.7, 1.0], final: 3.1, idle: 640, seat: [0.37, 0.155, -0.2], eye: [0.36, 1.13, -0.17], wheel: [0.36, 0.88, 0.21, 0.185, 0.45], door: 0.15 };
const _dA = new THREE.Vector3(), _dB = new THREE.Vector3(), _dQ = new THREE.Quaternion(), _dE = new THREE.Euler(), _dM = new THREE.Matrix4(), _dN = new THREE.Matrix4();
const carP = (x, y, z, out) => out.set(x, y, z).applyMatrix4(DRIVE.mb);   // a point of the body, where it is now

function buildDeacon() {   // after buildFleet: the car parked on Main Street becomes one that can move
  const D = DRIVE, rec = CARSYS.list.find((c) => c.kind === 'deacon' && !c.obj); if (!rec) return; D.rec = rec; const K = CARSYS.kinds.deacon; DK.wz = [K.wheels[0].z, K.wheels[1].z]; DK.wx = K.wheels[0].x; DK.wb = DK.wz[0] - DK.wz[1];
  const o = D.obj = new THREE.Group(); scene.add(o); rec.obj = o; rec.steer = 0; rec.wy = [0, 0, 0, 0]; rec.mb = D.mb; rec.m = null;
  let c = null, bd = 1; for (const q of COLLIDERS) { if (q.ry !== undefined) continue; const d = Math.hypot((q.x0 + q.x1) / 2 - rec.x, (q.z0 + q.z1) / 2 - rec.z); if (d < bd) { bd = d; c = q; } } if (c) { Object.assign(c, { cx: rec.x, cz: rec.z, hx: 1.1, hz: 2.8, ry: Math.PI, on: () => !DRIVE.on && !DRIVE.free }); D.col = c; }
  D.head = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -0.1, 1), color: new THREE.Color(1.0, 0.87, 0.64), power: 1150, angle: 0.52, penumbra: 0.8, distance: 72, glow: 0.12, kind: 'head', group: 'car', first: true });
  D.tail = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(0, -0.3, -1), angle: 1.45, penumbra: 0.5, dull: true, color: new THREE.Color(1.0, 0.08, 0.04), power: 4.5, distance: 7, glow: 0.05, kind: 'tail', group: 'car' });
  D.lampIn = addAnchor({ pos: new THREE.Vector3(), dir: new THREE.Vector3(1, -0.7, 0), angle: 1.15, penumbra: 0.9, dull: true, color: new THREE.Color(1.0, 0.76, 0.46), power: 3.5, distance: 4, glow: 0.02, kind: 'dome', group: 'car' });   // the lamp in the roof, falling out of the open door
  for (const s of [1, -1]) { D.streak.push({ side: s, c: new THREE.Vector3(), n: new THREE.Vector3(), r: new THREE.Vector3(1, 0, 0), w: 0.26, h: 0.05, color: new THREE.Color(2.6, 0.1, 0.05), lum: 1.1, level: () => clamp(0.45 * (D.glow || 0) + 0.9 * (D.stop || 0), 0, 1.3), uv: [-1, 1, -3, 0], i: 0, pri: 14, k: 0 }); } WETGLOW.list.push(...D.streak);   // its tail lamps drawn out in the wet road
  D.home = [rec.x, rec.z, Math.PI]; deaconPut(rec.x, rec.z, Math.PI);
  dentShop();
  ACTIONS.push({ at: () => deaconDoor(), r: 1.7, label: 'Drive', on: () => !DRIVE.on && Math.abs(DRIVE.u) < 0.6, run: () => driveEnter() });
}
function deaconPut(x, z, yaw, y = null) {   // stand it down here, at rest
  const D = DRIVE; D.p.set(x, y ?? groundHeight(x, z), z); D.yaw = wrapA(yaw); D.v.set(0, 0, 0); D.u = D.w = D.r = D.sn = D.steer = D.gas = D.brk = D.vy = D.vpt = D.vrl = D.ax = D.ay = D.slip = D.spin = D.jolt = 0; D.back = false; D.gear = 1;
  for (let i = 0; i < 4; i++) { D.wy[i] = wheelGround(i, D.p.x, D.p.z, D.yaw, D.p.y + 0.3); D.fall[i] = 0; } wheelPlane(); D.y = D.py; D.pt = D.pp; D.rl = D.pr; carPose(); D.rec.hs = underCar(D.m, CARSYS.kinds.deacon); carParked();
}
function carParked() { const c = DRIVE.col, D = DRIVE; if (!c) return; const s = Math.abs(Math.sin(D.yaw)), k = Math.abs(Math.cos(D.yaw)), ax = 1.1 * k + 2.8 * s, az = 1.1 * s + 2.8 * k; Object.assign(c, { cx: D.p.x, cz: D.p.z, ry: D.yaw, x0: D.p.x - ax, x1: D.p.x + ax, z0: D.p.z - az, z1: D.p.z + az, top: D.p.y + 1.36, high: D.p.y + 1.36 }); }   // high: 04c_wall_heights.js works out every other height itself, and would take the Deacon for a wall
function deaconDoor() { const s = _dA.subVectors(ME, DRIVE.p).dot(_dB.set(Math.cos(DRIVE.yaw), 0, -Math.sin(DRIVE.yaw))) >= 0 ? 1 : -1; return carP(s * 1.45, 1.2, DK.door, _dA); }   // the door on the side where you stand

// ---------------------------------------------------------------- the ground under the four tyres (0 front left, 1 front right, 2 rear left, 3 rear right)
function wheelGround(i, x, z, yaw, foot) { const s = Math.sin(yaw), c = Math.cos(yaw), lx = i & 1 ? -DK.wx : DK.wx, lz = DK.wz[i >> 1]; return groundHeight(x + c * lx + s * lz, z - s * lx + c * lz, foot); }
function wheelPlane() { const D = DRIVE, w = D.wy, f = (w[0] + w[1]) / 2, b = (w[2] + w[3]) / 2, k = -DK.wz[1] / DK.wb; D.py = lerp(b, f, k); D.pp = -Math.atan2(f - b, DK.wb); D.pr = Math.atan2((w[0] + w[2] - w[1] - w[3]) / 2, DK.wx * 2); }   // height, nose-down angle and lean of the plane they stand on
function carPose() {   // wheels on the ground, the body on its springs above them
  const D = DRIVE, r = D.rec, o = D.obj; D.p.y = D.py; o.position.copy(D.p); o.quaternion.setFromEuler(_dE.set(D.pp, D.yaw, D.pr, 'YXZ')); o.updateMatrix(); D.m.copy(o.matrix);
  for (let i = 0; i < 4; i++) r.wy[i] = D.wy[i] - (D.py - Math.sin(D.pp) * DK.wz[i >> 1] + Math.sin(D.pr) * (i & 1 ? -DK.wx : DK.wx));
  _dA.set(D.p.x, D.y, D.p.z); const h = 0.5; _dQ.setFromEuler(_dE.set(D.pt, D.yaw, D.rl, 'YXZ')); _dB.set(0, h, 0).applyQuaternion(_dQ); _dA.x -= _dB.x * 0.6; _dA.z -= _dB.z * 0.6; D.mb.compose(_dA, _dQ, ONE); U.carI.value.copy(D.mb).invert();   // it leans about a point near the axles, not about the road
}

// ---------------------------------------------------------------- what it can run into
function boxHit(D, c, cs, sn, cx, cz, hx, hz) {   // the car against one box: which way out, how deep, and where they touch
  const s = Math.sin(D.yaw), k = Math.cos(D.yaw), dx = D.p.x - cx, dz = D.p.z - cz, A = [[cs, -sn], [sn, cs], [k, -s], [s, k]]; let best = 1e9, nx = 0, nz = 0, own = false;
  for (let i = 0; i < 4; i++) { const [ax, az] = A[i], d = dx * ax + dz * az, ra = DK.hx * Math.abs(ax * k - az * s) + DK.hz * Math.abs(ax * s + az * k), rb = hx * Math.abs(ax * cs - az * sn) + hz * Math.abs(ax * sn + az * cs), o = ra + rb - Math.abs(d); if (o <= 0) return null; if (o < best * (i < 2 ? 1 : 0.94) - (i < 2 ? 0 : 0.01)) { best = o; const g = d < 0 ? -1 : 1; nx = ax * g; nz = az * g; own = i > 1; } }
  let px = 0, pz = 0, W = 0; if (own) { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = cx + cs * a * hx + sn * b * hz, z = cz - sn * a * hx + cs * b * hz, lx = clamp((x - D.p.x) * k - (z - D.p.z) * s, -DK.hx, DK.hx), lz = clamp((x - D.p.x) * s + (z - D.p.z) * k, -DK.hz, DK.hz), d = (x - cx) * nx + (z - cz) * nz - (hx * Math.abs(nx * cs - nz * sn) + hz * Math.abs(nx * sn + nz * cs)) + best, w = Math.max(0, d); W += w; px += (D.p.x + k * lx + s * lz) * w; pz += (D.p.z - s * lx + k * lz) * w; } }
  else for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = D.p.x + k * a * DK.hx + s * b * DK.hz, z = D.p.z - s * a * DK.hx + k * b * DK.hz, d = best - ((x - D.p.x) * nx + (z - D.p.z) * nz + (DK.hx * Math.abs(nx * k - nz * s) + DK.hz * Math.abs(nx * s + nz * k))), w = Math.max(0, d); W += w; px += x * w; pz += z * w; }
  if (W < 1e-6) return null; return [nx, nz, best, px / W, pz / W];
}
function carBump(nx, nz, deep, px, pz, vx = 0, vz = 0, soft = 0) {   // pushed out, and the blow turns it as well as stops it
  const D = DRIVE, V = D.v; D.p.x += nx * (deep + 0.002); D.p.z += nz * (deep + 0.002); const rx = px - D.p.x, rz = pz - D.p.z, cx = V.x + D.r * rz - vx, cz = V.z - D.r * rx - vz, vn = cx * nx + cz * nz; if (vn >= 0) return 0;
  const e = -vn > 3 ? 0.18 : 0.04, rn = rz * nx - rx * nz, j = -(1 + e) * vn * (1 - soft) / (1 + rn * rn / DK.I); V.x += nx * j; V.z += nz * j; D.r += rn * j / DK.I;
  const tx = -nz, tz = nx, vt = cx * tx + cz * tz, rt = rz * tx - rx * tz, f = clamp(-vt / (1 + rt * rt / DK.I), -0.3 * j, 0.3 * j); V.x += tx * f; V.z += tz * f; D.r = clamp(D.r + rt * f / DK.I, -3.2, 3.2);
  if (-vn > D.hit) { D.hit = -vn; D.hx = px; D.hz = pz; D.hnx = nx; D.hnz = nz; D.hwide = D.hw; } return -vn;
}
function carNear(dt) {   // once per picture: everything solid within reach
  const D = DRIVE, R = 3.4 + D.v.length() * dt, L = D.near, x = D.p.x, z = D.p.z, y = D.p.y; L.length = 0; for (const c of COLLIDERS) if (c.x0 < x + R && c.x1 > x - R && c.z0 < z + R && c.z1 > z - R && c !== D.col && !(c.on && !c.on()) && !(c.above && y + 1.4 < c.above(x)) && !(c.top !== undefined && c.top < y + 0.24)) L.push(c);
  D.cars.length = 0; for (const c of TRAFFIC.cars) if (c.act && c.mesh.visible) { const q = c.mesh.position; if (Math.abs(q.x - x) < 7 + R && Math.abs(q.z - z) < 7 + R && Math.abs(q.y - y) < 3) D.cars.push(c); }
}
function carMeets() {
  const D = DRIVE; for (const c of D.near) { const o = c.ry !== undefined, h = o ? boxHit(D, c, Math.cos(c.ry), Math.sin(c.ry), c.cx, c.cz, c.hx, c.hz) : boxHit(D, c, 1, 0, (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, (c.x1 - c.x0) / 2, (c.z1 - c.z0) / 2); if (h) { D.hw = o ? Math.min(c.hx, c.hz) : Math.min(c.x1 - c.x0, c.z1 - c.z0) / 2; carBump(...h); } }
  for (const c of D.cars) { const q = c.mesh.position, yaw = c.yawP ?? 0, h = boxHit(D, c, Math.cos(yaw), Math.sin(yaw), q.x, q.z, 0.95, 2.45); if (h) { D.hw = 0.95; const v = c.turnT > 0 ? 2 : c.v, n = carBump(...h, Math.sin(yaw) * v, Math.cos(yaw) * v, 0.35); if (n > 0.6) { lawHit(c, n); const push = -(h[0] * Math.sin(yaw) + h[1] * Math.cos(yaw)) * n * 0.5; c.v = Math.max(0, c.v + push); if (n > 3 || !(c.shoved > 0)) { c.stun = Math.max(c.stun || 0, 1.5 + n * 0.3); c.shoved = c.stun + 5; } } } }
  const s = Math.sin(D.yaw), k = Math.cos(D.yaw); trunksNear(D.p.x, D.p.z, 3.1, (t, dx, dz, d, R) => { const r = R - 3.1, lx = (t.x - D.p.x) * k - (t.z - D.p.z) * s, lz = (t.x - D.p.x) * s + (t.z - D.p.z) * k, qx = clamp(lx, -DK.hx, DK.hx), qz = clamp(lz, -DK.hz, DK.hz), ex = qx - lx, ez = qz - lz, l = Math.hypot(ex, ez); if (l >= r) return;
    let a = ex / l, b = ez / l, deep = r - l; if (l < 1e-4) { const sx = DK.hx - Math.abs(lx), sz = DK.hz - Math.abs(lz); if (sx < sz) { a = lx < 0 ? 1 : -1; b = 0; deep = r + sx; } else { a = 0; b = lz < 0 ? 1 : -1; deep = r + sz; } } D.hw = 0.3; carBump(k * a + s * b, -s * a + k * b, deep, D.p.x + k * qx + s * qz, D.p.z - s * qx + k * qz); });
}

// ---------------------------------------------------------------- a hundredth of a second of driving
const GROUNDS = { asphalt: [8.4, 6.1, 0.18, 0.002], concrete: [8.2, 6.0, 0.18, 0.002], floor: [7, 6, 0.2, 0], carpet: [7, 6, 0.3, 0], wood: [7.0, 5.0, 0.22, 0.004], gravel: [5.4, 5.0, 0.5, 0.008], grass: [5.8, 4.9, 0.8, 0.024], leaves: [5.6, 4.7, 1.1, 0.034], sand: [4.6, 4.8, 1.9, 0.02] };   // grip dry, grip wet, drag, how rough
const rough = (x, z) => Math.sin(x * 2.3 + z * 0.9) * Math.sin(z * 1.9 - x * 0.7) * 0.6 + Math.sin(x * 5.1 - z * 3.7) * 0.4;
function carTick(h, gas, brake, hand) {
  const D = DRIVE, V = D.v, mu = D.mu, fx = Math.sin(D.yaw), fz = Math.cos(D.yaw), lx = fz, lz = -fx; let u = V.x * fx + V.z * fz, w = V.x * lx + V.z * lz; const u0 = u, sp = Math.abs(u);
  // ---- along: the engine through its gears, the brakes, the hill
  const ratio = DK.gears[D.gear - 1], q = (D.rpm - 2900) / 3700, pull = D.run >= 1 && !D.out ? gas * dentPower() * Math.max(0, 1 - q * q) * ratio * 1.55 * (D.shift > 0 ? 0.25 : 1) * (D.back ? -smooth(7, 5, sp) : 1) : 0, grab = mu * (0.8 - 0.28 * Math.min(1, Math.abs(D.slip) / 3)), a = clamp(pull, -grab, grab); D.spin = lerp(D.spin, clamp((Math.abs(pull) - grab) / 2.2, 0, 1) * smooth(12, 3, sp), 1 - Math.exp(-h * 9));
  u += (a + 9.81 * Math.sin(D.pp)) * h; const stop = Math.min(mu * 0.92, brake * 8.2 + (hand ? 3.6 : 0)) + D.roll + 0.0013 * u * u + (gas < 0.05 ? 0.35 + 0.25 * ratio : 0) * smooth(0.2, 2, sp) + (D.wade || 0) * (2 + 0.4 * sp); u = Math.sign(u) * Math.max(0, Math.abs(u) - stop * h);
  // ---- round: the front wheels ask for a turn, the tyres allow so much of it
  const grip = mu * Math.sqrt(Math.max(0.2, 1 - Math.min(1, (Math.abs(u - u0) / h / mu) ** 2) * 0.55)) * (hand ? 0.42 : 1), lim = mu * (hand ? 1.7 : 1.12) / Math.max(sp, 2.2); let want = clamp(u * Math.tan(D.steer) / DK.wb * (hand ? 1.35 : 1), -lim, lim); want -= clamp(D.slip, -3, 3) * 0.05 * smooth(5, 12, sp);
  D.r += (want - D.r) * (1 - Math.exp(-h * lerp(12, hand ? 3.2 : 5.2, smooth(3, 20, sp))));
  const still = D.r * -DK.wz[1] * (1 - smooth(5, 15, sp)), need = still - w, dw = clamp(need * (1 - Math.exp(-h * 14)), -grip * h, grip * h); w += dw; D.slip = lerp(D.slip, Math.abs(need) > 0.25 ? need : 0, 1 - Math.exp(-h * 14));
  V.x = fx * u + lx * w; V.z = fz * u + lz * w; const ox = D.p.x, oz = D.p.z, oy = D.yaw; D.yaw = wrapA(D.yaw + D.r * h); D.p.x += V.x * h; D.p.z += V.z * h; D.ax = lerp(D.ax, (u - u0) / h, 1 - Math.exp(-h * 14)); D.ay = lerp(D.ay, dw / h, 1 - Math.exp(-h * 14)); D.u = u; D.w = w;
  // ---- the ground: a wall, a flight of steps or the edge of a pier stops it
  const g = [0, 0, 0, 0]; let bad = 0, wet = 0; for (let i = 0; i < 4; i++) { g[i] = wheelGround(i, D.p.x, D.p.z, D.yaw, D.wy[i] + 0.25); const d = g[i] - D.wy[i]; if (d > 0.4 || d < -1.15 || (d < -0.4 && g[i] < WORLD.waterLevel + 0.1)) bad = Math.max(bad, 1); wet += clamp((WORLD.waterLevel - 0.02 - g[i]) / 0.28, 0, 1) / 4; }
  D.wade = wet; if (bad || (wet > 0.8 && V.x * fx * Math.sign(u) + V.z * fz * Math.sign(u) > 0 && g.every((y, i) => y <= D.wy[i]))) { D.p.x = ox; D.p.z = oz; D.yaw = oy; const s = Math.hypot(V.x, V.z); if (s > D.hit) { D.hit = s; D.hx = ox + fx * Math.sign(u) * 2.5; D.hz = oz + fz * Math.sign(u) * 2.5; D.hnx = -fx * Math.sign(u); D.hnz = -fz * Math.sign(u); } V.multiplyScalar(-0.12); D.r *= -0.2; return; }
  for (let i = 0; i < 4; i++) { if (g[i] < D.wy[i] - 0.004) { D.fall[i] = Math.min(9, D.fall[i] + 9.81 * h * (1 + 1.6 * smooth(0.02, 0.2, D.wy[i] - g[i]))); D.wy[i] = Math.max(g[i], D.wy[i] - Math.max(D.fall[i], 0.5 + 0.5 * sp) * h); } else { D.fall[i] = 0; D.wy[i] += (g[i] - D.wy[i]) * (1 - Math.exp(-h * 38)); } }
  wheelPlane(); if (D.near.length || D.cars.length || UNDER.firs) carMeets();
  // ---- the body on its springs: it dives, squats, leans out of the bend and rocks after a bump
  const b = D.bump * (rough(D.p.x, D.p.z)) * Math.min(1, sp / 2), k = 72, c = 5.2, tp = D.pp - D.ax * 0.0052, tr = D.pr + D.ay * 0.0118; D.vy += ((D.py + b - D.y) * k - D.vy * c) * h; D.y += D.vy * h; D.vpt += ((tp - D.pt) * 58 - D.vpt * 4.6) * h; D.pt += D.vpt * h; D.vrl += ((tr + b * 0.35 * Math.sin(D.p.x * 1.7) - D.rl) * 52 - D.vrl * 4.4) * h; D.rl += D.vrl * h;
  D.y = clamp(D.y, D.py - 0.085, D.py + 0.12); D.pt = clamp(D.pt, D.pp - 0.055, D.pp + 0.06); D.rl = clamp(D.rl, D.pr - 0.09, D.pr + 0.09);
}
function carRun(dt, gasIn, brakeIn, steerIn, hand) {   // one picture of it
  const D = DRIVE, sp = Math.abs(D.u); if (dt <= 0) return; D.awake = true; D.moved = D.moved || sp > 0.5;
  // ---- pedals: S brakes, and once it stands it goes backwards; W the other way round
  const up = gasIn, dn = brakeIn; if (!D.back && dn > 0.1 && up < 0.1 && D.u < 0.5) { D.backT += dt; if (D.backT > 0.16) D.back = true; } else if (D.back && up > 0.1 && D.u > -0.5) { D.back = false; D.backT = 0; } else if (!D.back) D.backT = 0; else if (dn < 0.05 && Math.abs(D.u) < 0.05) { D.back = false; D.backT = 0; }
  let gas = D.back ? dn : up, brk = D.back ? up : dn; if (D.run < 1) { if (D.run > 0) D.run = Math.min(1, D.run + dt / 0.9); gas = 0; } if (gas < 0.05 && brk < 0.05 && sp < 0.35) brk = 0.5; if (!D.on || D.out) { gas = 0; brk = Math.max(brk, D.on ? 0.75 : 0.45); }
  D.gas += clamp(gas - D.gas, -7 * dt, 3.4 * dt); D.brk += clamp(brk - D.brk, -9 * dt, 6 * dt); D.hand = hand ? 1 : 0;
  // ---- what is under it
  if ((D.tick = (D.tick + 1) % 4) === 0 || !D.kind) { D.kind = footing(D.p.x, D.p.z, D.p.y); } const G = GROUNDS[D.kind] || GROUNDS.asphalt; D.mu = lerp(D.mu, lerp(G[0], G[1], clamp(STATE.wet * 1.2, 0, 1)), 1 - Math.exp(-dt * 8)); D.roll = G[2] * smooth(0, 1.2, sp) + 0.06; D.bump = lerp(D.bump || 0, G[3], 1 - Math.exp(-dt * 5));
  // ---- the wheel: less lock the faster it goes, a moment to turn it, and it runs back by itself
  const lock = Math.min(0.5, Math.atan(D.mu * 1.16 * DK.wb / Math.max(sp * sp, 1)) + 0.012), k = Math.abs(steerIn) > 0.05 && Math.sign(steerIn) === Math.sign(D.sn || steerIn) ? lerp(3.4, 2.3, smooth(4, 20, sp)) : lerp(3.0, 4.6, smooth(0, 8, sp)); D.sn += clamp(steerIn - D.sn, -k * dt, k * dt); D.steer = lerp(D.steer, D.sn * lock, 1 - Math.exp(-dt * 16)); D.helm = lerp(D.helm, D.steer * 7.5 + D.sn * 0.25, 1 - Math.exp(-dt * 14));
  // ---- the engine
  const over = sp / DK.wr * 9.549 * DK.gears[D.gear - 1] * DK.final, slipUp = DK.idle + D.gas * lerp(2100, 500, smooth(0, 9, sp)) + D.spin * 1500, rpm = D.run >= 1 ? Math.max(over, slipUp) + (sp < 0.5 ? 9 * Math.sin(U.time.value * 7.3) : 0) : D.run > 0 ? 230 + 60 * Math.sin(U.time.value * 38) + 900 * smooth(0.8, 1, D.run) : 0; D.rpm += (Math.min(rpm, 4900) - D.rpm) * (1 - Math.exp(-dt * (D.shift > 0 ? 7 : 11))); D.load = lerp(D.load, D.gas, 1 - Math.exp(-dt * 8));
  D.shift -= dt; if (D.shift < -0.5 && !D.back) { const per = sp / DK.wr * 9.549 * DK.final; if (D.gear < 3 && over > lerp(2050, 4250, D.gas)) { D.gear++; D.shift = 0.26; } else if (D.gear > 1 && per * DK.gears[D.gear - 2] < lerp(1500, 3500, D.gas) && over < lerp(1150, 2100, D.gas)) { D.gear--; D.shift = 0.16; } } if (D.back) D.gear = 1;
  carNear(dt); D.hit = 0; const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; for (let i = 0; i < n; i++) carTick(h, D.gas, D.brk, hand); if (D.hit > 0.9) carHit(D.hit); D.jolt *= Math.exp(-dt * 5);
  D.rec.spin = (D.rec.spin + (D.u / DK.wr + D.spin * 16 * (D.back ? -1 : 1)) * dt) % 6.2832; D.rec.steer = D.steer; if (sp > 0.05 || (D.tick === 0 && !D.on)) D.rec.hs = underCar(D.m, CARSYS.kinds.deacon); carPose(); carLamps(dt);
  if (!D.on) { carParked(); if (sp < 0.02 && Math.abs(D.vy) < 0.002 && Math.abs(D.vrl) < 0.002 && Math.abs(D.vpt) < 0.002 && D.jolt < 0.01) D.awake = false; }
}
function carHit(v) {   // a knock, a crunch, or worse
  const D = DRIVE, now = U.time.value; if (now - (D.hitT ?? -9) < 0.12) return; D.hitT = now; D.jolt = Math.min(1, D.jolt + v / 12); D.vrl += (Math.random() - 0.5) * v * 0.05; D.vpt += v * 0.03; D.vy += v * 0.02; if (v > 3) D.dmg = Math.min(1, D.dmg + (v - 3) * 0.018); dentHit(v, D.hx, D.hz, D.hnx, D.hnz, D.hwide ?? 1); D.crash?.(v);
}
function lampRoom() {   // how far ahead of the nose something solid stands, up to 8 m
  const D = DRIVE, s = Math.sin(D.yaw), c = Math.cos(D.yaw), x = D.p.x + s * 6.5, z = D.p.z + c * 6.5, y = D.p.y, L = []; for (const o of COLLIDERS) if (o.x0 < x + 5 && o.x1 > x - 5 && o.z0 < z + 5 && o.z1 > z - 5 && o !== D.col && !(o.on && !o.on()) && !(o.above && y + 0.8 < o.above(x)) && !(o.top !== undefined && o.top < y + 0.5)) L.push(o);
  const cars = TRAFFIC.cars.filter((o) => o.act && o.mesh.visible && Math.hypot(o.mesh.position.x - x, o.mesh.position.z - z) < 9 && Math.abs(o.mesh.position.y - y) < 3);
  for (let d = 0; d < 8; d += 0.5) for (const w of [0, 0.6, -0.6]) { const px = D.p.x + s * (2.8 + d) + c * w, pz = D.p.z + c * (2.8 + d) - s * w; for (const o of L) if (o.hx !== undefined ? inObb(o, px, pz, 0) : px > o.x0 && px < o.x1 && pz > o.z0 && pz < o.z1) return d; for (const o of cars) if (Math.hypot(o.mesh.position.x - px, o.mesh.position.z - pz) < 1.7) return d; }
  return 8;
}
function carLamps(dt) {
  const D = DRIVE, L = D.rec.lamp, s = Math.sin(D.yaw), c = Math.cos(D.yaw), dim = D.run > 0 && D.run < 1 ? 0.55 : 1, on = D.lit ? dim : 0, stop = D.on && D.run > 0 && (D.brk > 0.06 && !(D.brk === 0.5 && !D.back && Math.abs(D.u) < 0.35)) ? 1 : 0; D.stop = lerp(D.stop || 0, stop, 1 - Math.exp(-dt * 14)); D.glow = lerp(D.glow || 0, on, 1 - Math.exp(-dt * 11));
  if (MEET.dark > 0) { MEET.dark -= dt; D.glow = 0; } L[0] = 4 * D.glow; L[1] = 1.1 * D.glow + 2.6 * D.stop; L[2] = 0; const h = D.head, t = D.tail, dip = Math.sin(D.pt); h.pos.copy(carP(0, 0.72, 2.66, _dA)); h.dir.set(s * Math.cos(D.pt), -0.105 - dip, c * Math.cos(D.pt)).normalize(); if ((D.roomT = (D.roomT || 0) - dt) <= 0) { D.roomT = 0.15; D.room = D.lit ? lampRoom() : 8; } { const q = Math.min(1, (D.room + 0.1) / 8.1); D.soft = lerp(D.soft ?? 1, Math.max(0.03, q * q), 1 - Math.exp(-dt * 6)); } h.level = D.glow * D.soft * dentLamp();   /* the eye narrows when the beam falls on something close */ for (const g of D.streak) { carP(g.side * 0.53, 0.51, -2.78, g.c); g.n.set(-s, 0, -c); g.r.set(-c, 0, s); } t.pos.copy(carP(0, 0.55, -2.76, _dA)); t.dir.set(-s * 0.95, -0.3, -c * 0.95); t.level = clamp(0.8 * D.glow + 1.3 * D.stop, 0, 2);
}

// ---------------------------------------------------------------- the camera behind it: it hangs back when the car pulls away, swings wide in a bend and settles
const CAMB = { k: 0, len: 1, p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 55 };
function camFrom(len) { CAMB.k = 1; CAMB.len = len; CAMB.p.copy(camera.position); CAMB.q.copy(camera.quaternion); CAMB.f = camera.fov; }   // the next camera takes over from this one within len seconds
function camBlend(dt) { const B = CAMB; if (B.k <= 0) return; B.k -= dt / B.len; if (B.k <= 0) { B.k = 0; return; } const e = B.k * B.k * (3 - 2 * B.k); camera.position.lerp(B.p, e); camera.quaternion.slerp(B.q, e); }
// ---------------------------------------------------------------- what the dials show, and the wipers
function dashStep(dt) {   // every picture, whether he sits in it or not
  const D = DRIVE, on = D.run >= 1 ? 1 : D.run > 0 ? 0.6 : 0, ex = (r) => 1 - Math.exp(-dt * r), a = Math.abs(D.u) * 2.237; D.inside = D.on && cabView() && D.door < 0.03;
  D.key = lerp(D.key || 0, D.run > 0 ? 1 : 0, ex(2.2)); D.mph = lerp(D.mph || 0, a, ex(7)); D.fuel = D.fuel ?? 0.63; D.warm = lerp(D.warm ?? 0.05, D.run >= 1 ? 0.46 : 0.05, 1 - Math.exp(-dt / (D.run >= 1 ? 90 : 600))); D.oil = lerp(D.oil || 0, on * (0.3 + 0.34 * smooth(500, 3200, D.rpm)), ex(3)); D.amp = lerp(D.amp || 0, D.run > 0 && D.run < 1 ? -0.3 : on * (0.05 + 0.08 * smooth(700, 1800, D.rpm) - 0.05 * (D.glow || 0)), ex(5));
  wiperStep(dt); if (camera.position.distanceToSquared(D.p) < 100) moveBits(D, D.wipeA ?? WIPER.a0);
}
function carCamera(dt) {
  const D = DRIVE, H = HERO, C = CAM, K = D.cam, ex = (r) => (H.snap ? 1 : 1 - Math.exp(-dt * r)), sp = Math.abs(D.u), tall = camera.aspect < 1 ? 1 : 0, t = U.time.value, inside = H.view === 2, fast = smooth(6, 30, sp); H.quiet += dt; H.dt = dt;
  const dirYaw = sp > 3 ? Math.atan2(D.v.x * Math.sign(D.u), D.v.z * Math.sign(D.u)) : D.yaw, base = wrapA(lerpAngle(D.yaw, dirYaw, inside ? 0 : 0.35) + Math.PI + (D.lookBack ? Math.PI : 0)), hill = -D.pp;
  // ---- the view keeps to the car while you look about, and comes back behind it when you let go
  C.yaw = wrapA(C.yaw + D.r * dt * (inside ? 1 : H.quiet < 1 ? 1 : 0.25)); if (H.snap) C.yaw = base; const wait = C.soft ? 0.9 : 1.6; if (H.quiet > wait || inside) { const off = wrapA(base - C.yaw), k = (inside ? (H.quiet > 1.4 && sp > 1 ? 3 : 0) : lerp(1.1, 4.2, smooth(0.5, 9, sp)) * smooth(0.2, 1.2, sp)) * smooth(wait, wait + 0.7, H.quiet); C.yaw = wrapA(C.yaw + off * (1 - Math.exp(-dt * k))); const pt = (inside ? -0.07 : -0.115 - 0.03 * tall) + hill * (inside ? 1 : 0.8); C.pitch += (pt - C.pitch) * (1 - Math.exp(-dt * (inside ? k : Math.max(k * 0.6, 0.6)))); if (H.snap) C.pitch = pt; }
  const lens = inside ? 58 + 6 * tall : 55 + 9 * fast + 7 * tall; if (Math.abs(lens - K.lens) > 0.01 || Math.abs(camera.fov - K.lens) > 0.01) { K.lens = lerp(K.lens, lens, ex(3)); camera.fov = K.lens; camera.updateProjectionMatrix(); }
  const jolt = D.jolt * D.jolt * 0.05 + D.bump * Math.min(1, sp / 9) * 0.10 + 0.0006 * fast, w = (n, o) => Math.sin(t * n + o) * 0.6 + Math.sin(t * n * 2.3 + o * 1.7) * 0.4;
  if (inside) {
    const off = wrapA(C.yaw - Math.PI - D.yaw), lean = clamp(off, -1.4, 1.4); carP(DK.eye[0] + 0.07 * Math.sin(lean) - 0.012 * clamp(D.ay, -6, 6) * 0.5, DK.eye[1] - 0.02 * Math.abs(Math.sin(lean)), DK.eye[2] + 0.05 * Math.cos(off) - 0.006 * clamp(D.ax, -8, 6), camera.position); C.pitch = clamp(C.pitch, -0.95, 0.6);
    const cy = Math.cos(off), sy = Math.sin(off), tip = D.pt - D.pp, side = D.rl - D.pr; camera.rotation.set(C.pitch - (tip * cy * 0.8) + jolt * 0.5 * w(31, 1), C.yaw + jolt * 0.3 * w(27, 3), -(D.rl * cy * 0.75) + side * 0.1 + tip * sy * 0.5 + jolt * 0.4 * w(23, 2), 'YXZ'); if (D.act) ioView(dt);
  } else {
    K.pull = lerp(K.pull, clamp(D.ax * 0.13, -0.75, 0.85), ex(2.6)); K.y = H.snap ? D.p.y : lerp(K.y, D.p.y, ex(9)); const dist0 = (H.view === 1 ? 7.6 : 5.9) + 1.1 * fast + K.pull + 1.5 * tall, up = (H.view === 1 ? 1.5 : 1.26) + 0.08 * fast, pit = clamp(C.pitch, -1.1, 0.35), cp = Math.cos(pit), fx = -Math.sin(C.yaw) * cp, fy = Math.sin(pit), fz = -Math.cos(C.yaw) * cp; C.pitch = pit;
    const px = D.p.x, pz = D.p.z, y0 = K.y + up; let need = 0; for (let i = 0; i < 2; i++) { const b = boomClear(px, y0 + need, pz, px - fx * dist0, y0 + need - fy * dist0, pz - fz * dist0, 0.22); if (b > 0.97 || boomTop > y0 + 1.1) { if (b <= 0.97) need = 0; break; } need = Math.max(need, boomTop + 0.24 - y0); } K.lift = lerp(K.lift, clamp(need, 0, 1.3), ex(need > K.lift ? 7 : 1.8));
    const y = y0 + K.lift, bx = px - fx * dist0, by = y - fy * dist0, bz = pz - fz * dist0; let free = Math.min(boomClear(px, y, pz, bx, by, bz, 0.22), boomGround(px, y, pz, bx, by, bz)) * dist0; free = Math.max(free, 2.4); K.dist = H.snap ? free : free < K.dist - 0.02 ? Math.min(lerp(K.dist, free, ex(14)), free + 0.25) : lerp(K.dist, free, ex(3.2));
    camera.position.set(px - fx * K.dist, y - fy * K.dist, pz - fz * K.dist); { const g = groundHeight(camera.position.x, camera.position.z, D.p.y + 1.2) + 0.28; if (camera.position.y < g) camera.position.y = g; }
    K.bank = lerp(K.bank, clamp(D.ay * 0.0042, -0.03, 0.03), ex(3)); camera.rotation.set(pit + (0.05 + jolt * w(29, 1)) - 0.05, C.yaw + jolt * 0.7 * w(25, 3), K.bank + jolt * 0.6 * w(21, 2), 'YXZ');
  }
  H.snap = false; camBlend(dt); camera.updateMatrixWorld(); H.cam.copy(camera.position); flashlight.updateMatrixWorld(); flashlight.target.updateMatrixWorld();
}

// ---------------------------------------------------------------- one picture at the wheel (from updateCamera)
const cabView = () => (STORY.shot ? !!STORY.shot.in : HERO.view === 2);   // is the picture taken from inside the car? A scene's shot says so itself (in: true)
const _pil = { gas: 0, brk: 0, steer: 0, hand: false }, _pilQ = {};
function pilot() {   // the car drives itself for a scene: D.auto = { rt, off, v }. rt: a route, off: metres to the right of its middle, v(s): how fast, s metres along it
  const D = DRIVE, A = D.auto, sp = Math.abs(D.u), o = A.off ?? 1.75; A.s = routeNear(A.rt, D.p.x, D.p.z).s; const q = routeAt(A.rt, A.s + 4.5 + 0.55 * sp, _pilQ), x = q.x - q.dz * o - D.p.x, z = q.z + q.dx * o - D.p.z, side = x * Math.cos(D.yaw) - z * Math.sin(D.yaw), want = Math.atan(DK.wb * 2 * side / Math.max(1, x * x + z * z)), v = typeof A.v === 'function' ? A.v(A.s) : A.v, d = v - D.u;
  _pil.steer = clamp(want / Math.min(0.5, Math.atan(D.mu * 1.16 * DK.wb / Math.max(sp * sp, 1)) + 0.012), -1, 1); _pil.gas = v < 0.3 ? 0 : clamp(0.16 + 0.012 * v + d * 0.35, 0, A.gas ?? 0.85); if (d < -0.4) _pil.gas = 0; _pil.brk = D.u > 0.45 ? clamp((-d - 0.3) * 0.42, 0, 1) : 0; _pil.hand = v < 0.3 && sp < 0.5; return _pil;
}
function driveStep(dt, f, s) {
  const D = DRIVE, k = CAM.keys, T = D.touch, G = D.pad; if (camera.position.distanceToSquared(HERO.cam) > 1e-5) { driveQuit(); return false; }   // somebody has moved the camera somewhere else: he is there now, and the car stays where it is
  const A = D.act; if (A) { ioTick(dt); if (A.kind === 'in' && A.t >= IO.T) ioStop(); else if (A.kind === 'out' && A.t <= IO.FREE) { driveRise(); return ioStep(0); } }
  if (D.auto && !D.act) { const a = pilot(); carRun(dt, a.gas, a.brk, a.steer, a.hand); return driveSit(dt); }
  const lock = HERO.locked || !!D.act, gas = lock ? (D.u < -0.5 ? 1 : 0) : Math.max(k.KeyW || k.ArrowUp ? 1 : 0, T.gas, G.gas), brk = lock ? (D.u > 0.5 ? 1 : 0) : Math.max(k.KeyS || k.ArrowDown ? 1 : 0, T.brk, G.brk), steer = lock ? 0 : clamp(-s, -1, 1), hand = lock ? Math.abs(D.u) < 0.5 : !!(k.Space || T.hand || G.hand); void f;
  carRun(dt, gas, brk, IS_TOUCH || PAD.on ? steer * (0.55 + 0.45 * Math.abs(steer)) : steer, hand); if (D.out && !D.act && Math.abs(D.u) < 0.35) { driveLeave(); if (!D.on) return true; }
  return driveSit(dt);
}
function driveSit(dt) {   // he is wherever the car is
  const D = DRIVE; ME.set(D.p.x, D.p.y + CAM.eye, D.p.z); const H = HERO; H.p.copy(carP(DK.seat[0], DK.seat[1], DK.seat[2], _dA)); H.yaw = D.yaw; H.v.copy(D.v); H.speed = Math.abs(D.u); H.anim = 0; H.go = 0; H.show = true; CAM.vel.set(0, 0, 0); carCamera(dt); return true;
}
function driveEnter(now = false, quick = false) { if (!now && (GUN.id || GUN.want)) { gunAway(() => driveEnter(now, quick)); return; }   // now: he sits there already. quick: without the walk and the door (no room for it)
  const D = DRIVE, H = HERO; if (D.on || !D.obj) return; if (!H.body) heroAt(ME.x, ME.y, ME.z, D.yaw); if (!now && !quick && ioStart()) return; ioStop(); driveSeat(now);
}
function driveSeat(now = false) {   // from here on the car is his
  const D = DRIVE, H = HERO, act = !!D.act; D.on = true; D.out = false; D.awake = true; D.run = now ? 1 : act ? 0 : 0.01; D.lit = (LOOK.lamps ?? 0) > 0.12 || STATE.rain > 0.5 || STATE.fogExtra > 0.4; if (flashOn) setFlash(false); H.aimOn = false; H.aim = 0; ioMan();
  if (!now && !(act && H.view === 2)) camFrom(act ? 1.5 : 1.15); const y = CAM.yaw; H.snap = true; H.quiet = 9; H.cam.copy(camera.position); if (H.view !== 2) CAM.yaw = y; H.bodyYaw = 0; CAM.run = false; document.body.classList.add('drive'); $('tRun').classList.remove('lit'); if (!D.told) { D.told = true; $('hint').style.transition = 'none'; $('hint').style.opacity = 1; $('hint').textContent = IS_TOUCH ? 'Left thumb steers · pedals on the right' : 'W gas · S brake · A D steer · Space handbrake · F lights · C wipers · R radio · H horn · E get out'; setTimeout(() => { $('hint').style.transition = 'opacity 2s'; $('hint').style.opacity = 0; }, 7000); }
  USE.a = null; findUse(); $('tFlash').classList.toggle('lit', D.lit); D.start?.(now || act);
}
function freeSpot(x, z, y) { _dB.set(x, y + CAM.eye, z); collide(_dB, 0.36); if (Math.hypot(_dB.x - x, _dB.z - z) > 0.06 || Math.abs(groundHeight(x, z, y + 0.3) - y) > 0.55) return false; let ok = true; trunksNear(x, z, 0.35, () => { ok = false; }); return ok; }
function driveOut() { const D = DRIVE; if (!D.on) return; if (STORY.stay) { showToast(STORY.stay); return; } D.out = true; if (Math.abs(D.u) < 0.35) driveLeave(); }   // E: it is braked to a stop first
function driveRise() {   // he is out of the seat: his own feet and the camera behind him again
  const D = DRIVE, H = HERO; D.on = false; D.out = false; D.v.set(0, 0, 0); D.r = 0; carParked(); if (H.view !== 2) camFrom(1.3); driveTidy(); CAM.pitch = H.view === 2 ? CAM.pitch : -0.1; H.snap = true; H.quiet = 0; if (H.view === 2) { camera.fov = H.lens = 55; camera.updateProjectionMatrix(); }
}
function driveLeave() {
  if (ioOut()) { const D = DRIVE; D.run = 0; D.lit = false; D.v.set(0, 0, 0); D.r = 0; D.stopSound?.(true); return; }
  const D = DRIVE, H = HERO, s = Math.sin(D.yaw), c = Math.cos(D.yaw); D.on = false; D.out = false; D.run = 0; D.lit = false; D.v.set(0, 0, 0); D.r = 0; carParked(); let spot = null; for (const [lx, lz] of [[1.5, 0.15], [-1.5, 0.15], [1.5, -1], [-1.5, -1], [1.5, 1.6], [-1.5, 1.6], [0, -3.3], [0, 3.3], [2.2, 0], [-2.2, 0]]) { const x = D.p.x + c * lx + s * lz, z = D.p.z - s * lx + c * lz; if (freeSpot(x, z, D.p.y)) { spot = [x, z, lx]; break; } }
  if (!spot) spot = [D.p.x + c * 1.6, D.p.z - s * 1.6, 1.6]; const yaw = D.yaw + (Math.abs(spot[2]) < 0.1 ? 0 : spot[2] > 0 ? 0.5 : -0.5); camFrom(0.95); driveTidy(); heroAt(spot[0], groundHeight(spot[0], spot[1], D.p.y + 0.3) + CAM.eye, spot[1], yaw); CAM.pitch = -0.08; CAM.yaw = wrapA(H.view === 2 ? yaw + Math.PI : CAM.yaw); if (H.view === 2) { camera.position.copy(ME); CAMB.k = 0; } H.cam.copy(camera.position); camera.fov = H.lens = 55; camera.updateProjectionMatrix(); D.stopSound?.();
}
function driveQuit() { const D = DRIVE; ioStop(); D.auto = null; if (!D.on) return; D.on = false; D.out = false; D.run = 0; D.lit = false; D.v.set(0, 0, 0); D.r = 0; carParked(); CAMB.k = 0; driveTidy(); camera.fov = HERO.lens = 55; camera.updateProjectionMatrix(); D.stopSound?.(); }
function armsOnly(K, A, o0) {   // through his eyes: only his forearms; all the rest shrinks into the elbows, where nothing of it shows
  const J = K.J, at = (b, r) => { const o = o0 + b * 12 + r * 4; return A[o] * J[b * 3] + A[o + 1] * J[b * 3 + 1] + A[o + 2] * J[b * 3 + 2] + A[o + 3]; }; for (let r = 0; r < 3; r++) { const l = at(6, r), q = at(9, r); for (let b = 0; b < 17; b++) { if (b === 6 || b === 7 || b === 9 || b === 10) continue; const o = o0 + b * 12 + r * 4; A[o] = A[o + 1] = A[o + 2] = 0; A[o + 3] = b === 8 ? q : l; } }
}
function driveTidy() { const T = DRIVE.touch; FOLK.thin.value = 1; T.gas = T.brk = 0; T.hand = false; document.body.classList.remove('drive'); $('tFlash').classList.toggle('lit', flashOn); USE.a = null; for (const id of ['tGas', 'tBrake', 'tHand']) $(id)?.classList.remove('lit'); }
function carLights() { const D = DRIVE; D.lit = !D.lit; $('tFlash').classList.toggle('lit', D.lit); D.click?.(); }
function carReturn() {   // the map's edge turned the car round: it is on a road again, on its own side, pointing at town
  const D = DRIVE, E = EDGE, from = E.back || [D.p.x, D.p.z]; let best = null, bd = 1e12; for (const r of ROADS) { if (r.spec.style === 'gravel') continue; r.S.forEach((q, i) => { if (i < 3 || i > r.S.length - 4 || edgeDist(q.x, q.z) > E.begin - 30) return; const d = (q.x - from[0]) ** 2 + (q.z - from[1]) ** 2; if (d < bd) { bd = d; best = q; } }); } if (!best) return;
  const g = best.x * best.tx + best.z * best.tz > 0 ? -1 : 1, tx = best.tx * g, tz = best.tz * g, sp = clamp(Math.abs(D.u), 3, 11); deaconPut(best.x - tz * 1.75, best.z + tx * 1.75, Math.atan2(tx, tz)); D.v.set(tx * sp, 0, tz * sp); D.u = sp; HERO.snap = true; HERO.quiet = 9; LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0); E.turned++;
  const say = ['The road bends back on itself', 'You never turned round', 'It wants you in town']; setTimeout(() => showToast(say[Math.min(E.turned - 1, 2)]), 3800);
}
function updateDeacon(dt) {   // nobody in it: it rolls to a stop and settles. Left where no car gets out by itself, it is back at the curb on Main Street once you have walked away
  const D = DRIVE; if (!D.obj) return; radioStep(dt); doorRest(dt); D.rec.dome = D.dome * lerp(0.1, 1, smooth(0.05, 0.6, LOOK.night ?? 0)); carP(0.92, 1.02, 0.02, D.lampIn.pos); D.lampIn.dir.set(Math.cos(D.yaw) * 0.85, -0.75, -Math.sin(D.yaw) * 0.85); D.lampIn.level = D.dome * smooth(0.05, 0.6, LOOK.night ?? 0); if (LID.a > 0.12) bootLamp(); dentStep(dt); dashStep(dt); if (D.on) return; if (D.awake) carRun(dt, 0, 0, 0, false); if ((D.lostT = (D.lostT || 0) + dt) < 1) return; D.lostT = 0;
  const far = (ME.x - D.p.x) ** 2 + (ME.z - D.p.z) ** 2 > 70 * 70 && (camera.position.x - D.p.x) ** 2 + (camera.position.z - D.p.z) ** 2 > 60 * 60; if (!D.moved || !far || !carStuck()) return; const home = D.home; if ((ME.x - home[0]) ** 2 + (ME.z - home[1]) ** 2 < 60 * 60) return;
  deaconPut(home[0], home[1], home[2]); D.moved = false; showToast('Somebody towed the Deacon back to Main Street');
}
function carStuck() { const D = DRIVE; if ((D.wade || 0) > 0.2 || Math.abs(D.pp) > 0.3 || Math.abs(D.pr) > 0.3) return true; const n = nearestRoad(D.p.x, D.p.z); return !n && D.kind !== 'asphalt' && D.kind !== 'gravel' && D.kind !== 'concrete' && Math.abs(D.pp) + Math.abs(D.pr) > 0.16; }

// ---------------------------------------------------------------- Wade at the wheel. Person space: his own feet, scaled; the car turns and tilts him afterwards
function drivePose(p, K, t, lean = 0) {   // lean: out to the left, for the door
  const D = DRIVE, J = K.J, u = K.h / 1.75, S = p.scale, hy = 0.24 + 0.085 * u, hz = J[2], turn = clamp(D.helm, -5, 5), look = clamp(D.manLook || 0, -1.2, 1.2), sway = clamp(D.ay * 0.008, -0.06, 0.06), nod = clamp(-D.ax * 0.007, -0.05, 0.05), b = Math.sin(t * 1.25) * 0.01;
  const rad = lean ? 0 : radioHand(); fRot(0, -0.16, 0, 0); fRot(1, -0.04 + nod * 0.4 + 0.06 * lean + 0.08 * rad, 0.12 * lean, -sway * 0.5 - 0.2 * lean); fRot(2, 0.02 + b + nod * 0.5 + 0.08 * lean + 0.1 * rad, look * 0.12 + 0.26 * lean, -sway - 0.2 * lean); fRot(3, 0.16 - 0.1 * rad, look * 0.25 + 0.1 * lean, sway * 0.6 + 0.12 * lean); fRot(4, 0.05 - nod * 0.5, look * 0.6 + D.steer * 0.35 + 0.3 * lean, sway * 0.7 + 0.01 * Math.sin(t * 0.7));
  for (const s of [1, -1]) { fRot(s > 0 ? 5 : 8, 0, 0, 0, true); fRot(s > 0 ? 6 : 9, 0, 0, 0, true); fRot(s > 0 ? 7 : 10, 0, 0, 0, true); fRot(s > 0 ? 11 : 14, -1.5, 0, 0, true); fRot(s > 0 ? 12 : 15, 1.4, 0, 0, true); fRot(s > 0 ? 13 : 16, 0, 0, 0, true); }
  fSolve(J, 0, hy, hz); const foot = (s, x, y, z, tip) => { const a = s > 0 ? 11 : 14, h = a + 2; fIK(J, a, x, y, z, 0.16 * s, 1, 0.35); fRot(h, tip, 0.08 * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; }; for (const s of [1, -1]) { ioSeatFoot(s, K, _ioQ); foot(s, _ioQ[0], _ioQ[1], _ioQ[2], _ioQ[3]); }
  // the hands hold the rim: its tube lies in the hollow of the hand, the thumb runs along it toward the top, the wrist stays behind it. Hand over hand, each keeps to its own side
  const [wx, wy, wz, R, tilt] = DK.wheel, ct = Math.cos(tilt), st = Math.sin(tilt), slide = (a0, lo, hi) => { const n = hi - lo, q = (a0 - turn - lo) / n; return lo + (1 - Math.abs(1 - ((q % 2) + 2) % 2)) * n; };
  const hold = (s, a) => { const ca = Math.cos(a), sa = Math.sin(a), Q = _fP, sh = (s > 0 ? 5 : 8) * 3, at = [(wx + ca * R - DK.seat[0]) / S, (wy + sa * R * ct - DK.seat[1]) / S, (wz + sa * R * st - DK.seat[2]) / S], A = tubeAt(K, s, at, [-sa * s, ca * ct * s, ca * st * s], [at[0] - Q[sh] - s * 0.12, at[1] - Q[sh + 1] + 0.47, at[2] - Q[sh + 2]], 'rim'); gripTo(J, s, A, A, 1, 1, s * 0.7, -0.9, -0.3); };
  hold(1, slide(0.5, -0.75, 1.45)); hold(-1, slide(Math.PI - 0.5, Math.PI - 1.45, Math.PI + 0.75));
  if (D.run > 0 && D.run < 1) ioReach(J, -1, smooth(0, 0.16, D.run) * (1 - smooth(0.62, 0.95, D.run)), [0.17, 0.84, 0.25], S, -0.7, -0.8, -0.4, -0.5, 0.2);   // the key
  else if (rad > 0) radioArm(J, S, rad);
}
function seatTurn(A, o0, x, y, z) {   // from the seat's own space into the world, with the body of the car
  const e = _dM.copy(DRIVE.mb).multiply(_dN.makeTranslation(x, y, z)).elements; for (let b = 0; b < 17; b++) { const o = o0 + b * 12, m = []; for (let i = 0; i < 12; i++) m.push(A[o + i]); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) A[o + r * 4 + c] = e[r] * m[c] + e[4 + r] * m[4 + c] + e[8 + r] * m[8 + c] + (c === 3 ? e[12 + r] : 0); }
}
const _dashP = new THREE.Vector3();
function wadeAtWheel(t) {   // drawn among the others, then turned with the body of the car
  riderDraw(t); const D = DRIVE, H = HERO, p = D.man; if (!p || !FOLK.on) return; const eyes = H.view === 2 && !STORY.shot; FOLK.thin.value = eyes ? 0 : 1; const off = wrapA(CAM.yaw - Math.PI - D.yaw); D.manLook = lerp(D.manLook || 0, STORY.shot ? D.manTo ?? 0 : D.back && D.u < -0.4 ? -1.1 : H.view === 2 ? clamp(off, -1.2, 1.2) : clamp(off, -0.9, 0.9) * (Math.abs(off) < 1.7 ? 0.8 : 0) + 0.12 * Math.sin(t * 0.31) * Math.sin(t * 0.17), 1 - Math.exp(-H.dt * 5));
  if (D.act && !D.on) { const h = H.p; shadeSlope(h.x, h.z, h.y); layShade(h.x, h.y, h.z, H.yaw, 1.0, 0.9, 0.55); } carP(...DK.seat, p.pos); p.yaw = D.yaw; { const n = smooth(0.1, 0.7, LOOK.night ?? 0), v = carP(0.36, 0.9, 0.5, _dashP), k = D.act && !D.on ? 0.5 : 1; p.roof = 0.72 * n * k; if (RIDE.man) RIDE.man.roof = 0.72 * n; FOLK.dash.value.set(v.x, v.y, v.z, D.lit ? 0.016 * n : 0); } const row = D.row = FOLK.used; if (row >= FOLK.rows) return; drawFolk(p, t, p.pos.distanceToSquared(camera.position)); const K = FOLK.kinds[p.kind], A = FOLK.data, o0 = row * FOLK.W * 4; folkBones(A, K.J, o0, p.scale, 0, p.scale, 1, 0, 0, 0);
  seatTurn(A, o0, ...DK.seat); folkLegs(A, K, o0, p.scale);   // the folds of knees and elbows are read from the bones where they really are, so they come last
  if (eyes && D.act) armsOnly(K, A, o0);   // getting in or out
  else if (eyes) for (let r = 0; r < 3; r++) { const o = o0 + 4 * 12 + r * 4, J = K.J; const x = A[o] * J[12] + A[o + 1] * J[13] + A[o + 2] * J[14] + A[o + 3]; A[o] = A[o + 1] = A[o + 2] = 0; A[o + 3] = x; }   // you look out of his head, so it is not in the way
}

// ---------------------------------------------------------------- the others make room for it
function deaconInWay(x, z, dx, dz, own = 0) {   // is it in this lane ahead? how fast may one drive up to it, and which way one gets past (metres to the right of the lane, null: no room)
  const D = DRIVE; if (!D.obj || !(D.moved || D.on)) return null; const ex = D.p.x - x, ez = D.p.z - z, ahead = ex * dx + ez * dz, side = ex * -dz + ez * dx; if (ahead < -7 || ahead > 45 || Math.abs(side) > 6) return null; const s = Math.abs(Math.sin(D.yaw) * dz - Math.cos(D.yaw) * dx), c = Math.abs(Math.sin(D.yaw) * dx + Math.cos(D.yaw) * dz), ha = c * 2.65 + s, hs = s * 2.65 + c + (D.door > 0.2 || (D.act && D.act.kind !== 'walk') ? 0.6 : 0), drift = D.v.x * -dz + D.v.z * dx, soon = side + drift * 0.6;
  if (Math.min(Math.abs(side), Math.abs(soon)) > hs + 1.15) return null; const gap = ahead - ha - 2.6, v = Math.max(0, D.v.x * dx + D.v.z * dz), still = Math.hypot(D.v.x, D.v.z) < 0.4, room = still ? 4.6 : 1.6 + 0.55 * own; return { ahead, gap, v: ahead < 0 ? 99 : gap < -0.9 ? 3.5 /* it stands beside it, not before it: drive on */ : gap < room ? Math.max(0, v - (room - gap) * 1.1 - (gap < 0.8 ? 1.5 : 0)) : Math.sqrt(v * v + 2 * 3.0 * (gap - room)),   /* everybody keeps a good car's length, and more when it goes faster */ way: side + hs + 1.7 < 1.6 ? side + hs + 1.7 : side - hs - 1.7 > -5.4 ? side - hs - 1.7 : null, still };
}
function carDodge(p, dt) {   // on foot: out of its way, and back to one's own path when it has gone by. p.dg: how far from the path (or from the spot where one stands). p.boards: on the way to its door, so it is not in the way
  const D = DRIVE, g = p.dg || (p.dg = [0, 0]); if (p.boards && D.on && Math.abs(D.u) < 0.8) { g[0] = g[1] = 0; return; } if (!p.path) { p.spot ||= [p.pos.x, p.pos.z]; p.pos.x = p.spot[0]; p.pos.z = p.spot[1]; }
  const dx = p.pos.x - D.p.x, dz = p.pos.z - D.p.z; let tx = 0, tz = 0, rush = 1.1; if (dx * dx + dz * dz < 196 && Math.abs(p.pos.y - D.p.y) < 2) { const s = Math.sin(D.yaw), c = Math.cos(D.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, sp = Math.abs(D.u);
    if (sp < 0.8 && p.path) {   // it stands on the sidewalk: round whichever end is nearer, or turn back when there is no way round
      const a = p.walkYaw + (p.dir < 0 ? Math.PI : 0), wx = Math.sin(a), wz = Math.cos(a), on = Math.abs(c * wz + s * wx), of = Math.abs(s * wz - c * wx), along = -(dx * wx + dz * wz), mid = -(dx * wz - dz * wx), wide = on + 2.72 * of + 0.42, deep = of + 2.72 * on;
      if (Math.abs(along) >= deep + 7 || (p.dgW && (p.dgW[3] !== p.dir || Math.abs(p.dgW[0] - D.p.x) + Math.abs(p.dgW[1] - D.p.z) > 0.3))) p.dgW = null;   // every time they come by they look again: on the way back left is right
      if (!p.dgW && Math.abs(along) < deep + 6.5 && Math.abs(mid) < wide) { const free = (m) => { for (const q of [-deep, 0, deep]) if (!freeSpot(D.p.x + wx * q - wz * mid + wz * m, D.p.z + wz * q + wx * mid - wx * m, p.pos.y)) return 99; return Math.abs(m); }, fa = free(mid + wide), fb = free(mid - wide); p.dgW = [D.p.x, D.p.z, Math.min(fa, fb) > 3.4 ? 0 : fa < fb ? 1 : -1, p.dir]; }
      if (Math.abs(lx) < 1.2 && Math.abs(lz) < 2.9 && p.wait > 0) p.wait = 0;   // it came to a stop on their spot: no dawdling there
      if (p.dgW) { const e = p.dgW[2], m = e > 0 ? Math.max(0, mid + wide) : Math.min(0, mid - wide);   // the side is chosen once, how far to step follows the bends of their own path
        if (e) { if (Math.abs(along) < deep + 0.7 + 1.5 * Math.abs(m)) { tx = wz * m; tz = -wx * m; } } else if (along > 0 && along < deep + 1.1 && Math.abs(mid) < wide) { p.dir *= -1; p.wait = 0.4 + Math.random() * 1.5; } } }
    else { p.dgW = null; const W = 1.48, f = 3.2 + Math.max(0, D.u) * 0.75, b = 3.15 + Math.max(0, -D.u) * 0.75;
      if (lz < f && lz > -b && (Math.abs(lx) < W || (p.dgS !== undefined && lx * p.dgS < W && Math.abs(lx) < 6))) {   // whoever has jumped clear stays there until it is past, also when their own way leads across
        if (p.dgS === undefined) {   // which way to jump: the nearer side, unless there is a wall; between two walls as far as there is room
          const room = (q) => { const full = W - q * lx; for (let k = 1; k > 0.15; k -= 0.1) if (freeSpot(p.pos.x + c * q * full * k, p.pos.z - s * q * full * k, p.pos.y)) return k; return 0; }, n = lx < 0 ? -1 : 1, a = room(n), o = a < 1 ? room(-n) : 0; p.dgS = o > a + 0.2 ? -n : n; p.dgK = Math.max(p.dgS === n ? a : o, 0.05); }
        const m = (W * p.dgS - lx) * (Math.abs(lx) < W ? p.dgK : 1); if (p.path && lx * p.dgS < 0.4 && p.dgK > 0.5) p.wait = Math.max(p.wait || 0, 0.3); tx = c * m; tz = -s * m; const near = (lz > 0 ? lz - 2.7 : -lz - 2.7) / Math.max(1, sp); rush = near < 0.7 ? 5.5 : 2.6; if (sp > 1) p.look = clamp(wrapA(Math.atan2(-dx, -dz) - p.yaw), -1, 1) * 0.9; } else if (!g[0] && !g[1]) p.dgS = undefined; } }
  const ex = tx - g[0], ez = tz - g[1], l = Math.hypot(ex, ez), k = l > 1e-4 ? Math.min(1, rush * dt / l) : 1; g[0] += ex * k; g[1] += ez * k; p.pos.x += g[0]; p.pos.z += g[1];
}

// =====================================================================================
// DENTS AND REPAIR — every hard blow pushes the Deacon's skin in where it landed. DENT.p/d are up to ten hollows in the car's own space
// (middle and 1/radius², push), which the car shader (carPatch, 05l_cars.js) uses twice: it moves the corners of the body, and it turns the
// light on every single pixel, so a dent is finer than the mesh. The paint is scraped off in the middle, folds run round it, lamps go out
// (DENT.broke), the windshield cracks, steam comes from under the hood and the engine loses breath.
// Olsen mends all of it at his service bay while he is open. deaconFix() does the same at once.
// =====================================================================================
const DENT = { N: 10, n: { value: 0 }, p: { value: [] }, d: { value: [] }, broke: { value: new THREE.Vector4(0, 0, 0, 0) }, body: { value: new THREE.Matrix3() }, door: { value: new THREE.Matrix3() }, crack: 0, steam: 0, cough: 0, next: 3, flat: 0 };
for (let i = 0; i < DENT.N; i++) { DENT.p.value.push(new THREE.Vector4(0, -9, 0, 1)); DENT.d.value.push(new THREE.Vector4()); }
function dentAdd(x, y, z, dx, dy, dz, r, deep) {   // one hollow; close to an old one it makes that one worse
  const P = DENT.p.value, V = DENT.d.value; let k = -1, b = 1e9; for (let i = 0; i < DENT.n.value; i++) { const q = P[i], d = Math.hypot(q.x - x, (q.y - y) * 0.7, q.z - z), R = 1 / Math.sqrt(q.w), dot = (V[i].x * dx + V[i].y * dy + V[i].z * dz) / (Math.hypot(V[i].x, V[i].y, V[i].z) || 1); if (d < R * 0.45 && dot > 0.6 && d < b) { b = d; k = i; } }
  const most = Math.abs(dx) > 0.7 ? 0.075 : dy > 0.5 ? 0.09 : z > 0 ? 0.2 : 0.16;
  if (k >= 0) { const q = P[k], v = V[k], l = Math.hypot(v.x, v.y, v.z), n = Math.min(most, Math.hypot(l, deep)), R = Math.max(1 / Math.sqrt(q.w), r); q.set(lerp(q.x, x, 0.3), q.y, lerp(q.z, z, 0.3), 1 / (R * R)); v.set(lerp(v.x / l, dx, 0.4) * n, lerp(v.y / l, dy, 0.4) * n, lerp(v.z / l, dz, 0.4) * n, 0); return; }
  if (DENT.n.value < DENT.N) k = DENT.n.value++; else { k = 0; for (let i = 1; i < DENT.N; i++) if (V[i].length() < V[k].length()) k = i; if (V[k].length() > deep) return; } const n = Math.min(most, deep); P[k].set(x, y, z, 1 / (r * r)); V[k].set(dx * n, dy * n, dz * n, 0);
}
function dentHit(v, wx, wz, nx, nz, wide) {   // a blow of v m/s at this place, pushing that way; wide: half the width of what stood there
  RADIO.jolt = Math.max(RADIO.jolt, clamp(v / 12, 0, 1)); if (v > 7.5 && coreMask(wx, wz) > 0.5) radioNews(['K_R_CRASH'], 900); if (v > 5) nerveShock(Math.min(8, v * 0.45));   // the set in the dash skips, and somebody phones the station
  const D = DRIVE; if (v < 3) return; const c = Math.cos(D.yaw), s = Math.sin(D.yaw), ex = wx - D.p.x, ez = wz - D.p.z, dx = nx * c - nz * s, dz = nx * s + nz * c; let x = clamp(ex * c - ez * s, -0.93, 0.93), z = clamp(ex * s + ez * c, -2.62, 2.62); const y = Math.abs(dz) > 0.7 ? 0.56 : 0.64;
  const deep = clamp((v - 2.2) * 0.0135, 0, 0.2), big = wide > 0.6 && Math.abs(dz) > 0.93, r = clamp((big ? 0.62 : 0.34) + 0.03 * v, 0.38, 1.0); if (Math.abs(dz) > 0.7) z = Math.sign(z) * 2.6; else if (Math.abs(dx) > 0.7) x = Math.sign(x) * 0.95;
  dentAdd(x, y, z, dx, 0, dz, r, deep); if (dz < -0.7 && z > 0 && v > 7) dentAdd(x * 0.5, 0.92, 1.75, 0, 1, -0.15, 0.62, (v - 6) * 0.007);   // the hood folds up in the middle
  // ---- lamps and glass near the blow
  const B = DENT.broke.value; for (const [k, lx, lz] of [['x', 0.66, 2.6], ['y', -0.66, 2.6], ['z', 0.55, -2.6], ['w', -0.55, -2.6]]) { const w = Math.max(0, 1 - ((lx - x) ** 2 + (lz - z) ** 2) / (r * r)); if (w * w * deep > 0.042) B[k] = 1; }
  if (z > 0 && v > 11.5 && dz < -0.6) DENT.crack = 1;
}
function dentStep(dt) {   // once per picture
  const D = DRIVE; if (!D.obj) return; DENT.body.value.setFromMatrix4(D.mb); if (D.door > 0.001) DENT.door.value.setFromMatrix4(_ioM.copy(D.mb).multiply(doorTurn(D.door))); else DENT.door.value.copy(DENT.body.value);
  // ---- hot water on a hot engine: it steams while it runs and for a while after
  const hurt = smooth(0.42, 0.85, D.dmg), hot = D.run >= 1 ? 1 : 0; DENT.heat = lerp(DENT.heat || 0, hot, 1 - Math.exp(-dt / (hot ? 6 : 25))); const k = hurt * DENT.heat; if (k > 0.03 && SPRAY.mesh && dt < 0.2 && ME.distanceToSquared(D.p) < 90 * 90) { DENT.steam = Math.min(4, DENT.steam + dt * lerp(5, 17, k)); while (DENT.steam >= 1) { DENT.steam--; const x = (Math.random() - 0.5) * 1.1, q = carP(x, 0.88, 2.0 + Math.random() * 0.45, _ioV); sprayPuff(q.x, q.y, q.z, D.v.x * 0.72 + (Math.random() - 0.5) * 0.35, 0.55 + 0.7 * Math.random(), D.v.z * 0.72 + (Math.random() - 0.5) * 0.35, 0.16 + 0.2 * k * Math.random(), 0.9 + 0.8 * Math.random(), 0.1 + 0.16 * k, 0); } } else DENT.steam = 0;
  // ---- it misses a beat now and then
  if (D.on && D.run >= 1 && D.dmg > 0.5) { if ((DENT.next -= dt) <= 0) { DENT.next = lerp(6, 1.6, smooth(0.5, 1, D.dmg)) * (0.5 + Math.random()); DENT.cough = 0.09 + 0.16 * Math.random(); D.jolt = Math.min(1, D.jolt + 0.12); } } DENT.cough = Math.max(0, DENT.cough - dt);
}
const dentPower = () => (1 - 0.42 * smooth(0.3, 1, DRIVE.dmg)) * (DENT.cough > 0 ? 0.1 : 1);   // how much of the gas pedal arrives: it always gets home
const dentLamp = () => { const B = DENT.broke.value; return 1 - 0.4 * (B.x + B.y); };
function deaconFix() { const D = DRIVE; D.dmg = 0; DENT.n.value = 0; DENT.crack = 0; DENT.cough = 0; DENT.broke.value.set(0, 0, 0, 0); for (const v of DENT.d.value) v.set(0, 0, 0, 0); }
const deaconHurt = () => DRIVE.dmg > 0.015 || DENT.n.value > 0;
// ---------------------------------------------------------------- the crack in the windshield: a star of hair lines with a few rings, laid on the glass
function crackGeo() {
  const P = [], N = [], A = [], S = [], U2 = [], r = mulberry32(1967), cx = -0.2, ct = 0.43, on = (a, q, h) => DASH.at(clamp(cx + Math.cos(a) * q, -0.72, 0.72), clamp(ct + Math.sin(a) * q * 0.9, 0.035, 0.69), h), line = (a, b, w0, w1) => {
    for (const [h, f] of [[0.0025, 1], [-0.0085, -1]]) { const [p, n] = on(...a, h), [q] = on(...b, h), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, s = [(d[1] * n[2] - d[2] * n[1]) / l, (d[2] * n[0] - d[0] * n[2]) / l, (d[0] * n[1] - d[1] * n[0]) / l], v = [[p, w0], [p, -w0], [q, -w1], [q, w1]].map(([o, w]) => [o[0] + s[0] * w, o[1] + s[1] * w, o[2] + s[2] * w]); for (const i of f > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...v[i]); N.push(n[0] * f, n[1] * f, n[2] * f); A.push(0.86, 0.88, 0.87, 1); S.push(60, 0, 0, 255); U2.push(0.004, 0.004); } } };
  const R = 13, ray = []; for (let i = 0; i < R; i++) { let a = (i + 0.7 * (r() - 0.5)) / R * 6.283, q = 0.012; const far = 0.13 + 0.5 * r() * r() + (i % 4 === 0 ? 0.2 : 0), L = [[a, q]]; while (q < far) { q += 0.03 + 0.05 * r(); a += (r() - 0.5) * 0.16 * Math.min(1, 0.1 / q + 0.3); L.push([a, q]); } ray.push(L); for (let k = 1; k < L.length; k++) { const w = (j) => 0.0012 * (1 - 0.75 * j / L.length); line(L[k - 1], L[k], w(k - 1), w(k)); } }
  for (const q of [0.028, 0.06, 0.105]) for (let i = 0; i < R; i++) { if (r() < 0.25 + q * 3) continue; const at = (L) => { let k = 1; while (k < L.length - 1 && L[k][1] < q) k++; const [a, b] = [L[k - 1], L[k]], t = clamp((q - a[1]) / (b[1] - a[1]), 0, 1); return [lerp(a[0], b[0], t), q * (0.92 + 0.16 * r())]; }, a = at(ray[i]), b = at(ray[(i + 1) % R]); if (b[0] < a[0] - 1) b[0] += 6.283; line(a, b, 0.0008, 0.0008); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(S, 4)); return g;
}
// ---------------------------------------------------------------- Olsen's service bay
function dentShop() {
  const F = CIVIC.gas; if (!F) return; const at = F.P(2.25, 1.2, -4.35), near = () => Math.hypot(DRIVE.p.x - at.x, DRIVE.p.z - at.z) < 17 && !DRIVE.on;
  const ok = () => CIVIC.open && near() && deaconHurt(), man = PEOPLE.list.find((p) => p.kind === 'overall' && Math.hypot(p.pos.x - 23.2, p.pos.z + 240.55) < 1), face = new THREE.Vector3();
  ACTIONS.push({ at, r: 2.6, label: 'Have the Deacon fixed', on: ok, run: dentMend });
  if (man) ACTIONS.push({ at: () => face.set(man.pos.x, man.pos.y + 1.5, man.pos.z), r: 2.1, label: 'Ask Olsen to fix the Deacon', on: () => man.active && ok(), run: dentMend });
}
function dentMend() {   // the picture goes black, an hour or three go by
  const H = HERO, h = 0.6 + 2.2 * DRIVE.dmg; if (H.locked) return; H.locked = true; const el = $('dark'); el.classList.add('on'); setTimeout(() => { passTime(h); deaconFix(); dsMend?.(); }, 900); setTimeout(() => { el.classList.remove('on'); H.locked = false; showToast(h < 1.2 ? 'An hour later' : h < 2 ? 'Two hours later' : 'Three hours later'); }, 2600);
}

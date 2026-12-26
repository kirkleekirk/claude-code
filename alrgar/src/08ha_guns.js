// =====================================================================================
// GUNS IN HIS HANDS — draw, carry, aim, fire, reload. How they look: 08h_gun_models.js; what he owns: GAME.arms.
// GUN.want is what he should be holding, GUN.id what he holds, GUN.k how far it is out (0 on his back, 1 in his hands). Every way of holding is a "hold": where the right hand is (p), where the gun points (d) and
// where its top points (u), in his own space (x to his left, y up, z ahead); gunPose mixes the holds of the moment and puts both hands on the gun.
// The flashlight changes hands while a gun is out (GUN.side): in the left it lies along the barrels when he aims; otherwise the gun hangs in his right.
// =====================================================================================
function newArms() { return { on: '', has: {}, shell: 'salt', in: [0, 0], n: { salt: 0, iron: 0, buck: 0, rev: 0, flare: 0 }, drum: 0, tube: 0 }; }   // in: what lies in the two barrels; drum: rounds in the revolver; tube: a flare in the flare gun
const GUN = { id: '', fist: 1.9, spent: [], want: '', k: 0, then: null, aim: 0, av: 0, rv: 0, lh: 0, lv: 0, pit: 1, slip: [0, 0, 0], low: 0, side: 0, seq: null, i: 0, t: 0, sk: 0, rl: 0, open: 0, kick: 0, kv: 0, flash: 0, cool: 0, trig: 0, auto: 0, left: 0, cut: 0, by: 0, bn: 0, br: 0, bl: 0, hd: 0, far: 14, M: new THREE.Matrix4(), F: new THREE.Matrix4(), muz: new THREE.Vector3(), at: new THREE.Vector3(), lamp: null, on: false, drawn: false, shots: 0 };
const _gnA = new THREE.Vector3(), _gnB = new THREE.Vector3(), _gnC = new THREE.Vector3(), _gnM = new THREE.Matrix4(), _gnN = new THREE.Matrix4(), _gnW = new THREE.Matrix4(), _gnQ = new THREE.Quaternion(), _gnK = new THREE.Color();
const gunFree = () => CAM.mode === 'walk' && !TITLE.on && !DRIVE.on && !DRIVE.act && !LOOKC.on && !LEDG.on;
const gunOut = () => GUN.id !== '' && GUN.k > 0.98;
const gunRounds = (id) => { const A = GAME.arms; return id === 'gun' ? (A.in[0] ? 1 : 0) + (A.in[1] ? 1 : 0) : id === 'rev' ? A.drum : id === 'flare' ? A.tube : 0; };
const gunSpare = (id) => { const A = GAME.arms; return id === 'gun' ? A.n[A.shell] : id === 'rev' ? A.n.rev : id === 'flare' ? A.n.flare : 0; };
function readArms(a) {   // from a save: only what makes sense
  const N = newArms(); if (!a || typeof a !== 'object') return N; const int = (v, most) => (Number.isFinite(v) ? clamp(Math.round(v), 0, most) : 0); for (const id of Object.keys(GUNS)) if (a.has && a.has[id]) N.has[id] = 1; if (SHELLS[a.shell]) N.shell = a.shell; for (const i of [0, 1]) if (a.in && SHELLS[a.in[i]]) N.in[i] = a.in[i]; for (const k of Object.keys(N.n)) N.n[k] = int(a.n && a.n[k], 99); N.drum = int(a.drum, 6); N.tube = int(a.tube, 1); N.on = N.has[a.on] ? a.on : ''; return N;
}

// ---------------------------------------------------------------- what he wants to hold
function gunWant(id, then = null) { const S = GUN; if (id && storyOnly()) return false; if (id && (!GAME.arms.has[id] || !gunFree() || HANDY.kind)) return false; if (id && HERO.view === 2) { S.back = true; nextView(); } else if (!id && S.back) { S.back = false; if (HERO.view === 0 && !then) S.eyes = true; } if (S.want !== id) { S.want = id; S.seq = null; S.trig = 0; if (id) GAME.arms.on = id; } S.then = then; return true; }
function gunKey() { const A = GAME.arms; if (GUN.want) return gunWant(''); const id = A.has[A.on] ? A.on : Object.keys(A.has)[0]; if (id) gunWant(id); }   // out, or away again
function gunAway(then) { if (!GUN.id && !GUN.want) return then(); gunWant('', then); }   // put it away first, then do this
function gunGone() { Object.assign(GUN, { id: '', want: '', k: 0, seq: null, then: null, trig: 0, auto: 0, open: 0, rl: 0, aim: 0, low: 0, cut: 0 }); }   // at once: he sits down in the car, a save was read
function fireKey(on) { const S = GUN; S.held = on; if (!on || !S.id || !gunFree()) return; S.trig = 0.7; if (!HERO.aimOn) { HERO.aimOn = true; S.auto = 1.1; } else if (S.auto > 0) S.auto = 1.1; }
function gunReload() {
  const S = GUN, A = GAME.arms, id = S.id; if (!id || id === 'blade' || S.seq || S.k < 0.98) return false; if (id === 'gun' && A.n[A.shell] === 0) { const o = Object.keys(SHELLS).find((q) => A.n[q] > 0); if (o && gunRounds(id) < 2) A.shell = o; }
  const full = id === 'gun' ? 2 : id === 'rev' ? 6 : 1, room = full - gunRounds(id); if (!room || !gunSpare(id)) return false; const n = Math.min(room, gunSpare(id)); S.seq = id === 'gun' ? [['open', 0.36], ['pocket', 0.44], ['in1', 0.42], ...(n > 1 ? [['in2', 0.34]] : []), ['shut', 0.32], ['up', 0.24]] : [['open', 0.3], ['pocket', 0.42], ['in1', 0.55], ['shut', 0.3], ['up', 0.2]]; S.i = 0; S.t = 0; S.trig = 0; gunSound('open', id); return true;
}
function gunPut() {   // one shell goes in (a revolver gets all it can take)
  const A = GAME.arms, id = GUN.id; if (id === 'gun') { const i = A.in[0] ? 1 : 0; if (!A.in[i] && A.n[A.shell] > 0) { A.in[i] = A.shell; A.n[A.shell]--; } } else if (id === 'rev') { const q = Math.min(6 - A.drum, A.n.rev); A.drum += q; A.n.rev -= q; } else if (id === 'flare' && !A.tube && A.n.flare > 0) { A.tube = 1; A.n.flare--; } ledgerStale(); gunSound('in', id); }
function gunShell(d = 1) { const A = GAME.arms, L = Object.keys(SHELLS), i = L.indexOf(A.shell); for (let k = 1; k <= 3; k++) { const s = L[(i + d * k + 9) % 3]; if (s !== A.shell && A.n[s] > 0) { shellPick(s); return; } } }
function shellPick(s) { const A = GAME.arms; if (A.shell === s) return; A.shell = s; if (GUN.id === 'gun' && !GUN.seq && A.in.some((q) => q && q !== s) && A.n[s] > 0) { for (const i of [0, 1]) if (A.in[i] && A.in[i] !== s) { A.n[A.in[i]]++; A.in[i] = 0; } gunReload(); } }   // the others come out of the barrels again

function gunStep(dt) {   // from step(), after he has moved
  const S = GUN, A = GAME.arms, H = HERO, ex = (r) => 1 - Math.exp(-dt * r); if (dt <= 0) return;
  if (DRIVE.on || (DRIVE.act && DRIVE.act.kind !== 'walk') || TITLE.on) { if (S.id) gunGone(); } else if (DRIVE.act || CAM.mode !== 'walk') S.want = '';
  const pass = H.torch > 0.3 && S.side < 0.5;   // first the flashlight changes hands
  if (S.id !== S.want) { S.k -= dt / 0.5; if (S.k <= 0) { S.k = 0; S.id = S.want; S.open = 0; if (S.id) gunSound('draw', S.id); } } else if (S.id && !pass) { const was = S.k; S.k = Math.min(1, S.k + dt / 0.62); if (was < 0.98 && S.k >= 0.98 && gunRounds(S.id) === 0 && S.id !== 'blade') gunReload(); }
  if (!S.id && S.eyes) { S.eyes = false; if (HERO.view === 0 && !S.want && CAM.mode === 'walk') { nextView(); nextView(); } }
  if (!S.id && S.then && !S.want) { const f = S.then; S.then = null; f(); }
  S.side = clamp(S.side + (S.id ? 1 : -1) * dt * 3.4, 0, 1); S.cool = Math.max(0, S.cool - dt); S.trig = Math.max(0, S.trig - dt); S.flash = Math.max(0, S.flash - dt); S.cut = Math.max(0, S.cut - dt / 0.52);
  if (S.auto > 0 && !S.held) { S.auto -= dt; if (S.auto <= 0) { S.auto = 0; H.aimOn = false; } }
  // ---- loading, one movement after the other
  if (S.seq) { const [w, len] = S.seq[S.i]; S.t += dt; S.sk = clamp(S.t / len, 0, 1); S.open = w === 'open' ? smooth(0.1, 0.9, S.sk) : w === 'shut' ? 1 - smooth(0.25, 0.8, S.sk) : w === 'up' ? 0 : 1; if (S.t >= len) { if (w === 'in1' || w === 'in2') gunPut(); if (w === 'open' && S.shots > 0) { S.shots = 0; gunEject(); } S.t = 0; S.sk = 0; S.i++; if (S.seq[S.i]?.[0] === 'shut') S.snap = true; if (!S.seq[S.i]) { S.seq = null; S.open = 0; } } if (S.snap && w === 'shut' && S.sk > 0.7) { S.snap = false; gunSound('shut', S.id); } }
  const ease = (k, v, to, w) => { const e = Math.exp(-w * dt), x = S[k] - to, j = (S[v] + w * x) * dt; S[v] = (S[v] - w * j) * e; S[k] = to + (x + j) * e; };   // like ex(), but it also starts softly: an arm has weight
  ease('rl', 'rv', S.seq && S.seq[S.i][0] !== 'up' ? 1 : 0, 23); if (!S.seq && S.rl < 0.002) S.rl = S.rv = 0;
  // ---- where he aims, and whether somebody stands there
  const aim = S.id && S.want && (!S.seq || S.seq[S.i][0] === 'up') ? H.aim : 0; ease('aim', 'av', aim, 32); if (S.aim < 0.003 && aim === 0) S.aim = S.av = 0; ease('lh', 'lv', S.id && S.want && (S.seq && S.seq[S.i][0] !== 'up' || aim > 0.3 && !S.friend) ? 1 : 0, 14); if (S.lh < 0.002) S.lh = 0; gunLook(dt); S.low = lerp(S.low, S.aim > 0 && S.friend ? 1 : 0, ex(S.friend ? 9 : 6));
  // ---- the trigger
  if (S.trig > 0 && gunOut() && !S.seq && S.cool <= 0) { if (S.id === 'blade') { S.trig = 0; S.cool = 0.62; S.cut = 1; S.hit = false; gunSound('swing'); } else if (H.aim > 0.86 && S.aim > 0.8) { if (S.friend) S.trig = 0; else if (gunRounds(S.id) > 0) { S.trig = 0; gunFire(); } else { S.trig = 0; S.cool = 0.3; gunSound('click'); gunReload(); } } }
  // ---- the blow against his shoulder: a spring
  { const w = 21, e = Math.exp(-w * dt), j = (S.kv + w * S.kick) * dt; S.kv = (S.kv - w * j) * e; S.kick = (S.kick + j) * e; const long = GUNS[S.id]?.long, a = S.aim * (1 - 0.8 * S.low); const c = S.cut > 0 ? 1 - S.cut : 1, sw = c < 0.28 ? -0.38 * smooth(0, 0.28, c) : c < 0.58 ? lerp(-0.38, 0.5, smooth(0.28, 0.54, c)) : 0.5 * (1 - smooth(0.58, 1, c)); S.by = lerp(S.by, (long ? -0.5 * a : 0) + sw, ex(S.cut > 0 ? 26 : 12)); S.bl = 0.2 * smooth(0.25, 0.5, c) * (1 - smooth(0.6, 1, c)); S.hd = 0.3 * smooth(0, 1, S.rl) - S.bl; S.bn = (long ? 0.13 : 0.02) * a - 0.09 * S.kick; S.br = (long ? 0.17 : 0) * a; }
  if (S.lamp) { const L = S.lamp; L.level = S.flash > 0 ? 1 : S.aim > 0.3 ? 0.012 : 0; if (L.level > 0) L.pos.copy(S.muz); }   // a phone has two real lamps: ask for one before the shot falls
}
const _gnO = new THREE.Vector3(), _gnD = new THREE.Vector3();
function gunLook(dt) {   // the point in the middle of the picture
  const S = GUN, H = HERO; S.friend = false; if (!S.id || H.aim < 0.05) return; camera.getWorldDirection(_gnD); _gnO.copy(camera.position); const near = Math.max(0.3, H.boom + 0.35); _gnO.addScaledVector(_gnD, near); const h = gunRay(_gnO, _gnD, 60, false), far = near + h.t; S.far = lerp(S.far, clamp(far, 3.2, 60), 1 - Math.exp(-dt * 18)); S.at.copy(camera.position).addScaledVector(_gnD, S.far);
  for (const p of PEOPLE.list) { if (!p.active || p.mode === 'watch' || p.foe) continue; const dx = p.pos.x - _gnO.x, dz = p.pos.z - _gnO.z, l = dx * _gnD.x + dz * _gnD.z, f = _gnD.x * _gnD.x + _gnD.z * _gnD.z; if (l < -0.5 || f < 0.05) continue; const t = Math.max(0, l / f); if (t > 26 || t > h.t + 0.4) continue; const wide = 0.42 + t * 0.012, y = _gnO.y + _gnD.y * t - p.pos.y; if (Math.hypot(dx - _gnD.x * t, dz - _gnD.z * t) < wide && y > -0.15 && y < 2) { S.friend = true; break; } }   // nobody in this town gets a barrel pointed at them
}
// what a straight line from o along d meets first: { t: how far, kind: 'air' | 'wall' | 'tree' | 'ground' | 'water' }
function gunRay(o, d, far, fine = true) {
  const R = { t: far, kind: 'air' }; { const q = boomClear(o.x, o.y, o.z, o.x + d.x * far, o.y + d.y * far, o.z + d.z * far, 0.004) * far; if (q < far - 0.01) { R.t = q; R.kind = 'wall'; } }
  const y0 = WORLD.waterLevel; if (d.y < -1e-4) { const t = (y0 - o.y) / d.y; if (t > 0 && t < R.t) { R.t = t; R.kind = 'water'; } }
  const n = fine ? 0.4 : 0.8; let was = 0; for (let t = n; t < R.t + n; t += n * (1 + t * 0.03)) { const e = Math.min(t, R.t), x = o.x + d.x * e, y = o.y + d.y * e, z = o.z + d.z * e, foot = Math.max(y + 0.3, HERO.p.y + 0.4); let hit = '';
    if (y < groundHeight(x, z, foot)) hit = 'ground'; else if (CABIN.in && CABIN.solid(_gnC.set(x, y, z))) hit = 'wall'; else if (y - HERO.p.y < 14) trunksNear(x, z, 0.02, () => { hit = 'tree'; });
    if (hit) { let a = was, b = e; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, X = o.x + d.x * m, Y = o.y + d.y * m, Z = o.z + d.z * m; let in_ = Y < groundHeight(X, Z, foot) || (hit === 'wall' && CABIN.solid(_gnC.set(X, Y, Z))); if (hit === 'tree') trunksNear(X, Z, 0.02, () => { in_ = true; }); if (in_) b = m; else a = m; } if (b < R.t) { R.t = b; R.kind = hit; } break; } was = e; if (e >= R.t) break; }
  return R;
}
// ---------------------------------------------------------------- a shot. FOES are the ones it can hurt: each has pos, high (how tall), wide, and struck(what, share of the charge, from where, how high)
const FOES = [];
function gunFire() {
  const S = GUN, A = GAME.arms, H = HERO, id = S.id, long = id === 'gun', what = long ? A.in[0] || A.in[1] : id; if (long) { if (A.in[0]) A.in[0] = 0; else A.in[1] = 0; } else if (id === 'rev') A.drum--; else A.tube--; ledgerStale(); if (long) S.spent.push(what); S.shots++; S.cool = long ? 0.34 : 0.26;
  camera.getWorldDirection(_gnD); const o = S.muz.clone(), aimAt = S.at.clone(); { const near = Math.max(0.3, H.boom + 0.35); _gnO.copy(camera.position).addScaledVector(_gnD, near); const h = gunRay(_gnO, _gnD, 90); aimAt.copy(_gnO).addScaledVector(_gnD, h.t); } const d = aimAt.sub(o).normalize(), n = long ? (what === 'salt' ? 8 : 7) : 1, wide = what === 'salt' ? 0.055 : what === 'rev' ? 0.004 : long ? 0.028 : 0.002; const share = new Map(); let seen = 0;
  { const r = blockedMuzzle(o); if (r) o.copy(r); }
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, r = i === 0 ? 0 : wide * Math.sqrt(Math.random()); _gnA.set(d.z, 0, -d.x).normalize(); _gnB.crossVectors(d, _gnA); const q = d.clone().addScaledVector(_gnA, Math.cos(a) * r).addScaledVector(_gnB, Math.sin(a) * r).normalize(), h = gunRay(o, q, what === 'salt' ? 26 : 90); let best = null, bt = h.t;
    for (const F of FOES) { if (F.gone) continue; const t = foeRay(F, o, q); if (t !== null && t < bt) { bt = t; best = F; } } if (best) { const s = share.get(best) || { n: 0, t: bt, y: 0, w: 0 }; s.n++; if (best.foe && weakHit(best, o, q)) s.w += i ? 1 : 2; s.y += o.y + q.y * bt - best.pos.y; share.set(best, s); } else if (h.kind !== 'air' && seen < 6) { seen++; gunDust(o, q, h, what); } }
  for (const [F, s] of share) F.struck(what, s.n / n, s.t, s.y / s.n, s.w >= 2);
  S.kv += long ? 34 : id === 'rev' ? 22 : 16; S.flash = 0.055; S.spin = Math.random() * 6.28; CAM.pitch = clamp(CAM.pitch + (long ? 0.034 : 0.018), -1.15, 1.15); CAM.yaw += (Math.random() - 0.5) * (long ? 0.016 : 0.01); H.quiet = 0; gunSound('shot', id, what); if (id === 'flare') flareGo(o, d);
  for (let i = 0; i < (long ? 7 : 3); i++) { const k = 0.05 + i * 0.13, v = (long ? 5.5 : 3) * (1 - i * 0.11); airPuff(o.x + d.x * k, o.y + d.y * k, o.z + d.z * k, d.x * v + (Math.random() - 0.5) * 0.8, d.y * v + 0.25 + Math.random() * 0.4, d.z * v + (Math.random() - 0.5) * 0.8, long ? 0.14 + 0.05 * i : 0.08, 1.1 + Math.random() * 0.9, 0.34); }
  peopleScare(H.p.x, H.p.z, 62); gunHeard(H.p.x, H.p.z, id);
}
function blockedMuzzle(o) { const H = HERO, x = H.p.x, y = o.y, z = H.p.z, q = boomClear(x, y, z, o.x, y, o.z, 0.01); return q < 0.999 ? new THREE.Vector3(x + (o.x - x) * q * 0.9, y, z + (o.z - z) * q * 0.9) : null; }   // the barrels stick through a wall: the shot starts on this side
function foeRay(F, o, d) { const dx = F.pos.x - o.x, dz = F.pos.z - o.z, f = d.x * d.x + d.z * d.z; if (f < 1e-4) return null; const t = (dx * d.x + dz * d.z) / f; if (t < 0) return null; const y = o.y + d.y * t - F.pos.y; return y > -0.05 && y < F.high && Math.hypot(dx - d.x * t, dz - d.z * t) < F.wide ? t : null; }
function gunDust(o, d, h, what) {   // where it hits: a little of whatever stands there
  const t = Math.max(0, h.t - 0.05), x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, w = h.kind === 'water', k = clamp(1 - t / 45, 0.25, 1); if (w) { for (let i = 0; i < 2; i++) sprayPuff(x, y + 0.05, z, (Math.random() - 0.5) * 0.7, 2.2 + Math.random(), (Math.random() - 0.5) * 0.7, 0.1, 0.6, 0.5); return; }
  for (let i = 0; i < 2; i++) airPuff(x, y, z, -d.x * (0.7 + Math.random()) + (Math.random() - 0.5) * 0.6, 0.35 + Math.random() * 0.8 + (h.kind === 'ground' ? 0.8 : 0), -d.z * (0.7 + Math.random()) + (Math.random() - 0.5) * 0.6, what === 'salt' ? 0.07 : 0.05, 0.55 + Math.random() * 0.6, (what === 'salt' ? 0.5 : 0.34) * k);
}
// ---------------------------------------------------------------- empty shells: two, that jump out behind and lie there for a while
const EMPTIES = [];
function gunEject() { if (GUN.id !== 'gun' || HERO.row < 0) return; const y = HERO.yaw, L = GUN.spent.splice(0).slice(-2); for (let i = 0; i < L.length; i++) { const s = i ? 1 : -1; _gnA.set(s * 0.0125, 0.02, 0.13).applyMatrix4(GUN.M); EMPTIES.push({ p: _gnA.clone(), v: new THREE.Vector3(-Math.sin(y) * 0.9 - Math.cos(y) * (0.5 + s * 0.2), 1.5 + 0.3 * s, -Math.cos(y) * 0.9 + Math.sin(y) * (0.5 + s * 0.2)), r: new THREE.Euler(Math.random() * 6, y, 0), t: 0, c: L[i], down: false }); } while (EMPTIES.length > 4) EMPTIES.shift(); }
function emptiesStep(dt) { for (let i = EMPTIES.length - 1; i >= 0; i--) { const E = EMPTIES[i]; E.t += dt; if (E.t > 40) { EMPTIES.splice(i, 1); continue; } if (!E.down) { E.v.y -= 9.8 * dt; E.p.addScaledVector(E.v, dt); E.r.x += dt * 17; const g = groundHeight(E.p.x, E.p.z, E.p.y + 0.4) + 0.0105; if (E.p.y < g) { E.p.y = g; if (E.v.y < -1) { E.v.y *= -0.3; E.v.x *= 0.5; E.v.z *= 0.5; shellSound(); } else { E.down = true; E.r.set(0, E.r.y + E.r.x, 0); } } } } }

// ---------------------------------------------------------------- a flare: goes far, burns red for a while where it comes down, on water too
const FLARE = { on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, puff: 0, lie: false, lamp: null, d: new THREE.Vector3() }; const _flC = new THREE.Color();
function flareGo(o, d) { const F = FLARE; F.on = true; F.lie = false; F.t = 0; F.p.copy(o); F.v.copy(d).multiplyScalar(42); F.v.y += 1.6; }
function flareStep(dt) {
  const F = FLARE; if (!F.on) return; F.t += dt; if (F.t > 17) { F.on = false; F.lamp.level = 0; return; }
  if (!F.lie) { F.v.multiplyScalar(Math.exp(-0.85 * dt)); F.v.y -= 5.2 * dt; const l = F.v.length(); F.d.copy(F.v).divideScalar(l || 1); const h = gunRay(F.p, F.d, Math.max(0.05, l * dt)); if (h.kind === 'air') F.p.addScaledVector(F.v, dt); else { F.p.addScaledVector(F.d, Math.max(0, h.t - 0.06)); if (h.kind === 'ground' || h.kind === 'water') { if (h.kind === 'water' || l < 7) { F.lie = true; F.p.y += 0.03; } else { F.v.set(F.v.x * 0.42, Math.abs(F.v.y) * 0.32, F.v.z * 0.42); F.p.y += 0.05; } } else { F.v.set(-F.d.x * 2.2 + (Math.random() - 0.5) * 2, 1, -F.d.z * 2.2 + (Math.random() - 0.5) * 2); } } }
  const k = smooth(0, 0.12, F.t) * (1 - smooth(13, 17, F.t)) * (0.86 + 0.14 * Math.sin(F.t * 41) * Math.sin(F.t * 17)); F.lamp.level = k; F.lamp.pos.copy(F.p); F.lamp.pos.y += F.lie ? 0.35 : 0; if ((F.puff -= dt) < 0) { F.puff = 0.07; airPuff(F.p.x, F.p.y + 0.05, F.p.z, (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 0.09, 2.2, 0.22); }
  F.k = k;
}
function flareDraw() { const F = FLARE; if (!F.on) return; const s = 7 + 2 * F.k; _gnM.makeScale(s, s, s).setPosition(F.p); FOLK.prop('coal', _gnM, _flC.setRGB(14 * F.k, 2.2 * F.k, 1.1 * F.k)); }
// ---------------------------------------------------------------- the first gun, out of the footlocker; the lamps a shot needs
function gunFound() { const A = GAME.arms; if (A.has.gun || GAME.trunk.gun) return; A.has.gun = 1; A.on = 'gun'; A.shell = 'salt'; A.in = ['salt', 'salt']; A.n.salt += 6; A.n.iron += 6; setTimeout(gunTip, 1800); }
function gunTip() { if (LEDG.on || LOOKC.on || TITLE.on) { setTimeout(gunTip, 1500); return; } tip('gun', 'Old Testament', IS_TOUCH ? 'Tap the gun button to take it off your back, hold it to choose shells. Salt turns the dead, iron puts them down. Buckshot is for the living.' : PAD.on ? 'RB takes it off your back, LT aims, RT fires, hold LB to choose shells. Salt turns the dead, iron puts them down. Buckshot is for the living.' : 'Hold Tab to choose, right mouse aims, left fires, R loads. The mouse wheel changes shells. Salt turns the dead, iron puts them down. Buckshot is for the living.'); }
function buildGuns() { const L = (o) => addAnchor({ pos: new THREE.Vector3(0, -60, 0), glow: 0, kind: 'lamp', group: 'blink', level: 0, first: true, flicker: 0, ...o }); GUN.lamp = L({ color: new THREE.Color(1, 0.62, 0.3), power: 150, distance: 24 }); FLARE.lamp = L({ color: new THREE.Color(1, 0.13, 0.07), power: 230, distance: 44, glow: 1.3 }); }
// ---------------------------------------------------------------- gunfire in a small town: whoever walks, runs; whoever stands, looks
function peopleScare(x, z, r) { for (const p of PEOPLE.list) { if (!p.active || p.mode === 'watch' || p.foe) continue; const d = Math.hypot(p.pos.x - x, p.pos.z - z); if (d > r) continue; p.flee = 7 + Math.random() * 5; p.fleeX = x; p.fleeZ = z; if (p.path) { p.wait = 0.15 + Math.random() * 0.4 + d * 0.004; const q = _gnA.set(0, 0, 0); pathAt(p.path, clamp(p.s + 4, 0, p.path.len), q); const a = Math.hypot(q.x - x, q.z - z); pathAt(p.path, clamp(p.s - 4, 0, p.path.len), q); const b = Math.hypot(q.x - x, q.z - z); p.dir = a >= b ? 1 : -1; } } }

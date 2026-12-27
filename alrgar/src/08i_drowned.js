// =====================================================================================
// THE DROWNED — thirty-one off the Constance and everybody the Sound took before them, in what they went down in. At night (23:00 to 4:00) they walk up out of the water
// where somebody stands near the shore: slow, never one alone, without a word. They take hold of him (HP: 08ia_health.js). Salt staggers them, iron takes them apart, lead goes through.
//   DROWN.list     who is out; each is also one of FOES (08ha_guns.js) and is drawn like a townsman (07e_folk.js) with p.wet and p.melt
//   drownCall(n, x, z, opt)   n of them from the water nearest to (x, z); missions call this. DROWN.wild: whether they come by themselves
//   p.st           come, lunge, grab, reel (hurt, thrown back), kneel (too much salt), fall (iron), climb (over an edge), leave
// =====================================================================================
const DROWN = { on: true, wild: true, list: [], wait: 25, n: 0, free: 0, tick: 0, near: 1e9, met: false, pools: [], held: null, eerie: new THREE.Vector3() };
const _dwA = new THREE.Vector3(), _dwB = new THREE.Vector3(), _dwC = new THREE.Vector3();
const OILS = [[0.105, 0.066, 0.017], [0.034, 0.029, 0.021], [0.052, 0.050, 0.026], [0.130, 0.080, 0.018]], SOGS = [0x4e3c18, 0x25231f, 0x35351f, 0x584216];   // oilskin: linseed yellow gone brown, and tarred black

function drownBed(x, z, y = Infinity) { const g = groundHeight(x, z, y); return g < WORLD.waterLevel ? Math.min(g, terrainHeight(x, z)) : g; }   // groundHeight stops a hand below the water; they do not
function drownWay(x0, z0, x1, z1) {   // can somebody walk here in a straight line? The way in metres, or 0
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.5); let y = drownBed(x0, z0); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, h = drownBed(x, z, y + 0.5); if (h - y > 0.45 || y - h > 0.9) return 0; _dwA.set(x, h + 1, z); collide(_dwA, 0.3, true); if (Math.abs(_dwA.x - x) + Math.abs(_dwA.z - z) > 0.05) return 0; y = h; } return d;
}
function drownSpots(x, z, near = 12, far = 46) {   // deep enough to hide a man, and a way from there to (x, z)
  const L = [], W = WORLD.waterLevel; for (let a = 0; a < 20; a++) { const c = Math.cos(a * 0.31416 + 0.1), s = Math.sin(a * 0.31416 + 0.1); for (let d = 6; d <= far; d += 3) { const X = x + c * d, Z = z + s * d; if (drownBed(X, Z) > W - 1.95) continue; if (d < near) continue; const w = drownWay(X, Z, x, z), t = w ? 0 : drownLedge(X, Z, x, z); if (w || t) L.push({ x: X, z: Z, d, climb: !w, seen: inSight(X, W, Z, 0.5) }); break; } } return L;
}
function drownLedge(x0, z0, x1, z1) {   // nothing in the way but one edge he could climb over, and no railing on it
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.4), sx = (x1 - x0) / d, sz = (z1 - z0) / d; let y = drownBed(x0, z0), up = 0; for (let i = 1; i <= n; i++) { const x = x0 + sx * d * i / n, z = z0 + sz * d * i / n, h = drownBed(x, z, y + 0.4), top = drownBed(x, z, y + 3.3); if (up) { if (h > y + 0.45 || y - h > 0.9) return 0; _dwA.set(x, h + 1, z); collide(_dwA, 0.3, true); if (Math.abs(_dwA.x - x) + Math.abs(_dwA.z - z) > 0.05) return 0; y = h; continue; } if (top > y + 0.6 && top < y + 2.4 && y < WORLD.waterLevel) { if (!openEdge(x, top, z, sx, sz)) return 0; up = 1; y = top; continue; } if (h > y + 0.45 || y - h > 0.9) return 0; y = h; } return up ? d : 0;
}
function lowRoof(x, z, y, m = 2.4) { const t = drownBed(x, z, y + m); return t > y + 0.6 && t < y + m; }   // a deck over his head, too low to go under
function openEdge(x, y, z, s, c) { for (const f of [0.15, 0.45, 0.8]) { const X = x + s * f, Z = z + c * f; _dwA.set(X, y + 1, Z); collide(_dwA, 0.28, true); if (Math.abs(_dwA.x - X) + Math.abs(_dwA.z - Z) > 0.06) return false; } return true; }
function drownOne(x, z) {
  const i = DROWN.n++, r = (q) => Math.abs(Math.sin(i * 12.9898 + x * 7.23 + q * 78.233) * 43758.5) % 1, k = r(1), kind = k < 0.62 ? 'slicker' : k < 0.84 ? 'coat' : 'oldman', c = OILS[Math.floor(r(2) * OILS.length)], o = Math.floor(r(2) * OILS.length), m = kind === 'slicker' ? 1 : 1.3, T = [c.map((v) => v * m), [0.045, 0.042, 0.036], [0.07, 0.07, 0.062]];
  const p = { pos: new THREE.Vector3(x, drownBed(x, z), z), yaw: Math.atan2(HERO.p.x - x, HERO.p.z - z), phase: r(3), scale: 0.95 + 0.1 * r(4), seedA: r(5), kind: FOLK.kinds[kind] ? kind : 'slicker', mode: 'drown', pose: drownPose, foe: true, hatKind: kind === 'slicker' ? 'sog' : null, hat: SOGS[o], hatK: 1, tint: T, look: 0, v: 0, age: 0.8 + 0.4 * r(7), wet: 1, melt: 0, own: null,
    high: 1.86, wide: 0.42, gone: false, struck: drownStruck, st: 'come', t: 0, sp: 0, px: 0, pz: 0, life: 1, salt: 0, rec: 0, rv: 0, kn: 0, rch: 0, tilt: (r(8) - 0.5) * 0.62, pace: 0.66 + 0.34 * r(9), arm: r(10), cool: 0, side: r(11) < 0.5 ? 1 : -1, stuck: 0, round: 0, dur: 0, slosh: 0, prints: [], lands: 0, tw: 0, home: new THREE.Vector3(x, 0, z), touch: null };
  DROWN.list.push(p); FOES.push(p); return p;
}
function drownCall(n, x = HERO.p.x, z = HERO.p.z, opt = {}) {
  if (!FOLK.on) return 0; if (afloat(x, z)) { const E = drownEdges(n, x, z, opt.near ?? 5, opt.far ?? 30); E.forEach((e, i) => { const p = drownOne(e.x - e.s * 0.5, e.z - e.c * 0.5); riseAt(p, e); p.late = (opt.gap ?? 2.2) * i; }); return E.length; } const L = drownSpots(x, z, opt.near ?? 12, opt.far ?? 46).sort((a, b) => (a.seen - b.seen) * 30 + (a.climb - b.climb) * 8 + a.d - b.d); let out = 0; if (!L.length) return 0; const best = L[0];
  const M = L.filter((q) => Math.hypot(q.x - best.x, q.z - best.z) < 26 && q.d < best.d + 16); for (let i = 0; i < n; i++) { const q = M[i % M.length], e = Math.floor(i / M.length) * 1.7, a = i * 2.4; const X = q.x + Math.cos(a) * e, Z = q.z + Math.sin(a) * e; if (drownBed(X, Z) > WORLD.waterLevel - 1.8) continue; const p = drownOne(X, Z); p.late = (opt.gap ?? 2.2) * i; out++; } return out;
}
function drownClear() { for (const p of DROWN.list) p.gone = true; DROWN.list.length = 0; DROWN.held = null; for (let i = FOES.length - 1; i >= 0; i--) if (FOES[i].foe) FOES.splice(i, 1); }

// ---------------------------------------------------------------- what a hit does
function drownStruck(what, share, dist, y, weak = false) {   // weak: it went through the one place that counts (08j_sight.js)
  const p = this; if (p.gone || p.st === 'fall') return; const dx = p.pos.x - HERO.p.x, dz = p.pos.z - HERO.p.z, d = Math.hypot(dx, dz) || 1, push = (v) => { p.px += dx / d * v; p.pz += dz / d * v; }, held = p.st === 'grab'; if (held) heldEnd();
  const h = p.pos.y + clamp(y || 1.2, 0.3, 1.6), spill = (n, v) => { for (let i = 0; i < n; i++) sprayPuff(p.pos.x + dx / d * 0.15, h + (Math.random() - 0.5) * 0.3, p.pos.z + dz / d * 0.15, dx / d * v * (0.5 + Math.random()) + (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.5, dz / d * v * (0.5 + Math.random()) + (Math.random() - 0.5) * 1.6, 0.07 + Math.random() * 0.06, 0.45 + Math.random() * 0.35, 0.5, 0); };
  if (what === 'salt') { p.salt += share; push(0.7 + 2.3 * share); p.rv += 5 + 9 * share; if (p.st !== 'climb') drownGo(p, weak || p.salt > 1.45 ? 'kneel' : 'reel', weak ? 6.5 : p.salt > 1.45 ? 4.6 : 1.2 + 1.7 * share); if (p.st === 'kneel') p.salt = 0; else if (p.st === 'climb') p.slip = true; spill(3, 1.5); steamOff(p, h, 4 + 6 * share); drownSound('salt', p.pos, share); }
  else if (what === 'iron') { p.life -= share * 1.15; push(0.8 + 1.8 * share); p.rv += 6 + 8 * share; spill(6, 3); drownSound('iron', p.pos, share); if (weak || p.life <= 0.13 || p.st === 'climb') drownDown(p); else drownGo(p, 'reel', 1.1); }
  else if (what === 'flare') { push(1.4); p.rv += 9; steamOff(p, h, 12); drownSound('salt', p.pos, 1); drownGo(p, 'kneel', 3.4); }
  else if (what === 'blade') { push(1.5); p.rv += 6; spill(5, 2.5); drownSound('pass', p.pos, 1); if (p.st !== 'climb') drownGo(p, 'reel', 0.75); }
  else { spill(what === 'rev' ? 3 : 7, 4.5); p.rv += what === 'rev' ? 1 : 2; drownSound('pass', p.pos, 1); if (held) drownGo(p, 'reel', 0.6); tip('through', 'It went right through', 'Lead does nothing to them. Salt staggers them, iron puts them down.'); }
}
const drownGo = (p, st, dur = 0) => { p.st = st; p.t = 0; p.dur = dur; };
function drownDown(p) { drownGo(p, 'fall'); p.late = 0; DROWN.free = Math.max(DROWN.free, 0.4); GAME.drowned = (GAME.drowned || 0) + 1; }
function steamOff(p, y, n) { for (let i = 0; i < n; i++) airPuff(p.pos.x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.6, p.pos.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.9, (Math.random() - 0.5) * 0.7, 0.12, 0.9 + Math.random() * 0.8, 0.3); }

// ---------------------------------------------------------------- every step of theirs
function drownStep(dt) {
  const D = DROWN; if (!FOLK.on || dt <= 0) return; D.free = Math.max(0, D.free - dt); if (TITLE.on) { if (D.list.length) drownClear(); return; }
  if (D.on && D.wild && (D.tick -= dt) < 0) { D.tick = 1; drownWild(); }
  let near = 1e9; for (const p of D.list) { drownMove(p, dt); if (p.gone) continue; const d = Math.hypot(p.pos.x - ME.x, p.pos.z - ME.z); if (d < near && p.st !== 'fall' && p.pos.y > WORLD.waterLevel - 1.5) { near = d; D.eerie.copy(p.pos); } } D.near = near;
  for (let i = D.list.length - 1; i >= 0; i--) if (D.list[i].gone) { const p = D.list[i]; D.list.splice(i, 1); const j = FOES.indexOf(p); if (j >= 0) FOES.splice(j, 1); if (!D.list.length) D.wait = 150 + Math.random() * 160; }
  for (let i = D.pools.length - 1; i >= 0; i--) if ((D.pools[i].t += dt) > 46) D.pools.splice(i, 1);
  if (near < 24 && !D.met) { D.met = true; nerveShock(11); tip('drowned', 'The Drowned', GAME.arms.has.gun ? 'Salt staggers them, iron puts them down. They are slow: keep moving, and keep off the water.' : 'They are slow and you are not. Get away from the water, get in the car, get behind a door.'); if (writePage('met')) setTimeout(ledgerHint, 6000); } else if (near > 60) D.met = false;
}
const drownHour = () => STATE.hour >= 23 || STATE.hour < 4;
function drownWild() {   // by themselves: at night, if he stays near the water
  const D = DROWN; if (D.list.length || !drownHour() || CAM.mode !== 'walk' || DRIVE.on || STATE.indoor || HERO.locked || LOOKC.on || LEDG.on || HP.out) return; const L = LIGHTS; if ((D.wait -= 1) > 0) return; D.wait = 6; if (ME.y > WORLD.waterLevel + 9) return;
  const n = 2 + (Math.random() < 0.45 ? 1 : 0) + (STATE.hour >= 3 && STATE.hour < 4 ? 1 : 0); if (drownCall(n, HERO.p.x, HERO.p.z, { near: 15, far: 46, gap: 3 })) D.wait = 200;
}
function drownMove(p, dt) {
  const H = HERO, D = DROWN, W = WORLD.waterLevel; if (p.late > 0) { p.late -= dt; return; } p.t += dt; p.cool = Math.max(0, p.cool - dt); const dx = H.p.x - p.pos.x, dz = H.p.z - p.pos.z, d = Math.hypot(dx, dz), up = H.p.y - p.pos.y, deep = W - p.pos.y;
  // the blow runs through him like through something soft, and swings back
  p.rv += (-p.rec * 42 - p.rv * 7.5) * dt; p.rec = clamp(p.rec + p.rv * dt, -0.25, 1.25); { const e = Math.exp(-dt * 3.4); p.px *= e; p.pz *= e; }
  if (p.st === 'climb') { drownClimb(p, dt); return; } if (p.st === 'drop') { dropMove(p, dt); return; } if (p.st === 'come' && deep > 2.3 && up > 2.3 && d < 14 && !p.gift && riseNear(p, dt)) return;
  const free = !DRIVE.on && !DRIVE.act && CAM.mode === 'walk' && !H.locked && !HP.out && !STATE.indoor, away = !drownHour() && D.wild || d > 75 || !free && p.t > 25; let want = 0, tx = H.p.x, tz = H.p.z, rch = 0, kn = 0, turn = 1.5;
  const bar = !p.gift && !p.leaving && !p.stay && p.st !== 'fall' && p.st !== 'climb' && SALT.L.length ? saltBar(p.pos.x, p.pos.z, tx, tz, p.pos.y) : null, gift = p.gift || p.leaving || p.stay ? giftMove(p) : null; if (gift) { [tx, tz, want] = gift; turn = 1.9; }
  else if (p.gift && p.st === 'come') want = 0;
  else if (p.st === 'come') {
    if (away && p.t > 2) drownGo(p, 'leave'); const seen = d < 20 && inSight(p.pos.x, p.pos.y + 1.2, p.pos.z, 0.4); want = p.pace * (deep > 0.5 ? 0.85 : 1) * (seen ? 1 : 1.28); if (!free && d < 2.6) want = 0; rch = free ? 0.62 * smooth(5.2, 2.6, d) : 0; if (!free && !DRIVE.on && d < 6) want *= smooth(1.6, 3, d);
    const F = FLARE; if (F.on && F.k > 0.2) { const fx = p.pos.x - F.p.x, fz = p.pos.z - F.p.z, f = Math.hypot(fx, fz); if (f < 7.5) { tx = p.pos.x + fx; tz = p.pos.z + fz; want = 1.15; rch = 0; } else if (f < 9.5 && (dx * -fx + dz * -fz) > 0) { want = 0; p.rch = Math.max(p.rch, 0.01); } }   // fire on the water: none of them goes near it
    if (free && !bar && d < 2.35 && Math.abs(up) < 0.7 && p.cool <= 0 && D.free <= 0 && !D.held) { drownGo(p, 'lunge'); drownSound('lunge', p.pos, 1); }
  } else if (p.st === 'lunge') { want = 2.35; rch = 1; turn = 3.4; if (d < 0.86 && !bar && Math.abs(up) < 0.7 && free && D.free <= 0 && !D.held && hurtable()) { drownGo(p, 'grab'); heldStart(p); } else if (p.t > 1.15 || !free) { drownGo(p, 'come'); p.cool = 1.5; } }
  else if (p.st === 'grab') { rch = 1; turn = 6; if (D.held !== p) drownGo(p, 'come'); }
  else if (p.st === 'reel') { rch = 0; turn = 0.4; if (p.t > p.dur) { drownGo(p, 'come'); p.cool = Math.max(p.cool, 0.6); } }
  else if (p.st === 'kneel') { kn = smooth(0, 0.7, p.t) * (1 - smooth(p.dur - 1.1, p.dur, p.t)); turn = 0; if (p.t > p.dur) drownGo(p, 'come'); }
  else if (p.st === 'fall') { kn = Math.min(1.5, smooth(0, 0.55, p.t) + 0.5 * smooth(0.4, 1.2, p.t)); turn = 0; drownFall(p, dt); }
  else if (p.st === 'leave') { tx = p.home.x; tz = p.home.z; want = 0.95; if (!away && !p.leaving && p.t > 6) drownGo(p, 'come'); if (deep > 1.95 || (p.t > 45 && !inSight(p.pos.x, p.pos.y + 1, p.pos.z, 1.5))) p.gone = true; if (p.t > 70) drownDown(p); }
  p.rch += (rch - p.rch) * (1 - Math.exp(-dt * (rch > p.rch ? (p.st === 'lunge' ? 9 : 2.6) : 4))); p.kn += (kn - p.kn) * (1 - Math.exp(-dt * 12));
  if (bar) {   // salt on the ground between them: he does not step over it. Round its end, or he stands there and waits for the rain
    if (p.st === 'lunge') drownGo(p, 'come'); const e = Math.abs((p.pos.x - bar.a.x) * (bar.b.z - bar.a.z) - (p.pos.z - bar.a.z) * (bar.b.x - bar.a.x)) / bar.len, way = p.st === 'come' ? saltWay(p, bar, tx, tz) : null; if (way && e < 4.5) { [tx, tz] = way; rch *= 0.35; } else if (!way && e < 0.62) { want = 0; rch = Math.min(rch, 0.42); }
    if (e < 0.7) { if (!(p.salty > U.time.value)) { p.salty = U.time.value + 5 + Math.random() * 4; saltSound('hiss', p.pos); steamOff(p, p.pos.y + 0.25, 7); if (!bar.id) bar.wear += 0.05; p.rv += 1.2; } }
  }
  // ---- the way there: straight on, and round what stands in it
  let a = Math.atan2(tx - p.pos.x, tz - p.pos.z); if (p.round > 0) { p.round -= dt; a += p.side * 1.15; } for (const q of D.list) { if (q === p || q.gone || q.late > 0) continue; const ex = p.pos.x - q.pos.x, ez = p.pos.z - q.pos.z, e = Math.hypot(ex, ez); if (e < 1.25 && e > 1e-3) { const f = (1.25 - e) * 1.6; p.px += ex / e * f * dt * 4; p.pz += ez / e * f * dt * 4; } }
  const off = wrapA(a - p.yaw); p.yr = (p.yr || 0) + (clamp(off * 3, -turn, turn) - (p.yr || 0)) * (1 - Math.exp(-dt * 6)); if (p.st !== 'fall') p.yaw = wrapA(p.yaw + p.yr * dt); p.tw += (clamp(off, -0.6, 0.6) - p.tw) * (1 - Math.exp(-dt * 3)); want *= Math.max(0.15, Math.cos(off)); p.sp += clamp(want - p.sp, -dt * 4, dt * (p.st === 'lunge' ? 6 : 1.6));
  if (d < 0.62 && p.st !== 'fall') p.sp = Math.min(p.sp, 0); const ox = p.pos.x, oz = p.pos.z; let nx = ox + (Math.sin(p.yaw) * p.sp + p.px) * dt, nz = oz + (Math.cos(p.yaw) * p.sp + p.pz) * dt; if (p.st === 'grab') { nx = ox + (H.p.x - Math.sin(p.yaw) * 0.6 - ox) * (1 - Math.exp(-dt * 9)); nz = oz + (H.p.z - Math.cos(p.yaw) * 0.6 - oz) * (1 - Math.exp(-dt * 9)); }
  _dwA.set(nx, p.pos.y + 1, nz); trunksNear(nx, nz, 0.25, (t, ex, ez, l, R) => { if (l > 1e-3) { _dwA.x = t.x + ex / l * R; _dwA.z = t.z + ez / l * R; } }); collide(_dwA, 0.3, true); if (SALT.L.length && !p.gift && !p.leaving && !p.stay && p.st !== 'grab') { const mx = _dwA.x - p.pos.x, mz = _dwA.z - p.pos.z, m = Math.hypot(mx, mz) || 1; if (saltBar(p.pos.x, p.pos.z, _dwA.x + mx / m * 0.3, _dwA.z + mz / m * 0.3, p.pos.y)) { _dwA.x = p.pos.x; _dwA.z = p.pos.z; p.px *= 0.5; p.pz *= 0.5; } } const y = p.pos.y, h = drownBed(_dwA.x, _dwA.z, y + 0.35); let shut = false; if (p.st === 'leave' && y > W && h < W - 1.9 && y - h > 1.0) { p.pos.x = _dwA.x; p.pos.z = _dwA.z; p.vy = 0; drownGo(p, 'drop'); return; } if (y - h > 1.0 || h - y > 0.55 || deep > 0 && lowRoof(_dwA.x, _dwA.z, y) && !lowRoof(p.pos.x, p.pos.z, y)) shut = true; if (roomOf(_dwA.x, h + 1, _dwA.z, -0.1)) shut = true;   // no doorstep of a lit house
  if (!shut) { p.pos.x = _dwA.x; p.pos.z = _dwA.z; } const went = Math.hypot(p.pos.x - ox, p.pos.z - oz); p.v = went / dt; const g = drownBed(p.pos.x, p.pos.z, p.pos.y + 0.35); p.pos.y = walkRise(p, g, p.pos.y, went, dt);
  if (want > 0.3 && went < want * dt * 0.35) { p.stuck += dt; if (p.stuck > 0.45) { p.stuck = 0; if (drownEdge(p)) return; p.side = Math.random() < 0.75 ? p.side : -p.side; p.round = 1.1 + Math.random() * 0.9; } } else p.stuck = Math.max(0, p.stuck - dt * 2);
  if (DRIVE.on && Math.abs(DRIVE.u) > 3.2 && p.st !== 'fall') { const c = Math.cos(DRIVE.yaw), s = Math.sin(DRIVE.yaw), ex = p.pos.x - DRIVE.p.x, ez = p.pos.z - DRIVE.p.z; if (Math.abs(ex * c - ez * s) < 1.15 && Math.abs(ex * s + ez * c) < 2.9 && Math.abs(p.pos.y - DRIVE.p.y) < 1.2) { drownSound('iron', p.pos, 1); for (let i = 0; i < 12; i++) sprayPuff(p.pos.x, p.pos.y + 0.4 + Math.random(), p.pos.z, (Math.random() - 0.5) * 4 + s * DRIVE.u * 0.5, 1 + Math.random() * 3, (Math.random() - 0.5) * 4 + c * DRIVE.u * 0.5, 0.13, 0.8, 0.55, 0); drownDown(p); p.t = 0.45; p.melt = 0.35; } }   // three thousand pounds of iron
  // ---- water: round the legs, out of the sleeves, on the ground behind him
  const wade = deep > 0.02 && deep < 1.9; if ((p.slosh -= dt * (0.5 + p.v)) < 0 && d < 40) { p.slosh = wade ? 0.55 : 0.8; if (wade && p.v > 0.15) { for (let i = 0; i < 2; i++) sprayPuff(p.pos.x + (Math.random() - 0.5) * 0.5, W + 0.03, p.pos.z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.6 + Math.sin(p.yaw) * 0.4, 0.5 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6 + Math.cos(p.yaw) * 0.4, 0.07, 0.4, 0.28, 0); drownSound('wade', p.pos, 0.6); } }
  if (p.g && p.g.lands !== p.lands) { p.lands = p.g.lands; if (deep < 0.05) { const i = p.g.last; p.prints.push([p.g.x[i], p.g.y[i], p.g.z[i], p.g.a[i], U.time.value]); if (p.prints.length > 12) p.prints.shift(); if (d < 26) drownSound('step', p.pos, 0.5); } }
}
function drownFall(p, dt) {   // the knees go, and then there is only water
  if (!p.spilt && p.t > 0.42) { p.spilt = true; drownSound('gone', p.pos, 1); DROWN.pools.push({ x: p.pos.x + Math.sin(p.yaw) * 0.2, y: p.pos.y, z: p.pos.z + Math.cos(p.yaw) * 0.2, yaw: p.yaw, t: 0 }); if (DROWN.pools.length > 8) DROWN.pools.shift(); }
  if (p.t > 0.4) { p.melt = Math.min(1, p.melt + dt / 1.05); p.hatK = 1 - smooth(0.35, 0.75, p.melt); p.spill = (p.spill || 0) + dt * 60 * (1 - p.melt); while (p.spill > 1) { p.spill--; const a = Math.random() * 6.28, r = 0.1 + Math.random() * 0.2; sprayPuff(p.pos.x + Math.cos(a) * r, p.pos.y + 0.15 + Math.random() * 1.0 * (1 - p.melt), p.pos.z + Math.sin(a) * r, Math.cos(a) * 0.9 * Math.random(), -0.5 + Math.random() * 0.9, Math.sin(a) * 0.9 * Math.random(), 0.07 + Math.random() * 0.06, 0.55, 0.7, 0); if (Math.random() < 0.16) airPuff(p.pos.x + Math.cos(a) * r * 1.6, p.pos.y + 0.1, p.pos.z + Math.sin(a) * r * 1.6, Math.cos(a) * 0.8, 0.12, Math.sin(a) * 0.8, 0.16, 0.9, 0.2); } }
  if (p.t > 1.7) p.gone = true;
}

// ---------------------------------------------------------------- over the edge of a dock: hands, chest, a knee, up
function drownEdge(p) {   // stands before an edge between his hips and his crown? Then up
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), y = p.pos.y; if (y > WORLD.waterLevel - 0.1 || lowRoof(p.pos.x, p.pos.z, y, 3.4)) return false; for (let d = 0.3; d < 1.0; d += 0.1) { const x = p.pos.x + s * d, z = p.pos.z + c * d, h = drownBed(x, z, y + 3.4); if (h > y + 0.6 && h < y + 2.4) { p.edge = { x: x - s * 0.05, z: z - c * 0.05, y: h, x0: p.pos.x, z0: p.pos.z, y0: y, s, c }; if (drownBed(x + s * 0.6, z + c * 0.6, h + 0.3) < h - 0.3 || !openEdge(x, h, z, s, c)) return false; drownGo(p, 'climb'); p.sp = 0; p.slip = false; drownSound('climb', p.pos, 1); return true; } } return false;
}
const CLIMB = 3.5;
function drownClimb(p, dt) {
  const E = p.edge, t = p.t; if (p.heard === false) { p.heard = true; drownSound('climb', p.pos, 1); } const k0 = smooth(0, 0.6, t), k1 = smooth(0.7, 1.9, t), k2 = smooth(1.75, 2.75, t), k3 = smooth(2.45, CLIMB - 0.1, t); if (p.slip) { p.slip = false; drownGo(p, 'reel', 1.6); p.pos.set(E.x0, E.y0, E.z0); p.g = null; p.rise = null; p.cool = 2; p.stuck = 0; drownSound('gone', p.pos, 0.6); return; }   // salt in the face: back down
  const out = lerp(lerp(Math.hypot(E.x - E.x0, E.z - E.z0), 0.3, k0), lerp(0.2, -0.42, k3), k2); p.pos.x = E.x - E.s * out; p.pos.z = E.z - E.c * out; p.pos.y = lerp(lerp(E.y0, E.y - 1.12, k1), E.y, k2 * 0.62 + k3 * 0.38); p.v = 0; p.climb = t; p.kn += (0 - p.kn) * 0.2; p.rch += (0 - p.rch) * (1 - Math.exp(-dt * 6)); if (Math.random() < dt * 22) sprayPuff(p.pos.x + (Math.random() - 0.5) * 0.5, p.pos.y + 0.6 + Math.random() * 0.7, p.pos.z + (Math.random() - 0.5) * 0.5, 0, -0.6, 0, 0.05, 0.5, 0.35, 0);
  if (t > CLIMB) { p.climb = 0; p.g = null; p.rise = null; p.pos.y = E.y; drownGo(p, 'come'); p.cool = 0.5; }
}

// ---------------------------------------------------------------- how they carry themselves: a body the water moved for seventy years
function drownPose(p, K, t) {
  const J = K.J, u = K.h / 1.75, g = walkStep(p, K, FOLK.dt), k = p.seedA, C = p.st === 'climb' ? p.climb : p.st === 'drop' ? 1e-3 : 0, go = C ? 0 : g.go, ph = g.ph * 6.2832, c = Math.cos(ph), s1 = Math.sin(ph), R = g.run, rec = p.rec, kn = Math.min(1, p.kn), slump = Math.max(0, p.kn - 0.15), rch = p.rch, sway = Math.sin(t * 0.55 + k * 20) * (1 - go), sway2 = Math.sin(t * 0.83 + k * 11);
  const cl = C ? smooth(0.1, 0.8, C) * (1 - smooth(2.4, CLIMB, C)) : 0, over = C ? smooth(1.5, 2.2, C) * (1 - smooth(2.6, CLIMB, C)) : 0;
  fRot(0, 0.03 + 0.05 * R - 0.1 * rec + 0.12 * kn + 0.3 * over, -0.13 * c * go, 0.075 * s1 * go + 0.03 * sway + p.tilt * 0.06); fRot(1, 0.12 + 0.02 * sway2 - 0.24 * rec + 0.3 * slump + 0.35 * over, 0.09 * c * go + p.tw * 0.12, -0.06 * s1 * go - 0.035 * sway - p.tilt * 0.12);
  fRot(2, 0.15 - 0.3 * rec + 0.34 * slump - 0.06 * rch + 0.2 * over, 0.13 * c * go + p.tw * 0.2 + 0.1 * (p.arm - 0.5) * rch, -0.05 * s1 * go + 0.03 * sway - p.tilt * 0.1); fRot(3, 0.1 - 0.12 * rec + 0.25 * slump - 0.15 * cl, p.tw * 0.25, p.tilt * 0.45); fRot(4, -0.16 - 0.42 * rec + 0.4 * slump - 0.3 * cl - 0.1 * rch + 0.03 * sway2, p.tw * 0.3 + 0.05 * sway, p.tilt * 0.75 + 0.05 * sway2 + 0.05 * s1 * go);
  for (const s of [1, -1]) { const L = s > 0, a = L ? 5 : 8, lag = Math.cos(ph + (L ? 0 : Math.PI) - 0.6), one = L ? p.arm : 1 - p.arm;   // arms that hang: they swing late and little, palms to the back
    fRot(a, -0.33 - 0.08 * one + 0.12 * lag * go - 0.35 * rec - 0.6 * slump, (0.1 + 0.25 * one) * s, (-0.1 - 0.1 * rec - 0.05 * one) * s, true); fRot(a + 1, -0.2 - 0.08 * lag * go - 0.2 * one - 0.35 * Math.max(0, rec), 0, 0, true); fRot(a + 2, -0.1 + 0.05 * sway2, 0, 0, true); for (const q of L ? [11, 12, 13] : [14, 15, 16]) fRot(q, 0, 0, 0, true); }
  const stand = J[1] - 0.05, low = K.leg * 0.5; fSolve(J, 0.03 * s1 * go + 0.02 * sway, lerp(stand, walkHips(g, K) - 0.012, go) + (C ? 0 : g.drop) - low * kn - 0.12 * Math.max(0, p.kn - 1) - 0.34 * smooth(0.1, 0.9, p.melt), J[2] - 0.05 * rec - 0.06 * kn);
  if (p.st === 'drop') dropLegs(p, K, u); else if (C) climbLegs(p, K, u, C); else walkLegs(p, K, g);
  // ---- the arms go up to him
  const S = p.scale, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), into = (w) => { const x = (w.x - p.pos.x) / S, z = (w.z - p.pos.z) / S; return [x * cy - z * sy, (w.y - p.pos.y) / S, x * sy + z * cy]; };
  if (rch > 0.02) for (const s of [1, -1]) { const a = s > 0 ? 5 : 8, h = a + 2, one = s > 0 ? p.arm : 1 - p.arm; const T = fOn(J, 2, (0.13 + 0.05 * one) * s * u, J[a * 3 + 1] - (0.02 + 0.17 * one) * u, (0.5 - 0.09 * one + 0.02 * sway2) * u);
    const e = smooth(0.12 * one, 1, rch), x = lerp(_fP[h * 3], T[0], e), y = lerp(_fP[h * 3 + 1], T[1], e), z = lerp(_fP[h * 3 + 2], T[2], e); fIK(J, a, x, y, z, 0.55 * s, -0.75, -0.45); fFollow(h, -0.55 * e, -0.5 * s * e, 0); fgTo(K, s > 0 ? 0 : 1, 'claw', 'claw', 1, e); }
  p.gk = (p.gk || 0) + ((p.st === 'grab' && DROWN.held === p ? 1 : 0) - (p.gk || 0)) * (1 - Math.exp(-(FOLK.dt || 0.016) * (p.st === 'grab' ? 13 : 7)));
  if (p.gk > 0.01 && HERO.row >= 0) for (const s of [1, -1]) {   // a hand on each of his shoulders, on the cloth and not in it, the fingers over the top
    const b = s > 0 ? 8 : 5, o = s > 0 ? -1 : 1, W = FOLK.kinds[HERO.body.kind], j = b * 3, k1 = 0.2, x = lerp(W.J[j], W.J[j + 3], k1), y = lerp(W.J[j + 1], W.J[j + 4], k1), z = lerp(W.J[j + 2], W.J[j + 5], k1), r = W.shape.up + 0.012; heroBone(b, x, y, z, _dwB); const A = into(_dwB); heroBone(b, x + 0.5 * o * r, y, z + 0.866 * r, _dwC); const B = into(_dwC);
    const G = palmAt(K, s, B, [A[0] - B[0], A[1] - B[1], A[2] - B[2]], [0.15 * s, 0.5, 0.85]); G.sh = 'claw'; gripTo(J, s, G, G, 1, p.gk, 0.6 * s, -0.7, -0.4); }
  if (C) for (const s of [1, -1]) { const a = s > 0 ? 5 : 8, h = a + 2, E = p.edge, w = smooth(s > 0 ? 0 : 0.22, s > 0 ? 0.5 : 0.75, C) * (1 - smooth(s > 0 ? 2.5 : 2.9, CLIMB, C)); if (w <= 0) continue; const o = 0.23 * s * S, up = smooth(1.0, 2.0, C), inn = lerp(0.03, 0.1, up); _dwC.set(E.x + E.c * o + E.s * inn, E.y + 0.004, E.z - E.s * o + E.c * inn); const T = into(_dwC), G = palmAt(K, s, T, [0, -1, lerp(0.75, 0.05, up)], [-0.12 * s, lerp(0.75, 0.05, up), 1]); G.sh = 'claw'; gripTo(J, s, G, G, 1, w, 0.8 * s, lerp(-0.5, 0.35, up), -0.5); }   // hooked over the edge as long as it hangs there, flat on the boards when it pushes itself up
}
function climbLegs(p, K, u, C) {   // they hang, one knee comes up over the edge, then the other foot
  const J = K.J, S = p.scale, E = p.edge; for (const s of [1, -1]) { const a = s > 0 ? 11 : 14, h = a + 2, w = s > 0 ? smooth(1.75, 2.5, C) : smooth(2.45, 3.25, C), hang = smooth(0, 0.9, C), reach = K.leg * 0.95, hipY = _fP[a * 3 + 1], out = ((p.pos.x - E.x) * E.s + (p.pos.z - E.z) * E.c) / S, deck = (E.y - p.pos.y) / S; const y0 = lerp(K.ankle, Math.min(K.ankle + 0.35, hipY - reach) + 0.05 * Math.sin(C * 7 + s), hang), z0 = lerp(J[41], -0.1 + 0.12 * Math.sin(C * 5.5 + s * 1.6), hang), y1 = deck + K.ankle, z1 = -out + (s > 0 ? 0.4 : 0.34);
    fIK(J, a, s * 0.11 * u, lerp(y0, y1, w) + 0.16 * Math.sin(Math.PI * w), lerp(z0, z1, w), 0.25 * s, 0.1, 1); fRot(h, 0.75 * hang * (1 - w), 0.08 * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; }
}
function drownDraw(t) {   // from updatePeople
  const D = DROWN, now = U.time.value; for (const q of D.pools) { shadeSlope(q.x, q.z, q.y); const r = 0.35 + 1.15 * smooth(0, 2.2, q.t), k = 0.72 * (1 - smooth(18, 46, q.t)); layShade(q.x, q.y, q.z, q.yaw, r, r * 1.35, k); layShade(q.x + 0.2, q.y, q.z - 0.15, q.yaw + 1, r * 0.8, r, k * 0.7); }
  for (const p of D.list) { if (p.late > 0) continue; const d2 = p.pos.distanceToSquared(ME); for (const f of p.prints) { const k = 0.5 * (1 - smooth(9, 26, now - f[4])); if (k > 0.02 && d2 < 900) { _shN.set(0, 1, 0); layShade(f[0], f[1], f[2], f[3], 0.2, 0.42, k); } } if (p.pos.y + 1.95 < WORLD.waterLevel && SECOND.k < 0.02) continue; if (!inSight(p.pos.x, p.pos.y + 1, p.pos.z, 1.7) && d2 > 150) { if (p.g) p.g.now = -9; continue; } const row = p.row = FOLK.used; p.rowT = t; drawFolk(p, t, d2); if (d2 < 1200 && p.hatK > 0.1) weedOn(p, row, t); }
}
// ---------------------------------------------------------------- what the Sound hung on them: strands of kelp, always straight down
function drownProps(mk) {
  let n = 7; const q = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }, pos = [], col = [], idx = [], nor = []; for (let k = 0; k < 11; k++) { const x0 = (q() - 0.5) * 0.1, z0 = (q() - 0.5) * 0.03, len = 0.14 + 0.36 * q() * q() + 0.08 * q(), w0 = 0.0025 + 0.0055 * q(), a0 = q() * 6.28, ph = q() * 6.28, m = 9; const b = pos.length / 3; for (let i = 0; i <= m; i++) { const v = i / m, y = 0.03 * Math.sin(k * 2.3) - len * v, w = w0 * (0.35 + 1.2 * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.12))) * (1 + 0.35 * Math.sin(i * 2.1 + ph)), a = a0 + v * 1.7, cx = x0 + 0.018 * Math.sin(v * 7 + ph) * v, cz = z0 + 0.016 * Math.cos(v * 6 + ph) * v; for (const s of [-1, 1]) { pos.push(cx + Math.cos(a) * w * s, y, cz + Math.sin(a) * w * s); nor.push(-Math.sin(a) * 0.6, -0.25, Math.cos(a) * 0.6 + 0.4); const g = 0.6 + 0.5 * q(); col.push(0.05 * g, 0.05 * g, 0.014 * g); } if (i) { const o = b + i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return { weed: mk(g, 48, 0.95) };
}
const _wdM = new THREE.Matrix4(), _wdE = new THREE.Euler();
function rowBone(row, b, x, y, z, out) { const D = FOLK.data, o = row * FOLK.W * 4 + b * 12; return out.set(D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3], D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7], D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11]); }
function weedOn(p, row, t) {
  const K = FOLK.kinds[p.kind], J = K.J, g = K.girth, k = p.seedA, L = [[2, 0.6 * J[15] * (k < 0.5 ? 1 : -1), J[16] + 0.045, J[17] + 0.105, 1.05], [k < 0.5 ? 9 : 6, J[(k < 0.5 ? 9 : 6) * 3], J[28] + 0.02, J[29] + 0.035, 0.7], [1, (k < 0.5 ? -0.09 : 0.09), g.waistY + 0.1, g.bellyZ + 0.012, 0.9]]; if (p.hatKind) L.push([4, 0.036 * (k < 0.5 ? -1 : 1), K.head.brow + 0.012, K.head.cz + 0.118, 0.5]);
  L.forEach(([b, x, y, z, s], i) => { if ((k * 7.3 + i * 0.37) % 1 < 0.25) return; rowBone(row, b, x, y, z, _dwC); const q = s * p.hatK * (0.8 + 0.4 * ((k * 3.1 + i * 0.61) % 1)), w = Math.sin(t * 1.7 + i * 2 + k * 9) * (0.04 + 0.09 * Math.min(1, p.v)); _wdM.makeRotationFromEuler(_wdE.set(w - 0.12 * Math.min(1, p.v), p.yaw + i * 1.3, w * 0.7)); _wdM.scale(_dwB.set(q, q, q)).setPosition(_dwC); FOLK.prop('weed', _wdM); });
}
function buildDrowned() { EERIE.push({ r: 26, k: 0.7, at: () => (DROWN.near < 26 ? DROWN.eerie : null) }); }

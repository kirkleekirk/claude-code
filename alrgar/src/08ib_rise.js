// =====================================================================================
// OUT OF DEEP WATER — under the floats of the marina the bottom lies seven metres down. Nobody walks up from there: they rise beside the boards, one after another, and pull themselves over the edge.
//   afloat(x, z)                        does this place stand over deep water?
//   drownEdges(n, x, z, near, far)      up to n places at the rim of the boards from which one of them can walk straight to (x, z)
//   riseAt(p, e)                        p hangs under edge e and comes up      state 'drop': he walks off the edge again and is gone
// =====================================================================================
function afloat(x, z) { const g = drownBed(x, z), b = terrainHeight(x, z); return g > WORLD.waterLevel && b < WORLD.waterLevel - 1.9 && g - b > 2.6; }
function drownEdges(n, x, z, near = 5, far = 30) {
  const W = WORLD.waterLevel, Y = drownBed(x, z), L = [], out = [], R = Math.min(far, 30), st = R > 14 ? 1.5 : 0.9; for (let u = -R; u <= R; u += st) for (let v = -R; v <= R; v += st) {
    const d = Math.hypot(u, v), X = x + u, Z = z + v; if (d < near || d > R || Math.abs(drownBed(X, Z, Y + 0.5) - Y) > 0.35) continue;
    for (let k = 0; k < 8; k++) { const a = k * 0.7854 + 0.02, s = Math.sin(a), c = Math.cos(a); if (drownBed(X + s * 1.6, Z + c * 1.6, Y + 0.5) > W - 2.3) continue; let e = 0; while (e < 1.6 && Math.abs(drownBed(X + s * e, Z + c * e, Y + 0.5) - Y) < 0.35) e += 0.08; const ex = X + s * (e - 0.08), ez = Z + c * (e - 0.08);
      _dwA.set(ex + s * 0.5, Y, ez + c * 0.5); collide(_dwA, 0.33, true); if (Math.abs(_dwA.x - ex - s * 0.5) + Math.abs(_dwA.z - ez - c * 0.5) > 0.05 || !openEdge(ex, Y, ez, -s, -c)) continue; L.push({ x: ex, z: ez, y: Y, s: -s, c: -c, d, w: d + (inSight(ex, W, ez, 0.5) ? 7 : 0) + 3 * Math.abs(Math.sin(ex * 7.1 + ez * 3.7)) }); } }
  L.sort((p, q) => p.w - q.w); for (const e of L) { if (out.length >= n) break; if (out.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 1.8) || DROWN.list.some((q) => q.st === 'climb' && Math.hypot(q.pos.x - e.x, q.pos.z - e.z) < 1.4)) continue; if (boardWay(e.x + e.s * 0.55, e.z + e.c * 0.55, x, z, Y)) out.push(e); } return out;
}
function boardWay(x0, z0, x1, z1, Y) {   // straight along the boards, with room for his shoulders
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.3)), s = (x1 - x0) / (d || 1), c = (z1 - z0) / (d || 1); for (let i = 0; i <= n; i++) { const x = x0 + s * d * i / n, z = z0 + c * d * i / n; for (const o of [0, 0.3, -0.3]) if (Math.abs(drownBed(x + c * o, z - s * o, Y + 0.5) - Y) > 0.35) return false; if (i === n) break; _dwA.set(x, Y + 1, z); collide(_dwA, 0.31, true); if (Math.abs(_dwA.x - x) + Math.abs(_dwA.z - z) > 0.05) return false; } return true;
}
function riseAt(p, e) { p.edge = { ...e, x0: e.x - e.s * 0.5, z0: e.z - e.c * 0.5, y0: e.y - 2.95 }; p.pos.set(p.edge.x0, p.edge.y0, p.edge.z0); p.home.set(p.edge.x0, 0, p.edge.z0); p.yaw = Math.atan2(e.s, e.c); p.yr = p.sp = p.climb = p.stuck = p.round = 0; p.g = null; p.rise = null; p.slip = false; p.heard = false; drownGo(p, 'climb'); }
function riseNear(p, dt) {   // somewhere down there under his feet: comes up where the boards end
  p.look2 = (p.look2 || 0) - dt; if (p.look2 > 0) return false; p.look2 = 1.4; const H = HERO.p; if (H.y < WORLD.waterLevel || !afloat(H.x, H.z)) return false; const E = drownEdges(1, H.x, H.z, 2.4, 13); if (!E.length) return false; riseAt(p, E[0]); return true;
}
function dropMove(p, dt) {   // off the edge, upright, like somebody who has forgotten there is one
  const W = WORLD.waterLevel, y = p.pos.y; p.vy = (p.vy || 0) + 9.8 * dt; const sl = p.pos.y > W - 0.6 ? 0.75 : 0.2; p.pos.x += Math.sin(p.yaw) * sl * dt; p.pos.z += Math.cos(p.yaw) * sl * dt; if (y < W - 0.5) p.vy = Math.min(p.vy, 2.3); p.pos.y -= p.vy * dt; p.v = 0;
  if (y > W && p.pos.y <= W) { drownSound('gone', p.pos, 0.9); for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, r = 0.15 + Math.random() * 0.25; sprayPuff(p.pos.x + Math.cos(a) * r, W + 0.04, p.pos.z + Math.sin(a) * r, Math.cos(a) * (0.4 + Math.random()), 1 + Math.random() * 2.2, Math.sin(a) * (0.4 + Math.random()), 0.07 + Math.random() * 0.07, 0.6, 0.5, 0); } }
  if (p.pos.y < W - 2.1) p.gone = true;
}
function dropLegs(p, K, u) { const J = K.J, k = smooth(0, 0.35, p.t); for (const s of [1, -1]) { const a = s > 0 ? 11 : 14, h = a + 2; fIK(J, a, s * 0.1 * u, K.ankle + 0.03 * k * (s > 0 ? 1 : 2), J[41] + (s > 0 ? 0.03 : -0.05) * k, 0.2 * s, 0, 1); fRot(h, 0.5 * k, 0.1 * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; } }

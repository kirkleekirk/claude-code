// Plays the missions from start to finish: watched, skipped, from every checkpoint, and tried again.   python3 test/run_js.py test/story.js [low|medium]
// Only one of them: sed 's/__ONLY__/P0/g' test/story.js > /tmp/x.js     Two: P0,P1
(async () => {
  const H = HERO, S = STORY, out = [], bad = [], only = '__ONLY__'.startsWith('__') ? '' : '__ONLY__', t00 = performance.now(), yes = (b) => (b ? 1 : 0), wait = (ms) => new Promise((r) => setTimeout(r, ms)); TITLE.on = false; H.view = 0; H.snap = true;
  const want = (name, v, a, b) => { const ok = v >= a && v <= b; out.push(`  ${ok ? 'ok ' : 'BAD'} ${name}: ${+(+v).toFixed(2)}${ok ? '' : `  (should be ${a} to ${b})`}`); if (!ok) bad.push(name); }, say = (s) => out.push(s);
  const said = []; TALK.spy = said; const label = () => { findUse(); const a = USE.a; return a ? (typeof a.label === 'function' ? a.label() : a.label) : ''; }, keys = (o) => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'Space']) CAM.keys[k] = !!o[k]; };
  const go = (x, z, run) => { const dx = x - H.p.x, dz = z - H.p.z, d = Math.hypot(dx, dz); CAM.yaw = Math.atan2(dx, dz) + Math.PI; keys(d > 0.35 ? { KeyW: 1, ShiftLeft: run } : {}); return d; };
  const steer = (rt, v, off = 1.75) => {   // drives the Deacon with the keys: along the lane, off metres right of the middle, about this fast
    const D = DRIVE, s = routeNear(rt, D.p.x, D.p.z).s, q = routeAt(rt, s + 7 + D.u * 0.55, {}), x = q.x - q.dz * off, z = q.z + q.dx * off, e = wrapA(Math.atan2(x - D.p.x, z - D.p.z) - D.yaw); if (Math.abs(e) > 0.5) v = Math.min(v, 4); keys({ KeyW: D.u < v, KeyS: D.u > v + 1.5 || (v === 0 && D.u > 0.3), KeyA: e > 0.025, KeyD: e < -0.025 }); return s; };
  const nose = { t: 0, back: 0 };   // stuck with the nose against something: back up with the wheel the other way, as anybody would
  const aim = (x, z, v) => { const D = DRIVE, e = wrapA(Math.atan2(x - D.p.x, z - D.p.z) - D.yaw); nose.t = Math.abs(D.u) < 0.3 ? nose.t + 0.05 : 0; if (nose.t > 1.5) { nose.back = 2.2; nose.t = 0; } if (nose.back > 0) { nose.back -= 0.05; nose.t = 0; return keys({ KeyS: D.u > -3, KeyA: e < 0, KeyD: e >= 0 }); } keys({ KeyW: D.u < v, KeyS: D.u > v + 1.5, KeyA: e > 0.04, KeyD: e < -0.04 }); };   // straight at a point
  const path = (m, L) => { m.leg = m.leg || 0; if (m.legs !== L.length) { m.legs = L.length; m.leg = 0; } if (go(...L[m.leg], m.fast) < 0.55 && m.leg < L.length - 1) m.leg++; return m.leg === L.length - 1 && Math.hypot(L[m.leg][0] - H.p.x, L[m.leg][1] - H.p.z) < 0.7; };   // on foot from point to point
  // what somebody at the controls would do, part by part. Each is called every step while he has the controls; it keeps what it needs in m
  const HANDS = {
    P0: { cab(m) { go(P0AT.phone.x - 0.5, P0AT.phone.z, m.fast); }, call(m) { if (go(P0AT.phone.x - 0.55, P0AT.phone.z, m.fast) < 1.3 && label() === 'Use the payphone') { keys({}); useIt(); } } },
    P2: {
      drive(m) {
        if (DRIVE.on) { const D = DRIVE, d = Math.hypot(D.p.x + 13, D.p.z + 321); if (D.p.z < -338 || D.p.x > 6) steer(P1S.rt, D.p.z < -380 ? (m.fast ? 22 : 16) : 7); else if (d > 3) aim(-13, -321, 5); else { keys({ Space: 1 }); if (Math.abs(D.u) < 0.3 && !D.act) driveOut(); } m.leg = 0; return; }
        if (DRIVE.act) return keys({}); m.leg = m.leg || 0; path(m, [[-12.4, -316.9], [-16.6, -317.7], [-24.6, -318.1], [-28.4, -318]]);
      },
      ask(m) {   // watched: everybody is asked first. Skipped: straight to the stool
        const w = (x, z) => { const q = dn(x, 0, z); return [q.x, q.z]; }, A = [[w(-6.4, -3.3), 'Ask the loggers about Gus'], [w(-3.3, -2.9), 'Say good evening'], [w(-4.2, -6.9), 'Ask him about Gus']]; if (TALK.L) return keys({}); m.k = m.k || 0; const a = !m.fast && A[m.k];
        if (a) { const d = go(a[0][0], a[0][1]); m.lt = (m.lt || 0) + 1; if (label() === a[1]) { keys({}); useIt(); m.k++; m.lt = 0; } else if (d < 0.5 && m.lt > 500) { m.k++; m.lt = 0; } return; }
        if (path(m, [w(-3.6, -6.4), w(-1.85, -7.05)]) && label() === 'Sit down at the counter') { keys({}); useIt(); }
      },
      go(m) {
        const w = (x, z) => { const q = dn(x, 0, z); return [q.x, q.z]; }, D = DRIVE; if (D.act) return keys({}); if (!D.on) { if (path(m, [w(-3.2, -6.3), w(-4.05, -4), w(-4.05, 1.6), [-16, -318.4], [D.p.x + 2.2, D.p.z + 4.5], [D.p.x + 1.9 * Math.cos(D.yaw), D.p.z - 1.9 * Math.sin(D.yaw)]]) && !m.in) { m.in = 1; driveEnter(); } return; }
        m.rt = m.rt || routeFrom([['hwyN', true, { from: [1, -300] }], ['main', true], ['hwyS', false]], 14, 'test'); if (D.p.x < -3.4 && D.p.z < -290) aim(...(D.p.z > -316 ? [-13, -330] : [0, -319]), 4); else if (D.p.z < 344) steer(m.rt, m.fast ? 20 : 14); else aim(MOTEL.doorPos.x, MOTEL.doorPos.z, 5);
      },
    },
    P3: {
      office(m) { const w = (x, z) => { const q = mo(x, 0, z); return [q.x, q.z]; }; if (path(m, [w(-19.2, -28), w(-18.95, -29.3)]) && label() === 'Ring the bell') { keys({}); useIt(); } },
      room(m) {   // the clues in the order of the list, the shower as soon as it runs
        const F = MOTEL.R9.F, l = H.p.clone().applyMatrix4(F.m.clone().invert()), w = (x, z) => { const q = rn(x, 0, z); return [q.x, q.z]; }, f = (x, z) => { const q = mo(x, 0, z); return [q.x, q.z]; }; if (HOLD.a || H.goal) return keys({});
        if (!GAME.story.picks.r9) { if (path(m, [f(-19.2, -26.5), f(-19.2, -20), f(-6, -15), f(10.2, -17.4), f(13.2, -21.8), f(17.0, -23.4), w(1.0, 1.6), w(0.98, 0.62)]) && label() === 'Unlock Room Nine') { keys({}); useIt(); } return; }
        const C = { salt: [0.0, -0.62, 'Look at the window'], cork: [-0.75, -4.0, 'Look at the board'], tape: [0.85, -4.4, 'Look at the tape'], page: [0.8, -4.4, 'Read the note'], key: [1.35, -1.3, 'Look at the key'] }, wet = P3S.wet && !P3S.wiped, k = m.fast ? ['key', 'cork', 'page', 'tape', 'salt'].find((q) => !GAME.seen[q]) : ['salt', 'cork', 'page', 'tape', 'key'].find((q) => !GAME.seen[q]), t = wet ? [0.27, -5.35, 'Wipe the mirror'] : k ? C[k] : null; if (!t) return keys({});
        if (!m.pick && !wet && !GAME.took.shears && l.z > -2.3 && l.z < -0.3 && (m.fast || GAME.seen.salt)) { const d = go(...w(-0.15, -1.75)); if (d < 0.6) { const p = MOTEL.R9.shears.P(0, 0, 0); keys({}); CAM.yaw = Math.atan2(p.x - H.p.x, p.z - H.p.z) + Math.PI; findUse(); } if (label() === 'Take the scissors') { keys({}); useIt(); } else if (d < 0.4) go(...w(-0.4, -1.2)); return; }
        const up = l.z > -2.35, to = t[1] > -2.35; let q = [t[0], t[1]]; if (l.z > -0.75 && !(Math.abs(l.z - t[1]) < 0.3 && l.z < -0.3)) q = Math.abs(l.x - 0.98) > 0.12 && l.z > -0.1 ? [0.98, 0.6] : [0.98, -1.0]; else if (up && !to) q = Math.hypot(l.x + 0.15, l.z + 2.2) > 0.35 && l.z > -2.15 ? [-0.15, -2.3] : [-0.15, -4.35]; else if (!up && !to && l.z > -4.1 && t[0] > -0.5) q = [-0.15, -4.35]; else if (!up && to) q = l.x > 0.2 && l.z < -4 ? [-0.15, -4.35] : [-0.15, -1.9]; else if (up && k === 'salt' && !wet && l.z < -1.25) q = [0.32, -0.95]; else if (t[1] < -4.9 && l.z > -4.9 && Math.abs(l.x - 0.25) > 0.3) q = [0.4, -4.4]; else if (l.z < -4.9 && t[1] > -4.9) q = [0.25, -4.35];
        const d = go(...w(q[0], q[1])); if (d < 0.6 && q[0] === t[0] && q[1] === t[1]) { const o = wet ? [0.2, 1.5, -6.3] : FIVEAT[k], p = rn(...o); keys({}); CAM.yaw = Math.atan2(p.x - H.p.x, p.z - H.p.z) + Math.PI; findUse(); if (!wet && d > 0.25 && label() !== t[2]) go(...w(q[0], q[1])); } if (label() === t[2] && (wet ? d < 1 : Math.hypot(l.x - t[0], l.z - t[1]) < 0.75)) { keys({}); if (wet) holdStart(USE.a, 'test'); else useIt(); }
      },
      go(m) {
        const w = (x, z) => { const q = rn(x, 0, z); return [q.x, q.z]; }, f = (x, z) => { const q = mo(x, 0, z); return [q.x, q.z]; }, D = DRIVE; if (D.act) return keys({}); if (!D.on) { const l = H.p.clone().applyMatrix4(MOTEL.R9.F.m.clone().invert()), I = l.z > -2.6 ? [w(-0.15, -1.9)] : l.z > -4.9 ? [w(-0.2, -4.3), w(-0.15, -2.1)] : [w(0.3, -4.4), w(-0.2, -4.3), w(-0.15, -2.1)]; m.in0 ||= I; if (path(m, [...m.in0, w(0.98, -1.1), w(1.0, 1.6), f(17.0, -23.4), f(13.2, -21.8), f(10.4, -18.2), f(-3, -15), [D.p.x + 2.4 * Math.cos(D.yaw), D.p.z - 2.4 * Math.sin(D.yaw)], [D.p.x + 1.9 * Math.cos(D.yaw), D.p.z - 1.9 * Math.sin(D.yaw)]]) && !m.in) { m.in = 1; driveEnter(); } return; }
        m.rt = m.rt || routeFrom([['hwyS', true]], 14, 'test'); const n = routeNear(m.rt, D.p.x, D.p.z); if (n.d > 4 && !m.road) { const q = routeAt(m.rt, n.s + 9, {}); aim(q.x, q.z, 4); } else { m.road = 1; steer(m.rt, 14); }
      },
    },
    P4: {
      road(m, r) { const s = steer(P4S.rt, carS() > 625 ? 8 : m.fast ? 22 : 15, carS() > 636 ? 0 : 1.75); r.off = Math.max(r.off || 0, routeNear(P4S.rt, DRIVE.p.x, DRIVE.p.z).d); void s; },
      walk(m) {   // round the roots of the fir, up the ruts, up the steps, to the lock
        if (DRIVE.act || DRIVE.on) return keys({}); const F = CABIN.fir, f = (u, v) => [F.ax + F.dx * u - F.dz * v, F.az + F.dz * u + F.dx * v], w = (x, z) => { const q = cb(x, 0, z); return [q.x, q.z]; }, R = (s) => { const q = routeAt(P4S.rt, P4S.mark + s, {}); return [q.x, q.z]; };
        m.L ||= [f(-0.6, -3.4), f(-2.35, -1.2), f(-2.35, 1.2), f(0.2, 4), R(24), ...[36, 48, 60, 72, 84, 96, 108, 120].map(R), w(0.85, 11), w(0.85, 8.6), w(0.85, 5.9), w(1.0, 5.2)]; if (path(m, m.L) && !HOLD.a && label() === 'Unlock the door') { keys({}); useIt(); }
      },
      cabin(m) {   // what Gus left, in turn, then a line at the door and both windows
        if (HOLD.a || HERO.goal || H.goal) return keys({}); const F = CABIN.F, l = H.p.clone().applyMatrix4(F.m.clone().invert()), n = three4N(), T = !GAME.lamp && !m.fast ? [0.45, 2.75, 0.12, 2.0, 2.28, 'Light the lamp'] : !GAME.took.gun ? [-0.8, 1.5, -1.62, 0.31, 0.85, 'Look in the footlocker'] : !GAME.took.sack ? [1.0, 3.4, 1.72, 0.5, 4.02, 'Take the salt'] : !GAME.seen.radio ? [-0.1, 2.9, -1.29, 0.9, 3.3, 'Look at the radio'] : n < 3 ? null : !GAME.salted.door ? [0.7, 3.3, 0.82, 0.1, 4.27, 'Salt the door'] : !GAME.salted.win ? [-0.3, 3.88, -1.2, 0.8, 4.4, 'Salt the window'] : !GAME.salted.bwin ? [0.1, -3.5, 0, 1.1, -4.4, 'Salt the window'] : null; if (!T) return keys({});
        const back = l.z < 0.3, to = T[1] < 0, q = !back && to && l.z > 2.9 ? (l.x < 0.3 && l.z > 3.5 ? [0.55, 3.8] : [0.5, 2.6]) : !back && to ? (Math.abs(l.x + 0.2) < 0.2 && l.z < 1.6 ? [-0.2, -0.9] : [-0.2, 1.4]) : back && to && l.z > -0.5 ? [-0.1, -1.0] : T[1] > 3.8 && l.z < 3.6 ? [0.5, 3.8] : [T[0], T[1]], p = cb(q[0], 0, q[1]), d = go(p.x, p.z); if (q[0] === T[0] && q[1] === T[1] && d < 0.5) { const o = cb(T[2], T[3], T[4]); keys({}); CAM.yaw = Math.atan2(o.x - H.p.x, o.z - H.p.z) + Math.PI; CAM.pitch = -0.35; if (label() === T[5]) { if (USE.a.hold) holdStart(USE.a, 'test'); else useIt(); } }
      },
      knocks() { if (!P4S.opened || HOLD.a) return keys({}); const l = H.p.clone().applyMatrix4(CABIN.F.m.clone().invert()), q = l.z < 3.4 ? cb(0.85, 0, 3.6) : cb(0.9, 0, 4.7), d = go(q.x, q.z); if (label() === 'Look at the steps' && d < 1.6) { keys({}); useIt(); } },
      phone() { const l = H.p.clone().applyMatrix4(CABIN.F.m.clone().invert()), q = l.z > 4.1 ? cb(0.85, 0, 3.7) : cb(1.1, 0, 3.15), d = go(q.x, q.z); if (l.z < 4.1 && d < 0.5) { const o = cb(1.92, 0.7, 3.25); keys({}); CAM.yaw = Math.atan2(o.x - H.p.x, o.z - H.p.z) + Math.PI; if (label() === 'Call June') useIt(); } },
      go(m) {
        const F = CABIN.fir, D = DRIVE, f = (u, v) => [F.ax + F.dx * u - F.dz * v, F.az + F.dz * u + F.dx * v], w = (x, z) => { const q = cb(x, 0, z); return [q.x, q.z]; }, R = (s) => { const q = routeAt(P4S.rt, P4S.mark + s, {}); return [q.x, q.z]; }; if (D.act || D.on) return keys({}); m.fast = 1;
        m.H ||= [w(0.85, 3.6), w(0.85, 5.9), w(0.85, 8.6), w(0.85, 11), ...[120, 108, 96, 84, 72, 60, 48, 36, 24].map(R), f(0.2, 4), f(-2.35, 1.2), f(-2.35, -1.2), f(-0.6, -3.4), [D.p.x + 2.3 * Math.cos(D.yaw) + 2 * Math.sin(D.yaw), D.p.z - 2.3 * Math.sin(D.yaw) + 2 * Math.cos(D.yaw)], [D.p.x + 1.9 * Math.cos(D.yaw), D.p.z - 1.9 * Math.sin(D.yaw)]]; if (path(m, m.H) && !m.in) { m.in = 1; driveEnter(); }
      },
    },
    P1: { road(m, r) { steer(P1S.rt, m.fast ? 24 : 17); r.off = Math.max(r.off || 0, routeNear(P1S.rt, DRIVE.p.x, DRIVE.p.z).d); }, span(m, r) { const s = carS(), g = P1S.girlS, how = m.one ? 'past' : m.fast ? 'through' : 'stop'; r.way = how; steer(P1S.rt, how === 'stop' && s > g - 48 ? 0 : 15, how === 'past' && s > g - 70 ? -1.75 : 1.75); if (P1S.out && P1S.out !== how) r.wrong = P1S.out; } },
  };
  // plays from a part to the end of the mission, or of that part
  const play = async (i, part, { skip = false, one = false, fast = false, half = false, pick = 0 } = {}) => {
    const M = MISSIONS[i], r = { t: 0, low: 0, nan: 0, stuck: '', shots: 0, seen: [], ends: [] }, m = { fast, one, pick }, dt = 1 / 20; let same = 0, was = '', n = 0, shot = null, p0 = null; said.length = 0;
    while (S.on && S.m === i && !(one && S.part !== part)) {
      if (performance.now() - t00 > 1500000) throw new Error('too slow'); if (S.part !== p0) { p0 = S.part; r.seen.push(M.parts[p0].id); m.t = 0; m.leg = 0; m.in0 = null; }
      if (skip && S.scene && !S.scene.noskip && S.st > 0.8 && !(half && m.cut === S.scene)) { m.cut = S.scene; sceneSkip(); sceneSkip(); }
      if (TALK.ask && !m.ask) { m.ask = 1; m.askT = 0; } if (m.ask) { m.askT += dt; if (!TALK.ask) m.ask = 0; else if (m.askT > 0.6) { askPick(m.pick ?? 0); m.ask = 0; } }
      if (LOOKC.on && !S.scene) { keys({}); m.lt = (m.lt || 0) + 1; if (m.lt > (m.fast ? 45 : 90)) { lookDone(); m.lt = 0; } }   // read it, then close it
      else if (!S.scene && !H.locked && !TALK.ask) HANDS[M.id]?.[M.parts[S.part].id]?.(m, r); else keys({});
      stepReal(dt); TIPS.on = false; r.t += dt; m.t += dt; if (H.locked && !S.scene || ++n % 400 === 0) await wait(2);
      if (S.shot && S.black < 0.9) { if (S.shot !== shot) { shot = S.shot; r.shots++; } const c = camera.position; if (![c.x, c.y, c.z, camera.fov, camera.quaternion.x].every(Number.isFinite)) r.nan++; else if (c.y < drawnHeight(c.x, c.z) + 0.05) r.low++; }
      const st = [S.part, S.scene ? 1 : 0, S.run.map((f) => f.i).join('.'), S.goal?.goal || '', H.p.x.toFixed(0), H.p.z.toFixed(0), DRIVE.on ? DRIVE.p.x.toFixed(0) + DRIVE.p.z.toFixed(0) : '', said.length].join('|'); if (st === was) { same += dt; if (same > 75) { r.stuck = st; break; } } else { was = st; same = 0; }
    }
    keys({}); if (DRIVE.on) stepReal(dt); r.said = said.slice(); r.pos = [H.p.x, H.p.z]; return r;
  };
  const tidy = () => { want('nobody left from the scene', S.cast.length, 0, 0); want('no scene, no black', yes(!S.scene && !S.shot && !S.kept) + yes(!document.body.classList.contains('scene')), 2, 2); want('he can move', yes(!H.locked), 1, 1); want('he stands on the ground', DRIVE.on ? 0 : Math.abs(H.p.y - groundHeight(H.p.x, H.p.z, H.p.y + 0.5)), 0, 0.12); };
  stepReal(0.05); stepReal(0.05);
  try {
    for (let i = 0; i < MISSIONS.length; i++) {
      const M = MISSIONS[i]; if (only && !only.split(',').includes(M.id)) continue; say(`${M.id} ${M.name}`); const lines = Object.keys(LINES).filter((k) => k.startsWith(M.id + '_') && !(M.maybe || []).includes(k));
      storyJump(i); want('it begins', yes(S.on && S.m === i && S.part === 0), 1, 1); let r = await play(i, 0); want(`watched, seconds (${r.seen.join(', ')})`, r.t, 20, 1500); want('stuck' + (r.stuck ? ' at ' + r.stuck : ''), yes(r.stuck), 0, 0); want('ended the way it was driven' + (r.wrong ? ', not ' + r.wrong : ''), yes(r.wrong), 0, 0); want('furthest from the middle of the road', r.off || 0, 0, 6); want('every part', r.seen.length, M.parts.length, M.parts.length); const miss = lines.filter((k) => !r.said.includes(k)); want('lines not heard' + (miss.length ? ' ' + miss.join(' ') : ''), miss.length, 0, 0); want('shots', r.shots, 1, 200); want('camera under the ground', r.low, 0, 0); want('camera nowhere', r.nan, 0, 0); want('behind him', GAME.story.done, i + 1, i + 1); const end = r.pos, took = JSON.stringify([GAME.took, GAME.have].map((o) => Object.entries(o).sort().join(' '))); if (!S.on) { for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); }
      say('... every scene skipped'); storyJump(i); r = await play(i, 0, { skip: true, fast: true }); want('seconds', r.t, 5, 900); want('stuck' + (r.stuck ? ' at ' + r.stuck : ''), yes(r.stuck), 0, 0); want('ends at the same place (m)', Math.hypot(end[0] - r.pos[0], end[1] - r.pos[1]), 0, DRIVE.on ? 45 : 3); { const now = JSON.stringify([GAME.took, GAME.have].map((o) => Object.entries(o).sort().join(' '))); if (now !== took) say('  watched: ' + took + '\n  skipped: ' + now); } want('with the same things', yes(JSON.stringify([GAME.took, GAME.have].map((o) => Object.entries(o).sort().join(' '))) === took), 1, 1); if (!S.on) { for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); }
      say('... skipped only as far as a choice, and the other answer'); storyJump(i); r = await play(i, 0, { skip: true, half: true, fast: true, pick: 1 }); want('stuck' + (r.stuck ? ' at ' + r.stuck : ''), yes(r.stuck), 0, 0); want('done', GAME.story.done, i + 1, i + 1); want('ends at the same place (m)', Math.hypot(end[0] - r.pos[0], end[1] - r.pos[1]), 0, DRIVE.on ? 45 : 3); if (!S.on) { for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); }
      for (let p = 0; p < M.parts.length; p++) {
        say(`... saved at '${M.parts[p].id}' and opened again`); storyJump(i); if (p) storyGo(i, p); stepReal(0.05); const text = JSON.stringify({ v: SAVE.v, game: JSON.parse(S.snap) }); localStorage.setItem('storytest', text); storyHalt(false); Object.assign(GAME, newGame()); const d = readSave('storytest'), g = d?.game || d; localStorage.removeItem('storytest'); want('the save reads', yes(g?.story?.at === i && g?.story?.part === p), 1, 1); Object.assign(GAME, g); want('and goes on', yes(storyResume() && S.m === i && S.part === p), 1, 1);
        r = await play(i, p, { skip: true, fast: true, one: true }); want('that part plays' + (r.stuck ? ', stuck at ' + r.stuck : ''), r.stuck ? -1 : r.t, 0.5, 900); if (S.on && S.m === i) { const q = S.part; for (let k = 0; k < 40; k++) stepReal(0.05); want('try again', yes(storyRetry() && S.m === i && S.part === q), 1, 1); for (let k = 0; k < 40; k++) stepReal(0.05); }
      }
      say('... left in the middle'); storyJump(i); for (let k = 0; k < 200; k++) stepReal(0.05); storyHalt(true); for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); want('Wade again', yes(H.body.kind === 'wade'), 1, 1); want('the island is his', yes(STATE.clockRun && !LAW.hush && DROWN.wild), 1, 1); want('nothing runs on', Object.keys(S.ticks).length + S.cues.length, 0, 0);
    }
  } catch (e) { bad.push('error'); out.push('  ERROR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ').slice(0, 400)); }
  TALK.spy = null; return out.join('\n') + `\n${bad.length} faults${bad.length ? ': ' + bad.join(', ') : ''}   ${((performance.now() - t00) / 1000).toFixed(0)} s`;
})()

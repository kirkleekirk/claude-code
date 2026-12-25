// Plays the missions from start to finish: watched, skipped, from every checkpoint, and tried again.   python3 test/run_js.py test/story.js [low|medium]
// Only one of them: sed 's/__ONLY__/P0/g' test/story.js > /tmp/x.js     Two: P0,P1
(async () => {
  const H = HERO, S = STORY, out = [], bad = [], only = '__ONLY__'.startsWith('__') ? '' : '__ONLY__', t00 = performance.now(), yes = (b) => (b ? 1 : 0), wait = (ms) => new Promise((r) => setTimeout(r, ms)); TITLE.on = false; H.view = 0; H.snap = true;
  const want = (name, v, a, b) => { const ok = v >= a && v <= b; out.push(`  ${ok ? 'ok ' : 'BAD'} ${name}: ${+(+v).toFixed(2)}${ok ? '' : `  (should be ${a} to ${b})`}`); if (!ok) bad.push(name); }, say = (s) => out.push(s);
  const said = []; TALK.spy = said; const label = () => { findUse(); const a = USE.a; return a ? (typeof a.label === 'function' ? a.label() : a.label) : ''; }, keys = (o) => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'Space']) CAM.keys[k] = !!o[k]; };
  const go = (x, z, run) => { const dx = x - H.p.x, dz = z - H.p.z, d = Math.hypot(dx, dz); CAM.yaw = Math.atan2(dx, dz) + Math.PI; keys(d > 0.35 ? { KeyW: 1, ShiftLeft: run } : {}); return d; };
  const steer = (rt, v, off = 1.75) => {   // drives the Deacon with the keys: along the lane, off metres right of the middle, about this fast
    const D = DRIVE, s = routeNear(rt, D.p.x, D.p.z).s, q = routeAt(rt, s + 7 + D.u * 0.55, {}), x = q.x - q.dz * off, z = q.z + q.dx * off, e = wrapA(Math.atan2(x - D.p.x, z - D.p.z) - D.yaw); keys({ KeyW: D.u < v, KeyS: D.u > v + 1.5 || (v === 0 && D.u > 0.3), KeyA: e > 0.025, KeyD: e < -0.025 }); return s; };
  // what somebody at the controls would do, part by part. Each is called every step while he has the controls; it keeps what it needs in m
  const HANDS = {
    P0: { cab(m) { go(P0AT.phone.x - 0.5, P0AT.phone.z, m.fast); }, call(m) { if (go(P0AT.phone.x - 0.55, P0AT.phone.z, m.fast) < 1.3 && label() === 'Use the payphone') { keys({}); useIt(); } } },
    P1: { road(m, r) { steer(P1S.rt, m.fast ? 24 : 17); r.off = Math.max(r.off || 0, routeNear(P1S.rt, DRIVE.p.x, DRIVE.p.z).d); }, span(m, r) { const s = carS(), g = P1S.girlS, how = m.one ? 'past' : m.fast ? 'through' : 'stop'; r.way = how; steer(P1S.rt, how === 'stop' && s > g - 48 ? 0 : 15, how === 'past' && s > g - 70 ? -1.75 : 1.75); if (P1S.out && P1S.out !== how) r.wrong = P1S.out; } },
  };
  // plays from a part to the end of the mission, or of that part
  const play = async (i, part, { skip = false, one = false, fast = false } = {}) => {
    const M = MISSIONS[i], r = { t: 0, low: 0, nan: 0, stuck: '', shots: 0, seen: [], ends: [] }, m = { fast, one }, dt = 1 / 20; let same = 0, was = '', n = 0, shot = null, p0 = null; said.length = 0;
    while (S.on && S.m === i && !(one && S.part !== part)) {
      if (performance.now() - t00 > 540000) throw new Error('too slow'); if (S.part !== p0) { p0 = S.part; r.seen.push(M.parts[p0].id); m.t = 0; }
      if (skip && S.scene && !S.scene.noskip && S.st > 0.8) { sceneSkip(); sceneSkip(); }
      if (TALK.ask && !m.ask) { m.ask = 1; m.askT = 0; } if (m.ask) { m.askT += dt; if (!TALK.ask) m.ask = 0; else if (m.askT > 0.6) { askPick(m.pick ?? 0); m.ask = 0; } }
      if (!S.scene && !H.locked && !TALK.ask) HANDS[M.id]?.[M.parts[S.part].id]?.(m, r); else keys({});
      stepReal(dt); TIPS.on = false; r.t += dt; m.t += dt; if (H.locked && !S.scene || ++n % 400 === 0) await wait(2);
      if (S.shot && S.black < 0.9) { if (S.shot !== shot) { shot = S.shot; r.shots++; } const c = camera.position; if (![c.x, c.y, c.z, camera.fov, camera.quaternion.x].every(Number.isFinite)) r.nan++; else if (c.y < drawnHeight(c.x, c.z) + 0.05) r.low++; }
      const st = [S.part, S.scene ? 1 : 0, S.run.map((f) => f.i).join('.'), S.goal?.goal || '', H.p.x.toFixed(0), H.p.z.toFixed(0), DRIVE.on ? DRIVE.p.x.toFixed(0) + DRIVE.p.z.toFixed(0) : '', said.length].join('|'); if (st === was) { same += dt; if (same > 75) { r.stuck = st; break; } } else { was = st; same = 0; }
    }
    keys({}); r.said = said.slice(); r.pos = [H.p.x, H.p.z]; return r;
  };
  const tidy = () => { want('nobody left from the scene', S.cast.length, 0, 0); want('no scene, no black', yes(!S.scene && !S.shot && !S.kept) + yes(!document.body.classList.contains('scene')), 2, 2); want('he can move', yes(!H.locked), 1, 1); want('he stands on the ground', DRIVE.on ? 0 : Math.abs(H.p.y - groundHeight(H.p.x, H.p.z, H.p.y + 0.5)), 0, 0.12); };
  stepReal(0.05); stepReal(0.05);
  try {
    for (let i = 0; i < MISSIONS.length; i++) {
      const M = MISSIONS[i]; if (only && !only.split(',').includes(M.id)) continue; say(`${M.id} ${M.name}`); const lines = Object.keys(LINES).filter((k) => k.startsWith(M.id + '_') && !(M.maybe || []).includes(k));
      storyJump(i); want('it begins', yes(S.on && S.m === i && S.part === 0), 1, 1); let r = await play(i, 0); want(`watched, seconds (${r.seen.join(', ')})`, r.t, 20, 1500); want('stuck' + (r.stuck ? ' at ' + r.stuck : ''), yes(r.stuck), 0, 0); want('ended the way it was driven' + (r.wrong ? ', not ' + r.wrong : ''), yes(r.wrong), 0, 0); want('furthest from the middle of the road', r.off || 0, 0, 6); want('every part', r.seen.length, M.parts.length, M.parts.length); const miss = lines.filter((k) => !r.said.includes(k)); want('lines not heard' + (miss.length ? ' ' + miss.join(' ') : ''), miss.length, 0, 0); want('shots', r.shots, 1, 200); want('camera under the ground', r.low, 0, 0); want('camera nowhere', r.nan, 0, 0); want('behind him', GAME.story.done, i + 1, i + 1); const end = r.pos, took = JSON.stringify(GAME.took) + JSON.stringify(GAME.have); if (!S.on) { for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); }
      say('... every scene skipped'); storyJump(i); r = await play(i, 0, { skip: true, fast: true }); want('seconds', r.t, 5, 900); want('stuck' + (r.stuck ? ' at ' + r.stuck : ''), yes(r.stuck), 0, 0); want('ends at the same place (m)', Math.hypot(end[0] - r.pos[0], end[1] - r.pos[1]), 0, DRIVE.on ? 45 : 3); want('with the same things', yes(JSON.stringify(GAME.took) + JSON.stringify(GAME.have) === took), 1, 1); if (!S.on) { for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); }
      for (let p = 0; p < M.parts.length; p++) {
        say(`... saved at '${M.parts[p].id}' and opened again`); storyJump(i); if (p) storyGo(i, p); stepReal(0.05); const text = JSON.stringify({ v: SAVE.v, game: JSON.parse(S.snap) }); localStorage.setItem('storytest', text); storyHalt(false); Object.assign(GAME, newGame()); const d = readSave('storytest'), g = d?.game || d; localStorage.removeItem('storytest'); want('the save reads', yes(g?.story?.at === i && g?.story?.part === p), 1, 1); Object.assign(GAME, g); want('and goes on', yes(storyResume() && S.m === i && S.part === p), 1, 1);
        r = await play(i, p, { skip: true, fast: true, one: true }); want('that part plays' + (r.stuck ? ', stuck at ' + r.stuck : ''), r.stuck ? -1 : r.t, 0.5, 900); if (S.on && S.m === i) { const q = S.part; for (let k = 0; k < 40; k++) stepReal(0.05); want('try again', yes(storyRetry() && S.m === i && S.part === q), 1, 1); for (let k = 0; k < 40; k++) stepReal(0.05); }
      }
      say('... left in the middle'); storyJump(i); for (let k = 0; k < 200; k++) stepReal(0.05); storyHalt(true); for (let k = 0; k < 60; k++) stepReal(0.05); tidy(); want('Wade again', yes(H.body.kind === 'wade'), 1, 1); want('the island is his', yes(STATE.clockRun && !LAW.hush && DROWN.wild), 1, 1); want('nothing runs on', Object.keys(S.ticks).length + S.cues.length, 0, 0);
    }
  } catch (e) { bad.push('error'); out.push('  ERROR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ').slice(0, 400)); }
  TALK.spy = null; return out.join('\n') + `\n${bad.length} faults${bad.length ? ': ' + bad.join(', ') : ''}   ${((performance.now() - t00) / 1000).toFixed(0)} s`;
})()

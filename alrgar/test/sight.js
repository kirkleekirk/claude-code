// Second Sight: how slow the world gets, what it costs, when it lets go, who shows where, the weak place on each of the Drowned, and that nothing of it is left behind.   python3 test/run_js.py test/sight.js [low|medium]
// Must end with "0 faults". Takes about half a minute.
(async () => {
  const G = GAME, S = SECOND, D = DROWN, out = [], bad = [], T = window.ALRGAR; TITLE.on = false; HERO.view = 0; HERO.snap = true; D.wild = false; HP.on = true; HP.god = false;
  const want = (name, v, a, b) => { const ok = v >= a && v <= b; out.push(`  ${ok ? 'ok ' : 'BAD'} ${name}: ${+(+v).toFixed(3)}${ok ? '' : `  (should be ${a} to ${b})`}`); if (!ok) bad.push(name); };
  const real = (sec, each) => { for (let i = 0; i < Math.round(sec * 60); i++) { stepReal(1 / 60); TIPS.on = false; if (each && each(i) === false) return i / 60; } return sec; }, whole = () => { G.health = 100; G.nerve = 100; HP.k = 0; HP.by = null; D.held = null; D.free = 0; HP.red = 0; HERO.wind = 0; HP.blown = false; }, off = () => { sightEnd(); real(3); }, place = (x, z, yaw = 1.57) => { drownClear(); T.walk(x, z, yaw); real(0.2); whole(); }, shown = (f) => SPIRITS.filter((s) => s.a > 0.2 && f(s)).length;
  try {
    for (const q of PEOPLE.list) q.active = false; STATE.hour = 1.2; STATE.rain = 0; place(4, 40, 0); real(0.5);
    // ---- in, slow, and out again
    want('closed to begin with', S.k, 0, 0); want('nothing drawn', S.mesh.visible ? 1 : 0, 0, 0); let t0 = U.time.value; real(1); want('a second is a second', U.time.value - t0, 0.99, 1.01);
    sightKey(); real(1.5); want('open', S.k, 0.97, 1); t0 = U.time.value; real(1); want('a second lasts, for the world', U.time.value - t0, 0.29, 0.33); want('the picture has turned', gradePass.uniforms.uSight.value, 0.97, 1);
    { whole(); const n0 = G.nerve; real(2); want('Nerve it costs each second', (n0 - G.nerve) / 2, 5, 7.5); }
    { CAM.keys = { KeyW: true }; real(1); const x = HERO.p.x, z = HERO.p.z; real(1); const slow = Math.hypot(HERO.p.x - x, HERO.p.z - z); off(); CAM.keys = { KeyW: true }; real(1); const a = HERO.p.x, b = HERO.p.z; real(1); CAM.keys = {}; want('he moves quicker than the world, slower than usual', slow / Math.hypot(HERO.p.x - a, HERO.p.z - b), 0.42, 0.75); }
    want('closed again', S.k, 0, 0); want('nothing left in the picture', gradePass.uniforms.uSight.value, 0, 0); want('nothing left drawn', (S.mesh.visible ? 1 : 0) + DEAD.M.filter((L) => L.m.visible).length + DEAD.mask.filter((L) => L.m.visible).length, 0, 0);
    // ---- when it cannot, and when it lets go
    whole(); G.nerve = 10; sightKey(); want('too little Nerve: stays closed', S.on ? 1 : 0, 0, 0); G.nerve = 30; sightKey(); { const t = real(9, () => S.on); want('lets go by itself after (s)', t, 3, 5.5); want('and leaves him some', G.nerve, 3, 6); } off(); whole();
    G.arms.has.gun = 1; sightKey(); real(0.5); wheelOpen(); real(0.3); want('the wheel stays as slow as it was', S.rate, 0.2, 0.31); wheelClose(false); real(0.3); sightKey(); want('the same key closes it', S.on ? 1 : 0, 0, 0); off();
    whole(); sightKey(); real(0.6); ledgerOpen(); real(0.3); want('closed by the Ledger', S.on ? 1 : 0, 0, 0); ledgerClose(); real(3);
    // ---- who shows
    { place(CEMETERY.inside.x, CEMETERY.inside.z); sightKey(); HP.god = true; real(3); want('the dead in the cemetery', shown((s) => !s.kind), 6, 12); want('nobody of flesh among them', FOES.length, 0, 0); const near = SPIRITS.filter((s) => s.shy === 2.6 && s.a > 0.5)[0], q = near.at(); T.walk(q.x + 1.6, q.z, 0); real(3); want('goes out when he comes close', near.a, 0, 0.05); STATE.hour = 12; real(3); want('nobody by day', shown((s) => !s.kind), 0, 0); STATE.hour = 1.2; real(0.5); off(); }
    { place(FERRY.end.x - 16, FERRY.end.z); sightKey(); real(3); want('in the water off the dock', shown((s) => s.sea), 8, 13); const c = SPIRITS.find((s) => s.shy === 9); want('somebody small at the end of the dock', c.a, 0.8, 1.3); T.walk(FERRY.end.x - 6, FERRY.end.z, 1.57); real(3); want('and not when he gets there', c.a, 0, 0.05); want('it goes into the Ledger', G.seen.sight ? 1 : 0, 1, 1); off(); }
    { const p = MOTEL.R9.F.P(0, 0, -2.5); T.walk(p.x, p.z, 0); HERO.p.y = groundHeight(p.x, p.z, p.y + 1); real(0.3); sightKey(); real(2); want('things worth a look in Room 9', shown((s) => s.kind === 3), 3, 9); for (const id of Object.keys(CLUES)) G.seen[id] ||= [0, 1, 1]; real(2.5); want('and none once he has looked', shown((s) => s.kind === 3), 0, 0); off(); }
    HP.god = false;
    // ---- the one place that counts
    place(FERRY.end.x - 9, FERRY.end.z); { const spot = [0, 0, 0]; for (let i = 0; i < 60; i++) spot[Math.min(2, Math.floor(drownOne(300 + i, 300 + i * 0.37).seedA * 3))]++; drownClear(); want('all three places happen, at least', Math.min(...spot), 9, 30); }
    const shot = (what, off) => { drownClear(); const p = drownOne(HERO.p.x + 6, HERO.p.z); p.pos.y = groundHeight(p.pos.x, p.pos.z, HERO.p.y + 0.5); real(0.4); updatePeople(U.time.value, 1 / 60); const w = weakAt(p, new THREE.Vector3()), o = new THREE.Vector3(HERO.p.x, HERO.p.y + 1.5, HERO.p.z), d = w.clone().add(new THREE.Vector3(0, off, 0)).sub(o).normalize(), hit = weakHit(p, o, d); p.struck(what, 0.25, 6, 1.2, hit); return [hit ? 1 : 0, p.st]; };
    { const E = [FOLK.kinds.slicker, FOLK.kinds.coat].map((K) => K.ends[3][1]); want('eyes at a sensible height', Math.min(...E), 1.5, 1.75); }
    let r = shot('salt', 0); want('salt through it counts', r[0], 1, 1); want('it goes to its knees', r[1] === 'kneel' ? 1 : 0, 1, 1); r = shot('salt', 0.3); want('a foot above does not', r[0], 0, 0); want('it only reels', r[1] === 'reel' ? 1 : 0, 1, 1); r = shot('iron', 0); want('iron through it ends it', r[1] === 'fall' ? 1 : 0, 1, 1); r = shot('iron', 0.3); want('beside it, a quarter of a load does not', r[1] === 'reel' ? 1 : 0, 1, 1);
    // ---- the Drowned seen through the planks, and nobody drawn twice
    drownClear(); whole(); HP.god = true; { const p = drownOne(HERO.p.x + 7, HERO.p.z + 0.4); p.pos.y = -4.6; sightKey(); real(1.2, () => { p.pos.y = -4.6; p.pos.x = HERO.p.x + 7; p.st = 'come'; }); want('one under the dock is drawn', p.rowT === FOLK.now ? 1 : 0, 1, 1); want('people drawn, against room for them', FOLK.used, 2, FOLK.rows); off(); drownClear(); }
    { G.arms.has.gun = 1; gunWant('gun'); real(2); sightKey(); real(1); want('the gun hides what is behind it', DEAD.mask.filter((M) => M.inst && M.m.visible).length, 1, 8); off(); gunWant(''); real(2); }
    HP.god = false;
  } catch (e) { bad.push('error'); out.push('ERROR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  return out.join('\n') + `\n${bad.length} faults${bad.length ? ': ' + bad.join(', ') : ''}`;
})()

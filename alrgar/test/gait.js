// With run_js.py: do people walk like people? Plays Wade through every kind of movement and watches the town's walkers, and measures on the skeleton:
//   skate   how fast the edge of the shoe that touches the ground slides over it (m/s): should be near 0
//   sole    lowest point of the lower shoe over the ground (cm): never deep below 0; above 0 only while running
//   knee    most bent and most stretched;  jerk  biggest jump of a joint between two pictures, beyond what its speed explains (cm)
(() => {
  const out = [], fps = 30, dt = 1 / fps, town = '__TOWN__' === 'x';
  const read = (p, K, pose) => {
    pose(p, K, U.time.value); const J = K.J, S = p.scale * (p.kscale || 1), c = Math.cos(p.yaw) * S, n = Math.sin(p.yaw) * S, W = (x, y, z) => [p.pos.x + c * x + n * z, p.pos.y + S * y, p.pos.z - n * x + c * z], o = { j: [] };
    const at = (h, z) => { const R = h * 9, y = -K.ankle; return W(_fP[h * 3] + _fR[R + 1] * y + _fR[R + 2] * z, _fP[h * 3 + 1] + _fR[R + 4] * y + _fR[R + 5] * z, _fP[h * 3 + 2] + _fR[R + 7] * y + _fR[R + 8] * z); }; o.f = [13, 16].map((h) => [at(h, -0.055), at(h, 0.15)]);
    const bend = (a) => { const P = (i) => [_fP[i * 3], _fP[i * 3 + 1], _fP[i * 3 + 2]], A = P(a), B = P(a + 1), D = P(a + 2), u = A.map((q, i) => B[i] - q), v = D.map((q, i) => q - B[i]); return Math.acos(clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v), -1, 1)) * 57.3; }; o.k = [bend(11), bend(14)]; for (const b of [0, 4, 7, 10, 12, 13, 15, 16]) o.j.push(W(_fP[b * 3], _fP[b * 3 + 1], _fP[b * 3 + 2])); return o; };
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const meter = () => { let w = null, w2 = null; const m = { n: 0, sk: 0, skMax: 0, lo: 9, hi: -9, k0: 999, k1: 0, jerk: 0, jw: '', land: 0, low: -1, dist: 0, N: 0, q: null, add(o, p, tag) { m.N++; if (m.q) m.dist += Math.hypot(p.pos.x - m.q[0], p.pos.z - m.q[1]); m.q = [p.pos.x, p.pos.z]; const y = o.f.map((f) => Math.min(f[0][1] - groundHeight(f[0][0], f[0][2], p.pos.y + 0.3), f[1][1] - groundHeight(f[1][0], f[1][2], p.pos.y + 0.3))), l = y[0] < y[1] ? 0 : 1; m.lo = Math.min(m.lo, y[l]); m.hi = Math.max(m.hi, y[l]); m.k0 = Math.min(m.k0, ...o.k); m.k1 = Math.max(m.k1, ...o.k); if (p.g) { m.l0 ??= p.g.lands; m.land = p.g.lands - m.l0; } else if (l !== m.low) { m.land++; m.low = l; }
      if (w && m.wl === l && y[l] < 0.004) { const s = Math.min(d2(o.f[l][0], w.f[l][0]), d2(o.f[l][1], w.f[l][1])) / dt; m.sk += s; m.n++; m.skMax = Math.max(m.skMax, s); } m.wl = l;
      if (w && w2) o.j.forEach((a, i) => { const e = Math.hypot(a[0] - 2 * w.j[i][0] + w2.j[i][0], a[1] - 2 * w.j[i][1] + w2.j[i][1], a[2] - 2 * w.j[i][2] + w2.j[i][2]) * 100; if (e > m.jerk) { m.jerk = e; m.jw = ['hips', 'head', 'handL', 'handR', 'kneeL', 'footL', 'kneeR', 'footR'][i] + tag; } }); w2 = w; w = o; },
      say(name) { const t = m.N * dt, v = m.dist / t; return `${name.padEnd(20)} ${v.toFixed(2)} m/s ${(m.land / t).toFixed(2)} steps/s | skate ${(m.sk / Math.max(1, m.n)).toFixed(2)} max ${m.skMax.toFixed(2)} | sole ${(m.lo * 100).toFixed(1)}..${(m.hi * 100).toFixed(1)} | knee ${m.k0.toFixed(0)}..${m.k1.toFixed(0)} | jerk ${m.jerk.toFixed(1)} ${m.jw}`; } }; return m; };
  if (!town) {
    const K = FOLK.kinds.wade, stick = (x, y, r) => { CAM.stick.x = x; CAM.stick.y = y; CAM.run = !!r; }, put = () => { CAM.mode = 'walk'; HERO.view = 0; HERO.aimOn = false; CAM.yaw = 0; CAM.pitch = -0.08; stick(0, 0); camera.position.set(1.2, groundHeight(1.2, 100) + CAM.eye, 100); for (let i = 0; i < 30; i++) { U.time.value += dt; updateCamera(dt); } };
    const run = (name, sec, f) => { const m = meter(); for (let i = 0; i < sec * fps; i++) { f?.(i * dt); U.time.value += dt; updateCamera(dt); HERO.body.yaw = HERO.yaw; m.add(read(HERO.body, K, heroPose), HERO.body, '@' + (i * dt).toFixed(2)); } out.push(m.say(name)); };
    for (const y of [0.2, 0.35, 0.5, 0.75, 1]) { put(); stick(0, y); run('start, stick ' + y, 0.9); run('stick ' + y, 2.4); stick(0, 0); run('stop', 1.2); }
    put(); stick(0, 0.6, 1); run('jog', 3); stick(0, 1, 1); run('run', 3); stick(0, 0); run('run, then stop', 1.5); put(); stick(0, 1, 1); run('start running', 1.5);
    put(); run('look round', 3, (t) => { CAM.yaw += 0.05; }); put(); run('turn on the spot', 3, () => { CAM.yaw += 0.09; stick(0, 0.1); }); put(); run('weave', 4, (t) => stick(Math.sin(t * 2.5), 0.7)); put(); run('there and back', 4, (t) => stick(0, Math.sin(t * 3) > 0 ? -0.9 : 0.9)); put(); run('run, turn back', 3, (t) => stick(0, t < 1.5 ? 1 : -1, 1));
    put(); HERO.aimOn = true; for (const [n, x, y] of [['aim forward', 0, 1], ['aim left', -1, 0], ['aim right', 1, 0], ['aim back', 0, -1], ['aim slanted', 0.7, 0.7]]) { run(n, 2, () => stick(x, y)); } stick(0, 0); run('aim, stop', 1); run('aim, turn', 2, () => { CAM.yaw += 0.06; }); HERO.aimOn = false; put(); run('stand', 3);
  } else {
    CAM.mode = 'fly'; STATE.hour = 13; camera.position.set(0, 1.7, 40); ME.copy(camera.position); const L = PEOPLE.list.filter((p) => p.path && isOnHours(13, p.hours)), T = L.map(meter), pose = typeof townPose === 'function' ? townPose : folkPose; for (let i = 0; i < 6 * fps; i++) { U.time.value += dt; ME.set(p0(i), -50, 0); updatePeople(dt); L.forEach((p, k) => { if (i > 3) T[k].add(read(p, FOLK.kinds[p.kind], pose), p, '@' + (i * dt).toFixed(1)); }); } function p0() { return 0; }
    L.forEach((p, k) => out.push(T[k].say(p.kind + (p.jog ? ' jogs' : '') + (p.dog ? ' dog' : '')))); out.push(L.length + ' walkers');
  }
  return out.join('\n');
})()

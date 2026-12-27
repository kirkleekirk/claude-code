// inout.js (with run_js.py): Wade gets into the Deacon and out again, from several places. For every joint: the fastest it moves and the biggest
// change of speed from one picture to the next (a jump shows as hundreds of m/s2), and how far a foot slides while it stands.
(() => {
  const D = DRIVE, H = HERO, dt = 1 / 60, out = [], K = () => FOLK.kinds[H.body.kind], N = { hips: 0, chest: 2, head: 4, handL: 7, handR: 10, footL: 13, footR: 16 }, v = new THREE.Vector3();
  const at = (b, o) => { const R = D.act && D.act.kind !== 'walk' || D.on ? D.row : H.row, q = K().J, A = FOLK.data, i = R * FOLK.W * 4 + b * 12, x = q[b * 3], y = q[b * 3 + 1], z = q[b * 3 + 2]; o[0] = A[i] * x + A[i + 1] * y + A[i + 2] * z + A[i + 3]; o[1] = A[i + 4] * x + A[i + 5] * y + A[i + 6] * z + A[i + 7]; o[2] = A[i + 8] * x + A[i + 9] * y + A[i + 10] * z + A[i + 11]; return o; };
  ALRGAR.set({ auto: false, hour: 13, rain: 0, fogExtra: 0 }); H.view = 0;
  const film = (name, go, end) => { const P = {}, S = {}; let phase = '', T = 0; for (const n in N) S[n] = { v: 0, a: 0, ta: 0 }; go(); let q = [0, 0, 0]; const seen = {};
    for (let i = 0; i < 900 && !end(); i++) { step(dt); T += dt; const now = D.act ? D.act.kind : D.on ? 'drive' : 'stand'; if (now !== phase) { seen[now] = +T.toFixed(2); phase = now; }
      for (const n in N) { q = at(N[n], [0, 0, 0]); const L = P[n] || (P[n] = []); L.push(q); if (L.length > 3) L.shift(); if (L.length === 3) { const [a, b, c] = L, V = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / dt, A = Math.hypot(c[0] - 2 * b[0] + a[0], c[1] - 2 * b[1] + a[1], c[2] - 2 * b[2] + a[2]) / dt / dt; if (V > S[n].v) S[n].v = V; if (A > S[n].a) { S[n].a = A; S[n].ta = T; S[n].k = D.act ? D.act.kind + D.act.t.toFixed(2) : phase; } } } }
    out.push(name + ' ' + JSON.stringify(seen) + ' ' + T.toFixed(2) + 's  ' + Object.entries(S).map(([n, s]) => `${n} ${s.v.toFixed(1)}m/s ${s.a.toFixed(0)}@${s.ta.toFixed(2)}(${s.k})`).join('  ')); };
  const put = (x, z, yaw, cx, cz, cy) => { if (D.on || D.act) driveQuit(); D.door = 0; deaconPut(cx, cz, cy); const p = carP(x, 0, z, new THREE.Vector3()); CAM.mode = 'walk'; H.view = 0; camera.position.set(p.x, groundHeight(p.x, p.z) + CAM.eye, p.z); CAM.yaw = cy + yaw; for (let i = 0; i < 40; i++) step(dt); };
  const places = [['street', 4.7, 96, Math.PI]].concat(typeof IOPLACES === 'undefined' ? [] : IOPLACES);
  for (const [n, cx, cz, cy] of places) for (const [m, x, z, yaw] of [['by the door', 1.6, -0.6, 1.2], ['in front', 1.7, 2.2, 0.3], ['other side', -1.6, 0.2, -1.4]]) { put(x, z, yaw, cx, cz, cy); film(n + ', ' + m + ' IN', () => driveEnter(), () => D.on && !D.act && D.run >= 1); film(n + ' OUT', () => driveOut(), () => !D.on && !D.act && IO.M.k <= 0); out.push('   door ' + D.door.toFixed(2) + ' Wade at ' + [H.p.x - D.p.x, H.p.y - D.p.y, H.p.z - D.p.z].map((q) => q.toFixed(2)) + ' on ' + D.on + ' tilt ' + (Math.abs(D.pp) + Math.abs(D.pr)).toFixed(2)); }
  driveQuit(); return out.join('\n');
})()

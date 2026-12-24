// With run_js.py: Wade's left hand while he smokes and drinks (08gc_handy.js), standing and walking. For every step of the sequence:
//   speed   fastest move of the hand against his chest (m/s; a calm hand stays below about 2.5)
//   jerk    biggest jump between two pictures beyond what its speed explains (cm at 30 a second; below about 4)
//   wrist   most bent (degrees between forearm and hand; a wrist reaches about 80)
//   lips    when the thing is at his mouth: how far the filter or the rim is from his lips (cm; below 1.5)
(() => {
  const out = [], dt = 1 / 30, K = FOLK.kinds.wade, stick = (y) => { CAM.stick.x = 0; CAM.stick.y = y; }, V = (i) => new THREE.Vector3(_fP[i * 3], _fP[i * 3 + 1], _fP[i * 3 + 2]); let bad = 0;
  const put = () => { handyEnd(); CAM.mode = 'walk'; HERO.view = 0; HERO.aimOn = false; CAM.yaw = 0; CAM.pitch = -0.08; stick(0); camera.position.set(1.2, groundHeight(1.2, 100) + CAM.eye, 100); for (let i = 0; i < 30; i++) { U.time.value += dt; updateCamera(dt); } };
  const run = (name, y, begin) => {
    put(); stick(y); for (let i = 0; i < 30; i++) { U.time.value += dt; updateCamera(dt); } begin(); const R = {}; let a = null, b = null, guard = 0;
    for (; HANDY.kind && guard < 1500; guard++) {
      const what = HANDY.seq[HANDY.i][0]; if (what === 'rest') HANDY.seq[HANDY.i][1] = 0.8; handyStep(dt); if (!HANDY.kind) break; U.time.value += dt; updateCamera(dt); HERO.body.yaw = HERO.yaw; heroPose(HERO.body, K, U.time.value); const now = HANDY.seq[HANDY.i][0], r = R[now] ||= { v: 0, j: 0, w: 0, l: null };
      const c = V(2), h = V(7).sub(c), f = V(7).sub(V(6)).normalize(), o = 63, down = new THREE.Vector3(-_fR[o + 1], -_fR[o + 4], -_fR[o + 7]); r.w = Math.max(r.w, Math.acos(clamp(f.dot(down), -1, 1)) * 57.3);
      if (a) { r.v = Math.max(r.v, h.distanceTo(a) / dt); if (b) r.j = Math.max(r.j, h.clone().addScaledVector(a, -2).add(b).length() * 100); } b = a; a = h;
      if (now === 'drag' || now === 'sip' || (now === 'take' && HANDY.k > 0.9)) { const L = LIPS(K), l = new THREE.Vector3(...fOn(K.J, 4, L[0] * (now === 'sip' ? 0 : 1), L[1], L[2])), g = now === 'sip' ? GRIP[HANDY.can ? 'can' : 'cup'] : GRIP.cig, u = K.h / 1.75, p = new THREE.Vector3(...fOn(K.J, 7, K.J[21] + g[0] * u, K.J[22] + g[1] * u, K.J[23] + g[2] * u));
        if (now === 'sip') { const up = new THREE.Vector3(_fR[o + 2], _fR[o + 5], _fR[o + 8]), hh = HANDY.can ? 0.119 : HANDY.item === 'cup' ? 0.097 : 0.092, rr = HANDY.can ? 0.026 : 0.0405, back = l.clone().sub(p).addScaledVector(up, -hh); back.addScaledVector(up, -back.dot(up)); p.addScaledVector(up, hh).addScaledVector(back.normalize(), rr); } r.l = Math.max(r.l ?? 0, p.distanceTo(l) * 100); }
    }
    out.push('-- ' + name + ' (' + (guard * dt).toFixed(0) + ' s)'); for (const k in R) { const r = R[k], no = r.v > 3 || r.j > 4 || r.w > 88 || r.l > 1.5; if (no) bad++; out.push(`${no ? '!!' : '  '} ${k.padEnd(9)} speed ${r.v.toFixed(1)}  jerk ${r.j.toFixed(1)}  wrist ${r.w.toFixed(0)}${r.l === null ? '' : '  lips ' + r.l.toFixed(1)}`); }
  };
  GAME.have.smokes = 20; run('cigarette, standing', 0, smokeKey); run('cigarette, walking', 0.8, smokeKey); for (const it of ['mug', 'cup', 'can']) run(it + ', standing', 0, () => drinkIt(it, 5, true, null)); run('cup, walking', 0.6, () => drinkIt('cup', 5, true, null));
  put(); out.push(bad + ' faults'); return out.join('\n');
})()

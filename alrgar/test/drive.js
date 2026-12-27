// With run_js.py: does the Deacon drive like two tons of 1967 sedan? Speeds in mph, distances in metres.
//   0-30, 0-60, top speed, stopping from 60, tightest circle, sideways grip, what the springs do, a wall, and a drive round the whole highway loop by a simple driver
(() => {
  const out = [], fps = 30, dt = 1 / fps, D = DRIVE, mph = 2.237, f = (q, n = 2) => (+q).toFixed(n);
  const keys = (o) => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) CAM.keys[k] = !!o[k]; }, sit = (x, z, yaw) => { if (D.on) driveQuit(); CAM.mode = 'walk'; HERO.view = 0; camera.position.set(x, groundHeight(x, z) + CAM.eye, z); CAM.yaw = yaw + Math.PI; updateCamera(dt); deaconPut(x, z, yaw); driveEnter(true); keys({}); };
  const tick = () => { U.time.value += dt; updateCamera(dt); if (!D.on) throw new Error('thrown out of the car'); };
  STATE.wet = 0; TRAFFIC.cars.forEach((c) => { c.act = false; });
  // ---- straight on, flat ground: Main Street and Highway 9 north are too bumpy for this, so the test makes its own endless flat road
  const real = { gh: 0 }; void real;
  const line = (name, sec, set, each) => { const p0 = D.p.clone(); let m = { pt: [9, -9], rl: [9, -9], y: [9, -9], slip: 0, v: 0 }; for (let i = 0; i < sec * fps; i++) { set(i * dt); tick(); each?.(i * dt); m.pt[0] = Math.min(m.pt[0], (D.pt - D.pp) * 57.3); m.pt[1] = Math.max(m.pt[1], (D.pt - D.pp) * 57.3); m.rl[0] = Math.min(m.rl[0], (D.rl - D.pr) * 57.3); m.rl[1] = Math.max(m.rl[1], (D.rl - D.pr) * 57.3); m.slip = Math.max(m.slip, Math.abs(D.slip)); m.v = Math.max(m.v, Math.abs(D.u)); } out.push(`${name.padEnd(16)} ${f(D.p.distanceTo(p0), 1)} m, max ${f(m.v * mph, 0)} mph, end ${f(D.u * mph, 0)} | nose ${f(m.pt[0], 1)}..${f(m.pt[1], 1)}° lean ${f(m.rl[0], 1)}..${f(m.rl[1], 1)}° slide ${f(m.slip, 1)} gear ${D.gear} rpm ${f(D.rpm, 0)} hit ${f(D.dmg)}`); return m; };
  const x0 = -1.8;
  sit(-1.75, -195, 0); let t30 = 0, t60 = 0; line('full throttle', 9, () => keys({ KeyW: 1 }), (t) => { if (!t30 && D.u * mph > 30) t30 = t; if (!t60 && D.u * mph > 60) t60 = t; }); out.push(`0-30 ${f(t30, 1)} s, 0-60 ${f(t60, 1)} s`);
  { const p = D.p.clone(), v = D.u; let n = 0; while (D.u > 0.1 && n++ < 400) { keys({ KeyS: 1 }); tick(); if (D.u < 0.4) break; } out.push(`brakes from ${f(v * mph, 0)} mph: ${f(D.p.distanceTo(p), 1)} m in ${f(n * dt, 1)} s, at ${f(D.p.x, 1)},${f(D.p.z, 1)}`); }
  sit(-1.75, 0, 0); line('stands', 2, () => keys({})); line('reverse', 3, () => keys({ KeyS: 1 })); line('and forward', 3, () => keys({ KeyW: 1 }));
  // ---- tightest circle: on the ball field or any big flat place
  const fl = [120, 190]; sit(-1.75, -160, 0); let x = [9e9, -9e9], z = [9e9, -9e9]; line('10 mph, left', 1.6, () => keys({ KeyA: 1, KeyW: D.u < 4.5 }), () => { x = [Math.min(x[0], D.p.x), Math.max(x[1], D.p.x)]; z = [Math.min(z[0], D.p.z), Math.max(z[1], D.p.z)]; }); out.push(`yaw rate ${f(D.r)} rad/s at ${f(D.u, 1)} m/s: circle ${f(2 * D.u / Math.max(0.01, D.r), 1)} m across`); void fl; void x0;
  // ---- a lap: a simple driver follows the traffic route round Highway 9 and Loop Road
  const R = TRAFFIC.routes?.[0] || null; out.push('routes ' + (TRAFFIC.routes ? TRAFFIC.routes.length : Object.keys(TRAFFIC).join(',')));
  return out.join('\n');
})()

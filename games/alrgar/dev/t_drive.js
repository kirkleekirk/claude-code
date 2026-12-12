// Driving test: an autopilot drives the player's car along every car road in both
// directions and records vertical jumps, stalls, water entry, collisions, off-road.
const { open, startGame } = require('./h.js');
const fs = require('fs');
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'reports/drive_orig.json';
  const { browser, page, errors } = await open(html);
  await startGame(page);
  const res = await page.evaluate(() => {
    const T = window.__alrgar, I = window.__int;
    const { ROADS, RIVER_HW } = I;
    const issues = [];
    let checks = 0;
    T.setTime(12);
    T.G.timeScale = 0; // freeze clock so night/police don't interfere
    T.G.heat = 0;
    const car = T.V.player;
    const proj = (pts, x, z) => { // closest point + arc length
      let best = 1e18, s = 0, bs = 0, bi = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        let t = ((x - ax) * dx + (z - az) * dz) / (L * L); t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (d < best) { best = d; bs = s + L * t; bi = i; }
        s += L;
      }
      return { d: best, s: bs, total: s, i: bi };
    };
    const at = (pts, s) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        if (s <= L || i === pts.length - 2) { const t = Math.max(0, Math.min(1, s / L)); return [ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(bx - ax, bz - az)]; }
        s -= L;
      }
    };
    const runs = [];
    for (const [name, w, kind, pts0] of ROADS) {
      if (kind === 'trail') continue;
      for (const dir of [1, -1]) {
        const pts = dir > 0 ? pts0 : [...pts0].reverse();
        const total = proj(pts, pts[pts.length - 1][0], pts[pts.length - 1][1]).total;
        const lane = Math.min(w / 4, 2.6);
        const [sx, sz, sh] = at(pts, 2);
        // right lane: right of heading (sin h, cos h) is (-cos h, sin h) in this world (x east, z south)
        const rx = -Math.cos(sh), rz = Math.sin(sh);
        car.x = sx + rx * lane; car.z = sz + rz * lane; car.h = sh; car.vx = car.vz = 0; car.speed = 0; car.hp = car.maxHp; car.wrecked = false;
        car.y = I.groundY(car.x, car.z); car.sync(0);
        T.G.inCar = true; T.V.active = car;
        T.I.joy.active = true;
        let t = 0, lastY = car.y, maxJump = 0, jumpAt = null, stallT = 0, water = null, off = 0, offAt = null, hits = 0, done = false, maxPitch = 0, pitchAt = null, teleported = false;
        const dt = 1 / 30;
        while (t < 90) {
          const p = proj(pts, car.x, car.z);
          if (p.s > total - 10) { done = true; break; }
          const la = at(pts, p.s + 9 + Math.abs(car.speed || 0) * 0.35);
          // target offset right lane
          const tx = la[0] - Math.cos(la[2]) * lane, tz = la[1] + Math.sin(la[2]) * lane;
          const want = Math.atan2(tx - car.x, tz - car.z);
          let err = want - car.h; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
          const steer = Math.max(-1, Math.min(1, -err * 2.2));
          const sp = Math.abs(car.speed || Math.hypot(car.vx, car.vz));
          const thr = sp > 16 ? 0.2 : 0.85;
          const px = car.x, pz = car.z;
          const li = car.lastImpact;
          car.update(dt, { throttle: thr, steer: -steer, handbrake: false, boost: false });
          car.sync(dt);
          if (car.lastImpact !== li) {
            let nb = null, nd = 1e9;
            for (const b of I.W.boxes) { const d = Math.hypot(Math.max(b.x0 - car.x, 0, car.x - b.x1), Math.max(b.z0 - car.z, 0, car.z - b.z1)); if (d < nd) { nd = d; nb = b; } }
            issues.push({ cat: 'drive-crash', msg: `${name} (${dir}) crashed into ${nb && nb.thin ? 'lamp post' : nb && nb.ref ? (nb.ref.key || 'box') : 'box'} (d=${nd.toFixed(1)})`, x: car.x, z: car.z });
          }
          t += dt;
          checks++;
          if (Math.hypot(car.x - px, car.z - pz) > 25) { teleported = true; break; } // highway loop
          const dy = Math.abs(car.y - lastY); lastY = car.y;
          if (dy > maxJump) { maxJump = dy; jumpAt = [car.x, car.z]; }
          if (Math.abs(car.pitch) > maxPitch) { maxPitch = Math.abs(car.pitch); pitchAt = [car.x, car.z]; }
          if (sp < 1) stallT += dt; else stallT = 0;
          if (stallT > 4) break;
          if (!water && I.riverDist(car.x, car.z) < RIVER_HW - 1 && I.bridgeDeck(car.x, car.z) === null) water = [car.x, car.z];
          if (car.lastImpact && performance.now() - car.lastImpact < 40) hits++;
          const rd = I.roadDist(car.x, car.z);
          if (rd > 2.5) { off++; offAt = offAt || [car.x, car.z]; }
          if (!isFinite(car.x) || !isFinite(car.z) || !isFinite(car.y)) { issues.push({ cat: 'drive-nan', msg: name, x: px, z: pz }); break; }
        }
        const dbg = { menu: T.G.menu, inCar: T.G.inCar, active: T.V.active === car, wrecked: car.wrecked, hp: car.hp, mode: T.G.mode, plInCar: T.PL.inCar, heatState: T.G.heatState, stunned: T.G.stunned };
        const r = { dbg, name, dir, done, t: +t.toFixed(1), maxJump: +maxJump.toFixed(2), jumpAt, stall: stallT > 4, water, off, offAt, maxPitch: +maxPitch.toFixed(2), pitchAt, teleported, end: [+car.x.toFixed(1), +car.z.toFixed(1)] };
        runs.push(r);
        if (maxJump > 0.35) issues.push({ cat: 'drive-y-jump', msg: `${name} (${dir}) car y jumps ${maxJump.toFixed(2)}m in one frame`, x: jumpAt[0], z: jumpAt[1] });
        if (maxPitch > 0.3) issues.push({ cat: 'drive-pitch', msg: `${name} (${dir}) pitch ${maxPitch.toFixed(2)}rad`, x: pitchAt[0], z: pitchAt[1] });
        if (stallT > 4) issues.push({ cat: 'drive-stuck', msg: `${name} (${dir}) car stuck`, x: car.x, z: car.z });
        if (water) issues.push({ cat: 'drive-water', msg: `${name} (${dir}) car entered river`, x: water[0], z: water[1] });
        if (off > 15) issues.push({ cat: 'drive-offroad', msg: `${name} (${dir}) autopilot left road ${off} frames`, x: offAt[0], z: offAt[1] });
        if (!done && !teleported && stallT <= 4) issues.push({ cat: 'drive-timeout', msg: `${name} (${dir}) did not finish`, x: car.x, z: car.z });
      }
    }
    T.I.joy.active = false;
    return { checks, issues, runs };
  });
  res.errors = errors;
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log('checks', res.checks, 'issues', res.issues.length, 'errors', errors.length);
  for (const i of res.issues) console.log(i.cat, '|', i.msg, '@', i.x.toFixed ? i.x.toFixed(1) : i.x, i.z.toFixed ? i.z.toFixed(1) : i.z);
  for (const e of errors.slice(0, 5)) console.log('ERR', e.slice(0, 300));
  await browser.close();
})();

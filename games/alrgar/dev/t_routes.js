// Exhaustive NPC route check: for every NPC and every pair of places it can go, plan the walk and
// test each leg against building colliders.
const { open, startGame } = require('./h.js');
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  await startGame(page);
  const r = await page.evaluate(() => {
    const T = window.__alrgar, I = window.__int, W = I.W;
    const blocked = (x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0;
      for (const bx of W.boxes) {
        if (bx.h < 1.2) continue;
        const ax0 = bx.x0 + 0.45, ax1 = bx.x1 - 0.45, az0 = bx.z0 + 0.45, az1 = bx.z1 - 0.45;
        if (ax0 >= ax1 || az0 >= az1) continue;
        let t0 = 0, t1 = 1;
        if (Math.abs(dx) < 1e-9) { if (x0 <= ax0 || x0 >= ax1) continue; }
        else { let ta = (ax0 - x0) / dx, tb = (ax1 - x0) / dx; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 >= t1) continue; }
        if (Math.abs(dz) < 1e-9) { if (z0 <= az0 || z0 >= az1) continue; }
        else { let ta = (az0 - z0) / dz, tb = (az1 - z0) / dz; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 >= t1) continue; }
        return bx;
      }
      return null;
    };
    const out = { legs: 0, routes: 0, bad: [], water: [] };
    const NPCs = T.NP.list;
    const spots = Object.keys(I.OUTDOOR || {});
    for (const c of NPCs) {
      const places = new Set();
      for (const s of (c.def && c.def.sched) || c.sched || []) places.add(s[1]);
      if (c.def && c.def.home) places.add(c.def.home);
      if (c.def && c.def.work) places.add(c.def.work);
      if (c.home) places.add(c.home);
      if (c.work) places.add(c.work);
      for (const s of spots) places.add(s);
      const list = [...places].filter((p) => I.locDoor(p));
      for (const A of list) for (const B of list) {
        if (A === B) continue;
        for (let rep = 0; rep < (spots.includes(A) || spots.includes(B) ? 3 : 1); rep++) {
          const d0 = I.locDoor(A);
          c.loc = A; c.dest = null; c.path = null;
          c.state = d0.outdoor ? 'idle' : 'inside';
          c.x = d0.x; c.z = d0.z;
          I.startTravel(c, B);
          if (!c.path) continue;
          out.routes++;
          if (c.state === 'drive') { c.setVisible(false); continue; }
          let px = c.x, pz = c.z;
          for (const [qx, qz] of c.path) {
            out.legs++;
            const bx = blocked(px, pz, qx, qz);
            if (bx) out.bad.push([c.id, A, B, +px.toFixed(1), +pz.toFixed(1), +qx.toFixed(1), +qz.toFixed(1), [bx.x0, bx.z0, bx.x1, bx.z1].map((v) => +v.toFixed(1)).join(',')]);
            for (let k = 1; k <= 8; k++) {
              const sx = px + (qx - px) * k / 8, sz = pz + (qz - pz) * k / 8;
              if (I.riverDist(sx, sz) < I.RIVER_HW - 1.5 && I.bridgeDeck(sx, sz) === null) { out.water.push([c.id, A, B, +sx.toFixed(1), +sz.toFixed(1)]); break; }
            }
            px = qx; pz = qz;
          }
          c.setVisible(false);
        }
      }
    }
    const uniq = (arr, f) => { const m = new Map(); for (const a of arr) { const k = f(a); m.set(k, (m.get(k) || [a, 0])); m.get(k)[1]++; } return [...m.values()].map(([a, n]) => [...a, 'x' + n]); };
    out.bad = uniq(out.bad, (a) => a.slice(0, 3).join('|')).slice(0, 60);
    out.badN = out.bad.length;
    out.water = uniq(out.water, (a) => a.slice(0, 3).join('|')).slice(0, 30);
    return out;
  });
  console.log(JSON.stringify(r, null, 0).replace(/\],\[/g, '],\n['));
  console.log('errors', errors);
  await browser.close();
})();

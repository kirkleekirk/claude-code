// Long simulation: traffic, NPCs, police over many game hours. Records agents inside
// colliders, in the river, off-road (traffic), NaN, and stuck traffic.
const { open, startGame } = require('./h.js');
const fs = require('fs');
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'reports/sim_orig.json';
  const hours = +(process.argv[4] || 30);
  const { browser, page, errors } = await open(html);
  await startGame(page);
  await page.evaluate(() => { const T = window.__alrgar; T.exitCar(); T.teleport(0, -30); T.G.invuln = 1e9; });
  const agg = { checks: 0, cats: {}, samples: {}, ms: [] };
  for (let h = 0; h < hours; h++) {
    const r = await page.evaluate(() => {
      const T = window.__alrgar, I = window.__int, G = T.G;
      const solid = I.W.boxes.filter((b) => !b.thin && b.h > 1.5);
      const inBox = (x, z, m) => solid.find((b) => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m);
      const out = { checks: 0, hits: [] };
      const hit = (cat, x, z, who) => out.hits.push([cat, +x.toFixed(1), +z.toFixed(1), who]);
      // move the player around town so different areas are active
      const spots = [[0, -30], [-120, -60], [120, -40], [-60, 60], [250, 10], [-200, -130], [60, -150], [-340, 140], [300, 220]];
      const sp = spots[Math.floor(Math.random() * spots.length)];
      G.hp = 100; G.heat = 0; G.invuln = 1e9;
      T.teleport(sp[0], sp[1]);
      const t0 = performance.now();
      const frames = 60 * 30; // one game hour at 30fps steps of 1/30s with timeScale boosted
      const ts = G.timeScale; G.timeScale = 60 / 60 * 2; // 2 game-min per real sec → 1 h per 30 s
      for (let f = 0; f < frames; f++) {
        G.hp = 100; G.invuln = 1e9; if (G.menu) { I.UI.returnTo = null; T.closePanel(); }
        T.step(1 / 30, 1);
        if (f % 6) continue;
        for (const c of T.V.cars) {
          if (c === T.V.player) continue;
          out.checks += 3;
          if (!isFinite(c.x) || !isFinite(c.z)) { hit('car-nan', 0, 0, c.def && c.def.name); continue; }
          if (I.riverDist(c.x, c.z) < I.RIVER_HW - 1 && I.bridgeDeck(c.x, c.z) === null) hit('car-in-river', c.x, c.z, c.def.name);
          if (inBox(c.x, c.z, 0.3)) hit('car-in-building', c.x, c.z, c.def.name);
          const rd = I.roadDist(c.x, c.z);
          if (c.ai && !c.chasing && rd > 3 && !c.pulledOver) hit('traffic-offroad', c.x, c.z, c.def.name);
          c.__st = (c.__st || 0); if (Math.hypot(c.vx || 0, c.vz || 0) < 0.3 && c.ai) c.__st++; else c.__st = 0;
          if (c.__st === 150) hit('traffic-stuck', c.x, c.z, c.def.name);
        }
        for (const n of T.NP.list) {
          if (!n.root.visible) continue;
          out.checks += 2;
          if (!isFinite(n.x) || !isFinite(n.z)) { hit('npc-nan', 0, 0, n.id); continue; }
          if (n.state === 'walk' && inBox(n.x, n.z, 0.4)) hit('npc-walk-through-building', n.x, n.z, n.id);
          if (I.riverDist(n.x, n.z) < I.RIVER_HW - 2 && I.bridgeDeck(n.x, n.z) === null) hit('npc-in-river', n.x, n.z, n.id);
          if (Math.abs((n.y ?? n.root.position.y) - I.groundY(n.x, n.z)) > 1.2) hit('npc-float', n.x, n.z, n.id);
        }
        for (const u of T.PO.units) {
          const x = u.px ?? u.x, z = u.pz ?? u.z;
          if (x === undefined) continue;
          out.checks++;
          if (!isFinite(x) || !isFinite(z)) hit('cop-nan', 0, 0, u.id);
        }
      }
      G.timeScale = ts;
      out.ms = (performance.now() - t0) / frames;
      out.time = G.time; out.day = G.day;
      return out;
    });
    agg.checks += r.checks; agg.ms.push(+r.ms.toFixed(2));
    for (const [cat, x, z, who] of r.hits) {
      agg.cats[cat] = (agg.cats[cat] || 0) + 1;
      const k = cat + '@' + Math.round(x / 10) * 10 + ',' + Math.round(z / 10) * 10;
      if (!agg.samples[k]) agg.samples[k] = { cat, x, z, who, n: 0 };
      agg.samples[k].n++;
    }
    process.stdout.write(`h${h} day${r.day} ${(r.time / 60).toFixed(1)}h ms/frame ${r.ms.toFixed(1)} hits ${r.hits.length}\n`);
  }
  agg.errors = errors;
  fs.writeFileSync(out, JSON.stringify(agg, null, 1));
  console.log('checks', agg.checks, 'cats', JSON.stringify(agg.cats), 'errors', errors.length);
  const top = Object.values(agg.samples).sort((a, b) => b.n - a.n).slice(0, 40);
  for (const s of top) console.log(s.cat, s.x, s.z, s.who, 'x' + s.n);
  for (const e of [...new Set(errors)].slice(0, 8)) console.log('ERR', e.slice(0, 300));
  await browser.close();
})();

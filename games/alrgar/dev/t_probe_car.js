// Track traffic cars that leave the road near the Maplewood bridge east end.
const { open, startGame } = require('./h.js');
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  await startGame(page);
  await page.evaluate(() => { const T = window.__alrgar; T.exitCar(); T.teleport(-120, 60); T.G.invuln = 1e9; });
  const res = await page.evaluate(async () => {
    const T = window.__alrgar, I = window.__int, G = T.G;
    const hist = new Map(), found = [];
    G.timeScale = 2;
    for (let f = 0; f < 30 * 60 * 6; f++) {
      G.hp = 100; G.invuln = 1e9; G.heat = 0; if (G.menu) { I.UI.returnTo = null; T.closePanel(); }
      if (f % (30 * 60) === 0) T.teleport(-120 + Math.random() * 20, 60);
      T.step(1 / 30, 1);
      for (const c of T.V.cars) {
        if (c === T.V.player) continue;
        let h = hist.get(c); if (!h) { h = []; hist.set(c, h); }
        h.push([+c.x.toFixed(1), +c.z.toFixed(1), +(c.speed || Math.hypot(c.vx || 0, c.vz || 0)).toFixed(1), +c.h.toFixed(2), c.driver, c.pi, c.path ? c.path.length : -1]);
        if (h.length > 120) h.shift();
        const rd = I.roadDist(c.x, c.z);
        if (rd > 4 && I.riverDist(c.x, c.z) < 16 && !c.__rep) {
          c.__rep = true;
          const N = I.W.graph.nodes;
          found.push({ f, name: c.def.name, driver: c.driver, ai: c.ai, rd: +rd.toFixed(1), path: c.path ? c.path.map((i) => [N[i].x, N[i].z]) : null, pi: c.pi, hist: h.filter((_, i) => i % 6 === 0) });
        }
      }
      if (found.length >= 3) break;
    }
    return found;
  });
  console.log(JSON.stringify(res, null, 0).replace(/\{"f"/g, '\n{"f"'));
  console.log('errors', errors);
  await browser.close();
})();

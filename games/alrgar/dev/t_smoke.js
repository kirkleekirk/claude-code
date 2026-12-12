// Smoke test: boot, new game, step, screenshot the start (bridge approach).
const { open, startGame } = require('./h.js');
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'shots/smoke';
  require('fs').mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const { browser, page, errors } = await open(html);
  console.log('boot ms', Date.now() - t0);
  await startGame(page);
  const info = await page.evaluate(() => {
    const T = window.__alrgar;
    T.step(1 / 30, 10);
    T.render();
    return { mode: T.G.mode, menu: T.G.menu, inCar: T.G.inCar, pos: T.G.playerPos, time: T.G.time };
  });
  console.log(JSON.stringify(info));
  await page.screenshot({ path: out + '/00_start.png' });
  // drive east across the bridge holding W
  for (let i = 0; i < 12; i++) {
    const r = await page.evaluate(() => {
      const T = window.__alrgar;
      T.I.keys.KeyW = true;
      T.step(1 / 30, 15);
      T.render();
      const c = T.V.player;
      return { x: +c.x.toFixed(1), z: +c.z.toFixed(1), y: +(c.y || 0).toFixed(2), spd: +(c.speed || 0).toFixed(1), h: +c.h.toFixed(2) };
    });
    console.log(i, JSON.stringify(r));
    await page.screenshot({ path: `${out}/drive_${String(i).padStart(2, '0')}.png` });
  }
  console.log('errors', errors.length, errors.slice(0, 10));
  await browser.close();
})();

const { open, startGame } = require('./h.js');
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  await startGame(page);
  const r = await page.evaluate(() => {
    const T = window.__alrgar, I = window.__int, G = T.G;
    T.setTime(22.2);
    const out = [];
    for (let k = 0; k < 6; k++) {
      I.Q.radioT = 0;
      for (let i = 0; i < 3; i++) T.step(1 / 30, 1);
      out.push(document.getElementById('toasts').innerText.split('\n').filter((l) => l.includes('📻')).slice(-1)[0]);
    }
    G.flags.kayleighWoke = true; G.stats.banished = 5; G.flags.ending = 'free';
    for (let k = 0; k < 4; k++) out.push(I.radioLine());
    return { inCar: G.inCar, active: !!T.V.active, out };
  });
  console.log(JSON.stringify(r, null, 1), 'errors', errors);
  await browser.close();
})();

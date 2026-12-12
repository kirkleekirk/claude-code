// Follow one NPC through a time window and log state changes + any time it is inside a solid box.
const { open, startGame } = require('./h.js');
(async () => {
  const [html, id, t0, t1, spotS] = process.argv.slice(2);
  const { browser, page, errors } = await open(html);
  await startGame(page);
  const r = await page.evaluate(([id, t0, t1, spotS]) => {
    const T = window.__alrgar, I = window.__int, G = T.G, W = I.W;
    const c = T.NP.byId ? T.NP.byId[id] : T.NP.list.find((n) => n.id === id);
    const spot = JSON.parse(spotS);
    G.invuln = 1e9;
    T.teleport(spot[0], spot[1]);
    T.setTime(+t0);
    const log = [];
    let last = '';
    const ts = G.timeScale; G.timeScale = 2;
    const inBox = (x, z) => W.boxes.find((b) => b.h >= 1.2 && x > b.x0 + 0.4 && x < b.x1 - 0.4 && z > b.z0 + 0.4 && z < b.z1 - 0.4);
    let f = 0;
    while (G.time / 60 < +t1 || (+t1 < +t0 && G.time / 60 > +t0 - 1)) {
      G.hp = 100;
      if (G.menu) { I.UI.returnTo = null; T.closePanel(); }
      T.step(1 / 30, 1);
      f++;
      const st = `${c.state}|${c.loc}|${c.dest}|${c.forceLoc || ''}|${c.root.visible}`;
      const b = inBox(c.x, c.z);
      if (st !== last || (b && c.state === 'walk' && f % 15 === 0)) {
        log.push([(G.time / 60).toFixed(2), st, +c.x.toFixed(1), +c.z.toFixed(1), b ? 'INBOX' : '', c.path ? c.path.length + '@' + c.pi : '']);
        last = st;
      }
      if (f > 30 * 60 * 6) break;
    }
    G.timeScale = ts;
    return log.slice(0, 80);
  }, [id, t0, t1, spotS || '[-150,-60]']);
  for (const l of r) console.log(JSON.stringify(l));
  console.log('errors', errors);
  await browser.close();
})();

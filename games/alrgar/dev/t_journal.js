const { open, startGame } = require('./h.js');
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  await startGame(page);
  const r = await page.evaluate(() => {
    const T = window.__alrgar, I = window.__int, G = T.G;
    const out = {};
    I.openJournal('bestiary');
    const txt0 = document.body.innerText;
    out.before = txt0.slice(txt0.indexOf('Field sightings'), txt0.indexOf('Field sightings') + 420);
    out.annieNoteHidden = !txt0.includes('Ike calls her Annie');
    T.closePanel();
    // photograph a squatch in front of the camera
    T.setTime(19.5);
    const p = T.PA; const pl = I.PL;
    T.step(1 / 30, 1); T.render && T.render();
    const cam = T.camera; const fx = -Math.sin(cam.rotation.y), fz = -Math.cos(cam.rotation.y);
    const d = new (cam.position.constructor)(); cam.getWorldDirection(d); const l = Math.hypot(d.x, d.z) || 1;
    const sx = cam.position.x + d.x / l * 9, sz = cam.position.z + d.z / l * 9;
    const e = I.spawnEnt('squatch', sx, sz); e.passiveT = 99;
    T.render && T.render();
    const toasts = [];
    I.on('toast', (t) => toasts.push(t.t || t));
    const ph = (T.render && T.render(), I.capturePhoto(I.renderer, T.camera));
    out.photo = ph && { title: ph.title, q: ph.q, key: ph.key };
    out.toasts = toasts;
    out.seen = G.bestiary;
    I.openJournal('bestiary');
    const txt = document.body.innerText;
    out.after = txt.slice(txt.indexOf('Field sightings'), txt.indexOf('Field sightings') + 420);
    T.closePanel();
    return out;
  });
  console.log(JSON.stringify(r, null, 1), 'errors', errors);
  await browser.close();
})();

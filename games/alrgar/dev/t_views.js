// Visual survey: fixed camera views of landmarks, daylight, no fog, no HUD.
const { open } = require('./h.js');
const fs = require('fs');
const VIEWS = {
  bridge_sw: [-215, 22, 90, -180, 0, 44],
  bridge_road: [-262, 2.2, 31.5, -180, 1, 45],
  bridge_east: [-128, 3, 49, -190, 0, 43],
  bridge_under: [-170, 1, 75, -178, 0, 45],
  trestle: [-395, 18, -80, -395, 0, -124],
  dam_mill: [-20, 22, 185, -50, 0, 145],
  motel: [-65, 18, 110, -65, 2, 75],
  downtown: [-200, 8, -65, -40, 2, -65],
  sheriff: [-120, 14, -45, -100, 2, -85],
  church: [60, 22, -110, 60, 3, -158],
  depot: [-240, 16, -100, -215, 2, -140],
  boxcars: [-262, 10, -130, -262, 1, -160],
  dusty: [-150, 18, -20, -198, 1, -42],
  hs: [252, 25, 75, 265, 2, 0],
  hs_field: [330, 18, 10, 300, 0, -22],
  elem: [320, 22, -50, 320, 2, -96],
  farm: [350, 20, 140, 350, 2, 92],
  tower: [215, 12, -75, 240, 10, -98],
  camp: [-343, 30, 200, -343, 0, 141],
  lookout: [440, 40, 60, 478, 30, 14],
  hollow: [286, 40, -200, 286, 5, -262],
  marsh: [296, 25, 320, 280, 0, 260],
  gas: [-90, 12, 10, -120, 2, 28],
  ave_river: [30, 10, 75, 30, 0, 40],
  hwy_east: [360, 15, 20, 385, 3, -20],
  hwy_west_start: [-400, 6, 40, -370, 2, 20],
  aerial_town: [0, 160, 120, 0, 0, -40],
  aerial_west: [-250, 160, 140, -250, 0, -20],
};
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'shots/views_orig';
  const only = process.argv[4] ? process.argv[4].split(',') : null;
  fs.mkdirSync(out, { recursive: true });
  const { browser, page, errors } = await open(html, { w: 960, h: 600 });
  await page.addStyleTag({ content: '#title,#loading,#hud,#help,#toasts{display:none!important}' });
  await page.evaluate(() => {
    const T = window.__alrgar;
    T.setTime(12);
    T.G.weather = 'clear';
  });
  for (const [name, v] of Object.entries(VIEWS)) {
    if (only && !only.includes(name)) continue;
    await page.evaluate((v) => {
      const T = window.__alrgar, I = window.__int;
      const c = T.camera;
      c.position.set(v[0], Math.max(v[1], I.groundY(v[0], v[2]) + 1.5), v[2]);
      c.lookAt(v[3], v[4], v[5]);
      c.updateMatrixWorld();
      T.scene.fog.near = 400; T.scene.fog.far = 3000;
      for (const m of I.W.cullables) m.visible = true;
      T.render();
    }, v);
    await page.screenshot({ path: `${out}/${name}.png` });
  }
  console.log('errors', errors);
  await browser.close();
})();

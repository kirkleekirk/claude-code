// Verification harness (dev only — the game itself has no dependencies).
// Needs Node + Playwright with Chromium. Every command loads index.html from
// file:// with ?manual=1 so the simulation advances only when stepped.
//
//   node tools/check.js shot  "<query>" out/prefix  10,60,120     screenshots after N ticks
//   node tools/check.js seq   "<query>" out.png start count every "x,y,w,h" cols [scale]
//   node tools/check.js perf  "<query>"                            avg update/render ms
//   node tools/check.js sfx                                        offline level check of every SFX
//   node tools/check.js test                                       in-game self-tests (RR.SelfTest)
//
// Console errors, warnings and page errors are always printed; exit code 1 if any.
const path = require('path');
const { chromium } = require('playwright');
const ROOT = 'file://' + path.resolve(__dirname, '..', 'index.html');

async function open(query, w = 1920, h = 1080) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await page.goto(ROOT + '?manual=1&' + (query || ''));
  await page.waitForTimeout(200);
  return { browser, page, errs };
}

const CMD = {
  async shot([query, out, steps]) {
    const o = await open(query);
    let done = 0;
    for (const s of (steps || '1').split(',')) {
      await o.page.evaluate(n => RR.App.step(n), Math.max(0, +s - done)); done = +s;
      await o.page.screenshot({ path: `${out}_${s}.png` });
      console.log('shot', `${out}_${s}.png`);
    }
    return o;
  },
  async seq([query, out, start, count, every, crop, cols, scale]) {
    const o = await open(query);
    const info = await o.page.evaluate(([start, count, every, crop, cols, scale]) => {
      const [cx, cy, cw, ch] = crop.split(',').map(Number);
      const sc = +scale || 0.5, n = +count, C = +cols, rows = Math.ceil(n / C);
      const sheet = document.createElement('canvas'); sheet.width = C * cw * sc; sheet.height = rows * ch * sc;
      const g = sheet.getContext('2d'); g.fillStyle = '#333'; g.fillRect(0, 0, sheet.width, sheet.height);
      RR.App.step(+start);
      const R = RR.Render, k = R.canvas.width / 1920;
      for (let i = 0; i < n; i++) {
        if (i) RR.App.step(+every);
        const x = (i % C) * cw * sc, y = Math.floor(i / C) * ch * sc;
        g.drawImage(R.canvas, cx * k, cy * k, cw * k, ch * k, x, y, cw * sc, ch * sc);
        g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText('t' + (+start + i * every), x + 6, y + 18);
      }
      document.body.innerHTML = ''; document.body.appendChild(sheet);
      sheet.style.cssText = 'position:absolute;left:0;top:0';
      return { w: sheet.width, h: sheet.height };
    }, [start, count, every, crop, cols, scale]);
    await o.page.setViewportSize({ width: Math.min(4000, info.w), height: Math.min(4000, info.h) });
    await o.page.screenshot({ path: out });
    console.log('sheet', out);
    return o;
  },
  async perf([query]) {
    const o = await open(query);
    const r = await o.page.evaluate(() => {
      RR.App.step(60);
      const N = 60; let upd = 0, ren = 0;
      for (let i = 0; i < N; i++) {
        const t0 = performance.now(); RR.Input.poll(); RR.Scenes.update(); RR.Input.endFrame();
        const t1 = performance.now(); RR.Scenes.render(0.5); RR.Render.ctx.getImageData(0, 0, 1, 1);
        upd += t1 - t0; ren += performance.now() - t1;
      }
      return { updateMs: +(upd / N).toFixed(2), renderMs: +(ren / N).toFixed(2), dpr: RR.Render.dpr };
    });
    console.log(JSON.stringify(r));
    return o;
  },
  async sfx() {
    const o = await open('');
    const r = await o.page.evaluate(async () => {
      const out = [];
      for (const n of Object.keys(RR.Audio.SFX)) out.push([n, await RR.Audio.analyze(n, 1)]);
      return out;
    });
    for (const [n, a] of r) console.log(n.padEnd(12), 'peak', a.peak, 'rms', a.rms, 'dur', a.dur, a.peak > 0.99 ? 'CLIPS' : a.peak < 0.02 ? 'TOO QUIET' : '');
    return o;
  },
  async test() {
    const o = await open('');
    const r = await o.page.evaluate(() => RR.SelfTest.run());
    for (const t of r.results) console.log(t.ok ? 'PASS' : 'FAIL', t.name, t.msg || '');
    console.log(`${r.passed}/${r.results.length} passed`);
    if (r.passed !== r.results.length) o.errs.push('self-tests failed');
    return o;
  },
};

(async () => {
  const [cmd, ...args] = process.argv.slice(2);
  if (!CMD[cmd]) { console.log('commands:', Object.keys(CMD).join(', ')); process.exit(2); }
  const o = await CMD[cmd](args);
  console.log(o.errs.join('\n') || 'no errors');
  await o.browser.close();
  process.exit(o.errs.length ? 1 : 0);
})();

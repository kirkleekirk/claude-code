// Verification harness (dev only — the game itself has no dependencies).
// Needs Node + Playwright with Chromium. Every command loads index.html from
// file:// with ?manual=1 so the simulation advances only when stepped.
//
//   node tools/check.js shot  "<query>" out/prefix  10,60,120     screenshots after N ticks
//   node tools/check.js seq   "<query>" out.png start count every "x,y,w,h" cols [scale]
//   node tools/check.js perf  "<query>"                            avg update/render ms
//   node tools/check.js sfx                                        offline level check of every SFX
//   node tools/check.js clips "k_light*,k_heavy_broad" out.png [gear] [cols] [scale]
//                                                                  rows = clips, columns = evenly
//                                                                  spaced frames (hit frames red)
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
  page.on('console', m => {
    // the perf probe's own getImageData flush triggers a Chromium readback hint: not a game issue
    if (m.type() === 'warning' && /willReadFrequently/.test(m.text())) return;
    if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text());
  });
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
  async clips([list, out, gear, cols, scale]) {
    const o = await open('scene=lab');
    const info = await o.page.evaluate(([list, gear, cols, scale]) => {
      const all = Object.keys(RR.Anim.clips).sort();
      const names = list.split(',').flatMap(n => n.endsWith('*') ? all.filter(k => k.startsWith(n.slice(0, -1))) : [n]);
      const lo = RR.LabScene.GEAR_PRESETS[+gear || 0];
      const C = +cols || 8, sc = +scale || 0.4, cw = 300, ch = 390, lw = 120;
      const cv = document.createElement('canvas'); cv.width = lw + C * cw * sc; cv.height = names.length * ch * sc;
      const g = cv.getContext('2d'); g.fillStyle = '#efe3cb'; g.fillRect(0, 0, cv.width, cv.height);
      const DL = RR.Pen.List(200);
      const make = n => n.startsWith('k_') ? RR.KnightArt.puppet(lo) : RR.EnemyArt.puppet({ g: 'grunt' }[n[0]] || 'grunt');
      names.forEach((name, row) => {
        const clip = RR.Anim.clips[name]; if (!clip) return;
        const len = clip.len, hits = (clip.src.ev || []).filter(e => e[1] === 'hit').map(e => e[0]);
        const y0 = row * ch * sc;
        g.fillStyle = row % 2 ? '#e6d8bd' : '#efe3cb'; g.fillRect(0, y0, cv.width, ch * sc);
        g.fillStyle = '#2a1d1a'; g.font = 'bold 14px sans-serif'; g.fillText(name.replace(/^k_/, ''), 4, y0 + 18);
        g.font = '12px sans-serif'; g.fillText(len + 'f' + (clip.loop ? ' loop' : ''), 4, y0 + 34);
        for (let i = 0; i < C; i++) {
          const t = Math.round(i * (clip.loop ? len - len / C : len) / (C - 1 || 1));
          const pup = make(name); pup.play(name, { blend: 0 });
          let root = 0;
          for (let f = 0; f < t; f++) { pup.update(1, { vx: 0, grounded: true }); root += pup.rootDX; pup.evaluate(0); pup.solve(0, 0, 1, 1); pup.stepSoft(); }
          pup.evaluate(0);
          const x0 = lw + i * cw * sc;
          g.save(); g.beginPath(); g.rect(x0, y0, cw * sc, ch * sc); g.clip();
          g.fillStyle = 'rgba(120,90,60,0.18)'; g.fillRect(x0, y0 + (ch - 36) * sc, cw * sc, 36 * sc);
          pup.solve(x0 + (96 + root) * sc, y0 + (ch - 36) * sc, 1, sc);
          DL.reset(); pup.draw(DL, {}); DL.render(g, {});
          const hot = hits.some(h => t >= h && t <= h + 3);
          g.fillStyle = hot ? '#d0182f' : '#6b5a4a'; g.font = (hot ? 'bold ' : '') + '12px sans-serif'; g.fillText('f' + t, x0 + 4, y0 + 14);
          g.restore();
          g.strokeStyle = 'rgba(0,0,0,0.12)'; g.strokeRect(x0 + 0.5, y0 + 0.5, cw * sc - 1, ch * sc - 1);
        }
      });
      document.body.innerHTML = ''; document.body.appendChild(cv); cv.style.cssText = 'position:absolute;left:0;top:0';
      return { w: cv.width, h: cv.height };
    }, [list, gear, cols, scale]);
    await o.page.setViewportSize({ width: Math.ceil(info.w), height: Math.ceil(info.h) });
    await o.page.screenshot({ path: out });
    console.log('clips sheet', out, info.w + 'x' + info.h);
    return o;
  },
  /* every gear preset side by side: lineup out.png [clip base] [frame] [scale] [presets "0,2,5"] [cols] */
  async lineup([out, base, frame, scale, which, cols]) {
    const o = await open('scene=lab');
    const info = await o.page.evaluate(([base, frame, scale, which, cols]) => {
      const KA = RR.KnightArt, P = RR.LabScene.GEAR_PRESETS;
      const ids = which ? which.split(',').map(Number) : P.map((_, i) => i);
      const sc = +scale || 1, cw = 230 * sc, ch = 330 * sc, C = +cols || ids.length, rows = Math.ceil(ids.length / C);
      const cv = document.createElement('canvas'); cv.width = C * cw; cv.height = ch * rows;
      const g = cv.getContext('2d');
      g.fillStyle = '#b9ab8a'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = '#9c8c6a'; for (let r = 0; r < rows; r++) g.fillRect(0, (r + 1) * ch - 46 * sc, cv.width, 46 * sc);
      const DL = RR.Pen.List(200);
      ids.forEach((id, j) => {
        const i = j % C, oy = Math.floor(j / C) * ch;
        const lo = P[id], cls = KA.SWORDS[lo.sword].cls;
        const name = RR.Anim.clips['k_' + (base || 'idle') + '_' + cls] ? 'k_' + (base || 'idle') + '_' + cls : 'k_' + (base || 'idle');
        const pup = KA.puppet(lo); pup.play(name, { blend: 0 });
        for (let f = 0; f < (+frame || 0); f++) { pup.update(1, { vx: 0, grounded: true }); pup.evaluate(0); pup.solve(0, 0, 1, 1); pup.stepSoft(); }
        pup.evaluate(0); pup.solve(i * cw + 92 * sc, oy + ch - 26 * sc, 1, sc);
        RR.Art.groundShadow(g, i * cw + 100 * sc, oy + ch - 26 * sc, 62 * sc, 0.3);
        DL.reset(); pup.draw(DL, {}); DL.render(g, {});
        if (cols) { g.fillStyle = '#2a1d1a'; g.font = 'bold ' + Math.round(15 * sc) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(KA.HELMETS[lo.helmet].name, i * cw + cw / 2, oy + ch - 8 * sc); g.textAlign = 'left'; }
      });
      document.body.innerHTML = ''; document.body.appendChild(cv); cv.style.cssText = 'position:absolute;left:0;top:0';
      return { w: cv.width, h: cv.height };
    }, [base, frame, scale, which, cols]);
    await o.page.setViewportSize({ width: Math.ceil(info.w), height: Math.ceil(info.h) });
    await o.page.screenshot({ path: out });
    console.log('lineup', out, info.w + 'x' + info.h);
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

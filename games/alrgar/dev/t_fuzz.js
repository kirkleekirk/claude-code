// Gameplay/UI fuzzer. Random actions + invariant checks after each.
const { open, startGame } = require('./h.js');
const fs = require('fs');
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'reports/fuzz_orig.json';
  const N = +(process.argv[4] || 1500);
  const seed = +(process.argv[5] || 1);
  const { browser, page, errors } = await open(html);
  await startGame(page);
  const all = { actions: 0, issues: [], errorsAt: [] };
  const batch = 50;
  for (let b = 0; b < N / batch; b++) {
    const before = errors.length;
    let r;
    try {
      r = await page.evaluate(({ batch, seed, b }) => {
        const T = window.__alrgar, I = window.__int;
        const G = T.G;
        let s = (seed * 7919 + b * 104729) >>> 0;
        const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
        const pick = (a) => a[Math.floor(rnd() * a.length)];
        const issues = [];
        const log = [];
        const panel = document.getElementById('panel');
        const bad = /\bundefined\b|\bNaN\b|\[object |\bnull\b|Infinity/;
        const check = (what) => {
          const txt = panel.classList.contains('hidden') ? '' : panel.innerText;
          if (bad.test(txt)) issues.push({ cat: 'ui-bad-text', what, menu: G.menu, text: txt.match(new RegExp('.{0,60}(' + bad.source + ').{0,40}'))[0] });
          const hud = document.getElementById('hud').innerText;
          if (bad.test(hud)) issues.push({ cat: 'hud-bad-text', what, text: hud.match(new RegExp('.{0,60}(' + bad.source + ').{0,40}'))[0] });
          if (!isFinite(G.cash)) issues.push({ cat: 'cash-nan', what });
          if (G.cash < 0) issues.push({ cat: 'cash-negative', what, cash: G.cash });
          if (Math.round(G.cash * 100) % 100 !== 0) { issues.push({ cat: 'cash-fraction', what, cash: G.cash }); G.cash = Math.round(G.cash); }
          for (const k in G.inv) if (!(G.inv[k] >= 0) || G.inv[k] % 1) issues.push({ cat: 'inv-bad', what, k, v: G.inv[k] });
          for (const k of ['hp', 'rest', 'sanity']) if (!(G[k] >= 0 && G[k] <= 100.001)) issues.push({ cat: 'stat-range', what, k, v: G[k] });
          if (!(G.time >= 0 && G.time < 1440)) issues.push({ cat: 'time-range', what, v: G.time });
          const p = G.playerPos;
          if (!isFinite(p.x) || !isFinite(p.z)) issues.push({ cat: 'pos-nan', what });
          if (G.menu && panel.classList.contains('hidden')) issues.push({ cat: 'menu-without-panel', what, menu: G.menu });
          if (G.menu && !panel.classList.contains('hidden')) {
            const live = panel.querySelectorAll('[data-cb]').length;
            if (!live && !['lockpick', 'pool'].includes(G.menu)) issues.push({ cat: 'softlock-no-buttons', what, menu: G.menu, text: panel.innerText.slice(0, 120) });
          }
          if (!G.menu && !panel.classList.contains('hidden')) issues.push({ cat: 'panel-without-menu', what });
        };
        const clickSome = (n, what) => {
          for (let i = 0; i < n; i++) {
            if (!G.menu) return;
            const bs = [...panel.querySelectorAll('[data-cb]')].filter((e) => !/Quit to title|Burn it/.test(e.innerText));
            if (!bs.length) return;
            const e = pick(bs);
            log.push(what + ' > ' + e.innerText.replace(/\s+/g, ' ').slice(0, 40));
            const lab = (G.menu || '') + ':' + e.innerText.replace(/\s+/g, ' ').replace(/\$[\d,.]+/g, '$').replace(/\d+/g, '#').slice(0, 34);
            window.__cov = window.__cov || {}; window.__cov[lab] = (window.__cov[lab] || 0) + 1;
            try { e.click(); } catch (err) { issues.push({ cat: 'click-throw', what, label: e.innerText.slice(0, 40), err: String(err && err.stack || err).slice(0, 300) }); }
            check(what + ':' + e.innerText.slice(0, 30));
            if (G.menu === 'lockpick' || G.menu === 'pool') { for (let k = 0; k < 4; k++) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); }
          }
        };
        const ensure = () => {
          if (G.mode !== 'play') { T.newGame(); T.skipIntro(); }
          G.cash = Math.max(G.cash, 2000);
          G.inv = G.inv || {};
          for (const k of Object.keys(I.ITEMS)) if (!G.inv[k] && rnd() < 0.5) G.inv[k] = 2;
          G.hp = Math.max(G.hp, 60);
        };
        ensure();
        const bkeys = Object.keys(I.W.buildings);
        for (let a = 0; a < batch; a++) {
          const kind = pick(['interior', 'interior', 'talk', 'talk', 'journal', 'map', 'interact', 'tool', 'step', 'crime', 'time', 'sleep', 'car', 'teleport', 'payphone', 'cop']);
          const what = kind;
          try {
            if (G.menu) { if (rnd() < 0.5) clickSome(3, 'leftover'); if (G.menu) { I.UI.returnTo = null; T.closePanel(); } }
            if (kind === 'interior') { const k = pick(bkeys); log.push('interior ' + k); T.openInterior(k); check('interior ' + k); clickSome(6, 'interior ' + k); }
            else if (kind === 'talk') { const c = pick(T.NP.list); log.push('talk ' + c.id); T.openTalk(c); check('talk ' + c.id); clickSome(7, 'talk ' + c.id); }
            else if (kind === 'journal') { const tab = pick(['case', 'leads', 'people', 'bestiary', 'gear', 'photos', 'phone', 'jobs', 'stats']); T.openJournal(tab); check('journal ' + tab); clickSome(3, 'journal'); }
            else if (kind === 'map') { T.openMap(); check('map'); }
            else if (kind === 'interact') {
              const src = I.W.interact.length ? I.W.interact : [];
              const it0 = src.length ? pick(src) : null;
              if (it0 && it0.x !== undefined) T.teleport(it0.x + 0.5, it0.z + 0.5);
              T.step(1 / 30, 2);
              const it = T.pickInteract();
              if (it) { log.push('interact ' + (it.label || it.kind)); T.doInteract(it); check('interact ' + (it.label || it.kind)); clickSome(4, 'interact'); }
            }
            else if (kind === 'tool') {
              const tools = Object.keys(I.ITEMS).filter((k) => I.ITEMS[k].type === 'tool');
              const t = pick(tools); G.inv[t] = Math.max(1, G.inv[t] || 0); T.equip(t);
              T.I.mouseBtn.mouse2 = rnd() < 0.5;
              T.useTool(); T.step(1 / 30, 10); T.I.mouseBtn.mouse2 = false; check('tool ' + t);
            }
            else if (kind === 'step') { const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC', 'KeyT', 'KeyN']; T.I.keys = {}; for (let i = 0; i < 3; i++) T.I.keys[pick(keys)] = true; T.step(1 / 30, 30 + Math.floor(rnd() * 60)); T.I.keys = {}; check('step'); }
            else if (kind === 'crime') { const types = ['assault', 'theft', 'vandalism', 'trespass', 'breakin', 'murder', 'carjack', 'pickpocket']; const ty = pick(types); T.commitCrime(ty, G.playerPos.x, G.playerPos.z, { witnessed: rnd() < 0.5 }); T.step(1 / 30, 60); check('crime ' + ty); clickSome(2, 'crime'); }
            else if (kind === 'time') { const h = Math.floor(rnd() * 24) + rnd(); T.setTime(h); T.step(1 / 30, 5); check('time ' + h.toFixed(1)); }
            else if (kind === 'sleep') { const L = T.lodgingHere && T.lodgingHere(); log.push('sleep'); T.advance(Math.floor(rnd() * 600)); T.step(1 / 30, 3); check('advance'); }
            else if (kind === 'car') { if (G.inCar) T.exitCar(); else if (T.V.player && !T.V.player.wrecked) { T.teleport(T.V.player.x + 2, T.V.player.z); T.enterCar(T.V.player); } T.step(1 / 30, 10); check('car'); }
            else if (kind === 'teleport') { const x = -300 + rnd() * 700, z = -200 + rnd() * 450; T.teleport(x, z); T.step(1 / 30, 20); check('teleport'); }
            else if (kind === 'payphone') { if (I.openPayphoneStandalone) { I.openPayphoneStandalone(); check('payphone'); clickSome(3, 'payphone'); } }
            else if (kind === 'cop') { const u = pick(T.PO.units); if (u && I.openCopTalk) { I.openCopTalk(u); check('cop ' + u.id); clickSome(4, 'cop'); } }
          } catch (err) {
            issues.push({ cat: 'action-throw', what, err: String(err && err.stack || err).slice(0, 400), log: log.slice(-6) });
          }
          ensure();
        }
        return { issues, log: log.slice(-30), cov: Object.keys(window.__cov || {}).length };
      }, { batch, seed, b });
    } catch (e) {
      all.issues.push({ cat: 'evaluate-crash', err: String(e).slice(0, 400) });
      break;
    }
    all.actions += batch;
    for (const i of r.issues) { i.batch = b; all.issues.push(i); }
    if (errors.length > before) all.errorsAt.push({ batch: b, errs: errors.slice(before, before + 5), log: r.log });
  }
  all.errors = errors;
  all.cov = await page.evaluate(() => window.__cov);
  fs.writeFileSync(out, JSON.stringify(all, null, 1));
  const byCat = {};
  for (const i of all.issues) (byCat[i.cat] || (byCat[i.cat] = [])).push(i);
  console.log('distinct buttons clicked', Object.keys(all.cov || {}).length);
  console.log('actions', all.actions, 'issues', all.issues.length, 'pageErrors', errors.length);
  for (const [c, l] of Object.entries(byCat)) { console.log(`[${c}] x${l.length}`); for (const i of l.slice(0, 4)) console.log('   ', JSON.stringify(i).slice(0, 400)); }
  const uniqErr = [...new Set(errors.map((e) => e.split('\n').slice(0, 2).join(' | ')))];
  console.log('unique errors', uniqErr.length); for (const e of uniqErr.slice(0, 15)) console.log('  ERR', e.slice(0, 300));
  await browser.close();
})();

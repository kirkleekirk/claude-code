// Browser test for the game player: plays the whole tutorial in Chromium,
// then checks saving, loading, rollback, skipping, jumping to a label and the
// phone layouts. Run with `npm run e2e` (needs Playwright + Chromium).
// Screenshots go to e2e-shots/ (or $E2E_OUT).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startServer } from '../../tools/serve.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.env.E2E_OUT || path.join(ROOT, 'e2e-shots');
fs.mkdirSync(OUT, { recursive: true });

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch (e) {
    for (const dir of [process.env.PLAYWRIGHT_DIR, '/opt/node-tools/node_modules/'].filter(Boolean)) {
      try {
        return createRequire(path.join(dir, 'x.js'))('playwright');
      } catch (e2) {
        /* try the next place */
      }
    }
  }
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const { chromium } = await loadPlaywright();
const PORT = 8000 + Math.floor(Math.random() * 900);
const server = await startServer(PORT);
const BASE = `http://127.0.0.1:${PORT}/play.html?project=templates/demo&dev`;
const browser = await chromium.launch();
const problems = [];
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

async function open(viewport, opts = {}, query = '') {
  const ctx = await browser.newContext(Object.assign({ viewport }, opts));
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push('[page error] ' + e.message));
  await page.goto(BASE + query);
  await page.waitForFunction(() => window.novellaGame && document.querySelector('.nv-title-menu, .nv-text'));
  await page.waitForTimeout(600);
  return page;
}

const text = (page) => page.evaluate(() => document.querySelector('.nv-text').textContent);
const state = (page) =>
  page.evaluate(() => {
    const g = window.novellaGame;
    const ins = g.program.code[g.curPc] || {};
    return {
      pc: g.curPc,
      op: ins.op,
      text: (document.querySelector('.nv-text') || {}).textContent || '',
      choices: [...document.querySelectorAll('.nv-choice')].map((b) => b.textContent),
      hot: [...document.querySelectorAll('.nv-hotspot')].length,
      input: !!document.querySelector('.nv-input-field'),
      html: !!document.querySelector('.nv-html'),
      screen: g.screens.top() && g.screens.top().name,
      inGame: g.inGame,
      vars: g.state.vars,
    };
  });

async function step(name, fn) {
  process.stdout.write('• ' + name + ' … ');
  await fn();
  console.log('ok');
}

try {
  // ---------------------------------------------------------------- full playthrough
  await step('plays the whole tutorial', async () => {
    const page = await open({ width: 1280, height: 720 });
    await shot(page, '01-title');
    await page.click('.nv-title-menu >> text=Start');
    const seen = { input: 0, html: 0, hot: 0, choice: 0 };
    let s;
    for (let i = 0; i < 200; i++) {
      await page.waitForTimeout(300);
      s = await state(page);
      if (s.screen === 'end') break;
      assert.notEqual(s.screen, 'error', 'the error screen appeared');
      if (s.input) {
        seen.input++;
        await shot(page, '02-input');
        await page.fill('.nv-input-field', 'Robin');
        await page.keyboard.press('Enter');
      } else if (s.html) {
        seen.html++;
        await page.waitForTimeout(300);
        await shot(page, '03-html');
        await page.locator('.nv-html').locator('button', { hasText: 'Moon tea' }).click();
      } else if (s.hot) {
        seen.hot++;
        await shot(page, '04-hotspots');
        await page.locator('.nv-hotspot', { hasText: 'Star cookie' }).click();
      } else if (s.choices.length) {
        seen.choice++;
        await shot(page, '05-choice');
        await page.locator('.nv-choice').first().click();
      } else await page.mouse.click(640, 300);
    }
    await shot(page, '06-end');
    assert.equal(s.screen, 'end', 'reached the end card');
    assert.equal(s.vars.player_name, 'Robin');
    assert.equal(s.vars.found_cookie, true);
    assert.ok(seen.input && seen.html && seen.hot && seen.choice, 'used every kind of interaction: ' + JSON.stringify(seen));
    await page.context().close();
  });

  // ---------------------------------------------------------------- menus, save, load, back, skip
  await step('saves, loads, rolls back and skips', async () => {
    const page = await open({ width: 1280, height: 720 });
    await page.click('.nv-title-menu >> text=Start');
    await page.waitForTimeout(3200);
    for (let i = 0; i < 3; i++) {
      await page.mouse.click(640, 300);
      await page.waitForTimeout(150);
      await page.mouse.click(640, 300);
      await page.waitForTimeout(400);
    }
    const before = await text(page);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);
    const back = await text(page);
    assert.notEqual(back, before, 'rollback shows the previous line');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await shot(page, '10-menu');
    await page.click('.nv-menu-list >> text=Save');
    await page.waitForTimeout(300);
    await page.click('.nv-slot >> nth=0');
    await page.waitForTimeout(400);
    await shot(page, '11-save');
    await page.click('.nv-screens > .nv-screen:last-child .nv-close');
    await page.waitForTimeout(200);
    await page.click('.nv-menu-list >> text=Settings');
    await page.waitForTimeout(500);
    await shot(page, '12-settings');
    await page.click('.nv-screens > .nv-screen:last-child .nv-close');
    await page.waitForTimeout(200);
    await page.click('.nv-menu-list >> text=History');
    await page.waitForTimeout(300);
    await shot(page, '13-history');
    assert.ok((await page.textContent('.nv-history')).includes(back.slice(0, 20)), 'history lists the line');
    await page.click('.nv-screens > .nv-screen:last-child .nv-close');
    await page.waitForTimeout(200);

    await page.click('.nv-menu-list >> text=Main menu');
    await page.waitForTimeout(200);
    await page.click('.nv-confirm >> text=Yes');
    await page.waitForTimeout(800);
    assert.equal((await state(page)).inGame, false, 'returned to the title');
    await page.click('.nv-title-menu >> text=Load');
    await page.waitForTimeout(500);
    await shot(page, '14-load');
    await page.click('.nv-slot:not([disabled]) >> nth=0');
    await page.waitForTimeout(1200);
    assert.equal(await text(page), back, 'loading restores the saved line');

    await page.keyboard.press('s');
    await page.waitForTimeout(1500);
    const s = await state(page);
    assert.notEqual(s.text, back, 'skip moved forward');
    await page.context().close();
  });

  // ---------------------------------------------------------------- warp + NVL
  await step('starts from a label and shows NVL pages', async () => {
    const page = await open({ width: 1280, height: 720 }, {}, '&label=rooftop');
    await page.waitForTimeout(1500);
    const s = await state(page);
    assert.equal(s.inGame, true);
    assert.equal(s.vars.found_cookie, true, 'play-from-here guesses the earlier choices');
    for (let i = 0; i < 40; i++) {
      const on = await page.evaluate(() => {
        const n = document.querySelector('.nv-nvl');
        return n && !n.classList.contains('nv-off') && document.querySelectorAll('.nv-nvl-line').length >= 3;
      });
      if (on) break;
      await page.mouse.click(640, 300);
      await page.waitForTimeout(450);
    }
    await page.waitForTimeout(1200);
    await shot(page, '15-nvl');
    assert.ok((await page.textContent('.nv-nvl-page')).includes('diary'), 'NVL page is showing');
    await page.context().close();
  });

  // ---------------------------------------------------------------- phones
  await step('fits phone screens (landscape and portrait)', async () => {
    const phone = { isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
    let page = await open({ width: 844, height: 390 }, phone);
    await shot(page, '20-phone-title');
    await page.tap('.nv-title-menu >> text=Start');
    await page.waitForTimeout(3600);
    for (let i = 0; i < 3; i++) {
      await page.touchscreen.tap(400, 150);
      await page.waitForTimeout(200);
      await page.touchscreen.tap(400, 150);
      await page.waitForTimeout(900);
    }
    await page.waitForTimeout(1200);
    await shot(page, '21-phone-say');
    const box = await page.evaluate(() => {
      const r = document.querySelector('.nv-textbox').getBoundingClientRect();
      return { left: r.left, right: r.right, bottom: r.bottom, w: innerWidth, h: innerHeight };
    });
    assert.ok(box.left >= 0 && box.right <= box.w && box.bottom <= box.h, 'text box is on screen: ' + JSON.stringify(box));
    await page.context().close();
    page = await open({ width: 390, height: 844 }, phone);
    await shot(page, '22-phone-portrait');
    assert.ok(await page.isVisible('.nv-title-menu >> text=Start'));
    await page.context().close();
  });

  assert.deepEqual(problems, [], 'no errors or warnings in the browser console');
  console.log('\nAll player checks passed. Screenshots: ' + OUT);
} catch (e) {
  console.log('FAILED');
  console.error(e);
  if (problems.length) console.error('Browser console:\n' + problems.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}

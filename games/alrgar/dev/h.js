// Shared Playwright harness for the Alrgar game tests.
const { chromium } = require('playwright');
const path = require('path');

async function open(html, { w = 960, h = 600, scale = 1, seedSave = null } = {}) {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  const errors = [];
  const warns = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error') errors.push('console.error: ' + m.text());
    else if (t === 'warning') warns.push(m.text());
  });
  await page.addInitScript((save) => {
    window.__ALRGAR_TEST__ = true;
    try { localStorage.clear(); if (save) localStorage.setItem('alrgar_save_v1', save); } catch (e) {}
  }, seedSave);
  await page.goto('file://' + path.resolve(html));
  await page.waitForFunction(() => window.__alrgar && window.__int, null, { timeout: 120000 });
  return { browser, ctx, page, errors, warns };
}

async function startGame(page) {
  await page.evaluate(() => {
    const T = window.__alrgar;
    T.newGame();
    T.skipIntro();
  });
}

module.exports = { open, startGame };

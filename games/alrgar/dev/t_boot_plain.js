// Boot the shipping (non-test) build like a player would: no test hooks. Click through the title
// screen and check for errors.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(process.argv[2]));
  await page.waitForTimeout(15000);
  await page.screenshot({ path: process.argv[3] + '_title.png' });
  const info = await page.evaluate(() => ({ hasTestHook: !!window.__alrgar, hasInt: !!window.__int, canvas: !!document.querySelector('canvas'), text: document.body.innerText.slice(0, 300) }));
  console.log(JSON.stringify(info));
  console.log('errors', errors);
  await browser.close();
})();

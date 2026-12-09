// node tools/build-studio-apk.cjs  -> dist/novella-studio.apk (needs: npm start running on :8080, Playwright)
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));
const files = ['index.html', 'play.html', ...walk('engine'), ...walk('studio'), ...walk('templates')];
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto('http://localhost:8080/index.html');
  const b64 = await page.evaluate(async (files) => {
    const { buildStudioApk } = await import('/studio/export/android/studioapk.js');
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#ff6fa8'); g.addColorStop(1, '#8b7cf6'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#fff'; x.font = 'bold 300px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', 256, 276);
    const icon = await new Promise((r) => c.toBlob(r, 'image/png'));
    const apk = await buildStudioApk(files, icon);
    const u = new Uint8Array(await apk.arrayBuffer()); let s = '';
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s);
  }, files);
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist/novella-studio.apk'), Buffer.from(b64, 'base64'));
  console.log('dist/novella-studio.apk', Buffer.from(b64, 'base64').length, 'bytes');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

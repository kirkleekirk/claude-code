// Renders the launcher icon (blood moon + zombie hand) with a 2D canvas in headless Chromium and
// writes the PNGs the APK uses into android/res/. The output is committed, so this only needs to
// run when the icon changes:  node android/icon/make-icons.cjs   (requires Playwright + Chromium)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RES = path.join(__dirname, '..', 'res');
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

// Everything below runs in the page. Drawing happens in adaptive-icon units: a 108 x 108 layer
// whose centre 72 x 72 is visible and whose centre circle of diameter 66 always survives the mask.
function pageCode() {
  const U = 108;
  function canvas(px) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / U, px / U); return [c, g]; }
  function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

  function background(g) {
    let gr = g.createRadialGradient(54, 40, 0, 54, 40, 82);
    gr.addColorStop(0, '#4d1113'); gr.addColorStop(0.28, '#260b0d'); gr.addColorStop(0.62, '#0e0809'); gr.addColorStop(1, '#040405');
    g.fillStyle = gr; g.fillRect(0, 0, U, U);
    gr = g.createRadialGradient(54, 40, 15, 54, 40, 42);
    gr.addColorStop(0, 'rgba(255,74,46,0.5)'); gr.addColorStop(0.5, 'rgba(200,30,24,0.16)'); gr.addColorStop(1, 'rgba(200,30,24,0)');
    g.fillStyle = gr; g.fillRect(0, 0, U, U);
    // the moon
    g.save(); g.beginPath(); g.arc(54, 40, 18.5, 0, Math.PI * 2); g.clip();
    gr = g.createRadialGradient(47, 32, 1, 54, 40, 22);
    gr.addColorStop(0, '#ffc19b'); gr.addColorStop(0.3, '#f2603a'); gr.addColorStop(0.7, '#b31a1c'); gr.addColorStop(1, '#5e070b');
    g.fillStyle = gr; g.fillRect(30, 16, 50, 50);
    for (const [x, y, r, a] of [[61, 33, 4.4, 0.26], [48.5, 46, 3.2, 0.2], [59, 49, 2.4, 0.18], [45.5, 31.5, 2, 0.16], [66, 43, 1.7, 0.17], [53, 37, 1.3, 0.12]]) {
      const cg = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      cg.addColorStop(0, `rgba(80,0,8,${a})`); cg.addColorStop(0.75, `rgba(80,0,8,${a * 0.85})`); cg.addColorStop(1, 'rgba(80,0,8,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // cloud streaks drifting across the moon
    for (const [x, y, rx, ry, a] of [[30, 50.5, 24, 2.6, 0.8], [80, 45.5, 21, 2.1, 0.7], [57, 56.5, 31, 3.3, 0.88], [88, 58, 17, 2.2, 0.65], [22, 60, 20, 2.4, 0.6]]) {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const cg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      cg.addColorStop(0, `rgba(7,5,6,${a})`); cg.addColorStop(1, 'rgba(7,5,6,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
    // ruined skyline
    const r = rng(7);
    g.fillStyle = '#120c0e';
    g.beginPath(); g.moveTo(0, U);
    let x = -2;
    while (x < U) {
      const w = 4 + r() * 6, mid = Math.abs(x + w / 2 - 54) / 54;
      const top = 70 + (1 - mid) * 5 + r() * 9;
      g.lineTo(x, top + (r() < 0.5 ? 2.5 * r() : 0));
      if (r() < 0.45) { const k = x + w * (0.3 + r() * 0.4); g.lineTo(k, top - 1.5 - r() * 2.5); g.lineTo(k + 0.8, top + 1.2); }
      g.lineTo(x + w, top); x += w;
    }
    g.lineTo(U, U); g.closePath(); g.fill();
    // toxic haze at street level
    gr = g.createLinearGradient(0, 74, 0, 100);
    gr.addColorStop(0, 'rgba(141,255,90,0)'); gr.addColorStop(1, 'rgba(110,210,80,0.17)');
    g.fillStyle = gr; g.fillRect(0, 74, U, 34);
  }

  // A clawed, crooked hand reaching out of the ground. Fingers are stamped circles along splines.
  const FINGERS = [
    [[[47.9, 71.4], [42.6, 67.2], [38.9, 61.8], [37.9, 57.2]], 2.75, 1.25],
    [[[48.2, 61.6], [45.9, 52.6], [42.6, 46.6], [41.7, 39.4]], 2.35, 1.1],
    [[[53.3, 60.2], [52.6, 50.2], [54.9, 42.6], [53.8, 34.4]], 2.45, 1.15],
    [[[58.6, 60.8], [60.7, 51.6], [64.3, 46.2], [64.9, 39.6]], 2.3, 1.05],
    [[[63.2, 63.4], [66.8, 57.6], [70.3, 54.2], [71.6, 49.6]], 2.0, 0.95],
  ];
  function spline(p, t) {
    const n = p.length - 1, s = Math.min(n - 1e-6, t * n), i = Math.floor(s), u = s - i;
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(n, i + 2)];
    const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
  }
  function handMask(g) {
    g.fillStyle = '#fff';
    for (const [pts, r0, r1] of FINGERS) {
      const joints = pts.length - 1;
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        let r = r0 + (r1 - r0) * t;
        const jt = t * joints, dj = Math.abs(jt - Math.round(jt));
        if (Math.round(jt) > 0 && Math.round(jt) < joints) r *= 1 + 0.24 * Math.max(0, 1 - dj * 6); // bony knuckles
        if (t > 0.84) r *= 1 - ((t - 0.84) / 0.16) * 0.8; // claw tip
        const [x, y] = spline(pts, t);
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
    g.beginPath(); // palm
    g.moveTo(49.6, 83);
    g.quadraticCurveTo(45.6, 73, 46.2, 62.8);
    g.quadraticCurveTo(50.4, 58.6, 55.6, 58.9);
    g.quadraticCurveTo(61.8, 59.2, 65.4, 63.6);
    g.quadraticCurveTo(64, 73.8, 60.8, 83);
    g.closePath(); g.fill();
    g.beginPath(); // wrist bone and forearm
    g.arc(59.6, 81.2, 1.6, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.moveTo(49.6, 82); g.lineTo(60.8, 82); g.lineTo(63.2, U); g.lineTo(47.4, U); g.closePath(); g.fill();
  }
  function tinted(px, draw, fill) {
    const [c, g] = canvas(px);
    draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in';
    if (typeof fill === 'function') { g.scale(px / U, px / U); g.fillStyle = fill(g); g.fillRect(0, 0, U, U); }
    else { g.fillStyle = fill; g.fillRect(0, 0, px, px); }
    return c;
  }
  function foreground(g, px) {
    const k = px / U;
    const glow = tinted(px, handMask, '#ff3b2a');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 0.75; g.filter = `blur(${1.7 * k}px)`; g.drawImage(glow, 0, 0);
    g.globalAlpha = 0.9; g.filter = `blur(${0.45 * k}px)`; g.drawImage(glow, 0, 0);
    g.restore();
    const body = tinted(px, handMask, (h) => { const gr = h.createLinearGradient(40, 32, 66, 96); gr.addColorStop(0, '#1a1d1b'); gr.addColorStop(0.45, '#0a0c0b'); gr.addColorStop(1, '#030404'); return gr; });
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(body, 0, 0); g.restore();
    // the grave it is clawing out of
    g.fillStyle = '#050505';
    g.beginPath(); g.moveTo(0, U); g.lineTo(0, 98.5);
    g.quadraticCurveTo(26, 90.4, 42, 87.4); g.quadraticCurveTo(48, 84.6, 55, 85.2); g.quadraticCurveTo(62, 84.4, 68, 87.2);
    g.quadraticCurveTo(84, 90.4, U, 98.5); g.lineTo(U, U); g.closePath(); g.fill();
    for (const [x, y, r] of [[45.6, 86.3, 1.9], [64.4, 86.1, 2.0], [41.4, 88.2, 1.3], [68.9, 88.0, 1.4], [50.6, 85.2, 1.1], [59.8, 84.9, 1.0], [37.5, 89.4, 0.9], [72.6, 89.2, 0.9]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(255,70,50,0.22)'; g.lineWidth = 0.4; // moonlight catching the mound
    g.beginPath(); g.moveTo(30, 90.2); g.quadraticCurveTo(42, 86.4, 48, 85.2); g.moveTo(62, 85); g.quadraticCurveTo(70, 86.6, 80, 90.2); g.stroke();
    // toxic mist rolling over the dirt
    let gr = g.createLinearGradient(0, 80, 0, 98);
    gr.addColorStop(0, 'rgba(141,255,90,0)'); gr.addColorStop(0.55, 'rgba(141,255,90,0.16)'); gr.addColorStop(1, 'rgba(90,170,60,0.05)');
    g.fillStyle = gr; g.fillRect(0, 80, U, 18);
    for (const [x, y, rx, ry, a] of [[42, 88, 13, 2.2, 0.22], [66, 89, 12, 2, 0.2], [54, 91.5, 18, 2.4, 0.18]]) {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const cg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      cg.addColorStop(0, `rgba(150,255,110,${a})`); cg.addColorStop(1, 'rgba(150,255,110,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }

  window.renderLayer = (kind, px) => {
    const [c, g] = canvas(px);
    if (kind === 'bg') background(g);
    else if (kind === 'fg') foreground(g, px);
    else {
      // legacy square icon: both layers, cropped to the visible 72 x 72, rounded corners
      const big = Math.round(px * U / 72);
      const [l, lg] = canvas(big);
      background(lg); foreground(lg, big);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const rr = px * 0.2;
      g.beginPath(); g.roundRect(0, 0, px, px, rr); g.clip();
      g.drawImage(l, -(big - px) / 2, -(big - px) / 2);
    }
    return kind === 'legacy' ? c.toDataURL('image/png') : c.toDataURL('image/webp', 0.94);
  };
  window.renderPreview = (px) => {
    // what a launcher shows: both layers, visible 72/108 region, circle and squircle masks
    const out = document.createElement('canvas'); out.width = px * 3 + 40; out.height = px + 20;
    const o = out.getContext('2d'); o.fillStyle = '#6b7f8f'; o.fillRect(0, 0, out.width, out.height);
    const big = Math.round(px * U / 72);
    const [l, lg] = canvas(big); background(lg); foreground(lg, big);
    const masks = [
      (g) => { g.beginPath(); g.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2); },
      (g) => { g.beginPath(); g.roundRect(0, 0, px, px, px * 0.32); },
      (g) => { g.beginPath(); g.roundRect(0, 0, px, px, px * 0.08); },
    ];
    masks.forEach((m, i) => {
      o.save(); o.translate(10 + i * (px + 10), 10); m(o); o.clip();
      o.drawImage(l, -(big - px) / 2, -(big - px) / 2); o.restore();
    });
    return out.toDataURL('image/png');
  };
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ content: `(${pageCode.toString()})();` });
  const save = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };
  for (const [dir, k] of Object.entries(DENSITIES)) {
    const d = path.join(RES, `mipmap-${dir}-v4`);
    save(path.join(d, 'ic_launcher.png'), await page.evaluate(([px]) => window.renderLayer('legacy', px), [Math.round(48 * k)]));
    save(path.join(d, 'ic_launcher_fg.webp'), await page.evaluate(([px]) => window.renderLayer('fg', px), [Math.round(108 * k)]));
    save(path.join(d, 'ic_launcher_bg.webp'), await page.evaluate(([px]) => window.renderLayer('bg', px), [Math.round(108 * k)]));
  }
  const preview = process.argv[2];
  if (preview) save(preview, await page.evaluate(() => window.renderPreview(256)));
  await browser.close();
  console.log('icons written to', RES);
})();

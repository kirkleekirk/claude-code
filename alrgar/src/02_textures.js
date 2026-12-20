
// =====================================================================================
// ASSETS — procedural textures (no downloads needed; tileable, PBR-style map sets)
// =====================================================================================
const TEX = {};
let MAX_ANISO = 1;
function mkCanvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function noiseTile(size, period, oct, seed, contrast = 1.6) {
  const c = mkCanvas(size), g = c.getContext('2d'), img = g.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = pfbm(x / size, y / size, period, oct, seed);
    v = clamp((v - 0.5) * contrast + 0.5, 0, 1);
    const i = (y * size + x) * 4, b = v * 255; d[i] = d[i + 1] = d[i + 2] = b; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
function tileDraw(g, src, S, reps, alpha = 1, comp = 'source-over') {
  g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = comp; const t = S / reps;
  for (let y = 0; y < reps; y++) for (let x = 0; x < reps; x++) g.drawImage(src, x * t, y * t, t, t);
  g.restore();
}
// draw with wrap-around so features crossing the border tile seamlessly
function wrapped(S, x, y, pad, fn) {
  fn(x, y);
  const xs = [x], ys = [y];
  if (x < pad) xs.push(x + S); if (x > S - pad) xs.push(x - S);
  if (y < pad) ys.push(y + S); if (y > S - pad) ys.push(y - S);
  for (const xx of xs) for (const yy of ys) if (xx !== x || yy !== y) fn(xx, yy);
}
function normalFromHeight(hc, strength) {
  const S = hc.width, H = hc.height, src = hc.getContext('2d').getImageData(0, 0, S, H).data;
  const out = mkCanvas(S, H), og = out.getContext('2d'), img = og.createImageData(S, H), d = img.data;
  const h = (x, y) => src[(((y + H) % H) * S + ((x + S) % S)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * strength, dy = (h(x, y + 1) - h(x, y - 1)) * strength;
    let nx = -dx, ny = dy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * S + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  og.putImageData(img, 0, 0); return out;
}
function toTex(c, { srgb = false, repeat = true, aniso = true, mips = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = aniso ? MAX_ANISO : 1;
  t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.needsUpdate = true; return t;
}
function rgba(r, g, b, a = 1) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }

let NZ = null; // shared tileable noise canvases
function initNoise() {
  NZ = {
    low: noiseTile(128, 4, 4, 11, 1.7),
    mid: noiseTile(256, 8, 4, 23, 1.6),
    fine: noiseTile(256, 32, 3, 37, 1.5),
    streak: (() => { // vertical streaks (rain runs on walls)
      const c = mkCanvas(256), g = c.getContext('2d'), r = mulberry32(5);
      g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 160; i++) { const x = r() * 256, w = 0.6 + r() * 2.5, len = 20 + r() * 200, y = r() * 256, v = r() < 0.6 ? 70 + r() * 40 : 150 + r() * 40;
        const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, rgba(v, v, v, 0)); gr.addColorStop(0.3, rgba(v, v, v, 0.35)); gr.addColorStop(1, rgba(v, v, v, 0));
        g.fillStyle = gr; wrapped(256, x, y, 4, (xx, yy) => { g.fillRect(xx, yy, w, len); g.fillRect(xx, yy - 256, w, len); }); }
      return c; })(),
  };
  // RGBA shader noise: R low, G mid, B fine, A cellular-ish
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  const pts = []; const r = mulberry32(99); for (let i = 0; i < 24; i++) pts.push([r(), r()]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    d[i] = clamp((pfbm(u, v, 3, 5, 101) - 0.5) * 1.8 + 0.5, 0, 1) * 255;
    d[i + 1] = clamp((pfbm(u, v, 6, 5, 202) - 0.5) * 1.9 + 0.5, 0, 1) * 255;
    d[i + 2] = clamp((pfbm(u, v, 16, 4, 303) - 0.5) * 1.7 + 0.5, 0, 1) * 255;
    let md = 9; for (const p of pts) { let dx = Math.abs(u - p[0]); dx = Math.min(dx, 1 - dx); let dy = Math.abs(v - p[1]); dy = Math.min(dy, 1 - dy); md = Math.min(md, Math.hypot(dx, dy)); }
    d[i + 3] = clamp(md * 5.0, 0, 1) * 255;
  }
  g.putImageData(img, 0, 0);
  TEX.noise = toTex(c, { aniso: false });
}

// ---------- surface sets ----------
function makeAsphalt(S) {
  const r = mulberry32(1201);
  const h = mkCanvas(S), hg = h.getContext('2d');
  hg.fillStyle = '#7a7a7a'; hg.fillRect(0, 0, S, S); tileDraw(hg, NZ.fine, S, 3, 0.35, 'overlay');
  const a = mkCanvas(S), ag = a.getContext('2d');
  ag.fillStyle = '#3c3d3c'; ag.fillRect(0, 0, S, S);
  tileDraw(ag, NZ.mid, S, 1, 0.18, 'multiply'); tileDraw(ag, NZ.fine, S, 4, 0.16, 'overlay');
  const px = S / 1024;
  for (let i = 0; i < S * S / 34; i++) {
    const x = r() * S, y = r() * S, s = (0.8 + r() * 2.4) * px, light = r() < 0.55;
    const v = light ? 92 + r() * 70 : 22 + r() * 20, tint = r() * 10;
    ag.fillStyle = rgba(v + tint, v + tint * 0.6, v, 0.85); ag.fillRect(x, y, s, s);
    hg.fillStyle = light ? rgba(175 + r() * 60, 175, 175, 0.9) : rgba(60, 60, 60, 0.7); hg.fillRect(x, y, s, s);
  }
  // hairline cracks
  ag.lineCap = hg.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    let x = r() * S, y = r() * S, ang = r() * Math.PI * 2; const n = 30 + r() * 70;
    ag.strokeStyle = rgba(14, 14, 14, 0.75); hg.strokeStyle = rgba(20, 20, 20, 0.9); ag.lineWidth = hg.lineWidth = (0.8 + r() * 1.6) * px;
    for (let i = 0; i < n; i++) { const nx = x + Math.cos(ang) * 6 * px, ny = y + Math.sin(ang) * 6 * px;
      wrapped(S, x, y, 20, (xx, yy) => { for (const [gg] of [[ag], [hg]]) { gg.beginPath(); gg.moveTo(xx, yy); gg.lineTo(xx + nx - x, yy + ny - y); gg.stroke(); } });
      x = (nx + S) % S; y = (ny + S) % S; ang += (r() - 0.5) * 0.9; }
  }
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#c8c8c8'; rg.fillRect(0, 0, S, S); tileDraw(rg, NZ.mid, S, 2, 0.25, 'overlay'); tileDraw(rg, NZ.fine, S, 4, 0.2, 'overlay');
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 3.2)), roughnessMap: toTex(ro) };
}
function makeConcrete(S) {
  const r = mulberry32(331);
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d');
  ag.fillStyle = '#8f8c85'; ag.fillRect(0, 0, S, S); tileDraw(ag, NZ.low, S, 1, 0.22, 'multiply'); tileDraw(ag, NZ.mid, S, 2, 0.18, 'overlay'); tileDraw(ag, NZ.fine, S, 4, 0.22, 'overlay');
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); tileDraw(hg, NZ.fine, S, 4, 0.4, 'overlay');
  // stains
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, rad = (10 + r() * 60) * S / 1024; wrapped(S, x, y, rad, (xx, yy) => { const gr = ag.createRadialGradient(xx, yy, 0, xx, yy, rad); gr.addColorStop(0, rgba(40, 38, 34, 0.16)); gr.addColorStop(1, rgba(40, 38, 34, 0)); ag.fillStyle = gr; ag.fillRect(xx - rad, yy - rad, rad * 2, rad * 2); }); }
  // joints every half tile (tile = 3 m -> 1.5 m slabs)
  const jw = Math.max(2, S / 340);
  for (const p of [0, S / 2]) { ag.fillStyle = rgba(48, 46, 42, 0.9); ag.fillRect(p - jw / 2, 0, jw, S); ag.fillRect(0, p - jw / 2, S, jw); hg.fillStyle = '#2a2a2a'; hg.fillRect(p - jw / 2, 0, jw, S); hg.fillRect(0, p - jw / 2, S, jw); }
  ag.fillRect(S - jw / 2, 0, jw, S); ag.fillRect(0, S - jw / 2, S, jw); hg.fillRect(S - jw / 2, 0, jw, S); hg.fillRect(0, S - jw / 2, S, jw);
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#d0d0d0'; rg.fillRect(0, 0, S, S); tileDraw(rg, NZ.mid, S, 2, 0.3, 'overlay');
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 2.0)), roughnessMap: toTex(ro) };
}
function makeSiding(S) { // clapboard, white paint (tinted by vertex color), 16 boards per tile (tile = 2.4 m)
  const r = mulberry32(77);
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d');
  const boards = 16, bh = S / boards;
  ag.fillStyle = '#e8e4dc'; ag.fillRect(0, 0, S, S);
  for (let b = 0; b < boards; b++) {
    const y0 = b * bh; const gr = hg.createLinearGradient(0, y0, 0, y0 + bh); gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(0.85, '#b4b4b4'); gr.addColorStop(0.93, '#c0c0c0'); gr.addColorStop(1, '#202020');
    hg.fillStyle = gr; hg.fillRect(0, y0, S, bh);
    ag.fillStyle = rgba(0, 0, 0, 0.13); ag.fillRect(0, y0 + bh * 0.9, S, bh * 0.1);
    ag.fillStyle = rgba(0, 0, 0, 0.05 + r() * 0.05); ag.fillRect(0, y0, S, bh * 0.5);
    // butt joints
    for (let j = 0; j < 2; j++) { const x = r() * S; ag.fillStyle = rgba(30, 28, 25, 0.45); ag.fillRect(x, y0, Math.max(1, S / 512), bh); hg.fillStyle = '#404040'; hg.fillRect(x, y0, Math.max(1, S / 512), bh); }
  }
  tileDraw(ag, NZ.streak, S, 2, 0.25, 'multiply'); tileDraw(ag, NZ.mid, S, 2, 0.12, 'multiply'); tileDraw(ag, NZ.fine, S, 4, 0.1, 'overlay');
  // peeling paint showing grey wood
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, w = (4 + r() * 26) * S / 1024, hh = (2 + r() * 6) * S / 1024; ag.fillStyle = rgba(120, 112, 100, 0.8); ag.fillRect(x, y, w, hh); }
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#b8b8b8'; rg.fillRect(0, 0, S, S); tileDraw(rg, NZ.streak, S, 2, 0.3, 'overlay');
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 5.0)), roughnessMap: toTex(ro) };
}
function makeBrick(S) { // tile 2 m: 9 bricks wide, 30 courses
  const r = mulberry32(4242);
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d');
  ag.fillStyle = '#8a8478'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#3a3a3a'; hg.fillRect(0, 0, S, S);
  const cols = 9, rows = 30, bw = S / cols, bh = S / rows, m = Math.max(1.5, S / 420);
  for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
    const ox = (y % 2) * bw * 0.5, X = x * bw + ox, Y = y * bh;
    const base = [118 + r() * 40, 52 + r() * 22, 40 + r() * 16]; const dk = r() < 0.12 ? 0.6 : 1;
    ag.fillStyle = rgba(base[0] * dk, base[1] * dk, base[2] * dk); ag.fillRect(X + m, Y + m, bw - m * 2, bh - m * 2);
    hg.fillStyle = rgba(170 + r() * 40, 0, 0); hg.fillStyle = `rgb(${180 + (r() * 40 | 0)},${180},${180})`; hg.fillRect(X + m, Y + m, bw - m * 2, bh - m * 2);
    if (X + bw > S) { ag.fillRect(X - S + m, Y + m, bw - m * 2, bh - m * 2); }
  }
  tileDraw(ag, NZ.fine, S, 4, 0.25, 'overlay'); tileDraw(ag, NZ.streak, S, 2, 0.3, 'multiply'); tileDraw(ag, NZ.mid, S, 2, 0.15, 'multiply');
  tileDraw(hg, NZ.fine, S, 4, 0.3, 'overlay');
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#dadada'; rg.fillRect(0, 0, S, S);
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 4.0)), roughnessMap: toTex(ro) };
}
function makeWood(S) { // weathered vertical-grain timber (poles, posts, boardwalk)
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d'), r = mulberry32(55);
  ag.fillStyle = '#5b4c3d'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  for (let i = 0; i < 520; i++) { const x = r() * S, w = 0.5 + r() * 3, v = r(); ag.fillStyle = v < 0.5 ? rgba(40, 32, 25, 0.25) : rgba(130, 118, 100, 0.18); ag.fillRect(x, 0, w * S / 1024, S); hg.fillStyle = v < 0.5 ? rgba(40, 40, 40, 0.3) : rgba(200, 200, 200, 0.2); hg.fillRect(x, 0, w * S / 1024, S); }
  tileDraw(ag, NZ.mid, S, 2, 0.2, 'overlay'); tileDraw(ag, NZ.streak, S, 2, 0.25, 'multiply');
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#d8d8d8'; rg.fillRect(0, 0, S, S);
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 3.0)), roughnessMap: toTex(ro) };
}
function makeBark(S) {
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d'), r = mulberry32(808);
  ag.fillStyle = '#4e3a2d'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#909090'; hg.fillRect(0, 0, S, S);
  for (let i = 0; i < 110; i++) { // fissures: wavy vertical dark grooves
    let x = r() * S; const w = (3 + r() * 9) * S / 512; ag.strokeStyle = rgba(22, 16, 12, 0.85); hg.strokeStyle = '#1e1e1e'; ag.lineWidth = hg.lineWidth = w;
    const y0 = r() * S, len = S * (0.3 + r() * 0.7);
    for (const g of [ag, hg]) { g.beginPath(); let xx = x; for (let y = 0; y <= len; y += 8) { xx += (r() - 0.5) * 3; const yy = (y0 + y); if (y === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke();
      g.save(); g.translate(0, -S); g.beginPath(); xx = x; for (let y = 0; y <= len; y += 8) { xx += 0; const yy = y0 + y; if (y === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.restore(); }
  }
  tileDraw(ag, NZ.fine, S, 4, 0.3, 'overlay'); tileDraw(ag, NZ.mid, S, 2, 0.25, 'overlay');
  // grey lichen patches
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, rad = (6 + r() * 24) * S / 512; ag.fillStyle = rgba(120, 128, 110, 0.18); ag.beginPath(); ag.arc(x, y, rad, 0, 7); ag.fill(); }
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#e6e6e6'; rg.fillRect(0, 0, S, S);
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 6.0)), roughnessMap: toTex(ro) };
}
function makeGround(S) { // forest floor / mossy verge (tinted further by vertex colour)
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d'), r = mulberry32(4040);
  ag.fillStyle = '#4f4a36'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  tileDraw(ag, NZ.mid, S, 1, 0.35, 'overlay'); tileDraw(hg, NZ.mid, S, 2, 0.5, 'overlay');
  // needles and twigs
  for (let i = 0; i < S * 9; i++) { const x = r() * S, y = r() * S, l = (3 + r() * 9) * S / 1024, an = r() * Math.PI; const c = r(); ag.strokeStyle = c < 0.5 ? rgba(110, 72, 40, 0.55) : c < 0.8 ? rgba(70, 60, 40, 0.5) : rgba(150, 120, 80, 0.45); ag.lineWidth = Math.max(1, S / 900);
    ag.beginPath(); ag.moveTo(x, y); ag.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ag.stroke(); }
  // moss clumps
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, rad = (8 + r() * 40) * S / 1024; wrapped(S, x, y, rad, (xx, yy) => { const gr = ag.createRadialGradient(xx, yy, 0, xx, yy, rad); gr.addColorStop(0, rgba(78, 98, 40, 0.55)); gr.addColorStop(1, rgba(78, 98, 40, 0)); ag.fillStyle = gr; ag.fillRect(xx - rad, yy - rad, rad * 2, rad * 2);
    const gh = hg.createRadialGradient(xx, yy, 0, xx, yy, rad); gh.addColorStop(0, rgba(200, 200, 200, 0.5)); gh.addColorStop(1, rgba(200, 200, 200, 0)); hg.fillStyle = gh; hg.fillRect(xx - rad, yy - rad, rad * 2, rad * 2); }); }
  tileDraw(ag, NZ.fine, S, 4, 0.2, 'overlay');
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#e0e0e0'; rg.fillRect(0, 0, S, S);
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 2.5)), roughnessMap: toTex(ro) };
}
function makeGravel(S) {
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d'), r = mulberry32(919);
  ag.fillStyle = '#4d4a44'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#404040'; hg.fillRect(0, 0, S, S);
  const n = S * S / 70;
  for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, rad = (2 + r() * 5) * S / 1024, t = r();
    const c = t < 0.4 ? [92, 88, 80] : t < 0.7 ? [120, 110, 96] : t < 0.9 ? [70, 68, 64] : [140, 128, 110]; const v = 0.8 + r() * 0.4;
    wrapped(S, x, y, rad + 1, (xx, yy) => { ag.fillStyle = rgba(c[0] * v, c[1] * v, c[2] * v); ag.beginPath(); ag.ellipse(xx, yy, rad, rad * (0.6 + r() * 0.4), r() * 3, 0, 7); ag.fill();
      const gr = hg.createRadialGradient(xx, yy, 0, xx, yy, rad); gr.addColorStop(0, '#e0e0e0'); gr.addColorStop(1, '#505050'); hg.fillStyle = gr; hg.beginPath(); hg.arc(xx, yy, rad, 0, 7); hg.fill(); }); }
  tileDraw(ag, NZ.mid, S, 1, 0.2, 'overlay');
  const ro = mkCanvas(S), rg = ro.getContext('2d'); rg.fillStyle = '#d2d2d2'; rg.fillRect(0, 0, S, S);
  return { map: toTex(a, { srgb: true }), normalMap: toTex(normalFromHeight(h, 3.5)), roughnessMap: toTex(ro) };
}
function makeRoof(S) {
  const a = mkCanvas(S), ag = a.getContext('2d'), r = mulberry32(31);
  ag.fillStyle = '#2f302f'; ag.fillRect(0, 0, S, S); tileDraw(ag, NZ.mid, S, 2, 0.25, 'overlay'); tileDraw(ag, NZ.streak, S, 2, 0.35, 'multiply');
  for (let y = 0; y < S; y += S / 12) { ag.fillStyle = rgba(0, 0, 0, 0.3); ag.fillRect(0, y, S, Math.max(1, S / 400)); }
  for (let i = 0; i < 60; i++) { ag.fillStyle = rgba(70, 90, 50, 0.15); ag.beginPath(); ag.arc(r() * S, r() * S, r() * 30 * S / 512, 0, 7); ag.fill(); }
  return { map: toTex(a, { srgb: true }) };
}
// Fir sprig card: RGBA, drooping branch with dense needles
function makeNeedles(W = 512, H = 256) {
  const c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(2024);
  g.clearRect(0, 0, W, H); g.lineCap = 'round';
  const sprig = (x0, y0, len, ang, droop, scale) => {
    let x = x0, y = y0, a = ang; const steps = 26;
    const pts = [];
    for (let i = 0; i <= steps; i++) { pts.push([x, y, a]); const t = i / steps; x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps; a += droop / steps; }
    g.strokeStyle = 'rgba(58,42,26,1)'; g.lineWidth = 2.2 * scale; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
    for (let i = 1; i < pts.length; i++) { const [px, py, pa] = pts[i]; const t = i / pts.length; const nl = (16 - t * 9) * scale;
      for (let k = 0; k < 7; k++) { const side = k % 2 ? 1 : -1, off = (r() - 0.5) * 0.6, na = pa + side * (0.95 + off * 0.4) + 0.25;
        const shade = 0.55 + r() * 0.6; g.strokeStyle = `rgba(${(36 + r() * 22) * shade | 0},${(66 + r() * 30) * shade | 0},${(34 + r() * 14) * shade | 0},1)`; g.lineWidth = (1.4 + r() * 0.8) * scale;
        const ox = (r() - 0.5) * 3, oy = (r() - 0.5) * 3; g.beginPath(); g.moveTo(px + ox, py + oy); g.lineTo(px + ox + Math.cos(na) * nl, py + oy + Math.sin(na) * nl * 1.0 + nl * 0.25); g.stroke(); }
      if (i % 5 === 0 && t < 0.8) { // side shoots
        const sa = pa + (r() < 0.5 ? -0.8 : 0.8), sl = len * (0.28 - t * 0.2); let sx = px, sy = py;
        for (let j = 0; j < 10; j++) { sx += Math.cos(sa) * sl / 10; sy += Math.sin(sa) * sl / 10 + 0.6; for (let k = 0; k < 4; k++) { const side = k % 2 ? 1 : -1, na = sa + side * 1.0 + 0.3; g.strokeStyle = `rgba(${40 + r() * 20 | 0},${70 + r() * 30 | 0},${36 + r() * 12 | 0},1)`; g.lineWidth = 1.3 * scale; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(na) * 10 * scale, sy + Math.sin(na) * 10 * scale + 3); g.stroke(); } }
      }
    }
  };
  sprig(8, H * 0.38, W * 0.95, -0.05, 0.55, 1.15);
  sprig(30, H * 0.5, W * 0.7, 0.08, 0.45, 1.0);
  sprig(60, H * 0.3, W * 0.6, -0.15, 0.6, 0.95);
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeGlowSprite() { // soft radial glow for lamp halos and light pools
  const S = 128, c = mkCanvas(S), g = c.getContext('2d'); const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); const t = toTex(c, { repeat: false, aniso: false }); return t;
}

// Window interiors atlas: 4 x 4 back-wall variants for interior mapping
// 0 general store, 1 hardware, 2 bar, 3 office, 4 vacant, 5 apartment, 6 video, 7 laundromat/pharmacy,
// 8 stained glass, 9 theatre lobby, 10 sheriff, 11 library, 12 pawn, 13 bait and tackle, 14 radio station, 15 bakery
function makeInteriors() {
  const W = 1024, H = 1024, c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(606);
  const cw = W / 4, ch = H / 4;
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * cw, Math.floor(i / 4) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); fn(); g.restore(); };
  const shelves = (bg, items, rows = 5) => { g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    for (let s = 0; s < rows; s++) { const y = 46 + s * 38; g.fillStyle = '#3b2b1d'; g.fillRect(8, y, cw - 16, 5);
      for (let x = 12; x < cw - 16;) { const w = 5 + r() * 14, hh = 10 + r() * 22; g.fillStyle = pick(items); g.fillRect(x, y - hh, w, hh); x += w + 1 + r() * 3; } }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, ch - 40, cw, 40); };
  const books = (bg) => { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); for (let s = 0; s < 6; s++) { const y = 30 + s * 36; g.fillStyle = '#2c1d12'; g.fillRect(6, y + 26, cw - 12, 5);
      for (let x = 8; x < cw - 10;) { const w = 3 + r() * 6, hh = 18 + r() * 8; g.fillStyle = pick(['#5a1d1d', '#1d3a5a', '#2d4a24', '#6a5a2a', '#3a2a4a', '#7a6a5a']); g.fillRect(x, y + 26 - hh, w, hh); x += w + 0.6; } } };
  cell(0, () => shelves('#6d5a44', ['#a33', '#c94', '#3a6', '#ddd', '#246', '#a83', '#753']));
  cell(1, () => { shelves('#4b4f48', ['#888', '#6a6', '#b44', '#cc8', '#999', '#555', '#a86']); g.fillStyle = '#2a2a28'; for (let i = 0; i < 6; i++) g.fillRect(20 + i * 36, 10, 4, 30); });
  cell(2, () => { g.fillStyle = '#2a1a14'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#3b2a20'; g.fillRect(0, 160, cw, 96); g.fillStyle = '#51463b'; g.fillRect(14, 40, cw - 28, 96);
    for (let x = 18; x < cw - 22; x += 8) { const hh = 18 + r() * 20; g.fillStyle = pick(['#6a3', '#a52', '#ca6', '#4a8', '#962', '#ddd']); g.fillRect(x, 134 - hh, 5, hh); }
    g.fillStyle = '#ff4a6a'; g.font = 'bold 22px Georgia'; g.fillText('BEER', 30, 70); g.fillStyle = '#6ad4ff'; g.fillText('ON TAP', 130, 100); });
  cell(3, () => { g.fillStyle = '#5c5c54'; g.fillRect(0, 0, cw, ch); for (let x = 16; x < cw - 40; x += 46) { g.fillStyle = '#6f6f68'; g.fillRect(x, 130, 40, 110); g.fillStyle = '#4a4a44'; for (let y = 140; y < 230; y += 30) g.fillRect(x + 4, y, 32, 3); }
    g.fillStyle = '#8b7a5a'; g.fillRect(40, 40, 120, 70); g.fillStyle = '#eee'; for (let i = 0; i < 8; i++) g.fillRect(48 + r() * 100, 46 + r() * 50, 14, 10); g.fillStyle = '#ddd'; g.beginPath(); g.arc(205, 60, 16, 0, 7); g.fill(); });
  cell(4, () => { g.fillStyle = '#2b2622'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#3a3530'; g.fillRect(20, 70, cw - 40, 150); g.fillStyle = '#4a443c'; g.fillRect(120, 150, 60, 70); });
  cell(5, () => { g.fillStyle = '#7a5d48'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#b89870'; g.fillRect(70, 50, 70, 50); g.fillStyle = '#e8c890'; g.beginPath(); g.moveTo(190, 130); g.lineTo(215, 130); g.lineTo(222, 160); g.lineTo(183, 160); g.fill(); g.fillStyle = '#3a2a1e'; g.fillRect(201, 160, 4, 60); g.fillStyle = '#4a3a2e'; g.fillRect(20, 200, 150, 50);
    g.fillStyle = 'rgba(150,40,40,0.5)'; g.fillRect(0, 0, 26, ch); g.fillRect(cw - 26, 0, 26, ch); });
  cell(6, () => { g.fillStyle = '#20343c'; g.fillRect(0, 0, cw, ch); for (let s = 0; s < 6; s++) for (let x = 10; x < cw - 10; x += 9) { g.fillStyle = pick(['#222', '#933', '#239', '#bb3', '#3a3', '#eee']); g.fillRect(x, 26 + s * 36, 7, 27); } g.fillStyle = '#ff3c8c'; g.font = 'bold 26px Georgia'; g.fillText('NEW RELEASES', 30, 22); });
  cell(7, () => { g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, cw, ch); for (let x = 12; x < cw - 40; x += 56) { g.fillStyle = '#eee'; g.fillRect(x, 130, 50, 60); g.fillStyle = '#556'; g.beginPath(); g.arc(x + 25, 160, 16, 0, 7); g.fill(); } g.fillStyle = '#c33'; g.fillRect(0, 24, cw, 14); });
  cell(8, () => { for (let y = 0; y < ch; y += 16) for (let x = 0; x < cw; x += 16) { g.fillStyle = pick(['#8a1a1a', '#1a3a8a', '#c8a020', '#1a6a3a', '#5a1a6a', '#b85a1a']); g.fillRect(x + 1, y + 1, 14, 14); } g.strokeStyle = '#111'; g.lineWidth = 3; for (let x = 0; x < cw; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke(); } for (let y = 0; y < ch; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke(); } });
  cell(9, () => { g.fillStyle = '#4a1414'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#2a0a0a'; g.fillRect(0, 170, cw, 86); g.fillStyle = '#c8a050'; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 60, 40, 40, 70); g.fillStyle = '#e8d8a0'; g.font = 'bold 20px Georgia'; g.fillText('NOW SHOWING', 50, 30); });
  cell(10, () => { g.fillStyle = '#6a6858'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#4a4a3a'; g.fillRect(20, 140, 120, 60); g.fillStyle = '#2a2a2a'; g.fillRect(170, 40, 70, 180); g.fillStyle = '#ddd'; for (let i = 0; i < 9; i++) g.fillRect(30 + (i % 3) * 36, 40 + Math.floor(i / 3) * 28, 28, 20); g.fillStyle = '#b22'; g.fillRect(30, 40, 28, 20); });
  cell(11, () => books('#5a4a3a'));
  cell(12, () => { g.fillStyle = '#3a3630'; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 5; i++) { g.fillStyle = '#6a4020'; g.beginPath(); g.ellipse(30 + i * 45, 80, 14, 22, 0, 0, 7); g.fill(); g.fillRect(27 + i * 45, 20, 6, 50); } for (let i = 0; i < 4; i++) { g.fillStyle = '#222'; g.fillRect(20 + i * 58, 150, 50, 40); g.fillStyle = '#3a5a6a'; g.fillRect(25 + i * 58, 155, 40, 30); } });
  cell(13, () => { g.fillStyle = '#4a5a48'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#2a2a20'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(10 + i * 17, 230); g.lineTo(14 + i * 17, 10); g.stroke(); } g.fillStyle = '#c84'; g.fillRect(140, 160, 90, 60); g.fillStyle = '#ddd'; g.font = 'bold 16px Georgia'; g.fillText('LIVE BAIT', 145, 195); });
  cell(14, () => { g.fillStyle = '#3c4048'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#1a1c20'; g.fillRect(20, 120, 216, 80); for (let i = 0; i < 20; i++) { g.fillStyle = pick(['#d33', '#3d3', '#ddd', '#da3']); g.fillRect(30 + (i % 10) * 20, 130 + Math.floor(i / 10) * 20, 6, 6); } g.fillStyle = '#c22'; g.fillRect(100, 40, 70, 26); g.fillStyle = '#fff'; g.font = 'bold 18px Georgia'; g.fillText('ON AIR', 104, 60); });
  cell(15, () => { shelves('#a8876a', ['#d9b98a', '#a8704a', '#e8d8b8', '#c89a6a', '#f0e0c0'], 3); g.fillStyle = '#e8e0d0'; g.fillRect(10, 170, cw - 20, 60); });
  tileDraw(g, NZ.fine, W, 4, 0.08, 'overlay');
  const t = toTex(c, { srgb: true, repeat: false }); return t;
}

function buildTextures() {
  const S = P().tex;
  TEX.asphalt = makeAsphalt(S);
  TEX.concrete = makeConcrete(S);
  TEX.siding = makeSiding(S);
  TEX.brick = makeBrick(S);
  TEX.wood = makeWood(S / 2);
  TEX.bark = makeBark(S / 2);
  TEX.ground = makeGround(S);
  TEX.gravel = makeGravel(S / 2);
  TEX.roof = makeRoof(S / 2);
  TEX.needles = makeNeedles();
  TEX.glow = makeGlowSprite();
  TEX.interiors = makeInteriors();
}

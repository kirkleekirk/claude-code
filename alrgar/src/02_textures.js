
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
  ag.fillStyle = '#7d6c58'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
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
function makeGround(S) { // forest floor / lawn / mossy verge (tinted further by vertex colour): needles, grass blades, October leaf litter, damp soil
  const a = mkCanvas(S), ag = a.getContext('2d'), h = mkCanvas(S), hg = h.getContext('2d'), r = mulberry32(4040), k = S / 1024;
  ag.fillStyle = '#5b5640'; ag.fillRect(0, 0, S, S); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  tileDraw(ag, NZ.mid, S, 1, 0.4, 'overlay'); tileDraw(hg, NZ.mid, S, 2, 0.5, 'overlay');
  // big soft patches: damp dark soil, pale dry straw
  for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, rad = (40 + r() * 110) * k, dark = r() < 0.55; wrapped(S, x, y, rad, (xx, yy) => { const gr = ag.createRadialGradient(xx, yy, 0, xx, yy, rad); const c = dark ? '36,30,20' : '150,138,86'; gr.addColorStop(0, `rgba(${c},${dark ? 0.34 : 0.26})`); gr.addColorStop(1, `rgba(${c},0)`); ag.fillStyle = gr; ag.fillRect(xx - rad, yy - rad, rad * 2, rad * 2); }); }
  // needles and twigs
  for (let i = 0; i < S * 9; i++) { const x = r() * S, y = r() * S, l = (3 + r() * 9) * k, an = r() * Math.PI; const c = r(); ag.strokeStyle = c < 0.5 ? rgba(118, 78, 44, 0.6) : c < 0.8 ? rgba(78, 66, 44, 0.55) : rgba(160, 130, 86, 0.5); ag.lineWidth = Math.max(1, S / 900);
    ag.beginPath(); ag.moveTo(x, y); ag.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ag.stroke(); }
  // moss clumps
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, rad = (8 + r() * 40) * k; wrapped(S, x, y, rad, (xx, yy) => { const gr = ag.createRadialGradient(xx, yy, 0, xx, yy, rad); gr.addColorStop(0, rgba(84, 108, 44, 0.6)); gr.addColorStop(1, rgba(84, 108, 44, 0)); ag.fillStyle = gr; ag.fillRect(xx - rad, yy - rad, rad * 2, rad * 2);
    const gh = hg.createRadialGradient(xx, yy, 0, xx, yy, rad); gh.addColorStop(0, rgba(200, 200, 200, 0.5)); gh.addColorStop(1, rgba(200, 200, 200, 0)); hg.fillStyle = gh; hg.fillRect(xx - rad, yy - rad, rad * 2, rad * 2); }); }
  // grass blades: short strokes in greens and straw, leaning mostly upright
  for (let i = 0; i < S * 5; i++) { const x = r() * S, y = r() * S, l = (4 + r() * 9) * k, an = -Math.PI / 2 + (r() - 0.5) * 1.5, t = r();
    ag.strokeStyle = t < 0.3 ? rgba(52, 76, 32, 0.6) : t < 0.6 ? rgba(88, 112, 46, 0.55) : t < 0.8 ? rgba(122, 120, 62, 0.5) : rgba(150, 138, 84, 0.45); ag.lineWidth = Math.max(1, 1.6 * k);
    ag.beginPath(); ag.moveTo(x, y); ag.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ag.stroke(); }
  // fallen leaves (bigleaf maple and alder, October): flat ochre, orange and brown flecks, a few with a pale midrib
  for (let i = 0; i < 520; i++) { const x = r() * S, y = r() * S, rad = (3 + r() * 6) * k, t = r(), col = t < 0.3 ? [176, 128, 44] : t < 0.55 ? [186, 96, 34] : t < 0.8 ? [118, 76, 42] : [196, 166, 56], v = 0.75 + r() * 0.4, rot = r() * 3.1;
    wrapped(S, x, y, rad + 1, (xx, yy) => { ag.fillStyle = rgba(col[0] * v, col[1] * v, col[2] * v, 0.78); ag.beginPath(); ag.ellipse(xx, yy, rad, rad * (0.5 + r() * 0.3), rot, 0, 7); ag.fill();
      hg.fillStyle = 'rgba(190,190,190,0.5)'; hg.beginPath(); hg.ellipse(xx, yy, rad, rad * 0.6, rot, 0, 7); hg.fill(); }); }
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
// Fir bough card: RGBA, one drooping frond (woody stem, alternate side twigs, dense needles). Dark inside, pale yellow-green new growth at the tips.
function makeNeedles(W = 512, H = 256) {
  const c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(2024), k = W / 512;
  g.clearRect(0, 0, W, H); g.lineCap = 'round';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const DK = [30, 46, 28], MD = [50, 82, 40], TP = [108, 142, 66];
  const needle = (x, y, ang, l, t, w) => {
    const v = 0.72 + r() * 0.5, cc = mix(mix(DK, MD, Math.min(1, t * 1.6)), TP, Math.max(0, (t - 0.72) / 0.28) * (0.55 + r() * 0.45));
    g.strokeStyle = `rgb(${cc[0] * v | 0},${cc[1] * v | 0},${cc[2] * v | 0})`; g.lineWidth = w * k;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l + l * 0.18); g.stroke();
  };
  // a needled twig: gravity bends it down; needles sweep forward from both sides of the stem
  const twig = (x0, y0, a, len, nl, perStep, wood, sag) => {
    const steps = Math.max(5, Math.round(len / (3.0 * k))), pts = []; let x = x0, y = y0, ang = a;
    for (let i = 0; i <= steps; i++) { pts.push([x, y, ang]); x += Math.cos(ang) * len / steps; y += Math.sin(ang) * len / steps; ang += (Math.PI / 2 - ang) * sag; }
    g.strokeStyle = 'rgb(58,42,28)'; g.lineWidth = wood * k; g.beginPath(); pts.forEach(([qx, qy], i) => (i ? g.lineTo(qx, qy) : g.moveTo(qx, qy))); g.stroke();
    for (let i = 1; i < pts.length; i++) { const [qx, qy, qa] = pts[i], t = i / pts.length, L = nl * k * (1.0 - 0.4 * t) * (0.8 + r() * 0.4);
      for (let j = 0; j < perStep; j++) for (const side of [-1, 1]) needle(qx + (r() - 0.5) * 2 * k, qy + (r() - 0.5) * 2 * k, qa + side * (0.7 + r() * 0.55), L, t, 1.1 + r() * 0.7); }
    return pts;
  };
  // main stem with alternate lateral twigs: an elliptical spray, fullest about a third of the way out and tapering to a fine tip (so the silhouette is feathery, not a plank)
  const main = twig(6 * k, H * 0.5, 0.0, W * 0.93, 8, 2, 3.0, 0.0);
  for (let i = 3; i < main.length - 1; i++) {
    const [qx, qy, qa] = main[i], t = i / main.length; if (i % 2) continue;
    const env = Math.pow(Math.sin(Math.min(1, 0.1 + t * 0.9) * Math.PI), 0.85);
    for (const side of [-1, 1]) { const ll = (H * (side < 0 ? 0.33 : 0.38) * env + 6 * k) * (0.82 + r() * 0.34); twig(qx, qy, qa + side * (0.9 + r() * 0.3), ll, 9, 2, 1.5, side < 0 ? 0.004 : 0.018); }
  }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeGlowSprite() { // soft radial glow for lamp halos and light pools
  const S = 128, c = mkCanvas(S), g = c.getContext('2d'); const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); const t = toTex(c, { repeat: false, aniso: false }); return t;
}

// Window interiors atlas: 4 x 4 back-wall variants for interior mapping
// 0 general store, 1 hardware, 2 bar, 3 office, 4 vacant, 5 apartment, 6 video, 7 laundromat/pharmacy,
// 8 stained glass, 9 theatre lobby, 10 sheriff, 11 library, 12 pawn, 13 bait and tackle, 14 radio station, 15 bakery,
// 16 pizza parlor, 17 TV and radio repair, 18 fire station bay, 19 post office, 20 bus depot, 21 savings and loan, 22 barber,
// 23 florist, 24 optometrist, 25 realty and insurance, 26 newspaper, 27 sporting goods, 28 auto parts, 29 fabric, 30 pharmacy, 31 salon
// (the atlas is 8 x 4; the window shader reads it that way)
function makeInteriors() {
  const W = 2048, H = 1024, c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(606);
  const cw = W / 8, ch = H / 4;
  const cell = (i, fn) => { g.save(); g.translate((i % 8) * cw, Math.floor(i / 8) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); fn(); g.restore(); };
  const RC = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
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

  // ---- 16..31: the shops that used to borrow somebody else's room
  cell(16, () => { RC(0, 0, cw, ch, '#7c2c24'); g.fillStyle = 'rgba(30,10,8,0.35)'; for (let y = 8; y < 170; y += 14) g.fillRect(0, y, cw, 1.5); for (let y = 0; y < 170; y += 14) for (let x = (y / 14 % 2) * 10; x < cw; x += 20) g.fillRect(x, y, 1.5, 14);
    RC(0, 168, cw, 88, '#e4e0d2'); g.strokeStyle = 'rgba(120,116,100,0.5)'; g.lineWidth = 1; for (let x = 0; x < cw; x += 14) { g.beginPath(); g.moveTo(x, 168); g.lineTo(x, ch); g.stroke(); } for (let y = 168; y < ch; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke(); }
    RC(30, 66, 92, 102, '#5a3a2c'); g.fillStyle = '#1a0c08'; g.beginPath(); g.moveTo(46, 168); g.lineTo(46, 120); g.arc(76, 120, 30, Math.PI, 0); g.lineTo(106, 168); g.fill();
    const og = g.createRadialGradient(76, 152, 4, 76, 142, 42); og.addColorStop(0, '#ffd070'); og.addColorStop(0.5, '#ee6a1a'); og.addColorStop(1, 'rgba(120,30,8,0)'); g.fillStyle = og; g.fillRect(46, 100, 60, 68);
    RC(142, 44, 92, 80, '#26302a'); RC(142, 44, 92, 4, '#6a4a2a'); RC(142, 120, 92, 4, '#6a4a2a'); g.fillStyle = '#ece4cc'; g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.fillText('PIZZA', 188, 68); g.fillStyle = 'rgba(236,228,204,0.75)'; for (let i = 0; i < 5; i++) { g.fillRect(150, 78 + i * 9, 50 + (i % 2) * 14, 2.5); g.fillRect(212, 78 + i * 9, 14, 2.5); }
    RC(0, 160, cw, 10, '#6a4a2c'); for (let x = 0; x < cw; x += 12) RC(x, 170, 12, 12, (x / 12) % 2 ? '#b0221c' : '#ece4d4'); RC(0, 182, cw, 24, '#3a2a20');
    g.fillStyle = '#c8c8c0'; g.beginPath(); g.ellipse(176, 158, 26, 5, 0, 0, 7); g.fill(); g.fillStyle = '#d6a040'; g.beginPath(); g.ellipse(176, 156, 21, 3.6, 0, 0, 7); g.fill(); });
  cell(17, () => { RC(0, 0, cw, ch, '#4e4c44'); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 10; y < ch; y += 12) for (let x = 10; x < cw; x += 12) g.fillRect(x, y, 2, 2);
    RC(10, 94, cw - 20, 5, '#2c2018'); for (let i = 0; i < 6; i++) { const x = 16 + i * 38, hh = 22 + (i % 3) * 5; RC(x, 94 - hh, 32, hh, pick(['#7a5030', '#c8c0a8', '#2a2a2a', '#8a3a22'])); g.fillStyle = '#1a1410'; g.beginPath(); g.arc(x + 11, 94 - hh / 2, 6, 0, 7); g.fill(); RC(x + 20, 94 - hh + 6, 8, 3, '#d8c890'); RC(x + 20, 94 - hh + 12, 8, 3, '#d8c890'); }
    RC(10, 152, cw - 20, 5, '#2c2018');
    for (let i = 0; i < 4; i++) { const x = 14 + i * 58, y = 102; RC(x, y, 50, 50, '#3a2a1c'); RC(x + 4, y + 4, 36, 40, '#141414'); const m = i % 3;
      if (m === 0) ['#d8d8d8', '#d8d020', '#20c8c8', '#20c820', '#c820c8', '#c82020', '#2020c8'].forEach((cc, k) => RC(x + 5 + k * 5, y + 5, 5, 38, cc));
      else if (m === 1) { RC(x + 5, y + 5, 34, 38, '#6a7078'); for (let k = 0; k < 70; k++) RC(x + 5 + r() * 34, y + 5 + r() * 38, 2, 2, pick(['#eee', '#888', '#bbb', '#444'])); }
      else { RC(x + 5, y + 5, 34, 38, '#5a7a9a'); g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(x + 22, y + 24, 13, 0, 7); g.fill(); g.fillStyle = '#303030'; g.beginPath(); g.arc(x + 22, y + 24, 8, 0, 7); g.fill(); }
      g.fillStyle = '#8a7a5a'; g.beginPath(); g.arc(x + 45, y + 14, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(x + 45, y + 24, 2.5, 0, 7); g.fill(); }
    RC(10, 192, cw - 20, 44, '#5a4028'); RC(24, 176, 70, 18, '#24282a'); g.strokeStyle = '#8a9aa0'; g.lineWidth = 1.5; g.beginPath(); g.arc(44, 185, 5, 0, 7); g.stroke(); RC(120, 172, 46, 22, '#2a2e2c'); RC(126, 176, 34, 12, '#1a3a2a'); for (let i = 0; i < 5; i++) RC(180 + i * 8, 180, 5, 14, '#c8b070'); });
  cell(18, () => { RC(0, 0, cw, ch, '#8c8c84'); g.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 0; y < ch; y += 16) g.fillRect(0, y, cw, 1.5);
    RC(36, 62, 184, 118, '#a81e1a'); RC(36, 62, 184, 8, '#c4302a'); RC(52, 78, 152, 38, '#161a1e'); RC(52, 78, 152, 8, 'rgba(120,150,170,0.28)'); RC(70, 124, 116, 38, '#2a2a2a'); g.fillStyle = '#b8bcc0'; for (let y = 126; y < 160; y += 5) g.fillRect(72, y, 112, 2.5);
    for (const x of [56, 200]) { g.fillStyle = '#e8d890'; g.beginPath(); g.arc(x, 142, 9, 0, 7); g.fill(); g.strokeStyle = '#8a8a86'; g.lineWidth = 2; g.stroke(); }
    RC(36, 164, 184, 14, '#c8c8c0'); RC(96, 168, 64, 6, '#1a1a1a'); RC(96, 50, 64, 10, '#7a2020'); RC(100, 52, 14, 6, '#e03030'); RC(142, 52, 14, 6, '#e8e8e8');
    RC(8, 52, 20, 126, '#3a3a36'); g.fillStyle = '#d8b820'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(18, 74 + i * 38, 9, 7, 0, Math.PI, 0); g.fill(); RC(9, 74 + i * 38, 18, 3, '#8a7410'); }
    RC(232, 52, 18, 126, '#3a3a36'); g.fillStyle = '#c07a20'; for (let i = 0; i < 3; i++) RC(236, 64 + i * 38, 10, 28, i % 2 ? '#1a1a1a' : '#6a5a20'); RC(0, 196, cw, 60, '#4a4a46'); g.strokeStyle = '#c0b040'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 214); g.quadraticCurveTo(80, 236, 160, 210); g.stroke(); });
  cell(19, () => { RC(0, 0, cw, ch, '#5a4a3a'); RC(0, 0, cw, 40, '#2a3a52'); g.fillStyle = '#d8d0b8'; g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.fillText('U.S. MAIL', 128, 26);
    for (let row = 0; row < 7; row++) for (let col = 0; col < 12; col++) { const x = 14 + col * 19, y = 52 + row * 20; RC(x, y, 17, 18, '#8a6a2a'); RC(x + 1, y + 1, 15, 16, pick(['#b8923a', '#c4a04a', '#a88430'])); g.fillStyle = '#4a3a18'; g.beginPath(); g.arc(x + 8.5, y + 8, 2.5, 0, 7); g.fill(); RC(x + 5, y + 13, 7, 1.5, '#4a3a18'); }
    RC(0, 196, cw, 60, '#6a5a44'); RC(150, 178, 86, 24, '#c8c0a8'); g.fillStyle = '#d8d0b8'; g.beginPath(); g.moveTo(24, 168); g.lineTo(24, 206); g.lineTo(34, 206); g.lineTo(34, 168); g.fill(); });
  cell(20, () => { RC(0, 0, cw, ch, '#788a98'); RC(0, 160, cw, 96, '#4a4238'); RC(20, 40, 104, 90, '#171a1c'); g.fillStyle = 'rgba(240,236,220,0.85)'; for (let i = 0; i < 8; i++) { g.fillRect(28, 56 + i * 10, 22, 4); g.fillRect(58, 56 + i * 10, 26, 4); g.fillRect(94, 56 + i * 10, 20, 4); } g.fillStyle = '#e8c840'; g.font = 'bold 12px Georgia'; g.textAlign = 'left'; g.fillText('DEPARTURES', 28, 52);
    RC(148, 56, 84, 64, '#e0d49a'); RC(148, 56, 84, 5, '#4a3a1a'); RC(148, 120, 84, 8, '#4a3a2a'); RC(170, 98, 40, 6, '#4a3a2a'); RC(16, 144, 100, 40, '#8a5a2c'); RC(16, 144, 100, 7, '#a8743a'); for (let i = 0; i < 5; i++) RC(20 + i * 20, 150, 3, 30, '#5a3a1c'); RC(150, 150, 28, 54, '#a02a22'); RC(154, 156, 20, 22, '#e8e0cc'); });
  cell(21, () => { RC(0, 0, cw, ch, '#5a4632'); g.fillStyle = 'rgba(20,12,6,0.4)'; for (let x = 0; x < cw; x += 32) g.fillRect(x, 0, 2, 170); RC(0, 168, cw, 88, '#8a867a'); RC(0, 120, cw, 8, '#2a2418');
    for (let i = 0; i < 4; i++) { const x = 18 + i * 56; RC(x, 70, 46, 54, '#e4d8aa'); RC(x, 70, 46, 4, '#5a4a20'); g.strokeStyle = '#b8923a'; g.lineWidth = 2.5; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x + 4 + k * 6.3, 76); g.lineTo(x + 4 + k * 6.3, 126); g.stroke(); } RC(x + 8, 128, 30, 4, '#b8923a'); }
    g.fillStyle = '#c4a448'; g.font = 'bold 14px Georgia'; g.textAlign = 'center'; g.fillText('SAVINGS', 128, 52); RC(0, 128, cw, 40, '#a8a498'); g.fillStyle = '#30583a'; g.beginPath(); g.moveTo(20, 150); g.lineTo(34, 130); g.lineTo(48, 150); g.fill(); RC(32, 130, 4, 20, '#c4a448'); });
  cell(22, () => { RC(0, 0, cw, ch, '#8aa0a8'); const mg = g.createLinearGradient(0, 40, 0, 150); mg.addColorStop(0, '#c0d4da'); mg.addColorStop(0.5, '#9ab0b8'); mg.addColorStop(1, '#6a828c'); g.fillStyle = mg; g.fillRect(16, 40, cw - 32, 112); g.strokeStyle = '#2a2a28'; g.lineWidth = 4; g.strokeRect(16, 40, cw - 32, 112); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(60, 44); g.lineTo(40, 148); g.moveTo(170, 44); g.lineTo(150, 148); g.stroke();
    RC(16, 150, cw - 32, 8, '#3a2a1c'); for (let i = 0; i < 9; i++) RC(26 + i * 24, 132 + (i % 2) * 4, 8, 18, pick(['#3a7ac8', '#38a86a', '#c85a3a', '#e8e0c8'])); for (const x of [58, 160]) { RC(x, 170, 44, 28, '#a02a22'); RC(x + 4, 150, 36, 24, '#b8322a'); RC(x + 18, 198, 8, 26, '#c8c8c4'); RC(x + 6, 222, 32, 6, '#2a2a28'); }
    g.save(); g.beginPath(); g.rect(226, 56, 22, 100); g.clip(); for (let y = 0; y < 150; y += 14) { g.fillStyle = '#c82a2a'; g.beginPath(); g.moveTo(226, 56 + y); g.lineTo(248, 70 + y); g.lineTo(248, 82 + y); g.lineTo(226, 68 + y); g.fill(); g.fillStyle = '#2a4a9a'; g.beginPath(); g.moveTo(226, 63 + y); g.lineTo(248, 77 + y); g.lineTo(248, 82 + y); g.lineTo(226, 68 + y); g.fill(); } g.restore(); });
  cell(23, () => { RC(0, 0, cw, ch, '#bccab0'); RC(0, 150, cw, 106, '#6a5a48'); g.fillStyle = 'rgba(60,110,50,0.6)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(24 + i * 34, 52, 8, 26, (i % 2 ? 0.5 : -0.5), 0, 7); g.fill(); }
    for (let t = 0; t < 3; t++) { RC(14, 84 + t * 44, cw - 28, 5, '#4a3a28'); for (let i = 0; i < 7; i++) { const x = 20 + i * 33, y = 84 + t * 44; RC(x, y - 14, 22, 14, '#8a8a84'); for (let k = 0; k < 5; k++) { g.fillStyle = pick(['#d8404a', '#f0c030', '#f0f0e8', '#b050c0', '#f08aa0', '#e87020']); g.beginPath(); g.arc(x + 4 + k * 3.4, y - 20 - (k % 2) * 5, 6, 0, 7); g.fill(); } g.fillStyle = 'rgba(40,100,40,0.7)'; g.fillRect(x + 8, y - 22, 2, 10); } }
    RC(0, 150, cw, 14, '#a8a89c'); });
  cell(24, () => { RC(0, 0, cw, ch, '#b8b4a2'); RC(88, 46, 80, 106, '#f0eee4'); RC(88, 46, 80, 4, '#2a2a2a'); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; [['E', 34], ['F P', 26], ['T O Z', 19], ['L P E D', 14], ['P E C F D', 10], ['E D F C Z P', 7]].forEach(([t, sz], i) => { g.font = `bold ${sz}px Georgia`; g.fillText(t, 128, 70 + i * 17 - (i > 3 ? 0 : 0)); });
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) { const x = 14 + col * 17, y = 54 + row * 28; RC(x, y, 14, 3, '#3a3a38'); g.strokeStyle = '#2a2a28'; g.lineWidth = 1.2; g.strokeRect(x + 0.5, y + 3, 5, 5); g.strokeRect(x + 7.5, y + 3, 5, 5); }
    RC(180, 150, 56, 30, '#4a5a68'); RC(196, 110, 22, 40, '#707880'); RC(182, 110, 50, 12, '#3a4048'); RC(0, 196, cw, 60, '#6a6252'); });
  cell(25, () => { RC(0, 0, cw, ch, '#cdc6b0'); RC(18, 44, 110, 90, '#8fb2a0'); g.fillStyle = '#6a98c4'; g.beginPath(); g.moveTo(18, 100); g.quadraticCurveTo(50, 80, 70, 110); g.quadraticCurveTo(90, 126, 128, 100); g.lineTo(128, 134); g.lineTo(18, 134); g.fill(); g.fillStyle = '#c0a870'; g.fillRect(60, 56, 40, 30); g.strokeStyle = '#6a5a3a'; g.lineWidth = 3; g.strokeRect(18, 44, 110, 90); for (const [x, y] of [[44, 70], [92, 98], [30, 112], [112, 62]]) { g.fillStyle = '#c0242a'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) { const x = 142 + col * 31, y = 46 + row * 48; RC(x, y, 27, 42, '#f2eee0'); RC(x + 2, y + 2, 23, 18, pick(['#7aa05a', '#a8845a', '#7a90b0'])); RC(x + 8, y + 8, 11, 9, '#d8c8a8'); RC(x + 3, y + 24, 21, 2, '#4a4a46'); RC(x + 3, y + 29, 16, 2, '#4a4a46'); RC(x + 3, y + 34, 18, 2, '#4a4a46'); }
    RC(0, 170, cw, 86, '#5c4a38'); RC(20, 160, 74, 14, '#7a6048'); g.fillStyle = '#2a5a3a'; g.beginPath(); g.ellipse(176, 150, 14, 8, 0, Math.PI, 0); g.fill(); RC(175, 150, 3, 22, '#2a2a28'); });
  cell(26, () => { RC(0, 0, cw, ch, '#5a584e'); RC(14, 74, 108, 112, '#2a2c2e'); g.fillStyle = '#6a6c6e'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(40 + (i % 2) * 52, 100 + Math.floor(i / 2) * 50, 17, 0, 7); g.fill(); } RC(24, 140, 88, 8, '#8a8c8e'); RC(14, 74, 108, 6, '#c8a020');
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) { const x = 140 + col * 32, y = 48 + row * 66; RC(x, y, 28, 58, '#e8e2d0'); RC(x + 3, y + 4, 22, 5, '#1a1a1a'); g.fillStyle = 'rgba(30,28,24,0.6)'; for (let k = 0; k < 8; k++) g.fillRect(x + 3, y + 14 + k * 5, 22 - (k % 3) * 4, 2); RC(x + 3, y + 14, 8, 8, '#8a8a84'); }
    RC(0, 196, cw, 60, '#4a4036'); RC(20, 168, 70, 22, '#3a3a38'); RC(30, 160, 50, 10, '#b8b8b0'); });
  cell(27, () => { RC(0, 0, cw, ch, '#9a7a50'); g.fillStyle = 'rgba(60,36,14,0.35)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * cw, r() * 190, 5 + r() * 6, 2 + r() * 3, 0, 0, 7); g.fill(); }
    RC(104, 84, 48, 36, '#5a3a22'); g.strokeStyle = '#d8ccae'; g.lineWidth = 3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(128 + sd * 14, 84); g.quadraticCurveTo(128 + sd * 40, 70, 128 + sd * 34, 40); g.moveTo(128 + sd * 28, 66); g.lineTo(128 + sd * 46, 62); g.moveTo(128 + sd * 34, 50); g.lineTo(128 + sd * 52, 44); g.stroke(); } g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(128, 112, 14, 22, 0, 0, 7); g.fill();
    g.strokeStyle = '#2a2018'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(16 + i * 14, 60); g.lineTo(60 + i * 8, 170); g.stroke(); } g.strokeStyle = '#d8d0b8'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(180 + i * 9, 40); g.lineTo(184 + i * 9, 180); g.stroke(); }
    for (let i = 0; i < 4; i++) RC(14 + i * 26, 150, 22, 40, pick(['#4a5a30', '#8a3a22', '#2a3a4a', '#6a5a2a'])); RC(0, 196, cw, 60, '#5a4026'); });
  cell(28, () => { RC(0, 0, cw, ch, '#6a6e6c'); g.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 8; y < ch; y += 12) for (let x = 8; x < cw; x += 12) g.fillRect(x, y, 2, 2);
    for (let t = 0; t < 3; t++) { RC(10, 100 + t * 44, cw - 20, 5, '#2a2a28'); for (let x = 16; x < cw - 28; x += 18 + r() * 8) { const hh = 16 + r() * 14; RC(x, 100 + t * 44 - hh, 14 + r() * 8, hh, pick(['#c82a22', '#202020', '#e2b820', '#2a58a8', '#e8e4dc', '#2a7a3a'])); } }
    for (let i = 0; i < 3; i++) { g.fillStyle = '#161616'; g.beginPath(); g.ellipse(34, 214 - i * 18, 28, 12, 0, 0, 7); g.fill(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.ellipse(34, 208 - i * 18, 22, 8, 0, 0, 7); g.fill(); } RC(150, 168, 86, 30, '#2a2c2a'); RC(160, 174, 28, 14, '#8a9a60'); RC(196, 174, 28, 14, '#c8b840'); RC(0, 196, cw, 60, '#464644'); });
  cell(29, () => { RC(0, 0, cw, ch, '#d8d0c2'); for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) { const x = 14 + col * 33, y = 50 + row * 46; RC(x, y, 31, 44, '#8a7458'); for (let k = 0; k < 3; k++) { RC(x + 3, y + 3 + k * 13, 25, 11, pick(['#c83a4a', '#3a6ab0', '#e0b030', '#3a9a5a', '#8a3ab0', '#f0e8d8', '#e87a2a'])); RC(x + 3, y + 3 + k * 13, 25, 2, 'rgba(255,255,255,0.3)'); } }
    for (let i = 0; i < 9; i++) { g.fillStyle = pick(['#c8403a', '#3a60b0', '#e8e0c0', '#3a8a5a']); g.beginPath(); g.ellipse(24 + i * 24, 196, 9, 12, 0, 0, 7); g.fill(); } RC(0, 210, cw, 46, '#6a5a48'); });
  cell(30, () => { RC(0, 0, cw, ch, '#dcdcd0'); RC(0, 0, cw, 36, '#2a6a4a'); g.fillStyle = '#f0f0e8'; g.fillRect(12, 8, 8, 22); g.fillRect(6, 15, 20, 8); g.font = 'bold 18px Georgia'; g.textAlign = 'center'; g.fillText('Rx', 128, 26);
    for (let t = 0; t < 4; t++) { RC(14, 78 + t * 28, 150, 3, '#8a8a80'); for (let x = 18; x < 160; x += 11) { const hh = 12 + r() * 6; RC(x, 78 + t * 28 - hh, 8, hh, '#c07a22'); RC(x, 78 + t * 28 - hh, 8, 3, '#e8e8e0'); } }
    RC(178, 46, 58, 128, '#c4c4b8'); for (let t = 0; t < 4; t++) for (let k = 0; k < 2; k++) RC(184 + k * 26, 52 + t * 30, 22, 24, pick(['#d0404a', '#3a7ab8', '#e8c030', '#e8e0d0'])); RC(0, 180, cw, 76, '#6a6a60'); RC(10, 170, 156, 12, '#a8a498'); });
  cell(31, () => { RC(0, 0, cw, ch, '#c8a0b0'); RC(0, 160, cw, 96, '#3a3238'); for (let i = 0; i < 3; i++) { const x = 14 + i * 78; const mg = g.createLinearGradient(0, 48, 0, 130); mg.addColorStop(0, '#d8e4e8'); mg.addColorStop(1, '#8aa0aa'); g.fillStyle = mg; g.fillRect(x, 48, 66, 84); g.strokeStyle = '#e8d8e0'; g.lineWidth = 3; g.strokeRect(x, 48, 66, 84); RC(x, 132, 66, 6, '#4a3a42'); RC(x + 8, 120, 6, 12, '#e84a8a'); RC(x + 30, 118, 8, 14, '#4ab8c8'); RC(x + 50, 122, 6, 10, '#f0e050'); RC(x + 8, 160, 50, 22, '#2a2a30'); RC(x + 24, 180, 8, 22, '#b8b8b8'); }
    g.fillStyle = '#c8c8d0'; g.beginPath(); g.ellipse(226, 100, 16, 22, 0, Math.PI, 0); g.fill(); RC(210, 100, 32, 40, '#a8a8b2'); RC(224, 140, 4, 40, '#8a8a92'); });
  tileDraw(g, NZ.fine, W, 4, 0.08, 'overlay');
  const t = toTex(c, { srgb: true, repeat: false }); return t;
}

function buildTextures() {   // scanned surfaces when they are packed in this file (02a_assets.js), otherwise the drawn ones above
  const S = P().tex;
  const SG = Math.max(S, 1024);   // the ground and the road fill half the frame: they stay sharp on every preset
  TEX.asphalt = SCAN.asphalt || makeAsphalt(SG);
  TEX.concrete = SCAN.concrete || makeConcrete(S);
  TEX.cement = SCAN.cement || TEX.concrete;
  TEX.siding = SCAN.siding || makeSiding(S);
  TEX.brick = SCAN.brick || makeBrick(S);
  TEX.wood = SCAN.wood || makeWood(S / 2);
  TEX.bark = SCAN.bark || makeBark(S / 2);
  TEX.barkmoss = SCAN.barkmoss || TEX.bark;
  TEX.ground = SCAN.grass || makeGround(SG);
  TEX.gravel = SCAN.gravel || makeGravel(S / 2);
  TEX.roof = SCAN.roof || makeRoof(S / 2);
  TEX.rock = SCAN.rock || TEX.concrete;
  TEX.needles = makeNeedles();
  TEX.glow = makeGlowSprite();
  TEX.interiors = makeInteriors();
}

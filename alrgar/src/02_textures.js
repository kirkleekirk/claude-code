
// =====================================================================================
// ASSETS — procedural textures (no downloads needed; tileable, PBR-style map sets)
// =====================================================================================
const TEX = {};
let MAX_ANISO = 1;
function mkCanvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function makeEndGrain(S = 256) {   // a sawn log seen end-on: growth rings, the dark heart, checks where it dried, a rim of bark
  const c = mkCanvas(S), g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data, r = mulberry32(77), checks = Array.from({ length: 8 }, () => [r() * 6.283, 0.4 + r() * 0.5, 0.012 + r() * 0.022]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1, rr = Math.hypot(u, v), a = Math.atan2(v, u), q = rr * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7 + 2)), n = fbm(u * 4 + 9, v * 4, 3, 78), late = smooth(0.35, 1, 0.5 + 0.5 * Math.sin(q * 132 * (1 + 0.25 * q) + n * 5)), i = (y * S + x) * 4;
    let k = 0.84 + 0.34 * n - 0.26 * late + 0.05 * Math.sin((u * 0.5 + v) * 60), heart = 1 - smooth(0.45, 0.62, q + (n - 0.5) * 0.2); let R = lerp(158, 132, heart) * k, G = lerp(134, 98, heart) * k, B = lerp(104, 70, heart) * k;
    for (const [ca, len, w] of checks) { let da = Math.abs(((a - ca - 0.12 * Math.sin(q * 7 + ca)) % 6.2832 + 9.4248) % 6.2832 - 3.1416) * rr; if (q < len && da < w * (1 - q / len) + 0.004) { R *= 0.3; G *= 0.28; B *= 0.26; } }
    if (q > 0.915) { const b = 0.7 + 0.6 * n; R = 62 * b; G = 50 * b; B = 40 * b; } else if (q > 0.895) { R *= 0.55; G *= 0.5; B *= 0.45; }
    d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return toTex(c, { srgb: true, repeat: false });
}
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

function makeFlake(S = 512) {   // old steelwork, two metres across: the rust itself in the colour, how soon the paint lets go at each spot in the alpha
  const field = (p, seed) => { const a = new Float32Array(p * p), r = mulberry32(seed); for (let i = 0; i < a.length; i++) a[i] = r(); return (u, v) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const q = (m, n) => a[(n % p) * p + (m % p)]; return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); }; };
  const N = [6, 13, 29, 61, 127].map((p, i) => field(p, 911 + i * 7)), W = [0.3, 0.26, 0.2, 0.14, 0.1], c = mkCanvas(S), hc = mkCanvas(S), g = c.getContext('2d'), q = hc.getContext('2d'), A = g.createImageData(S, S), B = q.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, n = N.map((f) => f(u, v)); let h = 0; n.forEach((k, i) => { h += k * W[i]; }); h = clamp((h - 0.5) * 2.3 + 0.5, 0, 1); const m = clamp(n[2] * 0.5 + n[4] * 0.5, 0, 1), d = clamp(n[1] * 0.6 + n[3] * 0.4, 0, 1), i = (y * S + x) * 4, e = 0.72 + 0.5 * m;
    A.data[i] = lerp(74, 146, d) * e; A.data[i + 1] = lerp(46, 82, d) * e; A.data[i + 2] = lerp(34, 46, d) * e; A.data[i + 3] = 128 + h * 127; const k = lerp(0.3 + 0.3 * m, 0.72 + 0.04 * m, smooth(0.3, 0.36, h)) * 255; B.data[i] = B.data[i + 1] = B.data[i + 2] = k; B.data[i + 3] = 255; }
  g.putImageData(A, 0, 0); q.putImageData(B, 0, 0); const t = { map: toTex(c, { srgb: true }), normalMap: toTex(normalFromHeight(hc, 1.5)) }; t.map.repeat.set(0.5, 0.5); t.normalMap.repeat.set(0.5, 0.5); return t;
}
function buildTextures() {   // scanned surfaces when they are packed in this file (02a_assets.js), otherwise the drawn ones above
  const S = P().tex;
  const SG = Math.max(S, 1024);   // the ground and the road fill half the frame: they stay sharp on every preset
  TEX.asphalt = SCAN.asphalt || makeAsphalt(SG);
  TEX.concrete = SCAN.concrete || makeConcrete(S);
  TEX.cement = SCAN.cement || TEX.concrete;
  TEX.siding = SCAN.siding || makeSiding(S);
  TEX.shingle = SCAN.shingle || TEX.siding;
  TEX.brick = SCAN.brick || makeBrick(S);
  TEX.wood = SCAN.wood || makeWood(S / 2);
  TEX.bark = SCAN.bark || makeBark(S / 2);
  TEX.barkmoss = SCAN.barkmoss || TEX.bark;
  TEX.ground = SCAN.grass || makeGround(SG);
  TEX.gravel = SCAN.gravel || makeGravel(S / 2);
  TEX.roof = SCAN.roof || makeRoof(S / 2);
  TEX.rock = SCAN.rock || TEX.concrete;
  TEX.logEnd = { map: makeEndGrain(P().tex < 1024 ? 128 : 256) };
  TEX.deck = SCAN.deck || TEX.wood;     // planks lying across a pier
  TEX.iron = SCAN.iron || TEX.roof;     // corrugated iron
  TEX.rust = SCAN.rust || TEX.concrete; // plate gone to rust
  TEX.steel = makeFlake(P().tex < 1024 ? 256 : 512);   // painted steel, rusting through
  TEX.needles = makeNeedles();
  TEX.glow = makeGlowSprite();
}

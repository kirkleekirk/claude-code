
// =====================================================================================
// PACKED ASSETS — free scans, people and recordings that travel inside this file.
// The build turns every file in assets/ into a plain-text script node (data-asset="tex/brick"), 13 bits to two signs (tools/pack92.py), or base64 where there is no Python. Never write a closing script tag in these sources, not even in a comment.
// Sources and licences: assets/CREDITS.md. Anything missing or undecodable falls back to the drawn textures and synthesised sound.
// =====================================================================================
const PACK = {};
if (QS.get('pack') !== '0') for (const n of document.querySelectorAll('script[data-asset]')) PACK[n.dataset.asset] = n;
const SIGN92 = (() => { const t = new Uint8Array(128); let k = 0; for (let c = 33; c < 127; c++) if (c !== 38 && c !== 60) t[c] = k++; return t; })();
function packBytes(name) {   // decodes once, then frees the text
  const n = PACK[name]; if (!n) return null; delete PACK[name]; const s = n.textContent; n.remove();
  if (!n.dataset.n) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; }
  const a = new Uint8Array(+n.dataset.n), T = SIGN92, m = s.length; let acc = 0, bits = 0, o = 0;   // two signs hold 13 bits, the lowest first
  for (let i = 0; i < m; i += 2) { acc |= (T[s.charCodeAt(i)] + 92 * T[s.charCodeAt(i + 1)]) << bits; bits += 13; do { a[o++] = acc; acc >>>= 8; bits -= 8; } while (bits > 7); }
  return a;
}
async function packImage(name, { flip = true, width = 0, quality = 'high' } = {}) {   // -> ImageBitmap (rows already flipped for WebGL) or null
  const b = packBytes(name); if (!b) return null;
  const blob = new Blob([b], { type: 'image/webp' }), o = { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (width) { o.resizeWidth = width; o.resizeQuality = quality; }
  try { return await createImageBitmap(blob, o); } catch (e) { try { const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); URL.revokeObjectURL(im.src); const w = width || im.naturalWidth, h = Math.round(w * im.naturalHeight / im.naturalWidth), c = mkCanvas(w, h), g = c.getContext('2d'); if (flip) { g.translate(0, h); g.scale(1, -1); } g.drawImage(im, 0, 0, w, h); return c; } catch (e2) { console.warn('asset ' + name + ' could not be decoded'); return null; } }
}
function bitmapTex(bm, { srgb = true, repeat = true } = {}) {
  const t = new THREE.Texture(bm); t.flipY = false; t.premultiplyAlpha = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
// NAME_n files hold three grey panels stacked (normal x, normal y, roughness). They become one RGB texture here: x, y, roughness; wetMat rebuilds z.
function panelTex(bm) {
  const w = bm.width, h = Math.round(bm.height / 3), c = mkCanvas(w, h * 3), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); const d = g.getImageData(0, 0, w, h * 3).data, o = new Uint8Array(w * h * 4), k = w * h * 4;
  // the bitmap is flipped, so the panels come bottom first: roughness, normal y, normal x
  for (let i = 0; i < k; i += 4) { o[i] = d[i + 2 * k]; o[i + 1] = d[i + k]; o[i + 2] = d[i]; o[i + 3] = 255; }
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, MAX_ANISO); t.needsUpdate = true; t.userData.packedN = true; if (bm.close) bm.close(); return t;
}
const SCAN = {};   // name -> { map, normalMap, gain } once loaded
// Calibration. A scan is a photograph and most are darker than the thing itself, while a colour in this code means "this is how bright the surface is". So every scan carries its measured average (linear light)
// and the brightness it should have under a white tint. neutral: how much of the scan's own hue is taken out, for surfaces whose tint names the finished colour (wood, roofing, paint).
const SCAN_CAL = { asphalt: [0.051, 0.051, 0.048, 0.11, 0], concrete: [0.195, 0.185, 0.159, 0.3, 0], cement: [0.182, 0.171, 0.147, 0.27, 0], gravel: [0.106, 0.096, 0.078, 0.2, 0], grass: [0.097, 0.107, 0.034, 0.12, 0.22], duff: [0.084, 0.065, 0.027, 0.09, 0],
  sand: [0.181, 0.163, 0.122, 0.25, 0], rock: [0.106, 0.107, 0.085, 0.2, 0], brick: [0.125, 0.046, 0.031, 0.125, 0.2], bark: [0.071, 0.049, 0.033, 0.13, 0], barkmoss: [0.08, 0.076, 0.037, 0.11, 0],
  wood: [0.132, 0.105, 0.072, 0.95, 0.75], roof: [0.065, 0.065, 0.054, 0.95, 0.7], siding: [0.455, 0.444, 0.434, 0.8, 0], shingle: [0.452, 0.445, 0.432, 0.8, 0], deck: [0.149, 0.133, 0.105, 0.17, 0], iron: [0.246, 0.2465, 0.2465, 0.21, 0], rust: [0.128, 0.056, 0.027, 0.08, 0] };
function scanGain(name, target, neutral) {   // -> [r, g, b] multipliers
  const c = SCAN_CAL[name]; if (!c) return null; const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], t = target ?? c[3], n = neutral ?? c[4]; return [0, 1, 2].map((k) => t / L * (1 + (L / c[k] - 1) * n));
}
async function loadScans(onProgress) {
  const small = P().tex < 1024, half = { bark: 512, barkmoss: 512, iron: 512, rust: 512 }, halfN = ['siding', 'shingle', 'brick', 'deck', 'iron', 'rust'];
  const names = ['asphalt', 'concrete', 'cement', 'siding', 'shingle', 'brick', 'wood', 'roof', 'gravel', 'grass', 'duff', 'sand', 'bark', 'barkmoss', 'rock', 'deck', 'iron', 'rust']; let done = 0;
  await Promise.all(names.map(async (k) => {
    try {
      const [a, b] = await Promise.all([packImage('tex/' + k, { width: small ? half[k] || 0 : 0 }), packImage('tex/' + k + '_n', { width: small && halfN.includes(k) ? 512 : 0 })]);
      if (a && b) SCAN[k] = { map: bitmapTex(a), normalMap: panelTex(b), scan: k };
    } catch (e) { console.warn('scan ' + k, e.message); }
    if (onProgress) onProgress(++done / names.length);
  }));
  for (const k of ['fir', 'maple', 'under', 'bush', 'thicket']) try { const b = await packImage('tex/' + k); if (b) { SCAN[k] = bitmapTex(b, { repeat: false }); SCAN[k].wrapS = SCAN[k].wrapT = THREE.ClampToEdgeWrapping; } } catch (e) { console.warn('scan ' + k, e.message); }
  try { SCAN.becky = await packImage('tex/becky', { flip: false }); } catch (e) { }
  try { const w = await packImage('tex/wear_n'); if (w) SCAN.wear = panelTex(w); } catch (e) { console.warn('scan wear', e.message); }
}

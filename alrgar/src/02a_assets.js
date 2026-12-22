
// =====================================================================================
// PACKED ASSETS — free scans, people and recordings that travel inside this file.
// build.sh turns every file in assets/ into a plain-text script node (data-asset="tex/brick") holding base64. Never write a closing script tag in these sources, not even in a comment.
// Sources and licences: assets/CREDITS.md. Anything missing or undecodable falls back to the drawn textures and synthesised sound.
// =====================================================================================
const PACK = {};
if (QS.get('pack') !== '0') for (const n of document.querySelectorAll('script[data-asset]')) PACK[n.dataset.asset] = n;
function packBytes(name) {   // decodes once, then frees the base64 text
  const n = PACK[name]; if (!n) return null; delete PACK[name];
  const s = n.textContent; n.remove(); let a;
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const b = atob(s); a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a;
}
async function packImage(name, { flip = true, width = 0 } = {}) {   // -> ImageBitmap (rows already flipped for WebGL) or null
  const b = packBytes(name); if (!b) return null;
  const blob = new Blob([b], { type: 'image/webp' }), o = { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (width) { o.resizeWidth = width; o.resizeQuality = 'high'; }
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
const SCAN = {};   // name -> { map, normalMap } once loaded
async function loadScans(onProgress) {
  const small = P().tex < 1024, half = { siding: 0, brick: 0, bark: 512, barkmoss: 512, roof: 0 };
  const names = ['asphalt', 'concrete', 'cement', 'siding', 'brick', 'wood', 'roof', 'gravel', 'grass', 'duff', 'sand', 'bark', 'barkmoss', 'rock']; let done = 0;
  await Promise.all(names.map(async (k) => {
    try {
      const [a, b] = await Promise.all([packImage('tex/' + k, { width: small ? half[k] || 0 : 0 }), packImage('tex/' + k + '_n', { width: small && (k === 'siding' || k === 'brick') ? 512 : 0 })]);
      if (a && b) SCAN[k] = { map: bitmapTex(a), normalMap: panelTex(b), scan: true };
    } catch (e) { console.warn('scan ' + k, e.message); }
    if (onProgress) onProgress(++done / names.length);
  }));
  for (const k of ['fir', 'maple', 'under']) try { const b = await packImage('tex/' + k); if (b) { SCAN[k] = bitmapTex(b, { repeat: false }); SCAN[k].wrapS = SCAN[k].wrapT = THREE.ClampToEdgeWrapping; } } catch (e) { console.warn('scan ' + k, e.message); }
  try { const w = await packImage('tex/wear_n'); if (w) SCAN.wear = panelTex(w); } catch (e) { console.warn('scan wear', e.message); }
}

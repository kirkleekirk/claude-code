// Image and media helpers (browser only): decoding, sizes, thumbnails,
// pixel samples for the story builder and gentle downscaling of huge images.

export async function decodeImage(blob) {
  if (typeof createImageBitmap === 'function' && !/svg/.test(blob.type)) {
    try {
      return await createImageBitmap(blob);
    } catch (e) {
      /* fall back to an <img> (e.g. some SVGs) */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    // SVGs without a size decode as 0×0 in some browsers
    if (!img.naturalWidth) {
      img.width = 1920;
      img.height = 1080;
    }
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

const sizeOf = (img) => ({ w: img.naturalWidth || img.width, h: img.naturalHeight || img.height });

export async function imageSize(blob) {
  const img = await decodeImage(blob);
  const s = sizeOf(img);
  if (img.close) img.close();
  return s;
}

function canvas(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

async function canvasBlob(c, type, quality) {
  if (c.convertToBlob) return c.convertToBlob({ type, quality });
  return new Promise((r) => c.toBlob(r, type, quality));
}

/** RGBA pixels of the image scaled to fit maxSide (for analysis). */
export async function samplePixels(blob, maxSide = 96) {
  const img = await decodeImage(blob);
  const { w, h } = sizeOf(img);
  const k = Math.min(1, maxSide / Math.max(w, h));
  const sw = Math.max(1, Math.round(w * k));
  const sh = Math.max(1, Math.round(h * k));
  const c = canvas(sw, sh);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, sw, sh);
  const data = ctx.getImageData(0, 0, sw, sh).data;
  if (img.close) img.close();
  return { data, w: sw, h: sh, srcW: w, srcH: h };
}

/** A small preview image (data: URL) for project cards. */
export async function thumbnail(blob, maxW = 480, maxH = 270) {
  const img = await decodeImage(blob);
  const { w, h } = sizeOf(img);
  const k = Math.max(maxW / w, maxH / h);
  const c = canvas(maxW, maxH);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#16141f';
  ctx.fillRect(0, 0, maxW, maxH);
  ctx.drawImage(img, (maxW - w * k) / 2, (maxH - h * k) / 2, w * k, h * k);
  if (img.close) img.close();
  const out = await canvasBlob(c, 'image/jpeg', 0.78);
  return blobToDataURL(out);
}

export function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

let webpOk = null;
async function canEncodeWebp() {
  if (webpOk != null) return webpOk;
  try {
    const b = await canvasBlob(canvas(2, 2), 'image/webp', 0.8);
    webpOk = !!b && b.type === 'image/webp';
  } catch (e) {
    webpOk = false;
  }
  return webpOk;
}

/**
 * Shrinks images that are far bigger than the game can show (keeps the
 * original otherwise). Returns { blob, w, h, ext, changed }.
 */
export async function optimizeImage(blob, ext, maxW = 3840, maxH = 3840) {
  if (/^(svg|gif)$/.test(ext)) {
    const s = await imageSize(blob).catch(() => ({ w: 0, h: 0 }));
    return { blob, w: s.w, h: s.h, ext, changed: false };
  }
  const img = await decodeImage(blob);
  const { w, h } = sizeOf(img);
  const k = Math.min(1, maxW / w, maxH / h);
  const huge = blob.size > 6 * 1024 * 1024;
  if (k >= 1 && !huge) {
    if (img.close) img.close();
    return { blob, w, h, ext, changed: false };
  }
  const nw = Math.round(w * k), nh = Math.round(h * k);
  const c = canvas(nw, nh);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, nw, nh);
  if (img.close) img.close();
  const webp = await canEncodeWebp();
  const type = webp ? 'image/webp' : ext === 'png' ? 'image/png' : 'image/jpeg';
  const out = await canvasBlob(c, type, 0.9);
  if (!out || out.size >= blob.size) return { blob, w, h, ext, changed: false };
  return { blob: out, w: nw, h: nh, ext: type === 'image/webp' ? 'webp' : type === 'image/png' ? 'png' : 'jpg', changed: true };
}

/** A square app icon (PNG) cut from any image, with optional padding/background. */
export async function squareIcon(blob, size, { padding = 0, background = null, fit = 'cover' } = {}) {
  const img = await decodeImage(blob);
  const { w, h } = sizeOf(img);
  const c = canvas(size, size);
  const ctx = c.getContext('2d');
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
  }
  const inner = size * (1 - padding * 2);
  const k = fit === 'contain' ? Math.min(inner / w, inner / h) : Math.max(inner / w, inner / h);
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.beginPath();
  ctx.rect(size * padding, size * padding, inner, inner);
  ctx.clip();
  ctx.drawImage(img, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k);
  ctx.restore();
  if (img.close) img.close();
  return canvasBlob(c, 'image/png');
}

/** Duration (seconds) of an audio or video file, or 0 if unknown. */
export function mediaDuration(blob, kind = 'audio') {
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    const url = URL.createObjectURL(blob);
    const done = (v) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    el.preload = 'metadata';
    el.onloadedmetadata = () => done(isFinite(el.duration) ? el.duration : 0);
    el.onerror = () => done(0);
    setTimeout(() => done(0), 4000);
    el.src = url;
  });
}

// The story builder's "eyes": looks at a picture (offline, on this device)
// and works out what it probably is — a background, a character sprite, a CG
// or a UI image — plus its colours and mood words ("night", "sunset", "green")
// that help match pictures to scenes. Pure functions on pixel data, so they
// can be tested without a browser.
import { words, EXPRESSIONS, normalizeExpression } from './text.js';

const BG_WORDS = new Set(
  ('bg background backdrop backgrounds scene scenery room bedroom kitchen bathroom classroom class school hallway corridor street road city town ' +
    'park forest woods wood beach sea ocean shore sky cafe coffee shop store market house home apartment office station train bus car library garden field meadow ' +
    'mountain lake river castle village rooftop roof interior exterior int ext inside outside living hall lobby church temple shrine hospital bar club ' +
    'restaurant alley bridge space ship lab laboratory dungeon cave desert snow winter summer spring autumn fall night day evening morning sunset sunrise dusk dawn ' +
    'landscape view background1 background2 stage arena gym pool playground cafeteria canteen dorm basement attic yard backyard porch balcony window')
    .split(' ')
);
const CG_WORDS = new Set('cg cgs event events ending endings kiss hug illustration illust art gallery memory flashback cutscene still'.split(' '));
const UI_WORDS = new Set('ui icon icons button buttons logo frame textbox box cursor arrow badge emblem sticker item items gui hud'.split(' '));
const TITLE_WORDS = new Set('title cover keyart key menu splash poster thumbnail'.split(' '));
const SPRITE_WORDS = new Set('char chara character sprite sprites portrait pose body face bust fullbody full half tachie standing stand'.split(' '));

// ------------------------------------------------------------------ colour maths

export function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let hue;
  if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) hue = (b - r) / d + 2;
  else hue = (r - g) / d + 4;
  return [hue * 60, s, l];
}

export const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

const HUE_NAMES = [
  [15, 'red'], [40, 'orange'], [65, 'yellow'], [160, 'green'], [195, 'cyan'], [255, 'blue'], [290, 'purple'], [335, 'pink'], [360, 'red'],
];
export function hueName(h) {
  for (const [limit, name] of HUE_NAMES) if (h < limit) return name;
  return 'red';
}

const isSkin = (h, s, l) => h >= 8 && h <= 40 && s >= 0.18 && s <= 0.75 && l >= 0.45 && l <= 0.88;

// ------------------------------------------------------------------ analysis

/**
 * Features of an RGBA sample { data, w, h, srcW, srcH }.
 */
export function analyzePixels({ data, w, h, srcW = w, srcH = h }) {
  const n = w * h;
  let transparent = 0, edge = 0, edgeTransparent = 0;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  let lumSum = 0, satSum = 0, warmSum = 0, opaque = 0;
  let topBlue = 0, topCount = 0, white = 0, dark = 0;
  const hues = {};
  const satHues = {};
  const buckets = new Map();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      const onEdge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      if (onEdge) edge++;
      if (a < 24) {
        transparent++;
        if (onEdge) edgeTransparent++;
        continue;
      }
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const [hh, s, l] = rgbToHsl(r, g, b);
      opaque++;
      lumSum += lum;
      satSum += s;
      warmSum += (r - b) / 255;
      if (l > 0.86 && s < 0.25) white++;
      if (lum < 0.18) dark++;
      if (y < h * 0.35) {
        topCount++;
        if (hh >= 180 && hh <= 250 && s > 0.2 && l > 0.35) topBlue++;
      }
      if (s > 0.22 && l > 0.12 && l < 0.92) {
        const name = hueName(hh);
        hues[name] = (hues[name] || 0) + 1;
        if (!isSkin(hh, s, l)) satHues[name] = (satHues[name] || 0) + 1;
      }
      // coarse colour buckets (4 bits/channel) for the palette
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      let bk = buckets.get(key);
      if (!bk) buckets.set(key, (bk = { n: 0, r: 0, g: 0, b: 0, skin: 0 }));
      bk.n++;
      bk.r += r;
      bk.g += g;
      bk.b += b;
      if (isSkin(hh, s, l)) bk.skin++;
    }
  }
  const op = Math.max(1, opaque);
  const palette = mergePalette([...buckets.values()], op);
  const hueShare = {};
  for (const [k, v] of Object.entries(hues)) hueShare[k] = v / op;
  const f = {
    w: srcW,
    h: srcH,
    aspect: srcW / Math.max(1, srcH),
    transparent: transparent / n,
    edgeTransparent: edgeTransparent / Math.max(1, edge),
    bbox: maxX < 0 ? null : { x: minX / w, y: minY / h, w: (maxX - minX + 1) / w, h: (maxY - minY + 1) / h },
    brightness: lumSum / op,
    saturation: satSum / op,
    warmth: warmSum / op,
    white: white / op,
    dark: dark / op,
    skyBlue: topBlue / Math.max(1, topCount),
    hues: hueShare,
    palette,
    accent: accentColor(palette, satHues, op),
  };
  f.tags = moodTags(f);
  return f;
}

function mergePalette(buckets, total) {
  buckets.sort((a, b) => b.n - a.n);
  const out = [];
  for (const bk of buckets.slice(0, 48)) {
    const c = [bk.r / bk.n, bk.g / bk.n, bk.b / bk.n];
    const near = out.find((o) => Math.abs(o.c[0] - c[0]) + Math.abs(o.c[1] - c[1]) + Math.abs(o.c[2] - c[2]) < 60);
    if (near) {
      const t = near.n + bk.n;
      near.c = near.c.map((v, i) => (v * near.n + c[i] * bk.n) / t);
      near.n = t;
      near.skin += bk.skin;
    } else out.push({ c, n: bk.n, skin: bk.skin });
  }
  out.sort((a, b) => b.n - a.n);
  return out.slice(0, 6).map((o) => ({ hex: toHex(...o.c), share: o.n / total, skin: o.skin / o.n > 0.5 }));
}

/** The most characterful colour (e.g. hair or clothes for a sprite). */
function accentColor(palette, satHues, total) {
  let best = null, bestScore = 0;
  for (const p of palette) {
    if (p.skin) continue;
    const r = parseInt(p.hex.slice(1, 3), 16), g = parseInt(p.hex.slice(3, 5), 16), b = parseInt(p.hex.slice(5, 7), 16);
    const [, s, l] = rgbToHsl(r, g, b);
    if (l < 0.12 || l > 0.93) continue;
    const score = p.share * (0.25 + s) * (l > 0.25 && l < 0.8 ? 1.3 : 0.8);
    if (score > bestScore) {
      bestScore = score;
      best = p.hex;
    }
  }
  return best || (palette[0] && palette[0].hex) || '#8b7cf6';
}

function moodTags(f) {
  const t = new Set();
  const hue = (name) => f.hues[name] || 0;
  if (f.brightness < 0.28) t.add('dark');
  if (f.brightness < 0.3 && (hue('blue') + hue('purple') > 0.15 || f.warmth < 0)) t.add('night');
  if (f.brightness > 0.58) t.add('bright');
  if (f.brightness > 0.5 && f.skyBlue > 0.3) {
    t.add('day');
    t.add('sky');
    t.add('outside');
  }
  if (hue('orange') + hue('red') + hue('pink') > 0.3 && f.brightness > 0.25 && f.brightness < 0.7 && f.skyBlue < 0.3) t.add('warm');
  if ((hue('orange') + hue('pink') > 0.25 || (hue('orange') > 0.12 && hue('purple') > 0.1)) && f.brightness > 0.2 && f.brightness < 0.65) t.add('sunset');
  if (hue('green') > 0.25) {
    t.add('green');
    t.add('nature');
  }
  if (f.white > 0.35 && f.brightness > 0.7) t.add('snow');
  if (hue('blue') + hue('cyan') > 0.35 && f.brightness > 0.4) t.add('blue');
  if (t.has('warm') && !t.has('outside')) t.add('indoor');
  return [...t];
}

// ------------------------------------------------------------------ classification

/** Splits a file name into words: "Mika_Happy-02.png" -> ["mika", "happy", "02"] */
export function fileWords(filename) {
  return words(String(filename || '').replace(/\.[a-z0-9]+$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2'));
}

/**
 * Decides what a picture is. ctx.speakers: known character names (lowercase),
 * ctx.portrait: whether the game is played upright.
 * Returns { kind, confidence, character, expression, tags, reason }.
 */
export function classifyImage(features, filename, ctx = {}) {
  const ws = fileWords(filename);
  const set = new Set(ws);
  const speakers = (ctx.speakers || []).map((s) => s.toLowerCase());
  const has = (dict) => ws.some((w) => dict.has(w));
  const exprWord = ws.find((w) => EXPRESSIONS.has(w));
  const expression = exprWord ? normalizeExpression(exprWord) : '';
  const speaker = findSpeaker(ws, speakers);
  const f = features || null;
  const cutout = f && f.transparent > 0.08 && f.edgeTransparent > 0.45;
  const small = f && f.w < 420 && f.h < 420;
  const tags = new Set((f && f.tags) || []);
  for (const w of ws) if (BG_WORDS.has(w) && !/^bg|background|backdrop|scene$/.test(w)) tags.add(w);

  let kind = 'other', confidence = 0.3, reason = '';
  if (has(CG_WORDS)) [kind, confidence, reason] = ['cg', 0.9, 'the name says CG'];
  else if (has(UI_WORDS) || (small && !cutout && !speaker)) [kind, confidence, reason] = ['ui', has(UI_WORDS) ? 0.85 : 0.5, has(UI_WORDS) ? 'the name says UI' : 'it is small'];
  else if (speaker && (cutout || !f || f.aspect < 1.2)) [kind, confidence, reason] = ['sprite', 0.92, 'named after ' + speaker];
  else if (has(SPRITE_WORDS) || (exprWord && !has(BG_WORDS))) [kind, confidence, reason] = ['sprite', 0.8, 'the name says character'];
  else if (has(BG_WORDS) || set.has('bg')) [kind, confidence, reason] = ['background', 0.9, 'the name says background'];
  else if (has(TITLE_WORDS)) [kind, confidence, reason] = [cutout ? 'ui' : 'background', 0.6, 'title art'];
  else if (cutout) {
    if (small) [kind, confidence, reason] = ['ui', 0.55, 'small cut-out picture'];
    else if (f.aspect < 1.3 && f.bbox && f.bbox.h > 0.45) [kind, confidence, reason] = ['sprite', 0.8, 'cut-out figure with a see-through background'];
    else [kind, confidence, reason] = ['ui', 0.45, 'cut-out picture'];
  } else if (f) {
    const wide = f.aspect >= 1.2;
    if (wide !== !!ctx.portrait || Math.abs(f.aspect - (ctx.portrait ? 0.5625 : 1.7778)) < 0.35) [kind, confidence, reason] = ['background', 0.75, 'fills the screen'];
    else [kind, confidence, reason] = ['cg', 0.45, 'full picture in the other orientation'];
  }
  const character = kind === 'sprite' ? speaker || characterFromWords(ws) : '';
  return { kind, confidence, character, expression: kind === 'sprite' ? expression : '', tags: [...tags], title: has(TITLE_WORDS), reason };
}

function findSpeaker(ws, speakers) {
  if (!speakers.length) return '';
  const joined = ws.join(' ');
  // longest names first so "mary jane" wins over "mary"
  for (const s of [...speakers].sort((a, b) => b.length - a.length)) {
    const sw = words(s).join(' ');
    if (!sw) continue;
    if (joined === sw || joined.startsWith(sw + ' ') || joined.includes(' ' + sw + ' ') || joined.endsWith(' ' + sw)) return s;
  }
  // first name only ("mika" for "Mika Sato")
  for (const s of speakers) {
    const first = words(s)[0];
    if (first && first.length > 2 && ws.includes(first)) return s;
  }
  return '';
}

function characterFromWords(ws) {
  const name = ws.filter((w) => !EXPRESSIONS.has(w) && !SPRITE_WORDS.has(w) && !/^\d+$/.test(w) && !/^(img|image|dsc|pxl|screenshot|photo|pic|copy|final|new|v\d+)$/.test(w));
  return name.length && name.length <= 3 ? name.join(' ') : '';
}

/** Browser helper: analyse an image Blob. */
export async function analyzeImage(blob) {
  const { samplePixels } = await import('../lib/media.js');
  return analyzePixels(await samplePixels(blob, 96));
}

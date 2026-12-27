<script type="module">
// =====================================================================================
// CONFIG
// =====================================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
// The browser's own Math.hypot guards against numbers far beyond any metre, is slow about it and leaves garbage behind at every call. It is asked thousands of times a picture
Math.hypot = (a = 0, b = 0, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);

const BUILD = 'Beta · Alrgar, October 1996';
const QS = new URLSearchParams(location.search);
const TEST_MODE = QS.has('test');
const IS_TOUCH = (navigator.maxTouchPoints || 0) > 0 && matchMedia('(pointer: coarse)').matches;

const PRESETS = {
  low:    { label:'Low (phones)', startDPR:1.35, minDPR:0.8, maxDPR:2.0, refl:0,    ao:false, vol:true, volLights:4, bloomRes:0.4,  rain:4000,  spotPool:4,  pointPool:2, rect:false, shadow:1024, stillShadow:true, nearTrees:64,  midDist:420,  tex:512,  aa:'fxaa', msaa:4, ripples:1 },
  medium: { label:'Medium',       startDPR:1.0, minDPR:0.8, maxDPR:1.5, refl:0.35, ao:false, vol:true, volLights:6, bloomRes:0.5,  rain:9000,  spotPool:6,  pointPool:3, rect:true,  shadow:1024, nearTrees:200, midDist:600,  tex:1024, aa:'fxaa', msaa:4, ripples:2 },
  high:   { label:'High',         startDPR:1.5, minDPR:0.8, maxDPR:1.5, refl:0.5,  ao:true,  vol:true, volLights:8, bloomRes:0.5,  rain:15000, spotPool:8,  pointPool:4, rect:true,  shadow:2048, nearTrees:320, midDist:800,  tex:1024, aa:'smaa', msaa:4, ripples:2 },
  ultra:  { label:'Ultra (trailer)', startDPR:2.0, minDPR:1.0, maxDPR:2.0, refl:0.75, ao:true, vol:true, volLights:8, bloomRes:0.6, rain:24000, spotPool:10, pointPool:5, rect:true, shadow:4096, nearTrees:480, midDist:1100, tex:1024, aa:'smaa', msaa:4, ripples:2 },
};

const SETTINGS = {
  preset: IS_TOUCH ? 'low' : 'high',
  refl: true, ao: false, vol: true, bloom: true, grain: true, sound: true, subs: true, showFps: false,
  vAll: 1, vWorld: 1, vMusic: 1, vVoice: 1, voices: true, bright: 0, look: 1, aimLook: 1, invY: false, subSize: 1,   // 08k_menu.js. Volumes are squared before they reach the ear
};
const SETTINGS0 = { ...SETTINGS };   // voices: spoken lines. It was called speech and stood at off while they still sounded like a machine; a new name, so that everybody hears the new recordings once
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem('alrgar.settings') || '{}')); } catch (e) {}
for (const [k, lo, hi] of [['vAll', 0, 1], ['vWorld', 0, 1], ['vMusic', 0, 1], ['vVoice', 0, 1], ['bright', -1, 1], ['look', 0.2, 3], ['aimLook', 0.2, 3], ['subSize', 0, 3]]) if (!(typeof SETTINGS[k] === 'number' && SETTINGS[k] >= lo && SETTINGS[k] <= hi)) SETTINGS[k] = SETTINGS0[k];   // whatever an old or broken note says
if (!PRESETS[SETTINGS.preset]) SETTINGS.preset = SETTINGS0.preset;
if (QS.get('preset') && PRESETS[QS.get('preset')]) SETTINGS.preset = QS.get('preset');
for (const k of ['refl', 'ao', 'vol', 'bloom', 'grain', 'voices']) if (QS.has(k)) SETTINGS[k] = QS.get(k) !== '0';
const P = () => PRESETS[SETTINGS.preset];

// Shared world constants
const WORLD = {
  waterLevel: -4.5,
  townY: 0,
  mainStreet: { x: 0, z0: -200, z1: 200, roadHalf: 6.0, walkOuter: 9.0, curb: 0.15 },
  crossStreets: [-140, -70, 0, 70, 140],
};

// =====================================================================================
// Math helpers, seeded random, noise
// =====================================================================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let rand = mulberry32(19961012);
const rr = (a, b) => a + (b - a) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];

function hash2(ix, iy, seed = 0) { let h = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed), c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
function fbm(x, y, oct = 4, seed = 0) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, seed + i * 17); n += a; a *= 0.5; f *= 2.03; } return s / n; }
// Periodic value noise for tileable textures (period in lattice cells)
function pnoise(x, y, period, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const m = (v) => ((v % period) + period) % period;
  const a = hash2(m(ix), m(iy), seed), b = hash2(m(ix + 1), m(iy), seed), c = hash2(m(ix), m(iy + 1), seed), d = hash2(m(ix + 1), m(iy + 1), seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
function pfbm(u, v, basePeriod, oct, seed = 0) { let s = 0, a = 0.5, n = 0, p = basePeriod; for (let i = 0; i < oct; i++) { s += a * pnoise(u * p, v * p, p, seed + i * 31); n += a; a *= 0.5; p *= 2; } return s / n; }

const col = (hex) => new THREE.Color(hex);

// =====================================================================================
// Fonts (served from jsDelivr, same CDN as three.js; system fallbacks if blocked)
// =====================================================================================
const FONT_BASE = 'https://cdn.jsdelivr.net/npm/@fontsource/';
const FONTS = [
  ['Yellowtail', 'yellowtail@5.3.1/files/yellowtail-latin-400-normal.woff2', {}],
  ['Bebas Neue', 'bebas-neue@5.3.1/files/bebas-neue-latin-400-normal.woff2', {}],
  ['Rye', 'rye@5.3.1/files/rye-latin-400-normal.woff2', {}],
  ['Reenie Beanie', 'reenie-beanie@5.3.1/files/reenie-beanie-latin-400-normal.woff2', {}],   // Wade's hand
  ['La Belle Aurore', 'la-belle-aurore@5.3.1/files/la-belle-aurore-latin-400-normal.woff2', {}],   // Gus's
  ['EB Garamond', 'eb-garamond@5.3.1/files/eb-garamond-latin-400-normal.woff2', {}],
  ['EB Garamond', 'eb-garamond@5.3.1/files/eb-garamond-latin-400-italic.woff2', { style: 'italic' }],
  ['EB Garamond', 'eb-garamond@5.3.1/files/eb-garamond-latin-600-normal.woff2', { weight: '600' }],
];
async function loadFonts() {
  const jobs = FONTS.map(([fam, file, desc]) => {
    try { const f = new FontFace(fam, `url(${FONT_BASE}${file})`, desc); return f.load().then((ff) => { document.fonts.add(ff); return true; }).catch(() => false); }
    catch (e) { return Promise.resolve(false); }
  });
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 2500))]);
}

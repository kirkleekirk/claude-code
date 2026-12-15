/* Rampart Rumble — core utilities: math, easing, colour, 2D matrices, RNG, pools.
   Everything hangs off the single global RR so classic <script> tags work on file://. */
'use strict';
var RR = window.RR || (window.RR = {});
RR.DATA = RR.DATA || {};

/* ------------------------------------------------------------------ math */
RR.M = (function () {
  const PI = Math.PI, TAU = PI * 2, D2R = PI / 180;
  const M = {
    PI, TAU, D2R,
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    clamp01: v => (v < 0 ? 0 : v > 1 ? 1 : v),
    lerp: (a, b, t) => a + (b - a) * t,
    invLerp: (a, b, v) => (b === a ? 0 : (v - a) / (b - a)),
    remap: (v, a, b, c, d) => c + (d - c) * ((v - a) / (b - a)),
    remapC: (v, a, b, c, d) => c + (d - c) * M.clamp01((v - a) / (b - a)),
    sign: v => (v < 0 ? -1 : 1),
    approach: (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target)),
    wrapAngle: a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; },
    lerpAngle: (a, b, t) => a + M.wrapAngle(b - a) * t,
    dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
    smooth: t => t * t * (3 - 2 * t),
    // frame-rate independent exponential smoothing factor
    damp: (rate, dt) => 1 - Math.exp(-rate * dt),
    deg: d => d * D2R,
  };
  return M;
})();

/* ---------------------------------------------------------------- easing */
RR.Ease = (function () {
  const c1 = 1.70158, c2 = c1 * 1.525, c3 = c1 + 1, c4 = (2 * Math.PI) / 3;
  const E = {
    linear: t => t,
    plant: t => t,               // constant-speed planted-foot travel (lint-allowed)
    hold: t => (t >= 1 ? 1 : 0),
    inQuad: t => t * t,
    outQuad: t => 1 - (1 - t) * (1 - t),
    inOutQuad: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inQuart: t => t * t * t * t,
    outQuart: t => 1 - Math.pow(1 - t, 4),
    inOutQuart: t => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
    inExpo: t => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
    outExpo: t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outSine: t => Math.sin((t * Math.PI) / 2),
    inSine: t => 1 - Math.cos((t * Math.PI) / 2),
    inBack: t => c3 * t * t * t - c1 * t * t,
    outBack: t => 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2),
    outBackBig: t => { const s = 3.2; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    outBackSoft: t => { const s = 0.9; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    inOutBack: t => (t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2),
    outElastic: t => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1),
    outBounce: t => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
    // damped spring settle: overshoots ~12 % then rings out
    spring: t => 1 - Math.exp(-6.5 * t) * Math.cos(t * 9.5),
  };
  E.get = name => E[name] || E.inOutCubic;
  return E;
})();

/* ---------------------------------------------------------------- colour */
RR.Color = (function () {
  const cache = new Map();
  function hexToRgb(hex) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0; const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (s === 0) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }
  const toHex = (r, g, b) => '#' + [r, g, b].map(v => {
    const s = Math.round(RR.M.clamp(v, 0, 255)).toString(16); return s.length < 2 ? '0' + s : s;
  }).join('');
  // rotate hue `h` toward `target` by at most `amt` degrees
  function hueToward(h, target, amt) {
    let d = ((target - h + 540) % 360) - 180;
    return h + RR.M.clamp(d, -amt, amt);
  }
  /** Shading triple per Art Bible §1.2: base / shadow / highlight. Cached. */
  function shade(hex) {
    let c = cache.get(hex);
    if (c) return c;
    const [r, g, b] = hexToRgb(hex);
    const [h, s, l] = rgbToHsl(r, g, b);
    // near-whites shade to a light, nearly neutral grey (the reference's white markings turn
    // pale grey on the side plane); keeping their saturation would turn the shadow tan
    const w = RR.M.clamp01((l - 0.78) / 0.15), ws = w * w * (3 - 2 * w), s1 = Math.min(1, s * 1.08 + 0.02);
    const sh = hslToRgb(hueToward(h, 255, 14), s1 + (Math.min(s1, 0.2) - s1) * ws, l * (0.7 + 0.14 * ws));
    const hi = hslToRgb(hueToward(h, 55, 6), s * 0.9, Math.min(0.97, l + 0.16 + (1 - l) * 0.08));
    const dk = hslToRgb(hueToward(h, 255, 20), Math.min(1, s * 1.1), l * 0.48);
    c = { base: hex, shadow: toHex(...sh), light: toHex(...hi), dark: toHex(...dk) };
    cache.set(hex, c);
    return c;
  }
  function mix(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
  function adjust(hex, dl, ds = 0, dh = 0) {
    const [r, g, b] = hexToRgb(hex); const [h, s, l] = rgbToHsl(r, g, b);
    return toHex(...hslToRgb(h + dh, RR.M.clamp01(s + ds), RR.M.clamp01(l + dl)));
  }
  return { hexToRgb, rgbToHsl, hslToRgb, toHex, shade, mix, rgba, adjust };
})();

/* ------------------------------------------------------- 2D affine matrix
   m = [a, b, c, d, e, f] maps (x, y) -> (a·x + c·y + e, b·x + d·y + f), same as canvas. */
RR.Mat = (function () {
  const make = () => new Float64Array([1, 0, 0, 1, 0, 0]);
  const Mat = {
    make,
    identity(o) { o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 1; o[4] = 0; o[5] = 0; return o; },
    copy(o, m) { o[0] = m[0]; o[1] = m[1]; o[2] = m[2]; o[3] = m[3]; o[4] = m[4]; o[5] = m[5]; return o; },
    set(o, a, b, c, d, e, f) { o[0] = a; o[1] = b; o[2] = c; o[3] = d; o[4] = e; o[5] = f; return o; },
    // o = m · (translate(x,y) · rotate(r) · scale(sx,sy)); safe when o === m
    compose(o, m, x, y, r, sx, sy) {
      const cs = Math.cos(r), sn = Math.sin(r);
      const la = cs * sx, lb = sn * sx, lc = -sn * sy, ld = cs * sy;
      const a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5];
      o[0] = a * la + c * lb; o[1] = b * la + d * lb;
      o[2] = a * lc + c * ld; o[3] = b * lc + d * ld;
      o[4] = a * x + c * y + e; o[5] = b * x + d * y + f;
      return o;
    },
    mul(o, m, n) {
      const a = m[0] * n[0] + m[2] * n[1], b = m[1] * n[0] + m[3] * n[1];
      const c = m[0] * n[2] + m[2] * n[3], d = m[1] * n[2] + m[3] * n[3];
      const e = m[0] * n[4] + m[2] * n[5] + m[4], f = m[1] * n[4] + m[3] * n[5] + m[5];
      o[0] = a; o[1] = b; o[2] = c; o[3] = d; o[4] = e; o[5] = f; return o;
    },
    tx: (m, x, y) => m[0] * x + m[2] * y + m[4],
    ty: (m, x, y) => m[1] * x + m[3] * y + m[5],
    // rotation (radians) of the local x axis in world space
    angle: m => Math.atan2(m[1], m[0]),
    scaleOf: m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])),
    invertVec(m, x, y, out) { // inverse of the linear part applied to a vector
      const det = m[0] * m[3] - m[1] * m[2] || 1e-9;
      out[0] = (m[3] * x - m[2] * y) / det; out[1] = (-m[1] * x + m[0] * y) / det; return out;
    },
  };
  return Mat;
})();

/* ------------------------------------------------------------------ RNG */
RR.Rng = function (seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  const r = {
    next() { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
    range(a, b) { return a + (b - a) * r.next(); },
    int(a, b) { return Math.floor(a + (b - a + 1) * r.next()); },
    pick(arr) { return arr[Math.floor(r.next() * arr.length)]; },
    chance(p) { return r.next() < p; },
    sign() { return r.next() < 0.5 ? -1 : 1; },
    seed(v) { s = (v >>> 0) || 1; },
  };
  return r;
};
RR.rng = RR.Rng(Date.now() & 0xffffffff);      // gameplay randomness
RR.R = (a, b) => a + (b - a) * Math.random();   // cosmetic-only randomness

/* --------------------------------------------------------------- pooling */
RR.Pool = function (factory, size) {
  const items = []; for (let i = 0; i < size; i++) { const o = factory(); o.alive = false; items.push(o); }
  let cursor = 0;
  return {
    items,
    spawn() {
      for (let i = 0; i < items.length; i++) {
        const o = items[(cursor + i) % items.length];
        if (!o.alive) { cursor = (cursor + i + 1) % items.length; o.alive = true; return o; }
      }
      // pool exhausted: recycle the oldest slot (never allocate in-frame)
      const o = items[cursor]; cursor = (cursor + 1) % items.length; o.alive = true; return o;
    },
    each(fn) { for (let i = 0; i < items.length; i++) if (items[i].alive) fn(items[i]); },
    clear() { for (let i = 0; i < items.length; i++) items[i].alive = false; },
    count() { let n = 0; for (let i = 0; i < items.length; i++) if (items[i].alive) n++; return n; },
  };
};

/* -------------------------------------------------------------- springs */
RR.Spring = {
  // critically-tunable 1D spring state {x, v}; k stiffness (per frame²), d damping (0..1 retained)
  step(s, target, k, d) { s.v = (s.v + (target - s.x) * k) * d; s.x += s.v; return s.x; },
  make(x = 0) { return { x, v: 0 }; },
};

/* --------------------------------------------------------------- globals */
RR.INK = '#24181a';
RR.LIGHT = { x: -0.55, y: -0.83 }; // world-space direction toward the light (Art Bible §1.2)
RR.W = 1920; RR.H = 1080;          // logical resolution
RR.FPS = 60; RR.DT = 1 / 60;
RR.LINE = { outer: 6, part: 3.5, detail: 2.5 };
RR.PCOL = ['#e2413a', '#3d7be0', '#5cb83a', '#f5b52e']; // player 1-4 colours (tags, HUD, rings)

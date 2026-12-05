/* THE JUPITER 2011 INCIDENT — core: namespace, math helpers, noise, settings, save data */
(function () {
  'use strict';
  const JI = (window.JI = window.JI || {});

  JI.W = 480;
  JI.H = 270;

  const U = (JI.util = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    smooth: (t) => t * t * (3 - 2 * t),
    rand: (a = 0, b = 1) => a + Math.random() * (b - a),
    irand: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    angDiff(a, b) {
      let d = (b - a) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return d;
    },
    // deterministic RNG (mulberry32)
    rng(seed) {
      let s = seed >>> 0;
      return function () {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    hash2(x, y, seed) {
      let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    },
    // value noise, optionally periodic in x (period px)
    vnoise(x, y, seed, px) {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      let x0 = xi, x1 = xi + 1;
      if (px) {
        x0 = ((x0 % px) + px) % px;
        x1 = ((x1 % px) + px) % px;
      }
      const a = U.hash2(x0, yi, seed), b = U.hash2(x1, yi, seed);
      const c = U.hash2(x0, yi + 1, seed), d = U.hash2(x1, yi + 1, seed);
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    },
    fbm(x, y, oct, seed, px) {
      let s = 0, amp = 0.5, f = 1, n = 0;
      for (let i = 0; i < oct; i++) {
        s += amp * U.vnoise(x * f, y * f, seed + i * 31, px ? px * f : 0);
        n += amp;
        amp *= 0.5;
        f *= 2;
      }
      return s / n;
    },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  });

  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch (e) {
      return {};
    }
  }
  function store(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      /* private mode etc. */
    }
  }

  JI.settings = Object.assign(
    { sens: 1, vol: 0.8, reduceFlash: false, story: false, invertY: false },
    load('ji2011_settings')
  );
  JI.saveSettings = () => store('ji2011_settings', JI.settings);

  JI.save = Object.assign(
    { unlocked: 1, snacks: [], endings: [], flashbackSeen: false, finished: false },
    load('ji2011_save')
  );
  JI.saveProgress = () => store('ji2011_save', JI.save);

  JI.params = new URLSearchParams(location.search);
  JI.DEBUG = JI.params.has('debug');
  JI.FAST = JI.params.has('fast'); // speeds up text/waits (testing)
})();

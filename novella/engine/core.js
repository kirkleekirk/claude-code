// Novella engine core: namespace, small utilities and shared constants.
// The engine is a set of classic scripts that attach to globalThis.Novella,
// so a finished game is just HTML + one JS file and runs anywhere (even file://).
(function (G) {
  'use strict';
  const NV = (G.Novella = G.Novella || {});
  NV.version = '1.0.0';

  const U = {};

  U.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.num = (v, def = 0) => {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : def;
  };

  const ALPHA = 'abcdefghijklmnopqrstuvwxyz0123456789';
  U.uid = (n = 10) => {
    let bytes = null;
    try {
      bytes = G.crypto.getRandomValues(new Uint8Array(n));
    } catch (e) {
      bytes = null;
    }
    let s = '';
    for (let i = 0; i < n; i++) s += ALPHA[(bytes ? bytes[i] : Math.floor(Math.random() * 256)) % 36];
    return s;
  };

  /** FNV-1a hash of a string, as 8 hex chars. */
  U.hash = (str) => {
    let h = 0x811c9dc5;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  };

  U.clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

  const MEDIA_EXT = /\.(png|jpe?g|webp|gif|svg|avif|bmp|mp3|ogg|oga|opus|wav|m4a|aac|flac|weba|mp4|webm|ogv|mov|m4v|html?)$/i;
  U.stripExt = (s) => String(s || '').replace(MEDIA_EXT, '');

  /** Canonical asset / tag name: "Eileen_Happy.png" -> "eileen happy". */
  U.normName = (s) =>
    U.stripExt(String(s == null ? '' : s))
      .toLowerCase()
      .replace(/[_\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  /** "1.5s" -> 1.5, "300ms" -> 0.3, "2" -> 2 (seconds). Returns def when not a duration. */
  U.parseDuration = (v, def = null) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : def;
    const m = /^\s*(\d*\.?\d+)\s*(ms|s|sec|secs|seconds?)?\s*$/i.exec(String(v == null ? '' : v));
    if (!m) return def;
    const n = parseFloat(m[1]);
    return m[2] && m[2].toLowerCase() === 'ms' ? n / 1000 : n;
  };
  U.isDurationToken = (t) => /^\d*\.?\d+(ms|s)?$/i.test(String(t || ''));

  const NAMED_COLORS = new Set(
    'black white red green blue yellow orange purple pink gray grey brown cyan magenta gold silver navy teal maroon olive lime aqua fuchsia violet indigo crimson coral salmon tomato orchid plum lavender beige ivory khaki turquoise transparent'.split(' ')
  );
  U.isColor = (s) => {
    s = String(s || '').trim().toLowerCase();
    if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(s)) return true;
    if (/^(rgb|rgba|hsl|hsla)\(.+\)$/.test(s)) return true;
    return NAMED_COLORS.has(s);
  };

  U.escapeHtml = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** Optimal string alignment distance (Levenshtein + adjacent swaps). */
  U.editDistance = (a, b) => {
    a = String(a);
    b = String(b);
    const n = a.length;
    const m = b.length;
    if (!n) return m;
    if (!m) return n;
    const d = [];
    for (let i = 0; i <= n; i++) d.push(new Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) d[i][0] = i;
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[n][m];
  };

  /** Closest candidate to word (case-insensitive), or null if nothing is close. */
  U.suggest = (word, candidates) => {
    const w = String(word || '').toLowerCase();
    if (!w) return null;
    let best = null;
    let bestD = Infinity;
    for (const c of candidates || []) {
      const cl = String(c).toLowerCase();
      if (cl === w) return c;
      const d = U.editDistance(w, cl);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    const limit = Math.max(1, Math.floor(w.length / 3));
    return bestD <= limit ? best : null;
  };

  /** Python-style truthiness: empty strings, lists and objects are false. */
  U.truthy = (v) => {
    if (Array.isArray(v)) return v.length > 0;
    if (v && typeof v === 'object') return Object.keys(v).length > 0;
    return !!v;
  };

  /**
   * Tiny DOM builder: el('div.box#main', { text, html, style, dataset, onclick, ...attrs }, children)
   */
  U.el = (spec, attrs, children) => {
    const m = /^([a-z0-9-]*)/i.exec(spec);
    const node = document.createElement(m[1] || 'div');
    const rest = spec.slice(m[1].length);
    const re = /([.#])([^.#]+)/g;
    let p;
    while ((p = re.exec(rest))) {
      if (p[1] === '.') node.classList.add(p[2]);
      else node.id = p[2];
    }
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'class') node.className += (node.className ? ' ' : '') + v;
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    if (children != null) {
      for (const c of [].concat(children)) {
        if (c == null || c === false) continue;
        node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
      }
    }
    return node;
  };

  U.nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  U.sleep = (sec) => new Promise((r) => setTimeout(r, Math.max(0, sec * 1000)));

  /** "30%" of total, "120px", or a bare number (percent for numbers <= 100? no: bare numbers are percent). */
  U.toPx = (v, total, def) => {
    if (v == null || v === '') return (def / 100) * total;
    if (typeof v === 'number') return (v / 100) * total;
    const s = String(v).trim();
    const m = /^(-?\d*\.?\d+)\s*(px|%)?$/i.exec(s);
    if (!m) return (def / 100) * total;
    const n = parseFloat(m[1]);
    return m[2] && m[2].toLowerCase() === 'px' ? n : (n / 100) * total;
  };

  U.isTouch = () => !!(G.matchMedia && G.matchMedia('(pointer: coarse)').matches);

  // ------------------------------------------------------------------ events

  class Emitter {
    constructor() {
      this._ev = Object.create(null);
    }
    on(type, fn) {
      (this._ev[type] || (this._ev[type] = [])).push(fn);
      return () => this.off(type, fn);
    }
    off(type, fn) {
      const l = this._ev[type];
      if (l) this._ev[type] = l.filter((f) => f !== fn);
    }
    once(type, fn) {
      const off = this.on(type, (...a) => {
        off();
        fn(...a);
      });
      return off;
    }
    emit(type, ...args) {
      const l = this._ev[type];
      if (!l) return;
      for (const fn of l.slice()) {
        try {
          fn(...args);
        } catch (e) {
          console.error(e);
        }
      }
    }
  }

  // ------------------------------------------------------------------ constants

  const supportsLinear = (() => {
    try {
      return !!(G.CSS && G.CSS.supports && G.CSS.supports('animation-timing-function', 'linear(0, 1)'));
    } catch (e) {
      return false;
    }
  })();

  NV.EASINGS = {
    ease: 'ease',
    linear: 'linear',
    easein: 'cubic-bezier(.42,0,1,1)',
    easeout: 'cubic-bezier(0,0,.58,1)',
    easeinout: 'cubic-bezier(.42,0,.58,1)',
    smooth: 'cubic-bezier(.4,0,.2,1)',
    back: 'cubic-bezier(.34,1.56,.64,1)',
    bounce: supportsLinear
      ? 'linear(0, 0.063, 0.25, 0.563, 1 36.4%, 0.812, 0.75, 0.813, 1 72.7%, 0.953, 0.938, 0.953, 1 90.9%, 0.984, 1)'
      : 'cubic-bezier(.34,1.56,.64,1)',
    elastic: supportsLinear
      ? 'linear(0, 0.218 2.1%, 0.862 6.5%, 1.114, 1.296 10.7%, 1.346, 1.37 12.9%, 1.373, 1.364 14.5%, 1.315 16.2%, 1.032 21.8%, 0.941 24%, 0.891 25.9%, 0.877, 0.869 27.8%, 0.87, 0.882 30.7%, 0.907 32.4%, 0.981 36.4%, 1.012 38.3%, 1.036 40.2%, 1.046 42.7%, 1.045 43.6%, 1.012 52.3%, 0.997 59.3%, 1)'
      : 'cubic-bezier(.68,-0.55,.27,1.55)',
  };

  /** Horizontal positions (percent of the stage width). */
  NV.POSITIONS = { farleft: 12, left: 28, midleft: 38, center: 50, midright: 62, right: 72, farright: 88, offleft: -30, offright: 130, offscreenleft: -30, offscreenright: 130 };
  NV.CORNERS = ['topleft', 'top', 'topright', 'left', 'right', 'bottomleft', 'bottom', 'bottomright'];

  /** Built-in transitions and their default length in seconds. */
  NV.TRANSITIONS = {
    none: 0,
    dissolve: 0.5,
    fade: 1,
    fadewhite: 1,
    flash: 0.6,
    slideleft: 0.6,
    slideright: 0.6,
    slideup: 0.6,
    slidedown: 0.6,
    wipeleft: 0.8,
    wiperight: 0.8,
    wipeup: 0.8,
    wipedown: 0.8,
    zoomin: 0.6,
    zoomout: 0.6,
    blur: 0.8,
    circle: 0.9,
    pop: 0.45,
  };
  NV.TRANSITION_ALIASES = { crossfade: 'dissolve', fadein: 'dissolve', fadeout: 'dissolve', instant: 'none', irisin: 'circle', iris: 'circle', zoom: 'zoomin', pixellate: 'blur', pixelate: 'blur' };
  NV.WEATHER = ['rain', 'snow', 'petals', 'leaves', 'fireflies', 'stars'];
  NV.BLIPS = ['soft', 'high', 'low', 'robot', 'bubbly', 'deep'];

  // ------------------------------------------------------------------ plugin API

  NV.commands = Object.create(null);
  NV.functions = Object.create(null);
  NV.textTags = Object.create(null);
  NV.transitions = Object.create(null);
  NV._ready = [];

  /** Adds a script command: @name args  →  fn(args, game, ins). May return a Promise. */
  NV.command = (name, fn) => {
    NV.commands[String(name).toLowerCase()] = fn;
  };
  /** Adds a function usable in conditions and [interpolations]. */
  NV.fn = (name, fn) => {
    NV.functions[name] = fn;
  };
  /** Adds a text tag {name=value}...{/name}: fn(span, value, game). */
  NV.textTag = (name, fn) => {
    NV.textTags[String(name).toLowerCase()] = fn;
  };
  /** Adds a transition: fn({ el, from, to, time, stage }) => Promise. */
  NV.transition = (name, fn) => {
    NV.transitions[String(name).toLowerCase()] = fn;
  };
  /** Runs fn(game) when a game has loaded (before the title screen). */
  NV.ready = (fn) => {
    NV._ready.push(fn);
  };

  NV.util = U;
  NV.Emitter = Emitter;
})(globalThis);

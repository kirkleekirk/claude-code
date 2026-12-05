/* THE JUPITER 2011 INCIDENT — procedural art: textures, skies, sprites, portraits.
   Everything here is drawn in code. Alpha 255 = normal texel, 254 = emissive
   (ignores darkness), 0 = transparent. */
(function () {
  'use strict';
  const JI = window.JI;
  const U = JI.util;

  // ---------- colour helpers ----------
  function hex(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const pack = (r, g, b, a = 255) => (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
  const C = (h, a = 255) => {
    const [r, g, b] = hex(h);
    return pack(r, g, b, a);
  };
  const E = (h) => C(h, 254);
  const R = (c) => c & 255, G = (c) => (c >>> 8) & 255, B = (c) => (c >>> 16) & 255, A = (c) => c >>> 24;
  function mul(c, f) {
    return pack(Math.min(255, R(c) * f), Math.min(255, G(c) * f), Math.min(255, B(c) * f), A(c));
  }
  function mix(c1, c2, t) {
    return pack(R(c1) + (R(c2) - R(c1)) * t, G(c1) + (G(c2) - G(c1)) * t, B(c1) + (B(c2) - B(c1)) * t, A(c1));
  }
  function emis(c) {
    return (c & 0x00ffffff) | (254 << 24);
  }

  // ---------- pixel canvas ----------
  class Pix {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.d = new Uint32Array(w * h);
    }
    inb(x, y) {
      return x >= 0 && y >= 0 && x < this.w && y < this.h;
    }
    px(x, y, c) {
      x = Math.floor(x);
      y = Math.floor(y);
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    }
    get(x, y) {
      x = Math.floor(x);
      y = Math.floor(y);
      return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
    }
    fill(c) {
      this.d.fill(c);
      return this;
    }
    rect(x, y, w, h, c) {
      for (let j = Math.floor(y); j < y + h; j++) for (let i = Math.floor(x); i < x + w; i++) this.px(i, j, c);
    }
    rrect(x, y, w, h, c, r = 1) {
      // rect with clipped corners
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const cx = i < r ? r - i : i >= w - r ? i - (w - r - 1) : 0;
          const cy = j < r ? r - j : j >= h - r ? j - (h - r - 1) : 0;
          if (cx + cy > r) continue;
          this.px(x + i, y + j, c);
        }
    }
    ellipse(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) this.px(x, y, c);
        }
    }
    circle(cx, cy, r, c) {
      this.ellipse(cx, cy, r, r, c);
    }
    ring(cx, cy, r0, r1, c) {
      for (let y = Math.floor(cy - r1 - 1); y <= Math.ceil(cy + r1); y++)
        for (let x = Math.floor(cx - r1 - 1); x <= Math.ceil(cx + r1); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d >= r0 && d <= r1) this.px(x, y, c);
        }
    }
    line(x0, y0, x1, y1, c, th = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        if (th <= 1) this.px(x, y, c);
        else this.rect(Math.floor(x - th / 2 + 0.5), Math.floor(y - th / 2 + 0.5), th, th, c);
      }
    }
    poly(pts, c) {
      let minY = Infinity, maxY = -Infinity;
      for (const [, y] of pts) {
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
        const yc = y + 0.5;
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
          if ((y1 <= yc && y2 > yc) || (y2 <= yc && y1 > yc)) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2)
          for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, c);
      }
    }
    // dark outline around opaque pixels
    outline(c) {
      const src = this.d.slice();
      const w = this.w, h = this.h;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (src[y * w + x] >>> 24) continue;
          const n =
            (x > 0 && src[y * w + x - 1] >>> 24) ||
            (x < w - 1 && src[y * w + x + 1] >>> 24) ||
            (y > 0 && src[(y - 1) * w + x] >>> 24) ||
            (y < h - 1 && src[(y + 1) * w + x] >>> 24);
          if (n) this.d[y * w + x] = c;
        }
      return this;
    }
    map(fn) {
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          const i = y * this.w + x;
          this.d[i] = fn(this.d[i], x, y);
        }
      return this;
    }
    blit(src, dx, dy) {
      for (let y = 0; y < src.h; y++)
        for (let x = 0; x < src.w; x++) {
          const c = src.d[y * src.w + x];
          if (c >>> 24) this.px(dx + x, dy + y, c);
        }
      return this;
    }
    clone() {
      const p = new Pix(this.w, this.h);
      p.d.set(this.d);
      return p;
    }
    flipX() {
      const p = new Pix(this.w, this.h);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.d[y * this.w + x] = this.d[y * this.w + (this.w - 1 - x)];
      return p;
    }
    canvas(scale = 1) {
      const c = document.createElement('canvas');
      c.width = this.w;
      c.height = this.h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(this.w, this.h);
      const u32 = new Uint32Array(img.data.buffer);
      for (let i = 0; i < this.d.length; i++) {
        const v = this.d[i];
        u32[i] = v >>> 24 ? (v | 0xff000000) >>> 0 : 0;
      }
      ctx.putImageData(img, 0, 0);
      if (scale === 1) return c;
      const c2 = document.createElement('canvas');
      c2.width = this.w * scale;
      c2.height = this.h * scale;
      const x2 = c2.getContext('2d');
      x2.imageSmoothingEnabled = false;
      x2.drawImage(c, 0, 0, c2.width, c2.height);
      return c2;
    }
  }

  // shading helpers
  function noiseTint(p, amp, seed, scale = 12, oct = 3) {
    p.map((c, x, y) => {
      if (!(c >>> 24) || c >>> 24 === 254) return c;
      const n = U.fbm(x / scale, y / scale, oct, seed, p.w / scale) - 0.5;
      const s = (U.hash2(x, y, seed + 9) - 0.5) * 0.08;
      return mul(c, 1 + n * amp + s);
    });
  }
  function grime(p, seed, strength = 0.3) {
    p.map((c, x, y) => {
      if (!(c >>> 24) || c >>> 24 === 254) return c;
      const g = Math.max(0, (y - p.h * 0.6) / (p.h * 0.4));
      const stain = U.fbm(x / 9, y / 5, 3, seed + 3, p.w / 9);
      const f = 1 - g * strength - Math.max(0, stain - 0.62) * 0.9;
      return mul(c, Math.max(0.35, f));
    });
  }
  function bevel(p, x, y, w, h, base, light, dark) {
    p.rect(x, y, w, h, base);
    p.rect(x, y, w, 1, light);
    p.rect(x, y, 1, h, light);
    p.rect(x, y + h - 1, w, 1, dark);
    p.rect(x + w - 1, y, 1, h, dark);
  }
  function rivet(p, x, y) {
    p.px(x, y, C('#9aa3ad'));
    p.px(x + 1, y + 1, C('#2c3036'));
    p.px(x + 1, y, C('#6c747e'));
    p.px(x, y + 1, C('#6c747e'));
  }

  // ---------- tiny 3x5 pixel font for signage ----------
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
    9: '111101111001110', '-': '000000111000000', '.': '000000000000010', '!': '010010010000010', ' ': '000000000000000',
    '/': '001001010100100', ':': '000010000010000',
  };
  function text(p, str, x, y, c, scale = 1) {
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const g = FONT[ch] || FONT[' '];
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') p.rect(cx + i * scale, y + j * scale, scale, scale, c);
      cx += 4 * scale;
    }
  }
  const textW = (str, scale = 1) => str.length * 4 * scale - scale;

  // =====================================================================
  //                               TEXTURES
  // =====================================================================
  const T = 64;

  function texHull(seed = 1, opts = {}) {
    const p = new Pix(T, T).fill(C(opts.base || '#5d6672'));
    noiseTint(p, 0.35, seed, 14);
    const dark = C('#2b3038'), light = C('#848e9b');
    // panel seams
    p.rect(0, 0, T, 1, dark);
    p.rect(0, 31, T, 1, dark);
    p.rect(0, 32, T, 1, light);
    p.rect(0, 0, 1, T, dark);
    p.rect(1, 0, 1, T, light);
    p.rect(40, 0, 1, 31, dark);
    p.rect(41, 0, 1, 31, light);
    p.rect(22, 33, 1, 31, dark);
    p.rect(23, 33, 1, 31, light);
    for (const [x, y] of [[4, 3], [36, 3], [4, 27], [36, 27], [45, 3], [59, 3], [45, 27], [59, 27], [4, 36], [18, 36], [4, 59], [27, 36], [59, 36], [27, 59], [59, 59], [18, 59]])
      rivet(p, x, y);
    if (opts.vent !== false) {
      // vent grille
      bevel(p, 30, 42, 24, 14, C('#3b424b'), C('#77808b'), C('#22262c'));
      for (let j = 0; j < 5; j++) p.rect(32, 44 + j * 2.4, 20, 1, C('#15181c'));
    }
    if (opts.stripe) {
      for (let x = 0; x < T; x++) {
        const on = Math.floor((x + 4) / 5) % 2 === 0;
        p.rect(x, 13, 1, 5, on ? C('#d8a822') : C('#1d1d1d'));
      }
    }
    if (opts.label) {
      bevel(p, 44, 8, 16, 9, C('#c9c2a0'), C('#ece6c8'), C('#8a8466'));
      text(p, opts.label, 45 + Math.max(0, (14 - textW(opts.label)) / 2), 10, C('#2a2a2a'));
    }
    grime(p, seed + 4, 0.35);
    return p;
  }

  function texSign(label, seed, color = '#e7d36a') {
    const p = texHull(seed, { vent: false });
    const w = textW(label, 2) + 8;
    const x0 = Math.floor((T - w) / 2);
    bevel(p, x0, 18, w, 16, C('#1d2126'), C('#4a525c'), C('#0c0e10'));
    text(p, label, x0 + 4, 21, E(color), 2);
    return p;
  }

  function texWindow(seed = 3) {
    const p = new Pix(T, T).fill(C('#4c5560'));
    noiseTint(p, 0.25, seed, 10);
    const glassRim = C('#7fa3c4');
    // transparent panes
    p.rect(8, 7, 48, 22, 0);
    p.rect(8, 34, 48, 20, 0);
    // pane rims
    for (const [x, y, w, h] of [[8, 7, 48, 22], [8, 34, 48, 20]]) {
      p.rect(x - 1, y - 1, w + 2, 1, C('#2a2f36'));
      p.rect(x - 1, y + h, w + 2, 1, C('#8a95a1'));
      p.rect(x - 1, y - 1, 1, h + 2, C('#2a2f36'));
      p.rect(x + w, y - 1, 1, h + 2, C('#8a95a1'));
      p.rect(x, y, w, 1, glassRim);
    }
    for (const [x, y] of [[3, 3], [58, 3], [3, 58], [58, 58]]) rivet(p, x, y);
    p.rect(0, 57, T, 7, C('#3a4048'));
    p.rect(0, 57, T, 1, C('#7d8793'));
    return p;
  }

  function texConsole(seed = 5) {
    const p = new Pix(T, T).fill(C('#2b3038'));
    noiseTint(p, 0.2, seed, 10);
    // screens
    const scr = (x, y, w, h, col, lineCol, s) => {
      bevel(p, x - 1, y - 1, w + 2, h + 2, C('#14171b'), C('#4c545e'), C('#0a0b0d'));
      p.rect(x, y, w, h, E(col));
      const rnd = U.rng(s);
      for (let j = y + 2; j < y + h - 1; j += 2) {
        const len = Math.floor(rnd() * (w - 4));
        p.rect(x + 2, j, len, 1, E(lineCol));
      }
    };
    scr(6, 6, 24, 16, '#0d3f5c', '#5fd0ff', seed);
    scr(36, 6, 22, 16, '#0f3b22', '#6dff9a', seed + 1);
    // radar circle
    p.ring(47, 14, 5, 6, E('#6dff9a'));
    p.px(49, 12, E('#ffffff'));
    // button panel
    bevel(p, 4, 28, 56, 14, C('#3a414a'), C('#6a737e'), C('#1c1f24'));
    const btn = ['#ff4646', '#46ff7a', '#ffb02e', '#4fc3ff'];
    for (let i = 0; i < 12; i++) p.rect(7 + i * 4.4, 31 + (i % 2) * 5, 2, 2, E(btn[i % 4]));
    // keyboard
    for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) p.rect(5 + i * 4.6, 46 + j * 4, 3, 2, C('#8c949e'));
    p.rect(0, 59, T, 5, C('#1c1f24'));
    return p;
  }

  function texLab(seed = 7) {
    const p = new Pix(T, T).fill(C('#b9c0c8'));
    noiseTint(p, 0.18, seed, 12);
    for (const y of [20, 42]) {
      p.rect(0, y, T, 2, C('#6c747d'));
      p.rect(0, y + 2, T, 1, C('#3b4148'));
    }
    const rnd = U.rng(seed);
    for (const y of [8, 30]) {
      let x = 3;
      while (x < 58) {
        const w = 3 + Math.floor(rnd() * 5), h = 6 + Math.floor(rnd() * 6);
        const k = rnd();
        if (k < 0.35) {
          // glowing sample jar
          p.rect(x, y + 12 - h, w, h, C('#d8e4ee'));
          p.rect(x, y + 12 - h + 2, w, h - 2, E(U.pick(['#45ff9a', '#4fd8ff', '#ffd54f'])));
        } else if (k < 0.7) p.rect(x, y + 12 - h, w, h, C(U.pick(['#556a88', '#7d5a4a', '#5f7a52'])));
        else p.rect(x, y + 12 - h + 3, w + 2, h - 3, C('#8a8f96'));
        x += w + 2;
      }
    }
    // monitor
    bevel(p, 10, 48, 20, 12, C('#20262c'), C('#58616b'), C('#0d0f12'));
    p.rect(12, 50, 16, 8, E('#123a52'));
    p.rect(13, 52, 9, 1, E('#7fe0ff'));
    p.rect(13, 54, 12, 1, E('#7fe0ff'));
    text(p, 'LAB', 40, 52, C('#3b4148'), 2);
    grime(p, seed, 0.2);
    return p;
  }

  function texBunk(seed = 9) {
    const p = new Pix(T, T).fill(C('#3d444e'));
    noiseTint(p, 0.2, seed, 10);
    for (const y of [4, 34]) {
      bevel(p, 2, y, 60, 26, C('#262b31'), C('#535b66'), C('#121518'));
      p.rect(4, y + 12, 56, 10, C('#4f5f80'));
      p.rect(4, y + 12, 56, 2, C('#6b7da3'));
      p.rect(6, y + 8, 12, 6, C('#d8dde3'));
      p.rect(6, y + 8, 12, 1, C('#ffffff'));
      for (let x = 22; x < 58; x += 7) p.rect(x, y + 14, 1, 8, C('#43516e'));
      p.rect(2, y + 22, 60, 2, C('#8a929c'));
    }
    p.px(54, 8, E('#ff5a3a'));
    p.px(54, 38, E('#5aff7a'));
    return p;
  }

  function texGalley(seed = 11) {
    const p = new Pix(T, T).fill(C('#5f6670'));
    noiseTint(p, 0.2, seed, 10);
    // upper cabinets
    for (let i = 0; i < 4; i++) {
      bevel(p, 1 + i * 16, 2, 14, 18, C('#7a828c'), C('#a4adb7'), C('#454b52'));
      p.rect(12 + i * 16, 9, 1, 4, C('#2a2e33'));
    }
    // counter
    p.rect(0, 34, T, 4, C('#a9b0b8'));
    p.rect(0, 34, T, 1, C('#d7dde3'));
    // microwave
    bevel(p, 6, 22, 22, 12, C('#2c3137'), C('#5d656f'), C('#15181b'));
    p.rect(8, 24, 13, 8, C('#11161a'));
    p.rect(23, 25, 4, 2, E('#5aff8a'));
    // food fridge
    bevel(p, 36, 20, 24, 14, C('#d5dbe0'), C('#f4f7f9'), C('#8f969d'));
    text(p, 'FOOD', 40, 24, C('#c23b3b'));
    p.px(56, 23, E('#4fc3ff'));
    // lower cabinets
    for (let i = 0; i < 4; i++) {
      bevel(p, 1 + i * 16, 39, 14, 23, C('#59616b'), C('#808992'), C('#32373d'));
      p.rect(4 + i * 16, 42, 8, 1, C('#2a2e33'));
    }
    grime(p, seed, 0.3);
    return p;
  }

  function texCrates(seed = 13) {
    const p = new Pix(T, T).fill(C('#2a2c30'));
    const crate = (x, y, w, h, wood) => {
      const base = C(wood ? '#7a5a36' : '#5d6670');
      bevel(p, x, y, w, h, base, mul(base, 1.35), mul(base, 0.55));
      if (wood) for (let j = y + 4; j < y + h - 2; j += 5) p.rect(x + 1, j, w - 2, 1, mul(base, 0.7));
      p.line(x + 2, y + 2, x + w - 3, y + h - 3, mul(base, 0.65), 2);
      p.rect(x + 3, y + 3, w - 6, 1, mul(base, 1.2));
    };
    crate(1, 33, 30, 30, true);
    crate(33, 35, 30, 28, false);
    crate(6, 4, 26, 28, false);
    crate(34, 8, 26, 26, true);
    text(p, 'KS-11', 37, 46, C('#d8c26a'));
    text(p, 'FRAGILE', 4, 38, C('#c84a3a'));
    noiseTint(p, 0.25, seed, 8);
    grime(p, seed, 0.25);
    return p;
  }

  function texEngine(seed = 15) {
    const p = new Pix(T, T).fill(C('#3a3f46'));
    noiseTint(p, 0.25, seed, 10);
    const pipeH = (y, h, col) => {
      for (let j = 0; j < h; j++) {
        const t = j / (h - 1);
        p.rect(0, y + j, T, 1, mul(C(col), 0.55 + Math.sin(t * Math.PI) * 0.7));
      }
    };
    const pipeV = (x, w, col) => {
      for (let i = 0; i < w; i++) {
        const t = i / (w - 1);
        p.rect(x + i, 0, 1, T, mul(C(col), 0.55 + Math.sin(t * Math.PI) * 0.7));
      }
    };
    pipeH(6, 7, '#8a7a62');
    pipeV(46, 8, '#6f7b88');
    pipeH(26, 5, '#a05a3a');
    // valve wheel
    p.ring(18, 46, 6, 8, C('#b83a32'));
    p.line(10, 46, 26, 46, C('#b83a32'), 2);
    p.line(18, 38, 18, 54, C('#b83a32'), 2);
    p.circle(18, 46, 2, C('#e2e2e2'));
    // gauge
    p.circle(34, 44, 6, C('#d8d8d0'));
    p.ring(34, 44, 5.5, 7, C('#22252a'));
    p.line(34, 44, 37, 40, C('#c82020'));
    // glow strip
    p.rect(0, 58, T, 3, E('#ff8a30'));
    p.rect(0, 57, T, 1, E('#ffc070'));
    for (let i = 0; i < 4; i++) rivet(p, 56, 18 + i * 10);
    grime(p, seed, 0.3);
    return p;
  }

  function texDoor(kind = 'normal', seed = 17) {
    const base = kind === 'locker' ? '#8a2626' : kind === 'airlockIn' ? '#5a6a52' : '#7b838d';
    const p = new Pix(T, T).fill(C(base));
    noiseTint(p, 0.2, seed, 12);
    bevel(p, 4, 2, 56, 60, C(base), mul(C(base), 1.3), mul(C(base), 0.55));
    // hazard edge
    for (let y = 0; y < T; y++) {
      const on = Math.floor((y + 3) / 4) % 2 === 0;
      p.rect(0, y, 4, 1, on ? C('#d8a822') : C('#1d1d1d'));
    }
    // window slit
    if (kind !== 'locker') {
      bevel(p, 24, 10, 16, 14, C('#1b2430'), C('#3c4a5a'), C('#0d1218'));
      p.rect(26, 12, 12, 10, C('#18324a'));
      p.line(27, 21, 36, 13, C('#3d6d93'));
    }
    p.rect(50, 30, 4, 10, C('#2a2d32'));
    p.rect(51, 31, 2, 8, C('#9aa2ab'));
    if (kind === 'noentry') {
      for (let x = 4; x < 60; x++)
        for (let y = 30; y < 44; y++) if (Math.floor((x + y) / 4) % 2 === 0) p.px(x, y, C('#c22e2e'));
        else p.px(x, y, C('#e8e2d8'));
      bevel(p, 14, 46, textW('NO ENTRY') + 6, 9, C('#1a1a1a'), C('#3a3a3a'), C('#000000'));
      text(p, 'NO ENTRY', 17, 48, E('#ff4a3a'));
      p.circle(32, 6, 2, E('#ff3030'));
    } else if (kind === 'locker') {
      p.rect(28, 20, 8, 24, C('#f2ece0'));
      p.rect(20, 28, 24, 8, C('#f2ece0'));
      text(p, 'EMERGENCY', 14, 50, C('#f2ece0'));
      p.circle(32, 8, 2, E('#ffb030'));
    } else if (kind === 'airlockIn') {
      text(p, 'AIRLOCK', 18, 30, C('#e7d36a'));
      p.circle(32, 46, 2, E('#5aff7a'));
    } else {
      p.circle(32, 46, 2, E('#5affb0'));
    }
    grime(p, seed, 0.25);
    return p;
  }

  function texAirlockHatch(seed = 19) {
    const p = texHull(seed, { vent: false, stripe: false });
    p.circle(32, 32, 27, C('#262a30'));
    p.circle(32, 32, 24, C('#5b6470'));
    p.ring(32, 32, 22, 24, C('#8b95a1'));
    for (let a = 0; a < 16; a++) {
      const an = (a / 16) * Math.PI * 2;
      p.px(32 + Math.cos(an) * 25.5, 32 + Math.sin(an) * 25.5, C('#b8c0c8'));
    }
    // wheel
    p.ring(32, 32, 8, 10, C('#c0392b'));
    for (let a = 0; a < 3; a++) {
      const an = (a / 3) * Math.PI;
      p.line(32 - Math.cos(an) * 9, 32 - Math.sin(an) * 9, 32 + Math.cos(an) * 9, 32 + Math.sin(an) * 9, C('#c0392b'), 2);
    }
    p.circle(32, 32, 3, C('#e5e5e5'));
    for (let y = 0; y < T; y++) {
      const on = Math.floor(y / 4) % 2 === 0;
      p.rect(0, y, 3, 1, on ? C('#d8a822') : C('#1d1d1d'));
      p.rect(61, y, 3, 1, on ? C('#d8a822') : C('#1d1d1d'));
    }
    text(p, 'OUTER HATCH', 10, 2, C('#e7d36a'));
    return p;
  }

  function texShipExterior(seed = 21, withHatch = false) {
    const p = new Pix(T, T).fill(C('#c9ccd0'));
    noiseTint(p, 0.3, seed, 12);
    p.rect(0, 0, T, 1, C('#7d8288'));
    p.rect(0, 21, T, 1, C('#8a8f95'));
    p.rect(0, 42, T, 1, C('#8a8f95'));
    p.rect(31, 0, 1, T, C('#8a8f95'));
    for (let i = 0; i < 8; i++) p.px(3 + i * 8, 3, C('#6d7278'));
    // scorch marks
    p.map((c, x, y) => {
      const n = U.fbm(x / 10, y / 8, 4, seed + 5, T / 10);
      return n > 0.56 ? mul(c, Math.max(0.15, 1 - (n - 0.56) * 4)) : c;
    });
    if (withHatch) {
      bevel(p, 14, 10, 36, 50, C('#8a9096'), C('#b5bbc1'), C('#4a4f55'));
      p.rect(18, 14, 28, 42, C('#5d646c'));
      p.ring(32, 32, 7, 9, C('#c0392b'));
      p.circle(32, 32, 2, C('#e5e5e5'));
      p.circle(32, 14, 2, E('#5aff7a'));
      for (let y = 10; y < 60; y++) if (Math.floor(y / 4) % 2 === 0) p.px(14, y, C('#d8a822'));
    } else {
      text(p, 'KEYSTONE', 16, 28, C('#2f5ea8'));
      p.rect(16, 35, 32, 2, C('#c23b3b'));
    }
    return p;
  }

  // ---- the Keyring (alien structure) ----
  function jaggedTop(p, seed, depth = 10) {
    const rnd = U.rng(seed);
    let x = 0;
    while (x < T) {
      const w = 3 + Math.floor(rnd() * 6);
      const d = Math.floor(rnd() * depth);
      for (let i = 0; i < w && x + i < T; i++) for (let y = 0; y < d; y++) p.px(x + i, y, 0);
      x += w;
    }
  }
  function texIron(seed = 31, opts = {}) {
    const p = new Pix(T, T).fill(C(opts.base || '#2f2a27'));
    noiseTint(p, 0.45, seed, 10, 4);
    // rust blotches
    p.map((c, x, y) => {
      const n = U.fbm(x / 7, y / 7, 4, seed + 11, T / 7);
      return n > 0.58 ? mix(c, C('#7a4325'), Math.min(1, (n - 0.58) * 5)) : c;
    });
    // vertical key-bit grooves
    for (const gx of [10, 27, 44, 55]) {
      p.rect(gx, 6, 2, T - 6, C('#171412'));
      p.rect(gx + 2, 6, 1, T - 6, C('#4d433c'));
    }
    // horizontal notches like key bitting
    const rnd = U.rng(seed + 2);
    for (let i = 0; i < 6; i++) {
      const y = 14 + Math.floor(rnd() * 44), x = Math.floor(rnd() * 56);
      p.rect(x, y, 6 + Math.floor(rnd() * 6), 2, C('#141110'));
      p.rect(x, y + 2, 6, 1, C('#55493f'));
    }
    if (opts.glow) {
      for (let i = 0; i < 14; i++) p.px(Math.floor(rnd() * T), 8 + Math.floor(rnd() * 54), E('#58e8f0'));
    }
    if (opts.jagged !== false) jaggedTop(p, seed, opts.jagDepth || 9);
    return p;
  }
  function texTooth(seed = 33) {
    const p = new Pix(T, T).fill(C('#25211f'));
    noiseTint(p, 0.5, seed, 8, 4);
    // big tooth profile
    p.poly([[0, 64], [0, 18], [14, 4], [28, 20], [40, 2], [54, 16], [64, 10], [64, 64]], C('#3a322d'));
    p.map((c, x, y) => {
      if (!(c >>> 24)) return c;
      const edge = Math.abs(((x * 7 + y * 3) % 23) - 11) < 1 ? 1.25 : 1;
      return mul(c, edge * (0.8 + (1 - y / 64) * 0.4));
    });
    // carve above profile to transparent
    const prof = [[0, 18], [14, 4], [28, 20], [40, 2], [54, 16], [64, 10]];
    for (let x = 0; x < T; x++) {
      let yTop = 0;
      for (let i = 0; i < prof.length - 1; i++) {
        const [x1, y1] = prof[i], [x2, y2] = prof[i + 1];
        if (x >= x1 && x <= x2) yTop = y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
      }
      for (let y = 0; y < yTop; y++) p.px(x, y, 0);
      p.px(x, Math.floor(yTop), C('#8a5a3a'));
    }
    p.map((c, x, y) => {
      const n = U.fbm(x / 6, y / 6, 3, seed + 7, T / 6);
      return c >>> 24 && n > 0.6 ? mix(c, C('#8a4a26'), 0.6) : c;
    });
    return p;
  }
  function texKeyhole(seed = 35) {
    const p = texIron(seed, { jagged: false });
    // glow halo
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const d1 = Math.hypot(x - 32, y - 24);
        const inSlot = y >= 24 && y <= 54 && Math.abs(x - 32) <= 3 + (y - 24) * 0.28;
        if (d1 <= 9 || inSlot) p.px(x, y, E(d1 < 5 && !inSlot ? '#e6ffff' : '#7ff6ff'));
        else if (d1 <= 13 || (y >= 22 && y <= 58 && Math.abs(x - 32) <= 7 + (y - 24) * 0.28)) p.px(x, y, E('#1f6e78'));
      }
    p.ring(32, 24, 13, 15, C('#5a4a3e'));
    return p;
  }
  function texGate(seed = 37) {
    const p = new Pix(T, T).fill(C('#3b3430'));
    noiseTint(p, 0.4, seed, 9, 4);
    for (let i = 0; i < 4; i++) {
      p.rect(0, 4 + i * 16, T, 2, C('#1b1715'));
      p.rect(0, 6 + i * 16, T, 1, C('#665a50'));
    }
    for (let y = 8; y < T; y += 16) for (let x = 4; x < T; x += 10) {
      p.circle(x, y, 1.5, C('#8a7a6a'));
      p.px(x + 1, y + 1, C('#1b1715'));
    }
    p.circle(32, 26, 6, C('#0a0808'));
    p.poly([[28, 28], [36, 28], [38, 46], [26, 46]], C('#0a0808'));
    return p;
  }
  function texHive(seed = 39) {
    const p = new Pix(T, T).fill(C('#1a1614'));
    const rnd = U.rng(seed);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * T, y = rnd() * T, s = 3 + rnd() * 4;
      const col = rnd() < 0.5 ? C('#8a6a30') : C('#3d3530');
      p.ring(x, y, s * 0.45, s, col);
      const an = rnd() * Math.PI * 2;
      p.line(x + Math.cos(an) * s, y + Math.sin(an) * s, x + Math.cos(an) * s * 3.2, y + Math.sin(an) * s * 3.2, col, 2);
      if (rnd() < 0.25) p.px(x, y, E('#8ff8ff'));
    }
    noiseTint(p, 0.4, seed, 6);
    return p;
  }

  // ---- floors / ceilings ----
  function texShipFloor(seed = 41) {
    const p = new Pix(T, T).fill(C('#4a515a'));
    noiseTint(p, 0.25, seed, 10);
    for (let y = 2; y < T; y += 6) for (let x = (y / 6) % 2 ? 2 : 5; x < T; x += 6) {
      p.px(x, y, C('#6e7782'));
      p.px(x + 1, y + 1, C('#2c3137'));
    }
    p.rect(0, 0, T, 1, C('#23272c'));
    p.rect(0, 0, 1, T, C('#23272c'));
    p.rect(0, 31, T, 1, C('#23272c'));
    p.rect(31, 0, 1, T, C('#23272c'));
    grime(p, seed, 0.15);
    return p;
  }
  function texCarpet(seed = 43) {
    const p = new Pix(T, T).fill(C('#2c3550'));
    noiseTint(p, 0.3, seed, 3, 2);
    p.rect(0, 0, T, 1, C('#1c2238'));
    p.rect(0, 0, 1, T, C('#1c2238'));
    return p;
  }
  function texTile(seed = 45) {
    const p = new Pix(T, T);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) p.px(x, y, (Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? C('#8a9098') : C('#666c74'));
    noiseTint(p, 0.2, seed, 8);
    for (let i = 0; i < T; i += 16) {
      p.rect(i, 0, 1, T, C('#3b4046'));
      p.rect(0, i, T, 1, C('#3b4046'));
    }
    return p;
  }
  function texCargoFloor(seed = 47) {
    const p = texShipFloor(seed);
    for (let x = 0; x < T; x++) if (Math.floor(x / 6) % 2 === 0) p.rect(x, 28, 1, 6, C('#c8a020'));
    return p;
  }
  function texBridgeFloor(seed = 49) {
    const p = new Pix(T, T).fill(C('#2f353d'));
    noiseTint(p, 0.2, seed, 10);
    p.rect(0, 30, T, 3, E('#1f6fa8'));
    p.rect(0, 31, T, 1, E('#5fc4ff'));
    p.rect(0, 0, T, 1, C('#1a1e22'));
    return p;
  }
  function texShipCeil(lit = true, seed = 51) {
    const p = new Pix(T, T).fill(C('#3a4049'));
    noiseTint(p, 0.2, seed, 10);
    p.rect(0, 0, T, 1, C('#1e2227'));
    p.rect(0, 0, 1, T, C('#1e2227'));
    bevel(p, 20, 20, 24, 24, C('#2a2f35'), C('#59626c'), C('#16191c'));
    p.rect(23, 23, 18, 18, lit ? E('#dfefff') : C('#454b52'));
    if (lit) p.rect(23, 23, 18, 2, E('#ffffff'));
    for (const [x, y] of [[4, 4], [58, 4], [4, 58], [58, 58]]) rivet(p, x, y);
    return p;
  }
  function texIronGrate(seed = 53) {
    const p = new Pix(T, T).fill(C('#3a332e'));
    noiseTint(p, 0.4, seed, 8);
    // holes: transparent -> abyss shows through
    for (let y = 0; y < T; y += 8) for (let x = 0; x < T; x += 8) p.rect(x + 2, y + 2, 5, 5, 0);
    p.map((c, x, y) => {
      if (!(c >>> 24)) return c;
      const n = U.fbm(x / 6, y / 6, 3, seed + 3, T / 6);
      return n > 0.6 ? mix(c, C('#7a4325'), 0.7) : c;
    });
    // main beams (solid)
    p.rect(0, 30, T, 4, C('#2a2522'));
    p.rect(30, 0, 4, T, C('#2a2522'));
    return p;
  }
  function texIronPlate(seed = 55) {
    const p = new Pix(T, T).fill(C('#34302c'));
    noiseTint(p, 0.45, seed, 9, 4);
    p.map((c, x, y) => {
      const n = U.fbm(x / 7, y / 7, 4, seed + 5, T / 7);
      return n > 0.57 ? mix(c, C('#7a4325'), Math.min(1, (n - 0.57) * 4)) : c;
    });
    for (let i = 0; i < T; i += 32) {
      p.rect(i, 0, 1, T, C('#191614'));
      p.rect(0, i, T, 1, C('#191614'));
    }
    return p;
  }
  function texKeysFloor(seed = 57) {
    const p = texIronPlate(seed);
    const rnd = U.rng(seed);
    for (let i = 0; i < 40; i++) {
      const x = rnd() * T, y = rnd() * T, an = rnd() * Math.PI * 2;
      const col = rnd() < 0.7 ? C('#b08a36') : C('#7d7f84');
      p.ring(x, y, 1, 2.4, col);
      p.line(x + Math.cos(an) * 2, y + Math.sin(an) * 2, x + Math.cos(an) * 7, y + Math.sin(an) * 7, col);
      p.px(x + Math.cos(an) * 6 + Math.cos(an + 1.57), y + Math.sin(an) * 6 + Math.sin(an + 1.57), col);
    }
    return p;
  }
  function texIronCeil(seed = 59) {
    const p = new Pix(T, T).fill(C('#1e1a18'));
    noiseTint(p, 0.4, seed, 8);
    p.rect(0, 28, T, 8, C('#2e2824'));
    p.rect(28, 0, 8, T, C('#2e2824'));
    return p;
  }
  function texCafeteria(seed = 61) {
    // for the post-credits Kies "lunch hall"
    const p = texIron(seed, { jagged: false, base: '#2a2422' });
    for (let x = 6; x < T; x += 20) {
      bevel(p, x, 14, 12, 20, C('#1a3036'), C('#2f5560'), C('#0b1416'));
      p.rect(x + 2, 16, 8, 16, E('#16444c'));
    }
    return p;
  }

  // =====================================================================
  //                               SKIES
  // =====================================================================
  const SKY_W = 1024, SKY_H = 320; // v: 0 = +60deg elevation, SKY_H = -60deg

  function skyAtmosphere(seed = 101, storm = false) {
    const p = new Pix(SKY_W, SKY_H);
    const zen = hex('#140a07'), hor = hex(storm ? '#8a5a3c' : '#c4824a'), abyss = hex('#4a210e'), deep = hex('#0e0503');
    const bandL = hex('#e0a66a'), bandD = hex('#5a2c16');
    const P = 16;
    const grsU = 0.62 * SKY_W, grsV = 0.43 * SKY_H, grx = 74, gry = 26;
    for (let y = 0; y < SKY_H; y++) {
      const e = 1 - (y / SKY_H) * 2; // +1 top .. -1 bottom
      for (let x = 0; x < SKY_W; x++) {
        let r, g, b;
        if (e >= 0) {
          const t = Math.pow(e, 0.55);
          r = hor[0] + (zen[0] - hor[0]) * t;
          g = hor[1] + (zen[1] - hor[1]) * t;
          b = hor[2] + (zen[2] - hor[2]) * t;
        } else {
          const t = Math.pow(-e, 0.5);
          const t2 = Math.pow(-e, 1.6);
          r = hor[0] + (abyss[0] - hor[0]) * t;
          g = hor[1] + (abyss[1] - hor[1]) * t;
          b = hor[2] + (abyss[2] - hor[2]) * t;
          r += (deep[0] - r) * t2;
          g += (deep[1] - g) * t2;
          b += (deep[2] - b) * t2;
        }
        const u = (x / SKY_W) * P;
        const warp = U.fbm(u * 1.5, y / 26, 3, seed, P * 1.5) * 3;
        const band = 0.5 + 0.5 * Math.sin(y * 0.11 + warp * 2.2 + U.fbm(u * 3, y / 9, 2, seed + 5, P * 3) * 2);
        const cl = U.fbm(u * 4, y / 7 + warp, 4, seed + 9, P * 4);
        const amt = (0.22 + Math.abs(e) * 0.1) * (1 - Math.abs(e) * 0.5);
        const bc = band > 0.5 ? bandL : bandD;
        r += (bc[0] - r) * amt * Math.abs(band - 0.5) * 2;
        g += (bc[1] - g) * amt * Math.abs(band - 0.5) * 2;
        b += (bc[2] - b) * amt * Math.abs(band - 0.5) * 2;
        const f = 0.82 + cl * 0.36;
        r *= f;
        g *= f;
        b *= f;
        // great red spot
        let dx = (x - grsU) / grx;
        if (dx > SKY_W / 2 / grx) dx -= SKY_W / grx;
        const dy = (y - grsV) / gry;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 1.25) {
          const th = Math.atan2(dy, dx) + d * 4.2;
          const sw = U.fbm(Math.cos(th) * 2 + 9, Math.sin(th) * 2 + d * 3, 3, seed + 21);
          const k = d < 1 ? 1 : 1 - (d - 1) / 0.25;
          const core = Math.max(0, 1 - d * 1.6);
          const tr = 0.62 + sw * 0.5 - core * 0.35, tg = 0.25 + sw * 0.22 - core * 0.1, tb = 0.14 + sw * 0.12;
          r += (tr * 255 - r) * k * 0.85;
          g += (tg * 255 - g) * k * 0.85;
          b += (tb * 255 - b) * k * 0.85;
        }
        // distant cloud towers near horizon
        if (e > -0.12 && e < 0.2) {
          const hgt = U.fbm(u * 2.5, 0.5, 4, seed + 33, P * 2.5);
          const top = (hgt - 0.35) * 0.45;
          if (e < top) {
            const k = Math.min(1, (top - e) * 18);
            r += (60 - r) * k * 0.55;
            g += (28 - g) * k * 0.55;
            b += (16 - b) * k * 0.55;
          }
        }
        p.d[y * SKY_W + x] = pack(U.clamp(r, 0, 255), U.clamp(g, 0, 255), U.clamp(b, 0, 255));
      }
    }
    return p;
  }

  function skySpace(seed = 202) {
    const p = new Pix(SKY_W, SKY_H).fill(C('#020206'));
    const rnd = U.rng(seed);
    for (let i = 0; i < 900; i++) {
      const x = Math.floor(rnd() * SKY_W), y = Math.floor(rnd() * SKY_H);
      const b = 90 + rnd() * 165;
      const tint = rnd();
      p.px(x, y, pack(b * (tint < 0.2 ? 0.8 : 1), b * (tint > 0.85 ? 0.85 : 1), b * (tint < 0.2 ? 1 : tint > 0.85 ? 0.7 : 1)));
      if (rnd() < 0.06) {
        p.px(x + 1, y, pack(b * 0.5, b * 0.5, b * 0.6));
        p.px(x, y + 1, pack(b * 0.5, b * 0.5, b * 0.6));
      }
    }
    // Jupiter disc centred at angle 0 (east)
    const cy = SKY_H * 0.47, rad = 64;
    const cols = [hex('#efe2c4'), hex('#c99a68'), hex('#e6cfa6'), hex('#9a6440'), hex('#ead7b2'), hex('#b8804e'), hex('#e2c8a0')];
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
      for (let xx = -rad; xx <= rad; xx++) {
        const dx = xx / rad, dy = (y - cy) / rad;
        const d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const lat = dy + U.fbm(xx / 14 + 50, y / 6, 3, seed + 3) * 0.07;
        const bi = Math.floor((lat + 1) * 5.5) % cols.length;
        const c0 = cols[(bi + cols.length) % cols.length];
        const tur = U.fbm(xx / 8 + 20, y / 3, 3, seed + 7);
        let r = c0[0] * (0.85 + tur * 0.3), g = c0[1] * (0.85 + tur * 0.3), b = c0[2] * (0.85 + tur * 0.3);
        // GRS
        const gx = (dx + 0.25) / 0.22, gy = (dy - 0.32) / 0.1;
        const gd = Math.sqrt(gx * gx + gy * gy);
        if (gd < 1) {
          const k = 1 - gd * gd;
          r += (190 - r) * k * 0.8;
          g += (88 - g) * k * 0.8;
          b += (60 - b) * k * 0.8;
        }
        const limb = 0.35 + 0.65 * Math.sqrt(1 - d2);
        const term = U.clamp(0.25 + (dx + 0.75) * 0.9, 0.08, 1);
        const f = limb * term;
        const x = ((xx % SKY_W) + SKY_W) % SKY_W;
        p.px(x, y, pack(U.clamp(r * f, 0, 255), U.clamp(g * f, 0, 255), U.clamp(b * f, 0, 255)));
      }
    return p;
  }

  function skyHall() {
    // the inside of the Kies ship (post credits): dark with cyan motes
    const p = new Pix(SKY_W, SKY_H).fill(C('#05080a'));
    const rnd = U.rng(77);
    for (let i = 0; i < 300; i++) p.px(rnd() * SKY_W, rnd() * SKY_H, pack(40, 120 + rnd() * 100, 130 + rnd() * 100));
    return p;
  }

  // =====================================================================
  //                         CHARACTERS (sprites)
  // =====================================================================
  const OUT = C('#16171c');
  const CREW = {
    caseoh: { skin: '#e2ae8a', skinD: '#bf8866', hair: '#2b1e16', beard: '#33241a', beanie: '#1b1b20', accent: '#3a72e0', wide: true, style: 'beanie' },
    speed: { skin: '#7c4b2f', skinD: '#5c3520', hair: '#120e0c', accent: '#de3a3a', style: 'short' },
    kreek: { skin: '#f1c6a3', skinD: '#d09f7d', hair: '#6b4427', accent: '#3cc470', style: 'swoop', headset: true },
    joe: { skin: '#f2c7a3', skinD: '#d4a381', hair: '#b58b52', accent: '#9150e0', style: 'side' },
    mateo: { skin: '#c99068', skinD: '#a6704c', hair: '#18120f', accent: '#f08a24', style: 'wavy', bigHelmet: true },
  };

  function drawHeadSmall(p, cfg, cx, cy, expr) {
    const skin = C(cfg.skin), skinD = C(cfg.skinD), hair = C(cfg.hair);
    const rx = cfg.wide ? 7.5 : 6.5, ry = 7.5;
    p.ellipse(cx, cy, rx, ry, skin);
    p.rect(cx + rx - 3, cy - 3, 3, 8, skinD); // shade right cheek
    // re-clip shading to the head
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy > 1 && p.get(x, y) === skinD) p.px(x, y, 0);
      }
    p.px(cx - rx - 0.5, cy + 1, skinD);
    p.px(cx + rx, cy + 1, skinD);
    // hair styles
    if (cfg.style === 'beanie') {
      p.ellipse(cx, cy - 5, rx + 0.5, 3.6, C(cfg.beanie));
      p.rect(cx - rx, cy - 3, rx * 2 + 1, 1, C('#34343c'));
      // beard
      for (let y = cy + 1; y <= cy + ry + 1; y++)
        for (let x = cx - rx; x <= cx + rx; x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1.05) p.px(x, y, C(cfg.beard));
        }
    } else if (cfg.style === 'short') {
      p.ellipse(cx, cy - 5, rx, 3, hair);
    } else if (cfg.style === 'swoop') {
      p.ellipse(cx, cy - 5, rx + 0.5, 3.5, hair);
      p.poly([[cx - rx, cy - 3], [cx + 2, cy - 4], [cx - rx + 1, cy - 1]], hair);
      p.px(cx - 2, cy - 7, mul(hair, 1.5));
    } else if (cfg.style === 'side') {
      p.ellipse(cx, cy - 5, rx + 0.5, 3.5, hair);
      p.rect(cx - rx, cy - 3, 4, 1, hair);
      p.px(cx + 2, cy - 7, mul(hair, 0.7));
      p.px(cx - 3, cy - 7, mul(hair, 1.3));
    } else if (cfg.style === 'wavy') {
      p.ellipse(cx, cy - 5, rx + 0.5, 3.5, hair);
      for (let i = -2; i <= 2; i++) p.circle(cx + i * 2.6, cy - 7.5 + (i % 2 ? 0.6 : 0), 1.6, hair);
    }
    // eyes
    const ey = cy + (cfg.style === 'beanie' ? 0 : 0);
    const eyeCol = C('#1a1414');
    if (expr === 'scared') {
      p.rect(cx - 4, ey - 1, 2, 2, C('#f4f4f4'));
      p.rect(cx + 2, ey - 1, 2, 2, C('#f4f4f4'));
      p.px(cx - 3, ey, eyeCol);
      p.px(cx + 3, ey, eyeCol);
    } else if (expr === 'grin') {
      p.rect(cx - 4, ey, 2, 1, eyeCol);
      p.rect(cx + 2, ey, 2, 1, eyeCol);
      p.px(cx - 3, ey - 1, E('#8ff8ff'));
      p.px(cx + 3, ey - 1, E('#8ff8ff'));
    } else {
      p.px(cx - 3, ey, eyeCol);
      p.px(cx - 3, ey - 1, eyeCol);
      p.px(cx + 3, ey, eyeCol);
      p.px(cx + 3, ey - 1, eyeCol);
      p.px(cx - 4, ey - 1, C('#f4f4f4'));
      p.px(cx + 2, ey - 1, C('#f4f4f4'));
    }
    // mouth
    const my = cy + 4;
    if (expr === 'scared') p.rect(cx - 1, my - 1, 2, 2, C('#3a1414'));
    else if (expr === 'grin') {
      p.rect(cx - 2, my, 5, 1, C('#f0f0f0'));
      p.px(cx - 3, my - 1, C('#5a2020'));
      p.px(cx + 3, my - 1, C('#5a2020'));
    } else p.rect(cx - 1, my, 3, 1, C('#6a3030'));
    if (cfg.headset) {
      p.line(cx - rx, cy - 1, cx - rx + 1, cy - 7, C('#1c1c1c'));
      p.line(cx - rx + 1, cy - 7, cx + rx - 1, cy - 7, C('#1c1c1c'));
      p.line(cx + rx - 1, cy - 7, cx + rx, cy - 1, C('#1c1c1c'));
      p.rect(cx - rx - 1.5, cy - 2, 2.5, 4, C('#26262b'));
      p.rect(cx + rx - 0.5, cy - 2, 2.5, 4, C('#26262b'));
      p.line(cx - rx, cy + 2, cx - 2, cy + 4, C('#26262b'));
      p.px(cx - 2, cy + 4, E('#5aff7a'));
    }
  }

  function drawAstronaut(cfg, o = {}) {
    const p = new Pix(40, 64);
    const cx = 20;
    const wide = cfg.wide ? 3 : 0;
    const helmet = !!o.helmet, frame = o.frame || 0, pose = o.pose || 'idle';
    const suit = C('#e7e3d9'), suitM = C('#c8c2b5'), suitD = C('#9a9387'), glove = C('#5b5e66'), boot = C('#3c3936');
    const acc = C(cfg.accent);
    const sitting = pose === 'sit';
    const yOff = sitting ? 8 : 0;
    // backpack
    p.rrect(cx - 12 - wide, 22 + yOff, 24 + wide * 2, 17, suitD, 2);
    // legs
    if (!sitting) {
      const lUp = frame === 1 ? 3 : 0, rUp = frame === 2 ? 3 : 0;
      p.rrect(cx - 9 - wide / 2, 42, 8 + wide / 2, 15 - lUp, suitM, 1);
      p.rrect(cx + 1, 42, 8 + wide / 2, 15 - rUp, suit, 1);
      p.rect(cx - 9 - wide / 2, 47 - lUp, 8 + wide / 2, 1, acc);
      p.rect(cx + 1, 47 - rUp, 8 + wide / 2, 1, acc);
      p.rrect(cx - 10 - wide / 2, 56 - lUp, 10 + wide / 2, 6, boot, 1);
      p.rrect(cx, 56 - rUp, 10 + wide / 2, 6, boot, 1);
      p.rect(cx - 10 - wide / 2, 61 - lUp, 10 + wide / 2, 1, C('#1e1c1b'));
      p.rect(cx, 61 - rUp, 10 + wide / 2, 1, C('#1e1c1b'));
    } else {
      p.rrect(cx - 10 - wide / 2, 48, 9 + wide / 2, 8, suitM, 1);
      p.rrect(cx + 1, 48, 9 + wide / 2, 8, suit, 1);
      p.rrect(cx - 10 - wide / 2, 55, 9, 7, boot, 1);
      p.rrect(cx + 1 + wide / 2, 55, 9, 7, boot, 1);
    }
    // torso
    const tw = 18 + wide * 2, tx = cx - 9 - wide;
    p.rrect(tx, 23 + yOff, tw, 20, suit, 2);
    p.rect(tx + tw - 4, 25 + yOff, 3, 16, suitM); // shading
    p.rect(tx, 30 + yOff, tw, 2, acc);
    p.rect(tx + 2, 26 + yOff, 5, 2, C('#f6f6f6'));
    p.px(tx + 3, 26 + yOff, C('#555555'));
    p.px(tx + 5, 26 + yOff, C('#555555'));
    p.circle(tx + tw - 6, 27 + yOff, 1.6, C('#e08a2a'));
    // chest control box w/ status lights (glow in the dark)
    p.rect(cx - 3, 34 + yOff, 7, 5, C('#7b7f86'));
    p.px(cx - 2, 35 + yOff, E('#5aff7a'));
    p.px(cx, 35 + yOff, E(cfg.accent));
    p.px(cx + 2, 35 + yOff, E('#ff5a4a'));
    p.rect(tx, 41 + yOff, tw, 2, suitD);
    // arms
    const armY = 24 + yOff;
    if (pose === 'wave') {
      p.rrect(tx - 5, armY, 5, 17, suitM, 1);
      p.rrect(tx - 5, armY + 16, 5, 4, glove, 1);
      p.rrect(tx + tw, armY - 12, 5, 16, suit, 1);
      p.rrect(tx + tw, armY - 15, 5, 4, glove, 1);
    } else if (pose === 'lean') {
      p.rrect(tx - 5, armY + 1, 5, 17, suitM, 1);
      p.rrect(tx - 5, armY + 17, 5, 4, glove, 1);
      p.rrect(tx + tw, armY + 1, 5, 17, suit, 1);
      p.rrect(tx + tw, armY + 17, 5, 4, glove, 1);
    } else {
      const sw = pose === 'run' || frame ? (frame === 1 ? 2 : frame === 2 ? -2 : 0) : 0;
      p.rrect(tx - 5, armY + sw, 5, 17, suitM, 1);
      p.rrect(tx - 5, armY + 16 + sw, 5, 4, glove, 1);
      p.rrect(tx + tw, armY - sw, 5, 17, suit, 1);
      p.rrect(tx + tw, armY + 16 - sw, 5, 4, glove, 1);
    }
    p.rect(tx - 5, armY + 4, 5, 1, acc);
    p.rect(tx + tw, armY + 4, 5, 1, acc);
    // collar ring
    p.ellipse(cx, 23 + yOff, 8 + wide / 2, 2.5, suitD);
    // head
    const hy = 13 + yOff;
    drawHeadSmall(p, cfg, cx, hy, o.expr || 'n');
    if (helmet) {
      const hr = cfg.bigHelmet ? 12.5 : 10.5;
      // glass: tint everything inside, fill empty with dark glass
      for (let y = Math.floor(hy - hr); y <= hy + hr; y++)
        for (let x = Math.floor(cx - hr); x <= cx + hr; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - hy);
          if (d > hr - 1) continue;
          const c = p.get(x, y);
          p.px(x, y, c >>> 24 ? (c >>> 24 === 254 ? c : mix(c, C('#6f9fd6'), 0.22)) : C('#1d2a3a'));
        }
      p.ring(cx, hy, hr - 1.2, hr + 0.4, C('#d9dde3'));
      p.ring(cx, hy, hr + 0.4, hr + 1.2, C('#8f969e'));
      for (let a = 3.6; a < 4.3; a += 0.05) p.px(cx + Math.cos(a) * (hr - 3), hy + Math.sin(a) * (hr - 3), C('#ffffff'));
      p.px(cx + 3, hy - hr + 4, C('#ffffff'));
      // little helmet lamp (emissive)
      p.rect(cx - 2, hy - hr - 1, 4, 2, C('#b8bec6'));
      p.px(cx - 1, hy - hr - 1, E('#fff2c0'));
      p.px(cx, hy - hr - 1, E('#fff2c0'));
    }
    p.outline(OUT);
    return p;
  }

  // =====================================================================
  //                            THE KIES
  // =====================================================================
  const IRON = C('#2b2623'), IRON_L = C('#544840'), RUST = C('#6e4227'), BRASS = C('#b8913a'), BRASS_L = C('#e3c46e');
  function smallKey(p, x, y, col, ang = Math.PI / 2, len = 5) {
    p.ring(x, y, 0.6, 1.8, col);
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    p.line(x + Math.cos(ang) * 1.6, y + Math.sin(ang) * 1.6, ex, ey, col);
    p.px(ex + Math.cos(ang + 1.57), ey + Math.sin(ang + 1.57), col);
    p.px(ex - Math.cos(ang) + Math.cos(ang + 1.57), ey - Math.sin(ang) + Math.sin(ang + 1.57), col);
  }
  function drawKies(frame = 'idle1') {
    const p = new Pix(48, 80);
    const lunge = frame === 'lunge', frozen = frame === 'frozen', sit = frame === 'sit';
    const t = frame === 'idle2' || frame === 'walk2' ? 1 : 0;
    const hx = 24 + (t ? 1 : 0), hy = 16 + (lunge ? 3 : 0) + (sit ? 10 : 0);
    // arms (behind)
    const armCol = C('#231f1d');
    const shY = hy + 18;
    if (lunge) {
      p.line(21, shY, 6, hy - 2, armCol, 2);
      p.line(27, shY, 42, hy - 2, armCol, 2);
      for (let i = 0; i < 3; i++) {
        p.line(6, hy - 2, 2 + i * 2, hy - 9, armCol);
        p.line(42, hy - 2, 40 + i * 2, hy - 9, armCol);
      }
    } else if (sit) {
      p.line(21, shY, 12, shY + 12, armCol, 2);
      p.line(27, shY, 36, shY + 12, armCol, 2);
    } else {
      const sw = t ? 1 : -1;
      p.line(21, shY, 11 + sw, 42, armCol, 2);
      p.line(11 + sw, 42, 7 + sw, 60, armCol, 2);
      p.line(27, shY, 37 - sw, 42, armCol, 2);
      p.line(37 - sw, 42, 41 - sw, 60, armCol, 2);
      for (let i = 0; i < 3; i++) {
        p.line(7 + sw, 60, 4 + sw + i * 3, 66, armCol);
        p.line(41 - sw, 60, 38 - sw + i * 3, 66, armCol);
      }
      smallKey(p, 10 + sw, 50, BRASS, Math.PI / 2 + 0.2);
      smallKey(p, 38 - sw, 47, C('#8d8f94'), Math.PI / 2 - 0.3);
      smallKey(p, 13 + sw, 38, BRASS_L, Math.PI / 2);
    }
    // legs = the key's bit/teeth
    if (!sit) {
      const k = frame === 'walk1' ? 2 : frame === 'walk2' ? -2 : 0;
      p.poly([[21, 58], [12 - k, 79], [16 - k, 79], [24, 64]], IRON);
      p.poly([[27, 58], [36 + k, 79], [32 + k, 79], [25, 64]], IRON);
      p.poly([[23, 62], [22, 79], [26, 79], [26, 62]], C('#1f1b19'));
      p.poly([[27, 60], [31, 64], [27, 66]], IRON_L);
    } else {
      p.rect(19, 60, 10, 8, IRON);
    }
    // shaft / blade
    const sTop = hy + 13, sBot = sit ? 66 : 60;
    p.rect(21, sTop, 6, sBot - sTop, IRON);
    p.rect(21, sTop, 1, sBot - sTop, IRON_L);
    p.rect(25, sTop, 1, sBot - sTop, C('#191513'));
    for (let y = sTop + 4; y < sBot - 2; y += 7) {
      p.rect(27, y, 3, 3, IRON);
      p.px(29, y + 1, IRON_L);
    }
    // glowing cracks
    p.px(23, sTop + 8, E('#5ce8f0'));
    p.px(23, sTop + 9, E('#5ce8f0'));
    p.px(24, sTop + 17, E('#5ce8f0'));
    p.px(22, sTop + 25, E('#2fa8b0'));
    // the bow (ring head)
    const ro = 14, ri = 7.2;
    for (let y = hy - ro - 1; y <= hy + ro + 1; y++)
      for (let x = hx - ro - 1; x <= hx + ro + 1; x++) {
        const dx = x + 0.5 - hx, dy = y + 0.5 - hy;
        const d = Math.hypot(dx, dy);
        if (d < ri || d > ro) continue;
        const ang = Math.atan2(dy, dx);
        // decorative notches in the outer edge
        if (d > ro - 2.2 && Math.abs(Math.sin(ang * 6)) > 0.9) continue;
        let c = IRON;
        if (dx + dy < -9) c = IRON_L;
        else if (dx + dy > 10) c = C('#171311');
        if (U.hash2(x, y, 5) > 0.83) c = RUST;
        p.px(x, y, c);
      }
    // inner teeth on the hole's rim
    const teeth = lunge ? 10 : 7;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2 + 0.2;
      const len = lunge ? 3.5 : 2;
      p.line(hx + Math.cos(a) * ri, hy + Math.sin(a) * ri, hx + Math.cos(a) * (ri - len), hy + Math.sin(a) * (ri - len), C('#d8d2c4'));
    }
    // the eye floating in the hole
    const er = frozen ? 2 : lunge ? 4.2 : 3.2;
    p.circle(hx, hy, er + 1.2, E('#1b6c74'));
    p.circle(hx, hy, er, E('#8ff8ff'));
    p.circle(hx - 0.8, hy - 0.8, er * 0.35, E('#ffffff'));
    if (!frozen) p.rect(hx - 0.5, hy - er + 0.5, 1, er * 2 - 1, C('#071416'));
    p.outline(C('#0a0908'));
    return p;
  }

  function drawJumpscare() {
    const S = 200;
    const p = new Pix(S, S);
    const hx = 100, hy = 96, ro = 92, ri = 48;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const dx = x + 0.5 - hx, dy = y + 0.5 - hy;
        const d = Math.hypot(dx, dy);
        if (d < ri || d > ro) continue;
        const ang = Math.atan2(dy, dx);
        if (d > ro - 9 && Math.abs(Math.sin(ang * 6)) > 0.86) continue;
        const n = U.fbm(x / 14, y / 14, 4, 99);
        let c = mix(C('#2e2724'), C('#7a4527'), n > 0.55 ? (n - 0.55) * 3 : 0);
        const light = U.clamp(1.1 - (dx + dy + 60) / 240, 0.45, 1.25);
        c = mul(c, light * (0.85 + U.hash2(x, y, 3) * 0.25));
        p.px(x, y, c);
      }
    // serrated inner teeth
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const a1 = a - 0.11, a2 = a + 0.11;
      const len = 14 + (i % 3) * 5;
      p.poly(
        [
          [hx + Math.cos(a1) * (ri + 2), hy + Math.sin(a1) * (ri + 2)],
          [hx + Math.cos(a) * (ri - len), hy + Math.sin(a) * (ri - len)],
          [hx + Math.cos(a2) * (ri + 2), hy + Math.sin(a2) * (ri + 2)],
        ],
        mix(C('#e6dfcf'), C('#8a8170'), (i % 4) / 4)
      );
    }
    // eye
    p.circle(hx, hy, 30, E('#0d3b40'));
    p.circle(hx, hy, 25, E('#3fd8e4'));
    p.circle(hx, hy, 19, E('#9ffaff'));
    p.rect(hx - 3, hy - 20, 6, 40, C('#041011'));
    p.circle(hx - 9, hy - 9, 5, E('#ffffff'));
    // veins
    const rnd = U.rng(4);
    for (let i = 0; i < 9; i++) {
      let a = rnd() * Math.PI * 2, r = 25;
      let x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r;
      for (let k = 0; k < 6; k++) {
        const nx = x + Math.cos(a) * -3 + (rnd() - 0.5) * 3, ny = y + Math.sin(a) * -3 + (rnd() - 0.5) * 3;
        p.line(x, y, nx, ny, E('#1a7f88'));
        x = nx;
        y = ny;
      }
    }
    // dangling keys
    for (let i = 0; i < 6; i++) {
      const a = 0.6 + i * 0.35;
      smallKey(p, hx + Math.cos(a) * 88, hy + Math.sin(a) * 88, i % 2 ? BRASS : C('#8d8f94'), Math.PI / 2, 12);
    }
    p.outline(C('#000000'));
    return p;
  }

  function drawKiesShip() {
    const p = new Pix(192, 96);
    const iron = C('#29231f');
    // shaft
    p.rect(80, 40, 106, 15, iron);
    p.rect(80, 40, 106, 2, C('#55493f'));
    p.rect(80, 53, 106, 2, C('#120f0d'));
    // bit teeth hanging down
    p.poly([[120, 54], [126, 84], [134, 84], [138, 54]], iron);
    p.poly([[142, 54], [146, 74], [156, 74], [160, 54]], iron);
    p.poly([[164, 54], [168, 90], [180, 90], [184, 54]], iron);
    // tip
    p.poly([[186, 40], [191, 47], [186, 55]], iron);
    // bow ring with portal
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 96; x++) {
        const d = Math.hypot(x + 0.5 - 44, y + 0.5 - 47);
        if (d <= 40 && d >= 24) {
          const ang = Math.atan2(y - 47, x - 44);
          if (d > 37 && Math.abs(Math.sin(ang * 8)) > 0.9) continue;
          p.px(x, y, U.hash2(x, y, 8) > 0.8 ? C('#6e4227') : d > 36 || x + y < 70 ? C('#4a3f38') : iron);
        } else if (d < 24) {
          const sw = 0.5 + 0.5 * Math.sin(Math.atan2(y - 47, x - 44) * 3 + d * 0.5);
          p.px(x, y, E(sw > 0.6 ? '#9ffaff' : d < 10 ? '#ffffff' : '#2fb8c4'));
        }
      }
    // running lights
    for (let x = 88; x < 184; x += 10) p.rect(x, 46, 3, 3, E(x % 20 ? '#8ff8ff' : '#ff6a3a'));
    // hanging small keys (antennae)
    for (let i = 0; i < 5; i++) smallKey(p, 96 + i * 18, 58, BRASS, Math.PI / 2, 7);
    p.outline(C('#0a0908'));
    return p;
  }

  // =====================================================================
  //                               PROPS
  // =====================================================================
  function propTable() {
    const p = new Pix(48, 26);
    p.rect(0, 4, 48, 4, C('#8d949c'));
    p.rect(0, 4, 48, 1, C('#c3c9cf'));
    p.rect(2, 8, 44, 2, C('#4d535a'));
    p.rect(4, 10, 3, 16, C('#5d636a'));
    p.rect(41, 10, 3, 16, C('#5d636a'));
    p.rect(22, 10, 4, 16, C('#4a4f55'));
    // tray + milk
    p.rect(8, 1, 12, 3, C('#3a8a8a'));
    p.rect(12, -2, 3, 4, C('#f0f0f0'));
    p.rect(30, 2, 8, 2, C('#c9b28a'));
    p.outline(OUT);
    return p;
  }
  function propChair() {
    const p = new Pix(20, 26);
    p.rect(3, 0, 14, 12, C('#5a6c86'));
    p.rect(3, 0, 14, 2, C('#7d90aa'));
    p.rect(2, 12, 16, 3, C('#4a5a72'));
    p.rect(3, 15, 2, 11, C('#3a3f45'));
    p.rect(15, 15, 2, 11, C('#3a3f45'));
    p.outline(OUT);
    return p;
  }
  function propTreadmill() {
    const p = new Pix(44, 30);
    p.rect(2, 22, 40, 6, C('#2a2d31'));
    p.rect(4, 21, 36, 2, C('#4c5157'));
    p.rect(34, 2, 3, 20, C('#5c6168'));
    p.rect(26, 2, 14, 6, C('#3a3f45'));
    p.rect(28, 3, 8, 3, E('#ff5a3a'));
    text(p, '40', 29, 3, E('#ffd060'));
    p.outline(OUT);
    return p;
  }
  function propSeat() {
    const p = new Pix(24, 32);
    p.rrect(4, 0, 16, 18, C('#3d4757'), 3);
    p.rect(6, 2, 12, 2, C('#5d6a7d'));
    p.rect(2, 16, 20, 5, C('#2f3743'));
    p.rect(10, 21, 4, 9, C('#30343a'));
    p.rect(4, 29, 16, 3, C('#24282d'));
    p.outline(OUT);
    return p;
  }
  function propCrate() {
    const p = new Pix(30, 26);
    bevel(p, 0, 0, 30, 26, C('#6b5233'), C('#94764e'), C('#3b2c1b'));
    for (let y = 5; y < 24; y += 5) p.rect(1, y, 28, 1, C('#55412a'));
    p.line(2, 2, 27, 23, C('#55412a'), 2);
    p.outline(OUT);
    return p;
  }
  function propSnack(kind) {
    const p = new Pix(14, 14);
    if (kind === 'alfredo') {
      // a heaped bowl of chicken Alfredo with a fork in it
      p.rrect(1, 9, 12, 4, C('#eef0f3'), 2);
      p.rect(2, 12, 10, 1, C('#c3c9d0'));
      p.rrect(2, 3, 10, 7, C('#f0d68a'), 3);
      for (const [x, y] of [[3, 7], [4, 5], [6, 8], [7, 4], [9, 6], [10, 8], [5, 6], [8, 8]]) p.px(x, y, C('#d4b15e'));
      p.rect(3, 6, 2, 1, C('#c4874a'));
      p.rect(8, 5, 2, 1, C('#c4874a'));
      p.rect(6, 7, 2, 1, C('#c4874a'));
      p.px(9, 5, C('#7a4a22'));
      p.px(4, 6, C('#7a4a22'));
      p.px(5, 4, C('#4f9a3c'));
      p.px(9, 8, C('#4f9a3c'));
      p.px(3, 8, C('#4f9a3c'));
      p.line(11, 0, 10, 4, C('#c8cdd2'));
      p.px(12, 0, C('#c8cdd2'));
    } else if (kind === 'icecream') {
      p.rrect(2, 1, 10, 12, C('#c9ced4'), 1);
      p.rect(3, 4, 8, 2, C('#f08ab0'));
      p.rect(3, 6, 8, 2, C('#f2ecdc'));
      p.rect(3, 8, 8, 2, C('#8a5a3a'));
    } else {
      p.circle(7, 7, 5.5, C('#c08a4a'));
      p.px(5, 5, C('#4a2a1a'));
      p.px(8, 6, C('#4a2a1a'));
      p.px(6, 9, C('#4a2a1a'));
      p.px(9, 9, C('#4a2a1a'));
    }
    p.outline(OUT);
    // sparkle (emissive) so they can be spotted in the dark
    p.px(1, 1, E('#fff6b0'));
    p.px(12, 2, E('#fff6b0'));
    return p;
  }
  function propBattery() {
    const p = new Pix(10, 16);
    p.rect(3, 0, 4, 2, C('#c0c0c0'));
    p.rect(1, 2, 8, 14, C('#1d1d1d'));
    p.rect(1, 2, 8, 5, C('#e0b020'));
    p.rect(2, 9, 6, 1, E('#5aff7a'));
    p.rect(2, 11, 6, 1, E('#5aff7a'));
    p.rect(2, 13, 6, 1, E('#5aff7a'));
    p.outline(OUT);
    return p;
  }
  function propAmmo() {
    const p = new Pix(18, 12);
    p.rect(1, 4, 16, 8, C('#c85a14'));
    p.rect(1, 4, 16, 1, C('#f08a3a'));
    for (let i = 0; i < 4; i++) {
      p.rect(3 + i * 3.5, 0, 2, 4, C('#d82a22'));
      p.px(3 + i * 3.5, 0, E('#ff9a8a'));
    }
    p.outline(OUT);
    return p;
  }
  function propIgnitionKey() {
    const p = new Pix(26, 14);
    p.ring(6, 7, 2, 5.5, E('#f2c84a'));
    p.rect(11, 6, 12, 3, E('#e8b830'));
    p.rect(17, 9, 2, 3, E('#e8b830'));
    p.rect(21, 9, 2, 2, E('#e8b830'));
    p.rect(1, 9, 4, 5, C('#c0392b'));
    p.px(8, 4, E('#ffffff'));
    p.outline(OUT);
    return p;
  }
  function propFuelCell() {
    const p = new Pix(16, 26);
    p.rrect(2, 2, 12, 22, C('#6b737d'), 2);
    p.rect(4, 5, 8, 16, E('#3ff0c8'));
    p.rect(5, 6, 2, 14, E('#c8fff0'));
    p.rect(1, 0, 14, 3, C('#3d4249'));
    p.rect(1, 23, 14, 3, C('#3d4249'));
    p.outline(OUT);
    return p;
  }
  function propHelmet() {
    const p = new Pix(22, 18);
    p.circle(11, 10, 8.5, C('#dde1e6'));
    p.circle(11, 10, 6.5, C('#1d2a3a'));
    p.line(8, 6, 14, 13, C('#cfe6ff'));
    p.line(11, 5, 9, 11, C('#cfe6ff'));
    p.rect(3, 15, 16, 3, C('#9a9387'));
    p.rect(9, 0, 4, 2, C('#f08a24'));
    p.outline(OUT);
    return p;
  }
  function propRadio() {
    const p = new Pix(10, 18);
    p.rect(7, 0, 1, 5, C('#2a2a2a'));
    p.rrect(1, 4, 8, 14, C('#2f3338'), 1);
    p.rect(2, 6, 6, 4, C('#9ac49a'));
    for (let i = 0; i < 3; i++) p.rect(2, 12 + i * 2, 6, 1, C('#1a1c1f'));
    p.px(7, 5, E('#ff3a3a'));
    p.outline(OUT);
    return p;
  }
  function propHeadset() {
    const p = new Pix(20, 12);
    p.ring(10, 10, 6, 8, C('#1e1e22'));
    p.rect(0, 0, 20, 4, 0);
    p.rect(1, 6, 4, 6, C('#2a2a30'));
    p.rect(15, 6, 4, 6, C('#2a2a30'));
    p.rect(0, 9, 2, 3, 0);
    p.line(3, 11, 9, 11, C('#2a2a30'));
    p.px(9, 11, E('#5aff7a'));
    p.outline(OUT);
    return p;
  }
  function propKeyPile() {
    const p = new Pix(64, 26);
    p.ellipse(32, 24, 31, 11, C('#3a2e22'));
    const rnd = U.rng(12);
    for (let i = 0; i < 140; i++) {
      const a = rnd() * Math.PI;
      const r = Math.sqrt(rnd());
      const x = 32 + Math.cos(a) * r * 30 * (rnd() < 0.5 ? -1 : 1), y = 24 - Math.sin(a) * r * 18;
      smallKey(p, x, y, rnd() < 0.65 ? BRASS : rnd() < 0.5 ? BRASS_L : C('#8d8f94'), rnd() * 6.28, 3 + rnd() * 3);
    }
    p.outline(C('#0a0908'));
    return p;
  }
  function propKeyScatter() {
    const p = new Pix(40, 8);
    const rnd = U.rng(5);
    for (let i = 0; i < 9; i++) smallKey(p, 3 + rnd() * 34, 3 + rnd() * 3, rnd() < 0.6 ? BRASS : C('#8d8f94'), rnd() * 6.28, 3);
    return p;
  }
  function propNotebook() {
    const p = new Pix(14, 10);
    p.rect(1, 2, 12, 8, C('#6a3a8a'));
    p.rect(2, 3, 10, 6, C('#efe8d8'));
    for (let i = 0; i < 3; i++) p.rect(3, 4 + i * 2, 7, 1, C('#7a7a8a'));
    p.outline(OUT);
    return p;
  }
  function propAlfredoStack() {
    // Joe's hoard: takeout trays of chicken Alfredo
    const p = new Pix(36, 16);
    const tray = (x, y, open) => {
      p.rect(x, y + 2, 10, 3, C('#b4bac1'));
      p.rect(x, y + 2, 10, 1, C('#e4e7eb'));
      if (open) {
        p.rrect(x + 1, y, 8, 3, C('#f3e2ae'), 1);
        p.px(x + 3, y, C('#b9823f'));
        p.px(x + 6, y + 1, C('#b9823f'));
      } else p.rect(x, y + 1, 10, 1, C('#f5f3ec'));
    };
    tray(2, 10, false);
    tray(13, 10, true);
    tray(24, 10, false);
    tray(7, 6, true);
    tray(18, 6, false);
    tray(13, 2, true);
    p.outline(OUT);
    return p;
  }
  function propLamp() {
    const p = new Pix(12, 72);
    p.rect(5, 10, 2, 62, C('#2e2926'));
    p.rect(1, 68, 10, 4, C('#221e1c'));
    p.rrect(1, 2, 10, 9, C('#3b3430'), 2);
    p.rect(2, 5, 8, 4, E('#ffd890'));
    p.rect(3, 6, 6, 2, E('#fffbe8'));
    p.outline(OUT);
    return p;
  }
  function propDebris() {
    const p = new Pix(34, 16);
    p.poly([[0, 16], [6, 6], [14, 9], [20, 2], [27, 10], [34, 16]], C('#8f959c'));
    p.poly([[4, 16], [9, 10], [16, 14]], C('#5f656c'));
    p.line(18, 4, 28, 14, C('#c8a020'), 2);
    p.outline(OUT);
    return p;
  }
  function propParticleKey(v) {
    const p = new Pix(10, 10);
    smallKey(p, 4, 4, v % 2 ? BRASS : C('#9a9ca2'), [0.4, 1.9, 3.3][v % 3], 4);
    return p;
  }
  function propGunCase() {
    const p = new Pix(28, 14);
    bevel(p, 0, 2, 28, 12, C('#c85a14'), C('#f08a3a'), C('#5a2406'));
    p.rect(5, 5, 14, 3, C('#2a2a2e'));
    p.rect(17, 5, 4, 6, C('#2a2a2e'));
    p.rect(3, 10, 22, 1, C('#f4f0e6'));
    p.px(24, 4, E('#ffb030'));
    p.outline(OUT);
    return p;
  }
  function propLongTable() {
    const p = new Pix(64, 22);
    p.rect(0, 4, 64, 4, C('#3a4a50'));
    p.rect(0, 4, 64, 1, C('#5f7a82'));
    p.rect(3, 8, 3, 14, C('#252c30'));
    p.rect(58, 8, 3, 14, C('#252c30'));
    for (let i = 0; i < 4; i++) {
      p.rect(6 + i * 15, 1, 9, 3, C('#3a8a8a'));
      p.rect(8 + i * 15, -1, 2, 3, C('#f0f0f0'));
    }
    p.outline(OUT);
    return p;
  }
  function propMilk() {
    // the empty seat's tray, waiting
    const p = new Pix(16, 12);
    p.rect(0, 8, 16, 3, C('#3a8a8a'));
    p.rect(3, 2, 5, 6, C('#f0f0f0'));
    p.rect(3, 4, 5, 2, C('#4a8ad8'));
    p.rect(10, 6, 4, 2, C('#c9b28a'));
    p.outline(OUT);
    return p;
  }

  // =====================================================================
  //                       VIEW MODELS (screen space)
  // =====================================================================
  // CaseOh's emergency flare launcher (six-shot drum). Light is the only thing the Kies fear.
  function vmGun(state = 'idle') {
    const p = new Pix(150, 110);
    const org = C('#f07a1c'), orgL = C('#ffb066'), orgD = C('#a84a0c');
    const blk = C('#232428'), blkL = C('#3c3f46');
    const glove = C('#5b5e66'), gloveL = C('#7f838c'), suit = C('#e3dfd5'), suitD = C('#a7a093');
    const rot = state === 'reload' ? 0.5 : 0;
    const ox = state === 'reload' ? 10 : 0, oy = state === 'reload' ? 22 : state === 'recoil' ? -8 : 0;
    // sleeve
    p.poly([[96 + ox, 110], [150, 110], [150, 70 + oy], [118 + ox, 62 + oy]], suit);
    p.poly([[118 + ox, 62 + oy], [150, 70 + oy], [150, 76 + oy], [116 + ox, 68 + oy]], C('#3a72e0'));
    p.poly([[96 + ox, 110], [120 + ox, 110], [126 + ox, 80 + oy], [108 + ox, 74 + oy]], suitD);
    // rubber grip
    p.poly([[82 + ox, 64 + oy], [100 + ox, 58 + oy], [112 + ox, 92 + oy], [92 + ox, 98 + oy]], blk);
    for (let i = 0; i < 4; i++) p.line(88 + ox + i * 2, 68 + oy + i * 6, 102 + ox + i * 2, 64 + oy + i * 6, blkL);
    // frame + drum
    const bx = 56 + ox, by = 40 + oy + rot * 14;
    p.poly([[bx, by], [bx + 46, by - 6], [bx + 50, by + 18], [bx + 6, by + 24]], org);
    p.line(bx, by, bx + 46, by - 6, orgL);
    p.rect(bx + 16, by + 1, 26, 18, orgD);
    for (let i = 0; i < 3; i++) {
      p.circle(bx + 21 + i * 8, by + 10, 3, C('#d82a22'));
      p.px(bx + 20 + i * 8, by + 9, C('#ff8a7a'));
    }
    // fat barrel toward screen centre (up-left)
    p.poly([[bx - 32, by - 18], [bx + 4, by - 4], [bx + 8, by + 10], [bx - 28, by - 2]], org);
    p.line(bx - 32, by - 18, bx + 4, by - 4, orgL);
    p.line(bx - 28, by - 2, bx + 8, by + 10, orgD);
    p.ellipse(bx - 30, by - 10, 4, 8, blk);
    p.ellipse(bx - 30, by - 10, 2.5, 5, state === 'reload' ? blkL : C('#d82a22'));
    // hammer + trigger guard
    p.poly([[bx + 44, by - 6], [bx + 52, by - 16], [bx + 56, by - 12], [bx + 50, by]], blk);
    p.ring(bx + 30, by + 26, 5, 7, blk);
    // hand
    p.poly([[80 + ox, 60 + oy], [110 + ox, 54 + oy], [120 + ox, 84 + oy], [92 + ox, 96 + oy], [76 + ox, 80 + oy]], glove);
    for (let i = 0; i < 3; i++) p.rect(78 + ox, 68 + i * 7 + oy, 16, 5, gloveL);
    p.rect(70 + ox, 62 + oy, 14, 6, gloveL);
    p.outline(C('#0b0c0f'));
    return p;
  }
  function vmFlash() {
    const p = new Pix(64, 64);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const dx = x - 32, dy = y - 32;
        const a = Math.atan2(dy, dx);
        const r = Math.hypot(dx, dy);
        const lim = 10 + Math.abs(Math.sin(a * 4)) * 20;
        if (r < lim) p.px(x, y, E(r < 7 ? '#ffffff' : r < lim * 0.6 ? '#ffd2c4' : '#ff4a32'));
      }
    return p;
  }
  function vmTray() {
    const p = new Pix(220, 90);
    p.poly([[10, 50], [210, 50], [220, 90], [0, 90]], C('#2f7f82'));
    p.poly([[18, 54], [202, 54], [210, 88], [10, 88]], C('#3a9a9d'));
    p.rect(30, 58, 60, 24, C('#3a9a9d'));
    p.rect(100, 58, 50, 24, C('#368f92'));
    p.ellipse(120, 68, 18, 8, C('#f2efe6'));
    p.ellipse(60, 70, 20, 8, C('#a8682c'));
    p.ellipse(56, 66, 10, 4, C('#c4803a'));
    // milk carton
    p.rect(160, 18, 30, 44, C('#f4f4f0'));
    p.poly([[160, 18], [175, 6], [190, 18]], C('#e6e6e0'));
    p.rect(160, 30, 30, 12, C('#3f7fd6'));
    text(p, 'MILK', 167, 33, C('#ffffff'));
    // gloves
    p.rrect(0, 62, 22, 28, C('#5b5e66'), 4);
    p.rrect(198, 62, 22, 28, C('#5b5e66'), 4);
    p.outline(C('#0b0c0f'));
    return p;
  }

  // =====================================================================
  //                         PORTRAITS (64x64)
  // =====================================================================
  function portrait(name, expr = 'n') {
    const cfg = CREW[name];
    const p = new Pix(64, 64);
    const cx = 32, cy = 28;
    const skin = C(cfg.skin), skinD = C(cfg.skinD), hair = C(cfg.hair);
    const suit = C('#e7e3d9'), suitD = C('#a39c90'), acc = C(cfg.accent);
    // shoulders
    p.ellipse(cx, 70, 31, 18, suit);
    p.ellipse(cx + 18, 70, 12, 16, C('#c9c3b6'));
    p.rect(0, 56, 64, 3, acc);
    p.ellipse(cx, 52, 15, 5, suitD);
    p.rect(8, 60, 8, 3, C('#f6f6f6'));
    p.circle(52, 61, 3, C('#e08a2a'));
    // neck
    p.rect(cx - 6, 40, 12, 10, skinD);
    const rx = cfg.wide ? 17 : 15, ry = 17;
    // ears
    p.ellipse(cx - rx + 1, cy + 2, 3.5, 5, skinD);
    p.ellipse(cx + rx - 1, cy + 2, 3.5, 5, skinD);
    // head
    p.ellipse(cx, cy, rx, ry, skin);
    // shading on the right
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = cx; x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && dx > 0.55 - dy * 0.1) p.px(x, y, skinD);
      }
    // hair
    const hairCap = (h, extra = 0) => {
      for (let y = cy - ry - 2; y < cy - ry + h; y++)
        for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
          const dx = (x + 0.5 - cx) / (rx + 1 + extra), dy = (y + 0.5 - cy) / (ry + 1.5);
          if (dx * dx + dy * dy <= 1) p.px(x, y, hair);
        }
    };
    if (cfg.style === 'beanie') {
      hairCap(12);
      for (let y = cy - ry - 3; y < cy - 5; y++)
        for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
          const dx = (x + 0.5 - cx) / (rx + 2), dy = (y + 0.5 - cy) / (ry + 2);
          if (dx * dx + dy * dy <= 1) p.px(x, y, C(cfg.beanie));
        }
      p.rect(cx - rx - 1, cy - 9, rx * 2 + 3, 4, C('#2e2e36'));
      p.rect(cx - rx - 1, cy - 9, rx * 2 + 3, 1, C('#45454f'));
    } else if (cfg.style === 'short') {
      hairCap(9);
      p.rect(cx - rx, cy - 8, 2, 6, mul(hair, 1.4));
      p.rect(cx + rx - 2, cy - 8, 2, 6, mul(hair, 1.4));
    } else if (cfg.style === 'swoop') {
      hairCap(11, 1);
      p.poly([[cx - rx - 1, cy - 6], [cx + 6, cy - 10], [cx + 2, cy - 6], [cx - rx + 4, cy - 2]], hair);
      p.line(cx - 6, cy - 15, cx + 4, cy - 14, mul(hair, 1.4));
    } else if (cfg.style === 'side') {
      hairCap(11, 1);
      p.poly([[cx - rx - 1, cy - 7], [cx + 2, cy - 9], [cx - 4, cy - 5], [cx - rx + 2, cy - 3]], hair);
      p.line(cx + 5, cy - 17, cx + 4, cy - 10, mul(hair, 0.7));
      p.line(cx - 8, cy - 15, cx, cy - 15, mul(hair, 1.35));
    } else if (cfg.style === 'wavy') {
      hairCap(11, 1);
      for (let i = -3; i <= 3; i++) p.circle(cx + i * 4.4, cy - ry + 1 + (i % 2 ? 1.5 : 0), 3.4, hair);
      p.circle(cx - rx, cy - 6, 3, hair);
      p.circle(cx + rx, cy - 6, 3, hair);
    }
    // beard
    if (cfg.beard) {
      for (let y = cy + 3; y <= cy + ry + 2; y++)
        for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
          const dx = (x + 0.5 - cx) / (rx + 0.5), dy = (y + 0.5 - cy) / (ry + 1.5);
          if (dx * dx + dy * dy <= 1 && (Math.abs(dx) > 0.55 || y > cy + 6)) p.px(x, y, C(cfg.beard));
        }
      p.rect(cx - 6, cy + 7, 12, 2, C(cfg.beard));
    }
    // brows
    const browY = cy - 4;
    const brow = mul(C(cfg.style === 'beanie' ? cfg.beard : cfg.hair), 0.9);
    const by = { s: -2, a: 1, x: 1, w: 0, l: -1 }[expr] || 0;
    if (expr === 'a' || expr === 'x') {
      p.line(cx - 10, browY - 1 + by, cx - 3, browY + 1 + by, brow, 2);
      p.line(cx + 3, browY + 1 + by, cx + 10, browY - 1 + by, brow, 2);
    } else {
      p.rect(cx - 10, browY + by, 7, 2, brow);
      p.rect(cx + 3, browY + by, 7, 2, brow);
    }
    // eyes
    const ey = cy + 1;
    const white = C('#f6f4ef'), iris = C('#2a1c14'), dark = C('#120d0a');
    const eye = (ex) => {
      if (expr === 'l' || expr === 'h') {
        p.line(ex - 3, ey + 1, ex, ey - 1, dark, 1);
        p.line(ex, ey - 1, ex + 3, ey + 1, dark, 1);
        return;
      }
      if (expr === 's') {
        p.ellipse(ex, ey, 3.6, 3.6, white);
        p.rect(ex - 0.5, ey - 0.5, 2, 2, dark);
        return;
      }
      p.ellipse(ex, ey, 3.4, 2.4, white);
      p.rect(ex - 1, ey - 1.5, 3, 3, iris);
      p.px(ex, ey - 1, C('#ffffff'));
      if (expr === 'w') p.rect(ex - 3.5, ey - 2.5, 8, 2, skin); // deadpan lids
      if (expr === 'x') {
        p.rect(ex - 3.5, ey - 2.5, 8, 1, skin);
        p.px(ex + 1, ey, E('#8ff8ff'));
      }
    };
    eye(cx - 6);
    eye(cx + 6);
    // nose
    p.rect(cx - 1, cy + 4, 2, 4, skinD);
    p.px(cx + 1, cy + 7, mul(skinD, 0.85));
    // mouth
    const my = cy + 11;
    const lip = C('#7a3434'), mouthD = C('#2a0c0c'), teeth = C('#f4f0e6');
    if (expr === 't') {
      p.rect(cx - 4, my - 1, 8, 3, mouthD);
      p.rect(cx - 3, my - 1, 6, 1, teeth);
    } else if (expr === 's') {
      p.ellipse(cx, my, 3, 3.4, mouthD);
    } else if (expr === 'h') {
      p.line(cx - 6, my - 1, cx - 3, my + 1, lip);
      p.rect(cx - 3, my + 1, 6, 1, lip);
      p.line(cx + 3, my + 1, cx + 6, my - 1, lip);
    } else if (expr === 'x') {
      p.rect(cx - 6, my - 1, 12, 3, mouthD);
      p.rect(cx - 5, my - 1, 10, 1, teeth);
      p.px(cx - 7, my - 2, lip);
      p.px(cx + 6, my - 2, lip);
    } else if (expr === 'l') {
      p.ellipse(cx, my + 1, 5.5, 4, mouthD);
      p.rect(cx - 4, my - 2, 8, 1, teeth);
    } else if (expr === 'a') {
      p.rect(cx - 4, my, 8, 1, lip);
      p.px(cx - 5, my + 1, lip);
      p.px(cx + 4, my + 1, lip);
    } else {
      p.rect(cx - 4, my, 8, 1, lip);
    }
    if (cfg.headset) {
      // headband: upper arc only, drawn over the hair
      for (let y = 0; y < cy - 2; y++)
        for (let x = 0; x < 64; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - (cy - 1));
          if (d >= rx + 1.5 && d <= rx + 3.5) p.px(x, y, C('#1e1e22'));
        }
      p.rrect(cx - rx - 5, cy - 5, 6, 12, C('#26262b'), 2);
      p.rrect(cx + rx - 1, cy - 5, 6, 12, C('#26262b'), 2);
      p.line(cx - rx - 2, cy + 6, cx - 6, cy + 12, C('#26262b'), 2);
      p.rect(cx - 7, cy + 11, 3, 3, C('#3a3a40'));
      p.px(cx - 6, cy + 12, E('#5aff7a'));
    }
    p.outline(OUT);
    return p;
  }

  // ---------- registry ----------
  const art = (JI.art = { Pix, C, E, mul, mix, emis, pack, text, textW, CREW });

  art.build = function () {
    const tex = {
      hull: texHull(1),
      hullB: texHull(2, { stripe: true, vent: false }),
      signLab: texSign('LAB', 3),
      signBridge: texSign('BRIDGE', 4, '#7fd8ff'),
      signCargo: texSign('CARGO', 5, '#ff8a5a'),
      signMess: texSign('MESS', 6),
      signBunks: texSign('BUNKS', 7),
      signEngine: texSign('ENGINE', 8, '#ffb060'),
      window: texWindow(),
      console: texConsole(),
      lab: texLab(),
      bunk: texBunk(),
      galley: texGalley(),
      crates: texCrates(),
      engine: texEngine(),
      door: texDoor('normal'),
      doorNoEntry: texDoor('noentry'),
      doorLocker: texDoor('locker'),
      doorAirlock: texDoor('airlockIn'),
      hatch: texAirlockHatch(),
      exterior: texShipExterior(21),
      exteriorHatch: texShipExterior(22, true),
      iron: texIron(31),
      ironGlow: texIron(32, { glow: true }),
      ironFlat: texIron(34, { jagged: false }),
      tooth: texTooth(33),
      keyhole: texKeyhole(),
      gate: texGate(),
      hive: texHive(),
      cafeteria: texCafeteria(),
      // floors / ceilings
      fShip: texShipFloor(),
      fCarpet: texCarpet(),
      fTile: texTile(),
      fCargo: texCargoFloor(),
      fBridge: texBridgeFloor(),
      cShip: texShipCeil(true),
      cShipDark: texShipCeil(false),
      fGrate: texIronGrate(),
      fPlate: texIronPlate(),
      fKeys: texKeysFloor(),
      cIron: texIronCeil(),
    };
    const sky = {
      space: skySpace(),
      atmos: skyAtmosphere(101, false),
      storm: skyAtmosphere(303, true),
      hall: skyHall(),
    };
    const spr = {};
    for (const name of Object.keys(CREW)) {
      const cfg = CREW[name];
      spr[name] = drawAstronaut(cfg, {});
      spr[name + '_w1'] = drawAstronaut(cfg, { frame: 1 });
      spr[name + '_w2'] = drawAstronaut(cfg, { frame: 2 });
      spr[name + '_h'] = drawAstronaut(cfg, { helmet: true });
      spr[name + '_hw1'] = drawAstronaut(cfg, { helmet: true, frame: 1 });
      spr[name + '_hw2'] = drawAstronaut(cfg, { helmet: true, frame: 2 });
      spr[name + '_wave'] = drawAstronaut(cfg, { pose: 'wave', expr: 'grin' });
    }
    spr.joe_sit = drawAstronaut(CREW.joe, { pose: 'sit', expr: 'grin' });
    spr.joe_hgrin = drawAstronaut(CREW.joe, { helmet: true, expr: 'grin' });
    spr.speed_hs = drawAstronaut(CREW.speed, { helmet: true, expr: 'scared' });
    for (const f of ['idle1', 'idle2', 'walk1', 'walk2', 'lunge', 'frozen', 'sit']) spr['kies_' + f] = drawKies(f);
    spr.kiesShip = drawKiesShip();
    spr.table = propTable();
    spr.chair = propChair();
    spr.treadmill = propTreadmill();
    spr.seat = propSeat();
    spr.crate = propCrate();
    spr.alfredo = propSnack('alfredo');
    spr.icecream = propSnack('icecream');
    spr.cookie = propSnack('cookie');
    spr.battery = propBattery();
    spr.ammo = propAmmo();
    spr.ignitionKey = propIgnitionKey();
    spr.fuelCell = propFuelCell();
    spr.helmetProp = propHelmet();
    spr.radioProp = propRadio();
    spr.headsetProp = propHeadset();
    spr.keyPile = propKeyPile();
    spr.keyScatter = propKeyScatter();
    spr.notebook = propNotebook();
    spr.alfredoStack = propAlfredoStack();
    spr.lamp = propLamp();
    spr.debris = propDebris();
    spr.gunCase = propGunCase();
    spr.longTable = propLongTable();
    spr.trayProp = propMilk();
    for (let i = 0; i < 3; i++) spr['pkey' + i] = propParticleKey(i);
    spr.flare = (() => {
      const f = new Pix(8, 8);
      f.circle(4, 4, 4, E('#ff4a32'));
      f.circle(4, 4, 2.4, E('#ffd2c4'));
      f.circle(4, 4, 1.2, E('#ffffff'));
      return f;
    })();

    const vm = {
      gun: vmGun('idle'),
      gunRecoil: vmGun('recoil'),
      gunReload: vmGun('reload'),
      flash: vmFlash(),
      tray: vmTray(),
    };
    const jumpscare = drawJumpscare();

    const portraits = {};
    for (const name of Object.keys(CREW)) for (const e of ['n', 't', 's', 'h', 'a', 'w', 'x', 'l']) portraits[name + '_' + e] = portrait(name, e);

    Object.assign(art, { tex, sky, spr, vm, jumpscare, portraits });
    // canvases for the DOM / overlay drawing
    art.vmCanvas = {};
    for (const k of Object.keys(vm)) art.vmCanvas[k] = vm[k].canvas();
    art.jumpCanvas = jumpscare.canvas();
    return art;
  };
})();

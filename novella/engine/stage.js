// The stage: a fixed-size virtual screen (e.g. 1920×1080) scaled to fit any
// window or phone. Holds the background, characters, text, camera, weather,
// flashes, shakes and video cutscenes, and plays transitions between them.
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;
  const { el, num, toPx } = U;

  const FILTERS = {
    blur: (v) => 'blur(' + num(v) + 'px)',
    grayscale: (v) => 'grayscale(' + pct(v) + ')',
    sepia: (v) => 'sepia(' + pct(v) + ')',
    brightness: (v) => 'brightness(' + pct(v, 1) + ')',
    contrast: (v) => 'contrast(' + pct(v, 1) + ')',
    saturate: (v) => 'saturate(' + pct(v, 1) + ')',
    hue: (v) => 'hue-rotate(' + num(v) + 'deg)',
  };

  /** "50%" -> 0.5, "0.5" -> 0.5, "true" -> 1 */
  function pct(v, def = 1) {
    if (v === true || v === 'true' || v === '') return def;
    const s = String(v).trim();
    const n = parseFloat(s);
    if (!Number.isFinite(n)) return def;
    return s.endsWith('%') ? n / 100 : n;
  }

  function filterOf(props) {
    const parts = [];
    for (const k in FILTERS) if (props && props[k] != null && props[k] !== false) parts.push(FILTERS[k](props[k]));
    return parts.length ? parts.join(' ') : 'none';
  }

  const isTrue = (v) => v === true || v === 'true' || v === '1' || v === 'yes';

  /** Horizontal position in stage pixels: "left", "30%", "200px". */
  function xOf(v, W, def = 50) {
    if (v == null || v === '') return (def / 100) * W;
    const k = String(v).toLowerCase();
    if (NV.POSITIONS[k] != null) return (NV.POSITIONS[k] / 100) * W;
    return toPx(v, W, def);
  }

  /** Grey silhouette used while a character has no picture yet. */
  function placeholderSvg(label, color, attrs) {
    const c = U.isColor(color) ? color : '#8a8aa0';
    const esc = (s) => U.escapeHtml(String(s || '')).slice(0, 40);
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="900" viewBox="0 0 560 900">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity=".95"/><stop offset="1" stop-color="' + c + '" stop-opacity=".55"/></linearGradient></defs>' +
      '<circle cx="280" cy="250" r="125" fill="url(#g)"/>' +
      '<path d="M40 900 C40 600 140 440 280 440 C420 440 520 600 520 900 Z" fill="url(#g)"/>' +
      '<text x="280" y="690" text-anchor="middle" font-family="system-ui,sans-serif" font-size="54" font-weight="700" fill="#fff">' + esc(label) + '</text>' +
      (attrs ? '<text x="280" y="752" text-anchor="middle" font-family="system-ui,sans-serif" font-size="36" fill="#fff" opacity=".85">(' + esc(attrs) + ')</text>' : '') +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // ------------------------------------------------------------ transitions

  const SPRITE_IN = {
    dissolve: () => [{ opacity: 0 }, { opacity: 1 }],
    slideleft: () => [{ transform: 'translateX(70%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }],
    slideright: () => [{ transform: 'translateX(-70%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }],
    slideup: () => [{ transform: 'translateY(35%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
    slidedown: () => [{ transform: 'translateY(-35%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
    wipeleft: () => [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }],
    wiperight: () => [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
    wipeup: () => [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
    wipedown: () => [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }],
    zoomin: () => [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
    zoomout: () => [{ transform: 'scale(1.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
    blur: () => [{ filter: 'blur(24px)', opacity: 0 }, { filter: 'blur(0px)', opacity: 1 }],
    circle: () => [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }],
    pop: () => [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }],
  };
  SPRITE_IN.fade = SPRITE_IN.dissolve;
  SPRITE_IN.fadewhite = SPRITE_IN.dissolve;
  SPRITE_IN.flash = SPRITE_IN.dissolve;
  // A hide "slideleft" leaves towards the left: the reverse of entering from the left.
  const OUT_OF = { slideleft: 'slideright', slideright: 'slideleft', slideup: 'slidedown', slidedown: 'slideup', zoomin: 'zoomout', zoomout: 'zoomin', wipeleft: 'wiperight', wiperight: 'wipeleft', wipeup: 'wipedown', wipedown: 'wipeup' };

  function reverseFrames(frames) {
    return frames
      .slice()
      .reverse()
      .map((f) => {
        const c = Object.assign({}, f);
        if (c.offset != null) c.offset = 1 - c.offset;
        return c;
      });
  }

  const EASE = 'cubic-bezier(.4,0,.2,1)';

  // ------------------------------------------------------------ weather

  const WEATHER_COUNT = { rain: 220, snow: 140, petals: 45, leaves: 30, fireflies: 36, stars: 150 };
  const INTENSITY = { light: 0.5, weak: 0.5, little: 0.5, normal: 1, medium: 1, heavy: 1.8, strong: 1.8, lots: 1.8 };
  const LEAF_COLORS = ['#d9822b', '#b5542c', '#e0b03a', '#c96a2a'];

  class Weather {
    constructor(stage) {
      this.stage = stage;
      this.canvas = el('canvas.nv-weather');
      this.ctx = this.canvas.getContext ? this.canvas.getContext('2d') : null;
      this.kind = null;
      this.parts = [];
      this.raf = 0;
      this.last = 0;
      this.t = 0;
      this.shooting = null;
      this._loop = (now) => this.frame(now);
    }

    set(kind, intensity) {
      this.kind = !kind || kind === 'none' ? null : kind;
      this.intensity = intensity || 'normal';
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (!this.kind || !this.ctx) {
        this.parts = [];
        this.canvas.style.display = 'none';
        return;
      }
      const reduce = this.stage.game.prefs && this.stage.game.prefs.reduceMotion;
      const n = Math.round((WEATHER_COUNT[this.kind] || 100) * (INTENSITY[this.intensity] || 1) * (reduce ? 0.45 : 1));
      this.parts = [];
      for (let i = 0; i < n; i++) this.parts.push(this.spawn(true));
      this.canvas.style.display = '';
      this.resize();
      this.last = 0;
      this.raf = requestAnimationFrame(this._loop);
    }

    resize() {
      if (!this.ctx) return;
      const s = this.stage.scale || 1;
      const dpr = Math.min(2, G.devicePixelRatio || 1);
      const W = this.stage.W;
      const H = this.stage.H;
      const k = Math.max(0.2, Math.min(1, s * dpr));
      this.canvas.width = Math.round(W * k);
      this.canvas.height = Math.round(H * k);
      this.k = k;
    }

    spawn(initial) {
      const W = this.stage.W;
      const H = this.stage.H;
      const r = Math.random;
      const p = { x: r() * W, y: initial ? r() * H : -20, phase: r() * Math.PI * 2, rot: r() * Math.PI * 2 };
      switch (this.kind) {
        case 'rain':
          p.vy = 1400 + r() * 700;
          p.vx = -180;
          p.len = 26 + r() * 30;
          p.y = initial ? r() * H : -40 - r() * H * 0.2;
          break;
        case 'snow':
          p.size = 2 + r() * 5;
          p.vy = 40 + p.size * 14;
          p.vx = 0;
          break;
        case 'petals':
        case 'leaves':
          p.size = this.kind === 'petals' ? 9 + r() * 8 : 13 + r() * 10;
          p.vy = 60 + r() * 70;
          p.vx = 40 + r() * 60;
          p.vr = (r() - 0.5) * 3;
          p.color = this.kind === 'petals' ? (r() < 0.5 ? '#ffc4d6' : '#ffb0c8') : LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)];
          if (!initial) p.x = r() * W * 1.2 - W * 0.2;
          break;
        case 'fireflies':
          p.size = 2.5 + r() * 3;
          p.y = H * 0.25 + r() * H * 0.75;
          p.vx = (r() - 0.5) * 40;
          p.vy = (r() - 0.5) * 30;
          break;
        case 'stars':
          p.size = 0.8 + r() * 2.2;
          p.y = r() * H * 0.7;
          p.speed = 0.6 + r() * 2.4;
          break;
      }
      return p;
    }

    frame(now) {
      if (!this.kind) return;
      this.raf = requestAnimationFrame(this._loop);
      if (this.stage.game.paused || (typeof document !== 'undefined' && document.hidden)) {
        this.last = now;
        return;
      }
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
      this.last = now;
      this.t += dt;
      const ctx = this.ctx;
      const W = this.stage.W;
      const H = this.stage.H;
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const kind = this.kind;
      if (kind === 'rain') {
        ctx.strokeStyle = 'rgba(190,210,255,.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
      }
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        switch (kind) {
          case 'rain':
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.vx * 0.02, p.y + p.len);
            if (p.y > H) this.parts[i] = this.spawn(false);
            break;
          case 'snow':
            p.phase += dt;
            p.x += Math.sin(p.phase) * 18 * dt;
            p.y += p.vy * dt;
            ctx.fillStyle = 'rgba(255,255,255,.85)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            if (p.y > H + 10) this.parts[i] = this.spawn(false);
            break;
          case 'petals':
          case 'leaves':
            p.phase += dt * 1.5;
            p.rot += p.vr * dt;
            p.x += (p.vx + Math.sin(p.phase) * 30) * dt;
            p.y += p.vy * dt;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.scale(1, 0.55 + 0.45 * Math.sin(p.phase * 1.3));
            ctx.fillStyle = p.color;
            ctx.beginPath();
            if (kind === 'leaves') {
              ctx.moveTo(-p.size, 0);
              ctx.quadraticCurveTo(0, -p.size * 0.7, p.size, 0);
              ctx.quadraticCurveTo(0, p.size * 0.7, -p.size, 0);
            } else ctx.ellipse(0, 0, p.size, p.size * 0.62, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (p.y > H + 30 || p.x > W + 40) this.parts[i] = this.spawn(false);
            break;
          case 'fireflies': {
            p.phase += dt * (1 + (i % 3) * 0.4);
            p.vx += (Math.random() - 0.5) * 60 * dt;
            p.vy += (Math.random() - 0.5) * 60 * dt;
            p.vx = U.clamp(p.vx, -40, 40);
            p.vy = U.clamp(p.vy, -30, 30);
            p.x = (p.x + p.vx * dt + W) % W;
            p.y = U.clamp(p.y + p.vy * dt, H * 0.15, H);
            const a = 0.35 + 0.65 * Math.max(0, Math.sin(p.phase));
            ctx.fillStyle = 'rgba(255,225,120,' + (a * 0.18).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,240,170,' + a.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'stars': {
            const a = 0.45 + 0.55 * Math.abs(Math.sin(this.t * p.speed + p.phase));
            ctx.fillStyle = 'rgba(255,255,240,' + a.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
        }
      }
      if (kind === 'rain') ctx.stroke();
      if (kind === 'stars') this.shootingStar(dt);
    }

    shootingStar(dt) {
      const W = this.stage.W;
      const H = this.stage.H;
      if (!this.shooting && Math.random() < dt * 0.35) {
        this.shooting = { x: W * (0.2 + Math.random() * 0.7), y: H * Math.random() * 0.3, life: 0 };
      }
      const s = this.shooting;
      if (!s) return;
      s.life += dt;
      const k = s.life / 0.8;
      if (k >= 1) {
        this.shooting = null;
        return;
      }
      const ctx = this.ctx;
      const x = s.x - k * 500;
      const y = s.y + k * 220;
      const g = ctx.createLinearGradient(x, y, x + 160, y - 70);
      g.addColorStop(0, 'rgba(255,255,255,' + (1 - k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 160, y - 70);
      ctx.stroke();
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      this.kind = null;
    }
  }

  // ------------------------------------------------------------ stage

  class Stage {
    constructor(game, root) {
      this.game = game;
      const s = game.data.settings || {};
      this.W = Math.max(320, num(s.width, 1920));
      this.H = Math.max(240, num(s.height, 1080));
      this.root = root;
      this.scale = 1;
      this.anims = new Set();
      this.moving = new Set();
      this.hurry = false;
      this.sprites = new Map();
      this.bg = null;
      this.cam = {};
      this.weatherState = null;

      this.el = el('div.nv-stage', { style: { width: this.W + 'px', height: this.H + 'px' } });
      // UI sizes are designed for 1920×1080 (or 1080×1920 in portrait).
      const u = Math.max(Math.min(this.W / 1920, this.H / 1080), Math.min(this.W / 1080, this.H / 1920));
      this.el.style.setProperty('--u', u.toFixed(4));
      this.shakeEl = el('div.nv-shake');
      this.sceneEl = el('div.nv-scene');
      this.layer = this._newLayer();
      this.sceneEl.appendChild(this.layer);
      this.weather = new Weather(this);
      this.shakeEl.append(this.sceneEl, this.weather.canvas);
      this.hotspotEl = el('div.nv-hotspots');
      this.flashEl = el('div.nv-flash');
      this.ui = el('div.nv-ui');
      this.overlay = el('div.nv-overlay');
      this.videoEl = el('div.nv-video');
      this.screensEl = el('div.nv-screens');
      this.el.append(this.shakeEl, this.hotspotEl, this.flashEl, this.ui, this.overlay, this.videoEl, this.screensEl);
      root.appendChild(this.el);

      this._fit = () => this.fit();
      if (G.ResizeObserver) {
        this.ro = new ResizeObserver(this._fit);
        this.ro.observe(root);
      }
      G.addEventListener('resize', this._fit);
      this.fit();
    }

    fit() {
      const r = this.root.getBoundingClientRect();
      const cw = r.width || G.innerWidth || this.W;
      const ch = r.height || G.innerHeight || this.H;
      const s = Math.min(cw / this.W, ch / this.H) || 1;
      this.scale = s;
      const x = (cw - this.W * s) / 2;
      const y = (ch - this.H * s) / 2;
      this.el.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
      // Small screens (phones) get bigger text and buttons.
      const small = Math.min(cw, ch) < 560 || this.W * s < 760;
      this.root.classList.toggle('nv-small', small);
      this.root.classList.toggle('nv-portrait', ch > cw);
      this.root.style.setProperty('--nv-scale', String(s));
      this.weather.resize();
      if (this.game.emit) this.game.emit('resize', { scale: s, small });
    }

    /** Speed for transitions right now: 0 while skipping or loading. */
    t(sec) {
      if (this.hurry || this.game.fast()) return 0;
      return Math.max(0, num(sec, 0));
    }

    _anim(node, frames, sec, opts = {}) {
      const ms = this.t(sec) * 1000;
      if (!node.animate || ms <= 0) return Promise.resolve();
      let a;
      try {
        a = node.animate(frames, { duration: ms, easing: opts.easing || EASE, fill: 'both', delay: opts.delay || 0 });
      } catch (e) {
        return Promise.resolve();
      }
      this.anims.add(a);
      return a.finished
        .catch(() => {})
        .then(() => {
          this.anims.delete(a);
          if (!opts.keep) {
            try {
              a.cancel();
            } catch (e) {
              /* ignore */
            }
          }
        });
    }

    /** Finishes every running transition at once (the player tapped). */
    finishAll() {
      this.hurry = true;
      for (const a of [...this.anims]) {
        try {
          a.finish();
        } catch (e) {
          /* ignore */
        }
      }
      for (const w of [...this.moving]) {
        w.style.transition = 'none';
        this.moving.delete(w);
      }
      this.sceneEl.style.transition = 'none';
    }

    // ------------------------------------------------------------ background

    _newLayer() {
      const layer = el('div.nv-layer');
      layer.appendChild(el('div.nv-bg'));
      layer.appendChild(el('div.nv-sprites'));
      return layer;
    }

    _media(asset, opts = {}) {
      if (asset.type === 'video') {
        const v = el('video', { playsinline: true, 'webkit-playsinline': true, preload: opts.still ? 'metadata' : 'auto' });
        v.muted = true;
        v.loop = opts.loop !== false;
        v.src = asset.url;
        if (!opts.still) {
          v.autoplay = true;
          const p = v.play && v.play();
          if (p && p.catch) p.catch(() => {});
        }
        return v;
      }
      const img = el('img', { alt: '', draggable: 'false', decoding: 'async' });
      img.src = asset.url;
      return img;
    }

    _fillBg(bgEl, bg, props, opts = {}) {
      bgEl.textContent = '';
      bgEl.style.background = '';
      bgEl.style.filter = filterOf(props || {}) === 'none' ? '' : filterOf(props || {});
      if (!bg || bg.kind === 'color') {
        bgEl.style.background = (bg && bg.color) || '#000';
        return null;
      }
      if (bg.kind === 'gradient') {
        const ang = num(bg.angle, 180);
        bgEl.style.background = 'linear-gradient(' + ang + 'deg, ' + (bg.colors || ['#000', '#333']).join(', ') + ')';
        return null;
      }
      const asset = this.game.assets.visual(bg.name);
      if (!asset || !asset.url) {
        bgEl.style.background = 'linear-gradient(160deg, #1c1b2e, #3a2d4f)';
        if (this.game.dev) bgEl.appendChild(el('div.nv-missing', { text: 'Background "' + bg.name + '" is missing' }));
        return null;
      }
      const m = this._media(asset, { still: opts.still });
      const p = props || {};
      const fit = String(p.fit || 'cover').toLowerCase();
      m.style.objectFit = fit === 'stretch' ? 'fill' : fit === 'contain' ? 'contain' : 'cover';
      if (p.x != null || p.y != null) m.style.objectPosition = (p.x != null ? String(p.x) : '50%') + ' ' + (p.y != null ? String(p.y) : '50%');
      if (p.zoom != null) m.style.transform = 'scale(' + num(p.zoom, 1) + ')';
      bgEl.appendChild(m);
      return asset;
    }

    /** scene: new background, removes everyone. Returns the asset shown (or null). */
    async scene(bg, props, trans) {
      const old = this.layer;
      const neu = this._newLayer();
      const asset = this._fillBg(neu.firstChild, bg, props);
      if (asset) await Promise.race([this.game.assets.preload(asset), U.sleep(this.game.fast() ? 0 : 1.5)]);
      for (const sp of this.sprites.values()) this._stopLoop(sp);
      this.sprites.clear();
      this.bg = { bg: U.clone(bg), props: Object.assign({}, props || {}) };
      this.layer = neu;
      this.sceneEl.appendChild(neu);
      await this._sceneTransition(neu, old, trans);
      if (old && old.parentNode) old.remove();
      for (const l of [...this.sceneEl.children]) if (l !== neu) l.remove();
      return asset;
    }

    async _sceneTransition(neu, old, trans) {
      const name = trans ? NV.Script.transitionKey(trans.name) : 'none';
      const def = NV.TRANSITIONS[name];
      const time = trans && trans.time != null ? trans.time : def != null ? def : 0.5;
      if (name === 'none' || this.t(time) <= 0) return;
      const custom = NV.transitions[name];
      if (custom) {
        await Promise.resolve(custom({ el: neu, from: old, to: neu, time: this.t(time), stage: this }));
        return;
      }
      if (name === 'fade' || name === 'fadewhite' || name === 'flash') {
        const color = name === 'fade' ? '#000' : '#fff';
        const cover = el('div.nv-cover', { style: { background: color, opacity: '0' } });
        this.sceneEl.appendChild(cover);
        neu.style.visibility = 'hidden';
        const first = name === 'flash' ? Math.min(0.12, time / 3) : time / 2;
        await this._anim(cover, [{ opacity: 0 }, { opacity: 1 }], first, { keep: true, easing: 'ease-in' });
        neu.style.visibility = '';
        if (old && old.parentNode) old.remove();
        this.sceneEl.appendChild(cover);
        await this._anim(cover, [{ opacity: 1 }, { opacity: 0 }], time - first, { keep: true, easing: 'ease-out' });
        cover.remove();
        return;
      }
      const slide = { slideleft: ['100%', '0', '-100%', '0'], slideright: ['-100%', '0', '100%', '0'], slideup: ['0', '100%', '0', '-100%'], slidedown: ['0', '-100%', '0', '100%'] }[name];
      if (slide) {
        const jobs = [this._anim(neu, [{ transform: 'translate(' + slide[0] + ',' + slide[1] + ')' }, { transform: 'translate(0,0)' }], time)];
        if (old) jobs.push(this._anim(old, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + slide[2] + ',' + slide[3] + ')' }], time, { keep: true }));
        await Promise.all(jobs);
        return;
      }
      if (name === 'blur') {
        const jobs = [this._anim(neu, [{ opacity: 0, filter: 'blur(30px)' }, { opacity: 1, filter: 'blur(0px)' }], time)];
        if (old) jobs.push(this._anim(old, [{ filter: 'blur(0px)' }, { filter: 'blur(30px)' }], time, { keep: true }));
        await Promise.all(jobs);
        return;
      }
      if (name === 'zoomin' || name === 'zoomout') {
        const from = name === 'zoomin' ? 'scale(1.25)' : 'scale(.8)';
        await this._anim(neu, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'scale(1)' }], time);
        return;
      }
      if (name === 'pop') {
        await this._anim(neu, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1.02)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }], time);
        return;
      }
      const frames = (SPRITE_IN[name] || SPRITE_IN.dissolve)();
      await this._anim(neu, frames, time, { easing: name === 'dissolve' ? 'linear' : EASE });
    }

    // ------------------------------------------------------------ sprites

    _size(spec) {
      if (spec.kind === 'text') return null;
      const w = spec.w;
      const h = spec.h;
      if (!w || !h) return null;
      let s = 1;
      if (this.game.data.settings.fitSprites !== false && h > this.H) s = this.H / h;
      return [w * s, h * s];
    }

    _transform(spec) {
      const p = spec.props || {};
      const text = spec.kind === 'text';
      const x = xOf(p.x != null ? p.x : spec.autoX, this.W, 50);
      const y = toPx(p.y, this.H, text ? 50 : 100);
      const zoom = num(p.zoom, 1) * num(p.scale, 1);
      const rot = num(p.rotate, 0);
      const flip = isTrue(p.flip);
      return 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) translate(-50%,' + (text ? '-50%' : '-100%') + ') rotate(' + rot + 'deg) scale(' + (flip ? -zoom : zoom) + ',' + zoom + ')';
    }

    _applyLook(spec, wrap) {
      const p = spec.props || {};
      wrap.style.transform = this._transform(spec);
      wrap.style.opacity = p.alpha != null ? String(U.clamp(pct(p.alpha), 0, 1)) : '';
      const f = filterOf(p);
      wrap.style.filter = f === 'none' ? '' : f;
      wrap.style.zIndex = p.z != null ? String(Math.round(num(p.z, 0))) : '';
    }

    _makeMedia(spec) {
      const p = spec.props || {};
      if (spec.kind === 'text') {
        const t = el('div.nv-sprite-text');
        this.game.ui.renderRich(t, spec.text);
        if (p.color) t.style.color = p.color;
        if (p.size) t.style.fontSize = num(p.size, 64) + 'px';
        if (p.font) t.style.fontFamily = this.game.assets.fontFamily(p.font);
        return t;
      }
      const words = spec.name.split(' ');
      const attrs = spec.attrs ? spec.attrs.split(' ') : words.slice(1);
      const found = this.game.assets.spriteLoose(words[0], words.slice(1));
      if (!found) {
        const c = this.game.characterByTag(words[0]);
        spec.w = 560;
        spec.h = 900;
        spec.asset = null;
        return el('img', { alt: '', draggable: 'false', src: placeholderSvg(c ? this.game.interpolate(c.name) : words[0], c && c.color, attrs.join(' ')) });
      }
      const asset = found.asset;
      spec.asset = asset.key;
      const m = this._media(asset, { still: spec.still });
      if (asset.w) {
        spec.w = asset.w;
        spec.h = asset.h;
      } else {
        spec.w = spec.h = 0;
        const measure = () => {
          const w = m.naturalWidth || m.videoWidth;
          const h = m.naturalHeight || m.videoHeight;
          if (!w || !h) return;
          asset.w = spec.w = w;
          asset.h = spec.h = h;
          this._sizeMedia(m, spec);
        };
        m.addEventListener(asset.type === 'video' ? 'loadedmetadata' : 'load', measure, { once: true });
      }
      return m;
    }

    _sizeMedia(m, spec) {
      const size = this._size(spec);
      if (size) {
        m.style.width = size[0].toFixed(1) + 'px';
        m.style.height = size[1].toFixed(1) + 'px';
      }
    }

    _buildSprite(spec) {
      const wrap = el('div.nv-sprite', { dataset: { tag: spec.tag } });
      if (spec.kind === 'text') wrap.classList.add('nv-is-text');
      const inner = el('div.nv-sprite-inner');
      const media = this._makeMedia(spec);
      this._sizeMedia(media, spec);
      inner.appendChild(media);
      wrap.appendChild(inner);
      this._applyLook(spec, wrap);
      return { spec, el: wrap, inner, media };
    }

    _insert(sp) {
      const holder = this.layer.lastChild;
      const behind = sp.spec.props && sp.spec.props.behind && this.sprites.get(U.normName(sp.spec.props.behind));
      if (behind && behind.el.parentNode === holder) holder.insertBefore(sp.el, behind.el);
      else holder.appendChild(sp.el);
    }

    /** Characters shown without a position share the screen evenly. */
    _layout(animate) {
      const auto = [...this.sprites.values()].filter((s) => s.spec.kind !== 'text' && s.spec.props.x == null && !s.leaving);
      const n = auto.length;
      const slots = n === 1 ? [50] : n === 2 ? [33, 67] : n === 3 ? [22, 50, 78] : n === 4 ? [16, 39, 61, 84] : auto.map((_, i) => ((i + 1) * 100) / (n + 1));
      auto.forEach((s, i) => {
        const nx = slots[i] + '%';
        if (s.spec.autoX === nx) return;
        s.spec.autoX = nx;
        if (animate && this.t(0.4) > 0) this._tween(s.el, 0.4, 'cubic-bezier(.4,0,.2,1)');
        this._applyLook(s.spec, s.el);
      });
    }

    _tween(node, sec, easing) {
      const t = this.t(sec);
      if (t <= 0) {
        node.style.transition = 'none';
        return Promise.resolve();
      }
      node.style.transition = ['transform', 'opacity', 'filter'].map((p) => p + ' ' + t + 's ' + (easing || 'ease')).join(', ');
      this.moving.add(node);
      // Force a style flush so the next change animates.
      void node.offsetWidth;
      return U.sleep(t).then(() => {
        if (this.moving.has(node)) {
          node.style.transition = '';
          this.moving.delete(node);
        }
      });
    }

    _transIn(name) {
      const k = NV.Script.transitionKey(name);
      return SPRITE_IN[k] ? SPRITE_IN[k]() : null;
    }

    _transTime(trans) {
      if (!trans) return 0;
      const k = NV.Script.transitionKey(trans.name);
      if (trans.time != null) return trans.time;
      return NV.TRANSITIONS[k] != null ? NV.TRANSITIONS[k] : 0.5;
    }

    /**
     * show: spec { tag, kind: 'image'|'text', name, attrs, text, props }.
     * Existing characters keep their place and change picture/props.
     */
    async show(input, trans) {
      const tag = input.tag;
      const cur = this.sprites.get(tag);
      const props = Object.assign({}, cur && !cur.leaving ? cur.spec.props : {}, input.props || {});
      delete props.as;
      const spec = {
        tag,
        kind: input.kind,
        name: input.kind === 'text' ? null : input.name,
        attrs: input.attrs || '',
        text: input.text,
        props,
        autoX: cur ? cur.spec.autoX : null,
        loop: cur && !(input.props && Object.keys(input.props).length) ? cur.spec.loop : null,
      };
      const time = this._transTime(trans);
      const custom = trans && NV.transitions[NV.Script.transitionKey(trans.name)];

      if (cur && !cur.leaving && cur.spec.kind === spec.kind) {
        // Same character: swap the picture (cross-fade) and/or glide to new props.
        const changed = spec.kind === 'text' ? spec.text !== cur.spec.text : spec.name !== cur.spec.name;
        const old = cur.media;
        if (changed) {
          const media = this._makeMedia(spec);
          this._sizeMedia(media, spec);
          cur.media = media;
          if (time > 0 && this.t(time) > 0 && old) {
            old.classList.add('nv-old');
            cur.inner.appendChild(media);
            await Promise.all([this._anim(media, [{ opacity: 0 }, { opacity: 1 }], time), this._anim(old, [{ opacity: 1 }, { opacity: 0 }], time, { keep: true })]);
            old.remove();
          } else {
            cur.inner.replaceChild(media, old);
          }
        } else if (spec.kind !== 'text') {
          spec.w = cur.spec.w;
          spec.h = cur.spec.h;
          spec.asset = cur.spec.asset;
        }
        if (!spec.loop) this._stopLoop(cur);
        cur.spec = spec;
        if (input.props && Object.keys(input.props).length && !changed && time > 0) this._tween(cur.el, time, EASE);
        this._applyLook(spec, cur.el);
        if (input.props && input.props.behind) this._insert(cur);
        this._layout(true);
        if (spec.loop) this._startLoop(cur);
        return this.game.assets.get(spec.asset || '') || null;
      }

      if (cur) this._remove(cur);
      const sp = this._buildSprite(spec);
      this.sprites.set(tag, sp);
      this._insert(sp);
      this._layout(true);
      this._applyLook(sp.spec, sp.el);
      if (spec.kind !== 'text' && sp.media.tagName === 'IMG' && spec.asset) {
        await Promise.race([this.game.assets.preload(this.game.assets.get(spec.asset)), U.sleep(this.game.fast() ? 0 : 1)]);
      }
      if (custom && this.t(time) > 0) await Promise.resolve(custom({ el: sp.inner, from: null, to: sp.inner, time: this.t(time), stage: this }));
      else {
        const frames = trans ? this._transIn(trans.name) : null;
        if (frames && time > 0) await this._anim(sp.inner, frames, time, { easing: trans.name === 'pop' ? NV.EASINGS.back : EASE });
      }
      return spec.asset ? this.game.assets.get(spec.asset) : null;
    }

    _remove(sp) {
      this._stopLoop(sp);
      if (sp.el.parentNode) sp.el.remove();
    }

    async hide(tag, trans) {
      const tags = tag === '*' ? [...this.sprites.keys()] : [tag];
      const time = this._transTime(trans);
      const jobs = [];
      for (const t of tags) {
        const sp = this.sprites.get(t);
        if (!sp || sp.leaving) continue;
        this.sprites.delete(t);
        sp.leaving = true;
        const k = trans ? NV.Script.transitionKey(trans.name) : 'none';
        const custom = NV.transitions[k];
        let job;
        if (custom && this.t(time) > 0) job = Promise.resolve(custom({ el: sp.inner, from: sp.inner, to: null, time: this.t(time), stage: this, hide: true }));
        else {
          const frames = SPRITE_IN[OUT_OF[k] || k] ? reverseFrames(SPRITE_IN[OUT_OF[k] || k]()) : null;
          job = frames && time > 0 ? this._anim(sp.inner, frames, time, { keep: true }) : Promise.resolve();
        }
        jobs.push(job.then(() => this._remove(sp)));
      }
      this._layout(true);
      await Promise.all(jobs);
    }

    _startLoop(sp) {
      this._stopLoop(sp);
      const L = sp.spec.loop;
      if (!L || !sp.el.animate) return;
      const from = this._transform(sp.spec);
      const to = this._transform(Object.assign({}, sp.spec, { props: Object.assign({}, sp.spec.props, L.props) }));
      try {
        sp.loopAnim = sp.el.animate([{ transform: from }, { transform: to }], {
          duration: Math.max(0.05, L.time) * 1000,
          easing: NV.EASINGS[L.easing] || 'ease-in-out',
          iterations: Infinity,
          direction: 'alternate',
        });
      } catch (e) {
        sp.loopAnim = null;
      }
    }

    _stopLoop(sp) {
      if (sp && sp.loopAnim) {
        try {
          sp.loopAnim.cancel();
        } catch (e) {
          /* ignore */
        }
        sp.loopAnim = null;
      }
    }

    /** move: glide a character to new props. Returns a promise (await it for "wait"). */
    move(tag, props, time, easing, loop) {
      const sp = this.sprites.get(tag);
      if (!sp) {
        this.game.warn('Can\'t move "' + tag + '": they are not on screen');
        return Promise.resolve();
      }
      const t = time == null ? 0.6 : time;
      if (loop) {
        sp.spec.loop = { props: Object.assign({}, props), time: t, easing };
        this._startLoop(sp);
        return Promise.resolve();
      }
      this._stopLoop(sp);
      sp.spec.loop = null;
      Object.assign(sp.spec.props, props);
      if (props.x != null) delete sp.spec.autoX;
      const done = this._tween(sp.el, t, NV.EASINGS[easing] || EASE);
      this._applyLook(sp.spec, sp.el);
      this._layout(true);
      return done;
    }

    // ------------------------------------------------------------ camera, shake, flash

    _cameraStyle() {
      const p = this.cam;
      const z = num(p.zoom, 1);
      const x = parseFloat(p.x) || 0;
      const y = parseFloat(p.y) || 0;
      const unitX = /px$/i.test(String(p.x || '')) ? 'px' : '%';
      const unitY = /px$/i.test(String(p.y || '')) ? 'px' : '%';
      this.sceneEl.style.transform = z === 1 && !x && !y && !num(p.rotate, 0) ? '' : 'scale(' + z + ') translate(' + -x + unitX + ',' + -y + unitY + ') rotate(' + num(p.rotate, 0) + 'deg)';
      const f = filterOf(p);
      this.sceneEl.style.filter = f === 'none' ? '' : f;
    }

    camera(props, time, easing, reset) {
      this.cam = reset ? {} : Object.assign({}, this.cam, props || {});
      const t = this.t(time == null ? 0.8 : time);
      if (t > 0) {
        this.sceneEl.style.transition = 'transform ' + t + 's ' + (NV.EASINGS[easing] || EASE) + ', filter ' + t + 's ' + (NV.EASINGS[easing] || EASE);
        void this.sceneEl.offsetWidth;
      } else this.sceneEl.style.transition = 'none';
      this._cameraStyle();
      return U.sleep(t);
    }

    shake(tag, strength, time) {
      if (this.game.fast() || (this.game.prefs && this.game.prefs.reduceMotion)) return;
      const amp = { weak: 6, light: 6, small: 6, normal: 14, medium: 14, strong: 28, heavy: 28, big: 28 }[strength] || 14;
      const target = tag ? this.sprites.get(tag) : null;
      const node = target ? target.media : this.shakeEl;
      if (tag && !target) return;
      const frames = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const k = 1 - i / steps;
        const dx = i === steps ? 0 : (i % 2 ? -1 : 1) * amp * k * (0.6 + Math.random() * 0.4);
        const dy = i === steps ? 0 : (Math.random() - 0.5) * amp * 0.6 * k;
        frames.push({ transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)' });
      }
      this._anim(node, frames, time == null ? 0.5 : time, { easing: 'linear' });
    }

    flash(color, time) {
      if (this.game.fast()) return;
      this.flashEl.style.background = color || '#fff';
      this._anim(this.flashEl, [{ opacity: 1 }, { opacity: 0 }], time == null ? 0.4 : time, { easing: 'ease-out' });
    }

    setWeather(kind, intensity) {
      this.weatherState = !kind || kind === 'none' ? null : { kind, intensity: intensity || 'normal' };
      this.weather.set(kind, intensity);
    }

    // ------------------------------------------------------------ video cutscenes

    /** Plays a full-screen video. Resolves when it ends or is skipped. */
    playVideo(asset, flags, props) {
      const noskip = flags.includes('noskip');
      if (this.game.fast() && !noskip) return Promise.resolve();
      return new Promise((resolve) => {
        const v = el('video', { playsinline: true, 'webkit-playsinline': true, preload: 'auto' });
        v.src = asset.url;
        v.loop = flags.includes('loop');
        v.volume = this.game.audio.level('music', NV.volumeOf(props && props.volume, 1));
        const box = el('div.nv-video-box', {}, [v]);
        if (!noskip) box.appendChild(el('div.nv-video-skip', { text: this.game.t('Tap to skip') }));
        this.videoEl.appendChild(box);
        this.videoEl.classList.add('nv-on');
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          this.game.off('advance', onAdvance);
          try {
            v.pause();
          } catch (e) {
            /* ignore */
          }
          box.remove();
          if (!this.videoEl.children.length) this.videoEl.classList.remove('nv-on');
          resolve();
        };
        const onAdvance = () => {
          if (!noskip) finish();
        };
        this.game.on('advance', onAdvance);
        v.addEventListener('ended', finish);
        v.addEventListener('error', finish);
        this.videoFinish = finish;
        const p = v.play();
        if (p && p.catch) {
          p.catch(() => {
            v.muted = true;
            v.play().catch(finish);
          });
        }
      });
    }

    // ------------------------------------------------------------ hotspot help

    /** A character's box in stage pixels (for "on" hotspots). */
    spriteBox(tag) {
      const sp = this.sprites.get(tag);
      if (!sp) return null;
      const target = sp.media || sp.el;
      const r = target.getBoundingClientRect();
      const s = this.el.getBoundingClientRect();
      const k = this.scale || 1;
      if (!r.width) return null;
      return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
    }

    // ------------------------------------------------------------ saving & restoring

    snapshot() {
      return {
        bg: this.bg ? U.clone(this.bg) : null,
        sprites: [...this.sprites.values()]
          .filter((s) => !s.leaving)
          .map((s) => ({ tag: s.spec.tag, kind: s.spec.kind, name: s.spec.name, attrs: s.spec.attrs, text: s.spec.text, props: U.clone(s.spec.props), autoX: s.spec.autoX || null, loop: s.spec.loop ? U.clone(s.spec.loop) : null })),
        camera: U.clone(this.cam),
        weather: this.weatherState ? U.clone(this.weatherState) : null,
      };
    }

    /** Rebuilds the stage instantly from a snapshot (load, back, warp). */
    restore(snap) {
      snap = snap || {};
      for (const a of [...this.anims]) {
        try {
          a.cancel();
        } catch (e) {
          /* ignore */
        }
      }
      this.anims.clear();
      for (const sp of this.sprites.values()) this._stopLoop(sp);
      this.sprites.clear();
      this.sceneEl.textContent = '';
      this.layer = this._newLayer();
      this.sceneEl.appendChild(this.layer);
      if (snap.bg) {
        this.bg = U.clone(snap.bg);
        this._fillBg(this.layer.firstChild, this.bg.bg, this.bg.props);
      } else {
        this.bg = null;
        this._fillBg(this.layer.firstChild, { kind: 'color', color: '#000' }, {});
      }
      for (const s of snap.sprites || []) {
        const spec = { tag: s.tag, kind: s.kind, name: s.name, attrs: s.attrs || '', text: s.text, props: Object.assign({}, s.props || {}), autoX: s.autoX || null, loop: s.loop || null };
        const sp = this._buildSprite(spec);
        this.sprites.set(spec.tag, sp);
        this._insert(sp);
        if (spec.loop) this._startLoop(sp);
      }
      this.cam = Object.assign({}, snap.camera || {});
      this.sceneEl.style.transition = 'none';
      this._cameraStyle();
      const w = snap.weather;
      if (!w && this.weatherState) this.setWeather('none');
      else if (w && (!this.weatherState || this.weatherState.kind !== w.kind || this.weatherState.intensity !== w.intensity)) this.setWeather(w.kind, w.intensity);
      this.flashEl.style.opacity = '0';
    }

    /** A small still picture of a saved stage (for save slots). */
    miniature(snap, width) {
      const k = width / this.W;
      const box = el('div.nv-mini', { style: { width: width + 'px', height: Math.round(this.H * k) + 'px' } });
      const inner = el('div.nv-mini-inner', { style: { width: this.W + 'px', height: this.H + 'px', transform: 'scale(' + k + ')' } });
      const layer = this._newLayer();
      if (snap && snap.bg) this._fillBg(layer.firstChild, snap.bg.bg, snap.bg.props, { still: true });
      else layer.firstChild.style.background = '#111';
      for (const s of (snap && snap.sprites) || []) {
        const spec = { tag: s.tag, kind: s.kind, name: s.name, attrs: s.attrs || '', text: s.text, props: Object.assign({}, s.props || {}), autoX: s.autoX, still: true };
        try {
          layer.lastChild.appendChild(this._buildSprite(spec).el);
        } catch (e) {
          /* skip broken sprites */
        }
      }
      inner.appendChild(layer);
      box.appendChild(inner);
      // Fit (contain + center) whatever size the box ends up with.
      const fit = () => {
        const bw = box.clientWidth, bh = box.clientHeight;
        if (!bw || !bh) return;
        const f = Math.min(bw / this.W, bh / this.H);
        inner.style.transform = 'translate(' + (bw - this.W * f) / 2 + 'px,' + (bh - this.H * f) / 2 + 'px) scale(' + f + ')';
      };
      if (G.ResizeObserver) new G.ResizeObserver(fit).observe(box);
      return box;
    }

    destroy() {
      this.weather.destroy();
      if (this.ro) this.ro.disconnect();
      G.removeEventListener('resize', this._fit);
      for (const sp of this.sprites.values()) this._stopLoop(sp);
      this.el.remove();
    }
  }

  NV.Stage = Stage;
  NV.stageHelpers = { filterOf, placeholderSvg, xOf, pct };
})(globalThis);

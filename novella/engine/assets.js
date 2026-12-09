// Asset registry: finds pictures, sounds, videos and files by friendly name
// ("eileen happy", "Eileen_Happy.png" and "eileen-happy" are the same name),
// picks the closest sprite variant and decodes images ahead of time.
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;

  const VISUAL = ['image', 'video'];
  const NEUTRAL = /^(normal|neutral|default|idle|base)$/;

  class Assets {
    /** list: [{ name, type, category, url, w?, h?, text? }], aliases: { name: target } */
    constructor(list, aliases) {
      this.all = [];
      this.byKey = new Map();
      this.byType = Object.create(null);
      this.aliases = aliases || {};
      this.decoded = new Map();
      this.fonts = new Map();
      for (const a of list || []) this.add(a);
    }

    add(a) {
      const key = U.normName(a.name);
      if (!key) return null;
      const asset = Object.assign({}, a, { key });
      const type = asset.type || 'data';
      if (!this.byType[type]) this.byType[type] = new Map();
      // The first file with a name wins; later duplicates stay reachable by type.
      if (!this.byKey.has(key)) this.byKey.set(key, asset);
      if (!this.byType[type].has(key)) this.byType[type].set(key, asset);
      this.all.push(asset);
      return asset;
    }

    _resolve(name) {
      let k = U.normName(name);
      for (let hop = 0; hop < 6 && this.aliases[k]; hop++) k = U.normName(this.aliases[k]);
      return k;
    }

    of(type, name) {
      const m = this.byType[type];
      if (!m || name == null) return null;
      return m.get(this._resolve(name)) || null;
    }

    get(name) {
      return this.byKey.get(this._resolve(name)) || null;
    }

    image(name) {
      return this.of('image', name);
    }
    audio(name) {
      return this.of('audio', name);
    }
    video(name) {
      return this.of('video', name);
    }
    html(name) {
      return this.of('html', name);
    }

    /** A picture or a looping video, by exact name. */
    visual(name) {
      return this.of('image', name) || this.of('video', name);
    }

    /**
     * Best picture for a sprite: "eileen" + ["happy"]. Exact name first, then the
     * variant with every wanted word and the fewest extra ones, preferring
     * neutral poses when only the tag is given.
     */
    sprite(tag, attrs) {
      const want = [tag].concat(attrs || []).map(U.normName).filter(Boolean);
      if (!want.length) return null;
      const exact = this.visual(want.join(' '));
      if (exact) return exact;
      let best = null;
      let bestScore = Infinity;
      for (const type of VISUAL) {
        const m = this.byType[type];
        if (!m) continue;
        for (const [key, asset] of m) {
          const words = key.split(' ');
          if (words[0] !== want[0]) continue;
          if (!want.slice(1).every((w) => words.includes(w))) continue;
          let score = words.length - want.length;
          if (words.slice(1).some((w) => NEUTRAL.test(w))) score -= 0.5;
          if (score < bestScore) {
            best = asset;
            bestScore = score;
          }
        }
      }
      return best;
    }

    /** Same as sprite(), but falls back to any picture of the tag when a pose is missing. */
    spriteLoose(tag, attrs) {
      const exact = this.sprite(tag, attrs);
      if (exact) return { asset: exact, exact: true };
      const any = attrs && attrs.length ? this.sprite(tag, []) : null;
      return any ? { asset: any, exact: false } : null;
    }

    /** All pictures that share a tag: "eileen" -> [eileen happy, eileen sad] */
    variants(tag) {
      const t = U.normName(tag);
      return this.all.filter((a) => VISUAL.includes(a.type) && a.key.split(' ')[0] === t);
    }

    ofType(type) {
      return [...(this.byType[type] || new Map()).values()];
    }

    ofCategory(category) {
      return this.all.filter((a) => a.category === category);
    }

    /** Decodes an image ahead of time so it appears without a flash. */
    preload(asset) {
      if (!asset || asset.type !== 'image' || !asset.url || typeof Image === 'undefined') return Promise.resolve();
      if (this.decoded.has(asset.url)) return this.decoded.get(asset.url);
      const img = new Image();
      img.decoding = 'async';
      img.src = asset.url;
      const p = (img.decode ? img.decode() : new Promise((r, j) => ((img.onload = r), (img.onerror = j))))
        .then(() => {
          if (!asset.w && img.naturalWidth) {
            asset.w = img.naturalWidth;
            asset.h = img.naturalHeight;
          }
          return asset;
        })
        .catch(() => asset);
      this.decoded.set(asset.url, p);
      return p;
    }

    /** Looks ahead in the script and decodes the pictures it is about to need. */
    preloadAhead(code, pc, count = 40) {
      const end = Math.min(code.length, pc + count);
      for (let i = pc; i < end; i++) {
        const ins = code[i];
        if (ins.op === 'scene' && ins.bg.kind === 'image') this.preload(this.visual(ins.bg.name));
        else if (ins.op === 'show' && ins.kind === 'image') {
          const parts = ins.name.split(' ');
          this.preload(this.sprite(parts[0], parts.slice(1)));
        }
      }
    }

    /** Registers font files so text can use them: font="My Font". */
    loadFonts() {
      if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) return Promise.resolve();
      const jobs = [];
      for (const a of this.ofType('font')) {
        if (!a.url || this.fonts.has(a.key)) continue;
        const family = 'nv-font-' + a.key.replace(/[^a-z0-9]+/g, '-');
        this.fonts.set(a.key, family);
        try {
          const face = new FontFace(family, 'url("' + a.url + '")');
          document.fonts.add(face);
          jobs.push(face.load().catch(() => null));
        } catch (e) {
          /* a broken font file just falls back to the default font */
        }
      }
      return Promise.all(jobs);
    }

    /** CSS font-family for a built-in font id or a font file name. */
    fontFamily(name) {
      if (!name) return null;
      const k = U.normName(name);
      if (NV.FONT_STACKS[k]) return NV.FONT_STACKS[k];
      if (this.fonts.has(k)) return '"' + this.fonts.get(k) + '", ' + NV.FONT_STACKS.system;
      return '"' + String(name).replace(/["\\]/g, '') + '", ' + NV.FONT_STACKS.system;
    }
  }

  NV.FONT_STACKS = {
    system: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif',
    rounded: '"Nunito", "Varela Round", "Quicksand", ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif',
    serif: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Noto Serif", "Times New Roman", serif',
    handwriting: '"Segoe Print", "Bradley Hand", "Comic Neue", "Comic Sans MS", "Chalkboard SE", "Patrick Hand", cursive',
    mono: '"Courier Prime", "Courier New", Courier, ui-monospace, "Noto Sans Mono", monospace',
  };

  NV.Assets = Assets;
})(globalThis);

// Music, ambience, sound effects, voice and typing "blips".
// Channels: music + ambience loop and cross-fade; sound effects overlap;
// a voice line stops when the player moves on.
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;

  const VOLUME_KIND = { music: 'music', ambience: 'sound', sound: 'sound', voice: 'voice' };
  const LOOPS = { music: true, ambience: true, sound: false, voice: false };

  const BLIP = {
    soft: { type: 'sine', freq: 520, dur: 0.06, gain: 0.16 },
    high: { type: 'triangle', freq: 900, dur: 0.05, gain: 0.12 },
    low: { type: 'sine', freq: 240, dur: 0.07, gain: 0.2 },
    robot: { type: 'square', freq: 330, dur: 0.045, gain: 0.06 },
    bubbly: { type: 'sine', freq: 600, dur: 0.07, gain: 0.16, slide: 1.6 },
    deep: { type: 'triangle', freq: 150, dur: 0.08, gain: 0.22 },
  };

  /** "50%", "0.5" or 50 -> 0..1 */
  function volumeOf(v, def = 1) {
    if (v == null || v === '') return def;
    const s = String(v).trim();
    const n = parseFloat(s);
    if (!Number.isFinite(n)) return def;
    if (s.endsWith('%') || n > 1) return U.clamp(n / 100, 0, 1);
    return U.clamp(n, 0, 1);
  }

  class Mixer {
    constructor(game) {
      this.game = game;
      this.ch = { music: null, ambience: null, voice: null };
      this.sounds = new Set();
      this.vol = { master: 1, music: 0.8, sound: 0.9, voice: 1 };
      this.muted = !!(game.opts && game.opts.muted);
      this.ctx = null;
      this.lastBlip = 0;
      this.pending = new Set();
      this.pauseReasons = new Set();
      this.fades = new Map();
      this._unlock = () => {
        if (this.ctx && this.ctx.state === 'suspended' && !this.pauseReasons.size) this.ctx.resume().catch(() => {});
        for (const el of [...this.pending]) {
          this.pending.delete(el);
          if (!this.pauseReasons.size && el.isConnectedToMixer) this._start(el);
        }
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('pointerdown', this._unlock, true);
        window.addEventListener('keydown', this._unlock, true);
      }
    }

    setVolumes(v) {
      Object.assign(this.vol, v || {});
      this.applyVolumes();
    }

    setMuted(m) {
      this.muted = !!m;
      this.applyVolumes();
    }

    level(channel, base = 1) {
      if (this.muted) return 0;
      const kind = VOLUME_KIND[channel] || 'sound';
      return U.clamp(this.vol.master * this.vol[kind] * base, 0, 1);
    }

    applyVolumes() {
      for (const c of Object.keys(this.ch)) {
        const cur = this.ch[c];
        if (cur && !this.fades.has(cur.el)) cur.el.volume = this.level(c, cur.base);
      }
      for (const s of this.sounds) s.el.volume = this.level(s.channel, s.base);
    }

    _start(el) {
      if (this.pauseReasons.size) return;
      let p;
      try {
        p = el.play();
      } catch (e) {
        p = null;
      }
      if (p && p.catch) {
        p.catch((err) => {
          if (err && err.name === 'NotAllowedError') this.pending.add(el);
        });
      }
    }

    _fade(el, to, sec, done) {
      const prev = this.fades.get(el);
      if (prev) clearInterval(prev);
      const from = el.volume;
      if (!(sec > 0) || this.game.skipping) {
        el.volume = U.clamp(to, 0, 1);
        this.fades.delete(el);
        if (done) done();
        return;
      }
      const t0 = Date.now();
      const id = setInterval(() => {
        const k = U.clamp((Date.now() - t0) / (sec * 1000), 0, 1);
        el.volume = U.clamp(from + (to - from) * k, 0, 1);
        if (k >= 1) {
          clearInterval(id);
          this.fades.delete(el);
          if (done) done();
        }
      }, 30);
      this.fades.set(el, id);
    }

    _kill(entry, fade) {
      if (!entry) return;
      const el = entry.el;
      el.isConnectedToMixer = false;
      this.pending.delete(el);
      const end = () => {
        try {
          el.pause();
          el.removeAttribute('src');
          el.load();
        } catch (e) {
          /* ignore */
        }
      };
      if (fade > 0 && !el.paused) this._fade(el, 0, fade, end);
      else {
        const f = this.fades.get(el);
        if (f) clearInterval(f);
        this.fades.delete(el);
        end();
      }
    }

    _el(url, loop) {
      const el = new Audio();
      el.preload = 'auto';
      el.loop = !!loop;
      el.src = url;
      el.isConnectedToMixer = true;
      return el;
    }

    /** play('music', 'main theme', { volume, fade }, ['loop']) */
    play(channel, name, props = {}, flags = []) {
      const asset = this.game.assets.audio(name);
      if (!asset || !asset.url) {
        this.game.warn('No sound called "' + name + '"');
        return;
      }
      const base = volumeOf(props.volume, 1);
      let loop = LOOPS[channel];
      if (flags.includes('loop')) loop = true;
      if (flags.includes('noloop') || flags.includes('once')) loop = false;
      const fade = U.parseDuration(props.fade, channel === 'music' || channel === 'ambience' ? 0 : 0);

      if (channel === 'sound') {
        if (this.game.skipping || this.game.warping) return;
        const el = this._el(asset.url, loop);
        const entry = { el, channel, base, name: asset.key };
        el.volume = this.level(channel, base);
        el.addEventListener('ended', () => this.sounds.delete(entry));
        this.sounds.add(entry);
        this._start(el);
        return;
      }

      const cur = this.ch[channel];
      if (cur && cur.name === asset.key && channel !== 'voice' && cur.loop === loop) {
        cur.base = base;
        this._fade(cur.el, this.level(channel, base), fade || 0.3);
        return;
      }
      if (channel === 'voice' && (this.game.skipping || this.game.warping)) return;
      this._kill(cur, fade);
      const el = this._el(asset.url, loop);
      const entry = { el, channel, base, name: asset.key, loop, props: Object.assign({}, props), flags: flags.slice() };
      this.ch[channel] = entry;
      el.volume = fade > 0 ? 0 : this.level(channel, base);
      if (!loop) {
        el.addEventListener('ended', () => {
          if (this.ch[channel] === entry) this.ch[channel] = null;
        });
      }
      this._start(el);
      if (fade > 0) this._fade(el, this.level(channel, base), fade);
    }

    stop(channel, fadeSec) {
      const fade = U.parseDuration(fadeSec, 0) || 0;
      if (channel === 'all') {
        for (const c of Object.keys(this.ch)) this.stop(c, fade);
        this.stop('sound', fade);
        return;
      }
      if (channel === 'sound') {
        for (const s of this.sounds) this._kill(s, fade);
        this.sounds.clear();
        return;
      }
      this._kill(this.ch[channel], fade);
      this.ch[channel] = null;
    }

    /** Is a voice line still talking? (auto mode waits for it) */
    voicePlaying() {
      const v = this.ch.voice;
      return !!(v && !v.el.paused && !v.el.ended);
    }

    /** State for saves: which loops are playing. */
    snapshot() {
      const out = {};
      for (const c of ['music', 'ambience']) {
        const e = this.ch[c];
        if (e && e.loop) out[c] = { name: e.name, props: { volume: e.props && e.props.volume }, flags: e.flags || [] };
      }
      return out;
    }

    restore(snap) {
      snap = snap || {};
      for (const c of ['music', 'ambience']) {
        const want = snap[c];
        const cur = this.ch[c];
        if (want && cur && cur.name === want.name) continue;
        if (!want) this.stop(c, 0.4);
        else this.play(c, want.name, Object.assign({ fade: 0.4 }, want.props || {}), want.flags || []);
      }
      this.stop('voice');
      this.stop('sound');
    }

    pause(reason = 'user') {
      const first = !this.pauseReasons.size;
      this.pauseReasons.add(reason);
      if (!first) return;
      for (const e of Object.values(this.ch)) if (e) e.el.pause();
      for (const s of this.sounds) s.el.pause();
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    }

    resume(reason = 'user') {
      if (!this.pauseReasons.delete(reason) || this.pauseReasons.size) return;
      for (const e of Object.values(this.ch)) if (e && (e.loop || (!e.el.ended && e.el.currentTime > 0))) this._start(e.el);
      for (const s of this.sounds) if (!s.el.ended && s.el.currentTime > 0) this._start(s.el);
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    _audioCtx() {
      if (this.ctx) return this.ctx;
      const AC = G.AudioContext || G.webkitAudioContext;
      if (!AC) return null;
      // Browsers refuse (and log a warning) before the first tap or key press;
      // the typing sounds simply start once the player has interacted.
      const ua = G.navigator && G.navigator.userActivation;
      if (ua && !ua.hasBeenActive) return null;
      try {
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
      return this.ctx;
    }

    /** A short typing sound: a built-in voice (soft, high, …) or a sound file. */
    blip(kind) {
      if (this.muted || !kind || this.game.skipping || this.pauseReasons.size) return;
      const vol = this.level('voice', 1);
      if (vol <= 0) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - this.lastBlip < 55) return;
      this.lastBlip = now;
      const k = String(kind).toLowerCase();
      const p = BLIP[k];
      if (!p) {
        const a = this.game.assets.audio(kind);
        if (!a || !a.url) return;
        const el = this._el(a.url, false);
        el.volume = vol * 0.8;
        this._start(el);
        return;
      }
      const ctx = this._audioCtx();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        if (!this.pauseReasons.size) ctx.resume().catch(() => {});
        return;
      }
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = p.type;
      const f = p.freq * (0.94 + Math.random() * 0.12);
      osc.frequency.setValueAtTime(f, t);
      if (p.slide) osc.frequency.exponentialRampToValueAtTime(f * p.slide, t + p.dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, p.gain * vol), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + p.dur + 0.02);
    }

    destroy() {
      this.stop('all');
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', this._unlock, true);
        window.removeEventListener('keydown', this._unlock, true);
      }
      if (this.ctx) this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  NV.Mixer = Mixer;
  NV.volumeOf = volumeOf;
})(globalThis);

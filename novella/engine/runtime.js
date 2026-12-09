// The game runtime: runs compiled scripts, keeps the story state, handles
// taps, keys and the Android back button, saves and loads, rolls back,
// skips and auto-plays. Start a game with Novella.start(data, options).
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;
  const E = NV.Expr;
  const { el } = U;

  const CANCEL = { cancelled: true };
  const MAX_CHECKPOINTS = 120;
  const JS_RESERVED = new Set(['game', 'novella', 'persistent', '__scope', 'arguments', 'undefined', 'NaN', 'Infinity']);
  const PY_CONST = { True: true, False: false, None: null };

  NV.DEFAULT_SETTINGS = {
    width: 1920,
    height: 1080,
    theme: { preset: 'modern', accent: '#ff6fa8', font: 'system', titleFont: 'serif', boxPosition: 'bottom' },
    title: { background: '', music: '', logo: '', subtitle: '', layout: 'left' },
    defaults: { textSpeed: 40, autoSpeed: 50 },
    punctuationPause: true,
    fitSprites: true,
    showCredit: true,
    warning: { enabled: false, title: '', text: '' },
  };

  const DEFAULT_PREFS = { textSpeed: 40, autoSpeed: 50, master: 1, music: 0.8, sound: 0.9, voice: 1, skipUnseen: false, reduceMotion: false, textSize: 1, boxOpacity: 0.88 };

  function merge(base, over) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    for (const k in over || {}) {
      const v = over[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = merge(base[k], v);
      else if (v !== undefined) out[k] = v;
    }
    return out;
  }

  function normalizeData(data) {
    const d = Object.assign({ title: 'Untitled', author: '', version: '', scripts: [], characters: [], assets: [] }, data || {});
    d.settings = merge(NV.DEFAULT_SETTINGS, d.settings || {});
    return d;
  }

  class Game extends NV.Emitter {
    constructor(data, opts = {}) {
      super();
      this.data = normalizeData(data);
      this.opts = opts;
      this.dev = !!opts.dev;
      this.gen = 0;
      this.skipping = false;
      this.skipHold = false;
      this.auto = false;
      this.warping = false;
      this.restoring = false;
      this.paused = false;
      this.pauseReasons = new Set();
      this.inGame = false;
      this.waiter = null;
      this.checkpoints = [];
      this.exprCache = new Map();
      this.warned = new Set();
      this.sinceInteraction = 0;
      this.linesSinceAutosave = 0;
      this.destroyed = false;

      // Root element
      const host = opts.root || document.body;
      this.rootEl = el('div.nv-root', { tabindex: '-1' });
      if (!opts.root) this.rootEl.classList.add('nv-fullpage');
      host.appendChild(this.rootEl);

      this._runPlugins();

      this.program = NV.Script.compile(this.data.scripts, { characters: this.data.characters });
      this.characters = [];
      const seenIds = new Set();
      for (const c of this.program.characters.concat(this.data.characters || [])) {
        const id = String(c.id || '').toLowerCase();
        if (!id || seenIds.has(id)) continue;
        seenIds.add(id);
        this.characters.push(c);
      }
      this.assets = new NV.Assets(this.data.assets, this.program.aliases);
      this.store = new NV.Storage(opts.saveId || this.data.id || 'game-' + U.hash(this.data.title || ''), { memory: !!opts.memoryStorage });
      this.prefs = Object.assign({}, DEFAULT_PREFS, this._defaultPrefs(), this.store.read('prefs', {}));
      this.persistent = this.store.read('persistent', {}) || {};
      this.seen = new Set(this.store.read('seen', []) || []);
      this.visited = new Set(this.store.read('visited', []) || []);

      this.audio = new NV.Mixer(this);
      this.stage = new NV.Stage(this, this.rootEl);
      this.ui = new NV.UI(this, this.stage);
      this.screens = new NV.Screens(this, this.stage);
      this._applyPrefs();
      this._applyTheme();
      this.state = this._freshState();
      this._bindInput();
      this._bindHost();
    }

    // ------------------------------------------------------------ setup

    _defaultPrefs() {
      const d = this.data.settings.defaults || {};
      const out = {};
      if (d.textSpeed != null) out.textSpeed = U.num(d.textSpeed, 40);
      if (d.autoSpeed != null) out.autoSpeed = U.num(d.autoSpeed, 50);
      return out;
    }

    _runPlugins() {
      for (const a of this.data.assets || []) {
        if (a.type === 'css' && a.text) this.rootEl.appendChild(el('style', { text: a.text, dataset: { asset: a.name } }));
      }
      for (const a of this.data.assets || []) {
        if (a.type !== 'js' || !a.text) continue;
        try {
          new Function('Novella', 'NV', a.text)(NV, NV);
        } catch (e) {
          console.error('Plugin "' + a.name + '" failed:', e);
          this._pluginErrors = (this._pluginErrors || []).concat('Plugin "' + a.name + '" failed: ' + e.message);
        }
      }
    }

    _applyTheme() {
      const s = this.data.settings;
      const th = s.theme || {};
      const r = this.rootEl;
      r.className = r.className.replace(/\bnv-(theme|box)-\S+/g, '').trim();
      r.classList.add('nv-theme-' + (th.preset || 'modern'), 'nv-box-' + (th.boxPosition || 'bottom'));
      r.style.setProperty('--nv-accent', U.isColor(th.accent) ? th.accent : '#ff6fa8');
      r.style.setProperty('--nv-font', this.assets.fontFamily(th.font || 'system'));
      r.style.setProperty('--nv-title-font', this.assets.fontFamily(th.titleFont || th.font || 'serif'));
      if (th.textColor) r.style.setProperty('--nv-text', th.textColor);
    }

    _applyPrefs() {
      const p = this.prefs;
      this.rootEl.style.setProperty('--nv-text-scale', String(U.clamp(U.num(p.textSize, 1), 0.6, 2)));
      this.rootEl.style.setProperty('--nv-box-opacity', String(U.clamp(U.num(p.boxOpacity, 0.88), 0.2, 1)));
      this.rootEl.classList.toggle('nv-reduce-motion', !!p.reduceMotion);
      this.audio.setVolumes({ master: U.num(p.master, 1), music: U.num(p.music, 0.8), sound: U.num(p.sound, 0.9), voice: U.num(p.voice, 1) });
    }

    setPref(key, value) {
      this.prefs[key] = value;
      this.store.write('prefs', this.prefs);
      this._applyPrefs();
      if (key === 'reduceMotion' && this.stage.weatherState) this.stage.setWeather(this.stage.weatherState.kind, this.stage.weatherState.intensity);
    }

    resetPrefs() {
      this.prefs = Object.assign({}, DEFAULT_PREFS, this._defaultPrefs());
      this.store.write('prefs', this.prefs);
      this._applyPrefs();
    }

    t(s) {
      const m = this.data.settings.strings;
      return (m && m[s]) || s;
    }

    _freshState() {
      return { pc: this.program.start, vars: {}, stack: [], mode: 'adv', box: 'auto', hud: [], nvl: [], lastWho: null };
    }

    // ------------------------------------------------------------ boot

    async boot() {
      await Promise.race([this.assets.loadFonts(), U.sleep(1.5)]);
      if (this.destroyed) return;
      for (const fn of NV._ready) {
        try {
          fn(this);
        } catch (e) {
          console.error(e);
        }
      }
      this.emit('ready');
      if (this.dev && this._pluginErrors) for (const m of this._pluginErrors) this.ui.notify(m, { raw: true, kind: 'error', time: 6000 });
      const o = this.opts;
      if (o.warp) return this.warpTo(o.warp);
      if (o.autostart) return this.newGame();
      const title = () => this.screens.title();
      const w = this.data.settings.warning;
      if (w && w.enabled && !o.skipWarning) this.screens.warning(title);
      else title();
    }

    // ------------------------------------------------------------ variables & expressions

    get fns() {
      return Object.assign(Object.create(null), NV.functions, {
        visited: (label) => this.visited.has(String(label).toLowerCase()),
        seen: (label) => this.visited.has(String(label).toLowerCase()),
      });
    }

    scope() {
      return { vars: this.state.vars, persistent: this.persistent, fns: this.fns };
    }

    evalExpr(ast) {
      return E.evaluate(ast, this.scope());
    }

    evalSrc(src) {
      let ast = this.exprCache.get(src);
      if (!ast) {
        ast = E.parse(src);
        this.exprCache.set(src, ast);
      }
      return this.evalExpr(ast);
    }

    interpolate(text) {
      if (text == null) return '';
      const s = String(text);
      if (s.indexOf('[') < 0) return s;
      return NV.Markup.interpolate(s, (src) => E.toStr(this.evalSrc(src)));
    }

    _path(path) {
      return Array.isArray(path) ? path : String(path).split('.');
    }

    getVar(path) {
      const p = this._path(path);
      let obj = p[0] === 'persistent' ? this.persistent : this.state.vars;
      const start = p[0] === 'persistent' ? 1 : 0;
      for (let i = start; i < p.length; i++) {
        if (obj == null) return undefined;
        obj = obj[p[i]];
      }
      return obj;
    }

    setVar(path, value) {
      const p = this._path(path);
      const isP = p[0] === 'persistent';
      let obj = isP ? this.persistent : this.state.vars;
      const start = isP ? 1 : 0;
      if (p.length - start < 1) return;
      for (let i = start; i < p.length - 1; i++) {
        if (obj[p[i]] == null || typeof obj[p[i]] !== 'object') obj[p[i]] = {};
        obj = obj[p[i]];
      }
      obj[p[p.length - 1]] = value;
      if (isP) this.store.write('persistent', this.persistent);
    }

    get vars() {
      return this.state.vars;
    }

    _applyDefaults(onlyMissing) {
      for (const d of this.program.defaults) {
        const isP = d.path[0] === 'persistent';
        if ((onlyMissing || isP) && this.getVar(d.path) !== undefined) continue;
        try {
          this.setVar(d.path, this.evalExpr(d.expr));
        } catch (e) {
          this.reportError('Starting value of ' + d.path.join('.') + ': ' + e.message, d);
        }
      }
    }

    runJs(code) {
      const vars = this.state.vars;
      const scope = new Proxy(vars, {
        has: (t, k) => typeof k === 'string' && !JS_RESERVED.has(k) && (k in t || k in PY_CONST || !(k in G)),
        get: (t, k) => {
          if (k === Symbol.unscopables) return undefined;
          if (k in t) return t[k];
          if (k in PY_CONST) return PY_CONST[k];
          return G[k];
        },
        set: (t, k, v) => {
          t[k] = v;
          return true;
        },
      });
      const fn = new Function('__scope', 'game', 'novella', 'persistent', 'with (__scope) {\n' + code + '\n}');
      const r = fn(scope, this, NV, this.persistent);
      this.store.write('persistent', this.persistent);
      return r;
    }

    // ------------------------------------------------------------ characters

    findCharacter(name) {
      if (!name) return null;
      const k = String(name).toLowerCase();
      return this.characters.find((c) => String(c.id).toLowerCase() === k) || this.characters.find((c) => c.name && String(c.name).toLowerCase() === k) || null;
    }

    imageTagOf(c) {
      if (c.image) return U.normName(c.image).split(' ')[0];
      const id = U.normName(c.id).split(' ')[0];
      if (this.assets.variants(id).length || this.stage.sprites.has(id)) return id;
      const byName = c.name && String(c.name).indexOf('[') < 0 ? U.normName(c.name).split(' ')[0] : '';
      if (byName && (this.assets.variants(byName).length || this.stage.sprites.has(byName))) return byName;
      return id;
    }

    characterByTag(tag) {
      const t = U.normName(tag);
      return this.characters.find((c) => this.imageTagOf(c) === t || U.normName(c.id) === t) || null;
    }

    /** Display info for a speaker; "(happy)" also changes their picture. */
    speakerInfo(speaker, attrs) {
      if (!speaker) return null;
      const c = this.findCharacter(speaker);
      const name = this.interpolate(c ? c.name || c.id : speaker);
      const tag = c ? this.imageTagOf(c) : U.normName(speaker).split(' ')[0];
      const a = U.normName(attrs || '');
      if (a && tag) {
        const sp = this.stage.sprites.get(tag);
        if (sp && sp.spec.kind === 'image') {
          const base = sp.spec.name.split(' ')[0];
          this.stage.show({ tag, kind: 'image', name: base + ' ' + a, attrs: a, props: {} }, null);
        }
      }
      let side = null;
      if (c && c.side && c.side !== 'false' && c.side !== false) {
        const cur = this.stage.sprites.get(tag);
        const curAttrs = a || (cur && cur.spec.attrs) || '';
        const asset =
          (curAttrs && this.assets.image('side ' + tag + ' ' + curAttrs)) ||
          this.assets.image('side ' + tag) ||
          (typeof c.side === 'string' && c.side !== 'true' && this.assets.image(c.side)) ||
          (cur && cur.spec.asset && this.assets.image(cur.spec.asset)) ||
          null;
        if (asset) side = asset.url;
      }
      const blip = c && c.blip && !/^(none|off|false)$/i.test(String(c.blip)) ? c.blip : null;
      return { name, color: c ? c.color : null, textColor: c ? c.textColor : null, blip, side, id: c ? c.id : null };
    }

    // ------------------------------------------------------------ running

    fast() {
      return this.skipping || this.warping || this.restoring;
    }

    restart() {
      this.gen++;
      const g = this.gen;
      this.waiter = null;
      this._clearAutoTimer();
      Promise.resolve().then(() => this._run(g));
    }

    stop() {
      this.gen++;
      this.waiter = null;
      this._clearAutoTimer();
    }

    guard(p) {
      const g = this.gen;
      return Promise.resolve(p).then((v) => {
        if (g !== this.gen) throw CANCEL;
        return v;
      });
    }

    async _run(g) {
      const code = this.program.code;
      let n = 0;
      while (g === this.gen && !this.destroyed) {
        const pc = this.state.pc;
        if (pc < 0 || pc >= code.length) {
          await this.endGame(null);
          return;
        }
        if (this.warping) {
          if (pc === this.warpTarget) this._endWarp();
          else if (this._warpExceeded(pc)) {
            await this._warpFallback();
            continue;
          }
        }
        const ins = code[pc];
        this.state.pc = pc + 1;
        this.curPc = pc;
        try {
          const h = this['op_' + ins.op];
          if (h) {
            const r = h.call(this, ins, pc);
            if (r && typeof r.then === 'function') await r;
          } else this.warn('Unknown instruction: ' + ins.op);
        } catch (e) {
          if (e === CANCEL || g !== this.gen) return;
          await this.reportError(e && e.message ? e.message : String(e), ins);
          if (g !== this.gen) return;
        }
        this.stage.hurry = false;
        if (++this.sinceInteraction > 200000) {
          await this.reportError('This part of the story repeats forever without showing anything. Check your jumps and loops.', ins);
          this.sinceInteraction = 0;
          if (g !== this.gen) return;
        }
        if (++n % 400 === 0) {
          await U.sleep(0);
          if (g !== this.gen) return;
        }
      }
    }

    labelPc(name) {
      const pc = this.program.labels[String(name || '').toLowerCase()];
      if (pc == null) throw new Error('There is no label called "' + name + '"');
      return pc;
    }

    jump(label) {
      this.state.pc = this.labelPc(label);
    }

    goTarget(t) {
      if (t.label != null) this.jump(t.label);
      else this.state.pc = t.target;
    }

    /** Jumps from outside the script (plugins, HTML screens). */
    jumpTo(label) {
      this._cleanupInteraction();
      this.state.pc = this.labelPc(label);
      this.restart();
    }

    // ------------------------------------------------------------ interaction points

    _lineKey(ins, text) {
      const f = this.program.files[ins.f];
      return U.hash((f ? f.name : '') + '|' + (ins.speaker || '') + '|' + (text != null ? text : ins.text || ''));
    }

    _checkpoint(pc) {
      return {
        pc,
        state: U.clone(Object.assign({}, this.state, { pc })),
        stage: this.stage.snapshot(),
        audio: this.audio.snapshot(),
        historyLen: this.ui.history.length,
      };
    }

    /** Called before every line or choice: remember where we are for Back and saves. */
    _interaction(pc, info) {
      this.sinceInteraction = 0;
      if (this.warping) return;
      this.checkpoints.push(this._checkpoint(pc));
      if (this.checkpoints.length > MAX_CHECKPOINTS) this.checkpoints.shift();
      this.current = info || null;
      const ins = this.program.code[pc];
      const f = this.program.files[ins.f];
      this.emit('line', { file: f ? f.name : '', line: ins.line, pc });
      if (++this.linesSinceAutosave >= 25) this.autosave();
    }

    _clearAutoTimer() {
      clearTimeout(this.autoTimer);
      this.autoTimer = 0;
    }

    _armAuto() {
      this._clearAutoTimer();
      if (!this.waiter) return;
      if (this.skipping) {
        this.autoTimer = setTimeout(() => this._autoFire(), 45);
        return;
      }
      if (this.auto) {
        const chars = this.waitInfo ? this.waitInfo.chars : 20;
        const factor = 2.2 - U.clamp(U.num(this.prefs.autoSpeed, 50), 1, 100) / 50;
        const delay = Math.max(0.6, (0.8 + chars * 0.035) * factor);
        this.autoTimer = setTimeout(() => this._autoFire(), delay * 1000);
      }
    }

    _autoFire() {
      this.autoTimer = 0;
      if (!this.waiter) return;
      if (this.paused || this.ui.hidden || (this.auto && !this.skipping && this.audio.voicePlaying())) {
        this.autoTimer = setTimeout(() => this._autoFire(), 250);
        return;
      }
      const w = this.waiter;
      this.waiter = null;
      w();
    }

    /** Waits for a tap (or auto / skip). */
    waitAdvance(info) {
      return this.guard(
        new Promise((resolve) => {
          this.waiter = resolve;
          this.waitInfo = info || null;
          this.ui.showCtc(!this.skipping);
          this._armAuto();
        })
      ).then(
        () => {
          this._clearAutoTimer();
          this.ui.showCtc(false);
          this.waitInfo = null;
        },
        (e) => {
          this.ui.showCtc(false);
          throw e;
        }
      );
    }

    /** A timed pause that a tap can cut short. */
    sleepAdvance(sec) {
      if (this.fast() || !(sec > 0)) return Promise.resolve();
      return this.guard(
        new Promise((resolve) => {
          const done = () => {
            clearTimeout(t);
            if (this.waiter === done) this.waiter = null;
            resolve();
          };
          const t = setTimeout(done, sec * 1000);
          this.waiter = done;
        })
      );
    }

    _cleanupInteraction() {
      this.waiter = null;
      this._clearAutoTimer();
      this.ui.stopTyping();
      this.ui.clearInteractive();
      if (this.stage.videoFinish) {
        this.stage.videoFinish();
        this.stage.videoFinish = null;
      }
    }

    // ------------------------------------------------------------ lines

    async _showLine(ins, pc, who, text, kind) {
      const key = this._lineKey(ins, ins.text);
      const wasSeen = this.seen.has(key);
      if (this.skipping && !wasSeen && !this.prefs.skipUnseen) this.setSkip(false);
      if (this.warping) {
        if (who) this.state.lastWho = who;
        return;
      }
      this._interaction(pc, { speaker: who ? NV.Markup.plain(who.name) : '', text: NV.Markup.plain(text) });
      const job = this.ui.say({ who, text, kind });
      if (kind !== 'centered') this.state.lastWho = who;
      this.ui.addHistory({ name: who ? who.name : null, color: who ? who.color : null, text, kind });
      if (this.state.mode === 'nvl' && kind !== 'centered') this.state.nvl.push({ who, text, kind });
      if (!wasSeen) {
        this.seen.add(key);
        this._saveSeenSoon();
      }
      await this.guard(job.promise);
      if (!job.nw) await this.waitAdvance({ chars: job.chars });
      else if (!this.fast()) await this.guard(U.sleep(0.05));
      this.audio.stop('voice');
      if (kind === 'centered') this.ui.endCentered();
    }

    _saveSeenSoon() {
      if (this._seenTimer) return;
      this._seenTimer = setTimeout(() => {
        this._seenTimer = 0;
        this.store.write('seen', [...this.seen]);
        this.store.write('visited', [...this.visited]);
      }, 1500);
    }

    // ------------------------------------------------------------ instructions

    op_label(ins) {
      const k = ins.name.toLowerCase();
      if (!this.visited.has(k)) {
        this.visited.add(k);
        this._saveSeenSoon();
      }
    }

    op_say(ins, pc) {
      const who = this.speakerInfo(ins.speaker, ins.attrs);
      return this._showLine(ins, pc, who, this.interpolate(ins.text), 'say');
    }

    op_extend(ins, pc) {
      return this._showLine(ins, pc, this.state.lastWho, this.interpolate(ins.text), 'extend');
    }

    op_centered(ins, pc) {
      return this._showLine(ins, pc, null, this.interpolate(ins.text), 'centered');
    }

    async op_scene(ins) {
      this.ui.sceneChanged();
      this.ui.clearInteractive();
      const asset = await this.guard(this.stage.scene(ins.bg, ins.props, ins.trans));
      if (asset && asset.category === 'cg') this.unlockCg(asset.key);
      this.assets.preloadAhead(this.program.code, this.state.pc);
    }

    async op_show(ins) {
      let spec;
      if (ins.kind === 'text') {
        spec = { tag: ins.tag, kind: 'text', text: this.interpolate(ins.text), props: Object.assign({}, ins.props) };
      } else {
        let name = ins.name;
        const cur = this.stage.sprites.get(ins.tag);
        if (!ins.attrs && cur && cur.spec.kind === 'image' && !cur.leaving && cur.spec.name.split(' ')[0] === name) name = cur.spec.name;
        spec = { tag: ins.tag, kind: 'image', name, attrs: name.split(' ').slice(1).join(' '), props: Object.assign({}, ins.props) };
      }
      const asset = await this.guard(this.stage.show(spec, ins.trans));
      if (asset && asset.category === 'cg') this.unlockCg(asset.key);
    }

    op_hide(ins) {
      return this.guard(this.stage.hide(ins.tag, ins.trans));
    }

    op_move(ins) {
      const p = this.stage.move(ins.tag, ins.props, ins.time, ins.easing, ins.loop);
      if (ins.wait) return this.guard(p);
    }

    op_camera(ins) {
      const p = this.stage.camera(ins.props, ins.time, ins.easing, ins.reset);
      if (ins.wait) return this.guard(p);
    }

    op_shake(ins) {
      this.stage.shake(ins.tag, ins.strength, ins.time);
    }

    op_flash(ins) {
      this.stage.flash(ins.color, ins.time);
    }

    op_weather(ins) {
      this.stage.setWeather(ins.kind, ins.intensity);
    }

    op_audio(ins) {
      this.audio.play(ins.channel, ins.name, ins.props || {}, ins.flags || []);
    }

    op_stop(ins) {
      if (ins.channel === 'video') {
        if (this.stage.videoFinish) this.stage.videoFinish();
        return;
      }
      this.audio.stop(ins.channel, ins.props && ins.props.fade);
    }

    async op_video(ins, pc) {
      const asset = this.assets.video(ins.name);
      if (!asset) {
        this.warn('No video called "' + ins.name + '"');
        return;
      }
      if (this.warping) return;
      if (ins.flags.includes('noskip')) this.setSkip(false);
      this._interaction(pc, { speaker: '', text: '🎬 ' + asset.name });
      await this.guard(this.stage.playVideo(asset, ins.flags, ins.props));
      this.stage.videoFinish = null;
    }

    async op_wait(ins, pc) {
      if (this.warping) return;
      if (ins.time == null) {
        this._interaction(pc, null);
        await this.waitAdvance({ chars: 0 });
      } else await this.sleepAdvance(ins.time);
    }

    op_set(ins) {
      const v = this.evalExpr(ins.expr);
      this.setVar(ins.path, E.combine(this.getVar(ins.path), ins.aop || '=', v));
    }

    op_js(ins) {
      this.runJs(ins.code);
    }

    op_jump(ins) {
      this.jump(ins.label);
    }

    op_call(ins) {
      const target = this.labelPc(ins.label);
      this.state.stack.push({ pc: this.state.pc });
      if (this.state.stack.length > 500) throw new Error('Too many calls inside calls (did a label forget to "return"?)');
      this.state.pc = target;
    }

    async op_return() {
      const fr = this.state.stack.pop();
      if (fr) {
        this.state.pc = fr.pc;
        return;
      }
      await this.endGame(null);
    }

    async op_end(ins) {
      await this.endGame(ins.text);
    }

    op_jf(ins) {
      let ok = false;
      try {
        ok = U.truthy(this.evalExpr(ins.cond));
      } catch (e) {
        this.reportError('Condition "' + ins.src + '": ' + e.message, ins);
        ok = false;
      }
      if (!ok) this.state.pc = ins.target;
    }

    op_goto(ins) {
      this.state.pc = ins.target;
    }

    _available(ins) {
      const out = [];
      ins.options.forEach((o, i) => {
        let ok = true;
        if (o.cond) {
          try {
            ok = U.truthy(this.evalExpr(o.cond));
          } catch (e) {
            this.warn('Condition "' + o.condSrc + '": ' + e.message);
            ok = false;
          }
        }
        if (ok) out.push({ o, i });
      });
      return out;
    }

    _prompt(ins) {
      if (!ins.prompt) return;
      const who = ins.promptSpeaker ? this.speakerInfo(ins.promptSpeaker, '') : null;
      const job = this.ui.say({ who, text: this.interpolate(ins.prompt), kind: 'say' });
      if (this.state.mode === 'nvl') this.state.nvl.push({ who, text: this.interpolate(ins.prompt), kind: 'say' });
      return job;
    }

    _afterChoice(ins, r) {
      if (!r) return false;
      if (r.timeout) {
        if (ins.timeout) this.goTarget(ins.timeout);
        else this.state.pc = ins.end != null ? ins.end : this.state.pc;
        this.ui.addHistory({ kind: 'choice', text: this.t('(no answer)') });
        return true;
      }
      const o = ins.options[r.index];
      const text = this.interpolate(o.text);
      this.state.vars.result = NV.Markup.plain(text);
      this.ui.addHistory({ kind: 'choice', text });
      this.emit('choice', { text: NV.Markup.plain(text), index: r.index });
      this.goTarget(o);
      return true;
    }

    async op_choice(ins, pc) {
      const avail = this._available(ins);
      if (this.warping) return this._warpChoose(ins, avail);
      if (!avail.length && !ins.timeout) {
        this.warn('No options are available in the choice on line ' + ins.line);
        this.state.pc = ins.end != null ? ins.end : this.state.pc;
        return;
      }
      this.setSkip(false);
      this._interaction(pc, { speaker: '', text: ins.prompt ? NV.Markup.plain(this.interpolate(ins.prompt)) : this.t('Choice') });
      this.autosave();
      if (ins.prompt) this.ui.addHistory({ name: null, text: this.interpolate(ins.prompt), kind: 'say' });
      this._prompt(ins);
      const r = await this.guard(this.ui.choice({ options: avail.map(({ o, i }) => ({ text: this.interpolate(o.text), index: i })), timer: avail.length ? ins.timer : ins.timer || 0.01 }));
      this._afterChoice(ins, r);
    }

    async op_hotspots(ins, pc) {
      const avail = this._available(ins);
      if (this.warping) return this._warpChoose(ins, avail);
      this.setSkip(false);
      this._interaction(pc, { speaker: '', text: ins.prompt ? NV.Markup.plain(this.interpolate(ins.prompt)) : this.t('Look around') });
      this._prompt(ins);
      if (!this.stage.hurry) await this.guard(U.nextFrame());
      const r = await this.guard(
        this.ui.hotspots({
          flags: ins.flags,
          timer: ins.timer,
          options: avail.map(({ o, i }) => Object.assign({}, o, { index: i, text: this.interpolate(o.text) })),
        })
      );
      this._afterChoice(ins, r);
    }

    async op_input(ins, pc) {
      const props = ins.props || {};
      const cur = this.getVar(ins.variable);
      const def = props.default != null ? props.default : cur != null && cur !== '' ? cur : '';
      const number = String(props.type || '').toLowerCase() === 'number';
      if (this.warping) {
        this.setVar(ins.variable, number ? Number(def) || 0 : def);
        return;
      }
      this.setSkip(false);
      this._interaction(pc, { speaker: '', text: NV.Markup.plain(this.interpolate(ins.prompt || '')) });
      let v = await this.guard(this.ui.input({ prompt: this.interpolate(ins.prompt || ''), value: def, maxLength: U.num(props.length || props.max || props.maxlength, 40), placeholder: props.placeholder, number }));
      if (v == null) return;
      if (number) v = Number(v) || 0;
      this.setVar(ins.variable, v);
    }

    op_textbox(ins) {
      this.state.box = ins.mode === 'show' ? 'show' : 'auto';
      this.ui.setTextboxMode(ins.mode);
    }

    op_mode(ins) {
      if (ins.mode !== this.state.mode) {
        this.state.nvl = [];
        this.ui.clearNvl();
      }
      this.state.mode = ins.mode;
      this.ui.setMode(ins.mode);
    }

    op_clear() {
      this.state.nvl = [];
      this.ui.clearNvl();
    }

    op_hud(ins) {
      const item = { text: ins.text, corner: ins.corner, icon: ins.icon, target: ins.target, props: ins.props || {} };
      this.state.hud = this.state.hud.filter((h) => String(h.text).toLowerCase() !== String(item.text).toLowerCase() || h.corner !== item.corner);
      this.state.hud.push(item);
      this.ui.setHud(this.state.hud);
    }

    op_hudRemove(ins) {
      const k = String(ins.text).toLowerCase();
      this.state.hud = this.state.hud.filter((h) => String(h.text).toLowerCase() !== k && String(h.icon || '').toLowerCase() !== k);
      this.ui.setHud(this.state.hud);
    }

    op_hudClear() {
      this.state.hud = [];
      this.ui.setHud([]);
    }

    async op_html(ins, pc) {
      let markup = ins.markup;
      if (!markup && ins.asset) {
        const a = this.assets.html(ins.asset);
        markup = a && a.text;
        if (!markup) {
          this.warn('No HTML file called "' + ins.asset + '"');
          return;
        }
      }
      if (this.warping) return;
      this.setSkip(false);
      this._interaction(pc, { speaker: '', text: '…' });
      const r = await this.guard(this.ui.html(markup));
      if (!r) return;
      if (r.jump) this.jump(r.jump);
      else this.state.vars.result = r.result;
    }

    op_notify(ins) {
      if (this.warping) return;
      this.ui.notify(this.interpolate(ins.text), { raw: true });
    }

    op_unlock(ins) {
      if (ins.quoted) this.unlockAchievement(ins.name);
      else {
        const a = this.assets.visual(ins.name);
        this.unlockCg(a ? a.key : U.normName(ins.name));
      }
    }

    async op_cmd(ins) {
      const fn = NV.commands[ins.name];
      if (!fn) {
        this.warn('Unknown command @' + ins.name + ' (is its plugin added in Assets?)');
        return;
      }
      const r = fn(ins.args, this, ins);
      if (r && typeof r.then === 'function') await this.guard(r);
    }

    // ------------------------------------------------------------ extras

    extras() {
      const x = this.store.read('extras', null) || {};
      return { cg: Array.isArray(x.cg) ? x.cg : [], achievements: Array.isArray(x.achievements) ? x.achievements : [] };
    }

    unlockCg(key) {
      if (this.warping || !key) return;
      const x = this.extras();
      if (x.cg.includes(key)) return;
      x.cg.push(key);
      this.store.write('extras', x);
    }

    unlockAchievement(name) {
      if (this.warping || !name) return;
      const x = this.extras();
      if (x.achievements.includes(name)) return;
      x.achievements.push(name);
      this.store.write('extras', x);
      this.ui.notify('★ ' + this.t('Achievement') + ': ' + name, { raw: true, kind: 'achievement', time: 3200 });
    }

    achievementList() {
      const out = [];
      for (const ins of this.program.code) if (ins.op === 'unlock' && ins.quoted && !out.includes(ins.name)) out.push(ins.name);
      return out;
    }

    // ------------------------------------------------------------ game flow

    _resetUi() {
      this._cleanupInteraction();
      this.ui.history = [];
      this.ui.setMode('adv');
      this.ui.clearNvl();
      this.ui.setHud([]);
      this.ui.setTextboxMode('auto');
      this.ui.sceneChanged();
      this.ui.setHidden(false);
    }

    newGame() {
      this.stop();
      this.screens.closeAll();
      this.setSkip(false);
      this.setAuto(false);
      this._keepTitleMusicOrStop();
      this.state = this._freshState();
      this._applyDefaults(false);
      this._resetUi();
      this.stage.restore({});
      this.checkpoints = [];
      this.linesSinceAutosave = 0;
      this.inGame = true;
      this.emit('start');
      this.restart();
    }

    _keepTitleMusicOrStop() {
      const title = (this.data.settings.title || {}).music;
      if (!title) return;
      const code = this.program.code;
      for (let pc = this.program.start, n = 0; pc < code.length && n < 40; pc++, n++) {
        const ins = code[pc];
        if (ins.op === 'audio' && ins.channel === 'music') {
          if (U.normName(ins.name) === U.normName(title)) return;
          break;
        }
        if (['say', 'choice', 'jump', 'call', 'hotspots', 'input', 'centered'].includes(ins.op)) break;
      }
      this.audio.stop('music', 1);
    }

    toTitle() {
      this.stop();
      this.autosaveIfPlaying();
      this.inGame = false;
      this.setSkip(false);
      this.setAuto(false);
      this._resetUi();
      this.stage.restore({});
      this.audio.stop('all', 0.6);
      this.checkpoints = [];
      this.screens.title();
    }

    async endGame(text) {
      this.stop();
      this.setSkip(false);
      this.setAuto(false);
      this._cleanupInteraction();
      this.persistent._completed = (this.persistent._completed || 0) + 1;
      this.store.write('persistent', this.persistent);
      this.emit('end', { text });
      this.inGame = false;
      await this.screens.end(text ? this.interpolate(text) : this.t('The End'));
      if (this.destroyed) return;
      this.toTitle();
    }

    // ------------------------------------------------------------ back (rollback)

    canRollback() {
      return this.inGame && !this.warping && this.checkpoints.length >= 2;
    }

    rollback() {
      if (!this.canRollback() || this.screens.isOpen()) return false;
      this.checkpoints.pop();
      const cp = this.checkpoints.pop();
      this._restoreCheckpoint(cp);
      return true;
    }

    _restoreCheckpoint(cp) {
      this.stop();
      this._cleanupInteraction();
      this.setSkip(false);
      this.restoring = true;
      try {
        this.state = U.clone(cp.state);
        this.state.pc = cp.pc;
        this.stage.restore(cp.stage);
        this.audio.restore(cp.audio);
        if (cp.historyLen != null) this.ui.history.length = Math.min(this.ui.history.length, cp.historyLen);
        this._applyUiState();
      } finally {
        this.restoring = false;
      }
      this.restart();
    }

    _applyUiState() {
      const s = this.state;
      this.ui.stopTyping();
      this.ui.clearInteractive();
      this.ui.sceneChanged();
      this.ui.setMode(s.mode || 'adv');
      this.ui.setTextboxMode(s.box || 'auto');
      this.ui.setHud(s.hud || []);
      this.ui.clearNvl();
      if (s.mode === 'nvl') {
        for (const line of s.nvl || []) this.ui.say({ who: line.who, text: line.text, kind: line.kind === 'extend' ? 'extend' : 'say', instant: true });
        this.ui.stopTyping();
      }
    }

    // ------------------------------------------------------------ saves

    canSave() {
      return this.inGame && !this.warping && this.checkpoints.length > 0;
    }

    _locate(pc) {
      const code = this.program.code;
      const ins = code[pc];
      if (!ins) return { pc };
      let label = null;
      let labelPc = null;
      for (let i = pc; i >= 0; i--) {
        if (code[i].f !== ins.f) break;
        if (code[i].op === 'label') {
          label = code[i].name;
          labelPc = i;
          break;
        }
      }
      const f = this.program.files[ins.f];
      return { pc, label, offset: labelPc == null ? null : pc - labelPc, file: f ? f.name : null, line: ins.line, op: ins.op, text: ins.text || null };
    }

    _relocate(loc, sameProgram) {
      const code = this.program.code;
      if (sameProgram && loc.pc != null && code[loc.pc]) return loc.pc;
      const matches = (pc) => code[pc] && code[pc].op === loc.op && (loc.text == null || code[pc].text === loc.text);
      if (loc.label != null && this.program.labels[loc.label.toLowerCase()] != null) {
        const base = this.program.labels[loc.label.toLowerCase()];
        const guess = base + (loc.offset || 0);
        if (matches(guess)) return guess;
        for (let d = 1; d < 60; d++) {
          if (matches(guess - d) && guess - d >= base) return guess - d;
          if (matches(guess + d)) return guess + d;
        }
        if (loc.op === 'say' && loc.text) {
          const any = code.findIndex((c) => c.op === 'say' && c.text === loc.text);
          if (any >= 0) return any;
        }
        return base;
      }
      if (loc.text) {
        const any = code.findIndex((c) => c.op === loc.op && c.text === loc.text);
        if (any >= 0) return any;
      }
      return this.program.start;
    }

    _makeSave() {
      const cp = this.checkpoints[this.checkpoints.length - 1];
      if (!cp) return null;
      const state = U.clone(cp.state);
      return {
        meta: {
          time: Date.now(),
          speaker: (this.current && this.current.speaker) || '',
          text: ((this.current && this.current.text) || '').slice(0, 120),
          stage: cp.stage,
          title: this.data.title,
        },
        state: {
          v: 1,
          hash: this.program.hash,
          at: this._locate(cp.pc),
          stack: state.stack.map((fr) => Object.assign({}, fr, { at: this._locate(fr.pc) })),
          state,
          stage: cp.stage,
          audio: cp.audio,
          history: this.ui.history.slice(-60),
        },
      };
    }

    saveTo(slot) {
      const save = this._makeSave();
      if (!save) return false;
      const ok = this.store.writeSave(slot, save);
      if (!ok) this.ui.notify(this.t('Could not save — the storage on this device is full.'), { kind: 'error' });
      else this.emit('save', { slot });
      return ok;
    }

    quickSave() {
      if (this.saveTo('quick')) this.ui.notify(this.t('Quick saved'));
    }

    autosave() {
      if (!this.canSave()) return;
      this.linesSinceAutosave = 0;
      const n = ((this.store.read('autoN', 0) || 0) % 3) + 1;
      if (this.saveTo('auto' + n)) this.store.write('autoN', n);
    }

    autosaveIfPlaying() {
      if (this.canSave()) this.autosave();
    }

    loadFrom(slot) {
      const save = this.store.readSave(slot);
      if (!save) {
        this.ui.notify(this.t('That save could not be read.'), { kind: 'error' });
        return false;
      }
      this.restoreSave(save.state);
      return true;
    }

    restoreSave(s) {
      this.stop();
      this.screens.closeAll();
      this._cleanupInteraction();
      this.setSkip(false);
      this.setAuto(false);
      const same = s.hash === this.program.hash;
      this.restoring = true;
      try {
        this.state = Object.assign(this._freshState(), U.clone(s.state));
        this.state.pc = this._relocate(s.at || { pc: s.state.pc }, same);
        this.state.stack = (s.stack || this.state.stack || []).map((fr) => ({ pc: fr.at ? this._relocate(fr.at, same) : fr.pc }));
        this._applyDefaults(true);
        this.stage.restore(s.stage);
        this.audio.restore(s.audio);
        this.ui.history = (s.history || []).slice();
        this._applyUiState();
      } finally {
        this.restoring = false;
      }
      this.checkpoints = [];
      this.inGame = true;
      this.emit('load');
      this.restart();
    }

    // ------------------------------------------------------------ warp ("play from here")

    warpTo(w) {
      this.screens.closeAll();
      this.state = this._freshState();
      this._applyDefaults(false);
      this._resetUi();
      this.stage.restore({});
      this.checkpoints = [];
      this.inGame = true;
      let target = null;
      if (w.label) target = this.program.labels[String(w.label).toLowerCase()];
      else if (w.line != null) target = NV.Script.pcForLine(this.program, w.file != null ? w.file : 0, w.line);
      if (target == null) {
        this.newGame();
        return;
      }
      this.warpTarget = target;
      this.warpVisits = new Map();
      this.warpSteps = 0;
      this.warping = target !== this.program.start;
      this.restart();
    }

    _warpExceeded(pc) {
      const v = (this.warpVisits.get(pc) || 0) + 1;
      this.warpVisits.set(pc, v);
      return v > 40 || ++this.warpSteps > 60000;
    }

    /** Could not reach the line by playing: jump there and rebuild the scene from the lines above it. */
    async _warpFallback() {
      const code = this.program.code;
      const target = this.warpTarget;
      const fi = code[target].f;
      let from = target;
      while (from > 0 && code[from - 1].f === fi && code[from - 1].op !== 'scene') from--;
      if (from > 0 && code[from - 1].f === fi) from--;
      const VISUAL = new Set(['scene', 'show', 'hide', 'audio', 'stop', 'weather', 'camera', 'mode', 'textbox', 'hud', 'hudRemove', 'hudClear', 'set', 'move']);
      for (let pc = from; pc < target; pc++) {
        const ins = code[pc];
        if (!VISUAL.has(ins.op)) continue;
        try {
          await this['op_' + ins.op](ins, pc);
        } catch (e) {
          if (e === CANCEL) throw e;
        }
      }
      this.state.pc = target;
      this._endWarp();
    }

    _endWarp() {
      this.warping = false;
      this.ui.clearInteractive();
      this.emit('warped', { pc: this.warpTarget });
    }

    _warpChoose(ins, avail) {
      if (!avail.length) {
        if (ins.timeout) this.goTarget(ins.timeout);
        else this.state.pc = ins.end != null ? ins.end : this.state.pc;
        return;
      }
      const T = this.warpTarget;
      const code = this.program.code;
      const ranges = ins.options.map((o, i) => {
        if (o.target == null) return null;
        const next = ins.options.slice(i + 1).find((x) => x.target != null);
        return [o.target, next ? next.target : ins.end != null ? ins.end : o.target + 1];
      });
      let pick = avail.find(({ i }) => ranges[i] && T >= ranges[i][0] && T < ranges[i][1]);
      if (!pick) {
        // Prefer an option that jumps to the label holding the target line.
        let lbl = null;
        for (let pc = T; pc >= 0; pc--) {
          if (code[pc].op === 'label') {
            lbl = code[pc].name.toLowerCase();
            break;
          }
        }
        const leadsTo = ({ o, i }) => {
          if (o.label && o.label.toLowerCase() === lbl) return true;
          const r = ranges[i];
          if (!r) return false;
          for (let pc = r[0]; pc < r[1]; pc++) if ((code[pc].op === 'jump' || code[pc].op === 'call') && code[pc].label.toLowerCase() === lbl) return true;
          return false;
        };
        pick = avail.find(leadsTo) || avail[0];
      }
      this.goTarget(ins.options[pick.i]);
    }

    // ------------------------------------------------------------ modes

    setSkip(on, hold) {
      on = !!on;
      if (this.skipping === on && !hold) return;
      this.skipping = on;
      this.skipHold = on && !!hold;
      if (on) this.auto = false;
      this.ui.setQuickState(this.auto, this.skipping);
      this.rootEl.classList.toggle('nv-skipping', on);
      if (on) {
        if (this.ui.job && !this.ui.job.done) {
          if (this.ui.job.waitingClick) this.ui.job.resume();
          else this.ui.job.hurry();
        }
        this.stage.finishAll();
      }
      this._armAuto();
      this.emit('mode', { skip: this.skipping, auto: this.auto });
    }

    setAuto(on) {
      this.auto = !!on;
      if (this.auto) this.skipping = false;
      this.ui.setQuickState(this.auto, this.skipping);
      this._armAuto();
      if (this.auto && this.ui.job && this.ui.job.waitingClick) setTimeout(() => this.ui.job && this.ui.job.resume(), 700);
      this.emit('mode', { skip: this.skipping, auto: this.auto });
    }

    pauseGame(reason) {
      this.pauseReasons.add(reason);
      this.paused = true;
    }

    resumeGame(reason) {
      this.pauseReasons.delete(reason);
      this.paused = this.pauseReasons.size > 0;
      if (!this.paused) this._armAuto();
    }

    // ------------------------------------------------------------ HUD

    hudCall(label) {
      if (!this.inGame || this.screens.isOpen() || this.warping) return;
      if (this.state.stack.some((f) => f.hud)) return;
      const cp = this.checkpoints[this.checkpoints.length - 1];
      if (!cp) return;
      let target;
      try {
        target = this.labelPc(label);
      } catch (e) {
        this.reportError(e.message, null);
        return;
      }
      this.stop();
      this._cleanupInteraction();
      // Coming back re-runs the line that was showing.
      this.checkpoints.pop();
      this.state.stack.push({ pc: cp.pc, hud: true });
      this.state.pc = target;
      this.restart();
    }

    // ------------------------------------------------------------ input

    acceptsKeys(e) {
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
      const scope = this.opts.keyboardScope;
      if (scope && document.activeElement && document.activeElement !== document.body && !scope.contains(document.activeElement)) return false;
      return !this.destroyed;
    }

    ownsFocus() {
      return !this.opts.keyboardScope || this.opts.keyboardScope.contains(document.activeElement) || document.activeElement === document.body;
    }

    /** A tap, click, Space or Enter. */
    advanceInput() {
      this.emit('advance');
      if (!this.inGame || this.screens.isOpen()) return;
      if (this.ui.hidden) {
        this.ui.setHidden(false);
        return;
      }
      if (this.skipping && !this.skipHold) {
        this.setSkip(false);
        return;
      }
      const job = this.ui.job;
      if (job && !job.done) {
        if (job.waitingClick) job.resume();
        else job.hurry();
        return;
      }
      if (this.stage.anims.size || this.stage.moving.size) this.stage.finishAll();
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        w();
      }
    }

    quickAction(act) {
      switch (act) {
        case 'back':
          this.rollback();
          break;
        case 'history':
          this.screens.history();
          break;
        case 'auto':
          this.setAuto(!this.auto);
          break;
        case 'skip':
          this.setSkip(!this.skipping);
          break;
        case 'save':
          this.screens.saves('save');
          break;
        case 'load':
          this.screens.saves('load');
          break;
        case 'prefs':
          this.screens.prefs();
          break;
        case 'menu':
          this.screens.menu();
          break;
      }
    }

    /** Escape / right-click / Android back. */
    handleBack() {
      if (this.screens.back()) return true;
      if (this.ui.hidden) {
        this.ui.setHidden(false);
        return true;
      }
      if (this.inGame) {
        this.screens.menu();
        return true;
      }
      return false;
    }

    _bindInput() {
      const root = this.rootEl;
      let down = null;
      this._onDown = (e) => {
        down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
      };
      this._onUp = (e) => {
        const d = down;
        down = null;
        if (e.pointerType === 'mouse' && e.button !== 0) {
          if (e.button === 1 && this.inGame) this.ui.setHidden(!this.ui.hidden);
          return;
        }
        if (this.screens.isOpen()) return;
        if (e.target.closest && e.target.closest('button, a, input, select, textarea, label, .nv-html, .nv-nvl-page.nv-scrolling')) return;
        if (d) {
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (dx > 80 && Math.abs(dy) < 60 && Date.now() - d.t < 700) {
            this.rollback();
            return;
          }
          if (Math.abs(dx) > 14 || Math.abs(dy) > 14) return;
        }
        this.advanceInput();
      };
      this._onContext = (e) => {
        e.preventDefault();
        if (this.inGame || this.screens.isOpen()) this.handleBack();
      };
      let lastWheel = 0;
      this._onWheel = (e) => {
        if (this.screens.isOpen() || !this.inGame) return;
        if (e.target.closest && e.target.closest('.nv-nvl-page')) return;
        const now = Date.now();
        if (now - lastWheel < 250) return;
        lastWheel = now;
        if (e.deltaY < 0) this.rollback();
        else if (e.deltaY > 0) this.advanceInput();
      };
      root.addEventListener('pointerdown', this._onDown);
      root.addEventListener('pointerup', this._onUp);
      root.addEventListener('contextmenu', this._onContext);
      root.addEventListener('wheel', this._onWheel, { passive: true });

      this._onKey = (e) => {
        if (!this.acceptsKeys(e)) return;
        const k = e.key;
        if (k === 'Control' && !e.repeat) {
          if (this.inGame && !this.screens.isOpen()) this.setSkip(true, true);
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (k === 'Escape') {
          e.preventDefault();
          this.handleBack();
          return;
        }
        if (this.screens.isOpen()) return;
        const active = document.activeElement;
        const onButton = active && active !== document.body && root.contains(active) && /^(BUTTON|A)$/.test(active.tagName);
        if ((k === ' ' || k === 'Enter') && onButton) return;
        if (!this.inGame) return;
        if (this.ui.pending && /^[1-9]$/.test(k)) return;
        switch (k.length === 1 ? k.toLowerCase() : k) {
          case ' ':
          case 'Enter':
          case 'ArrowRight':
          case 'PageDown':
            e.preventDefault();
            this.advanceInput();
            break;
          case 'ArrowLeft':
          case 'PageUp':
            e.preventDefault();
            this.rollback();
            break;
          case 'a':
            this.setAuto(!this.auto);
            break;
          case 's':
            this.setSkip(!this.skipping);
            break;
          case 'h':
            this.ui.setHidden(!this.ui.hidden);
            break;
          case 'q':
            this.quickSave();
            break;
          case 'l':
            this.screens.history();
            break;
          case 'm':
            this.screens.menu();
            break;
          case 'f':
            if (this.canFullscreen()) this.toggleFullscreen(!document.fullscreenElement);
            break;
        }
      };
      this._onKeyUp = (e) => {
        if (e.key === 'Control' && this.skipHold) this.setSkip(false);
      };
      G.addEventListener('keydown', this._onKey);
      G.addEventListener('keyup', this._onKeyUp);
    }

    _bindHost() {
      // Android app hooks (see the exported app's MainActivity).
      G.novellaBack = () => {
        if (this.destroyed) return false;
        if (!this.handleBack() && this.canQuit()) this.screens.confirm(this.t('Quit the game?')).then((y) => y && this.quit());
        return true;
      };
      G.novellaPause = () => {
        this.autosaveIfPlaying();
        this.audio.pause('app');
        this.pauseGame('app');
      };
      G.novellaResume = () => {
        this.audio.resume('app');
        this.resumeGame('app');
      };
      this._onVis = () => {
        if (document.hidden) {
          this.audio.pause('hidden');
          this.autosaveIfPlaying();
          this.store.write('seen', [...this.seen]);
        } else this.audio.resume('hidden');
      };
      document.addEventListener('visibilitychange', this._onVis);
      this._onHide = () => this.autosaveIfPlaying();
      G.addEventListener('pagehide', this._onHide);
    }

    canQuit() {
      return !!((G.NovellaAndroid && typeof G.NovellaAndroid.exit === 'function') || this.opts.onQuit);
    }

    quit() {
      this.autosaveIfPlaying();
      this.store.write('seen', [...this.seen]);
      if (G.NovellaAndroid && typeof G.NovellaAndroid.exit === 'function') G.NovellaAndroid.exit();
      else if (this.opts.onQuit) this.opts.onQuit();
    }

    canFullscreen() {
      return !this.opts.noFullscreen && !G.NovellaAndroid && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
    }

    toggleFullscreen(on) {
      try {
        if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      } catch (e) {
        /* not allowed here */
      }
    }

    // ------------------------------------------------------------ errors

    warn(msg) {
      if (this.warned.has(msg)) return;
      this.warned.add(msg);
      console.warn('[Novella] ' + msg);
      this.emit('warning', { message: msg });
      if (this.dev && !this.warping) this.ui.notify(msg, { raw: true, kind: 'warn', time: 4000 });
    }

    async reportError(message, ins) {
      const f = ins && ins.f != null ? this.program.files[ins.f] : null;
      const where = f ? f.name + ', line ' + ins.line : '';
      console.error('[Novella] ' + (where ? where + ': ' : '') + message);
      this.emit('error', { message, file: f ? f.name : null, line: ins ? ins.line : null });
      if (this.dev && !this.destroyed) {
        this.setSkip(false);
        await this.screens.error(message, where);
      }
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      this.stop();
      clearTimeout(this._seenTimer);
      try {
        this.store.write('seen', [...this.seen]);
      } catch (e) {
        /* ignore */
      }
      G.removeEventListener('keydown', this._onKey);
      G.removeEventListener('keyup', this._onKeyUp);
      G.removeEventListener('pagehide', this._onHide);
      document.removeEventListener('visibilitychange', this._onVis);
      this.ui.destroy();
      this.audio.destroy();
      this.stage.destroy();
      this.rootEl.remove();
      if (G.novellaBack && !G.NovellaAndroid) {
        delete G.novellaBack;
        delete G.novellaPause;
        delete G.novellaResume;
      }
      this.emit('destroy');
    }
  }

  NV.Game = Game;
  NV.CANCEL = CANCEL;

  /** Starts a game. data defaults to window.NOVELLA_GAME. */
  NV.start = (data, opts = {}) => {
    const game = new Game(data || G.NOVELLA_GAME, opts);
    game.boot();
    return game;
  };
})(globalThis);

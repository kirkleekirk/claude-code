// The game's on-screen interface: the text box with its typewriter effect,
// book-style (NVL) pages, centered text, choices, tappable hotspots, text
// input, custom HTML screens, notifications, HUD buttons and the quick menu.
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;
  const { el, num } = U;

  const PUNCT_LONG = /[.!?…。！？]/;
  const PUNCT_SHORT = /[,;:、，]/;

  /** Text speed preference (1..100) -> characters per second. */
  function cpsFor(speed) {
    const s = U.clamp(num(speed, 40), 1, 100);
    return s >= 100 ? Infinity : 6 + s * 1.4;
  }

  // ------------------------------------------------------------ typewriter

  class TypeJob {
    constructor(ui, steps, opts) {
      this.ui = ui;
      this.game = ui.game;
      this.steps = steps;
      this.i = 0;
      this.baseCps = opts.cps;
      this.cps = opts.cps;
      this.blip = opts.blip || null;
      this.done = false;
      this.waitingClick = false;
      this.hurrying = false;
      this.nw = false;
      this.timer = 0;
      this.count = 0;
      this.chars = steps.filter((s) => s.k === 'ch').length;
      this.promise = new Promise((r) => (this._resolve = r));
    }

    instant() {
      return this.hurrying || this.cps === Infinity || this.game.fast();
    }

    run() {
      clearTimeout(this.timer);
      this.timer = 0;
      if (this.done) return;
      if (this.game.paused && !this.hurrying && !this.preview) {
        this.timer = setTimeout(() => this.run(), 120);
        return;
      }
      const st = this.steps;
      while (this.i < st.length) {
        const s = st[this.i];
        if (s.k === 'ch') {
          s.node.classList.remove('nv-hidden');
          this.i++;
          if (s.fast || this.instant()) continue;
          if (this.blip && this.count++ % 2 === 0) this.game.audio.blip(this.blip);
          let d = 1 / this.cps;
          if (this.ui.punctPause && s.pause) d += s.pause === 'long' ? 0.24 : 0.09;
          this.timer = setTimeout(() => this.run(), d * 1000);
          return;
        }
        if (s.k === 'img') {
          s.node.classList.remove('nv-hidden');
          this.i++;
          continue;
        }
        if (s.k === 'wait') {
          if (s.time == null) {
            if (this.game.skipping) {
              this.i++;
              continue;
            }
            this.waitingClick = true;
            this.ui.showCtc(true);
            this.game.emit('textwait');
            return;
          }
          this.i++;
          if (this.instant()) continue;
          this.timer = setTimeout(() => this.run(), s.time * 1000);
          return;
        }
        if (s.k === 'speed') this.cps = s.cps == null || !(s.cps > 0) ? this.baseCps : s.cps;
        else if (s.k === 'sfx') {
          if (!this.game.skipping) this.game.audio.play('sound', s.name, {}, []);
        } else if (s.k === 'nw') this.nw = true;
        else if (s.k === 'clear') for (const n of s.before) n.style.display = 'none';
        this.i++;
      }
      this.done = true;
      this.hurrying = false;
      this._resolve();
    }

    /** Shows the rest of the text now (up to the next {w}). */
    hurry() {
      if (this.done || this.waitingClick) return;
      this.hurrying = true;
      this.run();
      this.hurrying = false;
    }

    /** Continues after a {w} that waits for a tap. */
    resume() {
      if (!this.waitingClick) return;
      this.waitingClick = false;
      this.ui.showCtc(false);
      this.i++;
      this.run();
    }

    cancel() {
      clearTimeout(this.timer);
      this.done = true;
    }
  }

  // ------------------------------------------------------------ UI

  class UI {
    constructor(game, stage) {
      this.game = game;
      this.stage = stage;
      this.root = stage.ui;
      this.job = null;
      this.history = [];
      this.mode = 'adv';
      this.boxMode = 'auto';
      this.punctPause = game.data.settings.punctuationPause !== false;
      this.hudItems = [];
      this.pending = null; // open interactive element (choice, input…)

      this.side = el('div.nv-side', {}, [el('img', { alt: '' })]);
      this.nameEl = el('span.nv-name');
      this.namebox = el('div.nv-namebox', {}, [this.nameEl]);
      this.textEl = el('div.nv-text');
      this.ctc = el('div.nv-ctc');
      this.box = el('div.nv-textbox.nv-off', {}, [this.side, this.namebox, this.textEl, this.ctc]);
      this.nvl = el('div.nv-nvl.nv-off', {}, [el('div.nv-nvl-page')]);
      this.centered = el('div.nv-centered.nv-off', {}, [el('div.nv-centered-text')]);
      this.choices = el('div.nv-choices');
      this.hud = el('div.nv-hud');
      this.corners = {};
      for (const c of NV.CORNERS) {
        const d = el('div.nv-corner.nv-corner-' + c);
        this.corners[c] = d;
        this.hud.appendChild(d);
      }
      this.toasts = el('div.nv-toasts');
      this.quick = this._quickMenu();
      this.root.append(this.nvl, this.centered, this.box, this.choices, this.hud, this.quick, this.toasts);
    }

    _quickMenu() {
      const items = [
        ['back', 'Back'],
        ['history', 'History'],
        ['auto', 'Auto'],
        ['skip', 'Skip'],
        ['save', 'Save'],
        ['load', 'Load'],
        ['prefs', 'Settings'],
        ['menu', 'Menu'],
      ];
      const bar = el('div.nv-quick.nv-off');
      for (const [act, label] of items) {
        bar.appendChild(
          el('button.nv-quick-btn', {
            type: 'button',
            dataset: { act },
            text: this.game.t(label),
            onclick: (e) => {
              e.stopPropagation();
              this.game.quickAction(act);
            },
          })
        );
      }
      return bar;
    }

    setQuickState(auto, skip) {
      const a = this.quick.querySelector('[data-act="auto"]');
      const s = this.quick.querySelector('[data-act="skip"]');
      if (a) a.classList.toggle('nv-on', !!auto);
      if (s) s.classList.toggle('nv-on', !!skip);
    }

    // ------------------------------------------------------------ rich text

    styleSpan(style) {
      const span = el('span');
      if (!style) return span;
      if (style.b) span.style.fontWeight = '700';
      if (style.i) span.style.fontStyle = 'italic';
      const deco = [];
      if (style.u) deco.push('underline');
      if (style.s) deco.push('line-through');
      if (deco.length) span.style.textDecoration = deco.join(' ');
      if (style.color) span.style.color = style.color;
      if (style.size) {
        const v = String(style.size).trim();
        if (/^[+-]\d*\.?\d+$/.test(v)) span.style.fontSize = 'calc(1em + ' + parseFloat(v) + 'px)';
        else if (/^\*\d*\.?\d+$/.test(v)) span.style.fontSize = parseFloat(v.slice(1)) + 'em';
        else if (/^\d*\.?\d+$/.test(v)) span.style.fontSize = v + 'px';
        else span.style.fontSize = v;
      }
      if (style.font) span.style.fontFamily = this.game.assets.fontFamily(style.font);
      if (style.alpha != null) span.style.opacity = String(U.clamp(NV.stageHelpers.pct(style.alpha), 0, 1));
      for (const fx of style.fx || []) span.classList.add('nv-fx-' + fx);
      for (const c of style.custom || []) {
        const fn = NV.textTags[c.name];
        if (fn) {
          try {
            fn(span, c.value, this.game);
          } catch (e) {
            this.game.warn('Text tag {' + c.name + '} failed: ' + e.message);
          }
        }
      }
      return span;
    }

    /**
     * Appends tokens to target. With hidden=true every character starts
     * invisible and the returned steps reveal them over time.
     */
    build(target, tokens, hidden) {
      const steps = [];
      const revealed = [];
      let idx = target.querySelectorAll('.nv-ch').length;
      for (const tk of tokens) {
        if (tk.type === 'text') {
          const span = this.styleSpan(tk.style);
          const fx = tk.style && tk.style.fx && tk.style.fx.length;
          const parts = tk.text.split(/(\s+)/);
          for (const part of parts) {
            if (!part) continue;
            if (/^\s+$/.test(part)) {
              span.appendChild(document.createTextNode(part));
              continue;
            }
            const word = el('span.nv-word');
            const chars = Array.from(part);
            chars.forEach((c, ci) => {
              const ch = el('span.nv-ch', { text: c });
              if (fx) ch.style.setProperty('--i', String(idx));
              idx++;
              if (hidden) {
                ch.classList.add('nv-hidden');
                const last = ci === chars.length - 1;
                const pause = last && PUNCT_LONG.test(c) ? 'long' : last && PUNCT_SHORT.test(c) ? 'short' : null;
                steps.push({ k: 'ch', node: ch, c, pause });
              }
              word.appendChild(ch);
            });
            span.appendChild(word);
          }
          target.appendChild(span);
          revealed.push(span);
        } else if (tk.type === 'br') {
          const br = el('br');
          target.appendChild(br);
          revealed.push(br);
        } else if (tk.type === 'image') {
          const a = this.game.assets.image(tk.name);
          const img = el('img.nv-inline-img', { alt: tk.name, src: a ? a.url : '' });
          if (!a) img.classList.add('nv-missing-inline');
          if (hidden) {
            img.classList.add('nv-hidden');
            steps.push({ k: 'img', node: img });
          }
          target.appendChild(img);
          revealed.push(img);
        } else if (!hidden) {
          continue;
        } else if (tk.type === 'wait') steps.push({ k: 'wait', time: tk.time });
        else if (tk.type === 'speed') steps.push({ k: 'speed', cps: tk.cps });
        else if (tk.type === 'sfx') steps.push({ k: 'sfx', name: tk.name });
        else if (tk.type === 'nw') steps.push({ k: 'nw' });
        else if (tk.type === 'fast') steps.push({ k: 'fast' });
        else if (tk.type === 'clear') steps.push({ k: 'clear', before: revealed.slice() });
      }
      // {fast}: everything before the last {fast} appears at once.
      let lastFast = -1;
      steps.forEach((s, i) => {
        if (s.k === 'fast') lastFast = i;
      });
      for (let i = 0; i < lastFast; i++) if (steps[i].k === 'ch') steps[i].fast = true;
      return steps;
    }

    /** Renders markup text (already interpolated or not) fully visible. */
    renderRich(target, text, opts = {}) {
      target.textContent = '';
      const t = opts.raw ? String(text == null ? '' : text) : this.game.interpolate(text);
      this.build(target, NV.Markup.parse(t), false);
      return target;
    }

    // ------------------------------------------------------------ text box

    setTextboxMode(m) {
      if (m === 'hide') {
        this.boxMode = 'auto';
        this.hideBox();
      } else {
        this.boxMode = m === 'show' ? 'show' : 'auto';
        if (this.boxMode === 'show' && this.mode === 'adv') this.showBox();
      }
    }

    showBox() {
      this.box.classList.remove('nv-off');
      this.quick.classList.remove('nv-off');
    }

    hideBox() {
      this.box.classList.add('nv-off');
      if (this.mode !== 'nvl') this.quick.classList.add('nv-off');
    }

    /** Called when the scene changes: clears the old line. */
    sceneChanged() {
      this.textEl.textContent = '';
      this.nameEl.textContent = '';
      this.namebox.classList.add('nv-off');
      this.side.classList.remove('nv-on');
      this.box.classList.remove('nv-has-side');
      this.showCtc(false);
      if (this.boxMode === 'auto') this.hideBox();
    }

    setMode(mode) {
      this.mode = mode === 'nvl' ? 'nvl' : 'adv';
      if (this.mode === 'nvl') {
        this.box.classList.add('nv-off');
        this.nvl.classList.remove('nv-off');
        this.quick.classList.remove('nv-off');
      } else {
        this.nvl.classList.add('nv-off');
        if (this.boxMode === 'show') this.showBox();
      }
    }

    clearNvl() {
      this.nvl.firstChild.textContent = '';
    }

    showCtc(on) {
      const target = this.mode === 'nvl' ? this.nvl : this.box;
      this.ctc.classList.toggle('nv-on', !!on);
      if (on && this.ctc.parentNode !== target) target.appendChild(this.ctc);
    }

    stopTyping() {
      if (this.job) this.job.cancel();
      this.job = null;
      this.showCtc(false);
    }

    /**
     * Shows a line. line: { who: {name,color,textColor,side,blip}|null,
     * text (interpolated markup), kind: 'say'|'extend'|'centered' }
     * Returns the TypeJob (await job.promise for "fully shown").
     */
    say(line) {
      this.stopTyping();
      const tokens = NV.Markup.parse(line.text);
      const who = line.who;
      let target;
      this.centered.classList.add('nv-off');
      if (line.kind === 'centered') {
        target = this.centered.firstChild;
        target.textContent = '';
        this.centered.classList.remove('nv-off');
        this.box.classList.add('nv-off');
        this.quick.classList.add('nv-off');
      } else if (this.mode === 'nvl') {
        const page = this.nvl.firstChild;
        let entry = page.lastElementChild;
        if (line.kind !== 'extend' || !entry) {
          entry = el('div.nv-nvl-line');
          if (who && who.name) {
            const n = el('span.nv-nvl-name');
            this.renderRich(n, who.name, { raw: true });
            if (who.color) n.style.color = who.color;
            entry.appendChild(n);
          }
          entry.appendChild(el('span.nv-nvl-text'));
          page.appendChild(entry);
        }
        target = entry.lastElementChild;
        if (who && who.textColor) target.style.color = who.textColor;
        this.nvl.classList.remove('nv-off');
        this.quick.classList.remove('nv-off');
        // Keep the newest line visible.
        requestAnimationFrame(() => (page.scrollTop = page.scrollHeight));
      } else {
        target = this.textEl;
        if (line.kind !== 'extend') {
          target.textContent = '';
          if (who && who.name) {
            this.renderRich(this.nameEl, who.name, { raw: true });
            this.nameEl.style.color = who.color || '';
            this.namebox.style.setProperty('--nv-who', who.color || 'var(--nv-accent)');
            this.namebox.classList.remove('nv-off');
          } else {
            this.nameEl.textContent = '';
            this.namebox.classList.add('nv-off');
          }
          const img = this.side.firstChild;
          if (who && who.side) {
            if (img.getAttribute('src') !== who.side) img.src = who.side;
            this.side.classList.add('nv-on');
            this.box.classList.add('nv-has-side');
          } else {
            this.side.classList.remove('nv-on');
            this.box.classList.remove('nv-has-side');
          }
          target.style.color = who && who.textColor ? who.textColor : '';
          this.box.classList.toggle('nv-narration', !who);
        }
        this.showBox();
      }
      const steps = this.build(target, tokens, !line.instant);
      const cps = cpsFor(this.game.prefs.textSpeed);
      const job = new TypeJob(this, steps, { cps, blip: who && who.blip });
      this.job = job;
      this.showCtc(false);
      job.run();
      return job;
    }

    /** Types sample text (Settings → Text speed). */
    previewTyping(steps) {
      const job = new TypeJob(this, steps, { cps: cpsFor(this.game.prefs.textSpeed) });
      job.preview = true;
      job.run();
      return job;
    }

    /** After a centered line: back to the normal box. */
    endCentered() {
      this.centered.classList.add('nv-off');
    }

    addHistory(entry) {
      this.history.push(entry);
      if (this.history.length > 300) this.history.splice(0, this.history.length - 300);
    }

    // ------------------------------------------------------------ choices

    _clearPending() {
      if (this.pending) {
        const p = this.pending;
        this.pending = null;
        try {
          p.close();
        } catch (e) {
          /* ignore */
        }
      }
    }

    /** Removes any open choice, hotspot, input or HTML screen. */
    clearInteractive() {
      this._clearPending();
      this.choices.textContent = '';
      this.choices.classList.remove('nv-on');
      this.stage.hotspotEl.textContent = '';
      this.stage.overlay.textContent = '';
    }

    _timer(host, sec, onDone) {
      if (!(sec > 0)) return () => {};
      const bar = el('div.nv-timer', {}, [el('div.nv-timer-fill')]);
      host.appendChild(bar);
      const fill = bar.firstChild;
      const t0 = Date.now();
      let paused = 0;
      let pausedAt = 0;
      const id = setInterval(() => {
        if (this.game.paused) {
          if (!pausedAt) pausedAt = Date.now();
          return;
        }
        if (pausedAt) {
          paused += Date.now() - pausedAt;
          pausedAt = 0;
        }
        const k = U.clamp((Date.now() - t0 - paused) / (sec * 1000), 0, 1);
        fill.style.transform = 'scaleX(' + (1 - k).toFixed(4) + ')';
        if (k >= 1) {
          clearInterval(id);
          onDone();
        }
      }, 50);
      return () => clearInterval(id);
    }

    /**
     * options: [{ text (interpolated markup), index }]. Resolves { index } or { timeout: true }.
     */
    choice(opts) {
      this.clearInteractive();
      return new Promise((resolve) => {
        const wrap = this.choices;
        wrap.textContent = '';
        let stopTimer = () => {};
        const finish = (r) => {
          if (this.pending !== handle) return;
          this.pending = null;
          stopTimer();
          wrap.classList.remove('nv-on');
          wrap.textContent = '';
          G.removeEventListener('keydown', onKey, true);
          resolve(r);
        };
        const handle = { close: () => finish(null) };
        const list = el('div.nv-choice-list');
        opts.options.forEach((o, i) => {
          const b = el('button.nv-choice', { type: 'button', dataset: { n: String(i + 1) } });
          this.renderRich(b, o.text, { raw: true });
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            this.game.audio.blip('soft');
            finish({ index: o.index });
          });
          list.appendChild(b);
        });
        wrap.appendChild(list);
        if (opts.timer) stopTimer = this._timer(list, opts.timer, () => finish({ timeout: true }));
        const onKey = (e) => {
          if (!this.game.acceptsKeys(e) || this.game.screens.isOpen()) return;
          const n = parseInt(e.key, 10);
          if (n >= 1 && n <= opts.options.length) {
            e.preventDefault();
            finish({ index: opts.options[n - 1].index });
          }
        };
        G.addEventListener('keydown', onKey, true);
        this.pending = handle;
        wrap.classList.add('nv-on');
        const first = list.querySelector('button');
        if (first && !U.isTouch() && this.game.ownsFocus()) first.focus({ preventScroll: true });
      });
    }

    /**
     * Hotspots. options: [{ index, text, area?, on?, image?, pos?, props }]
     * Resolves { index } or { timeout: true }.
     */
    hotspots(opts) {
      this.clearInteractive();
      return new Promise((resolve) => {
        const layer = this.stage.hotspotEl;
        const W = this.stage.W;
        const H = this.stage.H;
        let stopTimer = () => {};
        const finish = (r) => {
          if (this.pending !== handle) return;
          this.pending = null;
          stopTimer();
          layer.textContent = '';
          layer.classList.remove('nv-on', 'nv-glow');
          resolve(r);
        };
        const handle = { close: () => finish(null) };
        const glow = opts.flags.includes('highlight') || opts.flags.includes('glow');
        layer.classList.toggle('nv-glow', glow);
        for (const o of opts.options) {
          let node;
          if (o.area) {
            const [x, y, w, h] = o.area;
            node = el('button.nv-hotspot', { type: 'button' });
            Object.assign(node.style, {
              left: U.toPx(x, W, 0) + 'px',
              top: U.toPx(y, H, 0) + 'px',
              width: U.toPx(w, W, 10) + 'px',
              height: U.toPx(h, H, 10) + 'px',
            });
          } else if (o.on) {
            const box = this.stage.spriteBox(o.on);
            if (!box) continue;
            node = el('button.nv-hotspot.nv-hotspot-sprite', { type: 'button' });
            Object.assign(node.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
          } else if (o.image) {
            const a = this.game.assets.visual(o.image);
            node = el('button.nv-hotspot.nv-hotspot-item', { type: 'button' });
            const img = el('img', { alt: '', draggable: 'false', src: a ? a.url : NV.stageHelpers.placeholderSvg(o.text, '#ffd65c') });
            const zoom = num(o.props && (o.props.zoom || o.props.scale), 1);
            const iw = (a && a.w ? a.w : 200) * zoom;
            const ih = (a && a.h ? a.h : 200) * zoom;
            img.style.width = iw + 'px';
            img.style.height = ih + 'px';
            node.appendChild(img);
            const pos = o.pos || ['50%', '50%'];
            const cx = NV.stageHelpers.xOf(pos[0], W, 50);
            const cy = U.toPx(pos[1] == null ? '50%' : pos[1], H, 50);
            Object.assign(node.style, { left: cx - iw / 2 + 'px', top: cy - ih / 2 + 'px', width: iw + 'px', height: ih + 'px' });
          }
          if (!node) continue;
          node.setAttribute('aria-label', NV.Markup.plain(o.text));
          const label = el('span.nv-hotspot-label');
          this.renderRich(label, o.text, { raw: true });
          node.appendChild(label);
          node.addEventListener('click', (e) => {
            e.stopPropagation();
            finish({ index: o.index });
          });
          layer.appendChild(node);
        }
        if (opts.timer) stopTimer = this._timer(layer, opts.timer, () => finish({ timeout: true }));
        layer.classList.add('nv-on');
        this.pending = handle;
      });
    }

    /** Asks the player to type something. Resolves with the text. */
    input(opts) {
      this.clearInteractive();
      return new Promise((resolve) => {
        const field = el('input.nv-input-field', {
          type: opts.number ? 'number' : 'text',
          value: opts.value == null ? '' : String(opts.value),
          maxlength: String(opts.maxLength || 40),
          placeholder: opts.placeholder || '',
          autocomplete: 'off',
          spellcheck: 'false',
          enterkeyhint: 'done',
        });
        const ok = el('button.nv-btn.nv-primary', { type: 'button', text: this.game.t('OK') });
        const prompt = el('div.nv-input-prompt');
        this.renderRich(prompt, opts.prompt || '', { raw: true });
        const form = el('form.nv-panel.nv-input', {}, [prompt, field, el('div.nv-row', {}, [ok])]);
        const wrap = el('div.nv-modal', {}, [form]);
        const finish = (val) => {
          if (this.pending !== handle) return;
          this.pending = null;
          wrap.remove();
          resolve(val);
        };
        const handle = { close: () => finish(null) };
        const submit = (e) => {
          if (e) e.preventDefault();
          let v = field.value.trim();
          if (!v) v = opts.value == null ? '' : String(opts.value);
          finish(v);
        };
        form.addEventListener('submit', submit);
        ok.addEventListener('click', submit);
        for (const n of [wrap, form]) n.addEventListener('pointerup', (e) => e.stopPropagation());
        this.stage.overlay.appendChild(wrap);
        this.pending = handle;
        setTimeout(() => {
          try {
            field.focus({ preventScroll: true });
            field.select();
          } catch (e) {
            /* ignore */
          }
        }, 60);
      });
    }

    /**
     * A custom HTML screen. Buttons with data-result="…" finish it (the value
     * goes into the variable "result"), data-jump="label" jumps, and inputs
     * with data-var="name" save what the player typed. Scripts get a
     * `novella` object: get, set, done, jump, asset, play.
     */
    html(markup) {
      this.clearInteractive();
      return new Promise((resolve) => {
        const host = el('div.nv-html');
        const shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
        const game = this.game;
        let finished = false;
        const collect = () => {
          for (const inp of shadow.querySelectorAll('[data-var]')) {
            const name = inp.getAttribute('data-var').trim();
            if (!name) continue;
            let v = inp.type === 'checkbox' ? inp.checked : inp.value;
            if ((inp.type === 'number' || inp.type === 'range') && v !== '') v = Number(v);
            game.setVar(name, v);
          }
        };
        const finish = (r) => {
          if (finished) return;
          finished = true;
          if (this.pending === handle) this.pending = null;
          host.remove();
          resolve(r || {});
        };
        const handle = { close: () => finish(null) };
        const api = {
          get: (name) => game.getVar(name),
          set: (name, value) => game.setVar(name, value),
          done: (result) => {
            collect();
            finish({ result: result === undefined ? null : result });
          },
          jump: (label) => {
            collect();
            finish({ jump: label });
          },
          asset: (name) => {
            const a = game.assets.get(name);
            return a ? a.url : '';
          },
          play: (name) => game.audio.play('sound', name, {}, []),
          root: shadow,
        };
        const base = el('style', {
          text:
            ':host{all:initial;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--nv-font);color:#fff;font-size:34px;line-height:1.4}' +
            '*{box-sizing:border-box}' +
            '.card{background:rgba(18,16,30,.88);border:2px solid rgba(255,255,255,.14);border-radius:28px;padding:44px 52px;box-shadow:0 20px 60px rgba(0,0,0,.5);max-width:80%;text-align:center}' +
            'h1,h2,h3{margin:0 0 .5em;font-family:var(--nv-title-font)}' +
            'button{font:inherit;font-size:30px;color:#fff;background:var(--nv-accent);border:0;border-radius:18px;padding:16px 34px;margin:10px;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.25)}' +
            'button:hover{filter:brightness(1.1)}button:active{transform:translateY(3px);box-shadow:0 3px 0 rgba(0,0,0,.25)}' +
            'input,select,textarea{font:inherit;font-size:30px;padding:12px 18px;border-radius:14px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff}' +
            '.row{display:flex;gap:16px;justify-content:center;flex-wrap:wrap}',
        });
        const box = el('div.nv-html-root');
        box.innerHTML = markup;
        for (const node of box.querySelectorAll('[src],[href],[poster]')) {
          for (const attr of ['src', 'href', 'poster']) {
            const v = node.getAttribute(attr);
            if (v && /^asset:/i.test(v)) {
              const a = game.assets.get(v.slice(6));
              node.setAttribute(attr, a ? a.url : '');
            }
          }
        }
        const scripts = [...box.querySelectorAll('script')];
        for (const s of scripts) s.remove();
        shadow.appendChild(base);
        shadow.appendChild(box);
        shadow.addEventListener('click', (e) => {
          e.stopPropagation();
          const t = e.target.closest ? e.target.closest('[data-result],[data-jump],[data-close],[data-set]') : null;
          if (!t) return;
          if (t.hasAttribute('data-set')) {
            const m = /^\s*([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*(.*)$/u.exec(t.getAttribute('data-set'));
            if (m) {
              let v = m[2].trim();
              if (/^-?\d*\.?\d+$/.test(v)) v = Number(v);
              else if (v === 'true' || v === 'false') v = v === 'true';
              game.setVar(m[1], v);
            }
          }
          if (t.hasAttribute('data-jump')) api.jump(t.getAttribute('data-jump').trim());
          else if (t.hasAttribute('data-result')) api.done(t.getAttribute('data-result'));
          else if (t.hasAttribute('data-close')) api.done(null);
        });
        host.addEventListener('pointerup', (e) => e.stopPropagation());
        this.stage.overlay.appendChild(host);
        this.pending = handle;
        for (const s of scripts) {
          try {
            new Function('novella', 'root', s.textContent)(api, shadow);
          } catch (e) {
            game.reportError('Script in the HTML screen failed: ' + e.message);
          }
        }
      });
    }

    // ------------------------------------------------------------ notifications & HUD

    notify(text, opts = {}) {
      const t = el('div.nv-toast' + (opts.kind ? '.nv-toast-' + opts.kind : ''));
      this.renderRich(t, text, { raw: !!opts.raw });
      this.toasts.appendChild(t);
      requestAnimationFrame(() => t.classList.add('nv-in'));
      setTimeout(() => {
        t.classList.remove('nv-in');
        setTimeout(() => t.remove(), 400);
      }, opts.time || 2600);
    }

    setHud(items) {
      this.hudItems = items.map((x) => Object.assign({}, x));
      for (const c of Object.values(this.corners)) c.textContent = '';
      for (const item of this.hudItems) {
        const corner = this.corners[item.corner] || this.corners.topright;
        const b = el('button.nv-hud-btn', { type: 'button' });
        if (item.icon) {
          const a = this.game.assets.image(item.icon);
          if (a) b.appendChild(el('img', { alt: '', src: a.url }));
        }
        if (item.text) {
          const s = el('span');
          this.renderRich(s, item.text);
          b.appendChild(s);
        }
        b.setAttribute('aria-label', NV.Markup.plain(this.game.interpolate(item.text || item.icon || '')));
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          this.game.hudCall(item.target);
        });
        b.addEventListener('pointerup', (e) => e.stopPropagation());
        corner.appendChild(b);
      }
    }

    setHidden(h) {
      this.game.rootEl.classList.toggle('nv-ui-hidden', !!h);
      this.hidden = !!h;
    }

    destroy() {
      this.stopTyping();
      this.clearInteractive();
    }
  }

  NV.UI = UI;
  NV.cpsFor = cpsFor;
})(globalThis);

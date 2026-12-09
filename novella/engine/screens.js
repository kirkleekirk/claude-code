// Menus: title screen, content warning, game menu, save/load, settings,
// history, extras (gallery + achievements), about, confirm dialogs and the
// end card. Screens stack on top of the game; Back/Escape closes the top one.
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;
  const { el } = U;

  const PAGES = ['auto', 'quick', '1', '2', '3', '4', '5', '6', '7', '8'];
  const PER_PAGE = 6;

  function fmtDate(t) {
    try {
      return new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return new Date(t).toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  class Screens {
    constructor(game, stage) {
      this.game = game;
      this.stage = stage;
      this.host = stage.screensEl;
      this.stack = [];
      this.savePage = null;
    }

    isOpen() {
      return this.stack.length > 0;
    }

    top() {
      return this.stack[this.stack.length - 1] || null;
    }

    has(name) {
      return this.stack.some((s) => s.name === name);
    }

    _push(name, node, opts = {}) {
      const entry = { name, el: node, onClose: opts.onClose || null, modal: !!opts.modal, returnFocus: document.activeElement };
      // A page opened from another page (Menu -> Save) replaces it visually; a
      // dialog stacks on top without a second blur (two stacked backdrop
      // filters render ghost copies in Chromium).
      const below = this.top();
      if (below && below.name === 'title') below.el.classList.add('nv-under');
      else if (below) {
        if (opts.modal) node.classList.add('nv-stacked');
        else below.el.classList.add('nv-covered');
      }
      node.addEventListener('pointerup', (e) => e.stopPropagation());
      node.addEventListener('click', (e) => e.stopPropagation());
      this.stack.push(entry);
      this.host.appendChild(node);
      this.host.classList.add('nv-on');
      this.stage.el.classList.add('nv-menu-open');
      requestAnimationFrame(() => node.classList.add('nv-in'));
      this.game.pauseGame('screen');
      const focusable = node.querySelector('[autofocus], button, [tabindex]');
      if (focusable && !U.isTouch() && this.game.ownsFocus()) focusable.focus({ preventScroll: true });
      return entry;
    }

    close(entry) {
      const e = entry || this.top();
      if (!e) return;
      const i = this.stack.indexOf(e);
      if (i < 0) return;
      this.stack.splice(i, 1);
      e.el.remove();
      const t = this.top();
      if (t) t.el.classList.remove('nv-covered', 'nv-under');
      const back = e.returnFocus;
      if (t && back && back.isConnected && t.el.contains(back)) back.focus({ preventScroll: true });
      if (!this.stack.length) {
        this.host.classList.remove('nv-on');
        this.stage.el.classList.remove('nv-menu-open');
        this.game.resumeGame('screen');
      }
      if (e.onClose) e.onClose();
    }

    closeAll() {
      while (this.stack.length) this.close();
    }

    /** Android back button / Escape. Returns true if something was closed. */
    back() {
      const t = this.top();
      if (!t) return false;
      if (t.name === 'title') {
        if (this.game.canQuit()) this.confirm(this.game.t('Quit the game?')).then((yes) => yes && this.game.quit());
        return true;
      }
      if (t.name === 'warning' || t.name === 'end') return true;
      this.close(t);
      return true;
    }

    _screen(cls, title, children, opts = {}) {
      const head = el('div.nv-screen-head', {}, [
        el('h2.nv-screen-title', { text: title }),
        opts.noClose
          ? null
          : el('button.nv-btn.nv-close', {
              type: 'button',
              'aria-label': this.game.t('Close'),
              text: '✕',
              onclick: () => this.close(),
            }),
      ]);
      return el('div.nv-screen.' + cls, { role: 'dialog', 'aria-label': title }, [el('div.nv-screen-panel', {}, [head, el('div.nv-screen-body', {}, children)])]);
    }

    _btn(label, fn, cls = '') {
      return el('button.nv-btn' + (cls ? '.' + cls : ''), { type: 'button', text: label, onclick: fn });
    }

    // ------------------------------------------------------------ dialogs

    confirm(message, yes = 'Yes', no = 'No') {
      return new Promise((resolve) => {
        let entry;
        const done = (v) => {
          resolve(v); // before close(): its onClose answers "no" for Escape/back
          this.close(entry);
        };
        const node = el('div.nv-screen.nv-confirm', { role: 'alertdialog' }, [
          el('div.nv-panel.nv-confirm-panel', {}, [
            el('p.nv-confirm-text', { text: message }),
            el('div.nv-row', {}, [this._btn(this.game.t(no), () => done(false)), this._btn(this.game.t(yes), () => done(true), 'nv-primary')]),
          ]),
        ]);
        entry = this._push('confirm', node, { modal: true, onClose: () => resolve(false) });
      });
    }

    // ------------------------------------------------------------ title

    title() {
      const g = this.game;
      const s = g.data.settings;
      const ts = s.title || {};
      this.closeAll();
      const node = el('div.nv-screen.nv-title-screen.nv-layout-' + (ts.layout || 'left'));
      const bg = el('div.nv-title-bg');
      const a = ts.background ? g.assets.visual(ts.background) : null;
      if (a) bg.appendChild(this.stage._media(a, {}));
      else bg.style.background = 'radial-gradient(120% 90% at 20% 10%, color-mix(in srgb, var(--nv-accent) 45%, #1a1530), #0d0b16 70%)';
      node.appendChild(bg);
      node.appendChild(el('div.nv-title-shade'));
      const logo = ts.logo ? g.assets.image(ts.logo) : null;
      const head = el('div.nv-title-head', {}, [
        logo ? el('img.nv-title-logo', { src: logo.url, alt: g.data.title || '' }) : el('h1.nv-title-name', { text: g.data.title || 'Untitled' }),
        ts.subtitle ? el('p.nv-title-sub', { text: ts.subtitle }) : null,
      ]);
      const menu = el('div.nv-title-menu');
      const latest = g.store.latestSave();
      menu.appendChild(this._btn(g.t('Start'), () => g.newGame(), 'nv-primary'));
      if (latest) menu.appendChild(this._btn(g.t('Continue'), () => g.loadFrom(latest.slot)));
      if (latest) menu.appendChild(this._btn(g.t('Load'), () => this.saves('load')));
      if (this._hasExtras()) menu.appendChild(this._btn(g.t('Extras'), () => this.extras()));
      menu.appendChild(this._btn(g.t('Settings'), () => this.prefs()));
      menu.appendChild(this._btn(g.t('About'), () => this.about()));
      if (g.canQuit()) menu.appendChild(this._btn(g.t('Quit'), () => g.quit()));
      node.appendChild(el('div.nv-title-content', {}, [head, menu]));
      if (this.stage.W > this.stage.H) node.appendChild(el('div.nv-rotate-hint', { text: g.t('Turn your phone sideways for a bigger picture') }));
      const entry = this._push('title', node);
      if (ts.music) g.audio.play('music', ts.music, { fade: 1 }, []);
      g.emit('title');
      return entry;
    }

    /** Shown before the title when Settings → Content warning is on. */
    warning(onOk) {
      const g = this.game;
      const w = g.data.settings.warning || {};
      const text = w.text || g.t('This game contains content that may not be suitable for everyone.');
      let entry;
      const body = el('div.nv-warning-text');
      g.ui.renderRich(body, text, { raw: true });
      const node = el('div.nv-screen.nv-warning', { role: 'alertdialog' }, [
        el('div.nv-panel.nv-warning-panel', {}, [
          el('h2', { text: w.title || g.t('Content warning') }),
          body,
          el('div.nv-row', {}, [
            g.canQuit() ? this._btn(g.t(w.leave || 'Leave'), () => g.quit()) : null,
            this._btn(g.t(w.accept || 'Continue'), () => {
              this.close(entry);
              onOk();
            }, 'nv-primary'),
          ]),
        ]),
      ]);
      entry = this._push('warning', node);
    }

    // ------------------------------------------------------------ game menu

    menu() {
      const g = this.game;
      if (this.has('menu')) return;
      const items = [
        this._btn(g.t('Resume'), () => this.close(), 'nv-primary'),
        this._btn(g.t('Save'), () => this.saves('save')),
        this._btn(g.t('Load'), () => this.saves('load')),
        this._btn(g.t('History'), () => this.history()),
        this._btn(g.t('Settings'), () => this.prefs()),
        this._btn(g.t('Main menu'), () =>
          this.confirm(g.t('Return to the main menu? Anything you have not saved will be lost.')).then((y) => y && g.toTitle())
        ),
      ];
      if (g.canQuit()) items.push(this._btn(g.t('Quit'), () => this.confirm(g.t('Quit the game?')).then((y) => y && g.quit())));
      const node = this._screen('nv-menu', g.t('Menu'), [el('div.nv-menu-list', {}, items)]);
      this._push('menu', node);
    }

    // ------------------------------------------------------------ save / load

    _slotsFor(page) {
      if (page === 'auto') return ['auto1', 'auto2', 'auto3'];
      if (page === 'quick') return ['quick'];
      const p = parseInt(page, 10) || 1;
      const out = [];
      for (let i = 1; i <= PER_PAGE; i++) out.push(String((p - 1) * PER_PAGE + i));
      return out;
    }

    saves(mode) {
      const g = this.game;
      const saving = mode === 'save';
      if (saving && !g.canSave()) {
        g.ui.notify(g.t('You can save once the story has started.'));
        return;
      }
      let page = this.savePage || (saving ? '1' : (g.store.latestSave() || {}).slot ? this._pageOf(g.store.latestSave().slot) : '1');
      if (saving && (page === 'auto' || page === 'quick')) page = '1';
      const tabs = el('div.nv-tabs', { role: 'tablist' });
      const grid = el('div.nv-slots');
      const render = () => {
        this.savePage = page;
        tabs.textContent = '';
        for (const p of PAGES) {
          if (saving && p === 'auto') continue;
          const label = p === 'auto' ? g.t('Auto') : p === 'quick' ? g.t('Quick') : p;
          const b = this._btn(label, () => {
            page = p;
            render();
          }, 'nv-tab');
          b.setAttribute('role', 'tab');
          b.setAttribute('aria-selected', String(p === page));
          if (p === page) b.classList.add('nv-on');
          tabs.appendChild(b);
        }
        grid.textContent = '';
        const idx = g.store.index();
        for (const slot of this._slotsFor(page)) grid.appendChild(this._slotCard(slot, idx[slot], saving, render));
      };
      render();
      const node = this._screen('nv-saves', saving ? g.t('Save') : g.t('Load'), [tabs, grid]);
      this._push(mode, node);
    }

    _pageOf(slot) {
      if (/^auto/.test(slot)) return 'auto';
      if (slot === 'quick') return 'quick';
      return String(Math.ceil((parseInt(slot, 10) || 1) / PER_PAGE));
    }

    _slotCard(slot, meta, saving, rerender) {
      const g = this.game;
      const name = /^auto/.test(slot) ? g.t('Auto save') : slot === 'quick' ? g.t('Quick save') : g.t('Slot') + ' ' + slot;
      const card = el('button.nv-slot', { type: 'button', 'aria-label': name });
      const pic = el('div.nv-slot-pic');
      if (meta) {
        try {
          pic.appendChild(this.stage.miniature(meta.stage, 300));
        } catch (e) {
          /* keep the empty picture */
        }
      } else pic.appendChild(el('div.nv-slot-empty', { text: g.t('Empty') }));
      card.appendChild(pic);
      const info = el('div.nv-slot-info', {}, [el('div.nv-slot-name', { text: name }), meta ? el('div.nv-slot-date', { text: fmtDate(meta.time) }) : null]);
      if (meta && meta.text) info.appendChild(el('div.nv-slot-text', { text: (meta.speaker ? meta.speaker + ': ' : '') + meta.text }));
      card.appendChild(info);
      if (meta && !/^auto/.test(slot)) {
        const del = el('span.nv-slot-del', { role: 'button', tabindex: '0', 'aria-label': g.t('Delete'), text: '✕' });
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          this.confirm(g.t('Delete this save?')).then((y) => {
            if (!y) return;
            g.store.deleteSave(slot);
            rerender();
          });
        });
        card.appendChild(del);
      }
      card.addEventListener('click', () => {
        if (saving) {
          const go = () => {
            if (g.saveTo(slot)) {
              g.ui.notify(g.t('Saved'));
              rerender();
            }
          };
          if (meta) this.confirm(g.t('Save over this slot?')).then((y) => y && go());
          else go();
        } else if (meta) {
          const go = () => g.loadFrom(slot);
          if (g.inGame && !this.has('title')) this.confirm(g.t('Load this save? Anything you have not saved will be lost.')).then((y) => y && go());
          else go();
        }
      });
      if (!saving && !meta) card.disabled = true;
      return card;
    }

    // ------------------------------------------------------------ settings

    prefs() {
      const g = this.game;
      const p = g.prefs;
      const rows = [];
      const slider = (label, key, min, max, step, fmt, onInput) => {
        const val = el('span.nv-pref-val', { text: fmt(p[key]) });
        const input = el('input.nv-range', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(p[key]), 'aria-label': label });
        input.addEventListener('input', () => {
          g.setPref(key, Number(input.value));
          val.textContent = fmt(Number(input.value));
          if (onInput) onInput();
        });
        rows.push(el('label.nv-pref', {}, [el('span.nv-pref-label', { text: label }), input, val]));
      };
      const toggle = (label, key, hint) => {
        const input = el('input.nv-switch', { type: 'checkbox', 'aria-label': label });
        input.checked = !!p[key];
        input.addEventListener('change', () => g.setPref(key, input.checked));
        rows.push(el('label.nv-pref.nv-pref-toggle', {}, [el('span.nv-pref-label', {}, [label, hint ? el('small', { text: hint }) : null]), input]));
      };
      const pctFmt = (v) => Math.round(v * 100) + '%';
      const heading = (t) => rows.push(el('h3.nv-pref-head', { text: t }));

      heading(g.t('Text'));
      const preview = el('div.nv-pref-preview');
      const sample = () => {
        if (this._previewJob) this._previewJob.cancel();
        preview.textContent = '';
        const steps = g.ui.build(preview, NV.Markup.parse(g.t('This is how fast the text appears.')), true);
        this._previewJob = g.ui.previewTyping(steps);
      };
      slider(g.t('Text speed'), 'textSpeed', 1, 100, 1, (v) => (v >= 100 ? g.t('Instant') : String(Math.round(v))), sample);
      rows.push(preview);
      slider(g.t('Auto-play speed'), 'autoSpeed', 1, 100, 1, (v) => String(Math.round(v)));
      slider(g.t('Text size'), 'textSize', 0.8, 1.6, 0.05, (v) => Math.round(v * 100) + '%');
      slider(g.t('Text box opacity'), 'boxOpacity', 0.3, 1, 0.05, pctFmt);
      toggle(g.t('Skip unread text'), 'skipUnseen', g.t('Skip also passes lines you have not read yet'));
      heading(g.t('Sound'));
      slider(g.t('Music'), 'music', 0, 1, 0.05, pctFmt);
      slider(g.t('Sound effects'), 'sound', 0, 1, 0.05, pctFmt);
      slider(g.t('Voices & typing sounds'), 'voice', 0, 1, 0.05, pctFmt);
      heading(g.t('Display'));
      toggle(g.t('Reduce motion'), 'reduceMotion', g.t('Fewer shakes and particles'));
      if (g.canFullscreen()) {
        const fs = el('input.nv-switch', { type: 'checkbox', 'aria-label': g.t('Fullscreen') });
        fs.checked = !!document.fullscreenElement;
        fs.addEventListener('change', () => g.toggleFullscreen(fs.checked));
        rows.push(el('label.nv-pref.nv-pref-toggle', {}, [el('span.nv-pref-label', { text: g.t('Fullscreen') }), fs]));
      }
      rows.push(
        el('div.nv-row.nv-pref-actions', {}, [
          this._btn(g.t('Reset to defaults'), () => {
            g.resetPrefs();
            this.close();
            this.prefs();
          }),
        ])
      );
      const node = this._screen('nv-prefs', g.t('Settings'), [el('div.nv-pref-list', {}, rows)]);
      this._push('prefs', node);
      sample();
    }

    // ------------------------------------------------------------ history

    history() {
      const g = this.game;
      const list = el('div.nv-history-list');
      const items = g.ui.history;
      if (!items.length) list.appendChild(el('p.nv-muted', { text: g.t('Nothing here yet.') }));
      for (const h of items) {
        const row = el('div.nv-history-row' + (h.kind === 'choice' ? '.nv-history-choice' : ''));
        if (h.name) {
          const n = el('div.nv-history-name');
          g.ui.renderRich(n, h.name, { raw: true });
          if (h.color) n.style.color = h.color;
          row.appendChild(n);
        }
        const t = el('div.nv-history-text');
        g.ui.renderRich(t, h.kind === 'choice' ? '→ ' + h.text : h.text, { raw: true });
        row.appendChild(t);
        list.appendChild(row);
      }
      const node = this._screen('nv-history', g.t('History'), [list]);
      this._push('history', node);
      requestAnimationFrame(() => (list.scrollTop = list.scrollHeight));
    }

    // ------------------------------------------------------------ extras

    _hasExtras() {
      return this.game.assets.ofCategory('cg').length > 0 || this.game.achievementList().length > 0;
    }

    extras() {
      const g = this.game;
      const ex = g.extras();
      const body = [];
      const cgs = g.assets.ofCategory('cg');
      if (cgs.length) {
        body.push(el('h3.nv-pref-head', { text: g.t('Gallery') + ' (' + cgs.filter((a) => ex.cg.includes(a.key)).length + '/' + cgs.length + ')' }));
        const grid = el('div.nv-gallery');
        for (const a of cgs) {
          const open = ex.cg.includes(a.key);
          const cell = el('button.nv-gallery-item' + (open ? '' : '.nv-locked'), { type: 'button', 'aria-label': open ? a.name : g.t('Locked') });
          if (open) {
            const m = this.stage._media(a, { still: true });
            cell.appendChild(m);
            cell.addEventListener('click', () => this._viewer(a));
          } else cell.appendChild(el('span', { text: '?' }));
          grid.appendChild(cell);
        }
        body.push(grid);
      }
      const ach = g.achievementList();
      if (ach.length) {
        body.push(el('h3.nv-pref-head', { text: g.t('Achievements') + ' (' + ach.filter((x) => ex.achievements.includes(x)).length + '/' + ach.length + ')' }));
        const list = el('div.nv-achievements');
        for (const name of ach) {
          const got = ex.achievements.includes(name);
          list.appendChild(el('div.nv-achievement' + (got ? '.nv-on' : ''), {}, [el('span.nv-ach-icon', { text: got ? '★' : '☆' }), el('span', { text: got ? name : g.t('Locked') })]));
        }
        body.push(list);
      }
      const node = this._screen('nv-extras', g.t('Extras'), body);
      this._push('extras', node);
    }

    _viewer(asset) {
      const node = el('div.nv-screen.nv-viewer', {}, [this.stage._media(asset, {})]);
      let entry;
      node.addEventListener('click', () => this.close(entry));
      entry = this._push('viewer', node);
    }

    // ------------------------------------------------------------ about

    about() {
      const g = this.game;
      const d = g.data;
      const body = [el('h1.nv-about-title', { text: d.title || 'Untitled' })];
      if (d.author) body.push(el('p', { text: g.t('By') + ' ' + d.author }));
      if (d.version) body.push(el('p.nv-muted', { text: g.t('Version') + ' ' + d.version }));
      if (d.settings.credits) {
        const c = el('div.nv-credits');
        g.ui.renderRich(c, d.settings.credits, { raw: true });
        body.push(c);
      }
      if (d.settings.showCredit !== false) body.push(el('p.nv-muted.nv-made-with', { text: g.t('Made with Novella') + ' ' + NV.version }));
      const node = this._screen('nv-about', g.t('About'), [el('div.nv-about', {}, body)]);
      this._push('about', node);
    }

    // ------------------------------------------------------------ end card

    end(text) {
      const g = this.game;
      return new Promise((resolve) => {
        const t = el('div.nv-end-text');
        g.ui.renderRich(t, text || g.t('The End'));
        const node = el('div.nv-screen.nv-end', {}, [t, el('div.nv-end-hint', { text: g.t('Tap to continue') })]);
        let entry;
        let ready = false;
        setTimeout(() => (ready = true), g.fast() ? 0 : 900);
        const go = () => {
          if (!ready) return;
          this.close(entry);
          resolve();
        };
        node.addEventListener('click', go);
        node.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') go();
        });
        node.tabIndex = 0;
        entry = this._push('end', node);
      });
    }

    // ------------------------------------------------------------ errors

    error(message, where) {
      const g = this.game;
      return new Promise((resolve) => {
        let entry;
        const node = el('div.nv-screen.nv-error', { role: 'alertdialog' }, [
          el('div.nv-panel.nv-error-panel', {}, [
            el('h2', { text: g.t('Something went wrong') }),
            where ? el('p.nv-error-where', { text: where }) : null,
            el('pre.nv-error-msg', { text: message }),
            el('div.nv-row', {}, [
              this._btn(g.t('Skip this line'), () => {
                this.close(entry);
                resolve('skip');
              }, 'nv-primary'),
            ]),
          ]),
        ]);
        entry = this._push('error', node, { onClose: () => resolve('skip') });
      });
    }
  }

  NV.Screens = Screens;
})(globalThis);

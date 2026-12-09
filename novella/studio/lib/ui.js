// Studio UI kit: toasts, dialogs (bottom sheets on phones), menus, progress
// and form controls. Dialogs cooperate with the Android back button: each open
// layer adds a history entry, and "back" closes the top layer first.
import { h, icon, isNarrow } from './dom.js';

// ------------------------------------------------------------------ back button

const layers = [];
let ignorePops = 0;

window.addEventListener('popstate', () => {
  if (ignorePops > 0) {
    ignorePops--;
    return;
  }
  const top = layers.pop();
  if (top) top.close('back');
});

/** Registers a closable layer. Returns a function to call when it closes by itself. */
export function pushLayer(close) {
  const layer = { close };
  layers.push(layer);
  history.pushState({ novellaLayer: layers.length }, '');
  return () => {
    const i = layers.indexOf(layer);
    if (i < 0) return;
    layers.splice(i, 1);
    ignorePops++;
    history.back();
  };
}

export function closeAllLayers() {
  while (layers.length) {
    const l = layers.pop();
    ignorePops++;
    history.back();
    l.close('nav');
  }
}

export const hasLayers = () => layers.length > 0;

// ------------------------------------------------------------------ toasts

let toastHost = null;
export function toast(message, { kind = 'info', action = null, ms = 3200 } = {}) {
  if (!toastHost) toastHost = document.body.appendChild(h('div.toasts', { role: 'status', 'aria-live': 'polite' }));
  const el = h('div.toast.toast-' + kind, [
    icon(kind === 'err' ? 'alert' : kind === 'ok' ? 'check' : 'info', 18),
    h('span.toast-text', message),
    action
      ? h('button.btn.btn-ghost.btn-sm', {
          onclick: () => {
            action.fn();
            dismiss();
          },
          text: action.label,
        })
      : null,
  ]);
  toastHost.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const dismiss = () => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 250);
  };
  setTimeout(dismiss, action ? Math.max(ms, 6000) : ms);
  return dismiss;
}

// ------------------------------------------------------------------ dialogs

/**
 * Opens a dialog. On phones it slides up as a bottom sheet.
 * actions: [{ label, kind: 'primary'|'danger'|'ghost', value, fn, keep }]
 * Returns { el, body, close(value), result: Promise }.
 */
export function dialog({ title = '', body = null, actions = [], wide = false, full = false, dismissable = true, className = '', onClose = null } = {}) {
  let resolve;
  const result = new Promise((r) => (resolve = r));
  let closed = false;
  const bodyEl = h('div.dlg-body', body);
  const head = title || dismissable
    ? h('div.dlg-head', [
        h('h2.dlg-title', title),
        dismissable ? h('button.icon-btn.dlg-x', { 'aria-label': 'Close', onclick: () => close(null) }, icon('x')) : null,
      ])
    : null;
  const foot = actions.length
    ? h(
        'div.dlg-foot',
        actions.map((a) =>
          h(
            'button.btn' + (a.kind === 'primary' ? '.btn-primary' : a.kind === 'danger' ? '.btn-danger' : a.kind === 'ghost' ? '.btn-ghost' : ''),
            {
              disabled: !!a.disabled,
              onclick: async () => {
                if (a.fn) {
                  const r = await a.fn();
                  if (r === false || a.keep) return;
                }
                close(a.value !== undefined ? a.value : a.label);
              },
            },
            a.icon ? icon(a.icon, 18) : null,
            a.label
          )
        )
      )
    : null;
  const panel = h('div.dlg' + (wide ? '.dlg-wide' : '') + (full ? '.dlg-full' : '') + (className ? '.' + className : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' }, [head, bodyEl, foot]);
  const scrim = h('div.scrim', {
    onclick: (e) => {
      if (e.target === scrim && dismissable) close(null);
    },
  }, panel);
  document.body.appendChild(scrim);
  requestAnimationFrame(() => scrim.classList.add('in'));
  const popLayer = pushLayer((why) => close(null, why));
  const onKey = (e) => {
    if (e.key === 'Escape' && dismissable && layers.length && layers[layers.length - 1]) {
      e.stopPropagation();
      close(null);
    }
  };
  scrim.addEventListener('keydown', onKey);
  setTimeout(() => {
    const f = panel.querySelector('[autofocus]') || (isNarrow() ? null : panel.querySelector('input:not([type=checkbox]), textarea, select'));
    if (f) f.focus();
  }, 60);

  function close(value, why) {
    if (closed) return;
    closed = true;
    if (why !== 'back' && why !== 'nav') popLayer();
    scrim.classList.remove('in');
    setTimeout(() => scrim.remove(), 220);
    if (onClose) onClose(value);
    resolve(value);
  }
  return { el: panel, body: bodyEl, close, result };
}

export function confirmDialog(message, { title = 'Are you sure?', ok = 'OK', cancel = 'Cancel', danger = false } = {}) {
  const d = dialog({
    title,
    body: h('p.dlg-text', message),
    actions: [
      { label: cancel, kind: 'ghost', value: false },
      { label: ok, kind: danger ? 'danger' : 'primary', value: true },
    ],
  });
  return d.result.then((v) => v === true);
}

export function promptDialog(message, { title = '', value = '', placeholder = '', ok = 'OK', validate = null } = {}) {
  const inputEl = h('input.input', { value, placeholder, autofocus: true, enterkeyhint: 'done' });
  const err = h('div.field-err');
  const d = dialog({
    title,
    body: [message ? h('p.dlg-text', message) : null, inputEl, err],
    actions: [
      { label: 'Cancel', kind: 'ghost', value: null },
      {
        label: ok,
        kind: 'primary',
        fn: () => {
          const msg = validate ? validate(inputEl.value) : '';
          if (msg) {
            err.textContent = msg;
            return false;
          }
          d.close(inputEl.value);
          return false;
        },
      },
    ],
  });
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      d.el.querySelector('.btn-primary').click();
    }
  });
  setTimeout(() => {
    inputEl.focus();
    inputEl.select();
  }, 80);
  return d.result;
}

/** A modal progress panel. */
export function busy(message) {
  const label = h('div.busy-label', message);
  const bar = h('div.busy-bar', h('div.busy-fill'));
  const scrim = h('div.scrim.scrim-busy', h('div.busy', [h('div.spinner'), label, bar]));
  document.body.appendChild(scrim);
  requestAnimationFrame(() => scrim.classList.add('in'));
  return {
    set(msg, frac) {
      if (msg) label.textContent = msg;
      if (frac != null) {
        bar.classList.add('on');
        bar.firstChild.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
      }
    },
    close() {
      scrim.classList.remove('in');
      setTimeout(() => scrim.remove(), 200);
    },
  };
}

// ------------------------------------------------------------------ menus

/** A small popup menu next to `anchor` (an action sheet on phones). */
export function menu(anchor, items) {
  const list = items.filter(Boolean);
  if (isNarrow()) {
    const d = dialog({
      className: 'dlg-menu',
      body: h(
        'div.sheet-menu',
        list.map((it) =>
          it === '-'
            ? h('hr.menu-sep')
            : h('button.menu-item' + (it.danger ? '.danger' : ''), { onclick: () => { d.close(); it.fn(); } }, it.icon ? icon(it.icon, 20) : null, h('span', it.label))
        )
      ),
    });
    return;
  }
  const pop = h(
    'div.popmenu',
    { role: 'menu' },
    list.map((it) =>
      it === '-'
        ? h('hr.menu-sep')
        : h('button.menu-item' + (it.danger ? '.danger' : ''), { role: 'menuitem', onclick: () => { close(); it.fn(); } }, it.icon ? icon(it.icon, 18) : null, h('span', it.label))
    )
  );
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = Math.min(r.right - pw, innerWidth - pw - 8);
  if (left < 8) left = Math.min(r.left, innerWidth - pw - 8);
  let top = r.bottom + 6;
  if (top + ph > innerHeight - 8) top = Math.max(8, r.top - ph - 6);
  pop.style.left = Math.max(8, left) + 'px';
  pop.style.top = top + 'px';
  requestAnimationFrame(() => pop.classList.add('in'));
  const popLayer = pushLayer(() => close('back'));
  const outside = (e) => {
    if (!pop.contains(e.target)) close();
  };
  const key = (e) => {
    if (e.key === 'Escape') close();
  };
  setTimeout(() => {
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', key, true);
  });
  const first = pop.querySelector('.menu-item');
  if (first) first.focus();
  let closed = false;
  function close(why) {
    if (closed) return;
    closed = true;
    if (why !== 'back') popLayer();
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', key, true);
    pop.remove();
  }
}

// ------------------------------------------------------------------ form controls

export function field(label, control, hint) {
  return h('label.field', [h('span.field-label', label), control, hint ? h('span.field-hint', hint) : null]);
}

export function textInput({ value = '', placeholder = '', oninput, onchange, type = 'text', maxlength, list } = {}) {
  const el = h('input.input', { type, value: value == null ? '' : value, placeholder, maxlength });
  if (list) el.setAttribute('list', list);
  if (oninput) el.addEventListener('input', () => oninput(el.value, el));
  if (onchange) el.addEventListener('change', () => onchange(el.value, el));
  return el;
}

export function textArea({ value = '', placeholder = '', rows = 4, oninput, onchange } = {}) {
  const el = h('textarea.input.textarea', { placeholder, rows });
  el.value = value || '';
  if (oninput) el.addEventListener('input', () => oninput(el.value, el));
  if (onchange) el.addEventListener('change', () => onchange(el.value, el));
  return el;
}

/** options: [[value, label], ...] or [{ value, label }] */
export function select(options, value, onchange) {
  const el = h(
    'select.input.select',
    options.map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o.value, o.label];
      return h('option', { value: v, selected: String(v) === String(value) }, l);
    })
  );
  el.addEventListener('change', () => onchange && onchange(el.value, el));
  return el;
}

export function toggle(value, onchange, label = '') {
  const input = h('input', { type: 'checkbox', checked: !!value, role: 'switch' });
  input.addEventListener('change', () => onchange && onchange(input.checked));
  return h('label.toggle', [input, h('span.toggle-track', h('span.toggle-thumb')), label ? h('span.toggle-label', label) : null]);
}

export function segmented(options, value, onchange) {
  const wrap = h('div.segmented', { role: 'radiogroup' });
  const render = (v) => {
    for (const b of wrap.children) b.classList.toggle('on', b.dataset.value === String(v));
  };
  for (const o of options) {
    const [v, l, ic] = Array.isArray(o) ? o : [o.value, o.label, o.icon];
    wrap.appendChild(
      h('button.seg', { type: 'button', role: 'radio', dataset: { value: String(v) }, onclick: () => { render(v); onchange && onchange(v); } }, ic ? icon(ic, 16) : null, l)
    );
  }
  render(value);
  return wrap;
}

export function slider({ min = 0, max = 100, step = 1, value = 0, oninput, format = (v) => v } = {}) {
  const out = h('span.slider-val', format(value));
  const input = h('input.slider', { type: 'range', min, max, step, value });
  input.addEventListener('input', () => {
    out.textContent = format(Number(input.value));
    oninput && oninput(Number(input.value));
  });
  return h('div.slider-row', [input, out]);
}

export const SWATCHES = ['#ff6fa8', '#ff8a5c', '#ffc94d', '#7ed957', '#3ecfb2', '#4fb3ff', '#8b7cf6', '#c77dff', '#f2f2f2', '#9aa0b4'];

export function colorPicker(value, onchange) {
  const native = h('input.color-native', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(value) ? value : '#ff6fa8' });
  const wrap = h('div.colors');
  const mark = (v) => {
    for (const s of wrap.querySelectorAll('.swatch')) s.classList.toggle('on', s.dataset.c.toLowerCase() === String(v).toLowerCase());
  };
  for (const c of SWATCHES) wrap.appendChild(h('button.swatch', { type: 'button', style: { background: c }, dataset: { c }, 'aria-label': c, onclick: () => { native.value = c; mark(c); onchange(c); } }));
  native.addEventListener('input', () => {
    mark(native.value);
    onchange(native.value);
  });
  wrap.appendChild(h('label.swatch.swatch-custom', { title: 'Any colour' }, [icon('palette', 16), native]));
  mark(value);
  return wrap;
}

export function emptyState(ic, title, text, action) {
  return h('div.empty', [h('div.empty-ic', icon(ic, 34)), h('h3', title), text ? h('p', text) : null, action || null]);
}

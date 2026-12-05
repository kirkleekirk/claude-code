/* THE JUPITER 2011 INCIDENT — interface: dialogue, the transcript screen, HUD, menus, flashback player. */
(function () {
  'use strict';
  const JI = window.JI;
  const U = JI.util;
  const $ = (id) => document.getElementById(id);
  const AU = () => JI.audio || null;

  const NAMES = { caseoh: 'CaseOh', speed: 'Speed', kreek: 'KreekCraft', joe: 'Joe', mateo: 'Mateo', sys: '', kies: 'Kies', note: '' };
  const ACCENT = { caseoh: '#6b98f4', speed: '#ff5a5a', kreek: '#4ad884', joe: '#b07cf4', mateo: '#ff9a3a', sys: '#6fd8e4', kies: '#6fd8e4', note: '#d8c89a' };
  // names exactly as the black-box transcript lists the crew
  const TNAMES = { mateo: 'Mateo O. Algo', speed: 'Darren Watkins Jr.', kreek: 'KreekCraft', caseoh: 'CaseOh', joe: 'Joe Bartolozzi' };
  const ORDER = ['mateo', 'speed', 'kreek', 'caseoh', 'joe'];
  const STATUS_TEXT = { dead: 'Deceased', missing: 'Missing', escaped: 'Escaped*', survivor: 'Survivor' };

  const ui = (JI.ui = { status: {}, NAMES, TNAMES, ORDER });
  let els = {};
  const fast = () => JI.FAST;
  const secs = (s) => (fast() ? Math.min(s, 0.03) : s);

  // ------------------------------------------------------------------ modal stack
  // Whatever is on top receives "advance" (E / Space / Enter / click) and raw keys.
  const modals = [];
  function pushModal(m) {
    modals.push(m);
    return m;
  }
  function popModal(m) {
    const i = modals.indexOf(m);
    if (i >= 0) modals.splice(i, 1);
  }
  ui.hasModal = () => modals.length > 0;
  ui.advance = function () {
    const m = modals[modals.length - 1];
    if (m && m.advance) {
      m.advance();
      return true;
    }
    return !!m;
  };
  ui.key = function (e) {
    const m = modals[modals.length - 1];
    if (m && m.key) return m.key(e);
    return false;
  };

  // ------------------------------------------------------------------ portraits
  const pcache = {};
  function pcanvas(name, expr) {
    const k = name + '_' + expr;
    if (!pcache[k]) {
      if (name === 'kies') {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const x = c.getContext('2d');
        x.imageSmoothingEnabled = false;
        x.fillStyle = '#081014';
        x.fillRect(0, 0, 64, 64);
        x.drawImage(JI.art.spr.kies_idle1.canvas(), 0, 0, 48, 48, 4, 6, 56, 56);
        pcache[k] = c;
      } else {
        const pix = JI.art.portraits[k] || JI.art.portraits[name + '_n'];
        pcache[k] = pix.canvas();
      }
    }
    return pcache[k];
  }
  function drawPortrait(cv, name, expr) {
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!JI.art.portraits || !name || name === 'sys' || name === 'note') return;
    ctx.drawImage(pcanvas(name, expr || 'n'), 0, 0, cv.width, cv.height);
  }
  ui.drawPortrait = drawPortrait;

  // ------------------------------------------------------------------ text markup
  // {word} = highlight, [bleep] = censored word (with a beep)
  function parse(text) {
    const out = [];
    let em = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '{' || ch === '}') {
        em = ch === '{';
        continue;
      }
      if (text.startsWith('[bleep]', i)) {
        for (let k = 0; k < 4; k++) out.push({ c: '#', cls: 'bleep', beep: k === 0 });
        i += 6;
        continue;
      }
      out.push({ c: ch, cls: em ? 'em' : '' });
    }
    return out;
  }
  const esc = (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c);
  function toHtml(chars, n) {
    let s = '', cur = '';
    const close = () => (cur === 'em' ? '</em>' : cur ? '</span>' : '');
    for (let i = 0; i < Math.min(n, chars.length); i++) {
      const { c, cls } = chars[i];
      if (cls !== cur) {
        s += close();
        if (cls === 'em') s += '<em>';
        else if (cls) s += '<span class="' + cls + '">';
        cur = cls;
      }
      s += esc(c);
    }
    return s + close();
  }
  ui.markup = (text) => toHtml(parse(text), 1e9);

  // ------------------------------------------------------------------ init / layout
  ui.init = function () {
    const ids = ['game', 'view', 'hud', 'objective', 'crosshair', 'prompt', 'ammo', 'hp', 'snacks', 'toast', 'compass', 'roster-mini',
      'dialogue', 'radio', 'shout', 'card', 'transcript', 'flashback', 'fb-canvas', 'fb-video', 'jumpscare', 'menu', 'pause', 'death',
      'choice', 'credits', 'boot', 'touch', 'fx-grain', 'fx-red', 'fx-fade', 'fx-flash', 'm-battery', 'm-stamina'];
    for (const id of ids) els[id] = $(id);
    els.dPortrait = els.dialogue.querySelector('.portrait');
    els.dName = els.dialogue.querySelector('.name');
    els.dTxt = els.dialogue.querySelector('.txt');
    els.dMore = els.dialogue.querySelector('.more');
    els.radioWho = els.radio.querySelector('.who');
    els.radioMsg = els.radio.querySelector('.msg');
    els.grainCtx = els['fx-grain'].getContext('2d');
    els['fx-grain'].width = 160;
    els['fx-grain'].height = 90;
    els.grainImg = els.grainCtx.createImageData(160, 90);
    window.addEventListener('resize', ui.resize);
    ui.resize();
  };
  // called once the art is built
  ui.initArt = function () {
    // mini roster (top-left) and transcript rows
    const rm = els['roster-mini'];
    rm.innerHTML = '';
    const rows = els.transcript.querySelector('.rows');
    rows.innerHTML = '';
    for (const who of ORDER) {
      const r = document.createElement('div');
      r.className = 'rm';
      r.dataset.who = who;
      r.innerHTML = '<canvas width="32" height="32"></canvas><span></span>';
      r.querySelector('span').textContent = TNAMES[who];
      drawPortrait(r.querySelector('canvas'), who, 'n');
      rm.appendChild(r);
      const t = document.createElement('div');
      t.className = 'trow';
      t.dataset.who = who;
      t.innerHTML = '<div class="pic"><canvas width="64" height="64"></canvas><div class="nm"></div></div><div class="line"></div>';
      t.querySelector('.nm').textContent = TNAMES[who];
      drawPortrait(t.querySelector('canvas'), who, 'n');
      rows.appendChild(t);
    }
    ui.applyStatus();
  };
  ui.resize = function () {
    const vw = window.innerWidth, vh = window.innerHeight;
    let w = vw, h = (vw * 9) / 16;
    if (h > vh) {
      h = vh;
      w = (vh * 16) / 9;
    }
    w = Math.floor(w);
    h = Math.floor(h);
    const g = els.game;
    g.style.width = w + 'px';
    g.style.height = h + 'px';
    g.style.fontSize = (w / 48).toFixed(2) + 'px';
  };

  // ------------------------------------------------------------------ crew status
  ui.setStatus = function (who, st) {
    if (st) ui.status[who] = st;
    else delete ui.status[who];
    ui.applyStatus();
  };
  ui.resetStatus = function (map) {
    ui.status = Object.assign({}, map || {});
    ui.applyStatus();
  };
  ui.applyStatus = function () {
    for (const el of document.querySelectorAll('.rm')) {
      const st = ui.status[el.dataset.who] || '';
      el.className = 'rm' + (st ? ' ' + st : '');
    }
    for (const el of document.querySelectorAll('.trow')) {
      const st = ui.status[el.dataset.who] || '';
      el.classList.toggle('dead', st === 'dead');
    }
  };

  // ------------------------------------------------------------------ dialogue
  let dlg = null;
  ui.say = function (who, text, o = {}) {
    if (dlg) dlg.close(true);
    return new Promise((resolve) => {
      const d = els.dialogue;
      d.className = (o.radio ? 'radio ' : '') + (who === 'sys' || who === 'note' ? 'sys ' : '') + (o.helmet ? 'helmet' : '');
      d.style.setProperty('--acc', ACCENT[who] || '#6fd8e4');
      els.dName.textContent = o.name !== undefined ? o.name : NAMES[who] !== undefined ? NAMES[who] : who;
      drawPortrait(els.dPortrait, who, o.expr);
      els.dTxt.style.fontStyle = who === 'note' ? 'italic' : '';
      const chars = parse(text);
      const cps = fast() ? 5000 : o.cps || 46;
      let shown = 0, typed = false, last = performance.now(), autoT = null, raf = 0, sinceBlip = 0;
      els.dTxt.innerHTML = '';
      els.dMore.style.visibility = 'hidden';
      d.classList.remove('hidden');
      const finishTyping = () => {
        shown = chars.length;
        els.dTxt.innerHTML = toHtml(chars, shown);
        typed = true;
        els.dMore.style.visibility = o.auto ? 'hidden' : 'visible';
        if (o.auto !== undefined) autoT = setTimeout(() => self.close(), secs(o.auto) * 1000);
      };
      const frame = (now) => {
        if (typed || self.closed) return;
        const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // rAF stamps can predate 'last'
        last = Math.max(last, now);
        const prev = Math.floor(shown);
        shown += dt * cps;
        const n = Math.min(chars.length, Math.floor(shown));
        for (let i = prev; i < n; i++) {
          const ch = chars[i];
          if (!ch) continue;
          if (ch.beep && AU()) AU().tone({ f: 1000, type: 'sine', g: 0.12, dur: 0.32 });
          if (ch.c !== ' ' && !ch.cls) {
            sinceBlip++;
            if (sinceBlip >= 3 && AU() && who !== 'note') {
              sinceBlip = 0;
              AU().blip(who, !!o.radio);
            }
          }
        }
        els.dTxt.innerHTML = toHtml(chars, n);
        if (n >= chars.length) finishTyping();
        else raf = requestAnimationFrame(frame);
      };
      const self = {
        closed: false,
        advance() {
          if (!typed) finishTyping();
          else if (o.auto === undefined || o.skippable !== false) self.close();
        },
        close(replaced) {
          if (self.closed) return;
          self.closed = true;
          cancelAnimationFrame(raf);
          clearTimeout(autoT);
          popModal(self);
          if (dlg === self) dlg = null;
          if (!replaced && !o.keep) d.classList.add('hidden');
          resolve();
        },
      };
      dlg = self;
      pushModal(self);
      raf = requestAnimationFrame(frame);
    });
  };
  ui.hideDialogue = () => {
    if (dlg) dlg.close();
    els.dialogue.classList.add('hidden');
  };

  // non-blocking radio subtitle; returns how long it stays up (seconds)
  let radioT = 0;
  ui.radio = function (who, text, dur, o = {}) {
    const d = dur || U.clamp(1.4 + text.length * 0.055, 2, 6.5);
    els.radio.classList.remove('hidden');
    els.radio.classList.toggle('static', !!o.static);
    els.radioWho.textContent = (o.name || NAMES[who] || who).toUpperCase();
    els.radioMsg.innerHTML = toHtml(parse(text), 1e9);
    if (AU()) {
      AU().radioClick();
      const n = Math.min(10, Math.ceil(text.length / 6));
      for (let i = 0; i < n; i++) setTimeout(() => AU() && AU().blip(who, true), i * 70);
    }
    clearTimeout(radioT);
    radioT = setTimeout(() => els.radio.classList.add('hidden'), (fast() ? 0.05 : d) * 1000);
    return fast() ? 0.05 : d;
  };
  ui.hideRadio = () => {
    clearTimeout(radioT);
    els.radio.classList.add('hidden');
  };

  // ------------------------------------------------------------------ small HUD text
  let objText = '';
  ui.objective = function (t) {
    if (t === objText) return;
    objText = t || '';
    els.objective.innerHTML = t ? '▸ ' + t.replace(/\{([^}]*)\}/g, '<b>$1</b>') : '';
    if (t && AU()) AU().tone({ f: 660, type: 'sine', g: 0.04, dur: 0.12 });
  };
  let promptText = null;
  ui.prompt = function (t) {
    if (t === promptText) return;
    promptText = t;
    els.prompt.innerHTML = t ? '<kbd>' + (ui.touch ? 'USE' : 'E') + '</kbd> ' + esc2(t) : '';
  };
  const esc2 = (s) => String(s).replace(/[&<>]/g, esc);
  let toastT = 0;
  ui.toast = function (t, dur = 2.4) {
    els.toast.innerHTML = esc2(t);
    els.toast.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => els.toast.classList.remove('on'), secs(dur) * 1000);
  };
  let shoutT = 0, shoutRes = null;
  ui.shout = function (t, dur = 1.6, small) {
    const s = els.shout;
    s.textContent = t;
    s.className = small ? 'small' : '';
    void s.offsetWidth; // restart the animation
    s.classList.remove('hidden');
    clearTimeout(shoutT);
    if (shoutRes) shoutRes(); // a replaced shout still resolves
    return new Promise((res) => {
      shoutRes = res;
      shoutT = setTimeout(() => {
        s.classList.add('hidden');
        shoutRes = null;
        res();
      }, secs(dur) * 1000);
    });
  };

  // ------------------------------------------------------------------ fades / flashes
  ui.fade = function (to, dur = 0.8) {
    const f = els['fx-fade'];
    f.style.transition = 'opacity ' + secs(dur) + 's';
    void f.offsetWidth;
    f.style.opacity = to;
    return new Promise((r) => setTimeout(r, secs(dur) * 1000 + 20));
  };
  ui.fadeNow = (v) => {
    const f = els['fx-fade'];
    f.style.transition = 'none';
    f.style.opacity = v;
  };
  ui.flash = function (color = '#fff', dur = 0.35, peak = 0.9) {
    const f = els['fx-flash'];
    if (JI.settings.reduceFlash) peak *= 0.3;
    f.style.transition = 'none';
    f.style.background = color;
    f.style.opacity = peak;
    void f.offsetWidth;
    f.style.transition = 'opacity ' + dur + 's';
    f.style.opacity = 0;
  };
  ui.red = (v) => (els['fx-red'].style.opacity = U.clamp(v, 0, 1));

  // ------------------------------------------------------------------ chapter card
  ui.card = function (num, title, sub, dur = 3.6) {
    const c = els.card;
    c.querySelector('.num').textContent = num ? 'CHAPTER ' + num : '';
    c.querySelector('.title').textContent = title;
    c.querySelector('.sub').textContent = sub || '';
    c.style.transition = 'none';
    c.style.opacity = 1;
    c.classList.remove('hidden');
    if (AU()) AU().stinger(0.35);
    return new Promise((res) => {
      let t1 = 0, t2 = 0;
      const m = pushModal({
        advance() {
          clearTimeout(t1);
          end();
        },
      });
      const end = () => {
        popModal(m);
        c.style.transition = 'opacity ' + secs(0.8) + 's';
        c.style.opacity = 0;
        t2 = setTimeout(() => {
          c.classList.add('hidden');
          res();
        }, secs(0.8) * 1000);
      };
      t1 = setTimeout(end, secs(dur) * 1000);
      ui._cardCancel = () => {
        clearTimeout(t1);
        clearTimeout(t2);
        popModal(m);
        c.classList.add('hidden');
        res();
      };
    });
  };

  // ------------------------------------------------------------------ the transcript screen
  // steps: [{who, line}, {who, status}, {wait}] — shown one after another like the meme video.
  let tGen = 0;
  ui.transcript = function (steps, o = {}) {
    const t = els.transcript;
    const gen = ++tGen;
    const rows = {};
    for (const r of t.querySelectorAll('.trow')) rows[r.dataset.who] = r;
    for (const who of ORDER) {
      const st = ui.status[who];
      const line = rows[who].querySelector('.line');
      line.textContent = st ? STATUS_TEXT[st] || '' : (o.lines && o.lines[who]) || '';
      line.classList.remove('flash');
    }
    ui.applyStatus();
    const foot = t.querySelector('.foot');
    foot.textContent = o.foot || 'KEYSTONE-1  ·  FLIGHT RECORDER  ·  AUG 2011';
    t.style.transition = 'none';
    t.style.opacity = 0;
    t.classList.remove('hidden');
    void t.offsetWidth;
    t.style.transition = 'opacity ' + secs(0.6) + 's';
    t.style.opacity = 1;
    if (AU()) {
      AU().staticBurst(0.5, 0.25);
    }
    let skip = false, timer = 0, wake = null;
    const m = pushModal({
      advance() {
        skip = true;
        clearTimeout(timer);
        if (wake) wake();
      },
    });
    const sleep = (s) =>
      skip
        ? Promise.resolve()
        : new Promise((r) => {
            wake = r;
            timer = setTimeout(r, secs(s) * 1000);
          });
    const apply = (st) => {
      if (!rows[st.who]) return;
      const line = rows[st.who].querySelector('.line');
      if (st.status) {
        ui.setStatus(st.who, st.status);
        line.textContent = STATUS_TEXT[st.status] || st.status;
      } else if (st.line !== undefined) line.innerHTML = ui.markup(st.line);
      line.classList.remove('flash');
      void line.offsetWidth;
      line.classList.add('flash');
      if (!skip && AU()) {
        if (st.status === 'dead') AU().stinger(0.6);
        else AU().staticBurst(0.12, 0.12);
        if (st.line && /\[bleep\]/.test(st.line)) AU().tone({ f: 1000, type: 'sine', g: 0.12, dur: 0.35 });
      }
    };
    return (async () => {
      await sleep(o.pre !== undefined ? o.pre : 0.9);
      for (const st of steps) {
        if (st.wait) {
          await sleep(st.wait);
          continue;
        }
        apply(st);
        await sleep(st.hold !== undefined ? st.hold : 1.7);
      }
      await sleep(o.post !== undefined ? o.post : 1.4);
      popModal(m);
      if (gen !== tGen) return;
      t.style.opacity = 0;
      await new Promise((r) => setTimeout(r, secs(0.6) * 1000));
      if (gen === tGen) t.classList.add('hidden');
    })();
  };

  // ------------------------------------------------------------------ flashback (the backstory tape)
  ui.flashback = function (o = {}) {
    const fb = els.flashback, cv = els['fb-canvas'], vid = els['fb-video'];
    const ctx = cv.getContext('2d');
    const src = window.JI_FLASHBACK || 'assets/joe-flashback.mp4';
    fb.style.transition = 'none';
    fb.style.opacity = 0;
    fb.classList.remove('hidden');
    void fb.offsetWidth;
    fb.style.transition = 'opacity ' + secs(0.7) + 's';
    fb.style.opacity = 1;
    fb.querySelector('.osd').innerHTML = '<b>●</b> PLAY &#9654;<br>' + (o.date || 'SEP 14 1998');
    fb.querySelector('.cap').textContent = o.caption || '';
    const skipEl = fb.querySelector('.skip');
    skipEl.textContent = '';
    cv.width = 584;
    cv.height = 576;
    let done = false, raf = 0, started = false, t0 = performance.now(), wantSkip = 0;
    if (AU()) {
      AU().playMusic('flashback', 0.6);
      AU().murmur(12.6);
    }
    return new Promise((resolve) => {
      const finish = async () => {
        if (done) return;
        done = true;
        popModal(m);
        fb.style.opacity = 0;
        await new Promise((r) => setTimeout(r, secs(0.75) * 1000));
        cancelAnimationFrame(raf);
        try {
          vid.pause();
        } catch (e) {}
        fb.classList.add('hidden');
        if (AU()) AU().stopMusic(1);
        resolve();
      };
      const m = pushModal({
        advance() {
          if (performance.now() - t0 < 1200) return;
          if (++wantSkip >= 2) finish();
          else skipEl.textContent = (ui.touch ? 'TAP' : 'PRESS E') + ' AGAIN TO SKIP';
        },
      });
      ui._fbCancel = () => {
        done = true;
        popModal(m);
        cancelAnimationFrame(raf);
        try {
          vid.pause();
        } catch (e) {}
        fb.classList.add('hidden');
        resolve();
      };
      const fail = () => {
        if (started || done) return;
        fb.querySelector('.cap').textContent = '[ tape damaged — flashback unavailable ]';
        setTimeout(finish, secs(3) * 1000);
      };
      vid.onended = finish;
      vid.onerror = fail;
      vid.muted = true;
      vid.playsInline = true;
      if (vid.getAttribute('src') !== src) vid.src = src;
      try {
        vid.currentTime = 0;
      } catch (e) {}
      const p = vid.play();
      if (p && p.catch) p.catch(fail);
      setTimeout(() => {
        if (!started) fail();
      }, 5000);
      const draw = () => {
        if (done) return;
        const now = performance.now();
        if (vid.readyState >= 2) {
          started = true;
          const jx = Math.random() < 0.06 ? (Math.random() - 0.5) * 6 : 0;
          ctx.filter = 'sepia(0.4) saturate(0.7) contrast(1.08) brightness(0.96)';
          ctx.drawImage(vid, jx, 0, cv.width, cv.height);
          ctx.filter = 'none';
          // VHS tracking band and noise lines
          const band = ((now / 22) % (cv.height + 80)) - 40;
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(0, band, cv.width, 18);
          for (let i = 0; i < 5; i++) {
            if (Math.random() < 0.5) continue;
            ctx.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.random() * 0.08).toFixed(3) + ')';
            ctx.fillRect(0, Math.random() * cv.height, cv.width, 1 + Math.random() * 2);
          }
          const g = ctx.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.height * 0.75);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, 'rgba(0,0,0,0.55)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, cv.width, cv.height);
        }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    });
  };

  // ------------------------------------------------------------------ jump scare
  ui.jumpscare = function (dur = 0.85) {
    const c = els.jumpscare;
    const src = JI.art.jumpCanvas;
    c.width = 480;
    c.height = 270;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    c.classList.remove('hidden');
    if (AU()) {
      AU().stinger(1);
      AU().screech(0, 1);
    }
    const t0 = performance.now();
    return new Promise((res) => {
      const frame = () => {
        const t = (performance.now() - t0) / 1000;
        if (t > secs(dur)) {
          c.classList.add('hidden');
          return res();
        }
        const flash = !JI.settings.reduceFlash && t < 0.08;
        ctx.fillStyle = flash ? '#fff' : '#000';
        ctx.fillRect(0, 0, 480, 270);
        const s = 270 * (1.05 + t * 0.5);
        const jx = (Math.random() - 0.5) * 18, jy = (Math.random() - 0.5) * 14;
        ctx.drawImage(src, 240 - s / 2 + jx, 135 - s / 2 + jy, s, s);
        requestAnimationFrame(frame);
      };
      frame();
    });
  };

  // ------------------------------------------------------------------ choices
  ui.choice = function (q, options) {
    const c = els.choice;
    c.innerHTML = '';
    const qd = document.createElement('div');
    qd.className = 'q';
    qd.textContent = q;
    c.appendChild(qd);
    const btns = options.map((label, i) => {
      const b = document.createElement('button');
      b.textContent = (ui.touch ? '' : i + 1 + '. ') + label;
      c.appendChild(b);
      return b;
    });
    c.classList.remove('hidden');
    let sel = 0;
    const mark = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
    mark();
    return new Promise((res) => {
      const pick = (i) => {
        popModal(m);
        c.classList.add('hidden');
        if (AU()) AU().uiClick();
        res(i);
      };
      btns.forEach((b, i) => {
        b.onclick = (e) => {
          e.stopPropagation();
          pick(i);
        };
        b.onmouseenter = () => {
          sel = i;
          mark();
        };
      });
      const m = pushModal({
        advance() {
          pick(sel);
        },
        key(e) {
          const k = e.key;
          if (k === 'ArrowUp' || k === 'w' || k === 'W') sel = (sel + btns.length - 1) % btns.length;
          else if (k === 'ArrowDown' || k === 's' || k === 'S') sel = (sel + 1) % btns.length;
          else if (/^[1-9]$/.test(k) && +k <= btns.length) return pick(+k - 1), true;
          else return false;
          mark();
          return true;
        },
      });
      ui._choiceCancel = () => {
        popModal(m);
        c.classList.add('hidden');
        res(0);
      };
    });
  };

  // ------------------------------------------------------------------ menus
  let activeMenu = null;
  function buildMenu(el, o) {
    closeMenu();
    let html = '';
    if (o.top) html += o.top;
    if (o.title) html += '<h1>' + o.title + '</h1>';
    if (o.sub) html += '<h2>' + o.sub + '</h2>';
    html += '<div class="btns"></div>';
    if (o.note) html += '<div class="note">' + o.note + '</div>';
    el.innerHTML = html;
    const box = el.querySelector('.btns');
    const btns = [];
    for (const it of o.items) {
      if (it.html) {
        const d = document.createElement('div');
        d.innerHTML = it.html;
        box.appendChild(d.firstElementChild || d);
        if (it.init) it.init(box.lastElementChild);
        continue;
      }
      const b = document.createElement('button');
      b.textContent = it.label;
      if (it.disabled) b.disabled = true;
      b.onclick = (e) => {
        e.stopPropagation();
        if (AU()) AU().uiClick();
        it.fn();
      };
      box.appendChild(b);
      btns.push({ b, it });
    }
    el.classList.remove('hidden');
    let sel = btns.findIndex((x) => !x.it.disabled);
    const mark = () => btns.forEach((x, i) => x.b.classList.toggle('sel', i === sel));
    btns.forEach((x, i) =>
      x.b.addEventListener('mouseenter', () => {
        if (!x.it.disabled) {
          sel = i;
          mark();
        }
      })
    );
    mark();
    const move = (d) => {
      for (let k = 0; k < btns.length; k++) {
        sel = (sel + d + btns.length) % btns.length;
        if (!btns[sel].it.disabled) break;
      }
      mark();
      if (AU()) AU().tone({ f: 520, type: 'sine', g: 0.03, dur: 0.05 });
    };
    const m = {
      el,
      advance() {
        const x = btns[sel];
        if (x && !x.it.disabled) {
          if (AU()) AU().uiClick();
          x.it.fn();
        }
      },
      key(e) {
        const k = e.key;
        if (k === 'ArrowUp' || k === 'w' || k === 'W') move(-1);
        else if (k === 'ArrowDown' || k === 's' || k === 'S') move(1);
        else if (k === 'Escape' && o.back) o.back();
        else return false;
        return true;
      },
    };
    activeMenu = m;
    pushModal(m);
    return el;
  }
  function closeMenu() {
    if (activeMenu) {
      popModal(activeMenu);
      activeMenu.el.classList.add('hidden');
      activeMenu = null;
    }
  }
  ui.closeMenu = closeMenu;
  ui.menuOpen = () => !!activeMenu;

  ui.titleMenu = function (h) {
    const el = els.menu;
    const roster =
      '<div id="title-roster">' +
      ORDER.map((w) => '<div class="pic"><canvas width="64" height="64" data-who="' + w + '"></canvas><div class="nm">' + TNAMES[w] + '</div></div>').join('') +
      '</div>';
    const items = [];
    if (h.cont) items.push({ label: h.contLabel, fn: h.cont });
    items.push({ label: h.cont ? 'New Tape' : 'Play Tape', fn: h.play });
    items.push({ label: 'Chapters', fn: h.chapters });
    items.push({ label: 'Settings', fn: h.settings });
    items.push({ label: 'Credits', fn: h.credits });
    buildMenu(el, {
      top: '<div class="tagline">RECOVERED FLIGHT RECORDER · KEYSTONE-1</div>',
      title: 'The Jupiter 2011 Incident',
      sub: 'Five went up. One came home.',
      items,
      note: roster + '<br>' + (h.note || ''),
    });
    for (const cv of el.querySelectorAll('#title-roster canvas')) drawPortrait(cv, cv.dataset.who, 'n');
  };
  ui.chaptersMenu = function (list, back) {
    buildMenu(els.menu, {
      title: 'Chapters',
      sub: 'Rewind the tape to any point you have reached.',
      items: list.map((c) => ({ label: c.label, fn: c.fn, disabled: c.disabled })).concat([{ label: 'Back', fn: back }]),
      back,
    });
  };
  ui.settingsMenu = function (el, back) {
    const S = JI.settings;
    const rowRange = (label, key, min, max, step, onInput) => ({
      html: '<div class="row"><span>' + label + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '"></div>',
      init(row) {
        const inp = row.querySelector('input');
        inp.value = S[key];
        inp.oninput = () => {
          S[key] = parseFloat(inp.value);
          JI.saveSettings();
          if (onInput) onInput(S[key]);
        };
        inp.onclick = (e) => e.stopPropagation();
      },
    });
    const rowToggle = (label, key) => ({
      html: '<div class="row"><span>' + label + '</span><span class="tog"></span></div>',
      init(row) {
        const t = row.querySelector('.tog');
        const show = () => (t.textContent = S[key] ? '[ ON ]' : '[ OFF ]');
        show();
        t.onclick = (e) => {
          e.stopPropagation();
          S[key] = !S[key];
          JI.saveSettings();
          show();
          if (AU()) AU().uiClick();
        };
      },
    });
    buildMenu(el || els.menu, {
      title: 'Settings',
      items: [
        rowRange('Mouse sensitivity', 'sens', 0.2, 3, 0.05),
        rowRange('Volume', 'vol', 0, 1, 0.01, (v) => AU() && AU().setVolume(v)),
        rowToggle('Invert look (Y)', 'invertY'),
        rowToggle('Reduce flashing', 'reduceFlash'),
        rowToggle('Story mode (slower Kies)', 'story'),
        { label: 'Back', fn: back },
      ],
      back,
    });
  };
  ui.pauseMenu = function (h) {
    buildMenu(els.pause, {
      title: 'Paused',
      sub: h.sub || '',
      items: [
        { label: 'Resume', fn: h.resume },
        { label: 'Rewind to checkpoint', fn: h.restart },
        { label: 'Settings', fn: h.settings },
        { label: 'Quit to title', fn: h.quit },
      ],
      back: h.resume,
      note:
        'WASD move · Mouse look · Shift sprint · E use · F flashlight' +
        (h.gun ? ' · Click fire · R reload' : '') +
        ' · Esc pause',
    });
  };
  ui.death = function (tip) {
    return new Promise((res) => {
      const done = (v) => {
        closeMenu();
        res(v);
      };
      buildMenu(els.death, {
        top: '<canvas class="dp" width="64" height="64" style="width:4.5em;height:4.5em;image-rendering:pixelated;filter:grayscale(1) sepia(1) saturate(9) hue-rotate(-50deg) brightness(.85)"></canvas><div class="who">CaseOh</div><div class="st">Deceased</div><h2>That\'s not how the tape goes.</h2><div class="tip">' + esc2(tip || '') + '</div>',
        items: [
          { label: 'Rewind Tape', fn: () => done('retry') },
          { label: 'Quit to title', fn: () => done('menu') },
        ],
      });
      drawPortrait(els.death.querySelector('.dp'), 'caseoh', 's');
    });
  };

  // ------------------------------------------------------------------ credits
  ui.credits = function (blocks, dur = 58) {
    const c = els.credits;
    const sc = c.querySelector('.scroll');
    sc.innerHTML = blocks
      .map((b) => {
        if (b.h) return '<h3>' + esc2(b.h) + '</h3>';
        if (b.gap) return '<div style="height:' + b.gap + 'em"></div>';
        return '<p class="' + (b.cls || '') + '">' + (b.html || esc2(b.p)) + '</p>';
      })
      .join('');
    const hint = c.querySelector('.skiphint');
    hint.textContent = '';
    c.classList.remove('hidden');
    sc.style.transition = 'none';
    sc.style.transform = 'translateY(0)';
    void sc.offsetWidth;
    const total = sc.offsetHeight + c.offsetHeight;
    const d = secs(dur);
    sc.style.transition = 'transform ' + d + 's linear';
    sc.style.transform = 'translateY(' + -total + 'px)';
    if (AU()) AU().playMusic('credits', 2);
    const t0 = performance.now();
    return new Promise((res) => {
      let presses = 0, tm = 0;
      const end = () => {
        clearTimeout(tm);
        popModal(m);
        c.classList.add('hidden');
        res();
      };
      const m = pushModal({
        advance() {
          if (performance.now() - t0 < 1500) return;
          if (++presses >= 2) end();
          else hint.textContent = (ui.touch ? 'TAP' : 'PRESS E') + ' AGAIN TO SKIP';
        },
        key(e) {
          if (e.key === 'Escape') {
            end();
            return true;
          }
          return false;
        },
      });
      tm = setTimeout(end, d * 1000 + 400);
      ui._creditsCancel = end;
    });
  };

  // ------------------------------------------------------------------ HUD
  const hudCache = {};
  function setIf(key, val, fn) {
    if (hudCache[key] === val) return;
    hudCache[key] = val;
    fn(val);
  }
  ui.showHud = (on) => els.hud.classList.toggle('hidden', !on);
  ui.hud = function (s) {
    setIf('bat', Math.round(s.battery), (v) => {
      els['m-battery'].querySelector('i').style.width = v + '%';
      els['m-battery'].classList.toggle('low', v < 20);
    });
    setIf('batShow', s.hasFlash, (v) => (els['m-battery'].style.display = v ? '' : 'none'));
    setIf('sta', Math.round(s.stamina * 100), (v) => (els['m-stamina'].querySelector('i').style.width = v + '%'));
    setIf('hp', s.showHp ? s.hp + '/' + s.maxHp : '', (v) => {
      els.hp.textContent = v ? '♥'.repeat(s.hp) + '♡'.repeat(Math.max(0, s.maxHp - s.hp)) : '';
    });
    setIf('ammo', s.hasGun ? (s.reloading ? 'R' : s.ammo + '/' + s.reserve) : '', (v) => {
      els.ammo.classList.toggle('hidden', !v);
      els.ammo.innerHTML = s.reloading ? '<small>RELOADING</small>' : s.ammo + ' <small>/ ' + s.reserve + ' FLARES</small>';
    });
    setIf('gun', !!s.hasGun, (v) => els.crosshair.classList.toggle('gun', v));
    setIf('snacks', s.snacks ? s.snacks + '/' + s.snackTotal : '', (v) => (els.snacks.textContent = v ? 'SNACKS ' + v : ''));
    setIf('ch', !!s.crosshair, (v) => (els.crosshair.style.display = v ? '' : 'none'));
    if (s.compass === null || s.compass === undefined) setIf('cmp', 'off', () => els.compass.classList.remove('on'));
    else {
      hudCache.cmp = 'on';
      els.compass.classList.add('on');
      els.compass.style.transform = 'rotate(' + s.compass.toFixed(3) + 'rad)';
    }
  };
  // film grain
  let grainFlip = 0;
  ui.grain = function () {
    if ((grainFlip = (grainFlip + 1) % 3)) return;
    const d = els.grainImg.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    els.grainCtx.putImageData(els.grainImg, 0, 0);
  };

  // ------------------------------------------------------------------ reset everything transient
  ui.reset = function () {
    if (dlg) dlg.close();
    ui.hideRadio();
    els.shout.classList.add('hidden');
    els.toast.classList.remove('on');
    if (ui._cardCancel) ui._cardCancel();
    if (ui._choiceCancel && !els.choice.classList.contains('hidden')) ui._choiceCancel();
    if (ui._fbCancel && !els.flashback.classList.contains('hidden')) ui._fbCancel();
    if (ui._creditsCancel && !els.credits.classList.contains('hidden')) ui._creditsCancel();
    els.transcript.classList.add('hidden');
    tGen++;
    els.jumpscare.classList.add('hidden');
    ui.objective('');
    ui.prompt('');
    ui.red(0);
    modals.length = 0;
    activeMenu = null;
    for (const id of ['menu', 'pause', 'death']) els[id].classList.add('hidden');
  };
  ui.els = els;
})();

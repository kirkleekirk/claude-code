/* Rampart Rumble — touch: phones and tablets. Every finger arrives as a Pointer Event; the page
   sets touch-action:none, so nothing pans or zooms. On a scene that asks for it
   (scene.touchPad() → true) a finger that lands on the left of the screen becomes a floating
   stick, and a finger on a button holds that button. Every other finger is a tap that drives
   RR.Input.mouse, so each menu built for the mouse works under a thumb. The 'touch' device in
   RR.Input reads the stick and the buttons the way it reads a gamepad. */
'use strict';

RR.Touch = (function () {
  const INK = RR.INK;
  /* the stick's resting place, how far the knob travels, and the share of the screen it owns */
  const STICK = { hx: 250, hy: 830, r: 116, knob: 52, zone: 0.42 };
  /* only actions the knight can perform today get a button: no dead buttons */
  const BTNS = [
    { act: 'light', x: 1688, y: 846, r: 104, icon: 'sword', label: 'SWING', col: '#4f79b8', lo: '#34568a' },
    { act: 'pause', x: 1836, y: 86, r: 46, icon: 'pause', col: '#4a3c40', lo: '#33282b' },
  ];
  const T = {
    STICK, BTNS,
    seen: false,      // a finger has touched this page
    coarse: false,    // the primary pointer is a finger (phones, tablets)
    ax: 0, ay: 0,     // stick vector inside the unit disc, dead zone applied
    pax: 0, pay: 0,   // last tick's vector, for direction edges
    btn: {},          // act -> { down, pressed, released }
    stick: { id: null, ox: 0, oy: 0, kx: 0, ky: 0 },
  };
  const holds = new Map();   // pointerId -> { role: 'stick' | 'btn' | 'tap', act }
  const tapped = new Set();  // buttons touched since the last tick (a tap inside one tick still counts)
  const flash = {};          // act -> ticks of press flash
  for (const b of BTNS) { T.btn[b.act] = { down: false, pressed: false, released: false }; flash[b.act] = 0; }

  function padOn() {
    const t = RR.Scenes && RR.Scenes.top;
    return !!(t && t.touchPad && t.touchPad()) && !RR.Scenes.wiping;
  }
  function btnAt(x, y) {
    let best = null, bd = 1e9;
    for (const b of BTNS) { const d = Math.hypot(x - b.x, y - b.y); if (d <= b.r * 1.35 && d < bd) { best = b; bd = d; } }
    return best;
  }
  function aim(x, y) {
    const s = T.stick;
    let dx = x - s.ox, dy = y - s.oy;
    const d = Math.hypot(dx, dy);
    if (d > STICK.r) { const k = (d - STICK.r) / d; s.ox += dx * k; s.oy += dy * k; dx = x - s.ox; dy = y - s.oy; } // the base follows a thumb that strays
    s.kx = s.ox + dx; s.ky = s.oy + dy;
    const m = Math.hypot(dx, dy) / STICK.r, DEAD = 0.2;
    if (m < DEAD) { T.ax = 0; T.ay = 0; return; }
    const k = Math.min(1, (m - DEAD) / 0.68) / m;
    T.ax = dx / STICK.r * k; T.ay = dy / STICK.r * k;
    if (Math.abs(T.ay) < 0.16) T.ay = 0; // a thumb pushing sideways wobbles: keep the walk on its lane
    if (Math.abs(T.ax) < 0.16) T.ax = 0;
  }

  /** a finger lands; returns its role so the caller knows whether it is a tap */
  T.press = function (id, x, y) {
    T.seen = true;
    let h = { role: 'tap', act: null };
    if (padOn()) {
      const b = btnAt(x, y);
      if (b) { h = { role: 'btn', act: b.act }; tapped.add(b.act); flash[b.act] = 8; }
      else if (x < RR.W * STICK.zone && T.stick.id === null) {
        h = { role: 'stick', act: null };
        const s = T.stick; s.id = id; s.ox = x; s.oy = y; // the base appears under the thumb
        aim(x, y);
      }
    }
    holds.set(id, h);
    return h.role;
  };
  T.drag = function (id, x, y) {
    const h = holds.get(id);
    if (h && h.role === 'stick') aim(x, y);
  };
  T.release = function (id) {
    const h = holds.get(id);
    holds.delete(id);
    if (h && h.role === 'stick') { T.stick.id = null; T.ax = 0; T.ay = 0; }
    return h ? h.role : null;
  };
  /** drop every finger (the page lost focus, or the scene changed under the thumbs) */
  T.clear = function () { holds.clear(); T.stick.id = null; T.ax = 0; T.ay = 0; };

  /* ----------------------------------------------------------- per tick */
  T.poll = function () {
    if (T.stick.id !== null && !padOn()) T.clear();
    for (const b of BTNS) {
      const st = T.btn[b.act];
      let held = false;
      for (const h of holds.values()) if (h.role === 'btn' && h.act === b.act) { held = true; break; }
      const was = st.down;
      st.pressed = tapped.has(b.act);
      st.down = held || st.pressed;
      st.released = was && !st.down;
      if (flash[b.act] > 0) flash[b.act]--;
    }
  };
  T.endFrame = function () { tapped.clear(); T.pax = T.ax; T.pay = T.ay; };

  const DIRS = { left: [-1, 'ax'], right: [1, 'ax'], up: [-1, 'ay'], down: [1, 'ay'] };
  T.down = function (action) {
    const d = DIRS[action];
    if (d) return T[d[1]] * d[0] > 0.45;
    const st = T.btn[action]; return !!(st && st.down);
  };
  T.pressed = function (action) {
    const d = DIRS[action];
    if (d) return T[d[1]] * d[0] > 0.5 && T['p' + d[1]] * d[0] <= 0.5;
    const st = T.btn[action]; return !!(st && st.pressed);
  };
  /** the touch controls are worth drawing (and explaining) on this device */
  T.visible = function () { return T.seen || T.coarse; };

  /* ------------------------------------------------------------- drawing */
  function disc(ctx, x, y, r, fill, lo, ink) {
    ctx.beginPath(); ctx.arc(x, y, r + ink, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    if (lo) { // flat cel shade: the lower crescent away from the light
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
      ctx.beginPath(); ctx.arc(x + r * 0.16, y + r * 0.24, r, 0, Math.PI * 2); ctx.arc(x - r * 0.1, y - r * 0.2, r * 1.02, 0, Math.PI * 2, true);
      ctx.fillStyle = lo; ctx.fill('evenodd'); ctx.restore();
    }
  }
  function drawStick(ctx) {
    const s = T.stick, live = s.id !== null;
    const bx = live ? s.ox : STICK.hx, by = live ? s.oy : STICK.hy;
    const kx = live ? s.kx : bx, ky = live ? s.ky : by;
    ctx.save();
    ctx.globalAlpha = live ? 0.92 : 0.6;
    // the well: a dark socket with an ink rim and four notches
    ctx.beginPath(); ctx.arc(bx, by, STICK.r + 22, 0, Math.PI * 2); ctx.fillStyle = 'rgba(20,13,15,0.5)'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(bx, by, STICK.r + 10, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(239,226,194,0.32)'; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, cx = bx + Math.cos(a) * (STICK.r + 2), cy = by + Math.sin(a) * (STICK.r + 2);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -10); ctx.lineTo(-5, 10); ctx.closePath();
      ctx.fillStyle = 'rgba(239,226,194,0.55)'; ctx.fill(); ctx.restore();
    }
    // the knob: a riveted pommel cap
    ctx.beginPath(); ctx.ellipse(kx + 4, ky + 9, STICK.knob + 4, STICK.knob * 0.8, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(14,9,10,0.35)'; ctx.fill();
    disc(ctx, kx, ky, STICK.knob, '#e9d9b4', '#c2a877', 7);
    ctx.beginPath(); ctx.arc(kx, ky, STICK.knob * 0.52, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(36,24,26,0.55)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(kx - STICK.knob * 0.34, ky - STICK.knob * 0.4, STICK.knob * 0.2, STICK.knob * 0.1, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,235,0.7)'; ctx.fill();
    ctx.restore();
    if (!live) RR.Text.draw(ctx, 'MOVE', bx, by + STICK.r + 66, 26, { align: 'center', fill: '#efe2c2', alpha: 0.8 });
  }
  function pauseIcon(ctx, x, y, s) {
    for (const dx of [-0.2, 0.2]) {
      ctx.beginPath(); RR.UI.rrect(ctx, x + dx * s - s * 0.1, y - s * 0.3, s * 0.2, s * 0.6, s * 0.05);
      ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#efe2c2'; ctx.fill();
    }
  }
  function drawBtn(ctx, b) {
    const st = T.btn[b.act], on = st.down || flash[b.act] > 0, sc = on ? 0.9 : 1;
    ctx.save();
    ctx.translate(b.x, b.y); ctx.scale(sc, sc);
    ctx.globalAlpha = on ? 0.97 : 0.8;
    ctx.beginPath(); ctx.ellipse(5, b.r * 0.16, b.r + 6, b.r * 0.92, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(14,9,10,0.35)'; ctx.fill();
    disc(ctx, 0, 0, b.r, on ? '#ffe7a6' : b.col, on ? '#d9a344' : b.lo, b.r > 60 ? 8 : 6);
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.84, Math.PI * 1.08, Math.PI * 1.62); ctx.lineWidth = b.r * 0.07; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,250,235,0.45)'; ctx.stroke();
    if (b.icon === 'pause') pauseIcon(ctx, 0, 0, b.r * 1.1);
    else RR.Icons.draw(ctx, b.icon, 0, 4, b.r * 1.25);
    ctx.restore();
    if (b.label) RR.Text.draw(ctx, b.label, b.x, b.y + b.r + 52, 26, { align: 'center', fill: '#efe2c2', alpha: 0.85 });
  }
  /** the stick and buttons, for a scene whose touchPad() is on */
  T.draw = function (ctx) {
    if (!T.visible() || !padOn()) return;
    drawStick(ctx);
    for (const b of BTNS) drawBtn(ctx, b);
  };

  T.init = function () {
    try { T.coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); } catch (e) { T.coarse = false; }
  };
  return T;
})();

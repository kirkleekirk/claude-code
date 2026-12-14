/* Rampart Rumble — input: keyboard (two shared-keyboard schemes), Gamepad API (standard
   mapping, hot-plug), mouse (Lab/menus), touch (RR.Touch: taps drive the mouse; a stick and
   buttons in play), per-tick edge detection that never drops taps, rebindable action maps,
   menu navigation with key-repeat, and player/device slots. */
'use strict';

RR.Input = (function () {
  const ACTIONS = ['up', 'down', 'left', 'right', 'light', 'heavy', 'jump', 'magicA', 'magicB', 'guard', 'use', 'emote', 'pause'];
  const DEFAULT_BINDS = {
    A: {
      up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
      light: ['KeyJ'], heavy: ['KeyK'], jump: ['Space'], magicA: ['KeyU'], magicB: ['KeyI'],
      guard: ['KeyL'], use: ['KeyE'], emote: ['KeyQ'], pause: ['Escape'], join: ['Enter'],
    },
    B: {
      up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
      light: ['Numpad1', 'Period'], heavy: ['Numpad2', 'Slash'], jump: ['Numpad0', 'ShiftRight'],
      magicA: ['Numpad4', 'Semicolon'], magicB: ['Numpad5', 'Quote'], guard: ['Numpad3', 'ControlRight'],
      use: ['Numpad6', 'Comma'], emote: ['Numpad7', 'BracketRight'], pause: ['NumpadAdd', 'Backspace'], join: ['NumpadEnter', 'Backslash'],
    },
    pad: {
      up: [12], down: [13], left: [14], right: [15],
      light: [2], heavy: [3], jump: [0], magicA: [1], magicB: [5], guard: [4, 7], use: [6], emote: [8], pause: [9], join: [9],
    },
  };
  let binds = JSON.parse(JSON.stringify(DEFAULT_BINDS));

  const keysDown = new Set(), tapped = new Set(), prevKeys = new Set();
  const kbState = new Map(); // code -> {down, pressed, released}
  const pads = [null, null, null, null];
  /* pressed/released hold for one tick (update code); clicked holds until the next render has drawn,
     because widgets test clicks while drawing and a slow frame can run several ticks first */
  const mouse = { x: 0, y: 0, down: false, pressed: false, released: false, clicked: false, wheel: 0, _p: false, _r: false, moved: false, touch: false };
  let anyPressedCode = null, lastKeyEvent = null;
  const listeners = [];

  function key(code) { return kbState.get(code) || NONE; }
  const NONE = { down: false, pressed: false, released: false };

  /* ---------------------------------------------------------------- devices */
  const devices = {
    kbA: { id: 'kbA', type: 'kb', scheme: 'A', label: 'Keyboard (WASD)' },
    kbB: { id: 'kbB', type: 'kb', scheme: 'B', label: 'Keyboard (Arrows)' },
    pad0: { id: 'pad0', type: 'pad', index: 0, label: 'Gamepad 1' },
    pad1: { id: 'pad1', type: 'pad', index: 1, label: 'Gamepad 2' },
    pad2: { id: 'pad2', type: 'pad', index: 2, label: 'Gamepad 3' },
    pad3: { id: 'pad3', type: 'pad', index: 3, label: 'Gamepad 4' },
    touch: { id: 'touch', type: 'touch', label: 'Touch' },
  };
  /** a device that can be read right now: pads must be plugged in, touch must have been touched */
  function live(d) { return d.type === 'pad' ? !!pads[d.index] : d.type === 'touch' ? RR.Touch.seen : true; }

  function padBtn(p, i) { return p && p.buttons[i] ? p.buttons[i] : NONE; }
  function devDown(dev, action) {
    if (!dev) return false;
    if (dev.type === 'touch') return RR.Touch.down(action);
    if (dev.type === 'kb') {
      const list = binds[dev.scheme][action]; if (!list) return false;
      for (const c of list) if (key(c).down) return true;
      return false;
    }
    const p = pads[dev.index]; if (!p) return false;
    const list = binds.pad[action] || [];
    for (const b of list) if (padBtn(p, b).down) return true;
    if (action === 'left') return p.ax < -0.45; if (action === 'right') return p.ax > 0.45;
    if (action === 'up') return p.ay < -0.45; if (action === 'down') return p.ay > 0.45;
    return false;
  }
  function devPressed(dev, action) {
    if (!dev) return false;
    if (dev.type === 'touch') return RR.Touch.pressed(action);
    if (dev.type === 'kb') {
      const list = binds[dev.scheme][action]; if (!list) return false;
      for (const c of list) if (key(c).pressed) return true;
      return false;
    }
    const p = pads[dev.index]; if (!p) return false;
    const list = binds.pad[action] || [];
    for (const b of list) if (padBtn(p, b).pressed) return true;
    if (action === 'left') return p.ax < -0.5 && p.pax >= -0.5; if (action === 'right') return p.ax > 0.5 && p.pax <= 0.5;
    if (action === 'up') return p.ay < -0.5 && p.pay >= -0.5; if (action === 'down') return p.ay > 0.5 && p.pay <= 0.5;
    return false;
  }
  function devAxis(dev, out) {
    out.x = 0; out.y = 0;
    if (!dev) return out;
    if (dev.type === 'touch') { out.x = RR.Touch.ax; out.y = RR.Touch.ay; return out; }
    if (dev.type === 'pad') {
      const p = pads[dev.index];
      if (p) {
        let x = p.ax, y = p.ay; const m = Math.hypot(x, y);
        if (m < 0.22) { x = 0; y = 0; } else { const k = Math.min(1, (m - 0.22) / 0.7) / m; x *= k; y *= k; }
        out.x = x; out.y = y;
      }
    }
    if (devDown(dev, 'left')) out.x = -1; if (devDown(dev, 'right')) out.x = 1;
    if (devDown(dev, 'up')) out.y = -1; if (devDown(dev, 'down')) out.y = 1;
    if (out.x && out.y && dev.type === 'kb') { out.x *= 0.7071; out.y *= 0.7071; }
    return out;
  }

  /* ---------------------------------------------------------------- players */
  const players = [null, null, null, null];
  function assign(slot, devId) { players[slot] = { slot, dev: devices[devId], devId }; return players[slot]; }
  function unassign(slot) { players[slot] = null; }
  function slotOfDevice(devId) { for (const p of players) if (p && p.devId === devId) return p.slot; return -1; }
  /** devices that pressed "join" this tick and are not yet assigned */
  function joinRequests() {
    const out = [];
    for (const id in devices) {
      const d = devices[id];
      if (!live(d)) continue;
      if (slotOfDevice(id) >= 0) continue;
      if (devPressed(d, 'join')) out.push(id);
    }
    return out;
  }
  function anyDevicePressed(action) {
    for (const id in devices) { const d = devices[id]; if (!live(d)) continue; if (devPressed(d, action)) return id; }
    return null;
  }

  /* ------------------------------------------------------------ menu input */
  const menu = { up: false, down: false, left: false, right: false, confirm: false, back: false, any: false, dev: null };
  const rep = { dir: null, t: 0 };
  function computeMenu() {
    const dirs = ['up', 'down', 'left', 'right'];
    let held = null, fresh = null;
    for (const id in devices) {
      const d = devices[id]; if (!live(d)) continue;
      for (const dir of dirs) {
        if (devPressed(d, dir)) { fresh = dir; menu.dev = id; }
        if (devDown(d, dir)) held = held || dir;
      }
    }
    for (const dir of dirs) menu[dir] = false;
    if (fresh) { menu[fresh] = true; rep.dir = fresh; rep.t = 0; }
    else if (held && held === rep.dir) { rep.t++; if (rep.t > 18 && (rep.t - 18) % 5 === 0) menu[held] = true; }
    else { rep.dir = held; rep.t = 0; }
    menu.confirm = !!(key('Enter').pressed || key('Space').pressed || key('KeyJ').pressed || key('NumpadEnter').pressed || anyPad(0) || anyPad(9));
    menu.back = !!(key('Escape').pressed || key('KeyK').pressed || key('Backspace').pressed || anyPad(1));
    menu.any = !!anyPressedCode || anyPadAny();
  }
  function anyPad(b) { for (const p of pads) if (p && padBtn(p, b).pressed) return true; return false; }
  function anyPadAny() { for (const p of pads) if (p) for (const b of p.buttons) if (b.pressed) return true; return false; }

  /* --------------------------------------------------------------- polling */
  function poll() {
    // keyboard edges; taps (down+up within one tick) still register as pressed
    anyPressedCode = null;
    for (const st of kbState.values()) { st.pressed = false; st.released = false; st.down = false; }
    const touch = c => { let st = kbState.get(c); if (!st) kbState.set(c, st = { down: false, pressed: false, released: false }); return st; };
    for (const c of keysDown) touch(c).down = true;
    for (const c of tapped) { const st = touch(c); st.down = true; st.pressed = true; anyPressedCode = c; }
    for (const c of prevKeys) if (!keysDown.has(c)) touch(c).released = true;
    RR.Touch.poll();
    // gamepads
    const gp = readPads();
    for (let i = 0; i < 4; i++) {
      const g = gp[i];
      if (!g || !g.connected) { if (pads[i]) { pads[i] = null; onPadChange(i, false); } continue; }
      let p = pads[i];
      if (!p) { p = pads[i] = { buttons: [], ax: 0, ay: 0, pax: 0, pay: 0, id: g.id }; onPadChange(i, true); }
      for (let b = 0; b < g.buttons.length; b++) {
        const v = g.buttons[b]; const down = typeof v === 'object' ? (v.pressed || v.value > 0.5) : v > 0.5;
        const st = p.buttons[b] || (p.buttons[b] = { down: false, pressed: false, released: false });
        st.pressed = down && !st.down; st.released = !down && st.down; st.down = down;
      }
      p.pax = p.ax; p.pay = p.ay; p.ax = g.axes[0] || 0; p.ay = g.axes[1] || 0;
    }
    mouse.pressed = mouse._p; mouse.released = mouse._r;
    if (mouse._p) mouse.clicked = true;
    computeMenu();
  }
  /* a page in a frame without the gamepad permission throws here: carry on without pads */
  let padsOK = true;
  function readPads() {
    if (!padsOK || !navigator.getGamepads) return [];
    try { return navigator.getGamepads() || []; } catch (e) { padsOK = false; return []; }
  }
  /** after a render: the widgets have had their chance at this click */
  function afterRender() { mouse.clicked = false; }
  function endFrame() {
    RR.Touch.endFrame();
    prevKeys.clear(); for (const c of keysDown) prevKeys.add(c);
    tapped.clear(); mouse._p = false; mouse._r = false; mouse.wheel = 0; mouse.moved = false;
  }
  function onPadChange(i, connected) { for (const l of listeners) l(i, connected); }

  function init() {
    window.addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Backspace' || e.code === 'Quote' || e.code === 'Slash') e.preventDefault();
      if (!e.repeat) { keysDown.add(e.code); tapped.add(e.code); }
      lastKeyEvent = e.code;
      RR.Audio && RR.Audio.unlock();
    });
    window.addEventListener('keyup', e => { keysDown.delete(e.code); });
    window.addEventListener('blur', () => { keysDown.clear(); RR.Touch.clear(); });
    const cv = RR.Render.canvas;
    // a browser follows a tap with emulated mouse events: ignore them, the pointer events below already counted it
    let touchT = -1e9;
    const ghost = () => performance.now() - touchT < 900;
    const mpos = e => { const [x, y] = RR.Render.toLogical(e.clientX, e.clientY); mouse.x = x; mouse.y = y; mouse.moved = true; };
    window.addEventListener('mousemove', e => { if (!ghost()) mpos(e); });
    window.addEventListener('mousedown', e => { if (ghost()) return; mpos(e); mouse.down = true; mouse._p = true; mouse.touch = false; RR.Audio && RR.Audio.unlock(); });
    window.addEventListener('mouseup', e => { if (ghost()) return; mpos(e); mouse.down = false; mouse._r = true; });
    window.addEventListener('wheel', e => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
    window.addEventListener('gamepadconnected', () => RR.Audio && RR.Audio.unlock());
    // fingers and pens: the stick and buttons in play, taps everywhere else. A tap clicks when the
    // finger lifts, and only if it did not travel: a swipe over a list scrolls it and presses nothing
    let tapId = null, tapX = 0, tapY = 0, tapDrag = false;
    const finger = e => e.pointerType === 'touch' || e.pointerType === 'pen';
    window.addEventListener('pointerdown', e => {
      if (!finger(e)) return;
      e.preventDefault(); touchT = performance.now();
      const [x, y] = RR.Render.toLogical(e.clientX, e.clientY);
      if (RR.Touch.press(e.pointerId, x, y) === 'tap' && tapId === null) {
        tapId = e.pointerId; tapX = x; tapY = y; tapDrag = false;
        mouse.x = x; mouse.y = y; mouse.moved = true; mouse.down = true; mouse.touch = true;
      }
      RR.Audio && RR.Audio.unlock();
    }, { passive: false });
    window.addEventListener('pointermove', e => {
      if (!finger(e)) return;
      touchT = performance.now();
      const [x, y] = RR.Render.toLogical(e.clientX, e.clientY);
      RR.Touch.drag(e.pointerId, x, y);
      if (e.pointerId === tapId) { mouse.x = x; mouse.y = y; mouse.moved = true; if (Math.hypot(x - tapX, y - tapY) > 30) tapDrag = true; }
    });
    const lift = e => {
      if (!finger(e)) return;
      touchT = performance.now();
      RR.Touch.release(e.pointerId);
      if (e.pointerId === tapId) { tapId = null; mouse.down = false; mouse._r = true; if (!tapDrag && e.type === 'pointerup') mouse._p = true; }
      RR.Audio && RR.Audio.unlock(); // a finger's release is the gesture that may start audio
    };
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    cv.addEventListener('contextmenu', e => e.preventDefault()); // a long press on the stick must not open a menu
    RR.Touch.init();
  }

  /** rebinding: capture the next key / pad button */
  function lastCode() { return anyPressedCode; }
  function lastPadButton() {
    for (const p of pads) if (p) for (let b = 0; b < p.buttons.length; b++) if (p.buttons[b].pressed) return b;
    return -1;
  }
  function setBinds(b) { binds = b; }
  function resetBinds() { binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); return binds; }

  return {
    ACTIONS, DEFAULT_BINDS, get binds() { return binds; }, setBinds, resetBinds,
    init, poll, endFrame, afterRender, key, mouse, menu, devices, live, pads, players, assign, unassign, slotOfDevice,
    joinRequests, anyDevicePressed, devDown, devPressed, devAxis, lastCode, lastPadButton,
    onPad(fn) { listeners.push(fn); }, get lastKeyEvent() { return lastKeyEvent; },
  };
})();

/* THE JUPITER 2011 INCIDENT — boot, main loop, input (mouse / keyboard / touch), pause and the title screen. */
(function () {
  'use strict';
  const JI = window.JI;
  const U = JI.util;
  const $ = (id) => document.getElementById(id);
  const M = (JI.main = { paused: false, booted: false, ready: false });
  let ui, S, G, AU, eng, game;

  // ------------------------------------------------------------------ input state
  let keys = {};
  let mdx = 0, mdy = 0; // mouse movement since last frame
  let dragging = false; // fallback mouse-look when pointer lock is unavailable
  const touch = { mx: 0, my: 0, lookDX: 0, lookDY: 0, run: false };
  const IDLE = { lookX: 0, lookY: 0, moveX: 0, moveY: 0, sprint: false };

  const locked = () => document.pointerLockElement === game;
  M.lock = function () {
    if (!game || locked() || ui.touch || !game.requestPointerLock) return;
    try {
      const r = game.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch (e) {
      /* not allowed here (iframe sandbox etc.): drag-to-look still works */
    }
  };
  M.unlock = function () {
    if (!locked()) return;
    M.intentionalUnlock = true;
    document.exitPointerLock();
  };

  function readInput(dt) {
    if (M.override) return M.override(dt); // automated playtests drive input through this
    const s = JI.settings.sens;
    const inv = JI.settings.invertY ? -1 : 1;
    let lookX = mdx * 0.0026 * s + touch.lookDX * 0.0062 * s;
    let lookY = (-mdy * 0.25 * s - touch.lookDY * 0.42 * s) * inv;
    mdx = mdy = 0;
    touch.lookDX = touch.lookDY = 0;
    if (keys.ArrowLeft) lookX -= 2.4 * dt;
    if (keys.ArrowRight) lookX += 2.4 * dt;
    let moveX = touch.mx, moveY = touch.my;
    if (keys.KeyW || keys.ArrowUp) moveY += 1;
    if (keys.KeyS || keys.ArrowDown) moveY -= 1;
    if (keys.KeyA) moveX -= 1;
    if (keys.KeyD) moveX += 1;
    return { lookX, lookY, moveX, moveY, sprint: !!(keys.ShiftLeft || keys.ShiftRight) || touch.run };
  }

  // ------------------------------------------------------------------ actions
  const choiceOpen = () => !ui.els.choice.classList.contains('hidden');
  function act() {
    if (ui.hasModal()) {
      ui.advance();
      return;
    }
    if (M.paused || G.mode !== 'play') return;
    const u = eng.findUse();
    if (u) u.act();
  }
  function toggleFlash() {
    const p = eng.player;
    if (!p.hasFlash || G.mode !== 'play') return;
    p.flashOn = !p.flashOn;
    AU.flashClick(p.flashOn);
  }
  function fire() {
    if (G.mode !== 'play' || M.paused) return;
    if (eng.player.hasGun) G.fire();
    else act();
  }

  // ------------------------------------------------------------------ pause
  function chapterName() {
    const t = ['', 'The Keystone', 'Kies Kies Kies', 'What Is That', 'Laughing*', 'I GOT A GUN!', "Seat's Saved"][G.ch] || '';
    return G.ch <= 5 ? 'Chapter ' + G.ch + ' · ' + t : t;
  }
  function showPause() {
    ui.pauseMenu({
      resume: M.resume,
      restart: () => {
        M.paused = false;
        S.start(G.ch, G.cp);
      },
      settings: () => ui.settingsMenu(ui.els.pause, showPause),
      quit: () => {
        M.paused = false;
        M.toTitle();
      },
      gun: eng.player.hasGun,
      sub: chapterName(),
    });
  }
  M.pause = function () {
    if (M.paused || !M.booted) return;
    if (G.mode !== 'play' && G.mode !== 'cutscene') return;
    M.paused = true;
    keys = {};
    dragging = false;
    M.unlock();
    AU.setHeartbeat(0);
    showPause();
  };
  M.resume = function () {
    if (!M.paused) return;
    M.paused = false;
    ui.closeMenu();
    M.lock();
  };

  // ------------------------------------------------------------------ title screen
  M.toTitle = function () {
    G.cancelRun();
    M.paused = false;
    G.setMode('title');
    ui.showHud(false);
    ui.resetStatus({});
    ui.fadeNow(1);
    eng.load(JI.maps.ship(), { x: 31.0, y: 7.5, a: 0 });
    Object.assign(eng.player, { flashOn: false, hasFlash: false, hasGun: false, camZBase: 0.6, speedMul: 1, god: true });
    eng.triggers = [];
    eng.viewModel = null;
    eng.lookTarget = null;
    eng.forceDark = false;
    eng.flashPower = 0;
    eng.world.useLabels = {};
    G.prop('seat', 33.9, 4.6, { scale: 0.022 });
    G.prop('seat', 33.9, 10.4, { scale: 0.022 });
    AU.setHeartbeat(0);
    AU.ambient('ship');
    AU.playMusic('title', 1.5);
    ui.fade(0, 1.6);
    showTitle();
  };
  function showTitle() {
    const sv = JI.save;
    const can = sv.lastCh >= 1 && sv.lastCh <= 5;
    const found = (sv.endings || []).length;
    let note = 'A fan-made horror parody of the "Jupiter Incident 2011" meme. Headphones recommended.';
    if (sv.finished) note += '<br>Endings found: ' + found + ' / 2 · Snacks: ' + sv.snacks.length + ' / ' + S.SNACK_TOTAL;
    ui.titleMenu({
      cont: can ? () => S.start(sv.lastCh, sv.lastCp || 0) : null,
      contLabel: can ? 'Continue · Chapter ' + sv.lastCh : '',
      play: () => S.newGame(),
      chapters: () => ui.chaptersMenu(S.chapterList(), showTitle),
      settings: () => ui.settingsMenu(null, showTitle),
      credits: async () => {
        ui.closeMenu();
        G.setMode('credits');
        await S.rollCredits();
        if (G.mode !== 'credits') return;
        G.setMode('title');
        AU.playMusic('title', 1.5);
        showTitle();
      },
      note,
    });
  }

  // ------------------------------------------------------------------ HUD + debug
  function hud(mode) {
    const show = M.booted && !M.paused && !!eng.world && (mode === 'play' || mode === 'cutscene' || mode === 'choice');
    ui.showHud(show);
    const tEl = ui.els.touch;
    if (tEl) tEl.classList.toggle('hidden', !(ui.touch && show));
    if (!show) return;
    const p = eng.player;
    const use = mode === 'play' ? eng.findUse() : null;
    ui.prompt(use ? use.label : '');
    let compass = null;
    const t = G.target;
    if (t && mode === 'play' && Math.hypot(t.x - p.x, t.y - p.y) > 2.4) compass = U.angDiff(p.a, Math.atan2(t.y - p.y, t.x - p.x));
    ui.hud({
      battery: p.battery, hasFlash: p.hasFlash, stamina: p.stamina, hp: p.hp, maxHp: p.maxHp, showHp: p.hasGun,
      hasGun: p.hasGun, ammo: p.ammo, reserve: p.reserve, reloading: p.reloadT > 0,
      snacks: JI.save.snacks.length, snackTotal: S.SNACK_TOTAL, crosshair: mode === 'play', compass,
    });
  }
  let fpsN = 0, fpsT = 0, fps = 0;
  function debugOverlay(dt) {
    fpsN++;
    fpsT += dt;
    if (fpsT > 0.5) {
      fps = Math.round(fpsN / fpsT);
      fpsN = 0;
      fpsT = 0;
    }
    if (!eng.world) return;
    const p = eng.player, c = eng.ctx;
    c.fillStyle = 'rgba(0,0,0,.6)';
    c.fillRect(0, 0, 170, 22);
    c.fillStyle = '#7f7';
    c.font = '8px monospace';
    c.fillText(fps + 'fps ' + G.mode + ' ch' + G.ch + '.' + G.cp + (p.god ? ' god' : '') + (p.noclip ? ' noclip' : ''), 3, 9);
    c.fillText(p.x.toFixed(2) + ',' + p.y.toFixed(2) + ' a' + Math.round((p.a * 180) / Math.PI) + ' ' + eng.world.name, 3, 19);
  }

  // ------------------------------------------------------------------ main loop
  let last = 0, titleT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000));
    last = now;
    if (!M.booted) return;
    const mode = G.mode;
    if (M.paused) {
      readInput(dt);
      G.tickWaiters();
    } else if (mode === 'title') {
      readInput(dt);
      titleT += dt;
      const p = eng.player;
      p.a = Math.sin(titleT * 0.09) * 0.3;
      p.pitch = 5 + Math.sin(titleT * 0.16) * 3;
      eng.update(dt, IDLE);
      eng.render();
    } else if ((mode === 'play' || mode === 'cutscene' || mode === 'choice') && eng.world) {
      const input = readInput(dt);
      G.time += dt;
      eng.update(dt, input);
      S.tick(dt);
      eng.render();
    } else {
      readInput(dt);
      G.tickWaiters();
    }
    hud(mode);
    ui.grain();
    if (JI.DEBUG) debugOverlay(dt);
  }

  // ------------------------------------------------------------------ keyboard / mouse
  function onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) e.preventDefault();
    if (!M.booted) {
      if (code === 'Enter' || code === 'Space' || code === 'KeyE') boot();
      return;
    }
    const press = code === 'KeyE' || code === 'Space' || code === 'Enter' || code === 'NumpadEnter';
    if (e.repeat && (press || code === 'KeyF' || code === 'KeyR')) return;
    keys[code] = true;
    if (ui.key(e)) return;
    if (code === 'Escape' || code === 'KeyP') {
      if (M.paused) M.resume();
      else M.pause();
      return;
    }
    if (press) return act();
    if (M.paused || G.mode !== 'play') return;
    if (code === 'KeyF') toggleFlash();
    else if (code === 'KeyR') G.reload();
    else if (JI.DEBUG && code === 'KeyN') eng.player.noclip = !eng.player.noclip;
    else if (JI.DEBUG && code === 'KeyG') G.god = eng.player.god = !eng.player.god;
    else if (JI.DEBUG && code === 'KeyK') S.complete(G.ch);
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }
  function onMouseDown(e) {
    if (!M.booted || e.button === 2) return;
    if (e.target.closest && e.target.closest('button, input, .tog, #touch')) return;
    if (M.paused || ui.menuOpen() || choiceOpen()) return;
    if (!locked()) dragging = true;
    if (ui.hasModal()) {
      ui.advance();
      M.lock();
      return;
    }
    if (G.mode === 'play') {
      if (!locked() && !ui.touch) M.lock();
      if (locked()) fire();
    } else if (G.mode === 'cutscene') M.lock();
  }
  function onMouseMove(e) {
    if (locked() || (dragging && !ui.touch)) {
      mdx += e.movementX || 0;
      mdy += e.movementY || 0;
    }
  }

  // ------------------------------------------------------------------ touch
  let stickId = null, stickCx = 0, stickCy = 0, stickR = 40;
  const looks = {};
  function onTouchStart(e) {
    ui.touch = true;
    for (const t of e.changedTouches) {
      const el = document.elementFromPoint(t.clientX, t.clientY);
      if (el && el.closest('button, input, .tog')) continue;
      e.preventDefault();
      if (!M.booted) {
        boot();
        continue;
      }
      const tb = el && el.closest('.tb');
      if (tb) {
        touchButton(tb);
        continue;
      }
      const st = el && el.closest('.stick');
      if (st) {
        const r = st.getBoundingClientRect();
        stickId = t.identifier;
        stickCx = r.left + r.width / 2;
        stickCy = r.top + r.height / 2;
        stickR = r.width / 2;
        moveStick(t);
        continue;
      }
      looks[t.identifier] = { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t: performance.now() };
    }
  }
  function moveStick(t) {
    let dx = (t.clientX - stickCx) / stickR, dy = (t.clientY - stickCy) / stickR;
    const l = Math.hypot(dx, dy);
    if (l > 1) {
      dx /= l;
      dy /= l;
    }
    touch.mx = Math.abs(dx) < 0.18 ? 0 : dx;
    touch.my = Math.abs(dy) < 0.18 ? 0 : -dy;
    const knob = ui.els.touch.querySelector('.stick i');
    knob.style.transform = 'translate(' + dx * stickR * 0.6 + 'px,' + dy * stickR * 0.6 + 'px)';
  }
  function onTouchMove(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        e.preventDefault();
        moveStick(t);
      } else if (looks[t.identifier]) {
        e.preventDefault();
        const L = looks[t.identifier];
        touch.lookDX += t.clientX - L.x;
        touch.lookDY += t.clientY - L.y;
        L.x = t.clientX;
        L.y = t.clientY;
      }
    }
  }
  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        stickId = null;
        touch.mx = touch.my = 0;
        ui.els.touch.querySelector('.stick i').style.transform = '';
      } else if (looks[t.identifier]) {
        const L = looks[t.identifier];
        delete looks[t.identifier];
        // a quick tap advances dialogue / interacts
        if (performance.now() - L.t < 280 && Math.hypot(t.clientX - L.sx, t.clientY - L.sy) < 12 && !ui.menuOpen() && !choiceOpen()) act();
      }
    }
  }
  function touchButton(tb) {
    if (tb.classList.contains('use')) act();
    else if (tb.classList.contains('light')) toggleFlash();
    else if (tb.classList.contains('fire')) {
      if (ui.hasModal()) ui.advance();
      else fire();
    } else if (tb.classList.contains('reload')) G.reload();
    else if (tb.classList.contains('run')) {
      touch.run = !touch.run;
      tb.classList.toggle('on', touch.run);
    } else if (tb.classList.contains('pause')) M.pause();
  }

  // ------------------------------------------------------------------ boot
  function boot() {
    if (!M.ready || M.booted) return;
    M.booted = true;
    AU.init();
    AU.setVolume(JI.settings.vol);
    $('boot').classList.add('hidden');
    const ch = parseInt(JI.params.get('ch'), 10);
    if (ch >= 1 && ch <= 6) {
      S.start(ch, parseInt(JI.params.get('cp'), 10) || 0);
      M.lock();
    } else M.toTitle();
  }
  function init() {
    ui = JI.ui;
    S = JI.story;
    G = JI.game;
    AU = JI.audio;
    game = $('game');
    ui.init();
    ui.touch = JI.params.has('touch') || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    const bootEl = $('boot');
    // let the boot screen paint first, then build every texture, sprite and portrait
    setTimeout(() => {
      try {
        JI.art.build();
      } catch (err) {
        bootEl.querySelector('.c').textContent = 'FAILED TO BUILD ART: ' + err.message;
        throw err;
      }
      ui.initArt();
      eng = M.eng = new JI.Engine($('view'));
      S.bindEngine(eng);
      G.onMode = (m) => {
        if (m === 'dead' || m === 'choice' || m === 'title' || m === 'credits') M.unlock();
      };
      bootEl.querySelector('.c').textContent = ui.touch ? 'TAP TO PLAY THE TAPE' : 'CLICK TO PLAY THE TAPE';
      M.ready = true;
      requestAnimationFrame(frame);
      if (JI.params.has('autostart')) boot();
    }, 40);

    bootEl.addEventListener('click', boot);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    game.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', () => (dragging = false));
    game.addEventListener('contextmenu', (e) => e.preventDefault());
    game.addEventListener('touchstart', onTouchStart, { passive: false });
    game.addEventListener('touchmove', onTouchMove, { passive: false });
    game.addEventListener('touchend', onTouchEnd);
    game.addEventListener('touchcancel', onTouchEnd);
    // grab the mouse again after any menu button that drops you back into the game
    document.addEventListener(
      'click',
      (e) => {
        if (!e.target.closest || !e.target.closest('#game button')) return;
        setTimeout(() => {
          if (!M.paused && ['cutscene', 'play', 'card', 'transcript'].includes(G.mode)) M.lock();
        }, 0);
      },
      true
    );
    document.addEventListener('pointerlockchange', () => {
      if (locked()) return;
      dragging = false;
      if (M.intentionalUnlock) {
        M.intentionalUnlock = false;
        return;
      }
      M.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) M.pause();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

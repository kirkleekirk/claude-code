/* Rampart Rumble — app shell: canvas scaling (letterbox + DPR), fixed 60 Hz loop with
   render interpolation, scene stack with iris-wipe transitions, time scale, blur pause. */
'use strict';

RR.Render = (function () {
  const R = {
    canvas: null, ctx: null, scale: 1, dpr: 1, pw: 0, ph: 0, ox: 0, oy: 0, cssW: 0, cssH: 0,
    init() {
      const cv = document.getElementById('game');
      R.canvas = cv; R.ctx = cv.getContext('2d', { alpha: false });
      window.addEventListener('resize', R.resize);
      R.resize();
    },
    resize() {
      const ww = window.innerWidth, wh = window.innerHeight;
      const s = Math.min(ww / RR.W, wh / RR.H);
      R.cssW = Math.floor(RR.W * s); R.cssH = Math.floor(RR.H * s);
      R.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cv = R.canvas;
      cv.style.width = R.cssW + 'px'; cv.style.height = R.cssH + 'px';
      cv.style.left = Math.floor((ww - R.cssW) / 2) + 'px'; cv.style.top = Math.floor((wh - R.cssH) / 2) + 'px';
      cv.width = Math.max(1, Math.round(R.cssW * R.dpr)); cv.height = Math.max(1, Math.round(R.cssH * R.dpr));
      R.pw = cv.width; R.ph = cv.height;
      R.scale = cv.width / RR.W;
      R.ox = (ww - R.cssW) / 2; R.oy = (wh - R.cssH) / 2;
      if (RR.Layer) RR.Layer.resize();
    },
    /** reset to the logical 1920×1080 transform */
    base(ctx = R.ctx) { ctx.setTransform(R.scale, 0, 0, R.scale, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; },
    /** convert a client mouse position to logical coordinates */
    toLogical(cx, cy) { return [(cx - R.ox) / R.cssW * RR.W, (cy - R.oy) / R.cssH * RR.H]; },
  };
  return R;
})();

/* Offscreen layer for alpha-composited characters (ghosts, onion skin, fades). */
RR.Layer = (function () {
  let cv = null, ctx = null;
  const L = {
    resize() { if (!cv) return; cv.width = RR.Render.pw; cv.height = RR.Render.ph; },
    begin() {
      if (!cv) { cv = document.createElement('canvas'); ctx = cv.getContext('2d'); L.resize(); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      RR.Render.base(ctx);
      return ctx;
    },
    end(target, alpha, comp) {
      target.save(); target.setTransform(1, 0, 0, 1, 0, 0); target.globalAlpha = alpha;
      if (comp) target.globalCompositeOperation = comp;
      target.drawImage(cv, 0, 0); target.restore();
    },
    get ctx() { return ctx; },
  };
  return L;
})();

RR.Time = { scale: 1, real: 0, frame: 0, slowmo: null, paused: false, fps: 60, frameMs: 0, updMs: 0, renMs: 0 };

/* ------------------------------------------------------------------ scenes */
RR.Scenes = (function () {
  const stack = [];
  const wipe = { t: 0, dur: 0, phase: 0, next: null, mode: null, cx: RR.W / 2, cy: RR.H / 2, color: RR.INK };
  const S = {
    stack,
    get top() { return stack[stack.length - 1]; },
    push(sc, arg) { stack.push(sc); sc.enter && sc.enter(arg); },
    pop() { const sc = stack.pop(); sc && sc.exit && sc.exit(); const t = S.top; t && t.resume && t.resume(); return sc; },
    replace(sc, arg) { while (stack.length) { const o = stack.pop(); o.exit && o.exit(); } S.push(sc, arg); },
    /** iris-wipe transition then replace (or push) */
    go(sc, arg, opts = {}) {
      if (wipe.phase) return;
      wipe.phase = 1; wipe.t = 0; wipe.dur = opts.dur || 26; wipe.next = [sc, arg]; wipe.mode = opts.push ? 'push' : 'replace';
      wipe.cx = opts.cx ?? RR.W / 2; wipe.cy = opts.cy ?? RR.H / 2;
      RR.Audio && RR.Audio.sfx('wipe');
    },
    get wiping() { return wipe.phase !== 0; },
    update() {
      // every scene in the stack may want an update (e.g. play scene under pause gets none)
      const top = S.top;
      if (top && top.update) top.update();
      if (wipe.phase) {
        wipe.t++;
        if (wipe.phase === 1 && wipe.t >= wipe.dur) {
          const [sc, arg] = wipe.next;
          if (wipe.mode === 'push') S.push(sc, arg); else S.replace(sc, arg);
          wipe.phase = 2; wipe.t = 0;
        } else if (wipe.phase === 2 && wipe.t >= wipe.dur) wipe.phase = 0;
      }
    },
    render(alpha) {
      const ctx = RR.Render.ctx;
      // draw from the lowest scene that is opaque
      let start = stack.length - 1;
      while (start > 0 && stack[start].overlay) start--;
      for (let i = start; i < stack.length; i++) { RR.Render.base(ctx); stack[i].render && stack[i].render(ctx, alpha); }
      if (wipe.phase) drawWipe(ctx);
    },
  };
  function drawWipe(ctx) {
    RR.Render.base(ctx);
    const u = RR.M.clamp01(wipe.t / wipe.dur);
    const k = wipe.phase === 1 ? 1 - RR.Ease.inCubic(u) : RR.Ease.outCubic(u);
    const maxR = Math.hypot(RR.W, RR.H);
    const r = maxR * k;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, RR.W, RR.H);
    if (r > 0.5) ctx.arc(wipe.cx, wipe.cy, r, 0, Math.PI * 2, true);
    ctx.fillStyle = wipe.color; ctx.fill('evenodd');
    // a thin gold ring on the iris edge
    if (r > 2 && r < maxR * 0.98) { ctx.beginPath(); ctx.arc(wipe.cx, wipe.cy, r, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = '#f5c531'; ctx.stroke(); }
    ctx.restore();
  }
  return S;
})();

/* -------------------------------------------------------------------- loop */
RR.App = (function () {
  let acc = 0, last = 0, running = false;
  const STEP = 1000 / 60;
  const fpsHist = new Float32Array(120); let fpsI = 0;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    let dt = now - last; last = now;
    if (dt > 250) dt = 250; // tab was hidden: don't spiral
    RR.Time.frameMs = dt;
    fpsHist[fpsI++ % 120] = dt;
    acc += dt;
    const t0 = performance.now();
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      RR.Input.poll();
      RR.Scenes.update();
      RR.Input.endFrame();
      RR.Time.frame++;
      acc -= STEP; steps++;
    }
    if (steps >= 5) acc = 0;
    const t1 = performance.now();
    RR.Scenes.render(acc / STEP);
    RR.Input.afterRender();
    const t2 = performance.now();
    RR.Time.updMs = RR.Time.updMs * 0.9 + (t1 - t0) * 0.1;
    RR.Time.renMs = RR.Time.renMs * 0.9 + (t2 - t1) * 0.1;
    RR.Time.real += dt / 1000;
  }
  const App = {
    /** opts.manual: don't run the RAF loop (automated tests drive App.step) */
    start(firstScene, arg, opts = {}) {
      RR.Render.init();
      RR.Input.init();
      if (RR.Settings) RR.Settings.load();
      if (RR.Audio) RR.Audio.init();
      RR.Scenes.replace(firstScene, arg);
      running = !opts.manual; last = performance.now();
      if (running) requestAnimationFrame(frame);
      window.addEventListener('blur', () => { const t = RR.Scenes.top; t && t.onBlur && t.onBlur(); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) { const t = RR.Scenes.top; t && t.onBlur && t.onBlur(); } });
    },
    /** deterministic stepping for tests: advance n ticks and render once */
    step(n = 1) {
      for (let i = 0; i < n; i++) { RR.Input.poll(); RR.Scenes.update(); RR.Input.endFrame(); RR.Time.frame++; }
      RR.Scenes.render(0);
      RR.Input.afterRender();
    },
    stop() { running = false; },
    avgFrameMs() { let s = 0; for (let i = 0; i < 120; i++) s += fpsHist[i]; return s / 120; },
    fpsHist,
  };
  return App;
})();

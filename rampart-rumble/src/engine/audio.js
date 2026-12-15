/* Rampart Rumble — WebAudio synthesis. No samples: every sound is built from oscillators,
   filtered noise and envelopes. Buses: sfx + music → compressor → master. The context is
   created on the first user input (browser autoplay rules) and suspended on window blur.
   Every recipe can also render into an OfflineAudioContext for automated level checks. */
'use strict';

RR.Audio = (function () {
  let ac = null, bus = null, noiseBuf = null;
  const last = {};

  function makeBus(c) {
    const master = c.createGain(), music = c.createGain(), sfx = c.createGain(), comp = c.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.12;
    sfx.connect(comp); music.connect(comp); comp.connect(master); master.connect(c.destination);
    return { master, music, sfx, comp };
  }
  function makeNoise(c) {
    const len = Math.floor(c.sampleRate * 1.2), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    let s = 22695477;
    for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
    return b;
  }

  /* ---------------------------------------------------------- primitives
     x = { c: AudioContext, out: AudioNode, t: start time, nb: noise buffer } */
  function env(g, t, a, hold, rel, peak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.max(0.001, a));
    if (hold > 0) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function tone(x, o) {
    const c = x.c, t = x.t + (o.at || 0), a = o.a || 0.002, hold = o.hold || 0;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || a + hold + o.dur));
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + a + hold + o.dur + 0.05); }
    env(g, t, a, hold, o.dur, o.gain || 0.3);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
    node.connect(g); g.connect(o.dest || x.out);
    osc.start(t); osc.stop(t + a + hold + o.dur + 0.05);
  }
  function noise(x, o) {
    const c = x.c, t = x.t + (o.at || 0), a = o.a || 0.002, hold = o.hold || 0;
    const src = c.createBufferSource(); src.buffer = x.nb; src.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || a + hold + o.dur));
    const g = c.createGain();
    env(g, t, a, hold, o.dur, o.gain || 0.3);
    src.connect(f); f.connect(g); g.connect(o.dest || x.out);
    src.start(t, (x.seed = ((x.seed || 0) + 0.37) % 1)); src.stop(t + a + hold + o.dur + 0.05);
  }
  /** a little formant "voice" for grunts and oofs */
  function voice(x, f0, f1, dur, formants, gain, at = 0) {
    const c = x.c, t = x.t + at;
    const osc = c.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); env(g, t, 0.012, 0.02, dur, gain);
    for (const fq of formants) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = 5; osc.connect(f); f.connect(g); }
    g.connect(x.out); osc.start(t); osc.stop(t + dur + 0.1);
  }

  /* ------------------------------------------------------------- recipes */
  const SFX = {
    swing(x, o) { noise(x, { f0: 480 * o.p, f1: 2500 * o.p, q: 1.5, a: 0.035, dur: 0.13, gain: 0.34, glide: 0.1 }); noise(x, { filter: 'highpass', f0: 3200, a: 0.02, dur: 0.07, gain: 0.05 }); },
    swingLight(x, o) { noise(x, { f0: 900 * o.p, f1: 3600 * o.p, q: 2, a: 0.015, dur: 0.09, gain: 0.26 }); },
    swingHeavy(x, o) { noise(x, { f0: 240 * o.p, f1: 1300 * o.p, q: 1.2, a: 0.07, dur: 0.24, gain: 0.46, glide: 0.2 }); tone(x, { f0: 90, f1: 60, a: 0.05, dur: 0.18, gain: 0.08 }); },
    hit(x, o) {
      tone(x, { f0: 200 * o.p, f1: 55, dur: 0.12, gain: 0.6 });
      noise(x, { f0: 2300 * o.p, f1: 700, q: 0.9, dur: 0.07, gain: 0.5 });
      tone(x, { type: 'square', f0: 130 * o.p, f1: 45, dur: 0.05, gain: 0.12, lp: 900 });
    },
    hitHeavy(x, o) {
      SFX.hit(x, { p: o.p * 0.82 });
      tone(x, { f0: 95, f1: 34, dur: 0.26, gain: 0.55 });
      noise(x, { filter: 'lowpass', f0: 700, f1: 120, dur: 0.24, gain: 0.45 });
    },
    crit(x, o) {
      SFX.hitHeavy(x, o);
      for (const [f, g] of [[1320, 0.11], [1980, 0.07], [2640, 0.05]]) tone(x, { type: 'triangle', f0: f * o.p, dur: 0.34, gain: g });
    },
    block(x, o) {
      for (const [f, g] of [[820, 0.15], [1230, 0.11], [1690, 0.08], [2470, 0.05]]) tone(x, { type: 'square', f0: f * o.p, dur: 0.15, gain: g, lp: 5200 });
      noise(x, { filter: 'highpass', f0: 2600, dur: 0.045, gain: 0.28 });
    },
    parry(x, o) {
      for (const [f, g] of [[1568, 0.17], [2349, 0.12], [3136, 0.08]]) tone(x, { type: 'triangle', f0: f, dur: 0.6, gain: g });
      noise(x, { f0: 800, f1: 4200, dur: 0.12, gain: 0.22 });
      tone(x, { f0: 210, f1: 60, dur: 0.1, gain: 0.35 });
    },
    guardBreak(x, o) { SFX.block(x, { p: 0.7 }); tone(x, { type: 'sawtooth', f0: 300, f1: 70, dur: 0.35, gain: 0.16, lp: 1400 }); },
    step(x, o) { noise(x, { filter: 'lowpass', f0: 240 * o.p, q: 0.7, dur: 0.05, gain: 0.16 }); },
    stepMetal(x, o) { SFX.step(x, o); tone(x, { type: 'triangle', f0: 2100 * o.p, dur: 0.035, gain: 0.015 }); },
    jump(x, o) { noise(x, { f0: 420, f1: 1500, dur: 0.12, gain: 0.13 }); tone(x, { type: 'triangle', f0: 230 * o.p, f1: 440 * o.p, dur: 0.12, gain: 0.07 }); },
    land(x, o) { noise(x, { filter: 'lowpass', f0: 420, f1: 110, dur: 0.12, gain: 0.42 }); tone(x, { f0: 115, f1: 48, dur: 0.1, gain: 0.32 }); },
    thud(x, o) { tone(x, { f0: 85 * o.p, f1: 32, dur: 0.3, gain: 0.7 }); noise(x, { filter: 'lowpass', f0: 500, f1: 90, dur: 0.3, gain: 0.5 }); },
    click(x, o) { tone(x, { type: 'square', f0: 1500 * o.p, f1: 900, dur: 0.03, gain: 0.07, lp: 4000 }); },
    tick(x, o) { tone(x, { type: 'triangle', f0: 2200 * o.p, dur: 0.025, gain: 0.05 }); },
    confirm(x, o) { tone(x, { type: 'square', f0: 660, dur: 0.06, gain: 0.07, lp: 3000 }); tone(x, { type: 'square', f0: 990, at: 0.06, dur: 0.14, gain: 0.07, lp: 3000 }); },
    back(x, o) { tone(x, { type: 'square', f0: 520, f1: 330, dur: 0.1, gain: 0.07, lp: 2500 }); },
    wipe(x, o) { noise(x, { f0: 300, f1: 1900, q: 0.8, a: 0.16, dur: 0.28, gain: 0.13 }); },
    coin(x, o) { tone(x, { type: 'square', f0: 988 * o.p, dur: 0.06, gain: 0.07, lp: 5000 }); tone(x, { type: 'square', f0: 1319 * o.p, at: 0.06, dur: 0.22, gain: 0.07, lp: 5000 }); },
    grunt(x, o) { voice(x, 175 * o.p, 120 * o.p, 0.13, [700, 1150], 0.2); },
    gruntHurt(x, o) { voice(x, 240 * o.p, 130 * o.p, 0.18, [640, 1050], 0.24); },
    oof(x, o) { voice(x, 270 * o.p, 150 * o.p, 0.16, [650, 1100], 0.2); },
    pop(x, o) { tone(x, { f0: 500 * o.p, f1: 1500 * o.p, dur: 0.06, gain: 0.18 }); noise(x, { f0: 3000, dur: 0.03, gain: 0.12 }); },
    sparkle(x, o) { for (let i = 0; i < 4; i++) tone(x, { type: 'triangle', f0: [1760, 2217, 2637, 3520][i] * o.p, at: i * 0.045, dur: 0.18, gain: 0.05 }); },
    // ---- knight voice & body
    hup(x, o) { voice(x, 250 * o.p, 330 * o.p, 0.12, [700, 1200], 0.22); },
    cheer(x, o) { voice(x, 300 * o.p, 390 * o.p, 0.26, [820, 1300], 0.24); },
    flex(x, o) { voice(x, 170 * o.p, 140 * o.p, 0.24, [520, 900], 0.22); noise(x, { f0: 600, dur: 0.18, gain: 0.05 }); },
    laugh(x, o) { for (let i = 0; i < 3; i++) voice(x, (270 - i * 12) * o.p, (230 - i * 12) * o.p, 0.09, [760, 1180], 0.2, i * 0.13); },
    yawn(x, o) { voice(x, 230 * o.p, 140 * o.p, 0.6, [620, 980], 0.18); },
    ahh(x, o) { voice(x, 250 * o.p, 205 * o.p, 0.36, [760, 1150], 0.2); },
    puff(x, o) { noise(x, { f0: 900, f1: 500, q: 1, a: 0.02, dur: 0.14, gain: 0.16 }); },
    whistle(x, o) { tone(x, { f0: 1319 * o.p, dur: 0.12, gain: 0.08, vib: [6, 18] }); tone(x, { f0: 1568 * o.p, at: 0.13, dur: 0.16, gain: 0.08, vib: [6, 22] }); },
    pat(x, o) { noise(x, { filter: 'lowpass', f0: 650 * o.p, dur: 0.05, gain: 0.3 }); tone(x, { f0: 180, f1: 120, dur: 0.05, gain: 0.12 }); },
    dash(x, o) { noise(x, { f0: 300 * o.p, f1: 2200 * o.p, q: 1.2, a: 0.02, dur: 0.18, gain: 0.3 }); tone(x, { f0: 120, f1: 70, dur: 0.1, gain: 0.1 }); },
    spin(x, o) { noise(x, { f0: 400 * o.p, f1: 2000 * o.p, q: 1.6, a: 0.03, dur: 0.15, gain: 0.26 }); noise(x, { f0: 2000 * o.p, f1: 500 * o.p, q: 1.6, at: 0.14, dur: 0.16, gain: 0.22 }); },
    slam(x, o) {
      tone(x, { f0: 70 * o.p, f1: 28, dur: 0.42, gain: 0.7 });
      noise(x, { filter: 'lowpass', f0: 900, f1: 140, dur: 0.38, gain: 0.55 });
      noise(x, { f0: 2400, f1: 600, q: 0.8, dur: 0.08, gain: 0.3 });
    },
    shield(x, o) { noise(x, { filter: 'highpass', f0: 1800, dur: 0.06, gain: 0.18 }); tone(x, { type: 'triangle', f0: 880 * o.p, dur: 0.07, gain: 0.08 }); tone(x, { f0: 220, f1: 140, dur: 0.06, gain: 0.12 }); },
    shing(x, o) { tone(x, { type: 'triangle', f0: 2400 * o.p, dur: 0.42, gain: 0.06 }); tone(x, { type: 'triangle', f0: 3610 * o.p, dur: 0.3, gain: 0.04 }); noise(x, { filter: 'highpass', f0: 4200, dur: 0.14, gain: 0.12 }); },
    // ---- items
    munch(x, o) { noise(x, { f0: 1500 * o.p, q: 2, dur: 0.07, gain: 0.3 }); noise(x, { filter: 'lowpass', f0: 700, at: 0.04, dur: 0.06, gain: 0.25 }); },
    glug(x, o) { tone(x, { f0: 320 * o.p, f1: 180 * o.p, dur: 0.11, gain: 0.32 }); tone(x, { f0: 230 * o.p, f1: 130 * o.p, at: 0.08, dur: 0.1, gain: 0.25 }); },
    creak(x, o) { tone(x, { type: 'sawtooth', f0: 140 * o.p, f1: 220 * o.p, dur: 0.42, gain: 0.12, lp: 900, vib: [14, 12] }); },
    levelup(x, o) {
      [523, 659, 784, 1047].forEach((f, i) => tone(x, { type: 'triangle', f0: f, at: i * 0.075, dur: 0.3, gain: 0.12 }));
      tone(x, { type: 'square', f0: 1047, at: 0.3, dur: 0.4, gain: 0.04, lp: 4000, vib: [7, 10] });
    },
    // ---- spells
    castEmber(x, o) { noise(x, { f0: 600 * o.p, f1: 2400 * o.p, q: 0.9, dur: 0.24, gain: 0.32 }); tone(x, { type: 'sawtooth', f0: 160, f1: 80, dur: 0.3, gain: 0.16, lp: 1100 }); },
    castFrost(x, o) { tone(x, { type: 'triangle', f0: 1760 * o.p, dur: 0.36, gain: 0.08 }); tone(x, { type: 'triangle', f0: 2349 * o.p, at: 0.04, dur: 0.32, gain: 0.06 }); noise(x, { filter: 'highpass', f0: 5000, dur: 0.22, gain: 0.16 }); },
    castStorm(x, o) { noise(x, { filter: 'lowpass', f0: 4000, f1: 180, dur: 0.55, gain: 0.55 }); tone(x, { type: 'square', f0: 90, f1: 38, dur: 0.34, gain: 0.12, lp: 600 }); },
    castThorn(x, o) { noise(x, { filter: 'lowpass', f0: 420, f1: 120, dur: 0.28, gain: 0.5 }); tone(x, { f0: 110, f1: 66, dur: 0.22, gain: 0.3 }); tone(x, { type: 'sawtooth', f0: 210, f1: 330, at: 0.05, dur: 0.18, gain: 0.08, lp: 900 }); },
    castUmbra(x, o) { tone(x, { f0: 220 * o.p, f1: 110 * o.p, dur: 0.5, gain: 0.2, vib: [9, 14] }); tone(x, { f0: 330 * o.p, f1: 160 * o.p, dur: 0.45, gain: 0.12, vib: [7, 10] }); noise(x, { f0: 420, q: 3, dur: 0.4, gain: 0.16 }); },
  };

  /* per-recipe mix (peak targets before the bus compressor: hits ≈ 0.8, swings ≈ 0.3,
     voices ≈ 0.3, UI ≈ 0.15, footsteps ≈ 0.1) — tuned from RR.Audio.analyze() readings */
  const MIX = {
    swing: 3.8, swingLight: 4, swingHeavy: 3, hitHeavy: 0.66, crit: 0.64, step: 9, stepMetal: 5,
    wipe: 3.5, grunt: 2.6, gruntHurt: 2.3, oof: 2.8, jump: 2.6, click: 1.8, tick: 2.8, confirm: 1.8, back: 1.8,
    coin: 1.6, sparkle: 1.8, pop: 1.2, land: 1.4,
    hup: 2.8, cheer: 2.7, flex: 2.3, laugh: 2.7, yawn: 3, ahh: 2.4, puff: 3.2, whistle: 2.6, pat: 1.5, dash: 3.4,
    spin: 3.3, shing: 1.3, munch: 2.7, glug: 0.85, creak: 2.3, levelup: 2.6, castEmber: 2.2, castFrost: 1.7,
    castStorm: 1.25, castThorn: 1.4, castUmbra: 1.4,
  };
  function mixed(x, name) {
    const g = x.c.createGain(); g.gain.value = MIX[name] || 1; g.connect(x.out); x.out = g;
    return x;
  }

  const A = {
    SFX, MIX,
    get ready() { return !!ac && ac.state === 'running'; },
    init() {
      window.addEventListener('blur', () => { if (ac && ac.state === 'running') ac.suspend(); });
      window.addEventListener('focus', () => { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); });
    },
    /** call from any user gesture */
    unlock() {
      // Escape and a pad connecting are not user gestures to the browser: making the context then
      // only earns an autoplay warning, so wait for a key, click or tap that is one
      const ua = navigator.userActivation;
      if (ua && !ua.isActive && !ua.hasBeenActive) return;
      if (!ac) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        try { ac = new Ctor(); } catch (e) { return; }
        bus = makeBus(ac); noiseBuf = makeNoise(ac); A.applyVolumes();
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {}); // refused until a real gesture: the next one tries again
    },
    applyVolumes() {
      if (!bus) return;
      const s = RR.Settings ? RR.Settings.data : { master: 80, music: 70, sfx: 85 };
      const v = n => Math.pow(RR.M.clamp(n, 0, 100) / 100, 1.6);
      bus.master.gain.value = v(s.master); bus.music.gain.value = v(s.music) * 0.7; bus.sfx.gain.value = v(s.sfx);
    },
    /** play a recipe. o: { pitch, vary, x (screen x for pan), gap (min seconds between repeats) } */
    sfx(name, o = {}) {
      if (!ac || ac.state !== 'running') return;
      const f = SFX[name]; if (!f) return;
      const now = ac.currentTime;
      if (last[name] !== undefined && now - last[name] < (o.gap ?? 0.03)) return;
      last[name] = now;
      const x = { c: ac, out: bus.sfx, t: now + 0.004, nb: noiseBuf, seed: Math.random() };
      if (o.x !== undefined && ac.createStereoPanner) {
        const pn = ac.createStereoPanner(); pn.pan.value = RR.M.clamp((o.x - RR.W / 2) / 1500, -0.55, 0.55); pn.connect(bus.sfx); x.out = pn;
      }
      f(mixed(x, name), { p: (o.pitch || 1) * (1 + (Math.random() - 0.5) * (o.vary ?? 0.1)) });
    },
    get musicBus() { return bus && bus.music; },
    get context() { return ac; },
    tone, noise, voice,
    /** render a recipe offline (tests): resolves { peak, rms, dur } */
    analyze(name, secs = 1) {
      const C = window.OfflineAudioContext; if (!C) return Promise.resolve(null);
      const c = new C(1, Math.floor(44100 * secs), 44100);
      const x = { c, out: c.destination, t: 0.01, nb: makeNoise(c), seed: 0.5 };
      SFX[name](mixed(x, name), { p: 1 });
      return c.startRendering().then(buf => {
        const d = buf.getChannelData(0); let peak = 0, sum = 0, lastLoud = 0;
        for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += a * a; if (a > 0.01) lastLoud = i; }
        return { name, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), dur: +(lastLoud / 44100).toFixed(3) };
      });
    },
  };
  return A;
})();

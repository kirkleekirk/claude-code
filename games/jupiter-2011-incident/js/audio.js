/* THE JUPITER 2011 INCIDENT — synthesized audio (WebAudio). No samples, no licensed music:
   every sound and every note here is generated in code, so the game is stream-safe. */
(function () {
  'use strict';
  const JI = window.JI;
  const U = JI.util;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const A = (JI.audio = {
    ctx: null,
    ready: false,
    seqs: [],
    amb: {},
    ambName: 'none',
    hb: 0,
    hbT: 0,
    evT: 0,
  });

  A.init = function () {
    if (A.ctx) return A.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    A.master = ctx.createGain();
    A.master.gain.value = JI.settings.vol;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    A.master.connect(comp).connect(ctx.destination);
    const bus = (g) => {
      const n = ctx.createGain();
      n.gain.value = g;
      n.connect(A.master);
      return n;
    };
    A.sfx = bus(0.9);
    A.ambBus = bus(0.7);
    A.music = bus(0.55);
    A.voice = bus(0.35);
    // reverb
    A.verb = ctx.createConvolver();
    A.verb.buffer = makeIR(ctx, 1.9, 2.4);
    A.verbIn = ctx.createGain();
    A.verbIn.gain.value = 0.5;
    A.verbIn.connect(A.verb).connect(A.master);
    // radio filter chain
    A.radio = ctx.createBiquadFilter();
    A.radio.type = 'bandpass';
    A.radio.frequency.value = 1700;
    A.radio.Q.value = 1.4;
    const rg = ctx.createGain();
    rg.gain.value = 0.9;
    A.radio.connect(rg).connect(A.voice);
    // noise buffers
    A.white = noiseBuf(ctx, 2, false);
    A.brown = noiseBuf(ctx, 4, true);
    A.ready = true;
    A.timer = setInterval(() => A.tick(), 60);
  };
  A.resume = function () {
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
  };
  A.setVolume = function (v) {
    if (A.master) A.master.gain.setTargetAtTime(v, A.ctx.currentTime, 0.05);
  };

  function makeIR(ctx, secs, decay) {
    const len = Math.floor(ctx.sampleRate * secs);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  function noiseBuf(ctx, secs, brown) {
    const len = Math.floor(ctx.sampleRate * secs);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else d[i] = w;
    }
    return b;
  }

  // ---------- primitives ----------
  function out(dest, pan, verb) {
    const ctx = A.ctx;
    let node = dest || A.sfx;
    if (pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = U.clamp(pan, -1, 1);
      p.connect(node);
      node = p;
    }
    if (verb) {
      const g = ctx.createGain();
      g.gain.value = verb;
      g.connect(A.verbIn);
      const split = ctx.createGain();
      split.connect(node);
      split.connect(g);
      return split;
    }
    return node;
  }
  function tone(o) {
    if (!A.ready) return;
    const ctx = A.ctx;
    const t0 = o.t || ctx.currentTime;
    const dur = o.dur || 0.2;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t0 + (o.slide || dur));
    if (o.detune) osc.detune.value = o.detune;
    const g = ctx.createGain();
    const att = o.att || 0.004;
    const peak = o.g === undefined ? 0.25 : o.g;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + att);
    if (o.hold) g.gain.setValueAtTime(peak, t0 + att + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      f.Q.value = o.q || 0.7;
      node.connect(f);
      node = f;
    }
    node.connect(g).connect(out(o.dest, o.pan, o.verb));
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    return osc;
  }
  function noise(o) {
    if (!A.ready) return;
    const ctx = A.ctx;
    const t0 = o.t || ctx.currentTime;
    const dur = o.dur || 0.2;
    const src = ctx.createBufferSource();
    src.buffer = o.brown ? A.brown : A.white;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.ft || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
    f.Q.value = o.q || 1;
    const g = ctx.createGain();
    const peak = o.g === undefined ? 0.3 : o.g;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + (o.att || 0.003));
    if (o.hold) g.gain.setValueAtTime(peak, t0 + (o.att || 0.003) + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(out(o.dest, o.pan, o.verb));
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + dur + 0.05);
  }
  A.tone = tone;
  A.noise = noise;

  // ---------- sound effects ----------
  A.step = function (kind, sprint) {
    if (!A.ready) return;
    const v = sprint ? 0.16 : 0.11;
    if (kind === 'grate') {
      noise({ f: 2200 + Math.random() * 600, q: 4, g: v * 0.8, dur: 0.06 });
      tone({ f: 520 + Math.random() * 300, type: 'triangle', g: v * 0.25, dur: 0.12 });
      noise({ f: 180, ft: 'lowpass', g: v, dur: 0.08 });
    } else {
      noise({ f: 260, ft: 'lowpass', g: v * 1.3, dur: 0.09 });
      noise({ f: 3000, q: 2, g: v * 0.15, dur: 0.03 });
    }
  };
  A.door = function () {
    const t = A.ctx && A.ctx.currentTime;
    if (!A.ready) return;
    tone({ f: 90, f2: 170, type: 'sawtooth', g: 0.06, dur: 0.5, lp: 600 });
    noise({ f: 900, q: 0.8, g: 0.08, dur: 0.45, att: 0.05 });
    noise({ t: t + 0.45, f: 150, ft: 'lowpass', g: 0.25, dur: 0.18 });
  };
  A.locked = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    tone({ f: 220, type: 'square', g: 0.05, dur: 0.1, lp: 1200 });
    tone({ t: t + 0.13, f: 165, type: 'square', g: 0.05, dur: 0.14, lp: 1200 });
  };
  A.pickup = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    tone({ f: 880, type: 'triangle', g: 0.12, dur: 0.15 });
    tone({ t: t + 0.07, f: 1320, type: 'triangle', g: 0.1, dur: 0.25, verb: 0.3 });
  };
  A.snack = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    for (let i = 0; i < 3; i++) noise({ t: t + i * 0.09, f: 2600, q: 0.8, g: 0.18, dur: 0.06 });
    tone({ t: t + 0.3, f: 660, f2: 990, type: 'square', g: 0.05, dur: 0.18, lp: 2400 });
  };
  A.battery = function () {
    if (!A.ready) return;
    tone({ f: 300, f2: 1400, type: 'sawtooth', g: 0.06, dur: 0.3, lp: 2500 });
    tone({ f: 1400, type: 'sine', g: 0.08, dur: 0.4, verb: 0.2 });
  };
  A.flashClick = function (on) {
    if (!A.ready) return;
    noise({ f: on ? 4200 : 3000, q: 6, g: 0.12, dur: 0.025 });
  };
  A.jingle = function (pan = 0, vol = 1, n) {
    if (!A.ready || vol <= 0.01) return;
    const ctx = A.ctx;
    const t0 = ctx.currentTime;
    const hits = n || 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < hits; i++) {
      const t = t0 + Math.random() * 0.32;
      const f0 = 2300 + Math.random() * 2300;
      const amp = vol * (0.05 + Math.random() * 0.05);
      for (const r of [1, 1.47, 2.09, 2.71]) tone({ t, f: f0 * r, type: 'sine', g: amp / r, dur: 0.04 + Math.random() * 0.12, pan, verb: 0.35 });
      noise({ t, f: 6500, q: 2, g: amp * 0.5, dur: 0.015, pan });
    }
  };
  A.freezeTick = function (pan = 0, vol = 1) {
    if (!A.ready) return;
    tone({ f: 3800, f2: 1900, type: 'sine', g: 0.08 * vol, dur: 0.18, pan, verb: 0.4 });
    noise({ f: 5000, q: 8, g: 0.05 * vol, dur: 0.05, pan });
  };
  A.screech = function (pan = 0, vol = 1) {
    if (!A.ready) return;
    noise({ f: 1200, f2: 4200, q: 14, g: 0.16 * vol, dur: 0.6, pan, verb: 0.5, att: 0.02 });
    tone({ f: 420, f2: 900, type: 'sawtooth', g: 0.05 * vol, dur: 0.55, lp: 2400, pan });
    A.jingle(pan, vol * 1.2, 8);
  };
  A.stinger = function (level = 1) {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    for (const m of [45, 46, 51, 57, 58]) tone({ f: mtof(m), type: 'sawtooth', g: 0.07 * level, dur: 1.6, lp: 3200, verb: 0.5 });
    noise({ f: 2500, q: 0.4, g: 0.35 * level, dur: 0.5, verb: 0.4 });
    tone({ f: 90, f2: 30, type: 'sine', g: 0.6 * level, dur: 0.9 });
    noise({ t: t + 0.02, f: 6000, q: 6, g: 0.12 * level, dur: 0.7, f2: 1800 });
  };
  A.heartbeat = function (vol = 0.5) {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    tone({ f: 62, f2: 42, type: 'sine', g: 0.45 * vol, dur: 0.16 });
    tone({ t: t + 0.18, f: 56, f2: 38, type: 'sine', g: 0.32 * vol, dur: 0.16 });
  };
  A.setHeartbeat = function (v) {
    A.hb = v;
  };
  A.staticBurst = function (dur = 0.6, vol = 0.3) {
    if (!A.ready) return;
    noise({ f: 2500, q: 0.3, g: vol, dur, hold: dur * 0.6 });
    const t = A.ctx.currentTime;
    for (let i = 0; i < dur * 20; i++) noise({ t: t + Math.random() * dur, f: 4000, q: 0.5, g: vol * 0.8, dur: 0.02 });
  };
  A.radioClick = function () {
    if (!A.ready) return;
    noise({ f: 3000, q: 1, g: 0.12, dur: 0.07 });
    tone({ f: 1800, type: 'square', g: 0.02, dur: 0.05, lp: 3000 });
  };
  A.thunder = function (vol = 0.8) {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    noise({ f: 1800, ft: 'highpass', g: 0.12 * vol, dur: 0.3 });
    noise({ t: t + 0.05, brown: true, f: 140, ft: 'lowpass', g: 0.9 * vol, dur: 3.2, att: 0.08 });
    noise({ t: t + 0.4, brown: true, f: 90, ft: 'lowpass', g: 0.6 * vol, dur: 2.5, att: 0.3 });
  };
  A.impact = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    tone({ f: 70, f2: 22, type: 'sine', g: 0.9, dur: 1.4 });
    noise({ f: 900, q: 0.3, g: 0.7, dur: 1.8, verb: 0.6 });
    for (let i = 0; i < 14; i++) noise({ t: t + 0.1 + Math.random() * 1.4, f: 1500 + Math.random() * 4000, q: 6, g: 0.12, dur: 0.12 });
    A.jingle(0, 1.5, 12);
  };
  A.rumble = function (dur = 3, vol = 0.5) {
    if (!A.ready) return;
    noise({ brown: true, f: 120, ft: 'lowpass', g: vol, dur, att: 0.5, hold: dur * 0.5 });
  };
  A.alarm = function (n = 3) {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    for (let i = 0; i < n; i++) {
      tone({ t: t + i * 0.6, f: 660, type: 'square', g: 0.05, dur: 0.28, lp: 2000 });
      tone({ t: t + i * 0.6 + 0.3, f: 880, type: 'square', g: 0.05, dur: 0.28, lp: 2000 });
    }
  };
  A.gunshot = function () {
    if (!A.ready) return;
    noise({ f: 1400, q: 0.4, g: 0.7, dur: 0.35, verb: 0.5 });
    noise({ f: 6000, ft: 'highpass', g: 0.3, dur: 0.08 });
    tone({ f: 140, f2: 40, type: 'sine', g: 0.8, dur: 0.3 });
  };
  A.reload = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    noise({ f: 3500, q: 5, g: 0.2, dur: 0.04 });
    for (let i = 0; i < 6; i++) noise({ t: t + 0.25 + i * 0.07, f: 4200, q: 8, g: 0.1, dur: 0.025 });
    noise({ t: t + 0.8, f: 2800, q: 4, g: 0.25, dur: 0.05 });
  };
  A.empty = function () {
    if (!A.ready) return;
    noise({ f: 5000, q: 9, g: 0.15, dur: 0.03 });
  };
  A.shatter = function (pan = 0, vol = 1) {
    if (!A.ready) return;
    A.jingle(pan, vol * 1.6, 12);
    noise({ f: 3000, q: 0.6, g: 0.25 * vol, dur: 0.4, pan, verb: 0.4 });
    tone({ f: 200, f2: 60, type: 'square', g: 0.08 * vol, dur: 0.3, lp: 900, pan });
  };
  A.hurt = function () {
    if (!A.ready) return;
    tone({ f: 120, f2: 50, type: 'sine', g: 0.7, dur: 0.35 });
    noise({ f: 700, q: 2, g: 0.3, dur: 0.25 });
  };
  A.uiClick = function () {
    if (!A.ready) return;
    tone({ f: 1200, type: 'square', g: 0.03, dur: 0.05, lp: 3000 });
  };
  A.liftoff = function (dur = 7) {
    if (!A.ready) return;
    noise({ brown: true, f: 200, f2: 900, ft: 'lowpass', g: 0.9, dur, att: 1.5, hold: dur * 0.4 });
    tone({ f: 40, f2: 120, type: 'sawtooth', g: 0.1, dur, lp: 300, att: 1 });
    for (const m of [57, 64, 69]) tone({ f: mtof(m), type: 'sine', g: 0.05, dur, att: 2, verb: 0.6 });
  };
  A.whoosh = function () {
    if (!A.ready) return;
    noise({ f: 400, f2: 3000, q: 1.5, g: 0.25, dur: 0.5, att: 0.2 });
  };
  A.laugh = function () {
    // a creepy synthesized chuckle (Joe)
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const tt = t + i * 0.16 + Math.random() * 0.03;
      tone({ t: tt, f: 190 - i * 6, f2: 160 - i * 6, type: 'sawtooth', g: 0.05, dur: 0.12, lp: 900, verb: 0.5 });
      noise({ t: tt, f: 900, q: 3, g: 0.05, dur: 0.1 });
    }
  };

  // ---------- character "voices" (text blips) ----------
  const VOICES = {
    caseoh: { type: 'triangle', f: 132, v: 18, d: 0.07 },
    speed: { type: 'square', f: 430, v: 90, d: 0.04 },
    kreek: { type: 'sawtooth', f: 300, v: 60, d: 0.045 },
    mateo: { type: 'sine', f: 350, v: 70, d: 0.06 },
    joe: { type: 'triangle', f: 196, v: 10, d: 0.08 },
    sys: { type: 'square', f: 900, v: 0, d: 0.02 },
  };
  A.blip = function (who, radio) {
    if (!A.ready) return;
    if (who === 'kies') return A.jingle(0, 0.4, 1);
    const v = VOICES[who] || VOICES.sys;
    tone({
      f: v.f + (Math.random() - 0.5) * v.v,
      type: v.type,
      g: who === 'sys' ? 0.02 : 0.07,
      dur: v.d,
      lp: who === 'speed' ? 2600 : 2000,
      dest: radio ? A.radio : A.voice,
    });
  };

  // ---------- ambience ----------
  function loopNoise(brown, ft, f, q, g, dest) {
    const ctx = A.ctx;
    const src = ctx.createBufferSource();
    src.buffer = brown ? A.brown : A.white;
    src.loop = true;
    const fl = ctx.createBiquadFilter();
    fl.type = ft;
    fl.frequency.value = f;
    fl.Q.value = q;
    const gn = ctx.createGain();
    gn.gain.value = g;
    src.connect(fl).connect(gn).connect(dest);
    src.start();
    return { src, fl, gn, stop: (t) => src.stop(t) };
  }
  function loopOsc(type, f, g, dest, lp) {
    const ctx = A.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const gn = ctx.createGain();
    gn.gain.value = g;
    let n = o;
    if (lp) {
      const fl = ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = lp;
      n.connect(fl);
      n = fl;
    }
    n.connect(gn).connect(dest);
    o.start();
    return { o, gn, stop: (t) => o.stop(t) };
  }
  A.ambient = function (name) {
    if (!A.ready || name === A.ambName) return;
    const ctx = A.ctx, now = ctx.currentTime;
    // fade out old
    const old = A.amb;
    if (old.bus) {
      old.bus.gain.setTargetAtTime(0.0001, now, 0.6);
      const nodes = old.nodes;
      setTimeout(() => nodes.forEach((n) => n.stop()), 3500);
    }
    A.ambName = name;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.setTargetAtTime(1, now, 0.8);
    bus.connect(A.ambBus);
    const nodes = [];
    if (name === 'ship') {
      nodes.push(loopOsc('sine', 55, 0.05, bus), loopOsc('sine', 110, 0.022, bus), loopOsc('sine', 165, 0.008, bus));
      nodes.push(loopNoise(true, 'lowpass', 420, 0.7, 0.07, bus));
    } else if (name === 'shipDark') {
      nodes.push(loopOsc('sawtooth', 41.2, 0.05, bus, 150), loopOsc('sawtooth', 41.9, 0.05, bus, 150));
      nodes.push(loopNoise(true, 'lowpass', 260, 0.7, 0.06, bus));
    } else if (name === 'jupiter' || name === 'storm') {
      const wind = loopNoise(true, 'bandpass', 420, 0.9, name === 'storm' ? 0.24 : 0.16, bus);
      nodes.push(wind);
      A.amb.wind = wind;
      nodes.push(loopOsc('sine', 31, 0.06, bus));
      if (name === 'storm') nodes.push(loopNoise(false, 'highpass', 5200, 0.5, 0.018, bus));
    } else if (name === 'hall') {
      for (const m of [57, 64, 68, 71]) nodes.push(loopOsc('sine', mtof(m), 0.012, bus));
      nodes.push(loopNoise(true, 'lowpass', 300, 0.7, 0.03, bus));
    } else if (name === 'tape') {
      nodes.push(loopNoise(false, 'highpass', 4000, 0.5, 0.015, bus));
      nodes.push(loopOsc('sine', 60, 0.01, bus));
    }
    A.amb = { name, bus, nodes, wind: nodes[0] && nodes[0].fl ? nodes[0] : null };
  };

  // ambient random events + heartbeat + sequencer, ~16 times a second
  A.tick = function () {
    if (!A.ready) return;
    const now = A.ctx.currentTime;
    const dt = 0.06;
    // wind modulation
    if (A.amb && A.amb.wind && (A.ambName === 'jupiter' || A.ambName === 'storm')) {
      const f = 380 + Math.sin(now * 0.31) * 160 + Math.sin(now * 0.07) * 120;
      A.amb.wind.fl.frequency.setTargetAtTime(f, now, 0.3);
    }
    A.evT -= dt;
    if (A.evT <= 0 && JI.game && JI.game.mode === 'play') {
      A.evT = 3 + Math.random() * 7;
      if (A.ambName === 'ship' && Math.random() < 0.5) {
        tone({ f: 1760, type: 'sine', g: 0.025, dur: 0.12 });
        tone({ t: now + 0.15, f: 2093, type: 'sine', g: 0.02, dur: 0.12 });
      } else if (A.ambName === 'shipDark') {
        // creaks & groans
        tone({ f: 90 + Math.random() * 40, f2: 50, type: 'sawtooth', g: 0.035, dur: 1.4, lp: 500, verb: 0.6, att: 0.3 });
        if (Math.random() < 0.4) A.jingle(Math.random() * 2 - 1, 0.25, 2);
      } else if (A.ambName === 'jupiter' || A.ambName === 'storm') {
        if (Math.random() < 0.35) tone({ f: 70 + Math.random() * 30, f2: 40, type: 'sine', g: 0.08, dur: 3, att: 1, verb: 0.8 });
        if (Math.random() < 0.3) A.jingle(Math.random() * 2 - 1, 0.18, 2);
      }
    }
    // heartbeat
    if (A.hb > 0.02) {
      A.hbT -= dt;
      if (A.hbT <= 0) {
        A.hbT = 60 / (62 + A.hb * 90);
        A.heartbeat(0.25 + A.hb * 0.6);
      }
    }
    // music sequencers
    for (const s of A.seqs) seqTick(s, now);
    A.seqs = A.seqs.filter((s) => !s.done);
  };

  // ---------- music ----------
  const INST = {
    musicbox(t, m, dur, g, dest, wob) {
      const det = wob ? (Math.random() - 0.5) * 30 : 0;
      tone({ t, f: mtof(m), type: 'sine', g: g, dur: 1.4, detune: det, dest, verb: 0.35 });
      tone({ t, f: mtof(m) * 2, type: 'sine', g: g * 0.25, dur: 0.6, detune: det, dest });
      tone({ t, f: mtof(m) * 3.01, type: 'sine', g: g * 0.08, dur: 0.3, dest });
    },
    pad(t, m, dur, g, dest) {
      for (const d of [-9, 0, 8]) tone({ t, f: mtof(m), type: 'sawtooth', g: g * 0.33, dur: dur + 1.2, att: 0.7, hold: dur * 0.5, detune: d, lp: 900, dest, verb: 0.4 });
    },
    bell(t, m, dur, g, dest) {
      tone({ t, f: mtof(m), type: 'sine', g, dur: 2.2, dest, verb: 0.5 });
      tone({ t, f: mtof(m) * 2.76, type: 'sine', g: g * 0.3, dur: 0.8, dest });
    },
    pluck(t, m, dur, g, dest) {
      tone({ t, f: mtof(m), type: 'triangle', g, dur: Math.max(0.5, dur * 1.5), dest, verb: 0.35 });
    },
    bass(t, m, dur, g, dest) {
      tone({ t, f: mtof(m), type: 'sawtooth', g, dur: dur * 0.95, lp: 380, q: 4, dest, hold: dur * 0.5 });
    },
    sub(t, m, dur, g, dest) {
      tone({ t, f: mtof(m), type: 'sine', g, dur: dur * 0.95, dest, hold: dur * 0.6 });
    },
    kick(t, m, dur, g, dest) {
      tone({ t, f: 130, f2: 38, slide: 0.12, type: 'sine', g: g * 1.4, dur: 0.32, dest });
    },
    snare(t, m, dur, g, dest) {
      noise({ t, f: 1900, q: 0.7, g: g * 0.6, dur: 0.16, dest, verb: 0.2 });
      tone({ t, f: 190, type: 'triangle', g: g * 0.4, dur: 0.1, dest });
    },
    hat(t, m, dur, g, dest) {
      noise({ t, f: 7500, ft: 'highpass', g: g * 0.25, dur: 0.035, dest });
    },
    string(t, m, dur, g, dest) {
      for (const d of [-6, 6]) tone({ t, f: mtof(m), type: 'sawtooth', g: g * 0.5, dur: dur + 0.3, att: 0.25, hold: dur * 0.6, detune: d, lp: 1400, dest, verb: 0.3 });
    },
  };

  // track notes: array of steps; each step = midi number, null (rest) or [midi, lenSteps]
  const SONGS = {
    title: {
      bpm: 72,
      div: 2,
      loop: true,
      tracks: [
        { inst: 'musicbox', g: 0.11, notes: [76, null, 69, null, 72, null, 71, null, 69, null, 64, null, 67, null, 65, null, 76, null, 69, null, 72, null, 74, null, [76, 6], null, null, null, null, null, null, null] },
        { inst: 'pad', g: 0.05, notes: chord([[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], 8) },
      ],
    },
    flashback: {
      bpm: 76,
      div: 2,
      loop: true,
      tracks: [
        {
          inst: 'musicbox',
          g: 0.12,
          wob: true,
          notes: [72, 76, 79, 76, 74, 72, 71, 72, null, 67, 69, 71, 72, 71, 69, 67, 69, 72, 76, 74, 72, 71, 69, 71, null, 64, 65, 67, 69, 67, 65, [64, 2]],
        },
        { inst: 'pad', g: 0.035, notes: chord([[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], 8) },
      ],
    },
    bars: {
      bpm: 88,
      div: 4,
      loop: true,
      tracks: [
        { inst: 'kick', g: 0.5, notes: [1, null, null, null, null, null, null, 1, 1, null, null, null, null, null, null, null] },
        { inst: 'snare', g: 0.5, notes: [null, null, null, null, 1, null, null, null, null, null, null, null, 1, null, null, null] },
        { inst: 'hat', g: 0.5, notes: [1, null, 1, null, 1, null, 1, 1, 1, null, 1, null, 1, null, 1, 1] },
        { inst: 'sub', g: 0.32, notes: [[33, 3], null, null, 33, null, null, [36, 2], null, [31, 3], null, null, 31, null, null, [28, 2], null] },
        { inst: 'bell', g: 0.06, notes: [69, null, null, null, null, null, 72, null, null, null, 71, null, null, null, null, null, 69, null, null, null, null, null, 76, null, 74, null, 72, null, 71, null, null, null] },
      ],
    },
    chase: {
      bpm: 150,
      div: 4,
      loop: true,
      tracks: [
        { inst: 'bass', g: 0.14, notes: [33, 45, 33, 45, 33, 45, 34, 46, 33, 45, 33, 45, 31, 43, 32, 44] },
        { inst: 'kick', g: 0.35, notes: [1, null, null, null, 1, null, null, null, 1, null, null, null, 1, null, 1, null] },
        { inst: 'string', g: 0.05, notes: [[69, 8], null, null, null, null, null, null, null, [70, 8], null, null, null, null, null, null, null, [72, 8], null, null, null, null, null, null, null, [70, 8], null, null, null, null, null, null, null] },
      ],
    },
    credits: {
      bpm: 66,
      div: 2,
      loop: true,
      tracks: [
        { inst: 'pluck', g: 0.09, notes: [57, 64, 69, 72, 69, 64, 60, 64, 53, 60, 65, 69, 65, 60, 57, 60, 50, 57, 62, 65, 62, 57, 53, 57, 52, 59, 64, 68, 71, 68, 64, 59] },
        { inst: 'pad', g: 0.04, notes: chord([[45, 52, 57], [41, 48, 53], [38, 45, 50], [40, 47, 52]], 8) },
        { inst: 'musicbox', g: 0.07, notes: [null, null, null, null, 76, null, null, null, null, null, null, null, 77, null, 76, null, null, null, null, null, 74, null, null, null, null, null, 71, null, [72, 4], null, null, null] },
      ],
    },
    tension: {
      bpm: 60,
      div: 1,
      loop: true,
      tracks: [{ inst: 'pad', g: 0.035, notes: chord([[45, 46, 52], [44, 45, 51]], 4) }],
    },
  };
  function chord(list, len) {
    // returns a step array where each chord holds `len` steps (pad plays each note as separate voice)
    const out = [];
    for (const c of list) {
      out.push({ chord: c, len });
      for (let i = 1; i < len; i++) out.push(null);
    }
    return out;
  }
  function seqTick(s, now) {
    const song = s.song;
    const stepDur = 60 / song.bpm / song.div;
    const len = Math.max(...song.tracks.map((t) => t.notes.length));
    // fell behind (background tab, long frame): skip the missed steps instead of firing them all at once
    if (s.next < now - 0.15) {
      const missed = Math.ceil((now - s.next) / stepDur);
      s.next += missed * stepDur;
      s.step += missed;
      if (s.step >= len) {
        if (song.loop) s.step %= len;
        else {
          s.done = true;
          return;
        }
      }
    }
    while (s.next < now + 0.25) {
      if (s.step >= len) {
        if (song.loop) s.step = 0;
        else {
          s.done = true;
          return;
        }
      }
      for (const tr of song.tracks) {
        const n = tr.notes[s.step % tr.notes.length];
        if (n === null || n === undefined) continue;
        const inst = INST[tr.inst];
        if (n && n.chord) for (const m of n.chord) inst(s.next, m, stepDur * n.len, tr.g, s.bus, tr.wob);
        else if (Array.isArray(n)) inst(s.next, n[0], stepDur * n[1], tr.g, s.bus, tr.wob);
        else inst(s.next, n, stepDur, tr.g, s.bus, tr.wob);
      }
      s.step++;
      s.next += stepDur;
    }
  }
  A.playMusic = function (name, fade = 1.2) {
    if (!A.ready) return;
    if (A.musicName === name) return;
    A.stopMusic(fade);
    A.musicName = name;
    if (!name) return;
    const bus = A.ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.setTargetAtTime(1, A.ctx.currentTime, fade / 3);
    bus.connect(A.music);
    A.seqs.push({ song: SONGS[name], step: 0, next: A.ctx.currentTime + 0.1, bus, name });
  };
  A.stopMusic = function (fade = 1.2) {
    if (!A.ready) return;
    A.musicName = null;
    for (const s of A.seqs) {
      s.bus.gain.setTargetAtTime(0.0001, A.ctx.currentTime, fade / 3);
      const ss = s;
      setTimeout(() => (ss.done = true), fade * 1000 + 200);
    }
  };
  // cafeteria murmur for the flashback
  A.murmur = function (dur = 13) {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    noise({ brown: true, f: 600, q: 0.8, g: 0.09, dur, att: 0.5, hold: dur * 0.8 });
    for (let i = 0; i < dur * 3; i++) {
      const tt = t + Math.random() * dur;
      noise({ t: tt, f: 500 + Math.random() * 900, q: 4, g: 0.025, dur: 0.15 + Math.random() * 0.2 });
      if (Math.random() < 0.15) tone({ t: tt, f: 2600 + Math.random() * 800, type: 'sine', g: 0.012, dur: 0.15 });
    }
  };
})();

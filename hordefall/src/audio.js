// Procedural audio: every sound effect, the rain bed and the dark ambient score are
// synthesised at runtime with WebAudio. Nothing is loaded from disk.
import { G } from './state.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const GAP = {
  hit: 0.03, crit: 0.05, death: 0.04, splat: 0.06, spit: 0.08, rifle: 0.03, turret: 0.05, drone: 0.05, saw: 0.09,
  zap: 0.04, growl: 0.45, boomSmall: 0.05, boom: 0.07, glass: 0.08, fuse: 0.12, thunderZap: 0.08, rocket: 0.08,
  throw: 0.08, ready: 0.25, hurt: 0.07, shotgun: 0.05, sniper: 0.05, slam: 0.1, roar: 0.4, pickupX: 0.03,
  clang: 0.06, shatter: 0.1, scream: 0.5, rumble: 0.3, erupt: 0.08, screech: 0.5, brood: 0.3,
  laser: 0.3, flak: 0.08, evolve: 1, plasma: 0.04, vortex: 0.8, implode: 0.25,
  mortar: 0.15, knife: 0.06, disc: 0.1, ping: 0.05, frost: 0.08, freeze: 0.08, thump: 0.12, ball: 0.3, harpoon: 0.1,
  glob: 0.1, buzz: 0.5, swish: 0.07, leech: 0.4, soul: 0.15, bounty: 0.5,
  autocannon: 0.05, missile: 0.06, mslHit: 0.07, reload: 0.5,
};
// A Phrygian-flavoured set for the score: dark and a little wrong.
const SCALE = [440, 466.16, 523.25, 587.33, 659.25, 698.46, 783.99];

export function createAudio() {
  let ctx = null, master, sfxBus, musBus, ambBus, gritCurve, verbIn, sfxVerb, musVerb, white, brown;
  const last = Object.create(null);
  let ends = [];
  let flame = null, musicTimer = 0, nextStep = 0, step = 0, nextBell = 0, nextMoan = 0, nextSiren = 0;
  let intensity = 0, wantIntensity = 0;
  // weather bed: rain in the city, a howling wind in the whiteout (gusts swell it)
  let weather = 'rain', amb = null, gustK = 0;

  const A = {
    get ready() { return !!ctx; },
    unlock() {
      if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = null; return; }
      build();
    },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    applySettings() {
      if (!ctx) return;
      const t = ctx.currentTime, s = G.settings;
      sfxBus.gain.setTargetAtTime(s.sfx ? 0.85 : 0, t, 0.05);
      ambBus.gain.setTargetAtTime(s.sfx ? 0.6 : 0, t, 0.1);
      sfxVerb.gain.setTargetAtTime(s.sfx ? 1 : 0, t, 0.05);
      musBus.gain.setTargetAtTime(s.music ? 0.5 : 0, t, 0.2);
      musVerb.gain.setTargetAtTime(s.music ? 1 : 0, t, 0.2);
    },
    setIntensity(k) { wantIntensity = k; },
    setWeather(kind) { weather = kind; applyWeather(); },
    gust(k) {
      if (!amb || Math.abs(k - gustK) < 0.03) return;
      gustK = k; applyWeather(0.6);
    },
    play(name, x, z) {
      if (!ctx || ctx.state !== 'running' || !G.settings.sfx) return;
      const now = ctx.currentTime;
      const gap = GAP[name] || 0.02;
      if (last[name] !== undefined && now - last[name] < gap) return;
      // voice budget
      if (ends.length > 24) { ends = ends.filter((e) => e > now); if (ends.length > 26) return; }
      let vol = 1, pan = 0;
      if (x !== undefined && G.player) {
        const dx = x - G.cam.x, dz = z - G.cam.z, d = Math.hypot(dx, dz);
        if (d > 34) return;
        vol = 1 / (1 + Math.max(0, d - 7) * 0.14);
        pan = Math.max(-0.8, Math.min(0.8, dx / 14));
      }
      const fn = SFX[name];
      if (!fn) return;
      last[name] = now;
      const out = ctx.createGain(); out.gain.value = vol;
      let node = out;
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; out.connect(p); node = p; }
      node.connect(sfxBus);
      const dur = fn(now + 0.005, out) || 0.5;
      ends.push(now + dur);
      setTimeout(() => { try { out.disconnect(); node.disconnect(); } catch (e) { /* gone */ } }, (dur + 0.3) * 1000);
    },
    pickup(seq) {
      if (!ctx || ctx.state !== 'running' || !G.settings.sfx) return;
      const now = ctx.currentTime;
      if (last.pickupX !== undefined && now - last.pickupX < GAP.pickupX) return;
      last.pickupX = now;
      const f = 620 * Math.pow(2, Math.min(seq, 36) / 18);
      osc(now, 0.08, { type: 'sine', f, f2: f * 1.04, vol: 0.06, dest: sfxBus });
      osc(now, 0.05, { type: 'triangle', f: f * 2, vol: 0.02, dest: sfxBus });
    },
    flame(on) {
      if (!ctx || !flame) return;
      const t = ctx.currentTime;
      flame.g.gain.setTargetAtTime(on && G.settings.sfx ? 0.36 : 0, t, on ? 0.04 : 0.09);
    },
    thunder(delay = 1) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime + delay;
      if (delay < 1.1) nz(t, 0.35, { type: 'highpass', f: 1200, vol: 0.35, dest: ambBus });
      nz(t, 3.8, { type: 'lowpass', f: 420, f2: 55, vol: 1.0, a: 0.06, buf: brown, dest: ambBus });
      for (let i = 0; i < 4; i++) nz(t + rnd(0.2, 2.2), rnd(0.8, 1.6), { type: 'lowpass', f: 260, f2: 80, vol: rnd(0.35, 0.7), a: 0.1, buf: brown, dest: ambBus });
      nz(t, 3, { type: 'lowpass', f: 500, f2: 80, vol: 0.35, a: 0.1, buf: brown, dest: verbIn });
    },
  };

  // ------------------------------------------------------------------ graph --
  function build() {
    const sr = ctx.sampleRate;
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.22;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musBus = ctx.createGain(); musBus.connect(master);
    ambBus = ctx.createGain(); ambBus.connect(master);
    // gentle saturation for guns and blasts
    gritCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; gritCurve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
    // reverb
    const verb = ctx.createConvolver();
    const len = Math.floor(sr * 2.8), ir = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
    }
    verb.buffer = ir;
    verbIn = ctx.createGain(); verbIn.gain.value = 1;
    const verbOut = ctx.createGain(); verbOut.gain.value = 0.55;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);
    sfxVerb = ctx.createGain(); sfxVerb.connect(verbIn);
    musVerb = ctx.createGain(); musVerb.connect(verbIn);
    // noise
    white = ctx.createBuffer(1, sr * 2, sr);
    { const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    brown = ctx.createBuffer(1, sr * 4, sr);
    { const d = brown.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }

    A.applySettings();
    ambience();
    flameLoop();
    nextStep = ctx.currentTime + 0.1; nextBell = ctx.currentTime + 1.5; nextMoan = ctx.currentTime + 5; nextSiren = ctx.currentTime + 25;
    musicTimer = setInterval(schedule, 60);
    // prime the context on Android WebView / iOS
    const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, sr); b.connect(ctx.destination); b.start();
  }

  // --------------------------------------------------------------- helpers --
  function nz(t, dur, o) {
    const buf = o.buf || white;
    const s = ctx.createBufferSource(); s.buffer = buf; if (o.rate) s.playbackRate.value = o.rate;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    f.Q.value = o.q !== undefined ? o.q : 0.8;
    const g = ctx.createGain(); const a = o.a || 0.002;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
    s.connect(f); f.connect(g); g.connect(o.dest);
    if (o.send) g.connect(o.send);
    const maxOff = Math.max(0, buf.duration - dur - 0.05);
    s.start(t, Math.random() * maxOff); s.stop(t + dur + 0.05);
    return { s, f, g };
  }
  function osc(t, dur, o) {
    const v = ctx.createOscillator(); v.type = o.type || 'sine';
    v.frequency.setValueAtTime(o.f, t);
    if (o.f2) v.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    if (o.detune) v.detune.value = o.detune;
    const g = ctx.createGain(); const a = o.a || 0.003;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
    let src = v;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; v.connect(f); src = f; }
    src.connect(g); g.connect(o.dest);
    if (o.send) g.connect(o.send);
    v.start(t); v.stop(t + dur + 0.05);
    return { v, g };
  }
  // saturated input that still goes through the voice's own gain / panner
  function gritOf(d, vol = 0.85) {
    const ws = ctx.createWaveShaper(); ws.curve = gritCurve; ws.connect(d);
    const g = ctx.createGain(); g.gain.value = vol; g.connect(ws);
    return g;
  }
  function vibrato(node, t, dur, rate, depth) {
    const l = ctx.createOscillator(); l.frequency.value = rate;
    const lg = ctx.createGain(); lg.gain.value = depth;
    l.connect(lg); lg.connect(node.frequency); l.start(t); l.stop(t + dur + 0.05);
  }
  function tremolo(gainNode, t, dur, rate, depth) {
    const l = ctx.createOscillator(); l.frequency.value = rate; l.type = 'square';
    const lg = ctx.createGain(); lg.gain.value = depth;
    l.connect(lg); lg.connect(gainNode.gain); l.start(t); l.stop(t + dur + 0.05);
  }

  // ------------------------------------------------------------ sound set --
  const SFX = {
    rifle(t, d) {
      const r = rnd(0.92, 1.08), gi = gritOf(d, 0.8);
      nz(t, 0.09, { type: 'bandpass', f: 2300 * r, f2: 800, q: 0.9, vol: 0.5, dest: gi });
      nz(t, 0.04, { type: 'highpass', f: 5200, vol: 0.22, dest: d });
      osc(t, 0.08, { type: 'triangle', f: 160 * r, f2: 48, vol: 0.55, dest: gi });
      nz(t + 0.02, 0.3, { type: 'lowpass', f: 900, f2: 200, vol: 0.12, a: 0.01, dest: sfxVerb });
      return 0.35;
    },
    shotgun(t, d) {
      const gi = gritOf(d, 0.9);
      nz(t, 0.24, { type: 'lowpass', f: 3400, f2: 260, q: 0.6, vol: 1, dest: gi });
      nz(t, 0.06, { type: 'highpass', f: 3000, vol: 0.35, dest: d });
      osc(t, 0.2, { type: 'sine', f: 115, f2: 36, vol: 1, dest: gi });
      nz(t + 0.02, 0.6, { type: 'lowpass', f: 1200, f2: 150, vol: 0.25, a: 0.01, dest: sfxVerb });
      nz(t + 0.3, 0.035, { type: 'bandpass', f: 1900, q: 5, vol: 0.28, dest: d });
      nz(t + 0.41, 0.05, { type: 'bandpass', f: 1300, q: 5, vol: 0.32, dest: d });
      return 0.6;
    },
    zap(t, d) {
      const v = osc(t, 0.15, { type: 'sawtooth', f: rnd(900, 1400), vol: 0.12, lp: 5000, dest: d });
      for (let i = 1; i < 7; i++) v.v.frequency.setValueAtTime(rnd(260, 1900), t + i * 0.02);
      nz(t, 0.14, { type: 'bandpass', f: 3600, q: 2.2, vol: 0.32, dest: d });
      nz(t, 0.05, { type: 'highpass', f: 6500, vol: 0.18, dest: d });
      osc(t, 0.12, { type: 'sine', f: 140, f2: 60, vol: 0.25, dest: d });
      return 0.2;
    },
    sniper(t, d) {
      const gi = gritOf(d, 0.9);
      nz(t, 0.07, { type: 'highpass', f: 2400, vol: 0.75, dest: d });
      osc(t, 0.38, { type: 'sawtooth', f: 2600, f2: 110, vol: 0.2, lp: 3200, dest: d });
      osc(t, 0.45, { type: 'sine', f: 95, f2: 30, vol: 1, dest: gi });
      nz(t, 0.25, { type: 'lowpass', f: 2600, f2: 300, vol: 0.5, dest: gi });
      nz(t + 0.03, 0.9, { type: 'lowpass', f: 1600, f2: 120, vol: 0.32, a: 0.01, dest: sfxVerb });
      return 0.9;
    },
    hit(t, d) {
      nz(t, 0.05, { type: 'lowpass', f: 1500, f2: 400, vol: 0.32, dest: d });
      osc(t, 0.06, { type: 'sine', f: rnd(170, 220), f2: 80, vol: 0.26, dest: d });
      return 0.08;
    },
    crit(t, d) {
      nz(t, 0.08, { type: 'bandpass', f: 700, q: 1.4, vol: 0.45, dest: d });
      osc(t, 0.07, { type: 'sine', f: 210, f2: 70, vol: 0.35, dest: d });
      osc(t, 0.14, { type: 'triangle', f: 1760, f2: 1500, vol: 0.09, dest: d });
      return 0.16;
    },
    death(t, d) {
      const r = rnd(0.8, 1.25);
      nz(t, 0.22, { type: 'bandpass', f: 950 * r, f2: 230, q: 1.2, vol: 0.5, dest: d });
      nz(t + 0.015, 0.14, { type: 'lowpass', f: 480, vol: 0.38, dest: d });
      if (Math.random() < 0.35) osc(t, 0.5, { type: 'sawtooth', f: 125 * r, f2: 58, vol: 0.07, lp: 480, a: 0.03, dest: d });
      return 0.5;
    },
    bossdie(t, d) {
      roar(t, d, 0.62, 2.4, 1.2);
      SFX.boom(t + 0.15, d);
      [392, 466.16, 587.33, 783.99].forEach((f, i) => osc(t + 0.9 + i * 0.09, 1.6, { type: 'triangle', f, vol: 0.06, dest: d, send: sfxVerb }));
      return 2.6;
    },
    boom(t, d) {
      const gi = gritOf(d, 0.9);
      nz(t, 1.2, { type: 'lowpass', f: 2400, f2: 55, q: 0.5, vol: 1, a: 0.004, dest: gi });
      osc(t, 0.9, { type: 'sine', f: 82, f2: 26, vol: 1, dest: gi });
      nz(t, 0.12, { type: 'highpass', f: 2200, vol: 0.4, dest: d });
      nz(t, 1.8, { type: 'lowpass', f: 900, f2: 90, vol: 0.45, a: 0.01, buf: brown, dest: sfxVerb });
      return 1.8;
    },
    boomSmall(t, d) {
      const gi = gritOf(d, 0.8);
      nz(t, 0.5, { type: 'lowpass', f: 2600, f2: 90, q: 0.5, vol: 0.8, dest: gi });
      osc(t, 0.4, { type: 'sine', f: 110, f2: 38, vol: 0.8, dest: gi });
      nz(t, 0.8, { type: 'lowpass', f: 900, f2: 120, vol: 0.22, a: 0.01, dest: sfxVerb });
      return 0.8;
    },
    roar(t, d) { roar(t, d, 1, 1.9, 1); return 2; },
    growl(t, d) {
      const r = rnd(0.75, 1.3), dur = rnd(0.5, 0.9);
      const v = osc(t, dur, { type: 'sawtooth', f: 95 * r, f2: 70 * r, vol: 0.12, lp: 600, a: 0.08, dest: d });
      vibrato(v.v, t, dur, rnd(6, 11), 9 * r);
      const n = nz(t, dur, { type: 'bandpass', f: 380 * r, f2: 260 * r, q: 2, vol: 0.2, a: 0.08, dest: d });
      tremolo(n.g, t, dur, 24, 0.12);
      return dur;
    },
    fuse(t, d) {
      nz(t, 0.65, { type: 'highpass', f: 4200, vol: 0.18, a: 0.03, dest: d });
      for (let i = 0; i < 4; i++) osc(t + i * 0.15, 0.06, { type: 'square', f: 1100 + i * 220, vol: 0.06, dest: d });
      return 0.7;
    },
    slam(t, d) {
      const gi = gritOf(d, 0.9);
      osc(t, 0.6, { type: 'sine', f: 64, f2: 24, vol: 1, dest: gi });
      nz(t, 0.7, { type: 'lowpass', f: 1300, f2: 70, vol: 0.9, dest: gi });
      nz(t + 0.05, 0.45, { type: 'bandpass', f: 2600, q: 0.6, vol: 0.18, dest: d });
      nz(t, 1.4, { type: 'lowpass', f: 600, f2: 80, vol: 0.4, buf: brown, dest: sfxVerb });
      return 1.4;
    },
    spit(t, d) {
      nz(t, 0.18, { type: 'bandpass', f: 2100, f2: 450, q: 2, vol: 0.32, dest: d });
      osc(t, 0.12, { type: 'sine', f: 420, f2: 150, vol: 0.12, dest: d });
      return 0.2;
    },
    splat(t, d) {
      nz(t, 0.3, { type: 'bandpass', f: 750, f2: 190, q: 1, vol: 0.45, dest: d });
      nz(t, 0.12, { type: 'lowpass', f: 320, vol: 0.35, dest: d });
      return 0.3;
    },
    glass(t, d) {
      for (let i = 0; i < 5; i++) osc(t + rnd(0, 0.04), rnd(0.08, 0.25), { type: 'sine', f: rnd(2600, 5600), vol: 0.06, dest: d });
      nz(t, 0.18, { type: 'highpass', f: 3600, vol: 0.36, dest: d });
      nz(t + 0.03, 0.7, { type: 'lowpass', f: 300, f2: 1600, vol: 0.42, a: 0.16, dest: d });
      return 0.75;
    },
    hurt(t, d) {
      osc(t, 0.18, { type: 'sawtooth', f: 230, f2: 105, vol: 0.14, lp: 900, dest: d });
      nz(t, 0.08, { type: 'lowpass', f: 900, vol: 0.45, dest: d });
      osc(t, 0.12, { type: 'sine', f: 120, f2: 55, vol: 0.5, dest: d });
      return 0.2;
    },
    // riot shield: a dull clank when it soaks a hit, glass and metal when it gives
    clang(t, d) {
      const r = rnd(0.9, 1.12);
      for (const f of [620, 1430, 2210]) osc(t, rnd(0.12, 0.22), { type: 'triangle', f: f * r, vol: 0.045, dest: d });
      nz(t, 0.05, { type: 'bandpass', f: 2600 * r, q: 2, vol: 0.28, dest: d });
      return 0.25;
    },
    shatter(t, d) {
      SFX.clang(t, d); SFX.glass(t + 0.02, d);
      osc(t, 0.3, { type: 'sine', f: 160, f2: 60, vol: 0.4, dest: d });
      return 0.8;
    },
    scream(t, d) {
      const dur = 1.0;
      for (const [f, v] of [[880, 0.06], [1245, 0.05], [1660, 0.03]]) {
        const o = osc(t, dur, { type: 'sawtooth', f: f * 0.8, f2: f * 1.25, vol: v, lp: 3800, a: 0.06, dest: d, send: sfxVerb });
        vibrato(o.v, t, dur, 13, f * 0.04);
      }
      const n = nz(t, dur, { type: 'bandpass', f: 2400, f2: 3600, q: 2.5, vol: 0.28, a: 0.05, dest: d });
      tremolo(n.g, t, dur, 31, 0.1);
      return dur + 0.1;
    },
    screech(t, d) {
      roar(t, d, 1.9, 1.4, 0.75);
      nz(t, 1.2, { type: 'bandpass', f: 3000, f2: 1700, q: 3, vol: 0.16, a: 0.1, dest: d });
      return 1.5;
    },
    brood(t, d) {
      for (let i = 0; i < 4; i++) SFX.splat(t + i * 0.09, d);
      osc(t, 0.6, { type: 'sawtooth', f: 180, f2: 90, vol: 0.08, lp: 700, a: 0.05, dest: d });
      return 0.8;
    },
    rumble(t, d) {
      nz(t, 0.7, { type: 'lowpass', f: 260, f2: 90, vol: 0.6, a: 0.08, buf: brown, dest: gritOf(d, 0.8) });
      osc(t, 0.5, { type: 'sine', f: 52, f2: 30, vol: 0.5, dest: d });
      return 0.8;
    },
    erupt(t, d) {
      const gi = gritOf(d, 0.85);
      nz(t, 0.45, { type: 'lowpass', f: 1600, f2: 120, vol: 0.85, dest: gi });
      osc(t, 0.35, { type: 'sine', f: 90, f2: 34, vol: 0.8, dest: gi });
      nz(t + 0.05, 0.4, { type: 'bandpass', f: 900, f2: 300, q: 1, vol: 0.25, dest: d });
      return 0.6;
    },
    // Prism Beam: a rising whine over a hot crackle
    laser(t, d) {
      const o = osc(t, 0.9, { type: 'sawtooth', f: 340, f2: 980, vol: 0.07, lp: 2600, a: 0.04, dest: d, send: sfxVerb });
      vibrato(o.v, t, 0.9, 24, 18);
      osc(t, 0.9, { type: 'square', f: 170, f2: 490, vol: 0.035, lp: 1400, a: 0.04, dest: d });
      const n = nz(t, 0.85, { type: 'bandpass', f: 4200, q: 3, vol: 0.12, a: 0.05, dest: d });
      tremolo(n.g, t, 0.85, 40, 0.06);
      return 1.0;
    },
    // Flak Cannon launch: a hollow thump
    // ---- Black Market weapons and special cards ----
    // a mortar tube: hollow pop and a whistle as the shell climbs
    mortar(t, d) {
      const gi = gritOf(d, 0.7);
      osc(t, 0.18, { type: 'sine', f: 120, f2: 45, vol: 0.6, dest: gi });
      nz(t, 0.12, { type: 'bandpass', f: 600, f2: 200, q: 1.2, vol: 0.35, dest: gi });
      osc(t + 0.05, 0.5, { type: 'sine', f: 1400, f2: 2300, vol: 0.035, a: 0.1, dest: d });
      nz(t + 0.02, 0.5, { type: 'lowpass', f: 700, f2: 150, vol: 0.12, a: 0.01, dest: sfxVerb });
      return 0.6;
    },
    knife(t, d) {
      const r = rnd(0.9, 1.1);
      nz(t, 0.12, { type: 'bandpass', f: 3200 * r, f2: 1400, q: 2.5, vol: 0.22, a: 0.02, dest: d });
      osc(t, 0.06, { type: 'triangle', f: 2600 * r, f2: 1900, vol: 0.025, dest: d });
      return 0.15;
    },
    disc(t, d) {
      const o = osc(t, 0.4, { type: 'sawtooth', f: 520, f2: 760, vol: 0.05, lp: 2400, a: 0.03, dest: d });
      vibrato(o.v, t, 0.4, 30, 25);
      nz(t, 0.3, { type: 'bandpass', f: 2600, f2: 3800, q: 4, vol: 0.09, a: 0.05, dest: d });
      return 0.45;
    },
    // a bright metallic ping when the disc bounces
    ping(t, d) {
      const r = rnd(0.95, 1.12);
      osc(t, 0.16, { type: 'sine', f: 2100 * r, f2: 1800 * r, vol: 0.08, dest: d, send: sfxVerb });
      osc(t, 0.1, { type: 'triangle', f: 4300 * r, vol: 0.025, dest: d });
      nz(t, 0.03, { type: 'highpass', f: 4000, vol: 0.12, dest: d });
      return 0.2;
    },
    frost(t, d) {
      const r = rnd(0.95, 1.08);
      osc(t, 0.25, { type: 'sine', f: 1600 * r, f2: 2600 * r, vol: 0.05, dest: d, send: sfxVerb });
      nz(t, 0.18, { type: 'highpass', f: 3500, f2: 7000, vol: 0.1, a: 0.01, dest: d });
      osc(t, 0.12, { type: 'triangle', f: 380 * r, f2: 220, vol: 0.12, dest: d });
      return 0.3;
    },
    // ice locking up: crackle and a glassy chime
    freeze(t, d) {
      for (let i = 0; i < 4; i++) nz(t + i * 0.03, 0.05, { type: 'highpass', f: 2600 + i * 500, vol: 0.16, dest: d });
      osc(t + 0.05, 0.45, { type: 'sine', f: 2900, f2: 2700, vol: 0.05, dest: d, send: sfxVerb });
      osc(t + 0.05, 0.35, { type: 'sine', f: 4350, f2: 4100, vol: 0.02, dest: d });
      return 0.5;
    },
    thump(t, d) {
      const gi = gritOf(d, 0.9);
      osc(t, 0.3, { type: 'sine', f: 90, f2: 32, vol: 0.85, dest: gi });
      nz(t, 0.22, { type: 'lowpass', f: 700, f2: 120, vol: 0.5, buf: brown, dest: gi });
      nz(t + 0.03, 0.5, { type: 'lowpass', f: 400, f2: 90, vol: 0.2, a: 0.02, buf: brown, dest: sfxVerb });
      return 0.55;
    },
    // ball lightning: a fizzing hum that swells and crackles
    ball(t, d) {
      const o = osc(t, 0.7, { type: 'sawtooth', f: 95, f2: 140, vol: 0.06, lp: 900, a: 0.15, dest: d });
      vibrato(o.v, t, 0.7, 14, 9);
      const n = nz(t, 0.7, { type: 'bandpass', f: 2400, f2: 4200, q: 2, vol: 0.12, a: 0.1, dest: d });
      tremolo(n.g, t, 0.7, 23, 0.08);
      return 0.75;
    },
    harpoon(t, d) {
      const gi = gritOf(d, 0.8);
      osc(t, 0.12, { type: 'triangle', f: 210, f2: 70, vol: 0.5, dest: gi });
      nz(t, 0.08, { type: 'bandpass', f: 1600, f2: 500, q: 1.5, vol: 0.35, dest: gi });
      // the line paying out
      nz(t + 0.04, 0.35, { type: 'bandpass', f: 4200, f2: 2400, q: 6, vol: 0.07, a: 0.04, dest: d });
      return 0.4;
    },
    glob(t, d) {
      const r = rnd(0.9, 1.1);
      osc(t, 0.16, { type: 'sine', f: 240 * r, f2: 520 * r, vol: 0.25, dest: d });
      nz(t, 0.14, { type: 'lowpass', f: 900, f2: 300, vol: 0.25, dest: d });
      osc(t + 0.06, 0.1, { type: 'sine', f: 600 * r, f2: 900 * r, vol: 0.08, dest: d });
      return 0.25;
    },
    // a swarm taking off: many detuned buzzing wings
    buzz(t, d) {
      for (let i = 0; i < 3; i++) {
        const o = osc(t + i * 0.04, 0.9, { type: 'sawtooth', f: 170 + i * 23, f2: 210 + i * 17, vol: 0.03, lp: 1500, a: 0.12, dest: d });
        vibrato(o.v, t, 0.95, 40 + i * 7, 12);
      }
      nz(t, 0.9, { type: 'bandpass', f: 1200, q: 3, vol: 0.05, a: 0.15, dest: d });
      return 0.95;
    },
    swish(t, d) {
      const r = rnd(0.9, 1.15);
      nz(t, 0.16, { type: 'bandpass', f: 900 * r, f2: 3600 * r, q: 1.4, vol: 0.32, a: 0.03, dest: d });
      nz(t + 0.03, 0.06, { type: 'highpass', f: 3000, vol: 0.08, dest: d });
      return 0.2;
    },
    // blood beams: a low pulsing suck
    leech(t, d) {
      const o = osc(t, 0.7, { type: 'sine', f: 110, f2: 70, vol: 0.12, a: 0.1, dest: d });
      vibrato(o.v, t, 0.7, 5, 14);
      nz(t, 0.6, { type: 'lowpass', f: 600, f2: 250, vol: 0.12, a: 0.15, buf: brown, dest: d });
      return 0.75;
    },
    // a soul tearing loose: a ghostly rising wail
    soul(t, d) {
      const o = osc(t, 0.6, { type: 'sine', f: 380, f2: 1150, vol: 0.09, a: 0.05, dest: d, send: sfxVerb });
      vibrato(o.v, t, 0.6, 7, 18);
      osc(t, 0.5, { type: 'triangle', f: 570, f2: 1700, vol: 0.03, a: 0.05, dest: d });
      nz(t, 0.4, { type: 'bandpass', f: 2000, f2: 5000, q: 3, vol: 0.06, a: 0.05, dest: d });
      return 0.65;
    },
    // a bounty claimed: coins and a bell
    bounty(t, d) {
      for (let i = 0; i < 5; i++) osc(t + i * 0.055, 0.12, { type: 'triangle', f: 1600 + i * 220, vol: 0.06, dest: d });
      osc(t + 0.28, 0.7, { type: 'sine', f: 1320, vol: 0.09, dest: d, send: sfxVerb });
      osc(t + 0.28, 0.5, { type: 'sine', f: 1980, vol: 0.04, dest: d });
      return 1.0;
    },
    flak(t, d) {
      const gi = gritOf(d, 0.8);
      osc(t, 0.22, { type: 'sine', f: 150, f2: 50, vol: 0.7, dest: gi });
      nz(t, 0.16, { type: 'lowpass', f: 1800, f2: 300, vol: 0.5, dest: gi });
      nz(t + 0.02, 0.4, { type: 'lowpass', f: 900, f2: 160, vol: 0.14, a: 0.01, dest: sfxVerb });
      return 0.45;
    },
    // Nova's plasma orb: a rising electric thwum
    plasma(t, d) {
      const r = rnd(0.94, 1.06);
      osc(t, 0.22, { type: 'sine', f: 300 * r, f2: 880 * r, vol: 0.15, dest: d });
      osc(t, 0.16, { type: 'square', f: 150 * r, f2: 85, vol: 0.045, lp: 1100, dest: d });
      nz(t, 0.15, { type: 'bandpass', f: 1700 * r, f2: 3400, q: 3, vol: 0.12, dest: d });
      nz(t + 0.01, 0.35, { type: 'lowpass', f: 1100, f2: 280, vol: 0.06, a: 0.01, dest: sfxVerb });
      return 0.4;
    },
    // a singularity tearing open: a low, wavering roar that swells
    vortex(t, d) {
      const dur = 2.4;
      const o = osc(t, dur, { type: 'sawtooth', f: 46, f2: 110, vol: 0.13, lp: 480, a: 0.3, dest: gritOf(d, 0.6) });
      vibrato(o.v, t, dur, 6, 7);
      const n = nz(t, dur, { type: 'bandpass', f: 260, f2: 1300, q: 1.6, vol: 0.24, a: 0.35, buf: brown, dest: d, send: sfxVerb });
      tremolo(n.g, t, dur, 9, 0.08);
      osc(t, 0.6, { type: 'sine', f: 72, f2: 34, vol: 0.5, dest: d });
      return dur + 0.1;
    },
    // ...and collapsing: a sharp suck-in, then a heavy thud
    implode(t, d) {
      const gi = gritOf(d, 0.9);
      osc(t, 0.2, { type: 'sine', f: 60, f2: 240, vol: 0.4, dest: d });
      nz(t, 0.17, { type: 'bandpass', f: 400, f2: 3200, q: 1.5, vol: 0.3, dest: d });
      osc(t + 0.17, 0.7, { type: 'sine', f: 120, f2: 30, vol: 1, dest: gi });
      nz(t + 0.17, 0.6, { type: 'lowpass', f: 2600, f2: 120, vol: 0.85, dest: gi });
      nz(t + 0.2, 1.3, { type: 'lowpass', f: 1400, f2: 100, vol: 0.35, a: 0.02, dest: sfxVerb });
      return 1.5;
    },
    // weapon evolution: a rising major chord and a shimmer
    evolve(t, d) {
      [261.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc(t + i * 0.06, 1.3, { type: 'triangle', f, vol: 0.075, a: 0.02, dest: d, send: sfxVerb }));
      osc(t, 0.9, { type: 'sawtooth', f: 110, f2: 220, vol: 0.06, lp: 1200, a: 0.05, dest: d });
      nz(t, 1.0, { type: 'highpass', f: 5000, f2: 9000, vol: 0.07, a: 0.2, dest: d, send: sfxVerb });
      osc(t, 0.5, { type: 'sine', f: 90, f2: 40, vol: 0.6, dest: d });
      return 1.4;
    },
    playerdie(t, d) {
      osc(t, 1.8, { type: 'sawtooth', f: 260, f2: 38, vol: 0.2, lp: 700, dest: d, send: sfxVerb });
      osc(t, 1.8, { type: 'sawtooth', f: 263, f2: 40, vol: 0.16, lp: 700, dest: d });
      osc(t, 1.2, { type: 'sine', f: 70, f2: 25, vol: 0.9, dest: d });
      nz(t, 0.5, { type: 'lowpass', f: 900, f2: 100, vol: 0.6, dest: d });
      return 1.9;
    },
    ready(t, d) {
      osc(t, 0.12, { type: 'sine', f: 880, vol: 0.12, dest: d });
      osc(t + 0.08, 0.24, { type: 'sine', f: 1320, vol: 0.12, dest: d, send: sfxVerb });
      return 0.35;
    },
    throw(t, d) { nz(t, 0.28, { type: 'bandpass', f: 500, f2: 1700, q: 1.2, vol: 0.3, a: 0.08, dest: d }); return 0.3; },
    dash(t, d) {
      nz(t, 0.26, { type: 'bandpass', f: 2600, f2: 480, q: 1, vol: 0.5, a: 0.02, dest: d });
      osc(t, 0.2, { type: 'sawtooth', f: 300, f2: 950, vol: 0.07, lp: 2200, dest: d });
      return 0.3;
    },
    deploy(t, d) {
      osc(t, 0.05, { type: 'square', f: 220, vol: 0.18, dest: d });
      nz(t, 0.05, { type: 'bandpass', f: 3000, q: 3, vol: 0.35, dest: d });
      osc(t + 0.06, 0.35, { type: 'sawtooth', f: 200, f2: 720, vol: 0.06, lp: 1500, dest: d });
      nz(t + 0.42, 0.04, { type: 'bandpass', f: 2500, q: 4, vol: 0.35, dest: d });
      return 0.5;
    },
    jet(t, d) {
      const n = nz(t, 2.0, { type: 'lowpass', f: 300, vol: 0.55, a: 0.6, dest: d });
      n.f.frequency.linearRampToValueAtTime(2600, t + 0.9); n.f.frequency.linearRampToValueAtTime(350, t + 2);
      osc(t, 2.0, { type: 'sawtooth', f: 360, f2: 120, vol: 0.06, lp: 1200, a: 0.6, dest: d });
      return 2.1;
    },
    whoosh(t, d) {
      nz(t, 0.9, { type: 'lowpass', f: 200, f2: 3200, vol: 0.7, a: 0.12, dest: d });
      nz(t + 0.1, 1.3, { type: 'lowpass', f: 900, vol: 0.3, a: 0.1, dest: sfxVerb });
      osc(t, 0.6, { type: 'sine', f: 75, f2: 38, vol: 0.5, dest: d });
      return 1.4;
    },
    turret(t, d) {
      nz(t, 0.06, { type: 'bandpass', f: 3300, q: 1, vol: 0.26, dest: d });
      osc(t, 0.05, { type: 'triangle', f: 240, f2: 90, vol: 0.22, dest: d });
      return 0.08;
    },
    drone(t, d) {
      osc(t, 0.07, { type: 'square', f: 1900, f2: 650, vol: 0.05, dest: d });
      nz(t, 0.04, { type: 'highpass', f: 4200, vol: 0.08, dest: d });
      return 0.08;
    },
    thunderZap(t, d) {
      nz(t, 0.35, { type: 'bandpass', f: 4200, f2: 800, q: 1.5, vol: 0.55, dest: d });
      for (let i = 0; i < 5; i++) nz(t + i * 0.035, 0.03, { type: 'highpass', f: 3000, vol: rnd(0.2, 0.5), dest: d });
      osc(t, 0.3, { type: 'sine', f: 130, f2: 40, vol: 0.45, dest: d });
      nz(t, 0.6, { type: 'bandpass', f: 1800, f2: 400, vol: 0.18, dest: sfxVerb });
      return 0.6;
    },
    saw(t, d) {
      osc(t, 0.09, { type: 'sawtooth', f: rnd(900, 1300), vol: 0.06, lp: 4200, dest: d });
      nz(t, 0.08, { type: 'bandpass', f: 5200, q: 3, vol: 0.14, dest: d });
      return 0.1;
    },
    rocket(t, d) {
      nz(t, 0.6, { type: 'bandpass', f: 600, f2: 1900, q: 0.8, vol: 0.4, a: 0.05, dest: d });
      osc(t, 0.4, { type: 'sawtooth', f: 150, f2: 520, vol: 0.06, lp: 1500, dest: d });
      return 0.6;
    },
    // Rivet: a heavy, punchy cannon round
    autocannon(t, d) {
      const r = rnd(0.9, 1.1), gi = gritOf(d, 0.85);
      nz(t, 0.07, { type: 'bandpass', f: 1500 * r, f2: 480, q: 0.9, vol: 0.42, dest: gi });
      osc(t, 0.1, { type: 'triangle', f: 118 * r, f2: 38, vol: 0.6, dest: gi });
      nz(t, 0.03, { type: 'highpass', f: 4200, vol: 0.14, dest: d });
      nz(t + 0.015, 0.22, { type: 'lowpass', f: 700, f2: 180, vol: 0.1, a: 0.01, dest: sfxVerb });
      return 0.26;
    },
    // a micro-missile leaving its tube: a short rising hiss
    missile(t, d) {
      const r = rnd(0.85, 1.15);
      nz(t, 0.3, { type: 'bandpass', f: 900 * r, f2: 2600 * r, q: 1.1, vol: 0.24, a: 0.015, dest: d });
      osc(t, 0.2, { type: 'sawtooth', f: 260 * r, f2: 820 * r, vol: 0.03, lp: 2200, dest: d });
      nz(t, 0.035, { type: 'highpass', f: 3800, vol: 0.1, dest: d });
      return 0.34;
    },
    // ...and landing: a tight pop with a low thump
    mslHit(t, d) {
      const gi = gritOf(d, 0.75);
      nz(t, 0.26, { type: 'lowpass', f: 2400, f2: 160, q: 0.5, vol: 0.5, dest: gi });
      osc(t, 0.2, { type: 'sine', f: rnd(125, 150), f2: 45, vol: 0.5, dest: gi });
      nz(t, 0.4, { type: 'lowpass', f: 900, f2: 140, vol: 0.12, a: 0.01, dest: sfxVerb });
      return 0.42;
    },
    // the pods run dry: two heavy clacks and a reload whirr
    reload(t, d) {
      nz(t, 0.05, { type: 'bandpass', f: 1400, q: 4, vol: 0.42, dest: d });
      nz(t + 0.09, 0.06, { type: 'bandpass', f: 900, q: 4, vol: 0.46, dest: d });
      osc(t + 0.12, 0.55, { type: 'sawtooth', f: 90, f2: 240, vol: 0.05, lp: 900, dest: d });
      return 0.7;
    },
    heal(t, d) {
      [523.25, 659.25, 783.99].forEach((f, i) => osc(t + i * 0.06, 0.32, { type: 'sine', f, vol: 0.1, dest: d, send: sfxVerb }));
      nz(t, 0.3, { type: 'highpass', f: 6000, vol: 0.04, a: 0.05, dest: d });
      return 0.5;
    },
    magnet(t, d) {
      const v = osc(t, 0.55, { type: 'sine', f: 300, f2: 1500, vol: 0.16, dest: d });
      tremolo(v.g, t, 0.55, 18, 0.06);
      return 0.6;
    },
    nuke(t, d) {
      SFX.boom(t, d);
      osc(t, 2.6, { type: 'sine', f: 52, f2: 18, vol: 1, dest: gritOf(d) });
      nz(t, 3.2, { type: 'lowpass', f: 1600, f2: 45, vol: 0.8, a: 0.01, buf: brown, dest: d, send: sfxVerb });
      osc(t, 1.2, { type: 'sine', f: 3100, f2: 1400, vol: 0.04, dest: d });
      return 3.3;
    },
    crate(t, d) {
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => osc(t + i * 0.055, 0.7, { type: 'triangle', f, vol: 0.08, dest: d, send: sfxVerb }));
      nz(t, 0.5, { type: 'highpass', f: 7000, vol: 0.05, a: 0.1, dest: d });
      return 1;
    },
    wave(t, d) {
      for (const dt of [0, 0.42]) {
        osc(t + dt, 0.7, { type: 'sine', f: 72, f2: 34, vol: 0.9, dest: d });
        nz(t + dt, 0.3, { type: 'lowpass', f: 320, vol: 0.5, dest: d, send: sfxVerb });
      }
      osc(t + 0.2, 2.0, { type: 'sawtooth', f: 110, vol: 0.08, lp: 650, a: 0.4, dest: d, send: sfxVerb });
      osc(t + 0.2, 2.0, { type: 'sawtooth', f: 116.54, vol: 0.07, lp: 650, a: 0.4, dest: d });
      return 2.3;
    },
    bossWave(t, d) {
      const v = osc(t, 2.6, { type: 'sawtooth', f: 380, vol: 0.08, lp: 1800, a: 0.1, dest: d, send: sfxVerb });
      v.v.frequency.linearRampToValueAtTime(620, t + 0.65); v.v.frequency.linearRampToValueAtTime(380, t + 1.3);
      v.v.frequency.linearRampToValueAtTime(620, t + 1.95); v.v.frequency.linearRampToValueAtTime(380, t + 2.6);
      for (const dt of [0, 0.5, 1.0]) osc(t + dt, 0.8, { type: 'sine', f: 66, f2: 30, vol: 0.9, dest: d });
      return 2.7;
    },
    clear(t, d) {
      [392, 493.88, 587.33, 783.99].forEach((f, i) => osc(t + i * 0.07, 1.3, { type: 'triangle', f, vol: 0.06, a: 0.02, dest: d, send: sfxVerb }));
      return 1.5;
    },
    levelup(t, d) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => osc(t + i * 0.055, 0.5, { type: 'triangle', f, vol: 0.09, dest: d, send: sfxVerb }));
      nz(t, 0.6, { type: 'highpass', f: 6500, vol: 0.05, a: 0.1, dest: d });
      return 0.8;
    },
    pick(t, d) {
      nz(t, 0.08, { type: 'bandpass', f: 1200, q: 2, vol: 0.45, dest: d });
      osc(t, 0.45, { type: 'triangle', f: 1046.5, vol: 0.1, dest: d, send: sfxVerb });
      osc(t + 0.05, 0.45, { type: 'triangle', f: 1567.98, vol: 0.07, dest: d });
      return 0.5;
    },
    click(t, d) { osc(t, 0.04, { type: 'square', f: 1400, vol: 0.04, dest: d }); return 0.05; },
    buy(t, d) {
      osc(t, 0.08, { type: 'square', f: 987.77, vol: 0.05, dest: d });
      osc(t + 0.08, 0.3, { type: 'square', f: 1318.5, vol: 0.05, dest: d, send: sfxVerb });
      return 0.4;
    },
  };

  function roar(t, d, pitch, dur, vol) {
    for (const [f, v] of [[64, 0.3], [96, 0.22], [129, 0.12]]) {
      const o = osc(t, dur, { type: 'sawtooth', f: f * 1.3 * pitch, f2: f * 0.75 * pitch, vol: v * vol, lp: 750, a: 0.15, dest: d, send: sfxVerb });
      vibrato(o.v, t, dur, 7, f * 0.08);
    }
    const n = nz(t, dur, { type: 'bandpass', f: 420 * pitch, f2: 190 * pitch, q: 1.5, vol: 0.55 * vol, a: 0.12, dest: d });
    tremolo(n.g, t, dur, 27, 0.2 * vol);
  }

  // ------------------------------------------------------------- ambience --
  function ambience() {
    const rain = ctx.createBufferSource(); rain.buffer = white; rain.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1100;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    const rg = ctx.createGain(); rg.gain.value = 0.075;
    rain.connect(hp); hp.connect(lp); lp.connect(rg); rg.connect(ambBus); rain.start();
    const wind = ctx.createBufferSource(); wind.buffer = brown; wind.loop = true;
    const wl = ctx.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 380;
    const wg = ctx.createGain(); wg.gain.value = 0.12;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(wg.gain); lfo.start();
    wind.connect(wl); wl.connect(wg); wg.connect(ambBus); wind.start();
    // howl: band-passed noise whose pitch wanders, silent until the whiteout
    const howl = ctx.createBufferSource(); howl.buffer = white; howl.loop = true;
    const hb = ctx.createBiquadFilter(); hb.type = 'bandpass'; hb.frequency.value = 520; hb.Q.value = 7;
    const hlfo = ctx.createOscillator(); hlfo.frequency.value = 0.11; const hlg = ctx.createGain(); hlg.gain.value = 260;
    hlfo.connect(hlg); hlg.connect(hb.frequency); hlfo.start();
    const hg = ctx.createGain(); hg.gain.value = 0;
    howl.connect(hb); hb.connect(hg); hg.connect(ambBus); howl.start();
    amb = { rg, wg, wl, lg, hg };
    applyWeather(0.01);
  }
  function applyWeather(tc = 1.5) {
    if (!amb) return;
    const t = ctx.currentTime, snow = weather === 'snow', g = gustK;
    amb.rg.gain.setTargetAtTime(snow ? 0 : 0.075, t, tc);
    amb.wg.gain.setTargetAtTime(snow ? 0.2 + g * 0.22 : 0.12, t, tc);
    amb.lg.gain.setTargetAtTime(snow ? 0.1 : 0.06, t, tc);
    amb.wl.frequency.setTargetAtTime(snow ? 520 + g * 500 : 380, t, tc);
    amb.hg.gain.setTargetAtTime(snow ? 0.05 + g * 0.11 : 0, t, tc);
  }
  function flameLoop() {
    const s = ctx.createBufferSource(); s.buffer = brown; s.loop = true; s.playbackRate.value = 1.6;
    const lo = ctx.createBiquadFilter(); lo.type = 'lowpass'; lo.frequency.value = 650;
    const s2 = ctx.createBufferSource(); s2.buffer = white; s2.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.6;
    const g2 = ctx.createGain(); g2.gain.value = 0.16;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 11; const lg = ctx.createGain(); lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(g2.gain); lfo.start();
    s.connect(lo); lo.connect(g); s2.connect(bp); bp.connect(g2); g2.connect(g); g.connect(sfxBus);
    s.start(); s2.start();
    flame = { g };
  }

  // ---------------------------------------------------------------- score --
  // A slow drone + bell motif that always plays, a pulsing bass line during waves and
  // tense tremolo strings during boss fights. Scheduled ahead with a look-ahead timer.
  let drone = null;
  function startDrone() {
    const t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 4);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 2;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.045; const lg = ctx.createGain(); lg.gain.value = 170;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    for (const [fr, det] of [[55, -6], [55, 7], [82.41, 3], [110, -4]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det; o.connect(f); o.start();
    }
    const sub = ctx.createOscillator(); sub.frequency.value = 55; const sg = ctx.createGain(); sg.gain.value = 0.35; sub.connect(sg); sg.connect(g); sub.start();
    f.connect(g); g.connect(musBus); g.connect(musVerb);
    drone = { g, f };
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    if (!drone) startDrone();
    const now = ctx.currentTime;
    const ahead = now + 0.3;
    if (nextStep < now - 0.25) nextStep = now + 0.05;
    if (nextBell < now - 1) nextBell = now + 0.5;
    if (nextMoan < now - 1) nextMoan = now + 3;
    if (nextSiren < now - 1) nextSiren = now + 20;
    // bells
    while (nextBell < ahead) {
      const f = SCALE[[0, 0, 1, 2, 4, 1, 5, 3][(Math.random() * 8) | 0]] * (Math.random() < 0.3 ? 0.5 : 1);
      bell(nextBell, f, intensity >= 2 ? 0.035 : 0.05);
      if (Math.random() < 0.35) bell(nextBell + 0.42, f * (Math.random() < 0.5 ? 1.0595 : 0.9439), 0.03);
      nextBell += intensity >= 1 ? rnd(2.2, 4.4) : rnd(3, 6.5);
    }
    // ambient moans and a far-away siren: the city is not empty
    while (nextMoan < ahead) {
      if (G.settings.sfx) distantMoan(nextMoan);
      nextMoan += rnd(7, 16);
    }
    while (nextSiren < ahead) {
      if (G.settings.sfx) { if (weather === 'snow') howlFar(nextSiren); else siren(nextSiren); }
      nextSiren += rnd(45, 80);
    }
    // rhythm
    const bpm = intensity >= 2 ? 124 : 100, sixteenth = 60 / bpm / 4;
    while (nextStep < ahead) {
      const s = step % 16;
      if (s === 0) intensity = wantIntensity; // switch layers on bar lines
      if (intensity >= 1) {
        if (s === 0 || s === 3 || s === 8 || s === 11) kick(nextStep, s === 0 ? 0.55 : 0.4);
        if (s % 2 === 0) bass(nextStep, [55, 55, 55, 58.27, 55, 55, 65.41, 61.74][(s / 2) | 0] * (s % 4 === 2 ? 2 : 1), sixteenth * 1.8);
        if (intensity >= 2 && s % 4 === 2) hat(nextStep);
        if (intensity >= 2 && s === 0) strings(nextStep, sixteenth * 16);
      }
      nextStep += sixteenth; step++;
    }
  }
  function bell(t, f, v) {
    osc(t, 3.2, { type: 'sine', f, vol: v, a: 0.004, dest: musBus, send: musVerb });
    osc(t, 1.6, { type: 'sine', f: f * 2.76, vol: v * 0.35, a: 0.004, dest: musBus, send: musVerb });
    osc(t, 0.8, { type: 'sine', f: f * 5.4, vol: v * 0.12, a: 0.004, dest: musBus });
  }
  function kick(t, v) {
    osc(t, 0.32, { type: 'sine', f: 120, f2: 38, vol: v, dest: musBus });
    nz(t, 0.03, { type: 'lowpass', f: 1800, vol: v * 0.25, dest: musBus });
  }
  function bass(t, f, dur) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 6;
    fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(110, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function hat(t) { nz(t, 0.04, { type: 'highpass', f: 7500, vol: 0.05, dest: musBus }); }
  function strings(t, dur) {
    for (const f of [440, 466.16]) {
      const o = osc(t, dur, { type: 'sawtooth', f, vol: 0.022, lp: 2200, a: 0.3, dest: musBus, send: musVerb });
      tremolo(o.g, t, dur, 7, 0.012);
    }
  }
  function distantMoan(t) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const g = ctx.createGain(); g.gain.value = rnd(0.25, 0.45);
    if (p) { p.pan.value = rnd(-0.9, 0.9); g.connect(p); p.connect(ambBus); } else g.connect(ambBus);
    const r = rnd(0.7, 1.2), dur = rnd(1.2, 2.2);
    const o = osc(t, dur, { type: 'sawtooth', f: 150 * r, f2: 95 * r, vol: 0.06, lp: 520, a: 0.4, dest: g, send: musVerb });
    vibrato(o.v, t, dur, 5, 6);
    nz(t, dur, { type: 'bandpass', f: 500 * r, f2: 300 * r, q: 3, vol: 0.05, a: 0.4, dest: g });
  }
  // far off in the whiteout, something howls back
  function howlFar(t) {
    const g = ctx.createGain(); g.gain.value = 0.5; g.connect(ambBus);
    for (const [dt, f0, det] of [[0, 360, 0], [0.4, 345, 9]]) {
      const o = osc(t + dt, 4.2, { type: 'triangle', f: f0, vol: 0.02, a: 0.7, lp: 900, dest: g, send: musVerb });
      o.v.detune.value = det;
      o.v.frequency.linearRampToValueAtTime(f0 * 1.6, t + dt + 1.1);
      o.v.frequency.linearRampToValueAtTime(f0 * 1.5, t + dt + 2.8);
      o.v.frequency.linearRampToValueAtTime(f0 * 1.15, t + dt + 4.2);
    }
  }
  function siren(t) {
    const g = ctx.createGain(); g.gain.value = 0.5; g.connect(ambBus);
    const o = osc(t, 7, { type: 'sine', f: 520, vol: 0.022, a: 2.5, lp: 1200, dest: g, send: musVerb });
    for (let i = 0; i < 4; i++) { o.v.frequency.linearRampToValueAtTime(820, t + i * 1.75 + 0.85); o.v.frequency.linearRampToValueAtTime(520, t + i * 1.75 + 1.75); }
  }

  return A;
}


// =====================================================================================
// AUDIO — procedural ambience (rain, wind, thunder). Files by ID come in later phases.
// =====================================================================================
const AUDIO = { ctx: null, master: null, rainG: null, roofG: null, windG: null, windF: null, started: false };
function noiseBuffer(ctx, seconds = 4, color = 'pink') {
  const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (color === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } } }
  return buf;
}
function startAudio() {
  if (AUDIO.started || (TEST_MODE && !AUDIO.forceTest)) return; AUDIO.started = true;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = new AC(); AUDIO.ctx = ctx; AUDIO.master = ctx.createGain(); AUDIO.master.gain.value = 0.9; AUDIO.master.connect(ctx.destination);
  const loop = (buf) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
  const pink = noiseBuffer(ctx, 5, 'pink'), brown = noiseBuffer(ctx, 6, 'brown');
  // rain hiss (high) and patter (band)
  const r1 = loop(pink), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400; AUDIO.rainG = ctx.createGain(); AUDIO.rainG.gain.value = 0; r1.connect(hp).connect(AUDIO.rainG).connect(AUDIO.master);
  const r2 = loop(pink), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.6; AUDIO.roofG = ctx.createGain(); AUDIO.roofG.gain.value = 0; r2.connect(bp).connect(AUDIO.roofG).connect(AUDIO.master);
  // wind
  const w = loop(brown); AUDIO.windF = ctx.createBiquadFilter(); AUDIO.windF.type = 'lowpass'; AUDIO.windF.frequency.value = 380; AUDIO.windG = ctx.createGain(); AUDIO.windG.gain.value = 0.15; w.connect(AUDIO.windF).connect(AUDIO.windG).connect(AUDIO.master);
  AUDIO.thunder = (delay = 2) => {
    if (!AUDIO.ctx) return; const t0 = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = brown; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(80, t0 + 5);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(1.4, t0 + 0.15); g.gain.exponentialRampToValueAtTime(0.5, t0 + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 6.5);
    s.connect(f).connect(g).connect(AUDIO.master); s.start(t0, Math.random() * 2); s.stop(t0 + 7);
  };
}
function updateAudio(dt) {
  if (!AUDIO.ctx) return; const t = AUDIO.ctx.currentTime, r = STATE.rain;
  const I = MILL.inside, c = camera.position, shed = I && c.x > I.x0 && c.x < I.x1 && c.z > I.z0 && c.z < I.z1 && c.y < I.y + 11, ins = STATE.indoor || shed ? 1 : 0; // indoors the hiss drops away and the rain drums on the roof instead
  AUDIO.rainG.gain.setTargetAtTime(r * (ins ? 0.12 : 0.55), t, 0.4); AUDIO.roofG.gain.setTargetAtTime(r * (shed ? 0.95 : ins ? 0.6 : 0.35), t, 0.4);
  const gust = 0.5 + 0.5 * Math.sin(U.time.value * 0.23) * Math.sin(U.time.value * 0.071 + 1);
  AUDIO.windG.gain.setTargetAtTime((0.08 + gust * (0.1 + r * 0.25)) * (ins ? 0.35 : 1), t, 0.8); AUDIO.windF.frequency.setTargetAtTime(250 + gust * 500, t, 0.8);
}

// =====================================================================================
// SECOND SECOND, TO HEAR — the town goes behind a wall, something is drawn in backwards, and a finger goes round the rim of a glass. The nearer somebody dead, the more glasses. All made here.
// =====================================================================================
const SGS = { g: null, o: [], w: null, was: -1 };
function sightSound(what) {
  if (!audioOn()) return; const ctx = AUDIO.ctx, t = ctx.currentTime, o = nearOut(0.8), n = (len, f0, f1, q, v, up) => { const s = tsNoise(ctx, len + 0.1), f = bq('bandpass', f0, q), g = gn(0); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); if (up) { g.gain.linearRampToValueAtTime(v * 0.25, t + len * 0.6); g.gain.linearRampToValueAtTime(v, t + len * 0.96); g.gain.linearRampToValueAtTime(0, t + len); } else { g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.setTargetAtTime(0, t + 0.015, len / 4); } chain(s, f, g, o); s.start(t); s.stop(t + len + 0.08); };
  const ring = (f, v, len) => { const s = ctx.createOscillator(), g = gn(0); s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * 0.985, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setTargetAtTime(0, t + 0.03, len / 4); chain(s, g, o); s.start(t); s.stop(t + len); };
  if (what === 'in') { n(0.55, 500, 3200, 0.9, 0.8, true); n(0.5, 180, 420, 1.2, 0.95, true); for (const [f, v] of [[622, 0.12], [933, 0.07], [1560, 0.035]]) ring(f, v, 2.4); }
  else if (what === 'out') { n(0.7, 2600, 380, 0.8, 0.7); ring(466, 0.1, 0.9); }
  else { ring(233, 0.16, 0.5); ring(247, 0.16, 0.5); n(0.3, 700, 300, 1, 0.4); }
}
function sightHum() {   // from updateAudio, every picture
  const k = SECOND.k; if (!audioOn() || (k < 0.01 && SGS.was <= 0)) return; const ctx = AUDIO.ctx;
  if (!SGS.g || SGS.ctx !== ctx) { SGS.ctx = ctx; SGS.was = -1; SGS.g = gn(0); SGS.o = [[415.3, 0.5], [418.1, 0.42], [622.2, 0.3], [932.3, 0.16], [1245, 0.08]].map(([f, v], i) => { const s = ctx.createOscillator(), g = gn(0); s.type = 'sine'; s.frequency.value = f; chain(s, g, SGS.g); s.start(); return { s, g, v, i }; }); const w = tsNoise(ctx, 4); w.loop = true; SGS.wf = bq('bandpass', 2400, 5); SGS.w = gn(0); chain(w, SGS.wf, SGS.w, SGS.g); w.start(); chain(SGS.g, AUDIO.master); }
  const q = Math.round(k * 50) / 50, near = clamp(SECOND.near, 0, 1), t = U.time.value; if (q !== SGS.was) { SGS.was = q; glide(SGS.g.gain, 0.16 * q, 0.06); glide(AUDIO.sight.frequency, AUDIO.open * Math.pow(780 / AUDIO.open, q), 0.05); }
  for (const o of SGS.o) glide(o.g.gain, o.v * (o.i < 2 ? 0.7 : near) * (0.75 + 0.25 * Math.sin(t * (2.1 + o.i * 0.73) + o.i)), 0.1); glide(SGS.w.gain, 0.5 * near * (0.6 + 0.4 * Math.sin(t * 5.3)), 0.1); glide(SGS.wf.frequency, 2100 + 700 * Math.sin(t * 1.9), 0.1);
}

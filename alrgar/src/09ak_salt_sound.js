// =====================================================================================
// SALT, HEARD — grains running out of a tin spout onto boards or wet asphalt, a sack picked up, and the short hiss when something wet comes too close to it.
// =====================================================================================
function saltSound(what, p) {
  if (!audioOn()) return; const ctx = AUDIO.ctx, t = ctx.currentTime, out = voiceAt(p, what === 'pour' ? 1.1 : 1.6), hit = (at, type, f, q, v, d, up = 0.004) => { const z = tsNoise(ctx, d + 0.03), g = gn(0); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + up); g.gain.exponentialRampToValueAtTime(0.001, t + at + d); chain(z, bq(type, f, q), g, out); z.start(t + at); };
  if (what === 'pour') { hit(0, 'highpass', 5200 + 900 * Math.random(), 0.6, 0.11, 0.2, 0.05); hit(0.02, 'bandpass', 3300 + 700 * Math.random(), 1.1, 0.09, 0.19, 0.06); for (let i = 0; i < 3; i++) hit(0.17 * Math.random(), 'bandpass', 4200 + 3600 * Math.random(), 6, 0.2, 0.012, 0.001); }   // a stream, and single grains that jump
  else if (what === 'sack') { hit(0, 'bandpass', 700, 0.8, 0.7, 0.16, 0.03); hit(0.05, 'highpass', 3600, 0.6, 0.22, 0.34, 0.08); hit(0.3, 'bandpass', 1300, 0.9, 0.4, 0.14, 0.02); }
  else { hit(0, 'highpass', 3900, 0.7, 0.45, 0.75, 0.03); hit(0.04, 'bandpass', 2100, 1.4, 0.3, 0.5, 0.05); for (let i = 0; i < 6; i++) hit(0.1 + 0.5 * Math.random(), 'bandpass', 1600 + 2600 * Math.random(), 4, 0.35, 0.03, 0.002); }   // water on a stove
}

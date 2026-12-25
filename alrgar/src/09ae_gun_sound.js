// =====================================================================================
// THE GUNS, TO HEAR — made here, not recorded: the crack, the body and the wind of a shot, its echo off the hills (indoors: off the walls), break-open action, shells, the click of an empty chamber.
// Phones have no bass: every sound has a part above 300 Hz (test/sound.py).
// =====================================================================================
function gunSound(what, id = '', shell = '') {
  if (!audioOn()) return; const ctx = AUDIO.ctx, t = ctx.currentTime, R = (a, b) => a + Math.random() * (b - a);
  const burst = (at, len, type, f0, f1, Q, v, out, att = 0.001) => { const n = tsNoise(ctx, len + 0.05), f = bq(type, f0, Q), g = gn(0); f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + len); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + att); g.gain.exponentialRampToValueAtTime(0.0001, at + len); chain(n, f, g, out); n.start(at); n.stop(at + len + 0.03); };
  const tap = (at, f, len, v, out, type = 'triangle') => { const o = ctx.createOscillator(), g = gn(0); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.7, at + len); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, at + len); chain(o, g, out); o.start(at); o.stop(at + len + 0.02); };
  if (what === 'shot') {
    const inside = STATE.indoor, big = id === 'gun' ? 1 : id === 'rev' ? 0.72 : 0.42, out = nearOut(0.86 * big), far = nearOut(0.5 * big * (inside ? 0.35 : 1)), p = R(0.94, 1.06);
    if (id === 'flare') { burst(t, 0.09, 'bandpass', 1500, 500, 0.8, 0.9, out); burst(t + 0.02, 1.5, 'bandpass', 2600, 5200, 1.6, 0.16, out, 0.05); burst(t + 0.02, 1.2, 'highpass', 5200, 7000, 0.7, 0.07, out, 0.1); return; }
    burst(t, 0.09, 'highpass', 2400 * p, 1300, 0.6, 1.3, out, 0.0006); burst(t, 0.42, 'bandpass', 1500 * p, 620, 0.5, 2.6, out, 0.001); burst(t, 0.6, 'lowpass', 4200 * p, 420, 0.7, 1.1, out); burst(t + 0.004, 1.3, 'lowpass', 1500 * p, 260, 0.8, 0.8, out);
    { const o = ctx.createOscillator(), g = gn(0); o.frequency.setValueAtTime(128 * p, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); chain(o, g, out); o.start(t); o.stop(t + 0.36); }
    if (shell === 'salt') burst(t + 0.02, 0.2, 'highpass', 6200, 4200, 0.7, 0.16, out, 0.01);   // salt hisses
    const E = inside ? [[0.028, 0.34, 2200], [0.06, 0.24, 1500], [0.11, 0.15, 1000]] : [[0.21, 0.3, 1500], [0.43, 0.22, 1050], [0.78, 0.17, 800], [1.25, 0.12, 640], [1.9, 0.07, 520]]; for (const [d, v, f] of E) burst(t + d * R(0.9, 1.1), inside ? 0.6 : 1.5 + d, 'bandpass', f * 1.3, f * 0.55, 0.45, v * 3.2, far, inside ? 0.004 : 0.05);   // the town, the wood, the far shore
    return; }
  const o = nearOut(0.8);
  if (what === 'click') { tap(t, 2900, 0.02, 0.5, o, 'square'); tap(t + 0.012, 1300, 0.03, 0.4, o); }
  else if (what === 'open' && id === 'gun') { tap(t + 0.03, 1700, 0.03, 0.45, o); burst(t + 0.05, 0.05, 'bandpass', 2400, 1500, 2, 0.4, o); tap(t + 0.26, 620, 0.07, 0.6, o); tap(t + 0.265, 1900, 0.05, 0.3, o); burst(t + 0.3, 0.09, 'bandpass', 3600, 2200, 3, 0.2, o); }
  else if (what === 'open') { tap(t + 0.02, 2300, 0.025, 0.4, o); tap(t + 0.12, 1100, 0.04, 0.45, o); }
  else if (what === 'in') { const p = R(0.93, 1.08); burst(t - 0.0, 0.06, 'bandpass', 1500 * p, 900, 1.6, 0.35, o, 0.006); tap(t + 0.05, 950 * p, 0.05, 0.55, o); tap(t + 0.052, 2700 * p, 0.03, 0.22, o); }
  else if (what === 'shut') { tap(t, 420, 0.09, 0.85, o); tap(t, 1250, 0.06, 0.6, o); tap(t + 0.006, 3100, 0.035, 0.35, o, 'square'); burst(t, 0.045, 'bandpass', 2600, 1200, 1.2, 0.6, o); }
  else if (what === 'draw') { burst(t + 0.08, 0.3, 'bandpass', 700, 1500, 0.8, 0.22, o, 0.1); if (id === 'gun') { tap(t + 0.36, 900, 0.04, 0.22, o); tap(t + 0.4, 2100, 0.03, 0.14, o); } }
  else if (what === 'swing') burst(t + 0.12, 0.2, 'bandpass', 700, 2100, 1.4, 0.4, o, 0.08);
}
function shellSound() { if (!audioOn()) return; const ctx = AUDIO.ctx, t = ctx.currentTime, o = nearOut(0.16), p = 0.9 + Math.random() * 0.2; for (const [d, f, l] of [[0, 1900, 0.03], [0.004, 3400, 0.06], [0.07, 2300, 0.03]]) { const q = ctx.createOscillator(), g = gn(0); q.type = 'triangle'; q.frequency.value = f * p; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.6, t + d + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + d + l); chain(q, g, o); q.start(t + d); q.stop(t + d + l + 0.02); } }

// =====================================================================================
// THE DROWNED AND THE HURT, TO HEAR — all made here. They have no voice; what one hears is water: wading, dripping steps, cloth, the hiss of salt, and a bathtub emptied at once when iron finds them.
// Every sound has a part above 300 Hz (phones have no bass; test/sound.py).
// =====================================================================================
function _wash(out, t, len, f0, f1, q, v, att = 0.02) { const ctx = AUDIO.ctx, end = len * 1.45, n = tsNoise(ctx, end + 0.06), f = bq('bandpass', f0, q), g = gn(0); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(0, t + att, (len - att) / 3.4); chain(n, f, g, out); n.start(t); n.stop(t + end + 0.03); }   // swells up in att, dies away over the rest
function _drop(out, t, f, v) { const ctx = AUDIO.ctx, o = ctx.createOscillator(), g = gn(0); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.05); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075); chain(o, g, out); o.start(t); o.stop(t + 0.09); }   // a bubble bursting rings upward
function drownSound(what, pos, k = 1) {
  if (!audioOn()) return; const ctx = AUDIO.ctx, t = ctx.currentTime, R = (a, b) => a + Math.random() * (b - a), out = voiceAt(pos, { wade: 0.9, step: 0.7, salt: 1.1, iron: 1.35, pass: 1.1, gone: 1.1, lunge: 1.3, grab: 1.7, climb: 1.2 }[what] * (0.5 + 0.5 * k));
  if (what === 'wade') { _wash(out, t, 0.5, R(500, 700), R(900, 1300), 0.8, 0.5, 0.14); _wash(out, t + 0.1, 0.4, 2200, 1400, 0.9, 0.16, 0.1); for (let i = 0; i < 3; i++) _drop(out, t + R(0.15, 0.6), R(420, 900), 0.2); }
  else if (what === 'step') { _wash(out, t, 0.09, 420, 300, 0.9, 0.8, 0.004); _wash(out, t + 0.03, 0.2, 1500, 2600, 1.1, 0.4, 0.05); for (let i = 0; i < 2; i++) _drop(out, t + R(0.15, 0.5), R(700, 1500), 0.14); }   // a full shoe
  else if (what === 'salt') { _wash(out, t, 1.3 + 0.7 * k, 5200, 3100, 0.7, 0.55, 0.012); _wash(out, t, 0.22, 900, 380, 0.8, 1.0, 0.004); for (let i = 0; i < 9; i++) _wash(out, t + R(0.05, 1.1), 0.05, R(3800, 7000), 3000, 3, 0.3, 0.003); }
  else if (what === 'iron') { _wash(out, t, 0.3, 1100, 330, 0.7, 1.4, 0.003); _wash(out, t + 0.02, 0.5, 2600, 900, 0.8, 0.5, 0.01); }
  else if (what === 'pass') { _wash(out, t, 0.24, 1600, 500, 0.8, 0.9, 0.004); for (let i = 0; i < 4; i++) _drop(out, t + R(0.08, 0.5), R(500, 1100), 0.16); }
  else if (what === 'gone') { _wash(out, t, 1.1, 1500, 420, 0.6, 1.5, 0.05); _wash(out, t + 0.1, 1.5, 3400, 1300, 0.7, 0.5, 0.1); for (let i = 0; i < 14; i++) _drop(out, t + 0.2 + Math.pow(Math.random(), 1.6) * 2.2, R(380, 1300), 0.2); }
  else if (what === 'climb') { _wash(out, t, 0.9, 700, 1500, 0.7, 0.9, 0.3); for (let i = 0; i < 12; i++) _drop(out, t + R(0.3, 2.6), R(600, 1500), 0.18); for (const d of [0.45, 0.75, 1.9, 2.6]) _wash(out, t + d, 0.1, 480, 330, 1, 0.9, 0.004); }
  else if (what === 'lunge') { _wash(out, t, 0.45, 600, 1900, 0.8, 1.0, 0.2); }
  else if (what === 'grab') { _wash(out, t, 0.16, 520, 340, 0.8, 1.5, 0.004); _wash(out, t + 0.05, 0.7, 1200, 700, 0.6, 0.6, 0.05); for (let i = 0; i < 6; i++) _drop(out, t + R(0.1, 1.2), R(300, 640), 0.3); }
}
// a man's breath through a tight throat: out hard when he is hit, in and out when he has run too far
function _breath(out, t, len, v, f, rise) { for (const [m, q, w] of [[1, 4, 1], [2.6, 5, 0.6], [4.4, 3, 0.35]]) _wash(out, t, len, f * m, f * m * rise, q, v * w, len * 0.42); }
function hurtSound(n) { if (!audioOn()) return; const t = AUDIO.ctx.currentTime, o = nearOut(1); _wash(o, t, 0.12, 460, 320, 0.8, 0.9, 0.003); _breath(o, t + 0.03, 0.3 + 0.012 * n, 1.1, 620, 0.72); }
function pantSound(k) { if (!audioOn()) return; const t = AUDIO.ctx.currentTime, o = nearOut(0.3 + 0.42 * k); _breath(o, t, 0.36, 0.7, 760, 1.18); _breath(o, t + 0.5, 0.45, 0.9, 640, 0.8); }

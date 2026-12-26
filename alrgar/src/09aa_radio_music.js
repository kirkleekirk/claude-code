// =====================================================================================
// WHAT THE RADIO PLAYS — six songs nobody has ever heard of, played by small instruments worked out here: plucked strings (a delay line that
// loses its brightness), a tine piano, vibraphone, reed organ, pedal steel, a singing group that only goes "ooh", handbells, brushes.
// A song is text: chords per bar, tunes as note/beats, and an order of parts. Its style writes bass, chords and drums. songPlay() lays the notes
// out a second or two ahead on the sound clock, so it costs next to nothing while driving. A file with the song's id would be played instead.
// =====================================================================================
const RSR = 16000, RN = new Map(), NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => { let n = NOTE[s[0]], i = 1; while (s[i] === '#' || s[i] === 'b') n += s[i++] === '#' ? 1 : -1; return n + 12 * (+s.slice(i) + 1); };
const CHORDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m6: [0, 3, 7, 9], 6: [0, 4, 7, 9], m7b5: [0, 3, 6, 10] };
const chordOf = (s) => { const m = /^([A-G][#b]?)(.*)$/.exec(s), r = midi(m[1] + '0') % 12; return { r, t: CHORDS[m[2]] }; };
// ---------------------------------------------------------------- the instruments, one buffer per note. A closed function: its text also runs in a worker beside the game, so a phone never stops for it
function radioBand() {
const RSR = 16000, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SNT = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(i / 4096 * 6.283185307)), sn = (p) => { const x = p * 651.8986469, i = Math.floor(x), k = i & 4095; return SNT[k] + (SNT[k + 1] - SNT[k]) * (x - i); };   // a sine from a table: five times quicker, and a phone works these out while it draws
const TAB = new Map(), wave1 = (key, f) => { let t = TAB.get(key); if (!t) { t = new Float32Array(2049); for (let i = 0; i < 2049; i++) t[i] = f(i / 2048 * 6.283185307); TAB.set(key, t); } return t; };
function pluck(m, { sec = 2.4, t60 = 2.6, soft = 0.5, dark = 0.45, pick = 0.17, body = 0, r = Math.random }) {
  const f = hz(m), n = Math.floor(RSR * sec), o = new Float32Array(n), P = RSR / f - 0.5 - dark * 0.5, N = Math.floor(P), fr = P - N, L = new Float32Array(N + 2), g = Math.pow(0.001, 1 / (f * t60)); let lp = 0; for (let i = 0; i < N; i++) { lp += (r() * 2 - 1 - lp) * (1 - soft * 0.85); L[i] = lp; }
  { const q = Math.max(1, Math.floor(N * pick)), c = L.slice(); let s = 0; for (let i = 0; i < N; i++) { L[i] = c[i] - c[(i - q + N) % N]; s += L[i]; } s /= N; let e = 0; for (let i = 0; i < N; i++) { L[i] -= s; e += L[i] * L[i]; } e = Math.sqrt(e / N) || 1; for (let i = 0; i < N; i++) L[i] /= e; }
  let k = 0, z = 0, y0 = 0, b1 = 0, b2 = 0; const M = N + 1; for (let i = 0; i < n; i++) { const a = L[k], b = L[(k + 1) % M], d = a + (b - a) * (1 - fr), y = d * (1 - dark) + y0 * dark; y0 = d; z = y * g; L[(k + N) % M] = z; k = (k + 1) % M; b1 += (d - b1) * 0.05; b2 += (b1 - b2) * 0.05; o[i] = d + body * b2 * 4; } return o;
}
const RINST = {
  gtr: (m) => { const o = pluck(m, { sec: 2.8, t60: m < 52 ? 3.4 : 2.4, soft: 0.45, dark: 0.36, body: 0.25 }); return shape(o, 1.3, 2.8); },
  bari: (m) => { const o = pluck(m, { sec: 5.4, t60: m < 48 ? 6.5 : 4.6, soft: 0.3, dark: 0.3, pick: 0.11, body: 0.35 }), f = hz(m); let l = 0; for (let i = 0; i < o.length; i++) { const t = i / RSR; o[i] = o[i] * (0.8 + 0.3 * Math.exp(-t * 9)) + 0.5 * sn(6.2832 * f * t) * Math.exp(-t * 0.9) * Math.min(1, t * 90); l += (o[i] - l) * 0.62; o[i] = l; } return shape(o, 1.25, 5.4); },
  mute: (m) => shape(pluck(m, { sec: 0.5, t60: 0.34, soft: 0.6, dark: 0.5, body: 0.4 }), 1.1, 0.5),
  bass: (m) => { const o = pluck(m, { sec: 1.7, t60: 1.25, soft: 0.93, dark: 0.5, pick: 0.3, body: 0.6 }), f = hz(m); for (let i = 0; i < o.length; i++) { const t = i / RSR; o[i] = o[i] * 0.55 + 0.9 * sn(6.2832 * f * t) * Math.exp(-t * 2.4) * Math.min(1, t * 160); } return shape(o, 1, 1.7); },
  vib: (m) => bell(m, 2.6, [[1, 1, 1.5], [4, 0.22, 6], [10.1, 0.05, 18]], 0.28),
  hand: (m) => bell(m, 2.8, [[1, 1, 1.2], [2, 0.34, 1.9], [3, 0.42, 2.4], [4.2, 0.16, 4], [5.4, 0.1, 6]], 0),
  ep: (m) => { const f = hz(m), n = Math.floor(RSR * 2.2), o = new Float32Array(n), a = lerp(1.5, 0.6, clamp((m - 45) / 40, 0, 1)); for (let i = 0; i < n; i++) { const t = i / RSR; o[i] = (sn(6.2832 * f * t + a * Math.exp(-t * 3.2) * sn(6.2832 * f * t)) + 0.13 * Math.exp(-t * 16) * sn(6.2832 * f * 13.02 * t)) * Math.exp(-t * lerp(1.1, 2.4, clamp((m - 45) / 40, 0, 1))) * Math.min(1, t * 260); } return shape(o, 1, 2.2); },
  org: (m) => sung(m, 3.2, 'org', (p) => sn(p) + 0.55 * sn(2 * p) + 0.42 * sn(3 * p) + 0.2 * sn(4 * p) + 0.12 * sn(6 * p), 6.1, 0.0035, 0.012, 0.05),
  ooh: (m) => voices(m, 3.2, [[330, 90, 1], [820, 110, 0.32], [2350, 200, 0.045]], 0.09),
  aah: (m) => voices(m, 3.6, [[720, 110, 1], [1120, 130, 0.55], [2600, 220, 0.12]], 0.16),
  steel: (m) => { const o = sung(m, 3.2, 'steel', (p) => { let s = 0; for (let k = 1; k < 9; k++) s += sn(k * p + k * 0.7) / Math.pow(k, 1.25) * (k % 2 ? 1 : 0.8); return s; }, 5.4, 0.006, 0.02, 0.1); for (let i = 0; i < o.length; i++) o[i] *= Math.exp(-i / RSR * 0.55); return o; },
  pad: (m) => { const o = new Float32Array(RSR * 5); let l1 = 0, l2 = 0; const f = hz(m), D = [0.9965, 1.0031, 1.0002, 0.5011], ph = [0.1, 0.63, 0.37, 0.8]; for (let i = 0; i < o.length; i++) { let s = 0; for (let k = 0; k < 4; k++) { ph[k] = (ph[k] + f * D[k] / RSR) % 1; s += (ph[k] * 2 - 1) * (k === 3 ? 0.4 : 0.6); } const c = 0.07 + 0.05 * sn(i / RSR * 0.9); l1 += (s - l1) * c; l2 += (l1 - l2) * c; o[i] = l2; } return shape(o, 1, 5, 0.6); },
  whis: (m) => { const f = hz(m), o = new Float32Array(RSR * 2.6); let p = 0, b1 = 0, b2 = 0; const q = 2 * Math.cos(6.2832 * f / RSR) * 0.995; for (let i = 0; i < o.length; i++) { const t = i / RSR; p += 6.2832 * f * (1 + 0.007 * sn(6.2832 * 5.3 * t) * smooth(0.18, 0.6, t) - 0.03 * Math.exp(-t * 30)) / RSR; const y = (Math.random() * 2 - 1) * 0.02 + q * b1 - 0.99 * b2; b2 = b1; b1 = y; o[i] = sn(p) + 0.03 * sn(2 * p) + y * 0.16; } return shape(o, 1, 2.6, 0.03); },
};
function shape(o, drive, sec, att = 0.0015) { let p = 0; for (let i = 0; i < o.length; i++) p = Math.max(p, Math.abs(o[i])); const n = o.length, a = Math.max(1, att * RSR), z = Math.floor(RSR * Math.min(0.12, sec * 0.2)); for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] / p * drive) / Math.tanh(drive) * Math.min(1, i / a) * Math.min(1, (n - i) / z); return o; }
function bell(m, sec, parts, trem) { const f = hz(m), o = new Float32Array(Math.floor(RSR * sec)); for (const [k, a, d] of parts) { if (k * f > RSR * 0.46) continue; for (let i = 0; i < o.length; i++) { const t = i / RSR; o[i] += a * sn(6.2832 * f * k * t) * Math.exp(-t * d) * (1 - trem + trem * Math.cos(6.2832 * 5.6 * t)); } } return shape(o, 1, sec); }
function sung(m, sec, key, wave, vf, vd, att) { const f = hz(m), W = wave1(key, wave), o = new Float32Array(Math.floor(RSR * sec)); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / RSR; p += 2048 * f * (1 + vd * sn(6.2832 * vf * t) * smooth(0.15, 0.7, t)) / RSR; if (p >= 2048) p -= 2048; const k = p | 0; o[i] = W[k] + (W[k + 1] - W[k]) * (p - k); } return shape(o, 1, sec, att); }
function voices(m, sec, F, att) {   // three singers a little apart, each a buzzing throat through the same mouth
  const f = hz(m), n = Math.floor(RSR * sec), src = new Float32Array(n), o = new Float32Array(n); for (const [d, v, p0] of [[1, 5.1, 0], [1.0045, 4.7, 0.4], [0.9962, 5.6, 0.7]]) { let p = p0, l = 0; for (let i = 0; i < n; i++) { const t = i / RSR; p = (p + f * d * (1 + 0.006 * sn(6.2832 * v * t + p0 * 9) * smooth(0.1, 0.6, t)) / RSR) % 1; const s = p < 0.62 ? sn(Math.PI * p / 0.62) ** 2 : 0; src[i] += s - l; l = s; } }
  for (const [c, w, a] of F) { const R = Math.exp(-Math.PI * w / RSR), q = 2 * R * Math.cos(6.2832 * c / RSR), k = 1 - R; let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = src[i] * k + q * y1 - R * R * y2; y2 = y1; y1 = y; o[i] += y * a; } } for (let i = 0; i < n; i++) o[i] += (Math.random() * 2 - 1) * 0.0006; return shape(o, 1, sec, att);
}
const RDRUM = {
  kick: () => { const o = new Float32Array(RSR * 0.32); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / RSR; p += 6.2832 * (52 + 70 * Math.exp(-t * 34)) / RSR; o[i] = sn(p) * Math.exp(-t * 13) + 0.12 * (Math.random() * 2 - 1) * Math.exp(-t * 200); } return shape(o, 1.2, 0.32); },
  snare: () => { const o = new Float32Array(RSR * 0.3); let l = 0; for (let i = 0; i < o.length; i++) { const t = i / RSR, w = Math.random() * 2 - 1; l += (w - l) * 0.3; o[i] = (w - l) * Math.exp(-t * 19) * 0.8 + 0.7 * sn(6.2832 * 186 * t) * Math.exp(-t * 26); } return shape(o, 1.2, 0.3); },
  brush: () => { const o = new Float32Array(RSR * 0.26); let l = 0, h = 0; for (let i = 0; i < o.length; i++) { const t = i / RSR, w = Math.random() * 2 - 1; l += (w - l) * 0.5; h += (l - h) * 0.12; o[i] = (l - h) * (Math.exp(-t * 24) + 0.25 * Math.exp(-t * 7)); } return shape(o, 1, 0.26, 0.006); },
  stir: () => { const o = new Float32Array(RSR * 0.9); let l = 0, h = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length, w = Math.random() * 2 - 1; l += (w - l) * 0.35; h += (l - h) * 0.1; o[i] = (l - h) * sn(Math.PI * t) ** 1.5; } return shape(o, 1, 0.9, 0.1); },
  ride: () => { const o = new Float32Array(RSR * 1.1); let l = 0; for (let i = 0; i < o.length; i++) { const t = i / RSR; let s = 0; for (const [f, a] of [[3170, 1], [4283, 0.8], [5391, 0.7], [6733, 0.5], [8119, 0.4]]) s += a * sn(6.2832 * f * t + 2 * sn(6.2832 * f * 0.271 * t)); const w = Math.random() * 2 - 1; l += (w - l) * 0.4; o[i] = s * 0.2 * Math.exp(-t * 4.2) + (w - l) * 0.5 * Math.exp(-t * 60); } return shape(o, 1, 1.1); },
  hat: () => { const o = new Float32Array(RSR * 0.07); let l = 0; for (let i = 0; i < o.length; i++) { const w = Math.random() * 2 - 1; l += (w - l) * 0.6; o[i] = (w - l) * Math.exp(-i / RSR * 75); } return shape(o, 1, 0.07); },
  rim: () => { const o = new Float32Array(RSR * 0.09); for (let i = 0; i < o.length; i++) { const t = i / RSR; o[i] = (sn(6.2832 * 1720 * t) + 0.6 * sn(6.2832 * 930 * t)) * Math.exp(-t * 85); } return shape(o, 1.4, 0.09); },
};
return (ins, m) => (RDRUM[ins] ? RDRUM[ins]() : RINST[ins](m));
}
const DRUMS = new Set(['kick', 'snare', 'brush', 'stir', 'ride', 'hat', 'rim']), BAND = { make: null, job: null, asked: new Set() };
function noteIn(k, d) { const b = AUDIO.ctx.createBuffer(1, d.length, RSR); b.getChannelData(0).set(d); RN.set(k, b); return b; }
function noteBuf(ins, m) { const k = ins + m; return RN.get(k) || noteIn(k, (BAND.make ??= radioBand())(ins, m)); }
function bandFor(list) {   // the notes of the next song, please. list: [instrument, midi]. Everything else is forgotten
  const want = new Set([...list, ...(BAND.keep || [])].map((n) => n[0] + n[1])); for (const k of RN.keys()) if (!want.has(k)) RN.delete(k); for (const k of BAND.asked) if (!want.has(k)) BAND.asked.delete(k); BAND.todo = (BAND.todo || []).filter((n) => want.has(n[0] + n[1])); bandMore(list);
}
function bandMore(list) {
  if (BAND.job === null && !AUDIO.bounce) { try { const u = URL.createObjectURL(new Blob([`const f=(${radioBand})();onmessage=(e)=>{const [i,m]=e.data,d=f(i,m);postMessage([i+m,d],[d.buffer])}`], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = (e) => { const [k, d] = e.data; if (BAND.asked.has(k) && AUDIO.ctx) noteIn(k, d); }; w.onerror = () => { BAND.job = false; BAND.todo = [...BAND.asked].map((k) => k.match(/^(\D+)(\d+)$/)).filter(Boolean).map((q) => [q[1], +q[2]]); BAND.asked.clear(); }; BAND.job = w; } catch (e) { BAND.job = false; } }
  for (const [i, m] of list) { const k = i + m; if (RN.has(k) || BAND.asked.has(k)) continue; if (BAND.job) { BAND.asked.add(k); BAND.job.postMessage([i, m]); } else if (!(BAND.todo ??= []).some((n) => n[0] === i && n[1] === m)) BAND.todo.push([i, m]); }
}
function bandReady(list) {   // 0 to 1. Without a worker one note is made per call
  if (!BAND.job) for (let k = AUDIO.bounce ? 99 : 1; k > 0 && BAND.todo?.length; k--) noteBuf(...BAND.todo.shift()); let n = 0; for (const [i, m] of list) if (RN.has(i + m)) n++; return list.length ? n / list.length : 1;
}
// ---------------------------------------------------------------- the songs. ch: chords per bar (two in a bar: Ab/Bb7), me: the tune, note/beats
const T3 = '.6667', T1 = '.3333', T4 = '1.3333';
const SONGS = {
  lantern: { id: 'MUS_JUKEBOX', name: 'Lantern Eyes', by: 'the Nightjars', style: 'doowop', bpm: 63, beats: 4, wow: 0.0022, order: ['I', 'A:gtr', 'A2:gtr', 'B:vib', 'A2:gtr', 'E'], parts: {
    I: { ch: 'Eb Cm Ab Bb7', me: '' },
    A: { ch: 'Eb Cm Ab Bb7 Eb Cm Ab/Bb7 Eb', me: `G4/1 Bb4/${T4} Ab4/${T1} G4/${T1} Eb4/1  Eb4/${T3} F4/${T1} G4/1.6667 Eb4/${T1} C4/1  C4/${T3} Eb4/${T1} Ab4/${T4} G4/${T3} F4/1  F4/2 D4/${T3} F4/${T1} Ab4/1  G4/1 Bb4/${T4} C5/${T1} Bb4/${T1} G4/1  C5/${T4} Bb4/${T3} G4/1 Eb4/1  Ab4/1 G4/${T3} F4/${T1} F4/${T3} Eb4/${T1} D4/1  Eb4/3 r/1` },
    A2: { ch: 'Eb Cm Ab Bb7 Eb Cm Ab/Bb7 Eb', me: `Bb4/${T3} G4/${T1} Eb5/2 D5/${T3} Bb4/${T1}  C5/${T4} Bb4/${T3} G4/2  Ab4/${T3} C5/${T1} Eb5/${T4} C5/${T3} Ab4/1  Bb4/2 Ab4/${T3} F4/${T1} D4/1  Eb4/${T3} G4/${T1} Bb4/${T4} C5/${T1} Bb4/${T1} G4/1  G4/${T4} F4/${T3} Eb4/1 C4/1  C4/${T3} Eb4/${T1} Ab4/1 Ab4/${T3} F4/${T1} D4/1  Eb4/3 r/1` },
    B: { ch: 'Ab Abm Eb C7 F7 F7 Bb7 Bb7', me: `C5/2 Eb5/1 C5/1  Cb5/2 Eb5/1 Cb5/1  Bb4/${T4} G4/${T3} Bb4/2  C5/1 Bb4/1 G4/1 E4/1  F4/1 A4/1 C5/${T4} Eb5/${T3}  C5/2 A4/2  Bb4/1 D5/1 F5/${T4} Eb5/${T1} D5/${T1}  Bb4/3 r/1` },
    E: { ch: 'Ab Abm Eb Eb', me: `C5/2 Ab4/2  Cb5/2 Ab4/2  Bb4/2 G4/2  Eb4/4` } } },
  lowtide: { id: 'MUS_SURF', name: 'Low Tide', by: 'the Breakwaters', style: 'surf', bpm: 104, beats: 4, wow: 0, order: ['I', 'A:gtr', 'A:gtr', 'B:gtr', 'A:gtr', 'E'], parts: {
    I: { ch: 'Em Em Em Em', me: '' },
    A: { ch: 'Em Em D Em C D B7 Em', me: 'E3/1.5 F#3/.5 G3/1 B3/1  A3/.5 G3/.5 F#3/.5 G3/.5 E3/2  D3/1.5 E3/.5 F#3/1 A3/1  G3/.5 F#3/.5 E3/3  C4/1.5 B3/.5 G3/1 E3/1  A3/1 F#3/1 D3/1 A3/1  B3/1.5 A3/.5 F#3/1 D#3/1  E3/4' },
    B: { ch: 'G D Am Em C G B7 B7', me: 'D4/2 B3/1 G3/1  A3/3 F#3/1  C4/2 A3/1 E3/1  G3/3 r/1  E4/2 C4/1 G3/1  D4/2 B3/2  F#4/1 D#4/1 B3/1 A3/1  F#3/2 B3/2' },
    E: { ch: 'Em D Em Em', me: 'G3/1 F#3/1 E3/1 B2/1  D3/1 F#3/1 A3/2  E3/4  r/4' } } },
  forty: { id: '', name: 'Forty Miles of Fir', by: 'Hank Dell and the Cutbacks', style: 'waltz', bpm: 98, beats: 3, wow: 0, order: ['I', 'A:steel', 'B:gtr', 'A:steel', 'E'], parts: {
    I: { ch: 'G D7 G G', me: '' },
    A: { ch: 'G G C G G G D7 D7 G G7 C G D7 D7 G G', me: 'D4/1 G4/1 B4/1  B4/1 G4/2  E4/1 G4/1 C5/1  B4/3  D5/1 B4/1 G4/1  D4/1 G4/2  F#4/1 A4/1 C5/1  A4/3  D4/1 G4/1 B4/1  D5/1 B4/1 F4/1  E4/1 G4/1 C5/1  B4/2 G4/1  A4/1 B4/1 C5/1  F#4/2 A4/1  G4/3  G4/2 r/1' },
    B: { ch: 'C C G G D7 D7 G G7 C C G Em A7 A7 D7 D7', me: 'E5/2 C5/1  G4/1 C5/2  D5/2 B4/1  G4/3  C5/2 A4/1  F#4/1 A4/2  B4/2 G4/1  F4/2 G4/1  E4/1 G4/1 C5/1  E5/2 C5/1  D5/1 B4/1 G4/1  E4/1 G4/1 B4/1  C#5/2 A4/1  E4/1 A4/2  D5/1 C5/1 A4/1  F#4/2 r/1' },
    E: { ch: 'C D7 G G', me: 'E4/1 G4/1 C5/1  A4/1 F#4/1 D4/1  G4/3  r/3' } } },
  raincheck: { id: '', name: 'Rain Check', by: 'the Del Marsh Trio', style: 'bossa', bpm: 118, beats: 4, wow: 0, order: ['I', 'A:whis', 'A:vib', 'B:vib', 'A:whis', 'E'], parts: {
    I: { ch: 'Dmaj7 A7 Dmaj7 A7', me: '' },
    A: { ch: 'Dmaj7 Bm7 Em7 A7 Dmaj7 Bm7 Em7/A7 Dmaj7', me: 'F#4/1.5 A4/1.5 C#5/1  B4/1.5 A4/1.5 F#4/1  G4/1.5 B4/1.5 E4/1  C#4/2 E4/1 G4/1  F#4/1.5 A4/1.5 D5/1  D5/1.5 B4/1.5 A4/1  G4/1 B4/1 A4/1 E4/1  F#4/3 r/1' },
    B: { ch: 'Gmaj7 Gm6 F#m7 B7 Em7 A7 Dmaj7 A7', me: 'B4/1.5 D5/1.5 F#5/1  E5/1.5 D5/1.5 Bb4/1  A4/1.5 C#5/1.5 E5/1  D#5/2 B4/2  G4/1.5 B4/1.5 D5/1  C#5/1.5 A4/1.5 G4/1  F#4/3 r/1  r/4' },
    E: { ch: 'Em7 A7 Dmaj7 Dmaj7', me: 'B4/1.5 G4/1.5 E4/1  C#4/2 E4/2  D4/4  r/4' } } },
  lighthouse: { id: '', name: "Nobody's Lighthouse", by: 'the Vera Quill Quartet', style: 'lounge', bpm: 58, beats: 4, wow: 0, order: ['I', 'A:vib', 'A:whis', 'B:vib', 'A:vib', 'E'], parts: {
    I: { ch: 'Cm6 Fm7 Cm6 G7', me: '' },
    A: { ch: 'Cm6 Fm7 Cm6 G7 Abmaj7 Fm7 Dm7b5/G7 Cm6', me: `G4/1.6667 Eb4/${T1} D4/${T3} Eb4/1.3333  Ab4/1 G4/${T3} F4/2.3333  Eb4/1 G4/1 C5/2  B4/2.6667 r/1.3333  C5/1.6667 Bb4/${T1} G4/1 Eb4/1  Ab4/1 F4/1 Eb4/2  D4/1 F4/1 B3/1 D4/1  C4/3 r/1` },
    B: { ch: 'Fm7 Bb7 Ebmaj7 Abmaj7 Dm7b5 G7 Cm6 G7', me: `Ab4/1 C5/1 Eb5/2  D5/1.6667 Bb4/${T1} Ab4/2  G4/1 Bb4/1 D5/2  C5/3 Eb4/1  F4/1 Ab4/1 C5/2  B4/1.6667 G4/${T1} F4/2  Eb4/3 r/1  D4/2 B3/2` },
    E: { ch: 'Fm7 G7 Cm6 Cm6', me: 'Ab4/2 F4/2  D4/2 B3/2  C4/4  r/4' } } },
  still: { id: '', name: 'Still Water', by: 'the Fellowship Bell Choir', style: 'bells', bpm: 54, beats: 4, wow: 0, order: ['I', 'A:hand', 'A:aah', 'A:hand', 'E'], parts: {
    I: { ch: 'F Bb', me: '' },
    A: { ch: 'F Bb F C Dm Bb F/C F', me: 'A4/1 C5/1 F5/2  D5/1 Bb4/1 F4/2  A4/1 C5/1 A4/1 F4/1  G4/3 E4/1  F4/1 A4/1 D5/2  Bb4/1 D5/1 Bb4/2  C5/1 A4/1 G4/1 E4/1  F4/4' },
    E: { ch: 'Bb F', me: 'D5/2 Bb4/2  A4/4' } } },
  assembly: { id: '', name: 'Morning Assembly', by: 'the Fellowship', style: 'bells', bpm: 66, beats: 4, wow: 0, order: ['I', 'A:aah', 'B:hand', 'A:aah', 'E'], parts: {
    I: { ch: 'Bb C', me: '' },
    A: { ch: 'F C/Dm Bb F Bb F/Dm C F', me: 'C5/1 A4/1 F4/1 A4/1  G4/2 F4/2  D5/1 Bb4/1 F4/1 Bb4/1  A4/3 A4/1  D5/1 D5/1 Bb4/1 D5/1  C5/2 A4/2  G4/1 E4/1 C4/1 E4/1  F4/4' },
    B: { ch: 'Dm Am Bb F Gm Dm C C', me: 'D5/1 F5/1 D5/1 A4/1  C5/2 A4/2  Bb4/1 D5/1 F5/1 D5/1  C5/4  Bb4/1 D5/1 G4/2  A4/1 D5/1 F4/2  E4/1 G4/1 C5/1 E5/1  G4/4' },
    E: { ch: 'Bb F', me: 'D5/1 C5/1 Bb4/2  A4/4' } } },
};
// ---------------------------------------------------------------- how each style plays along: list of [beat, instrument, midi, length in beats, loudness]
const nearNote = (pc, near) => { let m = near - 6 + ((pc - (near - 6)) % 12 + 12) % 12; return m; };
function voicing(c, mid) { return c.t.map((s) => nearNote((c.r + s) % 12, mid)).sort((a, b) => a - b); }
const STYLE = {
  doowop: (b, C, n, r) => { const o = [], c = C[0], d = C[C.length - 1], ba = 36 + (c.r + 8) % 12 - 0, bb = 36 + (d.r + 8) % 12, R = nearNote(c.r, 41), S = nearNote(d.r, 41); void ba; void bb;
    o.push([0, 'bass', R, 1.2, 0.8], [1.6667, 'bass', R + 7 > 50 ? R - 5 : R + 7, 0.33, 0.5], [2, 'bass', C.length > 1 ? S : R + 7 > 50 ? R - 5 : R + 7, 1.2, 0.75], [3.6667, 'bass', S + 2, 0.33, 0.45]);
    for (let q = 0; q < 4; q++) { const v = voicing(C.length > 1 && q > 1 ? d : c, 62); for (let k = 0; k < 3; k++) for (const m of v) o.push([q + k / 3, 'ep', m, 0.33, 0.065 + (k === 0 ? 0.03 : 0)]); o.push([q, q % 2 ? 'snare' : 'kick', 0, 1, q % 2 ? 0.17 : 0.42]); for (let k = 0; k < 3; k++) o.push([q + k / 3, 'hat', 0, 1, k ? 0.09 : 0.15]); }
    const w = 4 / C.length; C.forEach((x, i) => { for (const m of voicing(x, 58).slice(0, 3)) o.push([i * w, 'ooh', m, w * 0.96, 0.1]); }); return o; },
  surf: (b, C) => { const o = []; C.forEach((c, i) => { const w = 4 / C.length, R = nearNote(c.r, 40), h = R - 5 < 33 ? R + 7 : R - 5; for (let q = 0; q < w; q += 0.5) o.push([i * w + q, 'bass', q % 2 === 1.5 ? h : R, 0.45, q % 1 ? 0.42 : 0.62]); const v = voicing(c, 64); for (const q of [1, 3]) if (q < w || C.length === 1) v.forEach((m, k) => o.push([i * w + q + k * 0.02, 'gtr', m, 0.8, 0.11])); for (const m of voicing(c, 57).slice(0, 3)) o.push([i * w, 'org', m, w * 0.98, 0.045]); });
    o.push([0, 'kick', 0, 1, 0.5], [1, 'snare', 0, 1, 0.24], [1.5, 'kick', 0, 1, 0.34], [2, 'kick', 0, 1, 0.44], [3, 'snare', 0, 1, 0.26]); if (b % 4 === 3) o.push([3.5, 'snare', 0, 1, 0.13], [3.75, 'snare', 0, 1, 0.17]); for (let q = 0; q < 4; q += 0.5) o.push([q, q % 1 ? 'hat' : 'ride', 0, 1, q % 1 ? 0.07 : 0.06]); return o; },
  drive: (b, C) => { const o = []; C.forEach((c, i) => { const w = 4 / C.length, R = nearNote(c.r, 40), v = voicing(c, 57); o.push([i * w, 'bari', R > 43 ? R - 12 : R, w * 1.1, 0.42], [i * w, 'bass', R, w * 0.9, 0.34]); for (const m of v.slice(0, 3)) o.push([i * w, 'pad', m, w * 1.02, 0.05]); if (b % 2) o.push([i * w + 0.02, 'steel', v[1] + 12, w * 0.9, 0.035]); [0, 1, 2, 1].forEach((k, q) => { if (b % 8 > 1) o.push([i * w + q + 0.5, 'mute', v[k % v.length], 0.5, 0.1]); }); }); o.push([0, 'kick', 0, 1, 0.26], [2.5, 'kick', 0, 1, 0.12], [2, 'brush', 0, 1, 0.12]); if (b % 4 === 3) o.push([3.5, 'brush', 0, 1, 0.07]); for (const q of [0, 2]) o.push([q, 'stir', 0, 1, 0.045]); return o; },
  waltz: (b, C) => { const c = C[0], R = nearNote(c.r, 42), h = R - 5 < 36 ? R + 7 : R - 5, o = [[0, 'bass', b % 2 ? h : R, 1.4, 0.8], [0, 'kick', 0, 1, 0.34]]; for (const q of [1, 2]) { voicing(c, 60).forEach((m, k) => o.push([q + k * 0.018, 'mute', m, 0.6, 0.27])); o.push([q, 'brush', 0, 1, 0.2]); } if (b % 4 === 3) voicing(c, 67).slice(-2).forEach((m, k) => o.push([1.5 + k * 0.5, 'gtr', m, 0.9, 0.12])); return o; },
  bossa: (b, C) => { const o = []; C.forEach((c, i) => { const w = 4 / C.length, R = nearNote(c.r, 42), h = R - 5 < 36 ? R + 7 : R - 5; o.push([i * w, 'bass', R, 1.4, 0.75], [i * w + 1.5, 'bass', w > 2 ? h : R, 0.45, 0.5]); if (w > 2) o.push([2, 'bass', h, 1.4, 0.7], [3.5, 'bass', R, 0.45, 0.45]); });
    for (const [q, l] of b % 2 ? [[0, 0.5], [1.5, 0.5], [2.5, 1.2]] : [[0, 0.5], [1, 0.5], [2, 0.4], [3.5, 0.4]]) voicing(C[C.length > 1 && q >= 2 ? 1 : 0], 60).forEach((m, k) => o.push([q + k * 0.01, 'mute', m, l, 0.17])); for (let q = 0; q < 4; q += 0.5) o.push([q, 'hat', 0, 1, q % 1 ? 0.05 : 0.08]); for (const q of b % 2 ? [1, 2.5] : [0, 1.5, 3]) o.push([q, 'rim', 0, 1, 0.13]); o.push([0, 'kick', 0, 1, 0.3], [1.5, 'kick', 0, 1, 0.16], [2, 'kick', 0, 1, 0.28]); return o; },
  lounge: (b, C) => { const o = []; C.forEach((c, i) => { const w = 4 / C.length, R = nearNote(c.r, 41), h = R - 5 < 34 ? R + 7 : R - 5; o.push([i * w, 'bass', R, 1.8, 0.8]); if (w > 2) o.push([2, 'bass', h, 1.4, 0.62], [3.6667, 'bass', R + 1, 0.33, 0.4]); voicing(c, 60).forEach((m, k) => { o.push([i * w + 0.5 * (C.length === 1) * 2 + k * 0.05, 'gtr', m, 2.4, 0.13]); o.push([i * w, 'org', m, w * 0.97, 0.04]); }); });
    for (const q of [0, 2]) o.push([q, 'stir', 0, 1, 0.09]); for (const q of [1, 3]) o.push([q, 'brush', 0, 1, 0.13], [q + 0.6667, 'ride', 0, 1, 0.035]); for (const q of [0, 1, 2, 3]) o.push([q, 'ride', 0, 1, 0.045]); return o; },
  bells: (b, C) => { const o = []; C.forEach((c, i) => { const w = 4 / C.length, v = voicing(c, 60); for (const m of v) o.push([i * w, 'pad', m, w, 0.16]); o.push([i * w, 'pad', nearNote(c.r, 42), w, 0.2]); const a = [...v, v[0] + 12]; for (let q = 0; q < w; q++) o.push([i * w + q + 0.5, 'hand', a[(q + b) % a.length] + 12, 1, 0.06]); }); return o; },
};
const LEADV = { gtr: 0.82, bari: 0.86, vib: 0.42, steel: 0.28, whis: 0.2, hand: 0.42, aah: 0.4 };
function songNotes(k) {   // the whole song once as a sorted list of [seconds, instrument, midi, seconds, loudness, slide]
  const S = SONGS[k]; if (S.notes) return S; const q = 60 / S.bpm, out = [], r = mulberry32(k.length * 977 + S.bpm); let bar = 0; S.marks = [];
  for (const p of S.order) { const [nm, lead] = p.split(':'), T = S.parts[nm], bars = T.ch.split(/\s+/).map((c) => c.split('/').map(chordOf)), t0 = bar * S.beats * q; S.marks.push(t0);
    bars.forEach((C, i) => { const last = nm === 'E' && i === bars.length - 1; if (last && !T.me.trim().endsWith('r/' + S.beats)) return; if (nm === 'E' && i >= bars.length - 2) { const near = i === bars.length - 2 ? 1 : 0; if (near) { const c = C[0]; out.push([t0 + i * S.beats * q, 'bass', nearNote(c.r, 41), 1.6, 0.8, 0]); voicing(c, 60).forEach((m, j) => out.push([t0 + (i * S.beats + j * 0.09) * q, S.style === 'bells' ? 'hand' : 'gtr', m, 2.6, 0.24, 0])); } return; }
      for (const [b, ins, m, l, v] of STYLE[S.style](bar + i, C, i, r)) out.push([t0 + (i * S.beats + b) * q + (r() - 0.5) * 0.012, ins, m, l * q, v * (0.86 + 0.28 * r()), 0]); });
    let b = 0, was = 0; for (const n of T.me.trim().split(/\s+/)) { if (!n) continue; const [a, l] = n.split('/'), len = +l; if (a !== 'r') { const m = midi(a), ins = lead || (S.style === 'surf' ? 'gtr' : 'vib'); out.push([t0 + b * q + (r() - 0.5) * 0.02, ins, m, len * q * (ins === 'bari' ? 1.9 : ins === 'gtr' || ins === 'vib' || ins === 'hand' ? 1.15 : 0.97), (LEADV[ins] || 0.4) * (0.88 + 0.2 * r()), ins === 'steel' && was && Math.abs(was - m) < 6 && was !== m ? was - m : 0]); was = m; } b += len; }
    if (Math.abs(b - bars.length * S.beats) > 0.02 && T.me) console.warn(`song ${k} part ${nm}: ${b} beats of ${bars.length * S.beats}`); bar += bars.length; }
  out.sort((a, b) => a[0] - b[0]); S.notes = out; S.sec = bar * S.beats * q + 0.4; { const seen = new Set(); S.need = out.filter((n) => !seen.has(n[1] + n[2]) && seen.add(n[1] + n[2])).map((n) => [n[1], n[2]]); } return S;
}
function songNote(n, at, to, S) {   // one note on the sound clock
  const ctx = AUDIO.ctx, [, ins, m, len, v, bend] = n, s = ctx.createBufferSource(), g = gn(0), t = Math.max(ctx.currentTime + 0.002, at), drum = DRUMS.has(ins); s.buffer = noteBuf(ins, m); const b = s.buffer.duration; g.gain.setValueAtTime(v, t); if (bend) { s.playbackRate.setValueAtTime(Math.pow(2, bend / 12), t); s.playbackRate.exponentialRampToValueAtTime(1, t + 0.11); }
  const rate = 1 + (S.wow ? S.wow * Math.sin(at * 3.1) + 0.5 * S.wow * Math.sin(at * 7.7) - 0.004 : 0); if (!bend) s.playbackRate.value = rate; s.start(t); if (!drum) { const e = t + Math.min(len, b - 0.13), z = ins === 'pad' || ins === 'aah' ? 0.4 : 0.09; g.gain.setValueAtTime(v, e); g.gain.setTargetAtTime(0, e, z * 0.4); s.stop(e + z * 2.4); } s.connect(g).connect(ins === 'gtr' || ins === 'bari' || ins === 'mute' || ins === 'steel' ? to.trem : ins === 'bass' || ins === 'kick' ? to.dry : to.wet); return s;
}

// Synthesizes the tutorial's audio: a seamless cozy café loop and a chime.
// Pure math -> 16-bit PCM WAV. Deterministic.
import fs from 'node:fs';

const OUT = new URL('../templates/demo/audio/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

function wav(samples, rate) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return buf;
}

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Adds a note into a circular buffer (wraps around so the loop is seamless).
function addNote(buf, rate, start, dur, freq, gain, voice) {
  const len = buf.length;
  const total = Math.floor((dur + voice.release) * rate);
  const s0 = Math.floor(start * rate);
  for (let i = 0; i < total; i++) {
    const t = i / rate;
    let env;
    if (t < voice.attack) env = t / voice.attack;
    else if (t < dur) env = voice.decay ? Math.exp(-(t - voice.attack) * voice.decay) : 1;
    else env = (voice.decay ? Math.exp(-(dur - voice.attack) * voice.decay) : 1) * Math.exp(-(t - dur) * (5 / voice.release));
    let v = 0;
    for (const [mult, amp, det] of voice.partials) v += amp * Math.sin(2 * Math.PI * freq * mult * (1 + (det || 0)) * t + mult);
    buf[(s0 + i) % len] += v * env * gain;
  }
}

function normalize(buf, peak = 0.7) {
  let m = 0;
  for (const v of buf) m = Math.max(m, Math.abs(v));
  const k = peak / (m || 1);
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i] * k;
    buf[i] = Math.tanh(x * 1.2) / Math.tanh(1.2); // gentle soft-clip
  }
  return buf;
}

// ---------------------------------------------------------------- café loop
{
  const rate = 11025;
  const bpm = 76;
  const beat = 60 / bpm;
  const beats = 8;
  const buf = new Float64Array(Math.round(beats * beat * rate));
  const pad = { attack: 0.35, decay: 0, release: 0.9, partials: [[1, 0.6, -0.002], [1, 0.6, 0.002], [2, 0.18], [3, 0.05]] };
  const bell = { attack: 0.004, decay: 3.2, release: 0.6, partials: [[1, 0.7], [2, 0.18], [2.76, 0.12], [5.4, 0.03]] };
  const bass = { attack: 0.02, decay: 1.4, release: 0.3, partials: [[1, 0.9], [2, 0.15]] };
  // Fmaj7, Em7, Dm7, Cmaj7 (two beats each)
  const chords = [
    [53, 57, 60, 64],
    [52, 55, 59, 62],
    [50, 53, 57, 60],
    [48, 52, 55, 59],
  ];
  chords.forEach((ch, ci) => {
    const t0 = ci * 2 * beat;
    for (const n of ch) addNote(buf, rate, t0, 2 * beat, midi(n), 0.11, pad);
    addNote(buf, rate, t0, beat * 0.9, midi(ch[0] - 12), 0.32, bass);
    addNote(buf, rate, t0 + beat * 1.5, beat * 0.4, midi(ch[0] - 12), 0.18, bass);
    // bell arpeggio in eighths: up through the chord, an octave higher
    const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12];
    const pattern = [0, 2, 1, 3];
    for (let k = 0; k < 4; k++) addNote(buf, rate, t0 + k * (beat / 2), beat / 2, midi(arp[pattern[k]]), 0.2 - k * 0.02, bell);
  });
  fs.writeFileSync(OUT + '/cafe_theme.wav', wav(normalize(buf, 0.62), rate));
}

// ---------------------------------------------------------------- chime (sound effect)
{
  const rate = 22050;
  const buf = new Float64Array(Math.round(1.1 * rate));
  const bell = { attack: 0.003, decay: 4.5, release: 0.3, partials: [[1, 0.8], [2, 0.2], [2.76, 0.14], [5.4, 0.05]] };
  [84, 88, 91, 96].forEach((n, i) => {
    // non-wrapping: place notes early so the tail fits
    const start = i * 0.07;
    const sub = new Float64Array(buf.length * 2);
    addNote(sub, rate, start, 0.5, midi(n), 0.3 - i * 0.04, bell);
    for (let k = 0; k < buf.length; k++) buf[k] += sub[k];
  });
  // fade the very end to silence
  for (let k = 0; k < 2000; k++) buf[buf.length - 1 - k] *= k / 2000;
  fs.writeFileSync(OUT + '/chime.wav', wav(normalize(buf, 0.8), rate));
}

for (const f of fs.readdirSync(OUT)) console.log(f.padEnd(16), (fs.statSync(OUT + '/' + f).size / 1024).toFixed(1) + ' KB');

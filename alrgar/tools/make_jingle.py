# The station jingle: four of the open voices sing "K-H-L-W, The Hollow" (WORLD vocoder: each word gets its note and its length), over a little band.
#   python tools/make_jingle.py      -> assets/voice/J_KHLW.ogg      (needs what make_voices.py needs)
import subprocess, numpy as np, pyworld as pw
from make_voices import Voices, trim, SR, OUT
N = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}
hz = lambda s: 440 * 2 ** ((N[s[:-1]] + 12 * (int(s[-1]) + 1) - 69) / 12)
BEAT = 60 / 104
# word, starts on beat, [(share of the spoken word, beats)], what soprano, alto, tenor and bass sing
SONG = [
    ('K.', 0, [(1, 1)], ['A4', 'F4', 'C4', 'F2']), ('H.', 1, [(1, 1)], ['C5', 'A4', 'F4', 'F2']), ('L.', 2, [(1, 1)], ['D5', 'A#4', 'F4', 'A#2']),
    ('W.', 3, [(0.6, 1), (0.4, 1.4)], [('C5', 'A4'), ('A4', 'F4'), ('F4', 'C4'), ('A2', 'D3')]),
    ('The', 5.5, [(1, 0.5)], ['G4', 'E4', 'A#3', 'C3']), ('Hollow.', 6, [(0.5, 1), (0.5, 3)], [('C5', 'F5'), ('A#4', 'D5'), ('G4', 'A4'), ('C3', 'F2')]),
]
WHO = [('af_bella*0.7+af_heart*0.3', 1.25, 0), ('af_heart*0.6+af_kore*0.4', 0.7, 0.25), ('am_michael*0.7+am_puck*0.3', 0.75, -0.3), ('am_onyx*0.6+am_fenrir*0.4', 0.75, 0.1)]
def sing(x, notes, late, rng):   # notes: (share of the word, seconds, Hz). Consonants keep their length, the open vowel is held
    x = x.astype(np.float64); f, t = pw.harvest(x, SR, f0_floor=60, f0_ceil=420); sp = pw.cheaptrick(x, f, t, SR); ap = pw.d4c(x, f, t, SR); n = len(f); src = []; ff = []; a = 0
    for i, (share, sec, h) in enumerate(notes):
        b = n if i == len(notes) - 1 else int(a + share * n); m = int(sec / 0.005); L = b - a; voiced = np.nonzero(f[a:b] > 0)[0]; v0 = voiced[0] if len(voiced) else 0; v1 = voiced[-1] if len(voiced) else L - 1
        head = min(v0 + 14, L // 2); tail = min(L - v1 + 8, L // 3); mid = max(1, m - head - tail); core = L - head - tail
        src += list(a + np.concatenate([np.arange(head), head + np.linspace(0, 1, mid) ** 0.8 * max(1, core), L - tail + np.arange(tail)])[:m]); k = np.arange(m) * 0.005
        scoop = -0.9 * np.exp(-k / 0.05) if i == 0 else -0.25 * np.exp(-k / 0.04); vib = 0.32 * np.clip((k - 0.35) / 0.4, 0, 1) * np.sin(2 * np.pi * 5.4 * k + rng.random() * 6); ff += list(h * 2 ** ((scoop + vib + late * 0.06) / 12)); a = b
    src = np.clip(np.array(src), 0, n - 1); i0 = src.astype(int); fr = np.array(ff); fr[f[i0] == 0] = 0; y = pw.synthesize(fr, sp[i0].copy(order='C'), ap[i0].copy(order='C'), SR)
    un = np.repeat((f[i0] == 0).astype(float), int(0.005 * SR)); un = np.convolve(np.pad(un, (0, max(0, len(y) - len(un))))[:len(y)], np.ones(120) / 120, 'same')   # the hiss and pop of a consonant come from the voice itself, not from the vocoder
    at = (np.repeat(i0, int(0.005 * SR)) + np.tile(np.arange(int(0.005 * SR)) / (0.005 * SR), len(i0))) * 0.005 * SR; o = np.interp(at, np.arange(len(x)), x); o = np.pad(o, (0, max(0, len(y) - len(o))))[:len(y)]; y = y * (1 - un) + 1.5 * o * un
    e = np.ones(len(y)); z = int(0.05 * SR); e[-z:] = np.linspace(1, 0, z); return y * e
def band(n):
    y = np.zeros(n); rng = np.random.default_rng(3)
    def put(at, w, g): i = int(at * SR); w = w[:max(0, n - i)]; y[i:i + len(w)] += w * g
    def ep(h, s): t = np.arange(int(s * SR)) / SR; return np.sin(2 * np.pi * h * t + 1.1 * np.exp(-t * 4) * np.sin(2 * np.pi * h * t)) * np.exp(-t * 2.2) * np.minimum(1, t * 300)
    def bass(h, s): t = np.arange(int(s * SR)) / SR; return (np.sin(2 * np.pi * h * t) + 0.35 * np.sin(4 * np.pi * h * t)) * np.exp(-t * 2.6) * np.minimum(1, t * 200) * np.minimum(1, (s - t) * 60)
    def bell(h): t = np.arange(int(1.8 * SR)) / SR; return sum(a * np.sin(2 * np.pi * h * k * t) * np.exp(-t * d) for k, a, d in [(1, 1, 2), (2, .4, 3), (3, .4, 4), (4.2, .15, 6)]) * np.minimum(1, t * 900)
    def hiss(s, d, hp=0.6): m = int(s * SR); w = rng.standard_normal(m); w = w - hp * np.roll(w, 1); return w * np.exp(-np.arange(m) / SR * d)
    for b, ch, lo in [(0, ['F3', 'A3', 'C4'], 'F2'), (1, ['F3', 'A3', 'C4'], 'C2'), (2, ['F3', 'A#3', 'D4'], 'A#1'), (3, ['F3', 'A3', 'C4'], 'A1'), (4, ['F3', 'A3', 'D4'], 'D2'), (5, ['E3', 'G3', 'A#3'], 'C2'), (6, ['E3', 'G3', 'A#3'], 'C2'), (7, ['F3', 'A3', 'D4'], 'F1')]:
        for h in ch: put(b * BEAT, ep(hz(h), 1.2 if b < 7 else 2.4), 0.09); put((b + 0.5) * BEAT, ep(hz(h), 0.4), 0.04)
        put(b * BEAT, bass(hz(lo), 0.45 if b < 7 else 1.6), 0.3); put(b * BEAT, hiss(0.2, 40), 0.03); put((b + 0.5) * BEAT, hiss(0.1, 70), 0.025)
        if b % 2: put(b * BEAT, hiss(0.25, 24, 0.2), 0.07)
    for i, h in enumerate(['C5', 'D5', 'F5', 'A5', 'C6', 'F6']): put(7 * BEAT + i * 0.075, bell(hz(h)), 0.07)
    return y
v = Voices(); rng = np.random.default_rng(1); n = int((11.3 * BEAT) * SR); mix = np.zeros(n)
for p, (voice, gain, late) in enumerate(WHO):
    for w, at, parts, notes in SONG:
        x = trim(v.say(w, voice, 0.85)[0]); hs = notes[p] if isinstance(notes[p], tuple) else (notes[p],) * len(parts); y = sing(x, [(s, b * BEAT * 0.96, hz(h) * (2 if p == 3 and hz(h) < 85 else 1)) for (s, b), h in zip(parts, hs)], late, rng); y *= 0.16 / np.sqrt((y ** 2).mean()) * gain; i = max(0, int((at * BEAT + 0.012 * late) * SR)); y = y[:n - i]; mix[i:i + len(y)] += y * 0.5
d = np.zeros(n)
for t, g in [(0.031, 0.3), (0.047, 0.24), (0.071, 0.2), (0.109, 0.15), (0.167, 0.1), (0.241, 0.07)]: k = int(t * SR); d[k:] += mix[:-k] * g
import sys
if 'dry' in sys.argv: import soundfile as sf; sf.write(sys.argv[-1], mix / np.abs(mix).max() * 0.8, SR)
y = mix * 1.15 + d * 0.55 + band(n) * 0.8; y[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)); y = np.tanh(y / np.abs(y).max() * 1.5) * 0.8
f = OUT / 'J_KHLW.ogg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '26k', '-vbr', 'on', '-application', 'audio', '-map_metadata', '-1', '-fflags', '+bitexact', str(f)], input=y.astype(np.float32).tobytes(), check=True); print(f'{n / SR:.1f} s, {f.stat().st_size / 1024:.1f} KB')

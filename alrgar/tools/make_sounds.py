#!/usr/bin/env python3
"""Cuts the recordings in assets/snd out of their free originals (see assets/CREDITS.md).

  python3 -I tools/make_sounds.py RAW_DIR

RAW_DIR holds rain.ogg wind.ogg storm.ogg waves.ogg stream.ogg birds.ogg summer-night.ogg coffee-shop.ogg
(from the Ubuntu package blanket 0.8.0-2, unpacked from its .gresource) and misc_crow.flac ambi_haunted_hum.flac
(from sonic-pi-samples 3.2.2). Loops keep 1.6 s more than they need: the game folds the end over the start itself,
so whatever the encoder leaves at both ends never sounds. Opus says the same as MP3 in about half the bytes.
"""
import subprocess, sys, os
import numpy as np
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'snd')
def load(p, a=None, b=None, ch=1):
    c = ['ffmpeg', '-v', 'error'] + (['-ss', str(a), '-to', str(b)] if b else [])
    x = np.frombuffer(subprocess.run(c + ['-i', p, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    return x.reshape(-1, ch).T.astype(np.float64)
def eq(x, lo=0, hi=0, notch=()):   # soft edges, in the frequency domain
    n = x.shape[1]; f = np.fft.rfftfreq(n, 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 6)
    if hi: g *= 1 / np.sqrt(1 + (f / hi) ** 8)
    for c, w in notch: g *= 1 - 0.97 * np.exp(-((f - c) / w) ** 2)
    return np.fft.irfft(np.fft.rfft(x) * g, n)
def level(x, rms_db, peak=0.93):   # to a loudness, with the few loudest moments rounded off instead of clipped
    x = x * 10 ** (rms_db / 20) / np.sqrt(np.mean(x ** 2)); return np.tanh(x / peak) * peak if np.max(np.abs(x)) > peak else x
def even(x, win=2.0, k=0.8):   # take slow swells out of a bed that has to loop unnoticed
    n = int(SR * win); e = np.sqrt(np.convolve(np.mean(x ** 2, 0), np.ones(n) / n, 'same') / np.maximum(np.convolve(np.ones(x.shape[1]), np.ones(n) / n, 'same'), 1e-6)); return x * (np.mean(e) / np.maximum(e, 1e-6)) ** k
def fade(x, a, b): n = x.shape[1]; t = np.arange(n) / SR; return x * np.clip(t / max(a, 1e-4), 0, 1) ** 1.5 * np.clip((n / SR - t) / max(b, 1e-4), 0, 1) ** 1.5
def save(name, x, kbps):
    p = os.path.join(OUT, name + '.ogg'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[0]), '-i', '-', '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', f'{kbps}k', '-vbr', 'on', '-application', 'audio', '-frame_duration', '60', '-compression_level', '10', p], input=x.T.astype(np.float32).tobytes(), check=True); print(f'{name:9s} {x.shape[1] / SR:6.2f} s  {os.path.getsize(p) / 1024:6.1f} KB')
def main(R):
    os.makedirs(OUT, exist_ok=True); r = lambda n: os.path.join(R, n)
    save('rain', level(even(eq(load(r('rain.ogg'), 75, 100, 2), lo=90)), -20), 66)
    save('wind', level(even(eq(load(r('wind.ogg')), lo=45, hi=5000), 4, 0.5), -18), 26)
    save('thunder', level(fade(eq(load(r('storm.ogg'), 1.62, 10.2, 2), lo=24), 0.25, 2.2), -15), 48)
    save('surf', level(eq(load(r('waves.ogg'), 18, 50), lo=120), -20), 42)
    save('gutter', level(even(eq(load(r('stream.ogg'), 20, 31), lo=380)), -20), 42)
    save('birds', level(eq(load(r('birds.ogg'), 49, 79), lo=1100, notch=[(4830, 230), (4830, 90)]), -26), 34)
    save('crickets', level(even(eq(load(r('summer-night.ogg'), 10, 20), lo=2300)), -24), 34)
    save('diner', level(even(eq(load(r('coffee-shop.ogg')), lo=110, hi=7000)), -20), 30)
    save('crow', level(fade(eq(load(r('misc_crow.flac')), lo=260), 0.006, 0.05), -13), 44)
    save('unease', level(eq(load(r('ambi_haunted_hum.flac')), lo=34, hi=900), -20), 18)
if __name__ == '__main__': main(sys.argv[1])

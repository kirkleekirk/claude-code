# Speaks the lines of the game with Kokoro-82M v1.0, an open speech model (Apache 2.0), and packs them small.
#   python tools/make_voices.py [ID,ID…]      -> assets/voice/<ID>.ogg   (all lines of the SCRIPTS below that have none yet, or the ones named)
#   It also writes src/09ac_radio_times.js: how long each line is and when each of its sentences starts, for the subtitles.
# ALRGAR_MOS=sig_bak_ovr.onnx (the DNSMOS model of Microsoft, in the pip package speechmos): three takes of every line of dialogue, the clearest is kept. Without it: one take.
# Needs: pip install onnxruntime numpy soundfile pyworld misaki spacy num2words phonemizer-fork espeakng-loader "setuptools<81", ffmpeg, and in the folder ALRGAR_VOICE:
#   kokoro.onnx, voices.bin (kokoro-onnx format), vocab.json (the "vocab" of the model's config.json) and spacy/ (the model en_core_web_sm, unpacked)
import sys, os, re, io, json, zipfile, subprocess, pathlib
import numpy as np
SCRIPTS = ['src/09ab_radio_script.js', 'src/08ga_whispers.js', 'src/08na_lines.js']   # tables of lines, plain JSON between two marks: [who, subtitle, how to say it, what it went through], the last two only when they differ
K = os.environ['ALRGAR_VOICE']; ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'assets/voice'; SR = 24000
# who: voices and their shares, speed, pitch (1 = as recorded; the mouth grows or shrinks with it), what the line went through
WHO = {
    'dale': ('am_onyx*0.6+am_michael*0.4', 0.98, 0.98, 'mic'), 'merle': ('am_fenrir*0.7+am_puck*0.3', 1.02, 1.03, 'phone'), 'ruth': ('af_sarah*0.5+af_nicole*0.5', 0.94, 1.0, 'phone'),
    'harold': ('am_santa*0.6+am_adam*0.4', 0.84, 0.93, 'phone'), 'carol': ('af_nova', 1.04, 1.0, 'phone'), 'doris': ('af_kore*0.55+af_alloy*0.45', 0.94, 0.95, 'phone'), 'announcer': ('am_fenrir*0.45+am_onyx*0.55', 0.9, 0.98, 'mic'),
    'shouter': ('am_puck*0.6+am_adam*0.4', 1.08, 1.02, 'hot'), 'cola': ('af_bella*0.8+af_jessica*0.2', 1.06, 1.03, 'hot'), 'lorraine': ('af_alloy*0.5+af_kore*0.5', 0.94, 0.88, 'mic'),
    'olsen': ('am_echo*0.7+am_onyx*0.3', 0.92, 0.94, 'mic'), 'rook': ('am_adam*0.7+am_michael*0.3', 0.95, 0.99, 'mic'), 'june': ('af_sarah*0.6+af_sky*0.4', 1.1, 1.0, 'mic'),
    'realtor': ('af_jessica*0.6+af_aoede*0.4', 1.0, 1.02, 'mic'), 'joy': ('af_heart', 0.82, 1.0, 'mic'), 'todd': ('am_liam', 0.98, 1.05, 'mic'), 'girl': ('af_nicole*0.35+af_sky*0.65', 0.74, 1.2, 'mic'),
    'gus': ('am_santa*0.45+am_adam*0.55', 0.92, 0.9, 'tape'),
    'tapewade': ('am_michael*0.55+am_echo*0.45', 1.0, 0.94, 'machine'),   # Wade on his own answering machine, heard down the line
    'breath': ('af_nicole*0.8+af_sky*0.2', 0.8, 1.0, 'whisper'), 'danny': ('am_liam*0.7+am_puck*0.3', 0.84, 1.04, 'whisper'), 'low': ('am_onyx*0.6+am_adam*0.4', 0.78, 0.94, 'whisper'),   # nobody is there
    'wade': ('am_michael*0.55+am_echo*0.45', 0.96, 0.94, 'near'), 'eli': ('am_puck*0.65+am_liam*0.35', 1.08, 1.05, 'near'), 'tallman': ('am_onyx*0.72+am_adam*0.28', 0.9, 0.94, 'near'),   # whoever stands in front of you
    'man': ('am_fenrir*0.5+am_eric*0.5', 0.98, 0.97, 'near'), 'oldtimer': ('am_santa*0.55+am_onyx*0.45', 0.92, 0.95, 'near'), 'lady': ('af_kore*0.5+af_sarah*0.5', 1.0, 0.98, 'near'), 'gran': ('af_bella*0.5+af_nicole*0.5', 0.86, 0.9, 'near'),   # people in the street
    'arne': ('am_santa*0.35+am_fenrir*0.65', 0.9, 0.9, 'near'), 'lois': ('af_nicole*0.4+af_alloy*0.6', 0.88, 0.93, 'near'), 'lyle': ('am_eric*0.6+am_echo*0.4', 0.94, 0.98, 'near'), 'curtis': ('am_liam*0.6+am_puck*0.4', 1.04, 1.07, 'near'),
    'celery': ('am_liam*0.3+am_echo*0.7', 0.94, 1.03, 'near'),   # the man in the Clearwater sweater at the counter
    'molly': ('af_nicole*0.35+af_sky*0.65', 0.9, 1.2, 'near'), 'mollytape': ('af_nicole*0.35+af_sky*0.65', 0.9, 1.2, 'tape'), 'mollyhush': ('af_sky*0.55+af_bella*0.45', 0.8, 1.0, 'tapehush'),   # a girl of nine: a grown voice, its throat made shorter (see child)
    'mollyair': ('af_nicole*0.35+af_sky*0.65', 0.88, 1.2, 'air'), 'junesleepy': ('af_sarah*0.6+af_sky*0.4', 0.9, 0.96, 'phone'),   # through Gus's spirit box; June out of bed, down the line
    'constance': ('af_nicole*0.35+af_kore*0.65', 0.84, 0.9, 'near'), 'caller': ('am_eric*0.5+am_puck*0.5', 0.92, 0.97, 'phone'),
    'lottie': ('af_sky*0.6+af_nicole*0.4', 0.96, 1.04, 'near'), 'brenda': ('af_jessica*0.5+af_nova*0.5', 1.06, 1.0, 'near'),
}
FX = {
    'near': 'highpass=f=70,equalizer=f=190:t=q:w=0.9:g=2,equalizer=f=3400:t=q:w=0.9:g=1.5,acompressor=threshold=-24dB:ratio=3.2:attack=6:release=120:makeup=6dB',   # as on the radio, a little less of it
    'glass': 'highpass=f=150,lowpass=f=6400,equalizer=f=1150:t=q:w=1.0:g=4,equalizer=f=3000:t=q:w=0.9:g=2,acompressor=threshold=-24dB:ratio=3.2:attack=6:release=120:makeup=6dB',   # through the round grille in Lorraine's window
    'horn': 'highpass=f=430:p=2,lowpass=f=3500:p=2,equalizer=f=1250:t=q:w=1.4:g=7,equalizer=f=2500:t=q:w=1.6:g=4,acompressor=threshold=-32dB:ratio=9:attack=2:release=60:makeup=14dB,asoftclip=type=tanh:threshold=0.5,aecho=0.9:0.5:58|131:0.22|0.11',
    'mic': 'highpass=f=70,equalizer=f=190:t=q:w=0.9:g=2.5,equalizer=f=3400:t=q:w=0.9:g=2,acompressor=threshold=-24dB:ratio=3.5:attack=6:release=120:makeup=6dB',
    'hot': 'highpass=f=90,equalizer=f=2600:t=q:w=0.8:g=4,acompressor=threshold=-30dB:ratio=7:attack=3:release=70:makeup=12dB',
    'phone': 'highpass=f=330:p=2,lowpass=f=3300:p=2,equalizer=f=1500:t=q:w=0.8:g=4,acompressor=threshold=-26dB:ratio=5:attack=4:release=90:makeup=8dB,volume=0.86',
    'machine': 'highpass=f=360:p=2,lowpass=f=2900:p=2,equalizer=f=1300:t=q:w=0.8:g=4,vibrato=f=3.1:d=0.03,acompressor=threshold=-26dB:ratio=6:attack=4:release=90:makeup=9dB,asoftclip=type=tanh:threshold=0.7,volume=0.85',
    'whisper': 'highpass=f=420:p=2,equalizer=f=2700:t=q:w=0.9:g=4,equalizer=f=5200:t=q:w=0.9:g=3,acompressor=threshold=-28dB:ratio=3:attack=4:release=90:makeup=8dB',
    'tapehush': 'highpass=f=520:p=2,lowpass=f=5200:p=2,equalizer=f=2700:t=q:w=0.9:g=5,vibrato=f=4.5:d=0.02,acompressor=threshold=-28dB:ratio=4:attack=4:release=90:makeup=8dB',   # somebody small, close to the microphone
    'air': 'highpass=f=430:p=2,lowpass=f=3100:p=2,equalizer=f=1700:t=q:w=0.8:g=5,tremolo=f=6.3:d=0.38,vibrato=f=2.3:d=0.05,acompressor=threshold=-28dB:ratio=6:attack=3:release=80:makeup=9dB,asoftclip=type=tanh:threshold=0.6,aecho=0.9:0.4:71|173:0.18|0.1',   # what a scanner picks up between two stations
    'tape': 'highpass=f=240:p=2,lowpass=f=3700:p=2,equalizer=f=900:t=q:w=0.9:g=3,vibrato=f=4.5:d=0.02,acompressor=threshold=-26dB:ratio=4:attack=5:release=110:makeup=7dB',
}
class Voices:
    def __init__(s):
        import onnxruntime as ort, spacy, espeakng_loader as el
        from phonemizer.backend.espeak.wrapper import EspeakWrapper as W
        W.set_library(el.get_library_path()); W.set_data_path(el.get_data_path())
        md = next(pathlib.Path(K, 'spacy').rglob('config.cfg')).parent; load = spacy.load; spacy.load = lambda n, **k: load(md, **k); spacy.util.is_package = lambda n: True
        from misaki import en, espeak
        s.g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False)); s.vocab = json.load(open(K + '/vocab.json')); s.z = zipfile.ZipFile(K + '/voices.bin')
        o = ort.SessionOptions(); o.intra_op_num_threads = 3; s.net = ort.InferenceSession(K + '/kokoro.onnx', o)
    def style(s, d):
        a = 0
        for p in d.split('+'):
            n, _, w = p.partition('*'); a = a + np.load(io.BytesIO(s.z.read(n + '.npy')), allow_pickle=False).astype(np.float32).reshape(510, 1, 256) * float(w or 1)
        return a
    def say(s, text, voice, speed, row=0):   # row: a short line is spoken as if it were part of a longer one, or it sounds read out
        ph = s.g2p(text)[0]; ids = [s.vocab[c] for c in ph if c in s.vocab]; bad = [c for c in ph if c not in s.vocab]
        if bad: print('  cannot be spoken:', bad, 'in', text)
        x = s.net.run(None, {'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': s.style(voice)[min(509, max(row, len(ids)))], 'speed': np.array([speed], np.float32)})[0]; return np.asarray(x).reshape(-1), ph
def trim(x, lead=0.03, tail=0.09, lvl=0.012):
    e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); k = np.nonzero(e > lvl * max(1e-6, e.max()))[0]
    return x[max(0, k[0] - int(lead * SR)):k[-1] + int(tail * SR)] if len(k) else x
LIVE = ('near', 'glass', 'horn', 'phone', 'tape', 'air', 'machine')   # said by somebody in a scene. Whole sentences in one breath, three takes, the clearest one stays
class Ear:   # how clear and natural speech is, 1 to 5: Microsoft's DNSMOS (MIT), out of the package speechmos; ALRGAR_MOS is its sig_bak_ovr.onnx. Without it the second take is used
    net = None
    def __call__(s, x):
        if s.net is None:
            import onnxruntime as ort
            if not os.environ.get('ALRGAR_MOS'): return 0
            s.net = ort.InferenceSession(os.environ['ALRGAR_MOS'])
        n = 144160; y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); y = np.tile(np.concatenate([y, np.zeros(4000, np.float32)]), n // (len(y) + 4000) + 1)[:n]; return float(s.net.run(None, {s.net.get_inputs()[0].name: y[None]})[0][0][0])
ear = Ear()
def take(v, text, voice, speed):
    T = [trim(v.say(text, voice, speed, r)[0]) for r in (110, 0, 180)]; m = [ear(x) + (0.08 if i == 0 else 0) for i, x in enumerate(T)]; return T[int(np.argmax(m))]
def breaths(text):   # the marks for short stops go: the voice makes its own at commas and full stops. Only a long stop, one that is acted, parts a line
    t = re.sub(r'\s*\|\s*', ' ', text); t = re.sub(r'\s*\[(\d*\.?\d+)\]\s*', lambda m: f' [{m[1]}] ' if float(m[1]) >= 0.4 else ' ', t); return t.strip()
def child(x, up=1.34, throat=1.17, flat=0.55, hush=False):   # the same words out of a nine-year-old: the pitch goes up, the throat gets shorter (every resonance moves up), and the tune of the sentence is ironed flat
    import pyworld as pw
    x = x.astype(np.float64); f, t = pw.harvest(x, SR, f0_floor=90, f0_ceil=420); sp = pw.cheaptrick(x, f, t, SR); ap = pw.d4c(x, f, t, SR); n = sp.shape[1]; at = np.arange(n) / throat; i = np.floor(at).astype(int); w = at - i; j = np.minimum(i + 1, n - 1)
    sp = np.ascontiguousarray(np.exp((1 - w) * np.log(sp[:, i]) + w * np.log(sp[:, j]))); ap = np.ascontiguousarray(np.clip((1 - w) * ap[:, i] + w * ap[:, j] , 0, 1)); on = f > 0; m = np.exp(np.log(f[on]).mean()) if on.any() else 1; g = np.where(on, m * up * (np.maximum(f, 1) / m) ** flat, 0)
    if hush: g = np.zeros_like(g); ap = np.ones_like(ap)   # only breath
    y = pw.synthesize(g, sp, ap, SR)[:len(x)]; return (y / max(1e-6, np.abs(y).max()) * 0.8).astype(np.float32)
def hum(v, voice, tune, beat):   # nobody can ask a speech model to hum: one "mm" is taken, held, and laid under a tune. tune: [half tones above middle C, beats], None is a breath
    import pyworld as pw
    x = trim(v.say('mmm, mmm.', voice, 0.7)[0]).astype(np.float64); f, t = pw.harvest(x, SR, f0_floor=90, f0_ceil=420); sp = pw.cheaptrick(x, f, t, SR); e = np.log(sp[:, 8:200].mean(1)); on = np.nonzero((f > 0) & (e > np.percentile(e, 60)))[0]; m = np.exp(np.log(sp[on]).mean(0)); n = len(m); hz = np.arange(n) * SR / 2 / (n - 1)
    m = np.interp(np.arange(n) / 1.17, np.arange(n), m) * np.where(hz > 900, (900 / np.maximum(hz, 1)) ** 1.6, 1); r = np.random.default_rng(4); F = []; A = []; last = None
    for st, b in tune:
        k = int(b * beat / 0.005)
        if st is None: F += [last or 200] * k; A += [0.0] * k; continue
        h = 261.63 * 2 ** (st / 12) * (1 + r.normal(0, 0.006)); q = np.arange(k) * 0.005; g = 1 - np.exp(-q / 0.045); a = np.minimum(1, q / 0.07) * np.minimum(1, (q[-1] - q + 0.01) / 0.10); F += list((last or h * 0.95) * (1 - g) + h * g * (1 + 0.006 * np.sin(q * 33) * np.minimum(1, q / 0.5))); A += list(a * (0.75 + 0.25 * np.exp(-q / 0.6))); last = h
    F = np.array(F); A = np.array(A); wob = np.convolve(r.standard_normal(len(F)), np.ones(60) / 60, 'same') * 0.05; F = F * (1 + wob * 0.12); A = np.convolve(A * (1 + wob), np.ones(5) / 5, 'same'); voiced = A > 0.02
    ap = np.ascontiguousarray(np.tile(np.clip(0.02 + (hz / 5200) ** 1.2, 0, 1), (len(F), 1))); S = np.ascontiguousarray(np.outer(np.maximum(A, 1e-4) ** 2, m)); y = pw.synthesize(np.where(voiced, F, 0).astype(np.float64), S, ap, SR); return (y / np.abs(y).max() * 0.7).astype(np.float32)
def gravel(x, much=1):   # an old smoker's voice: every second beat of the vocal cords is weaker, and there is breath in it
    import pyworld as pw
    f, t = pw.harvest(x.astype(np.float64), SR, f0_floor=55, f0_ceil=300); ph = np.cumsum(np.interp(np.arange(len(x)) / SR, t, f)) / SR; r = np.random.default_rng(5); env = np.convolve(np.abs(x), np.ones(400) / 400, 'same'); n = np.convolve(r.standard_normal(len(x)), [0.5, 0, -0.5], 'same')
    on = np.interp(np.arange(len(x)) / SR, t, (f > 0).astype(float)); return (x * (1 - 0.30 * much * on * (0.5 - 0.5 * np.cos(np.pi * ph * 2 / 2))) + 0.22 * much * env * n).astype(np.float32)
def whisper(x):   # the same mouth, but breath in place of the vocal cords
    import pyworld as pw
    x = x.astype(np.float64); f, t = pw.harvest(x, SR, f0_floor=60, f0_ceil=420); sp = pw.cheaptrick(x, f, t, SR); y = pw.synthesize(np.zeros_like(f), sp, np.ones_like(sp), SR); n = min(len(x), len(y)); return (y[:n] / max(1e-6, np.abs(y).max()) * 0.8).astype(np.float32)
def line(v, who, text, through=None):
    voice, speed, pitch, fx = WHO[who]; fx = through or fx; live = fx in LIVE and v is not None and who not in RADIO; text = breaths(text) if live else text; out = []; marks = []; at = 0   # marks: letters spoken so far, seconds
    for bit in re.split(r'(\||\[\d*\.?\d+\])', text):
        bit = bit.strip()
        if not bit: continue
        if bit[0] == '~': b, *q = bit[1:].split(); out.append(hum(v, voice, [(None if n.split('/')[0] == '-' else float(n.split('/')[0]), float(n.split('/')[1])) for n in q], float(b))); marks += [(at, 0), (at + 99, len(out[-1]) / SR)]; at += 99; continue
        if bit == '|': out.append(np.zeros(int(0.22 * SR), np.float32)); continue
        if bit[0] == '[': out.append(np.zeros(int(float(bit[1:-1]) * SR), np.float32)); continue
        x = take(v, bit, voice, speed / pitch) if live else trim(v.say(bit, voice, speed / pitch)[0]); t = sum(map(len, out)) / SR / pitch; marks += [(at, t), (at + len(only(bit)), t + len(x) / SR / pitch)]; at += len(only(bit)); out.append(child(x, hush=True) if who == 'mollyhush' else whisper(x) if fx == 'whisper' else x)   # nothing else is done to a voice: every trick on it sounds like a machine
    return np.concatenate(out), pitch, fx, marks
only = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
def times(shown, marks, sec):   # when each sentence of the subtitle starts. Shown and spoken text have the same letters, so counting letters finds the place
    n = 0; out = []; total = len(only(shown))
    for q in re.split(r'(?<=[.!?])(?<!Mr\.)(?<!Mrs\.)(?<!Dr\.)\s+', shown): k = n / total * marks[-1][0]; i = max(j for j in range(0, len(marks), 2) if marks[j][0] <= k + 0.5); (a, t0), (b, t1) = marks[i], marks[i + 1]; out.append(round(t0 + (t1 - t0) * max(0, min(1, (k - a) / max(1, b - a))), 2)); n += len(only(q))
    return [round(sec, 2), *out]
def write(k, x, pitch, fx, _=0, kbps=0):
    live = k in SCENE; kbps = kbps or (26 if live else 15)
    flt = f'asetrate={int(SR * pitch)},aresample={SR},' if pitch != 1 else ''
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', flt + FX[fx], '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout; y = np.frombuffer(raw, np.float32).copy()
    e = np.convolve(y ** 2, np.ones(2400) / 2400, 'same'); loud = np.sqrt(e[e > e.max() * 0.03].mean()); y *= 0.16 / loud; y = np.tanh(y * 1.02) * 0.98   # all lines equally loud while somebody speaks
    f = OUT / f'{k}.ogg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', f'{kbps}k', '-vbr', 'on', '-application', 'audio' if live else 'voip', '-cutoff', '12000' if live else '8000', '-frame_duration', '60', '-map_metadata', '-1', '-fflags', '+bitexact', str(f)], input=y.astype(np.float32).tobytes(), check=True); return f.stat().st_size, len(y) / SR
SCENE = set(json.loads((ROOT / 'src/08na_lines.js').read_text().split('/*JSON*/')[1]))   # what is said in scenes, not on the air
RADIO = {'dale', 'merle', 'ruth', 'carol', 'doris', 'announcer', 'shouter', 'cola', 'olsen', 'rook', 'realtor', 'joy', 'todd', 'girl', 'caller'}
if __name__ == '__main__':
    L = {k: q for f in SCRIPTS for k, q in json.loads((ROOT / f).read_text().split('/*JSON*/')[1]).items()}; OUT.mkdir(exist_ok=True); want = sys.argv[1].split(',') if len(sys.argv) > 1 else [k for k in L if not (OUT / f'{k}.ogg').exists()]; v = Voices(); size = sec = 0
    TF = ROOT / 'src/09ac_radio_times.js'; T = json.loads(TF.read_text().split('/*JSON*/')[1]) if TF.exists() else {}
    for k in want: q = L[k]; a = line(v, q[0], q[2] if len(q) > 2 else q[1], q[3] if len(q) > 3 else None); b, s = write(k, *a); size += b; sec += s; T[k] = times(L[k][1], a[3], s); print(f'{k:14}{s:6.1f} s {b / 1024:6.1f} KB', T[k][1:], flush=True)
    TF.write_text('// Written by tools/make_voices.py: id: [seconds, start of each sentence of the subtitle…]\nconst RADIO_TIMES = /*JSON*/' + json.dumps({k: T[k] for k in L if k in T}).replace('], ', '],\n') + '/*JSON*/;\n'); print(f'{len(want)} lines, {sec:.0f} s, {size / 1024:.0f} KB')

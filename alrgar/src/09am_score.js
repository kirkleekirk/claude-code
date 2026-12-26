// =====================================================================================
// THE SCORE — music that comes from nowhere in the world: for the opening credits and the title. (The songs on the radio are 09aa and 09ad.)
//   The title theme is "Low Tide", the Breakwaters' surf tune, at half the speed: a baritone guitar with a lot of spring and hall behind it, over a low drone. It waits on the drone until scoreCue(), then the tune.
//   scorePlay('title') starts it, scoreCue() lets the tune begin at the next bar, scoreOut(sec) lets it go, scorePlay('sign') is the short climb to the title card: its last chord comes SCORE_SIGN seconds after the start.
//   It keeps out of the way by itself while somebody talks, and is silent while the car radio plays a song. If assets hold music/MUS_TITLE that recording is played instead.
// =====================================================================================
const SCORE = { id: '', lvl: 0, want: 0, t0: 0, i: 0, cue: false, notes: null, need: [], N: null, last: 0, fade: 0.5, file: null, own: 1 }, SCORE_SIGN = 4.3;
const THEME = { name: 'Low Tide, slowly', by: '', style: 'drive', bpm: 63, beats: 4, wow: 0.0009, order: ['A:bari', 'B:bari', 'A2:bari', 'C:bari'], parts: {
  A: { ch: 'Em Em D Em C D B7 Em', me: 'E3/1.5 F#3/.5 G3/1 B3/1  A3/.5 G3/.5 F#3/.5 G3/.5 E3/2  D3/1.5 E3/.5 F#3/1 A3/1  G3/.5 F#3/.5 E3/3  C4/1.5 B3/.5 G3/1 E3/1  A3/1 F#3/1 D3/2  B3/1.5 A3/.5 F#3/1 D#3/1  E3/4' },
  B: { ch: 'Am Em C G Am Em C B7', me: 'r/1 C4/1 B3/.5 A3/.5 E3/1  G3/3 r/1  r/1 E3/1 G3/.5 A3/.5 C4/1  B3/3 r/1  r/1 E4/1.5 D4/.5 C4/1  B3/1.5 A3/.5 G3/1 E3/1  C4/2 A3/1 G3/1  F#3/2 D#3/2' },
  A2: { ch: 'Em C D Em C D B7 Em', me: 'E3/1.5 F#3/.5 G3/1 B3/1  C4/1 B3/.5 G3/.5 E3/2  D3/1.5 E3/.5 F#3/1 A3/1  B3/.5 G3/.5 E3/3  C4/1.5 D4/.5 E4/1 C4/1  D4/1 A3/1 F#3/2  B3/1.5 A3/.5 F#3/1 D#3/1  E3/4' },
  C: { ch: 'Em Em C C', me: 'r/2 B2/1 E3/1  G3/4  r/2 G3/1 E3/1  B2/4' } } };
function scoreNotes(id) {   // the notes of a piece once through, seconds from its start
  if (id === 'title') { SONGS.theme ??= THEME; const s = songNotes('theme'); return { notes: s.notes, sec: s.sec - 0.4, need: s.need }; }
  const n = [], add = (t, ins, m, l, v) => n.push([t, ins, midi(m), l, v, 0]), k = SCORE_SIGN / 4.5, q = (b) => 0.02 + b * k; [['B2', 0], ['E3', 0.5], ['F#3', 1], ['G3', 1.5], ['B3', 2.5], ['A3', 3], ['F#3', 3.5], ['D#3', 4]].forEach(([m, b], i) => add(q(b), 'bari', m, 2.2, 0.62 + i * 0.03)); add(q(2.5), 'pad', 'B2', 2, 0.12);
  const E = SCORE_SIGN; add(E, 'kick', 'C2', 1, 0.7); [['E2', 0], ['B2', 0.012], ['E3', 0.024], ['G3', 0.036], ['B3', 0.05], ['E4', 0.066]].forEach(([m, d], i) => add(E + d, 'bari', m, 5.2, i ? 0.5 : 0.95)); for (const m of ['E2', 'B2', 'E3', 'G3']) add(E, 'pad', m, 4.6, 0.17); add(E + 2.4, 'bari', 'B3', 3, 0.4); add(E + 3.0, 'bari', 'E4', 3, 0.34);
  n.sort((a, b) => a[0] - b[0]); const seen = new Set(); return { notes: n, sec: 0, need: n.filter((e) => !seen.has(e[1] + e[2]) && seen.add(e[1] + e[2])).map((e) => [e[1], e[2]]) };
}
function scoreNodes() {
  const x = AUDIO.ctx, N = { s: [], live: [] }, t = x.currentTime + 0.01, low = SETTINGS.preset === 'low', osc = (type, f, det = 0) => { const o = x.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.start(t); N.s.push(o); return o; };
  N.out = gn(0); N.out.connect(AUDIO.music); N.dry = gn(0.8); N.wet = gn(0.8); N.trem = gn(0.72); N.dry.connect(N.out); N.wet.connect(N.out);
  const lfo = osc('sine', 4.6), d = gn(0.26); chain(lfo, d); d.connect(N.trem.gain); const tone = bq('peaking', 1500, 0.9, 5), top = bq('lowpass', 4200, 0.7); chain(N.trem, tone, top, N.dry);   // the amplifier: tremolo, a bright middle, nothing on top
  { // spring and hall in one: the springs' chirp first, then a long dark room, different in each ear
    const sr = x.sampleRate, T = low ? 2.2 : 3.6, n = Math.floor(sr * T), b = x.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const o = b.getChannelData(c); let l = 0, l2 = 0; for (let i = 0; i < n; i++) { const u = i / n, k = 0.5 * Math.exp(-u * 3.4) + 0.05; l += (Math.random() * 2 - 1 - l) * k; l2 += (l - l2) * 0.012; o[i] = (l - l2) * Math.exp(-u * 5.6) * Math.min(1, i / (sr * 0.028)); }
      for (let e = 1; e < 5; e++) { const at = Math.floor((0.036 + 0.0021 * c) * e * sr), L = Math.floor(sr * 0.03); for (let i = 0; i < L; i++) { const u = i / L; o[at + i] += Math.sin(6.2832 * (3200 * u - 1500 * u * u) * 0.03) * (1 - u) * 0.34 * Math.pow(0.55, e - 1) * (e % 2 ? 1 : -1); } } }
    const cv = x.createConvolver(), send = gn(0.62), padIn = gn(0.4); cv.buffer = b; chain(N.trem, send, cv, N.out); chain(N.wet, padIn, cv); N.hall = cv; }
  // the drone: E and B, three old oscillators that never quite agree, behind a filter that opens and closes once in twenty seconds
  N.drone = gn(0); const f = bq('lowpass', 300, 2.2), sw = osc('sine', 0.05), sg = gn(130); chain(sw, sg); sg.connect(f.frequency); for (const [ty, hz, det, a] of [['sawtooth', 82.41, -5, 0.3], ['sawtooth', 82.41, 6, 0.3], ['triangle', 41.2, 0, 0.3], ['sawtooth', 123.47, 3, 0.16], ['triangle', 164.8, -4, 0.14]]) chain(osc(ty, hz, det), gn(a), f); chain(f, N.drone, N.out); { const s = gn(0.35); chain(N.drone, s, N.hall); }
  return N;
}
function scorePlay(id) { const S = SCORE; S.id = id; S.want = 1; S.own = 1; S.cue = id !== 'title'; S.notes = null; S.i = 0; S.t0 = 0; S.fade = id === 'title' ? 1.6 : 0.08; S.began = 0; }
function scoreSoon(id) { if (!audioOn()) return; const p = scoreNotes(id); BAND.keep = [...(BAND.keep || []), ...p.need]; bandMore(p.need); }   // it will be wanted in a moment: its notes, please
function scoreCue() { SCORE.cue = true; }
function scoreOut(sec = 2) { const S = SCORE; S.want = 0; S.fade = sec / 3; }
function scoreHalt() { const N = SCORE.N; SCORE.id = ''; SCORE.want = SCORE.lvl = 0; BAND.keep = null; if (!N) return; SCORE.N = null; for (const s of [...N.s, ...N.live.map((l) => l[0])]) { try { s.stop(); s.disconnect(); } catch (e) { /* over */ } } N.out.disconnect(); if (N.rec) try { N.rec.stop(); } catch (e) { /* over */ } }
function scoreSound(dt) {   // from updateAudio, about fifteen times a second
  const S = SCORE; if (!S.id) return; const x = AUDIO.ctx, now = x.currentTime; if (!S.want && S.lvl < 0.004) return scoreHalt();
  if (!S.N) { S.N = scoreNodes(); S.last = now; S.began = now; } const N = S.N;
  if (!S.notes) { const p = scoreNotes(S.id); Object.assign(S, { notes: p.notes, sec: p.sec, need: p.need, i: 0, t0: 0 }); BAND.keep = p.need; bandMore(p.need); if (S.file === null) { const raw = packBytes('music/MUS_TITLE'); S.file = false; if (raw) x.decodeAudioData(raw.slice().buffer).then((b) => { S.file = b; }, () => {}); } if (S.id !== 'title') S.t0 = now + 0.02; }
  const gap = now - S.last - 0.4; if (gap > 0 && S.t0 && !AUDIO.bounce) S.t0 += gap; S.last = now;   // the game stood still: so does the music
  // who else is talking or playing
  const R = RADIO, c = R.band > 0 && DRIVE.on ? R.st[R.band]?.cur : null, song = R.heard > 0.1 && c?.k === 'song', talk = !!TALK.L || (R.heard > 0.1 && (c?.k === 'talk' || c?.k === 'steps') && R.duck < 0.5); S.own += ((song && S.id === 'title' ? 0 : talk ? 0.42 : 1) - S.own) * Math.min(1, dt * (song || talk ? 3 : 0.9));
  S.lvl += (S.want - S.lvl) * Math.min(1, dt / Math.max(0.06, S.fade)); glide(N.out.gain, (S.id === 'title' ? 0.64 : 0.8) * S.lvl * S.own, 0.08); const dr = S.id === 'title' ? 0.1 : 0.075; glide(N.drone.gain, dr * smooth(0, S.id === 'title' ? 7 : 1.2, now - S.began), 0.2);
  if (S.file && S.id === 'title') { if (S.cue && !N.rec) { N.rec = x.createBufferSource(); N.rec.buffer = S.file; N.rec.loop = true; N.rec.connect(N.out); N.rec.start(); } if (N.rec) glide(N.drone.gain, 0, 0.5); return; }
  const ok = bandReady(S.need) > 0.98; if (!S.t0) { if (!S.cue || !ok) return; S.t0 = now + 0.12; }
  if (N.live.length > 60) N.live = N.live.filter((l) => l[1] > now); const t = now - S.t0, L = S.notes; while (S.i < L.length && L[S.i][0] < t + 0.62) { const n = L[S.i++]; if (n[0] < t - 0.06 || (!RN.has(n[1] + n[2]) && BAND.job)) continue; N.live.push([songNote(n, S.t0 + n[0], N, THEME), S.t0 + n[0] + n[3] + 1]); }
  if (S.sec && S.i >= L.length && t > S.sec - 0.6) { S.t0 += S.sec; S.i = 0; } else if (!S.sec && S.want && t > SCORE_SIGN + 6) scoreOut(2.5);
}

// =====================================================================================
// THE JUKEBOX in the Lantern Hours — old records through one tired loudspeaker, whenever the diner is open and he is near enough to hear it. MUS_JUKEBOX is "Lantern Eyes" by the Nightjars, a song that is on the radio too.
//   It plays the same songs as the radio (09aa), note by note, so it costs nothing to load. STORY.hush lifts the needle: the song stands still and goes on where it was.
//   If assets hold music/MUS_JUKEBOX that recording is played instead.
// =====================================================================================
const JUKE = { N: null, S: null, i: 0, t0: 0, n: 0, last: 0, wait: 0, idle: 0, ok: false, lvl: 0, file: null, list: ['lantern', 'forty', 'lighthouse', 'lantern', 'raincheck'], at: null };
function jukeNodes() {
  const x = AUDIO.ctx, N = { s: [], live: [] }, t = x.currentTime + 0.01; N.dry = gn(0.9); N.wet = gn(0.9); N.trem = gn(0.75); N.sum = gn(1); const lfo = x.createOscillator(), d = gn(0.18); lfo.frequency.value = 5.1; lfo.start(t); N.s.push(lfo); chain(lfo, d); d.connect(N.trem.gain); for (const g of [N.dry, N.wet, N.trem]) g.connect(N.sum);
  const sh = x.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) { const v = i / 128 - 1; cu[i] = Math.tanh(1.7 * v + 0.1) - Math.tanh(0.1); } sh.curve = cu; N.top = bq('lowpass', 4200, 0.7); N.pan = x.createStereoPanner ? x.createStereoPanner() : gn(1); N.out = gn(0); chain(N.sum, bq('highpass', 130, 0.7), sh, bq('peaking', 420, 0.9, 3), bq('peaking', 2300, 1, 3), N.top, N.pan, N.out, AUDIO.music);
  N.hiss = gn(0.02); const z = x.createBufferSource(); z.buffer = AUDIO.buf.pink; z.loop = true; z.playbackRate.value = 1.9; z.start(t); N.s.push(z); chain(z, bq('bandpass', 3000, 0.4), N.hiss, N.top);
  { const n = Math.floor(x.sampleRate * 0.55), b = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const o = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * 0.4; o[i] = l * Math.exp(-i / x.sampleRate * 11) * Math.min(1, i / 300); } } const cv = x.createConvolver(), g = gn(0.3); cv.buffer = b; chain(N.top, g, cv, N.out); }   // the room round it: vinyl, glass, a tin ceiling
  return N;
}
function jukeStop() { const J = JUKE, N = J.N; J.S = null; J.lvl = 0; if (!N) return; J.N = null; for (const s of [...N.s, ...N.live.map((l) => l[0])]) { try { s.stop(); s.disconnect(); } catch (e) { /* over */ } } N.out.disconnect(); }
function jukeNext() { const J = JUKE; J.S = songNotes(J.list[J.n++ % J.list.length]); J.i = 0; J.t0 = 0; J.wait = 0; J.ok = false; bandFor(J.S.need); }
function jukeSound(dt) {   // from updateAudio, about fifteen times a second
  const J = JUKE; if (!DINER.F || !AUDIO.buf.pink) return; J.at ??= DINER.F.P(-10.62, 1.1, -6); const c = ME, d = c.distanceTo(J.at), inside = inDiner(), dd = c.distanceTo(DINER.doorPos), near = DINER.open && !(DRIVE.on && RADIO.band > 0) && !SCORE.id && (inside || dd < 16), x = AUDIO.ctx, now = x.currentTime;
  if (!near) { J.lvl *= 1 - Math.min(1, dt * 3); if (J.N) { glide(J.N.out.gain, 0, 0.2); if ((J.idle += dt) > 1.2) jukeStop(); } J.last = now; return; } J.idle = 0; if (!J.N) { J.N = jukeNodes(); J.last = now; } const N = J.N; if (!J.S) jukeNext();
  const quiet = STORY.hush > 0.05 || STORY.hushTo > 0, gap = now - J.last - 0.4, open = DINER.doorAng < -0.25; J.last = now; if (J.t0 && (quiet || gap > 0 && !AUDIO.bounce)) J.t0 += quiet ? dt : gap;   // the needle is up, or the game stood still
  J.lvl += (1 - J.lvl) * Math.min(1, dt * 1.6); const talk = TALK.L ? 0.55 : 1, v = quiet ? 0 : inside ? 0.44 / (1 + d * 0.17) : 0.1 * clamp(1 - dd / 16, 0, 1) * (open ? 2 : 1); glide(N.out.gain, v * J.lvl * talk, quiet ? 0.015 : STORY.scene ? 0.05 : 0.15); glide(N.top.frequency, inside ? 4200 : open ? 1700 : 480, 0.2); if (N.pan.pan) glide(N.pan.pan, clamp(tsPan(inside ? J.at : DINER.doorPos) * Math.min(1, d / 5) * 0.7, -0.7, 0.7), 0.15);
  if (quiet) { if (N.live.length) { for (const [s, e] of N.live) if (e > now) try { s.stop(now + 0.05); } catch (err) { /* over */ } N.live.length = 0; while (J.i > 0 && J.S.notes[J.i - 1][0] > now - J.t0) J.i--; } return; }
  if (J.file === null) { const raw = packBytes('music/MUS_JUKEBOX'); J.file = false; if (raw) x.decodeAudioData(raw.slice().buffer).then((b) => { J.file = b; }, () => {}); } if (J.file) { if (!N.rec) { N.rec = x.createBufferSource(); N.rec.buffer = J.file; N.rec.loop = true; N.rec.connect(N.sum); N.rec.start(); N.s.push(N.rec); } return; }
  if (!J.ok) { if (bandReady(J.S.need) < 0.98 && (J.wait += dt) < 9) return; J.ok = true; if (!J.t0) J.t0 = now + 0.4; }
  if (N.live.length > 50) N.live = N.live.filter((l) => l[1] > now); const t = now - J.t0, L = J.S.notes; while (J.i < L.length && L[J.i][0] < t + 0.62) { const n = L[J.i++]; if (n[0] < t - 0.06 || (!RN.has(n[1] + n[2]) && BAND.job)) continue; N.live.push([songNote(n, J.t0 + n[0], N, J.S), J.t0 + n[0] + n[3] + 1]); }
  if (t > J.S.sec + 2.5) jukeNext();   // the arm goes back, the next record comes down
}

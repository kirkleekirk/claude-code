// =====================================================================================
// THE DEACON'S RADIO AND TAPE DECK — KHLW 88.1 "The Hollow" (one tired man), Clearwater Radio 104.3 (no static, ever), Gus's tape, off.
//   STATIONS run on the sound clock whether you listen or not: leave a song, come back, and it is further on. hollowNext and clearNext decide what comes
//   next from the hour, the weather and what happened (radioNews). A song is played note by note a moment ahead; a talk is a row of lines from RADIO_LINES.
//   RADIO.fade (0 to 1) drowns the station in static: for the story. radioNews(['ID', …]) puts lines on the air next. RADIO.sig is how well it comes in.
//   subSay() shows a line at the foot of the picture, sentence by sentence as it is spoken. Everything here also works without a single recording.
// =====================================================================================
const BANDS = [['Radio off', 0], ['88.1 The Hollow', 88.1], ['104.3 Clearwater', 104.3], ['Gus\u2019s tape', 0]];
const ON_AIR = { dale: 'Dale Pruitt', caller: 'Caller', merle: 'Merle', ruth: 'Caller', harold: 'Caller', carol: 'Caller', doris: 'Doris', announcer: 'Radio ad', shouter: 'Radio ad', cola: 'Radio ad', lorraine: 'Lorraine', olsen: 'Olsen', rook: 'Radio ad', june: 'June', realtor: 'Radio ad', joy: 'Clearwater', todd: 'Todd', girl: '\u2026', gus: 'Gus' };
const RADIO = { band: 1, back: 1, tune: 88.1, fade: 0, sig: 1, hand: 0, deck: false, tape: 1, idle: 0, jolt: 0, st: [], raw: new Map(), bufs: new Map(), news: [], walk: 0, told: new Map(), heard: 0, show: [], cue: 0, duck: 0 };   // show: what a mission wants on the air next, before anything else. cue: where on Gus's tape it starts. duck 1: turned down while people talk
const stationOf = (n) => (RADIO.st[n] ??= { n, cur: null, live: [], said: new Map(), step: 0, song: null, part: '', heard: false, off: -1 });

// ---------------------------------------------------------------- what comes next
const dayPart = (h) => (h >= 5.5 && h < 10 ? 'K_MORN' : h >= 10 && h < 15 ? 'K_DAY' : h >= 15 && h < 19 ? 'K_DRIVE' : h >= 19 && h < 22 ? 'K_EVE' : 'K_OWLS');
function pickOld(st, list) {   // whatever was not on for the longest time; among those never played, any
  let best = null, b = Infinity; for (const k of list) { const t = st.said.get(k) ?? -1 - Math.random(); if (t < b) { b = t; best = k; } } if (best) st.said.set(best, st.step + Math.random() * 0.5); return best;
}
const talkOf = (...ids) => ({ k: 'talk', ids: ids.filter(Boolean) }), SONG_LIST = [[], ['lantern', 'lowtide', 'forty', 'raincheck', 'lighthouse'], ['still', 'assembly']];
function songAhead(st) {   // the next song is settled while they still talk, so its notes are there in time
  if (st.queue) { st.coming = st.queue; st.queue = null; } else if (!st.coming) { st.step++; const h = STATE.hour; st.coming = pickOld(st, SONG_LIST[st.n].filter((q) => q !== st.song && !(q === 'forty' && (h >= 21 || h < 3)))); } return st.coming;
}
const CALLS = { C_MERLE: [6, () => { const h = STATE.hour; return h >= 7 && h < 22.5; }], C_DOOR: [4, () => STATE.hour >= 19 || STATE.hour < 3], C_WIFE: [4, (st) => (STATE.hour >= 21.5 || STATE.hour < 2) && st.song !== 'lantern'], C_SPAN: [4, () => STATE.hour >= 8] };
const SONG_LINE = { lantern: 'K_S_LANTERN', lowtide: 'K_S_LOWTIDE', forty: 'K_S_FORTY', raincheck: 'K_S_RAIN', lighthouse: 'K_S_LIGHT' };
function hollowNews(st) {
  const h = STATE.hour, r = STATE.rain, L = [r > 0.8 ? 'K_W_STORM' : r > 0.12 ? 'K_W_RAIN' : 'K_W_DRY']; if (STATE.fogExtra > 0.35 && (h > 18 || h < 7)) L.push('K_W_FOG');
  if (h >= 5.5 && h < 23) L.push('K_N_BRIDGE', 'K_N_BECKY', 'K_N_FEST', 'K_N_TALL'); if (h >= 15 || h < 3) L.push('K_N_DOG'); if (h >= 9 && h < 15) L.push('K_SWAP'); return pickOld(st, L);
}
function radioNow(...items) {   // a mission's own programme, from this very moment
  RADIO.show = items; const st = stationOf(1); if (AUDIO.ctx) stationOut(st); st.cur = null; st.hello = false; st.pos = 3; if (st.off >= 0) st.off = -1;
}
function hollowNext(st) {
  if (RADIO.show.length) { st.part = dayPart(STATE.hour); return RADIO.show.shift(); }
  const h = STATE.hour, left = (h < 3 ? 3 - h : 27 - h) * (STATE.clockRun ? HOUR_SEC : 1e9), part = dayPart(h), c = st.cur; st.step += 0.01;
  if (h < 5.5 && (h >= 3 || st.off >= 0)) {   // off the air. A town that small has nobody to talk to at that hour, and still
    st.part = ''; if (st.off < 0) { st.off = 0; return talkOf('K_OFF'); } st.off++;
    if (h > 3.17 && h < 3.45 && !st.t312) { st.t312 = true; return talkOf('K_312'); } if (st.off > 6 && !st.girl && Math.random() < 0.25) { st.girl = true; return talkOf('X_COUNT'); } return { k: 'air', sec: 4 + Math.random() * 5 };
  }
  if (h > 5.5 && h < 12) st.girl = st.t312 = false; const signed = st.off >= 0; if (h >= 5.5) st.off = -1;
  if (h < 3 && left < 28) { st.off = 0; return talkOf('K_OFF'); }
  if (RADIO.news.length) return talkOf(...RADIO.news.shift());
  if (!c || signed) { st.pos = 1; st.part = part; st.hello = true; return { k: 'jingle', sec: 6.6 }; }
  if (st.hello) { st.hello = false; st.pos = 3; return talkOf(part); }
  if (st.now) { st.now = false; st.pos = 0; return { k: 'song', key: songAhead(st) }; }
  const info = () => { if (st.part !== part) { st.part = part; return part; } return hollowNews(st); };
  switch (st.pos = ((st.pos ?? 0) + 1) % 8) {
    case 0: case 4: return { k: 'song', key: songAhead(st) };
    case 1: case 5: return talkOf(SONG_LINE[st.song], info());
    case 2: return talkOf(pickOld(st, Object.keys(RADIO_LINES).filter((k) => k[0] === 'A' && k !== 'A_CLEAR')));
    case 3: return { k: 'jingle', sec: 6.6 };
    case 6: { const k = pickOld(st, Object.keys(CALLS).filter((q) => CALLS[q][1](st))); if (!k) return talkOf(info()); if (k === 'C_WIFE') { st.queue = 'lantern'; st.now = true; } return talkOf(...Array.from({ length: CALLS[k][0] }, (_, i) => `${k}_${i + 1}`)); }
    default: return talkOf(pickOld(st, Object.keys(RADIO_LINES).filter((k) => k[0] === 'A' && (k !== 'A_DINER' || (h > 6 && h < 21)))));
  }
}
function clearNext(st) {   // they never sleep over there
  const h = STATE.hour; st.step += 0.01; if (!st.cur) { st.pos = 0; return talkOf(pickOld(st, ['F_BREATHE'])); } st.pos = (st.pos + 1) % 2; if (st.pos === 1) return { k: 'song', key: songAhead(st) };
  const L = ['F_BREATHE', 'F_LETGO', 'F_TODD', 'F_SPRINGS', 'F_MOUNTAIN', 'A_CLEAR']; if ((h > 11 && h < 14) || (h > 16.5 && h < 20)) L.push('F_CELERY'); if (h > 19.5 || h < 5) L.push('F_NAME'); return talkOf(pickOld(st, L));
}
function tapeNext(st) { st.pos = st.cur ? st.pos + 1 : RADIO.cue; RADIO.cue = 0; return [{ k: 'air', sec: 0.9 }, talkOf('T_GUS_03'), { k: 'steps', sec: 3.4 }, talkOf('T_GUS_04'), { k: 'air', sec: 1.6 }, { k: 'end', sec: 1 }][Math.min(5, st.pos)]; }
const NEXT = [null, hollowNext, clearNext, tapeNext];
function radioNews(ids, every = 0) { const t = RADIO.told.get(ids[0]) ?? -1e9, now = U.time.value; if (every && now - t < every) return; RADIO.told.set(ids[0], now); if (!RADIO.news.some((n) => n[0] === ids[0])) RADIO.news.push(ids); }

// ---------------------------------------------------------------- recordings of the voices
function voiceLoad(id) {   // undefined: never asked, null: on its way, false: there is none
  const R = RADIO; if (R.bufs.has(id)) return; R.bufs.set(id, null); let raw = R.raw.get(id); if (raw === undefined) { raw = packBytes('voice/' + id); R.raw.set(id, raw); } if (!raw || !speechOn() && id[0] !== 'J') { R.bufs.set(id, false); return; }
  const done = (b) => { R.bufs.set(id, b); const old = [...R.bufs.keys()].filter((k) => R.bufs.get(k)); for (const k of old.slice(0, -7)) R.bufs.delete(k); }; AUDIO.ctx.decodeAudioData(raw.slice().buffer).then(done, () => done(false));
}
const lineLen = (id) => RADIO_TIMES[id]?.[0] ?? Math.max(1.2, (RADIO_LINES[id]?.[1].length ?? 20) / 14.5);

// ---------------------------------------------------------------- a station at work
function stationBegin(st, it, at) {
  const c = st.cur = { ...it, t0: at, i: 0, next: at, end: Infinity };
  if (it.k === 'song') { st.song = it.key; st.coming = null; c.S = songNotes(it.key); c.end = at + c.S.sec; c.ok = false; c.fresh = true; c.wait = 0; if (st.heard) bandFor(c.S.need); } else if (it.k !== 'talk') c.end = at + it.sec;
  if (it.k !== 'song' && st.n < 3 && it.k !== 'air') { const k = songAhead(st); if (st.heard) bandFor(songNotes(k).need); }
  return c;
}
function stationIn(st) {   // you turn to it: it was there all the time
  const now = AUDIO.ctx.currentTime, c = st.cur; st.heard = true; if (!c) return; if (c.k !== 'song' && st.coming) bandFor(songNotes(st.coming).need); if (now > c.end + 4 || (c.k === 'talk' && now > c.gone + 4)) {   // much later: somewhere in a song
    const n = { k: 'song', key: songAhead(st) }; if (st.n === 1) { if (STATE.hour >= 3 && STATE.hour < 5.5) return; st.pos = st.pos >= 4 ? 4 : 0; } else st.pos = 1; const d = songNotes(n.key).sec; stationBegin(st, n, now - d * (0.1 + 0.6 * Math.random())).fresh = false; return; }
  if (c.k === 'song') { bandFor(c.S.need); c.ok = false; c.fresh = false; c.wait = 0; c.i = 0; } else if (c.k === 'talk') { c.end = Infinity; c.next = now + 0.15; }
}
function stationOut(st) { if (!st.heard) return; st.heard = false; const t = AUDIO.ctx.currentTime, c = st.cur; for (const [s] of st.live) { try { s.stop(t + 0.12); } catch (e) { /* it is over already */ } } st.live.length = 0; if (c?.k === 'talk') { c.gone = t; for (let i = c.i; i < c.ids.length; i++) c.gone += lineLen(c.ids[i]) + 0.2; } if (SUBS.radio) subOff(); }
function radioPlay(st, buf, at, to, N) { const s = AUDIO.ctx.createBufferSource(); s.buffer = buf; s.connect(to); if (st.n === 2) s.connect(N.hall); s.start(at); st.live.push([s, at + buf.duration]); }
function stationStep(st, N, dt) {
  const now = AUDIO.ctx.currentTime; if (!st.heard) stationIn(st); let c = st.cur; if (!c || now >= c.end) c = stationBegin(st, NEXT[st.n](st), c && now - c.end < 0.4 ? c.end : now);
  if (st.live.length > 40) st.live = st.live.filter((l) => l[1] > now);
  if (st.n === 1 && RADIO.news.length && c.k === 'song' && !c.cut && now - c.t0 > 6 && c.end - now > 12) { c.cut = true; c.end = now + 1.9; glide(N.band.gain, 0, 0.5); } else if (!c.cut && N.ducked !== c) { N.ducked = c; N.band.gain.cancelScheduledValues(now); N.band.gain.setTargetAtTime(1, now, 0.02); }   // something happened: Dale cuts in
  if (c.k === 'song') {
    if (!c.ok) { if (bandReady(c.S.need) < 0.98 && (c.wait += dt) < 9) { if (c.fresh) { c.t0 = now + 0.12; c.end = c.t0 + c.S.sec; } return; } c.ok = true; }
    const t = now - c.t0, L = c.S.notes; while (c.i < L.length && L[c.i][0] < t + 0.62) { const n = L[c.i++]; if (n[0] < t - 0.06 || (!RN.has(n[1] + n[2]) && BAND.job)) continue; st.live.push([songNote(n, c.t0 + n[0], N, c.S), c.t0 + n[0] + n[3] + 1]); }
  } else if (c.k === 'talk') {
    if (c.i >= c.ids.length) { if (now >= c.next) c.end = now; return; } const id = c.ids[c.i]; voiceLoad(id); if (c.i + 1 < c.ids.length) voiceLoad(c.ids[c.i + 1]); const b = RADIO.bufs.get(id); if (b === null || c.next > now + 0.14) return;
    const at = Math.max(now + 0.03, c.next), who = RADIO_LINES[id]?.[0], nx = RADIO_LINES[c.ids[c.i + 1]]?.[0], len = b ? b.duration : lineLen(id); if (b) radioPlay(st, b, at, N.talk, N); else if (!speechOn() && RADIO_LINES[id]) st.live.push([mutter(N.talk, at, len, st.n === 3 ? 0.25 : 0.36, /^(caller|ruth|carol|doris|lorraine|june|joy|girl)$/.test(who) ? 1.22 : 1), at + len]); subSay(ON_AIR[who] ?? '', RADIO_LINES[id]?.[1] ?? '', RADIO_TIMES[id], len, at - now, true); c.i++; c.next = at + len + (nx && nx !== who ? 0.16 : 0.45);
  } else if (c.k === 'jingle') { if (!c.i) { voiceLoad('J_KHLW'); const b = RADIO.bufs.get('J_KHLW'); if (b === null) { c.end = now + c.sec; return; } c.i = 1; if (b) { radioPlay(st, b, now + 0.05, N.dry, N); c.end = now + b.duration + 0.1; } else c.end = now; } }
  else if (c.k === 'steps') { if (!c.i) { c.i = 1; const g = DSND.x.gravel; if (g) for (let i = 0; i < 4; i++) { const t = now + 0.35 + i * 0.78 + Math.random() * 0.05, s = AUDIO.ctx.createBufferSource(), e = gn(0); s.buffer = g; s.playbackRate.value = 0.8 + 0.1 * Math.random(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.1 + i * 0.035, t + 0.03); e.gain.exponentialRampToValueAtTime(0.002, t + 0.26); chain(s, e, N.talk); s.start(t, Math.random()); s.stop(t + 0.3); } } }   // on the tape: somebody walks up behind him
  else if (c.k === 'end') { radioTo(RADIO.back); }
}

// ---------------------------------------------------------------- the set in the dash: one small oval speaker behind a grille
function radioNodes() {
  const x = AUDIO.ctx, N = { s: [] }, at = x.currentTime + 0.01, loop = (buf, off, rate = 1) => { const s = x.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(at, off); N.s.push(s); return s; };
  N.sum = gn(1); N.dry = gn(1); N.wet = gn(1); N.trem = gn(0.8); N.talk = gn(1.05); N.hall = gn(0.5); N.band = gn(1); N.song = gn(volOf('vMusic')); N.say = gn(volOf('vVoice')); chain(N.dry, N.band, N.song, N.sum); chain(N.wet, N.band); chain(N.talk, N.say, N.sum); chain(N.trem, N.wet); const lfo = x.createOscillator(), d = gn(0.2); lfo.frequency.value = 5.3; lfo.start(at); N.s.push(lfo); chain(lfo, d); d.connect(N.trem.gain);
  { const n = Math.floor(x.sampleRate * 1.1), b = x.createBuffer(1, n, x.sampleRate), o = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const t = i / x.sampleRate; l += (Math.random() * 2 - 1 - l) * 0.34; o[i] = l * Math.exp(-t * 5) * Math.min(1, t * 90); } const cv = x.createConvolver(), m = gn(0.2); cv.buffer = b; chain(N.song, m, cv, N.sum); N.hall.connect(cv); }   // the plate reverb of the recording room
  const comp = x.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 4; comp.attack.value = 0.006; comp.release.value = 0.16; N.sta = gn(0); N.top = bq('lowpass', 5200, 0.7); chain(N.sum, comp, N.top, N.sta);
  N.hiss = gn(0); chain(loop(AUDIO.buf.pink, 1.3, 1.7), bq('bandpass', 2300, 0.35), N.hiss); N.spit = gn(0); chain(loop(DSND.x.gravel || AUDIO.buf.pink, 0.2, 1.4), bq('bandpass', 1700, 0.5), N.spit); N.mix = gn(1); for (const q of [N.sta, N.hiss, N.spit]) q.connect(N.mix);
  const sh = x.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) { const v = i / 128 - 1; cu[i] = Math.tanh(1.5 * v + 0.12) - Math.tanh(0.12); } sh.curve = cu; N.cone = bq('lowpass', 4600, 0.6); N.pwr = gn(0); chain(N.mix, bq('highpass', 165, 0.8), sh, bq('peaking', 1650, 0.8, 4.5), N.cone, N.pwr, AUDIO.master); return N;
}
function radioStop() { const N = AUDIO.radio; if (!N) return; for (const s of N.s) { try { s.stop(); s.disconnect(); } catch (e) { /* already gone */ } } N.pwr.disconnect(); AUDIO.radio = null; }
function radioReach() {   // how well the mast on the hill is heard here. The Fellowship comes in everywhere
  if (RADIO.band !== 1) return 1; const p = DRIVE.p, c = radioReach.c ??= CABIN.F?.P(0, 0, 0), w = c ? 1 - smooth(50, 330, Math.hypot(p.x - c.x, p.z - c.z)) : 0, far = smooth(330, 620, p.x), t = U.time.value; return clamp(1 - 0.86 * w - 0.5 * far - 0.1 * smooth(0.5, 1, STATE.rain) - (0.04 + 0.2 * Math.max(w, far)) * (0.5 + 0.5 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + p.x * 0.01)), 0.04, 1);
}
const LOUD_SET = 0.36;
function radioSound(dt) {   // from updateAudio, about fifteen times a second
  const D = DRIVE, R = RADIO, on = D.on && D.run >= 1 && R.band > 0; let N = AUDIO.radio; if (!on) { for (const s of R.st) if (s) stationOut(s); R.heard = 0; if (N) { glide(N.pwr.gain, 0, 0.05); if ((R.idle += dt) > 0.5) radioStop(); } return; }
  R.idle = 0; if (!N) { if (!AUDIO.buf.pink) return; N = AUDIO.radio = radioNodes(); } for (const s of R.st) if (s && s.n !== R.band) stationOut(s);
  const tape = R.band === 3, off = tape ? 0 : Math.abs(R.tune - BANDS[R.band][1]), there = tape ? R.tape < 0.02 : off < 0.12, st = stationOf(R.band), dead = R.band === 1 && st.off >= 0 && st.cur?.k === 'air'; if (there) stationStep(st, N, dt); else stationOut(st);
  R.jolt = Math.max(0, R.jolt - dt * 2.2); const sig = R.sig = tape ? 1 : radioReach() * (1 - R.fade), s = smooth(0.12, 0.72, sig) * (1 - 0.8 * R.jolt), crack = STATE.flash > 0.5 ? 0.5 : 0; R.heard = there && !dead ? s : 0;
  glide(N.sta.gain, there ? s : 0, 0.05); glide(N.top.frequency, lerp(1500, R.band === 2 ? 7200 : tape ? 4200 : 5200, sig), 0.1); glide(N.hiss.gain, tape ? (there ? 0.03 : 0) : there ? 0.012 * (R.band === 1 ? 1 : 0) + 0.3 * Math.pow(1 - sig, 1.5) + (dead ? 0.09 : 0) + crack * 0.4 : 0.3, 0.05); glide(N.spit.gain, tape ? 0 : there ? 0.5 * Math.pow(1 - sig, 1.2) * (0.5 + 0.5 * Math.sin(U.time.value * 2.3)) + crack + 0.4 * R.jolt : 0.25, 0.05);
  glide(N.cone.frequency, D.inside ? 5200 : 3300, 0.1); glide(N.pwr.gain, LOUD_SET * (D.inside ? 1 : 0.72) * (D.horn ? 0.8 : 1) * (1 - 0.86 * R.duck), 0.08);
}
function deckSound(goesIn) {   // a cassette pushed home, or thrown out again
  if (!audioOn()) return; const x = AUDIO.ctx, t = x.currentTime + 0.004, out = dsOut(0.5), puff = (at, f, q, a, len, type = 'bandpass') => { const z = tsNoise(x, len * 3), g = gn(0); g.gain.setValueAtTime(0.0001, t + at); g.gain.linearRampToValueAtTime(a, t + at + Math.min(0.02, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.001, t + at + len); chain(z, bq(type, f, q), g, out); z.start(t + at); };
  if (goesIn) { puff(0, 2600, 1.2, 0.12, 0.16); puff(0.17, 1500, 1.4, 0.5, 0.03); puff(0.18, 260, 1, 0.8, 0.07); puff(0.3, 900, 2, 0.35, 0.04); puff(0.34, 420, 4, 0.12, 0.5); } else { puff(0, 2100, 2, 0.4, 0.02); puff(0.05, 340, 1, 0.8, 0.06); puff(0.07, 1300, 1.2, 0.45, 0.05); puff(0.1, 2800, 1.4, 0.1, 0.12); }
}

// ---------------------------------------------------------------- his hand on it
function radioTo(b) {
  const R = RADIO, was = R.band; if (b === was) return; R.band = b; R.hand = 0.0001; R.deck = b === 3 || was === 3; if (was === 3) deckSound(false); if (b === 3) { R.back = was || 1; stationOf(3).cur = null; }
  $('tRadio')?.classList.toggle('lit', b > 0); if (DRIVE.on) { if (was !== 3) dsClick(0.045, 1700); showToast(BANDS[b][0]); }
}
function radioKey(dir = 1) { if (DRIVE.on && !DRIVE.act) radioTo((RADIO.band + dir + 4) % 4); }
function radioStep(dt) {   // every picture, from updateDeacon: hand, needle, cassette, and what the town gets to hear about
  const R = RADIO, D = DRIVE; if (R.hand > 0 && (R.hand += dt) > 1.32) R.hand = 0; const f = BANDS[R.band][1]; if (f && R.tune !== f) { const q = R.hand > 0 && R.hand < 0.4 ? 0 : dt * 19; R.tune = Math.abs(f - R.tune) <= q ? f : R.tune + Math.sign(f - R.tune) * q; } DASH.tune = R.tune + (f && R.tune === f ? 0 : 0.12 * Math.sin(U.time.value * 31));
  const out = R.band === 3 ? 0 : 1, push = R.hand === 0 || R.hand > 0.44; if (R.tape !== out && (push || out)) { const p = R.tape; R.tape = clamp(R.tape + (out ? 1 : -1) * dt * (out ? 9 : 3.6), 0, 1); if (!out && p === 1) deckSound(true); }
  if (D.on && !D.act) { const v = Math.abs(D.u); if (v > 4 && D.kind === 'concrete' && coreMask(D.p.x, D.p.z) > 0.6) { if ((R.walk += dt) > 2.2) { R.walk = 0; radioNews(['K_R_WALK'], 900); } } else R.walk = Math.max(0, R.walk - dt * 0.4); }
}
const radioHand = () => { const t = RADIO.hand; return t > 0 ? smooth(0, 0.42, t) * (1 - smooth(0.82, 1.3, t)) : 0; };
const _raF = new Float32Array(153);
function radioArm(J, S, w) {   // the right hand leaves the rim backwards, goes round it and lies palm down on the push buttons, or on the cassette
  const Q = _fP, q = DK.seat, deck = RADIO.deck, k = w, sh = deck ? 'coin' : 'tips'; fgTo(FOLK.K, 1, sh, sh, 1, w); const in3 = deck ? 0.03 * (1 - RADIO.tape) : 0, T = deck ? [0.005, 0.785 - in3 * 0.3, 0.245 + in3] : [0.037, 0.881, 0.295], C = [0.05, 0.99, 0.1], at = (i) => ((1 - k) * (1 - k) * (Q[30 + i] * S + q[i]) + 2 * k * (1 - k) * C[i] + k * k * T[i] - q[i]) / S;
  let mx = Q[27] - (Q[24] + Q[30]) / 2, my = Q[28] - (Q[25] + Q[31]) / 2, mz = Q[29] - (Q[26] + Q[32]) / 2; const l = Math.hypot(mx, my, mz) || 1; fIK(J, 8, at(0), at(1), at(2), lerp(mx / l, -0.45, k), lerp(my / l, -0.87, k), lerp(mz / l, -0.2, k));
  const f = deck ? [-0.12, -0.45, 0.885] : [-0.2, -0.15, 0.968], p = deck ? [0, -0.891, -0.453] : [0, -0.988, -0.153], z = [p[1] * -f[2] - p[2] * -f[1], p[2] * -f[0] - p[0] * -f[2], p[0] * -f[1] - p[1] * -f[0]]; for (let i = 0; i < 3; i++) { _raF[90 + i * 3] = p[i]; _raF[91 + i * 3] = -f[i]; _raF[92 + i * 3] = z[i]; } ioLay(10, _raF, smooth(0.1, 0.8, w));
}

// ---------------------------------------------------------------- subtitles
const SUBS = { line: null, i: -1, t: 0, radio: false };
function subSay(who, text, times, sec, wait = 0, radio = false) {   // times: [length, start of every sentence…] or nothing
  if (radio && TALK.id && SUBS.line) return; SUBS.talk = false;   // whoever stands in front of him comes first
  const q = text.split(/(?<=[.!?])(?<!Mrs?\.|Dr\.)\s+/).filter(Boolean), n = text.length, P = []; let c = 0; q.forEach((s, i) => { const t = times?.[i + 1] ?? c / n * sec, l = P.at(-1); c += s.length; if (l && l[1].length + s.length < 84 && t - l[2] < s.length * 0.03 + 0.28) l[1] += ' ' + s; else P.push([t, s, 0]); P.at(-1)[2] = t + s.length / 15.5; });
  SUBS.line = { who, P, end: sec + 0.5 }; SUBS.i = -1; SUBS.t = -wait; SUBS.radio = radio === true; SUBS.soft = radio === 'whisper';
}
function subOff() { SUBS.line = null; SUBS.radio = false; }
function subStep(dt) {   // from updateHUD
  const S = SUBS, L = S.line, el = S.el ??= $('subs'); let i = -1; if (L) { S.t += dt; if (S.t > L.end) subOff(); else if (SETTINGS.subs !== false && (!S.radio || RADIO.heard > 0.25)) while (i + 1 < L.P.length && L.P[i + 1][0] <= S.t + 0.04) i++; }
  const key = i < 0 ? null : L.P[i]; if (key === S.key) return; S.key = key; el.classList.toggle('on', !!key); if (key) { el.replaceChildren(); if (L.who) { const b = document.createElement('b'); b.textContent = L.who; el.append(b); } el.append(key[1]); el.classList.toggle('radio', S.radio); el.classList.toggle('soft', !!S.soft); }
}

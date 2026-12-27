// =====================================================================================
// TALKING — somebody says something, he answers, and now and then he has to choose what. The missions, the law and the strangers all go through here.
//   talk(steps, { at: { who: person or place or function }, end })   steps are played one after another:
//     'ID'  a line from LINES (08na_lines.js)     ['ID', 0.1]  the same, with another pause after it (below 0: he is cut off)     1.5  silence
//     { ask: [['what the button says', steps or function], …], sec, none }   he chooses; after sec seconds without an answer `none` counts (a number: that answer; a list: these steps). Without sec it waits
//     { till: () => bool, sec }   waits for something     () => { … }   does something; what it returns, if it is a list, is played next
//   talkStop() ends it at once. TALK.who is who is speaking right now. A line without a recording still shows its subtitle for as long as it takes to say.
// =====================================================================================
const TALK = { L: null, i: 0, t: 0, id: null, who: null, at: {}, ask: null, sel: 0, bufs: new Map(), node: null, pan: null, vol: null, far: 1, end: null };
const TALKERS = { wade: 'Wade', tapewade: 'Wade', eli: 'Deputy Haskett', tallman: 'Sheriff Tallman', june: 'June', rook: 'Rook', gus: 'Gus', lorraine: 'Lorraine', constance: 'Constance Ashgrove', caller: 'Caller', mollytape: '', mollyhush: '', mollyair: '', junesleepy: 'June', molly: 'Molly', dale: 'Dale Pruitt', arne: 'Arne', lois: 'Lois Finch', harold: 'Harold', lyle: 'Lyle', curtis: 'Curtis', lottie: 'Lottie', brenda: 'Brenda', celery: 'Man in the sweater', man: 'Man', oldtimer: 'Old man', lady: 'Woman', gran: 'Old woman' };
// ---------------------------------------------------------------- spoken or read (Menu, Sound, Spoken voices). Without them mouths, hands and subtitles go on just the same.
// What is left to hear is what one hears of people through a wall or a bad radio: MUTTER, breath shaped into syllables without a word in it
const speechOn = () => SETTINGS.voices !== false;
function speechSet() { TALK.bufs.clear(); RADIO.bufs.clear(); HEAR.bufs = {}; }
let _mutter = null;
function mutterBuf() {
  if (_mutter) return _mutter; const R = 16000, sec = 9, n = R * sec, b = AUDIO.ctx.createBuffer(1, n, R), o = b.getChannelData(0), F = [[320, 1900], [560, 1450], [700, 1150], [430, 2050], [390, 900], [620, 1700]]; let t = 0, end = 0, A = F[0], B = F[1], amp = 0, len = 1, at = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, left = 7;
  for (let i = 0; i < n; i++) { if (i >= end) { at = i; A = B; B = F[Math.floor(Math.random() * F.length)]; if (--left < 0) { amp = 0; len = R * (0.35 + Math.random() * 0.6); left = 5 + Math.floor(Math.random() * 9); } else { amp = 0.55 + 0.45 * Math.random(); len = R * (0.11 + Math.random() * 0.13); } end = i + len; }
    const k = (i - at) / len, e = amp * Math.sin(Math.PI * Math.min(1, k)) ** 0.7, w = Math.random() * 2 - 1, f1 = A[0] + (B[0] - A[0]) * k, f2 = A[1] + (B[1] - A[1]) * k, r1 = 0.965, r2 = 0.95, a = 2 * r1 * Math.cos(6.2832 * f1 / R) * y1 - r1 * r1 * y2 + w * 0.05, c = 2 * r2 * Math.cos(6.2832 * f2 / R) * z1 - r2 * r2 * z2 + w * 0.05; y2 = y1; y1 = a; z2 = z1; z1 = c; o[i] = (a + c * 0.8) * e * 0.55; }
  return _mutter = b;
}
function mutter(to, at, sec, v, rate = 1) { const ctx = AUDIO.ctx, s = ctx.createBufferSource(), g = gn(0); s.buffer = mutterBuf(); s.loop = true; s.playbackRate.value = rate; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.12); g.gain.setValueAtTime(v, at + Math.max(0.15, sec - 0.2)); g.gain.linearRampToValueAtTime(0, at + sec); chain(s, g, to); s.start(at, Math.random() * 8); s.stop(at + sec + 0.05); return s; }
const talkLen = (id) => speechOn() ? RADIO_TIMES[id]?.[0] ?? Math.max(1.1, (LINES[id]?.[1].length ?? 20) / 14.5) : Math.max(1.25, RADIO_TIMES[id]?.[0] ?? Math.max(1.1, (LINES[id]?.[1].length ?? 20) / 14.5));   // a word has to stand long enough to be read
function talk(steps, o = {}) { if (TALK.L) talkStop(); const T = TALK; T.L = steps.slice(); T.i = -1; T.t = o.wait || 0; T.at = o.at || {}; T.end = o.end || null; T.face = null; for (const s of steps) { const id = Array.isArray(s) ? s[0] : s; if (typeof id === 'string') { lineReady(id); break; } } return true; }
function talkStop(over = false) {   // over: it came to its end by itself
  const T = TALK, f = T.end; if (!T.L) return; T.L = null; T.id = T.who = T.body = T.cast = null; T.end = null; askShut(); if (T.node) { try { T.vol?.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, 0.03); T.node.stop(AUDIO.ctx.currentTime + 0.15); } catch (e) { /* it is over already */ } T.node = null; } if (!over && SUBS.talk) subOff(); f?.(over);
}
function lineReady(id, then) {   // unpacks a recording a moment before it is needed
  const T = TALK; if (T.bufs.has(id) || !AUDIO.ctx) return then?.(T.bufs.get(id) || null); const raw = speechOn() && packBytes('voice/' + id); if (!raw) { T.bufs.set(id, null); return then?.(null); }
  AUDIO.ctx.decodeAudioData(raw.slice().buffer).then((b) => { T.bufs.set(id, b); if (T.bufs.size > 24) T.bufs.delete(T.bufs.keys().next().value); then?.(b); }, () => { T.bufs.set(id, null); then?.(null); });
}
const talkBody = (who) => { if (who === 'wade' && !(STORY.scene && TALK.at.wade)) return DRIVE.on && DRIVE.man || HERO.body; const a = TALK.at[who], q = typeof a === 'function' ? a() : a; return q && q.pos && FOLK.kinds[q.kind] ? q : null; };   // whose mouth moves
const talkPlace = (who) => { const a = TALK.at[who]; if (!a) return null; const q = typeof a === 'function' ? a() : a; return q ? q.pos || q : null; };
function talkRoom() {   // walls round a voice: a third of a second of a small wooden room. Where the send for it goes
  const x = AUDIO.ctx; if (TALK.room?.context === x) return TALK.room; const n = Math.floor(x.sampleRate * 0.34), b = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const o = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / x.sampleRate; l += (Math.random() * 2 - 1 - l) * (0.6 - 1.2 * Math.min(t, 0.34)); o[i] = l * Math.exp(-t * 15) * smooth(0.002, 0.011, t); } for (const [t, a] of [[0.0053, 0.8], [0.0091, -0.6], [0.0137, 0.5], [0.0212, -0.35]]) o[Math.floor((t + c * 0.0011) * x.sampleRate)] += a; }
  const s = gn(1), cv = x.createConvolver(); cv.buffer = b; chain(s, cv, AUDIO.voice || AUDIO.master); return (TALK.room = s);
}
function lineSay(id) {   // one line: its subtitle, its voice from where the speaker stands; returns how long it takes
  const T = TALK, W = LINES[id]; if (!W) { console.warn('no line ' + id); return 0.1; } T.spy?.push(id); if (who_(W) && T.at[W[0]]) T.face = W[0]; const len = talkLen(id), who = W[0], q = who !== 'wade' && !STORY.scene && talkBody(who) !== HERO.body && !DRIVE.on && HERO.speed < 0.3 && !HERO.goal && !HOLD.a ? talkPlace(who) : null; if (q && Math.abs(wrapA(Math.atan2(q.x - HERO.p.x, q.z - HERO.p.z) - HERO.yaw)) > 0.5) HERO.toward = Math.atan2(q.x - HERO.p.x, q.z - HERO.p.z);   // he turns to whoever speaks to him
  T.id = id; T.who = who; T.node = null; T.body = talkBody(who); T.run = 0; T.t0 = null; mouthLine(id, null); if (T.body && who !== 'wade') (T.cast || (T.cast = new Set())).add(T.body); subSay(T.names?.[who] ?? TALKERS[who] ?? '', W[1], RADIO_TIMES[id], len); SUBS.talk = true;
  if (audioOn()) lineReady(id, (b) => { if (!b || T.id !== id || !audioOn()) return; const ctx = AUDIO.ctx, s = ctx.createBufferSource(), v = gn(0), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gn(1); s.buffer = b; chain(s, v, p, AUDIO.voice || AUDIO.master); if (AUDIO.send && talkPlace(who) && !STATE.indoor) { const w = gn(0.12); v.connect(w); w.connect(AUDIO.send); } if ((STATE.indoor || DRIVE.on) && !['phone', 'air', 'machine'].includes(W[3])) { const w = gn(STATE.indoor ? 0.2 : 0.08); v.connect(w); w.connect(talkRoom()); } T.node = s; T.vol = v; T.pan = p.pan || null; talkHear(true); s.start(); T.t0 = ctx.currentTime + (ctx.outputLatency || 0) * 0.8; mouthLine(id, b); s.onended = () => { if (T.node === s) T.node = null; }; });
  return len;
}
function talkHear(now) {   // louder up close, and from the right side
  const T = TALK; if (!T.node || !T.vol) return; const q = talkPlace(T.who), W = LINES[T.id], loud = W?.[3] === 'horn' ? 26 : 7; let k = 1, s = 0; if (q) { const dx = q.x - ME.x, dz = q.z - ME.z, d = Math.hypot(dx, dz); k = 1 / (1 + Math.max(0, d - 2) / loud); s = d < 0.6 ? 0 : clamp((dx * Math.cos(CAM.yaw) - dz * Math.sin(CAM.yaw)) / d, -1, 1) * 0.6 * smooth(0.6, 3, d); }
  const t = AUDIO.ctx.currentTime; if (now) { T.vol.gain.value = k; if (T.pan) T.pan.value = s; } else { T.vol.gain.setTargetAtTime(k, t, 0.06); T.pan?.setTargetAtTime(s, t, 0.06); }
}
const who_ = (W) => W[0] !== 'wade';
function talkFrame(dt) {   // whoever speaks to him stands beside his shoulder in the picture, not behind his head. Whoever moves the camera themselves has it
  const H = HERO, q = TALK.face && !DRIVE.on && !H.aimOn && H.speed < 0.5 && H.quiet > 0.8 ? talkPlace(TALK.face) : null; if (!q) return; const dx = H.p.x - q.x, dz = H.p.z - q.z, d = Math.hypot(dx, dz); if (d > 9 || d < 0.6) return;
  const now = wrapA(CAM.yaw - Math.atan2(dx, dz)), eyes = H.view === 2, lo = eyes ? -0.2 : clamp(0.66 / d, 0.13, 0.36), hi = eyes ? 0.2 : Math.max(lo + 0.05, camera.aspect < 1 ? 0.3 : 0.55), go = now < lo ? lo - now : now > hi ? hi - now : 0; CAM.yaw = wrapA(CAM.yaw + clamp(go * 2.2, -1.5, 1.5) * dt * smooth(0.8, 1.6, H.quiet)); if (CAM.pitch < -0.22) CAM.pitch += (-0.22 - CAM.pitch) * dt;
}
function talkStep(dt) {   // from step: it stands still while the menu is open
  const T = TALK; if (!T.L) return; T.run += dt; talkHear(false); talkFrame(dt); if (T.ask) return askStep(dt); if (T.till) { if ((T.till.sec = (T.till.sec ?? 1e9) - dt) > 0 && !T.till.till()) return; T.till = null; T.t = 0; } if ((T.t -= dt) > 0) return; T.id = T.who = null;
  for (let n = 0; n < 20 && T.L && T.t <= 0 && !T.ask && !T.till; n++) { if (++T.i >= T.L.length) return talkStop(true); const s = T.L[T.i];
    if (typeof s === 'number') T.t = s; else if (typeof s === 'function') { const L = T.L, q = s(); if (T.L !== L) return; if (Array.isArray(q)) T.L.splice(T.i + 1, 0, ...q); } else if (s.ask) askOpen(s); else if (s.till) T.till = Object.assign({}, s); else { const id = Array.isArray(s) ? s[0] : s; T.t = Math.max(0.05, lineSay(id) + (Array.isArray(s) ? s[1] : 0.3)); const x = T.L[T.i + 1], nx = Array.isArray(x) ? x[0] : x; if (typeof nx === 'string') lineReady(nx); } }
}
// ---------------------------------------------------------------- what to say: the answers stand one above the other; 1, 2, 3 or a finger, X, Y, B on a gamepad
const ASKPAD = ['X', 'Y', 'B'];
function askOpen(s) {
  const T = TALK, el = $('ask'), L = s.ask.filter((q) => !q[2] || q[2]()); T.ask = { L, sec: s.sec ?? 0, none: s.none ?? 0, t: 0 }; el.replaceChildren(); L.forEach((q, i) => { const b = document.createElement('button'), k = document.createElement('b'), w = document.createElement('span'); k.textContent = PAD.on ? ASKPAD[i] : i + 1; w.textContent = typeof q[0] === 'function' ? q[0]() : q[0]; b.append(k, w); const go = (e) => { e.preventDefault(); e.stopPropagation(); askPick(i); }; b.addEventListener('touchstart', go, { passive: false }); b.addEventListener('click', go); el.append(b); });
  el.style.setProperty('--sec', `${s.sec || 0}s`); el.classList.toggle('timed', !!s.sec); el.classList.add('on'); document.body.classList.add('asking');
}
function askShut() { const T = TALK; if (!T.ask) return; T.ask = null; $('ask').classList.remove('on'); document.body.classList.remove('asking'); }
function askStep(dt) { const T = TALK, A = T.ask; A.t += dt; if (!A.sec || A.t < A.sec) return; if (Array.isArray(A.none)) { askShut(); T.t = 0.05; T.L.splice(T.i + 1, 0, ...A.none); } else askPick(A.none); }
function askPick(i) { const T = TALK, q = T.ask?.L[i]; if (!q || T.ask.t < 0.15 && T.ask.sec) return false; askShut(); T.t = 0.05; const L = T.L, go = q[1], r = typeof go === 'function' ? go() : go; if (T.L === L && Array.isArray(r)) L.splice(T.i + 1, 0, ...r); return true; }
function askKeys(e) { if (!TALK.ask || e.repeat) return false; const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (!m) return false; return askPick(+m[1] - 1); }
const askPad = (hit) => { if (!TALK.ask) return false; for (const [b, i] of [[2, 0], [3, 1], [1, 2]]) if (hit(b) && askPick(i)) return true; return false; };

// ---------------------------------------------------------------- holding the button down: an ACTION with `hold: seconds` runs when the ring is full. `during(k, dt)` is called while it fills; walking off or letting go stops it (`stop`)
const HOLD = { a: null, t: 0, by: '', k: 0 };
function holdStart(a, by = 'key') { if (HANDY.kind) return false; if (GUN.id || GUN.want) { gunAway(() => { if (USE.a === a && holdDown(by)) holdStart(a, by); }); return true; } if (a.work && HERO.view === 2 && CAM.mode === 'walk') { WORK.eyes = true; viewTo(0); } if (a.stand) walkTo({ max: 3, ...a.stand }); HOLD.a = a; HOLD.t = 0; HOLD.by = by; HOLD.p = [ME.x, ME.z]; a.start?.(); $('use').classList.add('held'); return true; }
const holdDown = (by) => (by === 'key' ? CAM.keys.KeyE : by === 'pad' ? PAD.was[2] : by === 'touch' ? HOLD.finger : true);
function holdEnd(done = false) { const H = HOLD, a = H.a; if (!a) return; if (a.stand) HERO.goal = null; H.a = null; $('use').classList.remove('held'); $('use').style.setProperty('--k', 0); if (done) a.run(); else a.stop?.(); }
function holdStep(dt) {
  const H = HOLD, a = H.a; workStep(dt); if (!a) return; if (HERO.goal) H.p = [ME.x, ME.z]; if (!holdDown(H.by) || HERO.locked || MENU.on || (USE.a !== a && !TEST_MODE && H.by !== 'auto') || Math.hypot(ME.x - H.p[0], ME.z - H.p[1]) > 0.5) return holdEnd();
  if (HERO.goal) return; const sec = typeof a.hold === 'function' ? a.hold() : a.hold; H.t += dt; H.k = a.prog ? a.prog() : Math.min(1, H.t / sec); $('use').style.setProperty('--k', H.k.toFixed(3)); a.during?.(H.k, dt); if (a.prog ? H.k >= 1 || H.t > 14 : H.t >= sec) holdEnd(true);
}

// =====================================================================================
// AUDIO — recorded rain, wind, thunder, water, gutters, birds, crickets, the diner's murmur and a crow (assets/snd, credits in assets/CREDITS.md),
// mixed by weather, hour and place; footsteps, passing cars, dogs, owl, gulls, bells and neon are made here. Without the pack (?pack=0) everything is synthesised.
//
//   outdoor sounds -> out -> wall (a low-pass that closes when you are inside) -> master -> limiter
//   far sounds also -> send -> echo of the town and the hills -> out
//   sounds in the room with you -> master
// =====================================================================================
const AUDIO = { ctx: null, master: null, out: null, send: null, wall: null, started: false, bounce: false, L: {}, buf: {}, acc: 0, hush: 0, nextHush: 90 };
const LOUD = 0.5;   // the master volume, times what the menu says
const volOf = (k) => SETTINGS[k] * SETTINGS[k], loudNow = () => (SETTINGS.sound === false ? 0 : LOUD * volOf('vAll'));
function volSet() {   // the sliders: everything, the town (AUDIO.fx), songs and voices. Whatever speaks goes to AUDIO.voice, whatever plays to AUDIO.music, the rest to AUDIO.fx or AUDIO.out
  const A = AUDIO; if (!A.master) return; glide(A.master.gain, loudNow(), 0.05); glide(A.fx.gain, volOf('vWorld'), 0.05); glide(A.music.gain, volOf('vMusic'), 0.05); glide(A.voice.gain, volOf('vVoice'), 0.05); if (A.radio) { glide(A.radio.song.gain, volOf('vMusic'), 0.05); glide(A.radio.say.gain, volOf('vVoice'), 0.05); }
}
const audioOn = () => !!AUDIO.ctx && (AUDIO.ctx.state === 'running' || AUDIO.bounce);
function noiseBuffer(ctx, seconds = 4, color = 'pink') {
  const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (color === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } } }
  return foldLoop(ctx, buf, 0.4, 0);
}
function foldLoop(ctx, b, x = 1.2, trim = 0.05) {   // lays the last x seconds over the first x, so the loop has no seam; trim: the silence MP3 leaves at both ends
  const sr = b.sampleRate, t = Math.floor(trim * sr), n = Math.floor(x * sr), L = b.length - 2 * t, o = ctx.createBuffer(b.numberOfChannels, L - n, sr);
  for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); d.set(s.subarray(t, t + L - n)); for (let i = 0; i < n; i++) { const w = i / n; d[i] = s[t + i] * Math.sqrt(w) + s[t + L - n + i] * Math.sqrt(1 - w); } }
  return o;
}
async function recording(name, fold = 0) {   // a packed recording as an AudioBuffer, or null
  const ctx = AUDIO.ctx, b = AUDIO.raw?.[name] || packBytes('snd/' + name); if (!b) return null; if (AUDIO.bounce || TEST_MODE) (AUDIO.raw ??= {})[name] = b.slice();
  try { const a = await ctx.decodeAudioData(b.buffer.byteLength === b.byteLength ? b.buffer : b.slice().buffer); return fold ? foldLoop(ctx, a, fold) : a; } catch (e) { console.warn('sound ' + name + ' could not be decoded'); return null; }
}
const bq = (type, f, q = 0.7, gain = 0) => { const n = AUDIO.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; };
const gn = (v = 0) => { const g = AUDIO.ctx.createGain(); g.gain.value = v; return g; };
function chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
function layer(key, buf, { rate = 1, at = 0, fx = [], pan = false, to = AUDIO.out, k = 1 } = {}) {   // one endless sound with a volume, a place in the stereo field and its filters
  if (!buf) return null; const ctx = AUDIO.ctx, s = ctx.createBufferSource(), g = gn(0); s.buffer = buf; s.loop = true; s.playbackRate.value = rate;
  const p = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null; chain(s, ...fx, g, ...(p ? [p] : []), to); s.start(0, at % buf.duration); return AUDIO.L[key] = { s, g, p, fx, k, v: 0 };
}
const HUSHED = { rain: 0, roof: 0, gutter: 0 };   // in a scene that falls silent only the rain goes on (STORY.hush)
const vol = (key, v, tc = 0.5) => { const l = AUDIO.L[key]; if (STORY.hush > 0 && !(key in HUSHED)) { v *= 1 - STORY.hush; tc = Math.min(tc, 0.05); } if (l && Math.abs(l.v - v) > 1e-4) { l.v = v; l.g.gain.setTargetAtTime(v * l.k, AUDIO.ctx.currentTime, tc); } };
const glide = (param, v, tc = 0.4) => param.setTargetAtTime(v, AUDIO.ctx.currentTime, tc);

function startAudio(given = null) {
  if (AUDIO.started || (TEST_MODE && !AUDIO.forceTest)) return; AUDIO.started = true;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC && !given) return;
  const ctx = given || new AC(); AUDIO.ctx = ctx; AUDIO.L = {}; AUDIO.buf = {}; AUDIO.cars = null; AUDIO.deacon = null; AUDIO.radio = null;
  AUDIO.open = Math.min(20000, ctx.sampleRate * 0.499); AUDIO.master = gn(loudNow()); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 10; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.25; AUDIO.lim = lim; chain(AUDIO.master, lim, ctx.destination);
  AUDIO.wall = bq('lowpass', AUDIO.open, 0.5); AUDIO.out = gn(1); AUDIO.sight = bq('lowpass', AUDIO.open, 0.7); AUDIO.fx = gn(volOf('vWorld')); AUDIO.music = gn(volOf('vMusic')); AUDIO.voice = gn(volOf('vVoice')); for (const q of [AUDIO.fx, AUDIO.music, AUDIO.voice]) q.connect(AUDIO.master); chain(AUDIO.out, AUDIO.wall, AUDIO.sight, AUDIO.fx);
  { // the echo: hills and house fronts, dark and long
    const sr = ctx.sampleRate, T = SETTINGS.preset === 'low' ? 1.4 : 2.6, n = Math.floor(sr * T), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = 0.32 * Math.exp(-t * 2.6) + 0.02; lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * Math.exp(-t * 5.2) * (i < sr * 0.035 ? 0 : 1); } for (const [q, a] of [[0.047 + c * 0.009, 0.5], [0.093 + c * 0.013, 0.36], [0.171 - c * 0.011, 0.26], [0.29 + c * 0.02, 0.16]]) for (let i = 0; i < 90; i++) d[Math.floor(q * sr) + i] += a * (Math.random() * 2 - 1) * (1 - i / 90) * 0.5; }
    const cv = ctx.createConvolver(); cv.buffer = b; AUDIO.send = gn(0.9); chain(AUDIO.send, cv, AUDIO.out); }
  if (!given) { // phones stop the sound when a call comes in or the page goes to the back; any touch or the return brings it back
    const wake = () => { if (ctx.state !== 'running' && !document.hidden) ctx.resume?.().catch(() => {}); }; addEventListener('pointerdown', wake); addEventListener('touchend', wake); addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend?.().catch(() => {}); else wake(); }); wake(); }
  AUDIO.thunder = thunder; AUDIO.ready = loadSounds();
}
async function loadSounds() {   // the most important first, so a slow phone hears the rain at once
  const pink = AUDIO.buf.pink = noiseBuffer(AUDIO.ctx, 5, 'pink'), brown = AUDIO.buf.brown = noiseBuffer(AUDIO.ctx, 6, 'brown');
  const rain = await recording('rain', 1.4) || pink, kr = rain === pink ? 0.6 : 1;
  layer('rain', rain, { fx: [bq('highpass', 90, 0.5), bq('highshelf', 5200, 0.7, 0)], k: kr });
  layer('roof', rain, { rate: 0.8, at: 9, fx: [bq('lowpass', 520, 0.6), bq('peaking', 190, 0.9, 5)], to: AUDIO.fx, k: kr });
  const wind = await recording('wind', 1.5) || brown;
  layer('wind', wind, { fx: [bq('highpass', 84, 0.6), bq('lowpass', 1200, 0.5)] }); layer('gust', wind, { rate: 1.23, at: 6, fx: [bq('bandpass', 420, 0.7)] });
  layer('trees', pink, { at: 2, fx: [bq('bandpass', 1500, 0.45), bq('lowpass', 5200, 0.5)] });
  AUDIO.buf.thunder = await recording('thunder');
  const surf = await recording('surf', 1.5);
  layer('surf', surf || pink, { k: surf ? 1 : 0.3, fx: [bq('lowpass', 7000, 0.5)], pan: true });
  layer('gutter', await recording('gutter', 0.8), { fx: [bq('peaking', 900, 1, 3)] });
  AUDIO.buf.crow = await recording('crow');
  layer('diner', await recording('diner', 1.2), { fx: [bq('lowpass', 7000, 0.5)], pan: true, to: AUDIO.fx });
  layer('birds', await recording('birds', 1.2)); layer('crickets', await recording('crickets', 0.6), { rate: 0.87 });
  layer('unease', await recording('unease', 2.6), { rate: 0.75 });
  layer('tone', brown, { rate: 0.7, fx: [bq('lowpass', 210, 0.7)], to: AUDIO.fx });   // the air in a closed room
  buildCarSounds();
}

// ---------------------------------------------------------------- the mix, about fifteen times a second
function updateAudio(dt) {
  if (!audioOn()) return; footsteps(dt); if ((AUDIO.acc += dt) < 0.066) return; sightHum(); const ddt = AUDIO.acc; AUDIO.acc = 0;
  const r = STATE.rain, h = STATE.hour % 24, c = camera.position, I = MILL.inside, shed = !!I && c.x > I.x0 && c.x < I.x1 && c.z > I.z0 && c.z < I.z1 && c.y < I.y + 11, room = !!STATE.indoor, D = DINER, diner = room && !!D.inside && c.x > D.inside.x0 && c.x < D.inside.x1 && c.z > D.inside.z0 && c.z < D.inside.z1;
  const t = U.time.value, core = coreMask(c.x, c.z), wild = 1 - core, right = _aR.set(1, 0, 0).applyQuaternion(camera.quaternion), night = LOOK.night ?? 0;
  const door = diner && D.doorAng < -0.25 ? clamp(1 - c.distanceTo(D.doorPos) / 5, 0, 1) : 0;
  const seat = DRIVE.inside || STORY.cab > 0; glide(AUDIO.wall.frequency, room ? lerp(560, 5200, door) : shed ? 7000 : seat ? 1500 : AUDIO.open, 0.18); glide(AUDIO.out.gain, room ? lerp(0.5, 0.85, door) : shed ? 0.7 : seat ? 0.6 : 1 - 0.8 * EDGE.k, 0.18);
  const dead = smooth(2.96, 3.02, h) * (1 - smooth(3.9, 4.05, h));   // three in the morning: the town's own sounds drop out, and what is left is the hum
  // rain: a drizzle is thin and high, a downpour has a body; under a roof you hear it drum overhead
  const w = Math.pow(r, 0.62); vol('rain', w * 0.62 * lerp(1, 0.5, dead), 1); { const L = AUDIO.L.rain; if (L) { glide(L.fx[0].frequency, lerp(1100, 70, Math.min(1, r * 1.5))); glide(L.fx[1].gain, lerp(-1, 3, r)); } }
  vol('roof', w * (shed ? 0.95 : diner ? 0.3 : room ? 0.6 : seat ? 0.66 : DRIVE.on ? 0.2 : 0.1)); if (AUDIO.L.roof) glide(AUDIO.L.roof.fx[0].frequency, shed ? 2600 : seat ? 1500 : 520);   // on the Deacon's roof it drums
  if ((AUDIO.eaveT = (AUDIO.eaveT || 0) - ddt) < 0) { AUDIO.eaveT = 0.4; let d = Math.max(0, Math.abs(Math.abs(c.x) - 9.5) - 1.5) + (core < 1 ? 40 : 0); for (const q of HOUSES) { const e = Math.hypot(q.x - c.x, q.z - c.z) - 7; if (e < d) d = e; } AUDIO.eave = clamp(1 - d / 13, 0, 1); }
  vol('gutter', (r > 0.04 ? 0.05 + 0.2 * w : STATE.wet > 0.5 ? 0.03 : 0) * AUDIO.eave * (shed ? 0.4 : 1), 0.8);
  // wind in long breaths; the firs answer a moment later
  const gust = 0.5 + 0.5 * Math.sin(t * 0.23) * Math.sin(t * 0.071 + 1), late = 0.5 + 0.5 * Math.sin(t * 0.23 - 0.35) * Math.sin(t * 0.071 + 0.9), up = clamp((c.y - 6) / 30, 0, 1), calm = (AUDIO.hush > 0 ? 0.35 : 1) * lerp(1, 0.22, dead);
  vol('wind', (0.1 + r * 0.16 + up * 0.2) * (0.6 + gust * 0.6) * calm, 0.9); vol('gust', Math.pow(gust, 2.2) * (0.08 + r * 0.22 + up * 0.25) * calm, 0.9);
  vol('trees', wild * (0.012 + Math.pow(late, 2) * (0.06 + r * 0.1)) * calm, 1.1);
  // the Sound: it lies to the east, and you hear it before you see it
  const dW = Math.max(0, shoreX(c.z) - c.x), hi = Math.max(0, c.y - WORLD.waterLevel - 4); vol('surf', lerp(1, 0.3, dead) * 0.62 * Math.exp(-dW / 62) / (1 + hi * 0.03) * (1 + r * 0.35), 0.8); if (AUDIO.L.surf?.p) glide(AUDIO.L.surf.p.pan, clamp(right.x * Math.min(1, dW / 25), -0.8, 0.8), 0.15);
  // what lives in the trees
  const dry = clamp(1 - r * 3.2, 0, 1), sun = smooth(6.4, 7.8, h) * (1 - smooth(16.6, 18.2, h)); vol('birds', sun * dry * (0.12 + wild * 0.3), 1.5);
  const dark = Math.max(smooth(18.4, 19.8, h), 1 - smooth(4.2, 5.6, h));
  if (dark > 0.5 && wild > 0.6 && dry > 0.5 && !room) { if (AUDIO.hush > 0) AUDIO.hush -= ddt; else if ((AUDIO.nextHush -= ddt) < 0) { AUDIO.hush = 9 + Math.random() * 14; AUDIO.nextHush = 100 + Math.random() * 180; } } else AUDIO.hush = 0;   // now and then everything out there stops at once
  vol('crickets', AUDIO.hush > 0 ? 0 : dark * dry * wild * 0.13 * (1 - dead), AUDIO.hush > 0 ? 0.03 : 2.5);
  vol('unease', EDGE.k > 0.1 ? 0.3 * EDGE.k : 0.16 * NERVE.low * (DRIVE.on ? 0.3 : 1) + 0.1 * NERVE.eerie + night * (room || shed ? 0 : 1) * (AUDIO.hush > 0 ? 0.24 : (wild * 0.05 + dead * 0.14 + STATE.fogExtra * 0.05) * (0.6 + 0.4 * Math.sin(t * 0.11))), AUDIO.hush > 0 ? 3 : 4);
  // the diner: talk, plates and coffee inside, a murmur through the glass outside
  if (AUDIO.L.diner && D.doorPos) { const d = c.distanceTo(D.doorPos), open = D.open ? 1 : 0, L = AUDIO.L.diner; vol('diner', open * (diner ? 0.34 : room ? 0 : 0.09 * clamp(1 - d / 16, 0, 1) * (D.doorAng < -0.25 ? 2 : 1)), 0.35); glide(L.fx[0].frequency, diner ? 7000 : D.doorAng < -0.25 ? 2600 : 620, 0.2); if (L.p) glide(L.p.pan, diner ? 0 : clamp(tsPan(D.doorPos) * 0.8, -0.8, 0.8), 0.15); }
  vol('tone', room ? 0.12 : shed ? 0.2 : 0);
  carSounds(ddt); deaconSound(ddt); radioSound(ddt); scoreSound(ddt); jukeSound(ddt);
}
const _aR = new THREE.Vector3(), _aV = new THREE.Vector3();

// ---------------------------------------------------------------- thunder: the delay after the flash is the distance
function thunder(delay = 2) {
  if (!audioOn()) return; const ctx = AUDIO.ctx, near = clamp(1 - (delay - 0.6) / 4.6, 0, 1), rec = AUDIO.buf.thunder;
  const roll = (at, rate, amp, cut, off, pan) => { const s = ctx.createBufferSource(), t = ctx.currentTime + at; s.buffer = rec || AUDIO.buf.brown; s.playbackRate.value = rate; const f = bq('lowpass', cut, 0.5), g = gn(0), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gn(1); if (p.pan) p.pan.value = pan; const len = rec ? (rec.duration - off) / rate : 6.5;
    f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(140, cut * 0.22), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + (rec ? 0.05 + (1 - near) * 0.9 : 0.15)); g.gain.linearRampToValueAtTime(amp * lerp(0.9, 0.42, near), t + len * 0.3); g.gain.linearRampToValueAtTime(amp * lerp(0.7, 0.3, near), t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0008, t + len); chain(s, f, g, p, AUDIO.out); const e = gn(0.25); g.connect(e); e.connect(AUDIO.send); s.start(t, off); s.stop(t + len); };
  const side = Math.random() * 1.2 - 0.6; roll(delay, 0.72 + near * 0.3, 0.14 + near * near * 1.15, 600 + near * near * 11000, near > 0.6 ? 1.6 : 0, side); roll(delay + 1.8 + Math.random() * 1.6, 0.56, 0.16 + near * 0.4, 420, 0.4, -side * 0.6);
  if (near > 0.72) { const n = tsNoise(ctx, 0.4), f = bq('highpass', 900), g = gn(0), t = ctx.currentTime + delay; for (let k = 0; k < 7; k++) { const q = t + 0.02 + k * (0.018 + Math.random() * 0.03); g.gain.setValueAtTime(0.5 * near * (1 - k / 8), q); g.gain.exponentialRampToValueAtTime(0.02, q + 0.016); } g.gain.linearRampToValueAtTime(0, t + 0.4); chain(n, f, g, AUDIO.out); g.connect(AUDIO.send); n.start(t); }
}

// ---------------------------------------------------------------- footsteps: baked once per surface, a heel and a sole
const STEPS = {};
function bakeStep(kind) {
  const ctx = AUDIO.ctx, sr = ctx.sampleRate, n = Math.floor(sr * 0.42), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), R = Math.random, j = () => 0.85 + R() * 0.3;
  const burst = (t0, len, amp, lo, hi) => { let l1 = 0, l2 = 0, h = 0; const kl = 1 - Math.exp(-6.283 * hi / sr), kh = 1 - Math.exp(-6.283 * lo / sr), i0 = Math.floor(t0 * sr), m = Math.min(n - i0, Math.floor(len * 6 * sr)); amp *= j(); for (let i = 0; i < m; i++) { const t = i / sr; l1 += (R() * 2 - 1 - l1) * kl; l2 += (l1 - l2) * kl; h += (l2 - h) * kh; d[i0 + i] += (l2 - h) * amp * Math.min(1, t / 0.0012) * Math.exp(-t / len); } };
  const thump = (t0, f, len, amp, bend = 0.55) => { const i0 = Math.floor(t0 * sr), m = Math.min(n - i0, Math.floor(len * 6 * sr)); let ph = 0; f *= 0.94 + R() * 0.12; amp *= j(); for (let i = 0; i < m; i++) { const t = i / sr; ph += 6.283 * f * (bend + (1 - bend) * Math.exp(-t / (len * 0.6))) / sr; d[i0 + i] += Math.sin(ph) * amp * Math.min(1, t / 0.002) * Math.exp(-t / len); } };
  const grains = (k, span, amp, lo, hi) => { for (let i = 0; i < k; i++) { const u = R(); burst(u * u * span, 0.002 + R() * 0.006, amp * (0.25 + R() * 0.75), lo * (0.7 + R() * 0.7), hi * (0.6 + R() * 0.6)); } }, toe = 0.085 + R() * 0.035;
  if (kind === 'concrete') { thump(0, 108, 0.022, 0.34); burst(0, 0.011, 1.0, 420, 4200); burst(toe, 0.024, 0.34, 800, 5200); grains(4, 0.15, 0.2, 2400, 9000); }
  else if (kind === 'asphalt') { thump(0, 96, 0.026, 0.36); burst(0, 0.014, 0.8, 340, 3000); burst(toe, 0.03, 0.3, 700, 4600); grains(9, 0.2, 0.3, 2000, 8500); }
  else if (kind === 'wood') { thump(0, 128, 0.055, 0.6); thump(0.002, 224, 0.03, 0.34); thump(0.001, 391, 0.016, 0.16); burst(0, 0.017, 0.6, 240, 2400); thump(toe, 150, 0.035, 0.24); burst(toe, 0.026, 0.24, 420, 3000); }
  else if (kind === 'floor') { thump(0, 116, 0.02, 0.26); burst(0, 0.008, 0.9, 620, 5200); burst(toe, 0.016, 0.24, 1100, 6500); }
  else if (kind === 'carpet') { thump(0, 82, 0.034, 0.42); burst(0, 0.04, 0.5, 130, 900); burst(toe, 0.055, 0.26, 240, 1500); }
  else if (kind === 'gravel') { thump(0, 86, 0.026, 0.3); burst(0, 0.05, 0.4, 420, 3600); grains(34, 0.24, 1.0, 900, 7000); }
  else if (kind === 'sand') { thump(0, 66, 0.035, 0.4); burst(0, 0.075, 0.6, 220, 2500); burst(toe, 0.085, 0.42, 620, 4300); }
  else if (kind === 'leaves') { thump(0, 70, 0.034, 0.36); burst(0, 0.07, 0.34, 480, 4200); grains(26, 0.3, 0.62, 1700, 8500); }
  else if (kind === 'wet') { burst(0, 0.034, 0.7, 1500, 8800); burst(toe, 0.05, 0.6, 2100, 9800); for (let k = 0; k < 4; k++) thump(0.03 + R() * 0.2, 850 + R() * 1200, 0.006, 0.09, 1.5); }
  else { thump(0, 76, 0.034, 0.38); burst(0, 0.055, 0.55, 260, 3000); burst(toe, 0.075, 0.46, 800, 6000); grains(7, 0.24, 0.3, 1700, 8000); }   // grass
  let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= 0.8 / mx * Math.min(1, (n - i) / 400); return b;
}
function footing(x = ME.x, z = ME.z, foot = ME.y - CAM.eye) {   // what is under the shoes, or the tyres
  const M = MOTEL, I = MILL.inside;
  if (M.in9) return 'carpet'; if (CABIN.in) return 'wood'; if (STATE.indoor) return 'floor'; if (I && x > I.x0 && x < I.x1 && z > I.z0 && z < I.z1) return 'concrete';
  const g = drawnHeight(x, z), n = nearestRoad(x, z), on = n && n.d < n.half + 0.1, core = coreMask(x, z), top = on ? Math.max(g, n.y) : g;
  if (x > 206 && x < 545 && Math.abs(z + 503) < 5.3 && foot > top + 0.3 && foot > WORLD.waterLevel + 3) return Math.abs(z + 503) < 3.7 ? 'asphalt' : 'concrete';   // the deck of the Widow's Span
  if (foot > top + 0.3) return core > 0.6 ? 'concrete' : 'wood'; if (on) return n.style === 'gravel' ? 'gravel' : 'asphalt'; if (core > 0.9 && Math.abs(x) < 6.4) return 'asphalt';
  for (const s of SURFACES) if (inObb(s, x, z)) return s.k;
  if (g < WORLD.waterLevel + 2.6 && x > shoreX(z) - 12) return 'sand'; if (core > 0.9 && Math.abs(x) < 26) return Math.abs(x) < 13 ? 'concrete' : 'asphalt'; const o = occGet(x, z); return o > 0 && o < 255 ? 'grass' : 'leaves';
}
function footsteps() {
  if (CAM.mode === 'fly') return; const k = Math.floor((CAM.bob + Math.PI / 4) / Math.PI); if (k === AUDIO.stepN) return; const first = AUDIO.stepN === undefined; AUDIO.stepN = k; const v = Math.hypot(CAM.vel.x, CAM.vel.z); if (first || v < 0.4) return;
  const kind = footing(), run = v > 3.2 ? 1.6 : 1, soft = kind === 'carpet' || kind === 'sand' ? 0.8 : kind === 'grass' || kind === 'leaves' ? 0.75 : 1; stepSound(kind, 0.32 * run * soft, k % 2 ? 0.1 : -0.1); if (STATE.wet > 0.45 && !STATE.indoor && kind !== 'sand' && kind !== 'wood') stepSound('wet', 0.13 * run * STATE.wet, k % 2 ? 0.1 : -0.1);
}
function stepSound(kind, v, pan) { const ctx = AUDIO.ctx, set = STEPS[kind] ??= [], i = Math.floor(Math.random() * 5); let b = set[i]; if (!b || b.sampleRate !== ctx.sampleRate) b = set[i] = bakeStep(kind); const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.93 + Math.random() * 0.14; s.connect(tsOut(v * (0.8 + Math.random() * 0.4), pan, 0, true)); s.start(); }

// ---------------------------------------------------------------- cars going by: tyres on a wet or dry road, the engine under them
function buildCarSounds() {
  AUDIO.cars = [0, 1, 2].map((i) => { const ctx = AUDIO.ctx, s = ctx.createBufferSource(), o = ctx.createOscillator(), o2 = ctx.createOscillator(); s.buffer = AUDIO.buf.pink; s.loop = true; o.type = 'sawtooth'; o2.type = 'triangle'; const road = bq('bandpass', 720, 0.55), roadG = gn(), spray = bq('highpass', 2300, 0.5), sprayG = gn(), eng = bq('lowpass', 380, 0.7), engG = gn(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gn(1), send = gn(0.12);
    chain(s, road, roadG, p); chain(s, spray, sprayG, p); chain(o, eng, engG, p); o2.connect(eng); p.connect(AUDIO.out); p.connect(send); send.connect(AUDIO.send); s.start(0, i * 1.4); o.start(); o2.start(); return { s, o, o2, road, roadG, sprayG, engG, p, car: null, d0: 0 }; });
}
function carSounds(dt) {
  if (!AUDIO.cars) return; const c = camera.position, L = []; for (const q of TRAFFIC.cars) if (q.act && q.mesh.visible) { const d = q.mesh.position.distanceTo(c); if (d < 120) L.push([d, q]); } L.sort((a, b) => a[0] - b[0]); L.length = Math.min(3, L.length);
  for (const v of AUDIO.cars) if (v.car && !L.some((e) => e[1] === v.car)) v.car = null;
  for (const [, q] of L) if (!AUDIO.cars.some((v) => v.car === q)) { const v = AUDIO.cars.find((e) => !e.car); if (v) { v.car = q; v.d0 = -1; } }
  for (const v of AUDIO.cars) { const q = v.car; if (!q) { glide(v.roadG.gain, 0, 0.3); glide(v.sprayG.gain, 0, 0.3); glide(v.engG.gain, 0, 0.3); if (v.six) glide(v.sixG.gain, 0, 0.3); v.u0 = undefined; continue; }
    const d = q.mesh.position.distanceTo(c), vr = v.d0 < 0 ? 0 : (d - v.d0) / Math.max(dt, 0.02); v.d0 = d; const dop = clamp(343 / (343 + vr), 0.9, 1.1), near = Math.max(0, 1 / (1 + Math.pow(d / 7, 1.7)) - 1 / (1 + Math.pow(120 / 7, 1.7))), sp = Math.pow(Math.max(0, q.v) / 13, 1.5);
    glide(v.s.playbackRate, dop, 0.1); glide(v.road.frequency, 560 + q.v * 22, 0.2); glide(v.roadG.gain, near * sp * 1.1, 0.1); glide(v.sprayG.gain, near * sp * STATE.wet * 0.85, 0.1); const f = (56 + (q.v * 4.1) % 30 + q.rt * 4) * dop; glide(v.o.frequency, f, 0.15); glide(v.o2.frequency, f * 1.5, 0.15); glide(v.engG.gain, v.six ? 0 : near * (0.06 + 0.07 * sp), 0.15);
    if (!v.six && DSND.six) { const s = AUDIO.ctx.createBufferSource(); s.buffer = DSND.six; s.loop = true; v.sixF = bq('lowpass', 900, 0.6); v.sixG = gn(0); chain(s, v.sixF, v.sixG, v.p); s.start(0, v.car.rt * 0.13); v.six = s; }
    if (v.six) { const u = q.v, rpm = u < 0.6 ? 760 : u < 4.5 ? 1000 + u * 260 : u < 9 ? 1250 + (u - 4.5) * 190 : 1350 + (u - 9) * 62, up = clamp((u - (v.u0 ?? u)) / Math.max(dt, 0.02) / 1.6, 0, 1); v.u0 = u; v.pull = lerp(v.pull || 0, up, 0.2); glide(v.six.playbackRate, rpm / 1500 * dop * (0.92 + 0.04 * ((q.rt * 3 + (q.dir > 0 ? 1 : 0)) % 5)), 0.12); glide(v.sixG.gain, near * (0.13 + 0.09 * sp + 0.2 * v.pull), 0.12); glide(v.sixF.frequency, (520 + 60 * u + 1500 * v.pull) * lerp(0.5, 1, Math.min(1, near * 2)), 0.15); } if (v.p.pan) glide(v.p.pan, clamp(tsPan(q.mesh.position) * Math.min(1, d / 5), -0.9, 0.9), 0.08); }
}

// ---------------------------------------------------------------- voices. vol is what the caller hears; the distance only dulls it and gives it an echo
function tsNoise(ctx, dur) { const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; }
function tsPan(pos) { _aV.subVectors(pos, camera.position); return _aV.normalize().dot(_aR.set(1, 0, 0).applyQuaternion(camera.quaternion)); }
function tsOut(gain, pan = 0, dist = 0, inside = false) {
  const ctx = AUDIO.ctx, g = gn(gain), to = inside ? AUDIO.fx : AUDIO.out; let n = g; if (dist > 18) n = chain(g, bq('lowpass', clamp(16000 * Math.exp(-dist / 95), 900, 16000), 0.5));
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); n.connect(p).connect(to); } else n.connect(to);
  if (!inside && dist > 8) { const e = gn(clamp(dist / 130, 0.06, 0.7)); n.connect(e); e.connect(AUDIO.send); } return g;
}
const voiceAt = (pos, v) => { const d = pos.distanceTo(camera.position); return tsOut(v, tsPan(pos) * Math.min(1, d / 4), d); };
let GROWL = null;
function bark(pos, v, n = 1 + Math.floor(Math.random() * 3), f0 = 180 + Math.random() * 160) {   // a rough throat pushed through two mouth shapes; the pitch jumps up and drops within a sixth of a second
  const ctx = AUDIO.ctx, t0 = ctx.currentTime, out = voiceAt(pos, v * 1.5); if (!GROWL) { GROWL = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; GROWL[i] = Math.tanh(x * 3.2) * 0.8 + 0.2 * Math.sin(x * 9); } }
  let t = t0; const size = clamp((f0 - 120) / 260, 0, 1);
  for (let k = 0; k < n; k++) { const q = f0 * (0.94 + Math.random() * 0.12) * 1.35, d = lerp(0.19, 0.12, size) * (0.9 + Math.random() * 0.25), o = ctx.createOscillator(), sub = ctx.createOscillator(), sg = gn(0.35), nz = tsNoise(ctx, d + 0.05), ng = gn(0), ws = ctx.createWaveShaper(), g = gn(0), mix = gn(0.6); ws.curve = GROWL; o.type = 'sawtooth'; sub.type = 'sawtooth';
    for (const [w, m] of [[o, 1], [sub, 0.5]]) { w.frequency.setValueAtTime(q * 0.72 * m, t); w.frequency.exponentialRampToValueAtTime(q * 1.28 * m, t + d * 0.22); w.frequency.exponentialRampToValueAtTime(q * 0.62 * m, t + d); w.start(t); w.stop(t + d + 0.03); }
    ng.gain.setValueAtTime(0.5, t); ng.gain.exponentialRampToValueAtTime(0.12, t + d * 0.6); o.connect(mix); chain(sub, sg, mix); chain(nz, ng, mix); mix.connect(ws);
    for (const [f, qf, a] of [[lerp(560, 980, size), 2.2, 1], [lerp(1250, 2050, size), 2.8, 0.62], [lerp(2700, 3600, size), 2, 0.2]]) { const b = bq('bandpass', f * 0.75, qf), e = gn(a); b.frequency.setValueAtTime(f * 0.7, t); b.frequency.linearRampToValueAtTime(f * 1.12, t + d * 0.3); b.frequency.linearRampToValueAtTime(f * 0.78, t + d); chain(ws, b, e, g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.014); g.gain.setValueAtTime(0.9, t + d * 0.4); g.gain.exponentialRampToValueAtTime(0.002, t + d); chain(g, bq('lowpass', lerp(3800, 5600, size), 0.6), out); nz.start(t); t += d + 0.12 + Math.random() * 0.16; }
}
function caw(pos, v) {   // the recorded crow, a little different every time
  const ctx = AUDIO.ctx, t0 = ctx.currentTime, out = voiceAt(pos, v), n = 2 + Math.floor(Math.random() * 3), one = 0.9 + Math.random() * 0.16, gap = 0.5 + Math.random() * 0.12;
  if (AUDIO.buf.crow) { for (let k = 0; k < n; k++) { const s = ctx.createBufferSource(), g = gn(0.95 - k * 0.07); s.buffer = AUDIO.buf.crow; s.playbackRate.value = one * (0.98 + Math.random() * 0.05); chain(s, g, out); s.start(t0 + k * gap); } return; }
  for (let k = 0; k < n; k++) { const t = t0 + k * 0.42, o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = gn(60), bp = bq('bandpass', 1300, 2.2), g = gn(0);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(480, t + 0.3); lfo.frequency.value = 38; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); chain(o, bp, g, out); o.start(t); o.stop(t + 0.36); lfo.start(t); lfo.stop(t + 0.36); }
}
function owl(pos, v) {   // great horned owl: hoo, h'hoo, hoo, hoo
  const ctx = AUDIO.ctx, t0 = ctx.currentTime, out = voiceAt(pos, v * 1.4), f = 296 + Math.random() * 34;
  for (const [at, d, m, a] of [[0, 0.4, 1, 0.8], [0.62, 0.14, 0.97, 0.5], [0.82, 0.42, 1.04, 1], [1.62, 0.46, 1, 0.8], [2.42, 0.44, 0.985, 0.7]]) { const t = t0 + at, g = gn(0), br = tsNoise(ctx, d + 0.05), bf = bq('bandpass', f * 1.1, 6), bg = gn(0.35);
    for (const [k, e] of [[1, 0.7], [2, 0.1], [3, 0.03]]) { const o = ctx.createOscillator(), h = gn(e); o.frequency.setValueAtTime(f * m * k * 0.93, t); o.frequency.linearRampToValueAtTime(f * m * k, t + d * 0.3); o.frequency.linearRampToValueAtTime(f * m * k * 0.94, t + d); chain(o, h, g); o.start(t); o.stop(t + d + 0.08); }
    chain(br, bf, bg, g); br.start(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + Math.min(0.07, d * 0.4)); g.gain.setValueAtTime(a * 0.92, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d + 0.05); g.connect(out); }
}
function gullCry(pos, v) {   // one long call, then the laugh
  const ctx = AUDIO.ctx, t0 = ctx.currentTime, out = voiceAt(pos, v), n = 3 + Math.floor(Math.random() * 4), f0 = 900 + Math.random() * 260;
  for (let k = 0; k < n; k++) { const long = k === 0, t = t0 + (k ? 0.62 + (k - 1) * 0.24 : 0), d = long ? 0.52 : 0.17, o = ctx.createOscillator(), o2 = ctx.createOscillator(), bp = bq('bandpass', 2500, 0.5), g = gn(0), g2 = gn(0.4), rasp = ctx.createOscillator(), rg = gn(f0 * 0.05); o.type = 'sawtooth'; o2.type = 'triangle'; rasp.frequency.value = 62 + Math.random() * 16; rasp.connect(rg); rg.connect(o.frequency);
    for (const [q, m] of [[o, 1], [o2, 2.01]]) { q.frequency.setValueAtTime(f0 * 0.72 * m, t); q.frequency.linearRampToValueAtTime(f0 * 1.22 * m, t + d * 0.32); q.frequency.linearRampToValueAtTime(f0 * 0.86 * m, t + d); q.start(t); q.stop(t + d + 0.02); } rasp.start(t); rasp.stop(t + d + 0.02);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42 * (1 - k * 0.09), t + d * 0.2); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(bp); chain(o2, g2, bp); chain(bp, g, out); }
}
function wingbeats(pos, v, n) {   // a flock going up
  const ctx = AUDIO.ctx, t0 = ctx.currentTime, out = voiceAt(pos, v), nz = tsNoise(ctx, 1.6), bp = bq('bandpass', 900, 0.8), g = gn(0), m = 10 + Math.min(8, n); bp.frequency.setValueAtTime(900, t0); bp.frequency.exponentialRampToValueAtTime(420, t0 + 1.5); g.gain.setValueAtTime(0, t0);
  let t = t0; for (let k = 0; k < m; k++) { t += 0.08 + Math.random() * 0.03; const a = 0.8 * (1 - k / m); g.gain.linearRampToValueAtTime(a, t - 0.05); g.gain.linearRampToValueAtTime(a * 0.15, t); } chain(nz, bp, g, out); nz.start(t0); nz.stop(t0 + 1.6);
}
function churchBell(strikes, v) {   // St. Brendan's old bell: hum, prime, a minor third, fifth and octave, each split a hair so it beats
  const ctx = AUDIO.ctx, t0 = ctx.currentTime + 0.1, out = voiceAt(new THREE.Vector3(-21, 14, -120), v), P = 278;
  for (let k = 0; k < strikes; k++) { const t = t0 + k * 2.6; for (const [m, a, d] of [[0.5, 0.3, 9], [1, 0.3, 6.5], [1.19, 0.26, 5], [1.5, 0.13, 3.6], [2, 0.32, 3.4], [2.52, 0.1, 1.9], [3.01, 0.12, 1.5], [4.17, 0.07, 0.9], [5.43, 0.05, 0.5]]) for (const q of [-1, 1]) { const o = ctx.createOscillator(), g = gn(0); o.frequency.value = P * m + q * 0.32 * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + d); chain(o, g, out); o.start(t); o.stop(t + d + 0.1); } }
}
function chime(v) { const ctx = AUDIO.ctx, t0 = ctx.currentTime, out = tsOut(v, Math.random() * 1.6 - 0.8, 24), notes = [1046, 1175, 1318, 1568, 1760];
  for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) { const t = t0 + k * (0.15 + Math.random() * 0.3), f = notes[Math.floor(Math.random() * 5)]; for (const [m, a, d] of [[1, 0.24, 2.2], [2.76, 0.09, 0.9], [5.4, 0.04, 0.35]]) { const o = ctx.createOscillator(), g = gn(0); o.frequency.value = f * m; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); chain(o, g, out); o.start(t); o.stop(t + d + 0.1); } } }
function phoneRing(v) { const ctx = AUDIO.ctx, t = ctx.currentTime, out = voiceAt(MYST.booth, v);
  for (const f of [440, 480, 1320]) { const o = ctx.createOscillator(), g = gn(0.5), am = ctx.createOscillator(), ag = gn(f > 1000 ? 0.1 : 0.5); o.frequency.value = f; am.frequency.value = 20; am.connect(ag).connect(g.gain); g.gain.setValueAtTime(f > 1000 ? 0.1 : 0.5, t); g.gain.setValueAtTime(0, t + 1.9); chain(o, g, out); o.start(t); o.stop(t + 1.9); am.start(t); am.stop(t + 1.9); } }
function doorBell(v, pos = DINER.doorPos) { if (!audioOn()) return; const ctx = AUDIO.ctx, out = tsOut(v, tsPan(pos), 0, true), t0 = ctx.currentTime;
  for (const [dt, a] of [[0, 1], [0.11, 0.7], [0.26, 0.45], [0.4, 0.25]]) for (const f of [2093, 3136, 4186, 5274]) { const o = ctx.createOscillator(), g = gn(0); o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004); g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(a * 0.25 / (f / 2093), t0 + dt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.9); chain(o, g, out); o.start(t0 + dt); o.stop(t0 + dt + 1); } }
function neonHum(f = 120) {   // a transformer behind a tube: mains hum, a dry buzz on top, and the odd crackle. Returns its volume
  const ctx = AUDIO.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = bq('bandpass', f * 4, 3), b = bq('bandpass', f * 17, 1.4), ag = gn(1), bg = gn(0.5), lo = gn(0.35), g = gn(0), fl = ctx.createBufferSource(), fb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = fb.getChannelData(0); o.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f;
  let e = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 5 / ctx.sampleRate) e = 0.4 + Math.random() * 0.6; e *= 0.9993; d[i] = (Math.random() * 2 - 1) * e * 0.8; } fl.buffer = fb; fl.loop = true; chain(o, a, ag, g); chain(o, b, bg, g); chain(o2, lo, g); chain(fl, bq('highpass', 2500), gn(0.25), g); g.connect(AUDIO.out); o.start(); o2.start(); fl.start(); return g;
}
// ---------------------------------------------------------------- the harbor: a foghorn out on the point and a bell buoy
function harborAudio() {
  const ctx = AUDIO.ctx; if (AUDIO.hornG && AUDIO.hornG.context === ctx) return; const g0 = AUDIO.hornG = gn(0), b0 = AUDIO.bellG = gn(0), e = gn(0.6), far = AUDIO.hornF = bq('lowpass', 2000, 0.5); chain(g0, far, AUDIO.out); chain(b0, AUDIO.out); far.connect(e); b0.connect(e); e.connect(AUDIO.send);
  AUDIO.horn = () => { const t = ctx.currentTime, lp = bq('lowpass', 420); lp.connect(g0); for (const [f, d] of [[110, 0], [82.4, 2.9]]) for (const m of [1, 1.004]) { const o = ctx.createOscillator(), g = gn(0); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m * 0.97, t + d); o.frequency.linearRampToValueAtTime(f * m, t + d + 0.3); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.32, t + d + 0.35); g.gain.setValueAtTime(0.32, t + d + 2.1); g.gain.exponentialRampToValueAtTime(0.001, t + d + 2.8); chain(o, g, lp); o.start(t + d); o.stop(t + d + 3); } };
  AUDIO.bell = () => { const t = ctx.currentTime; for (const [f, a, d] of [[612, 0.2, 3.5], [614.2, 0.1, 3.2], [1094, 0.12, 2.6], [1563, 0.08, 1.7], [2210, 0.05, 0.9]]) { const o = ctx.createOscillator(), g = gn(0); o.frequency.value = f; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); chain(o, g, b0); o.start(t); o.stop(t + d + 0.1); } };
  AUDIO.nextHorn = 6; AUDIO.nextBell = 3;
}
function harborSounds(dt) {   // the horn blows when the point cannot be seen; the buoy is only heard near the water
  harborAudio(); const c = camera.position, d = Math.max(0, shoreX(c.z) - c.x), thick = STATE.fogExtra > 0.12 || STATE.rain > 0.45 || (LOOK.night ?? 0) > 0.6; glide(AUDIO.hornG.gain, 0.34 * Math.max(0.1, Math.exp(-d / 170)), 1); glide(AUDIO.hornF.frequency, 260 + 1500 * Math.exp(-d / 140), 1); glide(AUDIO.bellG.gain, 0.5 * Math.exp(-d / 75), 1);
  if ((AUDIO.nextHorn -= dt) <= 0) { AUDIO.nextHorn = 34 + Math.random() * 8; if (thick) AUDIO.horn(); } if ((AUDIO.nextBell -= dt) <= 0) { AUDIO.nextBell = 2.5 + Math.random() * 7; if (d < 260) AUDIO.bell(); }
}

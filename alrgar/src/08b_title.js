// =====================================================================================
// TITLE — the town itself, live, behind the name: slow camera moves that cut through black
// until Enter is pressed. The world is running anyway, so it costs nothing extra.
// =====================================================================================
const TITLE = { on: false, t0: 0, k: 0, f: 0, cut: 0, leave: 0, back: null, len: 15000, dark: 1100, shots: [   // from, to, looking from, looking to, hour, rain, fog
  [[1.2, 3.9, 98.5], [0.7, 3.3, 82], [0, 3.6, 10], [0, 3.4, 0], 18.0, 0.5, 0.1],
  [[33, 1.9, 2.9], [27.5, 2.1, 2.6], [-60, 14.5, -21], [-60, 13.5, -22], 17.6, 0.3, 0.05],
  [[-4.6, 1.5, 341.6], [-7.6, 1.6, 343.6], [-19, 4.6, 352], [-19.6, 4.3, 351.6], 20.6, 0.6, 0.1],
  [[205, 2.6, 132], [208.4, 2.3, 126.6], [232, -1.5, 96], [232, -1.3, 96], 18.2, 0.15, 0.45],
  [[234, 5.6, -505], [244, 5.9, -504], [330, 9, -497], [330, 9.2, -498], 6.9, 0.1, 0.6] ] };
function titleShot(k) {
  const s = TITLE.shots[k % TITLE.shots.length]; TITLE.k = k; TITLE.f = 0; TITLE.cut = 0; TITLE.s = s;
  Object.assign(STATE, { hour: s[4], rain: s[5], fogExtra: s[6], fogScale: 1, wet: clamp(0.55 + s[5] * 0.6, 0, 1) }); LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0); titlePose(0);
}
function titlePose(t) {
  const s = TITLE.s, m = (a, b) => V3(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)), p = m(s[0], s[1]), y = lookAtYP(p, m(s[2], s[3]));
  camera.position.copy(p); camera.rotation.set(y.pitch, y.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
}
function titleStart() { // keeps where the player stands, and what the weather is there, for later
  TITLE.back = { p: camera.position.toArray(), yaw: CAM.yaw, pitch: CAM.pitch, mode: CAM.mode, state: { hour: STATE.hour, rain: STATE.rain, fogExtra: STATE.fogExtra, fogScale: STATE.fogScale, wet: STATE.wet } };
  TITLE.on = true; $('titleSet').classList.remove('hidden'); document.body.classList.add('title'); $('toast').classList.remove('show'); titleShot(0);
}
function titleStep() { // in place of updateCamera while the title is up. Timed by the clock, like the fades it has to match
  const now = performance.now(), shade = $('shade').classList; TITLE.f++; menuPad(0.016);
  if (TITLE.f === 5) { TITLE.t0 = now; if (!TITLE.leave) { shade.add('off'); $('loading').classList.add('live'); } }   // the first frames in a new place are the slow ones: they stay in the dark
  const t = TITLE.f < 5 ? 0 : (now - TITLE.t0) / (TITLE.len + TITLE.dark); titlePose(clamp(t, 0, 1));
  if (TITLE.leave) { if (now - TITLE.leave > TITLE.dark) titleEnd(); return; }
  if (TITLE.f > 5 && !TITLE.cut && now - TITLE.t0 > TITLE.len) { TITLE.cut = now; shade.remove('off'); }
  if (TITLE.cut && now - TITLE.cut > TITLE.dark) titleShot(TITLE.k + 1);
}
function titleLeave() { if (TITLE.leave) return; TITLE.leave = performance.now(); $('shade').classList.remove('off'); $('loading').classList.add('go'); }
function titleEnd() {
  const b = TITLE.back; TITLE.on = false; camera.position.fromArray(b.p); CAM.yaw = b.yaw; CAM.pitch = b.pitch; CAM.mode = b.mode; CAM.vel.set(0, 0, 0); Object.assign(STATE, b.state); LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0); syncUI(); if (!storyResume() && b.car) DRIVE.wantIn = true;
  document.body.classList.remove('title'); const L = $('loading').classList; let n = 0; const wait = () => { if (n++ < 4) return requestAnimationFrame(wait); L.add('fade'); setTimeout(() => L.add('hidden'), 1300); }; wait();
}

// =====================================================================================
// LOST PICTURE — a phone can take the graphics chip away from a page (short of memory, long in the background).
// The town's corners live only on the chip (onlyOnChip), so it has to be built again: say so, remember the place, start over there.
// =====================================================================================
const GONE = { on: false, key: 'alrgar.back', keep: 30 * 60e3 };
function placeNow() {   // where the player is, or will be once the title is gone
  const b = TITLE.on && TITLE.back, D = DRIVE, car = D.obj && (D.moved || D.on) ? { x: D.p.x, y: D.p.y, z: D.p.z, yaw: D.yaw, on: D.on || !!(b && b.car) } : undefined; return b ? { car, p: b.p, yaw: b.yaw, pitch: b.pitch, hour: b.state.hour, rain: b.state.rain, fog: b.state.fogExtra } : { car, p: (CAM.mode === 'walk' ? ME : camera.position).toArray(), yaw: CAM.yaw, pitch: CAM.pitch, hour: STATE.hour, rain: STATE.rain, fog: STATE.fogExtra };
}
function placeTo(d) {
  if (!d || !Array.isArray(d.p) || d.p.length !== 3 || !d.p.every(Number.isFinite)) return; const T = TITLE.on, b = T ? TITLE.back : CAM, s = T ? b.state : STATE; if (T) b.p = d.p; else camera.position.fromArray(d.p);
  if (d.car && [d.car.x, d.car.y, d.car.z, d.car.yaw].every(Number.isFinite) && DRIVE.obj) { deaconPut(d.car.x, d.car.z, d.car.yaw, d.car.y); DRIVE.moved = true; if (d.car.on) { if (T) b.car = true; else DRIVE.wantIn = true; } }
  b.yaw = d.yaw || 0; b.pitch = d.pitch || 0; Object.assign(s, { hour: d.hour ?? s.hour, rain: d.rain ?? s.rain, fogExtra: d.fog ?? s.fogExtra });
}
function placeBack() { try { const d = JSON.parse(localStorage.getItem(GONE.key) || 'null'); localStorage.removeItem(GONE.key); if (d && Date.now() - d.t < GONE.keep) { placeTo(d); SAVE.placed = true; } } catch (e) { } }
function pictureLost() {
  if (GONE.on || TEST_MODE) return; saveGame(); GONE.on = true; try { localStorage.setItem(GONE.key, JSON.stringify({ ...placeNow(), t: Date.now() })); } catch (e) { }
  try { AUDIO.ctx?.suspend?.(); } catch (e) { } document.exitPointerLock?.(); document.body.classList.add('title');
  $('loading').className = 'live'; $('shade').classList.add('off'); setLoad(1, 'The lights went out'); const b = $('enter'); b.classList.remove('hidden'); b.textContent = 'Light them again'; b.onclick = () => { b.onclick = null; $('loading').classList.remove('live'); b.classList.add('hidden'); setLoad(0, 'Starting over'); setTimeout(() => location.reload(), 60); };
}
canvasEl.addEventListener('webglcontextlost', pictureLost);

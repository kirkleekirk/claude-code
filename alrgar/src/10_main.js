
// =====================================================================================
// STORY — Phase D (missions as data). Not part of Phase A.
// SAVE — settings persist in localStorage (alrgar.settings).
// =====================================================================================

// =====================================================================================
// MAIN LOOP
// =====================================================================================
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
function setLoad(p, msg) { $('loadBar').style.width = Math.round(p * 100) + '%'; if (msg) $('loadStatus').textContent = msg; }
async function boot() {
  try {
    setLoad(0.03, 'Setting the type'); await loadFonts(); await nextFrame();
    setLoad(0.1, 'Mixing the paint'); initNoise(); U.noise.value = TEX.noise; FOGU.uFogNoise.value = TEX.noise; await nextFrame();
    setLoad(0.12, 'Unpacking the photographs'); await loadScans((f) => setLoad(0.12 + 0.12 * f)); await loadRooms(); await loadFolk(); buildTextures(); await nextFrame();
    setLoad(0.26, 'Pouring the roads'); buildMaterials(); occInit(); buildRoadIndex(); occMarkRoads(); await nextFrame();
    setLoad(0.32, 'Shaping the land'); buildWater(); buildRoadNetwork(); await nextFrame();
    setLoad(0.42, 'Raising Main Street'); buildTown(); occMarkColliders(); await nextFrame();
    setLoad(0.5, 'Down at the harbor'); buildCannery(); buildMarina(); buildCemetery(); buildLandmarks(); buildHistory(); try { buildNorth(); } catch (e) { console.error('buildNorth failed', e.message, e.stack); } try { buildMotel(); } catch (e) { console.error('buildMotel failed', e.message, e.stack); } try { buildCabin(); } catch (e) { console.error('buildCabin failed', e.message, e.stack); } await nextFrame();
    setLoad(0.56, 'Building the houses'); buildNeighbourhoods(); buildBacks(); await nextFrame();
    setLoad(0.62, 'Planting the yards'); buildTerrain(); buildGreenery(); buildOctober(); buildSchoolGrounds(); buildDogYards(); buildYards(); finishTown(); finishCivic(); finishBoats(); finishNorth(); finishMotel(); finishGhosts(); finishOctober(); flushStatics(); scene.traverse((o) => { const k = o.material?.userData?.order; if (k) o.renderOrder = k; }); await nextFrame();
    setLoad(0.66, 'Growing the firs'); buildForest(); buildUnder(); buildLife(); buildTownsfolk(); buildFleet(); buildMystery(); buildEdge(); adoptMeshes(); await nextFrame();
    setLoad(0.72, 'Calling the rain'); buildRain(); initLightPool(); configureShadows(); buildComposer(); initUI();
    applyShot(QS.get('shot') || 'main-dusk');
    applyTimeAndWeather(0); updateEnvironment(true); updateLightPool(1); updateForest(true);
    setLoad(0.82, 'Compiling shaders'); await nextFrame();
    try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); } catch (e) { console.warn(e); }
    setLoad(1, 'Alrgar is waiting');
    window.ALRGAR = TEST_API;
    try { const hot = window.claude?.hot; if (hot) { hot.snapshot?.(() => { const b = TITLE.on && TITLE.back; return b ? { p: b.p, yaw: b.yaw, pitch: b.pitch, hour: b.state.hour, rain: b.state.rain, fog: b.state.fogExtra } : { p: [camera.position.x, camera.position.y, camera.position.z], yaw: CAM.yaw, pitch: CAM.pitch, hour: STATE.hour, rain: STATE.rain, fog: STATE.fogExtra }; }); hot.ready?.((d) => { if (d && Array.isArray(d.p) && TITLE.on) { const b = TITLE.back; b.p = d.p; b.yaw = d.yaw || 0; b.pitch = d.pitch || 0; Object.assign(b.state, { hour: d.hour ?? b.state.hour, rain: d.rain ?? b.state.rain, fogExtra: d.fog ?? b.state.fogExtra }); } else if (d && Array.isArray(d.p)) { camera.position.set(d.p[0], d.p[1], d.p[2]); CAM.yaw = d.yaw || 0; CAM.pitch = d.pitch || 0; Object.assign(STATE, { hour: d.hour ?? STATE.hour, rain: d.rain ?? STATE.rain, fogExtra: d.fog ?? STATE.fogExtra }); } }); } } catch (e) { }
    if (TEST_MODE) { $('loading').classList.add('hidden'); $('grainOverlay').classList.add('hidden'); document.body.classList.add('photo'); window.__ready = true; return; }
    const btn = $('enter'); btn.classList.remove('hidden');
    btn.onclick = () => { startAudio(); $('grainOverlay').classList.add('hidden'); titleLeave(); }; titleStart();
    requestAnimationFrame(loop);
  } catch (e) {
    console.error(e); $('loadStatus').textContent = 'Something broke while loading: ' + (e && e.message ? e.message : e);
  }
}
let lastT = performance.now();
function step(dt) {
  U.time.value += dt;
  if (TITLE.on) titleStep(); else updateCamera(dt); updateEdge(dt);
  { const p = camera.position, n = nearestRoad(p.x, p.z); // the mirror plane for wet-ground reflections follows the ground the camera stands on
    U.reflY.value = Math.abs(p.x) < 14 && Math.abs(p.z) < 205 ? 0 : n && n.d < n.half + 6 ? n.y : terrainHeight(p.x, p.z); }
  applyTimeAndWeather(dt);
  updateEnvironment(false);
  updateLightPool(dt);
  updateForest(false); updateChunks(dt);
  updateRain(dt);
  updateSunShadow(dt);
  if (fogLightPass && fogLightPass.enabled) updateFogLights(fogLightPass, dt);
  if (gradePass) gradePass.uniforms.uTime.value = U.time.value;
  updateLife(dt);
  updateFleet(); updateProps(); updateCivic();
  updateAudio(dt);
}
function renderFrame(dt) {
  renderReflection();
  composer.render(dt);
}
function loop(now) {
  const ms = now - lastT, dt = Math.min(0.05, ms / 1000); lastT = now; updateDres(ms, now);
  step(dt); renderFrame(dt); updateHUD(dt);
  requestAnimationFrame(loop);
}
addEventListener('resize', () => onResize());
// Test hooks for automated screenshots (used with ?test)
const TEST_API = {
  shot(id) { applyShot(id); },
  set(o) { Object.assign(STATE, o); },
  pose(x, y, z, yaw, pitch) { camera.position.set(x, y, z); CAM.yaw = yaw; CAM.pitch = pitch; CAM.mode = 'fly'; camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(); FOREST.last.set(1e9, 0, 0); },
  frame(dt = 0.5, n = 1) { for (let i = 0; i < n; i++) { step(dt); renderFrame(dt); } return renderer.info.render; },
  hide(what) { if (what === 'imp') FOREST.imp.visible = false; if (what === 'hi') FOREST.hi.forEach((h) => { h.visible = false; }); if (what === 'rain') { RAIN.mesh.visible = false; } },
  audit() { return runAudit(); },
  audio() { AUDIO.forceTest = true; startAudio(); return AUDIO.ctx ? AUDIO.ctx.state : 'none'; },
  async bounce(sec, each, solo) { // renders what the player would hear, faster than real time: each(t, dt) runs every tenth of a second. Returns 16-bit stereo as base64
    const sr = 32000, c = new OfflineAudioContext(2, Math.ceil(sec * sr), sr); AUDIO.forceTest = AUDIO.bounce = true; AUDIO.started = false; startAudio(c); await AUDIO.ready; if (solo) solo(AUDIO);
    for (let k = 1; k < sec * 10; k++) c.suspend(k / 10).then(() => { try { each?.(k / 10, 0.1); updateAudio(0.1); } finally { c.resume(); } }); updateAudio(0.1);
    const b = await c.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[2 * i] = clamp(l[i], -1, 1) * 32767; o[2 * i + 1] = clamp(r[i], -1, 1) * 32767; }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); },
  where() { const v = (p) => p ? [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)] : null; return { memorial: v(PARK.memorial), bandstand: v(PARK.bandstand), mill: v(MILL.pos), burner: v(MILL.burner), cannery: v(CANNERY.pos), marina: [MARINA.x0, MARINA.z], people: PEOPLE.list.length, dogs: PEOPLE.dogs.length, perched: PEOPLE.perched.length, lanterns: OCT.lanterns.length, pumpkins: OCT.pumpkins.length, leaves: OCT.leaves.length, posters: OCT.posters.length, ghosts: GHOSTA.n, abandoned: HOUSES.filter((h) => h.abandoned).length, ins: (() => { const h = HOUSES.find((q) => q.insomniac); return h ? [h.x, h.floorY, h.z, h.ang] : null; })(), perch: PEOPLE.perchGroups.slice(0, 3).map((g) => v(g.c)), crypt: v(CEMETERY.crypt), center: v(CEMETERY.center), watch: PEOPLE.watcher ? PEOPLE.watcher.spots.slice(0, 3).map(v) : null }; },
  views(step, side, only) { return surveyViews(step, side, only); },
  ev(src) { return eval(src); },
  info() { return { signCells: SIGNA.n, neonCells: NEONA.n, hdbg: HDBG, houses: HOUSES.length, yardTrees: YARD_TREES.length, colliders: COLLIDERS.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs.length, anchors: LIGHTS.anchors.length, trees: FOREST.list.length, hi: FOREST.hi.count, imp: FOREST.imp.count }; },
};
boot();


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
    setLoad(0.1, 'Mixing the paint'); initNoise(); U.noise.value = TEX.noise; FOGU.uFogNoise.value = TEX.noise; TEX.noise.clone = function () { return this; };   /* three.js copies the fog's settings for every material; a copy of the texture would send it to the chip again each time */ await nextFrame();
    setLoad(0.12, 'Unpacking the photographs'); await loadScans((f) => setLoad(0.12 + 0.12 * f)); await loadRooms(); await loadFolk(); await loadMoves(); buildTextures(); await nextFrame();
    setLoad(0.26, 'Pouring the roads'); buildMaterials(); occInit(); buildRoadIndex(); occMarkRoads(); await nextFrame();
    setLoad(0.32, 'Shaping the land'); buildWater(); buildRoadNetwork(); await nextFrame();
    setLoad(0.42, 'Raising Main Street'); buildTown(); occMarkColliders(); await nextFrame();
    setLoad(0.5, 'Down at the harbor'); buildCannery(); buildMarina(); buildCemetery(); buildLandmarks(); buildHistory(); try { buildNorth(); } catch (e) { console.error('buildNorth failed', e.message, e.stack); } try { buildMotel(); } catch (e) { console.error('buildMotel failed', e.message, e.stack); } try { buildCabin(); } catch (e) { console.error('buildCabin failed', e.message, e.stack); } await nextFrame();
    setLoad(0.56, 'Building the houses'); buildNeighbourhoods(); buildBacks(); await nextFrame();
    setLoad(0.62, 'Planting the yards'); buildTerrain(); buildGreenery(); buildOctober(); buildSchoolGrounds(); buildDogYards(); buildYards(); finishTown(); finishCivic(); finishBoats(); finishNorth(); finishMotel(); finishGhosts(); finishOctober(); flushStatics(); scene.traverse((o) => { const k = o.material?.userData?.order; if (k) o.renderOrder = k; }); await nextFrame();
    setLoad(0.66, 'Growing the firs'); shopFloors(); buildForest(); buildBoughs(); railWalls(); buildUnder(); buildLife(); buildTownsfolk(); buildFleet(); buildDeacon(); buildMystery(); buildClues(); buildGuns(); buildBeds(); buildEerie(); buildDrowned(); buildSight(); buildShops(); buildEdge(); buildLaw(); buildBreakIn(); buildHello(); buildStrangers(); buildStory(); adoptMeshes(); holdStill(); sealPacks(); gatherWalls(); await nextFrame();
    setLoad(0.72, 'Calling the rain'); buildRain(); buildSpray(); initLightPool(); configureShadows(); buildComposer(); initUI();
    applyShot(QS.get('shot') || 'main-dusk');
    applyTimeAndWeather(0); updateEnvironment(true); updateLightPool(1); updateForest(true);
    holdStill(); setLoad(0.82, 'Compiling shaders'); await nextFrame();
    // Prepared for the picture they are drawn into (sceneRT), not for the screen: a program depends on its target, and the wrong one is thrown away and built again in the first frame
    try { if (renderer.compileAsync) { renderer.setRenderTarget(sceneRT); let ready; try { ready = renderer.compileAsync(scene, camera); if (DEAD.scene) { renderer.setRenderTarget(DEAD.rt); ready = Promise.all([ready, renderer.compileAsync(DEAD.scene, camera)]); } } finally { renderer.setRenderTarget(null); } await ready; } } catch (e) { console.warn(e); }
    if (!TEST_MODE || QS.get('drop') === '1') try { await hangPictures((k) => setLoad(0.88 + 0.07 * k, 'Hanging the signs')); } catch (e) { console.warn('hangPictures', e); }
    if (!TEST_MODE) { setLoad(0.94, 'Warming up the Deacon'); await nextFrame(); deaconBake(true); setLoad(0.95, 'Lighting the lamps'); await nextFrame(); sightPicture(true); for (let i = 0; i < 3; i++) { LID.a = i ? 0 : 0.01; step(0.016); renderFrame(0.016); } }   // shadows and the picture's finish are prepared here, still behind the loading screen
    setLoad(1, 'Alrgar is waiting');
    window.ALRGAR = TEST_API;
    try { const hot = window.claude?.hot; if (hot) { hot.snapshot?.(placeNow); hot.ready?.((d) => { if (d) SAVE.placed = true; placeTo(d); }); } } catch (e) { }
    if (TEST_MODE) { $('loading').classList.add('hidden'); $('grainOverlay').classList.add('hidden'); document.body.classList.add('photo'); window.__ready = true; return; }
    const btn = $('enter'); btn.classList.remove('hidden');
    STATE.clockRun = true; ledgerStale(); btn.onclick = () => { startAudio(); $('grainOverlay').classList.add('hidden'); if (SAVE.found) takeSave(SAVE.found); SAVE.found = null; titleLeave(); }; titleStart(); placeBack(); saveButtons();
    requestAnimationFrame(loop);
  } catch (e) {
    console.error(e); $('loadStatus').textContent = 'Something broke while loading: ' + (e && e.message ? e.message : e);
  }
}
let lastT = performance.now();
function step(dt) {
  U.time.value += dt;
  if (TITLE.on) titleStep(); else { storyBack(); lookBack(); const me = dt * SECOND.hand; updateCamera(me); bootStep(dt); lookOver(dt); bootMark(); gunStep(me); emptiesStep(dt); flareStep(dt); storyShot(dt); } drownStep(dt); healthStep(dt); sightStep(dt); if (TITLE.on || CAM.mode !== 'walk') ME.copy(camera.position); updateEdge(dt); readSight();
  { const p = camera.position, n = nearestRoad(p.x, p.z); // the mirror plane for wet-ground reflections follows the ground the camera stands on
    U.reflY.value = Math.abs(p.x) < 14 && Math.abs(p.z) < 205 ? 0 : n && n.d < n.half + 6 ? n.y : terrainHeight(p.x, p.z); }
  applyTimeAndWeather(dt);
  updateEnvironment(false);
  updateLightPool(dt);
  updateForest(false, dt); updateChunks(dt);
  updateRain(dt);
  updateSunShadow(dt);
  if (fogLightPass && fogLightPass.enabled) updateFogLights(fogLightPass, dt);
  if (gradePass) gradePass.uniforms.uTime.value = U.time.value;
  updateLife(dt);
  updateDeacon(dt); sprayStep(dt); updateFleet(); updateProps(); updateCivic();
  updateAudio(dt); clueStep(dt); nerveStep(dt); lawStep(dt); cardStep(); townStep(dt); strangerStep(dt); storyStep(dt); talkStep(dt); holdStep(dt); gameStep(dt);
}
function renderFrame(dt) {
  renderReflection(); sightPicture(); rearDraw();
  composer.render(dt);
}
function loop(now) {
  if (GONE.on) return; if (LAB.on) { const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; labFrame(dt); requestAnimationFrame(loop); return; } if (LEDG.on || (MENU.on && !TITLE.on)) { const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; if (LEDG.on) ledgerFrame(dt); else menuFrame(dt); subStep(dt); stillFrame(); requestAnimationFrame(loop); return; }
  const ms = now - lastT, dt = Math.min(0.05, ms / 1000); if (ms < 10 && P().stillShadow) { requestAnimationFrame(loop); return; }   // a 120 Hz phone screen gets 60 pictures: the rest would only make it hot, and a hot phone slows down
  lastT = now; updateDres(ms, now);
  const t0 = performance.now(); stepReal(dt); renderFrame(dt); SPEED.n++; SPEED.ms += ms; SPEED.js += performance.now() - t0; SPEED.top = Math.max(SPEED.top, ms); updateHUD(dt);
  requestAnimationFrame(loop);
}
addEventListener('resize', () => onResize());
// Test hooks for automated screenshots (used with ?test)
const TEST_API = {
  shot(id) { applyShot(id); },
  set(o) { Object.assign(STATE, o); },
  walk(x, z, yaw) { lookStop(); CAM.mode = 'walk'; heroAt(x, groundHeight(x, z) + CAM.eye, z, yaw); CAM.yaw = yaw + Math.PI; CAM.pitch = -0.08; HERO.snap = true; HERO.cam.copy(camera.position); FOREST.last.set(1e9, 0, 0); return [DRIVE.on, DRIVE.p.x, DRIVE.p.z, DRIVE.u, DRIVE.dmg]; },
  car: () => [DRIVE.on, DRIVE.p.x, DRIVE.p.z, DRIVE.u, DRIVE.dmg, DRIVE.steer, HERO.view],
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

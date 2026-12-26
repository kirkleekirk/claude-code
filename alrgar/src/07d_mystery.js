
// =====================================================================================
// MYSTERY + TOWN SOUNDS — carved sigils, the street lamp on Spruce Lane that won't stay lit,
// the payphone at Olsen's that rings after midnight; dogs, crows, the church bell, an owl
// =====================================================================================
const MYST = { sigils: [], marks: [], booth: new THREE.Vector3(38.5, 0, -235.5), lamp: null, ring: 0, nextRing: 30 };
function sigilTex() {
  const S = 128, c = mkCanvas(S), g = c.getContext('2d'); g.clearRect(0, 0, S, S); g.strokeStyle = 'rgba(214,196,160,0.95)'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.arc(64, 66, 40, 0.15, Math.PI * 2 - 0.15); g.moveTo(64, 14); g.lineTo(64, 118); g.moveTo(26, 52); g.lineTo(102, 86); g.moveTo(102, 52); g.lineTo(26, 86); g.stroke();
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.35; g.drawImage(NZ.fine, 0, 0, S, S);
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function addSigil(pos, normal, size) { MYST.marks.push([pos.clone(), normal.clone(), size]); const g = new THREE.PlaneGeometry(size, size); g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal), ONE)); MYST.sigils.push(g); }
function buildMystery() {
  const r = mulberry32(666);
  POLES.forEach((p) => { if (r() < 0.07) { const F = new Frame(p.x, p.y, p.z, p.ang); addSigil(F.P(-0.175, 1.1 + r() * 0.4, 0), F.D(-1, 0, 0), 0.24); } });
  for (const t of YARD_TREES) if (t.kind === 1 && r() < 0.05) { const nr = nearestRoad(t.x, t.z); if (!nr) continue; const q = nr.road.S[nr.i], d = new THREE.Vector3(q.x - t.x, 0, q.z - t.z).normalize(); addSigil(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) + 1.5, t.z).addScaledVector(d, 0.21 * t.s + 0.02), d, 0.3); }
  for (const [p, n, size] of CEMETERY.sigils) addSigil(p, n, size);   // on the tomb, and scratched into the backs of a few stones
  addSigil(new THREE.Vector3(MILL.pos.x - 11.025, MILL.pos.y + 2.35, MILL.pos.z - 2.2), new THREE.Vector3(-1, 0, 0), 1.5);   // on the mill, facing the gate
  if (MYST.sigils.length) { const m = new THREE.Mesh(BGU.mergeGeometries(MYST.sigils, false), new THREE.MeshStandardMaterial({ map: sigilTex(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 })); m.renderOrder = 2; scene.add(m); }
  // the lamp nearest the cemetery lane never quite stays on
  let best = 1e9; for (const a of LIGHTS.anchors) if (a.kind === 'sodium' && CEMETERY.gate) { const d = a.pos.distanceTo(CEMETERY.gate); if (d < best) { best = d; MYST.lamp = a; } }
  if (MYST.lamp) MYST.lamp.flicker = 0.95;
  MYST.booth.y = groundHeight(MYST.booth.x, MYST.booth.z);
}
// ---------- town sounds: when things are heard; how they sound is in 09_audio.js ----------
const TS = { next: { dog: 6, crow: 4, owl: 20, chime: 3 }, lastHour: -1 };
function updateTownSounds(dt) {
  if (!audioOn() || STORY.hush > 0.3) return;
  const h = STATE.hour % 24, cam = camera.position, day = isOnHours(h, [6.5, 18.5]), N = TS.next;
  if (STATE.rain > 0.4 && (N.roll = (N.roll ?? 25) - dt) < 0) { N.roll = 45 + Math.random() * 80; thunder(4.7); }   // far off, no flash
  if (h > 3 && h < 4) { for (const k of ['dog', 'owl', 'chime']) N[k] = Math.max(N[k], 4); }   // the dead hour: nothing calls
  let nearH = null, nd = 1e9; for (let i = 0; i < HOUSES.length; i += 3) { const d = Math.hypot(HOUSES[i].x - cam.x, HOUSES[i].z - cam.z); if (d < nd) { nd = d; nearH = HOUSES[i]; } }
  if ((N.dog -= dt) < 0) { N.dog = 8 + Math.random() * (day ? 20 : 30); if (nearH && nd < 220) bark(new THREE.Vector3(nearH.x + (Math.random() - 0.5) * 80, 0, nearH.z + (Math.random() - 0.5) * 80), 0.25 * clamp(1 - nd / 260, 0.15, 1)); }
  if (day && (N.crow -= dt) < 0) { N.crow = 6 + Math.random() * 14; const c = nearestBird('crow', 110); if (c) caw(c.p, 0.3 / (1 + c.d * 0.03)); }
  if ((N.gull = (N.gull ?? 5) - dt) < 0) { N.gull = 5 + Math.random() * 13; const g = isOnHours(h, [5.5, 20]) && nearestBird('gull', 150); if (g) gullCry(g.p, 0.24 / (1 + g.d * 0.022)); }
  if (!day && (N.owl -= dt) < 0) { N.owl = 25 + Math.random() * 40; if (cam.x < -60 || Math.abs(cam.z) > 250) owl(new THREE.Vector3(cam.x - 60, 20, cam.z + (Math.random() - 0.5) * 100), 0.12); }
  if ((N.chime -= dt) < 0) { N.chime = 5 + Math.random() * 12; if (nd < 60 && STATE.rain < 0.8) chime(0.05 + STATE.rain * 0.04); }
  const hr = Math.floor(STATE.hour) % 24; if (hr !== TS.lastHour) { if (TS.lastHour >= 0 && (hr === 12 || hr === 18 || hr === 7)) churchBell(hr === 12 ? 12 : hr === 18 ? 6 : 7, 0.3 * clamp(1 - Math.hypot(cam.x + 21, cam.z + 120) / 900, 0.2, 1)); TS.lastHour = hr; }
  // the payphone outside Olsen's, sometime after midnight, for anyone close enough to hear
  const bd = cam.distanceTo(MYST.booth); if (!STORY.on && isOnHours(h, [0.2, 4.5]) && bd < 70) { MYST.nextRing -= dt; if (MYST.nextRing < 0) { MYST.ring = 6; MYST.nextRing = 90 + Math.random() * 120; }
    if (MYST.ring > 0) { MYST.ring -= dt; if ((MYST.ringT = (MYST.ringT || 0) - dt) < 0) { MYST.ringT = 4; phoneRing(0.35 * clamp(1 - bd / 70, 0, 1)); } } }
}

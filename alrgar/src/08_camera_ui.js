
// =====================================================================================
// PLAYER / CAMERA — walk and fly camera, desktop and touch input, reference shots
// =====================================================================================
const CAM = { yaw: 0, pitch: 0, vel: new THREE.Vector3(), mode: 'walk', eye: 1.68, run: false, keys: {}, stick: { x: 0, y: 0 }, upDown: 0, bob: 0, locked: false, soft: IS_TOUCH };
const flashlight = new THREE.SpotLight(0xfff1dc, 0, 45, 0.5, 0.92, 2); flashlight.castShadow = false;   // a bright middle that runs out softly
const TORCH = { pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, -1), color: new THREE.Color(1, 0.94, 0.84), power: 200, angle: 0.4, glow: 1.3, level: 1, flicker: 0, phase: 0, kind: 'torch', group: 'always' };   // its beam in the fog
camera.add(flashlight); flashlight.position.set(0.25, -0.25, 0); camera.add(flashlight.target); flashlight.target.position.set(0.1, -0.35, -5);
let flashOn = false;
function setFlash(on) { flashOn = on; flashlight.intensity = on ? 330 : 0; FOGL.torch = on ? TORCH : null; FOGL.wait = 0; const t = document.getElementById('flashTog'); if (t) t.checked = on; document.getElementById('tFlash')?.classList.toggle('lit', on); }

const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _mv = new THREE.Vector3();
function solidsNear(x, z) {   // the footprints that reach to within 1.2 m of this 8 m square, in the order they were made; new ones are sorted in as the list grows
  const G = COLLIDERS.grid || (COLLIDERS.grid = { n: 0, m: new Map() }), M = 1.2; while (G.n < COLLIDERS.length) { const c = COLLIDERS[G.n++]; for (let i = Math.floor((c.x0 - M) / 8); i <= Math.floor((c.x1 + M) / 8); i++) for (let j = Math.floor((c.z0 - M) / 8); j <= Math.floor((c.z1 + M) / 8); j++) { const k = i * 4096 + j, L = G.m.get(k); if (L) L.push(c); else G.m.set(k, [c]); } }
  return G.m.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || NOTHING;
}
function collide(p, r = 0.35, foe = false) {
  const x = p.x, z = p.z; pushOut(p, r, foe, r < 0.6 ? solidsNear(x, z) : COLLIDERS); if (r < 0.6 && Math.abs(p.x - x) + Math.abs(p.z - z) > 0.6) { p.x = x; p.z = z; pushOut(p, r, foe, COLLIDERS); }   // pushed a long way (put down in the middle of something): then everything counts
}
function pushOut(p, r, foe, list) {   // guard: nothing to see, it only keeps the living from walking off the end of the dock
  for (const c of list) {
    if (p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r) {
      if (c.car || c.on && !c.on() || foe && c.guard) continue; if (c.above && p.y < c.above(p.x)) continue;   // a railing overhead stops nobody below it
      if (c.ry !== undefined) { // an oriented box (the motel follows the road): push out along its own axes
        const cs = Math.cos(c.ry), sn = Math.sin(c.ry), dx = p.x - c.cx, dz = p.z - c.cz;
        let lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
        const ox = c.hx + r - Math.abs(lx), oz = c.hz + r - Math.abs(lz);
        if (ox <= 0 || oz <= 0) continue;
        if (ox < oz) lx = (lx < 0 ? -1 : 1) * (c.hx + r); else lz = (lz < 0 ? -1 : 1) * (c.hz + r);
        p.x = c.cx + lx * cs + lz * sn; p.z = c.cz - lx * sn + lz * cs; continue;
      }
      const dx0 = p.x - (c.x0 - r), dx1 = (c.x1 + r) - p.x, dz0 = p.z - (c.z0 - r), dz1 = (c.z1 + r) - p.z, m = Math.min(dx0, dx1, dz0, dz1);
      if (m === dx0) p.x = c.x0 - r; else if (m === dx1) p.x = c.x1 + r; else if (m === dz0) p.z = c.z0 - r; else p.z = c.z1 + r;
    }
  }
}
const HINT = { t: 0, walk: 0, run: 0, on: false };
function hintStep(dt) {   // how to walk, once a game: from the first moment he can, until somebody has walked and run, or has had time to read it
  const N = HINT, seen = GAME.tips.walk, may = !seen && CAM.mode === 'walk' && !TITLE.on && !STORY.scene && !(STORY.black > 0.5) && !DRIVE.on && !DRIVE.act && !HERO.locked && !TALK.L && !LOOKC.on && !MENU.on && !LEDG.on && (document.body.classList.contains('other') || !$('zone').classList.contains('show'));
  if (may !== N.on) { N.on = may; $('hint').classList.toggle('on', may); } if (!may) return; N.t += dt; if (HERO.speed > 0.6) N.walk += dt; if (HERO.speed > 2.6) N.run += dt; if (N.t > 5 && N.walk > 2 && N.run > 0.7 || N.t > 20) GAME.tips.walk = 1;
}
function updateCamera(dt) {
  readPad(dt); thumbStep(dt); hintStep(dt); const k = CAM.keys;
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + CAM.stick.y + PAD.y;
  let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + CAM.stick.x + PAD.x;
  const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
  let run = CAM.run || CAM.push || PAD.run || k.ShiftLeft || k.ShiftRight;
  const fly = CAM.mode === 'fly'; if (DRIVE.wantIn && !fly) { DRIVE.wantIn = false; driveEnter(true); }
  if (HERO.goal && !fly && !DRIVE.act) [f, s, run] = goalWalk(dt, f, s); else if (SALT.way && !fly && !DRIVE.act) [f, s, run] = saltStride(f, s);
  if (DRIVE.act) { if (fly) driveQuit(); else if (DRIVE.act.kind === 'walk') [f, s, run] = ioWalk(dt, f, s); if (DRIVE.act && DRIVE.act.kind !== 'walk' && !DRIVE.on && ioStep(dt)) return; }   // getting in or out: 08eb_deacon_inout.js
  if (DRIVE.on) { if (fly) driveQuit(); else if (driveStep(dt, f, s)) return; }   // at the wheel: 08e_deacon.js
  if (!fly && HERO.view !== 2) { heroStep(dt, f, s, !!run); return; }   // behind him: 08a_player.js. Below: the free camera, and through his eyes
  const speed = fly ? (run ? 45 : 10) : (run ? 5.4 : 1.75);
  _fwd.set(-Math.sin(CAM.yaw), 0, -Math.cos(CAM.yaw)); _right.set(-_fwd.z, 0, _fwd.x);
  _mv.set(0, 0, 0).addScaledVector(_fwd, f).addScaledVector(_right, s);
  if (fly) { _mv.y += Math.sin(CAM.pitch) * f; _mv.y += ((k.Space ? 1 : 0) - (k.KeyC ? 1 : 0) + CAM.upDown); }
  CAM.vel.lerp(_mv.multiplyScalar(speed), 1 - Math.exp(-dt * (fly ? 4 : 10)));
  const p = camera.position, ox = p.x, oz = p.z;
  p.addScaledVector(CAM.vel, dt);
  if (!fly) {
    bumpPeople(p); collide(p);
    { // nobody walks off the edge of a pier: a big step down, or a small one into deep water, stops you or turns you along the edge
      const foot = p.y - CAM.eye, edge = (x, z) => { const d = foot - groundHeight(x, z, foot); return d > 1.25 || (d > 0.45 && foot - d < WORLD.waterLevel + 0.15); };
      if (edge(p.x, p.z)) { if (!edge(p.x, oz)) p.z = oz; else if (!edge(ox, p.z)) p.x = ox; else { p.x = ox; p.z = oz; } } }
    const moving = Math.hypot(CAM.vel.x, CAM.vel.z);
    CAM.bob += dt * moving * (run ? 2.2 : 3.2);
    const gy = groundHeight(p.x, p.z, p.y - CAM.eye) + CAM.eye + Math.sin(CAM.bob * 2) * 0.025 * Math.min(1, moving);
    p.y = lerp(p.y, gy, 1 - Math.exp(-dt * 14));
  } else { p.y = Math.max(p.y, groundHeight(p.x, p.z) + 0.4); }
  camera.rotation.set(CAM.pitch, CAM.yaw, 0, 'YXZ');
  camera.updateMatrixWorld(); heroTorch(); if (!fly) { HERO.p.set(p.x, p.y - CAM.eye, p.z); HERO.yaw = CAM.yaw + Math.PI; HERO.v.copy(CAM.vel); HERO.cam.copy(p); ME.copy(p); }
}
function lookAtYP(from, to) { const d = new THREE.Vector3().subVectors(to, from); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// motel-local camera helper: (lx, lz) are metres in the Driftwood frame, h = eye height above ground (or absolute y when abs)
function mshot(lx, lz, h, ax, az, ah, abs) { const F = MOTEL.F, p = F.P(lx, 0, lz), q = F.P(ax, 0, az); p.y = abs ? h : groundHeight(p.x, p.z) + h; q.y = abs ? ah : groundHeight(q.x, q.z) + ah; return { pos: p, at: q }; }
const cshot = (x0, z0, h0, x1, z1, y1) => { const F = CABIN.F, p = F.P(x0, 0, z0); if (h0 === null) p.y = groundHeight(p.x, p.z) + 1.62; else p.y = F.m.elements[13] + h0; return { pos: p, at: F.P(x1, y1, z1) }; };   // from the cabin's own frame; null: standing on the ground there
const sshot = (s0, o0, h0, s1, o1, h1) => { const S = ROADS.find((r) => r.spec.id === 'gus').S, at = (s, o, h) => { const q = S.find((v) => v.s >= s) || S[S.length - 1]; return V3(q.x - q.tz * o, q.y + h, q.z + q.tx * o); }; return { pos: at(s0, o0, h0), at: at(s1, o1, h1) }; };   // along the spur
const SHOTS = [
  { id: 'kettle-dusk', name: 'Mount Kettle, dusk', pos: V3(28.5, 1.8, 2.7), at: V3(-60, 14, -21), hour: 17.5, rain: 0.3, fog: 0.05, mode: 'walk' },
  { id: 'kettle-night', name: 'Mount Kettle, night', pos: V3(28, 1.8, 141), at: V3(-60, 15, 118), hour: 22, rain: 0.2, fog: 0.05, mode: 'walk' },
  { id: 'kettle-day', name: 'Mount Kettle from the marina', pos: V3(274, 6, 118), at: V3(-4300, 700, -1500), hour: 13, rain: 0, fog: 0.05 },
  { id: 'main-dusk', name: 'Main Street, dusk rain', ref: 'street', pos: V3(-1.4, 1.7, 172), at: V3(-0.2, 2.4, 40), hour: 17.55, rain: 0.55, fog: 0.15, mode: 'walk' },
  { id: 'main-night', name: 'Main Street, night', pos: V3(2.4, 1.65, 52), at: V3(-1.5, 2.6, -40), hour: 22.4, rain: 0.4, fog: 0.1, mode: 'walk' },
  { id: 'main-rain', name: 'Main Street, grey rain', ref: 'street', pos: V3(-4.2, 3.4, 30), at: V3(2.2, 2.6, -60), hour: 16.45, rain: 0.35, fog: 0.05, mode: 'fly' },
  { id: 'main-day', name: 'Main Street, overcast noon', pos: V3(-2.2, 1.7, 128), at: V3(1.0, 3.0, 20), hour: 12.4, rain: 0.06, fog: 0.05, mode: 'walk' },
  { id: 'main-3am', name: '3 AM, the dead hour', pos: V3(0.8, 1.7, -40), at: V3(0.4, 2.0, 60), hour: 3.05, rain: 0.15, fog: 0.55, mode: 'walk' },
  { id: 'deacon', name: 'The Deacon', pos: V3(1.2, 1.05, 87.5), at: V3(4.6, 0.8, 95.5), hour: 21.6, rain: 0.6, fog: 0.1, mode: 'fly' },
  { id: 'aerial', name: 'Aerial, the town slice', pos: V3(205, 165, 290), at: V3(-30, 0, -50), hour: 15.2, rain: 0.0, fog: 0.0, fogScale: 0.22, mode: 'fly' },
  { id: 'aerial-north', name: 'Aerial, from the north road', pos: V3(-60, 150, -430), at: V3(30, 0, 40), hour: 16.4, rain: 0.0, fog: 0.0, fogScale: 0.22, mode: 'fly' },
  { id: 'aerial-night', name: 'Aerial, night', pos: V3(-150, 110, 250), at: V3(20, 0, -30), hour: 21.4, rain: 0.15, fog: 0.05, fogScale: 0.6, mode: 'fly' },
  { id: 'hemlock-dusk', name: 'Hemlock Street, dusk', pos: V3(-86.8, 1.65, 38), at: V3(-87.5, 2.2, -30), ground: true, hour: 18.35, rain: 0.15, fog: 0.08, mode: 'walk' },
  { id: 'sandpiper-day', name: 'Sandpiper Lane, afternoon', pos: V3(143.5, 1.65, -80), at: V3(118, 2.0, -30), ground: true, hour: 15.6, rain: 0.05, fog: 0.05, mode: 'walk' },
  { id: 'harbor-dusk', name: 'The marina at dusk', fn: () => ({ pos: V3(MARINA.x0 - 37, 0, MARINA.z + 0.6).setY(groundHeight(MARINA.x0 - 37, MARINA.z + 0.6) + 1.65), at: V3(MARINA.x0 + 26, -3.2, MARINA.z - 14) }), ground: false, hour: 18.1, rain: 0.1, fog: 0.12, mode: 'walk' },
  { id: 'cannery-night', name: 'Ashgrove Cannery, night fog', fn: () => ({ pos: V3(CANNERY.pos.x - 47, 0, CANNERY.pos.z + 9).setY(groundHeight(CANNERY.pos.x - 47, CANNERY.pos.z + 9) + 1.7), at: V3(CANNERY.pos.x - 23, 6.5, CANNERY.pos.z - 1) }), ground: false, hour: 22.8, rain: 0.2, fog: 0.22, mode: 'walk' },
  { id: 'olsens-night', name: "Olsen's, the last light on the north road", pos: V3(-1.8, 1.65, -219), at: V3(22, 3.4, -249), ground: true, hour: 23.2, rain: 0.35, fog: 0.22, mode: 'walk' },
  { id: 'school-day', name: 'Water Street by the school', pos: V3(78.6, 1.65, -8), at: V3(104, 3.0, 50), ground: true, hour: 11.2, rain: 0.0, fog: 0.04, mode: 'walk' },
  { id: 'main-thursday', name: 'Main Street, a Thursday in October', pos: V3(-7.6, 1.85, 64), at: V3(-3.0, 2.6, -40), hour: 12.6, rain: 0.0, fog: 0.02, mode: 'walk' },
  { id: 'marker', name: 'The historical marker', pos: V3(6.65, 1.75, -211.8), at: V3(10.6, 1.6, -214), hour: 15.4, rain: 0.0, fog: 0.03, mode: 'walk' },
  { id: 'bandstand-night', name: 'The bandstand, festival lights', pos: V3(6.4, 1.75, -156), at: V3(19, 2.5, -150.6), hour: 21.0, rain: 0.0, fog: 0.08, mode: 'walk' },
  { id: 'mill-dusk', name: 'The old Ashgrove mill', pos: V3(168.5, 1.7, -296), at: V3(186, 9, -362), ground: true, hour: 17.7, rain: 0.1, fog: 0.15, mode: 'walk' },
  { id: 'ins-3am', name: '3 A.M. on Cedar Street', fn: () => { const h = HOUSES.find((q) => q.insomniac); const f = V3(Math.sin(h.ang), 0, Math.cos(h.ang)); const p = V3(h.x, 0, h.z).addScaledVector(f, 24); p.y = groundHeight(p.x, p.z) + 1.7; return { pos: p, at: V3(h.x, h.floorY + 2.2, h.z) }; }, hour: 3.0, rain: 0.05, fog: 0.15, mode: 'walk' },
  { id: 'cemetery-fog', name: 'Pioneer Cemetery', fn: () => ({ pos: CEMETERY.inside.clone().add(V3(0, 1.65, 0)), at: CEMETERY.crypt.clone().add(V3(0, 1.6, 0)) }), ground: false, hour: 17.95, rain: 0.0, fog: 0.3, mode: 'walk' },
  { id: 'motel-dusk', name: 'Driftwood Motor Lodge, dusk from the road', fn: () => mshot(-34, 1.5, 1.65, -6, -28, 3.0), hour: 17.9, rain: 0.3, fog: 0.15, mode: 'walk' },
  { id: 'motel-sign', name: 'The vacancy sign', fn: () => mshot(24, 1.6, 1.65, 3.5, -6.4, 6.4), hour: 20.4, rain: 0.35, fog: 0.15, mode: 'walk' },
  { id: 'motel-lot-night', name: 'Driftwood lot, night', fn: () => mshot(-38, -10, 1.6, -12, -28, 1.7), hour: 21.8, rain: 0.35, fog: 0.2, mode: 'walk' },
  { id: 'motel-office', name: 'Lorraine\'s office', fn: () => mshot(-19, -13, 1.6, -19, -30, 1.7), hour: 20.6, rain: 0.3, fog: 0.15, mode: 'walk' },
  { id: 'motel-office-in', name: 'Inside the office', fn: () => mshot(-19.2, -28.2, 1.55, -19.2, -33.5, 1.3), hour: 20.6, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'motel-lorraine', name: 'Lorraine and the fishing show', fn: () => mshot(-18.3, -29.2, 1.6, -21.6, -32.1, 1.15), hour: 20.6, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'motel-wing', name: 'The rooms, 1 to 8', fn: () => mshot(8, -14, 1.6, -4, -27, 1.8), hour: 21.4, rain: 0.35, fog: 0.15, mode: 'walk' },
  { id: 'room9-door', name: 'Room 9, the door ajar', fn: () => mshot(17.6, -25.3, 1.6, 20.2, -25.7, 1.2), hour: 19.3, rain: 0.35, fog: 0.15, mode: 'walk' },
  { id: 'room9-in', name: 'Room 9, from the door', fn: () => mshot(20.9, -25.7, 1.55, 24.6, -27.4, 1.0), hour: 19.3, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'room9-bed', name: 'Room 9, the bed', fn: () => mshot(22.6, -28.05, 1.55, 24.1, -24.95, 0.7), hour: 23.0, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'room9-table', name: 'Room 9, Gus\'s table', fn: () => mshot(21.9, -26.75, 1.55, 21.3, -27.75, 0.75), hour: 19.0, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'room9-cork', name: 'Room 9, the corkboard', fn: () => mshot(23.1, -27.6, 1.55, 24.95, -28.1, 1.45), hour: 21.0, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'room9-bath', name: 'Room 9, the bathroom mirror', fn: () => mshot(24.75, -26.6, 1.55, 26.5, -26.65, 1.42), hour: 3.1, rain: 0.3, fog: 0.1, mode: 'walk' },
  { id: 'gus-truck', name: 'Out back: Gus\'s truck', fn: () => mshot(-13, -48, 1.6, -4, -42.8, 1.2), hour: 18.4, rain: 0.25, fog: 0.15, mode: 'walk' },
  { id: 'gus-truck-day', name: 'Gus\'s truck, close', fn: () => mshot(-9.5, -47.5, 1.3, -4, -42.8, 0.9), hour: 14.2, rain: 0.1, fog: 0.05, mode: 'walk' },
  { id: 'spur-gate', name: 'Spur 4, the gate', fn: () => sshot(2, 1.0, 1.6, 34, 0, 1.6), hour: 15.6, rain: 0.1, fog: 0.35, mode: 'walk' },
  { id: 'spur-fir', name: 'Spur 4, the fallen fir', fn: () => sshot(76, -0.6, 1.6, 97, 0.6, 1.3), hour: 17.9, rain: 0.15, fog: 0.45, mode: 'walk' },
  { id: 'cabin-dusk', name: 'Gus\'s cabin, dusk', fn: () => cshot(-1.2, 18.5, null, 0, 0, 2.3), hour: 17.75, rain: 0.1, fog: 0.4, mode: 'walk' },
  { id: 'cabin-day', name: 'Gus\'s cabin, day', fn: () => cshot(5.4, 15.5, null, -0.3, 1, 1.9), hour: 13.2, rain: 0.05, fog: 0.15, mode: 'walk' },
  { id: 'cabin-night', name: 'Gus\'s cabin, night', fn: () => cshot(1.6, 13.5, null, 0.2, 0, 2.0), hour: 22.2, rain: 0.2, fog: 0.4, mode: 'walk' },
  { id: 'cabin-in', name: 'Inside Gus\'s cabin', fn: () => cshot(1.15, 3.9, 1.6, -1.1, -1.4, 1.15), hour: 14.0, rain: 0.1, fog: 0.1, mode: 'walk' },
  { id: 'cabin-locker', name: 'The footlocker', fn: () => cshot(-0.55, 0.85, 1.25, -1.62, 0.85, 0.24), hour: 14.0, rain: 0.1, fog: 0.1, mode: 'walk' },
  { id: 'cabin-radio', name: 'The spirit box', fn: () => cshot(-0.75, 2.45, 1.42, -1.3, 3.75, 0.82), hour: 21.5, rain: 0.2, fog: 0.3, mode: 'walk' },
  { id: 'motel-aerial', name: 'Aerial, the motel', fn: () => mshot(24, 20, 64, -6, -28, 0, true), hour: 15.6, rain: 0.0, fog: 0.0, fogScale: 0.22, mode: 'fly' },
  { id: 'diner-night', name: 'Lantern Hours, after closing', fn: () => { const p = V3(-6.6, 0, -307.2); p.y = groundHeight(p.x, p.z) + 1.5; return { pos: p, at: V3(-26, DINER.floorY + 2.9, -319.5) }; }, hour: 21.2, rain: 0.3, fog: 0.2, mode: 'walk' },
  { id: 'diner-dusk', name: 'Lantern Hours, the neon coming on', fn: () => { const p = V3(-4.2, 0, -331.5); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(-26, DINER.floorY + 2.6, -316.5) }; }, hour: 18.35, rain: 0.15, fog: 0.12, mode: 'walk' },
  { id: 'diner-inside', name: 'Booth six', fn: () => ({ pos: DINER.F.P(0.2, 1.62, -2.9), at: DINER.F.P(1.75, 0.6, -0.9) }), hour: 17.6, rain: 0.4, fog: 0.1, mode: 'walk' },
  { id: 'diner-counter', name: 'Lantern Hours, inside', fn: () => ({ pos: DINER.F.P(2.2, 1.62, -3.0), at: DINER.F.P(-8.0, 1.12, -7.6) }), hour: 19.4, rain: 0.4, fog: 0.15, mode: 'walk' },
  { id: 'diner-day', name: 'Lantern Hours, noon', fn: () => { const p = V3(2.6, 0, -302); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(-26, DINER.floorY + 3.2, -322.5) }; }, hour: 12.6, rain: 0.0, fog: 0.05, mode: 'walk' },
  { id: 'hwy9-day', name: 'Highway 9, the coast road', fn: () => { const R = ROADS.find((r) => r.spec.id === 'hwyN'), a = R.S[131], b = R.S[172]; return { pos: V3(a.x - a.tz * 1.7, a.y + 1.45, a.z + a.tx * 1.7), at: V3(b.x - b.tz * 0.6, b.y + 2.6, b.z + b.tx * 0.6) }; }, hour: 14.4, rain: 0.1, fog: 0.12, mode: 'walk' },
  { id: 'welcome-dusk', name: 'Welcome to Alrgar', fn: () => { const R = ROADS.find((r) => r.spec.id === 'hwyN'), a = R.S[R.S.length - 4], b = R.S[R.S.length - 18]; return { pos: V3(a.x - a.tz * -1.75, a.y + 1.35, a.z + a.tx * -1.75), at: V3(b.x - b.tz * -7.5, b.y + 1.6, b.z + b.tx * -7.5) }; }, hour: 17.25, rain: 0.3, fog: 0.12, mode: 'walk' },
  { id: 'bridge-dusk', name: "The Widow's Span at dusk", fn: () => { const p = V3(BRIDGE.a.x - 26, 0, BRIDGE.zc + 1.75); p.y = groundHeight(p.x, p.z) + 1.55; return { pos: p, at: V3(BRIDGE.a.x + 70, BRIDGE.a.y + 5.0, BRIDGE.zc + 0.6) }; }, hour: 18.05, rain: 0.2, fog: 0.14, mode: 'walk' },
  { id: 'checkpoint-night', name: 'The checkpoint, bridge closed', fn: () => { const p = V3(BRIDGE.b.x + 1.5, 0, BRIDGE.zc + 2.2); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(CHECK.pos.x + 8, CHECK.pos.y + 1.0, CHECK.pos.z - 0.5) }; }, hour: 21.8, rain: 0.45, fog: 0.16, mode: 'walk' },
  { id: 'checkpoint-dusk', name: 'Deputy Haskett\'s checkpoint', fn: () => { const p = V3(CHECK.pos.x + 24, 0, CHECK.pos.z - 2.6); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(CHECK.pos.x - 6, CHECK.pos.y + 1.4, CHECK.pos.z + 0.6) }; }, hour: 16.7, rain: 0.25, fog: 0.1, mode: 'walk' },
  { id: 'bridge-plate', name: "The Widow's Span, name plate", fn: () => { const p = V3(BRIDGE.a.x - 7, 0, BRIDGE.zc + 1.75); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(BRIDGE.a.x + 24, BRIDGE.a.y + 6.4, BRIDGE.zc + 0.4) }; }, hour: 17.6, rain: 0.1, fog: 0.08, mode: 'walk' },
  { id: 'ferry-dock', name: 'The Old Ferry Dock', fn: () => { const p = V3(FERRY.pos.x - 2.5, 0, -512); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(FERRY.pos.x + 16, FERRY.pos.y + 2.0, FERRY.pos.z - 6) }; }, hour: 16.9, rain: 0.1, fog: 0.38, mode: 'walk' },
  { id: 'cascade', name: 'The Cascade House, 1891–1922', pos: V3(-10, 1.72, 187.5), at: V3(-25, 2.3, 190.2), hour: 16.8, rain: 0.0, fog: 0.12, mode: 'walk' },
  { id: 'cascade-night', name: 'The upper hearth, 2:50 AM', pos: V3(-21.8, 1.65, 186.4), at: V3(-27.2, 3.4, 190), hour: 2.83, rain: 0.0, fog: 0.1, mode: 'walk' },
  { id: 'memorial', name: 'The Loggers’ Memorial', pos: V3(11.2, 1.75, 121.4), at: V3(22.5, 2.7, 117), hour: 18.3, rain: 0.1, fog: 0.12, mode: 'walk' },
  { id: 'gus-phone', name: 'The pay phone, 3:12', fn: () => { const p = V3(-10.6, 0, -301.9); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(-8.2, groundHeight(-8.2, -303.4) + 1.35, -303.4) }; }, hour: 3.2, rain: 0.5, fog: 0.25, mode: 'walk' },
  { id: 'ferry-shed', name: 'The ferry ticket shed, night rain', fn: () => { const p = V3(218.6, 0, -537.4); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(216.1, FERRY.pos.y + 1.45, -545) }; }, hour: 20.8, rain: 0.45, fog: 0.3, mode: 'walk' },
  { id: 'constance', name: 'For the thirty-one', fn: () => { const p = V3(217.2, 0, -529.6); p.y = groundHeight(p.x, p.z) + 1.55; return { pos: p, at: V3(213.5, FERRY.pos.y + 0.75, -531.5) }; }, hour: 18.2, rain: 0.15, fog: 0.2, mode: 'walk' },
  { id: 'span-below', name: 'Under the Widow\'s Span', fn: () => { const p = V3(FERRY.pos.x + 9, 0, FERRY.pos.z + 1); p.y = groundHeight(p.x, p.z) + 1.6; return { pos: p, at: V3(BRIDGE.a.x + 120, BRIDGE.a.y + 4, BRIDGE.zc) }; }, hour: 15.9, rain: 0.05, fog: 0.22, mode: 'walk' },
  { id: 'duke', name: 'Duke, who barks at the woods', fn: () => { const F = KENNELS[0].F, p = F.P(2.6, 0, 5.0); p.y = groundHeight(p.x, p.z) + 1.45; return { pos: p, at: F.P(-0.1, 0.45, 0.8) }; }, hour: 17.3, rain: 0.05, fog: 0.15, mode: 'walk' },
  { id: 'gulls', name: 'Gulls at the marina', fn: () => ({ pos: V3(MARINA.x0 - 17, 2.25, MARINA.z + 3.7), at: V3(MARINA.x0 - 24.6, 0.95, MARINA.z - 0.6) }), hour: 9.2, rain: 0.0, fog: 0.15, mode: 'walk' },
  { id: 'aerial-span', name: "Aerial, the Widow's Span", pos: V3(140, 125, -395), at: V3(345, 0, -515), hour: 15.4, rain: 0.0, fog: 0.0, fogScale: 0.3, mode: 'fly' },
];
let currentShot = null;
function applyShot(id) {
  const s = SHOTS.find((x) => x.id === id) || SHOTS[0]; currentShot = s.id;
  let pos = s.pos, at = s.at; if (s.fn) { const o = s.fn(); pos = o.pos; at = o.at; }
  pos = pos.clone(); if (s.ground) { const g = groundHeight(pos.x, pos.z); pos.y += g; at = at.clone(); at.y += s.fn ? 0 : g; }
  camera.position.copy(pos); const yp = lookAtYP(pos, at); CAM.yaw = yp.yaw; CAM.pitch = yp.pitch;
  CAM.mode = s.mode; CAM.vel.set(0, 0, 0);
  STATE.hour = s.hour; STATE.rain = s.rain; STATE.fogExtra = s.fog; STATE.fogScale = s.fogScale ?? 1; STATE.wet = s.rain > 0.03 ? clamp(0.55 + s.rain * 0.6, 0, 1) : 0.55;
  camera.rotation.set(CAM.pitch, CAM.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
  LIGHTS.timer = 0; FOREST.last.set(1e9, 0, 0);
  syncUI(); showToast(s.name);
}

// ---------- input ----------
const isTyping = () => document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName) && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox';
addEventListener('keydown', (e) => {
  if (isTyping() || menuKeys(e) || ledgerKeys(e) || sceneKeys(e)) return;
  CAM.keys[e.code] = true; if (!e.repeat && heldPull()) return;
  if (askKeys(e)) return;
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) wheelOpen(); }
  if (e.code === 'Backquote' && !e.repeat) togglePanel();   // M is the map
  if (e.code === 'KeyV' && !e.repeat) nextView();
  if (e.code === 'KeyQ' && !e.repeat) sightKey();
  if (e.code === 'KeyC' && !e.repeat) { if (DRIVE.on) wiperKey(); else smokeKey(); }
  if (e.code === 'KeyR' && !e.repeat) { if (DRIVE.on) radioKey(); else gunReload(); }
  if (e.code === 'KeyE' && !e.repeat) useIt();
  if (e.code === 'KeyN' && !e.repeat) { CAM.mode = CAM.mode === 'walk' ? 'fly' : 'walk'; syncUI(); showToast(CAM.mode === 'walk' ? 'Back on your feet' : 'Free camera'); }
  if (e.code === 'KeyF' && !e.repeat) lightKey();
  if (e.code === 'KeyP') document.body.classList.toggle('photo');
  if (e.code === 'KeyT') { STATE.rain = STATE.rain < 0.05 ? 0.35 : STATE.rain < 0.5 ? 0.7 : STATE.rain < 0.85 ? 1.0 : 0; syncUI(); showToast(`Rain ${Math.round(STATE.rain * 100)}%`); }
  if (e.code === 'BracketRight') { STATE.hour = (STATE.hour + 1) % 24; syncUI(); }
  if (e.code === 'BracketLeft') { STATE.hour = (STATE.hour + 23) % 24; syncUI(); }
  if (/^Digit[1-9]$/.test(e.code) && !e.repeat) { const i = +e.code.slice(5) - 1; if (CAM.mode === 'fly') { if (SHOTS[i]) applyShot(SHOTS[i].id); } else if (WHEELS[i]) { const id = WHEELS[i][0]; gunWant(id === GUN.want ? '' : id); } }
});
addEventListener('keyup', (e) => { CAM.keys[e.code] = false; if (e.code === 'Tab') wheelClose(); });
canvasEl.addEventListener('click', () => { if (!IS_TOUCH && !CAM.locked && !LEDG.on && !MENU.on) canvasEl.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { const was = CAM.locked; CAM.locked = document.pointerLockElement === canvasEl; if (was && !CAM.locked && !$('panel').classList.contains('open') && menuMay() && !TITLE.on) { menuOpen(); MENU.lock = true; } });   // Escape gives the mouse back to the browser, and that is all the page hears of it
const lookBy = (dx, dy) => { if (LOOKC.on || LEDG.on || MENU.on || STORY.shot) return; const k = (1 - 0.45 * HERO.aim) * lerp(SETTINGS.look, SETTINGS.aimLook, HERO.aim); if (SETTINGS.invY) dy = -dy; const far = CAM.mode === 'walk' && HERO.view !== 2 ? 1.15 : 1.45; CAM.yaw -= dx * k; CAM.pitch = clamp(CAM.pitch - dy * k, -far, far); HERO.quiet = 0; };
addEventListener('mousemove', (e) => { if (!CAM.locked) return; CAM.soft = false; if (WHEEL.on) { wheelMove(e.movementX, e.movementY); return; } lookBy(e.movementX * 0.0022, e.movementY * 0.0022); });
addEventListener('mousedown', (e) => { if (CAM.locked && STORY.scene) { if (e.button === 0 && !TALK.ask) sceneSkip(); return; } if (CAM.locked && e.button === 2) { GUN.auto = 0; HERO.aimOn = true; } if (CAM.locked && e.button === 0 && !WHEEL.on) fireKey(true); }); addEventListener('mouseup', (e) => { if (e.button === 2) HERO.aimOn = false; if (e.button === 0) fireKey(false); }); addEventListener('contextmenu', (e) => { if (e.target === canvasEl) e.preventDefault(); });
addEventListener('blur', () => { CAM.keys = {}; HERO.aimOn = false; GUN.held = false; wheelClose(false); });
// touch: the left thumb does all of the walking. Up to the inner ring he strolls to walks, past the outer ring he runs, and back inside it he
// walks again. The rings come along when the thumb goes further. The right thumb looks.
const THUMB = { id: null, x0: 0, y0: 0, x: 0, y: 0, DEAD: 6, WALK: 46, RUN: 74, BACK: 60, FAR: 88 };
function thumbStep(dt) {   // a thumb trembles, and slides as it lifts: he takes a tenth of a second to follow it
  const T = THUMB; if (T.id === null) return; let dx = T.x - T.x0, dy = T.y - T.y0, l = Math.hypot(dx, dy); const m = clamp((l - T.DEAD) / (T.WALK - T.DEAD), 0, 1) / (l || 1), k = 1 - Math.exp(-dt * 17); CAM.stick.x += (dx * m - CAM.stick.x) * k; CAM.stick.y += (-dy * m - CAM.stick.y) * k;
}
(function touchControls() {
  const tz = document.getElementById('touch'); if (IS_TOUCH) tz.classList.add('on'); else tz.querySelectorAll('.tbtn').forEach((b) => b.classList.add('hidden'));
  const stick = document.getElementById('stick'), knob = stick.querySelector('i');
  let lid = null, lx = 0, ly = 0; const T = THUMB, there = (e, id) => { if (id !== null) for (const t of e.touches) if (t.identifier === id) return true; return false; };   // a second finger does not take over from the first
  const place = () => { stick.style.left = T.x0 + 'px'; stick.style.top = T.y0 + 'px'; }, off = () => { T.id = null; CAM.stick.x = CAM.stick.y = 0; CAM.push = false; stick.className = ''; stick.style.left = stick.style.top = knob.style.transform = ''; };
  const sz = document.getElementById('stickZone'), lz = document.getElementById('lookZone');
  sz.addEventListener('touchstart', (e) => { e.preventDefault(); if (there(e, T.id)) return; const t = e.changedTouches[0]; T.id = t.identifier; T.x = T.x0 = t.clientX; T.y = T.y0 = t.clientY; CAM.push = false; stick.className = 'held'; place(); }, { passive: false });
  lz.addEventListener('touchstart', (e) => { e.preventDefault(); if (there(e, lid)) return; const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: false });
  addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === T.id) { T.x = t.clientX; T.y = t.clientY; let dx = T.x - T.x0, dy = T.y - T.y0; const l = Math.hypot(dx, dy); if (l > T.FAR) { const q = 1 - T.FAR / l; T.x0 += dx * q; T.y0 += dy * q; dx -= dx * q; dy -= dy * q; place(); } CAM.push = !DRIVE.on && l > (CAM.push ? T.BACK : T.RUN); stick.classList.toggle('run', CAM.push); knob.style.transform = `translate(${dx}px,${dy}px)`; }
      if (t.identifier === lid) { lookBy((t.clientX - lx) * 0.0055, (t.clientY - ly) * 0.0045); lx = t.clientX; ly = t.clientY; }
    }
  }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === T.id) off(); if (t.identifier === lid) lid = null; } };
  addEventListener('touchend', end); addEventListener('touchcancel', end); addEventListener('blur', off);
  const hold = (id, v) => { const b = document.getElementById(id); b.addEventListener('touchstart', (e) => { CAM.upDown = v; e.preventDefault(); e.stopPropagation(); }, { passive: false }); b.addEventListener('touchend', () => { CAM.upDown = 0; }); };
  hold('tUp', 1); hold('tDown', -1);
  for (const [id, key, v] of [['tGas', 'gas', 1], ['tBrake', 'brk', 1], ['tHand', 'hand', true]]) { const b = document.getElementById(id), set = (on) => { DRIVE.touch[key] = on ? v : typeof v === 'number' ? 0 : false; b.classList.toggle('lit', on); }; b.addEventListener('touchstart', (e) => { set(true); e.preventDefault(); e.stopPropagation(); }, { passive: false }); for (const q of ['touchend', 'touchcancel']) b.addEventListener(q, () => set(false)); }
  const tap = (id, fn) => document.getElementById(id).addEventListener('touchstart', (e) => { fn(e.currentTarget); e.preventDefault(); e.stopPropagation(); }, { passive: false });
  tap('tFlash', lightKey); tap('tView', nextView); tap('tSight', sightKey); tap('tWipe', wiperKey); tap('tSmoke', smokeKey); tap('tRadio', () => radioKey()); { const u = document.getElementById('use'); tap('use', () => { HOLD.finger = true; useIt('touch'); }); for (const q of ['touchend', 'touchcancel']) u.addEventListener(q, () => { HOLD.finger = false; }); u.addEventListener('mousedown', () => { HOLD.finger = true; if (USE.a?.hold) useIt('touch'); }); addEventListener('mouseup', () => { HOLD.finger = false; }); u.addEventListener('click', () => { if (!USE.a?.hold) useIt('touch'); }); } gunTouch(tap);
})();

// =====================================================================================
// UI — panel, HUD, zone names, toasts
// =====================================================================================
const $ = (id) => document.getElementById(id);
function togglePanel(force) { const p = $('panel'); const open = force ?? !p.classList.contains('open'); if (open) syncDebug(); p.classList.toggle('open', open); if (open && document.pointerLockElement) document.exitPointerLock(); }
let toastTimer = 0;
function showToast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1800); }
function fmtHour(h) { const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); const ap = hh < 12 ? 'AM' : 'PM'; const h12 = hh % 12 === 0 ? 12 : hh % 12; return `${h12}:${String(mm).padStart(2, '0')} ${ap}`; }
function saveSettings() { try { localStorage.setItem('alrgar.settings', JSON.stringify(SETTINGS)); } catch (e) {} }
function syncUI() {
  $('timeSlider').value = STATE.hour; $('timeVal').textContent = fmtHour(STATE.hour);
  $('rainSlider').value = STATE.rain; $('rainVal').textContent = Math.round(STATE.rain * 100) + '%';
  $('fogSlider').value = STATE.fogExtra; $('fogVal').textContent = Math.round(STATE.fogExtra * 100) + '%';
  $('clockRun').checked = STATE.clockRun; $('modeBtn').textContent = CAM.mode === 'walk' ? 'Free camera (N)' : 'Back on your feet (N)'; document.body.classList.toggle('fly', CAM.mode === 'fly');
  document.querySelectorAll('#shotList button').forEach((b) => b.classList.toggle('on', b.dataset.id === currentShot));
}
function initUI() {
  $('verLabel').textContent = BUILD;
  const sl = $('shotList'); SHOTS.forEach((s, i) => { const b = document.createElement('button'); b.className = 'sbtn'; b.dataset.id = s.id; b.textContent = `${i + 1}. ${s.name}`; b.onclick = () => { applyShot(s.id); if (IS_TOUCH) togglePanel(false); }; sl.appendChild(b); });
  $('timeSlider').oninput = (e) => { STATE.hour = +e.target.value; syncUI(); };
  $('rainSlider').oninput = (e) => { STATE.rain = +e.target.value; if (STATE.rain > 0.03) STATE.wet = Math.max(STATE.wet, 0.55 + STATE.rain * 0.6); syncUI(); };
  $('fogSlider').oninput = (e) => { STATE.fogExtra = +e.target.value; syncUI(); };
  $('clockRun').onchange = (e) => { STATE.clockRun = e.target.checked; };
  $('modeBtn').onclick = () => { CAM.mode = CAM.mode === 'walk' ? 'fly' : 'walk'; syncUI(); };
  $('viewBtn').onclick = nextView;
  $('photoBtn').onclick = () => { document.body.classList.add('photo'); togglePanel(false); showToast('Press P or tap twice to show the interface'); };
  canvasEl.addEventListener('dblclick', () => document.body.classList.remove('photo'));
  $('flashTog').onchange = (e) => setFlash(e.target.checked);
  initMenu(); initDebug(); initBoot(); $('panelClose').onclick = () => togglePanel(false);
  $('hint').textContent = IS_TOUCH ? 'Left thumb walks. Push past the outer ring and he runs. Right thumb looks round.' : 'Click to look · WASD walk · Shift run · F flashlight · V camera · J Ledger · Esc menu';
  syncUI();
}
// zone names, Rockstar style
const ZONES = [
  { name: 'Main Street', sub: 'Alrgar, Oregon', test: (p) => Math.abs(p.x) < 40 && p.z > -215 && p.z < 215 },
  { name: 'Highway 9', sub: 'Hollow Sound', test: (p) => Math.abs(p.x) < 40 && (p.z < -215 || p.z > 215) },
  { name: 'Hollow Pine Woods', sub: 'Alrgar Island', test: (p) => p.x < -60 },
  { name: 'Hollow Sound', sub: 'Alrgar Island', test: (p) => p.x > 200 },
  { name: 'Alrgar', sub: 'Hollow Sound, Oregon', test: () => true },
];
let zoneNow = null, zoneTimer = 0;
function updateZone(dt) {
  if (CAM.mode === 'fly' && camera.position.y > 40) return;
  const z = zoneFromRoads(ME);
  if (z && (!zoneNow || z.name !== zoneNow.name)) { zoneNow = z; $('zone1').textContent = z.name; $('zone2').textContent = z.sub; $('zone').classList.add('show'); zoneTimer = 4.5; }
  if (zoneTimer > 0) { zoneTimer -= dt; if (zoneTimer <= 0) $('zone').classList.remove('show'); }
}
const SPEED = { n: 0, ms: 0, js: 0, top: 0 };   // measured by the loop: pictures, the time they took, how much of it was the game's own calculating, the longest wait
function speedLine() { const S = SPEED, d = renderer.domElement; if (S.ms < 700) return; if (SETTINGS.showFps) $('fps').textContent = `${Math.round(1000 * S.n / S.ms)} fps · work ${(S.js / S.n).toFixed(0)} ms · longest ${S.top.toFixed(0)} ms · ${d.width}×${d.height}`; S.n = S.ms = S.js = S.top = 0; }
function updateHUD(dt) { gunHUD(); marksHUD();
  $('clock').textContent = `${dateLine(GAME.day)}  ·  ${fmtHour(STATE.hour)}`;
  if (STATE.clockRun) { $('timeSlider').value = STATE.hour; $('timeVal').textContent = fmtHour(STATE.hour); }
  speedLine();
  updateZone(dt); findUse(); subStep(dt); metersHUD(dt);
}
// film grain overlay for the loading screen
(function grainOverlay() { const c = $('grainOverlay'), g = c.getContext('2d'), img = g.createImageData(256, 256); for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); })();

// =====================================================================================
// THE COAST ROAD — the last kilometre of Highway 9 on the mainland: down along Hollow Sound, inland round a long right-hand bend, and out onto the Widow's Span (P1, 08qb_p1.js).
//   It is a road like any other (`coast` in ROAD_SPECS), but marked `late`: laid when the town was finished, so nothing in town moved because of it.
//   COAST.open: the bridge still takes traffic. Closed is how the island knows it: a fir and a barrier across the road, sawhorses and the cruiser in front of the bridge. coastSet(true) clears it all away.
//   loosely(id, fn): what fn builds into the town's buckets, meshes and colliders becomes a thing of its own that can be put away: GATES[id].show
// =====================================================================================
const COAST = { open: false, line: null, poles: [] };
const GATES = {};   // id -> { group, geos, cols, anchors, show }
function gateOf(id) { return GATES[id] ||= { group: new THREE.Group(), geos: [], anchors: [], show: true, x: 0, z: 0 }; }
function loosely(id, fn) {
  const G = gateOf(id), B = TOWN.b, was = {}, n0 = scene.children.length, c0 = COLLIDERS.length, a0 = LIGHTS.anchors.length; for (const k of Object.keys(B)) was[k] = B[k].geos.length; fn();
  for (const k of Object.keys(B)) { const L = B[k].geos.splice(was[k]); if (L.length) G.geos.push([k, L]); }
  for (const m of scene.children.slice(n0)) G.group.add(m); for (const c of COLLIDERS.slice(c0)) { const on = c.on; c.on = () => G.show && (!on || on()); } G.anchors.push(...LIGHTS.anchors.slice(a0)); if (!G.group.parent) scene.add(G.group);
}
function looseBuild(map) {   // from finishTown, once every material is there
  for (const G of Object.values(GATES)) { const paint = {}; for (const k of Object.keys(SOLID)) paint[k] = { geos: [] };
    for (const [k, L] of G.geos) { if (paint[k]) { paint[k].geos.push(...L); continue; } const b = new Bucket(k); b.geos = L; const m = b.build(map[k], { loose: true, shadow: !['signs', 'emissive', 'fluor', 'bulb'].includes(k) }); G.group.add(m); (G.mesh ||= {})[k] = m; }
    const s = solidBucket(paint); if (s.geos.length) G.group.add(s.build(MATS.solid, { loose: true })); G.geos = []; const box = new THREE.Box3().setFromObject(G.group), c = box.getCenter(new THREE.Vector3()); G.x = c.x; G.z = c.z; }
}
function gateStep() { for (const G of Object.values(GATES)) { const dx = G.x - camera.position.x, dz = G.z - camera.position.z; G.group.visible = G.show && dx * dx + dz * dz < 420 * 420; for (const a of G.anchors) a.mute = !G.show; } }
function coastSet(open) { COAST.open = open; for (const id of ['slide', 'shut']) if (GATES[id]) GATES[id].show = !open; if (GATES.lane) GATES.lane.show = open; checkBar(); }

// ---------------------------------------------------------------- where the road runs, for whoever has to keep away from it
function coastLine() { return COAST.line ||= (ROADS.find((r) => r.spec.id === 'coast') || { S: [] }).S.filter((_, i) => i % 6 === 0); }
function coastFar(x, z) {   // 0 on the road, 1 well away: the painted crowns of the far hills stop short of it
  let m = 1e9; for (const q of coastLine()) { const d = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z); if (d < m) m = d; } return smooth(16, 60, Math.sqrt(m));
}
const coastOpenSea = (s) => smooth(0.46, 0.56, fbm(s * 0.0085, 5.5, 2, 409) + 0.16 * smooth(250, 340, s) * smooth(640, 560, s) - 0.3 * smooth(210, 120, s) - 0.4 * smooth(600, 680, s));   // where the trees leave the water in sight

function coastDress() {   // from buildGreenery, after the last tree in town
  const R = ROADS.find((r) => r.spec.id === 'coast'); if (!R) return; const L = R.len, n0 = POLES.length;
  CLEARINGS.push({ f: (x, z, s) => { if (z < -1300 || z > -640 || x > 660) return false; let m = 1e9, b = null; for (const q of coastLine()) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < m) { m = d; b = q; } } if (!b || m > 70 * 70) return false; const side = (x - b.x) * -b.tz + (z - b.z) * b.tx; if (side < 0) return b.s > 350 && b.s < 416 && side > -17; return coastOpenSea(b.s) > 0.3 + 0.5 * vnoise(x * 0.11, z * 0.11, 17); } });
  roadsideDress(R, 4, L - 2, 977, 0, { late: true, rail: (sd, s) => sd > 0 || s > 560, tree: (sd, s) => (sd < 0 ? s < 352 || s > 424 : coastOpenSea(s) < 0.35) });
  polesAlong(R, -1, 46, 0); COAST.poles = POLES.splice(n0);   // no posters and no marks on these: the town's own poles keep theirs
  const at = (s, sd, off) => { const q = R.S[clamp(Math.round(s / 2), 0, R.S.length - 1)]; return [q.x - q.tz * sd * (3.7 + off), q.z + q.tx * sd * (3.7 + off), Math.atan2(q.tx, q.tz) + Math.PI]; }, sign = (s, w, h, uv, o = {}, sd = 1, off = 2.7) => { const p = at(s, sd, off); return signPost(p[0], p[1], p[2], w, h, uv, o); };
  sign(128, 0.75, 1.0, signUV('SPEED LIMIT', 'block', 0.75, '#f4f2ec', '#1a1a1a', '45'));
  sign(236, 2.7, 1.1, signUV('ALRGAR ISLAND', 'block', 2.7 / 1.1, '#1f5a3a', '#f0f0ea', "VIA WIDOW'S SPAN · 1"));
  sign(560, 0.9, 0.9, signUV('SLIDE', 'block', 1, '#e8c020', '#1a1a1a', 'AREA'), { diamond: true });
  sign(772, 0.9, 0.9, signUV('CURVE', 'block', 1, '#e8c020', '#1a1a1a', '25 M.P.H.'), { diamond: true });
  sign(690, 2.9, 1.2, signUV('BRIDGE MAY CLOSE', 'block', 2.9 / 1.2, '#e8c020', '#1a1a1a', 'IN HIGH WIND · LISTEN 88.1 FM'));
  // Clearwater has paid for a view of the Sound
  { const p = at(408, -1, 6.6), y = drawnHeight(p[0], p[1]), F = new Frame(p[0], y, p[1], p[2] - 0.32), w = 7.4, h = 3.3, y0 = 2.3; for (const x of [-2.9, -0.97, 0.97, 2.9]) { F.box('wood', x, (y0 + h) / 2 - 0.3, -0.2, 0.2, y0 + h + 0.6, 0.2, C(0x5a4a3a), 1); F.box('wood', x, 1.55, -1.05, 0.12, 4.3, 0.12, C(0x5a4a3a), 1, 0, 0.44); }
    F.box('wood', 0, y0 + h / 2, -0.06, w + 0.14, h + 0.14, 0.07, C(0x6a6458), 1); F.box('paintedMetal', 0, y0 + h / 2, -0.018, w, h, 0.02, C(0xc9d4d4), 1); F.sign(0, y0 + h / 2, 0.0, w, h, signUV('YOUR BEST SELF IS WAITING', 'serif', w / h, '#dfe9ea', '#2c5a6e', 'CLEARWATER FELLOWSHIP · ALRGAR ISLAND')); F.box('wood', 0, y0 - 0.16, 0.22, w + 0.3, 0.05, 0.5, C(0x6a5a48), 1); const q = F.P(0, 0, -0.2); COLLIDERS.push({ x0: q.x - 3.4, x1: q.x + 3.4, z0: q.z - 1.6, z1: q.z + 1.6 }); }
}
// ---------------------------------------------------------------- the checkpoint: shut (the cruiser across the lane) or open (across the other one)
const BARAT = { shut: null, open: null };
function checkBar() {   // the light bar goes with the car
  const F = COAST.open ? BARAT.open : BARAT.shut; if (!F || !CHECK.red) return; for (const [m, x] of [[CHECK.red, -0.32], [CHECK.blue, 0.32]]) { m.matrixAutoUpdate = true; m.position.copy(F.P(x, 1.52, -0.2)); m.rotation.set(0, F.ry, 0); m.scale.set(1, 1, 1); m.updateMatrix(); m.updateMatrixWorld(true); } CHECK.redA.pos.copy(F.P(-0.35, 1.8, -0.2)); CHECK.blueA.pos.copy(F.P(0.35, 1.8, -0.2));
}

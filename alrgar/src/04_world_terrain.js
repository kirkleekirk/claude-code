
// =====================================================================================
// WORLD — geometry helpers, terrain, water, roads, sidewalks
// =====================================================================================
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const linCol = (hex) => new THREE.Color(hex);

// Box with UVs in world units (tile = metres per texture repeat), 24 verts
function boxGeo(sx, sy, sz, tile = 1) {
  const hx = sx / 2, hy = sy / 2, hz = sz / 2, pos = [], nor = [], uv = [], idx = [];
  const face = (n, u, v, cu, cv) => { // n normal, u,v axes, cu,cv sizes along axes
    const base = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = [n[0] * hx + u[0] * a * cu / 2 + v[0] * b * cv / 2, n[1] * hy + u[1] * a * cu / 2 + v[1] * b * cv / 2, n[2] * hz + u[2] * a * cu / 2 + v[2] * b * cv / 2];
      pos.push(...p); nor.push(...n); uv.push((a * cu / 2) / tile, (b * cv / 2) / tile);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  face([1, 0, 0], [0, 0, -1], [0, 1, 0], sz, sy); face([-1, 0, 0], [0, 0, 1], [0, 1, 0], sz, sy);
  face([0, 1, 0], [1, 0, 0], [0, 0, -1], sx, sz); face([0, -1, 0], [1, 0, 0], [0, 0, 1], sx, sz);
  face([0, 0, 1], [1, 0, 0], [0, 1, 0], sx, sy); face([0, 0, -1], [-1, 0, 0], [0, 1, 0], sx, sy);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
function quadGeo(w, h, tile = 1, u0 = 0, v0 = 0, u1 = null, v1 = null) { // facing +Z, centred
  const g = new THREE.BufferGeometry(), hw = w / 2, hh = h / 2;
  const U0 = u1 === null ? -hw / tile : u0, U1 = u1 === null ? hw / tile : u1, V0 = v1 === null ? -hh / tile : v0, V1 = v1 === null ? hh / tile : v1;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([U0, V0, U1, V0, U1, V1, U0, V1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g;
}
function poleGeo(rTop, rBot, h, seg = 8, tile = 1, open = false) { // a round pole, post or log for the wood bucket: wrapped in the middle of the scan, there and back again, so it has no seam and none of the saw marks of the planks beside it
  const g = cylGeo(rTop, rBot, h, seg, tile, open), uv = g.attributes.uv, n = (seg + 1) * 2, folds = Math.max(1, Math.round(Math.PI * 2 * Math.max(rTop, rBot) / (0.84 * tile)));
  for (let i = 0; i < n; i++) { const a = (i % (seg + 1)) / seg * folds % 1; uv.setX(i, 0.3 + 0.42 * (1 - Math.abs(2 * a - 1))); }
  return g;
}
function cylGeo(rTop, rBot, h, seg = 8, tile = 1, open = false) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
  const uv = g.attributes.uv; const circ = Math.PI * 2 * Math.max(rTop, rBot);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ / tile, uv.getY(i) * h / tile);
  return g;
}
// flat ground pieces (PlaneGeometry/CircleGeometry, already rotated flat): UVs in world metres so the ground texture is never stretched across the whole patch
function planeUV(g, tile = 6) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / tile, p.getZ(i) / tile); return g; }
function setColor(g, c) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// Geometry bucket: collects transformed pieces with vertex colour, merges into one mesh
class Bucket {
  constructor(name) { this.name = name; this.geos = []; }
  add(geo, x = 0, y = 0, z = 0, ry = 0, color = null, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    setColor(g, color || _white);
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); g.applyMatrix4(_m4);
    this.geos.push(g); return g;
  }
  addMatrix(geo, matrix, color = null, keepColor = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!(keepColor && g.attributes.color)) setColor(g, color || _white);
    g.applyMatrix4(matrix); this.geos.push(g); return g;
  }
  boost(k) { for (const g of this.geos) { const c = g.attributes.color; if (!c) continue; for (let i = 0; i < c.array.length; i++) c.array[i] = Math.min(1, c.array[i] * k); } return this; }   // lift vertex colours (the texture is already dark)
  build(material, opt = {}) { return this.geos.length ? buildBucket(this, material, opt) : null; }   // see 03b_batch.js
}
const _white = new THREE.Color(1, 1, 1);

// ---------------------------------- terrain ----------------------------------
// Shoreline: x of the waterline as a function of z (coves, the cannery point, the bridge headland)
const SHORE_PTS = [[-1400, 300], [-900, 262], [-600, 240], [-500, 220], [-430, 200], [-360, 193], [-300, 197], [-230, 190], [-160, 201], [-90, 219], [-30, 229], [30, 215], [70, 188], [110, 177], [150, 182], [200, 187], [260, 179], [320, 199], [400, 228], [600, 262], [1400, 320]];
function shoreX(z) {
  let i = 0; while (i < SHORE_PTS.length - 2 && z > SHORE_PTS[i + 1][0]) i++;
  const [z0, x0] = SHORE_PTS[i], [z1, x1] = SHORE_PTS[i + 1];
  const t = smooth(0, 1, clamp((z - z0) / (z1 - z0), 0, 1));
  return lerp(x0, x1, t) + (fbm(z * 0.02, 3.3, 3, 71) - 0.5) * 14 + (fbm(z * 0.07, 9.1, 2, 72) - 0.5) * 5;
}
const CORE = { x: 46, z0: -222, z1: 222 }; // flat downtown
function coreMask(x, z) {
  const dx = Math.max(Math.abs(x) - CORE.x, 0), dz = Math.max(CORE.z0 - z, 0, z - CORE.z1); if (dx >= 34 || dz >= 34) return 0; if (dx === 0 && dz === 0) return 1;
  return 1 - smooth(0, 34, Math.sqrt(dx * dx + dz * dz));
}
function baseHeight(x, z) {
  // west: neighbourhood climbs gently toward the hills; beyond that the Hollow Pine ridges
  let h = 0;
  if (x < -40) h += Math.min(-x - 40, 210) * 0.07;
  h += smooth(-215, -720, x + (fbm(z * 0.004, 3.1, 3) - 0.5) * 170) * (58 + 120 * fbm(x * 0.0024 + 10, z * 0.0024, 4, 3));
  // north and south hills
  h += smooth(-560, -1150, z + (fbm(x * 0.003, 7.7, 3) - 0.5) * 220) * (55 + 95 * fbm(x * 0.003, z * 0.003 + 5, 4, 5));
  h += smooth(360, 900, z + (fbm(x * 0.003, 2.2, 3) - 0.5) * 160) * (35 + 70 * fbm(x * 0.003 + 3, z * 0.003, 4, 7));
  // east: slight rise to the bluff above the sound
  if (x > 30) h += smooth(30, 150, x) * (2.6 + fbm(x * 0.01, z * 0.01, 2, 73) * 1.6);
  // rolling ground and small detail outside the downtown core
  const core = coreMask(x, z);
  h += (1 - core) * ((fbm(x * 0.012, z * 0.012, 3, 9) - 0.5) * 6 + (fbm(x * 0.05, z * 0.05, 2, 11) - 0.5) * 1.4);
  h = lerp(h, -0.05, core);
  // shore profile: bluff, beach, underwater shelf
  const s = x - shoreX(z), bw = 12 + Math.max(0, h - 4) * 1.1;
  if (s > -bw) {
    const bluff = smooth(-bw, -3, s), beach = smooth(-3, 14, s), deep = smooth(14, 70, s);
    const rock = (fbm(x * 0.08, z * 0.08, 3, 74) - 0.5) * 1.4;
    h = lerp(h, -2.9 + rock * 0.6, bluff);
    h = lerp(h, -4.75, beach);
    h = lerp(h, -12, deep);
  }
  // the mainland across Hollow Sound: 300 m off at the Widow's Span, the water widening to the south-east
  const sm = x - mainlandX(z);
  if (sm > -70) { const land = 5.6 + smooth(24, 330, sm) * (10 + 26 * fbm(x * 0.004 + 9, z * 0.004, 3, 91)) + (fbm(x * 0.03, z * 0.03, 2, 92) - 0.5) * 1.4;
    const hm = sm < 0 ? lerp(-12, -2.9, smooth(-70, 0, sm)) : lerp(-2.9, land, smooth(1, 13, sm)); h = Math.max(h, hm);
    // wooded ridges behind the far shore, one behind another, with a notch where the highway goes through
    if (sm > 40) h += smooth(40, 430, sm) * Math.max(smooth(64, 250, Math.abs(z + 495)), smooth(800, 1050, x)) * (16 + 128 * smooth(0.3, 0.7, fbm(z * 0.0046 + 3, x * 0.0015, 3, 191))); }
  return h;
}
function mainlandX(z) { const u = (z + 470) / 15; return 520 + 1.35 * 15 * (u > 20 ? u : Math.log1p(Math.exp(u))) + (fbm(z * 0.006, 4.4, 2, 93) - 0.5) * 30; } // the coast bends round north of the bridge

// ---------------------------------- road network ----------------------------------
// style: main | hwy | rural | res | front | lane. Control points are smoothed with a centripetal Catmull-Rom spline.
const ROAD_SPECS = [
  { id: 'hwyN', name: 'Highway 9', style: 'hwy', half: 3.7, pts: [[0, -200], [0, -300], [4, -380], [22, -440], [70, -482], [140, -500], [206, -503]] },
  { id: 'hwyS', name: 'Highway 9', style: 'hwy', half: 3.7, pts: [[0, 200], [0, 255], [-6, 320], [-28, 400], [-62, 480], [-70, 560], [-50, 680], [-62, 840]] },
  { id: 'loop', name: 'Loop Road', style: 'rural', half: 3.3, pts: [[-4, 300], [-60, 292], [-140, 272], [-230, 226], [-310, 150], [-360, 60], [-372, -40], [-350, -160], [-290, -272], [-200, -352], [-110, -402], [-30, -430], [16, -437]] },
  // west side: two long streets along the hillside, the old numbered streets climbing to them, a lane, a court and a road over the ridge
  { id: 'hemlock', name: 'Hemlock Street', style: 'res', half: 3.15, pts: [[1, -296], [-26, -287], [-58, -263], [-78, -224], [-86, -150], [-91, -80], [-85, 0], [-94, 80], [-89, 150], [-80, 214], [-56, 262], [-30, 294]] },
  { id: 'cedar', name: 'Cedar Street', style: 'res', half: 3.0, pts: [[-74, -238], [-108, -230], [-144, -208], [-160, -142], [-154, -62], [-167, 22], [-160, 110], [-150, 190], [-129, 250], [-118, 279]] },
  { id: 'west1', name: '1st Street', style: 'res', half: 3.4, pts: [[-6, -140], [-48, -141], [-88, -139], [-124, -137], [-160, -136]] },
  { id: 'ridge', name: 'Ridge Road', style: 'rural', half: 3.0, pts: [[-160, -136], [-198, -150], [-236, -178], [-262, -214], [-304, -246]] },
  { id: 'west2', name: '2nd Street', style: 'res', half: 3.4, pts: [[-6, -70], [-50, -72], [-91, -67], [-126, -66], [-155, -60]] },
  { id: 'spruce', name: 'Spruce Lane', style: 'lane', half: 2.6, pts: [[-155, -60], [-198, -72], [-238, -90], [-266, -120]] },
  { id: 'west3', name: '3rd Street', style: 'res', half: 3.4, pts: [[-6, 0], [-46, 2], [-86, -1]] },
  { id: 'alder', name: 'Alder Court', style: 'lane', half: 2.8, pts: [[-167, 22], [-198, 30], [-226, 24], [-244, 10]], bulb: 9 },
  { id: 'west4', name: '4th Street', style: 'res', half: 3.4, pts: [[-6, 70], [-48, 69], [-94, 77], [-128, 86], [-160, 100]] },
  { id: 'west5', name: '5th Street', style: 'res', half: 3.4, pts: [[-6, 140], [-50, 142], [-89, 147], [-118, 165], [-149, 186]] },
  // east side: Water Street bends up to the bluff, a crescent, the waterfront, the harbor
  { id: 'water', name: 'Water Street', style: 'res', half: 3.15, pts: [[167, -262], [122, -252], [84, -234], [64, -200], [70, -160], [78, -100], [74, -40], [76, 20], [82, 80], [72, 150], [76, 210], [64, 263]] },
  { id: 'front', name: 'Front Street', style: 'front', half: 3.4, pts: [[140, -498], [150, -445], [164, -370], [170, -300], [162, -230], [172, -160], [190, -90], [196, -30], [186, 30], [160, 80], [148, 140], [158, 200], [150, 250], [120, 276]] },
  { id: 'harbor', name: 'Harbor Road', style: 'res', half: 3.3, pts: [[2, 258], [40, 262], [90, 268], [124, 278]] },
  { id: 'east1', name: '1st Street', style: 'res', half: 3.4, pts: [[6, -140], [40, -141], [74, -138], [118, -146], [150, -160], [171, -168]] },
  { id: 'east2', name: '2nd Street', style: 'res', half: 3.4, pts: [[6, -70], [42, -68], [77, -71]] },
  { id: 'sandpiper', name: 'Sandpiper Lane', style: 'lane', half: 2.8, pts: [[78, -112], [108, -110], [136, -92], [146, -62], [130, -38], [100, -31], [75, -34]] },
  { id: 'east3', name: '3rd Street', style: 'res', half: 3.4, pts: [[6, 0], [44, 1], [76, -1], [130, -8], [196, -16]] },
  { id: 'east4', name: '4th Street', style: 'res', half: 3.4, pts: [[6, 70], [44, 71], [82, 72]] },
  { id: 'east5', name: '5th Street', style: 'res', half: 3.4, pts: [[6, 140], [40, 141], [73, 139], [112, 146], [150, 140]] },
  { id: 'gus', name: 'Logging Spur 4', style: 'gravel', half: 2.2, bulb: 6, pts: [[-371.6, -6], [-381, 14], [-398, 34], [-418, 51], [-436, 69], [-451, 88], [-462.5, 110], [-468, 134], [-467.5, 160], [-469, 184], [-476, 203]],
    was: [[-371, -42], [-420, -38], [-470, -20], [-515, -8]] },   // was: where it ran before. The forest draws its trees from one long row of random numbers, so it still counts along the old line (occSettle puts things right afterwards)
  { id: 'hwyMain', name: 'Highway 9', style: 'hwy', half: 3.7, pts: [[545, -503], [600, -502.5], [662, -497], [740, -486]] },
  // late: laid after the town was finished. It counts for the ground, for walking and driving, but nothing in town rolls its dice again because of it (05ic_coast.js dresses it). joins: end to end with that road, one surface
  { id: 'coast', name: 'Highway 9', style: 'hwy', half: 3.7, late: true, joins: 'hwyMain', pts: [[556, -1236], [549, -1180], [560, -1112], [592, -1044], [612, -972], [600, -900], [570, -836], [560, -768], [582, -706], [632, -664], [694, -644], [750, -620], [794, -584], [818, -540], [812, -501], [780, -482.4], [740, -486]] },
];
const ROADS = []; // {spec, S: [{x,y,z,s,tx,tz}], len}
const ROAD_HASH = new Map(); const RH = 24;
function rkey(ix, iz) { return ix * 100003 + iz; }
function sampleRoad(spec) {
  const curve = new THREE.CatmullRomCurve3(spec.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const len = curve.getLength(), n = Math.max(2, Math.ceil(len / 2));
  const P = curve.getSpacedPoints(n);
  const S = P.map((p, i) => ({ x: p.x, z: p.z, y: 0, s: len * i / n }));
  for (const q of S) q.y = baseHeight(q.x, q.z);
  // smooth the profile so roads ride the land instead of every bump
  for (let pass = 0; pass < 3; pass++) {
    const Y = S.map((q) => q.y);
    for (let i = 0; i < S.length; i++) { let a = 0, w = 0; for (let k = -8; k <= 8; k++) { const j = clamp(i + k, 0, S.length - 1); const ww = 1 - Math.abs(k) / 9; a += Y[j] * ww; w += ww; } S[i].y = a / w; }
  }
  // the downtown stays dead flat
  for (const q of S) q.y = lerp(q.y, 0, coreMask(q.x, q.z));
  for (let i = 0; i < S.length; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; S[i].tx = tx / l; S[i].tz = tz / l; }
  return { spec, S, len };
}
function syncJunctions() { // roads meet at one height: minor roads bend their profiles to the road they join or cross
  const rank = roadRank;
  const order = ROADS.map((r, i) => [r, i]).sort((a, b) => rank(b[0]) - rank(a[0]) || a[1] - b[1]).map((a) => a[0]);
  const heightOn = (o, x, z) => { let best = 1e9, y = 0; for (let j = 0; j < o.S.length - 1; j++) { const a = o.S[j], b = o.S[j + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1; const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1); const d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z); if (d < best) { best = d; y = lerp(a.y, b.y, t); } } return { d: best, y }; };
  for (let oi = 1; oi < order.length; oi++) {
    const r = order[oi], S = r.S, delta = new Array(S.length).fill(NaN);
    for (let oj = 0; oj < oi; oj++) { const o = order[oj];
      let near = false; for (let i = 0; i < S.length && !near; i += 4) for (let j = 0; j < o.S.length; j += 4) if (Math.abs(S[i].x - o.S[j].x) + Math.abs(S[i].z - o.S[j].z) < 30) { near = true; break; }
      if (!near) continue;
      for (let i = 0; i < S.length; i++) { const h = heightOn(o, S[i].x, S[i].z); if (h.d < o.spec.half + 1.5) delta[i] = h.y - S[i].y; } }
    const C = []; for (let i = 0; i < S.length; i++) if (!isNaN(delta[i])) C.push(i);
    if (!C.length) continue;
    const out = S.map(() => 0), F = 32;
    for (let i = 0; i < S.length; i++) {
      if (!isNaN(delta[i])) { out[i] = delta[i]; continue; }
      let a = -1, b = -1; for (const c of C) { if (c < i) a = c; else { b = c; break; } }
      const da = a >= 0 ? delta[a] : 0, db = b >= 0 ? delta[b] : 0, sa = a >= 0 ? S[i].s - S[a].s : 1e9, sb = b >= 0 ? S[b].s - S[i].s : 1e9;
      if (a >= 0 && b >= 0 && sa + sb < 2 * F) out[i] = lerp(da, db, sa / (sa + sb));
      else out[i] = da * (1 - smooth(0, F, sa)) + db * (1 - smooth(0, F, sb));
    }
    for (let i = 0; i < S.length; i++) S[i].y += out[i];
  }
  for (const r of ROADS) { const o = r.spec.joins && ROADS.find((q) => q.spec.id === r.spec.joins); if (!o) continue; const L = o.S, e = L[L.length - 1], g = (e.y - L[L.length - 9].y) / (e.s - L[L.length - 9].s); for (const q of r.S) { const d = r.len - q.s; q.y = lerp(e.y + g * d, q.y, smooth(4, 80, d)); } Object.assign(r.S[r.S.length - 1], { x: e.x, z: e.z, y: e.y, tx: -e.tx, tz: -e.tz }); }   // end to end: the same height and the same slope
}
function buildRoadIndex() {
  ROADS.length = 0; ROAD_HASH.clear();
  for (const spec of ROAD_SPECS) ROADS.push(sampleRoad(spec));
  syncJunctions();
  ROADS.forEach((r, ri) => {
    for (let i = 0; i < r.S.length - 1; i++) {
      const a = r.S[i], b = r.S[i + 1], pad = r.spec.half + 9 + (r.spec.bulb || 0);
      const x0 = Math.floor((Math.min(a.x, b.x) - pad) / RH), x1 = Math.floor((Math.max(a.x, b.x) + pad) / RH), z0 = Math.floor((Math.min(a.z, b.z) - pad) / RH), z1 = Math.floor((Math.max(a.z, b.z) + pad) / RH);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const k = rkey(ix, iz); if (!ROAD_HASH.has(k)) ROAD_HASH.set(k, []); ROAD_HASH.get(k).push(ri, i); }
    }
  });
}
// nearest road to a point: {d, y, half, style, road, i, t}
const _rd = new Float64Array(4), _rdO = { road: null, i: 0 };   // what roadScan found: metres to the middle, height, half the width, how far along its piece; the road and the piece
function roadScan(x, z) {
  const O = _rdO, list = ROAD_HASH.get(rkey(Math.floor(x / RH), Math.floor(z / RH))); O.road = null; if (!list) return false; let over = Infinity;
  for (let k = 0; k < list.length; k += 2) {
    const r = ROADS[list[k]], i = list[k + 1], a = r.S[i], b = r.S[i + 1];
    const vx = b.x - a.x, vz = b.z - a.z, l2 = vx * vx + vz * vz || 1;
    const t = clamp(((x - a.x) * vx + (z - a.z) * vz) / l2, 0, 1), px = a.x + vx * t, pz = a.z + vz * t, d = Math.sqrt((x - px) * (x - px) + (z - pz) * (z - pz));
    if (r.spec.bulb && i >= r.S.length - 2 && t > 0.5) { const e = r.S[r.S.length - 1], db = Math.hypot(x - e.x, z - e.z); if (db < r.spec.bulb + 9) { if (db - r.spec.bulb < over) { over = db - r.spec.bulb; _rd[0] = db; _rd[1] = bulbAt(r, x, z).y; _rd[2] = r.spec.bulb; _rd[3] = t; O.road = r; O.i = i; } continue; } }
    const half = r.spec.half; if (d - half < over) { over = d - half; _rd[0] = d; _rd[1] = lerp(a.y, b.y, t); _rd[2] = half; _rd[3] = t; O.road = r; O.i = i; }
  }
  return O.road !== null;
}
function nearestRoad(x, z) { if (!roadScan(x, z)) return null; const r = _rdO.road; return { d: _rd[0], y: _rd[1], half: _rd[2], style: r.spec.style, road: r, i: _rdO.i, t: _rd[3] }; }
const roadUnder = (r) => { if (r.under === undefined) { r.under = 0; for (const o of ROADS) { if (o === r) break; if (roadRank(o) !== roadRank(r) || !o.S || !o.S.some((a) => r.S.some((b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < 8))) continue; r.under = Math.max(r.under, roadUnder(o) + 1); } } return r.under; };   // two streets of one kind meeting: how many lie over this one, so that their surfaces are never exactly level
const roadRank = (r) => ({ hwy: 4, front: 3, rural: 3, res: 2, lane: 1, gravel: 0 })[r.spec.style] ?? 1;
function bulbAt(r, x, z) {   // the turning circle at a road's end: level, but dipping to meet the road where it comes in. d: metres to the road's own centre line
  const S = r.S, e = S[S.length - 1]; let d = 99, y = e.y; for (let i = Math.max(0, S.length - 14); i < S.length - 1; i++) { const a = S[i], b = S[i + 1], vx = b.x - a.x, vz = b.z - a.z, t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1), q = Math.hypot(x - a.x - vx * t, z - a.z - vz * t); if (q < d) { d = q; y = lerp(a.y, b.y, t); } }
  const R = r.spec.bulb; return { d, y: lerp(e.y, y, smooth(R * 0.3, R, Math.hypot(x - e.x, z - e.z)) * (1 - smooth(r.spec.half, r.spec.half + 3.5, d))) };
}
function otherRoad(x, z, road, above = false) {   // metres to the edge of the nearest road that is not this one (negative: inside it); above: only roads that lie on top of it
  const list = ROAD_HASH.get(rkey(Math.floor(x / RH), Math.floor(z / RH))); let best = 99; if (!list) return best;
  for (let k = 0; k < list.length; k += 2) { const r = ROADS[list[k]], i = list[k + 1]; if (r === road || (r.spec.joins && r.spec.joins === road?.spec.id) || (road?.spec.joins && road.spec.joins === r.spec.id) || (above && (roadRank(r) < roadRank(road) || (roadRank(r) === roadRank(road) && ROADS.indexOf(r) > ROADS.indexOf(road))))) continue; const a = r.S[i], b = r.S[i + 1], vx = b.x - a.x, vz = b.z - a.z, t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1); best = Math.min(best, Math.hypot(x - a.x - vx * t, z - a.z - vz * t) - r.spec.half); }
  return best;
}
function terrainHeight(x, z) {
  let h = baseHeight(x, z);
  if (h < -3.5) return h;
  const n = nearestRoad(x, z); let roadW = 0;
  if (n) {
    const w = 1 - smooth(n.half + 1.2, n.half + 7.5, n.d); roadW = 1 - smooth(n.half + 1.2, n.half + 3.5, n.d);
    h = lerp(h, n.y - 0.12, w);
    if (n.style !== 'main' && coreMask(x, z) < 0.5) { const dd = n.d - n.half; h -= 0.45 * smooth(1.4, 2.4, dd) * (1 - smooth(2.8, 4.0, dd)) * (1 - coreMask(x, z)) * (1 - flatW(x, z)); }
  }
  for (const f of FLATS) { if (flatFar(f, x, z)) continue; const d = flatD(f, x, z); if (d < f.m) h = lerp(f.y, h, Math.max(smooth(0, f.m, d), roadW)); }
  return h;
}
// graded building sites: the land is levelled under and around a lot, then eases back into the slope
const FLATS = [];   // graded pads { cx, cz, w, d, m, y }, turned by an optional ry
function flatD(f, x, z) { let u = x - f.cx, v = z - f.cz; if (f.ry) { const c = f.c ?? (f.c = Math.cos(f.ry)), s = f.s ?? (f.s = Math.sin(f.ry)), a = u; u = a * c - v * s; v = a * s + v * c; } u = Math.max(0, Math.abs(u) - f.w / 2); v = Math.max(0, Math.abs(v) - f.d / 2); return Math.sqrt(u * u + v * v); }
const flatFar = (f, x, z) => { const u = x - f.cx, v = z - f.cz, R = f.R ?? (f.R = (f.w + f.d) / 2 + f.m + 1); return u > R || u < -R || v > R || v < -R; };   // too far off for this pad to matter
function addFlat(cx, cz, w, d, m = 10) { let s = 0, n = 0; for (let u = -w / 2; u <= w / 2; u += 2) for (let t = -d / 2; t <= d / 2; t += 2) { s += terrainHeight(cx + u, cz + t); n++; } const f = { cx, cz, w, d, m, y: s / n }; FLATS.push(f); return f.y; }
function flatW(x, z) { let w = 0; for (const f of FLATS) if (!flatFar(f, x, z)) w = Math.max(w, 1 - smooth(0, f.m, flatD(f, x, z))); return w; }
// platforms the walker can stand on (sidewalks, porches, decks): {x0,x1,z0,z1,y}
const PLATFORMS = [];
// oriented boxes: a collider or platform may carry {cx, cz, hx, hz, ry} (the box turned by ry like a Frame) next to its x0..z1 bounds, so buildings that follow a road at an angle can be solid
function inObb(o, x, z, r = 0) { const dx = x - o.cx, dz = z - o.cz, c = Math.cos(o.ry), s = Math.sin(o.ry), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= o.hx + r && Math.abs(lz) <= o.hz + r; }
const SURFACES = [];  // yards and lots for the sound of footsteps: {k, cx, cz, hx, hz, ry}
function surface(k, cx, cz, hx, hz, ry = 0) { SURFACES.push({ k, cx, cz, hx, hz, ry }); }
const COLLIDERS = []; // footprints {x0,x1,z0,z1} (axis-aligned, or with cx,cz,hx,hz,ry an oriented box whose bounds are x0..z1), optionally {on: () => bool} and {above: (x) => y}: only for eyes higher than that
const RAMPS = [];     // walkable surfaces whose height varies: {x0,x1,z0,z1, f(x, z) -> y} (bridge deck, ferry apron)
const NOTHING = [];
function atPlace(list, x, z) {   // the floors or ramps whose bounds reach into this 8 m square; new ones are sorted in as the list grows. Whoever shortens a list clears list.grid
  let G = list.grid; if (!G) G = list.grid = { n: 0, m: new Map() };
  while (G.n < list.length) { const p = list[G.n++]; for (let i = Math.floor(p.x0 / 8); i <= Math.floor(p.x1 / 8); i++) for (let j = Math.floor(p.z0 / 8); j <= Math.floor(p.z1 / 8); j++) { const k = i * 4096 + j, L = G.m.get(k); if (L) L.push(p); else G.m.set(k, [p]); } }
  return G.m.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || NOTHING;
}
function groundHeight(x, z, foot = Infinity) { // foot: the walker's current foot height, so a deck overhead isn't mistaken for the ground
  let h = drawnHeight(x, z);
  const n = roadScan(x, z), nr = _rdO.road, nd = _rd[0], ny = _rd[1], nh = _rd[2]; if (n && nd < nh) h = Math.max(h, ny + 0.05);
  else if (n && nr.spec.style !== 'gravel' && nd < nh + 1.55) { const e = nd - nh, g = h + 0.035, a = Math.min(ny + 0.015, Math.max(g, ny - 0.07)), b = Math.min(ny + 0.015, Math.max(g, ny - 0.75)); h = Math.max(h, e < 0.15 ? lerp(ny + 0.03, a, e / 0.15) : e < 0.8 ? lerp(a, b, (e - 0.15) / 0.65) : b); }   // the gravel verge, as buildShoulders lays it
  if (n && nr.spec.bulb) { const r = nr, e = r.S[r.S.length - 1], R = r.spec.bulb, d = Math.hypot(x - e.x, z - e.z); if (d < R + 1.5) { const b = bulbAt(r, x, z); h = Math.max(h, d < R ? b.y + 0.05 : b.y + 0.02 - 0.19 * smooth(R - 0.2, R + 1.5, d)); } }   // all of a turning circle, also the side where the road comes in
  { const az = Math.abs(z), ax = Math.abs(x); if (az < 216.6 && ax < 6.6) { const ms = WORLD.mainStreet, t = clamp((az - 204.5) / 12, 0, 1); if (ax < lerp(ms.roadHalf + 0.6, 3.55, t * t * (3 - 2 * t))) h = Math.max(h, 0.02); } }   // Main Street is laid flat, a little above the pressed ground
  for (const p of atPlace(PLATFORMS, x, z)) if (foot >= p.y - 1.3 && x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && (p.ry === undefined || inObb(p, x, z))) h = Math.max(h, p.y);
  for (const p of atPlace(RAMPS, x, z)) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) { const y = p.f(x, z); if (foot >= y - 1.3) h = Math.max(h, y); }
  return Math.max(h, WORLD.waterLevel - 0.3);
}
// kept for the forest and lighting code
function townMask(x, z) { return coreMask(x, z); }

// ---------------------------------- occupancy grid ----------------------------------
// Nothing may be placed on a road, on another building or in the water: every placer checks and marks this grid.
const OCC = { x0: -1000, z0: -1000, cs: 2, nx: 900, nz: 1000, a: null };
function occInit() { OCC.a = new Uint8Array(OCC.nx * OCC.nz); }
function occIdx(x, z) { const ix = Math.floor((x - OCC.x0) / OCC.cs), iz = Math.floor((z - OCC.z0) / OCC.cs); if (ix < 0 || iz < 0 || ix >= OCC.nx || iz >= OCC.nz) return -1; return iz * OCC.nx + ix; }
function occGet(x, z) { const i = occIdx(x, z); return i < 0 ? 255 : OCC.a[i]; }
function occDisk(x, z, r, v) { const c = OCC.cs; for (let dz = -r; dz <= r; dz += c) for (let dx = -r; dx <= r; dx += c) if (dx * dx + dz * dz <= r * r) { const i = occIdx(x + dx, z + dz); if (i >= 0 && OCC.a[i] < v) OCC.a[i] = v; } }
function occDiskFree(x, z, r) { const c = OCC.cs; for (let dz = -r; dz <= r; dz += c) for (let dx = -r; dx <= r; dx += c) if (dx * dx + dz * dz <= r * r) { const i = occIdx(x + dx, z + dz); if (i >= 0 && OCC.a[i]) return false; } return true; }
function occRectMax(cx, cz, w, d, ang) { // highest occupancy value inside an oriented rectangle
  const ca = Math.cos(ang), sa = Math.sin(ang), c = OCC.cs * 0.7; let mx = 0;
  for (let u = -w / 2; u <= w / 2; u += c) for (let t = -d / 2; t <= d / 2; t += c) { const i = occIdx(cx + u * ca + t * sa, cz - u * sa + t * ca); const v = i < 0 ? 255 : OCC.a[i]; if (v > mx) mx = v; }
  return mx;
}
function occMarkColliders() { for (const c of COLLIDERS) occRect((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, c.x1 - c.x0 + 2, c.z1 - c.z0 + 2, 0, 2); }
function occRect(cx, cz, w, d, ang, v, test = false) { // oriented rectangle, ang = rotation about Y
  const ca = Math.cos(ang), sa = Math.sin(ang), c = OCC.cs * 0.7;
  for (let u = -w / 2; u <= w / 2; u += c) for (let t = -d / 2; t <= d / 2; t += c) {
    const x = cx + u * ca + t * sa, z = cz - u * sa + t * ca, i = occIdx(x, z);
    if (test) { if (i < 0 || OCC.a[i]) return false; } else if (i >= 0 && OCC.a[i] < v) OCC.a[i] = v;
  }
  return true;
}
const oldLine = (spec) => { const c = new THREE.CatmullRomCurve3(spec.was.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.max(2, Math.ceil(c.getLength() / 2)); return c.getSpacedPoints(n); };
const offRoads = (x, z, m) => ROADS.every((r) => r.S.every((o) => Math.hypot(o.x - x, o.z - z) > r.spec.half + m));
function occSettle() {   // once the forest stands: free the old line, mark the new one
  occRuin(); for (const r of ROADS) if (r.spec.late) for (const q of r.S) occDisk(q.x, q.z, r.spec.half + 2.2, 1);
  for (const r of ROADS) { if (!r.spec.was) continue; const m = r.spec.half + 1.5; for (const q of oldLine(r.spec)) for (let u = -m; u <= m; u += 1) for (let v = -m; v <= m; v += 1) { const i = occIdx(q.x + u, q.z + v), n = nearestRoad(q.x + u, q.z + v); if (i >= 0 && OCC.a[i] === 1 && (!n || n.d > n.half + 2.2)) OCC.a[i] = 0; } for (const q of r.S) occDisk(q.x, q.z, m, 1); if (r.spec.bulb) { const e = r.S[r.S.length - 1]; occDisk(e.x, e.z, r.spec.bulb + 1.5, 1); } }
  if (CABIN.F) { const s = SITES.find((o) => o.name === 'cabin'); occRect(s.cx, s.cz, s.hx * 2, s.hz * 2, s.ry, 2); for (const c of CABIN.keep) if (!nearestRoad(c.cx, c.cz) || nearestRoad(c.cx, c.cz).d > 4) occRect(c.cx, c.cz, c.hx * 2, c.hz * 2, c.ry, 2); for (const p of CABIN.path) occDisk(p.x, p.z, 1.2, 4); }
}
function occMarkRoads() {
  for (const r of ROADS) { if (r.spec.late) continue; const m = r.spec.half + (r.spec.style === 'gravel' ? 1.5 : 2.2); for (const q of r.spec.was ? oldLine(r.spec) : r.S) occDisk(q.x, q.z, m, 1); if (r.spec.bulb && !r.spec.was) { const e = r.S[r.S.length - 1]; occDisk(e.x, e.z, r.spec.bulb + 2.2, 1); } }
  // Main Street with sidewalks
  occRect(0, 0, 20, 420, 0, 1);
  // water
  for (let iz = 0; iz < OCC.nz; iz += 1) { const z = OCC.z0 + (iz + 0.5) * OCC.cs, sx = shoreX(z) - 9, mx = mainlandX(z) + 6 + (fbm(z * 0.05, 7.7, 2, 95) - 0.5) * 18; for (let ix = 0; ix < OCC.nx; ix++) { const x = OCC.x0 + (ix + 0.5) * OCC.cs; if (x > sx && x < mx) OCC.a[iz * OCC.nx + ix] = 3; } }
}

// The ground mesh only knows its corners, so between them it can bulge up through a road or a floor (most of all on phones, with their wider cells): press those cells down until everything lies clear on top
function pressGround(pos, seg, x0, z0, cs, rows = seg) {
  const at = (i, j) => j * (seg + 1) + i, x1 = x0 + seg * cs, z1 = z0 + rows * cs, P3 = [], add = (x, z, y) => { if (x > x0 && z > z0 && x < x1 && z < z1) P3.push(x, z, y); };
  for (const r of ROADS) { for (let k = 0; k < r.S.length; k++) { const a = r.S[k], b = r.S[Math.min(k + 1, r.S.length - 1)]; for (const t of [0, 0.5]) for (let l = -1.06; l < 1.07; l += 0.265) add(lerp(a.x, b.x, t) - a.tz * l * r.spec.half, lerp(a.z, b.z, t) + a.tx * l * r.spec.half, lerp(a.y, b.y, t) - 0.05); }
    if (r.spec.bulb) { const e = r.S[r.S.length - 1], R = r.spec.bulb + 0.3; for (let u = -R; u <= R; u += 0.8) for (let v = -R; v <= R; v += 0.8) if (u * u + v * v < R * R) add(e.x + u, e.z + v, bulbAt(r, e.x + u, e.z + v).y - 0.05); } }
  const roads = P3.length;
  for (const p of PLATFORMS) { const w = p.x1 - p.x0, d = p.z1 - p.z0; if (w * d < 2.5 || w * d > 6000) continue; const nx = Math.ceil(w / 0.9), nz = Math.ceil(d / 0.9); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = lerp(p.x0, p.x1, i / nx), z = lerp(p.z0, p.z1, j / nz); if (p.ry === undefined || inObb(p, x, z)) add(x, z, p.y - 0.07); } }
  for (let pass = 0; pass < 8; pass++) { let n = 0;
    for (let k = 0; k < P3.length; k += 3) { const fx = (P3[k] - x0) / cs, fz = (P3[k + 1] - z0) / cs, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, low = u + v <= 1;
      const A = low ? at(ix, iz) : at(ix + 1, iz + 1), B = at(ix + 1, iz), C = at(ix, iz + 1), wb = low ? u : 1 - v, wc = low ? v : 1 - u, wa = 1 - wb - wc, d = pos.getY(A) * wa + pos.getY(B) * wb + pos.getY(C) * wc - P3[k + 2]; if (d <= 0.001 || (k >= roads && d > 1.4)) continue;   // (more than that and it is a cellar, not a floor)
      const q = (d + 0.004) / (wa * wa + wb * wb + wc * wc); pos.setY(A, pos.getY(A) - q * wa); pos.setY(B, pos.getY(B) - q * wb); pos.setY(C, pos.getY(C) - q * wc); n++; }
    if (!n) break; }
}
function terrainGrid(size, seg, cx, cz, holeFn, colorFn, rows = seg) {   // rows: another number of cells from north to south
  const deep = size * rows / seg, g = new THREE.PlaneGeometry(size, deep, seg, rows); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, uv = g.attributes.uv, n = pos.count;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz; let h = terrainHeight(x, z);
    if (holeFn && holeFn(x, z)) h -= 14;
    pos.setXYZ(i, x, h, z); uv.setXY(i, x / 6, z / 6);
  }
  if (!holeFn) pressGround(pos, seg, cx - size / 2, cz - deep / 2, size / seg, rows);
  g.computeVertexNormals();
  const nor = g.attributes.normal, colArr = new Float32Array(n * 3), c = new THREE.Color(), mix = SCAN.grass ? new Uint8Array(n * 4) : null, w = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) { colorFn(pos.getX(i), pos.getY(i), pos.getZ(i), 1 - nor.getY(i), c, w); colArr[i * 3] = c.r; colArr[i * 3 + 1] = c.g; colArr[i * 3 + 2] = c.b; if (mix) for (let k = 0; k < 4; k++) mix[i * 4 + k] = clamp(w[k], 0, 1) * 255; }
  g.setAttribute('color', new THREE.BufferAttribute(colArr, 3)); if (mix) g.setAttribute('aMix', new THREE.BufferAttribute(mix, 4, true));
  return g;
}
// Lawns laid over a graded lot: the same grass, moss and bare earth as the terrain. g is in world coordinates (or give the matrix that takes it there); worn: 0 kept .. 1 trodden out
let _lawnMat = null;
function lawnMat() { return _lawnMat || (_lawnMat = wetMat({ tex: TEX.ground, vcol: true, splat: true, puddles: 0.1, wetDark: 0.72, wetRough: 0.86, wetReflect: 0.04, normalScale: SCAN.grass ? 1.1 : 0.8, envI: 0.55, polygonOffset: true })); }
function lawnAttrs(g, M = null, worn = 0.3) {
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), w = new Float32Array(n * 4), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); if (M) v.applyMatrix4(M); const q = fbm(v.x * 0.11, v.z * 0.11, 3, 22), k = (SCAN.grass ? 1 : 0.35) * (0.82 + 0.4 * fbm(v.x * 0.13 + 3, v.z * 0.13, 2, 25)), dry = smooth(0.5, 0.8, fbm(v.x * 0.08 + 11, v.z * 0.08, 2, 26)); w[i * 4] = worn * smooth(0.42, 0.7, q); c[i * 3] = k * (1 + 0.2 * dry); c[i * 3 + 1] = k * (1 + 0.08 * dry); c[i * 3 + 2] = k * (1 - 0.1 * dry); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aMix', new THREE.BufferAttribute(w, 4)); return g;
}
function lawnPatch(cx, y, cz, w, d, ry = 0, worn = 0.3) { const g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / 1.5)), Math.max(1, Math.round(d / 1.5))); g.rotateX(-Math.PI / 2); g.rotateY(ry); g.translate(cx, y, cz); planeUV(g); addStatic(lawnAttrs(g, null, worn), lawnMat()); const s = Math.abs(Math.sin(ry)) > 0.7, hx = (s ? d : w) / 2, hz = (s ? w : d) / 2; LAWNS.push({ x0: cx - hx + 0.15, x1: cx + hx - 0.15, z0: cz - hz + 0.15, z1: cz + hz - 0.15, y: () => y }); }
function edgeStrip(g, half) { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = half - Math.abs(p.getX(i)); g.setAttribute('aEdge', new THREE.BufferAttribute(a, 1)); return g; }   // a strip along local z, for frayed materials
const TERRA = { mix: null, grid: null, land: null, south: null, base: { x0: -2100, z0: -1920, cs: 12.5, n: 288, p: null } };
// the ground as it is drawn: the height on the detailed terrain mesh (its cells are 3 m, 4.5 m on phones), which is what verges, plants and litter have to lie on
function gridNode(G, i, j) {   // before the mesh exists its corners are worked out one by one and remembered, until another pad is graded
  if (!G.memo || G.pads !== FLATS.length) { G.memo ||= new Float64Array((G.n + 1) * ((G.m ?? G.n) + 1)); G.memo.fill(NaN); G.pads = FLATS.length; }
  const k = j * (G.n + 1) + i, h = G.memo[k]; return h === h ? h : (G.memo[k] = terrainHeight(G.x0 + i * G.cs, G.z0 + j * G.cs));
}
function gridHeight(G, x, z) {   // the height of one ground mesh at a point, exactly as its triangles run; null outside it
  const fx = (x - G.x0) / G.cs, fz = (z - G.z0) / G.cs; if (fx < 0 || fz < 0 || fx >= G.n || fz >= (G.m ?? G.n)) return null;
  const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, P = G.p, o = (iz * (G.n + 1) + ix) * 3 + 1, q = o + (G.n + 1) * 3, h10 = P ? P[o + 3] : gridNode(G, ix + 1, iz), h01 = P ? P[q] : gridNode(G, ix, iz + 1); if (u + v <= 1) { const h = P ? P[o] : gridNode(G, ix, iz); return h + (h10 - h) * u + (h01 - h) * v; } const h = P ? P[q + 3] : gridNode(G, ix + 1, iz + 1); return h + (h01 - h) * (1 - u) + (h10 - h) * (1 - v);
}
function southPatch() { const cs = P().tex >= 1024 ? 3 : 4.5; return { x0: -750 + cs * Math.round(528 / cs), z0: 560, cs, n: 324 / cs, p: null }; }   // the last of Highway 9, south of the town grid and flush with its edge
function landPatch() { const big = P().tex >= 1024, cs = big ? 3 : 300 / 72, k = big ? 230 : 166, n = big ? 116 : 84; return { x0: 512, z0: -650 - k * cs, cs, n, m: k + n, p: null }; }   // the mainland: the landing of the bridge and the coast road north of it
function drawnHeight(x, z) {   // the town grid, then the mainland patch, then the coarse grid around both; where two overlap, the one on top
  const G = TERRA.grid || (TERRA.grid = { x0: -750, z0: -700, cs: P().tex >= 1024 ? 3 : 4.5, n: P().tex >= 1024 ? 420 : 280, p: null }); let h = gridHeight(G, x, z);
  if (h !== null && (!TERRA.base.p || (x > G.x0 + 22 && z > G.z0 + 22 && x < G.x0 + G.n * G.cs - 22 && z < G.z0 + G.n * G.cs - 22))) return h;
  if (!TERRA.land) TERRA.land = landPatch();
  if (!TERRA.south) TERRA.south = southPatch();
  for (const L of [TERRA.land, TERRA.south, TERRA.base]) { const g = gridHeight(L, x, z); if (g === null) continue; if (h === null || g > h) h = g; if (!TERRA.base.p) break; }
  return h === null ? terrainHeight(x, z) : h;
}
// gravel shoulders: from under the asphalt out onto the verge, lying on the ground as drawn, with a loose outer edge
function buildShoulders() {
  for (const r of ROADS) { if (r.spec.style === 'gravel') continue; const half = r.spec.half, S = r.S, L = [half - 0.4, half + 0.15, half + 0.8, half + 1.65];
    for (const sd of [-1, 1]) { const pos = [], nor = [], uv = [], ed = [], idx = [], hid = [], ruv = [];
      S.forEach((p, i) => { let under = true; L.forEach((l, k) => { const x = p.x - p.tz * sd * l, z = p.z + p.tx * sd * l, gap = otherRoad(x, z, r), g = drawnHeight(x, z) + 0.035, y = k === 0 ? p.y + 0.015 : Math.min(p.y + 0.015, k === 1 ? Math.max(g, p.y - 0.07) : Math.max(g, p.y - 0.75)); if (gap > -0.3) under = false; pos.push(x, y, z); nor.push(0, 1, 0); uv.push(x / 2.5, z / 2.5); ruv.push(l, p.s, 1); ed.push(half + 1.65 - l); }); hid.push(under); });
      for (let i = 0; i < S.length - 1; i++) if (!(hid[i] && hid[i + 1])) for (let k = 0; k < 3; k++) { const b = i * 4 + k; sd > 0 ? idx.push(b, b + 4, b + 1, b + 1, b + 4, b + 5) : idx.push(b, b + 1, b + 4, b + 1, b + 5, b + 4); }
      const g = new THREE.BufferGeometry(); for (const [n, a, m] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['roadUV', ruv, 3], ['aEdge', ed, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, m)); g.setIndex(idx); if (!idx.length) continue;
      const A = new THREE.Vector3(...pos.slice(idx[0] * 3, idx[0] * 3 + 3)), B = new THREE.Vector3(...pos.slice(idx[1] * 3, idx[1] * 3 + 3)), D = new THREE.Vector3(...pos.slice(idx[2] * 3, idx[2] * 3 + 3)); if (B.sub(A).cross(D.sub(A)).y < 0) g.setIndex(idx.map((v, i) => (i % 3 === 1 ? idx[i + 1] : i % 3 === 2 ? idx[i - 1] : v))); g.computeVertexNormals(); addStatic(g, MATS.shoulder); } }
}
const UNDERS = [];   // the dark below decks and floors on piles: { x0, x1, z0, z1, y or f(x) }
function underShade(x, z, h) {   // how much of the sky is left there: 1 in the open, a quarter well in under a low deck
  let s = 0; for (const u of UNDERS) { const y = u.f ? u.f(x) : u.y; if (h > y - 0.05 || x < u.x0 - 9 || x > u.x1 + 9) continue; const d = Math.min(x - u.x0, u.x1 - x, z - u.z0, u.z1 - z), H = Math.max(0.6, y - h); s = Math.max(s, smooth(-0.5 * H, 1.4 * H, d)); } return 1 - 0.76 * s;
}
const MEADOWS = [];   // mown places that are not town: { x0, x1, z0, z1, f(x, z) -> 0..1 }
const meadowAt = (x, z) => { let m = 0; for (const o of MEADOWS) if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) m = Math.max(m, o.f(x, z)); return m; };
const LAWNS = [];   // mix(x, h, z, slope, colour, weights): the ground's make-up at a spot; LAWNS: { x0, x1, z0, z1, y(x, z) } grass laid over a graded lot
function buildTerrain() {
  const cMoss = linCol(0x6f7848), cDuff = linCol(0x7a6a4c), cRock = linCol(0x6f6c66), cSand = linCol(0x8f8878), cWetSand = linCol(0x5f5a50), cVerge = linCol(0x66783e), cLawn = linCol(0x5c7634), cLawn2 = linCol(0x7a7a44), cGravel = linCol(0x8a857a), cDry = linCol(0x8e8450);
  // with the scans: what the ground is made of here (forest floor, gravel, beach, rock; the rest is grass) and a light tint
  const mixFn = (x, h, z, slope, c, w) => {
    const nr = nearestRoad(x, z), lawn = clamp(Math.max(openAt(x, z), coreMask(x, z) * 0.9, meadowAt(x, z)), 0, 1), s = Math.min(x - shoreX(z), mainlandX(z) - x), patch = fbm(x * 0.05, z * 0.05, 3, 22), big = fbm(x * 0.017, z * 0.017, 2, 21);
    w[0] = clamp((1 - lawn) * (0.35 + 1.1 * smooth(0.3, 0.6, big)) + lawn * 0.55 * smooth(0.56, 0.74, patch), 0, 1);
    const spur = nr && nr.road.spec.was ? 1 - smooth(9, 22, nr.d) : 0; w[1] = nr ? (1 - smooth(nr.half + 0.9, nr.half + 2.6 + (patch - 0.5) * 2.4, nr.d)) * (1 - 0.86 * spur) : 0; if (spur > 0) w[0] = lerp(w[0], 0.55 + 0.45 * smooth(0.35, 0.6, patch), spur);
    w[2] = smooth(-5, 0.5, s); w[3] = smooth(0.2, 0.42, slope) * (1 - 0.6 * w[2]);
    const v = 0.8 + 0.42 * fbm(x * 0.13 + 3, z * 0.13, 2, 25), dry = smooth(0.5, 0.8, fbm(x * 0.08 + 11, z * 0.08, 2, 26)) * lawn, wet = smooth(3, 11, s);
    c.setRGB(v * (1 + 0.26 * dry), v * (1 + 0.1 * dry), v * (1 - 0.1 * dry)); const rough = lawn > 0.4 || s < -5 && s > -32 ? roughAt(x, z) : 0; if (rough > 0) { c.r *= 1 + 0.42 * rough; c.g *= 1 + 0.13 * rough; c.b *= 1 - 0.16 * rough; w[0] = Math.max(w[0], rough * 0.6 * smooth(0.36, 0.6, fbm(x * 0.11 + 7, z * 0.11, 2, 92))); }   // unmown: bleached, with last year's thatch showing
    if (wet > 0) c.multiplyScalar(1 - 0.42 * wet);
    const canopy = smooth(0.35, 0.75, 1 - lawn) * (nr ? smooth(nr.half + 3, nr.half + 13, nr.d) : 1) * (1 - smooth(-16, -5, s)); if (spur > 0) w[3] *= 1 - 0.6 * spur; c.multiplyScalar(1 - 0.46 * Math.max(canopy, spur * 0.7));   // it is dark under the firs
    const bank = smooth(-19, -14, s) * (1 - smooth(-5.5, -2.5, s)); if (bank > 0) { w[0] = lerp(w[0], smooth(0.4, 0.62, fbm(x * 0.21, z * 0.21 + h * 0.3, 2, 27)), bank); w[3] = lerp(w[3], smooth(0.56, 0.7, fbm(x * 0.11 + 5, z * 0.11, 2, 28)), bank * 0.85); c.multiplyScalar(lerp(1, 0.8, bank)); }   // the cut bank above the beach: grass, bare earth and rock in patches
    const far = x - mainlandX(z), out = Math.max(far > 20 ? Math.max(smooth(985, 1040, x) * smooth(20, 40, far), smooth(30, 90, far) * smooth(66, 110, Math.abs(z + 495))) : 0, smooth(-1480, -1530, x), smooth(-1580, -1630, z), smooth(1080, 1130, z)) * coastFar(x, z); if (out > 0) { w[0] = lerp(w[0], 0, out); w[3] *= 1 - out; c.r = lerp(c.r, 0.2, out); c.g = lerp(c.g, 0.27, out); c.b = lerp(c.b, 0.2, out); }   // past the last tree the hills are still wooded: seen from up here, all crowns
    const u = underShade(x, z, h); if (u < 1) { c.multiplyScalar(u); w[0] = Math.max(w[0], Math.min(1, 1.6 * (1 - u)) * (1 - w[2])); }   // and bare under a floor
  };
  TERRA.mix = mixFn;
  const colorFn = (x, h, z, slope, c, w) => {
    if (SCAN.grass) return mixFn(x, h, z, slope, c, w);
    const t = fbm(x * 0.02, z * 0.02, 3, 21);
    c.copy(cMoss).lerp(cDuff, smooth(0.35, 0.7, t));
    const nr = nearestRoad(x, z); const near = nr ? 1 - smooth(nr.half + 0.3, nr.half + 2.2, nr.d) : 0;
    const lawn = Math.max(openAt(x, z), coreMask(x, z) * 0.5, meadowAt(x, z)); c.lerp(cLawn, lawn * (0.55 + 0.45 * smooth(0.3, 0.6, fbm(x * 0.05, z * 0.05, 2, 22)))); c.lerp(cLawn2, lawn * smooth(0.55, 0.75, fbm(x * 0.09 + 4, z * 0.09, 2, 23)) * 0.6);
    c.lerp(cVerge, coreMask(x, z) * 0.6);
    c.lerp(cGravel, near * 0.85);
    c.lerp(cRock, smooth(0.22, 0.5, slope));
    c.multiplyScalar(0.86 + 0.3 * fbm(x * 0.13 + 3, z * 0.13, 2, 25)).lerp(cDry, smooth(0.56, 0.8, fbm(x * 0.08 + 11, z * 0.08, 2, 26)) * 0.4 * (1 - smooth(0.2, 0.45, slope)));   // mid-scale patchiness: lighter dry grass, darker damp hollows
    const s = Math.min(x - shoreX(z), mainlandX(z) - x); c.lerp(cSand, smooth(-4, 1, s)); c.lerp(cWetSand, smooth(6, 13, s)); // whichever shore is nearer: the island's or the mainland's
    c.multiplyScalar(underShade(x, z, h));
  };
  const mat = wetMat({ tex: TEX.ground, vcol: true, splat: true, puddles: 0.1, wetDark: 0.72, wetRough: 0.86, wetReflect: 0.04, normalScale: SCAN.grass ? 1.1 : 0.8, envI: 0.55 });
  // detailed town grid (3 m), base grid (12.5 m), horizon ring (80 m); each sinks where a finer one exists
  const dS = P().tex >= 1024 ? 1260 : 1260, dSeg = P().tex >= 1024 ? 420 : 280, dcx = -120, dcz = -70;
  const inD = (x, z) => Math.abs(x - dcx) < dS / 2 - 8 && Math.abs(z - dcz) < dS / 2 - 8;
  { const g = terrainGrid(dS, dSeg, dcx, dcz, null, colorFn); TERRA.grid = { x0: dcx - dS / 2, z0: dcz - dS / 2, cs: dS / dSeg, n: dSeg, p: g.attributes.position.array.slice() }; chunkIndexed(g, mat, 45, { name: 'terrain' }); buildShoulders(); }
  // the mainland landing across the Widow's Span gets its own fine patch
  const la = landPatch(), inM = (x, z) => x > la.x0 + 8 && x < la.x0 + la.n * la.cs - 8 && z > la.z0 + 8 && z < la.z0 + la.m * la.cs - 8;
  { const g = terrainGrid(la.n * la.cs, la.n, la.x0 + la.n * la.cs / 2, la.z0 + la.m * la.cs / 2, null, colorFn, la.m); TERRA.land = { ...la, p: g.attributes.position.array.slice() }; chunkIndexed(g, mat, 100, { name: 'terrain' }); }
  const so = southPatch(), sS = so.cs * so.n, inS = (x, z) => x > so.x0 + 8 && x < so.x0 + sS - 8 && z > so.z0 - 12 && z < so.z0 + sS - 8;
  { const g = terrainGrid(sS, so.n, so.x0 + sS / 2, so.z0 + sS / 2, null, colorFn); TERRA.south = { ...so, p: g.attributes.position.array.slice() }; chunkIndexed(g, mat, 100, { name: 'terrain' }); }
  const bS = 3600, bcx = -300, bcz = -120;
  const inB = (x, z) => Math.abs(x - bcx) < bS / 2 - 30 && Math.abs(z - bcz) < bS / 2 - 30;
  const sunk = (x, z) => inD(x, z) || inM(x, z) || inS(x, z);
  { const g = terrainGrid(bS, 288, bcx, bcz, sunk, colorFn); TERRA.base = { x0: bcx - bS / 2, z0: bcz - bS / 2, cs: bS / 288, n: 288, p: g.attributes.position.array.slice() }; chunkIndexed(g, mat, 260, { name: 'terrain', skip: sunk }); }
  chunkIndexed(terrainGrid(14000, 170, bcx, bcz, inB, colorFn), mat, 1200, { name: 'terrain', skip: inB, receive: false });
  buildKettle();
}

// ---------------------------------- water ----------------------------------
function buildWater() {
  const S = 512, h = noiseTile(S, 8, 4, 515, 1.5); const hg = h.getContext('2d'); tileDraw(hg, NZ.fine, S, 4, 0.5, 'overlay');
  const nrm = toTex(normalFromHeight(h, 2.2));
  const mat = new THREE.MeshStandardMaterial({ color: 0x0a1515, roughness: 0.07, metalness: 0.0, normalMap: nrm, envMapIntensity: 1.0 });
  mat.normalScale.set(0.5, 0.5);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uRain = U.rain; sh.uniforms.uNoise = U.noise;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform float uRain; uniform sampler2D uNoise;\n${RIPPLE_GLSL.replace(/RIPPLE_LAYERS/g, '1')}`)
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `
        vec3 mapN = normalize( ( texture2D( normalMap, vNormalMapUv + vec2( uTime * 0.006, uTime * 0.002 ) ).xyz * 2.0 - 1.0 ) + ( texture2D( normalMap, vNormalMapUv * 1.9 - vec2( uTime * 0.004, - uTime * 0.007 ) ).xyz * 2.0 - 1.0 ) );
        vec2 rgw = rainRipples( vNormalMapUv * 14.0, uTime ) * uRain; mapN.xy += rgw * 0.9;`);
  };
  // a grid, fine along the town: two triangles twelve kilometres long are not flat enough for the depth buffer, and the sea crept up the beach
  const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / n), gx = [...span(-3500, -1000, 2), ...span(-1000, 0, 4), ...span(0, 450, 15), ...span(450, 1000, 5), ...span(1000, 3000, 4), 3000, 5000, 8500], gz = [-6000, -4000, -2500, ...span(-1500, -700, 6), ...span(-700, 700, 35), ...span(700, 1500, 6), 1500, 2500, 4000, 6000];
  const g = new THREE.PlaneGeometry(1, 1, gx.length - 1, gz.length - 1); g.rotateX(-Math.PI / 2); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, gx[i % gx.length], 0, gz[Math.floor(i / gx.length)]); }
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, gx[i % gx.length] / 18, -gz[Math.floor(i / gx.length)] / 18);
  const m = new THREE.Mesh(g, mat); m.position.set(0, WORLD.waterLevel, 0); m.receiveShadow = true; scene.add(m);
}

// ---------------------------------- roads ----------------------------------
// centre line given as [{x,z}] points; returns a ribbon geometry with world UVs + roadUV(lateral m, along m)
function roadGeo(pts, half, { y = 0.02, follow = false, tile = 4, step = 2 } = {}) {
  // resample along polyline
  const P2 = []; let along = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) { const t = k / n; P2.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), s: along + L * t }); }
    along += L;
  }
  const last = pts[pts.length - 1]; P2.push({ x: last.x, z: last.z, s: along });
  const pos = [], nor = [], uv = [], ruv = [], idx = [];
  for (let i = 0; i < P2.length; i++) {
    const p = P2[i], q = P2[Math.min(i + 1, P2.length - 1)], o = P2[Math.max(i - 1, 0)];
    let tx = q.x - o.x, tz = q.z - o.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz, nz = tx; // left normal
    for (const side of [-1, 1]) {
      const x = p.x + nx * half * side, z = p.z + nz * half * side;
      const yy = follow ? terrainHeight(p.x, p.z) + y : y;
      pos.push(x, yy, z); nor.push(0, 1, 0); uv.push(x / tile, z / tile); ruv.push(half * side, p.s, 1);
    }
    if (i < P2.length - 1) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('roadUV', new THREE.Float32BufferAttribute(ruv, 3)); g.setIndex(idx);
  // fix winding so faces point up
  g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(0) < 0) { g.setIndex(idx.map((v, i) => (i % 3 === 1 ? idx[i + 1] : i % 3 === 2 ? idx[i - 1] : v))); }
  for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
  return g;
}

// ribbon along road samples, following their heights; lateral/along metres in roadUV
function ribbonGeo(S, half, yOff = 0.05, tile = 4, inner = 0, edgeY = 0, loose = 0, road = null, clip = null) {   // inner > 0: a cambered strip, flat to +-inner, then falling to edgeY at +-half; loose > 0: a frayed edge that wide (see wetMat fray)
  // road: a paved surface; the third road coordinate says how clear a spot is of other roads (no paint, gutters or worn edges inside a junction), and what lies wholly under a bigger road is left out
  const pos = [], nor = [], uv = [], ruv = [], ed = [], idx = [], hid = [], lw = Math.min(loose * 1.6, half * 0.9), LAT = clip ? Array.from({ length: 7 }, (_, i) => half * (i / 3 - 1)) : inner ? [-half, -inner, inner, half] : loose ? [-half, lw - half, half - lw, half] : road ? [-half, -half * 0.4, half * 0.4, half] : [-half, half], n = LAT.length, bulb = road && road.spec.bulb ? S[S.length - 1] : null, kerbed = road && /^(west|east)\d$/.test(road.spec.id);   // kerbed: the first 30 m of the cross streets run between curbs (buildSidewalks), where the asphalt meets the stone instead of crumbling
  for (let i = 0; i < S.length; i++) {
    const p = S[i], nx = -p.tz, nz = p.tx; let under = !!road;
    for (const l of LAT) { const x = p.x + nx * l, z = p.z + nz * l; pos.push(x, p.y + (inner && Math.abs(l) > inner ? edgeY : yOff), z); nor.push(0, 1, 0); uv.push(x / tile, z / tile); ruv.push(l, p.s, road ? smooth(-0.2, 1.4, Math.min(otherRoad(x, z, road), bulb ? Math.hypot(x - bulb.x, z - bulb.z) - road.spec.bulb : 99)) : 1); if (under && otherRoad(x, z, road, true) > -0.45) under = false; if (loose) ed.push(clip && i < 24 ? Math.min(half - Math.abs(l), otherRoad(x, z, clip) + 0.75 * loose + 0.35) : half - Math.abs(l)); else ed.push(road ? half - Math.abs(l) + 0.7 * Math.max(1 - ruv[ruv.length - 1], kerbed ? 1 - smooth(28.5, 31, Math.abs(p.x)) : 0) : 9); }
    hid.push(under);
  }
  for (let i = 0; i < S.length - 1; i++) if (!(hid[i] && hid[i + 1])) for (let k = 0; k < n - 1; k++) { const b = i * n + k; idx.push(b, b + 1, b + n, b + 1, b + n + 1, b + n); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('roadUV', new THREE.Float32BufferAttribute(ruv, 3)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1));
  // winding: make the faces point up
  const a = new THREE.Vector3(pos[0], pos[1], pos[2]), b = new THREE.Vector3(pos[3], pos[4], pos[5]), c = new THREE.Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
  const up = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  g.setIndex(up.y > 0 ? idx : idx.map((v, i) => (i % 3 === 1 ? idx[i + 1] : i % 3 === 2 ? idx[i - 1] : v)));
  return g;
}
// A patch of ground of any shape: sdf(x, z) is negative inside. Corners of the cells on the rim are pulled onto the outline, and every vertex carries its distance to the edge for the frayed materials.
function patchGeo(mat, [cx, cz, hx, hz], cell, sdf, Y, o = {}) {
  const nx = Math.ceil(hx * 2 / cell) + 2, nz = Math.ceil(hz * 2 / cell) + 2, x0 = cx - nx * cell / 2, z0 = cz - nz * cell / 2, tile = o.tile || 4, pos = [], uv = [], ed = [], ruv = [], col = [], V = new Map(), e = 0.05;
  const vert = (i, j) => { const k = i * 4096 + j; let v = V.get(k); if (v) return v; let x = x0 + i * cell, z = z0 + j * cell, d = sdf(x, z); const d0 = d;
    if (!o.edge && Math.abs(d) < cell * 0.75) { const gx = (sdf(x + e, z) - sdf(x - e, z)) / (2 * e), gz = (sdf(x, z + e) - sdf(x, z - e)) / (2 * e), l = Math.hypot(gx, gz) || 1; if (Math.abs(d) < cell * 0.5) { x -= gx / l * d; z -= gz / l * d; d = 0; } }
    V.set(k, v = { x, z, d, d0, y: Y(x, z) }); return v; };
  const put = (a, b, c) => { for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); uv.push(v.x / tile, v.z / tile); if (o.edge || o.road) ed.push(-v.d); if (o.road) { ruv.push(v.x - cx, (o.along || 0) + v.z - cz, 0); } if (o.color) { const q = o.color(v.x, v.z); col.push(q.r, q.g, q.b); } } };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1), m = o.edge ? 0.0 : 0.001; if (o.edge ? Math.min(a.d, b.d, c.d, d.d) > 0 : (a.d + b.d + c.d + d.d) / 4 > -0.02 * cell && Math.min(a.d, b.d, c.d, d.d) > -cell * 0.3) continue; if (o.edge || Math.max(a.d, c.d) <= Math.max(b.d, d.d) + m) { if (o.edge || (a.d <= m && c.d <= m && b.d <= m)) put(a, c, b); if (o.edge || (a.d <= m && d.d <= m && c.d <= m)) put(a, d, c); } else { if (a.d <= m && d.d <= m && b.d <= m) put(a, d, b); if (b.d <= m && d.d <= m && c.d <= m) put(b, d, c); } }
  if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (o.edge || o.road) g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1)); if (o.road) g.setAttribute('roadUV', new THREE.Float32BufferAttribute(ruv, 3)); if (o.color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); addStatic(g, mat);
}
function buildRoadNetwork() {
  for (const r of ROADS) {
    const st = r.spec.style, half = r.spec.half;
    const mat = r.spec.was ? MATS.spur : st === 'hwy' ? MATS.roadHwy : st === 'front' ? MATS.roadFront : st === 'gravel' ? MATS.gravelRoad : st === 'rural' ? MATS.roadRural : MATS.roadRes;
    if (st === 'gravel') addStatic(ribbonGeo(r.S, half + 0.35, 0.03, 2.5, 0, 0, 0.55, null, r.spec.was ? r : null), mat); else { addStatic(ribbonGeo(r.S, half, 0.042 + 0.004 * roadRank(r) - 0.0015 * Math.min(2, roadUnder(r)), 4, 0, 0, 0, r), mat); }
    if (r.spec.was) for (const o of [-0.84, 0.84]) addStatic(ribbonGeo(r.S.slice(4).map((p) => { const k = o + 0.1 * Math.sin(p.s * 0.21 + o) + 0.05 * Math.sin(p.s * 0.6); return { ...p, x: p.x - p.tz * k, z: p.z + p.tx * k }; }), 0.36, 0.045, 2.5, 0, 0, 0.3, null, r), MATS.rut);   // two ruts
    if (r.spec.bulb) { const e = r.S[r.S.length - 1], R = r.spec.bulb, dist = (x, z) => Math.hypot(x - e.x, z - e.z); patchGeo(mat, [e.x, e.z, R, R], 1.0, (x, z) => dist(x, z) - R, (x, z) => bulbAt(r, x, z).y + 0.05, { road: half, along: -50 });
      patchGeo(r.spec.was ? MATS.spurEdge : MATS.shoulder, [e.x, e.z, R + 1.6, R + 1.6], 1.0, (x, z) => Math.max(dist(x, z) - R - 1.55, half + 0.1 - bulbAt(r, x, z).d), (x, z) => bulbAt(r, x, z).y + 0.02 - 0.19 * smooth(R - 0.2, R + 1.5, dist(x, z)), { edge: true, tile: 2.5 }); }
  }
}

const MATS = {};
function buildMaterials() {
  const refl = true;
  MATS.roadMain = wetMat({ tex: TEX.asphalt, markings: true, centerLine: true, parkLines: true, roadHalf: WORLD.mainStreet.roadHalf, puddles: 0.9, reflect: refl, wetDark: 0.27, wetRough: 0.32, wetReflect: 0.55, normalScale: 0.9, polygonOffset: true });
  MATS.roadPlain = wetMat({ tex: TEX.asphalt, markings: true, roadHalf: 5, puddles: 0.9, reflect: refl, wetDark: 0.27, wetRough: 0.32, wetReflect: 0.55, normalScale: 0.9, polygonOffset: true });
  MATS.roadHwy = wetMat({ tex: TEX.asphalt, fray: 0.15, markings: true, centerLine: true, edgeLines: true, roadHalf: 3.7, puddles: 0.8, reflect: refl, wetDark: 0.27, wetRough: 0.34, wetReflect: 0.5, normalScale: 0.9, polygonOffset: true });
  MATS.roadRes = wetMat({ tex: TEX.asphalt, fray: 0.24, markings: true, roadHalf: 3.15, ragged: true, puddles: 1.0, reflect: refl, wetDark: 0.33, wetRough: 0.36, wetReflect: 0.45, normalScale: 1.0, polygonOffset: true, color: 0xe6e2dc });
  MATS.roadRural = wetMat({ tex: TEX.asphalt, fray: 0.26, markings: true, centerLine: 2, roadHalf: 3.3, ragged: true, puddles: 0.9, reflect: refl, wetDark: 0.33, wetRough: 0.36, wetReflect: 0.45, normalScale: 1.0, polygonOffset: true, color: 0xdedad2 });
  MATS.roadFront = wetMat({ tex: TEX.asphalt, fray: 0.22, markings: true, centerLine: 2, roadHalf: 3.4, ragged: true, puddles: 0.95, reflect: refl, wetDark: 0.33, wetRough: 0.34, wetReflect: 0.5, normalScale: 0.95, polygonOffset: true });
  MATS.gravelRoad = wetMat({ color: 0xd8d0c4, tex: TEX.gravel, fray: 0.55, puddles: 1.0, reflect: refl, wetDark: 0.44, wetRough: 0.55, wetReflect: 0.25, normalScale: 0.75, polygonOffset: true });
  MATS.spur = wetMat({ color: 0x8f8069, tex: TEX.gravel, fray: 0.7, puddles: 0.45, reflect: refl, wetDark: 0.6, wetRough: 0.6, wetReflect: 0.18, normalScale: 0.9, polygonOffset: true });   // a logging road: old gravel gone to earth
  MATS.spurEdge = wetMat({ color: 0x867861, tex: TEX.gravel, fray: 0.95, puddles: 0.35, reflect: refl, wetDark: 0.66, wetRough: 0.74, wetReflect: 0.08, normalScale: 1.2, polygonOffset: true });
  MATS.rut = wetMat({ color: 0x6b5c49, tex: TEX.gravel, fray: 0.6, puddles: 1.25, reflect: refl, wetDark: 0.55, wetRough: 0.42, wetReflect: 0.3, normalScale: 0.6, polygonOffset: true }); MATS.rut.polygonOffsetUnits = -8;
  MATS.shoulder = wetMat({ tex: TEX.gravel, fray: 0.95, puddles: 0.35, reflect: refl, wetDark: 0.31, wetRough: 0.72, wetReflect: 0.1, normalScale: 1.2, polygonOffset: true, color: 0xe4dccd });
  MATS.concrete = wetMat({ tex: TEX.concrete, film: true, puddles: 0.35, reflect: refl, wetDark: 0.4, wetRough: 0.4, wetReflect: 0.42 });
  MATS.concreteV = wetMat({ grime: true, tex: TEX.cement, vcol: true, norm: 0.8, neutral: 0.6, color: SCAN.cement ? 0xffffff : new THREE.Color(2.9, 2.95, 3.1), wetDark: 0.7, wetRough: 0.6, wetScale: 0.6 });   // tints are the stone's own colour, like everywhere else
  MATS.gravel = wetMat({ tex: TEX.gravel, puddles: 0.7, reflect: refl, wetDark: 0.44, wetRough: 0.55, wetReflect: 0.25, normalScale: 1.2, vcol: true });
  MATS.siding = wetMat({ grime: true, tex: TEX.siding, vcol: true, wetDark: 0.85, wetRough: 0.75, wetScale: 0.45, normalScale: 0.9 });
  MATS.shingle = wetMat({ grime: true, tex: TEX.shingle, vcol: true, wetDark: 0.8, wetRough: 0.75, wetScale: 0.6, normalScale: 1.0 });
  MATS.brick = wetMat({ grime: true, tex: TEX.brick, vcol: true, wetDark: 0.78, wetRough: 0.7, wetScale: 0.5 });
  MATS.trim = wetMat({ grime: true, tex: { normalMap: TEX.wood.normalMap }, vcol: true, roughness: 0.62, wetDark: 0.9, wetRough: 0.6, wetScale: 0.4, normalScale: 0.3 });
  MATS.wood = wetMat({ grime: true, tex: TEX.wood, vcol: true, wetDark: 0.72, wetRough: 0.6, wetScale: 0.7 });
  MATS.roof = wetMat({ moss: true, tex: TEX.roof, vcol: true, roughness: 0.92, wetDark: 0.72, wetRough: 0.66, wetReflect: 0.08, wetScale: 1.0 });
  MATS.deck = wetMat({ tex: TEX.deck, vcol: true, film: true, puddles: 0.25, wetDark: 0.46, wetRough: 0.42, wetReflect: 0.3, normalScale: 1.1 });
  MATS.iron = wetMat({ grime: true, tex: TEX.iron, vcol: true, metalness: 0.3, wetDark: 0.72, wetRough: 0.6, wetScale: 0.8 });
  MATS.steel = wetMat({ tex: TEX.steel, vcol: true, flake: 0.24, wetDark: 0.74, wetRough: 0.55, wetScale: 0.8 });
  MATS.rock = wetMat({ tex: TEX.rock, vcol: true, norm: 0.8, neutral: 0.85, color: SCAN.rock ? 0xffffff : 0xe0e0e0, wetDark: 0.6, wetRough: 0.42, wetScale: 0.9, normalScale: 0.9 });   // laid and loose stone, tinted stone by stone
  MATS.rust = wetMat({ tex: TEX.rust, vcol: true, wetDark: 0.66, wetRough: 0.55, wetScale: 0.8 });
  MATS.metal = wetMat({ vcol: true, roughness: 0.45, metalness: 0.85, wetRough: 0.6, wetScale: 0.6 });
  MATS.paintedMetal = wetMat({ vcol: true, roughness: 0.5, metalness: 0.2, wetRough: 0.6, wetScale: 0.6 });
  MATS.dark = wetMat({ vcol: true, roughness: 0.8, wetScale: 0.5 });
  // everything that only has a paint colour, in one material: roughness, metalness, grain and how much rain it takes come with the vertices (see SOLID)
  MATS.solid = wetMat({ grime: true, mixed: true, tex: { normalMap: TEX.wood.normalMap }, vcol: true, wetDark: 0.62, wetRough: 0.6 });
  MATS.awning = wetMat({ vcol: true, roughness: 0.85, wetDark: 0.75, wetRough: 0.55, wetScale: 1.0, tex: { normalMap: TEX.siding.normalMap }, normalScale: 0.15 });
}
// Sidewalk slab with curb: x0..x1 (world), z0..z1, top at y
function addSlab(bucket, x0, x1, z0, z1, y, color) {
  const g = boxGeo(x1 - x0, y + 0.3, z1 - z0, 3); bucket.add(g, (x0 + x1) / 2, (y - 0.3) / 2, (z0 + z1) / 2, 0, color);
  PLATFORMS.push({ x0, x1, z0, z1, y });
}

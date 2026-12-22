
// =====================================================================================
// WORLD — Main Street layout, street furniture, poles and wires, lamps, cars, billboards
// =====================================================================================
const MAIN_EAST = [ // [-200 .. 200] north to south; gaps written as numbers (metres of open lot/alley)
  { sign: 'HOLLOW SOUND MERCANTILE', w: 14, stories: 2, paint: 'cream', trim: 'brown', v: 0, awning: 'green', signStyle: 'painted', signBg: '#2f3b2c', goose: true },
  { hours: 'always', sign: 'KHLW 88.1  THE HOLLOW', w: 10, paint: 'slate', trim: 'white', v: 14, signStyle: 'block', signBg: '#1d2a36', signFg: '#e8e0c8', neon: [{ text: 'ON AIR', color: '#ff3030', font: 'block', x: 2.6, y: 1.9, w: 1.3, h: 0.42, i: 6, on: [0, 24], light: 18 }] },
  3,
  { hours: 'always', sign: 'SHERIFF', sub: 'HOLLOW SOUND COUNTY', w: 16, style: 'brick', brick: 'dark', trim: 'white', roof: 'flat', v: 10, signStyle: 'serif', signBg: '#d8d0bc', signFg: '#1e2430', lit: 1 },
  12,
  { sign: 'ALRGAR PUBLIC LIBRARY', sub: 'EST. 1911', w: 18, stories: 2, style: 'brick', brick: 'red', trim: 'cream', roof: 'flat', v: 11, uv: 11, signStyle: 'serif', signBg: '#cfc6b0', signFg: '#2a2620' },
  3,
  { hours: 'late', sign: 'VIDEO VILLAGE', w: 11, paint: 'blue', trim: 'white', v: 6, signStyle: 'block', signBg: '#1b2333', signFg: '#f2d14a', neon: [{ text: 'VIDEO', color: '#ff2f9a', font: 'block', x: -2.4, y: 1.9, w: 1.7, h: 0.55, i: 7, light: 26 }, { text: 'OPEN', color: '#ff3a2a', font: 'block', x: 2.6, y: 1.5, w: 0.9, h: 0.36, i: 6, flicker: 0.4, on: [9, 25] }] },
  { sign: 'BARBER', w: 7, paint: 'white', trim: 'red', v: 22, signStyle: 'painted', signBg: '#f0ece2', signFg: '#8a2a2a' },
  { sign: 'HOLLOW SOUND HERALD', w: 12, stories: 2, paint: 'grey', trim: 'white', v: 26, signStyle: 'serif', signBg: '#1f1f1f', signFg: '#e8e0c8', signPos: 'upper' },
  9,
  { hours: 'eve', sign: "ROOK'S HARDWARE & AMMUNITION", w: 16, stories: 2, paint: 'oxblood', trim: 'cream', v: 1, signStyle: 'painted', signBg: '#e6dcc2', signFg: '#5a1e18', signPos: 'upper', awning: 'green', goose: true },
  { sign: 'PAWN & LOAN', w: 8, paint: 'mustard', trim: 'brown', v: 12, signStyle: 'block', signBg: '#2a2a2a', signFg: '#f0c040', neon: [{ text: 'PAWN', color: '#30d0ff', font: 'block', x: 1.6, y: 1.7, w: 1.2, h: 0.42, i: 6, light: 14, on: [9, 21] }] },
  3,
  { sign: 'HOLLOW SOUND SAVINGS & LOAN', w: 14, stories: 2, style: 'brick', brick: 'buff', trim: 'white', roof: 'flat', v: 21, signStyle: 'serif', signBg: '#1d2a22', signFg: '#d9b86a' },
  { hours: 'eve', sign: 'COFFEE & DONUTS', w: 10, paint: 'sage', trim: 'white', v: 15, awning: 'red', signStyle: 'script', signBg: '#efe6d2', signFg: '#7a2a22' },
  9,
  { hours: 'late', sign: 'THE GUTTED SALMON', w: 12, stories: 2, paint: 'brown', trim: 'cream', v: 2, signStyle: 'painted', signBg: '#1c1a17', signFg: '#d8c49a', goose: true, neon: [{ text: 'BEER', color: '#ff4060', font: 'block', x: -3.2, y: 1.8, w: 1.1, h: 0.42, i: 7, light: 16 }, { text: 'Ridgeback', color: '#ff3a3a', font: 'script', x: 3.0, y: 2.0, w: 1.5, h: 0.5, i: 7, flicker: 0.25 }] },
  { hours: 'none', sign: 'RIALTO', w: 18, stories: 2, paint: 'red', trim: 'cream', v: 9, uv: 4, signStyle: 'block', signBg: '#e8e0cc', signFg: '#22201c', sub: 'CLOSED FOR THE SEASON', lit: 0 },
  { hours: 'always', sign: 'COIN LAUNDRY', w: 10, paint: 'teal', trim: 'white', v: 7, signStyle: 'block', signBg: '#e8e4da', signFg: '#2a5a60', neon: [{ text: 'OPEN 24 HRS', color: '#40a0ff', font: 'block', x: 0, y: 2.55, w: 2.2, h: 0.36, i: 6, on: [0, 24], light: 10 }] },
  { sign: 'ASHGROVE TIMBER CO.', sub: 'SINCE 1889', w: 14, stories: 2, paint: 'green', trim: 'cream', v: 3, signStyle: 'serif', signBg: '#e8dfc8', signFg: '#2a3a2a', signPos: 'upper' },
  6,
  { hours: 'eve', sign: 'ALRGAR PHARMACY', w: 12, paint: 'white', trim: 'green', v: 30, signStyle: 'block', signBg: '#2a5a3a', signFg: '#f0ece0', neon: [{ text: 'Rx', color: '#40ff90', font: 'serif', x: 3.4, y: 1.9, w: 0.7, h: 0.5, i: 6, light: 10 }] },
  { sign: 'BAIT & TACKLE', w: 9, paint: 'slate', trim: 'white', v: 13, signStyle: 'painted', signBg: '#d8cfb6', signFg: '#2a3a4a', porch: true },
  3,
  { sign: 'THRIFT & ANTIQUES', w: 12, paint: 'mustard', trim: 'brown', v: 12, signStyle: 'painted', signBg: '#3a2a20', signFg: '#e8d8b0', porch: true },
  14,
  { sign: 'HOLLOW SOUND REALTY', w: 10, paint: 'cream', trim: 'green', v: 25, signStyle: 'serif', signBg: '#2a3a2a', signFg: '#e8dcc0', awning: 'green' },
  { hours: 'late', sign: 'HOLLOW SLICE PIZZA', w: 10, paint: 'red', trim: 'cream', v: 16, signStyle: 'block', signBg: '#e8e0cc', signFg: '#8a1e18', neon: [{ text: 'Pizza', color: '#ff4a2a', font: 'script', x: 0, y: 2.0, w: 1.9, h: 0.65, i: 7, light: 22 }] },
  { hours: 'eve', sign: 'COASTLINE BUS DEPOT', w: 12, paint: 'grey', trim: 'blue', v: 20, signStyle: 'block', signBg: '#1a3a6a', signFg: '#f0f0f0' },
];
const MAIN_WEST = [
  { hours: 'day', sign: 'UNITED STATES POST OFFICE', sub: 'ALRGAR, OREGON 97489', w: 14, style: 'brick', brick: 'red', trim: 'white', roof: 'flat', v: 19, signStyle: 'serif', signBg: '#d8d0bc', signFg: '#1e2430' },
  { sign: 'HOLLOW AUTO PARTS', w: 14, paint: 'slate', trim: 'white', v: 28, signStyle: 'block', signBg: '#8a1e18', signFg: '#f0f0f0' },
  3,
  { hours: 'none', sign: 'ALRGAR GRANGE No. 214', w: 20, stories: 2, paint: 'white', trim: 'green', v: 4, uv: 4, signStyle: 'painted', signBg: '#2f3b2c', signFg: '#e9dfc6', signPos: 'upper', parapet: 3.0 },
  4,
  'church',
  10,
  { sign: 'DR. M. FENWICK  OPTOMETRIST', w: 8, paint: 'sage', trim: 'white', v: 24, signStyle: 'serif', signBg: '#e8e2d4', signFg: '#2a3a3a' },
  { sign: 'CASCADE INSURANCE', w: 10, paint: 'cream', trim: 'blue', v: 25, signStyle: 'serif', signBg: '#1e2a40', signFg: '#e0d8c0' },
  6,
  { sign: 'SPORTING GOODS & GUNS', w: 14, stories: 2, paint: 'brown', trim: 'cream', v: 27, signStyle: 'painted', signBg: '#e6dcc2', signFg: '#3a2418', porch: true, goose: true },
  { sign: 'FAIR & SQUARE  5¢ - 10¢', w: 16, stories: 2, paint: 'red', trim: 'cream', v: 0, signStyle: 'block', signBg: '#a8201a', signFg: '#f4e8c8', signPos: 'upper', awning: 'red' },
  3,
  { sign: 'FABRIC & CRAFTS', w: 10, paint: 'sage', trim: 'white', v: 29, signStyle: 'script', signBg: '#f0e8d8', signFg: '#5a3a5a' },
  { sign: 'MOSTLY MUTUAL INSURANCE', w: 9, paint: 'white', trim: 'red', v: 25, signStyle: 'block', signBg: '#b01e1e', signFg: '#ffffff' },
  8,
  { sign: 'LOYAL ORDER OF MOOSE  No. 1189', w: 16, stories: 2, paint: 'grey', trim: 'white', v: 4, signStyle: 'serif', signBg: '#2a2a3a', signFg: '#d8c890', signPos: 'upper' },
  { sign: 'HAIR AFFAIR', w: 8, paint: 'teal', trim: 'white', v: 31, signStyle: 'script', signBg: '#f0e8f0', signFg: '#8a2a6a', neon: [{ text: 'OPEN', color: '#ff3a2a', font: 'block', x: 1.8, y: 1.6, w: 0.9, h: 0.36, i: 6, on: [9, 18] }] },
  { sign: 'WESTERN WEAR & BOOTS', w: 12, paint: 'brown', trim: 'cream', v: 0, signStyle: 'painted', signBg: '#e6dcc2', signFg: '#5a2a18', porch: true },
  'billboard',
  8,
  { sign: 'ASHGROVE CANNERY OUTLET', w: 16, paint: 'slate', trim: 'white', v: 0, signStyle: 'block', signBg: '#203040', signFg: '#e8e0c8' },
  { sign: 'TV & RADIO REPAIR', w: 10, paint: 'mustard', trim: 'brown', v: 17, signStyle: 'block', signBg: '#1a1a1a', signFg: '#f0c040', neon: [{ text: 'TV', color: '#30e0ff', font: 'block', x: 2.2, y: 1.8, w: 0.8, h: 0.5, i: 6, flicker: 0.6, on: [9, 21] }] },
  3,
  { sign: 'FLOWERS', w: 9, paint: 'white', trim: 'green', v: 23, signStyle: 'script', signBg: '#e8f0e0', signFg: '#3a6a3a', awning: 'green' },
  { hours: 'none', sign: 'TAXIDERMY', sub: 'BIG GAME  BIRDS  FISH', w: 10, paint: 'brown', trim: 'cream', v: 27, signStyle: 'painted', signBg: '#1c1a17', signFg: '#d8c49a', porch: true },
  12,
  { hours: 'always', sign: 'ALRGAR VOLUNTEER FIRE DEPT.', sub: 'STATION 1', w: 18, style: 'brick', brick: 'red', trim: 'white', roof: 'flat', v: 18, signStyle: 'serif', signBg: '#d8d0bc', signFg: '#6a1a1a', h1: 5.0 },
];
const BLOCKS = [[-200, -145], [-135, -75], [-65, -5], [5, 65], [75, 135], [145, 200]];

function layoutSide(list, side) {
  let bi = 0, z = BLOCKS[0][0];
  for (const item of list) {
    const w = typeof item === 'number' ? item : item === 'church' ? 26 : item === 'billboard' ? 16 : item.w;
    if (z + w > BLOCKS[bi][1] + 0.5) { bi++; if (bi >= BLOCKS.length) break; z = BLOCKS[bi][0]; }
    if (typeof item === 'object') buildShop(item, side, z);
    else if (item === 'church') buildChurch(side, z);
    else if (item === 'billboard') buildBillboard(side, z + 8, 'clearwater');
    else if (item >= 9) buildLot(side, z, item);
    z += w;
  }
}
const LOTS = [];
function buildLot(side, z0, w) { const sx = side === 'E' ? 1 : -1; LOTS.push({ x: sx * 19, z: z0 + w / 2, w }); }
// ---------- church ----------
function buildChurch(side, z0) {
  const sx = side === 'E' ? 1 : -1, ry = side === 'E' ? -Math.PI / 2 : Math.PI / 2;
  const F = new Frame(sx * 21, 0.0, z0 + 13, ry);
  const wc = PAINTS.white, tc = C(0xf0ece4);
  const w = 11, d = 22, H = 6.2, rise = 5.2;
  F.box('siding', 0, H / 2, -d / 2, w, H, d, wc, 2.4);
  const half = w / 2 + 0.35, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const sg of [-1, 1]) F.box('roof', sg * half / 2, H + rise / 2, -d / 2, len, 0.14, d + 0.6, C(0x3a3d40), 3, 0, 0, sg * -ang);
  for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; F.box('siding', 0, H + t * rise, -0.1, (1 - t) * w, rise / 8, 0.2, wc, 2.4); F.box('siding', 0, H + t * rise, -d + 0.1, (1 - t) * w, rise / 8, 0.2, wc, 2.4); }
  // steeple
  F.box('siding', 0, 5.5, 1.6, 3.6, 11, 3.2, wc, 2.4);
  F.box('trim', 0, 11.2, 1.6, 4.0, 0.3, 3.6, tc, 1);
  F.box('siding', 0, 13.2, 1.6, 2.6, 4.0, 2.6, wc, 2.4);
  F.add('roof', new THREE.ConeGeometry(1.9, 8.5, 4, 1), 0, 19.4, 1.6, C(0x34373a), Math.PI / 4);
  F.box('metal', 0, 24.2, 1.6, 0.08, 1.4, 0.08, C(0x8a8a80), 1); F.box('metal', 0, 24.5, 1.6, 0.7, 0.08, 0.08, C(0x8a8a80), 1);
  // belfry openings (dark)
  F.box('dark', 0, 13.6, 2.92, 1.2, 1.9, 0.06, C(0x0e0e0e), 1);
  // door and windows
  F.box('dark', 0, 1.4, 3.22, 1.6, 2.8, 0.08, C(0x3a2016), 1); F.box('trim', 0, 3.0, 3.25, 2.1, 0.25, 0.14, tc, 1);
  F.win(0, 7.2, 3.22, 1.2, 1.6, 0.5, 8, 4);
  for (let k = 0; k < 4; k++) for (const sg of [-1, 1]) { const zz = -3.5 - k * 4.6; const p = F.P(sg * (w / 2 + 0.01), 3.4, zz); TOWN.glass.add(p, F.D(sg, 0, 0), 1.1, 2.9, 0.6, 8, 4); }
  F.box('concreteV', 0, 0.25, 5.4, 3, 0.5, 4, C(0xa8a69e), 2);
  const sg = F.P(0, 0, 9.5); buildChurchSign(F);
  const a = F.P(-w / 2 - 1, 0, 3.4), b = F.P(w / 2 + 1, 0, -d);
  COLLIDERS.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) });
}
function buildChurchSign(F) { // lawn letter-board: "ST. BRENDAN'S / ALL ARE WELCOME / BINGO THURS 7PM"
  F.box('wood', -1.1, 0.7, 10.5, 0.12, 1.4, 0.12, C(0xd8d4ca), 1); F.box('wood', 1.1, 0.7, 10.5, 0.12, 1.4, 0.12, C(0xd8d4ca), 1);
  F.box('wood', 0, 1.25, 10.5, 2.5, 1.1, 0.12, C(0xe8e4da), 1);
  F.sign(0, 1.25, 10.57, 2.3, 0.95, signUV("ST. BRENDAN'S", 'serif', 2.3 / 0.95, '#1a1a1a', '#f0ece0', 'BINGO THURSDAY 7 PM'));
}
// ---------- billboards (Rockstar-style satire) ----------
function billboardTexture(kind) {
  const c = mkCanvas(1024, 384), g = c.getContext('2d');
  if (kind === 'clearwater') {
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#cfe3e6'); gr.addColorStop(1, '#f3efe2'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 384);
    g.fillStyle = '#e8c87a'; g.beginPath(); g.arc(840, 150, 110, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(840, 150, 150, 0, 7); g.fill();
    g.fillStyle = '#2a4a5a'; g.font = "600 34px 'EB Garamond', Georgia, serif"; g.fillText('THE CLEARWATER FELLOWSHIP', 48, 70);
    g.fillStyle = '#1e2e36'; g.font = "400 84px 'Bebas Neue', Impact, sans-serif"; g.fillText('YOUR BEST SELF', 48, 170); g.fillText('IS WAITING.', 48, 250);
    g.fillStyle = '#b0402a'; g.font = "italic 400 52px 'EB Garamond', Georgia, serif"; g.fillText('Bring cash.', 52, 330);
    g.fillStyle = '#2a4a5a'; g.font = "400 24px 'Bebas Neue', Impact, sans-serif"; g.fillText('HOT SPRINGS RETREAT  ·  MILE 14, LOOP ROAD', 600, 350);
  } else {
    g.fillStyle = '#2d3b2a'; g.fillRect(0, 0, 1024, 384); g.fillStyle = '#e8dcc0'; g.font = "400 96px 'Rye', Georgia, serif"; g.fillText('ASHGROVE TIMBER', 40, 150);
    g.font = "italic 400 52px 'EB Garamond', Georgia, serif"; g.fillText('We cut it down so you can look up.', 46, 240); g.font = "400 30px 'Bebas Neue', Impact"; g.fillText('PROUDLY FEEDING ALRGAR SINCE 1889', 46, 320);
  }
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.35; g.drawImage(NZ.mid, 0, 0, 1024, 1024); g.globalAlpha = 0.4; g.drawImage(NZ.streak, 0, 0, 1024, 384);
  return toTex(c, { srgb: true, repeat: false });
}
function buildBillboard(side, z, kind) {
  const sx = side === 'E' ? 1 : -1, ry = side === 'E' ? -Math.PI / 2 : Math.PI / 2;
  const F = new Frame(sx * 14, 0, z, ry);
  for (const x of [-3.2, 0, 3.2]) F.box('wood', x, 3.2, -0.2, 0.22, 6.4, 0.22, C(0x8a7a66), 1);
  F.box('wood', 0, 5.0, -0.05, 9.0, 3.6, 0.12, C(0x5a4a3a), 1);
  F.box('wood', 0, 3.05, 0.4, 9.0, 0.08, 0.6, C(0x6a5a4a), 1);
  const mat = wetMat({ tex: { map: billboardTexture(kind) }, roughness: 0.75, wetScale: 0.5 });
  const mesh = new THREE.Mesh(quadGeo(8.6, 3.25, 1, 0, 0, 1, 1), mat); mesh.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 5.0, 0.02))); mesh.receiveShadow = true; scene.add(mesh);
  for (const x of [-2.6, 2.6]) { F.box('metal', x, 7.1, 0.7, 0.08, 0.08, 1.4, C(0x2a2a2a), 1); F.box('metal', x, 7.0, 1.35, 0.5, 0.14, 0.24, C(0x2a2a2a), 1);
    addAnchor({ pos: F.P(x, 6.9, 1.35), dir: F.D(0, -0.35, -1).normalize(), color: new THREE.Color(1, 0.86, 0.66), power: 140, angle: 0.8, penumbra: 0.7, distance: 12, glow: 0.15, kind: 'flood', group: 'shop' }); }
}

// ---------- utility poles, wires, street lamps ----------
const WIRES = []; // polylines {pts, r}
function catenary(a, b, sag, segs = 14) { const pts = []; for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push(new THREE.Vector3(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - sag * 4 * t * (1 - t), lerp(a.z, b.z, t))); } return pts; }
function addWire(a, b, sag, r = 0.012) { WIRES.push({ pts: catenary(a, b, sag, 16), r }); }
const WIREU = { uPix: { value: 800 }, uCol: { value: new THREE.Color(0.02, 0.02, 0.022) } };
function buildWireMesh() { // camera-facing ribbons, widened to at least one pixel and faded (no dotted aliasing)
  const pos = [], tan = [], side = [], rad = [], idx = [];
  for (const w of WIRES) {
    const n = w.pts.length, base = pos.length / 3;
    for (let i = 0; i < n; i++) { const p = w.pts[i], q = w.pts[Math.min(i + 1, n - 1)], o = w.pts[Math.max(i - 1, 0)]; const t = new THREE.Vector3().subVectors(q, o).normalize();
      for (const sd of [-1, 1]) { pos.push(p.x, p.y, p.z); tan.push(t.x, t.y, t.z); side.push(sd); rad.push(w.r); } }
    for (let i = 0; i < n - 1; i++) { const b = base + i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aRad', new THREE.Float32BufferAttribute(rad, 1)); g.setIndex(idx);
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]); Object.assign(u, FOGU, WIREU);
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aTan; attribute float aSide; attribute float aRad; uniform float uPix; varying float vA;
      ${'\n'}${THREE.ShaderChunk.fog_pars_vertex}${'\n'}
      void main() { vec3 p = position; vec3 toCam = normalize( cameraPosition - p ); vec3 sd = normalize( cross( aTan, toCam ) ); float dist = length( cameraPosition - p );
        float w = aRad * 2.0; float px = w * uPix / dist; vA = 1.0; if ( px < 1.2 ) { vA = max( px / 1.2, 0.04 ); w = w / vA; }
        vec3 transformed = p + sd * aSide * w * 0.5; vec4 mvPosition = viewMatrix * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition;
        ${'\n'}${THREE.ShaderChunk.fog_vertex}${'\n'} }`,
    fragmentShader: `uniform vec3 uCol; varying float vA;
      ${'\n'}${THREE.ShaderChunk.fog_pars_fragment}${'\n'}
      void main() { vec3 c = uCol; float f = 0.0;
        #ifdef USE_FOG
          f = alrgarFog( vFogWorldPos );
        #endif
        gl_FragColor = vec4( mix( c, fogColor, f ), vA * 0.95 ); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
}
const LAMP_GEOS = [];
function buildPole(x, z, opts = {}) {
  const B = TOWN.b, h = 11.2, pc = C(0x6a5a4a);
  B.wood.add(cylGeo(0.12, 0.17, h, 8, 1.2), x, h / 2, z, 0, pc);
  B.wood.add(boxGeo(2.5, 0.11, 0.11, 1), x, 10.3, z, 0, pc);
  B.wood.add(boxGeo(1.6, 0.1, 0.1, 1), x, 9.1, z, 0, pc);
  for (const dx of [-1.05, 0, 1.05]) B.paintedMetal.add(cylGeo(0.05, 0.06, 0.2, 6), x + dx, 10.47, z, 0, C(0x6a8a7a));
  if (opts.transformer) { B.paintedMetal.add(cylGeo(0.32, 0.32, 1.0, 10), x - 0.45, 8.0, z, 0, C(0x8a8e88)); B.metal.add(boxGeo(0.08, 0.5, 0.08), x - 0.2, 8.0, z, 0, C(0x555555)); }
  if (opts.lamp) {
    const dir = opts.lamp; // +1 arm points east, -1 west
    B.metal.add(cylGeo(0.035, 0.035, 2.6, 6), x + dir * 1.25, 8.35, z, 0, C(0x7a7d80), 0, Math.PI / 2 - dir * 0.08);
    B.metal.add(boxGeo(0.78, 0.2, 0.38), x + dir * 2.7, 8.3, z, 0, C(0x8d9094));
    B.emissive.add(boxGeo(0.56, 0.05, 0.28), x + dir * 2.72, 8.18, z, 0, C(0xffffff));
    addAnchor({ pos: new THREE.Vector3(x + dir * 2.72, 8.1, z), dir: new THREE.Vector3(dir * 0.22, -1, 0).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 520, angle: 1.0, penumbra: 0.55, distance: 42, glow: 0.55, kind: 'sodium', group: 'street' });
  }
  COLLIDERS.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 });
}
function buildStreetLampPost(x, z, dir) { // metal cobra-head post (east side)
  const B = TOWN.b;
  B.metal.add(cylGeo(0.09, 0.13, 8.6, 8), x, 4.3, z, 0, C(0x8a8d90));
  B.metal.add(cylGeo(0.04, 0.04, 2.4, 6), x + dir * 1.15, 8.5, z, 0, C(0x8a8d90), 0, Math.PI / 2 - dir * 0.1);
  B.metal.add(boxGeo(0.78, 0.2, 0.38), x + dir * 2.45, 8.45, z, 0, C(0x8d9094));
  B.emissive.add(boxGeo(0.56, 0.05, 0.28), x + dir * 2.47, 8.33, z, 0, C(0xffffff));
  addAnchor({ pos: new THREE.Vector3(x + dir * 2.47, 8.25, z), dir: new THREE.Vector3(dir * 0.22, -1, 0).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 520, angle: 1.0, penumbra: 0.55, distance: 42, glow: 0.55, kind: 'sodium', group: 'street' });
  COLLIDERS.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 });
}
function buildPolesAndWires() {
  const xw = -7.25, zs = []; for (let z = -197; z <= 200; z += 36) zs.push(z);
  zs.forEach((z, i) => buildPole(xw, z, { lamp: 1, transformer: i % 3 === 1 }));
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i], z1 = zs[i + 1];
    for (const dx of [-1.05, 0, 1.05]) addWire(new THREE.Vector3(xw + dx, 10.55, z0), new THREE.Vector3(xw + dx, 10.55, z1), 0.55, 0.011);
    for (const dx of [-0.6, 0.6]) addWire(new THREE.Vector3(xw + dx, 9.12, z0), new THREE.Vector3(xw + dx, 9.12, z1), 0.75, 0.01);
    addWire(new THREE.Vector3(xw + 0.15, 7.4, z0), new THREE.Vector3(xw + 0.15, 7.4, z1), 0.45, 0.022);
  }
  // service drops crossing the street to east-side buildings, and to west buildings
  zs.forEach((z, i) => {
    if (i % 2 === 0) addWire(new THREE.Vector3(xw + 0.6, 9.0, z), new THREE.Vector3(9.2, 6.4 + (i % 3) * 0.4, z + 3), 0.55, 0.009);
    addWire(new THREE.Vector3(xw - 0.6, 9.0, z), new THREE.Vector3(-9.2, 6.0, z - 4), 0.25, 0.009);
    if (i % 3 === 0) addWire(new THREE.Vector3(xw + 0.15, 7.3, z), new THREE.Vector3(9.2, 5.6, z - 6), 0.6, 0.015);
  });
  for (let z = -179; z <= 200; z += 72) buildStreetLampPost(7.3, z, -1);
}

// ---------- sidewalks, streets ----------
function buildMainStreet() {
  const ms = WORLD.mainStreet, conc = new Bucket('sidewalk');
  // street ribbons between intersections (with markings) and plain intersections
  const cuts = [ms.z0 - 4, ...WORLD.crossStreets.flatMap((c) => [c - 5, c + 5]), ms.z1 + 4];
  for (let i = 0; i < cuts.length; i += 2) {
    const g = roadGeo([{ x: 0, z: cuts[i] }, { x: 0, z: cuts[i + 1] }], ms.roadHalf, { y: 0.02 });
    const m = new THREE.Mesh(g, MATS.roadMain); m.receiveShadow = true; m.layers.set(LAYER_GROUND); scene.add(m);
  }
  for (const c of WORLD.crossStreets) {
    const gi = roadGeo([{ x: 0, z: c - 5 }, { x: 0, z: c + 5 }], ms.roadHalf, { y: 0.02 });
    const mi = new THREE.Mesh(gi, MATS.roadPlain); mi.receiveShadow = true; mi.layers.set(LAYER_GROUND); scene.add(mi);
  }
  // sidewalks per block (both sides) and along cross streets
  const curbC = C(0xffffff);
  for (const [z0, z1] of BLOCKS) for (const sx of [-1, 1]) {
    const a = sx * ms.roadHalf, b = sx * ms.walkOuter; addSlab(conc, Math.min(a, b), Math.max(a, b), z0 - 1.4, z1 + 1.4, ms.curb, curbC);
  }
  for (const id of ['west1', 'west2', 'west3', 'west4', 'west5', 'east1', 'east2', 'east3', 'east4', 'east5']) {
    const rd = ROADS.find((r) => r.spec.id === id); if (!rd) continue; const half = rd.spec.half;
    for (let i = 0; i < rd.S.length - 1; i++) { const a = rd.S[i], b = rd.S[i + 1]; const ax = Math.abs((a.x + b.x) / 2); if (ax < ms.walkOuter + 0.3 || ax > 30) continue;
      const len = Math.hypot(b.x - a.x, b.z - a.z) + 0.06, tx = (b.x - a.x) / len, tz = (b.z - a.z) / len, ry = Math.atan2(tx, tz);
      for (const sd of [-1, 1]) { const ox = -tz * sd * (half + 1.4), oz = tx * sd * (half + 1.4); conc.add(boxGeo(2.8, ms.curb, len, 2), (a.x + b.x) / 2 + ox, ms.curb / 2, (a.z + b.z) / 2 + oz, ry, curbC); } }
  }
  const m = conc.build(MATS.concrete, { shadow: false }); if (m) m.layers.set(LAYER_GROUND);
}

// ---------- props ----------
function buildProps() {
  const B = TOWN.b;
  const hydrant = (x, z) => { B.paintedMetal.add(cylGeo(0.13, 0.15, 0.62, 10), x, 0.46, z, 0, C(0xb8a028)); B.paintedMetal.add(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), x, 0.77, z, 0, C(0xb8a028)); B.paintedMetal.add(cylGeo(0.05, 0.05, 0.4, 6), x, 0.6, z, 0, C(0xb8a028), 0, Math.PI / 2); };
  const newsbox = (x, z, colr, ry) => { B.paintedMetal.add(boxGeo(0.5, 1.0, 0.45), x, 0.65, z, ry, C(colr)); B.metal.add(boxGeo(0.36, 0.3, 0.02), x + Math.cos(ry) * 0.0, 0.95, z, ry, C(0x223038)); };
  const can = (x, z) => { B.paintedMetal.add(cylGeo(0.28, 0.25, 0.95, 12), x, 0.63, z, 0, C(0x2f3d33)); };
  const bench = (x, z, ry) => { const wc = C(0x6a5040), co = Math.cos(ry), si = Math.sin(ry), y0 = 0.15, at = (lx, lz) => [x + lx * co + lz * si, z - lx * si + lz * co];   // slatted seat and back on two cast-iron ends (local +z faces the sitter's front)
    for (let k = 0; k < 4; k++) { const [px, pz] = at(0, -0.15 + k * 0.1); B.wood.add(boxGeo(1.8, 0.035, 0.085), px, y0 + 0.45, pz, ry, wc); }
    for (let k = 0; k < 3; k++) { const [px, pz] = at(0, -0.24); B.wood.add(boxGeo(1.8, 0.1, 0.035), px, y0 + 0.62 + k * 0.14, pz, ry, wc); }
    for (const sx of [-0.78, 0.78]) { const [ax, az] = at(sx, 0); B.metal.add(boxGeo(0.05, 0.46, 0.46), ax, y0 + 0.23, az, ry, C(0x1c1e1e)); const [bx2, bz2] = at(sx, -0.24); B.metal.add(boxGeo(0.05, 0.5, 0.05), bx2, y0 + 0.66, bz2, ry, C(0x1c1e1e)); const [cx2, cz2] = at(sx, 0.02); B.metal.add(boxGeo(0.05, 0.04, 0.5), cx2, y0 + 0.68, cz2, ry, C(0x1c1e1e)); } };
  const mailbox = (x, z) => { B.paintedMetal.add(boxGeo(0.5, 0.75, 0.45), x, 0.75, z, 0, C(0x1f3a6a)); B.paintedMetal.add(cylGeo(0.25, 0.25, 0.45, 12, 1, false), x, 1.12, z, 0, C(0x1f3a6a), Math.PI / 2, 0, Math.PI / 2); };
  for (const [z0, z1] of BLOCKS) {
    hydrant(6.55, z0 + 6); hydrant(-6.55, z1 - 7);
    can(6.6, (z0 + z1) / 2 + 3); can(-6.6, (z0 + z1) / 2 - 9);
  }
  newsbox(6.7, -106, 0xb02020, Math.PI / 2); newsbox(6.7, -105.4, 0x2050a0, Math.PI / 2); newsbox(6.7, 22, 0xb0a020, Math.PI / 2);
  mailbox(-6.8, -186); mailbox(6.8, 38);
  bench(7.9, -90, -Math.PI / 2); bench(-7.9, 105, Math.PI / 2); bench(7.9, 160, -Math.PI / 2);
  // barber pole
  B.paintedMetal.add(cylGeo(0.09, 0.09, 1.0, 10), 8.75, 2.6, -97.6, 0, C(0xe8e0e0)); B.metal.add(boxGeo(0.12, 0.12, 0.3), 8.85, 2.6, -97.6, 0, C(0x8a8a8a));
  // payphone by the library
  B.metal.add(boxGeo(0.12, 2.0, 0.12), 7.6, 1.15, -118, 0, C(0x8a8e90)); B.paintedMetal.add(boxGeo(0.4, 0.7, 0.3), 7.6, 1.6, -118, 0, C(0x9aa0a4)); B.metal.add(boxGeo(0.5, 0.06, 0.5), 7.6, 2.1, -118, 0, C(0x1a2a6a));
  // flag poles at post office and sheriff
  for (const [x, z] of [[-8.4, -193], [8.4, -165]]) { B.metal.add(cylGeo(0.04, 0.06, 9, 8), x, 4.65, z, 0, C(0xd8d8d0)); B.awning.add(boxGeo(0.02, 1.1, 1.8), x, 8.4, z - 0.95, 0, C(0x2a3a6a)); }
}

// ---------- cars ----------
const CAR_PAINTS = [0x6a3a28, 0x3c4a5a, 0xb8ae96, 0x4a5a3a, 0x7a2222, 0x5a5048, 0x9aa2a6, 0x2a3346, 0x8a7a4a];
function carGeos(type) {
  // A lofted body (rings along the car's length, so the hood, doors and deck are one smooth skin), a greenhouse of glass with painted pillars, wheels in real arches.
  // Car space: +z is the nose, x across, y up, the wheels' bottoms at y = 0.
  const truck = type === 'truck', deac = type === 'deacon';
  const L = truck ? 5.3 : deac ? 5.45 : rr(4.9, 5.5), W = deac ? 2.0 : truck ? 1.95 : 1.9, hwB = W / 2 - 0.02;
  const out = { paint: [], chrome: [], glass: [], dark: [], tail: [], head: [] };
  const wr = 0.36, wcy = 0.36, ra = 0.43, uF = truck ? 1.1 : 1.05, uR = L - (truck ? 1.05 : 1.2);
  const belt = truck ? 1.06 : deac ? 0.95 : 0.98, roofH = truck ? 1.78 : deac ? 1.38 : 1.42, sgn = (v) => (v < 0 ? -1 : 1);
  const pw = (arr, u) => { if (u <= arr[0][0]) return arr[0][1]; for (let i = 1; i < arr.length; i++) if (u <= arr[i][0]) { const t = (u - arr[i - 1][0]) / (arr[i][0] - arr[i - 1][0]); return arr[i - 1][1] + (arr[i][1] - arr[i - 1][1]) * t; } return arr[arr.length - 1][1]; };
  const loft = (slices, N, groupOf, caps) => {
    const P = []; slices.forEach((sl) => sl.ring.forEach(([x, y]) => P.push([x, y, sl.z])));
    const cen = slices.map((sl) => { let x = 0, y = 0; for (const q of sl.ring) { x += q[0]; y += q[1]; } return [x / N, y / N, sl.z]; }), tris = [];
    const push = (a, b, c, g, ref) => { const A = P[a], B = P[b], C3 = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C3[0] - A[0], vy = C3[1] - A[1], vz = C3[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, gx = (A[0] + B[0] + C3[0]) / 3 - ref[0], gy = (A[1] + B[1] + C3[1]) / 3 - ref[1], gz = (A[2] + B[2] + C3[2]) / 3 - ref[2];
      tris.push(nx * gx + ny * gy + nz * gz < 0 ? [a, c, b, g] : [a, b, c, g]); };
    for (let i = 0; i < slices.length - 1; i++) for (let j = 0; j < N; j++) { const g = groupOf(i, j); if (!g) continue; const j2 = (j + 1) % N, a = i * N + j, b = i * N + j2, c = (i + 1) * N + j2, d = (i + 1) * N + j; push(a, b, c, g, cen[i]); push(a, c, d, g, cen[i]); }
    const nrm0 = P.length;
    for (const [i, g] of caps || []) { const base = P.length; for (let j = 0; j < N; j++) P.push(P[i * N + j]); P.push(cen[i]); for (let j = 0; j < N; j++) push(base + j, base + (j + 1) % N, base + N, g, cen[i === 0 ? 1 : i - 1]); }
    const nrm = P.map(() => [0, 0, 0]);
    for (const [a, b, c] of tris) { const A = P[a], B = P[b], C3 = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C3[0] - A[0], vy = C3[1] - A[1], vz = C3[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { nrm[k][0] += nx; nrm[k][1] += ny; nrm[k][2] += nz; } }
    for (const n of nrm) { const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; }
    void nrm0; const bufs = {};
    for (const [a, b, c, g] of tris) { const o = bufs[g] || (bufs[g] = { p: [], n: [] }); for (const k of [a, b, c]) { o.p.push(P[k][0], P[k][1], P[k][2]); o.n.push(nrm[k][0], nrm[k][1], nrm[k][2]); } }
    for (const g of Object.keys(bufs)) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(bufs[g].p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(bufs[g].n, 3)); out[g].push(geo); }
  };
  const bx = (list, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); list.push(g); };
  // ---- the lower body: nose, hood, doors, deck, tail
  const topP = truck ? [[0, 0.9], [0.12, 0.97], [0.45, 1.01], [1.7, 1.05], [3.0, 1.06], [3.09, 0.86], [L, 0.86]]
    : [[0, 0.8], [0.12, 0.87], [0.4, 0.92], [1.3, belt - 0.03], [1.7, belt - 0.02], [L - 1.0, belt - 0.02], [L - 0.5, belt - 0.03], [L - 0.14, belt - 0.08], [L, 0.84]];
  const hwP = [[0, truck ? 0.8 : 0.74], [0.12, 0.86], [0.5, hwB * 0.97], [1.4, hwB], [L - 1.0, hwB], [L - 0.3, hwB * 0.95], [L, truck ? 0.88 : 0.8]], botP = [[0, 0.43], [0.35, 0.3], [L - 0.35, 0.3], [L, 0.43]];
  const archY = (u) => { let y = pw(botP, u); for (const w of [uF, uR]) { const du = Math.abs(u - w); if (du < ra) y = Math.max(y, wcy + Math.sqrt(ra * ra - du * du)); } return y; };
  const us = [0, 0.05]; for (let u = 0.16; u < L - 0.16;) { us.push(u); u += (Math.abs(u - uF) < ra + 0.12 || Math.abs(u - uR) < ra + 0.12) ? 0.1 : 0.3; } us.push(L - 0.05, L); if (truck) us.splice(us.findIndex((u) => u > 3.0), 0, 3.0, 3.09);
  us.sort((a, b) => a - b);
  const NB = 14, pB = 0.5, vOf = (j) => { const a = j / NB * Math.PI * 2, sn = Math.sin(a); return (sgn(sn) * Math.pow(Math.abs(sn), pB) + 1) / 2; };
  const ringB = (u) => { const yb = archY(u), yt = pw(topP, u), hw = pw(hwP, u), hwt = hw * (truck ? 0.95 : 0.9); return Array.from({ length: NB }, (_, j) => { const a = j / NB * Math.PI * 2, c = Math.cos(a), v = vOf(j); return [sgn(c) * Math.pow(Math.abs(c), pB) * (hw + (hwt - hw) * v), yb + (yt - yb) * v]; }); };
  loft(us.map((u) => ({ z: L / 2 - u, ring: ringB(u) })), NB, (i, j) => ((vOf(j) + vOf((j + 1) % NB)) / 2 < 0.13 ? 'dark' : 'paint'), [[0, 'paint'], [us.length - 1, 'paint']]);
  // ---- the greenhouse
  const uA0 = truck ? 1.78 : deac ? 1.85 : 1.62, uA1 = truck ? 2.36 : deac ? 2.7 : 2.42, uC0 = truck ? 2.92 : L - (deac ? 1.75 : 1.55), uC1 = truck ? 3.04 : L - (deac ? 1.05 : 0.95), uB = truck ? -1 : (uA1 + uC0) / 2 + 0.05;
  const gu = []; const seg = (a, b, n) => { for (let k = 0; k < n; k++) gu.push(a + (b - a) * k / n); };
  seg(uA0, uA1, 4); if (uB > 0) { seg(uA1, uB - 0.06, Math.max(1, Math.round((uB - 0.06 - uA1) / 0.5))); gu.push(uB - 0.06, uB + 0.06); seg(uB + 0.06, uC0, Math.max(1, Math.round((uC0 - uB - 0.06) / 0.5))); } else seg(uA1, uC0, 2); seg(uC0, uC1, 3); gu.push(uC1);
  const yrOf = (u) => u <= uA1 ? belt + (roofH - belt) * (u - uA0) / (uA1 - uA0) : u <= uC0 ? roofH : roofH - (roofH - belt - 0.04) * (u - uC0) / (uC1 - uC0), K = 3, T = 4, NG = 2 * K + T + 1;
  const ringG = (u) => { const yt = yrOf(u), yb = pw(topP, u) - 0.15, hwb = pw(hwP, u) * (truck ? 0.9 : 0.9), hwt = hwb * (truck ? 0.82 : 0.72), pts = [];
    for (let k = 0; k <= K; k++) { const t = k / K; pts.push([-(hwb + (hwt - hwb) * t), yb + (Math.max(yt, yb + 0.02) - yb) * t]); }
    for (let m = 1; m < T; m++) pts.push([-hwt + 2 * hwt * m / T, Math.max(yt, yb + 0.02)]);
    for (let k = K; k >= 0; k--) { const t = k / K; pts.push([hwb + (hwt - hwb) * t, yb + (Math.max(yt, yb + 0.02) - yb) * t]); } return pts; };
  loft(gu.map((u) => ({ z: L / 2 - u, ring: ringG(u) })), NG, (i, j) => {
    if (j === NG - 1) return null; const uc = (gu[i] + gu[i + 1]) / 2, side = j < K || j >= K + T, row = j < K ? j : 2 * K + T - 1 - j;
    if (side) { if (uc > uC0 + 0.03) return 'paint'; if (uB > 0 && Math.abs(uc - uB) < 0.07) return 'paint'; if (row >= K - 1) return 'paint'; return 'glass'; }
    const ti = j - K; if (uc >= uA1 && uc <= uC0) return 'paint'; return (ti === 0 || ti === T - 1) ? 'paint' : 'glass'; });
  // ---- wheels: a tyre, a wheel cover and a centre cap, in the arches
  for (const u of [uF, uR]) for (const sg of [-1, 1]) {
    const x = sg * (hwB - 0.2), z = L / 2 - u, t = new THREE.CylinderGeometry(wr, wr, 0.22, 16); t.rotateZ(Math.PI / 2); t.translate(x, wcy, z); out.dark.push(t);
    const h = new THREE.CylinderGeometry(wr * 0.68, wr * 0.68, 0.02, 12); h.rotateZ(Math.PI / 2); h.translate(x + sg * 0.115, wcy, z); out.chrome.push(h);
    const c = new THREE.CylinderGeometry(0.075, 0.075, 0.035, 8); c.rotateZ(Math.PI / 2); c.translate(x + sg * 0.125, wcy, z); out.dark.push(c);
  }
  // ---- doors, handles, mirrors, trim
  const sideX = (u, y) => { const yb = archY(u), yt = pw(topP, u), v = clamp((y - yb) / (yt - yb), 0.02, 0.98), tt = 2 * v - 1, sn = sgn(tt) * Math.pow(Math.abs(tt), 1 / pB), c = Math.sqrt(Math.max(0, 1 - sn * sn)), hw = pw(hwP, u); return Math.pow(c, pB) * (hw + (hw * (truck ? 0.95 : 0.9) - hw) * v); };
  const seams = truck ? [uA0 + 0.02, uC0 + 0.12] : [uA0, uB, uC1 + 0.06];
  for (const u of seams) for (const sg of [-1, 1]) bx(out.dark, 0.012, 0.6, 0.014, sg * (sideX(u, 0.64) + 0.004), 0.66, L / 2 - u);
  for (const u of truck ? [uA0 + 0.55] : [uA0 + 0.82, uB + 0.8]) for (const sg of [-1, 1]) bx(out.chrome, 0.025, 0.03, 0.14, sg * (sideX(u, belt - 0.12) + 0.012), belt - 0.12, L / 2 - u);
  for (const sg of [-1, 1]) { bx(out.paint, 0.07, 0.1, 0.17, sg * (hwB * 0.9 + 0.12), belt + 0.04, L / 2 - uA0 - 0.12); bx(out.dark, 0.012, 0.035, uR - uF - 1.0, sg * (sideX(uF + 0.8, 0.6) + 0.004), 0.6, L / 2 - (uF + uR) / 2); }
  // ---- nose and tail: bumpers, grille, lamps, plates
  const bw = (truck ? 2 * 0.9 : 2 * 0.83);
  for (const sz of [-1, 1]) { bx(out.chrome, bw, 0.14, 0.14, 0, 0.47, sz * (L / 2 + 0.01)); bx(out.chrome, 0.3, 0.14, 0.012, 0, 0.7, sz * (L / 2 + 0.035)); if (sz < 0) bx(out.chrome, 0.3, 0.14, 0.012, 0, truck ? 0.62 : 0.74, -L / 2 - 0.02); }
  bx(out.dark, 0.74, 0.2, 0.03, 0, 0.62, L / 2 + 0.012); for (let k = 0; k < 3; k++) bx(out.chrome, 0.76, 0.012, 0.04, 0, 0.56 + k * 0.06, L / 2 + 0.02);
  if (deac) for (const sg of [-1, 1]) for (const k of [0.41, 0.66]) { const h = new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14); h.rotateX(Math.PI / 2); h.translate(sg * k, 0.7, L / 2 + 0.02); out.head.push(h); }
  else for (const sg of [-1, 1]) bx(out.head, 0.3, 0.13, 0.05, sg * 0.5, 0.71, L / 2 + 0.02);
  for (const sg of [-1, 1]) bx(out.tail, 0.42, 0.12, 0.04, sg * (truck ? 0.6 : 0.52), truck ? 0.96 : 0.78, -L / 2 - 0.02);
  // ---- the pickup's bed: walls, a tailgate and a liner (the body's top is the bed floor)
  if (truck) { const bl = L - 3.2, bz = -L / 2 + bl / 2 + 0.01;
    for (const sg of [-1, 1]) bx(out.paint, 0.07, 0.46, bl, sg * 0.87, 0.97, bz); bx(out.paint, 2 * 0.9, 0.44, 0.05, 0, 1.0, -L / 2 + 0.03); bx(out.dark, 1.64, 0.03, bl - 0.02, 0, 0.865, bz); bx(out.chrome, 0.3, 0.04, 0.02, 0, 1.18, -L / 2 - 0.005); }
  return { out, L, W };
}
const CARS = { b: null };
function initCarBuckets() { CARS.b = { paint: new Bucket('carPaint'), chrome: new Bucket('carChrome'), glass: new Bucket('carGlass'), dark: new Bucket('carDark'), tail: new Bucket('carTail'), head: new Bucket('carHead') }; }
function placeCar(type, x, z, ry, paintHex, opts = {}) {
  const { out } = carGeos(type);
  let y = opts.y ?? 0.02, q = new THREE.Quaternion().setFromAxisAngle(UP, ry);
  if (opts.slope) { // sit the wheels on the ground and tilt with it
    const fx = Math.sin(ry), fz = Math.cos(ry), lx = Math.cos(ry), lz = -Math.sin(ry), g = (a, b) => groundHeight(x + fx * a + lx * b, z + fz * a + lz * b);
    const hf = g(1.45, 0), hb = g(-1.45, 0), hp = g(0, 0.75), hn = g(0, -0.75);
    y = (hf + hb + hp + hn) / 4 + 0.02; opts.sa = (hf - hb) / 2.9; opts.sb = (hp - hn) / 1.5; q.setFromEuler(new THREE.Euler(-Math.atan2(hf - hb, 2.9), ry, Math.atan2(hp - hn, 1.5), 'YXZ'));
  }
  PARKED.push({ x, z, ry, type, y, sa: opts.sa || 0, sb: opts.sb || 0 });
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, ONE);
  const pc = C(paintHex);
  for (const g of out.paint) CARS.b.paint.addMatrix(g, m, pc);
  for (const g of out.chrome) CARS.b.chrome.addMatrix(g, m, C(0xd8dde0));
  for (const g of out.glass) CARS.b.glass.addMatrix(g, m, C(0xffffff));
  for (const g of out.dark) CARS.b.dark.addMatrix(g, m, C(0x161616));
  for (const g of out.tail) CARS.b.tail.addMatrix(g, m, C(0xffffff));
  for (const g of out.head) CARS.b.head.addMatrix(g, m, C(0xffffff));
  const hw = 1.1, hl = 2.8; COLLIDERS.push({ x0: x - (Math.abs(Math.sin(ry)) > 0.5 ? hl : hw), x1: x + (Math.abs(Math.sin(ry)) > 0.5 ? hl : hw), z0: z - (Math.abs(Math.sin(ry)) > 0.5 ? hw : hl), z1: z + (Math.abs(Math.sin(ry)) > 0.5 ? hw : hl) });
}
const CARMATS = {};
function ensureCarMats() {
  if (CARMATS.paint) return;
  CARMATS.paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.45, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.1 });
  CARMATS.chrome = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 1.0 });
  CARMATS.glass = new THREE.MeshStandardMaterial({ color: 0x0c1012, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.3 });
  CARMATS.dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  CARMATS.tail = new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xff1a10, emissiveIntensity: 0.0, roughness: 0.3 });
  CARMATS.head = new THREE.MeshStandardMaterial({ color: 0x8a8a80, emissive: 0xfff0d0, emissiveIntensity: 0.0, roughness: 0.1 });
  CARMATS.tailOn = new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xff1a10, emissiveIntensity: 0.0, roughness: 0.3 });
  CARMATS.headOn = new THREE.MeshStandardMaterial({ color: 0x8a8a80, emissive: 0xfff0d0, emissiveIntensity: 0.0, roughness: 0.1 });
}
function buildCars() { // parked cars on Main Street (driveway cars are added by the neighbourhood pass)
  const r = mulberry32(4711);
  for (const [z0, z1] of BLOCKS) {
    for (let z = z0 + 4; z < z1 - 4; z += 6.6) {
      if (r() < 0.42 && Math.abs(z - 96) > 8) placeCar(r() < 0.18 ? 'truck' : 'sedan', 4.75, z + r() * 0.6, Math.PI, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0]);
      if (r() < 0.36) placeCar(r() < 0.18 ? 'truck' : 'sedan', -4.75, z + 3 + r() * 0.6, 0, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0]);
    }
  }
  placeCar('deacon', 4.7, 96, Math.PI, 0x050506);
}

function finishTown() {
  const B = TOWN.b;
  SIGNA.tex = toTex(SIGNA.c, { srgb: true, repeat: false }); NEONA.tex = toTex(NEONA.c, { srgb: true, repeat: false });
  for (const m of NEON_MATS) m.uniforms.map.value = NEONA.tex;
  ensureCarMats();
  for (const k of ['paint', 'chrome', 'glass', 'dark', 'tail', 'head']) CARS.b[k].build(CARMATS[k], { shadow: k !== 'glass' });
  const emissiveMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb070, emissiveIntensity: 0, vertexColors: true });
  TOWN.emissiveMat = emissiveMat;
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc890, emissiveIntensity: 0, vertexColors: true }); TOWN.bulbMat = bulbMat;
  const bulbEveMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc890, emissiveIntensity: 0, vertexColors: true }); TOWN.bulbEveMat = bulbEveMat;
  const fluorMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xd0f0ff, emissiveIntensity: 0, vertexColors: true }); TOWN.fluorMat = fluorMat;
  const emissiveEveMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb070, emissiveIntensity: 0, vertexColors: true }); TOWN.emissiveEveMat = emissiveEveMat;
  const signMat = wetMat({ tex: { map: SIGNA.tex }, roughness: 0.7, wetScale: 0.4 });
  const map = { siding: MATS.siding, brick: MATS.brick, trim: MATS.trim, wood: MATS.wood, roof: MATS.roof, metal: MATS.metal, paintedMetal: MATS.paintedMetal, dark: MATS.dark, awning: MATS.awning, concreteV: MATS.concreteV, signs: signMat, emissive: emissiveMat, emissiveEve: emissiveEveMat, fluor: fluorMat, bulb: bulbMat, bulbEve: bulbEveMat,
    ground: wetMat({ tex: TEX.ground, vcol: true, puddles: 0.3, wetDark: 0.72, wetRough: 0.6, polygonOffset: true }), pave: wetMat({ tex: TEX.asphalt, vcol: true, puddles: 0.8, wetDark: 0.55, wetRough: 0.35, wetReflect: 0.4, polygonOffset: true }) };
  B.wood.boost(1.5);
  for (const k of Object.keys(map)) B[k].build(map[k], { shadow: !['signs', 'emissive', 'emissiveEve', 'ground', 'pave', 'fluor', 'bulb', 'bulbEve'].includes(k) });
  TOWN.glass.build(glassMat());
  buildWireMesh();
}
function buildTown() {
  initTown(); initAtlases(); initCarBuckets();
  layoutSide(MAIN_EAST, 'E'); layoutSide(MAIN_WEST, 'W');
  buildMainStreet(); buildPolesAndWires(); buildProps(); buildCars();
  buildBillboard('E', 118, 'ashgrove');
}

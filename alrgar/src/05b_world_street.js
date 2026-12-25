
// =====================================================================================
// WORLD — Main Street layout, street furniture, poles and wires, lamps, cars, billboards
// =====================================================================================
const MAIN_EAST = [ // [-200 .. 200] north to south; gaps written as numbers (metres of open lot/alley)
  { room: 'mercantile', sign: 'HOLLOW SOUND MERCANTILE', w: 14, stories: 2, paint: 'cream', trim: 'brown', v: 0, awning: 'green', signStyle: 'painted', signBg: '#2f3b2c', goose: true },
  { room: 'radio', hours: 'always', sign: 'KHLW 88.1  THE HOLLOW', w: 10, paint: 'slate', trim: 'white', v: 14, signStyle: 'block', signBg: '#1d2a36', signFg: '#e8e0c8', neon: [{ text: 'ON AIR', color: '#ff3030', font: 'block', x: 2.6, y: 1.9, w: 1.3, h: 0.42, i: 6, on: [0, 24], light: 18 }] },
  3,
  { room: 'sheriff', hours: 'always', sign: 'SHERIFF', sub: 'HOLLOW SOUND COUNTY', w: 16, style: 'brick', brick: 'dark', trim: 'white', roof: 'flat', v: 10, signStyle: 'serif', signBg: '#d8d0bc', signFg: '#1e2430', lit: 1 },
  12,
  { room: 'library', sign: 'ALRGAR PUBLIC LIBRARY', sub: 'EST. 1911', w: 18, stories: 2, style: 'brick', brick: 'red', trim: 'cream', roof: 'flat', v: 11, uv: 11, signStyle: 'serif', signBg: '#cfc6b0', signFg: '#2a2620' },
  3,
  { room: 'video', hours: 'late', sign: 'VIDEO VILLAGE', w: 11, paint: 'blue', trim: 'white', v: 6, signStyle: 'block', signBg: '#1b2333', signFg: '#f2d14a', neon: [{ text: 'VIDEO', color: '#ff2f9a', font: 'block', x: -2.4, y: 1.9, w: 1.7, h: 0.55, i: 7, light: 26 }, { text: 'OPEN', color: '#ff3a2a', font: 'block', x: 2.6, y: 1.5, w: 0.9, h: 0.36, i: 6, flicker: 0.4, on: [9, 25] }] },
  { room: 'barber', sign: 'BARBER', w: 7, paint: 'white', trim: 'red', v: 22, signStyle: 'painted', signBg: '#f0ece2', signFg: '#8a2a2a' },
  { room: 'herald', sign: 'HOLLOW SOUND HERALD', w: 12, stories: 2, paint: 'grey', trim: 'white', v: 26, signStyle: 'serif', signBg: '#1f1f1f', signFg: '#e8e0c8', signPos: 'upper' },
  9,
  { room: 'hardware', hours: 'eve', sign: "ROOK'S HARDWARE & AMMUNITION", w: 16, stories: 2, paint: 'oxblood', trim: 'cream', v: 1, signStyle: 'painted', signBg: '#e6dcc2', signFg: '#5a1e18', signPos: 'upper', awning: 'green', goose: true },
  { room: 'pawn', sign: 'PAWN & LOAN', w: 8, paint: 'mustard', trim: 'brown', v: 12, signStyle: 'block', signBg: '#2a2a2a', signFg: '#f0c040', neon: [{ text: 'PAWN', color: '#30d0ff', font: 'block', x: -1.4, y: 2.2, w: 1.2, h: 0.42, i: 6, light: 14, on: [9, 21] }] },
  3,
  { room: 'bank', sign: 'HOLLOW SOUND SAVINGS & LOAN', w: 14, stories: 2, style: 'brick', brick: 'buff', trim: 'white', roof: 'flat', v: 21, signStyle: 'serif', signBg: '#1d2a22', signFg: '#d9b86a' },
  { room: 'donuts', hours: 'eve', sign: 'COFFEE & DONUTS', w: 10, paint: 'sage', trim: 'white', v: 15, awning: 'red', signStyle: 'script', signBg: '#efe6d2', signFg: '#7a2a22' },
  9,
  { room: 'bar', hours: 'late', sign: 'THE GUTTED SALMON', w: 12, stories: 2, paint: 'brown', trim: 'cream', v: 2, signStyle: 'painted', signBg: '#1c1a17', signFg: '#d8c49a', goose: true, neon: [{ text: 'BEER', color: '#ff4060', font: 'block', x: -3.2, y: 1.8, w: 1.1, h: 0.42, i: 7, light: 16 }, { text: 'Ridgeback', color: '#ff3a3a', font: 'script', x: 3.0, y: 2.0, w: 1.5, h: 0.5, i: 7, flicker: 0.25 }] },
  { room: 'cinema', hours: 'none', sign: 'RIALTO', w: 18, stories: 2, paint: 'red', trim: 'cream', v: 9, uv: 4, signStyle: 'block', signBg: '#e8e0cc', signFg: '#22201c', sub: 'CLOSED FOR THE SEASON', lit: 0 },
  { room: 'laundry', hours: 'always', sign: 'COIN LAUNDRY', w: 10, paint: 'teal', trim: 'white', v: 7, signStyle: 'block', signBg: '#e8e4da', signFg: '#2a5a60', neon: [{ text: 'OPEN 24 HRS', color: '#40a0ff', font: 'block', x: -2.6, y: 2.35, w: 2.2, h: 0.36, i: 6, on: [0, 24], light: 10 }] },
  { room: 'timber', sign: 'ASHGROVE TIMBER CO.', sub: 'SINCE 1889', w: 14, stories: 2, paint: 'green', trim: 'cream', v: 3, signStyle: 'serif', signBg: '#e8dfc8', signFg: '#2a3a2a', signPos: 'upper' },
  6,
  { room: 'pharmacy', hours: 'eve', sign: 'ALRGAR PHARMACY', w: 12, paint: 'white', trim: 'green', v: 30, signStyle: 'block', signBg: '#2a5a3a', signFg: '#f0ece0', neon: [{ text: 'Rx', color: '#40ff90', font: 'serif', x: 3.4, y: 1.9, w: 0.7, h: 0.5, i: 6, light: 10 }] },
  { room: 'bait', sign: 'BAIT & TACKLE', w: 9, paint: 'slate', trim: 'white', v: 13, signStyle: 'painted', signBg: '#d8cfb6', signFg: '#2a3a4a', porch: true },
  3,
  { room: 'thrift', sign: 'THRIFT & ANTIQUES', w: 12, paint: 'mustard', trim: 'brown', v: 12, signStyle: 'painted', signBg: '#3a2a20', signFg: '#e8d8b0', porch: true },
  14,
  { room: 'realty', sign: 'HOLLOW SOUND REALTY', w: 10, paint: 'cream', trim: 'green', v: 25, signStyle: 'serif', signBg: '#2a3a2a', signFg: '#e8dcc0', awning: 'green' },
  { room: 'pizza', hours: 'late', sign: 'HOLLOW SLICE PIZZA', w: 10, paint: 'red', trim: 'cream', v: 16, signStyle: 'block', signBg: '#e8e0cc', signFg: '#8a1e18', neon: [{ text: 'Pizza', color: '#ff4a2a', font: 'script', x: 2.7, y: 2.05, w: 1.9, h: 0.65, i: 7, light: 22 }] },
  { room: 'depot', hours: 'eve', sign: 'COASTLINE BUS DEPOT', w: 12, paint: 'grey', trim: 'blue', v: 20, signStyle: 'block', signBg: '#1a3a6a', signFg: '#f0f0f0' },
];
const MAIN_WEST = [
  { room: 'post', hours: 'day', sign: 'UNITED STATES POST OFFICE', sub: 'ALRGAR, OREGON 97489', w: 14, style: 'brick', brick: 'red', trim: 'white', roof: 'flat', v: 19, signStyle: 'serif', signBg: '#d8d0bc', signFg: '#1e2430' },
  { room: 'autoparts', sign: 'HOLLOW AUTO PARTS', w: 14, paint: 'slate', trim: 'white', v: 28, signStyle: 'block', signBg: '#8a1e18', signFg: '#f0f0f0' },
  3,
  { room: 'grange', hours: 'none', sign: 'ALRGAR GRANGE No. 214', w: 20, stories: 2, paint: 'white', trim: 'green', v: 4, uv: 4, signStyle: 'painted', signBg: '#2f3b2c', signFg: '#e9dfc6', signPos: 'upper', parapet: 3.0 },
  4,
  'church',
  10,
  { room: 'optician', sign: 'DR. M. FENWICK  OPTOMETRIST', w: 8, paint: 'sage', trim: 'white', v: 24, signStyle: 'serif', signBg: '#e8e2d4', signFg: '#2a3a3a' },
  { room: 'cascade', sign: 'CASCADE INSURANCE', w: 10, paint: 'cream', trim: 'blue', v: 25, signStyle: 'serif', signBg: '#1e2a40', signFg: '#e0d8c0' },
  6,
  { room: 'sporting', sign: 'SPORTING GOODS & GUNS', w: 14, stories: 2, paint: 'brown', trim: 'cream', v: 27, signStyle: 'painted', signBg: '#e6dcc2', signFg: '#3a2418', porch: true, goose: true },
  { room: 'dime', sign: 'FAIR & SQUARE  5¢ - 10¢', w: 16, stories: 2, paint: 'red', trim: 'cream', v: 0, signStyle: 'block', signBg: '#a8201a', signFg: '#f4e8c8', signPos: 'upper', awning: 'red' },
  3,
  { room: 'fabric', sign: 'FABRIC & CRAFTS', w: 10, paint: 'sage', trim: 'white', v: 29, signStyle: 'script', signBg: '#f0e8d8', signFg: '#5a3a5a' },
  { room: 'mutual', sign: 'MOSTLY MUTUAL INSURANCE', w: 9, paint: 'white', trim: 'red', v: 25, signStyle: 'block', signBg: '#b01e1e', signFg: '#ffffff' },
  8,
  { room: 'moose', sign: 'LOYAL ORDER OF MOOSE  No. 1189', w: 16, stories: 2, paint: 'grey', trim: 'white', v: 4, signStyle: 'serif', signBg: '#2a2a3a', signFg: '#d8c890', signPos: 'upper' },
  { room: 'salon', sign: 'HAIR AFFAIR', w: 8, paint: 'teal', trim: 'white', v: 31, signStyle: 'script', signBg: '#f0e8f0', signFg: '#8a2a6a', neon: [{ text: 'OPEN', color: '#ff3a2a', font: 'block', x: 1.8, y: 1.6, w: 0.9, h: 0.36, i: 6, on: [9, 18] }] },
  { room: 'western', sign: 'WESTERN WEAR & BOOTS', w: 12, paint: 'brown', trim: 'cream', v: 0, signStyle: 'painted', signBg: '#e6dcc2', signFg: '#5a2a18', porch: true },
  'billboard',
  8,
  { room: 'outlet', sign: 'ASHGROVE CANNERY OUTLET', w: 16, paint: 'slate', trim: 'white', v: 0, signStyle: 'block', signBg: '#203040', signFg: '#e8e0c8' },
  { room: 'tvrepair', sign: 'TV & RADIO REPAIR', w: 10, paint: 'mustard', trim: 'brown', v: 17, signStyle: 'block', signBg: '#1a1a1a', signFg: '#f0c040', neon: [{ text: 'TV', color: '#30e0ff', font: 'block', x: 2.2, y: 1.8, w: 0.8, h: 0.5, i: 6, flicker: 0.6, on: [9, 21] }] },
  3,
  { room: 'florist', sign: 'FLOWERS', w: 9, paint: 'white', trim: 'green', v: 23, signStyle: 'script', signBg: '#e8f0e0', signFg: '#3a6a3a', awning: 'green' },
  { room: 'taxidermy', hours: 'none', sign: 'TAXIDERMY', sub: 'BIG GAME  BIRDS  FISH', w: 10, paint: 'brown', trim: 'cream', v: 27, signStyle: 'painted', signBg: '#1c1a17', signFg: '#d8c49a', porch: true },
  12,
  { room: 'firehouse', hours: 'always', sign: 'ALRGAR VOLUNTEER FIRE DEPT.', sub: 'STATION 1', w: 18, style: 'brick', brick: 'red', trim: 'white', roof: 'flat', v: 18, signStyle: 'serif', signBg: '#d8d0bc', signFg: '#6a1a1a', h1: 5.0 },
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
function buildBillboard(side, z, kind, at = 14) {
  const sx = side === 'E' ? 1 : -1, ry = side === 'E' ? -Math.PI / 2 : Math.PI / 2;
  const F = new Frame(sx * at, 0, z, ry);
  for (const x of [-3.2, 0, 3.2]) F.box('wood', x, 3.2, -0.2, 0.22, 6.4, 0.22, C(0x8a7a66), 1);
  F.box('wood', 0, 5.0, -0.05, 9.0, 3.6, 0.12, C(0x5a4a3a), 1);
  F.box('wood', 0, 3.05, 0.4, 9.0, 0.08, 0.6, C(0x6a5a4a), 1); for (const x of [-3.2, 0, 3.2]) F.box('wood', x + 0.14, 2.96, 0.2, 0.07, 0.12, 1.0, C(0x6a5a4a), 1);
  const mat = wetMat({ tex: { map: billboardTexture(kind) }, roughness: 0.75, wetScale: 0.5 });
  const mesh = new THREE.Mesh(quadGeo(8.6, 3.25, 1, 0, 0, 1, 1), mat); mesh.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 5.0, 0.02))); mesh.receiveShadow = true; scene.add(mesh);
  for (const x of [-2.6, 2.6]) { F.box('metal', x, 7.1, 0.67, 0.08, 0.08, 1.46, C(0x2a2a2a), 1); F.box('metal', x, 6.9, -0.05, 0.08, 0.48, 0.07, C(0x2a2a2a), 1); F.box('metal', x, 7.0, 1.35, 0.5, 0.14, 0.24, C(0x2a2a2a), 1);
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
  B.wood.add(poleGeo(0.12, 0.17, h, 12, 1.2), x, h / 2, z, 0, pc);
  B.wood.add(boxGeo(2.5, 0.11, 0.11, 1), x, 10.3, z, 0, pc);
  B.wood.add(boxGeo(1.6, 0.1, 0.1, 1), x, 9.1, z, 0, pc);
  for (const dx of [-1.05, 0, 1.05]) B.paintedMetal.add(cylGeo(0.05, 0.06, 0.2, 6), x + dx, 10.452, z, 0, C(0x6a8a7a));
  if (opts.transformer) { B.paintedMetal.add(cylGeo(0.32, 0.32, 1.0, 10), x - 0.5, 8.0, z, 0, C(0x8a8e88)); for (const dy of [-0.32, 0.32]) B.metal.add(boxGeo(0.16, 0.07, 0.12), x - 0.17, 8.0 + dy, z, 0, C(0x555555)); }
  if (opts.lamp) {
    const dir = opts.lamp; // +1 arm points east, -1 west
    B.metal.add(cylGeo(0.035, 0.035, 2.6, 6), x + dir * 1.25, 8.35, z, 0, C(0x7a7d80), 0, Math.PI / 2 - dir * 0.08);
    cobraHead(x + dir * 2.7, 8.26, z, dir, 0);
    addAnchor({ pos: new THREE.Vector3(x + dir * 2.72, 8.1, z), dir: new THREE.Vector3(dir * 0.22, -1, 0).normalize(), color: new THREE.Color(1.0, 0.56, 0.24), power: 520, angle: 1.0, penumbra: 0.55, distance: 42, glow: 0.55, kind: 'sodium', group: 'street' });
  }
  COLLIDERS.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 });
}
function buildStreetLampPost(x, z, dir) { // metal cobra-head post (east side)
  const B = TOWN.b;
  B.metal.add(cylGeo(0.09, 0.13, 8.6, 8), x, 4.3, z, 0, C(0x8a8d90));
  B.metal.add(cylGeo(0.04, 0.04, 2.4, 6), x + dir * 1.15, 8.5, z, 0, C(0x8a8d90), 0, Math.PI / 2 - dir * 0.1);
  cobraHead(x + dir * 2.45, 8.42, z, dir, 0);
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
// One run of sidewalk. L: points along the curb { x, z, dx, dz (unit vector away from the road), y, ix, iz (the far edge), u (metres along) }: a curb stone, the joint behind it, the walk itself, and the sides
function walkRun(bucket, L, wide, tile) {
  const K = new MeshBits(), J = new MeshBits(), W = new MeshBits(), up = [0, 1, 0], c = 0.16, j = 0.18, bev = 0.022;
  for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], on = (p, d, y = p.y) => [p.x + p.dx * d, y, p.z + p.dz * d], far = (p, y = p.y) => [p.ix ?? p.x + p.dx * wide, y, p.iz ?? p.z + p.dz * wide], out = [-a.dx, 0, -a.dz], uv = (p, v) => [v, p.u / 3 + 0.02];
    K.face(on(a, bev), on(b, bev), on(b, c), on(a, c), up, [uv(a, 0.42), uv(b, 0.42), uv(b, 0.47), uv(a, 0.47)]); K.face(on(a, 0, a.y - bev), on(b, 0, b.y - bev), on(b, bev), on(a, bev), [out[0] * 0.7, 0.71, out[2] * 0.7], [uv(a, 0.41), uv(b, 0.41), uv(b, 0.42), uv(a, 0.42)]); K.face(on(a, 0, -0.16), on(b, 0, -0.16), on(b, 0, b.y - bev), on(a, 0, a.y - bev), out, [uv(a, 0.3), uv(b, 0.3), uv(b, 0.41), uv(a, 0.41)]);
    J.face(on(a, c), on(b, c), on(b, j), on(a, j), up); const wu = (q) => tile ? [(Math.abs(q[0]) - 6.18) / 3, q[2] / 3] : null, A = on(a, j), B = on(b, j), D = far(b), E = far(a); W.face(A, B, D, E, up, tile ? [wu(A), wu(B), wu(D), wu(E)] : [[0.01, a.u / 2], [0.01, b.u / 2], [0.99, b.u / 2], [0.99, a.u / 2]]);
    if (Math.hypot(D[0] - E[0], D[2] - E[2]) > 0.01) K.face(far(a, -0.16), far(b, -0.16), D, E, [a.dx, 0, a.dz]); }
  for (const [p, q] of [[L[0], L[1]], [L[L.length - 1], L[L.length - 2]]]) if (p.cap) { const l = Math.hypot(p.x - q.x, p.z - q.z); K.face([p.x, -0.2, p.z], [p.x + p.dx * wide, -0.2, p.z + p.dz * wide], [p.x + p.dx * wide, p.y, p.z + p.dz * wide], [p.x, p.y, p.z], [(p.x - q.x) / l, 0, (p.z - q.z) / l]); }
  bucket.add(K.geo(), 0, 0, 0, 0, C(0xd9d7cf)); bucket.add(J.geo(), 0, 0, 0, 0, C(0x55524c)); bucket.add(W.geo(), 0, 0, 0, 0, C(0xffffff));
}
function buildSidewalks(conc) {   // both sides of every block, round the corners and some way down the cross streets
  const ms = WORLD.mainStreet, X0 = ms.roadHalf, X1 = ms.walkOuter, y = ms.curb, R = 1.7, wc = 2.8, ends = new Map();
  for (const id of ['west1', 'west2', 'west3', 'west4', 'west5', 'east1', 'east2', 'east3', 'east4', 'east5']) {
    const rd = ROADS.find((r) => r.spec.id === id); if (!rd) continue; const half = rd.spec.half, sx = Math.sign(rd.S[1].x), c = WORLD.crossStreets.reduce((m, v) => Math.abs(v - rd.S[0].z) < Math.abs(m - rd.S[0].z) ? v : m, 1e9);
    const P = []; for (let i = 0; i < rd.S.length - 1; i++) { const a = rd.S[i], b = rd.S[i + 1], xa = Math.abs(a.x), xb = Math.abs(b.x); if (xb <= X1) continue; if (xa > 30) break; const l = Math.hypot(b.x - a.x, b.z - a.z), t = xa < X1 ? (X1 - xa) / (xb - xa) : 0; P.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }); }
    for (const sd of [-1, 1]) {   // sd: which side of the cross street, along z
      let u = 0; const L = P.map((p, i) => { if (i) u += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); const nx = -p.tz * sd * sx, nz = p.tx * sd * sx; return { x: p.x + nx * half, z: p.z + nz * half, dx: nx, dz: nz, y, u }; }), e = L[L.length - 1], f = L[L.length - 2], l = Math.hypot(e.x - f.x, e.z - f.z);
      L[0].x = sx * X1; L[0].ix = sx * X1; L[0].iz = L[0].z + sd * wc; L.push({ ...e, x: e.x + (e.x - f.x) / l * 1.3, z: e.z + (e.z - f.z) / l * 1.3, y: -0.04, u: e.u + 1.3 }); walkRun(conc, L, wc, 0);
      for (let i = 0; i < L.length - 2; i++) { const a = L[i], b = L[i + 1], m = Math.hypot(b.x - a.x, b.z - a.z), w = (m + 0.1) / 2, h = wc / 2, cx = (a.x + b.x) / 2 + a.dx * h, cz = (a.z + b.z) / 2 + a.dz * h, ry = Math.atan2(-(b.z - a.z), b.x - a.x), rx = Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * h, rz = Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * h; PLATFORMS.push({ x0: cx - rx, x1: cx + rx, z0: cz - rz, z1: cz + rz, y }); }
      // the corner: straight, a quarter turn, straight, all of it fanned out from the inside corner
      const ze = L[0].z, zi = L[0].iz, ix = sx * X1, C0 = [], cx = sx * (X0 + R), cz = ze + sd * R; C0.push([sx * X0, zi, sx, 0]); for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; C0.push([cx - sx * Math.cos(a) * R, cz - sd * Math.sin(a) * R, sx * Math.cos(a), sd * Math.sin(a)]); } C0.push([sx * X1, ze, 0, sd]);
      let v = 0; walkRun(conc, C0.map(([x, z, dx, dz], i) => { if (i) v += Math.hypot(x - C0[i - 1][0], z - C0[i - 1][1]); return { x, z, dx, dz, y, u: v, ix, iz: zi }; }), 3, 1); ends.set(sx + '/' + c + '/' + sd, zi); }
  }
  for (const [z0, z1] of BLOCKS) for (const sx of [-1, 1]) {
    const at = (z, sd) => { const c = WORLD.crossStreets.find((v) => Math.abs(v - z) < 6); return c === undefined ? null : ends.get(sx + '/' + c + '/' + sd) ?? null; }, a = at(z0, 1), b = at(z1, -1), L = [], pt = (z, h) => L.push({ x: sx * X0, z, dx: sx, dz: 0, y: h, u: z }); if (a === null) pt(z0 - 2.4, -0.04); pt(a ?? z0 - 1.4, y); pt(b ?? z1 + 1.4, y); if (b === null) pt(z1 + 2.4, -0.04); walkRun(conc, L, X1 - X0, 1);
    PLATFORMS.push({ x0: Math.min(sx * X0, sx * X1), x1: Math.max(sx * X0, sx * X1), z0: z0 - 1.4, z1: z1 + 1.4, y });
  }
}
function buildMainStreet() {
  const ms = WORLD.mainStreet, conc = new Bucket('sidewalk');
  // street ribbons between intersections (with markings) and plain intersections
  const cuts = [ms.z0 - 4, ...WORLD.crossStreets.flatMap((c) => [c - 5, c + 5]), ms.z1 + 4];
  for (let i = 0; i < cuts.length; i += 2) {
    const g = roadGeo([{ x: 0, z: cuts[i] }, { x: 0, z: cuts[i + 1] }], ms.roadHalf, { y: 0.02 });
    addStatic(g, MATS.roadMain);
  }
  for (const c of WORLD.crossStreets) {
    const gi = roadGeo([{ x: 0, z: c - 5 }, { x: 0, z: c + 5 }], ms.roadHalf + 1.1, { y: 0.02 });   // runs on under the mouths of the cross streets and the rounded corners
    addStatic(gi, MATS.roadPlain);
  }
  for (const sg of [-1, 1]) {   // where the parking lanes run out, the asphalt narrows to the highway's width over a dozen metres, with gravel washed up along it
    const zc = sg * 210, W = (z) => { const t = clamp((Math.abs(z) - 204.5) / 12, 0, 1); return lerp(ms.roadHalf, 3.55, t * t * (3 - 2 * t)); };
    patchGeo(MATS.roadPlain, [0, zc, 6.5, 7.5], 0.75, (x, z) => Math.max(Math.abs(x) - W(z), 203.6 - Math.abs(z), Math.abs(z) - 216.6), () => 0.024, { road: true, along: zc });
    for (const sx of [-1, 1]) patchGeo(MATS.shoulder, [sx * 5.6, zc, 3, 8.5], 0.75, (x, z) => Math.max(Math.abs(x) - W(z) - 1.5, W(z) - 0.5 - Math.abs(x), 202.5 - Math.abs(z), Math.abs(z) - 218), (x, z) => lerp(0.014, drawnHeight(x, z) - 0.03, smooth(W(z) - 0.05, W(z) + 1.3, Math.abs(x))), { edge: true, tile: 2.5 });
  }
  buildSidewalks(conc);
  conc.build(MATS.concrete, { shadow: false, layer: LAYER_GROUND, chunk: 1500, span: 150 });
}

// ---------- props ----------
function buildProps() {
  const B = TOWN.b;
  const bench = (x, z, ry) => { const wc = C(0x6a5040), co = Math.cos(ry), si = Math.sin(ry), y0 = 0.15, at = (lx, lz) => [x + lx * co + lz * si, z - lx * si + lz * co];   // slatted seat and back on two cast-iron ends (local +z faces the sitter's front)
    for (let k = 0; k < 4; k++) { const [px, pz] = at(0, -0.15 + k * 0.1); B.wood.add(boxGeo(1.8, 0.035, 0.085), px, y0 + 0.45, pz, ry, wc); }
    for (let k = 0; k < 3; k++) { const [px, pz] = at(0, -0.24); B.wood.add(boxGeo(1.8, 0.1, 0.035), px, y0 + 0.62 + k * 0.14, pz, ry, wc); }
    for (const sx of [-0.78, 0.78]) { const [ax, az] = at(sx, 0); B.metal.add(boxGeo(0.05, 0.46, 0.46), ax, y0 + 0.23, az, ry, C(0x1c1e1e)); const [bx2, bz2] = at(sx, -0.24); B.metal.add(boxGeo(0.05, 0.5, 0.05), bx2, y0 + 0.66, bz2, ry, C(0x1c1e1e)); const [cx2, cz2] = at(sx, 0.02); B.metal.add(boxGeo(0.05, 0.04, 0.5), cx2, y0 + 0.68, cz2, ry, C(0x1c1e1e)); } };
  bench(7.9, -90, -Math.PI / 2); bench(-7.9, 105, Math.PI / 2); bench(7.9, 160, -Math.PI / 2);
  buildStreetProps();
}

// ---------- cars ----------
function buildCars() { // parked cars on Main Street (driveway cars are added by the neighbourhood pass)
  const r = mulberry32(4711), fh = SHOPS.find((s) => s.s.room === 'firehouse'), place = (t, x, z, ry, c) => { if (fh && (fh.side === 'E' ? 1 : -1) * x > 0 && z > fh.z0 - 1.5 && z < fh.z0 + fh.w + 1.5) return; placeCar(t, x, z, ry, c); };   // nobody parks across the engine bays
  for (const [z0, z1] of BLOCKS) {
    for (let z = z0 + 4; z < z1 - 4; z += 6.6) {
      if (r() < 0.42 && Math.abs(z - 96) > 8) place(r() < 0.18 ? 'truck' : 'sedan', 4.75, z + r() * 0.6, Math.PI, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0]);
      if (r() < 0.36) place(r() < 0.18 ? 'truck' : 'sedan', -4.75, z + 3 + r() * 0.6, 0, CAR_PAINTS[(r() * CAR_PAINTS.length) | 0]);
    }
  }
  placeCar('deacon', 4.7, 96, Math.PI, 0x050506);
}

function finishTown() {
  const B = TOWN.b;
  SIGNA.tex = toTex(SIGNA.c, { srgb: true, repeat: false }); LETA.tex = toTex(LETA.c, { srgb: true, repeat: false }); NEONA.tex = toTex(NEONA.c, { srgb: true, repeat: false });
  for (const m of NEON_MATS) m.uniforms.map.value = NEONA.tex; WETGLOW.u.uGlTex.value = NEONA.tex;
  const emissiveMat = new THREE.MeshStandardMaterial({ color: 0x8d8a80, roughness: 0.3, emissive: 0xffb070, emissiveIntensity: 0, vertexColors: true });
  TOWN.emissiveMat = emissiveMat;
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xcfcabd, roughness: 0.25, emissive: 0xffc890, emissiveIntensity: 0, vertexColors: true }); TOWN.bulbMat = bulbMat;
  const bulbEveMat = new THREE.MeshStandardMaterial({ color: 0xcfcabd, roughness: 0.25, emissive: 0xffc890, emissiveIntensity: 0, vertexColors: true }); TOWN.bulbEveMat = bulbEveMat;
  const fluorMat = new THREE.MeshStandardMaterial({ color: 0xc4c8c6, roughness: 0.35, emissive: 0xd0f0ff, emissiveIntensity: 0, vertexColors: true }); TOWN.fluorMat = fluorMat;
  const emissiveEveMat = new THREE.MeshStandardMaterial({ color: 0x8d8a80, roughness: 0.3, emissive: 0xffb070, emissiveIntensity: 0, vertexColors: true }); TOWN.emissiveEveMat = emissiveEveMat;
  const signMat = decal(wetMat({ tex: { map: SIGNA.tex }, roughness: 0.7, wetScale: 0.4 }));
  const map = { siding: MATS.siding, shingle: MATS.shingle, brick: MATS.brick, wood: MATS.wood, roof: MATS.roof, concreteV: MATS.concreteV, deck: MATS.deck, iron: MATS.iron, rust: MATS.rust, steel: MATS.steel, rock: MATS.rock, signs: signMat, emissive: emissiveMat, emissiveEve: emissiveEveMat, fluor: fluorMat, bulb: bulbMat, bulbEve: bulbEveMat,
    slab: wetMat({ tex: TEX.concrete, vcol: true, wetScale: 0 }), walk: wetMat({ tex: TEX.concrete, norm: 0.85, neutral: 0.4, vcol: true, film: true, puddles: 0.3, wetDark: 0.45, wetRough: 0.4, wetReflect: 0.4 }), pblock: wetMat({ tex: { normalMap: TEX.cement.normalMap, roughnessMap: TEX.cement.roughnessMap }, vcol: true, grime: true, roughness: 0.8, wetScale: 0 }),   // indoors: a dry floor, painted block
    ground: wetMat({ tex: TEX.ground, norm: 0.8, neutral: 0.55, vcol: true, puddles: 0.3, wetDark: 0.72, wetRough: 0.6, polygonOffset: true }), pave: wetMat({ tex: TEX.asphalt, norm: 0.75, vcol: true, film: true, puddles: 0.8, wetDark: 0.32, wetRough: 0.35, wetReflect: 0.4, polygonOffset: true }) };
  solidBucket(B).build(MATS.solid); looseBuild(map);
  for (const k of Object.keys(map)) B[k].build(map[k], { shadow: !['signs', 'emissive', 'emissiveEve', 'ground', 'pave', 'fluor', 'bulb', 'bulbEve'].includes(k) });
  TOWN.glass.build(glassMat()); finishStorefronts();
  buildWireMesh();
}
function buildTown() {
  initTown(); initAtlases();
  layoutSide(MAIN_EAST, 'E'); layoutSide(MAIN_WEST, 'W');
  buildMainStreet(); buildPolesAndWires(); buildProps(); buildCars();
  buildBillboard('W', 129, 'ashgrove', 11.2);
}

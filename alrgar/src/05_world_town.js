
// =====================================================================================
// WORLD — town: glass with interior mapping, signs, neon, buildings, poles, wires, lamps, cars
// =====================================================================================
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const SHOPS = [];
const PERCH = [];   // good places for a bird to stand, noted by whoever builds them: k crow or gull, tag what it is, a the way across it (null: any way)
const CLUTTER = [];   // what stands about in the back yards: { x, z, r }
function clutter(p, r) { CLUTTER.push({ x: p.x, z: p.z, r }); }
function perch(k, tag, p, a = null) { PERCH.push({ k, tag, x: p.x, y: p.y, z: p.z, a }); }
const HOURS = { none: 0, day: 1, eve: 2, late: 3, always: 4, home: 5 };

// ---------- sign atlas (painted boards) and neon atlas ----------
const SIGNA = { c: null, g: null, n: 0, W: 4096, H: 4096, k: 1, shelves: [], used: 0, tex: null, cache: new Map() };   // boards get as many pixels as their shape needs; phones use the same sheet at 0.62 size
const LETA = { c: null, g: null, n: 0, W: 2048, H: 2048, k: 1, shelves: [], used: 0, tex: null, cache: new Map() };   // letters with nothing behind them, laid straight onto walls, hulls and gravestones
const NEONA = { c: null, g: null, n: 0, W: 2048, H: 1024, cw: 512, ch: 128, tex: null };
function initAtlases() {
  SIGNA.k = P().tex < 1024 ? 0.62 : 1; SIGNA.c = mkCanvas(Math.round(SIGNA.W * SIGNA.k), Math.round(SIGNA.H * SIGNA.k)); SIGNA.g = SIGNA.c.getContext('2d'); SIGNA.g.scale(SIGNA.k, SIGNA.k);
  LETA.k = SIGNA.k; LETA.c = mkCanvas(Math.round(LETA.W * LETA.k), Math.round(LETA.H * LETA.k)); LETA.g = LETA.c.getContext('2d'); LETA.g.scale(LETA.k, LETA.k);
  NEONA.c = mkCanvas(NEONA.W, NEONA.H); NEONA.g = NEONA.c.getContext('2d'); NEONA.g.fillStyle = '#000'; NEONA.g.fillRect(0, 0, NEONA.W, NEONA.H);
}
function atlasCell(A) { const i = A.n++; const cols = A.W / A.cw; const col = i % cols, row = Math.floor(i / cols); const x0 = col * A.cw, y0 = row * A.ch; return { x0, y0, uv: [x0 / A.W, 1 - (y0 + A.ch) / A.H, (x0 + A.cw) / A.W, 1 - y0 / A.H] }; }
function signCell(aspect, tall = 0, A = SIGNA) {   // shelf packing
  const h = tall || (aspect > 16 ? 88 : aspect > 9 ? 104 : aspect === 6.5 ? 80 : aspect > 5 ? 112 : aspect > 2.2 ? 128 : 144), w = Math.min(A.W - 8, Math.max(96, Math.round(h * aspect / 8) * 8)); let s = A.shelves.find((q) => q.h === h && q.x + w <= A.W);
  if (!s) { if (A.used + h > A.H) { console.warn((A === SIGNA ? 'sign' : 'lettering') + ' atlas full'); return { x0: 0, y0: A.H + 8, cw: w, ch: h, uv: [0, 0, 0.001, 0.001], full: true }; } s = { y: A.used, h, x: 0 }; A.used += h; A.shelves.push(s); }
  const x0 = s.x, y0 = s.y; s.x += w; A.n++; return { x0, y0, cw: w, ch: h, uv: [(x0 + 1) / A.W, 1 - (y0 + h - 1) / A.H, (x0 + w - 1) / A.W, 1 - (y0 + 1) / A.H] };
}
function fitFont(g, text, family, weight, maxW, maxH, spacing = 0) {
  let size = maxH; g.font = `${weight} ${size}px ${family}`;
  const wOf = () => g.measureText(text).width + spacing * text.length * size;
  while (size > 8 && wOf() > maxW) { size -= 2; g.font = `${weight} ${size}px ${family}`; }
  return size;
}
const FONT_WEST = "'Rye', 'Rockwell Extra Bold', 'Rockwell', Georgia, serif";
const FONT_BLOCK = "'Bebas Neue', Impact, 'Arial Narrow', sans-serif";
const FONT_SERIF = "'EB Garamond', Georgia, 'Times New Roman', serif";
const FONT_SCRIPT = "'Yellowtail', 'Brush Script MT', 'Segoe Script', cursive";
function signUV(text, style = 'painted', aspect = 6, bg = '#2d2620', fg = '#e9dfc6', sub = '') {
  const key = [text, style, aspect, bg, fg, sub].join('|'); if (SIGNA.cache.has(key)) return SIGNA.cache.get(key);
  const out = signUVDraw(text, style, aspect, bg, fg, sub); SIGNA.cache.set(key, out); return out;
}
function signUVDraw(text, style, aspect, bg, fg, sub) {
  const { x0, y0, cw, ch, uv, full } = signCell(aspect), g = SIGNA.g, r = mulberry32(SIGNA.n * 77); if (full) return uv;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
  g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  const sx = (cw / ch) / aspect;
  if (style === 'letters') {   // changeable black letters on a lined, yellowed panel; some have gone
    g.fillStyle = 'rgba(60,50,30,0.35)'; g.fillRect(0, ch * 0.1, cw, 2); g.fillRect(0, ch * 0.9, cw, 2); g.scale(sx, 1); g.font = `400 ${ch * 0.86}px ${FONT_BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; const cx = cw / sx, st = Math.min(ch * 0.47, cx * 0.94 / text.length); let x = cx / 2 - st * (text.length - 1) / 2;
    for (const l of text) { g.save(); g.translate(x, ch * 0.53 + (r() - 0.5) * 5); g.rotate((r() - 0.5) * 0.06); g.fillText(l, 0, 0); g.restore(); x += st; } g.restore();
    g.save(); g.beginPath(); g.rect(x0, y0, cw, ch); g.clip(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.drawImage(NZ.streak, x0, y0, cw, ch * 2); g.restore(); return uv;
  }
  if (style === 'letter1') { g.scale(sx, 1); g.font = `400 ${ch * 0.98}px ${FONT_BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.strokeText(text, cw / sx / 2 + 3, ch * 0.56); g.fillStyle = fg; g.fillText(text, cw / sx / 2, ch * 0.54); g.restore(); return uv; }
  if (style === 'painted' || style === 'serif') { g.strokeStyle = fg; g.globalAlpha = 0.65; g.lineWidth = 3; g.strokeRect(9, 9, cw - 18, ch - 18); g.lineWidth = 1.2; g.strokeRect(15, 15, cw - 30, ch - 30); g.globalAlpha = 1; }
  g.translate(cw / 2, ch / 2); g.scale(sx, 1);
  const maxW = (cw * 0.86) / sx;
  let fam = FONT_WEST, weight = '400', sp = 0.02;
  if (style === 'block') { fam = FONT_BLOCK; sp = 0.06; } else if (style === 'serif') { fam = FONT_SERIF; weight = '600'; sp = 0.12; } else if (style === 'script') { fam = FONT_SCRIPT; sp = 0; }
  const mainH = sub ? ch * 0.52 : ch * 0.7;
  const size = fitFont(g, text, fam, weight, maxW, mainH, sp);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,0.35)';
  const drawSpaced = (t, y, fillShadow) => {
    if (!sp) { if (fillShadow) g.fillText(t, 2, y + 2); g.fillText(t, 0, y); return; }
    const total = g.measureText(t).width + sp * t.length * size; let x = -total / 2;
    for (const chh of t) { const wch = g.measureText(chh).width; if (fillShadow) g.fillText(chh, x + wch / 2 + 2, y + 2); else g.fillText(chh, x + wch / 2, y); x += wch + sp * size; }
  };
  const yMain = sub ? -ch * 0.12 : ch * 0.02;
  drawSpaced(text, yMain, true); g.fillStyle = fg; drawSpaced(text, yMain, false);
  if (sub) { fitFont(g, sub, FONT_SERIF, '600', maxW * 0.9, ch * 0.2, 0.1); g.fillStyle = fg; g.globalAlpha = 0.85; drawSpaced(sub, ch * 0.3, false); g.globalAlpha = 1; }
  g.restore();
  // weathering
  g.save(); g.beginPath(); g.rect(x0, y0, cw, ch); g.clip(); g.globalCompositeOperation = 'multiply'; const wk = new THREE.Color(bg).getHSL({}).l > 0.6 ? 0.4 : 1; g.globalAlpha = 0.15 * wk; for (let x = x0 - r() * 400, y = y0 - r() * 300; x < x0 + cw; x += 512) g.drawImage(NZ.mid, x, y, 512, 512); g.globalAlpha = 0.24 * wk; for (let x = x0 - r() * 100; x < x0 + cw; x += 256) g.drawImage(NZ.fine, x, y0 - 20, 256, 256); g.globalAlpha = 0.2; for (let x = x0 - r() * 300; x < x0 + cw; x += 512) g.drawImage(NZ.streak, x, y0, 512, ch * 2); g.restore();
  return uv;
}
function neonUV(text, color = '#ff3b8d', font = 'script', aspect = 4, core = '#ffe6f0') {
  const { x0, y0, uv } = atlasCell(NEONA); const g = NEONA.g, cw = NEONA.cw, ch = NEONA.ch;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
  const sx = (cw / ch) / aspect; g.translate(cw / 2, ch / 2); g.scale(sx, 1);
  const fam = font === 'script' ? FONT_SCRIPT : font === 'serif' ? FONT_SERIF : FONT_BLOCK;
  const size = fitFont(g, text, fam, '400', (cw * 0.84) / sx, ch * 0.62, font === 'block' ? 0.05 : 0);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const lw = Math.max(2.5, size * 0.07);
  g.shadowColor = color; g.shadowBlur = 22; g.strokeStyle = color; g.lineWidth = lw * 1.8; g.globalAlpha = 0.75; g.strokeText(text, 0, 4);
  g.shadowBlur = 8; g.globalAlpha = 1; g.lineWidth = lw; g.strokeText(text, 0, 4);
  g.shadowBlur = 0; g.strokeStyle = core; g.lineWidth = lw * 0.38; g.strokeText(text, 0, 4);
  g.restore(); return uv;
}
const NEON_MATS = [];
function neonMat(intensity = 6) {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uI: { value: intensity }, uOn: { value: 1 } }]),
    vertexShader: `varying vec2 vUv; 
${THREE.ShaderChunk.fog_pars_vertex}
 void main() { vUv = uv; vec3 transformed = position; vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition; 
${THREE.ShaderChunk.fog_vertex}
 }`,
    fragmentShader: `uniform sampler2D map; uniform float uI; uniform float uOn; varying vec2 vUv; 
${THREE.ShaderChunk.fog_pars_fragment}

      void main() { vec3 c = texture2D( map, vUv ).rgb; c = c * c * uI * uOn; float mx = max( c.r, max( c.g, c.b ) ); if ( mx > 1.4 ) c *= ( 1.4 + ( mx - 1.4 ) / ( 1.0 + ( mx - 1.4 ) * 0.55 ) ) / mx; float f = 0.0;
      #ifdef USE_FOG
        f = alrgarFog( vFogWorldPos );
      #endif
      gl_FragColor = vec4( c * ( 1.0 - f ), 1.0 ); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
  });
  Object.assign(m.uniforms, FOGU); m.uniforms.map.value = NEONA.tex;
  NEON_MATS.push(m); return m;
}
const NEONS = []; // {mesh, mat, anchor, onFrom, onTo, flicker}

// ---------- local building frame ----------
class Frame {
  constructor(x, y, z, ry) { this.ry = ry; this.m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), ONE); this.n = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, ry); }
  P(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  D(x, y, z) { return new THREE.Vector3(x, y, z).applyAxisAngle(UP, this.ry); }
  add(bucket, geo, x, y, z, color, ry = 0, rx = 0, rz = 0) {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), ONE);
    return TOWN.b[bucket].addMatrix(geo, this.m.clone().multiply(local), color);
  }
  box(bucket, x, y, z, sx, sy, sz, color, tile = 1, ry = 0, rx = 0, rz = 0) { this.add(bucket, boxGeo(sx, sy, sz, tile), x, y, z, color, ry, rx, rz); }
  win(x, y, z, w, h, depth, variant, lit) { TOWN.glass.add(this.P(x, y, z), this.n, w, h, depth, variant, lit); }
  sign(x, y, z, w, h, uv) { TOWN.b.signs.addMatrix(quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]), this.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), _white); }
  neon(x, y, z, w, h, uv, intensity, onHours, color, flicker = 0, light = 0) {
    const mat = neonMat(intensity), mesh = new THREE.Mesh(quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]), mat);
    mesh.applyMatrix4(this.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z))); mesh.renderOrder = 5; scene.add(mesh);
    let anchor = null;
    if (light > 0) anchor = addAnchor({ pos: this.P(x, y, z + 0.6), color: new THREE.Color(color).lerp(new THREE.Color(1, 0.92, 0.88), 0.22), power: light * 0.7, distance: 13, glow: light * 0.0035, kind: 'neon', group: 'neon', flicker });
    if (anchor) anchor.gpos = this.P(x, y, z + 0.1);   // the glow halo sits on the tube, the pool light stands a little in front of it
    addGlint(this, x, y, z, w, h, new THREE.Color(color).lerp(new THREE.Color(1, 0.9, 0.9), 0.12).multiplyScalar(intensity * 0.18), () => mat.uniforms.uOn.value, { uv, i: intensity });   // the letters cover less than a fifth of the sheet
    NEONS.push({ mesh, mat, anchor, on: onHours, flicker, phase: Math.random() * 10, onSm: 0 });
    return mesh;
  }
}
const TOWN = { b: {}, glass: null, lamps: [] };
function initTown() {
  for (const k of ['siding', 'shingle', 'brick', 'trim', 'wood', 'roof', 'metal', 'paintedMetal', 'dark', 'awning', 'concreteV', 'signs', 'concrete', 'emissive', 'emissiveEve', 'ground', 'pave', 'fluor', 'bulb', 'bulbEve', 'slab', 'walk', 'pblock', 'deck', 'iron', 'rust', 'steel', 'rock', 'gloss', 'mirror']) TOWN.b[k] = new Bucket(k);
  TOWN.glass = new GlassBuilder();
}
const C = (hex) => new THREE.Color(hex);
const PAINTS = { cream: C(0xdccfb0), white: C(0xe6e2d6), slate: C(0x6f7f86), sage: C(0x87986f), oxblood: C(0x7c3328), mustard: C(0xbf9a48), brown: C(0x6e5440), green: C(0x48654a), blue: C(0x4e6a84), grey: C(0x8f8c84), red: C(0x983f2e), teal: C(0x3f6d68) };
const BRICKS = { red: C(0xffffff), dark: C(0xbcb0a8), buff: C(0xe8d6b8) };

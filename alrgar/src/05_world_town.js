
// =====================================================================================
// WORLD — town: glass with interior mapping, signs, neon, buildings, poles, wires, lamps, cars
// =====================================================================================
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const GLASSU = { dayAmb: { value: 0.25 }, bright: { value: 1.0 }, groups: { value: new THREE.Vector4(1, 1, 1, 1) }, bed: { value: 0 }, tv: { value: 0 } };
const SHOPS = [];
const HOURS = { none: 0, day: 1, eve: 2, late: 3, always: 4, home: 5 };

function glassMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x080a0b, roughness: 0.05, metalness: 0.0, envMapIntensity: 0.75 });
  m.customProgramCacheKey = () => 'glassInterior';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uInterior: { value: TEX.interiors }, uWindows: U.windows, uDayAmb: GLASSU.dayAmb, uIntBright: GLASSU.bright, uGroups: GLASSU.groups, uBed: GLASSU.bed, uTV: GLASSU.tv, uTime: U.time });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 winUV; attribute vec4 winInfo; attribute float winLit;
      varying vec2 vWinUV; varying vec4 vWinInfo; varying float vWinLit; varying vec3 vWP2; varying vec3 vWN;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
      vWinUV = winUV; vWinInfo = winInfo; vWinLit = winLit; vWP2 = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vWN = normalize( mat3( modelMatrix ) * objectNormal );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uInterior; uniform float uWindows; uniform float uDayAmb; uniform float uIntBright; uniform vec4 uGroups; uniform float uBed; uniform float uTV; uniform float uTime;
      varying vec2 vWinUV; varying vec4 vWinInfo; varying float vWinLit; varying vec3 vWP2; varying vec3 vWN;`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 Rw = reflect( normalize( vWP2 - cameraPosition ), normalize( vWN ) ); radiance *= mix( 0.1, 1.0, smoothstep( 0.0, 0.55, Rw.y ) ); }`)
      .replace('#include <opaque_fragment>', `
      {
        vec3 V = normalize( vWP2 - cameraPosition );
        vec3 N = normalize( vWN );
        vec3 Rt = normalize( cross( vec3( 0.0, 1.0, 0.0 ), N ) );
        vec3 d = vec3( dot( V, Rt ), V.y, - dot( V, N ) );
        float W = vWinInfo.x, Hh = vWinInfo.y, D = vWinInfo.z;
        vec3 p = vec3( vWinUV.x * W, vWinUV.y * Hh, 0.0 );
        vec3 r0 = vec3( - 0.3 * W, - 0.75, 0.0 ), r1 = vec3( 1.3 * W, Hh + 0.55, D );
        vec3 tm;
        tm.x = ( ( d.x > 0.0 ? r1.x : r0.x ) - p.x ) / ( abs( d.x ) < 1e-5 ? 1e-5 : d.x );
        tm.y = ( ( d.y > 0.0 ? r1.y : r0.y ) - p.y ) / ( abs( d.y ) < 1e-5 ? 1e-5 : d.y );
        tm.z = ( r1.z - p.z ) / max( d.z, 1e-4 );
        float gL = vWinLit < 0.5 ? 0.0 : vWinLit < 1.5 ? uGroups.x : vWinLit < 2.5 ? uGroups.y : vWinLit < 3.5 ? uGroups.z : vWinLit < 4.5 ? uGroups.w : uWindows;
        vec3 wo = vWP2 - Rt * ( vWinUV.x * W ) - vec3( 0.0, vWinUV.y * Hh, 0.0 );
        float wh = fract( sin( dot( floor( wo * 2.0 + 0.5 ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ), tv = 0.0;
        if ( vWinLit > 4.5 ) { gL *= step( uBed, wh ) * 1.75; tv = step( 0.88, wh ) * step( wh, 0.96 ) * uTV; }
        float t = min( min( tm.x, tm.y ), tm.z );
        vec3 hp = p + d * t;
        float ilod = clamp( log2( length( vWP2 - cameraPosition ) * 0.06 + 1e-3 ) + 1.0, 0.0, 5.0 );
        vec3 rc;
        float vi = vWinInfo.w;
        if ( t == tm.z ) {
          vec2 buv = vec2( ( hp.x - r0.x ) / ( r1.x - r0.x ), ( hp.y - r0.y ) / ( r1.y - r0.y ) );
          float cc = mod( vi, 8.0 ), rr = floor( vi / 8.0 );
          rc = textureLod( uInterior, vec2( ( cc + buv.x ) / 8.0, ( ( 3.0 - rr ) + buv.y ) / 4.0 ), ilod ).rgb;
        } else if ( t == tm.y ) {
          if ( d.y < 0.0 ) { float chk = mod( floor( hp.x * 1.6 ) + floor( hp.z * 1.6 ), 2.0 ); rc = mix( vec3( 0.07, 0.055, 0.04 ), vec3( 0.13, 0.11, 0.085 ), chk * 0.6 ); }
          else { rc = vec3( 0.28, 0.26, 0.23 ); vec2 cq = vec2( ( hp.x - r0.x ) / ( r1.x - r0.x ) - 0.5, hp.z / D - 0.45 ); rc += vec3( 1.7, 1.35, 0.9 ) * smoothstep( 0.17, 0.0, length( cq * vec2( 1.0, 2.0 ) ) ) * step( 0.5, gL ); }
        } else { float st = step( 0.5, fract( hp.z * 1.7 ) ) * 0.35 + 0.65; float sh2 = 0.55 + 0.45 * fract( sin( floor( hp.z * 1.7 ) * 91.7 ) * 4375.5 );
                 rc = vec3( 0.075, 0.065, 0.055 ) * st * mix( 1.0, sh2 * 1.6, step( 0.25, hp.y / ( r1.y - r0.y ) ) * step( hp.y / ( r1.y - r0.y ), 0.8 ) ) * ( 0.6 + 0.4 * hp.z / D ); }
        float lit = gL;
        bool coolRoom = vi == 6.0 || vi == 7.0 || vi == 14.0 || vi == 17.0 || vi == 18.0 || vi == 22.0 || vi == 24.0 || vi == 30.0 || vi == 31.0;
        vec3 lampTint = coolRoom ? vec3( 0.85, 0.95, 1.05 ) : vec3( 1.12, 0.86, 0.58 );
        if ( tv > 0.5 && lit > 0.1 ) { lampTint = vec3( 0.5, 0.72, 1.3 ); lit *= 0.35 + 0.65 * fract( sin( floor( uTime * 6.0 + wh * 40.0 ) * 12.7 ) * 4375.5 ); }
        float roomV = smoothstep( 1.25, 0.15, length( vec2( ( hp.x - r0.x ) / ( r1.x - r0.x ) - 0.5, ( hp.y - r0.y ) / ( r1.y - r0.y ) - 0.62 ) * vec2( 1.4, 1.0 ) ) );
        vec3 interior = rc * mix( 1.0, 0.45, clamp( hp.z / D, 0.0, 1.0 ) ) * ( uDayAmb + lit * uIntBright * lampTint * ( 0.35 + 0.65 * roomV ) );
        float ndv = saturate( dot( normal, normalize( vViewPosition ) ) );
        float F = 0.04 + 0.96 * pow( 1.0 - ndv, 5.0 );
        outgoingLight += interior * ( 1.0 - F );
      }
      #include <opaque_fragment>`);
  };
  return m;
}
class GlassBuilder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.wuv = []; this.info = []; this.lit = []; this.idx = []; }
  add(c, n, w, h, depth, variant, lit) {
    const R = new THREE.Vector3().crossVectors(UP, n).normalize(), b = this.pos.length / 3;
    const cs = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
    for (const [a, bb, u, v] of cs) { this.pos.push(c.x + R.x * a * w / 2, c.y + bb * h / 2, c.z + R.z * a * w / 2); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v); this.wuv.push(u, v); this.info.push(w, h, depth, variant); this.lit.push(lit); }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  build(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('winUV', new THREE.Float32BufferAttribute(this.wuv, 2)); g.setAttribute('winInfo', new THREE.Float32BufferAttribute(this.info, 4)); g.setAttribute('winLit', new THREE.Float32BufferAttribute(this.lit, 1)); g.setIndex(this.idx);
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
}

// ---------- sign atlas (painted boards) and neon atlas ----------
const SIGNA = { c: null, g: null, n: 0, W: 2048, H: 4096, cw: 512, ch: 128, tex: null, cache: new Map() };
const NEONA = { c: null, g: null, n: 0, W: 2048, H: 1024, cw: 512, ch: 128, tex: null };
function initAtlases() {
  SIGNA.c = mkCanvas(SIGNA.W, SIGNA.H); SIGNA.g = SIGNA.c.getContext('2d');
  NEONA.c = mkCanvas(NEONA.W, NEONA.H); NEONA.g = NEONA.c.getContext('2d'); NEONA.g.fillStyle = '#000'; NEONA.g.fillRect(0, 0, NEONA.W, NEONA.H);
}
function atlasCell(A) { const i = A.n++; const cols = A.W / A.cw; const col = i % cols, row = Math.floor(i / cols); const x0 = col * A.cw, y0 = row * A.ch; return { x0, y0, uv: [x0 / A.W, 1 - (y0 + A.ch) / A.H, (x0 + A.cw) / A.W, 1 - y0 / A.H] }; }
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
  if (SIGNA.n >= (SIGNA.W / SIGNA.cw) * (SIGNA.H / SIGNA.ch)) console.warn('sign atlas full');
  const { x0, y0, uv } = atlasCell(SIGNA); const g = SIGNA.g, cw = SIGNA.cw, ch = SIGNA.ch, r = mulberry32(SIGNA.n * 77);
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
  g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  const sx = (cw / ch) / aspect;
  if (style === 'painted' || style === 'serif') { g.strokeStyle = fg; g.globalAlpha = 0.65; g.lineWidth = 3; g.strokeRect(9, 9, cw - 18, ch - 18); g.globalAlpha = 1; }
  g.translate(cw / 2, ch / 2); g.scale(sx, 1);
  const maxW = (cw * 0.86) / sx;
  let fam = FONT_WEST, weight = '400', sp = 0.02;
  if (style === 'block') { fam = FONT_BLOCK; sp = 0.06; } else if (style === 'serif') { fam = FONT_SERIF; weight = '600'; sp = 0.12; } else if (style === 'script') { fam = FONT_SCRIPT; sp = 0; }
  const mainH = sub ? ch * 0.5 : ch * 0.66;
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
  g.save(); g.beginPath(); g.rect(x0, y0, cw, ch); g.clip(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.35; g.drawImage(NZ.mid, x0 - r() * 200, y0 - r() * 100, 512, 512); g.globalAlpha = 0.3; g.drawImage(NZ.streak, x0, y0, cw, ch * 2); g.restore();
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
    TOWN.b[bucket].addMatrix(geo, this.m.clone().multiply(local), color);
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
    NEONS.push({ mesh, mat, anchor, on: onHours, flicker, phase: Math.random() * 10, onSm: 0 });
    return mesh;
  }
}
const TOWN = { b: {}, glass: null, lamps: [] };
function initTown() {
  for (const k of ['siding', 'brick', 'trim', 'wood', 'roof', 'metal', 'paintedMetal', 'dark', 'awning', 'concreteV', 'signs', 'concrete', 'emissive', 'emissiveEve', 'ground', 'pave', 'fluor', 'bulb', 'bulbEve']) TOWN.b[k] = new Bucket(k);
  TOWN.glass = new GlassBuilder();
}
const C = (hex) => new THREE.Color(hex);
const PAINTS = { cream: C(0xdccfb0), white: C(0xe6e2d6), slate: C(0x6f7f86), sage: C(0x87986f), oxblood: C(0x7c3328), mustard: C(0xbf9a48), brown: C(0x6e5440), green: C(0x48654a), blue: C(0x4e6a84), grey: C(0x8f8c84), red: C(0x983f2e), teal: C(0x3f6d68) };
const BRICKS = { red: C(0xffffff), dark: C(0x9a8f88), buff: C(0xe8d6b8) };

// ---------- storefront building ----------
function buildShop(s, side, z0) {
  const w = s.w, d = s.d ?? rr(15, 20), ry = side === 'E' ? -Math.PI / 2 : Math.PI / 2;
  const fx = side === 'E' ? WORLD.mainStreet.walkOuter : -WORLD.mainStreet.walkOuter;
  const F = new Frame(fx, 0.15, z0 + w / 2, ry);
  const brick = s.style === 'brick';
  const wallB = brick ? 'brick' : 'siding', wallC = brick ? (BRICKS[s.brick || 'red']) : (PAINTS[s.paint] || PAINTS.cream);
  const trimC = PAINTS[s.trim] || C(0xe8e2d4);
  const H1 = s.h1 ?? 4.3, H2 = s.stories === 2 ? (s.h2 ?? 3.4) : 0, H = H1 + H2;
  const Hp = H + (s.parapet ?? (brick ? 0.9 : rr(1.4, 2.6)));
  const tile = brick ? 2 : 2.4;
  SHOPS.push({ s, side, z0, w, d, H, Hp, brick, F });
  // body (sides/back) and front wall
  F.box(wallB, 0, H / 2, -d / 2 - 0.12, w, H, d - 0.24, wallC, tile);
  F.box(wallB, 0, (H1 + Hp) / 2 + 0.0, -0.12, w, Hp - H1, 0.24, wallC, tile);        // upper facade + false front
  F.box(wallB, 0, H1 / 2, -0.2, w, H1, 0.1, wallC, tile);                              // storefront back plane
  // roof
  if (brick || s.roof === 'flat') {
    F.box('roof', 0, H + 0.08, -d / 2, w - 0.3, 0.16, d - 0.3, C(0x9a9a96), 3);
    F.box(wallB, -w / 2 + 0.12, H + (Hp - H) / 2, -d / 2, 0.24, Hp - H, d, wallC, tile); F.box(wallB, w / 2 - 0.12, H + (Hp - H) / 2, -d / 2, 0.24, Hp - H, d, wallC, tile);
  } else {
    const rise = Math.min(Hp - H - 0.25, w * 0.32), half = w / 2 + 0.25, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    for (const sg of [-1, 1]) F.box('roof', sg * half / 2, H + rise / 2 + 0.05, -d / 2 - 0.1, len, 0.12, d + 0.2, C(0x8a8a86), 3, 0, 0, sg * -ang);
    // back gable triangle approximated by stacked boxes
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, hh = rise / 6; F.box(wallB, 0, H + t * rise, -d + 0.1, (1 - t) * w, hh, 0.2, wallC, tile); }
  }
  // cornice and brackets
  F.box('trim', 0, Hp - 0.12, 0.12, w + 0.3, 0.26, 0.48, trimC, 1);
  F.box('trim', 0, Hp - 0.42, 0.04, w + 0.1, 0.12, 0.3, trimC, 1);
  for (let x = -w / 2 + 0.4; x <= w / 2 - 0.3; x += 1.1) F.box('trim', x, Hp - 0.52, 0.12, 0.12, 0.32, 0.32, trimC, 1);
  // corner boards / pilasters
  for (const sg of [-1, 1]) F.box('trim', sg * (w / 2 - 0.15), Hp / 2, 0.04, 0.3, Hp, 0.1, trimC, 1);
  // ---- storefront ----
  const dw = 1.1, doorX = s.doorX ?? (s.doorSide ? s.doorSide * (w / 2 - 1.6) : 0), dh = 2.55;
  F.box('dark', doorX, dh / 2, -0.12, dw, dh, 0.08, C(0x2c2219), 1);
  const hg = HOURS[s.hours || 'day'];
  F.win(doorX, 1.75, -0.07, dw - 0.3, 1.1, 2.5, s.v ?? 0, hg);
  for (const sg of [-1, 1]) F.box('trim', doorX + sg * (dw / 2 + 0.06), dh / 2, 0.0, 0.12, dh, 0.2, trimC, 1);
  F.box('trim', doorX, dh + 0.08, 0.0, dw + 0.36, 0.16, 0.22, trimC, 1);
  const segs = [[-w / 2 + 0.38, doorX - dw / 2 - 0.12], [doorX + dw / 2 + 0.12, w / 2 - 0.38]];
  for (const [a, b] of segs) {
    const ww = b - a; if (ww < 0.6) continue; const cx = (a + b) / 2;
    F.box('trim', cx, 0.3, 0.0, ww, 0.6, 0.16, trimC, 1);                       // kickplate
    F.box('trim', cx, 0.64, 0.05, ww + 0.04, 0.08, 0.26, trimC, 1);             // sill
    F.box('trim', cx, 2.98, 0.0, ww, 0.12, 0.18, trimC, 1);                     // head
    const panes = Math.max(1, Math.round(ww / 1.5)), pw = ww / panes;
    for (let i = 0; i < panes; i++) F.win(a + pw * (i + 0.5), 1.81, -0.02, pw - 0.08, 2.26, rr(4, 7), s.v ?? 0, hg);
    for (let i = 1; i < panes; i++) F.box('trim', a + pw * i, 1.81, 0.01, 0.07, 2.3, 0.1, trimC, 1);
  }
  // transom band
  const tpanes = Math.max(2, Math.round(w / 1.2)); const tw = (w - 0.7) / tpanes;
  for (let i = 0; i < tpanes; i++) F.win(-w / 2 + 0.35 + tw * (i + 0.5), 3.27, -0.02, tw - 0.08, 0.42, 3, s.v ?? 0, hg);
  F.box('trim', 0, 3.52, 0.02, w - 0.6, 0.08, 0.16, trimC, 1);
  // sign band
  const sw = w - 0.9, sh = 0.72, sy = Math.min(H1 - 0.45, 3.98);
  if (s.sign && s.signPos !== 'upper') { F.box('trim', 0, sy, 0.03, sw + 0.16, sh + 0.16, 0.08, trimC, 1); F.sign(0, sy, 0.075, sw, sh, signUV(s.sign, s.signStyle || 'painted', sw / sh, s.signBg || '#2d2620', s.signFg || '#e9dfc6', s.sub || '')); }
  // upper storey windows
  if (H2 > 0) {
    const n = Math.max(1, Math.floor((w - 0.8) / 2.3)), sp = (w - 0.8) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.4 + sp * (i + 0.5), y = H1 + 1.75, lit = rand() < 0.5 ? 5 : 0;
      F.win(x, y, 0.012, 1.0, 1.55, 3.6, s.uv ?? 5, lit);
      F.box('trim', x, y - 0.86, 0.06, 1.3, 0.1, 0.18, trimC, 1); F.box('trim', x, y + 0.86, 0.05, 1.35, 0.16, 0.14, trimC, 1);
      for (const sg of [-1, 1]) F.box('trim', x + sg * 0.56, y, 0.04, 0.12, 1.65, 0.1, trimC, 1);
      F.box('trim', x, y, 0.03, 1.0, 0.05, 0.05, trimC, 1);
    }
    if (s.sign && s.signPos === 'upper') { const uh = 1.0; F.sign(0, H + (Hp - H) / 2 - 0.1, 0.13, w * 0.8, uh, signUV(s.sign, s.signStyle || 'painted', (w * 0.8) / uh, s.signBg || PAINTS[s.paint]?.getStyle?.() || '#d9d0bb', s.signFg || '#2a2420', s.sub || '')); }
  } else if (s.sign && s.signPos === 'upper') {
    F.sign(0, H1 + (Hp - H1) / 2 - 0.05, 0.13, w * 0.82, Math.min(1.1, (Hp - H1) * 0.7), signUV(s.sign, s.signStyle || 'painted', (w * 0.82) / Math.min(1.1, (Hp - H1) * 0.7), s.signBg || '#d9d0bb', s.signFg || '#2a2420', s.sub || ''));
  }
  // awning or porch
  if (s.awning) {
    const ac = PAINTS[s.awning] || C(s.awning), aw = w - 0.5, depth = 1.7, ang = 0.33;
    F.box('awning', 0, 3.28 - Math.sin(ang) * depth / 2, depth / 2 * Math.cos(ang) + 0.05, aw, 0.05, depth, ac, 1, 0, ang);
    F.box('awning', 0, 3.28 - Math.sin(ang) * depth - 0.17, depth * Math.cos(ang) + 0.05, aw, 0.34, 0.04, ac, 1);
  } else if (s.porch) {
    const pd = 2.65, ph = 3.4;
    for (let x = -w / 2 + 0.25; x <= w / 2 - 0.2; x += Math.max(2.6, (w - 0.5) / Math.max(1, Math.round((w - 0.5) / 3)))) F.box('wood', x, ph / 2, pd, 0.16, ph, 0.16, C(0xa89a88), 1);
    F.box('wood', 0, ph + 0.08, pd, w, 0.18, 0.2, C(0xa89a88), 1);
    F.box('roof', 0, ph + 0.42, pd / 2 + 0.05, w + 0.1, 0.1, pd + 0.5, C(0x6a6a66), 2, 0, 0.13);
  }
  // gooseneck lamps over painted signs
  if (s.goose && s.sign) {
    for (const xx of [-sw / 3, sw / 3]) {
      F.box('metal', xx, sy + 0.75, 0.25, 0.04, 0.04, 0.5, C(0x2b3a33), 1); F.box('metal', xx, sy + 0.62, 0.5, 0.2, 0.12, 0.2, C(0x2b3a33), 1);
      addAnchor({ pos: F.P(xx, sy + 0.52, 0.5), dir: F.D(0, -0.6, -0.5).normalize(), color: new THREE.Color(1.0, 0.78, 0.52), power: 90, angle: 0.75, penumbra: 0.8, distance: 9, glow: 0.12, kind: 'goose', group: 'shop' });
    }
  }
  // neon
  for (const nn of s.neon || []) {
    const uv = neonUV(nn.text, nn.color, nn.font || 'block', nn.w / nn.h, nn.core);
    if (nn.board) F.box('dark', nn.x ?? 0, nn.y, 0.08, nn.w + 0.2, nn.h + 0.16, 0.06, C(0x141414), 1);
    F.neon(nn.x ?? 0, nn.y, nn.board ? 0.12 : 0.02, nn.w, nn.h, uv, nn.i ?? 7, nn.on || [16, 26], nn.color, nn.flicker || 0, nn.light || 0);
  }
  // collider footprint (world AABB)
  const a = F.P(-w / 2, 0, 0.35), b = F.P(w / 2, 0, -d);
  COLLIDERS.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) });
  return F;
}

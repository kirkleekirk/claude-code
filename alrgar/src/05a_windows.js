
// =====================================================================================
// WINDOWS — real rooms behind the glass, the real street reflected in it, curtains, lettering
// Every room is a path-traced picture with a depth picture (tools/make_rooms.py; the table is 05a_room_table.js). The glass sends its view ray through the depth,
// (leaping over empty air with a pyramid of nearest and farthest depths) so counters, shelves and furniture shift against each other as you walk past. ROOMS[name] = [u, v, du, dv, width, height, depth, camera distance, door x, front style, r, g, b]
// =====================================================================================
const GLASSU = { lamp: [0.3, 0.6], bright: { value: 1.0 }, groups: { value: new THREE.Vector4(1, 1, 1, 1) }, bed: { value: 0 }, tv: { value: 0 }, pix: { value: 0.0012 }, pic: { value: null }, z: { value: null }, street: { value: null }, decal: { value: null } };
async function loadRooms() {   // the atlas: 40 shops and 14 rooms at home
  const small = P().tex < 1024;
  try {
    const [a, z] = await Promise.all([packImage('rooms/pic', { width: small ? 2856 : 0 }), packImage('rooms/z')]);
    if (a && z) {
      GLASSU.pic.value = bitmapTex(a, { repeat: false }); GLASSU.pic.value.anisotropy = 1;
      const w = z.width, h = z.height, dep = new Uint8Array(w * h), H = 256, c = mkCanvas(w, H), g = c.getContext('2d', { willReadFrequently: true });
      for (let y = 0; y < h; y += H) { const n = Math.min(H, h - y); g.drawImage(z, 0, -y); const d = g.getImageData(0, 0, w, n).data; for (let i = 0, k = y * w, e = n * w; i < e; i++) dep[k + i] = d[i * 4]; }
      if (z.close) z.close(); GLASSU.z.value = nearMap(dep, w, h); return;
    }
  } catch (e) { console.warn('rooms', e.message); }
  roomFallback();
}
function nearMap(dep, w, h) {   // a texel holds 2 x 2 depths; the levels above hold the nearest and farthest under 4 x 4, 8 x 8 ... : the view ray leaps over empty air and cannot jump a lamp
  let W = w >> 1, H = h >> 1, d = new Uint8Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4, k = (j * w + i) * 2; d[q] = dep[k]; d[q + 1] = dep[k + 1]; d[q + 2] = dep[k + w]; d[q + 3] = dep[k + w + 1]; }
  const L = [{ data: d, width: W, height: H }];
  for (let k = 1; k < 6; k++) { const s = d, sw = W, sh = H; W >>= 1; H >>= 1; d = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) { const y1 = j === H - 1 ? sh : j * 2 + 2; for (let i = 0; i < W; i++) { const x1 = i === W - 1 ? sw : i * 2 + 2; let a = 0, b = 255;
      for (let y = j * 2; y < y1; y++) for (let x = i * 2, q = (y * sw + x) * 4; x < x1; x++, q += 4) { if (k === 1) for (let e = 0; e < 4; e++) { const v = s[q + e]; if (v > a) a = v; if (v < b) b = v; } else { if (s[q] > a) a = s[q]; if (s[q + 1] < b) b = s[q + 1]; } } const t = (j * W + i) * 4; d[t] = a; d[t + 1] = b; } } L.push({ data: d, width: W, height: H }); }
  const t = new THREE.DataTexture(L[0].data, w >> 1, h >> 1, THREE.RGBAFormat); t.mipmaps = L; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
function roomFallback() {   // without the packed pictures: plain box rooms drawn into the same layout
  const names = Object.keys(ROOMS), W = 1020, H = 930, pic = new Uint8Array(W * H * 4), dep = new Uint8Array(W * H);
  names.forEach((n, k) => { const [u, v, du, dv, rw, rh, rd, c] = ROOMS[n], r = mulberry32(k * 71 + 5), wall = [0.3 + r() * 0.3, 0.28 + r() * 0.22, 0.2 + r() * 0.2], x0 = Math.floor(u * W), y0 = Math.floor(v * H), w = Math.ceil(du * W), h = Math.ceil(dv * H);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = ((i + 0.5) / w - 0.5) * rw / c, dy = ((j + 0.5) / h - 0.5) * rh / c, tx = rw / 2 / Math.max(1e-4, Math.abs(dx)), ty = rh / 2 / Math.max(1e-4, Math.abs(dy)), t = Math.min(tx, ty, c + rd), z = clamp((t - c) / rd, 0, 1), near = (c / Math.max(t, c) - c / (c + rd)) / (1 - c / (c + rd));
      const yy = (dy * t + rh / 2), shelf = t < c + rd && t === tx || t === c + rd ? (yy > 0.4 && yy < 2.1 && (yy % 0.42) > 0.1 ? 0.55 + 0.5 * r() : 0.9) : 1, col = t === ty ? (dy > 0 ? [0.6, 0.58, 0.52] : [0.24, 0.17, 0.11]) : wall, q = ((y0 + j) * W + x0 + i);
      for (let e = 0; e < 3; e++) pic[q * 4 + e] = 255 * Math.pow(clamp(col[e] * shelf * (0.75 - 0.3 * z), 0, 1), 1 / 2.2); pic[q * 4 + 3] = 255; dep[q] = clamp(near, 0, 1) * 255; } });
  const a = new THREE.DataTexture(pic, W, H, THREE.RGBAFormat); a.colorSpace = THREE.SRGBColorSpace; a.magFilter = THREE.LinearFilter; a.minFilter = THREE.LinearMipmapLinearFilter; a.generateMipmaps = true; a.needsUpdate = true; GLASSU.pic.value = a;
  GLASSU.z.value = nearMap(dep, W, H);
}
// callers that only give a number get a room of that kind; 5 and 3 are homes (picked per window)
const HOME_ROOMS = ['living1', 'living2', 'living3', 'dining', 'kitchen1', 'kitchen2', 'living1', 'living2', 'stairs', 'study'], UP_ROOMS = ['bed1', 'bed2', 'kid', 'bed1', 'bed2', 'attic', 'bath', 'study'];
const VARIANT_ROOM = { 0: 'mercantile', 1: 'hardware', 2: 'bar', 3: null, 4: 'grange', 5: null, 6: 'video', 7: 'laundry', 8: 'grange', 9: 'cinema', 10: 'sheriff', 11: 'library' };
const COVER = { none: 0, drapes: 1, shade: 2, blinds: 3, closed: 4, cafe: 5, stained: 6, net: 7, paper: 8, frost: 9 };

// ---------- lettering painted on the glass ----------
const DECA = { c: null, g: null, n: 0, W: 2048, H: 1792, cw: 340, ch: 212 };
function letterUV(lines, style = 'gold') {   // lines: [text, relative size, font]; returns an atlas rect
  if (!DECA.c) { DECA.k = P().tex < 1024 ? 0.5 : 1; DECA.c = mkCanvas(DECA.W * DECA.k, DECA.H * DECA.k); DECA.g = DECA.c.getContext('2d'); DECA.g.scale(DECA.k, DECA.k); }
  const cols = Math.floor(DECA.W / DECA.cw), i = DECA.n++, g = DECA.g, x0 = (i % cols) * DECA.cw, y0 = Math.floor(i / cols) * DECA.ch; if (y0 + DECA.ch > DECA.H) { console.warn('lettering sheet full'); return null; }
  const [fill, edge] = { gold: ['#c89a3e', '#120c06'], white: ['#e8e4d8', 'rgba(0,0,0,0)'], red: ['#a8241c', '#e8dcc0'], black: ['#141210', 'rgba(0,0,0,0)'], card: ['#1a1816', 'rgba(0,0,0,0)'], cardred: ['#b01e18', 'rgba(0,0,0,0)'] }[style];
  g.save(); g.beginPath(); g.rect(x0 + 2, y0 + 2, DECA.cw - 4, DECA.ch - 4); g.clip(); if (style.startsWith('card')) { g.fillStyle = '#ece6d4'; g.fillRect(x0 + 2, y0 + 2, DECA.cw - 4, DECA.ch - 4); g.strokeStyle = fill; g.lineWidth = 4; g.strokeRect(x0 + 11, y0 + 11, DECA.cw - 22, DECA.ch - 22); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const tot = lines.reduce((s, l) => s + (l[1] || 1), 0), pad = style.startsWith('card') ? 24 : 10; let y = y0 + pad;
  for (const [t, k = 1, f = 'west'] of lines) { const h = (DECA.ch - pad * 2) * k / tot; if (t) { const fam = { west: FONT_WEST, block: FONT_BLOCK, serif: FONT_SERIF, script: FONT_SCRIPT }[f], s = fitFont(g, t, fam, f === 'serif' ? '600' : '400', DECA.cw - pad * 2 - 8, h * 0.82); g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = Math.max(2, s * 0.09); g.strokeText(t, x0 + DECA.cw / 2, y + h / 2); g.fillStyle = fill; g.fillText(t, x0 + DECA.cw / 2, y + h / 2); } y += h; }
  g.restore(); return [x0 / DECA.W, 1 - (y0 + DECA.ch) / DECA.H, DECA.cw / DECA.W, DECA.ch / DECA.H];
}

class GlassBuilder {
  constructor() { this.a = { position: [], normal: [], winUV: [], aRP: [], aRoom: [], aCell: [], aWin: [], aCov: [], aDec: [], aDecP: [], aAvg: [] }; this.idx = []; this.n = 0; }
  // c centre, n outward normal, opt: { room, at: [x, y, z] of the centre inside the room, ax: axis into the room, cover: [kind, amount], decal: rect, decalAt: [u, v, width, height] in the pane, seed }
  add(c, n, w, h, depth, variant, lit, opt = {}) {
    const A = this.a, R = new THREE.Vector3().crossVectors(UP, n).normalize(), hs = (k) => { const q = Math.sin((opt.seed !== undefined ? opt.seed * 917.31 : c.x * 12.9898 + c.y * 78.233 + c.z * 37.719) + k * 11.31) * 43758.5453; return q - Math.floor(q); }, seed = opt.seed ?? hs(0);   // both sashes of a window share its seed, so they share its curtain and its bedtime
    let name = opt.room ?? VARIANT_ROOM[variant], home = false; if (!name || !ROOMS[name]) { const L = opt.up ? UP_ROOMS : HOME_ROOMS; name = L[Math.floor(hs(1) * L.length)]; home = true; }
    const [u0, v0, du, dv, W, H, D, C, , , ar, ag, ab] = ROOMS[name], ax = opt.ax || new THREE.Vector3(-n.x, 0, -n.z), X = new THREE.Vector3(-ax.z, 0, ax.x), at = opt.at || [clamp(W * (0.5 + (hs(2) - 0.5) * 0.3), w / 2 + 0.05, Math.max(w / 2 + 0.05, W - w / 2 - 0.05)), Math.min(H - h / 2 - 0.05, h > 1.7 ? h / 2 + 0.05 : 0.9 + h / 2), 0];
    let cv = opt.cover; if (!cv) { const q = hs(3), a = hs(4); cv = !home ? [0, 0] : q < 0.44 ? [1, 0.22 + a * 0.14] : q < 0.62 ? [2, 0.2 + a * 0.45] : q < 0.74 ? [3, 0.55 + a * 0.45] : q < 0.83 ? [4, 1] : q < 0.92 ? [7, 1] : [5, 0.5]; }
    const dc = opt.decal, dp = opt.decalAt || [0.5, 0.5, 0.8, 0.8];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const ox = R.x * a * w / 2, oz = R.z * a * w / 2;
      A.position.push(c.x + ox, c.y + b * h / 2, c.z + oz); A.normal.push(n.x, n.y, n.z); const u = (a + 1) / 2, v = (b + 1) / 2, pt = opt.part; A.winUV.push(u, v, pt ? pt[0] + u * pt[2] : u, pt ? pt[1] + v * pt[3] : v);
      A.aRP.push(at[0] + ox * X.x + oz * X.z, at[1] + b * h / 2, (at[2] || 0) + ox * ax.x + oz * ax.z, lit); A.aRoom.push(W, H, D, C); A.aCell.push(u0, v0, du, dv); A.aWin.push(ax.x, ax.z, opt.part ? opt.part[4] : w, opt.part ? opt.part[5] : h); A.aCov.push(cv[0], cv[1], seed, lit > 4.5 ? hs(5) : 1);
      if (dc) A.aDec.push(...dc); else A.aDec.push(0, 0, 0, 0); A.aDecP.push(...dp); A.aAvg.push(ar, ag, ab);
    }
    const b = this.n; this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); this.n += 4;
  }
  build(mat) {
    const S = { position: 3, normal: 3, aAvg: 3 }, g = new THREE.BufferGeometry(); for (const k of Object.keys(this.a)) g.setAttribute(k, new THREE.Float32BufferAttribute(this.a[k], S[k] || 4));
    g.setIndex(this.idx); this.a = null; return chunkIndexed(g, mat, 260, { layer: 0, name: 'windows' });
  }
}
function streetTexture() {   // what stands on each side of Main Street: colour and roof height every 82 cm, for the reflections in the shop windows
  const N = 512, d = new Uint8Array(N * 2 * 4), c = new THREE.Color();
  for (const s of SHOPS) { const row = s.side === 'E' ? 1 : 0; c.copy(s.brick ? C(s.s.brick === 'dark' ? 0x5a3c34 : s.s.brick === 'buff' ? 0x9a8264 : 0x7a4236) : (PAINTS[s.s.paint] || PAINTS.cream)).multiplyScalar(s.brick ? 1 : 0.8).convertLinearToSRGB();
    for (let i = Math.max(0, Math.floor((s.z0 + 210) / 420 * N)); i < Math.min(N, (s.z0 + s.w + 210) / 420 * N); i++) { const k = (row * N + i) * 4; d[k] = c.r * 255; d[k + 1] = c.g * 255; d[k + 2] = c.b * 255; d[k + 3] = clamp(s.Hp / 16, 0, 1) * 255; } }
  const t = new THREE.DataTexture(d, N, 2, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function glassMat() {
  GLASSU.street.value = streetTexture(); GLASSU.decal.value = DECA.c ? toTex(DECA.c, { srgb: true, repeat: false }) : TEX.noise; if (DECA.c) { GLASSU.decal.value.premultiplyAlpha = true; GLASSU.decal.value.needsUpdate = true; }
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.0, envMapIntensity: 1.0 });
  m.defines.ROOM_STEPS = P().tex < 1024 ? 56 : 88; m.customProgramCacheKey = () => 'glassRooms' + (P().tex < 1024 ? 'L' : 'H');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uRoom: GLASSU.pic, uRoomZ: GLASSU.z, uStreet: GLASSU.street, uDecal: GLASSU.decal, uNoiseG: U.noise, uWindows: U.windows, uBright: GLASSU.bright, uGroups: GLASSU.groups, uBed: GLASSU.bed, uTV: GLASSU.tv, uTimeW: U.time, uPixA: GLASSU.pix, uWetW: U.wet, uNightW: U.night });
    sh.defines = sh.defines || {}; sh.defines.ROOM_STEPS = P().tex < 1024 ? 56 : 88;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 winUV, aRP, aRoom, aCell, aWin, aCov, aDec, aDecP; attribute vec3 aAvg;
      varying vec4 vUV4; varying vec3 vRP, vWP2; flat varying vec4 vRoom, vCell, vWin, vCov, vDec, vDecP; flat varying vec3 vAvg; flat varying float vLit;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
      vUV4 = winUV; vRP = aRP.xyz; vLit = aRP.w; vRoom = aRoom; vCell = aCell; vWin = aWin; vCov = aCov; vDec = aDec; vDecP = aDecP; vAvg = aAvg; vWP2 = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uRoom, uRoomZ, uStreet, uDecal, uNoiseG; uniform vec4 uGroups; uniform float uWindows, uBed, uTV, uTimeW, uPixA, uBright, uWetW, uNightW;
      varying vec4 vUV4; varying vec3 vRP, vWP2; flat varying vec4 vRoom, vCell, vWin, vCov, vDec, vDecP; flat varying vec3 vAvg; flat varying float vLit;
      float gInk = 0.0; vec2 gWob = vec2( 0.0 ); vec4 gNz;
      ${SKYLINE_GLSL.replace(/uNoise/g, 'uNoiseG')}
      float rm( vec2 m ) { return dot( textureLod( uRoomZ, m / ( 2.0 * vec2( textureSize( uRoomZ, 0 ) ) ), 0.0 ), vec4( 0.25 ) ); }   // m in depth pixels
      vec3 lookIn( vec3 p, vec3 d, float dist, out float depth ) {   // nearness C / (C + z): straight lines stay straight in it. r in the depth picture: 0 at the back wall, 1 at the glass
        vec3 R = vRoom.xyz; float C = vRoom.w; vec3 k = 1.0 / max( abs( d ), vec3( 1e-4 ) );
        vec3 tt = vec3( d.x > 0.0 ? R.x - p.x : p.x, d.y > 0.0 ? R.y - p.y : p.y, d.z > 0.0 ? R.z - p.z : 1e4 ) * k;
        float T = max( min( tt.x, min( tt.y, tt.z ) ), 0.0 ); vec3 e = p + d * T;
        float q0 = C / ( C + p.z ), q1 = C / ( C + max( e.z, 0.0 ) ), qB = C / ( C + R.z ), kq = 1.0 / ( 1.0 - qB );
        vec2 S = 2.0 * vec2( textureSize( uRoomZ, 0 ) ), lo2 = vCell.xy * S, hi2 = lo2 + vCell.zw * S, A = clamp( ( vCell.xy + ( 0.5 + ( p.xy / R.xy - 0.5 ) * q0 ) * vCell.zw ) * S, lo2, hi2 ), D = clamp( ( vCell.xy + ( 0.5 + ( e.xy / R.xy - 0.5 ) * q1 ) * vCell.zw ) * S, lo2, hi2 ) - A;
        D = mix( D, vec2( 1e-3 ), lessThan( abs( D ), vec2( 1e-3 ) ) );
        float rA = ( q0 - qB ) * kq, rD = ( q1 - q0 ) * kq, px = 1.0 / max( abs( D.x ), abs( D.y ) ), s = 0.0, sE = 0.0, r0 = 0.0, th = 0.0; vec2 inv = 1.0 / D, sg = step( 0.0, D ); int L = 2; bool hid = false, hit = false;
        for ( int i = 0; i < ROOM_STEPS; i ++ ) {
          float cs = float( 1 << ( L + 1 ) ); vec2 id = floor( ( A + D * s ) / cs ), ts = ( ( id + sg ) * cs - A ) * inv; float sx = clamp( min( ts.x, ts.y ), s, 1.0 );
          ivec2 ii = ivec2( id ); vec4 zz = texelFetch( uRoomZ, L < 0 ? ii >> 1 : min( ii, textureSize( uRoomZ, L ) - 1 ), max( L, 0 ) );
          vec2 mm = L > 0 ? zz.rg : L == 0 ? vec2( max( max( zz.x, zz.y ), max( zz.z, zz.w ) ), min( min( zz.x, zz.y ), min( zz.z, zz.w ) ) ) : vec2( zz[ ( ii.y & 1 ) * 2 + ( ii.x & 1 ) ] ); float re = rA + rD * s, rx = rA + rD * sx, q = qB + mm.g / kq; th = 0.24 * q * q / C * kq;
          if ( rx > mm.r - 0.002 ) { hid = false; s = sx + 0.02 * px; L = min( L + 1, 5 ); }                                          // all of this stretch is open air
          else if ( re < mm.g - th ) { if ( ! hid ) { hid = true; sE = s; } s = sx + 0.02 * px; L = min( L + 1, 5 ); }               // all of it is out of sight behind something
          else if ( L >= 0 ) L --;
          else { r0 = mm.r; s = re > r0 ? s + ( sx - s ) * ( re - r0 ) / max( re - rx, 1e-5 ) : s; hit = true; break; }
          if ( s >= 1.0 ) break;
        }
        s = min( s, 1.0 ); vec2 m = A + D * s; float r = rA + rD * s;
        if ( hit ) {
          if ( abs( rm( m ) - r0 ) < th * 0.6 ) { float lo = s - 1.5 * px, hi = s + 1.5 * px; for ( int j = 0; j < 4; j ++ ) { float md = 0.5 * ( lo + hi ); if ( rA + rD * md < rm( A + D * md ) ) hi = md; else lo = md; } m = A + D * hi; r = rA + rD * hi; }
          else { m = floor( m ) + 0.5; r = r0; }
        }
        float mz = qB + r / kq; depth = C / mz - C; float foot = ( dist + ( depth - p.z ) / max( d.z, 0.12 ) ) * uPixA, WP = float( textureSize( uRoom, 0 ).x ), lod = clamp( log2( max( 1e-3, foot * vCell.z * WP / R.x * mz ) ) - 0.3, 0.0, 5.0 ), off = 1.0 + 1.3 * exp2( lod ) * S.x / WP;
        float lim = r + th * 0.7;
        if ( ! hit && hid ) {   // this spot was hidden when the picture was taken: shelves, rails and mouldings run sideways, so take what stands in the same row beside the thing that hides it
          for ( float o = 3.0 * off; o < 400.0; o *= 1.7 ) { bool g1 = m.x - o > lo2.x && rm( m - vec2( o, 0.0 ) ) < lim, g2 = m.x + o < hi2.x && rm( m + vec2( o, 0.0 ) ) < lim; if ( g1 || g2 ) { m.x += g1 ? - o : o; break; } }
        }
        { vec2 o = vec2( off, 0.0 ); m += off * vec2( step( lim, rm( m - o ) ) - step( lim, rm( m + o ) ), step( lim, rm( m - o.yx ) ) - step( lim, rm( m + o.yx ) ) ); }   // next to something nearer the picture is tinted by it: step aside
        m = clamp( ( m / S - vCell.xy ) / vCell.zw, 0.004, 0.996 );
        vec3 t = textureLod( uRoom, vCell.xy + m * vCell.zw, lod ).rgb; return min( t / ( 1.0 - 0.98 * t ), vec3( 5.0 ) );
      }
      vec3 dye( float s ) { float k = floor( s * 8.0 ); return k < 1.0 ? vec3( 0.62, 0.57, 0.46 ) : k < 2.0 ? vec3( 0.56, 0.34, 0.3 ) : k < 3.0 ? vec3( 0.36, 0.42, 0.3 ) : k < 4.0 ? vec3( 0.6, 0.45, 0.2 ) : k < 5.0 ? vec3( 0.28, 0.35, 0.45 ) : k < 6.0 ? vec3( 0.66, 0.64, 0.6 ) : k < 7.0 ? vec3( 0.42, 0.26, 0.16 ) : vec3( 0.5, 0.44, 0.38 ); }
      vec4 cover( vec3 d, float dist, out float lace ) {   // rgb = cloth, a = how much of it is in the way
        float kind = vCov.x, amt = vCov.y, sd = vCov.z; lace = 0.0; vec2 q = vUV4.zw * vWin.zw + d.xy / max( d.z, 0.2 ) * 0.07, n = q / vWin.zw; vec3 c = dye( fract( sd * 7.13 ) ); float m = 0.0, f = 1.0, px = dist * uPixA / max( d.z, 0.2 );
        float fine = 1.0 - smoothstep( 0.012, 0.05, px );
        if ( kind < 1.5 ) { float side = min( n.x, 1.0 - n.x ), e = amt * mix( 0.55, 1.0, smoothstep( 0.0, 0.62, abs( n.y - 0.3 ) ) ); m = 1.0 - smoothstep( e - 0.012, e + 0.012, side ); f = 0.62 + 0.38 * sin( side / e * 17.0 + sd * 20.0 + n.y * 1.5 ) * fine; float v = smoothstep( 0.885, 0.9, n.y + 0.012 * sin( n.x * 40.0 ) ); f = mix( f, 0.6 + 0.3 * sin( q.x * 60.0 ) * fine, v ); m = max( m, v ); if ( fract( sd * 31.7 ) < 0.45 ) { lace = 0.32; } }
        else if ( kind < 2.5 ) { float e = 1.0 - amt; m = smoothstep( e - 0.004, e + 0.004, n.y ); c = mix( vec3( 0.6, 0.55, 0.42 ), vec3( 0.3, 0.4, 0.3 ), step( 0.7, fract( sd * 5.7 ) ) ); f = ( 0.86 + 0.14 * n.y ) * ( 1.0 - 0.3 * ( 1.0 - smoothstep( 0.0, 0.03, n.y - e ) ) ); }
        else if ( kind < 3.5 ) { float s = fract( q.y / 0.05 ), av = 0.72; m = mix( av, smoothstep( 0.0, 0.1, s ) * ( 1.0 - smoothstep( 0.66, 0.78, s ) ), 1.0 - smoothstep( 0.01, 0.03, px ) ) * step( 1.0 - amt, n.y ); c = vec3( 0.6, 0.58, 0.52 ); f = 0.72 + 0.4 * s; float tp = step( abs( abs( n.x - 0.5 ) - 0.3 ), 0.014 ); m = max( m, tp * step( 1.0 - amt, n.y ) ); }
        else if ( kind < 4.5 ) { m = smoothstep( 0.0, 0.02, abs( n.x - 0.5 - 0.02 * sin( n.y * 5.0 + sd * 9.0 ) ) - 0.006 ); f = 0.62 + 0.38 * sin( q.x * 55.0 + 2.0 * sin( q.x * 11.0 + sd * 30.0 ) ) * fine; }
        else if ( kind < 5.5 ) { float hem = 0.5 + 0.008 * sin( q.x * 70.0 ); m = max( 1.0 - smoothstep( hem - 0.01, hem, n.y ), smoothstep( 0.86, 0.87, n.y + 0.012 * sin( q.x * 42.0 ) ) ); f = 0.66 + 0.34 * sin( q.x * 62.0 + sd * 9.0 ) * fine; }
        else if ( kind < 7.5 ) { m = 0.0; lace = 0.6 + 0.16 * sin( q.x * 48.0 + 2.0 * sin( q.x * 9.0 ) ) * fine; }
        else if ( kind > 8.5 ) { vec4 z = texture2D( uNoiseG, q * 17.0 + sd ), y = texture2D( uNoiseG, q * 0.55 + sd ); m = 1.0; c = mix( vec3( 0.42, 0.46, 0.44 ), vec3( 0.34, 0.34, 0.28 ), smoothstep( 0.35, 0.0, n.y ) * 0.7 ); f = 0.7 + 0.34 * z.g * fine + 0.18 * y.r + 0.12 * n.y; }   // pebbled glass, dirty at the sill
        else { vec4 z = texture2D( uNoiseG, q * 0.8 + sd ); float s = step( 0.5, fract( ( q.x + z.r * 0.1 ) / 0.42 ) ); m = step( 0.06, z.g + 0.2 * s ); c = vec3( 0.46, 0.43, 0.36 ) * ( 0.8 + 0.2 * s ) * ( 1.0 - 0.35 * step( 0.5, fract( q.y * 38.0 ) ) * step( 0.35, z.b ) * fine ); f = 1.0; }
        return vec4( c * f, m );
      }
      vec3 leaded( vec3 d, out float lead ) {   // church glass: quarries, a coloured border and a roundel
        vec2 q = ( vUV4.zw - vec2( 0.5, 0.0 ) ) * vWin.zw; float r = length( ( q - vec2( 0.0, vWin.w * 0.66 ) ) ), rr = min( vWin.z * 0.3, 0.34 ); vec2 a = vec2( q.x + q.y * 0.62, q.x - q.y * 0.62 ) / 0.15, id = floor( a ), f = abs( fract( a ) - 0.5 ); float h = fract( sin( dot( id, vec2( 12.98, 78.23 ) ) + vCov.z ) * 43758.5 );
        vec3 c = h < 0.55 ? vec3( 0.7, 0.62, 0.36 ) : h < 0.75 ? vec3( 0.42, 0.55, 0.34 ) : h < 0.9 ? vec3( 0.34, 0.46, 0.6 ) : vec3( 0.7, 0.3, 0.16 ); lead = smoothstep( 0.44, 0.48, max( f.x, f.y ) ); float bx = vWin.z * 0.5 - abs( q.x ), by = min( vUV4.w, 1.0 - vUV4.w ) * vWin.w, bd = min( bx, by );
        if ( bd < 0.09 ) { c = fract( ( q.y + q.x ) / 0.36 ) < 0.5 ? vec3( 0.55, 0.05, 0.04 ) : vec3( 0.05, 0.1, 0.42 ); lead = max( smoothstep( 0.08, 0.09, bd ), smoothstep( 0.47, 0.49, abs( fract( ( q.y + q.x ) / 0.18 ) - 0.5 ) ) ); }
        if ( r < rr ) { float an = atan( q.y - vWin.w * 0.66, q.x ); c = r < rr * 0.42 ? vec3( 0.95, 0.8, 0.34 ) : fract( an * 1.2732 ) < 0.5 ? vec3( 0.05, 0.12, 0.55 ) : vec3( 0.6, 0.05, 0.05 ); lead = max( smoothstep( 0.9, 0.95, r / rr ), max( smoothstep( 0.05, 0.03, abs( r / rr - 0.42 ) ), step( 0.42, r / rr ) * smoothstep( 0.46, 0.49, abs( fract( an * 1.2732 * 2.0 ) - 0.5 ) ) ) ); }
        return c * ( 0.7 + 0.6 * h );
      }
      vec3 mirrored( vec3 sky, vec3 R, vec3 amb ) {   // the houses across the road stand in the shop windows; everywhere else a dark tree line
        vec3 p = vWP2; float cut = skylineCut( R, 0.04 );
        if ( abs( p.x ) < 12.0 && abs( p.z ) < 214.0 ) {
          float X = p.x > 0.0 ? - 8.7 : 8.7, t = ( X - p.x ) / ( abs( R.x ) < 1e-3 ? 1e-3 : R.x );
          if ( t > 0.0 ) {
            float tg = R.y < - 1e-3 ? ( 0.05 - p.y ) / R.y : 1e5; if ( tg < t ) return mix( amb * 0.12, sky * 0.35 + amb * 0.1, uWetW * 0.4 );
            vec3 h = p + R * t; vec4 s = textureLod( uStreet, vec2( ( h.z + 210.0 ) / 420.0, X > 0.0 ? 0.75 : 0.25 ), 0.0 ); float top = s.a * 16.0, cov = smoothstep( top + 0.12, top - 0.12, h.y ) * step( 0.5, top );
            float pn = fract( h.z / 2.1 ), shop = step( 0.62, h.y ) * step( h.y, 3.4 ) * step( 0.05, pn ), un = fract( h.z / 2.3 ), up = step( 5.3, h.y ) * step( h.y, 6.8 ) * step( 0.3, un ) * step( un, 0.72 ) * step( 7.3, top );
            float hh = fract( sin( floor( h.z / 2.3 ) * 91.7 ) * 4375.5 ), on = shop > 0.5 ? uGroups.y * 0.8 : step( 0.45, hh ) * uWindows;
            vec3 wall = s.rgb * amb * ( 0.8 + 0.4 * step( 3.55, h.y ) * step( h.y, 4.3 ) ); wall = mix( wall, amb * 0.05 + vec3( 1.0, 0.74, 0.46 ) * uBright * 0.2 * on, max( shop, up ) );
            return mix( sky * mix( 0.45, 1.0, cut ), wall, cov );
          }
        }
        return sky * cut;
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 vWinUV = vUV4.xy, q = vUV4.zw * vWin.zw; gNz = texture2D( uNoiseG, q * 0.31 + vCov.z * 7.0 ); vec4 fz = texture2D( uNoiseG, vec2( q.x * 1.9, q.y * 0.42 ) + vCov.z );
        gWob = ( vec2( fract( vCov.z * 13.7 ), fract( vCov.z * 29.3 ) ) - 0.5 ) * 0.016 + ( gNz.rg - 0.5 ) * 0.018;   // no pane sits quite true, and old glass is wavy
        float edge = min( min( vWinUV.x, 1.0 - vWinUV.x ) * vWin.z, min( vWinUV.y * 0.6, 1.0 - vWinUV.y ) * vWin.w );
        float dust = 0.006 + 0.05 * ( 1.0 - smoothstep( 0.0, 0.16, edge ) ) * fz.g + 0.03 * fz.b * fz.b * ( 1.0 - 0.6 * uWetW ); diffuseColor.rgb = vec3( 0.62, 0.6, 0.55 ) * dust;
        if ( vDec.z > 0.0 ) { vec2 u = ( vWinUV - vDecP.xy ) / vDecP.zw + 0.5; if ( u.x > 0.0 && u.x < 1.0 && u.y > 0.0 && u.y < 1.0 ) { vec4 t = texture2D( uDecal, vDec.xy + u * vDec.zw ); gInk = t.a * ( 0.86 + 0.14 * step( 0.4, fz.r ) ); diffuseColor.rgb = mix( diffuseColor.rgb, t.rgb / max( t.a, 0.02 ), gInk ); } } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = mix( 0.045, 0.45, gInk );')
      .replace('#include <normal_fragment_maps>', `{ vec3 Zw = normalize( inverseTransformDirection( normal, viewMatrix ) ), Xw = normalize( cross( vec3( 0.0, 1.0, 0.0 ), Zw ) ); normal = normalize( normal + ( viewMatrix * vec4( Xw * gWob.x + vec3( 0.0, gWob.y, 0.0 ), 0.0 ) ).xyz ); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n      material.specularColor = material.specularColorBlended = vec3( mix( 0.07, 0.04, gInk ) );')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 Nw = inverseTransformDirection( normal, viewMatrix ); radiance = mirrored( radiance, reflect( normalize( vWP2 - cameraPosition ), Nw ), ( irradiance + iblIrradiance ) * RECIPROCAL_PI ); }`)
      .replace('#include <opaque_fragment>', `
      {
        vec3 toP = vWP2 - cameraPosition; float dist = length( toP ); vec3 V = toP / dist, Z = vec3( vWin.x, 0.0, vWin.y ), X = vec3( - vWin.y, 0.0, vWin.x ), d = normalize( vec3( dot( V, X ) + gWob.x, V.y + gWob.y, max( dot( V, Z ), 0.02 ) ) );
        vec3 amb = ( irradiance + iblIrradiance ) * RECIPROCAL_PI; float gL = vLit < 0.5 ? 0.0 : vLit < 1.5 ? uGroups.x : vLit < 2.5 ? uGroups.y : vLit < 3.5 ? uGroups.z : vLit < 4.5 ? uGroups.w : uWindows, tv = 0.0, hz; vec3 lamp = vec3( 1.0 ), inside;
        if ( vLit > 4.5 ) { gL *= step( uBed, vCov.w ); tv = step( 0.86, vCov.w ) * step( vCov.w, 0.96 ) * uTV; if ( tv > 0.5 ) { lamp = vec3( 0.22, 0.34, 0.62 ) * ( 0.45 + 0.75 * fract( sin( floor( uTimeW * 6.0 + vCov.w * 40.0 ) * 12.7 ) * 4375.5 ) ); } }
        if ( vCov.x > 5.5 && vCov.x < 6.5 ) { float lead; vec3 c = leaded( d, lead ); inside = c * ( gL * uBright * 0.34 + amb * 0.05 ) * ( 1.0 - lead ); }
        else {
          vec3 pic = lookIn( vRP, d, dist, hz );
          inside = min( pic, vec3( 0.9 ) ) * amb * ( 0.07 + 0.75 / ( 1.0 + hz * hz * 0.45 ) ) + pic * lamp * gL * uBright;
          if ( vCov.x > 0.5 ) { float lace; vec4 cl = cover( d, dist, lace ); vec3 glow = vAvg * lamp * gL * uBright; float head = mix( 0.55, 1.0, smoothstep( 0.0, 0.16, ( 1.0 - vUV4.w ) * vWin.w ) );
            inside = mix( inside, vec3( 0.75 ) * ( amb * 0.8 * head + glow * 0.8 ), lace ); inside = mix( inside, cl.rgb * ( amb * 0.85 * head + glow * 0.75 ), cl.a ); }
        }
        float F = 0.07 + 0.93 * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 5.0 );
        outgoingLight += inside * ( 1.0 - F ) * ( 1.0 - gInk );
      }
      #include <opaque_fragment>`);
  };
  return m;
}

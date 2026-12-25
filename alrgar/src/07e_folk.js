// =====================================================================================
// LIFE — the townsfolk's bodies: real people built offline by tools/make_people.py (MakeHuman, CC0),
// one shared texture, three distances, a 17-bone skeleton. Every bone matrix lives in one small
// texture, so a crowd costs a handful of draw calls. If the pack is missing the plain figures in
// 07c_people.js take over.
// =====================================================================================
const FOLK = { thin: { value: 1 }, hold: [0, 0],   // how far the left and the right hand of whoever is drawn now are closed
  on: false, kinds: {}, W: 69, rows: 0, used: 0, hats: {}, props: {}, prop() {} };
const FB = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, uarmL: 5, farmL: 6, handL: 7, uarmR: 8, farmR: 9, handR: 10, thighL: 11, shinL: 12, footL: 13, thighR: 14, shinR: 15, footR: 16 };
const FPAR = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
async function loadFolk() {
  if (QS.get('folk') === '0') return; const b = packBytes('people/bodies'); if (!b || typeof DecompressionStream === 'undefined') return;
  try {
    const raw = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(raw).getUint32(0, true);
    const bm = await packImage('people/atlas', { width: P().tex < 1024 ? 3328 : 0 }); if (!bm) return;
    FOLK.head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))); FOLK.raw = raw; FOLK.base = 4 + n; FOLK.map = bitmapTex(bm, { repeat: false }); FOLK.map.wrapS = FOLK.map.wrapT = THREE.ClampToEdgeWrapping; FOLK.on = true;
  } catch (e) { console.warn('townsfolk pack', e.message); }
}
function folkGeo(l) { // undo the packing: columns of zigzag differences, indices counted back from the newest vertex
  const B = new Uint8Array(FOLK.raw, FOLK.base), n = l.n, un = (o, k, bits, out, step = k) => { const N = n * k, m = bits === 16 ? 0xffff : 0xff; for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) { const j = o + c * n + i, z = bits === 16 ? B[j] | (B[j + N] << 8) : B[j]; a = (a + ((z >>> 1) ^ -(z & 1))) & m; out[i * step + c] = a; } } return out; };
  const g = new THREE.InstancedBufferGeometry(), q = un(l.pos, 3, 16, new Int16Array(n * 3)), P3 = new Float32Array(n * 3), N4 = un(l.nor, 3, 8, new Int8Array(n * 4), 4), uv = un(l.uv, 2, 16, new Uint16Array(n * 2)), W4 = new Uint8Array(n * 4), B4 = new Uint8Array(n * 4), idx = new Uint16Array(l.t * 3);
  for (let i = 0; i < n * 3; i++) P3[i] = q[i] / 8192; for (let i = 0; i < n; i++) { N4[i * 4 + 3] = B[l.reg + i]; uv[i * 2 + 1] = 65535 - uv[i * 2 + 1]; for (let c = 0; c < 4; c++) { W4[i * 4 + c] = B[l.w + c * n + i]; B4[i * 4 + c] = B[l.b + c * n + i]; } }
  for (let i = 0, h = 0, N = l.t * 3; i < N; i++) { const v = h - (B[l.idx + i] | (B[l.idx + N + i] << 8)); idx[i] = v; if (v >= h) h = v + 1; }
  g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N4, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('aBone', new THREE.BufferAttribute(B4, 4)); g.setAttribute('aWgt', new THREE.BufferAttribute(W4, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute('aGrip', new THREE.BufferAttribute(l.grip === undefined ? new Int8Array(n * 4) : un(l.grip, 4, 8, new Int8Array(n * 4)), 4, true)); return g;   // the way from the loose hand to the closed one (full scale 8 cm), or with .w set how a face moves (07ec_faces.js)
}
// Light on cloth, skin and hair creeps round a body, and the lit ground sends some back: without it a street lamp cuts a person into an orange and a black half.
const SOFT_LIGHT = (() => { const a = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', b = 'vec3 irradiance = dotNL * directLight.color;', c = THREE.ShaderChunk.lights_physical_pars_fragment; if (!c.includes(a) || !c.includes(b)) { console.warn('soft light on people skipped: three.js changed its light chunk'); return '#include <lights_physical_pars_fragment>'; }
  return c.replace(b, 'float dm = max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) / 7.5; dm *= dm; vec3 soft = directLight.color / sqrt( sqrt( 1.0 + dm * dm ) );   /* a sleeve right beside a lamp is bright, not white hot */\n\tvec3 irradiance = dotNL * soft * ( 0.12 + 0.88 * smoothstep( - 0.75, 0.1, dot( geometryViewDir, directLight.direction ) ) );   /* a lamp straight behind somebody gives a soft edge, not a string of sparks along every hair and stitch */')
    .replace(a, 'float wl = saturate( ( dot( geometryNormal, directLight.direction ) + 0.38 ) / 1.38 );\n\treflectedLight.directDiffuse += soft * ( wl * wl * 0.94 + 0.06 ) * diffuseBRDF * ( 1.0 - F );'); })();
// The skirt of a coat hangs over the legs: whatever of it lies over a thigh keeps to its own side of it, however far the leg swings. Columns 56 to 59: where the thighs are (left from, to; right from, to) and in .w their radius, the rest place of their middle (x, z), the height of the hip
const SKIRT = `
  if ( int( aNr.w * 127.0 + 0.5 ) == 1 ) { int row = int( aRow + 0.5 ), b0 = int( aBone.x + 0.5 ); float hipY = texelFetch( uBones, ivec2( 59, row ), 0 ).w; if ( position.y < hipY + 0.2 && ( b0 < 3 || b0 > 10 ) ) { bool lf = position.x > 0.0; int k = lf ? 56 : 58, tb = lf ? 33 : 42;
    vec4 p0 = texelFetch( uBones, ivec2( k, row ), 0 ), p1 = texelFetch( uBones, ivec2( k + 1, row ), 0 ); float rr = texelFetch( uBones, ivec2( 56, row ), 0 ).w; vec2 mid = vec2( texelFetch( uBones, ivec2( 57, row ), 0 ).w * ( lf ? 1.0 : - 1.0 ), texelFetch( uBones, ivec2( 58, row ), 0 ).w );
    vec3 side = vec3( position.x - mid.x, 0.0, position.z - mid.y ), n = vec3( dot( texelFetch( uBones, ivec2( tb, row ), 0 ).xyz, side ), dot( texelFetch( uBones, ivec2( tb + 1, row ), 0 ).xyz, side ), dot( texelFetch( uBones, ivec2( tb + 2, row ), 0 ).xyz, side ) ), ax = p1.xyz - p0.xyz, v = transformed - p0.xyz; float t = clamp( dot( v, ax ) / dot( ax, ax ), 0.0, 1.0 ); v -= ax * t; n = normalize( n - ax * dot( n, ax ) / dot( ax, ax ) );
    float a = dot( v, n ), rt = rr * ( 1.0 - 0.1 * t ), q2 = rt * rt - ( dot( v, v ) - a * a ); if ( q2 > 0.0 && rr > 0.0 ) { float h = sqrt( q2 ), e = a - h - 0.012; if ( e < 0.0 ) transformed += n * ( h + 0.012 * exp( max( e, - 0.3 ) / 0.036 ) - a ) * smoothstep( 0.0, 0.035, abs( position.x ) ) * smoothstep( 0.2, 0.09, position.y - hipY ); } } }`;
// The cuffs of the barn coat were wide enough for two wrists and followed the hand, so a bent wrist opened them like a funnel: closer round the wrist, and held by the forearm
function trimCuffs(g, J) {
  const V = g.attributes.position.array, N = g.attributes.normal.array, B = g.attributes.aBone.array, W = g.attributes.aWgt.array; for (const arm of [5, 8]) { const e = (arm + 1) * 3, h = (arm + 2) * 3, d = [0, 1, 2].map((k) => J[h + k] - J[e + k]), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    for (let i = 0; i < V.length / 3; i++) { if (N[i * 4 + 3] !== 1 || V[i * 3] * J[h] < 0 || B[i * 4] < arm || B[i * 4] > arm + 2) continue; const p = [0, 1, 2].map((k) => V[i * 3 + k] - J[e + k]), t = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / L; if (t < 0.55 || t > 1.4) continue; const q = p.map((v, k) => v - d[k] * t), r = Math.hypot(...q), f = r > 0.036 ? lerp(1, (0.036 + (r - 0.036) * 0.42) / r, smooth(0.55, 1, t)) : 1; for (let k = 0; k < 3; k++) V[i * 3 + k] += q[k] * (f - 1);
      let a = -1, b = -1; for (let k = 0; k < 4; k++) { if (B[i * 4 + k] === arm + 2 && W[i * 4 + k]) a = k; if (B[i * 4 + k] === arm + 1) b = k; } if (a < 0) continue; if (b < 0) { B[i * 4 + a] = arm + 1; continue; } const m = Math.round(W[i * 4 + a] * 0.75); W[i * 4 + a] -= m; W[i * 4 + b] = Math.min(255, W[i * 4 + b] + m); } }
}
// Inside a bent elbow or knee the two halves of a sleeve would go through each other and show their open ends. Each half stops at the plane that halves the angle, like cloth pressed into a crease. Columns 60 to 67: for either elbow and either knee the joint (.w: how far it is bent, 0 to 1) and the normal of that plane, towards the hand or foot
const CREASE = `
  { int b1 = int( aBone.x + 0.5 ), hg = b1 == 5 || b1 == 6 ? 0 : b1 == 8 || b1 == 9 ? 1 : b1 == 11 || b1 == 12 ? 2 : b1 == 14 || b1 == 15 ? 3 : - 1; if ( hg > 1 && int( aNr.w * 127.0 + 0.5 ) == 1 ) hg = - 1;
    if ( hg >= 0 ) { int row = int( aRow + 0.5 ); vec4 hp = texelFetch( uBones, ivec2( 60 + hg * 2, row ), 0 ); if ( hp.w > 0.0 ) { vec3 hn = texelFetch( uBones, ivec2( 61 + hg * 2, row ), 0 ).xyz; int up = hg == 0 ? 5 : hg == 1 ? 8 : hg == 2 ? 11 : 14; float ww = 0.0; for ( int i = 0; i < 4; i ++ ) { int k = int( aBone[ i ] + 0.5 ); ww += k == up ? - aWgt[ i ] : k == up + 1 ? aWgt[ i ] : 0.0; }
      float cd = dot( transformed - hp.xyz, hn ); if ( cd * ww < 0.0 ) transformed -= hn * cd * hp.w; } } }`;
// Somebody the sea has had for seventy years (column 55: how drowned, how far gone to water, height and depth of the eyes; vDq is measured from between them): skin without blood, sunk eyes like boiled ones,
// black water out of the corners, weed and salt in the cloth, all of it wet; and he comes apart in patches
const DROWNED = `
  float drM = 0.5; if ( vDr.x > 0.0 ) { vec3 q = vDq; float sd = vDr.w * 40.0, n1 = sin( q.x * 47.0 + 3.0 * sin( q.y * 31.0 + sd ) ) * sin( q.z * 43.0 + 3.0 * sin( q.x * 29.0 + q.y * 9.0 ) ), n2 = sin( q.y * 13.0 + 2.0 * sin( q.x * 17.0 + sd * 2.0 ) ) * sin( q.x * 11.0 + 2.0 * sin( q.z * 19.0 + q.y * 7.0 ) ), n3 = sin( q.y * 137.0 + 4.0 * sin( q.x * 61.0 ) ) * sin( q.x * 113.0 + 4.0 * sin( q.z * 83.0 + q.y * 37.0 ) ); drM = 0.5 + 0.22 * n1 + 0.28 * n2;
    if ( vDr.y > 0.0 && drM * 0.6 - 0.4 * q.y / 1.7 < vDr.y * 1.14 - 0.1 ) discard;
    float l = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); bool front = q.z > - 0.035; vec2 fc = vec2( abs( q.x ) - 0.0315, q.y );
    if ( vDr.z > 0.5 ) diffuseColor.rgb = fc.y > - 0.035 ? mix( vec3( 0.3, 0.32, 0.29 ), diffuseColor.rgb, 0.12 ) : vec3( 0.05, 0.045, 0.03 );
    else if ( abs( vTint.a - 0.56 ) <= 0.005 ) {
      vec3 c = mix( vec3( 0.185, 0.19, 0.165 ), vec3( 0.105, 0.115, 0.105 ), smoothstep( 0.35, 0.8, drM ) ); c = mix( c, vec3( 0.13, 0.095, 0.115 ), 0.55 * smoothstep( 0.35, 0.0, drM ) ); c *= ( - 0.01 + 1.75 * l ) * ( 0.93 + 0.14 * n3 );
      float vn = smoothstep( 0.13, 0.0, abs( sin( q.x * 71.0 + 4.0 * sin( q.y * 41.0 + 2.0 * sin( q.z * 33.0 ) ) ) ) ) * smoothstep( 0.4, 0.75, drM ); c = mix( c, vec3( 0.04, 0.04, 0.065 ), 0.3 * vn );
      if ( front && q.y > - 0.17 ) { float sk = 1.0 - smoothstep( 0.008, 0.036, length( vec2( fc.x * 0.9, ( fc.y + 0.003 ) * 1.35 ) ) ); c *= 1.0 - 0.78 * sk;
        float ch = ( 1.0 - smoothstep( 0.012, 0.04, length( vec2( abs( q.x ) - 0.045, ( q.y + 0.062 ) * 0.7 ) ) ) ); c *= 1.0 - 0.38 * ch;   /* cheeks fallen in */
        float lp = 1.0 - smoothstep( 0.6, 1.15, length( vec2( q.x / 0.028, ( q.y + 0.0715 ) / 0.0105 ) ) ); c = mix( c, vec3( 0.035, 0.036, 0.05 ), 0.85 * lp );
        float w1 = abs( fc.x + 0.004 + 0.005 * sin( q.y * 95.0 + sd + sign( q.x ) ) ), run = ( 1.0 - smoothstep( 0.0012, 0.0052, w1 ) ) * smoothstep( - 0.085 - 0.03 * sin( sd + sign( q.x ) * 2.0 ), - 0.02, q.y ) * step( q.y, - 0.006 ); float w2 = abs( abs( q.x ) - 0.021 + 0.003 * sin( q.y * 120.0 + sd ) ); run = max( run, ( 1.0 - smoothstep( 0.001, 0.005, w2 ) ) * step( q.y, - 0.07 ) * smoothstep( - 0.135, - 0.08, q.y ) ); c = mix( c, vec3( 0.012, 0.014, 0.012 ), 0.8 * run ); }
      diffuseColor.rgb = c; }
    else if ( abs( vTint.a - 0.6 ) > 0.01 ) { vec3 c = diffuseColor.rgb; if ( abs( vTint.a - 0.72 ) < 0.01 ) c = mix( c, vec3( 0.5, 0.5, 0.4 ) * l, 0.7 ) * 0.4;   /* shirt, tie, shoes: the colour is long gone */
      float dm2 = drM + 0.13 * n3 + 0.05 * sin( q.x * 290.0 + 3.0 * sin( q.y * 23.0 ) ); c *= ( 0.5 + 0.34 * smoothstep( 0.2, 0.75, dm2 ) - 0.2 * smoothstep( - 0.75, - 1.45, q.y ) ) * ( 0.9 + 0.16 * n3 ); c = mix( c, vec3( 0.012, 0.015, 0.006 ), 0.7 * smoothstep( 0.7, 0.86, dm2 ) );
      vec3 g = q * 78.0, id = floor( g ); float h = fract( sin( dot( id, vec3( 12.99, 78.23, 37.72 ) ) ) * 43758.5 ), bd = length( fract( g ) - 0.5 ); float cl = smoothstep( 0.24, 0.12, drM ); if ( h < 0.55 * cl && bd < 0.36 + 0.12 * h ) c = mix( vec3( 0.12, 0.115, 0.095 ), vec3( 0.02 ), smoothstep( 0.2, 0.12, bd ) );   /* barnacles, in colonies */
      diffuseColor.rgb = c; } }
`;
const FHINGE = [5, 8, 11, 14], _fh = new Float32Array(9);
// A second step beyond the hand that holds a cup: thumb and fingers go on round whatever lies in it (a stock, a handle), each keeping its distance from the middle. FOLK.hold 1: the cup, 2: the fist
function closeFist(g, K) {
  const V = g.attributes.position.array, N = g.attributes.normal.array, B = g.attributes.aBone.array, G = g.attributes.aGrip.array, F = new Int8Array(V.length / 3 * 4), u = K.h / 1.75, c = GRIP.tube;
  for (let i = 0; i < V.length / 3; i++) { const h = B[i * 4]; if (N[i * 4 + 3] !== 4 || (h !== 7 && h !== 10)) continue; const s = h === 7 ? -1 : 1, x = s * (V[i * 3] + G[i * 4] / 127 * 0.08 - K.J[h * 3]) + c[0] * u, r = V[i * 3 + 1] + G[i * 4 + 1] / 127 * 0.08 - K.J[h * 3 + 1] - c[1] * u; if (x <= 0) continue; const a = Math.min(x / (0.043 * u), 1.6); F[i * 4] = Math.round(clamp(s * (Math.abs(r) * Math.sin(a) - x) / 0.08, -1, 1) * 127); F[i * 4 + 1] = Math.round(clamp((r * Math.cos(a) - r) / 0.08, -1, 1) * 127); }
  g.setAttribute('aFist', new THREE.BufferAttribute(F, 4, true));
}
function thighOf(K) {   // the middle and the thickness of his left thigh in its trouser leg, at rest
  if (K.leg2) return K.leg2; const A = K.meshes[0].geometry.attributes, V = A.position.array, N = A.aNr.array, B = A.aBone.array, J = K.J, h = [J[33], J[34], J[35]], d = [J[36] - h[0], J[37] - h[1], J[38] - h[2]], L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const at = (t0) => { const Q = []; for (let i = 0; i < V.length / 3; i++) { if (N[i * 4 + 3] !== 2 || B[i * 4] !== 11) continue; const x = V[i * 3] - h[0], y = V[i * 3 + 1] - h[1], z = V[i * 3 + 2] - h[2], t = (x * d[0] + y * d[1] + z * d[2]) / L; if (Math.abs(t - t0) < 0.09) Q.push([V[i * 3], V[i * 3 + 2]]); } if (Q.length < 8) return null; const m = (k) => { const s = Q.map((q) => q[k]).sort((a, b) => a - b), n = s.length - 1; return (s[Math.round(n * 0.03)] + s[Math.round(n * 0.97)]) / 2; }, cx = m(0), cz = m(1), r = Q.map((q) => Math.hypot(q[0] - cx, q[1] - cz)).sort((a, b) => a - b); return { p: [cx, h[1] + d[1] * t0, cz], r: r[Math.round((r.length - 1) * 0.9)] }; };
  const a = at(0.2), b = at(0.55); return K.leg2 = a && b ? { a: a.p, b: b.p, r: Math.max(a.r, b.r / 0.9), hip: h[1] } : { a: h, b: [J[36], J[37], J[38]], r: 0, hip: h[1] };
}
function folkLegs(D, K, o0, s) {
  const T = thighOf(K), put = (c, b, p, m, w) => { const o = o0 + b * 12, q = o0 + c * 4, x = p[0] * m; D[q] = D[o] * x + D[o + 1] * p[1] + D[o + 2] * p[2] + D[o + 3]; D[q + 1] = D[o + 4] * x + D[o + 5] * p[1] + D[o + 6] * p[2] + D[o + 7]; D[q + 2] = D[o + 8] * x + D[o + 9] * p[1] + D[o + 10] * p[2] + D[o + 11]; D[q + 3] = w; };
  for (let i = 0; i < 4; i++) { const J = K.J; for (let k = 0; k < 3; k++) { const b = FHINGE[i] + k, o = o0 + b * 12, x = J[b * 3], y = J[b * 3 + 1], z = J[b * 3 + 2]; for (let c = 0; c < 3; c++) _fh[k * 3 + c] = D[o + c * 4] * x + D[o + c * 4 + 1] * y + D[o + c * 4 + 2] * z + D[o + c * 4 + 3]; }
    const ax = _fh[3] - _fh[0], ay = _fh[4] - _fh[1], az = _fh[5] - _fh[2], bx = _fh[6] - _fh[3], by = _fh[7] - _fh[4], bz = _fh[8] - _fh[5], la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1, nx = ax / la + bx / lb, ny = ay / la + by / lb, nz = az / la + bz / lb, l = Math.hypot(nx, ny, nz) || 1, q = o0 + (60 + i * 2) * 4; D[q] = _fh[3]; D[q + 1] = _fh[4]; D[q + 2] = _fh[5]; D[q + 3] = smooth(0.35, -0.1, l * l / 2 - 1) * (l > 0.2 ? 1 : 0); D[q + 4] = nx / l; D[q + 5] = ny / l; D[q + 6] = nz / l; }
  put(56, 11, T.a, 1, T.r * s); put(57, 11, T.b, 1, T.a[0]); put(58, 14, T.a, -1, T.a[2]); put(59, 14, T.b, -1, T.hip);
}
function folkPatch(m, depth) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBones = { value: FOLK.tex }; sh.uniforms.uThin = FOLK.thin;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D uBones; attribute vec4 aBone, aWgt, aNr, aGrip, aFist; attribute float aRow; vec4 fkA, fkB, fkC; vec3 fkPos; ${depth ? '' : 'varying vec4 vTint, vDr; varying vec3 vDq;'}`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      { int row = int( aRow + 0.5 ); fkA = vec4( 0.0 ); fkB = vec4( 0.0 ); fkC = vec4( 0.0 ); float ws = 0.0;
        for ( int i = 0; i < 4; i ++ ) { float w = aWgt[ i ]; if ( w > 0.0 ) { ws += w; int k = int( aBone[ i ] + 0.5 ) * 3; fkA += w * texelFetch( uBones, ivec2( k, row ), 0 ); fkB += w * texelFetch( uBones, ivec2( k + 1, row ), 0 ); fkC += w * texelFetch( uBones, ivec2( k + 2, row ), 0 ); } }
        fkA /= ws; fkB /= ws; fkC /= ws;
        int rg = int( aNr.w * 127.0 + 0.5 ); vec4 tn = texelFetch( uBones, ivec2( 50 + max( rg, 1 ), row ), 0 ); ${depth ? '' : 'vec4 dw = texelFetch( uBones, ivec2( 55, row ), 0 ); vDq = position - vec3( 0.0, dw.z, dw.w ); vDr = vec4( dw.xy, rg == 0 && vDq.z > - 0.03 && vDq.y > - 0.12 && abs( vDq.x ) < 0.055 ? 1.0 : 0.0, dw.x > 0.0 ? texelFetch( uBones, ivec2( 54, row ), 0 ).a : 0.0 ); vTint = vec4( rg == 0 || rg == 4 ? vec3( 1.0 ) : tn.rgb, rg == 4 ? 0.56 : rg == 3 ? 0.6 : rg == 0 ? 0.72 : rg == 1 ? texelFetch( uBones, ivec2( 54, row ), 0 ).r : 0.94 );'} fkPos = position; if ( aGrip.w != 0.0 ) { vec4 fc = texelFetch( uBones, ivec2( 68, row ), 0 ); vec3 fd = aGrip.xyz * 0.016; float q = ( abs( aGrip.w ) * 127.0 - 1.0 ) / 126.0;   /* a face: above 0 the mouth, below 0 lids and brows */
          if ( aGrip.w > 0.0 ) fkPos += fd * fc.x + q * fc.z * 0.013 * vec3( sign( position.x ) * 0.43, fc.z > 0.0 ? 0.85 : - 0.1, fc.z > 0.0 ? - 0.3 : - 0.5 ); else { fkPos += fd * fc.y; fkPos.y += q * 0.0063 * fc.w; } }
        else if ( aGrip.x != 0.0 || aGrip.y != 0.0 || aGrip.z != 0.0 ) { vec4 gp = texelFetch( uBones, ivec2( 54, row ), 0 ); float gh = position.x > 0.0 ? gp.g : gp.b; fkPos += aGrip.xyz * 0.08 * min( gh, 1.0 ) + aFist.xyz * 0.08 * max( gh - 1.0, 0.0 ); }   /* fingers close round what they hold */
        if ( rg == 0 && aGrip.w == 0.0 ) { vec4 ey = texelFetch( uBones, ivec2( 55, row ), 0 ); vec3 c = vec3( sign( position.x ) * texelFetch( uBones, ivec2( 65, row ), 0 ).w, ey.zw ), v = position - c; if ( dot( v, v ) < 0.00042 ) { float a = texelFetch( uBones, ivec2( 61, row ), 0 ).w, b = - texelFetch( uBones, ivec2( 63, row ), 0 ).w; v.yz = mat2( cos( b ), sin( b ), - sin( b ), cos( b ) ) * v.yz; v.xz = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * v.xz; fkPos = c + v; } }   /* the eyes look about */
        if ( rg == 3 && tn.a > 0.1 ) { vec2 hz = vec2( 0.0, texelFetch( uBones, ivec2( 51, row ), 0 ).a ); float hu = smoothstep( tn.a - 0.03, tn.a + 0.01, position.y ); fkPos.xz = hz + ( position.xz - hz ) * mix( 1.0, 0.84, hu ); fkPos.y = min( position.y, tn.a + texelFetch( uBones, ivec2( 52, row ), 0 ).a ); } }`)
      .replace('#include <beginnormal_vertex>', depth ? '#include <beginnormal_vertex>' : 'vec3 objectNormal = vec3( dot( fkA.xyz, aNr.xyz ), dot( fkB.xyz, aNr.xyz ), dot( fkC.xyz, aNr.xyz ) );')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( dot( fkA, vec4( fkPos, 1.0 ) ), dot( fkB, vec4( fkPos, 1.0 ) ), dot( fkC, vec4( fkPos, 1.0 ) ) );' + SKIRT + CREASE);
    if (!depth) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTint, vDr; varying vec3 vDq; uniform float uThin;').replace('#include <lights_physical_pars_fragment>', SOFT_LIGHT).replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= vTint.rgb; if ( abs( vTint.a - 0.6 ) > 0.01 ) diffuseColor.a = 1.0;   /* only hair has gaps to look through */\n  else if ( vDq.y < - 0.03 && vDq.z > - 0.06 ) { float bs = atan( vDq.x, vDq.z + 0.085 ) * 0.09, bw = bs * 5200.0 + 2.6 * sin( vDq.y * 95.0 + bs * 310.0 ), bk = 1.0 - smoothstep( 0.9, 2.4, fwidth( bw ) ), bn = 0.55 * sin( bw ) + 0.45 * sin( bw * 0.47 + 3.5 * sin( vDq.y * 52.0 + bs * 130.0 ) ); diffuseColor.a += 0.42 * bk * bn; diffuseColor.rgb *= 1.0 + 0.34 * bk * bn; }   /* a loose beard up close: single hairs, finer than the picture can hold */\n' + DROWNED + '  { float nd = length( vViewPosition ); if ( nd < 0.5 && uThin > 0.5 && smoothstep( 0.22, 0.5, nd ) < fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; }   /* whoever is right in front of the camera thins out instead of being cut open */\n').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vDr.x > 0.0 ? ( vDr.z > 0.5 ? 0.14 : abs( vTint.a - 0.56 ) <= 0.005 ? 0.55 : 0.78 - 0.2 * smoothstep( 0.45, 0.75, drM + 0.1 * sin( vDq.x * 170.0 + 3.0 * sin( vDq.y * 14.0 ) ) ) ) : vTint.a;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); { vec3 vd = normalize( vViewPosition ); float nv = dot( normal, vd ); if ( nv < 0.12 ) normal = normalize( normal + vd * ( 0.12 - nv ) ); } vec3 nonPerturbedNormal = normal;').replace('#include <opaque_fragment>', `if ( abs( vTint.a - 0.56 ) <= 0.005 ) outgoingLight -= totalSpecular * 0.95 * ( 1.0 - smoothstep( 0.012, 0.04, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) );   /* cropped hair and brows painted on the skin: no wet grey sheen */
      if ( abs( vTint.a - 0.6 ) <= 0.01 ) { outgoingLight -= totalSpecular * ( 0.5 - 0.08 * smoothstep( 0.02, 0.2, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) ); outgoingLight *= mix( 0.62, 1.0, smoothstep( 0.03, 0.2, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) ); outgoingLight /= 1.0 + dot( outgoingLight, vec3( 0.3, 0.6, 0.1 ) ) / ( 0.045 + 1.5 * dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) );   /* strands swallow a strong lamp overhead: brown hair must not light up like a bald head */ }   /* hair shines strand by strand, not like a helmet */
      else { vec3 gn = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ); gn *= sign( dot( gn, vViewPosition ) ); outgoingLight *= mix( uThin > 0.5 ? 0.12 : 1.0, 1.0, smoothstep( - 0.05, 0.4, dot( normalize( vNormal ), gn / max( length( gn ), 1e-9 ) ) ) ); }   // cloth seen from inside, or pinched under an arm, lies in shade
      #include <opaque_fragment>`);   // cloth folded over itself keeps facing the way it was sewn, and never turns so far away that it mirrors the sky
  };
  m.customProgramCacheKey = () => 'folk' + (depth ? 'D' : ''); return m;
}
function buildFolk() {
  buildShades(); if (!FOLK.on) return; const N = PEOPLE.N + 12 + 20; FOLK.rows = N; FOLK.data = new Float32Array(FOLK.W * N * 4);
  FOLK.tex = new THREE.DataTexture(FOLK.data, FOLK.W, N, THREE.RGBAFormat, THREE.FloatType); FOLK.tex.minFilter = FOLK.tex.magFilter = THREE.NearestFilter; FOLK.tex.generateMipmaps = false; FOLK.tex.needsUpdate = true;
  const mat = roomFill(folkPatch(new THREE.MeshStandardMaterial({ map: FOLK.map, roughness: 0.82, alphaTest: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.9 }))), dm = folkPatch(new THREE.MeshDepthMaterial({ map: FOLK.map, alphaTest: 0.45, side: THREE.DoubleSide }), true);
  for (const p of FOLK.head.people) {
    const K = { id: p.id, h: p.height, J: Float32Array.from(p.joints.flat()), ends: p.ends, meshes: [], n: [0, 0, 0], leg: 0 };
    K.meshes = p.lods.map((l) => { const g = folkGeo(l); if (p.id === 'wade') trimCuffs(g, K.J); if (p.id === 'wade' || p.id === 'gus') closeFist(g, K); g.setAttribute('aNr', g.attributes.normal); const row = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', row); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dm; m.frustumCulled = false; m.castShadow = !P().stillShadow; m.receiveShadow = true; m.visible = false; scene.add(m); return m; });   // where the shadow map stands still, a walker would leave his shadow behind
    const J = K.J, y = (b) => J[FB[b] * 3 + 1]; K.leg = y('thighL') - y('footL'); K.ankle = y('footL'); K.thigh = y('thighL') - y('shinL'); K.girth = p.girth; K.head = p.head; FOLK.kinds[p.id] = K;
  }
  const hm = roomFill(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, side: THREE.DoubleSide })), mk = (g, n = N) => { const m = new THREE.InstancedMesh(g, hm, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.setColorAt(0, _white); scene.add(m); return m; };
  FOLK.hats = buildHats(N);
  const tube = (r0, r1, len, c) => { const q = new THREE.CylinderGeometry(r1, r0, len, 8); q.rotateX(Math.PI / 2); q.translate(0, 0, len / 2); return setColor(q, new THREE.Color(c)); };
  FOLK.props = { cig: mk(BGU.mergeGeometries([tube(0.004, 0.004, 0.022, 0xb08848), (() => { const q = tube(0.004, 0.004, 0.052, 0xe8e6e0); q.translate(0, 0, 0.022); return q; })()]), 10), rod: mk(BGU.mergeGeometries([tube(0.013, 0.013, 0.34, 0x6a5236), (() => { const q = tube(0.006, 0.0018, 2.3, 0x2a2622); q.translate(0, 0, 0.34); return q; })(), (() => { const q = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12); q.rotateZ(Math.PI / 2); q.translate(0, -0.045, 0.3); return setColor(q, new THREE.Color(0x3a3a3e)); })()]), 4) };
  Object.assign(FOLK.props, handyProps(mk));   // flashlight, lighter, cups: 08gc_handy.js
  { const L = {}; Object.assign(FOLK.props, gunProps((g, n, rough) => { const m = mk(g, n); m.material = L[rough] || (L[rough] = roomFill(new THREE.MeshStandardMaterial({ roughness: rough, vertexColors: true, side: THREE.DoubleSide }))); return m; })); Object.assign(FOLK.props, drownProps((g, n, rough) => { const m = mk(g, n); m.material = L[rough] || (L[rough] = roomFill(new THREE.MeshStandardMaterial({ roughness: rough, vertexColors: true, side: THREE.DoubleSide }))); return m; })); if (FOLK.kinds.wade) FOLK.sling = slingMesh(FOLK.kinds.wade, mat, dm); }   // the guns: 08h_gun_models.js
  FOLK.prop = (n, m, c = _white) => { const M = FOLK.props[n]; if (M.count < M.instanceMatrix.count) { M.setMatrixAt(M.count, m); M.setColorAt(M.count, c); M.count++; } };
}
// ---------- the soft shade a body lays on the ground under a grey sky: one broad patch and a darker one under each shoe or paw ----------
const SHADES = { m: null, n: 0, N: 170 };
function buildShades() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 8; i++) { const r = i / 8; g.addColorStop(r, `rgba(255,255,255,${(Math.pow(Math.max(0, 1 - r * r), 1.6)).toFixed(3)})`); } x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); geo.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(SHADES.N), 1).setUsage(THREE.DynamicDrawUsage));
  const t = new THREE.CanvasTexture(c), mat = new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, depthWrite: false });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK;').replace('#include <project_vertex>', `vK = aK;
      #include <project_vertex>
      mvPosition.xyz *= 1.0 - 0.025 / max( length( mvPosition.xyz ), 0.3 ); gl_Position = projectionMatrix * mvPosition;   /* a hand's breadth nearer, so uneven ground cannot swallow it */`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a * vK;'); }; mat.customProgramCacheKey = () => 'shade';
  const m = SHADES.m = new THREE.InstancedMesh(geo, mat, SHADES.N); m.count = 0; m.frustumCulled = false; m.renderOrder = -1; scene.add(m);
}
const _shN = new THREE.Vector3(), _shX = new THREE.Vector3(), _shZ = new THREE.Vector3(), _shM = new THREE.Matrix4();
function shadeSlope(x, z, y) { const e = 0.35, a = groundHeight(x + e, z, y) - groundHeight(x - e, z, y), b = groundHeight(x, z + e, y) - groundHeight(x, z - e, y); return Math.abs(a) > 0.4 || Math.abs(b) > 0.4 || Math.abs(a) + Math.abs(b) < 0.004 ? _shN.set(0, 1, 0) : _shN.set(-a, 2 * e, -b).normalize(); }   // call once per body; the patches below reuse it
function sendShades() { const m = SHADES.m; if (!m) return; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aK.needsUpdate = true; }
function layShade(x, y, z, yaw, w, l, k) { const S = SHADES, i = S.m ? S.m.count : S.N; if (i >= S.N || k < 0.02) return; _shZ.set(Math.sin(yaw), 0, Math.cos(yaw)); _shX.crossVectors(_shN, _shZ).normalize(); _shZ.crossVectors(_shX, _shN); _shM.makeBasis(_shX.multiplyScalar(w), _shN, _shZ.multiplyScalar(l)).setPosition(x, y + 0.012, z); _shX.set(0, 0, 0); S.m.setMatrixAt(i, _shM); S.m.geometry.attributes.aK.array[i] = k; S.m.count++; }
// ---------- the skeleton ----------
const _fR = new Float32Array(17 * 9), _fP = new Float32Array(17 * 3), _fL = new Float32Array(17 * 9);
function fRot(b, rx, ry, rz, limb) { // limb: twist about its own length first (z·x·y); otherwise turn, nod, tilt (y·x·z)
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), o = b * 9, L = _fL;
  if (limb) { L[o] = cz * cy - sz * sx * sy; L[o + 1] = -sz * cx; L[o + 2] = cz * sy + sz * sx * cy; L[o + 3] = sz * cy + cz * sx * sy; L[o + 4] = cz * cx; L[o + 5] = sz * sy - cz * sx * cy; L[o + 6] = -cx * sy; L[o + 7] = sx; L[o + 8] = cx * cy; }
  else { L[o] = cy * cz + sy * sx * sz; L[o + 1] = -cy * sz + sy * sx * cz; L[o + 2] = sy * cx; L[o + 3] = cx * sz; L[o + 4] = cx * cz; L[o + 5] = -sx; L[o + 6] = -sy * cz + cy * sx * sz; L[o + 7] = sy * sz + cy * sx * cz; L[o + 8] = cy * cx; }
}
function fSolve(J, hx, hy, hz) { // chain the bones; hips' joint at (hx, hy, hz)
  const R = _fR, L = _fL, Q = _fP; for (let i = 0; i < 9; i++) R[i] = L[i]; Q[0] = hx; Q[1] = hy; Q[2] = hz;
  for (let b = 1; b < 17; b++) { const p = FPAR[b], a = p * 9, o = b * 9, dx = J[b * 3] - J[p * 3], dy = J[b * 3 + 1] - J[p * 3 + 1], dz = J[b * 3 + 2] - J[p * 3 + 2];
    for (let i = 0; i < 3; i++) { const r0 = R[a + i * 3], r1 = R[a + i * 3 + 1], r2 = R[a + i * 3 + 2]; Q[b * 3 + i] = Q[p * 3 + i] + r0 * dx + r1 * dy + r2 * dz; R[o + i * 3] = r0 * L[o] + r1 * L[o + 3] + r2 * L[o + 6]; R[o + i * 3 + 1] = r0 * L[o + 1] + r1 * L[o + 4] + r2 * L[o + 7]; R[o + i * 3 + 2] = r0 * L[o + 2] + r1 * L[o + 5] + r2 * L[o + 8]; } }
}
function fIK(J, a, tx, ty, tz, px, py, pz) { // bend bones a and a+1 so that a+2 sits at (tx, ty, tz); the joint between them points toward (px, py, pz)
  const b = a + 1, h = a + 2, Q = _fP, R = _fR, n0 = a > 10 ? 1 : -1, sx = Q[a * 3], sy = Q[a * 3 + 1], sz = Q[a * 3 + 2];
  const a0 = [J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2]], b0 = [J[h * 3] - J[b * 3], J[h * 3 + 1] - J[b * 3 + 1], J[h * 3 + 2] - J[b * 3 + 2]], L1 = Math.hypot(...a0), L2 = Math.hypot(...b0);
  let ux = tx - sx, uy = ty - sy, uz = tz - sz; const l = Math.hypot(ux, uy, uz) || 1e-4; ux /= l; uy /= l; uz /= l; const d = clamp(l, Math.abs(L1 - L2) + 0.03, (L1 + L2) * 0.997), k = px * ux + py * uy + pz * uz;
  let vx = px - k * ux, vy = py - k * uy, vz = pz - k * uz; const vl = Math.hypot(vx, vy, vz) || 1e-4; vx /= vl; vy /= vl; vz /= vl;
  const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), ex = ux * ca + vx * sa, ey = uy * ca + vy * sa, ez = uz * ca + vz * sa, wx = ux * d - ex * L1, wy = uy * d - ey * L1, wz = uz * d - ez * L1, nx = -(uy * vz - uz * vy), ny = -(uz * vx - ux * vz), nz = -(ux * vy - uy * vx);
  const turn = (o, r, x, y, z) => { // the turn that takes rest direction r (hinge along x) to (x, y, z) with the hinge along n
    const rl = Math.hypot(r[0], r[1], r[2]), ax = r[0] / rl, ay = r[1] / rl, az = r[2] / rl; let hx = n0 - ax * ax * n0, hy = -ax * ay * n0, hz = -ax * az * n0; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl; const q = Math.hypot(x, y, z); x /= q; y /= q; z /= q;
    const cx = ay * hz - az * hy, cy = az * hx - ax * hz, cz = ax * hy - ay * hx, gx = y * nz - z * ny, gy = z * nx - x * nz, gz = x * ny - y * nx;
    R[o] = x * ax + nx * hx + gx * cx; R[o + 1] = x * ay + nx * hy + gx * cy; R[o + 2] = x * az + nx * hz + gx * cz; R[o + 3] = y * ax + ny * hx + gy * cx; R[o + 4] = y * ay + ny * hy + gy * cy; R[o + 5] = y * az + ny * hz + gy * cz; R[o + 6] = z * ax + nz * hx + gz * cx; R[o + 7] = z * ay + nz * hy + gz * cy; R[o + 8] = z * az + nz * hz + gz * cz; };
  turn(a * 9, a0, ex, ey, ez); turn(b * 9, b0, wx, wy, wz); Q[b * 3] = sx + ex * L1; Q[b * 3 + 1] = sy + ey * L1; Q[b * 3 + 2] = sz + ez * L1; Q[h * 3] = sx + ux * d; Q[h * 3 + 1] = sy + uy * d; Q[h * 3 + 2] = sz + uz * d;
}
function fFollow(h, rx, ry, rz) { // the end bone keeps its parent's turn, plus a little of its own
  fRot(h, rx, ry, rz, true); const a = (h - 1) * 9, o = h * 9, R = _fR, L = _fL; for (let i = 0; i < 3; i++) { const r0 = R[a + i * 3], r1 = R[a + i * 3 + 1], r2 = R[a + i * 3 + 2]; R[o + i * 3] = r0 * L[o] + r1 * L[o + 3] + r2 * L[o + 6]; R[o + i * 3 + 1] = r0 * L[o + 1] + r1 * L[o + 4] + r2 * L[o + 7]; R[o + i * 3 + 2] = r0 * L[o + 2] + r1 * L[o + 5] + r2 * L[o + 8]; } }
const _ft = [0, 0, 0];
function fOn(J, b, x, y, z) { const r = b * 9, X = x - J[b * 3], Y = y - J[b * 3 + 1], Z = z - J[b * 3 + 2], R = _fR; _ft[0] = _fP[b * 3] + R[r] * X + R[r + 1] * Y + R[r + 2] * Z; _ft[1] = _fP[b * 3 + 1] + R[r + 3] * X + R[r + 4] * Y + R[r + 5] * Z; _ft[2] = _fP[b * 3 + 2] + R[r + 6] * X + R[r + 7] * Y + R[r + 8] * Z; return _ft; } // where a spot on the resting body is now, carried by bone b
const DEG = Math.PI / 180;
function folkPose(p, K, t) { // leaves every bone's turn in _fR and joint in _fP (person space, unscaled)
  const J = K.J, g = K.girth, u = K.h / 1.75, ph = p.phase / 6.2832, k = p.seedA ?? (p.seedA = Math.abs(Math.sin(p.pos.x * 12.9898 + p.pos.z * 78.233 + p.yaw * 37.7 + p.scale * 991) * 43758.5) % 1), mode = p.mode, breathe = Math.sin(t * 1.25 + k * 20) * 0.012, look = p.look || 0; let hx = 0, hy = J[1], hz = J[2], lift = 0;
  const arms = (s, ux, uy, uz, f, fy = 0, hd = 0) => { const L = s > 0; fRot(L ? 5 : 8, ux, uy * s, uz * s, true); fRot(L ? 6 : 9, f, fy * s, 0, true); fRot(L ? 7 : 10, hd, 0, 0, true); }, legs = (s, th, kn, an, tw = 0, sp = 0) => { const L = s > 0; fRot(L ? 11 : 14, th, tw * s, sp * s, true); fRot(L ? 12 : 15, kn, 0, 0, true); fRot(L ? 13 : 16, an, 0, 0, true); };
  const hand = (s, on, x, y, z, ex, ey, ez, rx = 0, ry = 0, rz = 0) => { const q = fOn(J, on, x * s, y, z), a = s > 0 ? 5 : 8; fIK(J, a, q[0], q[1], q[2], ex * s, ey, ez); fFollow(a + 2, rx, ry * s, rz * s); };
  const pocket = (s) => hand(s, 0, g.hipX * 0.74, J[1] + 0.02 * u, g.hipZ * 0.3, 0.35, 0, -1, 0.45, -0.2, -0.3);   // the wrist at the opening, the hand inside the cloth: laid beside it, the arms stand out like a gunslinger's
  const foot = (s, x, z, y = 0, turn = 0.05) => { const a = s > 0 ? 11 : 14, h = a + 2; fIK(J, a, x * s, K.ankle + y, z, 0.12 * s, 0.1, 1); fRot(h, 0, turn * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; };
  if (mode === 'sit') {
    const sh = p.seatH ?? 0.45, low = sh < 0.2, desk = p.desk; hy = sh + 0.085 * u; hz = J[2]; const lean = p.drive ? -0.2 : desk ? 0.16 : 0.04 + 0.05 * Math.sin(t * 0.13 + k * 6);
    fRot(0, desk ? 0.02 : -0.14, 0, 0); fRot(1, 0.1, 0, 0); fRot(2, 0.08 + lean + breathe, Math.sin(t * 0.17 + k * 4) * 0.05, 0); fRot(3, 0.05, 0, 0); fRot(4, (desk ? 0.1 : -0.06) + 0.1 * Math.sin(t * 0.23 + k * 9), look * 0.7 + Math.sin(t * 0.31 + k * 7) * 0.45, 0.04 * Math.sin(t * 0.2));
    for (const s of [1, -1]) { legs(s, -1.5, 1.4, 0, 0, 0); arms(s, 0, 0, 0, 0); } fSolve(J, 0, hy, hz); const knee = K.thigh, rail = sh > 0.65 ? sh - 0.52 : 0;
    for (const s of [1, -1]) { if (low) foot(s, 0.13 * u, hz + K.leg * 0.93, 0, 0.2); else foot(s, (0.1 + 0.05 * k) * u, hz + knee * 0.96 + (s * (k - 0.5) > 0 ? 0.1 : -0.02) - (rail ? 0.12 : 0), rail);
      if (desk) { const f = _fP, q = s > 0 ? 5 : 8; fIK(J, q, s * (0.13 + 0.04 * k) * u, desk + 0.035, hz + (p.reach ?? 0.42) * u, s * 0.9, -0.6, -0.5); fFollow(q + 2, -0.25, -0.5 * s, 0); }
      else { const q = s > 0 ? 5 : 8, y = hy + (low ? 0.02 : 0.105 * u), z = hz + knee * (low ? 0.55 : 0.62); fIK(J, q, s * (k > 0.55 && !low ? 0.045 : 0.1) * u, y, z, s, -0.2, -0.8); fFollow(q + 2, 0.12, (k > 0.55 ? -0.9 : -0.3) * s, 0); } }
    return;
  }
  const w = Math.sin(t * 0.11 + k * 30) > (k - 0.5) ? 1 : -1; p.shift = lerp(p.shift ?? w, w, 1 - Math.exp(-(FOLK.dt || 0.016) * 1.3)); const still = mode === 'watch', q = still ? 0 : p.shift, st = p.stance ?? (p.stance = p.pocket ? 1 : Math.floor(k * 3.99)), up = mode === 'smoke' ? (() => { const c = (t * 0.13 + k) % 1; return smooth(0.0, 0.1, c) * (1 - smooth(0.3, 0.42, c)); })() : 0; hx = 0.04 * q; hy = J[1] - 0.012;
  fRot(0, 0, 0.05 * q, 0.05 * q); fRot(1, 0.02, 0, -0.045 * q); fRot(2, 0.03 + breathe, 0, -0.025 * q); fRot(3, 0.02, 0, 0); fRot(4, still ? 0.08 : -0.02 + 0.06 * Math.sin(t * 0.21 + k * 12) - 0.12 * up, still ? 0 : look * 0.8 + Math.sin(t * 0.29 + k * 7) * 0.5 * (1 - up), still ? 0.24 : 0.02 * q);
  for (const s of [1, -1]) { legs(s, 0, 0, 0); arms(s, 0.03, 0, still ? -0.07 : -0.02, still ? 0.12 : -0.1 - 0.08 * k, -0.1); } fSolve(J, hx, hy, hz);
  for (const s of [1, -1]) { const free = clamp(-q * s, 0, 1); foot(s, Math.abs(J[13 * 3]) * 0.74 + 0.012 + 0.03 * free, J[13 * 3 + 2] + 0.05 * free, 0, 0.06 + 0.16 * free); }
  if (mode === 'smoke') { pocket(1); gripTo(J, -1, cigLow(K, -1), cigAtLips(K, -1), up, 1, -0.8, -0.85, -0.25); }   // the cigarette sits between his fingers and meets his lips: 08gc_handy.js
  else if (mode === 'fish') { const r = [0.1, 0.6, 0.79], b = fOn(J, 2, -0.07 * u, g.waistY + 0.05 * u, g.bellyZ + 0.11 * u).slice(), at = (q) => b.map((v, i) => v + r[i] * q), R = tubeAt(K, -1, at(0.07), r, [0.1, -0.75, 0.6]), L = tubeAt(K, 1, at(0.225), r, [-0.25, -0.7, 0.62]); gripTo(J, -1, R, R, 1, 1, -0.7, -0.4, -0.7); gripTo(J, 1, L, L, 1, 1, 0.75, -0.7, -0.3); }
  else if (mode === 'flash') { torchHold(K, J, 1, _fP[24] - 0.03 * u, _fP[25] - 0.4 * u, _fP[26] + 0.3 * u, [0.05, -0.3, 0.95]); pocket(1); }
  else if (still) { /* arms hang */ }
  else if (st === 1) { pocket(1); pocket(-1); }
  else if (st === 2) { /* arms folded: one hand on the other arm, one tucked under */ const y = lerp(g.waistY, g.chestY, 0.42), z = Math.max(g.bellyZ, g.chestZ) + 0.035; hand(1, 2, -0.09 * u, y + 0.03, z + 0.02, 0.6, -0.8, -0.1, -0.5, 0.45); hand(-1, 2, -0.07 * u, y - 0.012, z - 0.09, 0.6, -0.8, -0.1); }
  else if (st === 3) { pocket(q > 0 ? 1 : -1); }
}
const _fc = new THREE.Color();
const WEAR = {
  white: [0xc4c2b8], fifties: [0x8c8474, 0x868376, 0x7a7e7c], full: [0x4c1c26, 0x1f3338, 0x3a2340], rubber: [0xb08a22, 0xa07a1c, 0x5a6038], sweater: [0x8ea2ae, 0x74746f, 0x3a4152, 0x5a2a2c, 0x4a5444], khaki: [0x8a8270, 0x6a6250, 0x4c463a], plaid: [0x7a2620, 0x2c4632, 0x26334c, 0x5e4a30, 0x505052, 0x6e3524], puffer: [0x2c3a30, 0x242c3c, 0x4e2426, 0x403a32, 0x645030, 0x2a2a2a], wool: [0x26262a, 0x33302d, 0x4c4032, 0x2c3138, 0x40443c], canvas: [0x5a4c38, 0x444636, 0x4c443a],
  thermal: [0x7a786f, 0x55606a, 0x5c5c54], blouse: [0x6e665c, 0x4c323a, 0x38424c, 0x84807a], lady: [0x4c2a2c, 0x303136, 0x5c4e40, 0x3a4650], jersey: [0x74746f, 0x3a4152, 0x5a2a2c],
  twill: [0x32302e, 0x403a32, 0x4c463a, 0x2a2d32], skirt: [0x323134, 0x40383a, 0x343840], bib: [0x3a4658, 0x34404e, 0x54442f], track: [0x2a2b30, 0x33363c], denim: [[1, 1, 1], [.7, .73, .8], [.5, .52, .58], [.82, .8, .78], [.36, .36, .37]],
};
const WORN = { logger: 'plaid', young: 'plaid', mia: 'plaid', kid: 'plaid', vest: 'puffer', student: 'puffer', elder: 'puffer', coat: 'wool', oldman: 'canvas', overall: 'thermal', granny: 'blouse', lady: 'lady', runner: 'jersey', slicker: 'rubber', arne: 'rubber', molly: 'white', eli: 'rubber', lottie: 'fifties', clear: 'sweater', gus: 'plaid' };
const RUBBER = { slicker: 1, arne: 1, molly: 1, eli: 1 };
function folkTint(p, K) { // colours for the regions: 1 shirt or jacket, 2 trousers or skirt, 3 loose hair
  const c = (h, m) => { _fc.setHex(h); const v = RUBBER[K.id] ? 0.95 : 0.62, l = (_fc.r * 0.3 + _fc.g * 0.59 + _fc.b * 0.11) * (1 - v) + 0.004, q = m * 1.12; return [(_fc.r * v + l) * q, (_fc.g * v + l) * q, (_fc.b * v + l) * q]; }, k = p.seedA ?? Math.abs(Math.sin(p.scale * 971 + p.phase * 3)), of = (a, q) => a[Math.floor((k * q) % 1 * a.length)], h = 0.8 + 0.45 * ((k * 5.3) % 1), w = 1 + 0.12 * (((k * 9.1) % 1) - 0.5);
  if (p.mode === 'watch') return [[.03, .03, .035], [.03, .03, .035], [.05, .05, .055]];
  const top = p.own && p.own.top ? p.top : of(WEAR[WORN[K.id]] || WEAR.plaid, 3.7), low = { coat: 'twill', oldman: 'twill', lady: 'twill', granny: 'skirt', overall: 'bib', runner: 'track', slicker: 'twill', arne: 'twill', eli: 'twill', molly: 'twill', lottie: 'full', clear: 'khaki', lorraine: 'twill', constance: 'twill' }[K.id];
  if (K.id === 'tallman') return [[1, 1, 1], c(p.pants, 1.8), [1.02, 1, 0.97]]; return [c(top, 1.8), low ? c(of(WEAR[low], 7.3), 1.8) : of(WEAR.denim, 7.3), [h * w, h, h / w]];
}
function folkBones(D, J, o0, cy, sy, s, thin, px, py, pz) {   // on its own, so the browser turns it into fast code
  for (let b = 0; b < 17; b++) { const r = b * 9, jx = J[b * 3], jy = J[b * 3 + 1], jz = J[b * 3 + 2], o = o0 + b * 12, R = _fR; const tx = _fP[b * 3] - (R[r] * jx + R[r + 1] * jy + R[r + 2] * jz), ty = _fP[b * 3 + 1] - (R[r + 3] * jx + R[r + 4] * jy + R[r + 5] * jz), tz = _fP[b * 3 + 2] - (R[r + 6] * jx + R[r + 7] * jy + R[r + 8] * jz);
    for (let i = 0; i < 3; i++) { const a = R[r + i] * thin, m = R[r + 3 + i], c = R[r + 6 + i] * thin; D[o + i] = cy * a + sy * c; D[o + 4 + i] = s * m; D[o + 8 + i] = -sy * a + cy * c; }
    D[o + 3] = cy * tx * thin + sy * tz * thin + px; D[o + 7] = s * ty + py; D[o + 11] = -sy * tx * thin + cy * tz * thin + pz; }
}
function drawFolk(p, t, d2) {
  const K = FOLK.kinds[p.kind], row = FOLK.used++; if (row >= FOLK.rows) return; const G = FOLK.hold; G[0] = p.drive || p.dogRef ? 1 : 0; G[1] = p.drive ? 1 : 0; (p.pose || townPose)(p, K, t); headStep(p, K);
  const s = p.scale * (p.kscale || 1), thin = p.thin ? 0.8 : 1, cy = Math.cos(p.yaw) * s, sy = Math.sin(p.yaw) * s, D = FOLK.data, J = K.J, o0 = row * FOLK.W * 4;
  folkBones(D, J, o0, cy, sy, s, thin, p.pos.x, p.pos.y, p.pos.z); folkLegs(D, K, o0, s);
  const T = p.tint || (p.tint = folkTint(p, K)); for (let i = 0; i < 3; i++) { const o = o0 + (51 + i) * 4; D[o] = T[i][0]; D[o + 1] = T[i][1]; D[o + 2] = T[i][2]; } { const o = o0 + 51 * 4, e = K.head; { const q = o0 + 55 * 4; D[q] = p.wet || 0; D[q + 1] = p.melt || 0; D[q + 2] = K.ends[3][1]; D[q + 3] = K.ends[3][2]; } D[o + 3] = e.cz; D[o + 7] = e.up * 0.93; D[o + 11] = p.hatKind ? e.brow : 0; D[o + 12] = p.kind === 'slicker' ? 0.42 : 0.94; const e2 = p.fist ? 1 - Math.exp(-(FOLK.dt || 0.016) * 14) : 1, f = p.fist || (p.fist = [0, 0]); for (let i = 0; i < 2; i++) D[o + 13 + i] = f[i] += (G[i] - f[i]) * e2; D[o + 15] = p.seedA || 0; }
  const near = P().tex >= 1024 ? 24 : 13, lod = d2 < near * near ? 0 : d2 < near * near * 11 ? 1 : 2, m = K.meshes[lod]; p.lod = lod; faceStep(p, K, D, o0, lod); if (p.ghost) deadRow(K, lod, row); else m.geometry.attributes.aRow.array[K.n[lod]++] = row;
  const at = (b, x, y, z, out) => { const o = o0 + b * 12; return out.set(D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3], D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7], D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11]); }, bm = (b) => { const o = o0 + b * 12; return _M.set(D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5], D[o + 6], D[o + 7], D[o + 8], D[o + 9], D[o + 10], D[o + 11], 0, 0, 0, 1); };
  if (p.hatKind) { const H = (p.ghost ? DEAD : FOLK).hats[p.hatKind][lod ? 1 : 0], e = K.head, i = H.count; if (i < H.instanceMatrix.count) { bm(4); _M.multiply(_P.makeTranslation(0, e.brow, e.cz)).multiply(_P.makeScale(e.hw * (p.hatK ?? 1), e.up * (p.hatK ?? 1), e.hd * (p.hatK ?? 1))); H.setMatrixAt(i, _M); H.setColorAt(i, _C.setHex(p.hat ?? 0x2a2a2a).multiplyScalar(1.15)); H.count++; } }
  if (p.mode === 'smoke') { cigInHand(K, -1, bm(10)); FOLK.prop('cig', _M); _V.set(0, 0, 0.076).applyMatrix4(_M); const r = clamp(0.4 + Math.sqrt(d2) * 0.03, 0.42, 1.1); _P.makeScale(r, r, r).setPosition(_V); put('ember', _P); }   // up close as thin as the cigarette, far off just big enough to be seen
  if (p.mode === 'flash') drawTorch(tubeIn(K, -1, bm(10), 0.095), p.lamp ? p.lamp.level : 0);
  if (p.mode === 'fish') FOLK.prop('rod', tubeIn(K, -1, bm(10), 0.07));
  if (d2 < 1600 && p.mode !== 'sit' && !p.drive && !p.ghost) { const f = 1 - smooth(900, 1600, d2), y = p.pos.y; shadeSlope(p.pos.x, p.pos.z, y); layShade(p.pos.x, y, p.pos.z, p.yaw, 1.05 * s, 0.9 * s, 0.6 * f); if (d2 < 400) for (const b of [13, 16]) { at(b, J[b * 3], J[b * 3 + 1], J[b * 3 + 2] + 0.05, _V); const up = Math.max(0, _V.y - y - K.ankle * s - 0.01); layShade(_V.x, y - (_shN.x * (_V.x - p.pos.x) + _shN.z * (_V.z - p.pos.z)) / _shN.y, _V.z, p.yaw, 0.24 * s, 0.46 * s, 0.82 * f * clamp(1 - up * 7, 0, 1)); } }
  if (p.dogRef) at(7, K.ends[0][0], K.ends[0][1] + 0.05, K.ends[0][2], p.hand || (p.hand = new THREE.Vector3())); if (p.ac) p.headM = boneM(row, 4, p.headM || new THREE.Matrix4()); p.after?.(row, t);   // what somebody holds is drawn once his bones are known
}
function folkBegin() { FOLK.used = 0; FOLK.now = U.time.value; if (FOLK.sling) FOLK.sling.visible = false; for (const k in FOLK.kinds) FOLK.kinds[k].n = [0, 0, 0]; for (const k in FOLK.hats) for (const H of FOLK.hats[k]) H.count = 0; for (const k in FOLK.props) FOLK.props[k].count = 0; }
function folkEnd() {
  FOLK.tex.needsUpdate = true; for (const k in FOLK.kinds) { const K = FOLK.kinds[k]; K.meshes.forEach((m, i) => { m.visible = K.n[i] > 0; m.geometry.instanceCount = K.n[i]; if (K.n[i]) m.geometry.attributes.aRow.needsUpdate = true; }); }
  for (const H of [...Object.values(FOLK.hats).flat(), ...Object.values(FOLK.props)]) { H.visible = H.count > 0; H.instanceMatrix.needsUpdate = true; if (H.instanceColor) H.instanceColor.needsUpdate = true; }
}
function castFolk(p) { // which body suits this part
  const r = Math.abs(Math.sin(p.scale * 733.1 + (p.pos.x + p.pos.z) * 0.37 + p.phase * 17.3)) * 0.9999, men = ['logger', 'vest', 'overall', 'coat', 'oldman', 'young', 'elder', 'clear'], women = ['mia', 'student', 'lady', 'mia', 'student', 'lady', 'granny'];
  if (!p.kind) p.kind = p.mode === 'watch' ? 'coat' : p.mode === 'flash' ? 'eli' : p.mode === 'fish' ? 'slicker' : p.kid ? 'kid' : p.jog ? 'runner' : (r < 0.56 ? men[Math.floor(r / 0.56 * men.length)] : women[Math.floor((r - 0.56) / 0.44 * women.length)]); if (!FOLK.kinds[p.kind]) p.kind = 'vest';
  if (p.kid) p.scale = 0.94 + (r % 0.1) * 1.2; const hats = !['lady', 'granny', 'lorraine', 'constance', 'june', 'mia', 'runner', 'lottie', 'molly'].includes(p.kind); p.hatKind = p.kind === 'tallman' ? 'peak' : p.mode === 'watch' || !hats ? null : p.kind === 'slicker' || p.kind === 'arne' || p.kind === 'eli' ? 'sou' : p.hatKind || (p.hat ? (r * 7 % 1 < 0.5 ? 'cap' : 'beanie') : null); if (p.hatKind === 'cap' && !p.kid && r * 23 % 1 < 0.5) p.hatKind = 'trucker'; if (p.hatKind && !(p.own && p.own.hat)) { const a = [0x33312e, 0x26334c, 0x4e2426, 0x2c4632, 0x5e4a30, 0x40444a]; p.hat = p.hatKind === 'sou' ? (r * 31 % 1 < 0.6 ? 0xb98712 : 0x1d1e1f) : a[Math.floor(r * 31 % 1 * a.length)]; } p.pocket = !p.dog && !p.jog && !p.kid && !p.still && (r * 13 % 1) < 0.35;
}

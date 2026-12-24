// =====================================================================================
// LIFE — the townsfolk's bodies: real people built offline by tools/make_people.py (MakeHuman, CC0),
// one shared texture, three distances, a 17-bone skeleton. Every bone matrix lives in one small
// texture, so a crowd costs a handful of draw calls. If the pack is missing the plain figures in
// 07c_people.js take over.
// =====================================================================================
const FOLK = { on: false, kinds: {}, W: 56, rows: 0, used: 0, hats: {}, props: {}, prop() {} };
const FB = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, uarmL: 5, farmL: 6, handL: 7, uarmR: 8, farmR: 9, handR: 10, thighL: 11, shinL: 12, footL: 13, thighR: 14, shinR: 15, footR: 16 };
const FPAR = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
async function loadFolk() {
  if (QS.get('folk') === '0') return; const b = packBytes('people/bodies'); if (!b || typeof DecompressionStream === 'undefined') return;
  try {
    const raw = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(raw).getUint32(0, true);
    const bm = await packImage('people/atlas', { width: P().tex < 1024 ? 2880 : 0 }); if (!bm) return;
    FOLK.head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))); FOLK.raw = raw; FOLK.base = 4 + n; FOLK.map = bitmapTex(bm, { repeat: false }); FOLK.map.wrapS = FOLK.map.wrapT = THREE.ClampToEdgeWrapping; FOLK.on = true;
  } catch (e) { console.warn('townsfolk pack', e.message); }
}
function folkGeo(l) { // undo the packing: columns of zigzag differences, indices counted back from the newest vertex
  const B = new Uint8Array(FOLK.raw, FOLK.base), n = l.n, un = (o, k, bits, out, step = k) => { const N = n * k, m = bits === 16 ? 0xffff : 0xff; for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) { const j = o + c * n + i, z = bits === 16 ? B[j] | (B[j + N] << 8) : B[j]; a = (a + ((z >>> 1) ^ -(z & 1))) & m; out[i * step + c] = a; } } return out; };
  const g = new THREE.InstancedBufferGeometry(), q = un(l.pos, 3, 16, new Int16Array(n * 3)), P3 = new Float32Array(n * 3), N4 = un(l.nor, 3, 8, new Int8Array(n * 4), 4), uv = un(l.uv, 2, 16, new Uint16Array(n * 2)), W4 = new Uint8Array(n * 4), B4 = new Uint8Array(n * 4), idx = new Uint16Array(l.t * 3);
  for (let i = 0; i < n * 3; i++) P3[i] = q[i] / 8192; for (let i = 0; i < n; i++) { N4[i * 4 + 3] = B[l.reg + i]; uv[i * 2 + 1] = 65535 - uv[i * 2 + 1]; for (let c = 0; c < 4; c++) { W4[i * 4 + c] = B[l.w + c * n + i]; B4[i * 4 + c] = B[l.b + c * n + i]; } }
  for (let i = 0, h = 0, N = l.t * 3; i < N; i++) { const v = h - (B[l.idx + i] | (B[l.idx + N + i] << 8)); idx[i] = v; if (v >= h) h = v + 1; }
  g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N4, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('aBone', new THREE.BufferAttribute(B4, 4)); g.setAttribute('aWgt', new THREE.BufferAttribute(W4, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
// Light on cloth, skin and hair creeps round a body, and the lit ground sends some back: without it a street lamp cuts a person into an orange and a black half.
const SOFT_LIGHT = (() => { const a = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', c = THREE.ShaderChunk.lights_physical_pars_fragment; if (!c.includes(a)) { console.warn('soft light on people skipped: three.js changed its light chunk'); return '#include <lights_physical_pars_fragment>'; }
  return c.replace(a, 'float wl = saturate( ( dot( geometryNormal, directLight.direction ) + 0.38 ) / 1.38 );\n\treflectedLight.directDiffuse += directLight.color * ( wl * wl * 0.94 + 0.06 ) * diffuseBRDF * ( 1.0 - F );'); })();
function folkPatch(m, depth) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBones = { value: FOLK.tex };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D uBones; attribute vec4 aBone, aWgt, aNr; attribute float aRow; vec4 fkA, fkB, fkC; vec3 fkPos; ${depth ? '' : 'varying vec4 vTint;'}`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      { int row = int( aRow + 0.5 ); fkA = vec4( 0.0 ); fkB = vec4( 0.0 ); fkC = vec4( 0.0 ); float ws = 0.0;
        for ( int i = 0; i < 4; i ++ ) { float w = aWgt[ i ]; if ( w > 0.0 ) { ws += w; int k = int( aBone[ i ] + 0.5 ) * 3; fkA += w * texelFetch( uBones, ivec2( k, row ), 0 ); fkB += w * texelFetch( uBones, ivec2( k + 1, row ), 0 ); fkC += w * texelFetch( uBones, ivec2( k + 2, row ), 0 ); } }
        fkA /= ws; fkB /= ws; fkC /= ws;
        int rg = int( aNr.w * 127.0 + 0.5 ); vec4 tn = texelFetch( uBones, ivec2( 50 + max( rg, 1 ), row ), 0 ); ${depth ? '' : 'vTint = vec4( rg == 0 || rg == 4 ? vec3( 1.0 ) : tn.rgb, rg == 4 ? 0.56 : rg == 3 ? 0.6 : rg == 0 ? 0.72 : rg == 1 ? texelFetch( uBones, ivec2( 54, row ), 0 ).r : 0.94 );'} fkPos = position;
        if ( rg == 3 && tn.a > 0.1 ) { vec2 hz = vec2( 0.0, texelFetch( uBones, ivec2( 51, row ), 0 ).a ); float hu = smoothstep( tn.a - 0.03, tn.a + 0.01, position.y ); fkPos.xz = hz + ( position.xz - hz ) * mix( 1.0, 0.84, hu ); fkPos.y = min( position.y, tn.a + texelFetch( uBones, ivec2( 52, row ), 0 ).a ); } }`)
      .replace('#include <beginnormal_vertex>', depth ? '#include <beginnormal_vertex>' : 'vec3 objectNormal = vec3( dot( fkA.xyz, aNr.xyz ), dot( fkB.xyz, aNr.xyz ), dot( fkC.xyz, aNr.xyz ) );')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( dot( fkA, vec4( fkPos, 1.0 ) ), dot( fkB, vec4( fkPos, 1.0 ) ), dot( fkC, vec4( fkPos, 1.0 ) ) );');
    if (!depth) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTint;').replace('#include <lights_physical_pars_fragment>', SOFT_LIGHT).replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= vTint.rgb; if ( abs( vTint.a - 0.6 ) > 0.01 ) diffuseColor.a = 1.0;   /* only hair has gaps to look through */\n  { float nd = length( vViewPosition ); if ( nd < 0.5 && smoothstep( 0.22, 0.5, nd ) < fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; }   /* whoever is right in front of the camera thins out instead of being cut open */\n').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vTint.a;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); { vec3 vd = normalize( vViewPosition ); float nv = dot( normal, vd ); if ( nv < 0.12 ) normal = normalize( normal + vd * ( 0.12 - nv ) ); } vec3 nonPerturbedNormal = normal;').replace('#include <opaque_fragment>', `if ( abs( vTint.a - 0.6 ) <= 0.01 ) { outgoingLight -= totalSpecular * ( 0.5 - 0.08 * smoothstep( 0.02, 0.2, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) ); outgoingLight *= mix( 0.62, 1.0, smoothstep( 0.03, 0.2, dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) ); }   /* hair shines strand by strand, not like a helmet */
      else { vec3 gn = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ); gn *= sign( dot( gn, vViewPosition ) ); outgoingLight *= mix( 0.12, 1.0, smoothstep( - 0.05, 0.4, dot( normalize( vNormal ), gn / max( length( gn ), 1e-9 ) ) ) ); }   // cloth seen from inside, or pinched under an arm, lies in shade
      #include <opaque_fragment>`);   // cloth folded over itself keeps facing the way it was sewn, and never turns so far away that it mirrors the sky
  };
  m.customProgramCacheKey = () => 'folk' + (depth ? 'D' : ''); return m;
}
function buildFolk() {
  buildShades(); if (!FOLK.on) return; const N = PEOPLE.N + 12; FOLK.rows = N; FOLK.data = new Float32Array(FOLK.W * N * 4);
  FOLK.tex = new THREE.DataTexture(FOLK.data, FOLK.W, N, THREE.RGBAFormat, THREE.FloatType); FOLK.tex.minFilter = FOLK.tex.magFilter = THREE.NearestFilter; FOLK.tex.generateMipmaps = false; FOLK.tex.needsUpdate = true;
  const mat = roomFill(folkPatch(new THREE.MeshStandardMaterial({ map: FOLK.map, roughness: 0.82, alphaTest: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.9 }))), dm = folkPatch(new THREE.MeshDepthMaterial({ map: FOLK.map, alphaTest: 0.45, side: THREE.DoubleSide }), true);
  for (const p of FOLK.head.people) {
    const K = { id: p.id, h: p.height, J: Float32Array.from(p.joints.flat()), ends: p.ends, meshes: [], n: [0, 0, 0], leg: 0 };
    K.meshes = p.lods.map((l) => { const g = folkGeo(l); g.setAttribute('aNr', g.attributes.normal); const row = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', row); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dm; m.frustumCulled = false; m.castShadow = !P().stillShadow; m.receiveShadow = true; m.visible = false; scene.add(m); return m; });   // where the shadow map stands still, a walker would leave his shadow behind
    const J = K.J, y = (b) => J[FB[b] * 3 + 1]; K.leg = y('thighL') - y('footL'); K.ankle = y('footL'); K.thigh = y('thighL') - y('shinL'); K.girth = p.girth; K.head = p.head; FOLK.kinds[p.id] = K;
  }
  const hm = roomFill(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, side: THREE.DoubleSide })), mk = (g, n = N) => { const m = new THREE.InstancedMesh(g, hm, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.setColorAt(0, _white); scene.add(m); return m; };
  FOLK.hats = buildHats(N);
  const tube = (r0, r1, len, c) => { const q = new THREE.CylinderGeometry(r1, r0, len, 8); q.rotateX(Math.PI / 2); q.translate(0, 0, len / 2); return setColor(q, new THREE.Color(c)); };
  FOLK.props = { torch: mk(BGU.mergeGeometries([tube(0.017, 0.017, 0.15, 0x1a1a1c), (() => { const q = tube(0.017, 0.027, 0.05, 0x26262a); q.translate(0, 0, 0.15); return q; })()]), 6), cig: mk(BGU.mergeGeometries([tube(0.004, 0.004, 0.022, 0xb08848), (() => { const q = tube(0.004, 0.004, 0.052, 0xe8e6e0); q.translate(0, 0, 0.022); return q; })()]), 10), rod: mk(BGU.mergeGeometries([tube(0.013, 0.013, 0.34, 0x6a5236), (() => { const q = tube(0.006, 0.0018, 2.3, 0x2a2622); q.translate(0, 0, 0.34); return q; })(), (() => { const q = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12); q.rotateZ(Math.PI / 2); q.translate(0, -0.045, 0.3); return setColor(q, new THREE.Color(0x3a3a3e)); })()]), 4) };
  FOLK.prop = (n, m) => { const M = FOLK.props[n]; if (M.count < M.instanceMatrix.count) { M.setMatrixAt(M.count, m); M.setColorAt(M.count, _white); M.count++; } };
}
// ---------- the soft shade a body lays on the ground under a grey sky: one broad patch and a darker one under each shoe or paw ----------
const SHADES = { m: null, n: 0, N: 90 };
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
function fKeys(T, x) { x -= Math.floor(x); let i = 0; while (i < T.length - 1 && T[i + 1][0] <= x) i++; const a = T[i], b = T[Math.min(i + 1, T.length - 1)], t = b[0] > a[0] ? (x - a[0]) / (b[0] - a[0]) : 0, s = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s; }
// joint angles over one stride, in degrees, as measured on real walkers (0 = this foot lands)
const GAIT = {
  walk: { hip: [[0, 27], [.12, 22], [.3, 5], [.5, -11], [.6, -6], [.75, 20], [.88, 30], [1, 27]], knee: [[0, 4], [.14, 17], [.4, 4], [.5, 9], [.62, 40], [.73, 60], [.86, 32], [.96, 4], [1, 4]], ankle: [[0, 0], [.07, -7], [.2, 3], [.46, 11], [.62, -18], [.75, -3], [.9, 2], [1, 0]] },
  jog: { hip: [[0, 34], [.2, 14], [.4, -12], [.52, -4], [.72, 42], [.88, 44], [1, 34]], knee: [[0, 14], [.16, 38], [.36, 16], [.52, 52], [.7, 98], [.86, 48], [1, 14]], ankle: [[0, 4], [.16, 20], [.38, -20], [.55, -12], [.8, 4], [1, 4]] },
};
const DEG = Math.PI / 180;
function folkPose(p, K, t) { // leaves every bone's turn in _fR and joint in _fP (person space, unscaled)
  const J = K.J, g = K.girth, u = K.h / 1.75, ph = p.phase / 6.2832, k = p.seedA ?? (p.seedA = Math.abs(Math.sin(p.pos.x * 12.9898 + p.pos.z * 78.233 + p.yaw * 37.7 + p.scale * 991) * 43758.5) % 1), mode = p.mode, breathe = Math.sin(t * 1.25 + k * 20) * 0.012, look = p.look || 0; let hx = 0, hy = J[1], hz = J[2], lift = 0;
  const arms = (s, ux, uy, uz, f, fy = 0, hd = 0) => { const L = s > 0; fRot(L ? 5 : 8, ux, uy * s, uz * s, true); fRot(L ? 6 : 9, f, fy * s, 0, true); fRot(L ? 7 : 10, hd, 0, 0, true); }, legs = (s, th, kn, an, tw = 0, sp = 0) => { const L = s > 0; fRot(L ? 11 : 14, th, tw * s, sp * s, true); fRot(L ? 12 : 15, kn, 0, 0, true); fRot(L ? 13 : 16, an, 0, 0, true); };
  const hand = (s, on, x, y, z, ex, ey, ez, rx = 0, ry = 0, rz = 0) => { const q = fOn(J, on, x * s, y, z), a = s > 0 ? 5 : 8; fIK(J, a, q[0], q[1], q[2], ex * s, ey, ez); fFollow(a + 2, rx, ry * s, rz * s); };
  const pocket = (s) => hand(s, 0, g.hipX * 0.93, J[1] + 0.035 * u, g.hipZ * 0.42, 0.75, 0, -1, 0.1, -0.2);
  const foot = (s, x, z, y = 0, turn = 0.05) => { const a = s > 0 ? 11 : 14, h = a + 2; fIK(J, a, x * s, K.ankle + y, z, 0.12 * s, 0.1, 1); fRot(h, 0, turn * s, 0); for (let i = 0; i < 9; i++) _fR[h * 9 + i] = _fL[h * 9 + i]; };
  if (p.moving) {
    const jog = !!p.jog, G = jog ? GAIT.jog : GAIT.walk, A = jog ? 1 : p.amp || 1, c = Math.cos(ph * 6.2832), s1 = Math.sin(ph * 6.2832), carry = p.pocket ? 0.35 : 1;
    fRot(0, jog ? 0.1 : 0.03, -0.075 * A * c, 0.035 * A * s1); fRot(1, 0.02, 0.06 * A * c, -0.03 * A * s1); fRot(2, jog ? 0.08 : 0.03 + breathe, 0.1 * A * c, -0.02 * A * s1); fRot(3, -0.02, 0, 0); fRot(4, (jog ? -0.12 : -0.05) + 0.015 * Math.cos(ph * 12.566), -0.07 * A * c + look * 0.6 + Math.sin(t * 0.37 + k * 9) * 0.14, 0);
    for (const s of [1, -1]) { const f = ph + (s > 0 ? 0 : 0.5), sw = Math.cos(f * 6.2832); legs(s, -fKeys(G.hip, f) * A * DEG, fKeys(G.knee, f) * DEG * (0.4 + 0.6 * A), -fKeys(G.ankle, f) * A * DEG, 0.05); arms(s, (jog ? 0.62 : 0.4) * A * sw * carry + 0.02, -0.12, -0.03, jog ? -1.45 - 0.2 * sw : -0.12 - 0.22 * Math.max(0, -sw), -0.1); }
    hx = 0.02 * A * s1; lift = jog ? 0.05 * Math.max(0, Math.sin(ph * 12.566 - 0.4)) : 0; fSolve(J, hx, hy, hz);
    let low = 1e9; for (const b of [13, 16]) { const o = b * 9, y = _fP[b * 3 + 1]; for (const z of [-0.055, 0.15]) low = Math.min(low, y - _fR[o + 4] * K.ankle + _fR[o + 5] * z); } const d = lift - low; for (let b = 0; b < 17; b++) _fP[b * 3 + 1] += d;
    if (p.pocket) { pocket(1); pocket(-1); } else if (p.dogRef) hand(1, 0, g.hipX * 1.25, J[1] + 0.06, g.hipZ + 0.18, 0.4, -0.2, -1);
    return;
  }
  if (mode === 'sit') {
    const sh = p.seatH ?? 0.45, low = sh < 0.2, desk = p.desk; hy = sh + 0.085 * u; hz = J[2]; const lean = p.drive ? -0.2 : desk ? 0.16 : 0.04 + 0.05 * Math.sin(t * 0.13 + k * 6);
    fRot(0, desk ? 0.02 : -0.14, 0, 0); fRot(1, 0.1, 0, 0); fRot(2, 0.08 + lean + breathe, Math.sin(t * 0.17 + k * 4) * 0.05, 0); fRot(3, 0.05, 0, 0); fRot(4, (desk ? 0.1 : -0.06) + 0.1 * Math.sin(t * 0.23 + k * 9), look * 0.7 + Math.sin(t * 0.31 + k * 7) * 0.45, 0.04 * Math.sin(t * 0.2));
    for (const s of [1, -1]) { legs(s, -1.5, 1.4, 0, 0, 0); arms(s, 0, 0, 0, 0); } fSolve(J, 0, hy, hz); const knee = K.thigh, rail = sh > 0.65 ? sh - 0.52 : 0;
    for (const s of [1, -1]) { if (low) foot(s, 0.13 * u, hz + K.leg * 0.93, 0, 0.2); else foot(s, (0.1 + 0.05 * k) * u, hz + knee * 0.96 + (s * (k - 0.5) > 0 ? 0.1 : -0.02) - (rail ? 0.12 : 0), rail);
      if (desk) { const f = _fP, q = s > 0 ? 5 : 8; fIK(J, q, s * (0.13 + 0.04 * k) * u, desk + 0.035, hz + (p.reach ?? 0.42) * u, s * 0.9, -0.6, -0.5); fFollow(q + 2, -0.25, -0.5 * s, 0); }
      else { const q = s > 0 ? 5 : 8, y = hy + (low ? 0.02 : 0.105 * u), z = hz + knee * (low ? 0.55 : 0.62); fIK(J, q, s * (k > 0.55 && !low ? 0.045 : 0.1) * u, y, z, s, -0.2, -0.8); fFollow(q + 2, 0.12, (k > 0.55 ? -0.9 : -0.3) * s, 0); } }
    return;
  }
  const w = Math.sin(t * 0.11 + k * 30) > (k - 0.5) ? 1 : -1; p.shift = lerp(p.shift ?? w, w, 0.02); const still = mode === 'watch', q = still ? 0 : p.shift, st = p.stance ?? (p.stance = p.pocket ? 1 : Math.floor(k * 3.99)), up = mode === 'smoke' ? (() => { const c = (t * 0.13 + k) % 1; return smooth(0.0, 0.1, c) * (1 - smooth(0.3, 0.42, c)); })() : 0; hx = 0.04 * q; hy = J[1] - 0.012;
  fRot(0, 0, 0.05 * q, 0.05 * q); fRot(1, 0.02, 0, -0.045 * q); fRot(2, 0.03 + breathe, 0, -0.025 * q); fRot(3, 0.02, 0, 0); fRot(4, still ? 0.08 : -0.02 + 0.06 * Math.sin(t * 0.21 + k * 12) - 0.12 * up, still ? 0 : look * 0.8 + Math.sin(t * 0.29 + k * 7) * 0.5 * (1 - up), still ? 0.24 : 0.02 * q);
  for (const s of [1, -1]) { legs(s, 0, 0, 0); arms(s, 0.03, 0, still ? -0.07 : -0.02, still ? 0.12 : -0.1 - 0.08 * k, -0.1); } fSolve(J, hx, hy, hz);
  for (const s of [1, -1]) { const free = clamp(-q * s, 0, 1); foot(s, Math.abs(J[13 * 3]) + 0.012 + 0.03 * free, J[13 * 3 + 2] + 0.05 * free, 0, 0.06 + 0.16 * free); }
  if (mode === 'smoke') { pocket(1); const e = K.ends[3], lo = fOn(J, 2, -0.21 * u, g.waistY + 0.1 * u, g.bellyZ + 0.1).slice(), hi = fOn(J, 4, -0.075 * u, e[1] - 0.15 * u, e[2] + 0.075 * u); fIK(J, 8, lerp(lo[0], hi[0], up), lerp(lo[1], hi[1], up), lerp(lo[2], hi[2], up), -0.8, -0.8, -0.35); fFollow(10, -0.15 + 0.2 * up, lerp(0.2, 0.9, up), 0.2 * up); }
  else if (mode === 'fish') { hand(-1, 2, 0.1 * u, g.waistY + 0.02, g.bellyZ + 0.1, 1, -0.4, -0.7); hand(1, 2, 0.02, g.waistY + 0.13 * u, g.bellyZ + 0.27, 0.9, -0.9, -0.2); }
  else if (mode === 'flash') { hand(-1, 2, 0.17 * u, g.chestY - 0.06 * u, g.chestZ + 0.24 * u, 0.6, -1, -0.4); pocket(1); }
  else if (still) { /* arms hang */ }
  else if (st === 1) { pocket(1); pocket(-1); }
  else if (st === 2) { const y = lerp(g.waistY, g.chestY, 0.42), z = Math.max(g.bellyZ, g.chestZ) + 0.035; hand(1, 2, -0.06 * u, y + 0.03, z + 0.035, 0.8, -0.7, -0.1, 0, -0.3); hand(-1, 2, -0.055 * u, y - 0.012, z + 0.005, 0.8, -0.7, -0.1, 0.05, -0.3); }
  else if (st === 3) { pocket(q > 0 ? 1 : -1); }
}
const _fc = new THREE.Color();
const WEAR = {
  rubber: [0xb08a22, 0xa07a1c, 0x5a6038], sweater: [0x8ea2ae, 0x74746f, 0x3a4152, 0x5a2a2c, 0x4a5444], khaki: [0x8a8270, 0x6a6250, 0x4c463a], plaid: [0x7a2620, 0x2c4632, 0x26334c, 0x5e4a30, 0x505052, 0x6e3524], puffer: [0x2c3a30, 0x242c3c, 0x4e2426, 0x403a32, 0x645030, 0x2a2a2a], wool: [0x26262a, 0x33302d, 0x4c4032, 0x2c3138, 0x40443c], canvas: [0x5a4c38, 0x444636, 0x4c443a],
  thermal: [0x7a786f, 0x55606a, 0x5c5c54], blouse: [0x6e665c, 0x4c323a, 0x38424c, 0x84807a], lady: [0x4c2a2c, 0x303136, 0x5c4e40, 0x3a4650], jersey: [0x74746f, 0x3a4152, 0x5a2a2c],
  twill: [0x32302e, 0x403a32, 0x4c463a, 0x2a2d32], skirt: [0x323134, 0x40383a, 0x343840], bib: [0x3a4658, 0x34404e, 0x54442f], track: [0x2a2b30, 0x33363c], denim: [[1, 1, 1], [.7, .73, .8], [.5, .52, .58], [.82, .8, .78], [.36, .36, .37]],
};
const WORN = { logger: 'plaid', young: 'plaid', mia: 'plaid', kid: 'plaid', vest: 'puffer', student: 'puffer', elder: 'puffer', coat: 'wool', oldman: 'canvas', overall: 'thermal', granny: 'blouse', lady: 'lady', runner: 'jersey', slicker: 'rubber', clear: 'sweater' };
function folkTint(p, K) { // colours for the regions: 1 shirt or jacket, 2 trousers or skirt, 3 loose hair
  const c = (h, m) => { _fc.setHex(h); const v = K.id === 'slicker' ? 0.95 : 0.62, l = (_fc.r * 0.3 + _fc.g * 0.59 + _fc.b * 0.11) * (1 - v) + 0.004, q = m * 1.12; return [(_fc.r * v + l) * q, (_fc.g * v + l) * q, (_fc.b * v + l) * q]; }, k = p.seedA ?? Math.abs(Math.sin(p.scale * 971 + p.phase * 3)), of = (a, q) => a[Math.floor((k * q) % 1 * a.length)], h = 0.8 + 0.45 * ((k * 5.3) % 1), w = 1 + 0.12 * (((k * 9.1) % 1) - 0.5);
  if (p.mode === 'watch') return [[.03, .03, .035], [.03, .03, .035], [.05, .05, .055]];
  const top = p.own && p.own.top ? p.top : of(WEAR[WORN[K.id]] || WEAR.plaid, 3.7), low = { coat: 'twill', oldman: 'twill', lady: 'twill', granny: 'skirt', overall: 'bib', runner: 'track', slicker: 'twill', clear: 'khaki' }[K.id];
  return [c(top, 1.8), low ? c(of(WEAR[low], 7.3), 1.8) : of(WEAR.denim, 7.3), [h * w, h, h / w]];
}
function folkBones(D, J, o0, cy, sy, s, thin, px, py, pz) {   // on its own, so the browser turns it into fast code
  for (let b = 0; b < 17; b++) { const r = b * 9, jx = J[b * 3], jy = J[b * 3 + 1], jz = J[b * 3 + 2], o = o0 + b * 12, R = _fR; const tx = _fP[b * 3] - (R[r] * jx + R[r + 1] * jy + R[r + 2] * jz), ty = _fP[b * 3 + 1] - (R[r + 3] * jx + R[r + 4] * jy + R[r + 5] * jz), tz = _fP[b * 3 + 2] - (R[r + 6] * jx + R[r + 7] * jy + R[r + 8] * jz);
    for (let i = 0; i < 3; i++) { const a = R[r + i] * thin, m = R[r + 3 + i], c = R[r + 6 + i] * thin; D[o + i] = cy * a + sy * c; D[o + 4 + i] = s * m; D[o + 8 + i] = -sy * a + cy * c; }
    D[o + 3] = cy * tx * thin + sy * tz * thin + px; D[o + 7] = s * ty + py; D[o + 11] = -sy * tx * thin + cy * tz * thin + pz; }
}
function drawFolk(p, t, d2) {
  const K = FOLK.kinds[p.kind], row = FOLK.used++; if (row >= FOLK.rows) return; (p.pose || folkPose)(p, K, t);
  const s = p.scale * (p.kscale || 1), thin = p.thin ? 0.8 : 1, cy = Math.cos(p.yaw) * s, sy = Math.sin(p.yaw) * s, D = FOLK.data, J = K.J, o0 = row * FOLK.W * 4;
  folkBones(D, J, o0, cy, sy, s, thin, p.pos.x, p.pos.y, p.pos.z);
  const T = p.tint || (p.tint = folkTint(p, K)); for (let i = 0; i < 3; i++) { const o = o0 + (51 + i) * 4; D[o] = T[i][0]; D[o + 1] = T[i][1]; D[o + 2] = T[i][2]; } { const o = o0 + 51 * 4, e = K.head; D[o + 3] = e.cz; D[o + 7] = e.up * 0.93; D[o + 11] = p.hatKind ? e.brow : 0; D[o + 12] = p.kind === 'slicker' ? 0.42 : 0.94; }
  const near = P().tex >= 1024 ? 24 : 13, lod = d2 < near * near ? 0 : d2 < near * near * 11 ? 1 : 2, m = K.meshes[lod]; m.geometry.attributes.aRow.array[K.n[lod]++] = row;
  const at = (b, x, y, z, out) => { const o = o0 + b * 12; return out.set(D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3], D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7], D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11]); }, bm = (b) => { const o = o0 + b * 12; return _M.set(D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5], D[o + 6], D[o + 7], D[o + 8], D[o + 9], D[o + 10], D[o + 11], 0, 0, 0, 1); };
  if (p.hatKind) { const H = FOLK.hats[p.hatKind][lod ? 1 : 0], e = K.head, i = H.count; if (i < H.instanceMatrix.count) { bm(4); _M.multiply(_P.makeTranslation(0, e.brow, e.cz)).multiply(_P.makeScale(e.hw, e.up, e.hd)); H.setMatrixAt(i, _M); H.setColorAt(i, _C.setHex(p.hat ?? 0x2a2a2a).multiplyScalar(1.15)); H.count++; } }
  if (p.mode === 'smoke') { const e = K.ends[1]; bm(10); _M.multiply(_P.makeTranslation(e[0] + 0.004, e[1] - 0.045, e[2] + 0.012)).multiply(_P.makeRotationX(-0.25)); FOLK.prop('cig', _M); at(10, e[0] + 0.004, e[1] - 0.045 + 0.019, e[2] + 0.012 + 0.076, _V); _P.makeTranslation(_V.x, _V.y, _V.z); put('ember', _P); }
  if (p.mode === 'flash') { bm(10); _M.multiply(_P.makeTranslation(K.ends[1][0], K.ends[1][1] + 0.05, K.ends[1][2] + 0.02)).multiply(_P.makeRotationX(0.55)); FOLK.prop('torch', _M); }
  if (p.mode === 'fish') { bm(10); _M.multiply(_P.makeTranslation(K.ends[1][0], K.ends[1][1] + 0.06, K.ends[1][2])).multiply(_P.makeRotationX(0.45)); FOLK.prop('rod', _M); }
  if (d2 < 1600 && p.mode !== 'sit' && !p.drive) { const f = 1 - smooth(900, 1600, d2), y = p.pos.y; shadeSlope(p.pos.x, p.pos.z, y); layShade(p.pos.x, y, p.pos.z, p.yaw, 1.05 * s, 0.9 * s, 0.6 * f); if (d2 < 400) for (const b of [13, 16]) { at(b, J[b * 3], J[b * 3 + 1], J[b * 3 + 2] + 0.05, _V); const up = Math.max(0, _V.y - y - K.ankle * s - 0.01); layShade(_V.x, y - (_shN.x * (_V.x - p.pos.x) + _shN.z * (_V.z - p.pos.z)) / _shN.y, _V.z, p.yaw, 0.24 * s, 0.46 * s, 0.82 * f * clamp(1 - up * 7, 0, 1)); } }
  if (p.dogRef) at(7, K.ends[0][0], K.ends[0][1] + 0.05, K.ends[0][2], p.hand || (p.hand = new THREE.Vector3()));
}
function folkBegin() { FOLK.used = 0; for (const k in FOLK.kinds) FOLK.kinds[k].n = [0, 0, 0]; for (const k in FOLK.hats) for (const H of FOLK.hats[k]) H.count = 0; for (const k in FOLK.props) FOLK.props[k].count = 0; }
function folkEnd() {
  FOLK.tex.needsUpdate = true; for (const k in FOLK.kinds) { const K = FOLK.kinds[k]; K.meshes.forEach((m, i) => { m.visible = K.n[i] > 0; m.geometry.instanceCount = K.n[i]; if (K.n[i]) m.geometry.attributes.aRow.needsUpdate = true; }); }
  for (const H of [...Object.values(FOLK.hats).flat(), ...Object.values(FOLK.props)]) { H.visible = H.count > 0; H.instanceMatrix.needsUpdate = true; if (H.instanceColor) H.instanceColor.needsUpdate = true; }
}
function castFolk(p) { // which body suits this part
  const r = Math.abs(Math.sin(p.scale * 733.1 + (p.pos.x + p.pos.z) * 0.37 + p.phase * 17.3)) * 0.9999, men = ['logger', 'vest', 'overall', 'coat', 'oldman', 'young', 'elder', 'clear'], women = ['mia', 'student', 'lady', 'mia', 'student', 'lady', 'granny'];
  if (!p.kind) p.kind = p.mode === 'watch' ? 'coat' : p.mode === 'fish' || p.mode === 'flash' ? 'slicker' : p.kid ? 'kid' : p.jog ? 'runner' : (r < 0.56 ? men[Math.floor(r / 0.56 * men.length)] : women[Math.floor((r - 0.56) / 0.44 * women.length)]); if (!FOLK.kinds[p.kind]) p.kind = 'vest';
  if (p.kid) p.scale = 0.94 + (r % 0.1) * 1.2; const hats = !['lady', 'granny', 'june', 'mia', 'runner'].includes(p.kind); p.hatKind = p.mode === 'watch' || !hats ? null : p.kind === 'slicker' ? 'sou' : p.hatKind || (p.hat ? (r * 7 % 1 < 0.5 ? 'cap' : 'beanie') : null); if (p.hatKind === 'cap' && !p.kid && r * 23 % 1 < 0.5) p.hatKind = 'trucker'; if (p.hatKind && !(p.own && p.own.hat)) { const a = [0x33312e, 0x26334c, 0x4e2426, 0x2c4632, 0x5e4a30, 0x40444a]; p.hat = p.hatKind === 'sou' ? (r * 31 % 1 < 0.6 ? 0xb98712 : 0x1d1e1f) : a[Math.floor(r * 31 % 1 * a.length)]; } p.pocket = !p.dog && !p.jog && !p.kid && !p.still && (r * 13 % 1) < 0.35;
}

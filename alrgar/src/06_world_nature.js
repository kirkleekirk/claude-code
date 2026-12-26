
// =====================================================================================
// WORLD — Douglas fir forest: card-based near trees, jagged-cone mid trees, far silhouettes
// =====================================================================================
const FIR_SPOTS = []; // hand-placed firs (vacant lots etc.)
const WINDU = { strength: { value: 0.6 } };
function windify(mat, amount = 1) {
  const prev = mat.onBeforeCompile.bind(mat), prevKey = mat.customProgramCacheKey.bind(mat);
  const prevKeyStr = prevKey();
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uTime = U.time; sh.uniforms.uWindS = WINDU.strength; sh.uniforms.uWind = U.wind; sh.uniforms.uSwayK = { value: amount };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindS, uSwayK; uniform vec2 uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 ip = vec2( instanceMatrix[3][0], instanceMatrix[3][2] );
        #else
          vec2 ip = vec2( 0.0 );
        #endif
        float hh = max( position.y - 4.0, 0.0 ) / 30.0;
        float ph = dot( ip, vec2( 0.071, 0.113 ) );
        float sway = ( sin( uTime * 0.9 + ph ) * 0.6 + sin( uTime * 2.3 + ph * 1.7 ) * 0.25 + sin( uTime * 5.1 + position.x * 0.8 + ph ) * 0.08 ) * uWindS * uSwayK;
        transformed.xz += normalize( uWind + 1e-4 ) * sway * hh * hh * 1.6;`);
  };
  mat.customProgramCacheKey = () => prevKeyStr + '|wind';
  return mat;
}
// Four trees, all built from the same scanned Douglas fir twigs (assets/tex/fir: top half = a bough from above, bottom half = the bough from the side with its hanging twigs).
const FIR_KINDS = [
  { id: 'open', H: 34, base: 2.2, R: 5.1, pow: 0.82, step: 0.66, whorl: 5, droop: 0.2, sag: 0.34, hang: 0.4, trunk: 0.62 },        // open-grown Douglas fir, boughs almost to the ground
  { id: 'stand', H: 35, base: 11.5, R: 4.0, pow: 0.7, step: 0.72, whorl: 5, droop: 0.26, sag: 0.36, hang: 0.42, trunk: 0.56 },     // grown in the stand: bare trunk, dead stubs, high crown
  { id: 'hemlock', H: 30, base: 3.4, R: 4.3, pow: 0.95, step: 0.58, whorl: 5, droop: 0.42, sag: 0.62, hang: 0.5, trunk: 0.46 },    // western hemlock: softer, drooping, nodding tip
  { id: 'snag', H: 21, base: 99, R: 0, pow: 1, step: 1, whorl: 0, droop: 0, sag: 0, hang: 0, trunk: 0.5 },                         // dead standing trunk, top snapped off
];
function firCardTex() {
  if (SCAN.fir) return SCAN.fir;
  const c = mkCanvas(1024), g = c.getContext('2d'), n = TEX.needles.image; g.drawImage(n, 0, 0, 1024, 512); g.drawImage(n, 0, 256, 1024, 768); g.clearRect(0, 512 - 2, 1024, 4); const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeFir(K, dense = 1) {
  const r = mulberry32(31337 + K.id.length * 977), pos = [], nor = [], uv = [], col = [], idx = [], S = [0, 0.3, 0.64, 1];
  const vert = (x, y, z, nx, ny, nz, u, v, c) => { pos.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; nor.push(nx / l, ny / l, nz / l); uv.push(u, v); col.push(c, c, c); return pos.length / 3 - 1; };
  const top = K.H - 0.6, crown = (y) => { const t = clamp((y - K.base) / (top - K.base), 0, 1); return 0.25 + K.R * Math.pow(1 - t, K.pow) * Math.min(1, t * 6 + 0.55); };
  const nod = (y) => K.id === 'hemlock' ? 1.1 * Math.pow(clamp((y - K.H * 0.86) / (K.H * 0.14), 0, 1), 2) : 0;   // the leader of a hemlock bends over
  let ang = r() * 6.28;
  if (K.whorl) for (let y = K.base; y < top; y += K.step * (0.75 + r() * 0.5) / dense * (y > K.H * 0.8 ? 0.72 : 1)) {
    const ty = clamp((y - K.base) / (top - K.base), 0, 1), R = crown(y), n = y > K.H - 2.4 ? 3 : K.whorl;
    for (let k = 0; k < n; k++) {
      ang += 6.283 / n + (r() - 0.5) * 0.7; if (r() < 0.1 + (K.id === 'open' ? 0 : 0.08)) continue;
      const L = Math.max(0.55, R * (0.62 + r() * 0.56)), W = L * 0.3, ca = Math.cos(ang), sa = Math.sin(ang), y0 = y + (r() - 0.5) * 0.5, tint = 0.8 + r() * 0.4, ox = nod(y);
      const e0 = lerp(-K.droop, 0.62, smooth(0.62, 1, ty)) + (r() - 0.5) * 0.2, sag = K.sag * (1 - 0.8 * ty) * (0.7 + r() * 0.6), twist = (r() - 0.5) * 0.7;
      const P = S.map((t) => [t * L, y0 + L * (Math.tan(e0) * t - sag * t * t * 0.9 + sag * 0.42 * t * t * t)]);   // out, down, and the tip turning up again
      const shade = (t, low) => lerp(0.3, 1.02, Math.pow(t, 0.75)) * lerp(0.72, 1.12, ty) * tint * (low ? 0.82 : 1);
      // the spray: a shallow roof, its outer twigs hanging
      let prev = null;
      S.forEach((t, si) => { const [d, py] = P[si], w = W * (si === 0 ? 0.9 : 1), row = []; for (const q of [-1, 0, 1]) { const sx = -sa * q * w, sz = ca * q * w, yy = py + (q ? -W * (0.32 + 0.3 * t) + q * twist * W * 0.5 : W * 0.06); row.push(vert(ca * (0.12 + d) + sx + ox, yy, sa * (0.12 + d) + sz, ca * 0.45 + sx * 0.5 / W, 1.0, sa * 0.45 + sz * 0.5 / W, t, 0.75 + q * 0.247, shade(t, q !== 0))); }
        if (prev) for (const q of [0, 1]) idx.push(prev[q], row[q], prev[q + 1], prev[q + 1], row[q], row[q + 1]); prev = row; });
      // the curtain: twigs hanging off the stem, so the bough has body from the side
      const Hc = L * K.hang * (0.85 + r() * 0.3), lean = (r() - 0.5) * 0.9; prev = null;
      S.forEach((t, si) => { const [d, py] = P[si], row = [0.13, -0.87].map((h, hi) => { const off = lean * Hc * (hi ? 0.5 : -0.07); return vert(ca * (0.12 + d) - sa * off + ox, py + h * Hc * (hi ? 1 - 0.25 * t : 1), sa * (0.12 + d) + ca * off, ca * 0.8 - sa * lean * 0.4, 0.75, sa * 0.8 + ca * lean * 0.4, t, hi ? 0.004 : 0.496, shade(t, true) * (hi ? 0.92 : 0.8)); });
        if (prev) idx.push(prev[0], prev[1], row[0], row[0], prev[1], row[1]); prev = row; });
    }
  }
  // trunk: tapered, slightly bent, with a root flare; dead stubs below the crown
  const parts = [], segs = dense < 1 ? 11 : 16, tp = [], tu = [], ti = [], tc = [], Ht = K.id === 'snag' ? K.H : K.H - 0.4, bx = (r() - 0.5) * 0.5, bz = (r() - 0.5) * 0.5;
  const YS = [-0.9, 0.05, 0.3, 0.55, 0.9, 1.5, 3.2, 7, 12, 18, 25, 99].filter((y) => y < Ht - 2 || y === 99).map((y) => Math.min(y, Ht)), roots = 4 + (K.id.length % 3), ph = K.id.length * 1.7;
  YS.forEach((y, i) => { const tt = (y + 0.9) / (Ht + 0.9), body = K.id === 'snag' ? lerp(K.trunk, 0.2, tt) : Math.max(0.03, lerp(K.trunk, 0.05, Math.pow(tt, 0.85))), fl = 0.5 * Math.exp(-Math.max(0, y - 0.05) / 0.42) + 0.1 * Math.exp(-Math.max(0, y) / 1.6);
    for (let k = 0; k <= segs; k++) { const a = k / segs * Math.PI * 2, w = a + 0.32 * Math.sin(a * 2 + ph), lob = Math.pow(0.5 + 0.5 * Math.cos(w * roots + ph), 1.5), rr2 = body * (1 + 0.035 * Math.sin(a * 3 + i)) + fl * K.trunk * (0.25 + 1.5 * lob), jag = K.id === 'snag' && y === Ht ? (Math.sin(k * 2.4) * 0.5 + 0.5) * 1.5 : 0;
      tp.push(Math.cos(a) * rr2 + bx * Math.sin(tt * 3) + nod(y), y + jag, Math.sin(a) * rr2 + bz * Math.sin(tt * 3)); tu.push(k / segs * Math.max(1, Math.round(K.trunk * 6.28 / 1.1)), y / 1.25);
      const c = K.id === 'snag' ? 1.5 : lerp(0.92, 0.6, smooth(K.base - 3, K.base + 5, y)), ms = K.id === 'snag' ? 0 : (1 - smooth(0.3, 1.7, y + 0.5 * Math.sin(a * 2 + ph))) * (0.45 + 0.55 * lob), dk = lerp(0.72, 1, smooth(0.0, 0.9, y)); tc.push(c * dk * lerp(1, 0.82, ms), c * dk * lerp(K.id === 'snag' ? 0.98 : 1, 1.12, ms), c * dk * lerp(K.id === 'snag' ? 0.94 : 1, 0.6, ms)); }
    if (i) for (let k = 0; k < segs; k++) { const a = (i - 1) * (segs + 1) + k, b = a + segs + 1; ti.push(a, b, a + 1, a + 1, b, b + 1); } });
  const trunk = new THREE.BufferGeometry(); trunk.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); trunk.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); trunk.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); trunk.setIndex(ti); trunk.computeVertexNormals();
  { const n = trunk.attributes.normal; for (let i = 0; i < YS.length; i++) { const p = i * (segs + 1), q = p + segs, x = n.getX(p) + n.getX(q), y = n.getY(p) + n.getY(q), z = n.getZ(p) + n.getZ(q), l = Math.hypot(x, y, z) || 1; for (const e of [p, q]) n.setXYZ(e, x / l, y / l, z / l); } }   // no seam where the bark meets itself
  { const g = trunk.toNonIndexed(); parts.push(new THREE.BufferGeometry().setAttribute('position', g.attributes.position).setAttribute('normal', g.attributes.normal).setAttribute('uv', g.attributes.uv).setAttribute('color', g.attributes.color)); }
  const stubs = K.id === 'snag' ? 16 : K.id === 'stand' ? 15 : 5;
  for (let i = 0; i < stubs; i++) { const a = r() * 6.28, y = K.id === 'snag' ? 3 + r() * (K.H - 4) : 1.8 + r() * (Math.max(K.base, 5) - 2.2), l = (0.4 + r() * 1.3) * (K.id === 'snag' ? 1.3 : 1), d = new THREE.Vector3(Math.cos(a), -0.1 - r() * 0.4, Math.sin(a)).normalize();
    const st = setColor(cylGeo(0.008, 0.035, l, 3, 0.5, true), new THREE.Color(0.8, 0.76, 0.7)); st.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(d.x * (K.trunk * 0.7 + l / 2), y + d.y * l / 2, d.z * (K.trunk * 0.7 + l / 2)), new THREE.Quaternion().setFromUnitVectors(UP, d), new THREE.Vector3(1, 1, 1))); parts.push(st.toNonIndexed()); }
  const bark = BGU.mergeGeometries(parts, false);
  const cards = new THREE.BufferGeometry(); if (!idx.length) { vert(0, 1, 0, 0, 1, 0, 0, 0, 1); idx.push(0, 0, 0); }
  cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cards.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cards.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cards.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cards.setIndex(idx);
  return BGU.mergeGeometries([bark, cards.toNonIndexed()], true);
}
// Distant trees are photographs of the 3D ones, taken once at load: six looks, each from the side, from above at 35 degrees and from 69 degrees (for the aerial camera).
const FIRIMP = { key: 'fir', tile: [144, 176], W: 6.6, H: 19.2, cy: 17, rows: [0, 0.62, 1.2], cut: [0.42, 0], looks: [[0, 0], [0, 1.9], [1, 0], [2, 0], [2, 2.4], [3, 0]] };
function bakeImpostors(IMPO, geos, matsOf) {
  const TW = P().tex >= 1024 ? IMPO.tile[1] : IMPO.tile[0], TH = Math.round(TW * IMPO.H / IMPO.W), n = IMPO.looks.length, rows = IMPO.rows.length;
  const rt = new THREE.WebGLRenderTarget(TW * n, TH * rows, { colorSpace: THREE.SRGBColorSpace, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-IMPO.W, IMPO.W, IMPO.H, -IMPO.H, 1, 200);
  const unlit = (map, foliage) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map } }, vertexColors: true,
    vertexShader: 'varying vec2 vU; varying vec3 vN, vC; void main() { vU = uv; vN = normalize( mat3( modelMatrix ) * normal ); vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vN, vC; void main() { vec4 t = texture2D( map, vU ); ${foliage ? 'if ( t.a < 0.34 ) discard;' : 't.a = 1.0;'} float s = ${foliage ? '( gl_FrontFacing || vU.y < 0.5 ) ? 1.0 : 0.6' : '1.0'}; gl_FragColor = vec4( t.rgb * vC * s * mix( 0.62, 1.12, vN.y * 0.5 + 0.5 ), 1.0 ); }` });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.9, 1.0 ); }', fragmentShader: 'void main() { gl_FragColor = vec4( 0.018, 0.03, 0.017, 0.0 ); }' })); back.renderOrder = -1; back.frustumCulled = false; sc.add(back);
  const ac = renderer.autoClear, old = renderer.getRenderTarget(); renderer.autoClear = false; rt.scissorTest = true;
  IMPO.looks.forEach(([k, az], c) => { const m = new THREE.Mesh(geos[k], matsOf(k, unlit)); m.rotation.y = az; sc.add(m);
    IMPO.rows.forEach((el, q) => { rt.viewport.set(c * TW, q * TH, TW, TH); rt.scissor.set(c * TW, q * TH, TW, TH); cam.position.set(0, IMPO.cy + Math.sin(el) * 90, Math.cos(el) * 90); cam.up.set(0, 1, 0); cam.lookAt(0, IMPO.cy, 0); cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.clearDepth(); renderer.render(sc, cam); });
    sc.remove(m); });
  rt.viewport.set(0, 0, rt.width, rt.height); rt.scissor.set(0, 0, rt.width, rt.height); rt.scissorTest = false; renderer.setRenderTarget(old); renderer.autoClear = ac; return rt.texture;
}
function impostorMat(tex, IMPO) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, alphaToCoverage: MSAA(), roughness: 1, envMapIntensity: FIRLOOK.env, side: THREE.DoubleSide, color: IMPO.color || FIRLOOK.color });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uWindS = WINDU.strength;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLook; uniform float uTime, uWindS; vec3 impN; vec3 impP;')
      .replace('#include <uv_vertex>', `
        { vec3 ip = instanceMatrix[ 3 ].xyz; float sx = length( instanceMatrix[ 0 ].xyz ), sy = length( instanceMatrix[ 1 ].xyz ); vec3 ctr = ip + vec3( 0.0, ${IMPO.cy.toFixed(1)} * sy, 0.0 ), v = cameraPosition - ctr; float hd = max( length( v.xz ), 0.001 ), el = atan( v.y, hd );
          float row = el < 0.3 ? 0.0 : el < 0.92 ? 1.0 : 2.0, er = row < 0.5 ? 0.0 : row < 1.5 ? ${IMPO.rows[1]} : ${IMPO.rows[2]}; vec3 hv = vec3( v.x, 0.0, v.z ) / hd, rg = vec3( hv.z, 0.0, - hv.x ), upv = vec3( - hv.x * sin( er ), cos( er ), - hv.z * sin( er ) );
          float look = floor( abs( aLook ) ), flip = aLook < 0.0 ? - 1.0 : 1.0; look -= 1.0; float far = 1.0 + 0.22 * smoothstep( 150.0, 700.0, hd );
          impP = ctr + rg * position.x * ${IMPO.W.toFixed(2)} * sx * far + upv * position.y * ${IMPO.H.toFixed(2)} * sy;
          float h = clamp( position.y * 0.5 + 0.5, 0.0, 1.0 ); impP.xz += vec2( 0.9, 0.35 ) * ( sin( uTime * 0.9 + dot( ip.xz, vec2( 0.071, 0.113 ) ) ) * 0.6 + 0.3 ) * uWindS * h * h * 0.8;
          impN = normalize( rg * position.x * 0.9 + hv * 0.55 + vec3( 0.0, 0.7 + 0.3 * position.y, 0.0 ) );
          vMapUv = vec2( ( look + 0.5 + position.x * flip * 0.496 ) / ${IMPO.looks.length.toFixed(1)}, ( row + 0.5 + position.y * 0.498 ) / 3.0 ); }`)
      .replace('#include <begin_vertex>', 'vec3 transformed = impP;')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = ( viewMatrix * vec4( impN, 0.0 ) ).xyz;')
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition;')
      .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined( USE_SHADOWMAP ) || defined( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n  vec4 worldPosition = vec4( transformed, 1.0 );\n#endif')
      .replace('#include <fog_vertex>', '#ifdef USE_FOG\n  vFogDepth = - mvPosition.z; vFogWorldPos = transformed;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec2 tsz = vec2( textureSize( map, 0 ) ), ddx = dFdx( vMapUv * tsz ), ddy = dFdy( vMapUv * tsz ); float mipL = max( 0.0, 0.5 * log2( max( dot( ddx, ddx ), dot( ddy, ddy ) ) ) );
      vec4 sampledDiffuseColor = textureLod( map, vMapUv, min( mipL, 3.2 ) ); sampledDiffuseColor.a *= 1.0 + min( mipL, 5.0 ) * 0.16;
      ${IMPO.cut[1] ? `{ vec2 tc = floor( vMapUv * tsz / exp2( floor( mipL + 0.5 ) ) ); float th = fract( 52.9829189 * fract( dot( tc, vec2( 0.06711056, 0.00583715 ) ) ) ); sampledDiffuseColor.a = clamp( ( sampledDiffuseColor.a - ${IMPO.cut[0].toFixed(2)} - ${IMPO.cut[1].toFixed(2)} * th ) / max( fwidth( sampledDiffuseColor.a ), 0.06 ) + 0.5, 0.0, 1.0 ); }` : `sampledDiffuseColor.a = clamp( ( sampledDiffuseColor.a - 0.42 ) / max( fwidth( sampledDiffuseColor.a ), 0.06 ) + 0.5, 0.0, 1.0 );`} if ( sampledDiffuseColor.a < 0.04 ) discard; diffuseColor *= sampledDiffuseColor;`).replace('#include <alphatest_fragment>', '')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal ); nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'imp4' + IMPO.key; return m;
}
const FIRLOOK = { color: new THREE.Color(1.32, 1.45, 1.3), env: 0.95 };
// Leaf cards. Small on screen, the gaps between twigs blur away in the mipmaps and a cut-out turns into a solid plate, so the cut-off is dithered per texel there (foliage stays feathery
// and the average cover stays right). o.sheen: how much of the wet specular to keep; o.under: brightness seen from below; o.fold: uv.y under which a card is lit alike from both sides.
function foliageMat(o) {
  const m = new THREE.MeshStandardMaterial({ map: o.map, alphaTest: o.cut || 0.36, alphaToCoverage: MSAA(), side: THREE.DoubleSide, vertexColors: !!o.vcol, roughness: o.rough || 0.85, color: o.color === undefined ? 0xffffff : o.color, envMapIntensity: o.env === undefined ? 0.9 : o.env });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader
    .replace('#include <map_fragment>', `
      vec2 tsz = vec2( textureSize( map, 0 ) ), tdx = dFdx( vMapUv * tsz ), tdy = dFdy( vMapUv * tsz );
      float nearF = smoothstep( 0.35, 1.2, length( vViewPosition ) ); if ( nearF < 1.0 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) >= nearF ) discard;   // leaves right against the camera dissolve instead of filling the picture
      float mipL = max( 0.0, 0.25 * ( log2( max( dot( tdx, tdx ), 1e-4 ) ) + log2( max( dot( tdy, tdy ), 1e-4 ) ) ) - ${(o.bias === undefined ? 0.6 : o.bias).toFixed(2)}${o.bare ? ` - ( ${o.bare} ? 1.0 : 0.0 )` : ''} );
      vec4 sampledDiffuseColor = textureLod( map, vMapUv, min( mipL, 4.5 ) );
      vec2 tcell = floor( vMapUv * tsz / exp2( floor( mipL + 0.5 ) ) ); float thash = fract( 52.9829189 * fract( dot( tcell, vec2( 0.06711056, 0.00583715 ) ) ) );
      float lth = ${(o.thin || 0.24).toFixed(2)} + ${(o.spread || 0.5).toFixed(2)} * thash; ${o.bare ? `if ( ${o.bare} ) lth = 0.09 + 0.98 * thash;` : ''}   // bare twigs are mostly air: far off they thin out to a haze instead of closing up
      float cov = clamp( ( sampledDiffuseColor.a - mix( ${(o.cut || 0.36).toFixed(2)}, lth, smoothstep( 0.6, 2.4, mipL ) ) ) / max( fwidth( sampledDiffuseColor.a ), 0.05 ) + 0.5, 0.0, 1.0 ); if ( cov < 0.04 ) discard;
      sampledDiffuseColor.a = cov; diffuseColor *= sampledDiffuseColor;`)
    .replace('#include <alphatest_fragment>', '')
    .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec3 topN = normal * faceDirection, vd = normalize( vViewPosition ); if ( vMapUv.y < ${(o.fold || 0).toFixed(3)} ) normal = topN; else if ( ! gl_FrontFacing ) { normal = normalize( topN * 0.3 + vd * 0.9 ); diffuseColor.rgb *= ${(o.under || 0.6).toFixed(2)}; } nonPerturbedNormal = normal; }`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor *= ${(o.sheen === undefined ? 0.35 : o.sheen).toFixed(2)}; material.specularColorBlended *= ${(o.sheen === undefined ? 0.35 : o.sheen).toFixed(2)}; material.specularF90 = ${(o.sheen === undefined ? 0.35 : o.sheen).toFixed(2)};`); };
  m.customProgramCacheKey = () => 'fol' + [o.cut, o.bias, o.thin, o.spread, o.fold, o.under, o.sheen, o.bare].join('|'); return m;
}
function alphaMipFix(mat, maxMip = 4.0) {
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader
    .replace('#include <map_fragment>', `
    #ifdef USE_MAP
      vec2 tsz = vec2( textureSize( map, 0 ) ); vec2 ddx = dFdx( vMapUv * tsz ), ddy = dFdy( vMapUv * tsz );
      float mipL = max( 0.0, 0.5 * log2( max( dot( ddx, ddx ), dot( ddy, ddy ) ) ) );
      vec4 sampledDiffuseColor = textureLod( map, vMapUv, min( mipL, ${maxMip.toFixed(1)} ) );
      diffuseColor *= sampledDiffuseColor;
    #endif`)
    .replace('#include <alphatest_fragment>', `
    #ifdef USE_MAP
      diffuseColor.a *= 1.0 + min( mipL, ${maxMip.toFixed(1)} ) * 0.12;
    #endif
    #include <alphatest_fragment>`); };
  mat.customProgramCacheKey = () => 'amf' + maxMip;
  return mat;
}
const FOREST = { list: null, hi: null, imp: null, last: new THREE.Vector3(1e9, 0, 0), timer: 0 };
const CLEARINGS = [];   // ground claimed after the town was laid out: { x, z, r } or a test f(x, z, s). The forest leaves it open without changing any other tree
const lateClaim = (x, z, s) => { const n = nearestRoad(x, z); return (!!n && !!n.road.spec.was && n.d < n.half + 1.5 + 1.4 * s) || (!!n && !!n.road.spec.late && n.d < n.half + 6.4 + 1.4 * s) || CLEARINGS.some((c) => (c.f ? c.f(x, z, s) : Math.hypot(c.x - x, c.z - z) < c.r + 1.3 * s)); };
function footOf(x, z, s) { // a trunk stands in the slope, not on it: its lower side must still reach the ground
  let lo = 1e9; const R = 0.95 * s, h = drawnHeight(x, z); for (let k = 0; k < 6; k++) lo = Math.min(lo, drawnHeight(x + Math.cos(k * 1.0472) * R, z + Math.sin(k * 1.0472) * R)); return Math.min(h - 0.12, lo + 0.62 * s);
}
function scatterForest() {
  const r = mulberry32(8080), pts = [];
  const step = 8.2;
  for (let x = -1500; x <= 1000; x += step) for (let z = -1600; z <= 1100; z += step) {
    if (x > 240 && (z > -150 || x < 480)) continue;
    const px = x + (r() - 0.5) * step * 0.9, pz = z + (r() - 0.5) * step * 0.9;
    const h = terrainHeight(px, pz); if (h < WORLD.waterLevel + 1.2) continue;
    // exclusions: Main Street strip with buildings, roads, the flat town
    if (Math.abs(px) < 52 && pz > -215 && pz < 215) continue;
    if (FOREST_EXCLUDE.some((e) => px > e.x0 && px < e.x1 && pz > e.z0 && pz < e.z1)) continue;
    const town = townMask(px, pz), open = openAt(px, pz);
    let dens = 0.88 * (0.55 + 0.6 * fbm(px * 0.008, pz * 0.008, 3, 44));
    dens *= lerp(1, 0.16, town) * lerp(1, 0.12, open);
    if (r() > dens) continue;
    const s = (0.62 + r() * 0.62 + (1 - town) * 0.18) * lerp(1, 0.72, Math.max(open, town));
    if (!occDiskFree(px, pz, 1.6 + 2.0 * s)) continue;              // never on a road, a house, a yard tree or the beach
    const ry = r() * 6.28; if (lateClaim(px, pz, s)) continue; if (YARDS.spots.some((y) => Math.hypot(y.x - px, y.z - pz) < y.r + 0.9 + 1.1 * s)) continue;   // somebody keeps a boat there
    pts.push({ x: px, y: footOf(px, pz, s), z: pz, s, ry });
  }
  for (const y of YARDS.spots) occDisk(y.x, y.z, Math.max(1, y.r), 2);
  { const q = mulberry32(4711), spec = ROAD_SPECS.find((o) => o.was); for (const o of oldLine(spec)) for (let k = 0; k < 2; k++) { const x = o.x + (q() - 0.5) * 9, z = o.z + (q() - 0.5) * 9, s = 0.72 + q() * 0.62, n = nearestRoad(x, z); if (lateClaim(x, z, s) || (n && n.d < n.half + 4.5 + 2 * s) || pts.some((p) => Math.abs(p.x - x) < 6 && Math.hypot(p.x - x, p.z - z) < 5.6)) continue; pts.push({ x, y: footOf(x, z, s), z, s, ry: q() * 6.28 }); } }   // the wood has closed over the old line
  occSettle();
  for (const f of FIR_SPOTS) pts.push({ x: f.x, y: Math.min(drawnHeight(f.x, f.z) - 0.2, footOf(f.x, f.z, f.s)), z: f.z, s: f.s, ry: r() * 6.28 });
  { const q = mulberry32(1931); for (let z = -1000; z < 330; z += 10.5) for (let x = Math.max(1000, mainlandX(z) + 4); x < Math.min(1480, mainlandX(z) + 440); x += 10.5) { const px = x + (q() - 0.5) * 9, pz = z + (q() - 0.5) * 9, s = 0.86 + q() * 0.6, ry = q() * 6.28; if (q() < 0.2 || px < 1000 || px - mainlandX(pz) < 9) continue; pts.push({ x: px, y: Math.min(drawnHeight(px, pz) - 0.3, footOf(px, pz, s)), z: pz, s, ry }); } }   // the far shore goes on to the south-east
  for (const f of spurFirs()) pts.push(f);   // last of all, so that no other tree changes
  // precompute matrices
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  // which tree: open-grown at the edges and in town, tall bare-trunked ones inside the stand, hemlocks mixed in, a dead snag now and then
  pts.forEach((p, i) => { if (p.kind != null) return; const h = ((Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453) % 1 + 1) % 1, edge = Math.max(townMask(p.x, p.z), openAt(p.x, p.z)), nr = nearestRoad(p.x, p.z), side = nr ? 1 - smooth(nr.half + 7, nr.half + 22, nr.d) : 0, e = Math.max(edge, side * 0.75); p.kind = ROADSIGNS.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 6.5 * p.s + 1.5) ? 1 : h > 0.978 && e < 0.5 ? 3 : h < 0.24 ? 2 : h < 0.24 + 0.76 * (0.12 + 0.88 * e) ? 0 : 1; });
  FOREST.list = pts; FOREST.mats = new Float32Array(pts.length * 16); FOREST.cols = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => { const v = 0.82 + r() * 0.3; FOREST.cols[i * 3] = v * (0.92 + r() * 0.14); FOREST.cols[i * 3 + 1] = v * (0.95 + r() * 0.1); FOREST.cols[i * 3 + 2] = v * (0.9 + r() * 0.12); });
  pts.forEach((p, i) => { q.setFromAxisAngle(UP, p.ry); m.compose(pv.set(p.x, p.y, p.z), q, sv.set(p.s, p.s * (0.92 + (i % 7) * 0.025), p.s)); m.toArray(FOREST.mats, i * 16); });
}
const FOREST_EXCLUDE = [];
// The firs that came down across the road at the edges of the map: real trees laid on their side, the boughs underneath crushed flat, the root plate torn up with its earth.
function layOver(f, top, r0) {   // a fir that came down across a road with a drop behind it: the trunk lies on the road, breaks over its edge, and the crown hangs down the slope
  const h = f.b.clone().sub(f.a).setY(0).normalize(), t = 8.4, R = (u) => r0 * (1 - 0.93 * u / f.len), g = (u) => top(f.a.x + h.x * u, f.a.z + h.z * u); let m1 = -9, m2 = -9; for (let u = 2; u < t; u += 0.4) m1 = Math.max(m1, (g(u) + R(u) * 0.93 - f.a.y) / u);
  const d1 = new THREE.Vector3(h.x, m1, h.z).normalize(), p = f.a.clone().addScaledVector(d1, t); for (let u = 1.5; u < f.len - t; u += 0.5) m2 = Math.max(m2, (g(t + u) + R(t + u) * 0.8 - p.y) / u); return { t, p, d1, d2: new THREE.Vector3(h.x, m2, h.z).normalize() };
}
function deadStubs(f, bend, wood, top, r0) {   // what is left of its lower boughs: dead, grey, snapped off short
  const r = mulberry32(5891), B = meshBuf(), dir = bend.d1, side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), up = new THREE.Vector3().crossVectors(side, dir).normalize(); if (up.y < 0) up.negate(); const R = (t) => r0 * (1 - 0.93 * t / f.len);
  const spike = (p0, d, l, rad, bx, by, tint, sharp) => { const e1 = new THREE.Vector3().crossVectors(d, dir).normalize(), e2 = new THREE.Vector3().crossVectors(d, e1), n = 5, m = 6, base = B.pos.length / 3, k = r();
    for (let i = 0; i <= n; i++) { const u = sharp ? i / n : Math.min(1, i / (n - 1)), c = p0.clone().addScaledVector(d, u * l).addScaledVector(e1, bx * l * u * u); c.y += by * l * u * u; const rr = rad * (sharp ? 1 - 0.97 * u : i === n ? 0.02 : 1 - 0.42 * u), sh = 0.62 + 0.3 * u; for (let j = 0; j <= m; j++) { const w = j / m * 6.28318, x = Math.cos(w), y = Math.sin(w) * (sharp ? 0.35 : 1), jag = !sharp && i === n - 1 ? 0.03 * (r() - 0.5) : 0; B.pos.push(c.x + e1.x * x * rr + e2.x * y * rr + d.x * jag, c.y + e1.y * x * rr + e2.y * y * rr + d.y * jag, c.z + e1.z * x * rr + e2.z * y * rr + d.z * jag); { const N = !sharp && i === n ? d : { x: e1.x * x + e2.x * y, y: e1.y * x + e2.y * y, z: e1.z * x + e2.z * y }; B.nor.push(N.x, N.y, N.z); } B.uv.push(j / m * 0.25 + k, u * l * 0.8); B.col.push(sh * tint[0], sh * tint[1], sh * tint[2]); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const b = base + i * (m + 1) + j, c = b + m + 1; B.idx.push(b, c, b + 1, b + 1, c, c + 1); } };
  for (let k = 0; k < 21; k++) { const t = 1.9 + (bend.t - 2.6) * (k + r()) / 21, a = -0.5 + 4.1 * r(), out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), l = 0.05 + 0.85 * Math.pow(r(), 2.6), d = out.clone().addScaledVector(dir, 0.55 * (r() - 0.35)).addScaledVector(side, 0.4 * (r() - 0.5)).normalize(), p0 = f.a.clone().addScaledVector(dir, t).addScaledVector(out, R(t) * 0.8); if (p0.y < top(p0.x, p0.z) + 0.05 || Math.cos(a) > 0.3) continue; /* none on the side away from the car: lamps throw no shadow here, and a stub in the trunk's own shade would light up white */ spike(p0, d, l + R(t) * 0.2, 0.012 + 0.013 * r() + 0.008 * l, (r() - 0.5) * 0.5, -0.3 * r(), [0.8, 0.77, 0.72], false); }
  { const I = B.idx, v = (i, A) => new THREE.Vector3(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]), a = v(I[0], B.pos); if (v(I[1], B.pos).sub(a).cross(v(I[2], B.pos).sub(a)).dot(v(I[0], B.nor)) < 0) for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } }
  const o = new THREE.Mesh(bufGeo(B), wood); o.castShadow = o.receiveShadow = true; scene.add(o);
}
function layFallen(geos, tex) {
  if (!ROADFIRS.length) return;
  const wood = wetMat({ tex: TEX.bark, vcol: true, wetDark: 0.72, wetRough: 0.7, wetReflect: 0.05, wetScale: 0.6, normalScale: 1.2 }), leaf = foliageMat({ map: tex, vcol: true, fold: 0.5, under: 0.62, sheen: 0.22, rough: 0.8, color: FIRLOOK.color, env: FIRLOOK.env, thin: 0.3, spread: 0.52 }), soil = wetMat({ tex: SCAN.duff || TEX.ground, vcol: true, roughness: 1, wetDark: 0.7, wetRough: 0.92, wetReflect: 0, wetScale: 0.8, normalScale: 2.6 });
  const top = (x, z) => Math.max(groundHeight(x, z), drawnHeight(x, z)), v = new THREE.Vector3(), nv = new THREE.Vector3();
  const low = P().tex < 1024; ROADFIRS.forEach((f, fi) => {
    const n0 = scene.children.length, r = mulberry32(5150 + fi), ki = fi % 2, K = FIR_KINDS[ki], s = f.len / K.H, bend = f.bare ? layOver(f, top, K.trunk * s) : null, dir = bend ? bend.d1 : f.b.clone().sub(f.a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * 6.28)), q2 = bend && new THREE.Quaternion().setFromUnitVectors(dir, bend.d2).multiply(q), g = geos[ki].clone(), P = g.attributes.position, N = g.attributes.normal, cut = g.groups[0].count;
    if (f.bare) {   // an old fir has no green on the lower half of its trunk: leave out the boughs down there
      const gr = g.groups[1], keep = []; for (let i = 0; i < gr.start; i++) keep.push(i); let m = 0; for (let i = gr.start; i < gr.start + gr.count; i += 3) if (Math.min(P.getY(i), P.getY(i + 1), P.getY(i + 2)) * s > f.bare) { keep.push(i, i + 1, i + 2); m += 3; } g.setIndex(keep); g.clearGroups(); g.addGroup(0, gr.start, 0); g.addGroup(gr.start, m, 1);
      deadStubs(f, bend, wood, top, K.trunk * s);
    }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (i < cut) v.y = Math.max(v.y, -0.1); v.multiplyScalar(s); if (bend && v.y > bend.t) { v.y -= bend.t; v.applyQuaternion(q2).add(bend.p); nv.fromBufferAttribute(N, i).applyQuaternion(q2); } else { v.applyQuaternion(q).add(f.a); nv.fromBufferAttribute(N, i).applyQuaternion(q); } const gy = top(v.x, v.z), leafy = i >= cut;
      if (leafy) { nv.multiplyScalar(0.45); nv.y += 0.75; nv.normalize(); const lift = v.y - gy; if (lift < 0.35) v.y = gy + 0.03 + 0.32 * Math.exp((lift - 0.35) * 0.8) * (0.55 + 0.45 * Math.sin(v.x * 3.1 + v.z * 2.3)); else v.y -= 0.12 * (lift - 0.35); } else if (v.y < gy - 0.25) v.y = gy - 0.25;
      P.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, nv.x, nv.y, nv.z);
    }
    g.computeBoundingSphere(); const tree = new THREE.Mesh(g, [wood, leaf]); tree.castShadow = tree.receiveShadow = true; scene.add(tree);
    // broken boughs strewn over the asphalt
    const L = meshBuf(); for (let k = 0; k < 15; k++) { const t = 0.3 + 0.55 * r(), sd = (r() < 0.5 ? -1 : 1) * (1.8 + r() * 4.2), cx = lerp(f.a.x, f.b.x, t) - dir.z * sd, cz = lerp(f.a.z, f.b.z, t) + dir.x * sd, a = r() * 6.28, l = 0.45 + r() * 1.1, w = l * 0.3, ca = Math.cos(a), sa = Math.sin(a), base = L.pos.length / 3, c = 0.6 + r() * 0.4;
      for (const u of [0, 0.5, 1]) for (const o of [-1, 0, 1]) { const x = cx + ca * (u - 0.5) * l - sa * o * w, z = cz + sa * (u - 0.5) * l + ca * o * w; L.pos.push(x, top(x, z) + 0.035 + (o ? 0 : 0.05) * Math.sin(u * 3.1), z); L.nor.push(0, 1, 0); L.uv.push(0.02 + u * 0.97, 0.75 + o * 0.246); L.col.push(c, c, c); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const p = base + i * 3 + j; L.idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); } }
    const bits = new THREE.Mesh(bufGeo(L), leaf); bits.receiveShadow = true; scene.add(bits);
    // the root plate: a ragged disc of earth and stones, roots splayed and snapped
    const side = new THREE.Vector3(-dir.z, 0, dir.x), up = new THREE.Vector3().crossVectors(side, dir).multiplyScalar(-1); if (up.y < 0) up.negate(); const E = meshBuf(), ns = low ? 44 : 72, R0 = 1.75, ph = r() * 6, C0 = f.a.clone().addScaledVector(dir, -0.15); C0.y += 0.25;
    const rim = (a) => R0 * (1 + 0.05 * Math.sin(a * 3 + ph) + 0.05 * Math.sin(a * 7 + ph * 2) + 0.045 * Math.sin(a * 13 + ph) + 0.03 * Math.sin(a * 23)) * (1 - 0.1 * Math.sin(a)), at = (a, q2, d) => C0.clone().addScaledVector(side, Math.cos(a) * q2 * rim(a)).addScaledVector(up, Math.sin(a) * q2 * rim(a)).addScaledVector(dir, d);
    const RG = [...Array.from({ length: 11 }, (_, i) => [i / 10.4, 0]), [1.0, 1], [0.95, 1.6], [0.87, 1.74], [0.8, 1.86], [0.72, 2], [0.64, 2.107], [0.56, 2.213], [0.49, 2.307], [0.42, 2.4], [0.33, 2.6], [0.24, 2.82], [0.16, 3]];
    RG.forEach(([q2, d], i) => { for (let k = 0; k <= ns; k++) { const a = (k % ns) / ns * 6.28318, X = Math.cos(a) * q2 * R0, Y = Math.sin(a) * q2 * R0, n1 = fbm(X * 1.5 + 7 + d, Y * 1.5 + 3, 3, 61 + fi) - 0.5, n2 = fbm(X * 5.2 + d * 3, Y * 5.2, 2, 83 + fi) - 0.5, out = d ? lerp(-0.2, 0.62, d / 3) : -0.5 + 0.34 * Math.pow(q2, 3);
      const p = at(a, q2 * (1 + 0.16 * n2), out + (!d ? n1 * 0.62 + n2 * 0.34 : d < 2.9 ? n1 * 0.12 + n2 * 0.2 + (fbm(X * 9, Y * 9, 2, 97) - 0.5) * 0.24 : 0)); E.pos.push(p.x, p.y, p.z); E.uv.push(X * 0.9 + d * 0.3, Y * 0.9); const c = clamp((d ? 0.86 : 0.5) + n1 * 1.1 + n2 * 1.5, 0.2, 1.35), wet = 0.5 + 0.5 * n1; const old = d >= 1.6 ? smooth(0.3, 0.62, fbm(X * 2.3 + 1, Y * 2.3, 2, 71) + 0.12) : 0; E.col.push(c * lerp(0.74, 0.6, old), c * lerp(lerp(0.6, 0.54, wet), 0.66, old), c * lerp(lerp(0.46, 0.36, wet), 0.34, old)); /* the side towards the trunk is the old forest floor, moss and all */ if (i && k) { const p2 = i * (ns + 1) + k, p1 = p2 - ns - 1; E.idx.push(p1 - 1, p1, p2 - 1, p1, p2, p2 - 1); } } });
    const eg = new THREE.BufferGeometry(); for (const [k, q2, m] of [['position', E.pos, 3], ['uv', E.uv, 2], ['color', E.col, 3]]) eg.setAttribute(k, new THREE.Float32BufferAttribute(q2, m));
    eg.setIndex(E.idx); eg.computeVertexNormals(); if (new THREE.Vector3().fromBufferAttribute(eg.attributes.normal, (ns + 1) * 3 + 5).dot(dir) > 0) { const ix = []; for (let i = 0; i < E.idx.length; i += 3) ix.push(E.idx[i + 1], E.idx[i], E.idx[i + 2]); eg.setIndex(ix); eg.computeVertexNormals(); }
    { const n = eg.attributes.normal, P2 = eg.attributes.position; for (let i = 0; i < RG.length; i++) { const p1 = i * (ns + 1), p2 = p1 + ns, w = new THREE.Vector3(n.getX(p1) + n.getX(p2), n.getY(p1) + n.getY(p2), n.getZ(p1) + n.getZ(p2)).normalize(); n.setXYZ(p1, w.x, w.y, w.z); n.setXYZ(p2, w.x, w.y, w.z); } void P2; }
    const earth = new THREE.Mesh(eg, soil); earth.castShadow = earth.receiveShadow = true; scene.add(earth);
    const T = meshBuf(), root = (a, q0, len2, r0, bend, tw) => { const nseg = 6, ks = 6, base = T.pos.length / 3; let p = at(a, q0, -0.3), d = at(a, 1, -0.3).sub(C0).setLength(1).addScaledVector(dir, -0.15 - 0.55 * r()).normalize(); const e1 = dir.clone(), e2 = new THREE.Vector3();
      for (let i = 0; i <= nseg; i++) { const t = i / nseg, rr3 = r0 * (1 - 0.86 * t); e2.crossVectors(d, e1).normalize(); const e3 = new THREE.Vector3().crossVectors(e2, d).normalize(); for (let k = 0; k <= ks; k++) { const w = k / ks * 6.28318, n = e2.clone().multiplyScalar(Math.cos(w)).addScaledVector(e3, Math.sin(w)); T.pos.push(p.x + n.x * rr3, Math.max(p.y + n.y * rr3, top(p.x, p.z) - 0.1), p.z + n.z * rr3); T.nor.push(n.x, n.y, n.z); T.uv.push(k / ks * 0.6, t * len2 / 1.2); const c = 0.62 - 0.22 * t; T.col.push(c, c * 0.86, c * 0.72); if (i && k) { const p2 = base + i * (ks + 1) + k, p1 = p2 - ks - 1; T.idx.push(p1 - 1, p2 - 1, p1, p1, p2 - 1, p2); } }
        p = p.clone().addScaledVector(d, len2 / nseg); d.addScaledVector(dir, bend * (0.4 + t)).addScaledVector(side, tw * Math.sin(t * 5 + a)); d.y -= r0 < 0.02 ? 0.22 : 0.07; d.normalize(); } };
    for (let k = 0; k < 74; k++) { const a = k * 2.4 + (r() - 0.5) * 0.5, big = k < 9, mid = k < 28; root(a, big ? 0.3 + r() * 0.2 : mid ? 0.45 + r() * 0.35 : 0.2 + r() * 0.75, big ? 1.5 + r() * 0.8 : mid ? 0.7 + r() * 0.9 : 0.3 + r() * 0.7, big ? 0.07 + r() * 0.035 : mid ? 0.022 + r() * 0.025 : 0.006 + r() * 0.009, big ? (r() - 0.35) * 0.3 : (r() - 0.6) * 0.7, (r() - 0.5) * (big ? 0.6 : 1.2)); }
    // from the trunk the great roots run out over the old floor and snap at the rim; hair roots hang from it all the way round
    const face = (u) => (u < 0.16 ? 0.66 : u < 0.42 ? lerp(0.62, 0.456, (u - 0.16) / 0.26) : u < 0.72 ? lerp(0.456, 0.347, (u - 0.42) / 0.3) : u < 0.95 ? lerp(0.347, 0.237, (u - 0.72) / 0.23) : u < 1 ? lerp(0.237, 0.07, (u - 0.95) / 0.05) : 0.07 - (u - 1) * 1.1);
    const run = (a0, u0, u1, r0, r1, wig) => { const n = 9, ks = 7, base = T.pos.length / 3, w1 = r() * 6, C = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = lerp(u0, u1, t); return at(a0 + wig * Math.sin(t * 3.4 + w1) * t, u, face(u) + 0.02 + 0.05 * Math.sin(t * 7 + w1)); });
      for (let i = 0; i <= n; i++) { const t = i / n, d = C[Math.min(n, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize(), e2 = new THREE.Vector3().crossVectors(d, dir).normalize(), e3 = new THREE.Vector3().crossVectors(e2, d).normalize(), rr = lerp(r0, r1, Math.pow(t, 0.7)) * (1 + 0.12 * Math.sin(i * 2.3 + w1)); for (let k = 0; k <= ks; k++) { const w = k / ks * 6.28318, nn = e2.clone().multiplyScalar(Math.cos(w)).addScaledVector(e3, Math.sin(w)); T.pos.push(C[i].x + nn.x * rr, Math.max(C[i].y + nn.y * rr, top(C[i].x, C[i].z) - 0.1), C[i].z + nn.z * rr); T.nor.push(nn.x, nn.y, nn.z); T.uv.push(k / ks * 0.8, t * 1.6); const c = 0.66 - 0.2 * t; T.col.push(c, c * 0.88, c * 0.74); if (i && k) { const p2 = base + i * (ks + 1) + k, p1 = p2 - ks - 1; T.idx.push(p1 - 1, p2 - 1, p1, p1, p2 - 1, p2); } } } };
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + (r() - 0.5) * 0.35, big = k % 3 !== 1; run(a, 0.1, 0.95 + r() * 0.42, big ? 0.13 + r() * 0.05 : 0.08, 0.02 + r() * 0.02, 0.5 * (r() - 0.5)); if (big) run(a + (r() < 0.5 ? -1 : 1) * (0.16 + r() * 0.12), 0.45, 1.0 + r() * 0.35, 0.05, 0.012, 0.5 * (r() - 0.5)); }
    for (let k = 0, n = low ? 26 : 60; k < n; k++) { const u = 0.2 + r() * 0.6; run(r() * 6.283, u, u + 0.25 + r() * 0.45, 0.008 + r() * 0.016, 0.003, 1.6 * (r() - 0.5)); }   // a net of finer ones between
    for (let k = 0; k < 64; k++) root(r() * 6.283, 0.86 + r() * 0.14, 0.25 + r() * 0.75, 0.006 + r() * 0.012, (r() - 0.3) * 0.5, (r() - 0.5) * 1.4);
    const rt = new THREE.Mesh(bufGeo(T), wood); wood.side = THREE.DoubleSide; rt.castShadow = rt.receiveShadow = true; scene.add(rt); if (f.gate) for (const m of scene.children.slice(n0)) gateOf(f.gate).group.add(m);
  });
}
function buildForest() {
  scatterForest();
  const tex = firCardTex(), low = P().tex < 1024;
  const needleMat = windify(foliageMat({ map: tex, vcol: true, fold: 0.5, under: 0.62, sheen: 0.22, rough: 0.8, color: FIRLOOK.color, env: FIRLOOK.env, thin: 0.3, spread: 0.52 }), 1);
  const barkMat = windify(wetMat({ tex: TEX.bark, vcol: true, wetDark: 0.72, wetRough: 0.7, wetReflect: 0.05, wetScale: 0.6, normalScale: 1.2 }), 0.4);
  const geos = FIR_KINDS.map((k) => makeFir(k, low ? 0.8 : 1)); FOREST.tris = geos.map((g) => g.attributes.position.count / 3);
  FOREST.hi = geos.map((g, k) => { const im = new THREE.InstancedMesh(g, [barkMat, needleMat], k === 3 ? 24 : P().nearTrees); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; shadowCount(im, im.userData); scene.add(im); return im; });
  layFallen(geos, tex);
  const impTex = bakeImpostors(FIRIMP, geos, (k, unlit) => [unlit(TEX.bark.map, false), unlit(tex, true)]), quad = new THREE.PlaneGeometry(2, 2); FOREST.impTex = impTex;
  FOREST.look = new THREE.InstancedBufferAttribute(new Float32Array(FOREST.list.length), 1); FOREST.look.setUsage(THREE.DynamicDrawUsage); quad.setAttribute('aLook', FOREST.look);
  FOREST.imp = new THREE.InstancedMesh(quad, impostorMat(impTex, FIRIMP), FOREST.list.length); FOREST.imp.frustumCulled = false; FOREST.imp.renderOrder = 1; FOREST.imp.count = 0; scene.add(FOREST.imp);
  FOREST.list.forEach((p, i) => { const f = i % 2 ? 1 : -1; p.look = f * (1 + (p.kind === 0 ? (i >> 1) % 2 : p.kind === 1 ? 2 : p.kind === 2 ? 3 + ((i >> 1) % 2) : 5)); });
  for (const im of [...FOREST.hi, FOREST.imp]) { im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  updateForest(true);
}
function forestSquares() {   // the trees sorted by square; a square's matrices, colours and pictures lie side by side
  const by = new Map(), L = FOREST.list; L.forEach((t, i) => { const k = Math.floor(t.x / 48) * 4096 + Math.floor(t.z / 48); if (!by.has(k)) by.set(k, []); by.get(k).push(i); });
  const M = new Float32Array(L.length * 16), Cl = new Float32Array(L.length * 3), Lk = new Float32Array(L.length), sq = []; let n = 0;
  for (const ids of by.values()) { let x = 0, z = 0, r = 0; for (const i of ids) { x += L[i].x / ids.length; z += L[i].z / ids.length; } for (const i of ids) r = Math.max(r, Math.hypot(L[i].x - x, L[i].z - z)); sq.push({ a: n, n: ids.length, x, z, r, ids }); for (const i of ids) { M.set(FOREST.mats.subarray(i * 16, i * 16 + 16), n * 16); Cl.set(FOREST.cols.subarray(i * 3, i * 3 + 3), n * 3); Lk[n++] = L[i].look; } }
  FOREST.sq = sq; FOREST.sM = M; FOREST.sC = Cl; FOREST.sL = Lk;
}
const GREEN = { next: 0, jobs: [(f) => updateRing(TURF, f, 0.8), (f) => updateUnder(f), (f) => updateFirs(f), (f) => updateDecid(f), (f) => updateRing(TURF2, f, 2)] };
function updateForest(force, dt = 1) {   // phones: one kind of plant per picture, in turn, so that turning round never costs a long frame
  readWedge(); const all = force || dt >= 0.1 || !P().stillShadow; for (let i = 0; i < 5; i++) { const k = (GREEN.next + i) % 5; if (GREEN.jobs[k](force) && !all) { GREEN.next = (k + 1) % 5; return; } }
}
function updateFirs(force) {
  const c = camera.position;
  if (!force && FOREST.wn === WEDGE.n && c.distanceToSquared(FOREST.last) < 36) return false;
  FOREST.last.copy(c); FOREST.wn = WEDGE.n; if (!FOREST.sq) forestSquares();
  const hiD = P().tex >= 1024 ? 120 : 80, farD = P().midDist * 3.6, L = FOREST.list, { sM, sC, sL } = FOREST, I = FOREST.imp, IM = I.instanceMatrix.array, IC = I.instanceColor.array, IL = FOREST.look.array, nh = [0, 0, 0, 0], near = []; let ni = 0, total = 0;
  const one = (k) => { for (let q = 0; q < 16; q++) IM[ni * 16 + q] = sM[k * 16 + q]; IC[ni * 3] = sC[k * 3]; IC[ni * 3 + 1] = sC[k * 3 + 1]; IC[ni * 3 + 2] = sC[k * 3 + 2]; IL[ni++] = sL[k]; };
  for (const s of FOREST.sq) s.d = Math.hypot(s.x - c.x, s.z - c.z); FOREST.sq.sort((p, q) => p.d - q.d);   // the nearest first: a tree in front saves the pixels of those behind it
  for (const s of FOREST.sq) { const dx = s.x - c.x, dz = s.z - c.z, d = s.d; if (d - s.r > farD) continue; const seen = inWedge(dx, dz, s.r + 7);
    if (d - s.r > hiD) { if (!seen) continue; if (d + s.r < farD) { IM.set(sM.subarray(s.a * 16, (s.a + s.n) * 16), ni * 16); IC.set(sC.subarray(s.a * 3, (s.a + s.n) * 3), ni * 3); IL.set(sL.subarray(s.a, s.a + s.n), ni); ni += s.n; continue; } }
    for (let q = 0; q < s.n; q++) { const p = L[s.ids[q]], ex = p.x - c.x, ez = p.z - c.z, d2 = ex * ex + ez * ez; if (d2 < hiD * hiD) near.push([d2, p, s.a + q, ex, ez]); else if (seen && d2 < farD * farD) one(s.a + q); } }
  near.sort((a, b) => a[0] - b[0]); const nf = [0, 0, 0, 0], back = [], hiL = [], put = (H, j, k) => { H.instanceMatrix.array.set(sM.subarray(k * 16, k * 16 + 16), j * 16); H.instanceColor.array.set(sC.subarray(k * 3, k * 3 + 3), j * 3); };
  for (const [, p, k, ex, ez] of near) { const H = FOREST.hi[p.kind], see = inWedge(ex, ez, 7); if (total < P().nearTrees && nh[p.kind] < H.instanceMatrix.count) { total++; nh[p.kind]++; if (see) { put(H, nf[p.kind]++, k); hiL.push(k); } else back.push([p.kind, k]); } else if (see) one(k); }
  const end = nf.slice(); for (const [kind, k] of back) put(FOREST.hi[kind], end[kind]++, k);
  FOREST.far = ni; for (const k of hiL) one(k); FOREST.all = ni;   // the near ones too, for the mirror pass only
  FOREST.hi.forEach((H, k) => { H.count = H.userData.seen = nf[k]; H.userData.all = nh[k]; H.visible = nh[k] > 0; sendOnly(H.instanceMatrix, nh[k]); sendOnly(H.instanceColor, nh[k]); }); I.count = FOREST.far;
  sendOnly(I.instanceMatrix, ni); sendOnly(I.instanceColor, ni); sendOnly(FOREST.look, ni); return true;
}

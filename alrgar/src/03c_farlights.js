
// =====================================================================================
// FAR LAMPS — only the nearest few lamps are real lights. Every other lit lamp in town (street lamps, porches, pumps, headlights) is laid over the finished picture here:
// each one draws a small box round the space it lights, and every pixel inside works out from the depth picture how much of that light reaches it.
// The surface's own colour comes from the picture: at night nearly all light on it is the sky light (hemi), which we know, so lamp light = picture * lamp / sky light.
// A lamp taken over by a real light fades out here by exactly as much as it fades in there, so walking down a street shows no change.
// All of it is at half size; by day nothing is drawn. ?far=0 turns it off
// =====================================================================================
const FARL = { on: QS.get('far') !== '0', max: 640, n: 0, h: 0, ready: false, reach: 760, slot: new Map() };
function farInit() {
  const N = FARL.max, box = new THREE.BoxGeometry(2, 2, 2), inst = (src, names) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', src.attributes.position); g.setIndex(src.index); g.userData = {}; for (const [k, s] of names) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); a.put = (i, x, y, z, w) => { const r = a.array; r[i] = x; r[i + 1] = y; if (s > 2) r[i + 2] = z; if (s > 3) r[i + 3] = w; }; g.setAttribute(k, a); g.userData[k] = a; } g.instanceCount = 0; return g; };
  FARL.rtN = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  FARL.rtL = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const u = FARL.u = { tDepth: { value: null }, tN: { value: FARL.rtN.texture }, uTexel: { value: new THREE.Vector2() }, uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uTan: { value: new THREE.Vector2() }, uSkyE: { value: new THREE.Vector3() }, uFlatE: { value: new THREE.Vector3() }, uCamPos: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uExt: { value: 0.05 }, tEye: { value: null }, uEye: { value: new THREE.Vector4() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uWetK: { value: 0 }, uShot: { value: 0 }, tScene: { value: null } };
  // 1: which way each surface faces, and how far away it is
  FARL.nq = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS_VERT, depthTest: false, depthWrite: false, fragmentShader: `
    uniform sampler2D tDepth, tScene; uniform mat4 uProjInv, uCamWorld; uniform vec2 uTexel; varying vec2 vUv;
    vec3 vpos( vec2 uv ) { vec2 sz = vec2( textureSize( tDepth, 0 ) ); uv = ( floor( uv * sz + 0.25 ) + 0.5 ) / sz;   /* the middle of a half-size pixel lies on the corner of four real ones: always take the same of them, or flat ground gets stripes */ float d = texture2D( tDepth, uv ).x; vec4 p = uProjInv * vec4( uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }
    void main() {
      if ( texture2D( tDepth, vUv ).x >= 1.0 ) { gl_FragColor = vec4( 0.0 ); return; }
      vec3 P = vpos( vUv ), l = P - vpos( vUv - vec2( uTexel.x, 0.0 ) ), r = vpos( vUv + vec2( uTexel.x, 0.0 ) ) - P, b = P - vpos( vUv - vec2( 0.0, uTexel.y ) ), t = vpos( vUv + vec2( 0.0, uTexel.y ) ) - P;
      vec3 c = cross( abs( l.z ) < abs( r.z ) ? l : r, abs( b.z ) < abs( t.z ) ? b : t ); c /= max( length( c ), 1e-9 );
      vec3 n = mat3( uCamWorld ) * c;
      if ( n.y < 0.93 && texture2D( tScene, vUv ).a > 1.02 ) {   /* wet ground, yet it seems to stand up: one layer of asphalt ends on another. Look at the slope over a wider stretch before believing it */
        vec3 w = mat3( uCamWorld ) * ( vpos( vUv + vec2( 0.0, 2.0 * uTexel.y ) ) - vpos( vUv - vec2( 0.0, 2.0 * uTexel.y ) ) ); if ( abs( w.y ) < 0.13 * length( w ) ) n = vec3( 0.0, 1.0, 0.0 ); }
      float hop = max( max( l.z, - r.z ), max( b.z, - t.z ) ); n *= 1.0 - 0.8 * smoothstep( 0.3, 0.7, hop / ( 1.0 - 0.08 * P.z ) ) * smoothstep( 14.0, 8.0, - P.z );   /* the outline of someone close by: the picture there is half street, and multiplying that by his lamp light drew a dotted line round him */
      gl_FragColor = vec4( n, - P.z );
    }` }));
  // 2: the lamps, added up. rgb: how many times the sky light; a: the same for the part that real lights already do
  const lg = FARL.lg = inst(box, [['iC', 3], ['iH', 3], ['iP', 4], ['iD', 4], ['iL', 4], ['iW', 2]]);
  FARL.lm = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec3 iC, iH; attribute vec4 iP, iD, iL; attribute vec2 iW; flat varying vec4 vP, vD, vL; flat varying vec2 vW;
      void main() { vP = iP; vD = iD; vL = iL; vW = iW; gl_Position = projectionMatrix * viewMatrix * vec4( iC + position * iH, 1.0 ); }`,
    fragmentShader: CARSEE_GLSL + `uniform sampler2D tN, tScene; uniform mat4 uCamWorld; uniform vec2 uTexel, uTan; uniform vec3 uSkyE, uFlatE, uCamPos; uniform float uWetK, uNightK, uShot; flat varying vec4 vP, vD, vL; flat varying vec2 vW;
      void main() {
        vec2 uv = gl_FragCoord.xy * uTexel; vec4 q = texture2D( tN, uv ); if ( q.w <= 0.0 ) discard;
        vec3 wp = ( uCamWorld * vec4( vec3( ( uv * 2.0 - 1.0 ) * uTan, - 1.0 ) * q.w, 1.0 ) ).xyz, L = vP.xyz - wp; float d = length( L ); if ( d >= vP.w ) discard; L /= max( d, 1e-4 );
        float cut = d / vP.w; cut *= cut; cut = clamp( 1.0 - cut * cut, 0.0, 1.0 );
        float e = cut * cut / ( pow( d, abs( vW.y ) ) + ${LIGHT_CORE_R2.toFixed(2)} ); if ( vD.w > - 1.5 ) e *= smoothstep( vD.w, vL.w, - dot( L, vD.xyz ) ); if ( vW.y > 2.0005 ) { float rho = - L.y - vD.y, az = dot( L.xz, normalize( vec2( - vD.z, vD.x ) ) ); e *= ${CAR_BEAM('rho', 'az', 'dot( q.xyz, L )')}; } if ( e <= 0.0 ) discard;
        float nl = dot( q.xyz, L ), sheen = 0.0, soak = 1.0;
        if ( uWetK > 0.0 && q.y > 0.93 && nl > 0.0 && vW.y > 0.0 ) {   // the lamp mirrored in a wet road, told as a share of what dark asphalt gives back
          vec3 V = normalize( uCamPos - wp ), Hv = normalize( L + V ); float nh = max( Hv.y, 0.0 ), nv = max( V.y, 0.02 ), al = 0.13, a2 = al * al, dn = nh * nh * ( a2 - 1.0 ) + 1.0;
          sheen = nl * a2 / ( 3.1416 * dn * dn ) * 0.5 / ( nl * sqrt( a2 + ( 1.0 - a2 ) * nv * nv ) + nv * sqrt( a2 + ( 1.0 - a2 ) * nl * nl ) ) * ( 0.04 + 0.96 * pow( 1.0 - max( dot( V, Hv ), 0.0 ), 5.0 ) ) * 42.0 * uWetK * smoothstep( 0.93, 0.99, q.y );
          float shine = clamp( texture2D( tScene, uv ).a - 1.0, 0.0, 1.0 ); sheen *= shine; if ( sheen > 0.0 ) sheen *= carSee( wp, vec3( - V.x, V.y, - V.z ) ); soak = 1.0 - 0.64 * uWetK * smoothstep( 0.0, 0.5, uNightK ) * step( 0.004, shine );   // wet ground tells how much it mirrors in the alpha of the picture; grass and dirt do not
        }
        float rough = smoothstep( 40.0, 160.0, q.w ); e *= mix( max( nl, 0.0 ) * soak, max( nl * 0.75 + 0.2, 0.0 ), rough ) + min( sheen, 6.0 ); e *= mix( 1.0, smoothstep( 3.0, 8.0, q.w ), uShot );   // a face in a scene has real lamps; this way of telling where a surface looks is too coarse for it. Far off, leaves and twigs are smaller than a pixel: their facing averages out
        vec3 k = vL.rgb * e / ( uSkyE * mix( 0.16, 1.0, q.y * 0.5 + 0.5 ) + uFlatE );
        gl_FragColor = vec4( k * ( 1.0 - vW.x ), dot( k, vec3( 0.3, 0.6, 0.1 ) ) * vW.x );
      }` });
  // 2b: the long streak a lamp draws towards you on a wet road. It lies far outside the lamp's own pool of light, so it gets a strip of ground of its own, from the lamp to your feet; none where something stands in front of the lamp
  const sg = FARL.sg = inst(box, [['iP', 4], ['iD', 4], ['iL', 4], ['iG', 4]]); u.uNoise = U.noise; u.uNightK = U.night; u.uCarI = U.carI;
  FARL.sm = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec4 iP, iD, iL, iG; uniform sampler2D tN; uniform vec3 uCamPos, uFwd; flat varying vec4 vP, vD, vL; flat varying float vSee;
      void main() { vP = iP; vD = iD; vL = iL; vec4 c = projectionMatrix * viewMatrix * vec4( iP.xyz, 1.0 ); vec2 q = c.xy / max( c.w, 0.01 ) * 0.5 + 0.5; float see = 0.0, far = dot( iP.xyz - uCamPos, uFwd );
        for ( int k = 0; k < 5; k ++ ) { vec2 o = q + ( k == 0 ? vec2( 0.0 ) : vec2( k < 3 ? - 0.006 : 0.006, k % 2 == 0 ? 0.004 : - 0.012 ) ); float z = textureLod( tN, clamp( o, 0.002, 0.998 ), 0.0 ).w; see += z <= 0.0 || z > far - 1.6 ? 0.2 : 0.0; }
        vSee = c.w > 0.0 && abs( q.x - 0.5 ) < 0.5 && q.y > 0.0 && q.y < 1.0 ? smoothstep( 0.1, 0.7, see ) : iG.w; vec2 f = iP.xz - uCamPos.xz; float len = length( f ); f /= max( len, 0.01 );
        vec2 g = uCamPos.xz + f * len * 0.5 + f * position.x * ( len * 0.5 + 1.0 ) + vec2( - f.y, f.x ) * position.z * iG.z; gl_Position = projectionMatrix * viewMatrix * vec4( g.x, iG.x + position.y * iG.y, g.y, 1.0 ); }`,
    fragmentShader: CARSEE_GLSL + `uniform sampler2D tN, tScene, uNoise; uniform mat4 uCamWorld; uniform vec2 uTexel, uTan; uniform vec3 uSkyE, uFlatE, uCamPos; uniform float uWetK; flat varying vec4 vP, vD, vL; flat varying float vSee;
      void main() {
        if ( vSee <= 0.0 ) discard; vec2 uv = gl_FragCoord.xy * uTexel; vec4 q = texture2D( tN, uv ); if ( q.w <= 0.0 || q.y < 0.8 ) discard;
        vec3 wp = ( uCamWorld * vec4( vec3( ( uv * 2.0 - 1.0 ) * uTan, - 1.0 ) * q.w, 1.0 ) ).xyz, L = vP.xyz - wp; float d = length( L ); L /= max( d, 1e-4 ); if ( L.y <= 0.0 ) discard;
        vec3 V = normalize( uCamPos - wp ), Hv = normalize( L + V ); float nl = L.y, nh = max( Hv.y, 0.0 ), nv = max( V.y, 0.02 ), al = 0.06, a2 = al * al, dn = nh * nh * ( a2 - 1.0 ) + 1.0;
        float s = nl * a2 / ( 3.1416 * dn * dn ) * 0.5 / ( nl * sqrt( a2 + ( 1.0 - a2 ) * nv * nv ) + nv * sqrt( a2 + ( 1.0 - a2 ) * nl * nl ) ) * ( 0.04 + 0.96 * pow( 1.0 - max( dot( V, Hv ), 0.0 ), 5.0 ) ) * 150.0;
        float cone = smoothstep( vD.w, vL.w, - dot( L, vD.xyz ) ); s *= mix( 0.3, 1.0 - 0.6 * vP.w, cone ) / ( d * d + 2.0 ) * uWetK * smoothstep( 0.8, 0.94, q.y ) * vSee;
        vec4 sc = texture2D( tScene, uv ); s *= clamp( sc.a - 1.0, 0.0, 1.0 ); if ( s > 0.0 ) s *= carSee( wp, vec3( - V.x, V.y, - V.z ) ); if ( s <= 0.0 ) discard; vec3 c = sc.rgb / ( uSkyE + uFlatE ); float mx = max( c.r, max( c.g, c.b ) );
        s *= 0.6 + 0.8 * smoothstep( 0.3, 0.7, texture2D( uNoise, wp.xz * 0.37 ).g * 0.5 + texture2D( uNoise, wp.xz * 1.3 ).b * 0.5 ); float mp = max( sc.r, max( sc.g, sc.b ) ); vec3 k = vL.rgb * s * mx / ( 1.0 + 7.0 * mx ) / max( sc.rgb, vec3( 0.1 * mp + 1e-6 ) );   /* the picture is multiplied by this: take its own colour out, so the streak has the lamp's and nothing else */
         gl_FragColor = vec4( k * 60.0 / ( 60.0 + max( k.r, max( k.g, k.b ) ) ), 0.0 );
      }` });
  const mk = (g, m) => { const s = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; s.matrixWorldAutoUpdate = false; s.add(o); return s; };
  FARL.ls = mk(lg, FARL.lm); FARL.ss = mk(sg, FARL.sm);
  // 3: the glow each far lamp makes in the wet air (the nearest few get theirs from FogLightPass)
  const hg = FARL.hg = inst(new THREE.PlaneGeometry(2, 2), [['iP', 4], ['iD', 4], ['iL', 3]]);
  FARL.hm = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec4 iP, iD; attribute vec3 iL; uniform vec3 uRight, uUp; uniform sampler2D tEye; uniform vec4 uEye; varying vec3 vWp; varying vec2 vQ; flat varying vec4 vD; flat varying vec3 vP, vL;
      void main() { vQ = position.xy; vP = iP.xyz; vD = iD; float ev = uEye.y > 0.0 ? exp2( clamp( ( uEye.x - texelFetch( tEye, ivec2( 0 ), 0 ).r ) * uEye.y, uEye.z, uEye.w ) ) : 1.0; vL = iL * ev; vWp = iP.xyz + ( uRight * position.x + uUp * position.y ) * iP.w; gl_Position = projectionMatrix * viewMatrix * vec4( vWp, 1.0 ); }`,
    fragmentShader: `uniform sampler2D tN; uniform vec3 uCamPos, uFwd; uniform vec2 uTexel; uniform float uExt; varying vec3 vWp; varying vec2 vQ; flat varying vec4 vD; flat varying vec3 vP, vL;
      void main() {
        float win = 1.0 - smoothstep( 0.25, 1.0, length( vQ ) ); if ( win <= 0.0 ) discard;
        vec3 rd = normalize( vWp - uCamPos ), L = vP - uCamPos; float z = texture2D( tN, gl_FragCoord.xy * uTexel * 0.5 ).w, T = z > 0.0 ? z / max( dot( rd, uFwd ), 0.05 ) : 900.0;
        float tL = dot( L, rd ), d = sqrt( max( dot( L, L ) - tL * tL, 0.0 ) + 1.6 );
        float scat = ( atan( ( T - tL ) / d ) - atan( - tL / d ) ) / d * exp( - uExt * ( d + tL * 0.35 ) ), cone = 1.0;
        if ( vD.w > - 1.5 ) { cone = 0.0; for ( int k = - 1; k <= 1; k ++ ) { float tt = clamp( tL + float( k ) * d * 0.8, 0.0, T ); vec3 lp = normalize( uCamPos + rd * tt - vP ); cone += smoothstep( vD.w, vD.w + 0.22, dot( lp, vD.xyz ) ); } cone *= 0.3333; }
        vec3 c = vL * scat * cone * win * 1.5; c /= 1.0 + max( c.r, max( c.g, c.b ) ) * 2.4; gl_FragColor = vec4( c, 0.0 );
      }` });
  FARL.hs = mk(hg, FARL.hm); FARL.ready = true;
}
function farStreaks() {   // the lamps whose streak counts most from here
  const cp = camera.position, G = FARL.sg, A = G.userData, M = P().tex < 1024 ? 9 : 18, L = []; G.instanceCount = 0; if (U.wet.value < 0.2 || STATE.indoor) return; const gy = groundHeight(cp.x, cp.z, cp.y), eye = cp.y - gy; if (eye > 30 || !(eye > 0)) return;
  const fw = camera.getWorldDirection(_farV); for (const a of LIGHTS.anchors) { if (a.level < 0.01 || a.inside || a.kind === 'neon' || a.kind === 'head' || a.power < 60) continue; const dx = a.pos.x - cp.x, dz = a.pos.z - cp.z, d2 = dx * dx + dz * dz; if (d2 > 26000 || d2 < 9 || dx * fw.x + dz * fw.z < 0.3 * Math.sqrt(d2)) continue; const s = a.power * anchorLevel(a) * (1 - smooth(110, 158, Math.sqrt(d2))) / (d2 + 300); if (s > 1e-6) L.push([s, a, d2]); }   // a lamp worth nothing would divide 0 by 0 below, and one such number blacks out every streak on its way
  L.sort((p, q) => q[0] - p[0]); const n = Math.min(M, L.length), cut = L.length > M ? L[M][0] : 0; for (let i = 0; i < n; i++) { const [s, a, d2] = L[i], i4 = i * 4, D = a.dir, f = a.power * anchorLevel(a) * clamp((s - cut) / (s * 0.3), 0, 1) * (1 - smooth(110, 158, Math.sqrt(d2))); if (a.foot === undefined) a.foot = drawnHeight(a.pos.x, a.pos.z);
    A.iP.put(i4, a.pos.x, a.pos.y, a.pos.z, a.real || 0); A.iD.put(i4, D ? D.x : 0, D ? D.y : -1, D ? D.z : 0, D ? Math.cos(a.angle) : -0.2); A.iL.put(i4, a.color.r * f, a.color.g * f, a.color.b * f, D ? Math.cos(a.angle * (1 - a.penumbra)) : 0.2); A.iG.put(i4, (gy + a.foot) / 2, Math.abs(gy - a.foot) / 2 + 1.4, 0.7 + eye * 0.75, d2 < 700 ? 1 : 0); }
  G.instanceCount = n; for (const k in A) { const a = A[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}
const _farV = new THREE.Vector3(), _farC = new THREE.Color();
function farGather() {   // which lamps, how bright, and the box each one can reach
  const cp = camera.position, fw = camera.getWorldDirection(_farV), L = FARL.lg.userData, H = FARL.hg.userData, slot = FARL.slot; slot.clear(); let n = 0, h = 0;
  for (const a of LIGHTS.anchors) a.real = 0; for (const l of [...LIGHTS.spots, ...LIGHTS.points]) { const q = l.userData; if (q.a) q.a.real = q.f * q.f * (3 - 2 * q.f); } for (const s of FOGL.slots) slot.set(s.a, s.w * s.w * (3 - 2 * s.w));
  for (const a of LIGHTS.anchors) {
    if (a.level < 0.01 || n >= FARL.max || (a.inside ??= a.kind === 'diner' || a.kind === 'tv' || a.kind === 'lamp' || (a.kind === 'fluor' && a.group === 'blink'))) continue;   // lamps in walk-in rooms are worked out with the room (05v)
    const lv = anchorLevel(a), dx = a.pos.x - cp.x, dy = a.pos.y - cp.y, dz = a.pos.z - cp.z, R = a.distance, ahead = dx * fw.x + dy * fw.y + dz * fw.z; if (ahead < -R || ahead > FARL.reach || (STATE.indoor && a.real < 0.01 && dx * dx + dz * dz < 200)) continue;
    const I = a.power * lv, dn = a.dir ? -a.dir.y : 0, D = a.dir; let cx = a.pos.x, cy = a.pos.y, cz = a.pos.z, hx = R, hy = R, hz = R;
    if (D && dn > 0.6 && a.angle < 1.35) { if (a.gh === undefined) a.gh = Math.max(1, a.pos.y - drawnHeight(a.pos.x, a.pos.z)); const t = Math.min(R, (a.gh + 3.5) / dn), w = Math.min(R, t * Math.tan(a.angle)); cx += D.x * t / 2; cy += D.y * t / 2; cz += D.z * t / 2; hx = w + Math.abs(D.x) * t / 2; hy = dn * t / 2 + 0.4 + w * (1 - dn); hz = w + Math.abs(D.z) * t / 2; }
    else if (D) { const w = R * Math.min(1, Math.sin(Math.min(a.angle, 1.57))); cx += D.x * R / 2; cy += D.y * R / 2; cz += D.z * R / 2; hx = Math.abs(D.x) * R / 2 + w; hy = Math.min(w, 14); hz = Math.abs(D.z) * R / 2 + w; }
    if (I > 0.001) { const i3 = n * 3, i4 = n * 4; L.iC.put(i3, cx, cy, cz); L.iH.put(i3, hx, hy, hz); L.iP.put(i4, a.pos.x, a.pos.y, a.pos.z, R);
      if (D) L.iD.put(i4, D.x, D.y, D.z, Math.cos(a.angle)); else L.iD.put(i4, 0, -1, 0, -2); L.iL.put(i4, a.color.r * I, a.color.g * I, a.color.b * I, D ? Math.cos(a.angle * (1 - a.penumbra)) : 0); L.iW.put(n * 2, a.real, a.kind === 'head' ? CAR_DECAY : a.dull ? -2 : 2); n++; }
    const g = a.glow * lv * VOL.density * (a.kind === 'neon' ? 0.55 : 1) * (1 - (slot.get(a) || 0)); if (g > 1e-4 && ahead > 6 && fogLightPass.u.uStrength.value > 0) { const p = a.gpos || a.pos, i4 = h * 4; H.iP.put(i4, p.x, p.y, p.z, a.dir ? 9 : 5); if (D) H.iD.put(i4, D.x, D.y, D.z, Math.cos(Math.min(a.angle * 1.15, 1.5))); else H.iD.put(i4, 0, -1, 0, -2); H.iL.put(h * 3, a.color.r * g, a.color.g * g, a.color.b * g); h++; }
  }
  for (const [g, c] of [[FARL.lg, n], [FARL.hg, h]]) { g.instanceCount = c; for (const k in g.userData) { const a = g.userData[k]; a.clearUpdateRanges(); a.addUpdateRange(0, c * a.itemSize); a.needsUpdate = true; } } FARL.n = n; FARL.h = h;
}
function farLights(r, w, h) {   // called by FogLightPass before the final blend; true when there is something to add
  if (!FARL.on || !FOGL) return false; if (!LIGHTS.anchors.some((a) => a.level > 0.01 && a.group === 'street')) { FARL.n = FARL.h = 0; return false; } if (!FARL.ready) farInit();
  const u = FARL.u, W = Math.max(8, w >> 1), H = Math.max(8, h >> 1); if (FARL.rtL.width !== W || FARL.rtL.height !== H) { FARL.rtN.setSize(W, H); FARL.rtL.setSize(W, H); } farGather(); if (!FARL.n) return false;
  const e = camera.projectionMatrix.elements, hm = camera.matrixWorld.elements; u.tDepth.value = sceneRT.depthTexture; u.tScene.value = sceneRT.texture; u.uTexel.value.set(1 / W, 1 / H); u.uProjInv.value.copy(camera.projectionMatrixInverse); u.uCamWorld.value.copy(camera.matrixWorld); u.uTan.value.set(1 / e[0], 1 / e[5]); u.uCamPos.value.copy(camera.position); camera.getWorldDirection(u.uFwd.value); u.uRight.value.set(hm[0], hm[1], hm[2]); u.uUp.value.set(hm[4], hm[5], hm[6]);
  u.uShot.value = STORY.shot ? 1 : 0; u.uWetK.value = smooth(0.15, 0.8, U.wet.value); u.uSkyE.value.set(hemi.color.r, hemi.color.g, hemi.color.b).multiplyScalar(hemi.intensity); const ei = scene.environmentIntensity, si = sun.intensity * 0.5; u.uFlatE.value.set(0.12 * ei + sun.color.r * si, 0.17 * ei + sun.color.g * si, 0.2 * ei + sun.color.b * si);
  const ac = r.autoClear, cc = r.getClearColor(_farC), ca = r.getClearAlpha(); r.autoClear = false; r.setRenderTarget(FARL.rtN); FARL.nq.render(r); r.setRenderTarget(FARL.rtL); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(FARL.ls, camera); farStreaks(); if (FARL.sg.instanceCount) r.render(FARL.ss, camera); r.setClearColor(cc, ca); r.autoClear = ac; return true;
}
function farHalos(r, target) { if (!FARL.h) return; const u = FARL.u; u.tEye.value = fogLightPass.u.tEye.value; u.uEye.value.copy(fogLightPass.u.uEye.value); u.uExt.value = fogLightPass.u.uExt.value; const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(target); r.render(FARL.hs, camera); r.autoClear = ac; }

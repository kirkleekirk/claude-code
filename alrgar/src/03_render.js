
// =====================================================================================
// RENDER — renderer, height fog, wet surfaces, sky, environment, light pool, post stack
// =====================================================================================
const canvasEl = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: TEST_MODE });
{ const gl = renderer.getContext(), f = gl.blendFuncSeparate.bind(gl); gl.blendFuncSeparate = (a, b, c, d) => (a === gl.SRC_ALPHA && b === gl.ONE ? f(a, b, gl.ZERO, gl.ONE) : f(a, b, c, d)); }   // added light (rain, glows) must leave the alpha of the picture alone: wet ground writes there how much it mirrors
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
if (!TEST_MODE) renderer.debug.checkShaderErrors = false;   // asking for the compiler's messages makes the page wait for it
MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
// The scene itself never moves, so whatever stands in it stands where its own matrix says. Only what can be seen and has moved is worked out again; three.js would do all of the 1,900 for every picture.
scene.updateMatrixWorld = function (force = false) {
  const C = this.children, plain = THREE.Object3D.prototype.updateMatrixWorld;
  for (let i = 0; i < C.length; i++) {
    const c = C[i]; if (!c.visible && !force && c.placed) continue; c.placed = true; if (c.updateMatrixWorld !== plain) { c.updateMatrixWorld(true); continue; }
    if (c.matrixAutoUpdate) c.updateMatrix(); const a = c.matrix.elements, b = c.matrixWorld.elements; let moved = force; for (let k = 0; k < 16; k++) if (a[k] !== b[k]) { b[k] = a[k]; moved = true; } c.matrixWorldNeedsUpdate = false;
    const D = c.children; for (let k = 0; k < D.length; k++) D[k].updateMatrixWorld(moved);
  }
};
scene.fog = new THREE.FogExp2(0x9aa3a2, 0.0005);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 16000);
camera.layers.enable(1); camera.layers.enable(2); camera.layers.enable(3);
scene.add(camera);
const LAYER_RAIN = 1, LAYER_GROUND = 2, LAYER_FINE = 3;   // not in the mirror of the wet road: rain, the ground itself, small things

// ---------- global shared uniforms ----------
const U = {
  carI: { value: new THREE.Matrix4().makeTranslation(0, -900, 0) }, time: { value: 0 }, wet: { value: 0.85 }, rain: { value: 0.5 }, pudTh: { value: 0.52 }, noise: { value: null },
  reflTex: { value: null }, reflMat: { value: new THREE.Matrix4() }, reflOn: { value: 0 }, reflY: { value: 0.0 },
  wind: { value: new THREE.Vector2(1.4, 0.5) }, night: { value: 0 }, windows: { value: 0 },
};
// Height-fog uniforms injected into every built-in material (plain objects are shared, not cloned)
const FOGU = {
  uHFog: { value: { x: 0.02, y: 0.035, z: 0.0, w: 2.0 } },      // density at base, falloff, base height, start distance
  uHFog2: { value: { x: 0.6, y: 0.0, z: 80.0, w: 0.0 } },       // noise amount, time, cloud base height, cloud amount
  uFogNoise: { value: null },
};
for (const k of Object.keys(THREE.ShaderLib)) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) Object.assign(u, FOGU); }

THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogWorldPos;
#endif`;
THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vec4 fogWP = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    fogWP = instanceMatrix * fogWP;
  #endif
  vFogWorldPos = ( modelMatrix * fogWP ).xyz;
#endif`;
const FOG_FUNC = `
  uniform vec4 uHFog; uniform vec4 uHFog2; uniform sampler2D uFogNoise;
  float alrgarFog( vec3 wp ) {
    vec3 ray = wp - cameraPosition;
    float dist = length( ray );
    float d = max( dist - uHFog.w, 0.0 );
    float t = uHFog.y * ray.y;
    float hInt = abs( t ) > 1e-4 ? ( 1.0 - exp( - t ) ) / t : 1.0;
    float camH = exp( - uHFog.y * ( cameraPosition.y - uHFog.z ) );
    float od = uHFog.x * camH * hInt * d + fogDensity * d;
    vec3 sp = cameraPosition + ray * min( 0.5, 70.0 / max( dist, 1.0 ) );
    float n = texture2D( uFogNoise, sp.xz * 0.0035 + vec2( uHFog2.y * 0.0021, uHFog2.y * 0.0013 ) ).r;
    float n2 = texture2D( uFogNoise, sp.xz * 0.011 - vec2( uHFog2.y * 0.004, 0.0 ) ).g;
    od *= mix( 1.0, 0.45 + ( n * 0.7 + n2 * 0.3 ) * 1.1, uHFog2.x );
    // the cloud base: hilltops disappear into it, torn by the noise, while the slopes below stay dark and clear
    float w1 = texture2D( uFogNoise, wp.xz * 0.0011 + vec2( wp.y * 0.0021 + uHFog2.y * 0.0007, 0.0 ) ).r, w2 = texture2D( uFogNoise, wp.xz * 0.0026 + vec2( uHFog2.y * 0.0018, wp.y * 0.0017 ) ).g;
    od += smoothstep( uHFog2.z, uHFog2.z + 170.0, wp.y + 16.0 + ( w1 * 0.72 + w2 * 0.28 - 0.5 ) * 150.0 ) * smoothstep( 110.0, 520.0, dist ) * uHFog2.w * 3.4;
    return 1.0 - exp( - od );
  }`;
THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogWorldPos;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
    float fogDensity = 0.0;
  #endif
  ${FOG_FUNC}
#endif`;
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float fogFactor = alrgarFog( vFogWorldPos );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;

// Light falloff. A lamp or a neon tube is an extended source, so its light must not shoot to infinity right beside it the way a mathematical point does
// (that burned the bed lamp, the pink walls beside neon and the bulb discs). 1/(d^2 + r^2) is plain inverse-square beyond a few metres and caps the near field.
const LIGHT_CORE_R2 = 1.1;
{ const from = 'float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );';
  if (THREE.ShaderChunk.lights_pars_begin.includes(from)) THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(from, `float distanceFalloff = 1.0 / ( pow( lightDistance, decayExponent ) + ${LIGHT_CORE_R2.toFixed(2)} );`);
  else console.warn('light falloff patch skipped: three.js changed its light chunk'); }

// A wet road at a grazing angle turns a headlight into an almost infinite highlight. Real film rolls off; so does this: the glare keeps its hue and tops out.
{ const k = 'lights_fragment_end';
  THREE.ShaderChunk[k] += `
  { float gl = max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) ); reflectedLight.directSpecular /= 1.0 + gl * 0.3; }`; }

// A lamp that does not reach this spot (switched off, out of its cone, too far) is passed over: by day that is all of them, and each one costs a phone a full reflection sum per pixel
{ const k = 'lights_fragment_begin', re = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', c = THREE.ShaderChunk[k], at = c.indexOf('NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )');
  if (at > 0 && c.slice(0, at).includes(re)) THREE.ShaderChunk[k] = c.slice(0, at).replaceAll(re, 'if ( directLight.visible ) ' + re) + c.slice(at); else console.warn('dark lamp patch skipped: three.js changed its light chunk'); }

// A car has two headlamps, not one in the middle of its bumper: a spot light marked with CAR_DECAY is split into a left and a right lamp of half the strength, so a wet road shows two streaks.
const CAR_DECAY = 2.001, CAR_LAMP_X = 0.66;
// And it is a dipped beam, not a torch: the brightest band lies just under the horizon, so the road is lit evenly from the bumper out to forty metres; above that line only a little spills up the trees. rho: how far above the middle of the beam, az: how far to the side, nl: how squarely the light falls on the surface
const CAR_BEAM = (rho, az, nl) => `mix( mix( 0.65, 0.65 + 3.0 * exp( - 18.0 * ${az} * ${az} ), smoothstep( 0.0, 0.075, ${rho} ) ), 0.2, smoothstep( 0.084, 0.115, ${rho} ) ) * inversesqrt( clamp( ${nl}, 0.02, 1.0 ) )`;   /* the last part gives flat ground a larger share than a white mailbox, or the box burns out before the road shows */
{ const k = 'lights_fragment_begin', src = THREE.ShaderChunk[k], at = src.indexOf('SpotLight spotLight;'), info = 'getSpotLightInfo( spotLight, geometryPosition, directLight );', re = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  let q = src.slice(at); const ok = at > 0 && q.includes(info) && q.includes(re);
  if (ok) {
    q = q.replace('SpotLight spotLight;', 'SpotLight spotLight; bool carLamps; vec3 lampSide;')
      .replace(info, `carLamps = spotLight.decay > 2.0005; lampSide = carLamps ? normalize( cross( spotLight.direction, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) * ${CAR_LAMP_X.toFixed(2)} : vec3( 0.0 ); spotLight.position += lampSide;
		${info}
		if ( carLamps ) { float rho = dot( spotLight.direction - directLight.direction, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ); float az = dot( directLight.direction, lampSide ) * ${(1 / CAR_LAMP_X).toFixed(3)}; directLight.color *= 0.5 * ${CAR_BEAM('rho', 'az', 'dot( geometryNormal, directLight.direction )')}; }`)
      .replace(re, `${re}
		if ( carLamps ) { spotLight.position -= 2.0 * lampSide; ${info} float rho = dot( spotLight.direction - directLight.direction, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ); float az = dot( directLight.direction, lampSide ) * ${(1 / CAR_LAMP_X).toFixed(3)}; directLight.color *= 0.5 * ${CAR_BEAM('rho', 'az', 'dot( geometryNormal, directLight.direction )')}; ${re} }`);
    THREE.ShaderChunk[k] = src.slice(0, at) + q;
  } else console.warn('car lamp patch skipped: three.js changed its light chunk'); }

// ---------- wet surface material ----------
const RIPPLE_GLSL = `
  vec2 hash22( vec2 p ) { p = vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ); return fract( sin( p ) * 43758.5453 ); }
  vec2 rainRipples( vec2 p, float t ) {
    vec2 g = vec2( 0.0 );
    for ( int layer = 0; layer < RIPPLE_LAYERS; layer ++ ) {
      vec2 q = p * ( layer == 0 ? 2.3 : 3.7 ) + float( layer ) * 7.31;
      vec2 cell = floor( q );
      for ( int j = - 1; j <= 1; j ++ ) for ( int i = - 1; i <= 1; i ++ ) {
        vec2 c = cell + vec2( float( i ), float( j ) );
        vec2 h = hash22( c );
        float tt = fract( t * 1.1 + h.x * 7.0 + float( layer ) * 0.37 );
        vec2 dd = q - ( c + 0.15 + 0.7 * h );
        float r = length( dd );
        float x = r - tt * 0.95;
        float amp = ( 1.0 - tt ) * ( 1.0 - tt );
        float w = sin( x * 34.0 ) * exp( - x * x * 110.0 ) * amp;
        g += ( r > 1e-4 ? dd / r : vec2( 0.0 ) ) * w;
      }
    }
    return g * 0.4;
  }`;
const MARKINGS_GLSL = `
  {
    float lat = vRoadUV.x, along = vRoadUV.y, open = vRoadUV.z;   // open: 0 inside another road, 1 clear of it
    float wear = smoothstep( 0.18, 0.62, texture2D( uNoise, vec2( lat * 0.9, along * 0.045 ) ).b * 0.7 + texture2D( uNoise, vWP.xz * 0.23 ).g * 0.6 );
    vec3 pc = vec3( 0.0 );
    if ( uRoadP.y > 1.5 ) {
      float l1 = ( 1.0 - smoothstep( 0.0, 0.015, abs( lat ) - 0.06 ) ) * step( 0.55, fract( along / 9.0 ) );
      if ( l1 > paintMask ) pc = vec3( 0.42, 0.3, 0.07 );
      paintMask = max( paintMask, l1 );
    } else if ( uRoadP.y > 0.5 ) {
      float dd = abs( lat );
      float l1 = 1.0 - smoothstep( 0.0, 0.015, abs( dd - 0.11 ) - 0.05 );
      if ( l1 > paintMask ) pc = vec3( 0.42, 0.3, 0.07 );
      paintMask = max( paintMask, l1 );
    }
    if ( uRoadP.z > 0.5 ) {
      float e = abs( abs( lat ) - ( uRoadP.x - 0.3 ) );
      float l2 = 1.0 - smoothstep( 0.0, 0.015, e - 0.06 );
      if ( l2 > paintMask ) pc = vec3( 0.62, 0.62, 0.6 );
      paintMask = max( paintMask, l2 );
    }
    #ifdef ROAD_WEAR
    { // cracks, tar repairs and stains, laid out along the road; low noise thins them so the 12 m tile never reads as one
      vec3 wr = texture2D( uWear, vec2( lat, along ) / 12.0 + 0.13 ).xyz; float thin = smoothstep( 0.3, 0.62, texture2D( uNoise, vWP.xz * 0.013 + 0.31 ).b * 0.6 + texture2D( uNoise, vWP.xz * 0.004 ).g * 0.5 ), age = ( uRoadP.w > 1.5 ? 1.0 : 0.8 ) * thin;
      tarMask = wr.y * age; float crack = wr.x * age * ( 1.0 - 0.6 * wr.y ); crackF = max( crack, 0.8 * tarMask );
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.56, 0.56, 0.58 ), tarMask * 0.85 ); diffuseColor.rgb *= 1.0 - 0.68 * crack; diffuseColor.rgb *= 1.0 - 0.3 * wr.z * ( 0.4 + 0.6 * thin );
    }
    #endif
    if ( uRoadP.w > 1.5 ) { // old country-town asphalt: crumbling edges, patches, cracks sealed with tar
      float en = texture2D( uNoise, vec2( along * 0.11, lat * 0.3 ) ).b * 0.7 + texture2D( uNoise, vWP.xz * 0.31 ).g * 0.5;
      float crumble = open * smoothstep( uRoadP.x - 0.65 - en * 0.5, uRoadP.x - 0.05, abs( lat ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.19, 0.17 ), crumble * 0.75 );
      #ifndef ROAD_WEAR
      float patchN = texture2D( uNoise, vWP.xz * 0.045 + 3.1 ).a;
      diffuseColor.rgb *= mix( 1.0, 0.72, smoothstep( 0.55, 0.57, patchN ) );
      float tar = smoothstep( 0.012, 0.0, abs( texture2D( uNoise, vWP.xz * 0.09 ).g - 0.5 ) ) * 0.8;
      diffuseColor.rgb *= 1.0 - tar * 0.55;
      #endif
      puddle = max( puddle, crumble * ( 0.25 + 0.65 * uRain ) * smoothstep( 0.15, 0.6, uWet ) * smoothstep( 0.52, 0.74, en ) );
    } else if ( uRoadP.w > 0.5 ) { // parking lane edge (Main Street): thin white line between travel and parking lanes
      float e = abs( abs( lat ) - ( uRoadP.x - 2.5 ) );
      float l3 = ( 1.0 - smoothstep( 0.0, 0.015, e - 0.05 ) ) * step( 0.5, fract( along / 6.0 ) );
      if ( l3 > paintMask ) pc = vec3( 0.6, 0.6, 0.58 );
      paintMask = max( paintMask, l3 * 0.8 );
    }
    paintMask *= wear * smoothstep( 0.12, 0.42, open );
    diffuseColor.rgb = mix( diffuseColor.rgb, pc, paintMask * 0.85 );
    float edge = open * smoothstep( uRoadP.x - 1.1, uRoadP.x - 0.1, abs( lat ) );
    diffuseColor.rgb *= mix( 1.0, 0.72, edge );
    { float gn = texture2D( uNoise, vWP.xz * 0.06 ).r * 0.5 + texture2D( uNoise, vWP.xz * 0.27 ).g * 0.35 + texture2D( uNoise, vWP.xz * 0.9 ).b * 0.25; float gut = open * smoothstep( uRoadP.x - 0.75, uRoadP.x - 0.2, abs( lat ) );
      puddle = max( puddle, gut * smoothstep( 0.62 - 0.12 * uRain, 0.72 - 0.1 * uRain, gn ) * smoothstep( 0.15, 0.6, uWet ) * ( 0.12 + 0.8 * uRain ) ); }
    puddle *= mix( 0.22 + 0.3 * uRain, 1.0, open * smoothstep( uRoadP.x * 0.4, uRoadP.x * 0.85, abs( lat ) ) );   // where roads overlap both must agree, or a puddle is cut in a straight line
    float lane = abs( abs( lat ) - max( uRoadP.x - 4.0, 1.6 ) );
    float tracks = ( 1.0 - smoothstep( 0.18, 0.45, abs( lane - 0.75 ) ) ) * ( 1.0 - paintMask );
    diffuseColor.rgb *= mix( 1.0, 0.9, tracks * 0.6 );
  }`;
// Ground: lawn, forest floor, gravel, beach and rock photographs, blended by the vertex mix (x duff, y gravel, z sand, w rock).
// Two turned copies of each tile are swapped by noise so no repeat shows; explicit gradients keep the borders clean; bright detail pokes through first.
const glv = (n) => { const g = scanGain(n); return `vec3( ${g.map((v) => v.toFixed(3)).join(', ')} )`; };
const SPLAT_GLSL = `
  vec2 gp = vWP.xz; float nB = texture2D( uNoise, gp * 0.037 ).g, nS = texture2D( uNoise, gp * 0.41 ).b, nT = texture2D( uNoise, gp * 0.0075 + 0.4 ).r;
  mat2 gR = mat2( 1.0 ); if ( nB + ( nS - 0.5 ) * 0.3 > 0.5 ) gR = mat2( 0.7986, 0.6018, - 0.6018, 0.7986 );
  vec2 gU = gR * gp * 0.4 + ( gR[ 0 ].x < 0.9 ? 0.37 : 0.0 ), gx = gR * dFdx( gp ) * 0.4, gy = gR * dFdy( gp ) * 0.4;
  vec4 gm = clamp( vMix + ( ( nB - 0.5 ) * 1.5 + ( nS - 0.5 ) * 0.7 ) * vMix * ( 1.0 - vMix ) * 3.0, 0.0, 1.0 );
  vec3 gc = textureGrad( map, gU, gx, gy ).rgb, gf = gc * ${glv('grass')}, pkS = textureGrad( normalMap, gU, gx, gy ).xyz;
  #define G_LAYER( W, T, TN, SC, K, GN ) if ( W > 0.02 ) { vec3 lc = textureGrad( T, gU * SC, gx * SC, gy * SC ).rgb, ln = textureGrad( TN, gU * SC, gx * SC, gy * SC ).xyz; float lw = smoothstep( 0.32, 0.68, W + ( dot( lc, vec3( 0.333 ) ) - dot( gc, vec3( 0.333 ) ) ) * K * ( 1.0 - abs( W * 2.0 - 1.0 ) ) ); gc = mix( gc, lc, lw ); gf = mix( gf, lc * GN, lw ); pkS = mix( pkS, ln, lw ); }
  G_LAYER( gm.x, tDuff, tDuffN, 0.93, 2.2, ${glv('duff')} )
  G_LAYER( gm.y, tGrav, tGravN, 1.0, 2.0, ${glv('gravel')} )
  G_LAYER( gm.z, tSand, tSandN, 0.8, 1.0, ( ${glv('sand')} * vec3( 0.72, 0.73, 0.75 ) ) )
  if ( gm.w > 0.02 ) { // cliffs and cut banks: projected from the side so the rock is never stretched
    vec3 rn = abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ) ); vec2 rU = ( rn.x > rn.z ? vWP.zy : vWP.xy ) * 0.42, rx = dFdx( rn.x > rn.z ? vWP.zy : vWP.xy ) * 0.42, ry = dFdy( rn.x > rn.z ? vWP.zy : vWP.xy ) * 0.42; if ( rn.y > 0.8 ) { rU = gU; rx = gx; ry = gy; }
    vec3 lc = textureGrad( tRock, rU, rx, ry ).rgb, ln = textureGrad( tRockN, rU, rx, ry ).xyz; float lw = smoothstep( 0.3, 0.7, gm.w ); gf = mix( gf, lc * ${glv('rock')}, lw ); pkS = mix( pkS, ln, lw );
  }
  { // a lawn nobody has fed in years: clover and moss in dark patches, straw where it is thin, each tuft its own shade
    float gG = ( 1.0 - gm.x ) * ( 1.0 - gm.y ) * ( 1.0 - gm.z ) * ( 1.0 - gm.w ), n1 = texture2D( uNoise, gp * 1.31 + 0.2 ).g, n2 = texture2D( uNoise, gp * 0.143 + 0.63 ).b, n3 = texture2D( uNoise, gp * 0.061 + 0.17 ).g;
    vec3 gk = mix( vec3( 0.7, 0.76, 0.72 ), vec3( 1.28, 1.22, 1.16 ), smoothstep( 0.25, 0.75, n1 * 0.65 + nS * 0.35 ) ); gk *= mix( vec3( 1.0 ), vec3( 0.66, 0.9, 0.7 ), smoothstep( 0.56, 0.66, n2 + ( nS - 0.5 ) * 0.25 ) ); gk *= mix( vec3( 1.0 ), vec3( 1.2, 1.09, 0.9 ), smoothstep( 0.56, 0.72, n3 + ( n1 - 0.5 ) * 0.2 ) );
    gf *= mix( vec3( 1.0 ), gk, gG );
    /* the forest floor: cushions of moss with frayed edges, wet black humus in the hollows, needles bleached pale where it stays dry */
    float dG = gm.x * ( 1.0 - gm.y ) * ( 1.0 - gm.z ) * ( 1.0 - gm.w ), n4 = texture2D( uNoise, gp * 0.27 + 0.81 ).r, ms = smoothstep( 0.575, 0.64, n2 * 0.6 + n4 * 0.4 + ( n1 - 0.5 ) * 0.30 + ( nS - 0.5 ) * 0.22 ), hu = smoothstep( 0.46, 0.30, n3 * 0.55 + n4 * 0.45 + ( nS - 0.5 ) * 0.3 ), dr = smoothstep( 0.56, 0.74, n4 + ( n1 - 0.5 ) * 0.5 );
    float dl = dot( gf, vec3( 0.3, 0.6, 0.1 ) ); vec3 df = gf * pow( clamp( dl / 0.09, 0.25, 3.0 ), 0.75 ) * vec3( 0.97, 1.0, 1.02 ) * mix( 1.0, 0.5, hu ) * mix( vec3( 1.0 ), vec3( 1.30, 1.16, 0.98 ), dr * ( 1.0 - hu ) ); df = mix( df, vec3( 0.74, 0.98, 0.30 ) * ( dl * 0.45 + 0.05 * ( 0.4 + n1 ) ) * ( 0.55 + 0.9 * nS ), ms * 0.88 );
    gf = mix( gf, df, dG ); }
  pkS.xy = ( ( pkS.xy * 2.0 - 1.0 ) * gR ) * 0.5 + 0.5;
  gf *= 0.72 + 0.56 * nT;
  diffuseColor.rgb *= gf;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.03, 0.046, 0.031 ) * ( 0.6 + 0.8 * nS ), smoothstep( 0.8, 1.0, length( vViewPosition ) / TREES_END ) * smoothstep( 0.12, 0.36, gm.x + gm.w ) * ( 1.0 - gm.z ) );   // where the trees are too far to be drawn, their crowns are painted on the hill`;
// ---------- neon and lit windows on wet ground ----------
// Every glowing rectangle that matters (a sign, a shop window) is known here. Wet ground mirrors the view ray into the few that count most and drags them out into long streaks,
// the way rough wet asphalt does. No second picture of the world is needed, so phones get it too; in puddles the real mirror takes over where there is one.
const WETGLOW = { list: [], on: [], skip: false, MAX: 7, u: { uGlN: { value: 0 }, uGlP: { value: [] }, uGlD: { value: [] }, uGlC: { value: [] }, uGlT: { value: [] }, uGlTex: { value: null } } };
for (let i = 0; i < WETGLOW.MAX; i++) { WETGLOW.u.uGlP.value.push(new THREE.Vector4()); WETGLOW.u.uGlD.value.push(new THREE.Vector4(1, 0, 1, 0)); WETGLOW.u.uGlC.value.push(new THREE.Vector3()); WETGLOW.u.uGlT.value.push(new THREE.Vector4()); }
// w, h, color: the rectangle and its average light; level: how far it is on; o.uv, o.i: its picture on the neon sheet and the strength of its tubes; o.panes: a window, and how many panes across
function addGlint(F, x, y, z, w, h, color, level, o = {}) { if (!WETGLOW.skip) WETGLOW.list.push({ c: F.P(x, y, z), n: F.D(0, 0, 1), r: F.D(1, 0, 0), w: w / 2, h: h / 2, color, lum: color.r * 0.3 + color.g * 0.6 + color.b * 0.1 + 0.1, level, uv: o.uv || [-1, o.panes || 1, -2, 0], i: o.i || 0, pri: o.pri || 1, s: 0, k: 0 }); }
function updateGlints() {
  const L = WETGLOW.on, u = WETGLOW.u, N = P().tex < 1024 ? 5 : WETGLOW.MAX, p = camera.position, e = camera.matrixWorld.elements, fl = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl; L.length = 0;
  if (U.wet.value > 0.05 && U.night.value > 0.03) for (const g of WETGLOW.list) {
    const dx = g.c.x - p.x, dz = g.c.z - p.z, d = Math.hypot(dx, dz), front = -(dx * g.n.x + dz * g.n.z); if (d > 95 || front < 0.2) continue; const l = g.level(); if (l < 0.02) continue;
    g.k = l * smooth(95, 60, d) * smooth(0.2, 1.6, front) * Math.max(smooth(-0.3, 0.3, (dx * fx + dz * fz) / (d || 1)), smooth(7, 4, d)); g.s = g.k * g.lum * Math.sqrt(g.w * g.h) * g.pri / (d + 5); if (g.s > 0) L.push(g);
  }
  const dim = lerp(0.25, 1, smooth(0.03, 0.45, U.night.value));   // by day the sky in the same water outshines a lit window
  L.sort((a, b) => b.s - a.s); const cut = L.length > N ? L[N].s : 0, n = Math.min(N, L.length); u.uGlN.value = n;
  for (let i = 0; i < n; i++) { const g = L[i], k = g.k * dim * clamp((g.s - cut) / (g.s * 0.35), 0, 1); u.uGlP.value[i].set(g.c.x, g.c.y, g.c.z, g.w); u.uGlD.value[i].set(g.r.x, g.r.z, g.h, g.i * k); u.uGlT.value[i].set(...g.uv); u.uGlC.value[i].set(g.color.r * k, g.color.g * k, g.color.b * k); }   // the weakest fades out before another takes its place
}
// The Deacon stands between the wet road and whatever would shine in it: from p, looking along d, how much gets past its body and its cabin (0 to 1)
const CARSEE_GLSL = `
  uniform mat4 uCarI;
  float carSlab( vec3 o, vec3 m, vec3 c, vec3 h ) { vec3 n = m * ( o - c ), k = abs( m ) * h, a = - n - k, b = k - n; float t = max( max( max( a.x, a.y ), a.z ), 0.0 ); return smoothstep( - 0.05, 0.3 + 0.32 * t, min( min( b.x, b.y ), b.z ) - t ); }
  float carSee( vec3 p, vec3 d ) { vec3 o = ( uCarI * vec4( p, 1.0 ) ).xyz; if ( dot( o.xz, o.xz ) > 200.0 || abs( o.y ) > 3.0 ) return 1.0;
    vec3 r = mat3( uCarI ) * d; r += ( 1.0 - step( 1e-4, abs( r ) ) ) * 1e-4; vec3 m = 1.0 / r; return ( 1.0 - carSlab( o, m, vec3( 0.0, 0.63, 0.0 ), vec3( 0.96, 0.33, 2.6 ) ) ) * ( 1.0 - carSlab( o, m, vec3( 0.0, 1.12, - 0.6 ), vec3( 0.7, 0.2, 1.1 ) ) ); }`;
const WETGLOW_GLSL = CARSEE_GLSL + `
  uniform int uGlN; uniform vec4 uGlP[ ${WETGLOW.MAX} ]; uniform vec4 uGlD[ ${WETGLOW.MAX} ]; uniform vec3 uGlC[ ${WETGLOW.MAX} ]; uniform vec4 uGlT[ ${WETGLOW.MAX} ]; uniform sampler2D uGlTex;
  vec3 wetGlints( vec3 p, vec3 R, float nv, float sp ) {
    vec3 s = vec3( 0.0 ); float see = carSee( p, R );
    for ( int i = 0; i < ${WETGLOW.MAX}; i ++ ) {
      if ( i >= uGlN ) break; vec4 a = uGlP[ i ], b = uGlD[ i ]; vec3 n = vec3( - b.y, 0.0, b.x ); float dn = dot( R, n ), dp = dot( a.xyz - p, n ); if ( dp > - 0.05 || dn > - 0.02 ) continue;
      float t = dp / dn; vec3 h = p + R * t - a.xyz; float wv = 0.04 + t * sp, wu = 0.04 + t * sp * ( 0.26 + nv );   // a tilted facet moves the picture far up and down but little sideways
      vec3 c = uGlC[ i ]; float sharp = clamp( 1.7 - 2.6 * wv / b.z, 0.0, 1.0 );
      if ( sharp > 0.0 ) {   // smooth water shows the thing itself: the letters of the sign, the bars and the bright ceiling of a window
        vec4 q = uGlT[ i ]; vec2 m = clamp( vec2( dot( h.xz, b.xy ) / a.w, h.y / b.z ) * 0.5 + 0.5, 0.0, 1.0 );
        if ( q.z > q.x ) { vec3 tx = textureLod( uGlTex, mix( q.xy, q.zw, m ), clamp( log2( 60.0 * wv / b.z + 1.0 ) - 1.0, 0.0, 4.0 ) ).rgb; c = mix( c, tx * tx * b.w, sharp ); }
        else { float f = abs( fract( m.x * q.y ) - 0.5 ) * 2.0, nz = textureLod( uNoise, vec2( m.x * a.w * 0.11 + a.x * 0.07, m.y * 0.16 + a.z * 0.07 ), 0.0 ).g; c *= mix( 1.0, ( 1.0 - 0.85 * smoothstep( 0.88, 0.95, f ) ) * ( 0.3 + 1.1 * smoothstep( 0.1, 1.0, m.y ) ) * ( 0.35 + 1.3 * smoothstep( 0.3, 0.7, nz ) ), sharp ); }
      }
      s += c * ( uGlT[ i ].z < - 2.5 ? 1.0 : see ) * ( 1.0 - smoothstep( - wu, wu, abs( dot( h.xz, b.xy ) ) - a.w ) ) * ( 1.0 - smoothstep( - wv, wv, abs( h.y ) - b.z ) ) * ( a.w / ( a.w + wu ) ) * ( b.z / ( b.z + wv ) );
    }
    return s;
  }`;
function wetMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: o.roughness ?? 1, metalness: o.metalness ?? 0, vertexColors: !!o.vcol, envMapIntensity: o.envI ?? 1, side: o.side ?? THREE.FrontSide });
  if (o.tex) { if (o.tex.map) m.map = o.tex.map; if (o.tex.normalMap) m.normalMap = o.tex.normalMap; if (o.tex.roughnessMap) m.roughnessMap = o.tex.roughnessMap; }
  const gain = o.tex && o.tex.scan ? scanGain(o.tex.scan, o.norm, o.neutral) : null, sp = !!o.splat; if (gain && !sp) { m.color.r *= gain[0]; m.color.g *= gain[1]; m.color.b *= gain[2]; }
  if (o.fray) { m.alphaTest = 0.02; m.alphaToCoverage = true; }
  const pkN = !!(m.normalMap && m.normalMap.userData.packedN), paint = pkN && o.tex.map && (o.tex === SCAN.siding || o.tex === SCAN.shingle), wear = !!o.markings && !!SCAN.wear && pkN, splat = !!o.splat && pkN && ['duff', 'gravel', 'sand', 'rock'].every((k) => SCAN[k]), oxide = pkN && !!SCAN.rust && o.tex === SCAN.iron, flake = o.flake || 0;
  if (o.normalScale !== undefined) m.normalScale.set(o.normalScale, o.normalScale);
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 1; }
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  const pud = o.puddles || 0, refl = !!o.reflect, mark = !!o.markings, film = mark || !!o.film, glint = pud > 0 && !o.splat;
  const wetP = { value: new THREE.Vector4(o.wetRough ?? 0.45, o.wetReflect ?? 0.35, o.wetScale ?? 1.0, pud) };
  const roadP = { value: new THREE.Vector4(o.roadHalf ?? 3.6, o.centerLine === 2 ? 2 : o.centerLine ? 1 : 0, o.edgeLines ? 1 : 0, o.parkLines ? 1 : o.ragged ? 2 : 0) };
  const wetDark = { value: o.wetDark ?? 0.62 };
  const ripples = P().ripples;
  m.defines.RIPPLE_LAYERS = ripples; if (wear) m.defines.ROAD_WEAR = 1;   // set here, not in onBeforeCompile: a define that appears while a program is built makes three.js build it a second time
  m.customProgramCacheKey = () => `wet${glint ? 'G' : ''}${o.tex && o.tex === TEX.gravel ? 'v' : ''}${pud > 0 ? 1 : 0}${refl ? 1 : 0}${mark ? 1 : film ? 'F' : 0}${ripples}${o.grime ? 'g' : ''}${pkN ? 'n' : ''}${paint ? 'p' : ''}${wear ? 'w' : ''}${splat ? 's' : ''}${o.fray ? (o.fray >= 0.5 ? 'F' : 'f') + (o.tex && o.tex.scan || '') : ''}${o.mixed ? 'm' : ''}${o.moss ? 'o' : ''}${oxide ? 'x' : ''}${flake ? 'k' + flake : ''}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uCarI: U.carI, uTime: U.time, uWet: U.wet, uRain: U.rain, uPudTh: U.pudTh, uNoise: U.noise, uWetP: wetP, uWetDark: wetDark, uRoadP: roadP, uReflTex: U.reflTex, uReflMat: U.reflMat, uReflOn: U.reflOn, uReflY: U.reflY }); if (glint) Object.assign(sh.uniforms, WETGLOW.u, { uNightW: U.night });
    if (o.fray) sh.uniforms.uFray = { value: +o.fray }; sh.defines = sh.defines || {}; sh.defines.RIPPLE_LAYERS = ripples; if (wear) { sh.uniforms.uWear = { value: SCAN.wear }; sh.defines.ROAD_WEAR = 1; }
    if (splat) for (const [u, k] of [['tDuff', 'duff'], ['tGrav', 'gravel'], ['tSand', 'sand'], ['tRock', 'rock']]) { sh.uniforms[u] = { value: SCAN[k].map }; sh.uniforms[u + 'N'] = { value: SCAN[k].normalMap }; } if (o.grime) sh.defines.WALL_GRIME = 1; if (oxide) sh.uniforms.tRust = { value: SCAN.rust.map };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; ${splat ? 'attribute vec4 aMix; varying vec4 vMix;' : ''}${o.mixed ? 'attribute vec4 aPbr; varying vec4 vPbr;' : ''}${o.fray ? 'attribute float aEdge; varying float vEdge;' : ''}
        ${mark ? 'attribute vec3 roadUV; varying vec3 vRoadUV;' : ''}
        ${refl ? 'uniform mat4 uReflMat; varying vec4 vReflC;' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 wpx = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          wpx = instanceMatrix * wpx;
        #endif
        wpx = modelMatrix * wpx; vWP = wpx.xyz; ${splat ? 'vMix = aMix;' : ''}${o.mixed ? 'vPbr = aPbr;' : ''}${o.fray ? 'vEdge = aEdge;' : ''}
        ${mark ? 'vRoadUV = roadUV;' : ''}
        ${refl ? 'vReflC = uReflMat * vec4( vWP, 1.0 );' : ''}`);
    if (pkN) sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', splat ? SPLAT_GLSL.replace('TREES_END', (P().midDist * 3.6).toFixed(1)) : `vec3 pkS = texture2D( normalMap, vNormalMapUv ).xyz;   // normal x, normal y, roughness
        #include <map_fragment>`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n        ' + (o.mixed ? 'roughnessFactor = vPbr.x * mix( 1.0, pkS.z, step( 0.01, vPbr.z ) );' : oxide ? 'roughnessFactor *= mix( 0.5, 0.94, oxR );' : 'roughnessFactor *= pkS.z;') + (wear ? ' roughnessFactor *= 1.0 - 0.35 * tarMask;' : ''))
      .replace('#include <normal_fragment_maps>', `{ vec2 pn = pkS.xy * 2.0 - 1.0; vec3 mapN = vec3( pn * ${o.mixed ? 'vPbr.z' : 'normalScale'}, sqrt( max( 0.05, 1.0 - dot( pn, pn ) ) ) ); ${wear ? 'mapN.xy *= 1.0 - 0.75 * tarMask;' : ''} normal = normalize( tbn * mapN ); }
        #include <wet_normals>`);
    else sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#include <wet_normals>');
    if (flake) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n        roughnessFactor *= mix( 0.94, 0.52, flakeP );');
    if (oxide) sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n        metalnessFactor *= 1.0 - oxR;');
    if (o.mixed) sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n        metalnessFactor = vPbr.y;').replace('#include <roughnessmap_fragment>', pkN ? '#include <roughnessmap_fragment>' : '#include <roughnessmap_fragment>\n        roughnessFactor = vPbr.x;');
    if (paint) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= mix( mix( vColor.rgb, vec3( 0.5 ), 0.55 ), vColor.rgb, clamp( ( diffuseColor.a - 0.12 ) / 0.6, 0.0, 1.0 ) ); diffuseColor.a = 1.0;   // the house colour is on the paint; where it has gone, dull grey cedar shows
        #include <color_fragment_wet>`);
    else if (flake) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `{   // the tint is the paint; rust comes up under it, most near the water, and bleeds down from every bare patch
          float fa = clamp( diffuseColor.a * 2.0 - 1.0, 0.0, 1.0 ), wide = texture2D( uNoise, vec2( vWP.x + vWP.z, vWP.y * 0.7 + vWP.x * 0.3 ) * 0.023 ).g, run = texture2D( uNoise, vec2( ( vWP.x + vWP.z ) * 0.9, vWP.y * 0.05 ) ).b;
          float share = clamp( ${(+flake).toFixed(2)} + ( wide - 0.5 ) * 0.9 + 0.34 * ( 1.0 - smoothstep( 0.2, 2.8, vWP.y - ( ${WORLD.waterLevel.toFixed(2)} ) ) ), 0.05, 0.86 ); flakeP = smoothstep( share - 0.02, share + 0.02, fa );
          vec3 rc = diffuseColor.rgb, pc = mix( vColor.rgb * ( 0.8 + 0.36 * fa ), rc * 1.25, ( 1.0 - smoothstep( share, share + 0.17, fa ) ) * 0.42 + 0.3 * smoothstep( 0.52, 0.78, run ) ); diffuseColor.rgb = mix( rc, pc, flakeP ); diffuseColor.a = 1.0; }
        #include <color_fragment_wet>`);
    else sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#include <color_fragment_wet>');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; ${o.mixed ? 'varying vec4 vPbr;' : ''}${o.fray ? 'varying float vEdge; uniform float uFray;' : ''}
        ${wear ? 'uniform sampler2D uWear; float tarMask = 0.0;' : ''}${oxide ? 'uniform sampler2D tRust; float oxR = 0.0;' : ''}${flake ? 'float flakeP = 1.0;' : ''}
        ${splat ? 'varying vec4 vMix; uniform sampler2D tDuff, tDuffN, tGrav, tGravN, tSand, tSandN, tRock, tRockN;' : ''}
        uniform float uTime; uniform float uWet; uniform float uRain; uniform float uPudTh; uniform float uWetDark;
        uniform sampler2D uNoise; uniform vec4 uWetP; uniform vec4 uRoadP;
        ${mark ? 'varying vec3 vRoadUV;' : ''}
        ${refl ? 'uniform sampler2D uReflTex; uniform float uReflOn; uniform float uReflY; varying vec4 vReflC;' : ''}
        ${pud > 0 ? RIPPLE_GLSL : ''}${glint ? 'uniform float uNightW;' + WETGLOW_GLSL : ''}`)
      .replace('#include <color_fragment_wet>', `float wetF = uWet * ${o.mixed ? 'vPbr.w' : 'uWetP.z'};
        ${o.fray ? `{ // a loose edge: the ground thins out stone by stone instead of ending on a ruled line
          float fn = texture2D( uNoise, vWP.xz * 0.17 ).g * 0.55 + texture2D( uNoise, vWP.xz * 0.83 ).b * 0.45, W = uFray;
          float fl = dot( diffuseColor.rgb, vec3( 0.333 ) ) / max( dot( diffuse, vec3( 0.333 ) ), 1e-3 ) * ${gain ? (1 / (0.2126 * SCAN_CAL[o.tex.scan][0] + 0.7152 * SCAN_CAL[o.tex.scan][1] + 0.0722 * SCAN_CAL[o.tex.scan][2])).toFixed(3) : '1.0'};
          diffuseColor.a = clamp( ( vEdge - W * ( 0.1 + 0.95 * smoothstep( 0.3, 0.7, fn ) ) ) / ( W * 0.3 ) + 0.5 + ( fl - 1.0 ) * 0.9 * step( vEdge, W * 1.3 ), 0.0, 1.0 ); }` : ''}
        float paintMask = 0.0, crackF = 0.0;
        float macro = texture2D( uNoise, vWP.xz * 0.0125 ).r;
        diffuseColor.rgb *= 0.84 + 0.32 * macro;
        ${oxide ? `{   // sheet iron: every sheet has its own tone and its own share of rust, more in some reaches of the wall than others. The redder the tint it is built with, the more of it has gone
          vec2 sid = floor( vMapUv * vec2( 4.0, 2.0 ) ); vec3 hs = fract( sin( vec3( dot( sid, vec2( 12.9898, 78.233 ) ), dot( sid, vec2( 39.346, 11.135 ) ), dot( sid, vec2( 73.156, 52.235 ) ) ) ) * 4375.8545 );
          float wide = texture2D( uNoise, vec2( vWP.x + vWP.z, vWP.y * 0.7 + vWP.x * 0.3 ) * 0.019 ).g, share = clamp( 0.14 + 1.7 * ( 1.0 - vColor.b / max( vColor.r, 0.01 ) ) + ( wide - 0.5 ) * 1.1 + ( hs.x - 0.5 ) * 0.42, 0.02, 0.97 );
          oxR = smoothstep( 1.0 - share - 0.1, 1.0 - share + 0.14, pkS.z );
          vec3 zc = diffuseColor.rgb / max( vColor.rgb, vec3( 0.01 ) ), rc = texture2D( tRust, vMapUv * 1.2 + hs.yz * 0.7 ).rgb * vec3( ${(SCAN.rust ? scanGain('rust', 0.075) : [1, 1, 1]).map((v) => v.toFixed(3)).join(', ')} );
          float rib = clamp( dot( zc, vec3( 0.333 ) ) * 5.0, 0.45, 1.25 );
          diffuseColor.rgb = mix( zc * ( 0.8 + 0.36 * hs.y ), rc * rib * ( 0.75 + 0.6 * hs.z ), oxR ) * vColor.r; }` : ''}
        ${o.moss ? `{   // moss: in the damp patches of a roof, thicker on the north side
          vec3 wn = inverseTransformDirection( normalize( vNormal ), viewMatrix ); float mg = texture2D( uNoise, vWP.xz * 0.043 ).g * 0.5 + texture2D( uNoise, vWP.xz * 0.21 + 0.3 ).b * 0.34 + texture2D( uNoise, vWP.zx * 1.3 ).g * 0.16;
          float ms = smoothstep( 0.57, 0.76, mg - 0.05 * wn.z ) * step( 0.2, wn.y ) * step( 0.5, vWP.y ), g2 = dot( diffuseColor.rgb, vec3( 0.333 ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.058, 0.072, 0.026 ) * ( 0.55 + 7.0 * g2 ), ms * 0.72 ); }` : ''}
        #ifdef WALL_GRIME
        {
          float vert = 1.0 - abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ).y ); ${o.mixed ? 'vert *= step( 0.01, vPbr.z );' : ''}
          float gn = texture2D( uNoise, vec2( vWP.x + vWP.z, vWP.y * 3.0 ) * 0.37 ).b;
          diffuseColor.rgb *= mix( 1.0, mix( 0.55, 0.85, gn ), vert * ( 1.0 - smoothstep( 0.1, 1.1 + gn * 0.6, vWP.y ) ) );
          diffuseColor.rgb *= mix( 1.0, 0.86 + 0.14 * gn, vert * smoothstep( 2.5, 9.0, vWP.y ) * 0.6 );
        }
        #endif
        float puddle = 0.0;
        ${pud > 0 ? `
        float pn = texture2D( uNoise, vWP.xz * 0.052 ).g * 0.55 + texture2D( uNoise, vWP.xz * 0.19 ).b * 0.3 + texture2D( uNoise, vWP.xz * 0.011 ).r * 0.15;
        ${o.tex && o.tex === TEX.gravel ? 'pn -= clamp( dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) - 0.13, - 0.1, 0.2 ) * 0.7;   // water lies between the stones, their tops stay out of it\n' : ''}
        puddle = smoothstep( uPudTh, uPudTh + 0.09, pn + 0.12 * max( 0.0, uWetP.w - 1.0 ) ) * min( 1.0, uWetP.w ) * smoothstep( 0.15, 0.6, uWet )${o.fray >= 0.5 ? ` * smoothstep( uFray * 0.5, uFray * 1.15, vEdge )` : ''};   /* puddles above 1: ground that holds more water. Loose gravel holds none where it thins out */
        ${splat ? 'puddle *= smoothstep( 0.93, 0.985, inverseTransformDirection( normalize( vNormal ), viewMatrix ).y );   /* and none lies on a slope */' : ''}` : ''}
        ${mark ? MARKINGS_GLSL : ''}
        float filmR = 0.0;
        ${film ? `{ float fs = ${mark ? 'texture2D( uNoise, vec2( vRoadUV.x * 0.24, vRoadUV.y * 0.034 ) ).g * 0.5 + texture2D( uNoise, vec2( vRoadUV.x * 0.8 + 0.3, vRoadUV.y * 0.085 ) ).b * 0.32' : 'texture2D( uNoise, vWP.xz * vec2( 0.06, 0.09 ) ).g * 0.5 + texture2D( uNoise, vWP.xz * 0.21 + 0.3 ).b * 0.32'} + texture2D( uNoise, vWP.xz * 0.6 ).r * 0.18;
          filmR = ( 0.3 + 0.7 * smoothstep( 0.3, 0.47, fs ) ) * ( 1.0 - 0.85 * crackF ) * smoothstep( 0.55, 0.85, uWet )${mark ? '' : ' * smoothstep( 0.8, 0.97, inverseTransformDirection( normalize( vNormal ), viewMatrix ).y )'}; }   /* rain on asphalt: a skin of water nearly everywhere that mirrors the sky, with dark streaks along the road where the stones stand out of it */` : ''}
        diffuseColor.rgb *= mix( 1.0, uWetDark, wetF * ( 1.0 - paintMask * 0.5 ) );
        diffuseColor.rgb *= mix( 1.0, 0.68, max( puddle, filmR * 0.3 ) );
        float tide = 0.0; ${splat ? `tide = 1.0 - smoothstep( 0.06, 0.34, vWP.y - ( ${WORLD.waterLevel.toFixed(2)} ) - ( nB - 0.5 ) * 0.16 - ( nS - 0.5 ) * 0.08 ); diffuseColor.rgb *= mix( 1.0, 0.5, tide );` : ''}   // sand the last wave reached is dark and shines`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix( roughnessFactor, roughnessFactor * uWetP.x, wetF );
        roughnessFactor = mix( roughnessFactor, 0.42, paintMask );
        ${film ? 'roughnessFactor = mix( roughnessFactor, 0.13, filmR * 0.85 );' : ''}
        roughnessFactor = mix( mix( roughnessFactor, 0.24, tide ), 0.03, puddle );`)
      .replace('#include <wet_normals>', `${pud > 0 ? `
        {
          vec3 gN = normalize( vNormal );
          normal = normalize( mix( normal, gN, max( puddle * 0.93, filmR * 0.74 ) ) );
          if ( uRain > 0.02 && puddle > 0.02 ) {
            vec2 rg = rainRipples( vWP.xz, uTime ) * uRain;
            vec3 rn = normalize( vec3( - rg.x, 1.0, - rg.y ) );
            vec3 rv = normalize( ( viewMatrix * vec4( rn, 0.0 ) ).xyz );
            normal = normalize( normal + ( rv - gN ) * puddle );
          }
        }` : ''}`)
      .replace('#include <aomap_fragment>', `${pud > 0 ? `{ // the flat mirror of a puddle: near the horizon stand houses and firs, not white sky
          vec3 rW = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ); float hn = texture2D( uNoise, vec2( atan( rW.z, rW.x ) * 0.35, 0.37 ) ).g;
          float sky = smoothstep( 0.02 + 0.2 * hn, 0.2 + 0.34 * hn, rW.y );
          ${mark ? `{ vec2 px = dFdx( vWP.xz ), py = dFdy( vWP.xz ); float ax = dFdx( vRoadUV.y ), ay = dFdy( vRoadUV.y ); vec2 rd = normalize( vec2( py.y * ax - px.y * ay, px.x * ay - py.x * ax ) + 1e-9 ), rh = rW.xz / max( length( rW.xz ), 1e-4 );
            float hi = 0.025 + 0.62 * abs( rh.x * rd.y - rh.y * rd.x ) * ( 0.55 + 0.9 * hn ); sky = smoothstep( hi * 0.72, hi + 0.05, rW.y ); }   /* along a road the sky is open nearly down to the horizon */` : ''}
          reflectedLight.indirectSpecular *= mix( 1.0, mix( 0.16, 1.0, sky ), max( max( puddle, filmR ), wetF * 0.7 ) );${film ? ' reflectedLight.indirectSpecular *= mix( 1.0, 0.3 + 0.7 * max( filmR, puddle ), wetF );' : ''}${glint ? ' { float cs = carSee( vWP, rW ); reflectedLight.indirectSpecular *= mix( 1.0, 0.1 + 0.9 * cs, max( max( puddle, filmR ), wetF * 0.7 ) ); reflectedLight.directSpecular *= mix( 1.0, cs, min( wetF, 1.0 ) ); }   /* the car is dark in the wet road, and hides the lamps behind it */ reflectedLight.directSpecular *= 1.0 - 0.93 * ( 1.0 - smoothstep( 0.05, 0.5, uNightW ) );   /* no sun through this cloud: wet ground mirrors the grey sky, never a bright disc */ reflectedLight.directDiffuse *= 1.0 - 0.64 * smoothstep( 0.0, 0.5, uNightW ) * min( wetF, 1.0 );   /* lamp light sinks into soaked ground: at night it is nearly black, and what shines is the mirror in it (FARL does the same) */' : ''}${splat ? ' { float dull = mix( 1.0, 0.1, ( 1.0 - puddle ) * ( 1.0 - tide ) * smoothstep( 40.0, 180.0, length( vViewPosition ) ) ); { float cv = smoothstep( 0.5, 0.95, vMix.x ) * ( 1.0 - vMix.y ) * ( 1.0 - vMix.z ) * ( 1.0 - vMix.w ); dull *= mix( 1.0, 0.18, cv * ( 1.0 - 0.6 * puddle ) ); }   /* under the firs there is no sky to mirror */ reflectedLight.indirectSpecular *= dull; reflectedLight.directSpecular *= dull; }   /* far off, grass and brush stand up: wet as they are, a hillside does not mirror the sky */' : ''} }` : ''}
        #include <aomap_fragment>`)
      .replace('#include <opaque_fragment>', `
        ${glint ? `
        if ( uGlN > 0 && wetF > 0.02 ) {
          vec3 gV = normalize( cameraPosition - vWP ), gN = inverseTransformDirection( normalize( mix( normalize( vNormal ), normal, 0.5 ) ), viewMatrix ); float nv = max( dot( gN, gV ), 0.02 );
          float film = max( puddle ${refl ? '* ( 1.0 - 0.75 * uReflOn )' : ''}, wetF * min( 1.0, uWetP.y * 1.7 )${film ? ' * ( 0.4 + 0.6 * filmR )' : ''} );
          outgoingLight += wetGlints( vWP, reflect( - gV, gN ), nv, mix( 0.05 + 0.3 * max( roughnessFactor, 0.26 ), 0.007, puddle ) ) * film * ( 0.03 + 0.97 * pow( 1.0 - nv, 5.0 ) ) * 2.4;
        }` : ''}
        ${refl ? `
        if ( uReflOn > 0.5 && abs( vWP.y - uReflY ) < 0.4 ) {
          vec3 nW = inverseTransformDirection( normal, viewMatrix );
          vec2 ruv = vReflC.xy / vReflC.w + nW.xz * ( 0.025 + 0.05 * roughnessFactor );
          float lod = clamp( roughnessFactor * 8.0, 0.0, 6.0 );
          vec3 rc = textureLod( uReflTex, ruv, lod ).rgb * 0.5
                  + textureLod( uReflTex, ruv + vec2( 0.0, 0.01 + 0.03 * roughnessFactor ), lod + 0.5 ).rgb * 0.3
                  + textureLod( uReflTex, ruv - vec2( 0.0, 0.02 + 0.06 * roughnessFactor ), lod + 1.0 ).rgb * 0.2;
          float ndv = saturate( dot( normal, normalize( vViewPosition ) ) );
          float F = 0.02 + 0.98 * pow( 1.0 - ndv, 5.0 );
          float amt = clamp( F * max( puddle + wetF * uWetP.y * ( 1.0 - roughnessFactor ), filmR * 0.8 ) * 1.15, 0.0, 0.95 );
          outgoingLight = mix( outgoingLight, rc, amt );
        }` : ''}
        #include <opaque_fragment>
        ${glint ? 'if ( gl_FragColor.a > 0.97 ) gl_FragColor.a = 1.0 + clamp( max( puddle, wetF * min( 1.0, uWetP.y * 1.8 )' + (film ? ' * ( 0.35 + 0.65 * filmR )' : '') + ' ), 0.0, 1.0 );   /* tells the lamp passes (FARL) how much this ground mirrors */' : ''}`);
  };
  return m;
}

// ---------- sky ----------
const SKYU = {
  uHorizon: { value: new THREE.Color(0.6, 0.63, 0.62) }, uZenith: { value: new THREE.Color(0.5, 0.54, 0.55) }, uCloudCol: { value: new THREE.Color(0.55, 0.57, 0.57) },
  uTime: U.time, uCloud: { value: 0.8 }, uNight: { value: 0 }, uNoise: U.noise, uGlowCol: { value: new THREE.Color(0.35, 0.2, 0.08) }, uGlowDir: { value: new THREE.Vector3(1, 0, 0) }, uFlash: { value: 0 },
  uFogCol: { value: new THREE.Color(0.5, 0.55, 0.56) }, uHF: { value: new THREE.Vector2(0, 0.032) }, uCamY: { value: 2 },
};
const SKY_VERT = `varying vec3 vDir; void main() { vDir = ( modelMatrix * vec4( position, 0.0 ) ).xyz; vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position = p.xyww; }`;
const SKY_FRAG = `
  uniform vec3 uHorizon, uZenith, uCloudCol, uGlowCol, uGlowDir; uniform float uTime, uCloud, uNight, uFlash; uniform sampler2D uNoise;
  uniform vec3 uFogCol; uniform vec2 uHF; uniform float uCamY;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize( vDir ); float h = d.y;
    vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.65, h ) );
    if ( h > 0.0 ) {
      vec2 p = d.xz / ( h + 0.1 );
      float n = texture2D( uNoise, p * 0.11 + uTime * vec2( 0.0011, 0.0004 ) ).r * 0.55 + texture2D( uNoise, p * 0.31 + uTime * vec2( 0.0021, 0.0009 ) ).g * 0.3 + texture2D( uNoise, p * 0.9 + uTime * vec2( 0.004, 0.0017 ) ).b * 0.15;
      float fade = smoothstep( 0.0, 0.22, h );
      c = mix( c, uCloudCol, smoothstep( 0.32, 0.78, n ) * fade * uCloud );
      c *= 1.0 - 0.16 * uCloud * smoothstep( 0.5, 0.85, n ) * fade;
    }
    vec3 hd = normalize( vec3( d.x, 0.0001, d.z ) );
    float g = pow( max( dot( hd, uGlowDir ), 0.0 ), 1.5 ) * exp( - max( h, 0.0 ) * 5.0 );
    c += uGlowCol * g * uNight;
    // the same height fog the world gets, integrated along a ray that never ends: the sky goes milky in fog instead of staying darker than the fogged trees
    float od = uHF.x * exp( - uHF.y * max( uCamY, 0.0 ) ) / ( uHF.y * max( h, 0.015 ) );
    c = mix( c, uFogCol, ( 1.0 - exp( - od ) ) * 0.88 );
    c += vec3( 0.55, 0.6, 0.72 ) * uFlash * smoothstep( - 0.05, 0.5, h );
    gl_FragColor = vec4( c, 1.0 );
  }`;
function makeSkyMesh(radius) {
  const m = new THREE.ShaderMaterial({ uniforms: SKYU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = 50; return mesh;   // last of the solid things: where a house or a tree stands no sky is worked out
}
const sky = makeSkyMesh(9000); scene.add(sky);
sky.onBeforeRender = (r, s, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };

// ---------- environment (PMREM of the sky over a dark ground) ----------
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSky = makeSkyMesh(40); envScene.add(envSky);
const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x1b1e1a, fog: false });
const envGround = new THREE.Mesh(new THREE.CircleGeometry(80, 32), envGroundMat); envGround.rotation.x = -Math.PI / 2; envGround.position.y = -3; envScene.add(envGround);
let envRT = null, envStamp = null, envAt = -9;
function updateEnvironment(force) {
  const a = SKYU.uHorizon.value, b = SKYU.uZenith.value, now = [a.r, a.g, a.b, b.r, b.g, b.b, SKYU.uNight.value * 0.4]; let far = 9;
  if (envStamp) { far = 0; for (let i = 0; i < 7; i++) far = Math.max(far, Math.abs(now[i] - envStamp[i]) / (0.02 + Math.max(now[i], envStamp[i]))); }   // a small change of the sky can wait a little; every new picture of it costs
  if (!force && (far < 0.02 || (far < 0.12 && P().stillShadow && U.time.value - envAt < 2.5 && U.time.value >= envAt))) return; envStamp = now; envAt = U.time.value;
  const rt = pmrem.fromScene(envScene, 0.02, 0.1, 100, { size: 128 });
  if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture;
}

// ---------- key light ----------
const sun = new THREE.DirectionalLight(0xe8edf0, 1.6);
sun.position.set(-60, 120, 80); sun.target.position.set(0, 0, 0);
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0x6f8794, 0x20262a, 0.3); scene.add(hemi);   // skylight and moon bounce for the shade side of everything (colour and level set by the time of day)
function configureShadows() {
  const s = P().shadow; sun.castShadow = s > 0;
  if (s > 0) { sun.shadow.mapSize.set(s, s); sun.shadow.camera.left = -90; sun.shadow.camera.right = 90; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90; sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05 + 130 / s; sun.shadow.radius = s <= 1024 ? 2.6 : s <= 2048 ? 4 : 6; sun.shadow.intensity = 0.74;
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
}
const _shTmp = new THREE.Vector3();
const SHAD = { x: 1e9, z: 1e9, d: new THREE.Vector3(), t: 0 };
function updateSunShadow(dt = 0.016) {
  if (!sun.castShadow) return;
  const still = P().stillShadow, dir = _shTmp.copy(sun.position).sub(sun.target.position).normalize(), c = camera.position, texel = 180 / P().shadow, snap = still ? 9 : texel;
  const tx = Math.round(c.x / snap) * snap, tz = Math.round(c.z / snap) * snap; SHAD.t += dt;
  sun.target.position.set(tx, 0, tz); sun.position.set(tx + dir.x * 200, dir.y * 200, tz + dir.z * 200);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  if (still && tx === SHAD.x && tz === SHAD.z && SHAD.d.distanceToSquared(dir) < 1e-4 && !(TEST_MODE || SHAD.t > 20)) return;   // on phones the map is redrawn when you have walked 9 m, not every frame
  SHAD.x = tx; SHAD.z = tz; SHAD.d.copy(dir); SHAD.t = 0; renderer.shadowMap.needsUpdate = true;
}

// What is drawn many times over (cars, hats, smoke, birds) keeps a place for every copy. Only the places in use go to the graphics chip, and nothing at all when there are none.
function sendPart(a, n) { const R = a.updateRanges; if (R.length === 1) { R[0].start = 0; R[0].count = n * a.itemSize; } else { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); } a.needsUpdate = true; }
function sendRows(M, more, n = M.count) { n = Math.min(n, M.instanceMatrix.count); M.visible = n > 0; if (!n) return; sendPart(M.instanceMatrix, n); if (M.instanceColor) sendPart(M.instanceColor, n); if (more) for (let i = 0; i < more.length; i++) sendPart(M.geometry.attributes[more[i]], n); }

// ---------- light anchors and the dynamic light pool ----------
const LIGHTS = { anchors: [], spots: [], points: [], rects: [], timer: 0, cut: 0 };   // cut: for so many pictures the real lamps change places at once: the film has cut to another place, and nothing there may fade in
function addAnchor(o) {
  const a = Object.assign({ pos: new THREE.Vector3(), dir: null, color: new THREE.Color(1, 0.62, 0.3), power: 420, angle: 0.95, penumbra: 0.6, distance: 38, glow: 1.0, kind: 'sodium', group: 'street', level: 0, flicker: 0, phase: Math.random() * 10 }, o);
  LIGHTS.anchors.push(a); return a;
}
function initLightPool() {
  for (const l of [...LIGHTS.spots, ...LIGHTS.points]) { scene.remove(l); if (l.target) scene.remove(l.target); l.dispose?.(); }
  LIGHTS.spots = []; LIGHTS.points = [];
  for (let i = 0; i < P().spotPool; i++) { const l = new THREE.SpotLight(0xffaa66, 0, 38, 0.9, 0.6, 2); l.castShadow = false; l.userData = { a: null, f: 0 }; scene.add(l); scene.add(l.target); LIGHTS.spots.push(l); }
  for (let i = 0; i < P().pointPool; i++) { const l = new THREE.PointLight(0xff6688, 0, 22, 2); l.userData = { a: null, f: 0 }; scene.add(l); LIGHTS.points.push(l); }
}
function anchorLevel(a) { // 0..1 on/off level including flicker
  let v = a.level;
  if (a.flicker > 0 && v > 0) { const t = U.time.value + a.phase; const f = Math.sin(t * 13.0) * Math.sin(t * 7.3 + 1.0) > 0.86 ? 0.15 : 1.0; v *= lerp(1, f, a.flicker); }
  return v;
}
const _cf = new THREE.Vector3();
function assignPool(pool, anchors, cut) {
  const cp = camera.position; camera.getWorldDirection(_cf);
  const held = new Set(); for (const l of pool) if (l.userData.a && !l.userData.out) held.add(l.userData.a);
  const scored = anchors.filter((a) => a.level > 0.01).map((a) => { const dx = a.pos.x - cp.x, dy = a.pos.y - cp.y, dz = a.pos.z - cp.z; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); const front = (dx * _cf.x + dy * _cf.y + dz * _cf.z) / (d + 1e-3); return { a, s: a.first ? -1 : d * (front < -0.2 ? 1.8 : 1.0) * (held.has(a) ? 0.7 : 1.0) }; }).sort((x, y) => x.s - y.s).slice(0, pool.length).map((x) => x.a);
  const want = new Set(scored);
  for (const l of pool) { const u = l.userData; if (!u.a) continue; if (want.has(u.a)) { u.out = false; want.delete(u.a); if (cut) u.f = 1; } else if (cut) { u.a = null; u.out = false; u.f = 0; } else u.out = true; }   // a light that is no longer wanted dims out instead of snapping off
  for (const a of want) { const l = pool.find((x) => !x.userData.a); if (!l) break; l.userData.a = a; l.userData.f = cut ? 1 : 0; l.userData.out = false; }
}
function updateLightPool(dt) {
  LIGHTS.timer -= dt;
  if (LIGHTS.timer <= 0 || LIGHTS.cut > 0) { const cut = LIGHTS.cut > 0; if (cut) LIGHTS.cut--; LIGHTS.timer = 0.2; assignPool(LIGHTS.spots, LIGHTS.anchors.filter((a) => a.dir && a.kind !== 'tail'), cut); assignPool(LIGHTS.points, LIGHTS.anchors.filter((a) => !a.dir && a.kind !== 'tail'), cut); }
  for (const l of [...LIGHTS.spots, ...LIGHTS.points]) {
    const u = l.userData, a = u.a; l.visible = true;   // never hidden: a changing light count would recompile every lit material
    if (!a) { l.intensity = 0; continue; }
    u.f = u.out ? Math.max(0, u.f - dt * 2.0) : Math.min(1, u.f + dt * 2.0);
    if (u.out && u.f <= 0) { u.a = null; u.out = false; l.intensity = 0; continue; }
    const e = u.f * u.f * (3 - 2 * u.f);
    l.color.copy(a.color); l.intensity = a.power * anchorLevel(a) * e; l.distance = a.distance; l.position.copy(a.pos);
    if (l.isSpotLight) { l.decay = a.kind === 'head' ? CAR_DECAY : 2; l.angle = a.angle; l.penumbra = a.penumbra; l.target.position.copy(a.pos).add(a.dir); l.target.updateMatrixWorld(); }
  }
  updateGlints();
}

// ---------- volumetric light glow (analytic in-scattering through fog) ----------
const FS_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
// The scene itself is drawn into a multisampled target: wires, railings, window bars and leaves keep clean edges. Everything after it works on the resolved picture.
let sceneRT = null;
class ScenePass extends RenderPass {
  constructor(sc, cam, w, h) { super(sc, cam); const n = QS.get('msaa') !== null ? +QS.get('msaa') : P().msaa; sceneRT = this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true, samples: Math.min(n, renderer.capabilities.maxSamples) }); this.rt.depthTexture = new THREE.DepthTexture(w, h); }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(r, writeBuffer, readBuffer, dt, mask) { super.render(r, writeBuffer, this.rt, dt, mask); }
  dispose() { this.rt.depthTexture.dispose(); this.rt.dispose(); }
}
// The eye: a slow automatic exposure. The picture is averaged down to one number (log2 of its brightness, the middle counting most); deep shade opens up a little and glare closes down.
// Only part of the difference is made up and only within limits, so night stays night. target comes with the time of day (TOD ev).
const EYE = { on: QS.get('eye') !== '0', target: -3, share: 0.42, lo: -0.6, hi: 0.95, k: 1, snap: 3, W: 32, H: 20 };
const MSAA = () => (QS.get('msaa') !== null ? +QS.get('msaa') : P().msaa) > 0;   // the picture has several samples per pixel, so cut-out leaves can use soft coverage
class FogLightPass extends Pass {
  constructor() {
    super();
    const N = 8;
    this.u = { tDiffuse: { value: null }, tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uLP: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, uLC: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, uLD: { value: Array.from({ length: N }, () => new THREE.Vector4(0, -1, 0, -2)) },
      uCount: { value: 0 }, uStrength: { value: 1 }, uExt: { value: 0.05 }, tEye: { value: null }, uEye: { value: new THREE.Vector4(0, 0, 0, 0) }, tAO: { value: null }, uAORes: { value: new THREE.Vector2(1, 1) }, uAOOn: { value: 0 }, uAOAmt: { value: 0.9 },
      ...FOGU, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, tFar: { value: null }, tFarN: { value: null }, uFar: { value: 0 }, uFarCap: { value: new THREE.Vector3(1, 1, 1) } };
    this.material = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: FS_VERT, depthTest: false, depthWrite: false, fragmentShader: `
      #define AO_FAR 160.0
      uniform sampler2D tDiffuse, tDepth, tAO; uniform mat4 uProjInv, uCamWorld; uniform vec3 uCamPos; uniform vec2 uAORes; uniform float uAOOn, uAOAmt; uniform sampler2D tEye; uniform vec4 uEye;
      uniform vec3 uLP[8]; uniform vec3 uLC[8]; uniform vec4 uLD[8]; uniform int uCount; uniform float uStrength; uniform float uExt;
      uniform vec3 fogColor, uFarCap; uniform float fogDensity, uFar; uniform sampler2D tFar, tFarN;
      ${FOG_FUNC.replaceAll('cameraPosition', 'uCamPos')}
      varying vec2 vUv;
      void main() {
        vec4 base = texture2D( tDiffuse, vUv ); if ( any( isnan( base ) ) || any( isinf( base ) ) ) base = vec4( 0.0, 0.0, 0.0, 1.0 );   // one broken pixel would be smeared into a black box by the bloom
        base.rgb = clamp( base.rgb, 0.0, 40.0 );   // and one that is far too bright into a white screen
        float depth = texture2D( tDepth, vUv ).x;
        vec4 vp = uProjInv * vec4( vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 ); vp /= vp.w;
        vec3 wp = ( uCamWorld * vec4( vp.xyz, 1.0 ) ).xyz;
        vec3 rd = wp - uCamPos; float T = length( rd ); rd /= max( T, 1e-4 ); T = min( T, 700.0 );
        vec3 acc = vec3( 0.0 );
        for ( int i = 0; i < 8; i ++ ) {
          if ( i >= uCount ) break;
          vec3 L = uLP[ i ] - uCamPos;
          float tL = dot( L, rd );
          float d = sqrt( max( dot( L, L ) - tL * tL, 0.0 ) + 1.6 );   // soft core: no flat disc around a bulb
          float scat = ( atan( ( T - tL ) / d ) - atan( - tL / d ) ) / d * exp( - uExt * ( d + max( tL, 0.0 ) * 0.35 ) ) * ( 0.2 + 0.8 * smoothstep( 2.0, 12.0, length( L ) ) );
          float cone = 1.0;
          if ( uLD[ i ].w > - 1.5 ) {
            cone = 0.0;
            for ( int k = - 1; k <= 1; k ++ ) {
              float tt = clamp( tL + float( k ) * d * 0.8, 0.0, T );
              vec3 lp = normalize( uCamPos + rd * tt - uLP[ i ] );
              cone += smoothstep( uLD[ i ].w, uLD[ i ].w + 0.22, dot( lp, uLD[ i ].xyz ) );
            }
            cone *= 0.3333;
          }
          float phase = 0.5 + 1.0 * pow( max( dot( rd, normalize( L ) ), 0.0 ), 5.0 );
          acc += uLC[ i ] * scat * cone * phase;
        }
        acc *= uStrength; acc /= 1.0 + max( acc.r, max( acc.g, acc.b ) ) * 2.4;   // soft shoulder with a low ceiling: a close lamp or a headlight can never paint the screen white
        float ao = 1.0, fg = depth < 1.0 ? alrgarFog( wp ) : 1.0; vec4 far = uFar > 0.5 && uAOOn < 0.5 ? texture2D( tFar, vUv ) : vec4( 0.0 ), fs = vec4( 0.0 );
        if ( uFar > 0.5 && uAOOn < 0.5 && depth < 1.0 && - vp.z < 14.0 ) {   // round someone close by: his light must not come from the street behind him
          vec2 fz = vec2( textureSize( tFar, 0 ) ), px = 1.0 / fz; float z = - vp.z, lim = 0.12 * z + 0.05;
          if ( abs( texture2D( tFarN, vUv - px * 0.5 ).w - z ) > lim || abs( texture2D( tFarN, vUv + px * 0.5 ).w - z ) > lim || abs( texture2D( tFarN, vUv + vec2( px.x, - px.y ) * 0.5 ).w - z ) > lim || abs( texture2D( tFarN, vUv + vec2( - px.x, px.y ) * 0.5 ).w - z ) > lim ) {
            vec2 b0 = ( floor( vUv * fz - 0.5 ) + 0.5 ) * px; float sw = 1e-4; far *= 1e-4; for ( int j = 0; j < 4; j ++ ) { vec2 q = b0 + vec2( j == 1 || j == 3 ? px.x : 0.0, j > 1 ? px.y : 0.0 ); float w = exp( - abs( texture2D( tFarN, q ).w - z ) / lim * 3.0 ); far += texture2D( tFar, q ) * w; sw += w; } far /= sw; } }
        if ( uAOOn > 0.5 && depth < 1.0 ) {   // depth-aware upsampling of the half-size occlusion
          vec2 tp = vUv * uAORes - 0.5, f = fract( tp ), b0 = ( floor( tp ) + 0.5 ) / uAORes, px = 1.0 / uAORes; float z = - vp.z, sw = 0.0, sa = 0.0;
          for ( int j = 0; j < 4; j ++ ) {
            vec2 o = vec2( j == 1 || j == 3 ? 1.0 : 0.0, j > 1 ? 1.0 : 0.0 );
            vec4 q = texture2D( tAO, b0 + o * px ); float qz = ( q.g + q.b / 255.0 ) * AO_FAR;
            float w = mix( 1.0 - f.x, f.x, o.x ) * mix( 1.0 - f.y, f.y, o.y ) * ( 0.02 + exp( - abs( qz - z ) / ( 0.04 * z + 0.05 ) * 2.0 ) ) + 1e-4; sw += w; sa += q.r * w; if ( uFar > 0.5 ) fs += texture2D( tFar, b0 + o * px ) * w;
          }
          far = fs / sw;
          ao = mix( 1.0, sa / sw, uAOAmt * exp( - z * 0.006 ) * ( 1.0 - fg ) );   // the shade lies on the surface, under the fog in front of it
          ao = mix( ao, 1.0, smoothstep( 0.8, 3.0, dot( base.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ) );   // lamps and neon are not shaded
        }
        if ( uFar > 0.5 && depth < 1.0 && far.g + far.r > 0.002 ) {   // lamps that are not real lights (03c_farlights): the surface without its fog, times lamp light over sky light
          vec3 lit = max( base.rgb - fogColor * fg, 0.0 ); base.rgb += min( lit, uFarCap * ( 1.0 - fg ) * ( 1.0 + far.a ) ) * far.rgb / ( 1.0 + far.a );
        }
        float ev = uEye.y > 0.0 ? exp2( clamp( ( uEye.x - texture2D( tEye, vec2( 0.5 ) ).r ) * uEye.y, uEye.z, uEye.w ) ) : 1.0;
        gl_FragColor = vec4( ( base.rgb * ao + acc ) * ev, base.a );
      }` });
    this.fsQuad = new FullScreenQuad(this.material);
    // Contact shade: ambient occlusion from the depth buffer at half size. It is what seats cars, trunks, walls and people on the ground on every preset, phones included.
    const AOV = `uniform sampler2D tDepth; uniform mat4 uProjInv; uniform vec2 uTexel; varying vec2 vUv;
      vec3 vpos( vec2 uv ) { vec2 q = vec2( textureSize( tDepth, 0 ) ); uv = ( floor( uv * q - 0.001 ) + 0.5 ) / q; float d = texture2D( tDepth, uv ).x; vec4 p = uProjInv * vec4( uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }   /* the middle of a real pixel: on the corner between four it drew stripes on slopes */`;
    this.aoU = { tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2(1, 1) }, uProj: { value: 1 }, uAspect: { value: 1 } };
    this.aoMat = new THREE.ShaderMaterial({ uniforms: this.aoU, vertexShader: FS_VERT, depthTest: false, depthWrite: false, fragmentShader: `
      #define AO_FAR 160.0
      ${AOV} uniform float uProj, uAspect;
      void main() {
        vec3 P = vpos( vUv ); float z = - P.z;
        if ( z > AO_FAR * 0.95 ) { gl_FragColor = vec4( 1.0, 1.0, 1.0, 1.0 ); return; }
        vec3 l = P - vpos( vUv - vec2( uTexel.x, 0.0 ) ), r = vpos( vUv + vec2( uTexel.x, 0.0 ) ) - P, b = P - vpos( vUv - vec2( 0.0, uTexel.y ) ), t = vpos( vUv + vec2( 0.0, uTexel.y ) ) - P;
        vec3 N = normalize( cross( abs( l.z ) < abs( r.z ) ? l : r, abs( b.z ) < abs( t.z ) ? b : t ) );
        float R = clamp( 1.5 * uProj / z, 0.012, 0.22 );   // 1.5 m reach, measured on screen
        vec2 px = floor( gl_FragCoord.xy ); float a0 = 6.2832 * fract( 52.9829189 * fract( dot( px, vec2( 0.06711056, 0.00583715 ) ) ) ), sum = 0.0;
        for ( int i = 0; i < 11; i ++ ) {
          float k = ( float( i ) + 0.5 ) / 11.0, an = a0 + float( i ) * 2.39996; vec2 uv = vUv + vec2( cos( an ) / uAspect, sin( an ) ) * R * k * sqrt( k );
          if ( uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 ) continue;
          vec3 v = vpos( uv ) - P; float vv = dot( v, v );
          sum += max( dot( v, N ) - 0.004 * z - 0.02, 0.0 ) / ( vv + 0.06 ) * smoothstep( 9.0, 2.0, vv );
        }
        float ao = clamp( 1.0 - sum * 0.21, 0.0, 1.0 ), q = clamp( z / AO_FAR, 0.0, 0.9999 ) * 255.0;
        ao = pow( ao, 1.25 ); ao += 0.28 * ( 1.0 - ao ) * ( 1.0 - ao );   // even the tightest corner still gets some light
        gl_FragColor = vec4( ao, floor( q ) / 255.0, fract( q ), 1.0 );
      }` });
    this.aoBlurU = { tAO: { value: null }, uTexel: { value: new THREE.Vector2(1, 1) } };
    this.aoBlur = new THREE.ShaderMaterial({ uniforms: this.aoBlurU, vertexShader: FS_VERT, depthTest: false, depthWrite: false, fragmentShader: `
      uniform sampler2D tAO; uniform vec2 uTexel; varying vec2 vUv;
      void main() {
        vec4 c = texture2D( tAO, vUv ); float z = c.g + c.b / 255.0, sw = 1.0, sa = c.r;
        for ( int y = - 2; y <= 2; y ++ ) for ( int x = - 2; x <= 2; x ++ ) { if ( x == 0 && y == 0 ) continue; if ( abs( x ) + abs( y ) == 4 ) continue;
          vec4 q = texture2D( tAO, vUv + vec2( float( x ), float( y ) ) * uTexel ); float w = exp( - abs( q.g + q.b / 255.0 - z ) / ( 0.03 * z + 0.0004 ) ); sw += w; sa += q.r * w; }
        gl_FragColor = vec4( sa / sw, c.gb, 1.0 );
      }` });
    this.aoQuad = new FullScreenQuad(this.aoMat); this.aoBlurQuad = new FullScreenQuad(this.aoBlur);
    const ro = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.rtA = new THREE.WebGLRenderTarget(8, 8, ro); this.rtB = new THREE.WebGLRenderTarget(8, 8, ro);
  }
  initEye() {
    const hf = () => ({ type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), D = 'vec2( ' + EYE.W + '.0, ' + EYE.H + '.0 )'; this.rtE = new THREE.WebGLRenderTarget(EYE.W, EYE.H, hf()); this.rtE1 = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, hf()));
    this.eyeU = { tDiffuse: { value: null }, tS: { value: this.rtE.texture }, tPrev: { value: null }, uK: { value: 1 } }; const mk = (fs) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.eyeU, vertexShader: FS_VERT, depthTest: false, depthWrite: false, fragmentShader: fs }));
    this.eyeA = mk(`uniform sampler2D tDiffuse; varying vec2 vUv; void main() { float s = 0.0; for ( int k = 0; k < 4; k ++ ) { vec2 o = ( vec2( float( k & 1 ), float( k >> 1 ) ) - 0.5 ) * 0.5 / ${D}; vec3 c = texture2D( tDiffuse, vUv + o ).rgb; float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); s += l > 0.0 ? log2( clamp( l, 0.0005, 16.0 ) ) : - 11.0; } gl_FragColor = vec4( s * 0.25, 0.0, 0.0, 1.0 ); }`);
    this.eyeB = mk(`uniform sampler2D tS, tPrev; uniform float uK; void main() { float s = 0.0, w = 0.0; for ( int j = 0; j < ${EYE.H}; j ++ ) for ( int i = 0; i < ${EYE.W}; i ++ ) { vec2 p = ( vec2( float( i ), float( j ) ) + 0.5 ) / ${D} - 0.5; float k = 1.0 - 0.75 * smoothstep( 0.2, 0.7, length( p * vec2( 1.2, 1.0 ) ) ); s += texelFetch( tS, ivec2( i, j ), 0 ).r * k; w += k; }
      s /= w; float q = texelFetch( tPrev, ivec2( 0 ), 0 ).r; if ( ! ( q > - 20.0 && q < 20.0 ) ) q = s; gl_FragColor = vec4( mix( q, s, uK ), 0.0, 0.0, 1.0 ); }`);
  }
  lookAround(renderer, dt) {   // called before the final blend
    if (!EYE.on) { this.u.uEye.value.y = 0; return; } if (!this.rtE) this.initEye(); this.eyeU.tDiffuse.value = sceneRT.texture; renderer.setRenderTarget(this.rtE); this.eyeA.render(renderer);
    const k = EYE.snap > 0 || dt > 0.2 ? 1 : 1 - Math.exp(-dt * 1.1); if (EYE.snap > 0) EYE.snap--; this.eyeU.uK.value = k; this.eyeU.tPrev.value = this.rtE1[1].texture; renderer.setRenderTarget(this.rtE1[0]); this.eyeB.render(renderer); this.rtE1.reverse();
    this.u.tEye.value = this.rtE1[1].texture; { const s = LOOKC.dim * LOOKC.ev + (STORY.shot?.ev || 0); this.u.uEye.value.set(EYE.target + s / EYE.share, EYE.share, EYE.lo + s, EYE.hi + s); }
  }
  setSize(w, h) { const W = Math.max(8, w >> 1), H = Math.max(8, h >> 1); this.rtA.setSize(W, H); this.rtB.setSize(W, H); this.u.uAORes.value.set(W, H); this.aoU.uTexel.value.set(1 / W, 1 / H); this.aoBlurU.uTexel.value.set(1 / W, 1 / H); }
  render(renderer, writeBuffer, readBuffer, dt = 0.016) {
    this.lookAround(renderer, dt); this.u.tDiffuse.value = sceneRT.texture; this.u.tDepth.value = sceneRT.depthTexture;
    this.u.uProjInv.value.copy(camera.projectionMatrixInverse); this.u.uCamWorld.value.copy(camera.matrixWorld); this.u.uCamPos.value.copy(camera.position);
    if (this.u.uAOOn.value > 0.5) {
      this.aoU.tDepth.value = sceneRT.depthTexture; this.aoU.uProjInv.value.copy(camera.projectionMatrixInverse); this.aoU.uProj.value = camera.projectionMatrix.elements[5] * 0.5; this.aoU.uAspect.value = camera.aspect;
      renderer.setRenderTarget(this.rtA); this.aoQuad.render(renderer);
      this.aoBlurU.tAO.value = this.rtA.texture; renderer.setRenderTarget(this.rtB); this.aoBlurQuad.render(renderer); this.u.tAO.value = this.rtB.texture;
    }
    const far = farLights(renderer, sceneRT.width, sceneRT.height); this.u.uFar.value = far ? 1 : 0; this.u.fogColor.value.copy(scene.fog.color); this.u.fogDensity.value = scene.fog.density;
    if (far) { this.u.tFar.value = FARL.rtL.texture; this.u.tFarN.value = FARL.rtN.texture; this.u.uFarCap.value.copy(FARL.u.uSkyE.value).add(FARL.u.uFlatE.value).multiplyScalar(0.42 / Math.PI); }   // nothing in town reflects more than about 0.42: a lit window or a neon tube is not a very white wall
    const out = this.renderToScreen ? null : writeBuffer; renderer.setRenderTarget(out); this.fsQuad.render(renderer); if (far) farHalos(renderer, out); dropsPass(renderer);
  }
  dispose() { for (const o of [this.material, this.aoMat, this.aoBlur, this.fsQuad, this.aoQuad, this.aoBlurQuad, this.rtA, this.rtB, this.rtE, this.eyeA, this.eyeB, ...(this.rtE1 || [])]) o?.dispose(); EYE.snap = 3; }
}
const FOGL = { slots: [], torch: null };
function updateFogLights(pass, dt = 0.016) {   // the nearest glowing lamps; each one fades in and out instead of popping when the set changes
  const cp = camera.position, N = Math.min(8, P().volLights), CAP = Math.min(8, N + 2), dens = VOL.density;
  if ((FOGL.wait = (FOGL.wait || 0) - dt) <= 0 || dt >= 0.1) { FOGL.wait = 0.12;   // which lamps those are changes slowly
  const held = new Set(); for (const s of FOGL.slots) if (s.on) held.add(s.a);
  const want = new Set(LIGHTS.anchors.filter((a) => a.level > 0.01 && a.glow > 0).map((a) => ({ a, d: a.pos.distanceToSquared(cp) * (held.has(a) ? 0.55 : 1) })).sort((x, y) => x.d - y.d).slice(0, FOGL.torch ? N - 1 : N).map((x) => x.a)); if (FOGL.torch) want.add(FOGL.torch);
  for (const s of FOGL.slots) { s.on = want.has(s.a); if (s.on) want.delete(s.a); }
  for (const a of want) { if (FOGL.slots.length >= CAP) break; FOGL.slots.push({ a, w: dt > 0.2 ? 1 : 0, on: true }); } }
  for (const s of FOGL.slots) s.w = clamp(s.w + (s.on ? 1 : -1) * dt * 2.4, 0, 1);
  FOGL.slots = FOGL.slots.filter((s) => s.on || s.w > 0);
  FOGL.slots.forEach(({ a, w }, i) => {
    pass.u.uLP.value[i].copy(a.gpos || a.pos);
    const k = a.glow * anchorLevel(a) * dens * (w * w * (3 - 2 * w));
    pass.u.uLC.value[i].set(a.color.r * k, a.color.g * k, a.color.b * k);
    if (a.dir) pass.u.uLD.value[i].set(a.dir.x, a.dir.y, a.dir.z, Math.cos(Math.min(a.angle * 1.15, 1.5)));
    else pass.u.uLD.value[i].set(0, -1, 0, -2);
  });
  pass.u.uCount.value = FOGL.slots.length;
}
const VOL = { density: 1 };

// ---------- grade, vignette, grain, letterbox (display space, final pass) ----------
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uLift: { value: new THREE.Vector3(0, 0, 0) }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 0.85 }, uContrast: { value: 1.05 }, uShadowTint: { value: new THREE.Vector3(1, 1, 1) }, uHighTint: { value: new THREE.Vector3(1, 1, 1) },
    uVignette: { value: 0.35 }, uGrain: { value: 0.035 }, uTime: { value: 0 }, uAspect: { value: 1.6 }, uCA: { value: 0.0012 }, uLetterbox: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uDim: { value: 0 }, tDrops: { value: null }, uDrops: { value: 0 }, uBreathC: { value: new THREE.Color(0, 0, 0) }, uFear: { value: 0 }, uPulse: { value: 0 }, uSight: { value: 0 }, tSight: { value: null } },   // tDrops, uDrops, uBreathC: rain on the Deacon's windshield (08ea_deacon_rain.js); uFear, uPulse: his nerve and his heart (08g_nerve.js); uSight: Second Sight, tSight: who shows in it (08j_sight.js)
  vertexShader: FS_VERT,
  fragmentShader: `
    uniform sampler2D tDrops, tSight; uniform float uDrops, uFear, uPulse, uSight; uniform vec3 uBreathC;
    uniform sampler2D tDiffuse; uniform vec3 uLift, uGamma, uGain, uShadowTint, uHighTint; uniform float uSat, uContrast, uVignette, uGrain, uTime, uAspect, uCA, uLetterbox, uDim; uniform vec2 uRes;
    varying vec2 vUv;
    float h12( vec2 p ) { vec3 p3 = fract( vec3( p.xyx ) * 0.1031 ); p3 += dot( p3, p3.yzx + 33.33 ); return fract( ( p3.x + p3.y ) * p3.z ); }
    vec3 pic( vec2 p ) { return texture2D( tDiffuse, p ).rgb; }
    void main() {
      vec2 dc = vUv - 0.5; float fe = 0.0;
      if ( uFear > 0.002 ) { float an = atan( dc.y, dc.x ); fe = length( dc ) * 2.0 + 0.05 * sin( an * 3.0 + uTime * 0.53 ) + 0.035 * sin( an * 5.0 - uTime * 0.81 ) + 0.02 * sin( an * 11.0 + uTime * 1.3 ); }   /* how far out, on an edge that creeps */
      vec3 c; vec2 uvG = vUv - dc * uPulse * uFear * 0.016; vec4 dG = vec4( 0.0 );   /* where this pixel looks: straight ahead, or bent by a drop on the glass */
      if ( uDrops > 0.5 ) { dG = texture2D( tDrops, vUv ); vec2 o = dG.r > 0.002 ? ( dG.rg * 255.0 - 128.0 ) / 127.0 : vec2( 0.0 ); o *= abs( o ) * vec2( 0.16 / uAspect, 0.16 ); uvG = clamp( vUv + o, 0.001, 0.999 ); if ( texture2D( tDrops, uvG ).r < 0.002 ) { uvG = clamp( vUv + o * 0.25, 0.001, 0.999 ); if ( texture2D( tDrops, uvG ).r < 0.002 ) uvG = vUv; } }   /* never into the cabin */
      c.r = texture2D( tDiffuse, uvG - dc * uCA ).r; c.g = texture2D( tDiffuse, uvG ).g; c.b = texture2D( tDiffuse, uvG + dc * uCA ).b;
      if ( uFear > 0.002 ) { float b = min( 1.0, uFear * 1.15 ) * smoothstep( 0.95 - 0.6 * min( uFear, 1.0 ), 1.45 - 0.45 * min( uFear, 1.0 ), fe ); if ( b > 0.01 ) { vec2 r = vec2( 0.009 / max( uAspect, 1.0 ), 0.009 * min( uAspect, 1.0 ) ) * ( 0.4 + b + 0.35 * uPulse ), s = vec2( cos( uTime * 0.6 ), sin( uTime * 0.6 ) ); vec2 t = vec2( - s.y, s.x );
        c = mix( c, ( pic( uvG + r * s ) + pic( uvG - r * s ) + pic( uvG + r * t ) + pic( uvG - r * t ) + pic( uvG + r * ( s + t ) * 0.4 ) ) * 0.2, min( 1.0, b * 1.6 ) ); } }   /* the edges swim */
      c = mix( c * ( 1.0 - 0.8 * dG.b ), uBreathC, dG.a );
      c = max( c * uGain + uLift * ( 1.0 - c ), 0.0 );
      c = pow( c, 1.0 / uGamma );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      float mx = max( c.r, max( c.g, c.b ) ), dim = uDim * ( 1.0 - smoothstep( 0.14, 0.56, mx ) );   // in the dark the eye loses colour, green first of all; whatever a lamp or a neon tube lights keeps it
      c.g -= dim * 0.45 * max( 0.0, c.g - max( c.r, c.b ) );
      c = mix( vec3( l ), c, uSat * ( 1.0 - 0.42 * dim ) * ( 1.0 - 0.4 * min( uFear, 1.0 ) ) );
      { vec3 k = clamp( c, 0.0, 1.0 ), lo = 0.44 * pow( k / 0.44, vec3( uContrast ) ), hi = 1.0 - 0.56 * pow( ( 1.0 - k ) / 0.56, vec3( uContrast ) ); c = mix( lo, hi, step( 0.44, k ) ); }   // an S-curve: shadows get deeper without ever clipping to black
      c *= mix( uShadowTint, uHighTint, smoothstep( 0.05, 0.75, l ) );
      float v = length( dc * vec2( uAspect, 1.0 ) );
      if ( uSight > 0.002 ) { float red = smoothstep( 0.1, 0.34, c.r - max( c.g, c.b * 0.9 ) * 1.3 ), y = pow( clamp( l, 0.0, 1.0 ), 0.72 ); y = mix( y, y * y * ( 3.0 - 2.0 * y ), 0.45 ); vec3 ash = y * mix( vec3( 0.8, 0.97, 1.1 ), vec3( 1.04, 1.02, 0.98 ), y );
        c = mix( c, mix( ash, vec3( c.r * 1.12, c.g * 0.62, c.b * 0.55 ), red ), uSight ); c *= 1.0 - uSight * 0.6 * smoothstep( 0.4, 1.02, v + 0.02 * sin( atan( dc.y, dc.x ) * 5.0 + uTime * 1.7 ) );
        vec4 gh = texture2D( tSight, uvG ); c *= 1.0 - gh.a; c += gh.rgb * ( 1.0 - 0.8 * c ); }   /* Second Sight: ash, and whatever is red, and the dead laid over it */
      c *= 1.0 - uVignette * smoothstep( 0.35, 1.05, v );
      if ( uFear > 0.002 ) c *= 1.0 - min( 1.0, uFear * 1.05 ) * smoothstep( 1.08 - 0.6 * uFear - 0.05 * uPulse, 1.62 - 0.5 * uFear, fe );
      float g = h12( vUv * uRes + fract( uTime * 7.13 ) * 931.0 ) - 0.5;
      c += g * uGrain * ( 1.15 - l );
      float lb = uLetterbox * 0.5 * ( 1.0 - ( uRes.y / uRes.x ) * 2.39 );
      if ( lb > 0.0 && ( vUv.y < lb || vUv.y > 1.0 - lb ) ) c = vec3( 0.0 );
      gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), 1.0 );
    }`,
};

// ---------- phones: the last four steps in one ----------
// The glow, the film curve, the smoothing of edges and the grade are one pass here. Each step of its own would mean writing the whole picture to memory and reading it back.
class GlowPass extends UnrealBloomPass {   // makes the glow and leaves it to FinishPass to lay it on
  render(r, writeBuffer, readBuffer) {
    const q = this._fsQuad, V = this.renderTargetsVertical, H = this.renderTargetsHorizontal, to = (rt, m) => { q.material = m; r.setRenderTarget(rt); q.render(r); }; this.highPassUniforms.tDiffuse.value = readBuffer.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; to(this.renderTargetBright, this.materialHighPassFilter); let from = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; to(H[i], m); u.colorTexture.value = H[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; to(V[i], m); from = V[i]; }
    const c = this.compositeMaterial.uniforms; c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; c.bloomTintColors.value = this.bloomTintColors; to(H[0], this.compositeMaterial);
  }
}
class FinishPass extends Pass {
  constructor() {
    super(); this.uniforms = { ...THREE.UniformsUtils.clone(GradeShader.uniforms), tGlow: { value: null }, toneMappingExposure: { value: 1 } }; const g = GradeShader.fragmentShader;
    this.material = new THREE.RawShaderMaterial({ name: 'finish', uniforms: this.uniforms, depthTest: false, depthWrite: false, vertexShader: 'precision highp float; attribute vec3 position; attribute vec2 uv; varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: `precision highp float;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    uniform sampler2D tGlow;
    float lm( vec3 c ) { float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); return sqrt( l / ( l + 0.6 ) ); }   /* about as bright as the finished picture will be */
    vec3 dn( vec3 c ) { return c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ); }
    vec3 up( vec3 c ) { return c / max( 1.0 - max( c.r, max( c.g, c.b ) ), 1e-3 ); }
    ` + g.replace('return texture2D( tDiffuse, p ).rgb;', 'return sRGBTransferOETF( vec4( AgXToneMapping( texture2D( tDiffuse, p ).rgb + texture2D( tGlow, p ).rgb ), 1.0 ) ).rgb;').replace(/c\.r = texture2D[^\n]*\n/, `c = texture2D( tDiffuse, uvG ).rgb;
      { vec2 px = 1.0 / uRes; vec3 A = texture2D( tDiffuse, uvG + px * vec2( - 0.5, - 0.5 ) ).rgb, B = texture2D( tDiffuse, uvG + px * vec2( 0.5, - 0.5 ) ).rgb, D = texture2D( tDiffuse, uvG + px * vec2( - 0.5, 0.5 ) ).rgb, E = texture2D( tDiffuse, uvG + px * vec2( 0.5, 0.5 ) ).rgb; float m = lm( c ), a = lm( A ), b = lm( B ), d = lm( D ), e = lm( E );
        vec3 nb = max( ( A + B + D + E - c ) / 3.0, 0.0 );   /* exactly the pixels round this one, without it */
        float lo = min( m, min( min( a, b ), min( d, e ) ) ), hi = max( m, max( max( a, b ), max( d, e ) ) );
        if ( hi - lo > max( 0.04, hi * 0.125 ) ) {   /* a hard edge: average along it, never across it */
          vec2 dir = vec2( ( d + e ) - ( a + b ), ( a + d ) - ( b + e ) ); dir = clamp( dir / ( min( abs( dir.x ), abs( dir.y ) ) + max( ( a + b + d + e ) * 0.03, 0.008 ) ), - 6.0, 6.0 ) * px;
          vec3 s1 = 0.5 * ( dn( texture2D( tDiffuse, uvG - dir / 6.0 ).rgb ) + dn( texture2D( tDiffuse, uvG + dir / 6.0 ).rgb ) ), s2 = 0.5 * s1 + 0.25 * ( dn( texture2D( tDiffuse, uvG - dir * 0.5 ).rgb ) + dn( texture2D( tDiffuse, uvG + dir * 0.5 ).rgb ) ); float l2 = lm( up( s2 ) ); c = up( l2 < lo || l2 > hi ? s1 : s2 );
          c = mix( c, nb, 0.85 * smoothstep( 0.55, 0.95, abs( ( a + b + d + e ) * 0.25 - m ) / ( hi - lo ) ) );   /* a pixel that stands all alone (a leaf seen from its edge) gives way to its neighbours */
        } }
      c = sRGBTransferOETF( vec4( AgXToneMapping( c + texture2D( tGlow, uvG ).rgb ), 1.0 ) ).rgb;
`) }); if (!this.material.fragmentShader.includes('AgXToneMapping( c + ')) console.warn('finish pass: the grade changed'); this.q = new FullScreenQuad(this.material);
  }
  render(r, writeBuffer, readBuffer) { this.uniforms.tDiffuse.value = readBuffer.texture; this.uniforms.tGlow.value = bloomPass.enabled ? bloomPass.renderTargetsHorizontal[0].texture : FinishPass.none ||= (() => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })(); this.uniforms.toneMappingExposure.value = r.toneMappingExposure; r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q.render(r); }
  dispose() { this.material.dispose(); this.q.dispose(); }
}
const ONE_PASS = () => P().stillShadow && QS.get('onepass') !== '0';

// ---------- composer ----------
let composer, renderPass, fogLightPass, bloomPass, outputPass, aaPass, gradePass, aoPass;
let viewW = innerWidth, viewH = innerHeight;
// Resolution that follows the machine: start at a sensible pixel density, climb while frames are quick, back off when they are slow.
// A phone screen is about 2.6 pixels per CSS pixel, so a fixed 0.8 looked like a blown-up thumbnail; a fixed 2.0 would crawl on an old phone.
const DRES = { dpr: 0, n: 0, sum: 0, wait: 3000, good: 0, ceil: 9, ceilT: 0, before: 0, from: 0 };
const maxDpr = () => Math.min(devicePixelRatio || 1, P().maxDPR), minDpr = () => Math.min(maxDpr(), P().minDPR);
function curDpr() { if (!DRES.dpr) DRES.dpr = Math.min(maxDpr(), P().startDPR); return clamp(DRES.dpr, minDpr(), maxDpr()); }
function setRenderDpr(d) {
  DRES.dpr = d; const dpr = curDpr(), w = Math.floor(viewW * dpr), h = Math.floor(viewH * dpr);
  renderer.setPixelRatio(dpr); renderer.setSize(viewW, viewH, false); composer.setSize(w, h); gradePass.uniforms.uRes.value.set(w, h); initReflections();
}
function updateDres(ms, now) {   // ms: time since the last frame, measured, not clamped
  if (TEST_MODE || document.hidden || ms > 400) { DRES.n = DRES.sum = 0; return; }
  if (DRES.wait > 0) { DRES.wait -= ms; return; }
  DRES.n++; DRES.sum += ms; if (DRES.sum < 1500 || DRES.n < 15) return;
  const avg = DRES.sum / DRES.n, cur = curDpr(); DRES.n = DRES.sum = 0;
  if (DRES.before) {   // did the last cut help? if not, pixels are not the bottleneck: take it back and leave it alone for a while
    const helped = avg < DRES.before * 0.92; DRES.before = 0;
    if (!helped) { DRES.wait = 25000; DRES.ceil = 9; setRenderDpr(DRES.from); return; }
  }
  const slow = P().stillShadow ? 25 : 36, quick = P().stillShadow ? 18.4 : 21.5; if (avg > slow && cur > minDpr() + 0.01) { DRES.before = avg; DRES.from = cur; DRES.ceil = cur; DRES.ceilT = now; DRES.good = 0; DRES.wait = 400; setRenderDpr(Math.max(minDpr(), cur * (avg > 55 ? 0.72 : 0.85))); }
  else if (avg < quick && cur < maxDpr() - 0.01) { if (++DRES.good >= 2 && (cur * 1.15 < DRES.ceil * 0.99 || now - DRES.ceilT > 60000)) { DRES.good = 0; DRES.wait = 400; setRenderDpr(Math.min(maxDpr(), cur * 1.15)); } }
  else DRES.good = 0;
}
function buildComposer() {
  if (composer) { composer.dispose?.(); }
  const dpr = curDpr();
  renderer.setPixelRatio(dpr); renderer.setSize(viewW, viewH, false);
  const w = Math.floor(viewW * dpr), h = Math.floor(viewH * dpr);
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1); composer.setSize(w, h);
  if (renderPass) renderPass.dispose(); renderPass = new ScenePass(scene, camera, w, h); composer.addPass(renderPass);
  fogLightPass = new FogLightPass(); fogLightPass.u.uStrength.value = SETTINGS.vol && P().vol ? 1 : 0; fogLightPass.u.uAOOn.value = QS.get('ao') === '0' ? 0 : 1; composer.addPass(fogLightPass);
  aoPass = null;
  if (SETTINGS.ao && P().ao) {
    aoPass = new GTAOPass(scene, camera, w, h);
    aoPass.output = GTAOPass.OUTPUT.Default; aoPass.blendIntensity = 0.8;
    aoPass.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 12, distanceFallOff: 1.0, screenSpaceRadius: false });
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(aoPass);
  }
  bloomPass = new (ONE_PASS() ? GlowPass : UnrealBloomPass)(new THREE.Vector2(w * P().bloomRes, h * P().bloomRes), 0.55, 0.62, 0.92); bloomPass.enabled = SETTINGS.bloom; composer.addPass(bloomPass);
  bloomPass.materialHighPassFilter.fragmentShader = `
    uniform sampler2D tDiffuse; uniform vec3 defaultColor; uniform float defaultOpacity; uniform float luminosityThreshold; uniform float smoothWidth; varying vec2 vUv;
    void main() { vec4 texel = texture2D( tDiffuse, vUv ); float v = luminance( texel.xyz );
      float k = max( v - luminosityThreshold, 0.0 ) / max( v, 1e-4 );   // soft knee: only what is above the threshold glows, so a bright wall no longer turns into a blob
      gl_FragColor = vec4( texel.rgb * k, 1.0 ); }`;
  bloomPass.materialHighPassFilter.needsUpdate = true;
  { const f = bloomPass.compositeMaterial.uniforms.bloomFactors.value; const want = [1.0, 0.55, 0.26, 0.1, 0.04]; for (let i = 0; i < f.length; i++) f[i] = want[i] ?? 0; }
  if (ONE_PASS()) composer.addPass(gradePass = new FinishPass());
  else {
    outputPass = new OutputPass(); composer.addPass(outputPass);
    aaPass = P().aa === 'smaa' ? new SMAAPass() : new FXAAPass(); composer.addPass(aaPass);
    gradePass = new ShaderPass(GradeShader); composer.addPass(gradePass);
  }
  gradePass.uniforms.uRes.value.set(w, h); gradePass.uniforms.uAspect.value = w / h;
  composer.setSize(w, h);
  initReflections();
}
function onResize() {
  viewW = innerWidth; viewH = innerHeight; camera.aspect = viewW / viewH; camera.updateProjectionMatrix(); buildComposer();
}

// ---------- planar reflections for the flat town ground (High and Ultra) ----------
const REFL = { rt: null, cam: new THREE.PerspectiveCamera(), plane: new THREE.Plane(), clip: new THREE.Vector4(), q: new THREE.Vector4(), n: new THREE.Vector3(0, 1, 0),
  rpos: new THREE.Vector3(), cpos: new THREE.Vector3(), rot: new THREE.Matrix4(), look: new THREE.Vector3(), view: new THREE.Vector3(), target: new THREE.Vector3() };
REFL.cam.layers.set(0);
function initReflections() {
  if (REFL.rt) { REFL.rt.dispose(); REFL.rt = null; }
  const s = SETTINGS.refl ? P().refl : 0;
  if (!s) { U.reflOn.value = 0; return; }
  const dpr = renderer.getPixelRatio();
  REFL.rt = new THREE.WebGLRenderTarget(Math.max(64, Math.floor(viewW * dpr * s)), Math.max(64, Math.floor(viewH * dpr * s)), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  U.reflTex.value = REFL.rt.texture; U.reflOn.value = 1;
}
function renderReflection() {
  if (!REFL.rt) return;
  const y = U.reflY.value;
  if (camera.position.y < y + 0.05 || Math.abs(camera.position.y - y) > 140) { return; }
  const R = REFL, cam = R.cam;
  R.rpos.set(camera.position.x, y, camera.position.z);
  R.cpos.setFromMatrixPosition(camera.matrixWorld);
  R.rot.extractRotation(camera.matrixWorld);
  R.look.set(0, 0, -1).applyMatrix4(R.rot).add(R.cpos);
  R.view.subVectors(R.rpos, R.cpos).reflect(R.n).negate().add(R.rpos);
  R.target.subVectors(R.rpos, R.look).reflect(R.n).negate().add(R.rpos);
  cam.position.copy(R.view); cam.up.set(0, 1, 0).applyMatrix4(R.rot).reflect(R.n); cam.lookAt(R.target);
  cam.near = camera.near; cam.far = camera.far; cam.fov = camera.fov; cam.aspect = camera.aspect;
  cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
  U.reflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  R.plane.setFromNormalAndCoplanarPoint(R.n, R.rpos).applyMatrix4(cam.matrixWorldInverse);
  R.clip.set(R.plane.normal.x, R.plane.normal.y, R.plane.normal.z, R.plane.constant);
  const pm = cam.projectionMatrix.elements;
  R.q.x = (Math.sign(R.clip.x) + pm[8]) / pm[0]; R.q.y = (Math.sign(R.clip.y) + pm[9]) / pm[5]; R.q.z = -1.0; R.q.w = (1.0 + pm[10]) / pm[14];
  R.clip.multiplyScalar(2.0 / R.clip.dot(R.q));
  pm[2] = R.clip.x; pm[6] = R.clip.y; pm[10] = R.clip.z + 1.0 - 0.003; pm[14] = R.clip.w;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const prevOn = U.reflOn.value, sm = renderer.shadowMap, due = sm.needsUpdate; U.reflOn.value = 0; sm.needsUpdate = false;   // the shadow map is drawn with the main picture, which sees every layer
  mirrorTrees(true); renderer.setRenderTarget(R.rt); renderer.clear(); renderer.render(scene, cam);
  mirrorTrees(false); renderer.setRenderTarget(null); U.reflOn.value = prevOn; sm.needsUpdate = due;
}

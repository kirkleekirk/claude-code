
// =====================================================================================
// RENDER — renderer, height fog, wet surfaces, sky, environment, light pool, post stack
// =====================================================================================
const canvasEl = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: TEST_MODE });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9aa3a2, 0.0005);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 16000);
camera.layers.enable(1); camera.layers.enable(2);
scene.add(camera);
const LAYER_RAIN = 1, LAYER_GROUND = 2;

// ---------- global shared uniforms ----------
const U = {
  time: { value: 0 }, wet: { value: 0.85 }, rain: { value: 0.5 }, pudTh: { value: 0.52 }, noise: { value: null },
  reflTex: { value: null }, reflMat: { value: new THREE.Matrix4() }, reflOn: { value: 0 }, reflY: { value: 0.0 },
  wind: { value: new THREE.Vector2(1.4, 0.5) }, night: { value: 0 }, windows: { value: 0 },
};
// Height-fog uniforms injected into every built-in material (plain objects are shared, not cloned)
const FOGU = {
  uHFog: { value: { x: 0.02, y: 0.035, z: 0.0, w: 2.0 } },      // density at base, falloff, base height, start distance
  uHFog2: { value: { x: 0.6, y: 0.0, z: 0.0, w: 0.0 } },        // noise amount, time, -, -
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
    float lat = vRoadUV.x, along = vRoadUV.y;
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
    if ( uRoadP.w > 1.5 ) { // old country-town asphalt: crumbling edges, patches, cracks sealed with tar
      float en = texture2D( uNoise, vec2( along * 0.11, lat * 0.3 ) ).b * 0.7 + texture2D( uNoise, vWP.xz * 0.31 ).g * 0.5;
      float crumble = smoothstep( uRoadP.x - 0.65 - en * 0.5, uRoadP.x - 0.05, abs( lat ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.19, 0.17 ), crumble * 0.75 );
      float patchN = texture2D( uNoise, vWP.xz * 0.045 + 3.1 ).a;
      diffuseColor.rgb *= mix( 1.0, 0.72, smoothstep( 0.55, 0.57, patchN ) );
      float tar = smoothstep( 0.012, 0.0, abs( texture2D( uNoise, vWP.xz * 0.09 ).g - 0.5 ) ) * 0.8;
      diffuseColor.rgb *= 1.0 - tar * 0.55;
      puddle = max( puddle, crumble * 0.9 * smoothstep( 0.15, 0.6, uWet ) * smoothstep( 0.4, 0.7, en ) );
    } else if ( uRoadP.w > 0.5 ) { // parking lane edge (Main Street): thin white line between travel and parking lanes
      float e = abs( abs( lat ) - ( uRoadP.x - 2.5 ) );
      float l3 = ( 1.0 - smoothstep( 0.0, 0.015, e - 0.05 ) ) * step( 0.5, fract( along / 6.0 ) );
      if ( l3 > paintMask ) pc = vec3( 0.6, 0.6, 0.58 );
      paintMask = max( paintMask, l3 * 0.8 );
    }
    paintMask *= wear;
    diffuseColor.rgb = mix( diffuseColor.rgb, pc, paintMask * 0.85 );
    float edge = smoothstep( uRoadP.x - 1.1, uRoadP.x - 0.1, abs( lat ) );
    diffuseColor.rgb *= mix( 1.0, 0.72, edge );
    puddle = max( puddle, edge * 0.85 * smoothstep( 0.35, 0.75, texture2D( uNoise, vWP.xz * 0.06 ).r ) * smoothstep( 0.15, 0.6, uWet ) );
    puddle *= mix( 0.22 + 0.3 * uRain, 1.0, smoothstep( uRoadP.x * 0.4, uRoadP.x * 0.85, abs( lat ) ) );
    float lane = abs( abs( lat ) - max( uRoadP.x - 4.0, 1.6 ) );
    float tracks = ( 1.0 - smoothstep( 0.18, 0.45, abs( lane - 0.75 ) ) ) * ( 1.0 - paintMask );
    diffuseColor.rgb *= mix( 1.0, 0.9, tracks * 0.6 );
  }`;
function wetMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: o.roughness ?? 1, metalness: o.metalness ?? 0, vertexColors: !!o.vcol, envMapIntensity: o.envI ?? 1, side: o.side ?? THREE.FrontSide });
  if (o.tex) { if (o.tex.map) m.map = o.tex.map; if (o.tex.normalMap) m.normalMap = o.tex.normalMap; if (o.tex.roughnessMap) m.roughnessMap = o.tex.roughnessMap; }
  if (o.normalScale !== undefined) m.normalScale.set(o.normalScale, o.normalScale);
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 1; }
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  const pud = o.puddles || 0, refl = !!o.reflect, mark = !!o.markings;
  const wetP = { value: new THREE.Vector4(o.wetRough ?? 0.45, o.wetReflect ?? 0.35, o.wetScale ?? 1.0, pud) };
  const roadP = { value: new THREE.Vector4(o.roadHalf ?? 3.6, o.centerLine === 2 ? 2 : o.centerLine ? 1 : 0, o.edgeLines ? 1 : 0, o.parkLines ? 1 : o.ragged ? 2 : 0) };
  const wetDark = { value: o.wetDark ?? 0.62 };
  const ripples = P().ripples;
  m.customProgramCacheKey = () => `wet${pud > 0 ? 1 : 0}${refl ? 1 : 0}${mark ? 1 : 0}${ripples}${o.grime ? 'g' : ''}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: U.time, uWet: U.wet, uRain: U.rain, uPudTh: U.pudTh, uNoise: U.noise, uWetP: wetP, uWetDark: wetDark, uRoadP: roadP, uReflTex: U.reflTex, uReflMat: U.reflMat, uReflOn: U.reflOn, uReflY: U.reflY });
    sh.defines = sh.defines || {}; sh.defines.RIPPLE_LAYERS = ripples; if (o.grime) sh.defines.WALL_GRIME = 1;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP;
        ${mark ? 'attribute vec2 roadUV; varying vec2 vRoadUV;' : ''}
        ${refl ? 'uniform mat4 uReflMat; varying vec4 vReflC;' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 wpx = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          wpx = instanceMatrix * wpx;
        #endif
        wpx = modelMatrix * wpx; vWP = wpx.xyz;
        ${mark ? 'vRoadUV = roadUV;' : ''}
        ${refl ? 'vReflC = uReflMat * vec4( vWP, 1.0 );' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP;
        uniform float uTime; uniform float uWet; uniform float uRain; uniform float uPudTh; uniform float uWetDark;
        uniform sampler2D uNoise; uniform vec4 uWetP; uniform vec4 uRoadP;
        ${mark ? 'varying vec2 vRoadUV;' : ''}
        ${refl ? 'uniform sampler2D uReflTex; uniform float uReflOn; uniform float uReflY; varying vec4 vReflC;' : ''}
        ${pud > 0 ? RIPPLE_GLSL : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wetF = uWet * uWetP.z;
        float paintMask = 0.0;
        float macro = texture2D( uNoise, vWP.xz * 0.0125 ).r;
        diffuseColor.rgb *= 0.84 + 0.32 * macro;
        #ifdef WALL_GRIME
        {
          float vert = 1.0 - abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ).y );
          float gn = texture2D( uNoise, vec2( vWP.x + vWP.z, vWP.y * 3.0 ) * 0.37 ).b;
          diffuseColor.rgb *= mix( 1.0, mix( 0.55, 0.85, gn ), vert * ( 1.0 - smoothstep( 0.1, 1.1 + gn * 0.6, vWP.y ) ) );
          diffuseColor.rgb *= mix( 1.0, 0.86 + 0.14 * gn, vert * smoothstep( 2.5, 9.0, vWP.y ) * 0.6 );
        }
        #endif
        float puddle = 0.0;
        ${pud > 0 ? `
        float pn = texture2D( uNoise, vWP.xz * 0.052 ).g * 0.55 + texture2D( uNoise, vWP.xz * 0.19 ).b * 0.3 + texture2D( uNoise, vWP.xz * 0.011 ).r * 0.15;
        puddle = smoothstep( uPudTh, uPudTh + 0.09, pn ) * uWetP.w * smoothstep( 0.15, 0.6, uWet );` : ''}
        ${mark ? MARKINGS_GLSL : ''}
        diffuseColor.rgb *= mix( 1.0, uWetDark, wetF * ( 1.0 - paintMask * 0.5 ) );
        diffuseColor.rgb *= mix( 1.0, 0.68, puddle );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix( roughnessFactor, roughnessFactor * uWetP.x, wetF );
        roughnessFactor = mix( roughnessFactor, 0.42, paintMask );
        roughnessFactor = mix( roughnessFactor, 0.03, puddle );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${pud > 0 ? `
        {
          vec3 gN = normalize( vNormal );
          normal = normalize( mix( normal, gN, puddle * 0.93 ) );
          if ( uRain > 0.02 && puddle > 0.02 ) {
            vec2 rg = rainRipples( vWP.xz, uTime ) * uRain;
            vec3 rn = normalize( vec3( - rg.x, 1.0, - rg.y ) );
            vec3 rv = normalize( ( viewMatrix * vec4( rn, 0.0 ) ).xyz );
            normal = normalize( normal + ( rv - gN ) * puddle );
          }
        }` : ''}`)
      .replace('#include <opaque_fragment>', `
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
          float amt = clamp( F * ( puddle + wetF * uWetP.y * ( 1.0 - roughnessFactor ) ) * 1.15, 0.0, 0.95 );
          outgoingLight = mix( outgoingLight, rc, amt );
        }` : ''}
        #include <opaque_fragment>`);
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
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}
const sky = makeSkyMesh(9000); scene.add(sky);
sky.onBeforeRender = (r, s, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };

// ---------- environment (PMREM of the sky over a dark ground) ----------
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSky = makeSkyMesh(40); envScene.add(envSky);
const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x1b1e1a, fog: false });
const envGround = new THREE.Mesh(new THREE.CircleGeometry(80, 32), envGroundMat); envGround.rotation.x = -Math.PI / 2; envGround.position.y = -3; envScene.add(envGround);
let envRT = null, envStamp = -1;
function updateEnvironment(force) {
  const key = [SKYU.uHorizon.value.getHexString(), SKYU.uZenith.value.getHexString(), (SKYU.uNight.value * 20 | 0)].join();
  if (!force && key === envStamp) return; envStamp = key;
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
  if (s > 0) { sun.shadow.mapSize.set(s, s); sun.shadow.camera.left = -90; sun.shadow.camera.right = 90; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90; sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4; sun.shadow.intensity = 0.55;
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
}
const _shTmp = new THREE.Vector3();
function updateSunShadow() {
  if (!sun.castShadow) return;
  const dir = _shTmp.copy(sun.position).sub(sun.target.position).normalize();
  const c = camera.position, texel = 180 / P().shadow;
  const tx = Math.round(c.x / texel) * texel, tz = Math.round(c.z / texel) * texel;
  sun.target.position.set(tx, 0, tz); sun.position.set(tx + dir.x * 200, dir.y * 200, tz + dir.z * 200);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}

// ---------- light anchors and the dynamic light pool ----------
const LIGHTS = { anchors: [], spots: [], points: [], rects: [], timer: 0 };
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
function assignPool(pool, anchors) {
  const cp = camera.position; camera.getWorldDirection(_cf);
  const held = new Set(); for (const l of pool) if (l.userData.a && !l.userData.out) held.add(l.userData.a);
  const scored = anchors.filter((a) => a.level > 0.01).map((a) => { const dx = a.pos.x - cp.x, dy = a.pos.y - cp.y, dz = a.pos.z - cp.z; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); const front = (dx * _cf.x + dy * _cf.y + dz * _cf.z) / (d + 1e-3); return { a, s: d * (front < -0.2 ? 1.8 : 1.0) * (held.has(a) ? 0.7 : 1.0) }; }).sort((x, y) => x.s - y.s).slice(0, pool.length).map((x) => x.a);
  const want = new Set(scored);
  for (const l of pool) { const u = l.userData; if (!u.a) continue; if (want.has(u.a)) { u.out = false; want.delete(u.a); } else u.out = true; }   // a light that is no longer wanted dims out instead of snapping off
  for (const a of want) { const l = pool.find((x) => !x.userData.a); if (!l) break; l.userData.a = a; l.userData.f = 0; l.userData.out = false; }
}
function updateLightPool(dt) {
  LIGHTS.timer -= dt;
  if (LIGHTS.timer <= 0) { LIGHTS.timer = 0.2; assignPool(LIGHTS.spots, LIGHTS.anchors.filter((a) => a.dir)); assignPool(LIGHTS.points, LIGHTS.anchors.filter((a) => !a.dir)); }
  for (const l of [...LIGHTS.spots, ...LIGHTS.points]) {
    const u = l.userData, a = u.a; l.visible = true;   // never hidden: a changing light count would recompile every lit material
    if (!a) { l.intensity = 0; continue; }
    u.f = u.out ? Math.max(0, u.f - dt * 2.0) : Math.min(1, u.f + dt * 2.0);
    if (u.out && u.f <= 0) { u.a = null; u.out = false; l.intensity = 0; continue; }
    const e = u.f * u.f * (3 - 2 * u.f);
    l.color.copy(a.color); l.intensity = a.power * anchorLevel(a) * e; l.distance = a.distance; l.position.copy(a.pos);
    if (l.isSpotLight) { l.angle = a.angle; l.penumbra = a.penumbra; l.target.position.copy(a.pos).add(a.dir); l.target.updateMatrixWorld(); }
  }
}

// ---------- volumetric light glow (analytic in-scattering through fog) ----------
const FS_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
class FogLightPass extends Pass {
  constructor() {
    super();
    const N = 8;
    this.u = { tDiffuse: { value: null }, tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uLP: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, uLC: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, uLD: { value: Array.from({ length: N }, () => new THREE.Vector4(0, -1, 0, -2)) },
      uCount: { value: 0 }, uStrength: { value: 1 }, uExt: { value: 0.05 } };
    this.material = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: FS_VERT, depthTest: false, depthWrite: false, fragmentShader: `
      uniform sampler2D tDiffuse, tDepth; uniform mat4 uProjInv, uCamWorld; uniform vec3 uCamPos;
      uniform vec3 uLP[8]; uniform vec3 uLC[8]; uniform vec4 uLD[8]; uniform int uCount; uniform float uStrength; uniform float uExt;
      varying vec2 vUv;
      void main() {
        vec4 base = texture2D( tDiffuse, vUv );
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
        acc *= uStrength; acc /= 1.0 + acc * 0.6;   // soft shoulder so a close lamp can never paint a white blob
        gl_FragColor = vec4( base.rgb + acc, base.a );
      }` });
    this.fsQuad = new FullScreenQuad(this.material);
  }
  render(renderer, writeBuffer, readBuffer) {
    this.u.tDiffuse.value = readBuffer.texture; this.u.tDepth.value = readBuffer.depthTexture;
    this.u.uProjInv.value.copy(camera.projectionMatrixInverse); this.u.uCamWorld.value.copy(camera.matrixWorld); this.u.uCamPos.value.copy(camera.position);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsQuad.render(renderer);
  }
  dispose() { this.material.dispose(); this.fsQuad.dispose(); }
}
const FOGL = { slots: [] };
function updateFogLights(pass, dt = 0.016) {   // the nearest glowing lamps; each one fades in and out instead of popping when the set changes
  const cp = camera.position, N = Math.min(8, P().volLights), CAP = Math.min(8, N + 2), dens = VOL.density;
  const held = new Set(); for (const s of FOGL.slots) if (s.on) held.add(s.a);
  const want = new Set(LIGHTS.anchors.filter((a) => a.level > 0.01 && a.glow > 0).map((a) => ({ a, d: a.pos.distanceToSquared(cp) * (held.has(a) ? 0.55 : 1) })).sort((x, y) => x.d - y.d).slice(0, N).map((x) => x.a));
  for (const s of FOGL.slots) { s.on = want.has(s.a); if (s.on) want.delete(s.a); }
  for (const a of want) { if (FOGL.slots.length >= CAP) break; FOGL.slots.push({ a, w: dt > 0.2 ? 1 : 0, on: true }); }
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
    uVignette: { value: 0.35 }, uGrain: { value: 0.035 }, uTime: { value: 0 }, uAspect: { value: 1.6 }, uCA: { value: 0.0012 }, uLetterbox: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: FS_VERT,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 uLift, uGamma, uGain, uShadowTint, uHighTint; uniform float uSat, uContrast, uVignette, uGrain, uTime, uAspect, uCA, uLetterbox; uniform vec2 uRes;
    varying vec2 vUv;
    float h12( vec2 p ) { vec3 p3 = fract( vec3( p.xyx ) * 0.1031 ); p3 += dot( p3, p3.yzx + 33.33 ); return fract( ( p3.x + p3.y ) * p3.z ); }
    void main() {
      vec2 dc = vUv - 0.5;
      vec3 c;
      c.r = texture2D( tDiffuse, vUv - dc * uCA ).r; c.g = texture2D( tDiffuse, vUv ).g; c.b = texture2D( tDiffuse, vUv + dc * uCA ).b;
      c = max( c * uGain + uLift * ( 1.0 - c ), 0.0 );
      c = pow( c, 1.0 / uGamma );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      c = mix( vec3( l ), c, uSat );
      c = ( c - 0.5 ) * uContrast + 0.5;
      c *= mix( uShadowTint, uHighTint, smoothstep( 0.05, 0.75, l ) );
      float v = length( dc * vec2( uAspect, 1.0 ) );
      c *= 1.0 - uVignette * smoothstep( 0.35, 1.05, v );
      float g = h12( vUv * uRes + fract( uTime * 7.13 ) * 931.0 ) - 0.5;
      c += g * uGrain * ( 1.15 - l );
      float lb = uLetterbox * 0.5 * ( 1.0 - ( uRes.y / uRes.x ) * 2.39 );
      if ( lb > 0.0 && ( vUv.y < lb || vUv.y > 1.0 - lb ) ) c = vec3( 0.0 );
      gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), 1.0 );
    }`,
};

// ---------- composer ----------
let composer, renderPass, fogLightPass, bloomPass, outputPass, aaPass, gradePass, aoPass;
let viewW = innerWidth, viewH = innerHeight, renderScale = 1;
function buildComposer() {
  if (composer) { composer.dispose?.(); }
  const dpr = Math.min(devicePixelRatio || 1, P().maxDPR) * P().scale * renderScale;
  renderer.setPixelRatio(dpr); renderer.setSize(viewW, viewH, false);
  const w = Math.floor(viewW * dpr), h = Math.floor(viewH * dpr);
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true });
  rt.depthTexture = new THREE.DepthTexture(w, h);
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1); composer.setSize(w, h);
  renderPass = new RenderPass(scene, camera); composer.addPass(renderPass);
  fogLightPass = new FogLightPass(); fogLightPass.enabled = SETTINGS.vol && P().vol; composer.addPass(fogLightPass);
  aoPass = null;
  if (SETTINGS.ao && P().ao) {
    aoPass = new GTAOPass(scene, camera, w, h);
    aoPass.output = GTAOPass.OUTPUT.Default; aoPass.blendIntensity = 0.8;
    aoPass.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 12, distanceFallOff: 1.0, screenSpaceRadius: false });
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(aoPass);
  }
  bloomPass = new UnrealBloomPass(new THREE.Vector2(w * P().bloomRes, h * P().bloomRes), 0.55, 0.62, 0.92); bloomPass.enabled = SETTINGS.bloom; composer.addPass(bloomPass);
  bloomPass.materialHighPassFilter.fragmentShader = `
    uniform sampler2D tDiffuse; uniform vec3 defaultColor; uniform float defaultOpacity; uniform float luminosityThreshold; uniform float smoothWidth; varying vec2 vUv;
    void main() { vec4 texel = texture2D( tDiffuse, vUv ); float v = luminance( texel.xyz );
      float k = max( v - luminosityThreshold, 0.0 ) / max( v, 1e-4 );   // soft knee: only what is above the threshold glows, so a bright wall no longer turns into a blob
      gl_FragColor = vec4( texel.rgb * k, 1.0 ); }`;
  bloomPass.materialHighPassFilter.needsUpdate = true;
  { const f = bloomPass.compositeMaterial.uniforms.bloomFactors.value; const want = [1.0, 0.55, 0.26, 0.1, 0.04]; for (let i = 0; i < f.length; i++) f[i] = want[i] ?? 0; }
  outputPass = new OutputPass(); composer.addPass(outputPass);
  aaPass = P().aa === 'smaa' ? new SMAAPass() : new FXAAPass(); composer.addPass(aaPass);
  gradePass = new ShaderPass(GradeShader); composer.addPass(gradePass);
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
  const prevOn = U.reflOn.value; U.reflOn.value = 0;
  renderer.setRenderTarget(R.rt); renderer.clear(); renderer.render(scene, cam);
  renderer.setRenderTarget(null); U.reflOn.value = prevOn;
}

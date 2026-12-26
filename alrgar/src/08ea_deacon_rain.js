// =====================================================================================
// THE DEACON IN THE RAIN — the wipers, the drops on its glass as Wade sees them from the seat, and the spray every car drags behind it.
//   WIPES   the wipers: they run by themselves when it rains (mode null) until he works the knob (C, or the button): off, slow, fast.
//           t[] remembers when a blade last crossed each angle, so the glass knows how long every spot has been left to the rain: it works at any speed.
//   DROPS   a picture of the glass from the seat: how far each drop bends the view (red, green), how much it darkens it (blue), breath on the glass (alpha).
//           The last pass of the picture (GradeShader / FinishPass) bends what lies behind it. Only drawn at the wheel; its program is built while loading.
//   SPRAY   soft wisps from the wheels on a wet road, lit by the lamps around and red from the tail lamps.
// =====================================================================================
const WIPES = { mode: null, lvl: 0, ph: 0, rate: 0, rest: 0, k: 1, N: 64, t: new Float32Array(64).fill(-1e3), tex: null, wet: 0, flow: 0, side: 0, go: 0 };   // k: the story can slow them down
const WIPE_NAMES = ['Wipers off', 'Wipers slow', 'Wipers fast'];
function wiperKey() { const D = DRIVE, W = WIPES; if (!D.on) return; W.mode = ((W.mode ?? W.lvl) + 1) % 3; W.lvl = W.mode; W.rest = 0; showToast(WIPE_NAMES[W.mode]); $('tWipe')?.classList.toggle('lit', W.mode > 0); D.click?.(); }
function wiperStep(dt) {
  const D = DRIVE, W = WIPES, r = STATE.rain, now = U.time.value, power = D.run > 0; W.wet = clamp(W.wet + dt * (r > 0.02 ? 0.12 + 0.35 * r : -0.02), 0, 1);
  if (!D.on) W.mode = null; const want = !power ? 0 : W.mode ?? (r > 0.62 ? 2 : r > 0.05 ? 1 : 0); if (want !== W.lvl) { W.lvl = want; W.rest = 0; $('tWipe')?.classList.toggle('lit', want > 0 && D.on); }
  const pause = W.mode === null && W.lvl === 1 && r < 0.25 ? 2.2 : 0; if (W.rest > 0) W.rest -= dt;
  if (power && W.rest <= 0 && (W.lvl > 0 || W.ph > 0)) { const f = (W.lvl === 2 ? 1.12 : 0.72) * W.k, a = W.ph; W.ph += dt * f; const at = (p) => WIPER.a0 + (WIPER.a1 - WIPER.a0) * (0.5 - 0.5 * Math.cos(6.28318 * Math.min(1, p))), i = (x) => (x - WIPER.a0) / (WIPER.a1 - WIPER.a0) * (W.N - 1), p = i(at(a)), q = i(at(W.ph)); for (let k = Math.ceil(Math.min(p, q)); k <= Math.floor(Math.max(p, q)); k++) W.t[k] = now; if (Math.abs(q - p) > 0 && (a < 0.5) !== (W.ph < 0.5)) W.t[W.N - 1] = now;
    D.wipeA = at(W.ph); W.dir = W.ph < 0.5 ? 1 : -1; if (W.ph >= 1) { W.ph = W.lvl ? W.ph - 1 : 0; W.t[0] = now; W.rest = pause; if (pause) W.ph = 0; D.wiped?.(); } if (W.tex) W.tex.needsUpdate = true; }
  const v = Math.max(0, D.u), k = smooth(9, 21, v); W.go = lerp(W.go, k, 1 - Math.exp(-dt * 1.5)); W.flow = (W.flow + dt * lerp(0.055, -0.3, W.go) * (0.35 + 0.65 * r)) % 1000; W.side = (W.side + dt * 0.02 * v) % 1000;   // water runs down the glass at rest and up it at speed
}

const DROPS = { on: false, rt: null, scene: null, mesh: null, u: null, warm: 2, print: null, open: false };   // print: a hand on the glass { pane, x, y, turn, size, k, run }: pane 0 windshield, 1 his window, -1 hers, 2 rear; k above 0 breath in the shape of a hand, below 0 a hand wiped out of the breath; run: how far the water has run down from it. open: his window is rolled down
function buildDrops() {
  const Q = DASH.pane; if (!Q || DROPS.mesh) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q.p, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(Q.g, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(Q.k, 1)); g.setIndex(Q.i);
  WIPES.tex = new THREE.DataTexture(WIPES.t, WIPES.N, 1, THREE.RedFormat, THREE.FloatType); WIPES.tex.minFilter = WIPES.tex.magFilter = THREE.NearestFilter; WIPES.tex.generateMipmaps = false; WIPES.tex.needsUpdate = true;
  const u = DROPS.u = { tDepth: { value: null }, tWipe: { value: WIPES.tex }, uNoise: { value: TEX.noise }, uRes: { value: new THREE.Vector2(1, 1) }, uT: U.time, uRain: { value: 0 }, uWet: { value: 0 }, uFlow: { value: 0 }, uSide: { value: 0 }, uGo: { value: 0 }, uBreath: { value: 0 }, uHand: { value: new THREE.Vector4(0, 0, 0, 0.12) }, uHandK: { value: new THREE.Vector3(0, 0, 0) }, uOpen: { value: 0 }, uNF: { value: new THREE.Vector2(0.1, 1000) } };
  const P2 = WIPER.at.map((p) => `vec2( ${p[0].toFixed(4)}, ${p[1].toFixed(4)} )`), f = (x) => x.toFixed(4);
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: `attribute vec2 aG; attribute float aK; varying vec2 vG; varying float vK; varying vec4 vB;
      void main() { mat3 m = mat3( modelViewMatrix ); vec3 ax = abs( aK ) > 0.5 && aK < 1.5 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), ay = abs( aK ) < 0.5 ? vec3( 0.0, 0.54, - 0.84 ) : aK > 1.5 ? vec3( 0.0, 0.4, 0.92 ) : vec3( 0.0, 1.0, 0.0 );
        vB = vec4( ( m * ax ).xy, ( m * ay ).xy ); vG = aG; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `uniform sampler2D tDepth, tWipe, uNoise; uniform vec2 uRes, uNF; uniform float uT, uRain, uWet, uFlow, uSide, uGo, uBreath, uOpen; uniform vec4 uHand; uniform vec3 uHandK; varying vec2 vG; varying float vK; varying vec4 vB;
      vec2 off; float dark, since;
      float seg( vec2 p, vec2 a, vec2 b, float r ) { vec2 q = p - a, d = b - a; return length( q - d * clamp( dot( q, d ) / dot( d, d ), 0.0, 1.0 ) ) - r; }
      /* the print of a small hand: heel and pads touch, the hollow of the palm and the joints hardly do. Its height is 1 */
      float handAt( vec2 g ) {
        vec2 p = ( g - uHand.xy ) * vec2( vK > - 1.5 && vK < 0.5 ? - 1.0 : 1.0, 1.0 ); float c = cos( uHand.z ), s = sin( uHand.z ); p = vec2( c * p.x + s * p.y, c * p.y - s * p.x ) / uHand.w; if ( abs( p.x ) > 0.7 || p.y > 0.7 || p.y < - 2.6 ) return 0.0;
        float n = texture2D( uNoise, p * 0.6 + 0.3 ).b - 0.5, fine = texture2D( uNoise, p * 3.1 ).g - 0.5, e = 0.03 + 0.03 * n;
        vec2 bx = vec2( p.x * ( 1.0 - 0.45 * ( p.y + 0.17 ) ) - 0.4 * max( 0.0, - 0.3 - p.y ), p.y + 0.18 ); bx = abs( bx ) - vec2( 0.115, 0.115 ); float palm = length( max( bx, 0.0 ) ) + min( max( bx.x, bx.y ), 0.0 ) - 0.125;
        float f = seg( p, vec2( - 0.2, 0.13 ), vec2( - 0.245, 0.37 ), 0.05 ); f = min( f, seg( p, vec2( - 0.07, 0.16 ), vec2( - 0.085, 0.48 ), 0.053 ) ); f = min( f, seg( p, vec2( 0.06, 0.15 ), vec2( 0.085, 0.43 ), 0.05 ) ); f = min( f, seg( p, vec2( 0.185, 0.09 ), vec2( 0.25, 0.3 ), 0.043 ) ); f = min( f, seg( p, vec2( - 0.3, - 0.17 ), vec2( - 0.45, 0.03 ), 0.055 ) );
        float a = smoothstep( e, - 0.02, palm ) * ( 1.0 - 0.78 * smoothstep( 0.17, 0.05, length( ( p - vec2( 0.03, - 0.16 ) ) * vec2( 1.0, 0.8 ) ) + 0.12 * n + 0.05 * fine ) ) * ( 1.0 - 0.4 * smoothstep( 0.022, 0.0, abs( p.y + 0.075 - 0.5 * p.x * p.x + 0.12 * p.x ) ) ), b = smoothstep( e, - 0.02, f ) * ( 1.0 - 0.45 * smoothstep( 0.03, 0.0, abs( abs( p.y - 0.27 + 0.4 * abs( p.x ) ) - 0.06 ) ) );
        float w = max( a, b ) * ( 0.86 + 0.5 * fine ), y = - 0.4 - p.y;   /* and the water that runs from it */
        for ( int i = 0; i < 4; i ++ ) { float k = float( i ), x = - 0.17 + 0.115 * k + 0.02 * sin( p.y * 9.0 + k * 4.0 ), l = uHandK.z * ( 0.55 + 0.45 * fract( k * 0.618 + 0.4 ) ) * 2.0; if ( y > 0.0 && y < l ) w = max( w, 0.8 * smoothstep( 0.017, 0.006, abs( p.x - x ) ) * smoothstep( 0.0, 0.1, y ) ); if ( length( vec2( p.x - x, ( y - l ) * 0.7 ) ) < 0.022 * step( 0.02, l ) ) w = 1.0; }
        return clamp( w, 0.0, 1.0 ); }
      vec3 h3( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
      /* drops that fall, sit and shrink. One cell holds one drop at a time; each new one has its own place and size */
      void beads( vec2 g, float cell, float per, float dens, float bend, float s ) {
        vec2 q = g / cell; q.x += 0.5 * mod( floor( q.y ), 2.0 ); vec2 id = floor( q ), f = q - id - 0.5; vec3 h = h3( id + s ); float rate = ( 0.6 + 0.8 * h.x ) / per, ph = uT * rate + h.y * 9.0, n = floor( ph ), k = ph - n, age = k / rate; if ( age > since ) return;
        vec3 e = h3( id * 1.7 + n * 13.1 + s ); if ( e.z > dens ) return; float z = fract( e.z * 7.31 + h.z ), R = ( 0.13 + 0.3 * z * z ) * smoothstep( 0.0, 0.03, age ) * ( 1.0 - 0.35 * k ); vec2 d = ( f - ( e.xy - 0.5 ) * ( 0.96 - 2.0 * R ) ) / R; d.y *= 0.86; d.x += 0.16 * sin( d.y * 2.3 + h.z * 6.0 ); float l = dot( d, d ); if ( l > 1.0 ) return;
        float w = smoothstep( 1.0, 0.72, l ); off = mix( off, - d * bend * ( 0.55 + 0.45 * l ), w ); dark = mix( dark, 0.05 + 0.5 * smoothstep( 0.35, 1.0, l ) * ( 0.6 + 0.4 * d.y ), w ); }
      /* runners: a heavy drop that slides, the clean track it leaves, and small beads in the track. dir 1 runs toward smaller y */
      void runner( vec2 g, float flow, float sp, float dir, float cell, float len, float dens, float s ) {
        float x = g.x / cell, id = floor( x ); vec3 h = h3( vec2( id, s ) ); float own = 0.5 + h.x, y = ( g.y * dir + flow * own + 0.02 * sin( uT * ( 0.5 + h.y ) + h.z * 20.0 ) ) / len + h.y * 7.0, n = floor( y ), v = y - n; vec3 e = h3( vec2( id * 3.1 + s, n ) ); if ( e.x > dens ) return;
        float track = 0.11 * sin( g.y * 41.0 + h.z * 20.0 ) + 0.05 * sin( g.y * 97.0 + e.y * 9.0 ), X = ( x - id - 0.5 - ( e.y - 0.5 ) * 0.42 - track ) * cell, Y = ( v - 0.14 ) * len, r = 0.0032 + 0.0028 * e.z; vec2 d = vec2( X / r, Y / ( r * ( Y > 0.0 ? 2.2 : 1.15 ) ) ); float l = dot( d, d );
        if ( Y > 0.0 ) { float w = r * ( 0.75 - 0.5 * smoothstep( 0.0, 0.8, v ) ), a = smoothstep( w, w * 0.55, abs( X ) ) * smoothstep( 0.86, 0.5, v ); if ( a > 0.0 ) { since = min( since, mix( since, Y / max( sp * own, 0.004 ), step( 0.3, a ) ) ); off = mix( off, vec2( - X / w * 0.028, 0.004 * sin( g.y * 160.0 ) ), a * 0.8 ); dark = mix( dark, 0.12 * smoothstep( 0.3, 1.0, abs( X ) / w ), a ); } }
        if ( l < 1.0 ) { float w = smoothstep( 1.0, 0.7, l ); off = mix( off, - d * 0.17 * ( 0.55 + 0.45 * l ), w ); dark = mix( dark, 0.06 + 0.5 * smoothstep( 0.3, 1.0, l ) * ( 0.6 + 0.4 * d.y ), w ); since = mix( since, 0.0, step( l, 0.95 ) ); } }
      float wiped( vec2 g, vec2 c ) { vec2 d = g - c; float r = length( d ), a = atan( d.y, - d.x ); if ( r < ${f(WIPER.r0)} || r > ${f(WIPER.r1)} || a < ${f(WIPER.a0 - 0.01)} || a > ${f(WIPER.a1 + 0.01)} ) return 1e3;
        float x = clamp( ( a - ${f(WIPER.a0)} ) / ${f(WIPER.a1 - WIPER.a0)}, 0.0, 1.0 ) * 63.0, i = floor( x ); return max( 0.0, uT - max( texelFetch( tWipe, ivec2( int( i ), 0 ), 0 ).r, texelFetch( tWipe, ivec2( int( min( 63.0, i + 1.0 ) ), 0 ), 0 ).r ) ); }
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes; float zs = texture2D( tDepth, uv ).r, zn = uNF.x, zf = uNF.y; if ( zs < gl_FragCoord.z - 2e-5 || zn * zf / ( zf - zs * ( zf - zn ) ) < zn * zf / ( zf - gl_FragCoord.z * ( zf - zn ) ) + ( abs( vK ) < 0.5 ? 0.075 : 0.0 ) ) discard;   /* the wheel, a hand, the dashboard are in front of the glass; the wipers lie on it */
        if ( uOpen > 0.5 && vK > 0.5 && vK < 1.5 ) discard;
        off = vec2( 0.0 ); dark = 0.0; since = 1e3; bool front = abs( vK ) < 0.5; vec2 g = vG; float smear = 0.0, spd = mix( 0.055, 0.3, uGo );
        if ( front ) { float a = wiped( g, ${P2[0]} ), b = wiped( g, ${P2[1]} ); since = min( a, b ); vec2 c = a < b ? ${P2[0]} : ${P2[1]}; if ( since < 3.0 ) { float r = length( g - c ), t = atan( g.y - c.y, c.x - g.x ); smear = ( texture2D( uNoise, vec2( r * 9.0, t * 0.12 ) ).g - 0.5 ) * exp( - since * 3.5 ) + ( texture2D( uNoise, vec2( r * 31.0, t * 0.4 ) ).b - 0.5 ) * exp( - since * 5.0 ); } }
        float fresh = smoothstep( 0.0, 5.0, since ) * uWet, few = uWet * ( 0.25 + 0.75 * uRain );
        { vec2 fl = ( texture2D( uNoise, g * vec2( 3.1, 1.7 ) + vec2( 0.0, uFlow * 0.8 ) ).rb - 0.5 ) * 0.032 + ( texture2D( uNoise, g * vec2( 13.0, 9.0 ) + vec2( 0.0, uFlow * 2.0 ) ).gr - 0.5 ) * 0.02; off = fl * fresh * ( 0.35 + 0.65 * uRain ) + smear * vec2( 0.006, 0.009 ) * uWet; dark = 0.05 * fresh; }
        float dens = few * smoothstep( 0.15, 1.6, since ), dir = uGo > 0.5 ? - 1.0 : 1.0, spent = since;
        if ( front || vK > 1.5 ) { runner( g, front ? ( dir > 0.0 ? uFlow : - uFlow ) : uFlow, spd, front ? dir : 1.0, 0.031, 0.34, 0.75 * dens * ( front ? smoothstep( 0.0, 0.25, abs( uGo - 0.5 ) ) : 1.0 ), 3.0 ); }
        else { runner( g, uFlow, 0.05, 1.0, 0.036, 0.4, 0.6 * dens * ( 1.0 - uGo ), 5.0 ); if ( uGo > 0.02 ) { off = off.yx; runner( vec2( g.y + g.x * 0.12, g.x ), uSide, 0.3, 1.0, 0.03, 0.4, 0.7 * dens * uGo, 9.0 ); off = off.yx; } }
        beads( g + 0.37, 0.0085, 2.6, 0.75 * few, 0.05, 11.0 ); beads( g, 0.0155, 3.4, 0.6 * few, 0.09, 1.0 ); beads( g + 0.71, 0.034, 5.0, 0.42 * few, 0.15, 7.0 );
        float br = uBreath * ( 0.75 + 0.5 * texture2D( uNoise, g * 1.7 ).b );
        if ( abs( uHandK.y ) > 0.003 && abs( vK - uHandK.x ) < 0.5 ) { float w = handAt( g ); if ( uHandK.y > 0.0 ) { float veil = 0.24 * smoothstep( 1.25, 0.25, length( ( g - uHand.xy ) / uHand.w ) ); br = max( br, uHandK.y * max( w * 0.82, veil ) ); } else br *= 1.0 + uHandK.y * w * 0.94; }
        vec2 o = vec2( dot( off, vB.xz ), dot( off, vB.yw ) ); o = clamp( o / 0.16, - 1.0, 1.0 ); o = sign( o ) * sqrt( abs( o ) ); gl_FragColor = vec4( ( o * 127.0 + 128.0 ) / 255.0, clamp( dark, 0.0, 1.0 ), clamp( br, 0.0, 1.0 ) );
      }` });
  DROPS.mesh = new THREE.Mesh(g, m); DROPS.mesh.frustumCulled = false; DROPS.mesh.matrixAutoUpdate = false; DROPS.scene = new THREE.Scene(); DROPS.scene.matrixWorldAutoUpdate = false; DROPS.scene.add(DROPS.mesh); DROPS.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
}
const _drC = new THREE.Color();
function dropsPass(r) {   // from FogLightPass, when the depth of the scene is known
  const D = DRIVE, S = DROPS, u = gradePass?.uniforms; if (!u?.uDrops) return; if (!S.mesh) buildDrops(); const pane = STORY.cab > 0 ? STORY.pane : null, see = !!S.mesh && (D.inside || !!pane) && (WIPES.wet > 0.004 || S.u.uBreath.value > 0.004 || !!S.print), on = see || (S.mesh && S.warm > 0); u.uDrops.value = see ? 1 : 0; u.tDrops.value = S.rt?.texture ?? null; if (!on) return;
  const w = see ? sceneRT.width : 4, h = see ? sceneRT.height : 4; if (S.rt.width !== w || S.rt.height !== h) S.rt.setSize(w, h); if (!see) S.warm--;
  const q = S.u; { const h = S.print; q.uOpen.value = S.open ? 1 : 0; if (h) { q.uHand.value.set(h.x, h.y, h.turn || 0, h.size || 0.12); q.uHandK.value.set(h.pane, h.k, h.run || 0); } else q.uHandK.value.y = 0; } q.tDepth.value = sceneRT.depthTexture; q.uRes.value.set(w, h); q.uNF.value.set(camera.near, camera.far); q.uRain.value = STATE.rain; q.uWet.value = WIPES.wet; q.uFlow.value = WIPES.flow; q.uSide.value = WIPES.side; q.uGo.value = WIPES.go; S.geo ??= S.mesh.geometry; S.mesh.geometry = pane ? pane.geo : S.geo; S.mesh.matrixWorld.copy(pane ? pane.m : D.mb); u.uBreathC.value.setRGB(0.5, 0.53, 0.55).multiplyScalar((0.25 + 0.75 * (1 - LOOK.night)) * (S.print?.lum ?? 1));
  const ac = r.autoClear, cc = r.getClearColor(_drC), ca = r.getClearAlpha(); r.autoClear = false; r.setRenderTarget(S.rt); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(S.scene, camera); r.setClearColor(cc, ca); r.autoClear = ac;
}

// ---------------------------------------------------------------- spray
const SPRAY = { mesh: null, N: 0, head: 0, a: null, b: null, c: null, u: null, cars: [], tick: 0 };
function buildSpray() {
  const N = SPRAY.N = P().tex >= 1024 ? 300 : 150, base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); for (const k of ['a', 'b', 'c']) { const q = SPRAY[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('i' + k.toUpperCase(), q); } for (let i = 0; i < N; i++) SPRAY.a.array[i * 4 + 3] = -100; g.instanceCount = N;
  const R = RAIN.mat.uniforms, u = SPRAY.u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uAmb: { value: new THREE.Vector3() }, uRed: { value: 0 } }]); Object.assign(u, FOGU, { uTime: U.time, uNoise: { value: TEX.noise }, uLP: R.uLP, uLC: R.uLC, uLN: R.uLN, uWind: U.wind });
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fog: true,
    vertexShader: `attribute vec4 iA, iB, iC; uniform float uTime, uRed; uniform vec3 uAmb, uLP[8], uLC[8]; uniform int uLN; uniform vec2 uWind; varying vec2 vUv; varying vec4 vS; varying vec3 vL; varying float vH;
      ${THREE.ShaderChunk.fog_pars_vertex}
      void main() { float age = uTime - iA.w, k = age / iC.x; vUv = uv; vec3 p = iA.xyz + iB.xyz * ( 1.0 - exp( - 2.6 * age ) ) / 2.6 + vec3( uWind.x, 0.0, uWind.y ) * 0.25 * age * age * ( iC.z < - 1.5 ? 0.0 : 1.0 ); bool air = iC.z < - 0.5; p.y += air ? 0.09 * age : - 0.35 * age * age;   /* red below 0: breath or smoke, below -1.5: indoors */
        float s = iB.w * ( 0.45 + 1.9 * sqrt( clamp( k, 0.0, 1.0 ) ) ), ca = cos( iC.w ), sa = sin( iC.w ); vec2 q = mat2( ca, sa, - sa, ca ) * position.xy * s; vec3 rt = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] ); vec3 transformed = p + rt * q.x * 1.25 + up * q.y; float dist = length( cameraPosition - p );
        vec3 c = uAmb; for ( int i = 0; i < 8; i ++ ) { if ( i >= uLN ) break; vec3 d = uLP[ i ] - p; c += uLC[ i ] * 0.32 / ( 1.0 + dot( d, d ) * 0.05 ); } vL = c + vec3( 0.55, 0.022, 0.012 ) * uRed * max( iC.z, 0.0 ) * exp( - 3.2 * age ); vH = air ? 1.0 : transformed.y - iA.y;
        vS = vec4( iC.y * smoothstep( 0.0, 0.08, k ) * pow( max( 0.0, 1.0 - k ), 1.4 ) * ( air ? smoothstep( 0.3, 1.1, dist ) : smoothstep( 0.9, 3.4, dist ) ), fract( iC.w * 3.7 ), fract( iC.w * 9.1 ), age ); if ( k > 1.0 || age < 0.0 || vS.x < 0.003 ) transformed = vec3( 0.0, - 1000.0, 0.0 );
        vec4 mvPosition = viewMatrix * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition;
        ${THREE.ShaderChunk.fog_vertex}
      }`,
    fragmentShader: `uniform sampler2D uNoise; varying vec2 vUv; varying vec4 vS; varying vec3 vL; varying float vH;
      ${THREE.ShaderChunk.fog_pars_fragment}
      void main() { vec2 p = vUv - 0.5; float r = length( p ) * 2.0; if ( r > 1.0 ) discard; float n = texture2D( uNoise, vUv * 0.33 + vS.yz + vec2( 0.0, vS.w * 0.05 ) ).b * 0.65 + texture2D( uNoise, vUv * 1.3 + vS.zy ).g * 0.35;
        float a = vS.x * smoothstep( 0.3, 0.8, n + 0.45 * ( 1.0 - r ) - 0.1 ) * ( 0.55 + 0.9 * texture2D( uNoise, vUv * 3.1 + vS.yz ).r ) * smoothstep( 1.0, 0.35, r ) * smoothstep( - 0.02, 0.22, vH ); float f = 0.0;
        #ifdef USE_FOG
          f = alrgarFog( vFogWorldPos );
        #endif
        gl_FragColor = vec4( mix( vL, fogColor, f ) * a, a ); }` });
  const M = SPRAY.mesh = new THREE.Mesh(g, m); M.frustumCulled = false; M.layers.set(LAYER_RAIN); M.renderOrder = 9; scene.add(M);
}
function sprayPuff(x, y, z, vx, vy, vz, size, life, alpha, red) { const S = SPRAY, i = S.head * 4; S.head = (S.head + 1) % S.N; S.a.array.set([x, y, z, U.time.value - Math.random() * 0.016], i); S.b.array.set([vx, vy, vz, size], i); S.c.array.set([life, alpha, red, Math.random() * 6.283], i); S.dirty = true; S.until = Math.max(S.until || 0, U.time.value + life); }
function sprayStep(dt) {
  const S = SPRAY; if (!S.mesh) return; const wet = smooth(0.3, 0.9, U.wet.value), D = DRIVE, c = camera.position, t = U.time.value; if (wet > 0 && dt < 0.2) {
    const one = (rec, x, y, z, yaw, v, red, rate, mine) => { const s = Math.sin(yaw), co = Math.cos(yaw), k = smooth(5, 20, v) * wet; if (k <= 0.01) { rec.sprayN = 0; return; } rec.sprayN = Math.min(6, (rec.sprayN || 0) + dt * rate * (0.35 + 0.65 * k)); while (rec.sprayN >= 1) { rec.sprayN--; const e = Math.random() < 0.5 ? 1 : -1, back = !mine || Math.random() < 0.8 ? -1.7 : 1.25, w = e * (0.78 + Math.random() * 0.24), px = x + co * w + s * back, pz = z - s * w + co * back, f = v * (0.42 + 0.4 * Math.random()), o = e * (0.3 + 0.9 * Math.random()) * k; sprayPuff(px, y, pz, s * f + co * o, 0.35 + (0.3 + 1.1 * Math.random()) * k, co * f - s * o, 0.2 + 0.3 * k + 0.22 * Math.random(), 0.4 + 0.45 * Math.random(), (mine ? 0.07 : 0.085) * k, back < 0 ? red : 0); } };
    if (D.obj && Math.abs(D.u) > 5 && (D.kind === 'asphalt' || D.kind === 'concrete' || D.kind === undefined)) one(D, D.p.x, D.p.y, D.p.z, D.yaw + (D.u < 0 ? Math.PI : 0), Math.abs(D.u), 0.5 * (D.glow || 0) + (D.stop || 0), S.N > 200 ? 120 : 64, true);
    if ((S.tick = S.tick - dt) <= 0) { S.tick = 0.4; S.cars = TRAFFIC.cars.map((q) => [q, q.mesh.visible ? (q.mesh.position.x - c.x) ** 2 + (q.mesh.position.z - c.z) ** 2 : 1e9]).filter((q) => q[1] < 60 * 60).sort((a, b) => a[1] - b[1]).slice(0, 3).map((q) => q[0]); }
    for (const q of S.cars) { const o = q.mesh, p = o.position, l = S.last ||= new WeakMap(), a = l.get(q); if (a) { const v = Math.hypot(p.x - a[0], p.z - a[1]) / Math.max(dt, 1e-3), e = o.quaternion, yaw = Math.atan2(2 * (e.x * e.z + e.w * e.y), 1 - 2 * (e.x * e.x + e.y * e.y)); if (v < 40) one(q, p.x, p.y, p.z, yaw, v, 0.6 * (o.userData.car.lamp[1] > 0.1 ? 1 : 0), S.N > 200 ? 44 : 22, false); a[0] = p.x; a[1] = p.z; } else l.set(q, [p.x, p.z]); } }
  const A = RAIN.mat.uniforms.uAmb.value; S.u.uAmb.value.copy(A).multiplyScalar(4.6); S.u.uRed.value = 0.06 + 0.94 * LOOK.night; S.mesh.visible = t < (S.until || 0); if (S.dirty) { S.dirty = false; S.a.needsUpdate = S.b.needsUpdate = S.c.needsUpdate = true; }
}

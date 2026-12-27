
// =====================================================================================
// WORLD — Mount Kettle. It stands over the town from every street that looks west: a dormant volcano with a broken rim, steam that never quite stops,
// and after dark, down in the crater, something red that beats like a heart. It has an atmosphere of its own, mixed from the very sky behind it, so it is never quite gone and never quite there.
// =====================================================================================
const KETTLE = { mesh: null, pos: new THREE.Vector3(), glow: 0.6, beat: 0, u: null };   // glow: how awake it is. 0.6 now, 1 once the prologue is over
function kettleHeight(a, q, low) {   // height over the sea at bearing a, q = 0 at the foot .. 1 at the rim
  const H = 1700, c = Math.cos(a), s = Math.sin(a), face = 0.336, d = Math.atan2(Math.sin(a - face), Math.cos(a - face));   // face: towards the town
  let h = H * (0.86 * Math.pow(q, 1.32) + 0.14 * smooth(0.55, 1, q));
  const w = fbm(c * 2.2 + 5, s * 2.2 + q * 1.4, 3, 62), rib = (f, k, sd) => { const v = fbm(c * f + w * k + 9, s * f + w * k + q * 0.9, 3, sd); return 1 - Math.abs(v * 2 - 1) * 1.6; };   // long ribs with gullies between them, wandering a little on the way down
  const mid = Math.sin(Math.min(1, q * 1.06) * Math.PI) * 0.75 + 0.25 * smooth(0.5, 1, q); const r1 = rib(5.5, 1.1, 71), r2 = rib(15, 1.7, 72); h += (r1 - 0.45) * 215 * mid; h += (r2 - 0.45) * (low ? 60 : 84) * (0.3 + 0.7 * mid); KETTLE.rib = clamp(r1 * 0.5 + r2 * 0.5, 0, 1);   // rib: 1 on a crest, 0 down in a gully
  h += (fbm(c * 1.6 + 3, s * 1.6 + 1, 2, 73) - 0.5) * 260 * q * q;                                             // the whole mountain leans
  h += 210 * Math.exp(-((d + 0.62) ** 2) / 0.02 - ((q - 0.77) ** 2) / 0.006);                                   // the south shoulder, an older vent
  const rim = smooth(0.86, 1, q); h -= rim * 235 * Math.exp(-((d - 0.2) ** 2) / 0.016); h += rim * ((fbm(c * 7 + 2, s * 7, 3, 74) - 0.5) * 150 + (rib(26, 0.6, 75) - 0.5) * 30);   // the notch on the town's side, teeth along the rest
  return h;
}
function buildKettle() {
  const low = P().tex < 1024, seg = low ? 170 : 300, rings = low ? 54 : 100, R = 3600, r0 = 380, cx = -4300, cz = -1500, pos = [], ins = [], rib = [], idx = [], A0 = 0.336 - 2.05, A1 = 0.336 + 2.05;   // the back of it is never seen
  const put = (x, y, z, k) => { pos.push(cx + x, y, cz + z); ins.push(k); rib.push(k === 0 ? KETTLE.rib : 0.5); };
  for (let j = 0; j <= rings; j++) { const q = Math.pow(j / rings, 0.86); for (let i = 0; i <= seg; i++) { const a = lerp(A0, A1, i / seg), r = lerp(R * (0.93 + 0.14 * fbm(Math.cos(a) * 2 + 7, Math.sin(a) * 2, 2, 61)), r0 * (0.94 + 0.12 * fbm(Math.cos(a) * 3, Math.sin(a) * 3 + 2, 2, 60)), q); put(Math.cos(a) * r, kettleHeight(a, q, low) - 24 * (1 - q), Math.sin(a) * r, 0); } }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // the far wall of the crater, seen through the notch and over the low side of the rim
  const B = pos.length / 3, n2 = low ? 70 : 130, k2 = 9; for (let j = 0; j <= k2; j++) for (let i = 0; i <= n2; i++) { const a = i / n2 * Math.PI * 2, t = j / k2, r = r0 * lerp(1, 0.52, t) * (0.96 + 0.08 * fbm(Math.cos(a) * 6, Math.sin(a) * 6 + t * 2, 2, 77)), top = kettleHeight(a, 1, low); put(Math.cos(a) * r, lerp(top, 1240, Math.pow(t, 0.8)), Math.sin(a) * r, 0.25 + 0.75 * t); }
  for (let j = 0; j < k2; j++) for (let i = 0; i < n2; i++) { const a = B + j * (n2 + 1) + i, b = a + n2 + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  { const c = pos.length / 3; put(0, 1240, 0, 1); for (let i = 0; i < n2; i++) idx.push(c, B + k2 * (n2 + 1) + i + 1, B + k2 * (n2 + 1) + i); }
  // the fire lookout on the shoulder of the rim: nobody has manned it since the sixties
  const la = 0.336 - 0.52, lr = r0 * 1.5, ly = (() => { const q = clamp((R - lr) / (R - r0), 0, 1); return kettleHeight(la, q, low); })(), lx = Math.cos(la) * lr, lz = Math.sin(la) * lr; KETTLE.lookout = new THREE.Vector3(cx + lx, ly + 27, cz + lz);
  const bx = (x0, x1, y0, y1, z0, z1) => { const v = pos.length / 3; for (const [x, y, z] of [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) put(lx + x, ly + y, lz + z, -1); for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [1, 2, 6, 5], [0, 4, 7, 3]]) idx.push(v + f[0], v + f[1], v + f[2], v + f[0], v + f[2], v + f[3]); };
  for (const a of [-6, 6]) for (const b of [-6, 6]) bx(a - 0.8, a + 0.8, -14, 22, b - 0.8, b + 0.8); bx(-9.5, 9.5, 21, 22.5, -9.5, 9.5); bx(-7, 7, 22.5, 31, -7, 7); bx(-10, 10, 31, 33, -10, 10); bx(-4.5, 4.5, 33, 35.5, -4.5, 4.5);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(ins, 1)); g.setAttribute('aRib', new THREE.Float32BufferAttribute(rib, 1)); g.setIndex(idx); g.computeVertexNormals();
  const U2 = KETTLE.u = { ...SKYU, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uAir: { value: 1 }, uMist: { value: 1 }, uRed: { value: 0 }, uFoot: { value: 0.5 }, uMid: { value: new THREE.Vector2(cx, cz) } };
  // the sky's own shader, stopped before it writes: what the mountain fades into is the piece of sky it covers, clouds and all
  const frag = SKY_FRAG.replace('void main() {', `varying vec3 vN, vW; varying float vIn, vRib; uniform vec3 uSunD, uSunC, uAmb; uniform float uAir, uMist, uRed, uFoot; uniform vec2 uMid;
  void main() {`).replace('gl_FragColor = vec4( c, 1.0 );', `
    vec3 N = normalize( vN ); if ( ! gl_FrontFacing ) N = - N; vec2 m = vW.xz - uMid; float az = atan( m.y, m.x ), H = vW.y;
    float s1 = texture2D( uNoise, vec2( az * 2.6, H * 0.00042 + az * 0.4 ) ).r, s2 = texture2D( uNoise, vec2( az * 7.3 + 0.3, H * 0.0011 ) ).g, s3 = texture2D( uNoise, vec2( az * 19.0, H * 0.0034 ) ).b, st = s1 * 0.45 + s2 * 0.35 + s3 * 0.2;
    float wood = 1.0 - smoothstep( 700.0, 1010.0, H + ( st - 0.5 ) * 900.0 );
    vec3 alb = mix( vec3( 0.125, 0.112, 0.1 ) * ( 0.55 + 0.95 * s2 ), vec3( 0.03, 0.043, 0.035 ) * ( 0.7 + 0.7 * s3 ), wood );
    alb *= 0.5 + 0.85 * smoothstep( 0.1, 0.75, vRib );
    // the first snow of October, blown off the ribs and lying in the gullies
    float snow = smoothstep( 1020.0, 1560.0, H + ( 0.5 - vRib ) * 620.0 + ( s2 - 0.5 ) * 420.0 ) * smoothstep( 0.62, 0.3, vRib + ( s3 - 0.5 ) * 0.5 ); alb = mix( alb, vec3( 0.62, 0.65, 0.69 ), snow * 0.85 * step( 0.0, vIn ) );
    if ( vIn < 0.0 ) alb = vec3( 0.05 );
    N = normalize( N + vec3( s2 - 0.5, 0.0, s3 - 0.5 ) * 0.7 );
    vec3 lit = alb * ( uSunC * max( dot( N, uSunD ), 0.0 ) + uAmb * ( 0.62 + 0.38 * N.y ) );
    lit += vec3( 1.0, 0.085, 0.02 ) * uRed * max( vIn, 0.0 ) * ( 0.35 + 0.9 * s2 );
    // the air: thick in the valleys, thinner towards the top, with torn mist lying along the flanks
    float w1 = texture2D( uNoise, vec2( az * 0.55 + uTime * 0.00042, H * 0.00036 - uTime * 0.0002 ) ).r, w2 = texture2D( uNoise, vec2( az * 1.9 - uTime * 0.0008, H * 0.0013 ) ).g, mist = smoothstep( 0.5, 0.72, w1 * 0.68 + w2 * 0.32 );
    // its foot stands in the same fog as the ridge in front of it: that fog has its own colour, by night a good deal lighter than the sky
    float low = max( 1.0 - smoothstep( 0.15, 0.345, h + ( w2 - 0.5 ) * 0.07 ), exp( - max( H, 0.0 ) / 260.0 ) ); c = mix( c, uFogCol, low * uFoot );
    float od2 = low * uFoot * 2.2 + uAir * ( 0.92 + 1.7 * exp( - max( H, 0.0 ) / 330.0 ) ) + uMist * mist * ( 1.5 * smoothstep( 120.0, 420.0, H ) * ( 1.0 - 0.55 * smoothstep( 900.0, 1500.0, H ) ) );
    gl_FragColor = vec4( mix( c, lit, exp( - od2 ) ), 1.0 );`);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U2, vertexShader: `attribute float aIn, aRib; varying vec3 vDir, vN, vW; varying float vIn, vRib; void main() { vIn = aIn; vRib = aRib; vN = normal; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: frag, side: THREE.DoubleSide, fog: false }));
  m.layers.set(LAYER_GROUND); m.renderOrder = 40; m.name = 'kettle'; scene.add(m); KETTLE.mesh = m; KETTLE.pos.set(cx, 1580, cz);
  // ---- the steam, and what lights it from below
  const W = 2600, Hq = 2100, pm = new THREE.ShaderMaterial({ uniforms: { ...U2, uBeat: { value: 0 }, uSteam: { value: 1 } }, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec2 vP; uniform float uTime, uAir, uBeat, uSteam; uniform vec3 uFogCol, uCloudCol, uAmb; uniform sampler2D uNoise;
      void main() { float y = vP.y, lean = 0.42 * max( y, 0.0 ) + 0.00016 * y * max( y, 0.0 ), wd = 210.0 + 0.42 * max( y, 0.0 ), x = ( vP.x - lean ) / wd;
        float n = texture2D( uNoise, vec2( vP.x * 0.00052 - uTime * 0.0011, y * 0.00046 - uTime * 0.0026 ) ).r * 0.6 + texture2D( uNoise, vec2( vP.x * 0.0016 - uTime * 0.0026, y * 0.0013 - uTime * 0.0061 ) ).g * 0.4;
        float a = exp( - x * x * 1.6 ) * smoothstep( - 140.0, 60.0, y ) * ( 1.0 - smoothstep( 250.0, 1500.0, y ) ) * smoothstep( 0.4, 0.72, n + 0.08 ) * uSteam;
        float r = length( vec2( vP.x * 0.8, max( y, - y * 1.4 ) * 0.82 ) ), halo = 0.75 * exp( - r / 170.0 ) + 0.34 * exp( - r / 430.0 ) + 0.028 * exp( - r / 1000.0 ); halo *= 1.0 - smoothstep( 260.0, 1000.0, r );
        float air = exp( - uAir * 0.62 ); vec3 red = vec3( 1.0, 0.105, 0.03 ) * uBeat * air * ( halo + a * 1.5 * exp( - max( y, 0.0 ) / 420.0 ) );
        a *= air; gl_FragColor = vec4( mix( uFogCol, uCloudCol, 0.5 ) * 1.1 * a + red, a ); }` });
  const pl = KETTLE.plume = new THREE.Mesh(new THREE.PlaneGeometry(W, Hq).translate(0, 420, 0), pm); pl.position.set(cx, 1480, cz); pl.layers.set(LAYER_GROUND); pl.renderOrder = -5; pl.name = 'kettle steam'; scene.add(pl);
  // a lamp in the lookout, some nights. Nobody has manned it since the sixties
  const lp = KETTLE.lamp = new THREE.Mesh(new THREE.CircleGeometry(7, 10), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); lp.position.copy(KETTLE.lookout); lp.layers.set(LAYER_GROUND); scene.add(lp);
}
function updateKettle(dt) {
  const K = KETTLE; if (!K.mesh) return; const u = K.u, t = U.time.value, night = U.night.value, rain = STATE.rain, c = camera.position;
  u.uSunD.value.copy(sun.position).sub(sun.target.position).normalize(); u.uSunC.value.copy(sun.color).multiplyScalar((sun.intensity - STATE.flash * 5) / Math.PI * 1.25); u.uAmb.value.copy(SKYU.uFogCol.value).multiplyScalar(0.9);
  const thin = (STATE.fogScale ?? 1) < 0.5 ? 0.55 : 1; u.uAir.value = (0.78 + 1.1 * smooth(0.05, 0.9, rain) + 1.5 * STATE.fogExtra) * lerp(1, 0.78, night) * thin; u.uMist.value = (0.55 + 0.8 * rain + STATE.fogExtra) * thin; u.uFoot.value = lerp(0.55, 0.97, smooth(0.05, 0.45, night)) * thin;
  // lub, dub, and a long wait
  const p = t % 5.2, hit = (a, w) => Math.exp(-(((p - a) / w) ** 2)), beat = 0.3 + 0.62 * hit(0.7, 0.26) + 0.9 * hit(1.34, 0.42) + 0.22 * hit(2.3, 0.7); K.beat = K.force ?? beat;
  const on = smooth(0.45, 0.95, night) * K.glow * (0.8 + 0.2 * Math.sin(t * 0.021)); u.uRed.value = K.beat * on * 0.42; K.plume.material.uniforms.uBeat.value = K.beat * on * 0.2; K.plume.rotation.y = Math.atan2(c.x - K.plume.position.x, c.z - K.plume.position.z);
  const h = STATE.hour, lamp = K.lampOn ?? (h > 1.6 && h < 3.4 ? smooth(1.6, 1.62, h) * (1 - smooth(3.36, 3.4, h)) * (Math.sin(t * 0.37) * Math.sin(t * 0.9 + 1) > 0.86 ? 0 : 1) : 0); K.lamp.visible = lamp > 0; if (lamp > 0) { K.lamp.material.color.setRGB(0.9, 0.52, 0.2).multiplyScalar(lamp * Math.exp(-u.uAir.value * 0.6)); K.lamp.lookAt(c); }
}

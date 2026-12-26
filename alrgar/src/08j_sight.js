// =====================================================================================
// SECOND SECOND — Q, the eye on a phone, the left stick pressed in. The world slows to a third and loses its colour; only red stays. Whatever is dead shows, through walls and water.
// It costs Nerve all the while, and lets go of him by itself when there is none left to pay with.
//   SECOND.k      0 to 1, how far he is in; SECOND.slow what is left of the world's time (stepReal), SECOND.hand how much quicker than the world he is himself
//   SPIRITS      who shows: { at: () => place of the feet or null, kind, who, h, k, r, shy, yaw }. kind 0 a figure (who: which body), 2 an ember, 3 a glint on something worth a look
//                r: seen from how far; shy: goes out when he comes nearer than this. Missions add their own (sightAdd)
//                turn: () => yaw and pose: a function, for one who moves (the dancers in 08of)
//   WEAK         the one place on each of the Drowned where a good shot counts: salt there drops it to its knees, iron there ends it at any distance. FOE.weak is where it is in the world
// =====================================================================================
const SECOND = { on: false, k: 0, slow: 1, rate: 1, hand: 1, t: 0, seen: 0, near: 0, mesh: null, N: 48, real: 0, shown: false, u: null, lit: '', beat: 0 };
const SPIRITS = [];
const WEAK = [[3, 0, -0.205, -0.055], [2, 0.072, -0.375, -0.02], [1, -0.03, -0.6, -0.01]];   // bone, and where it lies measured from between the eyes: the throat, the heart, under the ribs. The same in the people's shader
const weakOf = (p) => WEAK[Math.min(2, Math.floor((p.seedA ?? 0) * 3))];
const DEAD = { men: ['coat', 'oldman', 'slicker', 'coat', 'overall'], women: ['granny'], n: 20, M: [], hats: {}, mask: [], scene: null, rt: null };
function sightAdd(o) { const s = { kind: 0, h: 1.75, k: 1, r: 60, shy: 0, seed: SPIRITS.length * 0.618 % 1, yaw: 0, who: 'coat', a: 0, ...o }; SPIRITS.push(s); return s; }

function buildSight() {
  const r = mulberry32(3737), late = () => LOOK.night > 0.75, of = (l) => l[Math.floor(r() * l.length)], face = (x, z, p) => Math.atan2(p.x - x, p.z - z), put = (p, to, o = {}) => { const q = p.clone(); q.y = o.y ?? groundHeight(q.x, q.z, q.y + 0.6); const w = r() < 0.4, h = (w ? 1.5 : 1.62) + 0.16 * r(); return sightAdd({ at: () => (late() ? q : null), h, who: of(w ? DEAD.women : DEAD.men), k: 0.8 + 0.3 * r(), r: 70, yaw: face(q.x, q.z, to) + (r() - 0.5) * 0.7, ...o }); };
  // the dead of the cemetery stand by their stones; those of the three October years stand closest to the path
  { const S = CEMETERY.stones, G = CEMETERY.inside, tithe = S.filter((s) => /1885|1922|1959/.test(s[0])), rest = S.filter((s) => !tithe.includes(s)); for (let i = 0; i < 7 && rest.length; i++) { const s = rest.splice(Math.floor(r() * rest.length), 1)[0]; put(CEMETERY.F.P(s[1] + (r() - 0.5) * 0.5, 0, s[2] + 0.55), G, { shy: 2.6 }); } for (const s of tithe.slice(0, 5)) put(CEMETERY.F.P(s[1] + 0.35, 0, s[2] + 0.75), G, { k: 1.15 }); }
  // the thirty-one of the Constance, still waiting for the ferry; the Sound is up to their chests, and they all look at the dock
  { const W = WORLD.waterLevel, e = FERRY.end; for (let i = 0; i < 13; i++) { const x = e.x + 9 + r() * 22, z = e.z + (r() - 0.5) * 34; put(new THREE.Vector3(x, 0, z), e, { y: W - 0.75 - 0.45 * r(), k: 0.6 + 0.35 * r(), r: 90, sea: 1, ...(i === 4 || i === 9 ? { who: 'kid', h: 1.3, y: W - 0.7 } : {}) }); } }
  put(FERRY.end.clone().add(new THREE.Vector3(-0.2, 0, 1.3)), { x: 400, z: -534 }, { who: 'kid', h: 1.27, k: 1.2, r: 80, shy: 9 });   // somebody small, at the very end of the dock, looking out
  for (const [x, y, z] of [[-3.1, 0, -2.4], [1.2, 0, -3.6], [4.3, 0, -1.4]]) put(RUIN.F.P(x, y, z), RUIN.F.P(0, 0, 0.6), { r: 60 });   // the hotel that burned
  [[-3.4, 'coat', 1.74], [0, 'slicker', 1.7], [3.4, 'kid', 1.27]].forEach(([x, who, h]) => put(PARK.F.P(x, 0, -8.7), PARK.F.P(x, 0, 0), { who, h, r: 45, shy: 3 }));   // one behind each of the three names in the park. Behind the fourth stone, nobody. Not yet
  sightAdd({ at: () => (MYST.ring > 0 ? DINER.phone : null), h: 1.7, r: 40 });
  for (const id of Object.keys(CLUES)) { const c = CLUES[id]; if (c.auto) continue; sightAdd({ kind: 3, r: 26, k: 0.9, h: 0.5, at: () => (GAME.seen[id] || (c.on && !c.on()) ? null : typeof c.at === 'function' ? c.at() : c.at) }); }
  // ---------------------------------------------------------------- A picture of its own (DEAD.rt), with its own depth, laid over the finished one by the grade: nothing in the world is in its way, and nothing in the world is changed by it.
  //   In it: the dead and the Drowned, the same bodies as everybody, made of the light at their edges, with nothing where the eyes should be, and less and less of them toward the ground; Wade and what he holds, black, so that he covers them; embers and glints
  const X = DEAD.scene = new THREE.Scene(), u = SECOND.u = { uT: { value: 0 }, uK: { value: 0 }, uSea: { value: WORLD.waterLevel }, map: { value: FOLK.map } }; X.matrixWorldAutoUpdate = false; DEAD.rt = new THREE.WebGLRenderTarget(sceneRT ? sceneRT.width : 8, sceneRT ? sceneRT.height : 8, { samples: Math.min(4, Math.max(2, P().msaa || 0)) }); DEAD.rt.texture.name = 'dead';
  const N = SECOND.N, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), b = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', a); g.setAttribute('aHow', b); g.instanceCount = 1;
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 aAt, aHow; varying vec2 vP; varying vec3 vH;
      void main() { vec3 rt = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), up = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] ), to = cameraPosition - aAt; float far = length( to ), s = ( aHow.x < 2.5 ? 0.16 : 0.34 ) * max( 1.0, far * 0.085 );
        vP = position.xy; vH = aHow; gl_Position = projectionMatrix * viewMatrix * vec4( aAt + rt * position.x * s + up * position.y * s + to / max( far, 0.1 ) * min( 0.34, far * 0.4 ), 1.0 ); }   /* a step nearer, so the body it burns in does not cover it */`,
    fragmentShader: `uniform float uT, uK; varying vec2 vP; varying vec3 vH;
      void main() { vec3 c; float r = length( vP ), e = max( 0.0, 1.0 - r ), hide = 0.0;
        if ( vH.x < 2.5 ) { float p = 0.86 + 0.14 * sin( uT * 7.0 + vH.z * 40.0 ), core = exp( - r * r * 36.0 ), halo = exp( - r * 4.2 ) * e; hide = min( 1.0, core * 1.4 + halo * 0.9 ); c = ( vec3( 0.82, 0.07, 0.035 ) * min( 1.0, core * 1.3 + halo * 0.75 ) + vec3( 0.18, 0.3, 0.16 ) * core * core * core ) * p; }
        else { float p = 0.6 + 0.4 * sin( uT * 2.6 + vH.z * 40.0 ); c = vec3( 0.86, 0.9, 0.86 ) * ( exp( - r * r * 60.0 ) + 0.8 * exp( - abs( vP.x ) * 34.0 - abs( vP.y ) * 4.0 ) + 0.5 * exp( - abs( vP.y ) * 34.0 - abs( vP.x ) * 6.0 ) ) * e * p; }
        gl_FragColor = vec4( c, hide ) * vH.y * uK; }` });
  const o = SECOND.mesh = new THREE.Mesh(g, m); o.name = 'sight'; o.frustumCulled = false; o.renderOrder = 9; X.add(o); if (!FOLK.on) return;
  const VERT = `varying vec3 vNw, vWp; varying vec4 vG; varying vec2 vUvG;
      void sightAt( vec3 w ) { vWp = w; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }`,
    FRAG = `uniform sampler2D map; uniform float uT, uK, uSea, uWet, uBlack; varying vec3 vNw, vWp; varying vec4 vG; varying vec2 vUvG;
      vec4 sightLight( float lum, float wet ) { if ( uBlack > 0.5 ) return vec4( 0.0 ); vec3 n = normalize( vNw ), v = normalize( cameraPosition - vWp ); float f = 1.0 - abs( dot( n, v ) ), s = vG.z * 30.0, w = 0.5 + 0.5 * sin( vWp.x * 5.0 + 2.0 * sin( vWp.y * 3.1 - uT * 0.8 + s ) ) * sin( vWp.y * 6.0 - uT * 1.4 + 2.0 * sin( vWp.z * 4.3 + s ) );
        float a = wet > 0.5 ? 0.05 + 0.1 * w + 0.75 * f * f * f : ( 0.06 + 0.78 * pow( lum, 0.7 ) * ( 0.6 + 0.4 * n.y ) + 0.55 * f * f ) * ( 0.62 + 0.45 * w ) * smoothstep( 0.02, 0.72, vG.w + 0.16 * ( w - 0.5 ) ); if ( vG.y > 0.5 ) a *= smoothstep( uSea, uSea + 0.32, vWp.y + 0.14 * ( w - 0.5 ) );
        return vec4( vec3( 0.88, 0.95, 1.0 ) * min( max( a, 0.0 ) * vG.x, 0.95 ) * uK, 0.0 ); }`;
  const mats = [0, 1, 2].map((i) => [0, 1].map((black) => { const q = new THREE.ShaderMaterial({ uniforms: { ...u, uBlack: { value: black }, uWet: { value: i > 1 ? 1 : 0 } }, blending: THREE.NoBlending, side: i ? THREE.DoubleSide : THREE.FrontSide,
    vertexShader: i ? VERT + `
      void main() { vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 ); vNw = mat3( instanceMatrix ) * normal; vUvG = uv; vG = vec4( 1.0, 0.0, 0.4, 1.0 ); sightAt( w.xyz ); }` : '#include <common>\n' + VERT + `
      void main() {
        #include <uv_vertex>
        #include <beginnormal_vertex>
        #include <begin_vertex>
        { int row = int( aRow + 0.5 ); vec4 q = texelFetch( uBones, ivec2( 51, row ), 0 ), e = texelFetch( uBones, ivec2( 55, row ), 0 ); vG = vec4( e.x > 0.0 ? vec3( 1.0, 0.0, texelFetch( uBones, ivec2( 54, row ), 0 ).a ) : q.rgb, position.y / max( e.b, 0.5 ) ); }
        vNw = objectNormal; vUvG = uv; sightAt( transformed ); }`,
    fragmentShader: FRAG + (i ? `
      void main() { gl_FragColor = sightLight( 0.3, uWet ); }` : `
      varying vec4 vTint, vDr;
      void main() { if ( vDr.z > 0.5 && uBlack < 0.5 ) { gl_FragColor = vec4( 0.0 ); return; } vec4 tx = texture2D( map, vUvG ); bool hair = abs( vTint.a - 0.6 ) < 0.01; if ( hair && tx.a < 0.45 ) discard; gl_FragColor = sightLight( dot( tx.rgb, vec3( 0.3, 0.6, 0.1 ) ) * ( hair ? 0.4 : 1.0 ), step( 0.001, vDr.x ) ); }`) }); if (!i) folkPatch(q); q.customProgramCacheKey = () => 'dead' + Math.min(i, 1); return q; }));
  const add = (geo, mat, inst) => { const e = inst ? new THREE.InstancedMesh(geo, mat, inst.count) : new THREE.Mesh(geo, mat); if (inst) { e.instanceMatrix = inst; e.count = 0; } e.name = 'dead'; e.frustumCulled = false; e.visible = false; X.add(e); return e; };
  for (const id of new Set([...DEAD.men, ...DEAD.women, 'kid', 'lottie'])) { const K = FOLK.kinds[id]; if (!K) continue; K.dead = K.meshes.map((M) => { const q = new THREE.InstancedBufferGeometry(), row = new THREE.InstancedBufferAttribute(new Float32Array(DEAD.n), 1); for (const k in M.geometry.attributes) if (k !== 'aRow') q.setAttribute(k, M.geometry.attributes[k]); q.setIndex(M.geometry.index); row.setUsage(THREE.DynamicDrawUsage); q.setAttribute('aRow', row); q.instanceCount = 0; DEAD.M.push({ g: q, row, m: add(q, mats[0][0]) }); return q; }); }
  for (const k of ['sou', 'beanie', 'sog']) DEAD.hats[k] = FOLK.hats[k].map((H) => { const wet = k === 'sog', inst = wet ? H.instanceMatrix : new THREE.InstancedBufferAttribute(new Float32Array(DEAD.n * 16), 16).setUsage(THREE.DynamicDrawUsage); return { of: wet ? H : null, count: 0, instanceMatrix: inst, setMatrixAt(i, m) { m.toArray(inst.array, i * 16); }, setColorAt() { }, m: add(H.geometry, mats[wet ? 2 : 1][0], inst) }; });
  if (FOLK.kinds.wade) for (const [M, lod] of [...FOLK.kinds.wade.meshes.map((M, i) => [M, i]), [FOLK.sling]]) if (M) DEAD.mask.push({ of: M, lod, m: add(M.geometry, mats[0][1]) });
  for (const k in FOLK.props) if (!/weed|flame|coal|fire|lens|cig/.test(k)) { const M = FOLK.props[k]; DEAD.mask.push({ of: M, inst: 1, m: add(M.geometry, mats[1][1], M.instanceMatrix) }); }
}
const _sgC = new THREE.Color();
function sightPicture(warm) {   // from renderFrame, before the finished picture is put together
  const D = DEAD, S = SECOND, R = renderer; if (!D.rt) return; const on = S.k >= 0.01, w = on ? sceneRT.width : 8, h = on ? sceneRT.height : 8; if (D.rt.width !== w || D.rt.height !== h) D.rt.setSize(w, h); if (!on && !warm) return;   // closed, it takes up no room
  const was = R.getRenderTarget(), ca = R.getClearAlpha(), ac = R.autoClear; R.getClearColor(_sgC); R.setClearColor(0x000000, 0); R.autoClear = true; R.setRenderTarget(D.rt); R.render(D.scene, camera); R.setRenderTarget(was); R.setClearColor(_sgC, ca); R.autoClear = ac; if (gradePass) gradePass.uniforms.tSight.value = D.rt.texture;
}
function deadRow(K, lod, row) { const g = K.dead && K.dead[lod]; if (g && g.instanceCount < DEAD.n) g.attributes.aRow.array[g.instanceCount++] = row; }
function deadPose(p, K, t) {   // upright, arms at the sides, the chin on the chest; the head comes up and round after whoever is near
  folkPose(p, K, t); const k = p.look2, s = p.seedA; fRot(4, lerp(0.34, 0.04, Math.min(1, Math.abs(k) * 6 + p.up)), k, (s - 0.5) * 0.3 * (1 - p.up)); for (let i = 36; i < 45; i++) _fR[i] = _fL[i];
}
function sightDraw(t) {   // from updatePeople, once everybody has been posed
  const S = SECOND, o = S.mesh; if (!o) return; const was = S.shown; S.shown = o.visible = S.k > 0.01; if (!o.visible) { if (was) for (const L of [...DEAD.M, ...Object.values(DEAD.hats).flat(), ...DEAD.mask]) L.m.visible = false; return; }
  for (const L of DEAD.M) L.g.instanceCount = 0; for (const k in DEAD.hats) for (const H of DEAD.hats[k]) H.count = 0;
  const A = o.geometry.attributes.aAt, B = o.geometry.attributes.aHow, C = camera.position, real = S.real; let n = 0, fig = 0; const put = (q, kind, a, seed) => { if (n >= S.N || a < 0.01) return; const i = n++ * 3; A.array[i] = q.x; A.array[i + 1] = q.y; A.array[i + 2] = q.z; B.array[i] = kind; B.array[i + 1] = a; B.array[i + 2] = seed; };
  for (const s of SPIRITS) { const at = s.p; if (!at || s.a < 0.01) continue; if (s.kind > 1) { put(at, s.kind, s.a, s.seed); continue; } const K = FOLK.kinds[s.who]; if (!FOLK.on || !K || fig >= DEAD.n || !inSight(at.x, at.y + 1, at.z, 1.4)) continue; fig++;
    const b = s.body ||= { pos: new THREE.Vector3(), kind: s.who, mode: 'watch', ghost: true, pose: s.pose || deadPose, scale: s.h / K.h, phase: s.seed * 6, seedA: s.seed, yaw: s.yaw, look2: 0, up: 0, look: 0, hatKind: s.who === 'slicker' ? 'sou' : /overall|oldman/.test(s.who) && s.seed < 0.6 ? 'beanie' : null, hatK: 1, tint: [[0, s.sea || 0, s.seed], [0, 0, 0], [0, 0, 0]] }; b.pos.copy(at); b.tint[0][0] = s.a; if (s.turn) b.yaw = s.turn();
    const dx = ME.x - at.x, dz = ME.z - at.z, d = Math.hypot(dx, dz); let w = Math.atan2(dx, dz) - b.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); const near = smooth(20, 11, d) * (Math.abs(w) < 1.9 ? 1 : 0), e = 1 - Math.exp(-real * 0.9); b.look2 += (clamp(w, -1.15, 1.15) * near - b.look2) * e; b.up += (near - b.up) * e; drawFolk(b, t, Math.max(d * d, P().tex >= 1024 ? 600 : 180)); }
  if (FOLK.on) for (const p of DROWN.list) { if (p.gone || p.late > 0 || p.st === 'fall') continue; if (p.rowT === t) deadRow(FOLK.kinds[p.kind], p.lod, p.row); weakAt(p, _sgA); put(_sgA, 2, 1 - smooth(60, 80, Math.hypot(p.pos.x - C.x, p.pos.z - C.z)), p.seedA); }
  o.geometry.instanceCount = Math.max(1, n); if (!n) o.visible = false; A.needsUpdate = B.needsUpdate = true; for (const L of DEAD.M) { const on = L.g.instanceCount > 0; L.m.visible = on; if (on) { L.row.needsUpdate = true; } }
  for (const k in DEAD.hats) for (const H of DEAD.hats[k]) { const c = H.of ? H.of.count : H.count; H.m.count = c; H.m.visible = c > 0; if (c && !H.of) H.instanceMatrix.needsUpdate = true; }
  for (const M of DEAD.mask) { const c = M.inst ? M.of.count : M.lod === undefined ? +M.of.visible : FOLK.kinds.wade.n[M.lod]; M.m.visible = c > 0; if (M.inst) M.m.count = c; }
}

// ---------------------------------------------------------------- in and out
const sightFree = () => CAM.mode === 'walk' && !TITLE.on && !HERO.locked && !LOOKC.on && !LEDG.on && !HP.out && !DRIVE.on && !DRIVE.act && !storyOnly();
function sightKey() {
  const S = SECOND; if (S.on) { sightEnd(); return; } if (!sightFree() || WHEEL.on) return; if (GAME.nerve < 14 && !HP.god) { sightSound('no'); NERVE.show = 5; NERVE.jolt = Math.min(1, NERVE.jolt + 0.25); tip('sightno', 'Not enough Nerve', 'Second Sight is paid for with Nerve. Light, coffee or a smoke bring it back.'); return; }
  S.on = true; S.t = 0; sightSound('in'); try { if (IS_TOUCH) navigator.vibrate?.(18); } catch (e) { }
}
function sightEnd() { const S = SECOND; if (!S.on) return; S.on = false; sightSound('out'); }
function stepReal(dt) { const k = SECOND.rate = Math.min(TIMEK, SECOND.slow); step(dt * k); }   // the loop: real seconds in, the world's seconds out
const _sgA = new THREE.Vector3();
function sightStep(dt) {   // from step(), with the world's seconds
  const S = SECOND, real = Math.min(0.1, dt / S.rate); if (S.on) { S.t += real; if (!HP.god) GAME.nerve = Math.max(0, GAME.nerve - 6 * real); NERVE.show = Math.max(NERVE.show, 1.5); if (!sightFree() || GAME.nerve < 5) { const spent = GAME.nerve < 5; sightEnd(); if (spent) NERVE.jolt = 1; } }
  S.k += ((S.on ? 1 : 0) - S.k) * (1 - Math.exp(-real * (S.on ? 5 : 3.4))); if (!S.on && S.k < 0.004) S.k = 0; S.slow = lerp(1, 0.3, S.k); S.hand = 1 + 0.9 * S.k; sightLit(); const k = S.k;
  if (gradePass) gradePass.uniforms.uSight.value = k; if (!S.mesh) return; S.near = 0; S.real = real;
  if (!S.on && k === 0 && !GAME.tips.sight && NERVE.eerie > 0.22 && GAME.nerve > 40 && !STORY.on && sightFree()) tip('sight', 'Something is here', IS_TOUCH ? 'The eye opens your Second Sight. It shows what hides and slows the world, and it costs Nerve.' : 'Q opens your Second Sight. It shows what hides and slows the world, and it costs Nerve.'); if (k < 0.01) return;
  S.u.uT.value = U.time.value; S.u.uK.value = k; const C = camera.position; let met = 0;
  for (const s of SPIRITS) { const p = s.at(); let want = 0; if (p) { const d = Math.hypot(p.x - C.x, p.z - C.z), me = Math.hypot(p.x - ME.x, p.z - ME.z); want = s.k * smooth(s.r, s.r * 0.55, d) * (s.shy ? smooth(s.shy, s.shy * 1.5, me) : smooth(0.4, 1.3, me)); if (want > 0.05 && s.kind < 2) { S.near = Math.max(S.near, 1 - d / 45); if (S.on && d < 40) met = 1; } s.p = p; } s.a += (want - s.a) * (1 - Math.exp(-real * 2.6)); }
  for (const p of DROWN.list) { if (p.gone || p.late > 0 || p.st === 'fall') continue; const d = Math.hypot(p.pos.x - C.x, p.pos.z - C.z); S.near = Math.max(S.near, 1 - d / 40); if (S.on && d < 40) met = 1; }
  if (met && S.k > 0.7 && (S.seen += real) > 0.8) { S.seen = 0; if (!GAME.seen.sight) { writePage('sight'); ledgerHint(); } }
}
function sightLit() { const s = SECOND.on ? '1' : ''; if (s !== SECOND.lit) { SECOND.lit = s; $('tSight').classList.toggle('lit', SECOND.on); document.body.classList.toggle('sight', SECOND.on); } }
// ---------------------------------------------------------------- the weak place
function weakAt(p, out) {   // where it is now: from the bones as they were drawn, or guessed for one that was not
  const K = FOLK.kinds[p.kind], w = weakOf(p), E = K.ends[3]; if (p.row !== undefined && p.rowT === FOLK.now) return rowBone(p.row, w[0], w[1], E[1] + w[2], E[2] + w[3], out); const s = p.scale || 1, c = Math.cos(p.yaw), n = Math.sin(p.yaw), x = w[1] * s, z = (E[2] + w[3]) * s; return out.set(p.pos.x + x * c + z * n, p.pos.y + (E[1] + w[2]) * s - 0.08, p.pos.z - x * n + z * c);
}
function weakHit(p, o, d) {   // does a shot from o along d pass through it?
  if (!p.foe) return false; weakAt(p, _sgA); const x = _sgA.x - o.x, y = _sgA.y - o.y, z = _sgA.z - o.z, t = x * d.x + y * d.y + z * d.z; return t > 0 && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.095;
}


// =====================================================================================
// LITROOMS YOU WALK INTO — their light is worked out once, at load time, from the lamps that hang there, the windows and what bounces off the walls,
// and kept in the corners of every surface. Chrome and polished floors reflect the real room (a picture taken from its middle and stretched to the walls).
// Use: R = new Room(name, F, [x0, x1, y0, y1, z0, z1], {...}); R.begin(); build with the finishes below as buckets; R.finish(); then R.level says how bright the lamps are.
// =====================================================================================
const LITROOMS = [];
// roughness, metalness, glows with the lamps, glows with the night lights. Buckets called rWood* carry the wood picture, rPrint* a cell of the room's own sheet
const FINISH = { rPlaster: [0.93, 0, 0, 0], rPaint: [0.46, 0, 0, 0], rEnamel: [0.2, 0, 0, 0], rVinyl: [0.36, 0, 0, 0], rCeramic: [0.14, 0, 0, 0], rGloss: [0.08, 0, 0, 0], rCloth: [0.97, 0, 0, 0], rRubber: [0.7, 0, 0, 0], rChrome: [0.12, 1, 0, 0], rSteel: [0.32, 1, 0, 0], rBrass: [0.28, 1, 0, 0], rIron: [0.62, 0.5, 0, 0], rPrint: [0.55, 0, 0, 0], rPrintLit: [0.4, 0, 0.62, 0.03], rGlobe: [0.25, 0, 3.4, 0.12], rGlow: [0.3, 0, 1.5, 1.5], rGlowOn: [0.3, 0, 1.7, 0], rWood: [0.5, 0, 0, 0], rWoodRaw: [0.85, 0, 0, 0] };
class Room {
  constructor(name, F, box, o = {}) {
    this.name = name; this.F = F; this.box = box; this.lamps = []; this.wins = []; this.blocks = []; this.o = o; this.level = 1; this.night = 1; this.sky = new THREE.Color(0, 0, 0);
    this.alb = { x0: [0.5, 0.47, 0.4], x1: [0.5, 0.47, 0.4], y0: [0.25, 0.24, 0.22], y1: [0.6, 0.57, 0.5], z0: [0.5, 0.47, 0.4], z1: [0.5, 0.47, 0.4], ...(o.alb || {}) };
    const a = F.P(box[0], box[2], box[4]), b = F.P(box[1], box[3], box[5]), mn = new THREE.Vector3().copy(a).min(b), mx = new THREE.Vector3().copy(a).max(b);
    this.U = { uRoomOn: { value: 1 }, uRoomNight: { value: new THREE.Color(1, 0.8, 0.56) }, uRoomSky: { value: new THREE.Color(0, 0, 0) }, uRoomK: { value: 2.6 }, uBoxMin: { value: mn }, uBoxMax: { value: mx }, uProbe: { value: F.P((box[0] + box[1]) / 2, lerp(box[2], box[3], 0.42), (box[4] + box[5]) / 2) } };
    this.mats = []; this.cap = new THREE.Scene(); this.env = null; this.stamp = ''; this.wait = 0; this.extra = []; LITROOMS.push(this);
  }
  begin() { this.keep = {}; for (const k of Object.keys(FINISH)) { this.keep[k] = TOWN.b[k]; TOWN.b[k] = new Bucket(k); } return this; }
  lamp(x, y, z, power, color = [1, 0.8, 0.56], r = 0.18, night = 0) { this.lamps.push({ x, y, z, p: power, c: color, r, n: night }); return this; }
  win(face, a0, a1, y0, y1) { this.wins.push({ face, a0, a1, y0, y1 }); return this; }   // an opening to the sky: face x0, x1, z0 or z1; a0..a1 along the wall
  block(x0, x1, y0, y1, z0, z1, col = 0x6a5a4a) { const c = C(col); this.blocks.push([x0, y0, z0, x1, y1, z1, c.r, c.g, c.b]); return this; }   // something big enough to throw a shade
  // a printed face: a cell of the room's sheet
  print(S, id, x, y, z, w, h, { ry = 0, rx = 0, rz = 0, lit = false, b = null, col = null } = {}) { const c = this.o.store.cells[id]; S.add(b || (lit ? 'rPrintLit' : 'rPrint'), quadGeo(w, h, 1, c[0], c[1], c[2], c[3]), x, y, z, col, ry, rx, rz); }
  disc(S, id, x, y, z, r, { rx = 0, seg = 24, lit = false, col = null, ry = 0 } = {}) { const c = this.o.store.cells[id], g = new THREE.CircleGeometry(r, seg), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(c[0], c[2], 0.5 + (uv.getX(i) - 0.5) * 0.98), lerp(c[1], c[3], 0.5 + (uv.getY(i) - 0.5) * 0.98)); S.add(lit ? 'rPrintLit' : 'rPrint', g, x, y, z, col, ry, rx); }
  extraMesh(geo, tex, o) { this.extra.push({ geo, o: { tex, ...o } }); }   // floors and ceilings with a picture of their own (world coordinates)
  mat(o) {
    const m = wetMat({ vcol: true, wetScale: 0, ...o }), base = m.onBeforeCompile, key = m.customProgramCacheKey(), U2 = this.U; m.customProgramCacheKey = () => key + 'room';
    m.onBeforeCompile = (sh) => { base(sh); Object.assign(sh.uniforms, U2);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aLit; attribute float aNight; varying vec4 vLit; varying float vNight;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = aLit; vNight = aNight;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec4 vLit; varying float vNight; uniform float uRoomOn, uRoomK; uniform vec3 uRoomNight, uRoomSky, uBoxMin, uBoxMax, uProbe;')
        .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/(vec4 envMapColor = textureLod\( envMap, envMapRotation \* reflectVec, roughnessToMip)/, `{ vec3 pf = max( ( uBoxMax - vWP ) / reflectVec, ( uBoxMin - vWP ) / reflectVec ); reflectVec = vWP + reflectVec * max( 0.05, min( min( pf.x, pf.y ), pf.z ) ) - uProbe; }\n\t\t\t$1`))
        .replace('#include <lights_fragment_end>', `vec3 roomE = max( vLit.rgb, 0.0 ) * uRoomOn + max( vNight, 0.0 ) * uRoomNight + max( vLit.a, 0.0 ) * uRoomSky;
        irradiance = vec3( 0.0 ); iblIrradiance = PI * roomE; radiance *= clamp( dot( roomE, vec3( 0.333 ) ) * uRoomK / max( uRoomOn, 0.05 ), 0.1, 1.15 );
        #include <lights_fragment_end>
        reflectedLight.directDiffuse *= 0.3;`); };
    m.envMapIntensity = 1; this.mats.push(m); return m;
  }
  finish() {
    const T0 = performance.now(), B = TOWN.b, st = this.o.store, w = st && st.cells.white, sets = { solid: [], wood: [] }; this.tally = {};
    for (const [k, f] of Object.entries(FINISH)) for (const g of B[k].geos) { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = f[0] * 255; a[i * 4 + 1] = f[1] * 255; a[i * 4 + 2] = k.startsWith('rWood') ? 120 : 0; } g.setAttribute('aPbr', new THREE.BufferAttribute(a, 4, true)); g.userData.f = f; this.tally[k] = (this.tally[k] || 0) + n / 3; if (!k.startsWith('rWood') && !k.startsWith('rPrint')) { const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, w ? (w[0] + w[2]) / 2 : 0, w ? (w[1] + w[3]) / 2 : 0); } sets[k.startsWith('rWood') ? 'wood' : 'solid'].push(g); }
    for (const k of Object.keys(FINISH)) { if (this.keep[k]) B[k] = this.keep[k]; else delete B[k]; }
    this.prepare(); let nv = 0; this.cap.background = new THREE.Color(...(this.o.beyond || [0, 0, 0]));
    const make = (geos, mat, L, tag) => { if (!geos.length) return; const g = roomMerge(geos, L); this.bake(g, tag === 'shell'); nv += g.attributes.position.count; g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = true; m.name = 'room ' + this.name + ' ' + tag; if (tag !== 'shell') m.layers.set(LAYER_FINE); scene.add(m); CHUNKS.push({ m, x: g.boundingSphere.center.x, y: g.boundingSphere.center.y, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, far: tag === 'shell' ? 260 : P().tex < 1024 ? 80 : 120 }); this.capture(g, mat); };
    make(sets.solid, this.mat({ mixed: true, tex: w ? { map: st.mat.map } : null }), 0.55, 'things'); make(sets.wood, this.mat({ mixed: true, tex: TEX.wood, neutral: 0.45 }), 0.55, 'wood');
    for (const e of this.extra) make([e.geo], this.mat(e.o), 0.4, 'shell');
    for (const v of this.wins) { const n = { x0: [1, 0], x1: [-1, 0], z0: [0, 1], z1: [0, -1] }[v.face], b = this.box, at = b[{ x0: 0, x1: 1, z0: 4, z1: 5 }[v.face]], m = (v.a0 + v.a1) / 2, g = quadGeo(v.a1 - v.a0, v.y1 - v.y0); g.applyMatrix4(this.F.m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.atan2(n[0], n[1])).setPosition(n[0] ? at + n[0] * 0.03 : m, (v.y0 + v.y1) / 2, n[1] ? at + n[1] * 0.03 : m))); this.cap.add(new THREE.Mesh(g, this.skyMat ||= new THREE.MeshBasicMaterial({ fog: false, color: 0 }))); }
    LITROOMS.stats = (LITROOMS.stats || '') + `${this.name}: ${nv} corners, ${(performance.now() - T0).toFixed(0)} ms; `; return this;
  }
  capture(g, mat) { const m = new THREE.ShaderMaterial({ uniforms: { ...this.U, tMap: { value: mat.map }, uTint: { value: mat.color }, uHas: { value: mat.map ? 1 : 0 } }, vertexShader: 'attribute vec4 aLit; attribute float aNight; varying vec4 vLit; varying float vN; varying vec3 vC; varying vec2 vT; void main() { vLit = aLit; vN = aNight; vC = color; vT = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec4 vLit; varying float vN; varying vec3 vC; varying vec2 vT; uniform sampler2D tMap; uniform float uHas, uRoomOn; uniform vec3 uRoomNight, uRoomSky, uTint; void main() { vec3 c = vC * uTint; if ( uHas > 0.5 ) c *= texture2D( tMap, vT ).rgb; gl_FragColor = vec4( c * ( vLit.rgb * uRoomOn + vN * uRoomNight + vLit.a * uRoomSky ), 1.0 ); }', vertexColors: true, fog: false, toneMapped: false }); this.cap.add(new THREE.Mesh(g, m)); }
  shoot() {   // the picture the chrome shows
    const rt = pmrem.fromScene(this.cap, 0.0, 0.05, 60, { size: P().tex < 1024 ? 64 : 128, position: this.U.uProbe.value }); if (this.env) this.env.dispose(); this.env = rt; for (const m of this.mats) m.envMap = rt.texture; if (this.paneMat) this.paneMat.envMap = rt.texture;
  }
  // panes seen from inside: after dark they are mirrors
  pane(x, y, z, w, h, ry) { this.paneMat ||= (() => { const m = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.02, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), U2 = this.U; m.customProgramCacheKey = () => 'roompane'; m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U2); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vWP;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vWP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vWP; uniform vec3 uBoxMin, uBoxMax, uProbe;').replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/(vec4 envMapColor = textureLod\( envMap, envMapRotation \* reflectVec, roughnessToMip)/, `{ vec3 pf = max( ( uBoxMax - vWP ) / reflectVec, ( uBoxMin - vWP ) / reflectVec ); reflectVec = vWP + reflectVec * max( 0.05, min( min( pf.x, pf.y ), pf.z ) ) - uProbe; }\n\t\t\t$1`)).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.25;'); }; return m; })();
    const m = dinerMesh(new THREE.PlaneGeometry(w, h), this.paneMat, this.F, x, y, z, ry, false); m.renderOrder = 4; m.layers.set(LAYER_FINE); return m; }

  // ---------- the light ----------
  prepare() {
    const b = this.box, hi = P().tex >= 1024, N = hi ? 30 : 16, k = this.blocks.length; this.bk = new Float64Array(k * 9); this.blocks.forEach((q, i) => this.bk.set(q, i * 9)); this.nb = k;
    this.dirs = Array.from({ length: N }, (_, i) => { const u = (i + 0.5) / N, a = i * 2.399963, r = Math.sqrt(u); return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)]; }); this.nl = hi ? 3 : 1;
    // the walls, floor and ceiling as patches half a metre across, so light can bounce between them
    const L = [b[1] - b[0], b[3] - b[2], b[5] - b[4]], s = 0.55; this.faces = [['x0', 0, -1], ['x1', 0, 1], ['y0', 1, -1], ['y1', 1, 1], ['z0', 2, -1], ['z1', 2, 1]].map(([id, ax, sg]) => { const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, nu = Math.max(2, Math.round(L[u] / s)), nv = Math.max(2, Math.round(L[v] / s)); return { id, ax, sg, u, v, nu, nv, lu: L[u], lv: L[v], at: sg < 0 ? b[ax * 2] : b[ax * 2 + 1], E0: new Float32Array(nu * nv * 5), E: new Float32Array(nu * nv * 5), al: this.alb[id], open: this.wins.filter((w) => w.face === id) }; });
    // the sky in the windows, as a few bright points on each pane
    this.sk = []; for (const w of this.wins) { const n = Math.max(1, Math.round((w.a1 - w.a0) / 1.4)), m = w.y1 - w.y0 > 1.2 ? 2 : 1, ax = w.face[0] === 'x' ? 0 : 2, at = this.box[ax * 2 + (w.face[1] === '1' ? 1 : 0)], A = (w.a1 - w.a0) * (w.y1 - w.y0) / (n * m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = lerp(w.a0, w.a1, (i + 0.5) / n), y = lerp(w.y0, w.y1, (j + 0.5) / m); this.sk.push(ax === 0 ? [at, y, a, w.face[1] === '1' ? -1 : 1, 0, A] : [a, y, at, 0, w.face[1] === '1' ? -1 : 1, A]); } }
    const o = new Float64Array(5), p = [0, 0, 0], n = [0, 0, 0], each = (fn) => { for (const f of this.faces) for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) { n[0] = n[1] = n[2] = 0; n[f.ax] = -f.sg; p[f.ax] = f.at - f.sg * 0.02; p[f.u] = b[f.u * 2] + (i + 0.5) / f.nu * f.lu; p[f.v] = b[f.v * 2] + (j + 0.5) / f.nv * f.lv; fn(f, (j * f.nu + i) * 5); } };
    each((f, q) => { this.direct(p, n, o); for (let t = 0; t < 5; t++) f.E0[q + t] = f.E[q + t] = o[t]; }); this.avg = [0, 0, 0, 0, 0];
    for (let turn = 0; turn < 3; turn++) { const S = [0, 0, 0, 0, 0]; let c = 0; for (const f of this.faces) for (let q = 0; q < f.E.length; q += 5) { for (let t = 0; t < 5; t++) S[t] += f.E[q + t]; c++; } this.avg = S.map((v) => v / c); const next = this.faces.map((f) => new Float32Array(f.E.length)); each((f, q) => { this.gather(p, n, o); const N2 = next[this.faces.indexOf(f)]; for (let t = 0; t < 5; t++) N2[q + t] = f.E0[q + t] + o[t]; }); this.faces.forEach((f, i) => { f.E = next[i]; }); }
  }
  hit(ox, oy, oz, dx, dy, dz, tmax) {   // the nearest block in the way, or -1 (a ray that starts inside one does not see it)
    const B = this.bk, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let best = -1; for (let i = 0, k = 0; i < this.nb; i++, k += 9) { let a = (B[k] - ox) * ix, c = (B[k + 3] - ox) * ix, lo = a < c ? a : c, h = a < c ? c : a; a = (B[k + 1] - oy) * iy; c = (B[k + 4] - oy) * iy; if (a > c) { const t = a; a = c; c = t; } if (a > lo) lo = a; if (c < h) h = c; if (h < lo) continue; a = (B[k + 2] - oz) * iz; c = (B[k + 5] - oz) * iz; if (a > c) { const t = a; a = c; c = t; } if (a > lo) lo = a; if (c < h) h = c; if (h >= lo && lo > 0.004 && lo < tmax) { tmax = lo; best = i; } } this.th = tmax; return best;
  }
  direct(p, n, out) {
    out.fill(0); const J = this.nl; for (const l of this.lamps) { const dx = l.x - p[0], dy = l.y - p[1], dz = l.z - p[2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1, cs = (dx * n[0] + dy * n[1] + dz * n[2]) / d; if (cs <= 0 || l.p / d2 < 0.0025) continue; let v = 0; for (let j = 0; j < J; j++) { const a = j * 2.094, ex = dx + (J > 1 ? Math.cos(a) * l.r : 0), ey = dy + (J > 1 ? (j - 1) * l.r * 0.5 : 0), ez = dz + (J > 1 ? Math.sin(a) * l.r : 0); if (this.hit(p[0], p[1], p[2], ex, ey, ez, 0.93) < 0) v++; }
      if (!v) continue; const e = l.p * cs / (d2 + l.r * l.r) * v / J; if (l.only !== 'night') { out[0] += e * l.c[0]; out[1] += e * l.c[1]; out[2] += e * l.c[2]; } out[3] += e * l.n; }
    for (const s of this.sk) { const dx = s[0] - p[0], dy = s[1] - p[1], dz = s[2] - p[2], d2 = dx * dx + dy * dy + dz * dz + 0.1, d = Math.sqrt(d2), cs = (dx * n[0] + dy * n[1] + dz * n[2]) / d; if (cs <= 0) continue; const c2 = -(dx * s[3] + dz * s[4]) / d; if (c2 <= 0) continue; if (this.hit(p[0], p[1], p[2], dx, dy, dz, 0.97) < 0) out[4] += cs * c2 * s[5] / (3.1416 * d2); }
  }
  gather(p, n, out) {
    out.fill(0); const b = this.box, up = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let tx = up[1] * n[2] - up[2] * n[1], ty = up[2] * n[0] - up[0] * n[2], tz = up[0] * n[1] - up[1] * n[0]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const bx = n[1] * tz - n[2] * ty, by = n[2] * tx - n[0] * tz, bz = n[0] * ty - n[1] * tx, w = 1 / this.dirs.length, D = [0, 0, 0];
    for (const q of this.dirs) { D[0] = tx * q[0] + bx * q[1] + n[0] * q[2] || 1e-9; D[1] = ty * q[0] + by * q[1] + n[1] * q[2] || 1e-9; D[2] = tz * q[0] + bz * q[1] + n[2] * q[2] || 1e-9; let t = 1e9, ax = 0; for (let k = 0; k < 3; k++) { const e = ((D[k] > 0 ? b[k * 2 + 1] : b[k * 2]) - p[k]) / D[k]; if (e < t) { t = e; ax = k; } }
      const h = this.hit(p[0], p[1], p[2], D[0], D[1], D[2], t); if (h >= 0) { const c = this.bk, k = h * 9 + 6, m = 0.5 * w; out[0] += c[k] * this.avg[0] * m; out[1] += c[k + 1] * this.avg[1] * m; out[2] += c[k + 2] * this.avg[2] * m; out[3] += c[k] * this.avg[3] * m; out[4] += c[k] * this.avg[4] * m; continue; }
      const f = this.faces[ax * 2 + (D[ax] > 0 ? 1 : 0)], u = p[f.u] + D[f.u] * t, v = p[f.v] + D[f.v] * t; let open = false; for (const o of f.open) if (u > o.a0 && u < o.a1 && v > o.y0 && v < o.y1) { open = true; break; } if (open) continue;
      const i = clamp(Math.floor((u - b[f.u * 2]) / f.lu * f.nu), 0, f.nu - 1), j = clamp(Math.floor((v - b[f.v * 2]) / f.lv * f.nv), 0, f.nv - 1), e = (j * f.nu + i) * 5, E = f.E; out[0] += f.al[0] * E[e] * w; out[1] += f.al[1] * E[e + 1] * w; out[2] += f.al[2] * E[e + 2] * w; out[3] += f.al[0] * E[e + 3] * w; out[4] += f.al[1] * E[e + 4] * w; }
  }
  bake(g, big) {
    const pos = g.attributes.position, nor = g.attributes.normal, F0 = g.attributes.aGlow, n = pos.count, lit = new Float32Array(n * 4), night = new Float32Array(n), inv = this.F.m.clone().invert(), e = inv.elements, b = this.box, seen = new Map(), o1 = new Float64Array(5), o2 = new Float64Array(5), p = [0, 0, 0], q = [0, 0, 0], K = this.o.gain ?? 1;
    for (let i = 0; i < n; i++) { const gl = F0.getX(i), gn = F0.getY(i); if (gl || gn) { lit[i * 4] = lit[i * 4 + 1] = lit[i * 4 + 2] = gl; night[i] = gn; continue; }
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = nor.getX(i), c = nor.getY(i), d = nor.getZ(i); q[0] = e[0] * a + e[4] * c + e[8] * d; q[1] = e[1] * a + e[5] * c + e[9] * d; q[2] = e[2] * a + e[6] * c + e[10] * d; const ql = Math.hypot(...q) || 1; for (let t = 0; t < 3; t++) q[t] /= ql;
      p[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; for (let t = 0; t < 3; t++) p[t] = clamp(p[t] + q[t] * 0.03, b[t * 2] + 0.015, b[t * 2 + 1] - 0.015);
      const g5 = big ? 0.05 : 0.11, key = (((Math.round(p[0] / g5) + 512) * 1024 + Math.round(p[1] / g5) + 256) * 1024 + Math.round(p[2] / g5) + 512) * 125 + (Math.round(q[0] * 2) + 2) * 25 + (Math.round(q[1] * 2) + 2) * 5 + Math.round(q[2] * 2) + 2; let v = seen.get(key);
      if (!v) { this.nl = big && P().tex >= 1024 ? 3 : 1; this.direct(p, q, o1); this.gather(p, q, o2); v = [0, 1, 2, 3, 4].map((t) => o1[t] + o2[t]); seen.set(key, v); }
      lit[i * 4] = v[0] * K; lit[i * 4 + 1] = v[1] * K; lit[i * 4 + 2] = v[2] * K; night[i] = v[3] * K; lit[i * 4 + 3] = v[4]; }
    g.setAttribute('aLit', new THREE.BufferAttribute(lit, 4)); g.setAttribute('aNight', new THREE.BufferAttribute(night, 1)); g.deleteAttribute('aGlow'); LITROOMS.pts = (LITROOMS.pts || 0) + seen.size;
  }
}
// everything in one list of triangles, the long ones cut up so the light has corners to sit in
function roomMerge(geos, L) {
  const P3 = [], N3 = [], T2 = [], C3 = [], A4 = [], G2 = [];
  for (const g of geos) { const p = g.attributes.position.array, n = g.attributes.normal.array, t = g.attributes.uv.array, c = g.attributes.color.array, a = g.attributes.aPbr && g.attributes.aPbr.array, f = g.userData.f || [0.5, 0, 0, 0], cnt = g.attributes.position.count;
    const V = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2], t[i * 2], t[i * 2 + 1], c[i * 3], c[i * 3 + 1], c[i * 3 + 2]], ds = (u, v) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2, mid = (u, v) => u.map((q, i) => (q + v[i]) / 2), a0 = a ? a[0] : 128, a1 = a ? a[1] : 0, a2 = a ? a[2] : 0;
    for (let i = 0; i < cnt; i += 3) { const st = [[V(i), V(i + 1), V(i + 2)]]; while (st.length) { const [x, y, z] = st.pop(), d0 = ds(x, y), d1 = ds(y, z), d2 = ds(z, x), m = Math.max(d0, d1, d2), ar = Math.hypot((y[1] - x[1]) * (z[2] - x[2]) - (y[2] - x[2]) * (z[1] - x[1]), (y[2] - x[2]) * (z[0] - x[0]) - (y[0] - x[0]) * (z[2] - x[2]), (y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0])), wd = ar / Math.sqrt(m || 1), lim = wd < 0.025 ? 3 : wd < 0.09 ? Math.max(L * 2.2, 0.9) : L; if (ar < 1e-9) continue;
        if (!f[2] && m > lim * lim) { if (m === d0) { const q = mid(x, y); st.push([x, q, z], [q, y, z]); } else if (m === d1) { const q = mid(y, z); st.push([x, y, q], [x, q, z]); } else { const q = mid(z, x); st.push([x, y, q], [q, y, z]); } continue; }
        for (const v of [x, y, z]) { P3.push(v[0], v[1], v[2]); N3.push(v[3], v[4], v[5]); T2.push(v[6], v[7]); C3.push(v[8], v[9], v[10]); A4.push(a0, a1, a2, 0); G2.push(f[2], f[3]); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T2, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); g.setAttribute('aPbr', new THREE.BufferAttribute(new Uint8Array(A4), 4, true)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(G2, 2)); return g;
}
// people (and anything else that moves) inside a lit room get the room's own soft light, so nobody stands there with a black chin
const ROOM_FILL = { uRFa: { value: Array.from({ length: 6 }, () => new THREE.Vector4(1, 1, 1, 0)) }, uRFb: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRFc: { value: Array.from({ length: 6 }, () => new THREE.Color(0, 0, 0)) } };
function roomFill(m) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? '' : m.customProgramCacheKey(); m.customProgramCacheKey = () => key + 'rfill';
  m.onBeforeCompile = (sh, r) => { if (base) base.call(m, sh, r); Object.assign(sh.uniforms, ROOM_FILL);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vRFp;').replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 rfp = vec4( transformed, 1.0 );\n #ifdef USE_INSTANCING\n rfp = instanceMatrix * rfp;\n #endif\n vRFp = ( modelMatrix * rfp ).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vRFp; uniform vec4 uRFa[ 6 ], uRFb[ 6 ]; uniform vec3 uRFc[ 6 ];').replace('#include <lights_fragment_end>', `{ float up = ( vec4( normal, 0.0 ) * viewMatrix ).y; for ( int i = 0; i < 6; i ++ ) { vec3 q = step( uRFa[ i ].xyz, vRFp ) * step( vRFp, uRFb[ i ].xyz ); float k = q.x * q.y * q.z; irradiance = mix( irradiance, uRFc[ i ] * PI * ( 0.74 + 0.26 * up ), k ); } }
      #include <lights_fragment_end>`); };
  return m;
}
function updateRooms(dt) {
  LITROOMS.forEach((R, i) => { if (i > 5) return; const a = R.avg || [0, 0, 0, 0, 0], k = (R.o.gain || 1) * (R.o.fill ?? 0.9), c = ROOM_FILL.uRFc.value[i], n = R.U.uRoomNight.value, s = R.U.uRoomSky.value; ROOM_FILL.uRFa.value[i].copy(R.U.uBoxMin.value); ROOM_FILL.uRFb.value[i].copy(R.U.uBoxMax.value); c.setRGB((a[0] * R.level + a[4] * n.r) * k + a[3] * s.r, (a[1] * R.level + a[4] * n.g) * k + a[3] * s.g, (a[2] * R.level + a[4] * n.b) * k + a[3] * s.b); });
  const p = camera.position; for (const R of LITROOMS) { const c = R.U.uProbe.value; if (R.env && Math.hypot(p.x - c.x, p.z - c.z) > 170) continue;
    R.U.uRoomOn.value = R.level; R.U.uRoomNight.value.setRGB(1, 0.8, 0.56).multiplyScalar(R.night); R.U.uRoomSky.value.copy(scene.fog.color).multiplyScalar(R.o.sky ?? 1.0); if (R.skyMat) R.skyMat.color.copy(scene.fog.color).multiplyScalar(0.8);
    if (R.paneMat) R.paneMat.envMapIntensity = 1; R.wait -= dt; const s = R.U.uRoomSky.value, key = [Math.round(R.level * 12), Math.round(R.night * 8), ...[s.r, s.g, s.b].map((v) => Math.round(Math.log2(v + 0.004) * 3))].join(); if (key !== R.stamp && (R.wait <= 0 || !R.env)) { R.stamp = key; R.wait = 0.6; R.shoot(); } }
}

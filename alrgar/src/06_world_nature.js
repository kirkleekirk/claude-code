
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
    sh.uniforms.uTime = U.time; sh.uniforms.uWindS = WINDU.strength; sh.uniforms.uWind = U.wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWindS; uniform vec2 uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 ip = vec2( instanceMatrix[3][0], instanceMatrix[3][2] );
        #else
          vec2 ip = vec2( 0.0 );
        #endif
        float hh = max( position.y - 4.0, 0.0 ) / 30.0;
        float ph = dot( ip, vec2( 0.071, 0.113 ) );
        float sway = ( sin( uTime * 0.9 + ph ) * 0.6 + sin( uTime * 2.3 + ph * 1.7 ) * 0.25 + sin( uTime * 5.1 + position.x * 0.8 + ph ) * 0.08 ) * uWindS * ${amount.toFixed(2)};
        transformed.xz += normalize( uWind + 1e-4 ) * sway * hh * hh * 1.6;`);
  };
  mat.customProgramCacheKey = () => prevKeyStr + '|wind' + amount;
  return mat;
}
function firCrownR(y) { const t = clamp((y - 3.2) / 30.5, 0, 1); return 0.2 + 4.7 * Math.pow(1 - t, 0.85) * Math.min(1, t * 7 + 0.45); }
function makeFirHi() {
  const r = mulberry32(31337);
  const pos = [], nor = [], uv = [], colA = [], idx = [];
  // one bough: a gently arched, drooping card of needled frond (3 rows of vertices so it bends)
  const pushCard = (base, dir, side, len, wid, tint) => {
    const b = pos.length / 3, mid = base.clone().addScaledVector(dir, len * 0.5), tip = base.clone().addScaledVector(dir, len);
    mid.y += len * 0.035; tip.y -= len * 0.17;
    const rows = [[base, 0.3, 0.0, 0.12, 0.88], [mid, 0.46, 0.5, 0.02, 0.98], [tip, 0.5, 1.0, 0.0, 1.0]];
    for (const [c0, hw, u, v0, v1] of rows) for (const [sg, vv] of [[-1, v0], [1, v1]]) {
      const p = c0.clone().addScaledVector(side, sg * wid * hw); pos.push(p.x, p.y, p.z); uv.push(u, vv);
      const n = new THREE.Vector3(p.x, (p.y - 17) * 0.22 + 1.6, p.z).normalize(); nor.push(n.x, n.y, n.z);
      const d = Math.hypot(p.x, p.z) / (firCrownR(p.y) + 0.01); const ao = lerp(0.55, 1.0, clamp(d, 0, 1)) * lerp(0.72, 1.08, clamp((p.y - 4) / 29, 0, 1)) * tint;
      colA.push(ao, ao, ao);
    }
    idx.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 5, b + 2, b + 5, b + 4);
  };
  let ang = r() * 6.28;
  for (let y = 3.2; y < 33.6; y += 0.7) {
    const R = firCrownR(y), n = y > 29 ? 3 : y > 24 ? 5 : 7, low = y < 8.5;
    for (let k = 0; k < n; k++) {
      ang += 2.39996 + (r() - 0.5) * 0.5;
      if (low && r() < 0.55 * (1 - (y - 3.2) / 5.3)) continue;            // the lowest boughs have died back: bare trunk with a few survivors
      const droop = -0.26 - r() * 0.24 + (y > 27 ? 0.45 : 0);
      const dir = new THREE.Vector3(Math.cos(ang), droop, Math.sin(ang)).normalize();
      const base = new THREE.Vector3(Math.cos(ang) * 0.14, y + (r() - 0.5) * 0.35, Math.sin(ang) * 0.14);
      const len = R * (0.78 + r() * 0.4) * (low ? 0.85 : 1), wid = clamp(len * 0.72, 0.7, 2.8), tint = 0.86 + r() * 0.28;
      const side0 = new THREE.Vector3().crossVectors(dir, UP).normalize();
      for (const roll of [0.55, -0.55]) { const side = side0.clone().applyAxisAngle(dir, roll + (r() - 0.5) * 0.4); pushCard(base, dir, side, len, wid, tint); }
    }
  }
  const cards = new THREE.BufferGeometry();
  cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cards.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cards.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cards.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); cards.setIndex(idx);
  // trunk with a root flare, plus the dead twig-stubs of boughs that gave up in the shade
  const parts = [];
  const trunk = setColor(cylGeo(0.1, 0.6, 34, 10, 1.5), new THREE.Color(1, 1, 1)); trunk.translate(0, 17, 0); parts.push(trunk.toNonIndexed());
  const flare = setColor(cylGeo(0.6, 0.98, 0.9, 10, 1.5), new THREE.Color(0.9, 0.9, 0.9)); flare.translate(0, 0.35, 0); parts.push(flare.toNonIndexed());
  for (let i = 0; i < 10; i++) {
    const a = r() * 6.28, y = 1.6 + r() * 6.4, l = 0.45 + r() * 0.85, d = new THREE.Vector3(Math.cos(a), -0.12 - r() * 0.35, Math.sin(a)).normalize();
    const st = setColor(cylGeo(0.012, 0.04, l, 4, 0.4), new THREE.Color(0.55, 0.5, 0.45));
    st.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(d.x * (0.5 + l / 2), y + d.y * l / 2, d.z * (0.5 + l / 2)), new THREE.Quaternion().setFromUnitVectors(UP, d), new THREE.Vector3(1, 1, 1))); parts.push(st.toNonIndexed());
  }
  const bark = BGU.mergeGeometries(parts, false);
  // a small dark inner mass so you never see straight through the crown
  const core = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const y = 4.2 + i * 2.4; return new THREE.Vector2(Math.max(0.05, firCrownR(y) * (0.2 + 0.04 * Math.sin(i * 2.1))), y); }), 9);
  const cp = core.attributes.position; for (let i = 0; i < cp.count; i++) { const k = 0.8 + r() * 0.4; cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k); }
  core.computeVertexNormals(); setColor(core, new THREE.Color(0.5, 0.5, 0.5));
  return BGU.mergeGeometries([bark, core.toNonIndexed(), cards.toNonIndexed()], true);
}
function makeFirMid() {
  const r = mulberry32(77), geos = [];
  for (let i = 0; i < 8; i++) {
    const yb = 3.6 + i * 3.55, yt = yb + 6.2 - i * 0.25, R = firCrownR(yb) * 1.08 + 0.2;
    const g = new THREE.ConeGeometry(R, yt - yb, 13, 1, true); g.translate(0, (yb + yt) / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < (yb + yt) / 2 - 0.05) { const j = 0.72 + r() * 0.5; p.setX(k, p.getX(k) * j); p.setZ(k, p.getZ(k) * j); p.setY(k, p.getY(k) - r() * 1.1); }
    g.computeVertexNormals(); const nn = g.attributes.normal; for (let k = 0; k < nn.count; k++) { const v = new THREE.Vector3(nn.getX(k), nn.getY(k) + 0.9, nn.getZ(k)).normalize(); nn.setXYZ(k, v.x, v.y, v.z); }
    const shade = 0.78 + i * 0.03; setColor(g, new THREE.Color(shade, shade, shade)); geos.push(g.toNonIndexed());
  }
  const t = cylGeo(0.12, 0.55, 8, 6, 1.5); t.translate(0, 4, 0); setColor(t, new THREE.Color(0.42, 0.33, 0.26)); geos.push(t.toNonIndexed());
  return BGU.mergeGeometries(geos, false);
}
function makeFirFar() {
  const prof = [[0.3, 1.5], [4.5, 5.5], [4.3, 10], [3.6, 16], [2.7, 22], [1.6, 27.5], [0.5, 31.5], [0.02, 34]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(prof, 6); g.computeVertexNormals();
  const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) { const v = new THREE.Vector3(nn.getX(i), nn.getY(i) + 0.8, nn.getZ(i)).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  setColor(g, new THREE.Color(0.85, 0.85, 0.85)); return g;
}

function makeFirImpostorTex() {
  const W = 512, H = 1024, c = mkCanvas(W, H), g = c.getContext('2d'), r = mulberry32(9090);
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#3b2d23'; g.fillRect(W / 2 - 7, H * 0.62, 14, H * 0.38);
  const top = H * 0.02, bot = H * 0.9;
  for (let i = 0; i < 95; i++) {
    const t = i / 95, y = top + t * (bot - top), R = (W * 0.47) * Math.pow(t, 0.8) * (0.78 + 0.32 * r()) * Math.min(1, t * 9 + 0.25) + 5;
    for (const sd of [-1, 1]) {
      const x0 = W / 2, x1 = W / 2 + sd * R, droop = R * (0.28 + r() * 0.12), th = 10 + t * 26;
      const shade = 0.75 + r() * 0.5;
      const gr = g.createLinearGradient(x0, y, x1, y + droop); gr.addColorStop(0, `rgb(${16 * shade | 0},${24 * shade | 0},${16 * shade | 0})`); gr.addColorStop(0.6, `rgb(${36 * shade | 0},${52 * shade | 0},${34 * shade | 0})`); gr.addColorStop(1, `rgb(${58 * shade | 0},${78 * shade | 0},${52 * shade | 0})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y - th * 0.3);
      g.quadraticCurveTo(x0 + sd * R * 0.55, y - th * 0.4, x1, y + droop);
      // jagged lower edge back to the trunk
      const n = 9; for (let k = n; k >= 0; k--) { const tt = k / n; const xx = x0 + sd * R * tt, yy = y + droop * Math.pow(tt, 1.6) + th * (0.6 + 0.8 * r()) * (1 - tt * 0.5); g.lineTo(xx + sd * (r() - 0.5) * 8, yy); }
      g.closePath(); g.fill();
    }
  }
  // needle fringe noise on the edges
  g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.22; for (let y = 0; y < H; y += 128) for (let x = 0; x < W; x += 128) g.drawImage(NZ.fine, x, y, 128, 128); g.restore();
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeFirImpostorGeo() {
  const pos = [], nor = [], uv = [], idx = [], w = 5.6, h = 35;
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3, cx = Math.cos(a), cz = Math.sin(a), b = pos.length / 3;
    const v = [[-w, 0, 0, 0], [w, 0, 1, 0], [w, h, 1, 1], [-w, h, 0, 1]];
    for (const [x, y, u, vv] of v) { pos.push(x * cx, y, x * cz); const n = new THREE.Vector3(Math.sign(x) * cx, 0.9, Math.sign(x) * cz).normalize(); nor.push(n.x, n.y, n.z); uv.push(u, vv); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // horizontal crown discs (second material): what you see of a fir from above
  const p2 = [], n2 = [], u2 = [], i2 = [];
  for (const [yy, rad, rot] of [[h * 0.2, w * 0.98, 0.0], [h * 0.42, w * 0.72, 0.7], [h * 0.66, w * 0.42, 1.9]]) {
    const b = p2.length / 3; for (const [x, z, u, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const cr = Math.cos(rot), sr = Math.sin(rot); p2.push((x * cr - z * sr) * rad, yy, (x * sr + z * cr) * rad); n2.push(0, 1, 0); u2.push(u, vv); }
    i2.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(n2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); g2.setIndex(i2);
  return BGU.mergeGeometries([g, g2], true);
}
function makeFirCrownTopTex() {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(4242); g.clearRect(0, 0, S, S); g.translate(S / 2, S / 2);
  for (let layer = 0; layer < 3; layer++) {
    const n = 26 - layer * 6, R0 = S * (0.47 - layer * 0.12);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * 0.2, len = R0 * (0.75 + r() * 0.25), wd = 0.18 + r() * 0.08, sh = 0.7 + r() * 0.5 + layer * 0.15;
      const gr = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len); gr.addColorStop(0, `rgb(${14 * sh | 0},${20 * sh | 0},${14 * sh | 0})`); gr.addColorStop(1, `rgb(${52 * sh | 0},${70 * sh | 0},${46 * sh | 0})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); const steps = 7;
      for (let k = 0; k <= steps; k++) { const t = k / steps, aa = a - wd * (1 - t * 0.7), rr2 = len * t; g.lineTo(Math.cos(aa) * rr2 + (r() - 0.5) * 5, Math.sin(aa) * rr2 + (r() - 0.5) * 5); }
      for (let k = steps; k >= 0; k--) { const t = k / steps, aa = a + wd * (1 - t * 0.7), rr2 = len * t; g.lineTo(Math.cos(aa) * rr2 + (r() - 0.5) * 5, Math.sin(aa) * rr2 + (r() - 0.5) * 5); }
      g.closePath(); g.fill();
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.25; g.drawImage(NZ.fine, 0, 0, S, S); g.restore();
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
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
    pts.push({ x: px, y: h - 0.4, z: pz, s, ry: r() * 6.28 });
  }
  for (const f of FIR_SPOTS) pts.push({ x: f.x, y: terrainHeight(f.x, f.z) - 0.2, z: f.z, s: f.s, ry: r() * 6.28 });
  // precompute matrices
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  FOREST.list = pts; FOREST.mats = new Float32Array(pts.length * 16); FOREST.cols = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => { const v = 0.82 + r() * 0.3; FOREST.cols[i * 3] = v * (0.92 + r() * 0.14); FOREST.cols[i * 3 + 1] = v * (0.95 + r() * 0.1); FOREST.cols[i * 3 + 2] = v * (0.9 + r() * 0.12); });
  pts.forEach((p, i) => { q.setFromAxisAngle(UP, p.ry); m.compose(pv.set(p.x, p.y, p.z), q, sv.set(p.s, p.s * (0.92 + (i % 7) * 0.025), p.s)); m.toArray(FOREST.mats, i * 16); });
}
const FOREST_EXCLUDE = [];
function buildForest() {
  scatterForest();
  const needleMat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: TEX.needles, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.95, color: 0xc2d0ae, envMapIntensity: 0.22 })), 1);
  const barkMat = windify(wetMat({ tex: TEX.bark, vcol: true, wetDark: 0.7, wetRough: 0.6, wetScale: 0.6 }), 0.4);
  const coreMat = windify(new THREE.MeshStandardMaterial({ color: 0x33452d, vertexColors: true, roughness: 1, envMapIntensity: 0.6 }), 1);
  FOREST.hi = new THREE.InstancedMesh(makeFirHi(), [barkMat, coreMat, needleMat], P().nearTrees);
  FOREST.hi.castShadow = true; FOREST.hi.receiveShadow = true; FOREST.hi.frustumCulled = false; FOREST.hi.count = 0; scene.add(FOREST.hi);
  const impMat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: makeFirImpostorTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.6, color: 0xc8d4c0 })), 0.5);
  { const prev = impMat.onBeforeCompile; impMat.onBeforeCompile = (sh, r) => { prev(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
      { vec3 ic = vec3( instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2] ); float dcam = distance( ic, cameraPosition );
        float wide = 1.0 + smoothstep( 120.0, 700.0, dcam ) * 0.7; transformed.xz *= wide; }
      #include <project_vertex>`); }; const pk = impMat.customProgramCacheKey(); impMat.customProgramCacheKey = () => pk + '|wide'; }
  const topMat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: makeFirCrownTopTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.6, color: 0xc8d4c0 })), 0.5);
  FOREST.imp = new THREE.InstancedMesh(makeFirImpostorGeo(), [impMat, topMat], FOREST.list.length); FOREST.imp.frustumCulled = false; FOREST.imp.count = 0; scene.add(FOREST.imp);
  for (const im of [FOREST.hi, FOREST.imp]) { im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  updateForest(true);
}
function updateForest(force) {
  const c = camera.position;
  if (!force && c.distanceToSquared(FOREST.last) < 36) return;
  FOREST.last.copy(c);
  const hiD = 135, farD = P().midDist * 3.2;
  const L = FOREST.list, M = FOREST.mats, CL = FOREST.cols, H = FOREST.hi, I = FOREST.imp;
  let nh = 0, ni = 0; const maxH = H.instanceMatrix.count;
  const put = (im, j, i) => { im.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), j * 16); im.instanceColor.array.set(CL.subarray(i * 3, i * 3 + 3), j * 3); };
  const near = [];
  for (let i = 0; i < L.length; i++) {
    const p = L[i], dx = p.x - c.x, dz = p.z - c.z, d2 = dx * dx + dz * dz;
    if (d2 < hiD * hiD) near.push([d2, i]); else if (d2 < farD * farD) put(I, ni++, i);
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, i] of near) { if (nh < maxH) put(H, nh++, i); else put(I, ni++, i); }
  H.count = nh; I.count = ni;
  for (const im of [H, I]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
}

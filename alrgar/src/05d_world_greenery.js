
// =====================================================================================
// WORLD — bare maples and alders, shrubs, shoreline rocks and driftwood
// =====================================================================================
function makeTwigTex() {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(5150); g.clearRect(0, 0, S, S); g.lineCap = 'round';
  const tw = (x, y, a, len, wd, depth) => {
    const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
    g.strokeStyle = `rgba(${48 + r() * 20 | 0},${40 + r() * 14 | 0},${34 + r() * 10 | 0},1)`; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
    if (depth > 0) { const n = 2 + (r() * 2 | 0); for (let i = 0; i < n; i++) tw(x + (x1 - x) * (0.4 + r() * 0.6), y + (y1 - y) * (0.4 + r() * 0.6), a + (r() - 0.5) * 1.6, len * (0.45 + r() * 0.25), wd * 0.62, depth - 1); }
  };
  for (let k = 0; k < 3; k++) tw(S * (0.1 + r() * 0.2), S * (0.4 + r() * 0.3), -0.3 + (r() - 0.5) * 0.6, S * 0.42, 3.2, 4);
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeLeafTex(palette, count = 70) {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(7171); g.clearRect(0, 0, S, S);
  for (let i = 0; i < count; i++) {
    const x = S * (0.12 + r() * 0.76), y = S * (0.12 + r() * 0.76), s = 7 + r() * 9, a = r() * 6.28; g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = pick(palette); g.beginPath();
    for (let k = 0; k < 10; k++) { const ang = k / 10 * Math.PI * 2, rad = k % 2 ? s * 0.45 : s; g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.9); }
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 1.3); g.stroke(); g.restore();
  }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function cylBetween(a, b, r0, r1, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
  const g = cylGeo(r1, r0, len, seg, 1.2, true); g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir)); g.translate(a.x, a.y, a.z); return g;
}
function makeDecidGeo(seed, kind) { // kind 0 maple (broad, a few yellow leaves left), 1 alder (narrow, pale bark, bare), 2 roadside maple leaning out over the road (local +x)
  const r = mulberry32(seed), bark = [], twigs = [], leaves = [];
  const card = (p, d, size, list) => {
    const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize()).normalize();
    const a = p.clone(), b = p.clone().addScaledVector(d, size), hw = size * 0.5;
    const q = [a.clone().addScaledVector(side, -hw), a.clone().addScaledVector(side, hw), b.clone().addScaledVector(side, hw), b.clone().addScaledVector(side, -hw)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((v) => [v.x, v.y, v.z]), 3));
    const n = new THREE.Vector3(p.x, 0.8, p.z).normalize(); g.setAttribute('normal', new THREE.Float32BufferAttribute([n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); list.push(g.toNonIndexed());
  };
  const H = kind === 0 ? 14 : kind === 2 ? 21 : 16, arch = kind === 2;
  const branch = (p0, dir, len, rad, depth) => {
    const segs = depth === 0 ? 5 : depth === 3 ? 2 : 3; let p = p0.clone(); const d = dir.clone();
    for (let i = 0; i < segs; i++) {
      d.add(new THREE.Vector3((r() - 0.5) * 0.3 + (arch && depth <= 1 ? 0.07 : 0), (r() - 0.3) * 0.18 + (arch && depth === 1 ? (i === 0 ? 0.05 : -0.035) : depth > 0 ? 0.06 : 0.03), (r() - 0.5) * (arch ? 0.22 : 0.3))).normalize();
      const p1 = p.clone().addScaledVector(d, len / segs);
      const r0 = rad * (1 - i / segs * 0.55), r1 = rad * (1 - (i + 1) / segs * 0.55);
      bark.push(cylBetween(p, p1, r0, r1, depth >= 2 ? 4 : 6).toNonIndexed());
      const startK = depth === 0 ? (kind === 0 ? 2 : 3) : 0;
      if (depth < 3 && i >= startK && r() < (depth === 0 ? 0.95 : 0.8)) {
        const n = depth === 0 ? (kind === 1 ? 2 : 3) : 1 + (r() < 0.5 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          const ax = new THREE.Vector3(r() - 0.5, 0, r() - 0.5).normalize();
          const cd = d.clone().applyAxisAngle(ax, (kind === 1 ? 0.45 : 0.65) + r() * 0.45).normalize();
          if (arch && depth === 0) cd.add(new THREE.Vector3([0.62, 0.3, -0.12][k % 3], [0.42, 0.55, 0.62][k % 3], (r() - 0.5) * 0.7)).normalize();
          branch(p1, cd, len * (kind === 1 ? 0.55 : arch && depth === 0 ? 0.85 : 0.62) + r() * len * 0.15, r1 * 0.6, depth + 1);
        }
      }
      p = p1;
    }
    if (depth >= 2) { card(p, d, 1.3 + r() * 1.0, twigs); if (depth === 3) card(p.clone().addScaledVector(d, -0.4), d.clone().applyAxisAngle(UP, 1.3), 1.1 + r() * 0.8, twigs);
      if (kind !== 1 && r() < (arch ? 0.3 : 0.55)) card(p.clone().addScaledVector(d, -0.2), d, 1.1 + r() * 0.6, leaves); }
  };
  branch(new THREE.Vector3(0, -0.3, 0), arch ? new THREE.Vector3(0.2, 1, 0).normalize() : new THREE.Vector3(0, 1, 0), H * (kind === 1 ? 0.55 : 0.42), kind === 1 ? 0.2 : 0.32, 0);
  const merge = (l) => l.length ? BGU.mergeGeometries(l, false) : new THREE.BufferGeometry();
  const gb = merge(bark), gt = merge(twigs), gl = merge(leaves);
  // vertex colours: moss on the bark of maples, pale bark on alders
  const tint = (g, col) => setColor(g, col);
  tint(gb, kind === 1 ? new THREE.Color(1.25, 1.22, 1.12) : arch ? new THREE.Color(0.68, 0.78, 0.58) : new THREE.Color(0.75, 0.82, 0.62)); tint(gt, new THREE.Color(1, 1, 1)); if (gl.attributes.position) tint(gl, new THREE.Color(1, 1, 1));
  const parts = [gb, gt]; if (gl.attributes.position) parts.push(gl);
  for (const p of parts) { for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) p.deleteAttribute(k); }
  return { geo: BGU.mergeGeometries(parts, true), hasLeaves: !!gl.attributes.position };
}
function makeShrubGeo() {
  const geos = [], r = mulberry32(99);
  for (let k = 0; k < 5; k++) { const g = quadGeo(1.6, 1.3, 1, 0, 0, 1, 1); g.rotateY(k * Math.PI / 5 + r() * 0.3); g.rotateX((r() - 0.5) * 0.3); g.translate(0, 0.62, 0);
    const n = g.attributes.normal; const p = g.attributes.position; for (let i = 0; i < n.count; i++) { const v = new THREE.Vector3(p.getX(i), 0.9, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } geos.push(g.toNonIndexed()); }
  return BGU.mergeGeometries(geos, false);
}
function makeShrubTex() {
  const S = 256, c = mkCanvas(S), g = c.getContext('2d'), r = mulberry32(3131); g.clearRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = S * 0.5 + (r() - 0.5) * S * 0.9 * Math.sqrt(r()), y = S * (0.15 + r() * 0.85), w = 6 + r() * 8, a = r() * 6.28;
    const k = 0.6 + r() * 0.6; g.fillStyle = `rgb(${28 * k | 0},${52 * k | 0},${30 * k | 0})`; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, w, w * 0.42, 0, 0, 7); g.fill(); g.restore(); }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeRockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vnoise(v.x * 1.7 + seed, v.y * 1.7 + seed * 2, seed) * 0.5 + vnoise(v.x * 4 + seed, v.z * 4, seed + 5) * 0.18; v.multiplyScalar(0.72 + n); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const up = g.attributes.normal.getY(i), m = smooth(0.35, 0.85, up); col[i * 3] = lerp(0.62, 0.42, m); col[i * 3 + 1] = lerp(0.6, 0.52, m); col[i * 3 + 2] = lerp(0.56, 0.36, m); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
function instanced(geo, mat, list, mk, { shadow = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const m = new THREE.Matrix4();
  list.forEach((it, i) => { mk(it, m); im.setMatrixAt(i, m); }); im.count = list.length; im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
}
function buildGreenery() {
  // deciduous trees: yard trees plus alders along the water and road edges
  const r = mulberry32(2468);
  for (let z = -480; z < 420; z += 9) { if (r() < 0.45) continue; const x = shoreX(z) - 14 - r() * 18; if (occDiskFree(x, z, 3)) { YARD_TREES.push({ x, z, s: 0.7 + r() * 0.5, kind: 1 }); occDisk(x, z, 3, 5); } }
  for (const rd of ROADS) { if (!['hwy', 'rural'].includes(rd.spec.style)) continue; for (let i = 0; i < rd.S.length; i += 6) { if (r() < 0.55) continue; const q = rd.S[i], sd = r() < 0.5 ? 1 : -1, off = rd.spec.half + 5.5 + r() * 4; const x = q.x - q.tz * sd * off, z = q.z + q.tx * sd * off; if (occDiskFree(x, z, 3) && coreMask(x, z) < 0.3) { YARD_TREES.push({ x, z, s: 0.75 + r() * 0.5, kind: r() < 0.7 ? 1 : 0 }); occDisk(x, z, 3, 5); } } }
  const twigTex = makeTwigTex(), leafTex = makeLeafTex(['#b8862a', '#c9a033', '#9a6a22', '#d0a848', '#7a5a2a']);
  const barkMat = windify(wetMat({ tex: TEX.bark, vcol: true, wetDark: 0.65, wetRough: 0.55, wetScale: 0.8 }), 0.25);
  const twigMat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: twigTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, color: 0xb0a898 }), 3.0), 0.8);
  const leafMat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }), 3.0), 1.0);
  const variants = [makeDecidGeo(101, 0), makeDecidGeo(202, 0), makeDecidGeo(303, 1), makeDecidGeo(404, 1), makeDecidGeo(505, 2), makeDecidGeo(616, 2), makeDecidGeo(727, 2)];
  const byVar = [[], [], [], [], [], [], []]; YARD_TREES.forEach((t, i) => byVar[t.kind === 0 ? (i % 2) : t.kind === 2 ? 4 + (i % 3) : 2 + (i % 2)].push(t));
  variants.forEach((v, vi) => {
    const mats = v.hasLeaves ? [barkMat, twigMat, leafMat] : [barkMat, twigMat];
    instanced(v.geo, mats, byVar[vi], (t, m) => { const y = terrainHeight(t.x, t.z), q = new THREE.Quaternion().setFromAxisAngle(UP, t.kind === 2 ? Math.atan2(-t.lz, t.lx) + Math.sin(t.x * 3.7 + t.z) * 0.22 : (t.x * 7.3 + t.z) % 6.28); if (t.lean && t.kind !== 2) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(t.lz, 0, -t.lx).normalize(), t.lean)); m.compose(new THREE.Vector3(t.x, y - 0.2, t.z), q, new THREE.Vector3(t.s, t.s * (0.9 + (Math.abs(t.z) % 3) * 0.05), t.s)); }, { shadow: false });
    for (const t of byVar[vi]) COLLIDERS.push({ x0: t.x - 0.4, x1: t.x + 0.4, z0: t.z - 0.4, z1: t.z + 0.4 });
  });
  // shrubs
  const shrubMat = windify(alphaMipFix(new THREE.MeshStandardMaterial({ map: makeShrubTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.6, color: 0xc0c8b0, envMapIntensity: 0.8 }), 3.0), 0.3);
  instanced(makeShrubGeo(), shrubMat, SHRUBS, (t, m) => m.compose(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) - 0.1, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.x * 3.1 % 6.28), new THREE.Vector3(t.s, t.s, t.s)));
  // shoreline rocks: boulders at the bluff toe, riprap at the cannery point and the breakwater
  const rocks = [];
  for (let z = -900; z < 700; z += 2.4) {
    const sx = shoreX(z), rr2 = mulberry32(Math.floor(z * 13 + 7));
    const n = 1 + Math.floor(rr2() * 3);
    for (let k = 0; k < n; k++) { const s = -4 + rr2() * 9; const x = sx + s; const sc = 0.4 + rr2() * 1.3 + (z > -70 && z < 30 ? 0.6 : 0); rocks.push({ x, z: z + rr2() * 2, s: sc, rot: rr2() * 6.28 }); }
  }
  for (let t = 0; t < 1; t += 0.012) { const z = lerp(150, 190, t), x = lerp(shoreX(150) + 4, 250, t) + Math.sin(t * 9) * 2; for (let k = 0; k < 3; k++) rocks.push({ x: x + (Math.random() - 0.5) * 5, z: z + (Math.random() - 0.5) * 4, s: 0.9 + Math.random() * 1.2, rot: Math.random() * 6 }); }
  const rockMat = wetMat({ tex: TEX.concrete, vcol: true, color: 0x6a6a66, wetDark: 0.55, wetRough: 0.3, wetScale: 1.0, normalScale: 1.6 });
  const rockGeos = [makeRockGeo(1.3), makeRockGeo(4.7), makeRockGeo(9.1)];
  rockGeos.forEach((g, gi) => instanced(g, rockMat, rocks.filter((_, i) => i % 3 === gi), (t, m) => m.compose(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) - t.s * 0.25, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.rot, 0)), new THREE.Vector3(t.s * 1.3, t.s, t.s)), { shadow: true }));
  // driftwood on the beaches
  const logs = []; const rl = mulberry32(8642);
  for (let z = -600; z < 500; z += 5) { if (rl() < 0.55) continue; const s = 1 + rl() * 9, x = shoreX(z) + s; if (z > -70 && z < 30) continue; logs.push({ x, z, len: 3 + rl() * 9, r: 0.15 + rl() * 0.35, rot: rl() * 6.28, tilt: (rl() - 0.5) * 0.2 }); }
  const logGeo = cylGeo(1, 1, 1, 8, 1.2); logGeo.rotateZ(Math.PI / 2);
  const logMat = wetMat({ tex: TEX.wood, vcol: false, color: 0xb8b0a4, wetDark: 0.6, wetRough: 0.5, wetScale: 1.0 });
  instanced(logGeo, logMat, logs, (t, m) => m.compose(new THREE.Vector3(t.x, terrainHeight(t.x, t.z) + t.r * 0.6, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.rot, t.tilt)), new THREE.Vector3(t.len, t.r, t.r)), { shadow: true });
}

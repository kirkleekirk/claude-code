
// =====================================================================================
// WORLD — Pioneer Cemetery, and the pilings and thin timbers older parts of the waterfront share (the harbour itself is in 05q_harbor.js)
// =====================================================================================
function pilings(B, x, z, top, r = 0.22) { const b = WORLD.waterLevel - 3; B.wood.add(cylGeo(r, r * 1.1, top - b, 7, 1.2), x, (top + b) / 2, z, 0, C(0x4a3e32)); }
function segBox(bucket, a, b, t, h, color) { // thin box from a to b (Vector3), cross-section t x h
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); const g = boxGeo(t, h, len, 1);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d, UP); m.setPosition(a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2);
  TOWN.b[bucket].addMatrix(g, m, color);
}
// ---------- Pioneer Cemetery (end of Spruce Lane) ----------
function buildCemetery() {
  const road = ROADS.find((r) => r.spec.id === 'spruce'), e = road.S[road.S.length - 1];
  const ang = Math.atan2(e.tx, e.tz), cx = e.x + e.tx * 26, cz = e.z + e.tz * 26; // beyond the end of the lane
  const W = 52, D = 40, B = TOWN.b, r = mulberry32(1885);
  const F = new Frame(cx, 0, cz, ang + Math.PI);
  const yAt = (lx, lz) => { const p = F.P(lx, 0, lz); return drawnHeight(p.x, p.z); };
  // wrought-iron fence with a gate facing the lane
  const fenceC = C(0x1a1c1c);
  const run = (ax, az, bx, bz, gate) => { const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.2);
    for (let i = 0; i <= n; i++) { const t = i / n, lx = lerp(ax, bx, t), lz = lerp(az, bz, t); if (gate && Math.abs(lx) < 2.2) continue; const y = yAt(lx, lz); const p = F.P(lx, 0, lz); B.metal.add(boxGeo(0.025, 1.6, 0.025), p.x, y + 0.75, p.z, 0, fenceC); B.metal.add(cylGeo(0.0, 0.035, 0.12, 4), p.x, y + 1.6, p.z, 0, fenceC); }
    const ns = Math.ceil(len / 2.5);
    for (let k = 0; k < ns; k++) { const t0 = k / ns, t1 = (k + 1) / ns, l0x = lerp(ax, bx, t0), l0z = lerp(az, bz, t0), l1x = lerp(ax, bx, t1), l1z = lerp(az, bz, t1);
      if (gate && Math.max(Math.abs(l0x), Math.abs(l1x)) < 2.2 + 2.5 && Math.min(Math.abs(l0x), Math.abs(l1x)) < 2.2) continue;
      const pa = F.P(l0x, 0, l0z), pb = F.P(l1x, 0, l1z); pa.y = yAt(l0x, l0z); pb.y = yAt(l1x, l1z);
      for (const hy of [0.3, 1.4]) segBox('metal', pa.clone().setY(pa.y + hy), pb.clone().setY(pb.y + hy), 0.04, 0.04, fenceC); } };
  run(-W / 2, D / 2, W / 2, D / 2, true); run(-W / 2, -D / 2, W / 2, -D / 2, false); run(-W / 2, -D / 2, -W / 2, D / 2, false); run(W / 2, -D / 2, W / 2, D / 2, false);
  // gate arch with name
  for (const sx of [-2.3, 2.3]) { const p = F.P(sx, 0, D / 2); B.brick.add(boxGeo(0.6, 2.6, 0.6, 1), p.x, yAt(sx, D / 2) + 1.3, p.z, 0, C(0xb0a89a)); }
  { const p = F.P(0, 0, D / 2); B.metal.add(boxGeo(5.0, 0.08, 0.08), p.x, yAt(0, D / 2) + 3.6, p.z, ang + Math.PI, fenceC);
    const sm = new THREE.Matrix4().compose(new THREE.Vector3(p.x, yAt(0, D / 2) + 3.2, p.z), new THREE.Quaternion().setFromAxisAngle(UP, ang + Math.PI), ONE);
    const uv = signUV('PIONEER CEMETERY', 'serif', 4.4 / 0.55, '#1a1c1c', '#c8c0b0', 'EST. 1885');
    TOWN.b.signs.addMatrix(quadGeo(4.4, 0.55, 1, uv[0], uv[1], uv[2], uv[3]), sm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05)), _white);
    TOWN.b.signs.addMatrix(quadGeo(4.4, 0.55, 1, uv[0], uv[1], uv[2], uv[3]), sm.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05)), _white); }
  { // grass with patches of moss and dry straw (vertex colours), UVs in metres so the ground texture isn't stretched across the whole yard
    const gp = new THREE.PlaneGeometry(W - 1, D - 1, 26, 20); gp.rotateX(-Math.PI / 2); const pp = gp.attributes.position, uu = gp.attributes.uv, n = pp.count, ca = new Float32Array(n * 3), cc = new THREE.Color(), c2 = new THREE.Color(), c3 = new THREE.Color();
    for (let i = 0; i < n; i++) { const lx = pp.getX(i), lz = pp.getZ(i); pp.setY(i, yAt(lx, lz) + 0.05); uu.setXY(i, lx / 6, lz / 6);
      const w = F.P(lx, 0, lz), t = fbm(w.x * 0.06, w.z * 0.06, 3, 31), t2 = fbm(w.x * 0.17 + 9, w.z * 0.17, 2, 32);
      cc.setHex(0x5c7634).lerp(c2.setHex(0x7e7c48), smooth(0.42, 0.72, t)).lerp(c3.setHex(0x44582c), smooth(0.5, 0.8, t2) * 0.7);
      ca[i * 3] = cc.r; ca[i * 3 + 1] = cc.g; ca[i * 3 + 2] = cc.b; }
    gp.setAttribute('color', new THREE.BufferAttribute(ca, 3)); gp.computeVertexNormals(); gp.applyMatrix4(F.m); lawnAttrs(gp, null, 0.7);
    const lawn = new THREE.Mesh(gp, lawnMat()); lawn.receiveShadow = true; lawn.layers.set(LAYER_GROUND); scene.add(lawn); CEMETERY.lawn = lawn;
    // the gravel path from the gate to the crypt, pale and worn, with a darker wheel-rut edge
    const pa = edgeStrip(new THREE.PlaneGeometry(2.7, D - 2, 4, 24), 1.35); pa.rotateX(-Math.PI / 2); const p2 = pa.attributes.position, u2 = pa.attributes.uv; for (let i = 0; i < p2.count; i++) { p2.setY(i, yAt(p2.getX(i), p2.getZ(i)) + 0.08); u2.setXY(i, p2.getX(i) / 2.5, p2.getZ(i) / 2.5); } pa.computeVertexNormals(); pa.applyMatrix4(F.m);
    const path = new THREE.Mesh(pa, wetMat({ tex: TEX.gravel, color: 0xd0c8ba, fray: 0.5, puddles: 0.6, wetDark: 0.6, wetRough: 0.5, wetReflect: 0.2, normalScale: 1.2, polygonOffset: true })); path.receiveShadow = true; path.layers.set(LAYER_GROUND); scene.add(path); }
  { const lp = F.P(3.4, 0, D / 2 + 1.2), ly = drawnHeight(lp.x, lp.z); B.metal.add(cylGeo(0.07, 0.1, 3.6, 8), lp.x, ly + 1.8, lp.z, 0, C(0x1a1c1c)); B.metal.add(boxGeo(0.42, 0.55, 0.42), lp.x, ly + 3.85, lp.z, 0, C(0x1a1c1c)); B.emissive.add(boxGeo(0.3, 0.38, 0.3), lp.x, ly + 3.85, lp.z, 0, C(0xffd8a0));
    addAnchor({ pos: new THREE.Vector3(lp.x, ly + 3.8, lp.z), color: new THREE.Color(1.0, 0.7, 0.4), power: 70, distance: 20, glow: 0.35, kind: 'lantern', group: 'street', flicker: 0.25 }); }
  // headstones in uneven rows, leaning, mossy
  const stoneC = [0x8a8a84, 0x9a968c, 0x6e6e68, 0xb0aca2, 0x5a5e58];
  const r2 = mulberry32(1896), pick2 = (a) => a[Math.floor(r2() * a.length) % a.length], MOUND = new THREE.SphereGeometry(1, 10, 5), MUM = new THREE.SphereGeometry(0.15, 8, 5);
  for (let row = 0; row < 7; row++) for (let k = 0; k < 13; k++) {
    if (r() < 0.22) continue;
    const lx = -W / 2 + 3 + k * 3.7 + (r() - 0.5) * 1.2, lz = -D / 2 + 3.5 + row * 5 + (r() - 0.5) * 1.0; if (Math.abs(lx) < 2.5 && lz > D / 2 - 6) continue;
    const p = F.P(lx, 0, lz), y = yAt(lx, lz), col = C(pick(stoneC)), lean = (r() - 0.5) * 0.22, rot = ang + Math.PI + (r() - 0.5) * 0.15, t = r();
    if (t < 0.55) { const h = 0.7 + r() * 0.6; B.concreteV.add(boxGeo(0.6 + r() * 0.3, h, 0.14, 0.6), p.x, y + h / 2 - 0.1, p.z, rot, col, lean); if (r() < 0.6) B.concreteV.add(cylGeo(0.36, 0.36, 0.14, 12, 0.6), p.x, y + h - 0.1, p.z, rot, col, Math.PI / 2 + lean * 0, lean); }
    else if (t < 0.75) { B.concreteV.add(boxGeo(0.12, 1.2, 0.12, 0.6), p.x, y + 0.5, p.z, rot, col, lean); B.concreteV.add(boxGeo(0.62, 0.12, 0.12, 0.6), p.x, y + 0.75, p.z, rot, col, lean); }
    else if (t < 0.88) { B.concreteV.add(boxGeo(0.5, 0.4, 0.5, 0.6), p.x, y + 0.1, p.z, rot, col); B.concreteV.add(cylGeo(0.05, 0.22, 2.2, 4, 0.6), p.x, y + 1.4, p.z, rot + Math.PI / 4, col); }
    else { B.concreteV.add(boxGeo(0.9, 0.35, 1.9, 0.6), p.x, y + 0.1, p.z, rot, col); }
    if (t < 0.75) { // a low mound of turned earth in front of the stone, and now and then a pot of October mums
      const q = F.P(lx, 0, lz + 1.1), qy = yAt(lx, lz + 1.1), m2 = r2(); B.ground.add(MOUND, q.x, qy + 0.01, q.z, rot, C(m2 < 0.4 ? 0x4a4234 : m2 < 0.75 ? 0x5a4e3c : 0x3a3a2c), 0, 0, 0.34 + r2() * 0.1, 0.07 + r2() * 0.05, 0.85 + r2() * 0.25);
      if (r2() < 0.3) { const fy = qy + 0.1; B.concreteV.add(cylGeo(0.1, 0.07, 0.15, 8, 0.3), q.x, fy, q.z, 0, C(0x8a5a3a)); B.paintedMetal.add(MUM, q.x, fy + 0.15, q.z, 0, C(pick2([0xc87420, 0xd0a830, 0x8a2a30, 0xb8b0a0])), 0, 0, 1, 0.65, 1); }
    }
  }
  // the Ashgrove family crypt at the back
  { const MF = new Frame(F.P(0, 0, -D / 2 + 5).x, yAt(0, -D / 2 + 5) - 0.2, F.P(0, 0, -D / 2 + 5).z, ang + Math.PI);
    MF.box('concreteV', 0, 1.6, -2.5, 5, 3.2, 5, C(0x8e8a80), 2); MF.box('concreteV', 0, 3.35, -2.5, 5.6, 0.3, 5.6, C(0x7e7a70), 2);
    MF.add('concreteV', triPrism(5.4, 1.2, 0.4, 2), 0, 3.5, -0.1, C(0x8e8a80));
    for (const sx of [-1.8, 1.8]) MF.box('concreteV', sx, 1.6, 0.2, 0.5, 3.2, 0.5, C(0x9e9a90), 1);
    MF.box('metal', 0, 1.2, 0.05, 1.4, 2.3, 0.08, C(0x2a3a30), 1);
    MF.sign(0, 3.0, 0.12, 3.0, 0.4, signUV('ASHGROVE', 'serif', 7.5, '#8e8a80', '#2a2824')); }
  YARD_TREES.push({ ...(() => { const p = F.P(W / 2 - 6, 0, -D / 2 + 8); return { x: p.x, z: p.z }; })(), s: 1.35, kind: 0 });
  YARD_TREES.push({ ...(() => { const p = F.P(-W / 2 + 5, 0, 2); return { x: p.x, z: p.z }; })(), s: 1.1, kind: 1 });
  occRect(cx, cz, W + 8, D + 8, ang, 2);
  CEMETERY.center.set(cx, yAt(0, 0), cz); { const a = F.P(-6, 0, D / 2 - 3.5), b = F.P(1, 0, -D / 2 + 5); CEMETERY.inside.set(a.x, terrainHeight(a.x, a.z), a.z); CEMETERY.crypt.set(b.x, terrainHeight(b.x, b.z), b.z); } { const gp = F.P(0, 0, D / 2 + 5); CEMETERY.gate.set(gp.x, terrainHeight(gp.x, gp.z), gp.z); }
}
const CEMETERY = { center: new THREE.Vector3(), gate: new THREE.Vector3(), inside: new THREE.Vector3(), crypt: new THREE.Vector3() };

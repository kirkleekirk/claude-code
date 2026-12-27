
// =====================================================================================
// WORLD — the pilings and thin timbers older parts of the waterfront share (the harbour itself is in 05q_harbor.js, the cemetery in 05s_cemetery.js)
// =====================================================================================
function pilings(B, x, z, top, r = 0.22) { const b = WORLD.waterLevel - 3; B.wood.add(poleGeo(r, r * 1.1, top - b, 7, 1.2), x, (top + b) / 2, z, 0, C(0x4a3e32)); }
function segBox(bucket, a, b, t, h, color) { // thin box from a to b (Vector3), cross-section t x h
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); const g = boxGeo(t, h, len, 1);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d, UP); m.setPosition(a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2);
  TOWN.b[bucket].addMatrix(g, m, color);
}

// Raycast probe (manual Moller-Trumbore; bundled three lacks Raycaster).
const { open } = require('./h.js');
(async () => {
  const html = process.argv[2];
  const v = JSON.parse(process.argv[3]);        // [cx,cy,cz,tx,ty,tz]
  const px = JSON.parse(process.argv[4]);       // [[x,y],...] in 960x600
  const { browser, page, errors } = await open(html, { w: 960, h: 600 });
  const res = await page.evaluate(({ v, px }) => {
    const T = window.__alrgar, I = window.__int, THREE = window.THREE;
    T.setTime(12);
    const c = T.camera;
    c.position.set(v[0], Math.max(v[1], I.groundY(v[0], v[2]) + 1.5), v[2]);
    c.lookAt(v[3], v[4], v[5]); c.updateMatrixWorld();
    for (const m of I.W.cullables) m.visible = true;
    T.scene.updateMatrixWorld(true);
    c.updateProjectionMatrix();
    const meshes = [];
    T.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position) meshes.push(o); });
    const invPV = new THREE.Matrix4().copy(c.projectionMatrix).invert();
    const out = [];
    for (const [x, y] of px) {
      const nd = [x / 960 * 2 - 1, -(y / 600) * 2 + 1];
      const p0 = new THREE.Vector3(nd[0], nd[1], -1).applyMatrix4(invPV).applyMatrix4(c.matrixWorld);
      const p1 = new THREE.Vector3(nd[0], nd[1], 1).applyMatrix4(invPV).applyMatrix4(c.matrixWorld);
      const O = c.position.clone(), D = p1.sub(p0).normalize();
      const hits = [];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), cc = new THREE.Vector3();
      for (const m of meshes) {
        if (!m.visible) continue;
        let vis = true, q = m; while (q) { if (q.visible === false) { vis = false; break; } q = q.parent; }
        if (!vis) continue;
        const g = m.geometry, pos = g.attributes.position, idx = g.index, mw = m.matrixWorld;
        const n = idx ? idx.count : pos.count;
        for (let i = 0; i < n; i += 3) {
          const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
          a.fromBufferAttribute(pos, ia).applyMatrix4(mw); b.fromBufferAttribute(pos, ib).applyMatrix4(mw); cc.fromBufferAttribute(pos, ic).applyMatrix4(mw);
          const e1x = b.x - a.x, e1y = b.y - a.y, e1z = b.z - a.z, e2x = cc.x - a.x, e2y = cc.y - a.y, e2z = cc.z - a.z;
          const px_ = D.y * e2z - D.z * e2y, py_ = D.z * e2x - D.x * e2z, pz_ = D.x * e2y - D.y * e2x;
          const det = e1x * px_ + e1y * py_ + e1z * pz_;
          if (Math.abs(det) < 1e-9) continue;
          const inv = 1 / det, tx = O.x - a.x, ty = O.y - a.y, tz = O.z - a.z;
          const u = (tx * px_ + ty * py_ + tz * pz_) * inv; if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
          const vv = (D.x * qx + D.y * qy + D.z * qz) * inv; if (vv < 0 || u + vv > 1) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t <= 0.05) continue;
          const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, nl = Math.hypot(nx, ny, nz) || 1;
          const front = (nx * D.x + ny * D.y + nz * D.z) < 0;
          let col = null; if (g.attributes.color) { const ca = g.attributes.color; col = [ca.getX(ia), ca.getY(ia), ca.getZ(ia)].map(t => +t.toFixed(3)); }
          hits.push({ t: +t.toFixed(2), name: m.name || (m.material && m.material.type), mcol: m.material && m.material.color ? m.material.color.getHexString() : null, col, front, side: m.material && m.material.side, n: [nx / nl, ny / nl, nz / nl].map(t => +t.toFixed(2)), p: [O.x + D.x * t, O.y + D.y * t, O.z + D.z * t].map(t => +t.toFixed(2)), tri: [[a.x, a.y, a.z], [b.x, b.y, b.z], [cc.x, cc.y, cc.z]].map(p => p.map(t => +t.toFixed(2))) });
        }
      }
      hits.sort((p, q) => p.t - q.t);
      const h0 = hits.slice(0, 5).map(h => Object.assign(h, { gy: +I.groundY(h.p[0], h.p[2]).toFixed(3), th: +I.terrainH(h.p[0], h.p[2]).toFixed(3) }));
      out.push({ px: [x, y], hits: h0 });
    }
    return out;
  }, { v, px });
  console.log(JSON.stringify(res, null, 0).replace(/\{"px"/g, '\n{"px"').replace(/\{"t"/g, '\n  {"t"'));
  console.log('errors', errors);
  await browser.close();
})();

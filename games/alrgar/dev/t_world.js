// World geometry test suite: thousands of point checks on terrain, roads, bridges,
// props, buildings, colliders and the nav graph. Prints a categorized report.
const { open } = require('./h.js');
const fs = require('fs');

async function worldChecks(page) {
  return page.evaluate(() => {
    const I = window.__int;
    const { ROADS, RIVER, RIVER_HW, RAIL, BRIDGES, W, BOUNDS, MARSH } = I;
    const terrainH = I.terrainH, groundY = I.groundY, roadDist = I.roadDist, riverDist = I.riverDist, railDist = I.railDist, bridgeDeck = I.bridgeDeck;
    const carRoads = ROADS.filter((r) => r[2] !== 'trail');
    const issues = [];
    let checks = 0;
    const add = (cat, msg, x, z, extra) => issues.push({ cat, msg, x: +(+x).toFixed(1), z: +(+z).toFixed(1), ...(extra || {}) });
    const lots = [[-93, 52, -37, 66], [-140, 32, -100, 41.5], [-150, -105, -132, -100], [-228, -60, -168, -22], [214, 30, 282, 41], [-225, -129.5, -185, -121], [30, -60, 90, -12]];
    const inLot = (x, z, m = 0) => lots.some(([x0, z0, x1, z1]) => x > Math.min(x0, x1) - m && x < Math.max(x0, x1) + m && z > Math.min(z0, z1) - m && z < Math.max(z0, z1) + m);
    const solid = W.boxes.filter((b) => !b.thin);
    const inBox = (x, z, m = 0, list = solid) => list.find((b) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
    const yo = (W.roadParams && W.roadParams.yo) || { hwy: 0.09, street: 0.08, dirt: 0.07, trail: 0.06 };

    // ---------- 1. road ribbons vs terrain mesh ----------
    const ribbonVerts = (pts, width, yOff, step = 5, noRaise = false) => {
      const P = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / step));
        for (let k = 0; k < n; k++) P.push([ax + (bx - ax) * (k / n), az + (bz - az) * (k / n)]);
      }
      P.push(pts[pts.length - 1]);
      const vs = [];
      for (let i = 0; i < P.length; i++) {
        const p = P[i], a = P[Math.max(0, i - 1)], bb = P[Math.min(P.length - 1, i + 1)];
        let dx = bb[0] - a[0], dz = bb[1] - a[1];
        const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        const nx = -dz, nz = dx, hw = width / 2;
        const lx = p[0] + nx * hw, lz = p[1] + nz * hw, rx = p[0] - nx * hw, rz = p[1] - nz * hw;
        const yl = groundY(lx, lz) + yOff, yr = groundY(rx, rz) + yOff;
        const yc = Math.max(yl, yr, groundY(p[0], p[1]) + yOff);
        vs.push([lx, noRaise ? yl : Math.max(yl, yc - 0.6), lz, rx, noRaise ? yr : Math.max(yr, yc - 0.6), rz, p[0], (W.roadParams ? groundY(p[0], p[1]) + yOff : null), p[1]]);
      }
      return { P, vs };
    };
    // barycentric height on triangle
    const triY = (px, pz, A, B, C) => {
      const v0x = B[0] - A[0], v0z = B[2] - A[2], v1x = C[0] - A[0], v1z = C[2] - A[2], v2x = px - A[0], v2z = pz - A[2];
      const den = v0x * v1z - v1x * v0z; if (Math.abs(den) < 1e-9) return null;
      const u = (v2x * v1z - v1x * v2z) / den, v = (v0x * v2z - v2x * v0z) / den;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) return null;
      return A[1] + u * (B[1] - A[1]) + v * (C[1] - A[1]);
    };
    const roadStats = {};
    for (const [name, w, kind, pts] of ROADS) {
      const vs = (W.roadVs && W.roadVs[name]) || ribbonVerts(pts, w, yo[kind], (W.roadParams && W.roadParams.step[kind]) || 5, !!(W.roadParams && W.roadParams.noRaise && W.roadParams.noRaise[kind])).vs;
      let zf = 0, zfAt = null, tot = 0, poke = 0, pokeMax = 0, pokeAt = null, floatN = 0, floatMax = 0, floatAt = null, wet = 0, wetAt = null, steep = 0, steepAt = null;
      for (let i = 0; i < vs.length - 1; i++) {
        const A = vs[i], B = vs[i + 1];
        const AL = [A[0], A[1], A[2]], AR = [A[3], A[4], A[5]], BL = [B[0], B[1], B[2]], BR = [B[3], B[4], B[5]];
        for (let fu = 0.1; fu < 1; fu += 0.2) for (let fv = 0.05; fv < 1; fv += 0.15) {
          // point within quad: along (fu) and across (fv)
          const lx = AL[0] + (BL[0] - AL[0]) * fu, lz = AL[2] + (BL[2] - AL[2]) * fu;
          const rx = AR[0] + (BR[0] - AR[0]) * fu, rz = AR[2] + (BR[2] - AR[2]) * fu;
          const px = lx + (rx - lx) * fv, pz = lz + (rz - lz) * fv;
          let ry;
          if (A[7] !== null && A[7] !== undefined) {
            const AC = [A[6], A[7], A[8]], BC = [B[6], B[7], B[8]];
            ry = triY(px, pz, AL, BL, AC); if (ry === null) ry = triY(px, pz, AC, BL, BC); if (ry === null) ry = triY(px, pz, AC, BC, AR); if (ry === null) ry = triY(px, pz, AR, BC, BR);
          } else { ry = triY(px, pz, AL, BL, AR); if (ry === null) ry = triY(px, pz, AR, BL, BR); }
          if (ry === null) continue;
          checks++;
          const th = terrainH(px, pz);
          const deck = bridgeDeck(px, pz);
          const surf = deck !== null ? Math.max(th, deck + 0.05) : th; // bridge deck box top = y+0.05
          tot++; if (deck === null && ry - surf < 0.03 && ry - surf >= -0.005) { zf++; zfAt = zfAt || [px, pz]; }
          if (surf > ry + 0.005) { poke++; if (surf - ry > pokeMax) { pokeMax = surf - ry; pokeAt = [px, pz]; } }
          if (ry - surf > 0.6) { floatN++; if (ry - surf > floatMax) { floatMax = ry - surf; floatAt = [px, pz]; } }
          if (ry < -0.55 && deck === null && riverDist(px, pz) < RIVER_HW + 3) { wet++; wetAt = wetAt || [px, pz]; }
        }
        // longitudinal steps: compare successive vertex heights
        checks++;
        const dl = Math.abs(B[1] - A[1]), dr = Math.abs(B[4] - A[4]);
        const seg = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1;
        if (Math.max(dl, dr) / seg > 0.35) { steep++; steepAt = steepAt || [A[0], A[2], +(Math.max(dl, dr) / seg).toFixed(2)]; }
      }
      roadStats[name] = { poke, pokeMax: +pokeMax.toFixed(2), floatN, floatMax: +floatMax.toFixed(2), wet, steep, zf, tot };
      if (zf > tot * 0.01) add('road-zfight-risk', `${name}: ${zf}/${tot} pts within 3cm of terrain`, zfAt[0], zfAt[1]);
      if (poke) add('road-terrain-pokes-through', `${name}: ${poke} pts terrain above road (max ${pokeMax.toFixed(2)}m)`, pokeAt[0], pokeAt[1]);
      if (floatN) add('road-floating', `${name}: ${floatN} pts road >0.6m above ground (max ${floatMax.toFixed(2)}m)`, floatAt[0], floatAt[1]);
      if (wet) add('road-underwater', `${name}: ${wet} pts below water line w/o bridge`, wetAt[0], wetAt[1]);
      if (steep) add('road-step', `${name}: ${steep} segments grade >35%`, steepAt[0], steepAt[1], { grade: steepAt[2] });
    }

    // ---------- 2. bridges ----------
    for (const br of BRIDGES) {
      const ends = [br.a, br.b];
      for (const [k, e] of ends.entries()) {
        checks++;
        const dr = riverDist(e[0], e[1]);
        if (!br.dam && dr < RIVER_HW + 6) add('bridge-end-in-river-carve', `${br.name} end ${k} only ${dr.toFixed(1)}m from river centre`, e[0], e[1]);
        // step at end: deck height vs terrain just outside along axis
        const dx = br.b[0] - br.a[0], dz = br.b[1] - br.a[1], L = Math.hypot(dx, dz);
        const sgn = k === 0 ? -1 : 1;
        const ox = e[0] + dx / L * 1.0 * sgn, oz = e[1] + dz / L * 1.0 * sgn;
        const ix = e[0] - dx / L * 1.0 * sgn, iz = e[1] - dz / L * 1.0 * sgn;
        const outside = terrainH(ox, oz), inside = groundY(ix, iz);
        checks++;
        if (Math.abs(inside - outside) > 0.3) add('bridge-end-step', `${br.name} end ${k}: ${(inside - outside).toFixed(2)}m step deck→ground`, e[0], e[1]);
      }
    }

    // ---------- 3. instanced props ----------
    const scene = window.__alrgar.scene;
    const sigOf = (g) => { if (!g || !g.attributes || !g.attributes.position) return ''; if (!g.boundingBox) g.computeBoundingBox(); return g.attributes.position.count + ':' + (g.index ? g.index.count : 0) + ':' + g.boundingBox.max.y.toFixed(2) + ':' + g.boundingBox.min.x.toFixed(2); };
    const sig = {};
    const reg = (name, g) => { try { sig[sigOf(g)] = name; } catch (e) {} };
    reg('pole', I.poleGeometry()); reg('lamp', I.lampGeometry()); reg('fence', I.fenceGeometry());
    reg('pine', I.pineGeometry(0)); reg('pine', I.pineGeometry(1)); reg('pine', I.pineGeometry(2));
    reg('bush', I.bushGeometry()); reg('rock', I.rockGeometry()); reg('reed', I.reedGeometry()); reg('deadtree', I.deadTreeGeometry());
    const props = {};
    const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
    scene.traverse((o) => {
      if (!o.isInstancedMesh) return;
      const name = sig[sigOf(o.geometry)];
      if (!name) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m4); v3.setFromMatrixPosition(m4);
        (props[name] || (props[name] = [])).push([v3.x, v3.y, v3.z]);
      }
    });
    const propCounts = Object.fromEntries(Object.entries(props).map(([k, v]) => [k, v.length]));
    const rules = {
      pole: { road: 0.6, lot: 0.3, box: 0.5, rail: 2.5, river: RIVER_HW + 1 },
      lamp: { road: 0.3, lot: 0.2, box: 0.3, rail: 2.5, river: RIVER_HW + 1 },
      fence: { road: 0.2, lot: 0, box: -0.2, rail: 2.5, river: RIVER_HW },
      pine: { road: 1.0, lot: 1.0, box: 0.6, rail: 2.5, river: RIVER_HW - 1 },
      deadtree: { road: 0.8, lot: 0.8, box: 0.5, rail: 2.5, river: RIVER_HW - 2 },
      bush: { road: 0.6, lot: 0.6, box: 0.3, rail: 2.2, river: RIVER_HW - 2 },
      rock: { road: 0.8, lot: 0.8, box: 0.5, rail: 2.4, river: RIVER_HW - 3 },
      reed: { road: 0.3, lot: 0.3, box: 0.2, rail: 2, river: -99 },
    };
    const allRoadsDist = (x, z) => roadDist(x, z, ROADS);
    for (const [name, list] of Object.entries(props)) {
      const R = rules[name]; if (!R) continue;
      const bad = {};
      for (const [x, y, z] of list) {
        checks += 6;
        const rd = allRoadsDist(x, z);
        if (rd < R.road) (bad.road || (bad.road = [])).push([x, z, +rd.toFixed(2)]);
        if (inLot(x, z, R.lot)) (bad.lot || (bad.lot = [])).push([x, z]);
        const bx = inBox(x, z, R.box); if (bx) (bad.box || (bad.box = [])).push([x, z, bx.ref && (bx.ref.key || bx.ref.name || bx.ref.kind) || '?']);
        if (railDist(x, z) < R.rail) (bad.rail || (bad.rail = [])).push([x, z]);
        if (riverDist(x, z) < R.river && bridgeDeck(x, z) === null) (bad.river || (bad.river = [])).push([x, z]);
        const gy = groundY(x, z);
        const dy = y - gy;
        if (name === 'pole' || name === 'lamp' || name === 'fence') { if (Math.abs(dy) > 0.15) (bad.yoff || (bad.yoff = [])).push([x, z, +dy.toFixed(2)]); }
        if (bridgeDeck(x, z) !== null && name !== 'lamp') (bad.onbridge || (bad.onbridge = [])).push([x, z]);
      }
      for (const [k, arr] of Object.entries(bad)) add(`prop-${name}-${k}`, `${arr.length} ${name}(s) fail '${k}'`, arr[0][0], arr[0][1], { samples: arr.slice(0, 8) });
    }

    // ---------- 4. power-line wires through buildings / over roads low ----------
    scene.traverse((o) => {
      if (!o.isLineSegments || !o.material || !o.material.color || o.material.color.getHex() !== 1710618) return;
      const p = o.geometry.attributes.position;
      let through = [], low = 0;
      for (let i = 0; i < p.count; i += 2) {
        const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i), bx = p.getX(i + 1), by = p.getY(i + 1), bz = p.getZ(i + 1);
        const L = Math.hypot(bx - ax, bz - az);
        for (let s = 0; s <= L; s += 1) {
          const t = s / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - Math.sin(Math.PI * t) * 0.6;
          checks++;
          const bb = inBox(x, z, 0.2);
          if (bb && bb.h + (bb.y0 || terrainH(x, z)) > y) { through.push([x, z]); break; }
          if (y - terrainH(x, z) < 3.2) { low++; }
        }
        if (L > 45) add('wire-long-span', `wire span ${L.toFixed(1)}m`, ax, az);
      }
      if (through.length) add('wire-through-building', `${through.length} wire spans pass through buildings`, through[0][0], through[0][1], { samples: through.slice(0, 8) });
      if (low) add('wire-low', `${low} wire samples < 3.2m above terrain`, 0, 0);
    });

    // ---------- 5. buildings / colliders ----------
    const big = solid.filter((b) => b.h >= 2.2 && (b.x1 - b.x0) * (b.z1 - b.z0) > 6);
    for (const b of big) if (!b.ref) b.__nm = `box[${b.x0.toFixed(0)}..${b.x1.toFixed(0)},${b.z0.toFixed(0)}..${b.z1.toFixed(0)} h${b.h}]`;
    for (const b of big) {
      const nm = b.ref && (b.ref.key || b.ref.name || b.ref.kind) || b.__nm || 'box';
      let onRoad = null, onRiver = null, onRail = null, hmin = 1e9, hmax = -1e9;
      for (let x = b.x0 + 0.3; x <= b.x1 - 0.3; x += Math.max(0.5, (b.x1 - b.x0 - 0.6) / 8)) for (let z = b.z0 + 0.3; z <= b.z1 - 0.3; z += Math.max(0.5, (b.z1 - b.z0 - 0.6) / 8)) {
        checks += 4;
        if (!onRoad && roadDist(x, z) < -0.3) onRoad = [x, z];
        if (!onRiver && riverDist(x, z) < RIVER_HW + 1) onRiver = [x, z];
        if (!onRail && railDist(x, z) < 2) onRail = [x, z];
        const h = terrainH(x, z); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
      }
      if (onRoad) add('building-on-road', `${nm} footprint covers a road`, onRoad[0], onRoad[1]);
      if (onRiver) add('building-in-river', `${nm} footprint in river`, onRiver[0], onRiver[1]);
      if (onRail) add('building-on-rail', `${nm} footprint on railway`, onRail[0], onRail[1]);
      if (hmax - hmin > 1.0) add('building-on-slope', `${nm} terrain varies ${(hmax - hmin).toFixed(2)}m under footprint`, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, { range: +(hmax - hmin).toFixed(2) });
    }
    // overlaps between solid colliders of different refs
    for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
      const a = big[i], c = big[j];
      checks++;
      if (a.ref && a.ref === c.ref) continue;
      const ox = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), oz = Math.min(a.z1, c.z1) - Math.max(a.z0, c.z0);
      if (ox > 0.4 && oz > 0.4) add('building-overlap', `${a.ref && (a.ref.key || a.ref.kind) || a.__nm} overlaps ${c.ref && (c.ref.key || c.ref.kind) || c.__nm} (${ox.toFixed(1)}x${oz.toFixed(1)})`, (Math.max(a.x0, c.x0) + Math.min(a.x1, c.x1)) / 2, (Math.max(a.z0, c.z0) + Math.min(a.z1, c.z1)) / 2);
    }
    // doors
    const doorList = [];
    for (const [k, b] of Object.entries(W.buildings)) if (b.door) doorList.push([k, b.door.x, b.door.z]);
    for (const h of W.houses) if (h.door) doorList.push(['house' + (h.id ?? ''), h.door.x, h.door.z]);
    for (const [k, x, z] of doorList) {
      checks += 3;
      const bb = inBox(x, z, 0.35);
      if (bb) add('door-blocked', `${k} door inside a collider (${bb.ref && (bb.ref.key || bb.ref.kind) || 'box'})`, x, z);
      if (riverDist(x, z) < RIVER_HW + 1) add('door-in-river', k, x, z);
      const rd = roadDist(x, z);
      if (rd < -0.2) add('door-on-road', `${k} door in road`, x, z);
    }

    // ---------- 6. nav graph ----------
    const g = W.graph;
    const N = g.nodes.length;
    const comp = new Int32Array(N).fill(-1);
    let nc = 0;
    for (let s = 0; s < N; s++) {
      if (comp[s] >= 0) continue;
      const st = [s]; comp[s] = nc;
      while (st.length) { const u = st.pop(); for (const e of g.adj[u] || []) { const v = typeof e === 'number' ? e : (e.to ?? e[0] ?? e.n); if (v !== undefined && comp[v] < 0) { comp[v] = nc; st.push(v); } } }
      nc++;
    }
    const sizes = {};
    for (let i = 0; i < N; i++) sizes[comp[i]] = (sizes[comp[i]] || 0) + 1;
    const smallComps = Object.entries(sizes).filter(([, n]) => n < N * 0.5);
    for (const [c, n] of smallComps) {
      const i = comp.indexOf(+c);
      const nd = g.nodes[i];
      add('graph-disconnected', `component of ${n} nodes not connected to main`, nd.x ?? nd[0], nd.z ?? nd[1]);
    }
    let nodeBad = 0;
    for (let i = 0; i < N; i++) {
      const nd = g.nodes[i], x = nd.x ?? nd[0], z = nd.z ?? nd[1];
      checks += 2;
      if (inBox(x, z, 0.2)) { nodeBad++; if (nodeBad < 6) add('graph-node-in-collider', `node ${i}`, x, z); }
      if (riverDist(x, z) < RIVER_HW - 1 && bridgeDeck(x, z) === null) add('graph-node-in-river', `node ${i}`, x, z);
    }
    // edges through colliders / river
    let edgeBad = 0, edgeWet = 0;
    for (let i = 0; i < N; i++) for (const e of g.adj[i] || []) {
      const j = typeof e === 'number' ? e : (e.to ?? e[0] ?? e.n);
      if (j === undefined || j < i) continue;
      const a = g.nodes[i], b = g.nodes[j];
      const ax = a.x ?? a[0], az = a.z ?? a[1], bx = b.x ?? b[0], bz = b.z ?? b[1];
      const L = Math.hypot(bx - ax, bz - az);
      for (let s = 0.5; s < L; s += 1) {
        const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L;
        checks++;
        if (inBox(x, z, -0.05)) { edgeBad++; if (edgeBad < 12) add('graph-edge-through-collider', `edge ${i}-${j}`, x, z); break; }
        if (riverDist(x, z) < RIVER_HW - 2 && bridgeDeck(x, z) === null) { edgeWet++; if (edgeWet < 12) add('graph-edge-through-river', `edge ${i}-${j}`, x, z); break; }
      }
    }
    const summary = { nodes: N, components: nc, edgeBad, edgeWet, nodeBad, propCounts, roadStats, boxes: W.boxes.length, houses: W.houses.length };
    return { checks, issues, summary };
  });
}

(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'reports/world_orig.json';
  fs.mkdirSync(require('path').dirname(out), { recursive: true });
  const { browser, page, errors } = await open(html);
  const res = await worldChecks(page);
  res.errors = errors;
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const byCat = {};
  for (const i of res.issues) (byCat[i.cat] || (byCat[i.cat] = [])).push(i);
  console.log('checks:', res.checks, 'issues:', res.issues.length, 'errors:', errors.length);
  console.log(JSON.stringify(res.summary.propCounts), 'nodes', res.summary.nodes, 'comps', res.summary.components);
  for (const [c, l] of Object.entries(byCat)) {
    console.log(`\n[${c}] x${l.length}`);
    for (const i of l.slice(0, 6)) console.log('  ', i.msg, '@', i.x, i.z, i.samples ? JSON.stringify(i.samples.slice(0, 4)) : '');
  }
  await browser.close();
})();

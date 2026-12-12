# Late fixes found by the long simulation run.
EDITS = [
    # Doors hook onto the nearest graph segment they can actually see: the depot door was being
    # attached to the platform footpath on the far side of the building, so NPCs walked through it.
    ("""    function attach(x, z, label) {
      let be = null, bd2 = 1e9;
      for (let a = 0; a < N.length; a++) for (const b of A2[a]) {
        if (b < a) continue;
        if (N[a].trail && N[b].trail && !label) continue;
        const c = segClosest(x, z, N[a].x, N[a].z, N[b].x, N[b].z);
        if (c.d < bd2) {
          bd2 = c.d;
          be = { a, b, c };
        }
      }
      if (!be) return -1;""",
     """    function sightBlocked(x0, z0, x1, z1) {
      return !!sightBox(x0, z0, x1, z1, 0.15);
    }
    W.graph.sightBlocked = sightBlocked;
    function attach(x, z, label) {
      let be = null, bd2 = 1e9, fb = null, fd = 1e9;
      for (let a = 0; a < N.length; a++) for (const b of A2[a]) {
        if (b < a) continue;
        if (N[a].trail && N[b].trail && !label) continue;
        const c = segClosest(x, z, N[a].x, N[a].z, N[b].x, N[b].z);
        if (c.d < fd) {
          fd = c.d;
          fb = { a, b, c };
        }
        if (c.d < bd2 && !sightBlocked(x, z, c.x, c.z)) {
          bd2 = c.d;
          be = { a, b, c };
        }
      }
      if (!be || bd2 > fd + 40) be = fb;
      if (!be) return -1;"""),
    # a node inserted on a footpath stays a footpath node
    ("""        mid = N.push({ x: be.c.x, z: be.c.z, road: true }) - 1;
        A2.push([]);
        A2[be.a] = A2[be.a].filter((v) => v !== be.b);""",
     """        mid = N.push({ x: be.c.x, z: be.c.z, road: true, trail: !!(N[be.a].trail && N[be.b].trail) }) - 1;
        A2.push([]);
        A2[be.a] = A2[be.a].filter((v) => v !== be.b);"""),
    # NPCs leaving a building start from its own door node, and footpaths are walked down the middle
    # (the 4.8 m sidewalk offset is for streets; on a footpath it pushed people into walls).
    ("""    const a = nearestNode(c.x, c.z), b = to.node >= 0 ? to.node : nearestNode(to.x, to.z);
    const nodes = findPath(a, b);
    const N = W.graph.nodes;
    let pts = nodes ? nodes.map((i) => [N[i].x, N[i].z, !!N[i].door]) : [[to.x, to.z, true]];""",
     """    const a = from && !from.outdoor && from.node >= 0 && Math.hypot(c.x - from.x, c.z - from.z) < 0.5 ? from.node : nearestNode(c.x, c.z), b = to.node >= 0 ? to.node : nearestNode(to.x, to.z);
    const nodes = findPath(a, b);
    const N = W.graph.nodes;
    let pts = nodes ? nodes.map((i) => [N[i].x, N[i].z, !!(N[i].door || N[i].trail)]) : [[to.x, to.z, true]];"""),
    # Outdoor hangout spots are random points; re-roll ones that land inside a solid prop
    # (people were standing inside the Founders' Square statue).
    ("""    if (OUTDOOR[key]) {
      const p = OUTDOOR[key]();
      return { x: p.x, z: p.z, outdoor: true, node: nearestNode(p.x, p.z) };""",
     """    if (OUTDOOR[key]) {
      let p = OUTDOOR[key]();
      for (let k = 0; k < 16 && W.boxes.some((b) => b.h >= 1 && p.x > b.x0 - 0.7 && p.x < b.x1 + 0.7 && p.z > b.z0 - 0.7 && p.z < b.z1 + 0.7); k++) p = OUTDOOR[key]();
      return { x: p.x, z: p.z, outdoor: true, node: nearestNode(p.x, p.z) };"""),
    # Walking legs that would cut through a building (e.g. Dusty heading to the yard behind his
    # garage, whose door faces the street) now detour around its corners.
    ("""  function startTravel(c, dest) {""",
     """  function segHitsBox(bx, x0, z0, x1, z1, inset) {
    const ax0 = bx.x0 + inset, ax1 = bx.x1 - inset, az0 = bx.z0 + inset, az1 = bx.z1 - inset;
    if (ax0 >= ax1 || az0 >= az1) return false;
    if (Math.max(x0, x1) <= ax0 || Math.min(x0, x1) >= ax1 || Math.max(z0, z1) <= az0 || Math.min(z0, z1) >= az1) return false;
    const dx = x1 - x0, dz = z1 - z0;
    let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-9) {
      if (x0 <= ax0 || x0 >= ax1) return false;
    } else {
      let ta = (ax0 - x0) / dx, tb = (ax1 - x0) / dx;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 >= t1) return false;
    }
    if (Math.abs(dz) < 1e-9) {
      if (z0 <= az0 || z0 >= az1) return false;
    } else {
      let ta = (az0 - z0) / dz, tb = (az1 - z0) / dz;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 >= t1) return false;
    }
    return true;
  }
  function sightBox(x0, z0, x1, z1, inset = 0.15) {
    for (const bx of W.boxes) if (bx.h >= 1.2 && segHitsBox(bx, x0, z0, x1, z1, inset)) return bx;
    return null;
  }
  function aroundBox(bx, px, pz, qx, qz) {
    const m = 1.4, cs = [[bx.x0 - m, bx.z0 - m], [bx.x1 + m, bx.z0 - m], [bx.x1 + m, bx.z1 + m], [bx.x0 - m, bx.z1 + m]];
    const vp = cs.map((c) => !segHitsBox(bx, px, pz, c[0], c[1], 0.15)), vq = cs.map((c) => !segHitsBox(bx, qx, qz, c[0], c[1], 0.15));
    let best = null, bl = 1e9;
    for (let i = 0; i < 4; i++) if (vp[i]) for (let j = 0; j < 4; j++) if (vq[j]) for (const dir of [1, -1]) {
      const route = [cs[i]];
      let k = i, L = Math.hypot(cs[i][0] - px, cs[i][1] - pz), g = 0;
      while (k !== j && g++ < 4) {
        const nk = (k + dir + 4) % 4;
        L += Math.hypot(cs[nk][0] - cs[k][0], cs[nk][1] - cs[k][1]);
        route.push(cs[nk]);
        k = nk;
      }
      L += Math.hypot(qx - cs[j][0], qz - cs[j][1]);
      if (L < bl) {
        bl = L;
        best = route;
      }
    }
    return best;
  }
  function detourPath(sx, sz, pts) {
    const out = [], q = pts.map((p) => [p[0], p[1]]);
    let px = sx, pz = sz, budget = 12;
    while (q.length) {
      const t = q[0];
      const bx = budget > 0 ? sightBox(px, pz, t[0], t[1], 0.3) : null;
      if (bx) {
        budget--;
        const via = aroundBox(bx, px, pz, t[0], t[1]);
        if (via && via.length) {
          q.unshift(...via.map((v) => [v[0], v[1]]));
          continue;
        }
      }
      q.shift();
      out.push(t);
      px = t[0];
      pz = t[1];
    }
    return out;
  }
  function startTravel(c, dest) {"""),
    ("""    out.push([to.x, to.z]);
    let len = 0;
    for (let i = 1; i < out.length; i++) len += dist(out[i - 1][0], out[i - 1][1], out[i][0], out[i][1]);
    c.dest = dest;
    c.loc = null;
    c.path = out;""",
     """    out.push([to.x, to.z]);
    const route = detourPath(c.x, c.z, out);
    let len = 0;
    for (let i = 1; i < route.length; i++) len += dist(route[i - 1][0], route[i - 1][1], route[i][0], route[i][1]);
    c.dest = dest;
    c.loc = null;
    c.path = route;"""),
]

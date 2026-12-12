# Terrain, river, bridges: fixes the start-of-game bridge glitch, road/terrain poke-through,
# floating road edges, roller-coaster railway, dry trench at river banks, underwater wading.
EDITS = [
# --- river nudged near the Maplewood crossing so the 1st Ave junction sits on dry land
(r'''    [-216, 24.75],
    [-178.5, 45],
    [-141, 73.5],''',
r'''    [-222, 18],
    [-187, 43],
    [-150, 80],'''),
# --- highway runs straight across the (longer) bridge
(r'''[[-600, 0], [-470, 2], [-380, 15], [-300, 28], [-230, 38], [-200, 44], [-158, 47], [-150, 47]]''',
 r'''[[-600, 0], [-470, 2], [-380, 15], [-300, 28], [-230, 38.1], [-157, 47], [-150, 47]]'''),
(r'''    { name: "Maplewood Bridge", a: [-207, 43], b: [-151, 47.2], w: 13, y: 0.55, road: true, truss: true },
    { name: "Rail Trestle", a: [-421, -120], b: [-369, -128.5], w: 6, y: 1.2, rail: true },''',
 r'''    { name: "Maplewood Bridge", a: [-230, 38.1], b: [-157, 47], w: 13, y: 0.55, hump: 0.9, ramp: 0.6, road: true, truss: true },
    { name: "Rail Trestle", a: [-428, -118.92], b: [-364, -129.46], w: 6, y: 1.2, hump: 0.45, ramp: 1, rail: true },'''),
# cipher on the bridge now sits on the south railing instead of hovering over the river
(r'''{ id: "bridge", where: "Maplewood Bridge", at: [-176, 52], text: "THE MAPS ARE WRONG" }''',
 r'''{ id: "bridge", where: "Maplewood Bridge", at: [-183.3, 50], text: "THE MAPS ARE WRONG" }'''),
# --- height function rewrite
(r'''  function heightFn(x, z) {
    const dRoad = roadDist(x, z), dRiv = riverDist(x, z);
    const fm = smooth(3, 55, Math.min(dRoad - 4, dRiv - RIVER_HW - 6));
    const tm = smooth(0, 70, flatDist(x, z));
    const n = noise(x * 75e-4 + 11, z * 75e-4 + 5, 4);
    const ex = Math.max(0, Math.abs(x) - 455), ez = Math.max(0, Math.abs(z) - 285);
    let h2 = (ex * 0.32 + ez * 0.38 + (ex * ex + ez * ez) * 32e-4) * fm;
    h2 += Math.max(0, n - 0.38) * 55 * tm * fm;
    h2 += smooth(-212, -345, z) * 46 * fm * (0.7 + 0.6 * n);
    const dl = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z);
    h2 += 34 * Math.exp(-(dl * dl) / (2 * 44 * 44));
    const dh = Math.hypot(x - HOLLOW.x, z - HOLLOW.z);
    const rm = smooth(10, 50, railDist(x, z)) * smooth(-150, -190, z);
    h2 += (30 * Math.exp(-(dh * dh) / (2 * 62 * 62)) - 26 * Math.exp(-(dh * dh) / (2 * 26 * 26))) * rm;
    const rc = smooth(RIVER_HW - 4, RIVER_HW + 7, dRiv);
    h2 = lerp(-3.4, h2, rc);
    const md = marshDist(x, z);
    if (md < 14) h2 = lerp(-0.95 + noise2(x * 0.1, z * 0.1, 2) * 0.4, h2, smooth(-4, 14, md));
    const ds = Math.hypot(x - SHRINE.x, z - SHRINE.z);
    if (ds < 16) h2 = lerp(0.45, h2, smooth(8, 16, ds));
    return h2;
  }''',
r'''  var WATER_Y = -0.7;
  // natural ground before river carving and road/rail corridors (hills are damped near roads, rail and river)
  function natH(x, z) {
    const dRoad = roadDist(x, z), dRiv = riverDist(x, z), dRail = railDist(x, z);
    const fm = smooth(3, 55, Math.min(dRoad - 4, dRiv - RIVER_HW - 6, dRail - 6));
    const tm = smooth(0, 70, flatDist(x, z));
    const n = noise(x * 75e-4 + 11, z * 75e-4 + 5, 4);
    const ex = Math.max(0, Math.abs(x) - 455), ez = Math.max(0, Math.abs(z) - 285);
    let h2 = (ex * 0.32 + ez * 0.38 + (ex * ex + ez * ez) * 32e-4) * fm;
    h2 += Math.max(0, n - 0.38) * 55 * tm * fm;
    h2 += smooth(-212, -345, z) * 46 * fm * (0.7 + 0.6 * n);
    const dl = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z);
    h2 += 34 * Math.exp(-(dl * dl) / (2 * 44 * 44));
    const dh = Math.hypot(x - HOLLOW.x, z - HOLLOW.z);
    const rm = smooth(10, 50, dRail) * smooth(-150, -190, z);
    h2 += (30 * Math.exp(-(dh * dh) / (2 * 62 * 62)) - 26 * Math.exp(-(dh * dh) / (2 * 26 * 26))) * rm;
    return h2;
  }
  // roads and the railway get a level cross-section (no more terrain poking through or floating edges),
  // a gentle ramp up to each bridge, and a levee where they run beside the river.
  var CORR = null;
  function bridgeRamp(x, z) {
    let r = 0;
    for (const br of BRIDGES) {
      if (!br.ramp) continue;
      for (const e of [br.a, br.b]) {
        const d = Math.hypot(x - e[0], z - e[1]);
        if (d < 48) r = Math.max(r, br.ramp * smooth(48, 0, d));
      }
    }
    return r;
  }
  function buildCorridors() {
    CORR = [];
    let rid = 0;
    const add = (pts, hw, kind) => {
      rid++;
      const inner = kind === "trail" ? 4 : kind === "rail" ? 4 : 7.5, outer = kind === "trail" ? 8.5 : kind === "rail" ? 12 : 15;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const pad = hw + outer, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 2));
        const hs = new Float32Array(n + 1);
        for (let k = 0; k <= n; k++) {
          const x = ax + (bx - ax) * (k / n), z = az + (bz - az) * (k / n);
          hs[k] = natH(x, z) + bridgeRamp(x, z);
        }
        CORR.push({ rid, si: i, ax, az, dx: bx - ax, dz: bz - az, l2: L * L || 1e-9, n, hs, hw, inner, outer, levee: kind !== "trail", x0: Math.min(ax, bx) - pad, x1: Math.max(ax, bx) + pad, z0: Math.min(az, bz) - pad, z1: Math.max(az, bz) + pad });
      }
    };
    for (const [, w, kind, pts] of ROADS) add(pts, w / 2, kind);
    add(RAIL, 2.2, "rail");
  }
  var _cw = [];
  function corridorAt(x, z) {
    let f = 0, lev = 0, bd = 1e9, best = null, n = 0;
    for (const s of CORR) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      let t = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t);
      const w = 1 - smooth(s.hw + s.inner, s.hw + s.outer, d);
      if (w <= 0) continue;
      if (w > f) f = w;
      const fk = t * s.n, k = Math.min(s.n - 1, Math.floor(fk));
      const hc = s.hs[k] + (s.hs[k + 1] - s.hs[k]) * (fk - k);
      _cw[n++] = s;
      s._w = w;
      s._h = hc;
      if (d - s.hw < bd) {
        bd = d - s.hw;
        best = s;
      }
      if (s.levee) lev = Math.max(lev, 1 - smooth(s.hw + 2.5, s.hw + 6, d));
    }
    if (!best) return { f: 0, h: 0, lev: 0 };
    let ws = 0, hs = 0;
    for (let i = 0; i < n; i++) {
      const s = _cw[i];
      if (s.rid === best.rid && Math.abs(s.si - best.si) > 1) continue;
      ws += s._w;
      hs += s._w * s._h;
    }
    return { f, h: hs / ws, lev };
  }
  // true under the open span of a road/rail bridge (where the river channel must stay carved)
  function underSpan(x, z) {
    for (const br of BRIDGES) {
      if (br.dam) continue;
      const ax = br.a[0], az = br.a[1], dx = br.b[0] - ax, dz = br.b[1] - az, L = Math.hypot(dx, dz);
      const t = ((x - ax) * dx + (z - az) * dz) / (L * L);
      const lat = Math.abs((x - ax) * dz - (z - az) * dx) / L;
      const e = br.road ? 9 : 4;
      if (lat < br.w / 2 + 14 && t > e / L && t < 1 - e / L) return true;
    }
    return false;
  }
  // level pads under buildings / landmarks so nothing sits on a slope
  var PADS = null;
  function buildPads() {
    PADS = BUILDINGS.map((d) => ({ x0: d.x - d.w / 2 - 3, x1: d.x + d.w / 2 + 3, z0: d.z - d.d / 2 - 3, z1: d.z + d.d / 2 + 3 }));
    PADS.push({ x0: 366, x1: 390, z0: 97, z1: 127 }, { x0: 386, x1: 398, z0: 90, z1: 102 }, { x0: 284, x1: 328, z0: -42, z1: 34 }, { x0: 471, x1: 485, z0: 7, z1: 21 }, { x0: 343, x1: 373, z0: -100, z1: -82 });
    for (const p of PADS) {
      let h = 1e9;
      for (const [fx, fz] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]]) h = Math.min(h, natH(lerp(p.x0, p.x1, fx), lerp(p.z0, p.z1, fz)));
      p.h = Math.max(h, natH((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2) - 1.5);
    }
  }
  function heightFn(x, z) {
    let h2 = natH(x, z);
    const dRiv = riverDist(x, z);
    const cor = corridorAt(x, z);
    if (cor.f > 0) h2 = lerp(h2, cor.h, cor.f);
    for (const p of PADS) {
      if (x < p.x0 - 8 || x > p.x1 + 8 || z < p.z0 - 8 || z > p.z1 + 8) continue;
      h2 = lerp(h2, p.h, 1 - smooth(0, 8, rectDist(x, z, p.x0, p.z0, p.x1, p.z1)));
    }
    let rc = smooth(RIVER_HW - 6, RIVER_HW + 6, dRiv);
    const lev = cor.lev > 0 && !underSpan(x, z) ? cor.lev : 0;
    if (lev > rc) rc = lev;
    h2 = lerp(-3.4, h2, rc);
    const md = marshDist(x, z);
    if (md < 14) h2 = lerp(-0.95 + noise2(x * 0.1, z * 0.1, 2) * 0.4, h2, Math.max(lev, smooth(-4, 14, md)));
    const ds = Math.hypot(x - SHRINE.x, z - SHRINE.z);
    if (ds < 16) h2 = lerp(0.45, h2, smooth(8, 16, ds));
    return h2;
  }'''),
# --- bridge decks: arched profile that meets the approach road exactly at both ends
(r'''  function bridgeDeck(x, z) {
    for (const br of BRIDGES) {
      const c = segClosest(x, z, br.a[0], br.a[1], br.b[0], br.b[1]);
      if (c.d < br.w / 2 && c.t > 0 && c.t < 1) return br.y;
    }
    return null;
  }''',
r'''  function deckY(br, t) {
    if (br.dam || br.y0 === void 0) return br.y;
    t = clamp(t, 0, 1);
    return br.y0 + (br.y1 - br.y0) * t + (br.hump || 0) * 4 * t * (1 - t);
  }
  function bridgeDeck(x, z) {
    for (const br of BRIDGES) {
      const ax = br.a[0], az = br.a[1], dx = br.b[0] - ax, dz = br.b[1] - az, l2 = dx * dx + dz * dz;
      const t = ((x - ax) * dx + (z - az) * dz) / l2;
      if (t < -0.004 || t > 1.004) continue;
      const ex = x - ax - dx * t, ez = z - az - dz * t;
      if (ex * ex + ez * ez < br.w * br.w / 4) return deckY(br, t);
    }
    return null;
  }'''),
(r'''  function inMarshWater(x, z) {
    return marshDist(x, z) < -2 && Math.hypot(x - SHRINE.x, z - SHRINE.z) > 10;
  }''',
r'''  function inMarshWater(x, z) {
    return marshDist(x, z) < -2 && Math.hypot(x - SHRINE.x, z - SHRINE.z) > 10 && (!HM || terrainH(x, z) < -0.3);
  }
  // standing in the river's water (not on a bridge deck, not on a levee or the bank)
  function inRiverWater(x, z) {
    return riverDist(x, z) < RIVER_HW + 4 && groundY(x, z) < WATER_Y - 0.05;
  }'''),
# terrain build: corridors first, bridge end heights after the heightmap exists
(r'''  function buildTerrain(scene2) {
    HM = new Float32Array(TNX * TNZ);''',
r'''  function buildTerrain(scene2) {
    buildCorridors();
    buildPads();
    HM = new Float32Array(TNX * TNZ);'''),
(r'''    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene2.add(mesh);
    W.terrain = mesh;
  }''',
r'''    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene2.add(mesh);
    W.terrain = mesh;
    for (const br of BRIDGES) {
      if (br.dam) {
        br.y = Math.max(WATER_Y + 0.6, Math.min(terrainH(br.a[0], br.a[1]), terrainH(br.b[0], br.b[1])) + 0.08);
        continue;
      }
      br.y0 = natH(br.a[0], br.a[1]) + bridgeRamp(br.a[0], br.a[1]);
      br.y1 = natH(br.b[0], br.b[1]) + bridgeRamp(br.b[0], br.b[1]);
      br.y = deckY(br, 0.5);
    }
  }'''),
# --- road ribbons: a centre line of vertices (follows the ground better) and skirts so any remaining
# mismatch with the 6 m terrain grid never shows a gap
(r'''    for (let i = 0; i < vs.length - 1; i++) {
      const A2 = vs[i], B = vs[i + 1];
      const quad = [A2[0], A2[1], A2[2], A2[3], A2[4], A2[5], B[0], B[1], B[2], A2[0], A2[1], A2[2], B[3], B[4], B[5], B[0], B[1], B[2]];
      pos.push(A2[0], A2[1], A2[2], B[0], B[1], B[2], A2[3], A2[4], A2[5], A2[3], A2[4], A2[5], B[0], B[1], B[2], B[3], B[4], B[5]);
      for (let k = 0; k < 6; k++) cols.push(c.r, c.g, c.b);
      void quad;
    }''',
r'''    const sc = new THREE.Color(opts.skirtHex !== void 0 ? opts.skirtHex : hex).multiplyScalar(opts.skirtHex !== void 0 ? 1 : 0.72);
    const sk = opts.skirt || 0;
    for (let i = 0; i < vs.length - 1; i++) {
      const A2 = vs[i], B = vs[i + 1];
      pos.push(A2[0], A2[1], A2[2], B[0], B[1], B[2], A2[6], A2[7], A2[8], A2[6], A2[7], A2[8], B[0], B[1], B[2], B[6], B[7], B[8]);
      pos.push(A2[6], A2[7], A2[8], B[6], B[7], B[8], A2[3], A2[4], A2[5], A2[3], A2[4], A2[5], B[6], B[7], B[8], B[3], B[4], B[5]);
      for (let k = 0; k < 12; k++) cols.push(c.r, c.g, c.b);
      if (sk > 0) {
        pos.push(A2[0], A2[1], A2[2], A2[0], A2[1] - sk, A2[2], B[0], B[1], B[2], B[0], B[1], B[2], A2[0], A2[1] - sk, A2[2], B[0], B[1] - sk, B[2]);
        pos.push(A2[3], A2[4], A2[5], B[3], B[4], B[5], A2[3], A2[4] - sk, A2[5], B[3], B[4], B[5], B[3], B[4] - sk, B[5], A2[3], A2[4] - sk, A2[5]);
        for (let k = 0; k < 12; k++) cols.push(sc.r, sc.g, sc.b);
      }
    }'''),
(r'''    for (const [, w, kind, pts] of ROADS) {
      const P2 = ribbon(b, pts, w, colors[kind], yo[kind]);''',
r'''    for (const [, w, kind, pts] of ROADS) {
      const P2 = ribbon(b, pts, w, colors[kind], yo[kind], { skirt: 1.6, skirtHex: kind === "trail" ? 4012070 : 5262928, step: kind === "trail" ? 1.25 : kind === "dirt" ? 2.5 : 5, noRaise: kind === "trail" });'''),
(r'''    const lot = (x0, z0, x1, z1, hex = 3026480) => ribbon(b, [[x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]], Math.abs(z1 - z0), hex, 0.075, { step: 8 });''',
 r'''    const lot = (x0, z0, x1, z1, hex = 3026480) => ribbon(b, [[x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]], Math.abs(z1 - z0), hex, 0.075, { step: 8, skirt: 1.2 });'''),
(r'''    ribbon(b, loop, 6, colors.dirt, 0.07);''',
 r'''    ribbon(b, loop, 6, colors.dirt, 0.07, { skirt: 1.2 });'''),
(r'''    const P = ribbon(rb, RAIL, 3.4, 4867132, 0.1);''',
 r'''    const P = ribbon(rb, RAIL, 3.4, 4867132, 0.1, { skirt: 1.6 });'''),
# --- wider water plane: no more dry trench between the water and the banks
(r'''        return [pp[0] - dz / l * (RIVER_HW + 2), pp[1] + dx / l * (RIVER_HW + 2), pp[0] + dz / l * (RIVER_HW + 2), pp[1] - dx / l * (RIVER_HW + 2)];''',
 r'''        const hw = RIVER_HW + 3.6;
        return [pp[0] - dz / l * hw, pp[1] + dx / l * hw, pp[0] + dz / l * hw, pp[1] - dx / l * hw];'''),
(r'''      const y = -0.7;
      pos.push(A2[0], y, A2[1], B[0], y, B[1], A2[2], y, A2[3], A2[2], y, A2[3], B[0], y, B[1], B[2], y, B[3]);''',
 r'''      const y = WATER_Y;
      pos.push(A2[0], y, A2[1], B[0], y, B[1], A2[2], y, A2[3], A2[2], y, A2[3], B[0], y, B[1], B[2], y, B[3]);'''),
# --- river collision: only deep water blocks (levees, banks and decks are dry land)
(r'''      const lim = RIVER_HW - (opts.wade || 1.8);
      if (rd < lim && bridgeDeck(x, z) === null) {''',
 r'''      const lim = RIVER_HW - (opts.wade || 1.8);
      if (rd < lim && bridgeDeck(x, z) === null && terrainH(x, z) < WATER_Y - 0.8) {'''),
# --- player: wet only when actually in water; wade waist-deep instead of walking on the river bed
(r'''    const wet = inMarshWater(PL.x, PL.z) || riverDist(PL.x, PL.z) < 13;''',
 r'''    const wet = inMarshWater(PL.x, PL.z) || inRiverWater(PL.x, PL.z);'''),
(r'''    const gy = groundY(PL.x, PL.z);
    PL.vy -= 20 * dt;''',
 r'''    let gy = groundY(PL.x, PL.z);
    if (gy < WATER_Y - 1.05 && riverDist(PL.x, PL.z) < RIVER_HW + 4) gy = WATER_Y - 1.05;
    PL.vy -= 20 * dt;'''),
# --- cars: never sink below the waterline at the river's edge
(r'''      this.y = Math.max(this.y, (yf + yb) / 2);
    }''',
 r'''      this.y = Math.max(this.y, (yf + yb) / 2);
      if (this.y < WATER_Y - 0.5 && riverDist(this.x, this.z) < RIVER_HW + 4) this.y = WATER_Y - 0.5;
    }'''),
(r'''        if (c.t > 0 && c.t < 1 && c.d > lim && c.d < br.w / 2 + 4 && riverDist(x, z) < RIVER_HW + 1) {''',
 r'''        if (c.t > 0.015 && c.t < 0.985 && c.d > lim && c.d < br.w / 2 + 4) {'''),
]

# --- bridge models (replaces the old fixed-height box bridges)
EDITS.append((r'''    for (const br of BRIDGES) {
      const [ax, az] = br.a, [bx, bz] = br.b;
      const L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
      const cx = (ax + bx) / 2, cz = (az + bz) / 2;
      if (br.road) {
        b.boxC(br.w, 0.7, L, 5920336, cx, br.y - 0.3, cz, 0, ang, 0);
        for (const sd of [-1, 1]) {
          const ox = Math.cos(ang) * (br.w / 2) * sd, oz = -Math.sin(ang) * (br.w / 2) * sd;
          b.boxC(0.4, 1.1, L, 3033658, cx + ox, br.y + 0.55, cz + oz, 0, ang, 0);
          for (let i = 0; i <= 6; i++) {
            const t = i / 6 - 0.5;
            b.boxC(0.4, 4.5, 0.4, 3033658, cx + ox + Math.sin(ang) * L * t, br.y + 2.2, cz + oz + Math.cos(ang) * L * t, 0, ang, 0);
          }
          b.boxC(0.4, 0.4, L, 3033658, cx + ox, br.y + 4.5, cz + oz, 0, ang, 0);
        }
        for (let i = 1; i < 4; i++) {
          const t = i / 4 - 0.5;
          b.boxC(2.2, 4, 2.2, 5920336, cx + Math.sin(ang) * L * t, -2.4, cz + Math.cos(ang) * L * t, 0, ang, 0);
        }
      } else if (br.rail) {
        b.boxC(br.w, 0.5, L, 4863012, cx, br.y - 0.25, cz, 0, ang, 0);
        for (let i = 0; i <= 8; i++) {
          const t = i / 8 - 0.5;
          const px = cx + Math.sin(ang) * L * t, pz = cz + Math.cos(ang) * L * t;
          b.boxC(0.4, 5, 0.4, 3811870, px + Math.cos(ang) * 2, br.y - 2.6, pz - Math.sin(ang) * 2);
          b.boxC(0.4, 5, 0.4, 3811870, px - Math.cos(ang) * 2, br.y - 2.6, pz + Math.sin(ang) * 2);
        }
        for (const off of [-0.72, 0.72]) b.boxC(0.14, 0.14, L, 6974064, cx + Math.cos(ang) * off, br.y + 0.1, cz - Math.sin(ang) * off, 0, ang, 0);
      } else {
        b.boxC(br.w + 0.4, 4.2, L, 6974052, cx, br.y - 2.1, cz, 0, ang, 0);
        const wf = new THREE.Mesh(new THREE.PlaneGeometry(L, 3.6), new THREE.MeshBasicMaterial({ color: 13163752, transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: true }));
        wf.position.set(cx + Math.cos(ang) * 2.4, -1, cz - Math.sin(ang) * 2.4);
        wf.rotation.set(0, ang + Math.PI / 2, 0);
        scene2.add(wf);
        W.anim.push((dt, t) => {
          wf.material.opacity = 0.45 + Math.sin(t * 9) * 0.06;
        });
      }
    }''',
r'''    for (const br of BRIDGES) buildBridge(scene2, b, br);'''))

EDITS.append((r'''  function buildLandmarks(scene2, b) {''',
r'''  // a straight box between two 3D points (used for beams, chords, braces)
  function beam(b, x0, y0, z0, x1, y1, z1, w, h2, hex) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, hl = Math.hypot(dx, dz), L = Math.hypot(hl, dy);
    if (L < 1e-3) return;
    const g = new THREE.BoxGeometry(w, h2, L);
    g.rotateX(-Math.atan2(dy, hl));
    if (hl > 1e-6) g.rotateY(Math.atan2(dx, dz));
    b.add(g, hex, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  function flowTexture(streaks, base) {
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 128;
    const x = cv.getContext("2d");
    x.fillStyle = base;
    x.fillRect(0, 0, 64, 128);
    sreset(901);
    for (let i = 0; i < streaks; i++) {
      x.fillStyle = `rgba(255,255,255,${0.25 + srand() * 0.5})`;
      x.fillRect(srand() * 64, srand() * 128, 1 + srand() * 3, 8 + srand() * 26);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function buildBridge(scene2, b, br) {
    const [ax, az] = br.a, [bx, bz] = br.b;
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
    const P = (t, lat) => [ax + ux * L * t + nx * lat, az + uz * L * t + nz * lat];
    const BED = -3.9;
    if (br.dam) {
      // stone dam wall dug into both banks, plank walkway, spillway sheet and foam below
      const [x0, z0] = P(-0.09, 0), [x1, z1] = P(1.09, 0);
      beam(b, x0, (br.y + BED) / 2, z0, x1, (br.y + BED) / 2, z1, br.w + 0.8, br.y - BED, 7302760);
      beam(b, x0, br.y + 0.03, z0, x1, br.y + 0.03, z1, br.w - 0.6, 0.08, 6045230);
      for (let i = 0; i <= 12; i++) {
        const [px, pz] = P(i / 12, br.w / 2 - 0.25);
        b.boxC(0.14, 1, 0.14, 4012070, px, br.y + 0.5, pz);
      }
      { const [p0x, p0z] = P(0, br.w / 2 - 0.25), [p1x, p1z] = P(1, br.w / 2 - 0.25); beam(b, p0x, br.y + 1, p0z, p1x, br.y + 1, p1z, 0.12, 0.12, 4012070); }
      let t0 = 1, t1 = 0;
      for (let t = 0; t <= 1; t += 0.01) if (riverDist(...P(t, 0)) < RIVER_HW + 1.5) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
      const SL = (t1 - t0) * L, mid = (t0 + t1) / 2;
      const tex = flowTexture(70, "#9fb4b8");
      tex.repeat.set(SL / 6, 1);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SL, 3.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.82, fog: true, side: THREE.DoubleSide }));
      const sd = br.w / 2 + 0.4;
      const [sx, sz] = P(mid, sd + 1.6);
      sheet.position.set(sx, (br.y + WATER_Y) / 2 - 0.05, sz);
      sheet.rotation.order = "YXZ";
      sheet.rotation.set(-Math.atan2(3.2, br.y - WATER_Y), Math.atan2(nx, nz), 0);
      scene2.add(sheet);
      const ftex = flowTexture(160, "#c8d8da");
      ftex.repeat.set(SL / 5, 1.5);
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(SL * 1.05, 7), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, opacity: 0.6, depthWrite: false, fog: true }));
      const [fx, fz] = P(mid, sd + 6.4);
      foam.position.set(fx, WATER_Y + 0.04, fz);
      foam.rotation.order = "YXZ";
      foam.rotation.set(-Math.PI / 2, Math.atan2(nx, nz), 0);
      scene2.add(foam);
      W.anim.push((dt, t) => {
        tex.offset.y += dt * 1.6;
        ftex.offset.y += dt * 0.35;
        foam.material.opacity = 0.5 + Math.sin(t * 3.1) * 0.08;
      });
      W.damSheet = sheet;
      return;
    }
    const N = Math.max(8, Math.round(L / 4));
    const thick = br.road ? 0.75 : 0.5, deckCol = br.road ? 5920336 : 4863012;
    for (let i = 0; i < N; i++) {
      const ta = i / N - (i === 0 ? 0.8 / L : 0), tb = (i + 1) / N + (i === N - 1 ? 0.8 / L : 0) + 0.02 / L;
      const [x0, z0] = P(ta, 0), [x1, z1] = P(tb, 0);
      beam(b, x0, deckY(br, ta) - thick / 2, z0, x1, deckY(br, tb) - thick / 2, z1, br.w, thick, deckCol);
    }
    // abutments: concrete faces where the embankment meets the span
    const emb = br.road ? 9 : 4;
    for (const te of [(emb - 1.6) / L, 1 - (emb - 1.6) / L]) {
      const [px, pz] = P(te, 0), top = deckY(br, te) - thick;
      beam(b, px - ux * 1.8, (top + BED) / 2, pz - uz * 1.8, px + ux * 1.8, (top + BED) / 2, pz + uz * 1.8, br.w + 1.6, top - BED, 7828846);
    }
    // piers / bents wherever the deck is over the channel
    const piers = [];
    const nb = br.road ? Math.max(3, Math.round(L / 18)) : Math.round(L / 4.6);
    for (let i = 1; i < nb; i++) {
      const t = i / nb;
      if (t < (emb + 3) / L || t > 1 - (emb + 3) / L) continue;
      const [px, pz] = P(t, 0);
      if (terrainH(px, pz) > deckY(br, t) - thick - 0.4) continue;
      piers.push(t);
    }
    if (br.road) {
      const col = 7828846;
      for (const t of piers) {
        const top = deckY(br, t) - thick;
        for (const lat of [-(br.w / 2 - 1.6), br.w / 2 - 1.6]) {
          const [px, pz] = P(t, lat);
          b.cyl(0.85, 1, top - BED, 10, col, px, BED, pz);
        }
        const [c0x, c0z] = P(t, -(br.w / 2 + 0.3)), [c1x, c1z] = P(t, br.w / 2 + 0.3);
        beam(b, c0x, top - 0.45, c0z, c1x, top - 0.45, c1z, 1.4, 0.9, col);
      }
      // sidewalk curbs and a low parapet
      for (const sd of [-1, 1]) {
        for (let i = 0; i < N; i++) {
          const ta = i / N, tb = (i + 1) / N;
          const [x0, z0] = P(ta, sd * (br.w / 2 - 0.55)), [x1, z1] = P(tb, sd * (br.w / 2 - 0.55));
          beam(b, x0, deckY(br, ta) + 0.07, z0, x1, deckY(br, tb) + 0.07, z1, 1.1, 0.14, 7302760);
          const [r0x, r0z] = P(ta, sd * (br.w / 2 - 0.12)), [r1x, r1z] = P(tb, sd * (br.w / 2 - 0.12));
          beam(b, r0x, deckY(br, ta) + 0.55, r0z, r1x, deckY(br, tb) + 0.55, r1z, 0.24, 0.9, 6974058);
        }
      }
      // through truss: inclined end posts, verticals, diagonals, top chord, overhead struts
      const Np = Math.max(6, Math.round(L / 7.5)), TH = 5.3, tc = 3033658;
      for (const sd of [-1, 1]) {
        const lat = sd * (br.w / 2 + 0.15);
        const pt = (i, up) => { const t = i / Np, [x, z] = P(t, lat); return [x, deckY(br, t) + (up ? TH : 0.25), z]; };
        for (let i = 0; i < Np; i++) {
          const a0 = pt(i, false), a1 = pt(i + 1, false);
          beam(b, a0[0], a0[1], a0[2], a1[0], a1[1], a1[2], 0.4, 0.5, tc);
          if (i >= 1 && i < Np - 1) {
            const t0 = pt(i, true), t1 = pt(i + 1, true);
            beam(b, t0[0], t0[1], t0[2], t1[0], t1[1], t1[2], 0.45, 0.45, tc);
          }
          if (i >= 1) {
            const v0 = pt(i, false), v1 = pt(i, true);
            beam(b, v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], 0.32, 0.32, tc);
          }
          if (i >= 1 && i < Np - 1) {
            const d0 = i < Np / 2 ? pt(i, true) : pt(i + 1, true), d1 = i < Np / 2 ? pt(i + 1, false) : pt(i, false);
            beam(b, d0[0], d0[1], d0[2], d1[0], d1[1], d1[2], 0.22, 0.22, tc);
          }
        }
        const e0 = pt(0, false), e1 = pt(1, true), f0 = pt(Np, false), f1 = pt(Np - 1, true);
        beam(b, e0[0], e0[1], e0[2], e1[0], e1[1], e1[2], 0.45, 0.45, tc);
        beam(b, f0[0], f0[1], f0[2], f1[0], f1[1], f1[2], 0.45, 0.45, tc);
      }
      for (let i = 1; i < Np; i++) {
        const t = i / Np, y = deckY(br, t) + TH;
        const [x0, z0] = P(t, -(br.w / 2 + 0.15)), [x1, z1] = P(t, br.w / 2 + 0.15);
        beam(b, x0, y, z0, x1, y, z1, 0.3, 0.3, tc);
        if (i === 1 || i === Np - 1) beam(b, x0, y - 0.8, z0, x1, y - 0.8, z1, 0.2, 0.2, tc);
      }
      for (const [te, dir] of [[1 / Np, -1], [1 - 1 / Np, 1]]) {
        const t = clamp(te + dir * 0.004, 0, 1), [px, pz] = P(t, 0);
        const s = makeSign((br.name || "BRIDGE").toUpperCase(), 0.62, { color: "#e8e2c8", bg: "#2e4a3a", size: 60, font: "IM Fell English SC, Georgia", lit: true });
        s.position.set(px, deckY(br, te) + TH - 0.45, pz);
        s.rotation.y = Math.atan2(ux, uz) + (dir < 0 ? Math.PI : 0);
        signs.push(s);
      }
    } else {
      // timber trestle: bents with cross-bracing, cap beams and a plank guard rail
      const tim = 3811870;
      for (const t of piers) {
        const top = deckY(br, t) - thick;
        const [l0x, l0z] = P(t, -2.1), [r0x, r0z] = P(t, 2.1), [l1x, l1z] = P(t, -2.9), [r1x, r1z] = P(t, 2.9);
        beam(b, l1x, BED, l1z, l0x, top, l0z, 0.36, 0.36, tim);
        beam(b, r1x, BED, r1z, r0x, top, r0z, 0.36, 0.36, tim);
        beam(b, l0x, BED, l0z, l0x, top, l0z, 0.34, 0.34, tim);
        beam(b, r0x, BED, r0z, r0x, top, r0z, 0.34, 0.34, tim);
        if (top - BED > 2.5) {
          beam(b, l0x, BED + 0.6, l0z, r0x, top - 0.4, r0z, 0.16, 0.2, tim);
          beam(b, r0x, BED + 0.6, r0z, l0x, top - 0.4, l0z, 0.16, 0.2, tim);
        }
        const [c0x, c0z] = P(t, -(br.w / 2 + 0.2)), [c1x, c1z] = P(t, br.w / 2 + 0.2);
        beam(b, c0x, top - 0.18, c0z, c1x, top - 0.18, c1z, 0.4, 0.36, tim);
      }
      for (const sd of [-1, 1]) {
        for (let i = 0; i <= N; i++) {
          const t = i / N, [px, pz] = P(t, sd * (br.w / 2 - 0.15));
          b.boxC(0.16, 0.9, 0.16, tim, px, deckY(br, t) + 0.45, pz);
        }
        for (let i = 0; i < N; i++) {
          const ta = i / N, tb = (i + 1) / N;
          const [x0, z0] = P(ta, sd * (br.w / 2 - 0.15)), [x1, z1] = P(tb, sd * (br.w / 2 - 0.15));
          beam(b, x0, deckY(br, ta) + 0.88, z0, x1, deckY(br, tb) + 0.88, z1, 0.12, 0.14, tim);
        }
      }
    }
  }
  function buildLandmarks(scene2, b) {'''))

EDITS.append((r'''    const yo = { hwy: 0.09, street: 0.08, dirt: 0.07, trail: 0.06 };''', r'''    const yo = { hwy: 0.09, street: 0.08, dirt: 0.09, trail: 0.1 };
    W.roadParams = { yo, step: { hwy: 5, street: 5, dirt: 2.5, trail: 1.25 }, noRaise: { trail: true } };'''))

EDITS.append((r'''      vs.push([lx, opts.flatY !== void 0 ? yl : Math.max(yl, yc - 0.6), lz, rx, opts.flatY !== void 0 ? yr : Math.max(yr, yc - 0.6), rz]);''',
 r'''      const ycen = opts.flatY !== void 0 ? opts.flatY + yOff : groundY(p[0], p[1]) + yOff;
      vs.push([lx, opts.flatY !== void 0 || opts.noRaise ? yl : Math.max(yl, yc - 0.6), lz, rx, opts.flatY !== void 0 || opts.noRaise ? yr : Math.max(yr, yc - 0.6), rz, p[0], ycen, p[1]]);'''))

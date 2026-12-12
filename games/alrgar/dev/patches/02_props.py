# Props & small structures: nothing in roads/lots/rails/bridges, poles with colliders, no wires through
# buildings, depot platform off the tracks, boxcars on a real siding, fences/rails that follow the ground.
EDITS = [
# ---------- data: siding, lots, cipher placement, depot boxcar, mill road / lookout trail ends
(r'''  var DEPOT_BOXCAR = { x: -262, z: -160 };''',
 r'''  var DEPOT_BOXCAR = { x: -264, z: -152.1 };
  var RAIL_SIDING = [[-316, -137.36], [-308.16, -139.67], [-300.52, -143.16], [-292.89, -146.66], [-285.99, -148.42], [-243.99, -155.42]];
  var LOTS = [[-93, 52, -37, 66, 3026480], [-140, 32, -100, 41.5, 3026480], [-150, -105, -132, -100, 3026480], [-228, -60, -168, -22, 4866616], [214, 30, 282, 41, 3026480], [-225, -129.5, -185, -121, 3814964], [30, -60, 90, -12, 3947576]];'''),
(r'''    { id: "mill", where: "Old Mill wall", at: [-15, 132], text: "AMOS KNEW" },
    { id: "church", where: "St. Agnes, side wall", at: [74, -150], text: "EVERY THIRTY THREE YEARS" },
    { id: "boxcar", where: "Depot boxcar", at: [-249, -153], text: "DOC WAS HERE" },''',
 r'''    { id: "mill", where: "Old Mill wall", at: [-22, 145.3], text: "AMOS KNEW" },
    { id: "church", where: "St. Agnes, side wall", at: [72.4, -150], ry: Math.PI / 2, text: "EVERY THIRTY THREE YEARS" },
    { id: "boxcar", where: "Depot boxcar", at: [-251.67, -152.32], ry: 0.165, text: "DOC WAS HERE" },'''),
(r'''{ id: "bridge", where: "Maplewood Bridge", at: [-183.3, 50], text: "THE MAPS ARE WRONG" }''',
 r'''{ id: "bridge", where: "Maplewood Bridge", at: [-183.29, 49.94], ry: 3.02, text: "THE MAPS ARE WRONG" }'''),
(r'''      s.position.set(c.at[0], y + 1.6, c.at[1]);
      s.material.opacity = 0.75;''',
 r'''      s.position.set(c.at[0], y + 1.6, c.at[1]);
      if (c.ry) s.rotation.y = c.ry;
      s.material.opacity = 0.75;'''),
(r'''    ["Mill Road", 7, "dirt", [[30, 47], [26, 92], [8, 118], [-10, 128]]],''',
 r'''    ["Mill Road", 7, "dirt", [[30, 47], [26, 92], [8, 118], [-4, 130]]],'''),
(r'''    ["Lookout Trail", 3.5, "trail", [[412, 108], [440, 95], [425, 75], [455, 62], [440, 42], [468, 28], [478, 16]]],''',
 r'''    ["Lookout Trail", 3.5, "trail", [[412, 108], [440, 95], [425, 75], [455, 62], [440, 42], [468, 28], [472.5, 21.5]]],'''),
# rail distance includes the depot siding (keeps trees off it and flattens the ground under it)
(r'''  function railDist(x, z) {
    return polyDist(x, z, RAIL);
  }''',
 r'''  function railDist(x, z) {
    return Math.min(polyDist(x, z, RAIL), polyDist(x, z, RAIL_SIDING));
  }
  function inLot(x, z, m = 0) {
    for (const l of LOTS) if (x > Math.min(l[0], l[2]) - m && x < Math.max(l[0], l[2]) + m && z > Math.min(l[1], l[3]) - m && z < Math.max(l[1], l[3]) + m) return true;
    return false;
  }
  function onBridge(x, z, m = 0) {
    for (const br of BRIDGES) {
      const c = segClosest(x, z, br.a[0], br.a[1], br.b[0], br.b[1]);
      if (c.d < br.w / 2 + m && c.t > 0 && c.t < 1) return true;
    }
    return false;
  }
  function inAnyBox(x, z, m = 0, minH = 0) {
    for (const b of W.boxes) if (b.h >= minH && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) return true;
    return false;
  }'''),
(r'''    add(RAIL, 2.2, "rail");
  }''',
 r'''    add(RAIL, 2.2, "rail");
    add(RAIL_SIDING, 2.2, "rail");
  }'''),
# ---------- lots from the shared table
(r'''    lot(-93, 52, -37, 66);
    lot(-140, 32, -100, 41.5);
    lot(-150, -105, -132, -100);
    lot(-228, -60, -168, -22, 4866616);
    lot(214, 30, 282, 41);
    lot(-225, -129.5, -185, -121, 3814964);
    lot(30, -60, 90, -12, 3947576);''',
 r'''    for (const l of LOTS) lot(l[0], l[1], l[2], l[3], l[4]);'''),
# ---------- track drawing shared by the main line and the siding (+ a buffer stop)
(r'''    const rb = new Builder();
    const P = ribbon(rb, RAIL, 3.4, 4867132, 0.1, { skirt: 1.6 });
    for (const off of [-0.72, 0.72]) {
      const pts = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)];
        let dx = c[0] - a[0], dz = c[1] - a[1];
        const l = Math.hypot(dx, dz) || 1;
        return [p[0] - dz / l * off, p[1] + dx / l * off];
      });
      ribbon(rb, pts, 0.14, 6974064, 0.32);
    }
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      const ang = Math.atan2(bx - ax, bz - az);
      const L = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s < L; s += 2.2) {
        const x = ax + (bx - ax) * (s / L), z = az + (bz - az) * (s / L);
        const y = groundY(x, z);
        rb.boxC(2.4, 0.14, 0.3, 3811870, x, y + 0.2, z, 0, ang, 0);
      }
    }''',
 r'''    const rb = new Builder();
    for (const track of [RAIL, RAIL_SIDING]) {
      const P = ribbon(rb, track, 3.4, 4867132, 0.1, { skirt: 1.6 });
      for (const off of [-0.72, 0.72]) {
        const pts = P.map((p, i) => {
          const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)];
          let dx = c[0] - a[0], dz = c[1] - a[1];
          const l = Math.hypot(dx, dz) || 1;
          return [p[0] - dz / l * off, p[1] + dx / l * off];
        });
        ribbon(rb, pts, 0.14, 6974064, 0.32);
      }
      for (let i = 0; i < P.length - 1; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1];
        const ang = Math.atan2(bx - ax, bz - az);
        const L = Math.hypot(bx - ax, bz - az);
        for (let s = 0; s < L; s += 2.2) {
          const x = ax + (bx - ax) * (s / L), z = az + (bz - az) * (s / L);
          if (track === RAIL_SIDING && i < 2 && railDistMain(x, z) < 1.6) continue;
          const y = groundY(x, z);
          rb.boxC(2.4, 0.14, 0.3, 3811870, x, y + 0.2, z, 0, ang, 0);
        }
      }
    }
    {
      const [ex, ez] = RAIL_SIDING[RAIL_SIDING.length - 1], [px, pz] = RAIL_SIDING[RAIL_SIDING.length - 2];
      const ang = Math.atan2(ex - px, ez - pz), y = groundY(ex, ez);
      rb.boxC(2.6, 0.9, 0.5, 8007202, ex, y + 0.75, ez, 0, ang, 0);
      rb.boxC(0.3, 0.3, 2, 3811870, ex - Math.sin(ang) * 0.8 + Math.cos(ang) * 0.9, y + 0.5, ez - Math.cos(ang) * 0.8 - Math.sin(ang) * 0.9, 0.5, ang, 0);
      rb.boxC(0.3, 0.3, 2, 3811870, ex - Math.sin(ang) * 0.8 - Math.cos(ang) * 0.9, y + 0.5, ez - Math.cos(ang) * 0.8 + Math.sin(ang) * 0.9, 0.5, ang, 0);
    }'''),
(r'''  function railDist(x, z) {''',
 r'''  function railDistMain(x, z) {
    return polyDist(x, z, RAIL);
  }
  function railDist(x, z) {'''),
# ---------- depot: platform & water tower off the main line, boxcars on the siding with trucks/wheels
(r'''          b.box(w + 10, 0.35, 9, 5913124, x, y0 + h2 - 1.2, z - d / 2 - 4);
          for (let i = 0; i < 6; i++) b.box(0.3, h2 - 1.2, 0.3, 5913124, x - w / 2 - 4 + i * ((w + 8) / 5), y0, z - d / 2 - 8);
          b.box(w + 16, 0.6, 7, 6972512, x, y0 - 0.2, z - d / 2 - 3.5);
          b.box(3, 9, 3, 6965808, x + w / 2 + 6, y0, z - d / 2 - 6);
          b.box(3.6, 3, 3.6, 5913124, x + w / 2 + 6, y0 + 9, z - d / 2 - 6);''',
 r'''          b.box(w + 10, 0.35, 5, 5913124, x, y0 + h2 - 1.2, z - d / 2 - 2.4);
          for (let i = 0; i < 6; i++) b.box(0.3, h2 - 1.2, 0.3, 5913124, x - w / 2 - 4 + i * ((w + 8) / 5), y0, z - d / 2 - 4.6);
          b.box(w + 16, 0.6, 3.8, 6972512, x, y0 - 0.2, z - d / 2 - 1.9);
          b.box(3, 9, 3, 6965808, x + w / 2 + 9, y0, z - d / 2 + 2);
          b.box(3.6, 3, 3.6, 5913124, x + w / 2 + 9, y0 + 9, z - d / 2 + 2);
          addBox(x + w / 2 + 7.5, z - d / 2 + 0.5, x + w / 2 + 10.5, z - d / 2 + 3.5, 12, null);'''),
(r'''          for (let i = 0; i < 3; i++) {
            const bx = DEPOT_BOXCAR.x + 14 * (i - 1) * 0.92, bz = DEPOT_BOXCAR.z + (i - 1) * 2.2;
            const by = groundY(bx, bz);
            b.box(3, 3.4, 11, [8007202, 5917242, 2771546][i], bx, by + 0.9, bz, 1.3);
            b.box(3.2, 0.25, 11.2, 2763306, bx, by + 0.6, bz, 1.3);
            addBox(bx - 5.4, bz - 2.2, bx + 5.4, bz + 2.2, 4, null);
          }''',
 r'''          {
            const sa = RAIL_SIDING[4], sb = RAIL_SIDING[5], sl = Math.hypot(sb[0] - sa[0], sb[1] - sa[1]);
            const ux = (sb[0] - sa[0]) / sl, uz = (sb[1] - sa[1]) / sl, hdg = Math.atan2(ux, uz);
            for (let i = 0; i < 3; i++) {
              const bx = DEPOT_BOXCAR.x + ux * 12.2 * (i - 1), bz = DEPOT_BOXCAR.z + uz * 12.2 * (i - 1);
              const by = groundY(bx, bz) + 0.32;
              b.box(3, 3.3, 11, [8007202, 5917242, 2771546][i], bx, by + 1.05, bz, hdg);
              b.box(3.2, 0.2, 11.2, 2763306, bx, by + 0.85, bz, hdg);
              b.box(3.24, 0.18, 11.24, 2763306, bx, by + 4.35, bz, hdg);
              b.box(0.08, 2.6, 3.2, 3815994, bx - Math.cos(hdg) * 1.53, by + 1.3, bz + Math.sin(hdg) * 1.53, hdg);
              for (const so of [-3.9, 3.9]) {
                const tx = bx + ux * so, tz = bz + uz * so;
                b.box(2.2, 0.55, 2.6, 1710618, tx, by + 0.25, tz, hdg);
                for (const wo of [-0.85, 0.85]) for (const lo of [-0.72, 0.72]) b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 10), 2763306, tx + ux * wo + Math.cos(hdg) * lo, by + 0.42, tz + uz * wo - Math.sin(hdg) * lo, Math.PI / 2, 0, 0);
              }
              const cx0 = bx - ux * 5.6 - Math.abs(uz) * 1.7, cx1 = bx + ux * 5.6 + Math.abs(uz) * 1.7;
              addBox(Math.min(cx0, cx1), bz - 2.3, Math.max(cx0, cx1), bz + 2.3, 4.6, null);
            }
          }'''),
# ---------- mill annex no longer straddles the road end
(r'''          b.box(8, 4, 6, 6957598, x + w / 2 + 3, y0, z - 5.5);
          addBox(x + w / 2 - 1, z - 8.5, x + w / 2 + 7, z - 2.5, 5, null);''',
 r'''          b.box(6, 4, 6, 6957598, x + w / 2 + 2, y0, z - 5.5);
          addBox(x + w / 2, z - 8.5, x + w / 2 + 5, z - 2.5, 5, null);'''),
# ---------- Dusty's fence rails follow the posts (no floating/buried rails)
(r'''            b.box(fx1 - fx0, 0.08, 0.08, 9079434, (fx0 + fx1) / 2, y0 + 2.3, fz1);
            b.box(0.08, 0.08, fz1 - fz0 - 6, 9079434, fx0, y0 + 2.3, (fz0 + fz1 + 6) / 2);
            b.box(0.08, 0.08, fz1 - fz0 - 6, 9079434, fx1, y0 + 2.3, (fz0 + fz1 + 6) / 2);''',
 r'''            for (let fx = fx0; fx < fx1; fx += 4) beam(b, fx, groundY(fx, fz1) + 2.3, fz1, fx + 4, groundY(fx + 4, fz1) + 2.3, fz1, 0.08, 0.08, 9079434);
            for (const fxx of [fx0, fx1]) for (let fz = fz0 + 6; fz < fz1 - 1; fz += 4) beam(b, fxx, groundY(fxx, fz) + 2.3, fz, fxx, groundY(fxx, Math.min(fz + 4, fz1)) + 2.3, Math.min(fz + 4, fz1), 0.08, 0.08, 9079434);'''),
# ---------- cemetery rails follow the ground
(r'''      b.box(x1 - x0, 0.1, 0.1, 1710618, (x0 + x1) / 2, 1.4, z0);
      b.box(x1 - x0 - 8, 0.1, 0.1, 1710618, (x0 + x1) / 2 + 4, 1.4, z1);''',
 r'''      for (let x = x0; x < x1; x += 2.5) {
        beam(b, x, groundY(x, z0) + 1.4, z0, Math.min(x1, x + 2.5), groundY(Math.min(x1, x + 2.5), z0) + 1.4, z0, 0.1, 0.1, 1710618);
        if (x >= x0 + 8) beam(b, x, groundY(x, z1) + 1.4, z1, Math.min(x1, x + 2.5), groundY(Math.min(x1, x + 2.5), z1) + 1.4, z1, 0.1, 0.1, 1710618);
      }
      for (const xx of [x0, x1]) for (let z = z0; z < z1; z += 2.5) beam(b, xx, groundY(xx, z) + 1.4, z, xx, groundY(xx, Math.min(z1, z + 2.5)) + 1.4, Math.min(z1, z + 2.5), 0.1, 0.1, 1710618);'''),
# ---------- lookout tower: each leg reaches its own ground
(r'''      for (const [ox, oz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) b.boxC(0.4, 9, 0.4, 4864554, x + ox, y + 4.5, z + oz);''',
 r'''      for (const [ox, oz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) {
        const gy = groundY(x + ox, z + oz) - 0.4;
        beam(b, x + ox, gy, z + oz, x + ox, y + 9.1, z + oz, 0.4, 0.4, 4864554);
        beam(b, x + ox, gy + 1.2, z + oz, x - ox * 0.2, y + 8.6, z + oz * 0.2, 0.14, 0.14, 4864554);
      }'''),
# ---------- Hollow boulders: seated on the lowest ground under them
(r'''        const sz = srange(2.5, 5);
        b.add(new THREE.DodecahedronGeometry(sz, 0), 3815476, rx, groundY(rx, rz) + sz * 0.4, rz, srand(), srand(), srand(), 1, srange(1.2, 2.2), 1);''',
 r'''        const sz = srange(2.5, 5);
        let gmin = groundY(rx, rz);
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) gmin = Math.min(gmin, groundY(rx + ox * sz * 0.8, rz + oz * sz * 0.8));
        b.add(new THREE.DodecahedronGeometry(sz, 0), 3815476, rx, gmin + sz * 0.35, rz, srand(), srand(), srand(), 1, srange(1.2, 2.2), 1);'''),
# ---------- schools: props sit on the ground
(r'''            b.box(0.25, 3, 0.25, 11546672, 355, 0, -88);
            b.box(0.25, 3, 0.25, 11546672, 363, 0, -88);
            b.box(8.3, 0.25, 0.25, 11546672, 359, 3, -88);
            b.box(0.06, 1.6, 0.06, 8947848, 357.5, 1.4, -88);
            b.box(0.06, 1.6, 0.06, 8947848, 360.5, 1.4, -88);
            b.box(3, 0.2, 1.2, 2779824, 368, 1.6, -96, 0, 0, 0);
            b.box(1.2, 2.6, 1.4, 2779824, 366, 0, -96);''',
 r'''            {
              const gy = groundY(359, -88);
              b.box(0.25, 3, 0.25, 11546672, 355, gy, -88);
              b.box(0.25, 3, 0.25, 11546672, 363, gy, -88);
              b.box(8.3, 0.25, 0.25, 11546672, 359, gy + 3, -88);
              for (const sx of [357.5, 360.5]) {
                b.box(0.04, 2.3, 0.04, 8947848, sx - 0.3, gy + 0.75, -88);
                b.box(0.04, 2.3, 0.04, 8947848, sx + 0.3, gy + 0.75, -88);
                b.box(0.7, 0.06, 0.3, 2763306, sx, gy + 0.7, -88);
              }
              const sy = groundY(367, -96);
              b.box(1.2, 2.6, 1.4, 2779824, 365.6, sy, -96);
              beam(b, 366.2, sy + 2.5, -96, 371.4, sy + 0.25, -96, 1.1, 0.12, 13146666);
              const kx = 348, kz = -96, ky = groundY(kx, kz);
              b.box(5, 0.3, 5, 6045230, kx, ky, kz);
              b.box(4.4, 0.06, 4.4, 14207120, kx, ky + 0.3, kz);
              const sand = makeSign("GET OUT", 0.9, { color: "#5a4a30", size: 60, font: "Brush Script MT, cursive" });
              sand.rotation.x = -Math.PI / 2;
              sand.position.set(kx, ky + 0.38, kz);
              signs.push(sand);
              addBox(kx - 2.5, kz - 2.5, kx + 2.5, kz + 2.5, 0.5, null);
            }'''),
(r'''            b.box(24, 0.4, 6, 8026746, 300, 0, -22);
            for (let i = 0; i < 5; i++) b.box(24, 0.35, 1.1, 10132122, 300, 0.4 + i * 0.6, -24.5 + i * 1.1);
            b.box(0.3, 6, 0.3, 15263976, 300, 0, 34);
            b.box(6, 0.3, 0.3, 15263976, 300, 3, 34);
            b.box(0.3, 4, 0.3, 15263976, 297, 3, 34);
            b.box(0.3, 4, 0.3, 15263976, 303, 3, 34);
            addBox(288, -26, 312, -19, 3.5, null);''',
 r'''            buildFootballField(scene2, b);'''),
]

# ---------- vegetation placement rules
EDITS += [
(r'''      if (inB) {
        if (riverDist(x, z) < RIVER_HW + 3) continue;
        if (roadDist(x, z, allRoads) < 3.5) continue;
        if (marshDist(x, z) < 4) continue;''',
 r'''      if (riverDist(x, z) < RIVER_HW + 3) continue;
      if (roadDist(x, z, allRoads) < 3.5) continue;
      if (railDist(x, z) < 4) continue;
      if (inB) {
        if (inLot(x, z, 2)) continue;
        if (marshDist(x, z) < 4) continue;'''),
(r'''      if (roadDist(x, z, allRoads) < 5 || occupied(x, z, 4) || riverDist(x, z) < RIVER_HW + 4) continue;
      const s = 0.55 + srand() * 0.5;''',
 r'''      if (roadDist(x, z, allRoads) < 5 || occupied(x, z, 4) || riverDist(x, z) < RIVER_HW + 4 || railDist(x, z) < 4 || inLot(x, z, 2)) continue;
      const s = 0.55 + srand() * 0.5;'''),
(r'''      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (Math.hypot(x - SHRINE.x, z - SHRINE.z) < 9) continue;
      dead.push(x, z);
    }
    for (let i = 0; i < 26; i++) {
      const a = srand() * 6.28, rr = 12 + srand() * 20;
      dead.push(HOLLOW.x + Math.cos(a) * rr, HOLLOW.z + Math.sin(a) * rr);
    }
    for (let i = 0; i < 6; i++) dead.push(srange(90, 130), srange(-172, -144));''',
 r'''      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (Math.hypot(x - SHRINE.x, z - SHRINE.z) < 9) continue;
      if (roadDist(x, z, allRoads) < 3 || occupied(x, z, 1.5)) continue;
      dead.push(x, z);
    }
    for (let i = 0; i < 40; i++) {
      const a = srand() * 6.28, rr = 9 + srand() * 14;
      const x = HOLLOW.x + Math.cos(a) * rr, z = HOLLOW.z + Math.sin(a) * rr;
      if (roadDist(x, z, allRoads) < 3 || occupied(x, z, 1.5) || Math.abs(x - HOLLOW.x) < 4 && z > HOLLOW.z) continue;
      dead.push(x, z);
    }
    for (let i = 0; i < 6; i++) {
      const x = srange(90, 130), z = srange(-172, -144);
      if (!occupied(x, z, 1.5)) dead.push(x, z);
    }'''),
(r'''      if (roadDist(x, z, allRoads) < 3 || riverDist(x, z) < RIVER_HW + 1 || occupied(x, z, inTown2 ? 1.2 : 2) || marshDist(x, z) < 0) continue;
      bushes.push(x, z);''',
 r'''      if (roadDist(x, z, allRoads) < 3 || riverDist(x, z) < RIVER_HW + 3 || occupied(x, z, inTown2 ? 1.2 : 2) || marshDist(x, z) < 0 || railDist(x, z) < 3.2 || inLot(x, z, 1.2)) continue;
      bushes.push(x, z);'''),
(r'''      const a = srand() * 6.28, rr = srand() * (r + 4);
      reeds.push(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr);
    }''',
 r'''      const a = srand() * 6.28, rr = srand() * (r + 4);
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (roadDist(x, z, allRoads) < 2 || Math.hypot(x - SHRINE.x, z - SHRINE.z) < 8 || terrainH(x, z) > 0.4) continue;
      reeds.push(x, z);
    }'''),
(r'''      reeds.push(ax + dx * f + -dz / l * (RIVER_HW - 1 + srand() * 3) * side, az + dz * f + dx / l * (RIVER_HW - 1 + srand() * 3) * side);
    }''',
 r'''      const off = RIVER_HW + 1.2 + srand() * 2.6;
      const x = ax + dx * f + -dz / l * off * side, z = az + dz * f + dx / l * off * side;
      const ty = terrainH(x, z);
      if (ty < WATER_Y - 0.9 || ty > 0.3 || roadDist(x, z, allRoads) < 2 || onBridge(x, z, 3) || railDist(x, z) < 3) continue;
      reeds.push(x, z);
    }'''),
(r'''      if (flatDist(x, z) < 15 || roadDist(x, z, allRoads) < 4 || riverDist(x, z) < RIVER_HW + 2 || occupied(x, z, 3)) continue;
      rocks.push(x, z);''',
 r'''      if (flatDist(x, z) < 15 || roadDist(x, z, allRoads) < 4 || riverDist(x, z) < RIVER_HW + 4 || occupied(x, z, 3) || railDist(x, z) < 4 || inLot(x, z, 2)) continue;
      rocks.push(x, z);'''),
]

# ---------- street lamps, power poles, wires, fences
EDITS += [
(r'''          if (kind === "hwy" && Math.abs(lx) > 300) continue;
          if (W.boxes.some((b) => lx > b.x0 - 1 && lx < b.x1 + 1 && lz > b.z0 - 1 && lz < b.z1 + 1)) continue;
          if (riverDist(lx, lz) < RIVER_HW + 1) continue;''',
 r'''          if (kind === "hwy" && Math.abs(lx) > 300) continue;
          if (W.boxes.some((b) => lx > b.x0 - 1 && lx < b.x1 + 1 && lz > b.z0 - 1 && lz < b.z1 + 1)) continue;
          if (riverDist(lx, lz) < RIVER_HW + 4 || roadDist(lx, lz, ROADS) < 0.8 || inLot(lx, lz, 0.6) || onBridge(lx, lz, 1.5) || railDist(lx, lz) < 3) continue;'''),
(r'''    const poles = [], wire = [];
    const polePath = (pts, off) => {
      let prev = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        for (let s = 0; s < L; s += 30) {
          const t = s / L, nx = -(bz - az) / L, nz = (bx - ax) / L;
          const x = ax + (bx - ax) * t + nx * off, z = az + (bz - az) * t + nz * off;
          if (riverDist(x, z) < RIVER_HW + 2 || W.boxes.some((b) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) {
            prev = null;
            continue;
          }
          const y = groundY(x, z);
          const ang = Math.atan2(bx - ax, bz - az);
          poles.push([x, y, z, ang]);
          const tip = [x, y + 7.9, z];
          if (prev) for (const o of [-0.8, 0.8]) {''',
 r'''    const poles = [], wire = [];
    const poleOk = (x, z) => roadDist(x, z, ROADS) > 1.3 && railDist(x, z) > 3.2 && !inLot(x, z, 1) && !onBridge(x, z, 2.5) && riverDist(x, z) > RIVER_HW + 4 && terrainH(x, z) > WATER_Y + 0.4 && !inAnyBox(x, z, 1.2) && !poles.some((p) => Math.abs(p[0] - x) < 6 && Math.abs(p[2] - z) < 6);
    const wireOk = (a, b2) => {
      for (let k = 1; k < 12; k++) {
        const t = k / 12, x = lerp(a[0], b2[0], t), z = lerp(a[2], b2[2], t), y = lerp(a[1], b2[1], t);
        const ys = y - Math.sin(Math.PI * t) * 0.6, gy = groundY(x, z);
        for (const bx of W.boxes) if (!bx.thin && x > bx.x0 - 1.2 && x < bx.x1 + 1.2 && z > bx.z0 - 1.2 && z < bx.z1 + 1.2 && bx.h > ys - gy - 0.8) return false;
        if (ys - gy < 4.2) return false;
      }
      return true;
    };
    const polePath = (pts, off) => {
      let prev = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        for (let s = 0; s < L; s += 30) {
          const nx = -(bz - az) / L, nz = (bx - ax) / L;
          let x = 0, z = 0, ok = false;
          for (const sh of [0, 4, -4, 8, -8, 12, -12]) {
            const t = clamp((s + sh) / L, 0, 1);
            x = ax + (bx - ax) * t + nx * off;
            z = az + (bz - az) * t + nz * off;
            if (poleOk(x, z)) {
              ok = true;
              break;
            }
          }
          if (!ok) {
            prev = null;
            continue;
          }
          const y = groundY(x, z);
          const ang = Math.atan2(bx - ax, bz - az);
          poles.push([x, y, z, ang]);
          W.boxes.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2, h: 8, ref: null, thin: true });
          const tip = [x, y + 7.9, z];
          if (prev && !wireOk(prev, tip)) prev = null;
          if (prev) for (const o of [-0.8, 0.8]) {'''),
(r'''      for (let k = -2; k <= 2; k++) {
        if (k === -1 || k === 0) continue;
        fences.push(h2.x + k * 2.1, fz);
      }''',
 r'''      for (let k = -2; k <= 2; k++) {
        if (k === -1 || k === 0) continue;
        const fx = h2.x + k * 2.1;
        if (roadDist(fx, fz, ROADS) < 0.8 || inLot(fx, fz, 0.5) || inAnyBox(fx, fz, 0.3) || railDist(fx, fz) < 3) continue;
        fences.push(fx, fz);
      }'''),
]

# ---------- football field for Alrgar High (two goalposts, real bleachers, scoreboard)
EDITS.append((r'''  function buildLandmarks(scene2, b) {''',
r'''  function fieldTexture() {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 256;
    const x = cv.getContext("2d");
    for (let i = 0; i < 12; i++) {
      x.fillStyle = i % 2 ? "#3f6a2c" : "#467532";
      x.fillRect(0, i * (256 / 12), 128, 256 / 12 + 1);
    }
    x.fillStyle = "#6a2418";
    x.fillRect(0, 0, 128, 256 / 12);
    x.fillRect(0, 256 - 256 / 12, 128, 256 / 12);
    x.strokeStyle = "rgba(240,240,230,0.9)";
    x.lineWidth = 2;
    for (let i = 1; i < 12; i++) {
      x.beginPath();
      x.moveTo(4, i * (256 / 12));
      x.lineTo(124, i * (256 / 12));
      x.stroke();
    }
    x.strokeRect(3, 3, 122, 250);
    x.fillStyle = "rgba(240,230,200,0.85)";
    x.font = "bold 14px Georgia";
    x.textAlign = "center";
    x.save();
    x.translate(64, 128);
    x.rotate(-Math.PI / 2);
    x.fillText("BEAVERS", 0, 5);
    x.restore();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function buildFootballField(scene2, b) {
    const cx = 303, cz = 0, fw = 26, fl = 60, y = groundY(cx, cz);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(fw, fl).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: fieldTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    field.position.set(cx, y + 0.06, cz);
    scene2.add(field);
    W.cullables.push(field);
    for (const ez of [cz - fl / 2 - 1, cz + fl / 2 + 1]) {
      const gy = groundY(cx, ez);
      b.box(0.3, 3, 0.3, 15253568, cx, gy, ez);
      b.box(5.6, 0.25, 0.25, 15253568, cx, gy + 3, ez);
      b.box(0.2, 4.5, 0.2, 15253568, cx - 2.8, gy + 3, ez);
      b.box(0.2, 4.5, 0.2, 15253568, cx + 2.8, gy + 3, ez);
      addBox(cx - 0.3, ez - 0.3, cx + 0.3, ez + 0.3, 3, null);
    }
    const bx = cx + fw / 2 + 5, by = groundY(bx, cz);
    for (let i = 0; i < 6; i++) {
      const rx = bx - 3 + i * 1.1;
      b.box(1.1, 0.45 + i * 0.55, 30, 8026746, rx, by, cz);
      b.box(1.12, 0.1, 30.1, 10132122, rx, by + 0.45 + i * 0.55, cz);
    }
    b.box(0.2, 1.3, 30, 8026746, bx - 3 + 5 * 1.1 + 0.65, by + 0.45 + 5 * 0.55, cz);
    for (const ez of [-15, 15]) beam(b, bx - 3.6, by + 0.9, cz + ez, bx + 2.7, by + 0.45 + 5 * 0.55 + 1.2, cz + ez, 0.12, 0.12, 8026746);
    addBox(bx - 3.6, cz - 15, bx + 3.2, cz + 15, 3.5, null);
    W.bleachers = { x: bx - 4.5, z: cz };
    const sx = cx, sz = cz - fl / 2 - 9, sy = groundY(sx, sz);
    b.box(0.5, 6, 0.5, 3815994, sx - 3, sy, sz);
    b.box(0.5, 6, 0.5, 3815994, sx + 3, sy, sz);
    b.box(8, 3.2, 0.5, 1710618, sx, sy + 5, sz);
    addBox(sx - 4, sz - 0.5, sx + 4, sz + 0.5, 8, null);
    const sb = makeSign("BEAVERS  0   GUESTS 33", 0.7, { color: "#ffb030", glow: "#ff7a10", size: 56, font: "Courier New, monospace", weight: "bold" });
    sb.position.set(sx, sy + 6.2, sz + 0.27);
    signs.push(sb);
    const st = makeSign("HOME OF THE FIGHTIN' BEAVERS", 0.42, { color: "#f0e6cc", size: 48, font: "Georgia", weight: "bold" });
    st.position.set(sx, sy + 7.3, sz + 0.27);
    signs.push(st);
  }
  function buildLandmarks(scene2, b) {'''))

EDITS.append((r'''client: "coach", loc: [290, 8], ent: "poltergeist"''', r'''client: "coach", loc: [315, 8], ent: "poltergeist"'''))

EDITS.append((r'''    polePath(ROADS[1][3], 9);''', r'''    polePath(ROADS[1][3], 7.4);'''))

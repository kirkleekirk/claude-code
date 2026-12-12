# Visual fixes found in the camera survey: road corners tilted by the neighbouring segment's height
# (asphalt z-fighting with grass), roads losing depth ties against terrain, an upside-down water tower,
# a frozen block of rain hanging over downtown on the title screen, a glowing white dam spillway.
EDITS = [
# ---------- corridor height: a segment's clamped end only counts where no neighbour continues the road
(r'''        CORR.push({ rid, si: i, ax, az,''',
 r'''        CORR.push({ rid, si: i, last: i === pts.length - 2, ax, az,'''),
(r'''      let t = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t);
      const w = 1 - smooth(s.hw + s.inner, s.hw + s.outer, d);''',
 r'''      const tr = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2;
      const t = tr < 0 ? 0 : tr > 1 ? 1 : tr;
      const d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t);
      const w = 1 - smooth(s.hw + s.inner, s.hw + s.outer, d);
      const beh = tr < 0 && s.si > 0 ? -tr : tr > 1 && !s.last ? tr - 1 : 0;'''),
(r'''      _cw[n++] = s;
      s._w = w;
      s._h = hc;''',
 r'''      _cw[n++] = s;
      s._w = beh > 0 ? w * (1 - smooth(0, 3, beh * Math.sqrt(s.l2))) : w;
      s._h = hc;'''),
(r'''      ws += s._w;
      hs += s._w * s._h;
    }
    return { f, h: hs / ws, lev };''',
 r'''      ws += s._w;
      hs += s._w * s._h;
    }
    return { f, h: ws > 1e-6 ? hs / ws : best._h, lev };'''),
# ---------- roads & rail beds win depth ties against the terrain they lie on
(r'''    const m = b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));''',
 r'''    const m = b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));'''),
(r'''    const rm = rb.mesh();''',
 r'''    const rm = rb.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));'''),
# ---------- water tower: legs splay outward to the ground (they converged upside-down), braces,
# riser pipe, catwalk + ladder; colliders on the legs only so you can walk/drive underneath
(r'''      const x = 240, z = -98, y = groundY(x, z);
      for (const [ox, oz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) b.boxC(0.5, 22, 0.5, 6974058, x + ox * 0.8, y + 11, z + oz * 0.8, oz * 0.04, 0, -ox * 0.04);
      b.cyl(6, 6, 7, 14, 9083546, x, y + 21, z);''',
 r'''      const x = 240, z = -98, y = groundY(x, z);
      const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
        const bx = x + sx * 5.4, bz = z + sz * 5.4;
        return { bx, bz, by: groundY(bx, bz) - 0.3, tx: x + sx * 3.9, tz: z + sz * 3.9, ty: y + 21.3 };
      });
      const legAt = (L, f) => [L.bx + (L.tx - L.bx) * f, L.by + (L.ty - L.by) * f, L.bz + (L.tz - L.bz) * f];
      for (const L of legs) {
        beam(b, L.bx, L.by, L.bz, L.tx, L.ty, L.tz, 0.55, 0.55, 6974058);
        b.boxC(1.2, 0.5, 1.2, 8421504, L.bx, L.by + 0.45, L.bz);
        addBox(L.bx - 0.6, L.bz - 0.6, L.bx + 0.6, L.bz + 0.6, 22, null);
      }
      for (let i = 0; i < 4; i++) {
        const A = legs[i], B = legs[(i + 1) % 4];
        for (const f of [0.33, 0.66]) {
          const p = legAt(A, f), q = legAt(B, f);
          beam(b, p[0], p[1], p[2], q[0], q[1], q[2], 0.2, 0.2, 6974058);
        }
        for (const [f0, f1] of [[0.04, 0.33], [0.33, 0.66]]) {
          const p0 = legAt(A, f0), q1 = legAt(B, f1), q0 = legAt(B, f0), p1 = legAt(A, f1);
          beam(b, p0[0], p0[1], p0[2], q1[0], q1[1], q1[2], 0.08, 0.08, 5921370);
          beam(b, q0[0], q0[1], q0[2], p1[0], p1[1], p1[2], 0.08, 0.08, 5921370);
        }
      }
      b.cyl(0.7, 0.7, 21.5, 10, 7105644, x, y - 0.3, z);
      addBox(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 21, null);
      b.cyl(6.9, 6.9, 0.16, 20, 4210752, x, y + 20.9, z);
      for (let i = 0; i < 20; i++) {
        const a = i / 20 * Math.PI * 2;
        b.boxC(0.08, 1.1, 0.08, 3355443, x + Math.cos(a) * 6.75, y + 21.7, z + Math.sin(a) * 6.75);
      }
      b.add(new THREE.TorusGeometry(6.75, 0.06, 4, 32), 3355443, x, y + 22.2, z, Math.PI / 2);
      {
        const L = legs[3], lx = L.bx + 0.75, lz = L.bz + 0.2;
        for (const off of [-0.25, 0.25]) beam(b, lx + off, L.by + 0.2, lz, x - 3.2 + off, y + 21.1, z + 5.2, 0.06, 0.06, 3355443);
        for (let k = 1; k < 34; k++) {
          const f = k / 34;
          const px = lx + (x - 3.2 - lx) * f, py = L.by + 0.2 + (y + 21.1 - L.by - 0.2) * f, pz = lz + (z + 5.2 - lz) * f;
          b.boxC(0.56, 0.05, 0.05, 3355443, px, py, pz);
        }
      }
      b.cyl(6, 6, 7, 14, 9083546, x, y + 21, z);'''),
(r'''      addBox(x - 4, z - 4, x + 4, z + 4, 30, null);
    }
    {
      const x0 = 85, x1 = 135, z0 = -176, z1 = -140;''',
 r'''    }
    {
      const x0 = 85, x1 = 135, z0 = -176, z1 = -140;'''),
# ---------- rain: hidden until the play loop drives it (it hung as a frozen block over downtown on the
# title screen), and drops wrap around the camera so driving fast never outruns the storm
(r'''    rain.frustumCulled = false;
    scene.add(rain);''',
 r'''    rain.frustumCulled = false;
    rain.visible = false;
    scene.add(rain);'''),
(r'''    const c = camera.position, a = rainPos;
    for (let i = 0; i < a.length; i += 6) {
      a[i + 1] -= 28 * dt;
      a[i + 4] -= 28 * dt;''',
 r'''    const c = camera.position, a = rainPos;
    for (let i = 0; i < a.length; i += 6) {
      a[i + 1] -= 28 * dt;
      a[i + 4] -= 28 * dt;
      if (a[i] < c.x - 40 || a[i] > c.x + 40) { const s = a[i] < c.x ? 80 : -80; a[i] += s; a[i + 3] += s; }
      if (a[i + 2] < c.z - 40 || a[i + 2] > c.z + 40) { const s = a[i + 2] < c.z ? 80 : -80; a[i + 2] += s; a[i + 5] += s; }'''),
(r'''      camera.lookAt(0, 4, -30);
      G.playerPos = G.playerPos || { x: 0, z: 0 };''',
 r'''      camera.lookAt(0, 4, -30);
      if (rain) rain.visible = false;
      G.playerPos = G.playerPos || { x: 0, z: 0 };'''),
# ---------- dam spillway: lit like the rest of the river instead of glowing white at night
(r'''      const tex = flowTexture(70, "#9fb4b8");
      tex.repeat.set(SL / 6, 1);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SL, 3.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.82, fog: true, side: THREE.DoubleSide }));''',
 r'''      const tex = flowTexture(55, "#5f7a80");
      tex.repeat.set(SL / 6, 1);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SL, 3.6), new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));'''),
(r'''      const ftex = flowTexture(160, "#c8d8da");
      ftex.repeat.set(SL / 5, 1.5);
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(SL * 1.05, 7), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, opacity: 0.6, depthWrite: false, fog: true }));''',
 r'''      const ftex = flowTexture(120, "#8aa2a6");
      ftex.repeat.set(SL / 5, 1.5);
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(SL * 1.05, 7), new THREE.MeshLambertMaterial({ map: ftex, transparent: true, opacity: 0.55, depthWrite: false }));'''),
(r'''        foam.material.opacity = 0.5 + Math.sin(t * 3.1) * 0.08;''',
 r'''        foam.material.opacity = 0.45 + Math.sin(t * 3.1) * 0.08;'''),
]
# ---------- trails: lift the strip wherever a terrain crease between its vertices would poke through
EDITS.append((r'''    const sc = new THREE.Color(opts.skirtHex !== void 0 ? opts.skirtHex : hex).multiplyScalar(opts.skirtHex !== void 0 ? 1 : 0.72);''',
 r'''    if (opts.noRaise && opts.flatY === void 0) {
      const lift = (X, ox, Y, oy) => {
        let ex = 0;
        for (let k = 1; k < 6; k++) {
          const f = k / 6, x = X[ox] + (Y[oy] - X[ox]) * f, z = X[ox + 2] + (Y[oy + 2] - X[ox + 2]) * f;
          ex = Math.max(ex, groundY(x, z) + yOff * 0.6 - (X[ox + 1] + (Y[oy + 1] - X[ox + 1]) * f));
        }
        if (ex > 0) {
          X[ox + 1] += ex;
          Y[oy + 1] += ex;
        }
      };
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < vs.length; i++) {
          const A = vs[i];
          lift(A, 0, A, 6);
          lift(A, 6, A, 3);
          if (i === vs.length - 1) continue;
          const B = vs[i + 1];
          lift(A, 0, B, 0);
          lift(A, 6, B, 6);
          lift(A, 3, B, 3);
          lift(A, 6, B, 0);
          lift(A, 3, B, 6);
        }
      }
    }
    const sc = new THREE.Color(opts.skirtHex !== void 0 ? opts.skirtHex : hex).multiplyScalar(opts.skirtHex !== void 0 ? 1 : 0.72);'''))
# expose the final strip vertices so the world test measures the real geometry
EDITS.append((r'''    g.computeVertexNormals();
    b.parts.push(g);
    return P;
  }''', r'''    g.computeVertexNormals();
    b.parts.push(g);
    P.vs = vs;
    return P;
  }'''))
EDITS.append((r'''      const P2 = ribbon(b, pts, w, colors[kind], yo[kind], { skirt: 1.6, skirtHex: kind === "trail" ? 4012070 : 5262928, step: kind === "trail" ? 1.25 : kind === "dirt" ? 2.5 : 5, noRaise: kind === "trail" });''',
 r'''      const P2 = ribbon(b, pts, w, colors[kind], yo[kind], { skirt: 1.6, skirtHex: kind === "trail" ? 4012070 : 5262928, step: kind === "trail" ? 1.25 : kind === "dirt" ? 2.5 : 5, noRaise: kind === "trail" });
      (W.roadVs || (W.roadVs = {}))[ROADS.find((r) => r[3] === pts)[0]] = P2.vs;'''))
# ---------- pads: a building's own level pad is never overridden by a neighbour's blend (the elementary
# school's east end was buried 3.6 m deep by the playground pad on the knoll); the playground is now a
# schoolyard cut level with the school into the knoll, with a gentler bank
EDITS.append((r'''{ x0: 471, x1: 485, z0: 7, z1: 21 }, { x0: 343, x1: 373, z0: -100, z1: -82 });
    for (const p of PADS) {
      let h = 1e9;''', r'''{ x0: 471, x1: 485, z0: 7, z1: 21 }, { x0: 345, x1: 376, z0: -104, z1: -80, link: "school_el", blend: 14 });
    for (const p of PADS) {
      if (p.link) continue;
      let h = 1e9;'''))
EDITS.append((r'''      p.h = Math.max(h, natH((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2) - 1.5);
    }
  }''', r'''      p.h = Math.max(h, natH((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2) - 1.5);
    }
    for (const p of PADS) {
      if (!p.link) continue;
      const i = BUILDINGS.findIndex((d) => d.key === p.link);
      p.h = i >= 0 ? PADS[i].h : natH((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2);
    }
  }
  function padBlend(x, z, h2) {
    let ws = 0, hs = 0, wm = 0;
    for (const p of PADS) {
      const bl = p.blend || 8;
      if (x < p.x0 - bl || x > p.x1 + bl || z < p.z0 - bl || z > p.z1 + bl) continue;
      const d = rectDist(x, z, p.x0, p.z0, p.x1, p.z1);
      if (d <= 0) return p.h;
      const w = 1 - smooth(0, bl, d);
      if (w <= 0) continue;
      ws += w;
      hs += w * p.h;
      if (w > wm) wm = w;
    }
    return ws > 0 ? lerp(h2, hs / ws, wm) : h2;
  }'''))
EDITS.append((r'''    for (const p of PADS) {
      if (x < p.x0 - 8 || x > p.x1 + 8 || z < p.z0 - 8 || z > p.z1 + 8) continue;
      h2 = lerp(h2, p.h, 1 - smooth(0, 8, rectDist(x, z, p.x0, p.z0, p.x1, p.z1)));
    }''', r'''    h2 = padBlend(x, z, h2);'''))
EDITS.append((r'''              const kx = 348, kz = -96, ky = groundY(kx, kz);''', r'''              const kx = 351.5, kz = -97, ky = groundY(kx, kz);'''))

/* Rampart Rumble — humanoid puppet rig.
   Pose = Float32Array of named channels (Animation Bible §2.2). The solver turns a pose
   into world matrices for every bone and three-point rubber-hose limbs.
   Arm angles (degrees): 0 = hanging down, 90 = pointing forward, 180 = up, 270 = back.
   Elbow/wrist angles are relative and positive = flex forward/up. */
'use strict';

RR.Rig = (function () {
  const Mx = RR.Mat, D2R = Math.PI / 180;
  const CH = ['x', 'y', 'r', 'sx', 'sy', 'hx', 'hy', 'hr', 'tr', 'tsx', 'tsy',
    'nr', 'hdx', 'hdy', 'hsx', 'hsy', 'fa1', 'fa2', 'fa3', 'ba1', 'ba2', 'ba3',
    'flx', 'fly', 'flr', 'blx', 'bly', 'blr', 'wr', 'wsx', 'shz', 'eye', 'lid', 'mo', 'px', 'py',
    'xa', 'xb', 'xc', 'xd', 'wz'];
  const I = {}; CH.forEach((n, i) => (I[n] = i));
  const N = CH.length;
  const DEF = new Float32Array(N);
  ['sx', 'sy', 'tsx', 'tsy', 'hsx', 'hsy', 'wsx'].forEach(n => (DEF[I[n]] = 1));
  // channels that snap instead of interpolating
  const STEPPED = new Uint8Array(N);
  ['shz', 'eye', 'mo', 'wz'].forEach(n => (STEPPED[I[n]] = 1));
  // channel groups used by animation "drag" (overlap / follow-through)
  const GROUP = {
    head: ['nr', 'hdx', 'hdy', 'hsx', 'hsy'].map(n => I[n]),
    backArm: ['ba1', 'ba2', 'ba3'].map(n => I[n]),
    wrist: ['fa3'].map(n => I[n]),
  };

  const newPose = () => Float32Array.from(DEF);

  /** Skeleton dimensions. All characters are humanoid variations of these numbers. */
  const BASE_DIMS = {
    hipX: 0, hipY: -70,
    legFX: 7, legFY: 2, legBX: -7, legBY: 0,
    thigh: 28, shin: 28, ankleH: 16,
    footFX: 13, footBX: -12, footBY: -3,
    neckX: 3, neckY: -54,
    shFX: 9, shFY: -40, shBX: -8, shBY: -43,
    upper: 24, fore: 22, armW: 16, legW: 18,
    handR: 12.5, handOff: 7,
    headCX: 5, headCY: -52, headRX: 49, headRY: 54,
    torsoW: 1, torsoH: 1, headW: 1,
    poseK: 1, // scales a clip's body offsets (root, hip, feet, head) so one clip fits every body size
    headS: 1, // uniform head scale (big-helmet characters)
    nrK: 1,   // scales keyed head rotation: a huge helmet only nods a little
  };
  function makeDims(over) { return Object.assign({}, BASE_DIMS, over || {}); }

  function create(dims) {
    const M = {};
    ['base', 'root', 'hip', 'torsoU', 'torso', 'neck', 'head', 'handF', 'handB', 'weapon', 'shield',
      'bootF', 'bootB', 'rootL'].forEach(k => (M[k] = Mx.make()));
    const limb = () => ({ ax: 0, ay: 0, jx: 0, jy: 0, bx: 0, by: 0, shx: 0, shy: 0, hx: 0, tw: 0 });
    return {
      d: dims, M, pose: newPose(),
      armF: limb(), armB: limb(), legF: limb(), legB: limb(),
      face: 1, scale: 1, X: 0, Y: 0,
      pts: { tipX: 0, tipY: 0, gripX: 0, gripY: 0, chestX: 0, chestY: 0, headX: 0, headY: 0, handFX: 0, handFY: 0 },
      chains: {}, springs: {},
    };
  }

  // scratch
  const v2 = new Float64Array(2);
  const tmpM = Mx.make();

  /* origin at `posM`·(lx,ly), linear part of `rotM` */
  function attach(o, rotM, posM, lx, ly) {
    const x = Mx.tx(posM, lx, ly), y = Mx.ty(posM, lx, ly);
    o[0] = rotM[0]; o[1] = rotM[1]; o[2] = rotM[2]; o[3] = rotM[3]; o[4] = x; o[5] = y; return o;
  }

  /* Three-quarter view (the classic brawler camera): the NEAR arm hangs from the back edge of
     the body, the FAR arm from the front edge. When the near arm reaches forward the chest
     twists toward the foe and that shoulder slides forward to shFXr (dims with shFXr only),
     so a full extension keeps its reach. limb.shx: the solved shoulder x (torso units);
     limb.hx: the hand centre x (torso units), used to decide which side of the body it is on. */
  function solveArm(R, limb, shx, shy, a1, a2, a3, handM, isFront) {
    const d = R.d, p = R.pose, T = R.M.torsoU;
    const tsx = p[I.tsx], tsy = p[I.tsy];
    const A1 = a1 * D2R, A2 = (a1 + a2) * D2R, H = (a1 + a2 + a3) * D2R;
    let tw = 0;
    if (isFront && d.shFXr !== undefined) {
      // driven by where the upper arm points (not how straight the arm is), so the chest turns
      // steadily with the swing instead of snapping when the elbow straightens
      const t = RR.M.clamp((Math.sin(A1) - 0.15) / 0.8, 0, 1);
      tw = t * t * (3 - 2 * t);
      // twisting toward the camera also drops the shoulder (seen from a little above)
      shx += (d.shFXr - shx) * tw; shy += ((d.shFYr ?? shy) - shy) * tw;
    }
    limb.shx = shx; limb.shy = shy; limb.tw = tw;
    const sx = shx * d.torsoW * tsx, sy = shy * d.torsoH * tsy;
    const ex = sx + Math.sin(A1) * d.upper, ey = sy + Math.cos(A1) * d.upper;
    const wx = ex + Math.sin(A2) * d.fore, wy = ey + Math.cos(A2) * d.fore;
    limb.ax = Mx.tx(T, sx, sy); limb.ay = Mx.ty(T, sx, sy);
    limb.jx = Mx.tx(T, ex, ey); limb.jy = Mx.ty(T, ex, ey);
    limb.bx = Mx.tx(T, wx, wy); limb.by = Mx.ty(T, wx, wy);
    // hand centre sits a little past the wrist along the forearm
    const hx = wx + Math.sin(A2) * d.handOff, hy = wy + Math.cos(A2) * d.handOff;
    limb.hx = hx / (d.torsoW * tsx);
    Mx.compose(handM, T, hx, hy, Math.PI / 2 - H, 1, 1);
    return H;
  }

  /* 2-bone IK in root-local space, knee bends toward +x (forward). */
  function solveLeg(R, limb, hipLX, hipLY, footX, footY, bootM, footRot) {
    const d = R.d, root = R.M.root;
    const ax = footX, ay = footY - d.ankleH;
    let dx = ax - hipLX, dy = ay - hipLY;
    const L1 = d.thigh, L2 = d.shin;
    let dist = Math.hypot(dx, dy);
    const maxD = (L1 + L2) * 0.998;
    if (dist > maxD) { dx *= maxD / dist; dy *= maxD / dist; dist = maxD; }
    if (dist < 1e-3) dist = 1e-3;
    const cosA = RR.M.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    const alpha = Math.acos(cosA);
    const ux = dx / dist, uy = dy / dist;
    // rotate u by -alpha -> forward knee
    const ca = Math.cos(-alpha), sa = Math.sin(-alpha);
    const kx = hipLX + (ux * ca - uy * sa) * L1, ky = hipLY + (ux * sa + uy * ca) * L1;
    const ex = hipLX + dx, ey = hipLY + dy;
    limb.ax = Mx.tx(root, hipLX, hipLY); limb.ay = Mx.ty(root, hipLX, hipLY);
    limb.jx = Mx.tx(root, kx, ky); limb.jy = Mx.ty(root, kx, ky);
    limb.bx = Mx.tx(root, ex, ey); limb.by = Mx.ty(root, ex, ey);
    Mx.compose(bootM, root, ex, ey, footRot * D2R, 1, 1);
  }

  /** Solve all bones for pose p at world (X, Y), facing ±1, uniform scale s. */
  function solve(R, X, Y, face, s, p) {
    if (p && p !== R.pose) R.pose.set(p);
    p = R.pose; const d = R.d, M = R.M, k = d.poseK;
    R.X = X; R.Y = Y; R.face = face; R.scale = s;
    Mx.set(M.base, face * s, 0, 0, s, X, Y);
    Mx.compose(M.root, M.base, p[I.x] * k, p[I.y] * k, p[I.r] * D2R, p[I.sx], p[I.sy]);
    Mx.compose(M.hip, M.root, d.hipX + p[I.hx] * k, d.hipY + p[I.hy] * k, p[I.hr] * D2R, 1, 1);
    Mx.compose(M.torsoU, M.hip, 0, 0, p[I.tr] * D2R, 1, 1);
    Mx.compose(M.torso, M.torsoU, 0, 0, 0, p[I.tsx] * d.torsoW, p[I.tsy] * d.torsoH);
    attach(M.neck, M.torsoU, M.torsoU, d.neckX * d.torsoW * p[I.tsx], d.neckY * d.torsoH * p[I.tsy]);
    Mx.compose(M.head, M.neck, p[I.hdx] * k, p[I.hdy] * k, p[I.nr] * d.nrK * D2R, p[I.hsx] * d.headW * d.headS, p[I.hsy] * d.headS);
    const HF = solveArm(R, R.armF, d.shFX, d.shFY, p[I.fa1], p[I.fa2], p[I.fa3], M.handF, true);
    const HB = solveArm(R, R.armB, d.shBX, d.shBY, p[I.ba1], p[I.ba2], p[I.ba3], M.handB, false);
    // weapon: grip at front hand, blade direction = hand angle + 90° + wr
    Mx.compose(M.weapon, M.torsoU, 0, 0, 0, 1, 1);
    M.weapon[4] = M.handF[4]; M.weapon[5] = M.handF[5];
    Mx.compose(M.weapon, M.weapon, 0, 0, Math.PI / 2 - (HF + (90 + p[I.wr]) * D2R), p[I.wsx], 1);
    // shield: mostly upright, tilted by back wrist
    Mx.copy(M.shield, M.torsoU); M.shield[4] = M.handB[4]; M.shield[5] = M.handB[5];
    Mx.compose(M.shield, M.shield, 0, 0, (p[I.ba3] * 0.9 + (HB / D2R - 90) * 0.12) * D2R, 1, 1);
    // legs in root-local space
    const hr = (p[I.hr]) * D2R, hcx = d.hipX + p[I.hx] * k, hcy = d.hipY + p[I.hy] * k;
    const cs = Math.cos(hr), sn = Math.sin(hr);
    const hfx = hcx + d.legFX * cs - d.legFY * sn, hfy = hcy + d.legFX * sn + d.legFY * cs;
    const hbx = hcx + d.legBX * cs - d.legBY * sn, hby = hcy + d.legBX * sn + d.legBY * cs;
    solveLeg(R, R.legB, hbx, hby, d.footBX + p[I.blx] * k, d.footBY + p[I.bly] * k, M.bootB, p[I.blr]);
    solveLeg(R, R.legF, hfx, hfy, d.footFX + p[I.flx] * k, p[I.fly] * k, M.bootF, p[I.flr]);
    // handy world points
    const P = R.pts;
    P.gripX = M.weapon[4]; P.gripY = M.weapon[5];
    P.chestX = Mx.tx(M.torso, 4, -32); P.chestY = Mx.ty(M.torso, 4, -32);
    P.headX = Mx.tx(M.head, d.headCX, d.headCY); P.headY = Mx.ty(M.head, d.headCX, d.headCY);
    P.handFX = M.handF[4]; P.handFY = M.handF[5];
    return R;
  }

  /* -------------------------------------------------------------- chains
     Angular spring chain for plumes, capes, tabards, tails, straps. Angles are world
     radians; rest angles are in the anchor bone's local frame (mirroring handled). */
  function makeChain(lens, rest, o) {
    const n = lens.length;
    return Object.assign({
      n, lens: lens.slice(), rest: rest.map(a => a * D2R), ang: new Float64Array(n), vel: new Float64Array(n),
      prev: new Float64Array(n), ax: 0, ay: 0, pax: 0, pay: 0, ppax: 0, ppay: 0, init: false,
      k: 0.12, damp: 0.78, grav: 0.012, inertia: 0.0035, stiffFalloff: 0.8, maxBend: 0, face: 1, pts: new Float64Array((n + 1) * 2),
      kick: 0,
    }, o || {});
  }
  /* advance one sim tick. (ax, ay) anchor world pos, m = anchor bone matrix */
  function stepChain(c, ax, ay, m) {
    const det = m[0] * m[3] - m[1] * m[2];
    const face = det < 0 ? -1 : 1;
    if (!c.init || face !== c.face) {
      // (re)seat the chain at its rest pose; on a turn, mirror the current shape for a whip
      for (let i = 0; i < c.n; i++) {
        const lx = Math.cos(c.rest[i]), ly = Math.sin(c.rest[i]);
        const wx = m[0] * lx + m[2] * ly, wy = m[1] * lx + m[3] * ly;
        const target = i === 0 ? Math.atan2(wy, wx) : c.ang[i - 1] + face * c.rest[i];
        c.ang[i] = c.init ? Math.PI - c.ang[i] : target;
        c.vel[i] = c.init ? face * 0.08 : 0;
      }
      c.pax = c.ppax = ax; c.pay = c.ppay = ay; c.init = true; c.face = face;
    }
    const accX = ax - 2 * c.pax + c.ppax, accY = ay - 2 * c.pay + c.ppay;
    const velX = ax - c.pax, velY = ay - c.pay;
    c.ppax = c.pax; c.ppay = c.pay; c.pax = ax; c.pay = ay;
    let k = c.k;
    for (let i = 0; i < c.n; i++) {
      c.prev[i] = c.ang[i];
      let target;
      if (i === 0) {
        const lx = Math.cos(c.rest[0]), ly = Math.sin(c.rest[0]);
        target = Math.atan2(m[1] * lx + m[3] * ly, m[0] * lx + m[2] * ly);
      } else target = c.ang[i - 1] + face * c.rest[i];
      const a = c.ang[i], dx = Math.cos(a), dy = Math.sin(a);
      let tq = RR.M.wrapAngle(target - a) * k;
      tq += c.grav * dx;                                   // gravity pulls tips down
      tq -= (accX * dy - accY * dx) * c.inertia * 9;       // lag behind acceleration
      tq -= (velX * dy - velY * dx) * c.inertia * 1.2;     // and a little air drag
      c.vel[i] = (c.vel[i] + tq) * c.damp;
      c.ang[i] += c.vel[i];
      // a joint may not fold past maxBend from its parent: a wide ribbon bent tighter than
      // its own half-width turns its inner edge inside out and shows an ink hole
      if (i > 0 && c.maxBend) {
        const rel = RR.M.wrapAngle(c.ang[i] - c.ang[i - 1]);
        if (rel > c.maxBend || rel < -c.maxBend) {
          c.ang[i] = c.ang[i - 1] + (rel > 0 ? c.maxBend : -c.maxBend);
          c.vel[i] *= 0.4;
        }
      }
      k *= c.stiffFalloff;
    }
  }
  /* compute world points (interpolated by alpha between prev and current angles) */
  function chainPoints(c, ax, ay, alpha = 1, scale = 1) {
    const P = c.pts; P[0] = ax; P[1] = ay;
    let x = ax, y = ay;
    for (let i = 0; i < c.n; i++) {
      const a = c.prev[i] + RR.M.wrapAngle(c.ang[i] - c.prev[i]) * alpha;
      x += Math.cos(a) * c.lens[i] * scale; y += Math.sin(a) * c.lens[i] * scale;
      P[(i + 1) * 2] = x; P[(i + 1) * 2 + 1] = y;
    }
    return P;
  }
  function kickChain(c, amt) { for (let i = 0; i < c.n; i++) c.vel[i] += amt * (1 + i * 0.35); }

  return { CH, I, N, DEF, STEPPED, GROUP, newPose, makeDims, create, solve, makeChain, stepChain, chainPoints, kickChain, BASE_DIMS };
})();

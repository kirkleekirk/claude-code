/* Rampart Rumble — Gloaming Horde enemy art. Each enemy = dims + skin + draw().
   Same two-pass outline contract and cel shading as the knights. */
'use strict';

RR.EnemyArt = (function () {
  const S = RR.Shape, Pen = RR.Pen, Mx = RR.Mat, A = RR.Art, C = RR.Color;
  const INK = RR.INK;
  const line = (ctx, m, cmds, col = INK, w = RR.LINE.detail) => Pen.strokeLocal(ctx, m, cmds, w, col);
  const fill = (ctx, m, cmds, col) => Pen.fillLocal(ctx, m, cmds, col);
  const dot = (ctx, m, x, y, r, col = INK) => Pen.dotLocal(ctx, m, x, y, r, col);
  const HORDE = { purple: '#6a3d8f', rag: '#8a6a4a', ragDark: '#6e5038', iron: '#8e93a3', wood: '#e0b46e', woodDk: '#b98a4a', rope: '#c9a46a' };
  const SKIN = { moss: '#8fbf4a', putty: '#d7a27a', ash: '#94a9c4', ember: '#e07a4a' };
  const tmp = Mx.make(), tmp2 = Mx.make();

  /* shared: eyes peeking through a socket/mask hole */
  const eyeO = { expr: 0, lid: 0, px: 0, py: 0, style: 'angry', side: 1, time: 0, lidCol: INK, white: '#fff3c2', pupilBias: 1.2 };
  function eyesInHoles(ctx, m, o, near, far, white) {
    eyeO.expr = o.expr; eyeO.lid = o.lid; eyeO.px = o.px; eyeO.py = o.py; eyeO.time = o.time; eyeO.white = white || '#fff3c2';
    eyeO.style = 'normal';
    eyeO.side = -1; A.eye(ctx, m, far[0], far[1], far[2], far[3], 0, eyeO);
    eyeO.side = 1; A.eye(ctx, m, near[0], near[1], near[2], near[3], 0, eyeO);
  }

  /* ================================================================ MASK GRUNT */
  const GRUNT = {
    dims: RR.Rig.makeDims({
      hipY: -58, legFX: 8, legFY: 2, legBX: -8, thigh: 22, shin: 21, ankleH: 14, footFX: 13, footBX: -13, footBY: -3,
      neckX: 4, neckY: -46, shFX: 12, shFY: -34, shBX: -12, shBY: -37, upper: 22, fore: 20, armW: 18, legW: 20,
      handR: 13, handOff: 7, headCX: 8, headCY: -42, headRX: 46, headRY: 44,
    }),
    torso: S.blob([[-24, -40], [-8, -50], [14, -49], [30, -36], [42, -12], [38, 8], [16, 17], [-12, 15], [-28, 2], [-30, -20]]),
    tunic: S.blob([[-26, -42], [-8, -52], [14, -51], [31, -38], [38, -18], [30, -12, 1], [24, -4, 1], [16, -11, 1], [8, -2, 1], [-2, -10, 1], [-12, -2, 1], [-20, -10, 1], [-29, -4], [-31, -22]], 0.15),
    sash: S.blob([[-26, -38], [-18, -44], [36, -14], [30, -6]], 0.1),
    navel: S.taper([[18, 2], [21, 5], [18, 8]], 2.6, { start: 0.3, end: 0.3 }),
    belt: S.blob([[-28, 4], [0, 9], [36, 4], [36, 12], [0, 17], [-28, 12]], 0.12),
    head: S.blob([[-30, -70], [2, -86], [34, -78], [52, -50], [54, -20], [40, 0], [10, 6], [-22, 0], [-38, -24], [-40, -52]]),
    ear: S.blob([[-30, -50], [-72, -74, 1], [-38, -28]], 0.2),
    earIn: S.blob([[-36, -48], [-62, -66, 1], [-40, -36]], 0.2),
    pot: S.blob([[-36, -66], [-36, -96, 1], [40, -100, 1], [44, -68], [4, -63]], 0.12),
    potRim: S.blob([[-44, -74], [2, -76], [50, -76], [50, -63], [2, -60], [-44, -62]], 0.12),
    potHandle: S.rrect(-80, -92, 42, 10, 5),
    mask: S.blob([[10, -66], [36, -72], [57, -52], [59, -22], [45, 0], [20, 2], [6, -20], [4, -48]]),
    grin: S.svg('M 10 -22 C 20 -6 44 -4 56 -20 C 50 -10 22 -10 10 -22 Z'),
    grinTeeth: S.svg('M 16 -18 L 50 -17 L 48 -13 L 18 -14 Z'),
    holeN: S.ellipse(44, -46, 8.4, 9.6, 0.1), holeF: S.ellipse(22, -46, 7, 8.6, -0.1),
    cheek: S.circle(52, -30, 5), cheek2: S.circle(14, -30, 4.2),
    grain: [S.curve([[12, -58], [20, -62], [30, -60]]), S.curve([[40, -64], [48, -60], [54, -54]]), S.curve([[8, -36], [8, -30], [10, -26]])],
    string: S.curve([[6, -50], [-14, -56], [-34, -58]]),
    shoulderPad: S.blob([[-14, 2], [-12, -10], [0, -15], [13, -10], [15, 2], [0, 6]], 0.22),
    cleaverBlade: S.blob([[6, -9, 1], [60, -9, 1], [66, -2], [64, 24, 1], [10, 26, 1]], 0.1),
    cleaverHole: S.circle(54, 1, 4.2),
    cleaverGrip: S.rrect(-16, -4.5, 24, 9, 4),
    cleaverEdge: S.taper([[12, 22], [40, 23], [63, 21]], 3, { start: 0.1, end: 0.1 }),
  };
  function buildGrunt(variant = {}) {
    return { kind: 'grunt', dims: GRUNT.dims, skinCol: variant.skin || SKIN.moss, rag: variant.rag || HORDE.rag, mask: variant.mask || HORDE.wood };
  }
  function makeSoftGrunt() {
    return { belly: RR.Spring.make(0), _phy: 0, handle: RR.Rig.makeChain([20], [180], { k: 0.2, damp: 0.75, grav: 0.01, inertia: 0.004 }), maskOff: 0 };
  }
  function stepSoftGrunt(R, sk, st) {
    const hy = R.M.hip[5];
    const vy = hy - (st._phy || hy); st._phy = hy;
    RR.Spring.step(st.belly, RR.M.clamp(vy * 0.04, -0.2, 0.2), 0.22, 0.7);
  }
  function drawGrunt(DL, R, sk, st, o) {
    const M = R.M, d = R.d, sc = R.scale, p = R.pose, I = RR.Rig.I;
    const skin = sk.skinCol, rag = sk.rag;
    // back arm
    const aB = R.armB;
    DL.tube(5, aB.ax, aB.ay, aB.jx, aB.jy, aB.bx, aB.by, d.armW * sc, skin, '#7a5236', { cuff: 4 * sc });
    A.hand(DL, 6, M.handB, skin);
    // legs
    const lB = R.legB, lF = R.legF;
    DL.tube(10, lB.ax, lB.ay, lB.jx, lB.jy, lB.bx, lB.by, d.legW * sc, HORDE.ragDark, '#c9b48a', { bend: 0.85 });
    A.boot(DL, 11, M.bootB, '#5a3c28', null);
    DL.tube(14, lF.ax, lF.ay, lF.jx, lF.jy, lF.bx, lF.by, d.legW * sc, HORDE.ragDark, '#c9b48a', { bend: 0.85 });
    A.boot(DL, 15, M.bootF, '#5a3c28', null);
    // torso: skin belly underneath, ragged tunic over it
    const jig = 1 + st.belly.x;
    Mx.compose(tmp, M.torso, 0, 0, 0, 1 + (jig - 1) * 0.5, jig);
    DL.shape(19.5, M.torso, GRUNT.belt, '#5a3c28', { shade: 0.6, detail: (ctx, it) => { fill(ctx, it.m, S.rrect(12, 4, 12, 12, 3), '#c9c36a'); line(ctx, it.m, S.rrect(12, 4, 12, 12, 3)); } });
    DL.shape(20, tmp, GRUNT.torso, skin, { detail: (ctx, it) => { fill(ctx, it.m, GRUNT.navel, INK); } });
    DL.shape(20.5, M.torso, GRUNT.tunic, rag, {
      detail: (ctx, it) => {
        fill(ctx, it.m, GRUNT.sash, HORDE.purple); line(ctx, it.m, GRUNT.sash);
        line(ctx, it.m, S.poly([[-12, -30], [-6, -24]], false)); line(ctx, it.m, S.poly([[-8, -32], [-14, -24]], false));
      },
    });
    // head group
    DL.shape(31, M.head, GRUNT.ear, skin, { detail: (ctx, it) => fill(ctx, it.m, GRUNT.earIn, C.shade(skin).shadow) });
    DL.shape(31.5, M.head, GRUNT.potHandle, '#7a4a2c', { shade: 0.7 });
    DL.shape(32, M.head, GRUNT.head, skin, { detail: (ctx, it) => line(ctx, it.m, GRUNT.string, '#5a3c28', 2.6) });
    DL.shape(33, M.head, GRUNT.mask, sk.mask, {
      shade: 0.8,
      detail: (ctx, it) => {
        const m = it.m;
        for (const g of GRUNT.grain) line(ctx, m, g, C.shade(sk.mask).shadow, 2.2);
        fill(ctx, m, GRUNT.cheek, '#f08a7a'); fill(ctx, m, GRUNT.cheek2, '#f08a7a');
        fill(ctx, m, GRUNT.grin, '#b8342e'); line(ctx, m, GRUNT.grin); fill(ctx, m, GRUNT.grinTeeth, '#fbf6ec');
        fill(ctx, m, GRUNT.holeN, INK); fill(ctx, m, GRUNT.holeF, INK);
        eyesInHoles(ctx, m, o, [44, -46, 6.2, 7.4], [22, -46, 5.2, 6.6]);
      },
    });
    DL.shape(34, M.head, GRUNT.pot, HORDE.iron, { metal: true });
    DL.shape(34.5, M.head, GRUNT.potRim, '#7a7f92', { metal: true, detail: (ctx, it) => { for (const x of [-30, 0, 30]) dot(ctx, it.m, x, -69, 2.6); } });
    // weapon + front arm
    const wz = p[I.wz] || 0;
    DL.shape(39 + wz, M.weapon, GRUNT.cleaverGrip, '#7a4a2c', { shade: 0.7 });
    DL.shape(39.2 + wz, M.weapon, GRUNT.cleaverBlade, '#b9c3d6', {
      metal: true, shade: 0.9,
      detail: (ctx, it) => { fill(ctx, it.m, GRUNT.cleaverEdge, '#eef3fa'); fill(ctx, it.m, GRUNT.cleaverHole, INK); dot(ctx, it.m, 14, 0, 2.4); },
    });
    const aF = R.armF;
    DL.tube(40 + wz, aF.ax, aF.ay, aF.jx, aF.jy, aF.bx, aF.by, d.armW * sc, skin, '#7a5236', { cuff: 4 * sc });
    Mx.compose(tmp2, M.torso, d.shFX, d.shFY - 2, 0.1, 1, 1);
    DL.shape(41 + Math.max(0, wz), tmp2, GRUNT.shoulderPad, HORDE.iron, { metal: true, detail: (ctx, it) => { dot(ctx, it.m, 0, -6, 4.2); dot(ctx, it.m, 0, -6, 2.8, '#b9c3d6'); } });
    A.hand(DL, 42 + wz, M.handF, skin);
  }

  const ART = {
    grunt: { build: buildGrunt, makeSoft: makeSoftGrunt, stepSoft: stepSoftGrunt, draw: drawGrunt, dims: GRUNT.dims,
      life: { breathRate: 120, breathAmp: 0.026, leanK: 1.1 } },
  };
  /** create a puppet for an enemy kind */
  function puppet(kind, variant) {
    const a = ART[kind];
    const skin = a.build(variant || {});
    return RR.Puppet({ dims: skin.dims || a.dims, skin, soft: a.makeSoft(skin), draw: a.draw, stepSoft: a.stepSoft, life: a.life });
  }
  return { ART, puppet, HORDE, SKIN, GRUNT, eyesInHoles };
})();

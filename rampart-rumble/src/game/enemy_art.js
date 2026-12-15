/* Rampart Rumble — Gloaming Horde enemy art (Art Bible §1, revision 2). Each enemy = dims +
   skin + draw(). Same build as the knights: a big head about half the height, a small body,
   short thick limbs, thick black outlines, flat fills with one shadow band, muted colours.
   The horde hides behind carved masks: dark eye holes with pale pin-prick pupils. */
'use strict';

RR.EnemyArt = (function () {
  const S = RR.Shape, Pen = RR.Pen, Mx = RR.Mat, A = RR.Art, C = RR.Color;
  const INK = RR.INK;
  const line = (ctx, m, cmds, col = INK, w = RR.LINE.detail) => Pen.strokeLocal(ctx, m, cmds, w, col);
  const fill = (ctx, m, cmds, col) => Pen.fillLocal(ctx, m, cmds, col);
  const dot = (ctx, m, x, y, r, col = INK) => Pen.dotLocal(ctx, m, x, y, r, col);
  const HORDE = {
    sash: '#5d3f6b', rag: '#6f5a43', ragDark: '#54432f', wrap: '#8a7a5a', leather: '#5a4130', leatherDk: '#3e2c21',
    iron: '#6f6e78', ironDk: '#55545e', wood: '#b8945e', bone: '#e2d6bb', pupil: '#f1e3ad', boot: '#3b2d24',
  };
  const SKIN = { moss: '#7f9446', putty: '#b08a68', ash: '#7f8fa2', ember: '#a85d3c' };
  const tmp = Mx.make(), tmp2 = Mx.make();

  /* ------------------------------------------------------------- mask eyes
     Holes are ink; the pupils are pale pin-pricks that follow the look target. Lids are
     cut from the mask colour. Expressions are drawn in the pupil colour. */
  function holeEyes(ctx, m, o, maskCol, near, far) {
    for (const [cx, cy, rx, ry, side] of [far, near]) {
      ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.clip();
      const e = o.expr | 0, inner = -side, lw = 2.4;
      ctx.strokeStyle = HORDE.pupil; ctx.fillStyle = HORDE.pupil; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const L = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
      if (e === 4) { const k = rx * 0.6; L([[cx - k, cy - k], [cx + k, cy + k]]); L([[cx - k, cy + k], [cx + k, cy - k]]); }
      else if (e === 2 || e === 8) { const k = rx * 0.6; L([[cx - inner * k, cy - k], [cx + inner * k * 0.6, cy], [cx - inner * k, cy + k]]); }
      else if (e === 5) {
        ctx.beginPath(); const rot = (o.time || 0) * 0.25 * side;
        for (let i = 0; i <= 20; i++) { const u = i / 20, a = rot + u * 12, r = u * rx * 0.75; if (i) ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else ctx.moveTo(cx, cy); }
        ctx.lineWidth = 1.8; ctx.stroke();
      } else if (e === 6) { ctx.beginPath(); ctx.moveTo(cx - rx * 0.6, cy + 2); ctx.quadraticCurveTo(cx, cy - ry * 0.7, cx + rx * 0.6, cy + 2); ctx.stroke(); }
      else if (e !== 1 && (o.lid || 0) < 0.9) {
        const big = e === 7 || e === 9;
        const px = cx + RR.M.clamp((o.px || 0) * 0.5 + 1, -rx * 0.4, rx * 0.4), py = cy + RR.M.clamp((o.py || 0) * 0.5, -ry * 0.4, ry * 0.4);
        ctx.beginPath(); ctx.arc(px, py, big ? 3.6 : 2.6, 0, Math.PI * 2); ctx.fill();
      }
      // lid cut: the mask's carved brow, slanting down to the inner corner (angrier when angry)
      const slant = e === 3 ? 0.75 : 0.35, top = e === 1 || (o.lid || 0) >= 0.9 ? 0.9 : Math.max(0.12, (o.lid || 0) * 0.9);
      const yt = cy - ry + top * 2 * ry, yIn = yt + slant * ry, yOut = yt - slant * ry * 0.3;
      ctx.beginPath(); ctx.moveTo(cx - inner * rx * 1.6, cy - ry * 2); ctx.lineTo(cx + inner * rx * 1.6, cy - ry * 2);
      ctx.lineTo(cx + inner * rx * 1.6, yIn); ctx.lineTo(cx - inner * rx * 1.6, yOut); ctx.closePath();
      ctx.fillStyle = maskCol; ctx.fill();
      ctx.restore();
    }
  }

  /* ================================================================ MASK GRUNT
     A hunched horde footsoldier: goblin-green skin, a carved wooden mask with a jagged grin,
     an iron cook-pot for a helmet, rags and a sash, a heavy cleaver. */
  const GRUNT = {
    dims: RR.Rig.makeDims({
      hipY: -56, legFX: 7, legFY: 2, legBX: -7, thigh: 23, shin: 22, ankleH: 12, footFX: 11, footBX: -11, footBY: -2,
      neckX: 4, neckY: -44, shFX: -15, shFXr: -3, shFY: -34, shFYr: -32, shBX: 15, shBY: -37, upper: 18, fore: 16, armW: 18, legW: 20,
      handR: 13, handOff: 6, headCX: 6, headCY: -54, headRX: 42, headRY: 50, headS: 0.92, nrK: 0.7, poseK: 0.85,
    }),
    torso: S.blob([[-24, -44], [0, -50], [26, -44], [36, -18], [34, 4], [14, 13], [-12, 12], [-30, 2], [-31, -22]], 0.2),
    tunic: S.blob([[-26, -46], [0, -52], [27, -46], [33, -24], [26, -16, 1], [20, -8, 1], [12, -14, 1], [4, -6, 1], [-4, -13, 1], [-12, -5, 1], [-20, -12, 1], [-30, -6], [-32, -24]], 0.15),
    sash: S.blob([[-28, -40], [-20, -46], [34, -18], [28, -10]], 0.1),
    navel: S.taper([[18, 0], [21, 3], [18, 6]], 2.4, { start: 0.3, end: 0.3 }),
    belt: S.blob([[-30, 2, 1], [0, 7], [36, 2, 1], [36, 10, 1], [0, 15], [-30, 10, 1]], 0.12),
    buckle: S.poly([[11, 2], [23, 2], [23, 13], [11, 13]]),
    head: S.blob([[-40, -96], [4, -108], [42, -98], [54, -70], [56, -36], [48, -6], [24, 6], [-12, 6], [-40, -2, 1], [-50, -34], [-52, -70]], 0.17),
    ear: S.blob([[-38, -58], [-86, -82, 1], [-46, -30]], 0.2),
    earIn: S.blob([[-44, -54], [-74, -72, 1], [-48, -38]], 0.2),
    pot: S.blob([[-46, -86], [-42, -124, 1], [42, -126, 1], [50, -90], [2, -84]], 0.12),
    potRim: S.blob([[-57, -94, 1], [0, -97], [61, -94, 1], [61, -80, 1], [0, -78], [-57, -80, 1]], 0.12),
    potHandle: S.poly([[-94, -116], [-48, -114], [-48, -103], [-94, -105]]),
    dent: S.curve([[10, -118], [16, -108], [26, -112]]),
    mask: S.blob([[2, -84, 1], [38, -90], [61, -76, 1], [66, -42], [59, -10, 1], [31, 7, 1], [8, -8], [-2, -46]], 0.16),
    brow: S.taper([[6, -76], [34, -81], [58, -70]], 3.4, { start: 0.15, end: 0.3 }),
    grin: S.poly([[10, -30], [20, -22], [28, -28], [36, -20], [44, -28], [54, -22], [60, -30], [56, -16], [40, -10], [22, -12], [12, -20]]),
    teeth: [S.poly([[22, -22], [27, -27], [30, -19]]), S.poly([[40, -21], [44, -27], [48, -20]])],
    grain: [S.taper([[46, -64], [54, -58], [60, -48]], 2.6, { start: 0.3, end: 0.3 }), S.taper([[6, -40], [7, -32], [11, -24]], 2.6, { start: 0.3, end: 0.3 })],
    crack: S.poly([[64, -44], [55, -41], [58, -34], [52, -30]], false),
    strap: S.taper([[2, -60], [-20, -66], [-47, -66]], 4.2, { start: 0.1, end: 0.25 }),
    shoulderPad: S.blob([[-16, 3, 1], [-12, -9], [0, -14], [13, -9], [17, 3, 1], [0, 0]], 0.2),
    padLame: S.blob([[-14, 9, 1], [-13, 1], [13, 1], [15, 9, 1], [0, 6]], 0.2),
    cleaverBlade: S.poly([[6, -9], [58, -9], [66, -1], [64, 24], [10, 26]]),
    cleaverHole: S.circle(54, 1, 4.2),
    cleaverGrip: S.poly([[-16, -4.5], [8, -4.5], [8, 4.5], [-16, 4.5]]),
    cleaverEdge: S.taper([[12, 22], [40, 23], [63, 21]], 3, { start: 0.1, end: 0.1 }),
    nicks: [S.poly([[26, 26], [30, 20], [34, 26]]), S.poly([[48, 25], [51, 21], [54, 25]])],
    // three-quarter planes (same camera as the knights): the back third of every form turns
    // away from the light into its shadow tone, and the pot's flat top catches the light
    headSide: S.blob([[-150, 40, 1], [-24, 40, 1], [-27, -50], [-25, -150, 1], [-150, -150, 1]], 0.25),
    potTop: S.blob([[-150, -118, 1], [-44, -118], [-10, -113], [24, -113], [52, -119], [150, -119, 1], [150, -200, 1], [-150, -200, 1]], 0.2),
    bodySide: S.blob([[-80, 40, 1], [-13, 40, 1], [-15, -14], [-13, -70, 1], [-80, -70, 1]], 0.25),
    bladeBevel: S.poly([[0, 8], [80, 8], [80, 40], [0, 40]]),
  };
  function buildGrunt(variant = {}) {
    const skin = variant.skin || SKIN.moss, mask = variant.mask || HORDE.wood;
    return {
      kind: 'grunt', dims: GRUNT.dims, skinCol: skin, rag: variant.rag || HORDE.rag, mask,
      maskSh: C.shade(mask).shadow, earIn: C.shade(skin).shadow,
    };
  }
  function makeSoftGrunt() {
    return { belly: RR.Spring.make(0), _phy: 0 };
  }
  function stepSoftGrunt(R, sk, st) {
    const hy = R.M.hip[5];
    const vy = hy - (st._phy || hy); st._phy = hy;
    RR.Spring.step(st.belly, RR.M.clamp(vy * 0.04, -0.2, 0.2), 0.22, 0.7);
  }
  const NO_SHEEN = { cuff: 0, bend: 0.85, sheen: false };
  const WRAPS = [0.64, 0.78, 0.92]; // shin wrappings
  function drawGrunt(DL, R, sk, st, o) {
    const M = R.M, d = R.d, sc = R.scale, p = R.pose, I = RR.Rig.I;
    const skin = sk.skinCol;
    // back arm
    const aB = R.armB;
    DL.tube(5, aB.ax, aB.ay, aB.jx, aB.jy, aB.bx, aB.by, d.armW * sc, skin, HORDE.leather, { cuff: 3 * sc, sheen: false });
    A.hand(DL, 6, M.handB, skin, { shade: 0.7 });
    // legs
    const lB = R.legB, lF = R.legF;
    DL.tube(10, lB.ax, lB.ay, lB.jx, lB.jy, lB.bx, lB.by, d.legW * sc, HORDE.ragDark, HORDE.wrap, NO_SHEEN).lames = WRAPS;
    A.smallBoot(DL, 11, M.bootB, HORDE.boot);
    DL.tube(14, lF.ax, lF.ay, lF.jx, lF.jy, lF.bx, lF.by, d.legW * sc, HORDE.ragDark, HORDE.wrap, NO_SHEEN).lames = WRAPS;
    A.smallBoot(DL, 15, M.bootF, HORDE.boot);
    // torso: belly underneath, ragged tunic and sash over it, belt below
    const jig = 1 + st.belly.x;
    Mx.compose(tmp, M.torso, 0, 0, 0, 1 + (jig - 1) * 0.5, jig);
    DL.shape(19.5, M.torso, GRUNT.belt, HORDE.leatherDk, { shade: 0.5, detail: beltDetail });
    DL.shape(20, tmp, GRUNT.torso, skin, { shade: 0.8, detail: bellyDetail });
    DL.shape(20.5, M.torso, GRUNT.tunic, sk.rag, { shade: 0.8, detail: tunicDetail });
    // head group: ear and pot handle behind, head, mask, pot on top
    DL.shape(31, M.head, GRUNT.ear, skin, { shade: 0.6, detail: earDetail, data: sk });
    DL.shape(31.5, M.head, GRUNT.potHandle, HORDE.leather, { shade: 0.6 });
    DL.shape(32, M.head, GRUNT.head, skin, { shade: 0.6, detail: headDetail });
    DL.shape(33, M.head, GRUNT.mask, sk.mask, { shade: 0.6, detail: maskDetail, data: { sk, o } });
    DL.shape(34, M.head, GRUNT.pot, HORDE.iron, { shade: 0.6, detail: potDetail });
    DL.shape(34.5, M.head, GRUNT.potRim, HORDE.ironDk, { shade: 0.5, detail: rimDetail });
    // weapon + front arm
    const wz = p[I.wz] || 0;
    DL.shape(39 + wz, M.weapon, GRUNT.cleaverGrip, HORDE.leather, { shade: 0.6 });
    DL.shape(39.2 + wz, M.weapon, GRUNT.cleaverBlade, '#8f939e', { shade: 0.7, detail: cleaverDetail });
    const aF = R.armF;
    DL.tube(40 + wz, aF.ax, aF.ay, aF.jx, aF.jy, aF.bx, aF.by, d.armW * sc, skin, HORDE.leather, { cuff: 3 * sc, sheen: false });
    // the pad rides the near shoulder, which hangs from the back edge and twists forward to reach
    Mx.compose(tmp2, M.torso, aF.shx - 1, aF.shy + 1 + 2 * aF.tw, 0.1, 1.08 - 0.05 * aF.tw, 1.08 - 0.05 * aF.tw);
    DL.shape(40.95 + Math.max(0, wz), tmp2, GRUNT.padLame, HORDE.ironDk, { shade: 0.6 });
    DL.shape(41 + Math.max(0, wz), tmp2, GRUNT.shoulderPad, HORDE.iron, { shade: 0.6, detail: padDetail });
    A.hand(DL, 42 + wz, M.handF, skin, { shade: 0.7 });
  }
  const side = (ctx, it, plane) => fill(ctx, it.m, plane, it.sh.shadow);
  const SASH_SH = C.shade(HORDE.sash).shadow;
  function beltDetail(ctx, it) { side(ctx, it, GRUNT.bodySide); fill(ctx, it.m, GRUNT.buckle, HORDE.iron); line(ctx, it.m, GRUNT.buckle); }
  function bellyDetail(ctx, it) { side(ctx, it, GRUNT.bodySide); fill(ctx, it.m, GRUNT.navel, INK); }
  function tunicDetail(ctx, it) {
    side(ctx, it, GRUNT.bodySide);
    fill(ctx, it.m, GRUNT.sash, HORDE.sash);
    // the sash wraps round the body into the same side shadow
    ctx.save(); ctx.beginPath(); Pen.emit(ctx, GRUNT.sash, it.m); ctx.clip(); fill(ctx, it.m, GRUNT.bodySide, SASH_SH); ctx.restore();
    line(ctx, it.m, GRUNT.sash);
    line(ctx, it.m, S.poly([[-14, -30], [-8, -24]], false)); line(ctx, it.m, S.poly([[-10, -32], [-16, -24]], false));
  }
  function earDetail(ctx, it) { fill(ctx, it.m, GRUNT.earIn, it.data.earIn); }
  function headDetail(ctx, it) { side(ctx, it, GRUNT.headSide); fill(ctx, it.m, GRUNT.strap, HORDE.leatherDk); }
  function maskDetail(ctx, it) {
    const { sk, o } = it.data, m = it.m;
    for (const g of GRUNT.grain) fill(ctx, m, g, sk.maskSh);
    fill(ctx, m, GRUNT.brow, sk.maskSh);
    line(ctx, m, GRUNT.crack, INK, 2);
    fill(ctx, m, GRUNT.grin, INK);
    for (const t of GRUNT.teeth) fill(ctx, m, t, HORDE.bone);
    holeEyes(ctx, m, o, sk.mask, [44, -58, 7, 8.5, 1], [20, -58, 6, 8, -1]);
  }
  function potDetail(ctx, it) {
    side(ctx, it, GRUNT.headSide); fill(ctx, it.m, GRUNT.potTop, C.mix(it.sh.base, it.sh.light, 0.75));
    line(ctx, it.m, GRUNT.dent, it.sh.shadow, 2.4); dot(ctx, it.m, -30, -108, 2.4); dot(ctx, it.m, 30, -110, 2.4);
  }
  function rimDetail(ctx, it) { side(ctx, it, GRUNT.headSide); for (const x of [-34, 0, 34]) dot(ctx, it.m, x, -87, 2.4); }
  function cleaverDetail(ctx, it) {
    fill(ctx, it.m, GRUNT.bladeBevel, it.sh.shadow);
    fill(ctx, it.m, GRUNT.cleaverEdge, '#b9bcc6'); fill(ctx, it.m, GRUNT.cleaverHole, INK); dot(ctx, it.m, 14, 0, 2.4);
    for (const n of GRUNT.nicks) fill(ctx, it.m, n, INK);
  }
  function padDetail(ctx, it) { dot(ctx, it.m, 0, -5, 3.6); dot(ctx, it.m, 0, -5, 2.2, HORDE.ironDk); }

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
  return { ART, puppet, HORDE, SKIN, GRUNT, holeEyes };
})();

/* Rampart Rumble — knight puppet art (Art Bible §1, revision 2: the classic brawler look).
   A chunky big-helmet knight: a tall can of a helmet in the knight's own colour, about 1.35
   times taller than wide and well over half the body height, with no neck; a pale face low in
   an opening, deadpan dot eyes three quarters of the way down; a small tunic; short thick limbs,
   big dark mitts and small boots. Thick black outlines, flat fills
   with one soft shadow band, and almost no shine.
   A knight = rig dims (build) + a skin built from the loadout. Gear lives in registries, so
   adding gear is data work. All coordinates are bone-local (see rig.js).
   Dyes: primary = helmet and cape, secondary = tunic, trim = emblem, buckle and plume. */
'use strict';

RR.KnightArt = (function () {
  const S = RR.Shape, Pen = RR.Pen, Mx = RR.Mat, A = RR.Art, C = RR.Color;
  const INK = RR.INK;
  const METAL = { steel: '#a9aebb', iron: '#6a6976', dark: '#4a4955', bronze: '#bf8a4c', gold: '#e6b93c', copper: '#c27a52' };
  const SKIN = '#f6f0e6', SKIN_SH = '#d6cabb';
  const LEATHER = '#6e4a32', LEATHER_DK = '#4a3022';

  const detailLine = (ctx, m, cmds, col = INK, w = RR.LINE.detail) => Pen.strokeLocal(ctx, m, cmds, w, col);
  const fillL = (ctx, m, cmds, col) => Pen.fillLocal(ctx, m, cmds, col);
  const bolt = (ctx, m, x, y, r = 2.3) => Pen.dotLocal(ctx, m, x, y, r, INK);
  /** draw in a part's local space (line widths in local units) */
  function local(ctx, m, fn) { ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); fn(ctx); ctx.restore(); }

  /* ================================================================ HELMETS
     Head-local: origin at the neck pivot (the helmet's bottom rim), up = -y, the face looks
     toward +x in three-quarter view. Every helmet is a tall bucket variant with an ORIGINAL
     face opening (lancet, slot, Y-slot, shield, eye band, frog slit, coif, kettle, beak).
     Line language (user note: "sharp lines where they were needed"): domes and sides stay
     full and round, but every rim, cut-out, brim and crest ends in a crisp corner or point.
       face: the opening (skin shows through)   eyes: [nearX, nearY, farX, farY, size]
       mouth: [x, y, size] or null when covered   plume: [x, y, angle°] socket or null
       col: 'primary' (the knight's colour) or a fixed colour   front/back: decor shapes */
  const HELMETS = {};
  function helmet(id, def) { HELMETS[id] = Object.assign({ col: 'primary', shape: BOX, planes: BOX_PLANES, mouth: null, plume: null }, def); }
  /* the bucket: a tall can, about 1.35 times taller than wide (the classic big-helmet read).
     A flat crown with round shoulders, near-straight sides that flare a touch, and a straight
     rim with two sharp bottom corners. The face sits low, eyes about three quarters of the way
     down, under a tall forehead of plain colour. */
  /* every helmet ends in a straight chin line: a level rim between two sharp corners */
  const BOX = S.blob([[-42, -141], [6, -148], [46, -141], [54, -123], [55, -60], [57, 2, 1], [-53, 2, 1], [-52, -60], [-51, -123]], 0.16);
  const CAPSULE = S.blob([[-38, -141], [4, -149], [42, -139], [52, -110], [53, -48], [51, -10], [44, 3, 1], [-40, 3, 1], [-47, -10], [-50, -48], [-50, -110]], 0.17);
  /* the mail coif drapes to a level hem with sharp shoulder points */
  const COIF = S.blob([[-34, -134], [4, -143], [40, -133], [51, -102], [53, -48], [59, 3, 1], [-56, 3, 1], [-50, -48], [-48, -102]], 0.17);
  /* The can's planes (the reference look: a box seen from a little above, in three-quarter
     view). The back cheek is a SIDE plane in shadow with one crisp edge where it turns into
     the front; the lid shows as a lit TOP plane above a shallow arc; the front plane carries
     the face. Markings wrap round: any part of an opening that crosses onto the side plane
     takes the shadow tone. Both are clipped to the helmet, so outer points sit past it.
       lid: the arc of the lid's front edge, back to front   edge: [x at top, x at the chin, bow] */
  function planes(lid, edge) {
    const [et, eb, bow] = edge, a = lid[0], z = lid[lid.length - 1];
    return {
      top: S.blob([[-150, a[1] + 4, 1], ...lid, [150, z[1] + 4, 1], [150, -240, 1], [-150, -240, 1]], 0.2),
      side: S.blob([[-150, 40, 1], [eb, 40, 1], [(et + eb) / 2 - (bow || 0), -60], [et, -150, 1], [-150, -150, 1]], 0.25),
    };
  }
  const BOX_PLANES = planes([[-53, -121], [-34, -131], [-4, -136], [26, -136], [48, -130], [57, -121]], [-20, -22, 0]);
  const CAPSULE_PLANES = planes([[-51, -114], [-32, -128], [0, -135], [30, -133], [49, -122], [55, -110]], [-21, -24, 3]);
  const COIF_PLANES = planes([[-50, -106], [-32, -121], [0, -128], [30, -126], [47, -114], [54, -102]], [-20, -23, 3]);
  /* hand-inked interior line: a filled stroke that tapers to sharp ends */
  const ink = (pts, w = 3.6, s = 0.3, e = 0.3) => S.taper(pts, w, { start: s, end: e });
  function mail(ctx, m, col) {
    local(ctx, m, c => {
      c.beginPath();
      for (let y = -138, r = 0; y < 8; y += 9, r++) {
        for (let x = -52 + (r % 2) * 5; x < 56; x += 10) { c.moveTo(x - 4, y); c.quadraticCurveTo(x, y + 4.5, x + 4, y); }
      }
      c.lineWidth = 1.7; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
    });
  }
  /* the visor pivot boss: a round knob on the cheek at eye height that breaks the silhouette */
  const BOSS = S.ellipse(-50, -38, 9, 11);

  helmet('bucket', {
    name: 'Bucket Helm',
    // a barbute T: the face fills the low front of the can down to the rim, and a sight slot
    // rises out of it to a lancet point (sharp at the tip, square at the shoulders)
    // the T's low band wraps all the way round the cheek to the back edge (in the side plane's
    // shadow), with the pivot boss sitting on it
    face: S.poly([[-70, 8], [-70, -50], [-18, -55], [12, -64], [12, -98], [21, -112], [30, -98], [30, -64], [51, -56], [53, 8]]),
    eyes: [37, -36, 3, -36, 1.42], mouth: [21, -16, 1], plume: [-6, -145, -100],
    front: [{ cmds: BOSS, col: 'primaryDark', z: 0.5 }],
  });

  helmet('sallet', {
    name: 'Round Sallet',
    shape: S.blob([[-38, -140], [6, -148], [42, -138], [52, -110], [53, -50], [57, 2, 1], [-30, 4], [-82, 12, 1], [-60, -12], [-51, -52], [-48, -112]], 0.16),
    planes: CAPSULE_PLANES,
    // the vision slit: a straight brow edge, the front end raked back to a sharp upper corner,
    // the back end running round the side of the bowl
    face: S.poly([[-34, -56], [50, -55], [41, -25], [-34, -27]]),
    eyes: [31, -40, 8, -40, 1.1], plume: [-10, -145, -104],
    front: [{ cmds: S.ellipse(-46, -44, 8, 10), col: 'primaryDark', z: 0.5 }],
    detail(ctx, m) {
      fillL(ctx, m, this._brow, INK); fillL(ctx, m, this._tail, INK);
      bolt(ctx, m, -36, -40); bolt(ctx, m, 44, -12);
    },
    _brow: ink([[-48, -65], [0, -70], [52, -63]], 3.6, 0.15, 0.2),
    _tail: ink([[-50, -26], [-58, -10], [-74, 7]], 3.4, 0.2, 0.4),
  });

  helmet('hornet', {
    name: 'Hornet Helm',
    face: S.poly([[-14, -58], [-2, -72], [20, -50], [42, -72], [54, -58], [28, -32], [28, -6], [12, -6], [12, -32]]),
    eyes: [38, -55, 2, -55, 0.98], mouth: [20, -17, 0.75], plume: [2, -147, -98],
    back: [{ cmds: S.svg('M -30 -120 C -44 -138 -50 -158 -44 -180 C -61 -160 -67 -134 -48 -112 Z'), col: 'bone', z: -1 }],
    front: [{ cmds: S.svg('M 34 -124 C 46 -142 50 -162 44 -182 C 61 -164 67 -138 50 -116 Z'), col: 'bone', z: 1 }],
    detail(ctx, m, sk) {
      fillL(ctx, m, this._ridgeHi, C.shade(sk.helmCol).light); fillL(ctx, m, this._seam, INK);
      bolt(ctx, m, -38, -30); bolt(ctx, m, -38, -12);
    },
    _seam: ink([[14, -146], [17, -100], [20, -54]], 3.6, 0.12, 0.1),
    _ridgeHi: ink([[8, -142], [10, -100], [13, -64]], 3.2, 0.2, 0.5),
  });

  helmet('burgonet', {
    name: 'Ridgeback Burgonet',
    // a square brow and cheeks that cut in to a narrow chin
    face: S.poly([[-6, -64], [46, -64], [46, -28], [34, -6], [6, -6], [-6, -28]]),
    eyes: [32, -42, 9, -42, 1.1], mouth: [20, -19, 0.9], plume: [6, -178, -94],
    back: [{ cmds: S.blob([[-38, -128], [-28, -162], [0, -180], [30, -174], [52, -166, 1], [42, -132]], 0.18), col: 'primaryDark', z: -1 }],
    front: [{ cmds: S.blob([[-14, -78, 1], [30, -80], [84, -69, 1], [44, -61], [-14, -63, 1]], 0.15), col: 'primaryDark', z: 1 }],
    detail(ctx, m) { for (const y of [-52, -32, -12]) bolt(ctx, m, -38, y); },
  });

  helmet('snout', {
    name: 'Snoutface Bascinet',
    face: S.poly([[-36, -67], [44, -66], [49, -56], [44, -46], [-36, -47]]),
    eyes: [31, -56, 9, -56, 0.98], plume: [-8, -145, -100],
    front: [{ cmds: S.blob([[6, -43, 1], [44, -48], [96, -27, 1], [46, 1], [8, -6, 1]], 0.2), col: 'primary', z: 1, holes: [[56, -28], [67, -24], [58, -17], [69, -13]], ridge: ink([[14, -30], [52, -32], [90, -27]], 3, 0.1, 0.5) }],
    detail(ctx, m) { bolt(ctx, m, -36, -48); bolt(ctx, m, -36, -24); },
  });

  helmet('frog', {
    name: 'Froggmouth',
    shape: S.blob([[-38, -141], [6, -149], [42, -139], [54, -120], [84, -92, 1], [68, -58], [57, 2, 1], [-53, 2, 1], [-51, -50], [-50, -110]], 0.16),
    face: S.poly([[-32, -120], [60, -119], [67, -112], [60, -105], [-32, -106]]),
    eyes: [40, -111, 18, -111, 0.92], plume: [-20, -139, -110],
    detail(ctx, m) {
      fillL(ctx, m, this._jaw, INK);
      for (const [x, y] of [[-38, -46], [-36, -24], [-12, -70]]) bolt(ctx, m, x, y);
    },
    _jaw: ink([[-49, -80], [0, -94], [68, -96]], 3.8, 0.15, 0.1),
  });

  helmet('crown', {
    name: 'Tin Crown', col: METAL.steel, shape: COIF, planes: COIF_PLANES,
    face: S.svg('M -8 -48 C -8 -70 6 -80 19 -80 C 32 -80 46 -70 46 -48 C 46 -24 34 -8 19 -6 C 4 -8 -8 -24 -8 -48 Z'),
    eyes: [31, -44, 8, -44, 1.08], mouth: [19, -21, 0.95],
    front: [{ cmds: S.poly([[-34, -124], [-38, -162], [-20, -144], [-4, -170], [12, -146], [28, -170], [40, -144], [52, -162], [48, -124]]), col: 'trim', z: 1, gems: [[-4, -138], [28, -138]] }],
    detail(ctx, m, sk) { mail(ctx, m, C.shade(sk.h.col).shadow); },
  });

  helmet('kettle', {
    name: 'Kettle Brim', col: METAL.iron, shape: COIF, planes: COIF_PLANES,
    face: S.svg('M -9 -44 C -9 -62 5 -70 18 -70 C 31 -70 45 -62 45 -44 C 45 -24 33 -8 18 -6 C 3 -8 -9 -24 -9 -44 Z'),
    eyes: [30, -42, 7, -42, 1.08], mouth: [18, -20, 0.95], plume: [6, -154, -96],
    front: [
      { cmds: S.blob([[-42, -84, 1], [-36, -128], [6, -154], [44, -128], [50, -84, 1]], 0.2), col: 'primary', z: 0.5 },
      { cmds: S.blob([[-86, -82, 1], [-42, -94], [54, -94], [98, -82, 1], [54, -73], [-42, -73]], 0.22), col: 'primaryDark', z: 0.6 },
    ],
    detail(ctx, m, sk) { mail(ctx, m, C.shade(sk.h.col).shadow); },
  });

  helmet('clucker', {
    name: 'Clucker Cap', col: '#f4f1ea', shape: CAPSULE, planes: CAPSULE_PLANES,
    // a mascot hood: the face peers out of the bird's gaping beak
    face: S.blob([[-6, -62, 1], [50, -62, 1], [52, -40], [48, -20, 1], [-4, -20, 1], [-8, -40]], 0.12),
    eyes: [33, -44, 6, -44, 1.15], mouth: [19, -28, 0.85],
    back: [{ cmds: S.svg('M -30 -136 C -42 -156 -22 -168 -14 -150 C -12 -174 14 -176 10 -150 C 22 -168 44 -158 32 -134 Z'), col: '#e2413a', z: -1 }],
    front: [
      { cmds: S.blob([[-10, -60, 1], [40, -62], [94, -54, 1], [70, -72], [42, -87], [-4, -82]], 0.16), col: '#f5b52e', z: 1, ridge: ink([[2, -74], [44, -74], [84, -58]], 2.6, 0.2, 0.7) },
      { cmds: S.blob([[-6, -22, 1], [40, -22], [68, -20, 1], [40, -11], [0, -12]], 0.16), col: '#e9a326', z: 1.1 },
      { cmds: S.blob([[38, -12], [54, -12], [58, 6], [48, 13], [38, 4]], 0.25), col: '#e2413a', z: 1.05 },
    ],
    detail(ctx, m) {
      Pen.dotLocal(ctx, m, 32, -108, 6.4, INK); Pen.dotLocal(ctx, m, 30, -110, 1.9, '#ffffff');
      Pen.dotLocal(ctx, m, -4, -108, 4.8, INK);
      for (const y of [-118, -128]) detailLine(ctx, m, S.curve([[-44, y + 50], [-34, y + 55], [-22, y + 50]]), C.shade('#f4f1ea').shadow, 2.4);
    },
  });

  /* ================================================================= ARMORS
     Torso-local: origin at the hip, up = -y; the tunic's top tucks under the helmet rim.
     body: tunic colour ('secondary' = the tunic dye, or a material). limbs: LIMBS key. */
  const TUNIC = S.blob([[-22, -44], [0, -48], [22, -44], [29, -20], [31, 8, 1], [0, 12], [-30, 8, 1], [-28, -20]], 0.2);
  const BULKY = S.blob([[-27, -44], [0, -50], [27, -44], [34, -20], [36, 9, 1], [0, 14], [-35, 9, 1], [-33, -20]], 0.2);
  const LIMBS = {
    iron: { sleeve: '#6b6a77', gauntlet: '#56555f', hand: '#403f49', pants: '#5d5c68', greave: '#4f4e59', boot: '#383540', armL: [0.27, 0.77], legL: [0.72] },
    leather: { sleeve: '#7a5236', gauntlet: '#5e3e28', hand: '#4a3020', pants: '#5e4432', greave: '#4f3829', boot: '#3e2a1d', armL: null, legL: null },
    steel: { sleeve: '#8d8f9c', gauntlet: '#737582', hand: '#4a4955', pants: '#7d7f8c', greave: '#6a6c79', boot: '#43414d', armL: [0.27, 0.77], legL: [0.64, 0.82] },
    cinder: { sleeve: '#4e3431', gauntlet: '#3a2725', hand: '#2c1d1c', pants: '#45302c', greave: '#372522', boot: '#2a1c1a', armL: [0.77], legL: [0.72] },
    rime: { sleeve: '#7f9dbb', gauntlet: '#e6edf3', hand: '#d3dde8', pants: '#4f6b8f', greave: '#43597a', boot: '#3a4a63', armL: [0.77], legL: null },
    thicket: { sleeve: '#557a37', gauntlet: '#5e3e28', hand: '#4a3020', pants: '#435f2c', greave: '#384f25', boot: '#3e2a1d', armL: null, legL: null },
  };
  const ARMORS = {};
  function armor(id, def) { ARMORS[id] = Object.assign({ torso: TUNIC, body: 'secondary', limbs: 'iron', skirt: 'tabard', cap: 'cap', belt: true }, def); }

  armor('squire', {
    name: "Squire's Plate", weight: 'medium',
    detail(ctx, m, sk) {
      fillL(ctx, m, this._fold, C.shade(sk.bodyCol).shadow);
      A.emblem(ctx, m, sk.emblem, 6, -24, 19, sk.col.primary, null);
    },
    _fold: ink([[-16, -40], [-18, -24], [-14, -8]], 3, 0.3, 0.4),
  });
  armor('jerkin', {
    name: 'Patchwork Jerkin', weight: 'light', limbs: 'leather', cap: 'none',
    detail(ctx, m, sk) {
      fillL(ctx, m, this._patch, LEATHER); detailLine(ctx, m, this._patch);
      for (const s of this._stitch) detailLine(ctx, m, s, INK, 2);
      detailLine(ctx, m, this._lace, INK, 2.4);
      A.emblem(ctx, m, sk.emblem, 14, -30, 16, sk.col.primary, null);
    },
    _patch: S.poly([[-24, -32], [-10, -35], [-8, -20], [-22, -18]]),
    _stitch: [S.poly([[-26, -27], [-22, -27]], false), S.poly([[-12, -38], [-12, -33]], false), S.poly([[-6, -24], [-10, -24]], false)],
    _lace: S.poly([[0, -44], [8, -38], [0, -32], [8, -26], [0, -20], [8, -14]], false),
  });
  armor('bulwark', {
    name: 'Bulwark Plate', weight: 'heavy', torso: BULKY, body: METAL.steel, limbs: 'steel', skirt: 'plates', cap: 'big',
    detail(ctx, m, sk) {
      fillL(ctx, m, this._panel, sk.col.secondary); detailLine(ctx, m, this._panel);
      A.emblem(ctx, m, sk.emblem, 3, -26, 18, sk.col.primary, null);
      for (const l of this._bands) fillL(ctx, m, l, INK);
      for (const [x, y] of [[-26, -14], [28, -14]]) bolt(ctx, m, x, y);
    },
    _panel: S.poly([[-9, -42], [15, -42], [15, -14], [3, -6], [-9, -14]]),
    _bands: [ink([[-34, -18], [0, -12], [35, -18]], 3.2, 0.1, 0.1)],
  });
  armor('cinderhide', {
    name: 'Cinderhide Mail', weight: 'medium', limbs: 'cinder', cap: 'spiky',
    detail(ctx, m, sk) {
      fillL(ctx, m, this._mail, '#3e2a27');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const x = -20 + c * 13 + (r % 2) * 6, y = -40 + r * 10;
        detailLine(ctx, m, S.curve([[x - 6, y], [x, y + 6], [x + 6, y]]), '#f08a24', 2.2);
      }
      A.emblem(ctx, m, sk.emblem, 4, -14, 14, sk.col.trim, null);
    },
    _mail: S.blob([[-26, -46], [0, -50], [26, -46], [28, -16], [0, -10], [-27, -16]], 0.2),
  });
  armor('rimecoat', {
    name: 'Rimecoat', weight: 'light', limbs: 'rime', skirt: 'coat', cap: 'fur',
    detail(ctx, m, sk) {
      fillL(ctx, m, this._seam, INK);
      for (const y of [-34, -22, -10]) { Pen.dotLocal(ctx, m, 12, y, 3.4, INK); Pen.dotLocal(ctx, m, 12, y, 2.2, '#f5c531'); }
      A.emblem(ctx, m, sk.emblem, -10, -24, 14, sk.col.primary, null);
    },
    _seam: ink([[8, -46], [11, -24], [9, 8]], 3.2, 0.1, 0.2),
  });
  armor('thicket', {
    name: 'Thicket Garb', weight: 'light', limbs: 'thicket', skirt: 'leaves', cap: 'leaf',
    detail(ctx, m, sk) {
      for (const [x, y, r] of [[-16, -36], [12, -40, 0.3], [22, -22, 0.8], [-6, -16, -0.2]].map(v => [v[0], v[1], v[2] || -0.4])) {
        const leaf = S.xform(S.blob([[0, -8], [5, 0], [0, 8], [-5, 0]], 0.25), x, y, r);
        fillL(ctx, m, leaf, '#6f9f45'); detailLine(ctx, m, leaf, INK, 2);
      }
      A.emblem(ctx, m, sk.emblem, 4, -26, 14, sk.col.primary, null);
    },
  });

  /* shoulder caps sit where the arm leaves the body, just under the helmet rim. Plate caps are
     a domed couter with two sharp wing tips over a second lame; fur bristles; leaves point. */
  const CAPS = {
    cap: S.blob([[-13, 4, 1], [-11, -6], [0, -12], [11, -6], [13, 4, 1], [0, 0]], 0.2),
    big: S.blob([[-20, 5, 1], [-16, -10], [0, -18], [16, -10], [20, 5, 1], [0, 0]], 0.2),
    spiky: S.blob([[-14, 4, 1], [-12, -7], [-4, -12], [1, -29, 1], [6, -12], [13, -8], [15, 4, 1], [0, 0]], 0.18),
    fur: S.blob([[-17, 6, 1], [-16, -2], [-15, -7, 1], [-10, -6], [-7, -14, 1], [-3, -8], [2, -15, 1], [5, -8], [10, -12, 1], [12, -5], [17, -7, 1], [17, 6, 1], [0, 9]], 0.15),
    leaf: S.blob([[-14, 5, 1], [-7, -5], [0, -18, 1], [5, -5], [16, -9, 1], [12, 3], [0, 8]], 0.2),
  };
  const LAMES = {
    cap: S.blob([[-12, 10, 1], [-11, 1], [11, 1], [12, 10, 1], [0, 7]], 0.2),
    big: S.blob([[-18, 12, 1], [-16, 1], [16, 1], [18, 12, 1], [0, 9]], 0.2),
    spiky: S.blob([[-13, 10, 1], [-12, 1], [12, 1], [13, 10, 1], [0, 7]], 0.2),
  };
  const CAP_LINE = { cap: ink([[-8, -3], [0, -8], [8, -3]], 2.6), big: ink([[-12, -5], [0, -13], [12, -5]], 3), spiky: null };
  const CAP_COL = { fur: '#cbd6e0', leaf: '#557a37', spiky: '#6a6976' };

  /* ================================================================= SWORDS
     Weapon-local: grip at origin, blade along +x. Flat muted steel, no shine strips. */
  const SWORDS = {};
  function sword(id, def) { SWORDS[id] = def; }
  /* a faceted pommel (a flat hexagon nut) and a square-cut grip */
  const POMMEL = (cx, r) => S.poly([[cx + r, 0], [cx + r * 0.5, -r * 0.92], [cx - r * 0.5, -r * 0.92], [cx - r, 0], [cx - r * 0.5, r * 0.92], [cx + r * 0.5, r * 0.92]]);
  const GRIP = (x, w, h) => S.poly([[x, -h / 2], [x + w, -h / 2], [x + w, h / 2], [x, h / 2]]);
  function bladeShape(len, w, tip, base = 12) {
    return S.poly([[base, -w / 2], [len - tip, -w / 2], [len, 0], [len - tip, w / 2], [base, w / 2]]);
  }
  sword('reliable', {
    name: "Ol' Reliable", cls: 'broad', len: 106, metal: METAL.steel, grip: LEATHER, guard: METAL.bronze,
    blade: bladeShape(106, 15, 15), fuller: S.taper([[18, 0], [60, 0], [88, 0]], 3, { start: 0.05, end: 0.4 }),
    guardShape: S.poly([[5, -20], [15, -23], [12, 0], [15, 23], [5, 20], [8, 0]]),
    pommel: POMMEL(-18, 6.6), gripShape: GRIP(-13, 20, 9),
  });
  sword('hearthcleaver', {
    name: 'Hearthcleaver', cls: 'broad', len: 104, metal: METAL.dark, grip: '#3b2a2a', guard: '#d9792a', glow: '#ff9a3c',
    blade: S.poly([[12, -7], [74, -11], [96, -12], [104, 2], [92, 10], [12, 8]]), fuller: S.taper([[18, 0], [50, -1], [80, -2]], 3, { start: 0.05, end: 0.5 }),
    guardShape: S.poly([[5, -16], [15, -22], [12, 0], [15, 22], [5, 16], [9, 0]]),
    pommel: POMMEL(-18, 6.4), gripShape: GRIP(-13, 20, 9), ember: true,
  });
  sword('squall', {
    name: 'Squall Gladius', cls: 'broad', len: 98, metal: '#aebbd2', grip: '#2f4f8f', guard: METAL.gold, glow: '#9fe8ff',
    blade: S.poly([[12, -8], [70, -8], [86, -10], [98, 0], [86, 10], [70, 8], [12, 8]]), fuller: S.taper([[18, 0], [56, 0], [82, 0]], 3, { start: 0.05, end: 0.4 }),
    guardShape: S.poly([[5, -14], [17, -21], [11, 0], [17, 21], [5, 14], [9, 0]]),
    pommel: S.poly([[-12, 0], [-18, -7], [-25, 0], [-18, 7]]), gripShape: GRIP(-13, 20, 9),
  });
  sword('plank', {
    name: 'Big Plank', cls: 'great', len: 150, metal: '#a57b4a', grip: LEATHER_DK, guard: METAL.iron, wood: true,
    blade: S.poly([[14, -11], [138, -12], [152, -4], [150, 10], [14, 11]]), fuller: null,
    guardShape: S.poly([[7, -23], [17, -23], [17, 23], [7, 23]]),
    pommel: POMMEL(-27, 7.8), gripShape: GRIP(-22, 30, 11), nails: [[40, -5], [90, 4], [128, -3]],
  });
  sword('glacierslab', {
    name: 'Glacierslab', cls: 'great', len: 156, metal: '#a6cfe0', grip: '#3a5a8a', guard: '#d6e6ef', glow: '#bff4ff',
    blade: S.poly([[14, -12], [120, -15], [146, -10], [158, 0], [146, 12], [120, 15], [14, 12]]), fuller: S.taper([[22, 0], [90, 0], [136, 0]], 3.5, { start: 0.05, end: 0.4 }),
    guardShape: S.poly([[7, -24], [19, -31], [15, 0], [19, 31], [7, 24], [11, 0]]),
    pommel: S.poly([[-22, 0], [-28, -9], [-35, 0], [-28, 9]]), gripShape: GRIP(-22, 30, 11),
  });
  sword('doorbuster', {
    name: 'Doorbuster', cls: 'great', len: 148, metal: METAL.iron, grip: LEATHER, guard: METAL.bronze,
    blade: S.poly([[14, -13], [130, -16], [150, -16], [150, 16], [130, 16], [14, 13]]), fuller: S.taper([[22, 0], [80, 0], [128, 0]], 3.5, { start: 0.05, end: 0.2 }),
    guardShape: S.poly([[6, -27], [18, -24], [18, 24], [6, 27]]),
    pommel: S.poly([[-21, -7], [-33, -7], [-33, 7], [-21, 7]]), gripShape: GRIP(-22, 30, 11), nails: [[60, -8], [60, 8], [118, -9], [118, 9]],
  });
  sword('needlenose', {
    name: 'Needlenose', cls: 'rapier', len: 128, metal: '#c3c8d3', grip: '#5a2f5c', guard: METAL.gold,
    blade: S.poly([[10, -3.4], [118, -2.2], [130, 0], [118, 2.2], [10, 3.4]]), fuller: null,
    guardShape: S.svg('M 4 -14 C 16 -20 18 -6 10 -2 L 10 2 C 18 6 16 20 4 14 C 10 8 10 -8 4 -14 Z'),
    pommel: POMMEL(-15, 5.2), gripShape: GRIP(-11, 15, 7.6), bell: S.ellipse(6, 0, 4, 13),
  });
  sword('waspwhisker', {
    name: 'Waspwhisker', cls: 'rapier', len: 124, metal: '#cfc58a', grip: '#2f2f2f', guard: '#d9a92c', glow: '#b6ff6a',
    blade: S.poly([[10, -3.6], [60, -3], [70, -5], [80, -3], [116, -2.2], [126, 0], [116, 2.2], [10, 3.6]]), fuller: null,
    guardShape: S.svg('M 4 -14 C 16 -20 18 -6 10 -2 L 10 2 C 18 6 16 20 4 14 C 10 8 10 -8 4 -14 Z'),
    pommel: POMMEL(-15, 5.2), gripShape: GRIP(-11, 15, 7.6), bell: S.ellipse(6, 0, 4, 12), stripes: true,
  });
  sword('nightpin', {
    name: 'Nightpin', cls: 'rapier', len: 132, metal: '#8a83b4', grip: '#1f1a2e', guard: '#5d46b0', glow: '#c39bff',
    blade: S.poly([[10, -3.4], [122, -2.2], [134, 0], [122, 2.2], [10, 3.4]]), fuller: null,
    guardShape: S.svg('M 4 -16 C 20 -18 20 -4 10 -2 L 10 2 C 20 4 20 18 4 16 C 12 8 12 -8 4 -16 Z'),
    pommel: S.poly([[-11, 0], [-16, -6.5], [-22, 0], [-16, 6.5]]), gripShape: GRIP(-11, 15, 7.6), bell: S.ellipse(6, 0, 4.5, 14),
  });

  /* ================================================================ SHIELDS
     Shield-local: centred on the back hand, upright, foreshortened. face: 'primary' or a
     material; rim: the border colour; the emblem is painted in trim. */
  const SHIELDS = {};
  SHIELDS.kite = { name: 'Kite Shield', shape: S.xform(S.blob([[-22, -31, 1], [0, -34], [22, -31, 1], [22, -6], [12, 17], [0, 35, 1], [-12, 17], [-22, -6]], 0.17), 5, 2, 0, 0.8, 1), rim: METAL.iron, face: 'primary', em: [5, -5, 20] };
  SHIELDS.buckler = { name: 'Pan Buckler', shape: S.xform(S.circle(0, 0, 25), 5, 0, 0, 0.82, 1), rim: METAL.iron, face: 'primary', em: [5, 0, 17], boss: true };
  SHIELDS.door = { name: 'Door Slab', shape: S.xform(S.poly([[-25, -37], [25, -37], [25, 37], [-25, 37]]), 5, 3, 0, 0.78, 1), rim: '#7a5434', face: '#946a42', em: [5, -2, 20], planks: true };

  /* ============================================================ CAPES/PLUMES
     Capes take the primary dye, plumes the trim dye. anchor: torso-local. */
  const CAPES = {
    none: null,
    short: { name: 'Short Cape', lens: [15, 15, 15], rest: [96, 4, 4], w: [13, 15, 17, 18], end: 'notch', anchor: [-16, -40] },
    scarf: { name: 'Long Scarf', lens: [12, 14, 14, 13, 12], rest: [170, 10, 10, 8, 6], w: [6.5, 6.5, 6.5, 6, 5.5, 5], end: 'zig', anchor: [-2, -44], scarf: true },
    tattered: { name: 'Tattered Cloak', lens: [17, 17, 17, 15], rest: [98, 3, 3, 3], w: [14, 16, 19, 21, 22], end: 'zig', anchor: [-16, -42] },
  };
  const PLUMES = {
    none: null,
    tall: { name: 'Tall Plume', lens: [18, 20, 20, 16], rest: [0, -20, -24, -24], w: [5.5, 11, 13, 11, 4], end: 'point' },
    brush: { name: 'Brush Crest', lens: [13, 13, 13, 13], rest: [0, 34, 32, 30], w: [7, 10, 10, 9, 6], end: 'flat', crest: true },
    quills: { name: 'Twin Quills', lens: [20, 22, 18], rest: [0, -12, -16], w: [3, 6, 6, 2], end: 'point', twin: true },
  };

  /* ================================================================== BUILD
     The classic proportions: short legs and arms, a small body, the helmet nearly three fifths
     of the height. poseK shrinks clip offsets (keyed for a longer body) to fit. */
  /* The camera (the reference look): three-quarter view from a little above, so the body
     squares up to the viewer. The near (sword) arm hangs from the BACK edge of a wide chest
     under a big pauldron; as the arm swings forward the chest turns a little and the shoulder
     eases toward shFXr (a short way: it never slides across the chest); the far (shield)
     arm hangs from the front edge, behind the chest, and holds the shield out in front.
     Feet planted apart. */
  const DIMS = {
    hipY: -54, legFX: 8, legFY: 2, legBX: -8, legBY: 0, thigh: 22, shin: 22, ankleH: 12, footFX: 14, footBX: -13, footBY: -2,
    neckX: 2, neckY: -50, shFX: -34, shFXr: -14, shFY: -40, shFYr: -38, shBX: 16, shBY: -41, upper: 17, fore: 15, armW: 20, legW: 19, handR: 14, handOff: 5,
    headCX: 3, headCY: -74, headRX: 45, headRY: 66, headS: 0.9, headW: 1.05, nrK: 0.6, poseK: 0.76, torsoW: 1.36,
  };
  const BUILDS = {
    standard: {},
    stocky: { torsoW: 1.48, torsoH: 0.94, headW: 1.11, thigh: 19, shin: 19, hipY: -47, legW: 21, armW: 22, footFX: 13, footBX: -12, poseK: 0.68 },
    lanky: { torsoW: 1.22, torsoH: 1.08, headW: 1.0, thigh: 26, shin: 26, hipY: -62, upper: 19, fore: 17, legW: 16, armW: 17, poseK: 0.84 },
  };

  /** Build a skin from a loadout:
      { helmet, armor, sword, shield, cape, plume, dyes:{primary,secondary,trim}, eyes, emblem, build } */
  function build(lo) {
    const h = HELMETS[lo.helmet] || HELMETS.bucket, ar = ARMORS[lo.armor] || ARMORS.squire;
    const sw = SWORDS[lo.sword] || SWORDS.reliable, shd = SHIELDS[lo.shield] || SHIELDS.kite;
    const dy = lo.dyes || {};
    const col = { primary: dy.primary || '#c9372f', secondary: dy.secondary || '#e6dfcf', trim: dy.trim || '#e2b23a', bone: '#efe6d2' };
    col.primaryDark = C.adjust(col.primary, -0.12, -0.04);
    const b = BUILDS[lo.build] || BUILDS.standard;
    const dims = RR.Rig.makeDims(Object.assign({}, DIMS, b));
    const pick = v => (v === 'primary' ? col.primary : v === 'secondary' ? col.secondary : v === 'trim' ? col.trim : v);
    const limbs = LIMBS[ar.limbs] || LIMBS.iron, bodyCol = pick(ar.body);
    const skirtCol = ar.skirt === 'plates' ? METAL.steel : ar.skirt === 'leaves' ? '#557a37' : bodyCol;
    const capCol = CAP_COL[ar.cap] || (ar.cap === 'big' ? METAL.steel : C.adjust(limbs.sleeve, -0.03));
    return {
      lo, h, ar, sw, shd, col, dims, limbs,
      helmCol: pick(h.col), bodyCol, shieldFace: pick(shd.face),
      skirtCol, flapCol: C.adjust(skirtCol, -0.06),
      capCol, lameCol: C.adjust(capCol, -0.06),
      emblem: lo.emblem || 'chevron', eyes: lo.eyes || 'determined',
      cape: CAPES[lo.cape] || null, plume: h.plume ? (PLUMES[lo.plume] || null) : null,
      weight: ar.weight,
    };
  }

  /* per-entity soft-part state (chains). Call once per knight. */
  function makeSoft(sk) {
    const st = { cape: null, plume: null, plume2: null, skirt: RR.Spring.make(0), flap: RR.Spring.make(0), pouch: RR.Spring.make(0), capeData: null, plumeData: null };
    if (sk.cape) {
      st.cape = RR.Rig.makeChain(sk.cape.lens, sk.cape.rest, { k: sk.cape.scarf ? 0.05 : 0.07, damp: 0.86, grav: sk.cape.scarf ? 0.02 : 0.035, inertia: 0.006, stiffFalloff: 0.9, maxBend: (sk.cape.scarf ? 55 : 42) * Math.PI / 180 });
    }
    if (sk.plume) {
      // stiff and well damped: a soft plume rang at the walk's step rhythm and flopped flat
      const pc = { k: 0.5, damp: 0.62, grav: 0.004, inertia: 0.0018, stiffFalloff: 0.86, maxBend: (sk.plume.twin ? 38 : 28) * Math.PI / 180 };
      st.plume = RR.Rig.makeChain(sk.plume.lens, [sk.h.plume[2] + sk.plume.rest[0], ...sk.plume.rest.slice(1)], pc);
      if (sk.plume.twin) st.plume2 = RR.Rig.makeChain(sk.plume.lens, [sk.h.plume[2] - 22 + sk.plume.rest[0], ...sk.plume.rest.slice(1)], pc);
    }
    st.capeData = { emit: emitChain, fill: sk.col.primary, shadeK: 6, chain: st.cape, W: new Float64Array(8), n: 0, end: 'round', detail: capeDetail };
    st.plumeData = { emit: emitChain, fill: sk.col.trim, shadeK: 4, chain: st.plume, W: new Float64Array(8), n: 0, end: 'point', detail: plumeDetail };
    st.plumeData2 = { emit: emitChain, fill: sk.col.trim, shadeK: 4, chain: st.plume2, W: new Float64Array(8), n: 0, end: 'point', detail: plumeDetail };
    return st;
  }
  function emitChain(ctx, dx, dy, d) { A.ribbon(ctx, d.P, d.W, d.n, dx, dy, d.end, true); }
  function capeDetail(ctx, d, sh) {
    // one fold line down the cape
    const P = d.P, n = d.n;
    ctx.beginPath();
    for (let i = 1; i < n; i++) {
      const ax = P[(i - 1) * 2], ay = P[(i - 1) * 2 + 1], bx = P[i * 2], by = P[i * 2 + 1];
      let tx = bx - ax, ty = by - ay; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const w = d.W[i] * 0.25;
      if (i === 1) ctx.moveTo(ax - ty * d.W[0] * 0.25, ay + tx * d.W[0] * 0.25);
      ctx.lineTo(bx - ty * w, by + tx * w);
    }
    ctx.lineWidth = Pen.lw(RR.LINE.detail); ctx.strokeStyle = sh.dark; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function plumeDetail(ctx, d, sh) {
    // the quill: a smooth spine through the chain midpoints, fading out before the tip
    const P = d.P, n = d.n;
    ctx.beginPath(); ctx.moveTo(P[2], P[3]);
    for (let i = 2; i < n - 1; i++) ctx.quadraticCurveTo(P[i * 2], P[i * 2 + 1], (P[i * 2] + P[i * 2 + 2]) / 2, (P[i * 2 + 1] + P[i * 2 + 3]) / 2);
    ctx.lineWidth = Pen.lw(2.2); ctx.strokeStyle = sh.dark; ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /* advance soft parts one tick (after rig solve) */
  function stepSoft(R, sk, st) {
    const M = R.M;
    if (st.cape) {
      const a = sk.cape.anchor;
      RR.Rig.stepChain(st.cape, Mx.tx(M.torso, a[0], a[1]), Mx.ty(M.torso, a[0], a[1]), M.torsoU);
    }
    if (st.plume) {
      const pa = sk.h.plume;
      RR.Rig.stepChain(st.plume, Mx.tx(M.head, pa[0], pa[1]), Mx.ty(M.head, pa[0], pa[1]), M.head);
      if (st.plume2) RR.Rig.stepChain(st.plume2, Mx.tx(M.head, pa[0] - 8, pa[1] + 2), Mx.ty(M.head, pa[0] - 8, pa[1] + 2), M.head);
    }
    // skirt swings with hip velocity (in facing-local x)
    const hv = (M.hip[4] - (st._phx === undefined ? M.hip[4] : st._phx)) * R.face;
    st._phx = M.hip[4];
    RR.Spring.step(st.skirt, RR.M.clamp(-hv * 0.035, -0.5, 0.5), 0.2, 0.72);
    // rear flap trails a beat behind the front skirt; the pouch swings like a pendulum
    RR.Spring.step(st.flap, RR.M.clamp(-hv * 0.05, -0.6, 0.6), 0.1, 0.8);
    const vy = M.hip[5] - (st._phy === undefined ? M.hip[5] : st._phy); st._phy = M.hip[5];
    st.pouch.v += -hv * 0.012 + vy * 0.004;
    RR.Spring.step(st.pouch, 0, 0.09, 0.86);
  }

  /* ================================================================== DRAW
     o: { expr, lid, px, py, time, flash, alpha }
     Layers: cape 0 · flap 4 · far arm 5, hand 6, cap 6.5 · shield 7 (26 held out front, 45 raised) ·
     legs 10/14, boots 11/15 · pelvis 12.5 · tunic 20 · pouch 21.5 · belt 22 · skirt 23 ·
     plume 30 · scarf 31 · helmet 32 (decor ±) · sword 39 · front arm 40, cap 41, hand 42. */
  const tmp = Mx.make();
  const NO_SHEEN = { cuff: 0, bend: 0.85, sheen: false };
  function draw(DL, R, sk, st, o) {
    const M = R.M, p = R.pose, d = R.d, col = sk.col, I = RR.Rig.I, lb = sk.limbs;
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    const sc = R.scale;
    // ---- cape or scarf
    if (st.cape) {
      const a = sk.cape.anchor, cd = st.capeData;
      cd.P = RR.Rig.chainPoints(st.cape, Mx.tx(M.torso, a[0], a[1]), Mx.ty(M.torso, a[0], a[1]), alpha, sc);
      cd.n = st.cape.n + 1; for (let i = 0; i < cd.n; i++) cd.W[i] = sk.cape.w[i] * sc; cd.end = sk.cape.end;
      cd.fill = col.primary;
      DL.fn(sk.cape.scarf ? 31 : 0, M.torso, A.softPainter, cd);
    }
    // ---- far arm, hand and shoulder cap behind the chest; the shield comes round in front of
    // the body whenever the far hand is out past the chest (raised: in front of everything)
    const armB = R.armB;
    DL.tube(5, armB.ax, armB.ay, armB.jx, armB.jy, armB.bx, armB.by, d.armW * sc, lb.sleeve, lb.gauntlet, { cuff: 3 * sc, sheen: false, lames: lb.armL });
    A.hand(DL, 6, M.handB, lb.hand, { shade: 0.7 });
    shoulderCap(DL, 6.5, R, armB.shx + 2, d.shBY + 2, (p[I.ba1] - 20) * 0.004, 1.1, sk);
    drawShield(DL, p[I.shz] > 0.5 ? 45 : armB.hx > 12 ? 26 : 7, M.shield, sk);
    // ---- legs and boots
    const legB = R.legB, legF = R.legF;
    DL.tube(10, legB.ax, legB.ay, legB.jx, legB.jy, legB.bx, legB.by, d.legW * sc, lb.pants, lb.greave, NO_SHEEN).lames = lb.legL;
    A.smallBoot(DL, 11, M.bootB, lb.boot);
    DL.tube(14, legF.ax, legF.ay, legF.jx, legF.jy, legF.bx, legF.by, d.legW * sc, lb.pants, lb.greave, NO_SHEEN).lames = lb.legL;
    A.smallBoot(DL, 15, M.bootF, lb.boot);
    // ---- rear flap behind the legs, pelvis between them
    Mx.compose(tmp, M.hip, -12, -4, 0.12 + st.flap.x * 1.2, 1, 1 + Math.abs(st.flap.x) * 0.15);
    drawSkirt(DL, 4, tmp, sk, FLAPS, 0.6);
    DL.shape(12.5, M.hip, PELVIS, lb.pants, { shade: 0.8 });
    // ---- tunic, pouch, belt, skirt
    DL.shape(20, M.torso, sk.ar.torso, sk.bodyCol, { shade: 0.8, detail: tunicDetail, data: sk });
    Mx.compose(tmp, M.torso, -19, -6, 0.1 + st.pouch.x, 1, 1);
    DL.shape(21.5, tmp, POUCH, LEATHER, { shade: 0.8, detail: pouchDetail, data: sk });
    if (sk.ar.belt) DL.shape(22, M.torso, BELT, LEATHER_DK, { shade: 0.5, detail: beltDetail, data: sk });
    Mx.compose(tmp, M.hip, 1, -2, st.skirt.x, 1, 1 + Math.abs(st.skirt.x) * 0.1);
    drawSkirt(DL, 23, tmp, sk, SKIRTS, 0.8);
    // ---- plume (behind the helmet top)
    if (st.plume) {
      const pa = sk.h.plume, pd = st.plumeData;
      pd.P = RR.Rig.chainPoints(st.plume, Mx.tx(M.head, pa[0], pa[1]), Mx.ty(M.head, pa[0], pa[1]), alpha, sc);
      pd.n = st.plume.n + 1; for (let i = 0; i < pd.n; i++) pd.W[i] = sk.plume.w[i] * sc; pd.end = sk.plume.end; pd.fill = col.trim;
      DL.fn(30, M.head, A.softPainter, pd);
      if (st.plume2) {
        const pd2 = st.plumeData2;
        pd2.P = RR.Rig.chainPoints(st.plume2, Mx.tx(M.head, pa[0] - 8, pa[1] + 2), Mx.ty(M.head, pa[0] - 8, pa[1] + 2), alpha, sc);
        pd2.n = st.plume2.n + 1; for (let i = 0; i < pd2.n; i++) pd2.W[i] = sk.plume.w[i] * sc; pd2.end = 'point'; pd2.fill = col.trim;
        DL.fn(29.5, M.head, A.softPainter, pd2);
      }
    }
    // ---- helmet with its face, plus decor in front and behind
    const h = sk.h;
    if (h.back) decor(DL, h.back, M.head, sk);
    const head = DL.shape(32, M.head, h.shape, sk.helmCol, { shade: 0.32, detail: helmetDetail, data: o });
    head.skin = sk;
    if (h.front) decor(DL, h.front, M.head, sk);
    // ---- sword, front arm, front cap, front hand
    const wz = p[I.wz] || 0;
    // a blade standing upright would cross the tall face: tuck it behind the helmet instead,
    // the fist staying in front (reads as the sword held up beside the head)
    // (with hysteresis, so a blade hovering near the threshold never flickers across the face)
    const mw = M.weapon, up = -mw[1] / (Math.hypot(mw[0], mw[1]) || 1);
    st.tuck = st.tuck ? up > 0.74 : up > 0.84;
    drawSword(DL, 39 + (wz === 0 && st.tuck ? -10 : wz), M.weapon, sk.sw, o);
    const armF = R.armF;
    DL.tube(40 + wz, armF.ax, armF.ay, armF.jx, armF.jy, armF.bx, armF.by, d.armW * sc, lb.sleeve, lb.gauntlet, { cuff: 3 * sc, sheen: false, lames: lb.armL });
    // the near pauldron: big, on the back edge of the chest, riding the shoulder as it twists
    shoulderCap(DL, 41 + Math.max(0, wz), R, armF.shx - 1, armF.shy + 1 + 3 * armF.tw, (p[I.fa1] - 20) * 0.006, 1.45 - 0.1 * armF.tw, sk);
    A.hand(DL, 42 + wz, M.handF, lb.hand, { shade: 0.7 });
  }

  function decorCol(c, sk) {
    switch (c) {
      case 'primary': return sk.col.primary;
      case 'primaryDark': return sk.col.primaryDark;
      case 'secondary': return sk.col.secondary;
      case 'trim': return sk.col.trim;
      case 'bone': return sk.col.bone;
      default: return c;
    }
  }
  function decor(DL, list, m, sk) {
    for (const f of list) {
      const it = DL.shape(32 + f.z, m, f.cmds, decorCol(f.col, sk), { shade: 0.6 });
      if (f.holes || f.gems || f.ridge) { it.data = f; it.detail = decorDetail; }
    }
  }
  function decorDetail(ctx, it) {
    const f = it.data;
    if (f.ridge) fillL(ctx, it.m, f.ridge, INK);
    if (f.holes) for (const [x, y] of f.holes) Pen.dotLocal(ctx, it.m, x, y, 2.6, INK);
    if (f.gems) for (const [x, y] of f.gems) { Pen.dotLocal(ctx, it.m, x, y, 5.6, INK); Pen.dotLocal(ctx, it.m, x, y, 3.6, '#b8343c'); }
  }

  /* placed in torso units but drawn unstretched, so every build wears the same size cap */
  function shoulderCap(DL, z, R, x, y, rot, s, sk) {
    const kind = sk.ar.cap; if (!kind || kind === 'none') return;
    const d = R.d, p = R.pose, I = RR.Rig.I;
    Mx.compose(tmp, R.M.torsoU, x * d.torsoW * p[I.tsx], y * d.torsoH * p[I.tsy], rot, s, s);
    if (LAMES[kind]) DL.shape(z - 0.05, tmp, LAMES[kind], sk.lameCol, { shade: 0.6 });
    DL.shape(z, tmp, CAPS[kind], sk.capCol, { shade: 0.6, detail: kind === 'fur' ? furDetail : CAP_LINE[kind] ? capDetail : null, data: kind });
  }
  function capDetail(ctx, it) { fillL(ctx, it.m, CAP_LINE[it.data], it.sh.light); }
  const FUR_TUFTS = [ink([[-11, 0], [-8, 4], [-4, 1]], 2.4), ink([[1, -1], [4, 4], [8, 0]], 2.4)];
  function furDetail(ctx, it) { for (const t of FUR_TUFTS) fillL(ctx, it.m, t, '#97a6b6'); }


  const BELT = S.blob([[-31, -9, 1], [0, -6], [32, -10, 1], [32, -1, 1], [0, 3], [-31, 0, 1]], 0.15);
  const BUCKLE = S.poly([[11, -12], [23, -12], [23, 0], [11, 0]]);
  const BUCKLE_HOLE = S.poly([[14, -9], [20, -9], [20, -3], [14, -3]]);
  function beltDetail(ctx, it) { const sk = it.data; fillL(ctx, it.m, BUCKLE, sk.col.trim); detailLine(ctx, it.m, BUCKLE); fillL(ctx, it.m, BUCKLE_HOLE, LEATHER_DK); detailLine(ctx, it.m, BUCKLE_HOLE, INK, 2); }
  /* the chest is a box too: its near side turns away from the light, a plane of shadow down
     the back edge (under the near pauldron) */
  const TUNIC_SIDE = S.blob([[-80, 40, 1], [-17, 40, 1], [-19, -14], [-17, -70, 1], [-80, -70, 1]], 0.25);
  function tunicDetail(ctx, it) { const sk = it.data; fillL(ctx, it.m, TUNIC_SIDE, it.sh.shadow); sk.ar.detail(ctx, it.m, sk); }

  const SKIRTS = {
    tabard: S.blob([[-26, -3], [0, 0], [30, -4], [31, 8], [20, 14, 1], [10, 9], [0, 14, 1], [-10, 9], [-20, 13, 1], [-28, 5]], 0.12),
    plates: S.blob([[-28, -3], [0, 0], [32, -4], [34, 10, 1], [0, 14], [-30, 11, 1]], 0.14),
    coat: S.blob([[-28, -3], [0, 0], [30, -4], [34, 17, 1], [8, 21], [-18, 20], [-32, 14, 1]], 0.14),
    leaves: S.blob([[-26, -3], [0, 0], [30, -4], [33, 7], [26, 17, 1], [18, 10], [7, 19, 1], [-3, 10], [-14, 18, 1], [-23, 9], [-29, 14, 1]], 0.1),
  };
  const FLAPS = {
    tabard: S.blob([[-9, 0], [10, 0], [9, 18], [-2, 25, 1], [-10, 20]], 0.15),
    plates: S.blob([[-9, 0], [10, 0], [11, 17, 1], [-11, 18, 1]], 0.15),
    coat: S.blob([[-10, 0], [10, 0], [9, 25], [-3, 33, 1], [-12, 27]], 0.15),
    leaves: S.blob([[-9, 0], [10, 0], [7, 18, 1], [0, 13], [-5, 23, 1], [-10, 15]], 0.12),
  };
  const TABARD_TRIM = S.blob([[-26, -3], [0, 0], [30, -4], [30, 2], [0, 6], [-26, 3]], 0.14);
  const PLATE_SEAM = ink([[-29, 5], [0, 8], [33, 4]], 3, 0.1, 0.1);
  function drawSkirt(DL, z, m, sk, set, shade) {
    const kind = sk.ar.skirt || 'tabard';
    DL.shape(z, m, set[kind], set === FLAPS ? sk.flapCol : sk.skirtCol, {
      shade, data: sk,
      detail: set === FLAPS ? null : kind === 'plates' ? plateSeam : kind === 'tabard' ? tabardTrim : null,
    });
  }
  function plateSeam(ctx, it) { fillL(ctx, it.m, PLATE_SEAM, INK); }
  function tabardTrim(ctx, it) { fillL(ctx, it.m, TABARD_TRIM, C.shade(it.data.bodyCol).shadow); }
  const PELVIS = S.blob([[-18, -8], [0, -11], [19, -8], [21, 5], [5, 12], [-7, 12], [-19, 5]], 0.2);
  const POUCH = S.blob([[-8, 0, 1], [8, 0, 1], [9, 13, 1], [0, 15], [-9, 13, 1]], 0.2);
  const POUCH_FLAP = S.poly([[-9, -1], [9, -1], [8, 6], [0, 10], [-8, 6]]);
  const POUCH_SEAM = S.poly([[-8, 6], [0, 10], [8, 6]], false);
  function pouchDetail(ctx, it) { fillL(ctx, it.m, POUCH_FLAP, LEATHER_DK); detailLine(ctx, it.m, POUCH_SEAM); Pen.dotLocal(ctx, it.m, 0, 7, 2.3, it.data.col.trim); }

  /* --------------------------------------------------------------- the face
     The opening shows pale skin; the helmet rim casts a shadow band on its lit side;
     then the dot eyes and, only for strong expressions, a mouth. */
  const faceOpts = { expr: 0, lid: 0, px: 0, py: 0, style: 'determined', time: 0, skin: SKIN };
  function helmetDetail(ctx, it, ro) {
    const sk = it.skin, h = sk.h, m = it.m, o = it.data || {};
    const flash = ro && ro.flash > 0.5, pl = h.planes;
    // the planes go under every marking: side in shadow, then the lit lid over it
    if (pl && !flash) { fillL(ctx, m, pl.side, it.sh.shadow); fillL(ctx, m, pl.top, C.mix(it.sh.base, it.sh.light, 0.75)); }
    if (h.detail) h.detail.call(h, ctx, m, sk);
    // face opening: ink rim, skin fill, then work inside it
    ctx.beginPath(); Pen.emit(ctx, h.face, m);
    ctx.lineWidth = RR.LINE.part * 2 * Pen.ls; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = flash ? '#fff7ea' : SKIN_SH; ctx.fill();
    ctx.save(); ctx.clip();
    const k = 6 * Mx.scaleOf(m);
    ctx.beginPath(); Pen.emit(ctx, h.face, m, -RR.LIGHT.x * k, -RR.LIGHT.y * k);
    ctx.fillStyle = flash ? '#fff7ea' : SKIN; ctx.fill();
    // where the opening wraps round onto the side plane it sits in that plane's shadow
    if (pl && !flash) fillL(ctx, m, pl.side, SKIN_SH);
    const e = h.eyes, s = e[4];
    faceOpts.expr = o.expr | 0; faceOpts.lid = o.lid || 0; faceOpts.px = o.px || 0; faceOpts.py = o.py || 0;
    faceOpts.style = sk.eyes; faceOpts.time = o.time || 0;
    A.dotEye(ctx, m, e[2], e[3], s * 0.9, -1, faceOpts);
    A.dotEye(ctx, m, e[0], e[1], s, 1, faceOpts);
    if (h.mouth) A.mouth(ctx, m, h.mouth[0], h.mouth[1], h.mouth[2], faceOpts.expr);
    ctx.restore();
  }

  function drawSword(DL, z, m, sw) {
    DL.shape(z - 0.3, m, sw.pommel, sw.guard, { shade: 0.6 });
    DL.shape(z - 0.2, m, sw.gripShape, sw.grip, { shade: 0.6, detail: gripDetail });
    DL.shape(z - 0.1, m, sw.blade, sw.metal, { shade: 0.7, detail: bladeDetail, data: sw });
    DL.shape(z, m, sw.guardShape, sw.guard, { shade: 0.6 });
    if (sw.bell) DL.shape(z + 0.05, m, sw.bell, sw.guard, { shade: 0.6 });
  }
  /* a blade has two planes: the bevel below the spine sits in shadow */
  const BEVEL = S.poly([[-40, 0.4], [240, 0.4], [240, 40], [-40, 40]]);
  function bladeDetail(ctx, it) {
    const sw = it.data, sh = it.sh;
    if (!sw.wood) fillL(ctx, it.m, BEVEL, C.mix(sh.base, sh.shadow, 0.75));
    if (sw.fuller) fillL(ctx, it.m, sw.fuller, sh.shadow);
    if (sw.nails) for (const [x, y] of sw.nails) bolt(ctx, it.m, x, y, 2.4);
    if (sw.wood) detailLine(ctx, it.m, WOOD_GRAIN, sh.dark, 2.2);
    if (sw.stripes) for (const x of [30, 52, 74, 96]) fillL(ctx, it.m, S.rrect(x, -4, 6, 8, 1), '#2f2f2f');
    if (sw.ember) detailLine(ctx, it.m, EMBER_CRACK, '#f08a24', 2.4);
  }
  const WOOD_GRAIN = S.curve([[20, -3], [60, -5], [100, -2], [140, -4]]);
  const EMBER_CRACK = S.poly([[22, 1], [40, -3], [56, 2], [74, -4], [90, 0]], false);
  const GRIP_LINES = [S.poly([[-9, -4.5], [-5, 4.5]], false), S.poly([[-3, -4.5], [1, 4.5]], false)];
  function gripDetail(ctx, it) { for (const g of GRIP_LINES) detailLine(ctx, it.m, g, INK, 2); }

  function drawShield(DL, z, m, sk) {
    const sh = sk.shd;
    // its thickness: an edge band on the side that turns toward the camera
    Mx.compose(tmp, m, -5, 1, 0, 1, 1);
    DL.shape(z - 0.05, tmp, sh.shape, C.adjust(sh.rim, -0.12), { shade: 0.25 });
    DL.shape(z, m, sh.shape, sh.rim, { shade: 0.6 });
    if (!sh._inner) sh._inner = S.xform(sh.shape, sh.em[0] * 0.12, sh.em[1] * 0.12, 0, 0.8, 0.85);
    DL.shape(z + 0.1, m, sh._inner, sk.shieldFace, { shade: 0.7, detail: shieldDetail, data: sk });
  }
  const DOOR_BANDS = [-20, 22].map(y => S.poly([[-16, y - 3], [26, y - 3], [26, y + 3], [-16, y + 3]]));
  function shieldDetail(ctx, it) {
    const sk = it.data, sh = sk.shd;
    if (sh.planks) {
      for (const x of [-6, 8]) detailLine(ctx, it.m, S.poly([[x, -32], [x, 36]], false), C.shade(sk.shieldFace).dark, 2.2);
      for (const b of DOOR_BANDS) { fillL(ctx, it.m, b, METAL.iron); detailLine(ctx, it.m, b, INK, 2); }
    }
    A.emblem(ctx, it.m, sk.emblem, sh.em[0], sh.em[1], sh.em[2], sh.planks ? sk.col.primary : sk.col.trim, null);
    if (sh.boss) { Pen.dotLocal(ctx, it.m, 5, 0, 6.2, INK); Pen.dotLocal(ctx, it.m, 5, 0, 4.6, METAL.iron); }
  }

  const WEIGHT = { light: 0.9, medium: 1, heavy: 1.2 };
  /** a ready-to-animate knight puppet for a loadout */
  function puppet(lo) {
    const sk = build(lo);
    return RR.Puppet({ dims: sk.dims, skin: sk, soft: makeSoft(sk), draw, stepSoft, life: { weight: WEIGHT[sk.weight] || 1, leanK: 0.9, leanMax: 6 } });
  }
  /** runtime gear swap on a live puppet (keeps its animation state); returns the new skin */
  function reskin(pup, lo) {
    const sk = build(lo);
    pup.reskin({ dims: sk.dims, skin: sk, soft: makeSoft(sk), life: { weight: WEIGHT[sk.weight] || 1, leanK: 0.9, leanMax: 6 } });
    return sk;
  }

  return { HELMETS, ARMORS, SWORDS, SHIELDS, CAPES, PLUMES, BUILDS, METAL, SKIN, build, makeSoft, stepSoft, draw, drawSword, puppet, reskin };
})();

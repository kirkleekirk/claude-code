/* Rampart Rumble — knight puppet art.
   A knight = rig dims (build) + a "skin" built from the loadout (gear ids + dyes).
   Gear art lives in registries (HELMETS, ARMORS, SWORDS, SHIELDS, CAPES, PLUMES) so
   adding gear is data work. All coordinates are bone-local (see rig.js). */
'use strict';

RR.KnightArt = (function () {
  const S = RR.Shape, Pen = RR.Pen, Mx = RR.Mat, A = RR.Art, C = RR.Color;
  const INK = RR.INK;
  const METAL = { steel: '#b9c3d6', bronze: '#d99c52', iron: '#8c90a6', gold: '#ecc350', dark: '#6f6a86', copper: '#d0805a' };
  const LEATHER = '#7d4f31', LEATHER_DK = '#5f3a25';

  const detailLine = (ctx, m, cmds, col = INK, w = RR.LINE.detail) => Pen.strokeLocal(ctx, m, cmds, w, col);
  const fillL = (ctx, m, cmds, col) => Pen.fillLocal(ctx, m, cmds, col);
  const rivet = (ctx, m, x, y, r = 2.6) => { Pen.dotLocal(ctx, m, x, y, r + 1.1, INK); Pen.dotLocal(ctx, m, x - 0.6, y - 0.6, r * 0.55, '#ffffff'); };

  /* ================================================================ HELMETS
     Head-local: origin at neck pivot, head centre ≈ (5, -52). The face (visor) is on +x.
     eyes: [nearX, nearY, nearRx, nearRy, farX, farY, farRx, farRy] */
  const HELMETS = {};
  function helmet(id, def) { HELMETS[id] = def; }

  helmet('bucket', {
    name: 'Bucket Helm', metal: METAL.steel,
    shape: S.blob([[-28, -100], [5, -107], [36, -101], [52, -80], [56, -48], [53, -16], [40, -1], [8, 4], [-24, -1], [-41, -18], [-46, -50], [-43, -82]]),
    slit: S.blob([[-4, -63], [30, -67], [62, -65], [62, -37], [30, -35], [-4, -40]], 0.2),
    eyes: [40, -51, 8.6, 10.6, 16, -51, 7, 9.8],
    plume: [-6, -104, -100],
    detail(ctx, m, sk) {
      // centre rib above and below the slit (tapered hand-inked lines)
      fillL(ctx, m, this._rib1, INK); fillL(ctx, m, this._rib2, INK);
      detailLine(ctx, m, this._rim);
      for (const [x, y] of this._rivets) rivet(ctx, m, x, y);
      for (const [x, y] of this._holes) Pen.dotLocal(ctx, m, x, y, 2.4, INK);
    },
    _rib1: S.taper([[25, -103], [27, -86], [28, -68]], 3.4, { start: 0.25, end: 0.05 }),
    _rib2: S.taper([[28, -34], [27, -20], [24, -4]], 3.2, { start: 0.05, end: 0.3 }),
    _rim: S.curve([[-40, -20], [-20, -12], [10, -9], [38, -12], [52, -20]]),
    _rivets: [[-32, -22], [-10, -16], [42, -22]],
    _holes: [[42, -29], [48, -26], [43, -22]],
  });

  helmet('sallet', {
    name: 'Round Sallet', metal: METAL.steel,
    shape: S.blob([[-30, -98], [8, -108], [42, -98], [56, -66], [57, -36], [50, -12], [34, 0], [8, 3], [-30, 2], [-62, 6, 1], [-50, -14], [-46, -52]]),
    slit: S.blob([[0, -62], [32, -64], [62, -61], [62, -42], [32, -40], [0, -44]], 0.2),
    eyes: [40, -52, 7.6, 9, 17, -52, 6.2, 8.4],
    plume: [-10, -104, -105],
    detail(ctx, m) {
      detailLine(ctx, m, this._ridge);
      detailLine(ctx, m, this._brow);
      for (const [x, y] of this._rivets) rivet(ctx, m, x, y);
    },
    _ridge: S.curve([[-46, -30], [-30, -88], [8, -106]]),
    _brow: S.curve([[-6, -70], [30, -74], [62, -70]]),
    _rivets: [[-38, -14], [-52, 0], [48, -24]],
  });

  helmet('hornet', {
    name: 'Hornet Helm', metal: METAL.iron,
    shape: S.blob([[-30, -96], [6, -106], [40, -98], [55, -70], [56, -40], [50, -12], [32, 1], [4, 4], [-26, 0], [-42, -18], [-46, -54]]),
    slit: S.blob([[-2, -64], [32, -68], [62, -64], [62, -40], [32, -37], [-2, -42]], 0.2),
    eyes: [40, -52, 7.4, 9.2, 17, -52, 6, 8.6],
    plume: [-12, -100, -110],
    front: [
      { cmds: S.svg('M 26 -92 C 40 -110 52 -126 50 -146 C 62 -128 60 -104 42 -84 Z'), col: 'bone', z: 1 },
    ],
    back: [
      { cmds: S.svg('M -22 -92 C -36 -112 -42 -130 -36 -150 C -54 -130 -52 -104 -34 -84 Z'), col: 'bone', z: -1 },
    ],
    detail(ctx, m) {
      for (const y of [-80, -26]) detailLine(ctx, m, S.curve([[-44, y + 6], [6, y], [55, y + 4]]));
      for (const [x, y] of [[-30, -76], [-6, -80], [44, -76]]) rivet(ctx, m, x, y, 2.2);
    },
  });

  helmet('burgonet', {
    name: 'Ridgeback Burgonet', metal: METAL.bronze,
    shape: S.blob([[-34, -94], [4, -104], [40, -96], [56, -68], [56, -38], [48, -12], [30, 0], [2, 4], [-30, 0], [-50, -8], [-48, -52]]),
    slit: S.blob([[2, -62], [32, -65], [62, -62], [62, -39], [32, -36], [2, -41]], 0.2),
    eyes: [41, -51, 7.4, 9.2, 18, -51, 6.1, 8.6],
    plume: [6, -128, -96],
    front: [
      { cmds: S.svg('M -30 -96 C -20 -126 20 -138 44 -108 C 30 -112 8 -112 -8 -100 Z'), col: 'trim', z: 1 },
    ],
    detail(ctx, m) {
      detailLine(ctx, m, S.curve([[-48, -46], [-20, -40], [14, -38]]));
      for (const [x, y] of [[-36, -40], [-14, -36]]) rivet(ctx, m, x, y, 2.2);
    },
  });

  helmet('snout', {
    name: 'Snoutface Bascinet', metal: METAL.steel,
    shape: S.blob([[-30, -98], [4, -110], [34, -100], [50, -76], [60, -60], [84, -48, 1], [60, -30], [48, -10], [28, 0], [0, 4], [-28, -2], [-44, -22], [-46, -58]]),
    slit: S.blob([[-2, -66], [26, -69], [52, -67], [52, -49], [26, -47], [-2, -50]], 0.2),
    eyes: [36, -58, 7, 8.2, 14, -58, 5.8, 7.6],
    plume: [-8, -106, -100],
    detail(ctx, m) {
      detailLine(ctx, m, S.curve([[50, -42], [64, -46], [82, -48]]));
      for (const [x, y] of [[54, -36], [62, -39], [56, -31], [64, -34], [70, -42]]) Pen.dotLocal(ctx, m, x, y, 2.1, INK);
      detailLine(ctx, m, S.curve([[-42, -24], [0, -14], [44, -18]]));
    },
  });

  helmet('frog', {
    name: 'Froggmouth', metal: METAL.iron,
    shape: S.blob([[-40, -84], [-8, -100], [30, -100], [58, -86], [66, -62], [60, -40], [52, -14], [30, 0], [0, 4], [-30, 0], [-48, -24], [-50, -60]]),
    slit: S.blob([[6, -72], [40, -76], [70, -70], [70, -58], [40, -56], [6, -60]], 0.25),
    eyes: [44, -66, 7, 5.6, 22, -66, 5.8, 5.2],
    plume: [-20, -94, -110],
    detail(ctx, m) {
      detailLine(ctx, m, S.curve([[-46, -50], [6, -44], [64, -46]]));
      detailLine(ctx, m, S.curve([[-30, -94], [-34, -60], [-30, -20]]));
      for (const [x, y] of [[-24, -84], [-26, -36], [56, -30]]) rivet(ctx, m, x, y, 2.3);
    },
  });

  helmet('crown', {
    name: 'Tin Crown', metal: METAL.steel,
    shape: S.blob([[-28, -100], [5, -106], [36, -101], [52, -80], [56, -48], [53, -16], [40, -1], [8, 4], [-24, -1], [-41, -18], [-46, -50], [-43, -82]]),
    slit: S.blob([[-4, -62], [30, -66], [62, -64], [62, -37], [30, -35], [-4, -40]], 0.2),
    eyes: [40, -51, 7.6, 9.6, 16.5, -51, 6.2, 8.8],
    plume: null,
    front: [
      { cmds: S.poly([[-30, -98], [-34, -128], [-18, -112], [-4, -134], [10, -112], [26, -134], [36, -110], [46, -126], [42, -96], [8, -104]]), col: 'gold', z: 1, gem: [[-4, -118], [26, -118]] },
    ],
    detail(ctx, m) { detailLine(ctx, m, S.curve([[-40, -20], [-20, -12], [10, -9], [38, -12], [52, -20]])); },
  });

  helmet('kettle', {
    name: 'Kettle Brim', metal: METAL.iron,
    shape: S.blob([[-26, -104], [8, -110], [38, -102], [52, -80], [54, -48], [50, -16], [38, -1], [8, 4], [-24, -1], [-40, -18], [-44, -50], [-40, -84]]),
    slit: S.blob([[-2, -60], [30, -63], [60, -61], [60, -38], [30, -35], [-2, -39]], 0.2),
    eyes: [39, -50, 7.4, 9.2, 16, -50, 6, 8.5],
    plume: [10, -108, -92],
    front: [
      { cmds: S.blob([[-66, -70], [-30, -82], [10, -86], [52, -82], [86, -68, 1], [50, -64], [8, -66], [-34, -63], [-70, -60, 1]], 0.16), col: 'metal', z: 1 },
    ],
    detail(ctx, m) { detailLine(ctx, m, S.curve([[-40, -20], [8, -10], [50, -20]])); },
  });

  helmet('clucker', {
    name: 'Clucker Cap', metal: '#f3efe6',
    shape: S.blob([[-30, -96], [4, -106], [38, -98], [54, -72], [56, -40], [50, -12], [30, 1], [2, 4], [-28, -2], [-44, -24], [-46, -60]]),
    slit: S.blob([[0, -62], [30, -66], [60, -63], [60, -42], [30, -39], [0, -43]], 0.2),
    eyes: [39, -52, 7.4, 9, 16, -52, 6, 8.4],
    plume: null,
    front: [
      { cmds: S.blob([[-14, -100], [-8, -124], [2, -112], [10, -132], [20, -112], [32, -126], [36, -98]], 0.2), col: '#e2413a', z: -0.5 },
      { cmds: S.svg('M 54 -46 L 82 -38 L 54 -28 Z'), col: '#f5b52e', z: 1 },
      { cmds: S.blob([[52, -24], [60, -20], [58, -8], [50, -10]], 0.2), col: '#e2413a', z: 1 },
    ],
    detail(ctx, m) { detailLine(ctx, m, S.curve([[-44, -40], [-34, -30], [-20, -24]])); detailLine(ctx, m, S.curve([[-44, -52], [-32, -40], [-16, -34]])); },
  });

  /* ================================================================= ARMORS
     Torso-local: origin at hip, torso spans y ∈ [-60, 12]. */
  const TORSO_STD = S.blob([[-26, -50], [-8, -61], [16, -61], [32, -47], [37, -19], [31, 5], [8, 13], [-18, 11], [-30, -8], [-33, -32]]);
  const ARMORS = {};
  function armor(id, def) { ARMORS[id] = def; }

  armor('squire', {
    name: "Squire's Plate", weight: 'medium', torso: TORSO_STD,
    sleeve: 'secondary', gauntlet: 'metal', pants: 'secondaryDark', greave: 'metal', boots: LEATHER, metal: METAL.steel,
    pauldron: 'round', collar: true, belt: true, skirt: 'tabard',
    detail(ctx, m, sk) {
      // breastplate edge + emblem
      fillL(ctx, m, this._plate, sk.metalSh.base);
      detailLine(ctx, m, this._plateLine);
      A.emblem(ctx, m, sk.emblem, 14, -28, 22, sk.col.trim, sk.col.secondary);
    },
    _plate: S.blob([[-24, -54], [-6, -62], [18, -62], [33, -50], [30, -44], [10, -46], [-14, -44]], 0.18),
    _plateLine: S.curve([[-26, -43], [-12, -45], [10, -47], [32, -44]]),
  });
  armor('jerkin', {
    name: 'Patchwork Jerkin', weight: 'light', torso: TORSO_STD,
    sleeve: 'secondary', gauntlet: LEATHER, pants: 'secondaryDark', greave: LEATHER_DK, boots: LEATHER, metal: METAL.iron,
    pauldron: null, collar: false, belt: true, skirt: 'tabard',
    detail(ctx, m, sk) {
      fillL(ctx, m, this._patch, sk.col.trim); detailLine(ctx, m, this._patch);
      for (const s of this._stitches) detailLine(ctx, m, s);
      A.emblem(ctx, m, sk.emblem, 16, -30, 18, sk.col.trim, null);
      detailLine(ctx, m, this._lace);
    },
    _patch: S.poly([[-24, -30], [-10, -33], [-8, -18], [-22, -16]]),
    _stitches: [S.poly([[-26, -26], [-22, -26]], false), S.poly([[-12, -36], [-12, -31]], false), S.poly([[-6, -22], [-10, -22]], false)],
    _lace: S.curve([[4, -58], [8, -48], [4, -40], [8, -30]]),
  });
  armor('bulwark', {
    name: 'Bulwark Plate', weight: 'heavy', torso: S.blob([[-30, -52], [-8, -64], [18, -64], [36, -49], [40, -19], [34, 6], [8, 15], [-20, 12], [-34, -8], [-37, -32]]),
    sleeve: 'metal', gauntlet: 'metal', pants: 'metal', greave: 'metal', boots: 'metal', metal: METAL.iron,
    pauldron: 'big', collar: true, belt: true, skirt: 'plates', allMetal: true,
    detail(ctx, m, sk) {
      for (const l of this._bands) detailLine(ctx, m, l);
      for (const [x, y] of this._rivets) rivet(ctx, m, x, y, 2.4);
      A.emblem(ctx, m, sk.emblem, 14, -34, 22, sk.col.trim, sk.col.primary);
    },
    _bands: [S.curve([[-34, -14], [0, -8], [38, -14]]), S.curve([[-32, 0], [0, 6], [34, 0]])],
    _rivets: [[-26, -12], [30, -12], [-22, 2], [28, 2]],
  });
  armor('cinderhide', {
    name: 'Cinderhide Mail', weight: 'medium', torso: TORSO_STD,
    sleeve: '#7a2e22', gauntlet: 'metal', pants: '#5a2219', greave: 'metal', boots: LEATHER_DK, metal: METAL.dark,
    pauldron: 'spiky', collar: true, belt: true, skirt: 'tabard', clothOverride: '#9c3a24',
    detail(ctx, m, sk) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const x = -22 + c * 14 + (r % 2) * 7, y = -48 + r * 12;
        detailLine(ctx, m, S.curve([[x - 6, y], [x, y + 6], [x + 6, y]]), '#f08a24', 2.2);
      }
      A.emblem(ctx, m, sk.emblem, 14, -26, 20, '#ffcf4a', null);
    },
  });
  armor('rimecoat', {
    name: 'Rimecoat', weight: 'light', torso: TORSO_STD,
    sleeve: '#9fd2ee', gauntlet: '#eef3f8', pants: '#5f86b5', greave: '#d9e8f5', boots: '#5b6f8f', metal: METAL.steel,
    pauldron: 'fur', collar: false, belt: true, skirt: 'coat', clothOverride: '#8cc7ea',
    detail(ctx, m, sk) {
      detailLine(ctx, m, S.curve([[10, -56], [14, -30], [12, -2]]));
      for (const y of [-42, -28, -14]) { Pen.dotLocal(ctx, m, 16, y, 3.4, INK); Pen.dotLocal(ctx, m, 16, y, 2.2, '#f5c531'); }
      A.emblem(ctx, m, sk.emblem, -10, -28, 16, '#ffffff', null);
    },
  });
  armor('thicket', {
    name: 'Thicket Garb', weight: 'light', torso: TORSO_STD,
    sleeve: '#4f8f3a', gauntlet: LEATHER, pants: '#3d6b2e', greave: LEATHER_DK, boots: LEATHER, metal: METAL.bronze,
    pauldron: 'leaf', collar: false, belt: true, skirt: 'leaves', clothOverride: '#6aa84f',
    detail(ctx, m, sk) {
      for (const [x, y, r] of [[-16, -44, -0.4], [10, -50, 0.3], [24, -30, 0.8], [-6, -24, -0.2], [12, -12, 0.5]]) {
        const leaf = S.xform(S.blob([[0, -8], [5, 0], [0, 8], [-5, 0]], 0.25), x, y, r);
        fillL(ctx, m, leaf, '#8fcf5a'); detailLine(ctx, m, leaf, INK, 2);
      }
      A.emblem(ctx, m, sk.emblem, 14, -26, 16, '#f5c531', null);
    },
  });

  /* pauldrons: shoulder-local (torso-oriented), dome rising above the shoulder */
  const PAULDRON = {
    round: S.blob([[-13, 2], [-11, -9], [0, -14], [12, -9], [14, 2], [0, 6]], 0.2),
    big: S.blob([[-18, 4], [-15, -12], [0, -20], [17, -12], [19, 4], [0, 9]], 0.2),
    spiky: S.blob([[-15, 4], [-13, -10], [-4, -16], [0, -32, 1], [6, -16], [14, -11], [17, 3], [0, 8]], 0.18),
    fur: S.blob([[-18, 6], [-16, -6], [-8, -14], [0, -10], [8, -15], [16, -6], [19, 6], [0, 10]], 0.22),
    leaf: S.blob([[-16, 6], [-8, -6], [0, -20, 1], [6, -6], [18, -10, 1], [14, 4], [0, 9]], 0.2),
  };

  /* ================================================================= SWORDS
     Weapon-local: grip at origin, blade along +x. */
  const SWORDS = {};
  function sword(id, def) { SWORDS[id] = def; }
  function bladeShape(len, w, tip, base = 12) {
    return S.poly([[base, -w / 2], [len - tip, -w / 2], [len, 0], [len - tip, w / 2], [base, w / 2]]);
  }
  sword('reliable', {
    name: "Ol' Reliable", cls: 'broad', len: 106, metal: METAL.steel, grip: LEATHER, guard: METAL.bronze,
    blade: bladeShape(106, 15, 15), fuller: S.taper([[18, 0], [60, 0], [88, 0]], 3, { start: 0.05, end: 0.4 }),
    guardShape: S.blob([[6, -18], [13, -17], [12, 0], [13, 17], [6, 18], [8, 0]], 0.2),
    pommel: S.circle(-17, 0, 6.2), gripShape: S.rrect(-13, -4.5, 20, 9, 3),
  });
  sword('hearthcleaver', {
    name: 'Hearthcleaver', cls: 'broad', len: 104, metal: METAL.dark, grip: '#3b2a2a', guard: '#f08a24', glow: '#ff9a3c',
    blade: S.poly([[12, -7], [74, -11], [96, -12], [104, 2], [92, 10], [12, 8]]), fuller: S.taper([[18, 0], [50, -1], [80, -2]], 3, { start: 0.05, end: 0.5 }),
    guardShape: S.blob([[6, -16], [14, -20, 1], [12, 0], [14, 20, 1], [6, 16], [9, 0]], 0.15),
    pommel: S.circle(-17, 0, 6), gripShape: S.rrect(-13, -4.5, 20, 9, 3),
  });
  sword('squall', {
    name: 'Squall Gladius', cls: 'broad', len: 98, metal: '#c9d6ef', grip: '#2f4f8f', guard: METAL.gold, glow: '#9fe8ff',
    blade: S.poly([[12, -8], [70, -8], [86, -10], [98, 0], [86, 10], [70, 8], [12, 8]]), fuller: S.taper([[18, 0], [56, 0], [82, 0]], 3, { start: 0.05, end: 0.4 }),
    guardShape: S.blob([[6, -14], [16, -20, 1], [11, 0], [16, 20, 1], [6, 14], [9, 0]], 0.15),
    pommel: S.poly([[-12, 0], [-18, -6], [-24, 0], [-18, 6]]), gripShape: S.rrect(-13, -4.5, 20, 9, 3),
  });
  sword('plank', {
    name: 'Big Plank', cls: 'great', len: 150, metal: '#b98a52', grip: LEATHER_DK, guard: METAL.iron, wood: true,
    blade: S.poly([[14, -11], [138, -12], [152, -4], [150, 10], [14, 11]]), fuller: null,
    guardShape: S.blob([[8, -22], [16, -22], [16, 22], [8, 22]], 0.12),
    pommel: S.circle(-26, 0, 7.5), gripShape: S.rrect(-22, -5.5, 30, 11, 3), nails: [[40, -5], [90, 4], [128, -3]],
  });
  sword('glacierslab', {
    name: 'Glacierslab', cls: 'great', len: 156, metal: '#bfe6f7', grip: '#3a5a8a', guard: '#e8f6ff', glow: '#bff4ff',
    blade: S.poly([[14, -12], [120, -15], [146, -10], [158, 0], [146, 12], [120, 15], [14, 12]]), fuller: S.taper([[22, 0], [90, 0], [136, 0]], 3.5, { start: 0.05, end: 0.4 }),
    guardShape: S.blob([[8, -24], [18, -30, 1], [15, 0], [18, 30, 1], [8, 24], [11, 0]], 0.15),
    pommel: S.poly([[-22, 0], [-28, -8], [-34, 0], [-28, 8]]), gripShape: S.rrect(-22, -5.5, 30, 11, 3),
  });
  sword('doorbuster', {
    name: 'Doorbuster', cls: 'great', len: 148, metal: METAL.iron, grip: LEATHER, guard: METAL.bronze,
    blade: S.poly([[14, -13], [130, -16], [150, -16], [150, 16], [130, 16], [14, 13]]), fuller: S.taper([[22, 0], [80, 0], [128, 0]], 3.5, { start: 0.05, end: 0.2 }),
    guardShape: S.blob([[8, -26], [17, -26], [17, 26], [8, 26]], 0.12),
    pommel: S.circle(-26, 0, 8), gripShape: S.rrect(-22, -5.5, 30, 11, 3),
  });
  sword('needlenose', {
    name: 'Needlenose', cls: 'rapier', len: 128, metal: '#d8dfec', grip: '#5a2f5c', guard: METAL.gold,
    blade: S.poly([[10, -3.4], [118, -2.2], [130, 0], [118, 2.2], [10, 3.4]]), fuller: null,
    guardShape: S.svg('M 4 -14 C 16 -20 18 -6 10 -2 L 10 2 C 18 6 16 20 4 14 C 10 8 10 -8 4 -14 Z'),
    pommel: S.circle(-15, 0, 5), gripShape: S.rrect(-11, -3.8, 15, 7.6, 3), bell: S.ellipse(6, 0, 4, 13),
  });
  sword('waspwhisker', {
    name: 'Waspwhisker', cls: 'rapier', len: 124, metal: '#e8e0a8', grip: '#2f2f2f', guard: '#f5c531', glow: '#b6ff6a',
    blade: S.poly([[10, -3.6], [60, -3], [70, -5], [80, -3], [116, -2.2], [126, 0], [116, 2.2], [10, 3.6]]), fuller: null,
    guardShape: S.svg('M 4 -14 C 16 -20 18 -6 10 -2 L 10 2 C 18 6 16 20 4 14 C 10 8 10 -8 4 -14 Z'),
    pommel: S.circle(-15, 0, 5), gripShape: S.rrect(-11, -3.8, 15, 7.6, 3), bell: S.ellipse(6, 0, 4, 12), stripes: true,
  });
  sword('nightpin', {
    name: 'Nightpin', cls: 'rapier', len: 132, metal: '#9b93c9', grip: '#1f1a2e', guard: '#6b4fd1', glow: '#c39bff',
    blade: S.poly([[10, -3.4], [122, -2.2], [134, 0], [122, 2.2], [10, 3.4]]), fuller: null,
    guardShape: S.svg('M 4 -16 C 20 -18 20 -4 10 -2 L 10 2 C 20 4 20 18 4 16 C 12 8 12 -8 4 -16 Z'),
    pommel: S.poly([[-11, 0], [-16, -6], [-22, 0], [-16, 6]]), gripShape: S.rrect(-11, -3.8, 15, 7.6, 3), bell: S.ellipse(6, 0, 4.5, 14),
  });

  /* ================================================================ SHIELDS
     Shield-local: centred on the back hand, upright, foreshortened (×0.78). */
  const SHIELDS = {};
  SHIELDS.kite = { name: 'Kite Shield', shape: S.xform(S.blob([[-24, -36], [0, -40], [24, -36], [26, -6], [14, 20], [0, 40, 1], [-14, 20], [-26, -6]], 0.17), 6, 2, 0, 0.78, 1), border: 'trim', em: [6, -6, 22] };
  SHIELDS.buckler = { name: 'Pan Buckler', shape: S.xform(S.circle(0, 0, 30), 6, 0, 0, 0.8, 1), border: 'metal', em: [6, 0, 22], boss: true };
  SHIELDS.door = { name: 'Door Slab', shape: S.xform(S.rrect(-30, -44, 60, 88, 10), 6, 4, 0, 0.76, 1), border: 'metal', em: [6, -4, 24], planks: true };

  /* ============================================================ CAPES/PLUMES */
  const CAPES = {
    none: null,
    short: { name: 'Short Cape', lens: [18, 18, 18], rest: [96, 4, 4], w: [15, 18, 20, 21], end: 'round', anchor: [-18, -48] },
    scarf: { name: 'Long Scarf', lens: [14, 16, 16, 16, 14], rest: [170, 10, 10, 8, 6], w: [7, 7, 7, 6.5, 6, 5], end: 'zig', anchor: [-2, -56], scarf: true },
    tattered: { name: 'Tattered Cloak', lens: [20, 20, 20, 18], rest: [98, 3, 3, 3], w: [16, 19, 22, 24, 25], end: 'zig', anchor: [-18, -50] },
  };
  const PLUMES = {
    none: null,
    tall: { name: 'Tall Plume', lens: [20, 22, 22, 18], rest: [0, -20, -24, -24], w: [6, 12, 15, 12, 4], end: 'point' },
    brush: { name: 'Brush Crest', lens: [14, 14, 14, 14], rest: [0, 34, 32, 30], w: [8, 11, 11, 10, 7], end: 'round', crest: true },
    quills: { name: 'Twin Quills', lens: [22, 24, 20], rest: [0, -12, -16], w: [3, 7, 7, 2], end: 'point', twin: true },
  };

  /* ================================================================== BUILD */
  const BUILDS = {
    standard: {},
    stocky: { torsoW: 1.12, torsoH: 0.95, headW: 1.05, thigh: 25, shin: 25, hipY: -64, upper: 22, fore: 21, legW: 20, armW: 17, footFX: 12, footBX: -11, neckY: -52 },
    lanky: { torsoW: 0.9, torsoH: 1.07, headW: 0.97, thigh: 32, shin: 32, hipY: -78, upper: 27, fore: 25, legW: 16, armW: 15, neckY: -57 },
  };

  /** Build a skin from a loadout:
      { helmet, armor, sword, shield, cape, plume, dyes:{primary,secondary,trim}, eyes, emblem, build } */
  function build(lo) {
    const h = HELMETS[lo.helmet] || HELMETS.bucket, ar = ARMORS[lo.armor] || ARMORS.squire;
    const sw = SWORDS[lo.sword] || SWORDS.reliable, shd = SHIELDS[lo.shield] || SHIELDS.kite;
    const dy = lo.dyes || {};
    const primary = ar.clothOverride && lo.dyeOverride !== true ? (dy.primary || ar.clothOverride) : (dy.primary || '#d6383a');
    const col = {
      primary: dy.primary || '#d6383a', secondary: dy.secondary || '#3a55c9', trim: dy.trim || '#f5c531',
      helm: h.metal, metal: ar.metal, bone: '#f4ecd8', gold: METAL.gold,
    };
    col.cloth = primary;
    col.secondaryDark = C.adjust(col.secondary, -0.12, -0.05);
    const pick = v => (v === 'secondary' ? col.secondary : v === 'secondaryDark' ? col.secondaryDark : v === 'metal' ? ar.metal : v === 'primary' ? col.primary : v);
    const dims = RR.Rig.makeDims(BUILDS[lo.build] || BUILDS.standard);
    const sk = {
      lo, h, ar, sw, shd, col, dims,
      sleeve: pick(ar.sleeve), gauntlet: pick(ar.gauntlet), pants: pick(ar.pants), greave: pick(ar.greave), boots: pick(ar.boots),
      metalSh: C.shade(ar.metal), emblem: lo.emblem || 'chevron', eyes: lo.eyes || 'determined',
      cape: CAPES[lo.cape] || null, plume: h.plume ? (PLUMES[lo.plume] || null) : null,
      weight: ar.weight,
    };
    sk.clothCol = col.cloth;
    // value separation: limbs' metal one step darker than the helmet/torso metal
    if (ar.gauntlet === 'metal') sk.gauntlet = C.adjust(ar.metal, -0.13, -0.02);
    if (ar.greave === 'metal') sk.greave = C.adjust(ar.metal, -0.08, -0.02);
    if (ar.pants === 'metal') sk.pants = C.adjust(ar.metal, -0.2, 0);
    return sk;
  }

  /* per-entity soft-part state (chains). Call once per knight. */
  function makeSoft(sk) {
    const st = { cape: null, plume: null, plume2: null, skirt: RR.Spring.make(0), flap: RR.Spring.make(0), pouch: RR.Spring.make(0), capeData: null, plumeData: null };
    if (sk.cape) {
      st.cape = RR.Rig.makeChain(sk.cape.lens, sk.cape.rest, { k: sk.cape.scarf ? 0.05 : 0.07, damp: 0.86, grav: sk.cape.scarf ? 0.02 : 0.035, inertia: 0.006, stiffFalloff: 0.9 });
    }
    if (sk.plume) {
      st.plume = RR.Rig.makeChain(sk.plume.lens, [sk.h.plume[2] + sk.plume.rest[0], ...sk.plume.rest.slice(1)], { k: 0.3, damp: 0.74, grav: 0.004, inertia: 0.0032, stiffFalloff: 0.8 });
      if (sk.plume.twin) st.plume2 = RR.Rig.makeChain(sk.plume.lens, [sk.h.plume[2] - 22 + sk.plume.rest[0], ...sk.plume.rest.slice(1)], { k: 0.3, damp: 0.74, grav: 0.004, inertia: 0.0032, stiffFalloff: 0.8 });
    }
    st.capeData = { emit: emitChain, fill: sk.col.primary, shadeK: 7, chain: st.cape, W: new Float64Array(8), n: 0, end: 'round', detail: capeDetail };
    st.plumeData = { emit: emitChain, fill: sk.col.trim, shadeK: 4.5, chain: st.plume, W: new Float64Array(8), n: 0, end: 'point', detail: plumeDetail };
    st.plumeData2 = { emit: emitChain, fill: sk.col.trim, shadeK: 4.5, chain: st.plume2, W: new Float64Array(8), n: 0, end: 'point', detail: plumeDetail };
    return st;
  }
  function emitChain(ctx, dx, dy, d) { A.ribbon(ctx, d.P, d.W, d.n, dx, dy, d.end, true); }
  function capeDetail(ctx, d, sh) {
    // two fold lines down the cape
    const P = d.P, n = d.n;
    ctx.beginPath();
    for (const off of [-0.35, 0.3]) {
      for (let i = 1; i < n; i++) {
        const ax = P[(i - 1) * 2], ay = P[(i - 1) * 2 + 1], bx = P[i * 2], by = P[i * 2 + 1];
        let tx = bx - ax, ty = by - ay; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        const w = d.W[i] * off;
        const x = bx - ty * w, y = by + tx * w;
        if (i === 1) ctx.moveTo(ax - ty * d.W[0] * off, ay + tx * d.W[0] * off);
        ctx.lineTo(x, y);
      }
    }
    ctx.lineWidth = RR.LINE.detail; ctx.strokeStyle = sh.dark; ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function plumeDetail(ctx, d, sh) {
    const P = d.P, n = d.n;
    ctx.beginPath(); ctx.moveTo(P[2], P[3]);
    for (let i = 2; i < n; i++) ctx.lineTo(P[i * 2], P[i * 2 + 1]);
    ctx.lineWidth = 2.2; ctx.strokeStyle = sh.dark; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
  }

  /* advance soft parts one tick (after rig solve) */
  function stepSoft(R, sk, st) {
    const M = R.M;
    if (st.cape) {
      const a = sk.cape.anchor; const m = M.torsoU;
      RR.Rig.stepChain(st.cape, Mx.tx(M.torso, a[0], a[1]), Mx.ty(M.torso, a[0], a[1]), m);
    }
    if (st.plume) {
      const pa = sk.h.plume;
      RR.Rig.stepChain(st.plume, Mx.tx(M.head, pa[0], pa[1]), Mx.ty(M.head, pa[0], pa[1]), M.head);
      if (st.plume2) RR.Rig.stepChain(st.plume2, Mx.tx(M.head, pa[0] - 8, pa[1] + 2), Mx.ty(M.head, pa[0] - 8, pa[1] + 2), M.head);
    }
    // skirt swings with hip velocity (in facing-local x)
    const hv = (M.hip[4] - (st._phx || M.hip[4])) * R.face;
    st._phx = M.hip[4];
    RR.Spring.step(st.skirt, RR.M.clamp(-hv * 0.035, -0.5, 0.5), 0.2, 0.72);
    // rear flap trails a beat behind the front skirt; the pouch swings like a pendulum
    RR.Spring.step(st.flap, RR.M.clamp(-hv * 0.05, -0.6, 0.6), 0.1, 0.8);
    const vy = M.hip[5] - (st._phy === undefined ? M.hip[5] : st._phy); st._phy = M.hip[5];
    st.pouch.v += -hv * 0.012 + vy * 0.004;
    RR.Spring.step(st.pouch, 0, 0.09, 0.86);
  }

  /* ================================================================== DRAW
     o: { expr, lid, px, py, time, flash, alpha, trail, guardFront } */
  const tmp = Mx.make(), tmp2 = Mx.make();
  function draw(DL, R, sk, st, o) {
    const M = R.M, p = R.pose, d = R.d, col = sk.col, I = RR.Rig.I;
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    const sc = R.scale;
    // ---- cape (behind everything)
    if (st.cape) {
      const a = sk.cape.anchor;
      const cd = st.capeData;
      cd.P = RR.Rig.chainPoints(st.cape, Mx.tx(M.torso, a[0], a[1]), Mx.ty(M.torso, a[0], a[1]), alpha, sc);
      cd.n = st.cape.n + 1; for (let i = 0; i < cd.n; i++) cd.W[i] = sk.cape.w[i] * sc; cd.end = sk.cape.end;
      cd.fill = col.primary;
      DL.fn(sk.cape.scarf ? 31 : 0, M.torso, A.softPainter, cd);
    }
    // ---- back arm + shield
    const armB = R.armB;
    DL.tube(5, armB.ax, armB.ay, armB.jx, armB.jy, armB.bx, armB.by, d.armW * sc, sk.sleeve, sk.gauntlet, { cuff: 5 * sc });
    A.hand(DL, 6, M.handB, sk.gauntlet);
    drawShield(DL, p[I.shz] > 0.5 ? 45 : 7, M.shield, sk);
    // ---- legs
    const legB = R.legB, legF = R.legF;
    DL.tube(10, legB.ax, legB.ay, legB.jx, legB.jy, legB.bx, legB.by, d.legW * sc, sk.pants, sk.greave, { cuff: 0, bend: 0.85 });
    A.boot(DL, 11, M.bootB, sk.boots, null);
    DL.tube(14, legF.ax, legF.ay, legF.jx, legF.jy, legF.bx, legF.by, d.legW * sc, sk.pants, sk.greave, { cuff: 0, bend: 0.85 });
    A.boot(DL, 15, M.bootF, sk.boots, null);
    // ---- back pauldron
    if (sk.ar.pauldron) {
      Mx.compose(tmp, M.torso, d.shBX - 2, d.shBY + 4, (p[I.ba1] - 20) * 0.004, 0.92, 0.92);
      DL.shape(8, tmp, PAULDRON[sk.ar.pauldron], sk.ar.pauldron === 'fur' ? '#f3efe6' : sk.ar.pauldron === 'leaf' ? '#6aa84f' : sk.ar.metal, { metal: sk.ar.pauldron !== 'fur' && sk.ar.pauldron !== 'leaf' });
    }
    // ---- torso
    DL.shape(20, M.torso, sk.ar.torso, sk.ar.allMetal ? sk.ar.metal : sk.clothCol, {
      metal: !!sk.ar.allMetal, shade: 1.1,
      detail: (ctx, it) => { sk.ar.detail(ctx, it.m, sk); },
    });
    // collar / gorget
    if (sk.ar.collar) DL.shape(21, M.torso, COLLAR, sk.ar.metal, { metal: true, shade: 0.8 });
    if (sk.ar.pauldron === 'fur') DL.shape(21, M.torso, FUR_COLLAR, '#f3efe6', { shade: 0.8, detail: furDetail });
    // belt
    if (sk.ar.belt) DL.shape(22, M.torso, BELT, LEATHER_DK, { shade: 0.6, detail: beltDetail(sk) });
    // rear flap (behind the legs), pelvis between the legs, pouch on the belt
    Mx.compose(tmp2, M.hip, -14, -6, 0.12 + st.flap.x * 1.2, 1, 1 + Math.abs(st.flap.x) * 0.15);
    drawFlap(DL, 4, tmp2, sk);
    DL.shape(12.5, M.hip, PELVIS, sk.pants, { shade: 0.9 });
    Mx.compose(tmp2, M.torso, -20, -8, 0.1 + st.pouch.x, 1, 1);
    DL.shape(21.5, tmp2, POUCH, LEATHER, { shade: 0.9, detail: pouchDetail(sk) });
    // skirt / tabard flap (spring)
    Mx.compose(tmp2, M.hip, 2, -4, st.skirt.x, 1, 1 + Math.abs(st.skirt.x) * 0.1);
    drawSkirt(DL, 23, tmp2, sk);
    // ---- plume (behind helmet top)
    if (st.plume) {
      const pa = sk.h.plume;
      const pd = st.plumeData;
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
    // ---- helmet
    const h = sk.h;
    if (h.back) for (const b of h.back) DL.shape(32 + b.z, M.head, b.cmds, decorCol(b.col, sk), { metal: b.col === 'metal' || b.col === 'gold' });
    const headItem = DL.shape(32, M.head, h.shape, h.metal, {
      metal: true, shade: 1.05,
      detail: helmetDetail, data: o,
    });
    headItem.skin = sk;
    if (h.front) for (const f of h.front) {
      const it = DL.shape(32 + f.z, M.head, f.cmds, decorCol(f.col, sk), { metal: f.col === 'metal' || f.col === 'gold' || f.col === 'bone' });
      if (f.gem) { it.detail = (ctx, it2) => { for (const g of f.gem) { Pen.dotLocal(ctx, it2.m, g[0], g[1], 5, INK); Pen.dotLocal(ctx, it2.m, g[0], g[1], 3.4, '#e2413a'); } }; }
    }
    // ---- weapon, front arm, front pauldron, front hand
    const wz = p[I.wz] || 0;
    drawSword(DL, 39 + wz, M.weapon, sk.sw, o);
    const armF = R.armF;
    DL.tube(40 + wz, armF.ax, armF.ay, armF.jx, armF.jy, armF.bx, armF.by, d.armW * sc, sk.sleeve, sk.gauntlet, { cuff: 5 * sc });
    if (sk.ar.pauldron) {
      Mx.compose(tmp, M.torso, d.shFX + 1, d.shFY - 7, (p[I.fa1] - 20) * 0.007, 0.86, 0.86);
      DL.shape(41 + Math.max(0, wz), tmp, PAULDRON[sk.ar.pauldron], sk.ar.pauldron === 'fur' ? '#f3efe6' : sk.ar.pauldron === 'leaf' ? '#6aa84f' : sk.ar.metal, {
        metal: sk.ar.pauldron !== 'fur' && sk.ar.pauldron !== 'leaf',
        detail: sk.ar.pauldron === 'round' || sk.ar.pauldron === 'big' ? pauldronDetail : null,
      });
    }
    A.hand(DL, 42 + wz, M.handF, sk.gauntlet);
  }
  function decorCol(c, sk) {
    return c === 'trim' ? sk.col.trim : c === 'primary' ? sk.col.primary : c === 'secondary' ? sk.col.secondary : c === 'metal' ? sk.h.metal : c === 'gold' ? METAL.gold : c === 'bone' ? '#f4ecd8' : c;
  }

  const COLLAR = S.blob([[-20, -52], [-4, -60], [16, -60], [28, -52], [24, -45], [4, -49], [-16, -46]], 0.18);
  const FUR_COLLAR = S.blob([[-26, -50], [-14, -62], [0, -58], [14, -64], [30, -54], [32, -44], [18, -46], [4, -42], [-10, -46], [-24, -40]], 0.2);
  const BELT = S.blob([[-31, -14], [0, -10], [36, -16], [37, -5], [0, 1], [-30, -3]], 0.15);
  const BUCKLE = S.rrect(14, -16, 14, 14, 3);
  function beltDetail(sk) {
    return (ctx, it) => { fillL(ctx, it.m, BUCKLE, sk.col.trim); detailLine(ctx, it.m, BUCKLE); Pen.dotLocal(ctx, it.m, 21, -9, 2, INK); };
  }
  function furDetail(ctx, it) {
    for (const [x, y] of [[-18, -50], [0, -52], [18, -54]]) detailLine(ctx, it.m, S.curve([[x - 4, y], [x, y + 5], [x + 4, y + 1]]), '#b8b2a6', 2.2);
  }
  function pauldronDetail(ctx, it) {
    detailLine(ctx, it.m, PAUL_LINE); rivet(ctx, it.m, 6, -4, 2.2);
  }
  const PAUL_LINE = S.curve([[-12, -2], [0, -7], [13, -3]]);

  const SKIRTS = {
    tabard: S.blob([[-28, -4], [0, 0], [34, -6], [36, 10], [22, 18, 1], [10, 12], [-2, 18, 1], [-14, 12], [-26, 16, 1], [-32, 6]], 0.12),
    plates: S.blob([[-30, -4], [0, 0], [36, -6], [38, 10], [0, 16], [-32, 12]], 0.14),
    coat: S.blob([[-30, -4], [0, 0], [34, -6], [37, 18], [10, 24], [-20, 22], [-34, 14]], 0.14),
    leaves: S.blob([[-28, -4], [0, 0], [34, -6], [38, 8], [30, 20, 1], [20, 12], [8, 22, 1], [-4, 12], [-16, 21, 1], [-26, 10], [-32, 16, 1]], 0.1),
  };
  function drawSkirt(DL, z, m, sk) {
    const kind = sk.ar.skirt || 'tabard';
    const fill = kind === 'plates' ? sk.ar.metal : kind === 'leaves' ? '#4f8f3a' : sk.clothCol;
    DL.shape(z, m, SKIRTS[kind], fill, {
      metal: kind === 'plates', shade: 0.9,
      detail: kind === 'plates' ? (ctx, it) => detailLine(ctx, it.m, PLATE_SEAM) : (ctx, it) => fillL(ctx, it.m, TABARD_TRIM, sk.col.trim),
    });
  }
  const PLATE_SEAM = S.curve([[-30, 6], [0, 9], [36, 5]]);
  const FLAPS = {
    tabard: S.blob([[-10, 0], [12, 0], [10, 22], [-2, 30, 1], [-12, 24]], 0.15),
    plates: S.blob([[-10, 0], [12, 0], [12, 20], [-12, 22]], 0.15),
    coat: S.blob([[-12, 0], [12, 0], [10, 30], [-4, 40, 1], [-14, 32]], 0.15),
    leaves: S.blob([[-10, 0], [12, 0], [8, 22, 1], [0, 16], [-6, 28, 1], [-12, 18]], 0.12),
  };
  function drawFlap(DL, z, m, sk) {
    const kind = sk.ar.skirt || 'tabard';
    const fill = kind === 'plates' ? sk.ar.metal : kind === 'leaves' ? '#3f7a2e' : sk.clothCol;
    DL.shape(z, m, FLAPS[kind], fill, { metal: kind === 'plates', shade: 0.75 });
  }
  const PELVIS = S.blob([[-20, -10], [0, -14], [22, -10], [24, 6], [6, 14], [-8, 14], [-22, 6]], 0.2);
  const POUCH = S.blob([[-9, 0], [9, 0], [10, 14], [0, 19], [-10, 14]], 0.2);
  const POUCH_SEAM = S.curve([[-9, 8], [0, 11], [9, 8]]);
  const POUCH_FLAP = S.blob([[-10, -1], [10, -1], [9, 8], [0, 11], [-9, 8]], 0.2);
  function pouchDetail(sk) {
    return (ctx, it) => { fillL(ctx, it.m, POUCH_FLAP, LEATHER_DK); detailLine(ctx, it.m, POUCH_SEAM); Pen.dotLocal(ctx, it.m, 0, 8, 2.6, sk.col.trim); };
  }
  const TABARD_TRIM = S.blob([[-26, -2], [0, 2], [34, -4], [34, 2], [0, 7], [-26, 4]], 0.14);

  function helmetDetail(ctx, it) {
    const h = it.skin.h, m = it.m, o = it.data || {};
    // visor slit (dark)
    ctx.beginPath(); Pen.emit(ctx, h.slit, m); ctx.fillStyle = INK; ctx.fill();
    const e = h.eyes, I = RR.Rig.I;
    const eo = eyeOpts; eyeOpts.expr = o.expr || 0; eyeOpts.lid = o.lid || 0; eyeOpts.px = o.px || 0; eyeOpts.py = o.py || 0;
    eyeOpts.style = it.skin.eyes; eyeOpts.time = o.time || 0;
    eo.side = -1; A.eye(ctx, m, e[4], e[5], e[6], e[7], 0, eo);
    eo.side = 1; A.eye(ctx, m, e[0], e[1], e[2], e[3], 0, eo);
    if (h.detail) h.detail.call(h, ctx, m, it.skin);
    void I;
  }
  const eyeOpts = { expr: 0, lid: 0, px: 0, py: 0, style: 'determined', side: 1, time: 0, lidCol: INK };

  function drawSword(DL, z, m, sw, o) {
    const metalCol = sw.metal;
    DL.shape(z - 0.3, m, sw.pommel, sw.guard, { metal: true });
    DL.shape(z - 0.2, m, sw.gripShape, sw.grip, { shade: 0.7, detail: gripDetail });
    DL.shape(z - 0.1, m, sw.blade, metalCol, {
      metal: !sw.wood, shade: 0.8,
      detail: (ctx, it) => {
        if (sw.fuller) fillL(ctx, it.m, sw.fuller, C.shade(metalCol).shadow);
        if (sw.nails) for (const [x, y] of sw.nails) rivet(ctx, it.m, x, y, 2.4);
        if (sw.wood) detailLine(ctx, it.m, WOOD_GRAIN, C.shade(metalCol).dark, 2.2);
        if (sw.stripes) for (const x of [30, 52, 74, 96]) fillL(ctx, it.m, S.rrect(x, -4, 6, 8, 1), '#2f2f2f');
      },
    });
    DL.shape(z, m, sw.guardShape, sw.guard, { metal: true });
    if (sw.bell) DL.shape(z + 0.05, m, sw.bell, sw.guard, { metal: true });
  }
  const WOOD_GRAIN = S.curve([[20, -3], [60, -5], [100, -2], [140, -4]]);
  const GRIP_LINES = [S.poly([[-9, -4.5], [-5, 4.5]], false), S.poly([[-3, -4.5], [1, 4.5]], false)];
  function gripDetail(ctx, it) { for (const g of GRIP_LINES) detailLine(ctx, it.m, g, INK, 2); }

  function drawShield(DL, z, m, sk) {
    const sh = sk.shd;
    const border = sh.border === 'trim' ? sk.col.trim : sk.ar.metal;
    DL.shape(z, m, sh.shape, border, { metal: sh.border !== 'trim', shade: 1 });
    // inner face (inset copy)
    if (!sh._inner) sh._inner = S.xform(sh.shape, sh.em[0] * 0.12, sh.em[1] * 0.12, 0, 0.8, 0.84);
    DL.shape(z + 0.1, m, sh._inner, sh.planks ? '#a9713f' : sk.col.secondary, {
      line: true, shade: 0.9,
      detail: (ctx, it) => {
        if (sh.planks) for (const x of [-8, 6, 20]) detailLine(ctx, it.m, S.poly([[x, -34], [x, 40]], false), C.shade('#a9713f').dark, 2.2);
        A.emblem(ctx, it.m, sk.emblem, sh.em[0], sh.em[1], sh.em[2], sk.col.trim, null);
        if (sh.boss) { Pen.dotLocal(ctx, it.m, 6, 0, 6.5, INK); Pen.dotLocal(ctx, it.m, 6, 0, 5, sk.ar.metal); }
      },
    });
  }

  /** a ready-to-animate knight puppet for a loadout */
  function puppet(lo) {
    const sk = build(lo);
    return RR.Puppet({ dims: sk.dims, skin: sk, soft: makeSoft(sk), draw, stepSoft, life: { weight: { light: 0.9, medium: 1, heavy: 1.2 }[sk.weight] || 1 } });
  }

  return { HELMETS, ARMORS, SWORDS, SHIELDS, CAPES, PLUMES, BUILDS, METAL, build, makeSoft, stepSoft, draw, drawSword, puppet };
})();

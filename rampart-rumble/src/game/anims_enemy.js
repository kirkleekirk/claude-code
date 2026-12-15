/* Rampart Rumble — enemy animation data (Gloaming Horde). Same conventions as knights. */
'use strict';

RR.EnemyAnims = (function () {
  const A = RR.Anim;
  const POSE = {};
  POSE.grunt = { hy: 5, tr: 10, nr: -7, fa1: 30, fa2: 42, bl: 62, ba1: 22, ba2: 64, ba3: 10, flx: 2, blx: -3 };

  function defineGrunt() {
    const b = POSE.grunt;
    A.define({
      /* Director's Note: a hunched, shifty henchman itching for a fight. Knees bent, cleaver
         dangling, shoulders roll side to side, head bobs a beat late. 80-frame loop. */
      g_idle: {
        len: 80, loop: true, blend: 8, drag: 1.6,
        keys: [
          [0, 'inOutSine', Object.assign({}, b)],
          [20, 'inOutSine', { tr: 13, hx: -3, r: -2, hy: 6, ba1: 28, fa1: 27, nr: -4, bl: 58 }],
          [40, 'inOutSine', { tr: 8, hx: 3, r: 2, hy: 7, fa1: 34, ba1: 18, nr: -9, bl: 66 }],
          [60, 'inOutSine', { tr: 12, hx: -1, r: -1, hy: 5, fa1: 29, ba1: 25, nr: -5, bl: 60 }],
        ],
      },
      /* Director's Note: a stompy swagger — big hip drop on each stomp, arms pumping wide,
         belly jiggling. 24-frame cycle. */
      g_walk: RR.AnimGen.walk({
        len: 24, S: 18, lift: 12, D: 0.58, toe: 16, heel: 10, bob: 5, lean: 6, twist: 4, rock: 2.6,
        swingF: 16, swingB: 22, elbowF: 8, elbowB: 10, squash: 0.06, nod: 3, bladeSwing: 12, base: b, drag: 1.5,
      }),
      /* Director's Note: snap back from a frontal hit — head whips, eyes squeeze, body crumples
         back, then wobbles forward past rest and settles. 22 frames. */
      g_hurt: {
        len: 22, next: 'g_idle', blend: 0, drag: 1.2,
        keys: [
          [0, 'hold', Object.assign({}, b, { tr: -14, nr: -22, hx: -6, r: -6, eye: 2, fa1: 64, fa2: 30, bl: 120, ba1: -24, ba2: 40, sx: 0.9, sy: 1.08, hy: 2 })],
          [4, 'outQuad', { tr: -18, nr: -16, hx: -8, r: -7, sx: 0.96, sy: 1.03 }],
          [12, 'outBack', { tr: 14, nr: 6, hx: 2, r: 2, fa1: 36, ba1: 30, sx: 1.03, sy: 0.97, eye: 3 }],
          [22, 'inOutCubic', Object.assign({}, b)],
        ],
      },
    });
  }
  function defineAll() { defineGrunt(); }
  return { POSE, defineAll };
})();

/* Rampart Rumble — knight animation data.
   Conventions (rig.js): arm angles 0 down / 90 forward / 180 up; `bl` = blade angle in the
   same convention; r/tr/nr positive = lean forward; hy positive = hip drops; fly negative = lift.
   Every clip carries a Director's Note and its key-pose table lives in the keys themselves. */
'use strict';

RR.KnightAnims = (function () {
  const A = RR.Anim;
  const POSE = {};

  /* ------------------------------------------------------------- ready poses */
  POSE.broad = { fa1: 16, fa2: 62, bl: 128, ba1: 56, ba2: 26, ba3: -6, tr: 3, nr: -2, hy: 1 };

  /* ===================================================================== IDLE
     Director's Note: a proud, bouncy little soldier at rest. Weight sinks on the beat and the
     chest puffs back up; sword held ready but relaxed; head lags the body by a beat.
     1.6 s loop; procedural breathing (2.5 s) and weight shift (5.3 s) keep it from repeating.
     | f  | pose                         | ease      |
     | 0  | ready, tall                  | inOutSine |
     | 22 | sink: hip +4, torso squash   | inOutSine |
     | 50 | rise: chest up, head back    | inOutSine |
     | 74 | small sink                   | inOutSine | */
  function idle(base) {
    return {
      len: 96, loop: true, blend: 8, drag: 1.4,
      keys: [
        [0, 'inOutSine', Object.assign({}, base, { hy: 1, tsy: 1, tsx: 1 })],
        [22, 'inOutSine', { hy: 4.5, tsy: 0.972, tsx: 1.022, tr: base.tr + 2.5, nr: base.nr + 3, fa1: base.fa1 - 4, fa2: base.fa2 + 5, bl: base.bl - 5, ba1: base.ba1 - 5, ba2: base.ba2 + 4 }],
        [50, 'inOutSine', { hy: -0.5, tsy: 1.016, tsx: 0.994, tr: base.tr - 1, nr: base.nr - 2, fa1: base.fa1 + 2, fa2: base.fa2 - 3, bl: base.bl + 3, ba1: base.ba1 + 3, ba2: base.ba2 - 2 }],
        [74, 'inOutSine', { hy: 3, tsy: 0.986, tsx: 1.01, tr: base.tr + 1.5, nr: base.nr + 1, fa1: base.fa1 - 2, fa2: base.fa2 + 2, bl: base.bl - 2, ba1: base.ba1 - 2, ba2: base.ba2 + 2 }],
      ],
    };
  }

  /* ===================================================================== WALK
     Director's Note: a determined, bouncy waddle. The body drops on each contact and pops up
     on the passing pose; heels strike, toes roll off; the sword arm swings against the front
     leg; the head nods a beat late and the plume whips. 20-frame cycle, matched to move speed. */
  function walk(base) {
    return RR.AnimGen.walk({
      len: 20, S: 21, lift: 14, D: 0.56, toe: 22, heel: 14, bob: 5.2, lean: 5, twist: 3, rock: 1.8,
      swingF: 10, swingB: 16, elbowF: 7, elbowB: 9, squash: 0.05, nod: 2.4, bladeSwing: 8, hxSwing: 1.4,
      base: Object.assign({}, base, { hy: base.hy + 1 }), drag: 1.3,
    });
  }

  /* ================================================================ LIGHT 1
     Director's Note: a quick, snappy forward cut. A tiny coil where the sword lifts back and
     the body sinks (5f), a whip-fast diagonal slash with a smear (2f), a 2f impact hold, then
     the body overshoots into the swing and springs back to ready. Compact and punchy.
     | f  | pose                                         | ease       | events          |
     | 0  | ready                                        | outQuad    |                 |
     | 5  | coil: sword up/back, torso back, sink, effort| outCubic   | sfx swing       |
     | 7  | strike: arm extended, blade 58°, smear 1.5   | outExpo    | hit on @6       |
     | 9  | impact hold, smear 1.15                      | hold       | hit off @9      |
     | 12 | follow-through: blade down, torso over       | outQuad    |                 |
     | 17 | overshoot back toward ready                  | outBack    | step @16        |
     | 24 | ready                                        | inOutCubic |                 | */
  function light1Broad(base) {
    return {
      len: 24, next: 'k_idle_broad', blend: 3, drag: 1, rootMotion: true, life: { breathe: 0, shift: 0, lean: 0.3 },
      keys: [
        [0, 'outQuad', Object.assign({}, base, { wz: -10 })],
        [5, 'outCubic', { tr: -9, hx: -5, hy: 3, r: -3, fa1: 196, fa2: 52, bl: 252, ba1: 74, ba2: 16, nr: -6, eye: 8, flx: 4, blx: -4, sy: 0.97, sx: 1.03, wz: -10 }],
        [7, 'outExpo', { tr: 12, hx: 9, hy: 1, r: 3, x: 10, fa1: 86, fa2: 4, bl: 58, wsx: 1.5, ba1: 40, ba2: 30, nr: 4, flx: 16, blx: -10, sy: 1.04, sx: 0.97, wz: 0 }],
        [9, 'hold', { wsx: 1.15 }],
        [12, 'outQuad', { tr: 13, r: 2, fa1: 42, fa2: -4, bl: 18, wsx: 1, x: 13, nr: 4, eye: 0, sy: 1, sx: 1 }],
        [17, 'outBack', { tr: 4, hx: 3, hy: 2, r: 0.5, fa1: 22, fa2: 44, bl: 104, x: 12, nr: -1, flx: 8, blx: -4 }],
        [24, 'inOutCubic', Object.assign({}, base, { x: 12, flx: 0, blx: 0, r: 0, hx: 0 })],
      ],
      ev: [[5, 'sfx', 'swing'], [6, 'hit', 'bs_l1'], [9, 'hitoff'], [16, 'step', 'F']],
      cancel: [[11, 24, ['light', 'heavy', 'spell', 'jump', 'guard', 'dash']]],
      trail: [5, 12],
    };
  }

  const clipsFor = cls => ({
    [`k_idle_${cls}`]: idle(POSE[cls]),
    [`k_walk_${cls}`]: walk(POSE[cls]),
  });

  function defineAll() {
    A.define(clipsFor('broad'));
    A.define({ k_light1_broad: light1Broad(POSE.broad) });
  }
  return { POSE, defineAll, idle, walk };
})();

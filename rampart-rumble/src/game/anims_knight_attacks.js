/* Rampart Rumble — knight attack clips, three sword classes with distinct movesets.
   Timing follows the Animation Bible §2.6 (antic / active / hold / recovery).
   BROAD  (sword & shield, balanced): down-cut, rising backhand, shield-shove + stab, leaping chop;
          heavy Shield Charge; launcher Uppercut; air slash; Plunge.
   GREAT  (greatsword on the shoulder, slow & huge): shoulder chop, rising cleave, Whirl (spin),
          Bonk (ground chop); heavy Tee Off (golf swing, super armour); launcher Pop Fly; air Chop;
          Meteor.
   RAPIER (fast thrusts): jab, high jab, flick cut, Lunge; heavy Flurry (5 thrusts); launcher
          Pirouette Flick; diving stab; Pin Drop.
   Events: hit/hitoff (frame-data box in data/moves.js), sfx, step, dust, shake, fx, armor (super
   armour on/off), float (air hang frames), slam (dive begins), launch. */
'use strict';

RR.KnightAttacks = (function () {
  const X = (...o) => Object.assign({}, ...o);
  const AIR = { fly: -18, bly: -12, flx: 10, blx: -12 };
  const AIRL = ['light', 'heavy', 'spell'];

  function build(P, ALL) {
    const b = P.broad, g = P.great, r = P.rapier;
    const atk = (cls, o) => X({ blend: 2, drag: 1, rootMotion: true, life: { breathe: 0, shift: 0, lean: 0.3 }, next: `k_idle_${cls}` }, o);
    const air = (cls, o) => X({ blend: 2, drag: 1, life: { breathe: 0, shift: 0, lean: 0 }, next: `k_fall_${cls}` }, o);
    const C = {};

    /* ================================================================ BROAD
       L1 — quick forward down-cut: 5f coil (sword cocked behind the head, body sinks, effort
       face), 2f whip to 58° with smear, 2f hold, follow-through past the target, outBack settle. */
    C.k_light1_broad = atk('broad', {
      len: 24,
      keys: [
        [0, 'outQuad', X(b, { wz: -10, x: 0 })],
        [5, 'outCubic', { tr: -9, hx: -5, hy: 3, r: -3, fa1: 196, fa2: 52, bl: 252, ba1: 74, ba2: 16, nr: -6, eye: 8, flx: 4, blx: -4, sy: 0.97, sx: 1.03 }],
        [7, 'outExpo', { tr: 12, hx: 9, hy: 1, r: 3, x: 10, fa1: 86, fa2: 4, bl: 58, wsx: 1.5, ba1: 40, ba2: 30, nr: 4, flx: 16, blx: -10, sy: 1.04, sx: 0.97, wz: 0, eye: 3 }],
        [9, 'hold', { wsx: 1.15 }],
        [12, 'outQuad', { tr: 13, r: 2, fa1: 42, fa2: -4, bl: 18, wsx: 1, x: 13, nr: 4, sy: 1, sx: 1 }],
        [17, 'outBack', { tr: 4, hx: 3, hy: 2, r: 0.5, fa1: 22, fa2: 44, bl: 104, x: 12, nr: -1, flx: 8, blx: -4, eye: 0 }],
        [24, 'inOutCubic', X(b, { x: 12, flx: 0, blx: 0, r: 0, hx: 0 })],
      ],
      ev: [[5, 'sfx', 'swing'], [6, 'hit', 'bs_l1'], [9, 'hitoff'], [16, 'step', 'F']],
      cancel: [[11, 24, ALL]], trail: [5, 12],
    });
    /* L2 — rising backhand: from the low follow-through the blade dips behind the heel, then
       whips up through the target; the body uncoils onto its toes, head tipping back after it. */
    C.k_light2_broad = atk('broad', {
      len: 26,
      keys: [
        [0, 'outQuad', X(b, { fa1: 42, fa2: -4, bl: 18, tr: 12, hx: 4, x: 0, wz: 0 })],
        [4, 'outCubic', { fa1: 14, fa2: 26, bl: -44, tr: 15, hx: 3, hy: 6, nr: 6, eye: 8, sy: 0.96, sx: 1.03, flx: 6, blx: -6, ba1: 30 }],
        [7, 'outExpo', { fa1: 150, fa2: 22, bl: 168, wsx: 1.45, tr: -8, hx: -2, hy: 0, nr: -8, sy: 1.06, sx: 0.96, x: 9, eye: 3, flx: 12, blx: -8, ba1: 76, ba2: 10 }],
        [9, 'hold', { wsx: 1.12 }],
        [13, 'outQuad', { fa1: 168, fa2: 30, bl: 212, wsx: 1, tr: -9, nr: -9, x: 11 }],
        [19, 'outBack', { fa1: 30, fa2: 58, bl: 138, tr: 4, hx: 0, hy: 3, nr: -1, sy: 1, sx: 1, flx: 6, blx: -4, ba1: 56, ba2: 26, eye: 0 }],
        [26, 'inOutCubic', X(b, { x: 11, flx: 0, blx: 0 })],
      ],
      ev: [[4, 'sfx', 'swing'], [6, 'hit', 'bs_l2'], [9, 'hitoff'], [18, 'step', 'F']],
      cancel: [[12, 26, ALL]], trail: [4, 13],
    });
    /* L3 — one-two: the shield punches out first (small shove), the sword chambers at the hip,
       then a straight stab past the shield with a long step. Boxer's rhythm: pa-POW. */
    C.k_light3_broad = atk('broad', {
      len: 28,
      keys: [
        [0, 'outQuad', X(b, { x: 0 })],
        [4, 'outCubic', { ba1: 92, ba2: -4, ba3: 6, shz: 1, x: 6, tr: 8, hy: 4, fa1: -24, fa2: 104, bl: 96, nr: 2, eye: 8, flx: 10, blx: -6 }],
        [6, 'hold', {}],
        [9, 'outExpo', { fa1: 88, fa2: 0, bl: 92, wsx: 1.6, ba1: 36, ba2: 44, ba3: -6, shz: 0, tr: 14, hx: 10, hy: 6, x: 24, flx: 22, blx: -14, sx: 1.05, sy: 0.97, nr: 6, eye: 3 }],
        [11, 'hold', { wsx: 1.15 }],
        [15, 'outQuad', { fa1: 78, fa2: 8, bl: 100, wsx: 1, tr: 10, hx: 6, x: 26 }],
        [21, 'outBack', { fa1: 24, fa2: 58, bl: 122, tr: 3, hx: 1, hy: 2, flx: 6, blx: -4, sx: 1, sy: 1, ba1: 56, ba2: 26, ba3: -6, eye: 0 }],
        [28, 'inOutCubic', X(b, { x: 26, hx: 0, flx: 0, blx: 0 })],
      ],
      ev: [[4, 'sfx', 'shield'], [4, 'hit', 'bs_l3a'], [6, 'hitoff'], [8, 'sfx', 'swingLight'], [8, 'hit', 'bs_l3'], [11, 'hitoff'], [20, 'step', 'F']],
      cancel: [[14, 28, ALL]], trail: [8, 12],
    });
    /* L4 — finisher: squash, hop (stretch at the top, sword hoisted behind the head, hang 2f),
       then a full-body chop that crunches into a low crouch. Dust ring, shake, big knockback. */
    C.k_light4_broad = atk('broad', {
      len: 40,
      keys: [
        [0, 'outQuad', X(b, { x: 0, y: 0, wz: -10 })],
        [6, 'outCubic', { hy: 13, sy: 0.9, sx: 1.08, tr: -6, fa1: 200, fa2: 40, bl: 250, ba1: 30, ba2: 40, nr: -4, eye: 8, flx: 6, blx: -8 }],
        [11, 'outQuad', { y: -34, hy: 0, sy: 1.08, sx: 0.94, fa1: 206, fa2: 20, bl: 206, tr: -10, nr: -8, x: 12, fly: -14, bly: -10, flx: 8, blx: -8 }],
        [13, 'inOutSine', { y: -38, fa1: 210, bl: 216, sy: 1.04, sx: 0.97 }],
        [16, 'inCubic', { y: 0, hy: 15, sy: 0.87, sx: 1.1, fa1: 70, fa2: -2, bl: 16, wsx: 1.55, tr: 22, nr: 10, x: 30, fly: 0, bly: 0, flx: 22, blx: -14, wz: 0, eye: 3, ba1: 20, ba2: 50 }],
        [19, 'hold', { wsx: 1.1 }],
        [26, 'outQuad', { hy: 9, sy: 0.97, sx: 1.02, tr: 14, bl: 22, wsx: 1 }],
        [33, 'outBack', { fa1: 26, fa2: 60, bl: 128, tr: 4, hy: 3, nr: -2, flx: 8, blx: -6, sy: 1, sx: 1, ba1: 56, ba2: 26, eye: 0 }],
        [40, 'inOutCubic', X(b, { x: 30, flx: 0, blx: 0 })],
      ],
      ev: [[6, 'sfx', 'hup'], [12, 'sfx', 'swingHeavy'], [15, 'hit', 'bs_l4'], [19, 'hitoff'], [16, 'shake', 0.3], [16, 'dust', 'ring'], [16, 'step', 'F']],
      cancel: [[28, 40, ALL]], trail: [12, 19],
    });
    /* HEAVY — Shield Charge: crouch behind the shield with a shiver of effort (super armour),
       explode forward with pumping legs, crunch through, then a cocky sword flourish. */
    C.k_heavy_broad = atk('broad', {
      len: 52,
      keys: [
        [0, 'outQuad', X(b, { x: 0 })],
        [8, 'outCubic', { x: -6, hy: 12, tr: 10, sy: 0.92, sx: 1.06, ba1: 84, ba2: 14, ba3: 4, shz: 1, fa1: -34, fa2: 70, bl: 250, nr: 8, eye: 3, flx: 4, blx: -12 }],
        [11, 'inOutSine', { x: -8, hy: 13, tr: 12, hdx: 1 }],
        [14, 'inOutSine', { x: -7, hy: 12, tr: 11, hdx: -1 }],
        [17, 'outExpo', { x: 40, tr: 22, hy: 6, ba1: 98, ba2: -2, flx: 26, blx: -24, sx: 1.08, sy: 0.95, hdx: 0, nr: 10 }],
        [21, 'inOutSine', { x: 76, flx: -12, blx: 18, fly: -8, hy: 9 }],
        [25, 'inOutSine', { x: 104, flx: 24, blx: -20, fly: 0, bly: -8, hy: 8 }],
        [27, 'outQuad', { x: 110, ba1: 104, ba2: -8, tr: 24, bly: 0 }],
        [30, 'hold', {}],
        [38, 'outBack', { x: 114, tr: 2, hy: 4, shz: 0, ba1: 56, ba2: 26, ba3: -6, fa1: 70, fa2: 30, bl: 170, nr: -4, eye: 6, sx: 1, sy: 1, flx: 6, blx: -6 }],
        [44, 'outQuad', { fa1: 30, fa2: 50, bl: 296 }],
        [52, 'inOutCubic', X(b, { x: 114, flx: 0, blx: 0, eye: 0 })],
      ],
      ev: [[0, 'armor', 1], [8, 'sfx', 'hup'], [17, 'sfx', 'dash'], [17, 'dust', 'kick'], [18, 'hit', 'bs_hv'], [30, 'hitoff'], [21, 'step', 'F'], [25, 'step', 'B'], [30, 'armor', 0], [42, 'sfx', 'swingLight']],
      cancel: [[40, 52, ALL]], trail: [40, 48],
    });
    /* LAUNCHER — Uppercut: drop low with the blade trailing behind the heel, explode upward
       onto the toes, blade sweeping ground-to-sky. Jump-cancel window to chase the juggle. */
    C.k_up_broad = atk('broad', {
      len: 36,
      keys: [
        [0, 'outQuad', X(b, { x: 0, y: 0 })],
        [6, 'outCubic', { hy: 14, tr: 16, fa1: -40, fa2: 12, bl: -62, nr: 8, sy: 0.9, sx: 1.07, eye: 8, flx: 8, blx: -12, ba1: 20 }],
        [10, 'outExpo', { y: -22, hy: 0, tr: -12, nr: -10, fa1: 172, fa2: 8, bl: 176, wsx: 1.5, sy: 1.1, sx: 0.92, fly: -6, bly: -12, x: 12, eye: 3, ba1: 80, ba2: 10 }],
        [12, 'hold', { wsx: 1.15 }],
        [17, 'outQuad', { y: -26, fa1: 182, bl: 204, wsx: 1, tr: -10 }],
        [23, 'inQuad', { y: 0, hy: 9, sy: 0.94, sx: 1.05, fly: 0, bly: 0, fa1: 120, fa2: 30, bl: 160, tr: 2 }],
        [36, 'outBack', X(b, { x: 12, flx: 0, blx: 0, eye: 0, sy: 1, sx: 1 })],
      ],
      ev: [[5, 'sfx', 'hup'], [8, 'sfx', 'swing'], [9, 'hit', 'bs_up'], [12, 'hitoff'], [23, 'step', 'F'], [23, 'dust', 'land']],
      cancel: [[11, 22, ['jump']], [24, 36, ALL]], trail: [8, 17],
    });
    /* AIR — a tucked, snappy downward diagonal slash; the hit hangs the knight briefly. */
    C.k_air_broad = air('broad', {
      len: 22,
      keys: [
        [0, 'outQuad', X(b, AIR, { hy: 3, fa1: 150, fa2: 24, bl: 210, wz: -10 })],
        [4, 'outCubic', { fa1: 200, fa2: 34, bl: 252, tr: -8, eye: 8 }],
        [6, 'outExpo', { fa1: 72, fa2: 0, bl: 40, wsx: 1.5, tr: 14, wz: 0, eye: 3, nr: 4, fly: -22, bly: -6 }],
        [8, 'hold', { wsx: 1.1 }],
        [12, 'outQuad', { fa1: 40, bl: 12, tr: 12, wsx: 1 }],
        [22, 'inOutCubic', X(b, AIR, { hy: 3, fa1: 110, fa2: 34, bl: 150, tr: 3, eye: 0 })],
      ],
      ev: [[4, 'sfx', 'swing'], [5, 'hit', 'bs_air'], [8, 'hitoff'], [5, 'float', 8]],
      cancel: [[12, 22, AIRL]], trail: [4, 12],
    });
    /* SLAM — Plunge: rise and raise the sword in both arms, flip it point-down and drop like a
       stone (held until touchdown), then slamland: crunch, dust ring, shockwave. */
    C.k_slam_broad = air('broad', {
      len: 14, next: null,
      keys: [
        [0, 'outQuad', X(b, AIR, { hy: 3 })],
        [5, 'outCubic', { y: -12, fa1: 190, fa2: 8, bl: 182, ba1: 170, ba2: 10, tr: -6, nr: -8, eye: 8, wz: -10, fly: -10, bly: -10, sy: 1.06, sx: 0.95 }],
        [9, 'outExpo', { y: 0, fa1: 14, fa2: -6, bl: 0, ba1: -6, ba2: 20, tr: 12, nr: 8, wz: 0, fly: -20, bly: -20, hy: 6, sy: 1.08, sx: 0.94, wsx: 1.3, eye: 3 }],
        [14, 'inOutSine', { wsx: 1.15 }],
      ],
      ev: [[0, 'float', 10], [9, 'slam'], [9, 'sfx', 'swingHeavy']], trail: [6, 14],
    });
    C.k_slamland_broad = atk('broad', {
      len: 30, rootMotion: false,
      keys: [
        [0, 'hold', X(b, { hy: 20, sy: 0.84, sx: 1.14, tr: 18, nr: 10, fa1: 12, fa2: -4, bl: 0, ba1: -6, ba2: 20, flx: 16, blx: -16, fly: 0, bly: 0, eye: 3, wsx: 1, y: 0 })],
        [6, 'outQuad', { hy: 16, sy: 0.92, sx: 1.06 }],
        [14, 'outQuad', { hy: 8, tr: 8, fa1: 30, fa2: 30, bl: 70, sy: 1, sx: 1, ba1: 40 }],
        [30, 'outBack', X(b, { flx: 0, blx: 0, eye: 0 })],
      ],
      ev: [[0, 'hit', 'bs_slam'], [0, 'shake', 0.45], [0, 'dust', 'ring'], [0, 'sfx', 'slam'], [0, 'fx', 'ring'], [4, 'hitoff']],
      cancel: [[18, 30, ALL]],
    });

    /* ================================================================ GREAT
       L1 — Shoulder Chop: heave the blade off the shoulder (8f), crash it down diagonally with
       the whole body, 4f hold, blade bites the dirt, hoist it back onto the shoulder. */
    C.k_light1_great = atk('great', {
      len: 34,
      keys: [
        [0, 'outQuad', X(g, { x: 0 })],
        [8, 'outCubic', { fa1: 196, fa2: 40, bl: 226, tr: -10, hx: -6, hy: 8, nr: -6, eye: 8, sy: 0.95, sx: 1.04, ba1: 60, ba2: 30, flx: 6, blx: -10, r: -3 }],
        [11, 'outExpo', { fa1: 78, fa2: 0, bl: 44, wsx: 1.5, tr: 18, hx: 10, hy: 6, nr: 8, x: 16, wz: 0, eye: 3, sy: 1.03, sx: 0.98, flx: 20, blx: -12, r: 3, ba1: -10, ba2: 40 }],
        [15, 'hold', { wsx: 1.15 }],
        [19, 'outQuad', { fa1: 36, fa2: 0, bl: 6, tr: 22, wsx: 1, x: 20, hy: 10, r: 2 }],
        [24, 'inOutSine', { fa1: 40, fa2: 70, bl: 140, tr: 12, hy: 7, wz: -10 }],
        [29, 'outBack', { fa1: 46, fa2: 102, bl: 232, tr: 7, hx: 2, hy: 5, nr: 1, eye: 0, r: 0, flx: 6, blx: -6, ba1: 24, ba2: 34 }],
        [34, 'inOutCubic', X(g, { x: 20, hx: 0 })],
      ],
      ev: [[7, 'sfx', 'hup'], [9, 'sfx', 'swingHeavy'], [10, 'hit', 'gs_l1'], [15, 'hitoff'], [19, 'dust', 'skid'], [18, 'step', 'F']],
      cancel: [[18, 34, ALL]], trail: [9, 19],
    });
    /* L2 — Rising Cleave: the blade drags back low behind the heel, then the knight heaves it
       up through the target, rising onto the front toe, blade flung up over the shoulder. */
    C.k_light2_great = atk('great', {
      len: 36,
      keys: [
        [0, 'outQuad', X(g, { fa1: 36, fa2: 0, bl: 6, tr: 20, hy: 10, wz: 0, x: 0 })],
        [7, 'outCubic', { fa1: -10, fa2: 10, bl: -50, tr: 22, hy: 14, nr: 10, eye: 8, sy: 0.92, sx: 1.06, flx: 8, blx: -14, ba1: 0 }],
        [11, 'outExpo', { fa1: 160, fa2: 16, bl: 172, wsx: 1.5, tr: -10, hy: 2, nr: -10, sy: 1.08, sx: 0.94, x: 18, eye: 3, fly: -4, ba1: 70 }],
        [15, 'hold', { wsx: 1.15 }],
        [20, 'outQuad', { fa1: 176, fa2: 20, bl: 214, wsx: 1, tr: -12, wz: -10, x: 22, fly: 0 }],
        [28, 'outBack', { fa1: 52, fa2: 102, bl: 234, tr: 7, hy: 5, nr: 1, sy: 1, sx: 1, eye: 0, ba1: 24, flx: 6, blx: -6 }],
        [36, 'inOutCubic', X(g, { x: 22 })],
      ],
      ev: [[6, 'sfx', 'hup'], [9, 'sfx', 'swingHeavy'], [10, 'hit', 'gs_l2'], [15, 'hitoff'], [20, 'step', 'F']],
      cancel: [[20, 36, ALL]], trail: [9, 20],
    });
    /* L3 — Whirl: coil with the blade low behind, swing it out level and let it carry the knight
       round a full turn (cartoon turn: sx 1 → 0 → −1 → 0 → 1), hitting all around. */
    C.k_light3_great = atk('great', {
      len: 40,
      keys: [
        [0, 'outQuad', X(g, { x: 0, sx: 1 })],
        [8, 'outCubic', { fa1: -30, fa2: 60, bl: 260, tr: -4, hy: 10, nr: 4, eye: 8, flx: 8, blx: -10, ba1: 60, sx: 1.04, sy: 0.95 }],
        [11, 'outExpo', { fa1: 92, fa2: 0, bl: 94, wz: 0, wsx: 1.45, tr: 8, hy: 8, x: 10, eye: 3, ba1: -20, sy: 1, sx: 1 }],
        [14, 'inQuad', { sx: 0.3, x: 14 }],
        [17, 'outQuad', { sx: -1, x: 18 }],
        [20, 'inQuad', { sx: -0.3, x: 20 }],
        [23, 'outQuad', { sx: 1, x: 22, wsx: 1.2 }],
        [25, 'hold', { wsx: 1 }],
        [32, 'outBack', { fa1: 46, fa2: 102, bl: 232, wz: -10, tr: 7, hy: 5, eye: 0, ba1: 24, flx: 6, blx: -6 }],
        [40, 'inOutCubic', X(g, { x: 22, sx: 1 })],
      ],
      ev: [[7, 'sfx', 'hup'], [10, 'sfx', 'spin'], [10, 'hit', 'gs_l3'], [25, 'hitoff'], [17, 'step', 'B'], [23, 'step', 'F']],
      cancel: [[30, 40, ALL]], trail: [10, 25],
    });
    /* L4 — Bonk: a long heave overhead (10f, then a 4f straining hold), the blade comes down
       like a falling tree; ground ring, heavy shake, the knight's whole body follows through. */
    C.k_light4_great = atk('great', {
      len: 48,
      keys: [
        [0, 'outQuad', X(g, { x: 0, y: 0 })],
        [10, 'outCubic', { fa1: 200, fa2: 20, bl: 196, tr: -12, hy: 12, nr: -10, sy: 0.9, sx: 1.08, eye: 8, ba1: 150, ba2: 20, flx: 8, blx: -12, r: -2 }],
        [14, 'inOutSine', { fa1: 204, bl: 204, tr: -13, hy: 13, sy: 0.89, r: -3 }],
        [18, 'inCubic', { fa1: 64, fa2: -4, bl: 4, wsx: 1.6, wz: 0, tr: 28, hy: 18, nr: 14, sy: 0.86, sx: 1.12, x: 24, eye: 3, ba1: -20, ba2: 30, flx: 24, blx: -16, r: 4 }],
        [23, 'hold', { wsx: 1.1 }],
        [30, 'outQuad', { tr: 20, hy: 12, sy: 0.95, sx: 1.04, wsx: 1 }],
        [34, 'inOutSine', { fa1: 40, fa2: 70, bl: 140, tr: 12, hy: 8, wz: -10 }],
        [40, 'outBack', { fa1: 46, fa2: 100, bl: 232, tr: 7, hy: 5, nr: 1, eye: 0, sy: 1, sx: 1, ba1: 24, ba2: 34, flx: 6, blx: -6, r: 0 }],
        [48, 'inOutCubic', X(g, { x: 24 })],
      ],
      ev: [[9, 'sfx', 'hup'], [15, 'sfx', 'swingHeavy'], [17, 'hit', 'gs_l4'], [23, 'hitoff'], [18, 'shake', 0.4], [18, 'dust', 'ring'], [18, 'fx', 'ring'], [18, 'sfx', 'slam']],
      cancel: [[36, 48, ALL]], trail: [15, 23],
    });
    /* HEAVY — Tee Off: addresses the "ball" (blade low in front, knees bent), a slow backswing
       that raises the blade high behind (super armour, a shiver of effort at the top), then an
       enormous swing down through the ball and up — foes sail off; holds the follow-through and
       chuckles. 286° of arc through the bottom. */
    C.k_heavy_great = atk('great', {
      len: 60,
      keys: [
        [0, 'outQuad', X(g, { x: 0 })],
        [8, 'outCubic', { fa1: 20, fa2: 16, bl: 14, wz: 0, tr: 22, hy: 14, nr: 12, eye: 3, sy: 0.92, sx: 1.06, flx: 10, blx: -14, ba1: 30, ba2: 20, r: 2 }],
        [18, 'inOutCubic', { fa1: -120, fa2: 40, bl: -136, wz: -10, tr: 12, hy: 12, nr: 6, eye: 8, x: -6, sy: 0.94, sx: 1.05, ba1: -60, ba2: 30, r: -2 }],
        [21, 'inOutSine', { fa1: -124, bl: -140, hdx: 1, tr: 11 }],
        [24, 'inOutSine', { fa1: -125, bl: -142, hdx: -1, tr: 11 }],
        [27, 'outExpo', { fa1: 150, fa2: 10, bl: 150, wsx: 1.6, wz: 0, tr: -14, hy: 4, nr: -12, x: 20, sy: 1.08, sx: 0.94, eye: 3, ba1: 90, ba2: 0, fly: -6, r: -4, hdx: 0 }],
        [31, 'hold', { wsx: 1.15 }],
        [38, 'outQuad', { fa1: 190, fa2: 20, bl: 230, wz: -10, tr: -16, nr: -14, wsx: 1, x: 24, fly: 0, r: -3 }],
        [48, 'outBack', { fa1: 52, fa2: 102, bl: 236, tr: 7, hy: 5, nr: 1, eye: 6, sy: 1, sx: 1, ba1: 24, ba2: 34, flx: 6, blx: -6, r: 0 }],
        [60, 'inOutCubic', X(g, { x: 24, eye: 0 })],
      ],
      ev: [[0, 'armor', 1], [10, 'sfx', 'hup'], [25, 'sfx', 'swingHeavy'], [26, 'hit', 'gs_hv'], [31, 'hitoff'], [27, 'shake', 0.3], [32, 'armor', 0], [48, 'sfx', 'laugh']],
      cancel: [[50, 60, ALL]], trail: [25, 38],
    });
    /* LAUNCHER — Pop Fly: squat with the blade low in front, then a vertical bat-swing that
       pops the foe straight up; little hop at the top. */
    C.k_up_great = atk('great', {
      len: 42,
      keys: [
        [0, 'outQuad', X(g, { x: 0, y: 0 })],
        [8, 'outCubic', { fa1: 10, fa2: 10, bl: -20, wz: 0, tr: 18, hy: 16, nr: 10, eye: 8, sy: 0.9, sx: 1.08, flx: 6, blx: -14, ba1: -10 }],
        [12, 'outExpo', { fa1: 178, fa2: 2, bl: 184, wsx: 1.5, tr: -14, hy: 0, nr: -14, y: -16, sy: 1.1, sx: 0.92, eye: 3, ba1: 120, fly: -6, bly: -10, x: 10 }],
        [16, 'hold', { wsx: 1.15 }],
        [22, 'outQuad', { fa1: 186, bl: 200, wsx: 1, y: -18, wz: -10 }],
        [28, 'inQuad', { y: 0, hy: 10, sy: 0.93, sx: 1.05, fly: 0, bly: 0, fa1: 120, bl: 220, tr: 4 }],
        [42, 'outBack', X(g, { x: 10, eye: 0, sy: 1, sx: 1 })],
      ],
      ev: [[7, 'sfx', 'hup'], [10, 'sfx', 'swingHeavy'], [11, 'hit', 'gs_up'], [16, 'hitoff'], [28, 'dust', 'land'], [28, 'step', 'F']],
      cancel: [[14, 26, ['jump']], [30, 42, ALL]], trail: [10, 22],
    });
    /* AIR — Chop: hangs in the air while hauling the blade overhead, then a big downward chop. */
    C.k_air_great = air('great', {
      len: 30,
      keys: [
        [0, 'outQuad', X(g, AIR, { hy: 6, fa1: 190, fa2: 20, bl: 206 })],
        [6, 'outCubic', { fa1: 206, bl: 220, tr: -10, eye: 8, sy: 1.04, sx: 0.97 }],
        [9, 'outExpo', { fa1: 70, fa2: 0, bl: 30, wsx: 1.5, tr: 18, wz: 0, eye: 3, nr: 8, sy: 1, sx: 1 }],
        [12, 'hold', { wsx: 1.1 }],
        [18, 'outQuad', { fa1: 40, bl: 10, tr: 16, wsx: 1 }],
        [30, 'inOutCubic', X(g, AIR, { hy: 6, fa1: 60, fa2: 60, bl: 120, tr: 6, eye: 0, wz: 0 })],
      ],
      ev: [[0, 'float', 12], [7, 'sfx', 'swingHeavy'], [8, 'hit', 'gs_air'], [12, 'hitoff']],
      cancel: [[18, 30, AIRL]], trail: [7, 18],
    });
    /* SLAM — Meteor: rears back in the air, then drops blade-first; slamland chops on contact. */
    C.k_slam_great = air('great', {
      len: 14, next: null,
      keys: [
        [0, 'outQuad', X(g, AIR, { hy: 6 })],
        [6, 'outCubic', { y: -14, fa1: 200, fa2: 10, bl: 200, tr: -12, nr: -10, eye: 8, sy: 1.06, sx: 0.95, fly: -8, bly: -8 }],
        [10, 'outExpo', { y: 0, fa1: 150, fa2: 0, bl: 150, wz: 0, tr: 4, eye: 3, fly: -24, bly: -20, wsx: 1.2, sy: 1, sx: 1 }],
        [14, 'inOutSine', { wsx: 1.1 }],
      ],
      ev: [[0, 'float', 12], [10, 'slam'], [10, 'sfx', 'swingHeavy']], trail: [6, 14],
    });
    C.k_slamland_great = atk('great', {
      len: 40, rootMotion: false,
      keys: [
        [0, 'hold', X(g, { hy: 10, fa1: 120, fa2: 0, bl: 80, wsx: 1.5, wz: 0, tr: 14, nr: 6, fly: 0, bly: 0, flx: 16, blx: -16, eye: 3, y: 0 })],
        [2, 'outExpo', { hy: 22, sy: 0.84, sx: 1.15, tr: 30, nr: 14, fa1: 60, fa2: -4, bl: 2, wsx: 1.1, ba1: -20 }],
        [8, 'outQuad', { hy: 18, sy: 0.92, sx: 1.06, wsx: 1 }],
        [20, 'outQuad', { hy: 10, tr: 16, sy: 1, sx: 1, fa1: 40, bl: 40 }],
        [26, 'inOutSine', { fa1: 40, fa2: 70, bl: 140, tr: 12, hy: 8, wz: -10 }],
        [32, 'outBack', { fa1: 46, fa2: 100, bl: 232, tr: 7, hy: 5, nr: 1, eye: 0, ba1: 24, flx: 6, blx: -6 }],
        [40, 'inOutCubic', X(g)],
      ],
      ev: [[2, 'hit', 'gs_slam'], [2, 'shake', 0.55], [2, 'dust', 'ring'], [2, 'fx', 'ring'], [2, 'sfx', 'slam'], [6, 'hitoff']],
      cancel: [[28, 40, ALL]], trail: [0, 4],
    });

    /* ================================================================ RAPIER
       L1 — Jab: 3f retract (elbow back, weight back), 2f snap-thrust with a long smear and a step,
       2f hold, spring back to guard. Precise and fast. */
    C.k_light1_rapier = atk('rapier', {
      len: 16,
      keys: [
        [0, 'outQuad', X(r, { x: 0 })],
        [3, 'outCubic', { fa1: 40, fa2: 70, bl: 96, tr: -6, hx: -3, hy: 8, eye: 8, flx: 8, blx: -10 }],
        [5, 'outExpo', { fa1: 92, fa2: 0, bl: 92, wsx: 1.6, tr: 8, hx: 8, hy: 7, x: 14, flx: 22, blx: -12, eye: 3, sx: 1.04, sy: 0.97 }],
        [7, 'hold', { wsx: 1.1 }],
        [11, 'outBack', { fa1: 70, fa2: 16, bl: 97, wsx: 1, tr: -2, hx: 1, x: 14, flx: 12, sx: 1, sy: 1, eye: 0 }],
        [16, 'inOutCubic', X(r, { x: 14, hx: 0 })],
      ],
      ev: [[3, 'sfx', 'swingLight'], [4, 'hit', 'rs_l1'], [7, 'hitoff'], [10, 'step', 'F']],
      cancel: [[7, 16, ALL]], trail: [4, 8],
    });
    /* L2 — High Jab: a rising thrust at the face, chin up, back foot skipping in. */
    C.k_light2_rapier = atk('rapier', {
      len: 18,
      keys: [
        [0, 'outQuad', X(r, { x: 0 })],
        [3, 'outCubic', { fa1: 60, fa2: 80, bl: 118, tr: -6, hy: 9, eye: 8, nr: -6 }],
        [5, 'outExpo', { fa1: 118, fa2: 0, bl: 120, wsx: 1.6, tr: 4, hx: 6, hy: 5, x: 12, blx: -2, flx: 20, nr: -8, eye: 3 }],
        [7, 'hold', { wsx: 1.1 }],
        [12, 'outBack', { fa1: 70, fa2: 18, bl: 100, wsx: 1, tr: -3, hx: 0, x: 14, eye: 0 }],
        [18, 'inOutCubic', X(r, { x: 14 })],
      ],
      ev: [[3, 'sfx', 'swingLight'], [4, 'hit', 'rs_l2'], [7, 'hitoff'], [11, 'step', 'B']],
      cancel: [[7, 18, ALL]], trail: [4, 8],
    });
    /* L3 — Flick Cut: the wrist flips the point up, then flicks a fast diagonal cut downward. */
    C.k_light3_rapier = atk('rapier', {
      len: 20,
      keys: [
        [0, 'outQuad', X(r, { x: 0 })],
        [3, 'outCubic', { fa1: 150, fa2: 20, bl: 176, tr: -6, hy: 7, eye: 8, nr: -6, ba1: -20 }],
        [6, 'outExpo', { fa1: 60, fa2: 4, bl: 26, wsx: 1.4, tr: 10, hy: 8, x: 10, eye: 3, nr: 2, flx: 16 }],
        [8, 'hold', { wsx: 1.05 }],
        [13, 'outBack', { fa1: 62, fa2: 20, bl: 96, wsx: 1, tr: -2, x: 12, eye: 0 }],
        [20, 'inOutCubic', X(r, { x: 12 })],
      ],
      ev: [[3, 'sfx', 'swingLight'], [5, 'hit', 'rs_l3'], [8, 'hitoff']],
      cancel: [[8, 20, ALL]], trail: [3, 9],
    });
    /* L4 — Lunge: coils low, then a full fencing lunge — front foot flies forward, back arm flings
       back for balance, a long stretched thrust; holds the line, then recovers to en garde. */
    C.k_light4_rapier = atk('rapier', {
      len: 30,
      keys: [
        [0, 'outQuad', X(r, { x: 0 })],
        [5, 'outCubic', { fa1: 30, fa2: 80, bl: 94, tr: -8, hx: -6, hy: 12, nr: -6, eye: 8, flx: 4, blx: -4, ba1: -50, ba2: 20, sy: 0.95, sx: 1.04 }],
        [8, 'outExpo', { fa1: 90, fa2: 0, bl: 91, wsx: 1.7, tr: 16, hx: 14, hy: 16, x: 48, flx: 40, blx: -30, ba1: -80, ba2: 0, nr: 4, eye: 3, sy: 0.97, sx: 1.06 }],
        [11, 'hold', { wsx: 1.2 }],
        [18, 'outQuad', { wsx: 1, tr: 12, x: 50 }],
        [24, 'outBack', { fa1: 66, fa2: 18, bl: 98, tr: -3, hx: 0, hy: 6, flx: 10, blx: -8, ba1: -34, ba2: 40, sy: 1, sx: 1, x: 52, eye: 0 }],
        [30, 'inOutCubic', X(r, { x: 52 })],
      ],
      ev: [[4, 'sfx', 'hup'], [7, 'sfx', 'swing'], [7, 'hit', 'rs_l4'], [11, 'hitoff'], [8, 'dust', 'skid'], [8, 'step', 'F']],
      cancel: [[20, 30, ALL]], trail: [7, 12],
    });
    /* HEAVY — Flurry: draws back, then five machine-gun thrusts at varied heights, the last a
       long stretched finisher; the body inches forward with each. */
    const thrust = (t, h, x, big) => [t, 'outExpo', { fa1: 90 + h, fa2: 0, bl: 92 + h, wsx: big ? 1.8 : 1.6, tr: big ? 16 : 8, hx: big ? 12 : 6, x, eye: 3, flx: big ? 30 : 18 }];
    const retract = (t, x) => [t, 'inOutSine', { fa1: 50, fa2: 60, bl: 96, wsx: 1, tr: 2, hx: 0, x, flx: 12 }];
    C.k_heavy_rapier = atk('rapier', {
      len: 50,
      keys: [
        [0, 'outQuad', X(r, { x: 0 })],
        [8, 'outCubic', { fa1: 30, fa2: 90, bl: 96, tr: -10, hx: -6, hy: 10, nr: -8, eye: 8, sy: 0.94, sx: 1.05, flx: 6 }],
        thrust(11, 0, 6), retract(13, 8), thrust(15, 14, 12), retract(17, 14), thrust(19, -10, 18), retract(21, 20),
        thrust(23, 8, 24), retract(25, 26), thrust(28, 0, 34, true),
        [33, 'hold', { wsx: 1.1 }],
        [42, 'outBack', X(r, { x: 36, sy: 1, sx: 1, eye: 0 })],
        [50, 'inOutCubic', X(r, { x: 36 })],
      ],
      ev: [[10, 'sfx', 'swingLight'], [10, 'hit', 'rs_hv'], [12, 'hitoff'], [14, 'sfx', 'swingLight'], [14, 'hit', 'rs_hv'], [16, 'hitoff'],
        [18, 'sfx', 'swingLight'], [18, 'hit', 'rs_hv'], [20, 'hitoff'], [22, 'sfx', 'swingLight'], [22, 'hit', 'rs_hv'], [24, 'hitoff'],
        [27, 'sfx', 'swing'], [27, 'hit', 'rs_hv2'], [31, 'hitoff'], [28, 'step', 'F']],
      cancel: [[40, 50, ALL]], trail: [10, 30],
    });
    /* LAUNCHER — Pirouette Flick: dips, flicks the point straight up (launch), and the momentum
       spins the fencer round in a showy pirouette, landing back en garde. */
    C.k_up_rapier = atk('rapier', {
      len: 32,
      keys: [
        [0, 'outQuad', X(r, { x: 0, y: 0, sx: 1 })],
        [4, 'outCubic', { fa1: 20, fa2: 20, bl: 20, hy: 12, tr: 12, nr: 6, eye: 8, sy: 0.92, sx: 1.05 }],
        [7, 'outExpo', { fa1: 170, fa2: 4, bl: 176, wsx: 1.5, y: -20, hy: 2, tr: -10, nr: -10, sy: 1.08, sx: 0.94, eye: 3, fly: -8, bly: -12, x: 8 }],
        [9, 'hold', { wsx: 1.1 }],
        [12, 'inQuad', { sx: 0.3, y: -24, wsx: 1, sy: 1.04 }],
        [15, 'outQuad', { sx: -1 }],
        [18, 'inQuad', { sx: -0.3 }],
        [21, 'outQuad', { sx: 1, y: 0, hy: 8, fly: 0, bly: 0, fa1: 90, bl: 120, sy: 1 }],
        [32, 'outBack', X(r, { x: 8, eye: 0, sy: 1, sx: 1 })],
      ],
      ev: [[3, 'sfx', 'swingLight'], [6, 'hit', 'rs_up'], [9, 'hitoff'], [12, 'sfx', 'spin'], [21, 'step', 'F']],
      cancel: [[9, 18, ['jump']], [22, 32, ALL]], trail: [5, 10],
    });
    /* AIR — Diving Stab: tucks, then stabs diagonally down-forward with a hang on hit. */
    C.k_air_rapier = air('rapier', {
      len: 20,
      keys: [
        [0, 'outQuad', X(r, AIR, { hy: 6, fa1: 100, fa2: 30, bl: 80 })],
        [3, 'outCubic', { fa1: 40, fa2: 80, bl: 60, tr: -6, eye: 8 }],
        [5, 'outExpo', { fa1: 60, fa2: 0, bl: 50, wsx: 1.6, tr: 14, eye: 3 }],
        [7, 'hold', { wsx: 1.1 }],
        [12, 'outQuad', { wsx: 1, fa1: 70, bl: 70, tr: 4 }],
        [20, 'inOutCubic', X(r, AIR, { hy: 6, eye: 0 })],
      ],
      ev: [[3, 'sfx', 'swingLight'], [4, 'hit', 'rs_air'], [7, 'hitoff'], [4, 'float', 6]],
      cancel: [[9, 20, AIRL]], trail: [4, 8],
    });
    /* SLAM — Pin Drop: point raised to the sky, flipped straight down, plummets point-first. */
    C.k_slam_rapier = air('rapier', {
      len: 12, next: null,
      keys: [
        [0, 'outQuad', X(r, AIR, { hy: 6 })],
        [5, 'outCubic', { y: -10, fa1: 170, fa2: 10, bl: 180, tr: -6, nr: -8, eye: 8, sy: 1.05, sx: 0.96 }],
        [8, 'outExpo', { y: 0, fa1: 6, fa2: 0, bl: 2, wsx: 1.4, tr: 4, nr: 6, eye: 3, fly: -22, bly: -18, sy: 1.08, sx: 0.94 }],
        [12, 'inOutSine', { wsx: 1.2 }],
      ],
      ev: [[0, 'float', 8], [8, 'slam'], [8, 'sfx', 'swing']], trail: [5, 12],
    });
    C.k_slamland_rapier = atk('rapier', {
      len: 26, rootMotion: false,
      keys: [
        [0, 'hold', X(r, { hy: 16, sy: 0.86, sx: 1.12, tr: 12, nr: 8, fa1: 10, fa2: 0, bl: 2, fly: 0, bly: 0, flx: 12, blx: -12, eye: 3, wsx: 1, y: 0 })],
        [5, 'outQuad', { hy: 12, sy: 0.94, sx: 1.05 }],
        [12, 'outExpo', { hy: 2, sy: 1.05, sx: 0.97, tr: -4, fa1: 90, fa2: 0, bl: 120 }],
        [26, 'outBack', X(r, { eye: 0, sy: 1, sx: 1 })],
      ],
      ev: [[0, 'hit', 'rs_slam'], [0, 'shake', 0.3], [0, 'dust', 'ring'], [0, 'sfx', 'slam'], [3, 'hitoff'], [12, 'sfx', 'shing']],
      cancel: [[14, 26, ALL]],
    });
    return C;
  }

  function defineAll(P, ALL) { RR.Anim.define(build(P, ALL)); }
  return { defineAll };
})();

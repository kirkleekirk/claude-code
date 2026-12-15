/* Rampart Rumble — knight animation library (locomotion, air, guard, hurt, items, taunts,
   casts). Attacks live in anims_knight_attacks.js.
   Conventions (rig.js): arm angles 0 down / 90 forward / 180 up / 270 back; `bl` = blade angle
   in the same convention; r/tr/nr positive = lean forward; hy positive = hip drops (crouch);
   fly/bly negative = foot lifts; y negative = whole body rises. Stepped channels (eye, shz, wz)
   switch when a key is reached. Eyes: 0 normal 1 closed 2 hurt 3 angry 4 dead 5 dizzy 6 happy
   7 scared 8 effort 9 surprised.
   Naming: k_<move>_<class> for clips that start/end on a sword class's ready pose,
   k_<move> for class-agnostic clips. Every clip carries a Director's Note. */
'use strict';

RR.KnightAnims = (function () {
  const A = RR.Anim, X = (...o) => Object.assign({}, ...o);
  const CLASSES = ['broad', 'great', 'rapier'];
  const ALL = ['light', 'heavy', 'spell', 'jump', 'guard', 'dash'];

  /* ------------------------------------------------------------- ready poses
     (three-quarter camera: the near sword arm hangs at the back edge of the chest, the far
     arm holds the shield out in front of the body)
     broad: arm hanging, fist at the hip, the sword in a low guard across the waist so the chest
            and its emblem show above it; kite shield held out at the front of the body.
     great: greatsword resting on the near shoulder, blade behind the head, heavy stance.
     rapier: en garde, elbow bent at the hip and the blade levelled at the foe, buckler low
            at the front. */
  const POSE = {
    broad: { fa1: -2, fa2: 59, bl: 82, ba1: 55, ba2: 8, ba3: 0, tr: 3, nr: -2, hy: 1, wz: 0 },
    great: { fa1: 10, fa2: 150, bl: 232, ba1: 50, ba2: 10, ba3: -4, tr: 6, nr: 1, hy: 4, flx: 3, blx: -5, wz: -10 },
    rapier: { fa1: 12, fa2: 68, bl: 97, ba1: 45, ba2: 20, ba3: 8, tr: -3, nr: -5, hy: 6, flx: 10, blx: -8, wz: 0 },
  };
  /* class-agnostic neutral used by hurt / item / emote clips */
  const NEUTRAL = { fa1: 0, fa2: 62, bl: 108, ba1: 45, ba2: 25, ba3: 0, tr: 2, nr: 0, hy: 2, wz: 0, shz: 0, eye: 0 };
  /* lying on the back, body centred over the actor (root pivots at the soles) */
  const LYING = { r: -84, x: 80, y: -30, hy: 0, tr: -4, nr: -10, fa1: 120, fa2: 30, bl: 150, ba1: 150, ba2: 20, flx: 6, fly: -2, blx: -8, bly: -6, wz: 0, shz: 0 };
  /* tumble: rotate about the body centre, not the soles */
  const spin = (deg, cy = 100) => { const t = deg * Math.PI / 180; return { r: deg, x: -cy * Math.sin(t), y: -cy + cy * Math.cos(t) }; };
  /* the bases tuned for each class */
  const TUNE = {
    broad: { idle: { len: 96, k: 1 }, walk: {}, run: {} },
    great: {
      idle: { len: 120, k: 1.25 },
      walk: { len: 24, S: 27, lift: 12, D: 0.6, toe: 18, heel: 12, bob: 6.5, lean: 4, twist: 1.2, rock: 1.2, swingF: 4, swingB: 18, elbowF: 3, elbowB: 10, squash: 0.06, nod: 1.4, bladeSwing: 4, hxSwing: 2 },
      run: { len: 18, S: 30, lift: 20, D: 0.46, bob: 9, lean: 10, swingF: 6, swingB: 30, elbowF: 4, bladeSwing: 5 },
    },
    rapier: {
      idle: { len: 64, k: 1.1 },
      walk: { len: 18, S: 23, lift: 15, D: 0.54, toe: 24, heel: 14, bob: 4, lean: 2, twist: 1.2, rock: 0.7, swingF: 4, swingB: 8, elbowF: 3, elbowB: 6, squash: 0.04, nod: 1, bladeSwing: 3, hxSwing: 1 },
      run: { len: 14, S: 30, lift: 24, D: 0.4, bob: 6, lean: 12, swingF: 10, swingB: 22, bladeSwing: 6 },
    },
  };

  /* ===================================================================== IDLE
     Director's Note: a proud, bouncy little soldier at rest. Weight sinks on the beat and the
     chest puffs back up; head lags the body. Great: slower, deeper heaves under the weight of the
     blade. Rapier: a quick fencer's bounce. Procedural breathing / weight shift layer on top. */
  function idle(b, o) {
    const k = o.k, L = o.len, at = f => Math.round(f * L / 96);
    const off = (dy, sy, sx, tr, nr, a1, a2, bl, b1, b2) => ({
      hy: b.hy + dy * k, tsy: 1 + sy * k, tsx: 1 + sx * k, tr: b.tr + tr * k, nr: b.nr + nr * k,
      fa1: b.fa1 + a1 * k, fa2: b.fa2 + a2 * k, bl: b.bl + bl * k, ba1: b.ba1 + b1 * k, ba2: b.ba2 + b2 * k,
    });
    return {
      len: L, loop: true, blend: 8, drag: 1.4,
      keys: [
        [0, 'inOutSine', X(b, { tsy: 1, tsx: 1, eye: 0, shz: 0, sx: 1, sy: 1, x: 0, y: 0, r: 0 })],
        [at(22), 'inOutSine', off(3.5, -0.028, 0.022, 2.5, 3, -4, 5, -5, -5, 4)],
        [at(50), 'inOutSine', off(-1.5, 0.016, -0.006, -1, -2, 2, -3, 3, 3, -2)],
        [at(74), 'inOutSine', off(2, -0.014, 0.01, 1.5, 1, -2, 2, -2, -2, 2)],
      ],
    };
  }

  /* ================================================================ FIDGETS (3)
     Played after a long idle. Each starts and ends on the class ready pose.
     look:    glances behind, double-take, shrugs it off.
     polish:  lifts the blade to the visor, huffs on it, rubs it with the shield hand, admires it.
     stretch: big yawn and stretch, arms and sword up, eyes shut, shakes out. */
  function fidgetLook(b) {
    return {
      len: 90, blend: 8, drag: 1.6, life: { look: 0 },
      keys: [
        [0, 'inOutSine', X(b, { px: 0, py: 0 })],
        [14, 'inOutCubic', { nr: b.nr - 8, hdx: -3, px: -4, tr: b.tr - 2 }],
        [32, 'hold', { px: -4 }],
        [38, 'outBack', { nr: b.nr + 2, hdx: 2, px: 4, tr: b.tr + 1 }],
        [44, 'outQuad', { nr: b.nr - 10, hdx: -4, px: -4, eye: 9 }],
        [60, 'hold', { eye: 9 }],
        [68, 'outBack', { nr: b.nr, hdx: 0, px: 0, eye: 0, hy: b.hy - 2, ba1: b.ba1 + 14, fa1: b.fa1 + 8, tsy: 1.03 }],
        [76, 'outQuad', { hy: b.hy + 2, ba1: b.ba1, fa1: b.fa1, tsy: 0.98 }],
        [90, 'inOutSine', X(b, { px: 0, tsy: 1 })],
      ],
    };
  }
  function fidgetPolish(b) {
    return {
      len: 120, blend: 8, drag: 1.3,
      keys: [
        [0, 'inOutSine', X(b, { hdx: 0, hsy: 1 })],
        [16, 'outBack', { fa1: 70, fa2: 104, bl: 172, tr: 0, nr: 6, wz: 0, py: 2 }],
        [26, 'inOutSine', { hsy: 1.05, nr: -4, eye: 1 }],
        [32, 'outQuad', { hsy: 0.95, nr: 8, eye: 0 }],
        [38, 'outBack', { hsy: 1, ba1: 92, ba2: 60, ba3: 20, shz: 1 }],
        [46, 'inOutSine', { ba1: 104, ba2: 30 }],
        [54, 'inOutSine', { ba1: 88, ba2: 66 }],
        [62, 'inOutSine', { ba1: 104, ba2: 30 }],
        [70, 'inOutSine', { ba1: 88, ba2: 66 }],
        [80, 'outQuad', { ba1: b.ba1, ba2: b.ba2, ba3: b.ba3, shz: 0, nr: -2, bl: 180, eye: 6 }],
        [100, 'hold', { eye: 6 }],
        [120, 'inOutCubic', X(b, { eye: 0, py: 0 })],
      ],
      ev: [[26, 'sfx', 'puff'], [46, 'sfx', 'wipe'], [62, 'sfx', 'wipe'], [82, 'sfx', 'sparkle'], [82, 'fx', 'glint']],
    };
  }
  function fidgetStretch(b) {
    return {
      len: 110, blend: 8, drag: 1.8,
      keys: [
        [0, 'inOutSine', X(b, { hsy: 1, tsy: 1 })],
        [12, 'outCubic', { hy: b.hy + 6, tr: b.tr + 6, nr: 6, fa1: 20, ba1: 10, tsy: 0.95 }],
        [32, 'inOutSine', { hy: -1, tr: -10, nr: -16, fa1: 168, fa2: 14, bl: 188, ba1: 172, ba2: 14, wz: -10, tsy: 1.07, tsx: 0.96, hsy: 1.06, eye: 1, fly: -3 }],
        [52, 'inOutSine', { tr: -12, nr: -18, fa1: 176, ba1: 178, tsy: 1.09, hsy: 1.08 }],
        [62, 'outQuad', { hy: b.hy + 4, tr: b.tr + 4, nr: 4, fa1: b.fa1, fa2: b.fa2, bl: b.bl, ba1: b.ba1, ba2: b.ba2, wz: b.wz, tsy: 0.97, tsx: 1.02, hsy: 0.97, eye: 0, fly: 0 }],
        [68, 'outQuad', { tr: b.tr - 4, hdx: -3 }],
        [74, 'outQuad', { tr: b.tr + 4, hdx: 3 }],
        [80, 'outQuad', { tr: b.tr - 2, hdx: -1 }],
        [110, 'inOutSine', X(b, { hdx: 0, tsy: 1, tsx: 1, hsy: 1 })],
      ],
      ev: [[24, 'sfx', 'yawn']],
    };
  }

  /* ===================================================================== WALK / RUN / DASH
     Walk: determined waddle — body drops on contact, pops on passing, heels strike, toes roll,
     head nods a beat late. Run: leaning sprint with pumping arms and a hop of flight per step.
     Dash: a coiled push-off (2f squash, 4f explosive stretch) that hands over to the run. */
  const WALK_BASE = { len: 20, S: 24, lift: 14, D: 0.56, toe: 22, heel: 14, bob: 5.2, lean: 3, twist: 1.5, rock: 0.8, swingF: 10, swingB: 16, elbowF: 7, elbowB: 9, squash: 0.05, nod: 1.2, bladeSwing: 8, hxSwing: 1.4 };
  const RUN_BASE = { len: 16, S: 30, lift: 24, D: 0.42, toe: 30, heel: 10, bob: 8, lean: 11, twist: 3, rock: 1.1, swingF: 26, swingB: 34, elbowF: 14, elbowB: 16, squash: 0.08, nod: 2, bladeSwing: 14, hxSwing: 2, hop: 4 };
  function walk(b, t) {
    return RR.AnimGen.walk(X(WALK_BASE, t, { base: X(b, { hy: b.hy + 4 }), drag: 0.7 }));
  }
  function run(b, t) {
    return RR.AnimGen.walk(X(RUN_BASE, t, { base: X(b, { hy: b.hy + 3, fa2: b.fa2 + 14, ba2: b.ba2 + 30, nr: b.nr + 2 }), drag: 0.7, blend: 4 }));
  }
  function dash(b) {
    return {
      len: 14, blend: 2, drag: 0.8, rootMotion: true, life: { lean: 0, shift: 0, breathe: 0 },
      keys: [
        [0, 'outQuad', X(b, { x: 0, sx: 1, sy: 1 })],
        [2, 'outCubic', { hy: b.hy + 10, tr: b.tr + 12, sx: 1.08, sy: 0.92, flx: -4, blx: 6, nr: b.nr + 6, eye: 3 }],
        [6, 'outExpo', { x: 30, hy: b.hy + 4, tr: b.tr + 22, sx: 0.92, sy: 1.07, flx: 26, blx: -26, fly: -6, ba1: b.ba1 - 50, fa1: b.fa1 - 20 }],
        [10, 'outQuad', { x: 42, tr: b.tr + 18, sx: 1, sy: 1, flx: 10, blx: -14, fly: 0, bly: -10 }],
        [14, 'inOutSine', { x: 48, tr: b.tr + 14, hy: b.hy + 4, flx: 4, blx: -8, bly: 0 }],
      ],
      ev: [[2, 'dust', 'kick'], [2, 'sfx', 'dash'], [0, 'inv', 8]],
      cancel: [[8, 14, ALL]],
    };
  }

  /* ===================================================================== JUMP SET
     jump: 4f crouch (squash) → launch event → stretched take-off → tucked rise pose (holds).
     fall: from the rise, knees tuck at the apex, then legs reach down, arms rise for balance.
     land: impact squash (sy .86) with dust, knees soak it, springs back with an outBack.
     Physics owns the height; the clips own the body. */
  function jump(b) {
    return {
      len: 16, blend: 2, drag: 1.2, life: { lean: 0.4, shift: 0, breathe: 0 },
      keys: [
        [0, 'outQuad', X(b, { sx: 1, sy: 1, fly: 0, bly: 0 })],
        [4, 'outCubic', { hy: b.hy + 14, sy: 0.88, sx: 1.1, tr: b.tr + 8, fa1: b.fa1 - 24, ba1: b.ba1 - 40, nr: b.nr + 6 }],
        [7, 'outExpo', { hy: b.hy - 2, sy: 1.12, sx: 0.9, tr: b.tr - 4, fa1: b.fa1 + 30, ba1: b.ba1 + 70, fly: -8, bly: -4, nr: b.nr - 6 }],
        [16, 'outQuad', { hy: b.hy + 2, sy: 1, sx: 1, tr: b.tr + 2, fa1: b.fa1 + 16, ba1: b.ba1 + 50, fly: -22, flx: 10, bly: -12, blx: -12, nr: b.nr - 2 }],
      ],
      ev: [[4, 'launch'], [4, 'sfx', 'jump'], [4, 'dust', 'jump']],
      cancel: [[8, 16, ['light', 'heavy', 'spell']]],
    };
  }
  function fall(b) {
    return {
      len: 24, blend: 6, drag: 1.6, life: { lean: 0.4, shift: 0, breathe: 0 },
      keys: [
        [0, 'outQuad', X(b, { hy: b.hy + 2, fa1: b.fa1 + 16, ba1: b.ba1 + 50, fly: -22, flx: 10, bly: -12, blx: -12 })],
        [8, 'inOutSine', { hy: b.hy + 5, fly: -26, bly: -20, flx: 8, blx: -6, tr: b.tr + 4, nr: b.nr + 2 }],
        [24, 'inOutSine', { hy: b.hy, fly: -4, bly: -8, flx: 6, blx: -12, tr: b.tr - 2, fa1: b.fa1 + 34, ba1: b.ba1 + 80, nr: b.nr - 4, sy: 1.03, sx: 0.98 }],
      ],
      cancel: [[0, 24, ['light', 'heavy', 'spell']]],
    };
  }
  function land(b) {
    return {
      len: 16, blend: 1, drag: 1.4,
      keys: [
        [0, 'hold', X(b, { hy: b.hy + 16, sy: 0.86, sx: 1.12, tr: b.tr + 7, nr: b.nr + 2, fa1: b.fa1 - 10, ba1: b.ba1 - 20, fly: 0, bly: 0, flx: 8, blx: -8 })],
        [4, 'outQuad', { hy: b.hy + 11, sy: 0.93, sx: 1.05 }],
        [16, 'outBack', X(b, { sy: 1, sx: 1, flx: b.flx || 0, blx: b.blx || 0 })],
      ],
      ev: [[0, 'step', 'F'], [0, 'dust', 'land'], [0, 'sfx', 'land']],
      cancel: [[3, 16, ALL]],
    };
  }

  /* ===================================================================== GUARD SET
     guard: shield snaps up (outBack), chin tucks, knees bend. guard_hold: tense breathing.
     guard_hit: shield rocks back, heels skid, grits teeth (>_<), resets.
     parry: perfect-parry flick — shield whips up and out, sword cocks for the riposte, eye glint.
     guard_break: shield flung wide, head snaps back, stumbles into a dizzy wobble. */
  function guardPose(b) {
    return { ba1: 94, ba2: -10, ba3: 6, shz: 1, hy: b.hy + 8, tr: b.tr + 6, nr: b.nr + 5, fa1: b.fa1 - 12, fa2: b.fa2 + 12, bl: b.bl + 8, eye: 3, flx: (b.flx || 0) + 6, blx: (b.blx || 0) - 10, sy: 0.97, sx: 1.02 };
  }
  function guard(b) {
    const g = guardPose(b);
    return {
      len: 8, blend: 2, drag: 0.8, life: { shift: 0 },
      keys: [[0, 'outQuad', X(b)], [5, 'outBack', g], [8, 'inOutSine', { hy: g.hy - 1 }]],
      ev: [[3, 'sfx', 'shield']],
      cancel: [[3, 8, ['light', 'heavy', 'dash', 'jump']]],
    };
  }
  function guardHold(b) {
    const g = guardPose(b);
    return {
      len: 48, loop: true, blend: 4, drag: 1.2, life: { shift: 0, breathe: 0.6 },
      keys: [[0, 'inOutSine', X(b, g, { hy: g.hy - 1 })], [24, 'inOutSine', { hy: g.hy + 1, tsy: 0.985, nr: g.nr + 1.5 }]],
    };
  }
  function guardHit(b) {
    const g = guardPose(b);
    return {
      len: 16, blend: 1, drag: 1, rootMotion: true, life: { shift: 0 },
      keys: [
        [0, 'hold', X(b, g, { x: 0 })],
        [2, 'outExpo', { x: -12, tr: b.tr - 4, nr: b.nr - 4, ba1: 84, ba2: 6, hy: g.hy + 4, sy: 0.94, sx: 1.05, eye: 2, flx: g.flx - 4 }],
        [8, 'outQuad', { x: -16, tr: g.tr, nr: g.nr, ba1: 92, ba2: -6, sy: 0.98, sx: 1.01 }],
        [16, 'outBack', X(g, { x: -16, eye: 3 })],
      ],
      cancel: [[6, 16, ALL]],
    };
  }
  function parry(b) {
    const g = guardPose(b);
    return {
      len: 26, blend: 1, drag: 1, life: { shift: 0 },
      keys: [
        [0, 'hold', X(b, g)],
        [3, 'outExpo', { ba1: 128, ba2: -24, ba3: -26, hy: b.hy + 4, tr: b.tr - 4, nr: b.nr - 6, fa1: b.fa1 + 30, fa2: b.fa2 - 20, bl: b.bl + 30, eye: 6, sy: 1.05, sx: 0.97 }],
        [12, 'hold', { ba1: 124 }],
        [18, 'outQuad', { ba1: b.ba1 + 30, ba2: b.ba2, ba3: b.ba3, shz: 0, tr: b.tr + 2, fa1: b.fa1, fa2: b.fa2, bl: b.bl, sy: 1, sx: 1 }],
        [26, 'outBack', X(b, { eye: 3 })],
      ],
      ev: [[0, 'fx', 'glint']],
      cancel: [[4, 26, ALL]],
    };
  }
  function guardBreak(b) {
    const w = (t, s) => [t, 'inOutSine', { tr: b.tr - 8 + 7 * s, nr: b.nr - 6 - 9 * s, hdx: 3 * s, hy: b.hy + 8 + 2 * s, r: 2 * s }];
    return {
      len: 70, blend: 1, drag: 1.6, rootMotion: true, life: { shift: 0, look: 0 },
      keys: [
        [0, 'hold', X(b, guardPose(b), { x: 0 })],
        [3, 'outExpo', { x: -18, ba1: -40, ba2: 20, ba3: 0, shz: 0, tr: b.tr - 18, nr: b.nr - 16, hy: b.hy + 4, fa1: b.fa1 + 60, fa2: 20, bl: 200, eye: 9, sy: 1.05, sx: 0.96, flx: 4, fly: -10 }],
        [10, 'outQuad', { x: -28, tr: b.tr - 10, nr: b.nr - 8, hy: b.hy + 12, fly: 0, flx: -4, blx: -16, sy: 0.97, sx: 1.02, eye: 5 }],
        w(20, 1), w(30, -1), w(40, 1), w(50, -1), w(58, 0.5),
        [70, 'outBack', X(b, { x: -28, hdx: 0, r: 0, eye: 0, sy: 1, sx: 1 })],
      ],
      ev: [[0, 'sfx', 'guardBreak'], [12, 'fx', 'dizzy']],
      cancel: [[64, 70, ALL]],
    };
  }

  /* ===================================================================== HURT SET (class-agnostic)
     hurt_f: from the front — 2f snap (head whips back, arms fly up), drifts back, recovers.
     hurt_b: from behind — lurches forward, arms fling back, catches itself.
     hurt_heavy: bigger recoil with a stumble step and a skid.
     knockdown: flung — tilts back in the air, legs kick up (physics carries the body).
     down: flat on the back, dizzy, chest heaving. getup: sit up, roll the shoulders, hop to feet.
     launched: juggled flail, tilted back, limbs paddling. */
  function hurtF() {
    return {
      len: 20, blend: 1, drag: 1.2, life: { shift: 0, look: 0, breathe: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL)],
        [2, 'outExpo', { tr: -14, nr: -16, hdx: -3, hsx: 0.95, hsy: 1.05, hy: 5, fa1: 70, fa2: 30, bl: 160, ba1: 80, ba2: 10, eye: 2, sx: 0.95, sy: 1.05, flx: 6, fly: -6 }],
        [8, 'outQuad', { tr: -6, nr: -6, hdx: -1, hsx: 1, hsy: 1, hy: 7, fa1: 40, ba1: 50, sx: 1.02, sy: 0.97, fly: 0, flx: 0 }],
        [20, 'outBack', X(NEUTRAL, { hdx: 0, sx: 1, sy: 1 })],
      ],
      cancel: [[14, 20, ALL]],
    };
  }
  function hurtB() {
    return {
      len: 20, blend: 1, drag: 1.2, life: { shift: 0, look: 0, breathe: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL)],
        [2, 'outExpo', { tr: 20, nr: 16, hdx: 3, hy: 6, fa1: -30, fa2: 20, bl: 40, ba1: -40, ba2: 10, eye: 2, sx: 1.05, sy: 0.95, blx: -14, bly: -8 }],
        [8, 'outQuad', { tr: 10, nr: 6, hdx: 1, hy: 8, fa1: 10, ba1: 10, sx: 1, sy: 1, bly: 0, blx: -6 }],
        [20, 'outBack', X(NEUTRAL, { hdx: 0, blx: 0 })],
      ],
      cancel: [[14, 20, ALL]],
    };
  }
  function hurtHeavy() {
    return {
      len: 32, blend: 1, drag: 1.4, life: { shift: 0, look: 0, breathe: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL)],
        [2, 'outExpo', { tr: -22, nr: -22, hdx: -5, hsx: 0.93, hsy: 1.07, hy: 4, fa1: 120, fa2: 20, bl: 200, ba1: 120, ba2: 0, eye: 2, sx: 0.93, sy: 1.08, flx: 10, fly: -12 }],
        [10, 'outQuad', { tr: -10, nr: -10, hdx: -2, hsx: 1, hsy: 1, hy: 12, fa1: 50, fa2: 40, bl: 120, ba1: 60, ba2: 20, sx: 1.04, sy: 0.95, flx: -6, fly: 0, blx: -18, eye: 5 }],
        [18, 'outQuad', { tr: 4, nr: 4, hy: 9, flx: 2, blx: -8 }],
        [32, 'outBack', X(NEUTRAL, { hdx: 0, sx: 1, sy: 1, blx: 0, flx: 0 })],
      ],
      cancel: [[26, 32, ALL]],
    };
  }
  function knockdown() {
    return {
      len: 24, blend: 1, drag: 1.4, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL, { r: 0, x: 0, y: 0 })],
        [3, 'outExpo', X(spin(-28), { tr: -16, nr: -20, hy: 4, fa1: 150, fa2: 20, bl: 210, ba1: 160, ba2: 10, flx: 22, fly: -34, blx: 8, bly: -18, eye: 2, sx: 0.94, sy: 1.06 })],
        [14, 'outQuad', X(spin(-56), { tr: -10, nr: -14, fa1: 130, ba1: 140, flx: 26, fly: -26, blx: 14, bly: -30, sx: 1, sy: 1 })],
        [24, 'inOutSine', X(spin(-64), { fa1: 140, ba1: 150, flx: 20, fly: -30, blx: 18, bly: -22 })],
      ],
    };
  }
  function down() {
    return {
      len: 60, loop: true, blend: 2, drag: 2, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'inOutSine', X(LYING, { eye: 5, tsy: 1 })],
        [30, 'inOutSine', { tsy: 1.05, nr: -12, fa1: 124, ba1: 146 }],
      ],
    };
  }
  function downLand() {
    return {
      len: 18, blend: 1, drag: 1.5, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'hold', X(LYING, { y: -26, sy: 0.9, sx: 1.08, fa1: 160, ba1: 170, flx: 20, fly: -26, blx: 10, bly: -30, eye: 2 })],
        [5, 'outQuad', { y: -44, sy: 1, sx: 1, fly: -14, bly: -16 }],
        [11, 'outBounce', { y: -30, fa1: 120, ba1: 150, flx: 6, fly: -2, blx: -8, bly: -6, eye: 5 }],
        [18, 'inOutSine', X(LYING, { eye: 5 })],
      ],
      ev: [[0, 'sfx', 'thud'], [0, 'dust', 'land'], [0, 'shake', 0.2]],
    };
  }
  function getup() {
    return {
      len: 32, blend: 2, drag: 1.4, life: { shift: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'hold', X(LYING, { eye: 5 })],
        [8, 'outCubic', { r: -46, x: 42, y: -22, hy: 18, tr: 14, nr: 8, fa1: 30, ba1: 20, flx: 10, fly: 0, blx: -6, bly: 0, eye: 0 }],
        [14, 'outQuad', { r: 6, x: 0, y: 0, hy: 22, tr: 18, nr: 10, sy: 0.88, sx: 1.08, fa1: 10, ba1: 0, flx: 8, blx: -10 }],
        [20, 'outExpo', { r: 0, hy: 0, tr: -4, nr: -8, sy: 1.1, sx: 0.92, fa1: 60, ba1: 70, y: -10 }],
        [32, 'outBack', X(NEUTRAL, { r: 0, x: 0, y: 0, sy: 1, sx: 1, flx: 0, blx: 0 })],
      ],
      ev: [[0, 'inv', 34], [14, 'step', 'F'], [22, 'sfx', 'hup']],
      cancel: [[26, 32, ALL]],
    };
  }
  function launched() {
    return {
      len: 24, loop: true, blend: 2, drag: 2, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'inOutSine', X(NEUTRAL, spin(-30), { tr: -12, nr: -14, fa1: 150, fa2: 30, bl: 200, ba1: 160, flx: 20, fly: -30, blx: 6, bly: -20, eye: 2 })],
        [12, 'inOutSine', X(spin(-44), { fa1: 120, fa2: 50, ba1: 130, flx: 12, fly: -24, blx: 16, bly: -32, nr: -8 })],
      ],
    };
  }

  /* ===================================================================== KO / REVIVE / DEATH
     ko: knees buckle, sways, topples onto the back; ko_loop: dizzy spirals, weak breathing.
     revive (the helper): kneels and shakes the fallen friend. revived: pops up with a hop.
     death: stagger, drop to the knees, fall back flat with X eyes. */
  function ko() {
    return {
      len: 40, blend: 2, drag: 1.6, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL, { r: 0, x: 0, y: 0 })],
        [6, 'outQuad', { hy: 28, tr: 18, nr: 18, fa1: 10, fa2: 20, bl: 60, ba1: 0, flx: 10, blx: -14, eye: 5 }],
        [16, 'inOutSine', { tr: 8, nr: 6, hdx: -3 }],
        [26, 'inQuad', X(LYING, { y: -20, eye: 5 })],
        [32, 'outBounce', X(LYING, { eye: 5 })],
        [40, 'inOutSine', X(LYING, { eye: 5 })],
      ],
      ev: [[26, 'sfx', 'thud'], [26, 'dust', 'land']],
    };
  }
  function koLoop() {
    return {
      len: 80, loop: true, blend: 4, drag: 2, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [[0, 'inOutSine', X(LYING, { eye: 5 })], [40, 'inOutSine', { tsy: 1.04, fa1: 126, nr: -12 }]],
    };
  }
  function revive() {
    const s = (t, k) => [t, 'inOutSine', { fa1: 64 + 10 * k, fa2: 20, ba1: 70 - 10 * k, ba2: 10, tr: 26 + 2 * k, hdx: 2 * k }];
    return {
      len: 32, loop: true, blend: 6, drag: 1.2, life: { shift: 0 },
      keys: [[0, 'inOutSine', X(NEUTRAL, { hy: 26, tr: 26, nr: 14, fa1: 64, fa2: 20, bl: 60, ba1: 70, ba2: 10, flx: 14, blx: -18, bly: -2, eye: 3 })], s(8, 1), s(16, -1), s(24, 1)],
      ev: [[0, 'sfx', 'pat'], [16, 'sfx', 'pat']],
    };
  }
  function revived() {
    return {
      len: 40, blend: 2, drag: 1.4, life: { shift: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'hold', X(LYING, { eye: 5 })],
        [8, 'outCubic', { r: -40, x: 36, y: -20, hy: 16, tr: 16, nr: 6, fa1: 40, ba1: 30, eye: 9 }],
        [16, 'outExpo', { r: 0, x: 0, y: -46, hy: 0, tr: -8, nr: -10, sy: 1.14, sx: 0.9, fa1: 170, fa2: 10, bl: 180, ba1: 160, flx: 6, fly: -14, blx: -6, bly: -18, eye: 6 }],
        [24, 'inQuad', { y: 0, hy: 14, sy: 0.88, sx: 1.1, tr: 8, fly: 0, bly: 0 }],
        [40, 'outBack', X(NEUTRAL, { eye: 6, sy: 1, sx: 1 })],
      ],
      ev: [[0, 'inv', 60], [12, 'sfx', 'hup'], [24, 'dust', 'land'], [24, 'sfx', 'land']],
    };
  }
  function death() {
    return {
      len: 70, blend: 2, drag: 1.8, life: { shift: 0, look: 0, breathe: 0, lean: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL, { r: 0, x: 0, y: 0 })],
        [4, 'outExpo', { tr: -16, nr: -18, hy: 4, fa1: 100, ba1: 100, eye: 2, sx: 0.95, sy: 1.05 }],
        [16, 'outQuad', { tr: 10, nr: 8, hy: 8, fa1: 30, ba1: 20, eye: 5, flx: -6, blx: -16 }],
        [26, 'inQuad', { hy: 30, tr: 20, nr: 22, fa1: 0, fa2: 10, bl: 30, ba1: -10, flx: 12, blx: -14, sx: 1.04, sy: 0.96 }],
        [34, 'inOutSine', { tr: 12, nr: 10 }],
        [46, 'inQuad', X(LYING, { y: -18, eye: 4 })],
        [54, 'outBounce', X(LYING, { eye: 4 })],
        [70, 'inOutSine', X(LYING, { eye: 4, fa1: 100, ba1: 130 })],
      ],
      ev: [[26, 'sfx', 'thud'], [46, 'sfx', 'thud'], [46, 'dust', 'land'], [56, 'fx', 'soul']],
    };
  }

  /* ===================================================================== ITEMS
     eat: shield hand brings the food to the visor, three greedy chomps (head squashes), happy.
     drink: tips the flask, head way back, two glugs, wipes the visor, "ahh".
     pickup: quick knee-bend grab and pop back up. chest: kneel, heave the lid up, gasp, beam.
     levelup: crouch, rocket into a fist-pump with the sword high, sparkle. */
  function eat() {
    const c = (t, s) => [t, 'outQuad', { hsy: s ? 0.9 : 1.05, hsx: s ? 1.06 : 0.97, nr: s ? 8 : -8, tr: s ? 6 : -2 }];
    return {
      len: 44, blend: 4, drag: 1.2, life: { shift: 0, look: 0 },
      keys: [
        [0, 'inOutSine', X(NEUTRAL, { hsy: 1, hsx: 1 })],
        [8, 'outBack', { ba1: 132, ba2: 70, ba3: 30, shz: 0, nr: -6, tr: -2, eye: 9 }],
        c(12, 1), c(16, 0), c(20, 1), c(24, 0), c(28, 1),
        [34, 'outBack', { hsy: 1, hsx: 1, nr: -2, ba1: 50, ba2: 30, ba3: 0, eye: 6 }],
        [44, 'inOutSine', X(NEUTRAL, { eye: 6 })],
      ],
      ev: [[8, 'item', 'show'], [12, 'sfx', 'munch'], [20, 'sfx', 'munch'], [28, 'sfx', 'munch'], [28, 'item', 'gone'], [12, 'fx', 'crumbs'], [20, 'fx', 'crumbs']],
    };
  }
  function drink() {
    return {
      len: 50, blend: 4, drag: 1.2, life: { shift: 0, look: 0 },
      keys: [
        [0, 'inOutSine', X(NEUTRAL)],
        [8, 'outBack', { ba1: 140, ba2: 60, ba3: 40, nr: -8, tr: -4, eye: 0 }],
        [14, 'outQuad', { ba1: 160, ba2: 40, ba3: 60, nr: -20, tr: -10, hy: 0, eye: 1 }],
        [20, 'inOutSine', { hsy: 1.04, nr: -22 }],
        [24, 'inOutSine', { hsy: 0.97, nr: -18 }],
        [28, 'inOutSine', { hsy: 1.04, nr: -22 }],
        [34, 'outQuad', { hsy: 1, ba1: 60, ba2: 30, ba3: 0, nr: 4, tr: 4, eye: 6 }],
        [40, 'outQuad', { fa1: 70, fa2: 80, nr: 2 }],
        [50, 'inOutSine', X(NEUTRAL, { eye: 6 })],
      ],
      ev: [[8, 'item', 'show'], [18, 'sfx', 'glug'], [26, 'sfx', 'glug'], [32, 'item', 'gone'], [36, 'sfx', 'ahh']],
    };
  }
  function pickup() {
    return {
      len: 20, blend: 3, drag: 1,
      keys: [
        [0, 'outQuad', X(NEUTRAL)],
        [6, 'outCubic', { hy: 20, tr: 24, nr: 12, ba1: 20, ba2: 0, flx: 8, blx: -10, sy: 0.94 }],
        [10, 'hold', {}],
        [14, 'outExpo', { hy: 0, tr: -2, nr: -4, ba1: 60, sy: 1.04, sx: 0.98, flx: 0, blx: 0 }],
        [20, 'outBack', X(NEUTRAL, { sy: 1, sx: 1 })],
      ],
      ev: [[9, 'item', 'grab'], [9, 'sfx', 'pop']],
      cancel: [[14, 20, ALL]],
    };
  }
  function chest() {
    return {
      len: 60, blend: 4, drag: 1.3, life: { shift: 0, look: 0 },
      keys: [
        [0, 'inOutSine', X(NEUTRAL)],
        [10, 'outCubic', { hy: 22, tr: 14, nr: 8, fa1: 54, fa2: 10, bl: 40, ba1: 66, ba2: 0, flx: 12, blx: -12, eye: 3 }],
        [16, 'inOutSine', { hy: 24, tr: 16, sy: 0.96 }],
        [22, 'outExpo', { hy: 6, tr: -8, nr: -10, fa1: 150, fa2: 10, bl: 190, ba1: 160, ba2: 0, sy: 1.08, sx: 0.95, eye: 9 }],
        [32, 'hold', { eye: 9 }],
        [40, 'outBack', { hy: 4, tr: -4, nr: -6, fa1: 120, ba1: 140, sy: 1, sx: 1, eye: 6 }],
        [60, 'inOutSine', X(NEUTRAL, { eye: 6 })],
      ],
      ev: [[18, 'sfx', 'creak'], [22, 'open'], [24, 'fx', 'sparkle'], [24, 'sfx', 'sparkle']],
    };
  }
  function levelup() {
    return {
      len: 56, blend: 4, drag: 1.4, life: { shift: 0, look: 0 },
      keys: [
        [0, 'outQuad', X(NEUTRAL)],
        [6, 'outCubic', { hy: 16, sy: 0.9, sx: 1.08, tr: 8, nr: 6, fa1: 0, ba1: 10, eye: 8 }],
        [12, 'outExpo', { y: -34, hy: -1, sy: 1.12, sx: 0.92, tr: -8, nr: -10, fa1: 178, fa2: 4, bl: 182, ba1: 30, ba2: 100, eye: 6, fly: -10, bly: -16 }],
        [22, 'outQuad', { y: -38, sy: 1, sx: 1 }],
        [30, 'inQuad', { y: 0, hy: 12, sy: 0.9, sx: 1.08, fly: 0, bly: 0 }],
        [36, 'outBack', { hy: 3, sy: 1, sx: 1, fa1: 170, bl: 176 }],
        [56, 'inOutSine', X(NEUTRAL, { y: 0, eye: 6 })],
      ],
      ev: [[10, 'sfx', 'levelup'], [12, 'fx', 'levelup'], [30, 'dust', 'land'], [30, 'step', 'F']],
    };
  }

  /* ===================================================================== TAUNTS (4) & EMOTES (3)
     cheer: two pumps of the sword overhead with little hops. flex: puffs up, double bicep, wink.
     jig: hop-step from foot to foot, arms waving, head bopping. bow: a sweeping courtly bow.
     wave: shield-hand wave. point: levels the sword at the foe, beckons "come on". laugh: holds
     its belly and shakes with laughter. */
  function tauntCheer() {
    // the blade thrusts up-forward at 45° so it clears the big helmet
    const pump = (t, up) => [t, up ? 'outExpo' : 'inOutSine', up
      ? { y: -16, fa1: 132, fa2: -4, bl: 138, hy: 0, sy: 1.06, sx: 0.96, fly: -6, bly: -10, tr: -6, nr: -10 }
      : { y: 0, fa1: 112, fa2: 20, bl: 128, hy: 8, sy: 0.94, sx: 1.04, fly: 0, bly: 0, tr: 2, nr: -4 }];
    return {
      len: 56, blend: 4, drag: 1.4, life: { shift: 0, look: 0 },
      keys: [[0, 'outQuad', X(NEUTRAL)], [6, 'outCubic', { hy: 10, fa1: 60, fa2: 60, bl: 110, ba1: 20, eye: 6, sy: 0.94, tr: 6 }], pump(12, 1), pump(22, 0), pump(28, 1), pump(38, 0), [56, 'inOutSine', X(NEUTRAL, { eye: 6, y: 0, sy: 1, sx: 1 })]],
      ev: [[12, 'sfx', 'cheer'], [28, 'sfx', 'cheer'], [22, 'step', 'F'], [38, 'step', 'B']],
    };
  }
  function tauntFlex() {
    // heroic pose: plants the sword point in the ground, hand on the pommel, chest puffed, chin up
    return {
      len: 64, blend: 4, drag: 1.4, life: { shift: 0, look: 0 },
      keys: [
        [0, 'outQuad', X(NEUTRAL, { tsx: 1, tsy: 1 })],
        [10, 'outBack', { fa1: 60, fa2: -10, bl: 4, tsx: 1.1, tsy: 1.05, tr: -6, nr: -10, hy: 2, eye: 6, ba1: -30, ba2: 50, ba3: 10 }],
        [18, 'inOutSine', { tsx: 1.14, tsy: 1.08, sy: 1.03, nr: -12 }],
        [26, 'inOutSine', { tsx: 1.08, tsy: 1.04, sy: 1, nr: -9 }],
        [34, 'inOutSine', { tsx: 1.15, tsy: 1.09, sy: 1.04, nr: -13, eye: 1 }],
        [46, 'hold', { eye: 1 }],
        [64, 'inOutSine', X(NEUTRAL, { tsx: 1, tsy: 1, eye: 6, sy: 1 })],
      ],
      ev: [[10, 'sfx', 'shing'], [18, 'sfx', 'flex'], [34, 'sfx', 'flex']],
    };
  }
  function tauntJig() {
    const hop = (t, s) => [t, 'outQuad', { fly: s > 0 ? -16 : 0, bly: s < 0 ? -16 : 0, tr: 6 * s, nr: -6 * s, hdx: 2 * s, fa1: 90 + 50 * s, ba1: 90 - 50 * s, y: -6, hy: 2 }];
    const dn = t => [t, 'inQuad', { fly: 0, bly: 0, y: 0, hy: 8 }];
    return {
      len: 64, blend: 4, drag: 1.5, life: { shift: 0, look: 0 },
      keys: [[0, 'outQuad', X(NEUTRAL, { eye: 6 })], hop(6, 1), dn(12), hop(18, -1), dn(24), hop(30, 1), dn(36), hop(42, -1), dn(48), [64, 'outBack', X(NEUTRAL, { eye: 6, hdx: 0 })]],
      ev: [[12, 'step', 'F'], [24, 'step', 'B'], [36, 'step', 'F'], [48, 'step', 'B'], [6, 'sfx', 'whistle']],
    };
  }
  function tauntBow() {
    return {
      len: 72, blend: 4, drag: 1.6, life: { shift: 0, look: 0 },
      keys: [
        [0, 'outQuad', X(NEUTRAL)],
        [12, 'outBack', { fa1: 20, fa2: 120, bl: 250, ba1: -50, ba2: 20, ba3: 20, blx: -14, tr: 6, eye: 6 }],
        [24, 'inOutCubic', { tr: 38, nr: 22, hy: 8, hx: -4, fa1: 30, fa2: 124, eye: 1 }],
        [44, 'hold', { tr: 38 }],
        [56, 'outBack', { tr: 0, nr: -4, hy: 2, hx: 0, eye: 6 }],
        [72, 'inOutSine', X(NEUTRAL, { eye: 6, blx: 0 })],
      ],
    };
  }
  function emoteWave() {
    // waves the sword overhead, blade sweeping up-forward ↔ up
    const w = (t, s) => [t, 'inOutSine', { fa1: 140 + 10 * s, fa2: -4, bl: 150 + 26 * s, nr: -4 + 2 * s, tr: -2 * s }];
    return {
      len: 56, blend: 4, drag: 1.4,
      keys: [[0, 'outQuad', X(NEUTRAL)], [8, 'outBack', { fa1: 140, fa2: -4, bl: 150, tr: -2, nr: -4, eye: 6 }], w(16, 1), w(24, -1), w(32, 1), w(40, -1), [56, 'inOutSine', X(NEUTRAL, { eye: 6 })]],
    };
  }
  function emotePoint() {
    const b = (t, s) => [t, 'outQuad', { ba1: 70, ba2: 60 + 40 * s, ba3: 30 * s }];
    return {
      len: 60, blend: 4, drag: 1.2,
      keys: [[0, 'outQuad', X(NEUTRAL)], [8, 'outBack', { fa1: 92, fa2: 0, bl: 92, tr: 6, nr: -6, eye: 3, flx: 8 }], b(18, 1), b(24, 0), b(30, 1), b(36, 0), [44, 'hold', {}], [60, 'inOutSine', X(NEUTRAL)]],
    };
  }
  function emoteLaugh() {
    // sword hand clutches the belly; rocks back with the head thrown back, then doubles over
    const s = (t, k) => [t, 'inOutQuad', { hy: 6 + 2 * k, tsy: 1 + 0.03 * k, nr: -14 - 3 * k, hsy: 1 + 0.03 * k }];
    return {
      len: 64, blend: 4, drag: 1.2, life: { shift: 0, look: 0 },
      keys: [
        [0, 'outQuad', X(NEUTRAL)],
        [8, 'outBack', { fa1: 20, fa2: 100, bl: 60, ba1: -20, ba2: 60, tr: -12, nr: -14, eye: 6, hy: 6 }],
        s(12, 1), s(16, -1), s(20, 1), s(24, -1),
        [32, 'outQuad', { tr: 16, nr: 12, hy: 10, tsy: 0.97, hsy: 1 }],
        [36, 'inOutQuad', { hy: 12, nr: 16 }], [40, 'inOutQuad', { hy: 9, nr: 12 }], [44, 'inOutQuad', { hy: 12, nr: 16 }],
        [64, 'inOutSine', X(NEUTRAL, { eye: 6, tsy: 1, hsy: 1 })],
      ],
      ev: [[10, 'sfx', 'laugh'], [34, 'sfx', 'laugh']],
    };
  }
  function entrance() {
    return {
      len: 44, blend: 0, drag: 1.4, life: { shift: 0, look: 0 },
      keys: [
        [0, 'hold', X(NEUTRAL, { y: -60, fly: -20, bly: -14, flx: 10, blx: -10, fa1: 150, ba1: 140, eye: 6 })],
        [8, 'inQuad', { y: 0, fly: 0, bly: 0, flx: 8, blx: -10, hy: 18, sy: 0.86, sx: 1.12, fa1: 60, ba1: 40, tr: 10 }],
        [14, 'outQuad', { hy: 10, sy: 0.95, sx: 1.04 }],
        [24, 'outBack', { hy: 0, sy: 1.04, sx: 0.98, tr: -6, nr: -8, fa1: 150, fa2: 20, bl: 168, ba1: 60, tsx: 1.06, tsy: 1.04 }],
        [32, 'hold', { tsx: 1.06 }],
        [44, 'inOutSine', X(NEUTRAL, { sy: 1, sx: 1, tsx: 1, tsy: 1, flx: 0, blx: 0, eye: 6 })],
      ],
      ev: [[8, 'dust', 'land'], [8, 'sfx', 'land'], [8, 'step', 'F'], [24, 'sfx', 'shing'], [24, 'fx', 'glint']],
    };
  }

  /* ===================================================================== CASTS (per class)
     The blade is the wand: spells leave from the sword tip (event 'cast').
     charge: blade raised on a diagonal past the visor's front edge (clear of the tall face),
             eyes shut, knees bent, trembling with power.
     ember: snap-thrust the blade forward like a pistol shot. frost: wide back-swing, then a
            sweeping slash that throws the lance. storm: blade to the sky, lightning hits, point.
     thorn: drive the blade into the ground; brambles burst. umbra: crouch, shield sweeps across
            like a cloak, eyes glow, lunge. */
  function charge(b) {
    const tr = (t, s) => [t, 'inOutSine', { hdx: 0.8 * s, tr: 1 + s, hy: 9 + s }];
    return {
      len: 24, loop: true, blend: 4, drag: 0.8, life: { shift: 0, look: 0, breathe: 0 },
      keys: [[0, 'inOutSine', X(b, { fa1: 72, fa2: 58, bl: 152, wz: 0, tr: 2, nr: 6, hy: 10, eye: 1, ba1: 30, ba2: 50, flx: (b.flx || 0) + 4, blx: (b.blx || 0) - 6 })], tr(6, 1), tr(12, -1), tr(18, 1)],
      ev: [[0, 'fx', 'charge']],
    };
  }
  function castEmber(b) {
    return {
      len: 30, blend: 3, drag: 1, life: { shift: 0 },
      keys: [
        [0, 'outQuad', X(b)],
        [5, 'outCubic', { fa1: 40, fa2: 100, bl: 120, wz: 0, tr: b.tr - 6, hy: b.hy + 6, nr: b.nr - 2, eye: 8 }],
        [8, 'outExpo', { fa1: 92, fa2: 0, bl: 92, wsx: 1.25, tr: b.tr + 10, hy: b.hy + 3, nr: b.nr + 4, eye: 3, flx: (b.flx || 0) + 10 }],
        [12, 'hold', { wsx: 1 }],
        [18, 'outQuad', { fa1: 80, fa2: 20, bl: 110, tr: b.tr + 4 }],
        [30, 'outBack', X(b)],
      ],
      ev: [[8, 'cast'], [8, 'sfx', 'castEmber'], [8, 'shake', 0.12]],
      cancel: [[18, 30, ALL]],
    };
  }
  function castFrost(b) {
    return {
      len: 36, blend: 3, drag: 1.1, life: { shift: 0 },
      keys: [
        [0, 'outQuad', X(b)],
        [8, 'outCubic', { fa1: 220, fa2: 30, bl: 280, wz: -10, tr: b.tr - 10, hx: -4, hy: b.hy + 6, nr: b.nr - 4, eye: 8, ba1: 80 }],
        [12, 'outExpo', { fa1: 96, fa2: 0, bl: 94, wz: 0, wsx: 1.3, tr: b.tr + 12, hx: 6, nr: b.nr + 4, eye: 3, ba1: 20, flx: (b.flx || 0) + 12 }],
        [16, 'hold', { wsx: 1 }],
        [24, 'outQuad', { fa1: 70, bl: 80, tr: b.tr + 6, hx: 2 }],
        [36, 'outBack', X(b, { hx: 0 })],
      ],
      ev: [[12, 'cast'], [12, 'sfx', 'castFrost'], [10, 'sfx', 'swing']],
      trail: [9, 16],
      cancel: [[24, 36, ALL]],
    };
  }
  function castStorm(b) {
    return {
      len: 44, blend: 3, drag: 1.2, life: { shift: 0, look: 0 },
      keys: [
        [0, 'outQuad', X(b)],
        [8, 'outBack', { fa1: 176, fa2: 4, bl: 180, wz: 0, tr: b.tr - 6, nr: b.nr - 12, hy: b.hy + 2, eye: 3, ba1: 60, sy: 1.04, sx: 0.97 }],
        [14, 'hold', { eye: 9 }],
        [16, 'outExpo', { sy: 0.94, sx: 1.05, hy: b.hy + 8, eye: 3 }],
        [24, 'outExpo', { fa1: 94, fa2: 0, bl: 96, tr: b.tr + 10, nr: b.nr + 2, sy: 1, sx: 1, hy: b.hy + 4 }],
        [32, 'hold', {}],
        [44, 'outBack', X(b)],
      ],
      ev: [[14, 'fx', 'bolt'], [14, 'sfx', 'castStorm'], [14, 'shake', 0.18], [24, 'cast']],
      cancel: [[32, 44, ALL]],
    };
  }
  function castThorn(b, buried) {
    return {
      len: 40, blend: 3, drag: 1.2, life: { shift: 0 },
      keys: [
        [0, 'outQuad', X(b)],
        [8, 'outCubic', { fa1: 170, fa2: 20, bl: 182, wz: -10, y: -10, hy: b.hy, tr: b.tr - 6, nr: b.nr - 6, eye: 8, sy: 1.06, sx: 0.96 }],
        [13, 'inQuad', { fa1: 50, fa2: -8, bl: b.tr + 13, wsx: buried, wz: 0, y: 0, hy: b.hy + 22, tr: b.tr + 12, nr: b.nr + 3, sy: 0.88, sx: 1.1, eye: 3, flx: (b.flx || 0) + 8, blx: (b.blx || 0) - 12 }],
        [22, 'hold', {}],
        [30, 'outQuad', { hy: b.hy + 8, tr: b.tr + 6, sy: 1, sx: 1, fa1: 60, bl: 90, wsx: 1 }],
        [40, 'outBack', X(b)],
      ],
      ev: [[13, 'cast'], [13, 'sfx', 'castThorn'], [13, 'shake', 0.22], [13, 'dust', 'ring']],
      cancel: [[30, 40, ALL]],
    };
  }
  function castUmbra(b) {
    return {
      len: 36, blend: 3, drag: 1.4, life: { shift: 0 },
      keys: [
        [0, 'outQuad', X(b)],
        [6, 'outCubic', { hy: b.hy + 14, tr: b.tr + 14, nr: b.nr + 8, ba1: 110, ba2: 30, shz: 1, eye: 3, sy: 0.92, sx: 1.06 }],
        [12, 'outExpo', { ba1: -30, ba2: 10, shz: 0, fa1: 96, fa2: 0, bl: 94, tr: b.tr + 16, hy: b.hy + 8, sy: 1, sx: 1, eye: 3, flx: (b.flx || 0) + 14 }],
        [18, 'hold', {}],
        [36, 'outBack', X(b)],
      ],
      ev: [[12, 'cast'], [12, 'sfx', 'castUmbra'], [6, 'fx', 'shade']],
      cancel: [[20, 36, ALL]],
    };
  }

  /* ---------------------------------------------------------------- tables */
  function classClips(cls) {
    const b = POSE[cls], t = TUNE[cls];
    const c = {
      idle: idle(b, t.idle), walk: walk(b, t.walk), run: run(b, t.run), dash: dash(b),
      jump: jump(b), fall: fall(b), land: land(b),
      guard: guard(b), guardhold: guardHold(b), guardhit: guardHit(b), parry: parry(b), guardbreak: guardBreak(b),
      fidget1: fidgetLook(b), fidget2: fidgetPolish(b), fidget3: fidgetStretch(b),
      charge: charge(b), cast_ember: castEmber(b), cast_frost: castFrost(b), cast_storm: castStorm(b), cast_thorn: castThorn(b, cls === 'great' ? 0.6 : 0.8), cast_umbra: castUmbra(b),
    };
    const out = {};
    for (const k in c) out[`k_${k}_${cls}`] = c[k];
    return out;
  }
  const SHARED = {
    hurt_f: hurtF, hurt_b: hurtB, hurt_heavy: hurtHeavy, knockdown, down, downland: downLand, getup, launched,
    ko, ko_loop: koLoop, revive, revived, death, eat, drink, pickup, chest, levelup,
    taunt_cheer: tauntCheer, taunt_flex: tauntFlex, taunt_jig: tauntJig, taunt_bow: tauntBow,
    emote_wave: emoteWave, emote_point: emotePoint, emote_laugh: emoteLaugh, entrance,
  };
  const TAUNTS = [
    { id: 'cheer', name: 'Huzzah!', clip: 'k_taunt_cheer' },
    { id: 'flex', name: 'Mighty Flex', clip: 'k_taunt_flex' },
    { id: 'jig', name: 'Hamlet Jig', clip: 'k_taunt_jig' },
    { id: 'bow', name: 'Gallant Bow', clip: 'k_taunt_bow' },
  ];

  function defineAll() {
    for (const cls of CLASSES) {
      const set = classClips(cls);
      for (const k in set) if (!set[k].next && !set[k].loop) set[k].next = `k_idle_${cls}`;
      A.define(set);
    }
    const sh = {};
    for (const k in SHARED) sh['k_' + k] = SHARED[k]();
    A.define(sh);
    RR.KnightAttacks.defineAll(POSE, ALL);
  }
  return { POSE, NEUTRAL, LYING, CLASSES, TAUNTS, ALL, defineAll, spin };
})();

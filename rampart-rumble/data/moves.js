/* Rampart Rumble — combat frame data. All distances are rig units at scale 1 (a knight is
   ~230 tall), measured from the attacker's feet, facing-relative. Active frames come from
   the clip's 'hit' / 'hitoff' events, so timing lives with the animation.
     x0..x1  reach (forward = +)      h0..h1  height band       zr   half-depth of the swing
     dmg     base damage              kb      knockback px/f    lift vertical launch px/f
     stun    hitstun frames           stop    hit-stop frames   power FX scale (0..2)
     shake   camera trauma            kind    'light' | 'heavy' (heavy = world freeze) */
'use strict';

RR.DATA.hurt = {
  knight: { w: 34, h: 196, zr: 24 },
  grunt: { w: 32, h: 152, zr: 24 },
};

RR.DATA.moves = {
  bs_l1: { x0: 16, x1: 170, h0: 46, h1: 196, zr: 34, dmg: 8, kb: 5.2, lift: 0, stun: 18, stop: 4, power: 0.6, shake: 0.2, kind: 'light', sfx: 'hit' },
};

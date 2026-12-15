/* Rampart Rumble — frame data. Hurtboxes per body type; hitboxes per move.
   Hitbox (facing-relative, unscaled px): x0..x1 reach in front of the actor (negative = behind),
   h0..h1 height above the actor's feet, zr lane-depth radius.
   dmg base damage · kb knockback speed · lift upward launch speed · stun hitstun frames ·
   stop hit-stop frames · power impact FX size · shake camera trauma ·
   kind 'light' (local hit-stop) | 'heavy' (world hit-stop) · sfx impact sound.
   Flags: launch (juggle starter), finisher (combo ender, knockdown), guardBreak, ring (hits
   all round on landing), air (aerial), multi (re-hits each activation). */
'use strict';

RR.DATA = RR.DATA || {};
RR.DATA.hurt = {
  knight: { w: 34, h: 218, zr: 24 },
  grunt: { w: 32, h: 160, zr: 24 },
};

(function () {
  const M = (x0, x1, h0, h1, zr, dmg, kb, lift, stun, stop, power, shake, kind, sfx, o) =>
    Object.assign({ x0, x1, h0, h1, zr, dmg, kb, lift, stun, stop, power, shake, kind, sfx }, o || {});
  RR.DATA.moves = {
    // ---- broadsword: balanced
    bs_l1: M(16, 170, 46, 196, 34, 8, 5.2, 0, 18, 4, 0.6, 0.2, 'light', 'hit'),
    bs_l2: M(10, 165, 60, 230, 34, 8, 4.8, 2, 18, 4, 0.6, 0.2, 'light', 'hit'),
    bs_l3a: M(10, 92, 40, 150, 30, 3, 3.5, 0, 14, 3, 0.35, 0.1, 'light', 'block'),
    bs_l3: M(20, 186, 70, 150, 30, 9, 5.5, 0, 20, 4, 0.65, 0.22, 'light', 'hit'),
    bs_l4: M(10, 176, 0, 220, 40, 14, 10, 4, 30, 7, 1, 0.42, 'heavy', 'hitHeavy', { finisher: true }),
    bs_hv: M(-10, 112, 20, 190, 40, 16, 12, 3, 34, 8, 1, 0.45, 'heavy', 'hitHeavy', { guardBreak: true }),
    bs_up: M(0, 150, 0, 240, 34, 10, 2, 16, 40, 6, 0.85, 0.3, 'heavy', 'hitHeavy', { launch: true }),
    bs_air: M(0, 165, -40, 160, 34, 8, 4, 2, 18, 4, 0.6, 0.2, 'light', 'hit', { air: true }),
    bs_slam: M(-130, 130, 0, 90, 70, 14, 9, 7, 30, 6, 1, 0.45, 'heavy', 'hitHeavy', { ring: true }),
    // ---- greatsword: slow, wide, heavy
    gs_l1: M(10, 215, 30, 240, 40, 12, 6.5, 0, 22, 5, 0.8, 0.28, 'light', 'hitHeavy'),
    gs_l2: M(10, 205, 40, 260, 40, 12, 6, 3, 22, 5, 0.8, 0.28, 'light', 'hitHeavy'),
    gs_l3: M(-180, 200, 40, 170, 50, 13, 7, 2, 24, 5, 0.85, 0.3, 'light', 'hitHeavy'),
    gs_l4: M(10, 215, 0, 240, 50, 22, 12, 5, 34, 9, 1.2, 0.55, 'heavy', 'hitHeavy', { finisher: true }),
    gs_hv: M(0, 210, 0, 220, 50, 30, 18, 10, 40, 10, 1.3, 0.6, 'heavy', 'crit', { guardBreak: true }),
    gs_up: M(0, 190, 0, 280, 40, 14, 2, 19, 46, 7, 1, 0.35, 'heavy', 'hitHeavy', { launch: true }),
    gs_air: M(0, 205, -60, 180, 40, 13, 5, 0, 22, 5, 0.85, 0.3, 'light', 'hitHeavy', { air: true }),
    gs_slam: M(-160, 160, 0, 100, 80, 24, 11, 8, 36, 8, 1.2, 0.55, 'heavy', 'hitHeavy', { ring: true }),
    // ---- rapier: fast, precise, long reach
    rs_l1: M(20, 205, 70, 150, 26, 5, 3, 0, 14, 2, 0.45, 0.12, 'light', 'hit'),
    rs_l2: M(20, 200, 100, 190, 26, 5, 3, 0, 14, 2, 0.45, 0.12, 'light', 'hit'),
    rs_l3: M(10, 170, 40, 200, 30, 6, 3.5, 0, 16, 3, 0.5, 0.15, 'light', 'hit'),
    rs_l4: M(30, 232, 60, 150, 30, 10, 9, 2, 26, 5, 0.9, 0.3, 'heavy', 'hitHeavy', { finisher: true }),
    rs_hv: M(20, 210, 60, 180, 30, 4, 1.5, 0, 12, 2, 0.4, 0.1, 'light', 'hit', { multi: true }),
    rs_hv2: M(20, 222, 60, 180, 30, 8, 8, 2, 24, 5, 0.9, 0.3, 'heavy', 'hitHeavy'),
    rs_up: M(0, 160, 0, 240, 30, 7, 1.5, 15, 36, 4, 0.7, 0.25, 'heavy', 'hit', { launch: true }),
    rs_air: M(10, 190, -80, 120, 30, 6, 3, 0, 16, 3, 0.5, 0.15, 'light', 'hit', { air: true }),
    rs_slam: M(-80, 80, 0, 80, 50, 12, 6, 6, 26, 5, 0.9, 0.35, 'heavy', 'hit', { ring: true }),
  };
})();

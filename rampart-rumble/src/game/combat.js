/* Rampart Rumble — hit resolution: hitbox (from frame data, live between 'hit'/'hitoff'
   events) vs hurtbox, one hit per target per activation, damage, reactions, hit-stop
   policy, impact FX, gore setting, camera trauma and positional sound. */
'use strict';

RR.Combat = (function () {
  const GORE = { red: ['#d0182f', '#8e0f22'], goo: ['#7ed957', '#3f8f2a'] };

  function overlaps(att, mv, vic) {
    const s = att.s, hb = vic.hurt, vs = vic.s;
    const a0 = att.x + att.face * mv.x0 * s, a1 = att.x + att.face * mv.x1 * s;
    if (Math.max(a0, a1) < vic.x - hb.w * vs || Math.min(a0, a1) > vic.x + hb.w * vs) return false;
    if (Math.abs(att.z - vic.z) > (mv.zr || 30) + hb.zr) return false;
    const h0 = att.h + mv.h0 * s, h1 = att.h + mv.h1 * s;
    return !(h1 < vic.h || h0 > vic.h + hb.h * vs);
  }

  function resolve(W) {
    for (const att of W.ents) {
      const A = att.atk;
      if (!A || att.dead) continue;
      const foes = att.team === 'player' ? W.enemies : W.players;
      for (const vic of foes) {
        if (vic.dead || vic.invuln > 0 || A.hitSet.has(vic)) continue;
        if (!overlaps(att, A.mv, vic)) continue;
        A.hitSet.add(vic);
        apply(W, att, vic, A.mv);
      }
    }
  }

  /** contact point: where the blade crosses the victim's front, clamped to its body */
  function contact(att, vic, dir) {
    const vs = vic.s, top = vic.sy - vic.hurt.h * vs;
    let y = vic.sy - vic.hurt.h * vs * 0.56;
    const R = att.pup && att.pup.R;
    if (R && att.reach) {
      const m = R.M.weapon;
      y = RR.M.clamp(RR.Mat.ty(m, att.reach * 0.72, 0), top + 18 * vs, vic.sy - 40 * vs);
    }
    return { x: vic.x - dir * vic.hurt.w * vs * 0.55, y };
  }

  function apply(W, att, vic, mv) {
    const dir = att.face;
    const dmg = Math.max(1, Math.round(mv.dmg * (att.dmgMul || 1)));
    vic.hp = Math.max(0, vic.hp - dmg);
    vic.onHit(W, att, mv, dir, vic.face !== dir);
    if (mv.kind === 'heavy') W.hitStop(mv.stop); else W.hitStop(mv.stop, att, vic);
    const c = contact(att, vic, dir);
    RR.FX.X.impact(c.x, c.y, mv.power, dir);
    RR.FX.X.number(c.x + dir * 14, c.y - 56, dmg, 'dmg');
    const gore = RR.Settings ? RR.Settings.data.gore : 'red';
    if (vic.bleeds && GORE[gore]) RR.FX.X.goo(c.x, c.y, 3 + Math.round(mv.power * 3), GORE[gore][0], vic.sy + RR.R(-6, 10), dir);
    W.cam.addTrauma(mv.shake);
    if (mv.punch) W.cam.kick(mv.punch);
    if (RR.Audio) RR.Audio.sfx(mv.sfx || 'hit', { x: c.x - W.cam.x + RR.W / 2 });
  }

  return { resolve, overlaps, apply, contact };
})();

/* Rampart Rumble — Puppet: animation player + procedural life layers + spring parts.
   Every character (knight, enemy, NPC) is a Puppet with an art adapter:
     art = { dims, draw(DL, R, skin, soft, o), stepSoft(R, skin, soft), skin, soft, life:{…} }
   Procedural layers (Animation Bible §2.4) are applied after keyframes, in order. */
'use strict';

RR.Puppet = function (art) {
  const R0 = RR.Rig, I = R0.I, Sp = RR.Spring;
  const RM = RR.Puppet._rm || (RR.Puppet._rm = R0.newPose()), RMX = [I.x];
  const L = Object.assign({
    breathRate: 150, breathAmp: 0.018, shiftRate: 318, shiftAmp: 2.6, leanK: 1.3, leanMax: 9,
    blinkMin: 120, blinkMax: 300, lookAmp: 3.4, headLook: 5, weight: 1,
  }, art.life || {});
  const P = {
    art, R: R0.create(art.dims), anim: RR.Anim.Player(), final: R0.newPose(),
    time: Math.random() * 1000, frame: 0, rootDX: 0,
    // life state
    blinkT: RR.R(60, 200) | 0, blinkF: -1, dbl: false,
    look: { x: 0, y: 0, tx: 0, ty: 0 },
    lean: 0, land: Sp.make(0), hitR: Sp.make(0), hitH: Sp.make(0), hitX: Sp.make(0), headBob: Sp.make(0),
    turnT: 0, face: 1,
    expr: -1, exprT: 0, flash: 0, alphaLast: 0, frozen: 0,
    lifeMul: { breathe: 1, blink: 1, look: 1, lean: 1, shift: 1 },
    play(name, o) { P.anim.play(name, o); },
    get clip() { return P.anim.name; },
    /** force an expression for n frames (-1 = until cleared) */
    setExpr(e, frames = 30) { P.expr = e; P.exprT = frames; },
    hit(fromFront, power = 1) {
      const s = fromFront ? -1 : 1;
      P.hitR.v += s * 5.5 * power; P.hitH.v += s * 9 * power; P.hitX.v += s * 2.5 * power;
      P.land.x = Math.max(P.land.x, 0.06 * power);
      P.flash = Math.max(P.flash, 3);
    },
    landed(speed) {
      const k = RR.M.clamp(speed * 0.022, 0.04, 0.34) * L.weight;
      P.land.x = Math.max(P.land.x, k); P.land.v = 0;
      P.headBob.v += RR.M.clamp(speed * 0.18, 1, 7);
    },
    turned() { P.turnT = 6; },
    /** sim tick. env: { vx, grounded, lookX, lookY (world point or null) } */
    update(frames, env) {
      if (P.frozen > 0) { P.frozen -= frames; return false; }
      P.time += frames; P.frame++;
      const c0 = P.anim.clip, t0 = P.anim.t;
      const done = P.anim.update(frames);
      // root motion: report this tick's keyed x travel (rig units) for gameplay to consume
      P.rootDX = 0;
      if (c0 && c0 === P.anim.clip && c0.src.rootMotion) {
        RR.Anim.sampleInto(c0, Math.min(t0, c0.len), RM, RMX); const a0 = RM[I.x];
        RR.Anim.sampleInto(c0, Math.min(P.anim.t, c0.len), RM, RMX); P.rootDX = RM[I.x] - a0;
      }
      // blink
      if (P.blinkF >= 0) { P.blinkF += frames; if (P.blinkF > 9) { P.blinkF = -1; if (P.dbl) { P.dbl = false; P.blinkT = 6; } } }
      else if ((P.blinkT -= frames) <= 0) { P.blinkF = 0; P.dbl = Math.random() < 0.12; P.blinkT = RR.R(L.blinkMin, L.blinkMax) | 0; }
      // springs
      Sp.step(P.land, 0, 0.22, 0.72); Sp.step(P.hitR, 0, 0.16, 0.74); Sp.step(P.hitH, 0, 0.14, 0.72);
      Sp.step(P.hitX, 0, 0.18, 0.7); Sp.step(P.headBob, 0, 0.2, 0.7);
      if (P.turnT > 0) P.turnT -= frames;
      if (P.exprT > 0 && (P.exprT -= frames) <= 0) P.expr = -1;
      if (P.flash > 0) P.flash -= frames;
      // lean target from velocity (forward-positive)
      const vx = env ? (env.vx || 0) * P.face : 0;
      const tgt = RR.M.clamp(vx * L.leanK, -L.leanMax, L.leanMax);
      P.lean += (tgt - P.lean) * 0.18;
      // look target -> pupil offsets
      if (env && env.lookX !== undefined && env.lookX !== null) {
        const hx = P.R.pts.headX, hy = P.R.pts.headY;
        const dx = (env.lookX - hx) * P.face, dy = env.lookY - hy;
        P.look.tx = RR.M.clamp(dx / 160, -1, 1); P.look.ty = RR.M.clamp(dy / 160, -1, 1);
      } else { P.look.tx *= 0.9; P.look.ty *= 0.9; }
      P.look.x += (P.look.tx - P.look.x) * 0.15; P.look.y += (P.look.ty - P.look.y) * 0.15;
      return done;
    },
    /** build the final pose for rendering (alpha = interpolation fraction) */
    evaluate(alpha = 0) {
      const a = P.frozen > 0 ? 0 : alpha;
      const p = P.final; p.set(P.anim.evaluate(a));
      const c = P.anim.clip, lm = (c && c.src.life) || null;
      if (c && c.src.rootMotion) p[I.x] = 0; // travel is applied to the actor, not the pose
      const mb = (lm && lm.breathe !== undefined ? lm.breathe : 1) * P.lifeMul.breathe;
      const ms = (lm && lm.shift !== undefined ? lm.shift : 1) * P.lifeMul.shift;
      const ml = (lm && lm.lean !== undefined ? lm.lean : 1) * P.lifeMul.lean;
      const mk = (lm && lm.look !== undefined ? lm.look : 1) * P.lifeMul.look;
      const t = P.time + a;
      // 1 breathing
      if (mb) {
        const b = Math.sin((t / L.breathRate) * Math.PI * 2);
        p[I.tsy] += L.breathAmp * b * mb; p[I.tsx] -= L.breathAmp * 0.35 * b * mb;
        p[I.fa1] += 1.6 * b * mb; p[I.ba1] += 2 * b * mb; p[I.nr] -= 1.2 * b * mb;
      }
      // 2 idle weight shift
      if (ms) {
        const s = Math.sin((t / L.shiftRate) * Math.PI * 2);
        p[I.hx] += L.shiftAmp * s * ms; p[I.tr] -= 1.1 * s * ms; p[I.nr] += 1.4 * s * ms;
      }
      // 3 blink
      if (P.blinkF >= 0) {
        const f = P.blinkF + a;
        const lid = f < 3 ? f / 3 : f < 5 ? 1 : Math.max(0, 1 - (f - 5) / 4);
        p[I.lid] = Math.max(p[I.lid], RR.Ease.inOutQuad(RR.M.clamp01(lid)));
      }
      // 4 look-at
      if (mk) {
        p[I.px] += P.look.x * L.lookAmp * mk; p[I.py] += P.look.y * L.lookAmp * 0.7 * mk;
        p[I.nr] += P.look.y * L.headLook * mk;
      }
      // 5 lean into movement + turn pop
      if (ml) { p[I.tr] += P.lean * ml; p[I.nr] -= P.lean * 0.4 * ml; p[I.r] += P.lean * 0.15 * ml; }
      if (P.turnT > 0) { const u = P.turnT / 6; p[I.sx] *= 1 - 0.22 * Math.sin(u * Math.PI); p[I.sy] *= 1 + 0.06 * Math.sin(u * Math.PI); }
      // 6 landing compression (volume-preserving squash on the soles)
      const lq = P.land.x;
      p[I.sy] *= 1 - lq; p[I.sx] *= 1 + lq * 0.7;
      p[I.hdy] += P.headBob.x;
      // 7 directional hit additive
      p[I.tr] += P.hitR.x; p[I.nr] += P.hitH.x; p[I.x] += P.hitX.x;
      return p;
    },
    /** expression + lid + pupils for the art */
    drawOpts(o) {
      const p = P.final;
      o.expr = P.expr >= 0 ? P.expr : p[I.eye] | 0;
      o.lid = p[I.lid]; o.px = p[I.px]; o.py = p[I.py]; o.time = P.time;
      o.flash = P.flash > 0 ? 1 : 0;
      return o;
    },
    solve(x, y, face, scale) {
      if (face !== P.face) { P.face = face; P.turned(); }
      R0.solve(P.R, x, y, face, scale, P.final);
      // the weapon tip (glints, ground rings, spell bolts): the blade runs along the weapon
      // bone's +x for the skin's blade length (a stand-in reach when the skin has none)
      const m = P.R.M.weapon, sk = art.skin, len = sk && sk.sw ? sk.sw.len : 60, pt = P.R.pts;
      pt.tipX = RR.Mat.tx(m, len, 0); pt.tipY = RR.Mat.ty(m, len, 0);
      return P.R;
    },
    stepSoft() { if (art.stepSoft) art.stepSoft(P.R, art.skin, art.soft); },
    /** swap the art in place (gear change): new skin / soft parts / rig dims / life weight.
        The animation player, life layers and springs carry on untouched. */
    reskin(a) {
      Object.assign(art, a);
      if (a.life) Object.assign(L, a.life);
      if (a.dims) P.R = R0.create(art.dims);
    },
    draw(DL, o) {
      P.drawOpts(o);
      // ink keeps its weight relative to the body at any display size (close-ups included)
      DL.ls = P.R.scale;
      art.draw(DL, P.R, art.skin, art.soft, o);
    },
  };
  P.anim.onEvent = null;
  return P;
};

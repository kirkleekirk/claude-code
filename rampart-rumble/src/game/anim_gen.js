/* Rampart Rumble — procedural clip generators for locomotion cycles.
   They emit dense keyframes in the normal clip format (so the Lab, blending and events
   all work unchanged). Feet are planted during stance (constant-speed travel, no
   sliding at the matched speed), roll heel-to-toe, and arc through the swing. */
'use strict';

RR.AnimGen = (function () {
  const E = RR.Ease;
  // sole contact points of the standard boot (boot-local): heel, toe
  const SOLE = [[-14, 16], [34, 15]];
  /* how far the ankle must rise so no sole point dips below the ground at rotation r (deg) */
  function soleLift(rDeg, sole = SOLE) {
    const t = rDeg * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
    let m = -1e9; for (const [x, y] of sole) m = Math.max(m, x * s + y * c);
    return Math.max(0, m - 16);
  }
  /* one foot at cycle phase ph: returns {x, y, r}. S = half stride, D = duty (stance share) */
  function foot(ph, S, lift, D, toe, heel) {
    let x, y, r;
    if (ph < D) {
      const u = ph / D;
      x = S - 2 * S * u;
      // heel strike: toe-up flattening over the first 14 % ; toe-off roll over the last 22 %
      r = u < 0.14 ? -heel * Math.pow(1 - u / 0.14, 2) : u > 0.78 ? toe * Math.pow((u - 0.78) / 0.22, 2) : 0;
      y = -soleLift(r);
    } else {
      const u = (ph - D) / (1 - D);
      x = -S + 2 * S * E.inOutSine(u);
      // toe-down at lift-off easing to toe-up for the strike
      r = toe * Math.pow(1 - u, 2) - heel * Math.pow(u, 1.6) - 6 * Math.sin(Math.PI * u);
      y = -lift * Math.sin(Math.PI * Math.pow(u, 0.85)) - soleLift(r);
    }
    return { x, y, r };
  }
  /** walk/run cycle. p: { len, S, lift, D, toe, heel, bob, lean, twist, rock, swingF, swingB,
      elbowF, elbowB, squash, nod, base:{pose}, bladeSwing, hop } */
  function walk(p) {
    const keys = [];
    const base = p.base || {};
    for (let f = 0; f < p.len; f++) {
      const ph = f / p.len, phB = (ph + 0.5) % 1;
      const F = foot(ph, p.S, p.lift, p.D, p.toe ?? 20, p.heel ?? 12);
      const B = foot(phB, p.S * (p.backS ?? 1), p.lift, p.D, p.toe ?? 20, p.heel ?? 12);
      // body bob: lowest just after each contact, highest at passing
      const bp = Math.cos(Math.PI * 2 * 2 * (ph - (p.lowAt ?? 0.06)));
      const k = {
        flx: F.x + (base.flx || 0), fly: F.y, flr: F.r,
        blx: B.x + (base.blx || 0), bly: B.y, blr: B.r,
        hy: (base.hy || 0) + p.bob * bp - (p.hop ? p.hop * Math.max(0, -bp) : 0),
        sy: 1 - (p.squash || 0) * Math.max(0, bp) + (p.squash || 0) * 0.5 * Math.max(0, -bp),
        sx: 1 + (p.squash || 0) * 0.7 * Math.max(0, bp),
        tr: (base.tr || 0) + (p.lean || 0) + (p.twist || 0) * Math.sin(Math.PI * 2 * ph),
        r: (p.rock || 0) * Math.sin(Math.PI * 2 * ph),
        nr: (base.nr || 0) - (p.twist || 0) * 0.5 * Math.sin(Math.PI * 2 * ph) + (p.nod || 0) * bp,
        hx: (base.hx || 0) + (p.hxSwing || 0) * Math.sin(Math.PI * 2 * 2 * ph),
        fa1: (base.fa1 || 0) - (p.swingF || 0) * Math.cos(Math.PI * 2 * ph),
        fa2: (base.fa2 || 0) + (p.elbowF || 0) * Math.sin(Math.PI * 2 * ph),
        ba1: (base.ba1 || 0) + (p.swingB || 0) * Math.cos(Math.PI * 2 * ph),
        ba2: (base.ba2 || 0) + (p.elbowB || 0) * Math.sin(Math.PI * 2 * ph + 1),
        ba3: base.ba3 || 0,
      };
      if (base.bl !== undefined) k.bl = base.bl + (p.bladeSwing || 0) * Math.sin(Math.PI * 2 * ph + 0.9);
      for (const c in base) if (k[c] === undefined && c !== 'bl') k[c] = base[c];
      keys.push([f, f === 0 ? 'inOutSine' : 'plant', k]);
    }
    const ev = [[0, 'step', 'F'], [Math.round(p.len / 2), 'step', 'B']];
    return Object.assign({ len: p.len, loop: true, gen: true, keys, ev, blend: p.blend ?? 6, drag: p.drag ?? 1.2,
      speed: 2 * p.S / (p.D * p.len) }, p.extra || {});
  }
  return { walk, foot, soleLift };
})();

/* Rampart Rumble — a knight clip's cosmetic events turned into FX and sound.
   Shared by the knight in the world, the Knight Creator stage and the Animation Lab, so a
   clip's 'sfx' / 'step' / 'dust' / 'fx' / 'shake' events look and sound the same everywhere.
   Gameplay events (hit, inv, launch, cast, item, ...) belong to the actor, not here.
   o = { pup, s: draw scale, floor: ground y, pan: screen x for stereo, cam: camera or null } */
'use strict';

RR.KnightFX = (function () {
  const FX = () => RR.FX.X;

  /** returns true when the event was cosmetic and handled */
  function event(type, arg, o) {
    const R = o.pup.R, s = o.s || 1, fy = o.floor, M = R.M, pts = R.pts;
    switch (type) {
      case 'sfx': RR.Audio.sfx(arg, { x: o.pan }); return true;
      case 'step': {
        const m = arg === 'B' ? M.bootB : M.bootF;
        FX().dust(m[4], fy + 2, 1, 10 * s, 13 * s);
        RR.Audio.sfx(o.pup.art.skin.ar.weight === 'heavy' ? 'stepMetal' : 'step', { x: o.pan, gap: 0.05 });
        return true;
      }
      case 'dust': {
        const mid = (M.bootF[4] + M.bootB[4]) / 2;
        switch (arg) {
          case 'land': FX().dustBurst(mid, fy, 0.9 * s); break;
          case 'jump': FX().dustBurst(mid, fy, 0.6 * s); break;
          case 'kick': FX().dust(M.bootB[4], fy, 4, 14 * s, 16 * s); break;
          case 'skid': FX().dust(M.bootF[4], fy, 3, 10 * s, 15 * s); break;
          case 'ring': { // the weapon meets the ground
            const x = pts.tipX;
            FX().ring(x, fy, 70 * s, '#fff6d0', 14, 8 * s); FX().dustBurst(x, fy, 1.3 * s);
            FX().debris(x, fy - 6, 4, '#8a6a4a', fy, 0.6);
            break;
          }
        }
        return true;
      }
      case 'fx': {
        const hx = pts.headX, hy = pts.headY, face = R.face;
        switch (arg) {
          case 'glint': FX().twinkle(pts.tipX, pts.tipY); break;
          case 'sparkle': for (let i = 0; i < 3; i++) FX().twinkle(hx + RR.R(-60, 60) * s, hy + RR.R(-70, 10) * s); break;
          case 'dizzy': FX().note(hx, hy - 80 * s, 'star', 50); break;
          case 'soul': FX().puff(hx, hy, 46 * s, '#eef6ff', 7); FX().twinkle(hx, hy - 40 * s); break;
          case 'crumbs': FX().debris(hx + 36 * s * face, hy + 30 * s, 4, '#d9a25a', fy, 0.35); break;
          case 'levelup':
            FX().ring(pts.chestX, pts.chestY, 120 * s, '#ffe27a', 18, 10 * s);
            for (let i = 0; i < 5; i++) FX().twinkle(pts.chestX + RR.R(-90, 90) * s, pts.chestY + RR.R(-140, 40) * s);
            break;
          case 'charge': FX().spark(pts.handFX, pts.handFY, 6, '#ffe27a', 6 * s); break;
          case 'bolt': FX().spark(pts.tipX, pts.tipY, 10, '#bff4ff', 14 * s); break;
          case 'shade': FX().smoke(pts.handFX, pts.handFY, 3, 26 * s, 'rgba(90,60,140,0.55)'); break;
          case 'ring': FX().ring(pts.tipX, pts.tipY, 70 * s, '#fff6d0', 14, 8 * s); break;
        }
        return true;
      }
      case 'shake': if (o.cam) o.cam.addTrauma(arg); return true;
    }
    return false;
  }
  return { event };
})();

/* Rampart Rumble — play scene: owns a World, the player knights and the stage. In the
   Gate 1 build it hosts the style-proof slice: Harrowfield Hamlet, one knight, two
   training grunts. ?demo=1 hands the knight to an autopilot (used by the screenshot tests). */
'use strict';

RR.PlayScene = (function () {
  const S = { W: null, paused: false, k: null };

  /** demo autopilot: approach the nearest grunt, line up in depth, swing, repeat */
  function autopilot(k) {
    const W = k.world, foe = k.nearestFoe(W), o = { x: 0, y: 0, light: false };
    if (!foe) return o;
    const dx = foe.x - k.x, dz = foe.z - k.z, want = 172 * k.s;
    if (Math.abs(dz) > 12) o.y = Math.sign(dz);
    if (Math.abs(Math.abs(dx) - want) > 24) o.x = Math.sign(dx) * (Math.abs(dx) > want ? 1 : -1);
    else if (Math.sign(dx) !== k.face) o.x = Math.sign(dx) * 0.3;
    if (!o.x && !o.y && k.state !== 'attack' && W.time % 34 === 0) o.light = true;
    return o;
  }

  S.enter = function (arg = {}) {
    const q = new URLSearchParams(location.search);
    const demo = arg.demo || q.get('demo') === '1';
    const scene = RR.BG.build({ theme: arg.theme || q.get('theme') || 'hamlet', width: 4200, seed: 7 });
    S.W = RR.World({ scene, camX: 1000 });
    if (!RR.Input.players[0]) RR.Input.assign(0, 'kbA');
    const lo = RR.LabScene.GEAR_PRESETS[+(q.get('gear') || 0) % RR.LabScene.GEAR_PRESETS.length];
    S.k = S.W.add(new RR.Knight({ x: 700, z: 150, slot: 0, lo, auto: demo ? autopilot : null }));
    S.W.add(new RR.Grunt({ x: 1120, z: 170 }));
    S.W.add(new RR.Grunt({ x: 1430, z: 70 }));
    S.paused = false;
  };
  S.update = function () {
    const K = RR.Input.key;
    if (S.paused) { if (K('Escape').pressed || RR.Input.menu.confirm) S.paused = false; return; }
    if (K('Escape').pressed) { S.paused = true; return; }
    if (K('F2').pressed) { RR.Scenes.go(RR.LabScene, {}); return; }
    S.W.update();
  };
  S.render = function (ctx, alpha) {
    S.W.render(ctx, S.paused ? 0 : alpha);
    RR.Letter.draw(ctx, 'HARROWFIELD HAMLET', 40, 70, 40, { fill: '#f5c531', align: 'left', tilt: -0.02 });
    RR.Text.draw(ctx, 'A / D / W / S move   ·   J swing   ·   Esc pause   ·   F2 Animation Lab', 42, 108, 22, { fill: '#fff6e0' });
    if (S.paused) {
      ctx.fillStyle = 'rgba(36,24,26,0.55)'; ctx.fillRect(0, 0, RR.W, RR.H);
      RR.Letter.draw(ctx, 'PAUSED', RR.W / 2, RR.H / 2, 110, { fill: '#f5c531', wobble: 1, time: RR.Time.real });
      RR.Text.draw(ctx, 'Press Esc or Enter to carry on', RR.W / 2, RR.H / 2 + 80, 30, { fill: '#fff', align: 'center' });
    }
  };
  S.onBlur = function () { S.paused = true; };
  return S;
})();

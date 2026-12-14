/* Rampart Rumble — play scene: owns a World, the player knights and the stage. enter({ profiles })
   takes the party from the muster screen ([{ slot, devId, arch, lo }]); without it one preset knight. In the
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
    const party = arg.profiles && arg.profiles.length ? arg.profiles : null;
    if (party) { // the knights mustered on the select screen, in slot order
      party.forEach((p, i) => {
        if (!RR.Input.players[p.slot] && p.devId) RR.Input.assign(p.slot, p.devId);
        const k = S.W.add(new RR.Knight({ x: 700 - i * 90, z: 90 + i * 60, slot: p.slot, lo: p.lo, auto: demo ? autopilot : null }));
        if (i === 0) S.k = k;
      });
    } else {
      if (!RR.Input.players[0]) RR.Input.assign(0, 'kbA');
      const lo = RR.LabScene.GEAR_PRESETS[+(q.get('gear') || 0) % RR.LabScene.GEAR_PRESETS.length];
      S.k = S.W.add(new RR.Knight({ x: 700, z: 150, slot: 0, lo, auto: demo ? autopilot : null }));
    }
    S.W.add(new RR.Grunt({ x: 1120, z: 170 }));
    S.W.add(new RR.Grunt({ x: 1430, z: 70 }));
    S.paused = false;
  };
  /** RR.Touch shows its stick and buttons while this is true */
  S.touchPad = () => !S.paused;
  S.update = function () {
    const I = RR.Input, K = I.key, pause = I.anyDevicePressed('pause'); // Esc, a pad's Start, the touch II button
    if (S.paused) { if (pause || I.menu.confirm || I.mouse.pressed) S.paused = false; return; }
    if (pause) { S.paused = true; return; }
    if (K('F2').pressed) { RR.Scenes.go(RR.LabScene, {}); return; }
    S.W.update();
  };
  S.render = function (ctx, alpha) {
    S.W.render(ctx, S.paused ? 0 : alpha);
    RR.Letter.draw(ctx, 'HARROWFIELD HAMLET', 44, 74, 44, { fill: '#efd27a', align: 'left' });
    const touch = RR.Touch.visible();
    RR.Text.draw(ctx, touch ? 'Left thumb moves   ·   the sword button swings   ·   II pauses'
      : 'A / D / W / S move   ·   J swing   ·   Esc pause   ·   F2 Animation Lab', 42, 108, 22, { fill: '#fff6e0' });
    RR.Touch.draw(ctx);
    if (S.paused) {
      ctx.fillStyle = 'rgba(36,24,26,0.55)'; ctx.fillRect(0, 0, RR.W, RR.H);
      RR.Letter.draw(ctx, 'PAUSED', RR.W / 2, RR.H / 2, 110, { fill: '#efd27a', wobble: 0.03, time: RR.Time.real });
      RR.Text.draw(ctx, touch ? 'Tap to carry on' : 'Press Esc or Enter, or click, to carry on', RR.W / 2, RR.H / 2 + 80, 30, { fill: '#fff', align: 'center' });
    }
  };
  S.onBlur = function () { S.paused = true; };
  return S;
})();

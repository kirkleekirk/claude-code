/* Rampart Rumble — play scene: owns a World, the player knights and the stage. enter({ profiles })
   takes the party from the muster screen ([{ slot, devId, arch, lo }]); without it one preset knight. In the
   Gate 1 build it hosts the style-proof slice: Harrowfield Hamlet, one knight, two
   training grunts. ?demo=1 hands the knight to an autopilot (used by the screenshot tests). */
'use strict';

RR.PlayScene = (function () {
  const S = { W: null, paused: false, k: null, t: 0, name: 'HARROWFIELD HAMLET', where: 'CINDER VALE  ·  1-1' };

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
    S.paused = false; S.t = 0;
  };
  /** RR.Touch shows its stick and buttons while this is true */
  S.touchPad = () => !S.paused;
  S.update = function () {
    const I = RR.Input, K = I.key, pause = I.anyDevicePressed('pause'); // Esc, a pad's Start, the touch II button
    if (S.paused) { if (pause || I.menu.confirm || I.mouse.pressed) S.paused = false; return; }
    if (pause) { S.paused = true; return; }
    if (K('F2').pressed) { RR.Scenes.go(RR.LabScene, { back: true, lo: S.k && S.k.lo }, { push: true }); return; }
    S.t++;
    S.W.update();
  };
  /* the level card: the stage name pops in letter by letter over a torn banner, holds, then the
     letters pop back out (last first) and the banner snaps shut, clearing the screen for the
     fight. Nothing fades through half-alpha (half-transparent outlines ghost over each other).
     The controls hint lingers at the bottom a little longer. */
  const CARD_IN = 12, CARD_OUT = 200, CARD_POP = 26, HINT_OUT = 600;
  function drawCard(ctx) {
    const t = S.t, out = RR.M.clamp01((t - CARD_OUT) / CARD_POP);
    if (t < CARD_IN || out >= 1) return;
    const cx = RR.W / 2, cy = 300;
    // the banner unrolls from the middle as the card arrives and rolls up once the name has gone
    const open = RR.Ease.outBack(RR.M.clamp01((t - CARD_IN) / 12)) * (1 - RR.Ease.inBack(RR.M.clamp01((out - 0.55) / 0.45)));
    const w = (RR.Letter.measure(S.name, 92) + 70) * Math.max(0, open), h = 122;
    if (open > 0.02) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(cx - w / 2 - 40, cy - h / 2); ctx.lineTo(cx + w / 2 + 40, cy - h / 2); ctx.lineTo(cx + w / 2 + 6, cy); ctx.lineTo(cx + w / 2 + 40, cy + h / 2);
      ctx.lineTo(cx - w / 2 - 40, cy + h / 2); ctx.lineTo(cx - w / 2 - 6, cy); ctx.closePath();
      ctx.fillStyle = '#2a1d17'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = RR.INK; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w / 2, cy - h / 2 + 11); ctx.lineTo(cx + w / 2, cy - h / 2 + 11); ctx.moveTo(cx - w / 2, cy + h / 2 - 11); ctx.lineTo(cx + w / 2, cy + h / 2 - 11);
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#8a7240'; ctx.stroke();
      ctx.restore();
    }
    RR.Letter.draw(ctx, S.where, cx, cy - h / 2 - 16, 34, { fill: '#efd27a', stagger: (t - CARD_IN - 6) / 18, out: out * 1.6 });
    RR.Letter.draw(ctx, S.name, cx, cy + 38, 92, { fill: '#efd27a', stagger: (t - CARD_IN) / 34, out });
  }
  function hintText(touch) {
    return touch ? 'Left thumb moves   ·   the sword button swings   ·   II pauses'
      : 'A / D / W / S move   ·   J swing (keep tapping for a four-hit combo)   ·   Esc pause';
  }
  S.render = function (ctx, alpha) {
    S.W.render(ctx, S.paused ? 0 : alpha);
    const touch = RR.Touch.visible();
    drawCard(ctx);
    const ha = RR.M.clamp01((S.t - 30) / 20) * (1 - RR.M.clamp01((S.t - HINT_OUT) / 60));
    if (ha > 0.01 && !S.paused) RR.Text.draw(ctx, hintText(touch), RR.W / 2, RR.H - 34, 24, { fill: '#fff6e0', align: 'center', alpha: ha });
    RR.Touch.draw(ctx);
    if (S.paused) {
      ctx.fillStyle = 'rgba(36,24,26,0.55)'; ctx.fillRect(0, 0, RR.W, RR.H);
      RR.Letter.draw(ctx, 'PAUSED', RR.W / 2, RR.H / 2, 110, { fill: '#efd27a', wobble: 0.03, time: RR.Time.real });
      RR.Text.draw(ctx, touch ? 'Tap to carry on' : 'Press Esc or Enter, or click, to carry on', RR.W / 2, RR.H / 2 + 80, 30, { fill: '#fff', align: 'center' });
      RR.Text.draw(ctx, hintText(touch), RR.W / 2, RR.H / 2 + 136, 24, { fill: '#e8dcc4', align: 'center' });
      if (!touch) RR.Text.draw(ctx, 'F2 opens the Animation Lab', RR.W / 2, RR.H / 2 + 176, 22, { fill: '#c9bba0', align: 'center' });
    }
  };
  S.onBlur = function () { S.paused = true; };
  /* back from the Animation Lab: wait on the pause card rather than dropping straight into the fight */
  S.resume = function () { S.paused = true; };
  return S;
})();

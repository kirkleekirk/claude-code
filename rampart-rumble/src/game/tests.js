/* Rampart Rumble — game self-tests (run from the debug menu or `node tools/check.js test`). */
'use strict';

(function () {
  const T = RR.SelfTest;
  const DL = RR.Pen.List(200);

  function partCount(pup) {
    pup.play(pup.clip || Object.keys(RR.Anim.clips)[0], { blend: 0 });
    pup.update(1, { vx: 0, grounded: true }); pup.evaluate(0); pup.solve(500, 800, 1, 1); pup.stepSoft();
    DL.reset(); pup.draw(DL, {});
    return DL.count;
  }

  T.add('Knight rig draws at least 22 parts with every gear preset', a => {
    for (const lo of RR.LabScene.GEAR_PRESETS) {
      const p = RR.KnightArt.puppet(lo); p.play('k_idle_broad', { blend: 0 });
      const n = partCount(p); a(n >= 22, `preset ${lo.name || ''} drew ${n} parts`);
    }
  });

  T.add('Enemy rigs draw at least 16 parts', a => {
    for (const id of Object.keys(RR.LabScene.CHARS)) {
      const c = RR.LabScene.CHARS[id]; if (c.gear) continue;
      const p = c.make(); p.play(c.prefix + 'idle', { blend: 0 });
      const n = partCount(p); a(n >= 16, `${id} drew ${n} parts`);
    }
  });

  T.add('Animation clips pass lint and every follow-up clip exists', a => {
    a(RR.Anim.lintLog.length === 0, RR.Anim.lintLog[0]);
    for (const [name, c] of Object.entries(RR.Anim.clips)) {
      if (c.src.next) a(RR.Anim.clips[c.src.next], `${name}: next "${c.src.next}" missing`);
    }
  });

  T.add('Clip sound events name real sound effects', a => {
    for (const [name, c] of Object.entries(RR.Anim.clips)) {
      for (const e of c.src.ev || []) if (e[1] === 'sfx') a(RR.Audio.SFX[e[2]], `${name}: unknown sfx "${e[2]}"`);
    }
  });

  T.add('Move hitboxes and hurtboxes are well formed', a => {
    for (const [k, m] of Object.entries(RR.DATA.moves)) {
      a(m.x1 > m.x0 && m.h1 > m.h0 && m.zr > 0 && m.dmg > 0, `move ${k} has a malformed box`);
      a(RR.Audio.SFX[m.sfx], `move ${k}: unknown sfx ${m.sfx}`);
    }
  });

  T.add('Store round-trips values (persistent or in-memory fallback)', a => {
    const k = 'rampartRumble.selftest';
    RR.Store.set(k, { v: [1, 2, 3] });
    const r = RR.Store.get(k, null);
    RR.Store.remove(k);
    a(r && r.v && r.v[2] === 3, 'value did not round-trip');
    a(RR.Store.get(k, 'gone') === 'gone', 'remove failed');
  });

  T.add('A knight light attack damages a training grunt', a => {
    const W = RR.World({});
    const g = W.add(new RR.Grunt({ x: 900, z: 150 }));
    let pressed = false;
    W.add(new RR.Knight({ x: 760, z: 150, lo: RR.LabScene.GEAR_PRESETS[0], auto: () => {
      const r = { x: 0, y: 0, light: !pressed }; pressed = true; return r;
    } }));
    const hp0 = g.hp;
    for (let i = 0; i < 60; i++) W.update();
    RR.FX.clear();
    a(g.hp < hp0, `grunt hp ${g.hp} (was ${hp0})`);
  });
})();

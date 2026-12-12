/* Rampart Rumble — boot. Defines all animation clips, then starts the first scene.
   URL options: ?scene=lab|play  ?manual=1 (tests step the loop by hand). */
'use strict';

(function () {
  RR.KnightAnims.defineAll();
  RR.EnemyAnims.defineAll();
  if (RR.Anim.lintLog.length) console.warn('animation lint:\n' + RR.Anim.lintLog.join('\n'));
  const q = new URLSearchParams(location.search);
  const scenes = { lab: RR.LabScene, play: RR.PlayScene };
  RR.App.start(scenes[q.get('scene')] || RR.PlayScene, {}, { manual: q.get('manual') === '1' });
})();

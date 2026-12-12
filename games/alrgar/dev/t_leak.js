// Play into mid/late story, then Quit to title + New Game; check for leftover state.
const { open, startGame } = require('./h.js');
const LOAD = process.argv.includes('--load');
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const { browser, page, errors } = await open(html);
  if (LOAD) await page.evaluate(() => { window.__LEAK_LOAD__ = true; });
  await startGame(page);
  const r = await page.evaluate(async () => {
    const T = window.__alrgar, I = window.__int, G = T.G;
    const snap = () => ({
      step: G.story.step, ents: T.PA.ents.filter((e) => !e.dead).map((e) => e.type), pickups: T.PA.pickups.length,
      grave: !!I.Q.grave, fires: (I.Q.fires || []).length, kfig: !!I.Q.kayleighFig, uv: !!I.Q.uvPrints, lodge: I.Q.lodge.length, doc: !!I.Q.doc, boss: !!(I.BOSS.e && !I.BOSS.e.dead),
      roots: I.W.rootsWall ? I.W.rootsWall.visible : null, rootsBox: I.W.boxes.includes(I.W.rootsBox),
      missing: T.NP.list.filter((c) => c.missing).map((c) => c.id), shifted: T.NP.list.filter((c) => c.shifted).map((c) => c.id),
      cars: T.V.cars.length, owned: T.V.cars.filter((c) => c.rec).length, cash: G.cash, heat: G.heat, contracts: G.contracts.length,
      photos: G.photos.length, flags: Object.keys(G.flags).length, known: Object.keys(G.known).length, reyesAlly: !!T.PO.reyesAlly,
      sceneChildren: T.scene.children.length, shrineWisps: (I.Q.shrineWisps || []).filter((w) => !w.dead).length, shifter: !!(I.Q.shifter && !I.Q.shifter.dead),
    });
    const fresh = snap();
    // advance into case 2/3 state with world objects
    I.setStep('c1_dig', true); G.inv.shovel = 1; I.digMill();
    I.setStep('c2_marsh', true); I.setupMarsh();
    I.setStep('c2_shrine', true); I.spawnShrineWisps();
    G.flags.shifterHost = 'penny'; I.setStep('c3_expose', true); I.revealShifter(T.NP.byId.penny);
    I.setStep('c4_lookout', true); T.setTime(23.5); I.setupRitual();
    G.flags.gateOpen = true; I.W.rootsWall.visible = false; I.W.boxes = I.W.boxes.filter((b) => b !== I.W.rootsBox);
    I.setStep('c5_hollow', true); I.spawnBoss();
    T.PO.reyesAlly = true; G.heat = 3;
    T.step(1 / 30, 5);
    const mid = snap();
    I.quitToTitle(); T.newGame(); T.skipIntro(); T.step(1 / 30, 5);
    const after = snap();
    if (window.__LEAK_LOAD__) {
      // save fresh state, re-advance the story, then load: world must match the save again
      G.mode = 'play'; I.saveGame(); const saved = localStorage.getItem(I.SAVE_KEY);
      I.setStep('c1_dig', true); G.inv.shovel = 1; I.digMill();
      I.setStep('c2_marsh', true); I.setupMarsh();
      I.setStep('c4_lookout', true); T.setTime(23.5); I.setupRitual();
      G.flags.gateOpen = true; I.W.rootsWall.visible = false; I.W.boxes = I.W.boxes.filter((b) => b !== I.W.rootsBox);
      I.setStep('c5_hollow', true); I.spawnBoss(); T.PO.reyesAlly = true;
      T.step(1 / 30, 5);
      I.quitToTitle(); localStorage.setItem(I.SAVE_KEY, saved); I.loadGame(); I.startPlay(false); T.step(1 / 30, 5);
      const loaded = snap();
      return { fresh, mid, after: loaded };
    }
    return { fresh, mid, after };
  });
  const diff = {};
  for (const k of Object.keys(r.fresh)) if (JSON.stringify(r.fresh[k]) !== JSON.stringify(r.after[k])) diff[k] = { fresh: r.fresh[k], mid: r.mid[k], afterNewGame: r.after[k] };
  console.log(JSON.stringify(diff, null, 1));
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();

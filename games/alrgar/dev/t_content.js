// Exercise the new content: payphone calls, radio show, Annie, new contracts, Room 9, train photo.
const { open, startGame } = require('./h.js');
(async () => {
  const { browser, page, errors } = await open(process.argv[2]);
  await startGame(page);
  const r = await page.evaluate(() => {
    const T = window.__alrgar, I = window.__int, G = T.G, out = {};
    const scenes = [], toasts = [];
    I.on('dialogueScene', (s) => scenes.push(s));
    I.on('toast', (t) => toasts.push(t.t));
    const run = (sec) => { for (let i = 0; i < sec * 30; i++) { G.hp = 100; G.invuln = 1e9; if (G.menu) { I.UI.returnTo = null; T.closePanel(); } T.step(1 / 30, 1); } };
    // --- payphone: night, walk near the gas station phone
    T.exitCar(); T.setTime(23); G.flags.phoneNight = null;
    T.teleport(-111, 52); run(1);
    out.ring = !!I.Q.ring;
    T.teleport(-111.3, 32.6); run(0.5);
    const its = I.W ? null : null;
    const opts = (I.interactables ? I.interactables() : []);
    // answer through the act the interaction source would use
    const n0 = scenes.length;
    if (I.Q.ring) I.answerPhone(I.Q.ring.i);
    out.call1 = scenes.slice(n0).map((s) => s.title + ': ' + s.lines.join(' | ')).join('\n');
    // more calls: force rings and answer 8 times
    const calls = [];
    for (let k = 0; k < 8; k++) { I.Q.ring = { i: 0, t: 30, beat: 0 }; const m = scenes.length; I.answerPhone(0); calls.push(scenes.slice(m).map((s) => s.lines[0]).join('')); }
    out.calls = calls;
    out.waypoint = G.waypoint;
    // --- radio show
    T.teleport(-330, 25.9); const car = T.V.player; I.enterCar(car); T.setTime(22);
    const t0 = toasts.length; I.Q.radioT = 0; run(0.2);
    out.radio = toasts.slice(t0).filter((t) => t.includes('📻'));
    // --- Annie at the dam at dusk
    T.exitCar(); T.setTime(19.5); I.PA.annieDay = -1; G.flags.annieTip = true;
    T.teleport(-40, 120); run(0.5);
    const an = I.PA.ents.find((e) => e.type === 'annie');
    out.annie = an ? { x: +an.x.toFixed(1), z: +an.z.toFixed(1), y: +an.y.toFixed(2), rd: +I.riverDist(an.x, an.z).toFixed(1) } : null;
    if (an) {
      run(3);
      out.annie2 = { x: +an.x.toFixed(1), z: +an.z.toFixed(1), y: +an.y.toFixed(2), sink: +an.sink.toFixed(2), dead: an.dead };
      // photograph her from the bank: aim camera at her
      const c = T.camera; c.position.set(an.x + 22, 3, an.z + 8); c.lookAt(an.x, an.y + 1.5, an.z); c.updateMatrixWorld();
      G.inv.film = 5; const ph = I.capturePhoto(T.renderer || I.renderer, c);
      out.annieShot = { title: ph.title, value: ph.value, q: +ph.q.toFixed(2) };
      // walk up close: she dives
      T.teleport(an.x + 6, an.z); run(4);
      out.annie3 = { dove: an.dove, dead: an.dead, sink: +(an.sink || 0).toFixed(2) };
    }
    // --- ghost train photo
    T.setTime(3.2); I.PA.trainRan = -1; T.teleport(-420, -60); run(0.3);
    const tr = I.PA.ents.find((e) => e.type === 'train');
    if (tr) { run(2); const c = T.camera; c.position.set(tr.x + 25, tr.y + 4, tr.z + 10); c.lookAt(tr.x, tr.y + 2, tr.z); c.updateMatrixWorld(); const ph = I.capturePhoto(T.renderer || I.renderer, c); out.trainShot = { title: ph.title, value: ph.value, def: tr.def.name }; }
    // --- new contracts: accept each and spawn at night
    const ids = ['spillway', 'longdistance', 'singing', 'room4', 'deadair'];
    out.contracts = {};
    for (const id of ids) {
      const t = I.CONTRACTS.find((c) => c.id === id);
      const k = { id: 'test' + id, tpl: t.id, title: t.title, client: t.client, loc: t.loc, ent: t.ent, n: t.n, pay: t.pay, text: t.text, status: 'active', killed: 0, night: -1, clean: false, day: G.day };
      G.contracts.push(k);
      T.setTime(23); T.teleport(t.loc[0] + 30, t.loc[1]); I.updateContracts();
      const es = I.PA.ents.filter((e) => e.contract === k);
      out.contracts[id] = { spawned: es.length, client: !!T.NP.byId[t.client], ys: es.map((e) => +(e.y - I.groundY(e.x, e.z)).toFixed(2)) };
      for (const e of es) I.banish(e);
      out.contracts[id].status = k.status;
    }
    // --- Room 9
    G.flags.room9Found = false; G.cash = 500; const film0 = G.inv.film || 0;
    const sl = I.doSleep({ kind: 'motel', name: 'Lucky Pine, Room 9', quality: 0.9, cost: 35 }, 8);
    out.room9 = { events: sl.events, film: (G.inv.film || 0) - film0 };
    // --- Kayleigh reward
    const c0 = G.cash; I.wakeKayleigh(); out.kayleigh = G.cash - c0;
    out.toastsSample = toasts.slice(-6);
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('errors', errors);
  await browser.close();
})();

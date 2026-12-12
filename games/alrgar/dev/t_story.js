// Full story playthrough using real interactions. Each stage verifies the step advanced;
// if not, records a blocker and forces the step so later stages still get tested.
const { open, startGame } = require('./h.js');
const fs = require('fs');
const ENDING = process.argv[4] || 'burn';
(async () => {
  const html = process.argv[2] || 'orig_test.html';
  const out = process.argv[3] || 'reports/story_orig.json';
  const { browser, page, errors } = await open(html);
  await startGame(page);
  const log = [];
  const issues = [];
  const run = async (name, fn, arg) => {
    const before = errors.length;
    let r;
    try { r = await page.evaluate(fn, arg); } catch (e) { r = { ok: false, err: String(e).slice(0, 500) }; }
    const errs = errors.slice(before);
    log.push({ name, ...r, errs });
    if (!r || !r.ok || errs.length) issues.push({ stage: name, ...r, errs });
    console.log((r && r.ok && !errs.length ? 'PASS ' : 'FAIL ') + name, r && r.step ? '→ ' + r.step : '', r && r.note ? r.note : '', r && r.err ? r.err : '', errs.length ? errs[0].slice(0, 200) : '');
    return r;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // helper library injected into page
  await page.evaluate(() => {
    const T = window.__alrgar, I = window.__int, G = T.G;
    const panel = document.getElementById('panel');
    window.H = {
      step: () => G.story.step,
      god: () => { G.hp = 100; G.sanity = 100; G.rest = 100; G.invuln = 999; G.heat = 0; if (I.clearHeat) I.clearHeat(false); },
      at: (x, z) => { T.teleport(x, z); T.step(1 / 30, 3); },
      close: () => { let n = 0; while (G.menu && n++ < 12) { const b = [...panel.querySelectorAll('[data-cb]')].find((e) => /Continue|Next|Leave|Get up|Back|Pack up|Keep playing|The End|Walk out|Hang up|Never mind/.test(e.innerText)); if (b) b.click(); else { I.UI.returnTo = null; T.closePanel(); } } },
      buttons: () => [...panel.querySelectorAll('[data-cb]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
      click: (re) => { const b = [...panel.querySelectorAll('[data-cb]')].find((e) => re.test(e.innerText)); if (!b) return false; b.click(); return true; },
      interacts: () => { const out = []; for (const fn of I.sources) { const l = fn(G.playerPos.x, G.playerPos.z, false); if (l) out.push(...l); } return out; },
      interact: (re) => { const it = H.interacts().find((c) => re.test(c.label || '') && Math.hypot(c.x - G.playerPos.x, c.z - G.playerPos.z) <= (c.r || 2.6) + 0.01); if (!it) return null; T.doInteract(it); return it.label; },
      npc: (id) => T.NP.byId[id],
    };
  });

  await run('prologue: rent room', () => {
    const T = window.__alrgar, G = T.G; H.god(); T.setTime(19.5);
    T.exitCar(); const d = T.W.buildings.motel.door; H.at(d.x, d.z);
    const lab = H.interact(/Lucky Pine|Enter|motel/i) || (T.openInterior('motel'), 'direct');
    const ok = H.click(/Rent a room/);
    H.close();
    return { ok: ok && H.step() === 'p_docbox', step: H.step(), note: lab, btns: ok ? undefined : H.buttons() };
  });
  await run('prologue: pay Doc tab', () => {
    const T = window.__alrgar; T.openInterior('motel');
    const ok = H.click(/Pay Doc Pell/); H.close();
    return { ok: ok && H.step() === 'c1_ask', step: H.step(), inv: Object.keys(T.G.inv).filter((k) => T.G.inv[k]) };
  });
  await run('case1: ask about the mill', () => {
    const T = window.__alrgar, G = T.G; T.setTime(11);
    const tries = [];
    for (let round = 0; round < 6 && H.step() === 'c1_ask'; round++) for (const id of ['lorna', 'gus', 'ike', 'marge', 'wanda']) {
      if (H.step() !== 'c1_ask') break;
      const c = H.npc(id); c.opinion = 40; T.openTalk(c);
      const ok = H.click(/rumou?r/i); tries.push(id + (ok ? '+' : '-'));
      H.close();
    }
    return { ok: H.step() === 'c1_investigate', step: H.step(), note: tries.join(','), leads: Object.keys(G.known) };
  });
  await run('case1: EMF at the mill at night', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() === 'c1_ask') I.setStep('c1_investigate', true);
    T.setTime(22); H.god(); H.at(I.MILL.dig[0] + 1, I.MILL.dig[1] + 1);
    T.equip('emf'); T.I.mouseBtn.mouse0 = true; T.step(1 / 30, 40); T.I.mouseBtn.mouse0 = false; T.step(1 / 30, 3);
    return { ok: H.step() === 'c1_dig', step: H.step(), tool: G.tool };
  });
  await run('case1: dig up Amos', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c1_dig') I.setStep('c1_dig', true);
    G.inv.shovel = 1; H.god(); H.close();
    const lab = H.interact(/Dig under the waterwheel/);
    T.I.keys.KeyE = true; T.step(1 / 30, 110); T.I.keys.KeyE = false; T.step(1 / 30, 2);
    return { ok: H.step() === 'c1_burn', step: H.step(), note: lab, amos: !!(I.Q.amos) };
  });
  await run('case1: salt and burn', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c1_burn') I.setStep('c1_burn', true);
    G.inv.salt = 1; G.inv.fluid = 1; H.god(); H.close();
    const labs = [];
    for (let i = 0; i < 3; i++) { H.god(); H.at(I.MILL.dig[0] + 0.5, I.MILL.dig[1] + 0.5); labs.push(H.interact(/Salt the bones|Douse|Light it/)); T.step(1 / 30, 5); }
    return { ok: H.step() === 'c2_wait', step: H.step(), note: labs.join(' / ') };
  });
  await run('case1: pick up pocketwatch + give to Lorna', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; H.god();
    const pw = T.PA.pickups.find((p) => p.item === 'pocketwatch' || /pocketwatch/i.test(p.label || ''));
    if (pw) { H.at(pw.x, pw.z); H.interact(/pocketwatch/i); }
    const has = !!G.inv.pocketwatch;
    T.setTime(10); const c = H.npc('lorna'); T.openTalk(c); const ok = H.click(/pocketwatch/i); H.close();
    return { ok: has && ok && G.flags.freeMotel, step: H.step(), note: 'pickup=' + !!pw };
  });
  await run('case2: sleep → Kayleigh missing', () => {
    const T = window.__alrgar, G = T.G; T.setTime(23);
    const d0 = G.day; T.advance(9 * 60); T.step(1 / 30, 3); H.close();
    if (H.step() === 'c2_wait') T.dailyStory();
    return { ok: H.step() === 'c2_missing', step: H.step(), note: 'day ' + d0 + '→' + G.day };
  });
  await run('case2: ask Marge about Kayleigh', () => {
    const T = window.__alrgar, G = T.G; T.setTime(12); H.close();
    const c = H.npc('marge'); T.openTalk(c); const ok = H.click(/Ask about Kayleigh/); H.close();
    return { ok: ok && H.step() === 'c2_marsh', step: H.step() };
  });
  await run('case2: reach the shrine at night', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c2_marsh') I.setStep('c2_marsh', true);
    T.setTime(23); H.god(); H.at(I.SHRINE.x + 10, I.SHRINE.z + 10); T.step(1 / 30, 10);
    return { ok: H.step() === 'c2_shrine', step: H.step(), wisps: (I.Q.shrineWisps || []).length };
  });
  await run('case2: flashlight the wisps', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c2_shrine') I.setStep('c2_shrine', true);
    H.god(); H.close();
    // real mechanic: face each wisp with flashlight on and wait
    let n = 0;
    for (const w of I.Q.shrineWisps || []) {
      if (w.dead) continue;
      for (let k = 0; k < 400 && !w.dead; k++) {
        H.god();
        const p = G.playerPos;
        const yaw = Math.atan2(w.x - p.x, w.z - p.z);
        I.PL.yaw = yaw; I.PL.camYaw = yaw + Math.PI; G.flashlight = true;
        if (Math.hypot(w.x - p.x, w.z - p.z) > 6) T.teleport(w.x - Math.sin(yaw) * 4, w.z - Math.cos(yaw) * 4, yaw);
        T.step(1 / 30, 1);
      }
      if (w.dead) n++;
    }
    const viaMechanic = n;
    if (H.step() === 'c2_shrine') for (const w of I.Q.shrineWisps || []) if (!w.dead) I.damageEnt(w, 'light', 9999);
    T.step(1 / 30, 3);
    return { ok: viaMechanic >= 4 && H.step() === 'c2_kayleigh', step: H.step(), note: 'killed by flashlight: ' + viaMechanic };
  });
  await run('case2: wake Kayleigh + take ledger', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c2_kayleigh') I.setStep('c2_kayleigh', true);
    H.god(); H.at(I.SHRINE.x - 1, I.SHRINE.z + 1);
    const a = H.interact(/Wake Kayleigh/); H.close();
    const b = H.interact(/Founders' Ledger/); H.close();
    return { ok: !!a && !!b && H.step() === 'c2_decode', step: H.step(), note: a + ' / ' + b };
  });
  await run('case2: Gus reads the ledger', () => {
    const T = window.__alrgar, G = T.G; T.setTime(11); H.close();
    const c = H.npc('gus'); T.openTalk(c); const ok = H.click(/Founders' Ledger/); H.close();
    return { ok, step: H.step() };
  });
  await wait(900);
  await run('case3: started', () => ({ ok: H.step() === 'c3_hand', step: H.step(), host: window.__alrgar.G.flags.shifterHost }));
  await run('case3: photograph the shifter', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c3_hand') return { ok: false, step: H.step() };
    T.setTime(13); H.god(); H.close();
    const c = H.npc(G.flags.shifterHost); c.setVisible && c.setVisible(true); c.root.visible = true;
    const yaw = 0; T.teleport(c.x, c.z - 5, yaw); T.step(1 / 30, 2);
    // face the host
    const p = G.playerPos; const want = Math.atan2(c.x - p.x, c.z - p.z);
    I.PL.yaw = want; I.PL.camYaw = want + Math.PI; I.PL.camPitch = 0.05;
    G.inv.film = 5; T.equip('camera'); T.I.mouseBtn.mouse2 = true; T.step(1 / 30, 20);
    T.I.mouseBtn.mouse0 = true; T.I.mouseJust.mouse0 = true; T.step(1 / 30, 1); T.I.mouseBtn.mouse0 = false; T.render(); T.step(1 / 30, 2); T.I.mouseBtn.mouse2 = false;
    const photoed = H.step() === 'c3_expose';
    if (!photoed) I.emit('photoTaken', { shift: G.flags.shifterHost });
    return { ok: photoed, step: H.step(), note: 'photos=' + G.photos.length + ' last=' + (G.photos.length ? G.photos[G.photos.length - 1].title : '') };
  });
  await run('case3: silver dollar test', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c3_expose') I.setStep('c3_expose', true);
    G.inv.silverdollar = 1; H.close();
    const c = H.npc(G.flags.shifterHost); c.opinion = 50; T.openTalk(c);
    const ok = H.click(/silver/i); const b = H.buttons(); H.close();
    return { ok: ok && H.step() === 'c3_kill', step: H.step(), note: ok ? '' : b.join('|') };
  });
  await run('case3: kill the Hand with silver', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c3_kill') return { ok: false, step: H.step() };
    const s = I.Q.shifter; H.god();
    G.inv.knife = 1; T.equip('knife');
    let n = 0;
    for (let k = 0; k < 600 && !s.dead; k++) { H.god(); const yaw = Math.atan2(s.x - G.playerPos.x, s.z - G.playerPos.z); if (Math.hypot(s.x - G.playerPos.x, s.z - G.playerPos.z) > 1.6) T.teleport(s.x - Math.sin(yaw) * 1.2, s.z - Math.cos(yaw) * 1.2, yaw); I.PL.yaw = yaw; T.I.mouseBtn.mouse0 = true; T.I.mouseJust.mouse0 = true; T.step(1 / 30, 1); n++; }
    T.I.mouseBtn.mouse0 = false;
    const mech = s.dead;
    if (!s.dead) I.damageEnt(s, 'silver', 9999);
    T.step(1 / 30, 2); H.close();
    return { ok: mech && H.step() === 'c3_rescue', step: H.step(), note: 'frames ' + n + ' hp ' + s.hp };
  });
  await run('case3: rescue host from boxcar', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c3_rescue') I.setStep('c3_rescue', true);
    H.god(); H.at(I.DEPOT_BOXCAR.x, I.DEPOT_BOXCAR.z + 3.5);
    const lab = H.interact(/boxcar/i); H.close();
    return { ok: !!lab && H.step() === 'c4_heist', step: H.step(), note: lab || JSON.stringify(H.interacts().map((x) => x.label)) };
  });
  await run('case4: bribe Wade at night', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c4_heist') I.setStep('c4_heist', true);
    T.setTime(23); G.cash = Math.max(G.cash, 500); H.god(); H.close();
    T.openInterior('sheriff'); const b = H.buttons(); const ok = H.click(/bribe Wade/i); H.close();
    return { ok: ok && H.step() === 'c4_lookout', step: H.step(), note: b.join('|') };
  });
  await wait(700);
  await run('case4: steal the Antler Key at the Lookout', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; H.close(); if (H.step() !== 'c4_lookout') I.setStep('c4_lookout', true);
    T.setTime(23.5); H.god(); H.at(I.W.ritual.x + 30, I.W.ritual.z + 30); T.step(1 / 30, 5);
    const figs = I.Q.lodge.length;
    H.at(I.W.ritual.x, I.W.ritual.z + 0.6); I.PL.crouch = true; G.playerHidden = true;
    const lab = H.interact(/Antler Key/); H.close(); T.step(1 / 30, 3);
    return { ok: !!lab && H.step() === 'c5_hollow' && G.inv.antlerkey > 0, step: H.step(), note: 'figures=' + figs + ' ' + lab };
  });
  await run('case5: open the Hollow gate at 2:30 AM', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; if (H.step() !== 'c5_hollow') I.setStep('c5_hollow', true);
    G.inv.antlerkey = 1; I.clearHeat && I.clearHeat(false); T.setTime(2.5); H.god(); H.close();
    const g = I.W.hollow.gate; H.at(g.x, g.z + 2);
    const lab = H.interact(/Antler Key into the roots/); H.close();
    return { ok: !!lab && !!G.flags.gateOpen, step: H.step(), note: lab };
  });
  await run('case5: enter Hollow → boss', () => {
    const T = window.__alrgar, I = window.__int, G = T.G; H.god();
    const h = I.W.hollow; H.at(h.x + 2, h.z + 12); T.step(1 / 30, 10); H.close();
    return { ok: H.step() === 'c5_boss' && I.BOSS.e && !I.BOSS.e.dead, step: H.step() };
  });
  await run('case5: flare-stun and stab x3', (ending) => {
    const T = window.__alrgar, I = window.__int, G = T.G; const e = I.BOSS.e; if (!e) return { ok: false, step: H.step() };
    const notes = [];
    for (let phase = 0; phase < 3; phase++) {
      let stunned = false;
      for (let k = 0; k < 300 && !stunned; k++) {
        H.god(); H.close();
        G.inv.flare = 9; T.equip('flare');
        const yaw = Math.atan2(e.x - G.playerPos.x, e.z - G.playerPos.z);
        if (Math.hypot(e.x - G.playerPos.x, e.z - G.playerPos.z) > 9) T.teleport(e.x - Math.sin(yaw) * 7, e.z - Math.cos(yaw) * 7, yaw);
        I.PL.yaw = yaw; I.PL.camYaw = yaw + Math.PI;
        if (k % 20 === 0) { T.I.mouseBtn.mouse0 = true; T.I.mouseJust.mouse0 = true; }
        T.step(1 / 30, 1); T.I.mouseBtn.mouse0 = false;
        stunned = e.stunned > 0;
      }
      notes.push('stun' + phase + '=' + stunned);
      if (!stunned) e.stunned = 6;
      const yaw = Math.atan2(e.x - G.playerPos.x, e.z - G.playerPos.z);
      T.teleport(e.x - Math.sin(yaw) * 3, e.z - Math.cos(yaw) * 3, yaw); T.step(1 / 30, 1);
      const lab = H.interact(/Antler Key into its heart/); notes.push(lab ? 'stab' : 'NOSTAB');
      if (!lab) { e.stunned = 6; I.stabBoss(); }
      T.step(1 / 30, 2);
    }
    const ok1 = G.menu === 'ending';
    const picked = H.click(ending === 'burn' ? /Burn the pact/ : ending === 'take' ? /Take the key/ : /Set it free/);
    let n = 0; while (G.menu && n++ < 10) H.click(/Next|Continue|The End|Keep playing/);
    return { ok: ok1 && picked && H.step() === 'end' && G.flags.ending === ending, step: H.step(), note: notes.join(',') + ' menu=' + G.menu };
  }, ENDING);
  await run('post: save/load roundtrip', () => {
    const T = window.__alrgar, G = T.G; H.close();
    const snap = JSON.stringify({ step: G.story.step, cash: G.cash, day: G.day, inv: G.inv, flags: G.flags });
    const s = T.save(); const l = T.load();
    const snap2 = JSON.stringify({ step: G.story.step, cash: G.cash, day: G.day, inv: G.inv, flags: G.flags });
    return { ok: !!l && snap === snap2, step: H.step(), note: snap === snap2 ? '' : 'diff' };
  });
  fs.writeFileSync(out, JSON.stringify({ log, issues, errors }, null, 1));
  console.log('ISSUES', issues.length, 'ERRORS', errors.length);
  await browser.close();
})();

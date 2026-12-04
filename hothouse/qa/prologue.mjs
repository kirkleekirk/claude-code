// The first minutes, played through the real interface: harvest the ripe plant with the snip
// chain, read Kiki's text and accept from the phone, shop at Sod Almighty's counter, then mix at
// Ofelia's bench through the shake and the reveal into the brand editor. Page screenshots land in
// qa/out/prologue/. Fails on console errors or warnings, a missing overlay or a story step that
// does not advance.
// Usage: node qa/prologue.mjs [quality]   (potato by default; e.g. `high` for a look review in
// qa/out/prologue-high/: the run only renders at its screenshots, so it costs little more)
import { mkdirSync, writeFileSync } from 'node:fs';
import { hh, launchBrowser, openGame, out, pageShot, startServer } from './lib.mjs';

const gfx = process.argv[2] ?? 'potato';
const dir = gfx === 'potato' ? 'prologue' : `prologue-${gfx}`;
mkdirSync(out(dir), { recursive: true });
const fails = [];
const report = {};
const server = await startServer();
const browser = await launchBrowser();

/** Step the game in 0.1 s frames, yielding to the page between frames so the UI re-renders. */
async function tick(page, seconds) {
  const n = Math.max(1, Math.round(seconds / 0.1));
  for (let i = 0; i < n; i++) await hh(page, 'advance', 0.1, false);
}
async function press(page, action, hold = 0.1) {
  await hh(page, 'input', action, 1);
  await tick(page, hold);
  await hh(page, 'input', action, null);
  await tick(page, 0.2);
}
async function shot(page, name) {
  // A zero-length advance renders nothing: step one short frame with rendering on.
  await hh(page, 'advance', 0.02, true);
  await pageShot(page, out(dir, `${name}.png`));
}
const hasScope = (page, name) => page.evaluate((n) => !!document.querySelector(`[data-scope="${n}"]`), name);
async function waitScope(page, name, seconds = 4) {
  for (let t = 0; t < seconds; t += 0.1) {
    if (await hasScope(page, name)) return true;
    await tick(page, 0.1);
  }
  fails.push(`"${name}" never opened`);
  return false;
}
async function waitGone(page, name, seconds = 4) {
  for (let t = 0; t < seconds; t += 0.1) {
    if (!(await hasScope(page, name))) return true;
    await tick(page, 0.1);
  }
  fails.push(`"${name}" never closed`);
  return false;
}
/** Back out of the phone the way a player does: Escape until it is gone. */
async function closePhone(page) {
  for (let i = 0; i < 4 && (await hasScope(page, 'phone')); i++) {
    await page.keyboard.press('Escape');
    // Let the back step (or the exit animation) finish before deciding to press again.
    for (let t = 0; t < 1 && (await hasScope(page, 'phone')); t += 0.1) await tick(page, 0.1);
  }
  if (await hasScope(page, 'phone')) fails.push('the phone would not close');
  if (await hasScope(page, 'pause')) fails.push('closing the phone opened the pause menu');
}
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('.hh-toast')].map((t) => t.textContent?.trim() ?? ''));
/** Stand `gap` metres from a point, on the side the player is already on, facing it. */
async function standBy(page, at, gap = 0.95) {
  const f = await hh(page, 'footState');
  const dx = f.x - at[0], dz = f.z - at[2];
  const d = Math.hypot(dx, dz) || 1;
  const x = at[0] + (dx / d) * gap, z = at[2] + (dz / d) * gap;
  await hh(page, 'footSpawn', x, z, Math.atan2(-(at[0] - x), -(at[2] - z)));
  await tick(page, 0.3);
}

try {
  const { page, logs } = await openGame(browser, server.url, `test=1&gfx=${gfx}`);
  await hh(page, 'setSetting', 'gfx.uiBlur', false);
  await tick(page, 1.5);

  // ── 0:45 the first harvest ──
  let peek = await hh(page, 'simPeek');
  report.start = { beat: peek.prologue.beat, objective: peek.objective?.text ?? null };
  if (peek.prologue.beat !== 'firstHarvest') fails.push(`prologue starts at ${peek.prologue.beat}`);
  report.hint = await page.evaluate(() => document.querySelector('.hh-hint-text')?.textContent?.trim() ?? null);
  if (!report.hint) fails.push('no harvest hint on screen');
  const prop = await hh(page, 'property');
  const ripe = prop?.plants.find((p) => p.growth >= 1);
  if (!ripe?.at) throw new Error('no ripe plant at Ofelia’s');
  await standBy(page, ripe.at);
  let foot = await hh(page, 'footState');
  report.harvestPrompt = foot.prompt;
  if (foot.prompt?.verb !== 'Harvest') fails.push(`prompt by the ripe plant is ${JSON.stringify(foot.prompt)}`);
  await shot(page, '01-greenhouse');
  await press(page, 'interact');
  if (await waitScope(page, 'snip')) {
    await tick(page, 0.4);
    await shot(page, '02-snip-chain');
    // Hold before the first snip: hold-to-harvest grades every point Good.
    await hh(page, 'input', 'mgPrimary', 1);
    await tick(page, 0.9);
    await hh(page, 'input', 'mgPrimary', null);
    await waitGone(page, 'snip');
  }
  await tick(page, 0.5);
  peek = await hh(page, 'simPeek');
  report.afterHarvest = { beat: peek.prologue.beat, bag: peek.bag, toasts: await toasts(page) };
  if (peek.prologue.beat !== 'kikiAccepted') fails.push(`after the harvest the story is at ${peek.prologue.beat}`);
  if (!Object.keys(peek.bag).length) fails.push('the harvest did not reach the Go-Bag');
  await shot(page, '03-harvested');

  // ── 1:30 Kiki's text ──
  await tick(page, 9);
  report.kikiToasts = await toasts(page);
  if (!report.kikiToasts.some((t) => t.includes('Kiki'))) fails.push('no notification for Kiki’s text');
  await shot(page, '04-kiki-text');
  const reply = page.locator('.hh-toast button', { hasText: 'Reply' }).first();
  if (await reply.count()) {
    await reply.click();
    await tick(page, 0.6);
    await shot(page, '05-messages');
    const chip = page.getByRole('button', { name: 'On my way' }).first();
    if (await chip.count()) {
      await chip.click();
      await tick(page, 0.5);
    } else fails.push('no "On my way" chip in Kiki’s thread');
    await closePhone(page);
  } else fails.push('Kiki’s notification has no Reply action');
  peek = await hh(page, 'simPeek');
  report.afterReply = { beat: peek.prologue.beat, objective: peek.objective?.text ?? null };
  if (peek.prologue.beat !== 'kikiDelivered') fails.push(`after replying the story is at ${peek.prologue.beat}`);
  await tick(page, 0.3);
  const gps = await hh(page, 'gps');
  report.gps = gps.route ? { label: gps.route.label, remaining: gps.route.remaining, revealing: gps.revealing } : null;
  if (!gps.route) fails.push('no GPS route to the boardwalk');
  await shot(page, '06-route-set');

  // ── 4:30 the garden store ──
  const spots = await hh(page, 'shopSpots');
  const c = spots.sodAlmighty.counter;
  await hh(page, 'footSpawn', c.x, c.z, c.yaw);
  await tick(page, 1.2);
  foot = await hh(page, 'footState');
  report.shopPrompt = foot.prompt;
  if (foot.prompt?.verb !== 'Shop') fails.push(`prompt at Sod Almighty’s counter is ${JSON.stringify(foot.prompt)}`);
  await shot(page, '07-sod-almighty');
  await press(page, 'interact');
  if (await waitScope(page, 'shop')) {
    await tick(page, 0.4);
    await shot(page, '08-shop');
    for (const item of ['seed:abuelasBlush', 'add:honey']) {
      const r = await hh(page, 'simCmd', 'buy', 'sodAlmighty', item, item.startsWith('add') ? 2 : 1);
      if (!r?.ok) fails.push(`buying ${item} failed: ${JSON.stringify(r)}`);
    }
    await page.keyboard.press('Escape');
    await waitGone(page, 'shop');
  }
  const beats = await hh(page, 'simGet', 'story', 'beats');
  report.storeBeats = { storeEntered: beats.storeEntered !== undefined, gardenStore: beats.gardenStore !== undefined };
  if (!report.storeBeats.gardenStore) fails.push('buying seeds and honey did not record the garden store beat');

  // ── 6:00 the first mix ──
  const bench = prop.bench;
  if (!bench) throw new Error('no workbench at Ofelia’s');
  await hh(page, 'footSpawn', bench[0] + 1.2, bench[2], Math.PI / 2);
  await tick(page, 0.5);
  await standBy(page, bench, 1.1);
  foot = await hh(page, 'footState');
  report.benchPrompt = foot.prompt;
  if (foot.prompt?.verb !== 'Mix') fails.push(`prompt at the bench is ${JSON.stringify(foot.prompt)}`);
  await press(page, 'interact');
  if (await waitScope(page, 'mixing')) {
    await tick(page, 0.3);
    await shot(page, '09-mixing');
    await page.getByRole('button', { name: /^Mix \d/ }).first().click();
    await waitGone(page, 'mixing');
    await tick(page, 0.6);
    await shot(page, '10-shake');
    if (await waitScope(page, 'mix-reveal', 4)) {
      await tick(page, 1.2);
      await shot(page, '11-reveal');
      report.revealToasts = await toasts(page);
      await page.keyboard.press('Escape');
      await waitGone(page, 'mix-reveal');
    }
  }
  peek = await hh(page, 'simPeek');
  report.afterMix = { beat: peek.prologue.beat, products: Object.keys(await hh(page, 'simGet', 'products')).length };

  // ── 3:00 the boardwalk handoff (played after the bench here; the story takes either order) ──
  const bw = await hh(page, 'placeSpot', 'boardwalk');
  // Stand where the waiting customer looks, two metres off.
  const fx = -Math.sin(bw.yaw), fz = -Math.cos(bw.yaw);
  await hh(page, 'footSpawn', bw.x + fx * 2.2, bw.z + fz * 2.2, bw.yaw + Math.PI);
  await tick(page, 2);
  // A patrol cruises past on the Strand (no heat): wait for it to come by.
  report.patrolSpawn = await hh(page, 'patrols');
  if (!report.patrolSpawn.length) fails.push('no patrol car cruised past the boardwalk');
  let closest = Infinity;
  const passTrack = [];
  for (let t = 0; t < 40 && report.patrolSpawn.length; t += 0.5) {
    await tick(page, 0.5);
    const pats = await hh(page, 'patrols');
    if (!pats.length) break;
    const f = await hh(page, 'footState');
    const d = Math.hypot(pats[0].at[0] - f.x, pats[0].at[2] - f.z);
    passTrack.push({ t, d: Math.round(d), speed: pats[0].speed, progress: pats[0].progress, interest: pats[0].interest });
    if (d < closest) {
      closest = d;
      if (d < 45 && !report.patrolShot) {
        report.patrolShot = true;
        await shot(page, '12a-patrol-pass');
      }
    }
    if (closest < 60 && d > closest + 40) break;
  }
  report.patrolPass = { closest: Math.round(closest), track: passTrack.filter((_, i) => i % 4 === 0) };
  if (report.patrolSpawn.length && closest > 60) fails.push(`the patrol never came near the boardwalk (closest ${Math.round(closest)} m)`);
  if (passTrack.length && Math.max(...passTrack.map((p) => p.speed)) < 5) fails.push('the patrol car never got moving');
  if (await hh(page, 'simGet', 'story', 'beats', 'policeNearMiss')) fails.push('the boardwalk pass raised heat');
  report.meetups = await hh(page, 'meetups');
  if (!report.meetups.some((m) => m.customer === 'kiki')) fails.push('Kiki is not waiting at the boardwalk');
  foot = await hh(page, 'footState');
  report.handoffPrompt = foot.prompt;
  if (foot.prompt?.verb !== 'Hand off') fails.push(`prompt beside Kiki is ${JSON.stringify(foot.prompt)}`);
  await shot(page, '12-boardwalk');
  await press(page, 'interact');
  if (await waitScope(page, 'haggle')) {
    await tick(page, 0.5);
    await shot(page, '13-haggle');
    await page.getByRole('button', { name: /^Auto-price/ }).first().click();
    await waitGone(page, 'haggle');
    await tick(page, 1.2);
    await shot(page, '14-handoff');
    report.dealToasts = await toasts(page);
  }
  const beats2 = await hh(page, 'simGet', 'story', 'beats');
  peek = await hh(page, 'simPeek');
  report.afterDeal = { kikiDelivered: beats2.kikiDelivered !== undefined, boardwalkArrived: beats2.boardwalkArrived !== undefined, beat: peek.prologue.beat, cash: peek.cash };
  if (!report.afterDeal.kikiDelivered) fails.push('the boardwalk sale did not complete Kiki’s story beat');
  await tick(page, 4);
  report.meetupsAfter = await hh(page, 'meetups');

  // ── 6:00 back home: plant the new seeds and tend the seedling ──
  const home = await hh(page, 'property');
  const empty = home.pots.find((p) => !p.plant);
  if (!empty) fails.push('no empty pot at Ofelia’s');
  else {
    await hh(page, 'footSpawn', home.bench[0] + 1.2, home.bench[2], Math.PI / 2);
    await tick(page, 0.5);
    await standBy(page, empty.at, 0.85);
    foot = await hh(page, 'footState');
    report.plantPrompt = foot.prompt;
    if (foot.prompt?.verb !== 'Plant') fails.push(`prompt at the empty pot is ${JSON.stringify(foot.prompt)}`);
    await press(page, 'interact');
    await tick(page, 0.8);
    await shot(page, '15-planted');
    foot = await hh(page, 'footState');
    report.tendPrompt = foot.prompt;
    if (foot.prompt?.verb !== 'Tend') fails.push(`the new seedling does not ask to be tended (${JSON.stringify(foot.prompt)})`);
    await hh(page, 'input', 'interact', 1);
    await tick(page, 1);
    await hh(page, 'input', 'interact', null);
    await tick(page, 0.4);
  }
  peek = await hh(page, 'simPeek');
  report.afterTend = { beat: peek.prologue.beat, objective: peek.objective?.text ?? null };
  if (peek.prologue.beat !== 'brandNamed') fails.push(`after planting and tending the story is at ${peek.prologue.beat}`);

  // ── 7:00 name the brand: the mix came earlier, so from the phone's next-best card ──
  await tick(page, 2.5);
  report.brandHint = await page.evaluate(() => document.querySelector('.hh-hint-text')?.textContent?.trim() ?? null);
  if (!report.brandHint?.includes('brand')) fails.push(`no brand hint (hint: ${report.brandHint})`);
  await press(page, 'phone');
  if (await waitScope(page, 'phone')) {
    await tick(page, 0.6);
    await shot(page, '16-phone-next-best');
    const nameIt = page.getByRole('button', { name: 'Name it' }).first();
    if (await nameIt.count()) {
      await nameIt.click();
      if (await waitScope(page, 'brand')) {
        await tick(page, 0.4);
        await page.locator('[data-scope="brand"] input').first().fill('Abuela Botanica');
        await tick(page, 0.3);
        await shot(page, '17-brand');
        await page.getByRole('button', { name: 'Launch the brand' }).first().click();
        await waitGone(page, 'brand');
      }
    } else fails.push('no "Name it" on the phone’s next-best card');
    await closePhone(page);
  }
  const brand = await hh(page, 'simGet', 'brand');
  report.brand = brand?.name ?? null;
  if (!brand) fails.push('the brand was not named');

  // ── 8:00 dusk falls with a passing shower; Marisol texts ──
  const yard = await hh(page, 'placeSpot', 'ofelias');
  await hh(page, 'footSpawn', yard.x, yard.z, yard.yaw);
  await tick(page, 3);
  report.dusk = { director: await hh(page, 'director'), hours: (await hh(page, 'getState')).hours ?? null };
  if (report.dusk.director?.shower == null) fails.push('no shower as dusk fell');
  let marisolReply = null;
  for (let t = 0; t < 25 && !marisolReply; t += 0.5) {
    await tick(page, 0.5);
    const b = page.locator('.hh-toast', { hasText: 'Marisol' }).locator('button', { hasText: 'Reply' }).first();
    if (await b.count()) marisolReply = b;
  }
  if (!marisolReply) fails.push('no notification for Marisol’s text');
  else {
    await shot(page, '18-dusk-marisol');
    await marisolReply.click();
    await tick(page, 0.6);
    const chip = page.getByRole('button', { name: 'On my way' }).first();
    if (await chip.count()) await chip.click();
    else fails.push('no "On my way" chip in Marisol’s thread');
    await tick(page, 0.4);
    await closePhone(page);
  }
  peek = await hh(page, 'simPeek');
  if (peek.prologue.beat !== 'secondDelivered') fails.push(`after Marisol’s reply the story is at ${peek.prologue.beat}`);

  // ── the drive to Palmetto Plaza: a patrol comes the other way ──
  await tick(page, 0.5);
  const route = (await hh(page, 'gps')).route;
  if (!route) fails.push('no GPS route to Palmetto Plaza');
  else {
    await hh(page, 'spawnVehicle', 'gator', route.start.x, route.start.z, route.start.yaw);
    await tick(page, 1);
    if (!(await hh(page, 'autopilot', 13))) fails.push('the autopilot would not take the wheel');
    let missClosest = Infinity, peakInterest = 0, shotMiss = false;
    const missTrack = [];
    for (let t = 0; t < 120; t += 0.5) {
      await tick(page, 0.5);
      const pats = await hh(page, 'patrols');
      const v = await hh(page, 'vehicleState');
      for (const q of pats) {
        const d = Math.hypot(q.at[0] - v.x, q.at[2] - v.z);
        missClosest = Math.min(missClosest, d);
        peakInterest = Math.max(peakInterest, q.interest);
        if (q.interest > 0.3 && !shotMiss) {
          shotMiss = true;
          await shot(page, '19-near-miss');
        }
      }
      if (pats.length && t % 2 === 0) missTrack.push({ t, n: pats.length, d: Math.round(Math.min(...pats.map((q) => Math.hypot(q.at[0] - v.x, q.at[2] - v.z)))), interest: pats[0].interest, speed: Math.round(v.speed) });
      const ap = await hh(page, 'autopilotState');
      if (!ap || ap.done) break;
    }
    await hh(page, 'autopilot', 0);
    const nm = await hh(page, 'simGet', 'story', 'beats', 'policeNearMiss');
    report.nearMiss = { closest: Math.round(missClosest), peakInterest, beat: nm !== null, track: missTrack.slice(0, 30) };
    if (!Number.isFinite(missClosest)) fails.push('no patrol came the other way on the drive to Marisol');
    else if (peakInterest < 0.3) fails.push(`the oncoming patrol never got curious (closest ${Math.round(missClosest)} m)`);
  }
  // Let any curious patrol cool off and record the near miss.
  for (let t = 0; t < 20 && (await hh(page, 'simGet', 'story', 'beats', 'policeNearMiss')) === null; t += 0.5) await tick(page, 0.5);
  if ((await hh(page, 'simGet', 'story', 'beats', 'policeNearMiss')) === null) fails.push('the near miss was never recorded');

  // ── the window deal: pull up beside Marisol and honk ──
  const plaza = await hh(page, 'placeSpot', 'palmettoPlaza');
  await hh(page, 'spawnVehicle', 'gator', plaza.x - 2, plaza.z + 4.1, -Math.PI / 2);
  await tick(page, 2.5);
  report.marisol = await hh(page, 'meetups');
  foot = await hh(page, 'footState');
  report.honkPrompt = foot.prompt;
  if (foot.prompt?.verb !== 'Honk') fails.push(`prompt beside Marisol is ${JSON.stringify(foot.prompt)}`);
  await shot(page, '20-plaza');
  await press(page, 'horn');
  if (await waitScope(page, 'haggle', 8)) {
    await tick(page, 0.4);
    await shot(page, '21-window-haggle');
    await page.getByRole('button', { name: /^Auto-price/ }).first().click();
    await waitGone(page, 'haggle');
    await tick(page, 1.5);
    await shot(page, '22-window-handoff');
  }
  const beats3 = await hh(page, 'simGet', 'story', 'beats');
  peek = await hh(page, 'simPeek');
  report.afterMarisol = { secondDelivered: beats3.secondDelivered !== undefined, rank: peek.rank, beat: peek.prologue.beat, cash: peek.cash };
  if (!report.afterMarisol.secondDelivered) fails.push('the window deal did not complete Marisol’s beat');
  if (peek.rank < 2) fails.push(`no Rank 2 after Marisol (rank ${peek.rank})`);

  // ── 10:00 Rank 2, the drip upgrade, then Vale ──
  if (await waitScope(page, 'rank-up', 4)) {
    await tick(page, 0.6);
    await shot(page, '23-rank-up');
    await page.keyboard.press('Escape');
    await waitGone(page, 'rank-up');
  }
  await tick(page, 2);
  await press(page, 'phone');
  if (await waitScope(page, 'phone')) {
    await tick(page, 0.8);
    report.dripLink = await page.evaluate(() => document.querySelector('[data-scope="phone"]')?.textContent?.includes('Drip Irrigation') ?? false);
    if (!report.dripLink) fails.push('the phone did not open on the drip upgrade');
    await shot(page, '24-drip');
    const buy = page.locator('[data-scope="phone"] button', { hasText: 'Buy' }).first();
    if (await buy.count()) await buy.click();
    await tick(page, 0.5);
    await closePhone(page);
  }
  if ((await hh(page, 'simGet', 'story', 'beats', 'dripBought')) === null) fails.push('drip irrigation was not bought');
  let vale = false;
  for (let t = 0; t < 15 && !vale; t += 0.5) {
    await tick(page, 0.5);
    vale = (await toasts(page)).some((x) => x.includes('Vale') || x.includes('grandmother'));
  }
  if (!vale) fails.push('no text from Vale');
  await shot(page, '25-vale');
  peek = await hh(page, 'simPeek');
  report.end = { done: peek.prologue.done, objective: peek.objective?.text ?? null, cash: peek.cash, rank: peek.rank };
  if (!peek.prologue.done) fails.push('the prologue did not finish');
  report.final = await hh(page, 'getState');
  const problems = [...logs, ...report.final.problems];
  if (problems.length) fails.push(...problems);
} catch (err) {
  fails.push(`crashed: ${err.message}`);
} finally {
  await browser.close();
  await server.close();
}
report.fails = fails;
writeFileSync(out(dir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(fails.length ? 1 : 0);

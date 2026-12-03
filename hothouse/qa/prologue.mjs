// The first minutes, played through the real interface: harvest the ripe plant with the snip
// chain, read Kiki's text and accept from the phone, shop at Sod Almighty's counter, then mix at
// Ofelia's bench through the shake and the reveal into the brand editor. Page screenshots land in
// qa/out/prologue/. Fails on console errors or warnings, a missing overlay or a story step that
// does not advance.
// Usage: node qa/prologue.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { hh, launchBrowser, openGame, out, pageShot, startServer } from './lib.mjs';

mkdirSync(out('prologue'), { recursive: true });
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
  await pageShot(page, out('prologue', `${name}.png`));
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
  const { page, logs } = await openGame(browser, server.url, 'test=1&gfx=potato');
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
writeFileSync(out('prologue', 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(fails.length ? 1 : 0);

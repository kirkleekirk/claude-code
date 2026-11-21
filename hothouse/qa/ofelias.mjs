// Ofelia's Plants & Bait look review: the trail approach at golden hour, the porch, the shop,
// the greenhouse and the back room, plus an aerial. Canvas shots in qa/out/ofelias/.
// Usage: node qa/ofelias.mjs [hour]
import { canvasShot, hh, launchBrowser, openGame, out, startServer } from './lib.mjs';

const hour = Number(process.argv[2] ?? 18.4);
const F = 0.962;
const SHOTS = {
  trail: { pos: [824, 2.2, 474], look: [858, 2.6, 446], fov: 50 },
  porch: { pos: [851, 2.4, 459.5], look: [858, 2.0, 451], fov: 55 },
  shop: { pos: [864.6, F + 1.65, 451], look: [852, F + 1.0, 445.5], fov: 62 },
  greenhouse: { pos: [857, F + 1.7, 443.6], look: [856.2, F + 0.8, 438], fov: 66 },
  backroom: { pos: [858.8, F + 1.75, 437.2], look: [855.5, F + 0.9, 434.6], fov: 70 },
  aerial: { pos: [905, 30, 488], look: [858, 2, 444], fov: 42 },
};
const server = await startServer();
const browser = await launchBrowser();
let failed = false;
try {
  const { page, logs } = await openGame(browser, server.url, `test=1&time=${hour}`);
  await hh(page, 'footSpawn', 857, 441, Math.PI / 2);
  await hh(page, 'advance', 1, false);
  for (const [name, s] of Object.entries(SHOTS)) {
    await hh(page, 'setCamera', s.pos, s.look, s.fov);
    await hh(page, 'advance', 0.05, true);
    await canvasShot(page, out('ofelias', `${name}-${hour}.png`));
  }
  const st = await hh(page, 'getState');
  const problems = [...logs, ...st.problems];
  if (problems.length) {
    failed = true;
    console.log(problems.join('\n'));
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(failed ? 'FAIL' : 'ok');
process.exit(failed ? 1 : 0);

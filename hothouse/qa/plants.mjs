// Plant look-dev: every strain (rows) at every growth stage (columns), in daylight and at golden
// hour, plus close-ups. Usage: node qa/plants.mjs [hour]
import { canvasShot, hh, launchBrowser, openGame, out, startServer } from './lib.mjs';

const hour = Number(process.argv[2] ?? 16.5);
const server = await startServer();
const browser = await launchBrowser();
let failed = false;
try {
  const { page, logs } = await openGame(browser, server.url, `test=1&sandbox=plants&time=${hour}`);
  await hh(page, 'advance', 0.5, false);
  for (const name of ['all', 'stages', 'ripe', 'closeup']) {
    const s = await hh(page, 'plantsShot', name);
    await hh(page, 'setCamera', s.pos, s.look, s.fov);
    await hh(page, 'advance', 0.05, true);
    await canvasShot(page, out('plants', `${name}-${hour}.png`));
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

// GPS ground line: set a waypoint from Ofelia's, watch the line draw itself on, then frame it
// from the Gator's chase camera and from above. Canvas shots in qa/out/gps/.
// Usage: node qa/gps.mjs [hour]
import { canvasShot, hh, launchBrowser, openGame, out, startServer } from './lib.mjs';

const hour = Number(process.argv[2] ?? 17.5);
const server = await startServer();
const browser = await launchBrowser();
let failed = false;
const fail = (msg) => {
  failed = true;
  console.log(`FAIL ${msg}`);
};
try {
  const { page, logs } = await openGame(browser, server.url, `test=1&time=${hour}`);
  // Route on foot from the greenhouse, then take a car from the route's first point.
  await hh(page, 'setWaypoint', 'boardwalk');
  await hh(page, 'advance', 0.5, false);
  let g = await hh(page, 'gps');
  if (!g.route) fail('no route to the boardwalk');
  else {
    console.log(`route: ${g.route.label}, ${g.route.remaining} m, ${g.route.points} points; revealing ${g.revealing}`);
    await hh(page, 'spawnVehicle', 'palmera', g.route.start.x, g.route.start.z, g.route.start.yaw);
  }
  await hh(page, 'advance', 0.4, false);
  await canvasShot(page, out('gps', `reveal-${hour}.png`));
  await hh(page, 'advance', 3, false);
  g = await hh(page, 'gps');
  if (!g.visible) fail('line not visible after the reveal');
  if (g.revealing) fail('reveal did not finish in 3 s');
  await hh(page, 'advance', 0.05, true);
  await canvasShot(page, out('gps', `chase-${hour}.png`));
  const v = await hh(page, 'vehicleState');
  await hh(page, 'setCamera', [v.x + 30, v.y + 45, v.z + 30], [v.x - 40, v.y, v.z - 30], 50);
  await hh(page, 'advance', 0.05, true);
  await canvasShot(page, out('gps', `aerial-${hour}.png`));
  await hh(page, 'setWaypoint', null);
  await hh(page, 'advance', 1, false);
  g = await hh(page, 'gps');
  if (g.visible) fail('line still visible after clearing the waypoint');
  const st = await hh(page, 'getState');
  const problems = [...logs, ...st.problems];
  if (problems.length) fail(problems.join('\n'));
} finally {
  await browser.close();
  await server.close();
}
console.log(failed ? 'FAIL' : 'ok');
process.exit(failed ? 1 : 0);

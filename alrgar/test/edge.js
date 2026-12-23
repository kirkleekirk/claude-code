// Where the fog turns people back (08c_edge.js): a map of it ('#' turned back, '+' fog closing in), the places that must stay clear, and a simulated walk into the woods.
(() => { const E = EDGE, out = [];
  // map
  let m = ''; for (let z = -1200; z <= 1200; z += 60) { let l = ''; for (let x = -900; x <= 900; x += 30) { const d = edgeDist(x, z) - E.begin; l += d > E.deep ? '#' : d > 0 ? '+' : x > shoreX(z) && x < mainlandX(z) ? '~' : (nearestRoad(x, z)?.d < 14 ? 'r' : '.'); } m += l + '\n'; } out.push(m);
  // the places people go must all be free of it
  for (const [n, p] of [['cabin', CABIN.F.P(0, 0, 0)], ['diner', { x: -26, z: -322 }], ['ferry', { x: 225, z: -534 }], ['pier', { x: 274, z: 118 }], ['mill', { x: MILL.inside ? (MILL.inside.x0 + MILL.inside.x1) / 2 : 0, z: MILL.inside ? (MILL.inside.z0 + MILL.inside.z1) / 2 : 0 }], ['motel', MOTEL.F.P(0, 0, 0)], ['checkpoint', { x: 600, z: -502 }], ['mainEnd', { x: 735, z: -486 }], ['south end', { x: -62, z: 838 }]]) out.push(n + ' ' + (edgeDist(p.x, p.z) - E.begin).toFixed(0));
  const w = SHOTS.filter(s => s.mode === 'walk').map(s => { const p = s.fn ? s.fn().pos : s.pos; return [s.id, edgeDist(p.x, p.z) - E.begin]; }).filter(a => a[1] > -8); out.push('shots near the edge: ' + JSON.stringify(w));
  // a walk west from Loop Road
  TITLE.on = false; CAM.mode = 'walk'; camera.position.set(-385, 0, -60); camera.position.y = groundHeight(-385, -60) + CAM.eye; CAM.yaw = Math.PI / 2; CAM.pitch = 0; CAM.vel.set(0, 0, 0); CAM.keys.KeyW = true; E.k = 0; E.back = null; E.turned = 0; const sv = [];
  for (let i = 0; i < 1500; i++) { updateCamera(0.08); updateEdge(0.08); if (i % 60 === 0 || (E.turn > 0 && i % 6 === 0)) { const p = camera.position; sv.push((i * 0.08).toFixed(0) + 's ' + p.x.toFixed(0) + ',' + p.z.toFixed(0) + ' d' + E.depth.toFixed(0) + ' k' + E.k.toFixed(2) + ' b' + (E.blind || 0).toFixed(1) + ' yaw' + CAM.yaw.toFixed(1)); } if (E.turned && E.k < 0.05) break; }
  CAM.keys.KeyW = false; out.push(sv.join('\n')); return out.join('\n'); })()

// With run_js.py: reads every page of the Ledger as it would be drawn and lists words that lie on each other, run off the sheet or go below it. Must print nothing but the last line.
(() => {
  const out = [], keep = JSON.stringify([GAME.seen, GAME.n, GAME.zones, GAME.took]), hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 5; let pages = 0;
  const box = (o) => { const size = parseFloat(o.f.match(/(\d+)px/)[1]), w = wordW(o.s, o.f); return [o.x, o.y - size * 0.4 + Math.sin(o.a) * w / 2, o.x + w, o.y - size * 0.02 + Math.sin(o.a) * w / 2, o.s]; };
  for (const n of [0, 2, 99]) {
    GAME.seen = {}; GAME.n = 0; let i = 0; for (const id of Object.keys(PAGES)) if (id !== 'start' && i < n) { GAME.seen[id] = [i % 9, 23.9, ++GAME.n]; i++; } if (n > 9) { GAME.took = { key: 1, tape: 1 }; for (const k of Object.keys(PLACES)) GAME.zones[k] = 1; }
    for (const p of ledgerPages()) { if (p.kind === 'bare') continue; pages++; p.right = true; const W = pageOps(p).filter((o) => o.k === 'w').map(box), name = p.id || p.kind; for (const a of W) if (a[2] > PW - 24 || a[0] < 34 || a[3] > PH - 14) out.push(`${name} (${n}): "${a[4]}" runs off the sheet at ${a.slice(0, 4).map(Math.round)}`); for (let i = 0; i < W.length; i++) for (let j = 0; j < i; j++) if (hit(W[i], W[j])) out.push(`${name} (${n}): "${W[j][4]}" and "${W[i][4]}" at ${Math.round(W[i][0])},${Math.round(W[i][1])}`); }
  }
  const N = mapNames(), B = Object.values(N).filter((o) => o.id); for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = mapBox(B[i].tx, B[i].ty, B[i].w), b = mapBox(B[j].tx, B[j].ty, B[j].w); if (lapOf(a, b) > 20) out.push(`map: ${B[i].id} and ${B[j].id}`); } for (const o of B) if (o.tx < 14 || o.tx + o.w > 608) out.push(`map: ${o.id} off the sheet ${Math.round(o.tx)}..${Math.round(o.tx + o.w)}`); for (const id of Object.keys(PLACES)) if (!N[id]) out.push('map: no place for ' + id);
  [GAME.seen, GAME.n, GAME.zones, GAME.took] = JSON.parse(keep); return out.join('\n') + `\n${pages} pages read, ${out.length} faults`;
})()

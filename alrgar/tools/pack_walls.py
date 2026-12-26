#!/usr/bin/env python3
"""pack_walls.py walls.json : turns what tools/measure_walls.js found into src/04c_wall_heights.js"""
import sys, os, json, struct, base64
o = json.loads(open(sys.argv[1]).read().splitlines()[0])['out']; b = b''; n = dict(tree=0, car=0, seen=0, other=0)
for cx, cz, lo, hi, g, hx, hz, car, on in o:
    square = abs(hx - hz) < .02 and .3 < hx < .8; carlike = abs(min(hx, hz) - 1.03) < .02 and abs(max(hx, hz) - 2.63) < .02
    if car or (lo is None and carlike): top = g + 1.65; n['car'] += 1
    elif square and (lo is None or hi - g < .6 or lo - g > .6) and g > -2: top = g + 20; n['tree'] += 1      # the measuring leaves living trees out
    elif lo is None: top = g + 3; n['other'] += 1
    else: top = hi; n['seen'] += 1
    b += struct.pack('<hhh', round(cx * 10), round(cz * 10), round(top * 10))
s = base64.b64encode(b).decode(); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', '04c_wall_heights.js')
open(out, 'w', encoding='utf8').write(f"""// =====================================================================================
// HOW HIGH THINGS ARE — the top of everything you can bump into, measured by tools/measure_walls.js, so the camera
// behind the player looks over a fence but not through a house. Found again by place (0.1 m): x, z, top, in tenths of a metre.
// After moving or adding something big: python3 test/run_js.py tools/measure_walls.js low > walls.json ; python3 tools/pack_walls.py walls.json
// =====================================================================================
const WALL_TOPS = '{s}';
function readWallTops() {{   // anything not in the list counts as 3 m high
  const s = atob(WALL_TOPS), at = (i) => {{ const v = s.charCodeAt(i) | (s.charCodeAt(i + 1) << 8); return v > 32767 ? v - 65536 : v; }}, M = new Map(); let miss = 0;
  for (let i = 0; i + 5 < s.length; i += 6) {{ const k = at(i) * 65536 + at(i + 2), L = M.get(k); if (L) L.push(at(i + 4) / 10); else M.set(k, [at(i + 4) / 10]); }}
  for (const c of COLLIDERS) {{ const x = Math.round((c.cx ?? (c.x0 + c.x1) / 2) * 10), z = Math.round((c.cz ?? (c.z0 + c.z1) / 2) * 10); let h; for (let i = -1; i < 2 && h === undefined; i++) for (let j = -1; j < 2 && h === undefined; j++) {{ const L = M.get((x + i) * 65536 + z + j); if (L && L.length) h = L.length > 1 ? L.shift() : L[0]; }}
    if (h === undefined) {{ miss++; h = terrainHeight(x / 10, z / 10) + 3; }} c.top = c.high ?? h; c.thin = Math.max(c.hx ?? (c.x1 - c.x0) / 2, c.hz ?? (c.z1 - c.z0) / 2) < 0.5; }}
  for (const p of PARKED) {{ const K = CARK[p.type]; if (K?.roof) for (const c of COLLIDERS) if (Math.abs((c.cx ?? (c.x0 + c.x1) / 2) - p.x) < 0.3 && Math.abs((c.cz ?? (c.z0 + c.z1) / 2) - p.z) < 0.3) {{ c.top = p.y + Math.max(...K.roof.map((q) => q[1])) + 0.04; break; }} }}
  return miss;
}}
""")
print(n, len(s), 'characters')

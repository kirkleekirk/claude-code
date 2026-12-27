# trace.py points.txt [n] : tells which line of code made the part at each point ("x y z [bucket]" per line; n: the n smallest parts there). Works on a copy of the build in which every part remembers who added it.
import os, sys, asyncio, json, re, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
def line_map():
    M = [];
    for f in open(f'{ROOT}/src/ORDER').read().split('\n'):
        if not f or f.startswith('#'): continue
        if f == '@assets': n = sum(1 for d in ('tex', 'rooms', 'people', 'snd') for a in glob.glob(f'{ROOT}/assets/{d}/*')); M += [('assets', i + 1) for i in range(n)]
        else: n = open(f'{ROOT}/src/{f}').read().count('\n'); M += [(f, i + 1) for i in range(n)]
    return M
async def main():
    M = line_map(); s = open(f'{ROOT}/dist/alrgar.html').read(); H = 'this.geos.push(g); return g;'; assert s.count(H) == 2
    s = s.replace(H, 'this.geos.push(g); __tr(g, this.name); return g;').replace('class Bucket {', 'const __TR = []; Error.stackTraceLimit = 14; window.__TR = __TR; function __tr(g, n) { g.computeBoundingBox(); const b = g.boundingBox; __TR.push([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, n, new Error().stack]); } class Bucket {', 1)
    tmp = os.path.join(os.environ.get('TMPDIR', '/tmp'), f'alrgar_trace_{os.getpid()}.html'); open(tmp, 'w').write(s)
    P = [l.split() for l in open(sys.argv[1]) if l.strip()]; P = [[float(p[0]), float(p[1]), float(p[2]), p[3] if len(p) > 3 else ''] for p in P]
    try:
        async with async_playwright() as pw:
            b, page, logs = await open_page(pw, 320, 180); await page.goto(Path(tmp).as_uri() + '?test=1&preset=low'); await page.wait_for_function('window.__ready === true', timeout=600000)
            R = await page.evaluate('''([P, N]) => P.map(([x, y, z, n]) => { const L = []; for (const t of window.__TR) { const e = 0.03; if (x < t[0] - e || x > t[3] + e || y < t[1] - e || y > t[4] + e || z < t[2] - e || z > t[5] + e || (n && t[6] !== n)) continue; const v = (t[3] - t[0] + .01) * (t[4] - t[1] + .01) * (t[5] - t[2] + .01); L.push([v, t]); } return L.sort((a, b) => a[0] - b[0]).slice(0, N).map((q) => q[1]); })''', [P, int(sys.argv[2]) if len(sys.argv) > 2 else 1]); await b.close()
    finally: os.remove(tmp)
    for p, t in [(p, t) for p, L in zip(P, R) for t in (L or [None])]:
        if not t: print(*p, '-> nothing'); continue
        st = [];
        for fn, ln, col in re.findall(r'at (?:(?:new )?([\w.<> ]+) \()?[^\n]*?:(\d+):(\d+)\)?', t[7]):
            f, l = M[int(ln) - 1] if int(ln) <= len(M) else ('?', 0)
            if fn.startswith(('__tr', 'Bucket.', 'Frame.add', 'Frame.box')): continue
            st.append(f'{fn or "·"} {f}:{l}:{col}')
        print(f'({p[0]:.2f} {p[1]:.2f} {p[2]:.2f}) {t[6]} size {t[3]-t[0]:.2f} {t[4]-t[1]:.2f} {t[5]-t[2]:.2f} <- ' + ' < '.join(st[:4]))
asyncio.run(main())

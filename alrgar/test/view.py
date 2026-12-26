# Looks at anything, from anywhere, in several browsers at once.
# view.py outdir w h preset browsers view...        (2 browsers with 2 views each at 720x405 on high take about a minute; 4 browsers are slower than 2)
# A view is one of
#   shot:<id>[@hour[@rain[@fog]]]=name            a shot from SHOTS
#   pose:x:y:z:yaw:pitch[:hour[:rain[:fog]]]=name
#   name|FRAME|px,py,pz|ax,ay,az|hour|rain|fog    from and to, in a building's own frame; numbers may be code: groundHeight(CEMETERY.gate.x,CEMETERY.gate.z)+1.7
#   ev:<js giving {pos,at,hour,rain,fog}>=name
#   run:<js>                                      runs first, in every browser: run:setFlash(true)
import os, sys, asyncio, time, json, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
Q = os.environ.get('ALRGAR_Q', '')   # more address flags, such as '&drop=1' (the page lets go of its pictures, as in play)
async def main():
    out, w, h, preset, views = ARGS
    os.makedirs(out, exist_ok=True)
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, w, h)
        t0 = time.time()
        await page.goto(f'{GAME}?test=1&preset={preset}{Q}')
        await page.wait_for_function("window.__ready === true || document.getElementById('loadStatus')?.textContent.startsWith('Something broke')", timeout=300000)
        if not await page.evaluate('window.__ready === true'): print('BOOT error:', await page.evaluate("document.getElementById('loadStatus').textContent"), '\n'.join(l for l in logs if 'rror' in l)[:1500], flush=True); await b.close(); return
        print('ready', round(time.time()-t0,1), flush=True)
        for v in views:
            name = None
            if v.startswith('run:'):
                r = await page.evaluate('(s) => { const o = window.ALRGAR.ev(s); return JSON.stringify(o === undefined ? null : o); }', v[4:]); print('run ->', str(r)[:900], flush=True); continue
            import re as _re
            _m = _re.search(r'=([A-Za-z0-9_.\-]+)$', v)
            if _m and not v.startswith('run:') and not _re.search(r'=>[A-Za-z0-9_.\-]*$', v):
                name = _m.group(1); v = v[:_m.start()]
            t1 = time.time()
            if v.startswith('shot:'):
                parts = v[5:].split('@'); sid = parts[0]
                await page.evaluate(f'window.ALRGAR.shot("{sid}")')
                st = {}
                if len(parts) > 1 and parts[1]: st['hour'] = float(parts[1])
                if len(parts) > 2 and parts[2]: st['rain'] = float(parts[2])
                if len(parts) > 3 and parts[3]: st['fogExtra'] = float(parts[3])
                if st: await page.evaluate(f'window.ALRGAR.set({json.dumps(st)})')
                name = name or sid + ('_h' + parts[1] if len(parts) > 1 else '')
            elif v.startswith('pose:'):
                vals = v[5:].split(':'); f = [float(x) for x in vals]
                await page.evaluate(f'window.ALRGAR.pose({f[0]},{f[1]},{f[2]},{f[3]},{f[4]})')
                st = {}
                if len(f) > 5: st['hour'] = f[5]
                if len(f) > 6: st['rain'] = f[6]
                if len(f) > 7: st['fogExtra'] = f[7]
                if st: await page.evaluate(f'window.ALRGAR.set({json.dumps(st)})')
                name = name or 'pose_' + '_'.join(vals[:3])
            elif v.startswith('ev:'):
                expr = v[3:]
                o = await page.evaluate('(s) => { const o = window.ALRGAR.ev(s); return JSON.stringify(o); }', expr)
                o = json.loads(o)
                px, py, pz = o['pos']; ax, ay, az = o['at']
                import math
                dx, dy, dz = ax-px, ay-py, az-pz
                yaw = math.atan2(-dx, -dz); pitch = math.atan2(dy, math.hypot(dx, dz))
                await page.evaluate(f'window.ALRGAR.pose({px},{py},{pz},{yaw},{pitch})')
                st = {k: o[k] for k in ('hour','rain','fogExtra') if k in o}
                if 'fog' in o: st['fogExtra'] = o['fog']
                if st: await page.evaluate(f'window.ALRGAR.set({json.dumps(st)})')
                name = name or 'ev'
            await page.evaluate('window.ALRGAR.frame(0.5, 3)')
            await page.screenshot(path=f'{out}/{name}.png', timeout=150000)
            print(name, round(time.time()-t1,1), 's', flush=True)
        errs = [l for l in logs if 'error' in l.lower() or 'warn' in l.lower()]
        print('\n'.join(errs[:30]))
        await b.close()

def plain(a):
    if a.startswith(('run:', 'shot:', 'pose:', 'ev:')): return a
    n, f, p, t, h, r, g = a.split('|')
    return f"ev:(() => {{ const F = {f}, a = F.P({p}), b = F.P({t}); return {{ pos:[a.x,a.y,a.z], at:[b.x,b.y,b.z], hour:{h}, rain:{r}, fog:{g} }}; }})()={n}"
if __name__ == '__main__':
    if sys.argv[1] == '--one': ARGS = (sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6:]); asyncio.run(main()); sys.exit()
    out, w, h, preset, n = sys.argv[1:6]; V = [plain(a) for a in sys.argv[6:]]; runs = [v for v in V if v.startswith('run:')]; V = [v for v in V if not v.startswith('run:')]; t0 = time.time(); P = []
    for i in range(int(n)):
        if V[i::int(n)]: f = tempfile.TemporaryFile('w+'); P.append((subprocess.Popen([sys.executable, __file__, '--one', out, w, h, preset, *runs, *V[i::int(n)]], stdout=f, stderr=subprocess.STDOUT), f))
    seen = set()
    for p, f in P:
        p.wait(); f.seek(0)
        for l in f.read().splitlines():
            if any(k in l for k in ('rror', 'arn', 'Traceback', 'full', 'run ->')) and not any(k in l for k in ('GPU stall', 'KHR_parallel', 'swiftshader')) and l not in seen: seen.add(l); print(l[:400])
    print('done in %.0f s' % (time.time() - t0))

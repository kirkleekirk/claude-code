import os
import asyncio, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
# usage: shoot.py shot1,shot2 [w h] [preset]
async def main():
    shots = sys.argv[1].split(',')
    w = int(sys.argv[2]) if len(sys.argv) > 2 else 960
    h = int(sys.argv[3]) if len(sys.argv) > 3 else 540
    preset = sys.argv[4] if len(sys.argv) > 4 else 'high'
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, w, h)
        t0 = time.time()
        extra = sys.argv[5] if len(sys.argv) > 5 else ''
        await page.goto(f'{GAME}?test=1&preset={preset}{extra}')
        try:
            await page.wait_for_function('window.__ready === true', timeout=600000)
        except Exception as e:
            print('NOT READY', e); print('\n'.join(logs[-40:])); await b.close(); return
        print('ready in', round(time.time()-t0,1), 's')
        for si, s in enumerate(shots):
            t1 = time.time()
            if s.startswith('pose:'):
                vals = [float(v) for v in s[5:].split(':')]
                await page.evaluate(f'window.ALRGAR.pose({vals[0]},{vals[1]},{vals[2]},{vals[3]},{vals[4]})')
                if len(vals) > 5: await page.evaluate(f'window.ALRGAR.set({{hour:{vals[5]}, rain:{vals[6] if len(vals)>6 else 0.4}}})')
                name = f'pose{si}'
            elif s.startswith('hide:'):
                await page.evaluate(f'window.ALRGAR.hide("{s[5:]}")'); continue
            else:
                await page.evaluate(f'window.ALRGAR.shot("{s}")'); name = s
            info = await page.evaluate('window.ALRGAR.frame(0.5, 3)')
            await page.screenshot(path=f'{ROOT}/shots/{name}.png')
            print(name, 'rendered in', round(time.time()-t1,1), 's', await page.evaluate('JSON.stringify(window.ALRGAR.info())'))
        errs = [l for l in logs if 'error' in l.lower() or 'warn' in l.lower()]
        print('\n'.join(errs[:60]))
        await b.close()
asyncio.run(main())

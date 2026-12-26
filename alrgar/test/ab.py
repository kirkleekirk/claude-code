import os
import asyncio, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
# usage: ab.py viewIndex step side hour rain fog preset queryA queryB
async def main():
    vi, step, side, hour, rain, fog, preset = int(sys.argv[1]), float(sys.argv[2]), sys.argv[3], float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6]), sys.argv[7]
    qs = sys.argv[8:]
    async with async_playwright() as pw:
        for qi, q in enumerate(qs):
            b, page, logs = await open_page(pw, 640, 360)
            await page.goto(f'{GAME}?test=1&preset={preset}{q}')
            await page.wait_for_function('window.__ready === true', timeout=600000)
            v = (await page.evaluate(f'window.ALRGAR.views({step}, {"true" if side=="1" else "false"})'))[vi]
            await page.evaluate(f'window.ALRGAR.set({{hour:{hour}, rain:{rain}, fogExtra:{fog}, fogScale:1}})')
            await page.evaluate(f'window.ALRGAR.pose({v[0]},{v[1]},{v[2]},{v[3]},{v[4]})')
            await page.evaluate('window.ALRGAR.frame(0.5, 2)')
            await page.screenshot(path=f'{ROOT}/shots/ab{qi}.png'); await b.close()
    from PIL import Image
    ims = [Image.open(f'{ROOT}/shots/ab{i}.png') for i in range(len(qs))]
    W = Image.new('RGB', (640 * len(ims), 360)); [W.paste(im, (i * 640, 0)) for i, im in enumerate(ims)]; W.save(f'{ROOT}/shots/ab.jpg', quality=85); print(v)
asyncio.run(main())

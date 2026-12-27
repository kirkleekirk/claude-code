import os
import asyncio, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
from PIL import Image, ImageDraw, ImageFont
# usage: north_top.py CX CZ halfHeight W H out [hour]
CX, CZ, HH = float(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3])
W, H = int(sys.argv[4]), int(sys.argv[5]); OUT = sys.argv[6]; HOUR = float(sys.argv[7]) if len(sys.argv) > 7 else 13.0
CY = HH / math.tan(math.radians(55/2))
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, W, H)
        await page.goto(f'{GAME}?test=1&preset=high&refl=0')
        await page.wait_for_function('window.__ready === true', timeout=600000)
        await page.evaluate(f'window.ALRGAR.pose({CX},{CY},{CZ},0,-1.5707)')
        await page.evaluate(f'window.ALRGAR.set({{hour: {HOUR}, rain: 0.0, fogExtra: 0, fogScale: 0.05, wet: 0.3}})')
        await page.evaluate('window.ALRGAR.frame(0.5, 3)')
        await page.screenshot(path=f'{ROOT}/shots/{OUT}.png')
        await b.close()
    print('ok')
asyncio.run(main())

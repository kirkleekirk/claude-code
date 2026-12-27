import os
import asyncio, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 640, 360)
        await page.goto(f'{GAME}?test=1&preset=low')
        await page.wait_for_function('window.__ready === true', timeout=600000)
        await page.mouse.click(320, 180)
        print('ctx:', await page.evaluate('window.ALRGAR.audio()'))
        await page.wait_for_timeout(500)
        await page.evaluate('window.ALRGAR.pose(38, 1.8, -225, 0, 0)')
        for h in [11.98, 0.6, 2.0, 21.5]:
            await page.evaluate(f'window.ALRGAR.set({{hour:{h}}})')
            await page.evaluate('window.ALRGAR.frame(0.5, 30)')
        print('ctx after:', await page.evaluate('window.ALRGAR.audio()'))
        errs=[l for l in logs if 'error' in l.lower()]
        print('errors:', errs[:8])
        await b.close()
asyncio.run(main())

import os
import asyncio, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 320, 180)
        await page.goto(f'{GAME}?test=1&preset=low')
        await page.wait_for_function('window.__ready === true', timeout=600000)
        print(json.dumps(await page.evaluate('window.ALRGAR.where()')))
        print('\n'.join([l for l in logs if 'error' in l.lower() or 'warn' in l.lower()][:10]))
        await b.close()
asyncio.run(main())

import os
import asyncio, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 320, 240)
        await page.goto(Path(ROOT, 'test', 'smoke.html').as_uri())
        await page.wait_for_function('window.__done', timeout=30000)
        print(await page.evaluate('window.__done'))
        await page.screenshot(path=f'{ROOT}/shots/smoke.png')
        print('\n'.join(logs))
        await b.close()
asyncio.run(main())

import os
import asyncio, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
# usage: [PRESET=medium] probe.py "expr1" "expr2" ...   (expressions run inside the module via ALRGAR.ev)
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 320, 180)
        await page.goto(f"{GAME}?test=1&preset={os.environ.get('PRESET', 'low')}")
        await page.wait_for_function('window.__ready === true', timeout=600000)
        for e in sys.argv[1:]:
            try:
                r = await page.evaluate('(s) => JSON.stringify(window.ALRGAR.ev(s))', e)
                print('>>', e[:80]); print(r)
            except Exception as ex:
                print('ERR', e[:80], str(ex)[:400])
        print('\n'.join([l for l in logs if 'error' in l.lower()][:12]))
        await b.close()
asyncio.run(main())

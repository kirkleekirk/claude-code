# run_js.py file.js[,file2.js] [preset] : runs a script inside the game's module and prints what it returns. Everything in src/ is in reach.
import os, sys, asyncio
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 320, 180)
        await page.goto(f'{GAME}?test=1&preset={sys.argv[2] if len(sys.argv) > 2 else "low"}' + os.environ.get('ALRGAR_Q', '')); await page.wait_for_function('window.__ready === true', timeout=600000)
        for f in sys.argv[1].split(','):
            print(await page.evaluate('async (s) => { const r = await window.ALRGAR.ev(s); return typeof r === "string" ? r : JSON.stringify(r) }', open(f).read()))
        print('\n'.join([l for l in logs if 'error' in l.lower()][:12])); await b.close()
asyncio.run(main())

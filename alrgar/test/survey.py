import asyncio, sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
from PIL import Image, ImageDraw, ImageFont
# usage: survey.py name hour rain fog step side [preset] [start] [count]
async def main():
    name, hour, rain, fog, step, side = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), sys.argv[6] == '1'
    preset = sys.argv[7] if len(sys.argv) > 7 else 'medium'
    start = int(sys.argv[8]) if len(sys.argv) > 8 else 0; count = int(sys.argv[9]) if len(sys.argv) > 9 else 999
    W, H = 480, 270
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, W, H)
        await page.goto(f'{GAME}?test=1&preset={preset}')
        await page.wait_for_function('window.__ready === true', timeout=600000)
        only = json.dumps(sys.argv[10].split(',')) if len(sys.argv) > 10 else 'null'
        views = await page.evaluate(f'window.ALRGAR.views({step}, {str(side).lower()}, {only})')
        views = views[start:start+count]
        os.makedirs(f'{ROOT}/survey', exist_ok=True)
        thumbs = []
        for v in views:
            await page.evaluate(f'window.ALRGAR.set({{hour:{hour}, rain:{rain}, fogExtra:{fog}, fogScale:1}})')
            await page.evaluate(f'window.ALRGAR.pose({v[0]},{v[1]},{v[2]},{v[3]},{v[4]})')
            await page.evaluate('window.ALRGAR.frame(0.5, 2)')
            buf = await page.screenshot()
            p = f'{ROOT}/survey/{name}_{len(thumbs):03d}.png'; open(p, 'wb').write(buf); thumbs.append((p, v[5]))
        font = ImageFont.load_default()
        per = 12
        for si in range(0, len(thumbs), per):
            sheet = Image.new('RGB', (W * 3, H * 4), (0, 0, 0)); d = ImageDraw.Draw(sheet)
            for k, (p, lab) in enumerate(thumbs[si:si + per]):
                im = Image.open(p).convert('RGB'); x, y = (k % 3) * W, (k // 3) * H; sheet.paste(im, (x, y))
                d.rectangle([x, y, x + 150, y + 14], fill=(0, 0, 0)); d.text((x + 3, y + 1), f'{si + k + start}: {lab}', fill=(255, 255, 0), font=font)
            sheet.save(f'{ROOT}/survey/{name}_sheet{si // per}.jpg', quality=82)
        print(len(thumbs), 'views;', [l for l in logs if 'error' in l.lower()][:5])
        await b.close()
asyncio.run(main())

import os
import asyncio, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
from PIL import Image, ImageDraw, ImageFont
W, H = 1100, 1400
CX, CZ, CY = -20.0, -60.0, 800.0
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, W, H)
        await page.goto(f'{GAME}?test=1&preset=high&refl=0')
        await page.wait_for_function('window.__ready === true', timeout=600000)
        await page.evaluate(f'window.ALRGAR.pose({CX},{CY},{CZ},0,-1.5707)')
        await page.evaluate('window.ALRGAR.set({hour: 13.0, rain: 0.0, fogExtra: 0, fogScale: 0.12, wet: 0.4})')
        await page.evaluate('window.ALRGAR.frame(0.5, 3)')
        await page.screenshot(path=f'{ROOT}/shots/topdown_raw.png')
        await b.close()
    im = Image.open(f'{ROOT}/shots/topdown_raw.png').convert('RGB')
    d = ImageDraw.Draw(im)
    f = math.tan(math.radians(55/2)) * CY   # half-height in metres
    k = (H/2) / f
    def px(x, z): return (W/2 + (x - CX) * k, H/2 + (z - CZ) * k)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
        small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
    except Exception:
        font = small = ImageFont.load_default()
    labels = [
        (0, -232, 'Highway 9 north -> the diner, the bridge', small), (-6, 232, 'Highway 9 south -> motel', small),
        (-40, -120, "St. Brendan's", small), (40, -160, 'Sheriff', small), (40, -125, 'Library', small),
        (40, -45, "Rook's Hardware", small), (40, 25, 'Rialto', small), (-40, 150, 'Fire Dept.', small), (40, 165, 'Bus depot', small),
        (40, -262, "Olsen's Gas", small), (100, 38, 'Union School', small), (108, 100, 'ball field', small),
        (262, -48, 'Ashgrove Cannery', small), (262, 100, 'Marina', small), (-208, -100, 'water tower', small), (-290, -168, 'Pioneer Cemetery', small),
        (-118, -10, 'Hemlock St', small), (-190, 60, 'Cedar St', small), (110, -125, 'Sandpiper Ln', small), (-230, 44, 'Alder Ct', small),
        (-250, -205, 'Ridge Rd', small), (-215, -60, 'Spruce Ln', small), (182, 205, 'Front St', small), (52, 222, 'Water St', small), (-200, 248, 'Loop Rd', small),
        (150, -405, 'old Ashgrove mill (closed 1987)', small), (150, -344, 'wigwam burner', small), (45, 118, "Loggers' Memorial", small), (45, -151, 'bandstand', small), (40, -222, 'historical marker', small),
        (215, -330, 'HOLLOW SOUND', font), (-280, 140, 'HOLLOW PINE WOODS', font),
    ]
    for x, z, t, fnt in labels:
        p = px(x, z); tw = d.textlength(t, font=fnt)
        d.rectangle([p[0]-tw/2-5, p[1]-10, p[0]+tw/2+5, p[1]+10], fill=(10,12,13))
        d.text((p[0]-tw/2, p[1]-8), t, fill=(235,228,210), font=fnt)
    # scale bar 100 m
    x0, y0 = 40, H-40; d.rectangle([x0, y0, x0 + 100*k, y0+6], fill=(235,228,210)); d.text((x0, y0-20), '100 m', fill=(235,228,210), font=small)
    d.text((W-40, 30), 'N', fill=(235,228,210), font=font); d.line([W-34, 52, W-34, 90], fill=(235,228,210), width=3)
    im.save(f'{ROOT}/shots/topdown_map.png')
    print('ok', k)
asyncio.run(main())

# labfilm.py out.png who moves times [yaws [far [red [w h]]]] : a sheet of pictures from the animation lab, one row for each movement and side.
#   moves: numbers or names, separated by ';' (all: every one)   times: seconds after the start, by comma   yaws: 0 from the front, 1.57 from his left, 3.14 from behind
#   ALRGAR_HTML, ALRGAR_Q as for the others. python3 test/labfilm.py /tmp/a.png wade "Walking;Smoking" 1,1.2,1.4 0.5,3 3
import os, sys, asyncio, io, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
from PIL import Image, ImageDraw
async def main():
    a = sys.argv + [None] * 9; out, who, moves = a[1], a[2], a[3]; times = [float(t) for t in a[4].split(',')]; yaws = [float(t) for t in (a[5] or '0.5,2.7').split(',')]; far = a[6] or '3'; red = (a[7] or '1') == '1'; w, h = int(a[8] or 260), int(a[9] or 380) if a[8] else 380
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, w, h); await page.goto(f'{GAME}?test=1&preset=low' + os.environ.get('ALRGAR_Q', '')); await page.wait_for_function('window.__ready === true', timeout=600000)
        ev = lambda s: page.evaluate('async (s) => { const r = await window.ALRGAR.ev(s); return typeof r === "string" ? r : JSON.stringify(r) }', s)
        names = json.loads(await ev(f"(CAM.mode = 'walk', HERO.view = 0, stepReal(0.05), stepReal(0.05), labOpen(), LAB.red = {str(red).lower()}, LAB.far = {far}, document.getElementById('lab').style.display = 'none', LAB.who = {who!r}, labMoves().map((m) => m[0]))"))
        L = list(range(len(names))) if moves == 'all' else [int(m) if m.isdigit() else names.index(m) for m in moves.split(';')]; rows = []
        for i in L:
            R = [[] for _ in yaws]; await ev(f"(labPick({who!r}, {i}), 1)"); t0 = 0
            for t in times:
                await ev(f"(() => {{ for (let t = {t0}; t < {t} - 0.001; t += 1 / 60) labStep(1 / 60, true); return 1; }})()"); t0 = t
                for k, y in enumerate(yaws):
                    await ev(f"(LAB.yaw = {y}, labCamera(), applyTimeAndWeather(0), updateEnvironment(false), updateLightPool(0.01), updateForest(false, 0), updateSunShadow(0), updatePeople(1e-6), labLook(0), renderFrame(1 / 60), 1)"); R[k].append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
            say = await ev("`${LAB.worst.inL.toFixed(0)}/${LAB.worst.inR.toFixed(0)} % ${LAB.worst.deep.toFixed(1)} cm, jumps ${LAB.worst.jumps}`"); rows.append((names[i] + '   ' + say, R))
        n = len(times); per = 1 if n * len(yaws) > 8 else len(yaws); W = Image.new('RGB', (n * per * (w + 2), len(rows) * (len(yaws) // per) * (h + 2) + len(rows) * 16), (0, 0, 0)); d = ImageDraw.Draw(W); y = 0
        for name, R in rows:
            d.text((4, y + 2), name, fill=(255, 230, 160)); y += 16
            if per > 1: [W.paste(im, ((k * n + j) * (w + 2), y)) for k, r in enumerate(R) for j, im in enumerate(r)]; y += h + 2
            else:
                for r in R: [W.paste(im, (j * (w + 2), y)) for j, im in enumerate(r)]; y += h + 2
        W.save(out); print(W.size, '\n'.join([l for l in logs if 'error' in l.lower()][:6])); await b.close()
asyncio.run(main())

# ledger.py outdir w h preset what...  : pictures of the Ledger, with every page found. what is one of
#   a page: own, start, salt, cork... (a clue of 08fa_clues.js), rain, drowned, watcher, things, map
#   turn:0.4        the next leaf in the air (0 to 1), after the page before it in the list
#   few             from here on only the first four clues are found (or new: none; all: every one)
#   look:<id>:<s>   the closer look at a clue, s seconds after pressing the button (hour:<h> before it sets the time)
#   run:<js>        prints the answer
import os, sys, asyncio, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
SETUP = '''window.LT = { all(n) { GAME.seen = {}; GAME.n = 0; let i = 0; for (const id of Object.keys(PAGES)) { if (id === 'start' || i >= n) continue; GAME.seen[id] = [Math.floor(i / 5), (18.2 + i * 0.7) % 24, ++GAME.n]; i++; } GAME.zones = {}; if (n > 9) for (const k of Object.keys(PLACES)) GAME.zones[k] = 1; else GAME.zones.motel = GAME.zones.gas = 1; ledgerStale(); return GAME.n; },
  open(id) { if (!LEDG.on) { ledgerOpen(); } const i = LEDG.pages.findIndex((p) => p.id === id || p.kind === id); LEDG.i = LEDG.L.two ? i - (i % 2) : i; LEDG.turn = null; bookSeen(); LEDG.dirty = true; ledgerFrame(0.016); return i; } }; 1'''
async def main():
    out, w, h, preset, what = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5:]; os.makedirs(out, exist_ok=True)
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, w, h); t0 = time.time()
        await page.goto(f'{GAME}?test=1&preset={preset}' + os.environ.get('ALRGAR_Q', '')); await page.wait_for_function('window.__ready === true', timeout=600000); print('ready', round(time.time() - t0), flush=True)
        ev = lambda s: page.evaluate('async (s) => { const r = await window.ALRGAR.ev(s); return typeof r === "string" ? r : JSON.stringify(r === undefined ? null : r) }', s); await ev(SETUP); await ev('LT.all(99)'); last = 'own'
        for q in what:
            k, _, v = q.partition(':'); t1 = time.time()
            if q in ('few', 'new', 'all'): await ev(f'(ledgerClose(), LT.all({dict(few=4, new=0, all=99)[q]}))'); continue
            if k == 'run': print(await ev(v)); continue
            if k == 'hour': await ev(f'(ALRGAR.set({{ hour: {v} }}), 1)'); continue
            if k == 'turn': await ev(f"(() => {{ LT.open('{last}'); turnTo(LEDG.i + bookStep(), 0); LEDG.turn.t = {v}; LEDG.dirty = true; drawBook(); return 1; }})()"); await asyncio.sleep(1.5); await ev('(LEDG.dirty = true, drawBook(), 1)'); name = f'{last}_turn{v}'
            elif k == 'look':
                id, _, s = v.partition(':'); s = float(s or 9); print(await ev(f"(() => {{ if (LEDG.on) ledgerClose(); document.body.classList.remove('photo'); delete GAME.seen['{id}']; const c = CLUES['{id}'], [p] = c.look(); CAM.mode = 'walk'; HERO.view = 0; const a = typeof c.at === 'function' ? c.at() : c.at, f = groundHeight(p.x, p.z, p.y - 0.6); camera.position.set(p.x, f + CAM.eye, p.z); heroAt(p.x, f + CAM.eye, p.z, 0); CAM.yaw = lookAtYP(p, a || p).yaw; HERO.snap = true; EYE.snap = 3; for (let i = 0; i < 12; i++) step(0.05); renderFrame(0.3); lookAt('{id}'); return JSON.stringify([LOOKC.on, HERO.locked]); }})()"))
                n = int(s / 0.05)
                for i in range(0, n, 20): await ev(f'(() => {{ for (let i = 0; i < {min(20, n - i)}; i++) step(0.05); return 1; }})()'); await asyncio.sleep(0.12)
                await ev('(renderFrame(0.3), renderFrame(0.3), 1)'); await asyncio.sleep(0.6); name = f'look_{id}_{s:g}'
            else: r = await ev(f"LT.open('{q}')"); await asyncio.sleep(1.2); await ev('(LEDG.dirty = true, ledgerFrame(0.016), 1)'); await asyncio.sleep(0.2); last = name = q
            await page.screenshot(path=f'{out}/{name}.png', timeout=60000); print(name, round(time.time() - t1, 1), flush=True)
            if k == 'look': await ev('(LOOKC.t = 9, lookDone(), lookDone(), LOOKC.k = 0, 1)')
        print('\n'.join([l for l in logs if 'rror' in l or 'warn' in l.lower()][:12])); await b.close()
asyncio.run(main())

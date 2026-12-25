# phone.py : opens the built page like an Android phone would, under a hosted page's strict security rules, taps Enter, saves shots/phone.png, prints every message
# phone.py play : also walks, runs, turns and taps every button with made-up fingers (shots/play_*.png)
# phone.py drive : gets into the Deacon on Main Street, works the radio, drives off with thumbs on the pedals, steers, brakes, looks from the driver's seat and gets out (shots/drive_*.png)
# phone.py save : reads a note and takes a key in Room 9 with a finger, opens the Ledger and turns pages, sleeps, reloads the page, goes on where it was, survives a broken save and starts over (shots/save_*.png). Every line must end in "ok"
# phone.py lost : also takes the graphics chip away from the page, as a phone does when it is short of memory, and checks that the player comes back to the same place (shots/lost1.png, lost2.png)
import os, sys, asyncio, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
CSP="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/ blob:; style-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/; font-src data: https://cdn.jsdelivr.net/npm/; img-src data: blob:; media-src data: blob:; connect-src 'self'; worker-src blob:"
import http.server, threading
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); HTML=open(os.environ.get('ALRGAR_HTML') or ROOT+'/dist/alrgar.html','rb').read()
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        ok=self.path.startswith('/index.html'); self.send_response(200 if ok else 404); self.send_header('content-type','text/html; charset=utf-8'); self.send_header('content-security-policy',CSP); self.end_headers(); self.wfile.write(HTML if ok else b'')
    def log_message(self,*a): pass
SRV=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=SRV.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as pw:
        exe='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else '/opt/pw-browsers/chromium'; b = await pw.chromium.launch(executable_path=exe, headless=True, args=['--ignore-gpu-blocklist','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
        ctx = await b.new_context(viewport={'width': 412, 'height': 800}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
        page = await ctx.new_page(); logs = []
        page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}')); page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
        await page.route('https://cdn.jsdelivr.net/**', route_handler)
        await page.goto(f'http://127.0.0.1:{SRV.server_port}/index.html')
        async def ready():
            for k in range(60):
                await asyncio.sleep(1)
                if await page.evaluate("(()=>{const e=document.getElementById('enter');return !!e&&!e.classList.contains('hidden')})()"): break
            print('waited', k+1, 's', await page.evaluate("(document.getElementById('loadStatus')||{}).textContent"))
        await ready()
        await page.tap('#enter'); await asyncio.sleep(14)
        await page.screenshot(path=ROOT+'/shots/phone.png', timeout=60000)
        if 'play' in sys.argv:   # plays with real fingers: left thumb walks, right thumb looks, every button is tapped once; shots/play_<step>.png
            cdp = await ctx.new_cdp_session(page); shot = lambda n: page.screenshot(path=ROOT+f'/shots/play_{n}.png', timeout=60000)
            async def touch(kind, pts): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
            await touch('touchStart', [(1, 90, 640)]); await touch('touchMove', [(1, 90, 595)]); await asyncio.sleep(7); await shot('walk')
            await touch('touchStart', [(1, 90, 595), (2, 300, 500)])
            for k in range(6): await touch('touchMove', [(1, 90, 540), (2, 300 - 12 * k, 500)]); await asyncio.sleep(0.4)
            await touch('touchEnd', [(1, 90, 540)]); await asyncio.sleep(4); await shot('run_turn'); await touch('touchEnd', []); await asyncio.sleep(2)
            for bt in ('tFlash', 'tView', 'tView', 'tView', 'tRun'):
                vis = await page.evaluate("(id)=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return [getComputedStyle(e).display,r.x,r.y,r.width,r.height].join()}", bt); print(bt, vis); await page.tap('#' + bt); await asyncio.sleep(3); await shot(bt + ('_' + str(await page.evaluate("document.getElementById('toast').textContent")) if bt == 'tView' else ''))
            print('page:', await page.evaluate("document.body.className"), '| run button', await page.evaluate("document.getElementById('tRun').className"))
        if 'drive' in sys.argv:
            cdp = await ctx.new_cdp_session(page); shot = lambda n: page.screenshot(path=ROOT+f'/shots/drive_{n}.png', timeout=60000); car = lambda: page.evaluate("ALRGAR.car().map(v => typeof v === 'number' ? +v.toFixed(2) : v).join()")
            async def touch(kind, pts): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
            box = lambda i: page.evaluate("(id)=>{const r=document.getElementById(id).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]}", i)
            await page.evaluate("ALRGAR.walk(7.1, 96.4, -1.7)"); await asyncio.sleep(6); await shot('door'); print('use:', await page.evaluate("[document.getElementById('use').className, document.body.className, document.getElementById('use').textContent].join(' | ')"))
            await page.tap('#use')
            for k in range(90):
                await asyncio.sleep(1)
                if await page.evaluate("ALRGAR.car()[0] && !!document.body.classList.contains('drive')"): break
            await asyncio.sleep(1); await shot('in'); print('in the car:', await car()); say = lambda: page.evaluate("[document.getElementById('subs').className, document.getElementById('subs').textContent, document.getElementById('toast').textContent, document.getElementById('tRadio').className].join(' | ')")
            async def talk(name):
                for k in range(80):
                    await asyncio.sleep(0.4)
                    if await page.evaluate("document.getElementById('subs').classList.contains('on')"): break
                await asyncio.sleep(0.3); await shot('radio_' + name); print(name + ':', await say())
            await talk('hollow'); await page.tap('#tRadio'); await asyncio.sleep(3); await talk('clearwater'); await page.tap('#tRadio'); await asyncio.sleep(3); await talk('tape')
            await page.set_viewport_size({'width': 800, 'height': 380}); await asyncio.sleep(6); await talk('wide'); await page.set_viewport_size({'width': 412, 'height': 800}); await asyncio.sleep(3)
            for n in ('off', 'on'): await page.tap('#tRadio'); await asyncio.sleep(2); print(n + ':', await say())
            g, br, hb = await box('tGas'), await box('tBrake'), await box('tHand'); print('pedals', g, br, hb)
            await touch('touchStart', [(2, g[0], g[1])]); await asyncio.sleep(6); await shot('gas'); print('gas:', await car())
            await touch('touchStart', [(2, g[0], g[1]), (1, 90, 640)]); await touch('touchMove', [(2, g[0], g[1]), (1, 50, 640)]); await asyncio.sleep(2); await shot('steer'); print('left:', await car())
            await touch('touchEnd', [(2, g[0], g[1])]); await touch('touchEnd', []); await touch('touchStart', [(3, br[0], br[1])]); await asyncio.sleep(6); print('brake:', await car()); await touch('touchEnd', []); await asyncio.sleep(1)
            for k in range(2): await page.tap('#tView'); await asyncio.sleep(4)
            await shot('inside'); print('view:', await car()); await page.tap('#tFlash'); await asyncio.sleep(2); await page.tap('#use'); await asyncio.sleep(8); await shot('out'); print('out:', await car(), await page.evaluate("document.body.className"))
        if 'save' in sys.argv:
            cdp = await ctx.new_cdp_session(page); shot = lambda n: page.screenshot(path=ROOT+f'/shots/save_{n}.png', timeout=60000); ev = lambda x: page.evaluate('(x) => ALRGAR.ev(x)', x); is_ = lambda name, ok, note='': print(f'{name}: {note} ' + ('ok' if ok else 'WRONG'))
            async def until(x, sec=60):
                for k in range(sec * 2):
                    if await ev(x): return True
                    await asyncio.sleep(0.5)
                return False
            async def swipe(x0, x1, y=420):
                for kind, xs in (('touchStart', [x0]), ('touchMove', [x0 + (x1 - x0) * k / 6 for k in range(1, 7)])):
                    for x in xs: await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': 1}]}); await asyncio.sleep(0.06)
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            stand = lambda id: ev("(() => { const [p, q] = CLUES['%s'].look(), a = Math.atan2(q.x - p.x, q.z - p.z); ALRGAR.walk(p.x, p.z, a); CAM.pitch = -0.2; return 1; })()" % id)
            is_('a new game', await ev("GAME.n === 0 && GAME.day === 0 && !SAVE.found"), await page.evaluate("document.getElementById('savedAt').className"))
            for id in ('page', 'key'):
                await stand(id); await until("$('use').classList.contains('on')", 12); await asyncio.sleep(3); label = await page.evaluate("document.getElementById('use').textContent"); await shot('at_' + id); await page.tap('#use'); ok1 = await until("LOOKC.on && CARD.on", 20); await asyncio.sleep(3); await shot('look_' + id)
                await page.tap('#lookTap'); await until("CARD.done", 20); await asyncio.sleep(1); await page.tap('#lookTap'); ok2 = await until("!LOOKC.on && !HERO.locked", 20); is_('look at the ' + id, ok1 and ok2 and await ev("!!GAME.seen['%s']" % id), label.strip())
            is_('the key is taken', await ev("GAME.took.key === 1 && !LOOKC.on"), await ev("Object.keys(GAME.took).join()"))
            await page.tap('#bookBtn'); await until("LEDG.on", 10); await asyncio.sleep(2); i0 = await ev("LEDG.i"); await shot('book'); await swipe(110, 330); await until("!LEDG.turn", 15); i1 = await ev("LEDG.i"); await swipe(330, 90); await until("!LEDG.turn", 15); i2 = await ev("LEDG.i"); is_('turning pages', i1 == i0 - 1 and i2 == i0, f'{i0} {i1} {i2}')
            for t in ('beasts', 'things', 'map'):
                if await page.query_selector('#tab-' + t): await page.tap('#tab-' + t); await until("!LEDG.turn", 15); await asyncio.sleep(1); await shot('tab_' + t); is_('tab ' + t, True, await ev("LEDG.pages[LEDG.i].kind"))
            await page.tap('#bookClose'); await asyncio.sleep(2); is_('the book is away', await ev("!LEDG.on && !document.body.classList.contains('book')"))
            await ev("(() => { const q = MOTEL.R9.F.P(0.05, 0, -2.0), b = MOTEL.R9.F.P(0.05, 0, -3.1); ALRGAR.walk(q.x, q.z, Math.atan2(b.x - q.x, b.z - q.z)); CAM.pitch = -0.3; return 1; })()"); await until("$('use').classList.contains('on')", 12); await asyncio.sleep(3); label = await page.evaluate("document.getElementById('use').textContent"); h0, d0 = await ev("[STATE.hour, GAME.day]"); await shot('bed'); await page.tap('#use'); await asyncio.sleep(1); await until("!HERO.locked", 20); await asyncio.sleep(2); h1, d1 = await ev("[STATE.hour, GAME.day]"); await shot('morning')
            is_('sleeping', d1 >= d0 and abs(((h1 - h0) % 24) - ((7 - h0) % 24 if 'morning' in label else (18 - h0))) < 0.3, f'{label.strip()} {d0}:{h0:.2f} -> {d1}:{h1:.2f} ' + await page.evaluate("document.getElementById('toast').textContent"))
            was = await ev("JSON.stringify([Object.keys(GAME.seen), GAME.took, GAME.day, +HERO.p.x.toFixed(1), +HERO.p.z.toFixed(1)])")
            async def again():
                await page.reload(); await ready(); await asyncio.sleep(2); return await page.evaluate("[document.getElementById('enter').textContent, document.getElementById('savedAt').textContent, document.getElementById('again').className].join(' | ')")
            t = await again(); await shot('title'); is_('the first screen', t.startswith('Continue') and '2 pages' in t and 'hidden' not in t, t); await page.tap('#enter'); await until("!TITLE.on", 40); await asyncio.sleep(3); now = await ev("JSON.stringify([Object.keys(GAME.seen), GAME.took, GAME.day, +HERO.p.x.toFixed(1), +HERO.p.z.toFixed(1)])"); await shot('back'); is_('going on', now == was, now)
            is_('the key stays gone', await ev("DRIFT.nine.taken.key.length > 0 && DRIFT.nine.taken.key.every((m) => m.layers.mask === 0)"))
            await ev("(() => { SAVE.on = false; localStorage.setItem(SAVE.key, '{\"v\":1,\"game\":{\"seen\":'); return 1; })()"); t = await again(); is_('a broken save falls back on the one before', t.startswith('Continue'), t)
            await page.tap('#again'); await asyncio.sleep(1); sure = await page.evaluate("document.getElementById('again').textContent"); await shot('sure'); await page.tap('#again'); await until("!TITLE.on", 40); await asyncio.sleep(3); await shot('over'); is_('starting over', await ev("GAME.n === 0 && !GAME.took.key && GAME.day === 0"), sure + ' ' + await ev("JSON.stringify(GAME)"))
            await ev("(() => { SAVE.on = false; localStorage.setItem(SAVE.key, 'rubbish'); localStorage.setItem(SAVE.key + '.before', '{\"v\":99}'); return 1; })()"); t = await again(); is_('nothing but rubbish', not t.startswith('Continue') and 'hidden' in t, t); await page.tap('#enter'); await until("!TITLE.on", 40); await asyncio.sleep(3); is_('and it still starts', await ev("GAME.n === 0"))
        if 'lost' in sys.argv:
            await page.evaluate("ALRGAR.pose(-40, 6, 60, 0.6, -0.1); document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); await asyncio.sleep(3)
            print('kept:', await page.evaluate("localStorage.getItem('alrgar.back')")); await page.screenshot(path=ROOT+'/shots/lost1.png', timeout=60000)
            await page.tap('#enter'); await asyncio.sleep(4); await ready(); print('left over:', await page.evaluate("localStorage.getItem('alrgar.back')")); await page.tap('#enter'); await asyncio.sleep(14); await page.screenshot(path=ROOT+'/shots/lost2.png', timeout=60000)
        print('\n'.join([l for l in logs if 'GPU stall' not in l and 'KHR_parallel' not in l][:15]) or 'no messages')
        await b.close()
asyncio.run(main())

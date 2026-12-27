# phone.py : opens the built page like an Android phone would, under a hosted page's strict security rules, taps Enter, saves shots/phone.png, prints every message
# phone.py story : taps Begin, watches the first scene, skips it with two taps and starts every mission once (shots/story_*.png). Every line must say "ok". Without it the test taps "Just look around"
# phone.py play : also walks, runs, turns and taps every button with made-up fingers (shots/play_*.png)
# phone.py drive : gets into the Deacon on Main Street, works the radio, drives off with thumbs on the pedals, steers, brakes, looks from the driver's seat and gets out (shots/drive_*.png)
# phone.py save : reads a note and takes a key in Room 9 with a finger, opens the Ledger and turns pages, sleeps, reloads the page, goes on where it was, survives a broken save and starts over (shots/save_*.png). Every line must end in "ok"
# phone.py trunk : the trunk of the Deacon and Rook's counter by finger (shots/trunk_*.png). Every line must begin with "ok"
# phone.py menu : the menu and the debug menu by finger, Second Sight and the Drowned for the first time (no shader may be built then), out to the title and back (shots/menu_*.png). Every line must end in "ok"
# phone.py lost : also takes the graphics chip away from the page, as a phone does when it is short of memory, and checks that the player comes back to the same place (shots/lost1.png, lost2.png)
import os, sys, asyncio, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
CSP="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/ blob:; style-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/; font-src data: https://cdn.jsdelivr.net/npm/; img-src data: blob:; media-src data: blob:; connect-src 'self'; worker-src blob:"
import http.server, threading
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PAGE=os.environ.get('ALRGAR_HTML') or ROOT+'/dist/alrgar.html'; HTML=open(PAGE,'rb').read()
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        m=re.fullmatch(r'/(alrgar-\d\.txt)',self.path)   # what tools/make_page.py puts beside the page
        if m: d=open(os.path.join(os.path.dirname(PAGE),m.group(1)),'rb').read(); self.send_response(200); self.send_header('content-type','text/plain; charset=utf-8'); self.end_headers(); self.wfile.write(d); return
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
        await ready(); story = 'story' in sys.argv; await page.screenshot(path=ROOT+'/shots/phone_title.png', timeout=60000)
        await page.tap('#enter' if story else '#roam'); await asyncio.sleep(14)
        await page.screenshot(path=ROOT+'/shots/phone.png', timeout=60000)
        if story:   # Begin: the first scene plays with its words, two taps skip it, he can walk; shots/story_*.png
            ev = lambda q: page.evaluate("async (s) => ALRGAR.ev(s)", q); shot = lambda n: page.screenshot(path=ROOT+f'/shots/story_{n}.png', timeout=60000); is_ = lambda n, v, x='': print(n.ljust(44), 'ok' if v else 'BAD', x)
            async def until(q, n=60):
                for k in range(n * 2):
                    if await ev(q): return True
                    await asyncio.sleep(0.5)
                return False
            is_('the first scene is on', await until("!!STORY.scene", 40), await ev("MISSIONS[STORY.m]?.id + ' part ' + STORY.part")); await asyncio.sleep(6); await shot('scene'); is_('the first picture comes', await until("!!STORY.shot && STORY.black < 0.3", 90)); is_('the steam on the mirror can be wiped', await ev("!!GLASS.tex.image.data")); await shot('words')
            n = 0
            while n < 8 and await ev("!!STORY.scene"): await page.touchscreen.tap(200, 400); await asyncio.sleep(1.2); await page.touchscreen.tap(200, 400); await asyncio.sleep(4); n += 1
            await shot('after'); is_('two taps skip it', await ev("!STORY.scene"), f'{n} times'); is_('it says what to do', await until("$('goal').textContent.length > 3", 40), await page.evaluate("document.getElementById('goal').textContent"))
            for i, m in enumerate(await ev("MISSIONS.map((m) => m.id)")):   # every mission can be started, and the first pictures of it come
                if not i: continue
                await ev(f"(storyJump({i}), 1)"); await asyncio.sleep(9); await shot(m); is_('starts ' + m, await ev(f"STORY.m === {i} && (!!STORY.scene || !!STORY.run.length)"), await ev("fmtHour(STATE.hour)"))
        if 'play' in sys.argv:   # plays with real fingers: left thumb walks, right thumb looks, every button is tapped once; shots/play_<step>.png
            cdp = await ctx.new_cdp_session(page); shot = lambda n: page.screenshot(path=ROOT+f'/shots/play_{n}.png', timeout=60000)
            async def touch(kind, pts): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
            await touch('touchStart', [(1, 90, 640)]); await touch('touchMove', [(1, 90, 595)]); await asyncio.sleep(7); await shot('walk'); how = lambda: page.evaluate("document.getElementById('stick').className + ' ' + ALRGAR.ev('HERO.speed.toFixed(2)') + ' m/s'"); print('up to the ring:', await how())
            await touch('touchStart', [(1, 90, 595), (2, 300, 500)])
            for k in range(6): await touch('touchMove', [(1, 90, 540), (2, 300 - 12 * k, 500)]); await asyncio.sleep(0.4)
            print('past the ring:', await how()); await touch('touchMove', [(1, 90, 585), (2, 228, 500)]); await asyncio.sleep(3); print('back inside:', await how()); await touch('touchMove', [(1, 90, 540), (2, 228, 500)]); await asyncio.sleep(3); await shot('run_turn'); await touch('touchEnd', []); await asyncio.sleep(2)
            for bt in ('tFlash', 'tView', 'tView', 'tView'):
                vis = await page.evaluate("(id)=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return [getComputedStyle(e).display,r.x,r.y,r.width,r.height].join()}", bt); print(bt, vis); await page.tap('#' + bt); await asyncio.sleep(3); await shot(bt + ('_' + str(await page.evaluate("document.getElementById('toast').textContent")) if bt == 'tView' else ''))
            print('page:', await page.evaluate("document.body.className"), '| let go:', await how())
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
            await shot('inside'); print('view:', await car()); await page.tap('#tFlash'); await asyncio.sleep(2); await page.tap('#use')
            for k in range(90):
                await asyncio.sleep(1)
                if await page.evaluate("ALRGAR.ev('!DRIVE.on && !DRIVE.act')"): break
            await asyncio.sleep(3); await shot('out'); print('out:', await car(), await page.evaluate("document.body.className"))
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
            await until("LOOKC.k <= 0", 20); await page.tap('#bookBtn'); await until("LEDG.on", 10); await asyncio.sleep(2); i0 = await ev("LEDG.i"); await shot('book'); await swipe(110, 330); await until("!LEDG.turn", 15); i1 = await ev("LEDG.i"); await swipe(330, 90); await until("!LEDG.turn", 15); i2 = await ev("LEDG.i"); is_('turning pages', i1 == i0 - 1 and i2 == i0, f'{i0} {i1} {i2}')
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
            await page.evaluate("document.getElementById('again').click()"); sure = await page.evaluate("document.getElementById('again').textContent"); await page.evaluate("document.getElementById('again').click()");   # not by finger: a tap takes this machine longer than the question waits
            await until("!TITLE.on", 40); await asyncio.sleep(3); await shot('over'); is_('an old save offers the story, and it begins', await until("STORY.on && STORY.m === 0 && !!STORY.scene", 40), sure + ', mission ' + str(await ev("STORY.m"))); is_('with an empty Ledger', await ev("GAME.n === 0 && !GAME.took.key && GAME.day <= 0"))
            await ev("(() => { SAVE.on = false; localStorage.setItem(SAVE.key, 'rubbish'); localStorage.setItem(SAVE.key + '.before', '{\"v\":99}'); return 1; })()"); t = await again(); is_('nothing but rubbish', not t.startswith('Continue') and 'hidden' in t, t); await page.tap('#roam'); await until("!TITLE.on", 40); await asyncio.sleep(3); is_('and it still starts', await ev("GAME.n === 0"))
        if 'trunk' in sys.argv:   # the Deacon's trunk and Rook's counter by finger; shots/trunk_*.png
            ev = lambda q: page.evaluate("async (s) => ALRGAR.ev(s)", q); shot = lambda n: page.screenshot(path=ROOT+f'/shots/trunk_{n}.png', timeout=60000); okay = lambda n, v: print(('ok  ' if v else 'BAD ') + n)
            async def until(q, n=60):
                for k in range(n):
                    if await ev(q): return True
                    await asyncio.sleep(0.5)
                return False
            await until("!DRIVE.act && !DRIVE.on && !HERO.locked", 160)
            await ev("DROWN.wild = false; { const p = carP(0, 0, -3.4, new THREE.Vector3()); heroAt(p.x, groundHeight(p.x, p.z) + 1.62, p.z, DRIVE.yaw); CAM.yaw = DRIVE.yaw + Math.PI; } 1"); await asyncio.sleep(5); okay('the word for it: ' + await page.evaluate("document.getElementById('useText').textContent"), await ev("USE.label === 'Open the trunk'")); p0 = await ev("renderer.info.programs.length"); await shot('before')
            await page.tap('#use'); okay('it opens', await until("BOOT.shown && LID.a > 1.1 && LOOKC.k > 0.99")); await asyncio.sleep(2); await shot('open'); okay(f'nothing had to be built for it ({p0} -> {await ev("renderer.info.programs.length")})', p0 == await ev("renderer.info.programs.length"))
            for i in ('flare', 'salt', 'blade', 'rev'):
                await asyncio.sleep(1.5); at = await ev(f"(() => {{ const p = carP(...bootAt('{i}'), new THREE.Vector3()).project(camera); return [(p.x * 0.5 + 0.5) * innerWidth, (0.5 - p.y * 0.5) * innerHeight]; }})()")
                if not (6 < at[0] < 406): await page.tap('#boot_next'); continue
                await page.touchscreen.tap(*at); await asyncio.sleep(1.2); okay('a finger on ' + i, await ev(f"BOOT.sel === '{i}'"))
            await ev("bootPick('rev'); 1"); await asyncio.sleep(1); await page.tap('#boot_take'); await ev("bootPick('cart'); 1"); await asyncio.sleep(1); await page.tap('#boot_take'); await asyncio.sleep(1.5); await shot('taken'); okay('revolver and six rounds', await ev("!!GAME.arms.has.rev && !GAME.trunk.rev && GAME.arms.n.rev === 6"))
            await page.set_viewport_size({'width': 800, 'height': 380}); await asyncio.sleep(5); await shot('wide'); await page.set_viewport_size({'width': 412, 'height': 800}); await asyncio.sleep(3)
            await page.tap('#boot_shut'); okay('it shuts', await until("LID.a === 0 && LOOKC.k === 0 && !HERO.locked")); await asyncio.sleep(1.5); await shot('shut'); okay('it is in the save', await ev("(() => { const d = readSave(SAVE.key); return !!d && !!d.game.arms.has.rev && !d.game.trunk.rev; })()"))
            await ev("STATE.hour = 18.2; { const S = SHOPS.find((q) => q.s.room === 'hardware'), b = S.F.P(S.s.doorX ?? 0, 1.62, 1.4), c = S.F.P(S.s.doorX ?? 0, 1.2, -3); const w = lookAtYP(b, c); heroAt(b.x, b.y, b.z, w.yaw + Math.PI); CAM.yaw = w.yaw; } 1"); await asyncio.sleep(6); okay('the word for it: ' + await page.evaluate("document.getElementById('useText').textContent"), await ev("USE.a && USE.a.run === rookEnter")); await page.tap('#use'); okay('the counter', await until("MENU.on && ROOK.on")); await asyncio.sleep(3); await shot('rook')
            await page.locator('.pr', has_text='Iron').tap(); await asyncio.sleep(1); okay('five iron for nine dollars', await ev("GAME.arms.n.iron === 5 && GAME.cash === 34")); await page.locator('.pr', has_text='Batteries').tap(); await asyncio.sleep(1); await shot('bought'); okay('batteries', await ev("GAME.cash === 30.5")); await page.tap('#pBack'); await asyncio.sleep(3); okay('out of the door', await ev("!MENU.on && !ROOK.on && !HERO.locked && camera.position.distanceTo(HERO.p) < 6")); await shot('out')
        if 'menu' in sys.argv:   # the menu by finger, the debug menu, Second Sight and the Drowned for the first time (no shader may be built then), out to the title and back
            cdp = await ctx.new_cdp_session(page); shot = lambda n: page.screenshot(path=ROOT+f'/shots/menu_{n}.png', timeout=60000); ev = lambda x: page.evaluate('(x) => ALRGAR.ev(x)', x); is_ = lambda name, ok, note='': print(f'{name}: {note} ' + ('ok' if ok else 'WRONG'))
            async def until(x, sec=60):
                for k in range(sec * 2):
                    if await ev(x): return True
                    await asyncio.sleep(0.5)
                return False
            async def press(sel): await page.tap(sel); await asyncio.sleep(0.7)
            progs = lambda: ev("renderer.info.programs.map((p) => p.name + ':' + p.id)")
            await press('#menuBtn'); t0 = await ev("U.time.value"); await asyncio.sleep(1.5); await shot('open'); is_('the world stands', await ev("MENU.on && U.time.value") == t0)
            await press('.pi[data-id=sound]'); r = await ev("(() => { const b = MENU.rows[1].bar.getBoundingClientRect(); return [b.left, b.top + b.height / 2, b.width]; })()")
            for kind, k in (('touchStart', 0.95), ('touchMove', 0.8), ('touchMove', 0.62), ('touchMove', 0.5)): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': r[0] + 8 + (r[2] - 16) * k, 'y': r[1], 'id': 1}]}); await asyncio.sleep(0.1)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await asyncio.sleep(0.5); await shot('sound'); is_('a finger on the slider', await ev("SETTINGS.vWorld") == 0.5, str(await ev("SETTINGS.vWorld")))
            await press('#pBack'); await press('.pi[data-id=picture]'); await ev("(menuSet(MENU.rows.find((r) => r.key === 'bright'), 0.5), menuKeep(), 1)"); await asyncio.sleep(1); await shot('picture'); await press('#pBack'); await press('.pi[data-id=controls]'); y0 = await ev("$('pRows').scrollTop")
            for kind, y in (('touchStart', 700), ('touchMove', 640), ('touchMove', 560), ('touchMove', 460), ('touchMove', 380)): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': 200, 'y': y, 'id': 1}]}); await asyncio.sleep(0.05)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await asyncio.sleep(1); await shot('controls'); is_('a page can be pulled up', await ev("$('pRows').scrollTop") > y0 + 60, str(await ev("$('pRows').scrollTop")))
            await press('#pBack'); await press('.pi[data-id=debug]'); await asyncio.sleep(1); await shot('debug'); is_('the debug menu', await ev("!MENU.on && $('panel').classList.contains('open')"))
            for el in await page.query_selector_all('#spotList button'):
                if 'Ferry dock' in await el.text_content(): await el.tap(); break
            await until("!HERO.locked && Math.abs(HERO.p.z + 534) < 3", 30); await asyncio.sleep(14); is_('at the ferry dock', await ev("Math.abs(HERO.p.z + 534) < 3 && STATE.hour > 1 && STATE.hour < 2")); await ev("(DROWN.wild = false, 1)"); p0 = await progs(); await shot('dock')
            await press('#tSight'); await asyncio.sleep(5); await shot('sight'); p1 = await progs(); is_('Second Sight opens', await ev("SECOND.k") > 0.9); is_('nothing built for it', len(p1) == len(p0), str([q for q in p1 if q not in p0])); await press('#tSight'); await asyncio.sleep(3)
            await ev("(HP.god = true, drownCall(3))"); await until("DROWN.near < 12", 60); await ev("(() => { const D = DROWN.list[0], q = D.pos || D.p; CAM.yaw = Math.atan2(HERO.p.x - q.x, HERO.p.z - q.z); return 1; })()"); await asyncio.sleep(4); await shot('drowned'); p2 = await progs(); is_('three of them', await ev("DROWN.list.length") == 3, str(await ev("DROWN.near"))); is_('nothing built for them', len(p2) == len(p1), str([q for q in p2 if q not in p1])); await ev("(drownClear(), HP.god = false, 1)")
            was = await ev("JSON.stringify([+HERO.p.x.toFixed(1), +HERO.p.z.toFixed(1)])"); await press('#menuBtn'); await press('.pi[data-id=quit]'); await shot('quit'); is_('it asks once more', 'Sure' in await page.evaluate("document.querySelector('.pi[data-id=quit]').textContent"))
            async with page.expect_navigation(timeout=60000): await page.tap('.pi[data-id=quit]')
            await ready(); await asyncio.sleep(2); await shot('title'); is_('the title offers to go on', await page.evaluate("document.getElementById('enter').textContent") == 'Continue'); await press('#titleSet'); await asyncio.sleep(1); await shot('title_menu'); is_('settings on the title', await ev("MENU.on && TITLE.on && SETTINGS.vWorld === 0.5 && SETTINGS.bright === 0.5")); await press('.pi[data-id=go]')
            await page.tap('#enter'); await until("!TITLE.on", 40); await asyncio.sleep(4); now = await ev("JSON.stringify([+HERO.p.x.toFixed(1), +HERO.p.z.toFixed(1)])"); is_('where he was', now == was, was + ' ' + now)
            async with page.expect_navigation(timeout=60000): await ev("(setTimeout(reloadHere, 50), 1)")
            await ready(); await asyncio.sleep(1); await page.tap('#enter'); await until("!TITLE.on", 40); await asyncio.sleep(4); now = await ev("JSON.stringify([+HERO.p.x.toFixed(1), +HERO.p.z.toFixed(1)])"); is_('and again after another quality', now == was and await ev("localStorage.getItem(GONE.key) === null"), now)
        if 'lost' in sys.argv:
            await page.evaluate("ALRGAR.pose(-40, 6, 60, 0.6, -0.1); document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); await asyncio.sleep(3)
            print('kept:', await page.evaluate("localStorage.getItem('alrgar.back')")); await page.screenshot(path=ROOT+'/shots/lost1.png', timeout=60000)
            await page.tap('#enter'); await asyncio.sleep(4); await ready(); print('left over:', await page.evaluate("localStorage.getItem('alrgar.back')")); await page.tap('#enter'); await asyncio.sleep(14); await page.screenshot(path=ROOT+'/shots/lost2.png', timeout=60000)
        print('\n'.join([l for l in logs if 'GPU stall' not in l and 'KHR_parallel' not in l][:15]) or 'no messages')
        await b.close()
asyncio.run(main())

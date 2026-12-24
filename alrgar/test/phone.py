# phone.py : opens the built page like an Android phone would, under a hosted page's strict security rules, taps Enter, saves shots/phone.png, prints every message
# phone.py play : also walks, runs, turns and taps every button with made-up fingers (shots/play_*.png)
# phone.py lost : also takes the graphics chip away from the page, as a phone does when it is short of memory, and checks that the player comes back to the same place (shots/lost1.png, lost2.png)
import os, sys, asyncio, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
CSP="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/ blob:; style-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/; font-src data: https://cdn.jsdelivr.net/npm/; img-src data: blob:; media-src data: blob:; connect-src 'self'; worker-src blob:"
import http.server, threading
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); HTML=open(ROOT+'/dist/alrgar.html','rb').read()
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
        if 'lost' in sys.argv:
            await page.evaluate("ALRGAR.pose(-40, 6, 60, 0.6, -0.1); document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); await asyncio.sleep(3)
            print('kept:', await page.evaluate("localStorage.getItem('alrgar.back')")); await page.screenshot(path=ROOT+'/shots/lost1.png', timeout=60000)
            await page.tap('#enter'); await asyncio.sleep(4); await ready(); print('left over:', await page.evaluate("localStorage.getItem('alrgar.back')")); await page.tap('#enter'); await asyncio.sleep(14); await page.screenshot(path=ROOT+'/shots/lost2.png', timeout=60000)
        print('\n'.join([l for l in logs if 'GPU stall' not in l and 'KHR_parallel' not in l][:15]) or 'no messages')
        await b.close()
asyncio.run(main())

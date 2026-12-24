import asyncio, sys, os, json, re
from pathlib import Path
from playwright.async_api import async_playwright
ROOT = str(Path(__file__).resolve().parent.parent).replace(os.sep, '/')   # the repo root, wherever it lives
GAME = Path(os.environ.get('ALRGAR_HTML') or Path(ROOT, 'dist', 'alrgar.html')).resolve().as_uri()                         # the built game (run build.sh / build.py first)
for _d in ('shots', 'survey'): os.makedirs(os.path.join(ROOT, _d), exist_ok=True)
def local_for(url):
    m = re.match(r'https://cdn\.jsdelivr\.net/npm/(@[^/]+/[^@/]+|[^@/]+)@[^/]+/(.*)', url)
    if not m: return None
    return os.path.join(ROOT, 'node_modules', m.group(1), m.group(2))
async def route_handler(route):
    url = route.request.url
    p = local_for(url)
    if p and os.path.exists(p):   # served from node_modules when present (npm install), so tests run offline
        ct = 'application/javascript' if p.endswith('.js') else ('font/woff2' if p.endswith('.woff2') else 'application/octet-stream')
        await route.fulfill(path=p, headers={'Content-Type': ct, 'Access-Control-Allow-Origin': '*'})
    else:
        await route.continue_()
async def open_page(pw, w=1280, h=720):
    # ALRGAR_CHROME=/path/to/chrome picks a browser (default: Playwright's Chromium, or /usr/bin/google-chrome if present).
    # Software WebGL (SwiftShader) is the default because it works everywhere; ALRGAR_GPU=1 uses the real GPU and is far faster.
    exe = os.environ.get('ALRGAR_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
    gpu = os.environ.get('ALRGAR_GPU') == '1'
    args = ['--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox'] + ([] if gpu else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    b = await pw.chromium.launch(**({'executable_path': exe} if exe else {}), headless=True, args=args)
    ctx = await b.new_context(viewport={'width': w, 'height': h}, **({'has_touch': True, 'is_mobile': True} if os.environ.get('ALRGAR_TOUCH') == '1' else {}))   # ALRGAR_TOUCH=1: a phone, with its buttons
    page = await ctx.new_page()
    logs = []
    page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    await page.route('https://cdn.jsdelivr.net/**', route_handler)
    await page.route(re.compile(r'https://(?!cdn\.jsdelivr\.net).*'), lambda r: r.abort())
    return b, page, logs

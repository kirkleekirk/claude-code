#!/usr/bin/env python3
"""The pencil sketches of the Ledger: photographs the clue (the same view as the closer look in 08fa_clues.js) in the built game,
turns the picture into lines and tones, and writes assets/ink/<id>.webp (lines 512 x 384, below them how dark each place is, 128 x 96).
The game lays the pencil strokes itself (inkSheet in 08fc_ledger_draw.js).
   make_sketches.py shoot DIR [id,id]    takes the pictures (id.png and id_z.png, the distances). Needs a built game.
   make_sketches.py draw DIR [id,id]     draws them.                 Needs: pip install numpy opencv-python-headless pillow
"""
import asyncio, base64, io, json, os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
W, H = 1024, 768
# id: hour, what to do before, what to do after the picture
CLEAR = 'for (const p of PEOPLE.list) { p.wasOn = p.on; }'
VIEWS = {
    'start': (16.6, '', "[V3(BRIDGE.b.x + 13, CHECK.pos.y + 1.9, BRIDGE.zc + 3.1), V3(BRIDGE.b.x - 60, BRIDGE.b.y + 5.2, BRIDGE.zc - 0.5), 50]"),
    'salt': (15, '', None), 'cork': (19, '', None), 'tape': (19, '', None), 'page': (19, '', None), 'key': (15, '', None), 'book': (19, '', None), 'mirror': (3.1, '', None),
    'truck': (14.2, '', None), 'booth': (17.4, '', None), 'clock': (17.4, '', None), 'phone': (15, '', None), 'frames': (14, '', None), 'gun': (14, '', None), 'radio': (14, '', None), 'dial': (14, '', None),
    'prints': (15.5, 'CABIN.prints.visible = CABIN.hand.visible = true; CABIN.prints.material.opacity = CABIN.hand.material.opacity = 0.95;', None),
    'eyes': (15, '', "[CABIN.F.P(1.2, 1.7, 9), CABIN.eyes.position.clone().lerp(CABIN.F.P(1.2, 1.7, 9), 0.25), 40]"),
    'sign': (15, '', None), 'blank': (15, '', None), 'stone': (15, '', None), 'ruin': (15, '', None), 'grave': (15, '', None),
    'lost': (15, '', "[V3(FERRY.end.x - 0.1, FERRY.end.y + 1.66, FERRY.end.z + 0.25), V3(FERRY.end.x + 7, FERRY.end.y - 2.2, FERRY.end.z + 0.5), 62]"),   # looking down over the end of the dock
    # the two pages of Gus's that show somebody: people of the town stand in for them
    'rain': (15, '', "[V3(FERRY.end.x - 5.6, FERRY.end.y + 1.6, FERRY.end.z + 1.3), V3(FERRY.end.x, FERRY.end.y + 0.66, FERRY.end.z - 0.1), 30]"),   # she herself is drawn by hand, see extra()
    'drowned': (15, "{ const at = [[0, 0, 0], [2.3, 3.4, 0.2], [-2.6, 4.4, -0.15], [4.9, 8.5, 0.25], [-5.2, 9.5, -0.1], [0.9, 11, 0.1], [-1.4, 16, 0]], z0 = SHOREZ, k = PEOPLE.list.filter((q) => q.kind === 'slicker'); const all = [...k, ...PEOPLE.list.filter((q) => q.path && !k.includes(q))].slice(0, 7); const y0 = WORLD.waterLevel - 0.95; let x0 = shoreX(z0); while (drawnHeight(x0, z0) > y0 && x0 < shoreX(z0) + 60) x0 += 0.25; all.forEach((p, i) => { const [a, b, t] = at[i]; Object.assign(p, { path: null, still: true, mode: 'idle', stance: 0, hours: [0, 24], yaw: -Math.PI / 2 + t, dog: false }); p.pos.set(x0 + b, 0, z0 + a); p.pos.y = y0 + 0.12 - b * 0.02; if (p.kind !== 'slicker') { p.kind = 'slicker'; p.tint = null; try { castFolk(p); } catch (e) { } } }); window.DROWN = [x0, drawnHeight(x0, z0), all.length]; }", "[V3(window.DROWN[0] - 5.2, WORLD.waterLevel + 1.35, SHOREZ - 0.8), V3(window.DROWN[0] + 3, WORLD.waterLevel + 0.5, SHOREZ + 0.1), 31]"),
    'mark': (15, 'ME.copy(MYST.marks[MARKN][0]);', None), 'becky': (15, 'ME.copy(POSTERA.becky[BECKYN][0]);', None),
    'crow': (15, 'ME.set(CROWS[CROWN].x + 1, drawnHeight(CROWS[CROWN].x, CROWS[CROWN].z) + 1.6, CROWS[CROWN].z + 1);', None),
}
DEPTH = """(() => { const w = %d, h = %d, rt = new THREE.WebGLRenderTarget(w, h), m = new THREE.ShaderMaterial({ uniforms: { d: { value: sceneRT.depthTexture }, n: { value: camera.near }, f: { value: camera.far } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D d; uniform float n, f; void main() { float z = texture2D(d, v).x, l = 2.0 * n * f / (f + n - (z * 2.0 - 1.0) * (f - n)); float e = clamp(log2(l / 0.05) / 14.0, 0.0, 0.99999); float a = floor(e * 255.0), b = floor(fract(e * 255.0) * 255.0), c = fract(fract(e * 255.0) * 255.0); gl_FragColor = vec4(a / 255.0, b / 255.0, c, 1.0); }', depthTest: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); renderer.setRenderTarget(rt); renderer.render(s, camera); const b = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, b); renderer.setRenderTarget(null); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); })()""" % (W, H)

async def shoot(out, ids):
    sys.path.insert(0, str(ROOT / 'test'))
    from harness import open_page, async_playwright, GAME
    import numpy as np
    from PIL import Image
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, W, H)
        await page.goto(f'{GAME}?test=1&preset={os.environ.get("ALRGAR_PRESET", "medium")}'); await page.wait_for_function('window.__ready === true', timeout=400000); print('ready', flush=True)
        ev = lambda s: page.evaluate('(s) => { const r = window.ALRGAR.ev(s); return typeof r === "string" ? r : JSON.stringify(r === undefined ? null : r); }', s)
        for id in ids:
            hour, pre, look = VIEWS[id]
            for k, v in (('MARKN', '4'), ('BECKYN', '3'), ('CROWN', '2'), ('SHOREZ', '-90')): pre = pre.replace(k, os.environ.get(k, v)); look = look and look.replace(k, os.environ.get(k, v))
            r = await ev(f"(() => {{ ALRGAR.set({{ hour: {hour}, rain: 0, fogExtra: 0, fogScale: 0.4, wet: 0.2, auto: false }}); {pre} const [p, q, f] = {look or f'CLUES.{id}.look()'}; const y = lookAtYP(p, q); LOOKC.dim = 1; LOOKC.ev = CLUES.{id if look is None else 'cork'}.ev || 0; ALRGAR.pose(p.x, p.y, p.z, y.yaw, y.pitch); ALRGAR.frame(0.4, 4); {pre} LOOKC.dim = 1; camera.position.copy(p); camera.fov = f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderFrame(0.016); renderFrame(0.016); return [p.toArray(), f]; }})()")
            await page.screenshot(path=f'{out}/{id}.png', timeout=60000); d = np.frombuffer(base64.b64decode(await ev(DEPTH)), np.uint8).reshape(H, W, 4)[::-1, :, :3]; Image.fromarray(d.copy()).save(f'{out}/{id}_z.png'); print(id, r[:90], flush=True)
        await b.close()

def draw(src, ids):
    import cv2, numpy as np
    from PIL import Image
    out = ROOT / 'assets' / 'ink'; out.mkdir(exist_ok=True); total = 0
    for id in ids:
        lines, tone = sketch(src, id, cv2, np); sheet = np.full((480, 512), 255, np.uint8); sheet[:384] = cv2.resize(lines, (512, 384), interpolation=cv2.INTER_AREA); sheet[384:, :128] = tone
        im = Image.fromarray(sheet); f = out / f'{id}.webp'
        for q in (62, 54, 46, 38, 30, 24, 18):
            b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
            if b.tell() <= 11000: break
        f.write_bytes(b.getvalue()); total += b.tell(); print(id, q, b.tell())
    print('all', total)

def sketch(src, id, cv2, np):
    im = cv2.imread(f'{src}/{id}.png').astype(np.float32) / 255; h, w = im.shape[:2]; z8 = cv2.imread(f'{src}/{id}_z.png').astype(np.float32); e = (z8[..., 2] + z8[..., 1] / 255 + z8[..., 0] / 255 / 255) / 255; Z = (0.05 * 2 ** (e * 14)).astype(np.float32)
    L = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); lo, hi = np.percentile(L, (1.5, 98.5)); L = np.clip((L - lo) / max(hi - lo, 0.05), 0, 1) ** O(id, 'gamma', 0.85); L = L.astype(np.float32)
    flat = cv2.bilateralFilter(L, 9, 0.09, 5); clahe = cv2.createCLAHE(O(id, 'clahe', 3.0), (6, 5)); C = clahe.apply((flat * 255).astype(np.uint8)).astype(np.float32) / 255
    def dog(I, s, tau, eps, phi):
        a = cv2.GaussianBlur(I, (0, 0), s); b = cv2.GaussianBlur(I, (0, 0), s * 1.6); D = a - tau * b; return np.where(D >= eps, 1, 1 + np.tanh(phi * (D - eps)))
    e1 = dog(C, 1.15, 0.985, O(id, 'eps', -0.004), O(id, 'phi', 26)); e2 = dog(C, 2.6, 0.985, -0.012, 18); col = 1 - np.clip(1 - np.minimum(e1, 0.35 + 0.65 * e2), 0, 1) * O(id, 'ink', 0.9)
    # silhouettes and creases, from the distances
    lz = np.log2(Z); g = cv2.GaussianBlur(lz, (0, 0), 0.8); jump = np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3)); f = h / 2 / np.tan(np.radians(44) / 2); xx, yy = np.meshgrid((np.arange(w) - w / 2) / f, (np.arange(h) - h / 2) / f); zz = cv2.GaussianBlur(Z, (0, 0), 1.1); P = np.dstack([xx * zz, yy * zz, zz]).astype(np.float32); dx = cv2.Sobel(P, cv2.CV_32F, 1, 0, ksize=3); dy = cv2.Sobel(P, cv2.CV_32F, 0, 1, ksize=3); N = np.cross(dx, dy); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; N = cv2.GaussianBlur(N.astype(np.float32), (0, 0), 1.0); cr = np.sqrt((cv2.Sobel(N, cv2.CV_32F, 1, 0) ** 2 + cv2.Sobel(N, cv2.CV_32F, 0, 1) ** 2).sum(2))
    sil = np.clip(jump * O(id, 'sil', 9) - 0.12, 0, 1); crease = np.clip(cr * O(id, 'crease', 0.42) - 0.28, 0, 1) * 0.75; far = np.clip((Z - O(id, 'far', 60)) / 60, 0, 1); geo = 1 - np.clip(np.maximum(sil, crease), 0, 1) * (1 - 0.6 * far)
    col = 1 - (1 - col) * (1 - 0.55 * far); A = np.clip(np.minimum(col, geo), 0, 1).astype(np.float32)
    A0 = A.copy(); busy = cv2.GaussianBlur(1 - A, (0, 0), 10); busy = np.clip((busy - O(id, 'busy', 0.42)) / 0.22, 0, 1); A = 1 - (1 - A) * (1 - O(id, 'thin', 0.66) * busy)   # leaves and grass: a few strokes, the rest is shading
    n, lab, st, _ = cv2.connectedComponentsWithStats((A < 0.72).astype(np.uint8), connectivity=8); small = st[:, cv2.CC_STAT_AREA] < O(id, 'specks', 46); small[0] = False; A = np.where(cv2.dilate(small[lab].astype(np.uint8), np.ones((3, 3), np.uint8)) > 0, 1, A).astype(np.float32)
    if O(id, 'keep', None):   # letters and small things that must stay as they are
        m = np.zeros((h, w), np.float32); [m.__setitem__((slice(int(y0 * h), int(y1 * h)), slice(int(x0 * w), int(x1 * w))), 1) for x0, y0, x1, y1 in O(id, 'keep', None)]; m = cv2.GaussianBlur(m, (0, 0), 5); A = A * (1 - m) + A0 * m
    A = np.clip((A - 0.02) / 0.9, 0, 1)
    def warp(I, amp, seed):   # a hand is never quite exact
        q = np.random.default_rng(seed); n = [cv2.resize(q.normal(0, 1, (7, 9)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * amp + cv2.resize(q.normal(0, 1, (30, 40)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * amp * 0.35 for _ in range(2)]; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); return cv2.remap(I, X + n[0], Y + n[1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    A = np.minimum(warp(A, 1.5, 1), 1 - (1 - warp(A, 2.0, 2)) * 0.45); T = 1 - cv2.GaussianBlur(L, (0, 0), 3) * O(id, 'light', 1.0) + O(id, 'dark', 0.0); T = cv2.resize(np.clip(T, 0, 1), (128, 96), interpolation=cv2.INTER_AREA); T = np.clip((T - 0.3) / 0.62, 0, 1)
    A, T = extra(id, A, T, cv2, np, w, h); T = cv2.GaussianBlur(T.astype(np.float32), (0, 0), 0.6); return (np.clip(A, 0, 1) * 255).astype(np.uint8), (255 - np.clip(T, 0, 1) * 235).astype(np.uint8)

OPT = {   # id: what is different about it
    'sign': dict(busy=0.42, specks=20), 'cork': dict(specks=24, busy=0.5), 'page': dict(gamma=1.5, busy=0.5), 'tape': dict(gamma=1.3, busy=0.5), 'gun': dict(phi=16, specks=90), 'stone': dict(busy=0.5, specks=60, keep=[[0.27, 0.27, 0.7, 0.72]]), 'grave': dict(busy=0.16, thin=0.8, specks=170, eps=-0.010, keep=[[0.36, 0.21, 0.66, 0.70], [0.37, 0.70, 0.63, 1.0]]), 'blank': dict(specks=80), 'salt': dict(gamma=0.7),
    'prints': dict(phi=30, specks=30), 'clock': dict(specks=20), 'becky': dict(specks=60), 'phone': dict(specks=60), 'start': dict(specks=60, thin=0.32), 'ruin': dict(specks=60), 'crow': dict(specks=60, thin=0.5), 'truck': dict(specks=90), 'mark': dict(specks=90), 'eyes': dict(specks=60, busy=0.6), 'rain': dict(specks=60), 'drowned': dict(specks=50, busy=0.6),
}
def O(id, k, d): return OPT.get(id, {}).get(k, d)
def extra(id, A, T, cv2, np, w, h):   # what no photograph shows, drawn by hand. A: lines (1 = bare paper), T: shade on 128 x 96
    import math
    def curve(pts, n=14):   # a smooth line through the points
        P = [pts[0]] + list(pts) + [pts[-1]]; out = []
        for k in range(1, len(P) - 2):
            for i in range(n):
                t = i / n; out.append([0.5 * (2 * P[k][j] + (P[k + 1][j] - P[k - 1][j]) * t + (2 * P[k - 1][j] - 5 * P[k][j] + 4 * P[k + 1][j] - P[k + 2][j]) * t * t + (3 * P[k][j] - P[k - 1][j] - 3 * P[k + 1][j] + P[k + 2][j]) * t ** 3) for j in (0, 1)])
        return np.array(out + [list(pts[-1])], np.float32)
    def ink(pts, width, dark=0.9, close=False):
        q = curve(pts); L = np.zeros((h, w), np.float32); m = len(q) - 1
        for i in range(m): cv2.line(L, tuple(int(v * 16) for v in q[i]), tuple(int(v * 16) for v in q[i + 1]), dark * (0.72 + 0.28 * math.sin(math.pi * i / m)), max(1, round(width * (0.65 + 0.5 * math.sin(math.pi * i / m)))), cv2.LINE_AA, 4)
        A[:] = np.minimum(A, 1 - cv2.GaussianBlur(L, (0, 0), 0.7))
    def fill(pts, a, t):   # clears the paper there and sets how dark it is
        m = np.zeros((h, w), np.float32); cv2.fillPoly(m, [curve(pts).astype(np.int32)], 1.0); m = cv2.GaussianBlur(m, (0, 0), 1.2); A[:] = A * (1 - m) + a * m; k = cv2.resize(m, (128, 96), interpolation=cv2.INTER_AREA); T[:] = T * (1 - k) + t * k
    T = T.astype(np.float32); A = A.astype(np.float32)
    if id == 'rain':   # a little girl in a raincoat, the hood up, her back to us
        x, y, k = w * 0.5, h * 0.665, h * 0.0023; P = lambda *p: [(x + a * k, y + b * k) for a, b in p]   # her feet stand at 0,0; she is 150 high
        T[:] = np.clip(T + 0.16, 0, 0.86); g = np.linspace(-1, 1, 128)[None] ** 2 + np.linspace(-1.1, 0.9, 96)[:, None] ** 2; T[:] = np.clip(T - 0.2 * np.exp(-g * 7), 0, 1)   # lighter air round her
        fill(P((-15, -4), (-16, 2), (0, 5), (24, 5), (52, 9), (66, 14), (30, 14), (-4, 9), (-15, -4)), 1, 0.85)
        for s in (-1, 1): fill(P((s * 3, -44), (s * 4, -20), (s * 3.5, -4), (s * 6, 2), (s * 12, 1), (s * 10.5, -6), (s * 12, -24), (s * 13, -44)), 1, 0.34); ink(P((s * 3.6, -42), (s * 4.4, -22), (s * 3.6, -5), (s * 5, 2), (s * 11.5, 1), (s * 10.6, -7), (s * 12.2, -24), (s * 13, -42)), 2.2)
        coat = P((-13, -112), (-22, -104), (-25, -80), (-27, -56), (-30, -40), (-14, -36), (4, -35), (18, -37), (30, -41), (27, -58), (25, -80), (22, -104), (13, -112)); fill(coat + coat[:1], 1, 0.03); ink(coat[:5], 3.0); ink(coat[8:], 3.2); ink(coat[4:9], 2.6)
        hood = P((-14, -111), (-20, -122), (-19.5, -138), (-10, -150), (1, -154), (12, -149), (20, -137), (20, -121), (14, -111), (0, -108), (-14, -111)); fill(hood, 1, 0.05); ink(hood, 3.0); ink(P((1, -153), (4, -140), (3, -124), (1, -110)), 1.4, 0.55); ink(P((-9, -112), (-4, -118), (2, -120)), 1.3, 0.5)
        for s in (-1, 1): ink(P((s * 17, -100), (s * 19, -84), (s * 19.5, -66), (s * 18, -58)), 1.9, 0.75); fill(P((s * 19, -58), (s * 25, -59), (s * 25, -51), (s * 21, -48), (s * 18, -52), (s * 19, -58)), 1, 0.3); ink(P((s * 19, -58), (s * 18, -52), (s * 21, -47), (s * 25, -51), (s * 25.5, -58)), 1.7)
        for a, b, c in ((-7, -96, -44), (6, -88, -41), (13, -76, -42), (-15, -70, -43)): ink(P((a * 0.8, b), (a, (b + c) / 2), (a * 1.25, c)), 1.3, 0.5)
        fill(P((12, -108), (21, -101), (24, -78), (26, -55), (28, -43), (17, -40), (15, -70), (12, -108)), 1, 0.42); ink(coat[8:], 3.2); ink(P((21, -58), (25.5, -58)), 1.5)
        for i in range(9): a = -26 + i * 6.4; ink(P((a, -30 + (i * 37 % 11)), (a - 0.6, -20 + (i * 53 % 13))), 1.2, 0.6)   # it runs off her
        q = np.random.default_rng(3)
        for i in range(150): X, Y, l = q.uniform(0, w), q.uniform(-20, h * 0.93), q.uniform(14, 44); cv2.line(A, (int(X), int(Y)), (int(X - l * 0.16), int(Y + l)), float(q.uniform(0.45, 0.8)), 1, cv2.LINE_AA)
    if id == 'eyes':   # the wood at night, and two of them
        yy = np.linspace(0, 1, 96)[:, None]; edge = 0.70; dark = 0.93 - 0.2 * np.exp(-((yy - 0.38) / 0.16) ** 2); T[:] = np.where(yy < edge, np.maximum(T, dark - 0.25 * (1 - T)), np.clip(T + 0.1, 0, 0.55)); A[:] = np.clip(A + 0.12, 0, 1)
        X, Y, d = w * 0.60, h * 0.40, w * 0.030
        for s in (-1, 1): cx = X + s * d; e = [(cx - 11, Y + s * 1.5), (cx - 5, Y - 7), (cx + 5, Y - 7), (cx + 11, Y - s * 1.5), (cx + 4, Y + 6), (cx - 5, Y + 6), (cx - 11, Y + s * 1.5)]; fill([(cx + (a - cx) * 1.9, Y + (b - Y) * 2.1) for a, b in e], 1, 1.0); fill(e, 1, 0.0); T[int(Y / h * 96), int(cx / w * 128)] = 0; ink(e, 2.4, 0.95)
    return A, T

if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    ids = sys.argv[3].split(',') if len(sys.argv) > 3 else list(VIEWS)
    if sys.argv[1] == 'shoot': os.makedirs(sys.argv[2], exist_ok=True); asyncio.run(shoot(sys.argv[2], ids))
    else: draw(sys.argv[2], ids)

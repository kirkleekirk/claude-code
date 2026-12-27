"""Room kit for make_rooms.py: small vocabulary for furnishing shop and house interiors, rendered with Blender's Cycles.

Room space (metres): x to the right as you look in from the street, y up, z into the room (the glass is z = 0).
Local space of a piece of furniture: u along it, y up, w out of its front. at(x, z, turn): turn 0 faces the street,
90 stands against the left wall and faces right, -90 stands against the right wall and faces left, 180 faces the back.
"""
import math, random, os, colorsys
import numpy as np
import bpy
from mathutils import Matrix
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def lin(c):
    if isinstance(c, str): c = tuple(int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

class Kit:
    def __init__(s, tex, fonts, models, work, seed=1):
        s.texdir, s.fontdir, s.modeldir, s.work = tex, fonts, models, work
        s.r = random.Random(seed); s.bins = {}; s.stack = [(0.0, 0.0, 0.0, 0.0)]; s.placed = []; s.prints = None; s.cache = {}; s._labels()

    # ---------- frames ----------
    def at(s, x, z, turn=0, y=0): return _At(s, x, y, z, math.radians(turn))
    def P(s, u, y, w):
        x0, y0, z0, a = s.stack[-1]; return (x0 + u * math.cos(a) + w * math.sin(a), z0 + u * math.sin(a) - w * math.cos(a), y0 + y)

    # ---------- raw quads ----------
    def quad(s, mat, pts, col=(1, 1, 1), uv=None):
        b = s.bins.setdefault(mat, dict(v=[], c=[], uv=[], n=[])); b['v'].extend(s.P(*p) for p in pts); b['c'].extend([tuple(col) + (1,)] * len(pts)); b['uv'].extend(uv or [(0, 0)] * len(pts)); b['n'].append(len(pts))
    def box(s, mat, u0, u1, y0, y1, w0, w1, col='#ffffff', uv=None, faces='fblrtd', shade=0.0):
        """uv: None = metres; a cell (u0,v0,u1,v1) = that picture on the front, its edge colour elsewhere"""
        c = lin(col) if isinstance(col, str) else col
        if shade: k = 1 + (s.r.random() - 0.5) * shade; c = tuple(min(1, x * k) for x in c)
        P = {'f': [(u0, y0, w1), (u1, y0, w1), (u1, y1, w1), (u0, y1, w1)], 'b': [(u1, y0, w0), (u0, y0, w0), (u0, y1, w0), (u1, y1, w0)], 'l': [(u0, y0, w0), (u0, y0, w1), (u0, y1, w1), (u0, y1, w0)],
             'r': [(u1, y0, w1), (u1, y0, w0), (u1, y1, w0), (u1, y1, w1)], 't': [(u0, y1, w1), (u1, y1, w1), (u1, y1, w0), (u0, y1, w0)], 'd': [(u0, y0, w0), (u1, y0, w0), (u1, y0, w1), (u0, y0, w1)]}
        for f in faces:
            p = P[f]
            if uv is None: t = [(q[0], q[1]) if f in 'fb' else (q[2], q[1]) if f in 'lr' else (q[0], q[2]) for q in p]
            elif f == 'f': t = [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]
            else: e = (uv[0] + (uv[2] - uv[0]) * 0.03, uv[1] + (uv[3] - uv[1]) * 0.03); t = [e] * 4
            s.quad(mat, p, c, t)
    def cyl(s, mat, u, y0, y1, w, r0, r1=None, col='#ffffff', n=14, uv=None, caps=True, axis='y', shade=0.0):
        r1 = r0 if r1 is None else r1; c = lin(col) if isinstance(col, str) else col
        if shade: k = 1 + (s.r.random() - 0.5) * shade; c = tuple(min(1, x * k) for x in c)
        def q(a, r, h): ca, sa = math.cos(a) * r, math.sin(a) * r; return (u + ca, h, w + sa) if axis == 'y' else (h, u + ca, w + sa) if axis == 'u' else (u + ca, w + sa, h)   # axis u: (u, w) are (height, depth); axis w: (across, height)
        for i in range(n):
            a, b = i / n * math.tau, (i + 1) / n * math.tau; t = None
            if uv: k0, k1 = ((i / n) * 2) % 1, (((i + 1) / n) * 2 - 1e-6) % 1; t = [(uv[0] + (uv[2] - uv[0]) * k0, uv[1]), (uv[0] + (uv[2] - uv[0]) * k1, uv[1]), (uv[0] + (uv[2] - uv[0]) * k1, uv[3]), (uv[0] + (uv[2] - uv[0]) * k0, uv[3])]
            s.quad(mat, [q(a, r0, y0), q(b, r0, y0), q(b, r1, y1), q(a, r1, y1)], c, t)
        if caps:
            e = [(uv[0] + (uv[2] - uv[0]) * 0.03, uv[1] + (uv[3] - uv[1]) * 0.03)] * n if uv else None
            if r1 > 1e-4: s.quad(mat, [q(i / n * math.tau, r1, y1) for i in range(n)], c, e)
            if r0 > 1e-4: s.quad(mat, [q(-i / n * math.tau, r0, y0) for i in range(n)], c, e)
    def ball(s, mat, u, y, w, r, col='#ffffff', sy=1.0, n=10, shade=0.0):
        c = lin(col) if isinstance(col, str) else col
        if shade: k = 1 + (s.r.random() - 0.5) * shade; c = tuple(min(1, x * k) for x in c)
        m = max(4, n // 2)
        for j in range(m):
            t0, t1 = j / m * math.pi, (j + 1) / m * math.pi
            for i in range(n):
                a, b = i / n * math.tau, (i + 1) / n * math.tau; f = lambda t, p: (u + r * math.sin(t) * math.cos(p), y + r * sy * math.cos(t), w + r * math.sin(t) * math.sin(p))
                s.quad(mat, [f(t1, a), f(t1, b), f(t0, b), f(t0, a)], c)
    def rod(s, mat, a, b, r, col='#ffffff', n=6):
        A, B = np.array(a, float), np.array(b, float); d = B - A; L = np.linalg.norm(d); d = d / L; h = np.array([0, 1, 0]) if abs(d[1]) < 0.9 else np.array([1, 0, 0]); p = np.cross(d, h); p /= np.linalg.norm(p); q = np.cross(d, p); c = lin(col)
        for i in range(n):
            t0, t1 = i / n * math.tau, (i + 1) / n * math.tau; e0, e1 = p * math.cos(t0) * r + q * math.sin(t0) * r, p * math.cos(t1) * r + q * math.sin(t1) * r; s.quad(mat, [tuple(A + e0), tuple(A + e1), tuple(B + e1), tuple(B + e0)], c)

    # ---------- pictures ----------
    def font(s, name, size): return ImageFont.truetype(os.path.join(s.fontdir, {'block': 'bebas-neue-400', 'serif': 'eb-garamond-600', 'west': 'rye-400', 'script': 'yellowtail-400', 'text': 'eb-garamond-400'}[name] + '.ttf'), max(6, int(size)))
    def label_cell(s, kind, i=None):
        a, b = s.lab[kind]; k = a + (s.r.randrange(b - a) if i is None else i % (b - a)); c, r = k % 16, k // 16; e = 0.004; return ((c + e) / 16, 1 - (r + 1 - e) / 16, (c + 1 - e) / 16, 1 - (r + e) / 16)
    def _labels(s):
        path = os.path.join(s.work, 'labels.png'); s.lab = dict(box=(0, 80), can=(80, 112), spine=(112, 144), vhs=(144, 192), mag=(192, 224), cloth=(224, 256))
        if os.path.exists(path): s.labels = path; return
        R = random.Random(77); CW, CH = 128, 160; im = Image.new('RGB', (CW * 16, CH * 16)); words = 'HOLLOW OATS CASCADE SOUND SUDS PINE GLO RIDGE CRISP SALMON BRAND ELK SASQUATCH ALDER KETTLE TIMBER HARBOR FOG LUCKY ISLAND FERRY LANTERN FIR CONE COOKIES BLUE HERON BIRCH GOLD STAR SUNRISE DIXIE ROYAL ACME TOPS HAPPY PATCH CHUM KELP MAPLE'.split()
        hsv = lambda h, sa, v: tuple(int(255 * x) for x in colorsys.hsv_to_rgb(h % 1, sa, v))
        for k in range(256):
            kind = next(n for n, (a, b) in s.lab.items() if a <= k < b); x, y = (k % 16) * CW, (k // 16) * CH; t = Image.new('RGB', (CW, CH)); g = ImageDraw.Draw(t); h = R.choice([0.0, 0.02, 0.06, 0.11, 0.14, 0.33, 0.45, 0.56, 0.6, 0.62, 0.9]) + R.random() * 0.03; w1, w2 = R.choice(words), R.choice(words)
            if kind == 'box':
                a, b = hsv(h, R.uniform(0.45, 0.85), R.uniform(0.45, 0.85)), hsv(h + R.choice([0.5, 0.12, 0.33]), R.uniform(0.2, 0.7), R.uniform(0.7, 0.95)); g.rectangle((0, 0, CW, CH), fill=a if R.random() < 0.75 else (232, 226, 208)); m = R.randrange(4)
                if m == 0: g.ellipse((10, 60, 118, 150), fill=b)
                elif m == 1: g.rectangle((0, 84, CW, 132), fill=b)
                elif m == 2: g.polygon([(0, 160), (128, 160), (128, 70)], fill=b)
                else: g.ellipse((26, 74, 102, 146), fill=(240, 232, 210)); g.ellipse((42, 90, 86, 134), fill=b)
                f = s.font('block', 40); g.rectangle((8, 14, 120, 54), fill=(244, 238, 222) if R.random() < 0.6 else hsv(h, 0.9, 0.3)); g.text((64, 34), w1[:7], fill=hsv(h, 0.9, 0.35) if g.im.getpixel((9, 15))[0] > 128 else (250, 240, 220), font=f, anchor='mm'); g.text((64, 148), w2[:9], fill=(250, 246, 235), font=s.font('serif', 16), anchor='mm')
            elif kind == 'can':
                a = hsv(h, 0.7, 0.6); g.rectangle((0, 0, CW, CH), fill=(196, 192, 184)); g.rectangle((0, 10, CW, 150), fill=a); g.rectangle((0, 46, CW, 98), fill=(240, 232, 212)); g.text((64, 72), w1[:7], fill=hsv(h, 0.9, 0.35), font=s.font('west', 26), anchor='mm'); g.ellipse((44, 104, 84, 144), fill=hsv(h + 0.4, 0.7, 0.7))
            elif kind == 'spine':
                a = hsv(R.random(), R.uniform(0.2, 0.7), R.uniform(0.16, 0.5)); g.rectangle((0, 0, CW, CH), fill=a); c = R.choice([(200, 170, 90), (220, 214, 200), (30, 26, 22)]);
                for yy in (14, 20, 138, 144): g.rectangle((0, yy, CW, yy + 2), fill=c)
                g.rectangle((28, 40, 100, 108), fill=tuple(int(v * 0.7) for v in a)); g.rectangle((44, 46, 84, 102), fill=c)
            elif kind == 'vhs':
                a, b = hsv(R.choice([0.0, 0.62, 0.55, 0.08, 0.8]), 0.8, R.uniform(0.15, 0.5)), hsv(R.choice([0.02, 0.1, 0.6, 0.3]), 0.7, R.uniform(0.5, 0.95))
                for yy in range(CH): q = yy / CH; g.line((0, yy, CW, yy), fill=tuple(int(a[i] * (1 - q) + b[i] * q * 0.7) for i in range(3)))
                cx = R.randrange(36, 92); g.ellipse((cx - 16, 40, cx + 16, 76), fill=hsv(0.07, 0.4, R.uniform(0.3, 0.8))); g.polygon([(cx - 38, 140), (cx - 20, 78), (cx + 20, 78), (cx + 38, 140)], fill=hsv(R.random(), 0.5, 0.25)); g.text((64, 20), w1[:8], fill=R.choice([(240, 60, 40), (250, 230, 120), (240, 240, 240)]), font=s.font('block', 38), anchor='mm'); g.rectangle((0, 146, CW, CH), fill=(16, 16, 18))
            elif kind == 'mag':
                b = hsv(R.random(), 0.45, 0.8); g.rectangle((0, 0, CW, CH), fill=b); g.ellipse((38, 46, 92, 110), fill=hsv(0.07, 0.4, 0.8)); g.pieslice((32, 32, 98, 100), 180, 360, fill=hsv(R.choice([0.06, 0.1, 0.0]), 0.6, 0.3)); g.rectangle((20, 112, 110, 160), fill=hsv(R.random(), 0.5, 0.5)); g.text((64, 18), w1[:7], fill=(230, 30, 30) if R.random() < 0.5 else (250, 250, 250), font=s.font('serif', 32), anchor='mm')
                for yy in range(60, 140, 16): g.rectangle((4, yy, 30, yy + 5), fill=(250, 240, 220))
            else:
                hu = lambda: R.choice([0.0, 0.02, 0.05, 0.08, 0.1, 0.12, 0.28, 0.35, 0.5, 0.57, 0.6, 0.62, 0.95]); a, b = hsv(hu(), R.uniform(0.12, 0.55), R.uniform(0.22, 0.68)), hsv(hu(), R.uniform(0.08, 0.5), R.uniform(0.35, 0.85)); g.rectangle((0, 0, CW, CH), fill=a); m = R.randrange(5)
                if m == 0: [g.rectangle((xx, 0, xx + 9, CH), fill=b) for xx in range(0, CW, 24)]; [g.rectangle((0, yy, CW, yy + 6), fill=tuple((p + q) // 2 for p, q in zip(a, b))) for yy in range(0, CH, 24)]
                elif m == 1: [g.ellipse((xx + (yy // 20 % 2) * 10, yy, xx + 8 + (yy // 20 % 2) * 10, yy + 8), fill=b) for xx in range(0, CW, 20) for yy in range(0, CH, 20)]
                elif m == 2: [g.rectangle((xx, 0, xx + 5, CH), fill=b) for xx in range(0, CW, 12)]
                elif m == 3: [g.ellipse((q := R.randrange(CW), p := R.randrange(CH), q + 14, p + 14), fill=R.choice([b, (230, 220, 200)])) for _ in range(40)]
            im.paste(t, (x, y))
        im.save(path); s.labels = path
    def new_prints(s, tag): s.prints = dict(im=Image.new('RGB', (2048, 2048), (128, 120, 108)), x=0, y=0, h=0, path=os.path.join(s.work, f'prints_{tag}.png'))
    def picture(s, w, h, draw, ppm=150):
        """draw(g, im, W, H) paints a w x h metre picture; returns its cell"""
        p = s.prints; W, H = min(2000, int(w * ppm)), min(1000, int(h * ppm))
        if p['x'] + W > 2048: p['x'] = 0; p['y'] += p['h'] + 4; p['h'] = 0
        if p['y'] + H > 2048: raise RuntimeError('prints full')
        t = Image.new('RGB', (W, H), (235, 228, 210)); draw(ImageDraw.Draw(t), t, W, H); p['im'].paste(t, (p['x'], p['y'])); c = (p['x'] / 2048, 1 - (p['y'] + H) / 2048, (p['x'] + W) / 2048, 1 - p['y'] / 2048); p['x'] += W + 4; p['h'] = max(p['h'], H); return c
    def text(s, lines, bg, fg, font='block', frame=None, pad=0.1):
        """a painter for signs: lines = [(text, relative height)]"""
        def d(g, im, W, H):
            g.rectangle((0, 0, W, H), fill=bg)
            if frame: g.rectangle((2, 2, W - 3, H - 3), outline=frame, width=max(2, int(H * 0.03)))
            tot = sum(l[1] for l in lines); y = H * pad; hh = H * (1 - 2 * pad)
            for l in lines:
                fs = hh * l[1] / tot; f = s.font(l[2] if len(l) > 2 else font, fs * 0.92)
                while f.getlength(l[0]) > W * 0.9 and fs > 6: fs *= 0.94; f = s.font(l[2] if len(l) > 2 else font, fs * 0.92)
                g.text((W / 2, y + hh * l[1] / tot / 2), l[0], fill=l[3] if len(l) > 3 else fg, font=f, anchor='mm'); y += hh * l[1] / tot
        return d
    def art(s, kind=None):
        R = s.r; kind = kind or R.choice(['land', 'sea', 'port', 'fir'])
        def d(g, im, W, H):
            if kind in ('land', 'fir', 'sea'):
                a, b = R.choice([((150, 170, 180), (220, 205, 175)), ((90, 110, 130), (200, 160, 110)), ((170, 180, 180), (210, 214, 208))])
                for y in range(H): q = y / H; g.line((0, y, W, y), fill=tuple(int(a[i] * (1 - q) + b[i] * q) for i in range(3)))
                if kind == 'sea': g.rectangle((0, H * 0.55, W, H), fill=(52, 78, 90)); g.polygon([(W * 0.4, H * 0.6), (W * 0.62, H * 0.6), (W * 0.58, H * 0.68), (W * 0.44, H * 0.68)], fill=(120, 40, 30)); g.polygon([(W * 0.5, H * 0.3), (W * 0.5, H * 0.58), (W * 0.62, H * 0.58)], fill=(230, 224, 206))
                else:
                    g.polygon([(0, H * 0.6), (W * 0.3, H * 0.28), (W * 0.55, H * 0.55), (W * 0.75, H * 0.35), (W, H * 0.62), (W, H), (0, H)], fill=(84, 100, 104)); g.rectangle((0, H * 0.7, W, H), fill=(72, 82, 48))
                    for _ in range(16): x, h = R.random() * W, R.uniform(0.2, 0.45) * H; g.polygon([(x - h * 0.16, H * 0.86), (x, H * 0.86 - h), (x + h * 0.16, H * 0.86)], fill=(28, 44 + R.randrange(16), 32))
            else:
                bg = R.choice([(62, 52, 44), (50, 58, 64), (92, 80, 64), (70, 66, 56)]); [g.line((0, y, W, y), fill=tuple(int(v * (1.25 - 0.55 * y / H)) for v in bg)) for y in range(H)]
                sk = R.choice([(206, 160, 130), (190, 144, 114), (214, 172, 146), (150, 108, 82)]); hair = R.choice([(52, 38, 28), (30, 26, 24), (120, 88, 52), (150, 144, 138), (92, 48, 28)]); cl = R.choice([(34, 38, 48), (84, 34, 32), (58, 66, 48), (110, 100, 84), (26, 26, 30)]); dk = lambda c, f: tuple(int(v * f) for v in c); cx, cy, rw, rh = W * 0.5, H * 0.43, W * 0.17, H * 0.2; long = R.random() < 0.45
                if long: g.ellipse((cx - rw * 1.45, cy - rh * 1.35, cx + rw * 1.45, cy + rh * 1.75), fill=hair)
                g.polygon([(W * 0.06, H), (W * 0.16, H * 0.8), (cx - rw * 0.7, H * 0.7), (cx + rw * 0.7, H * 0.7), (W * 0.84, H * 0.8), (W * 0.94, H)], fill=cl); g.polygon([(cx - rw * 0.55, cy + rh * 0.7), (cx + rw * 0.55, cy + rh * 0.7), (cx + rw * 0.62, H * 0.74), (cx, H * 0.8), (cx - rw * 0.62, H * 0.74)], fill=dk(sk, 0.72))
                g.ellipse((cx - rw * 1.15, cy - rh * 1.22, cx + rw * 1.15, cy + rh * 0.5), fill=hair); g.ellipse((cx - rw, cy - rh, cx + rw, cy + rh * 1.12), fill=sk); g.pieslice((cx - rw * 1.08, cy - rh * 1.18, cx + rw * 1.08, cy + rh * 0.25), 188, 352, fill=hair)
                g.chord((cx - rw, cy - rh * 0.9, cx + rw, cy + rh * 1.12), 300, 60, fill=dk(sk, 0.84))
                for q in (-1, 1): g.ellipse((cx + q * rw * 0.42 - rw * 0.24, cy - rh * 0.12, cx + q * rw * 0.42 + rw * 0.24, cy + rh * 0.1), fill=dk(sk, 0.6)); g.ellipse((cx + q * rw * 0.42 - rw * 0.11, cy - rh * 0.09, cx + q * rw * 0.42 + rw * 0.11, cy + rh * 0.08), fill=(34, 26, 24)); g.line((cx + q * rw * 0.2, cy - rh * 0.22, cx + q * rw * 0.68, cy - rh * 0.2), fill=dk(hair, 0.9), width=max(1, int(H * 0.012)))
                g.polygon([(cx - rw * 0.06, cy + rh * 0.05), (cx + rw * 0.2, cy + rh * 0.42), (cx - rw * 0.14, cy + rh * 0.42)], fill=dk(sk, 0.8)); g.ellipse((cx - rw * 0.34, cy + rh * 0.58, cx + rw * 0.34, cy + rh * 0.7), fill=dk(sk, 0.55))
            im.paste(im.filter(ImageFilter.GaussianBlur(max(1, W / 220))))
        return d
    def movie(s, i=None):
        """a film poster, 1996 or older"""
        R = s.r; i = R.randrange(8) if i is None else i % 8
        def d(g, im, W, H):
            T = [('LAKE OF TEETH', 'block', (12, 30, 44), (60, 120, 120), (230, 60, 40)), ('NIGHT FERRY', 'serif', (10, 12, 26), (70, 60, 110), (240, 230, 200)), ('PINE COUNTY', 'west', (60, 20, 14), (220, 120, 40), (250, 220, 150)), ('THEY CAME AT 3:12', 'block', (6, 14, 10), (30, 110, 60), (190, 255, 140)), ('LAST TRAIN WEST', 'west', (130, 60, 30), (240, 180, 90), (60, 20, 10)), ('Always October', 'script', (90, 40, 60), (240, 170, 140), (255, 245, 230)), ('IRON HARBOR', 'block', (16, 18, 22), (90, 100, 110), (220, 40, 30)), ('THE HOLLOW MEN', 'serif', (20, 20, 20), (150, 140, 120), (240, 240, 230))][i]
            for y in range(H): q = min(1, y / H * 1.35); g.line((0, y, W, y), fill=tuple(int(T[2][k] * (1 - q) + T[3][k] * q) for k in range(3)))
            r = W * R.uniform(0.18, 0.3); cx, cy = W * R.uniform(0.35, 0.65), H * R.uniform(0.28, 0.42); m = tuple(min(255, int(v * 1.5 + 50)) for v in T[3]); g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=m); bl = tuple(int(v * 0.35) for v in T[2]); base = H * 0.74
            if i in (0, 1, 6): g.rectangle((0, base, W, H), fill=bl); g.polygon([(W * .2, base), (W * .8, base), (W * .72, base + H * .06), (W * .28, base + H * .06)], fill=(8, 8, 10)); g.polygon([(W * .45, base), (W * .45, H * .5), (W * .66, base)], fill=(12, 12, 14)); [g.polygon([(W * (.05 + z * .1), H * .84), (W * (.1 + z * .1), H * .8), (W * (.15 + z * .1), H * .84)], fill=m) for z in range(9)]
            elif i in (2, 3, 7): [g.polygon([(x - hh * .17, base), (x, base - hh), (x + hh * .17, base)], fill=bl) for x, hh in [(R.random() * W, R.uniform(.2, .5) * H) for _ in range(18)]]; g.rectangle((0, base, W, H), fill=bl); g.rectangle((W * .47, base - H * .13, W * .53, base), fill=(6, 6, 6)); g.ellipse((W * .468, base - H * .165, W * .532, base - H * .12), fill=(6, 6, 6))
            else: g.polygon([(0, base), (W * .2, base - H * .14), (W * .45, base - H * .04), (W * .7, base - H * .2), (W, base - H * .02), (W, H), (0, H)], fill=bl); [g.ellipse((W * (.42 + z * .1), base - H * .17, W * (.5 + z * .1), base - H * .11), fill=(20, 10, 10)) for z in (0, 1)]; [g.polygon([(W * (.4 + z * .1), base), (W * (.43 + z * .1), base - H * .11), (W * (.49 + z * .1), base - H * .11), (W * (.52 + z * .1), base)], fill=(20, 10, 10)) for z in (0, 1)]
            fs = H * 0.13; f = s.font(T[1], fs)
            while f.getlength(T[0]) > W * 0.9 and fs > 6: fs *= 0.94; f = s.font(T[1], fs)
            g.text((W / 2, H * R.choice([0.1, 0.84])), T[0], fill=T[4], font=f, anchor='mm'); [g.rectangle((W * .18, H * (.925 + z * .022), W * .82, H * (.932 + z * .022)), fill=tuple(int(v * .6) for v in T[4])) for z in range(3)]
        return d
    def poster(s, u, y, w, h, draw, off=0.012, frame=None, fw=0.03, glow=None):
        """a w x h picture centred at (u, y) on the wall behind w = 0"""
        c = s.picture(w, h, draw); m = 'prints' if glow is None else f'printglow{glow}'
        s.box(m, u - w / 2, u + w / 2, y - h / 2, y + h / 2, 0, off, uv=c)
        if frame:
            for a in ((u - w / 2 - fw, u - w / 2, y - h / 2 - fw, y + h / 2 + fw), (u + w / 2, u + w / 2 + fw, y - h / 2 - fw, y + h / 2 + fw), (u - w / 2, u + w / 2, y + h / 2, y + h / 2 + fw), (u - w / 2, u + w / 2, y - h / 2 - fw, y - h / 2)): s.box('gloss', *a, 0, off + 0.02, frame)

    # ---------- shell ----------
    def shell(s, W, H, D, floor=('parquet', '#ffffff'), wall=('plaster', '#d8cfb8'), ceil=('ceil', '#ffffff'), wains=None, base='#5a4632', crown=None, tin=False, back=None):
        s.W, s.H, s.D = W, H, D
        s.box(floor[0], -0.6, W + 0.6, -0.05, 0, -(D + 0.1), 0.6, floor[1], faces='t'); s.box(ceil[0], 0, W, H, H + 0.05, -(D + 0.1), 0.05, ceil[1], faces='d')
        for f in ('back', 'left', 'right'):
            m = back if f == 'back' and back else wall
            with s.wall(f) as L:
                s.quad(m[0], [(-L / 2, 0, 0), (L / 2, 0, 0), (L / 2, H, 0), (-L / 2, H, 0)], lin(m[1]), [(0, 0), (L, 0), (L, H), (0, H)])
                if wains:
                    h, c = wains; s.box('gloss2', -L / 2, L / 2, 0, h, 0, 0.02, c); s.box('gloss2', -L / 2, L / 2, h, h + 0.05, 0, 0.045, c); n = max(1, int(L / 0.7))
                    for i in range(n): a = -L / 2 + (i + 0.5) * L / n; s.box('gloss2', a - L / n / 2 + 0.07, a + L / n / 2 - 0.07, 0.2, h - 0.08, 0.02, 0.032, c)
                s.box('gloss2', -L / 2, L / 2, 0, 0.13, 0, 0.03, base)
                if crown: s.box('gloss2', -L / 2, L / 2, H - 0.14, H, 0, 0.07, crown); s.box('gloss2', -L / 2, L / 2, H - 0.07, H, 0, 0.14, crown)
        if tin:
            n, m = int(W / 0.62), int(D / 0.62)
            for i in range(n):
                for j in range(m): a, b = (i + 0.5) * W / n, (j + 0.5) * D / m; s.box('gloss2', a - 0.24, a + 0.24, H - 0.025, H, -b - 0.24, -b + 0.24, ceil[1], faces='dlrfb')
    def wall(s, f):
        """frame on a wall: u = 0 in its middle, u to the right when you face it"""
        return _At(s, s.W / 2, 0, s.D, 0, s.W) if f == 'back' else _At(s, 0, 0, s.D / 2, math.pi / 2, s.D) if f == 'left' else _At(s, s.W, 0, s.D / 2, -math.pi / 2, s.D)

    # ---------- light ----------
    def tube(s, x, z, L=1.2, along='x', e=9, col='#eef4ff', y=None, housing='#d8d8d2'):
        y = s.H - 0.02 if y is None else y; a, b = (L / 2, 0.14) if along == 'x' else (0.14, L / 2)
        with s.at(x, z): s.box('gloss2', -a, a, y - 0.05, y, -b, b, housing); s.box(f'emit{e}', -a + 0.03, a - 0.03, y - 0.075, y - 0.05, -b + 0.03, b - 0.03, col)
        if y < s.H - 0.1:
            for k in (-1, 1): s.rod('metal', (x + k * a * 0.8, y, -z), (x + k * a * 0.8, s.H, -z), 0.006, '#888888')
    def tubes(s, nx, nz, L=1.2, along='x', e=9, col='#eef4ff', y=None, z0=1.0):
        for i in range(nx):
            for j in range(nz): s.tube((i + 0.5) * s.W / nx, z0 + (j + 0.5) * (s.D - z0) / nz, L, along, e, col, y)
    def globe(s, x, z, y=2.75, r=0.15, e=14, col='#ffd9a0', rod='#4a3a22'):
        with s.at(x, z): s.ball(f'emit{e}', 0, y, 0, r, col); s.cyl('metal', 0, y + r * 0.8, y + r + 0.06, 0, r * 0.45, r * 0.3, rod); s.rod('metal', (0, y + r, 0), (0, s.H, 0), 0.009, rod); s.cyl('metal', 0, s.H - 0.04, s.H, 0, 0.07, 0.07, rod)
    def globes(s, nx, nz, z0=0.9, **k):
        for i in range(nx):
            for j in range(nz): s.globe((i + 0.5) * s.W / nx, z0 + (j + 0.5) * (s.D - z0) / nz, **k)
    def cone(s, x, z, y=2.3, r=0.24, col='#22382c', e=26, lc='#ffd090'):
        with s.at(x, z): s.cyl('gloss', 0, y, y + 0.2, 0, r, 0.05, col, n=20, caps=False); s.ball(f'emit{e}', 0, y + 0.05, 0, 0.055, lc); s.rod('metal', (0, y + 0.2, 0), (0, s.H, 0), 0.008, '#222222')
    def lamp(s, u, y, w, h=0.55, col='#e8d8b0', e=5, base='#6a4a2a', r=0.17):
        s.cyl('gloss', u, y, y + 0.03, w, 0.08, 0.08, base); s.cyl('gloss', u, y + 0.03, y + h * 0.55, w, 0.045, 0.02, base); s.cyl(f'shade{e}', u, y + h * 0.55, y + h, w, r, r * 0.68, col, n=18, caps=False); s.ball('emit20', u, y + h * 0.72, w, 0.035, '#ffcf90')
    def floorlamp(s, u, w, col='#e8d8b0', e=5): s.cyl('metal', u, 0, 0.03, w, 0.14, 0.14, '#5a4420'); s.rod('metal', (u, 0.03, w), (u, 1.45, w), 0.012, '#5a4420'); s.cyl(f'shade{e}', u, 1.35, 1.7, w, 0.22, 0.13, col, n=18, caps=False); s.ball('emit20', u, 1.5, w, 0.04, '#ffcf90')
    def neon(s, u, y, w, h, text, col, font='script', e=6):
        """glowing tube lettering"""
        def d(g, im, W, H):
            g.rectangle((0, 0, W, H), fill=(6, 6, 7)); f = s.font(font, H * 0.8); fs = H * 0.8
            while f.getlength(text) > W * 0.92: fs *= 0.95; f = s.font(font, fs)
            c = tuple(int(col.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)); g.text((W / 2, H / 2), text, fill=(6, 6, 7), font=f, anchor='mm', stroke_width=max(1, int(H * 0.03)), stroke_fill=c)
        s.poster(u, y, w, h, d, 0.03, glow=e)

    # ---------- goods on shelves ----------
    def goods(s, u0, u1, y, w1, depth, kind, top=0.4, fill=0.94):
        R = s.r; u = u0
        while u < u1 - 0.03:
            if R.random() > fill: u += R.uniform(0.08, 0.3); continue
            k = kind if isinstance(kind, str) else R.choice(kind); left = u1 - u
            if k == 'box': w, h = R.uniform(0.09, 0.2), min(top * 0.95, R.uniform(0.16, 0.32)); n = R.randrange(1, 5); c = s.label_cell('box'); [s.box('labels', u + i * w, u + (i + 1) * w - 0.004, y, y + h, w1 - R.uniform(0.03, 0.06) - 0.2, w1 - 0.02 - R.random() * 0.02, uv=c) for i in range(n) if (i + 1) * w < left]; u += n * w + 0.01
            elif k == 'can':
                rr, n = R.uniform(0.034, 0.052), R.randrange(2, 7); h = min(top * 0.9, rr * R.uniform(2.1, 2.9)); c = s.label_cell('can')
                for i in range(n):
                    if (i + 1) * rr * 2.1 > left: break
                    for lv in range(1 + (h * 2.1 < top and R.random() < 0.7)): s.cyl('labels', u + rr + i * rr * 2.1, y + lv * h, y + (lv + 1) * h - 0.004, w1 - rr - 0.02, rr, uv=c, n=10)
                u += n * rr * 2.1 + 0.01
            elif k == 'bottle':
                c, n, rr, h = R.choice(['#3a1c0c', '#1c3a20', '#5a3010', '#a08a5a', '#7a1a14', '#c8c4b0', '#2a4a5a', '#b06a1c', '#d8b25a']), R.randrange(1, 5), R.uniform(0.032, 0.045), min(top * 0.95, R.uniform(0.24, 0.33)); lb = s.label_cell('box')
                for i in range(n):
                    if (i + 1) * rr * 2.2 > left: break
                    a = u + rr + i * rr * 2.2; s.cyl('bottle', a, y, y + h * 0.62, w1 - rr - 0.02, rr, None, c, n=10); s.cyl('bottle', a, y + h * 0.62, y + h * 0.75, w1 - rr - 0.02, rr, rr * 0.36, c, n=10, caps=False); s.cyl('bottle', a, y + h * 0.75, y + h, w1 - rr - 0.02, rr * 0.36, rr * 0.34, c, n=8); s.box('labels', a - rr * 0.72, a + rr * 0.72, y + h * 0.16, y + h * 0.48, w1 - 0.03, w1 - 0.015, uv=lb)
                u += n * rr * 2.2 + 0.01
            elif k == 'jar': rr, h = R.uniform(0.04, 0.06), min(top * 0.9, R.uniform(0.12, 0.2)); c = R.choice(['#8a2a1a', '#c08a3a', '#6a7a2a', '#d8c8a0', '#7a3a5a', '#3a2a1a']); s.cyl('bottle', u + rr, y, y + h * 0.85, w1 - rr - 0.02, rr, None, c, n=10); s.cyl('gloss', u + rr, y + h * 0.85, y + h, w1 - rr - 0.02, rr * 0.9, None, R.choice(['#c8b060', '#a8281e', '#d8d8d0']), n=10); u += rr * 2.15
            elif k == 'book': w, h = R.uniform(0.018, 0.05), min(top * 0.96, R.uniform(0.19, 0.29)); s.box('labels', u, u + w - 0.001, y, y + h, w1 - 0.2, w1 - R.uniform(0.02, 0.05), uv=s.label_cell('spine')); u += w
            elif k == 'vhs': w = 0.112; s.box('labels', u, u + w - 0.006, y + 0.01, y + min(top * 0.95, 0.2), w1 - 0.06, w1 - 0.03, uv=s.label_cell('vhs')); u += w
            elif k == 'vhsspine': w = 0.028; s.box('labels', u, u + w - 0.002, y, y + min(top * 0.95, 0.19), w1 - 0.13, w1 - 0.02, uv=s.label_cell('spine')); u += w
            elif k == 'mag': w = 0.215; s.box('labels', u, u + w - 0.015, y + 0.01, y + min(top * 0.95, 0.28), w1 - 0.05, w1 - 0.03, uv=s.label_cell('mag')); u += w
            elif k == 'record': s.box('labels', u, u + 0.31, y, y + min(top * 0.95, 0.31), w1 - 0.05, w1 - 0.03, uv=s.label_cell(R.choice(['vhs', 'mag', 'box']))); u += 0.325
            elif k == 'parcel': w, h = R.uniform(0.2, 0.42), min(top * 0.92, R.uniform(0.14, 0.34)); s.box('matte', u, u + w - 0.01, y, y + h, w1 - 0.32, w1 - R.uniform(0.02, 0.08), '#a07c50', shade=0.35); s.box('labels', u + w * 0.25, u + w * 0.7, y + h * 0.25, y + h * 0.75, w1 - 0.03, w1 - 0.015, uv=s.label_cell('box')) if R.random() < 0.6 else None; u += w
            elif k == 'cloth':
                w = R.uniform(0.24, 0.36); c = s.label_cell('cloth'); h = 0
                for i in range(R.randrange(2, 7)):
                    t = R.uniform(0.03, 0.055)
                    if h + t > top * 0.92: break
                    s.box('labels', u + R.uniform(0, 0.01), u + w - R.uniform(0.01, 0.03), y + h, y + h + t - 0.004, w1 - 0.3, w1 - R.uniform(0.02, 0.04), uv=s.label_cell('cloth') if R.random() < 0.6 else c); h += t
                u += w + 0.02
            elif k == 'bolt': w = R.uniform(0.1, 0.16); s.box('labels', u, u + w - 0.012, y, y + min(top * 0.97, R.uniform(0.6, 0.95)), w1 - 0.24, w1 - R.uniform(0.02, 0.07), uv=s.label_cell('cloth')); u += w
            elif k == 'yarn': rr = R.uniform(0.045, 0.06); c = R.choice(['#b03a3a', '#3a5a9a', '#d8c090', '#5a8a4a', '#8a4a8a', '#e0a03a', '#e8e0d0', '#3a8a8a', '#d86a8a']); [s.ball('matte', u + rr + i * rr * 2, y + rr + j * rr * 1.7, w1 - rr - 0.03, rr, c, n=8, shade=0.2) for i in range(3) for j in range(2) if (j + 1) * rr * 2 < top]; u += rr * 6.1
            elif k == 'paint': rr = 0.082; c = R.choice(['#c8c8c4', '#b8b8b2']); lb = s.label_cell('can'); [s.cyl('labels', u + rr, y + j * 0.19, y + j * 0.19 + 0.185, w1 - rr - 0.02, rr, uv=lb, n=12) for j in range(2) if (j + 1) * 0.19 < top]; u += rr * 2.08
            elif k == 'boot':
                c = R.choice(['#4a2c18', '#2a1a12', '#7a4a26', '#1a1a1a', '#8a6a3a'])
                for i in (0, 1): a = u + 0.055 + i * 0.12; s.cyl('gloss2', a, y + 0.06, y + min(top * 0.95, 0.34), w1 - 0.2, 0.05, 0.062, c, n=10); s.box('gloss2', a - 0.045, a + 0.045, y, y + 0.08, w1 - 0.25, w1 - 0.02, c)
                u += 0.28
            elif k == 'hat': c = R.choice(['#c8b088', '#2a2018', '#6a4a2c', '#e0d8c8', '#3a3a3a']); s.cyl('matte', u + 0.16, y, y + 0.012, w1 - 0.17, 0.165, 0.17, c, n=18); s.cyl('matte', u + 0.16, y + 0.012, y + 0.13, w1 - 0.17, 0.09, 0.075, c, n=14); s.cyl('matte', u + 0.16, y + 0.014, y + 0.03, w1 - 0.17, 0.093, 0.092, '#1a1410', n=14); u += 0.36
            elif k == 'toy':
                m = R.randrange(4)
                if m == 0: rr = R.uniform(0.07, 0.12); s.ball('gloss', u + rr, y + rr, w1 - rr - 0.03, rr, R.choice(['#c8281e', '#2a5ac0', '#e0b020', '#3a9a4a'])); u += rr * 2.1
                elif m == 1: c = R.choice(['#8a5a30', '#c89a6a', '#5a3a24', '#d8d0c0']); s.ball('matte', u + 0.09, y + 0.09, w1 - 0.12, 0.09, c); s.ball('matte', u + 0.09, y + 0.22, w1 - 0.11, 0.065, c); [s.ball('matte', u + 0.09 + q * 0.05, y + 0.28, w1 - 0.11, 0.025, c, n=6) for q in (-1, 1)]; u += 0.2
                else: w, h = R.uniform(0.2, 0.36), min(top * 0.9, R.uniform(0.16, 0.3)); s.box('labels', u, u + w - 0.01, y, y + h, w1 - 0.16, w1 - 0.02, uv=s.label_cell('box')); u += w
            elif k == 'jug': c = R.choice(['#d8d8d8', '#2a5ab0', '#c82a20', '#e8b020', '#1a1a1a', '#3a8a4a']); s.box('gloss', u, u + 0.12, y, y + min(top * 0.9, 0.24), w1 - 0.1, w1 - 0.02, c); s.cyl('gloss', u + 0.09, y + min(top * 0.9, 0.24), y + min(top * 0.95, 0.27), w1 - 0.06, 0.018, None, '#1a1a1a', n=8); s.box('labels', u + 0.01, u + 0.11, y + 0.05, y + 0.17, w1 - 0.02, w1 - 0.014, uv=s.label_cell('box')); u += 0.135
            else: raise KeyError(k)
    def shelf(s, L, H=2.2, D=0.36, rows=5, kind='box', col='#6a4a2e', mat='wood', y0=0.12, fill=0.94, back=True, posts=1.2, lip=None):
        g = (H - y0) / rows
        if back: s.box(mat, -L / 2, L / 2, 0, H, 0, 0.02, col)
        n = max(1, round(L / posts)) if posts else 1
        for i in range(n + 1): a = -L / 2 + i * L / n; s.box(mat, a - 0.015, a + 0.015, 0, H, 0, D, col)
        for i in range(rows + 1):
            y = y0 + i * g; s.box(mat, -L / 2, L / 2, y - 0.025, y, 0, D, col)
            if lip and i < rows: s.box('gloss', -L / 2, L / 2, y - 0.035, y + 0.008, D, D + 0.008, lip)
            if i < rows:
                k = kind[i % len(kind)] if isinstance(kind, list) else kind
                if k:
                    for j in range(n): s.goods(-L / 2 + j * L / n + 0.03, -L / 2 + (j + 1) * L / n - 0.03, y, D, D, k, g - 0.03, fill)
        s.box(mat, -L / 2, L / 2, 0, y0 - 0.02, 0, D - 0.03, col)
    def gondola(s, L, H=1.45, D=0.38, rows=4, kind='box', col='#c8c4b8', mat='gloss2', lip=None, kind2=None):
        s.shelf(L, H, D, rows, kind, col, mat, lip=lip); x, y, z, a = s.stack[-1]; s.stack.append((x, y, z, a + math.pi)); s.shelf(L, H, D, rows, kind2 or kind, col, mat, lip=lip); s.stack.pop()
    def counter(s, L, H=0.96, D=0.6, col='#6a4428', top='#3a2a1c', mat='wood', style='panel', glass=False, kind='box'):
        if glass:
            s.box('gloss2', -L / 2, L / 2, 0, 0.3, 0, D, col); s.box('gloss2', -L / 2, L / 2, H - 0.03, H, 0, D, '#c8c8c0'); s.box('glass', -L / 2, L / 2, 0.3, H - 0.03, D - 0.012, D - 0.006, '#dfe8e6'); s.box('gloss2', -L / 2, L / 2, 0.3, H - 0.03, 0, 0.02, '#d8d2c0')
            for y in (0.31, 0.6): s.box('gloss', -L / 2 + 0.02, L / 2 - 0.02, y, y + 0.012, 0.03, D - 0.06, '#c8d0cc'); s.goods(-L / 2 + 0.05, L / 2 - 0.05, y + 0.012, D - 0.1, D, kind, 0.26, 0.85)
            for a in (-L / 2, L / 2 - 0.02): s.box('metal', a, a + 0.02, 0.3, H, D - 0.03, D, '#b0b0a8')
        else:
            s.box('gloss2', -L / 2 + 0.03, L / 2 - 0.03, 0, 0.1, 0.05, D - 0.07, '#1c1814'); s.box(mat, -L / 2, L / 2, 0.1, H - 0.04, 0, D - 0.04, col); s.box('gloss', -L / 2 - 0.03, L / 2 + 0.03, H - 0.045, H, -0.02, D + 0.03, top)
            if style == 'panel':
                n = max(1, round(L / 0.75))
                for i in range(n): a = -L / 2 + (i + 0.5) * L / n; q = L / n / 2 - 0.07; s.box(mat, a - q, a + q, 0.22, H - 0.16, D - 0.04, D - 0.022, col); s.box(mat, a - q + 0.05, a + q - 0.05, 0.27, H - 0.21, D - 0.022, D - 0.012, col)
            elif style == 'board': [s.box(mat, -L / 2 + i * 0.12, -L / 2 + i * 0.12 + 0.112, 0.1, H - 0.05, D - 0.04, D - 0.028, col, shade=0.25) for i in range(int(L / 0.12))]
    def register(s, u, y, w, col='#3a3a38'): s.box('gloss2', u - 0.2, u + 0.2, y, y + 0.14, w - 0.2, w + 0.2, col); s.box('gloss2', u - 0.18, u + 0.18, y + 0.14, y + 0.3, w - 0.2, w - 0.05, col); s.box('emit1', u - 0.12, u + 0.12, y + 0.2, y + 0.27, w - 0.055, w - 0.045, '#50e090'); [s.box('gloss', u - 0.15 + i * 0.045, u - 0.12 + i * 0.045, y + 0.14, y + 0.155, w - 0.02 + j * 0.045, w + 0.01 + j * 0.045, s.r.choice(['#e8e4d8', '#c8c4b8', '#a83028'])) for i in range(7) for j in range(4)]
    def clutter(s, u0, u1, y, w0, w1, n=6):
        R = s.r
        for _ in range(n):
            u, w, k = R.uniform(u0, u1), R.uniform(w0, w1), R.randrange(7)
            if k < 2: [s.box('matte', u - 0.105 + R.uniform(-0.01, 0.01), u + 0.105, y + i * 0.004, y + 0.004 + i * 0.004, w - 0.14, w + 0.14, '#e8e2d0') for i in range(R.randrange(1, 9))]
            elif k == 2: s.cyl('gloss', u, y, y + 0.095, w, 0.04, None, R.choice(['#e8e0d0', '#2a4a7a', '#7a2a20', '#1a1a1a']), n=12)
            elif k == 3: s.box('gloss2', u - 0.09, u + 0.09, y, y + 0.07, w - 0.11, w + 0.09, R.choice(['#1e1e1e', '#c8bfa8', '#7a1e18'])); s.box('gloss2', u - 0.11, u + 0.11, y + 0.08, y + 0.115, w - 0.09, w - 0.04, '#1a1a1a')
            elif k == 4: s.box('labels', u - 0.08, u + 0.08, y, y + 0.05, w - 0.11, w + 0.11, uv=s.label_cell('spine'))
            elif k == 5: s.cyl('gloss2', u, y, y + 0.1, w, 0.035, None, '#5a3a20', n=10); [s.rod('gloss', (u, y + 0.05, w), (u + R.uniform(-0.03, 0.03), y + 0.19, w + R.uniform(-0.03, 0.03)), 0.004, R.choice(['#d8b030', '#a03020', '#2a4a8a'])) for _ in range(4)]
            else: s.box('labels', u - 0.06, u + 0.06, y, y + 0.17, w - 0.02, w + 0.02, uv=s.label_cell('box'))
    def tv(s, u, y, w, size=0.5, on=None, col='#2c2620', antenna=False):
        W, H, D = size, size * 0.78, size * 0.75; s.box('gloss2', u - W / 2, u + W / 2, y, y + H, w - D / 2, w + D / 2, col); m = 'gloss' if on is None else 'emit3'; sw = W * 0.74
        s.box('gloss', u - W / 2 + 0.02, u - W / 2 + 0.04 + sw, y + 0.03, y + H - 0.03, w + D / 2, w + D / 2 + 0.008, '#0c0c0d')
        if on is None: s.box('gloss', u - W / 2 + 0.035, u - W / 2 + 0.02 + sw, y + 0.05, y + H - 0.05, w + D / 2 + 0.008, w + D / 2 + 0.014, '#1c2422')
        else: s.box('printglow3', u - W / 2 + 0.035, u - W / 2 + 0.02 + sw, y + 0.05, y + H - 0.05, w + D / 2 + 0.008, w + D / 2 + 0.014, uv=s.picture(0.36, 0.27, s.screen(on)))
        for i in range(2): s.cyl('gloss', u + W / 2 - W * 0.09, w + D / 2, w + D / 2 + 0.02, y + H * (0.72 - i * 0.2), 0.022 * size / 0.5, None, '#a8a090', n=10, axis='w')
        if antenna: [s.rod('metal', (u, y + H, w), (u + q * 0.2, y + H + 0.36, w), 0.004, '#c8c8c8') for q in (-1, 1)]
    def screen(s, k):
        R = s.r
        def d(g, im, W, H):
            if k == 'static': px = np.random.default_rng(R.randrange(9999)).integers(20, 230, (H, W, 1), dtype=np.uint8).repeat(3, 2); im.paste(Image.fromarray(px))
            elif k == 'news': g.rectangle((0, 0, W, H), fill=(40, 70, 130)); g.ellipse((W * 0.36, H * 0.2, W * 0.6, H * 0.6), fill=(214, 164, 130)); g.rectangle((W * 0.24, H * 0.6, W * 0.72, H), fill=(40, 40, 56)); g.rectangle((0, H * 0.8, W, H * 0.92), fill=(190, 30, 30))
            elif k == 'fish': g.rectangle((0, 0, W, H), fill=(130, 170, 190)); g.rectangle((0, H * 0.55, W, H), fill=(40, 90, 110)); g.polygon([(W * 0.2, H * 0.62), (W * 0.7, H * 0.62), (W * 0.62, H * 0.76), (W * 0.28, H * 0.76)], fill=(150, 60, 40))
            else: [g.rectangle((W * i / 7, 0, W * (i + 1) / 7, H), fill=c) for i, c in enumerate([(200, 200, 200), (200, 200, 40), (40, 200, 200), (40, 200, 40), (200, 40, 200), (200, 40, 40), (40, 40, 200)])]
        return d

    # ---------- furniture ----------
    def model(s, name, u=0, w=0, turn=0, y=0, k=1.0): x0, y0, z0, a = s.stack[-1]; X, Y, Z = s.P(u, y, w); s.placed.append((name, X, Y, Z, a + math.radians(turn), k))
    def table(s, L=1.2, D=0.75, H=0.75, col='#7a5230', cloth=None, legs=0.05):
        s.box('gloss2' if not cloth else 'labels', -L / 2, L / 2, H - 0.03, H, -D / 2, D / 2, col if not cloth else '#ffffff', uv=None if not cloth else cloth)
        if cloth: s.box('labels', -L / 2 - 0.005, L / 2 + 0.005, H - 0.2, H + 0.004, -D / 2 - 0.005, D / 2 + 0.005, uv=cloth, faces='fblr'); s.quad('labels', [(-L / 2, H + 0.004, D / 2), (L / 2, H + 0.004, D / 2), (L / 2, H + 0.004, -D / 2), (-L / 2, H + 0.004, -D / 2)], (1, 1, 1), [(cloth[0], cloth[1]), (cloth[2], cloth[1]), (cloth[2], cloth[3]), (cloth[0], cloth[3])])
        for a in (-1, 1):
            for b in (-1, 1): s.box('gloss2', a * (L / 2 - 0.05) - legs / 2, a * (L / 2 - 0.05) + legs / 2, 0, H - 0.03, b * (D / 2 - 0.05) - legs / 2, b * (D / 2 - 0.05) + legs / 2, col)
    def desk(s, L=1.5, D=0.75, col='#6a4a2c', what='type', lamp=True, chair=True):
        H = 0.75; s.box('gloss2', -L / 2, L / 2, H - 0.035, H, -D / 2, D / 2, col); s.box('gloss2', -L / 2 + 0.02, L / 2 - 0.02, 0.2, H - 0.035, D / 2 - 0.06, D / 2 - 0.03, col)
        for a in (-1, 1): s.box('gloss2', a * (L / 2 - 0.22) - 0.2, a * (L / 2 - 0.22) + 0.2, 0.05, H - 0.035, -D / 2 + 0.03, D / 2 - 0.02, col)
        if what == 'type': s.box('gloss2', -0.2, 0.2, H, H + 0.1, -0.14, 0.2, '#3a4a48'); s.cyl('gloss2', H + 0.14, -0.21, 0.21, 0.1, 0.03, None, '#1a1a1a', axis='u'); s.box('matte', -0.1, 0.1, H + 0.14, H + 0.32, 0.1, 0.105, '#eeeade')
        elif what == 'pc': s.box('gloss2', -0.2, 0.2, H, H + 0.12, -0.2, 0.22, '#cfc8b4'); s.box('gloss2', -0.18, 0.18, H + 0.12, H + 0.44, -0.16, 0.2, '#d4cdb8'); s.box('emit1', -0.14, 0.14, H + 0.17, H + 0.4, -0.168, -0.16, '#2a6a8a')
        s.clutter(-L / 2 + 0.15, L / 2 - 0.15, H, -D / 2 + 0.1, D / 2 - 0.12, 5)
        if lamp: s.box('gloss2', L / 2 - 0.36, L / 2 - 0.16, H, H + 0.02, -0.05, 0.1, '#5a4a20'); s.rod('metal', (L / 2 - 0.26, H, 0.02), (L / 2 - 0.26, H + 0.34, 0.02), 0.008, '#8a7430'); s.cyl('shade8', L / 2 - 0.26, H + 0.32, H + 0.42, 0.02, 0.1, 0.06, '#2a7a4a', n=14, caps=False); s.ball('emit20', L / 2 - 0.26, H + 0.33, 0.02, 0.03, '#ffd9a0')
        if chair: s.swivel(0, -D / 2 - 0.35, 180)
    def swivel(s, u, w, turn=0, col='#4a2a20'):
        x, y, z = s.P(u, 0, w); a = s.stack[-1][3]
        with _At(s, x, z, y, a + math.radians(turn)): s.cyl('metal', 0, 0.05, 0.42, 0, 0.03, None, '#5a5a58', n=8); [s.rod('metal', (0, 0.09, 0), (0.26 * math.cos(i * math.tau / 5), 0.04, 0.26 * math.sin(i * math.tau / 5)), 0.018, '#5a5a58') for i in range(5)]; s.box('gloss2', -0.23, 0.23, 0.42, 0.5, -0.22, 0.24, col); s.box('gloss2', -0.21, 0.21, 0.58, 0.98, -0.25, -0.19, col); s.box('metal', -0.03, 0.03, 0.46, 0.62, -0.27, -0.25, '#5a5a58')
    def cabinet(s, u, w=0, n=1, H=1.32, col='#6a6e68', drawers=4):
        for i in range(n):
            a = u + i * 0.47; s.box('gloss2', a, a + 0.46, 0, H, w, w + 0.62, col)
            for j in range(drawers): h = (H - 0.06) / drawers; y = 0.03 + j * h; s.box('gloss2', a + 0.02, a + 0.44, y + 0.01, y + h - 0.01, w + 0.62, w + 0.635, col); s.box('metal', a + 0.17, a + 0.29, y + h * 0.62, y + h * 0.7, w + 0.635, w + 0.655, '#c0c0b8'); s.box('matte', a + 0.18, a + 0.28, y + h * 0.75, y + h * 0.88, w + 0.635, w + 0.638, '#eae4d0')
    def door(s, u, col='#6a4a30', H=2.05, W=0.85, trim='#e0d8c4', sign=None):
        s.box('gloss2', u - W / 2 - 0.09, u + W / 2 + 0.09, 0, H + 0.09, 0, 0.04, trim); s.box('gloss2', u - W / 2, u + W / 2, 0.01, H, 0.04, 0.05, col)
        for a, b in ((0.18, 0.8), (0.98, 1.86)):
            for q in (-1, 1): s.box('gloss2', u + q * W * 0.23 - W * 0.17, u + q * W * 0.23 + W * 0.17, a, b, 0.05, 0.06, col)
        s.ball('metal', u + W / 2 - 0.08, 0.98, 0.08, 0.03, '#b89a50')
        if sign: s.poster(u, H + 0.28, 0.6, 0.2, s.text([(sign, 1)], (250, 250, 240), (190, 30, 24)), 0.05, glow=1)
    def crate(s, u, w, y=0, W=0.5, H=0.3, D=0.35, col='#a08050'):
        for a in (-W / 2, W / 2 - 0.02): s.box('wood', u + a, u + a + 0.02, y, y + H, w - D / 2, w + D / 2, col, shade=0.2)
        for i in range(3):
            for b in (-D / 2, D / 2 - 0.015): s.box('wood', u - W / 2, u + W / 2, y + i * H / 3 + 0.01, y + (i + 1) * H / 3 - 0.012, w + b, w + b + 0.015, col, shade=0.3)
        s.box('wood', u - W / 2, u + W / 2, y, y + 0.015, w - D / 2, w + D / 2, col)
    def pumpkin(s, u, y, w, r=0.16, face=False):
        for i in range(9): a = i / 9 * math.tau; s.ball('gloss2', u + math.cos(a) * r * 0.42, y + r * 0.78, w + math.sin(a) * r * 0.42, r * 0.62, '#d0661a', sy=1.22, n=8, shade=0.12)
        s.cyl('matte', u, y + r * 1.4, y + r * 1.85, w, r * 0.13, r * 0.08, '#5a5a2a', n=7)
        if face:
            for q in (-1, 1): s.box('emit6', u + q * r * 0.36 - r * 0.14, u + q * r * 0.36 + r * 0.14, y + r * 0.92, y + r * 1.16, w + r * 0.9, w + r * 1.0, '#ffb040')
            s.box('emit6', u - r * 0.45, u + r * 0.45, y + r * 0.42, y + r * 0.6, w + r * 0.92, w + r * 1.03, '#ffb040')
    def flowers(s, u, y, w, n=14, r=0.13, h=0.42, cols=None, pot='#8a8a84'):
        R = s.r; s.cyl('gloss2', u, y, y + 0.24, w, 0.09, 0.12, pot, n=12); c = R.choice(cols or ['#c82a3a', '#e8b020', '#e8e4d8', '#c05ac0', '#e87a9a', '#e0702a', '#7a5ac0'])
        for _ in range(n): a, q = R.random() * math.tau, R.random() ** 0.5 * r; X, Z, Y = u + math.cos(a) * q, w + math.sin(a) * q, y + h * R.uniform(0.72, 1.05); s.rod('matte', (u + math.cos(a) * q * 0.4, y + 0.2, w + math.sin(a) * q * 0.4), (X, Y, Z), 0.004, '#3a6a2a', n=4); s.ball('matte', X, Y, Z, R.uniform(0.022, 0.042), c, sy=0.7, n=7, shade=0.35); s.ball('matte', u + math.cos(a + 1) * q * 0.9, y + h * R.uniform(0.5, 0.75), w + math.sin(a + 1) * q * 0.9, 0.04, '#2f5a26', sy=0.35, n=6, shade=0.4)
    def fern(s, u, y, w, r=0.4, n=22, col='#3a6a2c'):
        R = s.r
        for _ in range(n):
            a, L = R.random() * math.tau, r * R.uniform(0.6, 1.1); p = None; hh = R.uniform(0.25, 0.7) * r
            for k in range(6): t = k / 5; q = (u + math.cos(a) * L * t, y + hh * math.sin(t * 2.4) * 1.1, w + math.sin(a) * L * t); (s.quad('matte', [(p[0] - math.sin(a) * 0.022, p[1], p[2] + math.cos(a) * 0.022), (p[0] + math.sin(a) * 0.022, p[1], p[2] - math.cos(a) * 0.022), (q[0] + math.sin(a) * 0.02, q[1], q[2] - math.cos(a) * 0.02), (q[0] - math.sin(a) * 0.02, q[1], q[2] + math.cos(a) * 0.02)], lin(col)) if p else None); p = q
    def curtain(s, u0, u1, y0, y1, w, col='#7a2a24', n=None, amp=0.04):
        n = n or int((u1 - u0) / 0.04); c = lin(col); f = lambda i: (u0 + (u1 - u0) * i / n, w + amp * math.sin(i * 0.9) + amp * 0.4 * math.sin(i * 2.3))
        for i in range(n): a, b = f(i), f(i + 1); s.quad('matte', [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], c)
    def clothesrack(s, L=1.4, kinds=None, H=1.5):
        R = s.r
        for a in (-L / 2, L / 2): s.rod('metal', (a, 0, -0.25), (a, H, 0), 0.012, '#a0a0a0'); s.rod('metal', (a, 0, 0.25), (a, H, 0), 0.012, '#a0a0a0')
        s.rod('metal', (-L / 2, H, 0), (L / 2, H, 0), 0.014, '#b0b0b0'); u = -L / 2 + 0.05
        while u < L / 2 - 0.05: t, h = R.uniform(0.03, 0.06), R.uniform(0.7, 0.95); s.box('labels', u, u + t, H - h - 0.05, H - 0.05, -0.22, 0.22, uv=s.label_cell('cloth')); u += t + R.uniform(0.004, 0.02)
    def mannequin(s, u, w, top=None, skirt=False, y=0):
        c = '#d8c4a8'; t = s.label_cell('cloth') if top is None else s.label_cell('cloth', top); s.cyl('metal', u, y, y + 0.03, w, 0.16, None, '#4a4a48'); s.rod('metal', (u, y, w), (u, y + 0.75, w), 0.015, '#4a4a48')
        s.cyl('labels', u, y + 0.95, y + 1.42, w, 0.145, 0.19, uv=t, n=14); s.cyl('labels', u, y + 1.42, y + 1.5, w, 0.19, 0.07, uv=t, n=14); s.cyl('gloss2', u, y + 1.5, y + 1.58, w, 0.05, None, c); s.ball('gloss2', u, y + 1.69, w, 0.1, c, sy=1.25); [s.rod('labels', (u + q * 0.19, y + 1.42, w), (u + q * 0.25, y + 0.92, w + 0.04), 0.05, '#ffffff', n=8) for q in (-1, 1)]
        s.cyl('labels' if skirt else 'matte', u, y + (0.45 if skirt else 0.35), y + 0.95, w, 0.24 if skirt else 0.15, 0.15, uv=s.label_cell('cloth') if skirt else None, col='#ffffff' if skirt else '#26304a', n=14)
    def stag(s, u, y, c='#7a5836', big=1.0, ant='deer'):
        """a mounted head on the wall behind w = 0"""
        s.cyl('wood', u, 0, 0.04, y, 0.24 * big, None, '#4a2c16', n=20, axis='w'); s.ball('matte', u, y, 0.2 * big, 0.17 * big, c, sy=1.2); s.ball('matte', u, y + 0.12 * big, 0.38 * big, 0.12 * big, c, sy=1.2); s.ball('matte', u, y + 0.04 * big, 0.52 * big, 0.065 * big, c); [s.ball('matte', u + q * 0.15 * big, y + 0.22 * big, 0.32 * big, 0.055 * big, c, sy=0.5, n=6) for q in (-1, 1)]; [s.ball('gloss', u + q * 0.085 * big, y + 0.14 * big, 0.45 * big, 0.016 * big, '#080604', n=6) for q in (-1, 1)]; b = '#d0bc90'
        for q in (-1, 1):
            if ant == 'deer': p = [(u + q * 0.05, y + 0.25, 0.36), (u + q * 0.2, y + 0.42, 0.3), (u + q * 0.34, y + 0.62, 0.36), (u + q * 0.3, y + 0.84, 0.46)]; [s.rod('matte', p[i], p[i + 1], 0.016 - i * 0.003, b) for i in range(3)]; s.rod('matte', p[1], (u + q * 0.12, y + 0.62, 0.42), 0.011, b); s.rod('matte', p[2], (u + q * 0.48, y + 0.76, 0.4), 0.01, b)
            elif ant == 'moose':
                s.rod('matte', (u + q * 0.07, y + 0.28, 0.4), (u + q * 0.34, y + 0.36, 0.34), 0.03, b); s.quad('matte', [(u + q * 0.3, y + 0.28, 0.34), (u + q * 0.72, y + 0.3, 0.3), (u + q * 0.84, y + 0.52, 0.28), (u + q * 0.42, y + 0.56, 0.32)], lin(b)); [s.rod('matte', (u + q * (0.42 + z * 0.1), y + 0.54, 0.31), (u + q * (0.42 + z * 0.13), y + 0.72, 0.33), 0.015, b) for z in range(5)]
    def clock(s, u, y, r=0.16, col='#2a2a28'):
        s.cyl('gloss', u, 0, 0.035, y, r, None, col, n=24, axis='w'); s.cyl('matte', u, 0.035, 0.04, y, r * 0.88, None, '#f0ecdf', n=24, axis='w'); s.rod('gloss', (u, y, 0.045), (u + r * 0.4, y + r * 0.3, 0.045), 0.006, '#111111'); s.rod('gloss', (u, y, 0.045), (u - r * 0.15, y + r * 0.68, 0.045), 0.004, '#111111')
    def display(s, door, kind, y=0.55, D=0.62, cloth='#7a6a54', half=1.5, gap=0.14, top=0.9, extra=None):
        """window platforms either side of the doorway, dressed with goods; extra(i, u0, u1) may add big pieces"""
        for i, (a, b) in enumerate(((0.25, door - half), (door + half, s.W - 0.25))):
            if b - a < 0.6: continue
            with s.at((a + b) / 2, gap + D):
                L = b - a; s.box('gloss2', -L / 2, L / 2, 0, y - 0.03, 0, D, cloth); s.box('wood', -L / 2 - 0.02, L / 2 + 0.02, y - 0.03, y, -0.02, D + 0.02, '#8a6a44')
                if kind: s.goods(-L / 2 + 0.1, L / 2 - 0.1, y, D * 0.62, D, kind, top, 0.8)
                if extra: extra(i, -L / 2, L / 2, y, D)

    # ---------- to Blender ----------
    def build(s, day=1.0, W=None, H=None):
        s.prints['im'].save(s.prints['path']) if s.prints else None; col = bpy.data.collections.new('room'); bpy.context.scene.collection.children.link(col); s.col = col
        for mat, b in s.bins.items():
            me = bpy.data.meshes.new(mat); v = np.array(b['v'], np.float32); n = np.array(b['n'], np.int32); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(v)); me.loops.foreach_set('vertex_index', np.arange(len(v), dtype=np.int32)); me.polygons.add(len(n)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(n)[:-1]]).astype(np.int32))
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array(b['c'], np.float32).ravel()); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', np.array(b['uv'], np.float32).ravel()); me.update(calc_edges=True); me.validate(); me.materials.append(s.material(mat)); col.objects.link(bpy.data.objects.new(mat, me))
        for name, X, Y, Z, a, k in s.placed:
            for o in s._model(name): c = o.copy(); c.matrix_world = Matrix.Translation((X, Y, Z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(k, 4) @ o.matrix_world; col.objects.link(c)
        if day: L = bpy.data.lights.new('day', 'AREA'); L.shape = 'RECTANGLE'; L.size = (W or s.W) * 0.98; L.size_y = (H or s.H) * 0.7; L.energy = 26 * day * L.size * L.size_y / 10; L.color = (0.78, 0.9, 1.0); o = bpy.data.objects.new('day', L); o.location = (s.W / 2, -0.12, s.H * 0.55); o.rotation_euler = (math.radians(98), 0, 0); o.visible_camera = False; o.visible_glossy = False; col.objects.link(o)
    def _model(s, name):
        if name not in s.cache:
            before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(s.modeldir, name + '.glb')); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update(); meshes = [o for o in new if o.type == 'MESH']
            for o in meshes: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m
            for o in new:
                for c in list(o.users_collection): c.objects.unlink(o)
            s.cache[name] = meshes
        return s.cache[name]
    TEX = {'parquet': ('PolyHaven/rectangular_parquet/rectangular_parquet_diff_1k.jpg', 2.0, 0.35), 'lino': ('PolyHaven/old_linoleum_flooring_01/old_linoleum_flooring_01_diff_1k.jpg', 2.0, 0.4), 'tile': ('PolyHaven/floor_tiles_08/floor_tiles_08_diff_1k.jpg', 2.0, 0.25), 'carpet': ('ambientCG/Carpet011/Carpet011_1K-JPG_Color.jpg', 1.2, 0.98), 'plaster': ('ambientCG/PaintedPlaster004/PaintedPlaster004_1K-JPG_Color.jpg', 2.5, 0.75),
           'paper': ('', 1.1, 0.8), 'paper2': ('', 1.2, 0.8), 'paper3': ('', 0.9, 0.8), 'brick': ('ambientCG/Bricks060/Bricks060_1K-JPG_Color.jpg', 2.0, 0.85), 'ceil': ('ambientCG/OfficeCeiling001/OfficeCeiling001_1K-JPG_Color.jpg', 2.4, 0.9), 'wood': ('ambientCG/Wood048/Wood048_1K-JPG_Color.jpg', 1.2, 0.45), 'fabric': ('ambientCG/Fabric031/Fabric031_1K-JPG_Color.jpg', 0.6, 0.95), 'concrete': ('ambientCG/Concrete034/Concrete034_1K-JPG_Color.jpg', 2.5, 0.8), 'marble': ('ambientCG/Marble012/Marble012_1K-JPG_Color.jpg', 1.6, 0.15), 'whitetile': ('ambientCG/Tiles132A/Tiles132A_1K-JPG_Color.jpg', 1.5, 0.2)}
    def neutral(s, key, p):
        """tintable copy of a scanned texture: its light and dark, most of its colour taken out; wallpapers are drawn here"""
        if key in ('brick', 'marble', 'ceil', 'tile'): return os.path.join(s.texdir, p)
        f = os.path.join(s.work, f'tex_{key}.png')
        if os.path.exists(f): return f
        if key.startswith('paper'):
            R = random.Random(key); N = 512; im = Image.new('L', (N, N), 196); g = ImageDraw.Draw(im); m = {'paper': 0, 'paper2': 1, 'paper3': 2}[key]
            if m == 0:
                for i in range(8): g.rectangle((i * 64, 0, i * 64 + 27, N), fill=178); g.line((i * 64 + 31, 0, i * 64 + 31, N), fill=222, width=2)
                for i in range(8):
                    for j in range(8): x, y = i * 64 + 46, j * 64 + (i % 2) * 32 + 8; [g.ellipse((x + 6 * math.cos(q) - 4, y + 6 * math.sin(q) - 4, x + 6 * math.cos(q) + 4, y + 6 * math.sin(q) + 4), fill=150) for q in [z * math.tau / 5 for z in range(5)]]; g.ellipse((x - 3, y - 3, x + 3, y + 3), fill=236); g.line((x, y + 8, x - 5, y + 20), fill=158, width=2)
            elif m == 1:
                for i in range(4):
                    for j in range(5): x, y = i * 128 + (j % 2) * 64, j * 102.4 + 30; [g.ellipse((x + dx - w, y + dy - h, x + dx + w, y + dy + h), fill=c) for dx, dy, w, h, c in ((0, 0, 24, 38, 172), (0, 0, 15, 26, 214), (0, 0, 7, 14, 168), (-26, 26, 9, 14, 176), (26, 26, 9, 14, 176), (0, -44, 6, 9, 176), (0, 46, 6, 9, 176))]
            else:
                for _ in range(260): x, y, q = R.random() * N, R.random() * N, R.random() * 7; [g.ellipse((x + 5 * math.cos(q + z) - 3, y + 5 * math.sin(q + z) - 3, x + 5 * math.cos(q + z) + 3, y + 5 * math.sin(q + z) + 3), fill=R.choice([150, 166, 226])) for z in (0, 1.26, 2.5, 3.8, 5.0)]
            im.filter(ImageFilter.GaussianBlur(0.7)).convert('RGB').save(f); return f
        a = np.asarray(Image.open(os.path.join(s.texdir, p)).convert('RGB').resize((1024, 1024), Image.LANCZOS), np.float32) / 255; l = a @ np.array([0.3, 0.59, 0.11], np.float32); c = a / np.maximum(l[..., None], 0.02); g = np.clip((l / l.mean()) ** (0.35 if key == 'plaster' else 1.0) * 0.82, 0, 1)[..., None] * (1 + (c / c.mean((0, 1)) - 1) * (0.0 if key == 'plaster' else 0.12)); Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).save(f); return f
    def material(s, key):
        m = bpy.data.materials.get('k_' + key)
        if m and not key.startswith('print'): return m
        if m: bpy.data.materials.remove(m)
        m = bpy.data.materials.new('k_' + key); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; bs = N.get('Principled BSDF'); at = N.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; rough = dict(matte=0.9, gloss=0.22, gloss2=0.48, metal=0.32, mirror=0.03, bottle=0.08, glass=0.03).get(key, 0.55); bs.inputs['Roughness'].default_value = rough
        def tex(path, scale=None):
            t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=not key.startswith('print'))
            if key.startswith('print'): t.image.reload()
            u = N.new('ShaderNodeUVMap'); u.uv_map = 'UV'
            if scale: v = N.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; v.inputs[3].default_value = 1 / scale; L.new(u.outputs[0], v.inputs[0]); L.new(v.outputs[0], t.inputs[0])
            else: L.new(u.outputs[0], t.inputs[0]); t.extension = 'EXTEND'
            return t
        def mul(a, b): x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(a, x.inputs[6]); L.new(b, x.inputs[7]); return x.outputs[2]
        if key in s.TEX: p, sc, r = s.TEX[key]; t = tex(s.neutral(key, p), sc); L.new(mul(t.outputs[0], at.outputs[0]), bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = r
        elif key == 'labels': t = tex(s.labels); L.new(mul(t.outputs[0], at.outputs[0]), bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 0.4
        elif key.startswith('prints'): t = tex(s.prints['path']); L.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 0.55
        elif key.startswith('printglow'): t = tex(s.prints['path']); L.new(t.outputs[0], bs.inputs['Base Color']); L.new(t.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = float(key[9:])
        elif key.startswith('emit'): L.new(at.outputs[0], bs.inputs['Emission Color']); L.new(at.outputs[0], bs.inputs['Base Color']); bs.inputs['Emission Strength'].default_value = float(key[4:])
        elif key.startswith('shade'): L.new(at.outputs[0], bs.inputs['Emission Color']); L.new(at.outputs[0], bs.inputs['Base Color']); bs.inputs['Emission Strength'].default_value = float(key[5:]) * 0.22; bs.inputs['Roughness'].default_value = 0.9
        elif key == 'glass':
            out = N.get('Material Output'); tr = N.new('ShaderNodeBsdfTransparent'); gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.04; mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0 if os.environ.get('DEPTH') == '1' else 0.1; L.new(at.outputs[0], tr.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
        else:
            L.new(at.outputs[0], bs.inputs['Base Color'])
            if key in ('metal', 'mirror'): bs.inputs['Metallic'].default_value = 1.0
        return m

class _At:
    def __init__(s, k, x, y, z, a, L=None): s.k, s.f, s.L = k, (x, y, z, a), L
    def __enter__(s): s.k.stack.append(s.f); return s.L if s.L is not None else s.k
    def __exit__(s, *a): s.k.stack.pop()

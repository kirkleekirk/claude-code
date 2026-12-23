#!/usr/bin/env python3
"""Composes the game's foliage cards (assets/tex/{fir,maple,under,bush,thicket}.webp) from scanned twigs and leaves.

usage: make_foliage.py PACKS_DIR [name ...]        PACKS_DIR as in make_textures.py (needs wtrees/ = webgpu-trees)
Sources (all CC0): Poly Haven "fir_tree_01" twig cards, ambientCG LeafSet010 (maple) and LeafSet003 (elliptic shrub leaves).
  fir.webp    1024x1024  top half: a Douglas fir bough seen from above, 3.2 m long, stem at the left edge
                         bottom half: the same bough from the side, twigs hanging from the stem
  maple.webp  1024x1024  three bigleaf maple twigs in late October + a sheet of nine loose leaves (bottom right)
  under.webp  1024x1024  sword fern frond (left quarter), two grass tufts, a salal sprig, dead verge weeds
  bush.webp   1024x1024  garden shrubs: rhododendron, box, burning bush, dried hydrangea
  thicket.webp 512x512   bare roadside brush: salmonberry and osoberry canes
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
PACKS = sys.argv[1]; ONLY = set(sys.argv[2:]); L = PACKS + '/wtrees/package/assets/leaves/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((np.maximum(s, 0) + 0.055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - 0.055)
def bleed(rgba, it=48):      # push the leaf colour out into the empty texels so mipmaps have no dark or grey rims
    a = np.asarray(rgba).astype(np.float64) / 255; al = a[..., 3]; c = a[..., :3] * al[..., None]; w = al.copy(); out, ow = c.copy(), w.copy(); s = 1.5
    for _ in range(7):
        c2 = ndi.gaussian_filter(c, (s, s, 0)); w2 = ndi.gaussian_filter(w, s); m = ow < 0.02; out[m] = c2[m]; ow[m] = np.maximum(w2[m], 1e-6); s *= 2
    col = np.where((al > 0.02)[..., None], a[..., :3], np.clip(out / np.maximum(ow, 1e-6)[..., None], 0, 1)); return Image.fromarray((np.clip(np.dstack([col, al]), 0, 1) * 255 + 0.5).astype(np.uint8))
def save(im, name, q=78): im = bleed(im); f = f'{OUT}/{name}.webp'; im.save(f, quality=q, method=6, alpha_quality=70, exact=True); print(name, im.size, os.path.getsize(f) // 1024, 'KB')
def comp(dst, src, x, y): dst.alpha_composite(src, (int(round(x)), int(round(y)))) if 0 <= x and 0 <= y and x + src.width <= dst.width and y + src.height <= dst.height else _comp(dst, src, int(round(x)), int(round(y)))
def _comp(dst, src, x, y):
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(dst.width, x + src.width), min(dst.height, y + src.height)
    if x1 > x0 and y1 > y0: dst.alpha_composite(src.crop((x0 - x, y0 - y, x1 - x, y1 - y)), (x0, y0))
def tint(im, mul=(1, 1, 1), sat=1.0, gam=1.0):
    a = np.asarray(im).astype(np.float64) / 255; c = lin(a[..., :3]); l = (c @ [0.2126, 0.7152, 0.0722])[..., None]; c = (l + (c - l) * sat) * np.array(mul); c = np.clip(c, 0, 1) ** gam; return Image.fromarray((np.dstack([np.clip(srgb(c), 0, 1), a[..., 3]]) * 255 + 0.5).astype(np.uint8))
def pieces(im, minpx=2500):   # split a card sheet into its separate sprays / leaves
    a = np.asarray(im)[..., 3] > 60; lab, n = ndi.label(ndi.binary_dilation(a, iterations=6)); out = []
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = (lab[sl] == i + 1) & a[sl]
        if m.sum() < minpx: continue
        p = np.asarray(im)[sl].copy(); p[..., 3] = np.where(lab[sl] == i + 1, p[..., 3], 0); out.append(Image.fromarray(p))
    return out
def place(dst, im, base, ang, length, squash=1.0):   # im grows upward from its bottom centre: put that base at `base`, pointing along ang (0 = +x, y down)
    s = length / im.height; w, h = max(2, int(im.width * s * squash)), max(2, int(length)); im = im.resize((w, h), Image.LANCZOS); D = int(np.hypot(w, h) * 2) + 4
    pad = Image.new('RGBA', (D, D)); pad.alpha_composite(im, (D // 2 - w // 2, D // 2 - h)); pad = pad.rotate(-np.degrees(ang) - 90, resample=Image.BICUBIC); comp(dst, pad, base[0] - D / 2, base[1] - D / 2)
want = lambda n: not ONLY or n in ONLY

if want('fir'):
    SS = 2; W, H = 1024 * SS, 512 * SS; r = np.random.default_rng(3); src = Image.open(L + 'fir.albedo.avif').convert('RGBA'); tw = sorted(pieces(src, 6000), key=lambda p: -p.height * p.width)[:4]
    print('fir sprays', [t.size for t in tw]); up = [t for t in tw]
    def spray(hang):
        im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); y0 = H * (0.13 if hang else 0.5); n = 34 if hang else 32
        stem = lambda t: (6 + t * (W - 60), y0 + np.sin(t * 2.6) * H * (0.03 if hang else 0.02)); layers = []
        for i in range(n):
            t = 0.05 + 0.93 * (i / (n - 1)); env = np.interp(t, [0, 0.12, 0.34, 0.7, 1], [0.32, 0.72, 1.0, 0.72, 0.24]); layers.append((t, 1 if i % 2 else -1, env))
        for ps in (0, 1):      # a darker under-layer, then the lit one
            for t, sd, env in layers:
                if r.random() < (0.35 if ps == 0 else 0.1): continue
                bx, by = stem(t); shade = (0.44 if ps == 0 else 0.86 + 0.3 * t) * (0.8 + 0.4 * r.random()); len_ = env * H * (0.62 if hang else 0.46) * (0.62 + 0.55 * r.random())
                if hang: a = np.pi / 2 - (0.12 + 0.5 * t) + (r.random() - 0.5) * 0.5; a = -a if sd < 0 and r.random() < 0.3 else a; len_ *= 0.13 if a < 0 else 1
                else: a = sd * (1.02 - 0.42 * t + (r.random() - 0.5) * 0.22)
                # side branch: its own thin stem, then twigs to both sides and one at the tip
                ex, ey = bx + np.cos(a) * len_, by + np.sin(a) * len_ + (len_ * 0.1 if hang else 0); d.line([(bx, by), (ex, ey)], fill=(58, 44, 32, 255), width=int(2.4 * SS)); m = max(2, int(len_ / (36 * SS)))
                for j in range(m):
                    f = 0.12 + 0.8 * j / m; px, py = bx + (ex - bx) * f, by + (ey - by) * f; tl = min((0.3 + 0.26 * (1 - f)) * len_ * 0.72 + 26 * SS, 78 * SS); aa = a + (1 if j % 2 else -1) * (0.62 + 0.3 * r.random()); g = shade * (0.9 + 0.25 * f)
                    k = up[int(r.integers(0, len(up)))]; place(im, tint(k, (g * 0.62, g * 0.74, g * 0.7), 0.8), (px, py), aa, tl, 0.92)
                k = up[int(r.integers(0, len(up)))]; g = shade * 1.12; place(im, tint(k, (g * 0.72, g * 0.86, g * 0.7), 0.88), (bx + (ex - bx) * 0.82, by + (ey - by) * 0.82), a, min(len_ * 0.3 + 34 * SS, 86 * SS))
            if ps == 0 or not hang:
                pts = [stem(t) for t in np.linspace(0, 0.97, 30)]
                for (p, q), t in zip(zip(pts, pts[1:]), np.linspace(0, 1, 29)): d.line([p, q], fill=(66, 51, 38, 255), width=max(2, int((9 - 7 * t) * SS)))
        k = up[0]; bx, by = stem(0.9); place(im, tint(k, (0.75, 0.9, 0.72), 0.9), (bx, by), 0.05, 0.1 * W); return im.resize((1024, 512), Image.LANCZOS)
    sheet = Image.new('RGBA', (1024, 1024)); sheet.paste(spray(False), (0, 0)); sheet.paste(spray(True), (0, 512)); save(sheet, 'fir', 80)

def leaf_autumn(im, r, kind):      # green scan -> late October: keep the veins and light, move the colour
    a = np.asarray(im).astype(np.float64) / 255; c = lin(a[..., :3]); l = c @ [0.2126, 0.7152, 0.0722]; l = l / max(l[a[..., 3] > 0.5].mean(), 1e-3); H, W = l.shape; yy, xx = np.mgrid[0:H, 0:W] / max(H, W)
    n = ndi.gaussian_filter(r.standard_normal((H, W)), H / 9); n = (n - n.min()) / (np.ptp(n) + 1e-9); edge = 1 - np.clip(ndi.distance_transform_edt(a[..., 3] > 0.5) / (0.12 * W), 0, 1)
    pal = {'yellow': ((0.52, 0.36, 0.045), (0.30, 0.13, 0.03)), 'gold': ((0.42, 0.23, 0.03), (0.2, 0.075, 0.022)), 'brown': ((0.2, 0.1, 0.04), (0.09, 0.045, 0.024)), 'green': ((0.22, 0.27, 0.045), (0.38, 0.27, 0.05))}[kind]
    t = np.clip(n * 0.9 + edge * 0.7 - 0.25, 0, 1)[..., None]; col = np.array(pal[0]) * (1 - t) + np.array(pal[1]) * t; sp = (ndi.gaussian_filter(r.standard_normal((H, W)), 2.2) > 0.27)[..., None] * 0.6; col = col * (1 - sp) + np.array([0.06, 0.03, 0.015]) * sp
    return Image.fromarray((np.dstack([np.clip(srgb(col * (0.35 + 0.65 * l[..., None])), 0, 1), a[..., 3]]) * 255 + 0.5).astype(np.uint8))
if want('maple'):
    r = np.random.default_rng(12); lv = pieces(Image.open(L + 'maple.albedo.avif').convert('RGBA'), 9000); print('maple leaves', [x.size for x in lv]); SS = 2; C = 512 * SS; sheet = Image.new('RGBA', (1024, 1024))
    def twig(kinds, nl, seed):
        q = np.random.default_rng(seed); im = Image.new('RGBA', (C, C)); d = ImageDraw.Draw(im); ends = []
        def grow(x, y, a, ln, w, dep):
            pts = [(x, y)]; 
            for _ in range(6): a += (q.random() - 0.5) * 0.24; x += np.cos(a) * ln / 6; y += np.sin(a) * ln / 6; pts.append((x, y))
            d.line(pts, fill=(74, 62, 50, 255), width=max(2, int(w)), joint='curve'); ends.append((x, y, a))
            if dep:
                for f, sd in ((0.4, 1), (0.55, -1), (0.75, 1), (0.9, -1))[:2 + dep]: px, py = pts[int(f * 6)]; grow(px, py, a + sd * (0.5 + q.random() * 0.5), ln * (0.42 + 0.2 * q.random()), w * 0.55, dep - 1)
        grow(C * 0.5, C * 0.99, -np.pi / 2, C * 0.62, 6 * SS, 2); order = q.permutation(len(ends))[:nl]
        for i in sorted(order, key=lambda i: ends[i][1]):
            x, y, a = ends[i]; k = lv[int(q.integers(0, len(lv)))]; k = leaf_autumn(k, q, kinds[int(q.integers(0, len(kinds)))]); g = 0.72 + 0.5 * q.random(); place(im, tint(k, (g, g, g)), (x, y), np.pi / 2 + (q.random() - 0.5) * 1.7, C * (0.17 + 0.07 * q.random()), 0.55 + 0.45 * q.random())
        return im.resize((512, 512), Image.LANCZOS)
    def bare():   # the end of a maple limb after the leaves are down: every joint throws a pair, and those throw pairs again, so that from below it is a haze and not a few lines
        q = np.random.default_rng(31); im = Image.new('RGBA', (C, C)); d = ImageDraw.Draw(im); left = []
        def shoot(x, y, a, ln, w, dep):
            n = (3, 4, 5, 8)[dep]; up = -np.pi / 2 + (x / C - 0.5) * 1.5
            for i in range(n):
                f = i / n; a += (q.random() - 0.5) * 0.46 + (up - a) * 0.07; st = ln / n * (1.12 - 0.3 * f); x1, y1 = x + np.cos(a) * st, y + np.sin(a) * st; ww = max(SS * 1.5, w * (1 - 0.7 * f)); g = 0.74 + 0.4 * q.random()
                if not (4 < x1 < C - 4 and 4 < y1 < C): return
                d.line([(x, y), (x1, y1)], fill=(int(72 * g), int(62 * g), int(56 * g), 255), width=max(3, int(round(ww))), joint='curve'); k = ww * 0.62; d.ellipse([x1 - k, y1 - k, x1 + k, y1 + k], fill=(int(64 * g), int(54 * g), int(49 * g), 255)); x, y = x1, y1
                if dep and i < n - 1 and (i or dep < 3):
                    for sd in (-1, 1):
                        if q.random() < (0.55, 0.62, 0.72, 0.9)[dep]: shoot(x, y, a + sd * (0.5 + q.random() * 0.55), ln * (0.62 - 0.34 * f) * (0.75 + 0.5 * q.random()), ww * 0.6, dep - 1)
            e = SS * 1.2; d.ellipse([x - e, y - e * 1.2, x + e, y + e * 1.2], fill=(98, 62, 50, 255)); left.append((x, y))
        shoot(C * 0.5, C * 0.995, -np.pi / 2, C * 0.78, 6.0 * SS, 3); shoot(C * 0.5, C * 0.985, -np.pi / 2 - 0.55, C * 0.62, 4.6 * SS, 2); shoot(C * 0.5, C * 0.985, -np.pi / 2 + 0.5, C * 0.64, 4.6 * SS, 2)
        for i in (7, 123, 301): x, y = left[i % len(left)]; k = leaf_autumn(lv[i % len(lv)], q, 'brown'); place(im, tint(k, (0.7, 0.66, 0.62)), (x, y), np.pi / 2 + 0.2, C * 0.075, 0.42)
        im = im.resize((512, 512), Image.LANCZOS); print('bare twig covers', round(float((np.asarray(im)[..., 3] > 100).mean()), 3)); return im
    sheet.paste(twig(['yellow', 'gold', 'yellow', 'green'], 15, 5), (0, 0)); sheet.paste(twig(['gold', 'brown', 'yellow'], 12, 6), (512, 0)); sheet.paste(bare(), (0, 512))
    for i in range(9):
        k = leaf_autumn(lv[i % len(lv)], r, ['yellow', 'gold', 'brown', 'gold', 'brown', 'yellow', 'brown', 'gold', 'brown'][i]); cell = Image.new('RGBA', (340, 340)); place(cell, k, (170, 322), -np.pi / 2, 300); cell = cell.rotate(float(r.random() * 360), resample=Image.BICUBIC).resize((170, 170), Image.LANCZOS); sheet.paste(cell, (512 + (i % 3) * 170, 512 + (i // 3) * 170))
    save(sheet, 'maple', 80)

if want('under'):
    r = np.random.default_rng(21); SS = 3; sheet = Image.new('RGBA', (1024, 1024)); g8 = lambda c: tuple(int(max(0, min(255, v))) for v in c) + (255,)
    # sword fern frond: 256 x 1024, base at the bottom
    W, H = 256 * SS, 1024 * SS; im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); n = 62
    for i in range(n):
        t = i / (n - 1); y = H * (0.95 - 0.92 * t); env = np.interp(t, [0, 0.08, 0.3, 0.75, 1], [0.25, 0.6, 1.0, 0.62, 0.06]) * W * 0.47
        for sd in (-1, 1):
            ln = env * (0.9 + 0.2 * r.random()); up = 0.24 + 0.4 * t; wd = (6.4 - 2.6 * t) * SS; x0 = W / 2; tip = (x0 + sd * ln, y - ln * up); c = np.array([56, 76, 34]) * (0.76 + 0.42 * r.random()) * (0.85 + 0.25 * t)
            if r.random() < 0.014: c = np.array([92, 78, 42])
            k = np.linspace(0, 1, 13); ax = x0 + sd * ln * k; ay = y - ln * up * k ** 1.25; prof = wd * np.sin(np.clip(k * 1.05 + 0.12, 0, 1) * np.pi) ** 0.6; tooth = 1 + 0.22 * (np.arange(13) % 2)
            d.polygon([(a, b - p * q) for a, b, p, q in zip(ax, ay, prof, tooth)] + [(a, b + p * 0.75 * q) for a, b, p, q in list(zip(ax, ay, prof, tooth))[::-1]], fill=g8(c)); d.line(list(zip(ax, ay)), fill=g8(c * 1.32), width=SS)
    d.line([(W / 2, H), (W / 2, H * 0.04)], fill=(92, 84, 44, 255), width=4 * SS); sheet.paste(im.resize((256, 1024), Image.LANCZOS), (0, 0))
    # grass tufts: 384 x 512 cells, long wet autumn blades
    def tuft(seed, nb, hmin, hmax, dead):
        q = np.random.default_rng(seed); W, H = 384 * SS, 512 * SS; im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
        for i in range(nb):
            f = i / nb; x0 = W * (0.5 + (q.random() - 0.5) * 0.5); lean = (q.random() - 0.5) * 1.5 + (x0 / W - 0.5) * 1.3; h = H * (hmin + (hmax - hmin) * q.random()); wd = (2.6 + 2.6 * q.random()) * SS; k = np.linspace(0, 1, 14); bend = 0.35 + 0.8 * q.random()
            x = x0 + lean * h * 0.42 * k ** (1.3 + bend); y = H - h * (k - 0.2 * bend * k ** 3 * abs(lean)); sh = 0.5 + 0.55 * f; c = (np.array([124, 112, 62]) if q.random() < dead else np.array([74, 92, 38]) + q.random(3) * [26, 18, 10]) * sh * (0.8 + 0.4 * q.random()); p = wd * (1 - k ** 2.2) * 0.5 + 0.25 * SS
            for j in range(13): cc = c * (0.55 + 0.6 * k[j]); d.polygon([(x[j] - p[j], y[j]), (x[j] + p[j], y[j]), (x[j + 1] + p[j + 1], y[j + 1]), (x[j + 1] - p[j + 1], y[j + 1])], fill=g8(cc))
        return im.resize((384, 512), Image.LANCZOS)
    sheet.paste(tuft(1, 120, 0.3, 0.86, 0.16), (256, 512)); sheet.paste(tuft(2, 90, 0.4, 0.97, 0.55), (640, 512))
    # salal: 512 x 512, a mound of zigzag twigs with leathery leaves about as long as a finger (a card is a metre or more across), dark inside, paler where the light gets at it
    lv = pieces(Image.open(L + 'elliptic.albedo.avif').convert('RGBA'), 3000); lv = [k.resize((max(2, k.width * 160 // k.height), 160), Image.LANCZOS) for k in lv]; print('elliptic leaves', len(lv)); C = 512 * 2; im = Image.new('RGBA', (C, C)); d = ImageDraw.Draw(im); q = np.random.default_rng(1996); twigs = []
    while len(twigs) < 165:
        x, y = q.random() * 2 - 1, q.random(); lim = (1 - abs(x) ** 5) ** 0.7 * (0.8 + 0.1 * np.sin(x * 6 + 1) + 0.09 * np.sin(x * 15))
        if 0.04 < y < lim: twigs.append((q.random() * 0.75 + 0.25 * y / max(lim, 0.1), x, y, y / max(lim, 0.1)))
    for dep, x, y, rim in sorted(twigs):
        x0, y0, x1, y1 = C * (0.5 + x * 0.3 + (q.random() - 0.5) * 0.1), C, C * (0.5 + x * 0.475), C * (0.99 - y); lean = (q.random() - 0.5) * 0.12 * C; t = np.linspace(0, 1, 19); px = x0 + (x1 - x0) * t ** 1.5 + lean * np.sin(t * np.pi); py = y0 + (y1 - y0) * t ** 0.85; zz = np.where(np.arange(19) % 2, 1, -1) * 2.6; px = px + zz; g0 = 0.2 + 0.5 * dep + 0.22 * rim
        d.line(list(zip(px, py)), fill=(int(70 * g0 + 20), int(44 * g0 + 14), int(34 * g0 + 10), 255), width=3); n0 = 19 - int(6 + 5 * q.random())
        for i in range(max(3, n0), 19):
            sd = 1 if i % 2 else -1; ta = np.arctan2(py[i] - py[i - 1], (px[i] - px[max(0, i - 2)]) or 1e-3); a = ta + sd * (0.75 + 0.45 * q.random()) if i < 18 else ta; g = g0 * (0.78 + 0.44 * q.random()) * (0.86 + 0.016 * (i - n0)); c = q.random()
            col = (g * 1.1, g * 0.62, g * 0.34) if c < 0.035 else (g * 0.98, g * 1.04, g * 0.5) if c > 0.9 else (g * 0.72, g * 0.92, g * 0.52); k = lv[int(q.integers(0, len(lv)))]; place(im, tint(k, col, 0.85), (px[i], py[i]), a, C * (0.07 + 0.034 * q.random()) * (1 - 0.25 * (i == 18)), 0.92 - 0.35 * q.random())
    sheet.paste(im.resize((512, 512), Image.LANCZOS), (256, 0))
    # dead roadside weeds, gone to seed: 256 x 512
    W, H = 256 * SS, 512 * SS; im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    for b in range(9):
        x, y = W * (0.5 + (r.random() - 0.5) * 0.24), H; a = -np.pi / 2 + (x / W - 0.5) * 1.1 + (r.random() - 0.5) * 0.24; h = H * (0.5 + 0.42 * r.random()); c = np.array([104, 78, 48]) * (0.6 + 0.6 * r.random()); pts = [(x, y)]
        for j in range(12): a += (r.random() - 0.5) * 0.1; x += np.cos(a) * h / 12; y += np.sin(a) * h / 12; pts.append((x, y))
        d.line(pts, fill=g8(c * 0.8), width=3 * SS)
        for j in range(4, 13):
            for q in range(1 if j < 10 else 5):
                aa = a + (r.random() - 0.5) * 2.0; l2 = H * (0.03 + 0.05 * r.random()); px, py = pts[j]; ex, ey = px + np.cos(aa) * l2, py + np.sin(aa) * l2; d.line([(px, py), (ex, ey)], fill=g8(c * 0.75), width=int(1.4 * SS))
                for u in range(7): ox, oy = r.standard_normal(2) * 4.4 * SS; w = (1.2 + 1.8 * r.random()) * SS; d.ellipse([ex + ox - w, ey + oy - w, ex + ox + w, ey + oy + w], fill=g8(c * (0.7 + 0.8 * r.random())))
    sheet.paste(im.resize((256, 512), Image.LANCZOS), (768, 0)); save(sheet, 'under', 80)

if want('bush'):     # garden shrubs, 512 x 512 each, growing up from the bottom edge; a card is about 0.95 m across: rhododendron, box, burning bush, hydrangea gone brown
    SS = 2; C = 512 * SS; lv = pieces(Image.open(L + 'elliptic.albedo.avif').convert('RGBA'), 3000); lv = [k.resize((max(2, k.width * 200 // k.height), 200), Image.LANCZOS) for k in lv]; sheet = Image.new('RGBA', (1024, 1024)); g8 = lambda c: tuple(int(max(0, min(255, v))) for v in c) + (255,)
    grey = [tint(k, (1, 1, 1), 0.0) for k in lv]
    def paint(k, col, g): return tint(grey[k], (col[0] * g, col[1] * g, col[2] * g), 1.0)
    def dome(q, n, rx, top):        # spots spread over a ragged round-topped mass, from the back (0) to the front (1), and how near the rim they are
        out = []
        while len(out) < n:
            x, y = q.random() * 2 - 1, q.random(); lim = (1 - abs(x) ** 2.4) ** 0.55 * (0.86 + 0.14 * np.sin(x * 7 + rx)); w = 0.62 + 0.38 * np.sin(min(1, y * 1.6) * 1.57)
            if y < lim and abs(x) < w: out.append((C * (0.5 + x * 0.44), C * (0.985 - y * top), max(abs(x) / w, y / max(lim, 0.05))))
        return out
    def stems(d, q, n, col, hi):
        for _ in range(n):
            x, a, y = C * (0.5 + (q.random() - 0.5) * 0.16), -np.pi / 2 + (q.random() - 0.5) * 1.5, C; pts = [(x, y)]; ln = C * hi * (0.5 + 0.5 * q.random())
            for _ in range(8): a += (q.random() - 0.5) * 0.3; x += np.cos(a) * ln / 8; y += np.sin(a) * ln / 8; pts.append((x, y))
            d.line(pts, fill=g8(np.array(col) * (0.7 + 0.5 * q.random())), width=int(3.2 * SS), joint='curve')
    # rhododendron: whorls of long dark leaves that hang a little, a fat bud in the middle
    q = np.random.default_rng(31); im = Image.new('RGBA', (C, C)); stems(ImageDraw.Draw(im), q, 12, (64, 50, 38), 0.6)
    for i, (x, y, e) in enumerate(sorted(dome(q, 120, 0.4, 0.93), key=lambda p: p[2] + q.random() * 0.8)):
        f = i / 119; n = int(q.integers(6, 10)); a0 = q.random() * 6.28
        for j in sorted(range(n), key=lambda j: np.sin(a0 + j * 6.28 / n)):
            a = a0 + j * 6.28 / n + (q.random() - 0.5) * 0.4; sq = 0.45 + 0.55 * abs(np.cos(a)); ln = (74 + 26 * q.random()) * SS * 0.62 * (0.62 + 0.38 * sq); g = (0.3 + 0.75 * f) * (0.72 + 0.5 * q.random()) * (0.8 + 0.25 * -np.sin(a)); col = (0.33, 0.5, 0.22) if q.random() > 0.05 else (0.66, 0.5, 0.16)
            place(im, paint(int(q.integers(0, len(lv))), col, g), (x, y), a + 0.25 * np.cos(a), ln, 0.62)
        ImageDraw.Draw(im).ellipse([x - 3 * SS, y - 5 * SS, x + 3 * SS, y + 2 * SS], fill=g8(np.array([132, 140, 84]) * (0.5 + 0.5 * f)))
    sheet.paste(im.resize((512, 512), Image.LANCZOS), (0, 0))
    # box / privet: a dense mass of small leaves on fine twigs
    def fine(seed, cols, n, size, gap):
        q = np.random.default_rng(seed); im = Image.new('RGBA', (C, C)); d = ImageDraw.Draw(im); stems(d, q, 16, (70, 58, 46), 0.75)
        for i, (x, y, e) in enumerate(sorted(dome(q, n, seed * 0.7, 0.94), key=lambda p: p[2] * 0.6 + q.random())):
            f = i / (n - 1); a = np.arctan2(y - C * 1.05, x - C * 0.5) + (q.random() - 0.5) * 1.3; ln = (34 + 26 * q.random()) * SS; ex, ey = x + np.cos(a) * ln, y + np.sin(a) * ln; d.line([(x, y), (ex, ey)], fill=g8(np.array([74, 60, 46]) * (0.4 + 0.6 * f)), width=max(1, int(1.1 * SS)))
            m = int(ln / (gap * SS))
            for j in range(m + 1):
                if q.random() < 0.06: continue
                t = j / m; g = (0.26 + 0.8 * f) * (0.7 + 0.55 * q.random()); c = cols[int(q.integers(0, len(cols)))]; place(im, paint(int(q.integers(0, len(lv))), c, g), (x + (ex - x) * t, y + (ey - y) * t), a + (1 if j % 2 else -1) * (0.7 + 0.35 * q.random()), size * SS * (0.75 + 0.5 * q.random()), 0.85)
        return im.resize((512, 512), Image.LANCZOS)
    sheet.paste(fine(5, [(0.36, 0.5, 0.2), (0.42, 0.54, 0.22), (0.3, 0.44, 0.2), (0.5, 0.5, 0.2)], 620, 15, 7), (512, 0))
    sheet.paste(fine(9, [(0.72, 0.12, 0.09), (0.86, 0.17, 0.1), (0.55, 0.08, 0.08), (0.8, 0.3, 0.12), (0.45, 0.3, 0.12)], 380, 21, 10), (0, 512))
    # hydrangea in late October: bare-looking canes, a few yellowed leaves, round heads dried to brown and dusty mauve
    q = np.random.default_rng(14); im = Image.new('RGBA', (C, C)); d = ImageDraw.Draw(im); heads = []
    for b in range(26):
        x, y, a = C * (0.5 + (q.random() - 0.5) * 0.2), C, -np.pi / 2 + (b / 25 - 0.5) * 2.0 + (q.random() - 0.5) * 0.2; ln = C * (0.62 + 0.3 * q.random()) * (1 - 0.18 * abs(b / 25 - 0.5)); pts = [(x, y)]
        for _ in range(10): a += (q.random() - 0.5) * 0.12; x += np.cos(a) * ln / 10; y += np.sin(a) * ln / 10; pts.append((x, y))
        d.line(pts, fill=g8(np.array([112, 88, 62]) * (0.6 + 0.5 * q.random())), width=int(3 * SS), joint='curve')
        for j in range(2, 10):
            for sd in (-1, 1):
                if q.random() < 0.42: continue
                c = [(0.6, 0.55, 0.16), (0.42, 0.5, 0.2), (0.44, 0.27, 0.12), (0.34, 0.42, 0.2)][int(q.integers(0, 4))]; place(im, paint(int(q.integers(0, len(lv))), c, (0.4 + 0.5 * j / 10) * (0.7 + 0.5 * q.random())), pts[j], a + sd * (0.8 + 0.5 * q.random()), (44 + 26 * q.random()) * SS, 0.95)
        heads.append((x, y))
    for (x, y) in sorted(heads, key=lambda p: p[1]):
        if q.random() < 0.3: continue
        R = (20 + 12 * q.random()) * SS; c0 = np.array([[136, 98, 70], [150, 112, 104], [122, 92, 80]][int(q.integers(0, 3))])
        for _ in range(150):
            a, rr = q.random() * 6.28, R * np.sqrt(q.random()); px, py = x + np.cos(a) * rr, y + np.sin(a) * rr * 0.86; w = (2.2 + 1.6 * q.random()) * SS; k = (0.62 + 0.5 * (1 - (py - y + R) / (2 * R))) * (0.75 + 0.45 * q.random())
            for z in range(4): b2 = a + z * 1.57; d.ellipse([px + np.cos(b2) * w * 0.6 - w * 0.62, py + np.sin(b2) * w * 0.6 - w * 0.62, px + np.cos(b2) * w * 0.6 + w * 0.62, py + np.sin(b2) * w * 0.6 + w * 0.62], fill=g8(c0 * k))
    sheet.paste(im.resize((512, 512), Image.LANCZOS), (512, 512)); save(sheet, 'bush', 76)

if want('thicket'):   # roadside brush in October, 512 x 512, about 1.9 m across: salmonberry and osoberry canes gone bare, red-brown, arching over each other, a few brown leaves still hanging
    SS = 3; C = 512 * SS; q = np.random.default_rng(77); im = Image.new('RGBA', (C, C)); d = ImageDraw.Draw(im); g8 = lambda c: tuple(int(max(0, min(255, v))) for v in c) + (255,); lv = pieces(Image.open(L + 'elliptic.albedo.avif').convert('RGBA'), 3000); ends = []
    def cane(x, y, a, ln, w, dep, col):
        n = 12 if dep == 2 else 6 if dep else 3; side = (np.sign(np.cos(a)) or 1) * np.clip(1.6 - 4 * abs(x / C - 0.5), -0.6, 1)
        for i in range(n):
            f = i / n; a += (q.random() - 0.5) * 0.24 + side * (0.02 + 0.09 * f if dep == 2 else 0.03); x1, y1 = x + np.cos(a) * ln / n, y + np.sin(a) * ln / n
            if not (3 < x1 < C - 3 and 3 < y1 < C + 9): return
            ww = max(SS * 1.2, w * (1 - 0.75 * f)); d.line([(x, y), (x1, y1)], fill=g8(np.array(col) * (0.62 + 0.5 * f + 0.25 * q.random())), width=max(3, int(round(ww))), joint='curve'); x, y = x1, y1
            if dep and i > (1 if dep == 2 else 0) and q.random() < (0.85 if dep == 2 else 0.7): cane(x, y, a + (1 if q.random() < 0.5 else -1) * (0.5 + 0.5 * q.random()), ln * (0.34 - 0.16 * f) * (0.7 + 0.7 * q.random()), ww * 0.62, dep - 1, col)
        ends.append((x, y))
    for k in range(46):
        f = k / 45; x = C * (0.5 + (q.random() - 0.5) * 0.5); lean = (x / C - 0.5) * 1.0 + (q.random() - 0.5) * 0.7; tone = q.random(); col = np.array([96, 58, 44]) * (1 - tone) + np.array([104, 84, 62]) * tone; cane(x, C + 4, -np.pi / 2 + lean, C * (0.5 + 0.52 * q.random()) * (0.75 + 0.25 * f), (3.0 + 2.2 * q.random()) * SS, 2, col * (0.45 + 0.6 * f))
    for x, y in [ends[int(i)] for i in q.integers(0, len(ends), 90)]: g = 0.5 + 0.45 * q.random(); place(im, tint(lv[int(q.integers(0, len(lv)))], (g * 1.25, g * 0.62, g * 0.4), 0.6), (x, y), np.pi / 2 + (q.random() - 0.5) * 1.6, C * (0.035 + 0.025 * q.random()), 0.6)
    im = im.resize((512, 512), Image.LANCZOS); print('thicket covers', round(float((np.asarray(im)[..., 3] > 100).mean()), 3)); save(im, 'thicket', 78)

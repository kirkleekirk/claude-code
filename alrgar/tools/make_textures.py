#!/usr/bin/env python3
"""Builds the game's surface textures (assets/tex/*.webp) from free scans.

usage: make_textures.py PACKS_DIR [name ...]

PACKS_DIR holds the unpacked npm packages listed in assets/CREDITS.md:
  env/  aframe-enviropacks        mav/  com.mavrodiev.asset-library
  kac/  kacaurajxz-skill          wtrees/  webgpu-trees (scans only)
Every surface becomes two files: NAME.webp (colour, averages chosen to match the tints used in the code)
and NAME_n.webp (three grey panels stacked: OpenGL normal x, normal y, roughness). All of them tile.
WebP rather than AVIF: every phone decodes it, and an artifact that holds AVIF cannot be shared outside.
Needs: numpy, scipy, pillow (with WebP and AVIF, some scans come as AVIF).
"""
import sys, os, glob
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
PACKS = sys.argv[1]; ONLY = set(sys.argv[2:])
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex'); os.makedirs(OUT, exist_ok=True)
E = PACKS + '/env/package/asset/'; M = PACKS + '/mav/package/Textures/'; K = PACKS + '/kac/package/skill/assets/polyhaven/'; W = PACKS + '/wtrees/package/assets/'
LUM = np.array([0.2126, 0.7152, 0.0722])
lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((np.maximum(s, 0) + 0.055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - 0.055)
lum = lambda c: c @ LUM
pick = lambda pat: [f for f in sorted(glob.glob(pat)) if f.endswith(('.jpg', '.png'))][0]
def load(path, size=None, box=None):
    im = Image.open(path); im = im.convert('L' if im.mode in ('L', 'I;16') else 'RGB')
    if box: im = im.crop(box)
    if size: im = im.resize(size if isinstance(size, tuple) else (size, size), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255
colour = lambda path, size=None, box=None: lin(load(path, size, box))
def gray(path, size=None, box=None): a = load(path, size, box); return a if a.ndim == 2 else a.mean(-1)
def nrm(path, size=None, box=None): return load(path, size, box)[..., :2] * 2 - 1
def blur(a, s): return ndi.gaussian_filter(a, (s, s) + (0,) * (a.ndim - 2), mode='wrap')
def flat(c, s):          # even out blotches larger than s pixels, so the repeat does not show
    l = lum(c); b = blur(l, s); return c * (b.mean() / np.maximum(b, 1e-4))[..., None]
def noise(S, f0, f1, seed, beta=1.0, stretch=(1, 1)):   # tileable band noise, f0..f1 cycles per tile, 0..1
    H, V = (S, S) if np.isscalar(S) else S; r = np.random.default_rng(seed)
    fy = np.fft.fftfreq(H)[:, None] * H * stretch[1]; fx = np.fft.rfftfreq(V)[None] * V * stretch[0]; f = np.hypot(fx, fy)
    amp = np.where((f >= f0) & (f <= f1), np.maximum(f, 1e-6) ** -beta, 0) ; n = np.fft.irfft2(np.fft.rfft2(r.standard_normal((H, V))) * amp, s=(H, V))
    lo, hi = np.percentile(n, [1, 99]); return np.clip((n - lo) / (hi - lo), 0, 1)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def mix(a, b, t): t = t if a.ndim == t.ndim else t[..., None]; return a * (1 - t) + b * t
def slope(h, k): return np.stack([(np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k], -1)   # height -> x, y slope (y up)
def mean_to(c, rgb): t = lin(np.array(rgb) / 255); return c * (t / c.reshape(-1, c.shape[-1]).mean(0))
def mossy(m, rgb, keep=0.22):   # a moss scan with its stones graded out: one hue, all the light and dark
    l = lum(m)[..., None]; l = np.minimum(l / l.mean(), 2.2); return mean_to(l * lin(np.array(rgb) / 255) * (1 - keep) + mean_to(m, rgb) * keep, rgb)
def roll(a, dx, dy): return np.roll(a, (dy, dx), (0, 1))
def save(name, col, n, rough, alpha=None, q=74, qn=72, nsize=None):
    if ONLY and name not in ONLY: return
    c = np.clip(srgb(np.clip(col, 0, 1)), 0, 1); a = (c * 255 + 0.5).astype(np.uint8)
    if alpha is not None: a = np.dstack([a, (np.clip(alpha, 0, 1) * 255 + 0.5).astype(np.uint8)])
    Image.fromarray(a).save(f'{OUT}/{name}.webp', quality=q, method=6, alpha_quality=60)
    if n is not None:   # three grey panels stacked (normal x, normal y, roughness), so the chroma subsampling of WebP cannot smear the normals
        l = np.maximum(np.sqrt((n ** 2).sum(-1)), 1e-6); n = n * (np.minimum(l, 0.97) / l)[..., None]; P = [n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, np.clip(rough, 0, 1)]
        P = [Image.fromarray((np.clip(p, 0, 1) * 255 + 0.5).astype(np.uint8)) for p in P]
        if nsize: P = [p.resize(nsize if isinstance(nsize, tuple) else (nsize, nsize), Image.LANCZOS) for p in P]
        w, h = P[0].size; im = Image.new('L', (w, h * 3)); [im.paste(p, (0, h * i)) for i, p in enumerate(P)]; im.convert('RGB').save(f'{OUT}/{name}_n.webp', quality=qn, method=6)
    kb = lambda f: os.path.getsize(f) / 1024 if os.path.exists(f) else 0
    print('%-10s %4d KB + %4d KB   mean sRGB %s' % (name, kb(f'{OUT}/{name}.webp'), kb(f'{OUT}/{name}_n.webp'), (srgb(np.clip(col, 0, 1).reshape(-1, 3).mean(0)) * 255).astype(int)))
want = lambda *n: not ONLY or ONLY & set(n)

# ---------------------------------------------------------------- ground
if want('grass'):   # October lawn: short wet grass with leaf litter (Poly Haven leafy_grass)
    S = 1024; d = M + 'PolyHaven/leafy_grass/leafy_grass'; c = flat(colour(d + '_diff_1k.jpg'), 90); n = nrm(d + '_nor_gl_1k.jpg')
    g = lum(c)[..., None]; c = g + (c - g) * 0.92; c = c * np.array([0.9, 1.04, 0.84]); c = mix(c, c * 1.5, ss(0.72, 0.95, noise(S, 60, 300, 3)) * 0.4)
    save('grass', mean_to(c, (88, 92, 52)), n * 1.1, 0.86 + 0.1 * noise(S, 4, 60, 5), nsize=512)
if want('duff'):    # forest floor under firs: needle litter, twigs, moss (forrest_ground_03 + aerial_grass_rock + forrest_ground_01)
    S = 1024; d = E + 'forrest_ground_03_2k_jpg/forrest_ground_03'; c = flat(colour(d + '_diff_2k.jpg', S), 90); n = nrm(d + '_nor_2k.jpg', S)
    m = flat(colour(E + 'aerial_grass_rock_2k_jpg/aerial_grass_rock_diff_2k.jpg', S), 160); mn = nrm(E + 'aerial_grass_rock_2k_jpg/aerial_grass_rock_nor_2k.jpg', S)
    t = flat(colour(M + 'PolyHaven/forrest_ground_01/forrest_ground_01_diff_1k.jpg'), 90); tn = nrm(M + 'PolyHaven/forrest_ground_01/forrest_ground_01_nor_gl_1k.jpg')
    g = lum(c)[..., None]; c = mean_to(g + (c - g) * 0.8, (90, 71, 50)); m = mossy(m, (60, 68, 32)); t = mean_to(t, (90, 84, 54))
    w = noise(S, 2, 40, 8, 1.1); fine = noise(S, 60, 400, 9, 0.3); km = ss(0.56, 0.68, w * 0.8 + fine * 0.2) * 0.85; kt = ss(0.58, 0.7, noise(S, 2, 30, 12, 1.1) * 0.8 + fine * 0.2) * 0.8
    c = mix(mix(c, t, kt), m, km); n = mix(mix(n, tn, kt), mn, km)
    save('duff', mean_to(c, (82, 72, 46)), n * 1.15, 0.9 - 0.1 * km, nsize=512)
if want('gravel'):  # road shoulders, lots, paths (rocky_trail)
    d = M + 'PolyHaven/rocky_trail/rocky_trail'
    c = flat(colour(pick(d + '_diff*'), 1024), 110); n = nrm(pick(d + '_nor*'), 1024); g = lum(c)[..., None]; c = g + (c - g) * 0.6
    save('gravel', mean_to(c, (92, 87, 79)), n * 1.2, 0.82 + 0.1 * noise(1024, 20, 300, 4), nsize=512)
if want('sand'):    # tide line and lake-grey beach (coast_sand_01)
    d = M + 'PolyHaven/coast_sand_01/'; f = {k: d + x for x in os.listdir(d) for k in ('diff', 'nor') if k in x and not x.endswith('.meta')}
    c = flat(colour(f['diff'], 512), 60); n = nrm(f['nor'], 512); g = lum(c)[..., None]; c = g + (c - g) * 0.7; save('sand', mean_to(c, (118, 112, 98)), n, 0.9 * np.ones(c.shape[:2]), nsize=256)

# ---------------------------------------------------------------- road and pavement
if want('asphalt', 'concrete'):
    S = 1024; d = K + 'concrete_floor_01/concrete_floor_01'; ac = flat(colour(d + '_diff_1k.jpg', 512), 40); an = nrm(d + '_nor_gl_1k.jpg', 512); T = lambda a: np.tile(a, (2, 2) + (1,) * (a.ndim - 2))
    A, B, AN, BN = T(ac), roll(T(ac)[::-1], 190, 77), T(an), roll(T(an)[::-1] * np.array([1, -1]), 190, 77); k = ss(0.4, 0.6, noise(S, 2, 8, 31)); agg, aggn = mix(A, B, k), mix(AN, BN, k)
if want('asphalt'):  # old country asphalt: aggregate polished out of dark binder
    g = lum(agg); g /= g.mean(); c = np.stack([g] * 3, -1) * 0.5 + (agg / agg.reshape(-1, 3).mean(0)) * 0.5; c = 0.34 + 0.66 * np.minimum(c, 3.2) ** 0.9
    c *= (0.86 + 0.28 * noise(S, 2, 24, 33, 1.2))[..., None]; pits = ss(0.8, 0.97, noise(S, 90, 420, 34, 0.0)); c *= (1 - 0.55 * pits)[..., None]
    n = aggn * 0.9 + slope(blur(noise(S, 60, 380, 35, 0.2) - pits * 0.8, 0.7), 0.9); save('asphalt', mean_to(c, (64, 64, 62)), n, 0.86 - 0.18 * np.clip(g - 1, 0, 1) + 0.08 * pits, nsize=512)
if want('wear'):     # 8 m of road history: R cracks, G tar patches and repairs, B stains and oil
    S = 1024; r = np.random.default_rng(77); pts = r.random((420, 2)) * S; big = r.random((26, 2)) * S; yy, xx = np.mgrid[0:S, 0:S].astype(np.float64); wx, wy = (noise(S, 3, 60, 41, 0.9) - 0.5) * 46, (noise(S, 3, 60, 42, 0.9) - 0.5) * 46
    from scipy.spatial import cKDTree
    def cells(p):
        q = np.concatenate([p + np.array([i, j]) * S for i in (-1, 0, 1) for j in (-1, 0, 1)]); dd, _ = cKDTree(q).query(np.stack([(xx + wx).ravel(), (yy + wy).ravel()], -1), k=2, workers=-1); return (dd[:, 1] - dd[:, 0]).reshape(S, S)
    fine, wide = cells(pts), cells(big); zone = ss(0.6, 0.78, noise(S, 2, 9, 43, 1.0)); crack = np.maximum(ss(2.4, 0.6, fine) * zone, ss(3.4, 1.0, wide) * ss(0.35, 0.55, noise(S, 2, 12, 44, 0.8)))
    tar = ss(13, 9, wide) * ss(0.62, 0.7, noise(S, 1, 6, 45, 0.8)) * ss(0.1, 0.3, noise(S, 20, 120, 46)); patch = np.zeros((S, S))
    for (x, y, w, h) in [(120, 200, 230, 150), (640, 560, 150, 300), (430, 840, 260, 110)]: m = (((xx - x + wx * 0.12) % S) < w) & (((yy - y + wy * 0.12) % S) < h); patch = np.maximum(patch, m * 0.6)
    edge = np.abs(ndi.sobel(patch, 0, mode='wrap')) + np.abs(ndi.sobel(patch, 1, mode='wrap')); G = np.clip(np.maximum(blur(patch, 0.8), tar), 0, 1); crack = np.maximum(crack, ss(0.2, 1.2, blur(edge, 1.0)) * 0.55)
    oil = ss(0.6, 1.0, noise(S, 3, 160, 47, 1.0)); im = np.concatenate([crack, G, oil]); Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).resize((768, 768 * 3), Image.LANCZOS).convert('RGB').save(f'{OUT}/wear_n.webp', quality=62, method=6); print('wear', os.path.getsize(f'{OUT}/wear_n.webp') // 1024, 'KB')
def crackline(S, seed, n, wander=0.5, step=5):   # thin wandering cracks, distance in pixels (wrapping)
    r = np.random.default_rng(seed); pts = []
    for _ in range(n):
        p = r.random(2) * S; a = r.random() * 6.283
        for i in range(int(r.integers(25, 90))): p = p + np.array([np.cos(a), np.sin(a)]) * step; a += (r.random() - 0.5) * wander * 2; pts.append(p % S)
    img = np.ones((S, S)); q = np.array(pts); 
    for t in np.linspace(0, 1, 6): s = (q[:-1] * (1 - t) + q[1:] * t) ; ok = np.hypot(*(q[1:] - q[:-1]).T) < step * 2; s = s[ok].astype(int) % S; img[s[:, 1], s[:, 0]] = 0
    big = np.tile(img, (3, 3)); return ndi.distance_transform_edt(big)[S:2 * S, S:2 * S]
if want('concrete'):  # sidewalk, 3 m tile of four 1.5 m slabs: trowelled edges, dirt and moss in the joints, hairline cracks
    c0 = flat(colour(M + 'ambientCG/Concrete034/Concrete034_1K-JPG_Color.jpg', 512), 60); base = T(c0); base = lum(base) / lum(base).mean(); g = lum(agg); g = g / g.mean()
    v = 0.7 * base + 0.3 * (0.6 + 0.4 * np.minimum(g, 2.4)); yy, xx = np.mgrid[0:S, 0:S]; j = lambda p: np.abs((p + S // 4) % (S // 2) - S // 4); d = np.minimum(j(xx), j(yy)) + (noise(S, 20, 200, 51) - 0.5) * 2.2
    sid = (xx // (S // 2)) + 2 * (yy // (S // 2)); v = v * np.array([0.95, 1.05, 1.02, 0.93])[sid]; v *= 1 + 0.07 * ss(20, 14, d) * ss(3, 6, d); stain = ss(0.35, 1.0, noise(S, 2, 200, 52, 1.0)); v *= 1 - 0.22 * stain
    c = v[..., None] * np.array([1.0, 0.97, 0.91]); ck = crackline(S, 53, 5, 0.35); dirt = np.maximum(ss(4.5, 1.6, d), ss(2.0, 0.4, ck) * 0.8); green = ss(0.45, 0.7, noise(S, 6, 60, 54)) * ss(9, 1, d)
    c = mix(c, np.ones_like(c) * np.array([0.26, 0.22, 0.17]), dirt * 0.8); c = mix(c, np.ones_like(c) * np.array([0.26, 0.33, 0.12]), green * 0.55); h = -ss(5.5, 1.5, d) * 2.2 - ss(2, 0.3, ck) * 1.0 + 0.12 * g
    save('concrete', mean_to(c, (122, 119, 111)), aggn * 0.35 + slope(blur(h, 0.8), 0.6), 0.86 + 0.08 * stain - 0.1 * ss(2.5, 1, d), nsize=512)
if want('cement'):   # foundations, retaining walls, bridge piers: board-marked pour, weeping stains (plaster_grey_04 + Concrete028), 3 m tile
    S = 512
    p = flat(colour(pick(M + 'PolyHaven/plaster_grey_04/*diff*'), S), 70); pn = nrm(pick(M + 'PolyHaven/plaster_grey_04/*nor*'), S); q = colour(M + 'ambientCG/Concrete028/Concrete028_1K-JPG_Color.jpg', S); q = lum(q); q = q / blur(q, 40)
    v = lum(p) / lum(p).mean() * (0.55 + 0.45 * np.rot90(q)); yy = np.mgrid[0:S, 0:S][0]
    line = ss(1.5, 0.2, np.abs((yy % (S / 12)) - 0.7)); v *= 1 - 0.22 * line; run = noise((S, S), 3, 120, 61, 0.7, (1, 7)); v *= 1 - 0.34 * ss(0.62, 0.95, run); v *= 1 + 0.25 * ss(0.8, 1, noise((S, S), 3, 90, 62, 0.8, (1, 5)))
    save('cement', mean_to(v[..., None] * np.array([1, 0.975, 0.92]), (118, 115, 107)), pn * 0.8 + slope(blur(-line, 0.7), 0.5), 0.88 * np.ones((S, S)), nsize=256)

# ---------------------------------------------------------------- walls
ROWS = [82, 432, 769, 1101, 1434, 1781]   # shadow lines between the boards of brown_planks_04
if want('siding'):   # painted clapboard, 16 courses in 2.4 m. Alpha = paint left on the board (tinted by the house colour), bare grey cedar where it has gone
    S = 1024; H = 64; d = E + 'brown_planks_04_2k_jpg/brown_planks_04'; C = colour(d + '_diff_2k.jpg'); N = nrm(d + '_nor_2k.jpg'); A = gray(d + '_ao_2k.jpg'); r = np.random.default_rng(16)
    N[..., 1] += 0.16; col = np.zeros((S, S, 3)); nor = np.zeros((S, S, 2)); ao = np.zeros((S, S)); Lw = S // 2; last = -1
    fit = lambda a, w, h: np.asarray([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((w, h), Image.BOX if h < a.shape[0] // 3 else Image.LANCZOS)) for i in range(a.shape[-1])]).transpose(1, 2, 0)
    for b in range(16):
        k = int(r.integers(0, 5)); k = (k + 1) % 5 if k == last else k; last = k; a0, b0 = ROWS[k] - 5, ROWS[k + 1] - 5; st = np.dstack([C[a0:b0], N[a0:b0], A[a0:b0]]); f = r.random() < 0.5
        st[..., 3] -= st[..., 3].mean()
        if f: st = st[:, ::-1].copy(); st[..., 3] *= -1
        st = np.roll(st, int(r.integers(0, 2048)), 1); st = np.tile(fit(st, Lw, H), (1, 2, 1)); y = slice(b * H, (b + 1) * H); col[y], nor[y], ao[y] = st[..., :3], st[..., 3:5] * np.array([0.7, 1]), st[..., 5]
        jx = int(r.integers(0, S)); ix = np.arange(jx, jx + 3) % S; ao[y, :][:, ix] *= 0.45 if b % 2 else 1.0; ao[np.ix_(range(b * H, (b + 1) * H), ix)] *= 0.5 if b % 2 else 1.0
    L = lum(col); det = np.clip(L / np.maximum(blur(L, 10), 1e-3), 0.55, 1.5); yy = np.mgrid[0:S, 0:S][0] % H / H; fl = noise((S, S), 5, 300, 71, 0.95, (0.3, 1)); big = noise(S, 1, 7, 72, 1.0)
    peel = ss(0.76, 0.81, fl * 0.66 + big * 0.22 + 0.1 * ss(0.45, 1.0, yy) + 0.1 * (noise(S, 60, 400, 74, 0.1) - 0.5)); rim = np.clip(blur(peel, 1.6) - peel, 0, 1); paint = 0.62 * (0.72 + 0.28 * det); paint *= 1 - 0.12 * noise((S, S), 2, 200, 73, 0.7, (1, 9)); paint *= 1 - 0.08 * big; paint *= 1 - 0.35 * rim
    wood = mean_to(col, (112, 104, 94)); c = mix(np.stack([paint, paint * 0.985, paint * 0.955], -1), wood, peel); c *= (0.35 + 0.65 * ao)[..., None]; c *= (1 - 0.5 * ss(0.09, 0.0, yy))[..., None]
    n = nor * 0.95 + slope(blur(-peel, 0.8), 0.5); c = c * (lin(np.array(178 / 255)) / lum(c).mean()); save('siding', c, n, 0.6 + 0.28 * peel + 0.06 * fl, alpha=0.25 + 0.75 * (1 - peel))
if want('brick'):    # 2 m of soot-stained common brick (ambientCG Bricks051), every brick its own colour
    S = 1024; c0 = colour(M + 'ambientCG/Bricks051/Bricks051_1K-JPG_Color.jpg', 512); n0 = nrm(M + 'ambientCG/Bricks051/Bricks051_1K-JPG_NormalGL.jpg', 512); T = lambda a: np.tile(a, (2, 2) + (1,) * (a.ndim - 2)); c, n = T(c0), T(n0); s = srgb(c); sat = s.max(-1) - s.min(-1); mask = blur(sat, 0.6)
    br = mask > 0.17; lab, m = ndi.label(br); par = np.arange(m + 1)
    def find(i):
        while par[i] != i: i = par[i]
        return i
    for A, B in [(lab[:, 0], lab[:, -1]), (lab[0], lab[-1])]:
        for a, b in set(zip(A.tolist(), B.tolist())):
            if a and b: par[find(a)] = find(b)
    ids = np.array([find(i) for i in range(m + 1)])[lab]; r = np.random.default_rng(5); br_soft = ss(0.12, 0.24, mask); v = 0.72 + 0.5 * r.random(m + 1); t = r.random(m + 1); v = np.where(t < 0.1, v * 0.5, v); hue = r.random((m + 1, 1)); tint = np.array([1.0, 1.0, 1.0]) + (hue - 0.5) * np.array([[-0.14, 0.24, 0.2]])
    ids = ndi.maximum_filter(ids, 3, mode='wrap'); det = lum(c); det = det / np.maximum(blur(det, 9), 1e-3); body = lin(np.array([122, 62, 47]) / 255) * tint[ids] * (v[ids] * (0.55 + 0.45 * det))[..., None]; mort = lin(np.array([108, 101, 90]) / 255) * (0.75 + 0.5 * noise(S, 30, 400, 6, 0.3))[..., None]
    c = mix(mort, body, br_soft); soot = noise((S, S), 7, 90, 7, 0.9, (1, 3)); c *= (1 - 0.17 * ss(0.5, 0.95, soot))[..., None]; salt = ss(0.7, 1.0, noise((S, S), 2, 300, 9, 0.7, (1, 2))); c = mix(c, np.ones_like(c) * 0.36, salt * 0.1)
    save('brick', mean_to(c, (99, 61, 50)), n * 1.25, 0.86 + 0.08 * (1 - br_soft), nsize=768)
if want('wood'):     # one weathered timber, grain upright, 0.6 x 1 m (faces of the same boards, blended so no seam shows)
    d = E + 'brown_planks_04_2k_jpg/brown_planks_04'; C = colour(d + '_diff_2k.jpg'); N = nrm(d + '_nor_2k.jpg'); w, h = 512, 1024; out = np.zeros((w, h, 3)); nn = np.zeros((w, h, 2)); ww = np.zeros((w, 1, 1)); r = np.random.default_rng(9)
    for i, k in enumerate((0, 2, 3, 1)):
        a0, b0 = ROWS[k] + 24, ROWS[k + 1] - 26; st = np.dstack([C[a0:b0], N[a0:b0]]); st = np.asarray([np.asarray(Image.fromarray(st[..., q].astype(np.float32)).resize((h, 176), Image.LANCZOS)) for q in range(5)]).transpose(1, 2, 0); jc = lum(st[..., :3]).mean(0); jc = jc / ndi.gaussian_filter1d(jc, 40, mode='wrap'); bad = ndi.grey_dilation((jc < 0.86).astype(float), 61, mode='wrap'); k = 1 - ndi.gaussian_filter1d(bad, 12, mode='wrap')
        best = min(range(80, h - 80, 16), key=lambda o: (np.roll(bad, o) * bad).sum()); st = st * k[None, :, None] + np.roll(st, best, 1) * (1 - k)[None, :, None]; st = np.roll(st, int(r.integers(0, h)), 1)
        wt = np.sin(np.linspace(0, np.pi, 176))[:, None, None] ** 1.2 + 1e-3; rows = (np.arange(176) + i * 128 - 24) % w; out[rows] += st[..., :3] / st[..., :3].mean((0, 1)) * wt; nn[rows] += st[..., 3:] * wt; ww[rows] += wt
    out /= ww; nn /= ww; nn -= nn.mean((0, 1)); c = np.rot90(out); n = np.rot90(nn); n = np.stack([-n[..., 1], n[..., 0]], -1); l = lum(c); c = c * (0.7 + 0.3 * l / blur(l, 5))[..., None]
    save('wood', mean_to(c, (102, 91, 76)), n * 1.1, 0.84 * np.ones(l.shape), nsize=(256, 512))
if want('shingle'):  # split cedar shingles, 16 uneven courses in 2.4 m. Alpha = paint or stain left on the wood, as on the clapboard
    S = 1024; H = S // 16; d = E + 'brown_planks_04_2k_jpg/brown_planks_04'; C = colour(d + '_diff_2k.jpg'); N = nrm(d + '_nor_2k.jpg'); r = np.random.default_rng(23); L = lum(C); L = L / np.maximum(blur(L, 60), 1e-3); src = np.rot90(np.dstack([np.clip(L, 0.35, 1.9), N[..., 1], N[..., 0]])).copy()
    ok = [(ROWS[k] + 30, ROWS[k + 1] - 34) for k in range(5)]; g = np.ones((S, S)); nx = np.zeros((S, S)); tone = np.ones((S, S)); hue = np.zeros((S, S)); gap = np.zeros((S, S)); butt = np.zeros((S, S)); yy = np.mgrid[0:S, 0:S][0] % H
    for b in range(16):
        ws = []; left = S
        while left > 0: w = int(np.clip(r.normal(74, 26), 34, 122)); w = left if left - w < 34 else w; ws.append(w); left -= w
        x = int(r.integers(0, S)); y0 = b * H
        for w in ws:
            a, z = ok[int(r.integers(0, 5))]; sw = min(int(w * 2.3), z - a); sx = int(r.integers(a, max(a + 1, z - sw))); sy = int(r.integers(0, 2048 - 150)); patch = src[sy:sy + 150, 2047 - sx - sw:2047 - sx]; im = np.stack([np.asarray(Image.fromarray(patch[..., i].astype(np.float32)).resize((w, H), Image.LANCZOS)) for i in range(3)], -1); ix = (x + np.arange(w)) % S; sl = np.ix_(range(y0, y0 + H), ix)
            g[sl] = im[..., 0]; nx[sl] = im[..., 1] * 0.7; tone[sl] = np.clip(r.normal(1, 0.15), 0.62, 1.4); hue[sl] = r.normal(0, 1); e = np.minimum(np.arange(w), w - 1 - np.arange(w)); gap[sl] = ss(2.4, 0.6, e)[None]; butt[sl] = r.normal(0, 1.6) + (np.arange(w) / w - 0.5) * r.normal(0, 2.2); x += w
    fy = (yy + 0.5 - np.roll(butt, 0, 0) * ss(H * 0.6, H, yy)) / H; edge = ss(0.93, 0.985, fy); shade = ss(0.17, 0.0, yy / H); under = ss(0.985, 1.0, fy)
    v = tone * (0.45 + 0.55 * g); v *= 1 + 0.10 * edge; v *= 1 - 0.6 * shade; v *= 1 - 0.72 * gap; v *= 1 - 0.7 * under; v *= 1 - 0.22 * noise((S, S), 2, 200, 91, 0.7, (1, 8)); v *= 0.9 + 0.2 * noise(S, 1, 8, 92, 1.0)
    worn = np.clip(ss(0.70, 0.86, noise((S, S), 4, 300, 93, 0.8, (1, 0.35)) * 0.72 + 0.16 * ss(0.5, 1.0, yy / H) + 0.14 * np.clip(hue, -1, 1) * 0.5 + 0.07) + 0.5 * gap, 0, 1); c = v[..., None] * (np.array([1, 0.985, 0.96]) + hue[..., None] * np.array([0.022, 0.0, -0.028]))
    h = fy * 2.2 - gap * 1.5 - under * 1.5 + 0.35 * np.minimum(g, 1.6); c = c * (lin(np.array(178 / 255)) / lum(c).mean()); save('shingle', c, np.stack([nx, np.zeros_like(nx)], -1) + slope(blur(h, 0.8), 0.7), 0.86 * np.ones((S, S)), alpha=0.25 + 0.75 * (1 - worn), nsize=768)
if want('roof'):     # three-tab asphalt shingles, 3 m tile: 24 courses, moss creeping along the laps
    S = 1024; r = np.random.default_rng(12); g = lum(colour(K + 'concrete_floor_01/concrete_floor_01_diff_1k.jpg', 512)); g = np.tile(g / g.mean(), (2, 2)); yy, xx = np.mgrid[0:S, 0:S].astype(float); wob = (noise(S, 4, 60, 81) - 0.5) * 3.0; co = S / 24; row = np.floor((yy + wob * 0.5) / co); fy = ((yy + wob * 0.5) / co) % 1
    tw = S / 10; off = (row % 2) * tw / 2 + np.array([r.random() * 6 for _ in range(25)])[row.astype(int) % 24]; tx = (xx + off) / tw; ft = tx % 1; tid = (np.floor(tx).astype(int) % 10) + (row.astype(int) % 24) * 10; tone = (0.72 + 0.5 * r.random(240))[tid]; slot = ss(3.2, 1.2, np.minimum(ft, 1 - ft) * tw) * ss(0.12, 0.2, fy)
    v = (0.62 + 0.38 * np.minimum(g, 2.2)) * tone; lip = ss(0.90, 0.98, fy); shade = ss(0.16, 0.0, fy); v *= 1 + 0.18 * lip; v *= 1 - 0.62 * shade; v *= 1 - 0.75 * slot; v *= 1 - 0.3 * ss(0.6, 0.95, noise((S, S), 2, 60, 82, 0.8, (1, 6)))
    c = v[..., None] * np.array([1.0, 0.985, 0.95]); m = flat(colour(E + 'aerial_grass_rock_2k_jpg/aerial_grass_rock_diff_2k.jpg', S), 120); m = mossy(m, (66, 74, 36)); mk = ss(0.66, 0.8, noise(S, 2, 24, 83, 1.0) * 0.72 + noise(S, 60, 300, 84, 0.2) * 0.2 + 0.2 * ss(0.3, 0.02, fy)); c = mix(c * lin(np.array(74 / 255)) / lum(c).mean(), m, mk * 0.9)
    h = fy * 1.6 - slot * 1.2 + mk * 0.9 + 0.12 * np.minimum(g, 2); save('roof', mean_to(c, (72, 72, 66)), slope(blur(h, 0.9), 0.75), 0.93 * np.ones((S, S)), nsize=512)

# ---------------------------------------------------------------- the waterfront: decks, sheet iron, rusted plate
def RUST(t):   # 0 dark scale, 0.5 brown, 1 the dusty orange of new rust
    k = lambda *c: np.ones(t.shape + (1,)) * lin(np.array(c) / 255); return mix(mix(k(52, 36, 29), k(104, 66, 43), ss(0.1, 0.55, t)), k(150, 100, 64), ss(0.62, 1.0, t))
if want('deck'):     # pier planks gone silver, 2 m tile, twelve boards running along u (wood_floor_deck, its stain graded out)
    S = 1024; d = K + 'wood_floor_deck/wood_floor_deck'; c0 = colour(d + '_diff_1k.jpg', S); n = nrm(d + '_nor_gl_1k.jpg', S); L = lum(c0); r = np.random.default_rng(61); yy, xx = np.mgrid[0:S, 0:S]
    row = gray(d + '_rough_1k.jpg', S).mean(1); hi = row > row.mean() + 1.2 * row.std(); lab, m = ndi.label(np.roll(hi, 40)); mid = sorted((int(round(v[0])) - 40) % S for v in ndi.center_of_mass(np.roll(hi, 40), lab, range(1, m + 1))); keep = [mid[0]]
    for v in mid[1:]: keep += [v] if v - keep[-1] > 40 else []
    ids = np.searchsorted(keep, np.arange(S)) % len(keep); dist = np.min([np.abs((np.arange(S) - k + S // 2) % S - S // 2) for k in keep], 0)
    det = np.clip(L / np.maximum(blur(L, 26), 1e-4), 0.35, 1.9); tone = 0.78 + 0.42 * r.random(len(keep)); hue = r.normal(0, 1, len(keep)); v = tone[ids][:, None] * (0.42 + 0.58 * det ** 0.75); v *= 1 - 0.2 * noise((S, S), 2, 200, 62, 0.7, (0.18, 1)); v *= 0.88 + 0.24 * noise(S, 1, 9, 63, 1.0)
    gap = ss(6.5, 2.6, dist[:, None] + (noise(S, 6, 200, 64, 0.6) - 0.5) * 3.0); jx = r.integers(0, S, len(keep)); joint = np.abs((xx - jx[ids][:, None] + S // 2) % S - S // 2); gap = np.maximum(gap, ss(3.2, 1.2, joint))
    nail = np.zeros((S, S)); tops = np.array(keep)
    for i, y0 in enumerate(tops):
        h = (tops[(i + 1) % len(tops)] - y0) % S or S
        for jj in range(4):
            for f in (0.24, 0.76): X, Y = int(jj * 256 + 128 + r.normal(0, 4)), int(y0 + h * f + r.normal(0, 2)); nail = np.maximum(nail, ss(3.0, 1.4, np.hypot((xx - X + S // 2) % S - S // 2, (yy - Y + S // 2) % S - S // 2)))
    bleed = np.clip(ndi.gaussian_filter(nail, (3, 14), mode='wrap') * 9, 0, 1); c = v[..., None] * (np.array([1.0, 0.955, 0.875]) + (hue[ids][:, None, None] * np.array([0.03, 0.0, -0.035]))); c *= (1 - 0.35 * bleed)[..., None]; c = mix(c, np.ones_like(c) * lin(np.array([58, 40, 30]) / 255) * 2.2, nail * 0.8)
    alg = ss(0.56, 0.8, noise(S, 3, 70, 65, 0.9)) * (0.35 + 0.65 * ss(26, 5, dist)[:, None]); c = mix(c, c * np.array([0.62, 0.78, 0.42]), alg * 0.75); c *= (1 - 0.86 * gap)[..., None]
    h = -gap * 2.0 - nail * 0.5; save('deck', mean_to(c, (108, 102, 91)), n * 0.7 * np.array([1, 1]) + slope(blur(h, 0.9), 0.6) + slope(blur(det, 0.7), 0.35), 0.86 - 0.05 * alg, nsize=768)
if want('iron'):     # corrugated iron, ribs upright, 2.4 m tile: 32 waves, sheets of eight lapped at the edges, nail rows every 60 cm. The picture is bare zinc; where the rust sits goes in the third panel
    S = 1024; r = np.random.default_rng(71); yy, xx = np.mgrid[0:S, 0:S]; wv = 2 * np.pi * xx / 32; streak = noise((S, S), 4, 260, 77, 0.8, (1, 11)); bloom = noise((S, S), 2, 160, 73, 0.7, (1, 5))   # (each sheet's own tone and its share of rust are dealt out by the shader, OXIDE in 03_render.js)
    zinc = 0.36 * (0.88 + 0.24 * noise((S, S), 20, 300, 72, 0.4)) * (0.82 + 0.34 * bloom) * (1 - 0.24 * streak)
    side = xx % 256; lap = ss(6, 1, side); end = (yy % 512); seed = np.zeros((S, S)); seed[ss(8, 2, np.abs(end - 4)) > 0.5] = 0.62; nails = np.zeros((S, S))
    for ky in range(4):
        for kx in range(16): X, Y = kx * 64 + 8, ky * 256 + 120 + r.normal(0, 3); dd = np.hypot((xx - X + S // 2) % S - S // 2, (yy - Y + S // 2) % S - S // 2); seed = np.maximum(seed, ss(5, 2, dd) * r.uniform(0.3, 1.0)); nails = np.maximum(nails, ss(4.2, 2.4, dd))
    run = seed.copy(); acc = np.zeros(S)
    for t in range(2 * S): y = t % S; acc = np.maximum(acc * 0.9915, seed[y]); run[y] = np.maximum(run[y], acc) if t >= S else run[y]
    run = ndi.gaussian_filter(run, (6, 2.6), mode='wrap'); patchy = noise((S, S), 3, 60, 74, 1.0, (1, 3.0)); fine = noise((S, S), 30, 300, 75, 0.6, (1, 2))
    p = 0.55 * patchy + 0.3 * streak + 0.5 * run * (0.5 + 0.7 * streak) + 0.12 * ss(18, 2, side) + 0.2 * ss(46, 4, end) * (0.4 + streak) + 0.14 * fine + 0.25 * nails; p = (np.argsort(np.argsort(p.ravel())) / (S * S - 1.0)).reshape(S, S)   # ranked: a sheet that keeps p > 1 - k is k rusted
    c = zinc[..., None] * np.array([0.985, 1.0, 1.0]); c *= (0.8 + 0.2 * np.sin(wv))[..., None]; c *= (1 - 0.6 * lap)[..., None]; c *= (1 - 0.45 * ss(9, 1, end))[..., None]; c *= (1 - 0.35 * nails)[..., None]
    n = np.stack([-np.cos(wv) * 0.62, np.zeros((S, S))], -1) + slope(blur(-lap * 1.2 - ss(5, 1, end) * 1.2 + nails * 0.8 + fine * 0.2, 0.8), 0.6); save('iron', c, n, p, nsize=768)
if want('rust'):     # plate steel left in the rain, 2 m tile: layered scale, runs, the last flakes of grey paint
    S = 768; a = noise((S, S), 1, 60, 81, 1.1, (1, 1.8)); b = noise((S, S), 24, 300, 82, 0.6); run = noise((S, S), 3, 240, 83, 0.85, (1, 8)); t = np.clip(0.06 + 0.4 * a + 0.4 * run + 0.18 * b, 0, 1); c = RUST(t); c *= (1 - 0.38 * ss(0.55, 0.95, noise((S, S), 1, 50, 84, 1.0, (1, 3))))[..., None]
    pt = ss(0.82, 0.86, noise((S, S), 2, 60, 85, 1.0) + (b - 0.5) * 0.16); c = mix(c, np.ones_like(c) * lin(np.array([118, 120, 114]) / 255) * (0.75 + 0.3 * run)[..., None], pt * 0.8); h = 0.6 * a + 0.35 * b + pt * 0.5; save('rust', c, slope(blur(h, 1.0), 1.0), 0.9 - 0.25 * pt, q=62, nsize=384)

# ---------------------------------------------------------------- bark and rock
if want('bark'):     # conifer trunk: ridged, grey-brown (bark_brown_02 with the green and the pale strip graded out), 1 m tile
    d = E + 'bark_brown_02_2k_jpg/bark_brown_02'; S = 1024; c = flat(colour(d + '_diff_2k.jpg', S), 60); a = gray(d + '_ao_2k.jpg', S); g = lum(c)[..., None]; c = g * np.array([1.12, 0.95, 0.78]) * 0.75 + c * 0.25; c = c * (0.35 + 0.65 * a)[..., None]
    save('bark', mean_to(c, (76, 62, 50)), nrm(d + '_nor_2k.jpg', S) * 1.25, 0.9 * np.ones((S, S)), nsize=512)
if want('barkmoss'): # bigleaf maple and alder: the same scan with its real moss kept and deepened
    d = E + 'bark_brown_02_2k_jpg/bark_brown_02'; S = 1024; c = flat(colour(d + '_diff_2k.jpg', S), 90); a = gray(d + '_ao_2k.jpg', S); m = flat(colour(E + 'aerial_grass_rock_2k_jpg/aerial_grass_rock_diff_2k.jpg', S), 120); m = mossy(m, (66, 72, 32)); rel = lum(c) / np.maximum(blur(lum(c), 12), 1e-3); m = m * (0.45 + 0.55 * np.clip(rel, 0.3, 1.8))[..., None] * (0.55 + 0.45 * a)[..., None]; c = mean_to(c, (88, 82, 66)) * (0.4 + 0.6 * a)[..., None]
    k = ss(0.42, 0.72, noise((S, S), 2, 60, 91, 1.0, (1.6, 1)) * 0.6 + noise(S, 60, 300, 92, 0.2) * 0.2 + 0.2 * np.clip(rel, 0.2, 1.4)) * 0.78; save('barkmoss', mean_to(mix(c, m, k), (80, 78, 54)), nrm(d + '_nor_2k.jpg', S) * (1.15 - 0.5 * k)[..., None], 0.92 * np.ones((S, S)), nsize=512)
if want('rock'):     # shore rocks, boulders, riprap (mossy_rock)
    d = E + 'mossy_rock_2k_jpg/mossy_rock'; S = 512; c = flat(colour(d + '_diff_2k.jpg', S), 80); g = lum(c)[..., None]; c = g + (c - g) * 0.7; save('rock', mean_to(c, (92, 92, 82)), nrm(d + '_nor_2k.jpg', S), 0.8 * np.ones((S, S)))

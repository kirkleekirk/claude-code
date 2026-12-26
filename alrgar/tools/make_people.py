#!/usr/bin/env python3
"""Builds Alrgar's townsfolk (assets/people/bodies.bin and atlas.webp) from the CC0 MakeHuman data.

usage: make_people.py PACKS_DIR CACHE_DIR build NAME...   shapes, dresses, bakes and simplifies each person (cached)
       make_people.py PACKS_DIR CACHE_DIR pack            joins the cached people into the two asset files
PACKS_DIR/ara = the npm package ara3d-data (MakeHuman base mesh, shapes, clothes, hair and skins, all CC0 1.0).
"""
import sys, os, gzip, struct, json, heapq
import numpy as np
from PIL import Image
from scipy import ndimage as ndi, sparse
A = sys.argv[1] + '/ara/package/assets/'; CACHE = sys.argv[2]; MODE = sys.argv[3]; os.makedirs(CACHE, exist_ok=True)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'people'); CELL = 640
lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((np.maximum(s, 0) + 0.055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - 0.055)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hexc = lambda h: lin(np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255)

# ---------------------------------------------------------------- data files
def load(f):
    b = gzip.decompress(open(A + f, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); d = b[8 + n:]
    T = {'Float32Array': '<f4', 'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Int16Array': '<i2', 'Uint8Array': 'u1'}
    return h['meta'], {a['name']: np.frombuffer(d, T[a['type']], a['length'], a['offset']) for a in h['arrays']}

# ---------------------------------------------------------------- the cast
R, N = 'casual', None
CAST = {
    'logger':  dict(cm=183, sex=1, age=41, mus=.78, wt=.62, ht=.66, skin='middleage_caucasian_male', outfit='male_casualsuit03', shoes='shoes01', top='plaid', pants='denim', beard=.95, hair=0x4e3a29, hairmesh='short02', brow='eyebrow010', seed=3),
    'vest':    dict(cm=178, sex=1, age=31, mus=.55, wt=.46, ht=.60, skin='young_caucasian_male2', outfit='male_casualsuit05', shoes='shoes02', top='vest', pants='denim', beard=.35, hair=0x4e3622, hairmesh='short04', brow='eyebrow006', seed=8),
    'overall': dict(cm=175, sex=1, age=52, mus=.62, wt=.78, ht=.52, race='african', skin='middleage_african_male', outfit='male_worksuit01', shoes='shoes01', top='thermal', pants='overall', beard=.30, hair=0x2c2622, brow='eyebrow009', seed=14, eyes='darkbrown'),
    'coat':    dict(cm=180, sex=1, age=47, mus=.50, wt=.56, ht=.62, skin='middleage_caucasian_male', outfit='toigo_male_double-breasted_suit', shoes='shoes04', top='wool', pants='twill', tie=(.13, .035, .03), under=(.30, .29, .27), long=1.7, beard=.18, hair=0x49382a, hairmesh='short04', brow='eyebrow007', seed=21),
    'oldman':  dict(cm=171, sex=1, age=74, mus=.36, wt=.50, ht=.44, skin='old_caucasian_male', outfit='toigo_male_double-breasted_suit', shoes='shoes04', top='canvas', pants='twill', under=(.20, .055, .04), beard=.30, hair=0xb4aea4, hairmesh='short04', brow='eyebrow011', seed=5),
    'young':   dict(cm=179, sex=1, age=20, mus=.46, wt=.38, ht=.62, skin='young_caucasian_male', outfit='male_casualsuit03', shoes='shoes06', top='plaid', pants='denim', beard=0, hair=0x6a4c30, hairmesh='short01', brow='eyebrow001', seed=31),
    'mia':     dict(cm=166, sex=0, age=33, mus=.45, wt=.48, ht=.50, skin='middleage_caucasian_female', outfit='male_casualsuit03', shoes='shoes01', top='plaid', pants='denim', hair=0x523c2b, hairmesh='culturalibre_hair_01', brow='eyebrow004', seed=41, mild=0.5, look={'mouth/mouth-angles-up': 0.35, 'eyebrows/eyebrows-angle-up': 0.4, 'head/head-oval': .3}),
    'student': dict(cm=163, sex=0, age=18, mus=.42, wt=.42, ht=.46, race='asian', skin='young_asian_female', outfit='male_casualsuit05', shoes='shoes06', top='vest', pants='denim', hair=0x2e2622, hairmesh='toigo_blunt_bob_with_bangs', brow='eyebrow002', seed=52, eyes='darkbrown', mild=0.25, look={'mouth/mouth-angles-up': 0.35, 'eyebrows/eyebrows-angle-up': 0.5, 'head/head-oval': .3}),
    'lady':    dict(cm=165, sex=0, age=50, mus=.42, wt=.60, ht=.46, skin='middleage_caucasian_female', outfit='toigo_female_double-breasted_suit', shoes='shoes04', top='wool', pants='twill', under=(.42, .38, .32), long=1.8, hair=0x6b472f, hairmesh='toigo_curled_under_bob', brow='eyebrow003', seed=63, mild=0.35, look={'mouth/mouth-angles-up': 0.4, 'eyebrows/eyebrows-angle-up': 0.4, 'head/head-oval': .4}),
    'granny':  dict(more=900, cm=158, sex=0, age=73, mus=.34, wt=.56, ht=.34, skin='old_caucasian_female', outfit='female_elegantsuit01', shoes='shoes04', top='blouse', pants='skirt', tights=(.035, .03, .028), hair=0xc0bab0, hairmesh='short02', brow='eyebrow005', seed=74, mild=0.5, look={'mouth/mouth-angles-up': 0.5, 'eyebrows/eyebrows-angle-up': 0.35, 'head/head-round': .3}),
    'elder':   dict(cm=177, sex=1, age=62, mus=.55, wt=.60, ht=.58, skin='old_caucasian_male', outfit='male_casualsuit05', shoes='shoes01', top='vest', pants='denim', beard=1.0, hair=0x9a948a, hairmesh='short01', brow='eyebrow012', seed=85),
    'slicker': dict(more=900, cm=181, sex=1, age=38, mus=.60, wt=.55, ht=.60, boxy=.75, skin='young_caucasian_male2', outfit='toigo_male_double-breasted_suit', shoes='shoes02', top='rubber', pants='twill', long=2.15, under=(.11, .10, .09), beard=.42, hair=0x4a3626, brow='eyebrow010', seed=131),
    'arne':    dict(cm=177, sex=1, age=66, mus=.62, wt=.70, ht=.56, boxy=1, skin='old_caucasian_male', outfit='toigo_male_double-breasted_suit', shoes='shoes02', top='rubber', pants='twill', long=2.0, under=(.035, .045, .07), beard=1.0, hair=0xa9a398, brow='eyebrow012', seed=59, eyes='blue'),
    'clear':   dict(cm=177, sex=1, age=36, mus=.48, wt=.46, ht=.55, skin='young_caucasian_male', outfit='male_casualsuit02', shoes='shoes04', top='jersey', pants='track', beard=0, hair=0x6a5034, hairmesh='short04', brow='eyebrow001', seed=149),
    'june':    dict(more=1600, cell=1280, roots_d=.62, cm=167, sex=0, age=31, mus=.46, wt=.52, ht=.48, skin='young_caucasian_female2', outfit='female_elegantsuit01', shoes='shoes04', top='uniform', pants='skirt', apron=1, tights=(.32, .20, .13), hair=0x7a4a2c, hairmesh='rehmanpolanski_hair_bun_brown', brow='eyebrow008', seed=107, mild=.7, look={'mouth/mouth-angles-up': .45, 'head/head-age-decr': .2, 'eyebrows/eyebrows-angle-up': .25}),
    'runner':  dict(cm=171, sex=0, age=29, mus=.62, wt=.42, ht=.55, skin='young_caucasian_female2', outfit='male_casualsuit02', shoes='shoes05', top='jersey', pants='track', hair=0x8a6238, hairmesh='ponytail01', brow='eyebrow004', seed=118, mild=0.35, look={'mouth/mouth-angles-up': 0.3, 'eyebrows/eyebrows-angle-up': 0.4, 'head/head-oval': .3}),
    'lottie':  dict(cm=164, sex=0, age=19, mus=.42, wt=.46, ht=.48, skin='young_caucasian_female', outfit='female_elegantsuit01', shoes='shoes04', top='blouse', pants='skirt', hem=1.34, full=.2, tights=(.42, .30, .23), hair=0x6e4a30, hairmesh='toigo_curled_under_bob', brow='eyebrow004', seed=1959, eyes='green', mild=.35, look={'head/head-oval': .5, 'head/head-age-decr': .4, 'mouth/mouth-angles-up': .4, 'eyebrows/eyebrows-angle-up': .4}),
    'molly':   dict(more=900, cm=131, sex=0, age=9, mus=.42, wt=.44, ht=.48, skin='young_caucasian_female', outfit='toigo_female_double-breasted_suit', shoes='shoes02', top='rubber', pants='twill', under=(.40, .38, .36), long=2.9, boxy=.8, hair=0x4a3826, hairmesh='long01', brow='eyebrow001', seed=31, eyes='blue', mild=.2, look={'head/head-round': .5, 'head/head-age-decr': .8, 'mouth/mouth-angles-up': .15, 'eyebrows/eyebrows-angle-up': .5}),
    'wade':    dict(more=1100, cm=184, sex=1, age=37, mus=.62, wt=.52, ht=.60, prop=.2, long=1.55, crop=.011, tune={'nose/nose-scale-depth-decr': .45, 'nose/nose-hump-decr': .5}, cell=1280, skin='middleage_caucasian_male', outfit='male_casualsuit05', shoes='shoes01', top='field', pants='denim', under=(.085, .10, .125), beard=.5, hair=0x463426, hairmesh='short04', brow='eyebrow012', seed=67, eyes='grey'),
    'gus':     dict(more=3400, cell=1280, cm=186, sex=1, age=66, mus=.58, wt=.80, ht=.60, boxy=.8, skin='old_caucasian_male', outfit='male_casualsuit05', shoes='shoes01', top='plaid', pants='twill', long=1.5, weave='ribbed', under=(.25, .235, .20), beard=1.0, bush=1, hair=0xb2aaa0, hairmesh='short04', brow='eyebrow012', seed=1933, eyes='blue', mild=.8),
    'tallman': dict(more=1100, cell=1280, cm=188, sex=1, age=55, mus=.60, wt=.68, ht=.62, skin='middleage_caucasian_male', outfit='male_casualsuit05', shoes='shoes04', top='duty', pants='twill', law=1, under=(.31, .235, .145), tie=(.040, .026, .018), stache=1, roots=.92, hair=0x8f8a80, hairmesh='short04', brow='eyebrow012', seed=211, eyes='grey'),
    'lorraine': dict(more=1500, cell=1280, roots_d=.5, cm=162, sex=0, age=66, mus=.30, wt=.46, ht=.38, skin='old_caucasian_female', outfit='toigo_female_double-breasted_suit', shoes='shoes04', top='quilt', pants='twill', under=(.42, .30, .20), long=2.25, hair=0xb08a62, perm=1, hairmesh='afro01', brow='eyebrow005', seed=961, eyes='brown', mild=.5, stick=(.40, .085, .075), look={'mouth/mouth-angles-down': .3, 'head/head-oval': .7, 'eyebrows/eyebrows-angle-up': .6, 'eyebrows/eyebrows-trans-up': .5, 'chin/chin-width-decr': .55, 'chin/chin-bones-decr': .5, 'nose/nose-scale-horiz-decr': .4, 'cheek/l-cheek-bones-incr': .4, 'cheek/r-cheek-bones-incr': .4, 'eyes/l-eye-bag-incr': .5, 'eyes/r-eye-bag-incr': .5, 'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35}),
    'constance': dict(more=1100, cm=167, sex=0, age=74, mus=.34, wt=.38, ht=.52, skin='old_caucasian_female', outfit='toigo_female_double-breasted_suit', shoes='shoes04', top='wool', pants='twill', under=(.50, .47, .42), long=2.2, hair=0xd6d1c8, hairmesh='rehmanpolanski_hair_bun_brown', brow='eyebrow005', seed=1889, eyes='grey', mild=.25, roots=.5, look={'head/head-oval': .7, 'mouth/mouth-angles-down': .15, 'eyebrows/eyebrows-angle-up': .3}),
    'eli':     dict(more=900, cm=181, sex=1, age=23, mus=.44, wt=.40, ht=.64, boxy=.7, skin='young_caucasian_male', outfit='toigo_male_double-breasted_suit', shoes='shoes02', top='rubber', pants='twill', long=2.05, under=(.31, .235, .145), tie=(.040, .026, .018), closed=(.42, .280, .020), beard=0, hair=0x8a5e38, hairmesh='short01', brow='eyebrow001', seed=24, eyes='green', mild=.45, look={'ears/l-ear-wing-incr': .5, 'ears/r-ear-wing-incr': .5, 'ears/l-ear-shape-pointed': -.45, 'ears/r-ear-shape-pointed': -.45, 'ears/l-ear-scale-incr': .2, 'ears/r-ear-scale-incr': .2, 'head/head-age-decr': .45, 'head/head-oval': .3, 'neck/neck-scale-horiz-decr': .5, 'chin/chin-width-decr': .3, 'mouth/mouth-angles-up': .3, 'eyebrows/eyebrows-angle-up': .7}),
    'kid':     dict(cm=136, sex=1, age=9.5, mus=.45, wt=.46, ht=.50, skin='young_caucasian_male', outfit='male_casualsuit03', shoes='shoes06', top='plaid', pants='denim', hair=0x8a6a44, hairmesh='short02', brow='eyebrow002', seed=96, mild=0.35, look={'mouth/mouth-angles-up': 0.3, 'eyebrows/eyebrows-angle-up': 0.4, 'head/head-round': .4, 'head/head-age-decr': .5}),
}

# ---------------------------------------------------------------- the body: MakeHuman's shape sums
TUNE = {'m': {'armslegs/upperlegs-height-decr': .5, 'armslegs/lowerlegs-height-decr': .7, 'torso/torso-vshape-decr': .3, 'limb/upperleg-scale-horiz-incr': .4, 'limb/upperleg-scale-depth-incr': .3, 'limb/lowerleg-scale-horiz-incr': .4, 'limb/lowerleg-scale-depth-incr': .2},
        'f': {'armslegs/upperlegs-height-decr': .25, 'armslegs/lowerlegs-height-decr': .35, 'limb/upperleg-scale-horiz-incr': .25, 'limb/lowerleg-scale-horiz-incr': .5, 'limb/lowerleg-scale-depth-incr': .35}}
def shape(o, base, tg):
    meta, arr = tg; P = base['positions'].reshape(-1, 3).astype(np.float64).copy(); a = o['age']; af = np.interp(a, [1, 10, 25, 90], [0, .1875, .5, 1])
    old = max(0, af * 2 - 1); young = min(1, max(0, (af - .1875) * 3.2)) if af < .5 else 1 - old; child = 0 if af >= .5 else max(0, 1 - young); age = {'old': old, 'young': young, 'child': child}; sex = {'male': o['sex'], 'female': 1 - o['sex']}
    three = lambda v, n: {'max' + n: max(0, v * 2 - 1), 'min' + n: max(0, 1 - v * 2), 'average' + n: 1 - abs(v * 2 - 1)}
    mus, wt = three(o['mus'], 'muscle'), three(o['wt'], 'weight'); ht = {'maxheight': max(0, o['ht'] * 2 - 1), 'minheight': max(0, 1 - o['ht'] * 2)}; pr = {'idealproportions': o.get('prop', .35)}
    def add(n, f):
        if f < 1e-4 or n not in meta['targets']: return
        s, c, q = meta['targets'][n]; i = np.cumsum(arr['idx'][s:s + c].astype(np.int64))
        for k, ax in enumerate('xyz'): d = np.cumsum(arr[ax + 'lo'][s:s + c].astype(np.int64) | (arr[ax + 'hi'][s:s + c].astype(np.int64) << 8)) & 65535; P[i, k] += np.where(d > 32767, d - 65536, d) * q * f
    for sx, fs in sex.items():
        for ag, fa in age.items():
            add(f"macrodetails/{o.get('race', 'caucasian')}-{sx}-{ag}", fs * fa)
            for m, fm in mus.items():
                for w, fw in wt.items():
                    add(f'macrodetails/universal-{sx}-{ag}-{m}-{w}', fs * fa * fm * fw)
                    for h, fh in ht.items(): add(f'macrodetails/height/{sx}-{ag}-{m}-{w}-{h}', fs * fa * fm * fw * fh)
                    for p, fp in pr.items(): add(f'macrodetails/proportions/{sx}-{ag}-{m}-{w}-{p}', fs * fa * fm * fw * fp)
    # built like people who work for a living: the MakeHuman grown-up has legs at the long end and trousers like stockings
    if a >= 14:
        for n, f in {**TUNE['m' if o['sex'] > .5 else 'f'], **o.get('tune', {})}.items():
            for q in ([f'{n.split("/")[0]}/{sd}-{n.split("/")[1]}' for sd in 'lr'] if n.startswith('limb/') else [n]): add(q.replace('limb/', 'armslegs/'), f)
    r = np.random.default_rng(o['seed']); face = [n for n in meta['targets'] if n.split('/')[0] in ('nose', 'head', 'chin', 'cheek', 'forehead', 'mouth', 'ears', 'eyes') and not any(k in n for k in ('trans-in', 'trans-out', 'age', 'angle', 'epicanthus'))]
    pairs = {}
    for n in face: pairs.setdefault(n.split('/')[1].replace('l-', '').replace('r-', '').rsplit('-', 1)[0], []).append(n)
    keys = sorted(pairs)
    for k in r.permutation(len(keys))[:26]:     # everybody gets a face of their own
        side = sorted({n.rsplit('-', 1)[1] for n in pairs[keys[k]]}); s = side[int(r.integers(0, len(side)))]; f = (0.15 + 0.42 * r.random() * (0.6 if a < 14 else 1)) * o.get('mild', 1)
        for n in pairs[keys[k]]:
            if n.endswith(s): add(n, f)
    for n, f in o.get('look', {}).items(): add(n, f)
    return P * 0.1

# ---------------------------------------------------------------- a natural standing pose, fingers relaxed
LODS = (8600, 2000, 480)
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']
def reduce_bone(n):
    s = 'L' if n.endswith('.L') else 'R'; b = n.split('.')[0]
    if b in ('root', 'pelvis'): return {'hips': 1}
    if b in ('spine05', 'spine04'): return {'spine': 1}
    if b.startswith('spine') or b in ('clavicle', 'breast'): return {'chest': 1}
    if b == 'shoulder01': return {'chest': .5, 'uarm' + s: .5}
    if b.startswith('neck'): return {'neck': 1}
    for p, t in (('upperarm', 'uarm'), ('lowerarm', 'farm'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'foot')):
        if b.startswith(p): return {t + s: 1}
    return {'head': 1}
def rot(ax, a): ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def between(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); return rot(c, np.arctan2(np.linalg.norm(c), a @ b)) if np.linalg.norm(c) > 1e-6 else np.eye(3)
def pose_setup(P, meta, grip=False):      # grip: the hand closed round a cup or a handle; otherwise it hangs, fingers softly bent and the thumb beside them
    J = {k: P[v].mean(0) for k, v in meta['joints'].items()}; bones = {b['name']: b for b in meta['bones']}; par = {n: b['parent'] for n, b in bones.items()}; head = {n: J[b['head']] for n, b in bones.items()}; tail = {n: J[b['tail']] for n, b in bones.items()}
    L = {n: np.eye(3) for n in bones}      # each bone's own turn, in the frame of its parent's turn
    for s, sg in (('.L', 1), ('.R', -1)):
        d = head['lowerarm01' + s] - head['upperarm01' + s]; want = np.array([sg * 0.17, -1, 0.03]); full = between(d, want); ax = np.array([0, 0, 1.0]); ang = np.arctan2(np.linalg.norm(np.cross(d, want)), d @ want)
        L['shoulder01' + s] = rot(ax, -sg * ang * 0.32); L['upperarm01' + s] = L['shoulder01' + s].T @ full
        fa = full @ (head['wrist' + s] - head['lowerarm01' + s]); L['lowerarm01' + s] = full.T @ between(fa, np.array([sg * .03, -1, .2])) @ full
        d = head['foot' + s] - head['upperleg01' + s]; Rz = rot(np.array([0, 0, 1.0]), -sg * (np.arctan2(sg * d[0], -d[1]) - .006)); L['upperleg01' + s] = Rz; L['foot' + s] = Rz.T @ rot(np.array([0, 1.0, 0]), sg * .12)
        W = head['finger3-1' + s] - head['wrist' + s]; side = head['finger2-1' + s] - head['finger5-1' + s]; palm = np.cross(W, side); palm = palm if palm @ np.array([0, -1, 0]) > 0 else -palm
        for f in range(2, 6):
            for k, a in ((1, .34 + .05 * f), (2, .55), (3, .35)) if grip else ((1, .10 + .055 * f), (2, .34 + .03 * f), (3, .20)):
                n = f'finger{f}-{k}{s}'; dd = tail[n] - head[n]; L[n] = rot(np.cross(dd, palm), a)
        for k, a in ((1, .1), (2, .3), (3, .3)): n = f'finger1-{k}{s}'; dd = tail[n] - head[n]; L[n] = rot(np.cross(dd, palm), a if grip else .12)
        if not grip: n = f'finger1-1{s}'; dd = tail[n] - head[n]; L[n] = rot(np.cross(dd, W), .42) @ L[n]
    G, T = {}, {}
    def solve(n):
        if n in G: return
        p = par[n]
        if p is None: G[n], T[n] = np.eye(3), np.zeros(3); return
        solve(p); Rn = G[p] @ L[n]; h = G[p] @ head[n] + T[p]; G[n] = Rn; T[n] = h - Rn @ head[n]
    for n in bones: solve(n)
    order = [b['name'] for b in meta['bones']]; return np.stack([G[n] for n in order]), np.stack([T[n] for n in order]), order, {n: G[n] @ head[n] + T[n] for n in order}, {n: G[n] @ tail[n] + T[n] for n in order}
def skin(V, W, G, T): W = W.toarray(); return np.einsum('vb,bij,vj->vi', W, G, V) + W @ T

# ---------------------------------------------------------------- garments and other pieces fitted on the body
def fit(P, W, f):
    m, a = load(f); refs = a['refs'].reshape(-1, 3).astype(int); w = a['weights'].reshape(-1, 3).astype(np.float64); sc = np.array([abs(P[s[0], k] - P[s[1], k]) / s[2] if s else 0.1 for k, s in enumerate(m['scale'])])
    V = (P[refs] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * sc; n = len(refs); S = sparse.csr_matrix((w.ravel(), (np.repeat(np.arange(n), 3), refs.ravel())), (n, len(P)))
    T, U = tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); S = S @ W; S.data = np.maximum(S.data, 0); S = sparse.diags(1 / np.maximum(np.asarray(S.sum(1)).ravel(), 1e-9)) @ S; return dict(V=V, W=S.tocsr(), T=T, U=U, uv=a['uvs'].reshape(-1, 2).astype(np.float64), dele=a['deleteVerts'].astype(int), mat=m.get('material', {}))
def tris(sz, fv, fu):
    T, U, o = [], [], 0
    for s in sz.tolist() if hasattr(sz, 'tolist') else sz:
        for k in range(1, s - 1): T.append((fv[o], fv[o + k], fv[o + k + 1])); U.append((fu[o], fu[o + k], fu[o + k + 1]))
        o += s
    return np.array(T, int), np.array(U, int)
def components(n, pairs): # union by sparse graph
    g = sparse.coo_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), (n, n)); return sparse.csgraph.connected_components(g, False)[1]
def normals(V, T):
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); n = np.zeros_like(V)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]

# ---------------------------------------------------------------- cloth
def noise(sh, s, r): n = ndi.gaussian_filter(r.standard_normal(sh), s, mode='wrap'); return n / max(n.std(), 1e-9)
def cloth(kind, u, v, r):      # u across, v down the garment, both in metres. Returns light (1 = plain) and how coarse the weave is
    if kind == 'plaid':        # buffalo-and-line flannel; the hue comes from the tint in the game
        q = lambda x: (np.abs(((x / 0.092) % 1) - 0.5) < 0.25).astype(float); L = lambda x, w: np.exp(-((((x / 0.092) % 1) - 0.5) / w) ** 2); s = 0.34 + 0.38 * q(u) + 0.38 * q(v); s = s + 0.5 * (L(u, .025) + L(v, .025)) * 0.6; tw = 0.06 * np.sin((u + v) * 2100); return np.clip(s + tw, 0.12, 1.3), 1
    if kind in ('wool', 'tweed'): return 0.86 + 0.08 * noise(u.shape, 0.8, r) + 0.07 * noise(u.shape, 3, r), 1
    if kind == 'rubber': return 0.95 + 0.03 * noise(u.shape, 6, r) + 0.05 * noise(u.shape, 2.2, r) * (noise(u.shape, 12, r) > .4), 1
    if kind == 'canvas': return 0.9 + 0.05 * noise(u.shape, 0.7, r) + 0.1 * noise(u.shape, 9, r), 1
    if kind == 'knit': return 0.86 + 0.13 * np.sin(u * 900), 1
    if kind == 'ribbed': return 0.88 + 0.12 * np.sin(u * 700), 1
    if kind == 'quilt':       # a housecoat: diamonds stitched through a thin wadding, a sprig of flowers printed in every other one
        a, b = (u + v) / .062, (u - v) / .062; f = lambda t: np.abs((t + .5) % 1 - .5); d = np.minimum(f(a), f(b)) * .062; puff = 1 - .42 * np.exp(-(d / .0042) ** 2) + .05 * np.clip(d / .02, 0, 1); ca, cb = (a % 1) - .5, (b % 1) - .5; odd = ((np.floor(a) + np.floor(b)) % 2) == 0; q = np.hypot(ca, cb); w = np.arctan2(ca, cb); fl = ss(.03, 0, q - .13 * (.55 + .45 * np.abs(np.cos(2.5 * w)))) * odd; return puff * (1 + .55 * fl - .5 * ss(.05, .03, q) * odd) * (1 + .02 * noise(u.shape, .8, r)), 1
    if kind == 'puffer': return 0.72 + 0.4 * np.abs(np.sin(v / 0.075 * np.pi)) ** 0.6, 1
    return 0.92 + 0.04 * noise(u.shape, 0.8, r), 1

# ---------------------------------------------------------------- simplification: half-edge collapse on quadrics, texture seams kept shut
def simplify(V, T, WU, weight, targets, F=None):   # WU: per corner texture-vertex ids. Returns {target: (T, WU)}
    T = T.tolist(); WU = WU.tolist(); n = len(V); X = V.tolist(); alive = [True] * len(T); vt = [set() for _ in range(n)]; Q = np.zeros((n, 10)); P = V; mv = np.zeros((n, 4)).tolist() if F is None else F.tolist()      # F: how a corner moves when the face does. Corners that move differently are not merged
    for i, t in enumerate(T):
        for k in t: vt[k].add(i)
    t = np.array(T); a, b, c = P[t[:, 0]], P[t[:, 1]], P[t[:, 2]]; nn = np.cross(b - a, c - a); ar = np.linalg.norm(nn, axis=1); nn /= np.maximum(ar, 1e-15)[:, None]; d = -(nn * a).sum(1); w = ar * weight[t].mean(1)
    q = np.stack([nn[:, 0] ** 2, nn[:, 0] * nn[:, 1], nn[:, 0] * nn[:, 2], nn[:, 0] * d, nn[:, 1] ** 2, nn[:, 1] * nn[:, 2], nn[:, 1] * d, nn[:, 2] ** 2, nn[:, 2] * d, d * d], 1) * w[:, None]
    for k in range(3): np.add.at(Q, t[:, k], q)
    edges = {}
    for i, tr in enumerate(T):
        for k in range(3): e = (tr[k], tr[(k + 1) % 3]); e = e if e[0] < e[1] else e[::-1]; edges.setdefault(e, []).append((i, k))
    for (u, v), L in edges.items():     # open borders and texture seams hold on to their line
        seam = len(L) == 1 or (len(L) == 2 and set((WU[L[0][0]][L[0][1]], WU[L[0][0]][(L[0][1] + 1) % 3])) != set((WU[L[1][0]][L[1][1]], WU[L[1][0]][(L[1][1] + 1) % 3])))
        if not seam: continue
        e = P[v] - P[u]; l = np.linalg.norm(e)
        if l < 1e-9: continue
        for i, k in L: m = np.cross(e, nn[i]); m /= max(np.linalg.norm(m), 1e-12); dd = -(m @ P[u]); q1 = np.array([m[0] ** 2, m[0] * m[1], m[0] * m[2], m[0] * dd, m[1] ** 2, m[1] * m[2], m[1] * dd, m[2] ** 2, m[2] * dd, dd * dd]) * l * l * (2.0 if len(L) == 1 else 0.6) * float(weight[u]); Q[u] += q1; Q[v] += q1
    Q = Q.tolist(); border = [False] * n
    for (u, v), L in edges.items():
        if len(L) == 1: border[u] = border[v] = True
    def err(u, v):
        x, y, z = X[v]; a = [p + s for p, s in zip(Q[u], Q[v])]; return max(0.0, a[0] * x * x + 2 * a[1] * x * y + 2 * a[2] * x * z + 2 * a[3] * x + a[4] * y * y + 2 * a[5] * y * z + 2 * a[6] * y + a[7] * z * z + 2 * a[8] * z + a[9]) + 8e-5 * sum((p - s) ** 2 for p, s in zip(mv[u], mv[v]))
    ver = [0] * n; H = []
    def push(u, v): H.append((err(u, v) + 1e-12 * sum((p - s) ** 2 for p, s in zip(X[u], X[v])), u, v, ver[u], ver[v]))
    for u, v in edges: push(u, v); push(v, u)
    heapq.heapify(H); cnt = len(T); out = {}; tg = sorted(targets, reverse=True)
    def snap(): return [T[i] for i in range(len(T)) if alive[i]], [WU[i] for i in range(len(T)) if alive[i]]
    while tg and cnt <= tg[0]: out[tg.pop(0)] = snap()
    while H and tg:
        e, u, v, a, b = heapq.heappop(H)
        if ver[u] != a or ver[v] != b or not vt[u]: continue
        shared = vt[u] & vt[v]
        if not shared: continue
        if border[u] and (not border[v] or len(shared) != 1): continue
        wm = {}
        for i in shared: wm[WU[i][T[i].index(u)]] = WU[i][T[i].index(v)]
        rest = vt[u] - shared
        if any(WU[i][T[i].index(u)] not in wm for i in rest): continue
        bad = False; nu = set()
        for i in rest:
            tr = T[i]; k = tr.index(u); p1, p2 = X[tr[(k + 1) % 3]], X[tr[(k + 2) % 3]]; o, z = X[u], X[v]; nu.update(tr)
            c = lambda A: ((p1[1] - A[1]) * (p2[2] - A[2]) - (p1[2] - A[2]) * (p2[1] - A[1]), (p1[2] - A[2]) * (p2[0] - A[0]) - (p1[0] - A[0]) * (p2[2] - A[2]), (p1[0] - A[0]) * (p2[1] - A[1]) - (p1[1] - A[1]) * (p2[0] - A[0]))
            n0, n1 = c(o), c(z); d0 = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]; l0 = (n0[0] ** 2 + n0[1] ** 2 + n0[2] ** 2) ** .5; l1 = (n1[0] ** 2 + n1[1] ** 2 + n1[2] ** 2) ** .5
            if l1 < 1e-10 or d0 < 0.25 * l0 * l1: bad = True; break
            if cnt > 1900:      # no long slivers: they stand off the shape they came from
                e2 = lambda A: max(sum((A[m] - p1[m]) ** 2 for m in range(3)), sum((A[m] - p2[m]) ** 2 for m in range(3)), sum((p1[m] - p2[m]) ** 2 for m in range(3)))
                a1 = e2(z)
                if l1 < .10 * a1 and l1 / a1 < .8 * l0 / max(e2(o), 1e-12): bad = True; break
        if bad: continue
        ring_u = {k for i in vt[u] for k in T[i]}; ring_v = {k for i in vt[v] for k in T[i]}
        if len((ring_u & ring_v) - {u, v}) > len(shared): continue       # would pinch the surface
        for i in shared: alive[i] = False; [vt[k].discard(i) for k in T[i]]; cnt -= 1
        for i in rest: k = T[i].index(u); T[i] = T[i][:k] + [v] + T[i][k + 1:]; WU[i] = WU[i][:k] + [wm[WU[i][k]]] + WU[i][k + 1:]; vt[v].add(i)
        vt[u] = set(); Q[v] = [p + s for p, s in zip(Q[u], Q[v])]; border[v] = border[v] or border[u]; ver[u] += 1; ver[v] += 1
        for k in {k for i in vt[v] for k in T[i]} - {v}:
            for x, y in ((v, k), (k, v)): heapq.heappush(H, (err(x, y) + 1e-12 * sum((p - s) ** 2 for p, s in zip(X[x], X[y])), x, y, ver[x], ver[y]))
        while tg and cnt <= tg[0]: out[tg.pop(0)] = snap()
    while tg: out[tg.pop(0)] = snap()
    return {k: (np.array(a, int), np.array(b, int)) for k, (a, b) in out.items()}

# ---------------------------------------------------------------- the face that moves: MakeHuman's own expressions, kept as one way per corner
def face_moves(o, tg, P, sc, eye, mouth):      # returns the way (metres) and which part: below 0 the eyes, above 0 the mouth, 0 nothing. The part's size carries a second movement along a fixed line: brows up, corners of the mouth out and up
    meta, arr = tg; race = 'african' if 'african' in o['skin'] else 'asian' if 'asian' in o['skin'] else 'caucasian'
    def unit(n):
        s, c, q = meta['targets'][f'expression/units/{race}/{n}']; i = np.cumsum(arr['idx'][s:s + c].astype(np.int64)); D = np.zeros_like(P)
        for k, ax in enumerate('xyz'): d = np.cumsum(arr[ax + 'lo'][s:s + c].astype(np.int64) | (arr[ax + 'hi'][s:s + c].astype(np.int64) << 8)) & 65535; D[i, k] = np.where(d > 32767, d - 65536, d) * q * .1 * sc
        return D
    line = eye[1] - .024 * eye[0] / .0315; low = ss(line, line - .010, P[:, 1]); D = (unit('mouth-open') * .30 + unit('mouth-parling') * .55) * low[:, None]; smile = unit('mouth-corner-puller') * low[:, None]; sm = np.linalg.norm(smile, axis=1) * 1000
    lid = unit('eye-left-closure') + unit('eye-right-closure'); brow = unit('eyebrows-left-up') + unit('eyebrows-right-up'); up = np.maximum(brow[:, 1], 0) * 1000
    F = np.zeros_like(P); C = np.zeros(len(P)); body = np.arange(len(P)) < 13380; m = body & (P[:, 1] < line) & ((np.linalg.norm(D, axis=1) > 2e-4) | (sm > .3)); F[m] = D[m]; C[m] = (1 + np.clip(sm[m] / 13, 0, 1) * 126) / 127
    e = body & (P[:, 1] >= line) & ((np.linalg.norm(lid, axis=1) > 2e-4) | (up > .1)); F[e] = lid[e]; C[e] = -(1 + np.clip(up[e] / 6.3, 0, 1) * 126) / 127; print('  face: %d corners round the mouth (chin %.1f mm), %d round the eyes (lid %.1f mm)' % (m.sum(), np.abs(F[m, 1]).max() * 1000, e.sum(), np.abs(F[e, 1]).max() * 1000)); return F, C, m
def teeth(fw, mouth, FD, P, headb, nb, mat):      # what shows of them while somebody talks: the front of the upper row, and the lower row, which goes down with the jaw
    k = fw / .0315; n = 13; x = np.linspace(-.0205, .0205, n) * k; z = -.0150 * k - (np.abs(x / k) / .0215) ** 2.2 * .0115 * k; out = {}; lip = P[:13380]; q = np.linalg.norm((lip - mouth - [0, -.006 * k, -.004]) * [1, 1, .4], axis=1); jaw = FD[np.argsort(q)[:6]].mean(0)
    for nm, y0, y1, dz, way in (('teeth', -.0052, .0080, 0, None), ('teeth2', -.0140, -.0050, -.0024, jaw)):
        V = np.concatenate([np.stack([x, np.full(n, y0 * k), z + dz], 1), np.stack([x * 1.02, np.full(n, y1 * k), z + dz - .0008], 1)]) + mouth; T = np.array([t for i in range(n - 1) for t in ((i, i + 1, n + i + 1), (i, n + i + 1, n + i))]); uv = np.stack([np.tile(np.linspace(.1, .4, n), 2), np.repeat([.1, .175], n)], 1) + [0, .2 if way is None else 0]
        out[nm] = dict(V=V, W=sparse.csr_matrix((np.ones(2 * n), (np.arange(2 * n), np.full(2 * n, headb))), (2 * n, nb)), T=T, U=T.copy(), uv=uv, mat=mat)
        if way is not None: out[nm].update(FD=np.tile(way, (2 * n, 1)), FC=np.full(2 * n, 1 / 127))
    return out

def bush(o, P, W, bt, FD, FC, eye, mouth, chin, hz, mat, G, T):      # a full beard: four skins of loose hair over the painted one, longest under the chin, thin over the lip, moving with the jaw
    rel = P - mouth; ax = np.abs(rel[:, 0]); fw = eye[0]; j = ss(.66, 1.18, ax / fw); line = -.012 + 1.5 * np.maximum(0, ax - fw * 1.15) + .012 * ss(.5, 1.1, ax / fw); top = mouth[1] + (.019 - .14 * ax) * (1 - j) + line * j; low = ss(.010, -.012, P[:, 1] - top); lips = 1 - ss(.72, 1.2, np.hypot(rel[:, 0] / (fw * .74), (rel[:, 1] - .001) / .0095)); neck = ss(chin[1] - .040, chin[1] - .014, P[:, 1] + .5 * (P[:, 2] - chin[2])); m = low * (1 - lips) * neck * ss(hz - .040, hz - .005, P[:, 2]) * (np.arange(len(P)) < 13380)
    N = normals(P, bt); way = skin(P, W, G, T) - P; at = np.argmin(np.linalg.norm(P - chin, axis=1)); m = m * (np.linalg.norm(way - way[at], axis=1) < .03); f = bt[(m[bt] > .12).all(1)];      # corners inside the mouth hang on other bones
    v, t = np.unique(f, return_inverse=True); t = t.reshape(-1, 3); a = np.arctan2(P[v, 0], P[v, 2] - (hz - .02)); down = ss(mouth[1] + .004, chin[1] + .006, P[v, 1]) * ss(1.5, .5, ax[v] / fw); far = (.30 + .70 * ss(mouth[1] + .010, mouth[1] - .012, P[v, 1])) * (.55 + .45 * ss(1.6, .7, ax[v] / fw)); out = {}
    for i, d in enumerate((.0025, .0065, .0115, .0170)):
        w = (N[v] * [1, .45, 1] + [0, -.55, 0] * down[:, None] * [1, 1, 1]); X = P[v] + w * (d * far * m[v] ** .5)[:, None] + np.array([0, -.75, .28]) * (d * down * m[v])[:, None]; q = np.stack([.5 + a * .075, (P[v, 1] - chin[1]) + .5], 1)
        out[f'beard{i}'] = dict(V=X, W=W[v], T=t, U=t.copy(), uv=np.clip(q, .02, .98), mat=mat, FD=FD[v], FC=np.where(FC[v] > 0, FC[v], 1 / 127), layer=i)
    print('  beard: %d faces in each of 4 skins' % len(t)); return out

# ---------------------------------------------------------------- one person, start to finish
IMGS = {}
IRIS = dict(brown=(104, 68, 40), darkbrown=(66, 44, 30), blue=(100, 117, 126), green=(104, 112, 80), grey=(126, 134, 134))
def eye_img(name):      # the MakeHuman iris is half again too wide and its brown is blood red: a real size (about 12 mm) and real colours
    im = Image.open(A + 'textures/' + name).convert('RGBA').resize((1024, 1024), Image.LANCZOS); a = np.asarray(im).astype(np.float64) / 255; yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float64); R, sc = 121.0, .72; tone = lin(np.array(IRIS[name[5:-4]]) / 255.)
    for cx, cy in ((722, 306), (297, 724)):
        dx, dy = xx - cx, yy - cy; q = np.hypot(dx, dy) / R; f = np.where(q < sc, q / sc, np.where(q < 2.2, 1 + (q - sc) * 1.2 / (2.2 - sc), q)); k = f / np.maximum(q, 1e-6); near = q < 2.2
        ix, iy = np.clip(cx + dx * k, 0, 1023), np.clip(cy + dy * k, 0, 1023); w = np.stack([ndi.map_coordinates(a[..., c], [iy[near], ix[near]], order=1) for c in range(4)], -1); b = a.copy(); b[near] = w
        c = lin(b[..., :3]); l = c @ [.2126, .7152, .0722]; ir = q < sc * .93; pu = q < sc * .36; m = np.median(l[ir & ~pu]); t = np.clip(l / max(m, 1e-4), .15, 2.6) ** .6 * (1 - .45 * ss(.72, 1.0, q / sc)); j = ss(sc * 1.03, sc * .93, q)[..., None]; j2 = ss(sc * .36, sc * .30, q)[..., None]; c = c * (1 - j) + (t[..., None] * tone) * j; c = c * (1 - j2) + .004 * j2; b[..., :3] = np.where((q < 1.2)[..., None], np.clip(srgb(c), 0, 1), b[..., :3]); a = b
    return Image.fromarray((a * 255 + .5).astype(np.uint8))
def img(name, a=False):
    k = (name, a)
    if k not in IMGS: IMGS[k] = eye_img(name) if name.startswith('eyes_') else Image.open(A + 'textures/' + name).convert('RGBA' if a else 'RGB')
    return IMGS[k]
def build(name):
    o = CAST[name]; CELL = o.get('cell', 640); r = np.random.default_rng(o['seed'] * 7 + 1); bm, ba = load('base.pack'); tg = load('targets.pack'); P = shape(o, ba, tg); nb = len(bm['bones']); off = ba['wOff'].astype(int); W = sparse.csr_matrix((ba['wVal'].astype(np.float64), ba['wBone'].astype(int), off), (len(P), nb)); W = W.tolil(); W[5388] = W[5387]; W[11988] = W[11987]; W = W.tocsr()      # one point behind each ear hangs on the wrong bone in the source: it dragged a sliver of skin down the neck
    SC = o['cm'] / 100 / np.ptp(P[:13380, 1]); P *= SC; P[:, 1] -= P[:13380, 1].min(); bt, bu = tris(np.full(bm['faceCount'], 4), ba['faceVerts'].astype(int), ba['faceUVs'].astype(int)); buv = ba['uvs'].reshape(-1, 2).astype(np.float64)
    # no skull longer than people have: what lies behind the ears moves in
    ey = P[bm['joints']['eye.L____head']].mean(0); hj = P[bm['joints']['head____head']].mean(0); sl = P[:13380]; sl = sl[(np.abs(sl[:, 1] - ey[1] - .036) < .012) & (np.abs(sl[:, 0]) < .12)]; z0, z1, wd = sl[:, 2].min(), sl[:, 2].max(), 2 * np.abs(sl[:, 0]).max(); zc = z1 - .47 * (z1 - z0); most = min(1.29 * wd, .112 * o['cm'] / 100) if o['age'] >= 14 else 1.32 * wd
    if z1 - z0 > most: f = (most - (z1 - zc)) / (zc - z0); hw = ss(hj[1] - .045, hj[1] + .03, P[:, 1]) * ss(0, .03, zc - P[:, 2]); P[:, 2] += (zc - P[:, 2]) * (1 - f) * hw; print('  skull %.3f long, %.3f wide: made %.3f' % (z1 - z0, wd, most))
    fits = {'outfit': fit(P, W, f"proxies/outfit_{o['outfit']}.pack"), 'shoes': fit(P, W, f"proxies/shoes_{o['shoes']}.pack"), 'eyes': fit(P, W, 'proxies/eyes_low-poly.pack')}
    if o.get('hairmesh'): fits['hair'] = fit(P, W, f"proxies/hair_{o['hairmesh']}.pack")
    if 'double-breasted' in o['outfit']:      # the trousers under a coat: slimmer beneath its skirt, and gone higher up, so a hip can never push through the cloth
        f = fits['outfit']; V = f['V']; isl = components(len(f['uv']), np.concatenate([f['U'][:, [0, 1]], f['U'][:, [1, 2]]]))[f['U'][:, 0]]; J1 = {k: P[v].mean(0) for k, v in bm['joints'].items()}; wy, cy = J1['spine05____head'][1] + .05, J1['upperleg01.L____head'][1]; hem = None; legs = np.zeros(len(V), bool)
        for k in np.unique(isl):
            v = np.unique(f['T'][isl == k]); a, b = V[v, 1].min(), V[v, 1].max()
            if a < cy - .45: legs[v] = True
            elif a > cy - .25 and b > wy + .2 and np.abs(V[v, 0]).min() < .05: hem = min(hem if hem is not None else 9, wy - (wy - np.percentile(V[v, 1], 3)) * o.get('long', 1))
        for sg, sd in ((1, 'L'), (-1, 'R')):
            m = legs & (V[:, 0] * sg > 0); a, b = J1[f'upperleg01.{sd}____head'], J1[f'lowerleg01.{sd}____head']; t = np.clip((a[1] - V[m, 1]) / (a[1] - b[1]), 0, 1); c = a[[0, 2]] + (b - a)[[0, 2]] * t[:, None]; V[np.ix_(m, [0, 2])] = c + (V[np.ix_(m, [0, 2])] - c) * (1 - .17 * ss(hem - .03, hem + .07, V[m, 1]))[:, None]
        go = legs[f['T']].all(1) & (V[f['T'], 1] > hem + .15).all(1); print('  hem %.2f' % hem, 'trouser faces under the coat dropped', int(go.sum())); f['T'] = f['T'][~go]; f['U'] = f['U'][~go]
    if o['outfit'] == 'female_elegantsuit01':      # the skirt: its hem has a point in front and behind (a pleat drawn into the cloth); cut it level, and make it as long and as wide as it is worn
        f = fits['outfit']; isl = components(len(f['uv']), np.concatenate([f['U'][:, [0, 1]], f['U'][:, [1, 2]]]))[f['U'][:, 0]]; V = f['V']; J1 = {k: P[v].mean(0) for k, v in bm['joints'].items()}; wy, cy, ky = J1['spine05____head'][1] + .05, J1['upperleg01.L____head'][1], J1['lowerleg01.L____head'][1]; sk = np.zeros(len(V), bool)
        for k in np.unique(isl):
            v = np.unique(f['T'][isl == k]); a, b = V[v, 1].min(), V[v, 1].max()
            if a < cy - .15 and b < wy + .2: sk[v] = True
        i = np.where(sk)[0]; c = np.array([0, J1['upperleg01.L____head'][2]]); an = np.floor((np.arctan2(V[i, 0], V[i, 2] - c[1]) + np.pi) / (2 * np.pi) * 16).astype(int) % 16; hem = float(np.median([V[i[an == q], 1].min() for q in np.unique(an)])); was = V[i, 1].min(); V[i, 1] = np.maximum(V[i, 1], hem); m = o.get('hem', 1); t = np.clip((cy - V[i, 1]) / (cy - hem), 0, 1); V[i, 1] -= t * (cy - hem) * (m - 1)
        V[np.ix_(i, [0, 2])] = c + (V[np.ix_(i, [0, 2])] - c) * (1 + o.get('full', 0) * t ** 1.3)[:, None]; print('  skirt: %d corners, hem %.2f (point at %.2f), knee %.2f, worn to %.2f' % (len(i), hem, was, ky, V[i, 1].min()))
    if o.get('long'):
        f = fits['outfit']; isl = components(len(f['uv']), np.concatenate([f['U'][:, [0, 1]], f['U'][:, [1, 2]]]))[f['U'][:, 0]]; V = f['V']; J1 = {k: P[v].mean(0) for k, v in bm['joints'].items()}; wy, cy, ky = J1['spine05____head'][1] + .05, J1['upperleg01.L____head'][1], J1['lowerleg01.L____head'][1]; low = np.zeros(len(V), bool)
        for k in np.unique(isl):
            v = np.unique(f['T'][isl == k])
            if V[v, 1].min() > cy - .25 and V[v, 1].max() > wy + .2: low[v] = True          # jacket pieces, not trousers
        arm = np.asarray(f['W'][:, [i for i, b in enumerate(bm['bones']) if b['name'].split('.')[0].startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'))]].sum(1)).ravel() > .3; low &= ~arm & (V[:, 1] < wy); t = np.clip((wy - V[low, 1]), 0, None); V[low, 1] = wy - t * o['long']; q = np.clip(t * o['long'] / .45, 0, 1); c = np.array([0, J1['upperleg01.L____head'][2]]); V[np.ix_(low, [0, 2])] = c + (V[np.ix_(low, [0, 2])] - c) * (1 + .13 * q)[:, None]
        nm = [b['name'] for b in bm['bones']]; W2 = f['W'].tolil(); idx = np.where(low)[0]
        for i, qq in zip(idx, q):
            side = ss(-.07, .07, V[i, 0]); th = min(1, qq * 1.7) * (.6 + .36 * ss(.07, .15, abs(V[i, 0]))); row = np.zeros(nb); row[nm.index('root')] = 1 - th; row[nm.index('upperleg01.L')] = th * side; row[nm.index('upperleg01.R')] = th * (1 - side); W2[i] = row
        f['W'] = W2.tocsr()
        if o.get('boxy'):      # a raincoat hangs from the chest: no waist cut in, a little wider at the hem
            jk = np.zeros(len(V), bool)
            for k in np.unique(isl):
                v = np.unique(f['T'][isl == k])
                if V[v, 1].max() > wy + .2: jk[v] = True
            jk &= ~arm; ch0 = J1['spine01____head'][1] - .02; ys = np.linspace(V[jk, 1].min(), ch0 + .02, 40); c0 = np.array([0, J1['upperleg01.L____head'][2]]); top = None; ks = []
            for y in ys[::-1]:
                b = jk & (np.abs(V[:, 1] - y) < .022); e = [np.percentile(V[b, 0], 97), np.percentile(V[b, 2], 97) - c0[1], c0[1] - np.percentile(V[b, 2], 3)] if b.sum() > 12 else (ks[-1][0] if ks else [1, 1, 1]); ks.append((e,))
            e = ndi.gaussian_filter1d(np.array([q[0] for q in ks]), 1.6, axis=0, mode='nearest'); top = e[0]; drop = np.linspace(0, 1, len(e))[:, None]; want = np.maximum(e, top * np.array([1.0, .90, 1.0]) * (1 + drop * np.array([.10, .16, .10]))); g = 1 + (want / e - 1) * o['boxy'] * ss(0, .16, drop); yy = ys[::-1]
            G3 = np.stack([np.interp(-V[jk, 1], -yy, g[:, i]) for i in range(3)], 1); j = np.where(jk)[0]; d = V[j, 2] - c0[1]; V[j, 0] *= G3[:, 0]; V[j, 2] = c0[1] + d * np.where(d > 0, G3[:, 1], G3[:, 2]); print('  boxy: waist was %.0f%% of the chest, widened by up to %.0f%%' % (100 * e[:, 0].min() / top[0], 100 * (g.max() - 1)))
    if str(o.get('hairmesh')).startswith('short'): o.setdefault('crop', .014)
    if 'hair' in fits and o.get('crop'):      # the MakeHuman cuts stand off the head like a cap: lay the outer hair closer to the skull
        from scipy.spatial import cKDTree
        eye_y = P[bm['joints']['eye.L____head']].mean(0)[1]; hs = P[np.unique(bt)]; V = fits['hair']['V']; dd, ii = cKDTree(hs).query(V, k=10); w = 1 / (dd + .002) ** 2; B = (hs[ii] * w[..., None]).sum(1) / w.sum(1)[:, None]; dd = np.linalg.norm(V - B, axis=1); q = np.maximum(dd - .003, 0); cr = o['crop'] * (.3 + .7 * ss(hj[1] - .05, hj[1] + .02, V[:, 1])); fits['hair']['V'] = B + (V - B) * ((np.minimum(dd, .003) + cr * (1 - np.exp(-q / cr))) / np.maximum(dd, 1e-6))[:, None]; c = np.array([0, hj[1] + .06, hj[2]]); n = fits['hair']['V'] - c; n /= np.linalg.norm(n, axis=1)[:, None]; up = np.maximum(.0022 - ((fits['hair']['V'] - B) * n).sum(1), 0) * ss(hj[2] - .01, hj[2] + .03, V[:, 2]) * ss(eye_y + .015, eye_y + .035, V[:, 1]); fits['hair']['V'] = fits['hair']['V'] + n * np.minimum(up, .012)[:, None]      # the roots over the forehead lie on the skin: sunk into it they left a bald, jagged rim
        print('  hair stood %.0f mm off the skull, now %.0f' % (np.percentile(dd, 95) * 1000, np.percentile(np.linalg.norm(fits['hair']['V'] - B, axis=1), 95) * 1000))
    if 'hair' in fits and str(o.get('hairmesh')).startswith('toigo'):      # these have a corner where the crown should turn down to the back: round it off, never into the skull
        from scipy.spatial import cKDTree
        V = fits['hair']['V']; hs = P[np.unique(bt)]; hs = hs[hs[:, 1] > hj[1] - .02]; yc, zc = hj[1] + .075, hj[2] + .005; b, a = V[:, 1].max() - yc, zc - np.percentile(V[np.abs(V[:, 1] - yc) < .03, 2], 2); m = (V[:, 1] > yc) & (V[:, 2] < zc + .03); dz, dy = np.maximum(zc - V[m, 2], 0) / a, (V[m, 1] - yc) / b; q = (dz ** 2.15 + dy ** 2.15) ** (1 / 2.15); f = np.where(q > 1, 1 / q, 1); N = V.copy(); N[m, 1] = yc + (V[m, 1] - yc) * f; N[m, 2] = np.where(V[m, 2] < zc, zc + (V[m, 2] - zc) * f, V[m, 2])
        dd, ii = cKDTree(hs).query(N, k=1); c = np.array([0, yc, zc]); u = N - c; l = np.linalg.norm(u, axis=1); need = np.linalg.norm(hs[ii] - c, axis=1) + .005; m2 = m & (l < need); N[m2] = c + u[m2] * (np.minimum(need, np.linalg.norm(V - c, axis=1)) / l)[m2][:, None]; fits['hair']['V'] = N; print('  crown rounded off by up to %.0f mm' % (1000 * np.linalg.norm(N - V, axis=1).max()))
    if 'hair' in fits:
        hv = fits['hair']['V'][:, 1]; nm = [b['name'] for b in bm['bones']]; jy = lambda n: P[bm['joints'][n]].mean(0)[1]; hw = ss(jy('neck01____head') - .06, jy('head____head') - .01, hv); fits['hair']['W'] = sparse.csr_matrix((np.concatenate([hw, 1 - hw]), (np.tile(np.arange(len(hv)), 2), np.repeat([nm.index('head'), nm.index('spine01')], len(hv)))), (len(hv), nb))
    fits['eyes']['mat'] = {'diffuse': f"eyes_{o.get('eyes', ('brown', 'blue', 'green', 'grey', 'darkbrown')[o['seed'] % 5])}.png"}; brow = fit(P, W, f"proxies/eyebrows_{o['brow']}.pack"); gone = np.zeros(len(P), bool)
    for k in ('outfit', 'shoes'): gone[fits[k]['dele']] = True
    keep = ~gone[bt].all(1); J0 = {k: P[v].mean(0) for k, v in bm['joints'].items()}
    G, T, order, jh, jt = pose_setup(P, bm); Gg, Tg, *_ = pose_setup(P, bm, True); pieces = {'skin': dict(V=P, W=W, T=bt[keep], U=bu[keep], uv=buv, mat={'diffuse': f"skin_{o['skin']}.jpg"})}; pieces.update(fits)
    H = P[:13380, 1].max()
    # charts: texture islands; the front of the face is cut out of the head and given far more room
    allV, allV0, allN, allW, tri, cor, charts, reg, allD = [], [], [], [], [], [], [], [], []; vbase = 0; cid = 0; RED = np.zeros((nb, len(BONES)))
    for i, n in enumerate(order):
        for k, w in reduce_bone(n).items(): RED[i, BONES.index(k)] += w
    eyeJ = J0['eye.L____head']; mouthJ = (J0['oris01____tail'] + J0['oris05____tail']) / 2; fc = P[:13380][np.unique(bt)]; near = fc[(np.abs(fc[:, 0]) < .012) & (fc[:, 1] < mouthJ[1] - .012) & (fc[:, 1] > mouthJ[1] - .075) & (fc[:, 2] > mouthJ[2] - .045)]; chin = near[np.argmax(near[:, 2] - 1.2 * near[:, 1])] if len(near) else mouthJ - [0, .05, 0]
    if '--list' in sys.argv: print('eye', eyeJ, 'mouth', mouthJ, 'chin', chin, 'head', J0['head____head'])
    hy = chin[1] - .004; hz = eyeJ[2] - .075; waist = J0['spine05____head'][1]; crotch = J0['upperleg01.L____head'][1]
    FD, FC, FT = face_moves(o, tg, P, SC, eyeJ, mouthJ); headb = [b['name'] for b in bm['bones']].index('head'); pieces.update(teeth(eyeJ[0], mouthJ, FD, P, headb, nb, pieces['skin']['mat']))
    if o.get('bush'): pieces.update(bush(o, P, W, bt, FD, FC, eyeJ, mouthJ, chin, hz, pieces['skin']['mat'], G, T))
    pk = eyeJ[0] / .0315; px_ = np.linspace(-1, 1, 9); pz_ = -.0215 * pk - np.abs(px_) ** 2.4 * .0125 * pk; pv_ = np.concatenate([np.stack([px_ * .0262 * pk, np.full(9, y * pk), pz_ - dz], 1) for y, dz in ((-.030, .006), (-.012, .002), (.0085, 0))]) + mouthJ; pt_ = np.array([t for r_ in (0, 9) for i in range(8) for t in ((r_ + i, r_ + i + 1, r_ + i + 10), (r_ + i, r_ + i + 10, r_ + i + 9))]); pu_ = np.stack([np.tile(np.linspace(.1, .2, 9), 3), np.repeat([.1, .15, .2], 9)], 1)
    pieces['plug'] = dict(V=pv_, W=sparse.csr_matrix((np.ones(27), (np.arange(27), np.full(27, headb))), (27, nb)), T=pt_, U=pt_.copy(), uv=pu_, mat=pieces['skin']['mat'])      # the dark behind the teeth: a bowl that reaches into the corners of the mouth
    for pn, p in pieces.items():
        V0 = p['V']; Vp = skin(V0, p['W'], G, T); used = np.unique(p['T']); src = p['mat'].get('diffuse'); pic = img(src, True); arr = np.asarray(pic.resize((1024, 1024), Image.BOX)).astype(np.float64) / 255; c3 = V0[p['T']].mean(1); isl = components(len(p['uv']), np.concatenate([p['U'][:, [0, 1]], p['U'][:, [1, 2]]]))[p['U'][:, 0]]
        if pn == 'skin': front = (c3[:, 1] > hy - 0.012) & (c3[:, 2] > hz) & (c3[:, 1] < eyeJ[1] + .075); isl = isl * 2 + front
        elif pn in ('outfit', 'eyes'): isl = isl * 2
        nm = p['mat'].get('normal'); nrm = np.asarray(img(nm).resize((1024, 1024), Image.BOX)).astype(np.float64) / 127.5 - 1 if nm else None
        if pn == 'skin': st = np.clip((p['uv'][p['U']].mean(1) * 1024).astype(int), 0, 1023); sk = arr[1023 - st[:, 1], st[:, 0]][:, :3]; redness = np.median(sk[:, 0] / np.maximum(sk[:, 1], 1e-3))
        for k in np.unique(isl):
            f = np.where(isl == k)[0]; uv = p['uv'][p['U'][f]]; q0, q1 = uv.reshape(-1, 2).min(0), uv.reshape(-1, 2).max(0); v3 = V0[p['T'][f]]; a3 = np.linalg.norm(np.cross(v3[:, 1] - v3[:, 0], v3[:, 2] - v3[:, 0]), axis=1).sum() / 2; e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; a2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
            if a3 < 2e-6 or a2 < 1e-9: continue
            mc0 = np.clip((uv.mean(1) * 1024).astype(int), 0, 1023); mc0 = arr[1023 - mc0[:, 1], mc0[:, 0]][:, :3].mean(0)
            if pn == 'skin' and mc0[0] / mc0[1] > 1.36 * redness: continue      # mouth bag and eye sockets
            if pn in ('skin', 'shoes') and o['pants'] != 'skirt' and v3[..., 1].max() < .4 and (pn == 'skin' or v3[..., 1].max() > .17): continue      # ankles and socks, under the trousers
            yy = v3[..., 1]; xx = np.abs(v3[..., 0]); st = np.clip((uv.mean(1) * 1024).astype(int), 0, 1023); mc = arr[1023 - st[:, 1], st[:, 0]]; ch = dict(id=cid, piece=pn, q0=q0, q1=q1, m=np.sqrt(a3 / a2), area=a3, src=src, nrm=nrm, arr=pic, y=(yy.min(), yy.max()), x=xx.mean(), col=(mc[:, :3] * mc[:, 3:]).sum(0) / max(mc[:, 3].sum(), 1e-6), z=v3[..., 2].mean())
            ch['front'] = pn == 'skin' and k % 2 == 1; ch['head'] = c3[f][:, 1].mean() > hy + .03; ch['kind'] = 'hollow' if pn == 'plug' else 'teeth' if pn.startswith('teeth') else 'beard' if pn.startswith('beard') else material(o, ch, waist, crotch); ch['f3'] = f
            dens = {'hollow': .05, 'teeth': .8, 'beard': .8, 'face': o.get('near', 1.0), 'scalp': o.get('roots_d', .3 if not o.get('hairmesh') else .16), 'skin': .42, 'eye': .9, 'hair': .62, 'shoe': .32, 'denim': .27, 'twill': .24, 'overall': .3}.get(ch['kind'], .33); ch['dens'] = dens; ch['layer'] = p.get('layer', 0); charts.append(ch); tri.append(p['T'][f] + vbase); cor.append(np.stack([p['U'][f], np.full(p['U'][f].shape, cid)], -1)); reg.append(np.full(len(f), {'plaid': 1, 'wool': 1, 'canvas': 1, 'rubber': 1, 'vest': 1, 'field': 1, 'thermal': 1, 'blouse': 1, 'shirt': 0, 'denim': 2, 'twill': 2, 'overall': 2, 'skirt': 2, 'jersey': 1, 'track': 2, 'hair': 3, 'beard': 3, 'face': 4, 'skin': 4, 'scalp': 4, 'hollow': 4}.get(ch['kind'], 0))); cid += 1
        allV0.append(V0); allV.append(Vp); D0 = np.zeros((len(V0), 4)); m = np.zeros((len(V0), 4)); fd, fc = (FD, FC) if pn == 'skin' else (p.get('FD'), p.get('FC'))
        if pn == 'skin': D0[:, :3] = skin(V0, p['W'], Gg, Tg) - Vp
        if fd is not None: at = fc != 0; m[:, :3] = (skin(V0 + fd, p['W'], G, T) - Vp) * 5; m[:, 3] = fc; D0[at] = m[at]      # the face: five times finer steps than the hands; .w says which part it is (face_moves)
        allD.append(D0); allW.append(p['W'] @ RED); allN.append(normals(Vp, p['T'])); vbase += len(V0)
    D3 = np.concatenate(allD); V, V0, N3, Wr, tri, cor, reg = np.concatenate(allV), np.concatenate(allV0), np.concatenate(allN), np.concatenate(allW), np.concatenate(tri), np.concatenate(cor), np.concatenate(reg); lift = -V[np.unique(tri), 1].min(); V[:, 1] += lift; top = V[np.unique(tri), 1].max()
    if '--list' in sys.argv:
        for c in charts: print(c['id'], c['piece'], c['kind'], 'area %.4f' % c['area'], 'y %.2f-%.2f' % c['y'], 'x %.2f' % c['x'], (c['col'] * 255).astype(int))
    from scipy.spatial import cKDTree
    # a shirt under an open coat: pushed clear of the coat, and left out altogether where the coat covers it, so it cannot come through at the shoulder when an arm swings
    kindof = {c['id']: material(o, c, waist, crotch) for c in charts if c['piece'] == 'outfit'}; isin = lambda ks: np.isin(cor[:, 0, 1], [i for i, k in kindof.items() if k in ks]); shf, cof = isin(('shirt', 'tie')), isin((o['top'],)); under = np.zeros(len(V), bool)
    if shf.any() and cof.any() and 'toigo' not in o['outfit']:
        sv = np.setdiff1d(np.unique(tri[shf]), np.unique(tri[cof])); q = tri[cof]; ca = np.linalg.norm(np.cross(V[q[:, 1]] - V[q[:, 0]], V[q[:, 2]] - V[q[:, 0]]), axis=1); rr = np.random.default_rng(5); q = q[rr.choice(len(q), 90000, p=ca / ca.sum())]; bw = rr.dirichlet([1, 1, 1], len(q))[..., None]; CP = (V[q] * bw).sum(1); CN = (N3[q] * bw).sum(1); CN /= np.maximum(np.linalg.norm(CN, axis=1), 1e-9)[:, None]; tree = cKDTree(CP)
        for it in range(3):
            dd, ii = tree.query(V[sv], k=24); rel = V[sv][:, None] - CP[ii]; n6 = CN[ii]; sd = (rel * n6).sum(-1); lat = np.linalg.norm(rel - sd[..., None] * n6, axis=-1); ok = (lat < .008) & (sd < .02) & (sd > -.06) & ((n6 * N3[sv][:, None]).sum(-1) > .2); push = np.where(ok, np.clip(.009 + sd, 0, .025), 0); k = push.argmax(1); V[sv] -= n6[np.arange(len(sv)), k] * push[np.arange(len(sv)), k][:, None]
            if it == 0: under[sv] = ok.any(1)
        for _ in range(2): bare = np.zeros(len(V), bool); f3 = tri[shf]; bare[f3[~under[f3].all(1)].ravel()] = True; under &= ~bare
        print('  shirt faces under the coat dropped', int((shf & under[tri].all(1)).sum()), 'of', int(shf.sum()))
    # tuck skin in under the cloth so nothing pokes through once the shapes are simplified
    pv = np.zeros(nv0 := len(V), int); o0 = 0
    for i, (pn, p) in enumerate(pieces.items()): pv[o0:o0 + len(p['V'])] = i; o0 += len(p['V'])
    kinds = list(pieces); used = np.zeros(nv0, bool); used[np.unique(tri)] = True; ci = np.where(used & np.isin(pv, [kinds.index(k) for k in ('outfit', 'shoes')]))[0]; si = np.where(used & (pv == kinds.index('skin')))[0]; nearc = np.zeros(nv0)
    handv = np.zeros(nv0, bool)      # the free part of the hands: never tucked under a coat that hangs beside them, never dropped as out of sight
    for b, sd in ((7, 'L'), (10, 'R')): handv |= (Wr[:, b] > .6) & (np.linalg.norm(V - jh[f'wrist.{sd}'] - [0, lift, 0], axis=1) > .03) & (pv == kinds.index('skin'))
    ct = tri[np.isin(pv[tri[:, 0]], [kinds.index('outfit'), kinds.index('shoes')])]; ca = np.linalg.norm(np.cross(V[ct[:, 1]] - V[ct[:, 0]], V[ct[:, 2]] - V[ct[:, 0]]), axis=1); m = 150000; q = ct[r.choice(len(ct), m, p=ca / ca.sum())]; b1, b2 = r.random(m), r.random(m); fl = b1 + b2 > 1; b1[fl], b2[fl] = 1 - b1[fl], 1 - b2[fl]; bw = np.stack([1 - b1 - b2, b1, b2], 1)[..., None]; CP = (V[q] * bw).sum(1); CN = (N3[q] * bw).sum(1); CN /= np.maximum(np.linalg.norm(CN, axis=1), 1e-9)[:, None]; tree = cKDTree(CP); r0 = np.arange(len(si)); armw = Wr[:, 5:11].sum(1); CA = (armw[q][..., None] * bw).sum(1)[:, 0] > .3; SA = armw[si] > .5      # an arm is only covered by its own sleeve
    cover = np.zeros(nv0, bool)
    for it in range(3):
        dd, ii = tree.query(V[si], k=12); rel = V[si][:, None] - CP[ii]; n6 = CN[ii]; sd = (rel * n6).sum(-1); lat = np.linalg.norm(rel - sd[..., None] * n6, axis=-1); ok = (lat < .006) & (sd < .02) & (sd > -.035) & ((n6 * N3[si][:, None]).sum(-1) > .1); ok &= ~handv[si][:, None] & (CA[ii] | ~SA[:, None]); push = np.where(ok, np.clip(.010 + sd, 0, .03), 0); k = push.argmax(1); V[si] -= n6[r0, k] * push[r0, k][:, None]
        if it == 0: cover[si] = ok.any(1)
    dd, _ = tree.query(V[si]); nearc[si] = dd < .03; dd, _ = cKDTree(V[si]).query(V[ci]); nearc[ci] = dd < .022
    # shade: how much sky each spot sees, by splatting the body into depth grids from many sides
    VA = V0.copy(); o0 = 0; NA = np.zeros_like(VA)
    for p in pieces.values(): n = len(p['V']); NA[o0:o0 + n] = normals(p['V'], p['T']); o0 += n
    VA[si] += (V - np.concatenate(allV) - [0, lift, 0])[si]
    ta = np.linalg.norm(np.cross(VA[tri[:, 1]] - VA[tri[:, 0]], VA[tri[:, 2]] - VA[tri[:, 0]]), axis=1); ns = 160000; pk = r.choice(len(tri), ns, p=ta / ta.sum()); b1, b2 = r.random(ns), r.random(ns); fl = b1 + b2 > 1; b1[fl], b2[fl] = 1 - b1[fl], 1 - b2[fl]; b0 = 1 - b1 - b2; t = tri[pk]; S = VA[t[:, 0]] * b0[:, None] + VA[t[:, 1]] * b1[:, None] + VA[t[:, 2]] * b2[:, None]
    nv = len(V); vis = np.zeros(nv); tot = np.zeros(nv); g = 0.012
    for i in range(56):
        z = 1 - 1.55 * (i + .5) / 56; ph = i * 2.39996; d = np.array([np.sqrt(max(0, 1 - z * z)) * np.cos(ph), z, np.sqrt(max(0, 1 - z * z)) * np.sin(ph)]); a = np.cross(d, [0, 0, 1] if abs(d[1]) > .9 else [0, 1, 0]); a /= np.linalg.norm(a); b = np.cross(d, a); ij = lambda X: (((X @ a) / g).astype(int) + 120, ((X @ b) / g).astype(int) + 220); zb = np.full((400, 440), -9.0); I, K = ij(S); np.maximum.at(zb, (np.clip(I, 0, 399), np.clip(K, 0, 439)), S @ d); I, K = ij(VA + NA * 0.006); c = np.maximum(NA @ d, 0) * (1 if z > 0 else .5); vis += c * (((VA + NA * 0.006) @ d) > zb[np.clip(I, 0, 399), np.clip(K, 0, 439)] - 0.016); tot += c
    raw = vis / np.maximum(tot, 1e-6); ao = np.clip(raw, .3, 1); E = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); adj = sparse.coo_matrix((np.ones(len(E) * 2), (np.concatenate([E[:, 0], E[:, 1]]), np.concatenate([E[:, 1], E[:, 0]]))), (nv, nv)).tocsr(); deg = np.maximum(np.asarray(adj.sum(1)).ravel(), 1)
    for _ in range(4): ao = .4 * ao + .6 * (adj @ ao) / deg
    for b, sd in ((5, 'L'), (8, 'R')):      # the fold under the arm: open while the arms are spread for modelling, shut and dark once they hang
        aj = jh[f'upperarm01.{sd}']; mix = (np.minimum(Wr[:, b], Wr[:, :3].sum(1)) > .2) & (V0[:, 1] < aj[1] - .05) & (np.abs(V0[:, 0] - aj[0]) < .1) & (pv == kinds.index('outfit'))
        if mix.any(): pit = V0[mix]; pit = pit[pit[:, 1] < pit[:, 1].min() + .05]; dd, _ = cKDTree(pit).query(V0); ao = ao * (1 - ss(.075, .012, dd)) + .08 * ss(.075, .012, dd)
    lab = [c['id'] for c in charts if c.get('label')]
    if lab: isl = np.isin(cor[:, 0, 1], lab); lv = np.unique(tri[isl]); cv = np.setdiff1d(np.unique(tri[~isl & (pv[tri[:, 0]] == kinds.index('outfit'))]), lv); lnear = cv[cKDTree(V0[cv]).query(V0[lv], k=6)[1]]; ao[lv] = ao[lnear].mean(1)
    # pack the charts into the cell
    for scale in np.arange(1500 * CELL // 640, 300, -25):
        rects = []
        for c in charts: d = c['q1'] - c['q0']; w, h = np.maximum(3, np.ceil(d * c['m'] * scale * c['dens'])).astype(int); c['rot'] = w > h; rects.append((h, w) if c['rot'] else (w, h))
        pos = pack_rects([(w + 4, h + 4) for w, h in rects], CELL)
        if pos: break
    print(name, 'height %.2f' % top, 'tris', len(tri), 'charts', len(charts), 'px/m', scale, flush=True)
    from scipy.spatial import cKDTree; hairtree = cKDTree(pieces['hair']['V']) if 'hair' in pieces else None; strands = cKDTree(hair_points(pieces['hair'])) if 'hair' in pieces else None; uvn = np.zeros((len(tri), 3, 2)); atlas = np.zeros((CELL, CELL, 4)); fi = 0; browp = brow_points(brow, o)
    again = []
    for c, (w, h), (x, y) in zip(charts, rects, pos):
        n = len(c['f3']); f = slice(fi, fi + n); fi += n; p = pieces[c['piece']]; uv = p['uv'][cor[f][..., 0]]; q = (uv - c['q0']) / np.maximum(c['q1'] - c['q0'], 1e-9); q = q[..., ::-1] if c['rot'] else q      # q in the chart, y up
        px = np.stack([x + 2 + q[..., 0] * w, y + 2 + (1 - q[..., 1]) * h], -1); uvn[f] = px / CELL
        X0 = V0[tri[f]]; attr = np.concatenate([X0, N3[tri[f]], ao[tri[f]][..., None], V[tri[f]][..., 1:2]], -1); G2, mask = raster(px - [x, y], attr, w + 4, h + 4)
        early = c['kind'] in ('face', 'scalp') and '_lip' not in o; kw = dict(waist=waist, hy=hy, hz=hz, H=H, crotch=crotch, eye=eyeJ, mouth=mouthJ, chin=chin, hair=hairtree, strands=strands); tile = bake(o, c, w, h, G2, mask, r, browp, kw); atlas[y:y + h + 4, x:x + w + 4] = tile
        if early: again.append((c, w, h, x, y, G2, mask))
    for c, w, h, x, y, G2, mask in again if '_lip' in o else []: atlas[y:y + h + 4, x:x + w + 4] = bake(o, c, w, h, G2, mask, np.random.default_rng(700 + int(c['id'])), browp, kw)      # the small pieces of the face that came before its colour of lips was known
    Image.fromarray((np.clip(atlas, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{CACHE}/{name}.png')
    if lab: oc = ~isl & (pv[tri[:, 0]] == kinds.index('outfit')); dd, ii = cKDTree(V0[tri[oc]].reshape(-1, 3)).query(V0[tri[isl]].reshape(-1, 3)); uvn[isl] = uvn[oc].reshape(-1, 2)[ii].reshape(-1, 3, 2); print('  label corners off by', round(float(dd.max()), 4))      # the label wears the cloth round it
    # drop what nobody can see: linings, the inside of shoes, skin well under the cloth
    deep = cover & ~(adj @ (~cover & used).astype(float) > 0); hid = (raw < .045) & ~handv; hid &= pv != (kinds.index('hair') if 'hair' in kinds else -1); hid &= pv != kinds.index('eyes'); hid &= ~np.isin(pv, [i for i, k in enumerate(kinds) if k == 'plug' or k.startswith(('teeth', 'beard'))])
    if lab: hid[lv] = False
    else: lv = np.zeros(0, int)
    for s in 'LR': aj = jh[f'upperarm01.{s}']; hid &= ~((np.linalg.norm(V0[:, :2] - aj[:2], axis=1) < .15) & (V0[:, 1] < aj[1] + .01) & (pv == kinds.index('outfit')))      # the armpits: out of sight with the arms down, but not when they swing
    fc3 = V0[tri].mean(1); fn3 = np.cross(V0[tri[:, 1]] - V0[tri[:, 0]], V0[tri[:, 2]] - V0[tri[:, 0]]); fn3 /= np.maximum(np.linalg.norm(fn3, axis=1), 1e-12)[:, None]; body = P[np.unique(bt)]; bn = normals(P, bt)[np.unique(bt)]; dd, ii = cKDTree(body).query(fc3); tob = body[ii] - fc3; lining = np.zeros(len(tri), bool)
    for s in 'LR': aj = jh[f'upperarm01.{s}']; lining |= (pv[tri[:, 0]] == kinds.index('outfit')) & (np.linalg.norm(fc3 - aj, axis=1) < .24) & (fc3[:, 1] < aj[1] + .02) & (np.abs(fc3[:, 0]) > .07) & ((tob * fn3).sum(1) > .25 * dd) & (dd > .002) & ((bn[ii] * fn3).sum(1) < -.1)      # the lining of the armholes looks at the body; it would turn out through the seam once the arm hangs
    gonef = hid[tri].all(1) | deep[tri].all(1) | lining | (shf & under[tri].all(1)); print('  lining dropped', int(lining.sum())); print('  hidden faces dropped', int(gonef.sum()), 'of', len(tri), flush=True)
    # simplify, weld corners into vertices
    wt = np.ones(nv); headv = Wr[:, 4] > .5; skinv = np.zeros(nv, bool); skinv[:len(P)] = True; wt[skinv & (V0[:, 1] > hy - .06) & (np.abs(V0[:, 0]) < .1)] = 5; wt[headv & skinv & (V0[:, 2] > hz + 0.03)] = 26; wt[headv & skinv & (np.linalg.norm((V0 - mouthJ) * [1, 1.25, .7], axis=1) < .036)] = 110; wt[headv & skinv & (np.linalg.norm((V0 - mouthJ - [0, 0, -.004]) * [1, 4.6, 1.7], axis=1) < .030 * eyeJ[0] / .0315)] = 900; wt[headv & skinv & (np.minimum(*(np.linalg.norm((V0 - eyeJ * [q, 1, 1]) * [1, 1.3, .6], axis=1) for q in (1, -1))) < .022)] = 90;      # lips and lids keep their fine line
    wt[headv & ~skinv] = 4; wt[(Wr[:, 7] + Wr[:, 10]) > .5] = 14; wt = np.where(nearc > 0, np.maximum(wt, 9), wt)
    key, inv = np.unique(cor.reshape(-1, 2), axis=0, return_inverse=True); wu = inv.reshape(-1, 3); ukey = np.zeros((len(key), 2)); ukey[inv.ravel()] = uvn.reshape(-1, 2); rk = np.zeros(len(key), int); rk[inv.ravel()] = np.repeat(reg, 3)
    J = {}
    for b, h in (('hips', 'spine05'), ('spine', 'spine04'), ('chest', 'spine02'), ('neck', 'neck01'), ('head', 'head')): J[b] = jh[h]
    J['hips'] = (jh['upperleg01.L'] + jh['upperleg01.R']) / 2
    for s in 'LR':
        for b, h in (('uarm', 'upperarm01'), ('farm', 'lowerarm01'), ('hand', 'wrist'), ('thigh', 'upperleg01'), ('shin', 'lowerleg01'), ('foot', 'foot')): J[b + s] = jh[f'{h}.{s}']
    joints = np.array([J[b] for b in BONES]) + [0, lift, 0]; ends = np.array([jt['finger3-1.L'] + [0, lift, 0], jt['finger3-1.R'] + [0, lift, 0], J0['head____head'] * [0, 0, 0] + [0, top, hz], [0, J0['eye.L____head'][1] + lift, J0['eye.L____head'][2]]]); lods = simplify(V, tri[~gonef], wu[~gonef], wt, [n + o.get('more', 0) if n == LODS[0] else n for n in LODS], D3 * (D3[:, 3:] != 0) * [.2, .2, .2, .03]); lods = {n: lods[n + o.get('more', 0) if n == LODS[0] else n] for n in LODS}; hd = P[np.unique(bt)]; hl = eyeJ[1] + .036; sl = hd[(np.abs(hd[:, 1] - hl) < .012) & (hd[:, 1] > hy)]; cl = V[np.unique(tri[np.isin(cor[:, 0, 1], [c['id'] for c in charts if c['piece'] == 'outfit'])])]; yh = jh['upperleg01.L'][1] + lift; band = lambda y, q=.03: cl[(np.abs(cl[:, 1] - y) < q) & (np.abs(cl[:, 0]) < .30 * o['cm'] / 175)]; wa = jh['spine03'][1] + lift
    girth = np.array([band(wa)[:, 2].max(), np.percentile(np.abs(band(yh)[:, 0]), 99), band(yh + .02)[:, 2].max(), band(yh)[:, 2].min(), wa, jh['spine01'][1] + lift, cl[(np.abs(cl[:, 1] - jh['spine01'][1] - lift) < .04) & (np.abs(cl[:, 0]) < .1)][:, 2].max()]); res = dict(girth=girth, hat=np.array([hl + lift, (sl[:, 2].max() + sl[:, 2].min()) / 2, np.abs(sl[:, 0]).max(), hd[:, 1].max() - hl, np.ptp(sl[:, 2]) / 2]), joints=joints, ends=ends, height=top)
    for i, k in enumerate(LODS):
        t, u = lods[k]; NL = normals(V, t); hv = pv == (kinds.index('hair') if 'hair' in kinds else -1); hc = np.array([0, eyeJ[1] + lift + .005, hz - .02]); rad = (V - hc) * [1, .8, 1]; NL[lv] = N3[lnear].mean(1) if lab else 0; rad /= np.maximum(np.linalg.norm(rad, axis=1), 1e-6)[:, None]; NL[hv] = np.where((NL[hv] * rad[hv]).sum(1)[:, None] < 0, -NL[hv], NL[hv]) * .45 + rad[hv]; NL /= np.maximum(np.linalg.norm(NL, axis=1), 1e-9)[:, None]; cc = np.stack([t.ravel(), u.ravel()], 1); kk, iv = np.unique(cc, axis=0, return_inverse=True); w4 = Wr[kk[:, 0]]; top = np.argsort(-w4, 1)[:, :4]; ww = np.take_along_axis(w4, top, 1); ww /= ww.sum(1, keepdims=True); res.update({f'p{i}': V[kk[:, 0]], f'g{i}': D3[kk[:, 0]], f'n{i}': NL[kk[:, 0]], f't{i}': ukey[kk[:, 1]], f'r{i}': rk[kk[:, 1]], f'w{i}': ww, f'b{i}': top, f'i{i}': iv.reshape(-1, 3)}); print('  lod', i, len(t), 'tris', len(kk), 'verts', flush=True)
    np.savez_compressed(f'{CACHE}/{name}.npz', **res)

def material(o, c, waist, crotch):
    p = c['piece']; r, g, b = c['col'] * 255
    if p == 'skin' and 'tights' in o and c['y'][1] < waist: return 'tights'
    if p == 'shoes' and 'tights' in o and c['y'][1] > .16 and b > r: return 'tights'
    if p == 'skin': return 'face' if c['front'] else 'scalp' if c['head'] else 'skin'
    if p == 'eyes': return 'eye'
    if p in ('hair', 'shoes'): return p.rstrip('s') if p == 'shoes' else p
    if o['outfit'] == 'male_casualsuit05': return o['pants'] if c['y'][1] < waist + .16 and c['area'] > .02 and b > r * 1.1 else 'shirt' if r > g * 1.35 else o['top']
    if o['outfit'] == 'male_worksuit01': return 'overall' if b > r * 1.25 else 'metal' if c['area'] < .004 else 'thermal'
    if o['outfit'] == 'male_casualsuit02': return 'track' if c['y'][1] < waist + .2 and c['y'][0] < crotch else 'jersey'
    if o.get('apron'): return 'uniform'
    if o['outfit'] == 'female_elegantsuit01': return 'blouse' if (r > g * 1.2 and c['y'][1] > waist - .02) or c['y'][1] > waist + .2 else 'skirt'
    if o['outfit'].startswith('toigo'):
        if c['y'][1] < waist + .2 and c['y'][0] < crotch - .15: return 'twill'
        if '_male' in o['outfit'] and c['x'] < .03 and .002 < c['area'] < .008 and g > r: return 'tie'
        if .0005 < c['area'] < .0010 and c['y'][0] > 1.1 and .07 < c['x'] < .13: c['label'] = True; return o['top']      # the label on the back fills a hole in the cloth: make it cloth too
        if '_female' in o['outfit'] and c['x'] < .035 and c['area'] > .0005 * (o['cm'] / 165) ** 2: return 'shirt'      # no necktie on her
        return 'metal' if c['area'] < .0022 * (min(o['cm'], 165) / 165) ** 2 else 'shirt' if (r + g + b) > 420 or (r > g * 1.7) else o['top']
    return o['pants'] if c['y'][1] < waist + .2 and c['y'][0] < crotch else o['top']

def pack_rects(sz, S):   # skyline, tallest first
    order = sorted(range(len(sz)), key=lambda i: -sz[i][1]); sky = np.zeros(S, int); out = [None] * len(sz)
    for i in order:
        w, h = sz[i]
        if w > S: return None
        mx = np.lib.stride_tricks.sliding_window_view(sky, w).max(1); x = int(np.argmin(mx)); y = int(mx[x])
        if y + h > S: return None
        sky[x:x + w] = y + h; out[i] = (x, y)
    return out
def raster(px, attr, w, h):
    G = np.zeros((h, w, attr.shape[-1])); M = np.zeros((h, w), bool)
    for t, a in zip(px, attr):
        x0, y0 = np.maximum(np.floor(t.min(0) - 1), 0).astype(int); x1 = min(w, int(t[:, 0].max()) + 2); y1 = min(h, int(t[:, 1].max()) + 2); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        yy, xx = np.mgrid[y0:y1, x0:x1] + .5; l1 = ((xx - t[0, 0]) * (t[2, 1] - t[0, 1]) - (yy - t[0, 1]) * (t[2, 0] - t[0, 0])) / d; l2 = ((t[1, 0] - t[0, 0]) * (yy - t[0, 1]) - (t[1, 1] - t[0, 1]) * (xx - t[0, 0])) / d; l0 = 1 - l1 - l2; e = -0.02; m = (l0 >= e) & (l1 >= e) & (l2 >= e)
        if m.any(): G[y0:y1, x0:x1][m] = l0[m][:, None] * a[0] + l1[m][:, None] * a[1] + l2[m][:, None] * a[2]; M[y0:y1, x0:x1] |= m
    if M.any() and not M.all(): i = ndi.distance_transform_edt(~M, return_distances=False, return_indices=True); G = G[i[0], i[1]]
    return G, M
def brow_points(b, o):   # eyebrow cards as a cloud of dark dots to press onto the face
    im = np.asarray(Image.open(A + 'textures/' + b['mat']['diffuse']).convert('RGBA').resize((256, 256), Image.BOX)).astype(np.float64) / 255; r = np.random.default_rng(1); n = 9000; T = b['T']; v = b['V'][T]; a = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1); k = r.choice(len(T), n, p=a / a.sum()); b1, b2 = r.random(n), r.random(n); f = b1 + b2 > 1; b1[f], b2[f] = 1 - b1[f], 1 - b2[f]; w = np.stack([1 - b1 - b2, b1, b2], 1)[..., None]
    X = (v[k] * w).sum(1); q = (b['uv'][b['U'][k]] * w).sum(1); ij = np.clip((q * 256).astype(int), 0, 255); return X, im[255 - ij[:, 1], ij[:, 0], 3]
def hair_points(b):     # where there really is hair, not the clear part of its cards
    im = np.asarray(img(b['mat']['diffuse'], True).resize((512, 512), Image.BOX))[..., 3]; r = np.random.default_rng(2); n = 60000; v = b['V'][b['T']]; a = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1); k = r.choice(len(a), n, p=a / a.sum()); b1, b2 = r.random(n), r.random(n); f = b1 + b2 > 1; b1[f], b2[f] = 1 - b1[f], 1 - b2[f]; w = np.stack([1 - b1 - b2, b1, b2], 1)[..., None]
    q = (b['uv'][b['U'][k]] * w).sum(1); ij = np.clip((q * 512).astype(int), 0, 511); q = (v[k] * w).sum(1)[im[511 - ij[:, 1], ij[:, 0]] > 120]; from scipy.spatial import cKDTree; t = cKDTree(q); m = np.array([len(x) for x in t.query_ball_point(q, .009)]); return q[m > .22 * np.median(m)]      # a stray hair alone on the forehead would leave a smudge
def lawful(o, k, X, Nn, kind, col, r, mpx):     # the county's brown: a tie on a tan shirt, a fur collar, a brass star over the heart and a name bar on the other side
    x, y, z, c = X[..., 0], X[..., 1], X[..., 2], k['chin']; d = c[1] - .088 - y; front = ss(.05, .35, Nn[..., 2])
    if kind != 'duty':      # shirt, and the skin where a shirt without a tie would stand open
        w = np.where(d < .030, .0165 - .10 * np.clip(d, 0, .03) * .3, np.interp(d, [.030, .06, .34], [.0120, .0165, .034])); t = ss(.0018, -.0006, np.abs(x) - w) * ss(-.004, .001, d); n = noise(x.shape, max(.8, .0012 / mpx), r)
        tie = np.array(o['tie']) * (1 + .10 * n + .55 * np.exp(-((np.abs(x) - w * .45) / (w * .3)) ** 2) - .45 * ss(.004, 0, np.abs(d - .031)))[..., None]; edge = 1 - .45 * ss(.006, .001, np.abs(x) - w) * (1 - t)
        return np.clip(col * edge[..., None] * (1 - t[..., None]) + tie * t[..., None], .002, 1)
    fur = ss(.020, .034, y - (c[1] - .155)) * ss(.150, .132, np.hypot(x, z - c[2] + .085)); n = np.random.default_rng(o['seed']).standard_normal(x.shape); n = ndi.gaussian_filter(n, (max(.8, .0035 / mpx), max(.6, .0012 / mpx))); n /= max(n.std(), 1e-9); pile = np.array([.060, .040, .026]) * np.clip(1 + .42 * n, .25, 2.6)[..., None]; col = col * (1 - fur[..., None]) + pile * fur[..., None]
    q = np.stack([x - .092, y - (c[1] - .262)], -1); a = np.arctan2(q[..., 0], q[..., 1]); l = np.hypot(q[..., 0], q[..., 1]); s = 2 * np.pi / 5; h = np.abs((a + s / 2) % s - s / 2); R = .033; ri = R * .47; edge = (R * ri * np.sin(s / 2)) / (ri * np.sin(np.clip(s / 2 - h, 0, 9)) + R * np.sin(h)) if True else 0      # a five pointed star: how far out its edge lies in this direction
    m = ss(.0012, -.0006, l - edge) * front; ring = ss(.0016, .0004, np.abs(l - .0105)); facet = 1 + .55 * np.sign(np.sin(a * 5)) * ss(.002, .008, l) * .5; brass = np.array([.56, .37, .115]) * (facet * (1 - .55 * ring) * (1 + .25 * q[..., 1] / R))[..., None]; shade = ss(.006, 0, l - edge) * front * (1 - m) * .5; col = col * (1 - shade[..., None]) * (1 - m[..., None]) + brass * m[..., None]
    b = np.maximum(np.abs(x + .108) - .021, np.abs(y - (c[1] - .245)) - .0062); m = ss(.0010, -.0006, b) * front; ink = ss(.0010, .0002, np.abs(y - (c[1] - .245)) - .0026) * (np.sin(x * 1700) > -.2) * (np.abs(x + .108) < .016); return col * (1 - m[..., None]) + np.array([.52, .35, .11]) * (1 - .8 * ink[..., None]) * m[..., None]
def bake(o, c, w, h, G, M, r, brow, k):
    W2, H2 = w + 4, h + 4; X, Nn, ao = G[..., :3], G[..., 3:6], G[..., 6]; im = c['arr']; SW, SH = im.size; d = c['q1'] - c['q0']; pu, pv = d[0] / (h if c['rot'] else w) * 2, d[1] / (w if c['rot'] else h) * 2
    box = ((c['q0'][0] - pu) * SW, (1 - c['q1'][1] - pv) * SH, (c['q1'][0] + pu) * SW, (1 - c['q0'][1] + pv) * SH)
    def grab(a, size):  # a crop of the source, in the chart's frame
        t = Image.new(a.mode, (max(1, int(round(box[2] - box[0]))), max(1, int(round(box[3] - box[1])))), a.getpixel((min(a.width - 1, max(0, int((box[0] + box[2]) / 2))), min(a.height - 1, max(0, int((box[1] + box[3]) / 2)))))); t.paste(a, (-int(round(box[0])), -int(round(box[1])))); t = t.resize((size[1], size[0]) if c['rot'] else size, Image.LANCZOS); a = np.asarray(t).astype(np.float64) / 255; return np.transpose(a, (1, 0, 2))[::-1, ::-1] if c['rot'] else a
    s = grab(im, (W2, H2)); al = s[..., 3]; col = lin(s[..., :3]); kind = c['kind']; plain = c['src'].replace('.jpg', '_solid.jpg') if c['piece'] == 'outfit' and kind not in ('denim', 'metal') else ''
    if plain and os.path.exists(A + 'textures/' + plain): col = lin(grab(img(plain, True).resize((SW, SH)), (W2, H2))[..., :3])
    if c['piece'] == 'skin': bare = lin(grab(img(c['src'].replace('.jpg', '_bare.jpg'), True).resize((SW, SH)), (W2, H2))[..., :3]); lb, lp = bare @ [.2126, .7152, .0722], col @ [.2126, .7152, .0722]; stub = ndi.gaussian_filter(np.clip((lb - lp) / np.maximum(lb * .42, 1e-3), 0, 1), .8); col = bare
    mpx = c['m'] * d[0] / (h if c['rot'] else w)      # metres per texel
    fold = np.ones((H2, W2)); up = np.array([0.0, -1.0])
    ys = ndi.gaussian_filter(G[..., 7], 2); gy, gx = np.gradient(ys); g = np.array([gx[M].mean(), gy[M].mean()]) if M.any() else up; up = g / max(np.linalg.norm(g), 1e-9)
    if c['nrm'] is not None:
        nm = Image.fromarray(((c['nrm'] + 1) * 127.5).astype(np.uint8)).resize((SW, SH)); q = grab(nm, (W2, H2)) * 2 - 1; nx, ny = (q[..., 1], q[..., 0]) if c['rot'] else (q[..., 0], q[..., 1]); nd = nx * up[0] - ny * up[1]; fold = np.clip(1 + 0.75 * nd, .45, 1.5) * np.clip(0.45 + 0.6 * q[..., 2], .5, 1.05)
    lumS = col @ [.2126, .7152, .0722]
    # garment axes in metres: v along the drop of the cloth (or down the sleeve), u across it
    yy, xx = np.mgrid[0:H2, 0:W2] * mpx; v = xx * up[0] + yy * up[1]; u = xx * -up[1] + yy * up[0]
    if kind in ('face', 'skin', 'scalp'):
        if o['age'] > 40 and 'african' not in o['skin'] and o['skin'] != 'old_caucasian_male': col = col * np.array([1.02, .93, .86])      # those two are warm enough as they are
        if o['skin'] == 'old_caucasian_male': col = col * .8 + (col @ [.2126, .7152, .0722])[..., None] * .2 * np.array([1.12, .98, .9])
        col = col * (1.06 if 'african' in o['skin'] else 0.82); mouth, eye, chin = k['mouth'], k['eye'], k['chin']; rel = X - mouth; n1 = noise((H2, W2), .7, r) * .5 + noise((H2, W2), 1.6, r) * .5; fw = abs(eye[0]); hr = hexc(o['hair'])
        hs = np.random.default_rng(int(c['id']) + 5).standard_normal((H2, W2)); hs = ndi.gaussian_filter(hs, (3.2, .55) if abs(up[1]) > abs(up[0]) else (.55, 3.2)); hs = hs / max(hs.std(), 1e-9)      # strokes along the way the hair grows
        hairy = 0
        if kind == 'face':      # the scanned noses and cheeks are redder than October makes them
            q = col[..., 0] / np.maximum(col[..., 1], 1e-4); md = np.median(q[M]) if M.any() else 1.4; lp = ss(1.3, .8, np.hypot(rel[..., 0] / (fw * .85), rel[..., 1] / .013)); f = 1 + np.clip(q / md - 1, 0, 1) * (.62 - .25 * lp); col = col * np.stack([1 / f, f ** .12, f ** .05], -1)
        if o.get('stache'):      # a moustache, trimmed straight along the lip, and a day of grey under the jaw
            ax = np.abs(rel[..., 0]); m = ss(1.06, .86, ax / (fw * .92)) * ss(.0025, .0055, rel[..., 1] + .10 * np.maximum(0, ax - fw * .3)) * ss(.0205, .0145, rel[..., 1] + .22 * ax) * ss(k['hz'], k['hz'] + .01, X[..., 2]); m = np.clip(m * (.95 + .08 * n1), 0, .96)[..., None]; st = ndi.gaussian_filter(np.random.default_rng(9).standard_normal((H2, W2)), (2.4, .5) if abs(up[1]) > abs(up[0]) else (.5, 2.4)); st /= max(st.std(), 1e-9); col = col * (1 - m) + hr * np.clip(.80 + .34 * st, .3, 1.7)[..., None] * m
        if o.get('beard') and kind != 'skin' or (o.get('beard') and X[..., 1].max() > chin[1] - .05 and X[..., 1].max() < chin[1] + .08):
            ax = np.abs(rel[..., 0]); line = -.012 + 1.5 * np.maximum(0, ax - fw * 1.15) + .012 * ss(.5, 1.1, ax / fw)                       # the cheek line climbs toward the sideburns
            j = ss(.66, 1.18, ax / fw); top = mouth[1] + (.021 - .14 * ax) * (1 - j) + line * j + .0016 * n1.clip(-2, 2); low = ss(.012, -.016, X[..., 1] - top); lips = 1 - ss(.65, 1.25, np.hypot(rel[..., 0] / (fw * .70), (rel[..., 1] - .001) / .0085)); neck = ss(chin[1] - .045, chin[1] - .012, X[..., 1] + .5 * (X[..., 2] - chin[2])); f = ss(k['hz'] - .035, k['hz'] + .01, X[..., 2]); m = np.clip(low * (1 - lips) * neck * f, 0, 1)
            full = o['beard'] > .5; hairy = np.clip(m, 0, 1) if full else 0
            if full: m = np.clip(m * (.94 + .06 * n1), 0, .95)[..., None]; col = col * (1 - m) + hr * (((.50 + .10 * hs.clip(-2, 2)) if o.get('bush') else .95 + .3 * n1.clip(-2, 2)))[..., None] * m
            else: m = np.clip(m * o['beard'] * 1.5 * (1 + .16 * n1), 0, .62)[..., None]; col = col * (1 - m) + (col * .42 + hr * .30 + .006) * np.array([.93, .99, 1.06]) * m
        if kind == 'face':     # the edge of the lower lid and the top of the lower lip look straight up: under a lamp they would shine white, though brow and upper lip shade them
            up_ = ss(.15, .70, Nn[..., 1]); lid = ss(1.35, .9, np.hypot((np.abs(X[..., 0]) - fw) / (fw * .58), (X[..., 1] - eye[1] + .004) / .0095)); lp_ = ss(1.3, .85, np.hypot(rel[..., 0] / (fw * .95), rel[..., 1] / .0095)); col = col * (1 - .62 * up_ * np.maximum(lid, lp_) - .30 * np.exp(-(rel[..., 1] / .0016) ** 2) * ss(1.1, .9, np.abs(rel[..., 0]) / (fw * .86)))[..., None]
        if kind == 'face':     # eyebrows, pressed on from the MakeHuman brow cards; a darker lash line
            from scipy.spatial import cKDTree
            Bx, ba = brow; near = np.where((np.abs(X[..., 1] - eye[1] - .012) < .035) & (X[..., 2] > k['hz']))
            if len(near[0]):
                dd, ii = cKDTree(Bx[:, :2]).query(X[near][:, :2], k=12, distance_upper_bound=.0045); ok = np.isfinite(dd); wgt = np.where(ok, np.exp(-(np.where(ok, dd, 1) / .0024) ** 2), 0); a = (wgt * ba[np.minimum(ii, len(ba) - 1)]).sum(1) / np.maximum(wgt.sum(1), 1e-6) * ok.any(1); e = np.clip(a * 1.5, 0, .9)[:, None]; col[near] = col[near] * (1 - e) + hr * np.array([.50, .43, .37]) * e
        if kind in ('scalp', 'face') and k.get('hair') is not None: dd, _ = k['hair'].query(X.reshape(-1, 3)); stub = np.maximum(stub, ss(.022, .010, dd.reshape(H2, W2)) * ss(k['hz'] - .014, k['hz'] - .026, X[..., 2]) * (col @ [1, 1, 1] > 0))      # the skin under the hair behind the ears: no bare streaks between the strands
        if kind in ('face', 'scalp') and k.get('strands') is not None: dd, _ = k['strands'].query(X.reshape(-1, 3)); stub = np.maximum(stub, ss(.0145, .0035, dd.reshape(H2, W2) + .0034 * hs.clip(-1.8, 1.8)) * np.maximum(ss(eye[1] + .012, eye[1] + .030, X[..., 1]), ss(fw * 1.62, fw * 1.85, np.abs(X[..., 0])) * ss(eye[1] - .052, eye[1] - .034, X[..., 1])))      # fine hairs and shade where the hair begins, instead of a cut edge
        if o.get('law') and kind == 'skin' and X[..., 1].max() > chin[1] - .30: open_ = ss(chin[1] - .066, chin[1] - .072, X[..., 1]) * ss(.13, .10, np.abs(X[..., 0])) * ss(chin[2] - .16, chin[2] - .12, X[..., 2]); col = col * (1 - open_[..., None]) + lawful(o, k, X, Nn, kind, np.ones_like(col) * np.array(o['under']), r, mpx) * open_[..., None]
        if kind in ('scalp', 'face'): m = np.clip(stub * (1.12 + .10 * hs), 0, 1)[..., None] * (.97 if o.get('hairmesh') else .8); col = col * (1 - m) + hr * ((o.get('roots', .33 + .47 * ss(.12, .40, float(np.mean(hr)))) + .08 * hs.clip(-2, 2)) if o.get('hairmesh') else (.7 + .25 * n1.clip(-2, 2)))[..., None] * m
        if kind == 'face' and o.get('stick'):      # lipstick, put on without a mirror a good while ago
            ax, ry = np.abs(rel[..., 0]), rel[..., 1]; t = np.clip(ax / (fw * .80), 0, 1.2); u_ = .0078 * (1 - t ** 2.2) * (1 - .2 * np.exp(-(ax / .0036) ** 2)); l_ = .0112 * (1 - t ** 2.4); m = (ss(-.0011, .0009, u_ - ry) * ss(-.0011, .0009, ry + l_) * ss(1.02, .94, t) * ss(k['hz'], k['hz'] + .01, X[..., 2]) * np.clip(.82 + .07 * n1, 0, 1))[..., None]; lm = (col @ [.2126, .7152, .0722]); col = col * (1 - m) + np.array(o['stick']) * np.clip(lm / max(np.median(lm[M]), 1e-3), .45, 1.5)[..., None] * m
        col = col * (0.45 + 0.55 * np.clip(ao * 1.15, 0, 1))[..., None]; al = np.ones_like(al)
        if kind in ('face', 'scalp'):      # the scans are painted nearly black where the lips meet: torn into teeth as soon as the mouth moves. Lips stay the colour of lips as far as they can be seen; only further in it gets dark
            ax, ry = np.abs(rel[..., 0]), rel[..., 1]; q = M & (ax < .011) & (ry < -.004) & (ry > -.0095) & (X[..., 2] > k['hz'])
            if kind == 'face' and q.sum() > 30 and '_lip' not in o: g = M & (np.abs(ry) < .011) & (X[..., 2] > k['hz']); b = np.arange(0, .0361, .003); o['_lip'] = np.median(col[q], 0), b[:-1] + .0015, np.array([np.percentile(X[..., 2][g & (ax >= u0) & (ax < u0 + .003)], 97) if (g & (ax >= u0) & (ax < u0 + .003)).sum() > 3 else np.nan for u0 in b[:-1]]); print('  lips', np.round(o['_lip'][0], 3))
            if '_lip' in o:
                lc, bx, bz = o['_lip']; okb = np.isfinite(bz); inner = ss(.0055, .0145, np.interp(ax, bx[okb], bz[okb]) - X[..., 2]) * ss(.0068, .0046, np.abs(ry)); fl = lc * (.74 + .22 * ss(.0050, .0070, ry) - .50 * inner)[..., None]; area = ss(1.22, 1.0, np.hypot(ax / (fw * 1.02), (ry + .001) / .0135)) * (ss(.0035, .0015, ry) if o.get('stache') else 1) * (1 - (hairy if np.ndim(hairy) else 0) * ss(.0045, .0075, np.abs(ry)))
                w_ = (area * np.clip((fl.sum(-1) - col.sum(-1)) / np.maximum(fl.sum(-1), 1e-4) * 3, 0, 1))[..., None]; col = col * (1 - w_) + fl * w_
    elif kind == 'hollow': col = np.ones_like(col) * np.array([.034, .010, .008]); al = np.ones_like(al)
    elif kind == 'teeth':
        ax = np.abs(X[..., 0]) / (abs(k['eye'][0]) / .0315); e = np.array([0, .0082, .0148, .0222, .029]); low = X[..., 1].max() < k['mouth'][1]; e = e * (.68 if low else 1); gap = np.min(np.abs(ax[..., None] - e), -1); i = np.clip(np.searchsorted(e, ax) - 1, 0, 3); rel = X[..., 1] - k['mouth'][1]; root = ss(.0055, .0082, rel) if not low else ss(-.0095, -.0125, rel)
        col = np.array([.36, .315, .235]) * (1 - .55 * ss(.0008, .0002, gap))[..., None] * (1 - .85 * ss(.006, .0185, ax))[..., None] * (1 + .05 * np.sin(i * 2.4 + o['seed']))[..., None] * (.72 if low else 1); col = col * (1 - root[..., None]) + np.array([.09, .030, .026]) * root[..., None]; al = np.ones_like(al)
    elif kind == 'beard':      # loose strands, fewer and lighter on every skin further out
        r2 = np.random.default_rng(300 + c['layer']); along = abs(up[1]) > abs(up[0]); f = lambda a, b: (lambda q: q / max(q.std(), 1e-9))(ndi.gaussian_filter(r2.standard_normal((H2, W2)), (a, b) if along else (b, a))); hs = f(8, .75) * .8 + f(3.5, .6) * .6; hs /= hs.std(); lk = f(16, 3.2); e = ndi.distance_transform_edt(np.pad(M, 1))[1:-1, 1:-1] * mpx; edge = ss(0, .005 + .003 * c['layer'], e + .0012 * hs); al = ss(-.30, .30, hs * .72 + lk * .28 + (.95, .50, .08, -.32)[c['layer']] - 2.6 * (1 - edge)); ax = np.abs(X[..., 0]) / k['eye'][0]
        col = hexc(o['hair']) * ((.56, .68, .80, .91)[c['layer']] * (1 + .17 * hs.clip(-2, 2) + .07 * lk.clip(-2, 2)))[..., None] * (1 - .16 * ss(.35, 1.0, ax))[..., None] * (.65 + .35 * ao)[..., None]
    elif kind == 'eye':     # the lid throws its shade on the upper half; one small spark of sky, or the look is dead
        e = np.array(k['eye']); dx, dy = np.abs(X[..., 0]) - abs(e[0]), X[..., 1] - e[1]; col = col * .60 * (1 - .5 * ss(.0005, .0065, dy))[..., None] * (1 - .55 * ss(-.0036, -.0068, dy))[..., None] * (1 - .25 * ss(.007, .013, np.abs(dx)))[..., None]; sp = ss(.0019, .0008, np.hypot(X[..., 0] - np.sign(X[..., 0]) * abs(e[0]) + .0022, dy - .0024)); col = col * (1 - .75 * sp[..., None]) + .75 * sp[..., None] * np.array([.62, .68, .72]); al = np.ones_like(al)
    elif kind == 'hair':
        on = al > .3; lo = ndi.gaussian_filter(np.where(on, lumS, 0), 5) / np.maximum(ndi.gaussian_filter(on.astype(float), 5), 1e-3); l = lo / max(np.percentile(lo[on], 70) if on.any() else .2, 1e-3); st = np.clip(lumS / np.maximum(lo, 1e-4), .2, 2.6)      # broad light and dark, and the strands on top of it, a good deal stronger
        if o.get('perm'):      # set on rollers every Friday: tight round curls, each with its own light and its dark seam; the loose threads of the cards only show faintly
            q3 = np.random.default_rng(o['seed']); f = lambda w, n: (lambda K, a: np.cos(X @ K.T + a).sum(-1) / (n / 2) ** .5)((lambda d: d / np.linalg.norm(d, axis=1)[:, None] * (2 * np.pi / w) * q3.uniform(.75, 1.3, (n, 1)))(q3.standard_normal((n, 3))), q3.uniform(0, 6.283, n))      # a soft random relief in space: the strands run round its hills
            a_, b_ = f(.030, 14), f(.017, 14); hill = a_ * .75 + b_ * .45; thread = np.sin(hill * 13 + f(.05, 8) * 2) * .5 + .5; roll = (.44 + .56 * ss(-1.5, .9, hill)) * (.80 + .20 * thread) * (1 + .10 * np.clip(f(.06, 8), -1.5, 1.5)); st = st ** .34 * roll * 1.25; l = np.clip(l, .8, 1.1)
        col = (np.clip(l, .35, 1.25) ** .7 * st ** 1.15)[..., None] * hexc(o['hair']) * (0.62 + 0.38 * ao)[..., None]
    elif kind == 'shoe': d = {'shoes01': .74, 'shoes06': .8}.get(o['shoes'], .2); col = (col * (1 - d) + lumS[..., None] * d * np.array([1.06, 1, .93])) * {'shoes01': .52, 'shoes06': 1.7}.get(o['shoes'], .85) * (0.4 + 0.6 * ao)[..., None]; al = np.ones_like(al)
    else:
        lumS = col @ [.2126, .7152, .0722]; al = np.ones_like(al); det = lumS / np.maximum(ndi.gaussian_filter(lumS, max(2, .02 / mpx)), 1e-4)
        if kind == 'denim': md = max(np.median(lumS[M]) if M.any() else .1, 1e-3); q = (lumS / md).clip(.05, 6); g = col / np.maximum(lumS, 1e-4)[..., None]; col = (q ** .7)[..., None] * (g * .34 + .66 * np.array([.93, 1.0, 1.05])) * .10
        else:
            f = {'plaid': 'plaid', 'wool': 'wool', 'canvas': 'canvas', 'rubber': 'rubber', 'vest': 'puffer', 'quilt': 'quilt', 'field': 'canvas', 'duty': 'canvas', 'thermal': 'ribbed', 'overall': 'twill', 'blouse': 'plain', 'skirt': 'plain', 'jersey': 'plain', 'track': 'plain', 'uniform': 'plain', 'tights': 'plain', 'twill': 'plain', 'shirt': o.get('weave') or ('plaid' if o['outfit'] == 'male_casualsuit05' and not o.get('law') else 'plain'), 'metal': 'plain', 'tie': 'plain'}[kind]; L, _ = cloth(f, u, v, r); tone = {'shirt': np.array(o.get('under', (.36, .10, .07))) if o['outfit'] == 'male_casualsuit05' else np.array(o.get('under', (.55, .54, .50))), 'metal': np.array([.09, .08, .07]), 'tie': np.array(o.get('tie', o.get('under', (.1, .1, .1)))), 'tights': np.array(o.get('tights', (.05, .05, .05))), 'uniform': np.array([.105, .22, .212]), 'duty': np.array([.050, .031, .019])}.get(kind, np.array([.62, .62, .62]))
            if kind == 'uniform': wy = k['waist'] + .075; ap = (np.abs(X[..., 1] - wy) < .018) | ((X[..., 1] < wy) & (np.abs(X[..., 0]) < .15) & (Nn[..., 2] > -.1) & (X[..., 1] > wy - .40) & (X[..., 2] > 0)); tone = np.where(ap[..., None], np.array([.60, .59, .55]), tone)
            col = np.clip(L, .05, 1.5)[..., None] * tone * np.clip(det, .55, 1.35)[..., None] ** .8
            if o.get('law') and kind in ('shirt', 'duty'): col = lawful(o, k, X, Nn, kind, col, r, mpx)
            if o.get('closed') and kind in ('shirt', 'tie'):      # a raincoat snapped shut up to the collar: what would be shirt further down is its storm flap
                ax, d = np.abs(X[..., 0]), k['chin'][1] - .088 - X[..., 1]; e = d - (.036 - .50 * np.clip(ax, 0, .05)); m = ss(-.0012, .0012, e)[..., None]; L2, _ = cloth('rubber', u, v, r); y = np.clip(L2, .4, 1.4)[..., None] * np.array(o['closed']); seam = 1 - .55 * ss(.0022, .0006, np.abs(X[..., 0] + .026)) - .28 * ss(.0014, .0004, np.abs(X[..., 0] + .020)); y = y * seam[..., None] * (1 + .25 * ss(.006, .002, np.abs(e - .003)))[..., None]
                for q in (.085, .175, .265, .355): l = np.hypot(X[..., 0], d - q); b = ss(.0078, .0066, l)[..., None]; y = y * (1 - .5 * ss(.0125, .0075, l))[..., None] * (1 - b) + np.array([.022, .021, .020]) * (1 + 1.5 * ss(.0045, .0035, np.abs(l - .004)))[..., None] * b
                col = col * (1 - .6 * ss(.012, 0, -e) * (e < 0))[..., None] * (1 - m) + y * m
            if kind == 'field' and M.any():      # waxed canvas that has been worn for ten years: pale along every seam and edge, darker where hands and weather got to it
                e = ndi.distance_transform_edt(np.pad(M, 1))[1:-1, 1:-1] * mpx; n9 = noise((H2, W2), max(1.2, .006 / mpx), r); wear = ss(.011, .002, e) * np.clip(.55 + .4 * n9, 0, 1) + .5 * ss(1.06, 1.3, det) * np.clip(.5 + .5 * n9, 0, 1); col = col * (1 + .55 * wear)[..., None] * (1 - .16 * ss(.2, 1.6, noise((H2, W2), max(2, .035 / mpx), r)))[..., None]
        hem = ss(.42, .06, X[..., 1]) if kind in ('denim', 'twill', 'overall') else 0; mud = np.clip(hem * (.55 + .35 * noise((H2, W2), 5, r)), 0, .8) if np.ndim(hem) else 0
        col = col * fold[..., None] * (0.3 + 0.7 * ao)[..., None]
        if np.ndim(mud): col = col * (1 - .55 * mud[..., None])
    return np.dstack([np.clip(srgb(col), 0, 1), al])

def fingers(name):      # which finger every point of a hand belongs to and how far along it lies (0 the palm, 1 to 3 the bones of the finger), and where the joints of the left hand are, round which axis each bends, and the tips. The game bends them itself (07eg_fingers.js)
    o = CAST[name]; bm, ba = load('base.pack'); tg = load('targets.pack'); P = shape(o, ba, tg); nb = len(bm['bones']); W = sparse.csr_matrix((ba['wVal'].astype(np.float64), ba['wBone'].astype(int), ba['wOff'].astype(int)), (len(P), nb)).tocsc(); P *= o['cm'] / 100 / np.ptp(P[:13380, 1]); P[:, 1] -= P[:13380, 1].min(); G, T, order_, jh, jt = pose_setup(P, bm); ix = {n: i for i, n in enumerate(order_)}; J0 = {k: P[v].mean(0) for k, v in bm['joints'].items()}; ho = {b['name']: J0[b['head']] for b in bm['bones']}; to = {b['name']: J0[b['tail']] for b in bm['bones']}; par = {b['name']: b['parent'] for b in bm['bones']}
    z = dict(np.load(f'{CACHE}/{name}.npz')); lift = np.array([0, z['joints'][7][1] - jh['wrist.L'][1], 0]); V = skin(P[:13380], W.tocsr()[:13380], G, T) + lift; from scipy.spatial import cKDTree; tree = cKDTree(V); far = 0; col = lambda n: np.asarray(W[:13380, ix[n]].todense()).ravel(); F = np.zeros((13380, 5)); D = np.zeros((13380, 5))
    for s in ('.L', '.R'):
        for f in range(5): a, b, c = (col(f'finger{f + 1}-{k}{s}') for k in (1, 2, 3)); F[:, f] += a + b + c; D[:, f] += a + 2 * b + 3 * c
    best = F.argmax(1); t = D[np.arange(13380), best]; best = np.where(t > .02, best + 1, 0)
    for l in range(3): p = z[f'p{l}']; b = z[f'b{l}'][:, 0]; m = (z[f'r{l}'] == 4) & ((b == 7) | (b == 10)); d, i = tree.query(p); out = np.zeros((len(p), 2)); ok = m & (d < .004); far = max(far, int((m & (d >= .004)).sum())); out[ok, 0] = best[i[ok]]; out[ok, 1] = t[i[ok]]; z[f'f{l}'] = out
    W0 = ho['finger3-1.L'] - ho['wrist.L']; side = ho['finger2-1.L'] - ho['finger5-1.L']; palm = np.cross(W0, side); palm = palm if palm[1] < 0 else -palm; palm /= np.linalg.norm(palm); tab = []; un = lambda v: v / np.linalg.norm(v)
    for f in range(1, 6):
        n = [f'finger{f}-{k}.L' for k in (1, 2, 3)]; q = G[ix[par[n[0]]]]; d = to[n[0]] - ho[n[0]]; pw = q @ palm; thumb = jh['finger1-1.L'] - jh['finger3-1.L']; way = lambda ax, to_: un(ax) * (1 if np.cross(un(ax), jt[n[2]] - jh[n[0]]) @ to_ > 0 else -1)      # which way each axis turns: joints toward the palm, the last two of the thumb toward the fingers and round in front of the palm, of a finger toward the thumb
        tab.append([*(jh[k] + lift for k in n), jt[n[2]] + lift, *(way(G[ix[k]] @ np.cross(to[k] - ho[k], palm), pw) for k in n), way(q @ np.cross(d, W0), q @ W0) if f == 1 else way(pw, thumb), way(q @ W0, pw) if f == 1 else np.zeros(3)])
    z['fing'] = np.array(tab); z['palm'] = un(G[ix['wrist.L']] @ palm); np.savez_compressed(f'{CACHE}/{name}.npz', **z); print(name, 'hand points', [int((z[f'f{l}'][:, 0] > 0).sum()) for l in range(3)], 'not found', far, 'finger lengths', np.round([sum(np.linalg.norm(r[k + 1] - r[k]) for k in range(3)) for r in tab], 3))

def order(t):     # walk the surface from triangle to neighbouring triangle, then number the vertices as they appear
    e = {}
    for i, a in enumerate(t.tolist()):
        for k in range(3): e.setdefault((min(a[k], a[k - 2]), max(a[k], a[k - 2])), []).append(i)
    seen = np.zeros(len(t), bool); out = []
    for s0 in range(len(t)):
        st = [s0]
        while st:
            i = st.pop()
            if seen[i]: continue
            seen[i] = True; out.append(i); a = t[i].tolist()
            for k in range(3): st += [j for j in e[(min(a[k], a[k - 2]), max(a[k], a[k - 2]))] if not seen[j]]
    t = t[out]; u, first = np.unique(t.ravel(), return_index=True); vo = u[np.argsort(first)]; new = np.zeros(t.max() + 1, int); new[vo] = np.arange(len(vo)); return vo, new[t]
def delta(a, bits):   # per column differences, zigzag, low bytes then high bytes
    d = np.diff(a.astype(np.int64), axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)); h = 1 << (bits - 1); d = ((d + h) % (2 * h)) - h; z = np.where(d >= 0, d * 2, -d * 2 - 1).T.ravel(); return z.astype('u1') if bits == 8 else np.concatenate([(z & 255).astype('u1'), (z >> 8).astype('u1')])
def pack():
    names = list(CAST); big = [n for n in names if CAST[n].get('cell', CELL) > CELL]; cols = 8; rows = -(-(len(names) + 3 * len(big)) // cols); rows = max(rows, 2 * -(-len(big) // (cols // 2))); spot = {n: (cols - 2 - 2 * (i % (cols // 2)), 2 * (i // (cols // 2)), 2) for i, n in enumerate(big)}      # the big cells are two by two, laid from the right; everybody else fills what is left. The sheet stays eight cells wide, whatever a phone can take
    full = {(x + a, y + b) for x, y, _ in spot.values() for a in (0, 1) for b in (0, 1)}; free = [(c, r) for r in range(rows) for c in range(cols) if (c, r) not in full]
    for n in names:
        if n not in spot: spot[n] = (*free.pop(0), 1)
    at = Image.new('RGBA', (cols * CELL, rows * CELL)); head = dict(bones=BONES, cell=CELL, cols=cols, rows=rows, people=[]); blob = b''
    def put(a):
        nonlocal blob
        o = len(blob); b = a.tobytes(); blob += b + b'\0' * (-len(b) % 4); return o
    for i, n in enumerate(names):
        z = np.load(f'{CACHE}/{n}.npz'); cx, cy, cw = spot[n]; at.paste(Image.open(f'{CACHE}/{n}.png'), (cx * CELL, cy * CELL)); e = dict(id=n, at=[cx, cy, cw], height=round(float(z['height']), 4), head=dict(zip(('brow', 'cz', 'hw', 'up', 'hd'), np.round(z['hat'], 4).tolist())), girth=dict(zip(('bellyZ', 'hipX', 'hipZ', 'seatZ', 'waistY', 'chestY', 'chestZ'), np.round(z['girth'], 4).tolist())), joints=np.round(z['joints'], 4).tolist(), ends=np.round(z['ends'], 4).tolist(), fing=np.round(z['fing'], 4).tolist(), lods=[])
        for l in range(3):
            gd = z[f'g{l}'] if f'g{l}' in z else np.zeros((len(z[f'p{l}']), 4)); gd = np.pad(gd, ((0, 0), (0, 4 - gd.shape[1]))); hand = gd[:, 3] == 0; ff = z[f'f{l}']; gd[hand] = 0; gd[hand, 0] = ff[hand, 0] * .08 / 127; gd[hand, 1] = ff[hand, 1] * 40 * .08 / 127; p = z[f'p{l}']; nn = z[f'n{l}']; uv = z[f't{l}'].copy(); uv[:, 0] = (cx + cw * uv[:, 0]) / cols; uv[:, 1] = (cy + cw * uv[:, 1]) / rows; w = np.round(z[f'w{l}'] * 255).astype(int); w[:, 0] += 255 - w.sum(1)
            vo, t = order(z[f'i{l}']); hw = 0; code = []
            for q in t.ravel().tolist():
                code.append(hw - q); hw = max(hw, q + 1)
            code = np.array(code); e['lods'].append(dict(n=len(vo), t=len(t), pos=put(delta(np.round(p * 8192).astype(int)[vo], 16)), nor=put(delta(np.round(nn * 127).astype(int)[vo], 8)), uv=put(delta(np.round(np.clip(uv, 0, 1) * 65535).astype(int)[vo], 16)), w=put(w[vo].astype('u1').T.ravel()), b=put(z[f'b{l}'][vo].astype('u1').T.ravel()), reg=put(z[f'r{l}'][vo].astype('u1')), **(dict(grip=put(delta(np.clip(np.round(gd / [.08, .08, .08, 1] * 127), -127, 127).astype(int)[vo], 8))) if l < 2 else {}), idx=put(np.concatenate([(code & 255).astype('u1'), (code >> 8).astype('u1')]))))
        head['people'].append(e)
    os.makedirs(OUT, exist_ok=True); hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4); open(f'{OUT}/bodies.bin', 'wb').write(gzip.compress(struct.pack('<I', len(hj)) + hj + blob, 9)); at.save(f'{CACHE}/atlas.png'); at.save(f'{OUT}/atlas.webp', quality=80, method=6, alpha_quality=60); print('bodies', os.path.getsize(f'{OUT}/bodies.bin') // 1024, 'KB  atlas', at.size, os.path.getsize(f'{OUT}/atlas.webp') // 1024, 'KB')
if MODE == 'pack': pack()
elif MODE == 'fingers':
    for n in sys.argv[4:] or CAST: fingers(n)
else:
    for n in sys.argv[4:]:
        if n[:2] != '--': build(n)

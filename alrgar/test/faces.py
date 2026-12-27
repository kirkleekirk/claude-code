# test/faces.py CACHE OUT.png name,name [mouth|eyes] : the faces tools/make_people.py has cached, moving: at rest, half and fully open mouth, a smile, eyes shut, brows up, and talking from the side
import sys, numpy as np
from PIL import Image
C, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(','); W = 330; near = sys.argv[4] if len(sys.argv) > 4 else ''; WM, DY = {'mouth': (.075, -.072), 'eyes': (.1, 0)}.get(near, (.2, -.03)); rows = []
STATES = [(0, 0, 0, 0, 0), (0, .5, 0, 0, 0), (0, 1, 0, 0, 0), (0, .1, .6, 0, .3), (0, 0, 0, 1, 0), (0, .25, 0, 0, 1), (38, .8, 0, 0, 0)]      # angle, mouth, smile, eyelids, brows
def moved(P, G, mouth, smile, lid, brow):      # the same sums as the shader in 07e_folk.js
    c = np.round(G[:, 3] * 127); m, e = c > 0, c < 0; Q = P.copy(); g = np.round(G[:, :3] / .08 * 127) / 127 * .016; Q[m] += g[m] * mouth + ((c[m] - 1) / 126)[:, None] * smile * .013 * np.stack([np.sign(P[m, 0]) * .43, np.full(m.sum(), .85), np.full(m.sum(), -.3)], 1); Q[e] += g[e] * lid; Q[e, 1] += (-c[e] - 1) / 126 * .0063 * brow; return Q
for nm in names:
    d = np.load(f'{C}/{nm}.npz'); P0, N, T, I, G = d['p0'], d['n0'], d['t0'], d['i0'], d['g0']; tex = np.asarray(Image.open(f'{C}/{nm}.png').convert('RGBA')).astype(float) / 255; ey = d['ends'][3]; r0 = d['r0']; keep = (np.abs(P0[I][:, :, 1] - ey[1] - DY) < WM * .65).all(1); I = I[keep]; ims = []
    if G.shape[1] == 3: G = np.pad(G, ((0, 0), (0, 1)))
    for a, *st in STATES:
        t = np.radians(a); R = np.array([[np.cos(t), 0, -np.sin(t)], [0, 1, 0], [np.sin(t), 0, np.cos(t)]]); Q = (moved(P0, G, *st) - [0, ey[1] + DY, ey[2] - .05 * (a != 0)]) @ R.T; M = N @ R.T; X = W / 2 + Q[:, 0] * W / WM; Y = W / 2 - Q[:, 1] * W / WM; zb = np.full((W, W), -9.); im = np.full((W, W, 3), .55)
        for f in I:
            x, y, z = X[f], Y[f], Q[f, 2]; x0, x1, y0, y1 = int(max(0, np.floor(x.min()))), int(min(W - 1, np.ceil(x.max()))), int(max(0, np.floor(y.min()))), int(min(W - 1, np.ceil(y.max())))
            if x1 < x0 or y1 < y0: continue
            D = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
            if abs(D) < 1e-9: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / D; b1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / D; b2 = 1 - b0 - b1; ok = (b0 >= -1e-6) & (b1 >= -1e-6) & (b2 >= -1e-6)
            if not ok.any(): continue
            zz = b0 * z[0] + b1 * z[1] + b2 * z[2]; uv = b0[..., None] * T[f[0]] + b1[..., None] * T[f[1]] + b2[..., None] * T[f[2]]; H = tex.shape[0]; c = tex[np.clip((uv[..., 1] * H).astype(int), 0, H - 1), np.clip((uv[..., 0] * H).astype(int), 0, H - 1)]
            if r0[f[0]] == 3: ok &= c[..., 3] > .45
            sub = zb[y0:y1 + 1, x0:x1 + 1]; ok &= zz > sub
            if not ok.any(): continue
            n = b0[..., None] * M[f[0]] + b1[..., None] * M[f[1]] + b2[..., None] * M[f[2]]; n /= np.maximum(np.linalg.norm(n, axis=2), 1e-6)[..., None]; s = .45 + .55 * np.clip(n @ np.array([.35, .6, .72]), 0, 1); sub[ok] = zz[ok]; im[y0:y1 + 1, x0:x1 + 1][ok] = (c[..., :3] ** (1 / 1.0) * s[..., None])[ok]
        ims.append(im)
    rows.append(np.concatenate(ims, 1))
Image.fromarray((np.clip(np.concatenate(rows, 0), 0, 1) * 255).astype(np.uint8)).save(out)

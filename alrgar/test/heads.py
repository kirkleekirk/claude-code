# test/heads.py CACHE OUT.png name,name [lod]: the heads tools/make_people.py has cached: front, side, back, three-quarter
import sys, numpy as np
from PIL import Image
C, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(','); lod = sys.argv[4] if len(sys.argv) > 4 else '0'; W = 360
rows = []
for nm in names:
    d = np.load(f'{C}/{nm}.npz'); P = d['p' + lod]; N = d['n' + lod]; T = d['t' + lod]; I = d['i' + lod]; tex = np.asarray(Image.open(f'{C}/{nm}.png').convert('RGBA')).astype(float) / 255; h = float(d['height']); cy = h - .13; r0 = d['r' + lod]
    if len(rows) == 0: print(nm, 'uv', T.min(0), T.max(0), tex.shape, 'regions', np.unique(r0), 'hair tris', (r0[I[:, 0]] == 3).sum())
    keep = (P[I][:, :, 1] > cy - .19).all(1); I = I[keep]; ims = []
    for a in (0, 90, 180, 35):
        t = np.radians(a); R = np.array([[np.cos(t), 0, -np.sin(t)], [0, 1, 0], [np.sin(t), 0, np.cos(t)]]); Q = (P - [0, cy, float(d['hat'][1])]) @ R.T; M = N @ R.T
        X = W / 2 + Q[:, 0] * W / .36; Y = W / 2 - Q[:, 1] * W / .36; zb = np.full((W, W), -9.); im = np.full((W, W, 3), .55)
        for f in I:
            x, y, z = X[f], Y[f], Q[f, 2]; x0, x1, y0, y1 = int(max(0, np.floor(x.min()))), int(min(W - 1, np.ceil(x.max()))), int(max(0, np.floor(y.min()))), int(min(W - 1, np.ceil(y.max())))
            if x1 < x0 or y1 < y0: continue
            D = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
            if abs(D) < 1e-9: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / D; b1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / D; b2 = 1 - b0 - b1; ok = (b0 >= -1e-6) & (b1 >= -1e-6) & (b2 >= -1e-6)
            if not ok.any(): continue
            zz = b0 * z[0] + b1 * z[1] + b2 * z[2]; uv = b0[..., None] * T[f[0]] + b1[..., None] * T[f[1]] + b2[..., None] * T[f[2]]; px = np.clip((uv[..., 0] * tex.shape[1]).astype(int), 0, tex.shape[1] - 1); py = np.clip((uv[..., 1] * tex.shape[0]).astype(int), 0, tex.shape[0] - 1); c = tex[py, px]
            if r0[f[0]] == 3: ok &= c[..., 3] > .45
            sub = zb[y0:y1 + 1, x0:x1 + 1]; ok &= zz > sub
            if not ok.any(): continue
            n = b0[..., None] * M[f[0]] + b1[..., None] * M[f[1]] + b2[..., None] * M[f[2]]; n /= np.maximum(np.linalg.norm(n, axis=2), 1e-6)[..., None]; s = .45 + .55 * np.clip(n @ np.array([.35, .6, .72]), 0, 1); sub[ok] = zz[ok]; im[y0:y1 + 1, x0:x1 + 1][ok] = (c[..., :3] * s[..., None])[ok]
        ims.append(im)
    rows.append(np.concatenate(ims, 1))
Image.fromarray((np.clip(np.concatenate(rows, 0), 0, 1) * 255).astype(np.uint8)).save(out)

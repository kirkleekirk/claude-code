# test/people.py CACHE OUT.png name,name [hands] [lod]: the people tools/make_people.py has cached, front and back (or their hands). Red = the wrong side of a surface shows: a hole, unless it is the inside of a collar, cuff or hem
import sys, numpy as np; from PIL import Image
CACHE, OUT, names = sys.argv[1], sys.argv[2], sys.argv[3].split(','); hands = len(sys.argv) > 4 and sys.argv[4] == 'hands'; lod = sys.argv[5] if len(sys.argv) > 5 else '0'
def view(P, N, R, T, D, c, S, w, h):   # D: direction toward the camera
    D = np.array(D, float); D /= np.linalg.norm(D); u = np.cross([0, 1, 0], D); u /= np.linalg.norm(u); v = np.cross(D, u); Q = P - c; X, Y, Z = (Q @ u) * S + w / 2, h / 2 - (Q @ v) * S, Q @ D
    img = np.zeros((h, w, 3), np.uint8) + 40; zb = np.full((h, w), -1e9); G = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); G /= np.maximum(np.linalg.norm(G, axis=1), 1e-12)[:, None]; red = 0
    x0, x1, y0, y1 = X[T].min(1), X[T].max(1), Y[T].min(1), Y[T].max(1)
    for i in np.where((x1 > 0) & (x0 < w) & (y1 > 0) & (y0 < h))[0]:
        a, b, c3 = T[i]; xa, xb, xc, ya, yb, yc = X[a], X[b], X[c3], Y[a], Y[b], Y[c3]; i0, i1, j0, j1 = int(max(0, x0[i])), int(min(w - 1, x1[i] + 1)), int(max(0, y0[i])), int(min(h - 1, y1[i] + 1)); de = (yb - yc) * (xa - xc) + (xc - xb) * (ya - yc)
        if abs(de) < 1e-9: continue
        yy, xx = np.mgrid[j0:j1 + 1, i0:i1 + 1]; l0 = ((yb - yc) * (xx - xc) + (xc - xb) * (yy - yc)) / de; l1 = ((yc - ya) * (xx - xc) + (xa - xc) * (yy - yc)) / de; l2 = 1 - l0 - l1; m = (l0 >= 0) & (l1 >= 0) & (l2 >= 0); zz = l0 * Z[a] + l1 * Z[b] + l2 * Z[c3]; sub = zb[j0:j1 + 1, i0:i1 + 1]; m &= zz > sub
        if not m.any(): continue
        sub[m] = zz[m]; n = l0[..., None] * N[a] + l1[..., None] * N[b] + l2[..., None] * N[c3]; n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); g = G[i] if G[i] @ D > 0 else -G[i]; d = n @ g; L = np.clip((d + .05) / .45, 0, 1); s = .4 + .6 * np.clip(n @ (D * .7 + v * .5 + u * .25), 0, 1); base = np.array([235, 215, 200]) if R[a] == 4 else np.array([150, 110, 80]) if R[a] == 3 else np.array([150, 175, 200]); col = base * s[..., None]; bad = L < .5; col = np.where(bad[..., None], np.array([255, 0, 0]), col); img[j0:j1 + 1, i0:i1 + 1][m] = col[m]
    return img
rows = []
for n in names:
    z = np.load(f'{CACHE}/{n}.npz'); P, N, R, T = z['p' + lod], z['n' + lod], z['r' + lod], z['i' + lod]; J = z['joints']; H = float(z['height'])
    if hands: hc = (J[7] + z['ends'][0]) / 2; rows.append(np.concatenate([view(P, N, R, T, d, hc, 1500, 330, 330) for d in ((1, .2, 0), (-1, .1, .25), (.1, .2, 1), (0, .2, -1))], 1))
    else: rows.append(np.concatenate([view(P, N, R, T, d, [0, H / 2, 0], 290, 215, 560) for d in ((0, 0, 1), (0, 0, -1))], 1))
if hands: im = np.concatenate(rows, 0)
else: k = 4; rows += [np.zeros_like(rows[0])] * (-len(rows) % k if len(rows) > k else 0); im = np.concatenate([np.concatenate(rows[i:i + k], 1) for i in range(0, len(rows), k)], 0)
Image.fromarray(im).save(OUT)

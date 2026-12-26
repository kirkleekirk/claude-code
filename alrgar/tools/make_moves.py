# make_moves.py cmu.h5 out.bin : real people's movement for the townsfolk and Wade, taken from the CMU Graphics Lab Motion Capture Database
# (mocap.cs.cmu.edu, funded by NSF EIA-0196217; free to use, also in products that are sold; the raw data itself may not be resold).
# cmu.h5 is Google DeepMind's conversion: https://storage.googleapis.com/dm_control/cmu_2020_dfe3e9e0.h5 (477 MB, not kept in the repository). Needs numpy, h5py.
#   strides   several people's steps at five speeds, laid over each other: 32 moments of one stride (0 = the left foot lands), left and right made equal
#   clips     somebody standing, waiting, looking about, in his own time; the end flows into the beginning
# For every moment: eleven turns (hips, spine, chest, neck, head; upper arm, forearm, hand left, then right) as 3 x int16 (x, y, z of a quaternion with w >= 0) in the
# person's own space (x left, y up, z ahead). Trunk and head: away from how he holds himself on average. Arms: from hanging straight down, elbow bending forward.
# Then where the hips are (x, y, z in thousandths of the leg), away from their average.
import h5py, numpy as np, json, sys, struct, gzip
F = h5py.File(sys.argv[1], 'r'); FPS = 15
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def Q2M(q): w, x, y, z = q.T; return np.stack([1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)], -1).reshape(-1, 3, 3)
def M2Q(m):
    m = m.reshape(-1, 3, 3); K = np.zeros((len(m), 4, 4)); a = lambda i, j: m[:, i, j]
    K[:, 0, 0] = a(0,0)-a(1,1)-a(2,2); K[:, 1, 1] = a(1,1)-a(0,0)-a(2,2); K[:, 2, 2] = a(2,2)-a(0,0)-a(1,1); K[:, 3, 3] = a(0,0)+a(1,1)+a(2,2)
    K[:, 0, 1] = K[:, 1, 0] = a(0,1)+a(1,0); K[:, 0, 2] = K[:, 2, 0] = a(0,2)+a(2,0); K[:, 1, 2] = K[:, 2, 1] = a(1,2)+a(2,1); K[:, 0, 3] = K[:, 3, 0] = a(2,1)-a(1,2); K[:, 1, 3] = K[:, 3, 1] = a(0,2)-a(2,0); K[:, 2, 3] = K[:, 3, 2] = a(1,0)-a(0,1)
    q = np.linalg.eigh(K / 3)[1][:, :, -1]; q *= np.where(q[:, 3:] < 0, -1, 1); return q   # x y z w
def meanM(m): u, s, v = np.linalg.svd(m.reshape(-1, 3, 3).sum(0)); return u @ np.diag([1, 1, np.linalg.det(u @ v)]) @ v
def rot(ax, deg): a = np.radians(deg); c, s = np.cos(a), np.sin(a); return {'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]), 'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])}[ax]
def load(k, a=None, b=None):
    w = F['CMU_' + k]['walkers/walker_0']; P = w['body_positions'][:].T.reshape(-1, 31, 3).astype(float); R = np.stack([Q2M(q) for q in w['body_quaternions'][:].T.reshape(-1, 31, 4).transpose(1, 0, 2).astype(float)], 1)
    s = slice(int((a or 0) / .03), int(b / .03) if b else None); return P[s], R[s]
TRUNK = [0, 11, 13, 14, 16]   # root, lowerback, thorax, lowerneck, head
S = np.diag([-1., 1, 1]); CL = np.diag([-1., 1, -1])
HL = np.array([[0, 0, -1.], [0, 1, 0], [1, 0, 0]]); HR = np.array([[0, 0, 1.], [0, 1, 0], [-1, 0, 0]])   # columns: where the hand's own x (palm side), y (up the arm), z (thumb) lie in the recording's hand
FIX = {'uL': 5, 'fL': 2, 'uR': 6, 'fR': 14}   # the conversion holds the right arm some ten degrees away from the body, whoever wears the suit
def frames(P, R, fwd):   # fwd: (n, 3) level heading; returns 11 turns per moment and the hips
    left = np.cross([0, 0, 1.], fwd); M = np.stack([left, np.tile([0, 0, 1.], (len(P), 1)), fwd], 1); T = np.einsum('nij,nbjk->nbik', M, R); out = np.zeros((len(P), 11, 3, 3))
    for i, b in enumerate(TRUNK): out[:, i] = T[:, b] @ meanM(T[:, b]).T
    out[:, 5] = rot('z', FIX['uL']) @ T[:, 18] @ CL; out[:, 6] = rot('z', FIX['fL']) @ T[:, 19] @ CL; out[:, 7] = rot('z', FIX['fL']) @ T[:, 21] @ HL
    out[:, 8] = rot('z', FIX['uR']) @ T[:, 25] @ CL; out[:, 9] = rot('z', FIX['fR']) @ T[:, 26] @ CL; out[:, 10] = rot('z', FIX['fR']) @ T[:, 28] @ HR
    for f, h, s in ((6, 7, 1), (9, 10, -1)):   # two markers on a hand tell little: how it moves against the forearm is kept, softened; how it hangs is ours (slightly bent, thumb a little inward)
        E = np.einsum('nji,njk->nik', out[:, f], out[:, h]); E = meanM(E).T @ E; q = M2Q(E); w = .55; q = unit(np.concatenate([q[:, :3] * w, q[:, 3:] * w + 1 - w], 1)); out[:, h] = out[:, f] @ (rot('y', -14 * s) @ rot('x', -7)) @ Q2M(q[:, [3, 0, 1, 2]])
    return out, M
LEG = lambda P: float(np.mean(np.linalg.norm(P[:, 2] - P[:, 3], axis=1) + np.linalg.norm(P[:, 3] - P[:, 4], axis=1)))
def lands(P, d, foot):   # the moments this foot comes down
    x = ((P[:, foot] + P[:, foot + 1]) / 2 - P[:, 0]) @ d; z = np.minimum(P[:, foot, 2] - .05, P[:, foot + 1, 2]); v = np.linalg.norm(np.gradient((P[:, foot] + P[:, foot + 1]) / 2, .03, axis=0)[:, :2], axis=1); sp = np.linalg.norm(P[-1, 0, :2] - P[0, 0, :2]) / (len(P) * .03); down = v < .45 * sp; out = []
    for i in range(1, len(P)):
        if down[i] and not down[i - 1] and x[i] > 0:
            f = (v[i - 1] - .45 * sp) / max(1e-6, v[i - 1] - v[i]); out.append(i - 1 + f)
    return out
def turnBy(q, t):   # the same turn, only this part of it (x y z w)
    q = q * np.where(q[..., 3:] < 0, -1, 1); a = np.arccos(np.clip(q[..., 3], -1, 1)); s = np.sin(a); k = np.where(s > 1e-6, np.sin(a * t) / np.maximum(s, 1e-6), t); return np.concatenate([q[..., :3] * k[..., None], np.cos(a * t)[..., None]], -1)
def closed(m, end, h, hend):   # nobody steps the same twice: what is missing between the end of a stride and its beginning is spread over all of it, or he hitches once a stride
    N = len(m); t = np.arange(N) / N - .5; D = M2Q(np.einsum('bij,bkj->bik', m[0], end)); W = Q2M(turnBy(np.tile(D, (N, 1, 1)), np.tile(t[:, None], (1, len(D)))).reshape(-1, 4)[:, [3, 0, 1, 2]]).reshape(N, -1, 3, 3); return W @ m, h + np.outer(t, h[0] - hend)
def stride(clips, N=32):
    acc = []; info = []
    for k in clips:
        P, R = load(k); d = P[-1, 0] - P[0, 0]; d[2] = 0; T = len(P) * .03; sp = np.linalg.norm(d) / T; d = unit(d); O, M = frames(P, R, np.tile(d, (len(P), 1))); L = lands(P, d, 4); Rr = lands(P, d, 9); q = M2Q(O).reshape(len(P), 11, 4)
        for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
        hp = np.einsum('nij,nj->ni', M, P[:, 0]); hp -= np.outer(np.arange(len(P)), (hp[-1] - hp[0]) / (len(P) - 1)) * [1, 0, 1]; hp /= LEG(P)
        for own, other, mir in ((L, Rr, False), (Rr, L, True)):
            for a, b in zip(own, own[1:]):
                if not .3 < (b - a) * .03 < 1.8: continue
                t = a + (b - a) * np.arange(N + 1) / N; i = np.minimum(t.astype(int), len(q) - 2); f = (t - i)[:, None, None]; m = Q2M(unit(q[i] * (1 - f) + q[i + 1] * f).reshape(-1, 4)[:, [3, 0, 1, 2]]).reshape(N + 1, 11, 3, 3); h = hp[i] * (1 - f[:, 0]) + hp[i + 1] * f[:, 0]; m, h = closed(m[:-1], m[-1], h[:-1], h[-1]); h = h - h.mean(0)
                if mir: m = S @ m @ S; m = m[:, [0, 1, 2, 3, 4, 8, 9, 10, 5, 6, 7]]; h = h * [-1, 1, 1]
                acc.append((m, h)); info.append((k, sp / LEG(P), (b - a) * .03))
    m = np.stack([a[0] for a in acc]); h = np.mean([a[1] for a in acc], 0); O = np.array([[meanM(m[:, i, b]) for b in range(11)] for i in range(N)]); print(len(acc), 'strides; speed %.2f legs/s, one stride %.2f s' % (np.mean([x[1] for x in info]), np.mean([x[2] for x in info]))); return O, h
def smoothQ(q, n):   # a little less tremble than the markers had
    for _ in range(n): p = np.concatenate([q[:1], q, q[-1:]]); q = unit(p[:-2] + 2 * p[1:-1] + p[2:])
    return q
def clip(k, a, b, blend=0.9, turns=False):   # turns: he stepped round on the spot; his way of facing is taken out, our feet stay where they are
    P, R = load(k, a, b + blend); hd = np.cross(P[:, 2] - P[:, 7] + (P[:, 18] - P[:, 25]) * .5, [0, 0, 1.]); hd[:, 2] = 0; d = np.tile(unit(unit(hd).mean(0)), (len(P), 1))
    if turns: x = np.arange(-60, 61); k2 = np.exp(-(x * .03 / .45) ** 2 / 2); hu = unit(hd); d = unit(np.stack([np.convolve(np.pad(hu[:, c], 60, mode='edge'), k2 / k2.sum(), 'valid') for c in range(3)], 1))
    O, M = frames(P, R, d); q = M2Q(O).reshape(len(P), 11, 4)
    for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    q = smoothQ(q, 2); feet = (P[:, 4] + P[:, 9]) / 2; h = np.einsum('nij,nj->ni', M, P[:, 0] - feet * [1, 1, 0]) / LEG(P); g = np.exp(-(np.arange(-40, 41) * .03 / .3) ** 2 / 2); h = np.stack([np.convolve(np.pad(h[:, c], 40, mode='edge'), g / g.sum(), 'valid') for c in range(3)], 1); h -= h.mean(0); t = np.arange(0, b - a - 1e-6, 1 / FPS); n = len(t)   # his feet stepped about, ours stand: the hips only drift
    def at(t): x = np.minimum(t / .03, len(q) - 1.001); i = x.astype(int); f = (x - i)[:, None]; return unit(q[i] * (1 - f[..., None]) + q[i + 1] * f[..., None]), h[i] * (1 - f) + h[i + 1] * f
    A, ha = at(t); m = t < blend; B, hb = at(t[m] + b - a); w = (t[m] / blend); w = w * w * (3 - 2 * w); s = np.where((A[m] * B).sum(-1, keepdims=True) < 0, -1, 1); A[m] = unit(A[m] * w[:, None, None] + s * B * (1 - w)[:, None, None]); ha[m] = ha[m] * w[:, None] + hb * (1 - w)[:, None]
    return Q2M(A.reshape(-1, 4)[:, [3, 0, 1, 2]]).reshape(n, 11, 3, 3), ha
STRIDES = [('slow', .85, ['037_01', '008_04', '007_04', '007_05', '049_07', '049_08']), ('walk', 1.3, ['035_%02d' % i for i in range(1, 17)] + ['035_%d' % i for i in range(28, 35)]), ('brisk', 1.85, ['007_10', '007_11', '007_12', '008_06', '008_07', '008_08', '008_09']), ('jog', 3.1, ['035_%d' % i for i in range(17, 27)] + ['016_36', '016_38', '016_39']), ('run', 4.6, ['127_06', '127_07', '127_08', '016_45', '016_46', '016_48', '016_49', '009_01', '009_02', '009_04', '009_06', '009_08', '009_10'])]
CLIPS = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else []
def pack(O, h): q = M2Q(O).reshape(len(O), 33 + 11)[:, :].reshape(len(O), 11, 4)[..., :3]; return np.concatenate([np.round(q * 32767).reshape(len(O), 33), np.round(h * 1000 * 8)], 1).astype(np.int16)
if __name__ == '__main__':
    head, data, at = [], [], 0
    for n, v, c in STRIDES: O, h = stride(c); D = pack(O, h); head.append({'id': n, 'v': v, 'at': at, 'n': len(D)}); data.append(D); at += len(D)
    for n, k, a, b, *t in CLIPS: O, h = clip(k, a, b, turns=bool(t)); D = pack(O, h); head.append({'id': n, 'fps': FPS, 'at': at, 'n': len(D)}); data.append(D); at += len(D); print(n, len(D), 'moments')
    # differences from moment to moment, wrapped to 16 bits, low bytes and high bytes apart
    D = np.concatenate(data).T.astype(np.int32); D = np.diff(D, axis=1, prepend=0).astype(np.int16).astype(np.int32); D = (((D << 1) ^ (D >> 15)) & 0xffff).astype('<u2').tobytes(); lo, hi = D[::2], D[1::2]; js = json.dumps(head, separators=(',', ':')).encode(); raw = struct.pack('<II', len(js), at) + js + lo + hi; z = gzip.compress(raw, 9, mtime=0); open(sys.argv[2], 'wb').write(z); print(at, 'moments,', len(z), 'bytes')

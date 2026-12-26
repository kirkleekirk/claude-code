# test/proportions.py CACHE [name,name]: are the people tools/make_people.py has cached built like people? Each measure as a share of the height, beside what is usual for grown men and women.
#   crotch   hip joint, height            men .50 to .53, women .49 to .52        shoulder  width over both upper arms   men .26 to .29, women .24 to .27 (in clothes a little more)
#   knee     height of the knee           .26 to .29                              head      chin to crown                .125 to .14
#   thigh    width of a trouser leg at mid thigh, shin  at mid shin: over .095 and .07 for work trousers;  hem  where the jacket ends (over .50 the legs look long);  arm  shoulder to wrist .30 to .325
import sys, glob, os, numpy as np
C = sys.argv[1]; names = sys.argv[2].split(',') if len(sys.argv) > 2 else sorted(os.path.basename(f)[:-4] for f in glob.glob(C + '/*.npz')); print(' ' * 8, 'height crotch  knee shoulder  head  thigh  shin   hem   arm')
for n in names:
    z = np.load(f'{C}/{n}.npz'); P, R, J, H = z['p0'], z['r0'], z['joints'], float(z['height']); w, b = z['w0'], z['b0']; W = np.zeros((len(P), 17)); np.put_along_axis(W, b, w, 1)
    def wide(m, y, q=.02): v = P[m & (np.abs(P[:, 1] - y) < q)]; return np.ptp(v[:, 0]) if len(v) > 3 else 0
    y5 = J[5][1]; sh = P[(np.abs(P[:, 1] - y5 + .06) < .05)]; leg = W[:, 11] + W[:, 12] + W[:, 13] > .5; th = wide(leg & (R == 2), (J[11][1] + J[12][1]) / 2); sn = wide(leg & (R == 2), (J[12][1] + J[13][1]) / 2); body = W[:, 5:11].sum(1) < .3; top = P[(R == 1) & body]; hem = np.percentile(top[:, 1], 1) if len(top) else 0
    arm = np.linalg.norm(J[6] - J[5]) + np.linalg.norm(J[7] - J[6]); face = P[(W[:, 4] > .9) & (R == 4)]; head = H - face[:, 1].min() if len(face) else 0
    print(f'{n:8s} {H:5.2f}  {J[11][1] / H:.3f}  {J[12][1] / H:.3f}  {np.ptp(sh[:, 0]) / H:.3f}   {head / H:.3f}  {th / H:.3f}  {sn / H:.3f}  {hem / H:.3f}  {arm / H:.3f}')

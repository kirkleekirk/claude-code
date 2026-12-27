# hands.py out.png who "shape;shape" [size [things]] : every shape of a hand close up from three sides, with the thing in it. shape: a name out of HANDS (07eg_fingers.js), or name=js expression that gives one
#   things: "cup;can;…" what lies in each hand (as heldM names it), or - for nothing. ALRGAR_HTML, ALRGAR_Q as for the others. python3 test/hands.py /tmp/a.png wade "tube;fist;point"
import os, sys, asyncio, io, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
from PIL import Image, ImageDraw
SETUP = '''(() => { window.HV = { sh: 'loose', what: null }; labOpen(); LAB.red = false; document.getElementById('lab').style.display = 'none'; const q = actor({ ...(CAST_ME[WHO] || {}), kind: WHO, pos: LAB.base.clone(), yaw: 0, active: true, hours: [0, 24] }); LAB.who = 'vest'; labPick('vest', 0); LAB.list.length = 0; LAB.list.push(q); LAB.p = q; HERO.show = false; HV.p = q; FOLK.thin.value = 0; LAB.m.visible = false; for (const k of ['seat', 'desk']) LAB.stage[k].visible = false; labCamera(); labWorld(0.05); labWorld(0.05);
  q.pose = (p, K, t) => { const J = K.J, u = K.h / 1.75; for (let i = 0; i < 17; i++) fRot(i, 0, 0, 0, i > 4 && i !== 8 && i !== 11 && i !== 14); fSolve(J, 0, J[1], J[2]); fIK(J, 11, 0.1 * u, K.ankle, J[41], 0.1, 0, 1); fIK(J, 14, -0.1 * u, K.ankle, J[41], -0.1, 0, 1); const g = { q: new THREE.Quaternion(), x: 0.24 * u, y: 1.22 * u, z: 0.36 * u, sh: HV.sh }; g.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0.94, 0.1, -0.34).normalize(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1))); g.q.setFromEuler(new THREE.Euler(-1.25, -0.25, 0)); gripTo(J, 1, g, g, 1, 1, 0.5, -1, -0.1); };
  q.after = (row) => { if (HV.what && HV.what !== '-') { const n = HV.what.split(':'), m = n[1] ? heldM(q, row, 1, n[1]) : null; if (n[0] === 'coal') { m.multiply(new THREE.Matrix4().makeScale(n[2] || 1, n[2] || 1, n[2] || 1)); FOLK.prop('coal', m); } else if (n[0] === 'mug') { m.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 * (n[2] ?? 0))); FOLK.prop('mug', m); } else if (n[0] === 'cig') FOLK.prop('cig', heldM(q, row, 1, 'cig')); else if (HV.draw && HV.draw[n[0]]) HV.draw[n[0]](q, row, m); else FOLK.prop(n[0], m); } HV.m = boneM(row, 7, new THREE.Matrix4()); }; return 1; })()'''
async def main():
    a = sys.argv + [None] * 9; out, who, L = a[1], a[2], a[3].split(';'); size = int(a[4] or 300); W = (a[5] or '').split(';') if a[5] else ['-'] * len(L)
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, size, size); await page.goto(f'{GAME}?test=1&preset=low' + os.environ.get('ALRGAR_Q', '')); await page.wait_for_function('window.__ready === true', timeout=600000)
        ev = lambda s: page.evaluate('async (s) => { const r = await window.ALRGAR.ev(s); return typeof r === "string" ? r : JSON.stringify(r) }', s)
        await ev("(CAM.mode = 'walk', HERO.view = 0, stepReal(0.05), stepReal(0.05), 1)"); await ev(SETUP.replace('WHO', repr(who))); extra = os.environ.get('HANDS_JS'); 
        if extra: await ev(open(extra).read())
        rows = []; print(await ev("JSON.stringify(FOLK.kinds.%s.fr.map((r) => r.map((v) => +v.toFixed(2))))" % who))
        for sh, w in zip(L, W):
            n, _, e = sh.partition('='); 
            if e: await ev(f"(HANDS[{n!r}] = (K) => ({e}), delete FOLK.kinds[{who!r}].hs[{n!r}], 1)")
            print(n, await ev(f"(HV.sh = {n!r}, HV.what = {w!r}, updatePeople(1e-6), (() => {{ for (let i = 0; i < 40; i++) {{ FOLK.dt = 0.1; updatePeople(0.1); }} return 1; }})(), JSON.stringify([...handOf(FOLK.kinds[{who!r}], {n!r})].map((v) => +v.toFixed(2))))")); R = []
            for c in ('[-0.35, 0.02, 0.12]', '[0.33, -0.03, 0.12]', '[-0.1, -0.1, 0.36]', '[-0.12, -0.36, 0.06]'):
                await ev(f"(() => {{ const K = FOLK.kinds[{who!r}], J = K.J, u = K.h / 1.75, c = {c}, f = new THREE.Vector3(J[21] - 0.05 * u, J[22] - 0.1 * u, J[23] + 0.03 * u).applyMatrix4(HV.m), e = new THREE.Vector3(J[21] + (c[0] - 0.05) * u, J[22] + (c[1] - 0.1) * u, J[23] + (c[2] + 0.03) * u).applyMatrix4(HV.m); camera.fov = 38; camera.near = 0.03; camera.updateProjectionMatrix(); camera.position.copy(e); camera.lookAt(f); camera.updateMatrixWorld(); renderFrame(1 / 60); return 1; }})()"); R.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
            rows.append((n + '  ' + w, R))
        M = Image.new('RGB', (4 * (size + 2) * (2 if len(rows) > 4 else 1), (size + 16) * ((len(rows) + 1) // 2 if len(rows) > 4 else len(rows)))); d = ImageDraw.Draw(M)
        for i, (n, R) in enumerate(rows):
            x, y = ((i % 2) * 4 * (size + 2), (i // 2) * (size + 16)) if len(rows) > 4 else (0, i * (size + 16)); d.text((x + 4, y + 2), n, fill=(255, 230, 160)); [M.paste(im, (x + k * (size + 2), y + 14)) for k, im in enumerate(R)]
        M.save(out); print(M.size, '\n'.join([l for l in logs if 'error' in l.lower()][:6])); await b.close()
asyncio.run(main())

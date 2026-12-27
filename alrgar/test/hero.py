# hero.py outdir w h preset step... : plays the game with made-up inputs and takes pictures on the way. Steps:
#   at:x,z,yaw[,hour[,rain[,fog]]]   put Wade there, camera behind him, looking along yaw (camera yaw: 0 looks north, 1.57 west)
#   in:x,y,z,yaw[,hour...]           the same with a height (upstairs, a deck, a room)
#   car:x,z,yaw[,hour[,rain[,fog]]]  he sits in the Deacon, which stands there facing yaw (car yaw: 0 looks south, 3.14 north, 1.57 east)
#   hold:KeyW+ShiftLeft   hold:      keys that are down from now on
#   go:1.5                           seconds of play (60 steps a second)
#   turn:0.8,-0.1                    turn the view by this (radians), at once
#   view:0|1|2   aim:1|0   torch:1|0
#   hud:name                         a picture with everything that is written on the screen (ALRGAR_TOUCH=1: as on a phone)
#   raw:name                         a picture of what is there (after a run: that placed the camera and called renderFrame)
#   snap:name                        a picture;  strip:name,n,dt  n pictures dt apart
#   side:name,n,dt,angle,dist[,h[,y[,lens]]]   the same, seen from outside: angle from his front (positive: from his left), distance, height of the camera, height it looks at, lens
#   car0:x,z,yaw[,hour[,rain[,fog]]] the empty Deacon stands there, and Wade beside it on the driver's side (then run:driveEnter())
#   cside:name,n,dt,px,py,pz,ax,ay,az   n pictures dt apart from a point beside the Deacon toward another (its own space: x left, y up, z nose)
#   who:<js>                         from here on side: looks at this one instead of Wade (who:DROWN.list[0]; who: alone is Wade again)
#   run:<js>                         prints the answer
#   mission:P0[,part]                begins a mission (part 0, 1, …) the way a save does
#   film:name,n,dt                   n pictures dt apart of whatever the player sees, bars and subtitles too
import os, sys, asyncio, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
SETUP = '''window.HT = { play(s) { HT.el = (HT.el || 0) + s; const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) step(1 / 60); return 1; },
  put(x, y, z, yaw) { CAM.mode = 'walk'; HERO.view = HT.v ?? 0; CAM.yaw = yaw; CAM.pitch = -0.08; const g = y ?? groundHeight(x, z) ; camera.position.set(x, g + CAM.eye, z); camera.rotation.set(CAM.pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(); FOREST.last.set(1e9, 0, 0); HERO.snap = true; updateUnder?.(true); return 1; },
  car(x, z, yaw) { if (DRIVE.on) driveQuit(); HT.put(x, null, z, yaw + Math.PI); HT.play(0.05); deaconPut(x, z, yaw); DRIVE.moved = true; HERO.view = HT.v ?? 0; driveEnter(true); return 1; },
  draw() { renderFrame(1 / 60); return 1; },
  out(a, d, h, P, y = 0.95, lens = 40) { const lp = flashlight.getWorldPosition(new THREE.Vector3()), lt = flashlight.target.getWorldPosition(new THREE.Vector3()), l0 = flashlight.position.clone(), t0 = flashlight.target.position.clone(), c = camera.position.clone(), q = camera.quaternion.clone(), f = camera.fov, B = HT.who?.() || HERO, bp = B.pos || B.p, w = B.yaw + a; if (P) { carP(P[0], P[1], P[2], camera.position); camera.fov = 40; camera.lookAt(carP(P[3], P[4], P[5], new THREE.Vector3())); } else { camera.position.set(bp.x + Math.sin(w) * d, bp.y + h, bp.z + Math.cos(w) * d); camera.fov = lens; camera.lookAt(bp.x, bp.y + y, bp.z); } camera.updateProjectionMatrix(); camera.updateMatrixWorld(); { const m = camera.matrixWorld.clone().invert(); flashlight.position.copy(lp).applyMatrix4(m); flashlight.target.position.copy(lt).applyMatrix4(m); camera.updateMatrixWorld(true); } renderFrame(1 / 60); flashlight.position.copy(l0); flashlight.target.position.copy(t0); camera.position.copy(c); camera.quaternion.copy(q); camera.fov = f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return 1; } }; 1'''
async def main():
    out, w, h, preset, steps = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5:]; os.makedirs(out, exist_ok=True)
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, w, h); t0 = time.time()
        await page.goto(f'{GAME}?test=1&preset={preset}' + os.environ.get('ALRGAR_Q', '')); await page.wait_for_function('window.__ready === true', timeout=600000); print('ready', round(time.time() - t0, 1), flush=True)
        ev = lambda s: page.evaluate('async (s) => { const r = await window.ALRGAR.ev(s); return typeof r === "string" ? r : JSON.stringify(r) }', s)
        await ev(SETUP); await ev("ALRGAR.set({auto:false}); 1")
        async def shot(name): await page.screenshot(path=f'{out}/{name}.png', timeout=60000)
        for s in steps:
            k, _, v = s.partition(':'); t1 = time.time()
            if k in ('at', 'in'):
                f = [float(q) for q in v.split(',')]; n = 3 if k == 'at' else 4; x, z, yaw = f[0], f[n - 2], f[n - 1]; y = 'undefined' if k == 'at' else f[1]
                st = dict(zip(('hour', 'rain', 'fogExtra'), f[n:])); await page.evaluate(f'window.ALRGAR.set({json.dumps(st)})'); await ev(f'HT.put({x},{y},{z},{yaw})'); await ev('HT.play(0.5)'); await ev('for (let i = 0; i < 10; i++) step(0.5); HT.play(0.1)')
            elif k == 'car':
                f = [float(q) for q in v.split(',')]; await page.evaluate(f'window.ALRGAR.set({json.dumps(dict(zip(("hour", "rain", "fogExtra"), f[3:])))})'); await ev(f'HT.car({f[0]},{f[1]},{f[2]})'); await ev('HT.play(0.3)'); await ev('for (let i = 0; i < 8; i++) step(0.5); HT.play(0.1)')
            elif k == 'car0':
                f = [float(q) for q in v.split(',')]; await page.evaluate(f'window.ALRGAR.set({json.dumps(dict(zip(("hour", "rain", "fogExtra"), f[3:])))})'); await ev(f'(() => {{ if (DRIVE.on || DRIVE.act) driveQuit(); deaconPut({f[0]},{f[1]},{f[2]}); const q = carP(HT.sx ?? 2.4, 0, HT.sz ?? -1.6, new THREE.Vector3()); HT.put(q.x, null, q.z, {f[2]} + (HT.sy ?? 1.2)); return 1; }})()'); await ev('HT.play(0.3)'); await ev('for (let i = 0; i < 8; i++) step(0.5); HT.play(0.1)')
            elif k == 'cside':
                q = v.split(','); n, c, d = q[0], int(q[1]), q[2]
                for i in range(c): await ev(f'HT.out(0,0,0,[{",".join(q[3:9])}])'); await shot(f'{n}{i:02d}'); await ev(f'HT.play({d})')
            elif k == 'hold': await ev('CAM.keys = {}; ' + ''.join(f'CAM.keys.{q} = true; ' for q in v.split('+') if q) + '1')
            elif k == 'go': await ev(f'HT.play({v})')
            elif k == 'turn': a, _, c = v.partition(','); await ev(f'CAM.yaw += {a}; CAM.pitch += {c or 0}; 1')
            elif k == 'view': await ev(f'HT.v = {v}; HERO.view = {v}; HERO.snap = true; 1')
            elif k == 'who': await ev(f'HT.who = () => ({v or 0}); 1')
            elif k == 'aim': await ev(f'HERO.aimOn = !!{v}; 1')
            elif k == 'torch': await ev(f'setFlash(!!{v}); 1')
            elif k == 'snap': await ev('HT.draw()'); await shot(v)
            elif k == 'raw': await shot(v)
            elif k == 'hud': await ev("(document.body.classList.remove('photo'), HT.draw(), updateHUD(0.1), 1)"); await asyncio.sleep(1.2); await shot(v); await ev("document.body.classList.add('photo')")
            elif k == 'strip':
                n, c, d = v.split(','); 
                for i in range(int(c)): await ev('HT.draw()'); await shot(f'{n}{i:02d}'); await ev(f'HT.play({d})')
            elif k == 'side':
                q = v.split(','); n, c, d, a, r = q[0], int(q[1]), q[2], q[3], q[4]; hh = q[5] if len(q) > 5 else '1.1'; yl = ', null, ' + ', '.join(q[6:8]) if len(q) > 6 else ''
                for i in range(c): await ev(f'HT.out({a},{r},{hh}{yl})'); await shot(f'{n}{i:02d}'); await ev(f'HT.play({d})')
            elif k == 'mission': m, _, pt = v.partition(','); await ev(f"(HT.put(-20, null, -250, 0), HT.play(0.1), storyJump(MISSIONS.findIndex((m) => m.id === '{m}')), {pt or 0} && storyGo(STORY.m, {pt or 0}), HT.play(0.05), 1)")
            elif k == 'film':
                n, c, d = v.split(','); await ev("document.body.classList.remove('photo')")
                for i in range(int(c)): await ev('(HT.draw(), updateHUD(Math.max(0.05, HT.el || 0)), HT.el = 0, updateHUD(0.01), 1)'); await asyncio.sleep(0.25); await shot(f'{n}{i:02d}'); await ev(f'HT.play({d})')
                await ev("document.body.classList.add('photo')")
            elif k == 'run': print('run ->', (await ev(v))[:1500], flush=True)
            if time.time() - t1 > 6: print(k, v[:30], round(time.time() - t1, 1), 's', flush=True)
        print('\n'.join([l for l in logs if 'error' in l.lower() or 'warn' in l.lower()][:12])); await b.close()
asyncio.run(main())

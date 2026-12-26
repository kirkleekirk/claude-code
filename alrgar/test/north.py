import asyncio, sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
from PIL import Image, ImageDraw, ImageFont
# usage: north.py name hour rain fog [preset]  -- close-up survey of the north end (diner, highway, bridge, checkpoint, ferry dock)
JS = r"""(() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = (x, z, e = 1.65) => V(x, groundHeight(x, z) + e, z);
  const R = ROADS.find(r => r.spec.id === 'hwyN'), M = ROADS.find(r => r.spec.id === 'hwyMain'), S = ROADS.find(r => r.spec.id === 'hwyS');
  const at = (RR, s, off = 0) => { const q = RR.S[Math.max(0, Math.min(RR.S.length - 1, Math.round(s / 2)))]; return V(q.x - q.tz * off, q.y, q.z + q.tx * off); };
  const F = DINER.F, L = R.len, out = [];
  const add = (lab, a, b) => { const yp = lookAtYP(a, b); out.push([+a.x.toFixed(2), +a.y.toFixed(2), +a.z.toFixed(2), +yp.yaw.toFixed(3), +yp.pitch.toFixed(3), lab]); };
  add('diner from S approach', G(1.5, -285), V(-24, DINER.floorY + 2, -320));
  add('diner from N approach', G(-1.5, -352), V(-24, DINER.floorY + 2, -318));
  add('payphone close', G(-5.2, -301.2), V(-8.2, DINER.phone.y + 1.4, -303.4));
  add('front door close', F.P(-4.05, 1.65, 4.5), F.P(-4.05, 1.3, 0));
  add('diner south side', G(-31, -298), V(-32, DINER.floorY + 1.5, -315));
  add('diner back / dumpster', G(-46, -330), V(-38, DINER.floorY + 1.5, -326));
  add('June stair', G(-24, -339.5), V(-30, DINER.floorY + 2.5, -334));
  add('counter from booth 6', F.P(1.5, 1.25, -1.0), F.P(-8, 1.0, -9));
  add('pole sign', G(-3.5, -318), V(-6, DINER.floorY + 6, -310.6));
  for (const s of [160, 200, 300, 360, 410]) { const a = at(R, s, -1.8), b = at(R, s + 50, -1.8); a.y += 1.6; b.y += 1.8; add('hwyN ' + s, a, b); }
  { const a = at(R, 225, 1.8), b = V(-60, 0, -425); a.y += 1.6; b.y = a.y; add('loop junction', a, b); }
  { const a = at(R, L - 90, -1.8), b = V(150, 0, -445); a.y += 1.6; b.y = a.y - 1; add('front st junction', a, b); }
  { const a = at(R, L - 58, 1.8), b = at(R, L - 36, -9); a.y += 1.6; b.y += 2; add('welcome sign', a, b); }
  add('bridge W portal', V(BRIDGE.a.x - 6, BRIDGE.a.y + 1.6, BRIDGE.zc + 1.8), V(BRIDGE.a.x + 18, BRIDGE.a.y + 14, BRIDGE.zc));
  add('bridge deck middle', V((BRIDGE.a.x + BRIDGE.b.x) / 2, BRIDGE.yAt((BRIDGE.a.x + BRIDGE.b.x) / 2) + 1.65, BRIDGE.zc - 3.4), V(BRIDGE.b.x, BRIDGE.b.y + 2, BRIDGE.zc - 1));
  add('bridge E end', V(BRIDGE.b.x - 14, BRIDGE.yAt(BRIDGE.b.x - 14) + 1.65, BRIDGE.zc + 1.8), V(CHECK.pos.x + 10, CHECK.pos.y + 1.2, CHECK.pos.z));
  add('checkpoint from cruiser', G(CHECK.pos.x + 12, CHECK.pos.z + 3.5), V(CHECK.pos.x - 4, CHECK.pos.y + 1, CHECK.pos.z));
  add('Eli close', G(CHECK.eli.x - 4, CHECK.eli.z - 1.5), V(CHECK.eli.x, CHECK.eli.y + 1.4, CHECK.eli.z));
  { const a = at(M, 120, -1.8), b = at(M, 190, 0); a.y += 1.6; b.y += 1; add('hwyMain toward slide', a, b); }
  { const a = at(M, M.len - 30, -1.5), b = at(M, M.len - 8, 0); a.y += 1.6; b.y += 1; add('slide edge block', a, b); }
  { const a = at(R, L - 52, 5.5), b = V(BRIDGE.a.x + 10, -2, -500); a.y = groundHeight(a.x, a.z) + 1.65; add('ferry path start', a, b); }
  add('ferry path bluff', G(212, -489.5), V(224, -3, -510));
  add('under the span', G(223, -500), V(222, -1, -530));
  add('ticket shed', G(FERRY.pos.x + 1, FERRY.pos.z - 4), V(FERRY.pos.x - 4.5, FERRY.pos.y + 1.2, FERRY.pos.z - 11.5));
  { const a = at(S, S.len - 60, -1.8), b = at(S, S.len - 20, 0); a.y += 1.6; b.y += 1; add('hwyS edge block', a, b); }
  add('aerial diner', V(25, 95, -262), V(-24, 0, -322));
  add('aerial bridge W', V(140, 110, -600), V(250, 0, -505));
  add('aerial checkpoint', V(640, 100, -440), V(560, 0, -503));
  return out;
})()"""
async def main():
    name, hour, rain, fog = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
    preset = sys.argv[5] if len(sys.argv) > 5 else 'medium'
    W, H = 480, 270
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, W, H)
        await page.goto(f'{GAME}?test=1&preset={preset}')
        await page.wait_for_function('window.__ready === true', timeout=600000)
        views = await page.evaluate('(s) => window.ALRGAR.ev(s)', JS)
        thumbs = []
        for v in views:
            await page.evaluate(f'window.ALRGAR.set({{hour:{hour}, rain:{rain}, fogExtra:{fog}, fogScale:1}})')
            await page.evaluate(f'window.ALRGAR.pose({v[0]},{v[1]},{v[2]},{v[3]},{v[4]})')
            await page.evaluate('window.ALRGAR.frame(0.5, 2)')
            buf = await page.screenshot()
            p = f'{ROOT}/survey/{name}_{len(thumbs):03d}.png'; open(p, 'wb').write(buf); thumbs.append((p, v[5]))
        font = ImageFont.load_default(); per = 12
        for si in range(0, len(thumbs), per):
            sheet = Image.new('RGB', (W * 3, H * 4), (0, 0, 0)); d = ImageDraw.Draw(sheet)
            for k, (p, lab) in enumerate(thumbs[si:si + per]):
                im = Image.open(p).convert('RGB'); x, y = (k % 3) * W, (k // 3) * H; sheet.paste(im, (x, y))
                d.rectangle([x, y, x + 170, y + 14], fill=(0, 0, 0)); d.text((x + 3, y + 1), f'{si + k}: {lab}', fill=(255, 255, 0), font=font)
            sheet.save(f'{ROOT}/survey/{name}_sheet{si // per}.jpg', quality=84)
        print(len(thumbs), 'views;', [l for l in logs if 'error' in l.lower()][:5])
        await b.close()
asyncio.run(main())

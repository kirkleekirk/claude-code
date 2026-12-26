# parts_export.py out.bin [preset] : writes every solid triangle of the town (world space) for test/parts.cpp
import os, sys, asyncio, base64, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
JS = r'''(() => {
  const HF = (a, k, j) => { const v = a['get' + k](j); return a.data && a.data.isFloat16BufferAttribute ? THREE.DataUtils.fromHalfFloat(v) : v; };   // colours are packed as half floats (packStatic)
  const skip = new Set(), add = (m) => m && m.traverse?.((o) => skip.add(o)); for (const h of FOREST.hi) add(h.isObject3D ? h : h.mesh); add(FOREST.imp); for (const k of UNDER.kinds) for (const v of Object.values(k)) if (v?.isObject3D) add(v); else if (Array.isArray(v)) v.forEach((q) => q?.isObject3D && add(q)); for (const c of CHUNKS) if (c.m2) skip.add(c.m2);
  const chunk = new Set(CHUNKS.map((c) => c.m)), M = [], out = []; const v = new THREE.Vector3(), im = new THREE.Matrix4(), mw = new THREE.Matrix4(); window.__parts = out;
  scene.updateMatrixWorld(true); const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  scene.traverse((o) => { if (!o.isMesh || skip.has(o)) return; if (!chunk.has(o) && !vis(o)) return; const g = o.geometry, p = g.attributes.position; if (!p) return; const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (mat.blending === THREE.AdditiveBlending || mat.isSpriteMaterial || (mat.isShaderMaterial && !mat.depthWrite)) return;
    if (o.isInstancedMesh && (mat.alphaTest > 0 || !o.count)) return; if (o.isSkinnedMesh) return;
    const ix = g.index, n0 = ix ? ix.count : p.count, all = !!o.userData.pack, a0 = all ? 0 : g.drawRange.start, a1 = all ? n0 : Math.min(n0, a0 + g.drawRange.count), N = a1 - a0, C = o.isInstancedMesh ? o.count : 1; if (N < 3 || N * C / 3 > 2e6) return; const col = g.attributes.color; const f = new Float32Array(N * C * 3), k3 = new Uint8Array(N / 3 * C * 3); let w = 0, q = 0; const kx = mat.color || { r: 1, g: 1, b: 1 };
    for (let c = 0; c < C; c++) { if (o.isInstancedMesh) { o.getMatrixAt(c, im); mw.multiplyMatrices(o.matrixWorld, im); } else mw.copy(o.matrixWorld); let ir = 1, ig = 1, ib = 1; if (o.isInstancedMesh && o.instanceColor) { ir = o.instanceColor.getX(c); ig = o.instanceColor.getY(c); ib = o.instanceColor.getZ(c); }
      for (let i = a0; i < a1; i++) { const j = ix ? ix.getX(i) : i; v.fromBufferAttribute(p, j).applyMatrix4(mw); f[w++] = v.x; f[w++] = v.y; f[w++] = v.z; if ((i - a0) % 3 === 0) { k3[q++] = clamp((col ? HF(col, 'X', j) : 1) * kx.r * ir, 0, 1) * 255; k3[q++] = clamp((col ? HF(col, 'Y', j) : 1) * kx.g * ig, 0, 1) * 255; k3[q++] = clamp((col ? HF(col, 'Z', j) : 1) * kx.b * ib, 0, 1) * 255; } } }
    M.push({ name: (o.name || (o.parent && o.parent.name) || '-') + '/' + (mat.name || '-') + (o.isInstancedMesh ? '#' + C : ''), n: N / 3 * C, per: o.isInstancedMesh ? N / 3 : 0, T: mat.transparent ? 1 : 0, PO: mat.polygonOffset ? mat.polygonOffsetFactor : 0, side: mat.side, ground: o.layers.mask === 4 || /terrain|water/.test(o.name) ? 1 : 0, at: out.reduce((s, x) => s + x.byteLength, 0) }); out.push(f, k3); });
  // the ground itself, as heights: used to tell what stands on it
  return JSON.stringify(M); })()'''
async def main():
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 320, 180)
        await page.goto(f'{GAME}?test=1&preset={sys.argv[2] if len(sys.argv) > 2 else "high"}'); await page.wait_for_function('window.__ready === true', timeout=600000)
        M = json.loads(await page.evaluate('(s) => window.ALRGAR.ev(s)', JS)); n = await page.evaluate('window.__parts.length')
        with open(sys.argv[1], 'wb') as f:
            head = '\n'.join(f"{m['n']} {m['per']} {m['T']} {m['PO']} {m['side']} {m['ground']} {m['name'].replace(' ', '_')}" for m in M).encode(); f.write(f'{len(M)} {len(head)}\n'.encode()); f.write(head)
            for i in range(0, n, 40):
                s = await page.evaluate('''async (i) => { const L = window.__parts.slice(i, i + 40), b = new Blob(L); const r = new FileReader(); return await new Promise((ok) => { r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.readAsDataURL(b); }); }''', i); f.write(base64.b64decode(s))
        print(len(M), 'meshes', sum(m['n'] for m in M), 'triangles', os.path.getsize(sys.argv[1]) // 1048576, 'MB'); print('\n'.join([l for l in logs if 'error' in l.lower()][:5])); await b.close()
asyncio.run(main())

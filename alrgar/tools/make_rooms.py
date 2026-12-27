"""Path-traces every shop and house interior of Alrgar (Blender's Cycles through the `bpy` wheel) and packs them for the windows.

  python make_rooms.py render OUT TEXTURES FONTS MODELS [name...]      one PNG pair per room: <name>.png (light, coded x/(1+x)) and <name>_q.png (nearness C/(C+z), 1 at the glass, 0 at the back wall)
  DEPTH=1 python make_rooms.py render ...                              only the nearness pictures (quick)
  python make_rooms.py sheet  OUT FILE [name...]                       contact sheet
  python make_rooms.py pack   OUT PROJECT                              PROJECT/assets/rooms/pic.webp and z.webp, PROJECT/src/05a_room_table.js

TEXTURES: the CC0 texture folder (Poly Haven, ambientCG), FONTS: the game's fonts as .ttf, MODELS: CC0 Poly Haven furniture as plain .glb.
The camera stands C metres in front of the glass and the glass fills the picture, so the game can look into the room from any side
(it marches its view ray through the depth picture)."""
import sys, os, json, math, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rooms'))
CELL = dict(shop=(1020, 310), home=(510, 310)); COLS = 4; SPP = int(os.environ.get('SPP', 96)); DEPTH = os.environ.get('DEPTH') == '1'

def spec(name):
    import rooms
    if name in rooms.SHOPS: f, w, D, door, front = rooms.SHOPS[name]; W = w - 0.7; H = 3.2 if front == 'none' else 3.6; return dict(fn=f, W=W, H=H, D=D, C=D * 1.25, door=door, front=front, px=CELL['shop'])
    f, W, D = rooms.HOMES[name]; return dict(fn=f, W=W, H=2.5, D=D, C=5.0, door=0, front='none', px=CELL['home'])

def render(out, tex, fonts, models, names):
    import bpy, numpy as np, OpenEXR
    from kit import Kit
    import rooms
    from PIL import Image
    os.makedirs(out + '/work', exist_ok=True)
    for i, name in enumerate(names or list(rooms.SHOPS) + list(rooms.HOMES)):
        t = time.time(); s = spec(name); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; k = Kit(tex, fonts, models, out + '/work', seed=sum(map(ord, name)) * 31 + 7); k.new_prints(name); k.W, k.H, k.D, k.dx = s['W'], s['H'], s['D'], s['W'] / 2 + s['door']
        s['fn'](k); k.build(day=1.0 if s['H'] > 3 else 0.7); W, H, C, (w, h) = s['W'], s['H'], s['C'], s['px']
        cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = (W / 2, -C, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); cam.sensor_fit = 'HORIZONTAL'; cam.angle = 2 * math.atan(W / 2 / C); cam.clip_start = C * 0.98; cam.clip_end = 60; sc.camera = co
        r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = w, h; r.resolution_percentage = 100; asp = (H / W) * (w / h); r.pixel_aspect_x, r.pixel_aspect_y = (1, asp) if asp >= 1 else (1 / asp, 1)
        cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 5; cy.diffuse_bounces = 4; cy.glossy_bounces = 2; cy.transparent_max_bounces = 6; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('THREADS', 4)); r.use_persistent_data = False
        if DEPTH: cy.samples = 1; cy.use_denoising = cy.use_adaptive_sampling = False; cy.max_bounces = 0; cy.pixel_filter_type = 'BOX'; r.filter_size = 0.01
        wd = bpy.data.worlds.new('w'); sc.world = wd; wd.color = (0, 0, 0); vl = sc.view_layers[0]; vl.use_pass_z = True; im = r.image_settings
        try: im.media_type = 'MULTI_LAYER_IMAGE'
        except Exception: pass
        im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '32'; r.filepath = f'{out}/work/{name}.exr'; bpy.ops.render.render(write_still=True)
        fx = OpenEXR.File(r.filepath, separate_channels=True); ch = {n: v for p in fx.parts for n, v in p.channels.items()}; g = lambda e: next(np.array(v.pixels) for n, v in ch.items() if n.endswith(e)); rgb = np.stack([g('Combined.' + c) for c in 'RGB'], -1); z = g('Depth.Z'); os.remove(r.filepath); q1 = C / (C + s['D']); q = np.clip((C / np.maximum(z, C) - q1) / (1 - q1), 0, 1); Image.fromarray((q * 255 + 0.5).astype(np.uint8)).save(f'{out}/{name}_q.png')
        if DEPTH: print(f'{name}: depth {time.time() - t:.1f}s', flush=True); continue
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722]); ke = 0.2 / max(1e-4, float(np.exp(np.mean(np.log(np.clip(lum, 1e-3, 4)))))); ke = min(ke, 40); x = np.clip(rgb * ke, 0, 40); x = x / (1 + x); srgb = np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 1e-6, 1), 1 / 2.4) - 0.055)
        Image.fromarray((np.clip(srgb, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{name}.png'); print(f'{name}: {time.time() - t:.1f}s exposure {ke:.2f} mean {float(srgb.mean()):.2f}', flush=True)

def sheet(out, file, names):
    import rooms
    from PIL import Image, ImageDraw
    names = names or [n for n in list(rooms.SHOPS) + list(rooms.HOMES) if os.path.exists(f'{out}/{n}.png')]; cols = 2 if len(names) < 14 else 3; W = 660; hs = [int(W * spec(n)['H'] / spec(n)['W']) for n in names]; ims = [Image.open(f'{out}/{n}.png').resize((W, h), Image.LANCZOS) for n, h in zip(names, hs)]; rows = [names[i:i + cols] for i in range(0, len(names), cols)]; H = sum(max(hs[i:i + cols]) + 4 for i in range(0, len(names), cols)); s = Image.new('RGB', (cols * (W + 4), H)); y = 0
    for i in range(0, len(names), cols):
        for j in range(i, min(len(names), i + cols)): s.paste(ims[j], ((j - i) * (W + 4), y)); ImageDraw.Draw(s).text(((j - i) * (W + 4) + 6, y + 4), names[j], fill=(255, 255, 0))
        y += max(hs[i:i + cols]) + 4
    s.save(file, quality=88)

def pack(out, root):
    import rooms, numpy as np
    from PIL import Image
    shops, homes = list(rooms.SHOPS), list(rooms.HOMES); sw, sh = CELL['shop']; hw, hh = CELL['home']; n1 = len(shops) // COLS; late = shops[n1 * COLS:]; assert len(homes) + 2 * len(late) <= math.ceil(len(homes) / (COLS * 2)) * COLS * 2; n2 = math.ceil(len(homes) / (COLS * 2)); W, H = COLS * sw, (n1 + n2) * sh; A, Z, J = Image.new('RGB', (W, H)), Image.new('L', (W, H), 0), []
    for i, n in enumerate(shops + homes):
        s = spec(n); w, h = s['px']; q = i if n in rooms.SHOPS else i - len(shops); x, y = (q % COLS * sw, q // COLS * sh) if n in rooms.SHOPS else (q % (COLS * 2) * hw, n1 * sh + q // (COLS * 2) * hh); x, y = (W - sw * (len(late) - late.index(n)), H - sh) if n in late else (x, y); im = Image.open(f'{out}/{n}.png').resize((w, h), Image.LANCZOS); A.paste(im, (x, y)); Z.paste(Image.open(f'{out}/{n}_q.png'), (x, y))
        a = np.asarray(im, np.float32) / 255; l = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4); avg = np.minimum(l / (1 - 0.98 * l), 3).mean((0, 1))
        J.append(f"  {n}: [" + ', '.join(f'{v:.5f}'.rstrip('0').rstrip('.') for v in ((x + 1.5) / W, 1 - (y + h - 1.5) / H, (w - 3) / W, (h - 3) / H)) + f", {s['W']:.2f}, {s['H']}, {s['D']}, {s['C']:.2f}, {s['door']}, '{s['front']}', " + ', '.join(f'{v:.3f}' for v in avg) + '],')
    d = root + '/assets/rooms'; os.makedirs(d, exist_ok=True); A.save(d + '/pic.webp', quality=int(os.environ.get('Q', 62)), method=6); Z.save(d + '/z.webp', lossless=True, quality=100, method=6)
    open(root + '/src/05a_room_table.js', 'w').write('// generated by tools/make_rooms.py pack: [u, v, du, dv in the atlas, width, height, depth, camera distance, door x, front style, average light r, g, b]\nconst ROOMS = {\n' + '\n'.join(J) + '\n};\n'); print(W, H, os.path.getsize(d + '/pic.webp') // 1024, 'KB', os.path.getsize(d + '/z.webp') // 1024, 'KB')

if __name__ == '__main__':
    c, a = sys.argv[1], sys.argv[2:]
    if c == 'render': render(a[0], a[1], a[2], a[3], a[4:])
    elif c == 'sheet': sheet(a[0], a[1], a[2:])
    else: pack(a[0], a[1])

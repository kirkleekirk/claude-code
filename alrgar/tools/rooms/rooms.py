"""What stands in every shop and house of Alrgar, October 1996. Each function furnishes one Kit room.
SHOPS: key -> (function, width of the shop front in the game, depth, door position, front style)"""
import math

def _walls(k, L, **a): return k.shelf(L, **a)

# ---------------------------------------------------------------- shops
def mercantile(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#b89068'), ('plaster', '#d8c8a0'), ('plaster', '#efe8d8'), (1.0, '#6a4a30'), crown='#6a4a30', tin=True)
    for f in ('left', 'right'):
        with k.wall(f) as L: k.shelf(L - 0.6, 2.7, 0.4, 7, ['parcel', 'box', 'can', 'jar', 'box', 'can', 'cloth'], '#6a4426')
    with k.at(W * 0.3, D): k.shelf(4.4, 2.7, 0.4, 7, ['parcel', 'box', 'can', 'bottle', 'jar', 'box', 'can'], '#6a4426')
    with k.at(W * 0.75, D): k.door(0, '#5a3a22'); k.clock(0, 2.75, 0.2)
    with k.at(W * 0.75, D - 1.3): k.counter(4.4, 0.98, 0.7, '#7a4e2c', '#3a2414'); k.register(-1.2, 0.98, 0.35, '#8a6a30'); k.goods(0, 1.9, 0.98, 0.5, 0.3, 'jar', 0.4)
    for x in (W * 0.2, W * 0.42):
        with k.at(x, 3.9, 90): k.gondola(2.6, 1.4, 0.4, 4, ['box', 'can', 'can', 'box'], '#7a5230', 'wood')
    with k.at(W * 0.62, 3.0): [k.cyl('wood', -0.9 + i * 0.62, 0, 0.78, 0.1, 0.24, 0.24, '#8a6034', n=18) for i in range(3)]; [k.ball('gloss2', -0.9 + (i // 14) * 0.62 + k.r.uniform(-0.15, 0.15), 0.8 + k.r.random() * 0.06, 0.1 + k.r.uniform(-0.15, 0.15), 0.045, ['#a8281e', '#6a8a2a', '#c08a30'][i // 14], n=8) for i in range(42)]
    def ex(i, a, b, y, d):
        if i: [k.pumpkin(a + 0.5 + q * 0.42, y, 0.4 - q % 2 * 0.16, 0.13 + 0.03 * (q % 3), face=q == 1) for q in range(4)]; k.crate(b - 0.8, 0.32, y); [k.ball('gloss', b - 1.0 + q % 5 * 0.1, y + 0.32, 0.24 + q // 5 * 0.09, 0.05, '#a8241c', n=8) for q in range(10)]; k.lamp(b - 0.3, y, 0.35, 0.4, '#e8c890', 6, '#8a3020')
        else: k.goods(a + 0.1, a + 1.8, y, 0.45, 0.4, 'boot', 0.5); k.goods(a + 1.9, b - 0.1, y, 0.5, 0.4, 'can', 0.5); k.goods(a + 1.9, b - 0.3, y + 0.13, 0.4, 0.4, 'can', 0.5)
    k.display(k.dx, None, extra=ex); k.globes(3, 2)

def radio(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', '#7a4a2a'), ('wood', '#a87848'), ('ceil', '#ffffff'), base='#2a1c12'); mid = 3.4
    with k.at(W / 2, mid + 0.1):   # control room window
        k.box('wood', -W / 2, W / 2, 0, 0.9, 0, 0.1, '#8a5c34'); k.box('wood', -W / 2, W / 2, 2.35, 3.6, 0, 0.1, '#8a5c34'); [k.box('wood', a - 0.12, a + 0.12, 0.9, 2.35, 0, 0.1, '#8a5c34') for a in (-W / 2, -W * 0.12, W * 0.32, W / 2)]; k.box('glass', -W / 2, W / 2, 0.9, 2.35, 0.04, 0.05, '#cfe0dc')
        k.poster(W * 0.1, 2.7, 0.95, 0.32, k.text([('ON AIR', 1)], (180, 16, 12), (255, 230, 210)), 0.16, glow=7); k.poster(-W * 0.3, 2.95, 2.2, 0.6, k.text([('KHLW 88.1 FM', 2), ('THE HOLLOW', 1.1)], (24, 34, 46), (236, 222, 180)), 0.14, frame='#2a1c12')
    with k.at(W * 0.6, mid + 2.0, 180): k.box('gloss2', -1.5, 1.5, 0.72, 0.78, -0.5, 0.4, '#3a2c20'); k.box('gloss2', -1.1, 0.5, 0.78, 0.95, -0.4, 0.2, '#24262a'); [k.box('emit3', -1.05 + i * 0.075, -1.03 + i * 0.075, 0.955, 0.965, -0.3 + j * 0.12, -0.28 + j * 0.12, k.r.choice(['#e03020', '#30d040', '#e0b020'])) for i in range(20) for j in range(4)]; [k.cyl('gloss', a, 0.78, 0.86, 0.1, 0.16, None, '#1a1a1c', n=20) for a in (0.75, 1.2)]
    with k.at(W * 0.6, mid + 1.2, 180): k.rod('metal', (0, 0.8, 0), (0.1, 1.35, 0.2), 0.012, '#9a9a9a'); k.rod('metal', (0.1, 1.35, 0.2), (-0.1, 1.2, 0.45), 0.012, '#9a9a9a'); k.cyl('gloss', -0.12, 1.08, 1.24, 0.47, 0.035, None, '#1a1a1a')
    k_ = k.at(W * 0.6, mid + 2.7, 0); k_.__enter__(); k.swivel(0, 0, 180, '#3a1a1a'); k_.__exit__()
    with k.at(W / 2, D): k.shelf(W - 0.4, 2.6, 0.36, 7, 'record', '#5a3a22')
    with k.wall('left') as L: [k.poster(-L / 2 + 1.0 + i * 0.95, 1.75, 0.7, 1.0, k.movie(), frame='#1a1a1a') for i in range(2)]
    with k.at(1.3, 2.2, 90): k.model('sofa.two-seat')
    with k.at(2.7, 2.3, 90): k.model('table.coffee-rect'); k.goods(-0.3, 0.3, 0.4, 0.1, 0.2, 'mag', 0.05)
    k.model('plant.floor-tall', 0.7, -3.0) if False else None
    with k.at(W - 0.8, 2.8): k.model('plant.floor-tall')
    k.display(k.dx, None, 0.42, extra=lambda i, a, b, y, d: (k.poster((a + b) / 2, y + 0.55, min(1.6, b - a - 0.4), 0.8, k.text([('KHLW', 2.2), ('MARLA AFTER MIDNIGHT', 1), ('12 - 5 AM', 0.8)], (150, 40, 30), (245, 230, 200), 'west'), 0.05), k.goods(a + 0.1, b - 0.1, y, 0.55, 0.3, 'record', 0.4, 0.8)))
    k.tubes(2, 2, e=5, col='#ffe6c0'); k.cone(W * 0.6, mid + 1.7, 2.4, col='#1a1a1a', e=30)

def sheriff(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('lino', '#b8b4a0'), ('plaster', '#cfc8ae'), ('ceil', '#ffffff'), (1.1, '#5a4430'))
    with k.at(W / 2, 3.0): k.counter(W - 4.4, 1.08, 0.55, '#6a4a30', '#2a1c12'); k.clutter(-W * 0.3, W * 0.3, 1.08, 0.1, 0.45, 9)
    for x, z in ((2.4, 5.2), (5.6, 5.6), (8.6, 5.1), (12.2, 5.5)):
        with k.at(x, z): k.desk(1.5, 0.75, '#6a5a44', 'pc' if x > 8 else 'type')
    with k.at(W * 0.2, D): k.cabinet(-1.9, 0, 6, col='#5a6058')
    with k.at(W * 0.55, D):
        def m(g, im, w, h): g.rectangle((0, 0, w, h), fill=(150, 186, 196)); g.polygon([(w * .2, h * .1), (w * .62, h * .06), (w * .72, h * .4), (w * .6, h * .92), (w * .25, h * .86), (w * .12, h * .5)], fill=(196, 200, 150)); [g.line([(w * a, h * .1), (w * b, h * .9)], fill=(180, 60, 40), width=3) for a, b in ((.4, .42), (.55, .3))]; [g.ellipse((w * a, h * b, w * a + 9, h * b + 9), fill=(200, 20, 20)) for a, b in ((.3, .3), (.5, .5), (.44, .74), (.6, .2))]
        k.poster(0, 1.9, 2.3, 1.3, m, frame='#4a3420'); k.poster(2.6, 1.85, 1.3, 1.0, k.text([('MISSING', 2, 'block', (190, 20, 16)), ('MOLLY ASHGROVE', 1), ('LAST SEEN OCT 5', 0.8), ('CALL THE SHERIFF', 0.8)], (240, 234, 214), (30, 28, 26)), frame='#4a3420'); k.clock(-1.6, 2.6)
    with k.at(W * 0.9, D): k.door(0, '#4a3a2a', sign='EXIT')
    with k.wall('right') as L:   # gun rack
        k.box('wood', -1.0, 0.7, 1.0, 2.3, 0, 0.12, '#5a3a22'); [k.rod('gloss2', (-0.85 + i * 0.27, 1.1, 0.15), (-0.8 + i * 0.27, 2.2, 0.15), 0.022, '#1c1a18' if i % 2 else '#4a2c18') for i in range(6)]
    with k.wall('left') as L: [k.poster(-L / 2 + 1.2 + i * 0.75, 1.9, 0.5, 0.68, k.text([('WANTED', 1.4), ('', 2.2), ('$5,000', 1)], (226, 214, 184), (40, 30, 24), 'west')) for i in range(5)]
    for x in (1.2, W - 1.2):
        with k.at(x, 0.9, 90 if x < 3 else -90): k.box('wood', -0.9, 0.9, 0.42, 0.47, -0.05, 0.42, '#7a5230'); k.box('wood', -0.9, 0.9, 0.55, 0.95, -0.08, -0.04, '#7a5230'); [k.box('wood', a, a + 0.07, 0, 0.42, 0, 0.36, '#6a4628') for a in (-0.85, 0.78)]
    with k.at(W - 2.3, 2.6): k.rod('metal', (0, 0, 0), (0, 2.5, 0), 0.02, '#b89a40'); [k.box('matte', 0.02 + i * 0.05, 0.07 + i * 0.05, 1.3 + abs(i - 5) * 0.01, 2.35, -0.02 + 0.03 * (i % 2), 0.01 + 0.03 * (i % 2), '#a82a24' if i % 2 else '#e8e4d8') for i in range(10)]; k.box('matte', 0.02, 0.26, 1.95, 2.35, 0.045, 0.05, '#26325a')
    k.tubes(4, 3, e=8, col='#f2f4ea')

def library(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#a87c50'), ('plaster', '#cfc3a0'), ('plaster', '#efe8d6'), (1.0, '#5a3c24'), crown='#5a3c24')
    with k.wall('back') as L: k.shelf(L - 0.4, 2.9, 0.32, 8, 'book', '#4e321c', lip='#4e321c')
    for f in ('left', 'right'):
        with k.wall(f) as L: k.shelf(L - 1.4, 2.6, 0.32, 7, 'book', '#4e321c')
    for i, x in enumerate((2.6, 4.7, W - 4.7, W - 2.6)):
        with k.at(x, 5.0, 90): k.gondola(3.4, 2.1, 0.28, 6, 'book', '#5a3a20', 'wood')
    with k.at(W / 2, 4.6): k.counter(4.4, 1.05, 0.8, '#6a4426', '#3a2414'); k.lamp(-1.7, 1.05, 0.4, 0.45, '#3a8a4a', 6, '#a8862e'); k.lamp(1.7, 1.05, 0.4, 0.45, '#3a8a4a', 6, '#a8862e'); [k.box('labels', -0.9 + i * 0.07, -0.84 + i * 0.07, 1.05, 1.3, 0.2, 0.4, uv=k.label_cell('spine')) for i in range(9)]; k.clutter(0.1, 1.2, 1.05, 0.15, 0.6, 5)
    with k.at(W / 2 - 3.4, 2.5): k.box('wood', -0.7, 0.7, 0, 1.25, 0, 0.45, '#7a5230'); [(k.box('wood', -0.66 + i * 0.225, -0.46 + i * 0.225, 0.3 + j * 0.15, 0.43 + j * 0.15, 0.45, 0.465, '#8a6038'), k.ball('metal', -0.56 + i * 0.225, 0.36 + j * 0.15, 0.475, 0.012, '#c8a040', n=6)) for i in range(6) for j in range(6)]
    with k.at(W / 2 + 3.2, 2.3): k.cyl('gloss2', 0, 0, 0.7, 0, 0.05, 0.04, '#5a3a20'); k.ball('gloss2', 0, 1.0, 0, 0.27, '#6a8a90', n=18); k.box('wood', -0.3, 0.3, 0.98, 1.0, -0.3, 0.3, '#5a3a20', faces='fblr')
    for x in (3.0, W - 3.0):
        with k.at(x, 1.7): k.table(1.8, 0.9, 0.75, '#6a4426'); k.lamp(0, 0.75, 0, 0.42, '#3a8a4a', 6, '#a8862e'); k.clutter(-0.7, 0.7, 0.75, -0.3, 0.3, 5); k.model('chair.dining', -0.5, -0.65, 180); k.model('chair.dining', 0.5, -0.7, 170); k.model('chair.dining', 0.45, 0.7, 5)
    k.display(k.dx, None, 0.6, extra=lambda i, a, b, y, d: (k.goods(a + 0.2, b - 0.2, y, 0.5, 0.3, 'mag', 0.4, 0.8), k.poster((a + b) / 2, y + 0.75, 2.0, 0.42, k.text([(['HALLOWEEN READING', 'LOCAL HISTORY'][i], 1)], (60, 34, 20), (240, 214, 150), 'serif'), 0.05))); k.globes(4, 2, y=2.85, r=0.17, e=11, col='#ffe2b4')

def video(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', '#2a4a8a'), ('plaster', '#b8bcc8'), ('ceil', '#ffffff'), base='#1a1c22')
    for f in ('left', 'right', 'back'):
        with k.wall(f) as L: k.shelf(L - (0.4 if f != 'back' else 3.2), 2.15, 0.24, 8, 'vhs', '#23252c', 'gloss2'); k.poster(0, 2.55, min(3.6, L * 0.5), 0.5, k.text([({'left': 'HORROR', 'right': 'ACTION', 'back': 'NEW RELEASES'}[f], 1)], (20, 26, 60), (255, 214, 60)), 0.1, glow=2); [k.poster(q * (min(3.6, L * 0.5) / 2 + 0.75), 2.72, 0.62, 0.92, k.movie(), frame='#d8b040') for q in (-1, 1)]
    for x in (W * 0.27, W * 0.5, W * 0.73):
        with k.at(x, 4.6, 90): k.gondola(3.0, 1.35, 0.24, 5, 'vhs', '#2a2c34')
    with k.at(W * 0.8, 1.9, -20): k.counter(2.2, 1.0, 0.6, '#c02a3a', '#1c1c20', 'gloss2', 'plain'); k.register(-0.6, 1.0, 0.3); k.goods(0.0, 1.0, 1.0, 0.5, 0.2, 'box', 0.3)
    with k.at(W * 0.5, D): k.tv(0, 2.35, 0.3, 0.6, 'news')
    with k.at(W * 0.1, 0.55): k.box('labels', -0.32, 0.32, 0.1, 1.9, 0, 0.02, uv=k.label_cell('vhs', 5))
    def ex(i, a, b, y, d): [k.poster(a + 0.55 + q * 0.85, y + 0.72, 0.66, 1.0, k.movie(), 0.05, frame='#20222a') for q in range(int((b - a) / 0.85))]; k.goods(a + 0.1, b - 0.1, y, 0.55, 0.2, 'vhs', 0.4, 0.85); k.pumpkin(b - 0.3 if i else a + 0.3, y, 0.36, 0.12, face=True)
    k.display(k.dx, None, 0.4, cloth='#2a2c34', extra=ex); k.tubes(3, 3, e=9)

def barber(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('whitetile', '#d8d8d0'), ('plaster', '#d4e0d8'), ('plaster', '#f0ece0'), (1.2, '#e8e4d8'), base='#8a2420', tin=True)
    with k.wall('left') as L:
        k.box('gloss2', -L / 2 + 0.8, L / 2 - 0.5, 0.78, 0.86, 0, 0.42, '#e8e2d2'); k.box('gloss2', -L / 2 + 0.8, L / 2 - 0.5, 0.3, 0.78, 0, 0.36, '#b8b0a0')
        for i in range(3):
            a = -L / 2 + 1.7 + i * 1.75; k.box('gloss', a - 0.62, a + 0.62, 1.1, 2.3, 0, 0.03, '#5a3a22'); k.box('mirror', a - 0.55, a + 0.55, 1.17, 2.23, 0.03, 0.035, '#e8f0f0'); k.goods(a - 0.55, a + 0.55, 0.86, 0.3, 0.2, ['bottle', 'jar', 'jug'], 0.22); k.box('emit9', a - 0.45, a + 0.45, 2.36, 2.42, 0.05, 0.1, '#fff0d0')
    for i in range(3):
        with k.at(2.0, 1.95 + i * 1.75, 60):
            k.cyl('metal', 0, 0, 0.06, 0, 0.32, 0.28, '#c8c8c8', n=20); k.cyl('metal', 0, 0.06, 0.45, 0, 0.09, None, '#c8c8c8'); k.box('gloss2', -0.27, 0.27, 0.45, 0.6, -0.25, 0.3, '#8a1e1a'); k.box('gloss2', -0.25, 0.25, 0.62, 1.12, -0.3, -0.2, '#8a1e1a'); k.box('gloss2', -0.13, 0.13, 1.16, 1.34, -0.3, -0.22, '#8a1e1a')
            for q in (-1, 1): k.box('gloss2', q * 0.31 - 0.04, q * 0.31 + 0.04, 0.72, 0.78, -0.22, 0.24, '#e8e4d8'); k.box('metal', q * 0.31 - 0.02, q * 0.31 + 0.02, 0.5, 0.72, -0.1, 0.0, '#c8c8c8')
            k.box('metal', -0.18, 0.18, 0.16, 0.19, 0.42, 0.6, '#c8c8c8'); k.box('metal', -0.02, 0.02, 0.16, 0.5, 0.28, 0.46, '#c8c8c8')
    with k.wall('right') as L: [k.poster(-L / 2 + 1.0 + i * 1.2, 1.9, 0.75, 0.95, k.art('port'), frame='#2a2a28') for i in range(4)]
    for i in range(4):
        with k.at(W - 0.5, 1.6 + i * 0.75, -90): k.model('chair.shell-stacking')
    with k.at(W * 0.72, D): k.door(0, '#8a2a24', trim='#e8e4d8'); k.clock(-1.3, 2.4)
    k.display(k.dx, None, 0.4, extra=lambda i, a, b, y, d: (k.cyl('gloss', a + 0.4, y, y + 0.1, 0.3, 0.13, None, '#c8c8c8'), [k.cyl('gloss', a + 0.4, y + 0.1 + q * 0.09, y + 0.19 + q * 0.09, 0.3, 0.1, None, ['#c8241c', '#eeeae0', '#2a4a9a'][q % 3], n=16, caps=False) for q in range(9)], k.model('plant.table', b - 0.4, 0.3, 0, y, 1.6), k.goods(a + 0.8, b - 0.7, y, 0.45, 0.2, ['bottle', 'jug', 'jar'], 0.35)) if b - a > 1.4 else None)
    k.globes(2, 3, y=2.8, r=0.16, e=10, col='#fff0d8')

def herald(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#8a6a48'), ('plaster', '#c8c0a4'), ('plaster', '#e0dac8'), (1.0, '#4a3626'))
    with k.at(W * 0.62, 2.6): k.counter(W * 0.55, 1.05, 0.55, '#5a4028', '#241a12'); k.clutter(-W * 0.22, W * 0.22, 1.05, 0.1, 0.45, 8); [k.box('matte', -1.6 + q * 0.32, -1.32 + q * 0.32, 1.05, 1.05 + 0.02 * (3 + q % 4), 0.05, 0.45, '#dcd6c4') for q in range(4)]
    for x, z in ((1.9, 3.4), (4.4, 4.8), (7.4, 5.0), (1.9, 5.8)):
        with k.at(x, z, 0 if x > 3 else 0): k.desk(1.5, 0.75, '#5a442c', 'type' if x < 5 else 'pc')
    with k.at(W * 0.78, D - 0.5):   # the old press
        k.box('gloss2', -1.4, 1.4, 0, 0.9, -0.5, 0.5, '#23282a'); [k.cyl('metal', 1.0 + q * 0.2, -1.2, 1.2, (q % 2) * 0.3 - 0.15, 0.16, None, '#8a8c8e', n=20, axis='u') for q in range(4)]; [k.cyl('gloss2', a, -0.42, 0.62, 0.9, 0.42, None, '#1a1c1e', n=26, axis='w') for a in (-1.35, 1.35)]; k.box('metal', -1.0, 1.0, 1.75, 1.8, -0.3, 0.6, '#a08430')
    with k.wall('left') as L:
        for i in range(5): k.poster(-L / 2 + 1.0 + i * 1.15, 1.85, 0.8, 1.05, k.text([('THE HERALD', 1.3, 'west'), (['FERRY LOST', 'MILL FIRE', 'QUAKE', 'BIG STORM', 'HARVEST'][i], 1.6, 'block'), ('', 2.6)], (226, 218, 196), (28, 26, 24), 'serif'), frame='#1c1814')
    with k.at(W * 0.35, D): k.shelf(3.0, 2.4, 0.36, 6, ['mag', 'parcel', 'book', 'book', 'mag', 'parcel'], '#4e3a26')
    k.display(k.dx, None, 0.5, extra=lambda i, a, b, y, d: ([k.poster(a + 0.55 + q * 0.92, y + 0.55, 0.75, 0.95, k.text([('Hollow Sound Herald', 1, 'serif'), (['FOG WARNING', 'MOLLY: 4 WEEKS', 'HARVEST FEST', 'BRIDGE SHUT?'][(q + i) % 4], 1.4, 'block'), ('', 2.4)], (232, 226, 206), (24, 22, 20)), 0.04) for q in range(int((b - a) / 0.95))], k.box('gloss2', b - 0.55, b - 0.1, y, y + 0.22, 0.15, 0.5, '#1e2224')))
    k.globes(3, 2, y=2.8, r=0.16, e=11, col='#ffe0a8')

def hardware(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#7a5a3c'), ('wood', '#a88458'), ('plaster', '#d8d0ba'), tin=True)
    with k.wall('left') as L: k.shelf(L - 0.4, 2.7, 0.4, 7, ['paint', 'paint', 'jug', 'parcel', 'box', 'paint', 'parcel'], '#5a4028')
    with k.wall('right') as L:   # peg board of tools
        k.box('wood', -L / 2 + 0.2, L / 2 - 0.2, 0.9, 2.8, 0, 0.03, '#b08a58')
        for i in range(int(L / 0.17)):
            for j in range(3):
                u, y, m = -L / 2 + 0.35 + i * 0.17, 1.25 + j * 0.58, k.r.randrange(5)
                if u > L / 2 - 0.3: continue
                if m == 0: k.box('wood', u - 0.015, u + 0.015, y - 0.14, y + 0.14, 0.04, 0.07, '#a86a30'); k.box('metal', u - 0.06, u + 0.06, y + 0.13, y + 0.18, 0.035, 0.075, '#8a8a88')
                elif m == 1: k.box('metal', u - 0.014, u + 0.014, y - 0.16, y + 0.18, 0.04, 0.05, '#b0b0ae'); k.cyl('metal', u, 0.04, 0.052, y + 0.19, 0.03, None, '#b0b0ae', n=8, axis='w')
                elif m == 2: k.box('gloss2', u - 0.03, u + 0.03, y + 0.05, y + 0.17, 0.04, 0.07, k.r.choice(['#c8281e', '#e0b020', '#2a5ab0'])); k.box('metal', u - 0.008, u + 0.008, y - 0.15, y + 0.05, 0.05, 0.06, '#c0c0be')
                elif m == 3: k.quad('metal', [(u - 0.07, y - 0.2, 0.05), (u - 0.05, y - 0.2, 0.05), (u + 0.05, y + 0.1, 0.05), (u - 0.07, y + 0.1, 0.05)], (0.55, 0.55, 0.54)); k.box('wood', u - 0.06, u + 0.05, y + 0.1, y + 0.2, 0.04, 0.06, '#7a4a22')
                else: k.box('labels', u - 0.06, u + 0.06, y - 0.12, y + 0.12, 0.04, 0.06, uv=k.label_cell('box'))
        k.box('wood', -L / 2 + 0.2, L / 2 - 0.2, 0, 0.9, 0, 0.45, '#6a4a2c'); [k.box('gloss2', -L / 2 + 0.25 + i * 0.3, -L / 2 + 0.51 + i * 0.3, 0.1 + j * 0.2, 0.27 + j * 0.2, 0.45, 0.465, '#7a5632') for i in range(int((L - 0.6) / 0.3)) for j in range(4)]
    for x in (W * 0.26, W * 0.44, W * 0.62):
        with k.at(x, 4.5, 90): k.gondola(3.2, 1.5, 0.42, 4, [['box', 'jug', 'parcel', 'jug'], ['paint', 'box', 'box', 'jug'], ['parcel', 'can', 'box', 'box']][int(x) % 3], '#8a8c84')
    with k.at(W * 0.8, 3.2, -25): k.counter(3.2, 1.0, 0.7, '#6a4a2a', '#2e2014', style='board'); k.register(-0.8, 1.0, 0.35); k.goods(-0.2, 1.3, 1.0, 0.55, 0.3, ['box', 'jar'], 0.3)
    with k.at(W / 2, D):
        k.shelf(W * 0.55, 1.1, 0.5, 2, ['parcel', 'box'], '#5a4028'); [k.rod('gloss2', (-3.4 + i * 0.42, 1.5, 0.12), (-3.3 + i * 0.42, 2.7, 0.1), 0.024, '#3a2416' if i % 2 else '#181614') for i in range(17)]; k.box('wood', -3.7, 3.7, 1.55, 1.62, 0, 0.14, '#4a3018'); k.box('wood', -3.7, 3.7, 2.4, 2.46, 0, 0.12, '#4a3018'); k.poster(0, 3.05, 3.6, 0.4, k.text([('AMMUNITION  -  LICENSES', 1)], (90, 28, 20), (240, 222, 180), 'west'), 0.06)
    [k.rod('wood', (x, 0, -0.9), (x + 0.1, 1.4, -0.75), 0.018, '#a87a44') for x in (0.6, 0.75, 0.9, 1.05)]
    def ex(i, a, b, y, d):
        if i: k.box('gloss2', a + 0.3, a + 1.4, y + 0.25, y + 0.5, 0.15, 0.55, '#a82018'); [k.cyl('gloss', y + 0.12, 0.05, 0.12, u, 0.12, None, '#141414', n=16, axis='u') if False else k.cyl('gloss', a + 0.45 + u, 0.1, 0.18, y + 0.13, 0.13, None, '#161616', n=18, axis='w') for u in (0, 0.85)]; k.goods(a + 1.8, b - 0.1, y, 0.5, 0.4, 'paint', 0.65); k.lamp(b - 0.4, y, 0.4, 0.4, '#e8c070', 6)
        else: k.goods(a + 0.1, b - 0.8, y, 0.5, 0.4, ['jug', 'box', 'paint'], 0.5); [k.rod('wood', (b - 0.7 + q * 0.13, y, 0.15), (b - 0.65 + q * 0.13, y + 1.35, 0.25), 0.016, '#a87a44') for q in range(4)]; [k.box('metal', b - 0.72 + q * 0.13, b - 0.58 + q * 0.13, y + 1.3, y + 1.5, 0.2, 0.28, '#7a7c7c') for q in range(4)]
    k.display(k.dx, None, 0.45, extra=ex); k.tubes(3, 3, e=8, col='#fff2da', y=3.1)

def pawn(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', '#5a5048'), ('plaster', '#b0a488'), ('ceil', '#f0ece0'))
    with k.wall('left') as L:
        k.shelf(L - 0.4, 1.2, 0.5, 2, ['parcel', 'box'], '#4a3826')
        for i in range(7):   # guitars
            u = -L / 2 + 0.7 + i * 0.85; c = k.r.choice(['#8a4a1c', '#1a1a1a', '#a82018', '#c8a060', '#3a2010']); k.cyl('gloss', u, 0.06, 0.15, 1.72, 0.2, None, c, n=20, axis='w'); k.cyl('gloss', u, 0.06, 0.15, 2.0, 0.15, None, c, n=20, axis='w'); k.cyl('gloss', u, 0.15, 0.155, 1.86, 0.05, None, '#0c0a08', n=14, axis='w'); k.box('gloss2', u - 0.027, u + 0.027, 2.0, 2.62, 0.13, 0.17, '#2a1a10'); k.box('gloss2', u - 0.045, u + 0.045, 2.6, 2.76, 0.12, 0.15, '#2a1a10')
        for i in range(4): k.tv(-L / 2 + 0.8 + i * 1.3, 1.2, 0.28, 0.5, None)
    with k.wall('right') as L: k.shelf(L - 0.4, 2.5, 0.42, 5, [['parcel', 'jug'], ['box', 'jar', 'record'], ['toy', 'box'], ['record', 'jar'], 'parcel'], '#4a3826'); 
    with k.at(W * 0.45, 3.4): k.counter(W * 0.6, 0.98, 0.6, '#3a2c20', glass=True, kind=['jar', 'box']); k.register(1.2, 0.98, 0.3)
    with k.at(W / 2, D): k.box('wood', -2.2, 2.2, 0.9, 2.7, 0, 0.04, '#6a5234'); [k.rod('gloss2', (-1.9 + i * 0.36, 1.1, 0.1), (-1.85 + i * 0.36, 2.4, 0.08), 0.024, '#3a2416' if i % 2 else '#1a1816') for i in range(11)]; k.shelf(4.4, 0.9, 0.5, 2, 'parcel', '#4a3826'); k.clock(1.9, 3.0)
    def ex(i, a, b, y, d):
        if b - a > 2: k.goods(a + 0.1, b - 0.1, y, 0.5, 0.3, ['jar', 'record', 'box', 'toy'], 0.4); k.tv(a + 0.9, y + 0.0, 0.2, 0.55, None, antenna=True); k.box('gloss', b - 1.0, b - 0.6, y, y + 0.5, 0.1, 0.35, '#1c1c1c'); k.cyl('gloss2', b - 0.8, 0.35, 0.36, y + 0.25, 0.16, None, '#4a4a48', n=20, axis='w')
    k.display(k.dx, None, 0.5, extra=ex); k.tubes(2, 3, e=6, col='#fff0d8')

def bank(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('marble', '#d8d0c0'), ('plaster', '#d8ccb0'), ('plaster', '#f2ecdc'), (1.1, '#5a3a22'), crown='#8a6a30', back=('plaster', '#c8b890'))
    with k.at(W / 2, D - 2.2):
        k.counter(W - 2.6, 1.12, 0.6, '#5a361e', '#d8cfb8'); n = 5
        for i in range(n + 1): a = -(W - 2.6) / 2 + i * (W - 2.6) / n; k.box('wood', a - 0.07, a + 0.07, 1.12, 2.5, 0.2, 0.34, '#5a361e')
        k.box('wood', -(W - 2.6) / 2 - 0.1, (W - 2.6) / 2 + 0.1, 2.4, 2.62, 0.16, 0.38, '#5a361e')
        for i in range(n):
            a = -(W - 2.6) / 2 + (i + 0.5) * (W - 2.6) / n; [k.rod('metal', (a - 0.9 + q * 0.12, 1.12, 0.27), (a - 0.9 + q * 0.12, 2.4, 0.27), 0.009, '#c8a040') for q in range(16)]; k.box('metal', a - 0.95, a + 0.95, 1.85, 1.89, 0.25, 0.29, '#c8a040'); k.poster(a, 2.51, 0.7, 0.13, k.text([('TELLER ' + str(i + 1), 1)], (30, 24, 16), (220, 180, 90), 'serif'), 0.39)
    with k.at(W * 0.5, D):   # the vault
        k.cyl('metal', 0, 0, 0.2, 1.4, 1.05, None, '#a8a8a4', n=40, axis='w'); k.cyl('metal', 0, 0.2, 0.32, 1.4, 0.8, None, '#c0c0bc', n=40, axis='w'); k.cyl('metal', 0, 0.32, 0.42, 1.4, 0.14, None, '#c8a040', n=20, axis='w'); [k.rod('metal', (0, 1.4, 0.4), (0.42 * math.cos(i * math.tau / 5), 1.4 + 0.42 * math.sin(i * math.tau / 5), 0.4), 0.025, '#c8a040') for i in range(5)]
    for x in (2.0, W - 2.0):
        with k.at(x, 2.6): k.desk(1.7, 0.85, '#5a361e', 'pc'); k.model('chair.arm-classic', -0.4, 1.0, 180, k=0.95)
    [(k.cyl('metal', 0, 0, 0.02, 0, 0.01, None, '#000000'), None) for _ in ()]
    for i in range(4):
        with k.at(W / 2 - 1.8 + i * 1.2, 3.6): k.cyl('metal', 0, 0, 0.04, 0, 0.16, None, '#c8a040', n=16); k.rod('metal', (0, 0, 0), (0, 0.95, 0), 0.022, '#c8a040'); k.ball('metal', 0, 0.98, 0, 0.045, '#c8a040'); (k.rod('matte', (0, 0.86, 0), (0.6, 0.7, 0), 0.02, '#7a1a1a'), k.rod('matte', (0.6, 0.7, 0), (1.2, 0.86, 0), 0.02, '#7a1a1a')) if i < 3 else None
    with k.at(0.9, 1.0): k.model('plant.floor-tall', k=1.2)
    with k.at(W - 0.9, 1.0): k.model('plant.floor-tall', k=1.2)
    with k.wall('left') as L: k.poster(0, 2.0, 1.6, 1.1, k.art('sea'), frame='#a8842e')
    with k.wall('right') as L: k.poster(0, 2.0, 1.6, 1.1, k.art('land'), frame='#a8842e')
    k.globes(4, 2, y=2.8, r=0.2, e=9, col='#ffecc8', rod='#a8842e')

def donuts(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('whitetile', '#c8b8a0'), ('plaster', '#e0c898'), ('ceil', '#ffffff'), (1.15, '#a83a2a'), base='#3a2018')
    with k.at(W * 0.6, 3.7):
        k.counter(W * 0.62, 1.0, 0.65, '#a83a2a', '#e8dcc0', 'gloss2', 'plain'); L = W * 0.62   # donut case on top
        for u0, u1 in ((-L / 2 + 0.2, -L / 2 + 2.6),):
            k.box('metal', u0, u1, 1.0, 1.04, 0.05, 0.6, '#c8c8c4'); k.box('glass', u0, u1, 1.04, 1.6, 0.58, 0.59, '#e8f0ee'); k.box('metal', u0, u1, 1.6, 1.63, 0.05, 0.6, '#c8c8c4'); k.box('emit9', u0 + 0.05, u1 - 0.05, 1.575, 1.595, 0.5, 0.55, '#ffeccc')
            for y in (1.05, 1.32): k.box('metal', u0, u1, y - 0.01, y, 0.08, 0.55, '#c8c8c4'); [k.cyl('gloss2', u0 + 0.1 + i * 0.115, y + 0.005, y + 0.045, 0.16 + j * 0.12, 0.05, 0.042, k.r.choice(['#c88a4a', '#5a2e18', '#e8a0b0', '#e8dcc0', '#b06a30']), n=10) for i in range(int((u1 - u0 - 0.15) / 0.115)) for j in range(4)]
        k.register(0.9, 1.0, 0.35, '#c8c0a8'); [k.cyl('metal', 1.7 + i * 0.42, 1.0, 1.5, 0.25, 0.15, 0.13, '#c0c0bc', n=16) for i in range(2)]
        for i in range(6): a = -L / 2 + 0.5 + i * (L - 1) / 5; k.cyl('metal', a, 0, 0.72, 1.15, 0.03, None, '#c0c0bc'); k.cyl('metal', a, 0, 0.03, 1.15, 0.2, None, '#c0c0bc', n=16); k.cyl('gloss', a, 0.72, 0.8, 1.15, 0.19, None, '#a8241c', n=20)
    with k.at(W * 0.6, D):
        k.shelf(W * 0.6, 1.05, 0.5, 2, ['parcel', 'jar'], '#c8bca0', 'gloss2'); [k.box('gloss2', -1.8 + i * 0.7, -1.3 + i * 0.7, 1.05, 1.5, 0.05, 0.45, '#b8b8b4') for i in range(3)]; [k.poster(-1.9 + i * 1.95, 2.45, 1.8, 0.95, k.text([('DONUTS' if i == 0 else 'COFFEE' if i == 1 else 'SOUP', 1.4), ('GLAZED  .45' if i == 0 else 'BOTTOMLESS  .75' if i == 1 else 'CHOWDER  1.95', 1), ('MAPLE BAR  .60' if i == 0 else 'COCOA  .80' if i == 1 else 'SPLIT PEA  1.60', 1)], (38, 24, 18), (240, 222, 180)), 0.06, glow=1) for i in range(3)]
    for i, z in enumerate((1.6, 3.2, 4.8)):
        with k.at(1.5, z): k.model('table.cafe-round'); k.model('chair.dining', 0, 0.7, 0); k.model('chair.dining', 0.05, -0.72, 180); k.cyl('gloss', 0.1, 0.75, 0.84, 0.1, 0.04, None, '#e8e0d0'); k.box('gloss2', -0.12, -0.04, 0.75, 0.87, -0.05, 0.05, '#c8c8c4')
    with k.wall('left') as L: [k.poster(-L / 2 + 1.3 + i * 1.7, 2.0, 0.9, 0.65, k.art('sea'), frame='#6a3a22') for i in range(4)]
    k.display(k.dx, None, 0.45, extra=lambda i, a, b, y, d: (k.goods(a + 0.2, a + 1.2, y, 0.5, 0.3, 'jar', 0.4), k.flowers(b - 0.4, y, 0.3), k.pumpkin(b - 0.95, y, 0.35, 0.15, True)) if b - a > 1.6 else None)
    [k.cone(W * 0.6 - W * 0.31 + 0.6 + i * 1.25, 2.9, 2.35, 0.2, '#a83a2a', 26) for i in range(5)]; k.tubes(2, 2, e=6, col='#ffeacc')

def bar(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#4a3220'), ('wood', '#6a4426'), ('plaster', '#8a7a62'), (1.2, '#3a2214'), base='#1c120a')
    with k.wall('left') as L:   # back bar
        k.box('wood', -L / 2 + 0.3, L / 2 - 0.3, 0, 0.95, 0, 0.5, '#4a2a16'); k.box('mirror', -L / 2 + 0.8, L / 2 - 0.8, 1.3, 2.4, 0, 0.02, '#c8c0b0'); [k.box('wood', a - 0.07, a + 0.07, 0.95, 2.7, 0, 0.3, '#4a2a16') for a in [-L / 2 + 0.6 + i * (L - 1.2) / 3 for i in range(4)]]; k.box('wood', -L / 2 + 0.4, L / 2 - 0.4, 2.6, 2.8, 0, 0.34, '#4a2a16')
        for y in (0.95, 1.4, 1.85): k.box('wood', -L / 2 + 0.6, L / 2 - 0.6, y - 0.02, y, 0.02, 0.28, '#4a2a16'); k.goods(-L / 2 + 0.7, L / 2 - 0.7, y, 0.26, 0.2, 'bottle', 0.42, 0.95)
        k.box('emit6', -L / 2 + 0.8, L / 2 - 0.8, 2.55, 2.58, 0.1, 0.16, '#ffb060'); k.neon(-1.2, 3.1, 1.5, 0.42, 'Ridgeback', '#ff3a2a'); k.neon(1.6, 3.1, 1.0, 0.4, 'BEER', '#ffb030', 'block')
    with k.at(2.1, D / 2 + 0.6, 90):
        L = D - 2.4; k.counter(L, 1.1, 0.6, '#54301a', '#2a1810'); k.rod('metal', (-L / 2, 0.22, 0.75), (L / 2, 0.22, 0.75), 0.025, '#b8923a'); [(k.cyl('wood', a, 0, 0.72, 1.1, 0.16, 0.13, '#3a2214', n=8), k.cyl('gloss2', a, 0.72, 0.8, 1.1, 0.19, None, '#5a1a14', n=18)) for a in [-L / 2 + 0.5 + i * 0.85 for i in range(int(L / 0.85))]]; [k.cyl('bottle', -L / 2 + 0.7 + i * 0.95, 1.1, 1.25, 0.35, 0.036, None, '#c88a28') for i in range(5)]; [(k.rod('metal', (0.2 + q * 0.1, 1.1, 0.12), (0.2 + q * 0.1, 1.42, 0.12), 0.012, '#c8a040'), k.box('gloss', 0.18 + q * 0.1, 0.22 + q * 0.1, 1.42, 1.58, 0.1, 0.14, ['#a82018', '#1a3a7a', '#e0b030'][q])) for q in range(3)]
    with k.at(W * 0.63, 4.6, 90):   # pool table
        k.box('wood', -1.3, 1.3, 0.6, 0.84, -0.72, 0.72, '#4a2a16'); k.box('fabric', -1.18, 1.18, 0.8, 0.845, -0.6, 0.6, '#1f7a4a'); [k.box('wood', a - 0.09, a + 0.09, 0, 0.6, b - 0.09, b + 0.09, '#3a2010') for a in (-1.1, 1.1) for b in (-0.55, 0.55)]; [k.ball('gloss', k.r.uniform(-1, 1), 0.873, k.r.uniform(-0.45, 0.45), 0.028, c, n=10) for c in ('#e8e4d8', '#e0b020', '#a82018', '#1a3a9a', '#1a1a1a', '#6a2a7a', '#e87020')]; k.rod('wood', (-0.6, 0.86, -0.3), (0.8, 0.9, 0.5), 0.011, '#d8a860')
        for q in (-0.6, 0, 0.6): k.cone(*(lambda p: (p[0], p[1]))(k.P(q, 0, 0)), 1.95, 0.22, '#1f5a38', 30)
    with k.wall('right') as L:
        for i in range(3): u = -L / 2 + 1.4 + i * 2.1; k.box('gloss2', u - 0.9, u + 0.9, 0.42, 0.5, 0, 0.5, '#5a1a14'); k.box('gloss2', u - 0.9, u + 0.9, 0.5, 1.15, 0, 0.1, '#5a1a14'); k.box('wood', u - 0.55, u + 0.55, 0.72, 0.76, 0.6, 1.25, '#5a361e'); k.box('wood', u - 0.05, u + 0.05, 0, 0.72, 0.85, 0.95, '#3a2010'); k.lamp(u, 0.76, 0.75, 0.24, '#d8602a', 5, '#3a2a1a', 0.08)
        k.neon(-1.6, 2.3, 1.3, 0.5, 'ON TAP', '#40c0ff', 'block'); k.poster(1.0, 2.15, 1.1, 0.75, k.art('sea'), frame='#3a2414')
    with k.at(W * 0.6, D):   # the salmon over the fireplace wall, dart board, jukebox
        k.box('wood', -0.95, 0.95, 2.0, 2.65, 0, 0.05, '#5a3a20'); k.ball('gloss2', 0, 2.32, 0.13, 0.62, '#8a6a58', sy=0.27, n=18); k.quad('gloss2', [(0.55, 2.32, 0.13), (0.86, 2.14, 0.13), (0.78, 2.32, 0.13), (0.86, 2.52, 0.13)], (0.2, 0.1, 0.08)); k.cyl('matte', 1.9, 0, 0.05, 1.75, 0.24, None, '#1a1a1a', n=24, axis='w'); [k.cyl('matte', 1.9, 0.05, 0.052 + q * 0.002, 1.75, 0.2 - q * 0.05, None, ['#d8c8a0', '#a82018', '#d8c8a0', '#1f6a3a'][q], n=24, axis='w') for q in range(4)]
    with k.at(W * 0.82, D): k.box('gloss2', -0.45, 0.45, 0, 1.45, 0, 0.55, '#4a2214'); k.box('emit6', -0.36, 0.36, 0.75, 1.35, 0.55, 0.56, '#ff9a40'); k.box('emit3', -0.3, 0.3, 0.2, 0.65, 0.55, 0.56, '#c03a6a')
    def ex(i, a, b, y, d): k.curtain(a + 0.05, b - 0.05, y + 0.0, y + 0.72, 0.1, '#5a1c18'); k.goods(a + 0.2, b - 0.2, y, 0.5, 0.2, 'bottle', 0.4, 0.55); k.pumpkin((a + b) / 2, y, 0.35, 0.15, True)
    k.display(k.dx, None, 0.42, D=0.5, cloth='#3a2214', extra=ex); [k.globe(W * 0.35 + i * 2.4, 2.4, 2.6, 0.12, 12, '#ffb868') for i in range(3)]

def cinema(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', '#8a1e1e'), ('plaster', '#a8583a'), ('plaster', '#d8b880'), (1.1, '#5a2418'), crown='#c89a3a')
    with k.at(W / 2, D - 1.4): k.counter(5.2, 1.05, 0.7, '#8a2a1c', '#c89a3a', 'gloss2', glass=True, kind='box'); k.box('gloss2', -2.2, -1.2, 1.05, 2.1, 0.05, 0.55, '#a82018'); k.box('emit3', -2.12, -1.28, 1.3, 1.95, 0.55, 0.56, '#ffd070'); [k.ball('matte', -1.7 + k.r.uniform(-0.35, 0.35), 1.36 + k.r.random() * 0.12, 0.58, 0.04, '#f0dca0', n=6) for _ in range(40)]; k.register(1.0, 1.05, 0.3)
    with k.at(W / 2, D): k.poster(0, 2.75, 4.2, 0.55, k.text([('REFRESHMENTS', 1)], (90, 20, 16), (255, 210, 100)), 0.1, glow=1); [k.door(a, '#6a1c16', trim='#c89a3a', W=0.95) for a in (-W * 0.36, -W * 0.36 + 1.0, W * 0.36 - 1.0, W * 0.36)]
    for f in ('left', 'right'):
        with k.wall(f) as L: [k.poster(-L / 2 + 1.2 + i * 1.6, 1.9, 0.95, 1.4, k.movie(), frame='#c89a3a', glow=1) for i in range(4)]
    for x in (W * 0.3, W * 0.7):
        with k.at(x, 2.6): k.cyl('gloss2', 0, 0, 3.6, 0, 0.22, None, '#b8863a', n=20); k.model('sofa.two-seat', 1.6 if x < W / 2 else -1.6, 0.2)
    k.display(k.dx, None, 0.3, half=2.2, extra=lambda i, a, b, y, d: [k.poster(a + 0.7 + q * 1.3, y + 0.95, 0.95, 1.4, k.text([('RIALTO', 1.4), ('CLOSED', 1.6), ('FOR THE SEASON', 1)], (60, 16, 14), (240, 200, 120)) if q == 1 else k.movie(), 0.05, frame='#c89a3a') for q in range(int((b - a) / 1.3))]); k.globes(4, 2, y=2.8, r=0.2, e=9, col='#ffc880', rod='#c89a3a')

def laundry(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('whitetile', '#c8ccc8'), ('plaster', '#cfe0dc'), ('ceil', '#ffffff'), base='#2a5a60')
    def washer(a, y0=0): k.box('gloss2', a - 0.33, a + 0.33, y0, y0 + 0.98, 0, 0.68, '#e4e4de'); k.cyl('metal', a, 0.68, 0.71, y0 + 0.5, 0.24, None, '#b8bcbc', n=24, axis='w'); k.cyl('gloss', a, 0.71, 0.72, y0 + 0.5, 0.18, None, '#20282c', n=24, axis='w'); k.box('gloss2', a - 0.3, a + 0.3, y0 + 0.84, y0 + 0.95, 0.68, 0.69, '#3a4a50'); k.cyl('gloss', a + 0.2, 0.69, 0.71, y0 + 0.895, 0.025, None, '#e8e4d8', n=10, axis='w')
    with k.wall('left') as L: [washer(-L / 2 + 0.7 + i * 0.7) for i in range(int((L - 0.8) / 0.7))]; k.poster(0, 2.1, 3.0, 0.55, k.text([('WASH  $1.00', 1)], (42, 90, 96), (240, 240, 230)), 0.03)
    with k.wall('back') as L:
        for i in range(int((L - 0.6) / 0.8)): a = -L / 2 + 0.7 + i * 0.8; k.box('gloss2', a - 0.39, a + 0.39, 0, 2.0, 0, 0.6, '#d8d8d0'); [(k.cyl('metal', a, 0.6, 0.63, y, 0.28, None, '#a8acac', n=24, axis='w'), k.cyl('gloss', a, 0.63, 0.64, y, 0.22, None, '#181e22', n=24, axis='w')) for y in (0.55, 1.45)]
        k.poster(0, 2.5, 3.4, 0.5, k.text([('DRYERS 25¢ / 10 MIN', 1)], (42, 90, 96), (240, 240, 230)), 0.03)
    for z in (2.4, 4.4):
        with k.at(W * 0.55, z, 90): k.gondola(0.01, 0.01, 0.01, 1, None) if False else None; [washer(-0.75 + i * 0.7) for i in range(3)]
        with k.at(W * 0.55, z, -90): [washer(-0.75 + i * 0.7) for i in range(3)]
    with k.wall('right') as L:
        k.box('gloss2', -0.6, L / 2 - 0.4, 0.86, 0.9, 0, 0.75, '#d8b070'); k.goods(-0.4, L / 2 - 0.5, 0.9, 0.6, 0.4, 'cloth', 0.35, 0.6); k.box('gloss2', -L / 2 + 1.7, -L / 2 + 2.6, 0, 1.85, 0, 0.75, '#2a5ab0'); k.box('emit3', -L / 2 + 1.78, -L / 2 + 2.3, 0.6, 1.75, 0.75, 0.76, '#e8f0ff'); k.goods(-0.4, 2.0, 1.75, 0.3, 0.2, ['box', 'jug'], 0.35); k.box('gloss2', -0.5, 2.1, 1.72, 1.75, 0, 0.32, '#c8c4b8')
    for i in range(5):
        with k.at(W * 0.15 + 0.6 + i * 0.6, 0.55, 180): k.model('chair.shell-stacking')
    with k.at(W * 0.82, 2.0): k.box('metal', -0.35, 0.35, 0.45, 0.5, -0.25, 0.25, '#b8b8b4'); [k.rod('metal', (a, 0, b), (a, 0.85, b), 0.012, '#c0c0bc') for a in (-0.35, 0.35) for b in (-0.25, 0.25)]; [k.ball('labels', k.r.uniform(-0.2, 0.2), 0.62 + k.r.random() * 0.1, k.r.uniform(-0.1, 0.1), 0.13, c, sy=0.7) for c in ('#c84a4a', '#e8e4d8', '#4a6ab0')]
    k.tubes(3, 3, e=11, col='#eaf4ff')

def timber(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', '#3a5a40'), ('wood', '#8a5c32'), ('ceil', '#f4f0e4'), base='#2a1a10')
    with k.at(W / 2, 3.6): k.counter(4.6, 1.08, 0.7, '#6a3e1e', '#24160c'); k.lamp(-1.8, 1.08, 0.35, 0.45, '#e8d0a0', 6); k.clutter(-1.2, 1.8, 1.08, 0.15, 0.5, 6)
    with k.at(W / 2, D):
        k.poster(0, 2.35, 4.2, 0.85, k.text([('ASHGROVE TIMBER CO.', 1.7), ('SINCE 1889', 0.8)], (34, 50, 36), (226, 190, 110), 'serif'), 0.06, frame='#8a6a2e'); k.rod('wood', (-3.6, 1.5, 0.08), (-2.7, 2.7, 0.08), 0.022, '#b08848'); k.box('metal', -2.85, -2.55, 2.55, 2.8, 0.05, 0.1, '#9a9a96'); k.quad('metal', [(2.5, 1.7, 0.06), (4.6, 1.7, 0.06), (4.6, 1.88, 0.06), (2.5, 2.05, 0.06)], (0.5, 0.5, 0.49)); k.cyl('wood', 3.6, 0, 0.12, 2.6, 0.42, None, '#a87844', n=30, axis='w')
    for x in (1.7, W - 1.7):
        with k.at(x, 4.4): k.desk(1.6, 0.8, '#5a361c', 'pc')
    with k.wall('left') as L: k.cabinet(-1.6, 0, 5, col='#3e4a40'); [k.poster(-1.5 + i * 1.5, 2.1, 1.2, 0.8, k.art('fir'), frame='#2a1a10') for i in range(3)]
    with k.wall('right') as L: k.shelf(2.6, 2.2, 0.34, 6, 'book', '#4a2c16'); 
    with k.at(2.4, 1.5, 40): k.model('chair.arm-classic')
    with k.at(4.2, 1.3, -30): k.model('chair.arm-classic')
    with k.at(3.3, 1.3): k.model('table.side-low'); k.lamp(0, 0.55, 0, 0.5)
    with k.at(W - 2.6, 1.6): k.box('wood', -1.0, 1.0, 0.7, 0.75, -0.6, 0.6, '#5a361c'); [k.box('wood', a - 0.04, a + 0.04, 0, 0.7, b - 0.04, b + 0.04, '#5a361c') for a in (-0.9, 0.9) for b in (-0.5, 0.5)]; k.box('matte', -0.9, 0.9, 0.75, 0.78, -0.5, 0.5, '#6a7a4a'); k.box('wood', -0.5, 0.3, 0.78, 0.98, -0.2, 0.2, '#8a5a34'); k.cyl('metal', 0.6, 0.78, 1.15, 0, 0.12, 0.05, '#6a4a3a'); [k.cyl('matte', k.r.uniform(-0.85, 0.85), 0.78, 0.92, k.r.choice([-0.4, 0.4]), 0.04, 0, '#2a4a2c', n=6) for _ in range(26)]
    k.tubes(3, 2, e=6, col='#fff0d8')

def pharmacy(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('whitetile', '#d8dcd4'), ('plaster', '#dfe6da'), ('ceil', '#ffffff'), base='#2a5a3a')
    with k.at(W * 0.58, D):
        k.shelf(W * 0.7, 2.5, 0.3, 8, [['jar', 'bottle'], 'jar', 'jar', 'box', 'jar', 'bottle', 'box', 'jar'], '#dcdcd4', 'gloss2')
        k.poster(0, 2.98, 4.6, 0.6, k.text([('PRESCRIPTIONS', 1)], (32, 98, 62), (250, 250, 242)), 0.12, glow=2)
    with k.at(W * 0.58, D - 1.5): k.counter(W * 0.7, 1.2, 0.5, '#e4e4da', '#2a5a3a', 'gloss2', 'plain'); k.register(1.4, 1.2, 0.25); k.goods(-3.0, 0.6, 1.2, 0.4, 0.3, ['box', 'bottle'], 0.26, 0.6)
    for f in ('left', 'right'):
        with k.wall(f) as L: k.shelf(L - 0.6, 2.2, 0.36, 6, [['jug', 'box'], ['bottle', 'jug'], 'box', ['jar', 'box'], ['box', 'bottle'], 'box'], '#dcdcd4', 'gloss2', lip='#3a8a5a')
    for x in (W * 0.28, W * 0.5, W * 0.72):
        with k.at(x, 3.5, 90): k.gondola(2.4, 1.35, 0.36, 4, ['jug', ['box', 'bottle'], 'box', ['jar', 'box']], '#e0e0d8', lip='#3a8a5a')
    with k.at(1.6, 1.8, 30): [k.goods(-0.5, 0.5, 0.35 + j * 0.3, 0.1 - j * 0.03, 0.1, 'mag', 0.28) for j in range(5)]; k.box('gloss2', -0.55, 0.55, 0.1, 1.9, -0.12, -0.08, '#c8c8c0')
    def ex(i, a, b, y, d): k.goods(a + 0.1, b - 0.1, y, 0.45, 0.3, ['box', 'bottle', 'jug'], 0.4); k.poster((a + b) / 2, y + 0.95, min(2.0, b - a - 0.3), 0.6, k.text([(['FLU SHOTS $8', 'FILM & PHOTO'][i], 1.2), (['ASK INSIDE', '1 HR SERVICE'][i], 0.7)], (250, 248, 236), (30, 96, 60)), 0.05)
    k.display(k.dx, None, 0.45, cloth='#dcdcd4', extra=ex); k.tubes(3, 3, e=11, col='#f2f8ff')

def bait(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#7a6248'), ('wood', '#9a8258'), ('plaster', '#cfc6ac'))
    with k.wall('left') as L:
        k.box('wood', -L / 2 + 0.2, L / 2 - 0.2, 0.9, 2.7, 0, 0.03, '#a8885a'); [k.box('labels', u, u + 0.09, y, y + 0.17, 0.03, 0.05, uv=k.label_cell('box')) for u in [-L / 2 + 0.3 + i * 0.13 for i in range(int((L - 0.7) / 0.13))] for y in (1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5) if k.r.random() < 0.88]; k.box('wood', -L / 2 + 0.2, L / 2 - 0.2, 0, 0.9, 0, 0.45, '#6a5234'); k.goods(-L / 2 + 0.3, L / 2 - 0.3, 0.9, 0.4, 0.3, ['jar', 'parcel', 'boot'], 0.05, 0.5)
    with k.at(W * 0.62, D):
        [k.rod('gloss2', (-2.4 + i * 0.13, 0.2, 0.3), (-2.4 + i * 0.13 + 0.03, 2.5 + (i % 3) * 0.12, 0.08), 0.009, k.r.choice(['#1a1a1a', '#8a2a1a', '#c8a040', '#2a4a6a'])) for i in range(26)]; [k.cyl('metal', -2.4 + i * 0.13, 0.3, 0.36, 0.75, 0.035, None, '#8a8a88', n=10, axis='w') for i in range(26)]; k.box('wood', -2.6, 1.1, 1.55, 1.62, 0, 0.22, '#5a4026')
    with k.at(W - 1.2, 3.4, -90): k.counter(2.6, 0.98, 0.6, '#6a5234', '#2e2214', style='board'); k.register(0.6, 0.98, 0.3); k.goods(-1.1, 0.2, 0.98, 0.5, 0.2, 'jar', 0.3)
    with k.wall('right') as L: k.ball('gloss2', 0.4, 2.3, 0.14, 0.75, '#6a8a8a', sy=0.28, n=18); k.box('wood', -0.6, 1.4, 2.0, 2.62, 0, 0.05, '#5a3a20'); k.poster(-1.8, 2.2, 1.0, 0.8, k.text([('LIVE BAIT', 1.4), ('WORMS - SHRIMP', 1), ('ICE', 1)], (216, 200, 160), (30, 50, 70), 'west'), 0.04)
    with k.at(W * 0.4, 3.9): k.box('gloss2', -0.9, 0.9, 0, 0.55, -0.4, 0.4, '#5a6a6a'); k.box('emit1', -0.86, 0.86, 0.55, 0.9, -0.36, 0.36, '#3aa0a8'); k.box('metal', -0.9, 0.9, 0.9, 0.93, -0.4, 0.4, '#8a9090')
    with k.at(W * 0.3, 2.2): [k.cyl('gloss2', -0.4 + i * 0.4, 0, 0.35, 0, 0.16, 0.18, c, n=14) for i, c in enumerate(('#e8e4d8', '#c8281e', '#2a5ab0'))]
    def ex(i, a, b, y, d):
        k.goods(a + 0.1, b - 0.2, y, 0.42, 0.3, ['boot', 'jar', 'jug', 'box'], 0.4); u = (a + b) / 2; [k.rod('matte', (u - 0.7 + q * 0.14, y + 1.5, 0.15), (u - 0.7 + (q + 4) * 0.14, y + 0.5, 0.15), 0.004, '#c8b888', n=4) for q in range(8)]; [k.rod('matte', (u - 0.7 + (q + 4) * 0.14, y + 1.5, 0.15), (u - 0.7 + q * 0.14, y + 0.5, 0.15), 0.004, '#c8b888', n=4) for q in range(8)]; [k.ball('gloss2', u - 0.6 + q * 0.4, y + 1.2 - (q % 2) * 0.3, 0.18, 0.06, ['#c8281e', '#e8e0d0', '#e0a020'][q % 3]) for q in range(4)]
    k.display(k.dx, None, 0.45, extra=ex); k.tubes(2, 2, e=7, col='#fff2d8', y=3.1)

def thrift(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#8a6a4a'), ('paper', '#d8b890'), ('plaster', '#e4dcc8'))
    with k.wall('back') as L:
        k.shelf(L * 0.45, 2.3, 0.36, 5, [['jar', 'toy'], ['jar', 'record'], ['book', 'jar'], ['toy', 'box'], ['parcel']], '#6a4a2c'); [k.poster(u, y, w, h, k.art(), frame=c) for u, y, w, h, c in ((-L * 0.36, 2.2, 0.9, 0.7, '#a8842e'), (-L * 0.36, 1.4, 0.7, 0.55, '#3a2416'), (L * 0.33, 2.3, 1.1, 0.8, '#a8842e'), (L * 0.42, 1.5, 0.55, 0.75, '#5a3a20'), (L * 0.29, 1.5, 0.6, 0.6, '#1a1a1a'))]
    with k.wall('left') as L: [k.clock(-L / 2 + 0.9 + i * 0.62, 2.35 - (i % 2) * 0.4, 0.13 + 0.04 * (i % 3), k.r.choice(['#6a4426', '#a8842e', '#2a2a28'])) for i in range(9)]; k.model('shelf.display-oak', -1.2, 0.25); k.model('cabinet.wood-modern', 1.2, 0.3)
    with k.wall('right') as L: k.model('shelf.display-oak', 1.4, 0.25); k.model('shelf.display-oak', 0.2, 0.25); k.goods(0.75, 2.0, 0.45, 0.35, 0.3, 'jar', 0.3)
    for x, z, t, m in ((2.4, 2.3, 30, 'chair.arm-classic'), (4.2, 3.2, -20, 'chair.lounge-midcentury'), (8.4, 2.4, 10, 'sofa.two-seat'), (6.4, 4.4, 0, 'table.coffee-round'), (9.6, 4.2, -60, 'chair.arm-classic'), (2.2, 4.6, 90, 'sofa.three-seat')):
        with k.at(x, z, t): k.model(m)
    for x, z in ((3.3, 2.3), (7.2, 2.4), (6.4, 4.4), (10.2, 3.3)):
        with k.at(x, z): (k.model('table.side-tall') if x != 6.4 else None); k.lamp(0, 0.76 if x != 6.4 else 0.49, 0, 0.55, k.r.choice(['#e8d8b0', '#d8a060', '#c8d0a0']), 6, k.r.choice(['#8a6a30', '#3a6a7a', '#7a2a2a']))
    with k.at(4.6, 5.2): k.clothesrack(1.8)
    with k.at(8.6, 5.0): k.clothesrack(1.6)
    def ex(i, a, b, y, d):
        k.model('chair.dining', a + 0.5, 0.3, 20, y, 0.9); k.goods(a + 1.0, b - 0.7, y, 0.5, 0.3, ['jar', 'toy', 'record', 'book'], 0.4); k.lamp(b - 0.4, y, 0.3, 0.6, '#d87a4a', 7, '#8a6a30'); k.model('decor.vase-brass', a + 1.4, 0.2, 0, y)
    k.display(k.dx, None, 0.35, extra=ex); k.globes(3, 2, y=2.8, r=0.13, e=13, col='#ffcf90')

def office(k, tint='#c8b890', dark='#5a4030', name='HOLLOW SOUND REALTY', floor='#6a5a48', sea=True):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', floor), ('plaster', tint), ('ceil', '#ffffff'), base=dark)
    for x, z in ((W * 0.3, 3.0), (W * 0.72, 3.4), (W * 0.45, 5.4)):
        with k.at(x, z): k.desk(1.6, 0.8, dark, 'pc'); k.model('chair.shell-stacking', -0.35, 0.95, 170); k.model('chair.shell-stacking', 0.4, 0.95, 190)
    with k.at(W * 0.3, D): k.cabinet(-1.0, 0, 5); k.clock(1.9, 2.5)
    with k.at(W * 0.75, D): k.door(0.9, dark, sign='EXIT'); k.poster(-0.8, 2.2, 1.7, 0.9, k.text([(name.split()[0], 1.3), (' '.join(name.split()[1:]), 1)], (238, 232, 214), (44, 60, 84), 'serif'), 0.03, frame=dark)
    with k.wall('left') as L: [k.poster(-L / 2 + 1.2 + i * 1.3, 1.85, 0.9, 0.65, k.art('sea' if sea else 'land'), frame='#2a2420') for i in range(4)]
    with k.wall('right') as L: k.shelf(2.2, 2.0, 0.34, 5, 'book', dark, posts=1.1); k.poster(-2.0, 1.9, 1.1, 0.8, k.art('fir'), frame='#2a2420')
    with k.at(0.7, 1.2): k.model('plant.floor-tall', k=1.15)
    with k.at(W - 0.7, 5.6): k.model('plant.floor-02', k=1.2)
    with k.at(W - 0.6, 2.2, -90): k.cyl('gloss2', 0, 0, 0.95, 0, 0.17, None, '#c8d0d0'); k.cyl('bottle', 0, 0.95, 1.35, 0, 0.15, None, '#8ac0d8', n=16)
    def ex(i, a, b, y, d):
        if 'REALTY' in name:
            n = int((b - a - 0.2) / 0.52)
            for r in range(2): [k.poster(a + 0.4 + q * 0.52, y + 0.42 + r * 0.52, 0.44, 0.44, lambda g, im, w, h: (g.rectangle((0, 0, w, h), fill=(244, 240, 226)), g.rectangle((4, 4, w - 4, h * 0.62), fill=(150, 176, 190)), g.rectangle((4, h * .5, w - 4, h * .62), fill=(84, 110, 62)), g.polygon([(w * .2, h * .56), (w * .2, h * .36), (w * .5, h * .18), (w * .8, h * .36), (w * .8, h * .56)], fill=k.r.choice([(140, 60, 40), (200, 190, 160), (80, 100, 80)])), g.rectangle((w * .44, h * .42, w * .56, h * .56), fill=(60, 40, 30)), g.rectangle((6, h * .72, w * .8, h * .77), fill=(40, 40, 40)), g.rectangle((6, h * .84, w * .6, h * .88), fill=(120, 40, 30))), 0.04) for q in range(n)]
        else: [k.poster(a + 0.75 + q * 1.35, y + 0.68, 1.15, 0.85, k.text([(('AUTO', 'FLOOD', 'FARM')[q % 3], 1.5), (('HOME  LIFE', 'ARE YOU COVERED?', 'BOAT  TIMBER')[q % 3], 0.8)], [(30, 50, 84), (238, 232, 214), (120, 36, 28)][(q + i + (not sea)) % 3], [(240, 230, 200), (30, 50, 84), (246, 230, 190)][(q + i + (not sea)) % 3], 'serif'), 0.04) for q in range(int((b - a - 0.2) / 1.35))]
        k.model('plant.table', b - 0.3, 0.35, 0, y, 1.5)
    k.display(k.dx, None, 0.4, extra=ex); k.tubes(2, 3, e=8, col='#fbf6e8')
def realty(k): office(k)
def cascade(k): office(k, '#c8c4b0', '#3a4a60', 'CASCADE INSURANCE', '#4a5468')
def mutual(k): office(k, '#d8c8b0', '#7a2a22', 'MOSTLY MUTUAL', '#7a5a4a', False)

def pizza(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('tile', '#c87850'), ('plaster', '#d8a870'), ('plaster', '#e8dcc0'), (1.1, '#5a2a18'), back=('brick', '#e0a080'))
    with k.at(W * 0.62, D):   # oven
        k.box('brick', -1.2, 1.2, 0, 2.5, 0, 0.55, '#c86a4a'); k.box('emit6', -0.55, 0.55, 1.1, 1.42, 0.551, 0.556, '#ff7a20'); k.box('metal', -0.68, 0.68, 1.42, 1.52, 0.55, 0.6, '#3a3632'); k.box('metal', -0.68, 0.68, 1.0, 1.1, 0.55, 0.62, '#3a3632'); [k.poster(a, 2.95, 1.9, 0.75, k.text([(t, 1.2), (p, 1)], (28, 34, 28), (240, 232, 206)), 0.06, glow=1) for a, t, p in ((-2.3, 'THE HOLLOW 16"', '$8.95'), (0, 'SLICE + SODA', '$2.25'), (2.1, 'MEAT-EOR', '$10.50'))]
    with k.at(W * 0.62, D - 1.6): L = W * 0.6; k.counter(L, 1.02, 0.65, '#7a2a1a', '#d8cdb0', 'gloss2', 'panel'); k.register(-L / 2 + 0.5, 1.02, 0.35); [k.cyl('metal', -0.6 + i * 0.75, 1.02, 1.03, 0.35, 0.24, None, '#a8a8a4', n=20) for i in range(4)]; [k.cyl('gloss2', -0.6 + i * 0.75, 1.03, 1.05, 0.35, 0.21, None, c, n=20) for i, c in enumerate(('#d8923a', '#c8642a', '#d8a848', '#b85a28'))]; [k.box('matte', L / 2 - 0.6, L / 2 - 0.15, 1.02 + i * 0.05, 1.065 + i * 0.05, 0.1, 0.55, '#e4dccb') for i in range(7)]
    chk = k.label_cell('cloth')
    def cloth(g, im, w, h): [g.rectangle((i * w / 12, j * h / 12, (i + 1) * w / 12, (j + 1) * h / 12), fill=(188, 34, 28) if (i + j) % 2 else (240, 234, 220)) for i in range(12) for j in range(12)]
    cc = k.picture(1.0, 1.0, cloth)
    for x, z in ((1.6, 1.9), (1.6, 3.9), (4.0, 2.4), (6.6, 2.0), (1.6, 5.8)):
        with k.at(x, z):
            H = 0.75; k.box('prints', -0.45, 0.45, H - 0.22, H, -0.45, 0.45, uv=cc, faces='fblr'); k.quad('prints', [(-0.45, H, 0.45), (0.45, H, 0.45), (0.45, H, -0.45), (-0.45, H, -0.45)], (1, 1, 1), [(cc[0], cc[1]), (cc[2], cc[1]), (cc[2], cc[3]), (cc[0], cc[3])]); k.cyl('metal', 0, 0, H - 0.05, 0, 0.04, None, '#3a3a38'); k.cyl('metal', 0, 0, 0.03, 0, 0.26, None, '#3a3a38'); k.cyl('bottle', 0.1, H, H + 0.2, 0.05, 0.05, 0.02, '#4a6a2a'); k.ball('emit9', 0.1, H + 0.27, 0.05, 0.018, '#ffb050', sy=1.8, n=6); [k.cyl('gloss', -0.15, H, H + 0.16, -0.1, 0.03, None, '#c8281e')]
            for t, a, b in ((0, 0, 0.72), (180, 0, -0.72)): k.model('chair.dining', a, b, t)
        k.cone(x, z, 2.05, 0.24, '#a82a18', 22)
    with k.at(W - 0.55, 1.7, -90): k.box('gloss2', -0.34, 0.34, 0, 1.75, 0, 0.7, '#1a1a24'); k.box('emit3', -0.26, 0.26, 1.0, 1.4, 0.7, 0.71, '#3a8ad8'); k.box('printglow3', -0.32, 0.32, 1.5, 1.72, 0.7, 0.72, uv=k.picture(0.64, 0.22, k.text([('MOTHMAN', 1)], (30, 10, 60), (255, 210, 60)))); k.box('gloss2', -0.34, 0.34, 0.85, 0.92, 0.6, 0.95, '#2a2a34')
    with k.wall('left') as L: [k.poster(-L / 2 + 1.4 + i * 1.8, 2.0, 1.0, 0.7, k.art('sea'), frame='#5a2a18') for i in range(4)]
    k.tubes(2, 1, e=4, col='#ffe0b0')

def depot(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('lino', '#a8a898'), ('plaster', '#b8c4cc'), ('ceil', '#ffffff'), (1.1, '#3a5a80'), base='#1a2a40')
    with k.at(W * 0.7, D): k.box('gloss2', -1.6, 1.6, 0, 1.1, 0, 0.5, '#3a5a80'); k.box('emit1', -1.4, 1.4, 1.15, 2.2, 0, 0.02, '#e8dcb8'); [k.box('metal', a - 0.03, a + 0.03, 1.1, 2.3, 0.3, 0.4, '#c0c0bc') for a in (-1.6, -0.5, 0.6, 1.6)]; k.box('gloss', -1.6, 1.6, 1.06, 1.12, 0, 0.62, '#1a2a40'); k.poster(0, 2.55, 3.2, 0.42, k.text([('TICKETS', 1)], (26, 58, 106), (250, 250, 250)), 0.42, glow=1)
    with k.at(W * 0.27, D):
        def dep(g, im, w, h):
            g.rectangle((0, 0, w, h), fill=(16, 18, 20)); g.text((w * .04, h * .04), 'DEPARTURES', fill=(240, 200, 60), font=k.font('block', h * .15))
            for i, (a, b, c) in enumerate((('PORTLAND', '7:15', 'ON TIME'), ('ASTORIA', '9:40', 'ON TIME'), ('SALEM', '12:05', 'LATE'), ('EUGENE', '3:30', 'ON TIME'), ('MAINLAND', '--', 'CANCELLED'))): y = h * (.26 + i * .14); [g.text((w * x, y), t, fill=(236, 230, 210) if c != 'CANCELLED' else (230, 70, 50), font=k.font('block', h * .115)) for x, t in ((.04, a), (.5, b), (.68, c))]
        k.poster(0, 2.2, 2.7, 1.35, dep, 0.08, frame='#2a2a28', glow=1); k.clock(2.0, 2.7, 0.22)
    for z in (2.0, 3.6, 5.2):
        for x in (W * 0.28, W * 0.68):
            with k.at(x, z, 180): [(k.box('gloss2', -1.35 + i * 0.68, -0.75 + i * 0.68, 0.4, 0.45, -0.22, 0.24, '#c86a20'), k.box('gloss2', -1.35 + i * 0.68, -0.75 + i * 0.68, 0.5, 0.88, -0.27, -0.22, '#c86a20')) for i in range(4)]; k.box('metal', -1.4, 1.4, 0.32, 0.38, -0.05, 0.05, '#8a8a88'); [k.box('metal', a - 0.03, a + 0.03, 0, 0.34, -0.2, 0.2, '#8a8a88') for a in (-1.2, 1.2)]
    with k.wall('left') as L: [k.box('gloss2', -L / 2 + 0.6 + i * 0.4, -L / 2 + 0.98 + i * 0.4, 0.05 + j * 0.6, 0.62 + j * 0.6, 0, 0.5, '#5a7a9a') for i in range(9) for j in range(3)]
    with k.wall('right') as L: k.box('gloss2', -1.2, -0.3, 0, 1.9, 0, 0.75, '#b02018'); k.box('emit3', -1.12, -0.6, 0.55, 1.8, 0.75, 0.76, '#ffe8d8'); k.box('gloss2', 0.1, 1.0, 0, 1.9, 0, 0.75, '#26282c'); k.box('emit3', 0.18, 0.78, 0.5, 1.8, 0.75, 0.76, '#d8ecff'); k.goods(0.2, 0.76, 0.6, 0.78, 0.1, 'box', 0.3)
    k.display(k.dx, None, 0.35, extra=lambda i, a, b, y, d: [k.poster(a + 0.8 + q * 1.5, y + 0.85, 1.3, 0.9, k.text([(['PORTLAND', 'ASTORIA', 'SEATTLE'][(q + i) % 3], 1.5), (['$14', '$9', '$22'][(q + i) % 3], 1)], [(30, 70, 120), (150, 60, 30), (40, 90, 80)][(q + i) % 3], (250, 240, 210)), 0.04) for q in range(int((b - a) / 1.5))]); k.tubes(3, 3, e=9)

def post(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('lino', '#b0a890'), ('plaster', '#d0c8ac'), ('plaster', '#efe8d8'), (1.1, '#5a3c22'), crown='#5a3c22')
    with k.wall('left') as L: k.box('wood', -L / 2 + 0.4, L / 2 - 0.4, 0, 2.5, 0, 0.12, '#5a3c22'); [(k.box('metal', -L / 2 + 0.5 + i * 0.17, -L / 2 + 0.65 + i * 0.17, 0.55 + j * 0.17, 0.7 + j * 0.17, 0.12, 0.135, k.r.choice(['#b8923a', '#c4a04a', '#a88430'])), k.cyl('gloss', -L / 2 + 0.575 + i * 0.17, 0.135, 0.14, 0.61 + j * 0.17, 0.016, None, '#3a2a10', n=8, axis='w')) for i in range(int((L - 1) / 0.17)) for j in range(11)]
    with k.at(W * 0.6, D - 1.6):
        L = W * 0.62; k.counter(L, 1.08, 0.6, '#6a4426', '#2a1a10'); [k.box('wood', a - 0.06, a + 0.06, 1.08, 2.4, 0.2, 0.32, '#5a3c22') for a in (-L / 2, -L / 6, L / 6, L / 2)]; k.box('wood', -L / 2, L / 2, 2.35, 2.75, 0.18, 0.34, '#5a3c22'); [k.poster(-L / 3 + i * L / 3, 2.55, 1.6, 0.28, k.text([(t, 1)], (90, 60, 34), (240, 220, 170), 'serif'), 0.345) for i, t in enumerate(('STAMPS', 'PARCELS', 'GENERAL DELIVERY'))]; k.box('gloss2', 0.6, 1.0, 1.08, 1.3, 0.1, 0.45, '#8a9a9a'); k.clutter(-L / 2 + 0.4, 0.4, 1.08, 0.1, 0.45, 5)
    with k.at(W * 0.6, D): k.shelf(W * 0.6, 2.3, 0.4, 5, 'parcel', '#6a4a2c')
    with k.at(W * 0.35, 2.4, 0): k.box('wood', -0.9, 0.9, 1.0, 1.05, -0.35, 0.35, '#5a3c22'); [k.box('wood', a - 0.04, a + 0.04, 0, 1.0, -0.3, 0.3, '#5a3c22') for a in (-0.8, 0.8)]; k.clutter(-0.7, 0.7, 1.05, -0.2, 0.2, 4)
    with k.wall('right') as L: k.poster(0, 1.9, 2.4, 1.3, k.text([('WANTED BY THE FBI', 1), ('', 3)], (228, 222, 204), (30, 28, 26)), frame='#5a3c22'); [k.poster(-0.85 + i * 0.58, 1.72, 0.42, 0.55, k.art('port'), 0.03) for i in range(4)]
    with k.at(W * 0.9, 2.6): k.rod('metal', (0, 0, 0), (0, 2.6, 0), 0.02, '#b89a40'); [k.box('matte', 0.02 + i * 0.05, 0.07 + i * 0.05, 1.35, 2.45, 0.03 * (i % 2), 0.03 + 0.03 * (i % 2), '#a82a24' if i % 2 else '#e8e4d8') for i in range(10)]; k.box('matte', 0.02, 0.26, 2.0, 2.45, 0.065, 0.07, '#26325a')
    k.globes(4, 2, y=2.85, r=0.18, e=10, col='#fff0d0')

def autoparts(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('concrete', '#b0b0a8'), ('plaster', '#c4c4bc'), ('ceil', '#f4f4f0'), base='#2a2a2a')
    with k.at(W * 0.55, D - 2.0): L = W * 0.7; k.counter(L, 1.05, 0.65, '#a82018', '#1c1c1c', 'gloss2', 'plain'); k.register(-1.5, 1.05, 0.3); [k.box('gloss2', a - 0.2, a + 0.2, 1.05, 1.42, 0.05, 0.4, '#d4cdb8') for a in (0.8, 2.6)]; k.clutter(-L / 2 + 0.3, L / 2 - 0.3, 1.05, 0.1, 0.5, 8); [(k.cyl('metal', a, 0, 0.74, 1.05, 0.03, None, '#c0c0bc'), k.cyl('gloss', a, 0.74, 0.8, 1.05, 0.18, None, '#1a1a1a', n=18)) for a in (-3.0, -1.8, -0.6, 0.6, 1.8, 3.0)]
    with k.wall('back') as L: k.shelf(L - 0.6, 2.6, 0.45, 6, ['parcel', ['box', 'parcel'], 'box', 'parcel', 'box', 'parcel'], '#7a7e7c', 'gloss2'); [k.cyl('matte', 0, 0, 0, 0, 0.001) for _ in ()]
    with k.wall('left') as L: k.shelf(L - 2.4, 2.1, 0.42, 5, ['jug', 'jug', ['jug', 'box'], 'box', 'jug'], '#7a7e7c', 'gloss2', lip='#c8281e'); [k.poster(-L / 2 + 0.8, 2.0, 0.7, 1.0, k.movie())]; [[k.rod('gloss2', (-1.5 + i * 0.3 + 0.1 * math.cos(q), 2.62 + 0.3 * math.sin(q), 0.08), (-1.5 + i * 0.3 + 0.1 * math.cos(q + 0.7), 2.62 + 0.3 * math.sin(q + 0.7), 0.08), 0.012, '#161616', n=4) for q in [z * 0.7 for z in range(9)]] for i in range(12)]
    with k.wall('right') as L: k.shelf(L - 2.4, 2.1, 0.42, 5, [['box', 'jug'], 'box', 'jug', 'box', 'parcel'], '#7a7e7c', 'gloss2', lip='#c8281e'); k.poster(0, 2.65, 2.4, 0.55, k.text([('OIL $1.09 QT', 1)], (232, 184, 24), (20, 20, 20)), 0.05)
    for x, z in ((1.3, 1.7), (W - 1.3, 1.7), (W * 0.32, 3.0), (W * 0.32 + 0.8, 3.0)):
        with k.at(x, z): [(k.cyl('matte', 0, i * 0.2, i * 0.2 + 0.18, 0, 0.32, None, '#1a1a1a', n=24), k.cyl('matte', 0, i * 0.2 + 0.18, i * 0.2 + 0.185, 0, 0.18, None, '#050505', n=18)) for i in range(5)]
    for x in (W * 0.5, W * 0.72):
        with k.at(x, 2.9, 90): k.gondola(2.0, 1.3, 0.36, 4, ['jug', 'box', ['jug', 'box'], 'box'], '#8a8c88')
    def ex(i, a, b, y, d): [k.cyl('gloss2', a + 0.6 + q * 0.62, y + 0.0, y + 0.55 - 0.0, 0.3, 0.17, None, '#c8281e' if q % 2 else '#2a4ab0', n=14) if q > 2 else k.cyl('metal', a + 0.6 + q * 0.62, 0.2, 0.38, y + 0.29, 0.28, None, '#a8aaac', n=26, axis='w') for q in range(int((b - a - 0.6) / 0.62))]
    k.display(k.dx, None, 0.4, cloth='#5a5c5a', extra=ex); k.tubes(3, 3, e=9)

def hall(k, moose=False):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#9a7048'), ('plaster', '#c8bc98') if not moose else ('wood', '#7a4e2a'), ('plaster', '#e4dcc8'), (1.0, '#3a5a40' if not moose else '#4a2a16'))
    with k.at(W / 2, D): k.box('wood', -W * 0.34, W * 0.34, 0, 0.7, 0, 1.6, '#7a5230'); k.curtain(-W * 0.34, -W * 0.16, 0.7, 3.4, 1.5, '#7a1e1e', amp=0.06); k.curtain(W * 0.16, W * 0.34, 0.7, 3.4, 1.5, '#7a1e1e', amp=0.06); k.poster(0, 2.4, 3.2, 1.0, k.text([('LOYAL ORDER OF MOOSE' if moose else 'ALRGAR GRANGE', 1.4), ('LODGE 1189' if moose else 'No. 214  EST. 1902', 0.8)], (30, 50, 36) if not moose else (60, 20, 40), (230, 196, 110), 'serif'), 0.05, frame='#a8842e')
    for x in (W * 0.18, W * 0.38, W * 0.62, W * 0.82):
        with k.at(x, 3.2, 90): k.table(3.0, 0.8, 0.75, '#a08a60'); [(k.model('chair.shell-stacking', -1.1 + i * 0.72, 0.75, 0), k.model('chair.shell-stacking', -1.1 + i * 0.72, -0.75, 180)) for i in range(4)]
    for f in ('left', 'right'):
        with k.wall(f) as L: [k.poster(-L / 2 + 1.0 + i * 0.9, 2.0, 0.6, 0.8, k.art('port'), frame='#4a3018') for i in range(6)]
    if moose:
        with k.wall('left') as L: k.stag(0, 2.35, '#4a3020', 1.5, 'moose')
    [k.rod('matte', (a, 3.45, -b), (a + 1.1, 3.2 + 0.2 * (int(a) % 2), -b), 0.012, k.r.choice(['#c86a20', '#1a1a1a'])) for a in [i * 1.1 for i in range(int(W / 1.1))] for b in (2.0, 4.0)]
    k.display(k.dx, None, 0.35, half=1.8, extra=lambda i, a, b, y, d: k.poster((a + b) / 2, y + 0.9, 2.6, 0.95, k.text([('HARVEST DANCE' if not moose else 'BINGO TUESDAY', 1.5), ('SAT OCT 26  7 PM' if not moose else '7 PM  ALL WELCOME', 0.9)], (200, 96, 26), (30, 20, 14), 'west'), 0.05)); k.globes(5, 2, y=2.9, r=0.18, e=9, col='#ffdca0')
def moose(k): hall(k, True)

def optician(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('carpet', '#5a6a60'), ('plaster', '#d8dccc'), ('ceil', '#ffffff'), base='#3a4a44')
    with k.wall('left') as L:
        k.box('gloss2', -L / 2 + 0.4, L / 2 - 0.4, 0.7, 2.4, 0, 0.05, '#f0eee2')
        for j in range(6): y = 0.85 + j * 0.26; k.box('gloss', -L / 2 + 0.45, L / 2 - 0.45, y - 0.012, y, 0.05, 0.13, '#c8d4d0'); [(k.cyl('gloss', u + q * 0.034, 0.1, 0.105, y + 0.035, 0.028, None, c, n=10, axis='w'), k.cyl('emit1', u + q * 0.034, 0.105, 0.107, y + 0.035, 0.021, None, '#c8d8d8', n=10, axis='w')) for u in [-L / 2 + 0.6 + i * 0.19 for i in range(int((L - 1.2) / 0.19))] for c in [k.r.choice(['#1a1a1a', '#5a3010', '#a88030', '#7a1a1a', '#2a3a5a'])] for q in (-1, 1)]
        k.box('emit9', -L / 2 + 0.5, L / 2 - 0.5, 2.44, 2.5, 0.06, 0.12, '#ffffff')
    with k.at(W * 0.6, D):
        def eye(g, im, w, h):
            g.rectangle((0, 0, w, h), fill=(250, 250, 244)); y = h * .06
            for t, f in (('E', .24), ('F P', .16), ('T O Z', .12), ('L P E D', .09), ('P E C F D', .07)): g.text((w / 2, y + h * f / 2), t, fill=(16, 16, 16), font=k.font('serif', h * f), anchor='mm'); y += h * f * 1.05
        k.poster(0, 1.9, 0.8, 1.25, eye, frame='#1a1a1a', glow=1); k.door(1.9, '#5a6a60')
    with k.at(W * 0.6, 4.6): k.cyl('metal', 0, 0, 0.5, 0, 0.2, 0.08, '#5a5e60'); k.box('gloss2', -0.3, 0.3, 0.5, 0.62, -0.3, 0.3, '#2a3a4a'); k.box('gloss2', -0.27, 0.27, 0.66, 1.3, -0.36, -0.26, '#2a3a4a'); k.rod('metal', (0.55, 0, -0.1), (0.55, 1.7, -0.1), 0.03, '#8a8e90'); k.rod('metal', (0.55, 1.6, -0.1), (0.05, 1.45, 0.2), 0.02, '#8a8e90'); [k.cyl('gloss', q * 0.08, 0.2, 0.3, 1.42, 0.09, None, '#1a1c1e', n=16, axis='w') for q in (-1, 1)]
    with k.at(W * 0.68, 2.6, -15): k.desk(1.5, 0.75, '#6a5a44', 'pc'); k.model('chair.shell-stacking', 0, 0.95, 180)
    with k.at(W - 0.6, 1.2): k.model('plant.floor-tall')
    def ex(i, a, b, y, d):
        for q in range(int((b - a - 0.3) / 0.75)):   # sloped cards of frames
            u = a + 0.45 + q * 0.75; k.box('gloss2', u - 0.3, u + 0.3, y, y + 0.55, 0.1, 0.16, ['#2a3a44', '#e8e2d0', '#5a2a2a'][q % 3])
            for j in range(3): [k.cyl('gloss', u + z * 0.15 + e * 0.034, 0.16, 0.175, y + 0.14 + j * 0.15, 0.03, None, ['#c8a050', '#1a1a1a', '#6a3a1a'][(q + j) % 3], n=10, axis='w') for z in (-1, 0.2) for e in (-1, 1)]
        k.poster((a + b) / 2, y + 1.0, min(1.7, b - a - 0.4), 0.5, k.text([('EYES EXAMINED', 1.2), ('GLASSES FITTED', 0.8)], (36, 54, 60), (236, 226, 196), 'serif'), 0.04)
    k.display(k.dx, None, 0.5, cloth='#c8ccc0', extra=ex); k.tubes(2, 3, e=9)

def sporting(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#7a5a3a'), ('wood', '#9a7448'), ('plaster', '#d4ccb4'))
    with k.at(W * 0.5, D):
        k.box('wood', -3.6, 3.6, 0.95, 2.7, 0, 0.04, '#5a3a20'); [k.rod('gloss2', (-3.4 + i * 0.3, 1.1, 0.1), (-3.36 + i * 0.3, 2.5, 0.08), 0.024, '#4a2a14' if i % 3 else '#181614') for i in range(23)]
        for u in (-2.4, 0, 2.4): k.stag(u, 2.88, big=0.8)
    with k.at(W * 0.5, D - 1.5): k.counter(6.4, 0.98, 0.6, '#5a3a20', glass=True, kind=['box', 'jar']); k.register(2.2, 0.98, 0.3)
    with k.wall('left') as L: k.shelf(L - 0.5, 1.9, 0.4, 5, ['boot', 'boot', 'box', 'cloth', 'hat'], '#6a4a2c'); [k.rod('gloss2', (-L / 2 + 0.4 + i * 0.16, 2.0, 0.1), (-L / 2 + 0.44 + i * 0.16, 3.4, 0.05), 0.009, k.r.choice(['#1a1a1a', '#8a2a1a', '#c8a040'])) for i in range(int((L - 1) / 0.16))]
    with k.wall('right') as L: k.shelf(L - 0.5, 2.2, 0.42, 5, ['parcel', ['jug', 'can'], 'box', 'cloth', 'parcel'], '#6a4a2c')
    for x, z in ((3.0, 3.4), (5.4, 3.6), (W - 5.0, 3.4), (W - 2.8, 3.6)):
        with k.at(x, z, 90): k.clothesrack(1.9)
    c = '#7a2a1c'; n = 14   # canoe under the ceiling
    for i in range(n):
        f = lambda t: (0.42 * (1 - (2 * t - 1) ** 2) ** 0.7 + 0.01, 0.12 * (2 * t - 1) ** 2); t0, t1 = i / n, (i + 1) / n; (w0, h0), (w1, h1) = f(t0), f(t1); x0, x1 = W / 2 - 2.4 + 4.8 * t0, W / 2 - 2.4 + 4.8 * t1
        for q in (-1, 1): k.quad('gloss2', [(x0, 3.2 + h0, -2.6 + q * w0), (x1, 3.2 + h1, -2.6 + q * w1), (x1, 2.9 + h1 * 1.6, -2.6), (x0, 2.9 + h0 * 1.6, -2.6)], (0.2, 0.03, 0.015))
    def ex(i, a, b, y, d):
        if i: k.mannequin(a + 0.5, 0.3, 3, y=y - 0.15); k.mannequin(b - 0.6, 0.3, 9, y=y - 0.15); k.goods(a + 1.0, b - 1.1, y, 0.5, 0.4, 'boot', 0.5)
        else: k.quad('matte', [(a + 0.4, y, 0.6), (a + 2.2, y, 0.6), (a + 1.3, y + 1.0, 0.3), (a + 1.3, y + 1.0, 0.3)], (0.16, 0.22, 0.08)); k.quad('matte', [(a + 0.4, y, 0.0), (a + 0.4, y, 0.6), (a + 1.3, y + 1.0, 0.3), (a + 1.3, y + 1.0, 0.3)], (0.13, 0.18, 0.07)); k.goods(a + 2.4, b - 0.1, y, 0.5, 0.4, ['parcel', 'can', 'jug'], 0.5)
    k.display(k.dx, None, 0.4, extra=ex); k.tubes(3, 2, e=8, col='#fff0d4', y=3.1)

def dime(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('whitetile', '#d0c8b4'), ('plaster', '#e0d4b0'), ('plaster', '#f4efe2'), base='#a82018', tin=True)
    for f in ('left', 'right', 'back'):
        with k.wall(f) as L: k.shelf(L - 0.6, 2.2, 0.36, 6, {'left': ['toy', 'toy', 'box', 'toy', 'box', 'toy'], 'right': ['jug', 'box', 'jar', 'cloth', 'box', 'cloth'], 'back': ['parcel', 'toy', 'box', 'toy', 'yarn', 'box']}[f], '#c8bca0', 'gloss2', lip='#c8281e'); k.poster(0, 2.65, 3.4, 0.5, k.text([({'left': 'TOYS', 'right': 'NOTIONS', 'back': 'EVERYTHING 5¢ - 10¢ & UP'}[f], 1)], (168, 32, 26), (250, 236, 200)), 0.1)
    for i, x in enumerate([W * (0.15 + 0.175 * q) for q in range(5)]):
        with k.at(x, 4.3, 90): k.gondola(3.2, 1.25, 0.4, 3, [['toy', 'box', 'toy'], ['jar', 'box', 'jar'], ['cloth', 'cloth', 'yarn'], ['box', 'can', 'toy'], ['jug', 'jug', 'box']][i], '#d0c4a8', lip='#c8281e')
    with k.at(W * 0.5, 2.0): k.counter(3.0, 1.0, 0.6, '#a82018', glass=True, kind='jar'); k.register(1.0, 1.0, 0.3, '#8a6a30'); k.goods(-1.3, 0.5, 1.0, 0.5, 0.2, 'jar', 0.3)
    def ex(i, a, b, y, d):
        masks = ['#e0702a', '#4a8a3a', '#e8e4d8', '#7a3a8a', '#1a1a1a']; [(k.ball('gloss2', a + 0.5 + q * 0.6, y + 1.05, 0.15, 0.17, masks[q % 5], sy=1.25), [k.ball('gloss', a + 0.5 + q * 0.6 + e * 0.06, y + 1.1, 0.3, 0.03, '#0a0a0a', n=6) for e in (-1, 1)]) for q in range(int((b - a - 0.5) / 0.6))]; k.goods(a + 0.1, b - 0.1, y, 0.5, 0.3, 'toy', 0.4, 0.9); [k.pumpkin(a + 1.0 + q * 1.8, y, 0.45, 0.14, True) for q in range(2)]
    k.display(k.dx, None, 0.4, cloth='#c86a20', extra=ex); k.globes(5, 3, y=2.85, r=0.17, e=9, col='#fff0d0')

def fabric(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#a8845c'), ('plaster', '#dcd0d4'), ('ceil', '#ffffff'), base='#5a3a5a')
    for f in ('left', 'back'):
        with k.wall(f) as L: k.shelf(L - 0.5, 2.5, 0.34, 3, 'bolt', '#b89a78', posts=1.6)
    with k.wall('right') as L: k.shelf(L - 0.5, 2.3, 0.32, 7, 'yarn', '#c8b898', posts=0.9)
    with k.at(W * 0.42, 3.4): k.table(2.4, 1.1, 0.92, '#a8845c'); k.goods(-1.1, 0.2, 0.92, 0.3, 0.3, 'cloth', 0.3); k.box('labels', 0.3, 1.1, 0.92, 0.94, -0.45, 0.4, uv=k.label_cell('cloth')); k.box('metal', 0.5, 0.75, 0.945, 0.955, 0.0, 0.05, '#c8c8c8')
    with k.at(W * 0.72, 3.2, 90): k.gondola(2.2, 1.3, 0.34, 4, ['cloth', 'yarn', 'jar', 'yarn'], '#c8b898')
    with k.at(W * 0.42, 5.4): k.gondola(2.8, 1.25, 0.36, 2, 'bolt', '#b89a78', 'wood')
    def ex(i, a, b, y, d):
        k.box('gloss2', a + 0.3, a + 0.72, y, y + 0.06, 0.15, 0.35, '#1a1a1a'); k.box('gloss2', a + 0.6, a + 0.7, y + 0.06, y + 0.3, 0.2, 0.3, '#1a1a1a'); k.box('gloss2', a + 0.32, a + 0.7, y + 0.26, y + 0.33, 0.2, 0.3, '#1a1a1a'); k.goods(a + 0.9, b - 0.8, y, 0.5, 0.3, ['cloth', 'yarn'], 0.4); k.mannequin(b - 0.45, 0.3, None, True, y - 0.2)
        k.box('labels', a + 0.9, a + 2.0, y + 0.55, y + 1.5, 0.05, 0.08, uv=k.label_cell('cloth', 0))
    k.display(k.dx, None, 0.4, cloth='#b89a78', extra=ex); k.tubes(3, 2, e=9, col='#fff8ea')

def lodge_dark(k): moose(k)

def salon(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('whitetile', '#e0ccd0'), ('plaster', '#e0a8b8'), ('plaster', '#f4ecec'), base='#8a3a5a')
    with k.wall('right') as L:
        for i in range(3):
            a = -L / 2 + 1.5 + i * 1.7; k.box('gloss2', a - 0.6, a + 0.6, 0.78, 0.84, 0, 0.42, '#f0e8e4'); k.box('mirror', a - 0.5, a + 0.5, 1.0, 2.2, 0, 0.02, '#e8f0f0'); [k.ball('emit9', a + q * 0.56, 1.05 + j * 0.22, 0.04, 0.035, '#ffe8c8', n=8) for q in (-1, 1) for j in range(6)]; k.goods(a - 0.5, a + 0.5, 0.84, 0.3, 0.2, ['bottle', 'jug', 'jar'], 0.25)
            x, y, z = k.P(a, 0, 1.0)
            with k.at(x, y, -90 + 180): k.cyl('metal', 0, 0, 0.42, 0, 0.2, 0.05, '#c0c0c0'); k.box('gloss2', -0.26, 0.26, 0.42, 0.55, -0.25, 0.27, '#a83a6a'); k.box('gloss2', -0.24, 0.24, 0.6, 1.02, -0.3, -0.22, '#a83a6a')
    with k.wall('left') as L:
        for i in range(3): a = -L / 2 + 1.6 + i * 0.95; k.box('gloss2', a - 0.3, a + 0.3, 0.42, 0.52, 0.1, 0.62, '#4a8a8a'); k.box('gloss2', a - 0.28, a + 0.28, 0.55, 1.1, 0.05, 0.13, '#4a8a8a'); k.rod('metal', (a, 0, 0.05), (a, 1.55, 0.05), 0.02, '#c0c0c0'); k.ball('gloss2', a, 1.5, 0.3, 0.2, '#e8e4e0', sy=1.1, n=14)
        k.poster(1.4, 2.0, 0.8, 1.1, k.art('port'), frame='#8a3a5a')
    with k.at(W * 0.45, D): k.door(0, '#c87a92', trim='#f0e8e4'); k.poster(-1.6, 2.1, 0.8, 1.05, k.art('port'), frame='#8a3a5a'); k.shelf(0.01, 0.01, 0.01, 1, None) if False else None
    with k.at(W * 0.42, 3.8): k.counter(1.8, 1.0, 0.5, '#d88aa4', '#f4ecec', 'gloss2', 'plain'); k.register(-0.4, 1.0, 0.25, '#e0d8c8'); k.flowers(0.55, 1.0, 0.25, 12, 0.1, 0.35)
    k.display(k.dx, None, 0.4, cloth='#e0a8b8', extra=lambda i, a, b, y, d: (k.flowers(b - 0.4, y, 0.3), [(k.cyl('gloss2', a + 0.5 + q * 0.5, y, y + 0.1, 0.3, 0.06, None, '#e8d0b8'), k.ball('gloss2', a + 0.5 + q * 0.5, y + 0.25, 0.3, 0.09, '#e8c8a8', sy=1.25), k.ball('matte', a + 0.5 + q * 0.5, y + 0.3, 0.26, 0.125, ['#3a2010', '#c8a050', '#8a2a14'][q % 3])) for q in range(3)]) if b - a > 1.6 else None); k.tubes(2, 2, e=8, col='#fff0ea')

def western(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#8a5a34'), ('wood', '#a87442'), ('plaster', '#d8ccb0'))
    with k.wall('left') as L: k.shelf(L - 0.5, 2.4, 0.38, 6, 'boot', '#6a4220')
    with k.wall('back') as L: k.shelf(L - 3.2, 2.5, 0.38, 6, ['cloth', 'cloth', 'cloth', 'hat', 'hat', 'hat'], '#6a4220'); k.poster(0, 3.0, 3.6, 0.55, k.text([('BOOTS  -  HATS  -  JEANS', 1)], (90, 42, 24), (240, 220, 170), 'west'), 0.08)
    with k.wall('right') as L: k.shelf(L - 0.5, 2.4, 0.38, 6, ['cloth', 'cloth', 'boot', 'hat', 'hat', 'hat'], '#6a4220')
    for x, z in ((3.2, 3.2), (5.6, 3.6), (8.2, 3.2)):
        with k.at(x, z, 90): k.clothesrack(1.9)
    with k.at(W * 0.6, 5.4): k.counter(3.0, 1.0, 0.6, '#6a4220', '#2a1a10', style='board'); k.register(0.8, 1.0, 0.3)
    def ex(i, a, b, y, d):
        if i: k.cyl('wood', a + 0.9, y + 0.75 - 0.75 + 0.55 - 0.55 + 0.0, y + 0.55, 0.3, 0.3, None, '#a87a44', n=20); k.ball('gloss2', a + 0.9, y + 0.68, 0.3, 0.32, '#6a3416', sy=0.5); k.box('gloss2', a + 0.85, a + 0.95, y + 0.78, y + 0.98, 0.45, 0.55, '#5a2a10'); k.goods(a + 1.5, b - 0.1, y, 0.5, 0.4, 'boot', 0.5)
        else: k.mannequin(a + 0.5, 0.3, 4, y=y - 0.15); k.cyl('matte', a + 0.5, y + 1.66, y + 1.68, 0.3, 0.19, None, '#c8b088', n=16); k.cyl('matte', a + 0.5, y + 1.68, y + 1.8, 0.3, 0.1, 0.085, '#c8b088', n=14); k.goods(a + 1.0, b - 0.1, y, 0.5, 0.4, ['boot', 'hat'], 0.5)
    k.display(k.dx, None, 0.4, extra=ex); k.cone(W * 0.3, 2.4, 2.6); k.cone(W * 0.7, 2.4, 2.6); k.tubes(3, 2, e=6, col='#ffe8c4')

def outlet(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('concrete', '#a8a498'), ('plaster', '#b8c4c4'), ('plaster', '#e4e4da'), (1.0, '#3a5a6a'))
    for x, z in ((3.2, 3.4), (7.6, 3.8), (W - 3.2, 3.4)):   # pyramids of salmon tins
        with k.at(x, z):
            k.box('wood', -0.7, 0.7, 0, 0.5, -0.5, 0.5, '#a8845a'); c = k.label_cell('can', int(x))
            for lv in range(6): [k.cyl('labels', -0.55 + 0.11 * lv / 2 + i * 0.11, 0.5 + lv * 0.115, 0.61 + lv * 0.115, -0.33 + 0.11 * lv / 2 + j * 0.11, 0.05, uv=c, n=10) for i in range(11 - lv) for j in range(7 - lv)]
    with k.wall('back') as L: k.shelf(L - 0.6, 2.3, 0.4, 6, ['parcel', 'can', 'can', 'can', 'jar', 'parcel'], '#7a5a3a'); k.poster(0, 2.85, 5.4, 0.7, k.text([('ASHGROVE CANNERY', 1.4), ('SOCKEYE - PINK - CHUM', 0.8)], (24, 46, 66), (236, 222, 180), 'west'), 0.1)
    for f in ('left', 'right'):
        with k.wall(f) as L: k.shelf(L - 0.6, 2.0, 0.4, 5, ['parcel', 'can', 'can', 'jar', 'can'], '#7a5a3a')
    with k.at(W * 0.5, 1.9): k.counter(2.8, 1.0, 0.6, '#5a4028', '#24180e', style='board'); k.register(0.8, 1.0, 0.3); k.goods(-1.2, 0.3, 1.0, 0.5, 0.2, 'can', 0.3)
    for x in (5.4, W - 5.4):
        with k.at(x, 2.4): [k.crate(0, 0, i * 0.31, 0.62, 0.3, 0.45) for i in range(3)]
    def ex(i, a, b, y, d): [k.goods(a + 0.2 + l * 0.1, b - 0.4 - l * 0.1, y + l * 0.115, 0.42 - l * 0.02, 0.2, 'can', 0.12, 1.0) for l in range(3)]; k.crate(b - 0.5, 0.25, y + 0.0, 0.5, 0.3, 0.3)
    k.display(k.dx, None, 0.45, extra=ex); [k.cone(x, z, 2.7, 0.26, '#2a4a5a', 28) for x in (3.2, 7.6, W - 3.2) for z in (2.0, 4.6)]

def tvrepair(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('lino', '#8a7a62'), ('wood', '#a89068'), ('ceil', '#e8e4d8'))
    with k.wall('back') as L:
        for j in range(4): y = 0.3 + j * 0.62; k.box('wood', -L / 2 + 0.4, L / 2 - 1.6, y - 0.03, y, 0, 0.55, '#5a4026'); [k.tv(-L / 2 + 0.8 + i * 0.66, y, 0.27, 0.52, None if k.r.random() < 0.8 else 'static', k.r.choice(['#2c2620', '#5a3a20', '#1a1a1a', '#8a7a5a'])) for i in range(int((L - 2.2) / 0.66))]
        k.door(L / 2 - 0.8, '#5a4026')
    with k.at(W * 0.42, 4.2): k.counter(4.6, 0.98, 0.75, '#5a4026', '#2a2016', style='board'); k.box('gloss2', -1.4, -0.8, 0.98, 1.3, 0.1, 0.55, '#8a9a8a'); k.cyl('emit3', -1.25, 0.55, 0.56, 1.17, 0.08, None, '#50ff80', n=16, axis='w'); k.tv(0.4, 0.98, 0.35, 0.55, 'bars'); k.clutter(-0.6, 0.0, 0.98, 0.1, 0.6, 4); k.lamp(1.8, 0.98, 0.3, 0.5, '#3a3a3a', 6)
    with k.wall('left') as L: k.box('wood', -L / 2 + 0.4, L / 2 - 0.4, 0.95, 2.6, 0, 0.03, '#b89a6a'); [k.box('metal', u - 0.012, u + 0.012, y, y + 0.22, 0.035, 0.05, k.r.choice(['#b0b0ae', '#c8281e', '#1a1a1a'])) for u in [-L / 2 + 0.6 + i * 0.16 for i in range(int((L - 1) / 0.16))] for y in (1.2, 1.7, 2.2)]; k.shelf(L - 0.6, 0.95, 0.4, 2, ['parcel', 'box'], '#5a4026')
    with k.wall('right') as L: k.shelf(L - 0.5, 2.2, 0.45, 5, [['parcel', 'box'], 'box', 'box', ['record', 'box'], 'parcel'], '#5a4026')
    kinds = ['news', 'fish', 'static', 'bars', 'news', 'static']
    def ex(i, a, b, y, d): [k.tv(a + 0.45 + q * 0.74, y, 0.3, 0.62, kinds[(q + i * 3) % 6], ['#2c2620', '#5a3a20', '#1a1a1a'][q % 3]) for q in range(int((b - a - 0.2) / 0.74))]; [k.box('gloss2', a + 0.4 + q * 0.9, a + 0.85 + q * 0.9, y + 0.52, y + 0.78, 0.2, 0.42, k.r.choice(['#5a3a20', '#2a2a28', '#a82018'])) for q in range(int((b - a - 0.4) / 0.9))]
    k.display(k.dx, None, 0.42, extra=ex); k.tubes(2, 2, e=6, col='#f0f0e0')

def florist(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('tile', '#b8a890'), ('plaster', '#c8d4b8'), ('plaster', '#f0ece0'), base='#3a5a3a')
    with k.at(W * 0.62, D): k.box('gloss2', -1.7, 1.7, 0, 2.5, 0, 0.75, '#dcdcd4'); k.box('emit1', -1.6, 1.6, 0.35, 2.3, 0.02, 0.05, '#e8f0ec') ; k.box('gloss', -1.6, 1.6, 0.3, 2.35, 0.05, 0.6, '#8a9a94', faces='bdl'); [k.flowers(-1.35 + i * 0.45, y, 0.8, 16, 0.14, 0.5) for i in range(7) for y in (0.0,)]
    with k.at(W * 0.62, D - 0.1): [k.flowers(-1.35 + i * 0.45, 1.2, 0.72, 14, 0.13, 0.45) for i in range(7)]; k.box('gloss2', -1.6, 1.6, 1.17, 1.2, 0.5, 0.95, '#c8ccc8')
    with k.at(W * 0.6, 4.0): k.counter(2.8, 0.98, 0.65, '#4a6a4a', '#c8b48c', 'gloss2'); k.register(-0.8, 0.98, 0.3, '#c8c0a8'); k.flowers(0.6, 0.98, 0.35, 18, 0.14, 0.45)
    for f in ('left', 'right'):
        with k.wall(f) as L:
            for t, (y, w) in enumerate(((0.12, 0.85), (0.5, 0.55), (0.88, 0.25))): k.box('wood', -L / 2 + 0.6, L / 2 - 0.6, y - 0.04, y, w - 0.3, w, '#8a6a44'); [k.flowers(-L / 2 + 0.85 + i * 0.36, y, w - 0.14, 12, 0.13, 0.42) if k.r.random() < 0.75 else (k.cyl('gloss2', -L / 2 + 0.85 + i * 0.36, y, y + 0.2, w - 0.14, 0.08, 0.11, '#a85a34'), k.fern(-L / 2 + 0.85 + i * 0.36, y + 0.2, w - 0.14, 0.24, 16)) for i in range(int((L - 1.4) / 0.36))]
            for i in range(4): u = -L / 2 + 1.2 + i * 1.6; [k.ball('matte', u + 0.24 * math.cos(q), 2.2 + 0.24 * math.sin(q), 0.08, 0.07, k.r.choice(['#3a6a2c', '#8a3a1a', '#c86a20']), n=6, shade=0.4) for q in [z * 0.4 for z in range(16)]]
    for i in range(3): x = W * (0.25 + 0.25 * i); k.r.random(); (lambda a: a.__enter__() and None)(k.at(x, 2.6)); k.cyl('gloss2', 0, 2.5, 2.7, 0, 0.12, 0.17, '#a85a34'); k.fern(0, 2.7, 0, 0.45, 30); [k.rod('matte', (0.15 * math.cos(q), 2.7, 0.15 * math.sin(q)), (0, 3.6, 0), 0.004, '#c8b890', n=4) for q in (0, 2.1, 4.2)]; k.stack.pop()
    def ex(i, a, b, y, d): [k.flowers(a + 0.3 + q * 0.42, y, 0.3 + (q % 2) * 0.14, 18, 0.15, 0.48) for q in range(int((b - a - 0.3) / 0.42))]; k.pumpkin(b - 0.35, y, 0.4, 0.17)
    k.display(k.dx, None, 0.35, cloth='#4a6a4a', extra=ex); k.tubes(2, 3, e=8, col='#fff8ec')

def taxidermy(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('parquet', '#6a4a30'), ('wood', '#8a6238'), ('plaster', '#c8bca0'))
    for f in ('left', 'right', 'back'):
        with k.wall(f) as L: [k.stag(-L / 2 + 0.9 + i * 1.15, 1.85 + 0.35 * (i % 2), k.r.choice(['#7a5836', '#6a4a2c', '#8a6a48']), 1.0 + 0.2 * (i % 3 == 0), 'deer' if i % 3 != 2 else 'moose' if i % 2 else None) for i in range(int((L - 0.8) / 1.15))]
    with k.at(W * 0.24, 3.6, 25):   # standing bear
        c = '#2e1e12'; k.ball('matte', 0, 0.75, 0, 0.42, c, sy=1.3); k.ball('matte', 0, 1.35, 0.03, 0.36, c, sy=1.25); k.ball('matte', 0, 1.92, 0.1, 0.22, c); k.ball('matte', 0, 1.86, 0.3, 0.11, '#5a3c24'); [k.ball('matte', q * 0.17, 2.1, 0.06, 0.065, c, n=6) for q in (-1, 1)]; [k.rod('matte', (q * 0.32, 1.55, 0.05), (q * 0.42, 1.3, 0.42), 0.1, c, n=8) for q in (-1, 1)]; [k.rod('matte', (q * 0.2, 0.5, 0.05), (q * 0.24, 0, 0.12), 0.14, c, n=8) for q in (-1, 1)]; k.box('wood', -0.5, 0.5, -0.02, 0.06, -0.4, 0.45, '#5a3a20')
    with k.at(W * 0.62, 4.4): k.counter(3.2, 0.96, 0.75, '#5a3a20', '#2a1c10', style='board'); k.clutter(-1.4, 1.4, 0.96, 0.1, 0.6, 8); k.lamp(1.2, 0.96, 0.3, 0.5, '#3a5a3a', 7); k.ball('matte', -0.4, 1.12, 0.35, 0.15, '#8a5a2c', sy=0.9)
    def ex(i, a, b, y, d):
        for q in range(int((b - a) / 0.9)):   # birds on perches
            u = a + 0.5 + q * 0.9; k.rod('wood', (u, y, 0.3), (u + 0.05, y + 0.32, 0.3), 0.03, '#6a4a2c'); c = k.r.choice(['#3a2c20', '#8a8a84', '#6a4a2a', '#1a1a1c']); k.ball('matte', u + 0.05, y + 0.48, 0.3, 0.12, c, sy=1.4); k.ball('matte', u + 0.05, y + 0.69, 0.33, 0.075, c); k.rod('gloss2', (u + 0.05, y + 0.68, 0.39), (u + 0.05, y + 0.66, 0.46), 0.016, '#c8a030', n=5); k.rod('matte', (u + 0.05, y + 0.38, 0.24), (u + 0.02, y + 0.22, 0.14), 0.05, c)
    k.display(k.dx, None, 0.4, extra=ex); k.globes(3, 2, y=2.75, r=0.12, e=13, col='#ffcf8a')

def cannery(k):   # the canning floor of Ashgrove Cannery on the evening shift: two steel lines, a can track overhead, three retorts along the back
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('concrete', '#8e9490'), ('wood', '#b8b49c'), ('wood', '#7a6a50'), base='#4a5048')
    for f in ('back', 'left', 'right'):
        with k.wall(f) as L: k.box('gloss2', -L / 2, L / 2, 0.13, 1.35, 0, 0.02, '#5d7468'); k.box('gloss2', -L / 2, L / 2, 1.35, 1.4, 0, 0.04, '#c8c0a4')
    for i in range(1, 10): k.box('wood', i * W / 10 - 0.09, i * W / 10 + 0.09, 3.32, 3.6, -D, 0, '#5c4c36')
    for x in (W * 0.2, W * 0.4, W * 0.6, W * 0.8): [k.box('wood', x - 0.12, x + 0.12, 0, 3.4, -z - 0.12, -z + 0.12, '#6e5c42') for z in (3.9, 7.0)]
    for z, belt in ((2.4, 1), (5.5, 0)):   # the lines
        with k.at(W / 2, z):
            a, b = -W / 2 + 1.0, W / 2 - 1.6; k.box('metal', a, b, 0.84, 0.9, -0.5, 0.5, '#b8bcbc'); k.box('metal', a, b, 0.9, 0.99, 0.47, 0.5, '#a8acac'); k.box('metal', a, b, 0.9, 0.99, -0.5, -0.47, '#a8acac'); k.box('matte', a, b, 0.9, 0.915, -0.2, 0.2, '#3a4240' if belt else '#c8c4b0'); k.box('gloss2', a + 0.2, b - 0.2, 0.28, 0.32, -0.4, 0.4, '#7a8280')
            [k.box('metal', u - 0.03, u + 0.03, 0, 0.84, q * 0.42 - 0.03, q * 0.42 + 0.03, '#8a8e8e') for u in [a + 0.1 + i * (b - a - 0.2) / 9 for i in range(10)] for q in (-1, 1)]
            if belt:
                for i in range(46): u = a + 0.3 + i * (b - a - 0.6) / 46 + k.r.uniform(-0.05, 0.05); k.ball('gloss', u, 0.955, k.r.uniform(-0.12, 0.12), 0.2, k.r.choice(['#a8b4b8', '#94a2a8', '#b8b4ac', '#8898a0']), sy=0.24, n=10)
                [k.cyl('gloss2', u, 0.9, 1.12, 0.36, 0.13, 0.16, c, n=14) for u, c in ((-6.2, '#e8e4d8'), (-2.1, '#d0a020'), (2.6, '#e8e4d8'), (6.0, '#3a6a9a'))]
            else:
                [k.cyl('metal', a + 0.2 + i * 0.105, 0.915, 1.015, q * 0.12, 0.045, None, k.r.choice(['#c8b060', '#c8c8c0', '#c84a34']), n=10) for i in range(int((b - a - 0.5) / 0.105)) for q in (-1, 1) if k.r.random() < 0.93]
                k.box('gloss2', -1.1, 0.7, 0.9, 1.75, -0.44, 0.44, '#486a5e'); k.box('metal', -0.9, 0.5, 1.05, 1.5, 0.44, 0.47, '#c0c4c4'); k.cyl('metal', -0.2, 1.75, 2.1, 0, 0.26, 0.14, '#a8acac', n=18); k.cyl('gloss2', 0.9, 1.0, 1.5, 0.2, 0.17, None, '#8a2a20', n=16); k.box('emit3', 0.42, 0.52, 1.56, 1.64, 0.44, 0.47, '#ff5030')
    with k.at(0, 4.3):   # the can track
        for y, q in ((2.62, 0), (2.62, 0.1), (2.74, 0), (2.74, 0.1)): k.rod('metal', (0.6, y, q), (W - 1.4, y - 0.35, q), 0.011, '#b8bcbc')
        [k.cyl('metal', 0.8 + i * 0.135, 2.625 - 0.35 * (0.2 + i * 0.135) / (W - 2) + 0.0, 2.73 - 0.35 * (0.2 + i * 0.135) / (W - 2), 0.05, 0.05, None, '#c8c8c0' if i % 7 else '#c8b060', n=10) for i in range(int((W - 2.4) / 0.135))]
        [k.rod('metal', (u, 2.72 - 0.35 * u / W, 0.05), (u, 3.4, 0.05), 0.01, '#888888') for u in (2.5, 6.5, 10.5, 14.5)]
    with k.wall('back') as L:   # the retorts: pressure cookers a man can walk into
        for i, u in enumerate((-5.6, -2.4, 0.8)):
            k.cyl('gloss2', u, 0.25, 2.05, 0.95, 0.86, None, '#6a706c', n=28); k.ball('gloss2', u, 2.05, 0.95, 0.86, '#6a706c', sy=0.34, n=18); [k.cyl('metal', u, y, y + 0.08, 0.95, 0.9, None, '#9a9e9a', n=28) for y in (0.32, 1.16, 1.96)]; k.cyl('metal', u, 2.3, 3.6, 0.95, 0.07, None, '#a87a50', n=12); k.cyl('metal', u + 0.42, 1.5, 1.55, 1.72, 0.1, None, '#e8e8e0', n=16, axis='w'); k.cyl('gloss2', u, 1.75, 1.8, 1.25, 0.24, None, '#a83020', n=18, axis='w'); k.poster(u - 0.4, 1.3, 0.5, 0.34, k.text([('No. ' + str(i + 1), 1)], (226, 218, 190), (40, 40, 40), 'block'), 1.79)
        k.cyl('metal', 3.05, -8.0, 3.4, 0.4, 0.06, None, '#b8b4a4', n=12, axis='u')
        k.poster(4.6, 2.35, 2.5, 0.95, k.text([('SAFETY FIRST', 1.5), ('41 DAYS WITHOUT AN ACCIDENT', 0.8)], (34, 92, 60), (240, 236, 220)), 0.04); k.door(7.6, '#5a6a60', sign=None)
        for j in range(4): [k.box('matte', 3.1 + i * 0.46, 3.52 + i * 0.46, 0.14 + j * 0.31, 0.43 + j * 0.31, 0.15, 0.6, k.r.choice(['#b08a58', '#a88250', '#b89464'])) for i in range(7) if k.r.random() < 0.94]
    with k.wall('left') as L:   # oilskins and boots by the door
        k.box('wood', -2.6, 2.6, 1.72, 1.82, 0, 0.05, '#6a5a40')
        for i in range(9): u = -2.4 + i * 0.6; c = k.r.choice(['#d8a81c', '#c89a18', '#d06a20', '#3a5a44']); k.box('gloss2', u - 0.2, u + 0.2, 0.72, 1.72, 0.05, 0.15, c); k.box('gloss2', u - 0.27, u - 0.2, 0.95, 1.6, 0.05, 0.13, c, shade=0.1); [k.cyl('gloss2', u + q * 0.1, 0, 0.36, 0.22, 0.055, 0.065, '#2a2c28', n=10) for q in (-1, 1)]
    with k.wall('right') as L: k.shelf(L * 0.7, 2.2, 0.5, 4, ['can', 'parcel', 'can', 'parcel'], '#7a7c78', 'gloss2'); k.poster(L * 0.42, 1.9, 0.7, 0.9, k.text([('WASH', 1.4), ('YOUR', 1), ('HANDS', 1.4)], (240, 236, 222), (160, 30, 24)), 0.04)
    for x, z, c in ((2.2, 1.1, '#7a94a0'), (3.7, 1.0, '#a87a50'), (W - 2.6, 1.1, '#7a94a0'), (W * 0.55, 1.0, '#7a94a0')):
        with k.at(x, z, k.r.uniform(-8, 8)): k.box('gloss2', -0.6, 0.6, 0.1, 0.72, -0.45, 0.45, c); k.box('gloss2', -0.64, 0.64, 0.66, 0.74, -0.49, 0.49, c); k.box('gloss', -0.55, 0.55, 0.7, 0.75, -0.4, 0.4, '#aebcc2')
    for i in range(6): [k.cone((i + 0.5) * W / 6, z, y=2.42, r=0.27, col='#26403a', e=34, lc='#ffd8a0') for z in (2.4, 5.5)]
    k.tubes(4, 1, L=1.4, e=6, col='#e8f4ee', y=3.25, z0=7.2)

def firehouse(k):
    W, D = k.W, k.D; k.shell(W, 3.6, D, ('concrete', '#a8a8a4'), ('plaster', '#c8c4b4'), ('plaster', '#dcd8cc'), (1.2, '#a82018'), base='#2a2a2a')
    for x in (W * 0.27, W * 0.73):
        with k.at(x, 5.4):   # engine, nose to the street
            r = '#b01c16'; k.box('gloss', -1.2, 1.2, 0.55, 1.3, -3.4, 0.4, r); k.box('gloss', -1.15, 1.15, 1.3, 2.35, -2.2, 0.25, r); k.box('gloss', -1.02, 1.02, 1.42, 2.15, 0.25, 0.27, '#1c2428'); k.box('metal', -1.25, 1.25, 0.42, 0.62, 0.4, 0.62, '#d0d0cc'); k.box('gloss', -0.62, 0.62, 0.72, 1.22, 0.4, 0.44, '#c8c8c4'); [k.box('gloss2', -0.6, 0.6, 0.76 + i * 0.055, 0.79 + i * 0.055, 0.44, 0.46, '#2a2a2a') for i in range(8)]
            for q in (-1, 1): k.cyl('metal', q * 0.9, 0.4, 0.45, 0.95, 0.15, None, '#d8d8d4', n=18, axis='w'); k.cyl('emit1', q * 0.9, 0.45, 0.46, 0.95, 0.12, None, '#f0ecd8', n=18, axis='w'); k.cyl('gloss', 0.5, q * 1.02 - 0.12, q * 1.02 + 0.12, -0.4, 0.5, None, '#141414', n=22, axis='u'); k.ball('gloss', q * 0.8, 2.45, -0.3, 0.13, '#d82018')
            k.box('metal', -0.9, 0.9, 2.35, 2.55, -0.5, -0.1, '#c8c8c4'); k.poster(0, 1.36, 1.5, 0.16, k.text([('ALRGAR V.F.D. ' + ('1' if x < W / 2 else '2'), 1)], (176, 28, 22), (240, 200, 90), 'serif'), 0.41)
    with k.wall('left') as L: [(k.rod('metal', (-L / 2 + 0.8 + i * 0.7, 1.9, 0.05), (-L / 2 + 0.8 + i * 0.7, 1.9, 0.15), 0.01, '#8a8a88'), k.box('matte', -L / 2 + 0.58 + i * 0.7, -L / 2 + 1.02 + i * 0.7, 0.85, 1.85, 0.05, 0.2, '#2a2a24'), k.box('gloss2', -L / 2 + 0.58 + i * 0.7, -L / 2 + 1.02 + i * 0.7, 1.05, 1.12, 0.2, 0.21, '#e0d020'), k.ball('gloss', -L / 2 + 0.8 + i * 0.7, 2.1, 0.17, 0.15, '#d8b820' if i % 3 else '#b01c16', sy=0.8)) for i in range(int((L - 1) / 0.7))]
    with k.wall('right') as L: k.shelf(L * 0.6, 1.9, 0.5, 4, 'parcel', '#7a7c78', 'gloss2'); [k.cyl('matte', L * 0.38, 0.02, 0.16, 1.0 + q * 0.62, 0.27, None, '#c8b890', n=22, axis='w') for q in range(2)]
    k.tubes(4, 3, e=8, along='z')

def gasstore(k):
    W, D = k.W, k.D; k.shell(W, 3.2, D, ('lino', '#a89c84'), ('plaster', '#d0c8b0'), ('ceil', '#ffffff'), base='#a82018')
    with k.at(W * 0.25, 1.9, 90): k.counter(2.2, 1.0, 0.6, '#7a4a2a', '#2a1c12'); k.register(-0.4, 1.0, 0.3); k.goods(0.1, 1.0, 1.0, 0.5, 0.2, 'box', 0.25)
    with k.wall('back') as L:   # the beer and pop coolers
        k.box('gloss2', -L / 2 + 0.4, L / 2 - 0.4, 1.98, 2.35, 0, 0.72, '#c8281e'); k.box('gloss2', -L / 2 + 0.4, L / 2 - 0.4, 0, 0.22, 0, 0.72, '#2a2a2a'); k.box('gloss2', -L / 2 + 0.4, L / 2 - 0.4, 0.22, 1.98, 0, 0.1, '#e8ecec'); k.poster(0, 2.16, 2.6, 0.26, k.text([('COLD BEER  -  POP  -  ICE', 1)], (200, 40, 30), (250, 246, 230)), 0.73, glow=2)
        for u in [-L / 2 + 0.44 + i * 0.78 for i in range(int((L - 1) / 0.78))]:
            [k.box('gloss2', u, u + 0.72, 0.3 + j * 0.42, 0.32 + j * 0.42, 0.1, 0.55, '#d8dcdc') for j in range(4)]; [k.goods(u + 0.03, u + 0.7, 0.32 + j * 0.42, 0.5, 0.1, ['bottle', 'can'], 0.34, 1.0) for j in range(4)]; k.box('metal', u + 0.72, u + 0.78, 0.22, 1.98, 0.6, 0.72, '#c0c0bc'); k.box('metal', u + 0.05, u + 0.07, 0.8, 1.4, 0.72, 0.76, '#c0c0bc'); k.box('emit9', u + 0.71, u + 0.725, 0.3, 1.9, 0.5, 0.58, '#e8f4ff')
    for x in (W * 0.52, W * 0.76):
        with k.at(x, 2.6, 90): k.gondola(2.0, 1.3, 0.34, 4, [['box', 'jug'], 'box', 'can', 'box'], '#c8c4b8', lip='#c8281e')
    with k.wall('left') as L: k.shelf(L - 1.0, 2.0, 0.3, 5, ['jug', 'jug', 'box', 'box', 'jar'], '#c8c4b8', 'gloss2')
    with k.wall('right') as L: [k.goods(-0.9, 0.9, 0.5 + j * 0.32, 0.2, 0.1, 'mag', 0.3) for j in range(5)]; k.poster(-1.6, 1.8, 0.7, 0.9, k.text([('LOTTO', 1.6), ('$4,000,000', 1)], (232, 190, 30), (170, 20, 20)))
    k.tubes(2, 2, e=10)

def classroom(k):
    W, D = k.W, k.D; k.shell(W, 3.2, D, ('lino', '#b0a488'), ('plaster', '#d8d4b8'), ('ceil', '#ffffff'), base='#3a4a3a')
    with k.wall('left') as L: k.box('gloss2', -2.3, 2.3, 0.95, 2.25, 0, 0.03, '#2a4a3a'); k.box('wood', -2.4, 2.4, 0.88, 0.95, 0, 0.1, '#a87c48'); k.box('wood', -2.4, 2.4, 2.25, 2.32, 0, 0.05, '#a87c48'); k.poster(-0.6, 1.7, 2.4, 0.5, k.text([('Ferry of 1959 - read ch. 6', 1)], (42, 74, 58), (232, 232, 220), 'script'), 0.035); k.poster(0, 2.6, 4.6, 0.26, k.text([('Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm', 1)], (40, 70, 50), (240, 240, 230), 'serif'), 0.03)
    for x in [1.9 + i * 1.15 for i in range(int((W - 2.6) / 1.15))]:
        for z in (1.3, 2.7, 4.1):
            with k.at(x, z, -90): k.table(0.62, 0.46, 0.7, '#b88a54', legs=0.03); k.model('chair.shell-stacking', 0, -0.42, 180, k=0.88)
    with k.wall('back') as L: k.shelf(L * 0.5, 1.2, 0.34, 3, ['book', 'book', 'toy'], '#a87c48'); [k.poster(-L / 2 + 0.8 + i * 0.62, 1.95 + 0.14 * (i % 2), 0.46, 0.36, (lambda g, im, w, h: (g.rectangle((0, 0, w, h), fill=(244, 240, 226)), g.ellipse((w * .2, h * .2, w * .8, h * .9), fill=(224, 112, 30)), g.polygon([(w * .35, h * .5), (w * .45, h * .5), (w * .4, h * .38)], fill=(20, 20, 20)), g.polygon([(w * .55, h * .5), (w * .65, h * .5), (w * .6, h * .38)], fill=(20, 20, 20)))) if i % 2 else k.art()) for i in range(int((L - 1) / 0.62))]
    k.tubes(3, 2, e=9)

# ---------------------------------------------------------------- homes (4.4 x 2.5 x 4 m unless noted)
def _home(k, floor, wall, ceil=('plaster', '#f0ebdf'), base='#e4dcc8', **a): k.shell(k.W, 2.5, k.D, floor, wall, ceil, base=base, **a)
def living1(k):
    _home(k, ('carpet', '#a08058'), ('paper', '#d8c090'))
    with k.at(k.W * 0.42, k.D - 0.55): k.model('sofa.three-seat'); k.model('decor.pillows', 0.5, 0.02, 0, 0.42, 0.8)
    with k.at(k.W * 0.42, k.D): k.poster(0, 1.65, 1.1, 0.7, k.art('fir'), frame='#a8842e')
    with k.at(k.W * 0.42, k.D - 1.75, 90): k.model('table.coffee-rect'); k.goods(-0.3, 0.3, 0.4, 0.1, 0.2, 'mag', 0.03)
    with k.at(k.W - 0.55, k.D - 0.5): k.model('table.side-low'); k.lamp(0, 0.55, 0, 0.55, '#f0d8a0', 9, '#8a5a30')
    with k.at(k.W - 0.6, 1.5, -90): k.box('wood', -0.5, 0.5, 0, 0.5, -0.25, 0.3, '#6a4426'); k.tv(0, 0.5, 0, 0.62, 'news', '#3a2a1c', True)
    with k.at(0.6, 1.4, 60): k.model('chair.arm-classic')
    with k.wall('left'): k.poster(0.4, 1.6, 0.5, 0.65, k.art('port'), frame='#4a3018'); k.poster(-0.3, 1.6, 0.5, 0.65, k.art('port'), frame='#4a3018')
def living2(k):
    _home(k, ('parquet', '#b08458'), ('plaster', '#b8c0a0'))
    with k.at(0.55, 2.2, 90): k.model('sofa.two-seat')
    with k.wall('back') as L: k.shelf(1.7, 2.0, 0.3, 6, 'book', '#6a4628', posts=0.85); k.poster(1.5, 1.6, 0.8, 0.6, k.art('sea'), frame='#5a3a20')
    with k.at(k.W * 0.8, k.D - 0.6): k.floorlamp(0, 0, '#f4dca8', 10)
    with k.at(k.W * 0.78, 2.6, -40): k.model('chair.lounge-midcentury')
    with k.at(k.W * 0.42, 2.1): k.model('table.coffee-round'); k.model('decor.books', 0, 0, 0, 0.49, 0.8); k.model('decor.vase-ceramic', 0.25, 0.1, 0, 0.49, 0.8)
    with k.at(k.W - 0.4, 1.0): k.model('plant.floor-02')
def living3(k):   # dad's den: panelling, a stag, the ball game
    _home(k, ('carpet', '#6a4a30'), ('wood', '#8a5c30'), ('ceil', '#e8e0cc'), base='#3a2414')
    with k.at(k.W / 2, k.D): k.box('brick', -0.9, 0.9, 0, 1.3, 0, 0.35, '#c87a5a'); k.box('matte', -0.45, 0.45, 0.1, 0.75, 0.35, 0.355, '#0a0806'); [k.ball('emit9', k.r.uniform(-0.3, 0.3), 0.18 + k.r.random() * 0.12, 0.38, 0.05, '#ff7a20', n=6) for _ in range(9)]; k.box('wood', -1.05, 1.05, 1.3, 1.38, 0, 0.42, '#4a2c16'); k.clock(0, 1.75, 0.15); k.goods(-0.95, -0.4, 1.38, 0.3, 0.2, 'jar', 0.3); k.goods(0.45, 0.95, 1.38, 0.3, 0.2, 'book', 0.3)
    with k.at(0.7, 2.1, 55): k.model('chair.arm-classic')
    with k.at(k.W - 0.7, 2.2, -55): k.model('chair.arm-classic')
    with k.at(k.W - 0.4, 3.3): k.floorlamp(0, 0, '#e8b870', 9)
    with k.wall('left'): k.poster(0, 1.6, 0.9, 0.65, k.art('sea'), frame='#2a1a0e')
def dining(k):
    _home(k, ('parquet', '#a87848'), ('paper2', '#c8a8a0'))
    with k.at(k.W / 2, 2.2): k.table(1.7, 0.95, 0.75, '#6a4020'); [k.model('chair.dining', u, w, t) for u, w, t in ((-0.45, 0.72, 0), (0.45, 0.75, 0), (-0.45, -0.72, 180), (0.45, -0.72, 180))]; k.flowers(0, 0.75, 0, 12, 0.1, 0.32); [k.cyl('gloss', a, 0.75, 0.765, b, 0.13, None, '#e8e4dc', n=16) for a in (-0.5, 0.5) for b in (-0.3, 0.3)]
    k.cone(k.W / 2, 2.2, 1.65, 0.25, '#c8a060', 26)
    with k.wall('back') as L: k.box('wood', -0.8, 0.8, 0, 0.9, 0, 0.45, '#5a361c'); k.shelf(1.6, 2.1, 0.3, 5, [None, None, 'jar', 'jar', 'jar'], '#5a361c'); k.door(1.6, '#e8e0cc')
def kitchen1(k):
    _home(k, ('lino', '#c8b890'), ('plaster', '#e0d090'))
    with k.wall('back') as L:
        k.box('gloss2', -L / 2, 0.9, 0, 0.88, 0, 0.6, '#d8d0b8'); k.box('gloss', -L / 2, 0.92, 0.88, 0.92, 0, 0.63, '#a84a2a'); k.box('gloss2', -L / 2, 0.9, 1.45, 2.2, 0, 0.33, '#d8d0b8'); [k.box('gloss2', -L / 2 + 0.05 + i * 0.5, -L / 2 + 0.5 + i * 0.5, y0, y1, w, w + 0.012, '#e4dcc6') for i in range(6) for y0, y1, w in ((0.14, 0.82, 0.6), (1.5, 2.15, 0.33))]; k.goods(-L / 2 + 0.2, 0.7, 0.92, 0.4, 0.2, ['jar', 'box'], 0.35, 0.6); k.box('gloss2', 1.1, 1.85, 0, 1.75, 0, 0.68, '#e8e4d8'); k.box('metal', 1.16, 1.19, 0.8, 1.6, 0.68, 0.72, '#c0c0bc'); [k.box('matte', 1.3 + 0.17 * i, 1.42 + 0.17 * i, 1.2 + 0.1 * (i % 2), 1.36 + 0.1 * (i % 2), 0.68, 0.684, k.r.choice(['#e8c040', '#e06a50', '#6a9ad0', '#ffffff'])) for i in range(3)]
    with k.at(1.2, 1.9): k.table(1.1, 0.75, 0.75, '#d8d4c8'); k.model('chair.dining', -0.2, 0.62, 0); k.model('chair.dining', 0.2, -0.62, 180); k.cyl('gloss', 0.2, 0.75, 0.85, 0.1, 0.04, None, '#c8281e')
    with k.at(k.W - 0.35, 2.0, -90): k.box('gloss2', -0.38, 0.38, 0, 0.92, -0.3, 0.33, '#e8e4d8'); k.box('gloss', -0.28, 0.28, 0.3, 0.66, 0.33, 0.34, '#16181a'); k.rod('metal', (-0.28, 0.74, 0.37), (0.28, 0.74, 0.37), 0.012, '#c0c0bc'); [k.cyl('gloss', q * 0.14, 0.33, 0.36, 0.84, 0.025, None, '#1a1a1a', n=10, axis='w') for q in (-2, -1, 1, 2)]; k.box('gloss2', -0.38, 0.38, 0.92, 1.12, -0.33, -0.28, '#d8d4c8'); [k.cyl('gloss', a, 0.92, 0.93, b, 0.09, None, '#1a1a1a', n=14) for a in (-0.18, 0.18) for b in (-0.12, 0.14)]; k.cyl('metal', -0.18, 0.93, 1.1, 0.14, 0.09, None, '#a82a20')
    k.tube(k.W / 2, 2.2, 1.0, e=12, col='#fff4d8')
def kitchen2(k):
    _home(k, ('whitetile', '#a8b8a8'), ('paper3', '#c8d0a8'))
    with k.wall('left') as L: k.box('wood', -L / 2, L / 2 - 0.9, 0, 0.88, 0, 0.6, '#8a5a30'); k.box('gloss', -L / 2, L / 2 - 0.88, 0.88, 0.92, 0, 0.63, '#d8ccb0'); k.box('wood', -L / 2, L / 2 - 0.9, 1.45, 2.2, 0, 0.33, '#8a5a30'); k.goods(-L / 2 + 0.2, L / 2 - 1.2, 0.92, 0.4, 0.2, ['jar', 'box', 'jug'], 0.35, 0.6); k.box('gloss2', L / 2 - 0.85, L / 2 - 0.1, 0, 1.75, 0, 0.68, '#c8b060')
    with k.wall('back') as L: k.door(0.9, '#e4dcc8'); k.clock(-0.3, 1.95, 0.14); k.poster(-1.0, 1.55, 0.5, 0.7, k.art('land'))
    with k.at(k.W * 0.66, 2.0): k.model('table.cafe-round'); k.model('chair.dining', 0, 0.68, 0); k.model('chair.dining', 0, -0.68, 180); k.flowers(0, 0.75, 0, 10, 0.08, 0.28)
    k.cone(k.W * 0.66, 2.0, 1.75, 0.24, '#d8c060', 24)
def _bed(k, x, z, turn, w=1.4, cloth=None, head='#6a4426'):
    with k.at(x, z, turn): k.box('wood', -w / 2 - 0.04, w / 2 + 0.04, 0, 1.0, 0, 0.06, head); k.box('matte', -w / 2, w / 2, 0.12, 0.5, 0.06, 2.0, '#d8d0c0'); [k.box('wood', q * (w / 2 - 0.08) - 0.03, q * (w / 2 - 0.08) + 0.03, 0, 0.14, 1.9, 1.96, head) for q in (-1, 1)]; c = k.label_cell('cloth', cloth); k.box('labels', -w / 2 - 0.03, w / 2 + 0.03, 0.1, 0.56, 0.55, 2.04, uv=c, faces='flr'); k.quad('labels', [(-w / 2 - 0.03, 0.56, 2.04), (w / 2 + 0.03, 0.56, 2.04), (w / 2 + 0.03, 0.56, 0.55), (-w / 2 - 0.03, 0.56, 0.55)], (1, 1, 1), [(c[0], c[1]), (c[2], c[1]), (c[2], c[3]), (c[0], c[3])]); [k.ball('matte', q * w * 0.24, 0.58, 0.3, w * 0.2, '#ece6da', sy=0.4) for q in (-1, 1)]
def bed1(k):
    _home(k, ('carpet', '#9a8a80'), ('paper3', '#a8b8c8')); _bed(k, k.W * 0.42, k.D, 0, 1.5, 3)
    for u in (k.W * 0.42 - 1.05, k.W * 0.42 + 1.05):
        with k.at(u, k.D - 0.25): k.model('table.side-low'); k.lamp(0, 0.55, 0, 0.45, '#f0d8b0', 9)
    with k.wall('right') as L: k.box('wood', -0.4, 0.9, 0, 0.9, 0, 0.45, '#6a4426'); [k.box('wood', -0.36, 0.86, 0.08 + i * 0.27, 0.32 + i * 0.27, 0.45, 0.465, '#7a5230') for i in range(3)]; k.box('mirror', 0.0, 0.55, 1.05, 1.75, 0, 0.03, '#d8e0e0')
    with k.wall('back'): k.poster(-0.35, 1.7, 0.9, 0.6, k.art('land'), frame='#6a4426')
def bed2(k):
    _home(k, ('parquet', '#b89068'), ('plaster', '#d8b8a8')); _bed(k, k.W, 2.3, -90, 1.2, 12, '#e8e0d0')
    with k.wall('back') as L: k.box('gloss2', -1.4, -0.2, 0, 2.1, 0, 0.55, '#e0d8c4'); k.box('gloss2', -1.36, -0.82, 0.1, 2.0, 0.55, 0.565, '#e8e2d0'); k.box('gloss2', -0.78, -0.24, 0.1, 2.0, 0.55, 0.565, '#e8e2d0'); k.poster(0.9, 1.65, 0.7, 0.5, k.art('sea'), frame='#ffffff')
    with k.at(k.W - 0.4, 3.4): k.model('table.side-tall'); k.lamp(0, 0.76, 0, 0.42, '#f4c8a0', 9)
    with k.at(0.7, 1.4, 50): k.model('chair.dining')
def kid(k):
    _home(k, ('carpet', '#3a5a8a'), ('plaster', '#a8c0d0')); _bed(k, 0, 2.3, 90, 1.0, 20, '#a83a2a')
    with k.wall('back') as L: k.shelf(1.5, 1.5, 0.3, 4, ['toy', 'toy', 'book', 'toy'], '#e0d8c4', 'gloss2'); [k.poster(u, 1.75, 0.6, 0.85, k.movie()) for u in (1.2, 1.9)]
    with k.wall('right') as L: k.box('gloss2', -0.7, 0.7, 0.68, 0.72, 0, 0.55, '#c8a878'); k.tv(0.2, 0.72, 0.28, 0.45, 'static'); [k.poster(-0.9 + i * 0.75, 1.65, 0.55, 0.75, k.text([(['MOTHMAN', 'BIGFOOT', 'UFO'][i], 1), ('IS REAL', 0.7)], [(30, 20, 50), (30, 50, 34), (14, 26, 60)][i], (236, 220, 90), 'west')) for i in range(3)]; k.lamp(-0.5, 0.72, 0.25, 0.4, '#e8a040', 8, '#c8281e')
    with k.at(k.W * 0.55, 1.6): [k.ball('gloss', k.r.uniform(-0.6, 0.6), 0.09, k.r.uniform(-0.5, 0.5), 0.09, c) for c in ('#c8281e', '#e0b020')]; k.goods(-0.5, 0.6, 0, 0.3, 0.2, 'toy', 0.3)
def stairs(k):
    _home(k, ('parquet', '#8a5a34'), ('paper2', '#c8b088'), wains=(0.9, '#e0d8c4'))
    with k.at(k.W * 0.68, k.D): [k.box('wood', -0.55, 0.55, 0, 0.19 * (i + 1), 2.4 - 0.27 * i, 2.67 - 0.27 * i, '#7a4e2a') for i in range(9)]; [k.rod('gloss2', (-0.55, 0.19 * (i + 1), 2.53 - 0.27 * i), (-0.55, 0.19 * (i + 1) + 0.85, 2.53 - 0.27 * i), 0.018, '#e8e0cc') for i in range(9)]; k.rod('wood', (-0.55, 1.08, 2.6), (-0.55, 2.6, 0.45), 0.035, '#5a361c')
    with k.at(k.W * 0.2, k.D): k.door(0, '#6a4426'); 
    with k.wall('left'): k.box('wood', -0.8, 0.6, 1.62, 1.7, 0, 0.04, '#5a361c'); [k.box('labels', -0.7 + i * 0.32, -0.45 + i * 0.32, 0.8, 1.62, 0.04, 0.16, uv=k.label_cell('cloth')) for i in range(4)]
    k.globe(k.W * 0.36, 2.0, 2.05, 0.13, 14, '#ffd8a0')
def study(k):
    _home(k, ('parquet', '#8a6038'), ('plaster', '#8a9a80'))
    with k.wall('back') as L: k.shelf(L - 0.6, 2.2, 0.3, 6, 'book', '#5a3a20', posts=0.95)
    with k.at(k.W * 0.55, 2.0): k.desk(1.6, 0.8, '#5a361c', 'type')
    with k.wall('left'): k.poster(0, 1.55, 1.0, 0.75, k.art('land'), frame='#a8842e')
    with k.at(k.W - 0.4, 3.0): k.floorlamp(0, 0, '#e8d0a0', 8)
def attic(k):
    _home(k, ('parquet', '#6a5038'), ('wood', '#8a7050'))
    with k.at(k.W * 0.35, k.D - 0.6): [k.box('matte', u, u + 0.5, y, y + 0.36, 0, 0.42, '#a07c50', shade=0.3) for u, y in ((-1.0, 0), (-0.45, 0), (0.15, 0), (-0.8, 0.37), (-0.2, 0.37), (-0.5, 0.74))]
    with k.at(k.W * 0.75, 2.6, -20): k.model('chair.dining'); k.box('wood', 0.5, 1.2, 0, 0.45, -0.5, 0.0, '#5a3a20')
    with k.at(k.W * 0.3, 1.6): k.mannequin(0, 0)
    k.rod('matte', (k.W / 2, 2.5, -2), (k.W / 2, 2.15, -2), 0.006, '#1a1a1a'); 
    with k.at(k.W / 2, 2.0): k.ball('emit60', 0, 2.1, 0, 0.045, '#ffca80')
def motel(k):
    _home(k, ('carpet', '#7a4a30'), ('wood', '#9a7040'), ('ceil', '#f0e8d4'), base='#3a2414'); _bed(k, k.W * 0.35, k.D, 0, 1.4, 7); _bed(k, k.W * 0.35 + 1.75, k.D, 0, 1.1, 7) if k.W > 4.2 else None
    with k.at(k.W * 0.35 + 0.98, k.D - 0.25): k.box('wood', -0.22, 0.22, 0, 0.55, -0.2, 0.22, '#6a4426'); k.lamp(0, 0.55, 0, 0.55, '#f0d0a0', 9, '#3a6a6a')
    with k.wall('back'): k.poster(-0.6, 1.7, 0.9, 0.55, k.art('sea'), frame='#8a6a30')
    with k.wall('left'): k.box('wood', -0.6, 0.6, 0, 0.75, 0, 0.45, '#6a4426'); k.tv(0, 0.75, 0.25, 0.5, None)
def bath(k):
    _home(k, ('whitetile', '#b8c8c8'), ('whitetile', '#d8e0dc'))
    with k.wall('back'): k.curtain(-1.4, 0.4, 0.4, 2.1, 0.6, '#d8c8a0', amp=0.03); k.box('gloss', -1.5, 0.5, 0, 0.5, 0, 0.7, '#f0f0ea')
    with k.wall('right'): k.box('gloss2', -0.4, 0.5, 0, 0.8, 0, 0.46, '#b8a888'); k.box('gloss', -0.45, 0.55, 0.8, 0.86, 0, 0.52, '#f0ece2'); k.box('gloss2', -1.35, -0.95, 0.4, 0.8, 0, 0.2, '#f0f0ea'); k.cyl('gloss', -1.15, 0.0, 0.42, 0.42, 0.13, 0.2, '#f0f0ea'); [k.box('gloss2', a, a + 0.42, 0.08, 0.74, 0.46, 0.475, '#c8b898') for a in (-0.38, 0.06)]; k.box('mirror', -0.3, 0.4, 1.2, 1.9, 0, 0.03, '#e8f0f0'); k.box('emit20', -0.2, 0.3, 1.96, 2.02, 0.03, 0.1, '#fff0d8')

SHOPS = {   # key: (fn, w, depth, door x, front)
    'mercantile': (mercantile, 14, 8, 0, 'recess'), 'radio': (radio, 10, 7, -2.9, 'flush'), 'sheriff': (sheriff, 16, 8, 0, 'civic'), 'library': (library, 18, 8, 0, 'civic'), 'video': (video, 11, 8, 0, 'recess'), 'barber': (barber, 7, 7, 1.9, 'flush'), 'herald': (herald, 12, 8, -3.6, 'recess'),
    'hardware': (hardware, 16, 8, 0, 'recess'), 'pawn': (pawn, 8, 7, 2.3, 'flush'), 'bank': (bank, 14, 8, 0, 'civic'), 'donuts': (donuts, 10, 7, -2.9, 'recess'), 'bar': (bar, 12, 8, 0, 'flush'), 'cinema': (cinema, 18, 8, 0, 'cinema'), 'laundry': (laundry, 10, 7, 0, 'flush'), 'timber': (timber, 14, 8, 0, 'flush'),
    'pharmacy': (pharmacy, 12, 8, 0, 'recess'), 'bait': (bait, 9, 7, 0, 'flush'), 'thrift': (thrift, 12, 7, 0, 'recess'), 'realty': (realty, 10, 7, -2.9, 'recess'), 'pizza': (pizza, 10, 8, 0, 'flush'), 'depot': (depot, 12, 7, 0, 'flush'), 'post': (post, 14, 7, 0, 'civic'), 'autoparts': (autoparts, 14, 7, 0, 'flush'),
    'grange': (hall, 20, 9, 0, 'civic'), 'optician': (optician, 8, 6, -2.2, 'flush'), 'cascade': (cascade, 10, 7, 2.9, 'flush'), 'sporting': (sporting, 14, 8, 0, 'recess'), 'dime': (dime, 16, 8, 0, 'recess'), 'fabric': (fabric, 10, 7, 0, 'recess'), 'mutual': (mutual, 9, 7, -2.5, 'flush'), 'moose': (moose, 16, 9, 0, 'civic'),
    'salon': (salon, 8, 7, -2.1, 'flush'), 'western': (western, 12, 7, 0, 'recess'), 'outlet': (outlet, 16, 8, 0, 'flush'), 'tvrepair': (tvrepair, 10, 7, 0, 'recess'), 'florist': (florist, 9, 7, -2.4, 'recess'), 'taxidermy': (taxidermy, 10, 7, 0, 'flush'), 'firehouse': (firehouse, 18, 9, 0, 'fire'),
    'gasstore': (gasstore, 6.7, 5, 0, 'none'), 'classroom': (classroom, 9.7, 6, 0, 'none'),
    'cannery': (cannery, 20, 9, 0, 'mill')}   # the last one sits in the free cells behind the homes
HOMES = {n: (f, 4.4, 4.0) for n, f in dict(living1=living1, living2=living2, living3=living3, dining=dining, kitchen1=kitchen1, kitchen2=kitchen2, bed1=bed1, bed2=bed2, kid=kid, stairs=stairs, study=study, attic=attic, motel=motel, bath=bath).items()}

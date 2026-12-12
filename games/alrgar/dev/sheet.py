import sys, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
names = sys.argv[3].split(',') if len(sys.argv) > 3 else sorted(f[:-4] for f in os.listdir(src) if f.endswith('.png'))
os.makedirs(out, exist_ok=True)
W, H = 640, 400
for k in range(0, len(names), 4):
    sheet = Image.new('RGB', (W * 2, H * 2), (0, 0, 0))
    for j, n in enumerate(names[k:k + 4]):
        im = Image.open(os.path.join(src, n + '.png')).convert('RGB').resize((W, H))
        d = ImageDraw.Draw(im); d.rectangle([0, 0, 8 * len(n) + 8, 16], fill=(0, 0, 0)); d.text((4, 2), n, fill=(255, 255, 0))
        sheet.paste(im, ((j % 2) * W, (j // 2) * H))
    p = os.path.join(out, f'sheet_{k // 4:02d}.png'); sheet.save(p); print(p, names[k:k + 4])

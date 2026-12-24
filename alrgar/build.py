#!/usr/bin/env python3
"""Same as build.sh, for machines without a POSIX shell: concatenates src/ORDER into dist/alrgar.html."""
import base64
from pathlib import Path
root = Path(__file__).resolve().parent
names = [l.strip() for l in (root / 'src' / 'ORDER').read_text().splitlines() if l.strip() and not l.startswith('#')]
def assets():
    for d in ('tex', 'rooms', 'people', 'ink', 'snd', 'voice'):
        for f in sorted((root / 'assets' / d).glob('*')):
            if f.is_file():
                yield f'<script type="text/plain" data-asset="{d}/{f.stem}">{base64.b64encode(f.read_bytes()).decode()}</script>\n'
(root / 'dist').mkdir(exist_ok=True)
out = ''.join(''.join(assets()) if n == '@assets' else (root / 'src' / n).read_text(encoding='utf-8') for n in names)
(root / 'dist' / 'alrgar.html').write_text(out, encoding='utf-8')
print(f'built {len(out.encode("utf-8"))} bytes, {out.count(chr(10))} lines')

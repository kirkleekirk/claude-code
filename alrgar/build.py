#!/usr/bin/env python3
"""Same as build.sh, for machines without a POSIX shell: concatenates src/ORDER into dist/alrgar.html."""
import sys
from pathlib import Path
root = Path(__file__).resolve().parent
sys.path.insert(0, str(root / 'tools'))
from pack92 import nodes
names = [l.strip() for l in (root / 'src' / 'ORDER').read_text().splitlines() if l.strip() and not l.startswith('#')]
(root / 'dist').mkdir(exist_ok=True)
out = ''.join(''.join(nodes(root)) if n == '@assets' else (root / 'src' / n).read_text(encoding='utf-8') for n in names)
(root / 'dist' / 'alrgar.html').write_text(out, encoding='utf-8')
print(f'built {len(out.encode("utf-8"))} bytes, {out.count(chr(10))} lines')

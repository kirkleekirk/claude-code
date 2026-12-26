#!/usr/bin/env python3
"""Turns the files in assets/ into script nodes of printable text, one line each, for the @assets place in src/ORDER.
92 signs (all of printable ASCII but the blank, & and <), two of them for every 13 bits: 1.231 signs a byte, where base64 needs 1.333. That is a megabyte less in the finished page.
packBytes() in src/02a_assets.js reads it back; data-n is the number of bytes. Without Python build.sh writes base64 (no data-n), which the game reads as well."""
import sys
from pathlib import Path
SIGNS = [chr(c) for c in range(33, 127) if chr(c) not in '&<']
PAIR = [SIGNS[v % 92] + SIGNS[v // 92] for v in range(8192)]

def pack(b):
    out, P, n = [], PAIR, len(b); b = b + bytes(-n % 13)
    for i in range(0, len(b), 13):
        v = int.from_bytes(b[i:i + 13], 'little')
        out.append(P[v & 8191] + P[v >> 13 & 8191] + P[v >> 26 & 8191] + P[v >> 39 & 8191] + P[v >> 52 & 8191] + P[v >> 65 & 8191] + P[v >> 78 & 8191] + P[v >> 91])
    return ''.join(out)[:-(-n * 8 // 13) * 2]   # as many pairs as the bytes need

def nodes(root):
    for d in ('tex', 'rooms', 'people', 'ink', 'snd', 'voice'):
        for f in sorted((Path(root) / 'assets' / d).glob('*')):
            if f.is_file():
                b = f.read_bytes(); yield f'<script type="text/plain" data-asset="{d}/{f.stem}" data-n="{len(b)}">{pack(b)}</script>\n'

if __name__ == '__main__':
    for s in nodes(Path(__file__).resolve().parent.parent): sys.stdout.write(s)

#!/usr/bin/env python3
"""The copy for a hosted page, which may weigh 16 MiB at most:  python3 tools/make_page.py OUT.html [esbuild]
dist/alrgar.html stays the readable one. In the copy the game's own code is squeezed (deflate) and written in the same signs as the assets (pack92.py);
a few lines unpack it and start it as the same module. With the path of an esbuild program the comments go first. A hosted page also sets its own viewport."""
import subprocess, sys, zlib
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack92 import pack
LIMIT, END = 16 * 1024 * 1024, '</' + 'script>'
START = """<script>
(async () => {
  const n = document.getElementById('gamecode'), s = n.textContent, a = new Uint8Array(+n.dataset.n), T = new Uint8Array(128); n.remove();
  for (let c = 33, k = 0; c < 127; c++) if (c !== 38 && c !== 60) T[c] = k++;
  for (let i = 0, o = 0, acc = 0, bits = 0; i < s.length && o < a.length; i += 2) { acc |= (T[s.charCodeAt(i)] + 92 * T[s.charCodeAt(i + 1)]) << bits; bits += 13; while (bits >= 8 && o < a.length) { a[o++] = acc & 255; acc >>>= 8; bits -= 8; } }
  const m = document.createElement('script'); m.type = 'module'; m.textContent = await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate'))).text(); document.body.append(m);
})();
"""

def main(out, esbuild=None):
    s = (Path(__file__).resolve().parent.parent / 'dist/alrgar.html').read_text(encoding='utf8')
    assert s.count(',viewport-fit=cover') == 1 and s.startswith('<!DOCTYPE html>'); s = s.replace(',viewport-fit=cover', '')
    head, i = '<script type="module">', s.rindex('<script type="module">'); j = s.index(END, i); code = s[i + len(head):j]
    if esbuild:
        code = subprocess.run([esbuild, '--minify-whitespace', '--charset=utf8', '--loader=js', '--log-level=error'], input=code, capture_output=True, text=True, check=True).stdout
    b = zlib.compress(code.encode(), 9); assert zlib.decompress(b).decode() == code
    s = s[:i] + f'<script type="text/plain" id="gamecode" data-n="{len(b)}">{pack(b)}{END}\n{START}{END}' + s[j + len(END):]
    n = len(s.encode()); Path(out).write_text(s, encoding='utf8'); print(f'{out}: {n} bytes, {LIMIT - n} free' if n <= LIMIT else f'{out}: {n} bytes, TOO LONG by {n - LIMIT}'); return n <= LIMIT

if __name__ == '__main__':
    sys.exit(0 if main(*sys.argv[1:3]) else 1)

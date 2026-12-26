#!/usr/bin/env python3
"""The copy for a hosted page, whose index.html may weigh 16 MiB at most:  python3 tools/make_page.py FOLDER/index.html [esbuild]
dist/alrgar.html stays the one that holds everything. The copy keeps its pictures, people and sounds beside the page, in PARTS text files (alrgar-1.txt ...: one line each, name, number of bytes, text);
a few lines fetch them with a bar that shows how far it is, try three times, and put them where the game looks for them. In the copy the game's own code is squeezed (deflate) and written in the same signs as the assets (pack92.py);
a few lines unpack it and start it as the same module. With the path of an esbuild program the comments go first. A hosted page also sets its own viewport."""
import json, re, subprocess, sys, zlib
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack92 import pack
LIMIT, END = 16 * 1024 * 1024, '</' + 'script>'
PARTS = 4
START = """<script>
(async () => {
  const PART = __PARTS__, all = PART.reduce((s, q) => s + q[1], 0), got = PART.map(() => 0), $ = (id) => document.getElementById(id), st = $('loadStatus'), bar = $('loadBar');
  const show = () => { const k = Math.min(1, got.reduce((a, b) => a + b, 0) / all); if (bar) bar.style.width = Math.round(k * 100) + '%'; if (st) st.textContent = 'Fetching the island: ' + Math.round(k * 100) + ' %'; };
  const load = async ([name], i) => { for (let n = 1; ; n++) try { got[i] = 0; const r = await fetch(name); if (!r.ok) throw new Error(r.status); const c = new TextDecoder(), R = r.body.getReader(); let t = ''; for (;;) { const q = await R.read(); if (q.done) break; got[i] += q.value.length; t += c.decode(q.value, { stream: true }); show(); } if (got[i] < PART[i][1]) throw new Error('cut short'); return t; } catch (e) { if (n > 3) throw e; await new Promise((f) => setTimeout(f, 700 * n * n)); } };
  let L; show(); try { L = await Promise.all(PART.map(load)); } catch (e) { if (st) { st.textContent = 'The download stopped. Tap here to try again.'; st.style.cursor = 'pointer'; st.onclick = () => location.reload(); } return; }
  for (let i = 0; i < L.length; i++) { for (const q of L[i].split('\\n')) { const a = q.indexOf(' '), b = q.indexOf(' ', a + 1); if (a < 1) continue; const e = document.createElement('script'); e.type = 'text/plain'; e.dataset.asset = q.slice(0, a); e.dataset.n = q.slice(a + 1, b); e.textContent = q.slice(b + 1); document.body.append(e); } L[i] = ''; }
  if (bar) bar.style.width = '0%'; if (st) st.textContent = 'Starting';
  const n = document.getElementById('gamecode'), s = n.textContent, a = new Uint8Array(+n.dataset.n), T = new Uint8Array(128); n.remove();
  for (let c = 33, k = 0; c < 127; c++) if (c !== 38 && c !== 60) T[c] = k++;
  for (let i = 0, o = 0, acc = 0, bits = 0; i < s.length && o < a.length; i += 2) { acc |= (T[s.charCodeAt(i)] + 92 * T[s.charCodeAt(i + 1)]) << bits; bits += 13; while (bits >= 8 && o < a.length) { a[o++] = acc & 255; acc >>>= 8; bits -= 8; } }
  const m = document.createElement('script'); m.type = 'module'; m.textContent = await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate'))).text(); document.body.append(m);
})();
"""

def main(out, esbuild=None):
    s = (Path(__file__).resolve().parent.parent / 'dist/alrgar.html').read_text(encoding='utf8'); out = Path(out); out.parent.mkdir(parents=True, exist_ok=True)
    assert s.count(',viewport-fit=cover') == 1 and s.startswith('<!DOCTYPE html>'); s = s.replace(',viewport-fit=cover', '');
    node = re.compile(r'<script type="text/plain" data-asset="([^"]+)" data-n="(\d+)">([^<]*)</script>\n'); L = [' '.join(m.groups()) for m in node.finditer(s)]; assert len(L) > 50; s = node.sub('', s); assert 'text/plain" data-asset' not in s
    bags = [[] for _ in range(PARTS)]
    for q in sorted(L, key=len, reverse=True): min(bags, key=lambda b: sum(map(len, b))).append(q)
    parts = []
    for i, b in enumerate(bags): t = '\n'.join(b) + '\n'; name = f'alrgar-{i + 1}.txt'; (out.parent / name).write_bytes(t.encode('ascii')); parts.append([name, len(t)])
    head, i = '<script type="module">', s.rindex('<script type="module">'); j = s.index(END, i); code = s[i + len(head):j]
    if esbuild:
        code = subprocess.run([esbuild, '--minify-whitespace', '--charset=utf8', '--loader=js', '--log-level=error'], input=code, capture_output=True, text=True, check=True).stdout
    b = zlib.compress(code.encode(), 9); assert zlib.decompress(b).decode() == code
    s = s[:i] + f'<script type="text/plain" id="gamecode" data-n="{len(b)}">{pack(b)}{END}\n{START.replace("__PARTS__", json.dumps(parts))}{END}' + s[j + len(END):]
    n = len(s.encode()); out.write_text(s, encoding='utf8'); print(f'{out}: {n} bytes, {len(L)} files in {PARTS} parts: ' + ', '.join(f'{p[0]} {p[1]}' for p in parts)); return n <= LIMIT

if __name__ == '__main__':
    sys.exit(0 if main(*sys.argv[1:3]) else 1)

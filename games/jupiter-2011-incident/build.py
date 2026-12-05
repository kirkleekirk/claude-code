#!/usr/bin/env python3
"""Bundle the game into ONE self-contained HTML file (styles, scripts and the flashback clip inlined),
so it can be shared and played by double-clicking, with no server and no other files.

    python3 build.py            -> dist/jupiter-2011-incident.html
"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'dist' / 'jupiter-2011-incident.html'


def main():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')

    def inline_css(m):
        css = (ROOT / m.group(1)).read_text(encoding='utf-8')
        return '<style>\n' + css + '\n</style>'

    html, n_css = re.subn(r'<link rel="stylesheet" href="([^"]+)">', inline_css, html)

    def inline_js(m):
        js = (ROOT / m.group(1)).read_text(encoding='utf-8')
        if re.search(r'</script', js, re.I):
            raise SystemExit(m.group(1) + ' contains "</script" and cannot be inlined as-is')
        return '<script>\n' + js + '\n</script>'

    html, n_js = re.subn(r'<script src="([^"]+)"></script>', inline_js, html)

    clip = ROOT / 'assets' / 'joe-flashback.mp4'
    data = base64.b64encode(clip.read_bytes()).decode('ascii')
    boot = '<script>window.JI_FLASHBACK = "data:video/mp4;base64,' + data + '";</script>\n'
    first = html.index('<script>')
    html = html[:first] + boot + html[first:]

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding='utf-8')
    print('inlined %d stylesheet(s), %d script(s) and the flashback clip -> %s (%.2f MB)'
          % (n_css, n_js, OUT.relative_to(ROOT), OUT.stat().st_size / 1e6))


if __name__ == '__main__':
    main()

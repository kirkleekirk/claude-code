#!/usr/bin/env python3
"""Split the single-file Alrgar game into the parts build.py/apply.py work on.

Usage: split.py <original.html> <parts-dir>
Writes pre.orig.html, map.html, three.html, game.orig.js, post.html.
"""
import os, sys

src, out = sys.argv[1], sys.argv[2]
o = open(src, encoding="utf-8").read()
i_map = o.index("<script>window.MAP_SRC = ")
i_three = o.index("<script>/* three.js", i_map)
i_game = o.index("</script>\n<script>\n", i_three) + len("</script>\n")
i_post = o.rindex("</script>")
parts = {
    "pre.orig.html": o[:i_map],
    "map.html": o[i_map:i_three],
    "three.html": o[i_three:i_game],
    "game.orig.js": o[i_game + len("<script>\n"):i_post],
    "post.html": o[i_post:],
}
os.makedirs(out, exist_ok=True)
for name, text in parts.items():
    open(os.path.join(out, name), "w", encoding="utf-8").write(text)
assert parts["pre.orig.html"] + parts["map.html"] + parts["three.html"] + "<script>\n" + parts["game.orig.js"] + parts["post.html"] == o
print("split", src, "->", out)

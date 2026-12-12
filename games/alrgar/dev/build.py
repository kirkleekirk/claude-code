#!/usr/bin/env python3
"""Assemble the Alrgar single-file game from parts.

Usage: build.py <src-dir-of-parts> <out.html> [--test]
--test also writes a variant that exposes every top-level identifier of the
game IIFE as window.__int (getters), for the headless test harness.
"""
import re, sys, os

def assemble(parts, test=False, game_name="game.js", pre_name="pre.html"):
    rd = lambda n: open(os.path.join(parts, n), encoding="utf-8").read()
    pre, mp, three, game, post = rd(pre_name), rd("map.html"), rd("three.html"), rd(game_name), rd("post.html")
    if test:
        names = []
        seen = set()
        for m in re.finditer(r"^  (?:async )?(?:function\*? (\w+)|(?:var|let|const|class) (\w+))", game, re.M):
            n = m.group(1) or m.group(2)
            if n and n not in seen:
                seen.add(n); names.append(n)
        getters = ",".join(f"get {n}(){{return {n}}}" for n in names)
        inj = f"\n  if (window.__ALRGAR_TEST__) window.__int = {{{getters}}};\n"
        marker = "\n  boot().catch("
        assert game.count(marker) == 1, "boot marker not unique"
        game = game.replace(marker, inj + marker)
    return pre + mp + three + "<script>\n" + game + post

if __name__ == "__main__":
    parts, out = sys.argv[1], sys.argv[2]
    test = "--test" in sys.argv
    gname = "game.js"
    pname = "pre.html"
    for a in sys.argv[3:]:
        if a.startswith("--game="): gname = a.split("=", 1)[1]
        if a.startswith("--pre="): pname = a.split("=", 1)[1]
    html = assemble(parts, test, gname, pname)
    open(out, "w", encoding="utf-8").write(html)
    print(out, len(html))

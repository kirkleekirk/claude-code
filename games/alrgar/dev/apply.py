#!/usr/bin/env python3
"""Apply patches/*.py (each defines EDITS=[(old,new),...] and optionally PRE_EDITS) to the original
sources, producing parts/game.js and parts/pre.html. Every 'old' must match exactly once."""
import glob, importlib.util, sys
src = open('parts/game.orig.js').read()
pre = open('parts/pre.orig.html').read()
only = sys.argv[1:]  # optional list of patch name prefixes to apply (default all)
for f in sorted(glob.glob('patches/*.py')):
    name = f.split('/')[-1]
    if only and not any(name.startswith(o) for o in only):
        continue
    spec = importlib.util.spec_from_file_location(name[:-3], f)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    for tgt, edits in (('game', getattr(m, 'EDITS', [])), ('pre', getattr(m, 'PRE_EDITS', []))):
        for i, (old, new) in enumerate(edits):
            s = src if tgt == 'game' else pre
            n = s.count(old)
            if n != 1:
                sys.exit(f'{name} {tgt} edit #{i}: matched {n} times:\n{old[:300]}')
            s = s.replace(old, new)
            if tgt == 'game': src = s
            else: pre = s
    print('applied', name)
open('parts/game.js', 'w').write(src)
open('parts/pre.html', 'w').write(pre)

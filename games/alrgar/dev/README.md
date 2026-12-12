# Alrgar dev kit

The shipped `../index.html` is built from the original single-file game plus the patches in `patches/`.
Each patch is a list of exact `(old, new)` text replacements applied in order. Every `old` must match exactly once.

## Rebuild

```bash
python3 split.py original.html parts
```

```bash
python3 apply.py
```

```bash
python3 build.py parts index.html
```

`split.py` cuts the original file into `parts/`: page, map, three.js and game code. `apply.py` writes `parts/game.js` and `parts/pre.html`.
Built from the original upload, the result is byte-identical to `../index.html`.

## Test

The tests need Node and Playwright with Chromium. They use software WebGL, so no GPU is needed.

Build a test variant. It exposes every top-level game identifier as `window.__int`:

```bash
python3 build.py parts test.html --test
```

```bash
mkdir -p reports shots
```

| Script | Run | What it checks |
|---|---|---|
| `t_world.js` | `node t_world.js test.html reports/world.json` | Terrain, roads, bridges, props, wires, buildings, nav graph |
| `t_sim.js` | `node t_sim.js test.html reports/sim.json 30` | 30 game hours of traffic and townsfolk |
| `t_routes.js` | `node t_routes.js test.html` | Every townsperson to every place, against walls and water |
| `t_drive.js` | `node t_drive.js test.html reports/drive.json` | Driving the start route and highways |
| `t_story.js` | `node t_story.js test.html reports/story.json burn` | Full story; the last argument is `burn`, `take` or `free` |
| `t_fuzz.js` | `node t_fuzz.js test.html reports/fuzz.json 1500 1` | Random UI actions (count, seed) |
| `t_leak.js` | `node t_leak.js test.html` (add `--load` for the save/load case) | New Game and Load start clean |
| `t_views.js` | `node t_views.js test.html shots/views` | 28 survey screenshots. `python3 sheet.py shots/views shots/sheets` makes contact sheets |
| `t_content.js`, `t_journal.js`, `t_radio.js` | `node <script> test.html` | The new features |
| `t_smoke.js` | `node t_smoke.js test.html shots/smoke` | Quick boot, start-car check and screenshots |
| `t_boot_plain.js` | `node t_boot_plain.js index.html shots/plain` | The shipping build boots with no test hooks |

Debug helpers:
- `t_eval.js "<js using I, T>"` evaluates code in a running game.
- `t_pick.js` picks a mesh by ray.
- `t_probe_npc.js <id> <from-hour> <to-hour> '[x,z]'` traces one townsperson.
- `t_probe_car.js` tracks traffic.

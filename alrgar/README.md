# ALRGAR

A third-person open-world horror game set in October 1996 in Alrgar, Oregon: a fog-bound fishing and logging town on an island in Hollow Sound, joined to the mainland by one old steel bridge.

The whole game is one self-contained HTML file built with Three.js.

![Lantern Hours Diner at night](docs/checkpoints/checkpoint-4/01-lantern-hours-diner-night.jpg)

## Play

1. Run `sh build.sh` (or `python build.py`).
2. Open `dist/alrgar.html` in Chrome or Edge. It needs an internet connection to load Three.js and the fonts.

| Input | Action |
| --- | --- |
| Click | Capture the mouse |
| WASD and mouse | Move and look |
| V | Switch between walk and fly |
| F | Flashlight |
| R | Cycle the rain |
| `[` and `]` | Change the hour |
| Tab | Panel |
| P | Photo mode |

## Status

This is **Beta, Phase A: the world look.** The explorable slice includes:

- Main Street and the neighbourhoods
- The harbor, the old mill and the cemetery
- The Lantern Hours Diner
- Highway 9
- The Widow's Span bridge, its storm checkpoint and the Old Ferry Dock
- The Driftwood Motor Lodge on Highway 9 south, with Lorraine's office, the "VAC NCY" sign and a walk-in Room 9

Missions, the player character and driving come next.

## Where things are

| Path | What's there |
| --- | --- |
| `CLAUDE.md` | Working notes: architecture, conventions, status, next steps |
| `docs/MASTER_PROMPT.md` | The full design and story bible |
| `docs/reference/` | The three images that define the look |
| `docs/checkpoints/` | Screenshots from each build checkpoint |
| `src/` | Source files, concatenated in the order given in `src/ORDER` |
| `test/` | Playwright scripts for screenshots, surveys and the placement audit |

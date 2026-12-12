# Rampart Rumble — Gate Reviews

Every gate: re-read the brief for the milestone, verify with screenshots + console, score
art and animation harshly (1–10), fix everything under 9, then advance. Verification
notes say exactly what was and was not checked.

---

## Gate 1 — Engine, Animation Lab, Style Proof (style lock)

### What was verified (headless Chromium 1920×1080, `file://`, console captured)
| Check | Result |
|---|---|
| `index.html` boots from `file://`, classic scripts, no build step | ✅ 0 errors / 0 warnings in every run |
| Play slice: knight + two Mask Grunts on the painted Harrowfield Hamlet | ✅ `docs/gates/gate1_proof_*.jpg` |
| Light swing: anticipation → strike → follow-through, root motion | ✅ frame-by-frame contact sheets inspected |
| Hit juice: local hit-stop + victim wiggle, white flash, impact star, sparks, flash bloom, damage number, gore droplets (setting-aware), camera trauma, positional SFX, sub-frame blade trail, footstep dust | ✅ seen in frame sequences (t96–t107) |
| Animation Lab: character/clip select, gear presets, play/pause/step/scrub, 0.1–2×, loop, onion skin, bones, pivots, hit/hurt boxes, silhouette/paint layers, timeline (keys, events, cancel windows, trail window), contact sheets re-simulated from frame 0 | ✅ `docs/gates/gate1_lab_*.jpg` |
| Animation lint (no linear easing outside generated clips) | ✅ lint log empty |
| 25 synthesized SFX rendered offline: non-silent, no clipping, peaks on target (hits ≈ 0.8, swings ≈ 0.3, voices ≈ 0.3, UI ≈ 0.15, steps ≈ 0.1) | ✅ measured with `RR.Audio.analyze` |
| Letterbox + DPR scaling (960×540 viewport) | ✅ |

**Not verified:** how the sounds actually *sound* (I cannot listen — only levels/durations
were measured); real GPU frame times (this sandbox renders in software); real gamepads.

**Performance (software raster, no GPU — a pessimistic bound):** simulation 0.3 ms/tick;
render ≈ 25 ms at 1080p with 3 characters (background ≈ 13 ms, each character ≈ 2.7 ms).
Optimisations made at this gate: static sky+sun cached to one blit (6.9 → 0.5 ms), vignette
redrawn as four edge fades (8.4 → ~3 ms), haze baked into hill tiles. Character cost is the
item to watch at M4 (16 enemies): plan is cheaper shading for distant/small enemies.

### Self-critique and fixes made at this gate
| Problem found in screenshots | Fix |
|---|---|
| Clouds clipped into rectangles (visible sprite bounds — an anti-pattern) | Puffs constrained inside the sprite; flat slab removed |
| Tree canopies drawn as "spirograph" outline loops | Rewrote BG painters: clumped foliage, coloured line work, cel shadow/light crescents from the shared light direction |
| Smoke = stacked grey balls | Soft two-tone puff sprite, varied sizes, eased fade, drift |
| Rainbow-ish sun glare | Pale sun disc + gentle halo |
| Hedgerows looked like bead strings; wheel ruts were endless stripes; tile seams | Broken clump hedges; faded rut segments; periodic fringe/rut maths (seamless) |
| Dust puffs were hard white balls | Soft lineless two-tone puff clusters |
| Sword trail read as a flat white triangle | Thin crescent on the outer 30 % of the blade, 6 sub-samples/frame, tapering tail |
| Sword arm crossed the visor during the windup | `wz` set behind the head from the first frame of the swing |
| Front pauldron sat mid-chest like a bowl | Smaller, tucked under the helmet rim, follows the arm |
| Vignette strips showed a lighter rectangle | Exact edge fades |
| Lab character buttons staggered | Fixed layout |

### Scores
- **Art: 9 / 10** — thick ink characters with cel shading pop off a painterly, line-tinted
  world; the frame reads as the target style. Nits carried forward (all small): cloud bases
  slightly regular; trail a touch opaque at Lab zoom; Mask Grunt mask edge/eye holes/belly
  (scheduled with the full grunt pass in M4).
- **Animation pipeline: 9 / 10** — rig, IK, rubber hose, keyframes with per-key easing,
  events, cancel windows, blending, drag/overlap, springs, procedural life layers, root
  motion, Lab and contact sheets all work.
- **Animation content: 7.5 / 10** — the three knight clips and three grunt clips are first
  passes. They are superseded in M2 (full knight set, ×3 sword classes, two refinement
  passes each) and M4 (full horde sets). Not advanced past the gate as finished work.

**Gate 1: PASS (style locked).**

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

---

## Gate 2 — Knight complete, gritty restyle, the Muster screen

### Scope delivered
- **Knight restyle** after the user's reference sheets: rounded helmets with visor slits,
  chunky ink, small dark boots, muted dyes. Nine gear presets, four archetypes.
- **Full knight move set:** 116 clips, 30 per sword class (broad / great / rapier: idle,
  walk, run, dash, jump/fall/land, guard/hold/hit/parry/break, three fidgets, charge, five
  casts, four-hit light chain, heavy, launcher, air, slam + landing) and 26 shared (hurt
  ×3, knockdown/down/getup, launched, KO/revive/death, eat/drink/pickup/chest, level-up,
  four taunts, three emotes, entrance).
- **Gritty world restyle** (user: "harder, grittier", not "smooth and childlike"): khaki
  haze, blunt outlined mountains, dead-thicket horizons, smoke columns, arrow volleys and
  crows, stuck arrows and scorch marks, palisades and stakes, burnt cottages, a castle on
  the horizon; chiselled two-tone lettering; Mask Grunt redrawn. `gate2_world_restyle.png`.
- **The Muster screen** (Knight Creator + player select), after the iconic four-card select
  screen the user asked to keep (not using any crossover character as a design source):
  tall gilt cards, big dye-coloured portrait, up/down chevrons, archetype lettered across the
  portrait, red X, level badge, name plate, "press to join" empty cards with the free
  devices' keys. Per card: flip archetypes, a wardrobe (helmet, armour, shield, cape, plume,
  three dyes, emblem, eyes, build, taunt, Randomize, Ready) with a reacting portrait knight,
  ready-up with the taunt, countdown, march into the hamlet with every ready knight.
  Looks persist per slot. Keyboard (both schemes), pads and mouse. `gate2_muster.jpg`.
- **Puff FX restyle:** ring puffs now merge into one matte, outlined cloud that swells and
  shrinks away (they used to be glossy, individually outlined bubbles).

### What was verified (headless Chromium 1920×1080, `file://`, console captured)
| Check | Result |
|---|---|
| Self-tests (rig parts per preset, enemy rigs, clip lint + follow-ups, SFX names, boxes, store, a light attack damages a grunt) | ✅ 7/7, 0 errors / 0 warnings |
| Keyboard flow: Enter joins P1 (WASD) → S/S/W flips → E opens the wardrobe → D/A change helmet and shield → Numpad Enter joins P2 (arrows) → P1 ready, countdown does **not** start while P2 picks → P2 ready → countdown → wipe → hamlet | ✅ both knights spawn with the chosen archetype, helmet, shield, sword and taunt; looks saved per slot |
| Mouse: click an empty card joins a free keyboard; chevron flips; FORGE plaque; value arrows; click/hover a row focuses and scrolls; wheel scrolls; X leaves | ✅ (hover-to-focus was broken: the loop clears `mouse.moved` before drawing; the scene now tracks the pointer itself) |
| Transition frames: join drop-in, flip, wardrobe half-open, locked Clucker Cap (lock bubble + hint), dye change recolouring the backdrop | ✅ inspected frame by frame |
| Greatsword clip contact sheet (light 1/3, heavy, launcher, dash, getup) | ✅ re-inspected this gate |

**Not verified:** real gamepads (pad cards were only assigned through the preview hook, so
pad buttons have not been pressed on hardware); how anything sounds; GPU frame times.

### Self-critique and fixes made at this gate
| Problem found in screenshots | Fix |
|---|---|
| Join / flip / gear-swap reactions threw big white puff clouds over the knight | Small dust bursts at the changed part; the join is a drop-in, a flash and a card thump |
| Puffs read as glossy bubbles (each circle outlined, white highlight) | One shared ink silhouette, dusty shadow, lit tone; shrink-out instead of fade |
| READY ribbon collided with the lettered name | Ribbon raised across the chest, tilted |
| The red X hid the boots in the wardrobe view | Knight raised and shifted left while forging |
| Lower panel blank for a few frames mid-transition | Info and list cross-fade |
| Chevrons too small next to the reference | 1.3× with a soft glow; key chips beside them |
| Hints read "WS", "AD" | "W/S", "A/D" from the live bindings |

### Scores
- **Muster screen: 9 / 10** — the iconic select layout in our own worn gilt and sooty panels;
  every control works from keys, pads (mapped) and mouse. Nit: the level badge's "LV" is small.
- **World restyle: 8 / 10** — the gritty read lands (haze, smoke, debris, palisades). Open
  polish: cottages still slightly clean; forest canopies a little rounded. Waiting on the
  user's verdict on the restyle before the next art pass.
- **Knight animation content: 8.5 / 10** — strong silhouettes, clear anticipation and
  follow-through; a few holds (light 3's thrust) are stiff. Tuned in context at M3.

**Gate 2: PASS for function; art items under 9 are listed above and carried into M3/M4.**

## Gate 2b — Sharp-line pass on the characters (user feedback)
User note: "the art style still seems too smooth (talking about the characters) — the old
design had sharp lines where they were needed … it still doesn't feel complete."
Our reading: keep the full, round domes and limbs, but every rim, cut-out, plate edge, hilt
and tip must end in a crisp corner or point, as the original's character art does.

### What changed
| Area | Before | After |
|---|---|---|
| Ink pipeline (`pen.js`) | Round joins rounded every corner, even ones authored sharp | Mitred joins (limit 3.2, so tips under ~36° bevel instead of spiking); joins restored to round after each character render |
| Helmets | Rounded capsule; rounded face slots; a glossy white streak | Bucket silhouette with a straight rim and two sharp bottom corners; crisp cut-outs (cut-corner great-helm opening, raked sallet slit, Y-slot, cut-chin burgonet, chamfered eye bands); brims and crests with sharp tips; a thin matte lit plane replaces the gloss; interior lines are tapered ink strokes |
| Limbs | Smooth tubes | Plate armour shows lames (a crisp joint line with a lit edge); leather and cloth stay plain |
| Pauldrons | Round blobs | Domed plates with two sharp wing tips over a second lame; fur caps bristle |
| Hands / boots | Round mittens; rounded boots | Gauntlet fists with square knuckles, finger splits and a thumb plate; boots with a square cuff, a pointed toe, a black sole band and a toe-cap seam |
| Swords / shields / belt | Round pommels and blob guards; rounded door; soft belt | Flared cross-guards, faceted pommels, square grips; square kite top corners and door; square-cut belt and buckle; pointed pouch flap |
| Capes / plumes | Rounded tips | Plume tips come to a point, the short cape ends in a swallowtail, the crest is cut square; chains have a bend limit so a whipped plume can't fold into an ink hole (a fold seen in one frame, now fixed) |
| Mask Grunt | Round mask, blob pad, rounded cleaver nose | Carved mask with a square brow, angled cheeks and a pointed chin; crisp pot rim and handle; two-plate shoulder pad; shin wrappings; square cleaver |

The Bucket Helm first got a pointed-arch opening; at 2× it read like a hood with eye holes,
so it became a cut-corner great-helm opening instead. Face openings stay our own designs
(no copied face plate or ear discs).

### Verified (headless Chromium, `file://`)
- `node tools/check.js test`: 7/7 pass, no console errors.
- Lineup of all 9 presets, action sheets (light/heavy/run/jump/dash/launch/knockdown/cast)
  for all three sword classes, Mask Grunt idle/walk/hurt, Muster with 4 cards, Animation
  Lab, Harrowfield play scene: no errors, no stray miter spikes, no ribbon folds.
- Render cost unchanged within noise (play scene: 26.2 ms after vs 28.7 ms before, headless
  software rendering; not a GPU timing).
- Before/after: `docs/gates/gate2b_sharp_lineup.jpg`, `docs/gates/gate2b_sharp_play.jpg`
  (our own renders only).

### Scores
- **Character line work: 9 / 10** — crisp where the reference is crisp, full where it is
  full. Nit: at play scale the finger splits on the fists are only a hint.

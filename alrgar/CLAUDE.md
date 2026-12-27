# ALRGAR — project notes for Claude Code

Read this first. It replaces the long chat this project was built in.

## What this is

ALRGAR is a third-person open-world horror survival game, pitched as "what if Rockstar made a horror game" (Red Dead's Undead Nightmare, Manhunt, Supernatural, Gravity Falls). It's set in **October 1996** in Alrgar, Oregon: a fishing and logging town on an island in Hollow Sound. The island's only link to the mainland is a long steel bridge, the Widow's Span.

- **Creator:** Shneegle, an independent game developer.
- **Deliverable:** one self-contained HTML file, `dist/alrgar.html`. Three.js **0.187.0** is pinned in an import map and loaded from jsDelivr; the fonts come from `@fontsource` on jsDelivr. Geometry and sound are made in code. Textures, people and the rooms behind windows come from free scans (`assets/`, credits in `assets/CREDITS.md`) that `build.sh` packs into the file at the `@assets` line of `src/ORDER`; every one has a procedural fallback.
- **Design bible:** `docs/MASTER_PROMPT.md` has the full plan: map, story, prologue missions P0 to P5, audio list, technical rules and quality gates. Read it before any story or mission work.
- **The look is priority one.** Match the three images in `docs/reference/`: the neon diner at night, the rainy main street and the highway under bare trees.
- **Phase:** D ("Prologue"). Phase C ("Systems") is built. Phase A ("World Look") is built and praised, phase B ("Player and car") is done. You play as Wade Calloway in third person (`08a_player.js`) and drive his 1967 Marlowe Deacon (`08e_deacon.js`). Its cabin, wipers, rain on the glass, tyre spray, sounds, door, dents, radio and tape deck are in. Phase C has the Ledger with its clues, the map, the things he carries, sleeping and saves, Nerve with the flashlight battery, coffee and cigarettes, and the guns (Gus's double from the footlocker in his cabin, revolver, flare gun, machete, weapon wheel), the Drowned with health and breath, Second Sight, the menu with its settings, the debug menu, the Deacon's trunk with everything he can take against the dead, Rook's counter where he buys more, Suspicion (deputy Haskett in the cruiser, Sheriff Tallman at three stars, talking with answers to choose, breaking into Rook's at night), Trust with three strangers' cases, chance meetings, sightings, and salt lines. Phase D: the frame for missions (`08q_story.js`) P0 Long Distance (`08qa_p0.js`), P1 Coast Road (`08qb_p1.js`), P2 Bottomless Cup (`08qd_p2.js`), P3 Room Nine (`08qe_p3.js`) and P4 Three Knocks (`08qf_p4.js`) are built; next P5 in the order of `docs/MASTER_PROMPT.md`.

## Working with Shneegle (important)

- **Work in checkpoints.** Build one piece at a time. After each piece, render screenshots with `test/shoot.py`, show them, and **wait for Shneegle's verdict** before starting the next piece. Don't race ahead.
- **Aim for extreme realism.** His words: "This has to look INSANE", "Make it perfect". Compare frames against `docs/reference/`.
- **Place everything correctly.** Nothing may overlap (no trees in houses, no houses or trees on roads), float, z-fight or clip. Run the audit (`test/audit.py`) after every world change and keep it at the baseline below.
- **Make the town feel alive and old.** It needs activity by day and by night, layers of history and a sense of mystery, so it never feels like it just spawned in.
- **Use only free assets.** When you need audio or voice files from him, ask with a short, simple list; he only has free tools.
- **Keep the setting in October 1996.**
- **Write for a phone.** He often reads on his phone, so keep messages short and screenshots clear.

## Build, play, test

```sh
sh build.sh              # or: python build.py  -> dist/alrgar.html (concatenates the files in src/ORDER)
```

- Never edit `dist/alrgar.html` by hand; edit `src/` and rebuild. Add new source files to `src/ORDER`.
- **Play:** open `dist/alrgar.html` in Chrome or Edge. It needs internet for three.js and the fonts.
- **URL params:** `?preset=low|medium|high|ultra`. Touch devices default to low. `?test=1` stops the main loop and exposes `window.ALRGAR` for the test scripts. `&refl=0` turns off planar reflections.
- **Controls:**

  | Input | Action |
  | --- | --- |
  | Click | Capture the mouse |
  | WASD and mouse | Move and look; Shift runs |
  | Right mouse button | Aim (camera over the shoulder) |
  | Left mouse button | Fire (without aiming he raises the gun first and lowers it again) |
  | Tab, held | Weapon wheel, time at a quarter speed; mouse chooses, mouse wheel changes the shells. 1 to 5 take a weapon directly (again: away). R loads |
  | V | Camera: close, further back, through his eyes |
  | Q | Second Sight, on and off. Gamepad: left stick pressed in. Touch: the eye |
  | At the open trunk | Arrows or WASD choose, E takes (or puts a weapon back), Q puts back, Escape shuts it. Mouse: point, left button takes, right button puts back. Touch: tap a thing, then Take or Put back. Gamepad: cross or stick, A takes, Y puts back, B shuts it |
  | Any key, any tap | While one of the Drowned holds him: tear loose (hammer it) |
  | F / E | Flashlight (with an empty battery: put fresh ones in) / use what the prompt names (look at a clue, open a door, go to bed, drink something) |
  | E, held | Work: wipe the steamed mirror in Room 9, pour a line of salt (cabin door and windows, Room 9's sill, or across his own way while one of the Drowned is near), force Rook's lock after nine, dig, help with an engine (a ring round the letter fills). Gamepad X, touch: hold the button. Through his eyes the picture goes behind him while he works, and back |
  | E beside somebody | Say good evening; with Trust there are tips in the answers. A "?" over a head is somebody who needs help |
  | 1, 2, 3 | An answer, while somebody waits for one. Gamepad: X, Y, B. Touch: tap it |
  | C | On foot: a cigarette, if he has one. Gamepad: right on the cross. Touch: the cigarette button, which only shows when it would help |
  | J / M | The Ledger / its map. In the book: arrows or A and D turn pages, 1 to 4 jump to a part, J or Escape closes. Touch: the book button, pull a page over or tap its side, tap beside the book to close |
  | Space, Enter, E or a tap, twice | In a scene: skip it (the first one only asks) |
  | N | Free camera (Space and C rise and sink; there C is not the cigarette) |
  | T | Cycle the rain |
  | `[` and `]` | Hour back and forward |
  | Escape or the menu button | The menu: the world stands still. Resume, sound, picture, controls, subtitles, credits, debug menu, quit to the title. Arrows or W A S D, Enter, Escape; finger; gamepad (cross or stick, A, B) |
  | Backtick | Debug menu (on a phone: Menu, Debug menu): go to twelve places at their hour, time, rain, fog, lightning, god mode, endless shells, Nerve, all weapons, bring the Deacon, call the Drowned, free camera, shots, frame rate and draw calls |
  | P | Photo mode (hides the UI) |
  | In the car | W gas, S brake and reverse, A/D steer, Space handbrake, F headlights, C wipers (off, slow, fast; until then they follow the rain by themselves), R radio (88.1 The Hollow, 104.3 Clearwater, Gus's tape, off), H horn, V camera (behind, further back, at the wheel), E get out |
  | Gamepad | Sticks, A run, LT aim, RT fire, RB gun out or away, LB held weapon wheel (right stick chooses), left on the cross other shells, Y or up light, X use or load, B or R3 camera, Start menu; in the car RT and LT are the pedals, A the handbrake, LB the horn, down the wipers, right and left the radio |
  | Touch | The left thumb does all of the walking: up to the inner ring he strolls to walks, past the outer dashed ring he runs, back inside he walks; the rings come along (`THUMB`, `thumbStep`). There is no run button, Shneegle found it pointless. `hintStep` explains the thumbs from the first moment he can walk (`#hint`, once a game). Right thumb looks, buttons for light, camera, Second Sight, use. With a gun: its button takes it out and puts it away, held it opens the wheel; aim is a switch, fire can be held and slid to aim, a tap on the shells loads. In the car: left thumb steers, pedals and handbrake on the right, buttons for the wipers and the radio |

**Test tools** need Python 3 and Playwright: `pip install playwright pillow` then `playwright install chromium`.

- `npm install` is optional. It serves three.js and the fonts from `node_modules`, so tests run offline.
- Rendering defaults to software WebGL (SwiftShader). Set `ALRGAR_GPU=1` to render on your GPU instead, which is much faster. `ALRGAR_CHROME=/path/to/chrome` picks the browser.

| Script | What it does |
| --- | --- |
| `test/shoot.py shot1,shot2 [w h] [preset]` | Renders named camera shots to `shots/<id>.png`. Shots are defined in `SHOTS` in `src/08_camera_ui.js`. |
| `test/audit.py` | Placement audit (`runAudit` in `src/09b_audit.js`). |
| `test/survey.py name hour rain fog step side [preset] [start] [count] [roadIds]` | Eye-level contact sheets along every road, or only the comma-separated `roadIds`, written to `survey/`. |
| `test/north.py name hour rain fog [preset]` | Close-up contact sheets of the north end (diner, highway, bridge, checkpoint, ferry dock). |
| `test/topdown.py`, `test/north_top.py CX CZ halfHeight W H out [hour]` | Maps from straight above. |
| `test/probe.py "expr" ...` | Evaluates JavaScript **inside the module scope** through `ALRGAR.ev`. This is the fastest way to inspect positions and counts, for example `python test/probe.py "DINER.phone" "runAudit().counts"`. |
| `test/parts_export.py town.bin` + `test/parts.cpp` | The automatic parts check. The first writes every triangle of the town to a file; the second (compile line at its top) lists pieces that float (`float`) and different surfaces lying in one plane (`plane 0.0003`). Undersides, tiny strips and same-coloured joints in its list are harmless. |
| `test/trace.py points.txt [n]` | Names the source line that made whatever is at a point (`x y z [bucket]` per line). |
| `test/sound.py` | Renders what the player hears to WAV files, offline and faster than real time, and prints loudness. Aim for rain −22, storm −17, quiet night −32 LUFS. |
| `test/where.py`, `test/audiotest.py`, `test/ab.py` | Landmark positions, the audio smoke test, and A/B renders with query flags. |
| `test/view.py out w h preset browsers view…` | **The everyday tool.** Renders any mix of shots and free views, also in a building's own frame. Its header lists the forms. |
| `test/run_js.py file.js [preset]` | Runs a script inside the module. `test/reach.js` checks that each landmark can be reached on foot. |
| `test/poke.js` | With `run_js.py`, on `low` **and** `medium`: lists places where the ground pokes up through a road (`roads`, must be empty) or a flat surface (`floors`; the big `concreteV` figure is foundations inside houses, `shoulder` lies in the verge on purpose). |
| `test/feet.js` | With `run_js.py`: does everybody stand on the ground as drawn? Lists each spot that is off by more than 2 cm. |
| `test/gait.js` | With `run_js.py`: **measures the walk.** `skate` (does the shoe on the ground slide?) must be 0.00 while walking, `steps/s` about 2, `jerk` below about 15 for walking. Replace `'__TOWN__'` by `'x'` to measure the townspeople. Run it after every change to poses or movement. |
| `test/people.py` | Draws the cached people of `tools/make_people.py`, front and back or hands only; holes show red. Look at it after every rebuild of the people. |
| `test/heads.py CACHE OUT.png name,name [lod]` | The same for heads only: front, side, back, three-quarter. `lod` 0 is up close, 1 beyond 13 m (phones) or 24 m, 2 beyond 3.3 times that. |
| `test/proportions.py CACHE [names]` | Crotch, knee, shoulders, head, coat hem and arm as a share of the height, beside the normal range. Run it after touching `TUNE`: hips above 0.53 of the height look lanky at once. |
| `test/phone.py [play] [drive] [save] [trunk] [menu] [story] [lost]` | Opens the build like an Android phone would, under the strict rules of a hosted page, and prints every error. `play` also walks, runs, turns and taps every button with made-up fingers. `drive` gets into the Deacon, goes through the radio (upright and sideways, waiting for subtitles), uses the pedals, steers, brakes and gets out; it takes about seven minutes. `save` reads a note, takes the key, turns pages, sleeps, reloads, continues, meets a broken save and starts over; every line must end in "ok". Test mode never saves unless the address has `&save=1`. `trunk` opens the Deacon's trunk and buys at Rook's, `menu` goes through the menu, the debug menu, Second Sight and the Drowned by finger; both also check that no shader has to be built on the way. `story` begins the story from the title and goes through the first scenes. `lost` also takes the picture away and checks the way back. |
| `test/hero.py out w h preset step…` | **Plays as Wade** with made-up keys and takes pictures. Its header lists the steps (`at:`, `car:`, `hold:`, `go:`, `aim:`, `strip:`, `run:`…). `mission:P0[,part]` starts a mission there, `film:name,n,dt` takes n pictures dt seconds apart with the scene, its words and the bars. `hud:name` is a picture with everything written on the screen, `raw:name` one of the camera as a `run:` step left it. `car0:` parks the empty Deacon with Wade beside it (then `run:driveEnter()`), `cside:` films from a point in the car's own space. `who:<js>` makes `side:` film somebody else, for instance `who:DROWN.list[0]`; `who:` alone is Wade again. |
| `test/drive.js`, `test/laps.js`, `test/crash.js`, `test/traffic.js`, `test/sidewalk.js` | With `run_js.py`: the Deacon's speed, brakes and turning circle; a robot driver along every road both ways; rough treatment at 22 places (never inside a wall, never under the ground); do the other cars and the people make room (`touching` and `people touched` must be about 0). Run them after changes to the car, colliders, traffic or walkers. |
| `test/inout.js` | With `run_js.py`: getting in and out from three places. Prints the top speed and hardest jerk of every joint (below 100 m/s²) and where he ends up. |
| `tools/measure_walls.js` + `tools/pack_walls.py` | Measures how high every collider really is and writes `src/04c_wall_heights.js`. Run again after moving or adding something solid; a collider without a height counts as 3 m. |
| `test/radio.js` | With `run_js.py`: listens to both stations for three days without a sound card, prints the running order of the first day and everything that comes twice, out of its hours or never. |
| `test/nerve.js` | With `run_js.py`: does Nerve fall and come back where it should (dark, light, eerie places, radio, coffee, cigarettes, sleep), does the battery run down and get swapped. Must end with "0 faults". |
| `test/handy.js` | With `run_js.py`: measures his left hand while he smokes and drinks, standing and walking: speed, jerk, bend of the wrist, distance from the lips. Must end with "0 faults". Run it after changes to `08gc_handy.js`, the grips or the body. |
| `test/curb.js` | With `run_js.py`: how hard the hips are thrown about at a curb (up, down, along it, slanted), walking and running. Walking stays below about 40 m/s², running below about 100. Run it after touching `walkRise`, `g.drop` or `g.down`. |
| `test/thumb.js` | With `run_js.py`: **Wade as a phone plays him**, uneven pictures and a thumb that trembles, nudges and lets go crooked; also in and out of the car from three places. For the three worst joints: twitch (there and back again, cm) and pop (change of speed in one picture, m/s). A nudge is two or three steps, the feet stay under 25 cm; running makes 5 m/s, a stop or a car door should stay under about 4. `const ONLY = /car/` in front plays a part. Run it after touching steps, stops, turning, the stick or the car door. |
| `test/walls.js` | With `run_js.py`: he walks and runs into posts, cars and walls on Main Street and keeps his thumb down: how hard he stops, whether a foot hangs in the air, whether he wavers, how often he gets round. |
| `test/rooms.js` | With `run_js.py`: he is sent straight from spot to spot in Room Nine, the cabin, the hardware store and the motel office. How far he gets and how often he comes to stand; compare with an older build (`ALRGAR_HTML=old.html`), it must not get worse. Then `test/story.js`: a wrong turn at the bed once made Room Nine impossible to finish. |
| `test/halts.js` | With `run_js.py`: the townspeople stop in the middle of a step, again and again. A foot may come back a centimetre or two (it was 7 cm on average, up to 19, before `p.halt`), two or three steps each. |
| `test/stand.js` | With `run_js.py`: Wade stops at a curb from sixteen sides, 112 times. Nobody may end with one foot up and one down, tread on the spot, or stand with half a shoe over the edge. A quiet last step is fine. Run it after touching `shoeLevel`, `walkGround` or `offTheEdge`. |
| `test/steps.js` | With `run_js.py`: watches the feet of the townspeople at four places for forty seconds. No foot may jump sideways (a high doorstep shows as up to 0.1 m of height), none may stand half over an edge. |
| `test/guns.js` | With `run_js.py`: the guns from the footlocker to the save. Finds, draws, fires, loads, swaps shells, hits a dummy at three distances, and measures in every movement how far the gun is from both hands, the bend of the wrists, barrels in the body and the muzzle over the ground. Must end with "0 faults". Run it after changes to `08h*`, poses or the body. |
| `test/drowned.js` | With `run_js.py`: the Drowned, health and breath. Where they come out of the water, how their feet stand, the climb onto the dock, holding on, salt, iron, lead, flare and blade, a shot from the real gun, doors, five o'clock, running out of breath, fainting and Room 9, old and broken saves. Must end with "0 faults". Run it after changes to `08i*`, `08ha`, walking or poses. |
| `test/menu.js` | With `run_js.py`: the menu and the debug menu. The world stands, every line by keys, finger and gamepad, what is chosen lasts, every place of the debug menu can be stood in and walked away from. Must end with "0 faults". Run it after changes to `08k*`, settings, input or the sound buses. |
| `test/trunk.js` | With `run_js.py`: the trunk and Rook's counter. When it opens, that every thing is found by a finger, the arrows and the pad, that the words never cover what is chosen (`ALRGAR_WH=412x800`, `800x380`, `1280x720`), pockets and trays, nothing twice and nothing lost, saves, money. Must end with "0 faults". Run it after changes to `08l`, `08m`, `05lc`, `GAME.arms` or `GAME.trunk`. |
| `test/eyes.js` | With `run_js.py`: **the same things in first person**: car, trunk, gun, clue, Rook, cigarette, debug places, lost nerve, the Drowned, fainting. Whoever is put somewhere through his eyes must arrive there with the camera (`heroAt` moves both). Must end with "0 faults". Run it whenever something new moves or holds Wade. |
| `test/law.js` | With `run_js.py`: Suspicion. What counts as a crime and who hears it, the deputy's search, the talk and its answers, running, hiding, the siren, the sheriff, what he takes, Rook's lock, saves. Must end with "0 faults". Run it after changes to `08n*`, the traffic or people. |
| `test/sight.js` | With `run_js.py`: Second Sight. How slow the world gets, the price in Nerve, when it stays shut and when it lets go, who shows where and when, the weak places, nothing left behind. Must end with "0 faults". Run it after changes to `08j`, `07e`, the grade or the main loop. |
| `test/folk.js` | With `run_js.py`: Trust, prices, saying hello, the marks and the three strangers' cases with every way they can go wrong. Only one part: `sed 's/__ONLY__/lyle/g' test/folk.js > x.js` (trust, arne, lois, lyle, save). Must end with "0 faults". Run it after changes to `08o*`, people or talking. |
| `test/meet.js` | With `run_js.py`: chance meetings and sightings, the same way (places, curtis, lottie, brenda, dog, ferry, dance, self, save). Fades there use the real clock, so the test waits for `HERO.locked`. |
| `test/salt.js` | With `run_js.py`: every place that takes a line, the width of a line on the pier, the Drowned at it and round it, rain, saves, Rook. |
| `test/story.js` | With `run_js.py`: plays every mission from start to finish with made-up walking and buttons, once as it is and once with every scene skipped, loads the save of every part, tries every part again, and checks what is left behind. Must end with "0 faults". Only one: `sed 's/__ONLY__/P0/g' test/story.js > x.js`. |
| `test/faces.py CACHE OUT.png names [mouth\|eyes]` | The faces of the cached people with open mouths or closed lids. |
| `test/names.sh` | Reads the whole game for names used before they exist and names nobody knows. Such a slip only shows when that very line runs (the gun shook with low Nerve and the picture stopped). Must say "0 faults". Run it after every build. |
| `test/arms.js` | With `run_js.py`: which share of the forearms disappears in the coat while Wade stands, walks and runs. Up to about 40 % is a sleeve lying against the coat; more looks like an arm growing out of a pocket. |
| `test/lab.js` | With `run_js.py`: the lab without pictures, every body in every movement. `ALRGAR_Q='&lab=wade:0:99,vest:0:99&sec=5'` picks bodies, first and last movement, seconds. Prints how much of either arm is in the body, how deep, and jumps. |
| `test/labfilm.py out.png who "Name;Name" times [yaws [far [red [w h]]]]` | **Films a movement in the lab** from several sides as one contact sheet. Look at this after every change to a pose: numbers do not see what looks silly. |
| `test/hands.py out.png who "shape;shape" [size ["thing:grip;…"]]` | **A hand close up** from four sides with the thing in it. `name=js expression` instead of a shape tries a new one without a build; `HANDS_JS=file` runs a script first. Look at this whenever somebody holds something new. |
| `test/broken.js` | With `run_js.py`, on `low` **and** `medium`: looks for numbers that are none (0/0) in the lists of lamps from 3,759 places and in finished pictures. Every count must be 0. |
| `test/ledger.py out w h preset what…` | **Pictures of the Ledger and of the closer looks**: page ids, `turn:0.4`, `few`, `new`, `all`, `look:<clue>:<seconds>`, `hour:<h>`, `run:<js>`. Look at a changed clue by day and at 21:00, upright and wide. |
| `test/ledger.js` | With `run_js.py`: draws every page and lists words that overlap or leave the paper, and names on the map that touch. Must end with "0 faults". |
| `tools/make_page.py FOLDER/index.html [esbuild]` | Makes the copy for the hosted page: a small `index.html` with the squeezed code and `alrgar-1.txt` to `alrgar-4.txt` beside it with everything else, fetched with a progress line and three tries each. All five files go up together. Run `test/phone.py` on it with `ALRGAR_HTML` first; it serves the text files from the same folder |
| `tools/pack92.py` | Packs `assets/` into the page; both builders call it. Without Python `build.sh` falls back to base64, a megabyte longer (too long for the page limit by now) |
| `tools/make_moves.py cmu.h5 OUT/moves.bin tools/moves.json` | Makes `assets/people/moves.bin` from the free CMU recordings (which takes, in `tools/moves.json`). Needs numpy and h5py; the 477 MB source is not in the repository (address in its header). |
| `tools/make_sketches.py shoot DIR [ids]`, then `draw DIR [ids]` | Makes the pencil sketches (`assets/ink/*.webp`): photographs the clue through its own `look`, then draws it. Run both for a clue whenever its look or the thing itself changes. |
| `ALRGAR_HTML=old.html` | Before any test: runs it on another build, to compare old and new. `ALRGAR_TOUCH=1` opens it like a phone, with the thumb buttons; `ALRGAR_Q='&hide=0'` adds to the address. |

**Audit baseline** (keep it here or better): every count is 0 except this one:

- `houseStilts` 22: houses on slopes with daylight basements; accepted.
- `roadTerrain` must stay 0. The ground mesh (3 m cells, 4.5 m on phones) is pressed down under roads, turning circles and every `PLATFORMS` floor by `pressGround` in `04_world_terrain.js`. Heights on the drawn ground come from `drawnHeight`, not `terrainHeight`.
- `site` is a new count (checkpoint 5) and must stay 0: nothing but the motel's own parts may stand on an oriented building site (`SITES`).
- The Highway 9 south house seed (`placeHousesAlong(R('hwyS') … seed: 94`) was changed from 91 when the motel claimed land, because the displaced houses re-rolled the placements down the road and added stilt houses. If you move the motel again, re-check `houseStilts` and try other seeds.

## Architecture

All the files in `src/` are concatenated into one `<script type="module">` (see `src/ORDER`). They share one module scope, so everything is a global inside that module.

| File | Responsibility |
| --- | --- |
| `00_head.html` | Header comment and changelog, CSS, loading screen, import map, the module start |
| `01_config.js` | Graphics `PRESETS` (light pool sizes, rain counts and so on), settings, math helpers (`clamp`, `lerp`, `smooth`, `mulberry32`, `fbm`) |
| `02_textures.js` | Procedural canvas textures (`TEX.*`, noise sets `NZ.*`) and `toTex` |
| `02a_assets.js` | Unpacks the scans (`SCAN.*`), people and rooms. `SCAN_CAL` and `scanGain` set how bright a surface really is |
| `03_render.js` | Renderer, AgX tone map, height fog (`FOGU`), sky shader (`SKYU`, includes fog), `wetMat()` wet-surface material (puddles, ripples, planar reflection), light anchor pool (`LIGHTS`), `FogLightPass` volumetric glow, bloom and grade |
| `03b_batch.js` | Draw-call batching: size classes, chunks, `solidBucket`, `addStatic` (receives shadows, casts none), `instanced`. `packStatic` stores the town in half the memory (shared corners, 4-byte normals, half-float colours) |
| `03c_farlights.js` | **Every lamp that is not one of the few real lights** (street lamps, porches, pumps, headlights): a half-size pass after the scene works out their light from the depth picture (`farLights`), matched to the real lights by the known sky light (`hemi`), and gives them their glow (`farHalos`). A lamp's share fades as a real light takes it over (`a.real`). Costs nothing by day; `?far=0` or `FARL.on` turns it off It is too coarse for a face: in a scene it leaves out what is nearer than 3 to 8 m (`uShot`), and at a hard cut the real lamps change places at once (`LIGHTS.cut`) |
| `04_world_terrain.js` | `ROAD_SPECS` (all roads as spline control points), road sampling, `syncJunctions`, terrain (`baseHeight`, `terrainHeight`, `groundHeight`, `shoreX`, `mainlandX`), graded lots (`addFlat`), occupancy grid `OCC`, `COLLIDERS`, `PLATFORMS`, `RAMPS`, `Bucket` (merged static geometry) |
| `04c_wall_heights.js` | Generated: `c.top` (height) and `c.thin` for every collider, so the camera behind Wade looks over low things and never sits inside a wall |
| `04b_kettle.js` | **Mount Kettle.** It fades into the exact piece of sky behind it (the sky shader, stopped before it writes), so it is always visible over the ridge. `KETTLE.glow` is how awake it is (0.6 now, 1 after the prologue), the crater beats like a heart after dark, a lamp burns in the fire lookout from 1:36 to 3:24. For tests: `KETTLE.force` (beat), `KETTLE.lampOn` |
| `05a_room_table.js`, `05a_windows.js` | The rooms behind windows (`ROOMS`, rendered by `tools/make_rooms.py`), the glass shader, curtains, lettering on glass |
| `05_world_town.js` | `Frame` builder, shop buildings (`SHOPS`), sign and neon atlases (`signUV`, `neonUV`), window glass with interior mapping (`TOWN.glass`, `GLASSU`) |
| `05m_storefronts.js` | The shopfronts, and the part builder everything newer uses: `MeshBits` (`bar`, `face`, `strut`, `ring`, `taper`), `subFrame`, `wallPanel`, `sashWin`, `shopDoor` |
| `05n_props.js` | Street props, `lathe`, `roundBox` |
| `05b_world_street.js` | Main Street furniture, wires, `finishTown()` (builds every bucket) |
| `05l_cars.js` | All cars: bodies, glass, wheels, drivers, `placeCar` |
| `05la_deacon_inside.js` | **Inside the Deacon.** `deaconCabin(k)` builds dash, dials, wheel, benches, doors and headliner with the tools `carBuild` hands it; `dashSheet` paints dials, badge, radio and wood; `dashBits`/`moveBits` are the needles, clock hands and wipers (`WIPER` holds their pivots and stroke). `DASH.at(x, t, h)` is a point on the windshield, `DASH.pane` all its glass for the rain. Materials: region 10 is the cabin (`aSurf.w` = its daylight), 11 the same lit with the lamps |
| `05lb_deacon_door.js` | The driver's door, cut out of the finished body by `cutDoor(k)`: three pieces (skin, inside, glass) in the car's own space, drawn with `doorTurn(DRIVE.door)`. `DOOR` holds hinge, handle, edge and sill; `doorPoint(p, a, out)` is a point on the open door |
| `05ld_gus_truck.js` | The cab of Gus's truck from inside (`GCAB`: seat, notebook, pencil, the rings he draws) and the truck on the diner's lot. Only there while `STORY.truck` |
| `05c_world_houses.js` | Neighbourhood houses (`planHouse`, `buildHouse`, `HOUSES`), fences, mailboxes, power poles (`polesAlong`), street signs |
| `05lc_deacon_trunk.js` | The trunk: `cutLid(k)` cuts the lid out of the body with the same knife as the door (`carKnife`) and builds what is under it (tin, latch, lamp, gutter, walls, wheel wells, plywood, blanket, trays, Danny's box). `LID.a` is how far it stands open (0 to `LID.max`), `BOOTAT` where each thing lies, `bootSheet()` its picture sheet (its lower right corner stays white). `sky(v)` is daylight and must stay at or below 1 |
| `05cb_yards.js` | What people keep in their yards (`YARD_KIT`: boat on a trailer, crab pots, satellite dish, washing, garden, leaf bags…), lawn signs (`lawnCell`) and the yellow ribbons for Becky on the poles (round the side of the pole when a poster hangs on it, `p.paper`). Runs after the dogs, only on free ground; the forest keeps clear of `YARDS.spots` without re-rolling. `test/run_js.py` with `YARDS.spots` lists where everything stands |
| `05o_houses.js` | House parts: roofs, porches, steps, railings, chimneys, fences, mailboxes |
| `05p_civic.js` | Gas station, school, church; steel sash, pumps, cut-out letters (`cutLetters`), `linePaint` |
| `05pb_school_grounds.js` | Sidewalk, front walk, fence, crossing and signs at the school, `SCHOOL.trees`, and its people by the hour (`schoolFolk`: before the bell, recess 10:15 to 11:36, home time). Built after the houses, so it moves nobody. `besideWater(z, e, side)` gives a spot beside Water Street; `zoneSign` finds a free one |
| `05q_harbor.js` | Marina, boats, harbormaster, cannery |
| `05r_mill.js` | Walk-in sawmill, burner, chain-link fence, water tower |
| `05t_ferry.js` | The Old Ferry Dock: landing, transfer span, lifting frame, wing walls, ticket shed, the Constance stone. `FERRY.end` and `FERRY.locket` mark where Molly stands and where the locket sits |
| `05u_park.js` | The Loggers' Memorial, the walk-in bandstand, the diner's pay phone (`gusPhone`), and `sideDress()`: doors, windows, meters, gutters and fire escapes on the exposed side walls of the shops. The memorial's fourth tablet is blank on purpose |
| `05ua_phone.js` | The pay phone at the diner as a thing to use: `PAYPHONE`, `phoneHook`, `phoneDial([5, 4, 7])`, the cord, the swinging receiver, `phonePose` for whoever stands at it |
| `05v_rooms.js` | `Room`: light for a walk-in room. Build between `R.begin()` and `R.finish()` with the `r…` finishes (`rVinyl`, `rChrome`, `rWood`…) as buckets, name the lamps, windows and big blocks, and every corner gets its lamp, bounce and sky light worked out once at load. `R.level` dims the lamps, `R.night` the night lights. Chrome reflects a picture of the real room. `roomFill(material)` gives people and doors inside the room its soft light. The building may be turned; at most six rooms |
| `05w_diner.js` | Inside the Lantern Hours: `DINE` print sheet, booths, counter, back bar, jukebox, kitchen behind the hatch. Canon: the clock stopped at 3:12, booth six is reserved, the man at the counter eats plain celery |
| `05x_motel_inside.js` | Inside the Driftwood: `DRIFT` print sheet, repeating surfaces (`driftTex`: wallpaper, shag, linoleum…), `officeInside()` (Lorraine, the glass, key rack, a clock that shows the game's time, the fishing show), `room9Inside()` and `bath9Inside()`. Helpers worth reusing: `pineWall`, `gridWall`, `tileWall`, `softLoft` (smooth rounded shapes from rings), `drape`, `drapedCover`, `tvSet`, `tableLamp` |
| `05s_cemetery.js` | Pioneer Cemetery: the list of graves (`GRAVES`), stone carving, iron, the Ashgrove tomb |
| `05d_world_greenery.js` | Deciduous trees (`makeDecidGeo` kinds: 0 maple, 1 alder, 2 roadside maple leaning over the road), `YARD_TREES`, shrubs, rocks, driftwood |
| `05da_shore.js` | The beach: driftwood that rests on sand, boulders and other logs (`restLog`), sticks, the tide's line of weed, and the edge of the sea (`buildSwash`: shallow water, waves, foam), and what grows on the bank above it (`buildBank`). |
| `05e_world_harbor.js` | `pilings`, `segBox` (shared by older waterfront parts) |
| `05f_world_landmarks.js` | Ball field, graded pads, `buildLandmarks()` |
| `05g_world_history.js` | Ghost signs, corner-building side walls, the historical marker (1885/1889), memorial park, bandstand, chain-link wire |
| `05gb_ruin.js` | The Cascade House (1891), the hotel that burned on October 31, 1922: foundation laid stone by stone, steps, two-storey chimney, tub and bed, on the open lot at the south end of Main Street (`RUIN.F`). A candle burns in the upper hearth from 2:37 to 3:14. `shadeBits` colours a `MeshBits` point by point, `fieldStone` makes one laid stone |
| `05h_world_october.js` | Pumpkins and jack-o'-lanterns, corn stalks, leaves, posters (MISSING: Becky Lindquist, curfew…), bent round the poles by `addPoster(…, pole)`, festival banners |
| `05ha_scarecrow.js` | The scarecrows (`CROWS`): cloth surfaces from formulas (`surf`), one sheet with plaid, denim, burlap face, straw and hat. Crows sit on their arms by day. From 0:30 to 4:30 they turn to face the player, but only while out of view (`updateCrows`) |
| `05i_world_north.js` | **Checkpoint 4:** the Lantern Hours Diner, Highway 9 roadside dressing, the Widow's Span, the storm checkpoint, the Old Ferry Dock and its mud path, edge blocks, `updateNorth()` |
| `05ic_coast.js` | The mainland's kilometre of Highway 9 for P1: `COAST`, rails, maples, poles, signs, the Clearwater billboard, the slide. **`coastSet(open)`** opens the road and the checkpoint (P1) or puts the slide and the barrier back; `loosely(gate, fn)` makes whatever `fn` builds a group of its own that can be put away |
| `05ia_span_ends.js` | The ends of the Widow's Span: abutments and bridge seats, arched parapets, the 1931 end posts with their lanterns, sidewalk ramps, joints, the pipe railing. `agedCast(geo, colour, foot, seed)` colours old cast concrete with streaks and moss. `roadsideDress(…, bridge)` bolts the guardrail to the posts |
| `05j_world_motel.js` | **Checkpoint 5:** the Driftwood Motor Lodge: site and frame `MOTEL.F`, oriented colliders and floors (`obbOf`, `colO`, `platO`), the motel's own sheet atlas (`mcell`), the 12-room L (`roomFront`), the shell of Lorraine's office (walk-in, real glass, hinged door and bell; its inside is in 05x), the pole sign with the dead "A", the lot, the back lot and Gus's truck under its tarp |
| `05k_world_motel_rooms.js` | Room 9's shell, door, salt lines, curtain, fogged mirror, the shower that runs by itself, the dying porch bulb (its furniture is in 05x), `updateMotel()` (sign stutter, office hours and door, shower, buzz, `STATE.indoor`) |
| `05y_cabin.js` | **Checkpoint 8:** Hollow Pine Woods. `CABIN`: the site at the end of Logging Spur 4, Gus's A-frame from outside (roof, boarded glass with the painted mark, deck, steps, door), the yard (wood, radio mast, outhouse), `spurDress` (gate, SPUR 4 board, log deck, fallen fir), and the night events in `updateCabin`: knocks, the door that opens by itself, small wet footprints, the soaked page, eyes at the tree line. The kerosene lamp on its chain: `GAME.lamp`, `CABIN.lampK`, `CABIN.dead = true` keeps it out for the story; it burns till morning. `CABIN.keep` holds the door shut after he has salted it. For tests: `CABIN.open`, `CABIN.haunt`, `CABIN.gaze`, `CABIN.quiet` |
| `05ya_cabin_inside.js` | Inside the cabin (the sixth and last `Room`): loft, stove, footlocker with Old Testament, the spirit box on the map table, rotary phone, every picture frame turned to the wall, salt lines. Clue positions are in `CABIN.clues`. Daylight inside comes up when you step in (`CABIN.room.o.sky`) |
| `05yb_boughs.js` | The road to the cabin closes in: `spurFirs()` (eight old firs close to the ruts of Spur 4) and `BOUGH`, boughs that hang over the ruts, are lifted by the Deacon or by Wade and scrape along the roof |
| `06_world_nature.js` | The fir forest (instanced near trees plus impostors), scattered with `OCC` and the openness field |
| `06b_undergrowth.js` | Ferns, salal, litter, grass blades near the camera |
| `07_weather_time.js` | Time of day (`STATE.hour`), lighting keyframes (`LOOK`), fog, light group levels, rain and wetness |
| `07b_life.js` | Traffic (routes, circuits, U-turns, the sheriff), chimney smoke, `updateLife()` |
| `07c_people.js` | Who is where and when: walkers, still people through `st()`, the Watcher |
| `07e_folk.js` | The people themselves: 23 dressed bodies, skeleton, poses, feet on the ground. `FOLK.hold = [left, right]` (set by a pose every frame) closes hands that hold nothing special: 0 loose, 1 half, 2 a fist. Everything else about fingers: `07eg_fingers.js`. In the shader: `SKIRT` keeps the skirt of a coat outside the thighs, `CREASE` folds elbows and knees at a plane instead of letting the halves pass through each other; columns 56 to 67 of the bone texture feed them (`folkLegs`, call it after every `folkBones`) `folkSun`: up to a shadow map of 2048 a whole body asks for its shadow in one smooth way, or a face breaks into patches at the edge of a shadow |
| `07ea_hats.js` | The hats: one cloth sheet (`hatSheet`), one shape per kind (`hatGeo(kind, fine)`), near and far versions. Half-clear parts of the sheet (the mill's badge) keep their own colour |
| `07eb_walk.js` | **How everybody walks and runs, Wade included.** A foot that carries is locked to one spot of the ground (`p.g.x/z`) until it lifts; step length and pace come from speed and leg length (`gaitAt`), the shoe rolls heel to toe (`ROLL`), turns, starts and stops are made of steps (`walkStep`), standing and walking flow into each other (`townPose`, `poseMix`). `p.halt = { x, z, yaw }` says where somebody will come to rest: the feet go straight there while the body is on its way, a foot that has nearly landed keeps its place (`g.keep`), and he rolls off the foot behind him. `haltRun` finds that place |
| `07ec_faces.js` | **Living faces**: blinking, eyes that look at `p.gaze` (a place, a person or a function), `p.mood = { smile, brow, lids, mouth, nod, tilt }`, `p.headK` (how much of the look the head does), a mouth that follows the voice. Column 68 of the people's data picture; `aGrip.w` above 0 moves with the mouth, below 0 with lids and brows |
| `07ed_clear.js` | **Arms beside the body.** `bodyShape(K)` feels once how far the clothes of a body reach at every height; `armsClear(K, p)` runs after every pose and lays both arms beside whatever they went into; `armsInside(K)` measures what is left. `slimBody` makes hips and padded sleeves a little narrower when a body is unpacked. A hand that holds something sets `ARMS.fix` (`gripTo` and `fIK` do it) and keeps its place while the elbow looks for room |
| `07ee_moves.js` | **Real movement.** Hips, spine, shoulders, head and arms of recorded people, by speed (`moveStride`), and people standing about (`moveIdle`); `moveOn` lays it on the pose. The feet stay with `07eb_walk.js`. Data: `assets/people/moves.bin` |
| `07eg_fingers.js` | **Real finger joints.** Every finger has three, the thumb its own two turns. A shape of the hand is 20 numbers (`HANDS`: loose, half, fist, open, flat, point, tube, thin, thick, trigger, trigRev, rim, drum, mug, can, paper, zip, cig, coin, pen, tips, claw …). Most are worked out once for each body: `fgWrap` closes the fingers round a round thing until they touch it, `fgReach` brings finger ends to places, `fgThumb` puts the thumb on. The shape belongs to a grip (`.sh` on what `gripAt`, `tubeAt`, `fistOn` return); `gripTo` opens the hand on the way and closes it on arrival (`fgTo`), `fgSend` sends the joints to the graphics card |
| `07f_animals.js` | Bodies of the dogs (four breeds, five coats), crows and gulls: smooth flesh from rounded shapes (`Flesh`), skeleton and gaits (`dogRig`, `poseDog`), fur in shells, the feather sheet |
| `07g_animals_live.js` | What they do: birds on `PERCH` places (flush, fly, land again), the dusk stream of crows, walked dogs and leads, porch dogs, dog houses and chained dogs (`KENNELS`), wing and gull sounds |
| `07h_deer.js` | Black-tailed does. `deerHere([{ x, z, yaw, size, out, hold }])` puts them somewhere (missions), `deerGone()` takes them away; they graze, look up, leave in bounds, and their eyes shine green in headlights and flashlight |
| `07d_mystery.js` | Sigils, the flickering cemetery lamp, the ringing payphone (`MYST.booth`, now the diner payphone), town sounds |
| `08a_player.js` | **Wade, the player.** `HERO` (place, speed, camera, flashlight), `ME` (his eyes), gait with feet on the ground (`heroPose`), camera arm (`heroCamera`, `boomClear`, `sameRoom`), stopping (`heroHalt`: he finishes the step he is in), walls (`wallAhead`: he brakes before them, goes along them, or takes the smallest free step round a post or the corner of a bed; `H.way` is the side he chose), `H.dock = { x, z, yaw }` (the exact spot he is about to stand on), flashlight from his hand (`heroTorch`), gamepad, `ACTIONS` (push `{at, r, label, on, run}` to offer something to use) |
| `08e_deacon.js` | **The Deacon.** `DRIVE` (`D`) is its state, `DK` its measures. `carRun` moves it (four wheels on the ground, grip by surface in `GROUNDS`, handbrake), `carBump`/`boxHit` stop it at `COLLIDERS`, trunks and cars, `carCamera` follows, `drivePose` and `wadeAtWheel` seat Wade and lay his hands on the rim, `driveEnter`/`driveOut` change between walking and driving, `deaconInWay` tells the traffic about it, `carDodge` makes people step aside or walk round it. Left stuck and far away, it is towed back to Main Street |
| `08ea_deacon_rain.js` | **The Deacon in the rain.** `WIPES`: the wipers (`k` below 1 lets the story slow them) and when each angle was last wiped, so drops come back in the right places. `DROPS`: a picture of the glass from the seat (red and green: how a drop bends the view, blue: shade, alpha: breath on the glass, `uBreath`), which `GradeShader` **and** `FinishPass` use to bend the finished picture. `SPRAY`: mist from the wheels of the Deacon and the three nearest cars, by wetness and speed |
| `08eb_deacon_inout.js` | **Getting in and out.** `DRIVE.act` is what is going on (`walk` to the door, `in`, `out`). `IOT` are smooth lines over time for hips, bend, tilt, head, hands and door, found by a search that keeps head and shoulders out of the roof and the door post, the head upright and everything slow; `ioRate` is the pace, `IOT.cant` tips the neck. The feet are planted one by one (`ioFeet`). `ioLook` brings the camera round so that the car never hides him; whoever turns the view keeps it. `ioView` is the calm view through his eyes. No room for the door: the quick way (`driveEnter(true)`) |
| `08ec_deacon_dents.js` | **Dents and repair.** `DENT`: up to ten hollows in the car's own space, used by the car shader (`carPatch`) to move the body and to turn the light on every pixel. `dentHit` places one from a crash, breaks lamps, cracks the windshield (`crackGeo`); `dentStep` makes steam and misfires, `dentPower` how much of the pedal arrives (never zero). Olsen mends it from 7:00 to 19:30, at his bay or by asking him at the pumps; `deaconFix()` does it at once |
| `08_camera_ui.js` | Walk and fly camera, collisions, `SHOTS`, HUD (zone names), the panel, keys, touch |
| `08b_title.js` | The title screen: slow live shots of the town behind the name (`TITLE.shots`), cut through black; `titleEnd` puts the player where they belong |
| `08c_edge.js` | The edge of the map on foot: 58 m behind the last road or building the fog rises, the sounds die, and the walker comes out facing town again. `EDGE.k` is how thick it is, `edgeDist(x, z)` the distance it goes by. `test/run_js.py test/edge.js` draws the line and walks into it. Not active when flying |
| `08d_lost.js` | What happens when a phone takes the graphics chip away: "The lights went out", then a fresh start at the same place (`placeNow`, `placeTo`) |
| `08f_game.js` | **What has happened so far, and the save.** `GAME`: day, pages (`seen`), places on the map (`zones`), things taken (`took`) and carried (`have`), cash. `saveGame(kind)` writes it with the place and hour into localStorage (`SAVE.key`, with the one before beside it); it runs when something is written down, when the page is put away and every two minutes. A new version number needs a step in `SAVE.up`. `passTime(hours)` moves the clock and the day; `buildBeds` offers sleep in Room 9 and at the cabin |
| `08fa_clues.js` | **What Wade stops for.** `CLUES`: place, reach, the camera's closer look (`look`: from, to, lens), `dim` (put the flashlight on in the dark), `ev` (stops lighter or darker), `on` (when it is there). `lookAt(id)`, `lookDone()`, `lookStop()` (at once). In a close look the flashlight is held beside the camera, not in his hand |
| `08fb_ledger_text.js` | Everything written in the Ledger: `PAGES` (one per clue, with Gus's red remarks), `GUS_RULES`, `BEASTS` (which pages unlock an entry), `THINGS` |
| `08fc_ledger_draw.js` | Draws a page as a list of strokes, so the same page can be written line by line or shown at once: paper, ink, red pencil, sketches, coffee rings (`CUPS`), torn pages |
| `08fd_ledger.js` | **The book itself**: one or two pages, turning leaves, tabs, the page he is writing on during a closer look (`CARD`), what he takes with him (`TAKES`) |
| `08fe_map.js` | The hand-drawn map: roads from `ROADS`, rows of shops and houses, names that find their own free spot (`mapNames`), places he has been (`PLACES`) |
| `08g_nerve.js` | **Nerve and the flashlight battery.** `NERVE` is how he is doing (`low` 0..1, `eerie`, `jolt`), `GAME.nerve` the number (0 to 100). `nerveFlow` lets it fall in the dark and near `EERIE` places and come back in light and with music; `nerveShock(n)` is a fright, `nerveGive(n)` a help, `SCARES` the frights the world gives by itself. `CELL_LIFE` is how long a battery lasts, `flashKey` the switch, `freshCells` a swap. `nerveStep` sets `uFear` and `uPulse`, which the grade **and** `FinishPass` draw (dark closing in, blur, heartbeat). Also here: `coldBreath`, `airPuff`, `heroMouth` |
| `08ga_whispers.js` | The whispers (`WHISPERS`), recorded as `assets/voice/W_*.ogg` |
| `08gb_nerve_sound.js` | What he hears: heart, shock, whispers, steps behind him, a far telephone, and all the small near sounds (switch, batteries, lighter, breath, cup, till). Each has a part above 300 Hz, or a phone speaker plays nothing |
| `08h_gun_models.js` | **The guns as things**: `GUNS` (where hands, hinge, breech and muzzle are, along +z), `SHELLS`, `gunProps`. `rBox` stands on its foot, so the box helper here centres it |
| `08ha_guns.js` | **What the guns do**: `GAME.arms` (`newArms`, `readArms`), `GUN` (state), `gunWant(id)`, `fireKey`, `gunReload`, `shellPick`, `gunStep(dt)`, `gunRay`. `FOES` are the ones a shot can hurt: `{ pos, high, wide, gone, struck(what, share, dist, y) }`. He never points a barrel at townspeople (`S.friend` lowers it); `peopleScare(x, z, r)` makes them run |
| `08hb_gun_hands.js` | **How he holds them**: `GUNHOLD` (on the back, ready, running, one-handed, loading), `gunAimHold`, `fistOn` (the hand follows the forearm; right hand on a stock: thumb forward, knuckles DOWN), `gunPose`, `gunDraw`, and the strap `slingMesh`, cut round the coat and hung from the coat's own bones |
| `08hc_gun_ui.js` | Weapon wheel (`TIMEK` slows the world), cross, shells, the phone's gun buttons |
| `09ae_gun_sound.js` | Shot, echo, hinge, shells, hammer, blade |
| `08i_drowned.js` | **The Drowned.** `drownCall(n, x, z, { near, far, gap })` lets n of them come out of the water near a place (missions use this), `drownOne(x, z)` is one, `drownClear()` takes them away. `drownWild()` sends them by themselves between eleven and four while he is near the shore (`DROWN.wild = false` stops that). States: come, lunge, grab, reel, kneel, fall, climb, leave (`drownMove`). They walk on the sea bed (`drownBed`, because `groundHeight` stops at the water), climb one open edge (`drownLedge`, `openEdge`, `drownClimb`), never under a low deck, never into a room. `drownStruck` says what a hit does: salt staggers, twice salt kneels, iron ends it, lead and buckshot do nothing |
| `08ia_health.js` | **Health and breath.** `hurt(n)`, `healed(n)`, `heldStart`/`heldEnd`/`heldPull` (somebody has him), `runTop()` (how fast he can still run), `faint()`: he wakes in Room 9 at half past seven, ten dollars poorer. By itself health comes back to half; the rest is food or a bed. `HP.god` turns harm off |
| `08j_sight.js` | **Second Sight.** `SECOND.k` is how far he is in (not `SIGHT`: that is the culling in `03b`). `stepReal(dt)` runs the world at `min(TIMEK, SECOND.slow)`; he himself is quicker (`SECOND.hand`). Colour goes in the grade (`uSight`), red stays. `sightAdd({ at, who, h, kind, r, shy, yaw })` adds somebody or something that only shows there: `at()` gives the place or null (missions: the locket is `kind: 3`). The dead are ordinary bodies drawn with `p.ghost` into a **picture of their own** (`DEAD.scene`, `DEAD.rt`, `sightPicture()`), which the grade lays over the finished one, so walls and water never hide them and nothing in the world's own depth changes. Wade and what he holds are drawn there in black, so he covers them. `WEAK`: throat, heart or under the ribs, by `seedA`; `weakHit()` decides for `gunFire` |
| `09af_drowned_sound.js` | Wading, wet steps, salt, iron, the climb, his breath |
| `09ag_sight_sound.js` | In and out of Second Sight, the ringing glass while it lasts (more of it the nearer somebody dead is), the town behind a wall (`AUDIO.sight`) |
| `08gc_handy.js` | **What his hands do**: smoking and drinking as a list of steps (`HANDY_WAY`: from one grip to another), `drinkIt(item, give, hot, from)`, the flashlight prop (`drawTorch`). `GRIP` holds where each thing sits in the hand Through his eyes only his forearms are drawn (`armsDraw`, `armsOnly`), moved by `EYEARM` so that the hands lie in the picture |
| `08k_menu.js` | **The menu.** `MPAGES` are its pages, each a list of small objects: `slide` (a number in SETTINGS), `flip` (yes or no), `pick` (one of a list), `act`. A new setting is one line there, a default in `SETTINGS` (01) and a range in the check below it. `menuMay()` says when it may open, `menuFrame()` runs in place of a step of the game, `MENU.fresh = 3` draws the standing picture again. `reloadHere()` starts the page again with him where he is |
| `08l_trunk.js` | **The trunk in use.** `GAME.trunk` is what lies in it, `GAME.arms` what he has on him, `POCKET` and `TRAY` how much fits. `BOOTS` has one entry per thing (`arm`, `shell`, or only to look at). `bootOpen()`, `bootShut()`, `bootTake(id)`, `bootPut(id)`, `bootPick(id)`; it borrows the closer look (`LOOKC.id === 'trunk'`), `bootDraw()` lays out the guns and shells, `bootLamp()` is the lamp under the lid |
| `08m_rook.js` | **Rook's Hardware.** `STOCK` is what he sells (name, price, how many, what he says), `rookEnter()` goes in from eight till nine. It is a page of the menu (`ROOKPAGES`) with the shop window as its picture |
| `08n_talk.js` | **Talking and holding.** `talk(steps, { at, end, wait })` plays a scene: line IDs, pauses (numbers), functions (may return more steps), `{ ask: [[label, steps, on]…], sec, none }` for answers, `{ till, sec }` to wait. `at` says where each speaker stands (`{ eli: () => pos }`); Wade turns to them and `talkFrame` puts them beside his shoulder. `talkStop()` ends it. An `ACTIONS` entry with `hold: seconds` must be held (`HOLD`), with `work` his hands do it, with `stand` he walks there first |
| `08na_lines.js` | `LINES`: every spoken line outside the radio, by ID: `[who, subtitle, how to say it, filter]`. `tools/make_voices.py` reads it; a line without a recording shows its subtitle |
| `08nb_law.js` | **Suspicion.** `suspect(n, x, z)` adds at once, `lawCall(n, x, z)` when somebody has phoned, `gunHeard` for shots. `GAME.law.heat` 0 to 3.3, its whole part the stars. One and two stars: Haskett comes in the cruiser (`c.law` takes traffic car 0 over), searches with the spotlight, talks from the car. Three: Tallman stands beside it and waits. `LAW.hush = true` keeps everybody away (missions). `openLine(a, b)`: can somebody see him |
| `08nc_work.js` | **Work for his hands** (`WORK.kind`: `pry`, `pour`, `dig`, `engine`, `key` at `WORK.at`, `wipe` at `WORK.wipe` on the mirror), `walkTo({ x, z, yaw, then })`, and Rook's door at night (`rookBreak`, the card behind the glass next morning). `WORK.eyes`: he played through his eyes and gets that view back afterwards (`viewTo(v)`) |
| `08ib_rise.js` | The Drowned out of deep water: they rise beside the floats of the marina and pull themselves over the edge (`drownEdges`, `riseAt`) |
| `08o_town.js` | **Trust** (`GAME.trust`, `trust(n)`, `trustLevel()`, `priceOf(c)`) and what people say when he says hello (`HELLO`) |
| `08oa_marks.js` | **Letters in the world and on the map**: `MARKS.list.push({ id, sign, at, on, far, goal, up })`. "?" for strangers, A, J and G for the story; `goal: true` keeps it at the edge of the picture |
| `08ob_strangers.js`, `08oc_lois.js`, `08od_lyle.js` | **The three strangers**: Arne at the marina, Lois at the pay phone (the grave that can be dug up), Lyle who walks in his sleep. `GAME.folk[id]` 0 to 4 |
| `08oe_meetings.js` | **Chance meetings** on the highway (`MEET`), and `RIDE`: whoever sits beside him. `RIDE.seat(kind)` puts somebody there for a mission |
| `08of_sightings.js` | **Sightings**: the ferry at 3:12, the dancers in the bandstand, his own double. No marks, no page |
| `08og_salt.js` | **Salt lines.** `SALT.L` are the lines there are, `SALTAT` doors and sills (`GAME.salted[id]`), `saltAll()`: the cabin is shut. `saltBar(…)` is the line somebody would step over, `saltWay(…)` the way round it. `SALT.want = true` offers a line anywhere (missions). `GAME.have.sack` counts lines |
| `08q_story.js` | **The missions as data, and what plays them.** `MISSIONS.push({ id, name, who, day, hour, rain, fog, parts: [{ id, set, steps }], done, build, clean })`; its header lists every kind of step (words, objective, scene, camera shot, black, card, cues). A part is a checkpoint: `set()` puts the world right when somebody starts exactly there. `STORY.cast` are people who only play in a scene (`actor({…})`), `tickOn(id, f)` runs every step until `tickOff`, `playAs('gus')` changes who is played, `storyJump(m)` is the debug menu's way in, `storyRetry()` the last checkpoint. While a mission runs: clock slowed to `drift`, no deputies, no wild Drowned, no strangers |
| `08qa_p0.js` | P0 Long Distance |
| `08qb_p1.js` | P1 Coast Road: the drive in (`P1S.rt` is its route, `P1S.sign` where the town sign stands), the radio's scenes, the opening credits, the girl on the bridge (`P1S.girlS`; three ways past her: stop, past, through), the handprint, Eli at the checkpoint |
| `08qc_acting.js` | **Acting.** `acts(p, { sit, seat, desk, lean, side, look, nod, tilt… })` gives somebody a body that plays a scene, `actTo(p, {…}, sec)` changes it smoothly, `handTo(p, ±1, name, sec, arc)` moves a hand from one of `HOLDS` (rest, mug, sip, pot, tips, hat, fork, stalk, lap, cig, knock, carry, palm, show) to another, `smokes(p, s, every)` lets somebody smoke, `actNow` ends it at once. `eyesOn(p)` is a gaze at somebody's eyes, `walkAlong(p, [[x, z]…], v, then)` a walk with real steps. An elbow that would go through the table (`desk`) is lifted. `heldM` is where a held thing is, `headAt`/`headV` a point and a direction of the head as it was really drawn `heldM(…, 'pinch')`: something flat between thumb and first finger; `ac.at.show` says where he holds it up |
| `08qd_p2.js` | P2 Bottomless Cup. `dn(x, y, z)` is a point in the diner's own space, `CUTS` the camera places, `P2S` its state. The answer lies in `GAME.story.picks.p2` (`defuse`, `antagonize`) |
| `08qe_p3.js` | P3 Room Nine. `rn(x, y, z)` is a point in Room 9's space, `mo(…)` one in the motel's (y from the office floor), `r9Yaw(a)` / `moYaw(a)` a direction there. `SHOT3` the camera places, `P3S` its state, `roomNext()` decides what comes next from what he has seen (five clues in any order, the shower after the corkboard, the tape when he has looked at it). Picks: `r9` (door open), `tape`, `shower`, `shears`, `jerky` |
| `08qf_p4.js` | P4 Three Knocks: the drive to the cabin (it comes from the **north** end of Loop Road, because from the motel the spur is a hairpin nobody can take), the fallen fir, the walk, the salt, the knocks, thirty seconds of silence, the Watcher, the telephone, the drive back. `cb(x, y, z)` / `cbAt` / `cbYaw(a)` are points and directions in the cabin's space, `firCam(…)` a camera at the fir, `P4S` its state, `gusFirst()` holds the salt lines back until he has seen what Gus left, `callDue()` keeps the telephone from being a mere clue. The driving helpers of P1 (`laneAt`, `carAt`, `wayStep`) work on whatever `LANE` points at |
| `08ed_mirror.js` | **Mirrors.** The Deacon's rear mirror in scenes (`mirror: true` in a shot), and `GLASS`, the bathroom mirror of Room 9: a real reflection while somebody is near it, with Wade in it (`glassMan` draws him there even in first person; it lies on `LAYER_GLASS`, which only the mirror sees). Its steam is a mask: `fogWipe(x, y, r)` wipes, `fogFill(v)` fills, `GLASS.back = sec` lets it creep back |
| `09am_score.js` | **Music for the story**, made like the radio's: `scorePlay('title' \| 'sign')`, `scoreHalt()` |
| `09an_jukebox.js` | The diner's jukebox (`JUKE`): plays "lantern" while the diner is open, stops with `STORY.hush`. A recording `assets/music/MUS_JUKEBOX` would be used instead |
| `09al_story_sound.js` | `storySound(what, pos, k)`: coin, receiver, dial, ring, beep, gravel, pencil, relay… |
| `09aj_folk_sound.js`, `09ak_salt_sound.js` | The spade, a coffin lid, a starter; grains, the sack, the hiss when something wet comes too close |
| `09ai_law_sound.js` | Siren, loudspeaker click, spotlight, the lock |
| `09ah_trunk_sound.js` | `bootSound('open' \| 'shut' \| 'metal' \| 'blade' \| 'shells' \| 'tick')` |
| `08ka_debug.js` | **The debug menu** (`#panel`). `SPOTS`: places to stand, with hour and weather (`jumpTo(name)`). Missions add `{ name, run }` to `JUMPS` and appear above them. `deaconHere()`, `debugArm()`, `DBG.full` |
| `08kb_lab.js` | **The animation lab** (Menu, Debug menu, Animation lab). One body on open ground, one movement: any body, all that anybody does, all that only Wade does, the Drowned; turn it with a finger, slower, stopped, picture by picture. What of an arm is inside the body glows red. A new movement needs one line in `LABDO`, `LABWADE` or `LABWET`. It moves people with the game's own code only |
| `09_audio.js` | All sound. Recorded loops from `assets/snd` (`recording`, `layer`, `vol`) mixed in `updateAudio` by rain, wind, hour and place; the outdoor bus closes indoors (`AUDIO.wall`), far sounds get an echo (`AUDIO.send`). Voices (`bark`, `caw`, `owl`, `gullCry`, `churchBell`, …) go through `voiceAt(pos, volume)`. Baked footsteps by surface (`footing`), tyres and engines for the three nearest cars, thunder by distance, `neonHum`, foghorn and buoy. Crickets stop now and then (`AUDIO.hush`), and the town's sounds drop out from 3 to 4 AM. Use `audioOn()` before making a sound. |
| `09a_deacon_sound.js` | **What the Deacon sounds like.** `engineLoop` works out a V8 (and the straight six of the other cars) cylinder by cylinder at six speeds (`REVS`) as loops of whole working cycles; `deaconSound` blends them by rpm and load and adds starter, overrun, gears, road, gravel, wind, skids, wipers and horn. `deaconBake(true)` runs behind the loading screen (it takes too long while playing). `dsCrash`, `dsDoor`, `dsClick`, `dsHonk` are single sounds. At the wheel the town is heard through the glass (`seat` in `updateAudio`) |
| `09aa_radio_music.js` | **The music on the radio**, all ours: `SONGS` holds chords and tunes as short text, `songNotes(key)` turns one into a list of notes, `radioBand()` plays the instruments (guitar, organ, vibraphone, voices, drums) note by note. The notes of the next song are worked out in a worker (`bandFor`, `bandReady`) |
| `09ab_radio_script.js`, `09ac_radio_times.js` | Everything spoken on the air and on the tape (`RADIO_LINES`: who, subtitle, how to say it) and, written by `tools/make_voices.py`, when each sentence starts |
| `09ad_radio.js` | **The Deacon's radio and tape deck.** Stations run on the sound clock whether you listen or not; `hollowNext`, `clearNext` and `tapeNext` say what comes next by hour, weather and news. `radioNews(['ID'])` puts lines on the air, `RADIO.fade` drowns the station in static for the story, `radioReach` is the reception, `radioTo(band)` switches (0 off, 1 The Hollow, 2 Clearwater, 3 the tape). `radioArm` moves Wade's hand. `subSay(who, text, times, seconds)` shows a subtitle, for the missions too; the panel switches subtitles off |
| `09b_audit.js` | `runAudit()` and `surveyViews()` |
| `10_main.js` | Boot order, `step()` and `renderFrame()`, `TEST_API` (`window.ALRGAR` when `?test=1`) |
| `99_tail.html` | Closes the module and the HTML |

**Boot order** (`10_main.js`):

1. Materials, then `occInit`, then roads.
2. `buildWater`, `buildRoadNetwork`, `buildTown`, `occMarkColliders`.
3. `buildCannery`, `buildMarina`, `buildCemetery`, `buildLandmarks`, `buildHistory`, `buildNorth`.
4. `buildNeighbourhoods`, `buildTerrain`, `buildGreenery`, `buildOctober`.
5. `finishTown`, `finishNorth`, `finishGhosts`, `finishOctober`.
6. `buildForest`, `buildLife`, `buildTownsfolk`, `buildMystery`.

Anything that claims land must run **before** `buildNeighbourhoods`, which fills free land with houses.

## Conventions and gotchas

These are learned the hard way. Follow them.

### Coordinates

- Units are metres, y is up, **north is −z**.
- Main Street runs along x = 0, from z = +200 (the south end) to z = −200 (the north end).
- Highway 9 north (`hwyN`) starts at the north end of Main Street (0, −200). It passes the diner at (−26, −322), Loop Road's junction at (16, −437) and Front Street's junction at (140, −500), and reaches the bridge at (206, −503).
- The Widow's Span runs along z = −503 from x = 206 to x = 545. The mainland road `hwyMain` continues from (545, −503) to (740, −486); a slide closes it near the far end.
- Hollow Sound lies east of `shoreX(z)`. The mainland shore is `mainlandX(z)`, about 531 at the bridge.

### `Frame(x, y, z, ry)` (local building space)

- Local +z faces out (toward the street).
- Local +x is (cos ry, 0, −sin ry) in world space.
- Methods:
  - `F.box(bucket, x, y, z, sx, sy, sz, color, tile, ry, rx, rz)`
  - `F.add(bucket, geo, x, y, z, color, ry, rx, rz)`
  - `F.win(...)` for interior-mapped glass
  - `F.sign(x, y, z, w, h, uv)`
  - `F.neon(x, y, z, w, h, uv, intensity, onHours, colorHex, flicker, light)`
  - `F.P(x, y, z)` returns a world point; `F.D(x, y, z)` returns a world direction.

### Yaw conventions

- NPCs and cars face (sin yaw, cos yaw).
- The camera faces (−sin yaw, −cos yaw).

### Static geometry

- It goes into merged `Bucket`s per material (`TOWN.b.siding`, `.brick`, `.metal`, `.signs`, …).
- `finishTown()` builds the buckets **once**. Anything created after that must be its own mesh.

### Text atlases

- The motel has its **own** sheet (`MOTEL.sc`, 2048×1280, packed by `mcell(w, h, draw)`; `MOTEL.uv.*` are the cells) so the town atlases keep their room. `mq` / `mqr` put cells on quads (`mqr` lies flat). It warns `motel sheet full` in the console if it overflows.
- Neon cells: 29 of 32 used. Signs (`SIGNA`, 4096²) and cut-out letters (`LETA`, 2048²) are packed on shelves by `signCell` and warn in the console when full.
- `signUV(text, style, aspect, bg, fg, sub)` draws into the SIGNA atlas.
- `neonUV(text, color, font, aspect, core)` draws into the NEONA atlas.
- Both are cached by their arguments.
- **An overflowing atlas silently draws nothing.** Check `ALRGAR.info()` (`signCells`, `neonCells`) and grow the atlas if needed.

### Occupancy grid `OCC`

- 2 m cells covering x −1000..800 and z −1000..1000.
- Values: 0 free, 1 road, 2 building or tree, 3 water, 4 driveway or path.
- Every placer must test it (`occGet`, `occDiskFree`, `occRectMax`) **using the real footprint** and then mark it (`occRect`, `occDisk`).

### Ground height

- `terrainHeight(x, z)` is the analytic ground. It already includes roads, ditches and graded lots.
- `groundHeight(x, z, foot)` adds `PLATFORMS` (flat decks and floors) and `RAMPS` (bridge deck, ferry apron).
- **Pass the walker's foot height as `foot`** so a deck overhead isn't treated as ground. The walker does this; the default `Infinity` means "on top".

### Colliders

- `COLLIDERS` are axis-aligned boxes, **or oriented boxes** `{cx, cz, hx, hz, ry}` whose AABB is also stored as `x0..z1`. The motel follows the road about 15° off the grid, so it uses `colO(F, lx0, lx1, lz0, lz1, on)` and `platO(F, …, y)` (both build the oriented box in a Frame's local space). `inObb(o, x, z, r)` is the point test, `groundHeight` and `collide()` understand them.
- `SITES` lists oriented building sites; the audit and `polesAlong` keep trees, poles and houses off them.
- An optional `on: () => bool` switches one on and off. Examples: the diner door when the diner is closed, and the customers' cars outside opening hours.
- Set `onRoad: true` on a collider that sits on a road on purpose, such as the checkpoint cruiser, so the audit skips it.

### Lights

- There are about 500 anchors in `LIGHTS.anchors`, but only a tiny pool of real lights; `03c_farlights.js` does all the others, on phones too. Lamps inside walk-in rooms are left out there (kinds `diner`, `tv`, `lamp`): the room already carries their light.
- On High that pool is 4 point lights and 8 spots, given to the nearest anchors.
- Pool lights cast **no shadows**, so light goes through walls:
  - Light interiors with **downward spots**.
  - Keep point lights away from facades; chrome eaves pick up specular blobs.
  - Fake bounce light with emissive materials. The diner's ceiling and wall plaster do this.
- An anchor's `glow` feeds the volumetric fog pass. Keep it small (0.02 to 0.2) or the fog blooms into blobs.
- Light groups:

  | Group | When it's on |
  | --- | --- |
  | `street` | Night |
  | `shop` | Shop hours |
  | `neon` | The neon's `onHours` |
  | `always` | Always |
  | `porch` | The anchor's `onRange` |
  | `gas` | The gas station's hours |
  | `diner` | Open 6:00 to 22:00, otherwise dim |
  | `blink` | Set every frame by code (checkpoint lamps, light bar) |

### Bloom

- Emissive intensity above about 2.5 blooms. Porch bulbs were the first glare culprit; they were fixed with bloom threshold and factor changes.

### Windows

- `TOWN.glass` fakes rooms behind the glass with interior mapping. It's cheap, and windows are lit per group, with bedtime dimming and TV flicker.
- The diner is the exception: real transparent glass with a real interior you can walk into.

### Reflections

- The planar reflection plane `U.reflY` follows the ground under the camera (set in `step()`).
- Materials with `reflect: true` reflect only within ±0.4 m of that plane.

### Sky

- The sky shader integrates the height fog. Don't remove this: it fixed dark "stalactite" gaps between fogged fir crowns at night.

### People

- `st(pos, yaw, hours, mode, extra)` places a still person. Modes are `idle`, `sit` (with `seatH`), `smoke`, `fish` and `flash`.
- Walkers follow paths; the Watcher moves between spots.

#### Arms, hands and real movement

- Order for everybody, every frame: pose (`townPose`, `actPose`, `heroPose`…), recorded movement on top (`moveOn`), hands to what they hold (`gripTo`), then `armsClear`. Nothing may move an arm after `armsClear`.
- To make a hand hold something use `gripTo` with a grip from `GRIP`; to lay it flat **on** somebody or something use `palmAt(K, s, at, into, up)`: `at` is the point on the cloth, `into` the way it presses, `up` where the fingers point. Never aim a hand at a bone: a bone lies inside the body.
- Who is drawn in this frame keeps his row of bones: `p.row` (true when `p.rowT === FOLK.now`), read a bone with `boneM(p.row, bone, out)`.
- Something that comes close to his own eyes dissolves so it does not block the view (`FOLK.thin`). While one of the Drowned holds him that is off.
- `test/lab.js` and `test/labfilm.py` after every change to poses, bodies or movements, then `gait.js`, `arms.js`, `curb.js`.

### Traffic

- Two closed circuits:
  - Highway 9 loop: Main Street → `hwyN` → Loop Road → `hwyS` → Main Street.
  - Front Street loop: Front → Harbor → `hwyS` → Main Street → `hwyN` → Front.
- Side streets end in animated U-turns.
- Cars only appear or disappear more than 90 m from the camera.
- Traffic car 0 is the sheriff's cruiser.

### Determinism

- Placement uses seeded `mulberry32`. Never use `Math.random()` for placement.

### Performance budget (High)

- Under 2 million triangles and under 300 draw calls.
- Build and test with the low preset too: phones get it automatically.

#### Every frame on a phone

- No litter: no `[a, b] = f()`, no arrow functions that catch changing numbers, no new arrays or objects in anything that runs every frame for every person, car or tree. Hand results over in a fixed array (`_rd`, `_bq`, `_ft`). Garbage collection is what makes a phone stutter. `Math.hypot` is replaced by a plain one in `01_config.js`.
- `scene.updateMatrixWorld` (03) is ours: a hidden top-level object is not worked out again, and children only when their parent moved or they did. An object placed by hand has `matrixAutoUpdate = false` and gets **both** `matrix` and `matrixWorld`, or the next frame puts it back.
- Instance lists are sent with `sendRows(M)` or `sendPart(attribute, n)`: only the rows in use go to the graphics chip, and an empty list is not drawn. Do not set `needsUpdate` on them yourself.
- Solids near a point come from `solidsNear(x, z)` (a grid of 8 m; it picks up new `COLLIDERS` by itself). The road under a point comes from `roadScan(x, z)`.
- A texture that is painted on during play needs `tex.userData.live = true`, or a phone throws its picture away after the first upload.
- **Menu, Picture, Show the frame rate:** pictures a second, how long the game works on one, the longest wait, and the sharpness it has settled on. Ask Shneegle for a screenshot of it before guessing what is slow.

### The player (phase B)

- **Whatever reacts to the player reads `ME`** (Wade's eyes), never `camera.position`: the camera hangs three metres behind him. The camera is right for what is seen: exposure, level of detail, `STATE.indoor`.
- In test mode the game starts in first person (`HERO.view = 2`), so all older picture tests stay the same. `test/hero.py` switches to third person.
- People get soft light (`SOFT_LIGHT` in `07e_folk.js`): it creeps round a body and the ground gives some back. With plain lamp light he is half orange and half black.
- **Never play a walk as joint angles over a clock.** That was the first version, and Shneegle saw it at once: feet skate, slow walkers take tiny fast steps, a stop is a snap from one pose to another. Move the feet first (`07eb_walk.js`), then put hips and legs over them. Beside a curb a shoe looks for a place where all of it stands on one level (`shoeLevel`, `SHOEBY`), and Wade himself comes to rest, or walks along, a hand's breadth off the edge (`offTheEdge` in `08a_player.js`). If the place of a foot changes while it is in the air, it glides there (`g.cx/cz/gy`) and lands a moment later; it never jumps. The same when the stride is cut short: the foot in the air hurries to its place, it does not appear there. **The body stops where the feet are, never the other way round**: when he stops in the middle of a step the place he comes to rest is chosen from the foot in the air (`heroHalt`, `haltRun`), or the foot shoots forward and comes back, which Shneegle called spasms. The last two steps to a car door or a shelf go straight to the spot (`H.dock`). Judge a walk by a film from the side (`side:` in `test/hero.py`), not by single pictures.
- **Steps in the ground have weight.** The height somebody stands at goes through `walkRise` (a slope is followed, a curb or doorstep lifts and lowers him like a weight); `g.drop` and `g.down` in `07eb_walk.js` are damped springs, and `g.r1` lets a run ebb away when he hits a wall. Never set a body's height straight from `groundHeight` while it moves.
- **Skin has roughness 0.56 in `folkPatch`, eyes and shoes 0.72, hair 0.6**: that number is how the shader tells them apart. Hair painted on the skin (hairline, brows) loses its shine there, or it turns into a grey plastic rim. The roots of the hair over the forehead are lifted onto the skin in `make_people.py`; sinking them leaves a bald, jagged cap.
- Every half-size pass has the same trap: contact shade (`AOV` in `03_render.js`) and far lamps both take the middle of a real pixel. Far lamp light on someone closer than 14 m is read with his own depth, or his outline gets a dotted line.

### The car (phase B)

- A car's lamps are a **dipped beam** (`CAR_BEAM` in `03_render.js`, used by the real lights and by `03c_farlights.js`): brightest just under the horizon, narrow, with a larger share for flat ground than for a white mailbox. A plain cone lights only the metre before the bumper.
- The Deacon's lamps dim when something solid stands close ahead (`lampRoom`), or a parked car turns white. Its tail lamps are no real lights (kind `tail`, `dull`): a real point light draws one red blob in wet ground instead of two streaks.
- `carSee` (`CARSEE_GLSL`) keeps street lamps from shining on wet ground through the car. Pass it to anything new that mirrors light on the ground.
- Traffic asks `aheadOf` for whoever is in its lane, on any route. Integrate `c.s` with the speed after braking, or waiting cars creep.
- Mailboxes go through `offRoad(x, z, gap)`; nothing thin may stand closer than 35 cm to asphalt.
- Someone who goes round the parked car picks a side once per pass and works out the distance from their own path all the time. A distance remembered from the way there points into the car on the way back.
- `p.roof` (0 to 1) is how much roof somebody has over them: it takes the sky's light off them. `FOLK.dash` is the glow of the dials on whoever sits behind them. Without both, the driver's hands are chalk white at night.
- `FOLK.thin` is 0 at the wheel: otherwise the driver's own hands thin out in front of the camera.
- What lies in front of the windshield or right on it (hands, dash, wipers) is left out of `DROPS` by depth and marked with red 0; the last pass never bends a view into it.
- It does not rain inside the car: a moving dry box (`DRY.car` in `07_weather_time.js`). Rain streaks lean by the car's own speed (`uGo`).
- The Deacon is the only car with a fraction in its plate number (`iLamp.w`): 0.04 plus the level of its dome light. The shader takes that as "this is the Deacon". Its open door is marked by `iLamp.z = 9`.
- Dents only exist in the shader and in `DENT`; the mesh is never touched, so no new program is built and mending is one call. A new `THREE.Vector4()` starts with w = 1, not 0.
- Someone gets into the car by moving hips, head and feet along measured lines; he sits down on the edge of the seat first, the head goes in upright, the outer leg follows. No tipping sideways, no diving. After changes to seat, roof or door run `test/inout.js` and film it with `cside:`.
- **Voices:** `tools/make_voices.py [ID,ID…]` speaks `RADIO_LINES`, the whispers and `LINES` with the open speech model Kokoro (Apache 2.0, free, runs offline; its header says how to get it) and writes `assets/voice/*.ogg` and the sentence times. `tools/make_jingle.py` sings the station jingle. A line without a recording still shows its subtitle for the right time. After changing a line run the tool for that ID.
- **Page size:** one file of a hosted page must stay under 16 MiB, so `tools/make_page.py` splits the copy into a small page and four text files. `dist/alrgar.html` itself stays one file. The assets lie in it as 13 bits to two signs (`tools/pack92.py`), which is about as dense as plain text gets.
- **Volumes:** four sliders. `AUDIO.fx` (the town), `AUDIO.music`, `AUDIO.voice` run into `AUDIO.master`; `volSet()` puts them where the menu says. Mission music goes to `AUDIO.music`, spoken lines to `AUDIO.voice` or `nearOut(v, 'vVoice')`, everything else to `AUDIO.out` (outdoors, goes dull behind walls), `AUDIO.fx` or `nearOut(v)`. Never read `LOUD` alone: `loudNow()`.

### The Ledger and the rooms (phase C)

- **1996 and 1959 must not share a name.** The girl missing now is Becky Lindquist, 16 (posters, ribbons, vigil, radio). Molly Ashgrove was nine and drowned with the Constance in 1959: she is the Rain Girl.
- A game hour is 120 seconds (`HOUR_SEC`), a day 48 minutes.
- Things that can be taken are built inside `R.take(id, fn)` in a `Room`, so `R.away(id)` can hide them.
- **Furniture in walk-in rooms** gets `colLow(F, x0, x1, z0, z1, height)`. A plain `colO` there is measured together with the wall and lamp above it, and the camera jams into Wade's back. A lamp hanging at eye height goes into `HUNG`. Under the cabin's slanted roof the camera asks `CABIN.solid`.
- `rBox` reaches below its own foot by its corner radius; raise it by that much on a thin board.
- Light on people has a soft ceiling (`dm` in `SOFT_LIGHT`): a sleeve beside a lamp is bright, not white.
- Handwriting is Reenie Beanie (Wade) and La Belle Aurore (Gus), both free under the OFL, loaded from `@fontsource` like the others.
- Something small that moves inside the car (needle, wiper, cassette) goes into `dashBits`/`moveBits`; corners in the order right, left as seen from outside, or it shows its inside.
- Highlights of real lamps on cars have a soft limit (`directSpecular` in `05l_cars.js`); without it a chrome bumper in the headlights is a white hole.
- three.js unrolls the loops over lights: a variable declared in a patched light chunk must sit inside its own braces.

- **Hands hold things by grips.** Everybody's hand is one rigid open C, so a cigarette, cup, rod or flashlight only fits where the fingers really are: `GRIP` (places relative to the left wrist, mirrored for the right). `gripAt` works out the wrist for "this point of the hand lies here, and it points there", `gripTo` moves an arm from one grip to another. Never place a prop beside a hand by eye: put it at the grip and move the wrist.
- `HERO.toward` is a direction he turns to with real steps while he stands (a cup on a counter). Walking clears it.
- **A phone has two real point lights.** A short light such as the lighter's flame must ask for one about a second before it is needed (`level` 0.012), or it burns down before the lamp is free.
- **0/0 in a list of lamps** blacks out every reflection on that strip of street: the numbers go into a texture and spread. Guard each division where a weight can be 0, and run `test/broken.js`.
- `shopFloors()` gives the entrances and door slabs of the Main Street shops walking floors. A new shopfront with a raised entrance needs one too, or feet sink into it.
- An apostrophe in a comment inside a single-quoted shader string ends the string.

### People, work and traffic (end of phase C)

- **People:** `p.stance` picks how somebody stands (0 arms hang, 1 hands in the pockets, 2 arms folded, 3 one hand in a pocket). `p.boards` keeps the car from turning them round. `folkLegs(A, K, o0, scale)` must come after the **last** change of somebody's bones: called before the driver was turned into the car, it drew long beams through the roof.
- `inTheDark(then, ms)` fades with the real clock; `ms` may be a function that says when it is over. Tests have to wait for `!HERO.locked`.
- **Traffic has no route on the far ends of Highway 9** (`hwyS` beyond (−4, 306), `hwyN` beyond (22, −440)). A car that shall drive off must stand where `routeNear(TRAFFIC.routes[0], x, z).d < 5.5`, or it jumps hundreds of metres.
- `sightAdd({ …, turn, pose })` lets the dead dance and turn. The Drowned walk on the sea bed; over water deeper than a man they rise at an edge (`afloat`).
- An `ACTIONS` entry with `hold` may bring its own progress (`prog: () => 0..1`) and a way he walks meanwhile (`SALT.way`, `saltStride`): that is how he walks along a line while he pours it.
- A lamp in a `Room` is `R.lamp(…)`; people in it need an ordinary anchor beside it (kind `lamp`, group `blink`) or they stay black while the walls glow.
- Test places: the long pier of the marina is free from (238, 118) to (276, 118), 2.6 m wide, floor −3.85. Its end float is full of nets.

#### Spoken voices

- Shneegle on the first dialogue: it "sounds like robots", but "the radio voices sounded perfect. If you can make most dialogue like that". So all dialogue is made the radio's way now, and `SETTINGS.voices` is **on** (Menu, Sound, Spoken voices). What made the difference: whole sentences in one breath (`breaths`), no invented gravel or slowed-down speech, three takes of every line and the clearest kept (`Ear`; `ALRGAR_MOS` = the DNSMOS model `sig_bak_ovr.onnx`), and a small room round the voice indoors and in the car (`talkRoom` in `08n_talk.js`).
- **Wade will be spoken by Shneegle.** His script is a Claude Doc; `docs/wade_script.json` says which number in it is which line. Until the recordings are here the generated voice stands in. A recording goes to `assets/voice/<ID>.ogg` with its times in `09ac_radio_times.js`.
- Off: lips move, subtitles stand long enough to be read (`talkLen`), the radio and the whispers murmur without words (`mutter`). Songs, jingle and all other sounds stay.
- A real recording would be used as soon as a file with the line's ID exists. Ask before spending anybody's credits on a voice service.

### Missions and faces (phase D)

- **Title:** Begin starts the story, "Just look around" (`#roam`) the free island. Tests that want the island press `#roam`.
- A scene's camera is laid over the player's own (`storyShot` after everything has moved, `storyBack` before the next step). Read `ME` or `HERO.cam`, not `camera.position`, when a mission wants to know where he is.
- `tall: { … }` in a shot holds other values for a phone held upright. Look at every shot in 960×540, 800×380 and 412×800.
- A scene's `end(skipped)` must leave the world the same way whether it was watched or skipped. `clean()` runs whenever a part is entered from outside, so it must work twice in a row.
- The gravel lot of the diner lies 5 cm above `drawnHeight`; a decal there needs +0.064.
- `{ mark: true }` in a scene is where a skip stops: the player still gets to choose. `test/story.js` plays that too (`half`), with the other answer.
- `STORY.things[id] = { name, m }` is a loose thing of a scene (cup, plate, key) drawn with the hand props of `handyProps`; `clean()` empties it. `p.after(row, t)` runs when somebody's bones are final: things in hands go there.
- **Silence:** `STORY.hushTo = 1` takes everything away but the rain, `STORY.hush = STORY.hushTo = 0` gives it back at once. Silence only works against a loud room: diner about −25 LUFS, hush −38 dB, hands and plates (`storySound`) well above that.
- `DRIVE.auto = { rt, v }` lets the Deacon follow a route by itself, `STORY.stay` keeps him from getting out. `DINER.hold` keeps the diner's door open, `room9Shut()` says whether Room 9 is locked (from P0 until June hands him the key).
- A collider with `car: true` stops only cars (guardrails: `RAILS`, `railWalls`).
- A car that stands **beside** another (`gap < -0.9` in `deaconInWay`) must drive on, or both wait for ever.
- In `test/sound.py` never call `bandFor` before the take: the notes would be worked out for a sound card that is not there yet.
- A film in a test counts the time really played (`HT.el`), or words seem to stand still.
- **Room 9 in a mission:** `room9Shut()` keeps its door locked and its shower off; `MOTEL.hold9` holds the door at an angle, `MOTEL.dim` the lamps, `MOTEL.R9.key.level` is a lamp only scenes use (an anchor with `first: true` always gets one of the few real lights). `leftThere(id)` keeps a thing in its place although it could be taken.
- Two things to use close together: an action's `later()` adds to its distance. Let it depend on where he looks (`lookTo`), or one of them can never be reached.
- `test/story.js`: a mission needs its walk in `HANDS`. Draw a map of what is free first (`collide` on a grid), it is quicker than guessing.
- **The cabin in a mission:** `cabinShut()` keeps its door locked, `cabinBar()` keeps him in; `cabinKnock` knocks, and `CABIN.sink`, `slow`, `jolt`, `loud`, `calm` steer lamp, door and noises. A shot may carry `ev` (stops lighter) and `with(t, dt)` (moves the camera after it was placed).
- **Wade in a scene** is an ordinary actor: `gunOnBack(p, row)` in his `p.after` gives him the gun he carries. `HOLDS` also has `ear`, `cradle` and `torch`.
- `storyPut()` leaves the scene's camera first, so it is safe in the middle of a film.
- `fallenTree(x, z, ang, len, bare)`: the first `bare` metres of trunk are without boughs and lie over the road (`layOver`), the crown hangs down the slope. Lamps throw no shadow there, so nothing that would catch light may stand on the shaded side.
- Undergrowth inside the Deacon's box is laid flat (`uCarIn`), or ferns come up through its floor.
- **What the button offers must match the objective.** Two things within reach of one spot need an `on` that knows the mission, not only `later()`.
- **Voices:** `tools/make_voices.py ID,ID`; the fourth field of a line picks the filter (`near`, `phone`, `machine`). A voice for a tape is its own speaker (`tapewade`).
- **People for close-ups** (`tools/make_people.py`): `cell: 1280` gives somebody four times the picture (two of them share a column, keep the number even), `roots_d` how dense the hair grows at the hairline, `weave` the cloth, `perm` paints set curls. Lids, lips and mouth seam have their shade baked in, because no lamp reaches a brow's shadow. Beards get their fine strands in the shader (`vDq` in `07e_folk.js`).

### Learned in the big redo (after checkpoint 5)

- **A colour in the code is the surface's real brightness.** Scans are calibrated so the tint is the result. A material without `vcol: true` ignores every tint without a word.
- **Put things on `drawnHeight(x, z)`** (the ground as the triangles draw it). `terrainHeight` is for deciding where.
- `FLATS` pads can be turned (`ry`). `MEADOWS` makes the terrain itself a lawn. A new `openMark` re-rolls the whole forest, because they share one random sequence.
- The town's layout depends on the order of `rand()`, `rr()` and `pick()` calls. When you rebuild something old, keep its calls or everything after it moves. New things use their own `mulberry32`.
- **Claiming land after the town was laid out:** push a test to `CLEARINGS` (the forest skips those trees without re-rolling the rest) and mark `OCC` in `occSettle()`, never before the forest. A road that is moved keeps its old line in `was`, so the town's layout still sees the old one. Compare a list of everything's position before and after.
- **A road added later** is the last entry in `ROAD_SPECS` with `late: true`: nothing in town re-rolls because of it (yards, firs, poles, the law's and the map's lists skip it). `joins: 'id'` gives its last point the height, slope and cross-section of the road it runs into. `spanLamps(n)` puts out the first n lamps of the Widow's Span, counted from the mainland; any lamp goes out with `anchor.mute = true`.
- `UNDERS` darkens the ground below decks. `dryBox` keeps rain out from under a roof.
- `TOWN.b.steel` is painted steel rusting through (the tint is the paint). `TOWN.b.rock` is laid stone. `riverRock()` builds a river-rock stack stone by stone. `strut(..., ends, true)` lays the wood grain along a timber.
- `BEACH_CLEAR` keeps loose boulders and driftwood off built ground. `addWeed()` plants a weed by hand.
- `TOWN.b.concrete` is already built when the landmarks go up, so anything added to it later never shows. Use `addStatic(geo, material)`.
- A collider blocks at every height. Give it `above: (x) => y` when people can walk underneath.
- Interiors get no shade from the sky light, so give them dark colours and one small light.
- Lines and decals on slabs need `linePaint()`. Panes and letters must stand a few millimetres proud. Never leave two faces in one plane.
- **Never write a closing script tag anywhere in `src/`,** not even in a comment.
- Every page load picks its own exposure (`EYE`): dark places brighten like they do for a real eye.
- `addGlint(F, x, y, z, w, h, color, level, {uv, i, panes})` makes a sign or lit window mirror in wet ground on every preset (`WETGLOW` in `03_render.js`); `F.neon` and the shopfronts do it themselves. `puddles` above 1 in `wetMat` means ground that holds more water.
- A single runaway pixel (a normal of length zero, a bump map seen edge-on) turns into a white screen through the bloom. `FogLightPass` caps it; still, guard every `normalize`.
- Walkers step round the camera (`stepRound`) and the walking camera cannot pass through people (`bumpPeople`).
- `poleGeo` is a round pole with smooth sides; `layFallen` lays a fir with its torn root plate; `makeDecidGeo`'s `grow()` takes `flare`, `crotch`, `root`, `grey`. Leaf sheets come from `tools/make_foliage.py`, people from `tools/make_people.py`.
- `vRoadUV.z` (`open`) is 0 where a road lies inside another road or a turning circle: no edge line, no gravel, no puddle rim there.
- A yard tree with `late: true` is pushed last and drops its own leaves, so no other tree changes. Worn road paint: `wetMat` with `fray` and an `aEdge` that is lower in the wheel tracks. Parked cars take `plain: true` to keep exactly the paint you give.
- Contact shade (`uAOAmt` in `FogLightPass`) is laid on the surface, under the fog in front of it. Anything added after the scene must do the same (`alrgarFog(wp)`).
- The first 30 m of the cross streets run between curbs: `ribbonGeo` keeps the asphalt from crumbling there (`kerbed`).
- **Lawns:** `TURF` is fine blades at your feet, `TURF2` coarse tufts out to 21 m (34 m on medium and up). Both are cells with their own seeds, so they never change anything else.
- **Undergrowth kinds** (`buildUnder`, `underCell`): add a new kind with its own `mulberry32`, as `brush` does (bare salmonberry canes where woods meet a road), so the old plants stay where they are. In tests call `updateUnder(true)`: it fills only a few cells per frame.
- `foliageMat({ bare: '<glsl test>' })` marks the part of a leaf sheet that is bare twigs: far off it thins to a haze instead of closing up into a dark plate.
- **The mainland** has wooded ridges (`baseHeight`, `sm > 40`) with a notch for the highway at z = −495; keep new things there inside 64 m of the road. Past the last tree the ground is painted as crowns (`out` in `mixFn`).
- White patches on a far hill are the cloud base in `alrgarFog` (`w1`, `w2`), not snow and not shine.
- In shader strings use `/* */`, never `//`: a one-line comment swallows whatever the template puts after it.
- `SWINGS` keeps swing sets clear of back steps; `between()` in `05ub_backs.js` runs pipes and ducts between windows.
- Never start more than two test browsers at once: three can run the container out of memory.
- **Walking height** (`groundHeight`) knows Main Street (flat at 0.02), the gravel verges and all of a turning circle. `nearestRoad` alone does not: it sees only the far half of a turning circle.
- **People** (`tools/make_people.py`): cloth counts as lining only if the body behind it faces the other way; hands are never dropped or tucked under a coat; the trousers under a long coat are slimmer and end 15 cm above its hem. `SHADES` in `07e_folk.js` lays soft shade under people and dogs. Irises are resized and recoloured (`eye_img`); the hairline is painted in fine strokes from where there really is hair (`hair_points`), as dark as the hair itself, and `crop` presses short hair to the skull.
- **Proportions:** MakeHuman's grown-ups have long legs and small hips. `TUNE` (and `tune={…}` per person) shortens the legs and fills thighs and calves; the arms and coats follow. Judge a body beside `test/proportions.py`, not by eye alone.
- **Hands are baked loose and bend at real joints in the shader** (`fgHand`): `aGrip` says for each point of a hand which finger it belongs to and how far along, columns 69 to 78 of the people's data texture carry the bends, the rows below the people the joints of each body (`make_people.py … fingers`, then `pack`). Shneegle: "most people grabbing anything looks off". The reason was one half-open claw for everything. So: whatever lies in a hand gets a grip with its own shape (`sh`), its place in `GRIP`, and a look at `test/hands.py`; a hand never floats beside a thing, and an arm that cannot reach needs a step or a lean, not a longer arm. `.a` of column 54 is the person's fixed number (`seedA`). Column 55 is for the Drowned: how wet, how far gone to water, height and depth of the eyes; the `DROWNED` piece of the shader paints dead skin, black water from the eyes, weed and barnacles from it.
- **People close to a lamp** are never white: `SOFT_LIGHT` caps how bright a lamp gets on skin and cloth, sheen included, and the flashlight dims when somebody stands in its beam (`beamBody`).
- A collider with `guard: true` is an invisible end of the way for the living (the end of the ferry dock); the Drowned climb over it. `collide(p, r, true)` ignores it.
- Shirts under open coats are pushed clear of the coat and left out where it covers them, or they come through at the shoulder when an arm swings.
- **Filming townspeople in tests:** level of detail follows `ME`, not the camera. Move both, or the picture shows the 480-triangle body meant for 40 metres away.
- Wade walks at 1.68 m/s (1.5 indoors) and runs at 4.8. In a run the elbows stay bent and off the ribs and the fists are loose. A foot in the air keeps an even speed (`g.wv`), and when he turns back at a run the far foot comes up on its toes (`g.st2`) instead of pulling the hips down.
- Front walks end at the foot of the steps (`F.front`, set by `houseSteps`). Concrete steps get moss, dirt and a worn middle from `agedStoop`.
- **Bushes** come from `clumpGeo` (`salalGeo` low and spilling, `makeShrubGeo` upright): stems in the middle, arching ones round them that reach the ground. Never a dome of cards: it shows a cut bottom and a hollow top.
- Under the firs the ground mirrors no sky (`cv` in `03_render.js`); with the sky in it a slope turns grey like a dune. `footOf(x, z, s)` sinks a trunk far enough into a slope.
- **Tall grass** (`swardGeo`) is tussocks of two crossed, bent cards with a skirt of dead blades at the foot. A flat card meets the ground in a ruled line.
- The forest floor (moss cushions, dry needles, dark humus) is the `dG` part of `SPLAT_GLSL`.
- Fallen leaves lose their colour at night (`lmat` in `05h_world_october.js`); red and brown would turn into black holes in the lawn.
- **Maples and alders** are one skin: `weldWood` moves the rings near every joint onto the smooth union of trunk, limbs and roots (`grow` with `weld`). A tube simply stuck into another looks like a sausage.
- Fallen leaves are drawn by `paintMapleLeaf` (`leafLitterTex` drifts, `oneLeafTex` single ones); `nightLeaves(mat)` gives a leaf material its night tone. `leafTex(canvas)` fills the empty parts of a leaf sheet with leaf colour, so far patches do not turn black.
- **Wet asphalt:** `film` (`filmR` in `wetMat`, on for every road and for lots with `film: true`) is a skin of water that mirrors the sky, with dark streaks along the road. Soaked ground takes little lamp light at night (`uNightW`; `soak` in `03c_farlights.js` must match it). Wet ground writes how much it mirrors into the alpha of the picture (1 to 2); the lamp passes read it, so never guess "is this asphalt" from colour. Additive drawing (rain, glows) must leave that alpha alone; the `blendFuncSeparate` wrapper in `03_render.js` sees to it. Sidewalks have the film too, on level faces only. Flat walks at the school and the houses are the bucket `walk` (sidewalk scan, wet); `concreteV` is for walls and has form lines.
- **Half-size passes** must read the depth picture at the middle of a real pixel (`vpos` in `03c_farlights.js`); reading it on the corner between four draws stripes on flat ground.
- **Rain by day** clears the air: little extra fog, more contrast. Compare the shot `main-rain` with `docs/reference/main-street-rain.jpg` after every change to light or roads.
- **Cars:** `aSurf.w` tells how far a point is from a wheel arch; rust sits there, on the sills and at the foot of the doors. An arch ends at the sill (`yl`), never below it. The soft shade under a parked car follows the ground (`underCar`) and is pulled 6 cm toward the eye, so it also shows on gravel lots, which lie up to 5 cm above `groundHeight`.
- Where one street's asphalt ends on another there is a 4 cm step. The direction pass in `03c_farlights.js` looks at a wider stretch there, or lamp reflections get a black line.
- **Lamp streaks:** `farStreaks()` gives each visible lamp a strip of wet ground from its foot to the camera and draws its long reflection there, outside its light cone. A streak is dropped when something stands in front of the lamp. Keep them narrow (`al`) and the asphalt between them nearly black, or a phone's tall picture turns into one orange sheet. Test that first view with a 412 × 800 window.
- **No sun by day:** wet ground takes no sharp highlight from the sun (`uNightW` in `03_render.js`), or a white disc follows you down the street under a closed sky.
- **The diner's canopy strip** (`DINER.strip`, `stripMat`, `washMat`) follows the hours of the pink sign. Its even glow on the wall is a baked additive sheet; a row of lamps made blobs. `addGlint(…, { pri })` below 1 lets the sign keep its place in the puddles.
- **Bare maple twigs** (`bare()` in `tools/make_foliage.py`) are sparse and nearly black, in opposite pairs. The sky must show through a whole crown.
- **Unmown lots:** `roughAt(x, z)` (0 lawn, 1 tall autumn grass) on open lots and on the bank above the beach bleaches the ground, lets the turf grow and plants `hay`. `MOWN` lists greens that are kept short.
- **Chimney smoke** is one ribbon per chimney, bent and torn in its shader (`smAt` in `07b_life.js`), not a row of puffs.
- **Memory on phones:** `packStatic` and `onlyOnChip` (`03b_batch.js`) keep the town's corners packed, and outside test mode the page drops its own copy once the chip has it. So never read `geometry.attributes…array` of town pieces at run time. In tests, read packed colours with `THREE.DataUtils.fromHalfFloat`.
- **Shader programs:** compile with `renderer.setRenderTarget(sceneRT)` set, or every program is built twice. Set `defines` when a material is made, not in `onBeforeCompile`. Numbers that differ between similar materials belong in uniforms, not in the shader text or its cache key. No program may be built while walking (164 on low).
- **Ground lookups are remembered:** `gridNode` keeps terrain corners until `FLATS` grows; `atPlace(list, x, z)` indexes `PLATFORMS` and `RAMPS` in 8 m squares. After shortening one of these lists set `list.grid = null`.
- **No dice while building:** two loads must give exactly the same town. `Math.random()` is only for things that happen during play.
- Power poles: `buildPoleAt` (glass insulators, braces), `poleCan` (transformer, on about a third of them, decided by place).
- Night colour is `uDim` in `GradeShader`. Car headlights are split into two lamps by `CAR_DECAY`.
- **Drawing on phones** (`03b_batch.js`). Rainy Main Street on low: 196 draw commands and 0.54 M triangles, was 505 and 1.94 M.
  - *Packs:* static geometry is one mesh per material (`packOf`), cut into parts (`packPart`, closed by `sealPacks`). Each picture sends only the visible runs, with `WEBGL_multi_draw`. A pack's `drawRange` changes per view, so a test that wants all of it must use the whole index. `packOf`'s mesh is not culled: anything three.js asks about its size must be set in `sealPacks`, because the corners are gone by then.
  - *Size classes* 0 to 4 say how far a part is drawn (`FAR_OF`); `least: 4` means always.
  - *Hiding* (`HIDE`, `gatherWalls`, `lookRound`): what stands behind a house or shop is skipped. The check is spread over six pictures (`chunkJob`); its boxes are smaller than the houses by one step, so walking never opens a hole.
  - *Direction of view:* plants and trees are filled by `inWedge`, people, animals and cars by `inSight`; both keep what throws a shadow into view (`shadowCount`). `sendOnly` uploads only the used part of a list. Plants take turns, one kind per picture (`GREEN`).
  - *Order:* things, ground (2), terrain (3), Mount Kettle (40), sky (50), so hidden pixels cost nothing.
  - *Finish:* on phones `FinishPass` does glow, tone map, edges and grade in one go. **Whatever is added to the grade must be added there too.** It also replaces a pixel that stands all alone (`nb`): leaves seen from the edge would draw dotted lines. Look at a plant from 60 cm after changing it.
  - Phones stop at 60 pictures a second. `DRES` lowers the sharpness above 25 ms and raises it below 18.4 ms.
  - To compare: `?hide=0`, `?wedge=0`, `?sight=0`, `?onepass=0`, `?multi=0`, `?pack=0` each turn one part off.
- **Test mode hides loading bugs.** `?test=1` keeps every copy in memory and skips the last loading steps. After changes to loading, memory or materials run `test/phone.py`: it is the only test that opens the game the way a player does. `?test=1&drop=1` lets the copies go in test mode too.
- three.js copies the fog's settings for every material. Anything put into `FOGU` must be a plain object or have a `clone` that returns itself (`TEX.noise`), or it is sent to the chip once per material.
- After loading, a texture made from a canvas cannot be redrawn: `hangPictures` empties the canvas.

## Status

| Checkpoint | Contents | Status |
| --- | --- | --- |
| 1 | Render pipeline and Main Street (`docs/checkpoints/checkpoint-1`) | Approved |
| 2 | Island layout. His feedback is in `docs/feedback/`: trees overlapping houses, houses on roads, "bland", "square and straight" | Fixed in checkpoint 3 |
| 3 | The town alive, its history, a full audit (`docs/checkpoints/checkpoint-3`) | Approved: "The main town looks perfect" |
| 4 | The north end (`docs/checkpoints/checkpoint-4`), contents below | Built; verdict not recorded here |
| 5 | The Driftwood Motor Lodge and the polish items (`docs/checkpoints/checkpoint-5`), contents below | **Built, waiting for Shneegle's verdict** |

| 6 | **The big redo** (his request: "anything and everything you can do better"): light, ground, trees, cars, people, shops, houses, gas station, school, church, harbour, mill, water tower, cemetery, ferry dock, memorial, bandstand, pay phone, and the insides of the diner, the motel office and Room 9 (`docs/checkpoints/checkpoint-6`) | In progress. "This all looks really good" |

| 8 | Hollow Pine Woods: Logging Spur 4, the fallen fir, Gus's cabin outside and in, its nights (`docs/checkpoints/checkpoint-8`) | Built, waiting for Shneegle's verdict |

Checkpoint 4 contains:

- **Lantern Hours Diner** (−26, −322):
  - Pink neon script sign whose "H" flickers, a teal false front with painted letters for daytime, wet gravel lot with neon reflections, mercury-vapour lot lamps, roadside pole sign.
  - Walk-in interior: checkerboard floor, counter and 9 stools, 6 booths (booth six holds Gus's untouched pancakes and his notebook), jukebox, menus, pie case, a clock stopped at 3:12.
  - A real door that swings open with a bell while the diner is open (6:00 to 22:00).
  - June's flat upstairs with an outside stair; the payphone at the lot's far corner (−8.2, −303.4), which also rings at night.
  - The regulars (June, two loggers, the old couple, the man in the Clearwater sweater) and their cars, present only in opening hours.
- **Highway 9:** bare maples leaning in to arch over the road, mossy W-beam guardrails, delineators, signs (SPEED LIMIT 35, DEER CROSSING, WIDOW'S SPAN, BRIDGE CLOSED), and the lit wooden sign WELCOME TO ALRGAR · EST. 1889 · LUCKY EVER SINCE.
- **The Widow's Span (1931):**
  - Three Pratt through-truss spans with piers, abutments, sodium lamps on the verticals, a crowned deck you can walk on, and name plates.
  - You can walk underneath it; that's what `groundHeight`'s foot parameter is for.
- **Storm checkpoint** on the mainland end: sawhorses with blinking amber lamps, flares, the cruiser with an alternating light bar, ROAD CLOSED and BRIDGE CLOSED signs, and Deputy Eli Haskett in a yellow slicker holding a flashlight.
- **Old Ferry Dock** (≈225, −534): transfer apron with gantry, rotting wing walls and dolphins, a ticket shed (HOLLOW SOUND FERRY · NO SAILINGS OCT 1 – APR 30), a plaque for the Constance (Oct 31 1959 · 31 souls), and a muddy path from the highway down the bluff and under the first span.
- **Map edges:** fallen firs and barricades close the mainland road and the far south end of Highway 9.

Checkpoint 5 contains:

- **Driftwood Motor Lodge** on the west side of Highway 9 south (local frame `MOTEL.F`, origin on the highway centreline at about (−14, 357), +z faces the road, +x points north):
  - A 12-room L: eight rooms in the long wing (doors and interior-mapped windows on the lot side, walkway roof on log posts, bug lights, stalls), four in the short wing. Wet asphalt lot with two driveways, gravel behind, mercury lamps on wooden poles, cars nose-in.
  - **Lorraine's office:** stone chimney, porte-cochère with fluorescent tubes and three glowing machines (ice, Cascade Cola, Sasquatch Jerky), a walk-in lobby behind real glass with a swinging door and bell (open 7:00 to 23:00), a counter with a bulletproof partition, key rack, a TV with the fishing show. Lorraine sits behind the glass; a logger smokes by his truck in the evening.
  - **The pole sign:** aqua neon "Driftwood" script and a VACANCY sign stuck on **"VAC NCY"** (the second A is dead, the others stutter, "NO" is dark). Nine tubes are driven by `updateMotel`, with a buzz you can hear.
  - **Room 9** (Gus's room, door ajar, walkable): the bed and nightstand (lamp, clock radio, cassette "DON'T PLAY AFTER DARK", the torn page "If I'm gone, check the cabin. Salt the door, kid."), a TV on static, the table with his notebook, thermos, salt can and shells, the **corkboard** (1885, 1922, 1959 clippings, a sketch of Mount Kettle, a circled 37, red string), salt lines at the door and the window sill (broken at the window), the key tag "LOOP RD / SPUR 4", and a bathroom whose **mirror says LEAVE** and whose **shower runs by itself at 19:05 to 19:36 and 3:00 to 3:15** (steam, water, hiss; `MOTEL.shower.force` overrides it). The porch bulb over its door is the one that dies. Clue positions are in `MOTEL.clues`.
  - **Gus's truck** (1978, faded green) behind the motel under a blue tarp, four tally scratches in the tailgate.
- **Polish:** the ferry gantry is now two four-legged lattice towers with bracing, rust and caged work lamps; the ticket shed's posts reach the slope on footings; the bridge name plates are larger, higher contrast and lit.

Not built yet:

- Mission P5 (**paused**: Shneegle wants the animations perfect and the game light on phones before the story goes on).
- The voices and music of the missions (see the list in `docs/MASTER_PROMPT.md`). The radio's are done.

## Left to do in the big redo

Done: all landmarks, the insides of the diner, the motel office and Room 9, the animals, and recorded sound.

1. **Sweep:** find floating parts and faces in one plane automatically; `collRoad` in the audit should use turned boxes.
2. **Phones:** done on our side (see "Drawing on phones"); what is missing is how it feels on Shneegle's own phone.
3. **Bare alders at night:** beyond 52 m (`DECID.maxD`) the flat picture of the tree is much darker than the model, so it seems to vanish as you walk away. Seen from (162, 5, −151) looking north at 21:00.

## Next steps (each one is a checkpoint)

1. **Get Shneegle's verdict on checkpoint 5** (and 4) and fix what he flags. Known leftovers:
   - The pickup model's bed is short, so the tarp is subtle.
2. **Loop Road and Hollow Pine Woods.** Built as checkpoint 8 (`docs/checkpoints/checkpoint-8`): a 244 m spur up to Gus Fairweather's cabin. Waiting for Shneegle's verdict.
3. **Edges and Mount Kettle.** Built (`04b_kettle.js`, `08c_edge.js`), pictures in `docs/checkpoints/checkpoint-8`. Waiting for Shneegle's verdict.
4. **Phase B onward,** per `docs/MASTER_PROMPT.md`. Shneegle asked to go straight down the plan without waiting for a verdict between pieces. Wade is done; the Deacon drives, gets wet, sounds, opens its door, takes dents, is mended by Olsen and has its radio; the Ledger, clues, map, things and saves are in, and so are Nerve, the flashlight battery, coffee and cigarettes. The guns, the Drowned, health, Second Sight, the menus, the Deacon's trunk and Rook's counter are in too. So are Suspicion, Trust, the strangers, chance meetings, sightings and salt lines. Phase D: P0 to P4 are in. Next: P5.

## Known issues

- `test/north.py`'s `G()` helper calls `groundHeight` without a foot height, so survey cameras placed under the bridge pop up onto the deck. This only affects the test.
- `SHOTS` ids must be unique; `applyShot` takes the first match.

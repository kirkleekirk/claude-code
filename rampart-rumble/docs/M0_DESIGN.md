# RAMPART RUMBLE — Milestone 0: Bibles, Architecture, Manifest, Risks

Working title kept: **Rampart Rumble**. All characters, names, places and gags are original.
Chapter 1 ("Cinder Vale") is the only chapter built. Everything else is architecture.

---

## 0. Tools and verification (honest statement)

| Capability | Available | How it is used |
|---|---|---|
| Write/run code | Yes (Node 22, bash) | Vanilla JS, no build step |
| Run the game | Yes: headless Chromium via Playwright | Load `index.html` over `file://`, drive keys/gamepad mocks |
| See the game | Yes: PNG screenshots I can view | Every gate: stage shots, contact sheets, menus |
| Console errors | Yes | Captured on every test run; any error fails a gate |
| Hear audio | **No** | Audio verified structurally: graph wiring, scheduler timing, OfflineAudioContext renders analysed for peak/RMS/clipping. Musical taste is unverified by ear. |
| Real gamepad | **No** | `navigator.getGamepads` mocked in tests; mapping follows the W3C standard layout |
| Real GPU / real fps | **No** (software raster) | Frame cost measured with `performance.now()` inside the page; GPU numbers will be better, not worse |
| Real laptop | **No** | Budgets derived from measured software timings with headroom |

---

## 1. ART BIBLE (logical 1920×1080 units)

### 1.1 Line
| Line | Width | Technique |
|---|---|---|
| **INK colour** | `#24181a` (warm plum-black, never `#000`) | |
| Outer silhouette | **6 px** | Pass 1: every part path filled + stroked at 12 px in INK (round join/cap). The union of per-part dilations *is* the dilation of the whole silhouette, so the sticker outline stays exact under overlap, squash and stretch, with no offscreen blits. |
| Part separation | **3.5 px** | Pass 2: each part stroked at 7 px INK *under* its own fill (stroke-under), in z-order. Front parts get a 3.5 px line where they cross back parts. |
| Inner detail | **2.5 px**, tapered ends | Seams, brows, folds, rivets. Tapered strokes are filled lens shapes. |
| Props / breakables | same 6 / 3.5 / 2.5 | They are interactable, so they read as "character layer". |
| Pop-up text / impact stars | 4–5 px INK | |
| Backgrounds | **no INK lines** | Same-hue darker edge strokes at ≤ 35 % alpha, soft. |

All points are transformed to screen space before stroking, so line weight is uniform even when a part is squashed 60 %. Same weights for every character, bosses included.

### 1.2 Shading (characters and props only)
- **Base** flat fill.
- **One hard shadow shape**: the part path filled in shadow tone, then the same path re-filled in base tone **shifted toward the light** and clipped to the part. The uncovered crescent is the shadow. It is derived from the part's own contour, so it follows the volume and moves with the part.
- Light direction (world, toward light): **L = (−0.55, −0.83)** (upper-left). Shift = 16 % of part size, clamped 3–14 px.
- **Shadow tone**: hue rotated toward 255° by 14°, lightness × 0.70, saturation × 1.08.
- **Highlight**: small authored shape, lightness + 16 %, hue toward 55° by 6°, saturation × 0.9.
- **Metal**: base `#b9c3d6`, shadow `#717aa1`, 2–3 crisp white diagonal strips (35°, 3–6 px) + 4-point glint star.
- Hit flash: all fills forced to `#fff7ea` for 2–3 frames (outlines stay).
- **No gradients on characters.** Gradients only in backgrounds, UI glows and FX.

### 1.3 Proportions (knight, "standard" build)
| Feature | Size |
|---|---|
| Total height (sole to helmet top, no plume) | **230 px** |
| Head/helmet | 104 px tall × 98 px wide (**45 %**, ≈ 2.2 heads tall) |
| Torso bean | 62 px tall × 60 px wide |
| Hip height | 62 px above sole |
| Legs (hip→ankle) | 44 px, tube Ø 17 px |
| Boots | 46 × 26 px, rounded toe |
| Arms | upper 24 + fore 22 px, tube Ø 16 px, mitten hand Ø 25 px |
| Broadsword / Greatsword / Rapier blade | 96 / 150 / 122 px |
| Shield | 60–76 px |
| Builds | stocky (w × 1.12, h × 0.95), standard, lanky (w × 0.9, h × 1.07); hurtboxes identical |

Enemy heights: Mask Grunt 205, Cabbage Slinger 190, Torch Scamp 170, Pot-Lid Bruiser 265, Bonebucket Brute 480, Warlord Barrelbelly 720 (exceeds the lane in its intro).

### 1.4 Palettes
- **Knight dye palette (16)**: crimson `#d6383a`, tangerine `#f08a24`, sunflower `#f5c531`, leaf `#5cb83a`, teal `#24ab9c`, sky `#3d9be0`, royal `#3a55c9`, violet `#8a4fd1`, rose `#ec6fa8`, chestnut `#8c5530`, charcoal `#4a4652`, snow `#eeeae2`, gold `#e7b53c`, mint `#8fe0b0`, plum `#6b2f5c`, rust `#b5512b`. Shadow/highlight derived per §1.2, so every dye combo stays on-style.
- **Gloaming Horde**: rag browns `#8a6a4a`/`#6e5038`, scrap iron `#8e93a3`, mask wood `#e0b46e`, horde purple sash `#6a3d8f`, skins: moss `#8fbf4a`, putty `#d7a27a`, ash-blue `#94a9c4`.
- **Cinder Vale**: sky `#9fd0ee`→`#ffd59a` horizon, hills `#9cb85a`/`#7e9e4e`, far hills `#8fae9d` (hazed), foliage `#3f7a3a` + rim `#b6d65a`, thatch `#d9a54a`, timber `#7a4a2c`, plaster `#f1e2c0`, fire `#ff8a2a`/`#ffd25a`/`#fff1b0`, smoke `#5e4f5a` @ 45 %.
- Value rule: characters carry the highest contrast and saturation; background layers lose 10–35 % saturation and gain haze with distance.

### 1.5 Faces
- Knights: visor slit (INK band) with two white eyes (far eye 82 % width for 3/4 view), pupils Ø 7 px. Expression = lid/brow shapes drawn over the eyes + visor squash. Five visor styles: **determined, derpy, grumpy, cheerful, sleepy**.
- State eyes for everyone: **X** on death, **spirals + orbiting stars** when stunned, **slits** when angry, **wide + tiny pupils** when scared.
- Enemies: wide mouths, crooked teeth, bulging eyes, tongues; masks with painted grins.

### 1.6 Environment
- 7 parallax layers: sky (0.0), far landmarks (0.08), far hills (0.18), mid buildings/trees (0.42), near set dressing (0.75), **play lane** (1.0), foreground overlaps (1.25, drawn over characters at ≤ 70 % opacity when overlapping a player).
- Play lane: screen y **740 → 1020** (280 px ≈ 26 %). Depth scale 0.93 (back) → 1.04 (front). Depth sort every frame by lane z, ties by x.
- Painterly: each element pre-rendered once to a cached sprite with jittered "brush" passes, procedural grain (cached 256² noise, multiply 6–9 %), light shafts (additive), haze bands, vignette 18 %.
- Ambient life on every screen: leaves, embers, fireflies, dust, grass sway, chickens, flames.

### 1.7 Typography and UI
- **Custom stroke lettering ("Rampart Hand")**: A–Z, 0–9 and punctuation defined as centre-line strokes, rendered as INK stroke (w + 2·outline) → colour stroke (w) → offset highlight stroke; per-letter bounce, tilt and wobble. Used for logo, banners, damage numbers, GO arrow, LEVEL UP, buttons.
- Body text: heavy system rounded stack (`"Arial Rounded MT Bold","Nunito","Trebuchet MS",Verdana,sans-serif`, weight 900) with a 4 px INK outline.
- Panels: parchment `#f3dfb3` (edge `#d9b77e`), wood `#9a5b32`, iron `#6f7787`; 5 px INK outline; tilt ±1.5°; bounce-in (easeOutBack, 14 f), button squash on press (sy 0.86 for 4 f).

### 1.8 Anti-patterns (checked at every gate)
Hairline outlines · glossy gradients on characters · pixel/low-poly look · stick figures or rect+circle bodies · emoji as art · visible sprite bounds · per-character line weights · "pasted on" characters (contact shadow required) · muddy palettes · realistic proportions.

---

## 2. ANIMATION BIBLE

### 2.1 Rig
Hierarchical bones; each bone carries one or more vector parts. Paths are authored in bone-local space as command arrays (Catmull-Rom blobs converted to cubic Béziers), transformed to screen space per frame.

**Knight bones / parts (32 parts):**
`root` → `hip` (pelvis, belt, tabard ×2 spring links) → `torso` (torso, belly spring, emblem, pauldron F/B, cape chain ×4 springs) → `neck` → `head` (helmet back, skull/face, visor, eye L, eye R, lids/brows, helmet front, crest/decor, plume chain ×3 springs) ; `shoulderF` → `upperArmF` → `foreArmF` → `handF` → `sword` ; `shoulderB` → `upperArmB` → `foreArmB` → `handB` → `shield` ; `thighF/B` → `shinF/B` → `bootF/B` (2-bone IK to foot targets).
Enemies: 16–24 parts each on the same bone vocabulary plus extras (mask, pot lid, bucket, chain + anvil, barrel shell…).

**Rubber-hose limbs**: shoulder→elbow→wrist and hip→knee→ankle are drawn as one quadratic curve whose control point is pushed through the joint (`c = 1.6·joint − 0.3·(a+b)`), split at t = 0.5 into upper (cloth) and lower (gauntlet/greave) colours. No hinges, no rectangles.

### 2.2 Pose channels (per frame)
`x y r sx sy` root (pivot at soles) · `hx hy hr` hip · `tr tsx tsy` torso · `nr hdx hdy hsx hsy` head · `fa1 fa2 fa3` front shoulder/elbow/wrist · `ba1 ba2 ba3` back arm · `flx fly flr` front foot target · `blx bly blr` back foot target · `wr` weapon extra rotation · `wsx` weapon stretch (smear) · `shz` shield z (behind/front) · `eye` expression (stepped) · `lid` · `mo` mouth (enemies).

### 2.3 Animation data format
```js
{ len: 34, loop: false, next: 'idle', blend: 4, drag: 1,
  keys: [ [t, ease, {channels…}], … ],          // ease = how we ARRIVE at this key
  ev:   [ [t, 'hit', {box:'bs_l1'}], [t, 'sfx', 'swing_l'], [t, 'shake', 0.25], … ],
  cancel: [ [from, to, ['light','heavy','spell','jump','guard','dash']] ],
  trail: [from, to] }
```
- Missing channels inherit from the previous key (resolved at load time).
- Easings: `outCubic inCubic inOutCubic outQuad inQuad inOutQuad outQuart inQuart outExpo inExpo outBack outBackBig inBack outElastic outBounce inOutSine spring hold`. **`linear` is forbidden for character channels** (enforced by a load-time lint).
- `hold` = stepped snap (impact frames).
- `drag` = per-animation overlap: head channels sample `t − 1.5·drag`, back arm `t − 2·drag`, front-arm wrist `t − 1·drag`, so limbs never move in lockstep.
- Events: `hit/hitoff`, `sfx`, `vfx`, `shake`, `stop` (hit-stop), `dust`, `proj`, `expr`, `armor` (super-armor on/off), `inv` (i-frames), `step` (footstep).
- Cross-fade 3–6 frames by default; `blend: 0` for intentional snaps.

### 2.4 Procedural layers (applied after keyframes, in order)
1. Breathing: torso `sy` ± 1.8 % @ 2.5 s, head bob 1.2 px, shoulders lift 2°.
2. Idle weight shift: hip x ± 3 px @ 5.3 s with torso counter-rotation.
3. Blink: every 2–5 s (12 % double-blink): close 3 f, hold 2 f, open 4 f.
4. Look-at: pupils ±4 px and head ±6° toward nearest threat/target.
5. Lean into movement: torso + head rotate with velocity (max 9°), turn-around squash pop (4 f).
6. Landing compression: spring on root `sy` (k 0.28, damping 0.72) kicked by impact speed.
7. Directional hit additive: angular springs on torso/head kicked away from the hit.
8. Springs (secondary): plume chain, cape chain, tabard, belly, head bounce, enemy accessories (pot lids, feathers, buckets, chains). Driven by bone world acceleration.

### 2.5 Smears and trails
- Weapon `wsx` stretches blade along its axis on strike frames (1.25–1.6×) with tapered "speed shards".
- Trail: tip and grip sampled every sim tick and sub-sampled at render-rate; drawn as a tapered wedge (white core → class colour edge, additive) that exactly follows the swing arc; fades over 8 frames.

### 2.6 Timing table (60 fps)
| Move | Antic | Active | Hit-stop | Recovery | Notes |
|---|---|---|---|---|---|
| Light (broad) | 5 | 3 | 3 | 10 | cancel from recovery f4 |
| Light (great) | 8 | 4 | 4 | 14 | |
| Light (rapier) | 3 | 2 | 2 | 8 | |
| Launcher finisher | 7–10 | 4 | 6 | 18 | launches 520–640 px/s up |
| Heavy (broad / great / rapier) | 14 / 18 / 12 | 3 / 5 / 4 | 8 / 9 / 7 | 20 / 24 / 18 | great: super-armor during antic |
| Jump | 4 crouch | rise 18, hang 6 | – | land squash 6 | |
| Air slash | 3 | 3 | 3 | 8 | small float on hit |
| Down slam | 6 hang | until land | 6 | 14 | shockwave ring |
| Perfect parry | window 8 | – | 10 | – | attacker stunned 40 f |
| Boss kill | – | – | 20 + slow-mo 0.25× ramp over 90 f | – | |

Screen shake is trauma-based: `shake = trauma²`, trauma decays 1.6/s, max offset 22 px, max roll 1.6°; global multiplier from settings (0–100 %).

**Hit-stop policy**: light hits freeze attacker + victim only (co-op stays smooth); heavy, crit, parry and kill hit-stops freeze the whole simulation. UI and ambient particles never freeze.

### 2.7 Pipeline per animation
Director's Note → key-pose table (in the anim file as comments) → data → Lab at 0.25×, 1×, contact sheet → two critique/fix passes → done.

---

## 3. ARCHITECTURE

### 3.1 Files (classic `<script>` tags, `file://` safe, one global `RR`)
```
index.html
src/engine/  core.js (math, easing, colour, RNG, pools) · pen.js (vector path builder, shapes, shading)
             lettering.js (Rampart Hand stroke font) · input.js · audio.js · music.js · save.js
             camera.js · particles.js · rig.js · anim.js · scene.js · ui.js
src/game/    knight_art.js (gear part painters) · knight_rig.js · enemy_art.js · npc_art.js
             anims_knight.js · anims_enemy.js · combat.js · entities.js · player.js · ai.js
             enemies.js · magic.js · progression.js · props.js · stage.js · backgrounds.js
             cutscene.js · hud.js · fx.js
src/scenes/  title.js · intro.js · creator.js · camp.js · play.js · results.js · lab.js · options.js · debug.js
data/        gear.js · spells.js · enemies.js · stages.js · items.js · story.js · tuning.js
```

### 3.2 Loop
`requestAnimationFrame` → accumulator → fixed **1/60 s** `update()` (max 5 catch-up steps) → `render(alpha)` with interpolation of positions and animation clocks. Global hit-stop and slow-mo scale the world clock only; UI, menus and ambient particles run on the real clock. Window blur auto-pauses.

### 3.3 World model
World x (px), lane depth z (0 back … 280 front), height h (px, up). Screen: `sx = (x − camX)·zoom`, `sy = laneTop + z − h`. Entities are plain objects with a `kind` and components (`body`, `rig`, `anim`, `fighter`, `brain`, `hurt`); systems iterate arrays. Pools for particles, projectiles, pickups, damage numbers.

### 3.4 Data schemas (all in `data/`)
- **Gear**: `{id, slot, name, desc, rarity, set, stats:{str,def,agi,ember…,mana,regen,crit,speed}, perk, weight, art:{…}, price}`
- **Sword**: `+ {cls:'broad'|'great'|'rapier', dmg, speed, reach, kb, crit, affinity}`
- **Spell**: `{id, school, tier:[{cost, dmg, …}, {…}, {…}], unlock:{tome, stat}, cast:anim, fx}`
- **Enemy**: `{id, hp, weight, tokens, speed, dmg, attacks:[…], drops, xp, gold, rig, anims}`
- **Stage**: `{id, name, music, width, layers:[…], segments:[{x, lock, waves:[[t, enemy, side, z]…], props, events}], secrets, checkpoints, boss}`
- **Cutscene**: list of commands `{panel|actor|anim|move|caption|bubble|wait|sfx|music|shake|fade}`.
- **Save** (localStorage key `rampartRumble.v1`): `{version, settings, profile:{knights:[…], activeKnights, unlocks, codex, chapters:{c1:{cleared, stagesCleared, secrets}}}}` with migration table.

### 3.5 Extension plan (later chapters = data)
A chapter is `data/chapterN.js` registering stages, enemy set, background palette/painters, tomes, gear, cutscenes and a `chapter` entry in `RR.DATA.chapters`. The engine reads the chapter list for the map, progression caps (level cap per chapter), and save slots. No engine edits needed for content of the same kinds.

---

## 4. CONTENT MANIFEST (Chapter 1)

**Helmets (9)**: Bucket Helm*, Round Sallet, Hornet Helm, Ridgeback Burgonet, Snoutface Bascinet, Froggmouth, Tin Crown, Kettle Brim, Clucker Cap (secret cosmetic).
**Armors (6)**: Squire's Plate* (M), Patchwork Jerkin (L), Bulwark Plate (H), Cinderhide Mail (M, Ember), Rimecoat (L, Frost), Thicket Garb (L, Thorn).
**Shields (3)**: Kite Shield*, Pan Buckler, Door Slab (heavy).
**Capes (3 + none)**: Short Cape*, Long Scarf, Tattered Cloak. **Plumes (3 + none)**: Tall Plume*, Brush Crest, Twin Quills.
**Swords (9)**: Broad — Ol' Reliable*, Hearthcleaver (Ember), Squall Gladius (Storm). Great — Big Plank, Glacierslab (Frost), Doorbuster. Rapier — Needlenose, Waspwhisker (Thorn), Nightpin (Umbra).
**Sets (3)**: Ember Vanguard (Cinderhide + Hearthcleaver + Hornet), Frostward (Rimecoat + Glacierslab + Round Sallet), Greenwarden (Thicket Garb + Waspwhisker + Kettle Brim).
**Spells (10, Tier I + II)**: Ember — Cinder Dart, Pyre Slam · Frost — Rime Lance, Glacier Row · Storm — Zap Chain, Thunder Dash · Thorn — Bramble Burst, Sprout Buddy · Umbra — Shade Step, Gloom Orb.
**Runes (4)**: Echo, Pierce, Overcharge, Siphon. **Imbues (5)**: one per school. **Charms (4)**: Parry Purse, Glutton's Spoon, Juggler's Ribbon, Lucky Horseshoe.
**Reactions (5)**: Steam Burst (Ember+Frost), Shatter (Frozen+Heavy), Superconduct (Storm+Frost), Wildfire (Ember+Rooted), Void Surge (Umbra+Storm).
**Enemies**: Mask Grunt, Cabbage Slinger, Pot-Lid Bruiser, Torch Scamp, training dummy; mini-boss **Bonebucket Brute**; boss **Warlord Brutus Barrelbelly** (3 phases).
**NPCs**: Armorer Gretta, Merchant Fennick, Shrine Frog, Codex Owl, farmer, chickens, Prince Bartholomew (heir), Gloaming Magus Ozmund (cutscenes), Grand Marshal Brassbottom.
**Props**: barrel, crate, haystack, clay pot, signpost, cart; chests (wood, gilded, secret); food (apple, drumstick, cheese wheel, pie, roast turnip); mana potions (small, large); coins (copper 1, silver 5, gold 20), gems (50).
**Stages**: 1-1 Harrowfield Hamlet, 1-2 Briarwood Trail, 1-3 Gloam Gatehouse; hub Camp Rampart.
**Music**: title, camp, stage, boss, story, results/fanfare.
**Knight animations**: idle (+3 fidgets), walk, dash, jump set, 3 classes × (4-hit combo, heavy, air attack, launcher, down-slam, cast flourish), guard set + parry, 5 school cast poses + charge loop, hurt ×5, get-up, downed, revive, death, eat, drink, pickup, open chest, level-up, 4 victory taunts, entrance, 3 emotes.

---

## 5. RISK LIST
| # | Risk | Mitigation |
|---|---|---|
| 1 | Scope vs. polish | Data-driven reuse (one rig vocabulary, shared FX); cut breadth before polish |
| 2 | Animation volume (≈ 120 clips) | Shared base poses per class, procedural layers, Lab contact sheets, lint for linear/missing anticipation |
| 3 | Vector cost of 2-pass outlines | Cached local paths, matrix transform only, LOD (skip detail strokes below 0.6 scale), measured per-frame budget |
| 4 | Cannot hear audio / no real gamepad | Offline renders analysed for level and clipping; gamepad mocked; stated plainly in QA |
| 5 | Session length | `docs/HANDOFF.md` kept current with APIs and status |
| 6 | Originality drift | Name/design review at each gate against §3 of the brief |
| 7 | Soft-locks (arena locks, out-of-bounds enemies, cutscene stalls) | Lane clamps, stuck-enemy failsafe, wave timeouts, every cutscene skippable, self-tests |
| 8 | `file://` and browser quirks | Classic scripts, no `ctx.filter`, storage fallback, audio unlock on first input |

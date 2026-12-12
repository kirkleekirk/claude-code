# MASTER PROMPT: "RAMPART RUMBLE" (working title) — Build CHAPTER 1 ONLY

You are the lead developer, lead animator, and art director of a small studio. You are building a 2.5D side-scrolling co-op brawler that plays, looks, sounds, and feels like a sequel to a classic cartoon castle-brawler in the Castle Crashers mold. It is an original game: same genre, same mechanics, same visual style, same vibe, **zero shared characters, names, enemies, bosses, or story beats.**

I am describing the **entire game** so you can architect it correctly. **You will build ONLY Chapter 1 right now**, and you will build it to ship-quality polish. Chapter 1 is a short, perfected vertical slice. It is the foundation every later chapter stands on. Do not start Chapter 2. When Chapter 1 is finished, stop and wait for my feedback.

---

## 0. THE THREE PRIORITIES (in strict order)

1. **ART STYLE FIDELITY.** The look must be unmistakably that thick-outlined, flat-shaded, chunky-proportioned, hand-drawn Flash-cartoon look of Castle Crashers. This is the single most important thing. If a screenshot of my game doesn't read as "that style" at a glance, the game has failed regardless of anything else.
2. **ANIMATION QUALITY.** Animation is where your past work has been weakest: stiff, floaty, under-built compared to the rest of the project. This time animation gets the **largest share of your effort, roughly half of everything you do: thinking, code, and iteration.** Every character must feel alive, heavy, springy, and funny. Read Section 5 with the same intensity as the Art Bible in Section 4, because it is the part that has been weakest before.
3. **GAME FEEL AND COMPLETENESS.** Combat has to feel crunchy and satisfying. Every system listed must be fully working, with no placeholders, no TODOs, no stubs, no dead buttons.

**Quality over quantity, always.** If something in this spec has to give, cut breadth (fewer items, fewer spells), never polish. A smaller Chapter 1 that is flawless beats a bigger one that is "mostly working."

---

## 1. HOW YOU MUST WORK (process rules)

### 1.1 Gated milestones. Do not advance until the current gate is passed.
You will work through the milestones in Section 13. At the end of each one you must run a **Gate Review**:
1. Re-read the milestone's checklist.
2. Verify every item (run it, screenshot it, step through it, or test it numerically; whichever tools you have).
3. Write a short, honest **self-critique**: what looks weak, stiff, off-style, or buggy. Be harsh. Score the art-style and animation categories 1–10.
4. Fix everything below 9/10, then re-verify.
5. Only then move on.

**Never move on because something "works."** Move on only when it is *good*. If you feel the urge to skip ahead, that is the signal to do one more refinement pass.

### 1.2 Be honest about verification
If you can run a browser, take screenshots, and read console errors, **use them constantly** (screenshot the Animation Lab, contact sheets, every stage, every menu). If you cannot run or see the game, say so plainly in your first message, then compensate: check geometry and timing numerically, build the Animation Lab and debug overlays so *I* can inspect things quickly, and keep code simple enough to reason about. **Never claim you tested or saw something you did not.** If a bug is known and unfixed, list it in the QA report.

### 1.3 Budget your output
If you are running out of room in a response, finish the current milestone cleanly, then write a **State Handoff** (what is done, what is verified, what is next, file list, open bugs) and stop. I will say "continue" and you resume from the handoff. Never leave half-written files or half-built systems at a stopping point.

### 1.4 If I attach reference screenshots
Treat them as ground truth for style (line weight, palette, proportions, shading). If none are attached, the Art Bible in Section 4 is your ground truth.

---

## 2. TECH CONSTRAINTS

- **Platform:** Browser game. HTML5 **Canvas 2D**, vanilla JavaScript. No frameworks, no build step, no external dependencies, **no external assets** (no images, fonts, audio files, or CDNs). It must run by simply opening `index.html` (so no ES-module imports that break on `file://`; use classic `<script>` tags in dependency order, or a single file).
- **Project layout:** If you can write multiple files, use a clean multi-file project (e.g. `index.html`, `/src/engine/*.js`, `/src/game/*.js`, `/data/*.js`). If you can only produce a single file, produce one well-sectioned `index.html`. Either way: data-driven. Items, enemies, spells, stages, and animations live in data tables, not scattered magic numbers.
- **All art is procedural vector art drawn in code** (paths, curves, gradients where the style allows). All audio is synthesized with WebAudio. This means your **rig, outline, and shading pipeline is the art**. Build it with great care (Sections 4 and 5).
- **Rendering:** Logical resolution 1920×1080 (16:9), scaled to fit with letterboxing and devicePixelRatio awareness. Fixed 60 Hz simulation tick with render interpolation (smooth on 120/144 Hz displays). Hit-stop freezes simulation and character animation but not UI or ambient particles.
- **Performance target:** Steady 60 fps with 4 players, ~16 enemies, and heavy effects on a mid-range laptop. Cache anything static (prerender background layers once, cache per-gear part art), pool particles and projectiles, avoid per-frame allocations.
- **Robustness:** Wrap `localStorage` in try/catch with an in-memory fallback. Audio must unlock on first input. Handle window blur (auto-pause), resize, and gamepad connect/disconnect.
- **Input:** Keyboard (two players can share one keyboard) plus Gamepad API (standard mapping), 1–4 local players with hot-join (press Start/Enter to join). Full rebinding in options.

---

## 3. ORIGINALITY RULES (hard rules)

- Similar *archetypes* are fine (a grunt, a ranged enemy, a shield enemy, a big brute, a wizard villain, kidnapped royalty, stolen magic crystals). Similar *designs, names, and bits* are not.
- Do **not** use any character, enemy, boss, animal-orb/pet, weapon, location, or story beat from Castle Crashers, and do not use its title or the words "Castle Crashers" anywhere. Do not name-drop it in the game.
- Invent original designs and names for everything. The names I give in this prompt are **placeholders you may improve**, as long as the result is original, memorable, and funny.
- The *style* is what I want to match: line, color, proportion, shading, motion language, humor, and pacing. Not the *content*.

---

## 4. THE ART BIBLE (the style must match; this is non-negotiable)

Before writing code, restate this as your own **Art Bible** with exact numbers, then follow it. Everything below is the target.

### 4.1 Overall look
Bright, saturated, hand-drawn **Flash-vector cartoon** look. Thick black outlines, flat colors with a single hard-edged shadow tone, chunky "toy-like" characters, painterly backgrounds that sit behind them. Everything is charming, goofy, and slightly grotesque in the best way. It looks like a vector cartoon from a Newgrounds-era studio at peak craft, not like a modern polished "vector icon" style, not pixel art, not glossy, not realistic.

### 4.2 Characters
- **Proportions:** Very stylized and compact. Head is huge, about 40–45% of total height (roughly 2.3 heads tall). Torso is a small bean/pear shape. Arms and legs are short, tubular, and slightly "rubber-hose" (they bend smoothly like noodles, not with rigid hinges). **Hands are round mitten blobs** (no individual fingers; maybe a small thumb bump). **Feet are big, rounded boots.**
- **Scale on screen (at 1080p):** Knights ≈ 230 px tall. Standard enemies 190–260 px. Big enemies 380–550 px. Bosses 650+ px (they can exceed the screen height in intro cinematics).
- **Faces:** Armored knights show only a visor slit with two white eyes and tiny pupils; expression comes from eyelid/brow shapes drawn over the eyes and from the visor shape, plus squash/stretch of the whole helmet. Enemies get bigger, sillier faces: wide mouths, crooked teeth, bulging eyes, tongues. Eyes become **X's** on death, **spirals/stars** when stunned, and **narrowed slits** when angry.
- **Silhouette first:** Every character and enemy must be identifiable by silhouette alone. Exaggerate shapes (huge pauldrons, goofy helmets, outrageous plumes).

### 4.3 Line
- **Outer silhouette outline:** thick, near-black (very dark warm black, not pure `#000`), uniform in weight, with **round joins and round caps**. About **6 px at 1080p** for characters. It reads like a sticker outline around the whole figure.
- **Inner lines:** thinner (≈ 2.5–3 px) and used sparingly to separate parts and add detail (armor seams, brow lines, fabric folds). Slight tapering on stroke ends for a hand-inked feel.
- **Recommended technique (you may improve it):** render the character's fills to an offscreen canvas, derive the outer outline by drawing that silhouette offset around in many directions (dilation) in the outline color, then draw the fills over it. This gives a uniform, clean outer outline even while parts move, overlap, and squash. Inner lines are drawn per part.
- **Backgrounds use little or no black outline.** They are painted, soft-edged, and lower in contrast so characters pop off them.

### 4.4 Color and shading
- Palette is **saturated and warm**, with a clearly readable value structure: characters are the highest-contrast, highest-saturation things on screen; backgrounds are slightly softer and atmospheric.
- Each character uses a **tight palette** (about 5–7 colors). Knights' colors come from the player's dye choices.
- **Cel shading only on characters:** base color + **one hard-edged shadow shape** (a hue-shifted darker tone, shifted toward blue/purple, ~25–35% darker) + a **small highlight**. No smooth gradients on characters. Metal gets 2–3 crisp white diagonal shine strips and a little star-glint. Shadow shapes are real vector shapes that follow the part's volume and move with the part, not a fixed overlay.
- **Backgrounds:** painterly, layered fills with soft gradients, subtle grain/brush texture (generate procedurally and cache), light shafts, atmospheric haze, and warm lighting. Add a gentle vignette.

### 4.5 Environment structure
- **Parallax:** 6–8 layers (far sky, distant landmarks, mid-ground trees/buildings, near ground with set dressing, playable lane, foreground overlap silhouettes that drift in front). Foreground elements pass in front of the characters occasionally for depth.
- **Playable lane:** a horizontal band at the lower part of the screen (roughly 25–30% of screen height) where characters move in depth (up/down) as well as left/right. Characters scale very slightly with depth and always depth-sort correctly.
- **Ambient life:** drifting leaves, fireflies, embers, dust motes, swaying grass, chickens/critters, flickering fire. Backgrounds are never static.
- **Breakables and props:** barrels, crates, haystacks, pots, signposts, all outlined in character style (they're interactable), with satisfying break animations and drops.

### 4.6 Typography and UI
- UI looks hand-made: chunky outlined shapes, parchment/wood/iron panels, slight tilt, bouncy.
- All text uses a **heavy, rounded, hand-lettered feel**: bold font stack with thick dark outline, per-letter bounce/wobble on titles and pop-ups. If you can build a small custom stroke-based lettering routine for the logo and big banners, do it; otherwise use the heaviest rounded system fonts with a thick outline and a drop shadow.
- Damage numbers, combo counters, "LEVEL UP!", and "GO!" arrow are bold, outlined, bouncy, and colorful.
- Dialogue is **pantomime + pictogram speech bubbles** (little icons: sword, heart, exclamation, crown, skull, sweat drop) plus a storybook-style narrator caption box. Characters do not speak in sentences.

### 4.7 Tone and vibe
Goofy, irreverent, warm, slapstick, a little absurd. Silent protagonists with big personality. Cartoon violence is exaggerated and funny: enemies launch off-screen with a twinkle, pop into confetti-like debris, drop their pants (their armor), cry, hold up tiny white flags. Light toilet-humor beats are in-spirit and welcome (sparingly). Never mean-spirited or grim. Provide an option to turn the red splatter into harmless colored "goo" or off.

### 4.8 Style anti-patterns (never do these)
Thin hairline outlines. Gradient-heavy glossy characters. Pixel-art or low-poly look. Stick-figure or primitive-shape characters (rect + circle = failure). Emoji used as art. Visible rectangular sprite bounds. Different line weights between characters. Characters that look "pasted" onto the background. Muddy, low-saturation palette. Realistic proportions.

---

## 5. THE ANIMATION BIBLE (focus extremely hard here)

### 5.1 Principle
Every motion must have **weight, intention, and personality.** Apply all 12 principles on purpose: **squash and stretch, anticipation, staging, follow-through and overlapping action, slow-in/slow-out, arcs, secondary action, timing, exaggeration, solid drawing, appeal.** Characters should feel like rubbery cut-out puppets driven by a veteran animator.

### 5.2 The rig system you must build
- **Skeletal puppet rig**: hierarchical bones, each bone carrying one or more vector part-drawings. Minimum **22 parts for the knight** (head, helmet front, helmet back, visor, plume, eyes (separate), torso, belly, pelvis/tabard, cape/scarf chain, upper arms, forearms, hands, thighs, shins, boots, sword, shield) and **16+ for each standard enemy.**
- **Rubber-hose limbs:** limbs are curved shapes that bend smoothly (e.g., quadratic/bezier limb segments with a drawn bend point), not rigid rectangles.
- **Per-bone transforms:** position, rotation, scale X/Y (squash and stretch), plus visibility and part-swap (for mouth/eye/expression swaps).
- **Secondary motion physics:** damped **spring** simulation on plume, cape/scarf, belly, helmet bounce, hair/beard, loose straps, tabard, enemy accessories (pot lids, feathers, backpacks). These react to velocity, jumps, hits, and turns.
- **Smear and motion shapes:** custom smear frames or elongated "smear" part-variants on fast swings, plus additive weapon-trail arcs (white-to-color wedge with tapered ends) that match the swing arc exactly.
- **Procedural layers on top of keyframes:** breathing, idle weight shifts, blinking, look-at/aim, lean-into-movement, landing compression, hit-reaction additives (directional), and speed-based lean.
- **Animation data format:** Each animation is data: a list of keyframes (time in frames at 60 fps), per-bone transform values, per-key easing (easeOutBack, easeInOutCubic, spring, hold/stepped for impact snaps), **animation events** on frames (hitbox on/off, sfx, vfx, camera shake, hit-stop, footstep dust, spawn projectile, change expression), **cancel windows**, and **transition rules** between states. Interpolate at render rate.
- **Blending:** Cross-fade between states (e.g., 3–6 frames) except where a snap is intentional (impact poses).
- **Weapon-class movesets:** The sword class changes the *actual animations*, not just the sprite (see Section 7).

### 5.3 The Animation Lab (required, build it in Milestone 1)
A debug scene, accessible from the title menu and a hotkey, that is **the main tool for you and me to judge animation quality.** It must have:
- A character/enemy selector, animation selector, and loop toggle.
- **Speed control** (0.1× to 2×) and **frame stepping** (forward/back).
- **Onion skin** (ghost previous/next frames).
- **Overlays:** bones, hitboxes/hurtboxes, shadow, pivot points, outline-vs-fill layers.
- **Pose strip / contact sheet:** render N evenly spaced frames of any animation side by side on a single canvas, so a single screenshot lets you evaluate timing and poses.
- Live equipment swapping so every helmet/armor/sword combo can be checked for clipping and silhouette.

**You must use the Animation Lab for every animation:** generate the contact sheet, critique it, and revise. Do at least **two refinement passes** per major animation.

### 5.4 Animation Quality Bar (measurable)
- **Pausing on any frame must show a deliberate, appealing pose** with a readable silhouette. No frame is "just an in-between of two rotated sprites."
- **No whole-sprite rotation or translation passed off as animation.** Every limb, head, torso, and accessory moves independently with offset timing (overlap).
- **No linear interpolation** for character motion. Everything is eased with intent.
- **Every attack has all three phases:** anticipation (readable, ≥ 3 frames; heavier moves 12–18 frames), strike (1–3 frames with smear), and follow-through/recovery (≥ 6 frames, with overshoot and settle). Every impact has **five layers of juice**: hit-stop, screen shake, flash + squash/stretch on the target, impact burst VFX, and a distinct sound.
- **Every character has "life at rest":** breathing, weight shifting, blinking, plume/cape sway, and periodic idle fidgets (look around, yawn, polish helm, shadow-box, scratch butt) every 4–8 seconds of inactivity.
- **Loops must be seamless**, and walk cycles must feel like a bouncy waddle with head bob, weapon swing, plume bounce, and foot-planting dust.
- **Telegraphs are readable:** enemy wind-ups use unmistakable poses and colors/flash so players can react (accessible, not just color-coded).

### 5.5 Default timing targets (60 fps; tune by feel)
| Action | Anticipation | Strike | Hit-stop | Recovery |
|---|---|---|---|---|
| Light hit | 3–6 f | 2–3 f | 3 f | 6–10 f |
| Heavy hit | 12–18 f | 3 f | 7–9 f | 18–24 f |
| Jump | 4 f crouch | rise ≈ 18 f, hang 6 f | n/a | land squash 6 f |
| Boss kill | n/a | n/a | 20 f + slow-mo ramp | n/a |
Screen shake is **trauma-based** (decays smoothly), with a setting to reduce or disable it.

### 5.6 Required animation set: Knight (all must exist, all must be polished)
Idle (breathe, shift, blink) + 3 idle fidgets; walk; dash (double-tap); jump (crouch, launch stretch, apex hang, fall, land squash + dust); **light-attack combo chains** per sword class (≥ 4 distinct hits with a launcher finisher); **heavy attack**; **air attacks** (including a downward slam); **juggle follow-ups**; **guard** (raise, hold, block-hit reaction with spark, **perfect-parry** flash); **spell casts** (a unique cast pose and charge-up per school, plus held-charge loop); hurt (light/heavy/launch/ground bounce/slide); get-up (with invulnerable flicker); **downed** and **revive** (co-op); death; eat food (chomp with crumbs); drink potion; pick up item; open chest; **level-up pose** (starburst); victory pose (per-knight selectable taunt); entrance (drop-in from the sky); emotes.

### 5.7 Required animation set: Enemies and bosses
Every enemy needs: idle, walk, ≥ 2 attacks with distinct telegraphs, hurt (front/back/launched), knockdown + get-up, guard-break/stun (stars/spirals), a **unique funny death**, and a spawn-in. **Bosses/mini-bosses** also need: an **intro cinematic with name card**, phase transitions, enrage, vulnerability windows, a unique long death sequence with slow-mo, and a comedic send-off.

### 5.8 Juice and camera checklist
Hit-stop (scaled to hit weight) · trauma screen shake · white hit-flash for 2–3 frames · squash/stretch on target · impact-star/burst sprites with randomized rotation · sword-trail wedges · dust on landings/footsteps · debris and "gibs" with physics and bounce · coins that pop, bounce, and magnet to the player · floating damage numbers (crit variants) · combo counter with escalating scale/shake · slow-mo on boss kills and big reactions · small camera punch-in on heavy hits · low-HP vignette pulse · ambient particles · **dynamic camera** that frames all players and enemies, pans ahead of movement, and does cinematic dollies in boss intros.

### 5.9 Animation Pipeline (follow this for every animation)
1. Write a **Director's Note** (2–3 sentences: emotion, weight, timing rhythm).
2. Write the **key-pose table** (frame, pose description, easing, squash/stretch values, events).
3. Implement as data.
4. View it in the Animation Lab at 0.25×, 1×, and as a contact sheet.
5. Critique, fix, and repeat at least twice. Compare against the Quality Bar above.
6. Only then mark it done.

### 5.10 Anti-patterns (these produce stiff, "under-performing" animation. Avoid them)
Everything on the same timing curve · all limbs moving in sync · no anticipation · no settle/overshoot · rotating the whole character · missing secondary motion · attacks with no recovery weight · identical hit reactions · no hit-stop · flat linear tweens · animation that "works" but has no personality.

---

## 6. CORE GAME DESIGN (retain the classic mechanics)

- **Genre:** side-scrolling beat-'em-up with depth lanes. Walk left/right and up/down in the lane. Levels are a sequence of **screens/arenas**: advance → **camera locks** → fight a wave → "GO →" arrow flashes → advance. Occasional set pieces, platforming-lite moments, chases, and mini-games-lite beats.
- **Controls (suggested; make rebindable):** Move (WASD/arrows/left stick), **Light Attack**, **Heavy Attack**, **Jump**, **Magic A**, **Magic B**, **Guard** (hold), **Use Item/Interact**, Pause.
- **Combat depth:**
  - Light-attack **combo strings** that branch into heavy finishers/launchers, per sword class.
  - **Juggling:** launch an enemy, jump after them, and keep them airborne with air combos; finish with a slam. Different enemy weight classes (light enemies launch high, heavies barely budge, bosses have super-armor windows).
  - **Guard / parry:** a perfectly timed guard (≈ 6–8 frame window) negates damage, staggers the attacker, and refunds mana.
  - **Guard-break** enemies (shield bruisers) must be broken with heavies or magic.
  - **Magic:** Mana regenerates slowly and **refunds on landing hits**, so melee feeds spells and spells feed combos (see Section 8). Spells can **cancel out of combo strings**.
  - **Crits** from heavies on stunned enemies and perfect parries.
  - **Combo counter** that grants an **XP and gold multiplier.**
- **Frame-data driven:** Every attack has startup/active/recovery, damage, hit-stun, knockback vector, launch height, hit-stop, shake, and cancel windows in data. Hitboxes/hurtboxes are explicit (visible in debug view).
- **Enemy AI:** Attack-token system so enemies take turns instead of dog-piling unfairly; variety of approach behaviors (circle, flank, hold-back, rush); readable telegraphs; difficulty tiers (Casual / Normal / Hard) change damage, aggression, and token counts.
- **Items and economy:** Food (HP), potions (mana), loot from breakables and enemies, **gold** (spent at the merchant), **XP** (levels), **chests**, hidden collectibles. Weapons/armor drop or are bought.
- **Co-op (1–4 local):** shared screen, hot-join, revive by standing over a downed ally and mashing Use (with a ring-timer UI), friendly-fire toggle, enemy HP scaling per player count. Co-op must be built into the architecture from day one (entities, camera, HUD, input) even though you perfect single-player feel first.
- **Death:** Solo: restart from the last checkpoint with a small gold penalty. Co-op: downed allies can be revived; all-down = checkpoint retry.

---

## 7. THE KNIGHT CREATOR AND GEAR (replaces character selection)

At the start of a new profile, the player **creates their own knight** in an animated armory. The preview knight does idle fidgets, reacts to each equipment change with a quick poof/squash "wardrobe change" animation, and can be spun through poses (idle, attack, victory). Players can have **multiple saved knights** per profile (e.g., up to 4 slots for co-op).

### 7.1 Creator options
- **Name** and **banner/emblem** (a small procedural crest, selectable shapes and colors).
- **Helmet** (≥ 8 for Chapter 1), **Body armor** (≥ 6), **Sword** (see 7.3), **Shield** (≥ 3), plus **cape/scarf** and **plume** styles (≥ 3 each).
- **Dye system:** primary, secondary, and trim colors from a curated palette (shading, highlights, and outlines recompute so every dye combo keeps the style).
- **Visor eye style** (≥ 5 expressions: determined, derpy, grumpy, cheerful, sleepy) and a selectable **victory taunt** (≥ 3).
- **Build:** stocky / standard / lanky (rig-scale variation; hitboxes stay fair).
- **Starter archetype presets** that preconfigure stats and gear as a starting point (Bruiser / Duelist / Spellblade / Blank Slate), freely editable.

### 7.2 Gear buffs (stats, perks, set bonuses)
Every piece of gear carries **stat modifiers and optionally one small perk**, and these stack with allocated stats:
- **Helmets:** e.g., +mana regen, stun resistance, crit chance, magic-school boost, or a goofy perk.
- **Armors:** e.g., +DEF, resistances to specific schools/status effects, move speed, thorns, or a school boost. Armor weight class (light/medium/heavy) subtly changes the rig (bigger pauldrons, slower bounce, heavier footsteps) and the walk feel.
- **Swords:** the "sword buffs" system: damage, attack speed, reach, knockback, crit, on-hit effects, an **imbue affinity**, and a **moveset class** (below).
- **Set bonuses:** wearing 2/3 pieces of a themed set unlocks a perk, so mixing gear for a build is a meaningful choice.
- Items have rarity tiers with distinct outlines/sparkle (but in-style).

### 7.3 Sword classes (distinct movesets, not reskins)
Chapter 1 ships **3 sword classes**, each with its own full animation set (≥ 4-hit combo, heavy, air attack, launcher, spell-cast flourish):
- **Broadsword:** balanced, solid launcher.
- **Greatsword:** slow, huge arcs, big knockback, wide sweeps, super-armor on heavies.
- **Rapier:** fast, long thrusts, multi-hit flurries, low knockback, high crit.
Each class has **≥ 3 variants** (≥ 9 swords total) with different stat buffs, visuals, and an imbue affinity. Invent funny, original names.

### 7.4 How gear is acquired (Chapter 1)
Starter picks at creation · drops from enemies and breakables · hidden chests (one secret in each stage) · the **merchant** at Camp Rampart (gold) · boss rewards. A few cosmetic-only goofy items are unlocked by secrets.

---

## 8. STATS AND THE MAGIC SYSTEM (many magic stat types, not just one)

### 8.1 Allocatable stats (retains the classic four-stat feel, and expands it)
Each level grants **3 stat points** to spend (level cap in Chapter 1: **12**; design for a full-game cap of ~60 and a per-stat cap of 25, with gear able to push slightly past it). With 8 stats and a finite point budget, **players cannot max everything, so builds matter.**
- **Strength:** melee damage, knockback, heavy-attack power.
- **Defense:** damage reduction, guard efficiency, knockback resistance.
- **Agility:** move speed, attack speed, jump height, parry window.
- **Five magic school affinities** (each a separate stat to invest in):
  - **EMBER (fire):** burning damage-over-time, big bursts.
  - **FROST (ice):** slow, freeze, crowd control, shatter.
  - **STORM (lightning):** chains, speed, stun.
  - **THORN (nature):** roots, poison, healing blooms, summons.
  - **UMBRA (shadow):** teleports, lifesteal, pull/black-hole effects, debuffs.
Each school stat: raises that school's spell damage/effect strength, lowers that school's mana cost slightly, and **gates spell unlocks and evolutions at thresholds** (e.g., 5 / 10 / 15 / 20 / 25).
- Max mana is a flat base plus gear; mana regenerates slowly and **refunds on landing hits.**
- The level-up screen is a juicy, animated stat-allocation screen (character does the level-up pose, stat bars bounce as they fill). Provide a **cheap respec shrine** at Camp Rampart (cheap in Chapter 1) so players can experiment.

### 8.2 Powers: how they are unlocked and equipped (the build-crafting layer)
The loadout has **four kinds of slots**:
1. **Active Spells (2 slots: Magic A and Magic B).** Each spell belongs to a school.
2. **Rune (1–2 slots):** a **spell modifier** that changes how a spell behaves (Chapter 1 ships ≥ 4, e.g., *Echo* (casts twice at reduced power), *Pierce*, *Overcharge* (hold to power up), *Siphon* (restores HP/mana on hit), *Orbit*).
3. **Imbue (1 slot):** enchants the **sword's normal attacks** with a school's effect (burning slashes, freezing slashes, shocking slashes, etc.).
4. **Passive Charm (1 slot):** a small build-defining passive (e.g., "mana refund doubles on parry").

**Unlocking** has two parts so progression feels earned:
- **Learn it:** find or buy a **Tome** (dropped by mini-bosses/bosses, hidden in a secret per stage, or sold by the merchant), then
- **Evolve it:** raising the school stat past thresholds upgrades the spell to **Tier II** (bigger/improved behavior and visibly upgraded FX) and later **Tier III** (built into the data model; Tier III content may ship in later chapters).

**Chapter 1 magic content (minimum, all fully animated and polished):**
- 5 schools × 2 spells = **10 spells**, each with a **unique cast animation, unique FX, unique sound, and a distinct gameplay role**, plus a Tier II upgrade for each.
- Example spells (rename/improve freely, keep original): Ember: *Cinder Dart* (fast fire shot that ignites), *Pyre Slam* (fiery ground-pound shockwave). Frost: *Rime Lance* (piercing ice spear), *Glacier Row* (line of ice spikes). Storm: *Zap Chain* (jumps between enemies), *Thunder Dash* (dash through enemies, stunning). Thorn: *Bramble Burst* (roots + poison), *Sprout Buddy* (summons a cute plant ally that fights for a while). Umbra: *Shade Step* (teleport behind + shadow-clone slash), *Gloom Orb* (slow black hole that drags enemies together).
- **≥ 4 Runes, 5 Imbues (one per school), ≥ 3 Charms.**

### 8.3 Elemental reactions (the "crazy combos" layer)
Implement **≥ 5 reactions** triggered when schools interact on the same enemy, each with distinct animated FX, a pop-up name, and a bonus effect. Examples (improve freely): Ember + Frost → **Steam Burst** (area blind/confuse); Frozen + Heavy hit → **Shatter** (big bonus damage + ice shards); Storm + Frost → **Superconduct** (chain jumps farther); Ember + Thorn → **Wildfire** (spreads burn to all rooted enemies); Umbra + Storm → **Void Surge** (pulls enemies in, then detonates). Include an in-game **Codex** page that lists discovered reactions.

### 8.4 Why this creates "crazy knights"
Gear stat buffs × allocated stats × spell choices × runes × imbues × charms × reactions × sword moveset. Verify with at least **6 distinct viable builds** and test them (e.g., Thorn summoner-tank, Storm rapier speedster, Ember greatsword bruiser, Frost-shatter combo build, Umbra assassin, Hybrid Ember/Frost steam build).

---

## 9. ENEMIES AND BOSSES (Chapter 1)

Enemy faction: **The Gloaming Horde** (scruffy raiders and goblin-ish henchfolk in mismatched scrap armor, wooden smile-masks, pots and pans as helmets, serving the villain). Original designs; goofy, with distinct silhouettes.
- **Mask Grunt:** basic melee, cleaver. 2-hit string, slow wind-up, dies funny (spins into the sky wearing his own mask).
- **Cabbage Slinger:** ranged, lobs veggies in arcs, retreats when approached, has a panic-flee behavior when low HP.
- **Pot-Lid Bruiser:** shield-bearer. Blocks front attacks, charges, must be guard-broken (heavy attack, spell, or parry).
- **Torch Scamp:** throws fire, leaves flaming patches, **explodes** when killed in a flashy-but-fair way, lights props on fire.
- **Mini-boss: "Bonebucket Brute":** a huge brute with a bucket helmet and a swinging anvil-on-a-chain; has telegraphed slams, a spin, a charge, and a stagger meter.
- **Chapter boss: "Warlord Brutus Barrelbelly":** a gigantic, comically round warlord in a siege-ram wagon/barrel armor. **Three phases:** (1) heavy melee and rolling barrels, (2) summons Gloaming reinforcements with a war-horn while a weak point is exposed, (3) enraged, flaming barrel charges and wall-bounce. Has a name-card intro, mid-fight banter in pictograms, a long comedic death with slow-mo, and a reward.
Each enemy: distinct sound set, distinct telegraph, funny death, weight class, token cost, and data-driven stats.

---

## 10. WORLD, STORY, AND FULL-GAME ROADMAP (architect for it; build only Chapter 1)

### 10.1 Setting and premise (original; refine freely, keep silly and sincere)
Years after "the last great siege" (never named), the **Kingdom of Hearthmoor** is at peace, and the old heroes are retired legends who now run taverns and tell exaggerated stories. The kingdom's magic is held in **four Emberstones**, one in each of four **Beacon Keeps**. During the Beacon Festival, a petty, theatrical sorcerer, **Ozmund Dreadmantle, the Gloaming Magus**, crashes the party, steals the stones, and kidnaps the **four royal heirs** who guard them. The Order of the Rampart calls for a fresh generation of knights: the player's custom knights.

### 10.2 Chapter roadmap (for architecture and extension; do NOT build beyond Chapter 1)
1. **Cinder Vale:** farmland, burning hamlet, forest trail, gatehouse. First stone and first heir. *(Build this one.)*
2. **Mudwater Marsh:** swamp, boats, a rickety town on stilts.
3. **Frostfang Peaks:** blizzards, ice caves, avalanche set pieces.
4. **Sunscorch Dunes:** desert caravans, temples, sandstorms.
5. **The Clockwork Citadel:** industrial fortress, conveyor/crusher set pieces.
6. **The Gloaming Spire:** final tower, final boss, true ending.
Each chapter adds: a biome, an enemy faction, a mini-boss and boss, new gear/spell tomes, one new mechanic, and a rescue payoff. Design your save format, content tables, level scripting, and cutscene system so adding chapters is data work, not engine work.

### 10.3 Rescue payoff
End each chapter with an original, over-the-top rescue gag (in the same spirit as a classic "rescue + silly reward" beat, but your own bit, e.g., the rescued heir hugs the knight so hard that the helmet pops off, or throws a ridiculous victory parade).

---

## 11. CHAPTER 1 SPEC: "CINDER VALE" (short, polished, bug-free). Target 20–30 minutes

Short **without feeling forced.** Every minute should be handcrafted.

1. **Title screen:** Hand-lettered animated logo, parallax scene, knights in the background doing idle gags. Menu: Play, Continue, Armory/Knights, Animation Lab (debug), Options.
2. **Opening storybook cutscene (skippable; ~45–60 s):** 5–6 animated panels in full style (using the real rig and parallax). Narrator captions + pictograms. Peaceful festival, Gloaming Magus crashes in, stones stolen, heirs kidnapped, the Order calls for new knights.
3. **Knight Creator:** Section 7, with a friendly Armorer NPC (pantomime) who gives a short tutorial.
4. **Camp Rampart (hub, appears between stages):** Armory (change gear/dyes), **Spellbook** (equip spells/runes/imbue/charm), **Stat Board** (allocate points), **Merchant** (buy gear/tomes/consumables), **Respec Shrine**, **Codex**, and the stage map. Warm, alive, animated. Every station has idle gags.
5. **Stage 1-1 "Harrowfield Hamlet" (≈ 6–8 min):** Inline tutorial through play (move, light combo, heavy, jump, air combo/juggle, guard/parry, first spell, food/potions, breakables). Enemies: Mask Grunt, Cabbage Slinger. Burning houses in the background, panicked chickens, a farmer waving a pitchfork, a market-square arena lock, and a finale vs. the **mini-boss Bonebucket Brute.** Reward: first **Tome**, first gear drop, level-ups.
6. **Stage 1-2 "Briarwood Trail" (≈ 6–8 min):** Forest path, new enemies Pot-Lid Bruiser and Torch Scamp, environmental set piece (rolling logs or a collapsing bridge, plus a chase beat), a hidden secret room with a Tome, an ambush arena with mixed enemy types, a light-shaft forest vista.
7. **Stage 1-3 "Gloam Gatehouse" (≈ 6–8 min):** Siege gate, ladders, ramparts, catapult set piece, a final gauntlet, then the **boss fight vs. Warlord Brutus Barrelbelly.** Rescue payoff cutscene. Reward: gear piece, tome, big XP.
8. **Results screen:** Animated tally (XP, gold, combo bonus, unlocks), then **Chapter 1 Complete**, with a teaser panel for Chapter 2 and a "To be continued."

**Chapter 1 targets:** ≈ Level 8–10 by the end on Normal; all five schools accessible; at least 6 builds viable; clear difficulty for Casual/Normal/Hard; no soft-locks; fully playable solo and in 2–4 player co-op.

---

## 12. UI, AUDIO, SAVE, SETTINGS, DEBUG

- **HUD:** per-player portrait (the knight's actual face/helmet, reacting to damage/low HP), HP bar, mana bar, XP/level, gold, spell icons with cooldown/mana feedback, combo counter, floating pop-ups. In-style, bouncy, never cluttered. Co-op HUDs arranged at the screen corners/bottom.
- **Menus:** title, pause, options, controls/rebinding, keyboard + gamepad navigation, every menu animated (bouncy in/out, button squash on press).
- **Audio (WebAudio synthesis):**
  - **Music:** loopable, jaunty medieval-comedy score synthesized in code (lute-like plucks, brass-ish saw leads, march drums, tambourine, bass), with different tracks for title, camp, combat, boss, and cutscenes, and smooth crossfades.
  - **SFX:** crunchy hit variations (pitch/rate randomized per hit, layered per weapon class and school), whooshes, parry "ting", coins, level-up fanfare, food crunch, enemy voices (silly synthesized grunts/squeals), UI boops, ambient loops (fire, crickets, wind). Mixer buses with volume sliders.
- **Save:** localStorage profile with multiple knights, unlocks, codex, settings (with in-memory fallback and a versioned schema).
- **Settings:** audio sliders, screen shake (0–100%), hit-stop on/off, flash reduction, splatter style (red / goo / off), difficulty, controls, fullscreen, damage-number toggle.
- **Debug menu (hotkey):** god mode, spawn any enemy, give XP/gold/items/tomes, skip to boss, show hitboxes/hurtboxes/AI tokens, FPS/frame-time graph, slow-mo, frame-step, toggle parallax layers, jump to any stage. Include basic numeric self-tests for progression math, damage formulas, and save/load.

---

## 13. MILESTONES AND GATES (do them in order; do not skip a gate)

**M0 — Bibles and Architecture (write, don't code yet).**
Write your own **Art Bible** (exact numbers: line weights, palettes, proportions), **Animation Bible** (rig spec, data format, timing table), **Architecture** (modules, update loop, data schemas, extension plan for later chapters), **Content Manifest** (exact lists of every item, spell, enemy, prop, animation for Chapter 1), and **Risk List.** Keep it concise but specific.

**M1 — Engine Core + Animation Lab + STYLE PROOF.**
Renderer, fixed timestep, input, camera, particles, audio bus, the rig and animation system, the outline/shading pipeline, spring physics, and the **Animation Lab.** Produce a **Style Proof**: one fully rigged knight (idle, walk, one attack) and one enemy standing on a painted, parallaxed background slice, with a hit-effect demo.
> **GATE 1 (STYLE LOCK).** Self-critique against Section 4 and Section 5.4. Art-style fidelity and animation must each score ≥ 9/10. If not, iterate here, before building anything else. **Everything else is built on this.**

**M2 — The Knight, complete.**
Full rig, every animation in 5.6 for all 3 sword classes, equipment-swap system (all helmets, armors, shields, capes, plumes, dyes), creator scene with live preview.
> **GATE 2:** Contact-sheet review of every animation; all gear combos checked for clipping and silhouette; style and animation ≥ 9/10.

**M3 — Combat Feel (training-dummy sandbox).**
Movement in lanes, combos, juggling, guard/parry, hit detection from frame data, all five juice layers, damage numbers, combo counter.
> **GATE 3 (FEEL LOCK):** Hitting a dummy for 60 seconds must feel great. All attacks tuned; no hit-detection bugs; 60 fps.

**M4 — Enemies, AI, Items.**
All Chapter 1 enemies and the mini-boss with full animations and AI, breakables, food/potions/gold/chests, HUD, hurt/death/revive.
> **GATE 4:** Each enemy reviewed in the Animation Lab (telegraphs readable, deaths funny); AI fair at all difficulties.

**M5 — Magic and Progression.**
All 5 schools / 10 spells / Tier II / runes / imbues / charms / reactions; XP, level-up, stat allocation, loadout UI, tomes, unlocking, respec.
> **GATE 5:** Every spell has unique animation, FX, sound, role. All 6 sample builds tested and viable. Progression math unit-tested.

**M6 — World and Story.**
All three stages with 6–8 layer parallax, set pieces, arena logic, checkpoints, secrets, the boss, the cutscene system, the opening and rescue cutscenes, and the results screen.
> **GATE 6:** Full playthrough of each stage; background art matches the style (painterly, soft, layered); boss fight is exciting and bug-free.

**M7 — Hub, Menus, Audio, Save, Co-op.**
Title, Camp Rampart, all UIs, music and SFX, saving, settings, rebinding, gamepad, 2–4 player co-op.
> **GATE 7:** Menus fully navigable by keyboard and gamepad; co-op tested; audio mixed; no softlocks.

**M8 — Polish and Bug Hunt.**
Multiple full start-to-finish playthroughs (solo and co-op, three difficulties, three different builds). Fix bugs. Profile and optimize. Final art/animation pass on anything still < 9/10. Write the **QA Report.**
> **GATE 8 (CHAPTER LOCK):** Zero known crashers or softlocks. All checklist items pass. Only honest, minor issues remain in the QA Report.

---

## 14. DELIVERY FORMAT

1. **First message:** state your tools and what you can and cannot verify; give the Art Bible, Animation Bible, Architecture, Content Manifest, and Risk List (M0).
2. **Then build milestone by milestone**, giving each Gate Review as a brief report (checklist ✔/✘, art/animation scores, issues found and fixed) before moving to the next.
3. **Final deliverable:** the complete, runnable Chapter 1 project, **how to run it**, the controls, the **QA Report** (what was tested, how, known issues), and a short **Chapter 2 Extension Guide** (how to add a chapter in the data layer).
4. **Then STOP.** Do not start Chapter 2. Wait for my feedback.

Code standards: clean, commented where non-obvious, data-driven, no dead code, no placeholder art, no "TODO" or "coming soon" in anything reachable.

---

## 15. FINAL REMINDERS (read these once more before you start)

- It must **FEEL like a Castle Crashers sequel**: chunky thick-outlined cartoon knights, slapstick brawling, crunchy juggling combos, goofy humor, co-op chaos. But with **100% original characters and content.**
- **Art style is #1, animation is #2.** Roughly half your effort goes to art and animation. When you think an animation is done, do one more pass.
- **Perfect each gate before moving on.** Do not stack unfinished work.
- **Chapter 1 only.** Short, complete, flawless. Then stop and wait for me.
- **Be honest** about what you've verified and what you haven't.

Begin with Milestone 0.

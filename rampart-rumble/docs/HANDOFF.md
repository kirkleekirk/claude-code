# Rampart Rumble — State Handoff

_Read this first when resuming. Kept current at every gate._

## Status
| Milestone | State |
|---|---|
| M0 Bibles / architecture | ✅ `docs/M0_DESIGN.md` |
| M1 Engine + Animation Lab + Style Proof | ✅ Gate 1 passed (`docs/GATES.md`) |
| M2 Knight complete | ✅ Gate 2 (`docs/GATES.md`): restyle, 116 clips, gritty world, Muster screen; Gate 2b sharp-line pass on knights and grunt |
| M3 Combat feel sandbox | ⏭ next |
| M4–M8 | pending |

## How to run
Open `index.html` in a browser (works from `file://`); it starts on the Muster screen. The same files run
as a claude.ai artifact (a sandboxed frame: no gamepad permission, keys only after a click) and on phones
(touch controls appear on coarse-pointer devices or after the first touch; portrait shows a "turn sideways" note).
URL options: `?scene=creator` Muster (`&cards=N&forge=i&row=r&ready=i` preview hooks) ·
`?scene=lab` Animation Lab · `?scene=play` play slice · `&theme=hamlet|forest|gate` · `&demo=1` autopilot knight ·
`&gear=N` loadout preset · `&manual=1` no RAF loop (tests drive `RR.App.step(n)`).
Lab URL extras: `char=knight|grunt&clip=…&sheet=10&t=…&speed=…&onion=1&bones=1&boxes=1&bg=1`.

## Files (load order = `index.html`)
- `src/engine/core.js` — `RR` namespace, math, easing (`plant`, `hold`, `outBackBig`…), colour (`shade` → base/shadow/light/dark), matrices, RNG, pool, springs, `RR.INK`, `RR.LIGHT`, `RR.LINE`.
- `src/engine/pen.js` — path builders (`RR.Shape`), display list `RR.Pen.List` with two-pass outline render (`outline:false`, `paint:false`, `flash`); mitred joins inside a render (restored to round after); tubes take `lames` (plate joint lines).
- `src/engine/rig.js` — 41-channel pose, solver (FK arms, IK legs, rubber hose), spring chains (`maxBend` keeps ribbons from folding).
- `src/engine/anim.js` — clip compile/sample (per-key ease, stepped channels, `bl` blade pseudo-channel, drag), `Player` (events, blend, cancel windows).
- `src/engine/puppet.js` — Player + procedural life layers + root motion (`rootDX`).
- `src/engine/app.js` — canvas/letterbox/DPR, `RR.Layer`, scene stack with iris wipe, fixed 60 Hz loop.
- `src/engine/save.js` — `RR.Store` (localStorage w/ fallback), `RR.Settings`.
- `src/engine/audio.js` — synth SFX recipes + `MIX`, buses, unlock/blur, `analyze()` for tests.
- `src/engine/input.js` — devices kbA/kbB/pad0-3/touch, `live(d)`, bindings, menu repeat. `mouse.pressed` lasts one
  tick (update code); `mouse.clicked` lasts until the next render (`UI.takeClick` reads it: a slow frame runs
  several ticks before it draws). `navigator.getGamepads()` is wrapped (it throws in frames without permission).
- `src/engine/touch.js` — `RR.Touch`: pointer events; a scene with `touchPad()` true gets a floating stick (left
  42%) and buttons (`BTNS`: only actions that work today); any other finger is a tap that drives `RR.Input.mouse`
  and clicks on release unless it travelled (swipes scroll lists). Add a button per action as M3+ wires them.
- `lettering.js`, `fx.js` (pool, impact/dust/goo/…, `Trail`), `camera.js`, `ui.js`.
- `data/moves.js` — hurtboxes + move frame data (`RR.DATA.hurt`, `RR.DATA.moves`).
- `data/creator.js` — Muster option lists, muted dye palette, archetypes (stats + looks).
- `src/game/art_common.js`, `knight_art.js` (gear tables, `puppet(lo)`), `enemy_art.js`.
- `src/game/anim_gen.js` (walk generator), `anims_knight.js`, `anims_enemy.js`.
- `src/game/backgrounds.js` — cel-painted parallax painters, themes hamlet/forest/gate.
- `src/game/world.js` — `RR.LANE`, `RR.Actor` (physics, animate, view interpolation, trail sampling), `RR.World` (hit-stop, z-sort, camera).
- `src/game/combat.js` — hitbox vs hurtbox, damage, hit-stop policy, FX, gore, SFX.
- `src/game/knight.js` — knight controller (idle/walk/light1, buffer, autopilot hook).
- `src/game/enemy.js` — `RR.Enemy` reactions + `RR.Grunt` (training-post behaviour for now).
- `src/scenes/lab.js`, `src/scenes/play.js` (`enter({ profiles })` spawns the mustered party),
  `src/scenes/creator.js` (the Muster screen: four cards, per-device input, wardrobe, countdown), `src/main.js`.

## Conventions that bite
- Arm angles: 0 down, 90 forward, 180 up. Blade angle = fa1+fa2+fa3+90+wr; author with `bl`.
- A key's ease = how the pose *arrives* at that key. Stepped channels (`shz eye mo wz`) switch on arrival.
- `wz` moves the whole front-arm group in z (−10 = behind the head).
- Root-motion clips: keyed `x` is consumed by the actor (`pup.rootDX`), zeroed in the pose.
- Hit-stop: light hits freeze attacker+victim (`World.hitStop(n, att, vic)`), heavy freezes the world.
- Lane: screen y = 740 + z − h; depth scale 0.93→1.04.

## Art direction (user feedback, binding)
- Knights and world must read as the gritty original, not "friendly and childlike": muted
  palette, khaki haze, war debris, hard chiselled lettering, matte FX (no glossy bubbles).
- Keep the iconic four-card select screen (done as the Muster screen); never use the
  crossover DLC characters as design references. Never copy reference images into the repo.
- Characters: "sharp lines where they were needed". Domes and limbs stay full and round,
  but rims, cut-outs, plate edges, hilts and tips end in crisp corners. Author corners as
  poly vertices or blob points `[x, y, 1]` (the ink pass mitres them); use tapered ink
  (`S.taper`) for interior lines; no glossy streaks; plate limbs carry lames (Gate 2b).

## Next (M3 — Combat feel sandbox)
Knight controller beyond idle/walk/light1: full light chain, heavy, launcher, air attacks,
jump, dash, guard/parry, hurt reactions, juggles; tune hit-stop, knockback and cancel
windows in context (light 3's stiff hold is on the list). Then M4 enemies/HUD in the
gritty style.

## Open issues
- Real gamepads untested on hardware (mapping is standard; preview hooks only).
- World polish: cottages slightly clean, forest canopies a little rounded (awaiting the user's verdict).
- Knight `onHit` reactions not implemented yet (no enemy attacks exist until M4).
- Background zoom-out (co-op camera) not yet applied to parallax layers.
- Performance with 16 enemies unmeasured (watch character render cost).

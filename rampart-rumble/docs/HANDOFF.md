# Rampart Rumble — State Handoff

_Read this first when resuming. Kept current at every gate._

## Status
| Milestone | State |
|---|---|
| M0 Bibles / architecture | ✅ `docs/M0_DESIGN.md` |
| M1 Engine + Animation Lab + Style Proof | ✅ Gate 1 passed (`docs/GATES.md`) |
| M2 Knight complete | ⏭ next |
| M3–M8 | pending |

## How to run
Open `index.html` in a browser (works from `file://`). URL options:
`?scene=lab` Animation Lab · `?scene=play` play slice · `&demo=1` autopilot knight ·
`&gear=N` loadout preset · `&manual=1` no RAF loop (tests drive `RR.App.step(n)`).
Lab URL extras: `char=knight|grunt&clip=…&sheet=10&t=…&speed=…&onion=1&bones=1&boxes=1&bg=1`.

## Files (load order = `index.html`)
- `src/engine/core.js` — `RR` namespace, math, easing (`plant`, `hold`, `outBackBig`…), colour (`shade` → base/shadow/light/dark), matrices, RNG, pool, springs, `RR.INK`, `RR.LIGHT`, `RR.LINE`.
- `src/engine/pen.js` — path builders (`RR.Shape`), display list `RR.Pen.List` with two-pass outline render (`outline:false`, `paint:false`, `flash`).
- `src/engine/rig.js` — 41-channel pose, solver (FK arms, IK legs, rubber hose), spring chains.
- `src/engine/anim.js` — clip compile/sample (per-key ease, stepped channels, `bl` blade pseudo-channel, drag), `Player` (events, blend, cancel windows).
- `src/engine/puppet.js` — Player + procedural life layers + root motion (`rootDX`).
- `src/engine/app.js` — canvas/letterbox/DPR, `RR.Layer`, scene stack with iris wipe, fixed 60 Hz loop.
- `src/engine/save.js` — `RR.Store` (localStorage w/ fallback), `RR.Settings`.
- `src/engine/audio.js` — synth SFX recipes + `MIX`, buses, unlock/blur, `analyze()` for tests.
- `src/engine/input.js`, `lettering.js`, `fx.js` (pool, impact/dust/goo/…, `Trail`), `camera.js`, `ui.js`.
- `data/moves.js` — hurtboxes + move frame data (`RR.DATA.hurt`, `RR.DATA.moves`).
- `src/game/art_common.js`, `knight_art.js` (gear tables, `puppet(lo)`), `enemy_art.js`.
- `src/game/anim_gen.js` (walk generator), `anims_knight.js`, `anims_enemy.js`.
- `src/game/backgrounds.js` — cel-painted parallax painters, themes hamlet/forest/gate.
- `src/game/world.js` — `RR.LANE`, `RR.Actor` (physics, animate, view interpolation, trail sampling), `RR.World` (hit-stop, z-sort, camera).
- `src/game/combat.js` — hitbox vs hurtbox, damage, hit-stop policy, FX, gore, SFX.
- `src/game/knight.js` — knight controller (idle/walk/light1, buffer, autopilot hook).
- `src/game/enemy.js` — `RR.Enemy` reactions + `RR.Grunt` (training-post behaviour for now).
- `src/scenes/lab.js`, `src/scenes/play.js`, `src/main.js`.

## Conventions that bite
- Arm angles: 0 down, 90 forward, 180 up. Blade angle = fa1+fa2+fa3+90+wr; author with `bl`.
- A key's ease = how the pose *arrives* at that key. Stepped channels (`shz eye mo wz`) switch on arrival.
- `wz` moves the whole front-arm group in z (−10 = behind the head).
- Root-motion clips: keyed `x` is consumed by the actor (`pup.rootDX`), zeroed in the pose.
- Hit-stop: light hits freeze attacker+victim (`World.hitStop(n, att, vic)`), heavy freezes the world.
- Lane: screen y = 740 + z − h; depth scale 0.93→1.04.

## Next (M2 — Knight complete)
Full §5.6 knight set for broad/great/rapier (idle, walk, run, jump/fall/land, light chain,
heavy, launcher, air attacks, guard/parry, dodge, hurt/knockdown/getup, cast, emote/taunts,
revive, victory…), ≥2 refinement passes each in the Lab; gear swap on all; Knight Creator
scene; fix `next:` names in clip data.

## Open issues
- Knight `onHit` reactions not implemented yet (no enemy attacks exist until M4).
- Background zoom-out (co-op camera) not yet applied to parallax layers.
- Performance with 16 enemies unmeasured (watch character render cost).

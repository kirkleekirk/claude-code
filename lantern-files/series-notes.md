# The Lantern Files: series notes

## Reuse
- `engine/cast.js`: Wren, Haru, Grandmother, Okuri-inu (side and front), the bamboo-limbed second creature.
- `engine/sets.js`: bamboo road, head-on road (dusk and night), entry hall, porch, props.
- `engine/scenes.js`: episode 1 shots. `sound.py`: every sound, made in code. `render.js`: frames to MP4.
- `script.json` holds the words, key words, caption breaks ( / ) and pauses. Run `timeline.py`, `cues.js`, `sound.py`, `render.js` in that order.
- Put voice clips in `audio/voice/<ACT>_<line>.wav` and `timeline.py` re-times every shot, caption and step.

## Episode 1 decisions
- Gold ripples and paw marks = the dog. Pale ripples and claw marks = the second creature.
- The second creature hides as two bamboo stalks. Never show its body before "something tall unfolded".
- Line changed: "Behind it, something tall unfolded" became "Behind me", so the dog leaps over Wren toward it.

## Watch for next time
- Night scenes need bright base colours; the light layer darkens everything.
- Keep foreground bamboo off faces.

## Sources and licences
- Folklore: https://en.wikipedia.org/wiki/Okuri-inu (opened December 23, 2026).
- Map outline: Natural Earth, public domain, from the npm package world-atlas 2.0.2.
- Fonts: Fira Sans ExtraBold and Yuji Syuku, both SIL Open Font License (texts in `fonts/`).
- Sound: all synthesised in `sound.py`. No samples and no commercial music.

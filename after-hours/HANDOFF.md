# After Hours: handoff

The non-explicit core is finished and playable. This file covers what the art, audio and adult passes need.

## Run it

Double-click `index.html`. There is no build step, no server and no network access.

Add `?dev=1` to the address for a floating panel: jump to any night, scene, beat or ending, edit stats and flags, and unlock the gallery. It also runs a data check on load, and its title bar says `data OK` or how many problems it found (listed in the console). Dev mode uses your normal saves. Without `?dev=1` the panel is never created.

```
after-hours/
├── index.html
├── README.txt
├── HANDOFF.md
├── css/style.css
├── js/
│   ├── data.manifest.js   art, audio, characters, locations
│   ├── data.scenes.js     nights, flags, beats, scenes, endings
│   ├── engine.js          rules, sequencing, saves (no DOM)
│   ├── ui.js              placeholders, audio, stage, screens, modals
│   └── game.js            flow, input, dev panel
└── assets/
    ├── art/               empty: drop <id>.png here
    └── audio/             empty: drop <id>.mp3 here
```

## Add art

Put a PNG at `assets/art/<id>.png`. It replaces the placeholder on the next load, with no code change.

| Kind | Ids | Shape | Notes |
|---|---|---|---|
| Background | `bg_cafe` `bg_backroom` `bg_rooftop` `bg_diner` `bg_apt` | 16:9, 1920×1080 or larger | Cropped to fill. Phones show only about the middle quarter. |
| Sprite | `wren_` `neutral/smile/flustered`, `roxy_` `neutral/grin/pout`, `malo_` `neutral/tilt/soft` | 5:8 portrait, transparent | Anchored to the bottom. Keep all three poses of a character at the same scale. |
| CG | `cg_01` to `cg_10` | 16:9, 1920×1080 or larger | The text box covers about the bottom 30%. Keep faces above it and near the middle. |

To add a new image, add a line to `AH.ART` in `js/data.manifest.js`. Anything with `kind: 'cg'` appears in the gallery by itself.

**In the café, the L in the neon sign is dead** (THE AST DROP) until Night 5, and only comes back if the player buys a new one. Paint `bg_cafe` with the L dark.

### Where each CG appears

| CG | Title | Shown in |
|---|---|---|
| `cg_01` | Closing Time | `s_n1_closing`, and the Regular ending |
| `cg_02` | Rooftop Cigarette | `s_n2_rooftop` |
| `cg_03` | Encore | `s_n5_party`, choice 4 (line `l_n5_052`) |
| `cg_04` | Skull & Sugar | `s_n3_diner` |
| `cg_05` | Opening the Door | Opening the Door ending |
| `cg_06` | The Ledger | `s_n4_ledger` |
| `cg_07` | Last Call | Last Call ending |
| `cg_08` | Signal Found | Signal Found ending |
| `cg_09` | The Last Drop | `s_n5_party` |
| `cg_10` | After Hours | After Hours ending |

## Add audio

Put an MP3 at `assets/audio/<id>.mp3`. Missing files are silent. Loop and volume are set per id in `AH.AUDIO`.

| Id | Plays |
|---|---|
| `music_title` | Title screen |
| `music_night` | Shifts, beats, night wrap, Night 1 scene |
| `music_soft` | Night 2 and 3 scenes |
| `music_heat` | Night 4 and 5 scenes |
| `music_ending` | Endings |
| `sfx_click` | Picking a choice, and Malone's camera shutter |
| `sfx_confirm` | New game, load, next night |
| `sfx_bell` | Café door, diner plates |
| `sfx_steam` | Espresso machine |
| `sfx_chime` | 3:00:00, and the volume slider test |
| `sfx_heart` | Kisses |
| `sfx_keytar` | Roxy |
| `sfx_static` | Flickering lights, Malone's signal |

Browsers block sound until the first tap or key press, so title music starts then.

## Add the adult layer

1. Create `js/data.adult.js`.
2. In `index.html`, uncomment the `data.adult.js` script line. It is already in the right place.

Nothing else changes. The layer plays only when **both** are true: the player has set Content level to Explicit, and `AH.ADULT` has an entry for that scene id.

```js
window.AH = window.AH || {};

AH.ADULT = {
  s_n2_rooftop: {
    insertAfter: 'l_n2_011',   // these lines play straight after this one
    cg: 'cg_02',               // shown while they play
    intensity: 1,              // 1 to 3: strength of the rose glow at the screen edges
    unlockGallery: 'cg_02',    // unlocked when the first line shows
    lines: [
      { id: 'x_n2_001', who: 'wren', sprite: 'wren_smile', text: 'Dummy line one.' },
      { id: 'x_n2_002', who: 'narr', text: 'Dummy line two.', sfx: 'sfx_heart', fx: 'heart' }
    ]
  }
};
```

- Keys are main scene ids. Beats and endings are not supported.
- Lines use the normal line shape. Give them ids that no other line uses (an `x_` prefix is safe).
- `insertAfter` can be any line in the scene, including one in a choice's response. If the id doesn't exist, the engine uses the scene's `escalation.afterLine` and logs a warning.
- After the splice, the base scene carries on with the sprite, CG and music it would have had anyway.
- To use new images, add them to `AH.ART` at the top of `data.adult.js`.
- The level can be changed mid-scene. Switching off during an adult line returns to the line before the splice.
- Choosing Explicit asks the player to confirm they are 18 or over.

**Keep this true:** every character in the cast is an adult, and so is the player.

### Escalation anchors

| Scene | Anchor | CG | Intensity |
|---|---|---|---|
| `s_n1_closing` | `l_n1_009` | `cg_01` | 1 |
| `s_n2_rooftop` | `l_n2_009` | `cg_02` | 1 |
| `s_n3_diner` | `l_n3_010` | `cg_04` | 1 |
| `s_n4_ledger` | `l_n4_010` | `cg_06` | 2 |
| `s_n5_party` | `l_n5_010` | `cg_09` | 3 |

The base game uses these too: the CG appears on the line after the anchor.

## Display rules

- **CG:** a line's `cg` stays up, over the background and sprite, until a later line sets another `cg` or `cg: null`, or the beat or scene ends. Lines without a `cg` key leave it alone.
- **Sprite:** a line's `sprite` wins. Otherwise the same speaker keeps their current sprite, and a new speaker gets `<who>_neutral` if that art id exists. If it doesn't (narrator, you, cameos), the sprite hides. That is why many narration lines name a `sprite`: it keeps the character on screen.

## Additions to the data contract

All optional. Everything you specified keeps its exact shape.

| Field | Use |
|---|---|
| `cond.minTips` | Tips gate. Pair it with a negative `effects.tips`. |
| `choice.hint` | Replaces the automatic "Needs: …" text on a locked choice. |
| `choice.hidden` | Not shown at all until unlocked. Used for `three_am_truth`. |
| `beat.repeatLines` | Shorter opening when the counter is picked twice in one night. |
| `clock` on a beat, scene or line | Time on the location plate. |
| `name` on any line | Works for everyone, not only cameos. |
| `ending.hint` | Clue on the Endings screen. |
| `AH.NIGHTS`, `AH.FLAGS` | Night titles, and flag names for hints, the receipt and the dev panel. |

## Endings

Checked from the top after Night 5. The first match wins.

| Ending | Needs |
|---|---|
| After Hours | Bond 70, Heat 70, `party_set` |
| Signal Found | `malo_trust`, `saw_signal`, `three_am_truth` |
| Last Call | Heat 60, `roxy_route` |
| Opening the Door | Bond 60, `wren_route` |
| Regular | Nothing |

One working route to each, from a new game. Numbers are the choice to pick.

| Night | After Hours | Signal Found | Last Call | Opening the Door | Regular |
|---|---|---|---|---|---|
| 1 | Prep 2, Break 1, scene 1 | Break 2, Counter 2, scene 4 | Break 1, Counter 3, scene 2 | Prep 2, Restock 2, scene 1 | Counter 1 twice, scene 4 |
| 2 | Soundcheck 1, Stock 1, scene 2 | Break 2, Counter 1, scene 1 | Break 3, Soundcheck 3, scene 3 | Stock 1, Counter 1, scene 2 | Counter 1 twice, scene 1 |
| 3 | Booth 2, Fuse 1, scene 4 | Booth 1, Counter 1, scene 1 | Fuse 1, Counter 3, scene 3 | Roof 1, Counter 1, scene 2 | Counter 2 twice, scene 4 |
| 4 | Boxes 3, Offer 3, scene 4 | Boxes 1, Counter 3, scene 2 | Offer 3, Counter 2, scene 3 | Books 2, Counter 3, scene 2 | Counter 1 twice, scene 1 |
| 5 | Prep 1, Soundcheck 2, scene 1 | Lights 2, Counter 1, scene 2 | Soundcheck 2, Counter 3, scene 4 | Prep 1, Counter 1, scene 3 | Counter 1 twice, scene 3 |

After Hours is meant to be hard: it takes attention to all three characters, and that route ends on 79 Bond and 81 Heat. Random play reaches it about once in 200 runs. To make it easier, raise `effects` values rather than lowering the 70s.

The full list of which choice sets which flag is in the comment at the top of `js/data.scenes.js`.

## Saves

| localStorage key | Holds |
|---|---|
| `afterhours_v1` | Autosave and three slots |
| `afterhours_settings_v1` | Settings, including content level |
| `afterhours_meta_v1` | Endings seen, gallery, lines read |

Saves store line ids, so a save made mid-scene reopens on the same line. If you rename or delete a line id, a save sitting on it restarts that scene or beat. Reset progress clears the first and third keys and keeps settings.

## Known limitations

- **Tested in Chromium only.** Safari was not available. Nothing it depends on is newer than Safari 16.2, but play one night there before release.
- The placeholder art needs Safari 16.2 or Chrome 111 for its tinted frames. Real PNGs don't.
- iPhones can't open a folder of local files in Safari. To play there, host the folder on any static host.
- iOS ignores volume set by a page, so the sliders do nothing there except at zero, which mutes.
- If the browser blocks storage, the game still runs but saves last only until the tab closes. The Saves screen says so.
- While art or audio is missing, the browser console logs a "file not found" line for each. That is harmless.
- Beat icons are emoji, so they look slightly different on each system.

## Rights to check before publishing

- **SCP-1471** is licensed CC BY-SA 3.0. You must credit it and release what you build from it under the same licence. The README carries the credit.
- **Roxanne Wolf** belongs to the Five Nights at Freddy's rights holders and has no open licence. Check their current fan-work rules, especially for adult or paid releases.

## Self-check

| Check | Result |
|---|---|
| Every referenced id exists, line ids are unique, no scene is a dead end | Pass, and re-run by `?dev=1` |
| Every choice can be reached | Pass, by simulated play |
| All five endings from a new game | Pass, played through the real interface |
| Save and load return to the exact line, including under a CG and at a choice | Pass |
| Export, reset, import, load | Pass |
| Explicit with no `AH.ADULT`: identical to Suggestive in all five scenes | Pass |
| Adult layer installed with dummy text: splices, unlocks, and stays out of Suggestive | Pass |
| Network requests | None. Only local file lookups. |
| No sideways scroll at 360px, every scene, beat and screen | Pass, also at 768, 844×390 and 1920 |
| Story text | 6,522 words |

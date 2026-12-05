# The Jupiter 2011 Incident

*Five went up. One came home.*

A first-person horror game based on the **"Jupiter Incident 2011"** meme: the fake flight-recorder
transcript of a 2011 space mission crewed by **CaseOh, Speed, KreekCraft, Joe Bartolozzi and Mateo**.
You play as CaseOh and follow the meme's plot from orbit to the lone survivor. Along the way you meet the
Kies, the crew dies one by one, Joe raps his bars and makes his betrayal, CaseOh shouts "I GOT A GUN!",
and Joe escapes.

Only the main crew appears. There are no extra characters.

## Play it

* **Easiest:** open `dist/jupiter-2011-incident.html`, a single file with everything inside. Build it
  with `python3 build.py`.
* **From the source folder:** open `index.html` in Chrome, Edge or Firefox. You can also serve the folder
  with `python3 -m http.server` and visit `http://localhost:8000`.

Click once to start the tape. Headphones are recommended. A first playthrough takes roughly half an hour.

## Controls

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Move | `W` `A` `S` `D` (arrow keys also work) | left stick |
| Look | mouse (click the game to capture it) | drag anywhere |
| Interact / advance dialogue | `E`, `Space` or `Enter` | `USE` or tap |
| Flashlight | `F` | `LIGHT` |
| Sprint | `Shift` | `RUN` (toggle) |
| Fire flare (chapter 5) | left click | `FIRE` |
| Reload | `R` | `R` |
| Pause | `Esc` or `P` | `II` |

## Surviving the Kies

* The Kies only move in the dark. **Keep your flashlight on them** and they freeze.
* If you stare one down long enough, it gives up and fades away. It will come back, though.
* Your battery drains while the light is on and slowly recharges while it is off. You can also pick up spare batteries.
* Lightning freezes them too.
* Flares stun a Kies. Two hits shatter it into keys.
* **Settings → Story mode** makes the Kies slower, your battery last longer and gives you more health.
  **Reduce flashing** tones down lightning, muzzle flashes and the jump-scare flash.

There are 14 hidden snacks for CaseOh, and the ending has two variations. Stay for the post-credits scene.

## Chapters

1. **The Keystone:** Jupiter orbit. Round up the crew.
2. **Kies Kies Kies:** the ignition key is gone, and Mateo finds out where it went.
3. **What Is That:** a storm, Speed at the edge, and Kreek's mayday.
4. **Laughing\*:** the ship is dark, Joe has written bars, and a flashback.
5. **I GOT A GUN!:** the landing pad. Joe is getting away.
6. **Seat's Saved:** post-credits.

Chapters unlock as you reach them, and progress saves automatically at checkpoints.

**Voice acting (planned):** `VOICE_SCRIPT.md` has the lines for the big scenes, with step-by-step instructions for
making original character voices with a free text-to-speech app.

## Credits

* **The meme:** "Jupiter Incident 2011" (TikTok, November 2026). The earliest known black-box video is by
  **@twxx5**, and the transcript-style edit is by **@ifunnyyoufunnywefunny**.
* **Joe's backstory footage:** the cafeteria flashback is a clip from **@frostt044**'s backstory video,
  trimmed to the bullying scene. It is shown **with the creator's watermark intact** and credited in the
  end credits. Its original backing song is not used. The flashback plays over the game's own synthesized
  music.
* **Everything else** was made from scratch in code: the raycasting engine, all pixel art (generated
  procedurally at load time), every sound effect, and the music, which is synthesized with WebAudio. No
  stream audio, samples or licensed music are used, so the game is safe to play on stream.

### Disclaimer

This is an unofficial, non-commercial fan parody. It is not affiliated with or endorsed by CaseOh,
IShowSpeed, KreekCraft, Joe Bartolozzi, Mateo or any creator named above. The characters are affectionate
parody versions of real people, and all events are fictional. Nobody actually went to Jupiter.

## For developers

Plain JavaScript with no build step and no dependencies. The scripts share a `window.JI` namespace and
load in order:

| File | What it does |
| --- | --- |
| `js/core.js` | math helpers, noise, settings and save data (`localStorage`) |
| `js/art.js` | procedural textures, skies, sprites, portraits and view models |
| `js/maps.js` | the six maps: the ship (lit and dark), the Keyring's west and east sides, the landing pad and the hall |
| `js/engine.js` | raycaster (walls, doors, floor/ceiling, sky, sprites), lighting, the player and the Kies AI |
| `js/audio.js` | WebAudio sound effects, ambience and the music sequencer |
| `js/ui.js` | dialogue, radio, the transcript screen, the flashback player, menus and the HUD |
| `js/story.js` | the chapters, written as cancellable async scripts |
| `js/main.js` | boot, main loop, input (mouse, keyboard, touch), pause and the title screen |

URL parameters for testing:

| Parameter | Effect |
| --- | --- |
| `?ch=3&cp=1` | jump to chapter 3, checkpoint 1 |
| `?debug` | FPS and position readout. `N` toggles noclip, `G` toggles god mode and `K` completes the chapter |
| `?god` | the Kies can't hurt you |
| `?fast` | near-instant text and waits |
| `?touch` | force the touch controls |

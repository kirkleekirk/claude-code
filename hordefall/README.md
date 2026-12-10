# Hordefall

A top-down 3D zombie survival shooter for Android, built with three.js. Survive endless waves
in a rain-soaked, burning city. Every level-up deals three upgrade cards: pick one, build your
survivor, and see how long you last. Between runs, gears buy skill-tree upgrades, special
cards and a bigger deck.

## Playing

- **Move:** drag anywhere on the screen (floating joystick), or WASD / arrow keys.
- **Shoot:** automatic. Your survivor's primary weapon fires at the nearest zombie in range.
- **Ability:** the big button bottom-right (Space / E on a keyboard).
- **Level up:** kill zombies, grab the green experience gems, then choose 1 of 3 cards:
  - signature cards for your survivor (red; mastery cards from the skill tree in orange);
  - weapons that fire on their own, up to 4 (5 with Arsenal), each to level 5. A level 5
    weapon **evolves** once you also hold the stat card its level 5 card names (Combat Drone
    and Fire Rate make a Drone Swarm, for example); its evolution card is then always dealt;
  - universal stats: primary damage, ability damage, max health, damage resistance, fire rate,
    move speed, crits, cooldown, blast radius, regeneration, lifesteal, multishot...
  - special cards from your deck (purple and gold, marked DECK).

  Rarity (common → legendary) scales how strong a card is. Rerolls are limited.
- **Every 5th wave** brings a boss, and three take turns: the Abomination (slams, charges,
  summons runners), the Hive Mother (acid barrages, hatching broods, an acid trail) and the
  Juggernaut (shockwaves and charges behind armor plates that break off in stages). Each one
  drops a supply crate: a guaranteed rare-or-better pick. Elites and the odd zombie drop
  medkits, magnets and nukes.
- **The horde ramps hard from wave 10:** zombie health grows about 7.5% a wave on top of the
  normal curve, so a strong run ends somewhere around waves 15–20 (12–20 minutes).

### Gears and what they buy

Every run pays out gears: `10w + 0.4w²` for reaching wave w, 60 per boss, 1 per 20 kills,
and 20 for every wave past your best with that survivor. That is about 70 gears at wave 5,
225 at wave 10, 415 at wave 15 and 640 at wave 20, enough for one solid upgrade after a good
run. The HUD counts the gears as you earn them, and each cleared wave says what it added. They
are spent on the main menu:

- **Skills:** a skill tree per survivor, three lanes of five nodes (survival, primary,
  ability). Stat nodes raise base health, armor, speed, regeneration, damage, fire rate and
  cooldowns. Card nodes upgrade a signature card to a Mk II version or unlock new cards for
  the level-up pool, ending in a mastery card. Each node needs the one above it.
  A full tree costs 10,790 gears.
- **Shop (Black Market):** 17 special cards (rare, epic, legendary) to buy and level up to
  3, such as Phoenix Protocol (revive once), Orbital Laser, Chain Reaction, Energy Shield,
  Arsenal (a 5th weapon slot) and Salvager (more gears). One card is on sale at 35% off
  after every run.
- **Deck:** choose which special cards you bring into a run. Each card costs deck points
  (rare 1, epic 2, legendary 3); the deck starts at 5 points and expands to 12. Every
  third level-up and every supply crate deals one card from your deck, and the rest can
  turn up in any level-up.
- **Bunker:** permanent perks for every survivor, and new survivors to unlock.

| Survivor | Primary | Ability |
| --- | --- | --- |
| Sarge (Ex-Marine) | M4 Carbine | Frag Grenade |
| Viper (Bounty Hunter) | Pump Shotgun | Shock Dash |
| Sparks (Engineer) | Arc Caster (chain lightning) | Sentry Turret |
| Reaper (Marksman) | Rail Rifle (piercing beam) | Airstrike |
| Pyro (Firestarter) | Flamethrower | Napalm Ring |
| Nova (Rogue Physicist) | Plasma Caster (slow, piercing orbs) | Singularity (a black hole that drags the horde in, then implodes) |

| Weapon | Evolves with | Into |
| --- | --- | --- |
| Combat Drone | Fire Rate | Drone Swarm |
| Molotov | Blast Radius | Napalm Rain |
| Tesla Coil | Critical Chance | Storm Spire |
| Buzzsaws | Move Speed | Ripper Halo |
| Proximity Mines | Ability Damage | Cluster Field |
| Toxic Aura | Regeneration | Plague Cloud |
| Rocket Pod | Critical Damage | Hellfire |
| Cleaver | Bloodthirst | Butcher's Wheel |
| Flak Cannon | Cooldown | Flak Storm |
| Prism Beam | Primary Damage | Death Ray |

Zombies: walkers, runners, brutes, acid spitters and exploding bloaters; from wave 8 riot
zombies with shields that soak frontal fire (blasts, fire and lightning go around them), from
wave 11 screamers whose shriek heals and enrages the horde, and from wave 13 burrowers that
tunnel under you and erupt after a warning ring.

## Installing the APK

1. Get `hordefall.apk` onto the phone (Android 7.0 or newer). If it arrived in a chat or email
   app, save or download it first, then open it from the **Files** app (Downloads): many apps
   cannot install an APK themselves.
2. When Android asks, allow that app to **install unknown apps**, go back, and tap the file again.
3. If Play Protect warns about an unknown developer, tap **More details → Install anyway**.
4. On Samsung phones, **Auto Blocker** blocks every APK that doesn't come from an app store. Turn it
   off under Settings → Security and privacy → Auto Blocker, install, then turn it back on.
5. "App not installed" or "problem parsing the package" usually means the download was cut off: the
   APK is about 500 KB. Download it again.

The game needs a GPU with WebGL 2 through Android System WebView. Any phone from the last
several years has one; on old ones, update Chrome and Android System WebView first.

## Building

```sh
npm install
npm run build      # dist/index.html: the whole game in one self-contained file
npm run serve      # serve dist/ on port 8080, to test on a phone over Wi-Fi
npm run apk        # android/build/hordefall.apk
```

`npm run apk` (`python3 android/build_apk.py`) needs a JDK (11-21), Node and Python 3 with
`cryptography`, but not the Android SDK. It compiles the WebView activity, writes the binary
manifest and resources itself, and signs the APK twice: JAR signing (v1), which some installers
and scanners still read, and APK Signature Scheme v2, which Android checks. Ubuntu's `aapt`,
`apksigner` and `zipalign` packages can check the result (`aapt dump badging`,
`apksigner verify -v --min-sdk-version 18`, `zipalign -c -p 4`). The first run
downloads Robolectric's `android-all` (Android 14 APIs) and `dx` from Maven Central, checking
pinned SHA-256s, and creates a signing key at `android/keys/hordefall.pem`.

**Keep that key.** Android only installs an update over an existing install when both are
signed with the same key. Otherwise the old app, and the progress saved in it, must be
uninstalled first. The key is git-ignored on purpose.

Launcher icons are generated by `npm run icons` (needs Playwright) and committed.

### Debug URL parameters

| Parameter | Effect |
| --- | --- |
| `q=low\|medium\|high` | force a quality level (default: picked from the device, lowered automatically if slow) |
| `pr=<n>` | fixed pixel ratio |
| `hero=<id>`, `wave=<n>` | start as `sarge` / `viper` / `sparks` / `reaper` / `pyro`, from wave n |
| `autoplay` | skip the menu |
| `god` | 75% damage resistance |
| `debug` | locked survivors become playable; `window.__sim(seconds)` runs a bot; `window.__give()` applies every signature card and every special card (level 3) |

## Layout

```
src/        game code (ES modules, bundled by esbuild)
  main.js       boot, render loop, game flow, cameras
  world.js      city, lighting, rain, fog       models.js   procedural meshes, GPU-animated zombies
  zombies.js    horde AI and the boss           player.js   survivors, abilities
  weapons.js    weapons                         combat.js   projectiles, damage, effects of hits
  waves.js      wave pacing and difficulty      cards.js    level-up card rolls
  pickups.js    gems, health, crates            fx.js       particles, decals, numbers
  post.js       bloom and colour grading        audio.js    procedural WebAudio sound and music
  ui.js         HUD and menus                   data.js     survivors, zombies, weapons, cards,
                                                            skill trees, special cards, economy
  meta.js       shop, deck, trees, bunker       save.js     save data and migration
web/        index.html shell and style.css
scripts/    build-web.mjs, serve.mjs
android/    MainActivity.java, build_apk.py, launcher icons
```

All sound and music is synthesized at runtime and all textures are drawn procedurally, so
the game ships as one HTML file with no other assets.

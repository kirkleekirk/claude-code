# Dead Air

A zombie apocalypse mod for Minecraft Forge 1.20.1, built around one idea: the dead should be
frightening again. No jump scares, no screaming faces, no creepy chat messages. Just a world where
the dead hear you, hunt in the dark, get through your walls, and where everyone who dies gets back up.

Under the hood the zombies are still the ordinary vanilla zombies, so resource packs that
retexture them keep working. See [Texture packs](#texture-packs).

## Install

- Minecraft **1.20.1** with **Forge 47** or newer (built against 47.4.29).
- Put `deadair-forge-1.20.1-1.0.0.jar` in the `mods` folder of the server and of every player's game.
- A new world gives the full experience, but existing worlds work too: zombies already in the world
  are rewired as soon as they load.

## The five rules

### 1. They hear you

Almost everything you do makes a noise. Every zombie in earshot turns toward it, and any that aren't
already chasing something go and look.

| Sound | Carries (blocks) |
| --- | --- |
| Footsteps (sprinting) | 7 (11) |
| Landing from a jump or a fall | 8 |
| Doors, trapdoors and gates | 8 |
| Chests and barrels | 6 |
| Placing a block | 8 |
| Breaking a block | 12 |
| Hitting something | 12 |
| Firing a bow or crossbow | 10 |
| An arrow, snowball or egg landing | 12, where it lands |
| Eating or drinking | 5 |
| Note block | 16 |
| Jukebox | 32 |
| Ringing a bell | 48 |
| Goat horn, explosion | 64 |

- **Sneaking** makes your footsteps, landings, swimming and bow shots silent, and halves every other sound.
- **Wool and carpet** swallow footsteps completely.
- **Walls and floors** muffle sound that has to pass through them.
- The further away a zombie is, the vaguer its idea of where a sound came from.
- Something you throw makes its noise where it lands, not where you are. A snowball over a wall is a lure.

They also watch:

- In daylight they can pick you out at about 24 blocks; in darkness, about 7. They only see what's in
  front of them (a 120° cone), though within 4 blocks that stops mattering, and within 2 they sense you
  in any light.
- A torchlit figure seen from the dark stands out from a long way off.
- Sneaking makes you harder to spot; sprinting makes you easier.
- They see through glass, panes and iron bars.
- They only know where you are if they've seen you, heard you, or been told. When one spots you it cries
  out, and every zombie within 20 blocks comes to look. Break line of sight and they head for where you
  were going, search for a while, then give up.

### 2. Darkness makes them fast

- In bright light they shamble, 15% slower than vanilla zombies. In the dark that penalty is gone.
- One zombie in five is a **runner**. A runner chasing you through the dark is faster than you can walk.
- A sleeper that wakes lunges, and the newly dead get up fast.
- They don't burn in daylight. Day is safer, not safe.

### 3. Wood and glass won't hold

- A zombie that can't reach you goes through whatever is in the way: wooden doors, trapdoors, fences,
  gates, planks, logs, wool, leaves, hay and glass.
- One zombie gets through a block of planks in about 11 seconds on Normal, and glass lasts a couple of blows.
  A crowd shares the work and gets through much faster.
- The pounding is loud, and it brings the others.
- Stone, brick, iron doors and iron bars hold. If they know you're on the other side they beat on them anyway.
- Damage fades if they leave a block alone for 30 seconds.
- With the `mobGriefing` game rule off they still pound on barricades but can't break them.
- Breakable blocks are listed in the block tag `deadair:barricade_breakable`, so a datapack can change them.

### 4. Don't let them touch you

- A hit grabs you and slows you down for a second.
- Any hit can be a bite. With no armour the chance is 25%; full diamond brings it down to about 8%.
  You'll hear it.
- The infection takes three in-game days (about an hour of play) and comes on slowly:
  1. hunger;
  2. weakness;
  3. the shakes and nausea;
  4. blackouts.

  Near the end you can hear your own heart slowing.
- **Cures:** a golden apple in the first half of the infection. After that, only an enchanted golden apple
  works. A totem of undying that saves you from turning also burns the infection out.

### 5. Everyone turns

- When a player dies, their body gets back up a few seconds later as a fast zombie that carries their
  name. It wears their armour and holds their weapon.
- Kill it to get that gear back, undamaged. Everything else drops where you fell.
- Villagers killed by zombies always come back as zombie villagers, on every difficulty.
- The `riseOnDeath` option can limit rising to players who were bitten, or turn it off.

## The world

- **Dusk.** As the sun goes down, distant moaning comes from all around.
- **Horde nights.** Some nights a horde comes:
  - never on the first night, and at least once every 7 nights;
  - you hear it long before you see it, as voices from one direction getting closer;
  - it starts at 8 zombies and grows by one every two in-game days, up to 24;
  - it knows roughly where you are, and you can't sleep through it.
- **Days.** Stragglers wander in from out of sight, so the world never feels empty.
- **Sleepers.** Some zombies stand perfectly still with their heads down, especially in caves and
  buildings. A sleeper wakes if you:
  - walk too close (sneaking lets you get much closer);
  - make noise next to it;
  - hit it.
- **More of them.** Zombies spawn more often across the overworld, and husks in deserts.
- **Atmosphere** (client side, each part optional):
  - nights close in with fog;
  - music stops at night;
  - your heartbeat and a dark vignette rise when the dead are close.

### Nothing corny

No baby zombies, no chicken jockeys, no zombies in pumpkin hats. Babies can be turned back on in the
config if you want them.

## Texture packs

Dead Air's zombies are the normal `minecraft:zombie`, `minecraft:husk` and
`minecraft:zombie_villager` entities with new behaviour. Any resource pack that retextures zombies works
with it, including the popular white-eyes packs. Load the pack from Options → Resource Packs as usual.

Some of those packs make the eyes glow in the dark (emissive textures) or give zombies random texture
variants, which vanilla Minecraft can't do. On Forge 1.20.1 you need **OptiFine** or
**Entity Texture Features** (ETF) for those, plus **Entity Model Features** (EMF) if the pack changes the
zombie model. Without them the white eyes still show; they just won't glow.

## Config

Both files are created the first time the game runs.

### `config/deadair-common.toml`

Gameplay settings. On a server, the server's copy is the one that counts.

| Option | Default | What it does |
| --- | --- | --- |
| `senses.sightRange` | 24 | How far they can spot you in full light |
| `senses.fieldOfView` | 120 | Degrees they can see (360 = eyes in the back of their heads) |
| `senses.hearingMultiplier` | 1.0 | How far every noise carries |
| `senses.alertRadius` | 20 | How far a zombie's cry brings others |
| `behaviour.burnInDaylight` | false | Vanilla sunburn |
| `behaviour.babyZombies` | false | Baby zombies and chicken jockeys |
| `behaviour.daylightSlowdown` | 0.15 | How much slower they are in bright light |
| `behaviour.runnerChance` | 0.2 | Share of zombies that are runners |
| `behaviour.runnerSpeedBonus` | 0.45 | Runner speed boost in the dark |
| `behaviour.sleeperChanceSheltered` | 0.3 | Chance a zombie spawning under cover is a sleeper |
| `behaviour.sleeperChanceOpen` | 0.12 | Chance a zombie spawning in the open is a sleeper |
| `barricades.breakBarricades` | true | Whether they break through wood and glass |
| `barricades.barricadeToughness` | 1.0 | How many blows barricades take |
| `infection.enabled` | true | Bites and infection |
| `infection.biteChance` | 0.25 | Chance a hit is a bite, before armour |
| `infection.daysUntilTurning` | 3.0 | In-game days from bite to turning |
| `infection.grabTicks` | 20 | How long a hit holds you (ticks) |
| `infection.biteMessage` | true | Show a line when you're bitten |
| `turning.riseOnDeath` | ALWAYS | `ALWAYS`, `BITTEN_ONLY` or `NEVER` |
| `turning.villagersAlwaysTurn` | true | Villagers always come back |
| `director.duskChorus` | true | Moaning at dusk |
| `director.hordes` | true | Horde nights |
| `director.hordeChance` | 0.2 | Chance any night is a horde night |
| `director.hordeGuaranteedEvery` | 7 | Longest stretch of nights without one (0 = no guarantee) |
| `director.hordeBaseSize` | 8 | Horde size on the first horde night |
| `director.hordeGrowthPerDay` | 0.5 | Extra zombies per day survived |
| `director.hordeMaxSize` | 24 | Largest a horde gets |
| `director.noSleepOnHordeNights` | true | Beds still set your spawn, but you can't sleep |
| `director.dayWalkers` | true | Stragglers during the day |
| `director.dayWalkerCap` | 6 | No more stragglers once this many are within 48 blocks |

### `config/deadair-client.toml`

Each player's own atmosphere settings.

| Option | Default | What it does |
| --- | --- | --- |
| `atmosphere.nightFog` | true | Fog at night |
| `atmosphere.nightFogDistance` | 40 | How far you can see at night, in blocks |
| `atmosphere.fearVignette` | true | Dark edges when the dead are close |
| `atmosphere.vignetteStrength` | 0.85 | How dark those edges get |
| `atmosphere.heartbeat` | true | Your heartbeat when the dead are close |
| `atmosphere.silenceMusicAtNight` | true | Stops the music after dark |

## Commands

`/deadair` is for operators (permission level 2). Handy for testing or for running a night.

| Command | What it does |
| --- | --- |
| `/deadair horde [players]` | Sends a horde at the players now |
| `/deadair infect [players] [progress]` | Infects players; `progress` from 0 to 1 skips ahead |
| `/deadair cure [players]` | Cures players |
| `/deadair status [player]` | Shows infection, zombies nearby, the day, and whether a horde is due |
| `/deadair spawn <sleeper\|walker\|runner\|risen>` | Spawns one in front of you |
| `/deadair noise <radius>` | Makes a noise where you stand |

## Building from source

Java 17 is required; Gradle comes with the project.

```
./gradlew build              # the jar lands in build/libs/
./gradlew runGameTestServer  # runs the in-game test suite on a real server
./gradlew runClient          # a dev client with the mod loaded
```

The game tests spawn real zombies and a stand-in player, and check each rule:

- they can't see behind themselves, but can see through glass;
- sneaking and carpet are silent, walls muffle noise, and noise draws them;
- the dark speeds them up;
- wood gives way and stone holds;
- sleepers stay put until hurt;
- an infected player gets back up wearing their gear;
- villagers always turn;
- no babies, and no sunburn.

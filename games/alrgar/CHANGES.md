# Alrgar, Oregon: bug-fix and content pass

`index.html` is the whole game in one file. Open it in a browser with WebGL.
`dev/` holds the patch set and the automated test harness that produced and checked it (see `dev/README.md`).

## How it was tested

A headless Chromium harness (software WebGL) drives the real game through its built-in test hook:

| Test | What it checks | Original build | This build |
|---|---|---|---|
| World audit | 146,043 checks: every road vertex against the terrain, bridge decks and ends, every tree, lamp, pole, fence, rock and reed against roads, lots, rails and bridges, power lines against buildings, building footprints, the navigation graph | 94 problem groups | 45, all intentional (see below) |
| Town simulation | about 340,000 checks over 30 game hours: traffic in the river, in buildings, off-road or stuck; townsfolk walking through walls; NaN positions | 62 hits | 0 |
| Every walking route | Every townsperson to every place they can go: 7,804 routes, 36,806 walking legs, checked against buildings and water | not run | 0 |
| Driving | About 13,400 checks over 36 runs: the start drive and every road, both directions | 5: the car jolted 1.5 m in one frame at the start bridge, and crashed into a prop on Marsh Road | 0 |
| Story | Full playthrough to each of the three endings (24 stages each) | pass | pass, 0 issues |
| UI fuzz | 1,500 random actions × 2 seeds, reaching about 200 distinct buttons | 59 issues (fractional cash from the payphone) | 0 |
| State leaks | New Game and Load after a long session must start clean | the world carried over | clean |
| Camera survey | 28 fixed views, checked by eye | upside-down water tower, rain block, dark road corners and more | clean |
| New features | Phones, radio, Annie, journal, new jobs, Room 9, rewards | n/a | all pass |

Every check finished with 0 page errors.

The 45 remaining world-audit items are by design or too small to see:
- **Hollow boulder ring (33).** The boulders are meant to overlap and sit on the slope.
- **Depot boxcars (3).** They are parked on the siding.
- **Hiking trails (3).** The Hollow, Lookout and Whisper trails have steep stretches.
- **Hollow gate (3).** The trail node sits inside the root wall until you burn it.
- **Maplewood bridge (1).** The east end sits close to the river; the bank levee carries the road there.
- **Marsh Road and Woods Road (2).** The terrain touches the road surface by 1 to 2 cm, which the road's edge skirts hide.

## Fixed

### Terrain, river and bridges
- **The bridge glitch at the start.** Highway 22 west dipped under the river (78 road points underwater), floated up to 2.55 m in the air, had terrain poking through it by up to 1.17 m, and met the Maplewood bridge deck with a 3.1 m step. The height function was rewritten around road corridors. The highway now runs straight across a longer truss bridge whose arched deck meets the road exactly at both ends.
- The Rail Trestle and Mill Dam crossings had 1 to 2.2 m steps at their ends. They now meet the ground smoothly.
- Floating road edges, a roller-coaster railway, and a dry trench between the water and the riverbanks.
- You now wade waist-deep in shallow water instead of walking along the riverbed. Cars no longer sink at the river's edge, and only deep water blocks you.
- The cipher on the bridge hovered over the river. It now sits on the railing.

### Props and buildings
- 73 misplaced props: power poles and fence sections in the road, street lamps in parking lots, trees and bushes on the railway, reeds and rocks on bridges. Two power lines ran through buildings. Poles now have collision.
- The depot platform sat on the tracks. The boxcars now stand on a real siding with wheels and a buffer stop.
- The mill annex straddled the end of Mill Road.
- Dusty's fence rails, the cemetery rails and the lookout tower legs now follow the ground. The Hollow boulders sit on the ground instead of floating.
- The east end of the elementary school was buried 3.6 m deep by the playground's level pad. The playground is now a schoolyard cut level into the knoll.
- The water tower's legs converged at the bottom, upside down. It was rebuilt with splayed legs, braces, a riser pipe, a catwalk and a ladder, and you can walk or drive underneath it.
- Alrgar High got a real football field: goalposts, bleachers and a BEAVERS scoreboard.

### Visual
- Dark, flickering asphalt on highway corners, where road and grass were fighting over the same pixels.
- A frozen block of rain hung over downtown on the title screen. Rain now also follows the camera, so driving fast never outruns the storm.
- The dam spillway glowed white at night.
- Hiking trails poked through the terrain.

### Gameplay
- The starting car was parked on the shoulder, 18° off the road. It now faces straight down Highway 22 toward the bridge.
- **New Game and Load did not reset the world.** Creatures, fires, graves, Doc, the opened Hollow gate and missing townsfolk all carried over.
- You could pickpocket the same person endlessly. Now it's once per person per day.
- The payphone tip cost $0.50, which left fractional cash in your wallet forever. It now costs $1.
- The Hand (the skin-thief) re-picked its haunt every frame and always ended up in the square. It now picks a new haunt every three hours.
- Ghosts, creatures, deputies and townsfolk walked along the riverbed. They now wade.
- The payphones were invisible: you could use them, but there was no phone model. There are now three: at the Gas 'n' Gulp, at the Lucky Pine and at the depot.
- The Lucky Pine had only eight rooms, so Room 9 (Doc's old room, and yours) didn't exist. It now has nine.
- Photos of the 3:15 ghost train were worth nothing because of a wrong creature ID.

### Townsfolk pathing
- Ike walked through the depot building, and Dusty walked through his own garage every night to reach his yard. Walking routes now detour around buildings.
- Townsfolk could stand inside the Founders' Square statue.
- Building doors could connect to a path on the far side of the building.

## Added: more of the original pitch
*Paranormal outlaw in a small Oregon town. Supernatural meets Gravity Falls meets GTA.*

- **Payphones ring at night.** Pick up and you might get:
  - Doc Pell, on a line that shouldn't work, with a call for each case and one after each ending
  - Lodge threats that cost sanity
  - Ike's tip that Annie is surfacing tonight
  - Earl's Sasquatch tip
  - Rex calling in on air
  - a kid reading out where an unfound cipher is, which marks it on your map
  - prank calls, a cow, and a pie order
- **"Midnight Frequencies" on KALR 1330.** Rex's late-night show plays on the car radio between 8 PM and 5 AM. It reacts to what you've done: Kayleigh missing or found, how many things you've banished, your wanted level, the Lodge photos, the rain, and which ending you chose.
- **Alrgar Annie.** A river cryptid below the Mill Dam. She surfaces at dawn and dusk and dives the moment you get close. Photograph her for Rex.
- **Five new night jobs** at the places this pass rebuilt:
  - *The Spillway Walker*: a revenant on the Mill Dam, for Gus
  - *Long Distance*: a poltergeist in the depot payphone, for Bodie
  - *The Singing Tower*: a banshee on the water tower, for the Mayor
  - *Room 4*: a poltergeist at the Lucky Pine, for Lorna
  - *Dead Air*: gremlins chewing Rex's cable at the depot. The radio show goes to static until you fix it.
- **Room 9.** Your first night in Doc's old room turns up three packs of film and his Polaroid of the Hollow, marked 1894 · 1927 · 1960 · 1993 · 2026.
- **Rescuing Kayleigh** now pays $120 from Marge, with a message. It used to pay $0.
- **Field Journal → Bestiary → Field sightings.** Logs the creatures that never fight back (the Sasquatch, the Owlman, Annie and the 3:15 Freight) with your best shot of each. Unseen ones show a cryptic hint about where and when to look.
- New rumours about all of the above.

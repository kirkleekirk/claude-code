# ALRGAR — Master Build Prompt and Beta Prologue

Dec 18, 2026 · @Shneegle figtz

## How to use this prompt

This doc is the build prompt for the ALRGAR beta: paste everything from “Rockstar horror DNA” down into a fresh chat with your three reference images attached, and the builder makes only the prologue and the town slice.

**Opening line to paste first:**

> You are the lead developer, art director and narrative director of ALRGAR, a third-person open-world horror survival game. Build it as one self-contained HTML file using Three.js (WebGL2, one exact version pinned in an import map from jsDelivr). This round you build ONLY the Beta Prologue and the map slice it needs. Follow every section below exactly. Graphics and atmosphere are priority one. Do not cut corners, do not stub systems with placeholder text, and do not ship anything that fails the Quality Gates section. If a choice is not specified, make the decision a Rockstar art director would make and note it in a code comment.

**Build order (one phase per chat session, never skip ahead):**

1. **Phase A, World look:** the town slice, lighting, fog, rain, wet roads, neon, post-processing. No story yet. Pass the visual gates before moving on.
2. **Phase B, Player and car:** third-person controller, camera, the 1967 Marlowe Deacon, driving, radio.
3. **Phase C, Systems:** Ledger journal, Nerve, flashlight, inventory, combat, Second Sight, save/load.
4. **Phase D, Prologue missions P0 to P5:** cutscenes, dialogue, objectives, audio hooks.
5. **Phase E, Polish pass:** performance, bugs, the full Quality Gates checklist.

At the end of each phase, ask the builder for a list of audio and voice files it still needs, then supply them from the request list near the end of this doc.

**Before you paste:** export this doc as Markdown so the tables and links survive, and attach the three reference images from the Visual target section to the same message.

**Message to start each later phase (paste with the current HTML file attached):**

> Continue ALRGAR. Attached is the current build and the master prompt. Do Phase \[letter\] only, following the master prompt exactly. Output the complete updated HTML file, then list what you tested from the Quality gates, anything that failed, and any audio or voice files you need next.

## Rockstar horror DNA

Rockstar scares come from a believable world that is mostly quiet, then does one wrong thing. ALRGAR follows the same rule: 70% of the time the island is beautiful, lonely and funny; 25% it is uneasy; 5% it is terrifying.

| Source | What Rockstar did | Rule for ALRGAR |
| --- | --- | --- |
| Red Dead Redemption: Undead Nightmare (2010) | Reworked the same map into a fog-heavy, near-silent world, framed like a 1970s exploitation film shot at night on a western’s set ([Kotaku](https://kotaku.com/red-deads-zombies-are-like-a-70s-horror-movie-5667452)) | Daytime Alrgar plays like a grounded crime drama. After dark the same streets play like a horror film. Same map, two genres. |
| Undead Nightmare missions | Rescue missing people and clear overrun towns instead of hunting outlaws | Side cases are about helping strangers, not just killing monsters. |
| Red Dead Redemption 2 (2018) | The swamps were built to feel nightmarish after dark; the Night Folk ambush without speaking; corpses decay in stages and scavengers feed on them ([Epic Games](https://store.epicgames.com/en-US/news/the-creepiest-corners-of-non-horror-games)) | Enemies that do not talk are scarier. Bodies and evidence change over days. The world moves on without you. |
| RDR2 sound (Woody Jackson) | Low drones from a 1970s Buchla synth; water whistles pitch-shifted into animal groans ([Epic Games](https://store.epicgames.com/en-US/news/the-creepiest-corners-of-non-horror-games)) | Horror music is texture, not melody. Animal sounds that are slightly wrong. Silence before every scare. |
| RDR2 secrets | Ghost train at night, a swamp ghost that vanishes as you approach, the Strange Man, a vampire in Saint Denis | One-time sightings with no quest marker and no explanation. The player tells their friends about them. |
| GTA V (2013) | Ghost on Mount Gordo only between 11 PM and midnight; Infinity Killer clues scattered across the map; the Altruist cult is both funny and horrifying | Time-locked apparitions. Multi-clue mysteries spread over the map. Satire and dread in the same scene. |
| Manhunt (2003) | Constant feeling of being watched and hunted | Used sparingly: one stalker sequence per act, never as the default mode. |
| GTA VI (2026) | Character-first storytelling built on an intimate, believable relationship between two leads | Every main mission is about people first and monsters second. Small human moments earn the big scares. |

**The 10 commandments of ALRGAR horror:**

1. Never announce a scare with music. Drop the music out instead.
2. Show less. A shape at the tree line beats a monster in the headlights.
3. Scares happen in normal places: a diner bathroom, a gas station, your own car’s back seat.
4. Most strange events have no quest attached and are never explained.
5. No jump scare more than once every 20 minutes of play.
6. Humor never undercuts a scare that is happening. It comes before or after, as relief.
7. Ordinary people are the emotional core. The monster is the symptom.
8. Sound carries 50% of the fear. Spend effort there.
9. Night must be genuinely darker and genuinely more dangerous than day.
10. If it feels like it is trying hard to be scary, cut it in half.

## Visual target and graphics spec

Every screenshot must pass for a moody photograph at a glance: overcast Pacific Northwest, everything wet, fir forests in mist, and neon bleeding onto puddles at night. Lighting, fog, wetness and composition matter more than polygon count, so spend the budget there.

**What the three reference images lock in (attached below):**

- **Night (diner image):** teal-green fog swallowing a wall of firs; a pink cursive neon sign; a warm fluorescent canopy strip; wet gravel lot with pink and gold reflections; boxy 1970s to 80s sedans parked out front.
- **Overcast day (road image):** flat white-gray sky; bare bigleaf maples and alders arching over a narrow two-lane road; muted moss greens and rust browns; a lone black 1967 four-door hardtop rolling toward camera.
- **Wet dusk (Main Street image):** rain-dark asphalt with double yellow lines; wooden false-front storefronts with warm windows; utility poles with sagging lines; a conifer ridge fading into low cloud.

**Color script by time of day:**

| Time | Sky and light | Palette | Mood |
| --- | --- | --- | --- |
| Day 7 AM to 5 PM | Overcast HDRI, soft shadows, sky at high key | Gray-green, moss, wet charcoal, rust | Lonely, beautiful, quiet |
| Dusk 5 to 7 PM | Blue hour, windows switch on one by one | Slate blue with amber windows | Uneasy, last call |
| Night 7 PM to 5 AM | Near-black sky, height fog, sodium streetlights | Teal-black, sodium amber, neon pink, sick green | Dangerous |
| 3 AM “dead hour” | Fog thickens 40%, ambient sound drops out | Desaturated, crushed blacks | Wrong |

**Rendering requirements (Three.js, WebGL2):**

1. **Color pipeline:** sRGB output, AgX or ACES filmic tone mapping, auto-exposure eye adaptation, a hand-tuned color-grading LUT per time of day.
2. **Lighting:** image-based lighting from an overcast HDRI by day; cascaded shadow maps; street lamps as spotlights with soft falloff and visible light cones in fog; neon signs as emissive meshes plus rect-area lights so their color actually lands on wet ground.
3. **Fog:** exponential height fog with depth-based color, plus raymarched volumetric fog around lights (low step count, blue-noise jitter, temporal accumulation). Drifting mist cards between tree rows.
4. **Wet world:** a global wetness value darkens albedo and lowers roughness; puddle masks on roads and lots; animated rain-ripple normals in puddles; screen-space reflections, with a planar reflection fallback on the main road mesh.
5. **Rain:** GPU-instanced streaks (20,000 or more at Ultra) lit by nearby lights, ground splashes, drips off roof edges, and windshield rain with working wipers in the car.
6. **Vegetation:** Douglas fir, western red cedar, bare bigleaf maple and alder, sword ferns, moss. Instanced, with LODs and impostor billboards past 150 m, and vertex wind sway that strengthens in storms.
7. **Post-processing:** ambient occlusion (GTAO or N8AO), mipmap bloom tuned so neon glows without washing out, subtle film grain, vignette, very light chromatic aberration, depth of field and 2.39:1 letterbox in cutscenes only. Anti-aliasing via TAA or SMAA.
8. **Town dressing:** modular false-front shop kit with PBR wood siding and peeling paint; utility poles every 35 m with real catenary wires; newspaper boxes, payphones, mailboxes, parked period cars, leaf litter in gutters.
9. **Camera:** third-person over-the-shoulder, 55 degree field of view, faint handheld sway, smooth collision, a car chase-cam with weight.
10. **Performance:** 60 fps at 1080p on a mid-range desktop GPU, with Low, Medium, High and Ultra presets and dynamic resolution. Ultra is the trailer mode and may run at 30 fps.

**Hard visual bans:** no pure black or pure white pixels outside neon cores, no flat untextured surfaces, no fog that ends in a visible wall, no saturated blue sky ever, no cartoon proportions.

**Reference images (match these):**

&#91;image: Night: Lantern Hours Diner in fog\]

&#91;image: Day: Highway 9 under bare trees\]

&#91;image: Dusk: Main Street in the rain\]

## The island: full map plan and beta slice

Alrgar Island sits in Hollow Sound off the southern Oregon coast, joined to the mainland by one long bridge, the Widow’s Span. The full game map targets about 8 km by 6 km; the beta builds only a 1.5 km by 1 km slice around the east end, with the rest visible as silhouettes in the fog.

The story is set in **October 1996**: no smartphones, payphones and pagers, CB radio, talk radio, VHS, microfiche. Isolation is part of the horror.

**Full island regions (plan only, do not build yet except where marked):**

| Region | Location | Look and feel | Hook |
| --- | --- | --- | --- |
| Alrgar (town) | East shore | Wet Main Street, false-front shops, the Lantern Hours Diner | Hub town. **Beta.** |
| Widow’s Span and Old Ferry Dock | East edge | Steel truss bridge, rotting pilings below | Drowned girl. **Beta.** |
| Hollow Pine Woods and Loop Road | Around town | Fir tunnels, logging spurs, mist | Gus’s cabin. **Beta.** |
| Mount Kettle | Island center | Dormant volcano, crater lake, fire lookout | Home of the Tenant, the main threat |
| Ashgrove Timberlands | North | Clearcuts, sawmill, log trucks | The ruling family’s money |
| Saltmarrow | West coast | Fishing village, Hesper Point Lighthouse, sea stacks | Drowned sailors, smuggling |
| Crowe Hollow | Northwest hills | 1880s mining ghost town | Gravity Falls-style mystery hub |
| Clearwater Fellowship | Southwest hot springs | Wellness retreat compound | Funny cult, then not funny |
| Pinebarrow | South | Trailer park, Starlite Drive-In | Rednecks, cryptid hunters, comedy |
| Mirewood Bog | Southeast | Cranberry bogs, fog, boardwalks | Will-o’-wisps, the bog body |
| Fort Kalloway | South cape | World War II gun bunkers | Military cover-up |
| Hesperus State Hospital | North cliffs | Abandoned sanatorium | Late-game dungeon |

*Diagram: Alrgar Island: the beta builds only the east-shore slice (Alrgar Island layout · 12 regions, beta slice on the east shore)*

The Widow’s Span is the only way off the island, and the beta keeps the player inside the dashed east-shore slice.

**Beta slice contents (build all of these to final quality):**

1. **Widow’s Span east end:** 300 m of steel truss bridge, a storm checkpoint with a sheriff’s cruiser and sawhorses, and the Old Ferry Dock reachable by a muddy path underneath.
2. **Highway 9 into town:** a 600 m two-lane road with double yellow lines, power poles and mossy guardrails, matching the road reference image.
3. **Lantern Hours Diner:** at the north edge of town on Highway 9, with pink neon script sign, gravel lot, booths, counter and a payphone outside. Matches the diner reference image.
4. **Main Street:** 6 blocks matching the street reference image. Must include the Sheriff’s Office, Alrgar Public Library, Rook’s Hardware and Ammunition, a bar (The Gutted Salmon), a pawn shop, a shuttered movie theater and a church.
5. **Driftwood Motor Lodge:** a 12-room L-shaped motel on the south end of town with flickering vacancy sign; room 9 fully dressed.
6. **Loop Road and Hollow Pine Woods:** 1 km of forest road and a 300 m logging spur up to Gus Fairweather’s cabin.
7. **Edges:** storm-closed road barricades, fallen trees and rising fog keep the player in. Mount Kettle’s silhouette is always visible over the ridge, with a faint red glow at night after the prologue ends.

If Shneegle’s own hand-drawn Alrgar town map is supplied, it replaces the Main Street layout above; keep the listed buildings.

## Gameplay loop and core systems

The loop is Rockstar’s formula with a hunter’s job on top: drive the island, take story missions marked by a character’s initial, pick up stranger cases, stumble into unscripted weirdness, then prepare and survive the night.

**The case loop (every paranormal job follows it):**

1. **Hear about it:** a stranger, the CB radio, a newspaper, a diner rumor or something you witness.
2. **Investigate:** walk the scene, inspect clues with the flashlight, interview witnesses.
3. **Research:** library microfiche, old newspapers, Gus’s notes, phone calls from payphones.
4. **Identify:** the Ledger journal unlocks the creature’s entry once enough clues are found. Guessing wrong makes the fight much harder.
5. **Prepare:** buy or craft the right counter (iron, salt, silver, fire, a ritual item).
6. **Confront:** usually at night. Win, banish or lay the thing to rest.
7. **Aftermath:** the stranger’s story resolves, often bittersweet or funny, and pays cash and Trust.

**Systems in the beta (all must work, none stubbed):**

| System | Rockstar root | How it works in ALRGAR |
| --- | --- | --- |
| Mission markers | Character initials on the map | A for Alrgar main story, J for June, G for Gus’s notes |
| Strangers and Sightings | Strangers and Freaks | Yellow “?” for people who need help; no marker at all for sightings |
| Random encounters | RDR2 roadside events | Hitchhiker, broken-down car, a dog that will not stop barking at the woods |
| Ledger journal | RDR2 journal | Handwritten pages, sketches, creature entries, Gus’s annotations in red |
| Nerve | Dead Eye and health cores | Drops in darkness, near the supernatural and when hurt. Low Nerve means shaking aim, whispers and fake sounds. Restored by light, coffee, cigarettes, music in the car |
| Second Sight | Dead Eye | Slows time, reveals spirits and weak points. Costs Nerve |
| Suspicion | Wanted level | Sheriff’s deputies notice break-ins, gunfire, grave digging. Three stars and the sheriff comes personally |
| Trust | Honor | Helping strangers raises it: discounts, tips, townsfolk warning you. Cruelty lowers it |
| Survival | RDR2 cores, light | Health, stamina, Nerve, flashlight battery. Eat, sleep at the motel, refill at the hardware store |
| The Deacon | Personal vehicle | Black 1967 Marlowe Deacon sedan. Trunk arsenal, radio, cassette deck, can be damaged and repaired |
| Radio | Rockstar radio | Two stations with ads and DJ chatter that react to story events |
| Day and night | RDR2 | 1 game day = 48 real minutes. Night spawns are genuinely deadly |
| Save | RDR2 | Auto-save at mission start, manual save by sleeping, localStorage |

**Combat:** third-person over-the-shoulder shooting with cover, a shotgun with rock salt, iron or buckshot shells, a revolver, a flare gun, and a machete. Spirits only take salt, iron or ritual damage; living people take normal rounds. Ammo is scarce at night, as in Undead Nightmare.

**Controls:** keyboard and mouse with full gamepad support. WASD move, Shift sprint, mouse aim, right-click aim, left-click fire, F flashlight, E interact, Q Second Sight, J Ledger, R reload, Tab weapon wheel, V camera.

**Rockstar humor layer:** radio ads and DJ talk, dry banter from Wade, absurd townsfolk, satirical signs and brands. Example lines to set the tone:

- Radio ad: “Ashgrove Timber. We cut it down so you can look up.”
- Motel vending machine: “Sasquatch Jerky. Now 40% less Sasquatch.”
- Clearwater Fellowship billboard: “Your Best Self Is Waiting. Bring Cash.”
- Wade, after a ghost vanishes: “Great. Rude, too.”

## Story bible

Wade Calloway, a burned-out monster hunter, comes to Alrgar Island to find his missing mentor and discovers the whole town has been paying a debt to something under Mount Kettle since 1885. The tone is Supernatural’s road-weary hunter drama in a Gravity Falls-style town full of secrets, told with Rockstar’s mix of grit, satire and heart.

**Premise:** In 1885, four years before the town was incorporated, the first settlers of Alrgar struck a bargain with a being sleeping in Mount Kettle’s crater lake, which the old families call the Tenant. The town gets luck: fish in the nets, timber that sells, storms that miss. Every 37 years, the Tenant gets a Tithe of people. 1996 is a Tithe year. Gus Fairweather figured it out and vanished. The bridge is now out, and the island is sealed for the season.

**Main cast:**

| Character | Role | Voice and personality |
| --- | --- | --- |
| Wade Calloway, 38 | Protagonist, hunter for hire | Dry, tired, quietly funny. Lost his younger brother Danny on a hunt six years ago and has not forgiven himself. Talks to his car. |
| Augustin “Gus” Fairweather, 67 | Wade’s mentor, missing | Gravel voice, old-school, gentle. Raised Wade after his father left. His notes guide the player all game. |
| June Pelletier, 31 | Runs the Lantern Hours Diner | Sharp, sarcastic, secretly terrified. Records a true-crime show on cassette nobody listens to. The heart of the story. |
| Deputy Eli Haskett, 24 | Nervous junior deputy | Comic relief who turns brave. Believes in everything, including things that are not real. |
| Sheriff Boyd Tallman, 55 | Antagonist | Warm, folksy and terrifying. Keeps the Tithe running “for the good of the town.” |
| Constance Ashgrove, 72 | Head of the founding family | Old money, perfect manners. Her family started the bargain. |
| Father Amos Rook | Defrocked priest, runs the hardware store | Sells ammo, holy water and fishing bait at one counter. Drinks. Knows more than he says. |
| Merle Duckworth | Cryptid hunter in Pinebarrow | Pure Rockstar comedy. Swears Bigfoot owes him money. Sometimes right. |
| Molly Ashgrove | Ghost, drowned in 1959 | The Rain Girl seen on the bridge. Constance’s sister and a Tithe victim. |
| The Tenant | Main threat | Never fully seen until the finale. Felt through earthquakes, the red glow, and missing people. |

**Main story in three acts (prologue covers the start of Act 1 only):**

1. **Act 1, The Island Keeps Secrets:** Wade arrives, finds Gus’s trail, solves his first cases, wins June and Eli as allies, and learns the word “Tithe.” Ends when Eli is chosen for the Tithe and Wade realizes the sheriff runs it.
2. **Act 2, The Founders’ Debt:** Wade digs into Crowe Hollow, the Clearwater Fellowship and the Ashgrove family archives. Gus is found alive but changed, half-bound to the Tenant. Mid-act twist: Danny’s death six years ago was connected to the Tenant’s search for Gus. Ends with Wade framed for murder and hunted across the island.
3. **Act 3, The Tithe:** The last night of October. Wade, June, Eli and Gus storm Mount Kettle while the town’s founding families perform the Tithe. Final choice: break the bargain and free the island from its luck, or take Gus’s place as the new keeper. Two endings, both earned.

**Side plots woven through:** June’s podcast becoming real evidence; Eli’s crush on June; the Clearwater Fellowship recruiting tourists; Merle’s Bigfoot feud; a serial disappearance trail across the island, GTA V Infinity Killer style, with eight clues and one hidden ending.

## Beta prologue script

The prologue runs six missions over one stormy day and night, about 60 to 75 minutes of play, and ends with Wade bound to the island, two allies earned and the word “Tithe” hanging over everything. Voice line IDs (P0\_GUS\_01 and so on) match the audio request list.

**Storytelling rules for every scene:** characters talk like real people and interrupt each other; no exposition dumps; every scene has one laugh and one chill; the camera holds on faces; cutscenes flow straight into gameplay with no loading screens.

### P0, Long Distance (cold open, play as Gus)

*October 9, 1996, 3:12 AM. Gravel lot of the Lantern Hours Diner, Highway 9. Heavy rain. Diner closed, neon still on, the “H” in “Hours” flickering.*

**Cinematic:** Black screen. Rain drumming on a truck roof. Fade in inside a 1978 pickup. Gus’s hands circle two words in a notebook by flashlight: KETTLE and 37. Headlights sweep the cab; a sheriff’s cruiser rolls past with its light bar dark. Gus waits until its taillights vanish.

- **GUS (P0\_GUS\_01, to himself):** “Take your time, Boyd. I’m an old man. I got nowhere to be.”

**Gameplay:** The player controls Gus: slow walk, a limp, low stamina. Objective: *Get to the payphone.* The 40 m walk is the first test of the horror rules. Halfway across, the neon buzz cuts out and every sound but the rain drops away. The diner’s interior lights blink on for one second, showing a figure sitting in a booth, facing the window. Then dark. No music, no sting.

- **GUS (P0\_GUS\_02, quietly):** “Nope. Not tonight.”

**At the payphone (interact):** Coin drops, rotary dial clicks. Wade’s answering machine picks up.

- **WADE (machine, P0\_WADE\_01):** “It’s Wade. If it’s about a job, leave the job. If it’s about money, I don’t have it.” *Beep.*
- **GUS (P0\_GUS\_03):** “Kid. It’s me. Listen. You were right about the fishermen, and I was wrong about the rest. This island’s paying on something old. I count four, every thirty-seven years, and this is the year.”

Gravel crunches behind him. Slow, deliberate footsteps. Gus does not turn around. The camera stays on his face.

- **GUS (P0\_GUS\_04):** “Whatever you hear about me... don’t you come out here.” *(A long breath.)* “Ah, hell. You’re gonna come anyway. Bring salt.”

He hangs up and turns. Reverse shot: the lot is empty, just rain and the cruiser’s tire tracks. The camera drifts back to the payphone. The receiver hangs off its cord, swinging. Gus is gone. The neon “H” buzzes back on. Cut to black.

### P1, Coast Road

*October 12, 4:40 PM. Highway 9 approaching Hollow Sound. Overcast, light rain. Matches the road reference image.*

**Gameplay:** Wade drives the Deacon. Opening credits appear Rockstar-style in bold white condensed type over the drive. Driving prompts are minimal: accelerate, brake, wipers, radio.

**Radio, KHLW 88.1 “The Hollow”:**

- **DALE PRUITT, DJ (P1\_DALE\_01):** “You’re on Afternoon Drive.” **CALLER (P1\_CALLER\_01):** “Dale, my husband went into the woods last Tuesday and the woods took him.” **DALE (P1\_DALE\_02):** “Did he take the truck, Doris?” **CALLER:** “...Yes.” **DALE:** “Then the woods didn’t take him, honey. Next caller.”
- **DALE (P1\_DALE\_03):** “Storm warning for Hollow Sound tonight. County says the Widow’s Span may close at five. If you’re on the island, you’re staying on the island. Sleep tight.”

Wade pushes a microcassette into the deck. Gus’s voicemail plays again, “Bring salt,” and he ejects it.

- **WADE (P1\_WADE\_01, to the car):** “Easy, girl. One more bridge.”

**Checkpoint at the Widow’s Span:** sawhorses, a cruiser, Deputy Eli Haskett in a yellow slicker waving a flashlight.

- **ELI (P1\_ELI\_01):** “Evening! Bridge closes at five, storm’s coming in. Business on the island?”
- **WADE (P1\_WADE\_02):** “Visiting family.”
- **ELI (P1\_ELI\_02):** “Oh, nice! Who?”
- **WADE (P1\_WADE\_03):** “...Everybody.”
- **ELI (P1\_ELI\_03):** “Ha! Okay. Welcome to Alrgar. Uh, just don’t stop on the bridge.”
- **WADE (P1\_WADE\_04):** “Why?”
- **ELI (P1\_ELI\_04):** “No reason! It’s a bridge rule. Like a... general bridge rule.”

**The crossing (300 m):** Halfway, the radio dissolves into static and the wipers slow down on their own. A little girl in a soaked white raincoat stands in Wade’s lane, facing away.

- If the player brakes: the car stops and she is gone. A small handprint fogs onto the passenger window from the inside.
- If the player does not brake: the Deacon passes through her. Every window fogs at once and the handprint appears on the windshield.
- **WADE (P1\_WADE\_05):** “Nope.”

The radio snaps back mid-ad: **AD VOICE (P1\_AD\_01):** “...the Clearwater Fellowship. Your best self is waiting. Bring cash.”

In the rearview mirror, the bridge’s lamps go dark section by section behind him. **DALE (P1\_DALE\_04):** “Just in, folks, the Widow’s Span is closed until further notice.”

- **WADE (P1\_WADE\_06):** “Course it is.”

The Deacon passes a wooden sign: WELCOME TO ALRGAR. EST. 1889. LUCKY EVER SINCE. The title ALRGAR fills the screen as the credits end.

### P2, Bottomless Cup

*5:30 PM. Lantern Hours Diner. Dusk turning to night, neon switching on. Matches the diner reference image.*

**Gameplay:** Objective: *Ask around about Gus.* Inside: warm light, a jukebox, two loggers, an old couple who never speak, and a man in a Clearwater Fellowship sweater eating a plate of plain celery. Optional: order pie and coffee to learn how food restores Nerve.

- **JUNE (P2\_JUNE\_01):** “Kitchen closes at nine, diner closes at ten, I close emotionally around six-thirty. What can I get you?”
- **WADE (P2\_WADE\_01):** “Coffee. And an old man. Gus Fairweather. Big guy, beard, smells like gun oil and peppermints.”
- **JUNE (P2\_JUNE\_02, pouring, a beat too long):** “Booth six. Every morning for three weeks. Ordered pancakes, never ate the pancakes. Just wrote in that little book.”
- **WADE (P2\_WADE\_02):** “When’d you see him last?”
- **JUNE (P2\_JUNE\_03):** “Wednesday. ...You a cop?”
- **WADE (P2\_WADE\_03):** “Do I look like a cop?”
- **JUNE (P2\_JUNE\_04):** “You look like the guy cops look for.” *(She leans in.)* “I live upstairs. Wednesday, three in the morning, somebody was on the payphone out there. Then the gravel. Then nothing. In the morning the phone was hanging off the hook.”

The door bell rings. The loggers stop talking. Sheriff Boyd Tallman takes the stool next to Wade. June brings him cherry pie without being asked.

- **TALLMAN (P2\_TALL\_01):** “Boyd Tallman. I’m the sheriff, which on an island this size makes me something like your mother.”
- **TALLMAN (P2\_TALL\_02):** “That your Deacon outside? Sixty-seven? My daddy had one. Drove it into the Sound in seventy-one. He was fine. Car wasn’t.”
- **WADE (P2\_WADE\_04):** “I’m looking for Gus Fairweather.”
- **TALLMAN (P2\_TALL\_03):** “Nice old fella. Checked out of the Driftwood Thursday. Caught the ferry.”
- **WADE (P2\_WADE\_05):** “Ferry doesn’t run in October.”
- **TALLMAN (P2\_TALL\_04, smiling):** “Then I guess he swam.”

**Dialogue choice (RDR2-style prompt):**

- **Defuse:** **WADE (P2\_WADE\_06):** “Maybe he did. Good pie?” **TALLMAN (P2\_TALL\_05):** “Best on the coast.” He tips his hat.
- **Antagonize:** **WADE (P2\_WADE\_07):** “You always this helpful, or just with strangers?” **TALLMAN (P2\_TALL\_06):** “Son, I’m helpful till I’m not.” Suspicion +1 for the night.

Both branches continue:

- **TALLMAN (P2\_TALL\_07):** “Bridge’ll be fixed in a week or two. Till then you’re my guest, and guests don’t go digging, Mr. Calloway.”
- **WADE (P2\_WADE\_08):** “Didn’t tell you my name.”
- **TALLMAN (P2\_TALL\_08, standing, leaving cash):** “No, sir. You didn’t. June, lovely as always.”

The bell rings. The loggers resume talking at exactly the volume they stopped. June slides a motel key across the counter.

- **JUNE (P2\_JUNE\_05):** “Driftwood, room nine. Lorraine owes me. He never checked out. His truck’s still parked behind the motel.”
- **WADE (P2\_WADE\_09):** “Why are you helping me?”
- **JUNE (P2\_JUNE\_06):** “Because he tipped thirty percent and he was nice to me. Nobody’s nice to me. Go.”

Objective: *Go to the Driftwood Motor Lodge.*

### P3, Room Nine

*7:10 PM. Driftwood Motor Lodge. Full night, heavier rain, the vacancy sign stuck on “VAC NCY.”*

**Lorraine, the manager**, 60s, chain-smoking behind bulletproof glass with a TV playing a fishing show.

- **LORRAINE (P3\_LOR\_01):** “June called. You’re the nephew. Sure you are. Room nine’s paid through Sunday, cash. If you find my good scissors in there, I want ’em back.”

Optional: buy Sasquatch Jerky from the vending machine. **WADE (P3\_WADE\_01, reading):** “Forty percent less Sasquatch. Than what?”

**Gus’s truck** sits behind the motel under a tarp, its tailgate scratched with a tally of four marks.

**Room 9 investigation (Ledger tutorial).** Flashlight on, inspect five clues; each writes a page in the Ledger:

1. **Salt lines** across the door and window, broken at the window from the outside.
2. **Corkboard** of newspaper clippings: 1885 “Settlers Lost in Storm,” 1922 “Four Fishermen Vanish Off Hesper Point,” 1959 “Ashgrove Girl, 9, Lost From Widow’s Span.” Red string connects them to a drawing of Mount Kettle.
3. **Cassette tape** marked DON’T PLAY AFTER DARK. **WADE (P3\_WADE\_02):** “Well. It’s after dark.” He plays it: rain, a child humming, then a whisper: “he’s hungry again.” Nerve drops for the first time and the HUD teaches it.
4. **Cabin key** on a paper tag: LOOP RD, SPUR 4.
5. **Torn notebook page** in Gus’s hand: “If I’m gone, check the cabin. Salt the door, kid.”

**The scare:** while Wade reads the corkboard, the bathroom shower turns on by itself. The player walks in. Steam everywhere. The mirror is fogged, and a word is finger-written on it: LEAVE. The player wipes the mirror. Nothing is behind them. That nothing is the scare. Then three knocks on the room door make the player jump. It is Lorraine with towels.

- **LORRAINE (P3\_LOR\_02):** “You running the shower with the door wide open? Hot water ain’t free, honey.”
- **WADE (P3\_WADE\_03):** “Wasn’t me.”
- **LORRAINE (P3\_LOR\_03):** “It never is. Room nine does that.” *(She leaves.)*

Objective: *Drive to Gus’s cabin.*

### P4, Three Knocks

*9:30 PM. Loop Road into Hollow Pine Woods, then a logging spur. Thick fog. The first true night sequence.*

**The drive:** the road narrows; fir branches scrape the Deacon’s roof; eyeshine of deer at the tree line.

- **DALE (P4\_DALE\_01, Night Owls show):** “Caller, you’re on Night Owls.” **CALLER (P4\_CALLER\_01):** “Dale, there’s a man standing in my yard. He’s been there since Tuesday.” **DALE:** “Is he bothering you?” **CALLER:** “He’s not doing anything. He’s just standing.” **DALE:** “Then he’s a better neighbor than mine. Next caller.”

The radio fades to static near the cabin. A fallen fir blocks the spur 150 m short.

**On foot:** flashlight battery and the Nerve meter appear for good. Gus’s A-frame cabin is dark. Inside, nothing is broken, but every picture frame has been turned to face the wall. Gus’s footlocker holds:

- “Old Testament,” Gus’s double-barrel, with 8 rock-salt shells and 6 iron shells
- A sack of salt
- Gus’s spirit box, a hand-modified radio scanner that picks up the dead

**Tutorial:** salt the front door and two windows (hold E to pour a line).

**The knocks:** three slow knocks on the front door. Silence. Three on the back window. Silence. Three from under the floorboards.

- **WADE (P4\_WADE\_01):** “Okay. Okay. I’m not opening anything.”
- **SPIRIT BOX, child’s voice through static (P4\_MOLLY\_01):** “...not you... it’s not here for you... the bridge...”

The knocking stops. All sound drops except rain for 30 unskippable seconds. Then the front door creaks open by itself, salt line unbroken. On the porch: small wet bare footprints leading to the door and none leading away. A soaked 1959 newspaper page sits under a rock, the Molly Ashgrove story, with SPAN circled.

**The Watcher:** at the tree line, two pale eyeshine points at about 2.5 m height, too far apart to be human. They hold for five seconds and blink out. No combat. This is the Tenant’s first appearance, and it is all the player sees of it.

- **WADE (P4\_WADE\_02):** “Yeah. You too, buddy.”

Wade calls June on the cabin’s rotary phone.

- **JUNE (P4\_JUNE\_01, half asleep):** “It’s eleven at night.”
- **WADE (P4\_WADE\_03):** “You got a key to the library?”
- **JUNE (P4\_JUNE\_02):** “...Why do I feel like I’m about to be an accessory?”

Objective: *Meet June at the Alrgar Public Library.*

### P5, The Girl on the Span

**Part A, the library.** *11:40 PM. Dark stacks, one green banker’s lamp, a microfiche reader humming.*

Microfiche minigame: scroll the reel, match dates to the corkboard. June finds the 1959 story: Molly Ashgrove, 9, swept off the Widow’s Span on Halloween night. Body never found. Her St. Brendan locket washed up at the Old Ferry Dock and was never claimed.

- **JUNE (P5\_JUNE\_01, counting on her fingers):** “Fifty-nine. Twenty-two. Eighty-five. That’s thirty-seven years. And thirty-seven. And...” *(She stops.)* “Oh, I hate that.”
- **WADE (P5\_WADE\_01):** “What year is it?”
- **JUNE (P5\_JUNE\_02):** “Don’t.”

Ledger entry unlocks: **Restless Spirit, the Rain Girl.** Bound to an object. To lay her to rest, return her locket to the water where she fell and speak her full name. Warning in Gus’s red ink: “The Drowned don’t like it when one of theirs leaves.”

- **JUNE (P5\_JUNE\_03):** “I’m coming.” **WADE (P5\_WADE\_02):** “No, you’re not.” **JUNE (P5\_JUNE\_04):** “My island, my diner, my podcast. Get in the car.”

**Part B, the Old Ferry Dock.** *1:15 AM. Peak of the storm, under the Widow’s Span. The bridge’s steel ribs drip overhead.*

June stays in the Deacon as lookout with the CB radio. Wade goes down the mud path alone.

1. **Find the locket:** Second Sight tutorial. Time slows, color drains, and the locket glows faintly where it is wedged between two pilings. Inside is a folded strip of paper in Gus’s handwriting: “WADE. DON’T TRUST THE BADGE. KETTLE. 37. G.” Gus was here first, and he knew Wade would come.
2. **Meet Molly:** she stands at the end of the dock, back turned. Running makes her scream and drains Nerve. Walking slowly keeps her calm.
   - **MOLLY (P5\_MOLLY\_01):** “Is it Halloween yet?”
   - **WADE (P5\_WADE\_03):** “Almost, kid.”
   - **MOLLY (P5\_MOLLY\_02):** “Connie said she’d hold my hand on the bridge. She let go.”
   - **MOLLY (P5\_MOLLY\_03, the water goes flat and still):** “They’re coming up. They don’t like it when we leave.”
3. **The Drowned:** pale, waterlogged figures in 1920s oilskins climb the pilings. They never speak. Two waves, six total. Salt staggers them, iron puts them down, regular buckshot does nothing.
   - **JUNE (P5\_JUNE\_05, over the CB):** “Wade, there’s a guy on the hood of your car. He’s very wet. Wade, he is extremely wet!”
   - **WADE (P5\_WADE\_04):** “Lock the doors!”
   - **JUNE (P5\_JUNE\_06):** “They’re locked! I’m not an idiot!”
4. **The rite:** at the end of the dock, drop the locket into the water and hold E to speak her name. **WADE (P5\_WADE\_05):** “Molly Ashgrove. You can go home.”

The rain stops for three seconds, the first true silence in the game. Molly turns; her face is finally visible, just a little girl, smiling.

- **MOLLY (P5\_MOLLY\_04):** “Tell Connie I’m not mad.”

She is gone. The Drowned slide back into the Sound. The rain returns.

**Part C, the ending.** Back in the Deacon, windows fogged.

- **JUNE (P5\_JUNE\_07, quiet):** “So that’s... real.”
- **WADE (P5\_WADE\_06):** “Yeah.”
- **JUNE (P5\_JUNE\_08):** “Could you say that again for the tape? But, like, more confident?”

**Final cinematic:** on the ridge above town, Sheriff Tallman sits in his dark cruiser with binoculars, watching the Deacon’s taillights. He keys his radio.

- **TALLMAN (P5\_TALL\_01):** “Constance. He laid your sister down.”
- **CONSTANCE, over the radio, calm (P5\_CONS\_01):** “Then he’s useful. Keep him busy, Boyd. Nineteen days.”

The camera rises past the cruiser, over the fir canopy, to Mount Kettle. Inside the crater, a slow red light pulses like a heartbeat. A tremor rattles the cruiser’s mirror. Cut to black.

Title card: **ACT ONE: THE ISLAND KEEPS SECRETS.** The beta ends with the morning of October 13 and free roam of the slice.

## Audio and voice request list

The beta needs 5 music tracks, 16 sound effects and 15 voice lines; everything else in the script plays as Rockstar-style subtitles until a voice file exists. The builder must load audio by file ID, so a missing file never breaks the game.

**Rule for the builder:** every line in the script shows a subtitle. If a file named with that line’s ID exists (for example P0\_GUS\_03.mp3), play it in sync. Rain, wind and room tone are layered live with the Web Audio API, with reverb per space (car, diner, motel, cabin, under the bridge).

**Music (5 tracks):**

| ID | Track | Style |
| --- | --- | --- |
| MUS\_TITLE | Opening credits drive | Slow reverb-drenched baritone guitar, surf-western, over a low analog synth drone. Lonely, not scary. |
| MUS\_JUKEBOX | Diner jukebox | Original 1960s-style doo-wop love song, slightly out of tune, a little goofy |
| MUS\_NIGHT | Night exploration loop | Ambient drone, no melody, sub bass and distant metallic groans. Seamless loop |
| MUS\_DROWNED | Dock fight | Pulsing low strings and percussion hits, tense, 90 seconds, loopable |
| MUS\_RADIO | KHLW 88.1 station jingle | Cheesy 1990s small-town radio jingle singing “K-H-L-W, The Hollow” |

**Sound effects (16):**

| ID | Sound | Used in |
| --- | --- | --- |
| SFX\_RAIN\_ROOF | Rain on a car and truck roof, loop | P0, P1, all driving |
| SFX\_RAIN\_STREET | Rain on asphalt and gravel, loop | Everywhere outdoors |
| SFX\_FOREST\_NIGHT | Night forest, wind in firs, loop | P4 |
| SFX\_NEON\_HUM | Neon sign buzz, loop | Diner, motel |
| SFX\_PAYPHONE | Coin drop, rotary dial, handset | P0 |
| SFX\_GRAVEL\_STEPS | Footsteps on wet gravel | P0, all lots |
| SFX\_V8 | 1960s V8 idle and rev | The Deacon |
| SFX\_WIPERS | Windshield wipers | Driving in rain |
| SFX\_DOOR\_CREAK | Slow wooden door creak | P4 |
| SFX\_KNOCK | Three slow knocks on wood | P3, P4 |
| SFX\_SHOWER | Shower running | P3 |
| SFX\_CASSETTE | Cassette insert, play, eject | P1, P3 |
| SFX\_STATIC | Radio and spirit-box static | P1, P4 |
| SFX\_SHOTGUN | Double-barrel shot, break-open reload | P5 |
| SFX\_DOCK | Creaking wet pilings, lapping water | P5 |
| SFX\_THUNDER | Distant thunder rolls | Storm |

**Voice lines, must-voice first (15):** P0\_GUS\_03, P0\_GUS\_04, P0\_WADE\_01, P1\_DALE\_01, P1\_ELI\_03, P1\_WADE\_06, P2\_JUNE\_01, P2\_JUNE\_04, P2\_TALL\_01, P2\_TALL\_04, P2\_TALL\_08, P4\_MOLLY\_01, P5\_MOLLY\_02, P5\_MOLLY\_04, P5\_CONS\_01. These carry the story’s biggest moments; record or generate them first.

**Casting notes for whoever voices them:** Gus, 60s, gravel and warmth; Wade, late 30s, low and dry; June, early 30s, fast and sarcastic; Tallman, 50s, slow Oregon drawl, friendly and cold; Eli, mid 20s, eager and squeaky; Molly, a child, soft and flat, slightly echoing; Constance, 70s, refined, never raises her voice; Dale Pruitt, classic AM-radio baritone.

## Technical architecture and output rules

Every phase delivers one complete, runnable HTML file, laid out so later phases add to it without rewriting what works.

**Output rules:**

1. Always output the entire file. Never write “rest unchanged,” “...” or “add your code here.”
2. If the file is too long for one reply, split it into numbered parts (Part 1 of N) that join into one file, and state exactly where each part begins and ends.
3. Start the file with a comment header: game name, phase, Three.js version and a short changelog.
4. Pin one exact Three.js version from jsDelivr in an import map, and load every addon (GLTFLoader, RGBELoader, EffectComposer and passes) from that same version. Other libraries are allowed only if pinned and served from jsDelivr or cdnjs.

**Code layout inside the file, in this order:**

1. **CONFIG:** graphics presets and every tunable number in one place.
2. **ASSETS:** the URL table from this doc, a loader with a progress bar, and procedural fallback materials if a download fails. Never show a pink or black missing-texture surface.
3. **RENDER:** renderer, post-processing stack, per-time-of-day color grades.
4. **WORLD:** terrain, roads, buildings, foliage and props from seeded procedural generators.
5. **WEATHER AND TIME:** day-night cycle, rain intensity, wetness, fog density.
6. **PLAYER, VEHICLE, COMBAT.**
7. **AUDIO:** Web Audio manager that loads files by ID and stays silent, never broken, when a file is missing.
8. **UI:** HUD, Ledger journal, menus, subtitles, touch controls.
9. **STORY:** missions as data. Each mission is a list of steps (cutscene, dialogue, objective, trigger, spawn), and every scripted line is stored as an ID, speaker, text and audio ID.
10. **SAVE:** versioned localStorage saves.
11. **MAIN LOOP.**

**Debug menu (backtick key):** jump to the start of any mission P0 to P5, set the time of day, toggle rain and fog, show frame rate and draw calls, and toggle god mode. This is required, because it is how every Quality gate gets tested.

**Performance budget at High:** under 2 million triangles on screen, under 300 draw calls through instancing and merged meshes, and textures no larger than 2k.

## Quality gates

The beta ships only when every box below is true; the builder must test each one and report any that fail instead of claiming success.

**Visual gates**

- [ ] A still frame of Main Street at dusk, set beside the street reference image, reads as the same place and mood.
- [ ] The diner at night shows pink neon reflected in at least three puddles, with fog swallowing the trees behind.
- [ ] Highway 9 by day matches the road reference: flat white sky, bare arching trees, muted greens.
- [ ] No visible fog wall, no texture stretching, no untextured surface within 50 m of the camera.
- [ ] Rain streaks are visible in every light cone at night.
- [ ] Night is dark enough that the flashlight matters, without crushing everything to black.

**Feel gates**

- [ ] Walking, sprinting, driving and aiming feel weighty and smooth at 60 fps on High.
- [ ] The Deacon has suspension sway, tire spray on wet roads and an engine sound that follows the revs.
- [ ] Touch controls work on a phone browser: twin virtual sticks, context buttons, and an automatic Low preset.

**Story and horror gates**

- [ ] Every scripted line has a subtitle, correct speaker name and the right timing.
- [ ] P0 to P5 play start to finish with no softlocks, and a save reload works at every mission start.
- [ ] Each mission has at least one laugh and one chill, and no more than one jump scare.
- [ ] Music drops to silence before every scare, never swells into one.

**Code gates**

- [ ] One HTML file; external loads only from allowed CDNs and the asset URLs listed in this doc.
- [ ] A loading screen with a progress bar while models and textures stream in.
- [ ] A settings menu: graphics preset, volume sliders, subtitles size, mouse sensitivity, invert Y.
- [ ] No console errors during a full playthrough.

## Asset sources

Realism comes from scanned Poly Haven materials and skies on custom-built geometry, not from catalogue models; most free GLB models online are low-poly and would break the look. All assets below are CC0 and load directly in Three.js.

**Verified asset URLs for the builder (all CC0, checked 18 December 2026):**

| Asset | Use | URL |
| --- | --- | --- |
| [Kloofendal Overcast (Pure Sky)](https://polyhaven.com/a/kloofendal_overcast_puresky) HDRI | Daytime sky and lighting | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal\_overcast\_puresky\_2k.hdr |
| [Cobblestone Street Night](https://polyhaven.com/a/cobblestone_street_night) HDRI | Night reflections on wet surfaces (environment only, not the visible sky) | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/cobblestone\_street\_night\_2k.hdr |
| [Asphalt 03](https://polyhaven.com/a/asphalt_03) material | Highway 9 and Main Street, with the wetness shader on top | https://assets.codepawl.com/polyhaven/asphalt\_03/2k.gltf |
| [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) material | Sidewalks, motel walkways | https://assets.codepawl.com/polyhaven/concrete\_pavement/2k.gltf |
| [Bicolour Gravel](https://polyhaven.com/a/bicolour_gravel) material | Diner lot, motel lot, cabin drive | https://assets.codepawl.com/polyhaven/bicolour\_gravel/2k.gltf |
| [Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02) material | Mossy forest floor | https://assets.codepawl.com/polyhaven/forest\_leaves\_02/2k.gltf |
| [Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01) material | Road shoulders, the mud path to the ferry dock | https://assets.codepawl.com/polyhaven/brown\_mud\_leaves\_01/2k.gltf |
| [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) material | Fir and cedar trunks | https://assets.codepawl.com/polyhaven/bark\_brown\_01/2k.gltf |
| [Weathered Plank Siding](https://polyhaven.com/a/weathered_plank_siding) material | Storefronts, motel, cabin | https://assets.codepawl.com/polyhaven/weathered\_plank\_siding/2k.gltf |
| [Rusty Metal](https://polyhaven.com/a/rusty_metal) material | Widow’s Span trusses, the dock, signs | https://assets.codepawl.com/polyhaven/rusty\_metal/2k.gltf |

**Building rules:**

- Load material texture sets through their .gltf URLs and reuse the maps on your own meshes.
- Model buildings, the diner, the bridge, power poles and the Deacon procedurally in code to match the references, then skin them with these PBR maps.
- Build trees procedurally (trunk, layered branch cards, instancing). Poly Haven’s scanned pine is about 17 million triangles and too heavy for a browser.
- Use 2k textures on High and Ultra and the 1k versions (same URL with 1k in place of 2k) on Low and phones.

**Connector status for this project:**

| Connector | Status | Plan |
| --- | --- | --- |
| CodePawl free 3D assets | Working | Poly Haven and ambientCG skies and materials. Main realism source. |
| 3dassets.dev | Working | CC0 models, mostly AI-made and low-poly. Background props only. |
| Suno | Working, free plan, 100 credits | The 5 music tracks |
| Soundza | Working for search; downloads need a free sign-in | Sound effects |
| Clatterkit | Working without an account, 25 downloads a day | Sound effects backup |
| SFXMint | Needs a free API key | Optional |
| TTSForFree | Working, free: 2,000 characters a day, 10 requests a day | The 15 must-voice lines fit in about one day’s free quota |
| 3dvalley | Failed to connect | Not needed |

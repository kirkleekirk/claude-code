# HOTHOUSE — Game Design

> Source of truth for *what the game is*. Rendering lives in `ART_BIBLE.md`, code structure in
> `ARCHITECTURE.md`, interface in `UI_SPEC.md`, numbers in `BALANCE.md`, history in `PROGRESS.md`.

## 0. Assumptions and decisions log

Decisions made where the brief was open. Each one was chosen for polish first, then ambition.

| # | Decision | Why |
|---|---|---|
| A1 | The game lives in `hothouse/` inside the host repository; it is fully self-contained. | The host repo is unrelated; nothing outside this folder is touched. |
| A2 | Stack is TypeScript 7 strict, Vite 8, Three.js r187 (WebGL2), pmndrs `postprocessing`, `n8ao`, Rapier 0.21, Preact 11 + signals. | Latest stable of the brief's strong defaults; verified building and rendering in headless Chromium. |
| A3 | Plants are **fictional botanicals** ("Ofelia's hybrids"). Street name for the dried flower is **Bloom**. Refined tiers are **Dew** (Tier 2) and **Halos** (Tier 3). All effects are comedic and invented. | §20: nothing real, nothing instructional. |
| A4 | Growth and crew work run on **sim-seconds** (real seconds of play), not on the art-directed clock. | The clock dwells in golden hour; plants must not grow slower because the sky is pretty. |
| A5 | The whole static city is generated **at boot** (time-sliced, with real progress) and kept on the GPU; "streaming" is distance-based LOD and visibility per chunk. | Zero geometry creation during play removes the largest source of frame spikes. The city is compact enough to fit the memory budget. |
| A6 | Color grading is **analytic in the final shader** (parametric grade keyed by time of day and weather) rather than baked 3D LUT textures. | Identical math to a generated LUT, infinitely smooth blending, no banding, no texture regeneration hitches. |
| A7 | Wet-road, water and paint reflections use **one planar reflection** at ground level (quality-tiered), not screen-space reflections. | The city is flat; planar is stable, shimmer-free and gives the mirror-neon money shot. |
| A8 | Mixing uses **per-rule knowledge**: once a rule is seen, every future preview that involves it is exact. Unknown interactions show "?". | Removes blind trial-and-error; discovery is cumulative. |
| A9 | **Fusion** is the signature mixing twist: when a transform would create an effect the product already has, the pair fuses into that family's rare *Apex* effect. | Gives genuine "aha" moments and a mechanic that is this game's own. |
| A10 | Inventory is a **Go-Bag** (carried) and a **Stash** (per property), counts only. One press packs the bag for today's orders. | No carry weight, no Tetris; busts take from the bag, raids from the stash. |
| A11 | Dialogue uses **procedurally illustrated portraits** generated from the same appearance seed as the 3D character. | Expressive cards at any resolution with no external art. |
| A12 | The prologue **pins the clock** to golden hour until the scripted dusk at ~8:00. | The brief's first ten minutes need dusk on cue. |
| A13 | Sidewalk curbs are real colliders (low, beveled). | Wheels thump over them and feet step up; nothing floats or clips. |
| A14 | Saves and settings are in `localStorage` (atomic write with backup); the photo gallery is in IndexedDB. | Synchronous small saves are simplest to make atomic; photos need blob storage. |
| A15 | **Revised (Dec 2026, player direction):** combat and the police are a **core pillar** of the come-up (§15), not an optional layer. Every encounter can still be avoided, outrun or talked down, and violence stays stylized and non-gory. | The player asked for police and NPCs that are "realistic to fight, challenging but manageable", and for a ladder from stickups to bank jobs. |
| A16 | Every hustle pays in its own **kind of value** (dirty cash, marked bills, jewelry, electronics, rival product, gold, stolen cars), and every kind has its own road back to spendable money (fences, the Mint, fronts, wires). | That routing *is* the depth of the come-up: what to steal, who buys it, how to clean it. |
| A17 | Rival and stolen product lines are **fictional**: Vale Imports' **Pearl** bricks, the Mudflaps' **Gator Tears**, Zenith's **Aura Drops**. | Same rule as A3 and §20: invented names and slang, nothing real or instructional. |
| A18 | Fences will not deal while you carry Street Heat ≥ 2. | Forces the escape before the payday, which is the satisfying order. |
| A19 | Legit sellers take dirty cash up to $2,000 per purchase; above that they want clean money or the purchase adds Notoriety. | Laundering matters without blocking small, fun purchases. |
| A20 | Masks stop a crime from adding **Notoriety** (identification), not **Street Heat** (the cops still come). | One clear rule the player can plan around. |
| A21 | Friends' businesses (Mama Yoli's, Sod Almighty, Casa Vale) cannot be robbed; the aim is refused with a line. | Keeps the warm-hearted tone and the cast intact. |
| A22 | Police **arrest first** and escalate only when the player is armed and resisting; their first shots go wide and every attack is telegraphed. | "Challenging but manageable": real threat, no cheap deaths. |
| A23 | Marked bills **cool** into ordinary dirty cash after three in-game days in a stash. | Gives patience a value against the Mint's cut; raids keep it risky. |
| A24 | The first patrol is **lenient**: it cruises past the boardwalk during Kiki's handoff to teach awareness (sight cone, Ofelia's note) and never raises heat. | Teach the threat before it can hurt; the first ten minutes stay warm. |
| A25 | Street Heat 1 means **curious**: a patrol slows and looks. With no crime in sight, acting natural lets it pass ("Close one"). | A readable, low-stakes first brush with the law. |
| A26 | Dusk in the prologue brings a **passing shower** that soaks the streets and dries over four minutes. | The brief's neon-mirror moment arrives on cue, and the weather hands control back to the climate. |
| A27 | **Window deals:** pull up beside a customer and honk; they walk to the car and the haggle runs from the driver's seat. | Delivery without leaving the car; the anti-tedium rule for handoffs. |
| A28 | After the prologue the objective is **Vale's invitation**, not a chore. | The story's hook is what pulls the player into hour two. |
| A29 | Named characters wear **designed outfits** that random pedestrians never draw. | The cast stays recognisable in a crowd. |
| A30 | The plain south of Sawgrass Trail is **marsh** (sawgrass, cattails, mangrove fringe, cypress domes), not open field. | The first drive needs something to look at, and it sells Florida. |
| A31 | **Indoor light:** inside a roofed room the sky's light keeps its brightness but not its colour, and the time-of-day grade eases toward neutral. Glass-roofed rooms (the greenhouse) stay sky-lit. | Shops keep their own colours at golden hour; this matters for every stickup interior. |

## 1. The game in one page

You inherit **Ofelia's Plants & Bait** and a notebook of strange hybrids. You grow them, mix them
into products nobody else can copy, put your name on the bag, sell to people who become characters
in your life, and reinvest until the coast is yours.

```
          ┌───────────────── REINVEST ─────────────────┐
          ▼                                            │
  GROW ──► MIX & DISCOVER ──► BRAND ──► DEAL ──► cash + rep + XP
  (Hothouse)  (Ofelia's Notebook)  (your logo)  (people, haggle, driving)
          ▲                                            │
          └── EXPAND (property, crew, turf) ◄── DEFEND (heat, raids, rivals)
```

- **Micro (10–60 s):** tend a row, snip a harvest, shake a mix, read a haggle, hold a drift.
- **Meso (3–8 min):** plant → harvest → mix → drive → deal, with one real decision at each step.
- **Macro (30–60 min):** a new property, a hire, a turf, a product tier, a story beat.
- **The come-up (§15)** runs beside the empire: stickups and rip-offs early, burglaries and
  boosting next, stash raids and armored cars, then bank jobs and big heists. Every hustle pays in
  its own kind of value, moved through fences, washes and wires, and spent on cars, mods and looks.

## 2. Halcyon Bay

World units are metres. **+X is east, −Z is north.** The sun sets due west over the water, so every
west-bound road is a sunset drive. Land is roughly 2 km × 2 km; the generated area is 2.8 km square
including water. The city is identical every playthrough (world seed `0x48414C43`).

```
 N ▲           x=-1300      -700        -200   0    400        1000
 z=-1100  ┌─────────────────────────────────────────────────────────┐
          │  gulf      ░░░░░░░           ▓▓▓▓ COBALT HARBOR ▓▓▓▓▓▓▓│
          │          ░░ ISLA ░░   bay    ▓ quay · cranes · market ▓│
 z=-450   │          ░ DORADA ░═══ THE CAUSEWAY ═══▓ CROWN POINT ▓▓│
          │           ░░░░░░░            ▓▓ towers · bank · arena ▓│
          │  gulf        ▒▒ NEON ▒▒ ▓▓ DECO ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
 z=0      │  pier═══◉════▒ STRAND ▒ ▓▓ ROW ▓▓▓  PALMETTO FLATS  ▓▓▓│
          │  (Ferris)    ▒▒▒▒▒▒▒▒▒ ▓▓▓▓▓▓▓▓▓▓  suburbs · gator golf ▓│
 z=450    │   ·keys·  ══inlet bridge══  ─── Sawgrass Trail ─── ⌂ Ofelia's
          │  ·  · ◎     ≈≈≈≈≈≈≈ THE SAWGRASS ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈│
 z=1100   └──lighthouse──────────────────────────────────────────────┘
```

| District | Where | Feel | Role |
|---|---|---|---|
| **Palmetto Flats** | east / south-east | pastel bungalows, cul-de-sacs, pools, strip malls | start area, loyal regulars, low heat |
| **Neon Strand** | west-facing beach | boardwalk, pier with Ferris wheel, skate park, surf shops | tourists, golden hour and night, heavy night policing |
| **Deco Row** | behind the Strand | pastel Deco hotels, chrome diner, rooftop pools | wealthy customers, moderate heat |
| **Crown Point** | north-east core | glass towers, LED billboards, bank, courthouse, arena | launderers, lawyers, cops, heaviest traffic |
| **Cobalt Harbor** | north waterfront | cranes, container stacks, warehouses, fish market | suppliers, wholesale, Vale's turf |
| **The Sawgrass** | south | mangrove channels, stilt shacks, airboat huts, boardwalk tracks | hidden grow op, Mudflaps, wildlife |
| **Isla Dorada** | island, north-west | mansions, marina, yacht club | VIPs; causeway or boat |
| **Saltwater Keys** | south-west islets | bait shacks, low bridges, the lighthouse | smuggling runs (Tier 2) |

**Arterials.** Bayshore Drive (coast, N–S) · Flamingo Avenue (Deco Row spine) · Halcyon Boulevard
(E–W main street, pier to the eastern beltway) · The Causeway → Crown Avenue (E–W, north) ·
Quay Street and Harbor Road · Palmetto Parkway (N–S, centre) · Route 9 (eastern beltway, 3 lanes) ·
Sawgrass Trail (swamp edge, passes Ofelia's) · Keys Road (low bridges to the lighthouse).

**Landmarks visible from afar.** Ferris wheel on the pier · lighthouse · the giant fiberglass gator
at *Gator Golf* · the pink-neon flamingo of the *Flamingo Court* motel · the Causeway's arched span ·
Crown Tower's animated billboard · lit harbor cranes · the *Starlite* drive-in screen.

**Named places (each is a POI id used by missions, customers and the map).**

| Place | District | Use |
|---|---|---|
| Ofelia's Plants & Bait | Palmetto Flats (south edge) | property 1: shop, back room, greenhouse |
| Sod Almighty Garden & Feed | Palmetto Flats | seeds, soil, equipment (interior) |
| Mama Yoli's Bodega | Palmetto Flats | additives (interior) |
| The Lot (dead-mall car park) | Flats → Strand route | first drift, car meets |
| Gator Golf | Palmetto Flats | landmark, side activity |
| Skate Park and Boardwalk | Neon Strand | Kiki, busker deals, crowds |
| Pier 9 and the Ferris wheel | Neon Strand | night deals, fireworks |
| The Chrome Pelican (diner) | Deco Row | meetings (interior) |
| Flamingo Court Motel | Deco Row | motel room interior, dead drops |
| Drip Tide (clothing) | Deco Row | outfits (interior) |
| Pinkerton Law | Crown Point | Sy; busted respawn (interior) |
| Crown Tower | Crown Point | billboard, helipad |
| Casa Vale | Cobalt Harbor | Don Vale's restaurant (interior) |
| Dex's Wrench & Wax | Cobalt Harbor edge | car shop (interior) |
| The Leaky Tiki | Neon Strand | bar interior; purchasable front |
| Starlite Drive-In | Palmetto Flats east | events, getaway set-piece |
| Airboat Annie's | The Sawgrass | airboat access |

**Properties.** Ofelia's (start) · Palmetto garage · Harbor warehouse · Sawgrass stilt-house ·
Isla Dorada penthouse. **Fronts.** Sudsy Flamingo car wash · Taco Tsunami truck · The Leaky Tiki ·
(later) Club Aftersun.

## 3. Time and weather

- A day is **16 real minutes**. The clock is art-directed: it dwells where the game is prettiest.

| Window | Clock | Real time | Tie-in |
|---|---|---|---|
| Dawn | 05:45–07:30 | 75 s | early-bird customers, empty roads, swamp mist |
| Morning | 07:30–11:00 | 120 s | commuters, deliveries arrive |
| Midday | 11:00–15:00 | 90 s | plants thirstier; heat-wave events |
| **Golden hour** | 15:00–19:00 | **270 s** | boardwalk crowds; +tips on the Strand |
| Dusk | 19:00–20:30 | 105 s | neon ignites; night economy opens |
| Night | 20:30–05:45 | 300 s | best prices, most police, rivals roam |

- **Weather:** Clear · Hazy · Overcast · Rain · Thunderstorm · (finale) Hurricane. Rain wets roads
  (grip −18 %, reflections up), thins crowds, and raises delivery tips. Weather is forecast in the phone.
- **Time controls:** *Wait until…* and *Sleep* at any owned property skip time; the empire is
  simulated during the skip and summarized in a **Shift Report**. Nothing ever forces a wait.

## 4. The Hothouse (growing)

- A **grow room** holds planters in rows. Ofelia's greenhouse starts with 6 (one already ripe).
- Plant state: strain · 5 visible stages (seedling, sprout, leafy, budding, ripe) · water · vigor ·
  quality. Plants sway, perk up when watered and droop when dry.
- **Decisions per cycle:** which strain · feed profile (*Speed* −25 % time / *Yield* +2 units /
  *Quality* +1 star) · room light level (Low / Standard / Blaze: quality vs **Visibility**) ·
  when to harvest (a **peak window** gives a bonus; overripe slowly loses quality).
- **Tend Sweep.** Hold Interact and walk the row: the character waters, feeds and prunes each plant
  in passing; need icons pop. A room takes about ten seconds. Water comes from the room's feed
  station, so there is no refilling. Drip irrigation (first upgrade) removes watering altogether.
- **Harvest: the snip chain.** Three to five snip points appear along the plant on a beat; hit them
  for Perfect / Good / OK. A streak carries across plants. *Hold* to auto-harvest at Good; crew
  harvest at Good−. Easy-timing and auto-success are in Settings.
- **Timing.** The pre-grown plant is harvested inside the first minute. First full cycle 180 s;
  with upgrades 60–90 s.
- **Breeding Cabinet (Rank 5).** Cross two strains → three seedling cards with previews (yield,
  speed, hardiness, bag appeal, affinity), rare mutations, naming. The **Strain Dex** tracks it.

**The twelve base strains** (genes tuned in `BALANCE.md`):
Abuela's Blush (Sunkissed, starter) · Gatorgrass Gold (Mellow Tide, hardy) · Neon Nana (Disco Feet,
high appeal) · Swamp Halo (Dreamy) · Causeway Coral (Chatty) · Midnight Mango (Night Owl) ·
Lighthouse Lime (Laser Focus) · Pelican Punch (Bold) · Hurricane Hibiscus (Electric, fragile) ·
Velvet Manatee (Couch Gravity, high yield) · Flamingo Fever (Giggles) · Ghost Orchid 9 (Third Eye,
slow, premium).

## 5. Ofelia's Notebook (mixing and discovery)

**Effects** — 16 base in four families, 4 Apex, 2 duds. Every effect has an icon, color, one-liner,
value and tags that customers react to.

| Family | Base effects | Apex (fusion only) |
|---|---|---|
| **Social** | Chatty · Giggles · Bold · Disco Feet | **Main Character** |
| **Body** | Sunkissed · Mellow Tide · Couch Gravity · Electric | **Golden Hour** |
| **Mind** | Laser Focus · Dreamy · Night Owl · Nostalgic | **Galaxy Brain** |
| **Weird** | Third Eye · Shimmer · Slow-Mo · Glowtongue | **Mermaid Mode** |
| Duds | Heebie-Jeebies · Swamp Funk | — |

**Additives** — 14 kitchen-and-kitsch ingredients in six *flavors*. Each adds one effect and
transforms some existing ones. Flavors behave consistently, so rules can be reasoned about:

| Flavor | Additives | Tendency |
|---|---|---|
| Citrus | Key Lime Zest · Blood Orange Fizz | sharpens: Body → Mind |
| Sweet | Guava Paste · Orange-Blossom Honey · Saltwater Taffy | softens: anything → mellow or giggly |
| Spicy | Gator Tears Hot Sauce · Pink Peppercorn | energizes: mellow → loud |
| Buzz | Cafecito Shot · Volt! Powder | wakes: sleepy → focused or wired |
| Briny | Pickle Brine · Sea Salt Flakes | grounds: cancels duds, calms extremes |
| Glow | Moon Jelly · Firefly Sugar · Mystery Bait | weirds: pushes into the Weird family (Mystery Bait risks Swamp Funk) |

**The mixing algorithm** (deterministic; ≥ 60 rules in `content/mixRules.ts`):

1. Every effect on the product is checked against the additive's transform table, simultaneously.
2. If a transform lands on an effect the product already has, the two **fuse** into that family's
   Apex effect (once per mix). This is the route to Main Character, Golden Hour, Galaxy Brain and
   Mermaid Mode.
3. If there is room (cap 3 → 4 → 5 with station upgrades), the additive's own effect is added.
4. **Harmonies** — named effect sets such as *Boardwalk Special* (Giggles + Disco Feet + Sunkissed)
   — multiply value and earn a Notebook sticker.

**Why it stays fun.** Known rules preview exactly; unknown interactions show "?". Each new product
becomes a hand-drawn Notebook page (doodle, Ofelia's margin note, stars, sticker) and pays XP, cash
and rep. Favorites and *Cook again* repeat a recipe in one input; saved recipes are what crew
replicate. Jobs queue and finish while you do something else.

**Value.** `strain base × quality × (1 + Σ effect values) × harmony × brand hype`; duds subtract.

**Tiers.** Tier 1 **Bloom** (workbench) → Tier 2 **Dew** (Cold Still, Rank 4: three Bloom condense
into one Dew, 4.5× value, +potency) → Tier 3 **Halos** (Sun Press, Rank 6: one Dew presses six
logo-stamped Halos for the VIP market). Stations are abstract mini-games; nothing models real
chemistry.

## 6. Brand

- Name the brand (suggestions offered), build a logo (8 shapes × 24 icons × 8 palettes × 4 type
  styles), pick packaging (bag, tin, box, sticker roll) on a live 3D turntable. ≤ 45 s, editable later.
- The logo appears on packaging, the phone, product cards, crew shirts, graffiti and bought billboards.
- **Brand Hype (0–100)** rises with consistent quality, happy customers and stunts (beach-party
  sponsorship, graffiti blitz, influencer collab); it lifts price and demand, and dents on busts.

## 7. Customers and deals

- **44 named adults** (`content/customers.ts`), each with archetype, district, hangouts, schedule,
  budget, 2–3 loved and 1–2 disliked effects, haggle temperament, a texting voice, an appearance
  seed and story beats. Relationship: Stranger → Regular → Loyal → Superfan.
- **Demand** = taste match × quality × brand × price × time of day × weather × event × district mood.
  The Empire app shows a plain **Demand Forecast** ("Strand wants Party tonight ▲").
- **Deal flow.** Text arrives with chips (Accept / Counter / Decline) → GPS line → meet →
  **Handoff** (≈ 5 s): the best-matching product is pre-selected, then one **Haggle** slider against
  the customer's mood meter. The tolerance edge is fuzzy; it sharpens with relationship. Inside the
  band = sale (+bonus near the edge = **Perfect Deal**, streaks pay). Outside = they counter lower
  and you lose a sliver of goodwill. *Auto-price* is always one press.
- **Street awareness.** Cops and nosy witnesses show vision cones. If one covers you mid-handoff the
  pair slides into an *act casual* bit until it passes; forcing the handoff adds Heat.
- **Variety:** street handoff · drive-by window · busker deal · house-party multi-buyer · yacht VIP
  package · dock wholesale · dead-drop locker · crew delivery. **Free samples** to passers-by unlock
  new named customers.

## 8. Heat, police, raids

- **Street Heat 0–5** (immediate). 1 a patrol takes interest · 2 pursuit units · 3 roadblocks and
  spike strips · 4 helicopter with searchlight · 5 SWAT vans. Escape by breaking line of sight
  (search circle shrinks), hiding in garages and alleys, swapping or respraying the car (drive
  through your own car wash), taking to the water, or paying off via the phone.
- **Notoriety 0–100** (long-term) rises with volume, witnessed deals, property Visibility and busts;
  it falls with time, bribes, Sy, and clean fronts. Crossing 40 / 65 / 85 schedules a **raid**.
- **Raids are telegraphed:** a tipster texts hours ahead → move stock, hire guards, bribe, or stand
  your ground → **Raid Night** set-piece → at worst partial confiscation and a short lockdown.
- **Busted:** stylish and quick: a fee (≤ 8 % of cash, capped), part of the Go-Bag, respawn outside
  Pinkerton Law, one press to retry. Never a game over.

## 9. Crew, properties, money, rivals, events

- **Crew.** Grower · Cook · Packer · Dealer · Driver · Guard (+ Accountant, Lookout). Each has a
  portrait, quirk, 1–5 skill stars, wage and morale, and is visible working. One **Crew board**:
  role → property → recipe or turf, status chips, **Auto-assign**. Unhappy crew quit with a flourish
  and can be won back. First hire: **Pilar** (Grower).
- **Dealers and turf.** The map is divided into ~30 turfs. Dealers auto-serve regulars from stock,
  build **Influence**, and bank dirty cash. Rival pressure erodes it; guards, escorts or retaliation
  defend it.
- **Properties.** Five, each with Power · Climate · Security · Capacity · Style tracks and three
  visible states (ramshackle → tidy → gleaming). **Build Mode** (B): top-down, grid snap, ghost
  validity, rotate, undo/redo, instant refund, 40+ placeables, a **Flow Score** for crew walking
  distance. **Visibility** and **Security** are two gauges per property.
- **Money.** Dirty and Clean cash. Fronts convert up to a daily capacity with one slider; exceeding
  it risks an audit. Property, vehicles and fronts need clean money; street costs take either.
- **Debt.** $80,000 to Don Vale. Paying early earns respect and unlocks his wholesale contacts;
  missing a week brings collectors (story pressure, never a fail state).
- **Rivals.** **Vale Imports** (old money, controls the harbor) · **The Mudflaps** (airboat bikers,
  raid supply lines in the Sawgrass) · **Zenith Wellness** (Chase "Zen" Montrose; undercuts and
  poaches with marketing). Answers: out-brand, out-price, ambush, ally, bribe, expose, sabotage.
- **Living events (≥ 15, forecast in the phone):** beach-party surge · car meet · parade · concert ·
  heat wave · police crackdown · supplier shortage · customer in trouble · rival ambush · boat chase
  · street race · fireworks festival · influencer pop-up · audit week · king tide · hurricane watch.

## 10. Progression and economy targets

| Rank | Title | Headline unlocks |
|---|---|---|
| 1 | Seedling | Ofelia's, workbench, Go-Bag, the Gator |
| 2 | Greenthumb | upgrades (drip irrigation), Market app, second strain · **Juno's truck, Ofelia's .38, stickups, rip-offs, boosting, Benny's pawn, Lalo's chop shop** |
| 3 | Hustler | first hire (Pilar), auto-restock, more planters, free samples · **burglary, Sy's wires, Dex's mod shop** |
| 4 | Operator | Palmetto garage, Cold Still (Dew), dealers and turf, 4-effect cap · **truck hijacks, Bayline Motors** |
| 5 | Supplier | Breeding Cabinet, first front, chauffeur · **stash-house raids, the Mint, Skipper Moss** |
| 6 | Wholesaler | Harbor warehouse, Sun Press (Halos), dock wholesale · **armored cars, smash-and-grab, Madame Coral** |
| 7 | Boss | Sawgrass stilt-house, guards, boats, 5-effect cap · **heists (First Pelican Savings), heist crew** |
| 8 | Mogul | nightclub front, billboards, yacht VIPs · **the Yacht Club gala job, crews run contracts for you** |
| 9 | Kingpin | Isla Dorada penthouse, hurricane watch begins |
| 10 | Coast Royalty | finale and the ending choice; sandbox |

- XP comes from everything (deals, discoveries, harvest streaks, drifts, escapes, expansions).
- **Pacing targets:** first purchase ≤ 4 min · Rank 2 ≈ 10 min · Rank 3 ≈ 25 min · Rank 6 ≈ 90 min ·
  finale-ready 2–3 h. Verified by the headless economy simulator with three bots (casual,
  optimizer, risk-taker); no infinite-money loop. Results in `BALANCE.md`.
- **Difficulty:** *Chill* (heat decays fast, generous haggles) · *Classic* · *Sweaty* (aggressive
  cops and rivals, stingier buyers). Granular assists live in Settings.

## 11. Story, cast, missions

**Premise.** You arrive with a duffel bag, a reputation you did not earn, and the keys to your late
grandmother's failing plant-and-bait shop. She left a debt to Don Ignacio Vale and a notebook of
cuttings that make her plants special. You have a season.

| Cast | Voice |
|---|---|
| **Ofelia "Abuela" Ruiz** (notebook margins) | fierce, funny, wise. "Water twice, worry never." |
| **Don Ignacio Vale** | silver-haired, warm, terrifying; speeches over paella |
| **Chase "Zen" Montrose** | ring-light humility, real menace |
| **Det. Imani Reyes** | relentless; hosts a true-crime podcast |
| **Sy Pinkerton** | billboard lawyer. "Busted? Don't Panic." |
| **Pilar** | botanist prodigy, names every plant |
| **Dex** | garage genius; cars are therapy |
| **Tank** | gentle giant guard who bakes |
| **Kiki Valdés** | roller-skate instructor, first customer, thrower of parties |

**Acts and missions** (each has one set-piece; all are skippable, checkpointed, instantly retryable):

1. *Inheritance* — the first ten minutes.
2. *Paella with the Don* — Cobalt Harbor, 9 AM; the debt, a favor, a tail through the container yard.
3. *Green Thumb for Hire* — recruit Pilar; drive her orchids across town without bruising them.
4. *Skate Night* — Kiki's house party; multi-buyer handoffs; lights-and-sirens exit.
5. *Mud Season* — the Mudflaps hit your supply run; airboat chase through the mangroves.
6. *Ring Light* — Zenith's boardwalk pop-up; sabotage it during the parade.
7. *Clean Hands* — Sy and the car wash; a getaway through the drive-in.
8. *The Drawbridge* — meet Dex; a race that ends with the inlet bridge opening.
9. *Container Night* — a night job on a ship for Vale.
10. *Helipad Handoff* — Crown Tower roof, a helicopter and a searchlight.
11. *Podcast* — Det. Reyes makes an offer; feed her a rival, or don't.
12. *Paid in Full* — settle with Vale: pay, partner, or defy.
13. *Hurricane Night* — the city boards up; move the stash before the bridges flood while Montrose
    makes his move.
14. *Morning After* — **Go Legit** or **Take the Crown**; both continue as a sandbox.

## 12. Controls (defaults; all rebindable)

| Action | Keyboard / mouse | Gamepad |
|---|---|---|
| Move / look | WASD / mouse | left stick / right stick |
| Sprint · Jump · Crouch | Shift · Space · C | L3 · A · B |
| **Interact** (context) | E | X |
| Enter / exit vehicle | F (or E at the door) | Y |
| Throttle · Brake/reverse · Steer | W · S · A/D | RT · LT · left stick |
| Handbrake · Flow boost · Horn | Space · Shift · H | A · X · L3 |
| Radio next / previous | `.` / `,` | D-pad right / left |
| Camera cycle · look back | V · hold C | D-pad down · R3 |
| Aim · Fire · Reload | RMB · LMB · R | LT · RT · X |
| **Phone** · Map | Tab · M | D-pad up · View |
| **Quick Wheel** (hold) | Q | LB |
| Build Mode (in a property) | B | hold View |
| Pause | Esc | Menu |
| Menus: move · confirm · back · tabs · details | arrows/WASD · Enter · Esc · Q/E · I | D-pad/stick · A · B · LB/RB · Y |

## 13. Fun Audit

Verb · feedback · decision · cycle · scales by · failure · anti-tedium. Tuning notes are appended
per milestone in `PROGRESS.md`.

| Feature | Verb | Feedback (≤ 100 ms) | Decision | Cycle | Scales / delegates | Failure mode | Anti-tedium check |
|---|---|---|---|---|---|---|---|
| Driving | steer, slide, boost | body roll, tire smoke, FOV kick, engine note, Flow fill | line, when to slide, when to spend Flow | continuous | fast travel, chauffeur (Rank 5) | spin-out, auto-right in 1.5 s | never mandatory after hour one; no fuel or repairs |
| Flow meter | drift, near-miss, air, draft | meter pulse, pitch rise, sparkle on fill | bank Flow for the delivery tip or burn it for boost | 5–20 s | — | meter cools slowly, never punishes | pure upside |
| Tend Sweep | hold and walk | watering arc, leaf perk, icon pops, rising chime | when to sweep vs let crew | ~10 s / room | drip, sprinklers, Grower | skipped care lowers quality a little | no refills, no per-plant menus |
| Harvest | snip on the beat | snip, petal burst, combo counter | manual for Perfect or hold for Good | 3 s / plant | hold-to-harvest, Grower | OK grade | easy-timing option |
| Planting | pick strain, feed profile | soil puff, seed pop | strain × profile | 2 s / pot; "Plant all" | Grower follows the room plan | none | one press plants a row |
| Mixing | drop, shake, reveal | clink, slosh, reveal flash, Notebook page | which additives, in what order | 6–8 s | Cook again, queue, Cook crew | dud product still sells cheap | exact previews for known rules |
| Discovery | try an unknown | "?" resolves with a flourish; sticker | chase a harmony or a fusion | per mix | rule knowledge is permanent | — | no blind grinding |
| Branding | pick, tweak | live turntable, stamp thunk | identity | ≤ 45 s once | — | — | suggestions offered; editable |
| Deal handoff | choose, haggle | mood meter, cash flick, portrait reaction | push price vs loyalty | ~5 s | Auto-price; dealers | counter-offer, −goodwill sliver | drive-by window; no walking required |
| Messages | tap a chip | bubble pop, GPS line appears | accept, counter, decline | 2 s | dealers take routine orders | request expires politely | no typing |
| Free sample | offer | NPC reaction bark, contact card | who to court | 3 s | — | they shrug | optional |
| Heat and pursuit | evade | sirens, light wash, search circle | run, hide, swap, water, pay | 30–120 s | Lookout crew, car wash front | busted: fee + some bag | instant retry, never game over |
| Raids | prepare, choose | countdown chip, tipster text | move, guard, bribe, fight | telegraphed hours ahead | Guards, Security track | partial confiscation | always warned |
| Crew board | assign | chip turns lime, worker walks to station | who does what | 5 s | Auto-assign | idle chip explains why | one board, no sub-menus |
| Build Mode | place, rotate | ghost snaps, thunk, Flow Score tick | layout | seconds per item | presets per room | red ghost explains | undo / instant refund |
| Fronts | set today's wash | bar fills, clean counter ticks | how hard to push capacity | 3 s / day | Accountant | audit event | one bar, one slider |
| Supply | order / subscribe | cart chip, drop-box thump | buy in store (cheaper) or deliver | 5 s | auto-restock (Rank 3) | shortage event raises price | never stalls production |
| Time skip | wait / sleep | sky sweep, Shift Report | when to skip | 3 s | — | — | never forced |
| Phone | open, glance, act | slide-up, world slows | which app | ≤ 2 inputs to anything | Next Best Action | — | remembers last app |
| Combat | aim, fire, cover, melee | hit-marker, recoil kick, stagger, knockdown, radio bark | fight, flee, comply or bluff | 20–60 s | Guards, Muscle crew | wasted: hospital fee, keep the rest | every fight can be avoided; first shots miss; telegraphed attacks |
| Stickup | draw, bark, hold | clerk and crowd react at once, Nerve meter, register drawer pops | case it or rush, stop the 911 caller or run | 20–40 s | crews take stickup contracts (Rank 8) | brave clerk, dye pack, fast response | ≤ 6 s of waiting at the register; stores remember you |
| Police response | evade, hide, fight, surrender | sirens, light wash, search circle, subtitled chatter | run, swap cars, respray, water, pay, comply | 30–120 s | Lookout crew, Dex's respray, Sy | busted: fee + part of the Go-Bag | arrest-first; never a game over |
| Fence sale | offer, haggle | per-piece offer, patience meter, cash flick | which fence, sell now or hold | ≤ 10 s | crews deliver loot (Driver) | fence walks if pushed: −goodwill | one screen; Heat ≥ 2 blocks the door and says why |
| Wire / cool / wash | slide, confirm | bar fills, clean counter ticks next morning | speed (wire) vs cut (fronts) vs patience (cooling) | 3 s | Accountant | flagged wire: frozen 2 days, recovered via Sy | one bar, one decision |
| Boosting | break in, drive, deliver | alarm chirp or silence, boost-list tick, payout | keep it or chop it | 1–3 min | crews boost to order | owner fights back, alarm brings heat | hold-to-break ≤ 2 s; no hotwire chores |
| Burglary | sneak, crack, loot | noise ring, safe dial clicks, loot pops | how greedy before the owner wakes | 2–4 min | — | owner wakes, alarm | loot spots glint; one-button cracking |
| Stash raid / armored car / smash | plan, hit, run | set-piece beats, loot counter, rival barks | quiet or loud, which exit | 3–6 min | crews (Rank 8) | retreat keeps what you carried | checkpointed; never the same template twice in a row |
| Heist | scope, prep, choose, execute, split | phone-camera notes, prep chips, cut slider, vault reveal | approach, crew, getaway | 15–25 min over several sessions | prep can be delegated | a failed heist keeps its prep | every stage checkpointed and retryable |
| Mod shop / wardrobe | pick, preview, buy | live turntable, engine note, mirror pose | performance vs stealth vs drip | ≤ 30 s | — | — | instant preview; no grind for cosmetics |
| Photo Mode | frame, grade | instant | composition | free | — | — | pure delight |

## 14. Scope tiers and cut order

Tier 0 → Tier 1 are non-negotiable and ship polished. Tier 2 ships at the same bar or not at all.
Cut order when budget binds: collectibles and mini-golf → cosmetics and achievements → extra
cinematics → Saltwater Keys → boats beyond the airboat mission → heist approaches beyond Quiet and
Loud → weapons beyond four → story
missions from the middle of Act II (never the opening or the finale). Every cut is logged in
`PROGRESS.md` and listed in the final report.

## 15. The Come-Up

> Player direction (Dec 2026): many in-depth ways to make money: grow and deal, stickups, stolen
> goods sold to fences, rival gangs robbed of their product, up to bank robberies and big jobs.
> Clean the money, wire it. Spend it on cars, upgrades and looks. Police and NPCs that are
> responsive, reactive and realistic to fight, challenging but manageable.

**The principle.** Every hustle pays in a different *kind* of value, and every kind has its own
road back to money you can spend. The come-up is learning which hustles pay, who buys what they pay
in, how to clean it, and what to spend it on. Each rung adds a verb, a kind of loot, a buyer or a
wash, and a bigger kind of heat. Growing never stops mattering: product is the steady income and
the reason fronts, crews and turf exist; jobs are spikes of cash with spikes of heat. The economy
simulator keeps both paths viable and neither dominant (`BALANCE.md`).

### 15.1 The ladder

| Rung | Opens | Hustles | Pays in | Heat |
|---|---|---|---|---|
| **1 Corner** | Rank 2 (right after the prologue) and a piece | grow and deal · **stickups** (corner stores, gas stations, liquor stores) · **rip-offs** (rob rival street dealers) · **boosting** to order | dirty cash, rival product, stolen cars | 1–2, local |
| **2 Crew** | Rank 3–4 | **burglary** at night (Palmetto, Deco Row) · **truck hijacks** on delivery routes · bigger boost lists | jewelry, electronics, safe cash, cargo | 2–3 |
| **3 Scores** | Rank 5–6 | **stash-house raids** (Mudflaps, Zenith, Vale) · **armored cars** · **smash-and-grab** at Glimmer & Vault (Isla Dorada) | rival product bricks, marked bills, jewelry | 3–4, plus rival retaliation |
| **4 Big jobs** | Rank 7+ | **heists**: First Pelican Savings (Crown Point), the Yacht Club gala, the Port (*Container Night*) | marked bills, gold, bonds, safe-deposit surprises | 5, Notoriety spike |
| **5 Crown** | Rank 9–10 | crews run contracts for you; the finale | everything | — |

### 15.2 Kinds of value

All are counts in the Go-Bag or a property Stash (A10: no weight, no Tetris).

| Kind | From | Turns into money through | Notes |
|---|---|---|---|
| Dirty cash | deals, registers, safes, dealers, armored cars | spending on the street, fronts, wires | the default |
| **Marked bills** | vaults, armored cars, dye packs in registers | **the Mint** (55–72 %), or **cooling** three days in a stash (100 %) | shops refuse them; spending them adds Notoriety |
| **Jewelry and watches** | burglary, smash-and-grab, VIP safes | **Golden Hour Pawn** (40–55 %), **Madame Coral** (60–78 %) | named pieces with list values (the *Oyster Royale* watch); you can also wear them |
| **Electronics** | burglary, hijacked trucks | Golden Hour Pawn | volume goods |
| **Rival product** | rip-offs, stash raids, the Port | **Skipper Moss** wholesale, or rebagged under your brand at a quality penalty | Pearl, Gator Tears, Aura Drops (A17) |
| **Gold and bonds** | bank vault, yacht safe | Madame Coral only | rare, large |
| **Stolen cars** | boosting, carjacking | **Lalo's Pick-n-Pull** for cash, or keep: Dex's respray and plates make it yours | a hot car draws police looks until resprayed |

### 15.3 Fences: people, not menus

Each fence has a place, hours, a buy list, a rate, a daily cap and a relationship (Stranger →
Known → Trusted → Family) that lifts both. Nobody buys while you carry Street Heat ≥ 2 ("Not with
that noise outside, cariño"). A sale is one screen: each piece with today's offer and the reused
deal **Haggle** (one slider, the fence's patience meter). Done in under ten seconds.

- **Benny Oro, Golden Hour Pawn** (Palmetto Flats strip mall). Jewelry and electronics; small caps;
  never asks questions; tells the same three jokes.
- **Lalo, Lalo's Pick-n-Pull** (Cobalt Harbor). Stolen cars by class and condition; posts **boost
  lists** on the phone (wanted models, bonus for a clean car before midnight).
- **Penny Marquette, the Mint** (Flamingo Court motel, room 9). A retired bank teller who washes
  marked bills and grades your counting.
- **Madame Coral, Coral & Co. Antiques** (Isla Dorada). Jewelry, gold, bonds, the odd painting.
  Rank 6 and a dress code (Drip 40).
- **Skipper Moss** (Saltwater Keys bait shack). Rival product, wholesale, at night, by boat. Best
  price, worst hours.

### 15.4 Three ways to clean money

One bar and one decision each; no spreadsheets.

- **Fronts** (§9): cheap and slow, capped per day, audit risk past the cap.
- **Wires**: through **Sy Pinkerton's "client trust account"** from Rung 2, later offshore through
  the **Accountant** crew role. Dirty becomes clean in one move for a 22 % fee (down to 12 % with the
  Accountant's stars and Sy's goodwill), up to a per-wire limit set by trust, landing next morning.
  At Notoriety ≥ 65 a wire can be **flagged**: frozen for two days, then recovered through Sy for a
  fee. Never lost.
- **Cooling** marked bills: patience instead of a cut, while a raid could find them.

**Why clean money matters.** Cars at Bayline Motors, Dex's premium parts, properties, fronts and
boutique fashion take clean money. The street takes either: Juno's guns, Lalo's parts, motel rooms,
bribes, wages, supplies. Legit sellers accept up to $2,000 in dirty cash per purchase (A19).

### 15.5 Spending: cars, upgrades, looks

- **Bayline Motors** (Crown Point): the ten land vehicles, test drives from the lot; boats at the
  Isla Dorada marina. Owned cars park in property garages and come when called from the phone.
- **Dex's Wrench & Wax**: engine, brakes, tires and suspension in three tiers; **armor plating** and
  **run-flat tires**; a bigger **Flow tank**; paint, wheels, plates; **respray** (clears a hot car,
  and pulling in out of sight ends a pursuit at Heat ≤ 3); **stash compartments** (the Go-Bag
  survives a bust).
- **Looks**: **Drip Tide** (Deco Row), **Thrift Tide** (Palmetto), **Maison Isla** (Isla Dorada) and
  **Fadez** barbershop. Outfits, hats, shades, chains, watches. **Drip** (0–100) lifts tips and opens
  dress-coded doors (Madame Coral, the Yacht Club). **Masks** (bandana, ski mask, the gator head,
  the flamingo head) keep a crime off your record (A20).

### 15.6 Stickups

1. **Case it** (optional): through the window the HUD reads the clerk's temperament (calm, nervous,
   brave), the customers inside, and any camera.
2. **Draw** inside. Everyone reacts at once: customers drop and cover, the clerk freezes.
3. **Intimidate**: aim at the clerk and bark (Interact) to fill a **Nerve** meter. A calm clerk
   empties the register into a bag in 3–6 s; a nervous one fumbles and drops bills to scoop up; a
   brave one stalls, then reaches under the counter. That reach is **telegraphed** (eyes down, hand
   moving, a two-beat sting) so you can bark, disarm with a shot (stylized), or walk.
4. **Witnesses**: anyone who slips out, or sees through the glass, can **call 911** (phone up, 5 s).
   Stop them with a bark or let the response come faster. Some go live on their phones instead
   ("bodega robbery happening RIGHT NOW 😱").
5. **Leave**: Street Heat 2 at the door (1 if nobody called). Police dispatch to the store and the
   escape is a pursuit (§15.8).

$250–$1,200 dirty, sometimes a dye pack (marked bills). Stores **remember**: hit again within a few
days, the clerk has a bat, then a guard. Friends' stores refuse (A21).

### 15.7 Jobs and heists

- **Contracts** arrive by text (fences, Lalo's boost lists, the Tipster, crew) with a pin, an
  estimate, a heat rating and **mutators** (rain, a night window, extra guards, a VIP on site, a
  rival crew on the same job). Ten templates: stickup, rip-off, boost, burglary, truck hijack, stash
  raid, armored car, smash-and-grab, heist, escort. Never the same template twice in a row.
- **Heists** (Rung 4): **Scope** with the phone camera (cameras, guards, vault and exits become map
  notes) → **Prep** (two of: getaway car stash, gear, an inside badge, uniforms, a boat) → **Crew**
  (Driver, Hacker, Muscle: each takes a cut and changes the plan) → **Approach** (Quiet: disguises
  and the badge; Loud: takeover, crowd control, shootout; Clever: one bespoke trick per heist) →
  **Execute** → **Getaway** → **Split**. Every stage checkpoints; a failed heist keeps its prep.
- **First Pelican Savings** is the flagship; *Container Night* and the Yacht Club gala are the story
  heists (§11, missions 9 and 10 become heist set-pieces).

### 15.8 The police and the reactive street

The cops are the opponent you meet most, so they get the most care.

- **Crimes need witnesses.** Cops, cameras and civilians see; an unseen crime brings no heat. A
  witness reports after a short delay, and the 911 call can be stopped. Masks and a car swap break
  identification.
- **Street Heat 1–5** (§8), with a clear search circle once line of sight breaks.
- **Escalation of force.** Police try to **arrest** first: unarmed and not fighting, you hear
  "Hands where I can see them", tasers come out, cuffs follow. You can comply (a cheaper bust) or
  run. Draw on them or shoot and they answer with force, call backup and climb the heat ladder.
- **Cop AI** takes cover, flanks in pairs, suppresses, falls back when hurt, sets perimeters,
  searches the last known position, and talks: subtitled radio ("Suspect on foot, northbound on
  Flamingo, wearing a gator head").
- **Fair.** First shots go wide (accuracy ramps with time on target); every attack is telegraphed
  (a glint and a click before a cop fires); aim assist; body armor from Juno; health regenerates to
  half out of combat; Busted and Wasted are soft (§8).
- **Civilians** flee gunfire, cower, call 911, or film; drivers bail out of their cars; a few are
  brave (security guards, and on *Sweaty* the odd off-duty cop).
- **Difficulty.** *Chill* cops escalate slowly and miss more; *Sweaty* cops flank harder and call
  the helicopter sooner.

### 15.9 Weapons

From **Juno's Frozen Treats**, an ice-cream truck with a very particular freezer, on a schedule the
phone forecasts. **Ofelia's .38** (revolver, found in the bait freezer: the first piece), **Palm
Nine** (pistol), **Buzzsaw** (compact SMG), **Gulf Pump** (shotgun), **Marsh Carbine** (rifle) and
the **Slugger** (bat), plus fists, body armor and ammo. Stylized: no blood; hit reactions and
knockdowns; people "go down" (§20).

### 15.10 How it fits

Crews take contracts you would rather not run (delegation, Fun Law 4). Fronts and wires feed the
Bank app. Notoriety from jobs drives raids. Rivals hit back when you hit them (ambushes, turf
pushes). XP and Rank come from all of it, so a player who never grows a plant and a player who
never fires a shot both climb.

### 15.11 Build order

| Milestone | Come-up content |
|---|---|
| **M4 Open city** | pedestrians and traffic that react; police response, pursuit and search (Heat 1–5); combat core (aim, fire, cover, melee, hit reactions; .38, Palm Nine, Slugger); **stickups** end to end; Benny's pawn and Lalo's chop shop; boosting |
| **M5 Empire systems** | loot kinds, all fences, the Mint, wires, cooling; burglary, hijacks, rip-offs, stash raids, armored cars, smash-and-grab; Bayline Motors, Dex's mod shop, wardrobe and masks; the remaining weapons; contracts with mutators |
| **M6 Story and content** | the heist framework and First Pelican Savings; *Container Night* and the Yacht Club gala as heists; crews running contracts |

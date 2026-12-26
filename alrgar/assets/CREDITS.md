# Asset credits

Everything here is free to use, also commercially. Pictures and people need no attribution and are credited anyway. **Three recordings (rain, thunder, surf) are CC BY 4.0: their credit must stay visible in the game** (it is in the menu, under the controls).

## Textures (`assets/tex`)

Built from photo scans by `tools/make_textures.py` (materials) and `tools/make_foliage.py` (leaves). The scans are recoloured, blended and made tileable for Alrgar; no original file is redistributed as it was.

| Our file | Made from | Licence |
| --- | --- | --- |
| grass | Poly Haven `leafy_grass` | CC0 1.0 |
| duff | Poly Haven `forrest_ground_03`, `forrest_ground_01`, `aerial_grass_rock` | CC0 1.0 |
| gravel | Poly Haven `rocky_trail` | CC0 1.0 |
| sand | Poly Haven `coast_sand_01` | CC0 1.0 |
| asphalt | ambientCG `Concrete034`, recoloured | CC0 1.0 |
| concrete (sidewalks) | Poly Haven `concrete_floor_01`, `aerial_grass_rock` | CC0 1.0 |
| cement | Poly Haven `plaster_grey_04`, ambientCG `Concrete028` | CC0 1.0 |
| siding, shingle, wood | Poly Haven `brown_planks_04` | CC0 1.0 |
| brick | ambientCG `Bricks051` | CC0 1.0 |
| roof | drawn in code, grain from Poly Haven `concrete_floor_01`, moss from `aerial_grass_rock` | CC0 1.0 |
| bark, barkmoss | Poly Haven `bark_brown_02`, `aerial_grass_rock` | CC0 1.0 |
| rock | Poly Haven `mossy_rock` | CC0 1.0 |
| deck (pier planks) | Poly Haven `wood_floor_deck` | CC0 1.0 |
| iron, rust (sheet iron, rusted plate) | drawn in code | our own |
| wear (cracks, tar, stains) | drawn in code | ours |
| fir | twig cards of Poly Haven `fir_tree_01` (Rob Tuytel, Rico Cilliers) | CC0 1.0 |
| maple | ambientCG `LeafSet010`, recoloured for late October | CC0 1.0 |
| under (fern, grass, salal, weeds) | salal leaves from ambientCG `LeafSet003`; the rest is drawn in code | CC0 1.0 / ours |
| bush (garden shrubs) | leaves from ambientCG `LeafSet003`, recoloured; twigs and flower heads are drawn in code | CC0 1.0 / ours |

Sources: <https://polyhaven.com> and <https://ambientcg.com>. Thank you.

## How the scans were fetched

The cloud workspace cannot reach polyhaven.com or ambientcg.com, so the same CC0 files were taken from npm packages that carry them. To rebuild the textures, unpack each package into the named folder and run the two scripts with that folder's parent as `PACKS_DIR`:

| Folder | npm package |
| --- | --- |
| `env/` | `aframe-enviropacks` 0.10.0 |
| `mav/` | `com.mavrodiev.asset-library` 1.4.0 |
| `kac/` | the package that carries `skill/assets/polyhaven` (only `concrete_floor_01` is used) |
| `wtrees/` | `webgpu-trees` 0.5.4 (only its photo-scanned twigs and leaves, never the generated ones) |

## Rooms behind the windows (`assets/rooms/`)

Every shop and house interior is our own scene (`tools/rooms/`), rendered by `tools/make_rooms.py`. The furniture and finishes in them are **CC0 1.0**:

- Furniture by Poly Haven's artists: James Ray Cock (`dining_chair_02`, `ceramic_vase_01`, `potted_plant_04`, `wooden_display_shelves_01`, `side_table_01`, `side_table_tall_01`), Kirill Sannikov (`ArmChair_01`, `sofa_02`), Ulan Cabanilla (`round_wooden_table_02`, `coffee_table_round_01`), Rico Cilliers (`brass_vase_01`, `potted_plant_01`), Patrik Pangerl (`modern_wooden_cabinet`), Kuutti Siitonen (`mid_century_lounge_chair`), Ethan Place (`SchoolChair_01`), John Malcolm (`book_encyclopedia_set_01`), Serhii Khromov (`throw_pillows_01`), Fran Calvente (`sofa_03`), Amin (`modern_coffee_table_01`). Taken from the npm package `fitout-assets`, which repackages the same CC0 files
- Floors, walls and cloth: Poly Haven `rectangular_parquet`, `old_linoleum_flooring_01`, `floor_tiles_08`; ambientCG `Carpet011`, `PaintedPlaster004`, `Bricks060`, `OfficeCeiling001`, `Wood048`, `Fabric031`, `Concrete034`, `Marble012`, `Tiles132A`

## People (`assets/people/`)

Built by `tools/make_people.py` from the **MakeHuman** data set: the base body, its body and face shapes, skins, eyes, eyebrows, clothes, shoes and hair. All of it is **CC0 1.0**.

- Base mesh, shapes, skins and the "MakeHuman system assets": the MakeHuman team (Data Collection AB, Joel Palmius, Jonas Hauquier and contributors), makehumancommunity.org
- Community pieces used: double-breasted suits and bob haircuts by Margaret Toigo; long hair by culturalibre; hair bun by RehmanPolanski
- Taken from the npm package `ara3d-data` 1.4.0, which repackages the same CC0 files

`bodies.bin` holds 16 dressed townspeople at three levels of detail; `atlas.webp` is their shared texture. Flannel, wool, rubber, hems and stubble were painted by the script. Walk and jog cycles are hand-written joint curves.

## Voices (`assets/voice/`)

Everybody on the radio, and Gus on the tape, is spoken by **Kokoro-82M v1.0** (<https://huggingface.co/hexgrad/Kokoro-82M>, Apache License 2.0), an open speech model, from our own script (`src/09ab_radio_script.js`) with `tools/make_voices.py`, which also makes them sound like a studio, a telephone or a tape. No real person's voice was copied. The jingle is sung by the same model, moved onto notes with the WORLD vocoder (`tools/make_jingle.py`). All songs on the radio are our own and are played by code (`src/09aa_radio_music.js`).

## Sounds (`assets/snd/`)

Cut, cleaned, levelled and turned into loops by `tools/make_sounds.py`; every change we made is in that script. Nobody recorded these for Alrgar and no one listed here endorses it.

| Our file | Recording | By | Licence |
| --- | --- | --- | --- |
| rain | <https://freesound.org/people/alex36917/sounds/524605/> | Alex (alex36917) | **CC BY 4.0** |
| thunder | <https://freesound.org/people/digifishmusic/sounds/41739/> | Digifish Music | **CC BY 4.0** |
| surf | <https://freesound.org/people/Luftrum/sounds/48412/> | Luftrum | **CC BY 4.0** |
| wind | <https://freesound.org/people/felix.blume/sounds/217506/> | Felix Blume | CC0 1.0 |
| gutter | <https://freesound.org/people/gluckose/sounds/333987/> | Gluckose | CC0 1.0 |
| birds | <https://freesound.org/people/kvgarlic/sounds/156826/> | Kevin Garlic | CC0 1.0 |
| crickets | <https://soundbible.com/2083-Crickets-Chirping-At-Night.html> | Lisa Redfern | public domain |
| diner | <https://soundbible.com/1664-Restaurant-Ambiance.html> | stephan | public domain |
| crow | <https://freesound.org/people/davidworksonline/sounds/54973/> | davidworksonline | CC0 1.0 |
| unease | <https://freesound.org/people/kaligari/sounds/35392/> | kaligari | CC0 1.0 |

The recordings were taken from two Ubuntu packages that carry them with their licences: `blanket` 0.8.0-2 (rain to diner) and `sonic-pi-samples` (crow, unease). Footsteps, cars, dogs, owl, gulls, wings, bells, the foghorn, the phone and the neon are made in code (`src/09_audio.js`) and are ours.

## Fonts

Loaded from `@fontsource` on jsDelivr, not packed. All free under the SIL Open Font License or the Apache License 2.0: Yellowtail, Bebas Neue, Rye, EB Garamond, Reenie Beanie (Wade's handwriting), La Belle Aurore (Gus's).

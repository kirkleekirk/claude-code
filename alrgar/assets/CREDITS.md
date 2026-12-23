# Asset credits

Everything here is free to use, also commercially, and needs no attribution. It is credited anyway.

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

Sources: <https://polyhaven.com> and <https://ambientcg.com>. Thank you.

## How the scans were fetched

The cloud workspace cannot reach polyhaven.com or ambientcg.com, so the same CC0 files were taken from npm packages that carry them. To rebuild the textures, unpack each package into the named folder and run the two scripts with that folder's parent as `PACKS_DIR`:

| Folder | npm package |
| --- | --- |
| `env/` | `aframe-enviropacks` 0.10.0 |
| `mav/` | `com.mavrodiev.asset-library` 1.4.0 |
| `kac/` | the package that carries `skill/assets/polyhaven` (only `concrete_floor_01` is used) |
| `wtrees/` | `webgpu-trees` 0.5.4 (only its photo-scanned twigs and leaves, never the generated ones) |

## People (`assets/people/`)

Built by `tools/make_people.py` from the **MakeHuman** data set: the base body, its body and face shapes, skins, eyes, eyebrows, clothes, shoes and hair. All of it is **CC0 1.0**.

- Base mesh, shapes, skins and the "MakeHuman system assets": the MakeHuman team (Data Collection AB, Joel Palmius, Jonas Hauquier and contributors), makehumancommunity.org
- Community pieces used: double-breasted suits and bob haircuts by Margaret Toigo; long hair by culturalibre; hair bun by RehmanPolanski
- Taken from the npm package `ara3d-data` 1.4.0, which repackages the same CC0 files

`bodies.bin` holds 16 dressed townspeople at three levels of detail; `atlas.webp` is their shared texture. Flannel, wool, rubber, hems and stubble were painted by the script. Walk and jog cycles are hand-written joint curves.

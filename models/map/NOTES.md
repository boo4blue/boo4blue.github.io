# Map models — STATUS

Version 1 + set 2 (2026-12-20). 513 + 500 = 1,013 low-poly cartoon models for any kind of map, built
from Python scripts in Blender, packed per category for three.js.

## What is here

| Path | What |
|---|---|
| `packs/<category>.glb` | 14 category packs (21 MB total). Each top-level node is one model, named by its id. |
| `map_index.json` | Every model: id, name, category, tags, pack, pivot, triangles, size, bounds, palette roles, collider hint. Also the palette, grid sizes and pack list. |
| `map_models.blend` | Blender source: one collection per category, models laid out in rows. |
| `web/map_models.js` | three.js loader: load packs on demand, place, snap, instance, recolor, collider hints. |
| `web/viewer.html` | Browser viewer and quick map builder (needs a local web server, see below). |
| `web/check_map_models.mjs` | Headless three.js test of every model; last result in `web/check_report.json`. |
| `renders/sheet_<category>.png` | Contact sheet per category (name and triangle count under each model). |
| `renders/thumbs/<id>.png` | 320 px thumbnail per model. |
| `renders/overview.png` | 56 models, four from each category, on one sheet. |
| `scripts/` | Everything that builds the models (see Architecture). |
| `map_models_v1.zip` | All of the above in one download. |
| `build_problems.json` | Problems the build found (empty = none). |

## Categories

| Category | Pack | Models | MB | Triangles |
|---|---|---|---|---|
| Trees | `trees` | 32 | 1.69 | 280–2158 |
| Bushes, flowers, grass, mushrooms | `plants` | 36 | 1.58 | 126–1600 |
| Rocks, cliffs, crystals, logs | `rocks` | 32 | 0.74 | 24–1068 |
| Ground tiles, paths, roads, water, slopes | `terrain` | 32 | 1.17 | 24–4664 |
| Modular walls, floors, roofs, doors, windows, stairs | `building` | 57 | 1.85 | 44–2148 |
| City and street props | `street` | 42 | 1.19 | 68–980 |
| Furniture and home items | `interior` | 50 | 1.5 | 68–1992 |
| Whole buildings | `houses` | 12 | 2.48 | 476–8812 |
| Medieval and fantasy props | `medieval` | 40 | 1.88 | 108–3540 |
| Sci-fi props | `scifi` | 35 | 1.17 | 176–1588 |
| Industrial and military props | `industrial` | 36 | 1.56 | 68–2332 |
| Farm and camping props | `farm_camp` | 30 | 1.17 | 96–3312 |
| Vehicles | `vehicles` | 24 | 2.55 | 244–4516 |
| Small pickup items | `items` | 55 | 0.81 | 32–884 |

## Conventions (intentional — do not "fix" back to defaults)

- **Units:** meters, real-world scale matching the base character (~1.8 m man).
- **Axes:** in the GLB and three.js, +Y is up and the model's **front faces +Z**
  (same as the characters). In Blender it is Z up, front facing -Y.
  Vehicles are built nose-forward along +X in the scripts, then turned.
- **Pivot `base`:** origin at the bottom center of the model's bounding box, so
  `position.y = 0` stands it on the ground.
- **Pivot `keep`:** modular and wall-mounted pieces keep their build origin so
  they snap: walls run along X from -1 to +1 with the outer face at the origin
  line, roofs/awnings/wall lamps/paintings hang from the wall at the origin
  (they reach below y = 0 on purpose).
- **Grid:** buildings on a 2 m grid, 3 m storeys, 0.2 m walls, doors 1.1 × 2.25 m,
  windows 0.9 × 1.1 m at 0.95 m sill. Terrain tiles are 4 × 4 m with the top at 0.3 m.
  `SNAP` in `map_models.js` holds these.
- **Colors:** one shared material per palette role (`M_wood`, `M_roof`,
  `M_metal`, ...; 75 roles in `map_index.json` → `palette`). The vertex colors
  hold a baked shade (soft ambient occlusion), multiplied by the role color.
  So recoloring a role keeps the shading. Glass and water are see-through;
  `glow_*`, `fire`, `lava`, `crystal` are emissive.
- **No textures:** flat colors plus baked shade only, to keep the cartoon look and small files.
- **Collider hints** in the index use three.js coordinates relative to the
  model origin: `box` (center, size), `cylinder` (center, radius, height),
  `sphere` (trees get a thin cylinder around the trunk only, so the crown does not block),
  `mesh` (use the mesh itself, for terrain/roads/stairs) or `none` (grass, flowers).
- **Polycount limits:** 12–5,000 triangles per model, up to 15,000 for houses/buildings
  (`config.py`). The build reports anything outside these.

## Using it in three.js

```js
import { MapModels } from './web/map_models.js';
const lib = await MapModels.load('./map_index.json');           // packs load on demand
scene.add(await lib.create('house_cottage', { position: [8, 0, 4], rotationY: 90, snap: 'building' }));
scene.add(await lib.instanced('grass_tuft', spots.map(p => ({ position: p, rotationY: Math.random() * 360 }))));
lib.recolor(myCar, 'red', '#2a9df4');      // this one copy
lib.setPaletteColor('roof', '#4a6fa5');    // every roof everywhere
lib.list({ category: 'trees', tag: 'winter' });
lib.colliderHint('tree_pine');
```

Viewer: from the `map-models` folder run `python3 -m http.server 8000` and open
`http://localhost:8000/web/viewer.html` (three.js comes from unpkg).
"Mode: build a map" lets you click to place models on the grid; R turns 90°.

## Checks done

- `node web/check_map_models.mjs map_index.json` (needs `npm install three`):
  all 513 models load from their packs; size and triangle count match the index;
  every base-pivot model stands on y = 0 and is centered; every material is a
  palette role; shade colors and normals present; snapped/turned/moved placement
  lands in the right spot; per-copy recolor does not leak; palette recolor
  reaches new copies; instancing works. Result: 0 problems.
- Khronos glTF validator: 0 errors, 0 warnings on all 14 packs.
- Every category was rendered and looked over; fixes made for floating or
  hidden parts, coplanar faces and wrong angles (see REJECTED.md).

## Architecture (one system per file)

| File | Job |
|---|---|
| `scripts/config.py` | All tuning numbers: grid, bevels, segments, shade (AO) strength, triangle limits, palette, render settings. |
| `scripts/kit.py` | `Builder`: procedural mesh primitives (box, cyl, sphere, lathe, prism, tube, ribbon, torus, rock, slab, heightfield, merge, rotate). Parts tracked by an int `pid` layer. |
| `scripts/materials.py` | Palette materials (role color × "Shade" vertex color). |
| `scripts/mesher.py` | Finish a Builder into an object: weld, pivot, box UVs, baked shade, smooth by angle. |
| `scripts/registry.py` | Model list and categories; `add(id, name, category, fn, tags, collider, pivot, **params)`. |
| `scripts/gen_*.py` | One file per category, each model is a function plus an `add(...)` line. |
| `scripts/build.py` | Builds everything: packs, `.blend`, index, problem report. |
| `scripts/render.py` | Thumbnails and contact sheets. |

## Rebuild

```sh
uv venv -p 3.13 /opt/bvenv && uv pip install --python /opt/bvenv/bin/python bpy==5.3.1 numpy pillow scipy
cd scripts
/opt/bvenv/bin/python build.py ..                         # packs, .blend, index
/opt/bvenv/bin/python render.py ../renders/thumbs ../renders/sheet_trees.png cat:trees
```

To add a model: write a function in the right `gen_*.py` that returns a
`Builder` (front toward -Y in Blender, ground at z = 0), then `add(...)` it.

## Known rough spots

- Ambulance side stripe is thin; SUV/van/sedan share one body style.
- Kayak and folding camp chair are simple.
- Treasure pile coins sit mostly inside the gold mound.
- The viewer page was syntax-checked but not opened in a browser here (no browser
  in this environment); the loader it uses passed the full headless test.
- Houses are whole closed buildings (no interiors); use the modular pieces for walk-in buildings.
- Gravestone includes a dirt plot slab, so it is wider than the stone.

---

# Set 2 (2026-12-20)

500 more models in 17 new packs, same style, scale, axes, pivots, collider hints
and palette as set 1. No set 1 file was replaced: only `map_index.json` (now both
sets, 1,013 models, 31 packs), `web/viewer.html` (town pack snaps like buildings)
and the set 1 scripts `config.py`, `registry.py`, `build.py` were extended.
Originals of everything changed are in `backup_v1/`.

| Path | What |
|---|---|
| `packs/set2/<category>.glb` | 17 new packs (39 MB). |
| `map_index.json` | Both sets merged; each model has a `set` field (1 or 2); `sets` summary. |
| `map_index_set2.json` | Set 2 alone. |
| `map_models_set2.blend` | Blender source for set 2. |
| `renders/set2/sheet_<category>.png`, `renders/set2/overview.png` | Contact sheets and a 68-model overview. |
| `renders/thumbs/<id>.png` | Thumbnails for set 2 added beside set 1's (1,013 total). |
| `build_problems_set2.json` | Empty = no problems. |
| `map_models_set2.zip` | Set 2 download (packs, both indexes, .blend, web, renders, scripts, notes). |

| Category | Pack | Models | MB | Triangles |
|---|---|---|---|---|
| beach | packs/set2/beach.glb | 30 | 1.9 | 32-3408 |
| harbor | packs/set2/harbor.glb | 24 | 1.8 | 338-2308 |
| winter | packs/set2/winter.glb | 30 | 1.3 | 108-2300 |
| desert | packs/set2/desert.glb | 30 | 3.2 | 288-4372 |
| sports | packs/set2/sports.glb | 32 | 1.6 | 200-1924 |
| market | packs/set2/market.glb | 30 | 3.8 | 192-3488 |
| signs_lights | packs/set2/signs_lights.glb | 32 | 1.0 | 120-1420 |
| room_living | packs/set2/room_living.glb | 32 | 2.3 | 420-2932 |
| room_kitchen | packs/set2/room_kitchen.glb | 32 | 1.6 | 300-1412 |
| room_office | packs/set2/room_office.glb | 30 | 1.9 | 198-4996 |
| garden | packs/set2/garden.glb | 30 | 1.4 | 152-1384 |
| spooky | packs/set2/spooky.glb | 32 | 1.7 | 164-2412 |
| vehicles2 | packs/set2/vehicles2.glb | 30 | 4.9 | 882-4948 |
| nature2 | packs/set2/nature2.glb | 30 | 2.4 | 360-3480 |
| town | packs/set2/town.glb | 22 | 6.9 | 888-13592 |
| fantasy2 | packs/set2/fantasy2.glb | 30 | 1.4 | 120-1604 |
| animals | packs/set2/animals.glb | 24 | 1.3 | 236-1918 |

Triangle limit: 5,000 per prop, 15,000 for `houses`, `building` and `town`
(`BUILDING_CATS` in `config.py`). New palette roles: glow_purple, glow_pink, coral,
fur_brown, fur_light, chrome (81 roles total).

New scripts: `gen2_*.py` (one per set 2 pack), `kit2.py` (extra helpers: solid_poly,
canopy, wheel, legs4, fruit_pile), `build2.py` (builds set 2 only, `cat:<name>` or ids
to build part), `render2.py`, `merge_index.py`, `SET2_GUIDE.md`, `set1_models.txt`
(set 1 ids, to avoid repeats). New collider kind `pole`.

**One-shot pipeline:** `bash scripts/finish_set2.sh` runs build → index merge →
renders → three.js check → glTF validator → zip. Each step skips itself when its
output is newer than its inputs, so it can be re-run after an interruption.
One step: `bash scripts/finish_set2.sh check`.

## Set 2 checks

- Headless three.js check (`web/check_map_models.mjs`) on all 1,013 models in 31
  packs: 0 problems.
- Khronos glTF validator on all 31 packs: 0 errors, 0 warnings.
- Every set 2 sheet was rendered and looked over.

## Set 2 rough spots

- Town buildings are closed shells like set 1 houses (no interiors).
- A few small props are simple: dock cleat rope, the gull on the channel marker,
  anchor chain links float slightly apart.
- Mangrove and swamp cypress trees are simple shapes; horse head is boxy.
- Forge fire and the third dragon egg are partly hidden from the front.
- Bathroom mirror cabinet is a wall piece but has small feet showing.
- The viewer still has not been opened in a real browser here (no browser in this
  environment); the loader passed the full headless test on all 1,013 models.
- Building set 2 paused twice when the plan's 5-hour usage limit ran out
  (15:33 to 18:03 and 18:15 to 23:03 UTC); nothing was lost.

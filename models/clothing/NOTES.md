# Clothing library: STATUS

Clothes for the base character (../base_character.*), built by scripts. Goal: every
garment type on Blaze's list (source_list.txt, about 700 names) as painted, rigged
items in one library for three.js. Built in batches; see "Batches" below.

## Files

| File | What it is |
|---|---|
| `clothing_library.glb` | The full library for three.js in one file (177 MB): base character + every garment (hidden at load), looks as KHR_materials_variants |
| `clothing_core.glb` | Split files: the base character only (armature, body, hair), 1.2 MB |
| `packs/<pack>.glb` | Split files: one category of clothes each (tops, bottoms, shoes, headwear, outerwear, formal, underwear_sleep_swim, accessories, work_sport_traditional), 6-36 MB |
| `clothing_index.json` | Split files: which pack holds each item, with slot, hidden patches, lift, hair mode and looks |
| `clothing_library.blend` | Editable source of the same (textures packed) |
| `catalog.json` | Every item (slot, layer, triangles, looks, hidden body patches, lift, hair) and every name on the list mapped to item + look (or "planned") |
| `web/clothing.js` | three.js helper: `Wardrobe.load()`, `createCharacter()`, `equip(id, look)`, `unequip(id)`, `setLook()` |
| `web/viewer.html` | Try-on viewer (serve the clothing folder, open web/viewer.html) |
| `web/check_three.mjs` | Headless node check (load, equip, looks, hiding, pose) |
| `web/check_split.mjs` | Same check for the split files: every look from every pack |
| `web/cloth_motion.js` | Long skirts (coats, robes, kimono, kilts, capes): leg capsules push the cloth out of the legs in the vertex shader, and a spring swings the hem. Used by clothing.js |
| `web/check_cloth.mjs` | Headless check of cloth_motion.js (same push on the CPU: squat and stride poke-through, swing lag) and belt hiding |
| `textures/detail/` | One small tileable normal map per weave (denim, knit, wool...), shared by every material for close-ups |
| `v1/` | Backup of the whole first version (files, scripts, renders) before the v2 fit pass |
| `textures/` | Painted textures, one JPEG per item look (`<item>__<look>.jpg`) |
| `renders/<batch>/` | Try-ons, every look, outfit movement tests, `qc_<batch>.json` |
| `scripts/` | Everything that builds the library (see below) |
| `source_list.txt` | Blaze's list, copied as given |

## How it works (scripts/)

- `config.py`: every tuning number (slots, layer ease, hiding bands, texture sizes, sole height).
- `bodyref.py` reads the base character; `shapes.py` cuts (hems, sleeves, necklines, armholes, collars);
  `fit.py` wraps cloth at an ease off the skin (distance field), limb tubes for looser cuts, drape smoothing;
  `garment.py` runs the pipeline: shape -> trim to the triangle budget (openings protected) -> hems -> UVs
  (`uvs.py`) -> weights (`skinning.py`) -> painted looks (`paint.py` bakes 3D maps, `fabrics.py` weaves and
  patterns, `details.py` stitching/pockets/buttons/zips/prints, `graphics.py` original prints).
- Families: `tops.py` (tees, tanks, polos, sweaters, hoodies, shirts), `bottoms.py` (pants, shorts, thong cut),
  `shoes.py` (shoes, boots, sandals, socks), `headwear.py` + `hats.py` (caps, brimmed hats, beanies, balaclava,
  turban, bandana), `jackets.py` (jackets, puffers, vests), `coats.py` (long coats, robes, capes, skirts/kilts
  lofted around both legs), `onepiece.py` (overalls, coveralls, lederhosen, wetsuits, bodysuits),
  `neckwear.py` (ties, bow ties), `accessories.py` (belts, braces, scarves, gloves, watches, glasses, bags,
  pins, cufflinks). Items per batch in `items_batchN.py`; `names.py` also defines outfit sets (suits, uniforms,
  pajama sets, track suit, hanbok, shalwar kameez, scrubs).
- `cloth_proxy.py`: hidden `LegProxy` (4 tapered capsules on thighs and shins) + a `LegPush` Shrinkwrap on every
  swing garment, so renders keep the skirt outside the legs; writes the capsules + swing settings to the catalog
  and index (`cloth`) for three.js. `fabric_detail.py`: the weave normal tiles (KHR_texture_transform).
- `merge_builds.py`: merges garments built in parallel library copies back into one library (see below).
- `hiding.py`: body split into ~117 patches (bone, band, side); each item lists the patches it fully covers.
- `build.py batchN` -> library .blend + build/items.json. `render_batch.py batchN` -> renders.
  `export.py` -> full GLB + catalog (`names.py` maps list names to items); then `export_packs.py` -> core +
  packs + index, and adds each item's `pack` and a `files` list to the catalog (run it after export.py).
- Faster full rebuild: copy the library to 4 folders, run `build.py` for different batches in each with
  `CLOTH_DIR_OVERRIDE=<folder>`, then `merge_builds.py <target> <folder>:batchA,batchB ...`.
- Environment: Blender as the `bpy` module (`uv venv -p 3.13 /opt/bvenv && uv pip install --python
  /opt/bvenv/bin/python bpy==5.3.1 numpy pillow scikit-image scipy`).

## Using it in three.js

```js
import { Wardrobe } from './clothing.js';
const wardrobe = await Wardrobe.load('clothing_library.glb', 'catalog.json');
const guy = wardrobe.createCharacter();      // scene graph in guy.root
scene.add(guy.root);
await guy.equip('tee_crew', 'navy');
await guy.equip('jeans_straight', 'mid_wash');
```
Split files (a game loads only the packs it uses; equip() loads a missing pack by itself):
```js
const wardrobe = await Wardrobe.loadSplit('clothing_index.json');   // loads clothing_core.glb
await wardrobe.loadPack('tops');                                    // optional preload
const guy = wardrobe.createCharacter();
await guy.equip('tee_crew', 'navy');
```
- Pack garments are bound to each character's own bones on first use; at rest they sit exactly where the
  full library puts them. Textures in the packs are the same JPEGs as in the full file (no quality change).
- Slots: one item per slot; an item can fill several (catalog `occupies`).
- Body hiding: the Body has a `_patch` vertex attribute; `refresh()` removes body triangles under worn items.
- Hats turn on the Hair's `hat` morph (locks pressed under the crown).
- Shoes have `lift` (0.017 m): the model is raised so soles stand on the floor.
- Bones keep Mixamo names (three.js removes the colon: `mixamorigHips`).
- Call `guy.update(dt)` every frame after the animation mixer: long coats, robes, kimono, kilts and capes
  (catalog/index items with `swing`) get pushed out of the legs and swing. The push and swing settings are in
  the catalog/index `cloth` section (from config: SWING_*, CLOTH_*). Each character gets its own copy of a
  swinging garment's material.
- Belts (slot `waist`) are hidden, not removed, while a top with `covers_waist` is worn. All shirts and tops
  hang loose over the waist, so a belt shows only with no top (or a cape/tailcoat).

## Intentional quirks (do not "fix")

- Garments are double-sided (inside of sleeves/necks is visible) and have a turned-in hem strip at every opening.
- Body triangles are removed only when a whole patch is covered; skin near hems stays (cloth sits over it).
- Loose cuts are skinned, no cloth simulation. Trouser and one-piece legs are weighted per leg tube below the
  crotch (skinning.split_legs), so a wide stride no longer webs between the legs. Long skirts use the leg
  capsule push (Blender: Shrinkwrap; three.js: cloth_motion.js), not a simulation.
- The front of a long skirt follows the thighs, then the shins (coats.py weight_override); the back keeps the
  hips/legs mix so it hangs behind him.
- Hair under hats is a morph target, not a separate hair mesh.
- Variant (look) names in the GLB are `<item>:<look>`; export.py cleans names Blender mangles.
- Hair `hat` morph presses locks from z 1.45 up (HAT_PRESS_FROM); hat bands are widened where locks stick out.
  Balaclava uses hair mode `hide` (Hair object hidden) instead of the morph.
- Skirts, kilts, robes and long coats: the torso shell stops at SKIRT_TOP_Z and the skirt is lofted around both
  legs; weights blend hips -> upper legs but keep SKIRT_HIPS_KEEP on the hips. Legs are never hidden under
  them (`hide_keep`), because the gap between the legs opens in a stride.
- Tailcoat / morning coat / cape fronts are cut with an implicit cut, not by deleting faces.
- Carried bags and cases are weighted rigidly to the hand (`carry_bone`) and modelled hanging from the grip.
- Back prints are painted from the back view (not mirrored).
- Suit jackets, blazers, tuxedos, tail/morning coats and the lab coat have a real open V front (implicit cut,
  LAPEL_V_TOP_W/Z) so the shirt and tie show; lapels are painted along it.
- painted_light is cached per item while painting looks (big speed-up; same result).

## Batches

All 472 names on the list are built (catalog `summary`: 472/472, 331 items, 1,327 looks). Several list names
share one item with a different look (e.g. "Tuxedo shirt" = dress shirt, white). 31 names are sets of items
(catalog `names[].set`): suits, uniforms, pajama sets, track suit, hanbok, shalwar kameez, scrubs.

| Batch | Contents | Items |
|---|---|---|
| 1 | Tees, hoodies, jeans, shorts, sneakers, baseball cap | 15 |
| 2 | Long pants (all jean fits, cargo, chinos, dress, joggers, sweats, track, work, snow, leather, harem...) | see catalog |
| 3 | Shorts | |
| 4 | Knit tops: henley, polo, rugby, tanks, thermal, turtleneck, sweaters, cardigan, sweatshirt, fleece, jerseys | |
| 5 | Collared shirts: button-up, dress, oxford, flannel, Hawaiian, denim, linen, work, western | |
| 6 | Shoes, boots, sandals, slippers, socks | 33 |
| 7 | Hats: caps, beanies, ushanka, balaclava, turban, bandana, fedora, trilby, panama, cowboy, bucket, bowler, top hat, flat cap, beret, visor | 27 |
| 8 | Jackets: denim, moto, bomber, varsity, harrington, puffers, windbreaker, anorak, shells, fleece | 22 |
| 9 | Coats: trench, overcoat, peacoat, duffle, parka, raincoat, shearling, fur, cape, cloak, poncho | 16 |
| 10 | Vests, suit jackets, blazer, tuxedo, smoking jacket, tailcoat, morning coat, ties, bow ties | 22 |
| 11 | Underwear, sleepwear, robes, swimwear, one-pieces (wetsuit, onesie, union suit, ski suit) | 35 |
| 12 | Accessories: belts, braces, scarves, gloves, watch, glasses, bags, pins, cufflinks | 41 |
| 13 | Workwear, uniform pieces, sportswear, traditional wear (kimono, kilt, kurta, thobe, hanbok parts...) | 57 |

Outfit triangles: most outfits 6k-15k; long coats and layered winter outfits 17k-18.5k; a puffer + sweater
+ beanie outfit 19.1k. Tailored jackets and formal vests use lower budgets (config); a three-piece suit or tailcoat set is about 19k.

## v2 fit pass (Dec 19)

Every garment rebuilt with 25% more triangles (BUDGET_SCALE), weave normal maps, the per-leg split, the leg push
on long skirts and swing in three.js. Kimono/yukata/haori have wide hanging sleeves, an obi and a V collar; the
bathrobe and dressing gown have an open V, a collar band and a tied sash; the ushanka has ear flaps; slippers
have a clean heel edge; the checked suit is a fine windowpane matching the trousers.

## Known rough spots (honest list)

- Long skirts in a deep squat: the push cuts poke-through by about 87% (CPU check over all 47 swinging
  garments), but knee caps still show a little through some (haori, peacoat, smoking jacket, agbada, boubou).
- The three.js shader patch (cloth_motion.js) is checked on the CPU only; it hasn't run in a real browser here.
  Shadows use three's own depth material, so a swinging hem's shadow doesn't swing.
- Caps and socks have no weave normal (their fabric is set per part, not per look).
- Mittens are simple.
- File size: the full GLB is ~174 MB because every look has its own painted texture; use the split files to
  load only what a game needs (largest pack 34 MB).

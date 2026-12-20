# Hair library: STATUS

Version 1.0, built 2026-12-20. 50 cartoon hairstyles, each fitted to all six
characters: the five base bodies (`../`) and the first guy
(`../../base-character/`). Any style goes on any body. The bodies' and the
first guy's files were not changed.

## Files

| File | What it is |
|---|---|
| `hair_library.glb` | All 50 styles, skinned to the Mixamo skeleton, a morph target per body (three.js, Godot, Unity glTFast) |
| `hair_library.blend` | Same, editable (armature + 50 hair objects in the "Hair styles" collection, texture packed) |
| `hair_index.json` | Style list (id, name, length, tags, sway, triangles), body fit data, preset colors, motion settings |
| `textures/hair_strands.png` | The one grey strand texture every style shares |
| `web/hair.js` | three.js helper: put a style on a body, recolor, swap, remove |
| `web/hair_motion.js` | Sway for long hair and the shoulder push (used by hair.js) |
| `web/viewer.html` | Small viewer (pick body, style, color). Not opened in a browser here |
| `web/check_hair.mjs`, `web/check_hair_report.json` | The headless three.js test and its last results |
| `renders/` | Contact sheet, every style on every body, motion test, first look check |
| `scripts/` | Everything that builds the library (see Rebuild) |
| `hair_library_v1.zip` | All of the above in one file |

## The styles

| id | Name | Length | Sways | Triangles |
|---|---|---|---|---|
| `buzz_cut` | Buzz cut | buzz |  | 1,498 |
| `crew_cut` | Crew cut | short |  | 2,600 |
| `messy_short` | Messy short | short |  | 5,508 |
| `side_part` | Classic side part | short |  | 5,402 |
| `spiky` | Spiky | short |  | 3,028 |
| `crop_fade` | Textured crop with fade | short |  | 3,856 |
| `flat_top` | Flat top | short |  | 2,400 |
| `caesar` | Caesar cut | short |  | 3,654 |
| `faux_hawk` | Faux hawk | short |  | 2,552 |
| `mohawk` | Mohawk | short |  | 1,570 |
| `undercut_slick` | Slicked-back undercut | short |  | 4,164 |
| `pompadour` | Pompadour | short |  | 4,062 |
| `quiff` | Quiff | short |  | 3,460 |
| `long_straight` | Long straight | long | yes | 6,620 |
| `bob` | Bob with bangs | medium |  | 6,900 |
| `pixie` | Pixie cut | short |  | 4,374 |
| `long_bangs` | Long with blunt bangs | long | yes | 6,096 |
| `long_side_part` | Long side part | long | yes | 6,518 |
| `long_wavy` | Long wavy | long | yes | 5,966 |
| `long_curly` | Long curly | long | yes | 7,548 |
| `long_layered` | Long layered | long | yes | 6,518 |
| `curtains` | Curtain bangs | medium |  | 5,580 |
| `shaggy` | Shag | medium | yes | 6,886 |
| `mullet` | Mullet | medium | yes | 5,684 |
| `lob` | Long bob | medium | yes | 6,480 |
| `medium_wavy` | Medium wavy | medium | yes | 6,314 |
| `slick_back` | Slicked back | medium |  | 5,608 |
| `short_afro` | Short afro | short |  | 5,500 |
| `big_afro` | Big afro | medium |  | 7,000 |
| `afro_puff` | Afro puff | medium |  | 7,370 |
| `two_puffs` | Two puffs | medium |  | 6,086 |
| `curly_top_fade` | Curly top with fade | short |  | 4,900 |
| `curly_bob` | Curly bob | medium |  | 7,678 |
| `short_twists` | Short twists | short |  | 5,316 |
| `bantu_knots` | Bantu knots | short |  | 4,532 |
| `locs` | Locs | long | yes | 6,072 |
| `cornrows` | Cornrows | short | yes | 7,548 |
| `single_braid` | Single braid | long | yes | 6,544 |
| `two_braids` | Two braids | long | yes | 5,310 |
| `box_braids` | Box braids | long | yes | 7,888 |
| `high_ponytail` | High ponytail | long | yes | 7,678 |
| `low_ponytail` | Low ponytail | long | yes | 6,140 |
| `side_ponytail` | Side ponytail | long | yes | 7,432 |
| `pigtails` | Low pigtails | long | yes | 5,172 |
| `twin_tails` | High twin tails | long | yes | 5,484 |
| `space_buns` | Space buns | medium |  | 3,206 |
| `top_bun` | Top bun | medium |  | 5,238 |
| `low_bun` | Low bun | medium |  | 6,398 |
| `man_bun` | Man bun with undercut | medium |  | 2,856 |
| `half_up` | Half up, half down | long | yes | 4,996 |
Triangles: 1,498 (buzz cut) to 7,888, all under 8,000. A body (about 26,200)
plus any style stays under the 35,000 limit.

## Using it in three.js

```js
import { HairLibrary } from './hair.js';
const hair = await HairLibrary.load('hair_library.glb', 'hair_index.json');
const body = (await new GLTFLoader().loadAsync('woman_curvy.glb')).scene;
scene.add(body);
const piece = hair.equip(body, 'long_wavy', { color: 'auburn' });
piece.setColor('#3b2a20');        // any CSS color, or a preset name
// each frame, after the animation mixer:
piece.update(dt);                 // sway + shoulder push for long styles
hair.equip(body, 'bob');          // swaps (the old one is removed)
hair.unequip(body);
```

- **Which body:** `equip` works out which of the six bodies it is from the
  rest positions of the head, shoulder and hip bones. Pass `{ fit: 'man_tall' }`
  to choose yourself.
- **Bones:** the hair is bound to the body's own bones, so Mixamo animations
  move it. Bone names are the bodies' (`mixamorigHead` in three.js).
- **The first guy** has his own `Hair` mesh. `equip` hides it while a library
  style is on (`{ keepOwnHair: true }` keeps it) and `unequip` shows it again.
- **Height and sliders:** a body scaled for height works as it is. The body
  sliders never move the head or neck, so short and medium hair fits any
  slider mix. Very high Muscle or Weight values widen the shoulders, and long
  hair resting there can touch them (see Known limits).

## Other engines

- **Blender:** open `hair_library.blend`. Each style has shape keys named after
  the bodies (Basis = first guy). Set the body's key to 1, then point the
  Armature modifier at that body's armature (same bone names) or copy the
  object into the body's file.
- **Godot / Unity / Unreal:** import the GLB. Set the style's blend shape for
  the body to 100 % and bind it to the body's skeleton (same Mixamo bone
  names). The sway in `hair_motion.js` is three.js only; the hair still
  follows the head, neck and upper back through its weights everywhere.

## Color

One grey strand texture (darker at the roots, a soft cartoon shine band) is
multiplied by a tint: glTF `baseColorFactor`, three.js `material.color`,
Blender the "Mix" node in `M_Hair`. So any color works. Presets in
`hair_index.json` (sRGB): black, dark brown, brown, light brown, auburn,
ginger, strawberry blonde, blonde, platinum, gray, white, blue, pink, purple,
green, teal, red. Default dark brown.

## How it fits every body

All six bodies share the same head (1,737 vertices) and body (11,033) layout.
Each style is designed once on the first guy's head. For every other body each
hair vertex moves by the smooth average of how its nearest head and
upper-body points moved (`scripts/fit.py`), then anything that ended up closer
to the skin than on the first guy is pushed back out. The result is stored as
a morph target per body (`woman_slim`, `woman_curvy`, `woman_athletic`,
`man_tall`, `man_heavy`).

## Rig and motion

- **Weights:** short hair is 100 % on the Head bone. Long hair blends
  Head -> Neck -> Spine2 by height (100 % Head above the chin, 100 % Spine2
  from the top of the shoulders down), so the ends follow the upper back and
  don't swing through it when the head moves.
- **Sway (three.js):** 21 long styles carry a `_swing` vertex value (0 at the
  scalp, 1 at the ends). `hair_motion.js` offsets those vertices by a spring
  that lags behind a point under the head, so the hair swings when the
  character turns, walks or stops, and pushes them out of four capsules around
  the shoulders and upper arms (sizes measured per body in `hair_index.json`).
  Settings: `motion` in `hair_index.json` (stiffness 55, damping 8, at most 7 cm).
- **At rest** long hair stays inside the shoulder width and falls behind the
  shoulders (locks next to the face fall in front, onto the chest), so the
  T-pose arms never run through it.

## Checks done

- three.js headless test (`web/check_hair.mjs`, node + GLTFLoader) on all six
  body GLBs with every style: the right body detected every time, hair bound
  without moving, sits at each head's height, turns with the head, sway moves
  the long styles, and raising an arm 70 degrees leaves no swinging vertex
  inside the arm capsules after the push. Result: all checks passed
  (`web/check_hair_report.json`).
- glTF validator: 0 errors (50 warnings "skinned mesh not at root", the same
  harmless warning as the bodies).
- Renders: every style on every body, and a Blender motion test (walk with
  arms down, head turn, arms raised) with the same sway and push as three.js.

## Renders

- `renders/contact_sheet.png`: all 50 styles, mixed bodies and colors.
- `renders/styles/<id>.png`: one style on all six bodies.
- `renders/motion_test.png`: four long styles in four poses.
- `renders/first_batch_look_check.png`: the first 11 shown for the look check.

## Intentional quirks (do not "fix")

- Locks start buried under a thin scalp cap and overlap each other, like
  sculpted game hair. Nothing floats.
- Short and medium styles have a cap shell under the locks so no scalp shows
  between them. Cornrows and the mohawk show scalp on purpose.
- Many small UV islands (every lock has its own strip of the strand texture).
- Morph targets have no normals (positions only), to keep the file small.
- `hair_still_bone`: hair.js adds this unanimated bone only if a body lacks a
  bone the hair uses. With the six bodies it never happens.

## Known limits

- Procedural, not hand-sculpted: clean, chunky cartoon forms.
- Sway is a single spring per character, not per-strand physics, and only in
  three.js.
- No hat squash shape (the first guy's own hair has one for the clothing
  library's hats). Hats from the clothing library will cut into bigger styles.
- Long hair on a body with very high Muscle or Weight slider values can sit
  close to the widened shoulders at rest.
- The clothing library is fitted to the first guy only; collars and hoods
  don't know about long hair.

## Rebuild from scratch

```
uv venv -p 3.13 /opt/bvenv && uv pip install --python /opt/bvenv/bin/python bpy==5.3.1 numpy pillow scikit-image scipy
cd scripts
/opt/bvenv/bin/python geometry.py all      # make + fit every style (cache in /tmp/hairwork)
/opt/bvenv/bin/python build.py             # .blend, .glb, hair_index.json
/opt/bvenv/bin/python render_fit.py OUTDIR SHEET.png --colors cycle all
/opt/bvenv/bin/python render_motion.py ../renders/motion_test.png woman_curvy long_straight long_wavy high_ponytail box_braids
cd ../web && node check_hair.mjs ../hair_library.glb ../hair_index.json <body .glb files>
```

Script map (one job per file): `hair_config.py` (every tuning number),
`geo.py` (head and body distance fields, read from the first guy's
`sdf.py`), `meshkit.py` (geometry container), `strands.py` (locks and the
path grower), `shells.py` (scalp caps, volumes), `kit.py` (building blocks for
recipes: lock groups, spikes, braids, buns), `styles_short.py`,
`styles_medium.py`, `styles_long.py`, `styles_updo.py`, `styles_textured.py`
(the 50 recipes), `registry.py`, `make.py` (triangle budget), `fit.py`,
`weights.py`, `material.py`, `geometry.py`, `build.py`, `preview.py`,
`render_fit.py`, `render_motion.py`, `contact.py`.

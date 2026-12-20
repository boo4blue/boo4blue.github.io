# Base bodies: STATUS

Version 1.0, built 2026-12-20. Five bald, unclothed cartoon base bodies for
making new characters, in the same style as Blaze's first guy
(`../base-character/`). Look approved by Blaze from the prototype lineup on
2026-12-20 ("Ok approve"). The first guy's files were not changed.

## The bodies

| File stem | Body | Height (skull top) | Default skin (sRGB) | Triangles |
|---|---|---|---|---|
| `woman_slim` | Slim woman | 1.68 m | 236, 196, 170 | 26,244 |
| `woman_curvy` | Curvy woman | 1.63 m | 122, 80, 54 | 26,241 |
| `woman_athletic` | Athletic woman | 1.72 m | 196, 146, 102 | 26,241 |
| `man_tall` | Tall slim man | 1.90 m | 92, 60, 42 | 26,220 |
| `man_heavy` | Heavy man | 1.69 m | 224, 172, 136 | 26,190 |

Each body comes as `.blend` (editable, textures packed), `.glb` (three.js,
Godot, Unity glTFast, web) and `.fbx` (Unity, Unreal, Mixamo), plus a small
`.json` with its facts. All are under the 35,000-triangle limit with room
for hair and clothes.

## Same as the first guy

- **Rig:** the same 66 Mixamo-named bones (`mixamorig:` prefix) plus a
  non-deforming `Root` on the floor. Same T-pose rest, same bone rolls, so
  Mixamo, Unity Humanoid, Unreal retargeting and Godot's humanoid map work
  the same way (see `../base-character/STATUS.md`, "Using animations").
  Bone lengths differ per body, the way they do between any two characters.
- **Faces:** the same three overlay layers (Face_Eyes, Face_Brows,
  Face_Mouth) with the **same 1024x1024 canvas**. Every PNG made for the
  first guy fits every body, and the other way round. Templates are in
  `textures/`. The women use `face_eyes_lashes.png` (the same eyes with a few
  lashes) as their sample; the men use `face_eyes.png`.
- **Head:** separate mesh joined at the neck with copied normals and a hidden
  flap, like the first guy. Bald. Ears kept.
- **Feet:** rounded, no toes. Separate fingers.
- **Axes:** Blender Z up, facing -Y. GLB is Y up, facing +Z.

## Making new characters

### Sliders (shape keys / glTF morph targets on `Body`)

| Slider | What it does | Range |
|---|---|---|
| Weight | softer, heavier all over (torso, arms, legs, belly, hips) | -0.5 to 1 |
| Muscle | shoulders, arms, chest, calves, glutes | -0.5 to 1 |
| Belly | front belly | 0 to 1 |
| Chest | bust on the women, pecs on the men | 0 to 1 |
| Hips | hip width and outer thigh | 0 to 1 |
| Glutes | bottom size | 0 to 1 |
| Thighs | thigh size | 0 to 1 |
| Waist | narrower waist | 0 to 1 |

Sliders add together, so mixing them makes new body types. They never touch
the hands, feet, neck or head, so face layers, the neck seam and hand poses
stay correct whatever the values. Values outside the ranges work too, but
can push the surface through itself.

- Blender: Body > Object Data > Shape Keys.
- three.js: `body.morphTargetInfluences[body.morphTargetDictionary.Weight] = 0.6`
  (`body = gltf.scene.getObjectByName('Body')`).
- Unity: blend shapes on the Body's SkinnedMeshRenderer (0 to 100).
- Godot: blend shapes on the Body MeshInstance3D.

### Skin tone

Body and Head share one material, `M_Skin`, a single flat color with no
texture. Change its base color to recolor the whole character (three.js:
`body.material.color.setRGB(r, g, b, THREE.SRGBColorSpace)`; the head uses
the same material object). `scripts/bodies_config.py` has a ready set of ten
tones (`SKIN_TONES`). All meshes have UVs for painted skin textures later.

### Height

Height can't be a shape key (it changes bone lengths). Scale the whole
character (the Armature object, or the glTF scene root) uniformly, for example
1.05 for 5% taller. Animations still work because Mixamo-style clips are
rotation-based; use root motion scaled the same way.

### Same vertex layout on all five

Every body (Body mesh) has the same 11,033 vertices in the same order, and
the Head meshes match too. That means a vertex-level morph between two bodies
is possible later (for example "halfway between slim and curvy"), and a
texture painted on one body's UVs fits all of them.

## Checks done

- three.js (`web/check_bodies.mjs`, node + GLTFLoader): all five load, 66
  bones + Root, 8 sliders by name, the Weight slider moves the body, the skin
  material is shared by body and head, bending a knee moves the shin, no
  invalid vertices.
- glTF validator: 0 errors on all five (5 warnings each, "skinned mesh not
  at root", the same harmless warning as the first guy).
- FBX re-imported into Blender: 66 bones, 8 shape keys at 0.
- Automatic weights: every vertex weighted, at most 4 bones per vertex.
- Pose tests rendered for every body: walk (2 frames), arms raised, deep
  squat, fist with a 90 degree elbow bend, torso twist with head turn.

## Renders

The zip `base_bodies_v1.zip` holds everything except the single-shot renders (sheets and close-ups only).

`renders/lineup_*` (all five), `renders/variants_labeled.png` (ten new
characters made only with sliders and skin tones), and per body in
`renders/<body>/`: turnaround sheet, face and torso close-ups, pose tests and
`sliders_sheet.png` (each slider at full strength, front and side).

## Intentional quirks (do not "fix")

- Same as the first guy: separate head with a hidden 4 mm flap, offset face
  layers, T-pose rest, ToeBase bone kept although there are no toes.
- The inner thighs of the heavier bodies press flat against each other
  instead of merging (keeps the legs separate for animation).
- Sliders fade out between the chest and the neck on purpose.
- The `canon` coordinates used to map the face canvas are removed after the
  build; they aren't missing data.
- New Blender 5 shape keys start at 1.0; the build sets them to 0 so the
  exported bodies are neutral.

## Known limits

- Procedural, not hand-sculpted: clean, simple forms with no fine muscle
  detail. Automatic weights; extreme poses may need touch-ups.
- The clothing library (`../base-character/clothing/`) is fitted to the first
  guy only. Refitting it to these bodies is a separate job.
- Hands and feet are the first guy's, scaled per body.

## Rebuild from scratch

```
uv venv -p 3.13 /opt/bvenv && uv pip install --python /opt/bvenv/bin/python bpy==5.3.1 numpy pillow scikit-image
cd scripts
bash run_all.sh ..                         # builds all five, then renders them
/opt/bvenv/bin/python lineup.py ..         # lineup + variants sheet
```

One body: `/opt/bvenv/bin/python build_body.py woman_slim ..` then
`WHAT=all /opt/bvenv/bin/python render_body.py woman_slim ..`.

Script map (one job per file): `bodies_config.py` (every tuning number:
body shapes, proportions, skin tones, sliders), `sdf.py` (body shape from the
parameters), `cage.py` (quad topology, unchanged from the first guy),
`body.py` (subdivide, project, relax), `proportions.py` (hand/foot size,
shoulder width, leg length, scale, applied to mesh and bones), `rig.py`,
`face.py`, `build_body.py`, `render_body.py`, `lineup.py`, `look.py`,
`prototype.py` (quick lineup without rig).

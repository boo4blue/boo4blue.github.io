# Base character: STATUS

Version 1.0, built 2026-12-18. Blaze's permanent cartoon male base character:
unclothed neutral body, short messy hair, blank face with swappable 2D PNG
layers, full humanoid rig. Look approved by Blaze from the prototype and the
work-in-progress renders on 2026-12-18.

## Files

| File | What it is |
|---|---|
| `base_character.blend` | Editable source (Blender 4.2+ / 5.x), textures packed |
| `base_character.glb` | Rigged glTF 2.0 for Three.js, Godot, Unity (glTFast), web |
| `base_character.fbx` | Rigged FBX for Unity, Unreal, Mixamo upload |
| `textures/face_eyes.png`, `face_brows.png`, `face_mouth.png` | Sample face layers (1024x1024, transparent) |
| `textures/template_*.png` | Paint guides for each face layer (eye, brow, mouth lines, suggested areas) |
| `renders/` | Turnaround, close-ups, topology, UV layouts, pose tests |
| `scripts/` | The Python that builds everything from scratch (see Rebuild) |

## Specs

- Units: meters. Skull top 1.76 m, top of hair about 1.83 m. Head 0.46 m
  (chin 1.30 to crown 1.76), about 3.8 heads tall.
- Rest pose: T-pose, feet on the floor at z = 0, origin between the feet.
- Blender: Z up, he faces -Y. The GLB is Y up, facing +Z (glTF standard).
- Triangles: Body 22,016 · Head 3,424 · Hair 6,766 · face layers 3 x ~264 ·
  total 32,990 (limit 35,000).
- Body and Head are all quads (subdivision-friendly). Edge loops ring every
  joint: shoulders, elbows, wrists, every finger joint, hips, knees, ankles.

## Objects and materials

| Object | Material | Notes |
|---|---|---|
| Body | M_Skin | Everything below the neck seam |
| Head | M_Skin | Head and ears; separate mesh, joins the body at the neck |
| Hair | M_Hair | Scalp cap plus 63 sculpted locks; separate, swappable |
| Face_Eyes / Face_Brows / Face_Mouth | M_Face_* | Overlay layers, one PNG each |

Skin is a single flat color (sRGB 198, 138, 100) and hair is (58, 38, 26),
with no textures. To recolor, change the material color. All meshes have UVs
for future skin or hair textures.

## Face system (how to swap expressions)

- Three thin overlay meshes sit over the front of the head, lifted 1.0, 1.6
  and 2.2 mm off the skin (eyes, brows, mouth in that order).
- All three use the same front-on UV layout. One 1024x1024 canvas maps to
  x = -0.15..+0.15 m and z = 1.31..1.61 m as seen from the front.
  Draw each PNG as if looking straight at his face. Transparent means no paint.
- To change an expression, swap the image on that layer's material, for example
  `M_Face_Mouth`. Swapping one layer leaves the other two alone.
- The layers use alpha cutout (glTF alphaMode MASK, cutoff 0.5), so there are
  no sorting problems. Crisp cartoon edges work best.
- Guide lines (canvas px, 1024 tall): eyes at z 1.497 (y about 461), brows
  1.553 (y about 270), mouth 1.393 (y about 816), eye centers x ±0.06
  (px about 307 / 717).

## Rig

- 66 bones. Mixamo names with the `mixamorig:` prefix (Hips, Spine, Spine1,
  Spine2, Neck, Head, Left/Right Shoulder, Arm, ForeArm, Hand,
  Hand{Thumb,Index,Middle,Ring,Pinky}1-4, UpLeg, Leg, Foot, ToeBase, Toe_End).
- `Root` sits on the floor under the hips (root motion). It doesn't deform.
- End bones (HeadTop_End, finger 4s, Toe_End) don't deform. They exist so
  Mixamo, Unity and Unreal recognise the chain ends.
- No facial bones, on purpose. Faces are the PNG layers.
- Weights: automatic (bone heat), cleaned, at most 4 bones per vertex,
  normalized. Hair and face layers are 100% on the Head bone.
- Pose tests passed: walk (2 frames), arms raised, deep squat, fist with a
  90° elbow bend, torso twist with head turn. See `renders/pose_*`.

### Using animations

- **Mixamo:** upload `base_character.fbx`. The bone names match, so Mixamo
  uses this skeleton as is, and downloaded animations play on it.
- **Unity:** import the FBX and set Rig to Humanoid. The automatic mapping works.
- **Unreal:** import the FBX, then use IK Retargeter from the UE mannequin or
  Mixamo rigs.
- **Godot 4:** import the GLB and use the Humanoid BoneMap (SkeletonProfileHumanoid).
- **Three.js:** load the GLB. Three.js strips the `:` from bone names
  (`mixamorig:Hips` becomes `mixamorigHips`). Mixamo FBX clips loaded in
  three.js get renamed the same way, so the names still match. The rest
  orientations aren't identical to Mixamo's own characters, so retarget the
  clips (SkeletonUtils.retargetClip) for exact results.

## Intentional quirks (do not "fix")

- The head is a separate mesh. A hidden 4 mm flap is tucked under the body
  at the neck seam, so no gap shows. The seam uses copied normals, so it
  shades as one surface.
- The face layers are deliberately offset copies of the face. They aren't
  duplicate geometry to clean up.
- The hair locks intentionally pass into the scalp cap and overlap each
  other, the way sculpted game hair does. Every lock is rooted in the cap and
  nothing floats.
- The feet are rounded with no toes (Blaze's choice). The ToeBase bone still
  exists for Mixamo compatibility and bends the front of the foot.
- T-pose rest, not an A-pose, for Mixamo compatibility.
- Hair UVs come from Smart UV Project (many islands). That's fine for flat
  color. Re-unwrap if you want a painted hair texture.

## Known limits

- The model is procedural (a scripted cage projected onto a smooth shape), not
  hand-sculpted. Forms are clean and appealing, but simpler than film-studio
  sculpting: no subtle muscle detail, collarbones or kneecaps.
- The weights are automatic. They're good in the tests, but extreme poses (arms
  fully crossed behind the back, very deep shoulder shrugs) may need
  touch-ups or corrective shape keys.
- No blend shapes or corrective shapes are included.

## Rebuild from scratch

Blender is installed as the `bpy` Python module (download.blender.org is
blocked here):

```
uv venv -p 3.13 /opt/bvenv && /opt/bvenv/bin/python -m pip install bpy==5.3.1 numpy pillow scikit-image
cd scripts
/opt/bvenv/bin/python build_all.py ../            # .blend, GLB, FBX, textures
WHAT=all /opt/bvenv/bin/python render.py ../     # renders
```

Script map: `sdf.py` (body shape and proportions), `cage.py` (quad topology),
`body.py` (subdivide, project, relax, UV), `hair_mesh.py`, `face.py`,
`rig.py`, `render.py`, `look.py` (render helpers), `build_all.py`.

# Blaze's 3D model library

Gallery: https://boo4blue.github.io/models/
Machine-readable list of every model: https://boo4blue.github.io/models/models.json
Guide for AI agents: https://boo4blue.github.io/models/llms.txt
Raw files: https://raw.githubusercontent.com/boo4blue/boo4blue.github.io/main/models/

6,435 game-ready models, all made by script (Blender or three.js generators):

| Section | Count | Main file(s) |
|---|---|---|
| Base character (first guy) | 1 | `characters/base_character/base_character.glb` (.fbx, .blend) |
| Base bodies (3 women, 2 men) | 5 | `characters/bodies/<id>.glb` (.fbx, .blend) |
| Clothing | 331 items, 1,327 looks | `clothing/packs/<pack>.glb` + `clothing/clothing_core.glb` |
| Hairstyles | 50 | `hair/hair_library.glb` |
| Map models | 1,013 | `map/packs/<category>.glb`, `map/packs/set2/<category>.glb` |
| Horror monsters (work in progress) | 14 so far, 50 planned | `monsters/<id>/<id>.glb` (.fbx and .blend in boo4blue/Models) |
| Tree Evolution game models | 5,020 | `tree-evolution/**` (bundles + single GLBs); 1,070 heavy walk-in buildings and animated townspeople are in https://github.com/boo4blue/Models |
| Goblin clicker | 1 | `other-games/goblin-clicker/grass_lite.glb` |

## Conventions

- Units: meters. Up: +Y. Characters and models face +Z (glTF standard).
- Characters: T-pose rest, feet on the floor at y = 0, origin between the feet.
- Rig: 66 Mixamo-named bones plus a non-deforming `Root`. Works with Mixamo animations, Unity Humanoid, Unreal retargeting, Godot humanoid.
- Faces: three overlay meshes (Face_Eyes, Face_Brows, Face_Mouth) that take 1024x1024 transparent PNGs. Every body shares the same face canvas. Templates in `characters/*/textures/`.
- Bodies have morph targets: Weight, Muscle, Belly, Chest, Hips, Glutes, Thighs, Waist.
- Packs: one GLB holds many models. Each model is an object named exactly by its `node` (map models are top-level nodes; clothing and hair are skinned meshes under `Armature`). Tree Evolution bundles hold one glTF scene per model (`scene`), face +X, use vertex colours; the animated monsters have clips named `<scene>|<clip>` (idle, move, attack, hit, death, evolve).
- Clothing looks (colors and patterns) are glTF `KHR_materials_variants`. Clothing and hair are skinned to the same skeleton as the characters.
- Map models: pivot at the base center, real-world scale, colors by palette role (see `map/map_index.json`), collider hints included.

## Loading (three.js)

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const loader = new GLTFLoader();
// one map model out of a pack
const pack = await loader.loadAsync('https://boo4blue.github.io/models/map/packs/trees.glb');
const oak = pack.scene.getObjectByName('tree_oak').clone();
scene.add(oak);
// a character
const guy = (await loader.loadAsync('https://boo4blue.github.io/models/characters/base_character/base_character.glb')).scene;
scene.add(guy);
```

Helpers with equip, recolor, hair swing, cloth push and map placement: `clothing/web/clothing.js`, `hair/web/hair.js`, `map/web/map_models.js`. Each section has a `NOTES.md` with full details.

Godot 4 and Unity (glTFast) import the GLB files directly. Unity and Unreal can also use the FBX files for the characters.

## License

Made by Blaze. Free to use in your own games and projects.

// Clothing library helper for three.js.
//
// Loads clothing_library.glb (the base character plus every garment, all
// skinned to the same skeleton), makes characters from it, and equips or
// removes items by slot. It also:
//   - hides the body under cloth (drops the covered body triangles, so skin
//     can never poke through when he moves),
//   - switches looks (KHR_materials_variants),
//   - presses the hair down under hats (the Hair mesh's "hat" morph),
//   - lifts the character by the sole height of his shoes,
//   - hides a belt under a top that hangs over the waist,
//   - keeps long coats, robes, kilts and capes outside his legs and lets them
//     swing (cloth_motion.js): call guy.update(dt) once per frame.
//
// Usage:
//   import { Wardrobe } from './clothing.js';
//   const wardrobe = await Wardrobe.load('clothing_library.glb', 'catalog.json');
//   const guy = wardrobe.createCharacter();
//   scene.add(guy.root);
//   await guy.equip('tee_crew', 'navy');
//   await guy.equip('jeans_straight', 'mid_wash');
//   guy.unequip('tee_crew');
//   // play any animation on guy.root (bones use Mixamo names without the colon)
//   // each frame, after the animation mixer:  guy.update(dt);
//
// Split files (load only the packs a game uses):
//   const wardrobe = await Wardrobe.loadSplit('clothing_index.json');   // loads clothing_core.glb
//   await wardrobe.loadPack('tops');      // optional: equip() loads a missing pack by itself
//   const guy = wardrobe.createCharacter();
//   await guy.equip('tee_crew', 'navy');

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ClothMotion } from './cloth_motion.js';

const BELT_SLOTS = ['waist'];      // hidden when a worn top covers the waist (config.BELT_SLOTS)

function parseJSON(s, fallback) {
  try { return typeof s === 'string' ? JSON.parse(s) : (s ?? fallback); } catch { return fallback; }
}

export class Wardrobe {
  constructor(gltf, catalog = null, index = null, baseUrl = '', manager = undefined) {
    this.gltf = gltf;
    this.catalog = catalog;
    this.index = index;
    this.baseUrl = baseUrl;
    this.manager = manager;
    this.main = Wardrobe._source(gltf);       // the file the character comes from
    this.variantNames = this.main.variantNames;
    this.parser = gltf.parser;
    this.items = {};                 // id -> {slot, occupies, hides, lift, hair, covers_waist, swing, looks, pack}
    this.cloth = catalog?.cloth || index?.cloth || null;   // leg capsules + swing settings
    this.templates = {};             // id -> garment mesh in a loaded pack (split files)
    this._packs = new Map();         // pack name -> Promise of its source
    gltf.scene.traverse((o) => {
      if (o.isMesh && o.userData.slot) {
        this.items[o.name] = {
          slot: o.userData.slot,
          occupies: parseJSON(o.userData.occupies, [o.userData.slot]),
          hides: parseJSON(o.userData.hides, []),
          lift: Number(o.userData.lift || 0),
          hair: o.userData.hair || '',
          covers_waist: Boolean(o.userData.covers_waist),
          swing: Boolean(o.userData.swing),
          looks: this.variantNames.filter((n) => n.startsWith(o.name + ':')).map((n) => n.split(':')[1]),
          source: this.main,
        };
      }
    });
    // split files: every item is known from the index before its pack is loaded
    if (index) {
      for (const [id, it] of Object.entries(index.items)) {
        this.items[id] = { ...it, source: null };
      }
    }
  }

  static _source(gltf) {
    const ext = gltf.userData?.gltfExtensions?.KHR_materials_variants;
    return { gltf, parser: gltf.parser, variantNames: ext ? ext.variants.map((v) => v.name) : [],
             materials: new Map() };
  }

  static async loadSplit(indexUrl, manager) {
    const index = await (await fetch(indexUrl)).json();
    const baseUrl = indexUrl.slice(0, indexUrl.lastIndexOf('/') + 1);
    const gltf = await new GLTFLoader(manager).loadAsync(baseUrl + index.core);
    return new Wardrobe(gltf, null, index, baseUrl, manager);
  }

  // load one pack (once); resolves when its items can be equipped
  loadPack(name) {
    if (!this.index?.packs[name]) return Promise.reject(new Error(`unknown pack ${name}`));
    if (!this._packs.has(name)) {
      const url = this.baseUrl + this.index.packs[name].file;
      this._packs.set(name, this._loadGLTF(url).then((gltf) => this.addPack(name, gltf)));
    }
    return this._packs.get(name);
  }

  _loadGLTF(url) { return new GLTFLoader(this.manager).loadAsync(url); }

  // register an already loaded pack (used by loadPack, or by tests that parse files themselves)
  addPack(name, gltf) {
    const src = Wardrobe._source(gltf);
    gltf.scene.traverse((o) => {
      if (o.isSkinnedMesh && this.items[o.name]) {
        this.templates[o.name] = o;
        this.items[o.name].source = src;
      }
    });
    if (!this._packs.has(name)) this._packs.set(name, Promise.resolve(src));
    return src;
  }

  async ensureItem(id) {
    const it = this.items[id];
    if (!it) throw new Error(`unknown item ${id}`);
    if (!it.source) await this.loadPack(it.pack);
    return it;
  }

  static async load(glbUrl, catalogUrl = null, manager) {
    const loader = new GLTFLoader(manager);
    const gltf = await loader.loadAsync(glbUrl);
    let catalog = null;
    if (catalogUrl) catalog = await (await fetch(catalogUrl)).json();
    return new Wardrobe(gltf, catalog);
  }

  async material(variantIndex, mappings, src = this.main) {
    const m = mappings.find((mp) => mp.variants.includes(variantIndex));
    if (!m) return null;
    if (!src.materials.has(m.material)) {
      src.materials.set(m.material, src.parser.getDependency('material', m.material));
    }
    return src.materials.get(m.material);
  }

  createCharacter() {
    return new Character(this);
  }
}

export class Character {
  constructor(wardrobe) {
    this.wardrobe = wardrobe;
    this.root = new THREE.Group();
    this.model = SkeletonUtils.clone(wardrobe.gltf.scene);
    this.root.add(this.model);
    this.meshes = {};
    this.equipped = {};          // slot -> item id
    this.looks = {};             // item id -> look
    this.model.traverse((o) => {
      if (!o.isMesh) return;
      this.meshes[o.name] = o;
      o.frustumCulled = false;   // skinned meshes move outside their rest bounds
      if (o.userData.slot) o.visible = false;
    });
    // the body gets its own geometry copy so hiding is per character
    this.body = this.meshes['Body'];
    this.body.geometry = this.body.geometry.clone();
    this._fullIndex = this.body.geometry.index.array.slice();
    this._patch = this.body.geometry.getAttribute('_patch');
    this.hair = this.meshes['Hair'];
    this.cloth = new ClothMotion(this, wardrobe.cloth);
  }

  // call once per frame (after animations) so long skirts swing and stay outside the legs
  update(dt) { this.cloth.update(dt); }

  item(id) { return this.wardrobe.items[id]; }

  // split files: make this character's copy of a garment from its pack, bound to his own bones
  _attach(id) {
    const t = this.wardrobe.templates[id];
    const m = new THREE.SkinnedMesh(t.geometry, t.material);
    m.name = id;
    m.userData = t.userData;
    m.frustumCulled = false;
    const bones = t.skeleton.bones.map((b) => this.model.getObjectByName(b.name) ||
      // a 'neutral_bone' that some exporters add for unweighted vertices: give it a still bone
      (b.name === 'neutral_bone' ? this._neutralBone() : null));
    if (bones.some((b) => !b)) throw new Error(`bones of ${id} not found on the character`);
    const parent = (t.parent && this.model.getObjectByName(t.parent.name)) || this.model;
    parent.add(m);
    m.bind(new THREE.Skeleton(bones, t.skeleton.boneInverses), t.bindMatrix);
    m.visible = false;
    this.meshes[id] = m;
    return m;
  }

  _neutralBone() {
    if (!this._neutral) { this._neutral = new THREE.Bone(); this._neutral.name = 'neutral_bone'; this.model.add(this._neutral); }
    return this._neutral;
  }

  async equip(id, look = null) {
    const it = this.item(id);
    if (!it) throw new Error(`unknown item ${id}`);
    await this.wardrobe.ensureItem(id);
    if (!this.meshes[id]) this._attach(id);
    // free every slot this item needs (a coverall frees the top and the legs)
    for (const s of it.occupies) {
      for (const [slot, other] of Object.entries(this.equipped)) {
        if (other !== id && (slot === s || this.item(other).occupies.includes(s))) this.unequip(other, false);
      }
    }
    for (const s of it.occupies) this.equipped[s] = id;
    const mesh = this.meshes[id];
    mesh.visible = true;
    await this.setLook(id, look || it.looks[0]);
    this.cloth.attach(mesh);           // only garments with a '_swing' attribute are touched
    this.refresh();
    return mesh;
  }

  unequip(id, refresh = true) {
    for (const [slot, other] of Object.entries(this.equipped)) if (other === id) delete this.equipped[slot];
    if (this.meshes[id]) { this.meshes[id].visible = false; this.cloth.detach(this.meshes[id]); }
    if (refresh) this.refresh();
  }

  async setLook(id, look) {
    const mesh = this.meshes[id];
    const map = mesh.userData.gltfExtensions?.KHR_materials_variants?.mappings;
    if (!map) return;
    const src = this.item(id).source;
    const vi = src.variantNames.indexOf(`${id}:${look}`);
    if (vi < 0) return;
    const mat = await this.wardrobe.material(vi, map, src);
    if (mat) { mesh.material = mat; this.looks[id] = look; }
  }

  worn() { return [...new Set(Object.values(this.equipped))]; }

  refresh() {
    // 1) body hiding: drop triangles whose three corners are all in hidden patches
    const hidden = new Set();
    for (const id of this.worn()) for (const p of this.item(id).hides) hidden.add(p);
    const full = this._fullIndex;
    const keep = [];
    for (let i = 0; i < full.length; i += 3) {
      const a = this._patch.getX(full[i]), b = this._patch.getX(full[i + 1]), c = this._patch.getX(full[i + 2]);
      if (hidden.has(Math.round(a)) && hidden.has(Math.round(b)) && hidden.has(Math.round(c))) continue;
      keep.push(full[i], full[i + 1], full[i + 2]);
    }
    const Arr = full.constructor;
    this.body.geometry.setIndex(new THREE.BufferAttribute(new Arr(keep), 1));
    // 2) hair under hats
    //    'hat' presses the locks down, 'hide' removes the hair (balaclavas, full hoods)
    const modes = this.worn().map((id) => this.item(id).hair);
    const hat = modes.includes('hat');
    if (this.hair?.morphTargetDictionary && 'hat' in this.hair.morphTargetDictionary) {
      this.hair.morphTargetInfluences[this.hair.morphTargetDictionary.hat] = hat ? 1 : 0;
    }
    if (this.hair) this.hair.visible = !modes.includes('hide');
    // 3) soles: lift the model so the shoes stand on the floor
    let lift = 0;
    for (const id of this.worn()) lift = Math.max(lift, this.item(id).lift);
    this.model.position.y = lift;
    // 4) belts: hide (not remove) a belt while a top hangs over the waist
    const covered = this.worn().some((id) => this.item(id).covers_waist);
    for (const id of this.worn()) {
      if (BELT_SLOTS.includes(this.item(id).slot)) this.meshes[id].visible = !covered;
    }
  }
}

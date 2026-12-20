// Map models library for three.js.
//
//   import { MapModels } from './map_models.js';
//   const lib = await MapModels.load('../map_index.json');      // index only, packs load on demand
//   const tree = await lib.create('tree_oak', { position: [4, 0, 2], rotationY: 90 });
//   scene.add(tree);
//
// Every model: meters, +Y up, front faces +Z, pivot at the base center
// ("keep" pivot = wall-mounted and modular pieces keep their build origin).
// Colors come from a shared palette of materials named by role (wood, roof, metal, ...),
// times a baked shade in the vertex colors. Recolor one model or the whole palette.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const SNAP = { building: 2, storey: 3, tile: 4 };

export class MapModels {
  constructor(index, baseUrl = '', loader = null) {
    this.index = index;
    this.baseUrl = baseUrl;
    this.loader = loader || new GLTFLoader();
    this.byId = new Map(index.models.map((m) => [m.id, m]));
    this.sources = new Map();      // id -> loaded source Object3D (never added to a scene)
    this.packPromises = new Map(); // pack -> Promise
    this.materials = new Map();    // role -> shared material across all packs
  }

  /** Load the index JSON. Packs load when a model in them is first asked for. */
  static async load(indexUrl, { loader } = {}) {
    const res = await fetch(indexUrl);
    if (!res.ok) throw new Error(`map index ${indexUrl}: ${res.status}`);
    const index = await res.json();
    const base = indexUrl.slice(0, indexUrl.lastIndexOf('/') + 1);
    return new MapModels(index, base, loader);
  }

  /** Build from an index and already-parsed GLTF results ({ pack: gltf }), e.g. in node. */
  static fromParsed(index, gltfByPack) {
    const lib = new MapModels(index);
    for (const [pack, gltf] of Object.entries(gltfByPack)) {
      lib._addPack(gltf);
      lib.packPromises.set(pack, Promise.resolve());
    }
    return lib;
  }

  // ---------- lookup ----------
  info(id) { return this.byId.get(id); }
  has(id) { return this.byId.has(id); }
  get categories() { return Object.keys(this.index.packs); }

  /** list({ category, tag, search }) -> index entries */
  list({ category, tag, search } = {}) {
    const q = search ? search.toLowerCase() : null;
    return this.index.models.filter((m) =>
      (!category || m.category === category) &&
      (!tag || m.tags.includes(tag)) &&
      (!q || m.id.includes(q) || m.name.toLowerCase().includes(q) || m.tags.some((t) => t.includes(q))));
  }

  // ---------- loading ----------
  loadPack(pack) {
    if (!this.packPromises.has(pack)) {
      const p = this.index.packs[pack];
      if (!p) throw new Error(`unknown pack ${pack}`);
      this.packPromises.set(pack, this.loader.loadAsync(this.baseUrl + p.file).then((g) => this._addPack(g)));
    }
    return this.packPromises.get(pack);
  }

  /** preload(['trees', 'rocks']) or preload() for everything */
  preload(packs = this.categories) { return Promise.all(packs.map((p) => this.loadPack(p))); }

  _addPack(gltf) {
    for (const src of [...gltf.scene.children]) {
      const id = src.userData.map_id || src.name;
      src.traverse((o) => {
        if (!o.isMesh) return;
        o.material = Array.isArray(o.material) ? o.material.map((m) => this._shared(m)) : this._shared(o.material);
        o.castShadow = true;
        o.receiveShadow = true;
      });
      src.removeFromParent();
      src.userData.map_id = id;
      this.sources.set(id, src);
    }
  }

  _shared(m) {
    const role = m.name.replace(/^M_/, '');
    if (!this.materials.has(role)) {
      m.userData.role = role;
      const pal = this.index.palette[role];
      if (pal && pal.opacity < 1) { m.transparent = true; m.opacity = pal.opacity; m.depthWrite = false; }
      this.materials.set(role, m);
    }
    return this.materials.get(role);
  }

  // ---------- placing ----------
  /**
   * Make a placed copy (geometry and materials are shared, so copies are cheap).
   * opts: position [x,y,z] | Vector3, rotationY (degrees), scale (number),
   *       snap ('building' | 'tile' | number meters) to snap x/z, rotStep (degrees, e.g. 90)
   */
  async create(id, opts = {}) {
    const m = this.info(id);
    if (!m) throw new Error(`unknown model ${id}`);
    await this.loadPack(m.pack);
    return this.spawn(id, opts);
  }

  /** Same as create() but synchronous; the model's pack must already be loaded. */
  spawn(id, { position, rotationY = 0, scale = 1, snap, rotStep } = {}) {
    const src = this.sources.get(id);
    if (!src) throw new Error(`model ${id} not loaded (call create() or preload() first)`);
    const obj = src.clone(true);
    obj.name = id;
    obj.userData = { map_id: id };
    if (position) obj.position.copy(position.isVector3 ? position : new THREE.Vector3(...position));
    if (snap) {
      const s = typeof snap === 'number' ? snap : SNAP[snap];
      obj.position.x = Math.round(obj.position.x / s) * s;
      obj.position.z = Math.round(obj.position.z / s) * s;
    }
    const r = rotStep ? Math.round(rotationY / rotStep) * rotStep : rotationY;
    obj.rotation.y = THREE.MathUtils.degToRad(r);
    obj.scale.setScalar(scale);
    return obj;
  }

  /**
   * Many copies of one model as InstancedMeshes (good for grass, trees, rocks).
   * transforms: [{ position, rotationY, scale }]
   */
  async instanced(id, transforms) {
    const proto = await this.create(id);
    proto.updateMatrixWorld(true);
    const group = new THREE.Group();
    group.name = id + '_instances';
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    proto.traverse((o) => {
      if (!o.isMesh) return;
      const im = new THREE.InstancedMesh(o.geometry, o.material, transforms.length);
      im.castShadow = im.receiveShadow = true;
      transforms.forEach((t, i) => {
        p.copy(t.position.isVector3 ? t.position : new THREE.Vector3(...t.position));
        q.setFromAxisAngle(up, THREE.MathUtils.degToRad(t.rotationY || 0));
        s.setScalar(t.scale || 1);
        mtx.compose(p, q, s).multiply(o.matrixWorld);
        im.setMatrixAt(i, mtx);
      });
      im.computeBoundingSphere();
      group.add(im);
    });
    return group;
  }

  // ---------- color ----------
  /** Recolor one role on one placed model only (its materials get cloned once). */
  recolor(obj, role, color) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const swap = (m) => {
        if ((m.userData.role || m.name.replace(/^M_/, '')) !== role) return m;
        if (!m.userData.own) { m = m.clone(); m.userData = { ...m.userData, role, own: true }; }
        m.color.set(color);
        return m;
      };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    });
    return obj;
  }

  /** Change a palette role for every model that uses the shared material. */
  setPaletteColor(role, color) {
    const m = this.materials.get(role);
    if (m) m.color.set(color);
    return !!m;
  }

  /** Put a role back to its index color. */
  resetPaletteColor(role) {
    const pal = this.index.palette[role];
    return pal ? this.setPaletteColor(role, pal.color) : false;
  }

  // ---------- colliders ----------
  /** The collider hint from the index (local to the model, meters, Y up). */
  colliderHint(id) { return this.info(id)?.collider; }

  /** World-space Box3 of a placed model (simple fallback collider). */
  static worldBox(obj) { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); }
}

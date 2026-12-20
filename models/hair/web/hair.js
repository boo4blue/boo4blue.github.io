// Hair library helper for three.js.
//
// Loads hair_library.glb (50 hairstyles, each skinned to the Mixamo-named
// skeleton, with a morph target per body) and hair_index.json, and puts any
// style on any of the base characters: the five base bodies and the first guy.
//   - picks the right fit for the body (or pass { fit: 'woman_slim' }),
//   - binds the hair to that body's own bones, so animations move it,
//   - recolors it (any CSS color, or a preset name from the index),
//   - makes long hair sway and stay outside the shoulders (hair_motion.js):
//     call piece.update(dt) once per frame, after your animation mixer.
//
// Usage:
//   import { HairLibrary } from './hair.js';
//   const hair = await HairLibrary.load('hair_library.glb', 'hair_index.json');
//   const body = (await new GLTFLoader().loadAsync('woman_curvy.glb')).scene;
//   scene.add(body);
//   const piece = hair.equip(body, 'long_wavy', { color: 'auburn' });
//   piece.setColor('#3b2a20');
//   // each frame: mixer.update(dt); piece.update(dt);
//   hair.unequip(body);            // or hair.equip(body, 'bob') to swap
//
// Bodies scaled for height work as they are. Bodies changed with the sliders
// keep the same head and neck, so hair still fits.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HairMotion } from './hair_motion.js';

export class HairLibrary {
  constructor(gltf, index) {
    this.gltf = gltf;
    this.index = index;
    this.templates = {};
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh) this.templates[o.name] = o; });
    this.styles = index.styles;
  }

  static async load(glbUrl, indexUrl, manager) {
    const [gltf, index] = await Promise.all([
      new GLTFLoader(manager).loadAsync(glbUrl),
      fetch(indexUrl).then((r) => r.json()),
    ]);
    return new HairLibrary(gltf, index);
  }

  static fromParsed(gltf, index) { return new HairLibrary(gltf, index); }

  // the body's skinned 'Body' mesh (any skinned mesh with a Head bone as fallback)
  static findBody(character) {
    let body = character.getObjectByName('Body');
    if (!body || !body.isSkinnedMesh) {
      body = null;
      character.traverse((o) => {
        if (!body && o.isSkinnedMesh && o.skeleton.bones.some((b) => b.name === 'mixamorigHead')) body = o;
      });
    }
    if (!body) throw new Error('no skinned body with a mixamorigHead bone found');
    return body;
  }

  // which fit suits this body: compares the rest positions of the head, shoulder
  // and hips bones (from the body's bind pose) with the six bodies' values
  detectFit(character) {
    const body = HairLibrary.findBody(character);
    const rest = (name) => {
      const i = body.skeleton.bones.findIndex((b) => b.name === name);
      if (i < 0) return null;
      const m = body.skeleton.boneInverses[i].clone().invert();
      return new THREE.Vector3().setFromMatrixPosition(m);
    };
    const head = rest('mixamorigHead'), arm = rest('mixamorigLeftArm'), hips = rest('mixamorigHips');
    if (!head || !arm || !hips) return this.index.canonical;
    let best = this.index.canonical, bestD = Infinity;
    for (const f of this.index.fits) {
      const d = this.index.fit_info[f].detect;
      // glTF is Y up; the index stores Blender Z-up heights
      const e = (head.y - d.head_z) ** 2 + (Math.abs(arm.x) - d.arm_x) ** 2 + (hips.y - d.hips_z) ** 2;
      if (e < bestD) { bestD = e; best = f; }
    }
    return best;
  }

  color(c) {
    const preset = this.index.colors[c];
    return new THREE.Color(preset || c);
  }

  equip(character, id, opts = {}) {
    const t = this.templates[id];
    if (!t) throw new Error(`unknown hairstyle ${id}`);
    this.unequip(character);
    const body = HairLibrary.findBody(character);
    const fit = opts.fit || this.detectFit(character);

    // geometry in this body's shape: bake its morph target into the positions
    const geo = t.geometry.clone();
    const dict = t.morphTargetDictionary || {};
    if (fit !== this.index.canonical && dict[fit] !== undefined) {
      const pos = geo.getAttribute('position');
      const d = geo.morphAttributes.position[dict[fit]];
      const rel = geo.morphTargetsRelative;
      for (let i = 0; i < pos.count; i++) {
        if (rel) pos.setXYZ(i, pos.getX(i) + d.getX(i), pos.getY(i) + d.getY(i), pos.getZ(i) + d.getZ(i));
        else pos.setXYZ(i, d.getX(i), d.getY(i), d.getZ(i));
      }
      pos.needsUpdate = true;
    }
    geo.morphAttributes = {};
    geo.computeBoundingBox(); geo.computeBoundingSphere();

    const mat = t.material.clone();
    mat.color = this.color(opts.color || this.index.default_color);
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.name = 'Hair_' + id;
    mesh.frustumCulled = false;
    mesh.userData.style = id;
    mesh.userData.fit = fit;

    // bind to the body's own bones and bind pose
    const still = () => {
      if (!character.userData._hairStill) {
        const b = new THREE.Bone(); b.name = 'hair_still_bone'; body.parent.add(b);
        character.userData._hairStill = b;
      }
      return character.userData._hairStill;
    };
    const bones = [], inverses = [];
    t.skeleton.bones.forEach((tb, k) => {
      const i = body.skeleton.bones.findIndex((b) => b.name === tb.name);
      if (i >= 0) { bones.push(body.skeleton.bones[i]); inverses.push(body.skeleton.boneInverses[i].clone()); }
      else { bones.push(still()); inverses.push(new THREE.Matrix4()); }
    });
    body.parent.add(mesh);
    mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion); mesh.scale.copy(body.scale);
    mesh.bind(new THREE.Skeleton(bones, inverses), body.bindMatrix.clone());

    // the first guy has his own hair mesh: hide it while a library style is on
    const own = character.getObjectByName('Hair');
    if (own && own !== mesh && opts.keepOwnHair !== true) { own.userData._hiddenByLibrary = own.visible; own.visible = false; }

    const style = this.styles.find((s) => s.id === id);
    const motion = new HairMotion(character, this.index.fit_info[fit].capsules, this.index.motion);
    if (style?.swing) motion.attach(mesh);
    const piece = new HairPiece(this, character, mesh, motion, id, fit);
    character.userData.hair = piece;
    return piece;
  }

  unequip(character) {
    const p = character.userData.hair;
    if (p) p.dispose();
    const own = character.getObjectByName('Hair');
    if (own && own.userData._hiddenByLibrary !== undefined) { own.visible = own.userData._hiddenByLibrary; delete own.userData._hiddenByLibrary; }
    delete character.userData.hair;
  }
}

export class HairPiece {
  constructor(lib, character, mesh, motion, id, fit) {
    Object.assign(this, { lib, character, mesh, motion, id, fit });
  }
  setColor(c) { this.mesh.material.color.copy(this.lib.color(c)); }
  update(dt) { this.motion.update(dt); }
  dispose() {
    this.motion.detach(this.mesh);
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

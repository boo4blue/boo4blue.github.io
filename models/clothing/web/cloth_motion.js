// Cloth motion for long skirts (coats, robes, kimono, kilts, capes) in three.js.
//
// Garments that can swing carry a '_swing' vertex attribute (0 at the waist, 1 at the
// hem). For those, this file patches the material's vertex shader so that after
// skinning each skirt vertex
//   1) is pushed out of four tapered capsules around the thighs and shins, so knees
//      and shins never poke through the cloth (the same capsules Blender uses for the
//      renders: catalog/index 'cloth.capsules'), and
//   2) is offset by a spring that lags behind the hips, so the hem swings when he
//      walks, turns or stops.
//
// Usage (clothing.js does this for you): call guy.update(dt) once per frame.
// Settings (catalog/index 'cloth.settings'): stiffness, damping, max, inertia.

import * as THREE from 'three';

const DEFAULTS = { stiffness: 60, damping: 9, max: 0.10, inertia: 0.3, push_full_at: 0.15 };
const N_CAPS = 4;

// shared GLSL: push p out of a tapered capsule a-b (radii ra, rb)
const GLSL = /* glsl */`
attribute float _swing;
uniform vec3 uCapA[${N_CAPS}];
uniform vec3 uCapB[${N_CAPS}];
uniform vec2 uCapR[${N_CAPS}];
uniform vec3 uSwing;
uniform float uPushFull;
vec3 capPush(vec3 p, vec3 a, vec3 b, vec2 r) {
  vec3 ba = b - a;
  float h = clamp(dot(p - a, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  vec3 c = a + ba * h;
  vec3 d = p - c;
  float L = length(d);
  float R = mix(r.x, r.y, h);
  if (L < R && L > 1e-5) p = c + d / L * R;
  return p;
}
`;

export function pushOutCPU(p, caps) {
  // same as capPush in the shader, for tests (p, caps in the mesh's local space)
  const out = p.clone();
  for (const c of caps) {
    const ba = c.b.clone().sub(c.a);
    const h = THREE.MathUtils.clamp(out.clone().sub(c.a).dot(ba) / Math.max(ba.lengthSq(), 1e-8), 0, 1);
    const cc = c.a.clone().addScaledVector(ba, h);
    const d = out.clone().sub(cc);
    const L = d.length();
    const R = c.ra + (c.rb - c.ra) * h;
    if (L < R && L > 1e-5) out.copy(cc).addScaledVector(d, R / L);
  }
  return out;
}

export class ClothMotion {
  constructor(character, cloth) {
    this.ch = character;
    this.caps = (cloth?.capsules || []).map((c) => ({
      bone: character.model.getObjectByName(c.bone.replace(':', '')),
      tail: character.model.getObjectByName(c.tail.replace(':', '')),
      ra: c.ra, rb: c.rb,
    })).filter((c) => c.bone && c.tail);
    this.s = { ...DEFAULTS, ...(cloth?.settings || {}) };
    this.hips = character.model.getObjectByName('mixamorigHips');
    this.meshes = new Set();
    this.offset = new THREE.Vector3();     // world-space lag of the hem
    this.vel = new THREE.Vector3();
    this.prev = null;
    this._v = new THREE.Vector3(); this._m = new THREE.Matrix4();
  }

  // give a skirt mesh its own patched material (one per character and look)
  attach(mesh) {
    if (!mesh.geometry.getAttribute('_swing') || !this.caps.length) return;
    this.meshes.add(mesh);
    this.patch(mesh);
  }

  patch(mesh) {
    const src = mesh.material;
    if (src.userData.clothFor === mesh.uuid) return;
    const mat = src.clone();
    mat.userData.clothFor = mesh.uuid;
    const uniforms = {
      uCapA: { value: Array.from({ length: N_CAPS }, () => new THREE.Vector3()) },
      uCapB: { value: Array.from({ length: N_CAPS }, () => new THREE.Vector3()) },
      uCapR: { value: Array.from({ length: N_CAPS }, () => new THREE.Vector2()) },
      uSwing: { value: new THREE.Vector3() },
      uPushFull: { value: this.s.push_full_at ?? 0.15 },
    };
    mat.userData.cloth = uniforms;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = GLSL + shader.vertexShader.replace(
        '#include <skinning_vertex>',
        `#include <skinning_vertex>
        if (_swing > 0.0) {
          transformed += uSwing * _swing;
          float cmK = clamp(_swing / uPushFull, 0.0, 1.0);
          vec3 cmQ = transformed;
          for (int i = 0; i < ${N_CAPS}; i++) cmQ = capPush(cmQ, uCapA[i], uCapB[i], uCapR[i]);
          transformed = mix(transformed, cmQ, cmK);
        }`);
    };
    mat.customProgramCacheKey = () => 'cloth_motion_v1';
    mesh.material = mat;
  }

  detach(mesh) { this.meshes.delete(mesh); }

  update(dt) {
    if (!this.meshes.size || !this.hips) return;
    dt = Math.min(Math.max(dt, 0), 0.05);
    this.ch.root.updateMatrixWorld(true);
    // spring: the hem keeps its place in the world for a moment, then catches up
    const p = this.hips.getWorldPosition(this._v).clone();
    if (this.prev) {
      const dp = p.clone().sub(this.prev);
      dp.y = 0;                               // only sideways and forward moves swing the hem
      this.offset.addScaledVector(dp, -this.s.inertia);
      const acc = this.offset.clone().multiplyScalar(-this.s.stiffness).addScaledVector(this.vel, -this.s.damping);
      this.vel.addScaledVector(acc, dt);
      this.offset.addScaledVector(this.vel, dt);
      if (this.offset.length() > this.s.max) this.offset.setLength(this.s.max);
    }
    this.prev = p;
    const wa = this.caps.map((c) => c.bone.getWorldPosition(new THREE.Vector3()));
    const wb = this.caps.map((c) => c.tail.getWorldPosition(new THREE.Vector3()));
    for (const mesh of this.meshes) {
      if (!mesh.visible) continue;
      this.patch(mesh);                       // a look change swaps the material
      const u = mesh.material.userData.cloth;
      const inv = this._m.copy(mesh.matrixWorld).invert();
      const k = 1 / mesh.matrixWorld.getMaxScaleOnAxis();   // radii are in metres, the mesh may be scaled
      this.caps.forEach((c, i) => {
        u.uCapA.value[i].copy(wa[i]).applyMatrix4(inv);
        u.uCapB.value[i].copy(wb[i]).applyMatrix4(inv);
        u.uCapR.value[i].set(c.ra * k, c.rb * k);
      });
      // the hem's lag, as a vector in the mesh's own space
      const p0 = p.clone().applyMatrix4(inv);
      u.uSwing.value.copy(p).add(this.offset).applyMatrix4(inv).sub(p0);
    }
  }
}

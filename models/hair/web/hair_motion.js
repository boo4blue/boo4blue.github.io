// Hair motion for long hairstyles in three.js.
//
// Hair that can sway carries a '_swing' vertex attribute (0 at the scalp, 1 at
// the ends). For those meshes this file patches the material's vertex shader so
// that after skinning each swinging vertex
//   1) is offset by a spring that lags behind the head, so long hair sways when
//      the character turns, walks or stops, and
//   2) is pushed out of four tapered capsules around the shoulders and upper
//      arms, so it stays outside them when the arms move.
// Capsule sizes are measured per body (hair_index.json 'fit_info'); spring
// settings are in hair_index.json 'motion'.
//
// Usage (hair.js does this for you): call piece.update(dt) once per frame.

import * as THREE from 'three';

const DEFAULTS = { stiffness: 55, damping: 8, max: 0.07, inertia: 0.35, pendulum: [0, -0.2, -0.08], push_full_at: 0.12 };
const N_CAPS = 4;

const GLSL = /* glsl */`
attribute float _swing;
uniform vec3 uHCapA[${N_CAPS}];
uniform vec3 uHCapB[${N_CAPS}];
uniform vec2 uHCapR[${N_CAPS}];
uniform vec3 uHSwing;
uniform float uHPushFull;
vec3 hairCapPush(vec3 p, vec3 a, vec3 b, vec2 r) {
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

// same as the shader, on the CPU (for tests). p and caps in the mesh's own space
export function hairPushCPU(p, swing, offset, caps, pushFull = DEFAULTS.push_full_at) {
  const v = p.clone().addScaledVector(offset, swing);
  const q = v.clone();
  for (const c of caps) {
    const ba = c.b.clone().sub(c.a);
    const h = THREE.MathUtils.clamp(q.clone().sub(c.a).dot(ba) / Math.max(ba.lengthSq(), 1e-8), 0, 1);
    const cc = c.a.clone().addScaledVector(ba, h);
    const d = q.clone().sub(cc);
    const L = d.length();
    const R = c.ra + (c.rb - c.ra) * h;
    if (L < R && L > 1e-5) q.copy(cc).addScaledVector(d, R / L);
  }
  return v.lerp(q, Math.min(swing / pushFull, 1));
}

export class HairMotion {
  // model: the character's root object; capsules: fit_info[fit].capsules; settings: index.motion
  constructor(model, capsules = [], settings = {}) {
    this.s = { ...DEFAULTS, ...settings };
    const find = (n) => model.getObjectByName(n.replace(':', ''));
    this.caps = capsules.slice(0, N_CAPS).map((c) => ({ bone: find(c.bone), tail: find(c.tail), ra: c.ra, rb: c.rb }))
      .filter((c) => c.bone && c.tail);
    this.head = find('mixamorig:Head');
    this.meshes = new Set();
    this.offset = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.prev = null;
    this.local = null;          // the pendulum point in the head bone's space
    this._m = new THREE.Matrix4();
  }

  attach(mesh) {
    if (!mesh.geometry.getAttribute('_swing') || !this.head) return;
    const mat = mesh.material.clone();
    const u = {
      uHCapA: { value: Array.from({ length: N_CAPS }, () => new THREE.Vector3(0, -99, 0)) },
      uHCapB: { value: Array.from({ length: N_CAPS }, () => new THREE.Vector3(0, -99, 0)) },
      uHCapR: { value: Array.from({ length: N_CAPS }, () => new THREE.Vector2()) },
      uHSwing: { value: new THREE.Vector3() },
      uHPushFull: { value: this.s.push_full_at },
    };
    mat.userData.hair = u;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      shader.vertexShader = GLSL + shader.vertexShader.replace(
        '#include <skinning_vertex>',
        `#include <skinning_vertex>
        if (_swing > 0.0) {
          transformed += uHSwing * _swing;
          float hk = clamp(_swing / uHPushFull, 0.0, 1.0);
          vec3 hq = transformed;
          for (int i = 0; i < ${N_CAPS}; i++) hq = hairCapPush(hq, uHCapA[i], uHCapB[i], uHCapR[i]);
          transformed = mix(transformed, hq, hk);
        }`);
    };
    mat.customProgramCacheKey = () => 'hair_motion_v1';
    mesh.material = mat;
    this.meshes.add(mesh);
  }

  detach(mesh) { this.meshes.delete(mesh); }

  // the point the spring follows (world space)
  pendulum(out = new THREE.Vector3()) {
    this.head.updateWorldMatrix(true, false);
    if (!this.local) {
      const hp = this.head.getWorldPosition(new THREE.Vector3());
      const p = hp.clone().add(new THREE.Vector3(...this.s.pendulum));
      this.local = this.head.worldToLocal(p);
    }
    return out.copy(this.local).applyMatrix4(this.head.matrixWorld);
  }

  update(dt) {
    if (!this.meshes.size) return;
    dt = Math.min(Math.max(dt, 0), 0.05);
    const p = this.pendulum();
    if (this.prev) {
      const dp = p.clone().sub(this.prev);
      this.offset.addScaledVector(dp, -this.s.inertia);
      const acc = this.offset.clone().multiplyScalar(-this.s.stiffness).addScaledVector(this.vel, -this.s.damping);
      this.vel.addScaledVector(acc, dt);
      this.offset.addScaledVector(this.vel, dt);
      if (this.offset.length() > this.s.max) this.offset.setLength(this.s.max);
    }
    this.prev = p.clone();
    const wa = this.caps.map((c) => c.bone.getWorldPosition(new THREE.Vector3()));
    const wb = this.caps.map((c) => c.tail.getWorldPosition(new THREE.Vector3()));
    for (const mesh of this.meshes) {
      if (!mesh.visible) continue;
      const u = mesh.material.userData.hair;
      mesh.updateWorldMatrix(true, false);
      const inv = this._m.copy(mesh.matrixWorld).invert();
      const k = 1 / mesh.matrixWorld.getMaxScaleOnAxis();
      this.caps.forEach((c, i) => {
        u.uHCapA.value[i].copy(wa[i]).applyMatrix4(inv);
        u.uHCapB.value[i].copy(wb[i]).applyMatrix4(inv);
        u.uHCapR.value[i].set(c.ra * k, c.rb * k);
      });
      const p0 = p.clone().applyMatrix4(inv);
      u.uHSwing.value.copy(p).add(this.offset).applyMatrix4(inv).sub(p0);
    }
  }
}

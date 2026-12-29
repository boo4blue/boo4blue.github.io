// Builds a place he can be in: solid shapes that never move, joined into a few big meshes so a phone can draw them, and machines that do move.
import * as THREE from 'three';
import { merge, quat } from './math.js';
import { FILTER } from './ragdoll.js';

export class Place {
  constructor(env) { this.env = env; this.R = env.R; this.w = env.world; this.group = new THREE.Group(); env.scene.add(this.group); this.fixed = this.w.createRigidBody(this.R.RigidBodyDesc.fixed()); this.bodies = [this.fixed]; this.parts = new Map(); this.movers = []; this.anim = []; }
  // a shape that is only seen. o.rot turns it, o.flat means it throws no shadow
  look(geo, mat, x = 0, y = 0, z = 0, o = {}) { const g = geo.index ? geo : (() => { const n = geo.attributes.position.count; geo.setIndex([...Array(n).keys()]); return geo; })(); if (o.rot) g.applyQuaternion(quat(...o.rot)); g.translate(x, y, z); const k = o.flat ? 1 : 0, key = mat.uuid + k; let p = this.parts.get(key); if (!p) this.parts.set(key, p = { mat, flat: k, L: [] }); p.L.push(g); return g; }
  // a shape that is only felt
  feel(desc, x, y, z, o = {}) { const d = desc.setTranslation(x, y, z).setFriction(o.friction ?? .85).setRestitution(o.bounce ?? .05).setCollisionGroups(FILTER.world); if (o.friction < .4) d.setFrictionCombineRule(this.R.CoefficientCombineRule.Min); if (o.rot) d.setRotation(quat(...o.rot)); const c = this.w.createCollider(d, this.fixed); c.surface = o.surface || 'wall'; return c; }
  box(x, y, z, sx, sy, sz, mat, o = {}) { if (mat) this.look(new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, o); if (!o.ghost) { const c = this.feel(this.R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2), x, y, z, o); c.big = o.surface !== 'glass' && sy >= 2.4 && Math.max(sx, sz) >= 2.4; } }
  rod(x, y, z, r, h, mat, o = {}) { if (mat) this.look(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg || 18), mat, x, y, z, o); if (!o.ghost) this.feel(this.R.ColliderDesc.cylinder(h / 2, r), x, y, z, o); }
  // any surface, solid on its real shape
  sheet(geo, mat, o = {}) { const g = this.look(geo, mat, 0, 0, 0, o); return this.feel(this.R.ColliderDesc.trimesh(new Float32Array(g.attributes.position.array), new Uint32Array(g.index.array)), 0, 0, 0, o); }
  // something with its own drawing that changes: water, lava, glowing floors
  live(mesh) { this.group.add(mesh); return mesh; }
  // a machine part. mesh follows the solid shape, which pushes him with its real speed
  mover(name, mesh, shapes, at, o = {}) {
    const R = this.R, d = o.free ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.kinematicPositionBased(), b = this.w.createRigidBody(d.setTranslation(at.x, at.y, at.z).setCcdEnabled(!!o.free)); this.bodies.push(b); this.group.add(mesh); mesh.position.copy(at); mesh.traverse(m => { if (m.isMesh) { m.castShadow = !o.noCast; m.receiveShadow = true; } });
    const m = { name, mesh, b, at: at.clone(), free: !!o.free, hard: o.hard ?? 1, cols: [], mass: o.mass }; for (const s of shapes) { s.setCollisionGroups(o.free ? FILTER.roller : FILTER.mover).setFriction(o.friction ?? .7).setRestitution(o.bounce ?? .05); if (o.mass) s.setMass(o.mass / shapes.length); const c = this.w.createCollider(s, b); c.mover = m; m.cols.push(c); }
    m.go = (p, q) => { if (p) b.setNextKinematicTranslation(p); if (q) b.setNextKinematicRotation(q); }; m.solid = on => { if (m.off === !on) return; m.off = !on; for (const c of m.cols) c.setEnabled(on); }; this.movers.push(m); return m;
  }
  sync() { for (const m of this.movers) { m.mesh.position.copy(m.b.translation()); m.mesh.quaternion.copy(m.b.rotation()); } }
  // where every machine part is, for the replay
  snap() { const a = new Float32Array(this.movers.length * 7); this.movers.forEach((m, i) => { const p = m.b.translation(), q = m.b.rotation(); a.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7); }); return a; }
  pose(a, b, k) { const q = new THREE.Quaternion(), r = new THREE.Quaternion(); this.movers.forEach((m, i) => { const o = i * 7; m.mesh.position.set(a[o] + (b[o] - a[o]) * k, a[o + 1] + (b[o + 1] - a[o + 1]) * k, a[o + 2] + (b[o + 2] - a[o + 2]) * k); m.mesh.quaternion.copy(q.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]).slerp(r.set(b[o + 3], b[o + 4], b[o + 5], b[o + 6]), k)); }); }
  done() { for (const p of this.parts.values()) { const m = new THREE.Mesh(merge(p.L), p.mat); m.castShadow = !p.flat; m.receiveShadow = true; this.group.add(m); for (const g of p.L) g.dispose(); } this.parts.clear(); return this; }
  remove() { this.group.removeFromParent(); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const b of this.bodies) this.w.removeRigidBody(b); }
}

// several simple shapes made into one: [geometry, x, y, z, turn x, turn y, turn z]
export const join = L => merge(L.map(([g, x = 0, y = 0, z = 0, a = 0, b = 0, c = 0]) => { g.applyQuaternion(quat(a, b, c)); g.translate(x, y, z); return g; }));
export const mesh = (g, m) => new THREE.Mesh(g, m);

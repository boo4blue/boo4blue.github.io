// Your hand. Takes hold of the exact spot you touch, on him or on a thing, and drags it with real force.
import { live } from './settings.js';
import * as THREE from 'three';
import { V, cl, v3, q4 } from './math.js';
import { GRAB } from './tuning.js';
import { ROOM } from './world.js';
export class Grab {
  constructor(game) { this.g = game; this.isHim = false; this.who = null; this.obj = null; this.world = null; this.spin = 0; }
  get active() { return !!this.who || !!this.obj; }
  // who is the game view of the person you hold: his own, or the clone's
  him(hit, who = this.g) { this.who = who; this.isHim = who === this.g; this.seg = hit.seg; this.rest = hit.rest.clone(); this.start(hit.point); who.C.vit.fear = Math.min(1, who.C.vit.fear + .1); }
  thing(hit) { this.obj = hit.obj; const b = hit.obj.body; this.local = hit.point.clone().sub(v3(b.translation())).applyQuaternion(q4(b.rotation()).invert()); this.start(hit.point); this.pull = 0; }
  start(p) { this.g.view.spot = null; this.world = p.clone(); this.goal = p.clone(); this.soft = p.clone(); this.gv = V(); this.off = V(); this.raw = p.clone(); if (live.buzz) try { navigator.vibrate?.(12); } catch { /* not allowed */ } const c = this.g.env.camera, f = c.getWorldDirection(V()); this.depth = p.clone().sub(c.position).dot(f); }
  // the hand slides on a plane facing you
  aim(ray) { const c = this.g.env.camera, f = c.getWorldDirection(V()); this.depth = cl(this.raw.clone().sub(c.position).dot(f), .4, 60); const k = this.depth / Math.max(.15, ray.ray.direction.dot(f)); this.raw.copy(ray.ray.origin).addScaledVector(ray.ray.direction, k); this.goal.copy(this.raw).add(this.off); const H = ROOM.half - .4; this.goal.x = cl(this.goal.x, -H, H); this.goal.z = cl(this.goal.z, -H, H); this.goal.y = cl(this.goal.y, ROOM.low + .02, ROOM.top); }
  // slide it over the floor: right and forward as you see it, in pixels
  slide(dx, dy) { const c = this.g.env.camera, k = 2 * this.depth * Math.tan(c.fov / 114.6) / innerHeight * GRAB.slide * live.push, f = c.getWorldDirection(V()).setY(0); if (f.lengthSq() < .01) f.set(0, 1, 0).applyQuaternion(c.quaternion).setY(0); f.normalize(); const H = ROOM.half - .4, o = this.off.addScaledVector(V(-f.z, 0, f.x), dx * k).addScaledVector(f, -dy * k); o.x = cl(o.x, -H - this.raw.x, H - this.raw.x); o.z = cl(o.z, -H - this.raw.z, H - this.raw.z); }
  // turn it by hand
  twist(a) { const g = this.g, f = g.env.camera.getWorldDirection(V()); const go = b => { const w = v3(b.angvel()); b.setAngvel(w.lerp(f.clone().multiplyScalar(-a * 60), .5), true); }; if (this.who) for (const n of ['chest', 'pelvis', this.seg]) { const s = this.who.C.rag.seg[n]; if (s?.b) go(s.b); } else if (this.obj) go(this.obj.body); }
  push(d) { const was = this.depth; this.depth = cl(this.depth + d, .5, 40); if (this.goal) { const c = this.g.env.camera.position; this.raw.sub(c).multiplyScalar(this.depth / was).add(c); this.goal.copy(this.raw).add(this.off); this.goal.y = Math.max(ROOM.low + .02, this.goal.y); } }
  end() { this.g.view.steady?.(); this.isHim = false; this.who = null; this.obj = null; this.world = null; this.seg = null; this.spin = 0; }
  step(dt) {
    if (!this.active) return; { const last = this.soft.clone(); this.soft.lerp(this.goal, 1 - Math.exp(-dt * GRAB.follow)); this.gv.lerp(this.soft.clone().sub(last).divideScalar(Math.max(dt, 1e-3)), .3); } const g = this.g, him = !!this.who, C = this.who?.C; if (him && !C) return this.end(); const b = him ? C.rag.seg[this.seg]?.b : this.obj.body; if (!b || (!him && (this.obj.foe ? this.obj.dead : !g.objects.list.includes(this.obj)))) return this.end();
    const p = him ? C.rag.toWorld(this.seg, this.rest) : this.local.clone().applyQuaternion(q4(b.rotation())).add(v3(b.translation())); this.world = p; const want = this.soft.clone().sub(p).multiplyScalar(GRAB.pull).addScaledVector(this.gv, GRAB.lead).clampLength(0, GRAB.maxSpeed), v = him ? C.rag.velAt(this.seg, p) : g.objects.velAt(this.obj, p), on = him && C.rag.seg[this.seg].on, M = him ? (on ? C.mass * GRAB.share : b.mass() * 1.4) : b.mass() * (this.obj.stuck ? 1 : .8), F = want.sub(v).multiplyScalar(M).add(V(0, 9.81 * dt * (him && on ? C.mass : b.mass()), 0)).clampLength(0, (him ? GRAB.force : GRAB.objectForce) * dt * live.hand); b.applyImpulseAtPoint(F, p, true);
    if (!him) { const w = b.angvel(); b.setAngvel({ x: w.x * .93, y: w.y * .93, z: w.z * .93 }, true); if (this.obj.stuck) { const s = this.obj.stuck, d = this.goal.distanceTo(p); if (g.time - s.t > .35 && d > .28) { this.pull += dt * d; if (this.pull > .10) g.objects.unstick(this.obj); } } }
    if (this.spin) { const f = g.env.camera.getWorldDirection(V()); if (him) { const c = p; for (const n of C.rag.names()) { const s = C.rag.seg[n]; if (!s.on && on) continue; const r = C.rag.pos(n).sub(c), w = f.clone().multiplyScalar(this.spin * GRAB.spin * live.spin), t = w.clone().cross(r), cv = v3(s.b.linvel()); s.b.setLinvel(cv.lerp(t.add(v), .10), true); const a = v3(s.b.angvel()); s.b.setAngvel(a.lerp(w, .10), true); } } else b.setAngvel(f.multiplyScalar(this.spin * GRAB.spin * live.spin), true); }
  }
}

// Nails that go through him into what is behind: floor, wall or a piece of furniture. They hold that part there
// until you drag him hard enough, or he is strong enough to pull himself off. A nail holds as hard as the gun's
// Strength slider was set, and more nails hold more. Pulling tires the muscles he pulls with.
import * as THREE from 'three';
import { V, v3, q4, rnd } from './math.js';
import { NAIL as K } from './tuning.js';

const WORLD = (0xffff << 16) | 1, UP = V(0, 1, 0);
export class Nails {
  constructor(g) { this.g = g; this.list = []; this.pullT = 0; this.on = null; this.rest = false; this.tugT = 0; }
  // what is close enough behind the hit spot: along the nail first, then straight under it
  behind(at, d, P) {
    const g = this.g;
    for (const [dir, far] of [[d, K.reach * (.6 + .4 * P)], [V(0, -1, 0), K.under]]) {
      const w = g.world.castRay(new g.R.Ray(at, dir), far, true, undefined, WORLD), ray = new THREE.Raycaster(at, dir, 0, far), o = g.objects.pick(ray);
      const solid = o && !o.obj.small && !o.obj.stuck && !o.obj.held && o.obj.body.mass() >= K.holds;
      if (solid && (!w || o.dist < w.timeOfImpact)) return { p: at.clone().addScaledVector(dir, o.dist), obj: o.obj };
      if (w) return { p: at.clone().addScaledVector(dir, w.timeOfImpact), obj: null };
    }
    return null;
  }
  // him: what the pick gave ({ seg, point }), d: the way the nail flies. true = it pinned him
  drive(him, d, P = 1) {
    const g = this.g, s = g.C?.rag.seg[him.seg]; if (!s?.b || this.list.length >= K.max || this.list.filter(n => n.seg === him.seg).length >= K.perPart) return false;
    const at = him.point.clone(), hit = this.behind(at, d, P); if (!hit) return false;
    const inv = q4(s.b.rotation()).invert(), local = at.clone().sub(v3(s.b.translation())).applyQuaternion(inv);
    const mesh = this.look(P); g.env.scene.add(mesh);
    const n = { seg: him.seg, hold: P, loose: 0, b: s.b, local, from: at, to: hit.p, obj: hit.obj, t: 0, j: null, anchor: null, mesh, turn: inv.multiply(new THREE.Quaternion().setFromUnitVectors(UP, d)) };
    if (hit.obj) { const q = q4(hit.obj.body.rotation()).invert(), c = v3(hit.obj.body.translation()); n.a0 = at.clone().sub(c).applyQuaternion(q); n.a1 = hit.p.clone().sub(c).applyQuaternion(q); }
    else { n.anchor = g.world.createRigidBody(g.R.RigidBodyDesc.fixed().setTranslation(at.x, at.y, at.z)); }
    this.join(n, 0); this.list.push(n); this.rest = false;
    g.sound.wood(hit.p, .8); g.say(hit.obj ? `Nailed to the ${hit.obj.name}` : hit.p.y < (g.brain?.ground ?? 0) + .08 ? 'Nailed to the floor' : 'Nailed to the wall');
    return true;
  }
  look(P) {
    this.mat ??= new THREE.MeshStandardMaterial({ color: '#c3cad4', metalness: .8, roughness: .35 });
    this.shank ??= new THREE.CylinderGeometry(.0045, .002, .11, 8).translate(0, .045, 0);
    this.head ??= new THREE.CylinderGeometry(.022, .022, .008, 12).translate(0, -.012, 0);
    // harder shot: a longer length of nail buried in what is behind him
    const shank = new THREE.Mesh(this.shank, this.mat); shank.scale.y = .7 + .4 * P; return new THREE.Group().add(shank, new THREE.Mesh(this.head, this.mat));
  }
  // k: how far it has been driven home, 0..1
  join(n, k) {
    const g = this.g, zero = { x: 0, y: 0, z: 0 };
    if (n.anchor) { n.anchor.setTranslation(n.from.clone().lerp(n.to, k), true); n.j ??= g.world.createImpulseJoint(g.R.JointData.spherical(zero, n.local), n.anchor, n.b, true); return; }
    if (n.j?.isValid()) g.world.removeImpulseJoint(n.j, true);
    n.j = g.world.createImpulseJoint(g.R.JointData.spherical(n.a0.clone().lerp(n.a1, k), n.local), n.obj.body, n.b, true); n.j.setContactsEnabled(false);
  }
  out(n, torn) {
    const g = this.g; this.list = this.list.filter(x => x !== n); n.mesh.removeFromParent();
    if (n.j?.isValid()) g.world.removeImpulseJoint(n.j, true); if (n.anchor) g.world.removeRigidBody(n.anchor);
    if (torn && g.C?.rag.seg[n.seg]) { const at = v3(n.b.translation()).add(n.local.clone().applyQuaternion(q4(n.b.rotation()))); g.fx.blood(at, V(rnd(-.3, .3), .6, rnd(-.3, .3)), 12, 1.6); g.sound.slice(at, .7); g.C.vit.hurtPain(K.ripPain); g.say(torn === 'self' ? 'He pulled himself off a nail' : 'You tore a nail out'); }
  }
  clear() { for (const n of [...this.list]) this.out(n); this.pullT = 0; this.on = null; this.rest = false; }
  tick(dt) {
    const g = this.g, C = g.C; if (!C || !this.list.length) { this.pullT = 0; this.on = null; return; }
    for (const n of [...this.list]) {
      if (n.obj && (n.obj.gone || !g.objects.list.includes(n.obj))) { this.out(n); continue; }
      if (n.t < K.drive) { n.t += dt; this.join(n, Math.min(1, n.t / K.drive)); }
      const q = q4(n.b.rotation()); n.mesh.position.copy(n.local).applyQuaternion(q).add(v3(n.b.translation())); n.mesh.quaternion.copy(q).multiply(n.turn);
    }
    // you drag him hard: the nail nearest your fingers tears out. A deeper nail takes a longer, harder pull
    const G = g.grab, near = G.isHim && G.goal && G.world ? [...this.list].sort((a, b) => a.mesh.position.distanceTo(G.world) - b.mesh.position.distanceTo(G.world))[0] : null;
    this.pullT = near && G.goal.distanceTo(G.world) > K.pull * (.6 + .4 * near.hold) ? this.pullT + dt : 0;
    if (near && this.pullT > K.pullTime * (.5 + .5 * near.hold)) { this.pullT = 0; this.out(near, true); }
    this.struggle(dt);
  }
  // the muscles he pulls a part free with
  uses(seg) {
    const k = seg.slice(0, 2), s = seg[3];
    if (k === 'HA' || k === 'FA') return ['arm' + s, 'grip' + s, 'shoulders'];
    if (k === 'UA') return ['arm' + s, 'shoulders', 'back'];
    if (k === 'TH' || k === 'SH' || k === 'FT') return ['leg' + s, 'core'];
    return ['core', 'back', 'shoulders'];
  }
  // what it takes to get this one out: every nail in that part counts fully, the rest of them a little
  need(n) { return K.need * this.list.reduce((a, x) => a + x.hold * (x.seg === n.seg ? 1 : K.spread), 0); }
  has(n) { const M = this.g.C.muscles, L = this.uses(n.seg); return L.reduce((a, k) => a + M.now(k), 0) / L.length * (1 + K.fear * (this.g.C.vit.fear || 0)); }
  // awake, he picks the easiest nail and heaves at it until it gives or his muscles do
  struggle(dt) {
    const g = this.g, C = g.C, v = C.vit; if (v.dead || v.frozen || v.awake < .5 || !this.list.length) { this.on = null; return; }
    const M = C.muscles, ease = n => this.has(n) - this.need(n);
    if (!this.list.includes(this.on)) this.on = [...this.list].sort((a, b) => ease(b) - ease(a))[0];
    const n = this.on, L = this.uses(n.seg), left = Math.min(...L.map(k => M.e[k]));
    if (this.rest) { if (left < K.again) return; this.rest = false; this.on = null; return; }
    if (left < K.spent) { this.rest = true; g.say('His muscles gave out. He is still nailed'); return; }
    const has = this.has(n), need = this.need(n), ratio = Math.min(1.1, need / Math.max(.05, has));
    for (const k of L) M.use(k, K.effort * ratio, dt);
    if (has > need) n.loose += (has - need) * K.work * dt; else n.loose = Math.max(0, n.loose - .05 * dt);
    if ((this.tugT -= dt) <= 0) {
      this.tugT = rnd(.6, 1.1); const away = n.from.clone().sub(n.to); if (away.lengthSq() < 1e-4) away.set(0, 1, 0); away.normalize();
      n.b.applyImpulse(away.multiplyScalar(n.b.mass() * K.tug), true); v.hurtPain(.02);
      g.say(`Pulling: needs ${Math.round(need * 100)}%, has ${Math.round(has * 100)}%`);
    }
    if (n.loose >= 1) { this.on = null; this.out(n, 'self'); }
  }
}

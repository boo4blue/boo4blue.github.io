// His bones as physics: 15 solid pieces joined together. Pieces can be split, joints can be broken or torn off.
import * as THREE from 'three';
import { V, cl, ss, RAD, v3, q4, turn } from './math.js';
import { BODY, PHYS } from './tuning.js';
import { limbR, limbLine } from './shape.js';

export const GROUP = { world: 1, object: 2, core: 4, limb: 8, upper: 16, piece: 32, shard: 64, mover: 128, foe: 256, twin: 512 };
const mask = (m, f) => ((m << 16) | f) >>> 0;
export const FILTER = { world: mask(1, 0xffff), mover: mask(128, 0xffff & ~1), roller: mask(128, 0xffff), loose: mask(64, 1), object: mask(2, 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128 | 256 | 512), shard: mask(64, 1 | 2 | 4 | 8 | 16 | 128 | 512), core: mask(4, 1 | 2 | 8 | 32 | 64 | 128 | 256 | 512), limb: mask(8, 1 | 2 | 4 | 32 | 64 | 128 | 256 | 512), upper: mask(16, 1 | 2 | 32 | 64 | 128 | 256 | 512), piece: mask(32, 1 | 2 | 4 | 8 | 16 | 32 | 128 | 256 | 512) };
const TWIN = mask(512, 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128 | 256);
const SHARE = { head: .080, chest: .300, pelvis: .186, UA: .030, FA: .018, HA: .007, TH: .105, SH: .046, FT: .014 };
export const kindOf = n => n.length > 3 && n[2] === '_' ? n.slice(0, 2) : n.split('#')[0];
// how far a ball joint may swing (degrees) from its middle, and what the middle is (x turn)
const SWING = { chest: [38, 0], head: [42, 0], UA: [105, -30], HA: [60, 0], TH: [78, -38], FT: [38, 0] };

export class Ragdoll {
  constructor(R, world, sk, mass) {
    this.R = R; this.w = world; this.sk = sk; this.mass = mass; this.seg = {}; this.extra = 1; const J = sk.J, S = sk.S, b = sk.b;
    const add = (name, parent, joint, a, c, shape) => { this.seg[name] = { name, kind: kindOf(name), side: name[3] || '', parent, jp: joint, a, c, rest: a.clone().lerp(c, .5), shape, m: SHARE[kindOf(name)] * mass, kids: [], on: true, broken: 0, control: 1, u: [0, 1] }; if (parent) this.seg[parent].kids.push(name); };
    add('pelvis', null, null, J.pelvis.clone().add(V(0, -.10 * S)), J.pelvis.clone().add(V(0, .16 * S)), { box: [.40 + .10 * b.f1, .24, .28 + .12 * b.f1], r: .10 });
    add('chest', 'pelvis', J.spine, V(0, 2.02 * S, 0), V(0, 3.04 * S, 0), { box: [.46 + .10 * b.core.g, .46, .28 + .06 * b.core.g], r: .10 });
    add('head', 'chest', J.neck, J.head, J.head, { ball: .84 });
    for (const s of 'LR') {
      const sh = J['sh' + s], el = J['el' + s], wr = J['wr' + s], hd = J['hd' + s], hip = J['hip' + s], kn = J['kn' + s], an = J['an' + s], ft = J['ft' + s];
      add('UA_' + s, 'chest', sh, sh, el, { cap: limbR(0, .55, 90, b) * .95 }); add('FA_' + s, 'UA_' + s, el, el, wr, { cap: limbR(0, 1.35, 90, b) * .95 }); add('HA_' + s, 'FA_' + s, wr, wr, hd, { cap: .115 });
      add('TH_' + s, 'pelvis', hip, hip, kn, { cap: limbR(1, .5, 90, b) * .92 }); add('SH_' + s, 'TH_' + s, kn, kn, an, { cap: limbR(1, 1.35, 90, b) * .95 }); add('FT_' + s, 'SH_' + s, an, V(ft.x, .13 * S, -.02 * S), V(ft.x, .13 * S, .24 * S), { box: [.13, .10, .27], r: .03 });
    }
  }
  names() { return Object.keys(this.seg); }
  spawn(at, yaw = 0) { const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw); for (const n in this.seg) { const s = this.seg[n]; this.body(s, s.rest.clone().applyQuaternion(q).add(at), q); } for (const n in this.seg) if (this.seg[n].parent) this.join(this.seg[n]); return this; }
  body(s, p, q, v, w) {
    const R = this.R, d = R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(.05).setAngularDamping(BODY.looseDamp).setCcdEnabled(true); s.b = this.w.createRigidBody(d); if (v) s.b.setLinvel(v, true); if (w) s.b.setAngvel(w, true); this.collider(s); s.pv = V(); s.pw = V(); return s;
  }
  collider(s) {
    const R = this.R, S = this.sk.S, h = s.shape; let c; if (s.col) this.w.removeCollider(s.col, false);
    if (s.hull) c = R.ColliderDesc.convexHull(s.hull); if (c) { /* a cut or crushed piece has its own shape */ } else
    if (h.ball) c = R.ColliderDesc.ball(h.ball * S); else if (h.box) c = R.ColliderDesc.roundCuboid((h.box[0] - h.r) * S, (h.box[1] - h.r) * S, Math.max(.02, h.box[2] - h.r) * S, h.r * S); else { const L = s.a.distanceTo(s.c), r = Math.min(h.cap * S, L * .8 + .02), dir = s.c.clone().sub(s.a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir); c = R.ColliderDesc.capsule(Math.max(.004, L / 2 - r * .35), r).setRotation(q); }
    const g = !s.on ? 'piece' : s.kind === 'UA' || s.kind === 'TH' ? 'upper' : s.kind.length === 2 ? 'limb' : 'core'; c.setMass(s.m * this.extra).setFriction(s.kind === 'FT' ? 1.1 : .75).setRestitution(.04).setCollisionGroups(this.twin && s.on ? TWIN : FILTER[g]).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(60);
    s.col = this.w.createCollider(c, s.b); s.col.owner = s;
  }
  join(s) {
    const R = this.R, p = this.seg[s.parent], a1 = s.jp.clone().sub(p.rest), a2 = s.jp.clone().sub(s.rest); let j;
    if ((s.kind === 'FA' || s.kind === 'SH') && !s.floppy) { const dir = s.c.clone().sub(s.a).normalize(), f = s.kind === 'FA' ? V(0, 0, 1) : V(0, 0, -1), ax = V().crossVectors(dir, f).normalize(); s.axis = ax; j = this.w.createImpulseJoint(R.JointData.revolute(a1, a2, ax), p.b, s.b, true); j.setLimits(-.03, s.kind === 'FA' ? 2.5 : 2.45); } else j = this.w.createImpulseJoint(R.JointData.spherical(a1, a2), p.b, s.b, true);
    j.setContactsEnabled(false); s.j = j;
  }
  unjoin(s) { if (s.j) { this.w.removeImpulseJoint(s.j, true); s.j = null; } }
  // everything still connected to the head's side of the body
  under(name) { const o = [name]; for (const k of this.seg[name].kids) if (this.seg[k].j) o.push(...this.under(k)); return o; }
  letGo(names) { for (const n of names) { const s = this.seg[n]; s.on = false; s.col.setCollisionGroups(FILTER.piece); s.col.setFriction(.9); } }
  // break the joint above this piece
  detach(name) { const s = this.seg[name]; if (!s?.j) return null; const list = this.under(name); this.unjoin(s); const was = s.on; this.letGo(list); return was ? list : []; }
  // cut a piece in two at f (0..1 along it). the far half becomes a new piece that keeps the joints below
  split(name, f) {
    const s = this.seg[name], id = name.slice(0, 4) + '#' + (this.splitN = (this.splitN || 0) + 1), cut = s.a.clone().lerp(s.c, f), q = q4(s.b.rotation()), at = p => p.clone().sub(s.rest).applyQuaternion(q).add(v3(s.b.translation())), lv = s.b.linvel(), av = s.b.angvel(), wasOn = s.on;
    const n = { ...s, name: id, parent: null, jp: null, j: null, col: null, a: cut.clone(), c: s.c.clone(), rest: cut.clone().lerp(s.c, .5), m: s.m * (1 - f), kids: s.kids, of: name }; for (const k of n.kids) { const c = this.seg[k]; if (c.j) this.unjoin(c), c.rejoin = 1; c.parent = id; } this.seg[id] = n; const oldRest = s.rest.clone(); this.body(n, at(n.rest), q, lv, av);
    const np = at(cut.clone().lerp(s.a, .5)); s.c = cut; s.rest = s.a.clone().lerp(cut, .5); s.m *= f; s.kids = []; s.b.setTranslation(np, true); this.collider(s); if (s.j) { this.unjoin(s); this.join(s); } for (const k of n.kids) if (this.seg[k].rejoin) { this.seg[k].rejoin = 0; this.join(this.seg[k]); }
    const list = this.under(id); this.letGo(list); return { id, list: wasOn ? list : [] };
  }
  // cut one of the big pieces (hips, chest, head) in two. points are in his resting pose. joints go to the side they sit on
  cleave(name, keep, off, isOff) {
    const s = this.seg[name], id = name.split('#')[0] + '#' + (this.splitN = (this.splitN || 0) + 1), f = cl(off.length / (keep.length + off.length), .12, .88), hull = L => { const a = new Float32Array(L.length * 3); L.forEach((p, i) => { a[i * 3] = p.x - s.rest.x; a[i * 3 + 1] = p.y - s.rest.y; a[i * 3 + 2] = p.z - s.rest.z; }); return a; }, line = L => { let y0 = 9e9, y1 = -9e9, m = V(); for (const p of L) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); m.add(p); } m.divideScalar(L.length); return [V(m.x, y0, m.z), V(m.x, y1, m.z)]; };
    const p = v3(s.b.translation()), q = q4(s.b.rotation()), n = { ...s, name: id, parent: null, jp: null, j: null, col: null, m: s.m * f, kids: [], of: name, hull: hull(off) }; [n.a, n.c] = line(off); this.seg[id] = n; for (const k of [...s.kids]) { const c = this.seg[k]; if (k.startsWith('chest') || !c || !isOff(c.jp)) continue; const had = !!c.j; if (had) this.unjoin(c); s.kids = s.kids.filter(x => x !== k); n.kids.push(k); c.parent = id; if (had) c.again = 1; }
    this.body(n, p, q, s.b.linvel(), s.b.angvel()); s.m *= 1 - f; s.hull = hull(keep); [s.a, s.c] = line(keep); this.collider(s); for (const k of n.kids) if (this.seg[k].again) { this.seg[k].again = 0; this.join(this.seg[k]); } return id;
  }
  // a new joint between two pieces
  link(child, parent, at) { const c = this.seg[child]; if (c.j) this.unjoin(c); if (c.parent && this.seg[c.parent]) this.seg[c.parent].kids = this.seg[c.parent].kids.filter(x => x !== child); c.parent = parent; c.jp = at.clone(); this.seg[parent].kids.push(child); this.join(c); }
  // the solid shape after a crushing: the old one pushed flat
  flatten(name, m) { const s = this.seg[name], S = this.sk.S, h = s.shape, P = []; if (s.hull) for (let i = 0; i < s.hull.length; i += 3) P.push(V(s.hull[i], s.hull[i + 1], s.hull[i + 2]).add(s.rest)); else if (h.ball) { for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const a = (i + .5) / 6 * Math.PI, b = j / 9 * 6.283; P.push(V(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)).multiplyScalar(h.ball * S).add(s.rest)); } } else if (h.box) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) P.push(V(x * h.box[0], y * h.box[1], z * h.box[2]).multiplyScalar(S).add(s.rest)); else { const d = s.c.clone().sub(s.a).normalize(), u = V(d.y, d.z, d.x).cross(d).normalize(), w = d.clone().cross(u), r = h.cap * S * .9; for (const e of [s.a, s.c]) for (let j = 0; j < 8; j++) { const b = j / 8 * 6.283; P.push(e.clone().addScaledVector(u, Math.cos(b) * r).addScaledVector(w, Math.sin(b) * r)); } } const a = new Float32Array(P.length * 3); P.forEach((p, i) => { p.applyMatrix4(m).sub(s.rest); a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z; }); s.hull = a; this.collider(s); }
  loosen(name) { const s = this.seg[name]; if (s?.j && !s.floppy) { s.floppy = 1; this.unjoin(s); this.join(s); } }
  firm(name) { const s = this.seg[name]; if (s?.j && s.floppy) { s.floppy = 0; this.unjoin(s); this.join(s); } }
  pos(n) { return v3(this.seg[n].b.translation()); } rot(n) { return q4(this.seg[n].b.rotation()); }
  // resting-pose point <-> world point, following one piece
  toWorld(n, p) { const s = this.seg[n]; return p.clone().sub(s.rest).applyQuaternion(q4(s.b.rotation())).add(v3(s.b.translation())); }
  toRest(n, p) { const s = this.seg[n]; return p.clone().sub(v3(s.b.translation())).applyQuaternion(q4(s.b.rotation()).invert()).add(s.rest); }
  velAt(n, p) { const b = this.seg[n].b, v = b.linvel(), w = b.angvel(), c = b.translation(); return V(w.x, w.y, w.z).cross(V(p.x - c.x, p.y - c.y, p.z - c.z)).add(v3(v)); }
  // keep joints inside their real range, even when he is limp
  limits(dt) {
    const g = Math.min(1, BODY.limitGain * dt); for (const n in this.seg) { const s = this.seg[n]; if (!s.j || !SWING[s.kind]) continue; const lim = SWING[s.kind], p = this.seg[s.parent], qp = q4(p.b.rotation()), qs = q4(s.b.rotation()), mid = qp.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), lim[1] * RAD)), e = turn(qs, mid), an = e.length(), max = lim[0] * RAD * (s.floppy ? 1.5 : 1); if (an <= max) continue; e.multiplyScalar((an - max) / an / dt * .30); const w = v3(s.b.angvel()); w.addScaledVector(e.sub(w).add(v3(p.b.angvel()).multiplyScalar(.5)), g * .6); s.b.setAngvel(w, true); }
  }
  remember() { for (const n in this.seg) { const s = this.seg[n]; s.pv.copy(s.b.linvel()); s.pw.copy(s.b.angvel()); } }
  push(v, only) { for (const n of only || this.names()) { const b = this.seg[n].b, l = b.linvel(); b.setLinvel({ x: l.x + v.x, y: l.y + v.y, z: l.z + v.z }, true); } }
  remove() { for (const n in this.seg) this.w.removeRigidBody(this.seg[n].b); this.seg = {}; }
}

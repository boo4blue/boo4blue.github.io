// Nailing things to each other, or to the floor and walls. Hammer: one nail per tap (tap near a nail to drive it deeper).
// Nail gun: one nail per shot. Each pair of things nailed together is one joint. How much it holds depends on how many
// nails, how deep they went, what they are made of, and how the load sits: a shelf nailed to a wall carries its whole weight
// on the nails, and more so the further it sticks out past them (leverage); a chair nailed down onto a table carries almost
// none. Hits, his weight and your dragging add load. Overloaded nails creak and pull out one at a time; far too much rips the
// joint apart. Hammer on something nailed down by the placement bar pulls one of its floor nails (four frees it).
import * as THREE from 'three';
import { V, v3, q4, rnd, cl } from './math.js';
import { NAILJ as K } from './tuning.js';
import { THINGS } from './objects.js';
const THINGS_CAT = x => THINGS[x.name]?.cat;

const WORLD = (0xffff << 16) | 1;
export class Joints {
  constructor(g) { this.g = g; this.list = []; this.shown = null; this.showT = 0; }
  hold(m) { return K.mat[m] ?? K.mat.other; }
  // what the nail goes into behind the hit point: along the nail first, then straight down
  behind(A, p, d) {
    const g = this.g, others = g.objects.list.filter(o => o !== A && !o.small && !o.held && o.group).map(o => o.group); for (const m of others) m.updateMatrixWorld(true);
    for (const [dir, far] of [[d, K.reach], [V(0, -1, 0), K.under]]) {
      const from = p.clone().addScaledVector(dir, -.01), r = new THREE.Raycaster(from, dir, 0, far), o = r.intersectObjects(others, true)[0];
      const w = g.world.castRay(new g.R.Ray(from, dir), far, true, undefined, WORLD, undefined, A.body);
      if (o && (!w || o.distance < w.timeOfImpact)) return { B: o.object.userData.thing, piece: o.object.userData.piece, p: o.point, dir };
      if (w) return { B: null, p: from.clone().addScaledVector(dir, w.timeOfImpact), dir };
    }
    return null;
  }
  // tool: 'hammer' or 'gun'; P: the tool's power 0..1. true = a nail went in (or a nail was pulled), so the hit does nothing else
  nail(A, piece, p, d, tool, P = 1) {
    const g = this.g; if (!A?.body || A.small || !g.objects.list.includes(A)) return false;
    if (A.nailed && tool === 'hammer') return this.pry(A, p);
    if ((K.mat[piece?.m] ?? 1) <= 0) { g.say(`Nails just crack the ${A.name.toLowerCase()}`); return false; }
    const deep = tool === 'hammer' ? K.tap * (.6 + .4 * P) : K.gun0 + K.gun1 * P;
    // hammer near a nail already in this thing: drive that one deeper
    if (tool === 'hammer') for (const J of this.list) if (J.A === A) for (const n of J.nails) if (this.world(J, n).distanceTo(p) < K.near && n.depth < 1) { n.depth = Math.min(1, n.depth + deep); this.sum(J); this.place(J, n); g.sound.metal(p, .5); g.sound.wood(p, .4); J.flash = g.time; this.show(J); return true; }
    const hit = this.behind(A, p, d); if (!hit || hit.B === A || hit.B?.owner === 'him') return false;
    if (hit.B && (K.mat[hit.piece?.m] ?? 1) <= 0) { g.say(`The nail won't go into ${hit.B.name.toLowerCase()}`); return false; }
    let J = this.list.find(x => x.A === A && x.B === hit.B && (hit.B || x.p0.distanceTo(hit.p) < 1));
    if (!J) { if (this.list.length >= K.max) { g.say('Too many nailed joints already'); return false; } J = this.make(A, hit.B, hit.p); }
    if (J.nails.length >= K.perJoint) { g.say(`That joint already has ${K.perJoint} nails`); return false; }
    const n = { at: this.local(A, p), dir: d.clone().applyQuaternion(q4(A.body.rotation()).invert()), depth: Math.min(1, deep), m: Math.min(this.hold(piece?.m), hit.B ? this.hold(hit.piece?.m) : K.mat.room), mesh: this.look() };
    g.env.scene.add(n.mesh); J.nails.push(n); this.sum(J); this.place(J, n); J.flash = g.time; A.owner ||= 'you'; if (hit.B) hit.B.owner ||= 'you';
    g.sound.wood(p, tool === 'hammer' ? .9 : .6); if (tool === 'hammer') g.sound.metal(p, .45);
    for (let i = 0; i < 3; i++) g.fx.puff(p, V(rnd(-.3, .3), rnd(.1, .5), rnd(-.3, .3)), .03, 5, rnd(.3, .6), '#b8a58a');
    this.show(J, J.nails.length === 1 ? `Nailed the ${A.name.toLowerCase()} to ${hit.B ? 'the ' + hit.B.name.toLowerCase() : hit.dir.y < -.6 ? 'the floor' : 'the wall'}` : ''); // later nails only update the meter, so the feed is not flooded
    return true;
  }
  make(A, B, p) {
    const g = this.g, zero = { x: 0, y: 0, z: 0, w: 1 };
    const anchor = B ? null : g.world.createRigidBody(g.R.RigidBodyDesc.fixed().setTranslation(p.x, p.y, p.z)), bb = B ? B.body : anchor;
    const qa = q4(A.body.rotation()).invert(), qb = q4(bb.rotation()).invert(), a1 = p.clone().sub(v3(A.body.translation())).applyQuaternion(qa), b1 = p.clone().sub(v3(bb.translation())).applyQuaternion(qb);
    const j = g.world.createImpulseJoint(g.R.JointData.fixed(a1, { x: qa.x, y: qa.y, z: qa.z, w: qa.w }, b1, { x: qb.x, y: qb.y, z: qb.z, w: qb.w }), A.body, bb, true); j.setContactsEnabled(false); void zero;
    const J = { A, B, anchor, j, a1, b1, p0: p.clone(), nails: [], str: 0, load: 0, stress: 0, over: 0, bump: 0, flash: g.time };
    this.list.push(J); return J;
  }
  local(o, p) { return p.clone().sub(v3(o.body.translation())).applyQuaternion(q4(o.body.rotation()).invert()); }
  world(J, n) { const b = J.A.body; return n.at.clone().applyQuaternion(q4(b.rotation())).add(v3(b.translation())); }
  // how much the joint holds, in newtons: each nail by depth and the softer of the two materials
  sum(J) { J.str = J.nails.reduce((a, n) => a + K.perNail * n.depth * n.m, 0); }
  word(J) { const n = J.nails.length; return `${n} nail${n > 1 ? 's' : ''}, holds about ${Math.round(J.str / 9.81)} kg`; }
  look() {
    this.mat ??= new THREE.MeshStandardMaterial({ color: '#c9cfd8', metalness: .85, roughness: .3 });
    this.head ??= new THREE.CylinderGeometry(.009, .009, .004, 10); this.shank ??= new THREE.CylinderGeometry(.0022, .0022, .05, 6).translate(0, -.025, 0);
    return new THREE.Group().add(new THREE.Mesh(this.head, this.mat), new THREE.Mesh(this.shank, this.mat));
  }
  // the head sits on the surface when driven home, sticks out when shallow
  place(J, n) { const b = J.A.body, q = q4(b.rotation()), d = n.dir.clone().applyQuaternion(q); n.mesh.position.copy(this.world(J, n)).addScaledVector(d, -(1 - n.depth) * K.stick); n.mesh.quaternion.setFromUnitVectors(V(0, -1, 0), d); }
  // something hit a nailed thing hard: extra load for a moment
  bump(o, J0) { for (const J of this.list) if (J.A === o || J.B === o) J.bump = Math.max(J.bump, J0 * K.hitLoad); }
  pull(J, why) {
    const g = this.g, n = J.nails.reduce((a, x) => !a || x.depth * x.m < a.depth * a.m ? x : a, null); if (!n) return;
    const p = this.world(J, n); J.nails.splice(J.nails.indexOf(n), 1); n.mesh.removeFromParent(); this.sum(J);
    g.fx.bit(p, V(rnd(-1, 1), rnd(1, 2.5), rnd(-1, 1)), .006, '#c9cfd8', 5); for (let i = 0; i < 4; i++) g.fx.puff(p, V(rnd(-.4, .4), rnd(.1, .6), rnd(-.4, .4)), .035, 5, rnd(.3, .7), '#b8a58a');
    g.sound.tone(p, .25, rnd(120, 160), rnd(60, 80), .35, 'sawtooth'); g.sound.wood(p, .5);
    if (!J.nails.length) { this.drop(J); g.say(`The ${J.A.name.toLowerCase()} came loose${why ? ' ' + why : ''}`); } else g.say(`A nail pulled out of the ${J.A.name.toLowerCase()} (${this.word(J)})`);
  }
  drop(J) { const g = this.g; if (!this.list.includes(J)) return; this.list = this.list.filter(x => x !== J); /* twice would remove the anchor body twice, which crashes the physics */ for (const n of J.nails) n.mesh.removeFromParent(); if (J.j?.isValid()) g.world.removeImpulseJoint(J.j, true); if (J.anchor) g.world.removeRigidBody(J.anchor); J.anchor = J.j = null; if (this.shown === J) this.shown = null; J.A.body.wakeUp(); }
  // hammer claw on something nailed down from the placement bar: one of its floor nails comes up per tap
  pry(o, p) {
    const g = this.g; o.pryN = (o.pryN ?? K.floorNails) - 1; g.sound.tone(p, .3, 150, 70, .4, 'sawtooth'); g.sound.metal(p, .4);
    for (let i = 0; i < 4; i++) g.fx.puff(p, V(rnd(-.4, .4), rnd(.1, .5), rnd(-.4, .4)), .035, 5, rnd(.3, .7), '#b8a58a');
    for (const m of o.heads || []) if (o.pryN < (o.heads.indexOf(m) + 1)) m.visible = false;
    if (o.pryN > 0) { g.say(`Pried a nail out of the ${o.name.toLowerCase()} (${o.pryN} left)`); return true; }
    o.body.setBodyType(g.R.RigidBodyType.Dynamic, true); o.nailed = 0; o.pryN = null; for (const m of o.heads || []) m.removeFromParent(); o.heads = null; o.body.wakeUp(); g.say(`The ${o.name.toLowerCase()} is free to move again`); return true;
  }
  // a building part was just placed: nail it to every building part it touches, more nails along a longer shared edge
  weld(o) {
    const g = this.g, box = x => { x.group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(x.group); }, A = box(o).expandByScalar(K.weldGap); let n = 0, names = [];
    for (const x of g.objects.list) {
      if (x === o || THINGS_CAT(x) !== 'Building') continue; const Bx = box(x); if (!A.intersectsBox(Bx)) continue;
      if (o.body.isFixed() && x.body.isFixed()) { n++; names.push(x.name); continue; } // both already nailed to the floor: nothing to hold
      const I = A.clone().intersect(Bx), c = I.getCenter(V()), sz = I.getSize(V()), ax = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z', L = sz[ax], k = cl(Math.round(L / K.weldEvery), 2, 8);
      if (this.list.some(J => J.A === o && J.B === x || J.A === x && J.B === o)) continue;
      const J = this.make(o, x, c), d = box(x).getCenter(V()).sub(box(o).getCenter(V())); d.lengthSq() > 1e-6 ? d.normalize() : d.set(0, -1, 0);
      const dl = d.clone().applyQuaternion(q4(o.body.rotation()).invert());
      for (let i = 0; i < k; i++) { const p = c.clone(); p[ax] += (i / (k - 1) - .5) * L * .85; const nn = { at: this.local(o, p), dir: dl.clone(), depth: 1, m: K.mat.wood, mesh: this.look() }; g.env.scene.add(nn.mesh); J.nails.push(nn); this.place(J, nn); }
      this.sum(J); J.flash = g.time; n++; names.push(x.name); this.shown = J; this.showT = g.time + K.showFor;
    }
    if (n) { g.sound.wood(v3(o.body.translation()), .8); g.sound.metal(v3(o.body.translation()), .4); g.say(`The ${o.name.toLowerCase()} is nailed to ${n === 1 ? 'the ' + names[0].toLowerCase() : n + ' parts'}`); }
    return n;
  }
  clear() { for (const J of [...this.list]) this.drop(J); }
  tick(dt) {
    const g = this.g, L = g.objects.list;
    for (const J of [...this.list]) {
      if (!L.includes(J.A) || J.B && !L.includes(J.B) || !J.j?.isValid()) { this.drop(J); continue; }
      for (const n of J.nails) this.place(J, n);
      const fa = J.A.body.isFixed(), fb = !J.B || J.B.body.isFixed(), free = fa && fb ? null : fa ? J.B : fb ? J.A : J.A.body.mass() < J.B.body.mass() ? J.A : J.B;
      let load = 0;
      if (free && J.nails.length) {
        const q = q4(J.A.body.rotation()), d = J.nails.reduce((a, n) => a.add(n.dir.clone().applyQuaternion(q)), V()).normalize(), mid = J.nails.reduce((a, n) => a.add(this.world(J, n)), V()).multiplyScalar(1 / J.nails.length);
        const down = free === J.A ? -d.y : d.y, hang = down > .6 ? K.sits : down < -.6 ? K.ceiling : 1, com = v3(free.body.worldCom()), lever = Math.hypot(com.x - mid.x, com.z - mid.z);
        const spread = J.nails.reduce((a, n) => Math.max(a, this.world(J, n).distanceTo(mid)), 0), leverK = Math.min(K.leverMax, 1 + K.lever * lever / Math.max(K.minSpread, spread * 2));
        load = free.body.mass() * 9.81 * hang * (hang === K.sits ? 1 : leverK);
        // how far the joint has been forced apart: dragging, him hanging on it, big hits
        const pa = J.a1.clone().applyQuaternion(q).add(v3(J.A.body.translation())), bb = J.B ? J.B.body : J.anchor, pb = J.b1.clone().applyQuaternion(q4(bb.rotation())).add(v3(bb.translation()));
        load += pa.distanceTo(pb) / K.slip * J.str;
      }
      J.bump = Math.max(0, J.bump - dt * K.bumpFade * Math.max(J.bump, 1)); load += J.bump;
      J.load = J.load * .8 + load * .2; J.stress = J.str > 0 ? J.load / J.str : 9;
      if (J.stress > K.rip && J.nails.length) { while (J.nails.length) this.pull(J, 'when the joint tore apart'); continue; }
      if (J.stress > 1) { J.over += dt; if (J.over > K.give) { J.over = 0; this.pull(J); } } else J.over = Math.max(0, J.over - dt);
    }
    this.meter();
  }
  // the strength meter over the joint you are working on, or one about to give
  show(J, msg) { this.shown = J; this.showT = this.g.time + K.showFor; if (msg) this.g.say(msg); }
  meter() {
    const g = this.g; let J = this.list.find(x => x.stress > K.warn && x !== this.shown) || (g.time < this.showT ? this.shown : null) || this.list.find(x => g.grab.obj === x.A || g.grab.obj === x.B);
    const M = this.M ??= Object.assign(document.createElement('div'), { id: 'jmeter', hidden: true, innerHTML: '<b></b><i><s></s></i>' }); if (!M.isConnected) document.body.append(M);
    if (!J || !this.list.includes(J) || !J.nails.length) { M.hidden = true; return; }
    const mid = J.nails.reduce((a, n) => a.add(this.world(J, n)), V()).multiplyScalar(1 / J.nails.length).project(g.env.camera);
    if (mid.z > 1) { M.hidden = true; return; }
    const k = cl(J.stress, 0, 1.2), pct = Math.round(Math.min(1, k) * 100); M.hidden = false;
    M.style.left = `${cl((mid.x + 1) / 2 * innerWidth, 70, innerWidth - 70)}px`; M.style.top = `${cl((1 - mid.y) / 2 * innerHeight - 46, 60, innerHeight - 120)}px`;
    M.className = k > .85 ? 'bad' : k > .5 ? 'mid' : 'ok'; M.firstChild.textContent = `${J.nails.length} nail${J.nails.length > 1 ? 's' : ''} · load ${pct}% · holds ${Math.round(J.str / 9.81)} kg`; M.querySelector('s').style.width = pct + '%';
  }
}

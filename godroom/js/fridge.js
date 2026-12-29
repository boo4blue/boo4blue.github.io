// The fridge: what is inside it, its doors, cold things and food going bad. He puts food and drink away
// when he does not want them, and takes out what fits best (food or drink) when he is hungry or thirsty.
import * as THREE from 'three';
import { V, v3, q4, rnd, cl } from './math.js';
import { FRIDGE as K, MENU } from './tuning.js';
import { THINGS } from './objects.js';

export class Fridge {
  constructor(g) { this.g = g; this.ui = 0; }
  all() { return this.g.objects.list.filter(o => o.name === 'Fridge' && o.whole && !o.gone); }
  near(p, max = K.sees) { let best = null; for (const f of this.all()) { const q = v3(f.body.translation()), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < max) { max = d; best = f; } } return best; }
  // what is inside. A new fridge comes with a starter stock
  inside(f) { return f.inside ??= K.start.map(name => ({ name, t: this.g.time })); }
  frozen(name) { return K.freezer.includes(name); }
  room(f, frz) { const L = this.inside(f); return L.filter(r => this.frozen(r.name) === !!frz).length < (frz ? K.cols : K.cols * K.rows.length); }
  // his fridge for putting this away (first one with room), or for taking food out (first one that has something he wants)
  forStore(p, frz) { return this.g.claims.pick('fridge', p, f => this.room(f, frz)); }
  forTake(p) { return this.g.claims.pick('fridge', p, f => !!this.best(f)); }
  // where he stands to use it, and the middle of its open door
  front(f, far = .7) { return V(0, 0, far).applyQuaternion(q4(f.body.rotation())).add(v3(f.body.translation())); }
  // food or drink he might put away
  storable(o) { const m = this.g.needs.menu(o); return !!(m && !o.empty && !o.spoiled && !o.gone && !o.stuck && !(o.toCook > this.g.time) && (THINGS[o.name] || o.meal)); }

  // ---- doors ----
  rig(f) {
    if (f.door) return f.door; const kids = f.group.children.filter(m => m.isMesh), D = { a: 0, b: 0, open: 0, top: 0, main: [], frz: [], shelf: null, dirty: 1 };
    for (const m of kids) { if (m.position.z < .3) continue; const r = { m, p: m.position.clone(), y: m.rotation.y }; (m.position.y > 1.2 ? D.frz : D.main).push(r); }
    // a lit inside, seen only while a door is open
    const lit = new THREE.MeshBasicMaterial({ color: K.light }), dark = new THREE.MeshStandardMaterial({ color: '#c9d3dc', roughness: .6 });
    D.box = new THREE.Group(); D.box.visible = false; f.group.add(D.box);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(.6, 1.04), lit); wall.position.set(0, .62, .342); D.box.add(wall);
    for (const y of K.rows.slice(1)) { const s = new THREE.Mesh(new THREE.BoxGeometry(.6, .012, .12), dark); s.position.set(0, y - .012, .40); D.box.add(s); }
    D.fbox = new THREE.Group(); D.fbox.visible = false; f.group.add(D.fbox);
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(.6, .42), new THREE.MeshBasicMaterial({ color: '#e6f2ff' })); fw.position.set(0, 1.46, .342); D.fbox.add(fw);
    D.items = new THREE.Group(); f.group.add(D.items);
    return f.door = D;
  }
  swing(list, a) { for (const r of list) { const dx = r.p.x - K.hinge[0], dz = r.p.z - K.hinge[1], c = Math.cos(a), s = Math.sin(a); r.m.position.x = K.hinge[0] + dx * c + dz * s; r.m.position.z = K.hinge[1] - dx * s + dz * c; r.m.rotation.y = r.y + a; } }
  // he (or you) opens it. top: the freezer door
  open(f, top) { const D = this.rig(f); if (!D.open && !D.top) { const at = this.front(f, .4).setY(1); this.g.sound.thud(at, .6, .12); this.g.sound.hiss(at, .12, 600, .8, .3, { type: 'lowpass', attack: .02 }); this.g.sound.tone(at, .05, 120, 118, .8, 'sine', .1); } if (top) D.top = 1; else D.open = 1; D.shut = 0; }
  close(f, after = K.shutAfter) { const D = this.rig(f); D.shut = this.g.time + after; }
  // little cold models of what is inside, on the shelves
  shelves(f) {
    const D = this.rig(f), G = D.items, B = new THREE.Box3(), S = V(); G.clear(); D.dirty = 0; let n = 0, z = 0;
    for (const r of this.inside(f)) {
      const def = r.parts ? { parts: r.parts } : THINGS[r.name]; if (!def) continue; const frz = this.frozen(r.name), i = frz ? z++ : n++, row = frz ? null : Math.floor(i / K.cols);
      if (!frz && row >= K.rows.length || frz && i >= K.cols) continue;
      const m = this.g.objects.dress(def.parts); B.setFromObject(m).getSize(S); const k = Math.min(1, K.fit / Math.max(S.x, S.y, S.z, .01)) * (r.left != null && !r.meal && MENU[r.name] && !MENU[r.name].drink ? .45 + .55 * r.left / MENU[r.name].n : 1);
      m.scale.setScalar(k); B.setFromObject(m); const lift = -B.min.y, col = i % K.cols;
      m.position.set((col - (K.cols - 1) / 2) * K.gap, (frz ? 1.29 : K.rows[row]) + lift, .40 + rnd(-.02, .02)); m.rotation.y = rnd(-.5, .5); m.userData.frz = frz; G.add(m);
    }
  }
  tick(dt) {
    const g = this.g;
    for (const f of this.all()) {
      const D = this.rig(f); if (D.shut && g.time > D.shut) { D.open = D.top = 0; D.shut = 0; }
      const a0 = D.a, b0 = D.b; D.a += cl((D.open ? K.swing : 0) - D.a, -K.speed * dt, K.speed * dt); D.b += cl((D.top ? K.swing : 0) - D.b, -K.speed * dt, K.speed * dt);
      if (D.a !== a0) this.swing(D.main, D.a); if (D.b !== b0) this.swing(D.frz, D.b);
      if (a0 > .05 && D.a <= .05 || b0 > .05 && D.b <= .05) g.sound.thud(this.front(f, .4).setY(.9), 1.2, .18);
      if (D.dirty) this.shelves(f);
      D.box.visible = D.a > .12; D.fbox.visible = D.b > .12; for (const m of D.items.children) m.visible = m.userData.frz ? D.fbox.visible : D.box.visible;
      // cold air falls out of an open door
      if ((D.a > .6 || D.b > .6) && Math.random() < dt * 9) { const at = this.front(f, .42).setY(D.b > .6 ? 1.3 : .9 + rnd(-.3, .3)); g.fx.puff(at, V(rnd(-.05, .05), -.12, .12), .05, 4, .9, '#eef6ff'); }
    }
    this.spoil(dt); this.yours(dt);
  }
  // food left out goes bad. Drinks, sealed things and what is in a fridge do not
  spoil(dt) {
    const g = this.g; if ((this.ui -= dt) > 0) return; this.ui = 1;
    for (const o of g.objects.list) {
      const m = g.needs.menu(o); if (!m || m.drink || o.spoiled || K.keeps.includes(o.name)) continue; o.outT = (o.outT || 0) + 1; if (o.outT < K.spoil) continue;
      o.spoiled = 1; for (const p of o.parts) if (p.mesh) { p.mesh.material = p.mesh.material.clone(); p.mesh.material.color?.lerp(new THREE.Color(K.rot), .55); }
      g.say(`The ${o.name.toLowerCase()} left out went bad`);
    }
  }
  // you: hold food or a drink against the fridge door to put it away
  yours(dt) {
    const g = this.g, o = g.grab.obj; if (!o || g.grab.isHim || !this.storable(o)) { this.hold = 0; return; }
    const q = v3(o.body.worldCom()), f = this.near(q, 1.2); if (!f || q.distanceTo(this.front(f, .45).setY(q.y)) > K.reach || q.y > 1.75) { this.hold = 0; return; }
    this.open(f, this.frozen(o.name)); this.close(f, 1.2); if ((this.hold = (this.hold || 0) + dt) < K.yours) return;
    this.hold = 0; g.grab.end(); this.store(f, o, 'You');
  }
  // into the fridge. false = full
  store(f, o, who = 'He') {
    const g = this.g, L = this.inside(f), frz = this.frozen(o.name), cap = frz ? K.cols : K.cols * K.rows.length;
    if (L.filter(r => this.frozen(r.name) === frz).length >= cap) { g.say(`The ${frz ? 'freezer' : 'fridge'} is full`); return false; }
    L.push({ name: o.name, left: o.left, cooked: o.cooked, t: g.time, meal: o.meal, parts: o.meal ? o.parts.map(q => ({ ...q })) : null /* keep every shape field (a lathe plate needs prof, a torus tor) */, poison: o.poison }); g.objects.remove(o); this.rig(f).dirty = 1;
    g.sound.thud(this.front(f, .4).setY(.8), .5, .1); g.say(`${who} put the ${o.name.toLowerCase()} in the ${frz ? 'freezer' : 'fridge'} (${L.length} inside)`); return true;
  }
  // which one fits how he feels: food when hungry, drink when thirsty, both when both. Cooked and fullest first
  best(f) {
    const d = this.g.needs.d, eat = 1 - d.hunger, drink = 1 - d.thirst; let best = null, k = 0;
    for (const r of this.inside(f)) { const m = r.meal || MENU[r.name]; if (!m) continue; const left = r.left == null ? 1 : r.left / m.n, w = (Math.max(0, m.food || 0) * eat * (d.hunger < K.hungry ? 1.6 : .3) + Math.max(0, m.water || 0) * drink * (d.thirst < K.thirsty ? 1.6 : .3)) * (.6 + .4 * left) * (r.cooked ? 1.25 : 1) + rnd(0, .02); if (w > k) { k = w; best = r; } }
    return best;
  }
  // out of the fridge, at the door, cold
  take(f, r) {
    const g = this.g, L = this.inside(f), i = L.indexOf(r); if (i >= 0) L.splice(i, 1); this.rig(f).dirty = 1; const m = r.meal || MENU[r.name], at = this.front(f, .5).setY(this.frozen(r.name) ? 1.35 : .95);
    const o = r.parts ? g.objects.make(r.name, r.parts, at, q4(f.body.rotation()), { kg: .6 }) : g.objects.spawn(r.name, at, rnd(6.28)); if (r.meal) o.meal = r.meal; if (r.poison) o.poison = r.poison;
    if (r.left != null) { o.left = r.left; if (!m.drink) o.group.scale.setScalar(.45 + .55 * r.left / m.n); } if (r.cooked) o.cooked = 1; o.cold = g.time; o.outT = 0;
    const q = v3(o.body.translation()); for (let i = 0; i < 6; i++) g.fx.puff(q, V(rnd(-.15, .15), rnd(-.05, .15), rnd(-.15, .15)), .04, 4, .8, '#f4fbff');
    return o;
  }
  // how cold it still is, 0..1
  cold(o) { return o?.cold ? cl(1 - (this.g.time - o.cold) / K.coldFor, 0, 1) : 0; }
}

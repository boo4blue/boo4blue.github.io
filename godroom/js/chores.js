// Jobs he does with things in the room when he lives on his own: walk over, spend a moment, something happens.
// Kitchen jobs: cook raw food when hungry, put food and drink he does not want into the fridge, take out what he needs.
import * as THREE from 'three';
import { V, v3, q4, rnd, cl } from './math.js';
import { CHORE as K, FRIDGE as FR, COOK as COOKK, GENES as GENESK } from './tuning.js';
import { Fridge } from './fridge.js';
import { Cook } from './cook.js';

export class Chores {
  constructor(g) { this.g = g; this.fridge = new Fridge(g); this.cook = new Cook(g); this.stop(); this.C = null; }
  stop() { this.job = null; this.t = 0; this.wait = 2; this.face = null; this.to = null; this.after = null; }
  // the nearest thing with one of these names
  near(names, p, max = K.sees) { let best = null; for (const o of this.g.objects.list) { if (!names.includes(o.name)) continue; const q = v3(o.body.translation()), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < max) { max = d; best = o; } } return best; }
  front(o, far = .65) { return V(0, 0, far).applyQuaternion(q4(o.body.rotation())).add(v3(o.body.translation())); }
  put(o, at) { o.body.setTranslation(at, true); o.body.setLinvel(V(), true); }
  steam(at) { this.g.fx.puff(at, V(rnd(-.1, .1), .4, rnd(-.1, .1)), .05, 4, .5, '#dddddd'); }
  cook(o) { if (o.cooked) return; o.cooked = 1; o.skip = 0; this.g.say(`The ${o.name.toLowerCase()} is cooked`); }
  free(o, p, any) { const g = this.g, q = v3(o.body.translation()); return !o.held && o !== g.grab.obj && !o.stuck && (any || !(o.skip > g.time)) && Math.abs(q.y - p.y) < 1.2 && Math.hypot(q.x - p.x, q.z - p.z) < FR.sees && !g.pit?.danger?.(q.x, q.z); }
  // a handle's place in the world
  handle(f, top) { const D = this.fridge.rig(f), r = (top ? D.frz : D.main).find(r => r.m.geometry?.type?.includes('Cyl')) || (top ? D.frz : D.main)[0]; return r ? r.m.getWorldPosition(V()) : this.fridge.front(f, .4).setY(1); }
  // a new job, or null
  pick(p) {
    const g = this.g, N = g.needs, d = N.d, F = this.fridge, c = g.mind.carry, hungry = d.hunger < K.hungry, thirsty = d.thirst < FR.thirsty, f = F.near(p);
    // he is holding food or drink he does not want: put it away
    if (f && c.o && F.storable(c.o) && !N.want(c.o) && F.forStore(p, F.frozen(c.o.name))) { const o = c.o, top = F.frozen(o.name), f = F.forStore(p, top), y = top ? 1.42 : .62 + rnd(0, .3); return { o: f, keep: 1, time: FR.open + .5, top, at: F.front(f), during: () => { if (this.t > .35) F.open(f, top); }, reach: () => this.t > .45 ? F.front(f, .1).setY(y) : null, done: () => { g.claims.claim(f); const x = c.let(); c.reset(); if (x && !F.store(f, x)) { x.skip = g.time + 60; x.body.setLinvel(V(0, -.2, 0), true); } F.close(f); } }; }
    // something to eat or drink lying about that he does not want now: go and pick it up
    if (f && !c.o && !c.goal && !hungry && !thirsty && g.time > (this.tidyT || 0)) { const o = g.objects.list.find(x => F.storable(x) && !N.want(x) && this.free(x, p) && F.forStore(p, F.frozen(x.name))); this.tidyT = g.time + FR.tidy; if (o) { c.goal = o; c.t = 0; c.act = ''; return null; } }
    // he knows what poison does: small sips from the poison bottle, now and then, to build resistance
    const dd = g.C.def, GK = GENESK, bottle = !c.o && (dd.exposed?.poison || 0) > 0 && (dd.resist?.poison || 0) < GK.microUntil && g.C.vit.liver >= GK.microHealth && !(g.C.states.s.poison > .02) && g.time > (this.microT || 0) && this.near(['Poison bottle'], p);
    if (bottle && this.free(bottle, p, 1)) { this.microT = g.time + GK.microEvery; return { o: bottle, time: 1.6, at: v3(bottle.body.translation()).add(V(0, 0, .45)), reach: () => this.t < .9 ? v3(bottle.body.translation()).add(V(0, .12, 0)) : g.needs.mouth(), done: () => { g.C.states.add('poison', GK.micro, 'his own small dose'); g.say(`He took a tiny sip of poison to build resistance (now ${Math.round((dd.resist.poison || 0) * 100)}%)`); g.sound.tone(g.needs.mouth(), .1, 260, 200, .12); } }; }
    if (!f) return null; // the jobs below all need a fridge (the poison sips above do not)
    // hungry or thirsty and nothing he wants out here: open the fridge
    const out = g.objects.list.some(o => N.want(o) && this.free(o, p));
    // hungry with a stove close: cook the best dish he can make from the fridge
    const stove = hungry && !c.o && !out && g.claims.pick('stove', p), P = stove && this.cook.pan(stove);
    if (stove && !P.on && !P.items.length) { const ff = g.claims.list('fridge').concat(f).filter((x, i, a) => a.indexOf(x) === i); for (const f2 of ff) { const plan = this.cook.plan(F.inside(f2).filter(r => !r.meal).map(r => r.name)); if (plan) return this.chef(f2, stove, plan, p); } }

    if ((hungry || thirsty) && !c.o && !out) {
      const f = F.forTake(p) || F.near(p); const J = { o: f, time: FR.open + .6, at: F.front(f), during: () => { J.r ??= F.best(f); if (this.t > .35) F.open(f, J.r && F.frozen(J.r.name)); }, reach: () => this.t > .45 ? F.front(f, .1).setY(J.r && F.frozen(J.r.name) ? 1.42 : .7) : null, done: () => {
        const r = J.r || F.best(f); if (!r) { g.say(F.inside(f).length ? 'Nothing in the fridge he wants' : 'The fridge is empty'); this.wait = 40; F.close(f, .3); return; }
        g.claims.claim(f); const o = F.take(f, r); F.close(f, 1.1); const ck = this.near(['Stove', 'Microwave'], p);
        if (ck && K.cookable.includes(o.name) && !o.cooked) { o.toCook = o.skip = g.time + K.keepFor; g.say(`He took the ${o.name.toLowerCase()} out to cook it`); return; }
        const cap = c.cap; if (cap.ok && o.body.mass() < Math.max(cap.one, cap.two)) c.take(o, cap); g.say(`He took a cold ${o.name.toLowerCase()} out of the ${F.frozen(o.name) ? 'freezer' : 'fridge'}`);
      } };
      return J;
    }
    return null;
  }
  // two trips: to the fridge for the ingredients, then to the stove to cook and serve
  chef(f, stove, plan, p) {
    const g = this.g, F = this.fridge, c = g.mind.carry, K2 = this.cook, bag = [], dish = K2.dish(plan.need.map(name => ({ name }))).name.toLowerCase();
    const J2 = { o: stove, hold: 1, at: K2.front(stove, .62), time: 999, during: () => {
      const P = K2.pan(stove);
      if (!J2.put) { J2.put = 1; g.claims.claim(stove); if (c.o) { const x = c.let(); c.reset(); if (x) K2.add(stove, x, 'He'); } J2.next = this.t; }
      if (bag.length && this.t > J2.next) { J2.next = this.t + COOKK.add; const r = bag.shift(), x = r.parts ? g.objects.make(r.name, r.parts, K2.local(stove, -.15, 1.1, .13), null, { kg: .6 }) : g.objects.spawn(r.name, K2.local(stove, -.15, 1.1, .13)); if (r.left != null) x.left = r.left; if (r.poison) x.poison = r.poison; K2.add(stove, x, 'He'); }
      if (!bag.length && !P.on && P.items.length && !J2.lit) { J2.lit = 1; J2.serveAt = this.t; K2.start(stove); }
      if (J2.lit && !P.on) this.t = 999; // served
    }, reach: () => K2.local(stove, -.15 + .05 * Math.sin(g.time * 6), 1.0, .13 + .04 * Math.cos(g.time * 6)) };
    const J1 = { o: f, time: FR.open + .6, at: F.front(f), during: () => { if (this.t > .35) F.open(f); }, reach: () => this.t > .45 ? F.front(f, .1).setY(.7) : null, done: () => {
      g.claims.claim(f); const L = F.inside(f); for (const n of plan.need) { const r = L.find(x => x.name === n && !x.meal); if (r) { L.splice(L.indexOf(r), 1); bag.push(r); } } F.rig(f).dirty = 1; F.close(f, 1);
      if (!bag.length) return; const first = bag.shift(), o = F.take(f, first); o.forCook = g.time + 25;
      const cap = c.cap; if (cap.ok) c.take(o, cap); g.say(`He took ${[first, ...bag].map(r => r.name.toLowerCase()).join(', ')} out to make ${/^[aeiou]/.test(dish) ? 'an' : 'a'} ${dish}`); this.after = J2;
    } };
    return J1;
  }
  decide(dt, p, b, free) {
    const g = this.g, v = g.C.vit; this.face = null; this.to = null;
    if (g.C !== this.C) { this.C = g.C; this.stop(); }
    if (!free || v.dead || v.awake < .5 || g.grab.isHim || b.state !== 'stand') { this.job = null; return null; }
    if (!this.job) { if ((this.wait -= dt) > 0) return null; this.wait = 1; this.job = this.pick(p); this.t = this.far = 0; if (!this.job) return null; }
    const J = this.job; if (!g.objects.list.includes(J.o) || J.keep && !g.mind.carry.o) { this.stop(); return null; }
    if (J.keep || J.hold) g.mind.carry.until = Math.max(g.mind.carry.until || 0, g.time + 3);
    const to = J.at ? J.at.clone() : this.front(J.o);
    if (Math.hypot(to.x - p.x, to.z - p.z) > K.near && (J.at || v3(J.o.body.translation()).distanceTo(p) > K.reach)) { if ((this.far += dt) > K.giveUp) { this.stop(); this.wait = 10; return null; } return { act: 'fetch', goal: to.setY(p.y), near: .05, run: J.run || 0 }; }
    this.t += dt; this.face = v3(J.o.body.translation()); J.during?.(dt); this.to = J.reach?.() || (J.at && this.t < .5 ? this.handle(J.o, J.top) : null); if (this.t < J.time) return { act: 'idle' };
    J.done?.(); const nx = this.after; this.stop(); if (nx) { this.after = null; this.job = nx; this.t = this.far = 0; } return null;
  }
  // his free hand goes to the handle, then inside
  arms(b) { if (!this.to) return; const c = this.g.mind.carry, s = c.o ? c.s : 'R'; b.reach(s, this.to, cl(this.t * 3, 0, 1)); }
  // you: hold food against a stove or microwave to cook it
  tick(dt) {
    this.fridge.tick(dt); this.cook.tick(dt);
    const g = this.g, o = g.grab.obj, m = o && !g.grab.isHim && g.needs.menu(o);
    if (!m?.food || o.cooked) { this.held = 0; return; }
    const q = v3(o.body.worldCom()), c = this.near(['Microwave'], q, K.hold);
    if (!c) { this.held = 0; return; }
    this.held = (this.held || 0) + dt; this.steam(q); if (this.held > K.cook) this.cook(o);
  }
}
void THREE;

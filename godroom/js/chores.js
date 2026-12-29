// Jobs he does with things in the room when he lives on his own: walk over, spend a moment, something happens.
import { V, v3, q4, rnd } from './math.js';
import { CHORE as K, MENU } from './tuning.js';

export class Chores {
  constructor(g) { this.g = g; this.stop(); this.C = null; }
  stop() { this.job = null; this.t = 0; this.wait = 2; }
  // the nearest thing with one of these names
  near(names, p, max = K.sees) { let best = null; for (const o of this.g.objects.list) { if (!names.includes(o.name)) continue; const q = v3(o.body.translation()), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < max) { max = d; best = o; } } return best; }
  front(o, far = .65) { return V(0, 0, far).applyQuaternion(q4(o.body.rotation())).add(v3(o.body.translation())); }
  put(o, at) { o.body.setTranslation(at, true); o.body.setLinvel(V(), true); }
  steam(at) { this.g.fx.puff(at, V(rnd(-.1, .1), .4, rnd(-.1, .1)), .05, 4, .5, '#dddddd'); }
  cook(o) { if (o.cooked) return; o.cooked = 1; o.skip = 0; this.g.say(`The ${o.name.toLowerCase()} is cooked`); }
  // a new job, or null
  pick(p) {
    const g = this.g, d = g.needs.d, food = g.objects.list.some(o => g.needs.menu(o)?.food);
    if (d.hunger < K.hungry) {
      const fridge = this.near(['Fridge'], p);
      if (!food && fridge && (fridge.stock ??= K.stock) > 0) return { o: fridge, time: K.open, done: () => { fridge.stock--; const n = K.foods[Math.floor(rnd(K.foods.length))]; g.objects.spawn(n, this.front(fridge, .6).setY(.4)); if (this.near(['Stove', 'Microwave'], p)) { const f = g.objects.list.at(-1); f.toCook = f.skip = g.time + K.keepFor; } g.say(`He got a ${n.toLowerCase()} from the fridge`); } };
      const cooker = this.near(['Stove', 'Microwave'], p), raw = cooker && g.objects.list.find(o => g.needs.menu(o)?.food && !o.cooked && !o.held);
      if (raw) return { o: cooker, time: K.cook, during: () => this.steam(this.front(cooker, .2).setY(cooker.name === 'Stove' ? 1 : .45)), done: () => { this.cook(raw); this.put(raw, this.front(cooker, .6).setY(.4)); } };
    }
    return null;
  }
  decide(dt, p, b, free) {
    const g = this.g, v = g.C.vit;
    if (g.C !== this.C) { this.C = g.C; this.stop(); }
    if (!free || v.dead || v.awake < .5 || g.grab.isHim || b.state !== 'stand') { this.job = null; return null; }
    if (!this.job) { if ((this.wait -= dt) > 0) return null; this.wait = 1; this.job = this.pick(p); this.t = this.far = 0; if (!this.job) return null; }
    const J = this.job; if (!g.objects.list.includes(J.o)) { this.stop(); return null; }
    const to = this.front(J.o);
    if (Math.hypot(to.x - p.x, to.z - p.z) > K.near && v3(J.o.body.translation()).distanceTo(p) > K.reach) { if ((this.far += dt) > K.giveUp) { this.stop(); this.wait = 10; return null; } return { act: 'fetch', goal: to.setY(p.y), near: .05, run: J.run || 0 }; }
    this.t += dt; J.during?.(dt); if (this.t < J.time) return { act: 'idle' };
    J.done(); this.stop(); return null;
  }
  // you: hold food against a stove or microwave to cook it
  tick(dt) {
    const g = this.g, o = g.grab.obj, m = o && !g.grab.isHim && g.needs.menu(o);
    if (!m?.food || o.cooked) { this.held = 0; return; }
    const q = v3(o.body.worldCom()), c = this.near(['Stove', 'Microwave'], q, K.hold);
    if (!c) { this.held = 0; return; }
    this.held = (this.held || 0) + dt; this.steam(q); if (this.held > K.cook) this.cook(o);
  }
}

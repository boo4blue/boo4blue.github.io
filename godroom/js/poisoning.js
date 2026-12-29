// Poison you put into things: hold the poison bottle against food, a drink or the pan on the stove and some of it goes in
// (green drops, a hiss). He cannot see it; a strong dose may taste wrong to him once he knows poison (needs.js).
import { V, v3, rnd } from './math.js';
import { GENES as K } from './tuning.js';

export class Poisoning {
  constructor(g) { this.g = g; this.t = 0; }
  tick(dt) {
    const g = this.g, b = g.grab.obj; if (!b || g.grab.isHim || b.name !== 'Poison bottle') { this.t = 0; return; }
    const q = v3(b.body.worldCom()); let target = null, d = .3;
    for (const o of g.objects.list) { if (o === b || !g.needs.menu(o) || o.empty) continue; const e = v3(o.body.worldCom()).distanceTo(q); if (e < d) { d = e; target = o; } }
    const stove = !target && g.chores?.cook?.near(q, .8), pan = stove?.pan; if (!target && !(pan && pan.items.length && q.y > .8)) { this.t = 0; return; }
    this.t += dt; if (Math.random() < dt * 12) g.fx.bit(q.clone().add(V(0, -.08, 0)), V(rnd(-.05, .05), -.6, rnd(-.05, .05)), .006, '#6fe04a', 2);
    if (this.t < K.poisonHold) return; this.t = 0;
    if (target) { target.poison = (target.poison || 0) + K.poisonDose; target.tasted = 0; g.say(`You poisoned the ${target.name.toLowerCase()} (${Math.round(target.poison * 100)}% of a deadly-ish dose)`); }
    else { for (const it of pan.items) it.poison = (it.poison || 0) + K.poisonDose / pan.items.length; g.say('You poisoned what is cooking in the pan'); }
    g.sound.hiss(q, .15, 2500, 2, .4);
  }
}

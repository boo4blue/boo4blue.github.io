// Hunger and thirst, and what each thing to eat or drink does. He eats in bites and drinks in gulps, by himself,
// or out of your hand when you hold it to his mouth. 1 = full, 0 = starving.
import { V, v3, cl, mix, ss, rnd } from './math.js';
import { NEEDS as K, MENU, CHORE, FRIDGE, GENES as GK } from './tuning.js';

export class Needs {
  constructor(g) { this.g = g; this.t = 0; this.ui = 0; this.said = {}; }
  get d() { const d = this.g.C.def; d.hunger ??= K.start; d.thirst ??= K.start; return d; }
  menu(o) { return o && !o.empty ? o.meal || MENU[o.name] : null; }
  // how badly he wants this one, 0..1
  // going: he has started, so he keeps on until full. Otherwise he only starts below 'peckish'
  want(o, going) {
    const m = this.menu(o); if (!m || !o.cooked && o.toCook > this.g.time) return 0; const d = this.d;
    if (o.spoiled && d.hunger > K.starving || o.forCook > this.g.time || o.spat) return 0; const line = going ? K.full : K.peckish;
    return Math.max(m.food >= K.counts && d.hunger < line ? 1 - d.hunger : 0, m.water >= K.counts && d.thirst < line ? 1 - d.thirst : 0);
  }
  // tired muscles come back slower on an empty stomach or a dry mouth
  rest() { if (!this.g.C) return 1; const d = this.d; return mix(.45, 1, ss(0, K.low * 1.5, Math.min(d.hunger, d.thirst))); }
  mouth() { const R = this.g.C.rag; return R.pos('head').add(V(0, -.08, .17).applyQuaternion(R.rot('head'))); }
  // one bite or gulp. true = that was the last of it
  bite(o) {
    const g = this.g, v = g.C.vit, d = this.d, m = this.menu(o); if (!m) return true;
    // poisoned food: a strong dose may taste wrong to a man who has felt poison before; then he spits it out
    if (o.poison && !o.tasted) { o.tasted = 1; const known = Math.min(1, (d.exposed?.poison || 0) / 2); if (Math.random() < GK.taste * known * Math.min(1, o.poison * 2)) { g.say(`The ${o.name.toLowerCase()} tastes wrong. He spat it out`); o.spat = 1; o.skip = g.time + 999; return true; } }
    if (o.poison) g.C.states.add('poison', o.poison / m.n, `poisoned ${o.name.toLowerCase()}`);
    o.left ??= m.n; o.left--; const p = this.mouth();
    const cold = g.chores?.fridge?.cold(o) || 0; d.hunger = cl(d.hunger + (m.food || 0) / m.n * (o.cooked ? CHORE.cooked : 1), 0, 1); d.thirst = cl(d.thirst + (m.water || 0) / m.n * (m.drink ? 1 + cold * FRIDGE.coldDrink : 1), 0, 1);
    v.stamina = Math.min(1, v.stamina + .5 / m.n); v.blood = Math.min(v.max, v.blood + v.max * .05 * ((m.food || 0) + (m.water || 0)) / m.n);
    if (m.calm) { v.pain = Math.max(0, v.pain - m.calm / m.n); v.fear = Math.max(0, (v.fear || 0) - m.calm / m.n); }
    const c = o.parts[0]?.c || m.c || '#d8b078';
    if (m.drink) { g.sound.tone(p, .22, rnd(230, 300), 120, .1); for (let i = 0; i < 3; i++) g.fx.bit(p, V(rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2)), .004, m.c, 3); }
    else { g.sound.hiss(p, .35, rnd(900, 1800), 2, .09); for (let i = 0; i < 5; i++) g.fx.bit(p, V(rnd(-.5, .5), rnd(0, .8), rnd(-.5, .5)), rnd(.004, .012), c, 6); }
    // a drink leaves the glass, food gets smaller
    if (!m.drink) o.group.scale.setScalar(.45 + .55 * o.left / m.n);
    if (o.left > 0) return false;
    if (o.spoiled) { g.say(`He ate the ${o.name.toLowerCase()} that went bad. His stomach turns`); v.hurtPain(.3); return true; }
    if (m.say) g.say(m.say); else g.say(`He ${m.drink ? 'drank' : 'ate'} the ${cold > .2 ? 'cold ' : ''}${o.name.toLowerCase()}`);
    if (m.sick && !o.cooked) v.hurtPain(m.sick);
    return true;
  }
  // what is left when he is done: food is gone, a glass or bottle stays behind empty
  finish(o) { if (o.spat) return; if (this.menu(o)?.keep) o.empty = 1; else this.g.objects.remove(o); }
  tick(dt) {
    const g = this.g, C = g.C; if (!C) return; const v = C.vit, d = this.d;
    if (!v.dead) { d.hunger = cl(d.hunger - dt / K.hungry * (this.rate || 1), 0, 1); d.thirst = cl(d.thirst - dt / K.thirsty * (this.rate || 1), 0, 1); }
    for (const [k, word] of [['hunger', 'hungry'], ['thirst', 'thirsty']]) { if (d[k] < K.low && !this.said[k] && !v.dead) g.say(`He is ${word}`); this.said[k] = d[k] < K.low; }
    // you hold it to his mouth
    const o = g.grab.obj, here = o && !g.grab.isHim && this.menu(o) && !v.dead && v.awake > .5 && C.rag.seg.head?.on && v3(o.body.worldCom()).distanceTo(this.mouth()) < K.feed;
    this.t = here ? this.t + dt : 0;
    if (this.t > K.bite) { this.t = 0; if (!this.want(o, 1)) g.say('He is full'); else if (this.bite(o)) { g.grab.end(); this.finish(o); } }
    if ((this.ui -= dt) <= 0) { this.ui = .25; for (const [id, k] of [['v-food', 'hunger'], ['v-water', 'thirst']]) { const r = document.getElementById(id); if (!r) continue; r.querySelector('i').style.width = d[k] * 100 + '%'; r.querySelector('b').textContent = Math.round(d[k] * 100) + '%'; } }
  }
}

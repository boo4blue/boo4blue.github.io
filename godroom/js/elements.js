// What each element does to him, whatever carries it: a spray, a beam, a bullet, a sword or a puddle.
// amount: 1 = one second of spraying, or one solid hit.
import { live } from './settings.js';
import { V, cl, rnd, pick, v3 } from './math.js';
import { HARMS, ELEMENT as K } from './tuning.js';
import { segRegion } from './character.js';
import { kindOf } from './ragdoll.js';
// colour of the cloud or glow, particle kind (see fx.puff), and the sound
export const EL = {
  fire: ['#ff8a30', 0, 'fire'], ice: ['#dff4ff', 2, 'sizzle'], lava: ['#ff5010', 0, 'fire'], heat: ['#ff7a40', 5, 'sizzle'], cut: ['#60ff80', 5, 'sizzle'], shock: ['#8fd8ff', 3, 'zap'], acid: ['#a8e040', 4, 'sizzle'], poison: ['#8fae62', 4, 'gas'], sleep: ['#8a9aff', 4, 'gas'], laugh: ['#ffa8e0', 4, 'gas'], pepper: ['#ff8a3a', 4, 'gas'], tear: ['#d8d0b8', 4, 'gas'], flash: ['#ffffff', 5, ''], sound: ['#ffe8a0', 5, ''], glue: ['#f0e0b0', 4, ''], oil: ['#2a1a10', 4, ''], foam: ['#ffffff', 4, 'gas'], water: ['#9fd0ee', -1, 'gas'], jet: ['#9fd0ee', -1, 'gas'], steam: ['#f4f8ff', 4, 'gas'], wind: ['#e8fff4', 4, 'whoosh'], suck: ['#e8e8f4', 4, 'whoosh'], sand: ['#d8b878', 4, 'gas'], stink: ['#b8b840', 4, 'gas'], itch: ['#f4efe2', 4, ''], bees: ['#e0b030', 4, ''], honey: ['#e0a020', 4, ''], dark: ['#4a2a8a', 4, ''], drain: ['#c02040', 5, ''], void: ['#5a2ab0', 4, ''], crystal: ['#ff8ad8', 5, ''], light: ['#fff4c0', 5, ''], gamma: ['#b0ff40', 5, ''], age: ['#e0c080', 5, ''], youth: ['#a0ffd8', 5, ''], heal: ['#60ff90', 5, ''], slow: ['#80a0ff', 5, ''], float: ['#c0a0ff', 5, ''], heavy: ['#a06030', 4, ''], spin: ['#ff80e0', 5, ''], forget: ['#c06aff', 5, ''], rage: ['#ff3030', 5, ''], poke: ['#ffffff', 5, ''], tickle: ['#ff8ad8', 5, ''], smoke: ['#5a5f68', 4, 'gas'], vines: ['#4a9a3a', 4, ''],
};
export class Elements {
  constructor(g) { this.g = g; this.acc = {}; }
  // collects small amounts until there is enough for one real event
  pool(k, a, need) { const n = (this.acc[k] || 0) + a; if (n < need) { this.acc[k] = n; return 0; } this.acc[k] = 0; return n; }
  sound(el, p) { const s = this.g.sound, k = EL[el]?.[2]; if (k === 'fire') s.fire(p); else if (k === 'sizzle') s.sizzle(p); else if (k === 'gas') { if (s.gate('gas', .12)) s.hiss(p, .14, 3200, .5, .22, { attack: .04 }); } else if (k === 'whoosh') { if (s.gate('wnd', .16)) s.hiss(p, .3, 420, .7, .4, { attack: .12, f2: 700 }); } }
  // h: where on him ({ seg, rest, point, u }). a: how much. d: direction it travels
  hit(el, h, a, src, d = V(0, -1, 0), o = {}) {
    const g = this.g, C = g.C; if (!C || !h || !C.rag.seg[h.seg]) return; const v = C.vit, st = C.states, seg = h.seg, S = C.sk.S, reg = segRegion(seg), face = seg === 'head', near = face ? 1 : seg === 'chest' ? .6 : .3, p = h.point || C.rag.toWorld(seg, h.rest), push = n => { const s = C.rag.seg[seg]; s.b.applyImpulseAtPoint(d.clone().normalize().multiplyScalar(n), p, true); };
    switch (el) {
      case 'fire': if (src !== 'fire') v.heatSrc = src; v.ignite(seg, a * K.fire); if (face || seg === 'chest') C.hair.heat(h.rest, .20 * S, a * 2.2, v.wet); v.burn(seg, a * .12 * C.ev.through('heat', reg), src); break;
      case 'lava': v.heatSrc = src; v.ignite(seg, a); v.burn(seg, a * .5 * C.ev.through('heat', reg), src); if (face) C.hair.heat(h.rest, .3 * S, a * 3, 0); break;
      case 'heat': v.burn(seg, a * K.heat * C.ev.through('heat', reg), src); if (face || seg === 'chest') C.hair.heat(h.rest, .10 * S, a * 3, v.wet); if (Math.random() < a * .5) { v.heatSrc = src; v.ignite(seg, .35); } if (!v.frozen && this.pool('ht', a, .12)) C.wounds.add({ seg, kind: 'burn', a: h.rest, r: .035 * S, depth: .8 }); break;
      case 'ice': v.chill(seg, a * K.ice, h.rest, src); v.hurtPain(a * .1); break;
      case 'shock': { const x = o.once ? a : this.pool('sh', a, .045); if (x) this.shock(seg, h, p, x, src, o.mild); break; }
      case 'acid': st.src.acid = src; st.acid[seg] = Math.min(1.6, (st.acid[seg] || 0) + a * .8); v.hurtPain(a * .3); if (face && a > .02 && Math.random() < a) this.eyes(a, src); break;
      case 'poison': case 'laugh': case 'sleep': { const k = o.needle ? 1 : o.cut ? .4 : .35 + near; st.add(el, a * (el === 'laugh' ? 5 : K[el]) * k, src); if (el === 'poison' && a > .3) v.note({ harm: 'poison', src, seg, amount: a }); break; }
      case 'pepper': case 'tear': st.src.blind = src; if (face) { st.add('blind', a * 6, src); C.face.swell.L = Math.min(.8, C.face.swell.L + a * .35); C.face.swell.R = Math.min(.8, C.face.swell.R + a * .35); v.hurtPain(a * .5); } else st.add('itch', a * 2, src); st.add('cough', a * 5 * near, src); if (this.pool('pe', a, .5)) v.note({ harm: 'air', src, seg: 'head', amount: .4 }); break;
      case 'flash': st.add('blind', a * 5, src); st.add('dizzy', a * 3, src); v.stun = Math.max(v.stun, a * .7); v.fear = 1; break;
      case 'sound': st.add('dizzy', a * 7, src); v.stun = Math.max(v.stun, a * 1.1); v.hurtPain(a * .3); v.lungs = Math.max(.1, v.lungs - a * .06); if (a > .5) { v.harmBrain(a * .05, { src, seg: 'head', harm: 'blast', amount: a, conds: v.conds() }); C.wounds.add({ seg: 'head', kind: 'stain', a: C.sk.J.head.clone().add(V((Math.random() < .5 ? -1 : 1) * .68 * S, -.05 * S, 0)), r: .06 * S, run: 1, depth: 1 }); } v.note({ harm: 'blast', src, seg: 'head', amount: a * .8 }); push(a * 60); break;
      case 'glue': st.add('stuck', a * 6, src); g.fx.stain(C.rag.pos('pelvis').setY(g.brain.ground + .004), V(0, 1, 0), .35, '#f0e0b0'); break;
      case 'oil': st.add('oil', a * .7, src); v.wet = 0; if (this.pool('oi', a, .2)) g.fx.stain(C.rag.pos('pelvis').setY(g.brain.ground + .004), V(0, 1, 0), .4, '#1a120c'); break;
      case 'honey': st.add('honey', a * 14, src); st.add('slow', a * 5, src); if (st.has('bees')) st.add('bees', 4); break;
      case 'foam': for (const n in v.fire) v.fire[n] -= a * 3; v.heatSrc = null; if (face) st.add('blind', a * 1.2, src); v.chill(seg, a * .08, h.rest, src); break;
      case 'water': case 'jet': v.wet = Math.min(1, v.wet + a * .8); for (const n in v.fire) v.fire[n] -= a * 1.8; for (const c of C.hair.C) if (c.fire && Math.random() < a * 4) c.fire = 0; if (this.pool('wa', a, .8)) C.wounds.wash(); st.s.oil = Math.max(0, (st.s.oil || 0) - a * .4); st.s.honey = Math.max(0, (st.s.honey || 0) - a * 3); if (el === 'jet') push(a * 620); break;
      case 'steam': v.wet = Math.min(1, v.wet + a * .2); v.burn(seg, a * .34 * C.ev.through('heat', reg), src); if (face) st.add('blind', a * 1.2, src); break;
      case 'wind': this.shove(d, a * K.wind); break;
      case 'suck': this.shove(d.clone().negate(), a * K.wind * .8); break;
      case 'sand': if (this.pool('sa', a, .09)) { const e = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(.07 * S), q = h.rest.clone().add(V(rnd(-.1, .1), rnd(-.1, .1), 0).multiplyScalar(S)); C.wounds.add({ seg, kind: 'scrape', a: q.clone().sub(e), b: q.add(e), r: .05 * S, depth: .3, bleed: .03 }); v.hurtPain(.03); v.note({ harm: 'cut', src, seg, amount: .16 }); } if (face) st.add('blind', a * 3, src); st.add('cough', a * 2 * near, src); break;
      case 'stink': st.add('dizzy', a * 2.5 * near, src); st.add('cough', a * 3 * near, src); v.fear = Math.min(1, v.fear + a * .3); if (this.pool('st', a * near, 1.1)) st.puke(1); break;
      case 'itch': st.add('itch', a * 7, src); break;
      case 'bees': st.add('bees', a * 5, src); break;
      case 'dark': case 'drain': v.blood = Math.max(0, v.blood - v.max * a * .055 * C.ev.ease('blood', .1)); v.stamina = Math.max(0, v.stamina - a * .3); v.fear = Math.min(1, v.fear + a * .4); v.hurtPain(a * .15); st.add('dizzy', a * 1.2, src); if (this.pool('dk', a, .5)) { v.note({ harm: 'tear', src, seg, amount: 1.2 }); C.wounds.add({ seg, kind: 'bruise', a: h.rest, r: .12 * S, depth: .9 }); } break;
      case 'void': if (this.pool('vo', a, .1)) { const q = C.place(seg, p.clone().add(V(rnd(-.07, .07), rnd(-.07, .07), rnd(-.07, .07)))); C.wounds.add({ seg, kind: 'gouge', a: q.rest, r: rnd(.05, .10) * S, depth: rnd(.5, 1), ...g.hurt.bleedFor(C, seg, .7, .05 * S, q.u) }); v.hurtPain(.12); v.note({ harm: 'tear', src, seg, amount: .5 }); g.fx.puff(p, V(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)), .22, 4, .6, '#3a1a70'); } { const s = C.rag.seg[seg]; s.gone = (s.gone || 0) + a * C.ev.through('tear', reg); if (kindOf(seg).length === 2 && s.gone > K.eats) { s.gone = 0; g.hurt.lose(seg, { rest: h.rest, u: h.u || 0 }, p, src, 'tear'); } else if (kindOf(seg).length > 2) g.hurt.tearOpen(seg, a * .9, p, d.clone().negate(), src); } break;
      case 'crystal': case 'light': if (el === 'crystal') g.hurt.stab(seg, h.rest, d.clone().applyQuaternion(C.rag.rot(seg).invert()), { r: .010, deep: .07 * a / .4, src, world: p, u: h.u }); else { v.burn(seg, a * .3 * C.ev.through('heat', reg), src); if (face) st.add('blind', a * 4, src); push(a * 26); } break;
      case 'gamma': st.add('poison', a * .06, src); v.burn(seg, a * .05, src); if (this.pool('ga', a, 1.1)) { if (C.ev.on) { C.ev.change(reg === 'neck' ? 'head' : reg, pick(HARMS), pick(v.conds())); C.ev.show(); g.fx.puff(p, V(0, 1, 0), .5, 5, .6, '#b0ff40'); g.sound.good(); } else g.say('Evolution is off, so nothing changes'); } break;
      case 'age': case 'youth': if (v.frozen) break; C.def.age = cl(C.def.age + a * K.years * (el === 'age' ? 1 : -1), K.youngest, 200); if (this.pool('ag', a, .25)) g.say(`He is ${Math.floor(C.def.age)}`); C.def.startAge = C.def.startAge ?? 25; if (C.def.age > K.oldest) v.die('age', { src, seg: 'chest', harm: 'age', amount: 1, conds: v.conds() }); break;
      case 'heal': this.heal(a); break;
      case 'slow': case 'float': case 'heavy': st.add(el, a * 4, src); if (el === 'float') st.s.heavy = 0; else if (el === 'heavy') st.s.float = 0; if (el === 'heavy' && this.pool('hv', a, .8)) g.hurt.blunt(pick(['TH_L', 'TH_R', 'SH_L', 'SH_R', 'chest']), C.rag.pos('SH_L'), 9, { m: 30, area: .1, src }); break;
      case 'spin': for (const n in C.rag.seg) { const s = C.rag.seg[n]; if (!s.b) continue; const c = C.rag.pos('pelvis'), r = C.rag.pos(n).sub(c).setY(0), l = v3(s.b.linvel()); s.b.setLinvel(l.lerp(V(-r.z, 0, r.x).multiplyScalar(-K.spin).setY(l.y), Math.min(1, a * 6)), true); } st.add('dizzy', a * 5, src); if (this.pool('sp', a, 1.5)) st.puke(1); g.brain.balance = Math.min(g.brain.balance, .1); break;
      case 'forget': g.mind?.forget(); st.add('dizzy', 4, src); g.say('He forgot everything he learned'); break;
      case 'rage': st.add('rage', 25, src); v.stamina = 1; v.pain = 0; v.fear = 0; v.stun = 0; break;
      case 'tickle': st.add('laugh', 1.1, src); v.fear = 0; break; case 'poke': push(14); if (face && h.rest.z > C.sk.J.head.z + .4 * S) st.add('blind', 1, src); v.hurtPain(.02); g.sound.gate('pk', .1) && g.sound.tone(p, .12, 520, 700, .06); break;
      case 'smoke': st.add('blind', a * .6 * near, src); st.add('cough', a * 1.5 * near, src); break;
      case 'vines': st.add('vines', a * 6, src); break;
    }
    if (!['heal', 'youth', 'poke', 'forget', 'rage', 'tickle'].includes(el)) g.weapons.scare(p, d);
  }
  shock(seg, h, p, k, src, mild) {
    const g = this.g, C = g.C, v = C.vit, reg = segRegion(seg), x = k * C.ev.through('shock', reg) * (1 + v.wet), S = C.sk.S; v.charge = 1; v.spasm = Math.max(v.spasm, .35 + x * 1.1); v.hurtPain(.05 + x * .3); if (Math.random() < .5 + x) C.wounds.add({ seg, kind: 'burn', a: h.rest, r: (.018 + .05 * x) * S, depth: cl(.2 + x * .5, .2, .95) }); v.harmHeart(x * (mild ? .015 : .05)); if (Math.random() < x * (mild ? .03 : .24)) v.stopHeart('shock'); v.note({ harm: 'shock', src, seg, amount: .1 + x, kill: 2 }); for (let i = 0; i < 4; i++) g.fx.puff(p, V(rnd(-2, 2), rnd(0, 2.4), rnd(-2, 2)), .012, 3, rnd(.08, .25)); if (g.sound.gate('shk', .09)) { g.sound.hiss(p, .35, rnd(3000, 6500), 3, .05); g.sound.tone(p, .10, 120, 90, .08, 'sawtooth'); } if (x > .5 && seg === 'head') C.hair.heat(h.rest, .2 * S, .5);
  }
  eyes(a, src) { this.g.C.states.add('blind', a * 8, src); }
  // moves his whole body at once
  shove(d, v) { v *= live.knock; const C = this.g.C, n = d.clone().normalize(); for (const k in C.rag.seg) { const s = C.rag.seg[k]; if (s.b) s.b.applyImpulse(n.clone().multiplyScalar(v * s.b.mass()).add(V(0, v * .12 * s.b.mass(), 0)), true); } if (v > 1.4) this.g.brain.balance -= v * .4; }
  heal(a) { const C = this.g.C, v = C.vit; if (v.dead) return; C.wounds.tick(a * K.heal); for (const n in v.bones) { const b = v.bones[n]; if (b.s) { b.heal += a * .22; b.leak = 0; if (b.heal >= 1) { b.s = 0; b.heal = 0; b.open = 0; C.rag.firm(n); } } } v.blood = Math.min(v.max, v.blood + v.max * a * .10); for (const k of ['heart', 'lungs', 'guts', 'liver', 'brain']) v[k] = Math.min(1, v[k] + a * .15); v.pain = Math.max(0, v.pain - a * .4); if (!v.beating && v.heart > .3) { v.beating = true; v.hr = 50; } v.noAir = 0; C.states.clear(['poison', 'cough', 'blind', 'bees', 'itch']); C.states.acid = {}; for (const e of 'LR') C.face.swell[e] = Math.max(0, C.face.swell[e] - a * .5); }
  // everything of his inside a ball gets some, less the further out it is
  burst(p, r, el, k, src, o = {}) {
    const g = this.g, C = g.C; if (C) { const L = C.rag.names().filter(n => C.rag.seg[n]?.on).map(n => [n, C.rag.pos(n).distanceTo(p)]).filter(x => x[1] < r).sort((a, b) => a[1] - b[1]); const whole = ['flash', 'sound', 'glue', 'bees', 'poison', 'sleep', 'laugh', 'shock', 'itch', 'vines'].includes(el); for (const [n, d] of whole ? L.slice(0, 1) : L) { const w = C.rag.pos(n), q = C.place(n, w.clone().add(p.clone().sub(w).clampLength(0, .2))); this.hit(el, { seg: el === 'flash' || el === 'sound' ? 'head' : n, rest: q.rest, point: w, u: q.u }, k * (1 - d / r * .7), src, w.clone().sub(p), { once: 1, ...o }); } }
    for (const x of [...g.objects.list]) { const q = v3(x.body.translation()); if (q.distanceTo(p) < r) g.react?.el(el, x, x.parts[0], k, src, q); }
  }
}

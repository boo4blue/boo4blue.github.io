// Genetics and resistances. Each man is born with two copies (alleles) of a handful of genes; together they set how well he
// handles poison, gas, heat, cold, pain and hunger. On top of that, anything that hurts him and does not kill him builds
// resistance to that one thing (like real tolerance): bigger doses teach more, but a dose past his limit kills him.
// Resistance fades slowly if he is not exposed. He also doses himself on purpose, a little at a time, once he has
// learned what poison does. Everything is saved in his character (def.genes, def.resist).
import { cl, rnd, hash } from './math.js';
import { GENES as K, STATE } from './tuning.js';
import { live } from './settings.js';

const ALLELE = 'ABCDEFGH';
export class Genes {
  constructor(g) { this.g = g; this.C = null; this.ui = 0; this.pend = {}; }
  // born once, kept forever
  born(def) {
    if (def.genes?.v === K.version) return def.genes; const seed = (def.name || 'him').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + (def.born || 0);
    const G = { v: K.version, list: {} }; let i = 0;
    for (const k in K.genes) { const a = hash(seed, i++), b = hash(seed, i++ + 50); G.list[k] = { a: Math.floor(a * 4), b: Math.floor(b * 4) }; }
    def.genes = G; def.resist ??= {}; def.exposed ??= {}; return G;
  }
  // 0..1 how strong a gene is: allele 0 is weak, 3 is strong; the stronger copy counts more (partly dominant)
  power(k) { const C = this.g.C; if (!C) return .5; const G = this.born(C.def).list[k]; if (!G) return .5; const hi = Math.max(G.a, G.b), lo = Math.min(G.a, G.b); return (hi * K.dominance + lo * (1 - K.dominance)) / 3; }
  code(k) { const G = this.born(this.g.C.def).list[k]; return ALLELE[G.a] + ALLELE[G.b].toLowerCase(); }
  // what is left of a harm after his genes and his built-up resistance
  through(kind) { const C = this.g.C; if (!C) return 1; const r = C.def.resist?.[kind] || 0, gk = K.harmGene[kind], gp = gk ? this.power(gk) : .5; return cl((1 - r * K.resistMax) * (1 + (.5 - gp) * K.geneSwing), .05, 2); }
  resist(kind) { return this.g.C?.def.resist?.[kind] || 0; }
  // wrap his systems once per body so every harm passes through here
  attach(C) {
    if (C.genesOn) return; C.genesOn = 1; this.born(C.def); const me = this, S = C.states, Vt = C.vit;
    const add = S.add.bind(S); S.add = (k, x, src) => { if (K.states.includes(k) && x > 0) { x *= me.through(k); me.felt(k, x); } return add(k, x, src); };
    const burn = Vt.burn.bind(Vt); Vt.burn = (n, x, src) => { if (x > 0) { x *= me.through('heat'); me.felt('heat', x * .2); } return burn(n, x, src); };
    const chill = Vt.chill.bind(Vt); Vt.chill = (n, x, at, src) => { if (x > 0) { x *= me.through('cold'); me.felt('cold', x * .2); } return chill(n, x, at, src); };
    const pain = Vt.hurtPain.bind(Vt); Vt.hurtPain = p => pain(p * (1 + (.5 - me.power('nerve')) * K.geneSwing * .6));
  }
  // a dose he took: remember it, so if he lives through it he grows tougher to it
  felt(k, x) { const C = this.g.C; C.def.exposed[k] = (C.def.exposed[k] || 0) + x; this.pend[k] = (this.pend[k] || 0) + x; this.peak = Math.max(this.peak || 0, C.states?.s?.[k] || 0); }
  tick(dt) {
    const g = this.g, C = g.C; if (!C) return; if (C !== this.C) { this.C = C; this.pend = {}; this.attach(C); } const v = C.vit, R = C.def.resist, S = C.states.s;
    // too much at once kills, however tough he is
    const tox = S.poison || 0, limit = K.lethal * (1 + this.resist('poison') * K.lethalGrow) * (1 + (this.power('detox') - .5) * .6);
    if (!v.dead && tox > limit) { v.die('poison', 'The poison was stronger than his body could take'); this.pend = {}; return; }
    // a tough liver: built resistance and a strong detox gene take back part of what poison does to the liver each second
    if (tox > 0 && !v.dead) v.liver = Math.min(1, v.liver + dt * tox * STATE.poison.liver * live.poison * Math.min(.95, this.resist('poison') * K.resistMax + (this.power('detox') - .5) * .4));
    // lived through it: when a dose has cleared, he keeps some of what it taught him
    for (const k in this.pend) { if ((S[k] || 0) > K.clear || v.dead) continue; const x = this.pend[k]; delete this.pend[k]; if (x < K.minLearn) continue;
      const was = R[k] || 0, gain = K.learn * Math.sqrt(x) * (1 - was) * (.6 + this.power(K.harmGene[k] || 'detox') * .8); R[k] = cl(was + gain, 0, K.cap);
      if (Math.floor(R[k] * 100) > Math.floor(was * 100)) g.say(`${C.def.name || 'He'} lived through it: ${K.names[k] || k} resistance ${Math.round(was * 100)}% -> ${Math.round(R[k] * 100)}%`); }
    // unused resistance slowly fades
    if ((this.ui -= dt) <= 0) { this.ui = 1; for (const k in R) if (!(S[k] > 0)) R[k] = Math.max(0, R[k] - K.fade); }
    // hunger and thirst follow his metabolism gene
    g.needs.rate = 1 + (this.power('metab') - .5) * K.geneSwing;
  }
  // the panel: genes with their two copies, and every resistance as a bar with a number
  panel() {
    const C = this.g.C; if (!C) return ''; this.born(C.def); const R = C.def.resist, E = C.def.exposed, row = (name, val, note) => `<div class="gr"><span>${name}</span><u><i style="width:${Math.round(val * 100)}%"></i></u><b>${Math.round(val * 100)}%</b><em>${note}</em></div>`;
    let h = `<h3>Genes</h3><p class="gn">Two copies of each gene. Capital = stronger copy. Born with these; they never change.</p>`;
    for (const k in K.genes) { const p = this.power(k); h += row(`${K.genes[k][0]} <small>${this.code(k)}</small>`, p, p > .7 ? 'strong' : p < .35 ? 'weak' : 'average'); }
    h += `<h3>Resistances</h3><p class="gn">Built by surviving things. Fade slowly if unused. Too much at once still kills.</p>`;
    for (const k of K.shown) h += row(K.names[k], R[k] || 0, E[k] ? `felt ${E[k].toFixed(1)}` : 'never felt');
    h += `<p class="gn">Poison it takes to kill him now: about ${(K.lethal * (1 + this.resist('poison') * K.lethalGrow) * (1 + (this.power('detox') - .5) * .6)).toFixed(2)} (a full syringe is about 1).</p>`;
    return h;
  }
}
void rnd;

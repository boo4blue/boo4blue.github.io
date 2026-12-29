// What is inside him, as real things: heart, lungs, liver, stomach, kidneys, a long rope of guts, and a brain. They can fall out, be picked up, thrown and burst.
import * as THREE from 'three';
import { V, cl, rnd, v3, q4, merge, tubeGeo, hash } from './math.js';
import { FILTER } from './ragdoll.js';
import { SPILL } from './tuning.js';

// name: where it sits (rig units), which region, colour, weight in kg, which part of his health it is
export const ORGANS = {
  heart: { p: [.05, 2.60, .10], in: 'che', c: '#a3161d', kg: .32, vit: 'heart' }, 'left lung': { p: [-.235, 2.62, -.02], in: 'che', c: '#d98b8e', kg: .5, vit: 'lungs' }, 'right lung': { p: [.245, 2.62, -.04], in: 'che', c: '#d58488', kg: .5, vit: 'lungs' }, liver: { p: [-.13, 2.12, .10], in: 'pel', c: '#6b1f1b', kg: 1.4, vit: 'liver' }, stomach: { p: [.14, 2.10, .10], in: 'pel', c: '#d59a88', kg: .3, vit: 'guts' }, 'left kidney': { p: [-.17, 1.92, -.13], in: 'pel', c: '#7d2622', kg: .15 }, 'right kidney': { p: [.17, 1.92, -.13], in: 'pel', c: '#7d2622', kg: .15 }, guts: { p: [.03, 1.99, .43], in: 'pel', c: '#b8625a', kg: 1.1, vit: 'guts' }, brain: { p: [0, .16, -.03], in: 'head', c: '#dba09c', kg: 1.3, vit: 'brain' },
};
const ball = (a, b, c, f, m = 26, q = 18) => { const g = new THREE.SphereGeometry(1, m, q), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = f ? f(v) : 1; p.setXYZ(i, v.x * a * k, v.y * b * k, v.z * c * k); } g.computeVertexNormals(); return g; }, at = (g, x, y, z) => (g.translate(x, y, z), g);
export const shape = (n, S) => {
  const s = x => x * S; if (n === 'heart') return merge([ball(s(.105), s(.135), s(.10), v => (1 - .30 * Math.max(0, -v.y) ** 2) * (1 + .05 * Math.sin(v.x * 7 + v.y * 4))), tubeGeo([V(0, s(.10), 0), V(s(.02), s(.17), 0), V(s(-.05), s(.20), s(-.02))], [s(.036), s(.032), s(.026)], 9, 8), tubeGeo([V(s(-.05), s(.08), s(.02)), V(s(-.07), s(.16), s(.02))], [s(.026), s(.022)], 8, 5), tubeGeo([V(s(.05), s(.08), s(-.02)), V(s(.09), s(.14), s(-.03))], [s(.022), s(.018)], 8, 5)]);
  if (n.includes('lung')) { const d = n[0] === 'l' ? -1 : 1; return merge([ball(s(.145), s(.30), s(.185), v => (1 - .22 * ss2(v.y)) * (1 - .22 * Math.exp(-(((v.y + .12 + v.z * .25) / .06) ** 2))) * (1 + .03 * Math.sin(v.x * 11) * Math.sin(v.y * 9 + v.z * 7))), tubeGeo([V(s(-d * .10), s(.10), 0), V(s(-d * .17), s(.18), 0)], [s(.028), s(.022)], 8, 5)]); }
  if (n === 'liver') return ball(s(.25), s(.105), s(.155), v => (1 - .32 * Math.max(0, v.x)) * (1 - .14 * Math.exp(-(((v.x - .1) / .07) ** 2)) * Math.max(0, v.z))); if (n === 'stomach') return merge([ball(s(.12), s(.10), s(.085), v => 1 + .18 * v.x * v.y), tubeGeo([V(s(.08), s(.05), 0), V(s(.10), s(.12), 0)], [s(.03), s(.024)], 8, 4), tubeGeo([V(s(-.10), s(-.03), 0), V(s(-.17), s(-.05), 0)], [s(.035), s(.022)], 8, 4)]); if (n.includes('kidney')) return ball(s(.05), s(.085), s(.04), v => 1 - .30 * Math.exp(-(((v.y) / .35) ** 2)) * Math.max(0, n[0] === 'l' ? v.x : -v.x));
  if (n === 'brain') return merge([ball(s(.50), s(.40), s(.47), v => 1 - .13 * Math.exp(-((v.x / .05) ** 2)) * (v.y > -.4 ? 1 : 0) - .085 * Math.exp(-((Math.sin(v.x * 13 + Math.sin(v.y * 9 + v.z * 5) * 2.2 + Math.sin(v.z * 11) * 1.4) / .30) ** 2)) - .05 * Math.exp(-((Math.sin(v.y * 12 + Math.sin(v.x * 8) * 2 + v.z * 7) / .28) ** 2)), 72, 50), at(ball(s(.20), s(.12), s(.14), v => 1 + .03 * Math.sin(v.y * 40)), 0, s(-.30), s(-.24)), tubeGeo([V(0, s(-.26), s(-.12)), V(0, s(-.48), s(-.14))], [s(.075), s(.05)], 9, 6)]);
};
function ss2(y) { return cl((y + .1) / 1.1, 0, 1) ** 2; }

export class Insides {
  constructor(game) { this.g = game; this.L = []; }
  reset() { this.L = []; }
  gone(n) { return !!this.g.C?.out?.[n]; }
  // the piece of him that holds this organ now
  home(n) { const C = this.g.C, o = ORGANS[n], S = C.sk.S, p = V(...o.p).multiplyScalar(S); if (o.in === 'head') { p.add(C.sk.J.head); const h = C.heads.find(x => !(x.dead < 9e9) && x.has(p)); return h && { seg: h.head, p }; } const h = C.hunks.find(x => !(x.dead < 9e9) && x.has(n === 'guts' ? p.clone().setZ(.15 * S) : p)); if (!h) return null; const seg = o.in === 'che' ? h.che || h.pel : h.pel || h.che; return { seg, p }; }
  // it falls out. push: how it is thrown
  spill(n, push = V(), src) {
    const g = this.g, C = g.C; if (!C || C.out[n]) return null; const h = this.home(n), s = h && C.rag.seg[h.seg]; if (!s) return null; C.out[n] = g.time; const o = ORGANS[n], S = C.sk.S, w = C.rag.toWorld(h.seg, h.p), q = C.rag.rot(h.seg), v = v3(s.b.linvel()).add(push), vit = C.vit; C.inner?.lose(n);
    if (o.vit === 'heart') { vit.heart = 0; vit.stopHeart('heart'); } else if (o.vit === 'lungs') vit.lungs = Math.max(0, vit.lungs - .5); else if (o.vit === 'brain') vit.brain = Math.min(vit.brain, 0); else if (o.vit) vit[o.vit] = Math.min(vit[o.vit], o.vit === 'guts' ? .12 : .05); g.fx.blood(w, push.lengthSq() ? push : V(0, 1, 0), 22, 2.2); g.sound.splat(w, 2); g.say(n === 'guts' ? 'His guts are out' : `His ${n} fell out`); vit.note({ harm: 'tear', src: src || vit.trail.at(-1)?.src || 'wound', seg: h.seg, amount: 1.5 });
    if (n === 'guts') return this.rope(h, w, q, v, s); const geo = shape(n, S), pts = new Float32Array(geo.attributes.position.array), t = g.objects.make(n, [{ t: 'organ', geo, pts, m: 'flesh', c: o.c, s: [.1, .1, .1], vol: o.kg / 1050, p: [0, 0, 0] }], w, q, { v, w: V(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)) }); this.wait(t); t.organ = n; t.out = g.time; this.L.push(t); return t;
  }
  // a few metres of it, in links. one end stays with him
  rope(h, w, q, v, s) {
    const g = this.g, C = g.C, S = C.sk.S, W = g.world, R = g.R, r = .042 * S, l = .11 * S, N = SPILL.links; let last = null; for (let i = 0; i < N; i++) { const geo = new THREE.CapsuleGeometry(r * (.92 + .2 * hash(i, 4)), l, 5, 12), a = [1.3, -1.2, .7, -.9][i % 4], p = w.clone().add(V((i % 5 - 2) * .035, -.012 * (i % 6), .02 + .012 * (i % 3)).applyQuaternion(q)); const t = g.objects.make('guts', [{ t: 'cyl', geo, m: 'flesh', c: ['#b8625a', '#a9524c', '#c2706a'][i % 3], s: [r, l + r, r], vol: ORGANS.guts.kg / N / 1050, p: [0, 0, 0] }], p, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a)), { v: v.clone().add(V(rnd(-.4, .4), rnd(-.3, .3), rnd(-.4, .4))), small: 1 }); t.organ = 'guts'; t.parts[0].hp = 40; t.out = g.time; this.wait(t);
      const j = last ? W.createImpulseJoint(R.JointData.spherical({ x: 0, y: -(l + r) / 2, z: 0 }, { x: 0, y: (l + r) / 2, z: 0 }), last.body, t.body, true) : W.createImpulseJoint(R.JointData.spherical(h.p.clone().sub(s.rest), { x: 0, y: (l + r) / 2, z: 0 }), s.b, t.body, true); j.setContactsEnabled(false); t.link = j; last = t; this.L.push(t); } return last;
  }
  // it starts inside him, so for a moment it only touches the ground
  wait(t) { t.free = this.g.time + .55; for (const p of t.parts) p.col.setCollisionGroups(FILTER.loose); }
  tick(dt) {
    const g = this.g; for (const t of [...this.L]) { if (!g.objects.list.includes(t)) { this.L.splice(this.L.indexOf(t), 1); continue; } if (t.free && g.time > t.free) { t.free = 0; for (const p of t.parts) p.col.setCollisionGroups(t.small ? FILTER.shard : FILTER.object); } const age = g.time - t.out, p = v3(t.body.translation()); if (age < 6 && Math.random() < dt * (t.small ? 1.2 : 4)) g.fx.drop(p, V(rnd(-.2, .2), 0, rnd(-.2, .2)), rnd(.003, .007), '#7a0509');
      if (t.organ === 'heart') { const k = Math.max(0, 1 - age / SPILL.beats), b = k > 0 ? 1 + .16 * k * Math.max(0, Math.sin(age * 7.5)) ** 4 : .95; t.group.scale.setScalar(b); if (k > .05 && Math.sin(age * 7.5) > .97 && g.sound.gate('hb', .4)) { g.fx.blood(p, V(rnd(-1, 1), 1, rnd(-1, 1)), 4, 1.4 * k); g.sound.tone(p, .2, 70, 45, .1); } } }
  }
  // what a cut or a rip lets out. near: how close each organ is to the opening
  open(near, push, src, chance = SPILL.chance) { let k = 0; for (const n in ORGANS) { if (this.gone(n)) continue; const h = this.home(n); if (!h) continue; const d = near(h.p, n, h.seg); if (d < SPILL.reach[ORGANS[n].in] && Math.random() < chance) { if (this.spill(n, push().add(V(rnd(-.5, .5), rnd(0, .8), rnd(-.5, .5))), src)) k++; } } return k; }
}
void q4;

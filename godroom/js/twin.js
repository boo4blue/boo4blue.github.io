// A full copy of him with his own body, blood, wounds and mind. The clone runs on a second view of the game: everything is shared
// except the few things that belong to one person, so every rule that works on him works on the clone too.
import { live } from './settings.js';
import { V, cl, rnd, v3 } from './math.js';
import { TWIN as T } from './tuning.js';
import { Character } from './character.js';
import { Evolution } from './evolve.js';
import { Vitals } from './vitals.js';
import { States } from './states.js';
import { Elements } from './elements.js';
import { Hurt } from './hurt.js';
import { Brain } from './brain.js';
import { Mind } from './mind.js';
import { Insides } from './organs.js';
import { ROOM } from './world.js';
const NOBODY = { isHim: false, obj: null, world: null, seg: null, end() {} }, HELD = h => Object.create(h, { isHim: { value: true } }), NAME = 'clone';
// a punch, kick or swing from one person to another. A and B are game views
export function blow(A, B, pw, d, name, at, by) {
  const C = B.C; if (!C || C.vit.dead) return; let seg = null, k = .55; for (const n of C.rag.names()) { const s = C.rag.seg[n]; if (!s.on) continue; const l = C.rag.pos(n).distanceTo(at) - (n === 'head' ? .26 : n === 'chest' || n === 'pelvis' ? .14 : 0); if (l < k) { k = l; seg = n; } } if (!seg) return; const c = C.rag.pos(seg), p = c.clone().addScaledVector(d, -(seg === 'head' ? .26 : seg === 'chest' || seg === 'pelvis' ? .13 : .05)), q = C.place(seg, p), h = { seg, rest: q.rest, u: q.u, point: p, normal: d.clone().negate() };
  if (B.mind.meet(h, d, 'swing', by) === 'dodge') return; const S = C.rag.seg[seg]; if (!S) return; S.b.applyImpulseAtPoint(d.clone().multiplyScalar(pw * T.push * live.knock), p, true); B.brain.balance -= pw * T.trip; const it = A.mind.carry.o, sharp = it?.sharp?.length; B.hurt.blunt(seg, p, T.base + pw * T.hit, { m: 2.5 + A.mind.carry.kg, hard: it ? .95 : .72, area: it ? .06 : .075, src: by.src, dir: d }); if (sharp && C.rag.seg[seg]) B.hurt.stab(seg, q.rest, d.clone().applyQuaternion(C.rag.rot(seg).invert()), { r: .014, deep: .03 + .004 * pw, src: by.src, world: p, u: q.u }); B.threat = { p: A.C.rag.pos('chest'), t: A.time }; void name;
}
export class Twin {
  constructor(g) { this.g = g; this.v = null; this.wins = [0, 0]; this.t = 0; }
  get C() { return this.v?.C; }
  get alive() { return !!this.v && !this.v.C.vit.dead; }
  // make the copy. he starts as good as the original is right now
  spawn() {
    this.clear(); const g = this.g, me = this; if (!g.C) return; const d = JSON.parse(JSON.stringify({ ...g.C.def, wounds: null, oldBones: null, cuts: null, hairState: null })); d.look.eyeColor = '#ff2a20'; d.look.topColor = T.shirt; d.look.bottomColor = '#5a1a1c'; d.name = NAME; d.deaths = 0; d.ai = 'lives';
    const v = this.v = Object.create(g); Object.assign(v, { twin: this, hits: [], threat: null, flung: null, fell: 0, pv: null, pit: null, gym: null, me: null, haul: null, layer: 'skin', mind: null, onHurt: e => v.mind.felt(e), healed: null, onSay: null, trainSpeed: 1 }); Object.defineProperty(v, 'grab', { get: () => g.grab.who === v ? HELD(g.grab) : NOBODY }); v.say = () => {}; v.shake = () => {}; v.onDeath = w => { v.mind.died(w); me.fell(); }; v.hurt = new Hurt(v); v.el = new Elements(v); v.insides = new Insides(v); v.mind = new Mind(v); v.foes = me.eyes(); v.replay = { on: false, hurt() {}, died() {}, record() {}, reset() {}, cut() {} };
    const p = g.C.rag.pos('pelvis'), H = ROOM.half - 1.6, a = rnd(6.28), at = V(cl(p.x + Math.sin(a) * T.far, -H, H), .02, cl(p.z + Math.cos(a) * T.far, -H, H)), C = v.C = new Character(g.env, d); C.ev = new Evolution(C); C.mass = C.weight() * C.ev.weight(); C.spawn(g.world, g.R, at, Math.atan2(p.x - at.x, p.z - at.z)); C.rag.twin = 1; for (const n in C.rag.seg) { const s = C.rag.seg[n]; s.game = v; C.rag.collider(s); } C.start(); C.vit = new Vitals(C, v); C.states = new States(C, v); C.wounds.now = () => g.time; C.inner = null; v.brain = new Brain(C, v); v.brain.yaw = Math.atan2(p.x - at.x, p.z - at.z); v.mind.enter(C); C.ev.show(); this.foe = { foe: 1, twin: this, get pos() { return me.C.rag.pos('chest'); }, get dead() { return !me.alive; }, set stun(t) { v.brain.balance = Math.min(v.brain.balance, -.4); }, src: 'the clone', max: 100, D: { hit: { k: 1 } }, h: 1.4, r: .15 }; for (let i = 0; i < 24; i++) g.fx.puff(at.clone().add(V(rnd(-.4, .4), rnd(0, 1.5), rnd(-.4, .4))), V(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)), .3, 5, .7, '#ff4030'); g.sound.whoosh(at, 1); this.over = 0;
  }
  // how the clone sees the world: its only enemy is him
  eyes() { const me = this, g = this.g, him = { foe: g, src: 'he', max: 100, r: .15 }, t = { foe: him, get low() { return g.C.rag.pos('chest').y < .55; }, r: T.space, at: () => g.C.rag.pos(me.high ? 'head' : 'chest').add(V(0, me.high ? 0 : .08, 0)), hurt: (pw, d, n, at) => { me.high = Math.random() < .4; blow(me.v, g, pw, d, n, at, me.foe); } }; return { list: [], target: () => g.C && !g.C.vit.dead ? t : null, dangers() {}, press: () => V(), area() {}, pick: () => null, near: () => false, each() {}, blast() {}, clear() {} }; }
  // how he sees the clone
  target() { const me = this, g = this.g; return this.seen ??= { foe: null, get low() { return me.C.rag.pos('chest').y < .55; }, r: T.space, at: () => me.C.rag.pos(me.low ? 'chest' : 'head').add(V(0, me.low ? .08 : 0, 0)), hurt: (pw, d, n, at) => { me.low = Math.random() < .6; blow(g, me.v, pw, d, n, at, { src: g.C.def.name.toLowerCase(), max: 100 }); } }; }
  get at() { return this.C.rag.pos('pelvis'); }
  clear() { const v = this.v; if (!v) return; if (this.g.grab.who === v) this.g.grab.end(); v.mind.leave(); v.C.states.dispose(); v.insides.reset?.(); v.C.dispose(); this.v = null; this.seen = null; }
  // the clone lost
  fell() { this.wins[0]++; this.over = this.g.time + T.wait; this.g.mind.practise('hit', 6); this.g.mind.practise('counter', 3); this.g.say(`He beat his clone. Him ${this.wins[0]}, clones ${this.wins[1]}`); }
  // he lost
  won() { if (!this.v) return; this.wins[1]++; this.g.say(`The clone won. Him ${this.wins[0]}, clones ${this.wins[1]}`); }
  tick(dt) {
    const g = this.g, v = this.v; if (g.env.at !== 'clone') { if (v) this.clear(); return; } if (!v) { if (g.C && !g.C.vit.dead && !g.menu && !g.creating && (this.t += dt) > T.start) { this.t = 0; this.spawn(); } return; } const C = v.C; v.brain.tick(dt); v.mind.tick(dt); this.n = v;
    if (this.over && g.time > this.over && live.autoClone && !g.C?.vit.dead) this.spawn();
  }
  // every physics step
  step(dt) { const v = this.v; if (!v) return; v.brain.drive(dt); v.C.rag.remember(); }
  after(dt, life) { const v = this.v; if (!v) return; const C = v.C; v.fell = C.airT > .2 ? .4 : Math.max(0, v.fell - dt); for (const [s, p, x, o] of v.hits) v.hurt.blunt(s, p, x, o); v.hits.length = 0; C.states.tick(dt); C.vit.tick(dt, life); v.stop(dt); C.sync(dt); v.U(C); v.insides.tick(dt); }
  // ---- your weapons on the clone
  pick(ray) { if (!this.v) return null; const h = this.C.pick(ray); return h ? { foe: this.foe, node: h.seg, him: h, point: h.point, dist: h.dist } : null; }
  struck(h, x, d, src, el, kind) { const v = this.v, m = h.him; if (!v || !m || !v.C.rag.seg[m.seg]) return; const dr = d.clone().applyQuaternion(v.C.rag.rot(m.seg).invert()), s = v.C.rag.seg[m.seg]; s.b.applyImpulseAtPoint(d.clone().multiplyScalar(Math.min(9, 1 + x * .15) * live.knock), m.point, true); if (el) v.el.hit(el, m, x / 26, src, d); else if (kind === 'blade' || kind === 'saw') { if ((s.cutX = (s.cutX || 0) + x) > 9) { const e = V(rnd(-1, 1), rnd(-1, 1), 0).normalize().multiplyScalar(.07 * v.C.sk.S); v.hurt.cut(m.seg, m.rest.clone().sub(e), m.rest.clone().add(e), { depth: cl(.25 + s.cutX * .02, .2, .95), src, u: m.u, world: m.point, dir: d.clone().negate() }); if ((s.cutAll = (s.cutAll || 0) + s.cutX) > 95 && s.kind.length === 2) v.hurt.lose(m.seg, { rest: m.rest, u: m.u }, m.point, src, 'cut'); s.cutX = 0; } } else if (kind === 'gun' || kind === 'dart') v.hurt.stab(m.seg, m.rest, dr, { r: .012, deep: cl(x / 130, .03, .3), src, kind: 'hole', world: m.point, u: m.u }); else v.hurt.blunt(m.seg, m.point, 2 + x * .32, { m: 6, hard: 1, area: .08, src, dir: d }); }
  // fire, gas, ice and electric fields reach the nearest part of him
  area(A, dt, el) { const C = this.v?.C; if (!C || !A.at) return; let b = null, k = 1e9; for (const n of C.rag.names()) { const p = C.rag.pos(n), d = Math.hypot(p.x - A.at.x, p.z - A.at.z); if (d < k && Math.abs(p.y - A.at.y) < (A.h || 2.5)) { k = d; b = n; } } if (!b || k > (A.r || 1) + .15) return; if (dt > .2 && el === 'shock') { this.v.hurt.zap(b, C.rag.pos(b), .9 + dt * .5, A.src); return; } if (!el) return; const p = C.rag.pos(b), q = C.place(b, p); this.v.el.hit(el, { seg: b, rest: q.rest, u: q.u, limb: q.limb, region: q.region, point: p, normal: V(0, 1, 0) }, dt * (A.k || 1) * T.field, A.src || el); }
  blast(p, power, src) { if (this.v) this.v.hurt.blast(p, power, src); }
}
void v3;

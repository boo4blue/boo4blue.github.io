// How he moves in a fight: stepping aside, keeping his arms up, hitting back, and practising on a punching bag.
// A target is anything with at() (where to hit), hurt(power, direction, name) and r (how wide it is).
import { live } from './settings.js';
import { V, cl, mix, rnd, v3 } from './math.js';
import { FIGHT as F, MIND as K } from './tuning.js';
const UP = V(0, 1, 0);
export class Fight {
  constructor(mind) { this.m = mind; this.g = mind.g; this.reset(); }
  reset() { this.side = null; this.blow = null; this.next = 0; this.bag = null; this.combo = 0; }
  // a quick step out of the way of something coming along d
  dodge(d) { const g = this.g, b = g.brain, p = g.C.rag.pos('pelvis'), flat = d.clone().setY(0); if (flat.lengthSq() < .01) flat.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); flat.normalize(); let s = flat.clone().cross(UP).multiplyScalar(Math.random() < .5 ? 1 : -1).addScaledVector(flat, .5).normalize(); const q = this.m.open(p, s, 1.1); s = q.sub(p).setY(0).normalize(); this.side = { d: s, t: g.time + K.stepT, tilt: Math.sign(s.dot(V(Math.cos(b.yaw), 0, -Math.sin(b.yaw)))) || 1 }; g.C.rag.push(s.clone().multiplyScalar(1.3)); g.C.vit.stamina = cl(g.C.vit.stamina - .05, 0, 1); g.sound.whoosh(p, .3); }
  // after a dodge or a block he may knock the weapon out of your hand
  answer(how, foe) { const g = this.g, m = this.m; if (!live.fights || how === 'shot') return; m.practise('counter', .8); if (foe) { if (Math.random() < live.counter * (.25 + K.counter * m.skill('counter'))) { this.blow = null; const T = g.foes.target(g.C.rag.pos('pelvis')); if (T) { this.start(T, 1.3); this.next = g.time + .3; m.practise('counter', 1); } } return; } if (Math.random() < live.counter * K.counter * m.skill('counter') * g.C.vit.awake) this.swat = g.time + .16; }
  get arms2() { const v = this.g.C.vit; return ['L', 'R'].filter(s => v.works('UA_' + s) * v.works('FA_' + s) > .4); }
  tick(dt) {
    const g = this.g; if (this.swat && g.time > this.swat) { this.swat = 0; if (this.m.on && this.arms2.length) { const c = g.env.camera, at = g.C.rag.pos('chest').add(c.position.clone().sub(g.C.rag.pos('chest')).normalize().multiplyScalar(.6)); this.start({ at: () => at, r: .1, hurt: () => {} }, 0); g.weapons.disarm(); this.m.practise('counter', 2); g.say(`He knocked the ${g.weapons.name.toLowerCase()} out of your hand`); g.sound.thud(at, 6, .8); g.shake(.25); } }
    const B = this.blow; if (!B) return; B.t += dt; if (!B.did && B.t > F.time * .45) { B.did = 1; this.land(B); } if (B.t > F.time) this.blow = null;
  }
  // begin a punch, kick or swing at a target
  start(T, power = 1) { const a = this.arms2, item = this.m.carry.o; if (this.blow) return; const kick = !item && (!a.length || Math.random() < (T.low ? .8 : .25)) && Math.min(...this.g.brain.legs()) > .6; this.combo = (this.combo + 1) % 2; this.blow = { T, t: 0, power, kick, s: item ? this.m.carry.s : a.length > 1 ? 'LR'[this.combo] : a[0] || 'R' }; }
  land(B) {
    const g = this.g, C = g.C, m = this.m, st = C.def.stats, at = B.T.at(), me = C.rag.pos('chest'), d = at.clone().sub(me), far = d.length(); if (!B.power) return; if (far > F.reach * C.sk.S / .36 + B.T.r + (m.carry.o ? m.carry.long : 0)) { g.sound.whoosh(at, .4); return; } d.normalize(); const it = m.carry.o, k = .6 + .8 * m.skill('hit'), pw = (it ? F.punch + F.swingKg * Math.sqrt(m.carry.kg) * 2 + (it.sharp?.length ? F.sharp : 0) : B.kick ? F.kick * st.legs ** .6 : F.punch * st.arms ** .6) * k * mix(.5, 1, C.vit.stamina) * live.muscle ** .4 * B.power;
    B.T.hurt(pw, d, it ? it.name.toLowerCase() : B.kick ? 'kick' : 'fists', at); g.sound.thud(at, pw * .8, .6); C.vit.stamina = cl(C.vit.stamina - F.tire * live.tire, 0, 1); m.practise('hit', .5); st.arms += .0004 * live.train; if (it && !g.objects.list.includes(it)) m.carry.reset();
  }
  // walk up to a target, keep hitting it, step around it between hits
  onto(T, p, dt) {
    this.g.C.vit.pain = Math.min(this.g.C.vit.pain, F.adrenaline);
    const g = this.g, m = this.m, at = T.at(), d = at.clone().sub(p).setY(0), l = d.length(), R = F.reach * .75 + T.r + m.carry.long * .6; m.facing = at.clone(); if (l > R) return { act: 'close', goal: at, run: l > 2 ? 1 : .55, near: R * .9 }; if (!this.blow && g.time > this.next) { this.start(T); this.next = g.time + F.time + mix(F.rest[1], F.rest[0], m.skill('hit')) * rnd(.6, 1.3); this.turnT = Math.random() < .5 ? 1 : -1; } if (l < R * .6) return { act: 'close', want: d.normalize().multiplyScalar(-1.1) }; const out = T.foe ? g.foes.press(p, T.foe) : V(); return { act: 'spar', want: d.normalize().cross(UP).multiplyScalar(.5 * (this.turnT || 1)).addScaledVector(out, 1.6 + 1.6 * m.skill('dodge')) }; void dt;
  }
  plan(dt, p, b) {
    const g = this.g, m = this.m; if (this.side) { if (g.time < this.side.t && b.state === 'stand') { m.facing = g.threat && g.time - g.threat.t < 2 ? g.threat.p.clone() : null; return { act: 'dodge', want: this.side.d.clone().multiplyScalar(K.step) }; } this.side = null; } if (b.state !== 'stand') return null;
    const T = live.fights && g.foes?.target?.(p); if (T) return this.onto(T, p, dt);
    // nobody to fight: work the bag for a while when there is one
    if (this.bag && (g.time > this.bag.t || !g.objects.list.includes(this.bag.o))) { this.bag = null; this.bagT = g.time + rnd(12, 30); } if (!this.bag && g.time > (this.bagT || 0) && g.C.vit.stamina > .7 && g.C.vit.pain < .25 && g.time - m.you > 8) { const o = g.objects.list.find(o => o.name === 'Punching bag' && o.whole && v3(o.body.translation()).distanceTo(p) < 7); if (o) this.bag = { o, t: g.time + rnd(12, 22) }; else this.bagT = g.time + 1; }
    if (this.bag && g.time - m.you > 5) { const o = this.bag.o; return this.onto({ r: .16, at: () => v3(o.body.worldCom()).add(V(0, .15, 0)), hurt: (pw, d, n, at) => { o.body.applyImpulseAtPoint(d.clone().multiplyScalar(pw * 1.4), at, true); } }, p, dt); } return null;
  }
  pose(p, b) {
    const S = this.side, B = this.blow; if (S && b.act === 'dodge') Object.assign(p, { side: -.42 * S.tilt, lean: .28, knee: [.8, .8], hip: [.5, .5], arm: 1.2, elbow: 1.8, out: .3 }); if (['spar', 'close'].includes(b.act) || B) { const o = Math.sin(this.g.time * 7) * .03; Object.assign(p, { arm: [1.05, 1.0], elbow: [1.95, 1.95], out: .16, lean: .14, bob: (p.bob || 0) + o }); if (!b.want.lengthSq()) Object.assign(p, { hip: [.22, -.14], knee: .28 }); }
    if (B) { const k = B.t / F.time, x = k < .45 ? k / .45 : 1 - (k - .45) / .55, w = k < .2 ? -k * 2 : x; if (B.kick) { const i = B.s === 'L' ? 0 : 1, h = [0, 0], n = [.15, .15]; h[i] = 1.45 * x; n[i] = 1.2 * (1 - x); Object.assign(p, { hip: h, knee: n, lean: -.18 * x, high: undefined }); } else { p.twist = (B.s === 'L' ? .5 : -.5) * w; p.lean = .14 + .16 * x; if (this.m.carry.o) { const i = B.s === 'L' ? 0 : 1; p.arm = [1, 1]; p.elbow = [1.8, 1.8]; p.arm[i] = k < .35 ? mix(1.2, 2.7, k / .35) : mix(2.7, .8, cl((k - .35) / .25, 0, 1)); p.elbow[i] = k < .35 ? 1.4 : .25; } } }
  }
  arms(b) { const B = this.blow; if (!B || B.kick || this.m.carry.o) return; const k = B.t / F.time, x = k < .2 ? 0 : k < .5 ? (k - .2) / .3 : 1 - (k - .5) / .5; if (x > .05) b.reach(B.s, B.T.at(), cl(x * 1.3, 0, 1)); }
}

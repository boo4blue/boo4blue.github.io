// What he remembers and how good he has become. Everything that hurts him teaches him something, and dying teaches him most.
// This file decides what he should do about danger. fight.js moves him in a fight, carry.js handles things he picks up.
import { live } from './settings.js';
import { V, cl, mix, rnd, v3 } from './math.js';
import { MIND as K } from './tuning.js';
import { ROOM } from './world.js';
import { Fight } from './fight.js';
import { Carry } from './carry.js';

export const SKILLS = { dodge: 'Dodging', block: 'Blocking', hit: 'Attacking', counter: 'Counterattacks', aim: 'Throwing', grip: 'Breaking free', escape: 'Escaping traps', care: 'Treating wounds' };
const SKIP = new Set(['floor', 'time', 'wall', 'his injuries']), fresh = () => ({ know: {}, xp: {}, lives: 0, best: 0, hits: 0 });
// what a trap or field counts as, when it goes by another name in his memory
const names = s => String(s || '').toLowerCase();
export class Mind {
  constructor(g) { this.g = g; this.M = fresh(); this.fight = new Fight(this); this.carry = new Carry(this); this.D = []; this.Dt = 0; this.mad = 0; this.grip = 0; this.leapT = 0; }
  enter(C) { const d = C.def; this.M = d.mind ??= fresh(); this.M.xp ??= {}; this.M.know ??= {}; this.t0 = this.g.time; this.mad = 0; this.you = -99; this.grip = 0; this.patch = null; this.taught = {}; this.pinT = 0; this.leapT = 0; this.inT = null; this.outT = 0; this.fight.reset(); this.carry.reset(); const w = this.after; this.after = null; if (w && live.smart && this.known(w) > .3) this.g.say(`He remembers the ${w}`); }
  leave() { this.carry.drop(); }
  // the memory wipe: gone for good
  forget() { Object.assign(this.M, fresh()); this.mad = 0; }
  get body() { return this.g.C; }
  // can he think and move right now
  get on() { const C = this.g.C, v = C?.vit; return !!(live.smart && v && !v.dead && !v.frozen && this.g.brain.mode === 'lives' && v.awake > .55 && !(v.stun > 0) && !(v.spasm > 0)); }
  skill(k) { return 1 - Math.exp(-(this.M.xp[k] || 0) / K.practice[k]); }
  level(k) { return Math.max(1, Math.round(this.skill(k) * 100)); }
  practise(k, x = 1) { if (!live.smart) return; const was = this.level(k); this.M.xp[k] = Math.min(1e4, (this.M.xp[k] || 0) + x * (k === 'escape' || k === 'care' ? live.learn : live.fight)); const now = this.level(k); if (Math.floor(now / 10) > Math.floor(was / 10)) this.g.say(`${SKILLS[k]} is now ${now}`); }
  about(src) { return this.M.know[names(src)] ??= { h: 0, d: 0, a: 0 }; }
  known(src) { const k = this.M.know[names(src)]; return k ? 1 - Math.exp(-(k.h * K.hurt + k.d * K.death + k.a * K.beat)) : 0; }
  get weapon() { return this.g.weapons.name === 'Hand' ? 'your hand' : names(this.g.weapons.src); }
  // called for every single injury
  felt(e) {
    if (!live.smart || this.g.C?.vit.frozen) return; const s = names(e.src); if (s && !SKIP.has(s)) { const was = this.taught[s] || 0, x = Math.min(K.life - was, Math.min(3, e.amount || .2)); if (x > 0) { this.taught[s] = was + x; this.about(s).h += x * live.learn; } } if (s === this.weapon || this.g.grab.isHim) { this.you = this.g.time; this.mad = Math.min(1, this.mad + K.angry * Math.min(2, e.amount || .2)); }
  }
  died(d) {
    if (!live.smart) return; const s = names(d.why?.src), M = this.M; M.lives++; M.best = Math.max(M.best, this.g.time - this.t0); if (s && !SKIP.has(s)) { this.about(s).d += live.learn; this.after = s; } for (const k of ['dodge', 'block', 'counter', 'grip', 'escape', 'care']) M.xp[k] = (M.xp[k] || 0) + (k === 'escape' || k === 'care' ? 3 * live.learn : 2 * live.fight); this.carry.drop();
  }
  // he got off a trap by himself
  escaped(T) { const a = this.about(T.src); a.a++; this.practise('escape', 5); this.g.say(`He got away from the ${T.name}. ${a.a === 1 ? 'First time' : a.a + ' times now'}`); }
  // how long a trap keeps him frozen in surprise. less every time he meets it
  nerve(src) { return live.smart ? 1 - .94 * this.known(src) : 1; }

  // ---- when something is about to land on him. returns 'dodge', 'block' or nothing
  meet(h, d, how, foe) {
    if (!h || !this.on) return ''; const g = this.g, b = g.brain, v = g.C.vit, src = foe ? foe.src : this.weapon, k = .3 + .7 * this.known(src); this.practise('dodge', .5); this.practise('block', how === 'swing' || how === 'cut' ? .7 : .1); if (b.state !== 'stand' || g.grab.isHim || g.C.states.has('stuck') || g.C.states.has('vines') || g.C.states.has('blind') || v.stamina < .06) return '';
    const legs = Math.min(...b.legs()), alert = k * (1 - .5 * Math.min(1, v.pain)) * mix(.5, 1, v.stamina); if (g.time > (this.restT || 0) && Math.random() < live.dodge * K.dodge[how] * this.skill('dodge') * alert * legs) { this.restT = g.time + K.rest; this.fight.dodge(d); this.about(src).a += .4; this.practise('dodge', 1.5); if (!foe || foe.max > 60) g.say('Dodged'); this.fight.answer(how, foe); return 'dodge'; }
    if ((how === 'swing' || how === 'cut') && !/^(TH|SH|FT|pelvis)/.test(h.seg) && Math.random() < live.block * K.block * this.skill('block') * alert) { b.guard = K.guard; this.practise('block', 1.5); if (!foe || foe.max > 60) g.say('Blocked'); this.fight.answer(how, foe); return 'block'; } return '';
  }
  // how much of a hit still gets through his arms, or a landing he was ready for
  soften(seg, src) { if (!live.smart || !this.g.C || this.g.C.vit.dead) return 1; let f = 1; const b = this.g.brain; if (b.guard > 0 && !/^(TH|SH|FT)/.test(seg) && src !== 'fall') f *= mix(...K.shield, this.skill('block')); if ((src === 'fall' || src === 'floor' || src === this.g.flung?.src) && this.on) f *= 1 - K.brace * this.skill('escape') * Math.max(this.known('fall'), .3 * this.known(src)); return f; }

  // ---- things in the room that can hurt him
  look(p) {
    const g = this.g, L = []; const add = (q, r, src, w = 1) => { if (q.distanceTo(p) < r + K.see) L.push({ p: q, r, src, w }); };
    for (const f of g.shots.fields) if (f.at) add(f.at, f.r || 1, f.src, .6); for (const m of g.shots.mines) add(v3(m.o.body.translation()), .7, m.src, .2); for (const b of g.weapons.bombs) if (g.objects.list.includes(b.o)) add(v3(b.o.body.translation()), 3.0, b.name, .9); for (const b of g.shots.remotes) if (g.objects.list.includes(b.o)) add(v3(b.o.body.translation()), 2.2, b.src, .3);
    for (const o of g.objects.list) { if (o === this.carry.o) continue; if (o.fire > 0) add(v3(o.body.translation()), .7, 'fire', .5); else if (o.run && o.whole || o.def?.does?.some(d => d.on.includes('near'))) add(v3(o.body.translation()), .9, o.name, 0); } g.foes?.dangers?.(add); return L;
  }
  // the way out of everything he knows about, or null when he is fine where he is
  away(p) {
    if (this.g.time > this.Dt) { this.Dt = this.g.time + .15; this.D = this.look(p); } const o = V(); let run = 0; for (const x of this.D) { const k = Math.max(this.known(x.src), x.w * (.25 + .75 * this.skill('escape'))); if (k < .12) continue; const d = p.clone().sub(x.p).setY(0), l = d.length(), R = x.r + K.margin * k; if (l > R) continue; if (l < .05) d.set(rnd(-1, 1), 0, rnd(-1, 1)); o.addScaledVector(d.normalize(), k * (1.2 - l / R)); run = Math.max(run, k * (1.3 - l / R)); }
    if (o.lengthSq() < .004) return null; return { goal: this.open(p, o.normalize(), 2.6), run: cl(.45 + run, .45, 1) };
  }
  // a spot in that direction that is inside the room and not part of a machine
  open(p, d, far) { const g = this.g, H = ROOM.half - 1; for (const a of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.8]) { const e = d.clone().applyAxisAngle(V(0, 1, 0), a), q = p.clone().addScaledVector(e, far); if (Math.abs(q.x) > H || Math.abs(q.z) > H || g.pit?.danger(q.x, q.z)) continue; if (this.D.some(x => this.known(x.src) > .3 && Math.hypot(q.x - x.p.x, q.z - x.p.z) < x.r)) continue; return q; } return p.clone().addScaledVector(d, far); }
  // something big to stand behind
  cover(p) { const g = this.g, c = g.env.camera.position; let best = null, k = 6; for (const o of g.objects.list) { const kg = o.body.mass(); if (o.small || kg < 24 || o === this.carry.o) continue; const q = v3(o.body.translation()), d = q.distanceTo(p); if (d < k) { k = d; best = q.clone().add(q.clone().sub(c).setY(0).normalize().multiplyScalar(.75)); } } return best; }

  // what he should do now. null lets him go on with his day
  decide(dt, p, b) {
    if (!this.on) return null; const g = this.g, C = g.C, v = C.vit, t = g.time; this.facing = null; const F = this.fight.plan(dt, p, b); if (F) return F; if (b.state !== 'stand') return null;
    const run = this.away(p); if (run) return { act: 'avoid', ...run };
    const hot = t - this.you < K.hot, brave = this.mad + this.skill('counter') * .6 + this.skill('aim') * .5 - v.fear * .45; const c = this.carry.plan(dt, p, b, hot && live.fights ? brave : 0, hot); if (c) return c;
    if (hot && this.known(this.weapon) > .3 && ['gun', 'dart', 'orb', 'beam'].includes(g.weapons.w.kind) && g.weapons.t < 4) { const q = this.cover(p); if (q) { this.facing = g.env.camera.position.clone(); return q.distanceTo(p) > .5 ? { act: 'avoid', goal: q, run: 1 } : { act: 'hide' }; } }
    if (live.cares && t - this.you > 3.5 && !g.C.states.has('stuck')) { const w = this.worst(); if (w) { if (this.patch?.w !== w) this.patch = { w, t: 0 }; this.patch.t += dt; if (this.patch.t > mix(...K.patch, this.skill('care'))) { w.treated = 1; this.patch = null; C.wounds.repaint(); this.practise('care', 1.5); g.say('He tied off a wound'); } return { act: 'hold' }; } } this.patch = null;
    return null;
  }
  worst() { const C = this.g.C; let b = null, k = .22 * (1.3 - this.skill('care')); for (const w of C.wounds.list) if (w.kind !== 'stain' && !w.treated && w.bleed > k && C.rag.seg[w.seg]?.on) { k = w.bleed; b = w; } return b; }

  tick(dt) {
    const g = this.g, C = g.C; if (!C) return; this.mad = Math.max(0, this.mad - dt * K.calm); this.carry.tick(dt); const v = C.vit, b = g.brain, p = C.rag.pos('pelvis');
    // machines teach him even while he is stunned, and the more he knows the less pain can stop him
    if (live.smart && !v.dead && !v.frozen && b.mode === 'lives' && g.pit && !g.grab.isHim) { const q = this.zone(p); if (q) { this.trapped(dt, p, v, b, q); this.inT = q.T; this.outT = 0; } else { this.pinT = 0; if (this.inT && (this.outT += dt) > 1.2) { if (!g.flung && v.awake > .3) this.escaped(this.inT); this.inT = null; } } } else if (g.grab.isHim || v.dead) this.inT = null;
    if (!this.on) { this.grip = 0; return; } this.fight.tick(dt);
    // held in your hand
    if (g.grab.isHim && g.grab.seg && C.rag.seg[g.grab.seg]?.on && live.fights) { this.you = g.time; const s = this.skill('grip'), T = mix(...K.grip, s ** .7); this.practise('grip', dt * .7); v.stamina = cl(v.stamina - dt * .03, 0, 1); this.grip += dt / T * live.grip * C.def.stats.arms ** .4 * mix(.3, 1, v.stamina); if (this.grip >= 1) { this.grip = 0; const at = g.grab.world?.clone() || p; g.grab.end(); C.rag.push(p.clone().sub(at).setY(0).normalize().multiplyScalar(1.6).add(V(0, .6, 0))); this.practise('grip', 3); g.say('He broke your grip'); g.sound.thud(at, 5, .5); } } else this.grip = Math.max(0, this.grip - dt * .5);
  }
  trapped(dt, p, v, b, q) { const k = this.known(q.T.src) * (.2 + .8 * this.skill('escape')); this.practise('escape', dt * .22); v.pain = Math.min(v.pain, mix(1.6, .75, k)); v.stun = Math.max(0, v.stun - dt * K.rally[0] * k); v.spasm = Math.max(0, v.spasm - dt * 2.5 * k); if (!(v.stun > 0) && v.ratio > .7 && v.beating && v.brain > .3 && v.air > .4) v.awake = Math.min(1, v.awake + dt * K.rally[1] * k); if (v.awake < .3 || v.spasm > .1 || v.stun > .4 || this.g.time < (b.keep || 0)) return; if (v.under > 0) this.swim(dt, q.T); else this.scramble(dt, p, v, b, q, k); }
  // the machine he is in: its middle and how far it reaches
  zone(p) { const P = this.g.pit, L = P.last, z = L?.on && L.zone; if (z && Math.abs(p.x - L.x) < z[0] && Math.abs(p.z - L.z) < z[1]) return { T: L, box: z }; const T = P.danger(p.x, p.z); return T && !T.zone ? { T, box: T.box } : null; }
  // the nearest way out, once he has worked out that he should leave
  exit(p) { const q = live.smart && this.g.pit && this.zone(p); if (!q || this.known(q.T.src) < .25) return null; const { T, box } = q, dx = p.x - T.x, dz = p.z - T.z; if (T.out) return V(T.x + T.out[0] * (box[0] + .8), 0, Math.abs(dz) > .7 ? T.z : p.z); return !T.side && box[0] - Math.abs(dx) < box[1] - Math.abs(dz) ? V(T.x + Math.sign(dx || 1) * (box[0] + .8), 0, p.z) : V(p.x, 0, T.z + Math.sign(dz || 1) * (box[1] + .8)); }
  // everything he has goes into getting to the nearest edge, whatever is holding him
  scramble(dt, p, v, b, { T, box }, k) {
    const g = this.g, C = g.C; if (k < .1) return; const dx = p.x - T.x, dz = p.z - T.z, ax = T.out ? !!T.out[0] : T.side ? false : box[0] - Math.abs(dx) < box[1] - Math.abs(dz), d = T.out ? V(T.out[0], 0, T.out[1]) : ax ? V(Math.sign(dx || 1), 0, 0) : V(0, 0, Math.sign(dz || 1)), left = ax ? box[0] - dx * d.x : box[1] - dz * d.z;
    const pins = Object.values(C.rag.seg).filter(s => s.on && s.pin); if (pins.length) { this.pinT += dt; if (this.pinT > mix(...K.unpin, k)) { this.pinT = 0; for (const s of pins) { s.pin = null; s.free = g.pit.t + 1.4; } v.hurtPain(.12); this.leapT = 0; this.practise('escape', 2); g.say(`He pulled himself off the ${T.src}`); g.sound.tear(p); } return; }
    // at the wall of a pit: hands on the edge, and up
    if (p.y < .35 && left < 1.15) { const up = mix(...K.ledge, k) * mix(.5, 1, v.stamina); for (const n of C.rag.names()) { const s = C.rag.seg[n]; if (!s.on) continue; const l = s.b.linvel(); s.b.setLinvel({ x: l.x * .8 + d.x * (p.y > -.35 ? 2.2 : .5), y: Math.max(l.y, up), z: l.z * .8 + d.z * (p.y > -.35 ? 2.2 : .5) }, true); } v.stamina = cl(v.stamina - dt * .08, 0, 1); this.practise('escape', dt * .5); return; }
    // wading and dragging himself. walking is left to his legs
    const deep = p.y < .55 || !['stand'].includes(b.state); if (deep) { const x = Math.min(1, dt * K.pull * k), sp = K.crawlOut * k * mix(.4, 1, v.stamina) * (b.state === 'air' ? K.air : 1); for (const n of ['chest', 'pelvis', 'head']) { const s = C.rag.seg[n]; if (!s?.on) continue; const l = v3(s.b.linvel()), now = l.dot(d); if (now < sp) s.b.setLinvel(l.addScaledVector(d, (sp - now) * x), true); } v.stamina = cl(v.stamina - dt * .05, 0, 1); }
    if (g.time > this.leapT && (left < 1.2 || !deep || T.wall) && Math.random() < dt * 9 * k) this.leap(p, d, k, T);
  }
  // out of there in one jump. he jumps as high as the wall in front of him needs
  leap(p, d, k, T) { const g = this.g, C = g.C, v = C.vit, legs = Math.max(...g.brain.legs()); this.leapT = g.time + K.leapRest * (1.4 - .6 * k); if (legs < .3 || v.stamina < .05) return; const wall = Math.max(0, .5 - p.y) + (T.wall || 0), need = Math.sqrt(19.6 * live.gravity * wall) * 1.12, up = Math.min(Math.max(mix(...K.leap, k), need), K.climb * (.45 + .6 * k)) * legs ** .5 * C.def.stats.legs ** .3; C.rag.push(d.clone().multiplyScalar(1.2 + 2.4 * k).add(V(0, up, 0))); v.stamina = cl(v.stamina - .07, 0, 1); g.brain.keep = 0; g.sound.whoosh(p, .4); this.practise('escape', .6); }
  // he was not born able to swim. he works it out
  swim(dt, T) { const g = this.g, C = g.C, s = Math.max(this.known('water') * .7, this.skill('escape') * .5); this.about('water').h += dt * .9 * live.learn; if (s < .12) return; const up = s * 11 * dt, c = C.rag.pos('chest'), d = T ? V(c.x - T.x, 0, c.z - T.z) : V(); if (d.lengthSq() < .01) d.set(1, 0, 0); d.normalize().multiplyScalar(dt * 2.4 * s); for (const n of ['chest', 'head', 'pelvis']) { const z = C.rag.seg[n]; if (!z?.on) continue; const l = z.b.linvel(); z.b.setLinvel({ x: l.x + d.x, y: Math.min(2.2, l.y + up), z: l.z + d.z }, true); } if (T && s > .35 && g.time > this.leapT && C.rag.pos('head').y > (T.rim || 2.6)) { this.leapT = g.time + .8; C.rag.push(d.normalize().multiplyScalar(2.6).add(V(0, 3.6 + 2 * s, 0))); this.practise('escape', 1); } }

  // ---- how it looks
  pose(p, b) { this.fight.pose(p, b); this.carry.pose(p, b); if (b.act === 'hide') Object.assign(p, { hip: 1.5, knee: 2.1, lean: .55, arm: 1.5, elbow: 1.7, high: undefined, nod: .1 }); }
  arms(b, dt) { this.fight.arms(b, dt); this.carry.arms(b, dt); }
  // for his page: skills and what he is careful of
  facts() { const M = this.M; return { lives: M.lives, best: Math.max(M.best, this.g.time - (this.t0 || 0)), hits: M.hits || 0, skills: Object.keys(SKILLS).map(k => [SKILLS[k], this.level(k)]), know: Object.entries(M.know).map(([n, k]) => ({ n, sure: Math.round(this.known(n) * 100), deaths: Math.round(k.d / Math.max(.01, live.learn)), got: Math.floor(k.a) })).filter(x => x.sure > 4).sort((a, b) => b.sure - a.sure).slice(0, 24) }; }
}

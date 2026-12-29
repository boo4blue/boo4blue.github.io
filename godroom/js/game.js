import { Stuck } from './stuck.js';
import { fallBones } from './fallbones.js';
// Runs everything: physics steps, hits, his body and mind, your input. Other files do the work; this one keeps them in order.
import { live } from './settings.js';
import * as THREE from 'three';
import { V, cl, v3, rnd } from './math.js';
import { PHYS, MATERIAL, TIME, HURT, MOVE, DROP } from './tuning.js';
import { makeWorld, resize, ROOM } from './world.js';
import { Character } from './character.js';
import { Evolution } from './evolve.js';
import { Vitals } from './vitals.js';
import { Hurt } from './hurt.js';
import { Brain } from './brain.js';
import { FX } from './fx.js';
import { Sound } from './sound.js';
import { Objects } from './objects.js';
import { Grab } from './grab.js';
import { View } from './view.js';
import { Weapons } from './weapons.js';
import { Inner, activity } from './inner.js';
import { Replay } from './replay.js';
import { Pit } from './pit.js';
import { Insides } from './organs.js';
import { States } from './states.js';
import { Elements } from './elements.js';
import { Shots } from './shots.js';
import { React } from './react.js';
import { Mind } from './mind.js';
import { Foes } from './foes.js';
import { Twin } from './twin.js';
import { Gym } from './gym.js';
import { Motion } from './motion.js';
import { Haul } from './haul.js';
import { Muscles } from './muscles.js';
import { Orb } from './orb.js';
import { Wild } from './wild.js';
import { Nails } from './nails.js'; import { Joints } from './joints.js';
import { Needs } from './needs.js';
import { Chores } from './chores.js';
import { Claims } from './claims.js';
import { Spawner } from './spawn.js';
import { Genes } from './genes.js';
import { Poisoning } from './poisoning.js';
import { Use } from './use.js';

export class Game {
  constructor(R, canvas, phone) { this.R = R; this.me = new Motion(this); this.haul = new Haul(this); this.nails = new Nails(this); this.joins = new Joints(this); this.needs = new Needs(this); this.stuck = new Stuck(this); this.use = new Use(this); this.claims = new Claims(this); this.spawner = new Spawner(this); this.genes = new Genes(this); this.poisoning = new Poisoning(this); this.chores = new Chores(this); this.canvas = canvas; this.time = 0; this.env = makeWorld(R, canvas, phone); this.world = this.env.world; this.sound = new Sound(this.env.camera); this.objects = new Objects(this); this.grab = new Grab(this); this.view = new View(this); this.fx = new FX(this); this.hurt = new Hurt(this); this.weapons = new Weapons(this); this.el = new Elements(this); this.shots = new Shots(this); this.react = new React(this); this.insides = new Insides(this); this.replay = new Replay(this); this.env.clock = () => this.time; this.layer = 'skin'; this.mind = new Mind(this); this.foes = new Foes(this); this.twin = new Twin(this); this.gym = null; this.orb = new Orb(this); this.rescue = null; this.onHurt = e => { this.replay.hurt(e); this.mind.felt(e); }; this.speed = 0; this.acc = 0; this.hits = []; this.paused = false; this.C = null; this.ray = new THREE.Raycaster(); this.tool = 'hand'; this.handPower = 1; }
  resize(w, h) { resize(this.env, w, h); }
  // move to another place: 'room' or 'pit'
  // stay: he comes along exactly as he is, wounds and all
  go(name, stay) { if (this.env.at === name) return; if (this.C) { this.me.free('L'); this.me.free('R'); this.me.legs(true); this.me.st = 'ground'; this.haul?.drop?.(1); } if (this.replay.on) this.replay.stop(); this.grab.end(); this.nails.clear(); this.joins.clear(); this.objects.clear(); this.foes.clear(); this.twin.clear(); this.shots.clear(); this.fx.clean(); this.pit = null; this.gym = null; const P = this.env.go(name); if (name === 'pit') this.pit = new Pit(this, P); if (P.traps && name !== 'pit') this.pit = new Wild(this, P); if (name === 'gym') this.gym = new Gym(this, P); this.flung = null; this.view.spot = null; if (this.C) { if (!stay) this.enter(this.C.def); else { this.mind.inT = null; this.mind.D = []; this.threat = null; } } }
  // on his feet in the middle of the room
  stand() { Pit.prototype.pose.call({ g: this }, V(0, 1.6 * this.C.sk.S, 0), .2); }
  say(t) { this.onSay?.(t); } shake(k) { this.view.shake = Math.min(1, this.view.shake + k); if (k > .3 && live.buzz && this.env.phone) try { navigator.vibrate?.(Math.min(80, k * 60)); } catch { /* not allowed here */ } }
  // bring a character into the room
  enter(def, at = V(0, .02, 0)) { this.leave(); const C = this.C = new Character(this.env, def); C.ev = new Evolution(C); C.mass = C.weight() * C.ev.weight(); C.spawn(this.world, this.R, at, .2); C.start(); C.vit = new Vitals(C, this); C.states = new States(C, this); C.muscles = new Muscles(C); this.me.reset(); C.wounds.now = () => this.time; this.replay.reset(); this.insides.reset(); C.inner = new Inner(C); this.brain = new Brain(C, this); this.brain.yaw = .2; this.brain.mode = def.ai || 'lives'; this.mind.enter(C); if (def.wounds) { C.wounds.load(def.wounds); for (const w of C.wounds.list) w.old = 1; } C.ev.show(); this.threat = null; this.flung = null; this.hurt.last = {}; if (def.startAge) def.age = Math.min(def.age, 1e3); if (this.layer !== 'skin') this.see(this.layer); this.onEnter?.(C); return C; }
  // skin, muscle, bone or damage
  see(mode) { const C = this.C; this.layer = mode; if (!C) return; if (mode !== 'skin' && !C.inner.group.length) C.inner.build(); C.inner.show(mode); }
  leave() { if (!this.C) return; this.me.free('L'); this.me.free('R'); this.me.st = 'ground'; this.haul?.drop?.(1); if (this.replay.on) this.replay.stop(); this.grab.end(); this.nails.clear(); this.joins.clear(); this.use.stop(); this.use.wait = 5; this.mind.leave(); this.objects.freeAll(); this.C.states?.dispose(); this.C.dispose(); this.C = null; }
  respawn() { this.onRespawn?.(); const d = this.C.def; if (this.C.vit.dead) { delete d.hunger; delete d.thirst; d.age = d.startAge ?? (d.startAge = 25); d.hairState = d.baseHair || null; } this.enter(d); this.sound.whoosh(null, 1); }
  onDeath(d) { const def = this.C.def; def.deaths = (def.deaths || 0) + 1; const m = d.why; if (m) this.C.ev.stress(['heat', 'cold', 'shock', 'blast', 'cut', 'pierce', 'tear', 'blunt'].includes(m.harm) ? m.harm : 'blunt', m.seg ? ({ head: 'head', chest: 'torso', pelvis: 'torso' })[m.seg] || this.area(m.seg) : 'torso', 1, m.conds, true); this.mind.died(d); this.twin.won(); this.sound.gloom(); this.replay.died(); this.onDead?.(d); }
  area(n) { const k = n.slice(0, 2), s = n[3]; return ({ UA: 'arm', FA: 'arm', HA: 'hand', TH: 'leg', SH: 'leg', FT: 'foot' })[k] + s; }
  rayAt(x, y) { const r = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.env.camera); return this.ray; }
  // what is under a point on the screen: him or a thing, whichever is closer
  under(ray) { const a = this.C?.pick(ray), b = this.objects.pick(ray), fa = this.foes.pick(ray), fb = this.twin.pick(ray), f = fa && (!fb || fa.dist < fb.dist) ? fa : fb; if (f && (!a || f.dist < a.dist) && (!b || f.dist < b.dist)) return { foe: f }; if (a && (!b || a.dist < b.dist)) return { him: a }; return b ? { thing: b } : null; }
  explode(p, power, src) { this.fx.boom(p); this.shake(1); if (this.C) this.hurt.blast(p, power, src); this.foes.blast(p, power, src); this.twin.blast(p, power, src); for (const o of [...this.objects.list]) { const q = v3(o.body.translation()), d = q.distanceTo(p); if (d > 6) continue; const f = power * live.boom / (.4 + d * d), n = q.clone().sub(p).normalize().add(V(0, .4, 0)); o.body.applyImpulse(n.multiplyScalar(Math.min(24, f * 2.2) * o.body.mass()), true); if (f > 1.5) this.objects.hit(o, o.parts[Math.floor(rnd(o.parts.length))], f * 26, q); } this.threat = { p: p.clone(), t: this.time }; if (this.C) this.C.vit.fear = 1; }

  // one contact from the physics engine
  contact(e) {
    const W = this.world, a = W.getCollider(e.collider1()), b = W.getCollider(e.collider2()); if (!a || !b) return; let p = null, n = null; W.contactPair(a, b, (m, f) => { if (p || !m.numSolverContacts()) return; p = v3(m.solverContactPoint(0)); n = v3(m.normal()); void f; }); if (!p) return; const side = c => c.owner ? { s: c.owner, v: this.before(c.owner, p), m: c.owner.m } : c.thing ? { o: c.thing, pc: c.piece, v: this.before(c.thing, p), m: c.thing.body.mass() } : c.foe ? { w: c.foe.src, v: c.foe.pv?.clone() || V(), m: c.foe.kg, hard: .4 } : c.mover ? { w: c.mover.name, v: this.moving(c.mover, p), m: c.mover.free ? c.mover.mass : 1e6, hard: c.mover.hard } : { w: c.surface || 'wall', v: V(), m: 1e6, still: 1 }; const A = side(a), B = side(b), rel = A.v.clone().sub(B.v), vn = Math.abs(rel.dot(n)), slide = rel.clone().addScaledVector(n, -rel.dot(n)).length(), J = e.totalForceMagnitude() * PHYS.step;
    for (const [x, y] of [[A, B], [B, A]]) { if (x.o && !(x.o.whole && this.time - x.o.born < 1)) this.objects.hit(x.o, x.pc, J, p, vn, !!y.s); const O = x.s?.game || this; if (x.s && x.s.on && !y.s && O.C) { const into = (x === A ? rel.clone() : rel.clone().multiplyScalar(-1)); if (y.o?.held) continue; if (y.o && O === this && this.objects.tryStab(y.o, x.s.name, p, into.clone().multiplyScalar(-1))) continue; const mine = Math.min(O.C.mass, x.s.m + O.C.mass * .35), m = y.o ? y.m * mine / (y.m + mine) * (this.grab.obj === y.o ? 3 : 1) : mine; if ((O.gym?.acts || this.time < O.gym?.soft) && (y.still || y.w) && vn < 3.4) continue; if (O.me?.on && y.still && (vn < (/^(FT|SH|TH)/.test(x.s.name) ? MOVE.land : MOVE.soft) || O.me.busy(x.s.name))) continue; if (vn > 1.6 || slide > 2) O.hits.push([x.s.name, p, vn, { slide, m, hard: y.o ? MATERIAL[y.pc?.m]?.density ? HURT.hard[y.pc.m] ?? .8 : .8 : y.hard ?? 1, rough: y.still, joules: y.o && y.v.y < -DROP.fall && y.m >= DROP.kg && this.grab.obj !== y.o ? .5 * y.m * vn * vn : 0, area: y.o ? .09 : .16, src: y.o ? y.o.name.toLowerCase() : y.still && O.flung && this.time < O.flung.t ? O.flung.src : y.w === 'floor' ? (O.C.airT > .25 || O.fell > .2 ? 'fall' : 'floor') : y.w, dir: into }]); } if (x.o && !y.s && vn > 1.2) { const k = cl(vn * Math.min(2, x.m) / 12, 0, 1); x.pc.m === 'metal' ? this.sound.metal(p, k) : x.pc.m === 'glass' ? 0 : x.pc.m === 'wood' ? this.sound.gate('wd', .06) && this.sound.wood(p, k * .7) : this.sound.thud(p, vn, .6); } }
  }
  moving(m, p) { const v = m.b.linvel(), w = m.b.angvel(), c = m.b.translation(); return V(w.x, w.y, w.z).cross(V(p.x - c.x, p.y - c.y, p.z - c.z)).add(v3(v)); }
  before(o, p) { const c = o.rest ? o.b.translation() : o.body.worldCom(); return o.pw.clone().cross(V(p.x - c.x, p.y - c.y, p.z - c.z)).add(o.pv); }

  frame(dt) {
    this.onFrame?.(Math.min(dt, .05));
    dt = Math.min(dt, .05); this.real = dt; if (!this.replay.on) dt = Math.min(.12, dt * live.time); if (this.replay.on) { this.replay.tick(dt); this.fx.only = 1; this.fx.tick(this.replay.playing ? dt * this.replay.rate : 0); this.fx.only = 0; } else if (!this.paused) { this.time += dt; const C = this.C; if (C) { this.fell = C.airT > .2 ? .4 : Math.max(0, (this.fell || 0) - dt); C.muscles.tick(dt, this); this.me.tick(dt); this.haul?.tick(dt); this.brain.tick(dt); this.mind.tick(dt); } this.twin.tick(dt); this.acc += dt; let n = 0; while (this.acc >= PHYS.step && n < PHYS.maxSteps * 2 * Math.max(1, live.time)) { this.acc -= PHYS.step; n++; this.grab.step(PHYS.step); if (C) { this.brain.drive(PHYS.step); C.rag.remember(); } this.twin.step(PHYS.step); this.objects.remember(); this.pit?.step(PHYS.step); this.gym?.step(PHYS.step); this.use?.step(PHYS.step); this.me.step(PHYS.step); this.haul?.step(PHYS.step); this.rescue?.step(PHYS.step); this.world.step(this.env.events); this.env.events.drainContactForceEvents(e => this.contact(e)); } if (this.acc > .1) this.acc = 0; if (this.grav !== live.gravity) { this.grav = live.gravity; this.world.gravity = { x: 0, y: -PHYS.gravity * live.gravity, z: 0 }; for (const o of this.objects.list) o.body.wakeUp(); }
      this.objects.flush(); if (C) { for (const [s, p, v, o] of this.hits) { this.hurt.blunt(s, p, v, o); fallBones(this, s, p, o.joules); } this.hits.length = 0; C.states.tick(dt); C.vit.tick(dt, dt * TIME[this.speed][1]); this.nails.tick(dt); this.stuck.tick(dt); this.needs.tick(dt); this.genes.tick(dt); this.poisoning.tick(dt); this.chores.tick(dt); this.stop(dt); C.sync(dt); this.U(C); } else this.hits.length = 0; this.twin.after(dt, dt * TIME[this.speed][1]); this.pit?.tick(dt); this.gym?.tick(dt); this.rescue?.tick(dt); this.insides.tick(dt); this.objects.tick(); this.foes.tick(dt); this.weapons.tick(dt); this.shots.tick(dt); this.react.tick(dt); this.spawner.tick(dt); this.joins.tick(dt); this.fx.tick(dt); if (C && this.layer !== 'skin') { if (C.changed) { C.changed = 0; C.inner.build(); } C.inner.tick(dt, { vit: C.vit, act: activity(C, this.brain) }); } this.replay.record(); }
    this.view.tick(this.real); this.orb.tick(this.real); const f = this.view.mode === 'walk' ? this.view.pos : this.view.cur; this.env.follow(f); if (!this.noDraw) this.env.renderer.render(this.env.scene, this.env.camera);
  }
  // stopping dead from high speed tears things loose inside, even when the skin looks fine
  stop(dt) { const C = this.C, v = v3(C.rag.seg.chest.b.linvel()), was = this.pv; this.pv = v; if (!was || this.grab.isHim || dt > .034) { this.fast = null; return; } let kill = HURT.stopKill, from = HURT.stop; const sp = was.length(); if (was.y < -HURT.longFall) this.fast = { v: was.clone(), t: this.time }; let j = was.clone().sub(v).length(); if (this.fast && this.time - this.fast.t < HURT.landing) { j = Math.max(j, this.fast.v.clone().sub(v).length()); kill = HURT.fallKill; from = HURT.fallStop; } else this.fast = null; j *= C.ev.ease('shock', .14); if (j < from || sp < 1e-3) return; if (this.fast && v.length() > sp * .75) return; this.fast = null; const x = Math.min(1.4, (j - from) / kill), w = C.vit, e = w.trail.at(-1), src = this.flung && this.time < this.flung.t ? this.flung.src : e && this.time - e.t < .2 ? e.src : 'fall', why = { src, seg: 'chest', harm: 'blunt', amount: x * 3, conds: w.conds() }; w.note({ harm: 'blunt', src, seg: 'chest', amount: x * 3 }); w.harmHeart(x * rnd(.3, .8)); w.lungs = Math.max(.03, w.lungs - x * rnd(.3, .8)); w.liver -= x * rnd(.2, 1); w.guts -= x * rnd(.1, .6); w.harmBrain(x * rnd(.3, .8), why); w.stun = Math.max(w.stun, x * 9); if (w.bones.chest) w.bones.chest.leak = (w.bones.chest.leak || 0) + x * 12; }
  // how his skin shows what is going on inside
  U(C) { const v = C.vit, U = C.U; U.uPale.value = cl((1 - v.ratio) * 2.2, 0, 1); U.uDead.value += ((v.dead ? cl((this.time - v.dead.t) / 30, 0, .8) : 1 - Math.min(1, v.air * 1.3)) - U.uDead.value) * .02; U.uFlush.value = cl((1 - v.stamina) * .8, 0, 1); U.uSweat.value = cl((1 - v.stamina) * .9 + v.wet, 0, 1); U.uOld.value = cl((C.def.age - 42) / 45, 0, 1); const g = cl((C.def.age - 34) / 38, 0, 1); if (Math.abs(g - C.hair.grey) > .04) { C.hair.grey = g; C.hair.dirty = true; } }
  keep() { const C = this.C; if (!C) return; C.def.hairState = C.hair.save(); }
}

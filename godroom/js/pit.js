// Runs the Death Pit: the clock of every machine, and the few ways a machine can hurt him (saw through, chop, cut with light, crush, throw).
import { live } from './settings.js';
import * as THREE from 'three';
import { V, cl, rnd, axisQ, v3 } from './math.js';
import { PIT } from './tuning.js';

const Y = V(0, 1, 0), X = V(1, 0, 0);
export class Pit {
  constructor(game, place) { this.g = game; this.P = place; this.T = place.traps; this.t = 0; this.rate = 1; this.Q = []; this.last = null; for (const T of this.T) { T.on = true; T.u ??= 0; T.near = false; } }
  get S() { return this.g.C.sk.S; }
  step(dt) { const d = dt * this.rate * live.traps; this.t += d; for (const T of this.T) if (T.on && d > 0) { T.u += d; T.step?.(this, d); } }
  tick(dt) {
    const C = this.g.C, c = C?.rag.pos('chest'), d = dt * this.rate * live.traps; for (const T of this.T) { const was = T.near; T.near = !!c && Math.hypot(c.x - T.x, c.z - T.z) < (T.reach || PIT.near) || !!c && this.g.view.spot && T === this.look; if (!C) T.near = false; if (was && !T.near) T.away?.(this); T.always?.(this, T.on ? d : 0); if (T.near && T.on && C && d > 0) T.tick?.(this, d); } this.P.sync(); const B = this.P.bound || { half: PIT.half + 1, low: -8 }; if (c && (Math.abs(c.x) > B.half || Math.abs(c.z) > B.half || c.y < B.low || !isFinite(c.y))) this.pose(V(0, 1.2, 0), 0, V(0, -2, 0));
    for (const q of [...this.Q]) if (this.t >= q.t) { this.Q.splice(this.Q.indexOf(q), 1); q.f(); }
  }
  later(s, f) { this.Q.push({ t: this.t + s, f }); }
  sound(k, t) { return this.g.sound.gate('pit' + k, t); }
  why(src, seg, harm = 'blunt') { return { src, seg, harm, amount: 3, conds: this.g.C.vit.conds() }; }
  // every loose thing here: his pieces, parts that came off, and objects
  each(f) { const C = this.g.C; if (C) for (const n in C.rag.seg) { const s = C.rag.seg[n]; f(s.b, C.rag.pos(n), n, s); } for (const o of this.g.objects.list) f(o.body, v3(o.body.translation()), '', undefined, o); this.g.foes?.each(f); }
  solid(s, on) { const g = s.col.collisionGroups() >>> 0, w = (on ? g | 128 : g & ~128) >>> 0; if (w !== g) s.col.setCollisionGroups(w); s.ghost = !on; }
  mangle(n, at, depth) { const C = this.g.C, s = C.rag.seg[n]; if (!s || C.wounds.wait?.length > 8) return; const q = C.place(n, at); C.wounds.add({ seg: n, kind: 'gouge', a: q.rest, r: rnd(.030, .065) * C.sk.S, depth: cl(depth * rnd(.7, 1.2), .2, 1), ...this.g.hurt.bleedFor(C, n, depth * .8, .03 * C.sk.S, q.u) }); this.g.hurt.tearOpen(n, depth * .4, at, null, this.g.C.vit.trail.at(-1)?.src); }
  size(s) { const S = this.S, h = s.shape; return (h.ball ? h.ball : h.box ? h.box[0] : h.cap) * S; }
  // the two ends of a piece, in the world. for the head it starts inside the neck
  ends(n, s) { const R = this.g.C.rag, c = R.seg.chest; return n === 'head' ? [c && s.j ? R.toWorld('chest', c.c) : R.pos(n), R.pos(n)] : [R.toWorld(n, s.a), R.toWorld(n, s.c)]; }
  // where a flat plane passes through each piece
  cross(c, n, ok, f) { const C = this.g.C; for (const k of C.rag.names()) { const s = C.rag.seg[k]; if (!s?.on) continue; const [A, B] = this.ends(k, s), a = A.clone().sub(c).dot(n), b = B.clone().sub(c).dot(n), r = this.size(s); if (a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > (k === 'head' ? r * .8 : r * .7)) continue; const t = Math.abs(a - b) < 1e-5 ? .5 : cl(a / (a - b), 0, 1), p = A.lerp(B, t); if (ok(p, r)) f(k, s, p, t); } }
  // a spinning blade: c middle, n axis, r reach. gives back how many pieces it is touching
  slice({ c, n, r, src, dt, spin = 1, push }) {
    const C = this.g.C; if (!C) return 0; let k = 0; this.cross(c, n, (p, q) => { const d = p.clone().sub(c); d.addScaledVector(n, -d.dot(n)); return d.length() < r + q * .55; }, (name, s, p, t) => {
      k++; const out = p.clone().sub(c), tan = n.clone().cross(out).normalize().multiplyScalar(spin), need = PIT.saw[s.kind] ?? .3; const v = v3(s.b.linvel()); if (push) s.b.setLinvel(v.addScaledVector(tan, dt * 16).addScaledVector(push, dt * 7), true); s.saw = (s.saw || 0) + dt * C.ev.through('cut', this.area(name)); if (this.t - (s.sawT || -9) > .06) { s.sawT = this.t; const q = C.place(name, p), e = tan.clone().applyQuaternion(C.rag.rot(name).invert()).multiplyScalar(.11 * C.sk.S); this.g.hurt.cut(name, q.rest.clone().sub(e), q.rest.clone().add(e), { depth: cl(.4 + s.saw / need * .6, .3, 1), src, u: q.u, world: p, dir: tan }); if (Math.random() < .4) this.g.fx.chunks(p, 1); }
      if (s.saw > need) { s.saw = 0; this.part(name, s, p, t, src, 'cut', n); }
    }); return k;
  }
  area(n) { const k = n.slice(0, 2); return n === 'head' ? 'head' : n === 'chest' || n === 'pelvis' ? 'torso' : (k === 'UA' || k === 'FA' || k === 'HA' ? 'arm' : 'leg') + n[3]; }
  // all the way through one piece
  part(n, s, p, t, src, harm, N) { const g = this.g, C = g.C, v = C.vit; if (N && s.kind.length > 2 && !(n === 'head' && t < .55) && g.hurt.split(n, p, N, src, harm === 'heat' ? 'heat' : 'cut')) return; if (n === 'head') { if (t < .55) g.hurt.lose('head', { rest: C.sk.J.neck, u: 0 }, p, src, harm); else { this.mangle(n, p, 1); v.harmBrain(.9, this.why(src, n, harm)); } } else if (s.kind.length === 2) { const q = C.place(n, p); g.hurt.lose(n, { rest: q.rest, u: q.u }, p, src, harm); } else { this.mangle(n, p, 1); if (n === 'chest') { v.harmHeart(.55); v.lungs = Math.max(.03, v.lungs - .5); } else { v.guts -= .5; v.liver -= .3; } v.bones[n].leak = (v.bones[n].leak || 0) + 9; v.breakBone(n); } }
  // one heavy blade falling through a flat plane between two heights
  chop(c, n, half, y0, y1, src) { this.cross(c, n, p => Math.abs(p.x - c.x) < half + .1 && p.y > y0 && p.y < y1, (k, s, p, t) => { if (this.t - (s.chop || -9) < 1) return; s.chop = this.t; const C = this.g.C, q = C.place(k, p), e = V(.13 * C.sk.S, 0, 0); this.g.hurt.cut(k, q.rest.clone().sub(e), q.rest.clone().add(e), { depth: 1, src, u: q.u, world: p, dir: Y }); this.part(k, s, p, t, src, 'cut', n); }); }
  // a thin line of light. it closes what it cuts
  beam(o, d, L, src, dt) {
    const C = this.g.C; if (!C) return; for (const n of C.rag.names()) { const s = C.rag.seg[n]; if (!s?.on) continue; const [A, B] = this.ends(n, s), u = B.clone().sub(A), w = A.clone().sub(o), a = u.dot(u), b = u.dot(d), e = u.dot(w), f = d.dot(w), D = a - b * b, t = D < 1e-5 ? 0 : cl((b * f - e) / D, 0, 1), k = cl(d.dot(w.clone().addScaledVector(u, t)), 0, L), p = A.clone().addScaledVector(u, t), h = o.clone().addScaledVector(d, k); if (p.distanceTo(h) > this.size(s) * .85) continue; s.saw = (s.saw || 0) + dt * C.ev.through('heat', this.area(n)); if (this.t - (s.sawT || -9) > .05) { s.sawT = this.t; const q = C.place(n, h), x = d.clone().cross(Y).applyQuaternion(C.rag.rot(n).invert()).multiplyScalar(.06 * C.sk.S); C.wounds.add({ seg: n, kind: 'burn', a: q.rest.clone().sub(x), b: q.rest.clone().add(x), r: .030 * C.sk.S, depth: .95 }); C.wounds.add({ seg: n, kind: 'cut', a: q.rest.clone().sub(x), b: q.rest.clone().add(x), r: .014 * C.sk.S, depth: .8 }); C.vit.hurtPain(.07); C.vit.note({ harm: 'heat', src, seg: n, amount: .5 }); this.g.fx.puff(h, V(0, .5, 0), .12, 1, .6); this.g.fx.puff(h, V(rnd(-1, 1), rnd(1, 2), rnd(-1, 1)), .02, 3, .3); this.g.sound.sizzle(h); if (n === 'head' && t > .55) C.vit.harmBrain(.09, this.why(src, n, 'heat')); }
      if (s.saw > (PIT.saw[s.kind] ?? .3)) { s.saw = 0; const was = C.wounds.list.length; this.part(n, s, p, t, src, 'heat', Y); for (const x of C.wounds.list.slice(was)) x.bleed = (x.bleed || 0) * .03; } }
  }
  // put him somewhere in one piece. at is where his hips go, pitch leans him forward
  pose(at, yaw = 0, vel = V(), pitch = 0) {
    const g = this.g, R = g.C.rag, b = g.brain; g.nails?.clear(); const q = axisQ(Y, yaw).multiply(axisQ(X, pitch)), o = R.seg.pelvis.rest; for (const n in R.seg) { const s = R.seg[n]; if (!s.on) continue; const p = s.rest.clone().sub(o).applyQuaternion(q).add(at); s.b.setTranslation(p, true); s.b.setRotation(q, true); s.b.setLinvel(vel, true); s.b.setAngvel(V(), true); s.pin = null; s.saw = 0; s.ghost = 0; }
    g.C.sync(0); b.yaw = yaw; b.pvel = null; b.balance = 1; b.goal = null; b.act = 'idle'; b.actT = 1.5; b.seen = 0; this.lying = Math.abs(pitch) > .5; b.state = this.lying || vel.length() > 2 ? 'down' : 'stand'; b.down = this.lying ? 1.2 : .2; b.rise = this.lying ? 0 : 1; g.C.airT = 0; g.fell = 0; g.pv = null; g.view.cur.copy(at).add(V(0, .3, 0)); g.replay.cut?.();
  }
  stay(t) { const b = this.g.brain; b.actT = t; b.act = 'idle'; b.goal = null; const T = this.last, k = T ? this.g.mind.nerve(T.src) : 1; b.keep = this.g.time + t * k; if (this.lying) { b.state = 'down'; b.down = t * k; b.rise = 0; } }
  // anything he hits in the next few seconds is the fault of whatever threw him
  fling(src, t) { this.g.flung = { src, t: this.g.time + t }; }
  put(T) { const g = this.g; g.grab.end(); if (g.C.vit.dead) g.respawn(); this.last = T; g.flung = null; T.on = true; T.put(this); const v = T.view; if (v) { g.view.yaw = v[0]; g.view.dist = v[1]; g.view.pitch = .30; } g.view.spot = null; if (g.view.mode === 'walk') g.view.set('orbit'); this.g.say(T.name); }
  see(T) { const g = this.g; this.look = T; g.view.spot = V(T.x, 1.6, T.z); if (T.view) { g.view.yaw = T.view[0]; g.view.dist = T.view[1] + 3.5; g.view.pitch = .36; } if (g.view.mode === 'walk') g.view.set('orbit'); }
  // shove him the way you are looking
  push() { const g = this.g, C = g.C; if (!C) return; const y = g.view.yaw, d = g.view.mode === 'walk' ? g.env.camera.getWorldDirection(V()).setY(0).normalize() : V(-Math.sin(y), 0, -Math.cos(y)); for (const n in C.rag.seg) { const s = C.rag.seg[n]; if (!s.on) continue; const k = n === 'chest' || n === 'head' ? 1.15 : s.kind === 'FT' || s.kind === 'SH' ? .5 : 1, v = v3(s.b.linvel()); s.b.setLinvel(v.addScaledVector(d, PIT.push * k).add(V(0, .9, 0)), true); } g.brain.balance = -.5; g.brain.keep = 0; C.vit.fear = Math.min(1, C.vit.fear + .2); g.sound.thud(C.rag.pos('chest'), 4, .5); g.view.spot = null; }
  // is this spot of floor part of a machine
  danger(x, z) { for (const T of this.T) if (T.on && T.box && (T.inside ? T.inside(x, z) : Math.abs(x - T.x) < T.box[0] && Math.abs(z - T.z) < T.box[1])) return T; return null; }
}
void THREE;

// Carrying things with both hands while someone steers him. The weight is real: the further out he holds it, the more it pulls on his shoulders and back,
// so close to the chest, hanging low, or straight over his head is easier than out in front. Tired muscles let it sink, and then drop.
import { live } from './settings.js';
import * as THREE from 'three';
import { V, cl, mix, rnd, v3, q4, axisQ } from './math.js';
import { HAUL as T, GRIPHOLD as H, DRAG } from './tuning.js';
import { FILTER, GROUP } from './ragdoll.js';
import { tooHeavy, dragSpots, dragSlow, dragStep, dragPose } from './drag.js';
const HELD = ((GROUP.shard << 16) | GROUP.world | GROUP.object | GROUP.mover | GROUP.foe) >>> 0, Y = V(0, 1, 0);
export class Haul {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.on = {}; this.pts = null; this.o = null; this.kg = 0; this.goal = null; this.t = 0; this.tuck = 0; this.hug = false; this.feels = 0; this.sag = 0; this.dir = V(0, 0, 1); this.near = null; this.steer = false; this.drags = false; }
  get R() { return this.g.C.rag; } get M() { return this.g.C.muscles; }
  get kilos() { return this.o ? this.o.body.mass() : 0; }
  size(o) { if (o.boxs) return o.boxs; const B = new THREE.Box3(), b = new THREE.Box3(); for (const m of o.group.children) { if (!m.geometry) continue; m.geometry.boundingBox || m.geometry.computeBoundingBox(); m.updateMatrix(); b.copy(m.geometry.boundingBox).applyMatrix4(m.matrix); B.union(b); } return o.boxs = B.getSize(V()); }
  // what is close enough to pick up
  look() { const g = this.g, p = this.R.pos('pelvis'), f = g.me.face; let b = null, k = 1.05; for (const o of g.objects.list) { if (o.held || o.stuck || o.gone || o === g.grab.obj) continue; const q = v3(o.body.worldCom()), z = this.size(o), r = Math.min(.8, Math.max(z.x, z.z) * .4), d = q.clone().sub(p); if (d.y > .9 || d.y < -.85) continue; const l = Math.hypot(d.x, d.z) - r, s = l - (d.x * f.x + d.z * f.z) / Math.max(.1, Math.hypot(d.x, d.z)) * .35; if (l < T.reach && s < k) { k = s; b = o; } } return b; }
  arms() { const v = this.g.C.vit; return ['L', 'R'].filter(h => !this.off?.[h]).filter(h => v.works('UA_' + h) * v.works('FA_' + h) * v.works('HA_' + h) > .35); }
  // a spot on each side of it, kept in the object's own space so it turns with it
  spots(o) { const pts = {}, z = this.size(o), c = v3(o.body.worldCom()), y = this.g.brain.yaw, r = V(Math.cos(y), 0, -Math.sin(y)), inv = q4(o.body.rotation()).invert(), l = r.clone().applyQuaternion(inv), w = cl((Math.abs(l.x) * z.x + Math.abs(l.y) * z.y + Math.abs(l.z) * z.z) * .5, ...H.apart), at = v3(o.body.translation()); for (const s of ['L', 'R']) pts[s] = c.clone().addScaledVector(r, s === 'L' ? -w : w).sub(at).applyQuaternion(inv); return pts; }
  grip(s, o = this.o || this.goal, pts = this.pts) { return pts[s].clone().applyQuaternion(q4(o.body.rotation())).add(v3(o.body.translation())); }
  held() { return ['L', 'R'].filter(s => this.on[s]); }
  // attach a hand only once it really touches, and keep it there
  hands() {
    const o = this.o || this.goal; if (!o || !this.pts) return; for (const s of ['L', 'R']) {
      const seg = this.R.seg['HA_' + s]; if (!this.arms().includes(s) || !seg?.on) { delete this.on[s]; continue; }
      const p = this.grip(s, o), d = p.clone().sub(this.R.pos('HA_' + s)), l = d.length(); if (!this.on[s] && l < H.touch) this.on[s] = 1; else if (this.on[s] && l > (this.drags ? DRAG.slip : H.slip)) delete this.on[s];
      if (this.on[s] || (this.o || this.t > .25) && l < H.pull) { const v = d.multiplyScalar(H.stick).clampLength(0, 4).add(v3(o.body.linvel())); seg.b.setLinvel(v, true); }
    }
  }
  // bend down and take hold of it
  take(side) { const g = this.g, me = g.me; if (this.o || this.goal || me.st !== 'ground' || me.hands.length) return; this.off = side ? { [side === 'L' ? 'R' : 'L']: 1 } : {}; const o = this.near || this.look(); if (!o) return; if (!this.arms().length) return g.say('He has no arm to lift with'); this.goal = o; this.t = 0; this.on = {}; this.steer = false; this.pts = this.spots(o); this.drags = tooHeavy(this, o); if (this.drags) dragSpots(this, o, this.pts); this.solid(o, false); }
  // one hand joins in, or lets go and leaves the other to it
  toggle(h) { if (!this.off?.[h]) { (this.off ||= {})[h] = 1; delete this.on[h]; if (!this.arms().length) this.drop(); else this.g.sound.ui(); return; } delete this.off[h]; if (this.arms().includes(h)) this.g.sound.ui(); }
  // whether the thing bumps into him
  solid(o, yes) { if (o.gone) return; for (const p of o.parts) if (p.col && !p.dead) p.col.setCollisionGroups(!yes ? HELD : o.small ? FILTER.shard : FILTER.object); }
  // his back holds his chest over his hips, so the weight cannot fold him in half
  brace() { const c = this.R.seg.chest.b, p = this.R.seg.pelvis.b, a = c.translation(), b = p.translation(), v = v3(c.linvel()), pv = v3(p.linvel()), k = H.brace * cl(this.M.now('back'), .2, 1); v.x += ((b.x - a.x) * H.upright + pv.x - v.x) * k; v.z += ((b.z - a.z) * H.upright + pv.z - v.z) * k; c.setLinvel(v, true); }
  // bend until both shoulders are within arm's length of the spots
  crouch() {
    const o = this.goal; if (!o) return; const d = this.grip('L', o).lerp(this.grip('R', o), .5).sub(this.shoulder()), far = d.length() - H.reach; if (far <= 0) return; const v = d.normalize().multiplyScalar(Math.min(H.crouch, far * 8)); for (const n of ['pelvis', 'chest', 'head']) { const q = this.R.seg[n]; if (q?.on) q.b.setLinvel(v3(q.b.linvel()).lerp(v, .5), true); }
  }
  hold(o) {
    const g = this.g, z = this.size(o); this.o = o; this.goal = null; this.t = 0; o.held = 1; this.kg = o.body.mass(); this.wide = cl(Math.min(z.x, z.y, z.z) * .5, .05, .34); this.deep = cl(Math.max(z.x, z.z) * .42, .06, .5); this.solid(o, false); this.turn = axisQ(Y, g.brain.yaw).invert().multiply(q4(o.body.rotation())); o.body.setAngularDamping(6); this.low = 0; g.sound.thud(v3(o.body.worldCom()), 2, .3); if (!this.drags && !this.taught) { this.taught = 1; g.say('Low or close is easier. Held out is heavier'); } g.say(`${this.drags ? 'Dragging ' : ''}${o.name}, ${this.kg < 10 ? this.kg.toFixed(1) : Math.round(this.kg)} kg`);
  }
  let() { const o = this.o; if (!o) return null; o.held = 0; if (!o.gone && this.g.objects.list.includes(o)) { this.solid(o, true); o.body.setAngularDamping(.3); } o.skip = this.g.time + 6; this.on = {}; this.o = null; this.kg = 0; this.feels = 0; this.tuck = 0; this.drags = false; this.stall = 0; return o; }
  drop(quiet) { this.off = {}; this.on = {}; this.cancel(); this.steer = false; if (this.let() && !quiet) this.g.sound.whoosh(null, .2); }
  cancel() { if (this.goal && this.g.objects.list.includes(this.goal)) this.solid(this.goal, true); this.goal = null; }
  // as far as his strength goes
  fling() { const g = this.g, kg = this.kg, M = this.M; if (!this.o || this.drags) return; const pw = (M.now('armL') + M.now('armR')) / 2 * .5 + M.now('shoulders') * .3 + M.now('back') * .2, o = this.let(), sp = cl(T.fling * Math.sqrt(pw) / Math.sqrt(1 + kg / 5), .6, 17) * live.fly, d = this.dir.clone(); d.y += .22; d.normalize(); o.body.setLinvel(d.multiplyScalar(sp).add(v3(this.R.seg.pelvis.b.linvel())), true); o.body.setAngvel({ x: rnd(-3, 3), y: rnd(-2, 2), z: rnd(-3, 3) }, true); o.thrown = g.time; for (const k of ['armL', 'armR', 'shoulders', 'core', 'back']) M.use(k, 1, .14); g.sound.whoosh(null, .8); this.threw = g.time; }
  // the way you look is the way his arms point
  aim(yaw, pitch) { const c = Math.cos(pitch); this.dir.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c); }
  shoulder() { const m = this.g.me; return m.sh('L').lerp(m.sh('R'), .5); }
  // how he has it right now, going by where it really is
  get stance() { if (!this.o) return ''; const S = this.shoulder(), q = this.o.body.worldCom(), out = Math.hypot(q.x - S.x, q.z - S.z), up = q.y - S.y, [high, low, near] = T.stance; return up > high ? 'Overhead' : out > near ? 'Held out' : up < low ? 'Hanging low' : 'Held close'; }
  // he walks slower with it
  get slow() { return this.o && this.drags ? dragSlow(this) : this.o ? cl(1.05 - this.hardness * .55, .22, 1) : 1; }
  get hardness() { return cl(this.ratio || 0, 0, 1.2); }
  tick(dt) {
    const g = this.g, C = g.C, me = g.me; if (!C || !me.on) { if (this.o || this.goal) this.drop(1); this.near = null; return; } const o = this.o; if (o && (o.gone || !g.objects.list.includes(o) || g.grab.obj === o || C.vit.dead || g.brain.state !== 'stand' || me.st === 'hang' || !this.arms().length)) { this.drop(1); return; }
    if ((this.scan = (this.scan || 0) - dt) < 0) { this.scan = .15; this.near = o || this.goal || me.st !== 'ground' ? null : this.look(); }
    if (this.goal) { const q = this.goal, p = v3(q.body.worldCom()); this.t += dt; const need = cl(.32 + q.body.mass() / 70, .3, 1.5); if (q.gone || !g.objects.list.includes(q) || g.brain.state !== 'stand' || p.distanceTo(this.R.pos('pelvis')) > 1.7 || this.t > H.wait) this.cancel(); else if (this.t > need && this.held().length >= this.arms().length) this.hold(q); return; }
    if (!o || this.drags) { if (o && Math.min(...this.arms().map(h => this.M.e['grip' + h])) <= .003) { g.say('His hands gave out'); this.drop(); } return; } const M = this.M; this.tuck += ((this.hug ? 1 : 0) - this.tuck) * Math.min(1, dt * 4); if (this.sag > T.lost * .4 && (this.low += dt) > 1 && g.time > (this.hintT || 0)) { this.hintT = g.time + 9; g.say(this.hug || this.kg > 45 ? 'Too heavy to hold like that. Let it hang low' : 'Too heavy that far out. Hold it close or low'); } if (this.sag < T.lost * .4) this.low = 0; if (Math.min(...this.arms().map(h => M.e['grip' + h])) <= .003) { g.say('His hands gave out'); this.drop(); }
  }
  // ---- every physics step: his hands push it to where you point, with what he has left
  step(dt) {
    const g = this.g; if (!g.C || !g.me.on) return; this.crouch(); this.hands(); const o = this.o; if (!o || o.gone) return; const on = this.held(); if (!on.length) { g.say('He lost his grip'); this.drop(); return; } if (this.drags) { dragStep(this, o, on, dt); this.brace(); return; } const M = this.M, S = this.shoulder(), G = 9.81 * live.gravity, m = o.body.mass(), p = v3(o.body.worldCom()), v = v3(o.body.linvel()), cv = v3(this.R.seg.chest.b.linvel()), n = on.length / 2, over = cl((this.dir.y - .55) / .3, 0, 1), r = mix(T.far, T.close, this.tuck) + this.deep * mix(1, .45, over), want = S.clone().addScaledVector(this.dir, r); if (this.dir.y > .5) want.addScaledVector(g.me.face, .03); want.y -= this.tuck * T.hugDrop * (1 - over); this.heavy = mix(this.heavy || 0, this.steer || this.hug ? 0 : cl((m / g.C.mass - H.heavy[0]) / (H.heavy[1] - H.heavy[0]), 0, 1), .05); want.lerp(V(S.x, S.y - H.low, S.z).addScaledVector(g.me.face, this.deep * .8 + .12), this.heavy); { const d = want.clone().sub(S); if (d.length() > T.span) want.copy(S).addScaledVector(d.normalize(), T.span); } want.y = Math.max(want.y, g.me.feet + .12);
    const h = p.clone().sub(S), dh = Math.max(.06, Math.hypot(h.x, h.z)), sh = M.now('shoulders') * T.shoulders * n, bk = M.now('back') * T.back, arm = (h.y > .1 ? T.press : T.pull) * on.reduce((a, s) => a + M.now('arm' + s), 0) / on.length * n, rest = 1 - .5 * cl(1 - (dh - this.deep) / .22, 0, 1) * (h.y < .05 ? 1 : 0), lift = Math.min(arm, sh / (dh * rest), bk / (dh + .14)), load = m * G, ratio = load / Math.max(1, lift); this.ratio = ratio; this.feels = m * Math.max(1, (load / Math.max(1, lift)) / (load / Math.max(1, Math.min(arm, sh / T.easy, bk / (T.easy + .14)))));
    const slack = cl(1.15 - ratio, .06, 1), sp = T.speed[0] + T.speed[1] * slack, dv = want.clone().sub(p).multiplyScalar(7).clampLength(0, sp).add(cv.multiplyScalar(.9)), F = dv.sub(v).multiplyScalar(m * 16); F.y = cl(F.y + load, 0, lift * 1.0); const side = Math.hypot(F.x, F.z), sm = lift * .9; if (side > sm) { F.x *= sm / side; F.z *= sm / side; } for (const s of on) o.body.applyImpulseAtPoint({ x: F.x * dt / on.length, y: F.y * dt / on.length, z: F.z * dt / on.length }, this.grip(s), true); this.sag = want.y - p.y;
    const e = q4(o.body.rotation()), wantQ = axisQ(Y, g.brain.yaw).multiply(this.turn), dq = wantQ.multiply(e.invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const w = V(dq.x, dq.y, dq.z).multiplyScalar(9).clampLength(0, 5), av = v3(o.body.angvel()); o.body.setAngvel(av.lerp(w, .12), true);
    const c = this.R.seg.chest.b, q = this.R.seg.pelvis.b; q.applyImpulse({ x: -F.x * dt, y: -F.y * dt, z: -F.z * dt }, true); this.brace();
    const f = F.y; M.use('shoulders', f * dh * rest / Math.max(1, M.full('shoulders') * T.shoulders * n), dt); M.use('back', f * (dh + .14) / Math.max(1, M.full('back') * T.back), dt); for (const s of on) { M.use('arm' + s, f / Math.max(1, (h.y > .1 ? T.press : T.pull) * M.full('arm' + s) * n * 1.05), dt); M.use('grip' + s, f / Math.max(1, T.grip * M.full('grip' + s) * n), dt); } M.use('core', f * dh / 160, dt); const L = m / g.C.mass; M.use('legL', L * .5, dt); M.use('legR', L * .5, dt);
  }
  pose(p, b) {
    if (this.goal && !this.o) { const k = cl(this.t * 4, 0, 1), y = v3(this.goal.body.worldCom()).y, low = cl((g => g.me.feet + 1.0 - y)(this.g) / .85, 0, 1) * k; Object.assign(p, { hip: mix(.12, 1.3, low), knee: mix(.15, 1.8, low), lean: mix(.10, .5, low), splay: .16, foot: 0, twist: 0, side: 0, nod: .25 * low }); return; } if (!this.o) return; if (this.drags) return dragPose(this, p); const S = this.shoulder(), q = v3(this.o.body.worldCom()), low = cl((S.y - .62 - q.y) / .45, 0, 1), x = cl(this.ratio || 0, 0, 1.3), dh = Math.hypot(q.x - S.x, q.z - S.z);
    // he leans back against the weight, and bends when it hangs low
    p.lean = (p.lean || 0) * .5 - cl(this.kg / 60 * dh * 2.2, 0, .34) + low * .55; if (low > .05) { const h = Array.isArray(p.hip) ? p.hip : [p.hip || 0, p.hip || 0], k = Array.isArray(p.knee) ? p.knee : [p.knee || 0, p.knee || 0]; p.hip = h.map(a => a + low * .95); p.knee = k.map(a => a + low * 1.3); } if (x > .8) p.side = Math.sin(this.g.time * 31) * .02 * x; p.splay = .08; void b;
  }
  armsTo(b) { const o = this.o || this.goal; if (!o || !this.pts) return; const k = this.o ? 1 : cl(this.t * 5, 0, 1); for (const s of this.arms()) b.reach(s, this.grip(s, o), k); }
}

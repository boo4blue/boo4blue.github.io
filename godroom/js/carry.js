// Picking things up and using them. What he can lift depends on its weight and on his arms.
import { live } from './settings.js';
import * as THREE from 'three';
import { V, cl, mix, rnd, v3, q4 } from './math.js';
import { CARRY as K, NEEDS } from './tuning.js';
import { FILTER, GROUP } from './ragdoll.js';
import { ROOM } from './world.js';
const HELD = ((GROUP.object << 16) | GROUP.object | GROUP.mover) >>> 0, Z = V(0, 0, 1);
// size of a thing in its own space
function box(o) { const B = new THREE.Box3(), b = new THREE.Box3(); for (const m of o.group.children) { if (!m.geometry) continue; m.geometry.boundingBox || m.geometry.computeBoundingBox(); m.updateMatrix(); b.copy(m.geometry.boundingBox).applyMatrix4(m.matrix); B.union(b); } return B; }
export class Carry {
  constructor(mind) { this.m = mind; this.g = mind.g; this.reset(); }
  reset() { this.o = null; this.j = null; this.s = 'R'; this.kg = 0; this.long = 0; this.goal = null; this.act = ''; this.t = 0; this.two = false; }
  get cap() { const C = this.g.C, v = C.vit, a = ['L', 'R'].map(s => v.works('UA_' + s) * v.works('FA_' + s) * v.works('HA_' + s)), k = C.def.stats.arms * live.muscle ** .5 * live.lift * mix(.5, 1, v.stamina); return { one: K.one * k * Math.max(...a), two: K.two * k * (a[0] + a[1]) / 2 * (Math.min(...a) > .3 ? 1 : 0), side: a[1] >= a[0] ? 'R' : 'L', ok: Math.max(...a) > .4 }; }
  kilos(o) { return o.body.mass(); }
  pos(o) { return v3(o.body.worldCom()); }
  food(o) { return !!this.g.needs.menu(o); }
  // how much he wants this thing right now
  worth(o, p, brave) {
    const g = this.g, q = this.pos(o), d = q.distanceTo(p), kg = this.kilos(o); if (d > K.look || o.owner || o.stuck || o === g.grab.obj || o.held || o.skip > g.time || q.y > p.y + .9 || q.y < p.y - 1.6 || o.fire > 0 || o.run && o.whole || g.pit?.danger(q.x, q.z)) return 0; if (o.small && kg < .02 || this.m.known(o.name) > .35 && o.def?.does || g.weapons.bombs.some(b => b.o === o) || g.shots.mines.some(m => m.o === o)) return 0; const c = this.cap; if (!c.ok || kg > Math.max(c.one, c.two) * (g.time - o.born < K.fresh ? 6 : 1.05)) return 0; let w = 0; const v = g.C.vit, age = g.time - o.born;
    if (age < K.fresh && !o.small) w += 1.2; if (brave > .2) w += brave * (1 + Math.min(1.5, kg / 3) + (o.sharp?.length ? .6 : 0)); const hungry = g.needs.want(o); if (hungry) w += .6 + hungry * 2.2; else if (g.time > (this.boredT || 0) && !o.small) w += .35; return w * (1.2 - d / K.look);
  }
  find(p, brave, min) { let b = null, k = min; for (const o of this.g.objects.list) { const w = this.worth(o, p, brave); if (w > k) { k = w; b = o; } } return b; }
  // his plan with things: go to one, lift it, then throw it, eat it, or carry it a while
  plan(dt, p, b, brave, hot) {
    const g = this.g, m = this.m, t = g.time; if (!live.items) { if (this.o) this.drop(); return null; } const v = g.C.vit;
    if (this.o) {
      if (this.act === 'throw') { m.facing = this.aimAt.clone(); this.t += dt; if (this.t > .42 && !this.did) { this.did = 1; this.fling(this.aimAt); } if (this.t > .75) { this.act = ''; this.nextT = t + 1.4; } return { act: 'throw' }; }
      if (this.act === 'eat') { const o = this.o; if (!g.needs.want(o, 1) || !g.C.rag.seg.head?.on) { this.act = ''; this.boredT = t + rnd(14, 34); this.drop(1); return null; } this.t += dt; if (this.t > this.next) { this.next += NEEDS.bite; if (g.needs.bite(o)) { this.let(); g.needs.finish(o); this.reset(); return null; } } return { act: 'eat' }; }
      if (brave > .2 && t > (this.nextT || 0)) { this.act = 'throw'; this.t = 0; this.did = 0; this.aimAt = g.env.camera.position.clone(); return { act: 'throw' }; }
      if (g.needs.want(this.o) && !hot && g.C.rag.seg.head?.on) { this.act = 'eat'; this.t = 0; this.next = NEEDS.bite; return { act: 'eat' }; } if (t > this.until && !hot) { this.boredT = t + rnd(14, 34); this.drop(1); } return null;
    }
    if (this.goal && (!g.objects.list.includes(this.goal) || this.goal === g.grab.obj || this.goal.stuck)) this.stop(); if (!this.goal && t > (this.lookT || 0)) { this.lookT = t + .3; const o = this.find(p, brave, hot ? .35 : .18); if (o && (brave > .2 || !hot)) { this.goal = o; this.t = 0; this.act = ''; } } const o = this.goal; if (!o) return null;
    const q = this.edge(o, p), d = q.clone().sub(p).setY(0), far = d.length(), R = K.reach; this.spot = q; this.t += dt; m.facing = q.clone().lerp(this.pos(o), .3); if (this.act === 'lift') { if (this.t > this.need) { const c = this.cap, kg = this.kilos(o); if (kg > Math.max(c.one, c.two)) { g.say(`The ${o.name.toLowerCase()} is too heavy for him`); g.C.def.stats.arms += .004 * live.train; o.skip = t + K.again; this.stop(); } else this.take(o, c); } else return { act: 'lift' }; return null; }
    if (far > R) { if (this.t > K.tries + 4) { o.skip = t + K.again; this.stop(); return null; } return { act: 'fetch', goal: q.clone().setY(p.y), run: brave > .2 ? 1 : .35, near: R * .92 }; } const c = this.cap; this.act = 'lift'; this.t = 0; this.need = mix(.55, 1.8, cl(this.kilos(o) / Math.max(1, c.two), 0, 1)); return { act: 'lift' };
  }
  stop() { this.goal = null; this.act = ''; this.t = 0; }
  // the nearest place on it to take hold of
  edge(o, p) { const B = o.box ??= box(o), q = q4(o.body.rotation()), c = v3(o.body.translation()), l = p.clone().sub(c).applyQuaternion(q.clone().invert()), e = B.clampPoint(l, V()).lerp(B.getCenter(V()), .15); return e.applyQuaternion(q).add(c); }
  // into his hand. long things are held at the light end
  take(o, c) {
    const g = this.g, C = g.C, kg = this.kilos(o), s = c.side, H = C.rag.seg['HA_' + s]; if (!H?.on) return this.stop(); const B = box(o), z = B.getSize(V()), mid = B.getCenter(V()), L = [z.x, z.y, z.z], ax = L.indexOf(Math.max(...L)), oth = Math.max(...L.filter((_, i) => i !== ax)), com = v3(o.body.localCom()), grip = mid.clone(), dir = V(); dir.setComponent(ax, 1);
    const long = L[ax] > .30 && L[ax] > oth * 1.7; if (long) { const off = com.getComponent(ax) - mid.getComponent(ax); let e = off >= 0 ? -1 : 1; if (o.def?.flip) e = -e; const sh = o.sharp?.[0]; if (sh) e = sh.p.getComponent(ax) > mid.getComponent(ax) ? -1 : 1; dir.multiplyScalar(-e); grip.setComponent(ax, mid.getComponent(ax) + e * L[ax] * .36); } else dir.set(0, 1, 0);
    const f = H.c.clone().sub(H.a).normalize(), palm = H.c.clone().sub(H.rest).addScaledVector(f, long ? .02 : Math.min(.25, oth * .5)), to = long ? Z.clone().addScaledVector(f, .25).normalize() : f.clone().negate(), rq = new THREE.Quaternion().setFromUnitVectors(dir, to), rp = palm.clone().sub(grip.clone().applyQuaternion(rq)), hq = q4(H.b.rotation()), hp = v3(H.b.translation());
    o.body.setTranslation(rp.clone().applyQuaternion(hq).add(hp), true); o.body.setRotation(hq.clone().multiply(rq), true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); for (const p of o.parts) if (p.col) { p.col.setCollisionGroups(HELD); p.col.setMass(Math.max(.0004, (p.mass || .1) * K.light / (long ? 3 : 1))); } o.body.recomputeMassPropertiesFromColliders(); o.body.setGravityScale(0, true); const j = g.world.createImpulseJoint(g.R.JointData.fixed(rp, rq, V(), { x: 0, y: 0, z: 0, w: 1 }), H.b, o.body, true); j.setContactsEnabled(false);
    Object.assign(this, { o, j, s, kg, goal: null, act: '', t: 0, long: long ? L[ax] * .7 : oth * .3, two: kg > c.one, until: g.time + rnd(...K.keep) }); o.held = 1; o.skip = 0; g.sound.thud(hp, 2, .3); g.say(`He picked up the ${o.name.toLowerCase()}`); C.def.stats.arms += .0015 * Math.min(1, kg / Math.max(1, c.two)) * live.train;
  }
  // open the hand
  let() { const o = this.o, g = this.g; if (!o) return null; try { g.world.removeImpulseJoint(this.j, true); } catch { /* it went with the hand */ } o.held = 0; if (!o.gone) for (const p of o.parts) if (p.col && !p.dead) { p.col.setCollisionGroups(o.small ? FILTER.shard : FILTER.object); p.col.setMass((p.mass || .1) * live.weight); } if (!o.gone) { o.body.recomputeMassPropertiesFromColliders(); o.body.setGravityScale(1, true); } this.o = null; this.j = null; this.long = 0; this.kg = 0; return o; }
  drop(gentle) { const o = this.let(); if (o && !o.gone) { o.skip = this.g.time + K.again; o.born = this.g.time - 99; if (gentle) o.body.setLinvel({ x: 0, y: -.2, z: 0 }, true); } this.stop(); }
  fling(at) {
    const g = this.g, m = this.m, kg = this.kg, c = this.cap, o = this.let(); if (!o || o.gone) return; const p = v3(o.body.translation()), far = at.distanceTo(p), sp = cl(K.throwV[1] * Math.sqrt(1.5 / Math.max(.6, kg / Math.max(.3, g.C.def.stats.arms * live.muscle ** .5))), ...K.throwV) * live.fly, T = Math.max(.12, far / sp), miss = mix(.55, .06, m.skill('aim')) * far * .12, v = at.clone().sub(p).add(V(rnd(-miss, miss), rnd(-miss, miss), rnd(-miss, miss))).multiplyScalar(1 / T); v.y += 4.905 * live.gravity * T; o.body.setLinvel(v, true); o.body.setAngvel(V(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)), true); o.thrown = g.time; o.skip = g.time + 6; o.born = g.time - 99; m.practise('aim', 1); g.C.vit.stamina = cl(g.C.vit.stamina - .06, 0, 1); g.sound.whoosh(p, .7); void c;
  }
  tick(dt) {
    const g = this.g, C = g.C, o = this.o; void dt; if (o) { const H = C.rag.seg['HA_' + this.s], st = g.brain.state; if (o.gone || !g.objects.list.includes(o)) { this.reset(); } else if (!H?.on || C.vit.dead || C.vit.awake < .4 || !['stand', 'rise'].includes(st) && this.act !== 'throw' || g.grab.obj === o || C.vit.works('FA_' + this.s) < .3) { this.drop(); } }
    // something he threw reaches you
    const c = g.env.camera.position; for (const x of g.objects.list) if (x.thrown && g.time - x.thrown < 2.5) { if (v3(x.body.translation()).distanceTo(c) < .55) { x.thrown = 0; const l = v3(x.body.linvel()); x.body.setLinvel(l.multiplyScalar(-.25), true); this.m.M.hits = (this.m.M.hits || 0) + 1; this.m.practise('aim', 2); this.m.mad *= .5; g.shake(1); g.sound.thud(c.clone(), 12, 1); g.onSmack?.(); g.say(`He hit you with the ${x.name.toLowerCase()}`); } }
  }
  pose(p, b) {
    const i = this.s === 'L' ? 0 : 1; if (b.act === 'lift' && this.goal) { const low = cl((b.ground + 1.0 - (this.spot || this.pos(this.goal)).y) / .9, 0, 1); const k = low * cl(this.t * 3.2, 0, 1); Object.assign(p, { hip: mix(.12, 1.25, k), knee: mix(.15, 1.75, k), lean: mix(.10, .42, k), splay: .14, foot: 0, twist: 0, side: 0, nod: .2 * k }); return; } if (!this.o) return; const a = Array.isArray(p.arm) ? [...p.arm] : [p.arm, p.arm], e = Array.isArray(p.elbow) ? [...p.elbow] : [p.elbow, p.elbow]; if (this.act === 'throw') { const t = this.t; a[i] = t < .3 ? mix(.6, 3.0, t / .3) : mix(3.0, 1.0, cl((t - .3) / .15, 0, 1)); e[i] = t < .3 ? 1.6 : .2; p.twist = (i ? 1 : -1) * (t < .3 ? -.5 : .4); p.lean = t < .3 ? -.15 : .3; } else if (this.act === 'eat') { a[i] = 1.15 + .12 * Math.sin(this.t * 7); e[i] = 2.25; p.nod = this.g.needs.menu(this.o)?.drink ? -.3 : .12 * Math.sin(this.t * 7); } else if (!this.m.fight.blow) { a[i] = this.two ? 1.05 : this.long > .25 ? .55 : .5; e[i] = this.two ? 1.35 : this.long > .25 ? 1.7 : 1.35; if (this.two) { a[1 - i] = 1.05; e[1 - i] = 1.35; } } p.arm = a; p.elbow = e; p.lean = (p.lean || 0) - (this.two ? .12 : 0);
  }
  arms(b) { if (b.act === 'eat' && this.o && !this.o.gone) { const H = this.g.C.rag.pos('HA_' + this.s), off = v3(this.o.body.worldCom()).sub(H); b.reach(this.s, this.g.needs.mouth().add(V(0, -.02, .09).applyQuaternion(this.g.C.rag.rot("head"))).sub(off), cl(this.t * 2.5, 0, 1)); } else if (b.act === 'lift' && this.goal) { const q = this.spot || this.pos(this.goal); for (const s of 'LR') b.reach(s, q, cl(this.t * 4, 0, 1)); } else if (this.o && this.two && !this.act) b.reach(this.s === 'L' ? 'R' : 'L', v3(this.o.body.worldCom()), .8); }
}
void ROOM;

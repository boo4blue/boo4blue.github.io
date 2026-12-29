// Using furniture: he picks a seat or bed, goes to it, sits or lies, and gets up again.
import { V, cl, ss, rnd, v3, q4, axisQ } from './math.js';
import { USE as K } from './tuning.js';
import { live } from './settings.js';

export class Use {
  constructor(g) { this.g = g; this.o = null; this.wait = K.first; this.held = false; this.acts = false; this.face = null; }
  at(x, y, z) { return V(x, y, z).applyQuaternion(q4(this.o.body.rotation())).add(v3(this.o.body.translation())); }
  nearest(p, max, lie) {
    const ok = o => { const s = K.seats[o.name]; return s && (!lie || s.lie) && V(0, 1, 0).applyQuaternion(q4(o.body.rotation())).y > .9; }, mine = this.g.claims?.list(lie ? 'bed' : 'seat').find(o => ok(o) && this.g.claims.far(o, p) < max * 2); if (mine) return mine;
    let best = null;
    for (const o of this.g.objects.list) {
      const s = K.seats[o.name]; if (!s || lie && !s.lie || V(0, 1, 0).applyQuaternion(q4(o.body.rotation())).y < .9) continue;
      const q = v3(o.body.translation()), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < max) { max = d; best = o; }
    }
    return best;
  }
  start(o, st, lie) {
    const s = K.seats[o.name], v = this.g.C.vit; this.o = o; this.g.claims?.claim(o, !K.seats[o.name] || st === 'on'); this.s = s; this.st = st; this.lie = !!(lie && s.lie); this.t = 0; this.pain = v.pain;
    this.from = v3(o.body.translation()); this.len = rnd(...(this.lie ? K.lieFor : K.sitFor));
    const f = V(0, 0, 1).applyQuaternion(q4(o.body.rotation())); this.face = f.setY(0).normalize();
  }
  // his weight pins a seat to the floor: it stops sliding and rocking while he uses it
  hold(o, on) { if (!o?.body || o.gone) return; o.body.setLinearDamping(on ? K.pin : .05); o.body.setAngularDamping(on ? K.pin : .35); if (o.body.mass() < K.lockKg) { o.body.lockTranslations(!!on, true); o.body.lockRotations(!!on, true); } }
  stop() { this.hold(this.o, 0); this.o = null; this.acts = false; this.wait = K.again; }
  decide(dt, p, b, free, other) {
    const g = this.g, v = g.C.vit, held = !!g.grab?.isHim;
    // you let go of him over a seat or bed
    if (this.held && !held) { const o = this.nearest(p, K.drop); if (o) { this.start(o, 'on', K.seats[o.name].lie); b.state = 'stand'; b.rise = 1; b.down = 0; b.balance = 1; } }
    this.held = held; this.wait -= dt;
    if (!this.o) {
      if (!free || this.wait > 0 || b.state !== 'stand' || this.g.gym?.s) return null;
      const lie = v.pain > K.hurt || v.stamina < K.spent, tired = v.stamina < K.tired;
      if (!lie && !tired && (other || Math.random() > dt * K.whim)) return null;
      const o = (lie && this.nearest(p, K.sees, true)) || this.nearest(p, K.sees); if (!o) return null;
      this.start(o, 'go', lie);
    }
    const o = this.o;
    if (other && K.urgent.includes(other.act) || held || v.dead || b.mode === 'limp' || v.burning > .15 || v.fear > K.fear || v.pain > this.pain + K.jolt || !g.objects.list.includes(o)
      || this.st === 'on' && v3(o.body.translation()).distanceTo(this.from) > K.moved || V(0, 1, 0).applyQuaternion(q4(o.body.rotation())).y < .85) { this.why = other && K.urgent.includes(other.act) ? 'urgent ' + other.act : held ? 'held' : v.dead ? 'dead' : !g.objects.list.includes(o) ? 'gone' : v.pain > this.pain + K.jolt ? 'pain' : v.fear > K.fear ? 'fear' : this.st === 'on' && v3(o.body.translation()).distanceTo(this.from) > K.moved ? 'moved' : 'tipped'; this.stop(); return null; }
    this.t += dt;
    if (this.st === 'go') {
      // behind or beside it: go round the side first
      const l = p.clone().sub(v3(o.body.translation())).applyQuaternion(q4(o.body.rotation()).invert()), round = l.z < this.s.front - .25 && Math.abs(l.x) < this.s.side + .2;
      const goal = (round || l.z < 0 ? this.at((l.x < 0 ? -1 : 1) * this.s.side, 0, this.s.front) : this.at(0, 0, this.s.front)).setY(p.y);
      const to = this.at(0, 0, this.s.front);
      if (Math.hypot(to.x - p.x, to.z - p.z) < K.near) { this.st = 'on'; this.t = 0; this.from = v3(o.body.translation()); this.hold(o, 1); }
      else if (this.t > K.giveUp) { this.stop(); return null; }
      else return { act: 'fetch', goal, near: .05 };
    }
    this.acts = true;
    if (this.t > this.len && (!this.lie || v.pain < K.hurt)) { const up = this.at(0, 0, this.s.front); this.stop(); return { act: 'walk', goal: up.setY(p.y) }; }
    return { act: 'use' };
  }
  pose(p) {
    if (!this.acts) return; const k = ss(0, 1, this.t / K.settle), S = this.g.C.sk.S, y = this.at(0, this.s.h, 0).y;
    const base = { lean: 0, twist: 0, side: 0, level: 0, splay: .1, foot: 0, toes: 0, arm: .25, elbow: .7, out: .18, high: (y + K.pad) / S };
    Object.assign(p, base, this.lie ? { pelvis: -1.47 * k, nod: .18 * k, hip: .1, knee: .12, arm: .1, elbow: .25 } : { pelvis: -.1 * k, nod: .05, hip: 1.5 * k, knee: 1.55 * k });
  }
  // every physics step: ease him onto the spot and keep him there
  step(dt) {
    if (!this.o || !this.acts) return; const C = this.g.C, R = C.rag, k = ss(0, 1, this.t / K.settle);
    for (const [n, x, y, z, share] of this.lie ? K.lieAt : K.sitAt) {
      const q = R.seg[n]; if (!q?.on) continue; const w = this.at(x, this.s.h + y, z), c = q.b.translation(), u = q.b.linvel();
      const a = (to, at, vel) => cl((to - at) * K.pull - vel * K.damp, -30, 30) * k;
      q.b.applyImpulse({ x: a(w.x, c.x, u.x) * C.mass * share * dt, y: (9.81 * live.gravity * .5 * k + a(w.y, c.y, u.y)) * C.mass * share * dt, z: a(w.z, c.z, u.z) * C.mass * share * dt }, true);
    }
  }
}

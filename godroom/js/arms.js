// Your two thumbs are his two arms. A thumb moves its hand, a double tap makes that hand hold on for as long as you press,
// and dragging a thumb while the hand holds moves his whole body instead, with the strength his arms still have.
// Hands are named the way the body files name them. SIDE turns the side of the screen into the hand you see there from behind him.
import { V, cl, ss, v3 } from './math.js';
import { ARMS as T, MOVE } from './tuning.js';
import { ledge, face } from './grips.js';
export const SIDE = { l: 'R', r: 'L' };
const WORLD = ((0xffff << 16) | 1) >>> 0;
export class Arms {
  constructor(g) { this.g = g; this.reset(); }
  // x, y: where the hand is next to the shoulder, in arm lengths. want: you ask it to hold on. got: it did
  reset() { const f = () => ({ on: 0, x: 0, y: 0, want: 0, got: 0, haul: 0, t: 9, moved: -9, spot: null, touch: 0 }); this.A = { L: f(), R: f() }; }
  get me() { return this.g.me; }
  get ready() { return this.me.on === 'you' && this.g.C && !this.g.C.vit.dead; }
  // forward and right the way you see him. on a wall that is the wall's own way
  basis() { const v = this.g.view, H = this.me.H, a = (H.L || H.R)?.a, y = v.yaw; let f = V(-Math.sin(y), 0, -Math.cos(y)); if (a && Math.abs(a.n.y) < .5 && a.n.lengthSq() > .1 && -f.dot(a.n) > .1) f = a.n.clone().setY(0).normalize().negate(); return { f, r: V(-f.z, 0, f.x) }; }
  out(h) { return h === SIDE.r ? 1 : -1; }
  // ---- your thumb
  press(h, hold) {
    const a = this.A[h]; if (!this.ready) return; const hl = this.g.haul; if (hl.o || hl.goal) { if (hold) { hl.toggle(h); return; } a.on = 1; a.t = 0; a.haul = 1; return; }      // carrying: this thumb moves the load
    if (a.t > T.keep || !a.touch) { a.x = this.out(h) * T.rest[0]; a.y = T.rest[1]; } a.on = 1; a.touch = 1; a.t = 0; a.moved = this.g.time; if (!hold) return;
    if (this.me.st === 'ground' && !this.me.hands.length && !this.pick(h, 1) && hl.near) { hl.take(h); if (hl.goal) { hl.steer = true; this.load = { x: 0, y: T.low }; a.haul = 1; } return; } a.want = 1; a.got = 0;
  }
  // how far your thumb moved, in pixels. gives back what his arm could not follow, so the view can turn with it
  drag(h, dx, dy) { const a = this.A[h], k = 1 / T.px; if (!a.on) return null; if (a.haul) { const q = this.load ||= { x: 0, y: T.low }, x = q.x + dx * k, y = q.y - dy * k, m = Math.max(1, Math.hypot(x, y)); this.g.haul.steer = true; q.x = x / m; q.y = y / m; return m > 1 ? [(x - q.x) * T.px, (q.y - y) * T.px] : null; } const x = a.x + dx * k, y = a.y - dy * k, l = Math.hypot(x, y), m = Math.max(1, l); a.moved = this.g.time; a.x = x / m; a.y = y / m; return m > 1 ? [(x - a.x) * T.px, (a.y - y) * T.px] : null; }
  lift(h) { const a = this.A[h]; if (!a.on) return; a.on = 0; a.t = 0; a.haul = 0; if (a.want) { a.want = 0; if (a.got || this.me.go[h]) this.me.free(h); a.got = 0; } }
  drop() { for (const h of ['L', 'R']) this.lift(h); }
  // ---- where the hand should go in the world. it stops at walls instead of going through
  goal(h) { const a = this.A[h], { f, r } = this.basis(), S = this.me.sh(h), z = Math.sqrt(Math.max(0, 1 - a.x * a.x - a.y * a.y)), d = r.multiplyScalar(a.x).addScaledVector(f, Math.max(.05, z)); d.y = a.y; const L = MOVE.arm * d.length(); d.normalize(); const q = this.g.world.castRay(new this.g.R.Ray(S, d), L + .05, true, undefined, WORLD); return S.clone().addScaledVector(d, q ? Math.max(.05, q.timeOfImpact - .05) : L); }
  aimDir(h) { const a = this.A[h], { f, r } = this.basis(), d = r.multiplyScalar(a.x).addScaledVector(f, Math.max(.05, Math.sqrt(Math.max(0, 1 - a.x * a.x - a.y * a.y)))); d.y = a.y; return d.normalize(); }
  // the grip closest to where the hand is
  pick(h, sure) {
    const g = this.g, W = this.goal(h), S = this.me.sh(h), { f, r } = this.basis(), o = this.me.H[h === 'L' ? 'R' : 'L']?.a; let b = null, k = T.snap; const see = a => { const p = this.me.at(a), d = p.distanceTo(W) - (a.q - 1) * .05; if (d < k && p.distanceTo(S) < T.reach && (!o || p.distanceTo(this.me.at(o)) > .08)) { k = d; b = a; } }; for (const a of g.env.place.grips || []) if (Math.abs(a.p.y - W.y) < .5 && Math.abs(a.p.x - W.x) < .5) see(a);
    for (const x of [0, -.12, .12]) { const e = ledge(g, S.clone().addScaledVector(r, W.clone().sub(S).dot(r) + x), f, W.y - T.snap, W.y + T.snap, T.ahead); if (e) see(e); } if (b || sure || this.me.st === 'ground') return b;
    // nothing with an edge there: hold on to the thing itself
    const d = this.aimDir(h), e = face(g, S, d, T.reach); if (e && (!o || e.p.distanceTo(this.me.at(o)) > .08)) return e; return face(g, S.clone().add(V(0, cl(W.y - S.y, -.4, .42), 0)), f, T.ahead);
  }
  tick(dt) {
    if (!this.ready) { if (this.A.L.on || this.A.R.on) this.reset(); return; } const me = this.me, hl = this.g.haul; this.scan = (this.scan || 0) - dt; const now = this.scan < 0; if (now) this.scan = T.scan;
    for (const h of ['L', 'R']) {
      const a = this.A[h]; a.t += a.on ? 0 : dt; if (a.haul && !hl.o && !hl.goal) a.haul = 0; if (!a.on && a.t > T.keep) { a.touch = 0; a.spot = null; continue; } if (now) a.spot = hl.o || me.H[h] ? null : this.pick(h);
      if (a.got && !me.H[h]) { a.got = 0; a.want = 0; }      // it slipped. he needs a new double tap
      if (a.want && !a.got && me.H[h]) { a.got = 1; const p = me.at(me.H[h].a).sub(me.sh(h)), { r } = this.basis(); a.x = cl(p.dot(r) / MOVE.arm, -1, 1); a.y = cl(p.y / MOVE.arm, -1, 1); a.moved = this.g.time; }
      if (a.want && !a.got && !me.go[h] && a.spot && this.g.time > (me.noGrab || 0)) { me.reach(h, a.spot); me.go[h].for = T.close; }
      // the arm that is only along for the ride goes where his body takes it
      if (a.got && this.lead() !== h) { const p = me.at(me.H[h].a).sub(me.sh(h)), { r } = this.basis(), k = Math.min(1, dt * 9); a.x += (cl(p.dot(r) / MOVE.arm, -1, 1) - a.x) * k; a.y += (cl(p.y / MOVE.arm, -1, 1) - a.y) * k; }
    }
    if (hl.steer && (hl.o || hl.goal)) { const q = this.load, { f, r } = this.basis(), d = f.multiplyScalar(Math.max(.08, Math.sqrt(Math.max(0, 1 - q.x * q.x - q.y * q.y)))).addScaledVector(r, q.x); d.y = q.y; hl.dir.copy(d.normalize()); }
  }
  // the holding hand you moved last. it decides where his body goes
  lead() { let b = null; for (const h of ['L', 'R']) if (this.A[h].got && this.me.H[h] && (!b || this.A[h].moved > this.A[b].moved)) b = h; return b; }
  get climbing() { return !!this.lead(); }
  // where his shoulders should be, and how much of him has to be carried by muscle: 0 hanging on straight arms
  body() { const h = this.lead(); if (!h) return null; const a = this.A[h], p = this.me.at(this.me.H[h].a), { r } = this.basis(), S = this.me.sh(h); return { h, y: p.y - a.y * MOVE.arm, dy: p.y - a.y * MOVE.arm - S.y, r, dx: (p.dot(r) - a.x * MOVE.arm) - S.dot(r), bent: ss(0, .14, .97 - a.y), over: S.y - p.y, pull: a.y }; }
  // free hands follow your thumb
  step(dt) {
    if (!this.ready || this.g.haul.o || this.g.haul.goal) return; const R = this.g.C.rag, M = this.g.C.muscles, pv = v3(R.seg.pelvis.b.linvel()); for (const h of ['L', 'R']) { const a = this.A[h], s = R.seg['HA_' + h]; if (!a.touch || !a.on || a.haul || this.me.H[h] || this.me.go[h] || !s?.on) continue; const d = this.goal(h).sub(R.pos('HA_' + h)), v = v3(s.b.linvel()), k = cl(M.now('arm' + h), .15, 1.6); s.b.setLinvel(v.lerp(d.multiplyScalar(T.hand).clampLength(0, T.speed * k).add(pv), T.stiff), true); if (a.y > -.3) M.use('shoulders', .05, dt); }
  }
  // the arms bend toward your thumbs
  arms(b) { if (!this.ready || this.g.haul.o || this.g.haul.goal) return; for (const h of ['L', 'R']) { const a = this.A[h]; if (a.touch && !a.haul && !this.me.H[h] && !this.me.go[h]) b.reach(h, this.goal(h), a.on ? 1 : cl(1 - a.t / T.keep, 0, 1)); } }
}

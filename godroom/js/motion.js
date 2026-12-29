// His body when someone is steering it: you with the stick, or his own head on a climb. Walking, running, jumping, hanging, pulling himself up.
// Hands hold on with real joints. What lifts him is only what his arms, back and legs can give right now, so weight and tiredness decide.
import { live } from './settings.js';
import { V, cl, mix, ss, v3, q4 } from './math.js';
import { MOVE as T, BRAIN, ARMS } from './tuning.js';
import { ledge, reachable, face } from './grips.js';
import { Arms } from './arms.js';
const Y = V(0, 1, 0), BW = 9.81;
export class Motion {
  constructor(g) { this.g = g; this.arm = new Arms(g); this.on = 0; this.i = { x: 0, z: 0, run: 0, jump: 0, up: 0 }; this.reset(); }
  reset() { this.st = 'ground'; this.H = { L: null, R: null }; this.go = { L: null, R: null }; this.lift = 0; this.t = 0; this.air = 0; this.buf = 0; this.dip = 0; this.kicks = 0; this.auto = 0; this.man = null; this.ledgeT = 0; this.near = { L: null, R: null }; this.arm.reset(); }
  get C() { return this.g.C; } get b() { return this.g.brain; } get R() { return this.g.C.rag; } get M() { return this.g.C.muscles; }
  get mass() { return this.C.mass + (this.g.haul?.kg || 0); }
  get hands() { return ['L', 'R'].filter(h => this.H[h]); }
  get acts() { return this.on && this.st !== 'ground'; }
  get face() { return V(Math.sin(this.b.yaw), 0, Math.cos(this.b.yaw)); }
  get feet() { return this.R.pos('pelvis').y - 1.56 * this.C.sk.S; }
  // his own arms putting themselves on a wall do not break
  busy(n) { return /^(UA|FA|HA)/.test(n) && (this.st === 'hang' || this.st === 'mantle' || !!this.go.L || !!this.go.R); }
  sh(h) { const s = this.R.seg['UA_' + h]; return this.R.toWorld('UA_' + h, s.a); }
  each(f) { for (const n in this.R.seg) { const s = this.R.seg[n]; if (s.on) f(s, n); } }
  // take over or give back his body. who: 'you' or 'ai'
  start(who) { if (this.on === who) return; this.stop(); this.on = who; this.reset(); }
  stop() { if (!this.on) return; if (this.C) { this.free('L'); this.free('R'); this.legs(true); } this.on = 0; this.reset(); }
  hold(on) { return this.i.jump === on; }
  // ---- jump button. down: just pressed
  press() { this.buf = T.buffer; this.jumpAt = this.g.time; if (this.st === 'hang' && !this.auto) this.off(); else if (this.st === 'leap') this.kick(); }
  release() { this.auto = 0; }
  // ---- one hand. the button takes the best grip there is, moves on to a better one, or lets go
  grab(h) { const n = this.best(h); if (this.H[h] || this.go[h]) { const was = this.H[h]?.a || this.go[h]?.a, d = n && this.want(); if (n && was && d.dot(n.p.clone().sub(was.p)) > .05) { this.free(h); this.reach(h, n); return true; } this.free(h); return false; } if (!n) return false; this.reach(h, n); return true; }
  want() { const i = this.i, d = V(i.x, 0, i.z); if (this.st === 'hang') { d.multiplyScalar(.6); d.y = i.up; } return d.lengthSq() > .02 ? d.normalize() : V(0, .6, 0); }
  best(h) { const L = reachable(this.g, this.sh(h), this.face, h === 'L' ? 1 : -1, this.hands.length ? this.want() : null, this.H[h]?.a || null), o = this.H[h === 'L' ? 'R' : 'L']?.a; return L.find(a => !o || a.p.distanceTo(o.p) > .10 || a.kind !== 'edge') || null; }
  reach(h, a) { this.go[h] = { a, t: 0 }; }
  free(h) { const x = this.H[h]; if (x) { try { this.g.world.removeImpulseJoint(x.j, true); } catch { /* gone with the hand */ } this.H[h] = null; } this.go[h] = null; if (this.st === 'hang' && !this.hands.length && !this.go.L && !this.go.R) { this.st = 'leap'; this.t = 0; this.air = .2; } }
  // the world point of a grip, also when it moves
  at(a) { return a.body && a.l ? a.l.clone().applyQuaternion(q4(a.body.rotation())).add(v3(a.body.translation())) : a.p.clone(); }
  lock(h, a) {
    const g = this.g, s = this.R.seg['HA_' + h]; if (!s?.on) return; if (a.body && !a.l) a.l = a.p.clone().sub(v3(a.body.translation())).applyQuaternion(q4(a.body.rotation()).invert()); const o = a.body || g.env.place.fixed, l = a.body ? a.l : a.p.clone().sub(v3(o.translation())); const j = g.world.createImpulseJoint(g.R.JointData.spherical(V(0, 0, 0), l), s.b, o, true); j.setContactsEnabled(false); this.H[h] = { a, j, t: 0 }; this.go[h] = null; this.g.sound.thud(a.p, 3, .4); if (live.buzz && this.on === 'you') try { navigator.vibrate?.(10); } catch { /* no */ }
    if (this.st !== 'hang' && this.st !== 'mantle') { this.st = 'hang'; this.t = 0; this.lift = 0; this.kicks = 0; }
  }
  legs(on) { if (!this.C) return; this.each((s, n) => { if (/^(TH|SH|FT|pelvis)/.test(n)) { const g = s.col.collisionGroups() >>> 0, w = (on ? g | 1 : g & ~1) >>> 0; if (w !== g) s.col.setCollisionGroups(w); } }); this.noLegs = !on; }
  // ---- jumping
  jumpSpeed() { const M = this.M, k = (M.now('legL') + M.now('legR')) / 2, load = this.C.mass / this.mass; return Math.sqrt(2 * BW * live.gravity * T.jump * k ** .7 * load ** 1.6); }
  leap(vy, dir, push = 0, keep = 1) { const v = v3(this.R.seg.pelvis.b.linvel()); this.each(s => { const l = v3(s.b.linvel()); s.b.setLinvel({ x: l.x * keep + (dir ? dir.x * push : 0), y: Math.max(l.y, 0) * .2 + vy, z: l.z * keep + (dir ? dir.z * push : 0) }, true); }); void v; this.st = 'leap'; this.t = 0; this.air = 0; this.buf = 0; this.coy = 0; const M = this.M; M.use('legL', 1, .16); M.use('legR', 1, .16); this.C.vit.stamina = Math.max(0, this.C.vit.stamina - T.jumpCost * live.tire / this.C.def.stats.stamina ** .5); this.g.sound.whoosh(this.R.pos('chest'), .4); }
  // off a wall
  kick() { if (this.kicks >= T.kicks) return; const p = this.R.pos('pelvis'), f = this.face, h = this.g.world.castRayAndGetNormal(new this.g.R.Ray(p, f), .42, true, undefined, ((0xffff << 16) | 1) >>> 0); if (!h || Math.abs(h.normal.y) > .4) return; const toward = this.i.x * f.x + this.i.z * f.z > .3; this.kicks++; this.each(s => { const l = v3(s.b.linvel()); s.b.setLinvel(toward ? { x: l.x, y: Math.max(l.y, T.kickUp), z: l.z } : { x: h.normal.x * T.kickOut, y: T.kickUp, z: h.normal.z * T.kickOut }, true); }); if (!toward) this.b.yaw = Math.atan2(h.normal.x, h.normal.z); this.M.use('legL', 1, .12); this.M.use('legR', 1, .12); this.g.sound.step(p, 2); }
  // let go of everything and jump away from what he hangs on
  off() { const i = this.i, d = V(i.x, 0, i.z), up = this.armPower() > .7 ? T.swingUp : 1.2; this.free('L'); this.free('R'); if (d.lengthSq() < .04) d.copy(this.face).multiplyScalar(this.arm.climbing ? 0 : -.6); this.st = 'leap'; this.t = 0; this.air = 0; this.each(s => { const l = v3(s.b.linvel()); s.b.setLinvel({ x: l.x + d.x * T.swingOut, y: l.y + up, z: l.z + d.z * T.swingOut }, true); }); this.M.use('armL', .9, .12); this.M.use('armR', .9, .12); if (d.lengthSq() > .1) this.b.yaw = Math.atan2(d.x, d.z); this.noGrab = this.g.time + .35; }
  armPower() { return this.hands.reduce((a, h) => a + this.M.now('arm' + h) * T.pull, 0) * this.C.mass / this.mass; }
  // ---- the plan for this moment, asked by the brain instead of his own ideas
  decide(dt, b) {
    const i = this.i, C = this.C, v = C.vit, m = Math.hypot(i.x, i.z), M = this.M, haul = this.g.haul, st = C.def.stats; b.goal = null; b.want.set(0, 0, 0); this.buf = Math.max(0, this.buf - dt); const run = i.run && m > .5 && v.stamina > .03 && !haul?.o; this.running = run;
    if (this.st === 'ground') { b.act = run ? 'laps' : m > .05 ? 'walk' : haul?.o ? 'idle' : 'idle'; if (m > .05) { const legs = cl((M.now('legL') + M.now('legR')) / 2, .3, 1.6) ** .4, sp = (run ? BRAIN.run * T.run : BRAIN.walk * T.walk) * live.move * st.speed ** .6 * legs * Math.min(1, m) * (haul?.slow ?? 1) * (1 - .45 * ss(55, 90, C.def.age)); b.want.set(i.x / m * sp, 0, i.z / m * sp); const load = this.mass / C.mass; M.use('legL', (run ? .42 : .14) * load, dt); M.use('legR', (run ? .42 : .14) * load, dt); if (run) { M.use('core', .22, dt); M.use('heart', .5, dt); M.use('lungs', .6, dt); } } }
    const drain = run ? .042 / M.str.lungs ** .5 : this.st === 'hang' ? .012 : -.055 * M.str.heart ** .5; v.stamina = cl(v.stamina - drain * (drain > 0 ? live.tire / st.stamina ** .7 : live.rest) * dt, 0, 1); if (run) v.hrPush = 1;
  }
  // may he keep standing, hanging or flying, instead of falling over
  rules(b, off, vel, dt) {
    const v = this.C.vit, S = this.C.sk.S; this.vy = vel.y; if (v.stun > 1.5 || v.awake < .4) { if (this.hands.length || this.st !== 'ground') { this.free('L'); this.free('R'); this.legs(true); this.st = 'ground'; } return false; } const [lL, lR] = b.legs(), leg = Math.max(lL, lR); if (this.st === 'hang' || this.st === 'mantle') return true;
    if (this.st === 'leap') { this.t += dt; this.air += dt; this.fallV = Math.min(this.fallV || 0, vel.y); if (this.t > .14 && off < 1.62 * S && vel.y < .6) { const hit = -(this.fallV || 0), safe = T.land * leg * cl((this.M.now('legL') + this.M.now('legR')) / 2, .4, 2) ** .35; this.st = 'ground'; this.fallV = 0; this.kicks = 0; this.dip = cl(hit / 7, .1, 1); this.M.use('legL', cl(hit / 7, .1, 1.3), .12); this.M.use('legR', cl(hit / 7, .1, 1.3), .12); this.g.sound.step(this.R.pos('FT_L'), 1 + hit * .3); if (hit > safe) { b.balance = -.6; return false; } } return true; }
    if (leg < .30) return false; if (off > 1.55 * S * 1.35) { this.coy = (this.coy || 0) + dt; if (this.coy > T.coyote) { this.st = 'leap'; this.t = 0; this.air = 0; this.fallV = vel.y; } return true; } this.coy = 0; const up = V(0, 1, 0).applyQuaternion(this.R.rot('chest')).y; return b.state === 'stand' && up > .3 && b.balance > -.4;
  }
  // ---- once a frame
  tick(dt) {
    if (!this.on || !this.C) return; this.arm.tick(dt); const g = this.g, C = this.C, b = this.b, i = this.i; if (C.vit.dead || g.replay.on || g.rescue || g.gym?.man) { if (this.hands.length) { this.free('L'); this.free('R'); } if (C.vit.dead || g.rescue) this.st = 'ground'; if (this.noLegs) this.legs(true); return; } if (g.grab.isHim) { this.free('L'); this.free('R'); this.st = 'ground'; return; }
    this.dip = Math.max(0, this.dip - dt * 3.2); for (const h of ['L', 'R']) if (!C.rag.seg['HA_' + h]?.on || C.vit.works('FA_' + h) < .25) this.free(h);
    if ((this.scanT = (this.scanT || 0) - dt) < 0) { this.scanT = T.scan; for (const h of ['L', 'R']) this.near[h] = !C.rag.seg['HA_' + h]?.on || g.haul?.o ? null : this.best(h); }
    // hands on their way to a grip
    for (const h of ['L', 'R']) { const G = this.go[h]; if (!G) continue; G.t += dt; const p = this.at(G.a), d = this.R.pos('HA_' + h).distanceTo(p); if (d < T.catch || G.t > .18 && d < T.catch * 1.8) this.lock(h, G.a); else if (G.t > (G.for || T.tryFor) || !G.for && this.sh(h).distanceTo(p) > T.arm + .22) this.free(h); }
    if (b.state !== 'stand' && this.st !== 'hang' && this.st !== 'mantle') return; if (this.st === 'ground') this.ground(dt); else if (this.st === 'leap') this.fly(dt); else if (this.st === 'hang') this.hang(dt); else this.over(dt);
  }
  ground(dt) {
    const i = this.i, g = this.g, m = Math.hypot(i.x, i.z); if (this.hands.length) { this.st = 'hang'; this.t = 0; return; } if (this.buf > 0) { this.buf = 0; if (!this.park(m, 1)) this.leap(this.jumpSpeed(), m > .1 ? V(i.x / m, 0, i.z / m) : null, m > .1 ? T.hop : 0); return; } if (i.jump && m > .3 && g.time - (this.jumpAt || 0) > .12) this.park(m, 0); void dt;
  }
  // jump held while moving: he reads what is ahead and picks the right move
  park(m, pressed) {
    if (m < .3) return false; const i = this.i, g = this.g, d = V(i.x / m, 0, i.z / m), p = this.R.pos('pelvis'), feet = this.feet, sp = Math.hypot(...(v => [v.x, v.z])(this.R.seg.pelvis.b.linvel())), J = this.jumpSpeed(), rise = J * J / (2 * BW * live.gravity), top = feet + 1.44 + rise, far = .46 + sp * .14, e = ledge(g, p, d, feet + .16, top + (sp > 2 ? T.wallRun : 0), far + .1);
    if (e) { const h = e.p.y - feet; this.b.yaw = Math.atan2(d.x, d.z); if (h < T.step) { if (h < .14) return false; this.leap(Math.min(J, Math.sqrt(2 * BW * live.gravity * (h + .16))), d, Math.max(0, 1.4 - sp)); return true; } if (e.room < .5) return false; const need = h - 1.40; this.auto = 1; this.aimE = e; this.aimT = this.g.time; if (need > 0) { const wall = need > rise; this.leap(wall ? Math.min(J + 1.0, Math.sqrt(2 * BW * live.gravity * (need + .12))) : Math.max(1.4, Math.sqrt(2 * BW * live.gravity * (need + .10))), null, 0, .3); if (wall) { this.g.sound.step(p, 2); this.M.use('legL', 1, .15); } this.both(e, 1.2); } else { this.leap(1.2, null, 0, .3); this.both(e, 1); } return true; }
    // a wall with no edge in reach: up it goes, hand over hand
    if (face(g, V(p.x, p.y + .45, p.z), d, far)) { this.b.yaw = Math.atan2(d.x, d.z); this.auto = 1; this.aimE = null; this.leap(J, null, 0, .2); this.g.sound.step(p, 2); return true; }
    // nothing to climb: a gap to jump
    const a = .24 + sp * .07, h = g.world.castRay(new g.R.Ray({ x: p.x + d.x * a, y: feet + .3, z: p.z + d.z * a }, { x: 0, y: -1, z: 0 }), .3 + T.gap, true, undefined, ((0xffff << 16) | 129) >>> 0); if (!h) { this.auto = 1; this.aimE = null; this.leap(J, d, Math.max(T.hop, 2.2 - sp)); return true; } return void pressed;
  }
  both(e, t = T.tryFor) { for (const h of ['L', 'R']) if (!this.H[h]) { this.reach(h, { ...e, p: this.along(e, h), l: null }); this.go[h].for = t; } }
  // two hands side by side on the same edge
  along(e, h) { const r = V(-e.n.z, 0, e.n.x).multiplyScalar(-1), k = h === 'L' ? .15 : -.15; return e.p.clone().addScaledVector(r, k); }
  fly(dt) {
    const i = this.i, g = this.g, S = this.sh('L').lerp(this.sh('R'), .5), f = this.face; void dt; if (g.time < (this.noGrab || 0) || this.go.L || this.go.R || g.haul?.o) return; if (!(i.jump || this.auto) && this.on === 'you') return; if (this.on === 'you' && !i.jump) return; const e = ledge(g, V(S.x, S.y, S.z), f, S.y - .42, S.y + T.arm + .02, T.arm); if (e && e.room > .1 && (this.vy < 1.6 || e.p.y - S.y < .2)) { this.auto = 1; this.both(e); return; } for (const h of ['L', 'R']) { const a = this.best(h); if (a && a.kind !== 'edge') this.reach(h, a); }
  }
  hang(dt) {
    this.t += dt; const i = this.i, L = this.hands; if (!L.length) { if (!this.go.L && !this.go.R) { this.st = 'leap'; this.t = 0; } return; } const a = this.H[L[0]].a, n = a.n, S = this.sh('L').lerp(this.sh('R'), .5), y = L.reduce((s, h) => Math.max(s, this.at(this.H[h].a).y), -1e9), up = this.auto && i.jump ? 1 : i.up; this.gy = y; const cap = this.armPower() + this.footing(n) * T.foot;
    this.b.yaw += Math.atan2(Math.sin(Math.atan2(-n.x, -n.z) - this.b.yaw), Math.cos(Math.atan2(-n.x, -n.z) - this.b.yaw)) * Math.min(1, dt * 7);
    // your thumbs do the climbing
    const B = this.arm.body(); if (B) { this.lift = cl((S.y - y + T.arm) / (T.arm - .02), 0, 1.12); if (L.some(h => this.H[h].a.top && this.H[h].a.room > 1) && B.over > ARMS.top && (B.pull < ARMS.topPull || i.up > .4)) { const h = L.find(h => this.H[h].a.top); this.st = 'mantle'; this.t = 0; this.man = { a: this.H[h].a, k: 0 }; this.legs(false); } return; }
    // how high his shoulders should be, compared to his hands: 0 hanging straight, 1 chin over it
    if (up > .15) { this.lift = Math.min(1.12, this.lift + dt * T.rise * cl(cap - .95, .04, 1.2) * up); this.idle = 0; } else if (up < -.15) this.lift = Math.max(0, this.lift - dt * 1.4); else { this.idle = (this.idle || 0) + dt; if (this.idle > .5) this.lift = Math.max(0, this.lift - dt * .5); }
    const tops = L.filter(h => this.H[h].a.top && this.H[h].a.room > 1.0), rel = S.y - y; if (up > .3 && tops.length && rel > -.10 && this.lift > .8) { this.st = 'mantle'; this.t = 0; this.man = { a: this.H[tops[0]].a, k: 0 }; this.legs(false); return; }
    // one hand is on: the other one joins it
    if (L.length === 1 && (this.auto && i.jump || this.on === 'ai') && a.kind === 'edge' && this.t > .06) { const h = L[0] === 'L' ? 'R' : 'L'; if (!this.go[h] && this.C.rag.seg['HA_' + h]?.on) { const r = V(a.n.z, 0, -a.n.x), p = this.at(a).addScaledVector(r, h === 'L' ? .28 : -.28); this.reach(h, { ...a, p, l: null }); } }
    // hold jump and he climbs hand over hand by himself
    if ((this.auto && i.jump || this.on === 'ai' && up > .3) && !tops.length && this.t > .1) { const low = L.length < 2 ? (L[0] === 'L' ? 'R' : 'L') : this.at(this.H.L.a).y < this.at(this.H.R.a).y - .02 ? 'L' : this.at(this.H.R.a).y < this.at(this.H.L.a).y - .02 ? 'R' : this.alt === 'L' ? 'R' : 'L'; if (!this.go.L && !this.go.R && this.g.time > (this.nextH || 0)) { const c = this.best(low), was = this.H[low]?.a; if (c && (!was || c.p.y > was.p.y + .06)) { this.free(low); this.reach(low, c); this.alt = low; this.nextH = this.g.time + T.pace; } } }
  }
  // a wall under his feet takes some of the weight
  footing(n) { const p = this.R.pos('pelvis'), M = this.M; let k = 0; for (const h of ['L', 'R']) { const q = this.g.world.castRay(new this.g.R.Ray({ x: p.x, y: p.y - .34, z: p.z }, { x: -n.x, y: 0, z: -n.z }), .46, true, undefined, ((0xffff << 16) | 1) >>> 0); if (q) k += Math.min(1, M.now('leg' + h)) * .5; } return this.foot = k; }
  // up over the edge
  over(dt) {
    const m = this.man, a = m.a, p = this.R.pos('pelvis'), y = this.at(a).y; this.t += dt; m.k = cl((p.y - (y - .30)) / .42, 0, 1); if (p.y > y + .16 && !m.off) { m.off = 1; this.free('L'); this.free('R'); this.st = 'mantle'; } const in2 = p.clone().sub(this.at(a)).dot(a.n) < -.16; if (m.off && in2 && p.y > y + .40 || this.t > T.mantle) { this.legs(true); if (this.t > T.mantle && !(in2 && p.y > y + .1)) { this.st = this.hands.length ? 'hang' : 'leap'; this.lift = .5; this.t = 0; } else { this.st = 'ground'; this.auto = this.i.jump ? 1 : 0; this.b.balance = 1; this.each(s => { const l = v3(s.b.linvel()); s.b.setLinvel({ x: l.x * .6, y: Math.min(l.y, .5), z: l.z * .6 }, true); }); } this.man = null; this.fallV = 0; }
  }
  // ---- every physics step: the forces
  step(dt) {
    if (!this.on || !this.C || this.C.vit.dead) return; this.arm.step(dt); const R = this.R, C = this.C, M = this.M, W = this.mass, g = BW * live.gravity, i = this.i, pb = R.seg.pelvis.b, cb = R.seg.chest?.b; if (!cb) return; const push = (F, a = .5) => { pb.applyImpulse({ x: F.x * a * dt, y: F.y * a * dt, z: F.z * a * dt }, true); cb.applyImpulse({ x: F.x * (1 - a) * dt, y: F.y * (1 - a) * dt, z: F.z * (1 - a) * dt }, true); };
    for (const h of ['L', 'R']) { const G = this.go[h], s = R.seg['HA_' + h]; if (G && s?.on) { const d = this.at(G.a).sub(R.pos('HA_' + h)), v = v3(s.b.linvel()); s.b.setLinvel(v.lerp(d.multiplyScalar(20).clampLength(0, 8).add(v3(pb.linvel()).multiplyScalar(.7)), .35), true); } }
    if (this.st === 'leap' && this.auto && this.aimE && this.g.time - (this.aimT || 0) < 1.5) { const e = this.aimE, p = R.pos('chest'), v = pb.linvel(), out = p.clone().sub(e.p).dot(e.n), vn = v.x * e.n.x + v.z * e.n.z; if (out > -.1) { push(e.n.clone().multiplyScalar(cl((T.out - out) * 60 - vn * 12, -10, 10) * W)); return; } }
    if (this.st === 'leap') { const v = pb.linvel(), m = Math.hypot(i.x, i.z); if (m > .1) { const sp = 2.4 * live.move, f = V(i.x / m * sp - v.x, 0, i.z / m * sp - v.z).clampLength(0, 1).multiplyScalar(T.airPush * C.mass); if (f.x * v.x + f.z * v.z < 0 || Math.hypot(v.x, v.z) < sp) push(f); } return; }
    const L = this.hands; if (this.st === 'hang' && L.length) {
      const S = this.sh('L').lerp(this.sh('R'), .5), v = cb.linvel(), n = this.H[L[0]].a.n, goal = this.gy - mix(T.arm, -.02, ss(0, 1, this.lift)), cap = this.armPower() + (this.foot || 0) * T.foot, need = this.lift > .03 ? cl(1 + (goal - S.y) * 9 - v.y * 1.6, 0, 1.6) : 0, B = this.arm.body(), k = Math.min(B ? cl(1 + B.dy * ARMS.up - v.y * 1.5, 0, 1.9) * B.bent : need, cap), F = V(0, k * W * g, 0); if (B) { const vx = v.x * B.r.x + v.z * B.r.z; F.addScaledVector(B.r, cl(B.dx * ARMS.side - vx * 7, -5, 5) * W * Math.min(1, cap)); } if (this.lift > .05 && this.foot > .1) F.addScaledVector(n, (T.out - S.clone().sub(this.at(this.H[L[0]].a)).dot(n)) * 90 * 1); const side = V(-n.z, 0, n.x), x = side.dot(V(i.x, 0, i.z)); if (Math.abs(x) > .2) F.addScaledVector(side, x * C.mass * 2.2); if (F.lengthSq() > 0) push(F, .45); const leg = Math.min(k, (this.foot || 0) * T.foot), arm = Math.max(0, k - leg) / Math.max(1, L.length), hold = cl(1 - leg, .15, 1) * W / C.mass / L.length;
      for (const h of L) { M.use('arm' + h, arm * W / C.mass / T.pull / Math.max(.05, M.full('arm' + h)), dt); M.use('grip' + h, hold / T.grip / Math.max(.05, M.full('grip' + h) * this.H[h].a.q), dt); if (M.e['grip' + h] <= .002) { this.free(h); this.slip = this.g.time; if (this.on === 'you') this.g.say(`His ${h === 'L' ? 'right' : 'left'} hand slipped`); } } M.use('back', k * .55 / Math.max(.05, M.full('back')), dt); M.use('core', k * .25, dt); if (leg > .05) { M.use('legL', leg * .35, dt); M.use('legR', leg * .35, dt); }
    } else if (this.st === 'mantle' && this.man) { const a = this.man.a, q = this.at(a), p = R.pos('pelvis'), v = pb.linvel(), up = q.y + .56, cap = 1.0 + this.armPower() * .55 + .45, over = p.y > q.y + .10, out = p.clone().sub(q).dot(a.n), wantO = over ? -.30 : T.out, vn = v.x * a.n.x + v.z * a.n.z, vy = cl((up - p.y) * 4, -.5, 1.5) * cl(cap - .9, .25, 1); push(V(0, cl(1 + (vy - v.y) * 1.1, 0, cap) * W * g, 0).addScaledVector(a.n, cl((wantO - out) * 55 - vn * 11, -9, 9) * W), .55); for (const h of ['L', 'R']) { M.use('arm' + h, .62 * W / C.mass / Math.max(.05, M.full('arm' + h)), dt); M.use('shoulders', .3, dt); } M.use('core', .4, dt); }
  }
  // how much his legs carry him: nothing in the air or on a wall
  get support() { return this.st === 'ground' ? 1 : 0; }
  pose(p, b) {
    if (!this.on) return; const st = this.st, t = this.t, v = this.vy || 0; if (st === 'ground') { if (this.dip > 0) { const k = this.dip; p.high = undefined; p.hip = [(p.hip?.[0] || 0) + .9 * k, (p.hip?.[1] || 0) + .9 * k]; p.knee = [(p.knee?.[0] || 0) + 1.35 * k, (p.knee?.[1] || 0) + 1.35 * k]; p.lean = (p.lean || 0) + .3 * k; } return; }
    if (st === 'leap') { const up = v > .4, far = v < -4; Object.assign(p, up ? { hip: [.95, .15], knee: [1.35, .75], arm: [2.3, 2.0], elbow: [.5, .7], out: .35, lean: .10 } : far ? { hip: [.5 + .4 * Math.sin(t * 13), .5 - .4 * Math.sin(t * 13)], knee: 1.0, arm: [1.9 + Math.sin(t * 15) * .7, 1.9 - Math.sin(t * 15) * .7], elbow: .5, out: .9, lean: .05 } : { hip: [.55, .35], knee: [.6, .5], arm: 1.4, elbow: .6, out: .6, lean: .08 }); p.twist = 0; p.side = 0; }
    else if (st === 'hang') { const k = ss(0, 1, this.lift), f = this.foot || 0, w = Math.sin(this.g.time * 6) * (this.i.up > .2 ? 1 : 0); Object.assign(p, f > .2 ? { hip: [.75 + .4 * w * k, .75 - .4 * w * k], knee: [1.15 + .5 * w * k, 1.15 - .5 * w * k] } : { hip: [.15 + .25 * k, .1 + .2 * k], knee: [.35 + .5 * k, .3 + .5 * k] }, { lean: -.04, twist: 0, side: 0, nod: -.25, splay: .1, foot: .2, arm: 2.8, elbow: .2, out: .3 }); }
    else if (st === 'mantle') { const k = this.man?.k || 0; Object.assign(p, { lean: mix(.25, .55, Math.sin(k * 3.14)), hip: [1.4 * k + .2, .3], knee: [1.9 * k + .2, .5], arm: mix(1.6, .2, k), elbow: mix(1.9, .3, k), out: .35, nod: -.1, twist: 0, side: 0 }); } void b;
  }
  arms(b) { if (!this.on) return; this.arm.arms(b); for (const h of ['L', 'R']) { const a = this.H[h]?.a || this.go[h]?.a; if (a) b.reach(h, this.at(a), 1); } }
  fist(h) { return !!(this.H[h] || this.go[h] || this.arm.A[h].want); }
}
void Y;

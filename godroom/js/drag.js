// Dragging what is too heavy to carry: both hands hold its near top edge, it stays on the floor, and he hauls it along as he walks.
import { V, cl, v3, q4, axisQ } from './math.js';
import { DRAG as D } from './tuning.js';
// how strong he is right now, 1 for a fresh average man
const power = M => cl((M.now('back') + (M.now('armL') + M.now('armR')) / 2) / 2, .2, 3);
export const tooHeavy = (haul, o) => o.body.mass() > D.from * power(haul.M);
// grab spots near the top, on the side that faces him
export function dragSpots(haul, o, pts) {
  const g = haul.g, z = haul.size(o), f = g.me.face, inv = q4(o.body.rotation()).invert(), l = f.clone().applyQuaternion(inv), up = V(0, 1, 0).applyQuaternion(inv), along = d => Math.abs(d.x) * z.x + Math.abs(d.y) * z.y + Math.abs(d.z) * z.z;
  const lift = cl(along(up) * .5 - D.under, 0, D.high), near = cl(along(l) * .5 - D.under, 0, D.near);
  for (const s of ['L', 'R']) pts[s].add(up.clone().multiplyScalar(lift)).addScaledVector(l, -near);
  return pts;
}
export function dragSlow(haul) { return cl(1 - haul.kg / (D.slowKg * power(haul.M)), D.slow[0], D.slow[1]); }
// every physics step
export function dragStep(haul, o, on, dt) {
  const g = haul.g, M = haul.M, R = haul.R, k = power(M), share = on.length / 2, m = o.body.mass(), S = haul.shoulder(), f = g.me.face, pv = v3(R.seg.pelvis.b.linvel()), v = v3(o.body.linvel());
  const mid = on.reduce((a, s) => a.add(haul.grip(s)), V()).divideScalar(on.length), want = S.clone().addScaledVector(f, D.out);
  // pull it toward a point just in front of him, never harder than he can
  const to = V(want.x - mid.x, 0, want.z - mid.z).multiplyScalar(D.follow).clampLength(0, D.speed).add(V(pv.x, 0, pv.z)), F = to.sub(V(v.x, 0, v.z)).multiplyScalar(m * D.grab).clampLength(0, D.force * k * share);
  o.body.applyImpulse({ x: F.x * dt, y: 0, z: F.z * dt }, true);
  // he takes some of the weight off the end he holds, which also eases the friction
  const up = Math.min(m * 9.81 * D.carry, D.lift * k * share), room = cl((S.y - D.hang - mid.y) * 6, 0, 1);
  for (const s of on) o.body.applyImpulseAtPoint({ x: 0, y: up * room * dt / on.length, z: 0 }, haul.grip(s), true);
  // it swings round with him, so the side his hands are on stays toward him
  const dq = axisQ(V(0, 1, 0), g.brain.yaw).multiply(haul.turn).multiply(q4(o.body.rotation()).invert()), spin = cl((dq.w < 0 ? -dq.y : dq.y) * D.turn, -3, 3), w = o.body.angvel(); o.body.setAngvel({ x: w.x * .9, y: w.y + (spin - w.y) * .2, z: w.z * .9 }, true);
  // his hands are on it, so he cannot walk off and leave it behind
  const gap = ['L', 'R'].reduce((a, s) => Math.max(a, haul.grip(s).distanceTo(R.pos('HA_' + s))), 0), away = V(S.x - mid.x, 0, S.z - mid.z).normalize();
  if (gap > D.leash) for (const n of ['pelvis', 'chest']) { const b = R.seg[n].b, u = v3(b.linvel()), a = u.x * away.x + u.z * away.z; if (a > 0) b.setLinvel(u.addScaledVector(away, -a), true); }
  // he stays bent over it at one height while his legs keep walking: not lower, so he does not fold
  const err = R.pos('chest').y - g.brain.ground - D.floor;
  if (err < 0 || S.y - mid.y > D.hang) for (const n of ['pelvis', 'chest']) { const b = R.seg[n].b, u = v3(b.linvel()); u.y += (cl(-err * 6, -D.bend, D.rise) - u.y) * .3; b.setLinvel(u, true); }
  haul.ratio = F.length() / (D.force * k);
  const effort = F.length() / D.force; for (const n of ['back', 'shoulders', 'legL', 'legR']) M.use(n, effort * D.tire, dt); for (const s of on) { M.use('arm' + s, effort * D.tire, dt); M.use('grip' + s, effort * D.tire, dt); }
  haul.stall = haul.ratio > .95 && Math.hypot(v.x, v.z) < .05 ? (haul.stall || 0) + dt : 0;
  if (haul.stall > 1.5 && g.time > (haul.hintT || 0)) { haul.hintT = g.time + 8; g.say('Too heavy to drag'); }
}
// bend for it, and keep the legs stepping
export function dragPose(haul, p) {
  const g = haul.g, y = (haul.grip('L').y + haul.grip('R').y) / 2, low = cl((g.me.feet + 1.0 - y) / .85, 0, 1), two = x => Array.isArray(x) ? x : [x || 0, x || 0];
  p.hip = two(p.hip).map(a => a + low * .6); p.knee = two(p.knee).map(a => a + low * .85); p.lean = .1 + low * .35; p.splay = .14; p.nod = .25 * low;
}

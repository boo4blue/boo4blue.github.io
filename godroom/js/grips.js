// Finds what a hand can hold: the edge of anything solid, and the rungs and stones a place says are there.
import { V, cl } from './math.js';
import { GRIP as T } from './tuning.js';
const WORLD = ((0xffff << 16) | 1) >>> 0, down = { x: 0, y: -1, z: 0 };
const ray = (g, o, d, L) => g.world.castRayAndGetNormal(new g.R.Ray(o, d), L, true, undefined, WORLD);
// an edge in front of a point. dir: flat unit vector. lo and hi: heights to look between
export function ledge(g, from, dir, lo, hi, far = .5, step = .07) {
  let last = null; for (let d = .06; d <= far; d += step) {
    const o = { x: from.x + dir.x * d, y: hi, z: from.z + dir.z * d }, h = ray(g, o, down, hi - lo), ok = h && h.timeOfImpact > .01 && h.normal.y > .7, y = ok ? hi - h.timeOfImpact : null; if (h && !ok) { last = { d, y: 1e9 }; continue; }
    if (ok && (!last || last.y === null || y - last.y > T.lip)) {
      let a = last ? last.d : 0, b = d; if (!last) { last = { d, y }; continue; } for (let i = 0; i < 5; i++) { const m = (a + b) / 2, q = ray(g, { x: from.x + dir.x * m, y: y + .08, z: from.z + dir.z * m }, down, .2); q && q.timeOfImpact > .001 ? b = m : a = m; }
      const p = V(from.x + dir.x * b, y, from.z + dir.z * b), w = ray(g, { x: from.x, y: y - .05, z: from.z }, dir, far + .3); let n = dir.clone().negate(); if (w && w.timeOfImpact > .01 && Math.abs(w.normal.y) < .5) n = V(w.normal.x, 0, w.normal.z).normalize(); p.addScaledVector(n, .035); p.y += .02; const room = ray(g, { x: p.x + dir.x * .20, y: y + .06, z: p.z + dir.z * .20 }, { x: 0, y: 1, z: 0 }, 1.5), c = h.collider; return { p, n, top: true, room: room ? room.timeOfImpact : 9, kind: 'edge', q: 1, body: c.mover ? c.mover.b : null, col: c };
    } last = { d, y };
  } return null;
}
// any spot on anything solid: walls, trees, rocks, machines, big things, creatures. harder to hold than an edge
const ANY = ((0xffff << 16) | 1 | 2 | 128 | 256) >>> 0;
export function face(g, o, dir, L) {
  const h = g.world.castRayAndGetNormal(new g.R.Ray(o, dir), L, true, undefined, ANY); if (!h || h.timeOfImpact < .02 || h.normal.y > .75) return null; const c = h.collider, b = c.parent(), loose = b && !b.isFixed(); if (c.thing && (c.thing.held || b.mass() < T.heavy)) return null; const n = V(h.normal.x, 0, h.normal.z); n.lengthSq() > .06 ? n.normalize() : n.set(-dir.x, 0, -dir.z).normalize(); const p = V(o.x, o.y, o.z).addScaledVector(dir, h.timeOfImpact).add(V(h.normal.x, h.normal.y, h.normal.z).multiplyScalar(.035)); return { p, n, top: false, room: 0, kind: 'face', q: T.face, body: loose ? b : null, col: c };
}
// everything one hand could take hold of right now, best first. S: shoulder, dir: where he faces, aim: where you want to go
export function reachable(g, S, dir, side, aim, not) {
  const L = [], R = T.reach, right = V(-dir.z, 0, dir.x).multiplyScalar(side), P = g.env.place; for (const a of P.grips || []) { const d = Math.hypot(a.p.x - S.x, a.p.y - S.y, a.p.z - S.z); if (d < R && a !== not) L.push([a, d]); }
  for (const off of [.05, .22]) { const o = S.clone().addScaledVector(right, off), e = ledge(g, o, dir, S.y - T.low, S.y + R - .03, T.ahead); if (e) { const d = e.p.distanceTo(S); if (d < R + .04 && (!not || not.p.distanceTo(e.p) > .12)) L.push([e, d]); } }
  for (const y of T.faces) { const e = face(g, V(S.x + right.x * .06, S.y + y, S.z + right.z * .06), dir, T.ahead); if (e) { const d = e.p.distanceTo(S); if (d < R && (!not || not.p.distanceTo(e.p) > .12)) L.push([e, d + .5]); } }
  const score = ([a, d]) => { const v = a.p.clone().sub(S), s = v.dot(right); let k = a.q * 1.0 - Math.abs(d - .38) * .5 + cl(s, -.3, .3) * 1.3; if (aim && aim.lengthSq() > .01) k += v.clone().dot(aim) * 2.4; else k += v.y * .5; return k; }; return L.map(x => [x[0], score(x)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

// Frees limbs caught in terrain or things: a joint pulled apart, or a limb poking through a wall or floor, is put back.
import { V, v3 } from './math.js';
import { STUCK as K } from './tuning.js';

const WORLD = (0xffff << 16) | 1;
export class Stuck {
  constructor(g) { this.g = g; this.C = null; }
  tick(dt) {
    const g = this.g, C = g.C; if (!C) return;
    if (C !== this.C) { this.C = C; this.t = {}; this.times = {}; this.ghost = []; this.fixed = 0; }
    this.ghost = this.ghost.filter(o => { if ((o.t -= dt) > 0) return true; if (o.s.col === o.col && o.s.on) o.col.setCollisionGroups(o.groups); return false; });
    for (const n in this.times) this.times[n] = Math.max(0, this.times[n] - dt / K.forget);
    // traps, nails, your fingers and hanging by his hands all stretch him on purpose
    if (g.env.at === 'pit' || g.use.acts || g.grab.isHim || g.nails.list.length || g.me.st === 'hang') { this.t = {}; return; }
    const R = C.rag, S = C.sk.S;
    for (const n in R.seg) {
      const s = R.seg[n]; if (!s.j || !s.on || !s.b) continue;
      const a = R.toWorld(s.parent, s.jp), b = R.toWorld(n, s.jp), end = R.toWorld(n, s.c);
      let move = a.distanceTo(b) > K.apart * S ? a.clone().sub(b) : null;
      if (!move) {
        // look from the middle of the piece above, so a joint resting on the surface does not hide it
        const from = v3(R.seg[s.parent].b.translation()), d = end.clone().sub(from), far = d.length(); if (far > .05) { d.divideScalar(far); const h = g.world.castRay(new g.R.Ray(from, d), far, true, undefined, WORLD); if (h && h.timeOfImpact > .02) move = from.clone().addScaledVector(d, Math.max(0, h.timeOfImpact - K.clear * S)).sub(end); }
      }
      if (!move) { this.t[n] = 0; continue; }
      if ((this.t[n] = (this.t[n] || 0) + dt) < K.wait) continue;
      this.t[n] = 0; this.free(n, move);
    }
  }
  free(n, move) {
    const R = this.C.rag, list = R.under(n), again = (this.times[n] = (this.times[n] || 0) + 1) > K.tries;
    for (const k of list) {
      const s = R.seg[k], p = v3(s.b.translation()).add(move); s.b.setTranslation(p, true); s.b.setLinvel(V(), true); s.b.setAngvel(V(), true);
      // caught again and again: it slips through things (not the floor or walls) for a moment
      if (again && !this.ghost.some(o => o.s === s)) { const col = s.col; this.ghost.push({ s, col, groups: col.collisionGroups(), t: K.slip }); col.setCollisionGroups(((64 << 16) | 1) >>> 0); }
    }
    this.fixed++;
  }
}

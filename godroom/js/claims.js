// What is his: the first fridge, stove, bed or seat he uses becomes his main one, and he goes back to it instead of
// whichever is nearest. Fridges keep an order: the first is filled and eaten from first; when it is full he moves on
// to the next. Claimed things are never cleared away when the room gets full. Broken or gone things drop off the list.
import { v3 } from './math.js';
import { CLAIM as K } from './tuning.js';

export class Claims {
  constructor(g) { this.g = g; this.C = null; this.mine = {}; }
  kind(o) { return K.kinds[o.name] || o.name; }
  // his things of one kind, in the order he claimed them
  list(kind) { if (this.g.C !== this.C) { this.C = this.g.C; this.mine = {}; } const L = (this.mine[kind] ||= []).filter(o => !o.gone && this.g.objects.list.includes(o) && (o.whole || !o.def)); this.mine[kind] = L; return L; }
  has(o) { return !!o?.owner; }
  claim(o, quiet) {
    const k = this.kind(o), L = this.list(k); if (L.includes(o)) return o; L.push(o); o.owner = 'him';
    if (!quiet) { const n = L.length, a = this.g.C?.def?.name || 'He'; this.g.say(n === 1 ? `That ${k} is ${a}'s now` : `${a} now has ${n} ${k}s`); }
    return o;
  }
  // his main one that passes ok(); otherwise the nearest unclaimed one that does, which he then claims
  pick(kind, p, ok = () => true, max = K.sees) {
    for (const o of this.list(kind)) if (ok(o) && this.far(o, p) < max * 2) return o;
    let best = null, d = max; for (const o of this.g.objects.list) { if (o.owner || this.kind(o) !== kind || o.gone || o.def && !o.whole || !ok(o)) continue; const q = this.far(o, p); if (q < d) { d = q; best = o; } }
    return best;
  }
  far(o, p) { const q = v3(o.body.translation()); return Math.hypot(q.x - p.x, q.z - p.z); }
}

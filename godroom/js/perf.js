// Auto 60: while it is on, it watches the frames and turns one setting down at a time until the game runs at 60. Switching it off puts everything back.
import { live, set, ALL, onSetting } from './settings.js';
import { store } from './saves.js';
import { PERF as P } from './tuning.js';
// [setting, new value, what works harder: 'g' = drawing, 'c' = thinking and moving]
const STEPS = [['shadowEvery', 2, 'g'], ['smoke', 70, 'gc'], ['shadow', 'Low', 'g'], ['res', 85, 'g'], ['stains', 180, 'c'], ['drops', 240, 'c'], ['shards', 50, 'c'], ['res', 72, 'g'], ['things', 30, 'c'], ['smoke', 40, 'gc'], ['shadowEvery', 3, 'g'], ['res', 60, 'g'], ['drops', 120, 'c'], ['stains', 80, 'c'], ['shadow', 'Off', 'gc'], ['res', 48, 'g'], ['things', 18, 'c'], ['smoke', 20, 'gc'], ['shards', 20, 'c'], ['res', 36, 'g']], ORDER = ['Off', 'Low', 'Normal', 'High'];
const lower = (k, v) => k === 'shadowEvery' ? live[k] < v : k === 'shadow' ? ORDER.indexOf(live[k]) > ORDER.indexOf(v) : live[k] > v, name = k => ALL.find(s => s.key === k).name;
export class Perf {
  constructor(app) { this.app = app; this.reset(); this.fps = 60; this.busy = 0; this.own = 0; onSetting(k => { if (k === 'auto60') this.flip(); else if (k && !this.own && this.was && k in this.was) delete this.was[k]; }); this.was = store.data?.options.auto60was || null; }
  get target() { return live.cap && live.cap < 60 ? live.cap : 60; }
  reset(wait = P.settle) { this.t = -wait; this.n = 0; this.sum = 0; this.js = 0; }
  flip() { this.reset(); if (live.auto60) { this.was ??= {}; return; } if (!this.was) return; this.own = 1; for (const k in this.was) set(k, this.was[k], true); this.own = 0; this.was = null; delete store.data.options.auto60was; store.save(); }
  // dt: how long the last frame took. js: how much of it was the game itself
  tick(dt, js) {
    if (dt > .25) return this.reset(.5); this.t += dt; if (this.t < 0) return; this.n++; this.sum += dt; this.js += js; if (this.t < P.watch) return; this.fps = this.n / this.sum; this.busy = this.js / this.sum; this.reset(0); if (!live.auto60 || this.fps >= this.target * P.close) return; this.down();
  }
  // the next thing to turn down: what costs most right now goes first
  down() { const kind = this.busy > P.busy ? 'c' : 'g', L = STEPS.filter(([k, v]) => lower(k, v)), s = L.find(x => x[2].includes(kind)) || L[0], g = this.app.g; if (!s) { if (!this.done) { this.done = 1; g.say(`Everything is as low as it goes, ${Math.round(this.fps)} fps`); } return; } this.done = 0; const [k, v] = s, w = this.was ??= {}; if (!(k in w)) w[k] = live[k]; store.data.options.auto60was = w; this.own = 1; set(k, v); this.own = 0; g.say(`${Math.round(this.fps)} fps. ${name(k)} down to ${v}`); this.reset(); }
}

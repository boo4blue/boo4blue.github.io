// Auto training: he goes from machine to machine by himself, with the goal and the effort you picked, until you switch it off.
import { rnd } from './math.js';
import { AUTOGYM as A } from './tuning.js';
export const FOCUS = { all: 'Everything', arms: 'Arms', legs: 'Legs', core: 'Core', speed: 'Speed', stamina: 'Stamina' }, EFFORT = Object.keys(A.effort);
export const STATS = ['arms', 'legs', 'core', 'speed', 'stamina'];
export class Plan {
  constructor(g, gym) { this.g = g; this.gym = gym; this.sets = 0; this.from = null; }
  // what you picked is kept with the character
  get set() { const d = this.g.C?.def; return d ? d.auto ??= { on: false, focus: 'all', effort: 'Normal' } : { on: false, focus: 'all', effort: 'Normal' }; }
  get on() { return this.set.on; }
  get lvl() { return A.effort[this.set.effort] || A.effort.Normal; }
  get hurry() { return this.on ? this.lvl.hurry : 1; }
  get pain() { return this.on ? this.lvl.pain : .35; }
  get fresh() { return this.on ? this.lvl.fresh : .55; }
  pick(s) { const base = s.pick || .72; return this.on ? base * this.lvl.load / A.effort.Normal.load : base; }
  start() { const g = this.g; this.set.on = true; this.sets = 0; this.from = { ...g.C.def.stats }; this.gym.free = true; this.gym.next = .5; g.brain.mode = g.C.def.ai = 'lives'; }
  stop() { this.set.on = false; }
  // machines that train what he is working on come up most
  choose(L) { const f = this.set.focus; if (!this.on) return L; if (f === 'all') { const st = this.g.C.def.stats, low = [...STATS].sort((a, b) => st[a] - st[b])[0]; return rnd() < A.weakFirst ? this.good(L, low) : L; } return this.good(L, f); }
  good(L, k) { const b = L.map(s => [s, s.gives.find(x => x[0] === k)?.[1] || 0]).filter(x => x[1] > 0).sort((a, c) => c[1] - a[1]); return b.length ? b.slice(0, 3).map(x => x[0]) : L; }
  // one line that says what it has done for him so far
  text() { if (!this.on) return 'Off. He still trains a little when he feels like it.'; if (!this.from) this.from = { ...this.g.C.def.stats }; const st = this.g.C.def.stats, up = STATS.map(k => [k, Math.round((st[k] - this.from[k]) * 1000) / 10]).filter(x => x[1] >= .1).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} +${v}%`); return `${this.sets} ${this.sets === 1 ? 'set' : 'sets'} done${up.length ? '. ' + up.join(', ') : ''}`; }
}

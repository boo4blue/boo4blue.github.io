// Manual training: one round on one machine. It owns the clock, the combo, Beast mode, the strain and what he gains. The mini games only say how well you did.
import { live } from './settings.js';
import { cl, mix } from './math.js';
import { GYM, DRILL as T } from './tuning.js';
import { STATS } from './autotrain.js';
import { LIFTS } from './minis_lift.js';
import { PLAYS } from './minis_play.js';
export const MINIS = { ...LIFTS, ...PLAYS };
export const WORDS = ['Miss', 'Good', 'Perfect'];
export class Session {
  constructor(g, s, ui) {
    this.g = g; this.gym = g.gym; this.s = s; this.ui = ui; this.phase = 'walk'; this.t = 0; this.left = T.time; this.o = 0; this.lr = [0, 0]; this.side = this.slide = this.tilt = this.jump = this.duck = 0;
    this.combo = this.top = 0; this.heat = 0; this.beast = 0; this.strain = 0; this.score = 0; this.sum = 0; this.n = 0; this.reps = 0; this.gains = {}; this.pops = []; this.from = { ...g.C.def.stats }; this.game = new MINIS[s.key](this);
  }
  get x() { return this.gym.strain; }
  // 0 is easy, 1 is more than he can really lift
  get hard() { return cl((this.x - .35) / .75, 0, 1.4) * (this.beast > 0 ? .55 : 1); }
  get times() { return Math.min(T.maxTimes, 1 + Math.floor(this.combo / T.perTimes)) * (this.beast > 0 ? 2 : 1); }
  get grade() { const k = this.n ? this.sum / this.n / 2 : 0; return this.failed ? 'F' : k > .9 ? 'S' : k > .76 ? 'A' : k > .6 ? 'B' : k > .4 ? 'C' : 'D'; }
  start() { if (this.phase !== 'ready') return; const v = this.g.C.vit; v.stamina = Math.max(v.stamina, T.breath); this.phase = 'count'; this.t = 0; this.g.sound.wake(); }
  // you did something: 2 perfect, 1 good, 0 miss
  hit(q, x, y, word) {
    if (word !== ' ') { this.n++; this.sum += q; } const s = this.g.sound; if (q) { this.combo++; this.top = Math.max(this.top, this.combo); this.score += [0, 50, 100][q] * this.times; this.heat = this.beast > 0 ? this.heat : cl(this.heat + (q === 2 ? T.hot : T.warm), 0, 1); this.strain = Math.max(0, this.strain - (q === 2 ? .07 : .03)); const f = 420 * 2 ** (Math.min(this.combo, 14) / 12); s.tone(null, .09, f, f * (q === 2 ? 1.5 : 1.1), .12, 'triangle'); } else { this.combo = 0; this.heat = Math.max(0, this.heat - T.cool); this.strain += T.miss * (.6 + this.x); s.tone(null, .12, 150, 90, .18, 'sawtooth'); this.shake = 1; }
    this.pop(word || WORDS[q], q, x, y);
  }
  pop(text, q = 1, x, y) { this.pops.push({ text, q, x, y, t: 0 }); if (this.pops.length > 7) this.pops.shift(); }
  // a whole rep: this is what makes him stronger. sec = how long he would have worked for it alone
  rep(q, sec) {
    this.reps++; const st = this.g.C.def.stats; let line = null; for (const [n, w] of this.s.gives) { const d = w * GYM.gain * cl(this.x, .15, 1.3) / 60 * sec * T.boost * [.25, 1, 1.6][q] * (1 + (this.times - 1) * T.timesGain) * live.train / (1 + Math.max(0, st[n] - 1) ** 1.5); st[n] += d; this.gains[n] = (this.gains[n] || 0) + d; line ??= [n, d]; }
    if (line && line[1] >= .0005) this.pop(`${line[0]} +${(line[1] * 100).toFixed(1)}%`, 3); const g = this.g; if (this.s.click) g.sound.metal(g.C.rag.pos('chest'), .3);
  }
  goBeast() { if (this.heat < 1 || this.beast > 0 || this.phase !== 'play') return; this.beast = T.beast; this.strain = 0; const v = this.g.C.vit; v.stamina = Math.min(1, v.stamina + .35); this.g.sound.boom(null); this.g.view.shake = Math.max(this.g.view.shake || 0, .5); }
  fail() { if (this.phase !== 'play') return; this.failed = 1; this.g.gym.fail(this.s, this.x); }
  // the gym let go of him: he fell, died, was grabbed, or you left
  stopped() { if (this.phase === 'end') return; if (this.phase !== 'play' && !this.failed) { this.phase = 'end'; this.ui.close(); return; } this.finish(); }
  finish() {
    if (this.phase === 'end') return; this.phase = 'end'; this.game.end?.(); const g = this.g, d = g.C.def, R = d.train ??= {}, k = this.s.key, was = R[k] || { score: 0, kg: 0 }, kg = this.gym.kg(this.s); this.was = was.score; this.record = this.score > was.score && !this.failed; this.heavier = !this.failed && kg > (this.s.best || was.kg || 0) && this.reps > 2;
    if (!this.failed) { R[k] = { score: Math.max(was.score, this.score), kg: Math.max(was.kg || 0, this.reps > 2 ? kg : 0), grade: this.record ? this.grade : was.grade || this.grade }; if (this.heavier) this.s.best = kg; g.onGym?.(this.grade === 'S' ? 'ace' : this.grade === 'D' ? 'flop' : 'done', this.s, this.gym); g.sound.good(); } this.ui.card(this);
  }
  tick(dt) {
    this.t += dt; const g = this.g, v = g.C.vit; for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < 1.1); this.shake = Math.max(0, (this.shake || 0) - dt * 5);
    if (this.phase === 'walk') { this.phase = 'ready'; this.t = 0; this.game.ready?.(); return; } if (this.phase === 'count') { const n = Math.ceil(T.count - this.t); if (n !== this.num && n > 0) g.sound.tone(null, .1, 440, 440, .1, 'square'); this.num = n; if (this.t > T.count) { this.phase = 'play'; this.t = 0; g.sound.tone(null, .13, 880, 880, .25, 'square'); } return; } if (this.phase !== 'play') return;
    this.left -= dt; if (this.beast > 0 && (this.beast -= dt) <= 0) this.heat = 0; v.hrPush = 1; v.stamina = cl(v.stamina - dt * T.tire * (.35 + this.x) * live.tire / Math.max(.4, g.C.def.stats.stamina ** .7), 0, 1); this.strain = Math.max(0, this.strain - dt * T.calm * mix(.4, 1, v.stamina)); this.game.tick(dt);
    if (this.strain >= 1) return this.fail(); if (this.left <= 0 || v.stamina <= .01) { this.finish(); this.gym.end(4); }
  }
  list() { return STATS.filter(k => this.gains[k]).map(k => [k, this.from[k], this.g.C.def.stats[k]]); }
}

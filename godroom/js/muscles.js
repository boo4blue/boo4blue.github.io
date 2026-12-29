// Every muscle by itself: how strong it is, how tired it is, and how working it makes it stronger. Heart and lungs count as muscles too.
import { live } from './settings.js';
import { cl, mix, ss } from './math.js';
import { STRAIN as K, MUSCLE as T } from './tuning.js';
// seen from behind, the way you see him when you play him
export const NAMES = { gripL: 'Right grip', gripR: 'Left grip', armL: 'Right arm', armR: 'Left arm', shoulders: 'Shoulders', back: 'Back', core: 'Core', legL: 'Right leg', legR: 'Left leg', heart: 'Heart', lungs: 'Lungs' };
export const KEYS = Object.keys(NAMES);
const BONES = { gripL: ['HA_L', 'FA_L'], gripR: ['HA_R', 'FA_R'], armL: ['UA_L', 'FA_L'], armR: ['UA_R', 'FA_R'], shoulders: ['UA_L', 'UA_R'], legL: ['TH_L', 'SH_L'], legR: ['TH_R', 'SH_R'] };
export class Muscles {
  constructor(C) { this.C = C; this.e = {}; this.used = {}; this.strain = {}; this.torn = {}; this.ripped = []; this.want = {}; this.grew = {}; for (const k of KEYS) { this.e[k] = 1; this.used[k] = 0; this.grew[k] = 0; this.strain[k] = 0; this.torn[k] = 0; } const s = C.def.muscle ??= {}; for (const k of KEYS) s[k] ??= 1; this.str = s; }
  // what training in the gym already gave him counts here too
  base(k) { const st = this.C.def.stats; return k.startsWith('grip') ? st.arms ** .6 : k.startsWith('arm') ? st.arms ** .9 : k === 'shoulders' ? st.arms ** .7 * st.core ** .15 : k === 'back' ? st.core ** .6 * st.legs ** .2 : k === 'core' ? st.core ** .85 : k.startsWith('leg') ? st.legs ** .8 : st.stamina ** .6; }
  works(k) { const v = this.C.vit, b = BONES[k]; return b ? k === 'shoulders' ? (v.works(b[0]) + v.works(b[1])) / 2 : v.works(b[0]) * v.works(b[1]) : 1; }
  // 1 = an average man who is not tired
  full(k) { return this.str[k] * this.base(k) * live.muscle ** .5 * live.climb * this.works(k) * (this.torn[k] > 0 ? K.weak : 1); }
  now(k) { return this.full(k) * mix(T.empty, 1, ss(0, T.fades, this.e[k])); }
  // k worked with this share of everything it has, for dt seconds
  use(k, ratio, dt) {
    if (!(ratio > 0)) return; const r = Math.min(1.6, ratio), h = k.startsWith('grip') ? T.grip : T.drain[k] || T.drain.other; this.e[k] = cl(this.e[k] - h * r ** T.curve * dt * live.tire, 0, 1); this.used[k] = Math.max(this.used[k], r);
    // working near the limit strains it, faster when it is already tired. Full strain tears it
    if (r > K.hard && k !== 'heart' && k !== 'lungs' && !(this.torn[k] > 0)) { this.strain[k] += (r - K.hard) * K.build * (1.6 - this.e[k]) * dt; if (this.strain[k] >= 1) { this.strain[k] = 1; this.torn[k] = K.heal; this.e[k] = Math.min(this.e[k], .2); this.ripped.push(k); } } const s = this.str[k], up = T.grow * r ** 1.3 * dt / 60 * live.train / (1 + Math.max(0, s - 1) ** 1.5 * 2); this.str[k] = s + up; this.grew[k] += up;
    const st = this.C.def.stats, m = k.startsWith('grip') || k.startsWith('arm') || k === 'shoulders' ? 'arms' : k.startsWith('leg') ? 'legs' : k === 'back' || k === 'core' ? 'core' : 'stamina'; st[m] += up * T.share / (1 + Math.max(0, st[m] - 1) ** 1.5);
  }
  // things he does without you: training and running work the same muscles
  auto(b, g, dt) { const G = g.gym, a = G?.s && G.st === 'rep' ? G.s.key : b.state === 'stand' ? b.act : ''; const L = T.acts[a]; if (L) for (const k in L) this.use(k, L[k] * (G?.s ? cl(G.strain, .3, 1) : 1), dt); }
  tick(dt, g) { const v = this.C.vit, hard = cl((v.hr - 85) / 100, 0, 1);
    for (const k of this.ripped) { v.hurtPain(K.pain); g.say(`Torn muscle: ${NAMES[k]}`); } this.ripped.length = 0;
    for (const k of KEYS) { if (this.torn[k] > 0) { this.torn[k] -= dt * live.rest; if (this.torn[k] <= 0) { this.torn[k] = 0; this.strain[k] = 0; } } else if (this.used[k] < K.hard) this.strain[k] = Math.max(0, this.strain[k] - K.ease * dt * live.rest); } if (hard > .1 && !v.dead) { this.use('heart', hard * .8, dt); this.use('lungs', cl(1 - v.stamina, 0, 1) * .5 + hard * .4, dt); } if (!v.dead) this.auto(g.brain, g, dt); for (const k of KEYS) { const u = this.used[k]; if (u < .12) this.e[k] = Math.min(1, this.e[k] + T.rest * (k.startsWith('grip') ? 1.25 : 1) * dt * live.rest * (g.needs?.rest() ?? 1) * mix(.35, 1, v.stamina) * this.str.heart ** .5); this.used[k] = 0; this.shown ??= {}; this.shown[k] = mix(this.shown[k] || 0, u, Math.min(1, dt * 8)); } }
  // the ones that are working or tired, for the screen
  list() { return KEYS.filter(k => this.e[k] < .97 || this.strain[k] > .1 || (this.shown?.[k] || 0) > .15).sort((a, b) => this.e[a] - this.e[b]); }
}

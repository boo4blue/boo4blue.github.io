// The drawers for the gym and for Zero, and the line he is saying right now.
import { live } from './settings.js';
import { FOCUS, EFFORT } from './autotrain.js';
const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
export const PLACE_LIST = [['room', 'God Room', 'Throw, train, experiment'], ['gym', 'Gym', 'Nine machines, real weights'], ['forest', 'Forest', 'River, bog, wolves and traps'], ['cliffs', 'Cliffs', 'A very long way down'], ['pit', 'Playground: Death Pit', '28 ways to not make it'], ['clone', 'Clone room', 'His copy wants him dead']];
export class WorldUI {
  constructor(ui, app) {
    this.ui = ui; this.app = app; this.g = ui.g; const O = this.g.orb; O.onLine = (t, s) => this.line(t, s); O.onTap = () => ui.drawer('zero'); this.g.onGym = null;
    const L = $('#zplaces'); for (const [k, n, w] of PLACE_LIST) { const b = el('button', 'zp'); b.dataset.zp = k; b.append(el('b', '', n), el('small', '', w)); b.onclick = () => this.travel(k); L.append(b); } $('#gfree').onclick = () => { const G = this.g.gym; if (!G) return; G.end(1); G.free = true; ui.drawer(null); };
  }
  // the light fills the screen, and somewhere else is behind it
  travel(k) { const g = this.g, F = $('#zflash'); this.ui.drawer(null); if (g.env.at === k) return; g.orb.flash = 1.4; g.sound.whoosh(null, 1); F.classList.add('on'); setTimeout(() => { this.app.place(k); setTimeout(() => F.classList.remove('on'), 60); }, 260); }
  line(t, s) { const b = $('#zsay'); b.hidden = false; b.querySelector('p').textContent = t; b.style.setProperty('--z', '#' + this.g.orb.col.getHexString()); clearTimeout(this.lt); this.lt = setTimeout(() => { b.hidden = true; }, s * 1000 + 2200); }
  zero() { const O = this.g.orb; $('#zhate').textContent = O.hate + '%'; $('#zbar').style.width = O.hate + '%'; for (const b of document.querySelectorAll('[data-zp]')) b.setAttribute('aria-pressed', b.dataset.zp === this.g.env.at); }
  // every machine, its weight, and a button that sends him there
  gym() {
    const g = this.g, G = g.gym, L = $('#gymlist'), auto = this.mode !== 'play'; if (!G || !g.C) return; this.auto(); L.replaceChildren(); this.rows = []; for (const s of G.S) {
      const r = el('div', 'trap'), t = el('div'), sub = el('span'), a = el('button', 'fill go', auto ? 'Send him' : 'Play'); t.append(el('b', '', s.name), sub); a.onclick = () => { if (!auto) return this.ui.train.open(s); G.order(s); g.brain.mode = g.C.def.ai = 'lives'; this.ui.drawer(null); this.ui.sync(); }; r.append(t, el('i'), a); L.append(r); let i = null; if (!s.fixed) { i = el('input'); i.type = 'range'; i.min = 0; i.max = s.top; i.step = s.step; i.value = s.want; i.setAttribute('aria-label', `${s.name} ${s.unit}`); i.oninput = () => { s.want = +i.value; s.load?.(G.kg(s)); this.nums(); }; r.append(i); } this.rows.push([s, sub]);
    } this.nums();
  }
  // Auto or Play, and for Auto what he works on and how hard
  auto() {
    const g = this.g, A = g.gym.plan, S = A.set, chips = (id, list, cur, f) => { const L = $(id); L.replaceChildren(...list.map(([k, n]) => { const b = el('button', '', n); b.setAttribute('aria-pressed', k === cur); b.onclick = () => { f(k); this.gym(); }; return b; })); };
    chips('#gmode', [['auto', 'Auto'], ['play', 'Play it yourself']], this.mode || 'auto', k => { this.mode = k; }); const on = this.mode !== 'play'; $('#gauto').hidden = !on; $('#gplay').hidden = on; const sw = $('#gon'); sw.setAttribute('aria-checked', S.on); sw.onclick = () => { g.sound.ui(); S.on ? A.stop() : A.start(); this.ui.sync(); this.gym(); }; chips('#gfocus', Object.entries(FOCUS), S.focus, k => { S.focus = k; }); chips('#geffort', EFFORT.map(k => [k, k]), S.effort, k => { S.effort = k; }); $('#gtext').textContent = A.text();
  }
  nums() { if (this.g.gym && this.g.C) $('#gtext').textContent = this.g.gym.plan.text(); const g = this.g, G = g.gym; if (!G || !g.C) return; for (const [s, sub] of this.rows || []) { const m = Math.round(G.max(s)), k = G.kg(s); const T = g.C.def.train?.[s.key], best = this.mode === 'play' && T ? ` Best ${T.score}, grade ${T.grade}.` : ''; sub.textContent = s.fixed ? 'Speed, arms and breath.' + best : `${s.want ? '' : 'He picks '}${k} ${s.unit}. The most he can do is ${m} ${s.unit}${s.best ? `. Record ${s.best}` : ''}` + (best ? '.' + best : ''); sub.classList.toggle('over', !s.fixed && k > m); } const d = g.C.def.stats, B = $('#gymstats'); B.replaceChildren(); for (const [k, n] of [['arms', 'Arms'], ['legs', 'Legs'], ['core', 'Core'], ['speed', 'Speed'], ['stamina', 'Stamina']]) { const r = el('div', 'stat'); r.append(el('span', '', n), el('b', '', `${Math.round(d[k] * 100)}%`)); B.append(r); } }
  opened(n) { if (n === 'gym') this.gym(); if (n === 'zero') this.zero(); }
  place() { document.body.classList.toggle('gym', !!this.g.gym); const g = this.g, at = g.env.at; g.orb.quiet = Math.min(g.orb.quiet, 0); if (!g.menu) setTimeout(() => g.orb.say(at, 1), 900); if (g.gym) g.onGym = (e, s) => { if ((e === 'done' || e === 'best') && !g.gym.man) g.gym.plan.sets++; if (e === 'best' || e === 'fail' || e === 'ace' || e === 'flop') g.orb.say(e, g.orb.quiet < live.zeroEvery * .6); else if (e === 'done') g.orb.say('lift'); }; }
  tick() { if (this.ui.open === 'gym' && (this.n = (this.n || 0) + 1) % 4 === 0) this.nums(); }
}

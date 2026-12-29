// The settings screen: tabs, sliders, switches and choices, all made from the list in settings.js.
import { SETTINGS, ALL, live, set, resetSettings } from './settings.js';
const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
const pct = v => { const p = v * 100; return (p < 10 ? p.toFixed(1).replace(/\.0$/, '') : Math.round(p)) + '%'; };
// the slider for speeds is stretched so 100% sits at two thirds, 1% at the left end and 1000% at the right end
const toX = v => Math.log10(v) * 100, fromX = x => { const v = 10 ** (x / 100); return Math.abs(x) < 5 ? 1 : v >= 10 ? 10 : +(v < .1 ? v.toFixed(3) : v < 1 ? v.toFixed(2) : v.toFixed(1)); };
export function row(s) {
  const r = el('div', 'set set-' + s.kind), t = el('div', 'st'); t.append(el('b', '', s.name)); if (s.what) t.append(el('small', '', s.what)); r.append(t);
  if (s.kind === 'on') { const b = el('button', 'sw'); b.setAttribute('role', 'switch'); b.setAttribute('aria-label', s.name); b.append(el('i')); const show = () => b.setAttribute('aria-checked', !!live[s.key]); b.onclick = () => { set(s.key, !live[s.key]); }; r.append(b); r.show = show; }
  else if (s.kind === 'pick') { const g = el('div', 'chips'); for (const v of s.list) { const b = el('button', '', v); b.onclick = () => set(s.key, v); g.append(b); } r.append(g); r.show = () => { for (const b of g.children) b.setAttribute('aria-pressed', b.textContent === live[s.key]); }; }
  else { const v = el('button', 'val'), i = el('input'); v.title = 'Back to normal'; i.type = 'range'; i.setAttribute('aria-label', s.name); if (s.kind === 'rate') { i.min = -200; i.max = 100; i.step = 1; } else { i.min = s.min; i.max = s.max; i.step = s.step; } i.oninput = () => { set(s.key, s.kind === 'rate' ? fromX(+i.value) : +i.value, true); }; i.onchange = () => set(s.key, live[s.key]); v.onclick = () => set(s.key, s.def); r.append(v, i); r.show = () => { if (document.activeElement !== i || !i.matches(':active')) i.value = s.kind === 'rate' ? toX(live[s.key]) : live[s.key]; v.textContent = s.kind === 'rate' ? pct(live[s.key]) : live[s.key] + s.unit; v.classList.toggle('changed', live[s.key] !== s.def); }; }
  r.dataset.key = s.key; r.show(); return r;
}
export class Panel {
  constructor() { this.cur = 'Him'; const T = $('#stabs'), F = $('#sfind'); for (const n in SETTINGS) { const b = el('button', '', n); b.setAttribute('role', 'tab'); b.onclick = () => { this.cur = n; F.value = ''; this.fill(); }; T.append(b); } F.oninput = () => this.fill(); $('#sclose').onclick = () => this.close(); let sure = 0; $('#sreset').onclick = e => { if (!sure) { sure = 1; e.target.textContent = 'Tap again to reset this tab'; setTimeout(() => { sure = 0; e.target.textContent = 'Reset this tab'; }, 2500); return; } sure = 0; e.target.textContent = 'Reset this tab'; resetSettings(this.cur); }; }
  open(tab) { if (tab) this.cur = tab; $('#settings').hidden = false; this.fill(); }
  close() { $('#settings').hidden = true; }
  fill() { const q = $('#sfind').value.trim().toLowerCase(), L = $('#slist'), list = q ? ALL.filter(s => (s.name + ' ' + s.what).toLowerCase().includes(q)) : SETTINGS[this.cur]; L.replaceChildren(...list.map(row)); L.scrollTop = 0; for (const t of $('#stabs').children) t.setAttribute('aria-selected', !q && t.textContent === this.cur); }
  // a setting changed somewhere: every row that shows it follows
  sync(key) { for (const r of document.querySelectorAll('.set')) if (r.show && (!key || r.dataset.key === key)) r.show(); }
}

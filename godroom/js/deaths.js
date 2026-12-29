// Works out exactly how he died, finds what Zero says about it, keeps the achievements, and logs deaths nobody has found before.
import { BY_SRC, BY_HOW, TIERS, AGAIN, make, TOTAL } from './zero.js';
import { PIT_SRC } from './zero_pit.js';
import { store } from './saves.js';
import { partName } from './vitals.js';
import { segRegion } from './character.js';

const AREA = { head: 'head', chest: 'chest', pelvis: 'belly', UA: 'upper arm', FA: 'forearm', HA: 'hand', TH: 'thigh', SH: 'shin', FT: 'foot' };
const HOW = { brain: 'brain', neck: 'beheaded', blood: 'bled out', heart: 'heart stopped', shock: 'electrocuted', cold: 'frozen', heat: 'burned', organs: 'organs', air: 'no air', age: 'old age', half: 'cut in half', skull: 'head split open' };
const DO = { brain: 'Lights out', neck: 'Off the top', blood: 'All of it', heart: 'Last beat', shock: 'Short circuit', cold: 'Cold storage', heat: 'Well done', organs: 'Rearranged', air: 'No air left', age: 'Full life', half: 'Half and half', skull: 'Open minded' };
const cap = s => s[0].toUpperCase() + s.slice(1);
// words that never belong in something other players will read
const BAD = /(https?:|www\.|\.com|\.gg|@|#\d{4}|\d{5,}|n[i1!]gg|f[a@]gg?|r[e3]tard|k[i1]ke|sp[i1]c\b|ch[i1]nk|tr[a@]nny|c[u\*]nt|f[u\*]ck|sh[i1\*]t|b[i1\*]tch|r[a@]pe|k[i1]ll (your|ur|my)self|kys|su[i1]c[i1]de|p[o0]rn|\bsex|n[a@]zi|h[i1]tler)/i;
export const RULES = 'Keep it under 140 letters. No swearing, no real people, no links or personal info, nothing about race, religion or anyone hurting themselves.';
export const check = t => { t = t.trim(); if (t.length < 6) return 'Make it a little longer.'; if (t.length > 140) return 'That is over 140 letters.'; if (BAD.test(t)) return 'Zero would not say that. Try it without swearing, links or slurs.'; return ''; };

const SRC = { ...BY_SRC, ...PIT_SRC };
export class Deaths {
  constructor(game) { this.g = game; const z = store.data.zero ??= {}; z.used ??= []; z.seen ??= {}; z.total ??= 0; z.queue ??= []; z.lines ??= {}; this.z = z; this.lines = {}; this.db = null; this.connect(); }
  async connect() { try { this.db = window.claude?.use ? await window.claude.use('db') : null; if (!this.db) return; const s = await this.db.collection('lines').limit(500).get(); s.docs.forEach(d => { const v = d.data(); if (v?.line && !check(String(v.line))) this.lines[d.id] = { line: String(v.line), by: String(v.by || 'Someone').slice(0, 24) }; }); this.flush(); } catch (e) { console.info('Shared death log is not available here', e?.message); } }
  // one exact kind of death: how it ended, what did it, where, and what else was going on
  sig(d) { const w = d.why || {}, k = w.seg ? (w.seg.length > 3 && w.seg[2] === '_' ? w.seg.slice(0, 2) : w.seg) : 'chest', src = w.src || 'unknown', odd = (w.conds || []).filter(c => ['burning', 'frozen', 'charged', 'wet'].includes(c) && !({ burning: ['fire', 'lava', 'fire jets'], frozen: ['ice', 'freezer'], charged: ['lightning', 'coils', 'electric floor'], wet: ['water'] }[c].includes(src)))[0]; return { how: d.how, src, area: k, odd: odd || '', id: [d.how, src, k, odd || 'plain'].join('_').replace(/[^a-z0-9_]+/gi, '-').toLowerCase() }; }
  // Zero already knows the usual ones: anything common to the head, chest or belly
  known(s) { return !s.odd && !!SRC[s.src] && ['head', 'chest', 'pelvis'].includes(s.area) || !!this.lines[s.id] || !!this.z.lines[s.id]; }
  title(s) { const o = { burning: ' while on fire', frozen: ' while frozen', charged: ' full of electricity', wet: ' soaking wet' }[s.odd] || ''; return `${DO[s.how] || 'The end'}: ${s.src} to the ${AREA[s.area] || 'body'}${o}`; }
  detail(s) { return `${cap(HOW[s.how] || s.how)}, by ${s.src}, ${AREA[s.area]}`; }
  record(d) {
    const s = this.sig(d), z = this.z, C = this.g.C, n = C.def.deaths; z.total++; const e = z.seen[s.id] ??= { n: 0, title: this.title(s), what: this.detail(s), first: Date.now() }; const fresh = e.n === 0; e.n++; const known = this.known(s), r = { s, fresh, first: !known && fresh, title: e.title, count: e.n, line: this.speak(s, e.n, n, C) };
    z.last = s.id; this.g.lastDeath = r; if (r.first) { e.found = 1; this.log(s, d); } store.save(); return r;
  }
  fill(t, s, same, n) { return t.replaceAll('{n}', n).replaceAll('{same}', same).replaceAll('{name}', this.g.C.def.name).replaceAll('{src}', cap(s.src)).replaceAll('{part}', AREA[s.area] || 'body'); }
  speak(s, same, n, C) {
    const z = this.z, used = new Set(z.used), take = (key, t) => { z.used.push(key); return this.fill(t, s, same, z.total); }, first = (id, L) => { for (let i = 0; i < (L?.length || 0); i++) if (!used.has(id + i)) return [id + i, L[i]]; return null; }; void n; void C;
    const mine = z.lines[s.id] || this.lines[s.id]; if (mine && !used.has('p' + s.id)) return Object.assign(new String(take('p' + s.id, mine.line)), { by: mine.by }); const tier = [...TIERS].reverse().find(t => z.total > t[0]) || TIERS[0], ti = TIERS.indexOf(tier); const L = []; const a = first('s' + s.src, SRC[s.src]), h = first('h' + s.how, BY_HOW[s.how]), t = first('t' + ti + '_', tier[1]), g = same > 1 && first('a', AGAIN); if (g && same > 2) L.push(g); if (a) L.push(a, a); if (h) L.push(h); if (t) L.push(t); if (g) L.push(g);
    if (L.length) return take(...L[Math.floor(Math.random() * L.length)]); for (let j = 0; j < TIERS.length; j++) { const x = first('t' + j + '_', TIERS[j][1]); if (x) return take(...x); } const k = z.gen = ((z.gen ?? Math.floor(Math.random() * TOTAL)) + 137) % TOTAL; return this.fill(make(k), s, same, z.total);
  }
  // a death nobody had a line for. kept here, and in the shared log when there is one
  log(s, d) { const C = this.g.C, w = d.why || {}; this.z.queue.push({ sig: s.id, title: this.title(s), what: this.detail(s), how: s.how, src: s.src, area: s.area, odd: s.odd, age: Math.floor(C.def.age), deaths: C.def.deaths, conds: (w.conds || []).join(', '), evolution: C.ev.list().slice(0, 6).map(x => x.name).join('; '), line: '', by: store.data.options.name || 'Someone', when: new Date().toISOString() }); this.flush(); }
  claim(id, line, by) { const bad = check(line); if (bad) return bad; line = line.trim(); by = (by || '').trim().slice(0, 24); if (by && BAD.test(by)) return 'Pick a different name.'; store.data.options.name = by; this.z.lines[id] = { line, by: by || 'You' }; const q = this.z.queue.find(x => x.sig === id); if (q) { q.line = line; q.by = by || 'Someone'; } else (this.z.queue.push({ ...(this.g.lastDeath ? { sig: id, title: this.g.lastDeath.title } : { sig: id }), line, by: by || 'Someone', when: new Date().toISOString() })); store.save(); this.flush(true); return ''; }
  async flush(now) { if (!this.db || this.busy) return; if (!now) await new Promise(r => setTimeout(r, 25000)); if (this.busy) return; this.busy = 1; try { while (this.z.queue.length) { const q = this.z.queue[0]; const ref = this.db.doc('deaths/' + q.sig), was = await ref.get(); if (!was.exists || q.line) await ref.set({ ...(was.exists ? was.data() : {}), ...q }); if (q.line) await this.db.doc('lines/' + q.sig).set({ line: q.line, by: q.by, when: q.when }); this.z.queue.shift(); store.save(); } } catch (e) { console.info('Could not reach the shared log yet', e?.message); } this.busy = 0; }
  list() { return Object.entries(this.z.seen).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.first - a.first); }
}
export { partName, segRegion };

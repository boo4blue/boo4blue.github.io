// Evolution without an end. Every injury leaves stress behind: what kind, where, and what else was going on. Enough of it changes him there.
// The skin turns into real materials with their own reactions; bones, blood, heart, nerves and muscles adapt too. Nothing here has a last level.
import { live } from './settings.js';
import * as THREE from 'three';
import { V, cl, mix, hash, rnd, pick } from './math.js';
import { STUFF, HARMS, EVOLVE } from './tuning.js';
import { MAP } from './shape.js';
import * as SH from './shape.js';

export const AREAS = Object.keys(MAP), AREA_NAME = { head: 'head', torso: 'body', armL: 'left arm', armR: 'right arm', legL: 'left leg', legR: 'right leg', handL: 'left hand', handR: 'right hand', footL: 'left foot', footR: 'right foot' };
// what each condition pulls the change toward
const COND = { wet: { slime: 1.6, scales: 1.5, coral: 1.6, rubber: 1.3 }, burning: { ember: 2.2, obsidian: 1.7, stone: 1.3 }, frozen: { frostglass: 2.2, fur: 1.9, crystal: 1.3 }, bleeding: { slime: 1.7, silk: 1.4, coral: 1.3 }, falling: { rubber: 1.8, bone: 1.3, stone: 1.2 }, tired: { silk: 1.4, bark: 1.3 }, dark: { chitin: 1.5, storm: 1.4, obsidian: 1.2 }, old: { bark: 1.7, stone: 1.5, horn: 1.2 }, young: { scales: 1.3, rubber: 1.2 }, charged: { storm: 2.4, metal: .5, rubber: 1.8 }, scared: { fur: 1.2, chitin: 1.3, horn: 1.2 }, broken: { bone: 2.0, metal: 1.4, horn: 1.3 }, calm: {} };
export const COND_NAME = { wet: 'soaked', burning: 'on fire', frozen: 'frozen', bleeding: 'bleeding out', falling: 'in the air', tired: 'worn out', dark: 'in the dark', old: 'old', young: 'young', charged: 'full of electricity', scared: 'terrified', broken: 'with broken bones', calm: 'calm' };
// changes under the skin. each does one thing for him, and costs something
const INNER = {
  bones: { name: ['Dense bones', 'Honeycomb bones', 'Iron-laced bones'], for: { blunt: 1, blast: .5 }, good: 'bones break less', bad: 'heavier' },
  shock: { name: ['Spring tendons', 'Shock-soaking joints'], for: { fall: 1.6 }, good: 'falls hurt less', bad: 'a little clumsier' },
  clot: { name: ['Fast clotting', 'Sticky blood', 'Threadweave blood'], for: { cut: .6, pierce: .6, tear: .8, bleed: 1.6 }, good: 'bleeding stops sooner', bad: 'gets tired sooner' },
  blood: { name: ['Extra blood', 'Spare blood sacs'], for: { bleed: 1.1 }, good: 'holds more blood', bad: 'slower heart' },
  heart: { name: ['Second heart', 'Third heart', 'Backup heart'], for: { heart: 1.8, shock: .7 }, good: 'hearts restart by themselves', bad: 'needs more air' },
  nerves: { name: ['Quiet nerves', 'Coated nerves'], for: { pain: 1, shock: .9 }, good: 'feels less pain', bad: 'notices danger later' },
  skull: { name: ['Thick skull', 'Double skull', 'Floating brain case'], for: { brain: 1.8 }, good: 'brain takes less damage', bad: 'heavier head' },
  neck: { name: ['Corded neck', 'Locking neck bones'], for: { neck: 2 }, good: 'very hard to behead', bad: 'turns his head slower' },
  regrow: { name: ['Limb buds', 'Salamander cells'], for: { lost: 1.6, tear: .5 }, good: 'lost parts grow back', bad: 'always hungry, tires sooner' },
  warm: { name: ['Antifreeze blood', 'Slow-burn fat'], for: { cold: 1.2 }, good: 'keeps moving in the cold', bad: 'overheats' },
  cool: { name: ['Heatproof blood', 'Steam vents'], for: { heat: 1.2 }, good: 'burning takes longer to hurt', bad: 'cold hits harder' },
  life: { name: ['Slow aging', 'Long cells'], for: { age: 2 }, good: 'ages slower', bad: 'heals slower' },
  tox: { name: ['Filter liver', 'Bitter blood', 'Poison glands'], for: { poison: 1.7 }, good: 'poison and gas fade faster', bad: 'heals a little slower' },
  lungs: { name: ['Bigger lungs', 'Skin breathing'], for: { air: 1.8, tired: .5 }, good: 'lasts longer without air', bad: 'chest is easier to hit' },
};
const ROMAN = n => { let s = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; } return s; };
const WORDS = { blunt: ['Hammered', 'Battered', 'Pounded'], cut: ['Sliced', 'Thousand-cut', 'Carved'], pierce: ['Bulletborn', 'Pierced', 'Needled'], heat: ['Scorched', 'Kilned', 'Ashborn'], cold: ['Frostbitten', 'Wintered', 'Glacial'], shock: ['Thunderstruck', 'Live-wire', 'Charged'], blast: ['Blastforged', 'Shellshocked', 'Cratered'], tear: ['Torn', 'Ragged', 'Stitched'] };

export const fresh = () => ({ stress: {}, inner: {}, skin: {}, log: [], seed: Math.floor(rnd(1e6)) });
export class Evolution {
  constructor(C) { this.C = C; const d = C.def; if (!d.evo || !d.evo.stress) d.evo = fresh(); this.e = d.evo; this.news = []; this.growths = []; }
  // the switch: off means only his own stats and training count
  get on() { return !this.C.def.evoOff; }
  // how strange the changes may look, 1 to 100. it only changes the looks and which materials he can turn into, never how well they protect him
  get wild() { return this.C.def.wild ?? EVOLVE.wild; } set wild(x) { this.C.def.wild = x; this.show(); }
  mats(g) { const w = this.wild, m = g.mats.filter(x => EVOLVE.odd[x[0]] <= w + 4).slice(-Math.ceil(w / 25 + .5)); return m.length ? m : [[w < 12 ? 'leather' : 'silk', 1]]; }
  need(level) { return EVOLVE.first * EVOLVE.grow ** level; }
  // harm: one of HARMS or an inner word like 'fall', 'bleed', 'brain'. area: one of AREAS. amount about 0..3
  stress(harm, area, amount, conds = ['calm'], death = false) {
    if (!this.on) return; const e = this.e, k = amount * live.evolve * (death ? EVOLVE.deathBoost : .10); if (!(k > 0)) return;
    if (area && HARMS.includes(harm)) { const key = harm + '|' + area, s = e.stress[key] ??= { v: 0, c: {} }; s.v += k; for (const c of conds) s.c[c] = (s.c[c] || 0) + k; const g = e.skin[area], lv = g ? g.level : 0; if (s.v >= this.need(lv)) { s.v -= this.need(lv); const c = Object.entries(s.c).sort((a, b) => b[1] - a[1])[0]?.[0] || 'calm'; s.c = {}; this.change(area, harm, c); } }
    for (const n in INNER) { const w = INNER[n].for[harm]; if (!w) continue; const s = e.inner[n] ??= { v: 0, level: 0 }; s.v += k * w * .8; while (s.v >= this.need(s.level)) { s.v -= this.need(s.level); s.level++; const nm = INNER[n].name[Math.min(INNER[n].name.length - 1, Math.floor((s.level - 1) / 3))]; this.tell(`${nm} ${ROMAN(s.level)}`, `${INNER[n].good}, but ${INNER[n].bad}`); } }
  }
  change(area, harm, cond) {
    const e = this.e, h = HARMS.indexOf(harm), g = e.skin[area], ok = m => EVOLVE.odd[m] <= this.wild + 4, most = Math.ceil(this.wild / 25 + .5), pull = COND[cond] || {}, score = m => { const r = STUFF[m].r[h]; return r >= 1 ? 0 : (1 / r) ** 1.2 * (pull[m] || 1) * (.65 + .7 * hash(e.seed + m.length * 7 + m.charCodeAt(1), AREAS.indexOf(area) * 3 + (g ? Math.floor(g.level) : 0))); };
    if (!g) { const list = Object.keys(STUFF).filter(ok).map(m => [m, score(m)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = list.reduce((a, b) => a + b[1], 0); let r = rnd(sum), m = list[0]?.[0] || 'leather'; for (const [n, s] of list) { r -= s; if (r <= 0) { m = n; break; } } e.skin[area] = { mats: [[m, 1]], level: 1, harm, cond, seed: rnd(40), hue: rnd(-1, 1) }; }
    else { g.level++; const now = this.through(harm, area); if (now > .55 && g.mats.length < most && Math.random() < .75 || Math.random() < .24) { const have = g.mats.map(x => x[0]), list = Object.keys(STUFF).filter(m => !have.includes(m) && ok(m)).map(m => [m, score(m)]).sort((a, b) => b[1] - a[1]), m = list[Math.floor(rnd(Math.min(2.99, list.length)))]; if (m && m[1] > 0) { if (g.mats.length >= most) g.mats.shift(); g.mats.push([m[0], 1]); } } else { const b = g.mats.reduce((a, x) => STUFF[x[0]].r[h] < STUFF[a[0]].r[h] ? x : a); b[1] += .6; } g.harm = harm; g.cond = cond; }
    const n = e.skin[area]; n.name = this.title(area); this.tell(n.name, this.effect(area)); if (!this.C.vit?.dead) this.show(); // after a death the new look comes with the next body
  }
  title(area) { const g = this.e.skin[area], ms = [...this.mats(g)].sort((a, b) => b[1] - a[1]), base = ms.map(m => m[0]).slice(0, 2).join('-'), w = WORDS[g.harm][Math.floor(hash(g.seed, g.level) * 3)]; return `${w} ${base} ${ROMAN(g.level)} (${AREA_NAME[area]})`; }
  effect(area) { const v = HARMS.map(h => [h, this.through(h, area)]), a = v.filter(x => x[1] < .9).sort((x, y) => x[1] - y[1])[0], b = v.filter(x => x[1] > 1.08).sort((x, y) => y[1] - x[1])[0]; const nm = { blunt: 'hits', cut: 'cuts', pierce: 'stabs and bullets', heat: 'fire', cold: 'cold', shock: 'electricity', blast: 'explosions', tear: 'tearing' }; return `${a ? `${Math.round((1 - a[1]) * 100)}% less from ${nm[a[0]]}` : 'tougher skin'}${b ? `, ${Math.round((b[1] - 1) * 100)}% more from ${nm[b[0]]}` : ''}`; }
  tell(name, what) { this.news.push({ name, what }); this.e.log.unshift({ name, what, death: this.C.def.deaths || 0 }); this.e.log.length = Math.min(this.e.log.length, 60); }
  // how much of a kind of harm gets through at this spot
  through(harm, area) { const g = this.e.skin[area], i = HARMS.indexOf(harm); if (!g || i < 0 || !this.on) return 1; const M = this.mats(g), sum = M.reduce((a, m) => a + m[1], 0), r = M.reduce((a, [m, w]) => a + Math.log(STUFF[m].r[i]) * w, 0) / sum, p = Math.log2(1 + g.level) / EVOLVE.power; return Math.exp(r * (r < 0 ? p : Math.min(1.2, p))); }
  inner(n) { return !this.on ? 0 : this.e.inner[n]?.level || 0; }
  // 1 = normal, gets smaller with every level but never reaches 0
  ease(n, each = .16) { return 1 / (1 + this.inner(n) * each); }
  has(area, flag) { const g = this.e.skin[area]; if (!g || !this.on) return 0; const M = this.mats(g), sum = M.reduce((a, m) => a + m[1], 0); return M.reduce((a, [m, w]) => a + (STUFF[m][flag] ? w * (STUFF[m][flag] === true ? 1 : STUFF[m][flag]) : 0), 0) / sum * Math.min(1, .35 + g.level * .2); }
  weight() { let w = 1; if (!this.on) return w; for (const a in this.e.skin) { const g = this.e.skin[a], sum = g.mats.reduce((x, m) => x + m[1], 0); w += g.mats.reduce((x, [m, k]) => x + STUFF[m].w * k, 0) / sum * Math.log2(1 + g.level) * (a === 'torso' ? .9 : .3); } return w + this.inner('bones') * .015 + this.inner('skull') * .006; }
  // paint the materials onto his skin, and grow the bits that stick out
  show() {
    const U = this.C.U, c = new THREE.Color(), c2 = new THREE.Color(), t = new THREE.Color(); AREAS.forEach((a, i) => { const g = this.on && this.e.skin[a]; if (!g) { U.uMA.value[i].w = 0; return; } const M = this.mats(g), W = this.wild / 50, LV = Math.min(g.level, 1 + this.wild / 9), sum = M.reduce((x, m) => x + m[1], 0), top = [...M].sort((x, y) => y[1] - x[1])[0][0]; c.setRGB(0, 0, 0); c2.setRGB(0, 0, 0); const L = [0, 0, 0, 0, 0]; for (const [m, w] of M) { const k = STUFF[m].look, f = w / sum; c.add(t.set(k[0]).multiplyScalar(f)); c2.add(t.set(k[1]).multiplyScalar(f)); [k[3], k[4], k[5], k[6], k[7]].forEach((v, j) => L[j] += v * f); } c.offsetHSL(g.hue * .035 * W ** 2.4, W > 1.3 ? .2 * (W - 1.3) : 0, g.hue * .03); U.uMA.value[i].set(c.r, c.g, c.b, cl((.16 + .19 * LV) * Math.min(1, .35 + W * .7), 0, 1)); U.uMB.value[i].set(c2.r, c2.g, c2.b, STUFF[top].look[2]); U.uMC.value[i].set(L[0] * (.7 + .12 * Math.min(6, LV)) * Math.min(1.7, .35 + W * .65), L[1], L[2], L[3] * Math.max(1, W)); U.uMD.value[i].set(L[4], g.seed, 0, 0); });
    this.grow();
  }
  grow() {
    for (const m of this.growths) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); } this.growths = []; const C = this.C, S = C.sk.S; if (!this.on) return;
    for (const a in this.e.skin) {
      const g = this.e.skin[a], W = this.wild / 50, w = this.mats(g).find(m => STUFF[m[0]].grows); if (!w || W < .56 || g.level < 3 || a.startsWith('hand') || a.startsWith('foot')) continue; const st = STUFF[w[0]], n = Math.min(40, Math.floor((3 + (g.level - 2) * 2.2) * W ** 1.4)), kind = st.grows, base = kind === 'crystal' ? new THREE.CylinderGeometry(.0, 1, 1, 5, 1) : new THREE.ConeGeometry(1, 1, kind === 'twig' ? 5 : 8, 3); base.translate(0, .5, 0); if (kind !== 'crystal') { const p = base.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + y * y * (kind === 'horn' ? .9 : .4)); } } base.computeVertexNormals();
      const mat = new THREE.MeshPhysicalMaterial({ color: st.look[0], roughness: st.look[4], metalness: st.look[5], emissive: st.look[0], emissiveIntensity: st.look[6] * .6 + .04, flatShading: kind === 'crystal' }), by = {};
      for (let i = 0; i < n; i++) { const h1 = hash(g.seed * 10 + i, 1), h2 = hash(g.seed * 10 + i, 2), h3 = hash(g.seed * 10 + i, 3); let p, nn, node; const big = (.06 + .05 * h3) * Math.min(2.2, .7 + g.level * .10) * S * Math.max(.7, W ** 1.2);
        if (a === 'head') { const an = mix(-1.7, 1.7, h1) + Math.PI, el = mix(.25, 1.35, h2), d = kind === 'horn' && i < 2 ? V(i ? .62 : -.62, .78, .25).normalize() : V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)); p = SH.headAt(d, C.B).multiplyScalar(S).add(C.sk.J.head); nn = d; node = 'head'; } else if (a === 'torso') { const y = mix(1.9, 2.95, h1), an = Math.PI + mix(-1.1, 1.1, h2), r = SH.torsoR(y, an * 57.3, C.sk.b) * S; p = V(Math.sin(an) * r, y * S, Math.cos(an) * r); nn = V(Math.sin(an), .35, Math.cos(an)).normalize(); node = y > 2.02 ? 'chest' : 'pelvis'; } else { const l = SH.limbLine(C.sk, a), u = mix(.15, 1.85, h1), an = mix(40, 200, h2), f = l.at(u), r = SH.limbR(l.leg, u, an, C.sk.b) * S; nn = f.F.clone().multiplyScalar(Math.cos(an / 57.3)).addScaledVector(f.O, Math.sin(an / 57.3)); p = f.p.clone().addScaledVector(nn, r); node = (l.leg ? (u > 1 ? 'SH_' : 'TH_') : (u > 1 ? 'FA_' : 'UA_')) + a.at(-1); if (l.leg && !C.wear.bot === false && u < (C.wear.bot?.leg || 0)) continue; if (!l.leg && C.wear.top?.sleeve && u < C.wear.top.sleeve) continue; }
        const o = new THREE.Object3D(); o.position.copy(p).addScaledVector(nn, -.012 * S); o.quaternion.setFromUnitVectors(V(0, 1, 0), nn.clone().add(V(h1 - .5, h2 - .5, h3 - .5).multiplyScalar(.5)).normalize()); const horn = a === 'head' && kind === 'horn' && i < 2; o.scale.set(big * (horn ? .62 : .32), big * (horn ? 3.2 : kind === 'crystal' ? 1.9 : 1.6), big * (horn ? .62 : .32)); o.updateMatrix(); (by[node] ??= []).push(o.matrix); }
      for (const node in by) { const m = new THREE.InstancedMesh(base, mat, by[node].length); by[node].forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = true; m.frustumCulled = false; C.nodes[node].add(m); this.growths.push(m); }
    }
  }
  list() { const o = []; for (const a in this.e.skin) o.push({ name: this.title(a), what: this.effect(a), level: this.e.skin[a].level }); for (const n in this.e.inner) if (this.e.inner[n].level) o.push({ name: `${INNER[n].name[Math.min(INNER[n].name.length - 1, Math.floor((this.e.inner[n].level - 1) / 3))]} ${ROMAN(this.e.inner[n].level)}`, what: `${INNER[n].good}, but ${INNER[n].bad}`, level: this.e.inner[n].level }); return o.sort((a, b) => b.level - a.level); }
}

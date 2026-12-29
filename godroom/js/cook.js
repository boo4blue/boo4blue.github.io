// Cooking on the stove: a pan on the front burner holds up to COOK.max things. When it cooks, the mix becomes a named dish
// (COOK.recipes; anything else gets a made-up name), served on a plate beside the stove. Left alone too long, it burns.
import * as THREE from 'three';
import { V, v3, q4, rnd, cl } from './math.js';
import { COOK as K, MENU } from './tuning.js';
import { THINGS } from './objects.js';

const key = names => [...names].sort().join('+');
const low = s => s.toLowerCase();

export class Cook {
  constructor(g) { this.g = g; }
  stoves() { return this.g.objects.list.filter(o => o.name === 'Stove' && !o.gone); }
  near(p, max = 22) { let best = null; for (const o of this.stoves()) { const q = v3(o.body.translation()), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < max) { max = d; best = o; } } return best; }
  local(s, x, y, z) { return V(x, y, z).applyQuaternion(q4(s.body.rotation())).add(v3(s.body.translation())); }
  front(s, far = .7) { return this.local(s, 0, 0, far); }
  // the pan, its contents and the burner glow, built the first time a stove is used
  pan(s) {
    if (s.pan) return s.pan; const P = { items: [], t: 0, on: 0, done: 0, idle: 0, who: '' };
    P.g = this.g.objects.dress(THINGS.Pan.parts); P.g.position.set(-.15, .9, .13); P.g.rotation.y = -Math.PI / 2; s.group.add(P.g);
    P.food = new THREE.Group(); P.food.position.set(-.15, .915, .13); s.group.add(P.food);
    P.glow = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 6, 20), new THREE.MeshBasicMaterial({ color: '#ff5a1a' })); P.glow.rotation.x = Math.PI / 2; P.glow.position.set(-.15, .897, .13); P.glow.visible = false; s.group.add(P.glow);
    return s.pan = P;
  }
  // what the pan would make right now
  dish(items) {
    const names = items.map(i => i.name), R = K.recipes, all = R[key(names)]; if (all) return { ...all };
    // the biggest recipe inside the mix, with the rest added
    let best = null; for (const k in R) { const need = k.split('+'); if (need.length > 1 && need.length < names.length && need.every(n => names.includes(n)) && (!best || need.length > best.n)) best = { n: need.length, k }; }
    if (best) { const rest = [...names]; for (const n of best.k.split('+')) rest.splice(rest.indexOf(n), 1); return { ...R[best.k], name: `${R[best.k].name} with ${rest.map(low).join(' and ')}` }; }
    if (names.length === 1) return { name: `Cooked ${low(names[0])}`, c: MENU[names[0]]?.c || '#b07a40' };
    return { name: `${names.slice(0, -1).join(', ')} and ${low(names.at(-1))} stir-fry`, c: '#a8783a' };
  }
  // put something in the pan. false = full
  add(s, o, who) {
    const g = this.g, P = this.pan(s), m = g.needs.menu(o); if (!m || P.on || P.items.length >= K.max) return false;
    P.items.push({ name: o.name, meal: o.meal, left: o.left, c: o.parts.find(p => p.m === 'food')?.c || m.c || '#c8a060', poison: o.poison || 0 }); P.idle = 0; P.who = who;
    const mesh = o.meal && o.parts ? this.g.objects.dress(o.parts.filter(p => p.m === 'food')) : THINGS[o.name] ? g.objects.dress(THINGS[o.name].parts) : null;
    if (mesh) { const B = new THREE.Box3().setFromObject(mesh), S = B.getSize(V()); mesh.scale.setScalar(Math.min(1, .085 / Math.max(S.x, S.y, S.z, .01))); mesh.position.set(rnd(-.04, .04), 0, rnd(-.04, .04)); mesh.rotation.y = rnd(6.28); P.food.add(mesh); }
    g.objects.remove(o); const at = this.local(s, -.15, .95, .13); g.sound.thud(at, 1.4, .25); g.sound.hiss(at, .2, 4000, 1, .35); g.fx.puff(at, V(0, .3, 0), .04, 4, .4, '#e8e0d0');
    g.say(`${who} put the ${low(o.name)} in the pan (${P.items.map(i => low(i.name)).join(', ')})`); return true;
  }
  start(s) { const P = this.pan(s); if (!P.items.length || P.on) return; P.on = 1; P.t = 0; P.done = 0; P.what = this.dish(P.items); P.glow.visible = true; this.g.say(`Cooking: ${low(P.what.name)}`); }
  // the dish on a plate, next to the stove
  serve(s, burnt) {
    const g = this.g, P = this.pan(s), d = P.what || this.dish(P.items); let food = 0, water = 0, n = 0, calm = d.calm || 0, poison = 0;
    for (const it of P.items) { const m = it.meal || MENU[it.name]; if (!m) continue; const part = it.left != null ? it.left / m.n : 1; food += Math.max(0, m.food || 0) * part; water += Math.max(0, m.water || 0) * part * .5; n += m.n * part; calm += (m.calm || 0) * part; poison += it.poison || 0; }
    const name = burnt ? `Burnt ${low(d.name)}` : d.name, c = burnt ? '#2a1a12' : d.c, plate = THINGS.Plate.parts[0];
    const blobs = [0, 1, 2].map(i => ({ t: 'ball', s: [.045 - i * .008], p: [(i - 1) * .04 + rnd(-.01, .01), .03 + (i === 1 ? .015 : 0), rnd(-.02, .02)], m: 'food', c: i === 1 || burnt ? c : new THREE.Color(c).lerp(new THREE.Color(P.items[i % P.items.length].c), .35).getStyle() }));
    const o = g.objects.make(name, [...blobs, { ...plate, p: [0, 0, 0] }], this.local(s, .42, .92, .05), q4(s.body.rotation()), { kg: .6 });
    o.meal = { n: Math.round(cl(n, 3, 10)), food: burnt ? food * .4 : food * K.boost, water: burnt ? 0 : water, calm: burnt ? 0 : calm, sick: burnt ? .15 : 0, keep: 1, c, dish: 1, say: burnt ? `He ate the burnt ${low(d.name)}. Bitter` : null };
    o.cooked = 1; o.hot = g.time; if (poison) o.poison = poison; const pa = v3(o.body.translation()); g.sound.tone(pa, .18, 2100, 1900, .25, 'triangle'); g.sound.tone(pa, .1, 3200, 3000, .18, 'sine', .04);
    for (let i = 0; i < 8; i++) g.fx.puff(this.local(s, .42, 1.0, .05), V(rnd(-.1, .1), .5, rnd(-.1, .1)), .05, 4, .9, burnt ? '#333333' : '#f0f0f0');
    g.say(burnt ? `The ${low(d.name)} burnt` : d.say || `${P.who === 'You' ? 'Your' : 'His'} ${low(d.name)} is ready`);
    P.items = []; P.food.clear(); P.on = 0; P.done = 0; P.glow.visible = false; return o;
  }
  tick(dt) {
    const g = this.g, me = g.C ? g.C.rag.pos('pelvis') : null;
    for (const s of this.stoves()) {
      const P = s.pan; if (!P) continue;
      if (!P.on) { if (P.items.length && P.who === 'You' && (P.idle += dt) > K.start) this.start(s); continue; }
      P.t += dt; const at = this.local(s, -.15, .96, .13);
      if (Math.random() < dt * 8) g.fx.puff(at.clone().add(V(rnd(-.04, .04), 0, rnd(-.04, .04))), V(rnd(-.05, .05), .45, rnd(-.05, .05)), .045, 4, .7, P.t > K.time + K.burn * .6 ? '#555555' : '#e8e8e8');
      if (Math.random() < dt * 14) g.sound.hiss(at, rnd(.05, .12), rnd(2800, 6000), 1.5, rnd(.04, .12)); if (Math.random() < dt * 2) g.sound.hiss(at, .08, 900, .7, .5, { type: 'lowpass', attack: .1 });
      for (const m of P.food.children) m.position.y = .004 * Math.sin(g.time * 18 + m.rotation.y * 9);
      if (P.t < K.time) continue;
      const here = me && Math.hypot(me.x - at.x, me.z - at.z) < K.near;
      if (here || P.who === 'You') this.serve(s); else if (P.t > K.time + K.burn) this.serve(s, true);
    }
    this.yours(dt);
  }
  // you: hold food over the stove to put it in the pan
  yours(dt) {
    const g = this.g, o = g.grab.obj, m = o && !g.grab.isHim && g.needs.menu(o); if (!m || o.empty || o.meal?.dish) { this.held = 0; return; }
    const q = v3(o.body.worldCom()), s = this.near(q, .8); if (!s || q.y < .8 || q.y > 1.6) { this.held = 0; return; }
    this.held = (this.held || 0) + dt; if (this.held < K.you) return; this.held = 0; g.grab.end(); if (!this.add(s, o, 'You')) g.say('The pan is full');
  }
  // the best thing he can make from what is in the fridge (and what he holds): most ingredients, then most filling
  plan(have) {
    let best = null;
    for (const k in K.recipes) { const need = k.split('+'), pool = [...have]; if (!need.every(n => { const i = pool.indexOf(n); if (i < 0) return false; pool.splice(i, 1); return true; })) continue; const fill = need.reduce((a, n) => a + Math.max(0, MENU[n]?.food || 0), 0); const w = need.length * .6 + fill + rnd(0, .3); if (fill > .1 && (!best || w > best.w)) best = { w, need, k }; }
    return best;
  }
}

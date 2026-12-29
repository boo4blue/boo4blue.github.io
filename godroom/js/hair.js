// All his hair works the same way: scalp, eyebrows, beard, mustache and sideburns. Every little lock has its own length,
// grows by the day, and can be cut, ripped out by the root, singed or burned off.
import { live } from './settings.js';
import * as THREE from 'three';
import { cuttable } from './cut.js';
import { V, cl, mix, ss, hash, rnd } from './math.js';
import { HAIR } from './tuning.js';
import { headAt, faceZ } from './shape.js';

const deg = 57.29578, hairline = az => az < 62 ? 46 : az < 100 ? mix(46, 6, ss(62, 92, az)) : mix(6, -32, ss(100, 150, az)), beardTop = az => az < 24 ? -45 : az < 60 ? mix(-42, -27, (az - 24) / 36) : mix(-27, -14, cl((az - 60) / 40, 0, 1));
// presets. len in head units (1 = about half a head), lift 0 lies flat .. 1 stands up
export const STYLES = {
  scalp: { None: null, Buzz: { len: .05, lift: .9 }, Messy: { len: .34, lift: .52, wild: .55, fringe: .5 }, Spiky: { len: .42, lift: 1, wild: .25, clump: 1 }, 'Side part': { len: .36, lift: .22, side: 1 }, 'Slicked back': { len: .46, lift: .22, back: 1 }, Curly: { len: .40, lift: .75, curl: 1, wild: .4 }, Afro: { len: .55, lift: 1, curl: 1, wild: .5 }, Long: { len: 1.25, lift: .20, wild: .12 }, Mohawk: { len: .62, lift: 1, wild: .12, only: (x, az, el) => Math.abs(x) < .16 }, 'Top knot': { len: .30, lift: .1, knot: 1 } },
  beard: { None: null, Stubble: { len: .018, lift: .8 }, Short: { len: .10, lift: .5, wild: .3 }, Full: { len: .26, lift: .45, wild: .3 }, Long: { len: .70, lift: .3, wild: .15 }, Goatee: { len: .24, lift: .35, wild: .15, only: (x, az) => az < 27 }, 'Chin strap': { len: .07, lift: .5, only: (x, az, el) => el < beardTop(az) - 13 && el > beardTop(az) - 36 }, Viking: { len: .95, lift: .25, wild: .1, braid: 1 } },
  mustache: { None: null, Thin: { len: .055, lift: .2, only: (x, az, el, y) => y < -.365 }, Thick: { len: .13, lift: .35, wild: .15 }, Handlebar: { len: .30, lift: .15, bar: 1 }, Walrus: { len: .22, lift: .35, droop: 1 } },
  sideburns: { None: null, Short: { len: .10, lift: .2, only: (x, az, el) => el > -2 }, Long: { len: .13, lift: .2 }, 'Mutton chops': { len: .26, lift: .6, wild: .3 } },
  brows: { None: null, Thin: { len: .075, lift: .2, only: (x, az, el, y, v) => Math.abs(v) < .45 }, Normal: { len: .095, lift: .25 }, Bushy: { len: .15, lift: .6, wild: .5 } },
};
export const REGIONS = ['scalp', 'beard', 'mustache', 'sideburns', 'brows'];
const RINGS = 6, SIDES = 3, VC = RINGS * SIDES;

export class Hair {
  constructor(sk, B, look, U) {
    this.sk = sk; this.B = B; this.U = U; this.S = sk.S; this.C = []; this.look = look; this.color = new THREE.Color(look.hairColor); this.grey = 0; this.dirty = true;
    this.plant(); const n = this.C.length, g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * VC * 3); this.nor = new Float32Array(n * VC * 3); this.col = new Float32Array(n * VC * 3); this.sway = new Float32Array(n * VC); const br = new Float32Array(n * VC); for (const c of this.C) if (c.region === 'brows') br.fill(1 + c.u, c.i * VC, c.i * VC + VC); g.setAttribute('aB', new THREE.BufferAttribute(br, 1)); this.uBrow = { value: new THREE.Vector2() };
    const ix = []; for (let c = 0; c < n; c++) for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) { const a = c * VC + i * SIDES + j, b = c * VC + i * SIDES + (j + 1) % SIDES; ix.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
    for (const [k, a, s] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aS', this.sway, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    this.uSway = { value: V() }; const m = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uSway = this.uSway; s.uniforms.uBrow = this.uBrow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS,aB;uniform vec3 uSway;uniform vec2 uBrow;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=uSway*aS;if(aB>.5)transformed.y+=uBrow.x+uBrow.y*(1.45-aB);'); };
    m.customProgramCacheKey = () => 'hair'; cuttable(m); this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.build();
  }
  root(region, x, y, z) { const d = V(x, y, z).normalize(), p = headAt(d, this.B), e = .02, u = V(0, 1, 0); if (Math.abs(d.y) > .9) u.set(1, 0, 0); const a = V().crossVectors(u, d).normalize(), b = V().crossVectors(d, a), n = headAt(d.clone().addScaledVector(a, e).normalize(), this.B).sub(headAt(d.clone().addScaledVector(a, -e).normalize(), this.B)).cross(headAt(d.clone().addScaledVector(b, e).normalize(), this.B).sub(headAt(d.clone().addScaledVector(b, -e).normalize(), this.B))).normalize(); if (n.dot(d) < 0) n.negate(); return { region, p, n, i: this.C.length, len: 0, singe: 0, fire: 0, alive: 1, gone: 0, r: hash(this.C.length, 3), r2: hash(this.C.length, 5), r3: hash(this.C.length, 8) }; }
  plant() {
    const N = 2300; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, a = i * 2.39996 + hash(i, 1) * .5, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r, q = headAt(V(x, y, z), this.B), l = q.length(), el = Math.asin(q.y / l) * deg, az = Math.atan2(Math.abs(q.x), q.z) * deg, j = (hash(i, 2) - .5) * 7; if (el > hairline(az) + j) this.C.push(Object.assign(this.root('scalp', x, y, z), { az, el })); }
    for (let i = 0; i < 3400; i++) { const y = 1 - 2 * (i + .5) / 3400, a = i * 2.39996 + 1, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r, q = headAt(V(x, y, z), this.B), l = q.length(), el = Math.asin(q.y / l) * deg, az = Math.atan2(Math.abs(q.x), q.z) * deg, j = (hash(i, 4) - .5) * 4; if (el < beardTop(az) + j && el > -72 && az < 104) this.C.push(Object.assign(this.root('beard', x, y, z), { az, el })); else if (az > 67 && az < 95 && el > -15 && el < hairline(az)) this.C.push(Object.assign(this.root('sideburns', x, y, z), { az, el })); }
    for (let i = 0; i < 130; i++) { const x = (hash(i, 6) * 2 - 1) * .25, y = mix(-.405, -.300, hash(i, 7)) - .05 * x * x / .06; const z = faceZ(x, y, this.B); this.C.push(Object.assign(this.root('mustache', x, y, z), { az: Math.abs(x) * 60, el: y })); }
    for (const d of [-1, 1]) for (let i = 0; i < 70; i++) { const u = (i + hash(i, 9)) / 70, v = (hash(i, 11) * 2 - 1), x = d * mix(.13, .56, u), y = .455 + .085 * Math.sin(Math.PI * mix(.12, .86, u)) + v * .034 * (1 - .55 * u); this.C.push(Object.assign(this.root('brows', x, y, faceZ(x, y, this.B)), { az: 0, el: v, u, d })); }
    for (const r of REGIONS) this.style(r, this.look[r] || 'None', true);
  }
  // give one area a preset cut
  style(region, name, quiet) { const st = STYLES[region][name]; this.look[region] = name; for (const c of this.C) if (c.region === region) { const on = st && (!st.only || st.only(c.p.x, c.az, c.el, c.p.y, c.el)); c.st = st || STYLES[region][region === 'scalp' ? 'Messy' : region === 'beard' ? 'Full' : region === 'mustache' ? 'Thick' : region === 'brows' ? 'Normal' : 'Long']; c.len = on ? st.len * (.72 + .5 * c.r) * this.S : 0; c.alive = 1; c.singe = 0; c.fire = 0; } this.dirty = true; if (!quiet) this.build(); }

  // the line one lock follows, in head units, at t from 0 to 1
  path(c) {
    const L = c.len / this.S, s = c.st, p = c.p, n = c.n, down = V(0, -1, 0), flow = V(), P = [], w = s.wild || 0, sg = c.singe, r1 = c.r - .5, r2 = c.r2 - .5, r3 = c.r3 - .5; let lift = s.lift, grav = .55, curl = s.curl || 0;
    if (c.region === 'scalp') { if (s.back) flow.set(0, .25, -1); else if (s.side) flow.set(p.x > -.25 ? 1 : -1, .1, .25); else if (s.knot) flow.set(0, 1, -.6).sub(p.clone().multiplyScalar(.6)); else { flow.set(p.x * 1.1, -.35, p.z * .9); if (p.z > .15 && s.fringe) flow.set(p.x * .7 + r1 * .8, -.2, 1).multiplyScalar(1); } grav = s.lift > .85 ? .10 : .85; }
    else if (c.region === 'beard') { flow.set(p.x * .25, -1, .25); grav = 1; if (s.braid) flow.x = -p.x * .8; }
    else if (c.region === 'mustache') { const d = p.x < 0 ? -1 : 1; flow.set(d * (s.bar ? 1 : s.droop ? .55 : .8), s.bar ? -.35 : -.9, .15); grav = s.bar ? -1.6 : .4; }
    else if (c.region === 'sideburns') { flow.set(p.x * .25, -1, .1); grav = .5; }
    else { flow.set(c.d * 1, .55 - 1.1 * c.u - c.el * .35, 0); grav = 0; }
    flow.addScaledVector(n, -flow.dot(n)).normalize(); const d0 = flow.multiplyScalar(1 - lift).addScaledVector(n, lift + .10).add(V(r1, r2, r3).multiplyScalar(w * 1.3 + sg * 1.2)).normalize(), q = V(); if (s.clump && c.region === 'scalp') { const g = V(Math.round(p.x * 3.2) / 3.2, Math.round(p.y * 3.2) / 3.2, Math.round(p.z * 3.2) / 3.2).normalize(); d0.lerp(g, .55).normalize(); }
    const side = V().crossVectors(d0, n.clone().add(V(.1, .2, .3))).normalize(), up = V().crossVectors(side, d0);
    for (let i = 0; i < RINGS; i++) { const t = i / (RINGS - 1), l = L * t; q.copy(p).addScaledVector(d0, l).addScaledVector(down, grav * l * l * .85); if (s.bar && t > .4) q.y += (t - .4) ** 2 * L * 1.1; if (curl || sg) { const a = t * (7 + 5 * c.r) + c.r2 * 6, k = (curl * .045 + sg * .03) * Math.min(1, t * 3); q.addScaledVector(side, Math.cos(a) * k).addScaledVector(up, Math.sin(a) * k); } if (s.braid && l > .3) { q.x *= mix(1, .35, ss(.3, .55, l)); } if (s.knot) { const k = ss(.5, 1, t); q.lerp(V(r1 * .16, .98 + r2 * .14, -.12 + r3 * .16), k * .9); }
      // never through the head or the shoulders
      const e = Math.sqrt((q.x / .90) ** 2 + (q.y / .89) ** 2 + (q.z / .86) ** 2); if (e < 1.012 && q.z < .80) q.multiplyScalar(1.012 / Math.max(.2, e)); if (q.y < -.92) { const h = Math.hypot(q.x, q.z), m = .50 + .05 * c.r + (-.92 - q.y) * .5; if (h < m && c.region === 'scalp') { q.x *= m / Math.max(.05, h); q.z *= m / Math.max(.05, h); } }
      P.push(q.clone()); }
    return P;
  }
  build() {
    this.dirty = false; const { pos, nor, col, sway } = this, O = this.sk.J.head, S = this.S, base = this.color, tip = base.clone().lerp(new THREE.Color('#ffffff'), .16), gc = new THREE.Color('#c9cbd2'), T0 = V(), A = V(), B = V(), cover = { scalp: 0, beard: 0, mustache: 0, sideburns: 0 }, count = { scalp: 1, beard: 1, mustache: 1, sideburns: 1 };
    for (const c of this.C) {
      const o = c.i * VC; if (cover[c.region] !== undefined) { count[c.region]++; if (c.alive && c.len > HAIR.stubble * .25) cover[c.region] += 1; }
      if (!c.alive || c.len < HAIR.stubble) { for (let k = 0; k < VC * 3; k++) pos[o * 3 + k] = [O.x, O.y, O.z][k % 3]; for (let k = 0; k < VC; k++) sway[o + k] = 0; continue; }
      const P = this.path(c), wide = (c.region === 'brows' ? .0125 : c.region === 'scalp' ? (c.st.clump ? .040 : .030) : c.region === 'beard' ? .021 : .014) * (.8 + .5 * c.r) * Math.min(1, .45 + c.len / S * 3), g = this.grey > c.r2 * .9 + .05 ? 1 : 0, sh = .72 + .5 * c.r3;
      for (let i = 0; i < RINGS; i++) {
        const t = i / (RINGS - 1), a = P[Math.max(0, i - 1)], b = P[Math.min(RINGS - 1, i + 1)]; T0.copy(b).sub(a).normalize(); A.copy(c.n).addScaledVector(T0, -c.n.dot(T0)); if (A.lengthSq() < 1e-5) A.set(1, 0, 0); A.normalize(); B.crossVectors(T0, A); const sing = c.singe * ss(.35, .9, t), w = wide * (1 - .82 * t ** 1.6 * (1 - sing)) * (i === RINGS - 1 && !sing ? .35 : 1);
        for (let j = 0; j < SIDES; j++) { const an = j / SIDES * 6.28318, k = (o + i * SIDES + j) * 3, x = Math.cos(an), y = Math.sin(an); const nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y; pos[k] = (P[i].x + nx * w * .62) * S + O.x; pos[k + 1] = (P[i].y + ny * w * .62) * S + O.y; pos[k + 2] = (P[i].z + nz * w) * S + O.z; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
          let r = mix(base.r, tip.r, t) * sh, gr = mix(base.g, tip.g, t) * sh, bl = mix(base.b, tip.b, t) * sh; if (g) { r = gc.r * sh; gr = gc.g * sh; bl = gc.b * sh; } r *= .62 + .38 * t; gr *= .62 + .38 * t; bl *= .62 + .38 * t; const z = c.singe * ss(.1, .75, t); r = mix(r, mix(.16, .02, ss(.6, 1, t)), z); gr = mix(gr, mix(.075, .016, ss(.6, 1, t)), z); bl = mix(bl, mix(.03, .014, ss(.6, 1, t)), z); if (c.fire > 0) { r += 1.6 * ss(.55, 1, t); gr += .5 * ss(.6, 1, t); } col[k] = r; col[k + 1] = gr; col[k + 2] = bl; sway[k / 3] = t * t * c.len / S * HAIR.swing * (c.region === 'brows' ? 0 : 1); }
      }
    }
    const a = this.mesh.geometry.attributes; a.position.needsUpdate = a.normal.needsUpdate = a.color.needsUpdate = a.aS.needsUpdate = true; this.U.uStub.value.set(cover.scalp / count.scalp * .95, Math.min(1, cover.beard / count.beard), cover.mustache / count.mustache, cover.sideburns / count.sideburns); this.U.uHairC.value.copy(this.grey > .6 ? gc : base).multiplyScalar(.55);
  }
  mid(c, t) { const P = this.path(c), k = t * (RINGS - 1), i = Math.min(RINGS - 2, Math.floor(k)); return P[i].clone().lerp(P[i + 1], k - i).multiplyScalar(this.S).add(this.sk.J.head); }
  near(p, r, fn) { let n = 0; for (const c of this.C) { if (!c.alive || c.len < HAIR.stubble) continue; if (c.p.clone().multiplyScalar(this.S).add(this.sk.J.head).distanceTo(p) > r + c.len) continue; const P = this.path(c); for (let i = 0; i < RINGS; i++) { if (P[i].multiplyScalar(this.S).add(this.sk.J.head).distanceTo(p) < r) { fn(c, i / (RINGS - 1)); n++; break; } } } if (n) this.dirty = true; return n; }
  // p is a point in the resting pose. returns the locks that came off as [resting position, length]
  cut(p, r) { const off = []; this.near(p, r, (c, t) => { const keep = Math.max(.06, t); off.push([this.mid(c, .8), c.len * (1 - keep)]); c.len *= keep; if (t > .3) c.singe *= .3; }); return off; }
  shave(p, r) { const off = []; this.near(p, r, c => { off.push([this.mid(c, .5), c.len]); c.len = HAIR.stubble * .5; }); return off; }
  rip(p, r) { const off = []; this.near(p, r, c => { off.push([this.mid(c, .5), c.len]); c.alive = 0; c.gone = 0; c.len = 0; c.singe = 0; }); return off; }
  heat(p, r, dt, resist = 0) { let lit = 0; this.near(p, r, c => { if (Math.random() < dt * 9 * (1 - resist)) { c.singe = Math.min(1, c.singe + .4); if (c.singe > HAIR.singe) { c.fire = Math.max(c.fire, .6 + c.len * 6); lit++; } } }); return lit; }
  get burning() { return this.fireN || 0; }
  // fire runs across it; time grows it back
  tick(dt, days, rate, wind) {
    let f = 0; const lit = []; for (const c of this.C) if (c.fire > 0) { f++; c.fire -= dt; c.singe = Math.min(1, c.singe + dt * 3); c.len -= dt * HAIR.burnRate * (.03 + c.len * .8); if (c.len < HAIR.stubble) { c.len = 0; c.fire = 0; } else lit.push(c); this.dirty = true; }
    if (lit.length) for (let k = 0; k < Math.min(60, lit.length * HAIR.spread); k++) { const c = this.C[Math.floor(Math.random() * this.C.length)], b = lit[Math.floor(Math.random() * lit.length)]; if (c.fire <= 0 && c.alive && c.len > HAIR.stubble && c.p.distanceTo(b.p) < .17 + c.len / this.S * .3 && Math.random() < dt * 22) { c.fire = .4 + c.len * 5; } }
    this.fireN = f; days *= live.hairGrows ? live.hair : 0; if (days > 0) { let big = 0; for (const c of this.C) { if (!c.alive) { c.gone += days * rate; if (c.gone > HAIR.ripBack) { c.alive = 1; c.len = 0; } continue; } const max = HAIR.max[c.region] * (.6 + .5 * c.r), g = HAIR.day[c.region] * days * rate; if (c.len < max) { const was = c.len; c.len = Math.min(max, c.len + g); big = Math.max(big, (c.len - (c.shown ?? was)) / Math.max(.01, c.len)); } } if (big > .06) { this.dirty = true; for (const c of this.C) c.shown = c.len; } }
    if (this.dirty) this.build();
  }
  save() { return { len: this.C.map(c => c.alive ? Math.round(c.len / this.S * 500) : -1), singe: this.C.reduce((o, c) => (c.singe > .1 && (o[c.i] = +c.singe.toFixed(1)), o), {}) }; }
  load(d) { if (!d || d.len.length !== this.C.length) return; this.C.forEach((c, i) => { c.alive = d.len[i] < 0 ? 0 : 1; c.len = Math.max(0, d.len[i]) / 500 * this.S; c.singe = d.singe[i] || 0; }); this.build(); }
}

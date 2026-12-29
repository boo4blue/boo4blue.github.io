// Machines that grind, crush, saw and swing.
import * as THREE from 'three';
import { V, cl, ss, rnd, axisQ, quat, v3, hash } from './math.js';
import { PIT } from './tuning.js';
import { join, mesh } from './place.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), box = (...a) => new THREE.BoxGeometry(...a), cyl = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n);
// a toothed blade lying flat, r across
const blade = (r, teeth = 22, t = .05) => { const L = [[cyl(r * .93, t, 40)], [cyl(r * .20, t * 2.4, 16)]]; for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.28318; L.push([box(r * .17, t * .8, r * .13), Math.cos(a) * r * .94, 0, Math.sin(a) * r * .94, 0, -a + .55, 0]); } return join(L); };

const grinder = ({ P, M, D }, x, z) => {
  const y = 2.2, dx = .53, L = 2.4, roll = s => { const G = [[cyl(.44, L, 22), 0, 0, 0, Math.PI / 2]]; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const a = (j + (i % 2) * .5) / 9 * 6.28318; G.push([box(.17, .20, .15), Math.cos(a) * .50, Math.sin(a) * .50, (i - 4) * .265, 0, 0, a + s * .5]); } return P.mover('grinder', mesh(join(G), M.steel), [D.cylinder(L / 2, .47).setRotation(quat(Math.PI / 2, 0, 0))], V(x + s * dx, y, z), { hard: 1.1, friction: 1 }); }, A = roll(-1), B = roll(1);
  for (const s of [-1, 1]) { P.box(x, 2.5, z + s * 1.37, 2.9, 2.0, .22, M.iron); P.box(x + s * 1.32, 2.6, z, .22, 1.8, 2.6, M.iron); P.box(x + s * 1.86, 4.05, z, 1.55, .14, 3.4, M.rust, { rot: [0, 0, s * .82] }); P.box(x, 4.05, z + s * 1.92, 4.2, .14, 1.55, M.rust, { rot: [-s * .82, 0, 0] }); for (const q of [-1, 1]) P.box(x + s * 1.35, .8, z + q * 1.35, .26, 1.6, .26, M.iron); }
  P.box(x, .55, z + .1, 2.1, .12, 3.4, M.rust, { rot: [.28, 0, 0] }); P.box(x, 1.45, z - 1.55, .5, .5, .4, M.hazard);
  // the belt that carries things up to it
  const a = V(x + 11.4, .35, z), b = V(x + 2.35, 5.05, z), d = b.clone().sub(a), len = d.length(), tilt = Math.atan2(d.y, d.x), m = a.clone().lerp(b, .5), dir = d.clone().normalize(); P.box(m.x, m.y - .1, z, len, .2, 1.7, M.dark, { rot: [0, 0, tilt], surface: 'belt' }); for (const s of [-1, 1]) P.box(m.x, m.y + .12, z + s * .95, len, .5, .1, M.hazard, { rot: [0, 0, tilt] }); for (const k of [.3, .62, .92]) { const p = a.clone().lerp(b, k); P.box(p.x, p.y / 2 - .1, z, .3, p.y - .2, 1.5, M.iron); }
  const slats = P.live(new THREE.InstancedMesh(box(.07, .05, 1.6), M.rust, 26)), O = new THREE.Object3D(); slats.frustumCulled = false; slats.receiveShadow = true; O.rotation.z = tilt;
  return { name: 'Grinder', what: 'A belt feeds him to two toothed rollers', src: 'grinder', view: [2.5, 7], reach: 16, zone: [12, 1.5], side: 1, u: 0, put: p => p.pose(V(x + 8.5, 3.0, z), -Math.PI / 2, V(-1, 0, 0), -1.2),
    always(p) { slats.count = 26; for (let i = 0; i < 26; i++) { const k = ((i + this.u * 1.9 / (len / 26)) % 26) / 26; O.position.copy(a).lerp(b, k); O.position.y += .03; O.updateMatrix(); slats.setMatrixAt(i, O.matrix); } slats.instanceMatrix.needsUpdate = true; void p; },
    step(p, dt) {
      const w = this.u * 2.7; A.go(null, axisQ(Z, -w)); B.go(null, axisQ(Z, w)); if (!this.near) return;
      p.each((b2, q, n, s) => {
        const r = q.clone().sub(a), k = r.dot(dir) / len; if (k > 0 && k < 1.02 && Math.abs(q.z - z) < 1 && q.y - (a.y + d.y * k) < .75 && q.y > a.y + d.y * k - .1) { const v = v3(b2.linvel()), t = v.dot(dir); b2.setLinvel(v.addScaledVector(dir, (1.9 - t) * Math.min(1, dt * 34)), true); }
        const ax = Math.abs(q.x - x); if (Math.abs(q.z - z) > 1.3 || ax > 1.25 || q.y > 4 || q.y < 1.35) { if (s?.ghost && q.y < 1.35) p.solid(s, 1); return; }
        const v = v3(b2.linvel()), nip = q.y < 3.05 && ax < .55, T = V((x - q.x) * 3.2, -PIT.grind.pull * (nip ? 1 : 1.6), v.z * .5); b2.setLinvel(v.lerp(T, Math.min(1, dt * (nip ? 26 : 5))), true); if (!nip || !s) return; if (!s.ghost) p.solid(s, 0); s.ground = (s.ground || 0) + dt; if (!s.on) { if (Math.random() < dt * 16) { p.g.fx.blood(q, Y, 6, 1.6); p.g.fx.chunks(q, 1); } return; } if (p.t - (s.bite || 0) < .085) return; s.bite = p.t;
        const at = q.clone().add(V(rnd(-.12, .12), -.1, rnd(-.12, .12))); p.g.hurt.blunt(n, at, PIT.grind.bite * rnd(.8, 1.25), { m: 220, hard: 1.1, area: .2, src: 'grinder', dir: V(0, -1, 0) }); p.mangle(n, at, .8); p.g.fx.chunks(at, 3); if (Math.random() < .4) p.g.sound.tear(at); if (s.kind.length === 2 && s.ground > PIT.grind.limb) { s.ground = 0; p.g.hurt.lose(n, { u: n[0] === 'T' || n[0] === 'U' ? .3 : 1.3, rest: s.a }, at, 'grinder', 'tear'); } else if (s.kind === 'head' && s.ground > .5) { p.g.hurt.crush('head', X, .4, at, 'grinder'); p.g.C.vit.harmBrain(1.5, p.why('grinder', 'head', 'tear')); } else if (s.kind !== 'head' && s.ground > PIT.grind.core) { s.ground = .4; p.g.hurt.tearOpen(n, 3, at, V(0, 1, 0), 'grinder'); if (!s.halved) { s.halved = 1; p.g.hurt.split(n, q, V(rnd(-1, 1), rnd(-.4, .4), rnd(-1, 1)), 'grinder', 'tear'); } else p.g.hurt.crush(n, X, .4, at, 'grinder'); }
      });
      if (p.sound('grind', .13)) { p.g.sound.tone(V(x, y, z), .16, rnd(52, 66), 44, .15, 'sawtooth'); p.g.sound.hiss(V(x, y, z), .10, 700, 2, .14); }
    } };
};

const press = ({ P, M, D }, x, z) => {
  const top = PIT.press.high, S = 3.1; P.box(x, .2, z, S + .5, .4, S + .5, M.iron, { surface: 'floor' }); P.look(box(S + .1, .03, S + .1), M.hazard.clone(), x, .41, z); for (const s of [-1, 1]) P.box(x + s * 2.15, 3.1, z, .5, 6.2, .9, M.iron); P.box(x, 6.2, z, 5, .7, 1.3, M.iron);
  const g = [[box(S, .9, S), 0, .45, 0], [box(S + .12, .14, S + .12), 0, .82, 0]]; for (let i = 0; i < 25; i++) g.push([cone(.17, .16, 4), (i % 5 - 2) * .58, -.06, (Math.floor(i / 5) - 2) * .58, Math.PI, .78]); g.push([cyl(.32, 3, 18), 0, 2.3, 0]); const A = P.mover('press', mesh(join(g), M.steel), [D.cuboid(S / 2, .45, S / 2).setTranslation(0, .45, 0)], V(x, top, z), { hard: 1.12 }), low = .62;
  return { name: 'Press', what: 'Forty tonnes, four seconds apart', src: 'press', view: [.7, 7], u: 0, put(p) { this.u = .25; p.pose(V(x, 1.45, z), 0); p.stay(2.2); },
    step(p, dt) {
      const C = PIT.press, T = C.up + C.drop + C.hold + C.rise, t = this.u % T; let y = top, st = 0; if (t > C.up) { const a = t - C.up; if (a < C.drop) { const k = (a / C.drop) ** 2; y = top + (low - top) * k; st = 1; } else if (a < C.drop + C.hold) { y = low; st = 2; } else { y = low + (top - low) * ss(0, 1, (a - C.drop - C.hold) / C.rise); st = 3; } } A.go(V(x, y, z)); if (st === 2 && this.st !== 2) { p.g.sound.boom(V(x, 1, z)); if (this.near) p.g.shake(.7); } this.st = st;
      A.solid(st === 0 || y > 1.55 || st === 3 && y > 1.8); if (st !== 1 && st !== 2 && !(st === 3 && y < 1.2) || !this.near) return;
      p.each((b, q, n, s) => { if (Math.abs(q.x - x) > S / 2 + .05 || Math.abs(q.z - z) > S / 2 + .05 || q.y > y + .95) return; const v = b.linvel(); if (q.y > y - .05) b.setLinvel({ x: v.x * .5, y: Math.min(v.y, -3), z: v.z * .5 }, true); if (s?.on && y < 1.4 && this.u - (s.press ?? -9) > 1.5) { s.press = this.u; const at = q.clone().add(V(0, .08, 0)); p.g.hurt.blunt(n, at, C.hit * (s.kind.length === 2 ? .8 : 1), { m: 400, hard: 1.12, area: .30, src: 'press', dir: V(0, 1, 0), flat: s.kind.length === 2 ? .42 : .34 }); p.mangle(n, at, .6); p.g.fx.blood(at, V(rnd(-1, 1), .1, rnd(-1, 1)), 24, 5); } }); void dt;
    } };
};

const saws = ({ P, M }, x, z) => {
  const B = [-2.6, 0, 2.6].map((o, i) => { P.box(x, .012, z + o, 9, .025, .34, M.dark, { ghost: 1, flat: 1 }); P.look(box(9, .05, .09), M.rust, x, .02, z + o + .2); P.look(box(9, .05, .09), M.rust, x, .02, z + o - .2); return { m: P.mover('saw', mesh(blade(.98).rotateX(Math.PI / 2), M.bright), [], V(x, .38, z + o)), z: z + o, k: i * 2.1 + .5, v: 1 + i * .23 }; });
  return { name: 'Saw run', what: 'Three blades sliding through the floor', src: 'saw blade', view: [.5, 7], u: 0, put: p => { p.pose(V(x + 1.8, .55, z + .3), 0, V(), Math.PI / 2); p.stay(2.5); },
    step(p, dt) { for (const b of B) { const a = this.u * PIT.sawRun.speed * b.v + b.k, px = x + Math.sin(a) * 3.7; b.m.go(V(px, .38, b.z), axisQ(Z, -this.u * PIT.sawRun.spin)); if (this.near) p.slice({ c: V(px, .38, b.z), n: Z, r: .98, src: 'saw blade', dt, spin: 1, push: V(Math.cos(a) * 3, 1, 0) }); if (this.near && p.sound('saw' + b.k, .16)) p.g.sound.hiss(V(px, .4, b.z), .07, 3100, 6, .18); } } };
};

const hammers = ({ P, M, D }, x, z) => {
  const top = 5.4, L = 3.95; P.box(x, top + .25, z, 9.4, .4, .5, M.iron); for (const s of [-1, 1]) for (const q of [-1, 1]) P.box(x + s * 4.5, top / 2, z + q * .9, .34, top + .6, .34, M.iron, { rot: [q * .16, 0, 0] });
  const G = () => join([[cyl(.09, L, 10), 0, -L / 2, 0], [box(1.0, .85, 1.45), 0, -L, 0], [box(1.08, .2, 1.5), 0, -L + .3, 0], [box(1.08, .2, 1.5), 0, -L - .3, 0]]), B = [-2.9, 0, 2.9].map((o, i) => ({ k: i * 1.9, m: P.mover('swinging hammer', mesh(G(), M.red), [D.cuboid(.5, .43, .73).setTranslation(0, -L, 0)], V(x + o, top, z), { hard: 1.45 }) }));
  return { name: 'Hammers', what: 'Three of them, never in step', src: 'swinging hammer', view: [1.0, 7.5], u: 0, put: p => { p.pose(V(x, .93, z), 0); p.stay(2); }, step(p) { for (const b of B) { const a = PIT.hammer.swing * Math.PI / 180 * Math.sin(this.u * 6.28318 / PIT.hammer.period + b.k); b.m.go(null, axisQ(X, a)); } void p; } };
};

const walls = ({ P, M, D }, x, z) => {
  const g = () => { const L = [[box(.7, 2.7, 3.6)]]; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) L.push([cone(.07, .15, 5), .42, (i - 2) * .5, (j - 2.5) * .56, 0, 0, -Math.PI / 2]); return join(L); }, A = [-1, 1].map(s => { const q = g(); if (s > 0) q.rotateY(Math.PI); return { s, m: P.mover('wall', mesh(q, M.steel), [D.cuboid(.35, 1.35, 1.8)], V(x + s * PIT.walls.open, 1.42, z), { hard: 1.05 }) }; }); for (const s of [-1, 1]) { P.box(x + s * 4.3, 1.5, z, .6, 3, 3.9, M.iron); P.look(cyl(.24, 2.2, 16), M.bright, x + s * 3.3, 1.45, z - .9, { rot: [0, 0, Math.PI / 2] }); P.look(cyl(.24, 2.2, 16), M.bright, x + s * 3.3, 1.45, z + .9, { rot: [0, 0, Math.PI / 2] }); }
  return { name: 'Closing walls', what: 'They meet in the middle', src: 'closing walls', view: [0, 7], u: 0, put(p) { this.u = .1; p.pose(V(x, .93, z), 0); p.stay(3); },
    step(p, dt) {
      const C = PIT.walls, T = C.wait + C.close + C.hold + C.back, t = this.u % T; let d = C.open, st = 0; const shut = .47; if (t > C.wait) { const a = t - C.wait; if (a < C.close) { d = C.open + (shut - C.open) * (a / C.close) ** 1.6; st = 1; } else if (a < C.close + C.hold) { d = shut; st = 2; } else { d = shut + (C.open - shut) * ss(0, 1, (a - C.close - C.hold) / C.back); st = 3; } } for (const b of A) { b.m.go(V(x + b.s * d, 1.42, z)); b.m.solid(d > .80); } if (st === 2 && this.st !== 2) { p.g.sound.metal(V(x, 1, z), 1); p.g.sound.thud(V(x, 1, z), 16); if (this.near) p.g.shake(.4); } this.st = st; if (!this.near || d > .82 || st === 0 || st === 3) return;
      p.each((b, q, n, s) => { if (Math.abs(q.z - z) > 1.9 || q.y > 2.9 || Math.abs(q.x - x) > 1) return; const v = b.linvel(); b.setLinvel({ x: (x - q.x) * 14, y: v.y * .7, z: v.z * .5 }, true); if (s?.on && this.u - (s.walls ?? -9) > 1.4) { s.walls = this.u; const at = q.clone().add(V(rnd() < .5 ? .1 : -.1, 0, 0)); p.g.hurt.blunt(n, at, C.hit * (s.kind.length === 2 ? .8 : 1), { m: 400, hard: 1.1, area: .3, src: 'closing walls', dir: V(1, 0, 0), flat: s.kind.length === 2 ? .45 : .36 }); p.mangle(n, at, .5); p.g.fx.blood(at, V(rnd(-.3, .3), .5, rnd(-1, 1)), 20, 4); } }); void dt;
    } };
};

const blender = ({ P, M, D }, x, z) => {
  const R = 1.45, base = .75, high = 3.7; P.rod(x, base / 2, z, 1.75, base, M.red, { top: 1.6, seg: 32 }); P.look(cyl(1.52, .1, 32), M.dark, x, base + .03, z); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28318; P.box(x + Math.cos(a) * (R + .06), base + high / 2, z + Math.sin(a) * (R + .06), .12, high, .62, null, { rot: [0, -a, 0], friction: .2, surface: 'glass' }); } const g = P.live(mesh(new THREE.CylinderGeometry(R + .08, R - .02, high, 40, 1, true), M.glass)); g.position.set(x, base + high / 2, z); const rim = P.live(mesh(new THREE.TorusGeometry(R + .08, .05, 8, 40).rotateX(Math.PI / 2), M.bright)); rim.position.set(x, base + high, z);
  const film = P.live(mesh(new THREE.CylinderGeometry(R - .03, R - .06, 1, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#5c0508', roughness: .2, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }))); film.position.set(x, base + .5, z); const L = [[cyl(.12, .5, 12)]]; for (let i = 0; i < 4; i++) L.push([box(1.25, .03, .20), Math.cos(i * 1.5708) * .62, .08 + (i % 2) * .14, -Math.sin(i * 1.5708) * .62, 0, i * 1.5708, (i % 2 ? .28 : -.10)]); const B = P.mover('blender', mesh(join(L), M.bright), [], V(x, base + .3, z));
  void D; return { name: 'Blender', what: 'Drop him in from the top', src: 'blender', view: [.4, 7.5], zone: [1.9, 1.9], wall: 2.6, u: 0, red: 0, put: p => p.pose(V(x, base + high + 1.0, z), 0, V(0, -1, 0)),
    always() { film.material.opacity = Math.min(.55, this.red * .55); film.scale.y = 1 + this.red * 1.8; film.position.y = base + film.scale.y / 2; this.red = Math.max(0, this.red - .00012); },
    step(p, dt) { const w = this.u * PIT.blender.spin; B.go(null, axisQ(Y, w)); if (!this.near) return; let any = 0; p.each((b, q, n, s) => { const dx = q.x - x, dz = q.z - z, r = Math.hypot(dx, dz); if (r > R + .1 || q.y < base || q.y > base + high) return; any = 1; const v = v3(b.linvel()), k = cl(1.2 - (q.y - base) / 2.4, 0, 1) * Math.min(1, dt * 9), T = V(-dz, 0, dx).multiplyScalar(-PIT.blender.swirl / Math.max(.4, r)).add(V(-dx * 1.2, rnd(-1.5, 2.6), -dz * 1.2)); b.setLinvel(v.lerp(T, k), true); if (s && !s.on && q.y < base + .7 && Math.random() < dt * 3) { p.g.fx.blood(q, Y, 7, 3); p.g.fx.chunks(q, 1); p.mangle(n, q, .5); } }); const cut = p.slice({ c: V(x, base + .38, z), n: Y, r: 1.28, src: 'blender', dt: dt * PIT.blender.power, spin: -1, push: V(0, 2.4, 0) }) + p.slice({ c: V(x, base + .62, z), n: Y, r: 1.2, src: 'blender', dt: dt * PIT.blender.power * .7, spin: -1, push: V(0, 1.5, 0) }); if (cut) this.red = Math.min(1, this.red + dt * 2.2); if (p.sound('blend', .11)) p.g.sound.tone(V(x, 1, z), any ? .24 : .07, any ? rnd(120, 170) : 190, any ? 110 : 185, .13, 'sawtooth'); } };
};

const guillotine = ({ P, M }, x, z) => {
  for (const s of [-1, 1]) { P.box(x + s * .85, 2.4, z, .26, 4.8, .34, M.dark); P.box(x + s * .85, .12, z, .4, .24, 2.6, M.dark); } P.box(x, 4.85, z, 2.2, .3, .44, M.dark); P.box(x, .42, z - 1.35, .9, .14, 2.3, M.rust, { surface: 'floor' }); P.box(x, .2, z - 1.4, .7, .4, 1.9, M.dark); P.box(x, .36, z + .28, 1.4, .3, .1, M.rust); P.box(x, .15, z + .95, .8, .3, .7, M.rust);
  const g = join([[box(1.4, .9, .05), 0, .45, 0], [box(1.44, .35, .2), 0, 1.0, 0]]), p0 = g.attributes.position; for (let i = 0; i < p0.count; i++) if (p0.getY(i) < .01) p0.setY(i, p0.getX(i) * .34); g.computeVertexNormals(); const B = P.mover('guillotine', mesh(g, M.bright), [], V(x, 3.6, z));
  return { name: 'Guillotine', what: 'It falls by itself when a neck is in place', src: 'guillotine', view: [1.2, 5.5], u: 0, y: 3.55, v: 0, st: 0, w: 0, put(p) { this.st = 0; this.w = 0; this.y = 3.55; p.pose(V(x, .72, z - .62 * p.S / .36 * .98 - .02), 0, V(), Math.PI / 2, 1); p.stay(3.4); },
    step(p, dt) {
      const C = PIT.blade; let here = 0; if (this.near && this.st === 0) p.each((b, q, n, s) => { if (s && Math.abs(q.x - x) < .8 && q.y < 1.6 && Math.abs(q.z - z) < .55) here = 1; }); if (this.st === 0) { this.w = here ? this.w + dt : 0; if (this.w > C.wait) { this.st = 1; this.v = 0; p.g.sound.whoosh(V(x, 2, z), 1); } }
      else if (this.st === 1) { const y0 = this.y; this.v += C.fall * 1.5 * dt; this.y = Math.max(.46, this.y - this.v * dt); if (this.near) p.chop(V(x, 0, z), Z, .72, this.y - .2, y0 + .9, 'guillotine'); if (this.y <= .46) { this.st = 2; this.w = 0; p.g.sound.metal(V(x, .5, z), 1); p.g.sound.thud(V(x, .5, z), 14); if (this.near) p.g.shake(.35); } } else if (this.st === 2) { this.w += dt; if (this.w > 1.3) { this.y = Math.min(3.55, this.y + dt * 1.1); if (this.y >= 3.55) { this.st = 0; this.w = 0; } } } B.go(V(x, this.y, z));
    } };
};

const ball = ({ P, M, D }, x, z) => {
  const top = 8.2, L = 6.6, r = .98; for (const s of [-1, 1]) P.box(x + s * 1.9, top / 2, z + 4.2, .4, top, .4, M.iron); P.box(x, top, z + 4.2, 4.2, .45, .5, M.iron); P.box(x, top + .1, z + 2, .5, .4, 5, M.iron); const L2 = [[new THREE.SphereGeometry(r, 26, 18), 0, -L, 0], [cyl(.05, L - r, 8), 0, -(L - r) / 2, 0]]; for (let i = 0; i < 12; i++) L2.push([cyl(.05, .16, 8), Math.sin(i * .55) * .1, -L + .8 - i * 0, 0]); const B = P.mover('wrecking ball', mesh(join(L2.slice(0, 3)), M.steel), [D.ball(r).setTranslation(0, -L, 0)], V(x, top, z), { hard: 1.6 });
  return { name: 'Wrecking ball', what: 'Slow until it reaches you', src: 'wrecking ball', view: [0, 8], u: 0, put(p) { this.u = PIT.ball.period * .02; p.pose(V(x + .1, .93, z), 0); p.stay(3); }, step(p) { const a = PIT.ball.swing * Math.PI / 180 * Math.cos(this.u * 6.28318 / PIT.ball.period); B.go(null, axisQ(Z, a)); void p; } };
};

const punches = ({ P, M, D }, x, z) => {
  P.box(x, 2, z + 3.4, 7.6, 4, .8, M.iron); const B = []; for (let i = 0; i < 10; i++) { const px = x - 2.9 + (i % 5) * 1.45, py = i < 5 ? .62 + (i % 2) * .2 : 1.35 + (i % 2) * .22, L = 2.3; P.look(cyl(.36, .06, 18), M.hazard, px, py, z + 2.98, { rot: [Math.PI / 2, 0, 0] }); B.push({ px, py, k: hash(i, 3) * 2.4, m: P.mover('punching wall', mesh(join([[cyl(.12, L, 12), 0, 0, L / 2 + .2, Math.PI / 2], [box(.52, .46, .5)], [box(.56, .16, .3), 0, .1, -.12]]), M.red), [D.cuboid(.26, .23, .25)], V(px, py, z + 2.9), { hard: .95 }) }); }
  return { name: 'Punching wall', what: 'Ten fists on their own clocks', src: 'punching wall', view: [2.3, 7], u: 0, put: p => { p.pose(V(x, .93, z + 1.9), 0); p.stay(3); }, step(p) { const C = PIT.punch; for (const b of B) { const T = C.wait + .5, t = (this.u + b.k) % T, out = C.reach / C.speed, d = t < out ? t / out : t < out + .05 ? 1 : t < T * .6 ? 1 - ss(out + .05, T * .6, t) : 0; b.m.go(V(b.px, b.py, z + 2.9 - d * C.reach)); if (t < out && !b.f) { b.f = 1; if (this.near) p.g.sound.whoosh(V(b.px, b.py, z + 2), .4); } else if (t > out) b.f = 0; } } };
};

export const BUILD_CRUSH = [[1, 0, grinder], [3, 0, press], [4, 0, saws], [1, 1, blender], [2, 1, hammers], [3, 1, walls], [0, 4, guillotine], [2, 4, punches], [4, 4, ball]];

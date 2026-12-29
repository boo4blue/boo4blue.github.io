// Zero himself: a ball of old light that follows them around, watches, says things, and takes you to other places when you touch it.
import * as THREE from 'three';
import { live } from './settings.js';
import { store } from './saves.js';
import { V, cl, rnd } from './math.js';
import { ORB as O } from './tuning.js';
import { TALK } from './zero_talk.js';
const glow = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.75)'); g.addColorStop(.42, 'rgba(255,255,255,.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
export class Orb {
  constructor(g) {
    this.g = g; this.at = V(-1, 2, 1); this.t = 0; this.quiet = 4; this.last = {}; this.flash = 0; const G = this.group = new THREE.Group(), add = m => { G.add(m); return m; }, mat = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, ...o });
    this.core = add(new THREE.Mesh(new THREE.IcosahedronGeometry(O.r * .62, 3), new THREE.MeshBasicMaterial({ color: '#fffaf0', fog: false, toneMapped: false }))); this.shell = add(new THREE.Mesh(new THREE.SphereGeometry(O.r, 24, 16), mat({ opacity: .42 }))); this.halo = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }))); this.halo.scale.setScalar(O.r * 7);
    this.rings = [0, 1, 2].map(i => add(new THREE.Mesh(new THREE.TorusGeometry(O.r * (1.35 + i * .28), .0045, 6, 48), mat({ opacity: .75 - i * .18 })))); this.dots = add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(O.dots * 3), 3)), new THREE.PointsMaterial({ size: .022, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }))); this.dots.frustumCulled = false; this.seed = Array.from({ length: O.dots }, () => [rnd(6.28), rnd(-1, 1), rnd(1.3, 3.2), rnd(.3, 1.1)]); g.env.scene.add(G); G.visible = false; this.tint();
  }
  // 0 to 100. every death makes it worse, and it never goes down
  get hate() { const n = store.data?.zero?.total || 0; return Math.round(100 - 88 * Math.exp(-n / O.hateful)); }
  tint() { const c = new THREE.Color('#ffc24a').lerp(new THREE.Color('#ff2a1c'), cl((this.hate - 30) / 65, 0, 1)); for (const m of [this.shell, this.halo, this.dots, ...this.rings]) m.material.color.copy(c); this.col = c; }
  // does this ray touch him, before anything else
  hit(ray, h) { if (!this.group.visible) return false; const d = ray.ray.distanceToPoint(this.at), a = this.at.distanceTo(ray.ray.origin), b = (h?.him || h?.thing || h?.foe)?.dist; return d < O.touch * Math.max(1, a / 5) && !(b < a - .1); }
  tap() { this.g.sound.good?.(); this.flash = 1; this.say('poke', 1); this.onTap?.(); }
  // one line from a group, never used before. now: even if he just spoke
  say(k, now) { if (!live.zeroTalk || this.g.creating || !now && this.quiet > 0) return ''; const z = store.data.zero, L = TALK[k]; if (!z || !L) return ''; const u = new Set(z.used ??= []), i = L.map((_, i) => i).filter(i => !u.has('o' + k + i)); if (!i.length) return ''; const n = i[Math.floor(rnd(i.length))], t = L[n].replaceAll('{name}', this.g.C?.def.name || 'him'); z.used.push('o' + k + n); this.quiet = live.zeroEvery * rnd(.7, 1.3); this.speak = Math.min(6, 1.6 + t.length * .055); this.g.sound.tone(this.at, .10, 92, 70, .5, 'sine'); this.g.sound.tone(this.at, .05, 184, 138, .6, 'triangle'); this.onLine?.(t, this.speak); return t; }
  // he notices things by himself
  watch() {
    const g = this.g, C = g.C, L = this.last, on = (k, v, f) => { const w = L[k]; L[k] = v; if (w !== undefined && f(w, v)) return true; return false; }; if (!C) { this.last = {}; return; } if (L.C !== C) { const again = L.C && L.at === g.env.at; this.last = { C, at: g.env.at }; if (again) this.say('clean'); return; } const v = C.vit; if (v.dead) return; const b = g.brain;
    if (on('lost', C.cutLog?.length || 0, (a, b) => b > a)) return this.say('limb'); if (on('fire', v.burning > .4, (a, b) => b && !a)) return this.say('fire'); if (on('low', v.ratio < .7, (a, b) => b && !a)) return this.say('low'); if (on('foes', g.foes.list.length, (a, b) => b > a)) return this.say('foes'); if (on('kills', g.mind.M?.kills || 0, (a, b) => b > a)) return this.say('kill'); if (on('win', g.twin.wins[0], (a, b) => b > a)) return this.say('win'); if (on('air', b.state === 'air' && C.airT > .5 && !!g.flung, (a, b) => b && !a)) return this.say('throw'); if (on('pain', Math.floor(v.pain * 2.5), (a, b) => b > a && b > 1)) return this.say('hurt'); if (v.pain > .2 || g.gym?.s) this.calm = 0; else if ((this.calm = (this.calm || 0) + .5) > O.calm) { this.calm = -rnd(O.calm); return this.say('idle'); }
  }
  tick(dt) {
    const g = this.g, G = this.group; G.visible = live.zeroSee && !g.rescue && !g.creating && !g.replay.on; if (!G.visible) return; this.t += dt; const cam = g.env.camera, p = g.view.cur || V(), r = V(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize(), f = p.clone().sub(cam.position).setY(0).normalize(), k = Math.min(1, cam.aspect), D = cl(cam.position.distanceTo(p) / 5, .5, 2.2);
    const to = p.clone().addScaledVector(r, -O.side * k * D).addScaledVector(f, .35 * D).add(V(0, O.up * D + Math.sin(this.t * 1.1) * .05, 0)); if (this.at.distanceTo(to) > 14) this.at.copy(to); this.at.lerp(to, 1 - Math.exp(-dt * O.follow)); G.position.copy(this.at); G.scale.setScalar(D);
    this.speak = Math.max(0, (this.speak || 0) - dt); this.flash = Math.max(0, this.flash - dt * 1.6); const talk = this.speak > 0 ? .5 + .5 * Math.sin(this.t * 17) * Math.sin(this.t * 7.3) : 0, s = 1 + .04 * Math.sin(this.t * 2.2) + .16 * talk + this.flash * .8; this.core.scale.setScalar(s); this.shell.scale.setScalar(1 + .10 * talk + this.flash); this.halo.material.opacity = cl(.62 + .1 * Math.sin(this.t * 1.7) + .25 * talk + this.flash, 0, 1); this.halo.scale.setScalar(O.r * (7 + 1.4 * talk + 9 * this.flash));
    this.rings.forEach((m, i) => { m.rotation.set(this.t * (.5 + i * .23) + i, this.t * (.37 - i * .3), i * 1.1); }); const a = this.dots.geometry.attributes.position; this.seed.forEach(([w, y, d, q], i) => { const u = w + this.t * q; a.setXYZ(i, Math.cos(u) * d * O.r, (y + .3 * Math.sin(this.t * q * 1.3 + w)) * d * O.r * .6, Math.sin(u) * d * O.r); }); a.needsUpdate = true;
    if (g.menu || g.paused) return; this.quiet -= dt; if ((this.w = (this.w || 0) - dt) < 0) { this.w = .5; this.watch(); this.tint(); }
  }
}

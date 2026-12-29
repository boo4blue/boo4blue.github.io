// Every injury he has: what kind, where, how deep, how old. Paints them onto his body and heals them in real stages.
import * as THREE from 'three';
import { V, cl, ss, mix, noiseTex, rnd } from './math.js';
import { HEAL, VIEW, LIMITS } from './tuning.js';

const PAINT = {
  vertexShader: `varying vec3 vR;varying vec3 vNn;void main(){vR=position;vNn=normal;gl_Position=vec4(uv*2.-1.,0.,1.);}`,
  fragmentShader: `varying vec3 vR;varying vec3 vNn;uniform vec3 uA,uB;uniform float uR,uSeed,uSh,uScale;uniform vec4 uC;uniform sampler2D uN;
vec4 tri(vec3 p,vec3 n){vec3 a=abs(n);a/=a.x+a.y+a.z+1e-4;return texture2D(uN,p.xy)*a.z+texture2D(uN,p.zy)*a.x+texture2D(uN,p.xz)*a.y;}
void main(){vec3 ab=uB-uA;float L=dot(ab,ab),t=L>1e-9?clamp(dot(vR-uA,ab)/L,0.,1.):0.;vec3 c=uA+ab*t;float d=length(vR-c)/uR;if(d>1.9&&uSh!=3.)discard;
 vec4 n=tri((vR+uSeed)*uScale,normalize(vNn)),m=tri((vR+uSeed*2.)*uScale*3.3,normalize(vNn));float w=(n.g-.5)*.8+(m.g-.5)*.4,f;
 if(uSh==0.)f=1.-smoothstep(.45,1.05,d+w*.8);                                  // soft patch
 else if(uSh==1.){float ta=L>1e-9?pow(max(0.,sin(3.14159*mix(.04,.96,t))),.6):1.;f=1.-smoothstep(.05,1.,d/max(.08,ta)+w*.35);} // slit
 else if(uSh==2.){vec3 dir=normalize(ab+1e-6),q=vR-uA;float across=length(cross(dir,q))*uScale*5.,al=dot(dir,q)*uScale*.35;vec4 s=texture2D(uN,vec2(across+uSeed,al));f=(1.-smoothstep(.5,1.05,d+w*.6))*smoothstep(.35,.62,s.g*.6+s.b*.4);} // scrape
 else if(uSh==3.){vec3 q=vR-uA;float len=length(uB-uA);float ld=length(q)/uR,run=0.;if(q.y<0.&&-q.y<len){float wob=(texture2D(uN,vec2(-q.y*uScale*.6,uSeed)).g-.5)*uR*1.6;vec3 g=vec3(q.x+wob,0.,q.z);float wd=uR*mix(.42,.20,-q.y/len);run=1.-smoothstep(wd*.6,wd,length(g));}f=max(1.-smoothstep(.5,1.,ld+w*.9),run);if(f<=0.)discard;} // runs down
 else {f=1.-smoothstep(.70,.95,d+w*1.25);}                                       // ragged chunk
 gl_FragColor=uC*clamp(f,0.,1.);}` };

const k0 = w => w.kind === 'stain' || w.kind === 'bruise' || w.kind === 'scrape';
export class Wounds {
  constructor(renderer, U) {
    this.r = renderer; this.U = U; this.list = []; this.log = []; this.n = 1; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.parts = {}; this.job = null; this.lastPaint = 0; this.changed = 0;
    const n = VIEW.damageMap, rt = () => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    this.cur = [rt(), rt()]; this.back = [rt(), rt()]; this.mat = new THREE.ShaderMaterial({ ...PAINT, uniforms: { uA: { value: V() }, uB: { value: V() }, uR: { value: .1 }, uSeed: { value: 0 }, uSh: { value: 0 }, uScale: { value: 2 }, uC: { value: new THREE.Vector4() }, uN: { value: noiseTex() } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    this.wipe(this.cur); U.D1.value = this.cur[0].texture; U.D2.value = this.cur[1].texture;
  }
  wipe(set) { const c = new THREE.Color(), a = this.r.getClearAlpha(); this.r.getClearColor(c); this.r.setClearColor(0, 0); for (const t of set) { this.r.setRenderTarget(t); this.r.clear(true, false, false); } this.r.setRenderTarget(null); this.r.setClearColor(c, a); }
  // the uncut resting shape of every body part, used only for painting
  setBody(parts, S) { for (const k in this.parts) this.scene.remove(this.parts[k]); this.parts = {}; this.S = S; this.mat.uniforms.uScale.value = .55 / S; for (const k in parts) { const m = new THREE.Mesh(parts[k], this.mat); m.frustumCulled = false; parts[k].computeBoundingBox(); this.parts[k] = m; this.scene.add(m); } this.repaint(true); }
  dispose() { [...this.cur, ...this.back].forEach(t => t.dispose()); this.mat.dispose(); }

  add(w) {
    const S = this.S; w = { id: this.n++, seg: 'chest', kind: 'cut', depth: .3, r: .05 * S, day: 0, seed: rnd(9), bleed: 0, treated: 0, ...w }; w.b ??= w.a.clone();
    if (this.list.length >= LIMITS.wounds) { let k = this.list.findIndex(x => x.kind === 'stain'); if (k < 0) k = this.list.findIndex(x => x.day > 5); if (k < 0) k = 0; this.list.splice(k, 1); }
    this.list.push(w); w.at = this.now?.() ?? 0; w.day0 = w.day; this.log.push(w); if (this.log.length > 260) this.log.shift(); this.wait ??= []; if (this.wait.length > 14 && k0(w)) { this.changed++; return w; } this.wait.push(w); this.changed++; return w;
  }
  // the coloured patches that make up one wound at its present age. [map, shape, a, b, radius, colours]
  splats(w) {
    const S = this.S, o = [], p = this.heal(w), d = w.day, B = w.b, A = w.a, k = w.kind, put = (m, sh, a, b, r, c) => o.push([m, sh, a, b, r, c]), scar = Math.max(0, w.depth - .32) * 1.35 * (1 - .55 * ss(HEAL.scarFade * .3, HEAL.scarFade * 2, d));
    if (k === 'bruise') { const v = w.depth * ss(0, .02, d + .012) * (1 - ss(.72, 1, p)); if (v > .01) { put(0, 0, A, B, w.r, [0, 0, v, 0]); put(1, 0, A, B, w.r * 1.35, [0, 0, 0, cl(p, 0, 1)]); } }
    else if (k === 'stain') { const v = 1 - ss(.6, 1, p); if (v > .3) put(0, w.run ? 3 : 0, A, B, w.r, [0, v * .8, 0, 0]); }
    else if (k === 'scrape') { const f = 1 - ss(.75, 1, p), sc = ss(.06, .22, p) * f; if (sc < .8) put(0, 2, A, B, w.r, [.15 * (1 - sc), .52 * (1 - ss(.02, .15, p)), .25 * f, 0]); if (sc > .02) put(1, 2, A, B, w.r, [sc * .62, 0, 0, 0]); }
    else if (k === 'burn') { const g = w.depth, f = g > .62 ? 1 - ss(.35, 1, p) : 1 - ss(.45, 1, p); if (f > .02) put(0, 0, A, B, w.r, [g > .9 ? .24 * f : 0, 0, 0, g * f]); if (g > .62 && p > .25) put(0, 0, A, B, w.r * .8, [.17 * ss(.25, .4, p) * (1 - ss(.7, .95, p)), 0, 0, 0]); if (g > .45 && p > .5) put(1, 4, A, B, w.r, [0, (g - .3) * ss(.5, .95, p), 0, 0]); }
    else if (k === 'frost') { const f = w.cold ?? w.depth * (1 - ss(.0, .06, p)), dead = w.depth > .8 ? ss(.04, .16, p) * (1 - ss(.6, 1, p)) : 0; if (f > .02) put(1, 0, A, B, w.r, [0, 0, Math.min(.84, f), 0]); if (dead > .02) put(1, 4, A, B, w.r * .8, [0, 0, .84 + .16 * dead, 0]); if (p < 1 && f < .3) put(0, 0, A, B, w.r, [0, 0, 0, .28 * (1 - ss(.3, 1, p))]); if (w.depth > .7 && p > .6) put(1, 0, A, B, w.r * .7, [0, .4 * ss(.6, 1, p), 0, 0]); }
    else { // cut, stab, hole, gouge: opens, scabs over, fills in, leaves a scar
      const close = ss(.12, .72, p), dep = w.depth * (1 - close), sh = k === 'gouge' ? 4 : k === 'hole' ? 0 : 1, fresh = 1 - ss(.02, .14, p), scab = ss(.05, .16, p) * (1 - ss(.55, .85, p)) * (w.treated ? .6 : 1);
      put(0, sh, A, B, w.r * mix(1, .7, close), [dep, 0, 0, 0]); if (fresh > .05) put(0, sh === 1 ? 1 : 0, A, B, w.r * (sh === 1 ? 2.1 : 1.45), [0, .60 * fresh, .35 * (1 - close), 0]); if (p < .7) put(0, 0, A, B, w.r * 2.2, [0, 0, .30 * (1 - ss(.2, .7, p)), 0]);
      if (scab > .02) put(1, sh, A, B, w.r * mix(1.15, .8, close), [scab * .85, 0, 0, 0]); if (scar > .03 && p > .5) put(1, sh, A, B, w.r * mix(.95, .75, close), [0, scar * ss(.5, .9, p), 0, 0]);
    }
    return o;
  }
  paint(w, set) {
    const u = this.mat.uniforms, box = new THREE.Box3(); u.uSeed.value = w.seed;
    for (const [m, sh, a, b, r, c] of this.splats(w)) {
      box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByScalar(r * 1.9); let any = 0; for (const k in this.parts) { const v = box.intersectsBox(this.parts[k].geometry.boundingBox); this.parts[k].visible = v; any |= v; } if (!any) continue;
      u.uA.value.copy(a); u.uB.value.copy(b); u.uR.value = r; u.uSh.value = sh; u.uC.value.set(...c); const ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(set[m]); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); this.r.autoClear = ac;
    }
  }
  repaint(now) { if (now) { this.wait = []; this.wipe(this.cur); for (const w of this.list) this.paint(w, this.cur); this.job = null; } else if (!this.job) { this.wipe(this.back); this.job = { i: 0 }; } }
  // a few wounds each frame, so a machine that makes fifty at once does not freeze the picture
  frame() { for (let k = 0; k < 2 && this.wait?.length; k++) this.paint(this.wait.shift(), this.cur); if (!this.job) return; for (let k = 0; k < 3 && this.job.i < this.list.length; k++) this.paint(this.list[this.job.i++], this.back); if (this.job.i >= this.list.length) { [this.cur, this.back] = [this.back, this.cur]; this.U.D1.value = this.cur[0].texture; this.U.D2.value = this.cur[1].texture; this.job = null; } }

  days(w) { const k = w.kind, d = w.depth; return k === 'bruise' ? HEAL.bruise * mix(.5, 1.3, d) : k === 'stain' ? 1.4 : k === 'scrape' ? HEAL.scrape : k === 'burn' ? d < .34 ? HEAL.burn1 : d < .62 ? HEAL.burn2 : HEAL.burn3 : k === 'frost' ? HEAL.frost * mix(.2, 1.4, d) : k === 'gouge' ? HEAL.flesh * mix(.4, 1.2, d) : k === 'hole' || k === 'stab' ? HEAL.hole * mix(.6, 1.6, d) : d > .4 ? HEAL.deep : HEAL.cut; }
  heal(w) { return w.day / this.days(w); }
  // days = how much of his healing time went by
  tick(days) {
    if (days <= 0) return 0; let healed = 0; this.moved = (this.moved || 0); for (let i = this.list.length - 1; i >= 0; i--) { const w = this.list[i], p0 = this.heal(w); if (w.hold) continue; w.day += days * (w.treated ? 1.5 : 1); const p1 = this.heal(w); if (p0 < 1 && p1 >= 1) healed += w.kind === 'stain' ? 0 : w.depth; this.moved += Math.min(.5, p1 - p0); const keep = (w.kind === 'cut' || w.kind === 'stab' || w.kind === 'hole' || w.kind === 'gouge') && w.depth > .38 || w.kind === 'burn' && w.depth > .5 || w.kind === 'frost' && w.depth > .75; if (p1 >= 1.05 && !keep) this.list.splice(i, 1); }
    if (this.moved > .035 && !this.job) { this.moved = 0; this.repaint(); } return healed;
  }
  clear(keep) { this.list = keep || []; this.repaint(true); }
  wash() { this.list = this.list.filter(w => w.kind !== 'stain'); this.repaint(true); }
  save() { return this.list.filter(w => w.kind !== 'stain').map(({ at, day0, ...w }) => ({ ...w, a: w.a.toArray().map(x => +(x / this.S).toFixed(4)), b: w.b.toArray().map(x => +(x / this.S).toFixed(4)), r: w.r / this.S })); }
  load(L) { this.list = (L || []).map(w => ({ ...w, id: this.n++, a: V(...w.a).multiplyScalar(this.S), b: V(...w.b).multiplyScalar(this.S), r: w.r * this.S, at: -1, day0: w.day })); this.log = [...this.list]; this.repaint(true); }
}

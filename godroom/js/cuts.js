// Cutting anywhere on the operating table: golden rings mark the safe places, a tap cuts where you touch, fingers come off joint by joint.
import * as THREE from 'three';
import { V, v3 } from './math.js';
import { CUTS as K } from './tuning.js';
import * as SH from './shape.js';

export const FINGERS = ['Index', 'Middle', 'Ring', 'Little', 'Thumb'];
const LIMBS = ['armL', 'armR', 'legL', 'legR'], gold = new THREE.MeshBasicMaterial({ color: K.gold });
const nodeAt = (limb, u) => (u < 1.07 ? (limb[0] === 'a' ? 'UA_' : 'TH_') : (limb[0] === 'a' ? 'FA_' : 'SH_')) + limb.at(-1);
const gone = (C, limb) => Math.min(9, ...C.cutLog.filter(c => c[0] === limb).map(c => c[1]));
const full = i => i === 4 ? 2 : 3;

export function fingers(C, s) { return ((C.fingers ||= {})[s] ||= [0, 1, 2, 3, 4].map(full)); }
// rebuild a hand with what is left of its fingers
export function reshape(C, s) { const m = C.hands[s]; if (!m || !C.fingers?.[s]) return; C.sk.stub = C.fingers; const old = m.geometry; m.geometry = SH.handGeo(C.sk, s); m.updateMorphTargets(); old.dispose(); m.userData.stub = C.fingers[s].join(); C.sk.stub = null; }
export function cutFinger(g, s, i) {
  const C = g.C, f = fingers(C, s); if (!f[i]) return; f[i]--; reshape(C, s); const at = C.rag.pos('HA_' + s);
  C.wounds.add({ seg: 'HA_' + s, kind: 'bruise', a: C.sk.J['wr' + s].clone(), r: .04 * C.sk.S, depth: .4, bleed: K.fingerBleed, art: 1 }); C.vit.hurtPain(.25); g.sound.tear(at); g.fx.blood(at, V(0, 1, 0), 8, 1.2); g.say?.(`${FINGERS[i]} finger ${f[i] ? 'cut shorter' : 'gone'}`);
}
export function backFinger(g, s, i) { const f = fingers(g.C, s); f[i] = full(i); reshape(g.C, s); g.sound.good(); }

export class CutMode {
  constructor(g, menu) {
    this.g = g; this.menu = menu; this.on = false; this.rings = [];
    addEventListener('pointerdown', e => { if (!this.on || e.target !== g.canvas || !g.rescue || !g.C) return; const h = g.C.pick(g.rayAt(e.clientX, e.clientY)); if (!h) return; e.stopImmediatePropagation(); e.preventDefault(); this.cut(h); }, true);
  }
  set(on) { this.on = on; this.draw(); }
  clear() { for (const m of this.rings) { m.removeFromParent(); m.geometry.dispose(); } this.rings = []; }
  // a golden ring round every safe place that is still on him
  draw() {
    this.clear(); const C = this.g.C; if (!this.on || !C) return; const S = C.sk.S;
    const ring = (node, p, t, r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, K.thick * S, 6, 28), gold); m.position.copy(p); m.quaternion.setFromUnitVectors(V(0, 0, 1), t.clone().normalize()); m.frustumCulled = false; C.nodes[node]?.add(m); this.rings.push(m); };
    for (const limb of LIMBS) { const line = SH.limbLine(C.sk, limb), end = gone(C, limb); for (const u of K.safe) { if (u >= end - .05) continue; const f = line.at(u); ring(nodeAt(limb, u), f.p, f.t, SH.limbR(line.leg, u, 0, C.sk.b) * S * 1.12); } }
    if (C.rag.seg.head?.j) ring('chest', C.sk.J.neck.clone(), V(0, 1, 0), .13 * S);
    ring('pelvis', C.sk.J.spine.clone(), V(0, 1, 0), .34 * S);
  }
  // cut where the finger touched
  cut(h) {
    const g = this.g, C = g.C, seg = h.seg, kind = seg.slice(0, 2), world = v3(h.point || C.rag.pos(seg)), rest = h.rest || C.rag.toRest(seg, world);
    g.rescue.cut = 0;
    if (seg.startsWith('head')) g.hurt.lose(seg, { rest, u: 0 }, world, 'surgery', 'cut');
    else if (seg.startsWith('chest') || seg.startsWith('pelvis')) g.hurt.split(seg, world, V(0, 1, 0), 'surgery');
    else {
      const limb = (['UA', 'FA', 'HA'].includes(kind) ? 'arm' : 'leg') + seg[3], line = SH.limbLine(C.sk, limb); let u = 0, best = 1e9;
      for (let x = .1; x <= 1.95; x += .05) { const d = line.at(x).p.distanceTo(rest); if (d < best) { best = d; u = x; } }
      const safe = K.safe.find(x => Math.abs(x - u) < K.snap); if (safe !== undefined) u = safe; if (kind === 'HA' || kind === 'FT') u = 1.93;
      if (u >= gone(C, limb) - .05) return g.say?.('That is already off. Cut higher up');
      const awake = C.vit.awake; if (!g.hurt.lose(seg, { rest, u }, world, 'surgery', 'cut')) return;
      for (const w of C.wounds.list) if (w.stump) { if (safe !== undefined) w.bleed = 0; else if (u < .8) w.bleed = Math.max(w.bleed, K.highBleed); w.stump = 2; }
      if (safe !== undefined) { C.vit.pain = Math.min(C.vit.pain, .2); C.vit.awake = awake; g.say?.('Clean cut on the line'); } else g.say?.('Off the line. He is bleeding, sew or bandage it');
    }
    this.draw(); this.menu.draw();
  }
}

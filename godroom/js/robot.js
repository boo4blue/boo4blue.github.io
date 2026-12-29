// New arms, legs, hands and feet. The limb comes up to the stump. Robot: hold the drill on each screw. Flesh: join artery, vein and nerve, then sew.
import * as THREE from 'three';
import { V } from './math.js';
import { ROBOT as K, RESCUE as T } from './tuning.js';
import * as SH from './shape.js';
import { reshape } from './cuts.js';
import { Pit } from './pit.js';

const metal = new THREE.MeshStandardMaterial({ color: K.metal, metalness: .5, roughness: .32 });
// what you can fit. no col: metal (robot) or his own skin
export const KINDS = [['robot', 'Robot'], ['own', 'Flesh, his skin'], ['pale', 'Flesh, pale', '#f0c9a8'], ['dark', 'Flesh, dark', '#6b4430'], ['green', 'Flesh, green', '#6f9a58']];
const FLESH = [['Artery', '#c8322f'], ['Vein', '#2f5fc8'], ['Nerve', '#c9a21f'], ['Sew', '#3a3f4a'], ['Sew', '#3a3f4a']];
const mats = {}, matFor = k => k === 'robot' ? metal : k === 'own' ? null : mats[k] ??= new THREE.MeshStandardMaterial({ color: KINDS.find(x => x[0] === k)[2], roughness: .72 });
export const partWord = (limb, u) => u > 1.5 ? (limb[0] === 'a' ? 'hand' : 'foot') : (limb[0] === 'a' ? 'arm' : 'leg');
const up = limb => (limb[0] === 'a' ? 'UA_' : 'TH_') + limb.at(-1);
const cutsOf = (C, limb) => C.cutLog.filter(c => c[0] === limb).map(c => c[1]);

export class Robot {
  constructor(g) { this.g = g; this.job = null; }
  // where his limb was cut, 0..2. null: nothing to fit there
  at(limb) { const C = this.g.C, u = cutsOf(C, limb); return u.length ? Math.max(.1, Math.min(...u, 1.93)) : null; }
  start(limb, kind = 'robot') {
    this.cancel(); const g = this.g, C = g.C, u = this.at(limb), s = limb.at(-1), arm = limb[0] === 'a'; if (u === null || C.vit.dead) return false;
    const node = C.nodes[up(limb)], group = new THREE.Group(), line = SH.limbLine(C.sk, limb), f = line.at(u), S = C.sk.S;
    const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = true; group.add(m); return m; };
    const mat = matFor(kind) || C.skinM.userData.plain || (C.skinM.userData.plain = new THREE.MeshStandardMaterial({ color: C.def.look.skin, roughness: .72 })); add(SH.limbGeo(C.sk, limb, { u0: u, u1: 2, endA: 1, endB: 1 }), mat); add(arm ? SH.handGeo(C.sk, s) : SH.footGeo(C.sk, s), mat);
    group.matrixAutoUpdate = false; g.env.scene.add(group);
    // where you work: two screws along a robot limb, or the artery, vein, nerve and stitches at the joint of a flesh one
    const steps = kind === 'robot' ? [['', '#1c2434', .08], ['', '#1c2434', .5]] : FLESH.map(([t, c], i) => [t, c, .08 + i * .02]);
    const screws = steps.map(([label, col, d]) => { const at = Math.min(1.98, u + d), r = SH.limbR(line.leg, at, 0, C.sk.b) * S; return { rest: line.at(at).p.clone().add(V(0, 0, r * 1.05)), in: 0, label, col }; });
    for (const x of screws) { const b = document.createElement('button'); b.className = 'bp-screw'; b.hidden = true; b.style.setProperty('--c', x.col); const set = v => e => { e.preventDefault(); x.down = v; }; b.onpointerdown = set(true); b.onpointerup = b.onpointercancel = b.onpointerleave = set(false); document.body.append(b); x.b = b; }
    this.job = { C, limb, u, kind, node, group, dir: f.t.clone(), screws, t: 0, last: performance.now() };
    const loop = now => { const j = this.job; if (!j) return; if (g.C !== j.C || !g.rescue) return this.cancel(); this.step(Math.min(.1, (now - j.last) / 1000)); j.last = now; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    return true;
  }
  cancel() { const j = this.job; if (!j) return; this.job = null; j.group.removeFromParent(); for (const c of j.group.children) c.geometry.dispose(); for (const x of j.screws) x.b.remove(); }
  step(dt) {
    const j = this.job, g = this.g, cam = g.env.camera; j.t = Math.min(1, j.t + dt / K.rise);
    j.group.matrix.copy(j.node.matrix).multiply(new THREE.Matrix4().makeTranslation(...j.dir.clone().multiplyScalar((1 - j.t) ** 2 * K.from).toArray())); j.group.matrixWorldNeedsUpdate = true;
    if (j.t < 1) return;
    // flesh is stitched in order: one button at a time
    let prev = null; const next = j.kind === 'robot' ? null : j.screws.find(x => x.in < 1); for (const x of j.screws) {
      if (x.down && x.in < 1) { x.in = Math.min(1, x.in + dt / K.hold); if (g.sound.gate('drill', .09)) g.sound.tone(null, .05, 210 + x.in * 90, 190 + x.in * 90, .09, 'sawtooth'); }
      const p = x.rest.clone().applyMatrix4(j.node.matrix).project(cam), k = Math.round(x.in * 100);
      const q = { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; if (prev && Math.hypot(q.x - prev.x, q.y - prev.y) < 66) q.y = prev.y + 66; prev = q; x.b.hidden = p.z > 1 || (next && x !== next); x.b.style.left = `${q.x}px`; x.b.style.top = `${q.y}px`; x.b.style.setProperty('--in', `${k}%`); x.b.textContent = k >= 100 ? '✓' : x.label || `${k}%`;
    }
    if (j.screws.every(x => x.in >= 1)) this.join();
  }
  // build him again without the cut, keeping his wounds, blood and everything else still missing
  join() {
    const { C, limb, u, kind } = this.job, g = this.g, d = C.def, v = C.vit; this.cancel();
    const was = { cuts: d.cuts, wounds: d.wounds, oldBones: d.oldBones }, robot = { ...C.robot, [limb]: { u, kind } };
    const cuts = C.cutLog.filter(c => c[0] !== limb), wounds = C.wounds.save().filter(w => !(w.stump && w.seg === (limb[0] === 'a' ? 'chest' : 'pelvis')));
    const keep = {}; for (const k of ['blood', 'pain', 'awake', 'brain', 'heart', 'lungs', 'guts', 'liver', 'temp', 'stamina', 'beating', 'air', 'max']) keep[k] = v[k];
    const ends = (limb[0] === 'a' ? ['UA_', 'FA_', 'HA_'] : ['TH_', 'SH_', 'FT_']).map(k => k + limb.at(-1)), lost = v.lostParts.filter(n => !ends.some(e => n.startsWith(e.slice(0, 4))));
    Object.assign(d, { cuts: cuts.length ? cuts : null, wounds: wounds.length ? wounds : null, oldBones: v.save() });
    g.enter(d); Object.assign(d, was);
    const N = g.C; Object.assign(N.vit, keep, { lostParts: lost }); N.robot = robot; if (C.fingers) { N.fingers = C.fingers; const s = limb.at(-1); if (limb[0] === 'a') delete N.fingers[s]; for (const k in N.fingers) reshape(N, k); }
    Pit.prototype.pose.call({ g }, V(0, T.top + .24 * N.sk.S, 0), 0, V(), -Math.PI / 2);
    const r = g.rescue; if (r) { r.hid = []; for (const m of N.allParts.flatMap(p => p.meshes).concat(N.torsoAll || [])) if (m.material === N.topM && m.visible) { m.visible = false; r.hid.push(m); } }
    this.dress(); g.sound.good(); g.say?.(`His new ${partWord(limb, u)} works`);
  }
  // colour each fitted limb. run again after anything rebuilds a piece
  dress() {
    const C = this.g.C; for (const limb in C?.robot || {}) {
      const { u, kind } = C.robot[limb], mat = matFor(kind); if (!mat) continue; const s = limb.at(-1), arm = limb[0] === 'a';
      for (const p of [...C.parts]) {
        if (p.limb !== limb) continue;
        if (p.u0 < u - .01 && p.u1 > u + .01) { C.drop(p); C.limb(limb, p.u0, u, p.bones, [p.ends[0], 0]); C.limb(limb, u, p.u1, p.bones, [0, p.ends[1]]); return this.dress(); }
        if (p.u0 >= u - .01) p.meshes.forEach((m, i) => { if (!i) m.material = mat; else if (kind === 'robot') { m.visible = false; C.pickable = C.pickable.filter(x => x !== m); } });
      }
      const end = arm ? C.hands[s] : C.feet[s]; if (end && end.material === C.skinM) end.material = mat;
    }
  }
}

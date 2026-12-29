// One character: his stats and looks turned into a body you can see, following his ragdoll. Also cuts it apart when it has to.
import * as THREE from 'three';
import { V, cl, mix, ss, v3, q4, rnd, merge, tubeGeo, hash } from './math.js';
import { BODY } from './tuning.js';
import * as SH from './shape.js';
import { bodyUniforms, skinMat, clothMat, meatMat, openMat, under } from './skin.js';
import { cuttable, cutMat, cutShadow, inside, outline, capGeo, torsoWeights, flatM } from './cut.js';
import { Wounds } from './wounds.js';
import { Hair } from './hair.js';
import { Face } from './face.js';
import { Ragdoll, kindOf } from './ragdoll.js';

export const TOPS = { None: null, 'T-shirt': { sleeve: .74, ease: .050, hang: .045 }, Tank: { ease: .030, hang: .02 }, 'Long sleeve': { sleeve: 1.93, ease: .045, hang: .035 }, Hoodie: { sleeve: 1.96, ease: .085, hang: .05, hood: 1 } };
export const BOTTOMS = { Underwear: null, Shorts: { leg: .86, ease: .045, flare: .03 }, Pants: { leg: 1.90, ease: .040, denim: 1 }, Sweatpants: { leg: 1.93, ease: .055 } };
export const SHOES = { Barefoot: null, Sneakers: { sole: '#f2f0ea' }, Boots: { sole: '#2b2018', leather: 1 } };
export const segRegion = n => { const k = kindOf(n), s = n[3]; return k === 'head' ? 'head' : k === 'chest' || k === 'pelvis' ? 'torso' : k === 'UA' || k === 'FA' ? 'arm' + s : k === 'TH' || k === 'SH' ? 'leg' + s : k === 'HA' ? 'hand' + s : 'foot' + s; };

export class Character {
  constructor(env, def) { this.env = env; this.def = def; this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; env.scene.add(this.group); this.U = bodyUniforms(); this.wounds = new Wounds(env.renderer, this.U); this.make(); }
  // the numbers that decide his shape right now
  stats() { const d = this.def, s = d.stats, a = this.shapeMod || { k: 1, fat: 1 }; return { height: d.height, fat: s.fat * a.fat, arms: s.arms * a.k, legs: s.legs * a.k, core: s.core * a.k }; }
  weight() { const s = this.stats(), h = s.height, base = BODY.bmi * h * h, m = (SH.muscleWidth(s.arms) + SH.muscleWidth(s.legs) * 1.4 + SH.muscleWidth(s.core)) / 3.4; return base * (.42 + .40 * m * m + .18 * s.fat) * (1 + .25 * (this.def.evo?.plates || 0) / 5 + .10 * (this.def.evo?.bones || 0) / 5); }

  make() {
    const st = this.stats(), sk = this.sk = SH.skeleton(st), look = this.def.look, U = this.U, B = this.B = { ...SH.FACE, ...(look.face || {}) }; this.mass = this.weight(); U.uS.value = sk.S; U.uHead.value.copy(sk.J.head); U.uSkin.value.set(look.skin); U.uFreck.value = look.freckles || 0;
    this.nodes = {}; this.parts = []; this.allParts = []; this.boneWas = []; this.boneBorn = {}; this.from = {}; this.out = {}; this.flat = {}; this.openM = openMat(U); this.stumps = []; this.pickable = []; this.lost = new Set(); this.cutLog = []; this.skinM = skinMat(U, false); this.headM = skinMat(U, true); this.meatM = meatMat(U); this.briefM = clothMat(U, look.brief || '#e9e6df');
    const top = TOPS[look.top], bot = BOTTOMS[look.bottom], shoe = SHOES[look.shoes]; this.topM = clothMat(U, look.topColor); this.botM = clothMat(U, look.bottomColor, { denim: bot?.denim }); this.shoeM = clothMat(U, look.shoeColor, { leather: 1 }); this.soleM = under(U, shoe?.sole || '#eee'); this.wear = { top, bot, shoe };
    for (const n of ['pelvis', 'chest', 'head', ...['L', 'R'].flatMap(s => ['UA_', 'FA_', 'HA_', 'TH_', 'SH_', 'FT_'].map(k => k + s))]) this.node(n);
    this.torso(); for (const l of ['armL', 'armR', 'legL', 'legR']) this.limb(l, 0, 2, [this.nodes[(l[0] === 'a' ? 'UA_' : 'TH_') + l.at(-1)], this.nodes[(l[0] === 'a' ? 'FA_' : 'SH_') + l.at(-1)]], [1, 1]);
    const paint = { torso: this.torsoMesh.geometry, armL: this.part('armL').geo, armR: this.part('armR').geo, legL: this.part('legL').geo, legR: this.part('legR').geo };
    this.headNode = this.nodes.head; const hg = SH.headGeo(sk, B), ears = this.ears = {}; this.headMesh = this.rigid('head', hg, this.headM, 'head'); const eg = {}; for (const [s, d] of [['L', -1], ['R', 1]]) { eg[s] = SH.earGeo(sk, d, B); ears[s] = this.rigid('head', eg[s], this.skinM, 'head'); } paint.head = SH_merge(hg, eg.L, eg.R);
    this.hands = {}; this.feet = {}; for (const s of 'LR') { const g = SH.handGeo(sk, s); this.hands[s] = this.rigid('HA_' + s, g, this.skinM, 'hand' + s); this.hands[s].morphTargetInfluences = [0, 0]; paint['hand' + s] = g; if (shoe) { const q = SH.shoeGeo(sk, s); this.feet[s] = this.rigid('FT_' + s, q.top, this.shoeM, 'foot' + s); this.rigid('FT_' + s, q.sole, this.soleM, 'foot' + s); paint['foot' + s] = q.top; } else { const q = SH.footGeo(sk, s); this.feet[s] = this.rigid('FT_' + s, q, this.skinM, 'foot' + s); paint['foot' + s] = q; } }
    this.wounds.setBody(paint, sk.S); this.face = new Face(sk, B, look, U); this.headNode.add(this.face.g); this.face.clock = () => this.clock(); this.hair = new Hair(sk, B, { ...look }, U); this.headNode.add(this.hair.mesh); this.hair.mesh.userData.noPick = 1; if (this.def.hairState) this.hair.load(this.def.hairState); this.swing = V(); this.swingV = V(); this.whole();
  }
  // the pieces his trunk and head are in. one of each until something goes through them
  whole() { const has = function (p) { return inside(p, this.planes); }; this.hunks = [{ pel: 'pelvis', che: 'chest', planes: [], born: 0, dead: Infinity, meshes: this.torsoAll, has }]; this.heads = [{ head: 'head', planes: [], born: 0, dead: Infinity, has }]; }
  clock() { return this.env.clock?.() ?? 0; }
  node(n) { const o = new THREE.Bone(); o.matrixAutoUpdate = false; o.name = n; this.group.add(o); return this.nodes[n] = o; }
  part(limb) { return this.parts.find(p => p.limb === limb); }
  rigid(seg, geo, mat, region) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData = { seg, region, born: this.clock() }; this.nodes[seg].add(m); this.pickable.push(m); return m; }
  skinned(geo, mat, bones, data) { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData = { born: this.clock(), ...data }; m.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V(), 3); m.boundingBox = new THREE.Box3(V(-99, -99, -99), V(99, 99, 99)); this.group.add(m); return m; }
  torso(neckCut) {
    if (this.hunks?.length > 1) return;
    for (const m of this.torsoAll || []) { m.userData.dead = this.clock(); m.visible = false; this.pickable = this.pickable.filter(x => x !== m); } const N = this.nodes, bones = [N.pelvis, N.chest, neckCut ? N.chest : N.head], o = { region: 'torso', torso: 1 }, y1 = neckCut ? 3.16 : 3.40, { top, bot } = this.wear, A = this.torsoAll = [];
    this.torsoMesh = this.skinned(SH.torsoGeo(this.sk, { y1 }), this.skinM, bones, o); this.pickable.push(this.torsoMesh); A.push(this.torsoMesh); A.push(this.skinned(SH.torsoGeo(this.sk, { y0: 1.16, y1: 1.66, cloth: { ease: .014, smooth: .3, fold: 0 } }), this.briefM, bones, {}));
    if (bot) A.push(this.skinned(SH.torsoGeo(this.sk, { y0: 1.16, y1: 1.74, cloth: { ease: bot.ease * .8, smooth: .7 } }), this.botM, bones, {})); if (top) { A.push(this.skinned(SH.torsoGeo(this.sk, { y0: top.hang > .03 ? 1.30 : 1.46, y1: top.sleeve ? 3.07 : 2.99, cloth: { ease: top.ease, hang: top.hang, smooth: .72 } }), this.topM, bones, {})); }
  }
  // a limb or a piece of one. bones: the two nodes that move it. ends: 1 = rounded natural end, 0 = cut open
  limb(limb, u0, u1, bones, ends) {
    const p = { limb, u0, u1, bones, meshes: [], ends, born: this.clock(), dead: Infinity }, leg = limb[0] === 'l', { top, bot } = this.wear; p.geo = SH.limbGeo(this.sk, limb, { u0, u1, endA: ends[0], endB: ends[1] }); const m = this.skinned(p.geo, this.skinM, bones, { region: limb, limb, part: p }); this.pickable.push(m); p.meshes.push(m);
    const cloth = (a, b, o, mat) => { const x = Math.max(a, u0), y = Math.min(b, u1); if (y - x > .04) p.meshes.push(this.skinned(SH.limbGeo(this.sk, limb, { u0: x, u1: y, cloth: { ...o, cap: x <= .01 }, endA: 1 }), mat, bones, {})); };
    if (leg) { cloth(-.02, .34, { ease: .012, hug: .9 }, this.briefM); if (bot) cloth(-.02, bot.leg, { ease: bot.ease, flare: bot.flare, hug: .55, fold: .010, base: u => mix(.235, bot.leg > 1 ? .172 : .235, ss(.3, 1.7, u)) }, this.botM); } else if (top?.sleeve) cloth(-.02, top.sleeve, { ease: top.ease * .8, flare: top.sleeve < 1 ? .02 : 0, hug: .5, fold: top.sleeve > 1 ? .010 : .004, base: u => mix(.200, .150, ss(.1, 1.7, u)) * (top.hood ? 1.12 : 1) }, this.topM);
    this.parts.push(p); this.allParts.push(p); return p;
  }
  drop(p) { p.dead = this.clock(); this.parts = this.parts.filter(x => x !== p); for (const m of p.meshes) { m.userData.dead = this.clock(); m.visible = false; this.pickable = this.pickable.filter(x => x !== m); } this.changed = 1; }
  stump(node, limb, U, face) { const l = SH.limbLine(this.sk, limb), f = l.at(U), S = this.sk.S, g = SH.stumpGeo(f.p, f.t, f.F, f.O, a => SH.limbR(l.leg, cl(U, .02, 1.98), a / Math.PI * 180, this.sk.b) * S * .995, SH.boneR(l.leg, U) * S * .62, face), m = new THREE.Mesh(g, this.meatM); m.castShadow = true; m.frustumCulled = false; m.userData.born = this.clock(); node.add(m); this.stumps.push(m); return m; }

  // cut a limb at U (0 shoulder/hip, 1 elbow/knee, 2 wrist/ankle). gives back the names of the pieces that fell off
  sever(limb, U) {
    const p = this.parts.find(x => x.limb === limb && x.u0 < U && x.u1 >= Math.min(U, 1.999)); if (!p) return null; this.cutLog.push([limb, U]); const s = limb.at(-1), up = limb[0] === 'a' ? 'UA_' : 'TH_', lo = limb[0] === 'a' ? 'FA_' : 'SH_', end = limb[0] === 'a' ? 'HA_' : 'FT_', rd = this.rag, [b0, b1] = p.bones, n0 = b0.name, n1 = b1.name; let list;
    if (U > 1.90) { const seg = Object.values(rd.seg).find(x => x.name === end + s); if (!seg?.j) return null; list = rd.detach(end + s); if (!list) return null; this.drop(p); this.limb(limb, p.u0, 1.93, p.bones, [p.ends[0], 0]); this.stump(b1, limb, 1.93, 1); this.stump(this.nodes[end + s], limb, 1.96, -1); return list; }
    if (U < .16 && p.u0 === 0) { const seg = rd.seg[n0]; if (!seg?.j) return null; list = rd.detach(n0); this.drop(p); this.limb(limb, .10, p.u1, p.bones, [0, p.ends[1]]); this.stump(b0, limb, .10, -1); this.stump(this.nodes[seg.parent], limb, limb[0] === 'a' ? .085 : .06, 1); return list; }
    if (Math.abs(U - 1) < .07) U = 1.07; const upper = U < 1, name = upper ? n0 : n1, seg = rd.seg[name]; if (!seg) return null; const line = SH.limbLine(this.sk, limb), cutP = line.at(U).p, L = seg.c.clone().sub(seg.a), f = cl(cutP.clone().sub(seg.a).dot(L) / L.lengthSq(), .08, .92); this.boneWas.push({ n: name, kind: seg.kind, a: seg.a.clone(), c: seg.c.clone(), born: this.boneBorn[name] || 0, dead: this.clock() }); const r = rd.split(name, f), nn = this.node(r.id); this.boneBorn[name] = this.boneBorn[r.id] = this.clock(); this.drop(p);
    this.limb(limb, p.u0, U, upper ? [b0, b0] : [b0, b1], [p.ends[0], 0]); this.limb(limb, U, p.u1, upper ? [nn, b1] : [nn, nn], [0, p.ends[1]]); this.stump(this.nodes[name], limb, U, 1); this.stump(nn, limb, U, -1); return r.list;
  }
  // parts he was made without: cut them, then take the loose pieces out of the room
  start() { for (const [l, U] of this.def.cuts || []) { const list = this.sever(l, U); if (!list) continue; for (const n of list) { const s = this.rag.seg[n]; if (s) { this.rag.w.removeRigidBody(s.b); delete this.rag.seg[n]; for (const k in this.rag.seg) this.rag.seg[k].kids = this.rag.seg[k].kids.filter(x => x !== n); } if (this.nodes[n]) this.nodes[n].visible = false; } for (const p of [...this.parts]) if (p.limb === l && list.includes(p.bones[1].name) && list.includes(p.bones[0].name)) this.drop(p); } }
  behead() {
    const list = this.rag.detach('head'); if (!list) return null; this.torso(true); const S = this.sk.S, X = V(1, 0, 0), Z = V(0, 0, 1), Y = V(0, 1, 0), R = a => .235 * S; for (const [n, y, f] of [['chest', 3.155, 1], ['head', 3.075, -1]]) { const m = new THREE.Mesh(SH.stumpGeo(V(0, y * S, -.03 * S), Y, Z, X, R, .085 * S, f), this.meatM); m.frustumCulled = false; m.castShadow = true; m.userData.born = this.clock(); this.nodes[n].add(m); this.stumps.push(m); } return list;
  }
  // go through his trunk or head at any angle. P0 and N are in his resting pose. gives back what came off
  cleave(seg, P0, N) {
    const head = seg.startsWith('head'), L = head ? this.heads : this.hunks, h = L.find(x => !(x.dead < Infinity) && (x.head === seg || x.pel === seg || x.che === seg)); if (!h || h.planes.length >= 4) return null; const S = this.sk.S, rd = this.rag, n = N.clone().normalize(); let d = n.dot(P0); const geo = head ? this.headMesh.geometry : this.torsoMesh.geometry, p = geo.attributes.position, reg = head ? ['head'] : ['pel', 'che'].filter(k => h[k]), cnt = {}; for (const k of reg) cnt[k] = [[], []];
    for (let i = 0; i < p.count; i++) { const q = V(p.getX(i), p.getY(i), p.getZ(i)); if (!inside(q, h.planes)) continue; const k = reg.length === 1 ? reg[0] : q.y < 2.02 * S ? 'pel' : 'che'; cnt[k][n.dot(q) - d > 0 ? 1 : 0].push(q); }
    // the side that keeps its name is the one that holds the waist, or the neck for a head
    const key = head ? this.sk.J.neck : this.sk.J.spine, total = [0, 1].map(i => reg.reduce((a, k) => a + cnt[k][i].length, 0)); let turn = inside(key, h.planes, .02 * S) ? n.dot(key) - d > 0 : total[1] > total[0]; if (turn) { n.negate(); d = -d; for (const k of reg) cnt[k].reverse(); total.reverse(); } if (total[0] < 24 || total[1] < 24) return null; const o = outline(geo, n, d, h.planes); if (!o || o.area < .010 * S * S) return null;
    const A = {}, B = {}, off = q => n.dot(q) - d > 0, t = this.clock(); for (const k of reg) { const [a, b] = cnt[k], f = b.length / Math.max(1, a.length + b.length), name = h[k]; if (f < .07) A[k] = name; else if (f > .93) B[k] = name; else { const id = rd.cleave(name, [...a, ...o.pts], [...b, ...o.pts], off); this.node(id); this.from[id] = name; A[k] = name; B[k] = id; } }
    if (!head && h.pel && h.che) { const che = rd.seg[h.che]; if (B.che === h.che && A.pel && !B.pel && che.j) rd.unjoin(che); if (B.pel && B.che && B.che !== h.che) rd.link(B.che, B.pel, o.c.clone().addScaledVector(n, .05 * S).setY(this.sk.J.spine.y)); else if (B.pel && B.che === h.che) rd.link(h.che, B.pel, this.sk.J.spine.clone().addScaledVector(n, .1 * S)); }
    h.dead = t; const has = h.has, pa = [...h.planes, { n: n.clone(), d }], pb = [...h.planes, { n: n.clone().negate(), d: -d }], X = { ...A, planes: pa, born: t, dead: Infinity, has }, Y = { ...B, planes: pb, born: t, dead: Infinity, has }; L.push(X, Y); if (head) this.dressHead(h, X, Y, o, n); else { this.dressTrunk(h, X, o, n, 1); this.dressTrunk(h, Y, o, n, -1); for (const m of h.meshes) { m.userData.dead = t; m.visible = false; this.pickable = this.pickable.filter(x => x !== m); } }
    // anything no longer joined to his hips is not him any more
    const still = new Set(rd.under('pelvis')), list = Object.keys(rd.seg).filter(k => rd.seg[k].on && !still.has(k)); rd.letGo(list); this.changed = 1; return { list, A: X, B: Y, o, n, d };
  }
  dressTrunk(h, H, o, n, face) {
    const N = this.nodes, a = N[H.pel || H.che], b = N[H.che || H.pel], c = H.has(this.sk.J.neck) && this.rag.seg.head?.j ? N.head : b, bones = [a, b, c], S = this.sk.S; H.meshes = []; const add = (geo, mat, data, planes) => { const m = this.skinned(geo, cutMat(mat, planes), bones, { ...data, planes, hunk: H }); m.customDepthMaterial = cutShadow(planes); H.meshes.push(m); return m; };
    for (const m of h.meshes) { const u = m.userData, x = add(m.geometry, u.base || m.material, { region: u.region, torso: u.torso, base: u.base || m.material }, H.planes); if (u.region) this.pickable.push(x); } const g = torsoWeights(capGeo(o, n, face, S, 'torso'), S); add(g, this.openM, { base: this.openM, cap: 1 }, H.planes.slice(0, -1)); const bone = this.cutBones(o, n, face); if (bone) add(torsoWeights(bone, S), this.boneM ??= cuttable(new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: .5, emissive: '#e8dcc0', emissiveIntensity: .06 })), { base: this.boneM, cap: 1 }, H.planes.slice(0, -1));
  }
  // ends of ribs and spine standing in the cut
  cutBones(o, n, face) {
    const S = this.sk.S, L = [], f = n.clone().multiplyScalar(face), stub = (c, r) => { const e = V(hash(c.x * 90, 1) - .5, hash(c.y * 90, 2) - .5, hash(c.z * 90, 3) - .5).multiplyScalar(r * 1.2); L.push(tubeGeo([c.clone().addScaledVector(f, -.05 * S), c.clone(), c.clone().addScaledVector(f, r * .9).add(e)], [r, r * 1.02, r * .55], 7, 4)); }; const sp = [V(0, 1.45 * S, -.19 * S), V(0, 3.1 * S, -.17 * S)], e = sp[1].clone().sub(sp[0]), k = n.dot(e), d = n.dot(o.c); if (Math.abs(k) > 1e-4) { const t = (d - n.dot(sp[0])) / k; if (t > 0 && t < 1) stub(sp[0].clone().addScaledVector(e, t), .070 * S); } if (o.c.y > 2.0 * S && o.c.y < 2.95 * S) for (let i = 0; i < 11; i++) { const a = (i + .5) / 11 * 6.28318, r = o.reach(a) * .855, c = o.c.clone().addScaledVector(o.e1, Math.cos(a) * r).addScaledVector(o.e2, Math.sin(a) * r); if (c.y > 2.05 * S) stub(c, .024 * S); } return L.length ? merge(L) : null;
  }
  dressHead(h, A, B, o, n) {
    const N = this.nodes, na = N[A.head], nb = N[B.head], S = this.sk.S, t = this.clock(), O = this.sk.J.head, was = na.children.filter(m => m.isMesh && !(m.userData.dead <= t) && !m.userData.inner && (m.userData.region === 'head' || m === this.hair.mesh || m.userData.hair || m.userData.cap)), hollow = this.out.brain !== undefined ? 'hollow' : 'head'; const put = (node, H, geo, mat, data, pl) => { const m = new THREE.Mesh(geo, cutMat(mat, pl)); m.customDepthMaterial = cutShadow(pl); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData = { ...data, seg: H.head, born: t, planes: pl, base: mat }; node.add(m); return m; };
    for (const m of was) { const u = m.userData, mat = u.base || m.material; for (const [node, H] of [[na, A], [nb, B]]) { const x = put(node, H, m.geometry, mat, { region: u.region, hair: u.hair || m === this.hair.mesh ? 1 : 0, cap: u.cap }, u.cap ? [...(u.planes || []), H.planes.at(-1)] : H.planes); if (u.region) this.pickable.push(x); } u.dead = t; m.visible = false; this.pickable = this.pickable.filter(x => x !== m); }
    for (const [node, H, f] of [[na, A, 1], [nb, B, -1]]) put(node, H, capGeo(o, n, f, S, hollow), this.openM, { cap: 1 }, H.planes.slice(0, -1));
    // eyes and mouth go with the side they are on
    const F = this.face, d = n.dot(o.c), kill = x => x.traverse(m => { m.userData.dead = t; if (m.isMesh) m.visible = false; }), side = q => n.dot(V(q.x, q.y, q.z).multiplyScalar(S).add(O)) - d, g2 = new THREE.Group(); g2.position.copy(F.g.position); g2.scale.copy(F.g.scale); nb.add(g2); for (const s of 'LR') { const e = F.eyes[s]; if (e.g.parent === F.g && side(e.g.position) > 0) g2.add(e.g); if (Math.abs(side(e.g.position)) < .05 * S) kill(e.g); }
    const mp = F.mouth.position, sm = side(V(mp.x, mp.y, mp.z - .2)); if (sm > .30 * S) g2.add(F.mouth); else if (sm > -.30 * S) for (const c of [...F.mouth.children, ...F.jaw.children]) if (c.isMesh) { const w = c.position.clone().add(mp); if (c.parent === F.jaw) w.add(F.jaw.position); const x = side(w); if (Math.abs(c.scale.x) > .1 || x > -.02 * S) kill(c); }
  }
  // press a part flat along a direction in the world. k: how thick it is left, 1 = as it was
  squash(seg, dir, k) {
    const s = this.rag.seg[seg]; if (!s) return 1; const was = s.thin || 1; k = Math.max(.2, Math.min(was, k)); if (was - k < .05) return was; const ax = dir.clone().normalize().applyQuaternion(this.rag.rot(seg).invert()), c = s.hull && s.name.includes('#') ? s.a.clone().lerp(s.c, .5) : s.kind.length === 2 ? s.a.clone().lerp(s.c, .5) : s.rest.clone(), step = flatM(c, ax, k / was); s.thin = k; this.flat[seg] = step.clone().multiply(this.flat[seg] || new THREE.Matrix4()); this.rag.flatten(seg, step); return k;
  }
  // muscles get bigger while he trains, without building him again. each bone of the skin is widened around the middle of the limb
  grow(pump) {
    const b = SH.build(this.stats()), b0 = this.sk.b, S = this.sk.S, one = new THREE.Vector3(1, 1, 1), avg = (leg, u, B) => [0, 90, 180, 270].reduce((a, d) => a + SH.limbR(leg, u, d, B), 0), k = {}; for (const [n, leg, u, grp] of [['UA_', false, .5, 'arms'], ['FA_', false, 1.4, 'arms'], ['TH_', true, .5, 'legs'], ['SH_', true, 1.4, 'legs']]) k[n] = avg(leg, u, b) / avg(leg, u, b0) * (pump === grp ? BODY.pump : 1); const ch = 1 + (b.core.k / b0.core.k - 1) * .30 + (pump ? .01 : 0); if (this.grown && Object.keys(k).every(n => Math.abs(k[n] - this.grown[n]) < .004)) return; this.grown = k;
    const up = V(0, 1, 0), mats = {}; for (const n in k) for (const s of 'LR') { const g = this.rag.seg[n + s]; if (!g) continue; const q = new THREE.Quaternion().setFromUnitVectors(up, g.c.clone().sub(g.a).normalize()), at = new THREE.Matrix4().compose(g.a, q, new THREE.Vector3(k[n], 1, k[n])); mats[n + s] = at.multiply(new THREE.Matrix4().compose(g.a, q, one).invert()); } mats.chest = new THREE.Matrix4().makeScale(ch, 1, ch); void S;
    this.group.traverse(o => { if (o.isSkinnedMesh) o.skeleton.bones.forEach((x, i) => { if (mats[x.name]) o.skeleton.boneInverses[i].copy(mats[x.name]); }); });
  }
  spawn(world, R, at, yaw) { this.rag = new Ragdoll(R, world, this.sk, this.mass).spawn(at, yaw); this.sync(0); return this; }

  sync(dt) {
    this.stamp = (this.stamp || 0) + 1; const M = new THREE.Matrix4(), one = V(1, 1, 1); for (const n in this.rag.seg) { const s = this.rag.seg[n], o = this.nodes[n]; if (!o) continue; const q = q4(s.b.rotation()), p = v3(s.b.translation()).sub(s.rest.clone().applyQuaternion(q)); o.matrix.compose(p, q, one); if (this.flat[n]) o.matrix.multiply(this.flat[n]); o.matrixWorldNeedsUpdate = true; }
    const h = this.rag.seg.head; if (h && dt > 0) { const v = v3(h.b.linvel()), a = v.clone().sub(this.hv || v).divideScalar(dt); this.hv = v; const q = q4(h.b.rotation()).invert(), f = a.multiplyScalar(-1).add(V(0, -9.8, 0)).applyQuaternion(q).add(V(0, 9.8, 0)).clampLength(0, 60).multiplyScalar(.012 * this.sk.S * 2.2); this.swingV.addScaledVector(f.sub(this.swing), Math.min(1, dt * 120) * .55).multiplyScalar(Math.exp(-dt * 7)); this.swing.addScaledVector(this.swingV, Math.min(1, dt * 14)).clampLength(0, .22); this.hair.uSway.value.copy(this.swing); }
  }
  headless(on) { this.headNode.visible = !on; }
  // what is under this ray: which piece, and where on the resting body
  pick(ray) {
    if (this.pickAt !== this.stamp) { this.group.updateMatrixWorld(); this.pickAt = this.stamp; } const hits = cast(ray, this.pickable, this.stamp); const at = h => { const p = h.object.geometry.attributes.position, b = h.barycoord || V(1, 0, 0), a = i => V(p.getX(i), p.getY(i), p.getZ(i)); return a(h.face.a).multiplyScalar(b.x).addScaledVector(a(h.face.b), b.y).addScaledVector(a(h.face.c), b.z); }, h = hits.find(x => !x.object.userData.planes || inside(at(x), x.object.userData.planes)); if (!h) return null; const m = h.object, rest = at(h), d = m.userData; let seg = d.seg, u = 0; if (d.torso) { const H = d.hunk || this.hunks[0]; seg = rest.y > 2.02 * this.sk.S ? H.che || H.pel : H.pel || H.che; } else if (d.limb) { u = cl(SH.limbU(SH.limbLine(this.sk, d.limb), rest), d.part.u0, d.part.u1); seg = d.part.bones[u > 1 ? 1 : 0].name; }
    const n = h.world ? h.face.normal : h.face.normal.clone().transformDirection(m.matrixWorld); return { seg, rest, point: h.point, normal: n, limb: d.limb, u, region: d.region, dist: h.distance };
  }
  // nearest place on his skin to a world point that touched one of his pieces
  place(seg, world) { const s = this.rag.seg[seg], r = this.rag.toRest(seg, world), k = s.kind, S = this.sk.S, reg = segRegion(seg); if (k.length === 2 && k !== 'HA' && k !== 'FT') { const l = SH.limbLine(this.sk, reg), u = cl(SH.limbU(l, r), 0, 2), f = l.at(u), d = r.clone().sub(f.p); d.addScaledVector(f.t, -d.dot(f.t)); if (d.lengthSq() < 1e-8) d.copy(f.O); d.normalize(); const a = Math.atan2(d.dot(f.O), d.dot(f.F)) * 57.3; return { rest: f.p.clone().addScaledVector(d, SH.limbR(l.leg, u, a, this.sk.b) * S), limb: reg, u, region: reg }; }
    if (k === 'head') { const d = r.clone().sub(this.sk.J.head).normalize(); return { rest: SH.headAt(d, this.B).multiplyScalar(S).add(this.sk.J.head), region: reg, u: 0 }; } if (k === 'chest' || k === 'pelvis') { const y = cl(r.y / S, 1.2, 3.1), a = Math.atan2(r.x, r.z), q = SH.torsoR(y, a * 57.3, this.sk.b) * S; return { rest: V(Math.sin(a) * q, y * S, Math.cos(a) * q - .02 * S), region: reg, u: 0 }; } return { rest: r, region: reg, u: k === 'HA' || k === 'FT' ? 2 : 0 }; }
  dispose() { this.rag?.remove(); this.env.scene.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); o.skeleton?.dispose(); }); this.wounds.dispose(); }
}
import { merge as SH_merge0 } from './math.js';
import { cast } from './fastcast.js';
const SH_merge = (...g) => SH_merge0(g);

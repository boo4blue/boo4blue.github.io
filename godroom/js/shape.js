// The shape of the body, built from his stats: limbs out of real muscles, a torso, a sculpted head, ears, hands and feet.
// Everything is made in the resting pose (arms out a little, facing +z). 'L' is -x, 'R' is +x.
import * as THREE from 'three';
import { V, cl, mix, ss, RAD, gridGeo, tubeGeo, merge, outward, hash } from './math.js';
import { BODY } from './tuning.js';

// where each body part sits on the skin map (x, y, width, height from 0 to 1)
export const MAP = { head: [0, 0, .5, .5], torso: [.5, 0, .5, .5], armL: [0, .5, .25, .36], armR: [.25, .5, .25, .36], legL: [.5, .5, .25, .36], legR: [.75, .5, .25, .36], handL: [0, .86, .25, .14], handR: [.25, .86, .25, .14], footL: [.5, .86, .25, .14], footR: [.75, .86, .25, .14] };
export const mapUV = (part, u, v) => { const [x, y, w, h] = MAP[part], e = .0015; return [x + e + cl(u, 0, 1) * (w - 2 * e), y + e + cl(v, 0, 1) * (h - 2 * e)]; };

// a muscle twice as strong is about 1.41 times as wide; past a strongman it slows down
export const muscleWidth = s => Math.min(3.0, s <= 4 ? Math.sqrt(Math.max(.15, s)) : 2 * (s / 4) ** .3);
export const build = s => { const one = k => { const w = muscleWidth(k); return { k: w, g: w - 1 }; }; const f = cl(s.fat, 0, 4), arms = one(s.arms), legs = one(s.legs), core = one((s.core + s.arms) / 2); return { arms, legs, core, f, f1: Math.max(0, f - 1), thin: Math.max(0, 1 - f), tone: cl((core.k - .85) - (f - 1) * .55, 0, 1.4) }; };

// where the joints are, in metres
export function skeleton(s) {
  const S = s.height / BODY.rigHeight, b = build(s), a = BODY.armOut * RAD, J = {}, wide = .10 * b.core.g + .05 * b.f1;
  const P = (x, y, z = 0) => V(x * S, y * S, z * S);
  Object.assign(J, { pelvis: P(0, 1.52), spine: P(0, 1.98, -.02), chest: P(0, 2.55), neck: P(0, 3.12, -.02), head: P(0, 3.94, 0) });
  for (const [s1, d] of [['L', -1], ['R', 1]]) {
    const sh = P(d * (.58 + wide), 2.86, -.01), dir = V(d * Math.sin(a), -Math.cos(a), 0);
    J['sh' + s1] = sh; J['el' + s1] = sh.clone().addScaledVector(dir, .70 * S); J['wr' + s1] = sh.clone().addScaledVector(dir, 1.36 * S); J['hd' + s1] = sh.clone().addScaledVector(dir, 1.62 * S);
    J['hip' + s1] = P(d * .235, 1.40); J['kn' + s1] = P(d * .255, .82, .015); J['an' + s1] = P(d * .265, .22, -.01); J['ft' + s1] = P(d * .275, .09, .10);
  }
  return { S, J, b, armDir: d => V(d * Math.sin(a), -Math.cos(a), 0) };
}

// ---- limbs. u: 0 shoulder or hip, 1 elbow or knee, 2 wrist or ankle. angle 0 = front, 90 = outside
// [angle, from u, to u, thickest at u, distance from bone, thickness, how much it grows with strength]
const ARM = [[38, -.30, .62, .10, .062, .066, 1.05], [92, -.32, .66, .12, .066, .070, 1.1], [146, -.30, .60, .10, .060, .064, 1], [2, .16, 1.04, .60, .062, .058, 1], [-32, .18, 1, .58, .052, .050, 1], [72, .46, 1.10, .78, .046, .046, .8], [212, .04, .96, .42, .060, .054, 1], [150, .12, .98, .44, .060, .054, 1], [184, .40, 1, .70, .046, .044, .8], [48, .76, 1.80, 1.14, .052, .050, .9], [-38, .94, 1.86, 1.24, .050, .050, .85], [-88, .96, 1.84, 1.28, .046, .044, .8], [122, .95, 1.86, 1.22, .050, .048, .85], [178, .97, 1.84, 1.26, .044, .042, .8]];
const LEG = [[168, -.42, .30, -.06, .10, .105, .8], [2, -.05, 1, .42, .078, .068, .72], [58, .04, 1.02, .52, .076, .066, .72], [-52, .22, 1.04, .76, .070, .056, .72], [-108, -.12, .66, .16, .080, .068, .7], [150, .02, 1.10, .50, .070, .062, .85], [208, .02, 1.10, .52, .068, .062, .85], [0, .88, 1.12, 1, .064, .052, .1], [204, .94, 1.74, 1.27, .072, .064, .85], [154, .94, 1.68, 1.24, .068, .060, .85], [180, 1.10, 1.92, 1.50, .050, .050, .7], [26, 1.02, 1.88, 1.26, .048, .044, .6], [88, 1.02, 1.86, 1.32, .048, .040, .6]];
const bell = (m, u) => { const [, a, b, p] = m; if (u <= a || u >= b) return 0; const x = u < p ? (u - a) / (p - a) * .5 : .5 + (u - p) / (b - p) * .5; return Math.sin(Math.PI * x) ** .85; };
export const boneR = (leg, u) => leg ? mix(.080, .066, ss(0, .7, u)) + .036 * Math.exp(-(((u - 1) / .14) ** 2)) + .012 * Math.exp(-(((u - 2) / .16) ** 2)) : mix(.066, .052, ss(0, .7, u)) + .024 * Math.exp(-(((u - 1) / .12) ** 2)) + .016 * Math.exp(-(((u - 2) / .16) ** 2));
const fatAt = (leg, u, a, b) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), up = 1 - ss(leg ? 1.15 : .95, leg ? 1.95 : 1.8, u); const lay = leg ? (.022 + .012 * up * (1 - .5 * c)) : (.014 + .012 * up * (1 - .6 * c)); return lay * Math.min(1, b.f) + b.f1 * (leg ? mix(.030, .088, up) * (1 + .25 * -s * (u < 1)) : mix(.022, .060, up) * (1 - .45 * c)); };
export const limbR = (leg, u, a, b) => { const m0 = leg ? b.legs : b.arms, r0 = boneR(leg, u) * (1 + .10 * m0.g), q = 52 / Math.max(1, m0.k * .8); let S = Math.exp(q * r0); for (const m of leg ? LEG : ARM) { const B = bell(m, u); if (B <= 0) continue; const G = m0.k ** m[6], o = r0 * .45 + m[4] * G * B, R = m[5] * G * B + r0 * .3, d = (a - m[0]) * RAD, c = Math.cos(d), D = R * R - o * o * (1 - c * c); if (D <= 0) continue; const e = o * c + Math.sqrt(D); if (e > 0) S += Math.exp(q * e); } return Math.log(S) / q - .012 * (1 - b.tone * .5) + fatAt(leg, u, a, b) + (leg ? .012 : .020 * ss(1.78, 2, u) * Math.abs(Math.sin(a * RAD)) + .010); };

// the line down the middle of a limb
export const limbLine = (sk, limb) => { const leg = limb[0] === 'l', s = limb.at(-1), J = sk.J, A = leg ? J['hip' + s] : J['sh' + s], B = leg ? J['kn' + s] : J['el' + s], C = leg ? J['an' + s] : J['wr' + s], d = s === 'L' ? -1 : 1; const T1 = B.clone().sub(A).normalize(), T2 = C.clone().sub(B).normalize(); return { leg, d, A, B, C, L1: A.distanceTo(B), L2: B.distanceTo(C), at: u => { const p = u <= 1 ? A.clone().lerp(B, u) : B.clone().lerp(C, u - 1), t = T1.clone().lerp(T2, ss(.8, 1.2, u)).normalize(), F = V(0, 0, 1).addScaledVector(t, -t.z).normalize(), O = V().crossVectors(t, F); if (O.x * d < 0) O.negate(); return { p, t, F, O }; } }; };
export const limbU = (line, p) => { const g = (a, b) => { const e = b.clone().sub(a), l = e.lengthSq(); return p.clone().sub(a).dot(e) / l; }; const u1 = g(line.A, line.B); if (u1 <= 1) return u1; return 1 + cl(g(line.B, line.C), 0, 1.2); };

const LU = [0, .06, .13, .21, .3, .4, .5, .6, .7, .79, .87, .94, 1, 1.06, 1.13, 1.21, 1.3, 1.4, 1.5, 1.62, 1.74, 1.87, 2];
// a limb, or a piece of one between u0 and u1. ease/loose make it a sleeve or trouser leg over the same shape
export function limbGeo(sk, limb, { u0 = 0, u1 = 2, seg = 30, cloth, endA = 1, endB = 1 } = {}) {
  const line = limbLine(sk, limb), S = sk.S, us = [u0, ...LU.filter(u => u > u0 + .015 && u < u1 - .015), u1], rows = [];
  const R = (u, a) => { const r = limbR(line.leg, u, a, sk.b); if (!cloth) return r; let m = 0; for (let i = 0; i < 6; i++) m += limbR(line.leg, u, i * 60, sk.b); m /= 6; const base = cloth.base ? cloth.base(u) : 0, k = mix(m, r, cloth.hug ?? .6) + cloth.ease + (cloth.flare || 0) * ss(u1 - .25, u1, u); return Math.max(r + .012, Math.log(Math.exp(34 * k) + Math.exp(34 * base)) / 34) + (cloth.fold || 0) * Math.sin(u * 31 + Math.cos(a * RAD) * 2.2) * ss(.4, 1, u) * (1 + 1.6 * Math.exp(-(((u - 1) / .18) ** 2))); };
  if (endA && (!cloth || cloth.cap)) for (let i = 0; i < 5; i++) { const h = Math.PI / 2 * i / 5; rows.push([u0, -Math.cos(h) * .85, Math.max(.001, Math.sin(h))]); }
  for (const u of us) rows.push([u, 0, 1]);
  if (endB && !cloth) for (let i = 4; i >= 0; i--) { const h = Math.PI / 2 * i / 5; rows.push([u1, Math.cos(h) * .5, Math.max(.001, Math.sin(h))]); }
  const cache = {}, ring = u => cache[u] ??= (() => { const f = line.at(u), r = [...Array(seg + 1)].map((_, j) => R(u, 180 + j / seg * 360) * S); return { f, r, m: r.reduce((a, b) => a + b) / r.length }; })();
  const g = gridGeo(rows.length - 1, seg, (i, j) => { const [u, o, k] = rows[i], { f, r, m } = ring(u), a = (180 + j / seg * 360) * RAD, c = Math.cos(a) * r[j] * k, s = Math.sin(a) * r[j] * k; return [f.p.x + f.t.x * o * m + f.F.x * c + f.O.x * s, f.p.y + f.t.y * o * m + f.F.y * c + f.O.y * s, f.p.z + f.t.z * o * m + f.F.z * c + f.O.z * s]; }, (i, j) => mapUV(limb, j / seg, (rows[i][0] + rows[i][1] * .10 + .12) / 2.24));
  const mid = line.at((u0 + u1) / 2).p; outward(g, mid);
  // which bone moves which point: 0 upper, 1 lower
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), us2 = new Float32Array(n); for (let i = 0; i < rows.length; i++) for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j, u = rows[i][0], a = (180 + j / seg * 360) * RAD, fr = Math.cos(a) * (line.leg ? -1 : 1), w = ss(.80 + .10 * fr * -1, 1.20 - .04 * fr, u); si[k * 4 + 1] = 1; sw[k * 4] = 1 - w; sw[k * 4 + 1] = w; us2[k] = u; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
// what you see on the end of a cut limb or neck: bone, marrow, muscle, fat, skin. face = +1 looks along t
export function stumpGeo(center, t, F, O, radius, bone, face = 1, seg = 30) {
  const rr = [0, .5, .98, 1.02, 1.6, 2.3, 3], NR = 9, P = [], N = [], U = [], ix = [], n = t.clone().multiplyScalar(face);
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28318, r = radius(a), k = i / NR, bb = bone / r, inb = k * r < bone; const rad = k * r, h = inb ? .012 + .006 * hash(j % seg, i) : (.004 * (hash(j % seg, i + 9) - .5) - .010 * ss(bb, 1, k) * (1 - ss(.9, 1, k))); P.push(center.x + F.x * Math.cos(a) * rad + O.x * Math.sin(a) * rad + n.x * h, center.y + F.y * Math.cos(a) * rad + O.y * Math.sin(a) * rad + n.y * h, center.z + F.z * Math.cos(a) * rad + O.z * Math.sin(a) * rad + n.z * h); U.push(k, bb); }
  const w = seg + 1; for (let i = 0; i < NR; i++) for (let j = 0; j < seg; j++) { const a = i * w + j, b = a + w; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); const q = g.attributes.normal; let s = 0; for (let i = 0; i < q.count; i++) s += q.getX(i) * n.x + q.getY(i) * n.y + q.getZ(i) * n.z; if (s < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const y = x[i]; x[i] = x[i + 1]; x[i + 1] = y; } g.computeVertexNormals(); } return g;
}

// ---- torso
const TOR = [[24, 2.80, 40, .30, .070, 1], [26, 2.62, 24, .10, .025, 1], [9, 2.38, 9.5, .105, .026, 0], [9, 2.17, 9.5, .105, .028, 0], [9, 1.96, 9.5, .11, .026, 0], [52, 2.02, 30, .36, .040, 1], [66, 2.42, 18, .22, .030, 0], [104, 2.56, 50, .50, .20, 1], [152, 2.82, 26, .24, .065, 1], [168, 2.0, 13, .50, .050, 1], [160, 3.04, 60, .24, .075, 1], [88, 2.82, 34, .30, .15, 1], [150, 1.50, 36, .27, .050, 1]];
const bump = (da, dy, w, h) => { const e = (da / w) ** 2 + (dy / h) ** 2; return e >= 1 ? 0 : (1 - e) ** 1.15; };
const PROF = [[1.16, .30, .24], [1.28, .43, .34], [1.42, .475, .372], [1.60, .465, .36], [1.80, .438, .335], [2.0, .43, .325], [2.25, .455, .34], [2.5, .52, .365], [2.72, .565, .368], [2.88, .545, .335], [2.99, .455, .29], [3.07, .33, .245], [3.14, .245, .215], [3.24, .212, .200], [3.40, .205, .198]];
const prof = (y, i) => { for (let k = 1; k < PROF.length; k++) if (y <= PROF[k][0]) { const a = PROF[k - 1], c = PROF[k], u = (y - a[0]) / (c[0] - a[0]), z = PROF[Math.max(0, k - 2)], e = PROF[Math.min(PROF.length - 1, k + 1)]; return .5 * ((2 * a[i]) + (-z[i] + c[i]) * u + (2 * z[i] - 5 * a[i] + 4 * c[i] - e[i]) * u * u + (-z[i] + 3 * a[i] - 3 * c[i] + e[i]) * u ** 3); } return PROF.at(-1)[i]; };
export const torsoR = (y, deg, b, smooth = 0) => {
  const a = deg * RAD, rx = prof(y, 1), rz = prof(y, 2), p = 2.25, s = Math.abs(Math.sin(a)), c = Math.abs(Math.cos(a)); let r = (((s / rx) ** p + (c / rz) ** p) ** (-1 / p)), A = Math.abs(((deg + 180) % 360 + 360) % 360 - 180), o = 0, det = 0;
  for (const m of TOR) { const v = bump(A - m[0], y - m[1], m[2], m[3]) * m[4]; if (m[5]) o += v * b.core.g + v * .22; else det += v * (b.tone * 1.1 + .10 * (1 - Math.min(1, b.f1 * 2))); }
  det -= .022 * (b.tone + .25) * Math.exp(-((A / 6) ** 2)) * ss(1.6, 1.9, y) * (1 - ss(2.85, 3, y)) * (1 - Math.min(1, b.f1));
  const e = (w, c0, h, p0 = 0) => Math.exp(-(((A - p0) / w) ** 2)) * Math.exp(-(((y - c0) / h) ** 2));
  o += b.f1 * (.27 * e(62, 1.92, .42) + .17 * e(48, 1.80, .36, 95) + .085 * e(50, 2.68, .24, 28) + .10 * e(60, 2.25, .5, 180) + .12 * e(70, 1.52, .24, 150) + .035 * (1 - ss(2.9, 3.2, y)));
  o -= b.thin * (.070 * (1 - ss(2.9, 3.2, y)) + .05 * e(70, 2, .25)); if (b.thin > .3 && y > 2.15 && y < 2.8) det += .012 * (b.thin - .3) * Math.sin(y * 42) * ss(15, 40, A);
  det += .008 * Math.exp(-(((A - 26) / 5) ** 2 + ((y - 2.70) / .035) ** 2)); if (y > 3.05) o += .05 * b.core.g + .04 * b.f1;
  det -= .012 * Math.exp(-((A / 3.2) ** 2 + ((y - 1.90) / .035) ** 2));
  return r + o + det * (1 - smooth);
};
export function torsoGeo(sk, { y0 = 1.10, y1 = 3.40, seg = 44, cloth } = {}) {
  const S = sk.S, rows = [], n = cloth ? 22 : 40; if (!cloth || y0 <= 1.16) for (let i = 0; i < 5; i++) { const h = Math.PI / 2 * i / 5; rows.push([1.16, -.07 * Math.cos(h), Math.max(.001, Math.sin(h))]); } for (let i = 0; i <= n; i++) rows.push([mix(Math.max(1.16, y0), y1, i / n), 0, 1]); if (!cloth) rows.push([y1, .02, .6], [y1, .03, .001]);
  const zc = y => -.02 * ss(1.8, 2.4, y) - .02 * ss(2.9, 3.2, y);
  const g = gridGeo(rows.length - 1, seg, (i, j) => { const [y, o, k] = rows[i], deg = 180 + j / seg * 360, a = deg * RAD; let r = torsoR(y, deg, sk.b, cloth ? cloth.smooth ?? .7 : 0); if (cloth) { let e = cloth.ease; const low = 1 - ss(1.75, 2.35, y); if (cloth.hang) { const w = torsoR(2.05, deg, sk.b, .8); r = mix(r, Math.max(r, w * mix(.97, 1.03, ss(1.9, 1.3, y))), low); e += cloth.hang * low + .012 * low * Math.sin(a * 7 + y * 3); } e *= mix(1, .35, ss(3.0, 3.12, y)); r += e + .006 * Math.sin(y * 24 + Math.sin(a * 2) * 2) * (cloth.fold ?? 1) * (1 - ss(2.9, 3.1, y)); } r *= k; return [Math.sin(a) * r * S, (y + o) * S, (Math.cos(a) * r + zc(y)) * S]; }, (i, j) => mapUV('torso', j / seg, (rows[i][0] + rows[i][1] - 1.06) / 2.38));
  outward(g, V(0, 2.2 * S, 0)); const c = g.attributes.position.count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4); for (let i = 0; i < rows.length; i++) for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j, y = rows[i][0], w = ss(1.68, 2.24, y), h = ss(3.08, 3.36, y) * .75; si[k * 4 + 1] = 1; si[k * 4 + 2] = 2; sw[k * 4] = 1 - w; sw[k * 4 + 1] = w * (1 - h); sw[k * 4 + 2] = w * h; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}

// ---- head: the same sculpted face as the movie. Head units are centred on the head; multiply by S and add J.head
export const HR = [.9, .89, .85], PW = 2.35;
export const FACE = { nose: .92, noseW: 1, bridge: 1, brow: 1, cheek: 1, chin: 1, ear: 1, crease: .15, es: 1, jaw: 0, phil: .45, hollow: 0, jowl: 0, bag: 0, eyeX: 0, eyeY: 0 };
const g2 = (a, b) => Math.exp(-(a * a + b * b)), band = (y, a, b, s) => ss(a - s, a + s, y) * (1 - ss(b - s, b + s, y));
const nose = (x, y, B) => { const a = Math.abs(x) / B.noseW, t = cl((.30 - y) / .47, 0, 1), br = mix(.006, .088, t ** 1.5) * Math.exp(-((a / mix(.085, .088, t)) ** 2)) * (1 - ss(.20, .38, y)) * ss(-.27, -.19, y) * B.bridge, d = (a / .122) ** 2 + ((y + .165) / .108) ** 2, tip = .150 * Math.exp(-(d ** 2.1)), e = ((a - .100) / .050) ** 2 + ((y + .196) / .052) ** 2, al = .080 * Math.exp(-(e ** 1.3)), p = 4; return B.nose * ((br ** p + tip ** p + al ** p) ** (1 / p) - .050 * g2((a - .052) / .024, (y + .248) / .018)); };
const rest = (x, y, B) => { const a = Math.abs(x), r = Math.sqrt(((a - .335 - B.eyeX) / (.250 * B.es)) ** 2 + ((y - .02 - B.eyeY) / (.318 * B.es)) ** 2), up = ss(-.10, .10, y); return B.brow * (.040 * g2((a - .36) / .25, (y - .44) / .10) + .012 * g2(a / .12, (y - .38) / .10)) + B.crease * (-.010 * Math.exp(-(((r - 1.08) / .10) ** 2)) + .012 * Math.exp(-(((r - 1.20) / .12) ** 2)) * (.25 + .75 * up)) + B.jaw * .05 * g2((a - .60) / .16, (y + .62) / .15) + B.cheek * (.060 * g2((a - .55) / .22, (y + .34) / .17)) - .020 * g2((a - .76) / .13, (y - .16) / .20) + .030 * g2(a / .27, (y + .47) / .17) - .026 * g2(a / .14, (y + .635) / .042) + B.chin * .070 * g2(a / .20, (y + .775) / .11) + .022 * g2((a - .60) / .16, (y + .56) / .14) - B.hollow * (.075 * g2((a - .57) / .15, (y + .42) / .13) + .050 * g2((a - .73) / .12, (y - .20) / .18)) + B.jowl * .080 * g2((a - .50) / .15, (y + .68) / .105) + B.bag * .034 * g2((a - .34) / .19, (y + .365) / .045) + (-.008 * Math.exp(-((a / .024) ** 2)) + .006 * Math.exp(-(((a - .050) / .024) ** 2))) * band(y, -.40, -.300, .03) * B.phil; };
const hn = (x, y, z) => V(Math.sign(x) * (Math.abs(x / HR[0]) ** (PW - 1)) / HR[0], Math.sign(y) * (Math.abs(y / HR[1]) ** (PW - 1)) / HR[1], Math.sign(z) * (Math.abs(z / HR[2]) ** (PW - 1)) / HR[2]).normalize();
export const headAt = (d, B) => { const e = (Math.abs(d.x / HR[0]) ** PW + Math.abs(d.y / HR[1]) ** PW + Math.abs(d.z / HR[2]) ** PW) ** (1 / PW), p = d.clone().divideScalar(e || 1), w = ss(.02, .30, p.z); if (w > 0) { const n = hn(p.x, p.y, p.z), h = nose(p.x, p.y, B) * w, r = rest(p.x, p.y, B) * w; p.addScaledVector(n, r); p.z += h; } return p; };
const hz = (x, y) => { const q = 1 - Math.abs(x / HR[0]) ** PW - Math.abs(y / HR[1]) ** PW; return q <= 0 ? 0 : HR[2] * q ** (1 / PW); };
export const faceZ = (x, y, B) => { const z = hz(x, y); if (z <= .05) return z; const n = hn(x, y, z), w = ss(.02, .30, z); return z + w * (nose(x, y, B) + rest(x, y, B) / Math.max(.45, n.z)); };
export function headGeo(sk, B, low) {
  const R = low ? 40 : 104, C = low ? 48 : 112, S = sk.S, O = sk.J.head, ang = i => { const k = i / R; return Math.PI * (k * .62 + .38 * k ** 2.2); };
  const g = gridGeo(R, C, (i, j) => { const a = Math.max(1e-4, Math.min(Math.PI - 1e-4, ang(i))), h = j / C * 6.28318, p = headAt(V(Math.sin(a) * Math.cos(h), Math.sin(a) * Math.sin(h), Math.cos(a)), B); return [p.x * S + O.x, p.y * S + O.y, p.z * S + O.z]; }, (i, j) => { const h = j / C * 6.28318, r = .497 * i / R; return mapUV('head', .5 + r * Math.cos(h), .5 + r * Math.sin(h)); });
  return outward(g, O);
}
export function earGeo(sk, side, B) {
  const NR = 18, NA = 44, R = a => { const c = Math.cos(a), s = Math.sin(a); return [(.135 + .030 * ss(-.2, 1, s)) * (c > 0 ? .86 : 1.12), (s > 0 ? .235 : .225) * (1 - .05 * c)]; };
  const H = (r, a) => { const c = Math.cos(a), s = Math.sin(a), lobe = ss(-.55, -.88, s), back = ss(.45, -.25, c), rim = (1 - lobe) * (.35 + .65 * Math.max(back, ss(.1, .6, s))); let h = .018; h += .052 * rim * Math.exp(-(((r - .86) / .085) ** 2)); h -= .022 * (1 - lobe) * Math.exp(-(((r - .68) / .075) ** 2)); h += .040 * (1 - lobe) * back * Math.exp(-(((r - .50 - .05 * s) / .085) ** 2)); h -= .075 * Math.exp(-((r / .34) ** 2)); h += .055 * Math.exp(-(((r * c - .42) / .13) ** 2 + ((r * s + .06) / .20) ** 2)); h += .028 * lobe * Math.exp(-(((r - .72) / .22) ** 2)); return h * (1 - ss(.93, 1, r)); };
  const S = sk.S, O = sk.J.head, e = new THREE.Euler(-.10, side * -.30, 0), one = f => gridGeo(NR, NA, (i, j) => { const r = i / NR, a = j / NA * 6.28318, [x, y] = R(a), px = r * Math.cos(a) * x, yy = r * Math.sin(a) * y, p = V(side * (f ? .030 + H(r, a) : -.055 * Math.sqrt(1 - r * r) + .012) - side * .10 * px, yy, px).multiplyScalar(B.ear).applyEuler(e); return [(p.x + side * .885) * S + O.x, (p.y - .05) * S + O.y, (p.z - .03) * S + O.z]; }, (i, j) => { const h = j / NA * 6.28318, r = .062 * i / NR; return mapUV('head', (side < 0 ? .07 : .93) + r * Math.cos(h), (f ? .07 : .93) + r * Math.sin(h)); });
  const c = V(side * .885 * S + O.x, -.05 * S + O.y, O.z - .03 * S), a = one(1), b = one(0); const fix = (g, d) => { const n = g.attributes.normal, k = (Math.floor(NR / 2)) * (NA + 1); return n.getX(k) * d < 0 ? (() => { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; return g; })() : g; };
  return merge([fix(a, side), fix(b, -side)]);
}

// ---- hands and feet
const CURL = { relax: { c: [.22, .28, .34, .4], t: [.2, .45], sp: .5 }, fist: { c: [1, 1, 1, 1], t: [1, .1], sp: .1 }, open: { c: [0, 0, 0, .04], t: [0, 1], sp: 1.5 } };
function handOne(sk, s1, pose) {
  const P = CURL[pose], d = s1 === 'L' ? -1 : 1, S = sk.S, O = sk.J['wr' + s1], y = sk.armDir(d), z = V(0, 0, 1), x = V().crossVectors(y, z), b = 1 + .10 * sk.b.arms.g + .10 * sk.b.f1, side = 1, G = [];
  // hand space: y down the fingers, z the palm side, thumb forward. the palm faces his thigh
  const to = (X, Y, Z) => O.clone().addScaledVector(y, Y * S * .92).addScaledVector(z, X * S * b).addScaledVector(x, -d * Z * S * b * (1)), rect = [.0, .0];
  const palm = [[-.05, .078, .062], [.04, .098, .066], [.12, .142, .076], [.24, .176, .082], [.34, .168, .070], [.40, .12, .045], [.415, .02, .01]];
  G.push(gridGeo(palm.length * 2 - 2, 18, (i, j) => { const k = i / 2, a = Math.floor(Math.min(palm.length - 1.001, k)), u = k - a, r = [0, 1, 2].map(q => mix(palm[a][q], palm[a + 1][q], u)), h = j / 18 * 6.28318; return to(Math.cos(h) * r[1], r[0], Math.sin(h) * r[2]).toArray(); }, (i, j) => mapUV('hand' + s1, .02 + .30 * j / 18, i / (palm.length * 2 - 2))));
  const L = [.33, .37, .34, .26]; for (let i = 0; i < 4; i++) { const px = (1.5 - i) * .088, sp = (1.5 - i) * .09 * P.sp, k = P.c[i]; let a = 0; const p = V(px, .35 - Math.abs(i - 1.2) * .012, 0), pts = [V(px * .9, .24, 0), p.clone()]; for (const [q, b2] of [[.42, k * 1.55], [.33, k * 1.75], [.25, k * 1.1]]) { a += b2; p.add(V(Math.sin(sp) * Math.cos(Math.min(a, 1.57)), Math.cos(a), Math.sin(a)).multiplyScalar(L[i] * q * 1.1)); pts.push(p.clone()); } const keep = 2 + (sk.stub?.[s1]?.[i] ?? 3); G.push(tubeGeo(pts.slice(0, keep).map(v => to(v.x, v.y, v.z)), [.056, .061, .059, .055, .046].slice(0, keep).map(r => r * S * b), 9, 12, 1, (u, v) => mapUV('hand' + s1, .34 + i * .125 + v * .115, u))); }
  const [tc, ts] = P.t, kt = 2 + (sk.stub?.[s1]?.[4] ?? 2); G.push(tubeGeo([V(.1, .06, .02), V(.17 + ts * .05, .14, .05), V(.2 + ts * .13 - tc * .08, .27, .06 + tc * .12), V(.21 + ts * .24 - tc * .3, .4 - tc * .1, .06 + tc * .14)].slice(0, kt).map(v => to(v.x, v.y, v.z)), [.070, .074, .064, .050].slice(0, kt).map(r => r * S * b), 9, 11, 1, (u, v) => mapUV('hand' + s1, .85 + v * .14, u)));
  outward(G[0], to(0, .2, 0)); return merge(G);
}
export function handGeo(sk, s1) { const a = handOne(sk, s1, 'relax'), f = handOne(sk, s1, 'fist'), o = handOne(sk, s1, 'open'); a.morphAttributes.position = [f.attributes.position, o.attributes.position]; a.morphAttributes.normal = [f.attributes.normal, o.attributes.normal]; return a; }
export function footGeo(sk, s1) {
  const S = sk.S, O = sk.J['an' + s1], d = s1 === 'L' ? -1 : 1, b = 1 + .05 * sk.b.legs.g + .08 * sk.b.f1, P = (x, y, z) => V(O.x + x * S * b, y * S, O.z + z * S), G = [];
  // [z, half width, height, bottom]
  const F = [[-.17, .02, .10, .05], [-.155, .085, .17, .012], [-.08, .112, .235, .0], [.02, .118, .235, .004], [.12, .124, .185, .012], [.22, .136, .135, .008], [.31, .138, .098, .0], [.37, .12, .07, .008], [.385, .04, .05, .03]];
  G.push(outward(gridGeo((F.length - 1) * 2, 20, (i, j) => { const k = i / 2, a = Math.min(F.length - 2, Math.floor(k)), u = k - a, r = [0, 1, 2, 3].map(q => mix(F[a][q], F[a + 1][q], u)), h = j / 20 * 6.28318, c = Math.cos(h), s = Math.sin(h); return P(c * r[1] + .015 * d * ss(.1, .35, r[0]), s > 0 ? mix(r[3], r[2], .32 + .68 * s) : mix(mix(r[3], r[2], .32), r[3], Math.min(1, -s * 1.5)), r[0]).toArray(); }, (i, j) => mapUV('foot' + s1, .02 + .5 * j / 20, i / ((F.length - 1) * 2))), P(0, .1, .1)));
  for (let i = 0; i < 5; i++) { const x = -d * (.098 - i * .052), z = .33 - .018 * i - .012 * (i > 2 ? i - 2 : 0), r = [.052, .036, .034, .031, .028][i]; G.push(tubeGeo([P(x * .95, .055, z - .08), P(x, .050, z), P(x * 1.03, .040, z + .10 - i * .010)], [r * S * 1.05, r * S, r * S * .85], 9, 7, .92, (u, v) => mapUV('foot' + s1, .55 + i * .09 + v * .08, u))); }
  return merge(G);
}
export function shoeGeo(sk, s1) {
  const S = sk.S, O = sk.J['an' + s1], d = s1 === 'L' ? -1 : 1, b = 1 + .05 * sk.b.legs.g + .08 * sk.b.f1, P = (x, y, z) => V(O.x + x * S * b, y * S, O.z + z * S);
  const F = [[-.215, .02, .12, .06], [-.20, .10, .22, .03], [-.12, .142, .325, .028], [-.02, .150, .335, .028], [.08, .152, .27, .028], [.18, .165, .21, .028], [.30, .172, .175, .028], [.40, .150, .145, .032], [.455, .09, .11, .04], [.47, .02, .08, .06]];
  const lerpF = k => { const a = Math.min(F.length - 2, Math.floor(k)), u = k - a; return [0, 1, 2, 3].map(q => mix(F[a][q], F[a + 1][q], u)); }, uv = (i, j) => mapUV('foot' + s1, .02 + .5 * j / 22, i / 18);
  const top = outward(gridGeo(18, 22, (i, j) => { const r = lerpF(i / 2), h = j / 22 * 6.28318, c = Math.cos(h), s = Math.sin(h); return P(Math.sign(c) * Math.abs(c) ** .8 * r[1], s > 0 ? mix(r[3], r[2], .25 + .75 * s ** .9) : mix(mix(r[3], r[2], .25), r[3], Math.min(1, -s * 2)), r[0]).toArray(); }, uv), P(0, .15, .1));
  const sole = outward(gridGeo(6, 28, (i, j) => { const h = j / 28 * 6.28318, c = Math.cos(h), s = Math.sin(h), e = [.02, .97, 1, 1, .97, .6, .02][i], y = [.0, .0, .012, .055, .072, .075, .075][i], z = s > 0 ? s * .345 : s * .345; return P(Math.sign(c) * Math.abs(c) ** .75 * (.176 + .012 * s) * e, y, .128 + z * e * 1.02).toArray(); }, (i, j) => mapUV('foot' + s1, .02, .02)), P(0, .04, .12));
  return { top, sole };
}

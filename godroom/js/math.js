// Small helpers used everywhere.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const cl = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const RAD = Math.PI / 180;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return s - Math.floor(s); };
export const table = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const u = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * u; } return T.at(-1)[1]; };
export const quat = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
export const axisQ = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
export const v3 = o => V(o.x, o.y, o.z);
export const q4 = o => new THREE.Quaternion(o.x, o.y, o.z, o.w);
// shortest turn from a to b as axis * angle
export const turn = (a, b, out = V()) => { const q = b.clone().multiply(a.clone().invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z); if (s < 1e-6) return out.set(0, 0, 0); const an = 2 * Math.atan2(s, q.w); return out.set(q.x / s * an, q.y / s * an, q.z / s * an); };

// a grid of points wrapped round something; joined smoothly where it meets itself
export function gridGeo(rows, cols, at, uv, wrap = true) {
  const n = (rows + 1) * (cols + 1), P = new Float32Array(n * 3), U = new Float32Array(n * 2), ix = [], w = cols + 1;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const k = i * w + j, p = at(i, j); P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2]; const q = uv ? uv(i, j) : [j / cols, i / rows]; U[k * 2] = q[0]; U[k * 2 + 1] = q[1]; }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * w + j, b = a + w; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (wrap) { const N = g.attributes.normal; for (let i = 0; i <= rows; i++) { const a = i * w, b = a + cols, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
// turn a grid inside out when its normals point the wrong way
export const flip = g => { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; return g; };
export const outward = (g, c) => { const p = g.attributes.position, n = g.attributes.normal; let s = 0; for (let i = 0; i < p.count; i += 7) s += (p.getX(i) - c.x) * n.getX(i) + (p.getY(i) - c.y) * n.getY(i) + (p.getZ(i) - c.z) * n.getZ(i); return s < 0 ? flip(g) : g; };

export function tubePoints(pts, radii, seg = 10, n = 14, flat = 1) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), out = [], T0 = V(); let F = V(0, 0, 1);
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t); c.getTangent(t, T0).normalize(); F.addScaledVector(T0, -F.dot(T0)); if (F.lengthSq() < 1e-6) F.set(1, 0, 0).addScaledVector(T0, -T0.x); F.normalize(); const S = V().crossVectors(T0, F), k = t * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(k)), r = mix(radii[a], radii[a + 1], k - a); out.push({ p, S, F: F.clone(), T: T0.clone(), r }); }
  return out;
}
// a tube with round ends
export function tubeGeo(pts, radii, seg = 10, n = 14, flat = 1, uv) {
  const L = tubePoints(pts, radii, seg, n, flat), R = [];
  for (let q = 0; q < 4; q++) { const h = Math.PI / 2 * q / 4; R.push([L[0], -Math.cos(h) * L[0].r, Math.sin(h)]); } for (const l of L) R.push([l, 0, 1]); for (let q = 3; q >= 0; q--) { const h = Math.PI / 2 * q / 4; R.push([L[n], Math.cos(h) * L[n].r, Math.sin(h)]); }
  const g = gridGeo(R.length - 1, seg, (i, j) => { const [l, o, k] = R[i], a = j / seg * 6.28318, c = Math.cos(a) * l.r * k, s = Math.sin(a) * l.r * k * flat; return [l.p.x + l.T.x * o + l.S.x * c + l.F.x * s, l.p.y + l.T.y * o + l.S.y * c + l.F.y * s, l.p.z + l.T.z * o + l.S.z * c + l.F.z * s]; }, uv ? (i, j) => uv(i / (R.length - 1), j / seg) : null);
  const m = L[n >> 1], a = V(g.attributes.position.getX((R.length >> 1) * (seg + 1)), g.attributes.position.getY((R.length >> 1) * (seg + 1)), g.attributes.position.getZ((R.length >> 1) * (seg + 1))).sub(m.p), b = V(g.attributes.normal.getX((R.length >> 1) * (seg + 1)), g.attributes.normal.getY((R.length >> 1) * (seg + 1)), g.attributes.normal.getZ((R.length >> 1) * (seg + 1)));
  return a.dot(b) < 0 ? flip(g) : g;
}
export function merge(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(m); let o = 0, k = 0;
  for (const g of list) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[k + i] = ix[i] + o; k += ix.length; o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

// one small repeating picture of noise, used by every surface: r broad, g medium, b fine, a cells
let NT; export function noiseTex() {
  if (NT) return NT; const n = 256, D = new Uint8Array(n * n * 4);
  const layer = (f, s) => (x, y) => { const X = x / n * f, Y = y / n * f, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const h = (a, b) => hash((a % f) + s * 57, (b % f) + s * 13); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  const A = layer(6, 1), A2 = layer(13, 2), B = layer(26, 3), B2 = layer(52, 4), C = layer(90, 5), C2 = layer(128, 6), cells = [...Array(14 * 14)].map((_, i) => [(i % 14 + hash(i, 1)) / 14, (Math.floor(i / 14) + hash(i, 2)) / 14]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4, u = x / n, v = y / n, ci = Math.floor(u * 14), cj = Math.floor(v * 14); let d = 9, d2 = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = cells[((cj + b + 14) % 14) * 14 + (ci + a + 14) % 14]; let dx = Math.abs(q[0] - u), dy = Math.abs(q[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const e = Math.hypot(dx, dy) * 14; if (e < d) { d2 = d; d = e; } else if (e < d2) d2 = e; }
    D[k] = 255 * (A(x, y) * .65 + A2(x, y) * .35); D[k + 1] = 255 * (B(x, y) * .6 + B2(x, y) * .4); D[k + 2] = 255 * (C(x, y) * .55 + C2(x, y) * .45); D[k + 3] = 255 * cl((d2 - d) * 1.4, 0, 1); }
  NT = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); NT.wrapS = NT.wrapT = THREE.RepeatWrapping; NT.minFilter = THREE.LinearMipmapLinearFilter; NT.magFilter = THREE.LinearFilter; NT.generateMipmaps = true; NT.anisotropy = 4; NT.needsUpdate = true; return NT;
}

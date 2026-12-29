// Finds what a ray hits on him, fast. Bent parts are worked out once a frame and then only looked up, so touching him never makes the game stutter.
import * as THREE from 'three';
const M = new THREE.Matrix4(), I = new THREE.Matrix4(), R = new THREE.Ray(), N = new THREE.Vector3();
// where every point of a bent part is right now, in the world
function bent(m, stamp) {
  const g = m.geometry, p = g.attributes.position, c = m.userData.fast; if (c && c.stamp === stamp && c.n === p.count) return c.W; const W = c?.n === p.count ? c.W : new Float32Array(p.count * 3), A = p.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, S = m.skeleton, E = S.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, S.boneInverses[i]).elements);
  for (let i = 0; i < p.count; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (!w) continue; const e = E[si[i * 4 + k]]; X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } W[i * 3] = X; W[i * 3 + 1] = Y; W[i * 3 + 2] = Z; }
  m.userData.fast = { stamp, n: p.count, W }; return W;
}
// a ball around it, so most rays are done in one step
function ball(P, n, b) { let ax = 1e9, ay = 1e9, az = 1e9, bx = -1e9, by = -1e9, bz = -1e9; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y; if (z < az) az = z; if (z > bz) bz = z; } b.center.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); b.radius = Math.hypot(bx - ax, by - ay, bz - az) / 2; return b; }
export function cast(ray, list, stamp) {
  const out = []; for (const m of list) {
    const g = m.geometry, skin = m.isSkinnedMesh, P = skin ? bent(m, stamp) : g.attributes.position.array, n = g.attributes.position.count, u = m.userData, cull = (m.material.side ?? 0) === THREE.FrontSide; let r = ray.ray;
    if (skin) { const f = u.fast; if (f.bs !== stamp) { ball(P, n, f.ball ??= new THREE.Sphere()); f.bs = stamp; } if (!r.intersectsSphere(f.ball)) continue; } else { if (!g.boundingSphere) g.computeBoundingSphere(); M.copy(m.matrixWorld); R.copy(r).applyMatrix4(I.copy(M).invert()); if (!R.intersectsSphere(g.boundingSphere)) continue; r = R; }
    const ox = r.origin.x, oy = r.origin.y, oz = r.origin.z, dx = r.direction.x, dy = r.direction.y, dz = r.direction.z, ix = g.index?.array, T = (ix ? ix.length : n), end = Math.min(T, g.drawRange.start + g.drawRange.count);
    for (let t = g.drawRange.start; t < end; t += 3) {
      const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2, x0 = P[a * 3], y0 = P[a * 3 + 1], z0 = P[a * 3 + 2], e1x = P[b * 3] - x0, e1y = P[b * 3 + 1] - y0, e1z = P[b * 3 + 2] - z0, e2x = P[c * 3] - x0, e2y = P[c * 3 + 1] - y0, e2z = P[c * 3 + 2] - z0, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (cull ? det < 1e-12 : Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, tx = ox - x0, ty = oy - y0, tz = oz - z0, U = (tx * px + ty * py + tz * pz) * inv; if (U < 0 || U > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, V = (dx * qx + dy * qy + dz * qz) * inv; if (V < 0 || U + V > 1) continue; const d = (e2x * qx + e2y * qy + e2z * qz) * inv; if (d <= 0) continue;
      const pt = new THREE.Vector3(ox + dx * d, oy + dy * d, oz + dz * d); if (!skin) pt.applyMatrix4(m.matrixWorld); N.set(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x).normalize(); out.push({ object: m, point: pt, distance: pt.distanceTo(ray.ray.origin), world: skin, barycoord: new THREE.Vector3(1 - U - V, U, V), face: { a, b, c, normal: N.clone() } });
    }
  } return out.sort((a, b) => a.distance - b.distance);
}

// The Death Pit: a wide stone pit with a safe middle and a machine in every square around it. This file builds the ground, walls, stairs and towers.
import * as THREE from 'three';
import { V, gridGeo, hash, mix, ss } from './math.js';
import { PIT } from './tuning.js';
import { BUILD_CRUSH } from './traps_crush.js';
import { BUILD_ZONE } from './traps_zone.js';
import { BUILD_FLING } from './traps_fling.js';

export const at = i => -30 + PIT.cell * i;
// squares with a hole in the floor: column, row, half width, depth
const HOLES = [[0, 0, 4, 2.4], [0, 1, 4, 2.4], [5, 0, 4.4, 3.4]];

export function pit(env, P, ROOM, surf) {
  const H = PIT.half; Object.assign(ROOM, { half: H, high: PIT.high, top: PIT.top, low: -4 });
  const M = {
    floor: surf('#8d8680', .80, .13, .0020, `{vec2 q=(wP.xz+36.)/12.;vec2 c=abs(fract(q)-.5)*12.;float m=max(c.x,c.y);float mid=step(max(abs(wP.x),abs(wP.z)),12.);float w=fwidth(m)+.004;float band=smoothstep(4.86,4.86+w,m)*(1.-smoothstep(5.14,5.14+w,m))*(1.-mid);float st=smoothstep(.46,.54,abs(fract((wP.x+wP.z)*1.15)-.5)*2.);vec3 hz=mix(vec3(.035,.03,.03),vec3(.80,.47,.05),st);diffuseColor.rgb=mix(diffuseColor.rgb,hz,band*(.92-.5*wear));vec2 g=abs(fract(wP.xz/1.5)-.5)*1.5;float t=1.-smoothstep(.010,.010+w,.75-max(g.x,g.y));diffuseColor.rgb*=1.-.30*t*(1.-band);float r=length(wP.xz);float ring=(1.-smoothstep(.09,.09+w,abs(r-8.4)))+(1.-smoothstep(.03,.03+w,abs(r-8.75)))+(1.-smoothstep(.03,.03+w,abs(r-2.2)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.09,.06),clamp(ring,0.,1.)*mid*(.9-.6*wear));diffuseColor.rgb*=mix(1.,1.16,mid);}`),
    rock: surf('#7a675d', .95, .09, .0060, `{float b=wP.y*1.1+na.r*2.6+nb.r*.5;diffuseColor.rgb*=.72+.36*smoothstep(.2,.8,fract(b*.37))+.14*(nb.b-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,.92,.78),smoothstep(.4,.8,fract(b*.16)));diffuseColor.rgb*=.62+.38*smoothstep(-3.,5.,wP.y);}`),
    stone: surf('#9c948c', .86, .21, .0022), dark: surf('#4a4746', .80, .20, .0020), iron: surf('#565b64', .46, .30, .0008, 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.14,.07),wear*.75);', 0, .72),
    rust: surf('#7c4327', .84, .33, .0016, 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.14,.14),smoothstep(.5,.75,nb.g)*.5);', 0, .35), steel: surf('#aeb4bd', .26, .42, .0004, 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.15,.07),wear*.55);', 1, .92),
    red: surf('#b3281d', .48, .27, .0005, 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.10,.08),wear*.5);', 1, .15), hazard: surf('#d08a14', .55, .25, .0006, 'float hz=step(.5,fract((wP.x+wP.y+wP.z)*1.5));diffuseColor.rgb=mix(vec3(.03,.028,.03),diffuseColor.rgb,hz)*(1.-.45*wear);', 1, .1),
    ball: surf('#857d74', .92, .35, .0040, '', 1), frost: surf('#cfe3f2', .34, .30, .0022), glass: new THREE.MeshPhysicalMaterial({ color: '#d8f0ff', roughness: .04, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), bright: new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: .18, metalness: 1 }),
  };
  const D = P.R.ColliderDesc, K = { P, M, D, env, V }; P.traps = [];
  // ground, one square at a time, open where there is a hole
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = at(i), z = at(j), h = HOLES.find(q => q[0] === i && q[1] === j), F = { flat: 1, surface: 'floor' }; if (!h) { P.box(x, -.5, z, 12, 1, 12, M.floor, F); continue; } const [, , w, d] = h, r = 6 - w; for (const s of [-1, 1]) { P.box(x + s * (w + r / 2), -.5, z, r, 1, 12, M.floor, F); P.box(x, -.5, z + s * (w + r / 2), w * 2, 1, r, M.floor, F); P.box(x + s * (w + .28), -d / 2 - .52, z, .5, d, w * 2 + 1.06, M.rock, { flat: 1 }); P.box(x, -d / 2 - .52, z + s * (w + .28), w * 2 + 1, d, .5, M.rock, { flat: 1 }); } P.box(x, -d - .5, z, w * 2 + 1, 1, w * 2 + 1, M.dark, { flat: 1, surface: 'floor' }); }
  // cliffs all round
  const T = PIT.high, bump = (u, v) => .9 * hash(Math.round(u * .9), Math.round(v * .8)) + .5 * Math.sin(u * .9 + v * .6) * Math.sin(v * .8 + 1) + .35 * hash(Math.round(u * 2.2), Math.round(v * 2)); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), g = gridGeo(20, 70, (i, j) => { const u = (j / 70 - .5) * (H * 2 + 2), y = (i / 20) * (T + 1) - 1, edge = ss(0, .1, i / 20) * (1 - ss(.94, 1, i / 20)), o = H + .55 - Math.max(0, bump(u + k * 90, y)) * edge * .8 + (i === 20 ? 3 : 0), y2 = i === 20 ? T - .2 : y + edge * .5 * hash(j, i + k * 31); return [u * c + o * s, y2, -u * s + o * c]; }, null, false); const n = g.attributes.normal, p = g.attributes.position; let d = 0; for (let i = 0; i < n.count; i += 9) d += n.getX(i) * -p.getX(i) + n.getZ(i) * -p.getZ(i); if (d < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); } P.look(g, M.rock, 0, 0, 0, { flat: 1 }); const w = Math.abs(s) > .5 ? [1, H * 2 + 2] : [H * 2 + 2, 1]; P.box(s * (H + .5), 40, c * (H + .5), w[0], 90, w[1], null, { surface: 'wall' }); }
  // the middle: blocks to jump off, low to high
  for (const [x, z, w, h] of [[-9.2, -8.6, 2.6, .6], [-6.4, -9.4, 2.4, 1.3], [-3.4, -9.6, 2.4, 2.1], [-.3, -9.6, 2.6, 3.0], [3.1, -9.5, 2.8, 4.2], [9.4, 8.8, 2.4, 1.0], [9.4, 5.4, 2.4, 2.0]]) { P.box(x, h / 2, z, w, h, w, M.stone); P.look(new THREE.BoxGeometry(w + .03, .09, w + .03), M.rust, x, h - .05, z); }
  // the long stairs, sixty steps up to a deck
  const z0 = at(5), n = 60, rise = .2, run = .3; for (let i = 0; i < n; i++) { const h = rise * (i + 1), x = 9 - run * (i + .5); P.box(x, h / 2, z0, run, h, 4.4, M.stone, { surface: 'stairs', friction: .22, bounce: .3 }); P.look(new THREE.BoxGeometry(.05, .035, 4.44), M.rust, x + run / 2, h - .016, z0); }
  P.box(-12, 6, z0, 6, 12, 6.4, M.stone, { surface: 'wall' }); P.look(new THREE.BoxGeometry(6.06, .16, 6.46), M.rust, -12, 11.9, z0); P.traps.push({ name: 'Long stairs', what: 'Sixty steps, straight down', src: 'stairs', x: 0, z: z0, box: null, view: [.3, 7], put: p => { p.pose(V(-8.6, 12.95, z0), Math.PI / 2, V(2.6, .3, 0)); p.fling('stairs', 14, 1); } });
  // the sky tower
  const tx = at(0), tH = 26; P.box(tx, tH / 2, z0, 4.2, tH, 4.2, M.stone, { surface: 'wall' }); for (let i = 1; i < 6; i++) P.look(new THREE.BoxGeometry(4.5, .3, 4.5), M.rust, tx, i * tH / 6, z0); P.box(tx, tH + .1, z0, 5, .2, 5, M.iron, { surface: 'floor' }); P.box(tx + 3.6, tH + .1, z0, 2.4, .12, .8, M.hazard, { surface: 'floor' });
  P.traps.push({ name: 'Sky tower', what: 'Twenty-six metres and a plank', src: 'the sky tower', x: tx, z: z0, box: null, view: [.7, 7], put: p => { p.pose(V(tx + 4.3, tH + 1.15, z0), Math.PI / 2, V(1.5, .4, 0)); p.fling('sky tower', 6, 1); } });
  // the slide, two and a half turns down round a post
  const sx = at(4), top = 9.2, turns = 2.5, R0 = 2.5, prof = [[-.95, .62], [-.86, .28], [-.62, .06], [0, -.02], [.62, .06], [.86, .28], [.95, .62]]; P.rod(sx, top / 2, z0, .34, top, M.iron); P.sheet(gridGeo(96, 6, (i, j) => { const u = i / 96, a = -u * turns * 6.28318, o = prof[j], r = R0 + o[0], y = mix(top, .42, u ** .94) + o[1]; return [sx + Math.cos(a) * r, y, z0 + Math.sin(a) * r]; }, null, false), Object.assign(M.red.clone(), { side: THREE.DoubleSide, onBeforeCompile: M.red.onBeforeCompile, customProgramCacheKey: M.red.customProgramCacheKey }), { friction: .02, surface: 'slide' }); P.box(sx + R0, top - .15, z0 + 1.1, 1.9, .2, 1.8, M.iron, { surface: 'floor' });
  for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, a = -u * turns * 6.28318, y = mix(top, .42, u ** .94); P.look(new THREE.BoxGeometry(R0, .08, .12), M.iron, sx + Math.cos(a) * R0 / 2, y - .08, z0 + Math.sin(a) * R0 / 2, { rot: [0, -a, 0] }); }
  P.traps.push({ name: 'Bone slide', what: 'Twice round and no brakes', src: 'slide', x: sx, z: z0, box: null, view: [-.6, 7], put: p => { p.pose(V(sx + R0, top + .75, z0 + .15), Math.PI, V(0, 0, -4.5), -1.25); p.fling('slide', 9); } });
  for (const B of [BUILD_CRUSH, BUILD_ZONE, BUILD_FLING]) for (const [i, j, f] of B) { const t = f(K, at(i), at(j)); P.traps.push({ x: at(i), z: at(j), box: [4.9, 4.9], ...t }); }
}

// The training room: picture, light, sky, floor, walls, floating blocks, and the solid shapes behind them.
import * as THREE from 'three';
import { V, noiseTex, ss, mix } from './math.js';
import { PHYS, VIEW } from './tuning.js';
import { Place } from './place.js';
import { pit } from './pitmap.js';
import { gym } from './gymmap.js';
import { saveRoom } from './savemap.js';
import { forest } from './forest.js';
import { cliffs } from './cliffs.js';

// the size of the place he is in right now. changes with the place
export const ROOM = { half: 13, high: 9, top: 24, low: 0 };
const PLACES = { room, pit, clone, gym, forest, cliffs, table: saveRoom };
export const ROOM_LOOKS = { Day: { sky: ['#5f8fd8', '#cfe0f4'], sun: '#fff0d6', power: 3.7, amb: .80, fog: '#b9cbe4' }, Sunset: { sky: ['#3a4a8c', '#ffb27a'], sun: '#ffb070', power: 3.4, amb: .85, fog: '#d9a58c' }, Night: { sky: ['#0a1230', '#2b3f70'], sun: '#a9c0ff', power: 1.7, amb: .62, fog: '#2a3a62' } };

export function makeWorld(R, canvas, phone) {
  const env = { R, phone }, renderer = env.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .80; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = env.scene = new THREE.Scene(); env.camera = new THREE.PerspectiveCamera(VIEW.fov, 1, .04, 420); 
  const world = env.world = new R.World({ x: 0, y: -PHYS.gravity, z: 0 }); world.timestep = PHYS.step; world.numSolverIterations = PHYS.solver; env.events = new R.EventQueue(true);
  // light
  const sun = env.sun = new THREE.DirectionalLight('#fff0d6', 3.6), sd = V(.62, .92, .55).normalize(); env.sunDir = sd; sun.castShadow = true; const sm = phone ? VIEW.shadow / 2 : VIEW.shadow; sun.shadow.mapSize.set(sm, sm); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { near: 1, far: 40, left: -6, right: 6, top: 6, bottom: -6 }); scene.add(sun, sun.target); const hemi = env.hemi = new THREE.HemisphereLight('#c4d6f5', '#a8a096', 1.05); scene.add(hemi); const rim = env.rim = new THREE.DirectionalLight('#9fc0ff', .8); rim.position.set(-5, 4, -7); scene.add(rim);
  env.follow = p => { sun.target.position.set(p.x, env.place?.deep ? p.y : 0, p.z); sun.position.copy(sd).multiplyScalar(18).add(sun.target.position); };
  // sky and reflections
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: sd }, sc: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 a,b,s,sc;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 c=mix(b,a,pow(h,.55));float g=max(0.,dot(n,s));c+=sc*(pow(g,350.)*3.+pow(g,8.)*.18);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), skyM); scene.add(sky);
  scene.fog = new THREE.Fog('#b9cbe4', 24, 90); const pm = new THREE.PMREMGenerator(renderer);
  env.sky = sky; sky.renderOrder = -10; env.look = name => { const L = ROOM_LOOKS[name] || ROOM_LOOKS.Day; env.lookName = name; skyM.uniforms.a.value.set(L.sky[0]); skyM.uniforms.b.value.set(L.sky[1]); skyM.uniforms.sc.value.set(L.sun); sun.color.set(L.sun); sun.intensity = L.power; hemi.intensity = L.amb; hemi.color.set(L.sky[1]); scene.fog.color.set(L.fog); const s2 = new THREE.Scene(); { const k = sky.clone(); k.position.set(0, 0, 0); s2.add(k); } const f = new THREE.Mesh(new THREE.CircleGeometry(60, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#b5b0a8').multiplyScalar(L.amb * .8) })); f.position.y = -3; s2.add(f); const t = pm.fromScene(s2, .02); env.envRT?.dispose(); env.envRT = t; scene.environment = t.texture; scene.environmentIntensity = .34; };
  // leave one place and build another
  env.go = name => { if (env.at === name) return env.place; env.place?.remove(); env.at = name; const P = env.place = new Place(env); PLACES[name](env, P, ROOM, surf); scene.fog.near = ROOM.half * 1.85; scene.fog.far = ROOM.half * (P.fogK || (name === 'pit' ? 4.6 : 6.9)); return P.done(); };
  env.go('room'); env.look('Day'); env.follow(V()); return env;
}
// a rough surface that looks right at any size. held means the pattern sticks to a part that moves
const surf = (color, rough, scale, bump, extra = '', held = 0, metal = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); m.onBeforeCompile = s => { s.uniforms.uN = { value: noiseTex() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP,wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (held ? 'wP=position;wN=normal;' : 'wP=(modelMatrix*vec4(position,1.)).xyz;wN=normalize(mat3(modelMatrix)*normal);')); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP,wN;uniform sampler2D uN;vec4 tri(vec3 p){vec3 a=abs(wN);return texture2D(uN,p.xy)*a.z+texture2D(uN,p.zy)*a.x+texture2D(uN,p.xz)*a.y;}`).replace('#include <color_fragment>', `#include <color_fragment>\nvec4 na=tri(wP*${scale.toFixed(3)}),nb=tri(wP*${(scale * 5.7).toFixed(3)});diffuseColor.rgb*=.90+.16*na.r+.08*(nb.g-.5);float wear=smoothstep(.62,.80,na.g);${extra}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.25*(nb.r-.5)+.15*wear,.08,1.);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float kh=${bump.toFixed(5)}*(nb.b+.6*nb.g);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(kh),hy=dFdy(kh);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2));}`); }; m.customProgramCacheKey = () => 'surf' + scale + bump + held + extra; return m; };
export const surface = surf;

// the training room
function room(env, P) {
  Object.assign(ROOM, { half: 13, high: 9, top: 24, low: 0 }); const H = ROOM.half, T = ROOM.high, white = surf('#e4e1da', .82, .16, .0016), dark = surf('#8f97a6', .62, .22, .0012), gold = new THREE.MeshStandardMaterial({ color: '#d9a03c', roughness: .32, metalness: .85 });
  // floor with gold rings set into it
  const fm = surf('#d9d5cc', .50, .14, .0010, `{float r=length(wP.xz);float l=0.;float w=max(.012,fwidth(r)*.75);l=max(l,1.-smoothstep(.026,.026+w,abs(r-3.)));l=max(l,1.-smoothstep(.014,.014+w,abs(r-3.16)));l=max(l,1.-smoothstep(.030,.030+w,abs(r-7.6)));float an=atan(wP.z,wP.x);float k=6.28318/12.;float a=abs(mod(an+k*.5,k)-k*.5)*r;l=max(l,(1.-smoothstep(.014,.014+w,a))*step(3.16,r)*step(r,7.6));float tk=6.28318/72.;float ta=abs(mod(an+tk*.5,tk)-tk*.5)*r;l=max(l,(1.-smoothstep(.012,.012+w,ta))*step(7.6,r)*step(r,7.95));vec2 g=abs(fract(wP.xz/2.6)-.5)*2.6;float tl=1.-smoothstep(.006,.006+w,1.3-max(g.x,g.y));diffuseColor.rgb*=1.-.22*tl*(1.-l);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.52,.14),l*.92);}`);
  P.box(0, -.5, 0, H * 2 + 2, 1, H * 2 + 2, fm, { flat: 1, surface: 'floor' });
  for (const [x, z, sx, sz] of [[0, -H - .5, H * 2 + 2, 1], [0, H + .5, H * 2 + 2, 1], [-H - .5, 0, 1, H * 2], [H + .5, 0, 1, H * 2]]) { P.box(x, 1.6, z, sx, 3.2, sz, white, { flat: 1 }); P.box(x, 20, z, sx, 36, sz, null); }
  // pillars, trims
  for (let i = 0; i < 7; i++) for (const [ax, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) { const p = (i - 3) * 4, x = ax === 'x' ? p : s * (H - .05), z = ax === 'x' ? s * (H - .05) : p; P.box(x, T / 2, z, ax === 'x' ? 1.5 : .7, T, ax === 'x' ? .7 : 1.5, white); }
  for (const [x, z, sx, sz] of [[0, -H + .02, H * 2, .1], [0, H - .02, H * 2, .1], [-H + .02, 0, .1, H * 2], [H - .02, 0, .1, H * 2]]) { P.look(new THREE.BoxGeometry(sx, .07, sz), gold, x, 3.2, z, { flat: 1 }); P.look(new THREE.BoxGeometry(sx, .22, sz), dark, x, .11, z, { flat: 1 }); }
  // floating blocks to throw him onto and into
  for (const b of [[-7.5, 2.4, -6.5, 2.6, .5, 2], [-4.2, 4.2, -8.6, 2.2, .5, 1.8], [6.8, 3.2, -7.2, 2.8, .5, 2.2], [8.9, 5.2, -2.5, 2, .5, 2.4], [-9.2, 5.6, 1.5, 2.2, .5, 2.6], [7.8, 1.5, 6.4, 2.4, .5, 2.4], [-6.8, .75, 6.8, 2.2, 1.5, 2.2]]) { P.box(...b, white); P.look(new THREE.BoxGeometry(b[3] + .02, .05, b[5] + .02), gold, b[0], b[1] + b[4] / 2 - .08, b[2], { flat: 1 }); }
}
// the clone room: a small dark ring with nowhere to hide
function clone(env, P) {
  Object.assign(ROOM, { half: 8, high: 6, top: 22, low: 0 }); const H = ROOM.half, T = ROOM.high, dark = surf('#2c2f3a', .55, .2, .0012), wall = surf('#4a4f60', .7, .18, .0014), red = new THREE.MeshStandardMaterial({ color: '#ff3a2a', emissive: '#ff2a1a', emissiveIntensity: 1.4, roughness: .4 }), gold = new THREE.MeshStandardMaterial({ color: '#d9a03c', roughness: .3, metalness: .85 }), glass = new THREE.MeshStandardMaterial({ color: '#8fa0b8', roughness: .06, metalness: 1 });
  const fm = surf('#3a3e4c', .34, .14, .0008, `{float r=length(wP.xz);float w=max(.012,fwidth(r)*.75);float l=1.-smoothstep(.03,.03+w,abs(r-5.6));l=max(l,1.-smoothstep(.016,.016+w,abs(r-5.4)));float m=1.-smoothstep(.02,.02+max(.012,fwidth(wP.x)*.75),abs(wP.x));l=max(l,m*step(r,5.4));l*=step(r,5.75);diffuseColor.rgb=mix(diffuseColor.rgb,wP.x>0.?vec3(.85,.12,.08):vec3(.20,.36,.95),l*.9);}`);
  P.box(0, -.5, 0, H * 2 + 2, 1, H * 2 + 2, fm, { flat: 1, surface: 'floor' }); for (const [x, z, sx, sz] of [[0, -H - .5, H * 2 + 2, 1], [0, H + .5, H * 2 + 2, 1], [-H - .5, 0, 1, H * 2], [H + .5, 0, 1, H * 2]]) { P.box(x, T / 2, z, sx, T, sz, wall, { flat: 1 }); P.box(x, 20, z, sx, 36, sz, null); }
  for (let i = 0; i < 4; i++) for (const [ax, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) { const p = (i - 1.5) * 4, x = ax === 'x' ? p : s * (H - .06), z = ax === 'x' ? s * (H - .06) : p; P.look(new THREE.BoxGeometry(ax === 'x' ? 2.6 : .06, 3.6, ax === 'x' ? .06 : 2.6), glass, x, 2.4, z, { flat: 1 }); P.look(new THREE.BoxGeometry(ax === 'x' ? 2.8 : .1, .1, ax === 'x' ? .1 : 2.8), gold, x, 4.25, z, { flat: 1 }); P.look(new THREE.BoxGeometry(ax === 'x' ? 2.8 : .1, .1, ax === 'x' ? .1 : 2.8), gold, x, .55, z, { flat: 1 }); }
  for (const [x, z] of [[-H, -H], [H, -H], [-H, H], [H, H]]) P.box(x * .93, T / 2, z * .93, 1.1, T, 1.1, dark); for (const [x, z, sx, sz] of [[0, -H + .04, H * 2, .08], [0, H - .04, H * 2, .08], [-H + .04, 0, .08, H * 2], [H - .04, 0, .08, H * 2]]) P.look(new THREE.BoxGeometry(sx, .09, sz), red, x, T - .3, z, { flat: 1 });
}
export function resize(env, w, h) { const pr = Math.min(window.devicePixelRatio || 1, env.phone ? VIEW.phoneRatio : VIEW.pcRatio); env.renderer.setPixelRatio(pr * (env.res || 1)); env.renderer.setSize(w, h, false); env.camera.aspect = w / h; const fov = env.fov || VIEW.fov; env.camera.fov = w < h ? Math.min(110, fov * 1.28) : fov; env.camera.updateProjectionMatrix(); }

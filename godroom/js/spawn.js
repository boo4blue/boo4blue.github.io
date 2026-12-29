// Smarter spawning: finds a free spot for a new thing (never inside him, a wall or another thing), faces furniture
// toward you, shows a see-through preview that grows in, then drops the real thing a little with a puff of dust.
import * as THREE from 'three';
import { V, cl, rnd, axisQ } from './math.js';
import { SPAWN as K } from './tuning.js';
import { THINGS } from './objects.js';
import { ROOM } from './world.js';
const v3o = o => V().copy(o.body.translation());

export class Spawner {
  constructor(g) { this.g = g; this.ghosts = []; this.size = {}; }
  // half size and bottom of a thing, from its parts
  box(n) { if (this.size[n]) return this.size[n]; const G = this.g.objects.dress(THINGS[n].parts), B = new THREE.Box3().setFromObject(G), s = B.getSize(V()); return this.size[n] = { hx: s.x / 2, hy: s.y / 2, hz: s.z / 2, bottom: B.min.y, mid: B.getCenter(V()) }; }
  floorAt(x, z, from) { const g = this.g, h = g.world.castRay(new g.R.Ray({ x, y: from + 2, z }, { x: 0, y: -1, z: 0 }), 30, true, undefined, (0xffff << 16) | 3); return h ? from + 2 - h.timeOfImpact : 0; }
  // is a box of this size free here? (rotated by yaw)
  free(b, x, y, z, yaw, bld = this.edit?.build) {
    const g = this.g, sh = bld ? -K.touch : K.gap, q = axisQ(V(0, 1, 0), yaw), c = V(b.mid.x, 0, b.mid.z).applyQuaternion(q), at = { x: x + c.x, y: y + b.hy + K.lift, z: z + c.z };
    const hit = g.world.intersectionWithShape(at, q, new g.R.Cuboid(Math.max(.01, b.hx + sh), Math.max(.02, b.hy - (bld ? K.touch : .005)), Math.max(.01, b.hz + sh)));
    if (hit) return false; for (const o of this.ghosts) { if (o === this.edit && o.b === b) continue; if (Math.abs(o.at.x - at.x) < o.b.hx + b.hx && Math.abs(o.at.z - at.z) < o.b.hz + b.hz) return false; } const C = g.C; if (C) for (const s of ['pelvis', 'chest', 'head']) { const p = C.rag.pos(s); if (Math.hypot(p.x - at.x, p.z - at.z) < Math.max(b.hx, b.hz) + K.himGap && p.y < at.y + b.hy + 1) return false; }
    return true;
  }
  // the best free spot near where you are looking: in front, then rings further out
  spot(n, yaw) {
    const g = this.g, a = g.view.cur, y = g.view.yaw, b = this.box(n), H = ROOM.half - Math.max(b.hx, b.hz) - .3, big = THINGS[n].kg >= K.furnitureKg;
    const fwd = V(Math.sin(y), 0, Math.cos(y)), side = V(Math.cos(y), 0, -Math.sin(y)), start = big ? K.bigAhead : K.ahead;
    for (let ring = 0; ring < K.rings; ring++) for (let i = 0; i < K.tries; i++) {
      const ang = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI * 2 / K.tries) * (ring ? 1 : .35), r = start + ring * K.step; // centre first, then alternating left/right, so the ghost lands in the middle of the screen
      const off = fwd.clone().multiplyScalar(Math.cos(ang) * r).addScaledVector(side, Math.sin(ang) * r * (ring ? 1 : 1.6)), x = cl(a.x + off.x, -H, H), z = cl(a.z + off.z, -H, H), fy = this.floorAt(x, z, a.y);
      if (this.free(b, x, fy, z, yaw)) return V(x, fy, z);
    }
    return null;
  }
  // tap in the menu: small things drop in after a quick preview; furniture and bigger things become a ghost you move, turn, nail down, delete or place
  place(n) {
    const g = this.g, big = THINGS[n].kg >= K.furnitureKg, cam = g.env.camera.position, a = g.view.cur;
    if (this.edit) this.commit();
    const bld = THINGS[n].cat === 'Building', yaw = (this.lastYaw ??= {})[n] ?? (bld ? Math.round(Math.atan2(cam.x - a.x, cam.z - a.z) / (Math.PI / 2)) * Math.PI / 2 : big ? Math.atan2(cam.x - a.x, cam.z - a.z) + rnd(-.08, .08) : rnd(6.28)), at = this.spot(n, yaw);
    if (at && bld) { const gx = Math.round(at.x / K.grid) * K.grid, gz = Math.round(at.z / K.grid) * K.grid, gy = this.floorAt(gx, gz, a.y); if (this.free(this.box(n), gx, gy, gz, yaw, 1)) at.set(gx, gy, gz); }
    if (!at && THINGS[n].kg < K.ghostKg && !bld) { g.say(`No free space for the ${n.toLowerCase()} here. Move the camera or clear some room`); return null; }
    const b = this.box(n), G = g.objects.dress(THINGS[n].parts), mat = new THREE.MeshBasicMaterial({ color: K.ghost, transparent: true, opacity: .35, depthWrite: false }), p0 = at || V(a.x, this.floorAt(a.x, a.z, a.y), a.z);
    const edge = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 }); G.traverse(m => { if (m.isMesh) { m.material = mat; m.castShadow = false; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), edge)); } }); G.position.copy(p0).setY(p0.y - b.bottom + K.lift); G.quaternion.copy(axisQ(V(0, 1, 0), yaw)); G.scale.setScalar(.6);
    const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(b.hx, b.hz) * .9, Math.max(b.hx, b.hz) * 1.05 + .04, 32), new THREE.MeshBasicMaterial({ color: K.ghost, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(p0).setY(p0.y + .01); g.env.scene.add(G, ring); const s = { n, G, ring, mat, edge, at: p0, yaw, b, t: 0, ok: !!at, hold: THINGS[n].kg >= K.ghostKg || bld, build: bld, nail: bld ? (this.lastNail ??= {})[n] ?? true : false };
    this.ghosts.push(s); g.sound.tone(null, .08, 520, 880, .18, 'sine'); if (s.hold) { this.open(s); g.view.toward(p0, K.nudge); } return p0;
  }
  // ---- the ghost's buttons ----
  bar() {
    if (this.B) return this.B; const B = this.B = document.createElement('div'); B.id = 'ghostbar'; B.hidden = true;
    const mk = (k, label, title) => { const e = document.createElement('button'); e.dataset.k = k; e.innerHTML = `<b>${label}</b><span>${title}</span>`; B.append(e); return e; };
    const lab = document.createElement('i'); lab.className = 'gl'; B.append(lab); const mv = mk('move', '✥', 'Move'), rt = mk('turn', '⟳', 'Rotate'), nl = mk('nail', '📌', 'Nail down'), cp = mk('copy', '⧉', 'Copy'), dl = mk('del', '✕', 'Delete'), ok = mk('place', '✓', 'Place'); const un = mk('undo', '↶', 'Undo');
    const drag = (el, fn) => { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); const x0 = e.clientX; let moved = 0; const mvh = ev => { moved = 1; fn(ev, ev.clientX - x0); }, up = ev => { el.removeEventListener('pointermove', mvh); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (!moved) el.onTap?.(); else el.onDrop?.(ev); }; el.addEventListener('pointermove', mvh); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }); };
    drag(mv, ev => this.moveTo(ev.clientX, ev.clientY)); mv.onTap = () => this.g.say('Drag from Move to slide it around');
    let y0 = 0; drag(rt, (ev, dx) => { if (!this.edit) return; if (!rt.dragging) { rt.dragging = 1; y0 = this.edit.yaw; } this.turn(y0 + dx * .02 - this.edit.yaw); }); rt.onTap = () => this.turn(this.edit?.build ? Math.PI / 2 : Math.PI / 4); rt.onDrop = () => { rt.dragging = 0; };
    nl.onclick = () => { const s = this.edit; if (!s) return; s.nail = !s.nail; if (s.build) (this.lastNail ??= {})[s.n] = s.nail; nl.classList.toggle('on', s.nail); this.g.sound.metal?.(null, .3); };
    dl.onclick = () => this.drop(); ok.onclick = () => this.commit(); cp.onclick = () => { const s = this.edit; if (!s) return; const n = s.n, nail = s.nail; this.lastYaw[n] = s.yaw; this.commit(); this.place(n); if (this.edit) { this.edit.nail = nail; this.B.querySelector('[data-k=nail]').classList.toggle('on', nail); } };
    un.onclick = () => this.undo();
    for (const e of [nl, dl, ok, cp, un]) e.addEventListener('pointerdown', ev => ev.stopPropagation());
    document.body.append(B); return B;
  }
  open(s) { this.edit = s; const B = this.bar(); B.hidden = false; document.body.classList.add('placing'); B.querySelector('[data-k=nail]').classList.toggle('on', !!s.nail); B.querySelector('.gl').textContent = `${s.n} · ${THINGS[s.n].kg} kg · ${(s.b.hx * 2).toFixed(1)}×${(s.b.hz * 2).toFixed(1)} m`; B.querySelector('[data-k=undo]').hidden = !(this.placed || []).length; this.paint(); }
  // take back the last thing you placed
  undo() { const o = (this.placed ||= []).pop(); if (!o) return; if (!o.gone) { const p = v3o(o); for (let i = 0; i < 6; i++) this.g.fx.puff(p, V(rnd(-.4, .4), rnd(.1, .5), rnd(-.4, .4)), .05, 4, .5, K.dust); this.g.objects.remove(o); this.g.say(`Took back the ${o.name.toLowerCase()}`); } if (this.B) this.B.querySelector('[data-k=undo]').hidden = !this.placed.length; }
  close() { this.edit = null; if (this.B) this.B.hidden = true; document.body.classList.remove('placing'); }
  paint() { const s = this.edit; if (!s) return; s.mat.color.set(s.ok ? K.ghost : K.bad); s.ring.material.color.set(s.ok ? K.ghost : K.bad); s.edge.color.set(s.ok ? '#ffffff' : '#ffd0d0'); this.B.querySelector('[data-k=place]').disabled = !s.ok; }
  // finger on screen -> spot on the floor
  moveTo(cx, cy) {
    const s = this.edit; if (!s) return; const g = this.g, cam = g.env.camera, R = new THREE.Raycaster(); R.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
    const hit = R.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -s.at.y), V()); if (!hit) return; const H = ROOM.half - Math.max(s.b.hx, s.b.hz) - .2;
    const st = s.build ? K.grid : K.snap, x = cl(Math.round(hit.x / st) * st, -H, H), z = cl(Math.round(hit.z / st) * st, -H, H), fy = this.floorAt(x, z, s.at.y);
    s.at.set(x, fy, z); this.fit(s);
  }
  turn(d) { const s = this.edit; if (!s) return; s.yaw += d; this.fit(s); }
  fit(s) { s.G.position.copy(s.at).setY(s.at.y - s.b.bottom + K.lift); s.G.quaternion.copy(axisQ(V(0, 1, 0), s.yaw)); s.ring.position.copy(s.at).setY(s.at.y + .01); s.ok = this.free(s.b, s.at.x, s.at.y, s.at.z, s.yaw, s.build); this.paint(); }
  drop() { const s = this.edit; if (!s) return; this.g.env.scene.remove(s.G, s.ring); this.ghosts.splice(this.ghosts.indexOf(s), 1); this.close(); this.g.sound.whoosh(null, .3); }
  commit() { const s = this.edit; if (!s) return; if (!s.ok) { this.drop(); return; } (this.lastYaw ||= {})[s.n] = s.yaw; s.hold = false; s.t = Math.max(s.t, K.preview); this.close(); }
  // a placed thing nailed to the floor: it no longer moves, with nail heads at its feet
  nailDown(o, s) {
    o.body.setBodyType(this.g.R.RigidBodyType.Fixed, true); o.nailed = 1; o.owner = o.owner || 'you';
    const q = axisQ(V(0, 1, 0), 0), m = new THREE.MeshStandardMaterial({ color: '#9aa3ad', metalness: .8, roughness: .3 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .006, 8), m); h.position.set(x * (s.b.hx - .04) + s.b.mid.x, s.b.bottom + .004, z * (s.b.hz - .04) + s.b.mid.z); h.quaternion.copy(q); o.group.add(h); (o.heads ||= []).push(h); }
    this.g.sound.metal?.(v3o(o), .8); this.g.say(`The ${o.name.toLowerCase()} is nailed down`);
  }
  // keep the buttons next to the ghost on screen
  follow(s) { const B = this.B; if (!B) return; const v = s.at.clone().project(this.g.env.camera), w = B.offsetWidth / 2 + 8, h = B.offsetHeight; B.style.left = cl((v.x + 1) / 2 * innerWidth, w, innerWidth - w) + 'px'; B.style.top = cl((1 - v.y) / 2 * innerHeight + 24, 150, innerHeight - h - 96) + 'px'; }
  tick(dt) {
    const g = this.g; if (this.welds?.length) for (const w of [...this.welds]) if ((w.t -= dt) <= 0) { this.welds.splice(this.welds.indexOf(w), 1); if (g.objects.list.includes(w.o)) g.joins.weld(w.o); }
    for (const s of [...this.ghosts]) {
      s.t += dt; const k = cl(s.t / K.preview, 0, 1); s.G.scale.setScalar(.6 + .4 * (1 - (1 - k) ** 3)); s.mat.opacity = (s.hold ? .42 : .32) + (s.hold ? .08 : .25) * Math.sin(s.t * (s.hold ? 4 : 20)); s.ring.scale.setScalar(1 + .15 * Math.sin(s.t * 12));
      if (s.hold) { if (this.edit === s) this.follow(s); continue; } if (s.t < K.preview) continue;
      g.env.scene.remove(s.G, s.ring); this.ghosts.splice(this.ghosts.indexOf(s), 1);
      const o = g.objects.spawn(s.n, V(s.at.x, s.at.y - s.b.bottom + K.lift + (s.nail ? .005 : K.drop), s.at.z), s.yaw); if (s.nail) this.nailDown(o, s); if (s.build) (this.welds ||= []).push({ o, t: s.nail ? K.weldFixed : K.weldDrop }); (this.placed ||= []).push(o); if (this.placed.length > K.undo) this.placed.shift();
      o.body.setLinvel({ x: 0, y: -1, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); o.pop = 1; o.group.scale.setScalar(.85); this.pops = (this.pops || []).concat({ o, t: 0 });
      for (let i = 0; i < 10; i++) g.fx.puff(s.at.clone().add(V(rnd(-1, 1) * s.b.hx, .03, rnd(-1, 1) * s.b.hz)), V(rnd(-.6, .6), rnd(.1, .4), rnd(-.6, .6)), .05, 4, .7, K.dust);
      g.sound.whoosh(null, .5); g.sound.thud(s.at, 2 + Math.min(10, THINGS[s.n].kg / 6), .4);
      const D = THINGS[s.n].does?.flatMap(d => d.on) || []; if (D.includes('tap') && !(this.told ??= {})[s.n]) { this.told[s.n] = 1; g.say('With an empty hand, tap it to use it'); }
    }
    // the real thing settles from a slight squash to full size
    if (this.pops) this.pops = this.pops.filter(p => { p.t += dt; if (p.o.gone) return false; p.o.group.scale.setScalar(.85 + .15 * Math.min(1, p.t / .18)); return p.t < .18; });
  }
}

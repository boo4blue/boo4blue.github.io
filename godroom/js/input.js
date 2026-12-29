// Fingers, mouse and keys.
// 1 finger: use what is in your hand, from anywhere. The Drag button, or holding still on him, uses your hand instead. 2 fingers: drag to move the view, pinch to zoom, turn in a circle to rotate.
// While one finger holds something: one more finger slides it forward, back, left and right. Two more fingers zoom the view when they pinch, tilt and turn it when they drag together, and turn the thing by circling.
import { cl } from './math.js';
import { live } from './settings.js';
import { INPUT, GRAB, GRIPHOLD } from './tuning.js';
const $ = s => document.querySelector(s);
// weapons that keep going while you press. holding still must not turn those into a grab
const KEEPS = new Set(['spray', 'saw', 'beam', 'gun', 'orb', 'dart', 'field', 'bandage', 'care', 'pull', 'zap', 'taser']);
// weapons where a drag that starts away from him turns the view, and only a tap uses them there
const TAPS = new Set(['throw', 'mine', 'dump', 'touch', 'remote', 'stick', 'care', 'bandage', 'rip', 'pull', 'gouge', 'snip']);
export class Input {
  constructor(ui) { this.ui = ui; this.g = ui.g; this.P = new Map(); this.main = null; this.mode = ''; this.G = null; this.drag = false; this.v = [0, 0]; this.canvas(); this.keys(); this.stick(); this.g.onFrame = dt => { this.frame(dt); this.ui.play?.frame(dt); }; const b = $('#drag'); if (b) b.onclick = () => { this.drag = !this.drag; this.g.sound.ui(); this.button(); }; }
  // your hand is what you use: nothing in it, or the Drag button is on
  get hand() { const g = this.g; return !g.rescue && (g.weapons.name === 'Hand' || this.drag); }
  button() { const g = this.g, b = $('#drag'); if (!b) return; if (g.weapons.name === 'Hand') this.drag = false; b.hidden = g.weapons.name === 'Hand' || !!g.rescue; b.setAttribute('aria-pressed', this.drag); b.textContent = this.drag ? `Use ${g.weapons.name}` : 'Drag him'; }
  // forget every finger. used when the phone loses one, or the app goes to the back
  reset() { this.ui.play?.thumbs.reset(); this.stop(1); this.P.clear(); this.G = null; }
  stop(drop) { const g = this.g; if (this.mode === 'use') g.weapons.up(drop); if (this.mode === 'hold') { const m = this.P.get(this.main), o = g.grab.obj; if (o && !o.foe && m && performance.now() - m.t < INPUT.tap && Math.hypot(m.x - m.sx, m.y - m.sy) < INPUT.still) g.react.tap(o); g.grab.end(); g.view.edge = 0; document.body.classList.remove('holding'); } this.main = null; this.mode = ''; clearTimeout(this.wait); this.wait = null; }
  // what is under your finger. a finger is wide, so just next to him counts too
  seek(x, y, mouse) { const g = this.g, ray = g.rayAt(x, y), h = g.under(ray); if (h || mouse || !live.fat) return { h, x, y }; for (const r of INPUT.fat) for (let i = 0; i < 8; i++) { const a = i * .785 + (r === INPUT.fat[1] ? .39 : 0), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, q = g.under(g.rayAt(X, Y)); if (q) return { h: q, x: X, y: Y }; } return { h: null, x, y }; }
  // a drag that starts away from him, and from everything else you could hit, turns the view. tapping there still uses the weapon there
  away(S) { const g = this.g; if (S.h || this.hand || g.rescue) return false; if (TAPS.has(g.weapons.w.kind)) return true; for (const r of ['blade', 'swing', 'beam'].includes(g.weapons.w.kind) ? INPUT.nearBlade : INPUT.near) for (let i = 0; i < 12; i++) { const a = i * .5236; if (g.under(g.rayAt(S.x + Math.cos(a) * r, S.y + Math.sin(a) * r))) return false; } return true; }
  // nothing near your finger: the view is yours at once, no waiting. a tap still counts when you let go
  open(p) { const g = this.g; if (g.rescue) return false; const S = this.seek(p.x, p.y, 0), ray = g.rayAt(p.x, p.y); if (S.h || g.orb.hit(ray, null) || !this.hand && !this.away(S)) return false; $('#tip').hidden = true; this.mode = this.hand ? 'look' : 'maybe'; return true; }
  take(p, h) { const g = this.g; h.him ? g.grab.him(h.him) : h.foe?.him ? g.grab.him(h.foe.him, g.twin.v) : g.grab.thing(h.thing || { obj: h.foe.foe, point: h.foe.point }); this.mode = 'hold'; p.ox = 0; p.oy = 0; document.body.classList.add('holding'); }
  begin(p) {
    const g = this.g; this.wait = null; if (this.main !== p.id || this.mode) return; const S = this.seek(p.x, p.y, p.mouse), h = S.h, ray = g.rayAt(S.x, S.y); $('#tip').hidden = true; if (!g.rescue && g.orb.hit(ray, h)) { if (this.hand) { g.orb.tap(); this.mode = 'look'; return; } g.orb.say('shot', g.orb.quiet < 15); } if (g.rescue && (!g.rescue.tool || !h?.him && !g.rescue.win)) { this.mode = 'look'; return; }
    if (this.hand) { if (!h) { this.mode = 'look'; return; } this.take(p, h); if (S.x !== p.x || S.y !== p.y) { p.ox = S.x - p.x; p.oy = S.y - p.y; } return; }
    // tapping somewhere uses it there, dragging from there turns the view
    if (!p.sure && this.away(S)) { if (Math.hypot(p.x - p.sx, p.y - p.sy) > INPUT.still) { this.mode = 'look'; return; } if (!p.up) { this.mode = 'maybe'; return; } }
    this.mode = 'use'; this.press(p, S, h, ray);
  }
  press(p, S, h, ray) { const g = this.g; g.weapons.press(h, ray); g.weapons.at(S.x, S.y); g.weapons.move(h, ray, 0, 0); this.met = !!h; if (h) this.dot(S.x, S.y); }
  // a small ring where you touched something
  dot(x, y) { const d = $('#dot'); if (!d) return; d.style.left = x + 'px'; d.style.top = y + 'px'; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  // playing as him with your thumbs as his arms
  get thumbs() { const p = this.ui.play; return p?.on && p.armsOn && !this.g.replay.on ? p.thumbs : null; }
  down(e) {
    // two quick taps in the same place while he carries something: let go
    if (this.ui.play?.on && (this.g.haul.o || this.g.haul.goal) && !this.thumbs) { const t = performance.now(), l = this.lastTap; this.lastTap = { t, x: e.clientX, y: e.clientY }; if (l && t - l.t < GRIPHOLD.doubleTap && Math.hypot(e.clientX - l.x, e.clientY - l.y) < GRIPHOLD.tapMove) { this.lastTap = null; this.g.haul.drop(); this.ui.play.thumbs.reset(); return; } }
    if (this.thumbs) { this.g.sound.wake(); try { this.g.canvas.setPointerCapture(e.pointerId); } catch { /* gone */ } this.thumbs.down(e); return; }
    const g = this.g, c = g.canvas; g.sound.wake(); g.view.glide(0, 0); this.v = [0, 0]; if (e.isPrimary && this.P.size) this.reset(); try { c.setPointerCapture(e.pointerId); } catch { /* already gone */ } const p = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), mouse: e.pointerType === 'mouse', b: e.button }; this.P.set(p.id, p); if (g.replay.on) { if (this.P.size === 1) { this.main = p.id; this.mode = 'look'; } else { this.main = null; this.mode = ''; this.G = null; } return; }
    if (p.mouse && p.b) { this.main = p.id; this.mode = p.b === 1 ? 'pan' : 'look'; return; }
    if (this.ui.play?.on && this.P.size === 1) { this.main = p.id; this.mode = 'look'; return; }
    if (this.P.size === 1) { this.main = p.id; this.mode = ''; if (p.mouse) { this.begin(p); return; } if (this.open(p)) return; this.wait = setTimeout(() => this.begin(p), INPUT.wait); return; }
    // a second finger right after the first one means the camera, not the weapon
    const m = this.P.get(this.main); if (m && this.P.size === 2 && (!this.mode || this.mode === 'look' || this.mode === 'maybe' || p.t - m.t < INPUT.pair && Math.hypot(m.x - m.sx, m.y - m.sy) < INPUT.still)) { this.stop(1); } this.G = null;
  }
  // the fingers that are free to move the camera, or to push what you hold
  free() { return [...this.P.values()].filter(p => p.id !== this.main); }
  look(dx, dy) { const t = performance.now(), dt = Math.max(4, t - (this.lt || 0)); this.lt = t; this.g.view.turn(dx, dy); const k = Math.min(1, dt / 45); if (dt < 120) { this.v[0] += (dx / dt * 1000 - this.v[0]) * k; this.v[1] += (dy / dt * 1000 - this.v[1]) * k; } else this.v = [0, 0]; }
  move(e) {
    if (this.thumbs) { this.thumbs.move(e); return; }
    const p = this.P.get(e.pointerId), g = this.g; if (!p) return; const ox = p.x, oy = p.y, dx = e.clientX - ox, dy = e.clientY - oy; p.x = e.clientX; p.y = e.clientY; const far = Math.hypot(p.x - p.sx, p.y - p.sy) > INPUT.still; if (far) p.far = 1;
    if (p.id === this.main) {
      if (this.wait && far) { clearTimeout(this.wait); const q = { ...p, x: p.sx, y: p.sy, far: 1 }; const S = this.seek(q.x, q.y, p.mouse); if (this.away(S)) { this.wait = null; this.mode = 'look'; } else this.begin(q); if (this.mode === 'hold') { p.ox = q.ox; p.oy = q.oy; } if (this.mode === 'use') return this.use(p.sx, p.sy, p.x, p.y); }
      if (this.mode === 'maybe') { if (far) this.mode = 'look'; else { this.look(dx, dy); return; } } if (this.mode === 'use') this.use(ox, oy, p.x, p.y); else if (this.mode === 'look') { if (p.late && performance.now() < p.late) return; this.look(dx, dy); } else if (this.mode === 'pan') g.view.pan(dx, dy); return;
    }
    const F = this.free(); if (F.length === 1) { if (this.mode === 'hold') g.grab.slide(dx, dy); else if (this.main !== null) g.view.turn(dx, dy); return; } if (F.length >= 3 && this.main === null) { g.view.turn(dx / F.length, dy / F.length); this.G = null; }
  }
  // once a frame: the thing in your hand stays under your finger, two fingers move the camera, and holding still grabs
  frame(dt) {
    const g = this.g, m = this.P.get(this.main); if (this.mode === 'hold') { if (!g.grab.active) { this.mode = 'look'; g.view.edge = 0; document.body.classList.remove('holding'); } else if (m) { const k = Math.exp(-dt * 6); m.ox = (m.ox || 0) * k; m.oy = (m.oy || 0) * k; { const q = g.view.keys, x = (q.KeyD || q.ArrowRight ? 1 : 0) - (q.KeyA || q.ArrowLeft ? 1 : 0), y = (q.KeyS || q.ArrowDown ? 1 : 0) - (q.KeyW || q.ArrowUp ? 1 : 0); if (x || y) g.grab.slide(x * GRAB.keys * dt, y * GRAB.keys * dt); } g.grab.aim(g.rayAt(m.x + m.ox, m.y + m.oy)); const w = innerWidth, h = innerHeight, e = INPUT.edge, side = (v, s) => Math.max(0, 1 - Math.min(v, s - v) / (s * e)); g.view.edge = Math.min(1, Math.max(side(m.x, w), side(m.y, h))); } }
    if (this.mode === 'use' && m && live.holdGrab && !m.far && !m.mouse && !g.rescue && !KEEPS.has(g.weapons.w.kind) && performance.now() - m.t > INPUT.hold) { const S = this.seek(m.x, m.y, 0); if (S.h) { g.weapons.up(1); this.take(m, S.h); } else m.far = 1; }
    // a gun or a spray held still out there starts by itself
    if (this.mode === 'maybe' && m && KEEPS.has(g.weapons.w.kind) && !TAPS.has(g.weapons.w.kind) && performance.now() - m.t > INPUT.aim) { this.mode = ''; m.sure = 1; this.begin(m); }
    const F = this.free(); if (F.length === 2 && !g.replay.on || F.length === 2 && g.replay.on && this.main === null) this.two(F[0], F[1], dt);
  }
  // walk along the line your finger drew, so a fast swipe never jumps over him
  use(x0, y0, x1, y1) { const g = this.g, n = Math.min(24, Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / INPUT.step))); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, r = g.rayAt(x, y); g.weapons.at(x, y); g.weapons.move(g.under(r), r, (x1 - x0) / n, (y1 - y0) / n); } }
  two(a, b, dt) {
    const g = this.g, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), an = Math.atan2(b.y - a.y, b.x - a.x), wrap = t => t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t; let G = this.G; if (!G || G.a !== a.id || G.b !== b.id) { const h = this.seek(mx, my, 1).h; this.G = { a: a.id, b: b.id, mx, my, d, an, d0: d, x0: mx, y0: my, tw: 0, hit: h }; return; }
    // follow the fingers softly, so a shaky finger does not shake the view
    const s = 1 - Math.exp(-dt * INPUT.smooth), nx = G.mx + (mx - G.mx) * s, ny = G.my + (my - G.my) * s, nd = G.d * (d / G.d) ** s, t = wrap(an - G.an) * s, k = G.d / nd, held = this.mode === 'hold' || this.mode === 'use' && g.grab.active; G.tw += t;
    if (!G.turning && Math.abs(G.tw) > INPUT.twist * (G.zooming ? 1.8 : 1)) G.turning = 1; if (!G.zooming && Math.abs(Math.log(d / G.d0)) > INPUT.pinch) G.zooming = 1; if (!G.panning && Math.hypot(mx - G.x0, my - G.y0) > (G.zooming || G.turning ? 26 : 7)) G.panning = 1;
    if (held) { if (G.zooming) g.view.zoom(k, null); if (G.turning) g.grab.twist(-t); if (G.panning) g.view.turn(nx - G.mx, ny - G.my); } else { if (G.zooming) g.view.zoom(k, this.ui.play?.on ? null : G.hit); if (G.turning) g.view.twist(t); if (G.panning && !this.ui.play?.on) g.view.pan(nx - G.mx, ny - G.my); }
    G.mx = nx; G.my = ny; G.d = nd; G.an = wrap(G.an + t);
  }
  up(e) {
    if (this.thumbs) { this.thumbs.up(e); return; }
    const p = this.P.get(e.pointerId); if (!p) return; const g = this.g, now = performance.now(), quick = now - p.t < INPUT.tap && !p.far, end = e.type === 'pointerup';
    if (p.id === this.main) {
      if (this.wait) { clearTimeout(this.wait); this.wait = null; if (end) { p.up = 1; this.begin(p); } } else if (this.mode === 'maybe' && end) { p.up = 1; this.mode = ''; this.begin(p); }
      if (this.mode === 'look' && live.glide && now - this.lt < 60 && Math.hypot(...this.v) > INPUT.glideMin) g.view.glide(...this.v);
      if (this.ui.play?.on && quick && end && p.mouse && !p.b) this.ui.play.hit(); if (quick && end && this.hand && !g.replay.on && !this.ui.play?.on) { if (this.tapT && now - this.tapT < INPUT.double && Math.hypot(p.x - this.tapX, p.y - this.tapY) < 40) { this.tapT = 0; const h = this.seek(p.x, p.y, 0).h; this.stop(); this.twice(h); } else { this.tapT = now; this.tapX = p.x; this.tapY = p.y; } }
      this.stop();
    }
    this.P.delete(e.pointerId); const two = this.G; this.G = null; if (this.main === null && this.P.size === 1 && (two || g.replay.on)) { const q = [...this.P.values()][0]; this.main = q.id; this.mode = 'look'; q.late = now + INPUT.rest; q.far = 1; this.v = [0, 0]; }
  }
  // two quick taps: on him, come close to that spot. anywhere else, back to him
  twice(h) { const v = this.g.view; if (v.mode !== 'orbit') return; if (h?.him && v.dist > 2.2) { v.follow(); v.dist = 1.7; v.foc = { seg: h.him.seg, rest: h.him.rest.clone() }; } else { v.follow(); v.dist = innerWidth < innerHeight ? 5.6 : 5; } }
  canvas() {
    const c = this.g.canvas, g = this.g; c.style.touchAction = 'none'; c.addEventListener('pointerdown', e => this.down(e)); c.addEventListener('pointermove', e => this.move(e)); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => this.up(e)); c.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => this.reset()); addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
    c.addEventListener('wheel', e => { e.preventDefault(); if (g.grab.active) g.grab.push(-e.deltaY * .003); else g.view.zoom(Math.exp(cl(e.deltaY, -240, 240) * (e.ctrlKey ? .009 : .0011)), this.ui.play?.on ? null : g.under(g.rayAt(e.clientX, e.clientY))); }, { passive: false });
  }
  keys() { const g = this.g; addEventListener('keydown', e => { if (e.target.matches('input,textarea')) return; g.view.keys[e.code] = 1; if (e.code === 'KeyQ') g.grab.spin = 1; if (e.code === 'KeyE') g.grab.spin = -1; if (e.code === 'KeyV') $('#view').click(); if (e.code === 'KeyR') $('#heal').click(); if (e.code === 'KeyF') g.view.follow(); if (e.code === 'KeyG') $('#drag')?.click(); }); addEventListener('keyup', e => { g.view.keys[e.code] = 0; if (e.code === 'KeyQ' || e.code === 'KeyE') g.grab.spin = 0; }); addEventListener('blur', () => { g.view.keys = {}; }); }
  stick() { const g = this.g, st = $('#stick'), kn = st.firstElementChild; let id = null; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } kn.style.transform = `translate(${x * 34}px,${y * 34}px)`; g.view.move = { x, y: -y }; }; st.onpointerdown = e => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = e => { if (e.pointerId === id) mv(e); }; st.onpointerup = st.onpointercancel = () => { id = null; kn.style.transform = ''; g.view.move = { x: 0, y: 0 }; }; }
}

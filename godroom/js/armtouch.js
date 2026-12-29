// Reads your thumbs (or the two mouse buttons) while you play as him. The left half of the screen is his left arm, the right half is his right arm.
// Double tap and keep pressing to hold on. Two fingers on the same side turn the view and zoom.
import { ARMS as T } from './tuning.js';
import { SIDE } from './arms.js';
export class ArmTouch {
  constructor(play) { this.play = play; this.g = play.g; this.reset(); }
  reset() { this.F = new Map(); this.last = { l: null, r: null }; this.btn = 0; this.me?.drop(); this.edge = [0, 0]; this.turned = -9; }
  get me() { return this.g.me?.arm; }
  // two quick taps in the same area
  twice(s, x, y) { const q = this.last[s]; return !!q && performance.now() - q.t < T.double && Math.hypot(x - q.x, y - q.y) < T.near; }
  press(s, x, y) { const h = this.twice(s, x, y); this.last[s] = null; this.me.press(SIDE[s], h); if (h) try { navigator.vibrate?.(8); } catch { /* no */ } }
  lift(s, f) { this.me.lift(SIDE[s]); const now = performance.now(); if (now - f.t < T.tap && Math.hypot(f.x - f.sx, f.y - f.sy) < T.near / 2) this.last[s] = { t: now, x: f.x, y: f.y }; }
  look(dx, dy) { this.turned = this.g.time; this.g.view.turn(dx, dy); }
  pull(s, dx, dy) { const o = this.me.drag(SIDE[s], dx, dy); if (o) this.look(o[0] * T.over, o[1] * T.over); }
  down(e) { const x = e.clientX, y = e.clientY; if (e.pointerType === 'mouse') { this.mouse(e); return; } const s = x < innerWidth / 2 ? 'l' : 'r', f = { s, x, y, sx: x, sy: y, t: performance.now() }, o = [...this.F.values()].find(q => q.s === s); if (o) { f.eye = 1; if (!o.eye && !this.me.A[SIDE[s]].want) { o.eye = 1; this.me.lift(SIDE[s]); } } else this.press(s, x, y); this.F.set(e.pointerId, f); }
  move(e) {
    if (e.pointerType === 'mouse') return this.mouse(e); const f = this.F.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; if (!f.eye) { f.x = e.clientX; f.y = e.clientY; this.pull(f.s, dx, dy); return; }
    const o = [...this.F.values()].find(q => q !== f && q.s === f.s && q.eye), a = o && Math.hypot(f.x - o.x, f.y - o.y); f.x = e.clientX; f.y = e.clientY; if (o) { const b = Math.hypot(f.x - o.x, f.y - o.y); if (a > 30 && b > 30) this.g.view.zoom(a / b, null); this.look(dx / 2, dy / 2); } else this.look(dx, dy);
  }
  up(e) { if (e.pointerType === 'mouse') return this.mouse(e); const f = this.F.get(e.pointerId); if (!f) return; this.F.delete(e.pointerId); if (!f.eye) this.lift(f.s, f); }
  // left button: left arm. right button: right arm. no button: look around
  mouse(e) {
    const b = e.type === 'pointercancel' ? 0 : e.buttons, x = e.clientX, y = e.clientY, dx = this.mx === undefined ? 0 : x - this.mx, dy = this.mx === undefined ? 0 : y - this.my; this.mx = x; this.my = y; for (const [bit, s] of [[1, 'l'], [2, 'r']]) { if (b & bit && !(this.btn & bit)) { this.press(s, x, y); this.F.set(s, { s, x, y, sx: x, sy: y, t: performance.now() }); } else if (!(b & bit) && this.btn & bit) { const f = this.F.get(s); if (f) { f.x = x; f.y = y; this.lift(s, f); this.F.delete(s); } } else if (b & bit) this.pull(s, dx, dy); }
    this.btn = b; if (!(b & 3)) this.look(dx, dy); const w = innerWidth, h = innerHeight, m = 24; this.edge = b & 3 ? [0, 0] : [x < m ? -1 : x > w - m ? 1 : 0, y < m ? -1 : y > h - m ? 1 : 0];
  }
  // the view comes along by itself
  frame(dt, x) {
    const v = this.g.view, me = this.g.me, a = (me.H.L || me.H.R)?.a, own = this.g.time - this.turned < 1.4; if (this.edge[0] || this.edge[1]) this.look(this.edge[0] * 420 * dt, this.edge[1] * 260 * dt); if (Math.abs(x) > .2 && me.st !== 'hang' && !own) v.yaw -= x * T.stick * dt; if (a && me.st === 'hang' && !own && Math.hypot(a.n.x, a.n.z) > .5) { const d = Math.atan2(a.n.x, a.n.z) - v.yaw, w = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(w) < 1.6) v.yaw += w * Math.min(1, dt * T.wall); v.pitch += (.10 - v.pitch) * Math.min(1, dt * .8); }
  }
}

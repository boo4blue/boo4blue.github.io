// The mini games for lifting: bench press, squat, deadlift, shoulder press and sit-ups. Each one drives the real bar with S.o, 0 easy end, 1 hard end.
import { cl, mix, rnd } from './math.js';
import { MINI as M } from './tuning.js';
const RED = '#c8323a', GREEN = '#2f9e5b', GOLD = '#d9a03c', INK = '#1c2434', BLUE = '#3f5fd6', PAPER = '#fbfaf6';
export const C = { RED, GREEN, GOLD, INK, BLUE, PAPER };
// Bench: hold to push. Keep your marker inside the green while it goes down to his chest and back up
class Bench {
  constructor(S) { this.S = S; this.m = 1; this.v = 0; this.u = 0; this.in = this.all = 0; }
  static how = 'Hold to push the bar up, let go to lower it. Stay in the green.';
  get wide() { return mix(M.bench.wide, M.bench.thin, this.S.hard); }
  get z() { return mix(.12, .88, .5 + .5 * Math.cos(this.u * 6.283)); }
  tick(dt) {
    const S = this.S, B = M.bench, push = S.held ? B.push : -B.sink * mix(.7, 1.35, S.hard); this.v = cl(this.v + push * dt, -B.top, B.top) * Math.exp(-dt * 2.4); this.m += this.v * dt; if (this.m < 0 || this.m > 1) { this.m = cl(this.m, 0, 1); this.v *= -.15; } const was = this.u; this.u += dt * B.rate * mix(1, .78, S.hard); const ok = Math.abs(this.m - this.z) < this.wide; this.ok = ok; this.all += dt; if (ok) this.in += dt; else S.strain += dt * B.strain * (.5 + S.hard); S.o = 1 - this.m;
    if (Math.floor(this.u) !== Math.floor(was)) { const k = this.in / this.all, q = k > .86 ? 2 : k > .58 ? 1 : 0; S.hit(q); S.rep(q, 2.8); this.in = this.all = 0; }
  }
  draw(c) { const { x, y, w, h } = c.tube(1), Y = v => y + h * (1 - v), t = this.wide * h; c.box(x, y, w, h, 14, '#fbfaf6e8'); c.box(x + 5, cl(Y(this.z) - t, y + 4, y + h - 8), w - 10, Math.min(2 * t, y + h - 4 - (Y(this.z) - t)), 9, this.ok ? GREEN : '#7fc79a'); c.box(x - 8, Y(this.m) - 7, w + 16, 14, 7, INK); c.text(`${Math.round(this.m * 100)}%`, x + w / 2, y + h + 20, 15, PAPER, 'center', 1); c.pad(this.S.held ? 'Pushing' : 'Hold', this.S.held); }
}
// Squat: hold to go down, let go in the green, then hit the button as the ring closes to drive up
class Squat {
  constructor(S) { this.S = S; this.d = 0; this.st = 'top'; this.v = 0; this.t = 0; this.next(); }
  static how = 'Hold to go down. Let go in the green, then tap as the ring closes to drive up.';
  next() { this.c = rnd(.70, .90); this.wide = mix(M.squat.wide, M.squat.thin, this.S.hard); }
  down() { if (this.st === 'top') { this.st = 'down'; this.v = .15; } else if (this.st === 'drive') { const e = Math.abs(this.t - M.squat.ring), q = e < M.squat.perfect ? 2 : e < M.squat.good ? 1 : 0; this.q = Math.min(this.q, 2); this.S.hit(q, null, null, q === 2 ? 'Drive' : null); this.q = Math.min(2, Math.round((this.q + q) / 2)); this.st = 'up'; this.boost = [.55, 1, 1.5][q]; } }
  up() { if (this.st === 'down') this.bottom(); }
  bottom() { const e = Math.abs(this.d - this.c), q = e < this.wide * .45 ? 2 : e < this.wide ? 1 : 0; this.S.hit(q, null, null, q ? (q === 2 ? 'Perfect depth' : 'Good depth') : this.d < this.c ? 'Too high' : 'Too low'); if (this.d > this.c + this.wide) this.S.strain += .12; this.q = q; this.st = q || this.d > .4 ? 'drive' : 'up'; this.boost = .8; this.t = 0; }
  tick(dt) {
    const S = this.S, Q = M.squat; this.t += dt; if (this.st === 'down') { this.v += dt * mix(.75, 1.5, S.hard); this.d += this.v * dt; if (this.d >= 1) { this.d = 1; this.bottom(); } } else if (this.st === 'drive') { if (this.t > Q.ring + Q.good) { S.hit(0); this.st = 'up'; this.boost = .5; S.strain += .08; } } else if (this.st === 'up') { this.d -= dt * this.boost * mix(1.25, .7, S.hard); S.strain += dt * .05 * S.hard; if (this.d <= 0) { this.d = 0; this.st = 'top'; S.rep(this.q ?? 1, 3.4); this.next(); } } S.o = this.d;
  }
  draw(c) { const { x, y, w, h } = c.tube(), Y = v => y + h * v; c.box(x, y, w, h, 14, '#fbfaf6e8'); c.box(x + 5, Y(this.c - this.wide), w - 10, h * Math.min(this.wide * 2, 1 - this.c + this.wide) - 3, 9, '#7fc79a'); c.box(x + 5, Y(this.c - this.wide * .45), w - 10, h * this.wide * .9, 6, GREEN); c.box(x - 8, Y(this.d) - 7, w + 16, 14, 7, INK); c.text('Depth', x + w / 2, y + h + 20, 14, PAPER, 'center', 1); const p = c.pad({ top: 'Hold to go down', down: 'Let go in the green', drive: 'Tap', up: 'Driving up' }[this.st], this.S.held && this.st === 'down'); if (this.st === 'drive') { const k = 1 - this.t / M.squat.ring; c.ring(p.x, p.y, p.r, 5, '#ffffff66'); c.ring(p.x, p.y, p.r * (1 + Math.max(-.2, k) * 1.5), 6, GOLD); } }
}
// Deadlift: left, right, left, right to pull it off the floor, then balance it at the top
class Dead {
  constructor(S) { this.S = S; this.h = 0; this.p = 0; this.st = 'pull'; this.last = 0; this.t = 0; this.n = 0; this.nv = 0; this.lock = 0; }
  static how = 'Tap left, right, left, right to pull. At the top, tap the side the needle leans away from to keep it straight.';
  down(p) { const D = M.dead, s = p.side; if (this.st === 'pull') { const alt = s !== this.last; this.p = Math.min(1.25, this.p + (alt ? D.tap : D.tap * .35)); this.last = s; this.S.g.sound.tone(null, .05, 120 + this.p * 120, 100, .05, 'square'); this.kick = s; this.kt = 0; } else if (this.st === 'lock') this.nv += s * D.nudge; }
  tick(dt) {
    const S = this.S, D = M.dead; this.t += dt; this.kt = (this.kt || 0) + dt; if (this.st === 'pull') { this.p = Math.max(0, this.p - dt * D.drain * mix(.75, 1.45, S.hard)); this.h = cl(this.h + (this.p - .34) * dt * mix(1.5, .85, S.hard), 0, 1); if (this.h > .05 && this.p < .3) S.strain += dt * .1 * (1 + S.hard); if (this.h >= 1) { this.st = 'lock'; this.lock = 0; this.n = rnd(-.2, .2); this.nv = 0; this.off = 0; this.took = this.t; } }
    else if (this.st === 'lock') { this.nv += (this.n * D.tip * mix(.8, 1.5, S.hard) + rnd(-1, 1) * 1.6) * dt; this.n += this.nv * dt; this.lock += dt; this.off += Math.abs(this.n) * dt; if (Math.abs(this.n) > 1) { S.hit(0, null, null, 'Lost it'); this.st = 'drop'; this.q = 0; } else if (this.lock > D.lock) { const a = this.off / this.lock, q = a < .22 && this.took < 4.5 ? 2 : a < .5 ? 1 : 0; S.hit(q, null, null, q === 2 ? 'Locked out' : null); S.hit(q ? 2 : 0, null, null, ' '); this.q = q; this.st = 'drop'; } }
    else { this.h = Math.max(0, this.h - dt * 1.7); if (!this.h) { S.g.sound.metal(null, .5); S.rep(this.q, 4); this.st = 'pull'; this.t = 0; this.p = 0; } } S.o = this.h; S.tilt = 0;
  }
  draw(c) {
    const S = this.S, { x, y, w, h } = c.tube(); c.box(x, y, w, h, 14, '#fbfaf6e8'); c.box(x + 6, y + h - 6 - (h - 12) * Math.min(1, this.p / 1.25), w - 12, (h - 12) * Math.min(1, this.p / 1.25), 8, this.p > .34 ? GOLD : RED); c.box(x - 4, y + h - 6 - (h - 12) * .272, w + 8, 3, 1, INK); c.text('Power', x + w / 2, y + h + 20, 14, PAPER, 'center', 1);
    if (this.st === 'lock') { const R = c.R, cx = R.x + R.w / 2, cy = R.y + R.h * .2, r = R.w * .38; c.box(cx - r, cy - 13, r * 2, 26, 13, '#fbfaf6e8'); c.box(cx - r * .3, cy - 9, r * .6, 18, 9, GREEN); c.box(cx + this.n * r * .94 - 5, cy - 19, 10, 38, 5, INK); c.text(`Hold it, ${Math.max(0, M.dead.lock - this.lock).toFixed(1)} s`, cx, cy - 30, 17, PAPER, 'center', 1); } else c.text(`Bar ${Math.round(this.h * 100)}% up`, c.R.x + c.R.w / 2, c.R.y + c.R.h * .16, 18, PAPER, 'center', 1);
    c.two('Left', 'Right', this.kt < .12 ? this.kick : this.st === 'pull' ? 0 : 0, this.st === 'pull' ? -this.last || -1 : 0); void S;
  }
}
// Shoulder press: the weight wants to fall to one side. Slide to keep it over his head
class Press {
  constructor(S) { this.S = S; this.a = 0; this.av = 0; this.u = 0; this.w = 0; this.sum = this.all = 0; }
  static how = 'Slide left and right to keep the ball in the middle. He presses while you balance.';
  tick(dt) {
    const S = this.S, P = M.press, k = S.steer; this.gust = (this.gust || 0) - dt; if (this.gust < 0) { this.gust = rnd(.7, 1.6); this.w = rnd(-1, 1) * mix(P.wind, P.gale, S.hard); } this.av += (this.a * mix(P.tip, P.tip2, S.hard) + this.w + k * P.steer) * dt; this.av *= Math.exp(-dt * 1.5); this.a += this.av * dt; const b = Math.abs(this.a), ok = b < P.ok; this.ok = ok; this.all += dt; this.sum += Math.min(1, b) * dt; if (!ok) S.strain += dt * P.strain * b;
    if (b > 1) { S.hit(0, null, null, 'Tipped'); S.strain += .14; this.a *= .3; this.av = 0; } const was = this.u; this.u += dt * (ok ? P.rate : P.rate * .25) * mix(1, .75, S.hard); S.tilt = this.a; S.o = .5 - .5 * Math.cos(this.u * 6.283); if (Math.floor(this.u) !== Math.floor(was)) { const m = this.sum / this.all, q = m < .19 ? 2 : m < .45 ? 1 : 0; S.hit(q); S.rep(q, 2.5); this.sum = this.all = 0; }
  }
  draw(c) { const R = c.R, cx = R.x + R.w / 2, cy = R.y + R.h * .36, r = R.w * .42, q = c.q; q.save(); q.translate(cx, cy); q.rotate(this.a * .35); c.box(-r, -8, r * 2, 16, 8, PAPER); c.box(-r * M.press.ok, -8, r * 2 * M.press.ok, 16, 4, this.ok ? GREEN : '#7fc79a'); c.disc(cl(this.a, -1, 1) * r * .95, -26, 18, this.ok ? INK : RED); q.restore(); c.disc(cx, cy + 14, 8, INK); c.text(`Up ${Math.round(this.S.o * 100)}%`, cx, cy + 46, 16, PAPER, 'center', 1); c.slider(this.S.steer); }
}
// Sit-ups: the needle swings. Hit it in the green, once for up and once for down
class Sit {
  constructor(S) { this.S = S; this.a = 0; this.t = 0; this.rise = 0; this.z = .3; this.q = 2; this.arm = 1; this.y = 0; }
  static how = 'Tap when the needle is in the green. The gold line in the middle is perfect.';
  get wide() { return mix(M.sit.wide, M.sit.thin, this.S.hard) * mix(1, .7, Math.min(1, this.S.combo / 30)); }
  down() { if (!this.arm) return; const e = Math.abs(this.n - this.z), q = e < this.wide * .32 ? 2 : e < this.wide ? 1 : 0; this.S.hit(q); this.arm = 0; this.flash = .15; if (q) { this.rise = 1 - this.rise; this.q = Math.min(this.q, q); if (!this.rise) { this.S.rep(this.q, 2.2); this.q = 2; } } this.move(); }
  move() { const w = this.z; this.z = (w > 0 ? -1 : 1) * rnd(.15, .75); }
  get n() { return Math.sin(this.a); }
  tick(dt) { const S = this.S, was = Math.cos(this.a); this.flash = Math.max(0, (this.flash || 0) - dt); this.a += dt * mix(M.sit.slow, M.sit.fast, Math.min(1, S.hard * .5 + S.combo / 40)); if (Math.sign(Math.cos(this.a)) !== Math.sign(was)) { if (this.arm && this.t > 1) { S.combo = 0; S.strain += .05; } this.arm = 1; } this.t += dt; this.y += (this.rise - this.y) * (1 - Math.exp(-dt * 7)); S.o = this.y; }
  draw(c) { const R = c.R, cx = R.x + R.w / 2, cy = R.y + R.h * .62, r = Math.min(R.w * .42, R.h * .56), A = v => -Math.PI / 2 + v * 1.15, q = c.q; c.arc(cx, cy, r, A(-1), A(1), 26, '#fbfaf6e8'); c.arc(cx, cy, r, A(cl(this.z - this.wide, -1, 1)), A(cl(this.z + this.wide, -1, 1)), 20, this.arm ? GREEN : '#a9cdb7'); c.arc(cx, cy, r, A(this.z - this.wide * .32), A(this.z + this.wide * .32), 20, GOLD); const a = A(this.n); q.strokeStyle = this.flash ? '#fff' : INK; q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); q.moveTo(cx + Math.cos(a) * r * .2, cy + Math.sin(a) * r * .2); q.lineTo(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18)); q.stroke(); c.disc(cx, cy, 13, INK); c.text(this.rise ? 'Down' : 'Up', cx, cy + 40, 24, PAPER, 'center', 1); }
}
export const LIFTS = { bench: Bench, squat: Squat, dead: Dead, press: Press, sit: Sit };

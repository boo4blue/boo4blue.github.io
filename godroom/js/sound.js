// Every sound is made on the spot from noise and tones, so it always matches how hard and what was hit.
import { live } from './settings.js';
import { cl, rnd } from './math.js';
export class Sound {
  constructor(cam) { this.cam = cam; this.on = true; this.last = {}; }
  wake() { if (this.a) { if (this.a.state !== 'running') this.a.resume().catch(() => {}); return; } try { const a = this.a = new (window.AudioContext || window.webkitAudioContext)(), n = a.sampleRate * 2, b = this.noise = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; br = br * .97 + w * .03; d[i] = w * .6 + br * 3; } this.out = a.createDynamicsCompressor(); this.master = a.createGain(); this.master.gain.value = live.volume / 100; this.out.connect(this.master); this.master.connect(a.destination); } catch { this.a = null; } }
  gate(k, t) { const n = performance.now() / 1000; if (n - (this.last[k] || 0) < t) return false; this.last[k] = n; return true; }
  far(p) { if (!p) return 1; return cl(3.2 / (1.6 + p.distanceTo(this.cam.position)), .05, 1); }
  hiss(p, vol, f, q, t, { type = 'bandpass', f2, delay = 0, attack = .002 } = {}) { const a = this.a; if (!a || !this.on) return; const s = a.createBufferSource(), g = a.createGain(), fl = a.createBiquadFilter(), T = a.currentTime + delay; s.buffer = this.noise; s.playbackRate.value = rnd(.85, 1.15); fl.type = type; fl.frequency.setValueAtTime(f, T); if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), T + t); fl.Q.value = q; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol * this.far(p), T + attack); g.gain.exponentialRampToValueAtTime(.0004, T + t); s.connect(fl); fl.connect(g); g.connect(this.out); s.start(T, rnd(0, 1.2)); s.stop(T + t + .05); }
  tone(p, vol, f, f2, t, type = 'sine', delay = 0) { const a = this.a; if (!a || !this.on) return; const o = a.createOscillator(), g = a.createGain(), T = a.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + t); g.gain.setValueAtTime(vol * this.far(p), T); g.gain.exponentialRampToValueAtTime(.0004, T + t); o.connect(g); g.connect(this.out); o.start(T); o.stop(T + t + .05); }
  thud(p, hit, hard = 1) { if (!this.gate('thud', .035)) return; const v = cl(hit / 16, .04, 1); this.tone(p, v * .9, 130 - v * 40, 42, .10 + v * .12); this.hiss(p, v * .7, 300 + hard * 500, .7, .06 + v * .08, { type: 'lowpass' }); if (hit > 6) this.hiss(p, v * .5, 1800, 1, .05); if (hit > 9) this.hiss(p, v * .5, 700, 3, .16, { f2: 200, delay: .02 }); }
  crack(p, hit) { const v = cl(hit / 16, .2, 1); for (let i = 0; i < 4; i++) this.hiss(p, v * rnd(.5, 1), rnd(1400, 3400), 5, .028, { delay: i * rnd(.008, .022) }); this.tone(p, v * .4, 420, 90, .05, 'square'); }
  slice(p, d) { this.hiss(p, .35 + d * .3, 5200, 1.2, .10, { f2: 1700 }); this.hiss(p, .3 + d * .4, 900, 2, .13, { f2: 300, delay: .03 }); }
  tear(p) { for (let i = 0; i < 7; i++) this.hiss(p, rnd(.3, .6), rnd(500, 1600), 2.5, .07, { delay: i * .024, f2: 250 }); this.tone(p, .5, 100, 40, .2); }
  splat(p, k = 1) { if (!this.gate('splat', .05)) return; this.hiss(p, .16 * k, 900, 1.4, .08, { f2: 260 }); }
  glass(p, k = 1) { for (let i = 0; i < 9; i++) this.tone(p, .10 * k * rnd(.4, 1), rnd(2200, 7200), rnd(1800, 5000), rnd(.06, .3), 'sine', i * rnd(.004, .03)); this.hiss(p, .5 * k, 5200, .8, .16); }
  wood(p, k = 1) { this.tone(p, .5 * k, rnd(190, 260), 110, .09, 'triangle'); for (let i = 0; i < 4; i++) this.hiss(p, .5 * k, rnd(900, 2400), 4, .04, { delay: i * rnd(.01, .03) }); }
  metal(p, k = 1) { if (!this.gate('metal', .05)) return; for (const f of [523, 1187, 1893, 2760]) this.tone(p, .10 * k, f * rnd(.97, 1.03), f * .99, rnd(.25, .8)); this.hiss(p, .3 * k, 3500, 1, .05); }
  gun(p, big) { this.hiss(p, 1, big ? 900 : 1500, .5, big ? .32 : .18, { type: 'lowpass', f2: 160 }); this.hiss(p, .8, 4200, .5, .05); this.tone(p, 1, big ? 120 : 170, 38, .16); this.hiss(p, .25, 500, .4, .8, { type: 'lowpass', f2: 90, delay: .05 }); }
  boom(p) { this.tone(p, 1.4, 95, 24, .9); this.hiss(p, 1.4, 1100, .3, 1.3, { type: 'lowpass', f2: 60 }); this.hiss(p, .8, 3800, .6, .12); }
  zap(p) { for (let i = 0; i < 9; i++) this.hiss(p, rnd(.3, .8), rnd(2400, 7000), 3, .035, { delay: i * rnd(.02, .05) }); this.tone(p, .4, 120, 60, .5, 'sawtooth'); }
  fire(p) { if (!this.gate('fire', .16)) return; this.hiss(p, .14, rnd(420, 900), .7, .35, { attack: .08 }); if (Math.random() < .4) this.hiss(p, .2, rnd(1600, 3000), 5, .02); }
  sizzle(p) { if (this.gate('siz', .1)) this.hiss(p, .16, 6500, .8, .2, { attack: .03 }); }
  whoosh(p, k = 1) { if (this.gate('who', .1)) this.hiss(p, .28 * k, 500, 1.1, .26, { f2: 1500, attack: .09 }); }
  step(p, k = 1) { this.hiss(p, .10 * k, 260, .8, .06, { type: 'lowpass' }); this.hiss(p, .05 * k, 1800, 1, .03); }
  snip(p) { this.hiss(p, .3, 6200, 4, .03); this.hiss(p, .3, 4800, 4, .03, { delay: .07 }); }
  ui() { this.tone(null, .05, 620, 760, .05); } good() { [523, 659, 784].forEach((f, i) => this.tone(null, .09, f, f, .22, 'triangle', i * .08)); } gloom() { this.tone(null, .22, 110, 82, 1.1, 'triangle'); this.tone(null, .12, 164, 123, 1.1, 'triangle', .1); }
}

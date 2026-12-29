// Auto mode: brings him back after he dies, and keeps putting him on the same trap until he learns to beat it.
import { live } from './settings.js';
export class Auto {
  constructor(app) { this.app = app; this.g = app.g; this.t = 0; this.off = 0; this.idle = 0; }
  get trap() { return live.autoTrap && this.g.pit?.last || null; }
  get on() { return live.autoLife || !!this.trap; }
  // he just died. returns true when the big card should stay away
  died() { this.t = 0; return this.on && live.quiet; }
  put(T) { const g = this.g; if (g.C.vit.dead) g.respawn(); else if (live.autoHeal) this.fix(); g.pit.put(T); this.off = this.idle = 0; this.hp = g.C.vit.trail.length; this.app.save(); }
  fix() { const g = this.g, at = g.C.rag.pos('pelvis'); void at; g.enter(g.C.def); }
  tick(dt) {
    const g = this.g, C = g.C; if (!C || g.menu || g.paused || g.replay.on || g.creating || g.rescue) return; const T = this.trap; if (C.vit.dead) { if (!this.on) return; this.t += dt; if (this.t > Math.max(.4, live.autoWait)) { document.querySelector('#death').hidden = true; if (T) this.put(T); else { g.respawn(); this.app.save(); } this.t = 0; } return; }
    if (!T || g.grab.isHim) { this.off = this.idle = 0; return; } const p = C.rag.pos('pelvis'), b = T.box || T.zone || [2, 2], out = Math.abs(p.x - T.x) > b[0] + .6 || Math.abs(p.z - T.z) > b[1] + .6; this.off = out ? this.off + dt : Math.max(0, this.off - dt); const n = C.vit.trail.at(-1)?.t || 0; if (n !== this.last) { this.last = n; this.idle = 0; } else this.idle += dt; if (this.off > live.autoAway) { g.say(`Back on it: ${T.name}`); this.put(T); } else if (this.idle > live.autoStuck) { g.say(`Again: ${T.name}`); this.put(T); }
  }
}

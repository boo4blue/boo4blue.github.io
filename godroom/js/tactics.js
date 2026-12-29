// How creatures work together. Each one gets a place around him and only a few may attack at once. The ones behind him go first when
// somebody has his attention in front, so they pin him from two sides.
import { live } from './settings.js';
import { cl } from './math.js';
import { FOE as F } from './tuning.js';
const turn = a => ((a + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI;
export class Tactics {
  constructor(foes) { this.f = foes; this.t = 0; this.said = -99; }
  plan(dt, L, him, yaw) {
    if ((this.t -= dt) > 0) return; this.t = F.think; const g = this.f.g, now = g.time, n = L.length; if (!n) return; if (!live.foeTeam) { for (const f of L) { f.go = true; f.slot = null; } return; }
    for (const f of L) { f.ang = Math.atan2(f.pos.x - him.x, f.pos.z - him.z); f.front = Math.abs(turn(f.ang - yaw)); }
    // places in a circle, given out in the order they already stand so nobody has to cross
    const near = L.filter(f => !f.D.far || f.D.hit.k > 1), S = [...near].sort((a, b) => a.ang - b.ang), m = S.length; if (m) { const lead = S.reduce((a, b) => a.front < b.front ? a : b), i0 = S.indexOf(lead), base = m > 1 ? lead.ang : lead.ang; for (let i = 0; i < m; i++) S[(i0 + i) % m].slot = turn(base + i / m * 6.28318); if (m === 2) { S[(i0 + 1) % 2].slot = turn(yaw + Math.PI); lead.slot = turn(yaw); } } for (const f of L) if (!near.includes(f)) f.slot = f.ang;
    // turns to attack
    const max = Math.max(1, Math.round(live.foeHits)), on = L.filter(f => f.go && now < f.goT && f.ok); for (const f of L) if (!on.includes(f)) f.go = false; const pinned = on.some(f => f.front < 1.2) || L.some(f => f.front < 1.2 && f.dist < 1.8); const Q = L.filter(f => !f.go && f.ok && now > f.rest - .2 && now > (f.offT || 0)).sort((a, b) => score(b) - score(a)); function score(f) { return (pinned ? f.front * .9 : 1.6 - f.front * .5) - f.dist * .35 + (f.hp / f.max) * .5 + f.luck; } while (on.length < max && Q.length) { const f = Q.shift(); f.go = true; f.goT = now + F.turn * (.7 + f.luck); on.push(f); }
    if (n > 2 && now - this.said > 25 && S.length > 2) { const spread = Math.min(...S.map((f, i) => Math.abs(turn(S[(i + 1) % m].ang - f.ang)))); if (spread > 6.28 / m * .55 && S.every(f => f.dist < 3.4)) { this.said = now; g.say('They have him surrounded'); g.C.vit.fear = cl(g.C.vit.fear + .3, 0, 1); } }
  }
}

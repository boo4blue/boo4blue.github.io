// The operating table's Body parts button: what he still has, a close look at each place, and a clean cut.
import { V } from './math.js';
import { RESCUE as T, SURGERY as K } from './tuning.js';
import { Robot, KINDS, partWord } from './robot.js';
import { CutMode, FINGERS, fingers, cutFinger, backFinger } from './cuts.js';

// name, side letter, limb, where along the limb to cut (0 shoulder or hip, 1 elbow or knee, 2 wrist or ankle), what must still be on, what stays behind
const PARTS = ['L', 'R'].flatMap(s => { const w = s === 'L' ? 'Left' : 'Right'; return [
  [`${w} arm`, 'arm' + s, K.top, 'FA_' + s, 'UA_' + s], [`${w} hand`, 'arm' + s, K.end, 'HA_' + s, 'FA_' + s],
  [`${w} leg`, 'leg' + s, K.top, 'SH_' + s, 'TH_' + s], [`${w} foot`, 'leg' + s, K.end, 'FT_' + s, 'SH_' + s],
]; });
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };

export class BodyMenu {
  constructor(g, app) {
    this.g = g; this.app = app; this.pick = null; this.robot = new Robot(g); this.cm = new CutMode(g, this);
    this.open = el('button', 'bp-open', 'Body parts'); this.box = el('div', 'bp-box'); this.box.hidden = true;
    this.open.onclick = () => { g.sound.ui(); this.box.hidden = !this.box.hidden; if (this.box.hidden) this.look(null); else this.draw(); };
    document.body.append(this.open, this.box);
  }
  there(p) { return !!this.g.C?.rag.seg[p[3]]?.on; }
  draw() {
    const list = el('div', 'bp-list');
    for (const p of PARTS) { const b = el('button', this.there(p) ? '' : 'bp-gone', p[0]); b.append(el('small', '', this.there(p) ? 'there' : 'gone')); b.setAttribute('aria-pressed', this.pick === p); b.onclick = () => { this.g.sound.ui(); this.look(p); this.draw(); }; list.append(b); }
    this.box.replaceChildren(list);
    const top = el('button', 'bp-cut', this.cm.on ? 'Stop cutting' : 'Cut anywhere (tap him)'); top.onclick = () => { this.g.sound.ui(); if (!this.cm.on) this.look(null); this.cm.set(!this.cm.on); this.draw(); }; this.box.prepend(top);
    const p = this.pick; if (p && this.there(p)) { const c = el('button', 'bp-cut', `Cut off ${p[0].toLowerCase()}`); c.onclick = () => this.cut(p); top.after(c); }
    if (p && p[2] === K.end && p[1][0] === 'a' && this.there(p)) { const s = p[1].at(-1), f = fingers(this.g.C, s), box = el('div', 'bp-list'); FINGERS.forEach((n, i) => { const b = el('button', '', `Cut ${n.toLowerCase()}`); b.disabled = !f[i]; b.onclick = () => { cutFinger(this.g, s, i); this.draw(); }; box.append(b); if (f[i] < (i === 4 ? 2 : 3)) { const r = el('button', '', `Put ${n.toLowerCase()} back`); r.onclick = () => { backFinger(this.g, s, i); this.draw(); }; box.append(r); } }); (top.nextSibling || top).before(box); top.after(box); }
    const u = p && !this.there(p) && !this.g.C.vit.dead ? this.robot.at(p[1]) : null; if (u !== null) for (const [kind, name] of KINDS) { const f = el('button', 'bp-fit', `${name} ${partWord(p[1], u)}`); f.onclick = () => { this.g.sound.ui(); if (this.robot.start(p[1], kind)) { this.box.hidden = true; this.look(p); } }; this.box.append(f); }
  }
  // camera over the place: the cut, or where it would be made. null: back to the whole table
  look(p) {
    this.pick = p; const g = this.g, w = g.view; if (!g.rescue || !g.C) return;
    if (!p) { w.dist = T.dist; w.spot = V(0, T.top, innerWidth < innerHeight ? -.46 : -.22); return; }
    const at = g.C.rag.pos(this.there(p) && p[2] !== K.end ? p[4] : p[4]); w.dist = K.zoom; w.spot = V(at.x, at.y, at.z + .12);
  }
  // a surgeon's cut: the vessels are clamped, so he does not bleed out
  cut(p) {
    this.robot.cancel(); const g = this.g, C = g.C, s = p[1].at(-1), arm = p[1][0] === 'a', seg = p[2] === K.end ? p[3] : p[4];
    const rest = C.sk.J[(arm ? 'sh' : 'hip') + s].clone(), world = C.rag.pos(p[4]).clone();
    const awake = C.vit.awake; g.hurt.lose(seg, { rest, u: p[2] }, world, 'surgery', 'cut');
    for (const x of C.wounds.list) if (x.stump) x.bleed = 0;
    C.vit.pain = Math.min(C.vit.pain, K.pain); C.vit.awake = awake; this.look(p); this.draw();
  }
  tick() { this.robot.dress(); const on = !!this.g.rescue && !!this.g.C; if (!on) { this.robot.cancel(); if (this.cm.on) this.cm.set(false); } this.open.hidden = !on; if (!on && !this.box.hidden) { this.box.hidden = true; this.pick = null; } }
}

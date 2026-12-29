// Falling things break bones: what matters is the energy of the thing as it lands on him (half its kilos times speed squared).
import { DROP as D, HURT } from './tuning.js';
import { live } from './settings.js';
import { partName } from './vitals.js';

export function fallBones(g, seg, world, joules) {
  const C = g.C, s = C?.rag.seg[seg]; if (!s || !s.on || !joules) return;
  const x = joules / (HURT.bone[s.kind] * C.def.stats.bones * live.bones);
  if (x > D.snap) { if (C.vit.breakBone(seg, x > D.open && s.kind.length === 2)) { g.sound.crack(world, 14); g.say?.(`Broken: ${partName(seg)}`); } }
  else if (x > D.crack && C.vit.crack(seg)) { g.sound.crack(world, 7); g.say?.(`Cracked: ${partName(seg)}`); }
}

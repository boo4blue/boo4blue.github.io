// Makes the settings that are not simple numbers happen: picture quality, sound, what is on the screen, which side the buttons are on.
import * as THREE from 'three';
import { live, onSetting, BLOOD } from './settings.js';
import { resize } from './world.js';
import { BLOOD_ON } from './skin.js';
const LEVEL = { Auto: 1, Fastest: .42, Low: .6, Medium: .8, High: 1, Best: 1.35 };
export function applySettings(app) {
  const g = app.g, env = g.env, R = env.renderer, B = document.body.classList; env.auto = 1;
  const picture = () => { env.res = Math.min(2, LEVEL[live.quality] * live.res / 100 * (live.quality === 'Auto' ? env.auto : 1)); env.fov = live.fov; resize(env, innerWidth, innerHeight); };
  const shadows = () => { const k = live.quality === 'Fastest' ? 'Off' : live.shadow, sun = env.sun, base = env.phone ? 1024 : 2048, n = { Low: base / 4, Normal: env.auto < .7 && live.quality === 'Auto' ? base / 2 : base, High: base * 2 }[k] || 512; sun.castShadow = k !== 'Off'; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; } R.shadowMap.autoUpdate = live.shadowEvery <= 1; R.shadowMap.needsUpdate = true; };
  g.lighter = () => { if (live.quality !== 'Auto') return; env.auto *= .82; picture(); shadows(); };
  onSetting(key => {
    const is = (...k) => !key || k.includes(key); if (is('quality', 'res', 'fov')) picture(); if (is('quality', 'shadow', 'shadowEvery')) shadows(); if (is('volume') && g.sound.master) g.sound.master.gain.value = live.volume / 100; if (is('sky')) R.toneMappingExposure = .80 * live.sky / 100; if (is('ui')) document.documentElement.style.setProperty('--ui', live.ui / 100);
    if (is('bloodColor')) { live.bloodColor === 'Red' ? BLOOD_ON.value.setRGB(.50, .015, .02) : BLOOD_ON.value.copy(new THREE.Color(BLOOD[live.bloodColor])).multiplyScalar(1.25); } if (key === 'stains') g.fx.clean();
    B.toggle('nocard', !live.card); B.toggle('notalk', !live.talk); B.toggle('notips', !live.tips); B.toggle('noviews', !live.views); B.toggle('nostates', !live.stateList); B.toggle('lefty', live.left); document.querySelector('#fps').hidden = !live.fps; app.panel?.sync(key); app.ui?.sync?.();
  });
}

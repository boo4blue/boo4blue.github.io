// Every setting you can change. live holds the current values and the rest of the game just reads them.
// kind: rate = 1% to 1000% of normal, on = switch, num = plain number, pick = one of a few words
import { store } from './saves.js';
const rate = (key, name, what = '') => ({ key, name, what, kind: 'rate', def: 1 });
const on = (key, name, def, what = '') => ({ key, name, what, kind: 'on', def });
const num = (key, name, def, min, max, step, unit = '', what = '') => ({ key, name, what, kind: 'num', def, min, max, step, unit });
const pickOne = (key, name, def, list, what = '') => ({ key, name, what, kind: 'pick', def, list });
export const SETTINGS = {
  Him: [
    on('hairGrows', 'Hair grows', true, 'Off keeps his hair and beard the length they are now'), rate('hair', 'Hair growth'), rate('heal', 'Healing'), rate('age', 'Aging'), rate('bleed', 'Bleeding'), rate('blood', 'Making new blood'), rate('pain', 'Pain'), rate('fear', 'Fear'), rate('tire', 'Getting tired'), rate('rest', 'Getting his breath back'), rate('train', 'Training gains'), rate('move', 'Walking and running speed'), rate('rise', 'Getting back up'), rate('wake', 'Waking up'),
    rate('bones', 'Bone strength'), rate('skin', 'Skin strength'), rate('muscle', 'Muscle strength'), rate('climb', 'Climbing and carrying strength'), rate('burn', 'Burning damage'), rate('freeze', 'Freezing'), rate('drown', 'Running out of air'), rate('poison', 'Poison'), rate('states', 'How fast sprays and shots wear off'), rate('evolve', 'Evolution speed'), rate('heart', 'Heartbeat speed'),
  ],
  Mind: [
    on('smart', 'He learns', true, 'Remembers what hurt and killed him, and stays away from it'), on('fights', 'Fights back', true, 'Counterattacks, throws things and breaks out of your hand'), on('items', 'Picks things up', true, 'Carries, eats, throws and uses what you drop, if he is strong enough'), on('cares', 'Treats his own wounds', true),
    rate('learn', 'Learning speed'), rate('fight', 'Getting better at fighting'), rate('dodge', 'How often he dodges'), rate('block', 'How often he blocks'), rate('counter', 'How often he counterattacks'), rate('grip', 'Breaking out of your hand'), rate('lift', 'How much he can lift'),
  ],
  World: [
    rate('time', 'Speed of everything', 'Below 100% is slow motion'), rate('gravity', 'Gravity'), rate('traps', 'Trap speed'), rate('boom', 'Explosion power'), rate('knock', 'Knockback'), rate('harm', 'Damage to him'), rate('fly', 'Speed of shots and throws'), rate('gas', 'How long gas and storms last'), rate('fire', 'How long fire burns'), rate('spread', 'How fast fire spreads'), rate('tough', 'How tough things are'), rate('weight', 'Weight of new things'), rate('bounce', 'Bounciness of new things'), rate('foeSpeed', 'Creature speed'), rate('foePower', 'Creature strength'), rate('foeHealth', 'Creature health'), num('foeMax', 'Most creatures at once', 12, 1, 40, 1), num('foeHits', 'How many may attack him at the same time', 3, 1, 12, 1), on('foeTeam', 'Creatures work as a group', true, 'They surround him and attack from behind while one keeps him busy'),
  ],
  Auto: [
    on('autoLife', 'Auto respawn', false, 'He comes back by himself after he dies'), num('autoWait', 'Wait before he comes back', 3, 0, 20, 1, ' s'), on('autoTrap', 'Auto retry trap', false, 'In the Death Pit he goes back on the last trap you picked, also when he walks away from it'), num('autoAway', 'Time away from the trap', 4, 1, 30, 1, ' s', 'How long he can be off it before he is put back'), on('autoClone', 'New clone after he wins', true, 'In the Clone room'), num('autoStuck', 'Time on a trap that does nothing', 20, 5, 120, 5, ' s', 'Then he is placed again'), on('autoHeal', 'Fix him up before every retry', true), on('quiet', 'Skip the death card in auto', true, 'Shows one line instead'),
  ],
  Performance: [
    on('auto60', 'Auto 60 fps', false, 'Turns the settings below down one by one until the game runs at 60 frames per second. Switch it off to get your settings back'), pickOne('quality', 'Quality', 'Auto', ['Auto', 'Fastest', 'Low', 'Medium', 'High', 'Best'], 'Auto lowers it by itself when the game is slow'), num('res', 'Sharpness', 100, 30, 150, 5, '%'), pickOne('shadow', 'Shadows', 'Normal', ['Off', 'Low', 'Normal', 'High']), num('shadowEvery', 'Frames between shadow updates', 1, 1, 4, 1), num('drops', 'Most blood drops in the air', 420, 0, 420, 20), num('stains', 'Most stains on the floor', 320, 0, 320, 20), num('smoke', 'Fire, smoke and gas', 100, 10, 100, 10, '%'), num('things', 'Most things in the room', 46, 10, 120, 2), num('shards', 'Most broken pieces', 90, 10, 200, 10), num('cap', 'Frame limit', 0, 0, 120, 15, ' fps', '0 means no limit'), on('fps', 'Show frames per second', false),
  ],
  Controls: [
    num('turn', 'Turning speed', 100, 20, 300, 10, '%'), num('zoom', 'Zoom speed', 100, 20, 300, 10, '%'), num('glide', 'Glide after you let go', 100, 0, 250, 10, '%', 'How far the view keeps turning after a flick'), on('holdGrab', 'Hold still to grab him', true, 'With a weapon in your hand. Keep your finger still on him and your hand takes him'), on('fat', 'Easy touch', true, 'Touching right next to him counts too'), on('buzz', 'Vibrate', true, 'A tiny buzz when you grab or hit'),  num('fly2', 'Free camera speed', 100, 20, 500, 10, '%'), on('flipX', 'Flip left and right', false), on('flipY', 'Flip up and down', false), rate('hand', 'Strength of your hand'), rate('push', 'Moving it with your other finger'), rate('spin', 'Spin speed'), num('fov', 'Field of view', 42, 25, 90, 1, '\u00b0'), num('shake', 'Camera shake', 100, 0, 200, 10, '%'), on('left', 'Buttons on the left side', false), on('buzz', 'Vibrate on hard hits', true, 'Only on phones that can'),
  ],
  Screen: [
    on('zeroSee', 'Show Zero', true, 'The floating light. Touch it to go somewhere else'), on('zeroTalk', 'Zero talks', true), num('zeroEvery', 'Time between his lines', 22, 5, 120, 1, ' s'), num('volume', 'Sound volume', 80, 0, 100, 5, '%'), num('ui', 'Button and text size', 100, 75, 140, 5, '%'), on('card', 'Show his health', true), on('talk', 'Show messages', true), on('tips', 'Show weapon tips', true), on('views', 'Show the skin, muscle and bone buttons', true), on('stateList', 'Show what is affecting him', true), pickOne('bloodColor', 'Blood color', 'Red', ['Red', 'Dark', 'Blue', 'Green', 'Purple', 'Gold', 'Black', 'White']), rate('bloodAmount', 'Amount of blood'), num('sky', 'Brightness', 100, 40, 180, 5, '%'),
  ],
};
export const ALL = Object.values(SETTINGS).flat();
export const BLOOD = { Red: '#7a0509', Dark: '#3a0205', Blue: '#0a2f9a', Green: '#1f8a1a', Purple: '#5a0a8a', Gold: '#c08a10', Black: '#08080a', White: '#e8e4dc' };
export const live = Object.fromEntries(ALL.map(s => [s.key, s.def]));
const hooks = [];
export const onSetting = f => { hooks.push(f); f(null); };
export const set = (key, v, quiet) => { live[key] = v; const o = store.data.options.set ??= {}; const d = ALL.find(s => s.key === key); if (d && d.def === v) delete o[key]; else o[key] = v; if (!quiet) store.save(); for (const f of hooks) f(key); };
export const loadSettings = () => { const o = store.data?.options.set || {}; for (const s of ALL) if (o[s.key] !== undefined && typeof o[s.key] === typeof s.def) live[s.key] = o[s.key]; for (const f of hooks) f(null); };
export const resetSettings = group => { for (const s of group ? SETTINGS[group] : ALL) { live[s.key] = s.def; delete store.data.options.set?.[s.key]; } store.save(); for (const f of hooks) f(null); };

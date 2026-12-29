// Every number that decides how the game feels lives here. Nothing else has loose numbers in it.
// Lengths are metres, speeds metres per second, masses kilograms, times seconds unless a name says otherwise.
export const PHYS = { gravity: 9.81, step: 1 / 120, maxSteps: 4, solver: 8 };

export const BODY = {
  pump: 1.05,                                // muscles swell this much during a set
  rigHeight: 4.86,            // height of the character in drawing units
  bmi: 23,                    // a normal build; muscle and fat add to it
  armOut: 35,                 // degrees the arms stick out in the resting shape
  limitGain: 26,              // how firmly a joint stops at the end of its range
  looseDamp: 1.6,             // how quickly a limp limb stops swinging
};

export const GRAB = {
  pull: 16, maxSpeed: 19, lead: .5, follow: 45, slide: 1.5, keys: 420,   // slide: how far your other finger moves it, 1 = as far as the finger
   force: 6500, share: .55,   // how hard and fast your hand moves him
  objectForce: 5200, spin: 9, throwKeep: 1,
  ripSpeed: 9,                // how fast you must pull to rip out hair
};

// what a hit does. speed is how fast the two things meet, per body part
export const HURT = {
  bruise: 2.6, scrape: 2.2, split: 6.2, crack: 8.2, snap: 11.0, burst: 19, tearOff: 29,
  hard: { floor: 1, ice: .95, gold: 1.1, cloth: .15, paper: .1, food: .12, glow: .8,  wall: 1, metal: 1.12, stone: 1.1, wood: .82, glass: .8, rubber: .3, flesh: .35, plastic: .6 },
  bone: { head: .92, chest: 1.0, pelvis: 1.25, UA: 1.0, FA: .86, HA: .8, TH: 1.35, SH: .98, FT: .85 },
  skin: { head: .85, chest: 1.15, pelvis: 1.2, UA: 1.05, FA: .95, HA: .9, TH: 1.15, SH: .85, FT: .95 },
  longFall: 17.5, landing: .45, fallStop: 5, fallKill: 6,   // after a long fall every bit of speed he loses while landing counts
  stop: 13.5, stopKill: 14,   // speed lost in one instant that starts to hurt his insides, and how much more is certain death
  repeat: .22,                // seconds before the same part can be hurt again by the same kind of hit
};

export const VITAL = {
  bloodPerKg: 70,             // ml
  restHeart: 66, maxHeart: 205,
  clot: 1 / 420,              // how fast small bleeding slows by itself, per second
  faint: .70, critical: .60, dead: .47,   // share of his blood that is left
  bloodBack: 1 / (28 * 86400),            // refills over about four weeks
  brainNoAir: 260,            // seconds without a heartbeat before the brain dies
  painFade: 1 / 45,
};

export const HEAL = {          // days for a normal person with recovery 1
  bruise: 14, scrape: 9, cut: 14, deep: 28, hole: 24, burn1: 6, burn2: 20, burn3: 90, frost: 40, flesh: 75,
  bone: 48, organ: 30, scarFade: 420, tooth: 0,
  tougher: { bone: .035, skin: .012, max: 3 },   // healing leaves him a little stronger than before
};

export const HAIR = {
  day: { scalp: .00042, beard: .00039, mustache: .00036, sideburns: .00038, brows: .00016 },   // metres of growth a day
  max: { scalp: .60, beard: .42, mustache: .16, sideburns: .20, brows: .012 },
  stubble: .0016, ripBack: 21,        // days before a ripped-out hair starts again
  singe: .35, burnRate: 1.3, spread: 2.4,   // how fast fire eats it and runs across it
  swing: .55,
};

export const FIRE = { spread: .30, burn2: 3, burn3: 9, life: 13, smother: 1.6, panic: 1 };
export const ICE = { cool: .34, thaw: .035, solid: .72, shatter: 5.2 };

export const BRAIN = {
  hears: 7,                                  // he dances to music this close
  strong: 46, weak: 7, stunned: 2.2,         // how firmly his muscles hold a pose
  walk: 1.15, run: 3.7, limp: .6, crawl: .33, accel: 7,
  support: 2.6, rise: 1.25,                  // rise = seconds to get up
  tripImpulse: 1.1,                          // speed change of the body that knocks him over
  scaredOf: 2.6,                             // he backs off from your hand inside this many metres after you hurt him
  trainDelay: 7,
};

export const TRAIN = {         // gain per minute of doing it, before diminishing returns
  pushups: { arms: .020, core: .010 }, squats: { legs: .022, core: .006 }, laps: { stamina: .024, legs: .008, speed: .012 }, punches: { arms: .010, speed: .010 },
  cap: 4,
};

export const LIFE = { oldAge: 72, riskDouble: 7, base: .035, greyFrom: 34, greyTo: 72 };

export const TIME = [          // steps on the speed slider: label and seconds of his life per real second
  ['Real time', 1], ['1 min a second', 60], ['10 min a second', 600], ['1 hour a second', 3600], ['6 hours a second', 21600], ['1 day a second', 86400], ['1 week a second', 604800], ['1 month a second', 2629800], ['1 year a second', 31557600],
];

// how strong each material is (impact in newton-seconds that breaks a piece), its weight and grip
export const MATERIAL = {
  wood: { density: 520, breaks: 46, friction: .7, bounce: .12, color: '#b98650' },
  glass: { density: 1100, breaks: 5, friction: .4, bounce: .05, color: '#cfeeff' },
  clay: { density: 1100, breaks: 11, friction: .7, bounce: .05, color: '#c8704a' },
  metal: { density: 2600, breaks: 9e9, friction: .5, bounce: .15, color: '#9aa4b2' },
  flesh: { density: 1050, breaks: 34, friction: .95, bounce: .04, color: '#b04040' },
  stone: { density: 2200, breaks: 260, friction: .85, bounce: .05, color: '#a7a39b' },
  rubber: { density: 260, breaks: 9e9, friction: .95, bounce: .78, color: '#d94b3a' },
  plastic: { density: 420, breaks: 40, friction: .5, bounce: .3, color: '#e4e6ea' },
  cloth: { density: 160, breaks: 24, friction: .9, bounce: .02, color: '#c9b8a0' },
  paper: { density: 300, breaks: 8, friction: .8, bounce: .02, color: '#efe9da' },
  food: { density: 700, breaks: 7, friction: .8, bounce: .04, color: '#d8453a' },
  ice: { density: 900, breaks: 16, friction: .08, bounce: .05, color: '#cfeeff' },
  gold: { density: 5200, breaks: 9e9, friction: .5, bounce: .12, color: '#d9a03c' },
  glow: { density: 700, breaks: 9, friction: .5, bounce: .1, color: '#ffffff' },
};
export const STAB = { speed: 2.6, depth: .16, pullOut: 1.5 };

// ---- insides
export const SPILL = { links: 22, beats: 9, chance: .8, reach: { che: .26, pel: .34, head: .7 },   // how near the opening an organ must be, in rig units
  belly: 2.0, chest: 3.4, skull: 3.0 };      // how torn open each part must be before things come out by themselves
export const CLEAVE = { chest: 1.75, pelvis: 1.65, head: 1.35, saw: 2.4 };   // force a chop needs to go all the way through, and seconds for a chainsaw
export const FLAT = { from: 23, per: 26, least: .30 };   // hits harder than this leave a part flatter

// ---- the Death Pit
export const PIT = {
  half: 36, high: 15, top: 34, cell: 12,
  push: 4.6, near: 13,                      // how hard the push button shoves him, and how close he must be before a trap checks for him
  saw: { HA: .05, FA: .10, UA: .16, FT: .07, SH: .12, TH: .24, head: .26, chest: .8, pelvis: .8 },   // seconds of blade it takes to go through
  grind: { limb: .30, core: 1.1, pull: 1.15, bite: 15 },
  press: { up: 1.5, drop: .26, hold: .55, rise: 1.7, high: 4.3, hit: 25 },
  walls: { open: 2.3, wait: 1.6, close: .55, hold: .5, back: 1.6, hit: 22 },
  sawRun: { speed: 1.5, spin: 26 },
  hammer: { swing: 78, period: 2.1, mass: 160 }, ball: { swing: 62, period: 3.3, mass: 700 },
  laser: { spin: .75, power: 2.4 }, blender: { spin: 30, swirl: 6.5, power: 1.6 }, fan: { spin: 21, pull: 26, reach: 6.4, power: 5 },
  lava: { sink: .16, burn: .42, light: 3 }, acid: { sink: .10, burn: .12, limb: 5 }, cold: .30, flame: { on: 1.3, off: 1.5, heat: 3.4 },
  shockFloor: { on: 1.1, off: .9, every: .38, power: .55 }, coil: { reach: 4.6, every: .85, power: 1.35 },
  cannon: { fuse: 1.15, speed: 35.5, tilt: 17.5 }, catapult: { wait: 1.3, speed: 19, tilt: 57 }, bounce: { speed: 7.4, grow: 1.16, max: 12.5 },
  spike: { speed: 2.4, deep: .30 }, mine: { power: 5.5, back: 6 }, punch: { speed: 13, reach: 1.9, wait: 1.1 }, blade: { fall: 9.5, wait: 1.7 },
  water: { drown: 11, sink: .5 }, boulder: { mass: 950, again: 7 },
};

// things that react. speeds are how fast something has to change speed to count as a hit or a slam
export const REACT = { hit: 1.3, slam: 4.2, calm: 1.1, every: .1, burning: 9, spread: .7, burnTime: 9, note: .12, coin: 6, fuse: [.13, .26] };
// fingers. times in thousandths of a second, distances in pixels, angles in radians
// Auto 60: seconds it waits after a change, seconds it measures, how close to 60 is good enough, and how busy the game itself must be to blame it
export const PERF = { settle: .8, watch: 1.4, close: .95, busy: .62 };
export const INPUT = {
  tap: 320, wait: 55, pair: 140, still: 9, step: 9, twist: .11, pinch: .05, push: 1.5, reach: 1.6,
  hold: 380,                  // ms you keep still on him with a weapon before your hand takes him instead
  near: [44, 72], nearBlade: [44, 76, 102],   // blades reach further, so you can still swipe in from the floor beside him
                             // a drag that starts further than this from him, in pixels, turns the view instead of using the weapon
  aim: 200,                   // ms a gun is held still out there before it fires
  fat: [12, 24, 36],          // px around your finger that still count as touching him
  smooth: 26, rest: 90,       // how closely two fingers are followed, and ms after lifting one finger before the other one may turn the view
  edge: .16, edgeRate: 1.7,   // when he is dragged this close to the side of the screen the camera comes along
  glide: 4.6, glideMin: 25, double: 300,   // how fast the view glides out, slowest flick that glides (px a second), ms between two taps
};
// dragging a blade or a cutting beam all the way across a part. need: how hard that part is to cut through
export const SWIPE = { linger: .45, need: { HA: .45, FA: .62, UA: .78, FT: .5, SH: .74, TH: 1.0, head: .95, neck: .7, chest: 1.15, pelvis: 1.2 }, across: { limb: .11, trunk: .34 }, slow: .95, fast: 1.7, speed: 900, beam: { cut: 2.2, heat: .95, void: 1.3, light: .8 } };

// ---- things that keep going in him after a spray, a dart or a gas
export const STATE = {
  cap: { poison: 2.6, sleep: 2.2, oil: 1, blind: 14, cough: 14, laugh: 18, stuck: 16, bees: 18, vines: 9, float: 10, heavy: 10, slow: 10, rage: 25, other: 14 },   // most he can have at once
  shows: { poison: .15, sleep: .4, oil: .3 },
  poison: { liver: .045, guts: .012, fade: .020 }, sleep: .045, sting: .016,
  acid: { burn: .34, fade: .22 }, float: -.10, heavy: 4.5, slow: 7,
};

// how strong each element is for one second of it
export const ELEMENT = { fire: 1.1, heat: .55, ice: .42, poison: .55, sleep: .8, wind: 5.5, spin: 9, eats: 1.5, heal: 5, years: 9, youngest: 20, oldest: 118 };
// everything that flies, glows or stays on the floor for a while
export const SHOT = { max: 60, life: 6, gravity: 9.81, beamWidth: .010, armed: .7, gas: 6, hole: { pull: 26, core: .5, crush: 2.2 }, tornado: { swirl: 11, lift: 13, pull: 9 }, wave: 7.5, push: 11, pull: 9, magnet: 24, taserSag: .22 };

export const LIMITS = { objects: 46, shards: 90, drops: 420, stains: 320, wounds: 90 };
export const VIEW = { fov: 42, dist: 5.6, min: .14, max: 70, close: 3, near: .04,   // how near and far you can zoom; closer than `close` it zooms in on the spot under your finger
  slack: .8, chase: 9,   // when he gets further than this from the middle (a long fall, a throw) it hurries after him
  ease: 17,                   // how fast the zoom catches up with your fingers
  damageMap: 2048, shadow: 2048, phoneRatio: 1.6, pcRatio: 2 };

// ---- evolution. for each material: how much of each kind of harm gets through at full strength (1 = all of it, .3 = a third, 2 = double)
// blunt, cut, pierce, heat, cold, shock, blast, tear   then weight, and how it looks: colour, second colour, pattern, height, rough, metal, glow, scale
export const HARMS = ['blunt', 'cut', 'pierce', 'heat', 'cold', 'shock', 'blast', 'tear'];
export const STUFF = {
  leather: { r: [.80, .55, .75, .90, .80, .90, .85, .55], w: .02, look: ['#7a4a33', '#3b2219', 0, .5, .70, 0, 0, 2.2], says: 'thick leather' },
  horn: { r: [.62, .50, .60, .80, .95, .85, .80, .60], w: .05, look: ['#cbb48a', '#5a4630', 0, 1.3, .45, 0, 0, 1.0], says: 'horn plates', grows: 'horn' },
  bone: { r: [.55, .50, .55, .75, .95, .90, .62, .65], w: .07, look: ['#e6dcc3', '#8c7a5c', 0, 1.5, .55, 0, 0, .85], says: 'bone armor', grows: 'spike' },
  scales: { r: [.80, .42, .60, .70, 1.25, .85, .82, .60], w: .04, look: ['#3f8f6a', '#0f2f2a', 1, 1.1, .28, .1, 0, 1], says: 'scales' },
  chitin: { r: [.70, .40, .50, .95, 1.15, .75, .75, .50], w: .04, look: ['#5a2f6e', '#150b1f', 1, 1.0, .16, .35, 0, .62], says: 'insect shell', grows: 'spike' },
  bark: { r: [.62, .35, .55, 1.90, .80, .40, .70, .55], w: .05, look: ['#7b5a3a', '#2a1a10', 2, 1.6, .95, 0, 0, 1], says: 'bark', burns: 1, grows: 'twig' },
  rubber: { r: [.38, .80, .85, 1.55, .85, .12, .55, .45], w: .03, look: ['#2f3138', '#15161a', 4, .3, .38, 0, 0, 1.2], says: 'rubber', bounce: .75, melts: 1 },
  metal: { r: [.62, .22, .30, .85, 1.20, 1.90, .50, .35], w: .16, look: ['#b9c2cf', '#4c5562', 0, .8, .26, 1, 0, .8], says: 'metal plates', conducts: 1, sparks: 1 },
  obsidian: { r: [1.55, .30, .40, .12, .85, .60, 1.35, .60], w: .09, look: ['#1a1622', '#050406', 3, 1.2, .06, .1, 0, .9], says: 'volcanic glass', shatters: 1, grows: 'crystal' },
  crystal: { r: [1.70, .28, .20, .55, .70, .45, 1.40, .55], w: .08, look: ['#8fe3ff', '#2b5fa8', 3, 1.4, .05, 0, .35, 1.0], says: 'crystal', shatters: 1, grows: 'crystal' },
  frostglass: { r: [1.35, .55, .55, 1.70, .08, .80, 1.05, .70], w: .05, look: ['#dff4ff', '#7fb4e0', 3, 1.0, .08, 0, .12, 1.2], says: 'living ice', melts: 1, grows: 'crystal' },
  ember: { r: [.85, .75, .80, .08, 1.60, .70, .65, .80], w: .05, look: ['#ff6a1f', '#1c1210', 0, 1.1, .85, 0, .9, 1.1], says: 'ember rock' },
  coral: { r: [.70, .48, .60, .55, .95, .55, .75, .60], w: .06, look: ['#ff8f7a', '#a03a58', 6, 1.6, .75, 0, 0, 1.2], says: 'coral', grows: 'twig' },
  slime: { r: [.55, .45, .40, .75, 1.80, 1.30, .50, .30], w: .02, look: ['#8be04e', '#2f7f3a', 5, .9, .05, 0, .10, 1], says: 'slime', seals: 1 },
  fur: { r: [.78, .75, .92, 1.45, .22, .85, .88, .80], w: .02, look: ['#8c6a4a', '#3d2a1c', 2, 1.2, 1, 0, 0, 3.4], says: 'thick fur', burns: 1 },
  stone: { r: [.60, .25, .35, .30, .80, .40, .95, .45], w: .20, look: ['#8f8a80', '#45423c', 0, 1.5, .95, 0, 0, .7], says: 'stone skin' },
  silk: { r: [.72, .30, .32, 1.35, .70, .60, .60, .22], w: .01, look: ['#f3ecdc', '#c4b48e', 2, .5, .40, 0, 0, 2.6], says: 'woven silk', burns: 1 },
  storm: { r: [.90, .80, .85, .80, .90, .05, .85, .85], w: .02, look: ['#5fd0ff', '#1b2350', 2, .7, .30, .2, .7, 1.3], says: 'storm skin', charges: 1 },
};
export const EVOLVE = { first: 1.6, grow: 1.32, deathBoost: 4, healShare: .35, wild: 50, odd: { leather: 0, silk: 8, fur: 16, scales: 20, rubber: 20, horn: 28, stone: 32, bark: 36, metal: 40, chitin: 42, bone: 45, coral: 52, obsidian: 56, frostglass: 60, crystal: 62, ember: 66, slime: 72, storm: 80 },   // how strange each material counts as, on the 1 to 100 slider
  mixAt: 2.2, sameAgain: .55, power: 1.55 };   // stress needed for the first change, and how much more each next one needs

// his mind. skills go from 0 to 1 and get closer to 1 with practice; know is how sure he is that something is bad for him
export const MIND = {
  practice: { dodge: 70, block: 60, grip: 34, hit: 80, counter: 60, escape: 40, care: 14, aim: 22 },   // how much practice makes him about two thirds as good as he can get
  hurt: .03, death: .30, beat: .12, life: 6,    // life = the most hurt one life can teach him about one thing.
                                                // how much one hurt, one death and one escape teach him about a thing
  dodge: { swing: .62, cut: .58, shot: .34, needle: .7 }, block: .6, counter: .55,   // the best chance he can ever get, before your settings
  step: 3.4, stepT: .30, rest: .75,             // speed and time of a sidestep, and the pause before the next one
  grip: [48, 2.4],                              // seconds to break out of your hand: new, and as good as it gets
  guard: .62, shield: [.85, .28],               // how long he keeps his arms up, and how much of a hit still gets through
  brace: .5,                                    // the most a fall can be softened
  margin: 1.1, see: 6,                          // how far he stays from things he knows, and how far he looks for them
  leap: [2.2, 5.2], climb: 9, leapRest: 1.1,    // jump speed up, and the most it can be when he has to clear a wall
  crawlOut: 6, air: .3, pull: 17, ledge: [.6, 4.6],    // ledge = how fast he hauls himself up a wall
  rally: [6, 1.6],                              // how fast he shakes off a stun and comes round inside a machine he knows
                                        // speed towards the edge of a trap, and how hard he pulls against it
  unpin: [20, 1.0],                             // seconds to pull himself off a spike
  angry: .14, calm: .035, hot: 9,               // anger per hurt, how fast it fades, seconds he stays on guard
  patch: [7, 2.2],                              // seconds to tie off a wound
  disarm: 1.1,                                  // seconds until your weapon is back in your hand
};
// his muscles one by one. use = share of all it has. curve: hard work tires far more than easy work
export const MUSCLE = { grip: .052, drain: { armL: .30, armR: .30, shoulders: .20, back: .12, core: .10, legL: .055, legR: .055, heart: .010, lungs: .010, other: .1 }, curve: 2.1, rest: .075, empty: .18, fades: .30, grow: .09, share: .35,
  acts: { pushups: { armL: .45, armR: .45, shoulders: .45, core: .4 }, squats: { legL: .5, legR: .5, core: .25, back: .2 }, laps: { legL: .4, legR: .4, core: .15 }, punches: { armL: .3, armR: .3, shoulders: .35, core: .3 }, flee: { legL: .5, legR: .5 }, bench: { armL: .7, armR: .7, shoulders: .6 }, squat: { legL: .8, legR: .8, back: .6, core: .5 }, dead: { legL: .6, legR: .6, back: .85, gripL: .7, gripR: .7 }, curl: { armL: .7, armR: .7, gripL: .4, gripR: .4 }, press: { shoulders: .8, armL: .5, armR: .5, core: .4 }, pull: { armL: .75, armR: .75, back: .7, gripL: .55, gripR: .55 }, bag: { armL: .4, armR: .4, shoulders: .5, core: .4 }, run: { legL: .5, legR: .5, core: .2, heart: .5, lungs: .6 }, sit: { core: .8 } } };
// what a hand can hold: metres. lip = how much higher an edge must be than the floor before it
export const GRIP = { heavy: 45, face: .62, faces: [.40, .26, .05], reach: .60, low: .30, ahead: .52, lip: .20 };
// steering him. pull and foot are in body weights: one arm pulls .8 of him, both legs on a wall take half
export const MOVE = { out: .36, soft: 4.6,   // out: how far his chest stays from a wall so his head clears it. soft: bumps slower than this do not hurt while he climbs
  run: 1.0, walk: 1.35, jump: .46, jumpCost: .035, hop: .5, buffer: .16, coyote: .09, scan: .08, catch: .075, tryFor: .5, arm: .53, pull: .80, foot: .5, grip: 1.25, rise: 1.5, pace: .22, mantle: 2.6, airPush: 5, kicks: 2, kickUp: 2.9, kickOut: 2.6, swingUp: 2.6, swingOut: 2.2, land: 6.2, step: .50, wallRun: .42, gap: .5 };
export const PLAY = { markGap: 30, dist: 3.3, pitch: .20, level: .20, armTilt: 1.5, runAt: .9 };
// your thumbs as his arms. px: how far a thumb goes for a full arm. rest: where a hand starts. snap: how close to a grip it has to be. keep: seconds an arm stays up after you let go
export const ARMS = { px: 92, rest: [.28, .10], low: -.62, snap: .30, reach: .66, ahead: .56, scan: .05, keep: .7, close: .6, hand: 14, speed: 6.5, stiff: .30, double: 330, tap: 260, near: 90, over: 1.0, stick: 1.9, wall: 2.2, top: .10, topPull: -.45, up: 9, side: 34 };
// carrying by hand. shoulders and back in newton metres, press, pull and grip in newtons, for an average man who is fresh
// touch: how near a hand must be to take hold. slip: how far before it loses it. stick: how hard a holding hand stays on
// reach: how close his shoulders get to the grab spots while he bends for them. crouch: how fast he gets there (m/s). apart: nearest and widest each hand sits from the middle
export const GRIPHOLD = { touch: .16, slip: .3, stick: 24, pull: .6, wait: 3, doubleTap: 320, tapMove: 60, reach: .48, crouch: 2.4, apart: [.08, .24], brace: .25, upright: 9, heavy: [.15, .4], low: .58 };
// dragging what is too heavy to carry. from: kilos an average fresh man drags instead of lifting. force and lift in newtons. carry: share of the weight he takes off the floor
export const DRAG = { from: 28, force: 900, lift: 450, carry: .45, hang: .5, out: .34, follow: 5, speed: 1.2, grab: 8, leash: .14, under: .04, high: .6, near: .3, slowKg: 220, slow: [.25, .7], tire: .25, bend: .8, rise: 1.6, floor: .68, turn: 8, slip: .45 };
export const HAUL = { reach: .62, far: .40, close: .17, easy: .16, shoulders: 92, back: 270, press: 430, pull: 760, grip: 640, speed: [.18, 2.6], fling: 9.5, lost: .62, hugDrop: .2, span: .56, stance: [.1, -.36, .5] };
export const CARRY = {
  one: 7, two: 17,                              // kilos an average man lifts with one hand and with two
  reach: .56, look: 8, fresh: 12,               // metres he can grab from, how far he notices things, seconds a new thing is interesting
  throwV: [4, 15], keep: [6, 14], eat: 2.4, tries: 7, light: .06, again: 25,
};
export const FIGHT = { adrenaline: .95,       // pain cannot get above this while he is fighting
  reach: .78, punch: 5.5, kick: 8, swingKg: 2.2, sharp: 9, time: .34, rest: [.25, 1.3], tire: .035 };

// creatures. damage numbers are in health points
export const FOE = {
  think: .25, turn: 2.6,                        // how often the group plans, and how long one keeps its turn to attack
  bright: 1.55, gap: .20,                       // how light their colours are, and the space kept in front of the mouth
  reach: .24, bite: .46, wind: .30, ring: 1.35, enter: 3.1, turnBody: 9,
  fall: 5.5, fallHurt: 9, burn: 9, trap: 45, thrown: 2.6, area: 30, blast: 34, his: 1.5, mood: 2.4, fedUp: .35,   // fedUp: how fast running away turns into fighting
};

// the clone
export const TWIN = { far: 3.4, start: 1.2, wait: 4, base: 5, hit: 1.25, push: 1.5, trip: .05, space: .34, field: 1.2, shirt: '#26242c' };
// the gym. base: the most a normal man can do. uses: which muscles count. gives: what gets stronger. pace: reps a second
// auto training: load = how heavy compared to his best, hurry = how short the rests are, pain and fresh = when he stops, weakFirst = how often he trains his weakest part
export const AUTOGYM = { weakFirst: .55, effort: { Easy: { load: .52, hurry: 1.6, pain: .3, fresh: .6 }, Normal: { load: .72, hurry: 2.2, pain: .35, fresh: .45 }, Hard: { load: .88, hurry: 3.2, pain: .5, fresh: .32 }, Insane: { load: 1.0, hurry: 5, pain: .75, fresh: .2 } } };
// manual training: one round is `time` seconds. boost is how much more he gains than alone, perTimes hits in a row for the next multiplier
export const DRILL = { time: 40, count: 2.1, breath: .8, tire: .06, boost: .62, perTimes: 8, maxTimes: 4, timesGain: .35, hot: .085, warm: .035, cool: .12, beast: 7, miss: .085, calm: .055, over: 1.3,
  look: { bench: [1.15, .34, 3.4], squat: [.65, .10, 3.6], dead: [.55, .12, 3.6], curl: [0, .06, 3.1], press: [0, .06, 3.6], pull: [0, .02, 4.2], bag: [1.45, .06, 3.3], run: [3.1416, .40, 4.4], sit: [1.25, .28, 3.1] } };
export const MINI = {
  bench: { wide: .19, thin: .085, push: 3.6, sink: 2.9, top: 1.5, rate: .24, strain: .16 },
  squat: { wide: .13, thin: .06, ring: .62, perfect: .07, good: .16 },
  dead: { tap: .17, drain: .62, lock: 1.5, tip: 2.6, nudge: .95 },
  press: { wind: 1.0, gale: 2.4, tip: 2.4, tip2: 4.2, steer: 6.5, ok: .34, rate: .42, strain: .16 },
  sit: { wide: .32, thin: .17, slow: 3.0, fast: 5.4 },
  curl: { slow: 78, fast: 136, fall: 1.7, perfect: .055, good: .125 },
  pull: { up: 4.6, fall: 3.3, tire: .17, rest: .34, slow: .34, fast: .58 },
  bag: { ring: .85, perfect: .085, good: .2, slow: .95, fast: .46, storm: 2.6 },
  run: { slow: 3.0, fast: 6.4, lane: .42, air: .62, low: .6 },
};
export const GYM = {
  jump: .55,
  ring: 6.1, power: 1.25, gain: .40, tire: .028,
  stations: {
    bench: { name: 'Bench press', unit: 'kg', base: 75, uses: [['arms', .7], ['core', .3]], gives: [['arms', 1], ['core', .4]], pace: .42, stand: .62, spot: .22, arms: 1, click: 1, pump: 'arms', top: 500, step: 5 },
    squat: { name: 'Squat rack', unit: 'kg', base: 105, uses: [['legs', .8], ['core', .2]], gives: [['legs', 1.1], ['core', .4]], pace: .36, stand: 0, spot: 0, arms: 1, legs: 1, click: 1, pump: 'legs', top: 700, step: 5 },
    dead: { name: 'Deadlift', unit: 'kg', base: 130, uses: [['legs', .5], ['core', .3], ['arms', .2]], gives: [['legs', .7], ['core', .8], ['arms', .3]], pace: .34, stand: -.02, spot: -.02, arms: 1, legs: 1, click: 1, pump: 'legs', top: 800, step: 5 },
    curl: { name: 'Curls', unit: 'kg', base: 20, uses: [['arms', 1]], gives: [['arms', 1.1]], pace: .42, stand: .12, spot: .06, arms: 1, pump: 'arms', top: 150, step: 1 },
    press: { name: 'Shoulder press', unit: 'kg', base: 24, uses: [['arms', .8], ['core', .2]], gives: [['arms', .9], ['core', .5]], pace: .42, stand: .12, spot: .06, arms: 1, pump: 'arms', top: 150, step: 1 },
    pull: { name: 'Ring pull-ups', unit: 'kg', base: 32, body: 60, pick: .1, uses: [['arms', .8], ['core', .2]], gives: [['arms', 1], ['core', .6]], pace: .38, stand: 0, spot: 0, arms: 1, pump: 'arms', top: 300, step: 5 },
    bag: { name: 'Punching bag', unit: 'hits', base: 60, uses: [['arms', 1]], gives: [['speed', .8], ['arms', .35], ['stamina', .6]], pace: 1.15, stand: -.34, spot: -.34, arms: 1, pump: 'arms', fixed: 1 },
    run: { name: 'Treadmill', unit: 'km/h', base: 17, pick: .6, uses: [['speed', .6], ['stamina', .4]], gives: [['stamina', 1.6], ['speed', .7], ['legs', .3]], pace: 1.3, stand: 0, spot: 0, legs: 1, pump: 'legs', top: 60, step: 1 },
    sit: { name: 'Sit-ups', unit: 'kg', base: 28, body: 25, pick: .2, uses: [['core', 1]], gives: [['core', 1.4]], pace: .5, stand: .2, spot: -.05, legs: 1, pump: 'core', top: 200, step: 5 },
  },
};
// Zero's orb. hateful: deaths until he is mostly out of patience. calm: seconds of peace before he complains about it
export const ORB = { r: .085, touch: .22, side: .62, up: .92, follow: 1.7, dots: 26, hateful: 45, calm: 24 };
// the emergency table. rate: chest pushes a minute. off: seconds you may be off the beat. late: share of the brain's time already gone when you bring back the dead, for each try
export const RESCUE = {
  top: .86, headDown: .13, dist: 2.25, tries: 3,
  // camera at the table. min/max: zoom. low/high: tilt, radians (1.57 is straight down). slide: how far the middle may move from its start
  cam: { min: 1.0, max: 3.5, low: .5, high: 1.45, slide: .45 }, late: [.30, .50, .68], least: .50, badBleed: 2.5, weak: .14, organ: .62, start: .56, enough: .70, stable: 3,
  rate: 110, off: .30, cprFade: .30, chargeTime: 2.2, bag: .22, flow: .035, mend: .42, swap: 1.4, hole: [.33, .60, 2.18],
};
// the forest and the cliffs. pull: how fast rivers run. canyon: how deep it is
export const WILD = {
  hung: 1.6, level: -.55, drag: 3.2, float: .93, drown: 6, pull: 1.15, heat: 2.4, sink: .30, fall: 3.1, jaw: 11, jawOpen: 7, jawHold: 5.5,
  canyon: -26, point: [8, -10.2], sag: .55, zip: 11, rock: [520, 260, 380], rocks: 3.2, gust: [3.4, 1.7], blow: 17,
};

// Nails (nails.js). reach: how far behind him the nail still finds something at 100% strength, under: the same straight down (m).
// holds: lightest thing he can be nailed to (kg). drive: seconds to pull him flat onto it. perPart: nails in one body part.
// pull: how far your finger must drag past him (m) for pullTime seconds to tear one out (more for a harder shot).
// need: muscle strength (1 = average rested man) one 100% nail asks. spread: how much every other nail on him adds.
// work: how fast spare strength frees it. effort: how hard the muscles burn. spent/again: he gives up / tries again at this much left.
export const NAIL = { max: 24, perPart: 3, reach: .38, under: .22, holds: 3, drive: .2, pull: .3, pullTime: .35, need: .62, spread: .12, fear: .15, work: .3, effort: .75, spent: .2, again: .7, tug: .35, ripPain: .25 };

// Eating and drinking (needs.js). hungry/thirsty: seconds from full to empty. full: above this he does not want any.
// counts: a thing must fill at least this much of a bar to be worth eating for it. peckish: below this he starts eating or drinking by himself (then keeps going until full). starving: below this he even eats food that went bad.
// low: when he says so. bite: seconds between mouthfuls. feed: how close to his mouth you have to hold it (m).
export const NEEDS = { start: .6, hungry: 480, thirsty: 330, full: .92, peckish: .55, starving: .15, counts: .1, low: .3, bite: 1.0, feed: .34 };
// n: mouthfuls. food/water: how much of the bar the whole thing fills. calm: takes away pain and fear. sick: it hurts. keep: the empty stays.
const eat = (n, food, water = 0, o) => ({ n, food, water, ...o }), sip = (n, water, c, o) => ({ n, water, c, drink: 1, ...o });
export const MENU = {
  Watermelon: eat(10, .5, .5), Pumpkin: eat(8, .45, .1, { say: 'He ate a raw pumpkin' }), Apple: eat(4, .18, .08), Orange: eat(4, .14, .15),
  Lemon: eat(3, .06, .08, { say: 'Sour. He ate it anyway' }), Banana: eat(3, .2), Pineapple: eat(6, .3, .2), Coconut: eat(5, .25, .35),
  Cabbage: eat(6, .2, .1), Carrot: eat(3, .1), Bread: eat(5, .35, -.08), Cheese: eat(6, .45, -.05), Cake: eat(8, .6, -.05),
  Pizza: eat(6, .55, -.08), Burger: eat(4, .45, -.05), 'Ice cream': eat(4, .15, .1), Donut: eat(2, .18), 'Turkey leg': eat(6, .5),
  Egg: eat(1, .1), 'Raw fish': eat(5, .35, 0, { sick: .35, say: 'Raw fish. His stomach turns' }), 'Candy cane': eat(6, .08), Lollipop: eat(8, .06),
  'Glass of water': sip(3, .35, '#9fdcff', { keep: 1 }), 'Milk carton': sip(6, .6, '#f4f4ee', { food: .15, keep: 1 }),
  'Soda can': sip(4, .3, '#7a4a2a', { food: .05, keep: 1 }), 'Wine bottle': sip(8, .2, '#8a1f3a', { calm: .7, keep: 1, say: 'He finished the whole bottle' }),
  'Wine glass': sip(3, .1, '#8a1f3a', { calm: .2, keep: 1 }),
};

// Body parts menu on the table (bodymenu.js). top: cut near the shoulder or hip. end: wrist or ankle. zoom: camera distance (m). pain: most it leaves him with.
export const SURGERY = { top: .3, end: 1.95, zoom: 1.5, pain: .2 };
// robot limbs: seconds to hold each screw, seconds to come up, metres it starts away, colour
export const ROBOT = { hold: 1.2, rise: .8, from: .5, metal: '#8d9aa8' };
// falling things: fall = downward m/s that counts, kg = lightest thing, then joules to crack, snap and come through the skin
export const DROP = { fall: 1.5, kg: 5, crack: 150, snap: 300, open: 800 };
// operating table cuts. safe: places along a limb (0 shoulder or hip, 1 elbow or knee, 2 wrist or ankle) that do not bleed
export const CUTS = { safe: [.1, .5, 1.07, 1.5, 1.93], snap: .1, gold: '#ffcc33', thick: .014, fingerBleed: .25, highBleed: 40 };

// Freeing stuck limbs. apart: how far a joint may stretch (times body size). wait: seconds before acting. tries: fixes before the limb slips through things for slip seconds. forget: seconds to forget one fix.
export const STUCK = { apart: .10, wait: .45, tries: 2, forget: 4, slip: .8, clear: .1 };

// Muscle strain and tears. hard: effort (share of everything he has) above which strain builds. build: strain per second per unit over it. ease: strain lost per second. heal: seconds a tear lasts. weak: strength left while torn. pain: pain from a tear.
export const STRAIN = { hard: .85, build: .5, ease: .05, heal: 150, weak: .45, pain: .35 };

// Sitting and lying. lockKg: seats lighter than this are held fully still while he is on them. pin: damping on a seat while he is on it (his weight holds it still). seats: h = seat height, front = where he walks to, lie = long enough to lie on. sitAt / lieAt: [part, x, height above seat, z, pull share]
export const USE = {
  seats: { Chair: { side: 0.8, h: .47, front: .5 }, Armchair: { side: 0.9, h: .52, front: .65 }, Sofa: { side: 1.4, h: .515, front: .7 }, Stool: { side: 0.7, h: .64, front: .45 }, Bench: { side: 1.2, h: .48, front: .5 }, 'Office chair': { side: 0.85, h: .5, front: .6 }, 'Rocking chair': { side: 0.85, h: .44, front: .65 }, Bed: { side: 1.05, h: .54, front: 1.25, lie: true } },
  sitAt: [['pelvis', 0, .13, .04, .4], ['chest', 0, .43, -.04, .35]],
  lieAt: [['pelvis', 0, .12, .08, .35], ['chest', 0, .13, -.28, .35], ['head', 0, .17, -.62, .08]],
  urgent: ['avoid', 'spar', 'dodge', 'hide', 'throw', 'burn', 'flee'], first: 5, again: 25, sees: 9, whim: .03, tired: .4, spent: .18, hurt: .35, fear: .45, jolt: .12,
  sitFor: [12, 20], lieFor: [22, 35], near: .5, drop: .8, giveUp: 12, moved: .3, settle: 1, pad: .12, pull: 60, damp: 12, pin: 25, lockKg: 40,
};

// Jobs with things. sees: how far he notices them. near/reach: close enough to use. giveUp: seconds of walking. hungry: food bar below this sends him to the kitchen. cooked: how much more a cooked thing fills.
export const CHORE = { sees: 9, near: .6, reach: 1.1, giveUp: 12, hungry: .55, open: 1.2, cook: 3, hold: .9, stock: 6, keepFor: 20, cooked: 1.5, cookable: ['Burger', 'Turkey leg', 'Raw fish', 'Egg', 'Pizza', 'Bread'], foods: ['Apple', 'Burger', 'Banana', 'Bread', 'Turkey leg'] };

// The fridge (fridge.js). start: what a new one holds. freezer: things that go in the top. rows/cols/gap/fit: shelf heights (m), slots and size of the little models.
// hinge: [x, z] the doors turn on. swing: open angle (rad). speed: rad/s. shutAfter: seconds before it closes. hungry/thirsty: bars below which he picks that kind.
// spoil: seconds food can sit out before it goes bad. keeps: things that never go bad. coldFor: seconds a thing stays cold. coldDrink: extra a cold drink quenches.
// yours: seconds you hold food at the door to put it in. reach: how close (m). light: colour inside. rot: colour of bad food. sees: how far away he still uses it (m).
export const FRIDGE = { start: ['Apple', 'Cheese', 'Milk carton', 'Soda can', 'Burger', 'Glass of water', 'Ice cream'], freezer: ['Ice cream'],
  rows: [.08, .44, .80], cols: 4, gap: .145, fit: .15, hinge: [.34, .35], swing: 1.85, speed: 4.5, shutAfter: .9, hungry: .55, thirsty: .55,
  spoil: 420, keeps: ['Candy cane', 'Lollipop', 'Coconut', 'Pumpkin'], coldFor: 120, coldDrink: .35, yours: .8, reach: .5, light: '#f2f8ff', rot: '#5a6b2e', sees: 22, open: 1.0, tidy: 3 };

// Furniture holding him (objects.js). wear: impact speed (m/s) below which contacts never wear a thing down. body: the same for his body (sitting, lying, climbing on).
// built: seats, beds and tables are built to hold a person, so his body needs this many times more force to break them. Big drops and throws still break them.
// keepKg: when the room is full, things this heavy (furniture, stove, fridge) are never the ones cleared away.
// What he claims as his (claims.js). kinds: things that count as the same kind. sees: how far (m) he looks for one.
export const CLAIM = { sees: 22, kinds: { Fridge: 'fridge', Stove: 'stove', Microwave: 'microwave', Bed: 'bed', Chair: 'seat', Armchair: 'seat', Sofa: 'seat', Stool: 'seat', Bench: 'seat', 'Office chair': 'seat', 'Rocking chair': 'seat' } };
// X-ray views (inner.js, rescueui.js). ghost: skin see-through in the organs view. pulse: how fast damage flashes. glow: how bright. sick: organ health below this counts as damaged.
export const XRAY = { ghost: .12, pulse: 5, glow: 1.4, sick: .7, views: [['skin', 'Skin'], ['muscle', 'Muscles'], ['bone', 'Bones'], ['organ', 'Organs'], ['damage', 'Damage']] };
// Spawning (spawn.js). ahead/bigAhead: metres in front of the view for small things and furniture. step: extra metres per ring of tries. gap: space kept around it (m).
// himGap: space kept around him. lift: height above the floor it appears at. drop: how far it falls in. preview: seconds the see-through preview shows. furnitureKg: this heavy faces you.
// nailing things together (joints.js). perNail: newtons one nail holds driven fully into wood. mat: how well each material holds a nail.
// sits: load share when the nails point down into what carries it; ceiling: hanging from above pulls the nails out more.
// lever: how much sticking out past the nails multiplies the load; slip: how far apart (m) the joint may be forced before it counts as full load.
export const NAILJ = { perNail: 420, tap: .45, gun0: .6, gun1: .4, near: .035, reach: .16, under: .2, stick: .045, max: 40, perJoint: 12, floorNails: 4,
  mat: { wood: 1, cloth: .5, foam: .45, rubber: .5, plastic: .55, metal: .3, stone: .35, flesh: .4, room: .85, glass: 0, ice: 0, glow: .4, other: .6 },
  sits: .06, ceiling: 1.4, lever: .9, leverMax: 6, minSpread: .05, slip: .035, hitLoad: 1.2, bumpFade: 6, give: .14, rip: 2.6, warn: .55, showFor: 3.5, weldGap: .03, weldEvery: .3 };
export const SPAWN = { grid: .6, touch: .04, weldFixed: .05, weldDrop: .6, ahead: 1.1, bigAhead: 1.7, rings: 6, tries: 12, step: .55, gap: .03, himGap: .35, lift: .02, drop: .12, preview: .35, furnitureKg: 15, ghost: '#7fd4ff', bad: '#ff5a5a', dust: '#d8d2c4', ghostKg: 3, snap: .05, undo: 10, nudge: .3 };
// ghostKg: things this heavy appear as a ghost with Move / Rotate / Nail down / Delete / Place buttons. snap: grid (m) the ghost moves on. bad: ghost colour where it does not fit.
// Genetics and resistances (genes.js). genes: key -> [name, what it does]. dominance: share of the stronger copy. geneSwing: how far a gene moves a harm from average (+-).
// resistMax: share of a harm the best resistance removes. learn: resistance gained per surviving dose (x sqrt of dose). cap: most resistance. fade: lost per second unused.
// clear: a dose counts as over below this. minLearn: smaller doses teach nothing. lethal: poison level that kills an average man with no resistance. lethalGrow: how much full resistance raises it.
// micro: his own small dose. microEvery: seconds between his doses. microUntil: he stops dosing himself at this resistance. microHealth: liver health he needs first.
export const GENES = { version: 1, dominance: .65, geneSwing: .5, resistMax: .85, learn: .09, cap: .92, fade: .00004, clear: .04, minLearn: .05, lethal: 1.8, lethalGrow: 1.4,
  micro: .12, microEvery: 70, microUntil: .6, microHealth: .8, taste: .35, poisonDose: .35, poisonHold: .9,
  genes: { detox: ['Detox (liver)', 'poison and gas'], heat: ['Heat shield (skin)', 'burns'], cold: ['Cold blood', 'freezing'], nerve: ['Pain tolerance', 'pain'], calm: ['Deep sleep', 'sleep gas'], metab: ['Metabolism', 'how fast he gets hungry'] },
  harmGene: { poison: 'detox', cough: 'detox', itch: 'detox', dizzy: 'detox', sleep: 'calm', laugh: 'calm', heat: 'heat', cold: 'cold' },
  states: ['poison', 'sleep', 'laugh', 'cough', 'itch', 'dizzy', 'blind'], shown: ['poison', 'sleep', 'cough', 'heat', 'cold', 'laugh'],
  names: { poison: 'Poison', sleep: 'Sleep gas', laugh: 'Laughing gas', cough: 'Choking gas', itch: 'Itch', dizzy: 'Dizziness', blind: 'Blinding', heat: 'Heat', cold: 'Cold' } };
export const FURN = { wear: 1.0, body: 2.6, built: 2.5, keepKg: 20 };

// Cooking on the stove (cook.js). time: seconds to cook. add: seconds per thing he puts in the pan. you: seconds you hold a thing over the stove to put it in.
// start: seconds after your last thing before it starts. burn: seconds a finished pan can sit with nobody near before it burns. max: things in one pan.
// boost: how much more filling cooked food is. near: how close (m) he must be to serve it. recipes: ingredients (any order) -> dish name, colour, extra (calm, say).
const r = (name, c, o = {}) => ({ name, c, ...o });
export const COOK = { time: 7, add: .45, you: .8, start: 2.5, burn: 25, max: 4, boost: 1.25, near: 2.2,
  recipes: {
    'Egg': r('Fried egg', '#f6e27a'), 'Bread': r('Toast', '#c8894a'), 'Burger': r('Cooked burger', '#6b3a22'), 'Turkey leg': r('Roast turkey leg', '#9a5a2a'),
    'Raw fish': r('Grilled fish', '#d8a070'), 'Pizza': r('Hot pizza', '#e0a040'), 'Milk carton': r('Hot milk', '#f4f0e4', { calm: .15 }), 'Cheese': r('Melted cheese', '#f2c94c'),
    'Apple': r('Baked apple', '#b0442a'), 'Banana': r('Fried banana', '#e8c25a'), 'Carrot': r('Roast carrots', '#e07a2a'), 'Cabbage': r('Fried cabbage', '#8fbf5a'),
    'Pumpkin': r('Roast pumpkin', '#e08a2a'), 'Pineapple': r('Grilled pineapple', '#f2c84a'), 'Orange': r('Orange glaze', '#f29a2a'), 'Coconut': r('Toasted coconut', '#e8dcc0'),
    'Bread+Cheese': r('Grilled cheese', '#e8b04a'), 'Bread+Egg': r('French toast', '#d89a4a'), 'Egg+Milk carton': r('Scrambled eggs', '#f2dc7a'), 'Cheese+Egg': r('Cheese omelette', '#f2cf5a'),
    'Cheese+Egg+Milk carton': r('Fluffy omelette', '#f4d870'), 'Bread+Egg+Milk carton': r('Golden French toast', '#e0a050'), 'Bread+Burger': r('Hamburger', '#a0602a'), 'Bread+Burger+Cheese': r('Cheeseburger', '#c08030'),
    'Bread+Burger+Cabbage+Cheese': r('Deluxe cheeseburger', '#b0782e', { say: 'He made a deluxe cheeseburger' }), 'Burger+Pineapple': r('Hawaiian burger', '#c89040'), 'Cheese+Pizza': r('Extra cheese pizza', '#eab040'), 'Pineapple+Pizza': r('Hawaiian pizza', '#e8b048'),
    'Cabbage+Carrot': r('Vegetable stir-fry', '#7aa84a'), 'Cabbage+Carrot+Glass of water': r('Vegetable soup', '#b08a4a', { calm: .1 }), 'Carrot+Glass of water': r('Carrot soup', '#e0802a'), 'Glass of water+Pumpkin': r('Pumpkin soup', '#e8902a', { calm: .15 }),
    'Milk carton+Pumpkin': r('Creamy pumpkin soup', '#eea040', { calm: .2 }), 'Lemon+Raw fish': r('Lemon fish', '#e8c070'), 'Cabbage+Carrot+Raw fish': r('Fish stew', '#b88a50', { calm: .1 }), 'Coconut+Raw fish': r('Coconut fish curry', '#e0b060', { calm: .15 }),
    'Carrot+Turkey leg': r('Turkey and carrots', '#a86a30'), 'Cabbage+Carrot+Turkey leg': r('Turkey dinner', '#a06a30', { calm: .25, say: 'He cooked a whole turkey dinner' }), 'Lemon+Turkey leg': r('Lemon turkey', '#b88a3a'), 'Turkey leg+Wine bottle': r('Wine-braised turkey', '#7a3030', { calm: .3 }),
    'Apple+Bread': r('Apple pie', '#c88a4a', { calm: .2 }), 'Banana+Bread': r('Banana bread', '#b07a3a', { calm: .15 }), 'Banana+Milk carton': r('Banana pudding', '#f0dc9a', { calm: .2 }), 'Apple+Banana+Orange': r('Warm fruit salad', '#e8a050'),
    'Apple+Banana+Orange+Pineapple': r('Tropical fruit bake', '#f0b850', { say: 'He baked a tropical fruit bake' }), 'Candy cane+Milk carton': r('Peppermint hot milk', '#f4e4e4', { calm: .3 }), 'Ice cream+Milk carton': r('Milkshake', '#f4e0ea', { calm: .2 }), 'Cake+Ice cream': r('Cake a la mode', '#f0c8b0', { calm: .3 }),
    'Donut+Ice cream': r('Donut sundae', '#e8b0a0', { calm: .25 }), 'Banana+Ice cream': r('Banana split', '#f2e0a0', { calm: .25 }), 'Cheese+Egg+Pizza': r('Breakfast pizza', '#ecb84a'), 'Bread+Cheese+Turkey leg': r('Turkey melt', '#c89040'),
    'Egg+Raw fish': r('Fish omelette', '#e8cf80'), 'Cabbage+Egg': r('Cabbage pancake', '#c0c060'), 'Carrot+Egg': r('Carrot fritters', '#e8a050'), 'Bread+Pumpkin': r('Pumpkin bread', '#d88a3a', { calm: .1 }),
    'Orange+Turkey leg': r('Orange-glazed turkey', '#c8782a'), 'Burger+Egg': r('Egg burger', '#b8803a'), 'Bread+Cheese+Egg': r('Breakfast sandwich', '#d8a050'), 'Cheese+Raw fish': r('Fish gratin', '#e8c068'),
  } };

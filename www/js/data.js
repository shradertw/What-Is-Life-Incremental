'use strict';
// Static game content. Everything here is data; rules live in game.js.

const DAY = 4;            // real seconds per in-game day
const MONTH = 30;         // in-game days per month
const FADE_DAYS = 45;     // a routine left off this long stops being a routine

const FREQS = [
  { k: 'off', l: 'Off', f: 0 },
  { k: 'm', l: '1/mo', f: 1 / 30 },
  { k: 'w', l: '1/wk', f: 1 / 7 },
  { k: 'w3', l: '3/wk', f: 3 / 7 },
  { k: 'd', l: '1/d', f: 1 },
];

const TRAIT_AXES = [
  { k: 'soc', lo: 'Shy', hi: 'Outgoing' },
  { k: 'org', lo: 'Spontaneous', hi: 'Organized' },
  { k: 'cre', lo: 'Practical', hi: 'Creative' },
];

// The player picks one; the other two axes land wherever they land.
const PRIMARY = [
  { k: 'outgoing', n: 'Outgoing', axis: 'soc', v: 2 },
  { k: 'shy', n: 'Shy', axis: 'soc', v: -2 },
  { k: 'organized', n: 'Organized', axis: 'org', v: 2 },
  { k: 'spontaneous', n: 'Spontaneous', axis: 'org', v: -2 },
  { k: 'practical', n: 'Practical', axis: 'cre', v: -2 },
  { k: 'creative', n: 'Creative', axis: 'cre', v: 2 },
];

const STAGES = {
  child: { age: 8, next: 'teen', label: 'Grow up', need: 150, P0: 20, allowance: 1 },
  teen: { age: 13, next: 'adult', label: 'Move out', need: 1200, P0: 200, allowance: 3 },
  adult: { age: 18 },
};

// How old you feel, shown in place of a number.
const AGE_WORDS = [[13, 'Kid'], [18, 'Teen'], [30, 'Young adult'], [45, 'Adult'], [65, 'Middle-aged'], [80, 'Older'], [999, 'Old']];

// Actions: things the player does, by hand or as a routine.
// pay: per-stage money per run. en: Energy per run. mess: mess removed.
// happy/cont: base Happiness / Contentment per run (traits and saturation adjust).
const ACTIONS = {
  allowance: { n: 'Ask for allowance', pay: { child: 0.25 }, en: 1, tags: ['social'], st: ['child'], manual: true },
  dishes: { n: 'Do the dishes', pay: { child: 0.5, teen: 1 }, en: 6, tags: ['routine'], mess: 9, st: ['child', 'teen', 'adult'], cont: 0.3 },
  bed: { n: 'Make the bed', pay: { child: 0.25 }, en: 3, tags: ['routine'], st: ['child'], cont: 0.3, after: ['dishes', 3] },
  trash: { n: 'Take out the trash', pay: { child: 0.75, teen: 1.5 }, en: 7, tags: ['routine', 'physical'], st: ['child', 'teen'], after: ['dishes', 8] },
  lemonade: { n: 'Sell lemonade', pay: { child: 2.5 }, en: 12, tags: ['social', 'creative'], st: ['child'], item: 'stand' },
  draw: { n: 'Draw', pay: { child: 0.2, teen: 0.5 }, en: 4, tags: ['creative', 'solitary'], happy: 1.5, cont: 1.5, item: 'crayons', st: ['child', 'teen', 'adult'], skill: { art: 0.08 } },
  walk: { n: 'Go for a walk', en: 3, tags: ['physical', 'solitary'], happy: 0.8, cont: 0.6, health: 0.3, st: ['teen', 'adult'] },
  mow: { n: 'Mow a lawn', pay: { teen: 7 }, en: 18, tags: ['physical'], st: ['teen'], boost: { mower: 1.6 } },
  babysit: { n: 'Babysit', pay: { teen: 10 }, en: 15, tags: ['social'], st: ['teen'], boost: { phone: 1.4 }, after: ['mow', 2] },
  papers: { n: 'Deliver papers', pay: { teen: 4 }, en: 7, tags: ['routine', 'physical'], st: ['teen'], flag: 'papers' },
  dogwalk: { n: 'Walk the dog', pay: { teen: 5, adult: 12 }, en: 6, tags: ['physical', 'social'], st: ['teen', 'adult'], happy: 0.6, flag: 'dogwalk' },
  friends: { n: 'See friends', en: 8, cost: { teen: 5, adult: 25 }, tags: ['social'], happy: 2, cont: 1.2, st: ['teen', 'adult'] },
  games: { n: 'Play games', en: 2, tags: ['solitary'], happy: 2.5, cont: 0.7, item: 'console', st: ['teen', 'adult'] },
  practice: { n: 'Practice music', en: 6, tags: ['creative', 'solitary'], happy: 1, cont: 1.6, skill: { music: 0.15 }, item: 'keyboard', st: ['child', 'teen', 'adult'] },
  laundry: { n: 'Do laundry', en: 8, tags: ['routine'], mess: 16, st: ['adult'] },
  vacuum: { n: 'Vacuum', en: 10, tags: ['routine', 'physical'], mess: 20, st: ['adult'] },
  cook: { n: 'Cook dinner', en: 7, cost: { adult: 6 }, tags: ['creative'], happy: 1.2, cont: 1.2, st: ['adult'], skill: { cooking: 0.2 } },
  workout: { n: 'Work out', en: 14, tags: ['physical'], health: 1.5, happy: 0.5, cont: 0.6, item: 'gym', st: ['teen', 'adult'] },
  extra: { n: 'Pick up a shift', en: 22, tags: ['routine'], st: ['adult'], needJob: true, manual: true },
};

// One-time purchases (some repeatable). price is base, scaled by society prices.
const ITEMS = {
  piggy: { n: 'Piggy bank', price: 12, st: ['child', 'teen'], fx: '+1%/wk savings, up to $500', fl: 'it\'s a pig and it holds money, what more do you want' },
  crayons: { n: 'Crayons', price: 6, st: ['child', 'teen'], fx: 'Unlocks Draw', fl: 'the big box with the sharpener in the back' },
  stand: { n: 'Lemonade stand', price: 30, st: ['child'], fx: 'Unlocks Sell lemonade', fl: 'dad says he\'ll help paint the sign. he won\'t' },
  journal: { n: 'Journal', price: 8, st: ['child', 'teen', 'adult'], fx: '☺ clearer', fl: 'has a little lock on it that a paperclip opens' },
  keyboard: { n: 'Keyboard', price: 90, st: ['child', 'teen', 'adult'], fx: 'Unlocks Practice music', fl: 'from a garage sale, the C sticks if it\'s cold out' },
  bike: { n: 'Bike', price: 70, st: ['child', 'teen', 'adult'], fx: '−15% ⚡ on physical work, +♥', fl: 'red, used, the gears mostly work if you don\'t shift too fast' },
  planner: { n: 'Planner', price: 15, st: ['teen', 'adult'], fx: '⚡ clearer', fl: 'this is the year I actually use one' },
  console: { n: 'Game console', price: 180, st: ['teen', 'adult'], fx: 'Unlocks Play games', fl: 'last year\'s, but who cares, it\'s got two controllers' },
  mower: { n: 'Push mower', price: 140, st: ['teen'], fx: '+60% lawn pay', fl: 'starts on the third pull, usually' },
  phone: { n: 'Phone', price: 220, st: ['teen', 'adult'], fx: '+40% babysitting pay', fl: 'refurbished. there\'s a crack in the corner but you stop seeing it' },
  bank: { n: 'Bank account', price: 25, st: ['teen', 'adult'], fx: 'Shows $/day', fl: 'free checking! (some fees apply)' },
  doctor: { n: 'Find a doctor', price: 150, st: ['adult'], fx: '♥ clearer, +♥ recovery', fl: 'clinic across town is taking new patients, finally' },
  sleeptracker: { n: 'Sleep tracker', price: 90, st: ['adult'], req: 'planner', fx: '⚡ exact', fl: 'a ring that tells you what you already knew, that you went to bed too late' },
  smartwatch: { n: 'Smartwatch', price: 300, st: ['adult'], req: 'doctor', fx: '♥ exact', fl: 'counts your steps and also your heartbeats, kind of a lot of counting' },
  gym: { n: 'Gym membership', price: 35, monthly: true, st: ['teen', 'adult'], fx: 'Unlocks Work out, $35/mo', fl: 'open 24 hours. smells like it' },
  cleanerref: { n: 'Cleaner references', price: 120, st: ['adult'], req: 'hadCleaner', fx: 'See cleaner pay and quality', fl: 'Mrs. Kowalski down the hall knows everybody' },
  concert: { n: 'Concert tickets', price: 70, repeat: true, st: ['teen', 'adult'], fx: '+☺', fl: 'floor seats. your ears will ring for a day, worth it' },
  trip: { n: 'Weekend trip', price: 450, repeat: true, st: ['adult'], fx: '+⚡ full, +☺', fl: 'a cabin by a lake with spotty wifi, which is sort of the point' },
  donate: { n: 'Donate', price: 0, repeat: true, st: ['adult'], fx: '10% of savings', fl: 'the food bank on Elm, they\'re always short', donate: true },
};

// Classes: enrolling adds a weekly routine that costs money and Energy and builds a hidden skill.
const CLASSES = {
  music: { n: 'Music lessons', price: { child: 8, teen: 15, adult: 30 }, en: 6, tags: ['creative'], skill: 'music', happy: 0.8, cont: 1.2, st: ['child', 'teen', 'adult'], fl: 'Mrs. Alvarez, Tuesdays. she keeps the metronome going the whole time' },
  typing: { n: 'Typing course', price: { teen: 10, adult: 15 }, en: 5, tags: ['routine', 'solitary'], skill: 'typing', st: ['teen', 'adult'], fl: 'online, home row first, then a lot of asdf' },
  art: { n: 'Art class', price: { teen: 12, adult: 20 }, en: 6, tags: ['creative', 'social'], skill: 'art', happy: 1, cont: 1.4, st: ['teen', 'adult'], fl: 'community center, bring an apron you don\'t care about', freeAbove: 70 },
  coding: { n: 'Coding bootcamp', price: { adult: 60 }, en: 12, tags: ['creative', 'solitary'], skill: 'coding', st: ['adult'], fl: 'nights and weekends. everyone in it looks tired' },
  trade: { n: 'Trade school', price: { adult: 45 }, en: 12, tags: ['physical', 'routine'], skill: 'trade', st: ['adult'], fl: 'wiring, conduit, a code book thick as a phone book' },
  cooking: { n: 'Cooking class', price: { adult: 25 }, en: 6, tags: ['creative', 'social'], skill: 'cooking', happy: 1, cont: 1, st: ['adult'], fl: 'it\'s knife skills week, try to keep all ten' },
  theft: { n: 'Pickpocketing lessons', price: { teen: 5, adult: 5 }, en: 8, tags: ['solitary'], skill: 'theft', st: ['teen', 'adult'], fl: 'guy behind the arcade, cash only, don\'t ask his name', below: 35 },
};

// Jobs. wage $/h, 8-hour shift. req: hidden skill thresholds or shifts in other jobs.
const JOBS = {
  cashier: { n: 'Cashier', wage: 12, en: 26, tags: ['social', 'routine'], base: true, fl: 'grocery store off the highway, they want you there at 5' },
  warehouse: { n: 'Warehouse associate', wage: 16, en: 32, tags: ['physical', 'routine'], base: true, fl: 'steel toes required, they don\'t say why but you can guess' },
  linecook: { n: 'Line cook', wage: 15, en: 30, tags: ['physical', 'creative'], base: true, fl: 'the diner on 5th. it\'s hot back there and everybody yells, nicely' },
  barista: { n: 'Barista', wage: 13, en: 24, tags: ['social', 'creative'], base: true, fl: 'corner café, tips get split, regulars are mostly nice' },
  clerk: { n: 'Office clerk', wage: 19, en: 22, tags: ['routine', 'solitary'], req: { typing: 5 }, fl: 'filing and data entry, so quiet you can hear the lights hum' },
  shiftlead: { n: 'Shift lead', wage: 20, en: 28, tags: ['social', 'routine'], reqShifts: { jobs: ['cashier', 'barista', 'linecook'], n: 50 }, fl: 'they give you the keys. you give up your weekends' },
  manager: { n: 'Store manager', wage: 34, en: 30, tags: ['social', 'routine'], reqShifts: { jobs: ['shiftlead'], n: 70 }, fl: 'schedules, inventory, and somebody always wants to speak to you' },
  teacher: { n: 'Music teacher', wage: 28, en: 22, tags: ['social', 'creative'], req: { music: 8 }, fl: 'private lessons in your living room, mostly kids who don\'t practice' },
  musician: { n: 'Session musician', wage: 46, en: 26, tags: ['creative'], req: { music: 18 }, fl: 'studio work, weird hours, sometimes you play on a jingle' },
  illustrator: { n: 'Illustrator', wage: 30, en: 20, tags: ['creative', 'solitary'], req: { art: 20 }, fl: 'freelance, mostly children\'s books, one cookbook that one time' },
  apprentice: { n: 'Electrician apprentice', wage: 21, en: 30, tags: ['physical'], req: { trade: 5 }, fl: 'you ride along and carry the ladder, for now' },
  electrician: { n: 'Electrician', wage: 42, en: 28, tags: ['physical', 'routine'], req: { trade: 14 }, fl: 'licensed, your own van, your name on the side if you want' },
  chef: { n: 'Chef', wage: 32, en: 30, tags: ['creative', 'physical'], req: { cooking: 8 }, fl: 'a little bistro and they\'re letting you write the menu' },
  jrdev: { n: 'Junior developer', wage: 36, en: 24, tags: ['solitary', 'creative'], req: { coding: 8 }, fl: 'startup with free snacks and a very unclear future' },
  dev: { n: 'Developer', wage: 58, en: 24, tags: ['solitary', 'creative'], req: { coding: 18 }, fl: 'mid-size company, standup at 9 every day, it\'s fine' },
  srdev: { n: 'Senior developer', wage: 85, en: 26, tags: ['solitary', 'creative'], req: { coding: 30 }, fl: 'more meetings than code now, plus on-call every few weeks' },
  pickpocket: { n: 'Pickpocket', wage: 0, en: 20, tags: ['solitary'], req: { theft: 4 }, below: 35, illicit: true, fl: 'crowded train platforms. quick hands, don\'t look back' },
};

const HOMES = {
  parents: { n: 'Parents\' house', rent: 0 },
  shared: { n: 'Shared room', rent: 650, soc: 1, fl: 'three roommates and one bathroom, you do the math' },
  studio: { n: 'Studio', rent: 1100, soc: -1, happy: 2, fl: 'tiny, but it\'s quiet and it\'s all yours' },
  apartment: { n: 'Apartment', rent: 1600, happy: 4, fl: 'two bedrooms and a balcony you could almost fit a chair on' },
  house: { n: 'House', rent: 2400, happy: 6, cont: 3, fl: 'a yard, a porch, and a roof that\'s your problem now' },
};

const LIVING_COST = 320; // groceries, phone, the stuff that just goes, per month once moved out

const FIRST_NAMES = ['Rosa', 'Dee', 'Marcus', 'Ana', 'Pat', 'June', 'Omar', 'Lena', 'Sam', 'Ivy', 'Theo', 'Nell', 'Raj', 'Bea', 'Gus'];

'use strict';
// Static game content. Everything here is data; rules live in game.js.

const DAY = 4;            // real seconds per in-game day
const MONTH = 30;         // in-game days per month

const FREQS = [
  { k: 'off', l: 'Off', f: 0 },
  { k: 'm', l: '1/mo', f: 1 / 30 },
  { k: 'w', l: '1/wk', f: 1 / 7 },
  { k: 'w3', l: '3/wk', f: 3 / 7 },
  { k: 'd', l: '1/d', f: 1 },
];

const TRAIT_AXES = [
  { k: 'soc', lo: 'Introvert', hi: 'Extrovert' },
  { k: 'org', lo: 'Spontaneous', hi: 'Organized' },
  { k: 'cre', lo: 'Practical', hi: 'Creative' },
];

const STAGES = {
  child: { age: 8, next: 'teen', label: 'Grow up', need: 120, P0: 20, allowance: 1 },
  teen: { age: 13, next: 'adult', label: 'Move out', need: 1500, P0: 200, allowance: 3 },
  adult: { age: 18 },
};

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
  piggy: { n: 'Piggy bank', price: 12, st: ['child', 'teen'], fx: '+1%/wk savings, up to $500', fl: 'A ceramic pig, coin slot on top' },
  crayons: { n: 'Crayons', price: 6, st: ['child', 'teen'], fx: 'Unlocks Draw', fl: 'A box of 24, two already broken' },
  stand: { n: 'Lemonade stand', price: 30, st: ['child'], fx: 'Unlocks Sell lemonade', fl: 'Plywood and a hand-painted sign' },
  journal: { n: 'Journal', price: 8, st: ['child', 'teen', 'adult'], fx: '☺ clearer', fl: 'Lined pages, a little lock that never worked' },
  keyboard: { n: 'Keyboard', price: 90, st: ['child', 'teen', 'adult'], fx: 'Unlocks Practice music', fl: '61 keys, one sticks a little' },
  bike: { n: 'Bike', price: 70, st: ['child', 'teen', 'adult'], fx: '−15% ⚡ on physical work, +♥', fl: 'Used, red, most of the gears work' },
  planner: { n: 'Planner', price: 15, st: ['teen', 'adult'], fx: '⚡ clearer', fl: 'Spiral-bound, color-coded tabs' },
  console: { n: 'Game console', price: 180, st: ['teen', 'adult'], fx: 'Unlocks Play games', fl: 'Last year\'s model, two controllers' },
  mower: { n: 'Push mower', price: 140, st: ['teen'], fx: '+60% lawn pay', fl: 'Starts on the third pull' },
  phone: { n: 'Phone', price: 220, st: ['teen', 'adult'], fx: '+40% babysitting pay', fl: 'Refurbished, cracked corner' },
  bank: { n: 'Bank account', price: 25, st: ['teen', 'adult'], fx: 'Shows $/day', fl: 'Free checking, mostly' },
  doctor: { n: 'Find a doctor', price: 150, st: ['adult'], fx: '♥ clearer, +♥ recovery', fl: 'A clinic across town, accepting new patients' },
  sleeptracker: { n: 'Sleep tracker', price: 90, st: ['adult'], req: 'planner', fx: '⚡ exact', fl: 'A ring that judges your bedtime' },
  smartwatch: { n: 'Smartwatch', price: 300, st: ['adult'], req: 'doctor', fx: '♥ exact', fl: 'Counts steps, heartbeats and regrets' },
  gym: { n: 'Gym membership', price: 35, monthly: true, st: ['teen', 'adult'], fx: 'Unlocks Work out, $35/mo', fl: 'Open 24 hours, smells like it' },
  cleanerref: { n: 'Cleaner references', price: 120, st: ['adult'], req: 'hadCleaner', fx: 'See cleaner pay and quality', fl: 'A binder of reviews from the neighbors' },
  concert: { n: 'Concert tickets', price: 70, repeat: true, st: ['teen', 'adult'], fx: '+☺', fl: 'Floor seats, loud, worth it' },
  trip: { n: 'Weekend trip', price: 450, repeat: true, st: ['adult'], fx: '+⚡ full, +☺', fl: 'Two nights somewhere with a lake' },
  donate: { n: 'Donate', price: 0, repeat: true, st: ['adult'], fx: '10% of savings', fl: 'A local food bank, always short on volunteers', donate: true },
};

// Classes: enrolling adds a weekly routine that costs money and Energy and builds a hidden skill.
const CLASSES = {
  music: { n: 'Music lessons', price: { child: 8, teen: 15, adult: 30 }, en: 6, tags: ['creative'], skill: 'music', happy: 0.8, cont: 1.2, st: ['child', 'teen', 'adult'], fl: 'Mrs. Alvarez, Tuesdays, metronome always on' },
  typing: { n: 'Typing course', price: { teen: 10, adult: 15 }, en: 5, tags: ['routine', 'solitary'], skill: 'typing', st: ['teen', 'adult'], fl: 'Online, home row first' },
  art: { n: 'Art class', price: { teen: 12, adult: 20 }, en: 6, tags: ['creative', 'social'], skill: 'art', happy: 1, cont: 1.4, st: ['teen', 'adult'], fl: 'Community center, bring an apron', freeAbove: 70 },
  coding: { n: 'Coding bootcamp', price: { adult: 60 }, en: 12, tags: ['creative', 'solitary'], skill: 'coding', st: ['adult'], fl: 'Nights and weekends, lots of coffee' },
  trade: { n: 'Trade school', price: { adult: 45 }, en: 12, tags: ['physical', 'routine'], skill: 'trade', st: ['adult'], fl: 'Wiring, conduit, code books' },
  cooking: { n: 'Cooking class', price: { adult: 25 }, en: 6, tags: ['creative', 'social'], skill: 'cooking', happy: 1, cont: 1, st: ['adult'], fl: 'Knife skills week, bring a towel' },
  theft: { n: 'Pickpocketing lessons', price: { teen: 5, adult: 5 }, en: 8, tags: ['solitary'], skill: 'theft', st: ['teen', 'adult'], fl: 'Back of the arcade, cash only', below: 35 },
};

// Jobs. wage $/h, 8-hour shift. req: hidden skill thresholds or shifts in other jobs.
const JOBS = {
  cashier: { n: 'Cashier', wage: 12, en: 26, tags: ['social', 'routine'], base: true, fl: 'Grocery store, early shifts' },
  warehouse: { n: 'Warehouse associate', wage: 16, en: 32, tags: ['physical', 'routine'], base: true, fl: 'Steel-toe boots required' },
  linecook: { n: 'Line cook', wage: 15, en: 30, tags: ['physical', 'creative'], base: true, fl: 'Diner on 5th, hot and loud' },
  barista: { n: 'Barista', wage: 13, en: 24, tags: ['social', 'creative'], base: true, fl: 'Corner café, tips shared' },
  clerk: { n: 'Office clerk', wage: 19, en: 22, tags: ['routine', 'solitary'], req: { typing: 5 }, fl: 'Filing, data entry, quiet floor' },
  shiftlead: { n: 'Shift lead', wage: 20, en: 28, tags: ['social', 'routine'], reqShifts: { jobs: ['cashier', 'barista', 'linecook'], n: 50 }, fl: 'Keys to the store, fewer days off' },
  manager: { n: 'Store manager', wage: 34, en: 30, tags: ['social', 'routine'], reqShifts: { jobs: ['shiftlead'], n: 70 }, fl: 'Schedules, inventory, complaints' },
  teacher: { n: 'Music teacher', wage: 28, en: 22, tags: ['social', 'creative'], req: { music: 8 }, fl: 'Private lessons, your living room' },
  musician: { n: 'Session musician', wage: 46, en: 26, tags: ['creative'], req: { music: 18 }, fl: 'Studio work, irregular hours' },
  illustrator: { n: 'Illustrator', wage: 30, en: 20, tags: ['creative', 'solitary'], req: { art: 20 }, fl: 'Freelance, children\'s books mostly' },
  apprentice: { n: 'Electrician apprentice', wage: 21, en: 30, tags: ['physical'], req: { trade: 5 }, fl: 'Ride along, carry the ladder' },
  electrician: { n: 'Electrician', wage: 42, en: 28, tags: ['physical', 'routine'], req: { trade: 14 }, fl: 'Licensed, your own van' },
  chef: { n: 'Chef', wage: 32, en: 30, tags: ['creative', 'physical'], req: { cooking: 8 }, fl: 'Small bistro, your menu' },
  jrdev: { n: 'Junior developer', wage: 36, en: 24, tags: ['solitary', 'creative'], req: { coding: 8 }, fl: 'Startup, free snacks, unclear future' },
  dev: { n: 'Developer', wage: 58, en: 24, tags: ['solitary', 'creative'], req: { coding: 18 }, fl: 'Mid-size company, standups at 9' },
  srdev: { n: 'Senior developer', wage: 85, en: 26, tags: ['solitary', 'creative'], req: { coding: 30 }, fl: 'Architecture meetings, on-call rotation' },
  pickpocket: { n: 'Pickpocket', wage: 0, en: 20, tags: ['solitary'], req: { theft: 4 }, below: 35, illicit: true, fl: 'Crowded platforms, quick hands' },
};

const HOMES = {
  parents: { n: 'Parents\' house', rent: 0 },
  shared: { n: 'Shared room', rent: 450, soc: 1, fl: 'Three roommates, one bathroom' },
  studio: { n: 'Studio', rent: 850, soc: -1, happy: 2, fl: 'Small, quiet, all yours' },
  apartment: { n: 'Apartment', rent: 1400, happy: 4, fl: 'Two bedrooms, a balcony' },
  house: { n: 'House', rent: 2600, happy: 6, cont: 3, fl: 'A yard, a porch, a mortgage' },
};

const FIRST_NAMES = ['Rosa', 'Dee', 'Marcus', 'Ana', 'Pat', 'June', 'Omar', 'Lena', 'Sam', 'Ivy', 'Theo', 'Nell', 'Raj', 'Bea', 'Gus'];

'use strict';
// Game rules and simulation. No DOM access here, so it can run headless.

const SAVE_KEY = 'wil.save.v2';
let G = null;
let RNG = Math.random;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = arr => arr[Math.floor(RNG() * arr.length)];
const BRACKETS = [[0, 0], [12000, 0.10], [45000, 0.22], [120000, 0.35]];

// ---------- setup ----------
function blankStub() { return { gross: 0, tax: 0, rent: 0, bills: 0 }; }

function rollTraits(primary) {
  const P = PRIMARY.find(p => p.k === primary) || PRIMARY[0];
  const t = {};
  for (const a of TRAIT_AXES) t[a.k] = a.k === P.axis ? P.v : Math.floor(RNG() * 3) - 1;
  return t;
}
function ageWord(age) { for (const [lim, w] of AGE_WORDS) if (age < lim) return w; return 'Old'; }

function newGame(primary, meta) {
  meta = meta || {};
  G = {
    v: 2,
    primary,
    prevPrimary: meta.prevPrimary || null,
    traits: rollTraits(primary),
    prevTraits: meta.prevTraits || null,
    society: meta.society || { S: 50, taxTotal: 0, hints: {} },
    lives: meta.lives || [],
    legacy: meta.legacy || 1,
    seen: meta.seen || {},
    life: {
      stage: 'child', age: 8, day: 0, money: 0, t: 0,
      earnedStage: 0, earnedLife: 0, taxLife: 0, jobEarned: 0,
      careerMult: 1, jobCareer: 1,
      E: 100, H: 62, Hp: 100, C: 50, wear: 0,
      Csum: 0, Cdays: 0, Sstart: (meta.society || { S: 50 }).S,
      mess: 0, home: 'parents',
      job: null, shiftsBy: {},
      skills: {}, items: {}, counts: {}, routines: {}, sat: {},
      offers: [], decision: null, log: [], cleaner: null,
      flags: {}, tabs: { life: true }, newTab: {},
      pay: { cur: blankStub(), last: null },
      effects: [], today: 0, incF: 0, incS: 0, plateau: 0, tired: 0,
      pending: [], dead: null,
    },
  };
  return G;
}

function effTraits() {
  const t = G.traits, p = G.prevTraits;
  if (!p) return t;
  const o = {};
  for (const a of TRAIT_AXES) o[a.k] = t[a.k] * 0.75 + p[a.k] * 0.25;
  return o;
}

// ---------- derived values ----------
function priceMult() { return 1 + (G.society.S - 50) / 250; }
function wageMult() { return 1 + (G.society.S - 50) / 200; }
function happyMult() { return 0.6 + 0.7 * G.life.H / 100; }
function incomeMult() { return G.life.careerMult * G.legacy * wageMult() * happyMult(); }
// Wages stick close to the listing: experience, job history and a small mood swing.
function jobMult() { return G.life.jobCareer * (1 + (G.legacy - 1) * 0.5) * wageMult() * (0.92 + 0.16 * G.life.H / 100); }

function effSum(k) { let v = 0; for (const e of G.life.effects) if (e.k === k) v += e.v; return v; }
function emax() {
  const L = G.life;
  let m = L.age < 13 ? 100 : L.age < 18 ? 95 : 90 - Math.max(0, L.age - 30) * 0.7;
  return Math.max(20, m + effSum('emax'));
}
function eregen() { // Energy per in-game day
  const L = G.life;
  let r = 0.3 * emax();
  if (L.stage === 'teen') r -= 12;
  return Math.max(4, r);
}
function hpCap() { const L = G.life; return clamp(100 - Math.max(0, L.age - 30) * 1.3 - L.wear, 0, 100); }

function affinity(tag) {
  const t = effTraits();
  switch (tag) {
    case 'social': return t.soc;
    case 'solitary': return -t.soc;
    case 'routine': return t.org - 0.5 * t.cre;
    case 'creative': return t.cre;
    case 'physical': return -0.5 * t.cre;
  }
  return 0;
}

function traitMod(tags) {
  const t = effTraits();
  let en = 1, h = 0, inc = 1, c = 1;
  for (const g of tags) {
    if (g === 'social') { en *= 1 - 0.08 * t.soc; h += 0.45 * t.soc; c *= 1 + 0.1 * t.soc; }
    if (g === 'solitary') { en *= 1 + 0.06 * t.soc; h -= 0.35 * t.soc; c *= 1 - 0.1 * t.soc; }
    if (g === 'routine') { en *= 1 - 0.07 * t.org; h += 0.3 * t.org - 0.25 * t.cre; inc *= 1 - 0.03 * t.cre; c *= 1 + 0.1 * t.org; }
    if (g === 'creative') { inc *= 1 + 0.06 * t.cre; h += 0.4 * t.cre; c *= 1 + 0.12 * t.cre; }
    if (g === 'physical') { inc *= 1 - 0.03 * t.cre; h -= 0.15 * t.cre; }
  }
  if (G.life.items.bike && tags.includes('physical')) en *= 0.85;
  return { en: Math.max(0.4, en), h, inc, c: Math.max(0.2, c) };
}

function taxRate(annual) {
  if (annual <= 0) return 0;
  let tax = 0;
  for (let i = 0; i < BRACKETS.length; i++) {
    const [lo, r] = BRACKETS[i];
    const hi = i + 1 < BRACKETS.length ? BRACKETS[i + 1][0] : Infinity;
    if (annual > lo) tax += (Math.min(annual, hi) - lo) * r;
  }
  return tax / annual;
}
function annualIncome() { return G.life.incF * 365; }

function rent() { return HOMES[G.life.home].rent * priceMult(); }
function livingCost() { return G.life.home === 'parents' ? 0 : LIVING_COST * priceMult(); }
function monthlyBills() {
  const L = G.life;
  let b = rent() + livingCost();
  if (L.items.gym) b += ITEMS.gym.price * priceMult();
  return b;
}

// ---------- money ----------
function earn(amt, taxable) {
  const L = G.life;
  if (!(amt > 0)) return 0;
  let tax = 0;
  if (taxable && L.age >= 18) {
    const r = taxRate(annualIncome());
    tax = amt * r;
    payTax(tax, r);
    if (!L.tabs.pay) unlockTab('pay');
  }
  const net = amt - tax;
  L.money += net;
  L.earnedStage += amt; L.earnedLife += amt; L.today += amt;
  if (L.job && taxable) L.jobEarned += amt;
  L.pay.cur.gross += amt; L.pay.cur.tax += tax;
  return net;
}
function spend(amt, kind) {
  const L = G.life;
  L.money -= amt;
  if (kind) L.pay.cur[kind] += amt;
}

function payTax(tax, rate) {
  const L = G.life, soc = G.society;
  if (tax <= 0) return;
  L.taxLife += tax;
  soc.taxTotal += tax;
  // Wealth sets how far the player moves society; the share paid sets which way.
  const W = Math.max(0, L.money);
  const infl = 0.15 + 0.85 * W / (W + 60000);
  const dir = rate >= 0.08 ? 1 : (rate - 0.08) / 0.08;
  let dS = 0.0012 * tax * infl * dir;
  if (dS > 0) dS *= (100 - soc.S) / 50; else dS *= soc.S / 50;
  soc.S = clamp(soc.S + dS, 0, 100);
  // Personal sting of taxes, softened by wealth.
  L.H = clamp(L.H - 6 * rate * Math.min(1, tax / 200) / (1 + W / 20000), 0, 100);
  // Hints that taxes are doing something.
  const hints = [[400, 'they finally opened that clinic over on Main'], [2500, 'new benches in the park, somebody planted flowers too'], [8000, 'the bus stops on our street now'], [25000, 'library\'s open late now, which is kind of great'], [80000, 'free classes at the community center this season']];
  for (const [n, t] of hints) if (soc.taxTotal >= n && !soc.hints[n]) { soc.hints[n] = 1; log(t, 'good'); }
}

// ---------- logging / ui hooks ----------
function log(t, kind) {
  const L = G.life;
  L.log.unshift({ t, k: kind || '', d: L.day });
  if (L.log.length > 40) L.log.length = 40;
  if (typeof onLog === 'function') onLog(t, kind);
}
function unlockTab(k) {
  const L = G.life;
  if (L.tabs[k]) return;
  L.tabs[k] = true; L.newTab[k] = true;
}
function addEffect(k, v, days) { G.life.effects.push({ k, v, d: days }); }

// ---------- actions ----------
function actionVisible(id) {
  const L = G.life, a = ACTIONS[id];
  if (!a.st.includes(L.stage)) return false;
  if (a.item && !L.items[a.item]) return false;
  if (a.flag && !L.flags[a.flag]) return false;
  if (a.after && (L.counts[a.after[0]] || 0) < a.after[1]) return false;
  if (a.needJob && !L.job) return false;
  if (id === 'allowance' && L.flags.allowance) return false;
  if (id === 'dishes' && L.stage === 'child' && (L.counts.allowance || 0) < 3 && !L.flags.allowance) return false;
  if (id === 'walk' && L.stage === 'teen' && (L.counts.mow || 0) < 1) return false;
  if (id === 'friends' && L.stage === 'teen' && (L.counts.babysit || 0) < 2) return false;
  return true;
}
function actionEnergy(id) { const a = ACTIONS[id]; return a.en * traitMod(a.tags).en; }
// A job holds back the Energy its next shift needs.
function jobReserve() { const L = G.life; if (!L.job) return 0; const J = JOBS[L.job.id]; return J.en * traitMod(J.tags).en; }
function freeEnergy() { return G.life.E - jobReserve(); }
function actionCost(id) { const a = ACTIONS[id]; return (a.cost && a.cost[G.life.stage] || 0) * priceMult(); }
function actionPay(id) {
  const L = G.life, a = ACTIONS[id];
  if (id === 'extra') return L.job ? shiftPay(L.job.id) * 0.5 : 0;  // half shift
  const base = a.pay && a.pay[L.stage] || 0;
  if (!base) return 0;
  let b = 1;
  if (a.boost) for (const k in a.boost) if (L.items[k]) b *= a.boost[k];
  return base * b * traitMod(a.tags).inc * incomeMult();
}

function enjoy(key, h, c, tm) {
  const L = G.life;
  const s = L.sat[key] || 0;
  const g = 1 - s;
  L.H = clamp(L.H + h * g + tm.h * 0.5, 0, 100);
  L.C = clamp(L.C + c * tm.c * g * 0.35, 0, 100);
  if (h || c) L.sat[key] = s + 0.12 * (1 - s);
}

// Returns money earned, or a string reason on failure.
function doAction(id, auto) {
  const L = G.life, a = ACTIONS[id];
  if (L.dead || L.decision) return 'busy';
  if (!actionVisible(id)) return 'hidden';
  if (auto && burnedOut()) return 'burnout';
  const tm = traitMod(a.tags);
  const en = a.en * tm.en;
  if (freeEnergy() < en && !(id === 'extra' && L.E >= en)) return 'tired';
  const cost = actionCost(id);
  if (cost > 0 && L.money < cost) return 'broke';
  L.E -= en;
  if (cost) spend(cost, 'bills');
  let got = 0;
  if (id === 'extra') {
    got = earn(shiftPay(L.job.id) * 0.5, true);  // half shift, after hours
    L.H = clamp(L.H - 0.4, 0, 100);
  } else {
    const p = actionPay(id);
    if (p) got = earn(p, false);
  }
  if (a.mess) L.mess = Math.max(0, L.mess - a.mess);
  if (a.health) L.Hp = Math.min(hpCap(), L.Hp + a.health);
  if (a.skill) for (const k in a.skill) L.skills[k] = (L.skills[k] || 0) + a.skill[k];
  enjoy(id, a.happy || 0, a.cont || 0, tm);
  L.counts[id] = (L.counts[id] || 0) + 1;
  if (id === 'allowance' && L.counts[id] >= 5 && !L.flags.allowance) {
    L.flags.allowance = true;
    log('mom caved. $1 a day allowance', 'good');
  }
  // Doing something often enough turns it into a habit you can schedule.
  if (!a.manual && L.counts[id] >= 10 && !L.routines[id]) {
    L.routines[id] = { f: 'w', p: 0 };
    unlockTab('routines');
  }
  return got;
}

// ---------- items, classes, jobs, homes ----------
function itemVisible(id) {
  const L = G.life, it = ITEMS[id];
  if (!it.st.includes(L.stage)) return false;
  if (!it.repeat && L.items[id]) return false;
  if (it.req === 'hadCleaner') { if (!L.flags.hadCleaner) return false; }
  else if (it.req && !L.items[it.req]) return false;
  if (it.donate && L.money < 1000) return false;
  return true;
}
function itemPrice(id) {
  const it = ITEMS[id];
  if (it.donate) return Math.max(0, G.life.money * 0.1);
  return it.price * priceMult();
}
function buyItem(id) {
  const L = G.life, it = ITEMS[id];
  if (!itemVisible(id)) return false;
  const p = itemPrice(id);
  if (L.money < p || p < 0) return false;
  spend(p, it.monthly ? 'bills' : null);
  if (it.donate) {
    const soc = G.society;
    const W = Math.max(0, L.money);
    soc.S = clamp(soc.S + 0.002 * p * (0.15 + 0.85 * W / (W + 60000)) * (100 - soc.S) / 50, 0, 100);
    L.C = clamp(L.C + Math.min(4, p / 2000), 0, 100);
    L.H = clamp(L.H + 1.5, 0, 100);
    return true;
  }
  if (!it.repeat) L.items[id] = true;
  if (id === 'gym') { L.routines.workout = L.routines.workout || { f: 'w3', p: 0 }; unlockTab('routines'); }
  if (id === 'concert') { L.H = clamp(L.H + 5, 0, 100); enjoy('concert', 1, 1.5, traitMod(['social'])); }
  if (id === 'trip') { L.E = emax(); L.H = clamp(L.H + 9, 0, 100); enjoy('trip', 2, 2.5, traitMod([])); }
  if (id === 'keyboard' || id === 'crayons' || id === 'console') unlockTab('routines');
  return true;
}

function classVisible(id) {
  const L = G.life, c = CLASSES[id];
  if (!c.st.includes(L.stage)) return false;
  if (c.below && G.society.S >= c.below) return false;
  return true;
}
function classPrice(id) {
  const c = CLASSES[id];
  if (c.freeAbove && G.society.S > c.freeAbove) return 0;
  return (c.price[G.life.stage] || 0) * priceMult();
}
function enroll(id) {
  const L = G.life;
  if (!classVisible(id)) return false;
  const key = 'class:' + id;
  if (L.routines[key] && L.routines[key].f !== 'off') { delete L.routines[key]; return true; }
  L.routines[key] = { f: 'w', p: 0 };
  unlockTab('routines');
  return true;
}
function runClass(id) {
  const L = G.life, c = CLASSES[id];
  if (!classVisible(id)) return 'hidden';
  const tm = traitMod(c.tags);
  const en = c.en * tm.en;
  if (freeEnergy() < en) return 'tired';
  const p = classPrice(id);
  if (L.money < p) return 'broke';
  L.E -= en; spend(p, 'bills');
  L.skills[c.skill] = (L.skills[c.skill] || 0) + 0.3;
  enjoy('class:' + id, c.happy || 0.3, c.cont || 0.4, tm);
  return 0;
}

function shiftsIn(jobs) { let n = 0; for (const j of jobs) n += G.life.shiftsBy[j] || 0; return n; }
function jobQualified(id) {
  const L = G.life, j = JOBS[id];
  if (j.below && G.society.S >= j.below) return false;
  if (j.req) for (const k in j.req) if ((L.skills[k] || 0) < j.req[k]) return false;
  if (j.reqShifts && shiftsIn(j.reqShifts.jobs) < j.reqShifts.n) return false;
  return true;
}
function jobListed(id) {
  const L = G.life, j = JOBS[id];
  if (L.stage !== 'adult') return false;
  if (L.job && L.job.id === id) return false;
  if (!jobQualified(id)) return false;
  if (j.base) { // entry jobs rotate: three of four listed at a time
    const bases = Object.keys(JOBS).filter(k => JOBS[k].base);
    const hide = bases[Math.floor(L.day / 20) % bases.length];
    return id !== hide;
  }
  return true;
}
function shiftPay(id) {
  const L = G.life, j = JOBS[id];
  const n = L.shiftsBy[id] || 0;
  const exp = 1 + 0.4 * (1 - Math.exp(-n / 150));
  const base = j.illicit ? RNG() * 220 : j.wage * 8;
  return base * exp * traitMod(j.tags).inc * jobMult();
}
function carryover(P, P0, a) { return 1 + a * Math.log(1 + Math.max(0, P) / P0); }
function jobChangePreview(id) {
  const L = G.life;
  if (!L.job) return { mult: 1, age: 0 };
  const down = JOBS[id].wage < JOBS[L.job.id].wage;
  return { mult: carryover(L.jobEarned, 6000, down ? 0.03 : 0.06), age: 2, down };
}
function applyJob(id) {
  const L = G.life;
  if (!jobListed(id)) return false;
  const pv = jobChangePreview(id);
  const t = effTraits();
  if (L.job) {
    L.jobCareer *= pv.mult;
    L.age += pv.age;
    L.H = clamp(L.H + 2 - 1.5 * t.org + (pv.down ? 6 : 0), 0, 100);
    if (pv.down) { addEffect('hb', 4, 90); L.E = Math.min(emax(), L.E + 30); }
  }
  L.job = { id, days: L.job ? L.job.days : 5, p: 0, missed: 0 };
  L.jobEarned = 0; L.plateau = 0;
  unlockTab('routines');
  return true;
}
function quitJob() {
  const L = G.life;
  if (!L.job) return;
  L.job = null; L.plateau = 0;
  L.H = clamp(L.H + 2 - effTraits().org, 0, 100);
}
function setJobDays(n) { if (G.life.job) G.life.job.days = clamp(n, 1, 7); }

function homeListed(id) {
  const L = G.life;
  return L.stage === 'adult' && id !== 'parents' && L.home !== id;
}
function moveHome(id) {
  const L = G.life;
  if (!homeListed(id)) return false;
  const cost = HOMES[id].rent * priceMult();
  if (L.money < cost) return false;
  spend(cost, 'rent'); // first month up front
  L.home = id;
  L.mess = Math.max(0, L.mess - 30);
  L.H = clamp(L.H + 3, 0, 100);
  return true;
}

// ---------- cleaner ----------
function hireCleaner() {
  const L = G.life;
  if (L.home === 'parents' || L.cleaner) return false;
  const pm = priceMult();
  const ask = Math.round((40 + RNG() * 70) * pm / 5) * 5;
  const q = clamp(0.25 + ((ask / pm) - 40) / 70 * 0.45 + (RNG() - 0.5) * 0.45, 0.05, 1);
  L.cleaner = { name: pick(FIRST_NAMES), ask, pay: ask, q, s: 0.6, f: 'w', p: 0 };
  L.flags.hadCleaner = true;
  L.H = clamp(L.H - 1.5, 0, 100);
  unlockTab('home');
  return true;
}
function setCleanerPay(delta) { const c = G.life.cleaner; if (c) c.pay = Math.max(5, c.pay + delta); }
function fireCleaner() { const L = G.life; if (L.cleaner) { L.cleaner = null; L.H = clamp(L.H - 1, 0, 100); } }
function cleanerVisit() {
  const L = G.life, c = L.cleaner;
  if (L.money < c.pay) { c.s -= 0.15; return; }
  spend(c.pay, 'bills');
  L.mess = Math.max(0, L.mess - (18 + 45 * c.q));
}

// ---------- transitions ----------
function transitionReady() {
  const L = G.life, s = STAGES[L.stage];
  return !!(s.next && L.earnedStage >= s.need);
}
function transitionPreview() {
  const L = G.life, s = STAGES[L.stage];
  return { label: s.label, age: STAGES[s.next].age, mult: carryover(L.earnedStage, s.P0, 0.1) };
}
function growUp() {
  const L = G.life;
  if (!transitionReady()) return false;
  const s = STAGES[L.stage], pv = transitionPreview();
  L.careerMult *= pv.mult;
  L.stage = s.next;
  L.age = STAGES[s.next].age;
  L.earnedStage = 0;
  // Stage producers reset: routines that no longer apply are dropped.
  for (const k in L.routines) {
    if (k.startsWith('class:')) { if (!classVisible(k.slice(6))) delete L.routines[k]; continue; }
    if (ACTIONS[k] && !ACTIONS[k].st.includes(L.stage)) delete L.routines[k];
  }
  delete L.flags.papers;
  const t = effTraits();
  L.H = clamp(L.H + 2 - t.org, 0, 100);
  if (L.stage === 'adult') {
    L.home = 'shared';
    L.mess = 20;
    unlockTab('home');
    unlockTab('listings');
    log('first night in the new place', '');
  }
  return true;
}

function lifeSummary(cause) {
  const L = G.life;
  return {
    cause, age: Math.floor(L.age), ageWord: ageWord(L.age), earned: L.earnedLife, tax: L.taxLife,
    avgC: L.Cdays ? L.Csum / L.Cdays : L.C, S0: L.Sstart, S1: G.society.S,
    job: L.job ? JOBS[L.job.id].n : null,
  };
}
function legacyGain(sum) { return 0.25 * (sum.avgC / 100) * Math.min(1, Math.max(0, sum.age - 8) / 60); }

function die(cause) {
  const L = G.life;
  if (L.dead) return;
  L.dead = lifeSummary(cause);
}
function canBeginAgain() { return G.life.stage === 'adult'; }
function beginAgain() { // voluntary rebirth
  if (!canBeginAgain()) return false;
  G.life.dead = lifeSummary('choice');
  return true;
}
// Called after the summary is acknowledged and new traits are chosen.
function reborn(primary) {
  const sum = G.life.dead;
  const lives = G.lives.concat([sum]);
  const meta = {
    prevTraits: { ...G.traits }, prevPrimary: G.primary, society: G.society, lives,
    legacy: G.legacy + legacyGain(sum), seen: G.seen,
  };
  newGame(primary, meta);
}

// ---------- events, offers, decisions ----------
const lowS = () => 1.5 - G.society.S / 100;   // bad-event weight
const highS = () => 0.5 + G.society.S / 100;  // good-event weight

const EVENTS = [
  { t: 'ow. stubbed my toe on the table leg again', w: 0.06, fx: L => { L.H -= 1; } },
  { t: 'found a quarter on the sidewalk!', w: 0.04, st: ['child', 'teen'], fx: L => { L.money += 0.25; } },
  { t: 'twenty bucks in an old coat pocket, nice', w: 0.02, st: ['adult'], fx: L => { L.money += 20; } },
  { t: 'really nice out today', w: 0.05, good: 1, fx: L => { L.H += 1.5; } },
  { t: 'rained all day. didn\'t do much', w: 0.04, fx: L => { L.H -= 0.8; } },
  { t: 'burnt the toast, ate it anyway', w: 0.03, st: ['adult'], fx: L => { L.H -= 0.5; } },
  { t: 'had the same song stuck in my head all day', w: 0.03, fx: () => {} },
  { t: 'scraped my knee pretty good, it\'s fine', w: 0.02, st: ['child', 'teen'], fx: L => { L.H -= 2; L.Hp -= 1; } },
  { t: 'caught a cold, everything feels heavy', w: 0.012, bad: 1, fx: L => { addEffect('emax', -25, 8); L.H -= 2; } },
  { t: 'slept like a rock', w: 0.015, good: 1, fx: L => { L.E = Math.min(emax(), L.E + 25); } },
  { t: 'an old friend called out of nowhere', w: 0.012, good: 1, fx: L => { L.H += 2 + effTraits().soc; } },
  { t: 'car broke down on the way in. −$300', w: 0.004, bad: 1, st: ['adult'], fx: L => { spend(300 * priceMult(), 'bills'); L.E -= 5; L.H -= 3; } },
  { t: 'got a bonus?? didn\'t see that coming', w: 0.004, good: 1, job: 1, fx: L => { earn(shiftPay(L.job.id) * 3, true); L.H += 3; } },
  { t: 'dropped my phone. screen\'s cracked', w: 0.004, item: 'phone', fx: L => { spend(120 * priceMult(), 'bills'); L.H -= 2; } },
  { t: 'somebody took my bike right off the rack', w: 0.003, bad: 1, item: 'bike', scale: 'low', fx: L => { delete L.items.bike; L.H -= 4; } },
  { t: 'somebody broke into the car, took the stereo', w: 0.004, bad: 1, st: ['adult'], scale: 'low', fx: L => { spend(250 * priceMult(), 'bills'); L.H -= 3; } },
  { t: 'block party on the street tonight', w: 0.005, good: 1, scale: 'high', fx: L => { L.H += 3 + effTraits().soc; } },
  { t: 'broke my arm. this is going to be a while', w: 0.0008, bad: 1, fx: L => {
    L.Hp -= 20; L.E -= 30; L.H -= 6; addEffect('emax', -20, 20);
    if (L.stage === 'adult') spend(900 * priceMult() * (G.society.S > 60 ? 0.5 : 1), 'bills');
  } },
  { t: 'great-aunt Edna left me $2,000. I barely knew her', w: 0.0004, good: 1, st: ['adult'], fx: L => { L.money += 2000; } },
];

const DECISIONS = {
  cat: { st: ['child', 'teen'], w: 0.004, once: 1, t: 'a stray cat followed me home',
    opts: [{ l: 'Keep it', fx: L => { L.flags.cat = true; L.H += 4; } }, { l: 'Find it a home', fx: L => { L.H -= 1; } }] },
  party: { st: ['teen'], w: 0.006, t: 'there\'s a party this weekend',
    opts: [{ l: 'Go', fx: L => { L.E -= 20; L.H += 3 + 2 * effTraits().soc; L.C += 1; } }, { l: 'Stay home', fx: L => { L.H -= effTraits().soc; L.E = Math.min(emax(), L.E + 10); } }] },
  lend: { st: ['adult'], w: 0.002, minMoney: 400, t: 'Jess wants to borrow $200, says it\'s just till Friday',
    opts: [{ l: 'Lend', fx: L => { spend(200); L.H += 1; L.pending.push({ day: L.day + 20, k: 'repay' }); } }, { l: 'Say no', fx: L => { L.H -= 1 + Math.max(0, effTraits().soc); } }] },
  overtime: { st: ['adult'], w: 0.003, job: 1, t: 'boss wants me on a double',
    opts: [{ l: 'Take it', fx: L => { earn(shiftPay(L.job.id) * 2, true); L.E -= 35; L.H -= 2; } }, { l: 'Pass', fx: () => {} }] },
};
const NOTICES = { // forced, one button
  layoff: { t: 'laid off. they said it\'s not personal', l: 'OK', fx: L => { quitJob(); L.H -= 6; } },
  fired: { t: 'they let me go. too many missed shifts', l: 'OK', fx: L => { quitJob(); L.H -= 5; } },
  evicted: { t: 'evicted. back to mom and dad\'s', l: 'Pack up', fx: L => { L.home = 'parents'; L.H -= 8; L.C -= 4; L.cleaner = null; } },
  caught: { t: 'got caught. there\'s a fine', l: 'Pay it', fx: L => { spend(800 * priceMult(), 'bills'); quitJob(); L.H -= 6; } },
  burnout: { t: 'burned out. can\'t do anything right now', l: 'Rest', fx: L => { addEffect('burnout', 1, 3); L.H -= 4; } },
};

const OFFERS = {
  papers: { st: ['teen'], w: 0.05, flag: 'papers', t: 'paper route\'s open', fx: '+$4/run', take: L => { L.flags.papers = true; } },
  dogwalk: { st: ['teen', 'adult'], w: 0.02, flag: 'dogwalk', t: 'neighbor needs someone to walk their dog', fx: '+$5/walk', take: L => { L.flags.dogwalk = true; } },
  garage: { st: ['teen'], w: 0.012, t: 'Mr. Hale wants his garage cleaned out', fx: '+$40, −⚡⚡⚡', take: L => { if (L.E < 25) return false; L.E -= 25; earn(40 * incomeMult(), false); } },
  gig: { st: ['adult'], w: 0.012, skill: ['music', 5], t: 'a band needs a keyboard player tonight', fx: '+$150, +☺', take: L => { if (L.E < 20) return false; L.E -= 20; earn(150 * wageMult(), true); L.H += 3; } },
  cleaner: { st: ['adult'], w: 0.012, t: 'a cleaner left a flyer in the door', fx: '~$60/visit', cond: L => L.home !== 'parents' && !L.cleaner, take: () => hireCleaner() },
  joboffer: { st: ['adult'], w: 0.008, t: 'Job offer.', cond: L => !!bestOffer(), take: (L, o) => applyJob(o.job) },
};
function bestOffer() {
  const L = G.life;
  const cur = L.job ? JOBS[L.job.id].wage : 0;
  const ok = Object.keys(JOBS).filter(k => jobQualified(k) && !JOBS[k].illicit && JOBS[k].wage > cur && !(L.job && L.job.id === k));
  return ok.length ? pick(ok) : null;
}

function stageOk(o) { return !o.st || o.st.includes(G.life.stage); }

function rollEvents() {
  const L = G.life;
  for (const e of EVENTS) {
    if (!stageOk(e)) continue;
    if (e.item && !L.items[e.item]) continue;
    if (e.job && !L.job) continue;
    let w = e.w;
    if (e.bad) w *= lowS();
    if (e.good) w *= highS();
    if (e.scale === 'low') w *= lowS() * lowS();
    if (e.scale === 'high') w *= highS() * highS();
    if (RNG() < w) { e.fx(L); log(e.t, e.bad ? 'bad' : e.good ? 'good' : ''); }
  }
  if (L.job && !JOBS[L.job.id].illicit && RNG() < 0.0012 * lowS() * lowS()) notice('layoff');
  if (!L.decision) {
    for (const k in DECISIONS) {
      const d = DECISIONS[k];
      if (!stageOk(d) || (d.once && G.seen[k]) || (d.job && !L.job) || (d.minMoney && L.money < d.minMoney)) continue;
      if (RNG() < d.w) { L.decision = { k }; G.seen[k] = 1; break; }
    }
  }
  if (L.offers.length < 3) {
    for (const k in OFFERS) {
      const o = OFFERS[k];
      if (!stageOk(o) || (o.flag && L.flags[o.flag]) || L.offers.some(x => x.k === k)) continue;
      if (o.skill && (L.skills[o.skill[0]] || 0) < o.skill[1]) continue;
      if (o.cond && !o.cond(L)) continue;
      if (RNG() < o.w) {
        const off = { k, exp: L.day + 14 };
        if (k === 'joboffer') off.job = bestOffer();
        L.offers.push(off);
      }
    }
  }
}
function offerText(o) {
  if (o.k === 'joboffer') { const j = JOBS[o.job]; return { t: j.n, fx: '$' + Math.round(j.wage * wageMult()) + '/h' }; }
  const d = OFFERS[o.k]; return { t: d.t, fx: d.fx };
}
function takeOffer(i) {
  const L = G.life, o = L.offers[i];
  if (!o) return;
  const r = OFFERS[o.k].take(L, o);
  if (r === false) return false;
  L.offers.splice(i, 1);
  return true;
}
function passOffer(i) { G.life.offers.splice(i, 1); }

function notice(k) { const L = G.life; if (!L.decision) L.decision = { k, notice: 1 }; }
function decisionView() {
  const L = G.life, d = L.decision;
  if (!d) return null;
  if (d.notice) { const n = NOTICES[d.k]; return { t: n.t, opts: [{ l: n.l }] }; }
  const x = DECISIONS[d.k];
  return { t: x.t, opts: x.opts.map(o => ({ l: o.l })) };
}
function resolveDecision(i) {
  const L = G.life, d = L.decision;
  if (!d) return;
  L.decision = null;
  if (d.notice) NOTICES[d.k].fx(L);
  else DECISIONS[d.k].opts[i].fx(L);
  L.H = clamp(L.H, 0, 100); L.E = clamp(L.E, 0, emax()); L.C = clamp(L.C, 0, 100);
}

function burnedOut() { return effSum('burnout') > 0; }

// ---------- daily update ----------
function hBase() {
  const L = G.life, t = effTraits();
  let b = 55 + (L.C - 50) * 0.45;
  b -= L.mess * 0.12 * (1 + 0.25 * t.org);
  if (L.money < 0) b -= 10;
  if (L.E < 10) b -= 6;
  b -= Math.max(0, 40 - L.Hp) * 0.3;
  b += (G.society.S - 50) * 0.08;
  b += HOMES[L.home].happy || 0;
  if (HOMES[L.home].soc) b += HOMES[L.home].soc * t.soc * 1.5;
  if (L.flags.cat) b += 3;
  if (L.stage === 'child') b += 5;
  b += L.plateau + effSum('hb');
  return clamp(b, 0, 100);
}
function cTarget() {
  const L = G.life, t = effTraits();
  let T = 50;
  if (L.job) T += JOBS[L.job.id].tags.reduce((s, g) => s + affinity(g), 0) * 4;
  else if (L.stage === 'adult') T -= 6;
  T -= L.mess * (0.06 + 0.03 * t.org);
  const bills = monthlyBills();
  if (L.money > 3 * Math.max(300, bills)) T += 4;
  if (L.money < 0) T -= 10;
  T += (L.Hp - 60) * 0.08;
  T += (G.society.S - 50) * 0.12;
  T += HOMES[L.home].cont || 0;
  if (L.flags.cat) T += 4;
  if (L.cleaner) T -= 1.5 * Math.max(0, t.org);
  return clamp(T, 0, 100);
}

function newDay() {
  const L = G.life, soc = G.society;
  L.day++;
  // income tracking
  L.incF = L.incF * 0.9 + L.today * 0.1;
  L.incS = L.incS * 0.983 + L.today * 0.017;
  L.today = 0;
  // allowance and savings
  if (L.flags.allowance && STAGES[L.stage].allowance) earn(STAGES[L.stage].allowance * G.legacy, false);
  if (L.items.piggy && L.day % 7 === 0) L.money += Math.min(Math.max(0, L.money), 500) * 0.01;
  // monthly bills
  if (L.day % MONTH === 0) {
    const r = rent();
    if (r) spend(r, 'rent');
    if (livingCost()) spend(livingCost(), 'bills');
    if (L.items.gym) spend(ITEMS.gym.price * priceMult(), 'bills');
    if (L.money < 0) L.money *= 1.015;
    L.pay.last = L.pay.cur; L.pay.cur = blankStub();
    if (L.home !== 'parents' && L.money < -3 * Math.max(300, rent())) notice('evicted');
  }
  // home
  if (L.home !== 'parents') L.mess = Math.min(100, L.mess + 6);
  // meters
  const t = effTraits();
  L.H = clamp(L.H + (hBase() - L.H) * 0.06, 0, 100);
  L.C = clamp(L.C + (cTarget() - L.C) * 0.012, 0, 100);
  L.Csum += L.C; L.Cdays++;
  L.wear += (L.stage === 'adult' ? 0.006 : 0.002) * (1.3 - soc.S / 100 * 0.6) * (L.E < 10 ? 2 : 1);
  L.Hp = clamp(L.Hp + (hpCap() - L.Hp) * (L.items.doctor ? 0.03 : 0.015) - (L.E < 10 ? 0.3 : 0), -1, 100);
  // stagnation: once a job stops paying more, traits decide how the plateau feels
  if (L.job && (L.shiftsBy[L.job.id] || 0) > 100) {
    L.plateau = clamp(L.plateau + 0.02 * (0.6 * t.org - 0.4 * t.cre - 0.3), -15, 6);
  }
  // exhaustion
  if (L.E < 6) L.tired++; else L.tired = 0;
  if (L.tired >= 6 && !burnedOut()) { L.tired = 0; notice('burnout'); }
  // cleaner mood
  const c = L.cleaner;
  if (c) {
    c.s = clamp(c.s + (c.pay / c.ask - 1) * 0.05 - (c.f === 'd' ? 0.01 : 0), 0, 1);
    if (c.s < 0.25 && RNG() < 0.06) { L.cleaner = null; L.H -= 3; log(c.name + ' quit. didn\'t even say why', 'bad'); }
  }
  // saturation recovers between runs
  for (const k in L.sat) { L.sat[k] *= 0.97; if (L.sat[k] < 0.01) delete L.sat[k]; }
  // timed effects
  for (const e of L.effects) e.d--;
  L.effects = L.effects.filter(e => e.d > 0);
  // delayed outcomes
  for (const p of L.pending.filter(p => p.day <= L.day)) {
    if (p.k === 'repay') {
      if (RNG() < 0.65) { L.money += 200; L.H += 2; log('Jess paid me back', 'good'); }
      else { L.H -= 2; log('still no $200 from Jess. probably not happening', 'bad'); }
    }
  }
  L.pending = L.pending.filter(p => p.day > L.day);
  // offers expire, unused routines fade
  L.offers = L.offers.filter(o => o.exp > L.day);
  fadeRoutines();
  // society settles toward its own baseline
  soc.S = clamp(soc.S + (50 - soc.S) * 0.0008, 0, 100);
  rollEvents();
  L.H = clamp(L.H, 0, 100); L.C = clamp(L.C, 0, 100);
  if (L.Hp <= 0) die('health');
}

// ---------- routines ----------
function freqOf(k) { return FREQS.find(f => f.k === k).f; }
function setFreq(k, f) {
  const r = G.life.routines[k];
  if (!r) return;
  r.f = f;
  if (f === 'off') r.off = G.life.day; else delete r.off;
}
// Left off long enough, a routine is just something you used to do.
function fadeRoutines() {
  const L = G.life;
  for (const k in L.routines) {
    const r = L.routines[k];
    if (r.f !== 'off') continue;
    if (r.off === undefined) r.off = L.day;
    if (L.day - r.off >= FADE_DAYS) {
      delete L.routines[k];
      if (L.counts[k] !== undefined) L.counts[k] = Math.min(L.counts[k], 5);
    }
  }
}
function runRoutines(dtDays) {
  const L = G.life;
  if (burnedOut()) return;
  for (const k in L.routines) {
    const r = L.routines[k];
    const f = freqOf(r.f);
    if (!f) continue;
    r.p += dtDays * f;
    if (r.p >= 1) {
      r.p -= 1;
      const res = k.startsWith('class:') ? runClass(k.slice(6)) : doAction(k, true);
      r.last = typeof res === 'string' ? res : 'ok';
    }
  }
  if (L.job) {
    const j = L.job;
    j.p += dtDays * j.days / 7;
    if (j.p >= 1) { j.p -= 1; workShift(); }
  }
  const c = L.cleaner;
  if (c) {
    c.p += dtDays * freqOf(c.f);
    if (c.p >= 1) { c.p -= 1; cleanerVisit(); }
  }
}
function workShift() {
  const L = G.life, j = L.job, J = JOBS[j.id];
  const tm = traitMod(J.tags);
  const en = J.en * tm.en;
  if (L.E < en) {
    j.missed++; j.last = 'missed';
    L.H = clamp(L.H - 1, 0, 100);
    if (j.missed >= 4) notice('fired');
    return;
  }
  L.E -= en;
  j.missed = 0; j.last = 'ok';
  L.shiftsBy[j.id] = (L.shiftsBy[j.id] || 0) + 1;
  earn(shiftPay(j.id), !J.illicit);
  L.H = clamp(L.H + tm.h * 0.4, 0, 100);
  if (J.illicit && RNG() < 0.04 * (1 + G.society.S / 50)) notice('caught');
}

// ---------- main tick ----------
function tick(dt) {
  const L = G.life;
  if (L.dead || L.decision) return;
  L.t += dt;
  const dd = dt / DAY;
  L.E = clamp(L.E + eregen() * dd, -5, emax());
  runRoutines(dd);
  const before = Math.floor((L.t - dt) / DAY), after = Math.floor(L.t / DAY);
  for (let i = before; i < after && !L.dead && !L.decision; i++) newDay();
}

// Offline catch-up: simulate missed time; forced decisions freeze time.
function catchUp(sec) {
  const L = G.life;
  const m0 = L.money;
  sec = Math.min(sec, 12 * 3600);
  const step = 1;
  let t = 0;
  while (t < sec && !L.dead && !L.decision) { tick(step); t += step; }
  return { sec: t, money: L.money - m0 };
}

// ---------- save ----------
function save() {
  if (!G) return;
  G.savedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { /* storage unavailable */ }
}
function load() {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return null;
    const g = JSON.parse(s);
    if (!g || g.v !== 2) return null;
    G = g;
    return G;
  } catch (e) { return null; }
}
function hardReset() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  G = null;
}

if (typeof module !== 'undefined') module.exports = {};

'use strict';
// Rendering and input. Structure is re-rendered only when it changes; fast values use binds.

const $ = s => document.querySelector(s);
const view = $('#view'), modalEl = $('#modal'), tabsEl = $('#tabs');
const params = new URLSearchParams(location.search);
const speed = Math.max(1, +(params.get('speed') || 1));

let tab = 'life', filter = null, lastHTML = '', modalKey = '', confirmBox = null, picker = null;
let lastT = Date.now();

const TABS = [['life', 'Life'], ['routines', 'Routines'], ['listings', 'Classifieds'], ['home', 'Home'], ['pay', 'Pay']];

// ---------- formatting ----------
function fmt$(n) {
  const s = n < 0 ? '−' : '';
  n = Math.abs(n);
  let t;
  if (n < 100) t = n.toFixed(2);
  else if (n < 1e6) t = Math.round(n).toLocaleString('en-US');
  else if (n < 1e9) t = (n / 1e6).toFixed(2) + 'M';
  else t = (n / 1e9).toFixed(2) + 'B';
  return s + '$' + t;
}
const ICONS = {
  '☺': '<svg class="ic" width="13" height="13" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="5" cy="5.6" r=".9" fill="currentColor"/><circle cx="9" cy="5.6" r=".9" fill="currentColor"/><path d="M4.3 8.4 Q7 10.8 9.7 8.4" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>',
  '♥': '<svg class="ic" width="13" height="12" viewBox="0 0 26 24"><path d="M13 22 C5 16 2 12 2 8 A5 5 0 0 1 13 6 A5 5 0 0 1 24 8 C24 12 21 16 13 22Z" fill="currentColor"/></svg>',
};
function icons(str) { return str.replace(/[☺♥]/g, c => ICONS[c]); }
function fmtP(n) { return n < 10 ? '$' + n.toFixed(2) : '$' + Math.round(n).toLocaleString('en-US'); }
function bolts(en) {
  if (G.life.items.sleeptracker) return `<span class="bolt">−${Math.round(en)}⚡</span>`;
  return `<span class="bolt">${'⚡'.repeat(clamp(Math.round(en / 6), 1, 5))}</span>`;
}
function messWord(m) { return m < 10 ? 'Spotless' : m < 30 ? 'Tidy' : m < 55 ? 'Cluttered' : m < 80 ? 'Messy' : 'Filthy'; }
function qualityWord(q) { return q < 0.4 ? 'Low' : q < 0.7 ? 'Mid' : 'High'; }
function freqLabel(k) { return FREQS.find(f => f.k === k).l; }
function routineName(k) { return k.startsWith('class:') ? CLASSES[k.slice(6)].n : ACTIONS[k].n; }

// ---------- header meters ----------
function faceSVG() {
  const L = G.life;
  let h = L.items.journal ? L.H : Math.round((L.H * 0.55 + 28) / 20) * 20;
  const col = h >= 66 ? '#7fc87a' : h >= 40 ? '#e5c85a' : '#e07070';
  const curve = (h - 50) / 50 * 5; // mouth bend
  const hue = 270 - (L.C / 100) * 225;
  const ring = `hsl(${hue.toFixed(0)},45%,58%)`;
  return `<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12.5" fill="${col}" stroke="${ring}" stroke-width="2.2"/>
    <circle cx="10.5" cy="12" r="1.6" fill="#1b1e24"/><circle cx="19.5" cy="12" r="1.6" fill="#1b1e24"/>
    <path d="M9.5 ${19 - curve / 2} Q15 ${19 + curve} 20.5 ${19 - curve / 2}" stroke="#1b1e24" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
}
function batterySVG() {
  const L = G.life, m = emax();
  let lv = clamp(L.E / m, 0, 1);
  const exact = L.items.sleeptracker, clear = L.items.planner || exact;
  if (!clear) lv = lv > 0.66 ? 0.9 : lv > 0.33 ? 0.55 : lv > 0.1 ? 0.25 : 0.06;
  const col = lv > 0.3 ? '#efcf5e' : '#e07070';
  const w = 24 * lv;
  let res = '';
  if (clear && L.job) { const rx = 3 + 24 * clamp(jobReserve() / m, 0, 1); res = `<line x1="${rx}" y1="7" x2="${rx}" y2="19" stroke="#8fb3e8" stroke-width="1.5"/>`; }
  const svg = `<svg width="34" height="26" viewBox="0 0 34 26"><rect x="1" y="5" width="28" height="16" rx="3" fill="none" stroke="#8d929b" stroke-width="1.5"/><rect x="30" y="10" width="3" height="6" rx="1" fill="#8d929b"/><rect x="3" y="7" width="${w.toFixed(1)}" height="12" rx="1.5" fill="${col}"/>${res}</svg>`;
  return exact ? svg + `<span>${Math.round(L.E)}/${Math.round(m)}</span>` : svg;
}
function heartSVG() {
  const L = G.life;
  let lv = clamp(L.Hp / 100, 0, 1);
  const exact = L.items.smartwatch, clear = L.items.doctor || exact;
  const path = 'M13 22 C5 16 2 12 2 8 A5 5 0 0 1 13 6 A5 5 0 0 1 24 8 C24 12 21 16 13 22Z';
  if (!clear) {
    const col = lv > 0.66 ? '#e46a7a' : lv > 0.33 ? '#b9707a' : '#6d6266';
    return `<svg width="26" height="24" viewBox="0 0 26 24"><path d="${path}" fill="${col}"/></svg>`;
  }
  const y = 22 - 18 * lv;
  const svg = `<svg width="26" height="24" viewBox="0 0 26 24"><defs><clipPath id="hc"><rect x="0" y="${y.toFixed(1)}" width="26" height="24"/></clipPath></defs><path d="${path}" fill="none" stroke="#e46a7a" stroke-width="1.5"/><path d="${path}" fill="#e46a7a" clip-path="url(#hc)"/></svg>`;
  return exact ? svg + `<span>${Math.round(L.Hp)}</span>` : svg;
}

let streetKey = '';
function renderStreet() {
  const S = G.society.S, key = Math.round(S / 4) + G.life.stage;
  if (key === streetKey) return;
  streetKey = key;
  const lit = S / 100;
  let s = `<rect x="0" y="58" width="400" height="12" fill="#1a1d22"/><rect x="0" y="57" width="400" height="1.5" fill="#2a2f37"/>`;
  const houses = [[8, 34, 26], [70, 46, 30], [150, 30, 22], [222, 50, 34], [300, 38, 28], [356, 42, 22]];
  houses.forEach(([x, w, hh], i) => {
    const y = 57 - hh;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="#20242b"/><path d="M${x - 3} ${y} L${x + w / 2} ${y - 10} L${x + w + 3} ${y}Z" fill="#1c2026"/>`;
    for (let k = 0; k < 2; k++) {
      const on = (i * 7 + k * 3) % 10 < lit * 10;
      s += `<rect x="${x + 6 + k * (w - 18)}" y="${y + 6}" width="6" height="6" fill="${on ? '#e3b062' : '#2b3038'}" opacity="${on ? 0.8 : 1}"/>`;
    }
  });
  const trees = 1 + Math.round(S / 11);
  const slots = [50, 118, 196, 278, 342, 30, 136, 210, 262, 388];
  for (let i = 0; i < trees && i < slots.length; i++) {
    const x = slots[i];
    s += `<rect x="${x - 1}" y="48" width="2" height="9" fill="#2a2f2a"/><circle cx="${x}" cy="45" r="${5 + (i % 3)}" fill="#2b4a33" opacity=".9"/>`;
  }
  [60, 160, 260, 360].forEach((x, i) => {
    const on = S > 20 + i * 15;
    s += `<rect x="${x}" y="36" width="1.5" height="21" fill="#3a3f47"/><circle cx="${x + 1}" cy="36" r="2" fill="${on ? '#f3d98a' : '#3a3f47'}"/>`;
    if (on) s += `<circle cx="${x + 1}" cy="40" r="9" fill="#f3d98a" opacity=".06"/>`;
  });
  if (S < 40) for (let i = 0; i < Math.round((40 - S) / 6); i++) s += `<rect x="${20 + i * 57}" y="60" width="4" height="1.5" fill="#55504a"/>`;
  const people = Math.round(S / 22);
  for (let i = 0; i < people; i++) {
    const dur = 18 + i * 7, from = i % 2 ? 410 : -10, to = i % 2 ? -10 : 410;
    s += `<circle cy="${54 - (i % 2)}" r="1.8" fill="#9aa0a8"><animate attributeName="cx" from="${from}" to="${to}" dur="${dur}s" repeatCount="indefinite" begin="-${i * 5}s"/></circle>`;
  }
  $('#street').innerHTML = s;
}

function updateHeader() {
  const L = G.life;
  const m = $('#money');
  m.textContent = fmt$(L.money);
  m.classList.toggle('neg', L.money < 0);
  $('#rate').textContent = L.items.bank ? (L.incF >= 0 ? '+' : '') + fmt$(L.incF) + '/d' : '';
  $('#mFace').innerHTML = faceSVG();
  $('#mEnergy').innerHTML = batterySVG();
  $('#mHealth').innerHTML = heartSVG();
  $('#age').textContent = ageWord(L.age);
  const band = L.age < 13 ? 'kid' : L.age < 18 ? 'teen' : L.age < 30 ? 'young' : L.age < 45 ? 'adult' : L.age < 65 ? 'mid' : 'old';
  if (document.body.dataset.band !== band) { document.body.dataset.band = band; streetKey = ''; }
  renderStreet();
}

// ---------- tabs ----------
function renderTabs() {
  const L = G.life;
  const html = TABS.filter(([k]) => L.tabs[k]).map(([k, l]) =>
    `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}${L.newTab[k] && k !== tab ? '<span class="new"></span>' : ''}</button>`).join('');
  if (tabsEl.innerHTML !== html) tabsEl.innerHTML = html;
  tabsEl.classList.toggle('hidden', Object.keys(L.tabs).filter(k => L.tabs[k]).length < 2);
}

// ---------- views ----------
function actBtn(id) {
  const a = ACTIONS[id];
  const cost = actionCost(id);
  let sub = `<span class="pay" data-t="ap:${id}"></span>`;
  if (cost > 0) sub += `<span class="cost">−${fmtP(cost)}</span>`;
  if (a.happy) sub += '<span class="fx">+' + ICONS['☺'] + '</span>';
  if (a.health) sub += '<span class="fx">+' + ICONS['♥'] + '</span>';
  sub += bolts(actionEnergy(id));
  return `<button class="act" data-a="do" data-id="${id}" data-tired="${id}"><span class="nm">${a.n}</span><span class="sub">${sub}</span></button>`;
}

function renderLife() {
  const L = G.life;
  let h = '';
  L.offers.forEach((o, i) => {
    const x = offerText(o);
    h += `<div class="card offer"><div class="row"><div><div class="ttl">${x.t}</div><div class="fxl">${x.fx || ''}</div></div>
      <div class="right"><button class="btn go small" data-a="take" data-i="${i}">Take</button> <button class="btn small" data-a="pass" data-i="${i}">✕</button></div></div>
      <div class="exp"><i data-w="oe:${i}"></i></div></div>`;
  });
  if (transitionReady()) {
    const p = transitionPreview();
    h += `<div class="card trans"><div class="row"><div><div class="ttl">${p.label}</div><div class="fxl">${ageWord(p.age)} · ×${p.mult.toFixed(2)} income</div></div>
      <div class="right"><button class="btn go" data-a="grow">${p.label}</button></div></div></div>`;
  }
  if (L.job) {
    const J = JOBS[L.job.id];
    h += `<div class="card"><div class="row"><div><div class="ttl">${J.n}</div><div class="fl"><span data-t="wage"></span>/h · ${L.job.days}d/wk</div></div>
      <div class="right"><button class="btn small" data-a="quit">Quit</button></div></div><div class="bar exp"><i data-w="exp"></i></div></div>`;
  } else if (L.stage === 'adult') {
    h += `<div class="card"><div class="row"><div class="ttl">Unemployed</div><div class="right"><button class="btn pri small" data-a="findwork">Find work</button></div></div></div>`;
  }
  const ids = Object.keys(ACTIONS).filter(actionVisible);
  h += `<div class="grid">${ids.map(actBtn).join('')}</div>`;
  if (L.log.length) h += `<div class="sec">Recent</div><div class="log" data-h="log"></div>`;
  h += `<div class="foot">${canBeginAgain() ? '<button class="link" data-a="again">Begin again</button> · ' : ''}<button class="link" data-a="settings">Settings</button></div>`;
  return h;
}

function renderRoutines() {
  const L = G.life;
  let h = '';
  if (L.job) {
    const J = JOBS[L.job.id];
    h += `<div class="card"><div class="row"><div><div class="ttl">${J.n}<span data-dot="job"></span></div><div class="fl"><span data-t="shift"></span>/shift · ${bolts(J.en * traitMod(J.tags).en)}</div></div>
      <div class="right stepper"><button data-a="days" data-d="-1">−</button><b>${L.job.days}d/wk</b><button data-a="days" data-d="1">+</button></div></div>
      <div class="bar money"><i data-w="jp"></i></div></div>`;
  }
  for (const k in L.routines) {
    if (!k.startsWith('class:') && !actionVisible(k)) continue;
    const r = L.routines[k];
    let line;
    if (k.startsWith('class:')) {
      const id = k.slice(6), c = CLASSES[id], p = classPrice(id);
      line = `${p > 0 ? '<span class="cost">−' + fmtP(p) + '</span> · ' : ''}${bolts(c.en * traitMod(c.tags).en)}`;
    } else {
      const c = actionCost(k);
      line = `<span class="pay" data-t="ap:${k}"></span>${c > 0 ? ' <span class="cost">−' + fmtP(c) + '</span>' : ''} ${bolts(actionEnergy(k))}`;
    }
    h += `<div class="card" data-fade="${k}"><div class="row"><div class="ttl">${routineName(k)}<span data-dot="${k}"></span></div><div class="right fl">${line}</div></div>
      <div class="seg">${FREQS.map(f => `<button class="${r.f === f.k ? 'on' : ''}" data-a="freq" data-k="${k}" data-f="${f.k}">${f.l}</button>`).join('')}</div>
      <div class="bar"><i data-w="rp:${k}"></i></div></div>`;
  }
  return h || '<div class="fl" style="color:var(--muted);padding:8px">—</div>';
}

function listingSets() {
  const L = G.life;
  const items = Object.keys(ITEMS).filter(itemVisible);
  const classes = Object.keys(CLASSES).filter(classVisible);
  const jobs = Object.keys(JOBS).filter(jobListed);
  const homes = Object.keys(HOMES).filter(homeListed);
  const sets = [];
  if (items.length) sets.push(['sale', 'For sale', items]);
  if (classes.length) sets.push(['classes', 'Classes', classes]);
  if (jobs.length) sets.push(['jobs', 'Jobs', jobs]);
  if (homes.length && L.stage === 'adult') sets.push(['housing', 'Housing', homes]);
  return sets;
}
function renderListings() {
  const L = G.life;
  const sets = listingSets();
  if (!sets.length) return '';
  if (!sets.some(s => s[0] === filter)) filter = sets[0][0];
  let h = `<div class="filters">${sets.map(s => `<button class="${s[0] === filter ? 'on' : ''}" data-a="filter" data-f="${s[0]}">${s[1]}</button>`).join('')}</div>`;
  const [k, , ids] = sets.find(s => s[0] === filter);
  for (const id of ids) {
    if (k === 'sale') {
      const it = ITEMS[id], p = itemPrice(id);
      h += card(it.n, it.donate ? '' : fmtP(p) + (it.monthly ? '/mo' : ''), it.fl, it.fx,
        `<button class="btn" data-a="buy" data-id="${id}" data-need="${it.donate ? 1 : p}">${it.donate ? 'Give' : 'Buy'}</button>`);
    } else if (k === 'classes') {
      const c = CLASSES[id], p = classPrice(id), on = L.routines['class:' + id];
      h += card(c.n, p > 0 ? fmtP(p) + '/session' : 'Free', c.fl, '',
        `<button class="btn ${on && on.f !== 'off' ? '' : 'pri'}" data-a="enroll" data-id="${id}">${on && on.f !== 'off' ? 'Drop' : 'Enroll'}</button>`);
    } else if (k === 'jobs') {
      const j = JOBS[id];
      h += card(j.n, j.illicit ? '$?/h' : '$' + Math.round(j.wage * wageMult()) + '/h', j.fl, '',
        `<button class="btn pri" data-a="apply" data-id="${id}">Apply</button>`);
    } else if (k === 'housing') {
      const hm = HOMES[id], p = hm.rent * priceMult();
      h += card(hm.n, fmtP(p) + '/mo', hm.fl, '', `<button class="btn" data-a="move" data-id="${id}" data-need="${p}">Move in</button>`);
    }
  }
  return h;
}
function card(t, right, fl, fx, btn) {
  return `<div class="card"><div class="row"><div class="ttl">${t}</div><div class="right price">${right}</div></div>
    <div class="row" style="margin-top:4px;align-items:flex-end"><div class="lt">${fl ? `<div class="fl">${fl}</div>` : ''}${fx ? `<div class="fxl">${icons(fx)}</div>` : ''}</div>
    <div class="right">${btn}</div></div></div>`;
}

function renderHome() {
  const L = G.life, hm = HOMES[L.home];
  let h = `<div class="card"><div class="row"><div><div class="ttl">${hm.n}</div><div class="fl">${hm.rent ? fmtP(rent()) + '/mo' : ''}</div></div><div class="right" data-t="mess"></div></div></div>`;
  const c = L.cleaner;
  if (L.home !== 'parents') {
    if (c) {
      const ref = L.items.cleanerref;
      h += `<div class="card"><div class="row"><div class="ttl">${c.name}</div><div class="right"><button class="btn small" data-a="fire">Let go</button></div></div>
        <div class="seg">${FREQS.filter(f => f.k !== 'off').map(f => `<button class="${c.f === f.k ? 'on' : ''}" data-a="cfreq" data-f="${f.k}">${f.l}</button>`).join('')}</div>
        <div class="row" style="margin-top:10px"><span class="fl">Pay</span><div class="right stepper"><button data-a="cpay" data-d="-5">−</button><b>${fmtP(c.pay)}</b><button data-a="cpay" data-d="5">+</button></div></div>
        <div class="row fl" style="margin-top:6px"><span>Asking ${ref ? fmtP(c.ask) : '?'}</span><span class="right">Quality ${ref ? qualityWord(c.q) : '?'}</span></div>
        <div class="bar"><i data-w="cp"></i></div></div>`;
    } else {
      h += `<div class="card"><div class="row"><div class="ttl">Cleaner</div><div class="right"><button class="btn pri" data-a="hire">Hire a cleaner</button></div></div></div>`;
    }
  }
  if (L.flags.cat) h += `<div class="card"><div class="ttl">Cat</div><div class="fl">Sleeps on the clean laundry</div></div>`;
  return h;
}

function renderPay() {
  const L = G.life, a = L.pay.cur, b = L.pay.last;
  const cell = (s, k, neg) => !s ? '—' : s[k] < 0.005 ? '—' : (neg ? '−' : '') + fmtP(s[k]);
  const row = (n, k, neg) => `<tr><td>${n}</td><td>${cell(a, k, neg)}</td><td>${cell(b, k, neg)}</td></tr>`;
  const net = s => s.gross - s.tax - s.rent - s.bills;
  return `<div class="card"><table class="stub"><tr><th></th><th>This month</th><th>Last</th></tr>
    ${row('Gross', 'gross')}${row('Tax', 'tax', 1)}${row('Rent', 'rent', 1)}${row('Bills', 'bills', 1)}
    <tr class="net"><td>Net</td><td>${fmt$(net(a))}</td><td>${b ? fmt$(net(b)) : '—'}</td></tr></table></div>`;
}

function renderView() {
  const L = G.life;
  if (!L.tabs[tab]) tab = 'life';
  if (L.newTab[tab]) { delete L.newTab[tab]; }
  let h = '';
  if (tab === 'life') h = renderLife();
  else if (tab === 'routines') h = renderRoutines();
  else if (tab === 'listings') h = renderListings();
  else if (tab === 'home') h = renderHome();
  else if (tab === 'pay') h = renderPay();
  if (h !== lastHTML) { view.innerHTML = h; lastHTML = h; }
}

// ---------- binds (fast values) ----------
function bindText(k) {
  const L = G.life;
  if (k.startsWith('ap:')) { const p = actionPay(k.slice(3)); return p > 0 ? '+' + fmt$(p) : ''; }
  if (k === 'wage') return L.job ? fmt$(shiftPay(L.job.id) / 8) : '';
  if (k === 'shift') return L.job ? '+' + fmt$(shiftPay(L.job.id)) : '';
  if (k === 'mess') return messWord(L.mess);
  return '';
}
function bindWidth(k) {
  const L = G.life;
  if (k.startsWith('rp:')) { const r = L.routines[k.slice(3)]; return r ? r.p : 0; }
  if (k.startsWith('oe:')) { const o = L.offers[+k.slice(3)]; return o ? clamp((o.exp - L.day - (L.t % DAY) / DAY) / 14, 0, 1) : 0; }
  if (k === 'jp') return L.job ? L.job.p : 0;
  if (k === 'cp') return L.cleaner ? L.cleaner.p : 0;
  if (k === 'exp') return L.job ? 1 - Math.exp(-(L.shiftsBy[L.job.id] || 0) / 40) : 0;
  return 0;
}
function applyBinds() {
  const L = G.life;
  view.querySelectorAll('[data-t]').forEach(e => { const v = bindText(e.dataset.t); if (e.textContent !== v) e.textContent = v; });
  view.querySelectorAll('[data-w]').forEach(e => { e.style.width = (bindWidth(e.dataset.w) * 100).toFixed(1) + '%'; });
  const free = freeEnergy();
  view.querySelectorAll('[data-tired]').forEach(e => {
    const id = e.dataset.tired;
    const short = (id === 'extra' ? L.E : free) < actionEnergy(id) || L.money < actionCost(id);
    e.classList.toggle('tired', short);
  });
  view.querySelectorAll('[data-need]').forEach(e => e.classList.toggle('off', L.money < +e.dataset.need));
  view.querySelectorAll('[data-dot]').forEach(e => {
    const k = e.dataset.dot;
    const last = k === 'job' ? (L.job && L.job.last) : (L.routines[k] && L.routines[k].last);
    const bad = last && last !== 'ok';
    e.className = bad ? 'dot' : '';
  });
  view.querySelectorAll('[data-fade]').forEach(e => {
    const r = L.routines[e.dataset.fade];
    const o = r && r.f === 'off' && r.off !== undefined ? 1 - 0.6 * clamp((L.day - r.off) / FADE_DAYS, 0, 1) : 1;
    e.style.opacity = o.toFixed(2);
  });
  const lg = view.querySelector('[data-h="log"]');
  if (lg) {
    const html = L.log.slice(0, 6).map(l => `<div class="${l.k}">${l.t}</div>`).join('');
    if (lg.innerHTML !== html) lg.innerHTML = html;
  }
}

// ---------- toast & feedback ----------
let toastTimer = 0;
function toast(t, kind) {
  const el = $('#toast');
  el.innerHTML = `<div class="toast ${kind || ''}">${t}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.innerHTML = ''; }, 3200);
}
function onLog(t, kind) { if (!catchingUp) toast(t, kind); }
function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no vibration */ } }
function floatText(el, t) {
  const s = document.createElement('span');
  s.className = 'float'; s.textContent = t;
  el.appendChild(s);
  setTimeout(() => s.remove(), 900);
}
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); buzz(25); }

// ---------- modals ----------
function showModal(html, same) {
  const box = modalEl.querySelector('.box');
  if (same && box && !modalEl.classList.contains('hidden')) { box.innerHTML = html; return; }
  modalEl.innerHTML = `<div class="box">${html}</div>`; modalEl.classList.remove('hidden');
}
function hideModal() { modalEl.classList.add('hidden'); modalEl.innerHTML = ''; modalKey = ''; }

function traitPickerHTML() {
  const p = picker, prev = G && G.life.dead ? G.primary : null;
  const legacy = G && G.life.dead ? G.legacy + legacyGain(G.life.dead) : 1;
  let h = `<div class="traits"><h1>What is life?</h1>${legacy > 1.001 ? `<div class="legacy">Legacy ×${legacy.toFixed(2)}</div>` : ''}<div class="picks">`;
  for (const t of PRIMARY) {
    const cls = (p.primary === t.k ? 'on ' : '') + (prev === t.k ? 'ghost' : '');
    h += `<button class="${cls}" data-m="trait" data-k="${t.k}">${t.n}</button>`;
  }
  return h + `</div><div class="acts"><button class="btn go ${p.primary ? '' : 'off'}" data-m="begin">Begin</button></div></div>`;
}
function summaryHTML(s) {
  const cCol = `hsl(${(270 - s.avgC / 100 * 225).toFixed(0)},45%,58%)`;
  const dS = s.S1 - s.S0;
  return `<h2>${s.ageWord || 'Age ' + s.age}</h2><div class="sub">${s.cause === 'choice' ? '' : 'Died'}${s.job ? (s.cause === 'choice' ? '' : ' · ') + s.job : ''}</div>
    <div class="stat"><span>Earned</span><span>${fmt$(s.earned)}</span></div>
    <div class="stat"><span>Taxes paid</span><span>${fmt$(s.tax)}</span></div>
    <div class="stat" style="border:0"><span>Contentment</span><span>${Math.round(s.avgC)}</span></div>
    <div class="big"><i style="width:${s.avgC.toFixed(0)}%;background:${cCol}"></i></div>
    <div class="stat" style="border:0;margin-top:10px"><span>Society</span><span>${dS >= 0 ? '▲' : '▼'} ${Math.abs(dS).toFixed(1)}</span></div>
    <div class="big"><i style="width:${s.S1.toFixed(0)}%;background:#8fb3e8"></i></div>
    <div class="acts"><button class="btn go" data-m="rebirth">Begin again</button></div>`;
}
function updateModal() {
  if (picker) { const k = 'pick' + JSON.stringify(picker); if (k !== modalKey) { const same = modalKey.startsWith('pick'); modalKey = k; showModal(traitPickerHTML(), same); } return; }
  if (!G) return;
  const L = G.life;
  if (L.dead) { const k = 'dead'; if (k !== modalKey) { modalKey = k; showModal(summaryHTML(L.dead)); } return; }
  const d = decisionView();
  if (d) {
    const k = 'dec' + JSON.stringify(L.decision);
    if (k !== modalKey) { modalKey = k; showModal(`<h2>${d.t}</h2><div class="acts">${d.opts.map((o, i) => `<button class="btn ${i ? '' : 'pri'}" data-m="decide" data-i="${i}">${o.l}</button>`).join('')}</div>`); buzz(30); }
    return;
  }
  if (confirmBox) { const k = 'conf' + confirmBox.key; if (k !== modalKey) { modalKey = k; showModal(confirmBox.html); } return; }
  if (modalKey) hideModal();
}
function confirm(key, title, sub, okLabel, fn, cancel) {
  confirmBox = { key, fn, html: `<h2>${title}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}<div class="acts"><button class="btn go" data-m="ok">${okLabel}</button><button class="btn" data-m="cancel">${cancel || 'Not yet'}</button></div>` };
  updateModal();
}

modalEl.addEventListener('click', e => {
  const b = e.target.closest('[data-m]');
  if (!b) return;
  const m = b.dataset.m;
  if (m === 'trait') { picker.primary = b.dataset.k; updateModal(); buzz(8); return; }
  if (m === 'begin') {
    if (!picker.primary) { buzz(25); return; }
    if (G && G.life.dead) reborn(picker.primary); else newGame(picker.primary);
    picker = null; tab = 'life'; lastHTML = ''; streetKey = ''; hideModal(); save(); refresh(); return;
  }
  if (m === 'rebirth') { picker = { primary: null }; modalKey = ''; updateModal(); return; }
  if (m === 'decide') { resolveDecision(+b.dataset.i); hideModal(); refresh(); save(); return; }
  if (m === 'ok') { const fn = confirmBox.fn; confirmBox = null; hideModal(); fn(); refresh(); save(); return; }
  if (m === 'cancel') { confirmBox = null; hideModal(); return; }
});

// ---------- input ----------
tabsEl.addEventListener('click', e => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  tab = b.dataset.tab; lastHTML = ''; view.scrollTop = 0; refresh(); buzz(6);
});

view.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || !G) return;
  const L = G.life, a = b.dataset.a, id = b.dataset.id;
  switch (a) {
    case 'do': {
      const r = doAction(id, false);
      if (typeof r === 'number') { if (r > 0) floatText(b, '+' + fmt$(r)); buzz(6); }
      else shake(b);
      break;
    }
    case 'take': if (takeOffer(+b.dataset.i) === false) shake(b); break;
    case 'pass': passOffer(+b.dataset.i); break;
    case 'grow': { const p = transitionPreview(); confirm('grow', p.label, `${ageWord(p.age)} · ×${p.mult.toFixed(2)} income`, p.label, () => growUp()); break; }
    case 'quit': confirm('quit', 'Quit?', JOBS[L.job.id].n, 'Quit', () => quitJob(), 'Stay'); break;
    case 'findwork': tab = 'listings'; filter = 'jobs'; lastHTML = ''; break;
    case 'freq': setFreq(b.dataset.k, b.dataset.f); buzz(6); break;
    case 'days': setJobDays(L.job.days + +b.dataset.d); buzz(6); break;
    case 'filter': filter = b.dataset.f; break;
    case 'buy': if (!buyItem(id)) shake(b); else buzz(10); break;
    case 'enroll': enroll(id); buzz(8); break;
    case 'apply': {
      if (L.job) {
        const p = jobChangePreview(id), J = JOBS[id];
        confirm('apply' + id, J.n, `×${p.mult.toFixed(2)} pay`, 'Apply', () => { applyJob(id); tab = 'life'; }, 'Cancel');
      } else { applyJob(id); tab = 'life'; buzz(10); }
      break;
    }
    case 'move': if (!moveHome(id)) shake(b); break;
    case 'hire': hireCleaner(); break;
    case 'cpay': setCleanerPay(+b.dataset.d); buzz(6); break;
    case 'cfreq': if (L.cleaner) L.cleaner.f = b.dataset.f; break;
    case 'fire': fireCleaner(); break;
    case 'again': {
      const s = lifeSummary('choice');
      confirm('again', 'Begin again?', `${s.ageWord} · ${fmt$(s.earned)} earned`, 'Begin again', () => beginAgain(), 'Not yet');
      break;
    }
    case 'settings':
      confirmBox = { key: 'settings', fn: () => {}, html: `<h2>Settings</h2><div class="sub">What Is Life · v0.2</div><div class="acts"><button class="btn" data-m="cancel">Close</button><button class="btn" data-m="reset1" style="color:var(--bad)">Reset everything</button></div>` };
      updateModal();
      break;
  }
  refresh();
});
modalEl.addEventListener('click', e => {
  const b = e.target.closest('[data-m="reset1"]');
  if (!b) return;
  confirm('reset2', 'Reset everything?', 'Lives, society, all of it.', 'Reset', () => { hardReset(); picker = { primary: null }; }, 'Cancel');
});

// ---------- loop ----------
let catchingUp = false;
function refresh() {
  if (!G) { updateModal(); return; }
  const L = G.life;
  if (L.money >= 5) unlockTab('listings');
  updateHeader();
  renderTabs();
  renderView();
  applyBinds();
  updateModal();
}
function loop() {
  const now = Date.now();
  const dt = (now - lastT) / 1000;
  lastT = now;
  if (!G || picker) return;
  if (dt > 3) {
    catchingUp = true;
    const r = catchUp(dt * speed);
    catchingUp = false;
    if (Math.abs(r.money) >= 1) toast('Away · ' + (r.money >= 0 ? '+' : '') + fmt$(r.money), r.money >= 0 ? 'good' : 'bad');
  } else tick(dt * speed);
}

function start() {
  if (!load()) picker = { primary: null };
  else if (G.savedAt) {
    const away = (Date.now() - G.savedAt) / 1000;
    if (away > 3) {
      catchingUp = true;
      const r = catchUp(away);
      catchingUp = false;
      if (Math.abs(r.money) >= 1) setTimeout(() => toast('Away · ' + (r.money >= 0 ? '+' : '') + fmt$(r.money), 'good'), 300);
    }
  }
  lastT = Date.now();
  refresh();
  setInterval(loop, 100);
  setInterval(refresh, 200);
  setInterval(save, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { loop(); refresh(); } });
  window.addEventListener('pagehide', save);
}
start();

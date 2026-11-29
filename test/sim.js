// Headless balance check: a simple bot plays one life and prints milestones.
// Usage: node test/sim.js [minutes] [soc org cre] [seed]
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ctx = { console, Math, Date, JSON, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} } };
vm.createContext(ctx);
for (const f of ['data.js', 'game.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../www/js', f), 'utf8'), ctx, { filename: f });

const mins = +(process.argv[2] || 120);
const tr = (process.argv[3] || '0,0,0').split(',').map(Number);
let seed = +(process.argv[4] || 1);
vm.runInContext(`RNG = (function(){ let s=${seed}; return function(){ s=(s*1103515245+12345)%2147483648; return s/2147483648; }; })();`, ctx);
vm.runInContext(`newGame({soc:${tr[0]},org:${tr[1]},cre:${tr[2]}})`, ctx);

const run = code => vm.runInContext(code, ctx);
const fmt = n => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n.toFixed(0));
let lastStage = 'child', lastJob = null;
const out = [];
const stamp = s => `${(s / 60).toFixed(1)}m`;

for (let s = 0; s < mins * 60; s++) {
  // bot clicks 2x per second on best paying visible action
  run(`(function(){
    const L=G.life;
    if (L.decision) resolveDecision(0);
    for (let k=0;k<2;k++){
      const ids=Object.keys(ACTIONS).filter(actionVisible).filter(i=>i!=='extra'&&i!=='games');
      let best=null,bv=-1;
      for(const id of ids){ const e=actionEnergy(id); const v=(actionPay(id)+0.01)/Math.max(1,e); if(v>bv && L.E>e+5){bv=v;best=id;} }
      if(best) doAction(best,false);
    }
    for (const id of Object.keys(ITEMS)) if (itemVisible(id) && !ITEMS[id].repeat && L.money > itemPrice(id)*2) buyItem(id);
    for (const k in L.routines) if (L.routines[k].f==='off') L.routines[k].f = ACTIONS[k]&&ACTIONS[k].mess? 'w3':'w';
    if (L.stage==='adult'){
      if(!L.routines['class:coding'] && L.money>600) enroll('coding');
      if(L.routines['class:coding']) L.routines['class:coding'].f='w3';
      const jobs=Object.keys(JOBS).filter(jobListed).sort((a,b)=>JOBS[b].wage-JOBS[a].wage);
      if(jobs.length && (!L.job || JOBS[jobs[0]].wage>JOBS[L.job.id].wage*1.2)) applyJob(jobs[0]);
      if(L.offers.length) takeOffer(0);
      if(L.money>20000 && L.home==='shared') moveHome('studio');
      if(L.money>60000 && L.home==='studio') moveHome('apartment');
      if(!L.cleaner && L.money>3000) hireCleaner();
    }
    if (transitionReady()) growUp();
  })()`);
  run('tick(1)');
  const st = run('({stage:G.life.stage, job:G.life.job&&G.life.job.id, money:G.life.money, E:G.life.E, H:G.life.H, Hp:G.life.Hp, C:G.life.C, age:G.life.age, S:G.society.S, day:G.life.day, mess:G.life.mess, dead:G.life.dead, cm:G.life.careerMult, tax:G.life.taxLife})');
  if (st.stage !== lastStage) { out.push(`${stamp(s)} -> ${st.stage} money=${fmt(st.money)} carry=${st.cm.toFixed(2)}`); lastStage = st.stage; }
  if (st.job !== lastJob) { out.push(`${stamp(s)} job ${st.job} age=${st.age} money=${fmt(st.money)}`); lastJob = st.job; }
  if (s % 300 === 0) out.push(`${stamp(s)} $${fmt(st.money)} E=${st.E.toFixed(0)} H=${st.H.toFixed(0)} Hp=${st.Hp.toFixed(0)} C=${st.C.toFixed(0)} S=${st.S.toFixed(1)} mess=${st.mess.toFixed(0)} age=${st.age} tax=${fmt(st.tax)}`);
  if (st.dead) { out.push(`${stamp(s)} DEAD ${JSON.stringify(st.dead)}`); break; }
}
console.log(out.join('\n'));
const L = run('G.life');
console.log('log:', L.log.slice(0, 12).map(l => l.t).join(' | '));
console.log('counts:', JSON.stringify(L.counts));
console.log('skills:', JSON.stringify(L.skills));

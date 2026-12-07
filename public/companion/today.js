/* Today presents the current guide. The engine owns all four candle states, dates and recommended order. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  ui.profileMenu = g => {
    const name = ui.host.firstName().trim();
    const portrait = ui.host.isSample() ? '<img src="/images/sample-founder.webp" alt="">' :
      '<span aria-hidden="true">'+(name?esc(Array.from(name)[0].toLocaleUpperCase()):'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0116 0v2z"/></svg>')+'</span>';
    return '<details class="th-profile"><summary aria-label="Profile menu">'+portrait+'</summary>'+
      '<div class="th-profile-list"><button data-cx="foundation">My Profile <small>'+g.foundation.answered+'/'+g.foundation.total+'</small></button>'+
      '<button data-cx="decisionLog">My Decision Log <small>PDF</small></button>'+
      '<button data-cx="blueprint" aria-label="Preview your Launch Blueprint">Launch Blueprint <small>PDF</small></button></div></details>';
  };
  document.addEventListener('click', event => {
    for(const menu of document.querySelectorAll('.th-profile[open]')){
      if(!menu.contains(event.target) || event.target.closest('.th-profile-list button'))menu.open=false;
    }
  });
  document.addEventListener('keydown', event => {
    const menu=event.target.closest?.('.th-profile[open]');
    if(menu && event.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}
  });
  function statusStrip(g, greeting) {
    const name = ui.host.firstName().trim();
    const start = g.feasibility?.startBy;
    const timing = start && !g.feasibility.blocker && !g.roadmap.callbacks.some(r=>r.date<=g.asOf) ? '<button type="button" class="th-launch-date" data-act="week-item" data-v="'+esc(start.id)+'">'+esc(start.title)+(start.date < g.asOf ? ' · Review timing for ' : ' · Start by ')+esc(ui.date(start.date))+'</button>' : '';
    return '<header class="th-strip"><div><a class="th-brand" href="/" aria-label="Medspa Milestone home"><img src="/images/medspa-milestone-header.png" alt=""><span>Medspa Milestone</span></a><h1>'+esc(greeting)+(name?', <em>'+esc(name)+'</em>':'')+'</h1></div>'+
      '<div class="th-tools">'+(ui.searchButton?ui.searchButton():'')+ui.profileMenu(g)+'</div><button type="button" class="th-launch-date" data-cx="date">'+(g.openingDate?'Launch date · '+esc(ui.date(g.openingDate)):'Add launch date · Optional')+'</button>'+timing+'</header>';
  }
  const staircase = g => ui.homeStairs(g);
  function scheduledRow(item, events) {
    const event = events.find(e=>e.ref===item.id && (e.kind==='week'||e.kind==='task'));
    const when = event ? (event.kind==='task'?'Due '+ui.host.fmt(event.date):'Week of '+ui.host.fmt(event.date,'short')) : '';
    const detail = [item.tileLabel, item.state==='waiting'?item.wait.label:'', when,item.calendarSynced?'Synced':''].filter(Boolean).join(' · ');
    return '<div class="th-row"><button class="th-check" data-cx="finishToday" data-id="'+esc(item.id)+'" aria-label="Complete '+esc(item.title)+'"><span aria-hidden="true"></span></button><button class="th-item" data-home-task="'+esc(item.tile)+'" data-act="week-item" data-v="'+esc(item.id)+'"><strong>'+esc(item.title)+'</strong><small>'+esc(detail)+'</small></button></div>';
  }
  function schedule(g, featured) {
    const d = g.desk, next = d.suggested;
    const links = '<footer><button data-act="week-plan">Plan my week</button><span aria-hidden="true">·</span><button data-act="week-calendar">Calendar dates</button></footer>';
    const open = d.steps.filter(i=>i.id!==featured?.id && (i.state==='open'||i.state==='waiting'));
    let body;
    let tip='';
    const hints=ui.K.connect.today;
    if (g.homeJourney.lit===7) {
      body='<div class="th-next"><small>My launch plan</small><h2>All seven candles are lit</h2>'+ui.button('Open Launch Blueprint','blueprint','','primary')+'</div>';
      const count=g.blueprint.openCount;
      tip=hints.blueprint;
      if (count>0) tip+=' '+(count===1?hints.openDetail:hints.openDetails).replace('{count}',String(count));
    } else if (open.length) {
      body = '<header><h2><small>My launch plan</small> · This week</h2><span>'+esc(ui.host.fmt(d.weekOf,'short')+' – '+ui.host.fmt(d.weekEnd,'short'))+'</span></header><div class="th-rows">'+open.slice(0,3).map(i=>scheduledRow(i,g.calendar.events)).join('')+'</div>';
      if (open.length>3) body+='<button class="th-more" data-act="week-plan">View all '+open.length+' tasks ›</button>';
      const item=open[0], expense=Object.values(g.money.expenses).find(x=>x.evidence==='needed' && x.tasks?.includes(item.id));
      tip=hints.steps[item.id] || (expense?hints.quote.replace('{expense}',()=>expense.label):item.why);
    } else if (featured) {
      body='';
    } else if (g.candles[0].state==='unlit') {
      body='<div class="th-next"><small>Recommended next</small><h2>Choose your core treatment mix</h2><button class="th-pin" data-cx="homeChapter" data-id="services">Start services ›</button></div>';
      tip=hints.services;
    } else if (g.candles[1].state!=='lit' || g.candles[2].state!=='lit') {
      const menu=g.candles[1].state!=='lit';
      body='<div class="th-next"><small>Next in your opening plan</small><h2>'+(menu?'Price your first treatment':'Review what a visit leaves')+'</h2>'+ui.button(menu?'Open My Menu':'Open Money','homeChapter',menu?'menu':'money','primary')+'</div>';
    } else if (next) {
      body = '<div class="th-next"><small>'+(d.state==='cleared'?'Week complete · Recommended next':'My launch plan · Recommended next')+'</small><h2><button class="th-open-next" data-act="week-item" data-v="'+esc(next.id)+'">'+esc(next.title)+' ›</button></h2><p>'+esc(next.whyFirst||next.why)+'</p><button class="th-pin" data-act="week-pin" data-v="'+esc(next.id)+'">+ Add to this week</button></div>';
    } else {
      body = '<div class="th-next"><small>My launch plan</small><h2>'+(g.roadmap.complete?'Your launch steps are complete':d.later.length?'Your next steps are scheduled':'Your week is clear')+'</h2></div>';
    }
    const compactTip=open.length && matchMedia('(max-width:759px) and (max-height:720px)').matches;
    const ember=compactTip?'<details class="th-ember"><summary>Ember’s tip</summary><p>'+esc(tip)+'</p></details>':'<p class="th-ember"><b><img src="/images/ember/default.svg" alt=""> Ember</b> · '+esc(tip)+'</p>';
    return '<section class="wd-card th-plan" aria-label="My launch plan">'+body+(tip?ember:'')+links+'</section>';
  }
  ui.actions.finishToday = id => {
    const g=ui.guide(), item=g.desk.steps.find(i=>i.id===id && (i.state==='open'||i.state==='waiting'));
    if(!item || !ui.host.canWrite())return;
    return window.MMWeekDesk.detail(ui.host,id);
  };
  function installTip(g){
    if(!g.candles.slice(0,2).some(c=>c.state==='lit')||ui.host.recall('install:dismissed')||ui.host.isSample()||navigator.standalone||matchMedia('(display-mode: standalone)').matches || !(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return '';
    return '<p class="th-tip">Tap Share → Add to Home Screen. <button data-cx="dismissInstall" aria-label="Dismiss home screen tip">Dismiss</button></p>';
  }
  ui.actions.dismissInstall=()=>{ui.host.keep('install:dismissed',true);ui.host.refresh()};
  ui.today = (g,greeting) => {
    // One row per party she is waiting on (Suite A and Suite B are two rows). Buttons carry the row's key, so a reply
    // or a nudge here touches that one follow-up and opens the same record as My Milestone.
    const pending=g.roadmap.callbacks.filter(r=>r.date<=g.asOf);
    const ask=r=>[r.subject || r.title,r.targetLabel].filter(Boolean).join(' · ');
    const blocker=g.feasibility.blocker;
    const due=blocker ? null : pending[0];
    const parallel=g.recommended.find(i=>i.id!==blocker?.id && !i.followUp && !i.waitsOn.length);
    const extra=pending.filter(i=>i!==due);
    const more=extra.length?'<details class="fu-more"><summary>+'+extra.length+' more due</summary>'+extra.map(r=>ui.button(ask(r)+(r.overdue?' · overdue':''),'callbackReply',r.key)).join('')+'</details>':'';
    const risk=blocker?'<section class="fu-card"><header><img src="/images/ember/attention.webp" alt="">Timing check</header><h2>'+esc(blocker.title)+'</h2><p>The quoted timing runs '+blocker.days+' days past your target.</p>'+ui.button('Shift target dates','shiftTargets','', 'primary')+ui.button('Open with fewer services','leanLaunch')+'</section>':'';

    const week=Array.from({length:7},(_,n)=>{
      const date=ui.G.addDays(g.desk.weekOf,n), active=date===g.asOf;
      const event=g.calendar.events.some(e=>e.date===date && e.kind!=='week');
      return '<span class="'+(active?'current':'')+'">'+['M','T','W','T','F','S','S'][n]+'<b>'+Number(date.slice(-2))+'</b>'+(event?'•':'')+'</span>';
    }).join('');
    // Her saved answer on the task this follow-up belongs to (ChatGPT, Sprint 2 branch), folded so the card stays short.
    const saved=due && (g.room?.tasks[due.id]?.note || g.areas.flatMap(a=>a.steps).find(s=>s.id===due.id)?.note || g.comply.find(r=>r.id===due.id)?.savedNote || '');
    const savedNote=saved?'<details class="fu-context"><summary>Saved answer</summary><p>'+esc(saved)+'</p></details>':'';
    const short=matchMedia('(max-width:759px) and (max-height:720px)').matches;
    const followOptions=due?ui.button('Copy follow-up','callbackCopy',due.key)+ui.button('Followed up · Check back Monday','callbackNudge',due.key)+'<button type="button" class="wd-button" data-act="week-item" data-v="'+esc(due.id)+'">Open task</button>':'';
    const focus=due?'<section class="fu-card"><header><img src="/images/ember/attention.webp" alt="Ember">Follow up</header><h2>'+esc(due.subject || due.title)+'</h2>'+(due.targetLabel?'<p class="fu-who">'+esc(due.targetLabel)+'</p>':'')+savedNote+'<p>'+esc(due.tileLabel)+' · '+(due.overdue?'Overdue since ':'')+esc(ui.date(due.date))+'</p>'+ui.button('Log reply','callbackReply',due.key,'primary')+(short?'<details class="fu-other-actions"><summary>Follow-up options</summary>'+followOptions+'</details>':followOptions)+((due.attempts || 0)>=2?'<p>Still waiting? Ask a backup vendor or work on your booking page.</p>':'')+'</section>':'';
    const calendar='<button class="fu-week" data-act="week-calendar" aria-label="Open calendar dates">'+week+'</button>';
    const hasLead=!!(due || blocker);
    const parallelCard=hasLead && parallel?'<section class="th-plan th-parallel"><small>While you wait</small><button class="th-item" data-act="week-item" data-v="'+esc(parallel.id)+'"><strong>'+esc(parallel.title)+'</strong><small>'+esc(parallel.whyFirst || parallel.why || parallel.tileLabel)+'</small></button></section>':'';
    const weekly=hasLead?'<details class="fu-road"><summary>This week · '+g.desk.steps.filter(i=>i.state==='open'||i.state==='waiting').length+' open</summary>'+schedule(g,due)+'</details>':'';
    return '<div class="th-home">'+statusStrip(g,greeting)+ui.readiness(g)+(hasLead?risk+focus+more:schedule(g))+calendar+parallelCard+weekly+
      '<details class="fu-road" data-launch-journey><summary>'+esc(g.homeJourney.lit)+' of 7 candles lit · Your launch journey</summary>'+staircase(g)+'</details>'+installTip(g)+'</div>';
  };
})(window.MMConnected);

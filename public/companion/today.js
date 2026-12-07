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
    return '<header class="th-strip"><div><a class="th-brand" href="/" aria-label="Medspa Milestone home"><img src="/images/medspa-milestone-header.png" alt=""><span>Medspa Milestone</span></a><h1>'+esc(greeting)+(name?', <em>'+esc(name)+'</em>':'')+'</h1></div>'+
      '<div class="th-tools">'+(ui.searchButton?ui.searchButton():'')+ui.profileMenu(g)+'</div></header>';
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
      body='<div class="th-next"><small>My launch plan · This week</small><h2>✓ All launch steps complete</h2></div>';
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
    } else if (next) {
      body = '<div class="th-next"><small>'+(d.state==='cleared'?'Week complete · Recommended next':'My launch plan · Recommended next')+'</small><h2>'+esc(next.title)+'</h2><p>'+esc(next.whyFirst||next.why)+'</p><button class="th-pin" data-act="week-pin" data-v="'+esc(next.id)+'">+ Add to this week</button></div>';
    } else {
      body = '<div class="th-next"><small>My launch plan</small><h2>'+(g.roadmap.complete?'Your launch steps are complete':d.later.length?'Your next steps are scheduled':'Your week is clear')+'</h2></div>';
    }
    return '<section class="wd-card th-plan" aria-label="My launch plan">'+body+(tip?'<p class="th-ember"><b>✦ Ember</b> · '+esc(tip)+'</p>':'')+links+'</section>';
  }
  ui.actions.finishToday = id => {
    const g=ui.guide(), item=g.desk.steps.find(i=>i.id===id && (i.state==='open'||i.state==='waiting'));
    if(!item || !ui.host.canWrite())return;
    // Decisions, evidence and assisted steps complete in their original editors.
    const step=g.areas.find(a=>a.id===item.areaId)?.steps.find(s=>s.id===id);
    if (item.kind!=='step'||!step||step.assist?.stage||step.assist?.view||step.assist?.records?.length||item.state==='waiting'||Object.values(g.money.expenses).some(l=>l.tasks?.includes(id))) return ui.host.openWeekItem(id);
    ui.host.change(p=>ui.G.setStep(p,ui.K,id,true,ui.host.today()));
    const row=Array.from(document.querySelectorAll('.th-check')).find(button=>button.dataset.id===id)?.closest('.th-row');
    const finish=()=>{
      if (!document.contains(row)) return;
      ui.host.refresh();
      document.querySelector('.th-plan button')?.focus({preventScroll:true});
    };
    if (row && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      row.querySelector('.th-check').disabled=true;
      row.animate([{opacity:1},{opacity:0,transform:'translateY(-6px)'}],{duration:160}).finished.then(finish,finish);
    } else ui.host.refresh();
  };
  function installTip(g){
    if(!g.candles.slice(0,2).some(c=>c.state==='lit')||ui.host.recall('install:dismissed')||ui.host.isSample()||navigator.standalone||matchMedia('(display-mode: standalone)').matches || !(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return '';
    return '<p class="th-tip">Tap Share → Add to Home Screen. <button data-cx="dismissInstall" aria-label="Dismiss home screen tip">Dismiss</button></p>';
  }
  ui.actions.dismissInstall=()=>{ui.host.keep('install:dismissed',true);ui.host.refresh()};
  // A follow-up that is due or overdue comes back on Today, as the exact question to the exact party, and opens the
  // same task. Nothing due: Today is the approved layout, unchanged (status, staircase, this week).
  function dueFollowUp(g){
    const due=g.roadmap.callbacks.filter(c=>c.date<=g.asOf);
    if(!due.length)return {html:'',item:null};
    const c=due[0], more=due.length-1;
    return {item:{id:c.id},html:'<section class="fu-card'+(c.overdue?' is-overdue':'')+'"><header><img src="/images/ember/attention.webp" alt="">'+(c.overdue?'Follow-up overdue':'Follow up today')+'</header>'+
      '<h2>'+esc(c.subject || c.title)+'</h2><p>'+esc([c.targetLabel,c.title].filter(Boolean).join(' · '))+'</p><p>'+esc(c.tileLabel)+' · '+(c.overdue?'Due ':'')+esc(ui.date(c.date))+'</p>'+
      '<div class="fu-controls">'+ui.button('Log reply','callbackReply',c.key,'primary')+ui.button('Copy follow-up','callbackCopy',c.key)+'<button type="button" class="cx-button" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button></div>'+
      (more?'<p><small>'+more+' more follow-up'+(more>1?'s':'')+' due. They are on each task.</small></p>':'')+'</section>'};
  }
  ui.today = (g,greeting) => {
    const due=dueFollowUp(g);
    return '<div class="th-home">'+statusStrip(g,greeting)+staircase(g)+due.html+schedule(g,due.item)+installTip(g)+'</div>';
  };
})(window.MMConnected);

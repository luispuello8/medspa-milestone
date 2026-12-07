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
  const thumbnail = item => {
    const chapter = item?.tile;
    const sink = chapter==='space' && /sink|plumbing|water/i.test([item.subject,item.title].join(' '));
    const photo = sink?'industry/supplies/treatment-room-sink.webp':({business:'hero.jpg',space:'location.jpg',vendors:'suppliers.jpg',digital:'technology.jpg'}[chapter] || 'industry/treatments/signature-facial.webp');
    return '<img class="th-task-photo" src="/images/'+photo+'" alt="">';
  };
  let period='today';
  ui.actions.todayPeriod=id=>{
    if(!['today','week','month'].includes(id))return;
    period=id;ui.host.refresh();
    document.querySelector('[data-cx=todayPeriod][aria-pressed=true]')?.focus({preventScroll:true});
  };
  function monthAgenda(g){
    const events=g.calendar.events.filter(e=>e.end>=g.asOf && e.date.slice(0,7)<=g.asOf.slice(0,7));
    return '<section class="th-plan th-agenda"><h2>This month</h2>'+(events.length?events.map(e=>'<p>'+esc(ui.date(e.date))+' · '+(e.kind==='callback'?ui.button(e.title,'callbackReply',e.key||e.ref):esc(e.title))+'</p>').join(''):'<p>No upcoming dates this month.</p>')+'</section>';
  }
  function statusStrip(g, greeting) {
    const name = ui.host.firstName().trim();
    const start = g.feasibility?.startBy;
    const timing = start && !g.feasibility.blocker && !g.roadmap.callbacks.some(r=>r.date<=g.asOf) ? '<button type="button" class="th-launch-date" data-act="week-item" data-v="'+esc(start.id)+'">'+esc(start.title)+(start.date < g.asOf ? ' · Review timing for ' : ' · Start by ')+esc(ui.date(start.date))+'</button>' : '';
    const date=new Date(g.asOf+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
    return '<header class="th-strip"><div class="th-mast"><a class="th-brand" href="/" aria-label="Medspa Milestone home"><img src="/images/medspa-milestone-header.png" alt=""><span>Medspa Milestone</span></a><div class="th-tools">'+(ui.searchButton?ui.searchButton():'')+ui.profileMenu(g)+'</div></div>'+
      '<h1>'+esc(greeting)+(name?', '+esc(name):'')+'</h1><div class="th-date-line"><time datetime="'+esc(g.asOf)+'">'+esc(date)+'</time><button type="button" class="th-launch-date" data-cx="date">'+(g.openingDate?'Launch · '+esc(ui.date(g.openingDate)):'Set launch date')+'</button></div>'+timing+'</header>';

  }
  const staircase = g => ui.homeStairs(g);
  const blueprintStrip = g => {
    const ready=g.homeJourney.lit===7;
    return '<section class="th-blueprint '+(ready?'ready':'')+'"><div><h2>Your Launch Blueprint (PDF)</h2><p>'+(ready?'Your seven launch chapters are lit':'Auto-builds as your candles light')+'</p></div><button data-cx="blueprint" aria-label="Preview your Launch Blueprint">'+(ready?'Preview your Blueprint →':'Preview →')+'</button></section>';
  };
  function scheduledRow(item, events) {
    const event = events.find(e=>e.ref===item.id && (e.kind==='week'||e.kind==='task'));
    const when = event ? (event.kind==='task'?'Due '+ui.host.fmt(event.date):'Week of '+ui.host.fmt(event.date,'short')) : '';
    const detail = [item.tileLabel, item.state==='waiting'?item.wait.label:'', when,item.calendarSynced?'Synced':''].filter(Boolean).join(' · ');
    return '<div class="th-row"><button class="th-check" data-cx="finishToday" data-id="'+esc(item.id)+'" aria-label="Complete '+esc(item.title)+'"><span aria-hidden="true"></span></button><button class="th-item" data-home-task="'+esc(item.tile)+'" data-act="week-item" data-v="'+esc(item.id)+'"><strong>'+esc(item.title)+'</strong><small>'+esc(detail)+'</small></button></div>';
  }
  function schedule(g, featured, showPhoto=false) {
    const d = g.desk, next = d.suggested;
    const links = '<footer><button data-act="week-plan">Plan my week</button></footer>';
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
    } else if (g.candles[1].state!=='lit' || g.candles[2].state!=='lit') {
      const menu=g.candles[1].state!=='lit';
      body='<div class="th-next"><small>Next in your opening plan</small><h2>'+(menu?'Price your first treatment':'Review what a visit leaves')+'</h2>'+ui.button(menu?'Open My Menu':'Open Money','homeChapter',menu?'menu':'money','primary')+'</div>';
    } else if (next) {
      body = '<div class="th-next"><small>'+(d.state==='cleared'?'Week complete · Recommended next':'My launch plan · Recommended next')+'</small><h2>'+esc(next.title)+'</h2><p>'+esc(next.whyFirst||next.why)+'</p><button class="th-pin" data-act="week-pin" data-v="'+esc(next.id)+'">+ Add to this week</button></div>';
    } else {
      body = '<div class="th-next"><small>My launch plan</small><h2>'+(g.roadmap.complete?'Your launch steps are complete':d.later.length?'Your next steps are scheduled':'Your week is clear')+'</h2></div>';
    }
    return '<section class="wd-card th-plan" aria-label="My launch plan">'+(showPhoto?thumbnail(open[0]||next):'')+body+(tip?'<p class="th-ember"><b>✦ Ember</b> · '+esc(tip)+'</p>':'')+links+'</section>';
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
  /* Today's cards (Build 120, the founder's approved card-swap design, December 7). The engine ranks them
     (G.todayCards in engine/parts/today.js); this draws one at a time. Her own pick for a slot is kept on this device
     ('today:cards'), never in her plan: swapping changes only which card she sees. The task, its follow-ups, the
     purchase and its date, Money and readiness stay as they are. */
  const CARDS='today:cards';
  let at=0, flash=null, touch=null;
  const savedCards=()=>{try{const v=JSON.parse(ui.host.recall(CARDS)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}};
  const keepCards=v=>ui.host.keep(CARDS,JSON.stringify(v));
  const deck=g=>ui.G.todayCards(g,savedCards());
  const STATUS={timing:'Timing check','expected-today':'Expected today','follow-up':'Follow up',overdue:'Overdue','this-week':'This week',waiting:'Waiting',recommended:'Ember’s pick'};
  const statusOf=c=>c.pick?'Your pick':c.status==='expected-late'?'Expected '+ui.host.fmt(c.date,'short'):STATUS[c.status]||'';
  const titleOf=c=>c.kind==='delivery'?'Check '+c.title+' delivery':c.title;
  const photoOf=c=>c.kind==='delivery'?'<img class="tc-photo" src="/images/purchasing.jpg" alt="">':thumbnail({tile:c.chapter,subject:c.title,title:c.title}).replace('th-task-photo','tc-photo');
  const subOf=(c,g)=>c.kind==='delivery'?[c.chapterLabel,c.service?'For your '+c.service:''].filter(Boolean).join(' · ')
    :c.kind==='risk'?'The quoted timing runs '+((g.feasibility.blocker||{}).days||0)+' days past your target.'
    :c.kind==='callback'?[c.targetLabel,c.chapterLabel,(c.status==='overdue'?'Overdue since ':'')+ui.date(c.date)].filter(Boolean).join(' · ')
    :[c.chapterLabel,c.targetLabel].filter(Boolean).join(' · ');
  const actionsOf=c=>c.kind==='delivery'?ui.button('Mark received','todayReceived',c.need,'primary')+ui.button('Still waiting','todayWaiting',c.need)
    :c.kind==='callback'?ui.button('Log reply','callbackReply',c.key,'primary')+ui.button('Copy follow-up','callbackCopy',c.key)
    :c.kind==='risk'?ui.button('Shift target dates','shiftTargets','','primary')+ui.button('Open with fewer services','leanLaunch')
    :c.target?ui.button('Open questions','todayOpen',c.ref,'primary'):'<button type="button" class="cx-button primary" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button>';
  const swappable=(g,d)=>g.today.choices.filter(x=>!d.cards.some(c=>c.ref===x.ref || (c.kind==='task' && x.kind==='task' && c.id===x.id)));
  const awayText=c=>c.kind==='delivery'?'Your '+c.title+' delivery is still on the calendar.':c.kind==='callback'?'Your follow-up on '+c.title+' is still on '+ui.date(c.date)+'.':c.title+' is still in My Milestone.';
  function cardDeck(g,d){
    const cards=d.cards, n=cards.length;
    if(!n)return schedule(g,null,true);
    at=Math.max(0,Math.min(at,n-1));
    const c=cards[at], status=statusOf(c);
    const arrows=n>1?'<button type="button" class="tc-arrow prev" data-cx="todaySlide" data-id="-1" aria-label="Previous card">‹</button><button type="button" class="tc-arrow next" data-cx="todaySlide" data-id="1" aria-label="Next card">›</button>':'';
    const swap=swappable(g,d).length?'<button type="button" class="tc-swap" data-cx="todaySwap" data-id="'+c.slot+'"><span aria-hidden="true">⇄</span> Swap task</button>':'';
    const done=flash&&flash.slot===c.slot?'<p class="tc-done" role="status"><span aria-hidden="true">✓</span> '+esc(flash.label)+' added to Today <button type="button" data-cx="todayUndo">Undo</button></p>':'';
    return '<section class="tc-deck" aria-label="Today’s tasks">'+arrows+'<article class="tc-card" data-ref="'+esc(c.ref)+'" data-slot="'+c.slot+'">'+
      '<header><span class="tc-pos">'+(c.slot+1)+' of '+n+'</span>'+(status?'<span class="tc-status'+(c.pick?' is-pick':'')+'">'+esc(status)+'</span>':'')+swap+'</header>'+
      '<div class="tc-body"><div class="tc-text"><h2>'+esc(titleOf(c))+'</h2><p>'+esc(subOf(c,g))+'</p></div>'+photoOf(c)+'</div>'+
      '<div class="tc-actions">'+actionsOf(c)+'</div>'+(c.kind==='callback'?'<details class="th-follow-options"><summary>More follow-up options</summary>'+ui.button('Followed up · Check back Monday','callbackNudge',c.key)+'<button type="button" class="wd-button" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button></details>':'')+done+'</article></section>';
  }
  function emberLine(g,d){
    const blocker=g.feasibility.blocker, c=d.cards[at];
    const why=c && c.kind==='task' && (g.roadmap.items.find(i=>i.id===c.id)||{});
    const text=flash&&flash.away?awayText(flash.away):blocker?'Review the timing of '+blocker.title+'.':
      !ui.host.recall('today:swapped') && swappable(g,d).length?'Choose a different milestone with Swap task.':(why && (why.whyFirst||why.why)) || ui.K.connect.today.services;
    return '<p class="th-ember-line"><img src="/images/ember/thoughtful.webp" alt="">'+esc(text)+'</p>';
  }
  function belowCards(g,d){
    const next=d.next, inv=ui.host.inventory?ui.host.inventory():{count:0}, coming=g.today.deliveries.ordered.length;
    const nextRow=next?'<button type="button" class="tc-row" data-cx="todayOpen" data-id="'+esc(next.ref)+'"><span class="tc-icon" aria-hidden="true">☑</span><span><strong>Next: '+esc(titleOf(next))+'</strong><small>'+esc([next.chapterLabel,next.targetLabel].filter(Boolean).join(' · '))+'</small></span><span aria-hidden="true">›</span></button>':'';
    const stock=[inv.count?inv.count+' '+(inv.count===1?'item':'items')+' in your practice':'',coming?coming+' '+(coming===1?'delivery':'deliveries')+' expected':''].filter(Boolean).join(' · ')||'Equipment and supplies you have';
    return nextRow+'<button type="button" class="tc-row tc-inventory" data-cx="todayInventory"><span class="tc-icon" aria-hidden="true">▤</span><span><strong>Inventory</strong><small>'+esc(stock)+'</small></span><span aria-hidden="true">›</span></button>';
  }
  ui.actions.todaySlide=step=>{
    const n=deck(ui.guide()).cards.length;if(n<2)return;
    at=(at+Number(step)+n)%n;flash=flash&&flash.slot===at?flash:null;ui.host.refresh();
    document.querySelector('.tc-arrow'+(Number(step)<0?'.prev':'.next'))?.focus({preventScroll:true});
  };
  document.addEventListener('touchstart',e=>{touch=e.target.closest?.('.tc-card')&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
  document.addEventListener('touchend',e=>{
    if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)ui.actions.todaySlide(dx<0?1:-1);
  },{passive:true});
  function place(ref,slot,away){
    const g=ui.guide(), before=savedCards(), now=deck(g).saved, picks=now.picks.slice();
    while(picks.length<slot)picks.push('');
    picks[slot]=ref;
    keepCards({on:g.asOf,picks,aside:away?now.aside.concat(away.ref).filter((r,i,a)=>a.indexOf(r)===i):now.aside});
    ui.host.keep('today:swapped',true);
    const picked=ui.G.todayCard(ui.guide(),ref);
    flash={slot,label:(picked&&(picked.targetLabel||picked.title))||'Your pick',before,away:away||null};
    at=slot;
  }
  ui.actions.todaySwap=slot=>{
    const g=ui.guide(), d=deck(g), s=Number(slot), card=d.cards.find(c=>c.slot===s);
    if(!card||!ui.host.canWrite())return;
    const options=swappable(g,d).slice(0,6);
    const sheet=ui.sheet('Choose a task for Today','<p class="tc-sub">Replace card '+(s+1)+' of '+d.cards.length+'</p><div class="tc-options">'+options.map(c=>
      '<button type="button" class="tc-option" data-pick="'+esc(c.ref)+'">'+photoOf(c)+'<span><strong>'+esc(titleOf(c))+'</strong><small>'+esc([c.chapterLabel,c.targetLabel].filter(Boolean).join(' · '))+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>');
    sheet.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
      if(sheet._picked)return;sheet._picked=true;
      place(b.dataset.pick,s,card);
      ui.host.closeThen(sheet,()=>ui.host.refresh());
    });
  };
  ui.actions.todayUndo=()=>{if(!flash)return;keepCards(flash.before);flash=null;ui.host.refresh();};
  ui.actions.todayOpen=ref=>{
    const c=ui.G.todayCard(ui.guide(),ref);if(!c)return;
    if(c.kind==='delivery')return ui.actions.todayWaiting(c.need);
    if(c.kind==='callback')return ui.actions.callbackReply(c.key);
    window.MMWeekDesk.detail(ui.host,c.id,false,c.target||'');
  };
  ui.actions.todayInventory=()=>ui.host.showTab('practice');
  ui.actions.todayReceived=need=>{
    if(!ui.host.canWrite())return;
    const n=ui.guide().shop.needs.find(x=>x.id===need);
    if(n && ui.host.markReceived(need)){flash=null;ui.host.refresh();ui.host.toast?.(((n.product&&n.product.record&&n.product.record.vendor.split(' / ')[0])||n.title)+' is in your practice now.');}
  };
  ui.actions.todayWaiting=need=>{
    const g=ui.guide(), n=g.shop.needs.find(x=>x.id===need);
    if(!n||!n.buy||!ui.host.canWrite())return;
    const add=days=>ui.G.addDays(g.asOf,days), name=(n.product&&n.product.record&&n.product.record.vendor.split(' / ')[0])||n.title;
    const sheet=ui.form('Still waiting','<p>'+esc(name)+' was expected '+esc(ui.date(n.buy.eta))+'. When do they expect it now?</p><div class="fu-controls"><button type="button" data-offset="1">Tomorrow</button><button type="button" data-offset="3">In 3 days</button><button type="button" data-offset="7">Next week</button></div>'+
      ui.field('New expected date','eta','','type="date" required min="'+add(1)+'"'),'Save new date',f=>{
        const eta=String(f.get('eta')||'');
        if(!ui.G.isDate(eta)||eta<=g.asOf)return false;
        ui.host.change(p=>ui.G.setBuy(p,ui.K,need,{eta},g.asOf));
      });
    sheet.querySelectorAll('[data-offset]').forEach(b=>b.onclick=()=>{sheet.querySelector('[name=eta]').value=add(Number(b.dataset.offset));});
  };
  /* From My Milestone: Add to Today fills an open slot, or she chooses which card it replaces. */
  ui.todayAddButton=(id,target='')=>{
    const g=ui.guide?.();if(!g||!g.today)return '';
    const ref='task:'+id+(target?'@'+target:'');
    if(!ui.G.todayCard(g,ref))return '';
    const on=deck(g).cards.some(c=>c.ref===ref||(c.kind==='task'&&c.id===id&&!target));
    return on?'<button type="button" class="wd-button" disabled>On Today</button>':'<button type="button" class="wd-button" data-cx="todayAdd" data-id="'+esc(ref)+'">Add to Today</button>';
  };
  ui.actions.todayAdd=ref=>{
    const g=ui.guide(), d=deck(g), c=ui.G.todayCard(g,ref);
    if(!c||!ui.host.canWrite()||d.cards.some(x=>x.ref===ref))return;
    const done=slot=>{const label=(c.targetLabel||c.title);ui.host.toast?.(label+' is on Today, card '+(slot+1)+'.');ui.host.refresh();};
    if(d.cards.length<g.today.size){const slot=d.cards.length;place(ref,slot,null);flash=null;return done(slot);}
    const sheet=ui.sheet('Add to Today','<p class="tc-sub">Replace which card?</p><div class="tc-options">'+d.cards.map(x=>
      '<button type="button" class="tc-option" data-slot="'+x.slot+'">'+photoOf(x)+'<span><strong>'+esc((x.slot+1)+'. '+titleOf(x))+'</strong><small>'+esc([x.chapterLabel,x.targetLabel].filter(Boolean).join(' · '))+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>');
    sheet.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
      if(sheet._picked)return;sheet._picked=true;
      const slot=Number(b.dataset.slot);place(ref,slot,d.cards.find(x=>x.slot===slot));
      ui.host.closeThen(sheet,()=>done(slot));
    });
  };
  ui.today = (g,greeting) => {
    const d=deck(g);
    const week=Array.from({length:7},(_,n)=>{
      const date=ui.G.addDays(g.desk.weekOf,n), active=date===g.asOf;
      const event=g.calendar.events.some(e=>e.date===date && e.kind!=='week');
      return '<span class="'+(active?'current':'')+'">'+['M','T','W','T','F','S','S'][n]+'<b>'+Number(date.slice(-2))+'</b>'+(event?'•':'')+'</span>';
    }).join('');
    const calendar='<button class="fu-week" data-act="week-calendar" aria-label="Open calendar dates">'+week+'</button>';
    const tabs='<div class="th-periods" role="group" aria-label="Planning period">'+Object.entries({today:'Today',week:'This Week',month:'This Month'}).map(([id,label])=>'<button type="button" data-cx="todayPeriod" data-id="'+id+'" aria-pressed="'+(period===id)+'">'+label+'</button>').join('')+'</div>';
    const main=period==='today'?cardDeck(g,d)+belowCards(g,d):period==='week'?schedule(g,null,true):monthAgenda(g);
    // The approved card-swap layout: the card above the fold, then Next and Inventory, the Candle Journey folded
    // (the staircase and the Blueprint strip inside), and the week near the bottom, above the five tabs.
    return '<div class="th-home">'+statusStrip(g,greeting)+tabs+emberLine(g,d)+main+
      '<details class="fu-road tc-journey" data-launch-journey><summary><span class="tc-icon" aria-hidden="true">♨</span>Candle Journey <small>'+esc(g.homeJourney.lit)+' of 7 lit</small></summary>'+ui.readiness(g)+staircase(g)+blueprintStrip(g)+'</details>'+
      '<section class="th-calendar">'+calendar+'</section>'+installTip(g)+'</div>';
  };
})(window.MMConnected);

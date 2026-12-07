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
      '<button data-cx="blueprint" aria-label="Preview your Launch Blueprint">My Opening Plan <small>PDF</small></button></div></details>';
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
  /* Home has two tabs (the founder's final layout, December 7): Today and Candle Journey. The staircase lives
     inside the Journey tab, and the week sits behind View week. Which tab she is on is the screen's, not her plan's. */
  let period='today';
  ui.todayTab=id=>{period=id==='journey'?'journey':'today'};
  ui.actions.todayPeriod=id=>{
    if(!['today','journey'].includes(id))return;
    period=id;ui.host.refresh();
    document.querySelector('[data-cx=todayPeriod][aria-pressed=true]')?.focus({preventScroll:true});
  };
  function statusStrip(g, greeting, tabs) {
    const name = ui.host.firstName().trim();
    const date=new Date(g.asOf+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    return '<header class="th-strip"><div class="th-mast"><a class="th-brand" href="/" aria-label="Medspa Milestone home"><span class="th-brand-mark" aria-hidden="true"></span></a>'+tabs+'<div class="th-tools">'+(ui.searchButton?ui.searchButton():'')+ui.profileMenu(g)+'</div></div>'+
      '<h1>'+esc(greeting)+(name?', '+esc(name):'')+'</h1><div class="th-date-line"><time datetime="'+esc(g.asOf)+'">'+esc(date)+'</time><span aria-hidden="true">•</span><button type="button" class="th-launch-date" data-cx="date">'+(g.openingDate?'Launch '+esc(ui.host.fmt(g.openingDate,'short')):'Set launch date')+'</button></div></header>';
  }
  const staircase = g => ui.homeStairs(g, ui.host.recall('home:view')||'');
  const blueprintStrip = g => {
    const ready=g.homeJourney.lit===7;
    return '<section class="th-blueprint '+(ready?'ready':'')+'"><div><h2>My Opening Plan (PDF)</h2><p>'+(ready?'Your seven launch chapters are lit':'Auto-builds as your candles light')+'</p></div><button data-cx="blueprint" aria-label="Preview your Launch Blueprint">'+(ready?'Preview your Blueprint →':'Preview →')+'</button></section>';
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
  const photoOf=c=>['delivery','openingInventory'].includes(c.kind)?'<img class="tc-photo" src="/images/purchasing.jpg" alt="">':thumbnail({tile:c.chapter,subject:c.title,title:c.title}).replace('th-task-photo','tc-photo');
  const subOf=(c,g)=>c.kind==='delivery'?[c.chapterLabel,c.service?'For your '+c.service:''].filter(Boolean).join(' · ')
    :c.kind==='risk'?'The quoted timing runs '+((g.feasibility.blocker||{}).days||0)+' days past your target.'
    :c.kind==='callback'?[c.targetLabel,c.chapterLabel,(c.status==='overdue'?'Overdue since ':'')+ui.date(c.date)].filter(Boolean).join(' · ')
    :[c.chapterLabel,c.targetLabel].filter(Boolean).join(' · ');
  const actionsOf=c=>c.kind==='openingInventory'?ui.button(c.status==='timing'?'Review item':'Receive item','openingItem',c.id,'primary'):c.kind==='delivery'?ui.button('✓ Mark received','todayReceived',c.need,'primary')+ui.button('Still waiting','todayWaiting',c.need)
    :c.kind==='callback'?ui.button('Log reply','callbackReply',c.key,'primary')+ui.button('Copy follow-up','callbackCopy',c.key)
    :c.kind==='risk'?ui.button('Shift target dates','shiftTargets','','primary')+ui.button('Open with fewer services','leanLaunch')
    :c.target?ui.button('Open questions','todayOpen',c.ref,'primary'):'<button type="button" class="cx-button primary" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button>';
  const swappable=(g,d)=>g.today.choices.filter(x=>!d.cards.some(c=>c.ref===x.ref || (c.kind==='task' && x.kind==='task' && c.id===x.id)));
  const awayText=c=>c.kind==='delivery'?'Your '+c.title+' delivery is still on the calendar.':c.kind==='callback'?'Your follow-up on '+c.title+' is still on '+ui.date(c.date)+'.':c.title+' is still in My Milestone.';
  const svg=d=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  const ICON={box:svg('<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>'),link:svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    shield:svg('<path d="M12 3 5 6v5c0 4.4 2.9 8.3 7 10 4.100-1.7 7-5.600 7-10V6z"/><path d="m9 12 2.200 2.200L15.500 10"/>'),swap:svg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
    flame:'<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="#e8833a" d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>'};
  function cardDeck(g,d){
    const cards=d.cards, n=cards.length;
    if(!n)return schedule(g,null,true)+emberNote(g,null);
    at=Math.max(0,Math.min(at,n-1));
    const c=cards[at], status=c.status==='recommended' && !c.pick?'':statusOf(c);
    const arrows=n>1?'<button type="button" class="tc-arrow prev" data-cx="todaySlide" data-id="-1" aria-label="Previous card">‹</button><button type="button" class="tc-arrow next" data-cx="todaySlide" data-id="1" aria-label="Next card">›</button>':'';
    const swap=swappable(g,d).length?'<button type="button" class="tc-swap" data-cx="todaySwap" data-id="'+c.slot+'">'+ICON.swap+' Swap task</button>':'';
    const done=flash&&flash.slot===c.slot?'<p class="tc-done" role="status"><span aria-hidden="true">✓</span> '+esc(flash.label)+' added to Today <button type="button" data-cx="todayUndo">Undo</button>'+(flash.away?' <small>'+esc(awayText(flash.away))+'</small>':'')+'</p>':'';
    return '<section class="tc-deck" aria-label="Today’s tasks">'+arrows+'<article class="tc-card" data-ref="'+esc(c.ref)+'" data-slot="'+c.slot+'">'+
      '<header><span class="tc-pos">'+(c.slot+1)+' of '+n+'</span>'+(n>1?'<span class="tc-dots" aria-hidden="true">'+cards.map(x=>'<i'+(x.slot===c.slot?' class="on"':'')+'></i>').join('')+'</span>':'')+(status?'<span class="tc-status'+(c.pick?' is-pick':'')+'">'+esc(status)+'</span>':'')+swap+'</header>'+
      '<div class="tc-body"><div class="tc-text"><h2>'+esc(titleOf(c))+'</h2><p>'+esc(subOf(c,g))+'</p></div>'+photoOf(c)+'</div>'+
      '<div class="tc-actions">'+actionsOf(c)+'</div>'+(c.kind==='callback'?'<details class="th-follow-options"><summary>More follow-up options</summary>'+ui.button('Followed up · Check back Monday','callbackNudge',c.key)+'<button type="button" class="wd-button" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button></details>':'')+done+emberNote(g,c)+'</article></section>';
  }
  const EMBER='<img src="/images/ember/thoughtful.webp" alt="">';
  const said=(text,date)=>String(text||'').replace('{date}',()=>ui.date(date));
  // Ember's one sentence is about the card she is looking at (the engine writes it: G.todayEmber).
  function emberNote(g,card){
    const line=card?ui.G.todayEmber(g,card):null;
    const text=(line && said(line.text,line.date)) || g.candleFocus.text || '';
    if(!text)return '';
    const label=card?.kind==='task'?'Why this task?':'Ember’s note';
    return '<details class="tc-ember-note"><summary>'+EMBER+esc(label)+'</summary><p>'+esc(text)+'</p></details>';
  }
  /* The three rows under the card. The engine gives each line (guide.today.shortcuts); each opens its place in one tap. */
  const row=(action,icon,title,text,tone)=>'<button type="button" class="tc-row'+(tone?' '+tone:'')+'" data-cx="'+action+'"><span class="tc-icon">'+ICON[icon]+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(text)+'</small></span><span aria-hidden="true">›</span></button>';
  function belowCards(g){
    const s=g.today.shortcuts, inv=ui.host.inventory?ui.host.inventory():{count:0};
    const stock=s.inventory.text||(inv.count?inv.count+' '+(inv.count===1?'item':'items')+' in your practice':'What you have and what is on its way');
    return '<nav class="tc-rows" aria-label="Shortcuts">'+row('todayInventory','box','Opening essentials',stock,'tc-inventory')+
      row('todaySuppliers','link','My suppliers',s.suppliers.text||'The brands you choose appear here')+
      row('todaySafety','shield','Service Safety',g.safety.binder.locked?'Seal My Menu to unlock your custom safety rules':g.safety.binder.checked+' of '+g.safety.binder.rules.length+' checked today','tc-safety')+'</nav>';
  }
  /* The week, slim, above the five tabs. View week lists what is dated or planned for these seven days. */
  const short=d=>ui.host.fmt(d,'short');
  function weekRow(g){
    const agenda=ui.G.todayAgenda(g,g.desk.weekOf,g.desk.weekEnd);
    const days=agenda.days.map((d,n)=>'<button type="button" data-cx="todayDay" data-id="'+d.date+'" class="'+(d.today?'current':'')+'" aria-label="'+esc(longDay(d.date)+(d.items.length?', '+d.items.length+' scheduled':''))+'">'+
      ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][n]+'<b>'+Number(d.date.slice(-2))+'</b>'+(d.items.length?'<i aria-hidden="true"></i>':'')+'</button>').join('');
    return '<section class="th-calendar"><header><span>'+esc(short(g.desk.weekOf)+' – '+short(g.desk.weekEnd))+'</span><button type="button" data-cx="todayWeek">View week <span aria-hidden="true">›</span></button></header>'+
      '<div class="fu-week" role="group" aria-label="This week">'+days+'</div></section>';
  }
  /* The day sheet (the founder's addendum, December 7). A date opens that day; View week opens the same sheet with
     the week grouped by day and "Flexible this week". One action per row, on the same record Today's card uses, so
     a card she swapped off Today is still on its day. After an action the sheet comes back, read again from her plan. */
  const longDay=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const shortDay=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
  let resume=null, resumeTimer=0;
  const rowTitle=c=>c.kind==='callback'?'Follow up'+(c.who?' with '+c.who:c.targetLabel?' · '+c.targetLabel:''):titleOf(c);
  const rowSub=(c,g)=>c.kind==='callback'?[c.title,c.who?c.targetLabel:'',c.date<g.asOf?'Overdue since '+ui.date(c.date):''].filter(Boolean).join(' · ')
    :c.kind==='delivery'?[c.chapterLabel,c.date<g.asOf?'Expected '+ui.date(c.date):''].filter(Boolean).join(' · ')
    :[c.chapterLabel,c.targetLabel,c.kind==='task'&&c.status==='overdue'?'Past its date':''].filter(Boolean).join(' · ');
  const ROW_ACT={openingInventory:['inventory','Open item'],callback:['reply','Log reply'],delivery:['received','Mark received'],task:['open','Open task']};
  const dayRow=(c,g)=>{
    const a=ROW_ACT[c.kind];
    return '<li class="td-row" data-ref="'+esc(c.ref)+'">'+photoOf(c)+'<span><strong>'+esc(rowTitle(c))+'</strong><small>'+esc(rowSub(c,g))+'</small></span>'+
      (a?'<button type="button" class="cx-button'+(c.kind==='task'?'':' primary')+'" data-day-act="'+a[0]+'" data-key="'+esc(c.key||c.need||c.id)+'" data-target="'+esc(c.target||'')+'">'+a[1]+'</button>':'')+'</li>';
  };
  function dayBody(g,view){
    const week=view.mode==='week', agenda=ui.G.todayAgenda(g,week?g.desk.weekOf:view.date,week?g.desk.weekEnd:view.date);
    const list=items=>'<ul class="td-list">'+items.map(c=>dayRow(c,g)).join('')+'</ul>';
    if(!week){
      const items=agenda.days.length?agenda.days[0].items:[];
      return items.length?list(items):'<p class="td-empty">Nothing scheduled for this day. <button type="button" class="td-link" data-day-act="week">View week</button></p>';
    }
    const days=agenda.days.map(d=>'<section><h3>'+esc(shortDay(d.date))+(d.today?' · Today':'')+'</h3>'+(d.items.length?list(d.items):'<p class="td-empty">Nothing scheduled</p>')+'</section>').join('');
    const picks=g.recommended.filter(i=>!i.week && !i.due && !i.done && !i.waitsOn.length);
    const flexible='<section><h3>Flexible this week</h3>'+(agenda.flexible.length?list(agenda.flexible):'<p>No flexible tasks yet.</p>')+
      (picks.length?'<details><summary>Add a task to this week</summary>'+picks.map(i=>'<p>'+esc(i.title)+' <button type="button" class="cx-button" data-day-act="pin" data-key="'+esc(i.id)+'">+ This week</button></p>').join('')+'</details>':'')+'</section>';
    return (days||flexible?days+flexible:'<p class="td-empty">Nothing scheduled this week yet.</p>')+
      '<div class="td-foot"><button type="button" class="td-link" data-act="week-plan">Plan my week</button><button type="button" class="td-link" data-act="week-calendar">All dates</button></div>';
  }
  function openDay(view){
    const g=ui.guide(), week=view.mode==='week';
    const sub=week?short(g.desk.weekOf)+' – '+short(g.desk.weekEnd):view.date===g.asOf?'Today':'';
    const sheet=ui.sheet(week?'Your week':longDay(view.date),(sub?'<p class="tc-sub">'+esc(sub)+'</p>':'')+'<div class="td-body" data-day-sheet="'+(week?'week':esc(view.date))+'">'+dayBody(g,view)+'</div>');
    sheet._render=()=>{sheet.querySelector('[data-day-sheet]').innerHTML=dayBody(ui.guide(),view);};
    sheet.addEventListener('click',event=>{
      const b=event.target.closest('[data-day-act]');if(!b||sheet._leaving)return;
      const act=b.dataset.dayAct, key=b.dataset.key, target=b.dataset.target;
      if(act==='pin'){
        const g=ui.guide();
        if(ui.host.canWrite() && g.recommended.some(i=>i.id===key&&!i.week&&!i.due&&!i.done&&!i.waitsOn.length)){
          ui.host.change(p=>ui.G.pinStep(p,ui.K,key,g.desk.weekOf));
          sheet.querySelector('[data-day-sheet]').innerHTML=dayBody(ui.guide(),view);
        }
        return;
      }
      if(act==='inventory'){ui.actions.openingItem(key);return;}
      if(act==='received'){
        // The same action as the card: the order is received and joins her practice. The sheet is read again.
        ui.actions.todayReceived(key);
        const body=sheet.querySelector('[data-day-sheet]');if(body)body.innerHTML=dayBody(ui.guide(),view);
        return;
      }
      if(!ui.host.canWrite()&&act!=='week')return;
      sheet._leaving=true;
      if(act==='week')return ui.host.closeThen(sheet,()=>openDay({mode:'week'}));
      resume=view;   // come back to this sheet when the reply or the task closes
      // If nothing took this sheet's place (the follow-up is gone), stay here.
      setTimeout(()=>{if(sheet.isConnected&&sheet.classList.contains('is-open')){sheet._leaving=false;resume=null;}},500);
      if(act==='reply')return ui.actions.callbackReply(key);
      ui.host.closeThen(sheet,()=>window.MMWeekDesk.detail(ui.host,key,false,target));
    });
    return sheet;
  }
  // After a reply is saved (or its sheet is closed), bring the day sheet back, read again from her plan.
  function resumeDay(){
    if(!resume||resumeTimer)return;
    resumeTimer=setTimeout(()=>{
      resumeTimer=0;
      const root=document.documentElement;
      if(!resume||root.classList.contains('has-layer'))return;
      const view=resume;resume=null;
      if(root.dataset.tab==='today')openDay(view);
    },180);
  }
  document.addEventListener('click',event=>{if(event.target.closest?.('.c-nav [data-v]'))resume=null;},true);
  ui.actions.todayDay=date=>{if(ui.G.isDate(date))openDay({mode:'day',date});};
  ui.actions.todayWeek=()=>openDay({mode:'week'});
  /* Candle Journey: candles lit, readiness and timing said apart, the staircase (01 to 04, 04 to 07), and the
     candle she tapped: what she saved there and what is still unresolved (the engine: G.journeyChapter). */
  const STATE={lit:'Lit',ember:'In progress',unlit:'Not started'};
  const OPEN={timing:'Timing',callback:'Follow-up',waiting:'Waiting',overdue:'Past its date',todo:'Next'};
  function journeyDetail(g,id){
    const c=ui.G.journeyChapter(g,id);if(!c)return '';
    const launch=c.kind==='launch', shown=c.decisions.slice(0,4);
    const decided=shown.length?'<ul>'+shown.map(x=>'<li><strong>'+esc(x.label)+'</strong><span>'+esc([x.text,x.on?ui.date(x.on):''].filter(Boolean).join(' · '))+'</span></li>').join('')+'</ul>'+(c.decisions.length>shown.length?'<p class="tj-more">'+(c.decisions.length-shown.length)+' more in My Decision Log</p>':'')
      :'<p>Nothing saved here yet.</p>';
    const open=c.open.length?'<ul>'+c.open.map(x=>'<li><strong><em>'+esc(OPEN[x.kind]||'Open')+'</em> '+esc(x.label)+'</strong>'+(x.text?'<span>'+esc(said(x.text,x.date))+'</span>':'')+'</li>').join('')+'</ul>'
      :'<p>'+(c.state==='lit'?'Nothing unresolved. This candle is lit.':'Nothing unresolved here.')+'</p>';
    const go=launch?'Open in My Milestone':'Open '+c.label;
    return '<article class="tj-detail" data-chapter="'+esc(c.id)+'"><header><small>'+esc(c.n+' · '+c.title)+'</small><span class="tj-state is-'+esc(c.state)+'">'+esc(STATE[c.state]||'')+'</span></header>'+
      '<h2>'+esc(c.next?c.next.title:launch?(c.total?c.done+' of '+c.total+' steps done':c.title):c.title)+'</h2>'+(launch&&c.next&&c.total?'<p class="tj-count">'+c.done+' of '+c.total+' steps done</p>':'')+
      '<section><h3>What you decided</h3>'+decided+'</section><section><h3>Still open for your opening</h3>'+open+'</section>'+
      '<div class="tc-actions">'+ui.button(go+' →','homeChapter',c.id,'primary')+ui.button('My Decision Log','decisionLog')+'</div></article>';
  }
  function journey(g){
    const j=g.homeJourney, weeks=g.openingDate&&g.weeksToOpening!=null?g.weeksToOpening+(g.weeksToOpening===1?' week to go':' weeks to go'):'';
    const stairs=staircase(g), next=ui.G.journeyChapter(g,j.suggested);
    const line=j.lit===7?'All seven candles are lit. Your Launch Blueprint is ready to preview.':j.lit+' of 7 candles lit.'+(next?' Next: '+next.title+'.':'');
    const fact=(label,value,more)=>'<span><small>'+esc(label)+'</small><b>'+esc(value)+'</b>'+(more?'<i>'+esc(more)+'</i>':'')+'</span>';
    return '<p class="th-ember-line">'+EMBER+'<span>'+esc(line)+'</span></p>'+
      '<div class="tj-facts">'+fact('Candles',j.lit+' of 7 lit')+fact('Readiness',j.readiness+'/100')+'<button type="button" data-cx="date">'+fact('Timing',g.openingDate?g.pace.text||'On track':'Set a date',weeks)+'</button></div>'+
      stairs+journeyDetail(g,ui.homeStairs.viewed||j.suggested||j.chapters[0].id)+blueprintStrip(g);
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
    ui.host.keep('today:undo',JSON.stringify({slot,on:g.asOf,ref,before,away:away?.ref||''}));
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
  ui.actions.todayUndo=()=>{if(!flash)return;keepCards(flash.before);ui.host.keep('today:undo',null);flash=null;ui.host.refresh();};
  ui.actions.todayOpen=ref=>{
    const c=ui.G.todayCard(ui.guide(),ref);if(!c)return;
    if(c.kind==='openingInventory')return ui.actions.openingItem(c.id);
    if(c.kind==='delivery')return ui.actions.todayWaiting(c.need);
    if(c.kind==='callback')return ui.actions.callbackReply(c.key);
    window.MMWeekDesk.detail(ui.host,c.id,false,c.target||'');
  };
  ui.actions.todayReceived=need=>{
    const summary=ui.G.selectInventorySummary(ui.host.openInventory());
    const item=summary?.items.find(i=>i.need===need);
    if(item)return ui.actions.openingItem(item.id);
    if(!ui.host.canWrite())return;
    const n=ui.guide().shop.needs.find(x=>x.id===need);
    if(n && ui.host.markReceived(need)){flash=null;ui.host.refresh();document.querySelector('[data-home-list].is-open')?._render();ui.host.toast?.(((n.product&&n.product.record&&n.product.record.vendor.split(' / ')[0])||n.title)+' is in your practice now.');}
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
    const d=deck(g), j=g.homeJourney;
    if(!flash){
      let u;try{u=JSON.parse(ui.host.recall('today:undo') || 'null');}catch{}
      const card=u && d.cards[u.slot];
      if(u?.on===g.asOf && card?.pick && card.ref===u.ref)
        flash={slot:u.slot,label:card.targetLabel||card.title,before:u.before,away:ui.G.todayCard(g,u.away)};
    }
    resumeDay();
    const tabs='<div class="th-periods" role="group" aria-label="Home">'+
      '<button type="button" data-cx="todayPeriod" data-id="today" aria-pressed="'+(period==='today')+'">Today</button>'+
      '<button type="button" data-cx="todayPeriod" data-id="journey" aria-pressed="'+(period==='journey')+'" aria-label="Candle Journey, '+j.lit+' of 7 candles lit">Journey <span class="th-lit">'+ICON.flame+j.lit+'/7</span></button></div>';
    // The final layout: greeting, two tabs, one task card with its Ember note, three rows, the week above the five tabs.
    // The candle staircase lives inside the Candle Journey tab.
    return '<div class="th-home" data-view="'+period+'">'+statusStrip(g,greeting,tabs)+
      (period==='journey'?'<div class="tj-journey" data-launch-journey>'+journey(g)+'</div>':cardDeck(g,d)+belowCards(g)+weekRow(g))+installTip(g)+'</div>';
  };
})(window.MMConnected);

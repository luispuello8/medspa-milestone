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
      '<button data-cx="blueprint" aria-label="Preview your Launch Blueprint">My Opening Plan <small>PDF</small></button>'+
      // My Practice (opening guide, brand kit, documents, online copy) lost its only way in with Build 134 (Build 158).
      '<button data-cx="tab" data-id="practice">My Practice</button></div></details>';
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
     (G.todayCards in engine/parts/today.js); this draws one at a time. Since Build 142 the engine gives Today one card
     (g.today.size is 1, the founder's "power of one"), so there is no count, no dots and no slot tabs: the card is
     Ember's recommendation or her own pick, and Edit Today chooses another. The deck code below only wakes up if
     size is ever more than 1. Her own pick for a slot is kept on this device
     ('today:cards'), never in her plan: swapping changes only which card she sees. The task, its follow-ups, the
     purchase and its date, Money and readiness stay as they are. */
  const CARDS='today:cards';
  let at=0, flash=null;
  const savedCards=()=>{try{const v=JSON.parse(ui.host.recall(CARDS)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}};
  const keepCards=v=>ui.host.keep(CARDS,JSON.stringify(v));
  const chapters={business:'Business',space:'Space',vendors:'Vendors',digital:'Opening'};
  const identity=c=>c.kind==='task'?'task:'+c.id:c.ref;
  function ready(g,c){
    if(c.kind!=='task')return true;
    const item=ui.G.milestoneItem(g,c.id);
    return item && item.state==='open' && !item.waitsOn?.length;
  }
  function deck(g){
    const saved=savedCards(), used=new Set(), slots=Array(g.today.size).fill(null);
    const resolve=ref=>ref && ui.G.todayCard(g,ref);
    function put(i,c,pick){
      if(!c || !ready(g,c) || used.has(identity(c)))return false;
      slots[i]={...c,slot:i,pick};
      used.add(identity(c));
      return true;
    }
    slots.forEach((_,i)=>put(i,resolve(saved.picks?.[i]),true));
    if(saved.on===g.asOf && g.today.size>1)slots.forEach((c,i)=>{if(!c)put(i,resolve(saved.order?.[i]),false);}); // one card: her pick, else Ember's first card. Holding yesterday's order only matters when there are several
    const aside=saved.on===g.asOf?saved.aside||[]:[];
    const pool=g.today.queue.filter(c=>ready(g,c) && !(c.kind==='task' && ui.G.milestoneItem(g,c.id)?.week && c.status!=='overdue'));
    const ranked=pool.filter(c=>!aside.includes(c.ref)).concat(pool.filter(c=>aside.includes(c.ref)));
    for(let i=0;i<slots.length;i++){
      if(!slots[i])ranked.some(c=>put(i,c,false));
    }
    const cards=slots.filter(Boolean);
    const model={on:g.asOf,order:slots.map(c=>c?.ref||''),picks:slots.map(c=>c?.pick?c.ref:''),aside:aside.slice(-6)};
    if(JSON.stringify(model)!==JSON.stringify(saved))keepCards(model);
    return {cards,saved:model,next:ranked.find(c=>!used.has(identity(c)))};
  }
  ui.todaySlot=(g,id)=>deck(g).cards.find(c=>c.kind==='task' && c.id===id)?.slot;
  // One card needs no number: "In Today". A number only helps when there is more than one card to tell apart.
  ui.todayLabel=(g,slot)=>'In Today'+(g.today.size>1?' · Card '+(slot+1):'');

  const STATUS={timing:'Timing check','expected-today':'Expected today','follow-up':'Follow up',overdue:'Overdue','this-week':'This week',waiting:'Waiting',recommended:'Ember’s pick'};
  const statusOf=c=>c.pick?'Your pick':c.status==='expected-late'?'Expected '+ui.host.fmt(c.date,'short'):STATUS[c.status]||'';
  const titleOf=c=>c.kind==='delivery'?'Check '+c.title+' delivery':c.title;
  const photoOf=c=>['delivery','openingInventory'].includes(c.kind)?'<img class="tc-photo" src="/images/purchasing.jpg" alt="">':thumbnail({tile:c.chapter,subject:c.title,title:c.title}).replace('th-task-photo','tc-photo');
  const subOf=(c,g)=>c.kind==='delivery'?[c.chapterLabel,c.service?'For your '+c.service:''].filter(Boolean).join(' · ')
    :c.kind==='risk'?'The quoted timing runs '+((g.feasibility.blocker||{}).days||0)+' days past your target.'
    :c.kind==='callback'?[c.targetLabel,c.chapterLabel,(c.status==='overdue'?'Overdue since ':'')+ui.date(c.date)].filter(Boolean).join(' · ')
    :[c.chapterLabel,c.targetLabel].filter(Boolean).join(' · ');
  const actionsOf=c=>c.kind==='openingInventory'?ui.button(c.status==='timing'?'Review item':'Receive item','openingItem',c.id,'primary fl-primary'):c.kind==='delivery'?ui.button('✓ Mark received','todayReceived',c.need,'primary fl-primary')+ui.button('Still waiting','todayWaiting',c.need)
    :c.kind==='callback'?ui.button('Log reply','callbackReply',c.key,'primary fl-primary')+ui.button('Copy follow-up','callbackCopy',c.key)
    :c.kind==='risk'?ui.button('Shift target dates','shiftTargets','','primary fl-primary')+ui.button('Open with fewer services','leanLaunch')
    :c.target?ui.button('Open questions','todayOpen',c.ref,'primary fl-primary'):'<button type="button" class="cx-button primary fl-primary" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button>';

  const awayText=c=>c.kind==='delivery'?'Your '+c.title+' delivery is still on the calendar.':c.kind==='callback'?'Your follow-up on '+c.title+' is still on '+ui.date(c.date)+'.':c.title+' is still in My Milestone.';
  const svg=d=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  const ICON={box:svg('<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>'),link:svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    shield:svg('<path d="M12 3 5 6v5c0 4.4 2.9 8.3 7 10 4.100-1.7 7-5.600 7-10V6z"/><path d="m9 12 2.200 2.200L15.500 10"/>'),swap:svg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
    flame:'<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="#e8833a" d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>'};
  function cardDeck(g,d){
    const cards=d.cards, n=cards.length;
    if(!n)return '<section class="cx-card fl-card fl-hero"><h2>'+ (g.roadmap.complete?'Your opening plan is complete':'No active tasks right now')+'</h2></section>';
    at=Math.max(0,Math.min(at,n-1));
    queueMicrotask(restoreDeckPosition);
    const slides=cards.map((c,index)=>{
      const status=c.pick?'Your pick':'Recommended';
      const canEdit=n>1 || g.today.choices.some(option=>ready(g,option) && identity(option)!==identity(c));
      const swap=ui.host.canWrite() && canEdit?'<button type="button" class="tc-swap" data-cx="todaySwap" data-id="'+c.slot+'">'+ICON.swap+' Edit Today</button>':'';
      const done=flash?'<p class="tc-done" role="status"><span aria-hidden="true">✓</span> '+esc(flash.label)+' <button type="button" data-cx="todayUndo">Undo</button>'+(flash.away?' <small>'+esc(awayText(flash.away))+'</small>':'')+'</p>':'';
      return '<article class="tc-card fl-card fl-hero"'+(index===at?'':' inert aria-hidden="true"')+' data-ref="'+esc(c.ref)+'" data-slot="'+c.slot+'">'+
        '<header>'+(n>1?'<span class="tc-pos">'+(index+1)+' of '+n+'</span><span class="tc-dots">'+cards.map((x,i)=>'<button type="button" data-slide-to="'+i+'" aria-label="Card '+(i+1)+' of '+n+'" aria-pressed="'+(x.slot===c.slot)+'"><i></i></button>').join('')+'</span>':'')+(status?'<span class="tc-status'+(c.pick?' is-pick':'')+'">'+esc(status)+'</span>':'')+swap+'</header>'+
        '<div class="tc-body"><div class="tc-text"><h2>'+esc(titleOf(c))+'</h2><p>'+esc([subOf(c,g),!c.pick && c.status!=='recommended'?statusOf(c):''].filter(Boolean).join(' · '))+'</p></div>'+photoOf(c)+'</div>'+
        '<div class="tc-actions">'+actionsOf(c)+'</div>'+(c.kind==='callback'?'<details class="th-follow-options"><summary>More follow-up options</summary>'+ui.button('Followed up · Check back Monday','callbackNudge',c.key)+'<button type="button" class="wd-button" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button></details>':'')+done+emberNote(g,c)+'</article>';
    }).join('');
    return '<section class="tc-deck"'+(n>1?' tabindex="0" aria-label="Today’s tasks"':' aria-label="Today’s task"')+'>'+slides+'</section>';
  }
  const EMBER='<img src="/images/ember/thoughtful.webp" alt="">';
  const said=(text,date)=>String(text||'').replace('{date}',()=>ui.date(date));
  // Ember's one sentence is about the card she is looking at (the engine writes it: G.todayEmber).
  function emberNote(g,card){
    const line=card?ui.G.todayEmber(g,card):null;
    const text=(line && said(line.text,line.date)) || g.candleFocus.text || '';
    if(!text)return '';
    const label=card?.kind==='task'?'Why this task?':'Ember’s note';
    return '<details class="tc-ember-note fl-band"><summary>'+EMBER+esc(label)+'</summary><p>'+esc(text)+'</p></details>';
  }
  /* The three rows under the card. The engine gives each line (guide.today.shortcuts); each opens its place in one tap. */
  const row=(action,icon,title,text,tone)=>'<button type="button" class="tc-row'+(tone?' '+tone:'')+'" data-cx="'+action+'"><span class="tc-icon fl-medallion'+(tone==='tc-safety'?' fl-sage':'')+'">'+ICON[icon]+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(text)+'</small></span><span aria-hidden="true">›</span></button>';
  function belowCards(g){
    const s=g.today.shortcuts, inv=ui.host.inventory?ui.host.inventory():{count:0};
    const stock=s.inventory.text||(inv.count?inv.count+' '+(inv.count===1?'item':'items')+' in your practice':'What you have and what is on its way');
    return '<nav class="tc-rows fl-card fl-bento" aria-label="Shortcuts">'+row('todayInventory','box','Opening essentials',stock,'tc-inventory')+
      row('todaySuppliers','link','My suppliers',s.suppliers.text||'The brands you choose appear here')+
      row('todaySafety','shield','Service Safety',g.safety.binder.locked?'Price a treatment in My Menu to see your safety rules':g.safety.binder.checked+' of '+g.safety.binder.rules.length+' checked today','tc-safety')+'</nav>';
  }
  /* The week, slim, above the five tabs. View week lists what is dated or planned for these seven days. */
  const short=d=>ui.host.fmt(d,'short');
  function weekRow(g){
    const agenda=ui.G.todayAgenda(g,g.desk.weekOf,g.desk.weekEnd);
    const days=agenda.days.map((d,n)=>'<button type="button" data-cx="todayDay" data-id="'+d.date+'" class="'+(d.today?'current ':'')+(d.date===g.openingDate?'is-launch':'')+'" aria-label="'+esc(longDay(d.date)+(d.items.length?', '+d.items.length+' scheduled':''))+'">'+
      ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][n]+'<b>'+Number(d.date.slice(-2))+'</b>'+(d.items.length?'<i aria-hidden="true"></i>':'')+'</button>').join('');
    return '<section class="th-calendar"><header><span>'+esc(short(g.desk.weekOf)+' – '+short(g.desk.weekEnd))+'</span><button type="button" data-cx="todayWeek">View week <span aria-hidden="true">›</span></button></header>'+
      '<div class="fu-week fl-card" role="group" aria-label="This week">'+days+'</div></section>';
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
      '<div class="tc-actions">'+ui.button(go+' →','homeChapter',c.id,'primary')+(launch?ui.button('Focus here','focusHere',id):'')+(launch && c.next?'<button class="cx-button" data-act="week-item" data-v="'+esc(c.next.id)+'">Open task</button>':'')+ui.button('My Decision Log','decisionLog')+'</div></article>';
  }
  function journey(g){
    // Build 156: under two weeks the countdown is in days ("3 days to go", never "1 week to go").
    const daysLeft=g.feasibility?.daysLeft, j=g.homeJourney;
    const weeks=!g.openingDate||g.weeksToOpening==null?'':daysLeft!=null&&daysLeft<14?(daysLeft<=0?'Launch day':daysLeft+(daysLeft===1?' day to go':' days to go')):g.weeksToOpening+(g.weeksToOpening===1?' week to go':' weeks to go');
    const stairs=staircase(g), next=ui.G.journeyChapter(g,j.suggested);
    const line=j.lit===7?'All seven candles are lit. Your Launch Blueprint is ready to preview.':j.lit+' of 7 candles lit.'+(next?' Next: '+next.title+'.':'');
    const fact=(label,value,more)=>'<span><small>'+esc(label)+'</small><b>'+esc(value)+'</b>'+(more?'<i>'+esc(more)+'</i>':'')+'</span>';
    return '<p class="th-ember-line">'+EMBER+'<span>'+esc(line)+'</span></p>'+
      '<div class="tj-facts">'+fact('Candles',j.lit+' of 7 lit')+fact('Readiness',j.readiness+'/100')+'<button type="button" data-cx="date" data-tone="'+esc(g.openingDate?g.pace.status:'none')+'">'+fact('Timing',g.openingDate?g.pace.text||'Set a date':'Set a date',weeks)+'</button></div>'+
      stairs+journeyDetail(g,ui.homeStairs.viewed||j.suggested||j.chapters[0].id)+blueprintStrip(g);
  }
  // The position is view state. Native scrolling never writes a task, date or choice.
  function moveDeck(rail,index){
    const card=rail.children[index];
    if(!card)return;
    rail.scrollLeft=card.offsetLeft-rail.firstElementChild.offsetLeft;
    selectSlide(rail,index);
  }
  function selectSlide(rail,index){
    const previous=rail.children[at];
    const moveFocus=previous && previous!==rail.children[index] && previous.contains(document.activeElement);
    if(moveFocus)rail.focus({preventScroll:true});
    at=index;
    Array.from(rail.children).forEach((card,i)=>{
      card.inert=i!==index;
      if(i===index)card.removeAttribute('aria-hidden');
      else card.setAttribute('aria-hidden','true');
    });
  }
  function restoreDeckPosition(){
    const rail=document.querySelector('.th-home[data-view=today] .tc-deck');
    if(rail)moveDeck(rail,at);
  }
  document.addEventListener('scroll',event=>{
    const rail=event.target;
    if(!rail.matches?.('.tc-deck'))return;
    const stride=rail.children[1]?.offsetLeft-rail.firstElementChild.offsetLeft;
    if(stride>0)selectSlide(rail,Math.min(rail.children.length-1,Math.max(0,Math.round(rail.scrollLeft/stride))));
  },true);
  document.addEventListener('click',event=>{
    const dot=event.target.closest?.('[data-slide-to]');
    if(dot)moveDeck(dot.closest('.tc-deck'),Number(dot.dataset.slideTo));
  });
  document.addEventListener('keydown',event=>{
    const rail=event.target.closest?.('.tc-deck');
    if(!rail || !['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const count=rail.children.length;
    moveDeck(rail,(at+(event.key==='ArrowRight'?1:-1)+count)%count);
  });
  function saveSlots(g,d,changes){
    const next={...d.saved,order:d.saved.order.slice(),picks:d.saved.picks.slice(),aside:d.saved.aside.slice()};
    for(const [slot,card] of changes){
      const prior=d.cards.find(c=>c.slot===slot);
      if(prior)next.aside.push(prior.ref);
      next.order[slot]=card.ref;
      next.picks[slot]=card.ref;
    }
    next.aside=[...new Set(next.aside)].filter(ref=>!next.order.includes(ref)).slice(-6);
    keepCards(next);
    const [slot,card]=changes.entries().next().value;
    const prior=d.cards.find(c=>c.slot===slot);
    const undo={on:g.asOf,before:d.saved,order:next.order,label:changes.size===1?(card.targetLabel||titleOf(card))+' added to Today':'Today updated',away:changes.size===1?prior?.ref:''};
    ui.host.keep('today:undo',JSON.stringify(undo));
  }
  ui.actions.todaySwap=slot=>{
    const g=ui.guide(), initial=deck(g);
    if(!ui.host.canWrite())return;
    let s=Number(slot), filter;
    const original=Array.from({length:g.today.size},(_,i)=>initial.cards.find(c=>c.slot===i));
    const draft=original.slice();
    const sheet=ui.sheet('Edit Today','<div class="le-editor"></div>',true);
    const region=sheet.querySelector('.le-editor');
    const choices=g.today.choices.filter(c=>ready(g,c));
    const changed=()=>draft.map((c,i)=>c?.ref!==original[i]?.ref?i:-1).filter(i=>i>=0);
    function draw(){
      const active=draft[s], current=original[s];
      const filters={all:'Recommended',...chapters};
      const shown=filter==='all'?choices.filter(c=>g.today.queue.some(q=>identity(q)===identity(c))):choices.filter(c=>c.chapter===filter);
      const slotTabs=draft.map((c,i)=>'<button type="button" data-edit-slot="'+i+'" aria-pressed="'+(i===s)+'">'+(i+1)+' · '+esc(chapters[c?.chapter]||'Empty')+'</button>').join('');
      const filterTabs=Object.entries(filters).map(([id,label])=>'<button type="button" data-edit-filter="'+id+'" aria-pressed="'+(id===filter)+'">'+label+'</button>').join('');
      const options=shown.map(c=>{
        const other=draft.findIndex((x,i)=>x && i!==s && identity(x)===identity(c));
        const name=[titleOf(c),c.targetLabel].filter(Boolean).join(' · ');
        return '<button type="button" class="le-option" data-pick="'+esc(c.ref)+'" aria-pressed="'+(active?.ref===c.ref)+'"'+(other>=0?' disabled':'')+'><span>'+esc(name)+'</span><small>'+esc(other>=0?ui.todayLabel(g,other):c.id==='step:space-included'?'Updates Inventory and Money':c.chapterLabel)+'</small></button>';
      }).join('');
      region.innerHTML=(draft.length>1?'<div class="le-slots" role="group" aria-label="Today slots">'+slotTabs+'</div>':'')+'<p class="le-current">'+(draft.length>1?'Card '+(s+1)+' now':'On Today now')+': <strong>'+esc(current?titleOf(current):'Empty')+'</strong></p><div data-category-filter class="le-filters" role="group" aria-label="Milestones">'+filterTabs+'</div><div class="le-options">'+(options||'<p>No ready tasks in this milestone.</p>')+'</div><footer><button type="button" class="cx-button primary wide" data-save-today'+(changed().length?'':' disabled')+'>Save Today</button></footer>';
    }
    function selectSlot(i){s=i;filter=chapters[draft[i]?.chapter]?draft[i].chapter:'all';draw();}
    selectSlot(s);
    region.onclick=e=>{
      const b=e.target.closest('button');if(!b || b.disabled)return;
      if(b.hasAttribute('data-edit-slot')){selectSlot(Number(b.dataset.editSlot));region.querySelector('[data-edit-slot="'+s+'"]').focus();return;}
      if(b.hasAttribute('data-edit-filter')){filter=b.dataset.editFilter;draw();region.querySelector('[data-edit-filter="'+filter+'"]').focus({preventScroll:true});return;}
      if(b.hasAttribute('data-pick')){draft[s]=choices.find(c=>c.ref===b.dataset.pick);draw();region.querySelector('[data-pick][aria-pressed=true]')?.focus();return;}
      if(!b.hasAttribute('data-save-today') || !ui.host.canWrite())return;
      const now=ui.guide(), before=deck(now), changes=new Map();
      for(const i of changed()){
        const c=ui.G.todayCard(now,draft[i].ref);
        if(!c || !ready(now,c) || original[i]?.ref!==before.cards.find(x=>x.slot===i)?.ref){ui.host.toast('Your plan changed. Reopen Edit Today.');return;}
        changes.set(i,c);
      }
      const keys=original.map((_,i)=>changes.get(i)||before.cards.find(x=>x.slot===i)).filter(Boolean).map(identity);
      if(new Set(keys).size!==keys.length){ui.host.toast('A task is already on Today. Reopen Edit Today.');return;}
      saveSlots(now,before,changes);
      ui.host.closeThen(sheet,ui.host.refresh);
    };
  };
  ui.actions.todayUndo=()=>{
    const g=ui.guide();
    if(!ui.host.canWrite() || !flash)return;
    if(flash.on===g.asOf && JSON.stringify(deck(g).saved.order)===JSON.stringify(flash.order))keepCards(flash.before);
    ui.host.keep('today:undo',null);
    flash=null;
    ui.host.refresh();
  };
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
    const card=ui.G.todayCard(g,ref);
    const on=deck(g).cards.find(c=>identity(c)===identity(card));
    if(!on && !ready(g,card))return '';
    return on?'<button type="button" class="wd-button" disabled>'+ui.todayLabel(g,on.slot)+'</button>':'<button type="button" class="wd-button" data-cx="todayAdd" data-id="'+esc(ref)+'">Add to Today</button>';
  };
  ui.actions.todayAdd=ref=>{
    const g=ui.guide(), d=deck(g), c=ui.G.todayCard(g,ref);
    if(!c||!ui.host.canWrite()||!ready(g,c)||d.cards.some(x=>identity(x)===identity(c)))return;
    const done=slot=>{const label=(c.targetLabel||c.title);ui.host.toast?.(label+' is on Today'+(g.today.size>1?', card '+(slot+1):'')+'.');ui.host.refresh();};
    if(g.today.size===1 || d.cards.length<g.today.size){const slot=g.today.size===1?0:d.saved.order.findIndex(r=>!r);saveSlots(g,d,new Map([[slot,c]]));return done(slot);}
    const sheet=ui.sheet('Add to Today','<p class="tc-sub">Replace which card?</p><div class="tc-options">'+d.cards.map(x=>
      '<button type="button" class="tc-option" data-slot="'+x.slot+'">'+photoOf(x)+'<span><strong>'+esc((x.slot+1)+'. '+titleOf(x))+'</strong><small>'+esc([x.chapterLabel,x.targetLabel].filter(Boolean).join(' · '))+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>');
    sheet.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
      if(sheet._picked)return;sheet._picked=true;
      const slot=Number(b.dataset.slot), fresh=ui.guide(), current=deck(fresh), choice=ui.G.todayCard(fresh,ref);
      if(!ui.host.canWrite() || !choice || !ready(fresh,choice) || current.cards.some(x=>identity(x)===identity(choice)) || current.saved.order[slot]!==d.saved.order[slot]){ui.host.closeThen(sheet,ui.host.refresh);return;}
      saveSlots(fresh,current,new Map([[slot,choice]]));
      ui.host.closeThen(sheet,()=>done(slot));
    });
  };
  function weekSections(g,d){
    const waiting=g.roadmap.callbacks.map(f=>({id:f.id,text:(f.subject||f.title)+' · Follow up '+ui.date(f.date)}));
    for(const item of g.roadmap.items.filter(i=>i.state==='waiting' && !waiting.some(w=>w.id===i.id)))waiting.push({id:item.id,text:item.title+' · '+(item.wait?.label||'Awaiting a response')});
    for(const item of g.today.deliveries.coming||[]){
      if(!item.date || item.date>g.asOf)waiting.push({id:'',text:item.title+(item.date?' · Expected '+ui.date(item.date):' · Awaiting delivery')});
    }
    const section=(title,rows)=>rows.length?'<section class="le-week fl-card"><h3>'+title+'</h3>'+rows.map(x=>x.id?'<button type="button" data-act="week-item" data-v="'+esc(x.id)+'">'+esc(x.text)+'</button>':'<p>'+esc(x.text)+'</p>').join('')+'</section>':'';
    const week=g.roadmap.items.filter(i=>i.state==='open' && (i.week===g.desk.weekOf || (i.due>=g.desk.weekOf && i.due<=g.desk.weekEnd)) && !d.cards.some(c=>c.id===i.id));
    return section('Waiting',waiting)+section('Planned for this week',week.map(i=>({id:i.id,text:i.title+' · '+(i.due?shortDay(i.due):'Flexible this week')})));
  }
  ui.today = (g,greeting) => {
    const d=deck(g), j=g.homeJourney;
    let undo;
    try{undo=JSON.parse(ui.host.recall('today:undo')||'null');}catch{}
    flash=undo?.on===g.asOf && undo.before && JSON.stringify(undo.order)===JSON.stringify(d.saved.order)
      ? {...undo,away:undo.away?ui.G.todayCard(g,undo.away):null} : null;
    resumeDay();
    const tabs='<div class="th-periods'+(period==='today'?' fl-segments':'')+'" role="group" aria-label="Home">'+
      '<button type="button" data-cx="todayPeriod" data-id="today" aria-pressed="'+(period==='today')+'">Today</button>'+
      '<button type="button" data-cx="todayPeriod" data-id="journey" aria-pressed="'+(period==='journey')+'" aria-label="Candle Journey, '+j.lit+' of 7 candles lit">Journey <span class="th-lit">'+ICON.flame+j.lit+'/7</span></button></div>';
    // The final layout: greeting, two tabs, one task card with its Ember note, three rows, the week above the five tabs.
    // The candle staircase lives inside the Candle Journey tab.
    return '<div class="th-home" data-view="'+period+'">'+statusStrip(g,greeting,tabs)+
      (period==='journey'?'<div class="tj-journey" data-launch-journey>'+journey(g)+'</div>':(ui.launchOnboarding(g,true)||cardDeck(g,d))+weekSections(g,d)+belowCards(g)+weekRow(g))+installTip(g)+'</div>';
  };
})(window.MMConnected);

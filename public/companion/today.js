/* Today presents the current guide. The engine owns all four candle states, dates and recommended order. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  ui.profileMenu = g => {
    const name = ui.host.firstName().trim();
    const portrait = ui.host.isSample() ? '<img src="/images/sample-founder.webp" alt="">' :
      '<span aria-hidden="true">'+(name?esc(Array.from(name)[0].toLocaleUpperCase()):'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0116 0v2z"/></svg>')+'</span>';
    // Build 183: the Pro badge once Ember's tour is finished; Ember's tour again, and Start over, for her own plan.
    const pro=!!ui.tour?.pro(), own=!ui.host.isSample();
    return '<details class="th-profile'+(pro?' is-pro':'')+'"><summary aria-label="Profile menu'+(pro?', Pro':'')+'">'+portrait+(pro?'<b class="th-pro" aria-hidden="true">PRO</b>':'')+'</summary>'+
      '<div class="th-profile-list"><button data-cx="foundation">My Profile <small>'+g.foundation.answered+'/'+g.foundation.total+'</small></button>'+
      '<button data-cx="decisionLog">My Decision Log <small>PDF</small></button>'+
      // Build 242: one PDF. The Opening Plan PDF is retired into the Binder; this is the Binder's own export (suite-binder.js).
      '<button data-cx="binderPdf">My Opening Binder <small>PDF</small></button>'+
      // My Practice (opening guide, brand kit, documents, online copy) lost its only way in with Build 134 (Build 158).
      '<button data-cx="tab" data-id="practice">My Practice</button>'+
      // Build 185 (Lu: "so I can always go through the walkthrough"): always here on her own plan, even mid-tour (it starts again).
      (own && ui.tour ? '<button data-cx="tourReplay">Ember’s tour</button>' : '')+
      (own ? '<button data-cx="startOver" class="th-start-over">Start over</button>' : '')+'</div></details>';
  };
  ui.actions.tourReplay=()=>{ ui.tour?.replay(); ui.host.toast('Ember’s tour is on. Follow the gold ring.'); };
  ui.actions.startOver=()=>ui.host.confirmSheet({kicker:'Start over', title:'Start over from the beginning?',
    message:'This erases your plan so you can start fresh. Your name and your first answers stay. Ember will walk you through again.',
    acceptLabel:'Start over', cancelLabel:'Keep my plan'}, yes=>{ if(yes && ui.host.startOver()){ ui.tour?.replay(); ui.host.toast('You’re back at the start.'); } });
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
  /* Home has two tabs (the founder, December 8: "Today | My Road"). Today is for doing: one card, the week and My Suite
     (Build 165). My Road is for planning: the candle dial, Today's plan (up to three tasks) and every step of the candle she
     taps. Which tab she is on is the screen's, not her plan's. The internal id of My Road stays 'journey'. */
  let period='today';
  ui.todayTab=id=>{period=id==='journey'?'journey':'today'};
  ui.actions.todayPeriod=id=>{
    if(!['today','journey'].includes(id))return;
    period=id;ui.host.refresh();
    window.scrollTo?.(0,0);
    document.querySelector('[data-cx=todayPeriod][aria-pressed=true]')?.focus({preventScroll:true});
  };
  // My Road has no greeting or date line (Build 165). Build 180 (Lu, December 9: "behind should be a bit behind nice warm
  // colors, on today not on the card"): when her work runs behind her date, a warm "A bit behind" sits beside the launch
  // date here, and opens the date sheet. The candle card on My Road is only candles.
  const behind = g => g.openingDate && g.homeJourney.lit !== 7 && g.pace?.status === 'behind';
  function statusStrip(g, greeting, tabs, road) {
    const name = ui.host.firstName().trim();
    const date=new Date(g.asOf+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    const mast='<div class="th-mast"><a class="th-brand" href="/" aria-label="Medspa Milestone home"><span class="th-brand-mark" aria-hidden="true"></span></a>'+tabs+'<div class="th-tools">'+(ui.searchButton?ui.searchButton():'')+ui.profileMenu(g)+'</div></div>';
    if(road)return '<header class="th-strip is-road">'+mast+'<h1 class="rd-sr">My Road</h1></header>';
    if (ui.foundation00 && !ui.foundation00.isLit() && !g.vision.saved && !window.MMDemo)
      return '<header class="th-strip foundation-welcome">'+mast+'<h1>Welcome'+(name?', '+esc(name):'')+'.</h1><p>Let’s plan your opening together, one step at a time.</p></header>';
    return '<header class="th-strip">'+mast+
      '<h1>'+esc(greeting)+(name?', '+esc(name):'')+'</h1><div class="th-date-line"><time datetime="'+esc(g.asOf)+'">'+esc(date)+'</time><span aria-hidden="true">•</span><button type="button" class="th-launch-date" data-cx="date">'+(g.openingDate?'Launch '+esc(ui.host.fmt(g.openingDate,'short')):'Set launch date')+'</button>'+(behind(g)?'<button type="button" class="th-behind" data-cx="date" aria-label="'+esc('A bit behind your launch date. '+(g.pace.text||''))+'">A bit behind <span aria-hidden="true">›</span></button>':'')+'</div></header>';
  }
  const staircase = g => ui.homeStairs(g, ui.host.recall('home:view')||'');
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

  /* Today's plan (Build 161, the founder's Today | My Road brief, December 8). She lines up to three tasks on My Road;
     the first is the card on Today, the next ones wait their turn. The engine ranks every card (G.todayCards in
     engine/parts/today.js); this only remembers which tasks she lined up, on this device ('today:cards'), never in her
     plan. The task, its follow-ups, the purchase and its date, Money and readiness stay as they are.
       { picks: [ref, ref, ref], auto: true once a task she lined up is done, on: today, aside: [refs she skipped today] }
     The card on Today is, in order: her first pick ("Your pick"); something with a date that cannot wait (a timing
     risk, a follow-up that is due, a delivery that is here); once she has finished a pick and lined up nothing else,
     Ember's next step as a preview ("Auto-suggested · Preview"); else three ways to start, one per launch chapter. */
  const CARDS='today:cards', TRAY=3;
  let replacing='';
  const savedCards=()=>{try{const v=JSON.parse(ui.host.recall(CARDS)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}};
  const keepCards=v=>ui.host.keep(CARDS,JSON.stringify(v));
  const identity=c=>c.kind==='task'?'task:'+c.id:c.ref;
  const itemOf=(g,c)=>c&&c.kind==='task'?ui.G.milestoneItem(g,c.id):null;
  // A task she can start: open, with nothing it waits on, or one she planned for this week (Ember's queue keeps those).
  function ready(g,c){
    if(c.kind!=='task')return true;
    const item=itemOf(g,c);
    if(!item || item.state!=='open')return false;
    return !item.waitsOn?.length || g.today.queue.some(q=>q.kind==='task' && q.id===c.id);
  }
  // A task asked of a suite has one card per suite; a plain ref finds the first.
  function resolve(g,ref){
    if(!ref)return null;
    return ui.G.todayCard(g,ref) || (/^task:[^@]+$/.test(ref)?g.today.choices.find(c=>c.ref.indexOf(ref+'@')===0)||null:null);
  }
  function tray(g){
    const saved=savedCards(), seen=new Set(), picks=[];
    let auto=saved.auto===true;
    for(const ref of (Array.isArray(saved.picks)?saved.picks:[]).filter(r=>typeof r==='string'&&r)){
      const c=resolve(g,ref), item=c?itemOf(g,c):ui.G.milestoneItem(g,ref.replace(/^task:/,'').replace(/@[^@]*$/,''));
      // Done or waiting on someone: she did her part, so Ember's next task can show. (A finished task leaves Ember's
      // lists, so it is read from her plan.)
      if(item && (item.done || item.state==='waiting')){ auto=true; continue; }
      if(!c || !item || item.state!=='open')continue;
      if(seen.has(identity(c)) || picks.length>=TRAY)continue;
      seen.add(identity(c)); picks.push(c);
    }
    const aside=saved.on===g.asOf&&Array.isArray(saved.aside)?saved.aside.slice(-6):[];
    const model={on:g.asOf,picks:picks.map(c=>c.ref),aside,auto};
    if(JSON.stringify(model)!==JSON.stringify({on:saved.on,picks:saved.picks,aside:saved.aside,auto:saved.auto}))keepCards(model);
    return {picks,model};
  }
  function savePicks(g,refs,more={}){
    const t=tray(g);
    keepCards({...t.model,...more,picks:refs.filter(Boolean).slice(0,TRAY)});
  }
  // Ember's order (the engine's queue), with a Space & Room task asked of suites shown on its first suite.
  const emberOrder=g=>g.today.queue.map(c=>c.kind==='task'&&g.today.choices.find(x=>x.ref.indexOf(c.ref+'@')===0)||c).concat(g.today.choices);
  /* Build 237 (Lu, December 12: "the engine should make recommendation aligned with my journey"). Her road's Up next is
     the engine's one next step (g.homeJourney.next, the step My Road marks "Up next"). Today follows it: a step she put
     on this week leads (her own plan), then that step, then the rest of its candle, then Ember's order. */
  const roadStep=g=>{const n=g.homeJourney.next;return n&&n.kind==='launch'?n:{step:'',chapter:''};};
  function roadFirst(g,pool){
    const n=roadStep(g), score=c=>c.status==='this-week'?0:c.id===n.step?1:c.chapter===n.chapter?2:3;
    return pool.filter(c=>dateOf(g,c)<=g.asOf).map((c,i)=>[c,i]).sort((a,b)=>score(a[0])-score(b[0])||a[1]-b[1]).map(x=>x[0]);
  }
  // Ember's next task: what she put on this week, then her road's Up next and its candle; one she skipped today comes last.
  function autoNext(g,t){
    const used=new Set(t.picks.map(identity)), seen=new Set(), pool=[];
    for(const c of emberOrder(g)){
      if(c.kind!=='task' || dateOf(g,c)>g.asOf || !ready(g,c) || used.has(identity(c)) || seen.has(identity(c)))continue;
      seen.add(identity(c)); pool.push(c);
    }
    const aside=t.model.aside, order=roadFirst(g,pool);
    return order.find(c=>!aside.includes(c.ref)) || order[0] || null;
  }
  // Three ways to start: the first ready task in each launch candle, beginning with the candle her road is on (Build
  // 237), so the first row is the step My Road marks "Up next". A step she planned for this week comes first in its candle.
  function starters(g){
    const out=[], seen=new Set(), pool=roadFirst(g,emberOrder(g).filter(c=>c.kind==='task' && ready(g,c)));
    const take=c=>{out.push(c);seen.add(identity(c));};
    const all=['business','space','vendors','digital'], at=Math.max(0,all.indexOf(roadStep(g).chapter));
    for(const chapter of all.slice(at).concat(all.slice(0,at))){
      if(out.length===TRAY)break;
      const c=pool.find(x=>x.chapter===chapter && !seen.has(identity(x)));
      if(c)take(c);
    }
    for(const c of pool){ if(out.length>=TRAY)break; if(!seen.has(identity(c)))take(c); }
    return out;
  }
  ui.todaySlot=(g,id)=>{const i=tray(g).picks.findIndex(c=>c.id===id);return i<0?undefined:i};
  ui.todayLabel=(g,slot)=>'On Today · #'+(slot+1);

  const STATUS={due:'Due today',timing:'Timing check','expected-today':'Expected today','follow-up':'Follow up',overdue:'Overdue','this-week':'This week',waiting:'Waiting',recommended:'Ember’s pick'};
  const statusOf=c=>c.status==='expected-late'?'Expected '+ui.host.fmt(c.date,'short'):STATUS[c.status]||'';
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

  const svg=d=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  const ICON={box:svg('<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>'),link:svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    shield:svg('<path d="M12 3 5 6v5c0 4.4 2.9 8.3 7 10 4.100-1.7 7-5.600 7-10V6z"/><path d="m9 12 2.200 2.200L15.500 10"/>'),swap:svg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
    flame:'<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="#e8833a" d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>'};
  // The chapter's own icon from the candle road (the same drawings as My Road).
  const ROAD_ICON={business:'business',space:'space',vendors:'suppliers',digital:'digital'};
  const chapterIcon=chapter=>{const d=window.MMCompanionRoad?.icons?.[ROAD_ICON[chapter]];return d?'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">'+d+'</svg>':ICON.box;};
  const editLink=label=>ui.host.canWrite()?'<button type="button" class="tc-swap" data-cx="todayEdit">'+ICON.swap+' '+label+'</button>':'';
  const deckOf=(article,label)=>'<section class="tc-deck" aria-label="'+esc(label)+'">'+article+'</section>';

  function pickCard(g,t){
    const c=t.picks[0], n=t.picks.length, next=t.picks[1];
    const article='<article class="tc-card fl-card fl-hero" data-ref="'+esc(c.ref)+'" data-state="pick">'+
      '<header><span class="tc-status is-pick">Your pick</span>'+(n>1?'<span class="tc-pos">1 of '+n+'</span>':'')+editLink('Edit Today')+'</header>'+
      '<div class="tc-body"><div class="tc-text"><h2>'+esc(titleOf(c))+'</h2><p>'+esc(subOf(c,g))+'</p></div>'+photoOf(c)+'</div>'+
      '<div class="tc-actions">'+actionsOf(c)+'</div>'+planLink(g,c,true)+emberNote(g,c)+'</article>';
    const nextUp=next?'<p class="tc-next"><span><b>Next up:</b> '+esc(titleOf(next))+'</span><button type="button" data-cx="todayEdit">View queue</button></p>':'';
    return deckOf(article,'Today’s task')+alsoToday(g)+nextUp;
  }
  /* Her pick leads, but something dated today (a delivery, a follow-up, an item to receive) is not hidden behind it
     (audit, December 9): one line under the card opens today's sheet, where each has its own action. */
  function alsoToday(g){
    const due=g.today.queue.filter(c=>['delivery','callback','openingInventory'].includes(c.kind));
    if(!due.length)return '';
    const more=due.length>1?' and '+(due.length-1)+' more':'';
    return '<p class="tc-also"><span><b>Also today:</b> '+esc(rowTitle(due[0])+more)+'</span><button type="button" data-cx="todayDay" data-id="'+esc(g.asOf)+'">View today</button></p>';
  }
  function urgentCard(g,c){
    const status=statusOf(c);
    return deckOf('<article class="tc-card fl-card fl-hero" data-ref="'+esc(c.ref)+'" data-state="due">'+
      '<header>'+(status?'<span class="tc-status">'+esc(status)+'</span>':'')+editLink('Edit Today')+'</header>'+
      '<div class="tc-body"><div class="tc-text"><h2>'+esc(titleOf(c))+'</h2><p>'+esc(subOf(c,g))+'</p></div>'+photoOf(c)+'</div>'+
      '<div class="tc-actions">'+actionsOf(c)+'</div>'+planLink(g,c,true)+(c.kind==='callback'?'<details class="th-follow-options"><summary>More follow-up options</summary>'+ui.button('Followed up · Check back Monday','callbackNudge',c.key)+'<button type="button" class="wd-button" data-act="week-item" data-v="'+esc(c.id)+'">Open task</button></details>':'')+emberNote(g,c)+'</article>','Today’s task');
  }
  function previewCard(g,c){
    const line=ui.G.todayEmber(g,c), hint=line?said(line.text,line.date):'';
    const write=ui.host.canWrite();
    return deckOf('<article class="tc-card fl-card tc-preview" data-ref="'+esc(c.ref)+'" data-state="preview">'+
      '<header><span class="tc-status is-preview">Auto-suggested · Preview</span>'+editLink('Pick on My Road')+'</header>'+
      '<div class="tc-body"><div class="tc-text"><h2>'+esc(titleOf(c))+'</h2><p>'+esc(subOf(c,g))+'</p>'+(hint?'<p class="tc-hint">'+esc(hint)+'</p>':'')+'</div>'+photoOf(c)+'</div>'+
      (write?'<div class="tc-actions">'+ui.button('Start this task','todayStart',c.ref,'primary fl-primary')+'<button type="button" class="tc-skip" data-cx="todaySkip" data-id="'+esc(c.ref)+'">Skip to another</button></div>':'')+'</article>','Today’s task');
  }
  function startersCard(g,list){
    const write=ui.host.canWrite(), up=roadStep(g).step;
    const rows=list.map(c=>'<li><button type="button" class="tc-starter" data-cx="todayStart" data-id="'+esc(c.ref)+'"'+(write?'':' disabled')+'>'+
      '<span class="tc-starter-icon is-'+esc(c.chapter)+'">'+chapterIcon(c.chapter)+'</span><span class="tc-starter-text"><strong>'+esc(titleOf(c))+'</strong><small>'+(c.id===up?'<span class="mr-next">Up next</span> ':'')+esc(subOf(c,g))+'</small></span><span class="tc-start-chip" aria-hidden="true">Start</span></button></li>').join('');
    return deckOf('<article class="tc-card fl-card fl-hero tc-starters" data-state="start">'+
      '<header class="tc-starters-head"><h2>Where would you like to start?</h2><p>Pick one small win for today, or plan on My Road.</p></header>'+
      '<ul class="tc-starter-list">'+rows+'</ul>'+
      '<button type="button" class="tc-road-link" data-cx="todayEdit">Or pick on My Road <span aria-hidden="true">→</span></button></article>','Ways to start');
  }
  /* Her road's Up next while Services, My Menu or Money is the candle she is on (Build 237): the engine's own words
     and button for that candle, the same ones My Road shows. One card, one action. */
  const ROAD_PHOTO={services:'vision-candle.webp',menu:'industry/treatments/signature-facial.webp',money:'purchasing.jpg'};
  function roadCard(g,n){
    return deckOf('<article class="tc-card fl-card fl-hero tc-road-next" data-state="road" data-chapter="'+esc(n.chapter)+'">'+
      '<header><span class="tc-status is-road">'+esc('Up next · '+n.n+' '+n.label)+'</span>'+editLink('Pick on My Road')+'</header>'+
      '<div class="tc-body"><div class="tc-text"><h2>'+esc(n.title)+'</h2>'+(n.text?'<p>'+esc(n.text)+'</p>':'')+'</div><img class="tc-photo" src="/images/'+(ROAD_PHOTO[n.chapter]||'hero.jpg')+'" alt=""></div>'+
      '<div class="tc-actions">'+ui.button(n.cta||'Open '+n.label,'homeChapter',n.chapter,'primary fl-primary')+'</div></article>','Up next on your road');
  }
  const dueTask=g=>g.today.dated.find(c=>c.kind==='task'&&c.date<=g.asOf&&itemOf(g,c)?.state==='open');
  const nextDue=g=>g.today.queue.find(c=>c.kind!=='task') || dueTask(g);
  const isFocus=(g,t,c)=>t.picks.some(p=>p.id===c.id)||(!t.picks.length&&nextDue(g)?.kind==='task'&&nextDue(g).id===c.id);
  function todayCard(g,t){
    if(t.picks.length)return pickCard(g,t);
    const due=nextDue(g);
    if(due)return urgentCard(g,due);
    // Build 284: a lit chapter that needs her once more (Money, when her plan went over her budget after her review).
    const need=g.homeJourney.attention;
    if(need&&need.chapter)return roadCard(g,need);
    const up=g.homeJourney.next;
    if(up&&up.kind==='plan'&&up.chapter)return roadCard(g,up);
    if(t.model.auto){const next=autoNext(g,t);if(next)return previewCard(g,next);}
    const list=starters(g);
    if(list.length)return startersCard(g,list);
    const done=g.roadmap.complete;
    return deckOf('<article class="tc-card fl-card fl-hero tc-clear" data-state="clear"><header><span class="tc-status is-done">'+(done?'All caught up ✓':'Waiting on others')+'</span></header>'+
      '<div class="tc-text"><h2>'+(done?'Every step is complete':'Nothing to start right now')+'</h2><p>'+(done?'Your opening plan is complete.':'Your open steps are waiting on someone. My Road shows what is next.')+'</p></div>'+
      (done?'':'<button type="button" class="tc-road-link" data-cx="todayEdit">See My Road <span aria-hidden="true">→</span></button>')+'</article>','Today’s task');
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
  const short=d=>ui.host.fmt(d,'short');
  /* Build 238: the week strip and the My Suite card left Today for the four workspace cards (workspace.js). The week
     is My Calendar now: the same sheet, opened from its card.
     The day sheet (the founder's addendum, December 7). A date opens that day; View week opens the same sheet with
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
    return '<li class="td-row" data-ref="'+esc(c.ref)+'">'+photoOf(c)+'<span><strong>'+esc(rowTitle(c))+'</strong><small>'+esc(c.status==='focus'?'On Today · No due date':rowSub(c,g))+'</small>'+planLink(g,c,false)+'</span>'+
      (a?'<button type="button" class="cx-button'+(c.kind==='task'?'':' primary')+'" data-day-act="'+a[0]+'" data-key="'+esc(c.key||c.need||c.id)+'" data-target="'+esc(c.target||'')+'">'+a[1]+'</button>':'')+'</li>';
  };
  /* Planning a day uses the existing due date. Picking a task is a device-only focus,
     so never silently overwrite a date when she adds, removes or swaps a pick. */
  const dayIcon=svg('<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18M8 15h3"/>');
  const dateOf=(g,c)=>itemOf(g,c)?.due||'';
  function planLink(g,c,full){
    if(!writable()||c.kind!=='task'||itemOf(g,c)?.state!=='open'||!resolve(g,c.ref))return '';
    const due=dateOf(g,c), label=due?'Due '+shortDay(due):full?'Plan this task':'Set date';
    return '<button class="pt-link" type="button" data-cx="planDay" data-id="'+esc(c.ref)+'" aria-label="'+esc(label+' · '+c.title)+'">'+dayIcon+esc(label)+'</button>';
  }
  // A local pick without a due date appears once, under today. No private notes
  // or additional plan fields. A real due date always wins over the local pick.
  ui.focusAgenda=(g,from,to)=>{
    const agenda=ui.G.todayAgenda(g,from,to), d=agenda.days.find(day=>day.today);
    if(!d)return agenda;
    const picks=tray(g).picks.filter(c=>!dateOf(g,c)&&!d.items.some(i=>i.kind==='task'&&i.id===c.id));
    if(!picks.length)return agenda;
    d.items=[...picks.map(c=>({...c,status:'focus',date:g.asOf})),...d.items];
    agenda.flexible=agenda.flexible.filter(i=>!picks.some(c=>c.id===i.id));
    agenda.count=agenda.days.reduce((n,x)=>n+x.items.length,0)+agenda.flexible.length;
    return agenda;
  };
  ui.actions.planDay=ref=>{
    const g=ui.guide(), c=resolve(g,ref);
    if(!writable()||!c||c.kind!=='task'||itemOf(g,c)?.state!=='open')return;
    const due=dateOf(g,c), active=isFocus(g,tray(g),c), base=due>g.asOf?due:g.asOf;
    const presets=[['Today',g.asOf],['Tomorrow',ui.G.addDays(g.asOf,1)],['+1 week',ui.G.addDays(base,7)]];
    const s=ui.sheet('Plan this task','<form class="pt-form">'+
      '<div class="pt-about">'+photoOf(c)+'<div><small>'+esc(c.chapterLabel)+'</small><strong>'+esc(titleOf(c))+'</strong></div></div>'+
      '<div class="pt-dates">'+presets.map(([label,date])=>'<button type="button" data-day-pick="'+date+'">'+label+'</button>').join('')+'</div>'+
      '<label>Due date<input name="due" type="date" min="'+g.asOf+'" value="'+base+'" required></label>'+
      '<p role="status"></p><button class="cx-button primary wide" type="submit">Save date</button>'+
      '<div class="pt-foot">'+(active?'<button type="button" data-swap>Replace on Today</button>':'')+
      (due?'<button type="button" data-clear>'+(active?'Clear date &amp; focus':'Remove date')+'</button>':active?'<button type="button" data-clear>Take off Today</button>':'')+'</div></form>','compact');
    const form=s.querySelector('.pt-form'), input=form.elements.due, hint=form.querySelector('p'), submit=form.querySelector('[type=submit]');
    const update=()=>{
      const day=input.value;
      form.querySelectorAll('[data-day-pick]').forEach(b=>b.setAttribute('aria-pressed',String(day===b.dataset.dayPick)));
      hint.textContent=day&&ui.G.isDate(day)&&day>=g.asOf?
        (day>g.asOf&&active?'Leaves Today and moves to ':'In My Calendar on ')+shortDay(day)+'.':'Choose today or a later date.';
      submit.textContent=due&&due!==day?'Move task':'Save date';
    };
    input.oninput=update;update();
    form.querySelectorAll('[data-day-pick]').forEach(b=>b.onclick=()=>{input.value=b.dataset.dayPick;update();});
    function apply(day){
      const now=ui.guide(), card=resolve(now,ref);
      if(s._leaving||!writable()||!card||itemOf(now,card)?.state!=='open'||dateOf(now,card)!==due||now.asOf!==g.asOf){
        hint.textContent='Your plan changed. Reopen this task to see its date.';return;
      }
      if(day&&(!ui.G.isDate(day)||day<now.asOf))return;
      const before=tray(now).picks, keep=before.filter(p=>p.id!==card.id);
      if(day!==due){
        const fresh=ui.host.change(p=>ui.G.dateStep(p,ui.K,c.id,day));
        if(dateOf(fresh,c)!==day){hint.textContent='Date could not be saved. Try again.';return;}
      }
      if(!day||day>now.asOf)savePicks(ui.guide(),keep.map(p=>p.ref));
      else if(!active&&before.length<TRAY&&ready(ui.guide(),card))savePicks(ui.guide(),[card.ref,...keep.map(p=>p.ref)]);
      s._leaving=true;
      ui.host.closeThen(s,()=>{
        settle();
        ui.host.toast?.(day?'My Calendar · '+shortDay(day):'Still on My Road'+(itemOf(ui.guide(),card)?.week?' · Week kept':''));
      });
    }
    form.onsubmit=e=>{e.preventDefault();apply(input.value);};
    const clear=form.querySelector('[data-clear]');
    if(clear)clear.onclick=()=>apply('');
    const swap=form.querySelector('[data-swap]');
    if(swap)swap.onclick=()=>ui.host.closeThen(s,()=>replaceFocus(ref));
  };
  function replaceFocus(ref){
    const g=ui.guide(), c=resolve(g,ref), t=tray(g);
    if(!c||!writable()||!isFocus(g,t,c))return;
    const seen=new Set(t.picks.map(identity));seen.add(identity(c));
    const list=roadFirst(g,emberOrder(g).filter(x=>{
      if(x.kind!=='task'||!ready(g,x)||seen.has(identity(x))||dateOf(g,x)>g.asOf)return false;
      seen.add(identity(x));return true;
    })).slice(0,3);
    const s=ui.sheet('Replace on Today','<div class="pt-swap"><p>Choose one task to focus on. Your current task stays on My Road.'+(dateOf(g,c)?' Its due date stays in My Calendar.':'')+'</p>'+
      (list.length?'<div class="tc-options">'+list.map((x,i)=>'<button type="button" class="tc-option" data-choice="'+i+'">'+photoOf(x)+'<span><strong>'+esc(titleOf(x))+'</strong><small>'+esc(subOf(x,g))+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>':'<p>No other tasks are ready yet.</p>')+
      '<button type="button" class="cx-button wide" data-act="close">Keep my task</button></div>','compact');
    s.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
      const now=ui.guide(), current=tray(now), picks=current.picks, i=picks.findIndex(x=>x.id===c.id), x=resolve(now,list[Number(b.dataset.choice)].ref);
      if(s._leaving||!writable()||!isFocus(now,current,c)||!x||!ready(now,x)||dateOf(now,x)>now.asOf||picks.some(p=>p.id===x.id))return;
      s._leaving=true;
      savePicks(now,i<0?[x.ref]:picks.map((p,j)=>j===i?x.ref:p.ref));
      ui.host.closeThen(s,()=>{settle();ui.host.toast?.('Today updated');});
    });
  }

  function dayBody(g,view){
    const week=view.mode==='week', from=week?(view.from||g.desk.weekOf):view.date, agenda=ui.focusAgenda(g,from,week?ui.G.addDays(from,6):from);
    const list=items=>'<ul class="td-list">'+items.map(c=>dayRow(c,g)).join('')+'</ul>';
    if(!week){
      const items=agenda.days.length?agenda.days[0].items:[];
      return items.length?list(items):'<p class="td-empty">No dates for this day. <button type="button" class="td-link" data-day-act="week">View week</button></p>';
    }
    const days=agenda.days.filter(d=>d.items.length).map(d=>'<section><h3>'+esc(shortDay(d.date))+(d.today?' · Today':'')+'</h3>'+list(d.items)+'</section>').join('');
    const visible=new Set(agenda.days.flatMap(day=>day.items.filter(c=>c.kind==='task').map(c=>c.id)));
    const picks=ui.host.canWrite()?g.recommended.filter(i=>!visible.has(i.id)&&!i.week&&!i.due&&!i.done&&!i.waitsOn.length):[];
    const flexible='<section><h3>Flexible this week</h3>'+(agenda.flexible.length?list(agenda.flexible):'<p>No flexible tasks this week.</p>')+
      (picks.length?'<details><summary>Add a task to this week</summary>'+picks.map(i=>'<p>'+esc(i.title)+' <button type="button" class="cx-button" data-day-act="pin" data-key="'+esc(i.id)+'">+ This week</button></p>').join('')+'</details>':'')+'</section>';
    // Build 243: an empty week is one calm line and the way to add to it, not seven days that each say "No dates".
    const quiet=!agenda.days.some(d=>d.items.length) && !agenda.flexible.length;
    const add=picks.length?'<section class="td-quiet-add"><details><summary>Add a task to this week</summary>'+picks.map(i=>'<p>'+esc(i.title)+' <button type="button" class="cx-button" data-day-act="pin" data-key="'+esc(i.id)+'">+ This week</button></p>').join('')+'</details></section>':'';
    return (from!==g.desk.weekOf?(days||'<p class="td-empty">No tasks scheduled for this week.</p>'):(quiet?'<p class="td-empty td-quiet">No dates this week yet.</p>'+add:days+flexible))+
      '<div class="td-foot"><button type="button" class="td-link" data-act="week-plan">Plan my week</button><button type="button" class="td-link" data-act="week-calendar">All dates</button></div>';
  }
  function openDay(view){
    const g=ui.guide(), week=view.mode==='week';
    const sub=week?'':view.date===g.asOf?'Today':'';
    const weeks=week?'<div class="pt-weeks"><button type="button" data-shift="-7" aria-label="Previous week">‹</button><strong aria-live="polite"></strong><button type="button" data-shift="7" aria-label="Next week">›</button></div>':'';
    const sheet=ui.sheet(week?'My Calendar':longDay(view.date),weeks+(sub?'<p class="tc-sub">'+esc(sub)+'</p>':'')+'<div class="td-body" data-day-sheet="'+(week?'week':esc(view.date))+'">'+dayBody(g,view)+'</div>');
    sheet._render=()=>{sheet.querySelector('[data-day-sheet]').innerHTML=dayBody(ui.guide(),view);};
    if(week){
      const display=()=>{
        const from=view.from||g.desk.weekOf;
        sheet.querySelector('.pt-weeks strong').textContent=short(from)+' – '+short(ui.G.addDays(from,6));
        sheet.querySelector('[data-shift="-7"]').disabled=from<=g.desk.weekOf;
      };
      display();
      sheet.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>{
        view.from=ui.G.addDays(view.from||g.desk.weekOf,Number(b.dataset.shift));
        display();sheet._render();
      });
    }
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
      if(act==='open')ui.homeBegan?.(key);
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

  /* My Road (Build 165, the founder's "Compact Espresso Candle Dial-Pad & My Suite", December 9). The dial, a slim
     strip of Today's three slots, then every step of the candle she tapped: this is where a milestone's full list
     lives now (My Milestone retired into it; "stacks only inside a milestone"). Each open step adds to Today in one
     tap and shows its slot once it is there; tapping the slot takes it off again. Order and state are the engine's
     (G.journeyChapter); which tasks she lined up stays on this device. */
  let reordering=false, pulse=-1;
  // Optional and Done stay open across redraws (closing a step's sheet draws My Road again): audit, Build 170.
  const openFolds=new Set();
  document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('.mr-fold[data-fold]'))d.open?openFolds.add(d.dataset.fold):openFolds.delete(d.dataset.fold);},true);
  function trayView(g,t){
    const write=ui.host.canWrite(), n=t.picks.length;
    const chips=Array.from({length:TRAY},(_,i)=>{
      const c=t.picks[i];
      if(!c)return '<li class="mr-slot is-empty"><span>'+(i+1)+' · Empty</span></li>';
      const name=titleOf(c)+(c.targetLabel?' · '+c.targetLabel:'');
      return '<li class="mr-slot'+(i===0?' is-now':'')+(i===pulse?' is-new':'')+(write&&n>1?' is-movable':'')+'" data-slot="'+i+'"><button type="button" class="mr-open" data-cx="todayOpen" data-id="'+esc(c.ref)+'" aria-label="'+esc((i===0?'Now: ':'Slot '+(i+1)+': ')+name)+'"><span aria-hidden="true">'+(i+1)+'·</span> '+esc(name)+'</button>'+
        (write?'<button type="button" class="mr-x" data-cx="roadRemove" data-id="'+i+'" aria-label="'+esc('Take off Today: '+titleOf(c))+'">×</button>':'')+'</li>';
    }).join('');
    // Fewer than two left (a task finished on Today, or one taken off) closes Reorder, so it never opens by itself later.
    if(n<2)reordering=false;
    const open=reordering&&write;
    pulse=-1;
    const drawer=open?'<ol class="mr-reorder">'+t.picks.map((c,i)=>'<li><span>'+esc((i===0?'Now: ':'Slot '+(i+1)+': ')+titleOf(c))+'</span>'+
      (i>0?'<button type="button" class="mr-up" data-cx="roadUp" data-id="'+i+'" aria-label="'+esc('Do first: '+titleOf(c))+'">Now</button>':'')+'</li>').join('')+'</ol>':'';
    return '<section class="mr-tray'+(n<=1?' pt-single':'')+'" aria-labelledby="mr-tray-title"><header><h2 id="mr-tray-title" tabindex="-1">Today’s plan <small>'+n+'/3</small></h2><span class="mr-tray-tools">'+
      (n>=2&&write?'<button type="button" class="mr-reorder-toggle" data-cx="roadReorder" aria-expanded="'+open+'">Reorder <span aria-hidden="true">⇅</span></button>':'')+
      '<button type="button" class="mr-back" data-cx="todayBack">Go to Today <span aria-hidden="true">→</span></button></span></header><ol class="mr-chips">'+chips+'</ol>'+(n===0?'<p class="pt-note">Pick one task below to start your day.</p>':'')+drawer+'</section>';
  }
  /* One step: its title, Up next on the one Ember starts with, the engine's short line (a decision, about 15 min,
     what it waits for), and + Today, its slot, or Waiting. */
  function roadTask(g,t,c,r,part,upNext){
    const write=ui.host.canWrite(), ref='task:'+r.id, at=t.picks.findIndex(p=>p.id===r.id);
    const open=part==='waiting'?c.open.find(o=>o.id===r.id):null, meta=g.sheet.tasks[r.id]?.meta;
    const due=ui.G.milestoneItem(g,r.id)?.due;
    const hint=part==='waiting'?(open?said(open.text,open.date):'Waiting to hear back')
      :part==='later'?(r.after?'After: '+r.after:'After an earlier step')
      :due?'Due '+shortDay(due):meta||(r.minutes?'About '+r.minutes+' min':'');
    const card=part==='ready'?resolve(g,ref):null, can=!!card&&card.kind==='task'&&ready(g,card);
    const badge=part==='waiting'?'<span class="mr-chip is-waiting">Waiting</span>'
      :at>=0?(write?'<button type="button" class="mr-chip is-on" data-cx="roadUnpick" data-id="'+esc(ref)+'" aria-label="'+esc('On Today, slot '+(at+1)+'. Take off Today: '+r.title)+'">Slot '+(at+1)+' ✓</button>':'<span class="mr-chip is-on">Slot '+(at+1)+' ✓</span>')
      :can&&write?'<button type="button" class="mr-add" data-cx="roadAdd" data-id="'+esc(ref)+'" aria-label="'+esc('Add to Today: '+r.title)+'">+ Today</button>':'';
    const chooser=replacing===ref&&write?'<div class="mr-replace" role="group" aria-label="Today is full. Replace which task?"><span>Replace which?</span>'+
      t.picks.map((p,i)=>'<button type="button" data-cx="roadReplace" data-id="'+i+'" aria-label="'+esc('Replace #'+(i+1)+': '+titleOf(p))+'">#'+(i+1)+'</button>').join('')+
      '<button type="button" class="mr-replace-x" data-cx="roadReplaceCancel" aria-label="Keep Today as it is">×</button></div>':'';
    return '<li class="mr-task is-'+part+'"><div class="mr-task-row"><button type="button" class="mr-task-open" data-act="week-item" data-v="'+esc(r.id)+'"><strong>'+esc(r.title)+'</strong>'+
      (upNext||hint?'<small>'+(upNext?'<span class="mr-next">Up next</span>':'')+(hint?'<span>'+esc(hint)+'</span>':'')+'</small>':'')+'</button>'+badge+'</div>'+chooser+'</li>';
  }
  const doneLine=(c,r)=>{const d=c.decisions.find(x=>x.id===r.id);return d&&d.text&&d.text!=='Done'?d.text:d?.on?'Done '+ui.host.fmt(d.on,'short'):'Done';};
  function roadChapter(g,id,t){
    const c=ui.G.journeyChapter(g,id);if(!c)return '';
    const decided=c.decisions[0], num=String(c.n||'').padStart(2,'0');
    const memory=decided?'<p class="mr-decided"><small>Decided:</small> <span>'+esc(c.kind!=='launch'?[decided.label,decided.text].filter(Boolean).join(' · '):decided.text&&decided.text!=='Done'?decided.text:decided.label)+'</span></p>':'';
    const title=(num?'<span class="mr-num">'+esc(num)+' ·</span> ':'')+esc(c.title);
    if(c.kind!=='launch'){
      const now=c.now;
      return '<section class="mr-chapter" data-chapter="'+esc(c.id)+'"><header><h2>'+title+'</h2><span class="mr-left'+(c.state==='lit'?' is-lit':'')+'">'+(c.state==='lit'?'Lit ✓':c.state==='ember'?'Started':'To do')+'</span></header>'+memory+
        (now?'<div class="mr-plan"><small class="mr-next">Up next</small><strong>'+esc(now.title)+'</strong>'+(now.text?'<p>'+esc(now.text)+'</p>':'')+'</div><div class="tc-actions">'+ui.button((now.cta||'Open '+c.label),'homeChapter',c.id,'primary')+'</div>'
          :'<p class="mr-all">✓ '+esc(c.label)+' is lit.</p><button type="button" class="mr-all-steps" data-cx="homeChapter" data-id="'+esc(c.id)+'">Open '+esc(c.label)+' <span aria-hidden="true">→</span></button>')+'</section>';
    }
    // Every open step, required ones first in the engine's order; nice-to-have steps fold under Optional and never
    // count against her. The step Ember starts with leads and says Up next.
    const byId=new Map(g.roadmap.items.map(i=>[i.id,i])), required=r=>byId.get(r.id)?.required!==false;
    const nowId=c.now?.step && c.steps.ready.some(r=>r.id===c.now.step)?c.now.step:(c.steps.ready.find(required)||{}).id;
    const ready=c.steps.ready.slice().sort((a,b)=>(b.id===nowId)-(a.id===nowId));
    const parts=[['ready',ready],['waiting',c.steps.waiting],['later',c.steps.later]];
    const rows=parts.flatMap(([part,list])=>list.filter(required).map(r=>roadTask(g,t,c,r,part,r.id===nowId)));
    const optional=parts.flatMap(([part,list])=>list.filter(r=>!required(r)).map(r=>roadTask(g,t,c,r,part,false)));
    const done=c.steps.done, left=Math.max(0,c.total-c.done), lit=c.state==='lit'||(c.total>0&&!left);
    const empty=rows.length?'':optional.length?'':lit?'<div class="mr-all"><strong>✓ All steps complete in '+esc(c.title)+'.</strong><span>Tap another candle on the dial to keep moving.</span></div>'
      :'<p class="mr-all is-quiet">Nothing to start here yet. Its next steps wait on an earlier one.</p>';
    return '<section class="mr-chapter" data-chapter="'+esc(c.id)+'"><header><h2>'+title+'</h2><span class="mr-left'+(lit?' is-lit':'')+'">'+(lit?'Lit ✓':left+' left')+'</span></header>'+memory+
      (ui.chapterFollowUps?ui.chapterFollowUps(g,c.id):'')+
      (rows.length?'<ul class="mr-tasks">'+rows.join('')+'</ul>':empty)+
      (c.id==='space'&&ui.suitesCard?ui.suitesCard(g):'')+(c.id==='space'&&ui.stagingBar?ui.stagingBar(g):'')+
      (optional.length?'<details class="mr-fold" data-fold="optional:'+esc(c.id)+'"'+(openFolds.has('optional:'+c.id)?' open':'')+'><summary>Optional ('+optional.length+')</summary><ul class="mr-tasks">'+optional.join('')+'</ul></details>':'')+
      (done.length?'<details class="mr-fold mr-done" data-fold="done:'+esc(c.id)+'"'+(openFolds.has('done:'+c.id)?' open':'')+'><summary>Done in '+esc(c.label||c.title)+' ('+done.length+')</summary><ul class="mr-done-list">'+done.map(r=>'<li><button type="button" class="mr-task-open" data-act="week-item" data-v="'+esc(r.id)+'"><strong>'+esc(r.title)+'</strong><small><span>'+esc(doneLine(c,r))+'</span></small></button><span class="mr-tick" aria-label="Done">✓</span></li>').join('')+'</ul></details>':'')+
      '</section>';
  }
  function myRoad(g,t){
    const j=g.homeJourney, stairs=staircase(g);
    return stairs+trayView(g,t)+(g.roadmap.complete&&ui.finishCard?ui.finishCard(g):'')+roadChapter(g,ui.homeStairs.viewed||j.suggested||j.chapters[0].id,t);
  }

  /* Her moves. Each one only changes which tasks she lined up; the screen is drawn again from her plan. */
  const writable=()=>ui.host.canWrite();
  function settle(focus){
    ui.host.refresh();
    if(focus)requestAnimationFrame(()=>document.querySelector(focus)?.focus({preventScroll:false}));
  }
  ui.actions.todayEdit=()=>{
    period='journey';replacing='';ui.host.refresh();
    requestAnimationFrame(()=>{const tray=document.querySelector('.mr-tray');if(!tray)return;tray.scrollIntoView({block:'center'});tray.querySelector('#mr-tray-title')?.focus({preventScroll:true});});
  };
  ui.actions.todayStart=ref=>{
    const g=ui.guide(), c=resolve(g,ref);
    if(!writable()||!c||!ready(g,c))return;
    const t=tray(g);
    savePicks(g,[c.ref,...t.picks.filter(p=>identity(p)!==identity(c)).map(p=>p.ref)]);
    settle('.tc-card[data-state=pick] .fl-primary');
  };
  ui.actions.todaySkip=ref=>{
    const g=ui.guide(), t=tray(g);
    if(!writable()||!ref)return;
    keepCards({...t.model,aside:[...t.model.aside.filter(r=>r!==ref),ref].slice(-6)});
    settle('.tc-card[data-state=preview] .fl-primary');
  };
  ui.actions.roadAdd=ref=>{
    const g=ui.guide(), c=resolve(g,ref), t=tray(g);
    if(!writable()||!c||!ready(g,c)||t.picks.some(p=>identity(p)===identity(c)))return;
    if(t.picks.length>=TRAY){replacing=ref;return settle('.mr-replace button');}
    replacing='';pulse=t.picks.length;
    savePicks(g,[...t.picks.map(p=>p.ref),c.ref]);
    settle('.mr-chip.is-on[data-id="'+CSS.escape(ref)+'"]');
  };
  // Taking a step off Today says so, with Undo (Lu, December 9). Undo puts her slots back as they were, but only while
  // nothing else has changed them since.
  function takenOff(c,before){
    const after=JSON.stringify(tray(ui.guide()).model.picks);
    ui.toastUndo?.(titleOf(c)+' is off Today.',()=>{
      const now=tray(ui.guide());
      if(!writable()||JSON.stringify(now.model.picks)!==after)return;
      keepCards({...now.model,picks:before});settle('#mr-tray-title');
    });
  }
  // Her slot on a step's row takes it off Today again, and + Today comes back in its place.
  ui.actions.roadUnpick=ref=>{
    const g=ui.guide(), t=tray(g), id=String(ref||'').replace(/^task:/,'').replace(/@[^@]*$/,'');
    const keep=t.picks.filter(p=>p.id!==id), gone=t.picks.find(p=>p.id===id);
    if(!writable()||keep.length===t.picks.length)return;
    savePicks(g,keep.map(p=>p.ref));
    if(keep.length<2)reordering=false;
    settle('.mr-add[data-id="'+CSS.escape(ref)+'"]');
    takenOff(gone,t.picks.map(p=>p.ref));
  };
  ui.actions.roadReorder=()=>{reordering=!reordering;settle('.mr-reorder-toggle');};
  ui.actions.roadReplace=slot=>{
    const g=ui.guide(), t=tray(g), i=Number(slot), c=resolve(g,replacing);
    replacing='';
    if(!writable()||!c||!ready(g,c)||!(i>=0&&i<t.picks.length)||t.picks.some(p=>identity(p)===identity(c)))return settle();
    const refs=t.picks.map(p=>p.ref);refs[i]=c.ref;pulse=i;
    savePicks(g,refs);settle('.mr-chip.is-on[data-id="'+CSS.escape('task:'+c.id)+'"]');
  };
  // Back to Today: the same as the Today tab (its own name, so the tab stays the one control with that name).
  ui.actions.todayBack=()=>ui.actions.todayPeriod('today');
  ui.actions.roadReplaceCancel=()=>{replacing='';settle();};
  ui.actions.roadUp=slot=>{
    const g=ui.guide(), t=tray(g), i=Number(slot);
    if(!writable()||!(i>0&&i<t.picks.length))return;
    const refs=t.picks.map(p=>p.ref), [moved]=refs.splice(i,1);
    savePicks(g,[moved,...refs]);pulse=0;settle(reordering?'.mr-reorder-toggle':'.mr-slot.is-now .mr-open');
  };
  ui.actions.roadRemove=slot=>{
    const g=ui.guide(), t=tray(g), i=Number(slot);
    if(!writable()||!(i>=0&&i<t.picks.length))return;
    savePicks(g,t.picks.filter((_,n)=>n!==i).map(p=>p.ref));
    if(t.picks.length-1<2)reordering=false;
    settle('#mr-tray-title');
    takenOff(t.picks[i],t.picks.map(p=>p.ref));
  };
  // Move a slot to another place (drag and drop below). The first slot is Now.
  function moveSlot(from,to){
    const g=ui.guide(), t=tray(g);
    if(!writable()||!(from>=0&&from<t.picks.length)||!(to>=0)||from===Math.min(to,t.picks.length-1))return false;
    const refs=t.picks.map(p=>p.ref), [moved]=refs.splice(from,1);
    refs.splice(Math.min(to,refs.length),0,moved);
    savePicks(g,refs);pulse=Math.min(to,refs.length-1);settle();
    return true;
  }
  /* Drag and drop on Today's plan (Lu, December 9: "make things in the slot moveable drag and drop"). She picks up a slot
     and drops it on another; the order changes and the first slot is Now. A mouse or pen drags after a small move. A
     finger holds still for a moment first, so a swipe that starts on a slot still scrolls the page. A tap still opens
     the task, and Reorder stays for keyboard and screen reader use. Only which tasks she lined up changes (this device). */
  const drag={now:null};
  function dragStop(commit){
    const d=drag.now;drag.now=null;
    if(!d)return;
    clearTimeout(d.timer);
    document.documentElement.classList.remove('mr-dragging');
    d.li.classList.remove('is-lifted');d.li.style.transform='';
    d.tray.querySelectorAll('.mr-slot.is-drop').forEach(el=>el.classList.remove('is-drop'));
    if(!d.lifted)return;
    // The click that ends a drag is not a tap on the task.
    const swallow=e=>{e.preventDefault();e.stopImmediatePropagation();};
    document.addEventListener('click',swallow,true);setTimeout(()=>document.removeEventListener('click',swallow,true),400);
    if(commit&&d.to!=null)moveSlot(d.from,d.to);
  }
  function lift(d){
    d.lifted=true;clearTimeout(d.timer);
    d.li.classList.add('is-lifted');
    document.documentElement.classList.add('mr-dragging');
    if(d.touch)navigator.vibrate?.(8);
  }
  document.addEventListener('pointerdown',e=>{
    if(drag.now||e.button>0)return;
    const li=e.target.closest?.('.mr-tray .mr-slot.is-movable');
    if(!li||e.target.closest('.mr-x')||!writable())return;
    const d={li,tray:li.closest('.mr-tray'),from:Number(li.dataset.slot),x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==='touch',lifted:false,to:null,timer:0};
    drag.now=d;
    if(d.touch)d.timer=setTimeout(()=>{if(drag.now===d&&!d.lifted)lift(d);},280);
  },true);
  document.addEventListener('pointermove',e=>{
    const d=drag.now;if(!d||e.pointerId!==d.id)return;
    const dx=e.clientX-d.x, dy=e.clientY-d.y;
    if(!d.lifted){
      if(d.touch){if(Math.hypot(dx,dy)>8)dragStop(false);return;}   // moved before the hold: she is scrolling
      if(Math.hypot(dx,dy)<6)return;
      lift(d);
    }
    d.li.style.transform='translate('+dx+'px,'+dy+'px) scale(1.04)';
    const hit=document.elementFromPoint(e.clientX,e.clientY), over=hit&&hit.closest?.('.mr-slot');
    const target=over&&over!==d.li&&d.tray.contains(over)?over:null;
    d.tray.querySelectorAll('.mr-slot.is-drop').forEach(el=>{if(el!==target)el.classList.remove('is-drop');});
    if(target)target.classList.add('is-drop');
    // An empty slot means "last".
    d.to=!target?null:target.dataset.slot!=null?Number(target.dataset.slot):d.tray.querySelectorAll('.mr-slot[data-slot]').length-1;
  },true);
  document.addEventListener('pointerup',e=>{if(drag.now&&e.pointerId===drag.now.id)dragStop(true);},true);
  document.addEventListener('pointercancel',e=>{if(drag.now&&e.pointerId===drag.now.id)dragStop(false);},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag.now)dragStop(false);},true);
  // Once a slot is lifted the page does not scroll under her finger, and a long press opens no menu.
  document.addEventListener('touchmove',e=>{if(drag.now&&drag.now.lifted)e.preventDefault();},{passive:false});
  document.addEventListener('contextmenu',e=>{if(drag.now&&e.target.closest?.('.mr-tray .mr-slot'))e.preventDefault();},true);
  /* The Today tab in the bottom bar (Lu, December 9): a double tap brings her back to Today from My Road. One tap
     still only takes her to the top. */
  let homeTap=0;
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('.c-nav [data-v=today]'))return;
    const quick=e.timeStamp-homeTap<450||e.detail>1;homeTap=e.timeStamp;
    if(quick&&period==='journey'&&document.documentElement.dataset.tab==='today'){homeTap=0;ui.actions.todayPeriod('today');}
  },true);
  ui.actions.todayOpen=ref=>{
    const c=resolve(ui.guide(),ref);if(!c)return;
    if(c.kind==='openingInventory')return ui.actions.openingItem(c.id);
    if(c.kind==='delivery')return ui.actions.todayWaiting(c.need);
    if(c.kind==='callback')return ui.actions.callbackReply(c.key);
    ui.homeBegan?.(c.id);
    window.MMWeekDesk.detail(ui.host,c.id,false,c.target||'');
  };
  ui.actions.todayReceived=need=>{
    const summary=ui.G.selectInventorySummary(ui.host.openInventory());
    const item=summary?.items.find(i=>i.need===need);
    if(item)return ui.actions.openingItem(item.id);
    if(!ui.host.canWrite())return;
    const n=ui.guide().shop.needs.find(x=>x.id===need);
    if(n && ui.host.markReceived(need)){ui.host.refresh();document.querySelector('[data-home-list].is-open')?._render();ui.host.toast?.(((n.product&&n.product.record&&n.product.record.vendor.split(' / ')[0])||n.title)+' is in your practice now.');}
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
  /* From a task sheet or My Milestone: Add to Today puts the task in Today's plan, or asks which task it replaces. */
  ui.todayAddButton=(id,target='')=>{
    const g=ui.guide?.();if(!g||!g.today)return '';
    const ref='task:'+id+(target?'@'+target:'');
    const card=resolve(g,ref);
    if(!card||card.kind!=='task')return '';
    const at=tray(g).picks.findIndex(c=>identity(c)===identity(card));
    if(at<0 && !ready(g,card))return '';
    return at>=0?'<button type="button" class="wd-button" disabled>'+ui.todayLabel(g,at)+'</button>':'<button type="button" class="wd-button" data-cx="todayAdd" data-id="'+esc(ref)+'">Add to Today</button>';
  };
  ui.actions.todayAdd=ref=>{
    const g=ui.guide(), t=tray(g), c=resolve(g,ref);
    if(!c||c.kind!=='task'||!ui.host.canWrite()||!ready(g,c)||t.picks.some(x=>identity(x)===identity(c)))return;
    const label=c.targetLabel||c.title;
    const done=slot=>{ui.host.toast?.(label+' is on Today, #'+(slot+1)+'.');ui.host.refresh();};
    if(t.picks.length<TRAY){savePicks(g,[...t.picks.map(p=>p.ref),c.ref]);return done(t.picks.length);}
    const sheet=ui.sheet('Add to Today','<p class="tc-sub">Today’s plan is full. Replace which task?</p><div class="tc-options">'+t.picks.map((x,i)=>
      '<button type="button" class="tc-option" data-slot="'+i+'">'+photoOf(x)+'<span><strong>'+esc((i+1)+'. '+titleOf(x))+'</strong><small>'+esc([x.chapterLabel,x.targetLabel].filter(Boolean).join(' · '))+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>');
    sheet.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
      if(sheet._picked)return;sheet._picked=true;
      const slot=Number(b.dataset.slot), fresh=ui.guide(), now=tray(fresh), choice=resolve(fresh,ref);
      if(!ui.host.canWrite() || !choice || !ready(fresh,choice) || now.picks.some(x=>identity(x)===identity(choice)) || now.picks[slot]?.ref!==t.picks[slot]?.ref){ui.host.closeThen(sheet,ui.host.refresh);return;}
      const refs=now.picks.map(p=>p.ref);refs[slot]=choice.ref;
      savePicks(fresh,refs);
      ui.host.closeThen(sheet,()=>done(slot));
    });
  };
  // Build 237: once she has started her services, the first-day card says what her road says ("Finish your service vision").
  const firstDay=g=>{const start=ui.launchOnboarding(g,true);if(!start)return '';const up=g.homeJourney.next;return (ui.foundation00Card&&ui.foundation00Card(g))||(up&&up.kind==='plan'&&up.state==='ember'?roadCard(g,up):start);};
  ui.today = (g,greeting) => {
    const t=tray(g), j=g.homeJourney;
    resumeDay();
    const foundationLit = ui.foundation00?.isLit() && !ui.host.isSample();
    const progress = foundationLit ? (j.lit+1)+'/8' : j.lit+'/7';
    const tabs='<div class="th-periods'+(period==='today'?' fl-segments':'')+'" role="group" aria-label="Home">'+
      '<button type="button" data-cx="todayPeriod" data-id="today" aria-pressed="'+(period==='today')+'">Today</button>'+
      '<button type="button" data-cx="todayPeriod" data-id="journey" aria-pressed="'+(period==='journey')+'" aria-label="My Road, '+progress.replace('/',' of ')+' candles lit">My Road'+(ui.foundation00 && !ui.foundation00.isLit() && !g.vision.saved ? '' : ' <span class="th-lit">'+ICON.flame+progress+'</span>')+'</button></div>';
    // Today: greeting, one card with its Ember note, the week, then My Suite (Build 165). My Road: the candle dial,
    // Today's plan as three slots and every step of the candle she tapped. Tasks she lined up on My Road come before the
    // first-day Start your Vision card (audit, Build 170): her own choice wins. Build 175: on that first day, until Candle 00
    // (My Foundation) is lit, its card takes the place of Start your Vision (foundation-00.js; her picks and anything dated
    // today still lead). A plan already past its first step keeps its own card; the dial on My Road shows Candle 00 there.
    const road=period==='journey';
    if(!road)ui.homeStairs.seen?.(g);
    return '<div class="th-home" data-view="'+period+'">'+statusStrip(g,greeting,tabs,road)+
      (road?'<div class="tj-journey mr-road" data-launch-journey>'+myRoad(g,t)+'</div>':((!t.picks.length&&!dueTask(g)&&firstDay(g))||todayCard(g,t))+(ui.todayWorkspace?ui.todayWorkspace(g):''))+installTip(g)+'</div>';
  };
})(window.MMConnected);

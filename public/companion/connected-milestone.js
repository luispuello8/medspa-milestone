/* My Milestone: the four photo tiles open a milestone. Inside one, the page is that milestone: its name, her one
   next step, then the steps that follow (Build 137). Nothing is listed twice. Tapping a step opens its task sheet. */
(function (ui) {
  'use strict';
  const {button,esc}=ui;
  let tileId='', pane='roadmap';
  const art={business:'hero.jpg',space:'location.jpg',digital:'technology.jpg',vendors:'suppliers.jpg'};
  const live=item=>item.state==='open'||item.state==='waiting';
  const kind={decision:'A decision to make',paperwork:'A record to keep'};
  /* The one line under a title: the most useful thing the engine says about the step. Every word is the engine's. */
  function helper(item,g,where){
    if(item.completionSource==='menu' && item.answeredBy)return item.answeredBy;
    if(item.state==='skipped')return 'Does not apply';
    if(item.completionSource==='foundation')return 'Already in My Profile';
    if(item.done)return 'Completed';
    if(item.followUp)return (item.followUp.overdue?'Follow-up overdue ':'Follow up ')+ui.host.fmt(item.followUp.date,'short')+(item.followUps.length>1?' · '+item.followUps.length+' waiting':'');
    if(item.state==='waiting')return 'Awaiting a reply';
    const prior=item.waitsOn?.[0];
    if(prior){
      if(/quot|price|terms/i.test(prior.title))return 'Next after quote';
      if(/register/i.test(prior.title))return 'Next after registration';
      return 'Previous step first';
    }
    if(where.first)return 'Recommended first';
    if(item.quick)return 'Quick win';
    return where.all?item.tileLabel:item.minutes?'About '+item.minutes+' min':kind[item.kind]||item.tileLabel;
  }
  /* A row is two buttons side by side: the step itself (opens it) and the week pill. The box shows state only. */
  function row(item,g,where={}){
    const here=item.week===g.desk.weekOf, slot=ui.todaySlot(g,item.id);
    const pill=live(item)?'<button type="button" class="cx-week'+(here?' on':'')+'" data-cx="week" data-id="'+esc(item.id)+'" aria-pressed="'+here+'" aria-label="'+esc((here?'On your week. Remove: ':'Add to this week: ')+item.title)+'">'+(here?'✓ On this week':'+ This week')+'</button>':'';
    return '<div class="cx-row'+(item.waitsOn?.length && !item.done?' cx-queued':'')+'"><button type="button" class="cx-row-main" data-act="week-item" data-v="'+esc(item.id)+'"><span class="cx-box'+(item.done?' done':item.state==='waiting'?' waiting':'')+'" aria-hidden="true">'+(item.done?'✓':item.waitsOn?.length?'↳':'')+'</span><span class="cx-row-text"><strong>'+esc(item.title)+'</strong><small>'+esc(slot===undefined?helper(item,g,where):'In Today · Card '+(slot+1))+'</small></span></button>'+pill+'</div>';
  }
  const sub=label=>'<h3 class="cx-sub">'+esc(label)+'</h3>';
  function tiles(g){
    return '<div class="cx-tiles">'+g.tiles.map(t=>'<button class="cx-tile'+(t.id===tileId?' selected':'')+'" data-cx="tile" data-id="'+esc(t.id)+'" aria-pressed="'+(t.id===tileId)+'">'+(art[t.id]?'<img src="/images/'+art[t.id]+'" alt="">':'')+'<strong>'+esc(g.homeJourney.chapters.find(c=>c.id===t.id)?.n||'')+' · '+esc(t.label)+'</strong><small>'+(t.state==='empty'?'No steps yet':esc(stepsLeft(t.open)))+'</small><progress max="100" value="'+esc(t.percent)+'"></progress></button>').join('')+'</div>';
  }
  function followUps(g){
    const callbacks=g.roadmap.callbacks.filter(i=>!tileId || i.tile===tileId);
    if(!callbacks.length)return '';
    // One row per party (Claude, Build 116): the button carries that follow-up's key.
    const entry=r=>'<div class="ms-callback"><span><strong>'+esc(r.subject || r.title)+'</strong><small>'+esc([r.targetLabel,r.tileLabel].filter(Boolean).join(' · '))+' · '+(r.overdue?'Overdue since ':'')+esc(ui.date(r.date))+'</small></span>'+button('Log reply','callbackReply',r.key)+'</div>';
    return '<section class="cx-card ms-callbacks"><h2>Follow up</h2>'+entry(callbacks[0])+
      (callbacks.length>1?'<details><summary>'+esc(callbacks.length-1)+' more follow-ups</summary>'+callbacks.slice(1).map(entry).join('')+'</details>':'')+'</section>';
  }
  /* Inside a milestone (Claude, Build 137). The page reads in one order: where she is, her one next step with what to
     do and one button, then what follows, quieter. Which step is next, and what is ready, waiting or later, is the
     engine's (journeyChapter); this file only sets the words in order. No dropdowns: a step opens by tapping it, and
     another milestone opens from All milestones. This week and Add to Today sit in a step's Task options. */
  const mins=item=>item.minutes?'About '+item.minutes+' min':'';
  const stepsLeft=n=>n+' '+(n===1?'step':'steps')+' left';
  function stepCard(g,item,cta){
    const slot=ui.todaySlot(g,item.id), why=item.whyFirst||item.why||'';
    const label=item.state==='waiting'?'Waiting on a reply':item.waitsOn?.length?'Coming up':'Your next step';
    const meta=[kind[item.kind],mins(item),item.followUp||item.state==='waiting'?helper(item,g,{}):'',slot===undefined?'':ui.todayLabel(g,slot)].filter(Boolean).join(' · ');
    return '<section class="le-next mt-step" aria-label="'+label+'"><p class="mt-kicker">'+label+'</p><h2>'+esc(item.title)+'</h2>'+
      (item.how?'<p class="mt-lead">'+esc(item.how)+'</p>':'')+
      (why && why!==item.how?'<p class="mt-why"><b>'+(item.whyFirst && item.whyFirst!==item.why?'Why now':'Why it matters')+'</b> '+esc(why)+'</p>':'')+
      (meta?'<p class="mt-meta">'+esc(meta)+'</p>':'')+
      '<button type="button" class="cx-button primary wide" data-act="week-item" data-v="'+esc(item.id)+'">'+esc(cta||'Open this step')+'</button></section>';
  }
  const stepRow=(item,note)=>'<div class="cx-row mt-row"><button type="button" class="cx-row-main" data-act="week-item" data-v="'+esc(item.id)+'"><span class="cx-row-text"><strong>'+esc(item.title)+'</strong>'+(note?'<small>'+esc(note)+'</small>':'')+'</span><span class="mt-go" aria-hidden="true">›</span></button></div>';
  function list(g){
    const tile=g.tiles.find(t=>t.id===tileId);
    if(!tile)return '';
    const byId=new Map(g.roadmap.items.map(i=>[i.id,i])), ch=ui.G.journeyChapter(g,tile.id)||{}, steps=ch.steps||{};
    const now=byId.get(ch.now?.step);
    const rows=part=>(steps[part]||[]).filter(r=>r.id!==now?.id && byId.has(r.id));
    const group=(label,part,note)=>{const set=rows(part);return set.length?'<div class="mt-group mt-'+part+'">'+sub(label)+set.map(r=>stepRow(byId.get(r.id),note(r,byId.get(r.id)))).join('')+'</div>':''};
    const slotOf=item=>{const slot=ui.todaySlot(g,item.id);return slot===undefined?'':ui.todayLabel(g,slot)};
    const done=rows('done');
    return '<section class="cx-card cx-list mt-chapter"><div class="mt-top"><button type="button" class="cx-back" data-cx="tile" data-id="">← All milestones</button>'+focusControl(g,tile.id)+'</div>'+
      '<header class="mt-head"><p class="mt-kicker">Milestone '+esc(ch.n||'')+'</p><h1>'+esc(tile.label)+'</h1>'+
      '<p class="mt-meta">'+(tile.state==='empty'?'Your plan has no steps in this milestone yet.':tile.open?esc(stepsLeft(tile.open)):'Every step in this milestone is done.')+'</p>'+
      (tile.state==='empty'?'':'<progress max="100" value="'+esc(tile.percent)+'" aria-label="'+esc(tile.label)+' progress"></progress>')+'</header>'+
      (now?stepCard(g,now,ch.now.cta):'')+
      (tile.id==='space'&&ui.suitesCard?ui.suitesCard(g):'')+(tile.id==='space'?ui.stagingBar(g):'')+
      group(now?'Also ready now':'Ready now','ready',(r,item)=>slotOf(item)||mins(item)||kind[item.kind]||'')+
      group('Waiting on a reply','waiting',(r,item)=>helper(item,g,{}))+
      group('Later','later',r=>r.after?'After: '+r.after:'')+
      (done.length?'<details class="mt-done"><summary>Done in this milestone ('+done.length+')</summary>'+done.map(r=>stepRow(byId.get(r.id),helper(byId.get(r.id),g,{}))).join('')+'</details>':'')+
      '</section>';
  }
  const completed=g=>g.completedSteps.length?'<details class="cx-card cx-done"><summary>Completed &amp; credited steps'+(g.foundation.creditedCount?' ('+esc(g.foundation.creditedCount)+' from My Profile)':'')+'</summary>'+g.completedSteps.map(i=>row(i,g,{all:true})).join('')+'</details>':'';
  const quiet=(label,tab)=>'<button type="button" data-cx="tab" data-id="'+tab+'">'+esc(label)+'</button>';
  // No picture header here (the founder, December 3): a phone has little room, and the tab already says where she is.
  function focusControl(g,id){
    const active=ui.host.recall('home:focus');
    return active===id?'<small class="le-focus">In focus</small>':'<button type="button" class="cx-back mt-focus" data-cx="focusHere" data-id="'+esc(id)+'">Focus here</button>';
  }
  ui.launchOnboarding=(g,home=false)=>{
    const chapter=!g.vision.saved?'services':!g.vision.myMenu.locked?'menu':!g.money.review.current?'money':'';
    const next=g.homeJourney.chapters.find(c=>c.id===chapter);
    if(!next || (home && (g.vision.saved || g.completedSteps.some(i=>i.done && i.completionSource!=='foundation'))))return '';
    const copy={services:['Start your Vision','Which treatments do you want to offer on opening day?'],menu:['Build My Menu','Your opening treatments are ready to price.'],money:['Review my numbers','See what each treatment leaves after supplies.']};
    const [cta,why]=copy[next.id];
    return '<section class="le-next'+(home?' fl-card fl-hero':'')+'"><small>Your opening plan</small><h2>'+cta+'</h2><p>'+why+'</p>'+button(home?'Open My Milestone':cta,home?'launchSteps':'homeChapter',home?'':next.id,home?'primary fl-primary':'primary')+'</section>';
  };
  function nextMove(g){
    const item=g.recommended.find(i=>i.required && i.state==='open' && !i.waitsOn.length && !i.followUp);
    if(!item)return '<p>Your next move will appear when a step is ready.</p>';
    return '<section class="le-next"><small>Recommended next move</small><h2>'+esc(item.title)+'</h2><p>'+esc(item.whyFirst||item.why)+'</p><button class="cx-button primary" data-act="week-item" data-v="'+esc(item.id)+'">Open task</button><div class="le-actions">'+ui.todayAddButton(item.id)+button(item.week===g.desk.weekOf?'On this week':'Plan for This week','week',item.id)+'</div></section>';
  }
  function finish(g){
    const opened=g.practiceOpening?.openedOn;
    const writable=ui.host.canWrite() && typeof ui.G.markPracticeOpen==='function';
    const candles=g.homeJourney.chapters.map(c=>window.MMCompanionRoad.candleSVG('finish-'+c.id,true,false)).join('');
    const milestones=g.tiles.map(t=>'<li><button class="cx-back" data-cx="tile" data-id="'+esc(t.id)+'">'+esc(t.label)+'</button><span aria-label="Complete">&#10003;</span></li>').join('');
    return '<section class="le-finish"><h1>Your opening plan is complete</h1><div class="le-candles" aria-label="All 7 candles lit">'+candles+'</div><ul>'+milestones+'</ul><form data-opening-form>'+
      ui.field('Your opening day','day',opened || (writable?g.asOf:''),'type="date" required'+(writable?'':' disabled'))+
      (opened?'<p role="status">Practice marked open.</p>':'')+
      '<button class="cx-button primary" type="submit"'+(writable?'':' disabled')+'>'+(opened?'Save opening day':'Mark my practice open')+'</button>'+
      (ui.host.canWrite() && !writable?'<p>Opening-day confirmation is coming in a future update.</p>':'')+'</form></section>';
  }
  document.addEventListener('submit',e=>{
    if(!e.target.matches('[data-opening-form]'))return;
    e.preventDefault();
    const g=ui.guide(),day=e.target.elements.day.value;
    if(!g.roadmap.complete || !ui.host.canWrite() || !ui.G.isDate(day))return;
    if(typeof ui.G.markPracticeOpen!=='function')return;
    ui.host.change(p=>ui.G.markPracticeOpen(p,ui.K,day));
    ui.host.refresh();
  });
  ui.screens.milestone=g=>{
    if(g.roadmap.complete && pane==='roadmap' && !tileId)return ui.page(finish(g));
    const steps=g.roadmap.counts.open;
    const overview=g.vision.saved && g.vision.myMenu.locked && g.money.review.reviewedOn?nextMove(g):ui.launchOnboarding(g)||nextMove(g);
    // Inside a milestone its own name is the page title: the tab name, the plan count and the pane switch step aside.
    if(tileId && pane==='roadmap')return ui.page(list(g)+followUps(g));
    return ui.page('<h1>My Milestone</h1><p class="le-count">'+stepsLeft(steps)+' in your opening plan</p>'+
      '<div data-category-filter role="group" aria-label="Milestone views" class="cx-segments">'+['roadmap','safety'].map(k=>'<button type="button" data-cx="pane" data-id="'+k+'" aria-pressed="'+(pane===k)+'">'+(k==='roadmap'?'Launch milestones':'Service Safety')+'</button>').join('')+'</div>'+
      (pane==='safety'?ui.openingSafety(g):overview+tiles(g)+followUps(g)+completed(g)));
  };
  /* The Launch Blueprint card. It sits on Today, as what her candles lead to. */
  ui.blueprintCard=g=>'<section class="cx-blueprint"><h2>Launch Blueprint</h2><p>'+(g.blueprint.ready?'Your current opening plan is ready.':'Your opening plan so far, including the details still to fill in.')+'</p>'+button('Preview my Blueprint','blueprint')+'</section>';
  ui.openLaunchTile = (id, after) => {
    pane='roadmap'; tileId=id;
    ui.host.showTab('milestone',()=>{ui.host.refresh();after?.();});
  };
  ui.actions.pane=id=>{pane=id==='safety'?'safety':'roadmap';ui.host.refresh()};
  ui.actions.tile=id=>{
    tileId=tileId===id?'':id;ui.host.refresh();
    const target=tileId?document.querySelector('.cx-back'):document.querySelector('.cx-tile');
    if(target)target.focus({preventScroll:true});
    window.scrollTo(0,0); // a milestone opens at its title
  };
  /* The pill: on her week or off it. The engine owns the week. */
  ui.actions.week=id=>{
    if(!ui.host.canWrite())return;
    const g=ui.guide(),item=g.roadmap.items.find(x=>x.id===id);
    // Adding it says so, with Undo (the founder's brief, December 4); taking it off is its own undo.
    if(item&&live(item)){
      if(item.week===g.desk.weekOf)ui.host.change(p=>ui.G.pinStep(p,ui.K,id,''));
      else if(ui.undoable)ui.undoable('Added to This week on Today',p=>ui.G.pinStep(p,ui.K,id,g.desk.weekOf));
      else ui.host.change(p=>ui.G.pinStep(p,ui.K,id,g.desk.weekOf));
    }
    ui.host.refresh();
  };
  ui.actions.date=()=>ui.form('Your opening date',ui.field('Target opening day','date',ui.guide().openingDate,'type="date"')+'<p>Leave this blank to plan without a date.</p>','Save date',f=>ui.host.change(p=>ui.G.setBlank(p,ui.K,'opening_date',f.get('date'))));
  ui.actions.candle=id=>{
    ui.host.showTab(id==='menu'?'myMenu':id);
  };
  // What she can do to make her numbers reviewable, on the tab she is on (the founder, December 4).
  const reviewHelp=(pane,g)=>{
    const rent=g?.money.expenses?.['cost:rent'];
    const missing=key=>g?.money.verified[key]?.groups.some(group=>group.lines.some(l=>l.amount===null&&l.evidence==='needed'));
    const next=label=>ui.host.canWrite()?'<button class="cx-button primary" data-cx="nextMissing">'+label+' →</button>':'';
    if(pane==='setup')return {text:'Price one item on your opening list, or add your opening budget, to review your numbers.',action:missing('setup')?next('Enter next missing figure'):''};
    if(pane==='monthly')return {text:rent&&rent.amount===null&&rent.evidence==='needed'?'Add your rent or another monthly bill to review your numbers.':'Add a monthly bill to review your numbers.',action:missing('monthly')?next('Enter next missing bill'):''};
    if(pane==='profits')return {text:'Add a monthly bill or a consumable cost in Monthly to review your numbers.',action:ui.host.canWrite()?'<button class="cx-button" data-cx="moneyNext" data-id="monthly">Open Monthly →</button>':''};
    return {text:'Enter a supply cost for a priced treatment, an opening budget, or a cost in Money to review your numbers.',action:ui.host.canWrite()?'<button class="cx-button" data-act="plan-capital">Add opening budget</button>':''};
  };
  ui.review=(r,pane,g)=>{const help=reviewHelp(pane,g);return '<section class="cx-review"><h2>Review my numbers</h2><p>'+(r.current?'Reviewed '+esc(ui.date(r.reviewedOn))+'.':r.message?esc(r.message):!r.canReview?help.text:r.stale?'Your figures have changed since your last review.':'Review this version of your costs and menu figures to light your Money candle.')+'</p>'+(r.canReview&&!r.current?button('Mark numbers reviewed','review',r.rev):!r.current&&r.paused?'<button class="cx-button primary" data-act="tab" data-v="myMenu">Open My Menu →</button>':!r.current&&!r.canReview&&!r.paused?help.action:'')+'</section>'};
  ui.actions.review=rev=>{
    if(!ui.host.canWrite())return;
    const r=ui.guide().money.review;
    if(r.rev===rev&&r.canReview&&!r.current)ui.host.change(p=>ui.G.reviewMoney(p,ui.K,rev,ui.host.today()));
    ui.host.refresh();
  };
})(window.MMConnected);


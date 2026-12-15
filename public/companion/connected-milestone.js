/* My Milestone (Claude, Build 162, after the founder's "22 Master Questions" prototype). The tab opens on one
   milestone, with the four milestones as tabs above it: name, number, steps done. Inside, the page is that milestone:
   its name, her one next step, then every other step as a quiet card with its state, the engine's short line (a
   decision, about 15 minutes, a record to keep) and where her answer goes (Money, Safety, Today). Finished steps
   stay in the list with what she decided. Order and state are the engine's (journeyChapter); this file only sets
   the words in order. Tapping a step opens its task sheet. */
(function (ui) {
  'use strict';
  const {button,esc}=ui;
  let tileId='', pane='roadmap';
  const live=item=>item.state==='open'||item.state==='waiting';
  const kind={decision:'A decision to make',paperwork:'A record to keep'};
  /* The one line under a title: the most useful thing the engine says about the step. Every word is the engine's. */
  function helper(item,g,where){
    if(item.completionSource==='menu' && item.answeredBy)return item.answeredBy;
    if(item.state==='skipped')return 'Does not apply';
    if(item.completionSource==='foundation')return 'Already in My Profile';
    if(item.done)return 'Completed';
    if(item.followUp)return (item.followUp.overdue?'Follow-up overdue ':'Follow up ')+ui.host.fmt(item.followUp.date,'short')+(item.followUps.length>1?' · '+item.followUps.length+' waiting':'');
    if(item.state==='waiting')return item.wait?.kind==='shipping'?'Waiting for delivery':'Awaiting a reply';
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
  const sub=label=>'<h3 class="cx-sub">'+esc(label)+'</h3>';
  /* The four milestones as tabs (the prototype's pillars): short name, then number and steps done. A tab only
     selects; there is always one milestone open. They keep the cx-tile hook the walks and other tabs use. */
  const shortName=label=>label.split(/\s+&\s+|\s+/)[0];
  function pillars(g,current){
    return '<div class="mt-pillars" role="group" aria-label="Milestones">'+g.tiles.map(t=>{
      const n=g.homeJourney.chapters.find(c=>c.id===t.id)?.n||'', on=t.id===current, pct=Math.max(0,Math.min(100,Math.round(t.percent)||0));
      return '<button type="button" class="cx-tile mt-pillar'+(on?' selected':'')+'" data-cx="tile" data-id="'+esc(t.id)+'" aria-pressed="'+on+'">'+
        '<span class="mt-pillar-name">'+esc(shortName(t.label))+'</span><span class="mt-pillar-count"><span class="mt-sr">Milestone </span>'+esc(n)+' · '+esc(t.done)+'<span aria-hidden="true">/</span><span class="mt-sr"> of </span>'+esc(t.total)+'<span class="mt-sr"> done</span></span>'+
        '<span class="mt-pillar-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span></button>';
    }).join('')+'</div>';
  }
  /* Which milestone is open: the one she tapped, else the one in focus, else Ember's suggestion, else the first
     with steps left. */
  function current(g){
    const ids=g.tiles.map(t=>t.id);
    if(ids.includes(tileId))return tileId;
    return [ui.host.recall('home:focus'),g.homeJourney.suggested].find(id=>ids.includes(id)) || g.tiles.find(t=>t.open)?.id || ids[0] || '';
  }
  /* Where her answer goes, from real data only: Money when the step carries a cost, Safety when it is a record in
     Service Safety, Today when it sits on her Today plan, has a follow-up or is pinned to this week. */
  function safetyIds(g){
    const c=g.safety?.credentials||{}, groups=[c.general].concat(Array.isArray(c.services)?c.services:Object.values(c.services||{}));
    return new Set(groups.flatMap(x=>x?.items||[]).flatMap(i=>[i.id,i.taskId]).filter(Boolean));
  }
  const sync=label=>'<span class="mt-sync"><span class="mt-sr">Goes to </span><span aria-hidden="true">→ </span>'+label+'</span>';
  function tags(g,item,sheet,ctx,withMeta){
    const slot=ui.todaySlot(g,item.id), out=[];
    if(withMeta && sheet?.meta)out.push('<span class="mt-format">'+esc(sheet.meta)+'</span>');
    if(sheet?.money?.length || item.costRefs?.length)out.push(sync('Money'));
    if(ctx.safety.has(item.id))out.push(sync('Safety'));
    if(slot!==undefined)out.push('<span class="mt-sync is-on">'+esc(ui.todayLabel(g,slot))+'</span>');
    else if(!item.done && (item.followUp || (live(item) && item.week===g.desk.weekOf)))out.push(sync('Today'));
    return out.length?'<span class="mt-tags">'+out.join('')+'</span>':'';
  }
  /* A finished step says what she decided, in the engine's one line; otherwise when it was done. */
  function summary(g,item,sheet,decided){
    const after=sheet?.after, line=typeof after==='string'?after:after?.line;
    const view=Object.values(sheet?.views||{}).map(v=>v?.after?.line).find(Boolean);
    const said=decided.find(d=>d.id===item.id);
    if(line||view)return line||view;
    if(said?.text && said.text!=='Done')return said.text;
    return said?.on?'Done '+ui.host.fmt(said.on,'short'):helper(item,g,{});
  }
  const MARK={done:'<svg viewBox="0 0 20 20"><path d="M5.5 10.5l3 3 6-7"/></svg>',waiting:'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5.5"/><path d="M10 7.2v3l2 1.3"/></svg>'};
  function followUps(g,id){
    const callbacks=g.roadmap.callbacks.filter(i=>!id || i.tile===id);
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
  /* Her one next step: label and the engine's short line, the title, what to do, why now, where it goes, and the
     page's only filled button. */
  function stepCard(g,item,cta,ctx){
    const sheet=g.sheet.tasks[item.id], why=item.whyFirst||item.why||'';
    const label=item.state==='waiting'?(item.wait?.kind==='shipping'?'Waiting on a delivery':'Waiting on a reply'):item.waitsOn?.length?'Coming up':'Your next step';
    const note=item.followUp||item.state==='waiting'?helper(item,g,{}):'';
    const meta=sheet?.meta||mins(item)||kind[item.kind]||'';
    return '<section class="le-next mt-step" aria-label="'+label+'"><div class="mt-step-top"><p class="mt-kicker">'+label+'</p>'+(meta?'<span class="mt-step-meta">'+esc(meta)+'</span>':'')+'</div><h2>'+esc(item.title)+'</h2>'+
      (item.how?'<p class="mt-lead">'+esc(item.how)+'</p>':'')+
      (why && why!==item.how?'<p class="mt-why"><b>'+(item.whyFirst && item.whyFirst!==item.why?'Why now':'Why it matters')+'</b> '+esc(why)+'</p>':'')+
      tags(g,item,sheet,ctx,false)+
      (note?'<p class="mt-meta">'+esc(note)+'</p>':'')+
      '<button type="button" class="cx-button primary wide" data-act="week-item" data-v="'+esc(item.id)+'">'+esc(cta||'Open this step')+'</button></section>';
  }
  /* A step card: its state mark, its title, the engine's short line and where it goes, then one quiet note (what
     she decided, when to follow up, or what it waits for). */
  function stepRow(g,item,part,note,ctx){
    const state=item.done?'done':part;
    return '<div class="cx-row mt-row is-'+state+'"><button type="button" class="cx-row-main" data-act="week-item" data-v="'+esc(item.id)+'">'+
      '<span class="mt-mark" aria-hidden="true">'+(MARK[state]||'')+'</span>'+
      '<span class="cx-row-text"><strong>'+esc(item.title)+'</strong>'+tags(g,item,g.sheet.tasks[item.id],ctx,state!=='done')+(note?'<small>'+esc(note)+'</small>':'')+'</span>'+
      '<span class="mt-go" aria-hidden="true">›</span></button></div>';
  }
  function list(g,id){
    const tile=g.tiles.find(t=>t.id===id);
    if(!tile)return '';
    const byId=new Map(g.roadmap.items.map(i=>[i.id,i])), ch=ui.G.journeyChapter(g,tile.id)||{}, steps=ch.steps||{};
    const ctx={safety:safetyIds(g)}, decided=ch.decisions||[];
    const now=byId.get(ch.now?.step);
    const rows=part=>(steps[part]||[]).filter(r=>r.id!==now?.id && byId.has(r.id));
    const required=r=>byId.get(r.id).required!==false;
    const note=(part,r)=>part==='waiting'?helper(byId.get(r.id),g,{}):part==='later'&&r.after?'After: '+r.after:'';
    const card=(part,r)=>stepRow(g,byId.get(r.id),part,note(part,r),ctx);
    const group=(label,part)=>{const set=rows(part).filter(required);return set.length?'<div class="mt-group mt-'+part+'">'+sub(label)+set.map(r=>card(part,r)).join('')+'</div>':''};
    // Nice-to-have steps never count against her; they fold away under Optional (the prototype's "Optional polish").
    const optional=['ready','waiting','later'].flatMap(part=>rows(part).filter(r=>!required(r)).map(r=>card(part,r)));
    const done=rows('done');
    return '<section class="cx-card cx-list mt-chapter" data-chapter="'+esc(tile.id)+'">'+
      '<header class="mt-head"><div class="mt-head-top"><p class="mt-kicker">Milestone '+esc(ch.n||'')+'</p>'+focusControl(g,tile.id)+'</div><h1>'+esc(tile.label)+'</h1>'+
      '<p class="mt-meta">'+(tile.state==='empty'?'Your plan has no steps in this milestone yet.':tile.open?esc(stepsLeft(tile.open)):'Every step in this milestone is done.')+'</p></header>'+
      (now?stepCard(g,now,ch.now.cta,ctx):'')+
      (tile.id==='space'&&ui.suitesCard?ui.suitesCard(g):'')+(tile.id==='space'?ui.stagingBar(g):'')+
      group(now?'Also ready now':'Ready now','ready')+
      group('Waiting','waiting')+
      group('Later','later')+
      (optional.length?'<details class="mt-optional"><summary>Optional ('+optional.length+')</summary>'+optional.join('')+'</details>':'')+
      (done.length?'<div class="mt-done">'+sub('Done ('+done.length+')')+done.map(r=>stepRow(g,byId.get(r.id),'done',summary(g,byId.get(r.id),g.sheet.tasks[r.id],decided),ctx)).join('')+'</div>':'')+
      '</section>';
  }
  // No picture header here (the founder, December 3): a phone has little room, and the tab already says where she is.
  function focusControl(g,id){
    const active=ui.host.recall('home:focus');
    return active===id?'<small class="le-focus">In focus</small>':'<button type="button" class="cx-back mt-focus" data-cx="focusHere" data-id="'+esc(id)+'">Focus here</button>';
  }
  ui.launchOnboarding=(g,home=false)=>{
    const chapter=!g.vision.saved?'services':!g.vision.myMenu.locked?'menu':!g.money.review.reviewed?'money':'';
    const next=g.homeJourney.chapters.find(c=>c.id===chapter);
    // Build 175: the kind of space she picks in Candle 00 (My Foundation) is part of her foundation, so it does not hide
    // Start your Vision, the step that comes after it.
    if(!next || (home && (g.vision.saved || g.completedSteps.some(i=>i.done && i.completionSource!=='foundation' && i.id!=='dec:space-type'))))return '';
    const copy={services:['Start your Vision','Which treatments do you want to offer on opening day?'],menu:['Build My Menu','Your opening treatments are ready to price.'],money:['Review my numbers','See what each treatment leaves after supplies.']};
    const [cta,why]=copy[next.id];
    /* Build 253 (Lu, December 13: "I need to work on consistency across the whole app"): the next step of her opening plan
       is the shared start card (host.startCard), on Today and on My Road alike. Each step shows the picture of the tab it
       opens (Services, My Menu, Money) and her place on Service, Price & time, Profit. The class and the button's
       homeChapter action stay, so the tour and My Road find it as before. */
    if(ui.host.startCard){
      const art={services:'/images/candle-01/scene-skin.webp',menu:'/images/candle-01/treatment-menu.jpg',money:'/images/candle-01/illustrations/facial.webp'}[next.id];
      const go=next.id==='services'?ui.host.startButton('Start a service','data-cx="homeChapter" data-id="services"'):
        '<button type="button" class="mm-start-btn" data-cx="homeChapter" data-id="'+esc(next.id)+'">'+esc(cta)+' <span class="mm-start-go" aria-hidden="true">→</span></button>';
      return '<div class="le-next le-start">'+ui.host.startCard({id:'le-next-'+next.id,art,eyebrow:'Your opening plan',title:cta,text:why,step:{services:1,menu:2,money:3}[next.id],button:go})+'</div>';
    }
    return '<section class="le-next'+(home?' fl-card fl-hero':'')+'"><small>Your opening plan</small><h2>'+cta+'</h2><p>'+why+'</p>'+button(cta,'homeChapter',next.id,home?'primary fl-primary':'primary')+'</section>';
  };
  function finish(g){
    const opened=g.practiceOpening?.openedOn;
    const writable=ui.host.canWrite() && typeof ui.G.markPracticeOpen==='function';
    const candles=g.homeJourney.chapters.map(c=>window.MMCompanionRoad.candleSVG('finish-'+c.id,true,false)).join('');
    const milestones=g.tiles.map(t=>'<li><span>'+esc(t.label)+'</span><span aria-label="Complete">&#10003;</span></li>').join('');
    return '<section class="le-finish"><h2>Your opening plan is complete</h2><div class="le-candles" aria-label="All 7 candles lit">'+candles+'</div><ul>'+milestones+'</ul><form data-opening-form>'+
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
  /* The tab (Build 162): the view switch, the four milestones as tabs, then the open milestone. The milestone's own
     name is the page title; there is no header repeating the tab name. */
  ui.screens.milestone=g=>{
    if(g.roadmap.complete && pane==='roadmap' && !tileId)return ui.page(finish(g));
    const views='<div data-category-filter role="group" aria-label="Milestone views" class="cx-segments">'+['roadmap','safety'].map(k=>'<button type="button" data-cx="pane" data-id="'+k+'" aria-pressed="'+(pane===k)+'">'+(k==='roadmap'?'Launch milestones':'Service Safety')+'</button>').join('')+'</div>';
    if(pane==='safety')return ui.page(views+ui.openingSafety(g));
    const id=current(g);
    return ui.page(views+pillars(g,id)+list(g,id)+followUps(g,id));
  };
  /* My Milestone retired into My Road (Build 165, the founder's dial-pad brief). Everything that opened a milestone
     opens My Road on that candle, scrolled to its steps. */
  ui.openLaunchTile = (id, after) => ui.openRoad(id, () => {
    const steps=id && document.querySelector('.mr-chapter[data-chapter="'+id+'"]');
    if(steps)steps.scrollIntoView({block:'start'});
    after?.();
  });
  ui.chapterFollowUps=followUps;
  ui.finishCard=finish;
  ui.actions.pane=id=>{pane=id==='safety'?'safety':'roadmap';ui.host.refresh()};
  // A milestone tab only selects (Build 162): there is always one milestone open. An empty id is the default one.
  ui.actions.tile=id=>{
    if(id && !ui.guide().tiles.some(t=>t.id===id))return;
    tileId=id||'';pane='roadmap';ui.host.refresh();
    document.querySelector('.mt-pillar[aria-pressed=true]')?.focus({preventScroll:true});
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
  ui.review=(r,pane,g)=>{const help=reviewHelp(pane,g);return '<section class="cx-review"><h2>Review my numbers</h2><p>'+(r.current?'Reviewed '+esc(ui.date(r.reviewedOn))+'.':r.message?esc(r.message):!r.canReview?help.text:r.stale?'Your opening costs are now more than your opening budget. Look them over, then mark them reviewed.':r.changed?'Updated since your review on '+esc(ui.date(r.reviewedOn))+'.':'Review this version of your costs and menu figures to light your Money candle.')+'</p>'+(r.canReview&&!r.current?button('Mark numbers reviewed','review',r.rev):!r.current&&r.paused?'<button class="cx-button primary" data-act="tab" data-v="myMenu">Open My Menu →</button>':!r.current&&!r.canReview&&!r.paused?help.action:'')+'</section>'};
  ui.actions.review=rev=>{
    if(!ui.host.canWrite())return;
    const r=ui.guide().money.review;
    if(r.rev===rev&&r.canReview&&!r.current)ui.host.change(p=>ui.G.reviewMoney(p,ui.K,rev,ui.host.today(),r.over));
    ui.host.refresh();
  };
})(window.MMConnected);


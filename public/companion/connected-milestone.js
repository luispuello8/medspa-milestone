/* My Milestone: the four photo tiles are the only filter, and one list sits under them.
   Nothing is listed twice. With no tile chosen the list is the engine's recommended order; with a tile chosen it is
   that tile's open steps, under the engine's own groups. This week lives on Today: a row's pill puts a step on it.
   Opening a row goes to the original step, decision or requirement. */
(function (ui) {
  'use strict';
  const {button,esc}=ui;
  let tileId='', pane='roadmap', showAll=false;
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
    const here=item.week===g.desk.weekOf;
    const pill=live(item)?'<button type="button" class="cx-week'+(here?' on':'')+'" data-cx="week" data-id="'+esc(item.id)+'" aria-pressed="'+here+'" aria-label="'+esc((here?'On your week. Remove: ':'Add to this week: ')+item.title)+'">'+(here?'✓ On this week':'+ This week')+'</button>':'';
    return '<div class="cx-row'+(item.waitsOn?.length && !item.done?' cx-queued':'')+'"><button type="button" class="cx-row-main" data-act="week-item" data-v="'+esc(item.id)+'"><span class="cx-box'+(item.done?' done':item.state==='waiting'?' waiting':'')+'" aria-hidden="true">'+(item.done?'✓':item.waitsOn?.length?'↳':'')+'</span><span class="cx-row-text"><strong>'+esc(item.title)+'</strong><small>'+esc(helper(item,g,where))+'</small></span></button>'+pill+'</div>';
  }
  const sub=label=>'<h3 class="cx-sub">'+esc(label)+'</h3>';
  function tiles(g){
    return '<div class="cx-tiles">'+g.tiles.map(t=>'<button class="cx-tile'+(t.id===tileId?' selected':'')+'" data-cx="tile" data-id="'+esc(t.id)+'" aria-pressed="'+(t.id===tileId)+'">'+(art[t.id]?'<img src="/images/'+art[t.id]+'" alt="">':'')+'<strong>'+esc(t.label)+'</strong><small>'+(t.state==='empty'?'No steps yet':esc(t.done)+' of '+esc(t.total)+' complete')+'</small><progress max="100" value="'+esc(t.percent)+'"></progress></button>').join('')+'</div>';
  }
  function followUps(g){
    const callbacks=g.roadmap.callbacks.filter(i=>!tileId || i.tile===tileId);
    if(!callbacks.length)return '';
    // One row per party (Claude, Build 116): the button carries that follow-up's key.
    const entry=r=>'<div class="ms-callback"><span><strong>'+esc(r.subject || r.title)+'</strong><small>'+esc([r.targetLabel,r.tileLabel].filter(Boolean).join(' · '))+' · '+(r.overdue?'Overdue since ':'')+esc(ui.date(r.date))+'</small></span>'+button('Log reply','callbackReply',r.key)+'</div>';
    return '<section class="cx-card ms-callbacks"><h2>Follow up</h2>'+entry(callbacks[0])+
      (callbacks.length>1?'<details><summary>'+esc(callbacks.length-1)+' more follow-ups</summary>'+callbacks.slice(1).map(entry).join('')+'</details>':'')+'</section>';
  }
  /* The one list. */
  function list(g){
    const tile=g.tiles.find(t=>t.id===tileId),byId=new Map(g.roadmap.items.map(i=>[i.id,i]));
    const pick=ids=>ids.map(id=>byId.get(id)).filter(Boolean);
    if(tile){
      const select='<label class="ms-chapter-picker"><span>Chapter</span><select data-ms-chapter>'+g.tiles.map(t=>'<option value="'+esc(t.id)+'"'+(t.id===tile.id?' selected':'')+'>'+esc(t.label)+'</option>').join('')+'</select></label>';
      const open=pick(tile.items).filter(live),grouped=new Set(tile.groups.flatMap(gr=>gr.items));
      const groups=tile.groups.map(gr=>{const rows=pick(gr.items).filter(live);return rows.length?sub(gr.label)+rows.map(i=>row(i,g)).join(''):''}).join('');
      const rest=open.filter(i=>!grouped.has(i.id));
      const jump=open.length?'<label class="ms-task-picker"><span>Open a task</span><select data-ms-task><option value="">Choose a task</option>'+open.map(i=>'<option value="'+esc(i.id)+'">'+esc(i.title)+'</option>').join('')+'</select></label>':'';
      const count=[tile.open?tile.open+' open':'',tile.waiting?tile.waiting+' waiting':''].filter(Boolean).join(' · ');
      return '<section class="cx-card cx-list"><button type="button" class="cx-back" data-cx="tile" data-id="">← All recommended</button><div class="ms-pickers">'+select+jump+'</div>'+ui.lockedContext(g)+(tile.id==='space'&&ui.suitesCard?ui.suitesCard(g):'')+(tile.id==='space'?ui.stagingBar(g):'')+
        '<p>'+(open.length?esc(count)+' · Tap a row for details':tile.state==='empty'?'Your plan has no steps in this milestone yet.':'Every step in this milestone is done.')+'</p>'+
        groups+(groups&&rest.length?sub('Also in this milestone'):'')+rest.map(i=>row(i,g)).join('')+'</section>';
    }
    const recommendations=g.recommended.filter(i=>!i.followUp),first=recommendations[0],few=recommendations.slice(0,3),shown=showAll?recommendations:few,waiting=pick(g.roadmap.waiting).filter(i=>!i.followUp);
    return '<section class="cx-card cx-list"><h2>Recommended order</h2>'+
      (first?'<p>Why first: '+esc(first.whyFirst||first.why)+'</p>'+shown.map((i,at)=>row(i,g,{all:true,first:at===0})).join('')+
        (recommendations.length>few.length?'<button type="button" class="cx-more" data-cx="more" aria-expanded="'+showAll+'">'+(showAll?'Show fewer steps':'Show all recommended steps')+'</button>':''):'<p>No steps to start right now.</p>')+
      (waiting.length?sub('Waiting for a response')+waiting.map(i=>row(i,g,{all:true})).join(''):'')+'</section>';
  }
  function overviewPicker(g){
    const options=items=>items.map(i=>'<option value="'+esc(i.id)+'">'+esc(i.title)+'</option>').join('');
    const records=g.roadmap.records.length?'<optgroup label="Practice records">'+options(g.roadmap.records)+'</optgroup>':'';
    const groups=g.tiles.map(t=>'<optgroup label="'+esc(t.label)+'">'+options(g.roadmap.items.filter(i=>i.tile===t.id && live(i)))+'</optgroup>').join('');
    return '<label class="ms-jump"><span>Find a task</span><select data-ms-task><option value="">Choose from your plan</option><optgroup label="Opening plan">'+g.homeJourney.chapters.slice(0,3).map(c=>'<option value="chapter/'+esc(c.id)+'">'+esc(c.label)+'</option>').join('')+'</optgroup>'+groups+records+'</select></label>';
  }
  const completed=g=>g.completedSteps.length?'<details class="cx-card cx-done"><summary>Completed &amp; credited steps'+(g.foundation.creditedCount?' ('+esc(g.foundation.creditedCount)+' from My Profile)':'')+'</summary>'+g.completedSteps.map(i=>row(i,g,{all:true})).join('')+'</details>':'';
  const quiet=(label,tab)=>'<button type="button" data-cx="tab" data-id="'+tab+'">'+esc(label)+'</button>';
  // No picture header here (the founder, December 3): a phone has little room, and the tab already says where she is.
  ui.screens.milestone=g=>ui.page('<h1>My Milestone</h1>'+ui.readiness(g)+
    '<div class="cx-segments">'+['roadmap','safety'].map(k=>'<button type="button" data-cx="pane" data-id="'+k+'" aria-pressed="'+(pane===k)+'">'+(k==='roadmap'?'Launch milestones':'Service Safety')+'</button>').join('')+'</div>'+
    (pane==='safety'?ui.openingSafety(g):(tileId?'':overviewPicker(g)+tiles(g))+followUps(g)+list(g)+completed(g))+'<div class="cx-quiet">'+quiet('Practice profile','practice')+quiet('Milestone journey','journey')+'</div>');
  /* The Launch Blueprint card. It sits on Today, as what her candles lead to. */
  ui.blueprintCard=g=>'<section class="cx-blueprint"><h2>Launch Blueprint</h2><p>'+(g.blueprint.ready?'Your current opening plan is ready.':'Your opening plan so far, including the details still to fill in.')+'</p>'+button('Preview my Blueprint','blueprint')+'</section>';
  ui.openLaunchTile = (id, after) => {
    pane='roadmap'; tileId=id; showAll=false;
    ui.host.showTab('milestone', after);
  };
  ui.actions.pane=id=>{pane=id==='safety'?'safety':'roadmap';ui.host.refresh()};
  ui.actions.tile=id=>{
    tileId=tileId===id?'':id;showAll=false;ui.host.refresh();
    const target=tileId?document.querySelector('.cx-back'):document.querySelector('.cx-tile');
    if(target)target.focus({preventScroll:true});
  };
  document.addEventListener('change',event=>{
    if(event.target.matches('[data-ms-task]') && event.target.value){
      const id=event.target.value;event.target.value='';
      if(id.startsWith('chapter/'))ui.actions.homeChapter(id.slice(8));
      else window.MMWeekDesk.detail(ui.host,id);
      return;
    }
    if(!event.target.matches('[data-ms-chapter]'))return;
    tileId=event.target.value;showAll=false;ui.host.refresh();
    document.querySelector('[data-ms-chapter]')?.focus({preventScroll:true});
  });
  ui.actions.more=()=>{showAll=!showAll;ui.host.refresh()};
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
  ui.review=(r,pane,g)=>{const help=reviewHelp(pane,g);return '<section class="cx-review"><h2>Review my numbers</h2><p>'+(r.current?'Reviewed '+esc(ui.date(r.reviewedOn))+'.':r.message?esc(r.message):!r.canReview?help.text:r.stale?'Your figures have changed since your last review.':'Review this version of your costs and menu figures to light your Money candle.')+'</p>'+(r.canReview&&!r.current?button('Mark numbers reviewed','review',r.rev):!r.current&&r.paused?'<button class="cx-button primary" data-act="tab" data-v="myMenu">Lock menu to review numbers →</button>':!r.current&&!r.canReview&&!r.paused?help.action:'')+'</section>'};
  ui.actions.review=rev=>{
    if(!ui.host.canWrite())return;
    const r=ui.guide().money.review;
    if(r.rev===rev&&r.canReview&&!r.current)ui.host.change(p=>ui.G.reviewMoney(p,ui.K,rev,ui.host.today()));
    ui.host.refresh();
  };
})(window.MMConnected);


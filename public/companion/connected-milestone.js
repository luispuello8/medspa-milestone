/* The roadmap, safety records and Blueprint use the same guide as Today.
   Opening a roadmap item goes to the original step, decision or requirement. */
(function (ui) {
  'use strict';
  const {button,esc}=ui;
  let tileId='', pane='roadmap';
  const art={business:'hero.jpg',space:'location.jpg',digital:'technology.jpg',vendors:'suppliers.jpg'};
  function task(item){
    const status=item.state==='skipped'?'Does not apply':item.completionSource==='foundation'?'Credited from Foundation':item.done?'Completed':item.state==='waiting'?item.wait.label:item.week?'Week of '+ui.date(item.week):item.tileLabel;
    return '<button class="cx-task" data-act="week-item" data-v="'+esc(item.id)+'"><span class="cx-check'+(item.done?' done':'')+'" aria-hidden="true">'+(item.done?'✓':'')+'</span><span><strong>'+esc(item.title)+'</strong><small>'+esc(status)+'</small></span><span aria-hidden="true">›</span></button>';
  }
  function roadmap(g){
    const selected=g.tiles.find(t=>t.id===tileId),byId=new Map(g.roadmap.items.map(i=>[i.id,i]));
    const rows=ids=>ids.map(id=>byId.get(id)).filter(Boolean).map(task).join('');
    const tiles='<div class="cx-tiles">'+g.tiles.map(t=>'<button class="cx-tile'+(selected===t?' selected':'')+'" data-cx="tile" data-id="'+esc(t.id)+'" aria-pressed="'+(selected===t)+'">'+(art[t.id]?'<img src="/images/'+art[t.id]+'" alt="">':'')+'<strong>'+esc(t.label)+'</strong><small>'+(t.state==='empty'?'No steps yet':esc(t.done)+' of '+esc(t.total)+' complete')+'</small><progress max="100" value="'+esc(t.percent)+'"></progress></button>').join('')+'</div>';
    const suggested=g.recommended[0];
    const focus=selected?'<section class="cx-card cx-tile-steps"><h2>'+esc(selected.label)+'</h2>'+(selected.groups.length?selected.groups.map(gr=>'<h3>'+esc(gr.label)+'</h3>'+rows(gr.items)).join(''):rows(selected.items))+(selected.items.length?'':'<p>Your plan has no steps in this milestone yet.</p>')+button('All milestones','tile','')+'</section>':'';
    return tiles+focus+window.MMWeekDesk.card(ui.host,g)+
      '<section class="cx-card"><h2>Recommended order</h2>'+(suggested?'<p>'+esc(suggested.whyFirst||suggested.why)+'</p>'+g.recommended.slice(0,3).map(task).join('')+(g.recommended.length>3?'<details><summary>More recommended steps</summary>'+g.recommended.slice(3).map(task).join('')+'</details>':''):'<p>No steps to start right now.</p>')+'</section>'+
      (g.roadmap.waiting.length?'<section class="cx-card"><h2>Waiting for a response</h2>'+rows(g.roadmap.waiting)+'</section>':'')+
      (g.completedSteps.length?'<details class="cx-card"><summary>Completed and credited steps</summary>'+g.completedSteps.map(task).join('')+'</details>':'');
  }
  // No picture header here (the founder, December 3): a phone has little room, and the tab already says where she is.
  // The title stays for screen readers.
  ui.screens.milestone=g=>ui.page('<h1 class="cx-title">My Milestone</h1>'+
    '<div class="cx-segments"><button data-cx="pane" data-id="roadmap" aria-pressed="'+(pane==='roadmap')+'">Launch milestones</button><button data-cx="pane" data-id="safety" aria-pressed="'+(pane==='safety')+'">Service Safety</button></div>'+
    (pane==='safety'?ui.safety(g):roadmap(g))+'<section class="cx-card cx-blue"><h2>Launch Blueprint</h2><p>'+ (g.blueprint.ready?'Your current opening plan is ready.':'Your opening plan so far, including the details still to fill in.')+'</p>'+button('Preview my Blueprint','blueprint')+'</section><div class="cx-actions">'+button('My Practice','tab','practice')+button('View milestone journey','tab','journey')+'</div>');
  ui.actions.pane=id=>{pane=id==='safety'?'safety':'roadmap';ui.host.refresh()};
  ui.actions.tile=id=>{
    tileId=tileId===id?'':id;ui.host.refresh();
    if(tileId)document.querySelector('.cx-tile-steps')?.scrollIntoView({block:'nearest'});
  };
  ui.actions.date=()=>ui.form('Your opening date',ui.field('Target opening day','date',ui.guide().openingDate,'type="date"')+'<p>Leave this blank to plan without a date.</p>','Save date',f=>ui.host.change(p=>ui.G.setBlank(p,ui.K,'opening_date',f.get('date'))));
  ui.candles=g=>'<section class="cx-workspaces"><h2>Your four candles</h2><div class="cx-candle-list">'+g.candles.map(c=>'<button type="button" class="cx-candle '+esc(c.state)+'" data-cx="candle" data-id="'+esc(c.id)+'" aria-label="'+esc(c.label+', '+({lit:'complete',ember:'started',unlit:'not started'}[c.state]||c.state))+'">'+ui.host.candle(c.state==='lit','')+'<strong>'+esc(c.label)+'</strong><small>'+esc({lit:'Complete',ember:'Started',unlit:'Start'}[c.state]||c.state)+'</small></button>').join('')+'</div></section>';
  ui.actions.candle=id=>{
    if(id==='menu'&&!ui.guide().vision.saved)return ui.host.openServices();
    ui.host.showTab(id==='menu'?'myMenu':id);
  };
  ui.review=r=>'<section class="cx-review"><h2>Review my numbers</h2><p>'+(r.current?'Reviewed '+esc(ui.date(r.reviewedOn))+'.':r.stale?'Your figures have changed since your last review.':'Review this version of your costs and menu figures to light your Money candle.')+'</p>'+(r.canReview&&!r.current?button('Mark these numbers reviewed','review',r.rev):'')+'</section>';
  ui.actions.review=rev=>{
    if(!ui.host.canWrite())return;
    const r=ui.guide().money.review;
    if(r.rev===rev&&r.canReview&&!r.current)ui.host.change(p=>ui.G.reviewMoney(p,ui.K,rev,ui.host.today()));
    ui.host.refresh();
  };
})(window.MMConnected);


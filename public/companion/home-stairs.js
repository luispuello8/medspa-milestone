/* Today keeps browsing and task focus as navigation preferences. Progress comes from the guide. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  const icons = {services:'menu', menu:'mymenu', money:'money', business:'business', space:'space', digital:'digital', vendors:'suppliers'};
  const launchIds = ['business','space','digital','vendors'];
  const remember = (key, value) => ui.host.keep('home:'+key, value);
  const recall = key => ui.host.recall('home:'+key);
  let swipe = null;

  function focusChapter(id) {
    remember('focus', id);
    remember('window', launchIds.includes(id) ? 'launch' : 'plan');
    remember('review', '');
  }
  // Opening a task in a launch chapter marks that chapter begun (its candle reads Continue). Build 161: Today's plan
  // and the week sheet open tasks without a week-item button, so they say so here.
  ui.homeBegan=id=>{
    const tile=ui.guide().roadmap.items.find(item=>item.id===id)?.tile;
    if(launchIds.includes(tile))remember('began:'+tile,true);
  };
  ui.actions.focusHere=id=>{
    if(!launchIds.includes(id))return;
    focusChapter(id);
    ui.host.refresh();
  };
  ui.actions.homeChapter = id => {
    if (!Object.hasOwn(icons,id)) return;
    if (launchIds.includes(id)) ui.openLaunchTile(id);
    else ui.actions.candle(id);
  };
  /* Other tabs send her to a candle on My Road (Profits: Start Step 1 on Today; a milestone from Money or search).
     An empty id opens My Road where she left it. Build 165: this is also where My Milestone's links land. */
  ui.openRoad = (id, after) => {
    if (Object.hasOwn(icons,id)) { remember('window', launchIds.includes(id) ? 'launch' : 'plan'); remember('view', id); }
    ui.todayTab?.('journey');
    // After the tab's own scroll to the top (a same-tab show scrolls up once the callback returns).
    ui.host.showTab('today', () => { ui.host.refresh(); window.scrollTo?.(0, 0); if (after) requestAnimationFrame(after); });
  };
  ui.actions.todayChapter = id => { if (launchIds.includes(id)) ui.openRoad(id); };
  function browse(target, review = '') {
    remember('window', target);
    remember('review', review);
    ui.host.refresh();
    document.querySelector('.hs-window [aria-pressed=true]')?.focus({preventScroll:true});
  }
  ui.actions.homeWindow = target => browse(target, target==='plan' ? ui.guide().homeJourney.review[0] : '');
  // On the Candle Journey a tap shows that candle: what she decided there and what is still open (Build 121).
  ui.actions.journeyCandle = id => {
    if (!Object.hasOwn(icons,id)) return;
    remember('view', id); ui.host.refresh();
    document.querySelector('.hs-pillar[aria-pressed=true]')?.focus({preventScroll:true});
  };
  // The normal week-item handler opens the exact row. Queuing and completing use separate controls.
  document.addEventListener('click', event => {
    const task=event.target.closest('[data-act="week-item"]');
    if (!task) return;
    const tile=task.dataset.homeTask || ui.guide().roadmap.items.find(item=>item.id===task.dataset.v)?.tile;
    if (!launchIds.includes(tile)) return;
    remember('began:'+tile, true);
    if (task.dataset.homeTask) queueMicrotask(()=>ui.host.refresh());
  }, true);
  document.addEventListener('touchstart', event => {
    const hero=event.target.closest('.hs-dial');
    swipe=hero && event.touches.length===1 ? event.touches[0] : null;
  },{passive:true});
  document.addEventListener('touchend', event => {
    if (!swipe) return;
    const end=event.changedTouches[0], dx=end.clientX-swipe.clientX, dy=end.clientY-swipe.clientY;
    swipe=null;
    if (Math.abs(dx)>45 && Math.abs(dx)>1.5*Math.abs(dy)) browse(dx<0?'launch':'plan');
  },{passive:true});
  document.addEventListener('touchcancel',()=>{swipe=null});

  /* The candle dial (Build 165, the founder's "Compact Espresso Candle Dial-Pad", December 9). Four candles at a
     time, each a button with a small flame, a short name, its steps done and a thin bar. Only the four launch
     chapters have step counts; the three plan chapters say Lit, Started or To do, never a made-up number. */
  const SHORT={services:'Services',menu:'Menu',money:'Money',business:'Business',space:'Space',vendors:'Vendors',digital:'Opening'};
  const FLAME={
    unlit:'<svg viewBox="0 0 18 24" width="16" height="22" aria-hidden="true"><rect x="8.3" y="9" width="1.4" height="4.5" rx=".7" fill="#8c7b74"/><rect x="5.5" y="13.5" width="7" height="9" rx="2" fill="#6e5d57"/></svg>',
    lit:glow=>'<svg viewBox="0 0 18 24" width="18" height="24" aria-hidden="true"><g class="hs-fire"><ellipse cx="9" cy="9.5" rx="7" ry="6.5" fill="#e6a954" opacity="'+glow+'"/><path d="M9 1.5c2.4 3.3 3.6 5.9 3.6 8.3 0 2.2-1.6 3.7-3.6 3.7s-3.6-1.5-3.6-3.7c0-2.4 1.2-5 3.6-8.3z" fill="#e6a954"/><path d="M9 4.8c1.2 2 2 3.6 2 5.1 0 1.3-.9 2.3-2 2.3s-2-1-2-2.3c0-1.5.8-3.1 2-5.1z" fill="#fff4cc"/></g><rect x="5.5" y="13.8" width="7" height="9" rx="2" fill="#fbf3e8"/></svg>'
  };
  function pillar(c, focus, review, viewed, g) {
    const lit=c.state==='lit', active=c.id===focus && !lit, ember=c.state==='ember';
    const working=recall('began:'+c.id) || c.begun;
    const badge=review===c.id ? (c.id==='menu'?'Review menu':'Review services') : working?'Continue':'Start';
    const tile=launchIds.includes(c.id) ? (g.tiles||[]).find(t=>t.id===c.id) : null;
    const total=tile?.total||0, done=Math.min(tile?.done||0,total);
    const started=!lit && (ember || done>0 || working);
    const state=lit?'complete':started?'started':'unlit';
    const count=lit?'Lit ✓':tile&&total?done+'/'+total:started?'Started':'To do';
    const spoken=lit?'':tile&&total?', '+done+' of '+total+' steps done':'';
    const pct=lit?100:tile&&total?Math.round(100*done/total):0;
    const bar=lit||(tile&&total)?'<span class="hs-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span>':'<span class="hs-bar is-blank" aria-hidden="true"></span>';
    return '<button type="button" class="hs-pillar'+(lit?' is-done':'')+(started?' is-started':'')+(active?' is-current':'')+'" data-cx="journeyCandle" data-id="'+c.id+'" aria-pressed="'+(c.id===viewed)+'" aria-label="'+esc(c.label+', '+state+spoken+(active?', '+badge:''))+'"'+(active?' aria-current="step"':'')+'>'+
      '<span class="hs-flame">'+(lit?FLAME.lit(.45):started?FLAME.lit(.24):FLAME.unlit)+'</span>'+
      '<strong>'+esc(SHORT[c.id]||c.label)+'</strong><span class="hs-count">'+esc(count)+'</span>'+bar+'</button>';
  }
  ui.homeStairs = (g, view = '') => {
    const j=g.homeJourney, done=j.lit===7, planning=j.planningComplete;
    const stored=recall('phase');
    let windowId=recall('window') || (planning?'launch':'plan');
    if (planning && stored!=='launch') {
      windowId='launch'; remember('window',windowId); remember('review','');
    }
    if (stored!==(planning?'launch':'plan')) remember('phase',planning?'launch':'plan');
    const launch=windowId==='launch', review=(!launch && j.review.includes(recall('review'))) ? recall('review') : '';
    const chosen=j.chapters.find(c=>c.id===recall('focus') && c.state!=='lit');
    const focus=chosen?.id || j.suggested;
    const segment=(id,label)=>`<button type="button" data-cx="homeWindow" data-id="${id}" aria-pressed="${(id==='launch')===launch}" aria-label="Candles ${id==='launch'?'4 to 7':'1 to 4'}">${label}</button>`;
    const windowButton=`<div class="hs-window" role="group" aria-label="Which candles to show">${segment('plan','01–04')}${segment('launch','04–07')}</div>`;
    const shown=j.chapters.slice(launch?3:0,launch?7:4);
    const viewed=(shown.find(c=>c.id===view) || shown.find(c=>c.id===focus) || shown.find(c=>c.state!=='lit') || shown[0]).id;
    ui.homeStairs.viewed=viewed;
    const date=g.openingDate?'Launch '+esc(ui.host.fmt(g.openingDate,'short')):'Set launch date';
    // The pace shows only when it needs her: behind her date (the founder: the dial stays one calm line).
    const behind=!done && g.openingDate && g.pace?.status==='behind' && g.pace.text;
    // Build 175: Candle 00 (My Foundation) sits above the seven as one slim line (foundation-00.js).
    return '<section class="hs-dial" aria-label="Your launch journey">'+(ui.foundation00Badge?ui.foundation00Badge(g):'')+'<div class="hs-dial-top">'+
      '<p class="hs-facts"><b>'+j.lit+'/7 lit'+(done?' ✓':'')+'</b><span aria-hidden="true">·</span><span aria-label="Readiness '+j.readiness+' of 100">'+j.readiness+'/100</span><span aria-hidden="true">·</span><button type="button" class="hs-launch" data-cx="date">'+date+'</button></p>'+
      windowButton+'</div>'+
      (behind?'<button type="button" class="hs-pace" data-tone="behind" data-cx="date">'+esc(g.pace.text)+' <span aria-hidden="true">›</span></button>':'')+
      '<div class="hs-stairs" role="group" aria-label="Chapters '+(launch?'4 to 7':'1 to 4')+'">'+shown.map(c=>pillar(c,focus,review,viewed,g)).join('')+'</div></section>';
  };
})(window.MMConnected);

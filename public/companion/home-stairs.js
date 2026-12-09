/* Today keeps browsing and task focus as navigation preferences. Progress comes from the guide. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  const art = window.MMCompanionRoad;
  const icons = {services:'menu', menu:'mymenu', money:'money', business:'business', space:'space', digital:'digital', vendors:'suppliers'};
  const launchIds = ['business','space','digital','vendors'];
  const remember = (key, value) => ui.host.keep('home:'+key, value);
  const recall = key => ui.host.recall('home:'+key);
  let previousWindow = '', swipe = null;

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
  // Other tabs send her to a launch chapter on Today (Profits: Start Step 1 on Today).
  ui.actions.todayChapter = id => {
    if (!launchIds.includes(id)) return;
    remember('window','launch');
    remember('view', id); ui.todayTab?.('journey');
    ui.host.showTab('today');
    window.scrollTo?.(0, 0);
  };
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
    const hero=event.target.closest('.hs-hero');
    swipe=hero && event.touches.length===1 ? event.touches[0] : null;
  },{passive:true});
  document.addEventListener('touchend', event => {
    if (!swipe) return;
    const end=event.changedTouches[0], dx=end.clientX-swipe.clientX, dy=end.clientY-swipe.clientY;
    swipe=null;
    if (Math.abs(dx)>45 && Math.abs(dx)>1.5*Math.abs(dy)) browse(dx<0?'launch':'plan');
  },{passive:true});
  document.addEventListener('touchcancel',()=>{swipe=null});

  function pillar(c, focus, review, slot, viewed) {
    const lit=c.state==='lit', active=c.id===focus && !lit, ember=c.state==='ember';
    const working=recall('began:'+c.id) || c.begun;
    const badge=review===c.id ? (c.id==='menu'?'Review menu':'Review services') : working?'Continue':'Start';
    const state=lit?'complete':ember?'started':'unlit';
    return `<button type="button" class="cinema-tier hs-pillar ${lit?'is-done':''} ${ember?'is-started':''} ${active?'is-current':''}" style="--slot:${slot}" data-cx="journeyCandle" data-id="${c.id}" aria-pressed="${c.id===viewed}" aria-label="${esc(c.label+', '+state+(active?', '+badge:''))}" ${active?'aria-current="step"':''}>
      <span class="hs-wax">${art.candleSVG('chapter-'+c.id,lit||ember,false)}${active?'<b class="hs-badge">'+badge+'</b>':''}</span>
      <svg class="hs-icon" viewBox="0 0 24 24" aria-hidden="true">${art.icons[icons[c.id]]}</svg>
      <strong>${esc(c.label)}</strong><span class="hs-index">${c.n}${lit?' <i>✓</i>':''}</span></button>`;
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
    const segment=(id,label)=>`<button type="button" data-cx="homeWindow" data-id="${id}" aria-pressed="${(id==='launch')===launch}">${label}</button>`;
    const windowButton=`<div class="hs-window ${j.review.length?'review':''}" role="group" aria-label="Which candles to show">${segment('plan','01–04')}${segment('launch','04–07')}</div>`;
    const shown=j.chapters.slice(launch?3:0,launch?7:4);
    const viewed=(shown.find(c=>c.id===view) || shown.find(c=>c.id===focus) || shown.find(c=>c.state!=='lit') || shown[0]).id;
    ui.homeStairs.viewed=viewed;
    const changed=previousWindow && previousWindow!==windowId;
    previousWindow=windowId;
    const left=g.feasibility?.daysLeft, count=!g.openingDate||g.weeksToOpening==null?'':left!=null&&left<14?left+(left===1?' day':' days'):g.weeksToOpening+' wks';
    const pace=done?'Launch plan complete':[count,g.pace.text].filter(Boolean).join(' · ');
    const label='<span class="hs-kicker">Your launch journey</span>';
    return `<section class="hs-hero ${changed?'glide-'+windowId:''}" aria-label="Your launch journey">
      <div class="hs-top">${label+windowButton}</div>
      <h2>Your road<br>to <em>opening.</em></h2>
      <p class="road-intro">${j.lit} of 7 candles lit${done?' ✓':'.'}</p>
      <div class="hs-date"><button data-cx="date">${g.openingDate?'Target: '+esc(ui.host.fmt(g.openingDate,'short'))+' ›':'Set opening date ›'}</button>
      ${pace?'<button class="hs-pace" data-tone="'+esc(done?'on-track':g.pace.status)+'" data-cx="date">✦ '+esc(pace)+'</button>':''}</div>
      ${art.roomArt}<div class="cinema-staircase is-four hs-stairs" role="group" aria-label="Chapters ${launch?'4 to 7':'1 to 4'}">${shown.map((c,i)=>pillar(c,focus,review,i,viewed)).join('')}</div>
      <small class="hs-foot">Tap a candle to see what is coming up next</small></section>`;
  };
})(window.MMConnected);

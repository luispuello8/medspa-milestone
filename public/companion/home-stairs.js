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
  ui.actions.homeChapter = id => {
    if (!Object.hasOwn(icons,id)) return;
    focusChapter(id);
    if (launchIds.includes(id)) ui.openLaunchTile(id);
    else ui.actions.candle(id);
  };
  // Other tabs send her to a launch chapter on Today (Profits: Start Step 1 on Today).
  ui.actions.todayChapter = id => {
    if (!launchIds.includes(id)) return;
    focusChapter(id);
    ui.host.showTab('today',()=>{const road=document.querySelector('[data-launch-journey]');if(road)road.open=true;});
    window.scrollTo?.(0, 0);
  };
  function browse(target, review = '') {
    remember('window', target);
    remember('review', review);
    ui.host.refresh();
    document.querySelector('.hs-window')?.focus({preventScroll:true});
  }
  ui.actions.homeWindow = target => browse(target, target==='plan' ? ui.guide().homeJourney.review[0] : '');
  // The normal week-item handler opens the exact row. Queuing and completing use separate controls.
  document.addEventListener('click', event => {
    const task=event.target.closest('[data-act="week-item"]');
    if (!task) return;
    const tile=task.dataset.homeTask || ui.guide().roadmap.items.find(item=>item.id===task.dataset.v)?.tile;
    if (!launchIds.includes(tile)) return;
    focusChapter(tile);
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

  function pillar(c, focus, review, slot) {
    const lit=c.state==='lit', active=c.id===focus && !lit, ember=c.state==='ember';
    const working=recall('began:'+c.id) || c.begun;
    const badge=review===c.id ? (c.id==='menu'?'Review menu':'Review services') : working?'Continue':'Start';
    const state=lit?'complete':ember?'started':'unlit';
    return `<button type="button" class="cinema-tier hs-pillar ${lit?'is-done':''} ${ember?'is-started':''} ${active?'is-current':''}" style="--slot:${slot}" data-cx="homeChapter" data-id="${c.id}" aria-label="${esc(c.label+', '+state+(active?', '+badge:''))}" ${active?'aria-current="step"':''}>
      <span class="hs-wax">${art.candleSVG('chapter-'+c.id,lit||ember,false)}${active?'<b class="hs-badge">'+badge+'</b>':''}</span>
      <svg class="hs-icon" viewBox="0 0 24 24" aria-hidden="true">${art.icons[icons[c.id]]}</svg>
      <strong>${esc(c.label)}</strong><span class="hs-index">${c.n}${lit?' <i>✓</i>':''}</span></button>`;
  }
  ui.homeStairs = g => {
    const j=g.homeJourney, done=j.lit===7, planning=j.planningComplete;
    const stored=recall('phase');
    let windowId=recall('window') || (planning?'launch':'plan');
    if (planning && stored!=='launch') {
      windowId='launch'; remember('window',windowId); remember('review','');
    }
    if (stored!==(planning?'launch':'plan')) remember('phase',planning?'launch':'plan');
    const launch=windowId==='launch', review=(!launch && j.review.includes(recall('review'))) ? recall('review') : '';
    const chosen=j.chapters.find(c=>c.id===recall('focus') && c.state!=='lit');
    const focus=review || chosen?.id || j.suggested;
    const returnTo=j.chapters.find(c=>c.id===chosen?.id && launchIds.includes(c.id));
    const control=launch ? (j.review.length?'‹ '+j.review.length+' to review':planning?'‹ 3 earlier lit ✓':'‹ Earlier chapters') : returnTo?'Continue · '+returnTo.label+' ›':'Launch steps ›';
    const windowButton=`<button type="button" class="hs-window ${launch&&j.review.length?'review':''}" data-cx="homeWindow" data-id="${launch?'plan':'launch'}">${esc(control)}</button>`;
    const changed=previousWindow && previousWindow!==windowId;
    previousWindow=windowId;
    const pace=done?'Launch plan complete':[g.openingDate && g.weeksToOpening!=null?g.weeksToOpening+' wks':'',g.pace.text].filter(Boolean).join(' · ');
    const label='<span class="hs-kicker">Your launch journey</span>';
    return `<section class="hs-hero ${changed?'glide-'+windowId:''}" aria-label="Your launch journey">
      <div class="hs-top">${launch?windowButton+label:label+windowButton}</div>
      <h2>Your road<br>to <em>opening.</em></h2>
      <p class="road-intro">${j.lit} of 7 candles lit${done?' ✓':'.'}</p>
      <div class="hs-date"><button data-cx="date">${g.openingDate?'Target: '+esc(ui.host.fmt(g.openingDate,'short'))+' ›':'Set opening date ›'}</button>
      ${pace?'<button class="hs-pace" data-tone="'+esc(done?'on-track':g.pace.status)+'" data-cx="date">✦ '+esc(pace)+'</button>':''}</div>
      ${art.roomArt}<div class="cinema-staircase is-four hs-stairs" role="group" aria-label="Chapters ${launch?'4 to 7':'1 to 4'}">${j.chapters.slice(launch?3:0,launch?7:4).map((c,i)=>pillar(c,focus,review,i)).join('')}</div>
      <small class="hs-foot">Tap a candle to open that part of your plan</small></section>`;
  };
})(window.MMConnected);

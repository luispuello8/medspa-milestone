/* Today keeps browsing and task focus as navigation preferences. Progress comes from the guide. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  const icons = {services:'menu', menu:'mymenu', money:'money', business:'business', space:'space', digital:'digital', vendors:'suppliers'};
  const launchIds = ['business','space','digital','vendors'];
  const remember = (key, value) => ui.host.keep('home:'+key, value);
  const recall = key => ui.host.recall('home:'+key);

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
  /* The candle card (Build 165's dial; Build 180, Lu, December 9). "lets just focus the card just being the candle so
     they can be nice big"; then "foundation should be the first card that once they complete it has a nice check mark
     animation after the ceremony and wipes it from the list and goes into a nice little collapse completed so the more
     you finish the more the candle goes away. I shouldn't have to see a candle that is done".
     So the card is: "Up next" and the candle she is on, the candles still to light (00 Foundation first, then the seven,
     big, two rows at most), and one folded "Completed" row for the lit ones. A candle that lit since she last looked
     plays its moment once on this device: its tile glows, a check draws, it folds away, the others glide into place and
     Completed counts it. How far she is in each candle stays in its spoken label, not in small text on the card.
     The launch date and "A bit behind" are on Today (today.js). */
  const SHORT={services:'Services',menu:'Menu',money:'Money',business:'Business',space:'Space',vendors:'Vendors',digital:'Opening'};
  const FLAME={
    unlit:'<svg viewBox="0 0 18 24" width="16" height="22" aria-hidden="true"><rect x="8.3" y="9" width="1.4" height="4.5" rx=".7" fill="#8c7b74"/><rect x="5.5" y="13.5" width="7" height="9" rx="2" fill="#6e5d57"/></svg>',
    lit:glow=>'<svg viewBox="0 0 18 24" width="18" height="24" aria-hidden="true"><g class="hs-fire"><ellipse cx="9" cy="9.5" rx="7" ry="6.5" fill="#e6a954" opacity="'+glow+'"/><path d="M9 1.5c2.4 3.3 3.6 5.9 3.6 8.3 0 2.2-1.6 3.7-3.6 3.7s-3.6-1.5-3.6-3.7c0-2.4 1.2-5 3.6-8.3z" fill="#e6a954"/><path d="M9 4.8c1.2 2 2 3.6 2 5.1 0 1.3-.9 2.3-2 2.3s-2-1-2-2.3c0-1.5.8-3.1 2-5.1z" fill="#fff4cc"/></g><rect x="5.5" y="13.8" width="7" height="9" rx="2" fill="#fbf3e8"/></svg>'
  };
  const CHECK='<span class="hs-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.3 4.3L19 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg></span>';
  // The moment a candle lights: 2.8 s (glow, check at about 1.3 s, fold away from 2 s). foundation-00.js draws Candle 00
  // with the same hooks, so its moment follows the ceremony's flight to it.
  const FINISH_MS=2800, finishing=new Map();
  const still=()=>!!ui.host.reduceMotion || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  ui.homeStairs = (g, view) => draw(g, view || '');
  ui.homeStairs.finish=at=>({cls:' is-finishing', style:' style="--at:-'+Math.max(0,Math.round(at))+'ms"', check:CHECK});
  // Candle 00 first, then the seven.
  const candles=g=>(ui.foundation00Badge && ui.foundation00 ? [{id:'foundation', lit:ui.foundation00.isLit()}] : [])
    .concat(g.homeJourney.chapters.map(c=>({id:c.id, label:c.label, lit:c.state==='lit', c})));
  /* Today notes what is lit the first time she lands, so a candle she lights before her first look at My Road (Candle 00
     from Today's card) still plays its moment there. It never plays one itself. */
  ui.homeStairs.seen=g=>{ if (!recall('lit')) remember('lit', ','+candles(g).filter(x=>x.lit).map(x=>x.id).join(',')); };
  function pillar(c, focus, review, viewed, g, fin) {
    const lit=c.state==='lit', active=c.id===focus && !lit, ember=c.state==='ember';
    const working=recall('began:'+c.id) || c.begun;
    const badge=review===c.id ? (c.id==='menu'?'Review menu':'Review services') : working?'Continue':'Start';
    const tile=launchIds.includes(c.id) ? (g.tiles||[]).find(t=>t.id===c.id) : null;
    const total=tile?.total||0, done=Math.min(tile?.done||0,total);
    const started=!lit && (ember || done>0 || working);
    const state=fin?'just lit':lit?'complete':started?'started':'unlit';
    const spoken=lit?'':tile&&total?', '+done+' of '+total+' steps done':'';
    const pct=lit?100:tile&&total?Math.round(100*done/total):0;
    const bar=lit||(tile&&total)?'<span class="hs-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span>':'<span class="hs-bar is-blank" aria-hidden="true"></span>';
    return '<button type="button" class="hs-pillar'+(lit?' is-done':'')+(started?' is-started':'')+(active?' is-current':'')+(fin?fin.cls:'')+'" data-candle="'+c.id+'" data-cx="journeyCandle" data-id="'+c.id+'" aria-pressed="'+(c.id===viewed)+'" aria-label="'+esc(c.label+', '+state+spoken+(active?', '+badge:''))+'"'+(active?' aria-current="step"':'')+(fin?fin.style:'')+'>'+
      '<span class="hs-flame">'+(lit?FLAME.lit(.45):started?FLAME.lit(.24):FLAME.unlit)+'</span>'+
      '<strong>'+esc(SHORT[c.id]||c.label)+'</strong>'+bar+(fin?fin.check:'')+'</button>';
  }
  // Which candles lit since she last saw the card (this device). The first look celebrates nothing; a candle that went
  // out (her numbers changed) is forgotten, so it plays again when it relights. While a sheet or the ceremony covers
  // the card nothing is counted, so the moment waits until she can see it.
  function settle(list) {
    if (document.documentElement.classList.contains('has-layer')) return;
    const lit=list.filter(x=>x.lit).map(x=>x.id), stored=recall('lit');
    if (stored) {
      const seen=new Set(String(stored).split(',').filter(Boolean)), now=performance.now();
      /* Build 227 (Lu, December 11: "it should be back on as a priority to finish"). A candle that went out is the
         priority again: forget the candle she had chosen, so the engine's order leads (Foundation first, then the
         first candle still to light). */
      if ([...seen].some(id=>!lit.includes(id))) { remember('focus', ''); remember('view', ''); }
      for (const id of lit) if (!seen.has(id)) {
        // Build 183: a candle she was looking at that has just lit is done; the steps below follow the next one.
        if (recall('view')===id) remember('view', '');
        if (finishing.has(id) || still()) continue;
        finishing.set(id, now);
        setTimeout(()=>fold(id), FINISH_MS);
      }
    }
    for (const id of [...finishing.keys()]) if (!lit.includes(id)) finishing.delete(id);
    remember('lit', ','+lit.join(','));
  }
  // The moment is over: draw the card without it, and let the others glide from where they were.
  function fold(id) {
    finishing.delete(id);
    const dial=document.querySelector('#stage .hs-dial');
    if (!dial) return;
    const before=new Map([...dial.querySelectorAll('[data-candle]')].map(el=>[el.dataset.candle, el.getBoundingClientRect()]));
    const tall=dial.offsetHeight;
    ui.host.refresh();
    const after=document.querySelector('#stage .hs-dial');
    if (!after) return;
    after.querySelector('.hs-done')?.classList.add('is-bump');
    if (still() || typeof after.animate!=='function') return;
    // The next candle slides into the front; the one after it fades in behind.
    for (const el of after.querySelectorAll('.hs-stairs [data-candle]')) {
      const a=before.get(el.dataset.candle), b=el.getBoundingClientRect();
      if (!a) el.animate([{opacity:0,transform:'translateX(18px) scale(.94)'},{opacity:1,transform:'none'}],{duration:460,delay:180,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
      else if (Math.abs(a.left-b.left)>1 || Math.abs(a.top-b.top)>1)
        el.animate([{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
    }
    const now=after.offsetHeight;
    if (Math.abs(now-tall)>1) {
      after.style.overflow='hidden';
      after.animate([{height:tall+'px'},{height:now+'px'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'}).onfinish=()=>{after.style.overflow='';};
    }
  }
  document.addEventListener('toggle', event=>{ if (event.target.matches?.('.hs-done')) remember('done-open', event.target.open?'1':''); }, true);
  function completed(done, viewed, alone) {
    if (!done.length) return '';
    const chip=x=>x.id==='foundation'
      ? '<button type="button" class="hs-done-chip f00-badge is-lit" data-cx="foundation00Badge" data-id=""><span class="f00-badge-flame">'+FLAME.lit(.45)+'</span>Foundation</button>'
      : '<button type="button" class="hs-done-chip" data-cx="journeyCandle" data-id="'+x.id+'" aria-pressed="'+(x.id===viewed)+'">'+FLAME.lit(.45)+esc(SHORT[x.id]||x.label)+'</button>';
    return '<details class="hs-done"'+(alone || recall('done-open')==='1'?' open':'')+'><summary><span class="hs-done-flames" aria-hidden="true">'+done.map(()=>FLAME.lit(.45)).join('')+'</span>'+
      '<span class="hs-done-label">Completed</span><b>'+done.length+'</b></summary><div class="hs-done-list">'+done.map(chip).join('')+'</div></details>';
  }
  function draw(g, view) {
    const j=g.homeJourney, review=j.review.includes(recall('review')) ? recall('review') : '';
    const list=candles(g), has00=list[0]?.id==='foundation';
    settle(list);   // first: a candle that went out clears the candle she had chosen (Build 227)
    const chosen=j.chapters.find(c=>c.id===recall('focus') && c.state!=='lit');
    const focus=chosen?.id || j.suggested;
    if (view) view=recall('view') || '';
    const viewed=(j.chapters.find(c=>c.id===view) || j.chapters.find(c=>c.id===focus) || j.chapters.find(c=>c.state!=='lit') || j.chapters[0]).id;
    ui.homeStairs.viewed=viewed;
    const zero=has00 && !list[0].lit, unlit=list.filter(x=>!x.lit);
    /* Build 181 (Lu: "having 8 candles can be overwhelming, let's just do 1 candle leading to another, two candles at a
       time, they can select tasks between"). The candle she is on, then the one after it in order (back to the first
       still to light at the end), joined by a line. She taps either to see its steps below. */
    const at=Math.max(0, unlit.findIndex(x=>x.id===(zero?'foundation':focus)));
    const pair=unlit.length?[unlit[at], unlit.slice(at+1).concat(unlit.slice(0,at))[0]].filter(Boolean):[];
    const lead=pair[0], on=lead && lead.id!=='foundation' ? lead.c : null;
    // While Foundation is up next, no other candle looks chosen until she taps one.
    const pressed=zero && !view ? '' : viewed;
    const now=performance.now(), fin=id=>finishing.has(id)?ui.homeStairs.finish(now-finishing.get(id)):null;
    // A candle playing its moment keeps its place at the front until it folds away; then the next one slides in.
    const playing=list.filter(x=>finishing.has(x.id));
    const shown=playing.length ? playing.concat(pair).slice(0, Math.max(2, playing.length)) : pair;
    const done=list.filter(x=>x.lit && !finishing.has(x.id));
    const tile=x=>x.id==='foundation'?ui.foundation00Badge(g,{current:zero, finish:fin(x.id)}):pillar(x.c, lead?.id||'', review, pressed, g, fin(x.id));
    const tiles=shown.map(tile).join('<span class="hs-link" aria-hidden="true"><i></i></span>');
    const title=zero?'<button type="button" class="hs-title" data-cx="foundation00Badge" data-id=""><span class="hs-up">Up next</span><span class="hs-name"><b>00</b>My Foundation</span></button>':
      on?'<button type="button" class="hs-title" data-cx="journeyCandle" data-id="'+on.id+'"><span class="hs-up">Up next</span><span class="hs-name"><b>'+esc(on.n)+'</b>'+esc(on.label)+'</span></button>':
      shown.length?'':'<p class="hs-title"><span class="hs-name">Every candle lit ✓</span></p>';
    return '<section class="hs-dial" aria-label="Your launch journey">'+title+
      (shown.length?'<div class="hs-stairs'+(shown.length>1?' is-pair':'')+'" role="group" aria-label="The candle you are on and the next one">'+tiles+'</div>':'')+
      completed(done, viewed, !shown.length)+'</section>';
  }
})(window.MMConnected);

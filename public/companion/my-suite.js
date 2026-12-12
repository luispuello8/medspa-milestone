/* My Suite (Claude, Build 165, after the founder's "Compact Espresso Candle Dial-Pad & My Suite" brief, December 9).
   The fifth tab, in place of My Milestone (its steps now live on My Road). Three parts on one standard filter row:
   Safety, Inventory and Suppliers. Each part is the screen that already existed (Service Safety, Opening inventory,
   My suppliers), drawn in the page instead of a sheet; nothing here reads or saves anything new.
   Build 235 (the founder's note of December 12): a fourth part, Binder (suite-binder.js), and "Where you stand" is the
   very top of the page, above Ember's line. */
(function (ui) {
  'use strict';
  const {esc}=ui;
  const PANES=[['safety','Safety'],['inventory','Inventory'],['suppliers','Vendors'],['binder','Binder']];
  /* Build 174: My Suite reopens on the part she left, after a reload too ('suite:pane', this device only, never her
     plan), and each part keeps what she had open while she visits other tabs (this session). */
  let pane='', paneRead=false;
  const PANE_KEY='suite:pane', memory={};
  function currentPane(){
    if(!paneRead){paneRead=true;const kept=ui.host.recall(PANE_KEY);if(!pane)pane=PANES.some(([key])=>key===kept)?kept:'safety';}
    return pane;
  }
  function setPane(id){pane=id;paneRead=true;if(ui.host.recall(PANE_KEY)!==id)ui.host.keep(PANE_KEY,id);}
  const inv={filter:'all',view:'all'};

  // Her practice records (licence, insurance, business and facility licences, service items), done or not.
  function records(g){
    const c=g.safety?.credentials||{};
    return [c.general].concat(Array.isArray(c.services)?c.services:Object.values(c.services||{})).flatMap(x=>x?.items||[]);
  }
  /* The three numbers on Today's My Suite card. Each is real or missing, never a made-up zero. The items count is the
     Inventory part's own: what she has, out of what she has plus what she still needs (optional items aside).
     Safety speaks the measure the Safety part leads with (Build 174, the founder's go-ahead on the audit ideas): its
     open questions, else today's checks left, else done for today. It used to count practice records ("0/5 safety")
     while Safety said "7 checks left today", and a tick never moved it. `text` is the row's words; '' leaves it out. */
  const safetyText=lead=>lead.kind==='questions'?lead.left+' '+(lead.left===1?'question':'questions')+' left'
    :lead.kind==='checks'?lead.left+' '+(lead.left===1?'check':'checks')+' left':lead.kind==='done'?'Checks done today':'';
  /* Build 240: Supplies is one checklist, so its count is her products plus the everyday suggestions still on her
     list (the engine's `supplies` part). Today's card and the Supplies sheet both read this. */
  const supplies=(used,g)=>{const list=g.supplyList||{have:0,total:0};return {have:used.filter(i=>i.hasItem).length+list.have,total:used.length+list.total};};
  ui.suiteCounts=g=>{
    const items=records(g), opened=ui.host.openInventory?.()||g, stock=ui.G.selectInventorySummary(opened)?.items||[];
    // Build 238: Inventory counts what lasts; the products her treatments use are Supplies, counted on their own.
    const lasting=stock.filter(i=>i.group!=='products'), used=stock.filter(i=>i.group==='products'&&!i.optional);
    const have=lasting.filter(i=>i.hasItem).length, need=lasting.filter(i=>!i.hasItem&&!i.optional).length;
    const lead=ui.safetyLead?ui.safetyLead(g):{kind:'none',left:0};
    return {safety:{done:items.filter(i=>i.done).length,total:items.length,text:safetyText(lead),lead:lead.kind,left:lead.left},items:{have,total:have+need},supplies:supplies(used,opened),suppliers:ui.supplierNames?ui.supplierNames(g).length:0};
  };
  /* Build 179 (the founder, December 9: "remove my suite from home page after my suite is done"). Done means her suite
     is set up: every item she still needed is in hand, every safety record is on file (or set aside) with no question
     open, and every supplier account is open. Daily checks go on in the My Suite tab, so they do not keep the card. */
  ui.suiteDone=g=>{
    const s=ui.suiteCounts(g), names=ui.supplierNames?ui.supplierNames(g):[];
    return s.items.total>0 && s.items.have===s.items.total && s.safety.lead!=='questions' && records(g).every(i=>i.done||i.skipped) &&
      names.every(name=>ui.supplierAccount(g,ui.supplierTarget(name))==='yes');
  };

  /* A redraw keeps what she had open: a folded section, a longer list, the safety view she picked, a "See more" list
     and a group in the All view (audit, Build 170). The host's refresh then puts her back where she was on the page. */
  const foldKey=el=>[el.closest('[data-safety-section]')?.dataset.safetySection||'',el.closest('.ss-group')?.querySelector('h3')?.textContent||'',
    (el.querySelector('summary')?.textContent||'').replace(/[0-9]+/g,'')].join('|');
  const OTHER='details.ss-more, details.task-service:not([data-safety-section]), details.bn-part, details.bn-more';
  function remembered(){
    const body=document.querySelector('#stage [data-suite-pane]');
    if(!body)return null;
    return {pane:body.dataset.suitePane,
      sections:[...body.querySelectorAll('[data-safety-section][open]')].map(el=>el.dataset.safetySection),
      folds:[...body.querySelectorAll(OTHER)].filter(el=>el.open).map(foldKey),
      view:body.querySelector('[data-ss-view][aria-pressed=true]')?.dataset.ssView||''};
  }
  function restore(before){
    const at=currentPane();
    if(!before||before.pane!==at)return;
    queueMicrotask(()=>{
      const body=document.querySelector('#stage [data-suite-pane="'+at+'"]');
      if(!body)return;
      for(const el of body.querySelectorAll('[data-safety-section]'))el.open=before.sections.includes(el.dataset.safetySection);
      const view=before.view&&body.querySelector('[data-ss-view="'+before.view+'"]');
      if(view&&view.getAttribute('aria-pressed')!=='true')view.click();
      for(const el of body.querySelectorAll(OTHER))if(before.folds.includes(foldKey(el)))el.open=true;
    });
  }

  // What she opens or closes in a part is noted as she does it, so a visit to another tab cannot lose it (Build 174).
  const note=()=>{const r=remembered();if(r)memory[r.pane]=r;};
  document.addEventListener('toggle',event=>{if(event.target.closest?.('#stage [data-suite-pane]'))note();},true);
  document.addEventListener('click',event=>{if(event.target.closest?.('#stage [data-suite-pane] [data-ss-view]'))setTimeout(note,0);},true);

  function body(g){
    const pane=currentPane();
    if(pane==='inventory'){
      // The same precheck the Opening inventory sheet runs: her list is brought up to date with her plan first.
      const fresh=ui.host.openInventory();
      return '<div data-suite-inventory data-inventory class="td-content oi-content">'+ui.inventoryContent(ui.G.selectInventorySummary(fresh),inv.filter,inv.view,'durable')+'</div>';
    }
    if(pane==='suppliers')return '<div class="td-content su-suppliers">'+ui.suppliersContent(g)+'</div>';
    if(pane==='binder')return ui.binderContent(g);
    return ui.openingSafety(g);
  }
  /* Build 182 (the founder, December 9: "finish my suite", after the My Suite & Opening Binder studio). The top of My
     Suite: Ember's one line, the one thing worth doing next across the three parts, with one quiet button; then Where
     you stand, the three parts as three tiles with how far she is in each. The tiles are the switch between the parts
     (the row of pills they replace said the same three names). Every count is real or left out. */
  const ICONS={
    safety:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.4-3 8.2-7 10-4-1.8-7-5.6-7-10V6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.8 12.2l2.2 2.2 4.4-4.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    inventory:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    suppliers:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10l1.5-5h13L20 10 M4 10h16 M5 10v9h14v-9 M10 19v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    binder:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h11a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6z M6 4v16 M4 8h3 M4 12h3 M4 16h3 M10 9h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  };
  function standing(g){
    const s=ui.suiteCounts(g), names=ui.supplierNames?ui.supplierNames(g):[];
    const state=names.map(name=>ui.supplierAccount(g,ui.supplierTarget(name)));
    const open=state.filter(x=>x==='yes').length, pending=state.filter(x=>x==='pending').length;
    const need=Math.max(0,s.items.total-s.items.have), files=records(g).filter(i=>!i.done&&!i.skipped).length;
    const binder=ui.binder?ui.binder(g):null;
    return {s,names,state,open,pending,need,files,binder};
  }
  function emberLine(g,w){
    const {s,names,state,open,pending,need,files}=w;
    const plural=(n,one,many)=>n+' '+(n===1?one:many);
    const first=names[state.findIndex(x=>x!=='yes'&&x!=='pending')];
    const line=s.safety.lead==='questions'?[plural(s.safety.left,'safety question is','safety questions are')+' waiting for your answer.','Answer in Safety','safety','']
      :need>0?[plural(need,'thing','things')+' still to get for your room. Mark each one as it arrives.','See what is left','inventory','need']
      :first?['Open your '+first+' account so you can order.','Go to Vendors','suppliers','']
      :pending?['Waiting to hear back from '+plural(pending,'vendor','vendors')+'. Tap Yes when an account opens.','Go to Vendors','suppliers','']
      :files?[plural(files,'practice record','practice records')+' to put on file.','Open Safety','safety','']
      :s.safety.lead==='checks'?[plural(s.safety.left,'safety check','safety checks')+' left today.','Open Safety','safety','']
      :names.length&&open===names.length&&s.items.total?['Your suite is set. Keep up the daily checks.','','','']:null;
    if(!line)return '';
    const [text,label,to,filter]=line;
    return '<section class="su-ember" aria-label="Ember"><img src="/images/ember/thoughtful.webp" alt="" width="44" height="44"><div><p>'+esc(text)+'</p>'+
      (label?'<button type="button" class="su-ember-go" data-cx="suiteGo" data-id="'+to+(filter?':'+filter:'')+'">'+esc(label)+' <span aria-hidden="true">›</span></button>':'')+'</div></section>';
  }
  function tiles(g,w,pane){
    const {s,names,open,pending,need,binder}=w;
    const say={
      binder:binder?binder.ready+' of '+binder.total+' ready':'',
      safety:s.safety.text||(s.safety.total?s.safety.done+' of '+s.safety.total+' on file':''),
      inventory:s.items.total?(need?need+' still needed':'All in hand ✓'):'',
      suppliers:names.length?(open===names.length?'All open ✓':open+' of '+names.length+' open'+(pending?' · '+pending+' pending':'')):''
    };
    return '<section class="su-stand" aria-label="Where you stand"><p class="su-stand-label">Where you stand</p><div class="su-tiles" role="group" aria-label="My Suite">'+PANES.map(([key,label])=>
      '<button type="button" class="su-tile" data-cx="suitePane" data-id="'+key+'" aria-pressed="'+(pane===key)+'" aria-label="'+esc(label+(say[key]?', '+say[key]:''))+'">'+
      '<span class="su-tile-icon">'+ICONS[key]+'</span><strong>'+label+'</strong>'+(say[key]?'<small>'+esc(say[key])+'</small>':'')+'</button>').join('')+'</div></section>';
  }
  ui.actions.suiteGo=id=>{
    const [to,filter]=String(id).split(':');
    if(!PANES.some(([key])=>key===to))return;
    if(to==='inventory'&&filter)inv.filter=filter;
    setPane(to);ui.host.refresh();
    document.querySelector('#stage [data-suite-pane]')?.scrollIntoView({block:'start',behavior:'smooth'});
  };
  // No header repeating the tab name (the founder, December 3): the page title is for screen readers only.
  ui.screens.suite=g=>{
    const pane=currentPane(), live=remembered();
    if(live)memory[live.pane]=live;
    // The part on screen now, or what she left open in this part earlier in the session.
    const before=live&&live.pane===pane?live:memory[pane]||null;
    const w=standing(g);
    let html=ui.page('<h1 class="rd-sr">My Suite</h1>'+tiles(g,w,pane)+emberLine(g,w)+'<div class="su-body" data-suite-pane="'+pane+'">'+body(g)+'</div>');
    // Her folds are drawn open from the start (audit, Build 170). Reopened after drawing, the page was short for a
    // moment: the host could not put her back where she was, and Safari then pushed the page down by the folds' height.
    if(before&&before.pane===pane){
      const draft=document.createElement('template');draft.innerHTML=html;
      for(const el of draft.content.querySelectorAll('[data-safety-section]'))el.open=before.sections.includes(el.dataset.safetySection);
      for(const el of draft.content.querySelectorAll(OTHER))if(before.folds.includes(foldKey(el)))el.open=true;
      html=draft.innerHTML;
    }
    restore(before);
    return html;
  };
  ui.actions.suitePane=id=>{
    if(!PANES.some(([key])=>key===id))return;
    setPane(id);ui.host.refresh();
    document.querySelector('[data-cx=suitePane][aria-pressed=true]')?.focus({preventScroll:true});
  };
  /* Open My Suite from anywhere (Today's card, search, a safety link), on one part or where she left it. */
  ui.actions.suiteOpen=(id,after)=>{
    if(PANES.some(([key])=>key===id))setPane(id);
    ui.host.showTab('suite',()=>{ui.host.refresh();window.scrollTo?.(0,0);if(typeof after==='function')requestAnimationFrame(after);});
  };
  // Inventory's view and filter, in the page (the sheet keeps its own).
  document.addEventListener('click',event=>{
    const root=event.target.closest?.('#stage [data-suite-inventory]');
    if(!root)return;
    const filter=event.target.closest('[data-oi-filter]'), view=event.target.closest('[data-oi-view]');
    if(!filter&&!view)return;
    if(filter)inv.filter=filter.dataset.oiFilter;
    if(view)inv.view=view.dataset.oiView;
    ui.host.refresh();
    const again=filter?'[data-oi-filter="'+CSS.escape(inv.filter)+'"]':'[data-oi-view="'+CSS.escape(inv.view)+'"]';
    document.querySelector('#stage [data-suite-inventory] '+again)?.focus({preventScroll:true});
  });
})(window.MMConnected);

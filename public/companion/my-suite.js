/* My Suite (Claude, Build 165, after the founder's "Compact Espresso Candle Dial-Pad & My Suite" brief, December 9).
   The fifth tab, in place of My Milestone (its steps now live on My Road). Three parts on one standard filter row:
   Safety, Inventory and Suppliers. Each part is the screen that already existed (Service Safety, Opening inventory,
   My suppliers), drawn in the page instead of a sheet; nothing here reads or saves anything new. */
(function (ui) {
  'use strict';
  const PANES=[['safety','Safety'],['inventory','Inventory'],['suppliers','Suppliers']];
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
  ui.suiteCounts=g=>{
    const items=records(g), stock=ui.G.selectInventorySummary(ui.host.openInventory?.()||g)?.items||[];
    const have=stock.filter(i=>i.hasItem).length, need=stock.filter(i=>!i.hasItem&&!i.optional).length;
    const lead=ui.safetyLead?ui.safetyLead(g):{kind:'none',left:0};
    return {safety:{done:items.filter(i=>i.done).length,total:items.length,text:safetyText(lead),lead:lead.kind,left:lead.left},items:{have,total:have+need},suppliers:ui.supplierNames?ui.supplierNames(g).length:0};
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
  const OTHER='details.ss-more, details.task-service:not([data-safety-section])';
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
      return '<div data-suite-inventory data-inventory class="td-content oi-content">'+ui.inventoryContent(ui.G.selectInventorySummary(fresh),inv.filter,inv.view)+'</div>';
    }
    if(pane==='suppliers')return '<div class="td-content su-suppliers">'+ui.suppliersContent(g)+'</div>';
    return ui.openingSafety(g);
  }
  // No header repeating the tab name (the founder, December 3): the page title is for screen readers only.
  ui.screens.suite=g=>{
    const pane=currentPane(), live=remembered();
    if(live)memory[live.pane]=live;
    // The part on screen now, or what she left open in this part earlier in the session.
    const before=live&&live.pane===pane?live:memory[pane]||null;
    const pills='<div data-category-filter class="cx-segments su-panes" role="group" aria-label="My Suite">'+PANES.map(([key,label])=>
      '<button type="button" data-cx="suitePane" data-id="'+key+'" aria-pressed="'+(pane===key)+'">'+label+'</button>').join('')+'</div>';
    let html=ui.page('<h1 class="rd-sr">My Suite</h1>'+pills+'<div class="su-body" data-suite-pane="'+pane+'">'+body(g)+'</div>');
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

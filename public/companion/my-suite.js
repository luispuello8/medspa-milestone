/* My Suite (Claude, Build 165, after the founder's "Compact Espresso Candle Dial-Pad & My Suite" brief, December 9).
   The fifth tab, in place of My Milestone (its steps now live on My Road).

   Build 241 (the founder's finalized direction of December 12: "My Suite becomes the home of the interactive Opening
   Binder. Remove the existing four-tile navigation"): the tab is My Opening Binder (suite-binder.js) and nothing
   else. The four tiles, Ember's line and the in-page Inventory and Vendors parts are gone: Inventory, Supplies and
   Vendors open from Today's workspace cards, and Service Safety is chapter 05 of the Binder.

   What this file still does:
     ui.suiteCounts(g)   the counts Today's workspace cards read (workspace.js), and ui.safetyWords(g) for the Binder
     ui.screens.suite    the tab: the Binder, with the chapters and folds she had open
     ui.actions.suiteOpen(id, after)   open the tab on a chapter ('safety', 'records', any id in MMBinder.parts) */
(function (ui) {
  'use strict';

  // Her practice records (licence, insurance, business and facility licences, service items), done or not.
  function records(g){
    const c=g.safety?.credentials||{};
    return [c.general].concat(Array.isArray(c.services)?c.services:Object.values(c.services||{})).flatMap(x=>x?.items||[]);
  }
  /* Safety speaks the measure the Safety screen leads with (Build 174): its open questions, else today's checks left,
     else done for today. '' when there is nothing to count yet (unknown is not zero). */
  const safetyText=lead=>lead.kind==='questions'?lead.left+' '+(lead.left===1?'question':'questions')+' left'
    :lead.kind==='checks'?lead.left+' '+(lead.left===1?'check':'checks')+' left':lead.kind==='done'?'Checks done today':'';
  ui.safetyWords=g=>safetyText(ui.safetyLead?ui.safetyLead(g):{kind:'none',left:0});
  /* Build 240: Supplies is one checklist, so its count is her products plus the everyday suggestions still on her
     list (the engine's `supplies` part). Today's card and the Supplies sheet both read this. */
  const supplies=(used,g)=>{const list=g.supplyList||{have:0,total:0};return {have:used.filter(i=>i.hasItem).length+list.have,total:used.length+list.total};};
  /* The numbers on Today's workspace cards. Each is real or missing, never a made-up zero. The items count is what
     lasts: what she has, out of what she has plus what she still needs (optional items aside). */
  ui.suiteCounts=g=>{
    const items=records(g), opened=ui.host.openInventory?.()||g, stock=ui.G.selectInventorySummary(opened)?.items||[];
    // Build 238: Inventory counts what lasts; the products her treatments use are Supplies, counted on their own.
    const lasting=stock.filter(i=>i.group!=='products'), used=stock.filter(i=>i.group==='products'&&!i.optional);
    const have=lasting.filter(i=>i.hasItem).length, need=lasting.filter(i=>!i.hasItem&&!i.optional).length;
    const lead=ui.safetyLead?ui.safetyLead(g):{kind:'none',left:0};
    return {safety:{done:items.filter(i=>i.done&&!i.expired).length,total:items.length,text:safetyText(lead),lead:lead.kind,left:lead.left},items:{have,total:have+need},supplies:supplies(used,opened),suppliers:ui.supplierNames?ui.supplierNames(g).length:0};
  };
  /* Build 179: her suite is set up when every item she still needed is in hand, every safety record is on file (or
     set aside) with no question open, and every vendor account is open. */
  ui.suiteDone=g=>{
    const s=ui.suiteCounts(g), names=ui.supplierNames?ui.supplierNames(g):[];
    return s.items.total>0 && s.items.have===s.items.total && s.safety.lead!=='questions' && records(g).every(i=>i.skipped||(i.done&&!i.expired)) &&
      names.every(name=>ui.supplierAccount(g,ui.supplierTarget(name))==='yes');
  };

  /* A redraw keeps what she had open: a chapter, a safety section, a longer list, the safety view she picked. The
     host's refresh then puts her back where she was on the page. It is kept for this session (never in her plan), so
     a visit to another tab cannot lose it. A chapter is known by its id; a smaller fold by where it sits and its words. */
  const foldKey=el=>[el.closest('[data-binder-part]')?.dataset.binderPart||'',el.closest('[data-safety-section]')?.dataset.safetySection||'',
    el.closest('.ss-group')?.querySelector('h3')?.textContent||'',(el.querySelector('summary')?.textContent||'').replace(/[0-9]+/g,'')].join('|');
  const OTHER='details.ss-more, details.task-service:not([data-safety-section]), details.bn-more';
  let memory=null, wanted='';
  function remembered(){
    const body=document.querySelector('#stage [data-binder]');
    if(!body)return null;
    return {parts:[...body.querySelectorAll('details.bn-part[open]')].map(el=>el.dataset.binderPart),
      sections:[...body.querySelectorAll('[data-safety-section][open]')].map(el=>el.dataset.safetySection),
      folds:[...body.querySelectorAll(OTHER)].filter(el=>el.open).map(foldKey),
      view:body.querySelector('[data-ss-view][aria-pressed=true]')?.dataset.ssView||''};
  }
  // The safety view she picked is a tap, so it is put back once the page is drawn.
  function restore(before){
    if(!before||!before.view)return;
    queueMicrotask(()=>{
      const view=document.querySelector('#stage [data-binder] [data-ss-view="'+before.view+'"]');
      if(view&&view.getAttribute('aria-pressed')!=='true')view.click();
    });
  }
  // What she opens or closes is noted as she does it, so a visit to another tab cannot lose it (Build 174).
  const note=()=>{const r=remembered();if(r)memory=r;};
  document.addEventListener('toggle',event=>{if(event.target.closest?.('#stage [data-binder]'))note();},true);
  document.addEventListener('click',event=>{if(event.target.closest?.('#stage [data-binder] [data-ss-view]'))setTimeout(note,0);},true);

  // No header repeating the tab name (the founder, December 3): the page title is for screen readers only.
  ui.screens.suite=g=>{
    const before=remembered()||memory||{parts:[],sections:[],folds:[],view:''};
    if(wanted&&!before.parts.includes(wanted))before.parts=before.parts.concat(wanted);
    const lead=wanted;wanted='';memory=before;
    const draft=document.createElement('template');
    draft.innerHTML=ui.page('<h1 class="rd-sr">My Suite</h1><div class="su-body" data-suite-pane="binder">'+ui.binderContent(g)+'</div>');
    // Her folds are drawn open from the start (audit, Build 170). Reopened after drawing, the page was short for a
    // moment: the host could not put her back where she was, and Safari then pushed the page down by the folds' height.
    for(const el of draft.content.querySelectorAll('details.bn-part'))el.open=before.parts.includes(el.dataset.binderPart);
    for(const el of draft.content.querySelectorAll('[data-safety-section]'))el.open=before.sections.includes(el.dataset.safetySection);
    for(const el of draft.content.querySelectorAll(OTHER))if(before.folds.includes(foldKey(el)))el.open=true;
    // Build 244: the book on the cover is drawn open on her chapter from the start (suite-binder.js).
    if(ui.binderBook)ui.binderBook(draft.content,before.parts,lead);
    restore(before);
    return draft.innerHTML;
  };
  /* Open My Suite from anywhere (search, a safety link), on one chapter or where she left it. Inventory and Vendors
     are Today's sheets now (Build 238); their old names still work here, so an older link is never a dead end. */
  ui.actions.suiteOpen=(id,after)=>{
    if(id==='inventory')return ui.actions.todayInventory();
    if(id==='suppliers')return ui.actions.todaySuppliers();
    const part=window.MMBinder.parts.includes(id)?id:'';
    wanted=part;
    ui.host.showTab('suite',()=>{
      ui.host.refresh();
      // After the tab's own scroll to the top (a same-tab show scrolls up once this returns).
      requestAnimationFrame(()=>{
        const chapter=part&&document.querySelector('#stage [data-binder-part="'+part+'"]');
        if(chapter)chapter.scrollIntoView({block:'start'});
        if(typeof after==='function')after();
      });
    });
  };
})(window.MMConnected);

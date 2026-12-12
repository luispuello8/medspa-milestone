/* My Suite is My Opening Binder (Claude, Build 235; the whole tab since Build 241, after the founder's finalized
   direction of December 12, 2026: "My Suite becomes the home of the interactive Opening Binder").

   It draws MMBinder.model (public/binder.js): a cover, Export PDF, and nine chapters that open in place. A chapter
   shows lines the engine already wrote, then the screen that already existed for it, then one quiet link to the place
   where it is filled in. Nothing here saves anything of its own:

     05 Service Safety        the Safety screen (ui.openingSafety, inventory.js), with the records her services bring
     06 Licenses & Insurance  each practice record opens its own sheet (ui.actions.safetyItem, connected-records.js)
     08 Field Kit             the Linen pages (ui.fieldKitGallery, field-kit.js) and the messages for her calls

   The one existing precheck it runs is the inventory sync the Today cards already run on each draw.
   To add a link under a chapter: one entry in GO. To change what a chapter holds: public/binder.js. */
(function (ui) {
  'use strict';
  const {esc}=ui;
  ui.binder=g=>{
    const fresh=ui.host.openInventory?.()||g, names=ui.supplierNames?ui.supplierNames(fresh):[];
    return window.MMBinder.model(fresh,{inventory:ui.G.selectInventorySummary(fresh),date:ui.date,safetyState:ui.safetyWords?ui.safetyWords(fresh):'',
      suppliers:names.map(name=>({name,state:ui.supplierAccount(fresh,ui.supplierTarget(name))}))});
  };
  // Where each chapter is filled in: [action, id, words]. The places are the ones Today and the tabs already open.
  const GO={
    business:[['foundation','','Open My Profile']],
    menu:[['tab','myMenu','Open My Menu']],
    money:[['tab','money','Open Money']],
    space:[['todayInventory','','Open Inventory']],
    products:[['todaySupplies','','Open Supplies'],['todaySuppliers','','Open Vendors']],
    roadmap:[['binderRoad','','Open My Road']]
  };
  const rows=list=>'<dl>'+list.map(l=>'<div><dt>'+esc(l.label)+'</dt><dd>'+esc(l.value)+'</dd></div>').join('')+'</dl>';
  // A practice record is a row she can tap: the same sheet Safety opens for it, so there is one answer, not two.
  const record=l=>'<button type="button" class="ss-row" data-cx="safetyItem" data-id="'+esc(l.id)+'"><span><strong>'+esc(l.label)+'</strong><small>'+esc(l.value)+'</small></span><span class="oi-edit">View</span></button>';
  function inside(p,g){
    if(p.id==='safety')return (p.note?'<p class="bn-about">'+esc(p.note)+'</p>':'')+ui.openingSafety(g,'services');
    if(p.id==='records')return p.lines.length?'<div class="bn-records">'+p.lines.map(record).join('')+'</div>':'';
    const scripts=(p.scripts||[]).map(s=>'<article class="bn-script"><h4>'+esc(s.title)+'</h4>'+(s.to?'<small>To: '+esc(s.to)+'</small>':'')+'<p>'+esc(s.message)+'</p>'+
      (s.asks.length?'<h5>'+esc(window.MMBinder.asksLabel)+'</h5><ul>'+s.asks.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'')+'<button type="button" class="bn-copy" data-cx="binderCopy" data-id="'+esc(s.id)+'">Copy message</button></article>').join('');
    const more=p.more?'<details class="bn-more"><summary>'+esc(p.more.label)+' ('+p.more.lines.length+')</summary>'+rows(p.more.lines)+'</details>':'';
    // Build 237: the Linen collection (menu, cards, announcements) lives in her Field Kit. public/companion/field-kit.js
    return (p.lines.length?rows(p.lines):'')+more+(p.id==='kit'&&ui.fieldKitGallery?ui.fieldKitGallery(g):'')+scripts;
  }
  function part(p,g){
    // Safety says what is open in its own card, and each record says it in its own row, so the chapter does not say it twice.
    const open=p.open.length&&p.id!=='safety'&&p.id!=='records'?'<p class="bn-open-label">Still open</p><ul class="bn-open">'+p.open.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ul>':'';
    const go=(GO[p.id]||[]).map(([action,id,words])=>'<button type="button" class="bn-go" data-cx="'+action+'" data-id="'+id+'">'+words+' <span aria-hidden="true">›</span></button>').join('');
    return '<details class="bn-part" data-binder-part="'+p.id+'"><summary><b>'+p.no+'</b><span>'+esc(p.title)+'<em>'+esc(p.about)+'</em></span>'+
      (p.state?'<small'+(p.ok?' class="bn-ok"':'')+'>'+esc(p.state)+'</small>':'<small></small>')+'</summary><div class="bn-in">'+inside(p,g)+open+(go?'<div class="bn-links">'+go+'</div>':'')+'</div></details>';
  }
  ui.binderContent=g=>{
    const m=ui.binder(g);
    return '<div class="td-content bn" data-binder><div class="bn-side"><section class="bn-cover" aria-label="My Opening Binder"><small>Medspa Milestone</small><h2>My Opening Binder</h2>'+
      (m.practice?'<em>'+esc(m.practice)+'</em>':'')+'<span>Every decision. Every number. Every step.</span></section>'+
      '<button type="button" class="bn-export" data-cx="binderPdf">Export PDF <span aria-hidden="true">↗</span></button>'+
      '<p class="bn-note">Everything you’ve worked toward, together in one place.</p></div>'+
      '<div class="bn-parts">'+m.parts.map(p=>part(p,g)).join('')+(m.disclaimer?'<p class="bn-disclaimer">'+(m.asOfLabel?'As of '+esc(m.asOfLabel)+'. ':'')+esc(m.disclaimer)+'</p>':'')+'</div></div>';
  };
  ui.actions.binderPdf=()=>{
    try{
      const g=ui.guide();
      ui.host.saveFile(window.MMBinder.pdf(g,ui.binder(g)),'application/pdf','my-opening-binder.pdf');
      ui.host.toast('Your binder is in your downloads.');
    }catch(e){ui.host.toast('The PDF could not be made. Try again.');}
  };
  ui.actions.binderCopy=id=>{
    const kit=ui.binder(ui.guide()).parts.find(p=>p.id==='kit'), s=(kit?.scripts||[]).find(x=>x.id===id);
    if(!s)return;
    const no=()=>ui.host.toast('Could not copy on this browser.');
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(s.message).then(()=>ui.host.toast('Message copied'),no);else no();
  };
  // My Road, where she left it (home-stairs.js).
  ui.actions.binderRoad=()=>ui.openRoad('');
})(window.MMConnected);

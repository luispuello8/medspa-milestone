/* My Suite, the Binder part (Claude, Build 235, after the founder's note and mock of December 12, 2026).
   The fourth tile of "Where you stand". It draws MMBinder.model (public/binder.js): a cover, Export PDF, and six
   dividers that open in place. Read-only: nothing here writes to her plan, and every figure is a line the engine
   already wrote. The one existing precheck it runs is the inventory sync My Suite's tiles already run on each draw. */
(function (ui) {
  'use strict';
  const {esc}=ui;
  ui.binder=g=>{
    const fresh=ui.host.openInventory?.()||g, names=ui.supplierNames?ui.supplierNames(fresh):[];
    return window.MMBinder.model(fresh,{inventory:ui.G.selectInventorySummary(fresh),date:ui.date,
      suppliers:names.map(name=>({name,state:ui.supplierAccount(fresh,ui.supplierTarget(name))}))});
  };
  // Where a part is filled in: one quiet link, shown only while something in it is still open.
  const GO={menu:['tab','myMenu','Open My Menu'],money:['tab','money','Open Money'],records:['suiteGo','safety','Open Safety']};
  const rows=list=>'<dl>'+list.map(l=>'<div><dt>'+esc(l.label)+'</dt><dd>'+esc(l.value)+'</dd></div>').join('')+'</dl>';
  function part(p){
    const go=p.id==='room'?(/still to get/.test(p.open.join(' '))?['suiteGo','inventory:need','Open Inventory']:['suiteGo','suppliers','Open Suppliers']):GO[p.id];
    const state=p.ready?'<small class="bn-ok">Ready ✓</small>':p.open.length?'<small>'+p.open.length+' to add</small>':'';
    const scripts=(p.scripts||[]).map(s=>'<article class="bn-script"><h4>'+esc(s.title)+'</h4>'+(s.to?'<small>To: '+esc(s.to)+'</small>':'')+'<p>'+esc(s.message)+'</p>'+
      (s.asks.length?'<h5>'+esc(window.MMBinder.asksLabel)+'</h5><ul>'+s.asks.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'')+'<button type="button" class="bn-copy" data-cx="binderCopy" data-id="'+esc(s.id)+'">Copy message</button></article>').join('');
    const more=p.more?'<details class="bn-more"><summary>'+esc(p.more.label)+' ('+p.more.lines.length+')</summary>'+rows(p.more.lines)+'</details>':'';
    const open=p.open.length?'<p class="bn-open-label">Still open</p><ul class="bn-open">'+p.open.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ul>'+
      (go?'<button type="button" class="bn-go" data-cx="'+go[0]+'" data-id="'+go[1]+'">'+go[2]+' <span aria-hidden="true">›</span></button>':''):'';
    return '<details class="bn-part" data-binder-part="'+p.id+'"><summary><b>'+p.no+'</b><span>'+esc(p.title)+'</span>'+state+'</summary><div class="bn-in">'+
      (p.lines.length?rows(p.lines):'')+more+scripts+open+
      // Build 237: the Linen collection (menu, cards, announcements) lives in her Field Kit. public/companion/field-kit.js
      (p.id==='kit'&&ui.fieldKitGallery?ui.fieldKitGallery(ui.guide()):'')+'</div></details>';
  }
  ui.binderContent=g=>{
    const m=ui.binder(g), first=m.parts[0], say=label=>first.lines.find(l=>l.label===label)?.value||'';
    const under=[say('Opening with'),say('State')].filter(Boolean).join(' · ');
    return '<div class="td-content bn" data-binder><div class="bn-side"><section class="bn-cover" aria-label="My Opening Binder"><small>Medspa Milestone</small><h2>My Opening Binder</h2>'+
      (m.practice?'<em>'+esc(m.practice)+'</em>':'')+(under?'<span>'+esc(under)+'</span>':'')+'</section>'+
      '<button type="button" class="bn-export" data-cx="binderPdf">Export PDF <span aria-hidden="true">↗</span></button>'+
      '<p class="bn-note">It fills itself from your plan. '+m.ready+' of '+m.total+' parts ready.</p></div>'+
      '<div class="bn-parts">'+m.parts.map(part).join('')+(m.disclaimer?'<p class="bn-disclaimer">'+(m.asOfLabel?'As of '+esc(m.asOfLabel)+'. ':'')+esc(m.disclaimer)+'</p>':'')+'</div></div>';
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
})(window.MMConnected);

/* My Suite is My Opening Binder (Claude, Build 235; the whole tab since Build 241, after the founder's finalized
   direction of December 12, 2026: "My Suite becomes the home of the interactive Opening Binder").

   It draws MMBinder.model (public/binder.js): a cover, Export PDF, and nine chapters that open in place. A chapter
   shows lines the engine already wrote, then the screen that already existed for it, then one quiet link to the place
   where it is filled in. Nothing here saves anything of its own:

     05 Service Safety        the Safety screen (ui.openingSafety, inventory.js), with the records her services bring
     06 Licenses & Insurance  each practice record opens its own sheet (ui.actions.safetyItem, connected-records.js)
     08 Field Kit             the Linen pages (ui.fieldKitGallery, field-kit.js) and the messages for her calls

   Build 242: one PDF. Export PDF is the one document she takes with her (the Opening Plan PDF is retired into it),
   and the profile menu's "My Opening Binder PDF" is the same export. Share PDF hands the same file to the phone's
   own share sheet (Mail, Messages, Print, Save to Files), where the browser can share a file.

   Build 244: the cover is a book (the founder, December 13: "have the binder animation flip through pages as you go
   through different topics"). Opening a chapter opens the cover on that chapter's page; opening another turns a page,
   forward or back by the chapter's place; closing the last one shuts the cover. The page repeats the chapter's own
   number, name and state for the eye only (aria-hidden), and nothing about it is saved. A redraw draws the book
   already open (ui.binderBook, called by my-suite.js), so a tick or a visit to another tab never replays a turn.

   Build 246: it reads as a ring binder at every size (the founder, on a phone: "it looks not like a binder"). Nine
   chapter tabs stick out past the boards and the one for the open chapter lights (`mark`); three rings hold the
   pages. On a phone it stands upright with Export and Share beside it (road-suite.css, "Build 246"). All of it is
   for the eye only (aria-hidden). If a chapter opens some other way than a tap on its heading, the book follows.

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
    const more=(p.more?'<details class="bn-more"><summary>'+esc(p.more.label)+' ('+p.more.lines.length+')</summary>'+rows(p.more.lines)+'</details>':'')+
      (p.waiting?'<details class="bn-more"><summary>'+esc(p.waiting.label)+'</summary>'+(p.waiting.note?'<p class="bn-about">'+esc(p.waiting.note)+'</p>':'')+rows(p.waiting.lines)+'</details>':'');
    // Build 237: the Linen collection (menu, cards, announcements) lives in her Field Kit. public/companion/field-kit.js
    return (p.lines.length?rows(p.lines):'')+more+(p.id==='kit'&&ui.fieldKitGallery?ui.fieldKitGallery(g):'')+scripts;
  }
  /* Build 252 (Lu, December 13: "my suite should be connected ... it should have that same feel like create your service").
     Until her first service has a price and a time, the menu chapter holds the shared start card (money-ledger.js,
     ui.serviceStartCard) in place of its open list and link: the same card My Menu and Profits show. */
  const menuStart=g=>ui.serviceStartCard?ui.serviceStartCard(g,{id:'bn-menu-start',art:'/images/candle-01/treatment-menu.jpg',eyebrow:'Your menu starts here',then:'Then it fills this page of your binder.'}):'';
  function part(p,g){
    const start=p.id==='menu'?menuStart(g):'';
    if(start)return '<details class="bn-part" data-binder-part="'+p.id+'"><summary><b>'+p.no+'</b><span>'+esc(p.title)+'<em>'+esc(p.about)+'</em></span>'+
      (p.state?'<small'+(p.ok?' class="bn-ok"':'')+'>'+esc(p.state)+'</small>':'<small></small>')+'</summary><div class="bn-in">'+inside(p,g)+start+'</div></details>';
    // Safety says what is open in its own card, and each record says it in its own row, so the chapter does not say it twice.
    const open=p.open.length&&p.id!=='safety'&&p.id!=='records'?'<p class="bn-open-label">Still open</p><ul class="bn-open">'+p.open.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ul>':'';
    const go=(GO[p.id]||[]).map(([action,id,words])=>'<button type="button" class="bn-go" data-cx="'+action+'" data-id="'+id+'">'+words+' <span aria-hidden="true">›</span></button>').join('');
    return '<details class="bn-part" data-binder-part="'+p.id+'"><summary><b>'+p.no+'</b><span>'+esc(p.title)+'<em>'+esc(p.about)+'</em></span>'+
      (p.state?'<small'+(p.ok?' class="bn-ok"':'')+'>'+esc(p.state)+'</small>':'<small></small>')+'</summary><div class="bn-in">'+inside(p,g)+open+(go?'<div class="bn-links">'+go+'</div>':'')+'</div></details>';
  }
  // Only where the browser can hand a file to the share sheet. A phone can; some desktop browsers cannot.
  /* The book. `now` is the chapter it lies open on ('' when shut); `pages` is each chapter's page, from the last draw. */
  let now='', pages=new Map();
  const pageOf=p=>'<b>'+p.no+'</b><strong>'+esc(p.title)+'</strong><p>'+esc(p.about)+'</p>'+(p.state?'<i'+(p.ok?' class="is-ok"':'')+'>'+esc(p.state)+'</i>':'');
  // A fresh draw: the book is drawn as it should lie, with no movement. `lead` is a chapter a link asked for.
  // The tab of the chapter the book lies open on.
  const mark=book=>{for(const tab of book.querySelectorAll('[data-tab]'))tab.classList.toggle('is-on',tab.dataset.tab===now);};
  ui.binderBook=(root,open,lead)=>{
    const book=root.querySelector('[data-binder-book]');
    if(!book)return;
    if(book._turn){const was=book._turn;book._turn=null;was.cancel();book.querySelector('[data-binder-leaf]').hidden=true;}
    now=lead&&open.includes(lead)?lead:open.includes(now)?now:(open[open.length-1]||'');
    book.classList.toggle('is-open',!!now);
    book.querySelector('[data-binder-page]').innerHTML=now?pages.get(now)||'':'';
    mark(book);
  };
  function turn(to){
    const book=document.querySelector('#stage [data-binder-book]');
    if(!book||to===now)return;
    const page=book.querySelector('[data-binder-page]'), leaf=book.querySelector('[data-binder-leaf]'), from=now, order=window.MMBinder.parts;
    if(book._turn){const was=book._turn;book._turn=null;was.cancel();page.innerHTML=pages.get(from)||'';}
    now=to;leaf.hidden=true;mark(book);
    if(!to){book.classList.remove('is-open');return;}                      // the last chapter closed: the cover shuts
    const next=pages.get(to)||'';
    if(!from){page.innerHTML=next;book.classList.add('is-open');return;}  // the cover opens on her chapter
    if(!leaf.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){page.innerHTML=next;return;}
    // One sheet turns over the spine: forward it carries the page she leaves, back it brings the page she goes to.
    const forward=order.indexOf(to)>order.indexOf(from), turned='rotateY(-180deg)', flat='rotateY(0deg)';
    if(forward){leaf.innerHTML=page.innerHTML;page.innerHTML=next;}else leaf.innerHTML=next;
    leaf.hidden=false;
    const spin=book._turn=leaf.animate([{transform:forward?flat:turned},{transform:forward?turned:flat}],{duration:700,easing:'cubic-bezier(.45,.05,.35,1)'});
    spin.onfinish=()=>{if(book._turn!==spin)return;book._turn=null;page.innerHTML=next;leaf.hidden=true;};
  }
  // A tap or a key on a chapter's own heading. (Not the toggle event: a redraw fires that for every open chapter.)
  document.addEventListener('click',event=>{
    const head=event.target.closest?.('#stage [data-binder] details.bn-part > summary');
    if(!head)return;
    const part=head.parentElement, id=part.dataset.binderPart;
    setTimeout(()=>{
      if(!part.isConnected)return;
      const open=[...document.querySelectorAll('#stage [data-binder] details.bn-part[open]')].map(el=>el.dataset.binderPart);
      turn(part.open?id:now===id?(open[open.length-1]||''):now);
    },0);
  },true);
  // A chapter that opens or shuts some other way (find in page, a script): the book follows, with no movement.
  // It waits a moment so a tap's own turn, above, always goes first.
  document.addEventListener('toggle',event=>{
    if(!event.target.matches?.('#stage [data-binder] details.bn-part'))return;
    setTimeout(()=>{
      const root=document.querySelector('#stage [data-binder]');
      if(!root)return;
      const open=[...root.querySelectorAll('details.bn-part[open]')].map(el=>el.dataset.binderPart);
      if(now?!open.includes(now):open.length)ui.binderBook(root,open,'');
    },80);
  },true);
  const shareable=()=>{try{return !!navigator.canShare&&navigator.canShare({files:[new File(['%PDF'],'my-opening-binder.pdf',{type:'application/pdf'})]});}catch(e){return false;}};
  ui.binderContent=g=>{
    const m=ui.binder(g);
    pages=new Map(m.parts.map(p=>[p.id,pageOf(p)]));
    return '<div class="td-content bn" data-binder><div class="bn-side"><section class="bn-cover" data-binder-book aria-label="My Opening Binder">'+
      '<div class="bn-tabs" data-binder-tabs aria-hidden="true">'+m.parts.map((p,i)=>'<i data-tab="'+p.id+'">'+(i+1)+'</i>').join('')+'</div>'+
      '<div class="bn-page" data-binder-page aria-hidden="true"></div><div class="bn-leaf" data-binder-leaf aria-hidden="true" hidden></div>'+
      '<div class="bn-rings" aria-hidden="true"><i></i><i></i><i></i></div>'+
      '<div class="bn-front"><small>Medspa Milestone</small><h2>My Opening Binder</h2>'+
      (m.practice?'<em>'+esc(m.practice)+'</em>':'')+'<span>'+esc(m.tagline)+'</span></div></section>'+
      '<div class="bn-actions"><button type="button" class="bn-export" data-cx="binderPdf">Export PDF <span aria-hidden="true">↗</span></button>'+
      (shareable()?'<button type="button" class="bn-share" data-cx="binderShare">Share PDF</button>':'')+'</div>'+
      '<p class="bn-note">Everything you’ve worked toward, together in one place.</p></div>'+
      '<div class="bn-parts">'+m.parts.map(p=>part(p,g)).join('')+(m.disclaimer?'<p class="bn-disclaimer">'+(m.asOfLabel?'As of '+esc(m.asOfLabel)+'. ':'')+esc(m.disclaimer)+'</p>':'')+'</div></div>';
  };
  const NAME='my-opening-binder.pdf', pdfNow=()=>{const g=ui.guide();return window.MMBinder.pdf(g,ui.binder(g));};
  ui.actions.binderPdf=()=>{
    try{
      ui.host.saveFile(pdfNow(),'application/pdf',NAME);
      ui.host.toast('Your binder is in your downloads.');
    }catch(e){ui.host.toast('The PDF could not be made. Try again.');}
  };
  ui.actions.binderShare=async()=>{
    let file;
    try{file=new File([pdfNow()],NAME,{type:'application/pdf'});}catch(e){ui.host.toast('The PDF could not be made. Try again.');return;}
    // Closing the share sheet without sending is her choice, not an error.
    try{await navigator.share({files:[file],title:'My Opening Binder'});}
    catch(e){if(!e||e.name!=='AbortError')ui.host.toast('Sharing did not work here. Use Export PDF.');}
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

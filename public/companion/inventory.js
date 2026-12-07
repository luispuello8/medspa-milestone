/* Inventory & Deliveries (Build 123): one sheet for what is on its way, what is on her shelf, and the treatment
   room in three groups: Already own, Provided by the suite she chose, Still need. It opens from the Inventory &
   Deliveries row on Today.

   Two builds meet here. The shelf (how many she has and an expiry date, kept on her device) and its Edit form are
   ChatGPT's Build 122: ui.host.shelf() and the todayStock action in today-drawers.js. The orders and the room come
   from the engine: guide.today.deliveries.coming (her orders, soonest first) and guide.room.equipment
   (engine/parts/room.js). Nothing here is a new record. "Mark received" is the same action as Today's card, so an
   order is received once wherever she taps it. One action per row; a row with nothing to do has no button.

   Like the other Today drawers the sheet is a "home list": the host reads it again when a sheet opened above it
   closes, and Mark received reads it again. So an item or the shelf form opens on top and Inventory is still there
   underneath, up to date. */
(function(ui){
  'use strict';
  const {esc}=ui;
  const thumb=art=>ui.host.thumb(null,art||'room');
  const day=d=>ui.host.fmt(d,'short');
  const usd=a=>'$'+(Number.isInteger(a)?a.toLocaleString('en-US'):Number(a).toFixed(2));
  const SUB={foundation:()=>'From your Foundation',marked:()=>'Marked by you',received:x=>'Received'+(x.date?' '+day(x.date):''),
    provided:(x,eq)=>'Provided by '+eq.suite.label,ordered:x=>'Ordered'+(x.date?' · arrives '+day(x.date):''),
    quoted:x=>[x.name,'Quoted '+usd(x.amount)].filter(Boolean).join(' · '),choosing:x=>x.name||'Choosing',open:()=>'Not chosen yet'};
  const parcel='<img class="tc-photo" src="/images/purchasing.jpg" alt="">';
  function body(g){
    const eq=g.room.equipment, coming=g.today.deliveries.coming, write=ui.host.canWrite();
    const item=(x,button)=>'<li class="td-row" data-need="'+esc(x.id)+'">'+thumb(x.art)+'<span><strong>'+esc(x.title)+'</strong><small>'+esc(SUB[x.status](x,eq))+'</small></span>'+(button||'')+'</li>';
    const openItem=x=>'<button type="button" class="cx-button" data-iv="need" data-id="'+esc(x.id)+'">Open</button>';
    const group=(title,rows,empty)=>'<div class="iv-group"><h4>'+title+'<small>'+rows.length+'</small></h4>'+(rows.length?'<ul class="td-list">'+rows.join('')+'</ul>':'<p class="td-empty">'+empty+'</p>')+'</div>';
    const arriving=coming.length?'<section><h3>On its way</h3><ul class="td-list">'+coming.map(c=>'<li class="td-row" data-delivery="'+esc(c.need)+'">'+parcel+'<span><strong>'+esc(c.title)+'</strong><small>'+
      esc([c.product||c.chapterLabel,c.date?(c.status==='expected-today'?'Expected today':(c.status==='expected-late'?'Was expected ':'Arrives ')+day(c.date)):'No arrival date yet'].filter(Boolean).join(' · '))+'</small></span>'+
      (write?'<button type="button" class="cx-button primary" data-iv="received" data-id="'+esc(c.need)+'">Mark received</button>':'')+'</li>').join('')+'</ul></section>'
      :'<section><h3>On its way</h3><p class="td-empty">Nothing is on its way. An order you place shows here until it arrives.</p></section>';
    // The shelf: what she received or added herself, with how many she has. A received order keeps its own picture.
    const stock=ui.host.shelf?ui.host.shelf():[], needOf=id=>g.shop.needs.find(n=>'buy-'+n.id===id);
    const shelf='<section class="iv-shelf"><h3>On the shelf</h3>'+(stock.length?'<ul class="td-list">'+stock.map(i=>{
      const n=needOf(i.id);
      return '<li class="td-row" data-stock="'+esc(i.id)+'">'+(n?ui.host.thumb(n.product?n.product.record:null,n.art||'room'):parcel)+'<span><strong>'+esc(i.name)+'</strong><small>'+
        esc(i.qty+' on hand'+(i.expiry?' · Expires '+ui.date(i.expiry):''))+'</small></span>'+(write?'<button type="button" class="cx-button" data-cx="todayStock" data-id="'+esc(i.id)+'">Edit</button>':'')+'</li>';
    }).join('')+'</ul>':'<p class="td-empty">What you receive lands here, with how many you have.</p>')+'</section>';
    const suite=eq.suite?'<button type="button" class="td-link" data-iv="suite" data-id="'+esc(eq.suite.id)+'">Open '+esc(eq.suite.label)+'</button>':'<button type="button" class="td-link" data-iv="space">Open Space &amp; Room</button>';
    // What she owns outside the room (a machine, say) and has not received through the app: it is hers all the same.
    const others=g.shop.needs.filter(n=>n.state==='owned'&&!n.providedBy&&n.group!=='room');
    const room='<section class="iv-room"><h3>Treatment room</h3>'+
      group('Already own',eq.own.map(x=>item(x)),'Nothing marked as yours yet.')+
      group(eq.suite?'Provided by '+esc(eq.suite.label):'Provided by your suite',eq.provided.map(x=>item(x)),eq.suite?esc(eq.suite.label)+' has nothing recorded as provided.':'Choose a suite and what its room comes with lands here.')+suite+
      group('Still need',eq.need.map(x=>item(x,openItem(x))),'Nothing left to get for the room.')+
      (others.length?group('Also yours',others.map(n=>'<li class="td-row" data-need="'+esc(n.id)+'">'+ui.host.thumb(n.product?n.product.record:null,n.art||'room')+'<span><strong>'+esc(n.name||n.title)+'</strong><small>Already yours</small></span></li>'),''):'')+'</section>';
    return arriving+shelf+room+'<div class="td-foot"><button type="button" class="td-link" data-iv="practice">Everything in My Practice</button></div>';
  }
  function open(){
    const sheet=ui.sheet('Inventory & Deliveries','<div class="td-body iv-body" data-inventory></div>');
    sheet.dataset.homeList='';
    sheet._render=()=>{const at=sheet.querySelector('[data-inventory]');if(at)at.innerHTML=body(ui.guide());};
    sheet._render();
    sheet.addEventListener('click',event=>{
      const b=event.target.closest('[data-iv]');
      if(!b||sheet._leaving)return;
      const act=b.dataset.iv, id=b.dataset.id;
      // The same record as Today's card; that action reads this sheet again.
      if(act==='received')return ui.actions.todayReceived(id);
      // An item opens on top; Inventory is read again when it closes.
      if(act==='need')return ui.host.openNeed(id);
      sheet._leaving=true;
      if(act==='practice')return ui.host.closeThen(sheet,()=>ui.host.showTab('practice'));
      if(act==='space')return ui.host.closeThen(sheet,()=>ui.openLaunchTile('space'));
      if(act==='suite')return ui.host.closeThen(sheet,()=>ui.actions.suite(id));
    });
    return sheet;
  }
  ui.actions.todayInventory=open;
})(window.MMConnected);

/* One opening precheck, entered from My Suite, the Space & Room steps on My Road and a task sheet. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const summary=()=>ui.G.selectInventorySummary(ui.guide());
  // Build 153: the order Lu asked for. Content creation is one of the first groups, after the room.
  const ordered=groups=>['gear','content','products'].map(key=>groups.find(group=>group.group===key)).filter(Boolean);
  function groupName(key){return key==='gear'?'Room essentials':key==='content'?'Content creation':'Opening products';}
  const productThumb='<img class="oi-product-thumb" src="/images/candle-01/illustrations/skincare.webp" width="40" height="40" alt="">';
  function ownProduct(item){
    return item.group==='products' && (item.id.startsWith('custom:') || item.id.startsWith('vision:my:'));
  }
  /* Build 179 (Lu, December 9: "finish thumbnails"): every row has a picture. Room and content items have their own;
     the seven with no photo are drawn in code (images/items/*.svg). A product or device from her vision shows the
     picture it has in Services (its photo, or our own bottle in its line's tones). An item she added or a delivery
     shows a picture of its kind. */
  const gearImages={bed:'items/bed.webp',chair:'items/stool.webp',trolley:'items/trolley.webp',light:'items/task-light.webp',storage:'items/storage.webp',
    warmer:'industry/supplies/towel-warmer.webp',linens:'items/linens.webp',trash:'industry/supplies/waste-bin.webp',steamer:'items/steamer.svg',speaker:'items/speaker.svg',
    camera:'items/camera.svg',tripod:'items/tripod.svg',video_light:'items/video-light.svg',phone_mic:'items/phone-mic.svg',overhead:'items/overhead.svg'};
  let pictures=null;
  const picOf=(record,key)=>{
    pictures=pictures||window.MMCompanionUI.create(ui.host);
    return '<span class="oi-pic" aria-hidden="true">'+pictures.pic(record,key,'')+'</span>';
  };
  function visionItem(id){
    const byService=ui.guide().vision.collection?.byService||{};
    for(const service of Object.values(byService)){const item=(service.items||[]).find(x=>x.id===id);if(item)return item;}
    return null;
  }
  function thumbnail(i){
    const gear=i.id.startsWith('preset:gear_')&&gearImages[i.id.slice(12)];
    if(gear)return '<img class="oi-product-thumb" alt="" src="/images/'+gear+'">';
    if(i.id.startsWith('vision:brand:'))return picOf({brand:i.id.slice(13),category:'serum'},'skincare');
    const item=i.id.startsWith('vision:')&&window.MMCompanionUI?visionItem(i.id.slice(7)):null;
    if(item)return picOf(item,item.kind==='system'?'device':'skincare');
    if(i.group==='products')return productThumb;
    if(/^(vision|custom|delivery):/.test(i.id))return '<img class="oi-product-thumb" alt="" src="/images/candle-01/illustrations/'+(/^vision:/.test(i.id)?'device':'kit')+'.webp">';
    return '<span class="oi-placeholder" aria-hidden="true">◇</span>';
  }
  ui.itemThumb=thumbnail; // the task sheet shows the same picture on a Have or need row
  function line(i){
    // Build 153: a content creation row she has not put on her list says Optional, in a quiet tone.
    const have=i.hasItem, status=i.provided?'Suite provides':have?'I own this':i.place, tone=i.optional?'optional':i.provided?'suite':have?'owned':'need';
    const unit=({'preset:gear_bed':'bed','preset:gear_chair':'stool','preset:gear_trolley':'trolley','vision:prod:face-reality-ultra-gentle-cleanser':'bottle'})[i.id];
    const qty=i.onHand==null?'Qty to confirm':unit?i.onHand+' '+unit+(i.onHand===1?'':'s'):'Qty '+i.onHand;
    const location=have?[qty,i.spot||i.place].filter(Boolean).join(' · '):'';
    return '<button type="button" class="oi-row" data-cx="openingItem" data-id="'+esc(i.id)+'">'+thumbnail(i)+
      '<span class="oi-copy"><strong>'+esc(i.name)+'</strong><span class="oi-state" data-tone="'+tone+'">'+esc(status)+'</span>'+
      (location?'<small>'+esc(location)+'</small>':'')+'</span><span class="oi-edit">Edit</span></button>';
  }
  /* Two controls on top. The view picks a group (All, Room essentials, Opening products); the filter picks
     what she has or still needs inside it. Every row shows (Build 179, Lu: "remove show fewer or more and let the user
     filter out"); a group's own view has no heading, since its name is already on the view. */
  /* Build 238 (the finalized MVP direction, December 12): Inventory is what lasts (room essentials, treatment equipment,
     content creation). Supplies is the products her treatments use. They are the same records: `scope` shows a record
     in one place or the other, never both, and nothing is copied or saved anew. No scope shows everything.
     Since Build 240 the Supplies sheet has its own drawing (suppliesContent, below); this one draws what lasts. */
  const plainSupply=i=>!i.provided && !i.receivedOn && !i.paid && !['ordered','arriving_today'].includes(i.status);
  function supplyLine(i){
    const write=ui.host.canWrite(), plain=plainSupply(i);
    return '<div class="sp-row" data-supply="'+esc(i.id)+'"><button type="button" class="sp-tick" data-cx="'+(plain?'supplyTick':'openingItem')+'" data-id="'+esc(i.id)+'" aria-pressed="'+!!i.hasItem+'" aria-label="'+esc(i.name+(i.hasItem?': I have this':': mark that I have this'))+'"'+(write?'':' disabled')+'></button>'+line(i)+'</div>';
  }
  function content(s,filter,view,scope){
    if(!s)return '<p>Open your launch plan to see your essentials.</p>';
    const supplies=scope==='supplies';
    if(scope)s={...s,groups:s.groups.filter(group=>(group.group==='products')===supplies)};
    if(view!=='all' && !s.groups.some(group=>group.group===view))view='all';
    const one=view!=='all';
    const matches=i=>filter==='all' || (filter==='have'?i.hasItem:!i.hasItem && !i.optional);   // optional is neither had nor needed
    const groups=ordered(s.groups).filter(group=>!one||group.group===view).map(group=>({...group,items:group.items.filter(matches)})).filter(group=>filter==='all'||one||group.items.length);
    /* The filter standard (Build 164): one row. The view shows at most three pills; the rest of the groups, with a
       count each, and the have / need filter sit behind the row's filter button (filter-standard.js). */
    const count=key=>s.groups.filter(group=>key==='all'||group.group===key).reduce((n,group)=>n+group.items.filter(matches).length,0);
    const views=[['all','All']].concat(ordered(s.groups).map(group=>[group.group,groupName(group.group)])).map(([key,label])=>'<button type="button" data-oi-view="'+key+'" data-count="'+count(key)+'" aria-pressed="'+(view===key)+'">'+label+'</button>').join('');
    const filters=[['all','All'],['have','Have it'],['need','Still need']].map(([key,label])=>'<button type="button" data-oi-filter="'+key+'" aria-pressed="'+(filter===key)+'">'+label+'</button>').join('');
    const rows='<div data-category-filter class="oi-views" role="group" aria-label="Show">'+views+'</div><div data-category-filter data-filter-into="Show" data-filter-title="What you have" class="oi-filters" role="group" aria-label="Filter inventory">'+filters+'</div>';
    return '<p class="oi-lead">What you have and where it is.</p>'+rows+
      (groups.some(group=>group.items.length)||(!one&&groups.length)?'':'<p class="oi-none">No items match this filter.</p>')+groups.map(group=>'<section class="oi-group">'+(one?'':'<header><h3>'+groupName(group.group)+'</h3></header>')+
        group.items.map(line).join('')+(group.group==='products'&&!group.items.length&&filter==='all'&&ui.host.canWrite()?button('Open Services','openingServices'):'')+'</section>').join('')+
      (ui.host.canWrite()?(scope==='durable'||view==='gear'||view==='content'?button('+ Add my own item','openingCustom','gear'):button('+ Add my own product','openingCustom')):'');

  }
  ui.inventoryContent=content;   // My Suite draws the same list in the page (Build 165)
  /* Supplies (Build 240): one opening checklist, the way the founder approved it on December 12 ("a shopping checklist
     she can use while walking through a store"): All, Essentials, Treatment, Cleaning. The design and the words are
     ChatGPT's (design/supplies/, merged as intake); the rows keep the look of Inventory.
       Essentials, Cleaning   suggestions from the engine's `supplies` part (guide.supplyList). One tap ticks "in hand",
                              Set aside takes one off her list, and it waits under "Set aside" to be restored. Ticks
                              only: no price, no quantity, nothing in Money.
       Treatment              the products her treatments use: the inventory records Supplies has shown since Build
                              238, with the same tick and the same Edit. A supply she adds herself is one of these.
     The count is ui.suiteCounts, the same numbers Today's Supplies card shows. */
  const SUPPLY_VIEWS=[['all','All'],['essentials','Essentials'],['treatment','Treatment'],['cleaning','Cleaning']];
  function suggestionLine(r,write){
    return '<div class="es-row" data-supply="'+esc(r.id)+'"><button type="button" class="es-tick" data-cx="suppliesHave" data-id="'+esc(r.id)+'" aria-pressed="'+r.have+'" aria-label="'+esc(r.name+(r.have?': in hand, uncheck':': mark in hand'))+'"'+(write?'':' disabled')+'>'+
      '<img alt="" src="/images/'+esc(r.art)+'" width="56" height="56" loading="lazy" decoding="async"><span class="es-copy"><strong>'+esc(r.name)+'</strong><span class="oi-state" data-tone="'+(r.have?'owned':'optional')+'">'+(r.have?'In hand':'Suggested')+'</span></span></button>'+
      (write?'<button type="button" class="es-more" data-cx="suppliesHide" data-id="'+esc(r.id)+'" aria-label="'+esc('Set aside '+r.name)+'">Set aside</button>':'')+'</div>';
  }
  function suppliesContent(s,view,asideOpen){
    if(!s)return '<p>Open your launch plan to see your supplies.</p>';
    const g=ui.guide(), write=ui.host.canWrite(), list=g.supplyList||{rows:[],hidden:[]};
    const products=s.groups.find(group=>group.group==='products')?.items||[], count=ui.suiteCounts(g).supplies;
    const one=view!=='all', from=key=>list.rows.filter(r=>r.group===key), aside=list.hidden.filter(r=>!one||r.group===view);
    const set=aside.length?'<details class="es-aside"'+(asideOpen?' open':'')+'><summary>Set aside ('+aside.length+')</summary>'+aside.map(r=>'<div class="es-restore"><span>'+esc(r.name)+'</span>'+
      (write?'<button type="button" class="es-more" data-cx="suppliesRestore" data-id="'+esc(r.id)+'" aria-label="'+esc('Restore '+r.name)+'">Restore</button>':'')+'</div>').join('')+'</details>':'';
    // Nothing on her list at all: no products yet, and every suggestion set aside.
    if(!count.total)return '<p class="oi-lead">The products your treatments use.</p><div class="su-empty"><p class="td-empty">Choose products for your opening services or add one you already have. Tick each item when it is in hand.</p>'+
      (write?button('Choose products in Services','openingServices','','primary')+button('Add my own supply','openingCustom'):'')+'</div>'+set;
    const size={all:count.total,essentials:from('essentials').length,treatment:products.length,cleaning:from('cleaning').length};
    const pills='<div data-category-filter class="oi-views" role="group" aria-label="Show">'+SUPPLY_VIEWS.map(([key,label])=>'<button type="button" data-supply-view="'+key+'" data-count="'+size[key]+'" aria-pressed="'+(view===key)+'">'+label+'</button>').join('')+'</div>';
    const body={
      essentials:from('essentials').map(r=>suggestionLine(r,write)).join(''),
      cleaning:from('cleaning').map(r=>suggestionLine(r,write)).join(''),
      treatment:products.length?products.map(supplyLine).join(''):'<p class="td-empty">Products you choose for your opening services appear here.</p>'+(write?button('Choose products','openingServices'):'')
    };
    // A group's own view has no heading: its name is already on the view.
    const blocks=(one?[view]:['essentials','treatment','cleaning']).map(key=>body[key]?'<section class="oi-group" data-supply-group="'+key+'">'+(one?'':'<header><h3>'+SUPPLY_VIEWS.find(v=>v[0]===key)[1]+'</h3></header>')+body[key]+'</section>'
      :one?'<p class="oi-none">Nothing on this list right now.</p>':'').join('');
    return '<p class="oi-lead">Check what you have for opening. Set aside anything you do not need.</p>'+
      '<div class="es-progress"><strong>'+count.have+' of '+count.total+' in hand</strong><small>Opening checklist, not a safety approval.</small></div>'+pills+blocks+
      (write?button('Add my own supply','openingCustom'):'')+set;
  }
  /* Build 273 (the founder, December 14: "Supplies and inventory should be all in the same space"): one sheet with two
     sides, in place of the two sheets of Build 238. Inventory is what lasts and Supplies is the products her treatments
     use, each drawn exactly as before (content and suppliesContent, above). The switch on top moves between them and
     each side keeps its own view while the sheet is open. Every way in (Today's card, the Binder's links, My Suite)
     opens this one sheet on its own side. Nothing is saved here that was not saved before.
     On the Supplies side a tick is the Edit sheet's "I own this" in one tap, with the same write; a product that was
     ordered, paid, received or comes with her suite opens its Edit sheet instead, so a purchase is never undone by a tap. */
  const SIDES=[['inventory','Inventory'],['supplies','Supplies']];
  function openStock(side){
    ui.host.openInventory();
    const sheet=ui.sheet('Inventory & Supplies','<div class="oi-sides" role="group" aria-label="Show">'+SIDES.map(([key,label])=>'<button type="button" data-oi-side="'+key+'">'+label+'</button>').join('')+'</div><div data-inventory class="td-content oi-content"></div>', true);
    sheet.dataset.homeList='';
    const seen={inventory:{filter:'all',view:'all',known:null},supplies:{view:'all',known:null}};
    sheet.addEventListener('click',e=>{
      const to=e.target.closest('[data-oi-side]'), b=e.target.closest('[data-oi-filter]'), v=e.target.closest('[data-oi-view]'), sv=e.target.closest('[data-supply-view]');
      if(to&&to.dataset.oiSide!==side){side=to.dataset.oiSide;sheet._render();sheet.querySelector('[data-oi-side="'+side+'"]').focus({preventScroll:true});}
      if(b){seen.inventory.filter=b.dataset.oiFilter;sheet._render();sheet.querySelector('[data-oi-filter="'+seen.inventory.filter+'"]').focus({preventScroll:true});}
      if(v){seen.inventory.view=v.dataset.oiView;sheet._render();sheet.querySelector('[data-oi-view="'+seen.inventory.view+'"]').focus({preventScroll:true});}
      if(sv){seen.supplies.view=sv.dataset.supplyView;sheet._render();sheet.querySelector('[data-supply-view="'+seen.supplies.view+'"]')?.focus({preventScroll:true});}
    });
    sheet._render=()=>{
      const body=sheet.querySelector('.oi-content'), mine=seen[side], supplies=side==='supplies', open=!!body.querySelector('.es-aside')?.open;
      for(const b of sheet.querySelectorAll('[data-oi-side]'))b.setAttribute('aria-pressed',String(b.dataset.oiSide===side));
      body.toggleAttribute('data-supplies',supplies);
      const s=summary();
      const ids=(s?.items||[]).filter(i=>(i.group==='products')===supplies).map(i=>i.id);
      const added=mine.known&&ids.find(id=>!mine.known.includes(id));
      mine.known=ids;
      if(supplies){
        if(added&&added.startsWith('custom:')&&mine.view!=='all')mine.view='treatment';
        const view=mine.view;
        body.innerHTML=suppliesContent(s,view,open);
        // A supply she just added shows where it lives, under Treatment.
        if(added)body.querySelector('[data-supply="'+CSS.escape(added)+'"]')?.scrollIntoView({block:'center'});
        return;
      }
      // Keep a new custom item visible even when she was viewing only a different group or ownership state.
      if(added&&added.startsWith('custom:')){mine.view='all';mine.filter='all';}
      const filter=mine.filter, view=mine.view;
      body.innerHTML=content(s,filter,view,'durable');
      if(added&&added.startsWith('custom:'))body.querySelector('.oi-row[data-id="'+CSS.escape(added)+'"]')?.scrollIntoView({block:'center'});
      // The chip row scrolls sideways: keep the lit chip in full view after the list is drawn again.
      const row=body.querySelector('.oi-views'), lit=row?.querySelector('[aria-pressed=true]');
      if(row && lit && lit.offsetLeft+lit.offsetWidth>row.clientWidth)row.scrollLeft=lit.offsetLeft+lit.offsetWidth-row.clientWidth+20;
    };
    sheet._render();
  }
  ui.actions.todayInventory=()=>openStock('inventory');
  ui.actions.todaySupplies=()=>openStock('supplies');
  /* The three taps on a suggestion. Each is one engine write; every open list is drawn again, Today's card follows,
     and the tap keeps its place for a keyboard. */
  function supplyWrite(fn){
    if(!ui.host.canWrite())return false;
    ui.host.change(fn,true);
    for(const parent of document.querySelectorAll('[data-home-list]'))parent._render?.();
    ui.host.refresh();
    return true;
  }
  const supplyFocus=selector=>{const el=document.querySelector('.c-layer.is-open '+selector);if(el)el.focus({preventScroll:true});return !!el;};
  const supplyAt=(cx,id)=>'[data-cx='+cx+'][data-id="'+CSS.escape(id)+'"]';
  ui.actions.suppliesHave=id=>{
    const row=ui.guide().supplyList?.rows.find(r=>r.id===id);
    if(row && supplyWrite(p=>ui.G.setSupplyHave(p,ui.K,id,!row.have)))supplyFocus(supplyAt('suppliesHave',id));
  };
  ui.actions.suppliesHide=id=>{
    const rows=ui.guide().supplyList?.rows||[], at=rows.findIndex(r=>r.id===id);
    if(at<0 || !supplyWrite(p=>ui.G.setSupplyHidden(p,ui.K,id,true)))return;
    ui.host.toast(rows[at].name+' set aside.','Undo',()=>{if(supplyWrite(p=>ui.G.setSupplyHidden(p,ui.K,id,false)))supplyFocus(supplyAt('suppliesHave',id));});
    const next=rows[at+1]||rows[at-1];
    if(!(next && supplyFocus(supplyAt('suppliesHide',next.id))))supplyFocus('.es-aside summary');
  };
  ui.actions.suppliesRestore=id=>{
    if(!supplyWrite(p=>ui.G.setSupplyHidden(p,ui.K,id,false)))return;
    if(!supplyFocus(supplyAt('suppliesHave',id)))supplyFocus('.es-aside summary');
  };
  ui.actions.supplyTick=id=>{
    if(!ui.host.canWrite())return;
    const item=summary()?.items.find(i=>i.id===id);
    if(!item || item.group!=='products')return;
    if(!plainSupply(item))return openItem(id);
    const on=!item.hasItem;
    edit(id,on?{whereStatus:'at_home',owned:item.confirmedPrice==null}:{whereStatus:'still_need',owned:false});
    document.querySelector('.c-layer.is-open [data-cx=supplyTick][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
  };
  ui.actions.openingServices=()=>{const sheet=document.querySelector('.c-layer [data-inventory]')?.closest('.c-layer');if(sheet)ui.host.closeThen(sheet,()=>ui.host.showTab('services'));else ui.host.showTab('services');};
  ui.stagingBar=g=>{
    const s=ui.G.selectInventorySummary(g), group=s?.groups[0];
    return group?'<div class="oi-staging"><strong>Stage your room</strong><span>'+group.inSuite+' of '+group.items.length+' room items in '+esc(s.suiteName)+'</span><progress value="'+group.inSuite+'" max="'+(group.items.length || 1)+'"></progress>'+button('Opening essentials','todayInventory')+'</div>':'';
  };
  function edit(id,patch){
    ui.host.editInventory(id,patch);
    for(const parent of document.querySelectorAll('[data-home-list],.c-layer:has([data-day-sheet])'))parent._render?.();
    ui.host.refresh();
  }
  function openItem(id,kind){
    const g=ui.host.openInventory(), s=ui.G.selectInventorySummary(g);
    const item=id?s?.items.find(x=>x.id===id) || s?.optional?.find(x=>x.id===id):{hasItem:true,status:'at_home',whereStatus:'at_home',group:kind==='gear'?'gear':'products'};
    if(!item)return;
    const canWrite=ui.host.canWrite(), incoming=['ordered','arriving_today'].includes(item.status);
    const supplied=!!item.provided, suite=g.spaces.items.find(x=>x.picked);
    const fromFoundation=item.need && g.shop.needs.some(n=>n.id===item.need && n.fromAnswers && n.state==='owned');
    const option=item.suiteOption;
    const canProvide=option?.state==='on'||option?.state==='off';
    const fixed=!canProvide && (!!item.receivedOn || !!fromFoundation || (item.paid && item.hasItem));
    const places=[['at_home','At home'],['in_suite',suite?.name?'In '+suite.name:'In my suite']];
    const previousSuite=item.suiteId && item.whereStatus==='in_suite' && item.suiteId!==suite?.id;
    if(previousSuite)places.push(['previous',item.place]);
    const preview=(!id || ownProduct(item))?'<div class="oi-product-preview" data-oi-preview>'+productThumb+'</div>':'';
    const identity=id?'':ui.field('Item name','name','','type="text" required maxlength="100"')+
      ui.chips('What are you adding?','group',[['products','My own product'],['gear','Room gear']],item.group);
    /* Build 153: an optional content creation row says what it is for, and nothing is chosen for her: one tap on
       "I own this" or "I'll get it" puts it on her list. */
    const optional=!!item.optional;
    const choices=[['yes','I own this'],...(canProvide?[['suite','Suite provides']]:[]),['no',incoming?'Still on order':optional?'I’ll get it':'Still need']];
    const possession=(item.use?'<p class="oi-lead">'+esc(item.use)+'</p>':'')+
      (fixed?'<p>I own this</p>':ui.chips('Do you have it?','have',choices,optional?'':supplied?'suite':item.hasItem?'yes':'no'));
    const reasons={paid:'You already paid for this item.',ordered:'You already ordered this item.',received:'You already received this item.',answers:'You recorded this item as yours in My Profile.'};
    const suites=g.room.suites;
    // A suite opened from here comes back to this item when she closes it, also after choosing it (Build 174).
    const viaSuite=key=>id?key+'|'+id:key;
    const selectSuite=option?.state==='no-suite' && canWrite?'<details class="oi-suite-picker"><summary>Choose your suite first</summary>'+
      (suites.length?suites.map(v=>button(v.label,'itemSuite',viaSuite(v.id))).join(''):button('Add a suite','itemSuite',viaSuite('new')))+'</details>':'';
    const protectedNote=option?.state==='yours'?'<p class="oi-lead">'+esc(reasons[option.why])+'</p>':'';
    const quantity='<div class="oi-qty"><label for="oi-count">'+(incoming?'Quantity received':'How many?')+'</label><div class="oi-stepper">'+
      '<button type="button" data-qty-step="down" aria-label="Decrease quantity">−</button><input id="oi-count" name="qty" aria-label="'+(incoming?'Quantity received':'How many?')+'" type="number" min="1" max="9999" step="1" inputmode="numeric" required value="'+esc(item.quantity || 1)+'">'+
      '<button type="button" data-qty-step="up" aria-label="Increase quantity">+</button></div></div>';
    const location='<div data-oi-place>'+ui.chips('Where is it?','place',places,previousSuite?'previous':item.whereStatus==='in_suite'?'in_suite':'at_home')+'</div>'+
      '<p data-oi-suite-place>'+esc(s.suite?'In '+s.suite.label:'')+'</p>'+
      ui.field('Exact location (optional)','spot',item.spot||'','type="text" maxlength="60" placeholder="'+(item.group==='gear'?'Treatment room':'Backbar cabinet')+'"');
    const tracking=incoming?'':'<label><input type="checkbox" name="onOrder"> Already ordered</label>';
    const details='<details class="oi-options"><summary>More details</summary>'+
      '<div data-oi-order>'+tracking+ui.field('Expected delivery','eta',item.eta || '','type="date"')+'</div>'+
      '<div data-oi-product>'+ui.field('Expiration month','expiry',item.expiryYm || '','type="month"')+'</div>'+
      '<label data-oi-rehearsal><input type="checkbox" name="rehearsal"'+(item.requiredForRehearsal?' checked':'')+'> Needed for rehearsal</label>'+
      '<div data-oi-timing>'+ui.field('Rehearsal date','rehearsalDate',s.rehearsalDate,'type="date"')+
      ui.field('Supplier lead time (days)','lead',item.leadDays || '','type="number" min="1" max="9999" step="1"')+'</div>'+
      (item.neededFor?.length?'<p>Needed for '+item.neededFor.map(esc).join(' · ')+'</p>':'')+
      (canWrite && item.whereStatus==='still_need' && item.confirmedPrice===null && !item.paid?button('Remove from opening','openingRemove',id):'')+'</details>';
    const sheet=ui.sheet(id?item.name:'Add an item','<form class="oi-form">'+preview+identity+possession+protectedNote+selectSuite+
      '<div data-oi-held>'+quantity+location+'</div>'+details+
      (canWrite && !optional?'<button class="cx-button primary wide" type="submit">'+(id?'Save changes':'Add item')+'</button>':'')+'</form>', optional ? 'compact' : undefined);
    if(id)sheet.querySelector('h2')?.insertAdjacentHTML('beforebegin','<small class="oi-eyebrow">'+(optional?'Content creation':'Edit item')+'</small>');
    const form=sheet.querySelector('form'), fields=form.elements;
    const suiteSelected=()=>fields.have?.value==='suite';
    const hasItem=()=>fixed || suiteSelected() || fields.have?.value==='yes';
    function sync(){
      const have=hasItem(), group=fields.group?.value || item.group;
      const previewBox=form.querySelector('[data-oi-preview]');
      if(previewBox)previewBox.hidden=group!=='products';
      form.querySelector('[data-oi-held]').hidden=!have;
      fields.qty.disabled=!canWrite || !have;
      form.querySelector('[data-oi-place]').hidden=suiteSelected();
      form.querySelector('[data-oi-suite-place]').hidden=!suiteSelected();
      form.querySelector('[data-oi-product]').hidden=group!=='products';
      form.querySelector('[data-oi-order]').hidden=have;
      fields.eta.closest('label').hidden=!incoming && !fields.onOrder?.checked;
      form.querySelector('[data-oi-rehearsal]').hidden=have;
      form.querySelector('[data-oi-timing]').hidden=have || !fields.rehearsal.checked;
      form.querySelector('.oi-options').hidden=have && group!=='products' && !item.neededFor?.length || optional;
      if(optional)form.querySelector('[data-oi-held]').hidden=true;
    }
    if(!canWrite)for(const control of form.querySelectorAll('input,button,select'))control.disabled=true;
    form.addEventListener('click',e=>{
      const step=e.target.closest('[data-qty-step]');
      if(step && canWrite){if(step.dataset.qtyStep==='up')fields.qty.stepUp();else fields.qty.stepDown();}
    });
    // Build 153: on an optional row her one tap is the answer. It is saved and the sheet closes.
    form.onchange=()=>{sync();if(optional && fields.have?.value)form.requestSubmit();};sync();
    form.onsubmit=e=>{
      e.preventDefault();
      if(sheet._closeRequested || !ui.host.canWrite() || optional && !fields.have?.value)return;
      if(id && (suiteSelected() || supplied)){
        const latest=summary();
        const current=latest?.items.find(i=>i.id===id);
        if(current?.suiteOption?.state!==option?.state || latest?.suite?.id!==s.suite?.id){
          ui.host.toast('Your suite or item changed. Review it before saving.');
          ui.host.closeThen(sheet,()=>openItem(id));
          return;
        }
      }
      const have=hasItem(), group=fields.group?.value || item.group;
      const name=fields.name?.value.trim();if(!id && !name){fields.name.focus();return;}
      const destination=suiteSelected()?'in_suite':fields.place.value;
      const where=have?(destination==='previous'?'in_suite':destination):incoming?item.whereStatus:fields.onOrder?.checked?'ordered':'still_need';
      const patch=id?{}:{name,group};
      if(canProvide && supplied!==suiteSelected())patch.suiteProvides=suiteSelected();
      if(have && (fields.spot.value.trim()!==(item.spot||'') || supplied && !suiteSelected()))patch.spot=fields.spot.value.trim();
      if(!suiteSelected()){
        patch.whereStatus=where;
        if(!id || have!==item.hasItem || supplied){
          patch.owned=have && !incoming && !item.receivedOn && !item.paid && item.confirmedPrice==null;
        }
        if(have && destination==='in_suite')patch.suiteId=suite?.id || '';
      }
      if(have)patch.quantity=Number(fields.qty.value);
      if(!have && (incoming || fields.onOrder?.checked))patch.eta=fields.eta.value;
      if(group==='products' && fields.expiry.value!==(item.expiryYm || ''))patch.expiryYm=fields.expiry.value;
      if(fields.rehearsal.checked!==!!item.requiredForRehearsal)patch.requiredForRehearsal=fields.rehearsal.checked;
      if(fields.rehearsal.checked){
        if(fields.rehearsalDate.value!==s.rehearsalDate)patch.rehearsalDate=fields.rehearsalDate.value;
        if(fields.lead.value!==String(item.leadDays || ''))patch.leadDays=fields.lead.value?Number(fields.lead.value):null;
      }
      edit(id || 'custom:'+crypto.randomUUID(),patch);
      sheet._closeRequested=true;
      ui.host.closeThen(sheet,()=>{ui.host.refresh();ui.host.toast(incoming && have?'Delivery received':optional?'Added to your list':'Item saved');});
    };
  }
  ui.actions.openingCustom=kind=>{if(ui.host.canWrite())openItem('',kind);};
  ui.actions.openingItem=id=>openItem(id);
  // "Choose your suite first" in an item: the suite's record, and this item again once she closes it.
  ui.actions.itemSuite=key=>{
    const [suite,item]=String(key||'').split('|');
    if(item&&ui.suiteFrom)return ui.suiteFrom(suite,()=>openItem(item));
    ui.actions.suite(suite);
  };
  // Taking an item off her opening list says so and can be undone (audit, Build 170): it also leaves Money's To open.
  ui.actions.openingRemove=id=>{
    const sheet=document.querySelector('.c-layer.is-open .oi-form')?.closest('.c-layer');if(!sheet || !ui.host.canWrite())return;
    const name=ui.G.selectInventorySummary(ui.guide())?.items.find(x=>x.id===id)?.name||'This item';
    let before=null, saved=null;
    ui.host.change(p=>{before=p;return null;},true);
    edit(id,{remove:true});
    ui.host.change(p=>{saved=p;return null;},true);
    if(saved===before)return;
    ui.host.closeThen(sheet,()=>{
      ui.host.refresh();
      ui.toastUndo(name+' is off your opening list.',()=>{
        let undone=false;
        ui.host.change(p=>{if(p!==saved)return p;undone=true;return before;});
        if(undone){ui.host.refresh();document.dispatchEvent(new CustomEvent('mm:plan'));}
      });
    });
  };
  /* What Safety leads with, in one place (Build 174): the open questions for her treatments first, then today's checks
     left, then done for today. Safety's next step card and Today's My Suite row both read it, so they say the same
     thing and a tick moves both. kind 'none' means there is nothing to count yet (unknown is not zero). */
  function safetyLead(g) {
    const binder = g.safety?.binder;
    if (!binder || binder.locked) return {kind:'none', left:0};
    const services = new Set(g.vision.offerings.filter(o=>o.kind!=='bundle' && o.status==='ready' && !o.missing).map(o=>o.service));
    const questions = [];
    for (const record of g.safety.credentials.services.items) {
      if (record.done || record.skipped || !record.services.some(id=>services.has(id)) || !ui.G.hasMilestoneQuestions(record.id)) continue;
      for (const question of ui.G.milestoneAnswers(g,record.id)?.questions || []) if (question.active && question.state==='open') questions.push({question,record});
    }
    if (questions.length) return {kind:'questions', left:questions.length, questions};
    const open = binder.rules.filter(rule=>!rule.checked);
    if (open.length) return {kind:'checks', left:open.length, open, total:binder.rules.length};
    return binder.rules.length ? {kind:'done', left:0, total:binder.rules.length} : {kind:'none', left:0};
  }
  ui.safetyLead = safetyLead;
  // Her one next safety step, in the same reading order as a milestone's next step (Build 138, Claude):
  // label, title, what to do, one quiet note, one filled button, then where the check comes from.
  function safetyFocus(g) {
    const binder = g.safety.binder;
    const canEdit = ui.host.canWrite();
    const left = (n, one, many) => (n + ' ' + (n === 1 ? one : many)).replace(/ /g,'\u00a0'); // the count wraps as one piece
    function card(label, title, lead, note = '', action = '', source = '') {
      return '<section class="le-next ss-focus fl-card fl-hero" aria-label="Your next safety step">'+(label?'<p class="mt-kicker"><span class="fl-medallion fl-sage" aria-hidden="true"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8 3v5c0 4.6-3 8.2-8 10-5-1.8-8-5.4-8-10V6z"/><path d="m8.5 12 2.4 2.4 4.6-5"/></svg></span>'+esc(label)+'</p>':'')+'<h2>'+esc(title)+'</h2>'+
        (lead?'<p class="mt-lead">'+esc(lead)+'</p>':'')+(note?'<p class="mt-meta">'+esc(note)+'</p>':'')+action+source+'</section>';
    }
    if (binder.locked) return card('Your next safety step','Price your first treatment','Give a treatment a price and visit time in My Menu to see safety checks for the treatments you chose.','',button('Open My Menu','safetyMenu','','primary fl-primary'));
    const lead = safetyLead(g);
    if (lead.kind === 'questions') {
      const {question,record} = lead.questions[0];
      return card('Your next safety step',question.text,'',record.title+' · '+left(lead.left,'question left','questions left'),
        canEdit?button('Answer this question','milestoneAnswer',question.key,'primary fl-primary'):'');
    }
    const open = lead.open || [], next = open[0];
    if (next) return card('Your next safety step',next.title,next.note,left(open.length,'check left today','checks left today'),
      canEdit?button('Mark checked today','todayRule',next.id,'primary fl-primary'):'',
      next.source?.url?'<p class="mt-meta ss-source fl-band fl-sage">Source: '+ui.link(next.source.url,next.source.label)+'</p>':'');
    if (binder.rules.length) return card('Done for today','Today’s menu checks are recorded','You can review or change a check below.');
    return card('','No published checks match this menu yet','Your saved practice records are available below.');
  }
  ui.actions.safetyMenu=()=>{
    const sheet=document.querySelector('[data-safety-sheet].is-open');
    if(sheet)ui.host.closeThen(sheet,()=>ui.host.showTab('myMenu'));
    else ui.host.showTab('myMenu');
  };
  /* Build 241: in the Binder, Service Safety (scope 'services') keeps the records her services bring; her license and
     insurance are the next chapter. With no scope (the Safety sheet) every practice record is here, as before. */
  ui.openingSafety=(g,scope)=>{
    const binder=g.safety.binder, expiring=g.safety.expiringProducts || [];
    const own=scope==='services', held=g.safety.credentials.services.items.length>0;
    const reminders=expiring.length?'<section class="oi-group"><h3>Expiration reminders</h3>'+expiring.map(i=>button(i.name+' · '+i.expiryYm,'openingItem',i.id)).join('')+'</section>':'';
    const checks=binder.locked?'<p>Price a treatment in My Menu to see your safety rules.</p>'+button('Open My Menu','tab','myMenu'):
      ['before','during','after'].map(phase=>{
        const rows=binder.rules.filter(r=>r.phase===phase);if(!rows.length)return '';
        return '<section class="oi-group"><h3>'+esc(phase[0].toUpperCase()+phase.slice(1))+'</h3>'+rows.map(r=>'<div class="oi-rule">'+
          '<button type="button" data-cx="todayRule" data-id="'+esc(r.id)+'" aria-pressed="'+r.checked+'">'+(r.checked?'✓ ':'')+esc(r.title)+'</button>'+
          '<details><summary>Details and source</summary><p>'+esc(r.note)+'</p>'+ui.link(r.source?.url,r.source?.label)+'</details></div>').join('')+'</section>';
      }).join('') || '<p>No published checks match this menu yet.</p>';
    return '<div class="ss-workspace">'+safetyFocus(g)+reminders+'<div class="ss-sections fl-card fl-bento">'+
      '<details class="task-service" data-safety-section="checks"><summary>Today’s safety checks</summary>'+checks+'</details>'+
      (own&&!held?'':'<details class="task-service" data-safety-section="records"><summary>'+(own?'Service records and notes':'Practice records and notes')+'</summary>'+ui.safetyOverview(g,scope)+'</details>')+
      '<details class="task-service oi-safety-guide" data-safety-section="guide"><summary>Full safety guide</summary>'+ui.safety(g)+'</details></div></div>';
  };
  ui.actions.todaySafety=()=>{
    const sheet=ui.sheet('Service Safety','<div class="td-content"></div>');sheet.dataset.homeList='';
    sheet.dataset.safetySheet='';
    sheet._render=()=>{
      const body=sheet.querySelector('.td-content');
      const open=[...body.querySelectorAll('[data-safety-section][open]')].map(el=>el.dataset.safetySection);
      const view=body.querySelector('[data-ss-view][aria-pressed=true]')?.dataset.ssView;
      body.innerHTML=ui.openingSafety(ui.guide());
      for(const section of body.querySelectorAll('[data-safety-section]'))section.open=open.includes(section.dataset.safetySection);
      if(view)body.querySelector('[data-ss-view="'+view+'"]')?.click();
    };
    sheet._render();
  };
})(window.MMConnected);

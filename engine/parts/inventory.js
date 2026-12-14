/* Opening-day precheck. The source reference is also the identity shared with Money and D1. */
(function(root, install){
  if(typeof module==='object' && module.exports) module.exports=install;
  else install(root.MMGuide);
})(globalThis,function(G){
  'use strict';
  /* The gear on her opening list. The third value joins an item to the engine's room need for the same job, which
     carries its estimate, its order and whether the suite she chose provides it. Build 126 (engine 1.8.30): task
     lighting and closed storage are on the list, so every room need is, and Money keeps their estimates when the
     list is first made. The four without a need are joined to her suite by their own key (G.openingPresets).
     Build 128 (engine 1.8.31): an item joined to a need is named as its need is, so every screen says the same
     words. The fourth value is the kind of product in the research library that gives an item with no need its
     estimate. No amount is written in this file. */
  const preset=[
    ['gear_bed','Treatment bed','chair'],['gear_chair','Practitioner stool','stool'],
    ['gear_trolley','Treatment trolley','trolley'],['gear_light','Task lighting','light'],['gear_storage','Closed storage','storage'],
    ['gear_warmer','Towel warmer','','Towel warmers'],
    ['gear_steamer','Facial steamer','','Facial steamers'],['gear_linens','Linens and covers','linens'],
    ['gear_speaker','Speaker','','Speakers'],['gear_trash','Covered trash can','','Covered trash cans']
  ].map(([id,name,need,kind])=>({sourceRefId:'preset:'+id,name,need,group:'gear',kind:kind || ''}));
  /* Build 153 (engine 1.8.42): content creation, from ChatGPT's research of 2026-12-08. Each row is optional: it is
     shown in the Content creation group, and it is on her list (and in Money) only once she says she has it or will get
     it. Taken off again, it is optional again. Nothing new is saved: a row she keeps is a record like any other, its id
     keeps the `preset:gear_` form and it is saved under the group 'gear'; the group is read from here. A suite never
     provides these, and no room task asks for them. `use` is what the row is for, said on its sheet. */
  const contentRows=[
    ['gear_camera','Filming phone or camera','Filming cameras','Film a room tour, an introduction or a short service explainer. The phone you have counts.'],
    ['gear_tripod','Phone tripod','Phone tripods','Holds your phone at the same height so you can film with both hands free.'],
    ['gear_video_light','Video light','Video lights','Lights a product label or a tabletop demo when the room light is uneven. A ring light you have counts.'],
    ['gear_phone_mic','Phone microphone','Phone microphones','Records a short explanation or a voiceover close to the phone.'],
    ['gear_overhead','Overhead phone stand','Overhead phone stands','Films from above for unboxings, product textures or a facial tray. Many also stand as a tripod, so you may only need one.']
  ].map(([id,name,kind,use])=>({sourceRefId:'preset:'+id,name,need:'',group:'content',kind,use}));
  const contentRow=id=>contentRows.find(r=>r.sourceRefId===id) || null;
  /* The bed types she can pick on her list, each read from the library's example of that type. */
  const bedType={hydraulic:'MMV-028',mechanical:'MMV-029'};
  /* An estimate for gear on her list is a library record whose price was read on its own page within the last
     `freshDays`: the amount, where it was read and the day. Of several, the lowest. Without one the item has no
     estimate and Money asks for her amount: unknown is never zero. */
  function libraryEstimate(records,asOf,pick){
    const usable=r=>r.onPage && typeof r.upfront==='number' && r.upfront>0 && /^https:\/\//.test(r.source || '') && G.isDate(r.checkedOn) &&
      !(G.tools.daysBetween(r.checkedOn,asOf)>G.tools.freshDays);
    const r=records.filter(pick).filter(usable).sort((a,b)=>a.upfront-b.upfront)[0];
    return r?{estPrice:r.upfront,source:r.vendor+' · '+r.product,sourceUrl:r.source,checkedOn:r.checkedOn,estNote:r.estimateNote || ''}:null;
  }
  const statuses=['still_need','at_home','in_suite','ordered','arriving_today'];
  const validId=id=>typeof id==='string' && /^(preset:gear_|vision:|custom:|delivery:)[a-zA-Z0-9:_-]{1,140}$/.test(id);
  const amount=v=>typeof v==='number' && Number.isFinite(v) && v>=0 && v<=10000000 ? Math.round(v*100)/100 : null;
  /* Build 250 (engine 1.8.54, plan format 17): one opening order per skincare brand. Its record is the brand's:
     `vision:brand:<brand id>` for a skincare brand of ours, `custom:line-<her words>` for a brand she names herself.
     The record keeps what it always kept for an opening purchase (the supplier's quote in confirmedPrice, ordered,
     received, the receipt reference) and two things of its own: `budget`, her opening budget for the order (the
     founder approved this saved amount on December 13, test site only), and `manual`, true for an order she added
     herself in Money. A budget is never a purchase: it marks nothing ordered, received or owned. Payments toward an
     order are kept by the ledger, as every other payment is, under the order's Money line (`inv:<record id>`). */
  const ORDER_ID=/^(vision:brand:brand:[a-z0-9][a-z0-9-]{0,50}|custom:line-[a-z0-9][a-z0-9-]{0,59})$/;
  const isOrder=id=>typeof id==='string' && ORDER_ID.test(id);
  const lineSlug=s=>String(s || '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
  // The orders with a payment in her ledger (Build 250), by record id: what she paid toward is never dropped.
  const paidOrders=ext=>new Set(Object.entries(ext?.ledger?.costs || {}).filter(([id,e])=>/^inv:/.test(id) && Array.isArray(e?.payments) && e.payments.length).map(([id])=>id.slice(4)).filter(isOrder));
  const text=(v,n)=>G.tools.words(v,n);
  const month=v=>typeof v==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  /* Build 132 (engine 1.8.32): what a suite's `provides` holds for a row on her list: the room need the row is joined
     to, or the row's own key for gear with no need. '' for anything a suite does not provide (her products, her
     machines, an item she added herself). */
  const suiteKey=item=>{const row=item && preset.find(p=>p.sourceRefId===item.id);return row?(row.need || row.sourceRefId.slice(7)):'';};
  /* Why a row is hers whatever a suite provides: she paid for it, it is on order, it arrived, or her Foundation
     answers say she has it. '' when nothing of hers is on record: an item she only marked as hers can still become
     the suite's. */
  function hers(item,need){
    if(item.paid)return 'paid';
    if(item.receivedOn || need?.state==='received')return 'received';
    if(['ordered','arriving_today'].includes(item.whereStatus) || need?.state==='ordered')return 'ordered';
    if(need?.state==='owned' && !need.providedBy && need.buy?.status!=='owned')return 'answers';
    return '';
  }
  function cleanItem(raw){
    if(!raw || !validId(raw.sourceRefId) || !text(raw.name,100))return null;
    const id=raw.sourceRefId;
    const item={id,sourceRefId:id,name:text(raw.name,100),group:raw.group==='products'?'products':'gear',
      whereStatus:statuses.includes(raw.whereStatus)?raw.whereStatus:raw.owned?'at_home':'still_need',
      owned:raw.owned===true,confirmedPrice:amount(raw.confirmedPrice),estPrice:amount(raw.estPrice)};
    for(const key of ['need','variant','source','sourceUrl','checkedOn','expiryYm','eta','receivedOn','receiptRef','suiteId','leadDays','requiredForRehearsal','quantity','paid','spot']){
      const v=raw[key];
      if(key==='expiryYm' && month(v))item[key]=v;
      if(['eta','receivedOn','checkedOn'].includes(key) && G.isDate(v))item[key]=v;
      if(key==='sourceUrl' && typeof v==='string' && /^https:\/\//.test(v))item[key]=v.slice(0,350);
      if(key==='source' && text(v,110))item[key]=text(v,110);
      if(['need','suiteId','receiptRef'].includes(key) && typeof v==='string' && /^[a-zA-Z0-9:_-]{1,140}$/.test(v))item[key]=v;
      if(key==='variant' && ['mechanical','hydraulic'].includes(v))item[key]=v;
      if(['quantity','leadDays'].includes(key) && Number.isInteger(v) && v>=1 && v<=9999)item[key]=v;
      if(['requiredForRehearsal','paid'].includes(key) && v===true)item[key]=true;
      // Build 132 (plan format 13): where she keeps it, in her own words ("Backbar cabinet"). It stays on her device.
      if(key==='spot' && text(v,60))item[key]=text(v,60);
    }
    if(isOrder(id)){const b=amount(raw.budget);if(b!==null && b>0)item.budget=b;if(raw.manual===true)item.manual=true;}
    return item;
  }
  function clean(raw){
    if(!raw?.initialized)return null;
    const records={}, dismissed=new Set();
    for(const value of Object.values(raw.records || {}).slice(0,450)){
      const item=cleanItem(value);if(item)records[item.id]=item;
    }
    for(const id of Array.isArray(raw.dismissed_preset_ids)?raw.dismissed_preset_ids:[])if(preset.some(p=>p.sourceRefId===id))dismissed.add(id);
    const out={initialized:true,records,dismissed_preset_ids:[...dismissed].sort()};
    if(raw.keepSkincare===true)out.keepSkincare=true;
    if(G.isDate(raw.rehearsalDate))out.rehearsalDate=raw.rehearsalDate;
    return out;
  }
  function reconcileInventory(state){
    const base=clean({...state,initialized:true}), records={}, active=new Set(), keep=state.keepIds instanceof Set?state.keepIds:new Set();
    // Build 153: a content creation row is on her list only while she keeps a record of it.
    const sources=[...preset,...(state.room||[]),...contentRows.filter(r=>base.records[r.sourceRefId]),...(state.vision?.openingProducts || []),...(state.vision?.openingDevices || [])];
    for(const input of sources){
      const seed=cleanItem(input);if(!seed || active.has(seed.id) || base.dismissed_preset_ids.includes(seed.id))continue;
      if(input.group==='content')seed.group='content';
      active.add(seed.id);
      const saved=base.records[seed.id];
      records[seed.id]=saved?{...seed,...saved,name:seed.name,group:seed.group}:seed;
      if(Object.hasOwn(input,'need')){if(input.need)records[seed.id].need=input.need;else delete records[seed.id].need;}
      if(seed.id.startsWith('vision:') && saved){records[seed.id].estPrice=seed.estPrice;if(seed.confirmedPrice!==null && saved.confirmedPrice===null)records[seed.id].confirmedPrice=seed.confirmedPrice;}
    }
    for(const item of Object.values(base.records)){
      if(active.has(item.id) || base.dismissed_preset_ids.includes(item.id))continue;
      // Build 126: an item kept under its need before its row existed (task lighting, closed storage) moves onto the row.
      const row=item.id.startsWith('delivery:') && preset.find(p=>p.need && 'delivery:'+p.need===item.id);
      if(row){
        const at=records[row.sourceRefId];
        if(at && at.whereStatus==='still_need' && !at.owned && !at.paid)records[row.sourceRefId]={...item,id:row.sourceRefId,sourceRefId:row.sourceRefId,name:row.name,need:row.need};
        continue;
      }
      if((item.id.startsWith('custom:') && !isOrder(item.id)) || item.whereStatus!=='still_need' || item.owned || item.paid)records[item.id]=item;
      // Build 250: what she said about a purchase outlives a change in her vision: a supplier's quote, her budget for an
      // opening order, an order she added herself in Money, or a payment she recorded toward it.
      else if(item.confirmedPrice!==null || item.budget!==undefined || item.manual || keep.has(item.id))records[item.id]=item;
    }
    return {...base,records};
  }
  /* Build 250: the skincare lines of her opening vision, one per brand: a skincare brand she picked for a service she
     opens with, or the brand of a product she plans to use or owns for one (a product of hers named with her own brand
     words joins a line of that name). Each line lists those products, so the order and its products are one purchase. */
  function visionLines(g,K){
    const lines=new Map(), skincare=new Set((K?.brands || []).filter(b=>b.kind==='skincare').map(b=>b.id));
    const add=(id,name,service)=>{if(!lines.has(id))lines.set(id,{id,name,service,products:[]});return lines.get(id);};
    for(const service of g.vision.services.filter(s=>s.intent==='open')){
      const picks=service.treatments?.some(t=>t.intent==='open')?service.treatments.filter(t=>t.intent==='open').map(t=>t.picks):[service.picks];
      for(const pick of picks)if(pick && !pick.later && service.group==='skincare')for(const b of pick.brands || [])add('vision:brand:'+b.id,b.name,service.id);
      for(const item of g.vision.collection.byService[service.id]?.items || []){
        if(item.kind!=='product' || item.outOfView || item.unavailable || !['planned','owned','committed'].includes(item.state))continue;
        const own=!item.brand && item.custom && service.group==='skincare' && lineSlug(item.brandName);
        const id=item.brand && skincare.has(item.brand)?'vision:brand:'+item.brand:own?'custom:line-'+own:'';
        if(!id)continue;
        const line=add(id,item.brandName,service.id), known=item.price, listed=known && known.per==='once' && !known.reference && !item.priceStale && !item.custom && typeof known.amount==='number';
        if(!line.products.some(p=>p.id==='vision:'+item.id))line.products.push({id:'vision:'+item.id,name:item.name,state:item.state,estPrice:listed?known.amount:null,
          source:typeof item.source==='string' && /^https:\/\//.test(item.source)?item.source:'',checkedOn:G.isDate(item.checkedOn)?item.checkedOn:''});
      }
    }
    return lines;
  }
  function openingSources(g,K){
    const openingProducts=[],openingDevices=[], seen=new Set();
    for(const service of g.vision.services.filter(s=>s.intent==='open')){
      const picks=service.treatments?.some(t=>t.intent==='open')?service.treatments.filter(t=>t.intent==='open').map(t=>t.picks):[service.picks];
      for(const pick of picks){
        if(!pick || pick.later)continue;
        for(const device of pick.systems || [])if(!seen.has(device.id)){
          const it=g.vision.collection.byService[service.id]?.items.find(x=>x.id===device.id);
          if(it?.outOfView || it?.unavailable)continue;
          openingDevices.push({sourceRefId:'vision:'+device.id,name:device.name,group:'gear',need:it?.need,owned:it?.state==='owned',
            estPrice:it?.price?.kind==='cash' && !it.priceStale?it.price.upfront:null,source:it?.brandName,sourceUrl:it?.source,checkedOn:it?.checkedOn});
          seen.add(device.id);
        }
      }
      const items=g.vision.collection.byService[service.id]?.items || [];
      for(const item of items){
        if(item.outOfView || item.unavailable || !['planned','owned','committed'].includes(item.state) || seen.has(item.id))continue;
        seen.add(item.id);
        const known=item.price, professional=known && known.per==='once' && !known.reference && !item.priceStale;
        const device=item.kind==='system', dest=device?openingDevices:openingProducts;
        dest.push({sourceRefId:'vision:'+item.id,name:item.name,group:device?'gear':'products',owned:item.state==='owned',
          need:item.need,confirmedPrice:item.custom && known?.kind==='own'?known.amount:null,estPrice:professional && !item.custom?known.amount:null,source:item.brandName,sourceUrl:item.source,checkedOn:item.checkedOn});
      }
    }
    // Build 250: every skincare line of her vision has its opening order, whether or not she picked its products yet.
    for(const line of visionLines(g,K).values())openingProducts.push({sourceRefId:line.id,name:line.name+' opening order',group:'products'});
    for(const n of g.shop.needs.filter(n=>n.group==='room' && (n.providedBy || n.state==='owned' || n.buy?.product || n.buy?.quote!=null))){
      if(!preset.some(p=>p.need===n.id) && !['ordered','received'].includes(n.state))openingDevices.push({sourceRefId:'delivery:'+n.id,name:n.name || n.title,need:n.id,group:'gear'});
    }
    // Keep the actual purchased line when a placed order outlives a Vision choice.
    for(const n of g.shop.needs){
      if(!['room','devices','skincare','supplies'].includes(n.group) || !['ordered','received'].includes(n.state) || preset.some(p=>p.need===n.id) || openingDevices.some(p=>p.need===n.id))continue;
      (['room','devices'].includes(n.group)?openingDevices:openingProducts).push({sourceRefId:n.group==='devices' && /^MMV-/.test(n.buy?.product)?'vision:'+n.buy.product:'delivery:'+n.id,name:n.name||n.title,
        need:n.id,group:['room','devices'].includes(n.group)?'gear':'products',whereStatus:n.state==='ordered'?'ordered':'at_home',eta:n.buy?.eta});
    }
    return {openingProducts,openingDevices};
  }
  function materialize(g,raw,K,paid){
    const sources=openingSources(g,K);
    for(const device of sources.openingDevices){
      const purchased=g.shop.needs.find(n=>n.id===device.need)?.buy?.product;
      if(purchased && device.sourceRefId.startsWith('vision:') && device.sourceRefId!=='vision:'+purchased)device.need='';
    }
    const room=(K.treatmentRoom||[]).filter(r=>raw.records?.[r.id] && !preset.some(p=>p.sourceRefId===r.id))
      .map(r=>({sourceRefId:r.id,name:r.name,group:'gear'}));
    const state=reconcileInventory({...raw,room,vision:sources,keepIds:paid instanceof Set?paid:new Set()});
    for(const item of Object.values(state.records)){
      const need=item.need && g.shop.needs.find(n=>n.id===item.need);
      if(!need)continue;
      const buy=need.buy || {};
      if(amount(buy.paid)!==null){item.paid=true;item.confirmedPrice=buy.paid;item.owned=false;}
      else if(amount(buy.quote)!==null && item.confirmedPrice===null)item.confirmedPrice=buy.quote;
      if(need.state==='owned' && !need.providedBy && !item.variant && !item.receivedOn && !['ordered','arriving_today'].includes(item.whereStatus)){item.owned=true;if(item.whereStatus==='still_need')item.whereStatus='at_home';}
      if(need.state==='ordered' && !item.receivedOn){item.whereStatus='ordered';item.owned=false;if(buy.eta)item.eta=buy.eta;}
      if(need.state==='received' && !['in_suite','at_home'].includes(item.whereStatus)){item.whereStatus='at_home';item.receivedOn=buy.receivedOn || g.asOf;}
    }
    /* Build 126: gear with no need of its own (towel warmer, steamer, speaker, trash can) can come with her suite too.
       Like a need the suite provides, it is read here and never saved: choose another suite and the item is back on
       her list. One she has, ordered or paid for stands as hers. */
    const spaces=g.spaces?.items || [], suite=spaces.find(s=>s.picked);
    for(const item of Object.values(state.records)){
      if(suite && !item.need && item.id.startsWith('preset:') && (suite.provides || []).includes(item.id.slice(7)) && item.whereStatus==='still_need' && !item.owned && !item.paid)
        item.providedBy={id:suite.id,label:suite.name || 'Space '+(spaces.indexOf(suite)+1)};
    }
    /* Build 128: the estimate for gear on her list is read from the research library here, each time. A bed type she
       picked takes the library's example of that type; gear with no need of its own takes the lowest listed price of
       its kind; any other room item keeps the estimate its need carries. `estNote` and `bedTypes` are read-only. */
    const catalog=K?.catalog?.records || [];
    const bedEstimate=type=>libraryEstimate(catalog,g.asOf,r=>r.id===bedType[type]);
    for(const item of Object.values(state.records)){
      const row=preset.find(p=>p.sourceRefId===item.id) || contentRow(item.id);
      const roomItem=K.treatmentRoom?.find(r=>r.id===item.id);
      if(!row && roomItem){
        for(const key of ['source','sourceUrl','checkedOn','estNote'])delete item[key];
        Object.assign(item,roomEstimate(roomItem,K,g.asOf)||{estPrice:null});
        continue;
      }
      if(!row)continue;
      const est=item.id==='preset:gear_bed'?(item.variant?bedEstimate(item.variant):null):row.need?null:libraryEstimate(catalog,g.asOf,r=>r.category===row.kind);
      for(const key of ['source','sourceUrl','checkedOn','estNote'])delete item[key];
      Object.assign(item,est || {estPrice:null});
    }
    state.bedTypes=Object.keys(bedType).map(id=>{
      const e=bedEstimate(id);
      return {id,amount:e?e.estPrice:null,source:e?e.source:'',sourceUrl:e?e.sourceUrl:'',checkedOn:e?e.checkedOn:'',note:e?e.estNote:''};
    });
    return state;
  }
  /* Build 250: her opening orders, one per skincare brand, as Money, her opening list and the Binder read them. Read
     every time from her vision, her opening list and her ledger; nothing here is saved. An order is shown when its brand
     is in her opening vision, when she added it herself, or when something of hers is on record for it (a quote, a
     payment, an order placed or received). A budget alone for a brand she took out of her vision waits, unseen, until
     she picks the brand again.
       products   the brand's products in her vision. A product is in the order unless she owns it or bought it apart
                  (her own quote or payment on the product: `separate`). A product in the order has no line of its own.
       listed     when every product in the order has a listed professional price, their sum (with the oldest day one
                  was read); otherwise null. Unknown is never zero.
       coveredBy  'line' when an order for her whole skincare line was placed, quoted or paid before brand orders
                  existed (Build 126) and this order has nothing of its own: the older order already counts it. */
  function openingOrders(g,inventory,K,paid){
    const records=inventory?.records || {}, vision=visionLines(g,K), brands=new Map((K?.brands || []).map(b=>[b.id,b]));
    const skin=(g.shop?.needs || []).find(n=>n.id==='skincare');
    const legacy=!!records['delivery:skincare'] || !!(skin && (['ordered','received'].includes(skin.state) || ['paid','quote','listed-paid'].includes(skin.cost?.kind)));
    const ids=[...vision.keys(),...Object.keys(records).filter(id=>isOrder(id) && !vision.has(id)).sort()];
    const out=[];
    for(const id of ids){
      const rec=records[id] || null, line=vision.get(id) || null, brand=id.startsWith('vision:brand:')?brands.get(id.slice(13)):null;
      const placed=!!rec && (rec.whereStatus!=='still_need' || !!rec.receivedOn);
      const committed=!!rec && (rec.confirmedPrice!==null || !!rec.paid || placed) || paid.has(id);
      if(!line && !rec?.manual && !committed)continue;
      const name=brand?.name || line?.name || (rec?.name || '').replace(/ opening (order|line)$/i,'') || 'Skincare';
      const products=(line?.products || []).map(p=>{const r=records[p.id];return {id:p.id,name:p.name,owned:!!r?.owned || p.state==='owned',separate:!!r && (r.confirmedPrice!==null || !!r.paid),estPrice:p.estPrice,source:p.source,checkedOn:p.checkedOn};});
      const inOrder=products.filter(p=>!p.separate && !p.owned), dates=inOrder.map(p=>p.checkedOn).filter(Boolean).sort();
      // A listed sum says where its prices were read: a product's page, else the brand's page.
      const url=inOrder.find(p=>p.source)?.source || (brand && /^https:\/\//.test(brand.source || '')?brand.source:'');
      const listed=inOrder.length && inOrder.every(p=>p.estPrice!==null) && url && dates.length===inOrder.length?
        {amount:G.tools.cents(inOrder.reduce((n,p)=>n+p.estPrice,0)),count:inOrder.length,source:'Listed prices of '+inOrder.length+' '+(inOrder.length===1?'pick':'picks'),sourceUrl:url,checkedOn:dates[0]}:null;
      const ownFigure=!!rec && (rec.budget!==undefined || committed);
      out.push({id,line:'inv:'+id,brand:brand?brand.id:'',name,label:name+' opening order',service:line?.service || 'skin',inVision:!!line,manual:!!rec?.manual,
        budget:rec?.budget ?? null,quote:rec && rec.confirmedPrice!==null && !rec.paid?rec.confirmedPrice:null,paidInFull:rec?.paid && rec.confirmedPrice!==null?rec.confirmedPrice:null,
        status:rec?rec.whereStatus:'still_need',receivedOn:rec?.receivedOn || '',placed,products:products.map(({source,checkedOn,...p})=>p),listed,
        coveredBy:legacy && !ownFigure?'line':'',
        terms:brand?{account:brand.account || '',hint:brand.orderingHint || '',source:brand.source || '',checkedOn:brand.checkedOn || ''}:null});
    }
    return out;
  }
  function selectInventorySummary(g){
    const data=g.openingInventory;
    if(!data)return null;
    const spaces=g.spaces?.items || [], suite=spaces.find(s=>s.picked);
    const rehearsal=data.rehearsalDate || g.roadmap?.items?.find(x=>x.id==='step:open-test')?.due || '';
    const lines=(g.money?.board?.setup?.groups || []).flatMap(group=>group.lines);
    // Build 250: a product is covered by its own brand's opening order (Build 126 covered every brand's products with one
    // order for her whole skincare line). An opening order is covered when that older order already counts it.
    const orders=g.openingOrders || [], inOrder=new Set(orders.flatMap(o=>o.products.filter(p=>!p.separate && !p.owned).map(p=>p.id)));
    const lineOrder=!!data.records['delivery:skincare'];
    // A product in an order already placed (her whole line's, or its brand's) is on its way: her list says so and keeps it there.
    const placed=new Set(orders.filter(o=>o.placed).flatMap(o=>o.products.filter(p=>!p.separate && !p.owned).map(p=>p.id)));
    const rows=Object.values(data.records).map(item=>{
      const line=lines.find(l=>l.sourceEntityId===item.id);
      const due=['ordered','arriving_today'].includes(item.whereStatus) && !!item.eta && item.eta<=g.asOf;
      const provided=item.providedBy || (item.need && g.shop.needs.find(n=>n.id===item.need)?.providedBy);
      /* Build 132: can she say "Suite provides" on this row? null for anything a suite does not provide.
         on: the suite she chose provides it. off: she can choose it. no-suite: she has not chosen a suite yet, so
         the screen opens her suites first. yours: something of hers is on record (`why`: paid, ordered, received or
         answers), so it stays hers and the choice is not offered. */
      const key=suiteKey(item), mine=key && !provided?hers(item,item.need && g.shop.needs.find(n=>n.id===item.need)):'';
      const suiteOption=!key?null:provided?{state:'on'}:mine?{state:'yours',why:mine}:!suite?{state:'no-suite'}:{state:'off'};
      const status=provided?'in_suite':due?'arriving_today':item.whereStatus;
      const suiteName=provided?.label || (g.spaces?.items || []).find(s=>s.id===item.suiteId)?.name || (!item.suiteId && suite?.name) || 'my suite';
      const place={at_home:'At home',in_suite:'In '+suiteName,still_need:'Still need',ordered:'Ordered',arriving_today:item.eta && item.eta<g.asOf?'Delivery overdue':'Arriving today'}[status];
      const expiryEnd=item.expiryYm?G.addDays(item.expiryYm.slice(0,4)+'-'+item.expiryYm.slice(5)+'-01',32):'';
      const expires=expiryEnd?G.addDays(expiryEnd.slice(0,7)+'-01',-1):'';
      const arrival=item.eta || (item.leadDays?G.addDays(g.asOf,item.leadDays):'');
      const linked=g.vision.offerings.filter(o=>o.uses?.some(u=>'vision:'+u.id===item.id)).map(o=>o.name);
      const neededFor=[...new Set([...linked,...(line?.neededFor || [])])];
      const hasItem=status==='at_home' || status==='in_suite';
      const order=isOrder(item.id)?orders.find(o=>o.id===item.id) || null:null;
      const byLine=lineOrder && item.group==='products' && item.id.startsWith('vision:');
      const covered=!line && (byLine || (item.group==='products' && inOrder.has(item.id)) || !!order?.coveredBy);
      const orderPlaced=covered && (byLine || placed.has(item.id) || !!order?.coveredBy);
      // `spot` is shown only while she has the item or her suite provides it.
      return {...item,...(order?{order}:{}),spot:hasItem?item.spot || '':'',suiteOption,covered,orderPlaced,hasItem,onHand:hasItem?(item.quantity??null):0,neededFor,provided:provided || null,status,place,amount:line?.amount??null,evidence:line?.status || 'missing',
        expiryAlert:item.group==='products' && !!expires && expires<=G.addDays(g.asOf,60),
        timingRisk:!!(rehearsal && item.requiredForRehearsal && ['still_need','ordered','arriving_today'].includes(status) && arrival && arrival>rehearsal)};
    });
    /* Build 250: an opening order is a budget and a quote for a brand, not a thing on her shelf. Her list (items and
       groups: what she has and where it is, My Suite, the binder) leaves it out; `orders` carries the ones Money shows,
       with their amount, so an estimate still counts them. */
    const items=rows.filter(i=>!isOrder(i.id)), orderRows=rows.filter(i=>i.order);
    const isStaged=i=>i.status==='in_suite' && (i.provided || !suite || !i.suiteId || i.suiteId===suite.id);
    /* Build 153: the content creation rows she has not put on her list. They are shown in the content group, after the
       rows she has, and in `optional`; `items` stays her list. An optional row is not hers yet: no amount, no place,
       nothing missing, and no line in Money. The group comes last, so a screen reading the groups by place still
       finds the room first and her products second; the screen chooses the order it shows them in. */
    const optional=contentRows.filter(r=>!data.records[r.sourceRefId]).map(r=>({id:r.sourceRefId,sourceRefId:r.sourceRefId,name:r.name,group:'content',use:r.use,
      optional:true,whereStatus:'',owned:false,confirmedPrice:null,estPrice:null,spot:'',suiteOption:null,covered:false,hasItem:false,onHand:0,neededFor:[],provided:null,
      status:'optional',place:'Optional',amount:null,evidence:'optional',expiryAlert:false,timingRisk:false}));
    for(const i of items)if(contentRow(i.id))i.use=contentRow(i.id).use;
    const groups=['gear','products','content'].map(group=>{
      const rows=items.filter(i=>i.group===group).sort((a,b)=>Number(b.status==='arriving_today')-Number(a.status==='arriving_today'));
      if(group==='content')rows.push(...optional);
      return {group,items:rows,inSuite:rows.filter(isStaged).length,
        total:G.tools.cents(rows.reduce((n,i)=>n+(i.amount??0),0)),missing:rows.filter(i=>i.amount===null && !i.covered && !i.optional).length};
    });
    // Build 128: which rows still have no amount, by name, so a screen can say what would complete her estimate.
    const unpriced=items.concat(orderRows).filter(i=>i.amount===null && !i.covered && !i.optional).map(i=>({id:i.id,name:i.name,group:i.group}));
    const orderTotal=orderRows.filter(i=>!i.covered).reduce((n,i)=>n+(i.amount??0),0), orderMissing=orderRows.filter(i=>i.amount===null && !i.covered).length;
    return {items,orders:orderRows,groups,optional,unpriced,bedTypes:data.bedTypes || [],suite:suite?{id:suite.id,label:suite.name || 'Space '+(spaces.indexOf(suite)+1)}:null,suiteName:suite?.name || 'my suite',inSuite:items.filter(isStaged).length,
      arriving:items.filter(i=>i.status==='arriving_today' && (!i.eta || i.eta===g.asOf)).length,total:G.tools.cents(groups.reduce((n,x)=>n+x.total,0)+orderTotal),missing:groups.reduce((n,x)=>n+x.missing,0)+orderMissing,rehearsalDate:rehearsal};
  }
  function syncOpeningInventory(input){
    const g=G.build(input), p=input.progress;
    if(G.newer(p))return p;
    const prior=p?.ext?.inventory, state=materialize(g,prior || {},input.knowledge,paidOrders(p?.ext));
    if(!prior?.initialized){
      const suite=g.spaces.items.find(s=>s.picked);
      for(const shelf of Array.isArray(input.legacyShelf)?input.legacyShelf:[]){
        if(!shelf || !/^[A-Za-z0-9_-]{1,40}$/.test(shelf.id) || !shelf.name)continue;
        const need=shelf.id.startsWith('buy-')?shelf.id.slice(4):'';
        const old=need && Object.values(state.records).find(i=>i.need===need);
        const id=old?.id || 'custom:legacy-'+shelf.id;
        const staged=shelf.where && (shelf.where===suite?.name || /^(my |in )?suite$/i.test(shelf.where));
        const item=cleanItem({...old,sourceRefId:id,name:old?.name || shelf.name,group:old?.group || (['product','supply'].includes(shelf.kind)?'products':'gear'),
          whereStatus:staged?'in_suite':'at_home',suiteId:staged?suite?.id:'',owned:old?old.owned:!need,quantity:shelf.qty,expiryYm:shelf.expiry?.slice(0,7)});
        if(item)state.records[id]=item;
      }
    }
    // Build 128: the estimate on a gear row is read from the library each time. It is not kept with her plan, so a
    // later research release never leaves an old amount behind in it.
    for(const item of Object.values(state.records))if(item.id.startsWith('preset:')){
      item.estPrice=null;
      for(const key of ['source','sourceUrl','checkedOn'])delete item[key];
    }
    return G.syncInventoryRecords(p,input.knowledge,state);
  }
  /* Build 132: "Suite provides", said on her opening list. The suite she chose for opening keeps what it provides
     in its own record (`provides`), and this writes there, so her list, the suite record and Money read one list
     and cannot disagree: the row reads "In Suite B", the suite record shows it ticked, Money shows $0 "Provided by
     Suite B". Each change is dated in her log with the suite's terms.
       on   An item she had only marked as hers becomes the suite's: the mark is replaced. An item she paid for,
            ordered or received, or one her Foundation answers say she has, stays hers and nothing is written.
            Without a chosen suite nothing is written either.
       off  The item leaves that suite's record and is back on her list as it was (a bed type she picked returns).
     Nothing is half done: if the row does not end up provided, her plan is returned as it was. */
  function suiteProvides(input,id,on){
    const p=input.progress, K=input.knowledge, at=input.asOf, g=G.build(input);
    const item=g.openingInventory?.records[id], key=suiteKey(item), suite=(g.spaces?.items || []).find(s=>s.picked);
    if(!key || !suite)return p;
    const listed=suite.provides || [], has=listed.includes(key), need=item.need && g.shop.needs.find(n=>n.id===item.need);
    let next=p;
    if(!on){
      if(!has)return p;
      next=G.saveSuiteRecord(next,K,suite.id,{provides:listed.filter(x=>x!==key)},at);
      if(item.spot)next=G.editOpeningItem(next,K,id,{spot:''},at);
      return syncOpeningInventory({...input,progress:next});
    }
    if(item.providedBy || need?.providedBy || hers(item,need))return p;
    if(need?.buy?.status==='owned')next=G.setBuy(next,K,need.id,{status:'open'},at);
    if(item.owned || item.whereStatus!=='still_need')next=G.editOpeningItem(next,K,id,{owned:false,whereStatus:'still_need',suiteId:''},at);
    if(!has)next=G.saveSuiteRecord(next,K,suite.id,{provides:[...listed,key]},at);
    next=syncOpeningInventory({...input,progress:next});
    const now=G.build({...input,progress:next}), row=now.openingInventory?.records[id];
    return row && (row.providedBy || (row.need && now.shop.needs.find(n=>n.id===row.need)?.providedBy))?next:p;
  }
  function updateOpeningInventory(input,id,patch){
    let p=syncOpeningInventory(input);
    if(G.newer(p))return p;
    // Build 132: `suiteProvides` in a patch is settled first; the rest of the patch is then saved as usual.
    if(patch && Object.hasOwn(patch,'suiteProvides')){
      const {suiteProvides:wanted,...rest}=patch;
      p=suiteProvides({...input,progress:p},id,wanted===true);
      const provided=!!G.selectInventorySummary(G.build({...input,progress:p}))?.items.find(i=>i.id===id)?.provided;
      // What she says about having it herself does not apply to an item her suite provides.
      if(wanted===true && provided)for(const key of ['owned','whereStatus','suiteId','eta'])delete rest[key];
      return Object.keys(rest).length?updateOpeningInventory({...input,progress:p},id,rest):p;
    }
    const g=G.build({...input,progress:p}), old=g.openingInventory.records[id], on=input.asOf, K=input.knowledge;
    if(!patch || (old?.paid && patch.owned===true))return p;
    const need=old?.need && g.shop.needs.find(n=>n.id===old.need);
    if(need && ['received','ordered'].includes(need.state) && (patch.remove || patch.owned || patch.whereStatus==='still_need'))return p;
    if(old?.confirmedPrice!==null && old?.confirmedPrice!==undefined && patch.remove)return p;
    // Build 250: an opening order she added herself in Money leaves the way it came. A payment or an order placed keeps it.
    if(patch.remove && isOrder(id) && old?.manual){
      if(old.paid || old.whereStatus!=='still_need' || paidOrders(p.ext).has(id))return p;
      return syncOpeningInventory({...input,progress:G.editOpeningItem(p,K,id,{manual:false,budget:null},on)});
    }
    if(patch.remove && old?.id.startsWith('vision:')){
      if(old.whereStatus!=='still_need')return p;
      const source=id.slice(7);
      if(source.startsWith('prod:') || source.startsWith('my:'))p=G.collect(p,K,source,{state:'later'},on);
      else for(const [key,slot] of Object.entries(p.prefer)){
        if(slot.systems?.includes(source))p=G.setPreference(p,K,key,{systems:slot.systems.filter(x=>x!==source)},on);
        const brand=source.replace(/^brand:/,'');
        if(source.startsWith('brand:') && slot.brands?.includes(brand))p=G.setPreference(p,K,key,{brands:slot.brands.filter(x=>x!==brand)},on);
      }
      if(need?.buy?.product===source && !['received','ordered','quoted'].includes(need.state))p=G.setBuy(p,K,need.id,{status:'open'},on);
      return syncOpeningInventory({...input,progress:p});
    }
    if(need && old && patch.owned!==undefined && !['ordered','received'].includes(need.state)){
      // Build 132: "I own this" on an item her suite provides stands as hers; the suite's record is not touched.
      if(patch.owned && (need.state!=='owned' || need.providedBy))p=G.setBuy(p,K,need.id,{status:'owned'},on);
      if(!patch.owned && need.buy?.status==='owned')p=G.setBuy(p,K,need.id,{status:'open'},on);
    }
    if(need && !need.providedBy && ['ordered','arriving_today'].includes(patch.whereStatus) && need.state!=='received'){
      const buy={status:'ordered'};
      if(G.isDate(patch.eta))buy.eta=patch.eta;
      else if(patch.whereStatus==='arriving_today')buy.eta=on;
      if(id.startsWith('vision:MMV-'))buy.product=id.slice(7);
      p=G.setBuy(p,K,need.id,buy,on);
    }
    const next=G.editOpeningItem(p,K,id,patch,on);
    const updated=next.ext?.inventory?.records[id];
    if(!old || !updated || !updated.receivedOn || old.receivedOn)return next;
    p=next;
    if(need?.state==='ordered')p=G.setBuy(p,K,need.id,{status:'received',receivedOn:on},on);
    const task=old.group==='products'?'step:sup-receive':old.need==='chair'?'step:bed-receive':'step:room-order';
    const callbacks=g.roadmap.callbacks.filter(c=>c.key===old.receiptRef ||
      (c.id===task && (!c.target && !c.question || [id,old.need].includes(c.target))));
    const message='Received '+updated.name+' · '+(updated.quantity || 1)+' '+(updated.whereStatus==='in_suite'?'in the suite':'at home');
    for(const cb of callbacks)p=G.clearCallback(p,K,cb.id,cb.target,cb.question);
    const receiptKey='receipt-'+Array.from(id).reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,0).toString(36).replace('-','n');
    return G.logCallbackReply(p,K,task,on,message,'',receiptKey);
  }
  /* Engine 1.8.40: her opening list as a Have or need sheet shows it. Before her list is started this is the list as
     it will be the moment she makes her first change (G.updateOpeningInventory starts it), so a sheet can show her
     rows before anything is saved. Once it is started this is G.selectInventorySummary, nothing else. Read only. */
  function previewInventorySummary(g,K){return selectInventorySummary(g.openingInventory?g:{...g,openingInventory:materialize(g,{},K)});}
  /* Build 126: the gear on her opening list, for the suite record. `key` is what a suite's `provides` holds for an
     item with no need of its own. */
  function roomEstimate(row,K,asOf){
    if(row.record)return libraryEstimate(K.catalog.records,asOf,r=>r.id===row.record);
    if(!G.isDate(row.checkedOn)||G.tools.daysBetween(row.checkedOn,asOf)>G.tools.freshDays||
       amount(row.amount)===null||!/^https:\/\//.test(row.sourceUrl))return null;
    return {estPrice:row.amount,source:'Room estimate',sourceUrl:row.sourceUrl,checkedOn:row.checkedOn};
  }
  function roomCatalog(g,K){
    const lines=g.money.board.setup.groups.flatMap(group=>group.lines);
    return (K.treatmentRoom||[]).map(r=>{
      const presetRow=preset.find(p=>p.sourceRefId===r.id);
      const line=lines.find(l=>l.sourceEntityId===r.id || (presetRow?.need && l.need===presetRow.need));
      const est=roomEstimate(r,K,g.asOf);
      return {...r,added:!!line,amount:line?line.amount:est?.estPrice??null,
        basis:line?.status||'estimate',sourceUrl:est?.sourceUrl||'',status:line?.ownedFrom||''};
    });
  }
  // Reuse the existing preset or bring back its excluded line without overwriting a quote.
  function addRoomItem(input,id){
    const K=input.knowledge, row=K.treatmentRoom?.find(r=>r.id===id);
    if(!row || G.newer(input.progress))return input.progress;
    const g=G.build(input);
    if(roomCatalog(g,K).find(r=>r.id===id)?.added)return input.progress;
    let p=input.progress;
    if(!g.openingInventory){
      // On a blank plan, adding one thing must not opt into the whole preset list.
      const visible=g.money.board.setup.groups.flatMap(group=>group.lines);
      const omitted=preset.filter(r=>!r.need||!visible.some(l=>l.need===r.need)).map(r=>r.sourceRefId);
      p=G.syncInventoryRecords(p,K,{initialized:true,keepSkincare:true,records:{},dismissed_preset_ids:omitted});
    }
    const presetRow=preset.find(p=>p.sourceRefId===id);
    const inv=p.ext.inventory;
    p=G.syncInventoryRecords(p,K,{...inv,dismissed_preset_ids:inv.dismissed_preset_ids.filter(x=>x!==id),
      records:{...inv.records,[id]:inv.records[id]||{sourceRefId:id,name:row.name,group:'gear',whereStatus:'still_need'}}});
    if(presetRow?.need)p=G.excludeRow(p,K,'need:'+presetRow.need,false);
    return G.excludeRow(p,K,'inv:'+id,false);
  }
  function openingPresets(){return preset.map(p=>({id:p.sourceRefId,key:p.sourceRefId.slice(7),name:p.name,need:p.need}));}
  G.extend({id:'inventory',gives:['openingInventory','openingOrders'],clean,share(slice){
    const result=clean(slice);
    for(const i of Object.values(result?.records || {})){
      delete i.spot;   // Build 132: where she keeps it is her own wording. It never leaves her device.
      if(i.id.startsWith('custom:') || i.id.startsWith('vision:my:') || i.id.startsWith('delivery:'))i.name=i.id.startsWith('custom:line-')?'Opening order':'Opening '+(i.group==='gear'?'equipment':'product');
    }
    return result;
  },read(c,g){
    const paid=paidOrders(c.ext);
    g.openingInventory=c.ext.inventory?.initialized?materialize(g,c.ext.inventory,c.k,paid):null;
    g.openingOrders=openingOrders(g,g.openingInventory,c.k,paid);
  },
  commands:{
    syncInventoryRecords(ctx,state){const next=clean(state);if(next)Object.assign(ctx.slice,next);},
    editOpeningItem(ctx,id,patch,on){
      if(!G.isDate(on) || !validId(id) || !ctx.slice.initialized || !patch)return;
      // Build 153: an optional content creation row joins her list the first time she says she has it or will get it.
      const row=contentRow(id);
      let old=ctx.slice.records[id] || (row && !patch.remove?{sourceRefId:id,name:row.name}:undefined);
      // Build 250: an opening order she adds herself in Money: a skincare brand of ours, or a brand she names.
      if(!old && isOrder(id) && patch.manual===true && !patch.remove){
        const brand=id.startsWith('vision:brand:')?(ctx.knowledge.brands || []).find(b=>b.id===id.slice(13) && b.kind==='skincare'):null;
        const own=id.startsWith('custom:line-') && text(patch.name,60);
        if(!brand && !(own && 'custom:line-'+lineSlug(own)===id))return;
        old={sourceRefId:id,name:(brand?brand.name:own)+' opening order',group:'products'};
      }
      if(!old && !id.startsWith('custom:'))return;
      if(isOrder(id) && old)patch={...patch,name:old.name,group:'products'};
      if(patch.remove){
        if(!old || !['still_need','at_home'].includes(old.whereStatus) || old.paid || old.confirmedPrice!==null)return;
        // Build 153: a content creation row taken off her list is optional again, so it is never dismissed.
        if(id.startsWith('preset:') && !contentRow(id) && !ctx.slice.dismissed_preset_ids.includes(id))ctx.slice.dismissed_preset_ids.push(id);
        if(id.startsWith('vision:'))return;
        delete ctx.slice.records[id];return;
      }
      const next=cleanItem({...old,...patch,sourceRefId:id});if(!next)return;
      // Build 132: where she keeps it is only kept while she has it. Saying she no longer has it lets it go.
      if(patch.whereStatus!==undefined && !['at_home','in_suite'].includes(next.whereStatus) && !Object.hasOwn(patch,'spot'))delete next.spot;
      if(next.whereStatus==='arriving_today' && !next.eta)next.eta=on;
      if(old?.whereStatus==='in_suite' && patch.whereStatus==='still_need' && old.paid)return;
      if(G.isDate(patch.rehearsalDate))ctx.slice.rehearsalDate=patch.rehearsalDate;
      else if(patch.rehearsalDate==='')delete ctx.slice.rehearsalDate;
      const delivery=old && ['ordered','arriving_today'].includes(old.whereStatus) && ['in_suite','at_home'].includes(next.whereStatus);
      if(delivery && !old.receivedOn){next.receivedOn=on;next.owned=false;}
      ctx.slice.records[id]=next;
    }
  },functions:{roomCatalog,addRoomItem,openingPresets,reconcileInventory,selectInventorySummary,previewInventorySummary,syncOpeningInventory,updateOpeningInventory}});
});

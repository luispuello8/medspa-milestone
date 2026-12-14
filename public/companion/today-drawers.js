/* Today shortcuts share the plan and its existing sheet stack. Refresh a parent after a child saves. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  function drawer(title,render){
    const sheet=ui.sheet(title,'<div class="td-content"></div>');
    sheet.dataset.homeList='';
    sheet._render=()=>{sheet.querySelector('.td-content').innerHTML=render(ui.guide());};
    sheet._render();
    return sheet;
  }
  function row(title,detail,action=''){
    return '<div class="td-stock-row"><div><strong>'+esc(title)+'</strong>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>'+action+'</div>';
  }
  const caption=text=>'<h3>'+esc(text)+'</h3>';
  const empty=text=>'<p class="td-empty">'+esc(text)+'</p>';
  /* Her suppliers (Build 165: My Suite's third part, and the old sheet). Per brand: its link and a small tag for the
     milestone it belongs to. No Save portal (the founder, December 8): her browser keeps her sign-ins, and we never
     keep account details. A portal page saved before still opens. */
  ui.supplierNames=g=>{
    const names=new Set(ui.G.lockedTaskContext(g).suppliers);
    for(const n of g.shop.needs)if(n.product?.record?.vendor)names.add(n.product.record.vendor.split(' / ')[0]);
    const task=g.roadmap.items.find(i=>i.id==='step:sup-apply');
    for(const t of task?.targets||[])names.add(t.label);
    // A skincare line added directly in Money is also a vendor, even before any product is selected.
    const known=new Set([...names].map(name=>String(name).trim().toLowerCase()));
    for(const order of g.openingOrders||[]){
      if(!order.name)continue;
      const brand=ui.K.brands.find(b=>b.id===order.brand),name=brand?.name||order.name;
      const key=String(name).trim().toLowerCase();
      if(key&&!known.has(key)){names.add(name);known.add(key);}
    }
    return [...names];
  };
  /* Build 178 (the founder, December 9: "we need to have an option yes no pending"). Per supplier: Account open?
     No · Pending · Yes. One tap saves (G.setSupplierAccount); a tap on the pressed one is Undo. Nothing is pressed until
     she says: not knowing is not No. Pending brings a check-back a week later, on Today when it is due. A Yes completes
     "Apply for your first supplier account". The milestone tag shows once, above the list, not on every row. */
  const ACCOUNT=[['no','No'],['pending','Pending'],['yes','Yes']];
  /* Build 238 (the finalized MVP direction, December 12): this screen is My Vendors. Each vendor has a picture of its
     kind (our own art, never a logo; the kind is the library's own `brand.kind`) and one status line. A vendor the
     library does not know has the plain box and no kind. */
  const KIND={skincare:['Skincare','Skincare products','vendor-skincare'],device:['Equipment','Treatment equipment','vendor-equipment'],supplies:['Supplies','Treatment supplies','vendor-supplies'],other:['Other','','vendor-supplies']};
  ui.vendorKind=name=>{const brand=ui.K.brands.find(b=>b.name.toLowerCase()===String(name).toLowerCase());return KIND[brand?.kind]?brand.kind:'other';};
  ui.vendorStatus=(state,ordered,back)=>ordered?'Ordered':state==='yes'?'Account open':state==='pending'?'Pending'+(back?' · check in '+ui.host.fmt(back.date,'short'):''):state==='no'?'Not open yet':'Not started';
  ui.supplierTarget=name=>{
    const brand=ui.K.brands.find(b=>b.name.toLowerCase()===String(name).toLowerCase());
    return brand?brand.id:'vendor:'+String(name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,33);
  };
  ui.supplierAccount=(g,target)=>{
    const a=(g.roadmap.questionAnswers||{})['step:sup-apply#account@'+target];
    return !a?'':a.state==='confirm'?'pending':a.answer==='Yes'?'yes':a.answer==='No'?'no':'';
  };
  ui.suppliersContent=g=>{
    const task=g.roadmap.items.find(i=>i.id==='step:sup-apply'), summary=g.today.shortcuts.suppliers, write=ui.host.canWrite();
    const chapter=g.homeJourney.chapters.find(c=>c.id==='vendors'), tag=chapter?'<span class="su-tag">'+esc(String(chapter.n).padStart(2,'0')+' · '+(chapter.label||'Vendors'))+'</span>':'';
    const names=ui.supplierNames(g), states=names.map(name=>ui.supplierAccount(g,ui.supplierTarget(name)));
    const links=names.map((name,at)=>{
      const brand=ui.K.brands.find(b=>b.name.toLowerCase()===name.toLowerCase()), target=ui.supplierTarget(name), state=states[at];
      const saved=g.today.portals[brand?.id];
      const url=saved || brand?.source || g.shop.needs.find(n=>n.product?.record?.vendor.split(' / ')[0]===name)?.product?.record.source;
      const source=summary.brands.find(b=>b.name===name);
      const stage=source && source.status==='ordered'?'Ordered':'';
      const back=state==='pending'?(task?.followUps||[]).find(f=>f.key==='step:sup-apply#account@'+target):null;
      const kind=ui.vendorKind(name), detail=source?.line||KIND[kind][1];
      return '<div class="td-stock-row su-row" data-supplier="'+esc(target)+'" data-kind="'+kind+'" data-status="'+(stage?'ordered':state||'none')+'"><img class="su-pic" src="/images/items/'+KIND[kind][2]+'.svg" alt="" width="44" height="44">'+
        '<div><strong>'+esc(name)+'</strong>'+(detail?'<small>'+esc(detail)+'</small>':'')+'<small class="su-status">'+esc(ui.vendorStatus(state,!!stage,back))+'</small></div>'+
        '<div class="su-acts">'+(url?ui.link(url,saved?'Open pro portal ↗':'Visit site ↗'):'')+'</div>'+
        '<div class="su-account" role="group" aria-label="'+esc(name)+': account open?"><span>Account open?</span><div>'+ACCOUNT.map(([id,label])=>
          '<button type="button" data-cx="supplierAccount" data-id="'+esc(target)+'" data-state="'+id+'" aria-pressed="'+(state===id)+'"'+(write?'':' disabled')+'>'+label+'</button>').join('')+'</div></div></div>';
    });
    // Grouped by kind, in one order, with a small heading only when she has more than one kind.
    const kinds=names.map(ui.vendorKind), shown=Object.keys(KIND).filter(k=>kinds.includes(k));
    const grouped=shown.map(k=>(shown.length>1?'<h4 class="su-kind">'+KIND[k][0]+'</h4>':'')+links.filter((row,at)=>kinds[at]===k).join('')).join('');
    const open=states.filter(s=>s==='yes').length, waiting=states.filter(s=>s==='pending').length;
    const tally=[open?open+' open':'',waiting?waiting+' pending':''].filter(Boolean).join(' · ');
    const head=links.length&&(tag||tally)?'<div class="su-head">'+tag+(tally?'<small>'+esc(tally)+'</small>':'')+'</div>':'';
    const waste=g.roadmap.items.find(i=>i.id==='comp:waste');
    const provider=waste && ui.G.milestoneAnswers(g,waste.id)?.questions.find(q=>q.id==='prompt-1' && q.state==='answered')?.answer;
    // No suppliers yet: they come from the products she picks in Services, so the empty state goes there (Build 174).
    const none='<div class="su-empty">'+empty('Choose your opening products or equipment to see their vendors and account links.')+
      (ui.host.canWrite()?button('Choose products in Services','suppliersServices','','primary'):'')+'</div>';
    return head+(grouped||none)+
      (waste?row('Sharps pickup',provider || 'Pickup or mail-back arrangement',button('View arrangement','safetyItem',waste.id)):'')+
      (task?caption('Wholesale application')+row(task.title,task.done?(task.answeredBy||'On file'):task.state==='waiting'?'Waiting to hear back':task.tileLabel,'<button class="cx-button" data-act="week-item" data-v="step:sup-apply">Open application</button>'):'')+
      (task?.followUps||[]).filter(f=>f.question!=='account').map(f=>row(f.targetLabel||task.title,'Waiting to hear back · Check in '+ui.date(f.date),button('Log reply','callbackReply',f.key))).join('');
  };
  ui.actions.todaySuppliers=()=>{const sheet=drawer('My Vendors',ui.suppliersContent);sheet.querySelector('.td-content')?.classList.add('su-suppliers');return sheet;};
  ui.actions.supplierAccount=(target,button)=>{
    if(!ui.host.canWrite())return;
    const g=ui.guide(), name=ui.supplierNames(g).find(n=>ui.supplierTarget(n)===target), pick=button?.dataset.state||'';
    if(!name||!ACCOUNT.some(([id])=>id===pick))return;
    const next=ui.supplierAccount(g,target)===pick?'':pick;
    ui.host.change(p=>ui.G.setSupplierAccount(p,ui.K,target,next,ui.host.today(),name));
    ui.host.refresh();
    document.querySelector('[data-home-list].is-open')?._render();
    const again=[...document.querySelectorAll('[data-cx=supplierAccount]')].find(b=>b.dataset.id===target&&b.dataset.state===pick);
    again?.focus({preventScroll:true});
  };
  // From the empty Suppliers part (My Suite, or its sheet): Services, with the sheet closed first.
  ui.actions.suppliersServices=()=>{
    const sheet=[...document.querySelectorAll('.c-layer.is-open')].pop();
    if(sheet)ui.host.closeThen(sheet,()=>ui.host.showTab('services'));else ui.host.showTab('services');
  };
  ui.actions.todayPortal=id=>{
    const brand=ui.K.brands.find(b=>b.id===id);
    if(!brand || !ui.host.canWrite())return;
    const sheet=ui.form(brand.name+' portal',ui.field('Pro account sign-in page','url',ui.guide().today.portals[id]||'','type="url" maxlength="350"')+'<p>Use the HTTPS sign-in page without account tokens or query parameters.</p>','Save portal',f=>{
      const value=String(f.get('url')||'').trim();
      if(value){
        let u;try{u=new URL(value);}catch{}
        if(!u||u.protocol!=='https:'||u.username||u.password||u.search||u.hash){
          const field=sheet.querySelector('[name=url]');field.setCustomValidity('Enter an HTTPS sign-in page without credentials or query parameters.');field.reportValidity();return false;
        }
      }
      ui.host.change(p=>ui.G.saveSupplierPortal(p,ui.K,id,value));
    });
    sheet.querySelector('input').oninput=e=>e.target.setCustomValidity('');
  };
  ui.actions.todayRule=id=>{
    if(!ui.host.canWrite())return;
    const g=ui.guide(),r=g.safety.binder.rules.find(i=>i.id===id);
    if(!r)return;
    ui.host.change(p=>ui.G.checkSafety(p,ui.K,id,!r.checked,g.asOf));
    ui.host.refresh();
    document.querySelector('[data-home-list].is-open')?._render();
  };
})(window.MMConnected);

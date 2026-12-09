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
    return [...names];
  };
  ui.suppliersContent=g=>{
    const task=g.roadmap.items.find(i=>i.id==='step:sup-apply'), summary=g.today.shortcuts.suppliers;
    const chapter=g.homeJourney.chapters.find(c=>c.id==='vendors'), tag=chapter?'<span class="su-tag">'+esc(String(chapter.n).padStart(2,'0')+' · '+(chapter.label||'Vendors'))+'</span>':'';
    const links=ui.supplierNames(g).map(name=>{
      const brand=ui.K.brands.find(b=>b.name.toLowerCase()===name.toLowerCase());
      const saved=g.today.portals[brand?.id];
      const url=saved || brand?.source || g.shop.needs.find(n=>n.product?.record?.vendor.split(' / ')[0]===name)?.product?.record.source;
      const source=summary.brands.find(b=>b.name===name);
      const stage=source && source.status==='ordered'?'Ordered':'';
      return row(name,[source?.line,stage].filter(Boolean).join(' · '),'<div class="su-acts">'+(url?ui.link(url,saved?'Open pro portal ↗':'Open supplier ↗'):'')+tag+'</div>');
    });
    const waste=g.roadmap.items.find(i=>i.id==='comp:waste');
    const provider=waste && ui.G.milestoneAnswers(g,waste.id)?.questions.find(q=>q.id==='prompt-1' && q.state==='answered')?.answer;
    // No suppliers yet: they come from the products she picks in Services, so the empty state goes there (Build 174).
    const none='<div class="su-empty">'+empty('Your suppliers come from the products you pick in Services. Each one shows here with its link.')+
      (ui.host.canWrite()?button('Choose products in Services','suppliersServices','','primary'):'')+'</div>';
    return (links.join('')||none)+
      (waste?row('Sharps pickup',provider || 'Pickup or mail-back arrangement',button('View arrangement','safetyItem',waste.id)):'')+
      (task?caption('Wholesale application')+row(task.title,task.done?'On file':task.state==='waiting'?'Waiting to hear back':task.tileLabel,'<button class="cx-button" data-act="week-item" data-v="step:sup-apply">Open application</button>'):'')+
      (task?.followUps||[]).map(f=>row(f.targetLabel||task.title,'Waiting to hear back · Check in '+ui.date(f.date),button('Log reply','callbackReply',f.key))).join('');
  };
  ui.actions.todaySuppliers=()=>drawer('My suppliers',ui.suppliersContent);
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

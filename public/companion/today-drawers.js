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
  ui.actions.todayInventory=()=>drawer('Inventory & Deliveries',g=>{
    const incoming=g.shop.needs.filter(n=>n.state==='ordered');
    const owned=g.shop.needs.filter(n=>n.state==='owned');
    const shelf=ui.host.shelf();
    return caption('Receiving')+(incoming.map(n=>row(n.name||n.title,n.buy.eta?'Expected '+ui.date(n.buy.eta):'On order',button('Mark received','todayReceived',n.id))).join('')||empty('No orders awaiting delivery.'))+
      caption('On the shelf')+(shelf.map(i=>row(i.name,i.qty+' on hand'+(i.expiry?' · Expires '+ui.date(i.expiry):''),button('Edit','todayStock',i.id))).join('')||empty('Received items appear here.'))+
      (owned.length?caption('Already owned')+owned.map(n=>row(n.name||n.title,'Already yours')).join(''):'');
  });
  ui.actions.todayStock=id=>{
    const item=ui.host.shelf().find(i=>i.id===id);
    if(!item||!ui.host.canWrite())return;
    ui.form(item.name,ui.field('Quantity on hand','qty',item.qty,'type="number" min="0" max="9999" step="1" required')+
      ui.field('Expiry date (optional)','expiry',item.expiry||'','type="date"'),'Save shelf item',
      f=>ui.host.saveShelfItem(id,Number(f.get('qty')),String(f.get('expiry')||'')));
  };
  ui.actions.todaySuppliers=()=>drawer('My suppliers',g=>{
    const names=new Set(ui.G.lockedTaskContext(g).suppliers);
    for(const n of g.shop.needs)if(n.product?.record?.vendor)names.add(n.product.record.vendor.split(' / ')[0]);
    const task=g.roadmap.items.find(i=>i.id==='step:sup-apply');
    for(const t of task?.targets||[])names.add(t.label);
    const links=[...names].map(name=>{
      const brand=ui.K.brands.find(b=>b.name.toLowerCase()===name.toLowerCase());
      const saved=g.today.portals[brand?.id];
      const url=saved || brand?.source || g.shop.needs.find(n=>n.product?.record?.vendor.split(' / ')[0]===name)?.product?.record.source;
      const summary=g.today.shortcuts.suppliers;
      const source=summary.brands.find(b=>b.name===name);
      const stage=source && source.status==='ordered'?'Ordered':'';
      const milestone=summary.task?'<button class="cx-button" data-act="week-item" data-v="'+esc(summary.task)+'">Open milestone</button>':'';
      return row(name,[source?.line,stage].filter(Boolean).join(' · '),'<div>'+ui.link(url,saved?'Open pro portal ↗':'Open supplier ↗')+(brand?button(saved?'Edit portal':'Save portal','todayPortal',brand.id):'')+milestone+'</div>');
    });
    return (links.join('')||empty('Select an opening supplier to see its link here.'))+
      (task?caption('Wholesale application')+row(task.title,task.done?'On file':task.tileLabel,'<button class="cx-button" data-act="week-item" data-v="step:sup-apply">Open application</button>'):'')+
      (task?.followUps||[]).map(f=>row(f.targetLabel||task.title,'Waiting to hear back · Check in '+ui.date(f.date),button('Log reply','callbackReply',f.key))).join('');
  });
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
  ui.actions.todaySafety=()=>drawer('Service Safety',g=>{
    const binder=g.safety.binder;
    if(binder.locked)return empty('Seal My Menu to unlock your custom safety rules')+'<button class="cx-button primary" data-act="tab" data-v="myMenu">Open My Menu</button>';
    return empty(g.safety.banner)+['before','during','after'].map(phase=>{
      const rules=binder.rules.filter(r=>r.phase===phase);
      return rules.length?caption(phase[0].toUpperCase()+phase.slice(1))+rules.map(r=>row(r.title,r.note,
        '<button class="cx-button" aria-pressed="'+r.checked+'" data-cx="todayRule" data-id="'+esc(r.id)+'">'+(r.checked?'Checked today':'Check')+'</button>')).join(''):'';
    }).join('')+(binder.rules.length?'':empty('No published checks match this menu yet.'));
  });
  ui.actions.todayRule=id=>{
    if(!ui.host.canWrite())return;
    const g=ui.guide(),r=g.safety.binder.rules.find(i=>i.id===id);
    if(!r)return;
    ui.host.change(p=>ui.G.checkSafety(p,ui.K,id,!r.checked,g.asOf));
    document.querySelector('[data-home-list].is-open')?._render();
  };
})(window.MMConnected);

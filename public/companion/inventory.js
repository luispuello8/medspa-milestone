/* One opening precheck, entered from Today and the milestone chapters. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const usd=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
  const summary=()=>ui.G.selectInventorySummary(ui.guide());
  function groupName(key){return key==='gear'?'Treatment Room Gear':'Facial Products';}
  function line(i){
    return '<button type="button" class="oi-row" data-cx="openingItem" data-id="'+esc(i.id)+'"><span><strong>'+esc(i.name)+'</strong>'+
      (i.amount===null?'':('<small>'+esc(i.provided?'Provided · $0':i.owned?'Owned · $0':usd(i.amount)+(i.evidence==='estimate'?' est.':''))+'</small>'))+'</span>'+
      '<span class="oi-where" data-status="'+esc(i.status)+'">'+esc(i.place)+'</span><span aria-hidden="true">›</span></button>';
  }
  function groupRows(group){
    const items=group.items, visible=items.slice(0,3).map(line).join('');
    if(items.length<=3)return visible;
    const more=items.length-3, label=group.group==='gear'?'room item':'product';
    return visible+'<details class="oi-more" data-list="'+group.group+'"><summary><span>'+more+' more '+label+(more===1?'':'s')+'</span><span>Show fewer</span></summary>'+items.slice(3).map(line).join('')+'</details>';
  }
  function content(s){
    if(!s)return '<p>Open your launch plan to review inventory.</p>';
    return '<div class="oi-summary"><span>Opening precheck</span><strong>'+s.inSuite+' of '+s.items.length+' in '+esc(s.suiteName)+'</strong><small>Inventory in Money · <b>'+usd(s.total)+'</b>'+(s.groups.some(g=>g.items.some(i=>i.evidence==='estimate'))?' est.':'')+(s.missing?' · '+s.missing+' prices to confirm':'')+'</small></div>'+
      s.groups.map(group=>'<section class="oi-group"><header><h3>'+groupName(group.group)+'</h3><small>Candle '+(group.group==='gear'?'05':'06')+'</small></header>'+
        (groupRows(group)||(group.group==='products'?'<p>Choose your opening products in Services.</p>'+button('Open Services','openingServices'):'<p>No room gear selected.</p>'))+'</section>').join('')+
      button('Add my own item','openingCustom')+'<div class="td-foot"><button type="button" class="td-link" data-iv="practice">Everything in My Practice</button></div>';
  }
  ui.actions.todayInventory=()=>{
    ui.host.openInventory();
    const sheet=ui.sheet('Opening inventory','<div data-inventory class="td-content oi-content"></div>');
    sheet.dataset.homeList='';
    sheet._render=()=>{
      const body=sheet.querySelector('.oi-content'), expanded=new Set([...body.querySelectorAll('.oi-more[open]')].map(el=>el.dataset.list));
      body.innerHTML=content(summary());
      for(const group of body.querySelectorAll('.oi-more'))group.open=expanded.has(group.dataset.list);
    };
    sheet.addEventListener('click',e=>{if(e.target.closest('[data-iv=practice]'))ui.host.closeThen(sheet,()=>ui.host.showTab('practice'));});
    sheet._render();
  };
  ui.actions.openingServices=()=>{const sheet=document.querySelector('[data-inventory]')?.closest('.c-layer');if(sheet)ui.host.closeThen(sheet,()=>ui.host.showTab('services'));};
  ui.stagingBar=g=>{
    const s=ui.G.selectInventorySummary(g), group=s?.groups[0];
    return group?'<div class="oi-staging"><strong>Stage your room</strong><span>'+group.inSuite+' of '+group.items.length+' room items in '+esc(s.suiteName)+'</span><progress value="'+group.inSuite+'" max="'+(group.items.length || 1)+'"></progress>'+button('Open inventory','todayInventory')+'</div>':'';
  };
  function edit(id,patch){
    ui.host.editInventory(id,patch);
    for(const parent of document.querySelectorAll('[data-home-list],.c-layer:has([data-day-sheet])'))parent._render?.();
    ui.host.refresh();
  }
  ui.actions.openingCustom=()=>{
    if(!ui.host.canWrite())return;
    ui.form('Add an opening item',ui.field('Item name','name','','type="text" required maxlength="100"')+
      ui.select('List','group',[['gear','Treatment Room Gear'],['products','Facial Products']],'gear')+
      ui.field('Confirmed price (optional)','price'),'Add item',f=>{
        const name=String(f.get('name')).trim();if(!name)return false;
        edit('custom:'+crypto.randomUUID(),{name,group:f.get('group'),whereStatus:'still_need',confirmedPrice:f.get('price')===''?null:Number(f.get('price'))});
      });
  };
  ui.actions.openingItem=id=>{
    const g=ui.host.openInventory(), s=ui.G.selectInventorySummary(g), i=s?.items.find(x=>x.id===id);
    if(!i)return;
    if(i.provided)return ui.actions.suite(i.provided.id);
    const suite=g.spaces.items.find(x=>x.picked), receiving=['ordered','arriving_today'].includes(i.status);
    const labels=[['still_need','Still need'],['at_home','At home'],['in_suite',suite?.name?'In '+suite.name:'In my suite'],['ordered','Ordered']];
    const choices=labels.filter(([k])=>!receiving || k!=='still_need');
    const quantity=ui.field(receiving?'Quantity received':'Quantity','qty',i.quantity || 1,'type="number" min="1" max="9999" step="1" required');
    const details=ui.field('Confirmed price (optional)','price',i.confirmedPrice??'')+

      (receiving?'':quantity)+
      '<label><input type="checkbox" name="rehearsal"'+(i.requiredForRehearsal?' checked':'')+'> Needed for rehearsal</label>'+
      ui.field('Rehearsal date','rehearsalDate',s.rehearsalDate,'type="date"')+
      ui.field('Supplier lead time (days)','lead',i.leadDays || '','type="number" min="1" max="9999" step="1"');
    const bed=i.id==='preset:gear_bed'?ui.select('Treatment bed','bed',[['','Current selection'],['mechanical','Mechanical / electric · $899 est.'],['hydraulic','Hydraulic · $749 est.'],['owned','Already owned · $0']],i.owned?'owned':i.variant || ''):'';
    const sheet=ui.sheet(i.name,'<p class="oi-item-sub">'+groupName(i.group)+' · Candle '+(i.group==='gear'?'05':'06')+'</p><form class="oi-form">'+
      ui.chips('Where is it?','place',choices,receiving?'ordered':i.whereStatus)+
      (receiving?quantity:'')+'<div data-oi-delivery>'+ui.field('Expected delivery (optional)','eta',i.eta || '','type="date"')+'</div>'+
      (i.group==='products'?ui.field('Expiration month (optional)','expiry',i.expiryYm || '','type="month"'):'')+'<details><summary>Price and item details</summary>'+bed+details+(i.neededFor.length?'<p>Needed for '+i.neededFor.map(esc).join(' · ')+'</p>':'')+
      (i.sourceUrl?ui.link(i.sourceUrl,i.source || 'Estimate source'):'')+'</details>'+
      (ui.host.canWrite()?'<button type="submit" class="cx-button primary wide">Save item</button>':'')+'</form>'+
      (ui.host.canWrite() && i.whereStatus==='still_need' && i.confirmedPrice===null && !i.paid?button('Remove from opening','openingRemove',i.id):''));
    const form=sheet.querySelector('form');
    const place=()=>form.elements.place.value;
    const sync=()=>{form.querySelector('[data-oi-delivery]').hidden=place()!=='ordered';};
    form.onchange=e=>{
      if(e.target.name==='bed'){
        const next=e.target.value==='owned'?'at_home':'still_need';
        if(form.elements.place.value!=='in_suite' || next==='still_need'){
          const radio=form.querySelector('input[name=place][value="'+next+'"]');if(radio)radio.checked=true;
        }
      }
      sync();
    };sync();
    form.onsubmit=e=>{
      e.preventDefault();if(sheet._closeRequested || !ui.host.canWrite())return;
      const f=new FormData(form),where=place(),price=f.get('price'),variant=f.get('bed');
      const owned=(variant==='owned' || (['at_home','in_suite'].includes(where) && !receiving && !i.receivedOn && price==='' && !i.paid && !i.variant)) && where!=='still_need';
      const patch={whereStatus:where,owned,quantity:Number(f.get('qty')),confirmedPrice:price===''?null:Number(price),expiryYm:f.get('expiry') || '',
        eta:where==='ordered'?String(f.get('eta')||''):i.eta||'',requiredForRehearsal:f.has('rehearsal'),rehearsalDate:f.get('rehearsalDate'),leadDays:f.get('lead')?Number(f.get('lead')):null};
      if(where==='in_suite')patch.suiteId=suite?.id || '';
      if(variant && variant!=='owned')patch.variant=variant;
      if(variant==='owned')patch.variant='';
      edit(id,patch);
      sheet._closeRequested=true;ui.host.closeThen(sheet,()=>{ui.host.refresh();ui.host.toast(receiving && where!=='ordered'?'Delivery received':'Item saved');});
    };
  };
  ui.actions.openingRemove=id=>{
    const sheet=document.querySelector('.c-layer.is-open .oi-form')?.closest('.c-layer');if(!sheet || !ui.host.canWrite())return;
    edit(id,{remove:true});
    ui.host.closeThen(sheet,()=>ui.host.refresh());
  };
  // Both entry points open the same previously built guide and record editors.
  ui.openingSafety=g=>{
    const binder=g.safety.binder, expiring=g.safety.expiringProducts || [];
    const reminders=expiring.length?'<section class="oi-group"><h3>Expiration reminders</h3>'+expiring.map(i=>button(i.name+' · '+i.expiryYm,'openingItem',i.id)).join('')+'</section>':'';
    const checks=binder.locked?'<p>Seal My Menu to unlock your custom safety rules.</p>'+button('Open My Menu','tab','myMenu'):
      ['before','during','after'].map(phase=>{
        const rows=binder.rules.filter(r=>r.phase===phase);if(!rows.length)return '';
        return '<section class="oi-group"><h3>'+esc(phase[0].toUpperCase()+phase.slice(1))+'</h3>'+rows.map(r=>'<div class="oi-rule">'+
          '<button type="button" data-cx="todayRule" data-id="'+esc(r.id)+'" aria-pressed="'+r.checked+'">'+(r.checked?'✓ ':'')+esc(r.title)+'</button>'+
          '<details><summary>Details and source</summary><p>'+esc(r.note)+'</p>'+ui.link(r.source?.url,r.source?.label)+'</details></div>').join('')+'</section>';
      }).join('') || '<p>No published checks match this menu yet.</p>';
    return reminders+checks+'<details class="oi-safety-guide"><summary>Safety guide, records and renewals</summary>'+ui.safety(g)+'</details>';
  };
  ui.actions.todaySafety=()=>{
    const sheet=ui.sheet('Service Safety','<div class="td-content"></div>');sheet.dataset.homeList='';
    sheet._render=()=>{const body=sheet.querySelector('.td-content'), open=body.querySelector('.oi-safety-guide')?.open;body.innerHTML=ui.openingSafety(ui.guide());if(open)body.querySelector('.oi-safety-guide').open=true;};
    sheet._render();
  };
})(window.MMConnected);

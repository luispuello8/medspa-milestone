/* One opening precheck, entered from Today and the milestone chapters. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const summary=()=>ui.G.selectInventorySummary(ui.guide());
  function groupName(key){return key==='gear'?'Treatment Room Gear':'Facial Products';}
  const productThumb='<img class="oi-product-thumb" src="/images/candle-01/illustrations/skincare.webp" width="40" height="40" alt="">';
  function ownProduct(item){
    return item.group==='products' && (item.id.startsWith('custom:') || item.id.startsWith('vision:my:'));
  }
  function line(i){
    const have=i.hasItem, status=i.provided?'Provided by suite':have?'Owned':i.place;
    const location=have?[i.onHand===null?'Qty to confirm':'Qty '+i.onHand,i.place].filter(Boolean).join(' · '):'';
    return '<button type="button" class="oi-row" data-cx="openingItem" data-id="'+esc(i.id)+'">'+
      (ownProduct(i)?productThumb:'<span class="oi-check" aria-hidden="true" data-have="'+have+'">'+(have?'✓':'')+'</span>')+
      '<span><strong>'+esc(i.name)+'</strong>'+(location?'<small>'+esc(status)+' · '+esc(location)+'</small>':'')+'</span>'+
      (have?'':'<span class="oi-where" data-status="'+esc(i.status)+'">'+esc(status)+'</span>')+'</button>';
  }
  function groupRows(group){
    const items=group.items, visible=items.slice(0,3).map(line).join('');
    if(items.length<=3)return visible;
    const more=items.length-3, label=group.group==='gear'?'room item':'product';
    return visible+'<details class="oi-more" data-list="'+group.group+'"><summary><span>'+more+' more '+label+(more===1?'':'s')+'</span><span>Show fewer</span></summary>'+items.slice(3).map(line).join('')+'</details>';
  }
  function content(s){
    if(!s)return '<p>Open your launch plan to see your essentials.</p>';
    return s.groups.map(group=>'<section class="oi-group"><header><h3>'+groupName(group.group)+'</h3></header>'+
        (groupRows(group)||(group.group==='products'?'<p>Choose your opening products in Services.</p>'+button('Open Services','openingServices'):'<p>No room gear selected.</p>'))+'</section>').join('')+
      button('Add my own product','openingCustom');
  }
  ui.actions.todayInventory=()=>{
    ui.host.openInventory();
    const sheet=ui.sheet('Opening essentials','<div data-inventory class="td-content oi-content"></div>');
    sheet.dataset.homeList='';
    sheet._render=()=>{
      const body=sheet.querySelector('.oi-content'), expanded=new Set([...body.querySelectorAll('.oi-more[open]')].map(el=>el.dataset.list));
      body.innerHTML=content(summary());
      for(const group of body.querySelectorAll('.oi-more'))group.open=expanded.has(group.dataset.list);
    };
    sheet._render();
  };
  ui.actions.openingServices=()=>{const sheet=document.querySelector('[data-inventory]')?.closest('.c-layer');if(sheet)ui.host.closeThen(sheet,()=>ui.host.showTab('services'));};
  ui.stagingBar=g=>{
    const s=ui.G.selectInventorySummary(g), group=s?.groups[0];
    return group?'<div class="oi-staging"><strong>Stage your room</strong><span>'+group.inSuite+' of '+group.items.length+' room items in '+esc(s.suiteName)+'</span><progress value="'+group.inSuite+'" max="'+(group.items.length || 1)+'"></progress>'+button('Opening essentials','todayInventory')+'</div>':'';
  };
  function edit(id,patch){
    ui.host.editInventory(id,patch);
    for(const parent of document.querySelectorAll('[data-home-list],.c-layer:has([data-day-sheet])'))parent._render?.();
    ui.host.refresh();
  }
  function openItem(id){
    const g=ui.host.openInventory(), s=ui.G.selectInventorySummary(g);
    const item=id?s?.items.find(x=>x.id===id):{hasItem:true,status:'at_home',whereStatus:'at_home',group:'products'};
    if(!item)return;
    const canWrite=ui.host.canWrite(), incoming=['ordered','arriving_today'].includes(item.status);
    const supplied=!!item.provided, suite=g.spaces.items.find(x=>x.picked);
    const fromFoundation=item.need && g.shop.needs.some(n=>n.id===item.need && n.fromAnswers && n.state==='owned');
    const fixed=supplied || !!item.receivedOn || !!fromFoundation || (item.paid && item.hasItem);
    const places=[['at_home','At home'],['in_suite',suite?.name?'In '+suite.name:'In my suite']];
    const previousSuite=item.suiteId && item.whereStatus==='in_suite' && item.suiteId!==suite?.id;
    if(previousSuite)places.push(['previous',item.place]);
    const preview=(!id || ownProduct(item))?'<div class="oi-product-preview" data-oi-preview>'+productThumb+'</div>':'';
    const identity=id?'':ui.field('Item name','name','','type="text" required maxlength="100"')+
      ui.chips('What are you adding?','group',[['products','My own product'],['gear','Room gear']],item.group);
    const possession=fixed?'<p>'+esc(supplied?'Provided by '+item.provided.label:'I own this')+'</p>':
      ui.chips('Do you have it?','have',[['yes','I own this'],['no',incoming?'Still on order':'Still need']],item.hasItem?'yes':'no');
    const quantity=ui.field(incoming?'Quantity received':'How many?','qty',item.quantity || 1,'type="number" min="1" max="9999" step="1" inputmode="numeric" required');
    const location=supplied?'<p>'+esc(item.place)+'</p>':ui.chips('Where is it?','place',places,previousSuite?'previous':item.whereStatus==='in_suite'?'in_suite':'at_home');
    const tracking=incoming?'':'<label><input type="checkbox" name="onOrder"> Already ordered</label>';
    const details='<details class="oi-options"><summary>More details</summary>'+
      '<div data-oi-order>'+tracking+ui.field('Expected delivery','eta',item.eta || '','type="date"')+'</div>'+
      '<div data-oi-product>'+ui.field('Expiration month','expiry',item.expiryYm || '','type="month"')+'</div>'+
      '<label data-oi-rehearsal><input type="checkbox" name="rehearsal"'+(item.requiredForRehearsal?' checked':'')+'> Needed for rehearsal</label>'+
      '<div data-oi-timing>'+ui.field('Rehearsal date','rehearsalDate',s.rehearsalDate,'type="date"')+
      ui.field('Supplier lead time (days)','lead',item.leadDays || '','type="number" min="1" max="9999" step="1"')+'</div>'+
      (item.neededFor?.length?'<p>Needed for '+item.neededFor.map(esc).join(' · ')+'</p>':'')+
      (canWrite && item.whereStatus==='still_need' && item.confirmedPrice===null && !item.paid?button('Remove from opening','openingRemove',id):'')+'</details>';
    const sheet=ui.sheet(id?item.name:'Add an item','<form class="oi-form">'+preview+identity+possession+
      '<div data-oi-held>'+quantity+location+'</div>'+details+
      (canWrite?'<button class="cx-button primary wide" type="submit">'+(id?'Save item':'Add item')+'</button>':'')+'</form>');
    const form=sheet.querySelector('form'), fields=form.elements;
    const hasItem=()=>fixed || fields.have.value==='yes';
    function sync(){
      const have=hasItem(), group=fields.group?.value || item.group;
      const previewBox=form.querySelector('[data-oi-preview]');
      if(previewBox)previewBox.hidden=group!=='products';
      form.querySelector('[data-oi-held]').hidden=!have;
      fields.qty.disabled=!have;
      form.querySelector('[data-oi-product]').hidden=group!=='products';
      form.querySelector('[data-oi-order]').hidden=have;
      fields.eta.closest('label').hidden=!incoming && !fields.onOrder?.checked;
      form.querySelector('[data-oi-rehearsal]').hidden=have;
      form.querySelector('[data-oi-timing]').hidden=have || !fields.rehearsal.checked;
      form.querySelector('.oi-options').hidden=have && group!=='products' && !item.neededFor?.length;
    }
    form.onchange=sync;sync();
    form.onsubmit=e=>{
      e.preventDefault();
      if(sheet._closeRequested || !ui.host.canWrite())return;
      const have=hasItem(), group=fields.group?.value || item.group;
      const name=fields.name?.value.trim();if(!id && !name){fields.name.focus();return;}
      const destination=supplied?'in_suite':fields.place.value;
      const where=have?(destination==='previous'?'in_suite':destination):incoming?item.whereStatus:fields.onOrder?.checked?'ordered':'still_need';
      const patch=id?{}:{name,group};
      if(!supplied){
        patch.whereStatus=where;
        if(!id || have!==item.hasItem){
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
      ui.host.closeThen(sheet,()=>{ui.host.refresh();ui.host.toast(incoming && have?'Delivery received':'Item saved');});
    };
  }
  ui.actions.openingCustom=()=>{if(ui.host.canWrite())openItem();};
  ui.actions.openingItem=id=>openItem(id);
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
    return ui.safetyOverview(g)+reminders+'<details class="task-service"><summary>Today’s safety checks</summary>'+checks+'</details><details class="oi-safety-guide"><summary>Safety guide, records and renewals</summary>'+ui.safety(g)+'</details>';
  };
  ui.actions.todaySafety=()=>{
    const sheet=ui.sheet('Service Safety','<div class="td-content"></div>');sheet.dataset.homeList='';
    sheet._render=()=>{const body=sheet.querySelector('.td-content'), open=body.querySelector('.oi-safety-guide')?.open;body.innerHTML=ui.openingSafety(ui.guide());if(open)body.querySelector('.oi-safety-guide').open=true;};
    sheet._render();
  };
})(window.MMConnected);

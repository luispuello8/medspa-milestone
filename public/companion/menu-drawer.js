/* The sheet edits one local draft. Only its final submit changes the owner's plan. */
(function(root){
  'use strict';
  function open(host,c,vision,service,existing,onSave,onDetails){
    if(!service.inVision || vision.myMenu.locked || !host.canWrite())return;
    const e=c.e, initial=existing && JSON.stringify(host.offeringState(existing.id));
    const items=new Map((vision.collection.byService[service.id]?.items||[]).filter(i=>!i.unavailable&&!i.outOfView).map(i=>[i.id,i]));
    for(const ref of existing?.uses||[])if(!items.has(ref.id))items.set(ref.id,ref);
    const chosen=new Set(existing?existing.uses.filter(r=>r.role!=='optional').map(r=>r.id):items.size===1?[...items.keys()]:[]);
    const eligible=new Map(host.addOnOptions({service:service.id}).map(i=>[i.id,i]));
    const extras=new Map();
    for(const r of existing?.uses||[])if(r.role==='optional'){
      eligible.set(r.id,items.get(r.id)||r);
      extras.set(r.id,{name:r.upgrade?.name||r.name,amount:r.upgrade?.amount??null,minutes:r.upgrade?.minutes??null});
    }
    let serial=0;
    for(const extra of existing?.customExtras||[])extras.set('custom-'+(++serial),{...extra});
    const top=[...eligible.keys()];
    const brands=[...new Set([...items.values()].map(i=>i.brandName).filter(Boolean))];
    const isDevice=i=>i.kind==='system';
    const devices=[...items.values()].filter(isDevice);
    let filter='all';
    let expanded=false;
    let share=existing?.sharedExtras, visits=existing?.seriesVisits||1;
    const presets=service.treatments.filter(t=>t.selected);
    if(!presets.length && service.id==='skin')presets.push({name:'Signature Facial'}, {name:'Custom Facial'});
    let visit=existing?.visit||'';
    const heading=existing?'Edit service':'Add a service';
    const sheet=host.openSheet(heading,'<form class="md-form tm-inline-form"><header><div><small>'+e(service.name)+'</small><h2>'+heading+'</h2></div>'+c.menuClose()+'</header>'+
      '<fieldset><legend>Treatment</legend><label>Name<input name="name" required maxlength="60" value="'+e(existing?.label||'')+'"></label><div class="md-names">'+presets.map(t=>'<button type="button" data-name="'+e(t.name)+'" data-visit="'+e(t.id||'')+'"><i>'+c.pic(t.id?t:service)+'</i>'+e(t.name)+'</button>').join('')+'</div>'+
      (existing?.seriesVisits>1?'<div class="md-types" aria-label="Visit type"><button type="button" data-series="1">Single visit</button><button type="button" data-series="3">Package / Series</button></div>':'')+
      '<label data-series-field>Visits in series<input name="visits" type="number" min="2" max="20" step="1" value="'+(visits>1?visits:3)+'"></label>'+
      '<div class="tm-terms"><label>Price per visit ($)<input type="number" name="amount" required min="0" max="10000000" step=".01" value="'+(existing?.amount??'')+'"></label><label>Time per visit (min)<input type="number" name="minutes" required min="5" max="600" value="'+(existing?.minutes??'')+'"></label></div></fieldset>'+
      '<fieldset><legend>From your vision</legend><div class="md-filters" aria-label="Filter by brand or device"></div><div class="md-picker-summary"><small aria-live="polite" data-selected-count></small><button type="button" data-expand-items hidden></button></div><div class="md-strip" role="group" aria-label="Products and devices"></div></fieldset>'+
      '<details class="md-enhancements"><summary>Optional enhancements</summary><div class="md-grid"></div><div class="md-chips"></div><div class="md-extra-editor"></div><label class="md-share"><input type="checkbox" role="switch"> Show as shared menu enhancements</label></details>'+
      '<footer><button type="submit" class="tm-quick-add">'+(existing?'Save changes':'Add to menu')+'</button></footer>'+(existing?'<button type="button" class="mmv-text" data-details>More treatment options</button>':'')+'</form>',true);
    const form=sheet.querySelector('form'),field=name=>form.elements.namedItem(name),box=sel=>form.querySelector(sel);
    if(!existing)root.MMEmber.controlHint(host,'first-treatment','This saves the treatment, price and visit time to My Menu. You can edit them later.',box('button[type="submit"]'),box('footer'));
    function renderVisit(){
      for(const b of form.querySelectorAll('[data-series]'))b.setAttribute('aria-pressed',String((visits>1)===(b.dataset.series==='3')));
      box('[data-series-field]').hidden=visits===1;field('visits').disabled=visits===1;
    }
    function renderItems(){
      const groups=[['all','All',items.size],...(devices.length?[['device','Device',devices.length]]:[]),...brands.map(b=>[b,b,[...items.values()].filter(i=>i.brandName===b).length])];
      box('.md-filters').innerHTML=groups.map(([id,label,n])=>'<button type="button" data-filter="'+e(id)+'" aria-pressed="'+(filter===id)+'">'+e(label)+' ('+n+')</button>').join('');
      const matches=[...items.values()].filter(i=>filter==='all'||(filter==='device'?isDevice(i):i.brandName===filter));
      const toggle=box('[data-expand-items]');
      toggle.hidden=matches.length<=3;
      toggle.setAttribute('aria-expanded',String(expanded));
      toggle.textContent=expanded?'Show fewer':'Show all '+matches.length;
      toggle.setAttribute('aria-label',expanded?'Show fewer products and devices':'Show all '+matches.length+' '+(filter==='all'?'products and devices':filter==='device'?'devices':filter+' products'));
      const visible=matches.length>3&&!expanded?matches.slice().sort((a,b)=>Number(chosen.has(b.id))-Number(chosen.has(a.id))).slice(0,2):matches;
      box('.md-strip').innerHTML=visible.map(i=>{
        const brand=filter!==i.brandName && i.brandName?'<small>'+e(i.brandName)+'</small>':'';
        return '<button type="button" data-item="'+e(i.id)+'" aria-pressed="'+chosen.has(i.id)+'"><i>'+c.pic(i)+'</i><span>'+e(i.name||i.id)+brand+'</span><b aria-hidden="true"></b></button>';
      }).join('')||(items.size?'':'<small>No products or devices in this service yet.</small>');
      updateCount();
    }
    function updateCount(){
      box('[data-selected-count]').textContent=items.size?chosen.size+' selected for this treatment':'';

    }
    const terms=x=>[x.amount!=null?'+'+c.money(x.amount):'',x.minutes!=null?x.minutes+' min':''].filter(Boolean).join(' · ');
    const editors=new Map(),previousBase=new Set();
    function renderExtras(){
      box('.md-grid').innerHTML=top.map(id=>{const i=eligible.get(id),x=extras.get(id);return '<button type="button" data-extra="'+e(id)+'" aria-pressed="'+!!x+'"><i>'+c.pic(i)+'</i><span>'+e(x?.name||i.name)+(x?'<small>'+e(terms(x))+'</small>':'')+'</span></button>';}) .join('');
      box('.md-chips').innerHTML=[...extras].filter(([id])=>!top.includes(id)).map(([id,x])=>'<span><button type="button" data-extra="'+e(id)+'" aria-pressed="true" aria-label="Remove '+e(x.name||'custom add-on')+'">'+e(x.name||'Custom add-on')+' &times;</button></span>').join('');
      for(const [id,panel] of editors)if(!extras.has(id)){panel.remove();editors.delete(id);}
      for(const [id,x] of extras)if(!editors.has(id))mountDetails(id,x);
      box('.md-share').hidden=extras.size<4;
      box('.md-share input').checked=share??extras.size>=4;
    }
    function mountDetails(id,x){
      const panel=document.createElement('details');
      panel.className='md-extra-details';
      panel.innerHTML='<summary></summary>'+
        '<label>Enhancement name<input data-extra-name required maxlength="40" value="'+e(x.name)+'"></label><div class="tm-terms"><label>Extra price ($)<input type="number" data-price min="0" max="10000000" step=".01" value="'+(x.amount??'')+'"></label><label>Extra minutes<input type="number" data-min min="0" max="600" step="1" value="'+(x.minutes??'')+'"></label></div>';
      const name=panel.querySelector('[data-extra-name]'),price=panel.querySelector('[data-price]'),min=panel.querySelector('[data-min]');
      const label=()=>{panel.querySelector('summary').textContent=(x.name||'Custom add-on')+' details';};
      label();
      panel.addEventListener('input',()=>{
        x.name=name.value.trim();x.amount=price.value===''?null:price.valueAsNumber;x.minutes=min.value===''?null:min.valueAsNumber;
        name.setCustomValidity(x.name?'':'Enter an enhancement name.');label();renderExtras();
      });
      panel.addEventListener('invalid',()=>{panel.open=true;},true);
      editors.set(id,panel);box('.md-extra-editor').append(panel);
    }
    function addExtra(id,name){
      if(chosen.delete(id))previousBase.add(id);
      extras.set(id,{name,amount:null,minutes:null});renderItems();renderExtras();
    }
    function toggleExtra(id){
      if(extras.has(id)){
        extras.delete(id);if(previousBase.delete(id))chosen.add(id);
        renderItems();renderExtras();
      }else addExtra(id,eligible.get(id).name);
      [...form.querySelectorAll('[data-extra]')].find(b=>b.dataset.extra===id)?.focus({preventScroll:true});
    }
    form.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b)return;
      if(b.dataset.name){visit=service.treatments.some(t=>t.id===b.dataset.visit)?b.dataset.visit:'';field('name').value=b.dataset.name;field('amount').focus();}
      else if(b.hasAttribute('data-details')){host.closeThen(sheet,()=>onDetails());}
      else if(b.dataset.series){visits=Number(b.dataset.series);renderVisit();}
      else if(b.hasAttribute('data-expand-items')){expanded=!expanded;renderItems();}
      else if(b.dataset.filter){expanded=false;filter=b.dataset.filter;renderItems();box('.md-filters [aria-pressed=true]')?.focus({preventScroll:true});}
      else if(b.dataset.item){const id=b.dataset.item;if(extras.has(id)){extras.delete(id);previousBase.delete(id);renderExtras();}if(chosen.has(id))chosen.delete(id);else chosen.add(id);b.setAttribute('aria-pressed',String(chosen.has(id)));updateCount();}
      else if(b.dataset.extra)toggleExtra(b.dataset.extra);
    });
    box('.md-share input').onchange=ev=>{share=ev.target.checked;};
    form.onsubmit=ev=>{
      ev.preventDefault();if(!host.canWrite())return;
      const name=field('name').value.trim();if(!name){field('name').focus();return;}
      const current=host.guide().vision;
      if(!current.services.some(s=>s.id===service.id&&s.inVision) || current.myMenu.locked || existing && JSON.stringify(host.offeringState(existing.id))!==initial){host.toast('Your menu changed. Reopen this treatment.');return;}
      const uses=[...chosen], upgrades=[],customExtras=[];
      for(const [id,x] of extras){if(id.startsWith('custom-'))customExtras.push(x);else{uses.push(id);upgrades.push({use:id,...x});}}
      if(uses.length>24){host.toast('Choose up to 24 products and devices per treatment.');return;}
      const patch={name,visit,service:service.id,kind:'treatment',amount:field('amount').valueAsNumber,minutes:field('minutes').valueAsNumber,seriesVisits:visits===1?1:field('visits').valueAsNumber,uses,upgrades,customExtras,sharedExtras:share??(extras.size>=4?true:null),status:'ready'};
      if(existing)patch.id=existing.id;else patch.approaches=service.approaches.chosen;
      const result=host.change(p=>host.G.setOffering(p,host.knowledge,patch,host.today()),true).vision;
      const saved=result.offerings.find(o=>existing?o.id===existing.id:!vision.offerings.some(old=>old.id===o.id)&&o.label===name);
      if(!saved){host.toast('Could not save this treatment. Check your menu and try again.');return;}
      if(!existing)root.MMEmber.learn(host,'first-treatment');
      host.closeThen(sheet,()=>onSave(saved.id));
    };
    box('.md-enhancements').hidden=!eligible.size&&!extras.size;
    renderVisit();renderItems();renderExtras();const title=form.querySelector('h2');title.tabIndex=-1;title.focus({preventScroll:true});
  }
  root.MMMenuDrawer={open};
})(window);

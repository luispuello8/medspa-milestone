/* The sheet edits one local draft. Only its final submit changes the owner's plan. */
(function(root){
  'use strict';
  function open(host,c,vision,service,existing,onSave,onDetails){
    if(vision.myMenu.locked || !host.canWrite())return;
    const e=c.e, initial=existing && JSON.stringify(host.offeringState(existing.id));
    const items=new Map((vision.collection.byService[service.id]?.items||[]).filter(i=>!i.unavailable).map(i=>[i.id,i]));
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
    const top=[...eligible.keys()].slice(0,3);
    const brands=[...new Set([...items.values()].map(i=>i.brandName).filter(Boolean))];
    const isDevice=i=>i.kind==='system';
    const devices=[...items.values()].filter(isDevice);
    const relevant=existing?.uses.find(r=>chosen.has(r.id));
    let filter=relevant?(isDevice(relevant)?'device':relevant.brandName||'all'):
      devices.length && (service.id==='micro'||service.approaches?.chosen?.includes('device-assisted'))?'device':brands[0]||'all';
    let share=existing?.sharedExtras, visits=existing?.seriesVisits||1;
    const names=service.id==='skin'?['Signature Facial','Custom Glow Facial','Acne Reset']:[...new Set([...(service.treatments||[]).filter(t=>t.selected).map(t=>t.name),service.name])].slice(0,3);
    let visit=existing?.visit||'';
    const portraits=service.id==='skin'?['trt:signature','trt:hydrating','trt:acne'].map(id=>service.treatments.find(t=>t.id===id)):
      names.map(name=>service.treatments.find(t=>t.name===name)||service);
    const heading=existing?'Edit treatment':service.id==='skin'?'Add a facial':'Add a treatment';
    const sheet=host.openSheet(heading,'<form class="md-form tm-inline-form"><header><div><small>'+e(service.name)+'</small><h2>'+heading+'</h2></div><button type="button" data-act="close" aria-label="Close">×</button></header>'+
      '<fieldset><legend>Treatment</legend><label>Name<input name="name" required maxlength="60" value="'+e(existing?.label||'')+'"></label><div class="md-names">'+names.map((n,i)=>'<button type="button" data-name="'+e(n)+'" data-visit="'+e(portraits[i]?.id||'')+'"><i>'+c.pic(portraits[i]||service)+'</i>'+e(n)+'</button>').join('')+'</div>'+
      '<div class="md-types" aria-label="Visit type"><button type="button" data-series="1">Single visit</button><button type="button" data-series="3">Package / Series</button></div>'+
      '<label data-series-field>Visits in series<input name="visits" type="number" min="2" max="20" step="1" value="'+(visits>1?visits:3)+'"></label>'+
      '<div class="tm-terms"><label>Price per visit ($)<input type="number" name="amount" required min="0" max="10000000" step=".01" value="'+(existing?.amount??'')+'"></label><label>Time per visit (min)<input type="number" name="minutes" required min="5" max="600" value="'+(existing?.minutes??'')+'"></label></div></fieldset>'+
      '<fieldset><legend>From your vision</legend><div class="md-filters" aria-label="Filter by brand or device"></div><div class="md-strip" aria-label="Products and devices"></div></fieldset>'+
      '<fieldset><legend>Optional enhancements</legend><div class="md-grid"></div><div class="md-chips"></div><div class="md-extra-editor"></div><label class="md-share"><input type="checkbox" role="switch"> Show as shared menu enhancements</label></fieldset>'+
      '<footer><button type="submit" class="tm-quick-add">'+(existing?'Save changes':'Add to menu')+'</button></footer>'+(existing?'<button type="button" class="mmv-text" data-details>More treatment options</button>':'')+'</form>',true);
    const form=sheet.querySelector('form'),field=name=>form.elements.namedItem(name),box=sel=>form.querySelector(sel);
    function renderVisit(){
      for(const b of form.querySelectorAll('[data-series]'))b.setAttribute('aria-pressed',String((visits>1)===(b.dataset.series==='3')));
      box('[data-series-field]').hidden=visits===1;field('visits').disabled=visits===1;
    }
    function renderItems(){
      const groups=[['all','All',items.size],...(devices.length?[['device','Device',devices.length]]:[]),...brands.map(b=>[b,b,[...items.values()].filter(i=>i.brandName===b).length])];
      box('.md-filters').innerHTML=groups.map(([id,label,n])=>'<button type="button" data-filter="'+e(id)+'" aria-pressed="'+(filter===id)+'">'+e(label)+' ('+n+')</button>').join('');
      box('.md-strip').innerHTML=[...items.values()].filter(i=>filter==='all'||(filter==='device'?isDevice(i):i.brandName===filter)).map(i=>'<button type="button" data-item="'+e(i.id)+'" aria-pressed="'+chosen.has(i.id)+'"><i>'+c.pic(i)+'</i><span>'+e(i.name||i.id)+(i.brandName?' · '+e(i.brandName):'')+'</span></button>').join('')||(items.size?'':'<small>No products or devices in this service yet.</small>');
    }
    const terms=x=>[x.amount!=null?'+'+c.money(x.amount):'',x.minutes!=null?x.minutes+' min':''].filter(Boolean).join(' · ');
    function renderExtras(){
      box('.md-grid').innerHTML=top.map(id=>{const i=eligible.get(id),x=extras.get(id);return '<button type="button" data-extra="'+e(id)+'" aria-pressed="'+!!x+'"><i>'+c.pic(i)+'</i><span>'+e(x?.name||i.name)+(x?'<small>'+e(terms(x))+'</small>':'')+'</span></button>';}).join('')+'<button type="button" data-custom>+ Custom add-on</button>';
      box('.md-chips').innerHTML=[...extras].filter(([id])=>!top.includes(id)).map(([id,x])=>'<span><button type="button" data-extra="'+e(id)+'">'+e(x.name)+' '+e(terms(x))+'</button><button type="button" data-drop="'+e(id)+'" aria-label="Remove '+e(x.name)+'">×</button></span>').join('');
      box('.md-share').hidden=extras.size<4;
      box('.md-share input').checked=share??extras.size>=4;
    }
    function editExtra(id){
      const custom=!id||id.startsWith('custom-'),x=extras.get(id)||{},more=[...eligible.values()].filter(i=>!top.includes(i.id)&&!extras.has(i.id));
      box('.md-extra-editor').innerHTML='<div role="group" aria-label="Enhancement details">'+(!id&&more.length?'<label>From your vision<select data-more><option value="">Custom add-on</option>'+more.map(i=>'<option value="'+e(i.id)+'">'+e(i.name)+'</option>').join('')+'</select></label>':'')+
        '<label>Enhancement name<input data-extra-name maxlength="40" value="'+e(x.name||eligible.get(id)?.name||'')+'"></label><div class="tm-terms"><label>Extra price ($)<input type="number" data-price required min="0" max="10000000" step=".01" value="'+(x.amount??'')+'"></label><label>Extra minutes<input type="number" data-min required min="0" max="600" step="1" value="'+(x.minutes??'')+'"></label></div>'+
        '<button type="button" data-keep>Apply</button> '+(extras.has(id)?'<button type="button" data-remove-extra>Remove</button> ':'')+'<button type="button" data-cancel-extra>Cancel</button></div>';
      const editor=box('.md-extra-editor'),name=box('[data-extra-name]'),price=box('[data-price]'),min=box('[data-min]');
      if(box('[data-more]'))box('[data-more]').onchange=ev=>{if(ev.target.value)editExtra(ev.target.value);};
      box('[data-cancel-extra]').onclick=()=>{editor.replaceChildren();};
      if(box('[data-remove-extra]'))box('[data-remove-extra]').onclick=()=>{extras.delete(id);editor.replaceChildren();renderExtras();};
      box('[data-keep]').onclick=()=>{
        if(!name.value.trim()){name.focus();return;}
        if(!price.reportValidity()||!min.reportValidity())return;
        if(!id && [...extras.keys()].filter(key=>key.startsWith('custom-')).length>=24){host.toast('This treatment has reached its enhancement limit.');return;}
        const key=id||'custom-'+(++serial);
        extras.set(key,{name:name.value.trim(),amount:price.value===''?null:price.valueAsNumber,minutes:min.value===''?null:min.valueAsNumber});
        if(!custom)chosen.delete(key);
        editor.replaceChildren();renderItems();renderExtras();
      };name.focus();
    }
    form.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b)return;
      if(b.dataset.name){visit=service.treatments.some(t=>t.id===b.dataset.visit)?b.dataset.visit:'';field('name').value=b.dataset.name;field('amount').focus();}
      else if(b.hasAttribute('data-details')){host.closeThen(sheet,()=>onDetails());}
      else if(b.dataset.series){visits=Number(b.dataset.series);renderVisit();}
      else if(b.dataset.filter){filter=b.dataset.filter;renderItems();box('.md-filters [aria-pressed=true]')?.focus({preventScroll:true});}
      else if(b.dataset.item){const id=b.dataset.item;if(extras.has(id)){editExtra(id);return;}if(chosen.has(id))chosen.delete(id);else chosen.add(id);b.setAttribute('aria-pressed',String(chosen.has(id)));}
      else if(b.dataset.extra)editExtra(b.dataset.extra);
      else if(b.hasAttribute('data-custom'))editExtra('');
      else if(b.dataset.drop){extras.delete(b.dataset.drop);box('.md-extra-editor').replaceChildren();renderExtras();}
    });
    box('.md-share input').onchange=ev=>{share=ev.target.checked;};
    form.onsubmit=ev=>{
      ev.preventDefault();if(!host.canWrite())return;
      if(box('.md-extra-editor').firstChild){host.toast('Apply or cancel the enhancement first.');return;}
      const name=field('name').value.trim();if(!name){field('name').focus();return;}
      if(host.guide().vision.myMenu.locked || existing && JSON.stringify(host.offeringState(existing.id))!==initial){host.toast('Your menu changed. Reopen this treatment.');return;}
      const uses=[...chosen], upgrades=[],customExtras=[];
      for(const [id,x] of extras){if(id.startsWith('custom-'))customExtras.push(x);else{uses.push(id);upgrades.push({use:id,...x});}}
      if(uses.length>24){host.toast('Choose up to 24 products and devices per treatment.');return;}
      const patch={name,visit,service:service.id,kind:'treatment',amount:field('amount').valueAsNumber,minutes:field('minutes').valueAsNumber,seriesVisits:visits===1?1:field('visits').valueAsNumber,uses,upgrades,customExtras,sharedExtras:share??(extras.size>=4?true:null),status:'ready'};
      if(existing)patch.id=existing.id;else patch.approaches=service.approaches.chosen;
      const result=host.change(p=>host.G.setOffering(p,host.knowledge,patch,host.today()),true).vision;
      const saved=result.offerings.find(o=>existing?o.id===existing.id:!vision.offerings.some(old=>old.id===o.id)&&o.label===name);
      if(!saved){host.toast('Could not save this treatment. Check your menu and try again.');return;}
      host.closeThen(sheet,()=>onSave(saved.id));
    };
    renderVisit();renderItems();renderExtras();field('name').focus({preventScroll:true});
  }
  root.MMMenuDrawer={open};
})(window);

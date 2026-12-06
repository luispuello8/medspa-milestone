/* The sheet edits one local draft. Only its final submit changes the owner's plan.
   Build 105 (the founder, December 4, his two Add a service mockups): the family pills switch service without leaving My
   Menu (a family not in her vision joins it as Opening when she saves), quick-add chips fill the name and its machine but
   never a price (her local rate is hers to type), the live line under Price and Time is the engine's G.visitPreview, the
   A and B cards say what a visit uses and what it needs once, "Also offer as an add-on" saves a matching enhancement,
   and Ember's note sits inside the scrolling body above the footer. */
(function(root){
  'use strict';
  function open(host,c,vision,first,existing,onSave,onDetails){
    if(!first.inVision || vision.myMenu.locked || !host.canWrite())return;
    const e=c.e, initial=existing && JSON.stringify(host.offeringState(existing.id));
    const families=existing?[first]:vision.services;
    let service=first,items,chosen,eligible,extras,top,brands,devices,products,presets,shelf,brand,expanded,visit,preset,serial=0;
    let share=existing?.sharedExtras, visits=existing?.seriesVisits||1, addOn=false;
    const isDevice=i=>i.kind==='system';
    // A soft hyphen after a leading prefix lets a long treatment name break in a narrow tile, and only when it must.
    const soft=name=>name.replace(/(Hydro|Micro|Electro|Radio|Photo|Cryo)(?=[a-z]{6,})/g,'$1&shy;');
    const needOf=id=>(host.knowledge.treatments||[]).find(t=>t.id===id)?.need||'';
    /* Everything that depends on the family she is adding to. Switching family starts its picks again. */
    function useService(sv){
      service=sv;
      items=new Map((vision.collection.byService[sv.id]?.items||[]).filter(i=>!i.unavailable&&!i.outOfView).map(i=>[i.id,i]));
      for(const ref of existing?.uses||[])if(!items.has(ref.id))items.set(ref.id,ref);
      chosen=new Set(existing?existing.uses.filter(r=>r.role!=='optional').map(r=>r.id):items.size===1?[...items.keys()]:[]);
      eligible=new Map(sv.inVision?host.addOnOptions({service:sv.id}).map(i=>[i.id,i]):[]);
      extras=new Map();
      for(const r of existing?.uses||[])if(r.role==='optional'){
        eligible.set(r.id,items.get(r.id)||r);
        extras.set(r.id,{name:r.upgrade?.name||r.name,amount:r.upgrade?.amount??null,minutes:r.upgrade?.minutes??null});
      }
      for(const extra of existing?.customExtras||[])extras.set('custom-'+(++serial),{...extra});
      top=[...eligible.keys()];
      devices=[...items.values()].filter(isDevice);
      products=[...items.values()].filter(i=>!isDevice(i));
      brands=[...new Set(products.map(i=>i.brandName).filter(Boolean))];
      shelf=products.length||!devices.length?'products':'device';brand='';expanded=false;
      presets=sv.treatments.slice().sort((a,b)=>Number(!!b.selected)-Number(!!a.selected));
      if(!presets.length && sv.id==='skin')presets.push({name:'Signature Facial'},{name:'Custom Facial'});
      visit=existing?.visit||'';preset=existing?(presets.find(t=>t.id&&t.id===existing.visit)?.id||''):'';
    }
    useService(first);
    const heading=existing?'Edit service':'Add a service';
    const familyPills=families.length>1?'<section class="md-families"><p class="md-label" id="md-family-label">Service family</p><div role="group" aria-labelledby="md-family-label">'+families.map(s=>'<button type="button" data-family="'+e(s.id)+'"'+(s.inVision?'':' class="is-new"')+'>'+(s.inVision?'':'<span aria-hidden="true">+ </span>')+e(s.name)+'</button>').join('')+'</div></section>':'';
    const sheet=host.openSheet(heading,'<form class="md-form tm-inline-form md-add"><header><div><small data-eyebrow></small><h2>'+heading+'</h2></div>'+c.menuClose()+'</header>'+familyPills+
      '<section class="md-quick"><p class="md-label">Quick add</p><div class="md-names" lang="en"></div><small class="md-preset-note" data-preset-note hidden></small></section>'+
      '<fieldset><legend>Treatment</legend><label>Name<input name="name" required maxlength="60" value="'+e(existing?.label||'')+'"></label>'+
      (existing?.seriesVisits>1?'<div class="md-types" aria-label="Visit type"><button type="button" data-series="1">Single visit</button><button type="button" data-series="3">Package / Series</button></div>':'')+
      '<label data-series-field>Visits in series<input name="visits" type="number" min="2" max="20" step="1" value="'+(visits>1?visits:3)+'"></label>'+
      '<div class="tm-terms"><div class="md-price"><label>Price per visit ($)<span class="md-money"><input type="number" name="amount" required min="0" max="10000000" step=".01" inputmode="decimal" aria-describedby="md-rate" value="'+(existing?.amount??'')+'"></span></label><small id="md-rate">Your local rate</small></div><label>Time per visit (min)<input type="number" name="minutes" required min="5" max="600" inputmode="numeric" value="'+(existing?.minutes??'')+'"></label></div>'+
      '<p class="md-net" data-net aria-live="polite"></p></fieldset>'+
      '<fieldset class="md-from"><legend>From your Services</legend><div class="md-cards"></div><div class="md-filters" aria-label="Filter by brand"></div><div class="md-picker-summary"><small aria-live="polite" data-selected-count></small><button type="button" data-expand-items hidden></button></div><div class="md-strip" role="group" aria-label="Products and devices"></div></fieldset>'+
      (existing?'':'<section class="md-addon"><label class="md-switch"><input type="checkbox" role="switch" data-addon><span>Also offer as an add-on to other treatments</span></label><div class="tm-terms" data-addon-terms hidden><label>Add-on price ($)<input type="number" name="addonAmount" min="0" max="10000000" step=".01" inputmode="decimal"></label><label>Extra minutes (optional)<input type="number" name="addonMinutes" min="5" max="600" step="1" inputmode="numeric"></label></div></section>')+
      '<details class="md-enhancements"><summary>Optional enhancements</summary><div class="md-grid"></div><div class="md-chips"></div><div class="md-extra-editor"></div><label class="md-share"><input type="checkbox" role="switch"> Show as shared menu enhancements</label></details>'+
      '<div data-family-note></div>'+
      '<footer><button type="submit" class="tm-quick-add"></button></footer>'+(existing?'<button type="button" class="mmv-text" data-details>More treatment options</button>':'')+'</form>',true);
    const form=sheet.querySelector('form'),field=name=>form.elements.namedItem(name),box=sel=>form.querySelector(sel);
    if(!existing)root.MMEmber.controlHint(host,'first-treatment','This saves the treatment, price and visit time to My Menu. You can edit them later.',box('button[type="submit"]'),box('footer'));
    function renderFamily(){
      box('[data-eyebrow]').textContent='My Menu · '+service.name;
      for(const b of form.querySelectorAll('[data-family]'))b.setAttribute('aria-pressed',String(b.dataset.family===service.id));
      box('.md-names').innerHTML=presets.map(t=>'<button type="button" data-name="'+e(t.name)+'" data-visit="'+e(t.id||'')+'" aria-pressed="'+(!!t.id&&preset===t.id)+'"><i>'+c.pic(t.id?t:service)+'</i><span>'+soft(e(t.name))+'</span></button>').join('');
      box('.md-quick').hidden=!presets.length;
      const note=presets.find(t=>t.id&&t.id===preset)?.note||'';
      box('[data-preset-note]').textContent=note;box('[data-preset-note]').hidden=!note;
      // A family not in her vision joins it when she saves: Ember says what that connects.
      box('[data-family-note]').innerHTML=service.inVision?'':'<p class="mm-control-hint md-family-note"><span>'+e(service.name+' joins your vision as Opening when you add this. Its supplies show in Money and its safety habits in My Milestone. Your state board says what your license covers.')+'</span></p>';
    }
    function renderVisit(){
      for(const b of form.querySelectorAll('[data-series]'))b.setAttribute('aria-pressed',String((visits>1)===(b.dataset.series==='3')));
      box('[data-series-field]').hidden=visits===1;field('visits').disabled=visits===1;
    }
    /* The engine's answer for one visit at the price she typed; the screen only words it. */
    function preview(){
      const a=field('amount').value;
      return host.G.visitPreview(host.guide(),{service:service.id,amount:a===''?null:Number(a),minutes:field('minutes').value===''?null:Number(field('minutes').value),offering:existing?.id||''});
    }
    const est=s=>s&&s.from==='estimate'?' est.':'';
    function renderNet(){
      const p=preview(),net=box('[data-net]');
      net.classList.toggle('is-loss',p.state==='ready'&&p.leaves<0);
      net.textContent=p.state==='no-price'?'Type your price to see what each visit leaves.':
        p.state==='no-supplies'?'What each visit leaves shows once a supply cost is in Money.':
        'After supplies: '+c.money(p.leaves)+' / visit'+est(p.supplies)+(p.perHour!==null?' · '+c.money(p.perHour)+' / hr'+est(p.supplies):'');
      const s=p.supplies;
      if(p.state==='ready'&&s.from==='estimate'){
        const source=document.createElement('small');
        source.innerHTML='Supplies '+e(c.money(s.amount))+' est. a visit: '+(s.sourceUrl?'<a href="'+e(s.sourceUrl)+'" target="_blank" rel="noopener">'+e(s.label)+'</a>':e(s.label))+(s.checkedOn?', checked '+e(s.checkedOn):'')+'.'+(s.note?' '+e(s.note):'');
        net.append(source);
      }
      renderCards(p);
      const submit=box('footer button');
      submit.textContent=existing?'Save changes':'Add to menu'+(p.perVisit!==null?' · '+c.money(p.perVisit):'');
    }
    function renderCards(p=preview()){
      const cards=box('.md-cards');
      if(!items.size){cards.innerHTML='<p class="md-empty">Nothing saved for '+e(service.name)+' yet. After you add this, pick its products and devices in Services.</p>';return}
      const picked=list=>list.filter(i=>chosen.has(i.id));
      const pp=picked(products),pd=picked(devices);
      const s=p.supplies;
      const supply=s?c.money(s.amount)+est(s)+' / visit'+(s.from==='yours'?', your figure':s.from==='earlier-entry'?', your earlier figure':''):'Supply cost not added yet';
      const brandsUsed=[...new Set(pp.map(i=>i.brandName||i.name).filter(Boolean))];
      const card=(id,letter,title,line1,line2,n,of)=>'<button type="button" data-shelf="'+id+'" aria-pressed="'+(shelf===id)+'"'+(of?'':' disabled')+'><span class="md-card-head"><b>'+letter+' · '+title+'</b><i aria-hidden="true">'+(n?'✓':'')+'</i></span><small>'+e(line1)+'</small><small>'+e(line2)+'</small></button>';
      cards.innerHTML=card('products','A','Per-visit supplies',supply,products.length?(brandsUsed.length?brandsUsed.join(' + '):'Choose from your '+products.length+' product'+(products.length===1?'':'s')):'No products saved',pp.length,products.length)+
        card('device','B','One-time setup',pd.length?pd.map(i=>i.name).join(', '):devices.length?'No device picked':'No device in your vision',pd.length?'Counted once in To open':'Uses your Services picks',pd.length,devices.length);
    }
    function renderItems(){
      const pool=shelf==='device'?devices:products;
      box('.md-filters').innerHTML=shelf==='products'&&brands.length>1?[['','All',products.length],...brands.map(b=>[b,b,products.filter(i=>i.brandName===b).length])].map(([id,label,n])=>'<button type="button" data-filter="'+e(id)+'" aria-pressed="'+(brand===id)+'">'+e(label)+' ('+n+')</button>').join(''):'';
      const matches=pool.filter(i=>!brand||i.brandName===brand);
      box('.md-picker-summary').hidden=box('.md-strip').hidden=!items.size;
      const toggle=box('[data-expand-items]');
      toggle.hidden=matches.length<=3;
      toggle.setAttribute('aria-expanded',String(expanded));
      toggle.textContent=expanded?'Show fewer':'Show all '+matches.length;
      toggle.setAttribute('aria-label',expanded?'Show fewer products and devices':'Show all '+matches.length+' '+(shelf==='device'?'devices':brand?brand+' products':'products'));
      const visible=matches.length>3&&!expanded?matches.slice().sort((a,b)=>Number(chosen.has(b.id))-Number(chosen.has(a.id))).slice(0,2):matches;
      box('.md-strip').innerHTML=visible.map(i=>{
        const sub=brand!==i.brandName && i.brandName?'<small>'+e(i.brandName)+'</small>':'';
        return '<button type="button" data-item="'+e(i.id)+'" aria-pressed="'+chosen.has(i.id)+'"><i>'+c.pic(i)+'</i><span>'+e(i.name||i.id)+sub+'</span><b aria-hidden="true"></b></button>';
      }).join('');
      updateCount();
    }
    function updateCount(){
      box('[data-selected-count]').textContent=items.size?chosen.size+' selected for this treatment':'';
      renderCards();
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
      box('.md-enhancements').hidden=!eligible.size&&!extras.size;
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
    function switchFamily(id){
      const sv=families.find(s=>s.id===id);if(!sv||sv.id===service.id)return;
      // A treatment picked from the other family's quick add is left behind whole: its name, price and time.
      if(preset&&field('name').value.trim()===presets.find(t=>t.id===preset)?.name)for(const n of ['name','amount','minutes'])field(n).value='';
      for(const panel of editors.values())panel.remove();editors.clear();previousBase.clear();
      useService(sv);renderFamily();renderItems();renderExtras();renderNet();
      box('[data-family="'+id+'"]')?.focus({preventScroll:true});
    }
    function usePreset(b){
      const t=presets.find(x=>x.id&&x.id===b.dataset.visit);
      visit=t?t.id:'';preset=visit;field('name').value=b.dataset.name;
      // A treatment that needs a machine brings the one she saved for it; nothing else is chosen for her.
      const need=t?needOf(t.id):'';
      if(need)for(const d of devices)if(d.need===need)chosen.add(d.id);
      renderFamily();renderItems();field('amount').focus();
    }
    form.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b)return;
      if(b.dataset.family)switchFamily(b.dataset.family);
      else if(b.hasAttribute('data-name'))usePreset(b);
      else if(b.hasAttribute('data-details')){host.closeThen(sheet,()=>onDetails());}
      else if(b.dataset.series){visits=Number(b.dataset.series);renderVisit();}
      else if(b.dataset.shelf){shelf=b.dataset.shelf;brand='';expanded=false;renderItems();box('.md-strip')?.scrollIntoView?.({block:'nearest'});}
      else if(b.hasAttribute('data-expand-items')){expanded=!expanded;renderItems();}
      else if(b.hasAttribute('data-filter')){expanded=false;brand=b.dataset.filter;renderItems();box('.md-filters [aria-pressed=true]')?.focus({preventScroll:true});}
      else if(b.dataset.item){const id=b.dataset.item;if(extras.has(id)){extras.delete(id);previousBase.delete(id);renderExtras();}if(chosen.has(id))chosen.delete(id);else chosen.add(id);b.setAttribute('aria-pressed',String(chosen.has(id)));updateCount();}
      else if(b.dataset.extra)toggleExtra(b.dataset.extra);
    });
    form.addEventListener('input',ev=>{
      if(ev.target===field('name')&&preset&&field('name').value.trim()!==presets.find(t=>t.id===preset)?.name){preset='';renderFamily();}
      if(ev.target===field('amount')||ev.target===field('minutes'))renderNet();
    });
    const addonBox=box('[data-addon]');
    if(addonBox)addonBox.onchange=()=>{addOn=addonBox.checked;box('[data-addon-terms]').hidden=!addOn;field('addonAmount').required=addOn;if(addOn)field('addonAmount').focus();};
    box('.md-share input').onchange=ev=>{share=ev.target.checked;};
    form.onsubmit=ev=>{
      ev.preventDefault();if(!host.canWrite())return;
      const name=field('name').value.trim();if(!name){field('name').focus();return;}
      const current=host.guide().vision,joins=!service.inVision;
      const stillThere=joins?current.services.some(s=>s.id===service.id):current.services.some(s=>s.id===service.id&&s.inVision);
      if(!stillThere || current.myMenu.locked || existing && JSON.stringify(host.offeringState(existing.id))!==initial){host.toast('Your menu changed. Reopen this treatment.');return;}
      const uses=[...chosen], upgrades=[],customExtras=[];
      for(const [id,x] of extras){if(id.startsWith('custom-'))customExtras.push(x);else{uses.push(id);upgrades.push({use:id,...x});}}
      if(uses.length>24){host.toast('Choose up to 24 products and devices per treatment.');return;}
      if(addOn&&field('addonAmount').value===''){field('addonAmount').focus();return;}
      const patch={name,visit,service:service.id,kind:'treatment',amount:field('amount').valueAsNumber,minutes:field('minutes').valueAsNumber,seriesVisits:visits===1?1:field('visits').valueAsNumber,uses,upgrades,customExtras,sharedExtras:share??(extras.size>=4?true:null),status:'ready'};
      if(existing)patch.id=existing.id;else patch.approaches=service.approaches.chosen;
      const before=new Set(vision.offerings.map(o=>o.id)),day=host.today();
      const result=host.change(p=>{
        // A new family joins her vision as Opening, then the treatment (and its add-on) are saved: one change.
        if(joins)p=host.G.setIntent(p,host.knowledge,service.id,'open',day);
        p=host.G.setOffering(p,host.knowledge,patch,day);
        if(addOn)p=host.G.setOffering(p,host.knowledge,{service:service.id,kind:'enhancement',name,approaches:patch.approaches,uses:[...chosen].filter(id=>!isDevice(items.get(id)||{})),amount:field('addonAmount').valueAsNumber,minutes:field('addonMinutes').value||null,status:'ready'},day);
        return p;
      },true).vision;
      const fresh=result.offerings.filter(o=>!before.has(o.id));
      const saved=existing?result.offerings.find(o=>o.id===existing.id):fresh.find(o=>o.kind==='treatment'&&o.label===name);
      if(!saved){host.toast('Could not save this treatment. Check your menu and try again.');return;}
      if(addOn&&!fresh.some(o=>o.kind==='enhancement'))host.toast('Saved the treatment. The add-on did not fit: your menu holds up to 24 items.');
      if(!existing)root.MMEmber.learn(host,'first-treatment');
      host.closeThen(sheet,()=>onSave(saved.id));
    };
    renderFamily();renderVisit();renderItems();renderExtras();renderNet();const title=form.querySelector('h2');title.tabIndex=-1;title.focus({preventScroll:true});
  }
  root.MMMenuDrawer={open};
})(window);

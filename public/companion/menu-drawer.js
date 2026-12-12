/* Edit one saved treatment. New treatments are selected together in menu-quick-add.js.
   Build 174: this is the one editor for a saved treatment. The pencil, Set price, Set time and Money's "Set price" open
   it (treatment-menu.js); `focus` 'missing' puts the cursor in the price or time box still empty. It saves, or takes the
   treatment off her menu, and says which in one toast.
   Build 234 (the founder's slim sheet): one line for what a visit leaves (tap it for where the supply figure comes from),
   her add-ons as pills (the picks from Services that can be an extra, and her own with + Add), and one folded row for
   what the treatment uses. The engine calls are the same: G.visitPreview for the line, G.setOffering to save. */
(function(root){
  'use strict';
  function open(host,c,vision,service,existing,onSave,focus=''){
    if(!existing || !service.inVision || !host.canWrite())return;
    const e=c.e, initial=JSON.stringify(host.offeringState(existing.id));
    let items,chosen,eligible,extras,top,devices,products,presets,visit,preset,serial=0;
    let share=existing?.sharedExtras, visits=existing?.seriesVisits||1;
    const isDevice=i=>i.kind==='system';
    // A soft hyphen after a leading prefix lets a long treatment name break in a narrow tile, and only when it must.
    const soft=name=>name.replace(/(Hydro|Micro|Electro|Radio|Photo|Cryo)(?=[a-z]{6,})/g,'$1&shy;');
    const needOf=id=>(host.knowledge.treatments||[]).find(t=>t.id===id)?.need||'';
    items=new Map((vision.collection.byService[service.id]?.items||[]).filter(i=>!i.unavailable&&!i.outOfView).map(i=>[i.id,i]));
    for(const ref of existing?.uses||[])if(!items.has(ref.id))items.set(ref.id,ref);
    chosen=new Set(existing.uses.filter(r=>r.role!=='optional').map(r=>r.id));
    eligible=new Map(service.inVision?host.addOnOptions({service:service.id}).map(i=>[i.id,i]):[]);
    extras=new Map();
    for(const r of existing?.uses||[])if(r.role==='optional'){
      eligible.set(r.id,items.get(r.id)||r);
      extras.set(r.id,{name:r.upgrade?.name||r.name,amount:r.upgrade?.amount??null,minutes:r.upgrade?.minutes??null});
    }
    for(const extra of existing?.customExtras||[])extras.set('custom-'+(++serial),{...extra});
    top=[...eligible.keys()];
    devices=[...items.values()].filter(isDevice);
    products=[...items.values()].filter(i=>!isDevice(i));
    /* Build 227: Quick add leaves out a treatment the library marks quick:false (an add-on, or one kept only for plans that have it), unless she chose it. */
    presets=service.treatments.filter(t=>t.quick!==false||t.selected).sort((a,b)=>Number(!!b.selected)-Number(!!a.selected));
    if(!presets.length && service.id==='skin')presets.push({name:'Signature Facial'},{name:'Custom Facial'});
    visit=existing.visit||'';preset=presets.find(t=>t.id&&t.id===existing.visit)?.id||'';
    const heading='Edit service';
    const sheet=host.openSheet(heading,'<form class="md-form tm-inline-form md-add md-slim"><header><div><small data-eyebrow></small><h2>'+heading+'</h2></div>'+c.menuClose()+'</header>'+
      '<section class="md-quick"><p class="md-label">Quick add</p><div class="md-names" lang="en"></div><small class="md-preset-note" data-preset-note hidden></small></section>'+
      '<fieldset><legend>Treatment</legend><label>Name<input name="name" required maxlength="60" value="'+e(existing?.label||'')+'"></label>'+
      (existing?.seriesVisits>1?'<div class="md-types" aria-label="Visit type"><button type="button" data-series="1">Single visit</button><button type="button" data-series="3">Package / Series</button></div>':'')+
      '<label data-series-field>Visits in series<input name="visits" type="number" min="2" max="20" step="1" value="'+(visits>1?visits:3)+'"></label>'+
      '<div class="tm-terms"><div class="md-price"><label>Price per visit ($)<span class="md-money"><input type="number" name="amount" required min="0" max="10000000" step=".01" inputmode="decimal" aria-describedby="md-rate" value="'+(existing?.amount??'')+'"></span></label><small id="md-rate">Your local rate</small></div><label>Time per visit (min)<input type="number" name="minutes" required min="5" max="600" inputmode="numeric" value="'+(existing?.minutes??'')+'"></label></div>'+
      '<div class="md-margin" data-net aria-live="polite"></div></fieldset>'+
      '<fieldset class="md-addons"><legend>Add-ons <span>· From your Services</span></legend><div class="md-pills" role="group" aria-label="Add-ons"></div><p class="md-addon-hint" data-addon-hint hidden>Masks, serums and LED you pick in Services show here.</p><div class="md-extra-editor"></div><label class="md-share"><input type="checkbox" role="switch"> Show these as one shared list on my menu</label></fieldset>'+
      '<details class="md-uses"><summary><span>What you use</span><small aria-live="polite" data-selected-count></small></summary><div class="md-strip" role="group" aria-label="Products and devices from your Services"></div></details>'+
      '<footer><button type="submit" class="tm-quick-add"></button></footer><button type="button" class="mmv-text" data-remove>Remove from My Menu</button></form>',true);
    const form=sheet.querySelector('form'),field=name=>form.elements.namedItem(name),box=sel=>form.querySelector(sel);
    function renderFamily(){
      box('[data-eyebrow]').textContent='My Menu · '+service.name;
      box('.md-names').innerHTML=presets.map(t=>'<button type="button" data-name="'+e(t.name)+'" data-visit="'+e(t.id||'')+'" aria-pressed="'+(!!t.id&&preset===t.id)+'"><i>'+c.pic(t.id?t:service)+'</i><span>'+soft(e(t.name))+'</span></button>').join('');
      box('.md-quick').hidden=!presets.length;
      const note=presets.find(t=>t.id&&t.id===preset)?.note||'';
      box('[data-preset-note]').textContent=note;box('[data-preset-note]').hidden=!note;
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
    /* One line: what an hour leaves, with the visit beside it. Tapping it opens where the supply figure comes from, so an
       estimate still names its source (the engine's rule) without a paragraph on the sheet. */
    function renderNet(){
      const p=preview(),net=box('[data-net]'),s=p.supplies,wasOpen=!!net.querySelector('details')?.open;
      net.classList.toggle('is-loss',p.state==='ready'&&p.leaves<0);
      net.classList.toggle('is-quiet',p.state!=='ready');
      if(p.state!=='ready'){
        net.textContent=p.state==='no-price'?'Type your price to see what each visit leaves.':'What each visit leaves shows once a supply cost is in Money.';
        return;
      }
      const line=p.perHour!==null?c.money(p.perHour)+' / hr'+est(s)+' ('+c.money(p.leaves)+' / visit)':c.money(p.leaves)+' / visit'+est(s);
      const why=s.from==='estimate'
        ?'Supplies '+e(c.money(s.amount))+' est. a visit: '+(s.sourceUrl?'<a href="'+e(s.sourceUrl)+'" target="_blank" rel="noopener">'+e(s.label)+'</a>':e(s.label))+(s.checkedOn?', checked '+e(s.checkedOn):'')+'.'+(s.note?' '+e(s.note):'')
        :'Supplies '+e(c.money(s.amount))+' a visit, '+(s.from==='yours'?'your figure in Money.':'your earlier figure.');
      net.innerHTML='<details'+(wasOpen?' open':'')+'><summary><span>After supplies <i aria-hidden="true">→</i> <b>'+e(line)+'</b></span></summary><small>'+why+'</small></details>';
    }
    /* What the treatment uses, folded into one row. A device she picks here is the one Money counts once in To open, so
       the link stays; the two boxes, the brand pills and the long list are gone. */
    function renderItems(){
      const all=[...products,...devices];
      box('.md-uses').hidden=!all.length;
      box('.md-strip').innerHTML=all.map(i=>{
        const sub=[isDevice(i)?'Device, counted once in To open':'',i.brandName||''].filter(Boolean).join(' · ');
        return '<button type="button" data-item="'+e(i.id)+'" aria-pressed="'+chosen.has(i.id)+'"><i>'+c.pic(i)+'</i><span>'+e(i.name||i.id)+(sub?'<small>'+e(sub)+'</small>':'')+'</span><b aria-hidden="true"></b></button>';
      }).join('');
      updateCount();
    }
    function updateCount(){
      box('[data-selected-count]').textContent=chosen.size?chosen.size+' from your Services':'Nothing picked yet';
    }
    const terms=x=>[x.amount!=null?'+'+c.money(x.amount):'',x.minutes!=null?x.minutes+' min':''].filter(Boolean).join(' · ');
    const editors=new Map(),previousBase=new Set();
    /* Her add-ons as pills, each with its picture: the picks from Services that can be an extra (one tap offers it with
       this treatment), then her own, then + Add for one more of her own. */
    function renderExtras(){
      const sub=x=>x&&terms(x)?'<small>'+e(terms(x))+'</small>':'';
      box('.md-pills').innerHTML=top.map(id=>{const i=eligible.get(id),x=extras.get(id);return '<button type="button" data-extra="'+e(id)+'" aria-pressed="'+!!x+'"><i>'+c.pic(i)+'</i><span>'+e(x?.name||i.name)+sub(x)+'</span></button>';}).join('')+
        [...extras].filter(([id])=>!top.includes(id)).map(([id,x])=>'<button type="button" data-extra="'+e(id)+'" aria-pressed="true" aria-label="Remove '+e(x.name||'your add-on')+'"><i>'+c.pic(service)+'</i><span>'+e(x.name||'Your add-on')+sub(x)+'</span><em aria-hidden="true">&times;</em></button>').join('')+
        '<button type="button" class="md-pill-add" data-add-own aria-label="Add an add-on of your own"><b aria-hidden="true">+</b> Add</button>';
      for(const [id,panel] of editors)if(!extras.has(id)){panel.remove();editors.delete(id);}
      for(const [id,x] of extras)if(!editors.has(id))mountDetails(id,x);
      box('.md-share').hidden=extras.size<4;
      box('.md-share input').checked=share??extras.size>=4;
      box('[data-addon-hint]').hidden=!!top.length||!!extras.size;
    }
    function mountDetails(id,x){
      const panel=document.createElement('details');
      panel.className='md-extra-details';
      panel.innerHTML='<summary></summary>'+
        '<label>Add-on name<input data-extra-name required maxlength="40" value="'+e(x.name)+'"></label><div class="tm-terms"><label>Extra price ($)<input type="number" data-price min="0" max="10000000" step=".01" value="'+(x.amount??'')+'"></label><label>Extra minutes<input type="number" data-min min="0" max="600" step="1" value="'+(x.minutes??'')+'"></label></div>';
      const name=panel.querySelector('[data-extra-name]'),price=panel.querySelector('[data-price]'),min=panel.querySelector('[data-min]');
      const label=()=>{panel.querySelector('summary').textContent=(x.name||'Your add-on')+' · '+(terms(x)||'Set extra price');};
      label();name.setCustomValidity(x.name?'':'Enter an add-on name.');
      panel.addEventListener('input',()=>{
        x.name=name.value.trim();x.amount=price.value===''?null:price.valueAsNumber;x.minutes=min.value===''?null:min.valueAsNumber;
        name.setCustomValidity(x.name?'':'Enter an add-on name.');label();renderExtras();
      });
      panel.addEventListener('invalid',()=>{panel.open=true;},true);
      editors.set(id,panel);box('.md-extra-editor').append(panel);
    }
    function addExtra(id,name){
      if(chosen.delete(id))previousBase.add(id);
      extras.set(id,{name,amount:null,minutes:null});renderItems();renderExtras();
    }
    function addOwn(){
      const id='custom-'+(++serial);
      extras.set(id,{name:'',amount:null,minutes:null});renderExtras();
      const panel=editors.get(id);panel.open=true;panel.scrollIntoView?.({block:'nearest'});panel.querySelector('[data-extra-name]').focus({preventScroll:true});
    }
    function toggleExtra(id){
      if(extras.has(id)){
        extras.delete(id);if(previousBase.delete(id))chosen.add(id);
        renderItems();renderExtras();
      }else addExtra(id,eligible.get(id).name);
      [...form.querySelectorAll('[data-extra]')].find(b=>b.dataset.extra===id)?.focus({preventScroll:true});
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
      if(b.hasAttribute('data-name'))usePreset(b);
      else if(b.hasAttribute('data-remove'))removeTreatment();
      else if(b.dataset.series){visits=Number(b.dataset.series);renderVisit();}
      else if(b.hasAttribute('data-add-own'))addOwn();
      else if(b.dataset.item){const id=b.dataset.item;if(extras.has(id)){extras.delete(id);previousBase.delete(id);renderExtras();}if(chosen.has(id))chosen.delete(id);else chosen.add(id);b.setAttribute('aria-pressed',String(chosen.has(id)));updateCount();}
      else if(b.dataset.extra)toggleExtra(b.dataset.extra);
    });
    form.addEventListener('input',ev=>{
      if(ev.target===field('name')&&preset&&field('name').value.trim()!==presets.find(t=>t.id===preset)?.name){preset='';renderFamily();}
      if(ev.target===field('amount')||ev.target===field('minutes'))renderNet();
    });
    box('.md-share input').onchange=ev=>{share=ev.target.checked;};
    let saving=false;
    // Off her menu, asked first (the same words as the Add a service sheet). Her products stay in Services.
    function removeTreatment(){
      if(saving||!host.canWrite())return;
      host.confirmSheet({kicker:'My Menu',title:'Take '+existing.label+' off your menu?',message:'Your products stay in Services. You can add it again any time.',acceptLabel:'Take it off',cancelLabel:'Keep it'},accepted=>{
        if(!accepted||saving||!host.canWrite())return;
        host.change(p=>host.G.removeOffering(p,existing.id,host.today()),true);
        if(host.guide().vision.offerings.some(o=>o.id===existing.id)){host.toast(existing.label+' is still on your menu. Try again.');return;}
        saving=true;
        host.toast(existing.label+' is off your menu.');
        host.closeThen(sheet,()=>onSave(''));
      });
    }
    form.onsubmit=ev=>{
      // Saved once: a second click while the sheet closes is not a second save (audit, Build 170).
      ev.preventDefault();if(saving||!host.canWrite())return;
      const name=field('name').value.trim();if(!name){field('name').focus();return;}
      const current=host.guide().vision;
      if (!current.services.some(s=>s.id===service.id && s.inVision) || JSON.stringify(host.offeringState(existing.id))!==initial) {
        host.toast('Your menu changed. Reopen this treatment.');return;
      }
      const uses=[...chosen], upgrades=[],customExtras=[];
      for(const [id,x] of extras){if(id.startsWith('custom-'))customExtras.push(x);else{uses.push(id);upgrades.push({use:id,...x});}}
      if(uses.length>24){host.toast('Choose up to 24 products and devices per treatment.');return;}
      const patch={name,visit,service:service.id,kind:'treatment',amount:field('amount').valueAsNumber,minutes:field('minutes').valueAsNumber,seriesVisits:visits===1?1:field('visits').valueAsNumber,uses,upgrades,customExtras,sharedExtras:share??(extras.size>=4?true:null),status:'ready'};
      patch.id=existing.id;
      const result=host.change(p=>host.G.setOffering(p,host.knowledge,patch,host.today()),true).vision;
      const saved=result.offerings.find(o=>o.id===existing.id);
      if(!saved){host.toast('Could not save this treatment. Check your menu and try again.');return;}
      saving=true;
      // One confirmation, in words: saved, or (a draft from the older editor) now on her menu.
      host.toast(saved.label+(existing.status==='draft'?' is on your menu.':' saved.'));
      host.closeThen(sheet,()=>onSave(saved.id));
    };
    box('footer button').textContent='Save changes';
    renderFamily();renderVisit();renderItems();renderExtras();renderNet();const title=form.querySelector('h2');title.tabIndex=-1;
    // Set price or Set time: the first of the two still empty takes the cursor (it was the older editor's job, Build 170).
    if(focus==='missing'){
      const missing=field('amount').value===''||field('minutes').value!==''?field('amount'):field('minutes');
      missing.scrollIntoView({block:'center'});missing.focus({preventScroll:true});
    }else title.focus({preventScroll:true});
  }
  root.MMMenuDrawer={open};
})(window);

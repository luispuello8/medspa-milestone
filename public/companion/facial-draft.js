/* Offering editor. All plan writes go through the same host as the other Services screens. */
(function(root){
  'use strict';
  const kinds={treatment:'Treatment',enhancement:'Add-on',bundle:'Bundle',package:'Package'};
  const caption=(kind,service)=>kind==='treatment' && service==='skin'?'Create a facial service':kind==='enhancement'?'Create an add-on':'Create a '+kinds[kind].toLowerCase();

  function swipeContent(c,id,name,body,command,manage=false){
    const label=manage?'Manage':'Remove';
    const attrs=' data-v-action="'+command+'" data-v-id="'+c.e(id)+'" aria-label="'+c.e(label+' '+name)+'"';
    return '<button type="button" class="fa-swipe-action" tabindex="-1" aria-hidden="true"'+attrs+'>'+label+'</button>'+
      '<div class="fa-swipe-face">'+body+'<button type="button" class="fa-dismiss"'+attrs+'><span aria-hidden="true">'+(manage?'›':'×')+'</span></button></div>';
  }
  /* My service vision (Build 41): her world as she is creating it. Each service she chose, and under it what goes into
     it, named the way an esthetician would: a cleanser, an enzyme, an LED device, and what each one does. Nothing here is
     a purchase, so nothing reads like a cart. `world` is [{ service, items }], and `other` is anything saved for a service
     that is no longer in her vision. */
  const typeNames={cleanser:'Cleanser',exfoliant:'Exfoliant',mask:'Mask',serum:'Serum',moisturiser:'Moisturizer',spf:'SPF',treatment:'Treatment',activator:'Activator',tool:'Tool',consumable:'Supply',kit:'Kit',program:'Training',sample:'Sample kit',bundle:'Bundle',line:'Product line'};
  const deviceNames={led:'LED device',hydro:'Hydro facial device','micro-device':'Microneedling device'};
  function typeOf(p){
    if(p.kind==='system')return {key:'device',label:deviceNames[p.need]||'Device'};
    if((p.tags||[]).includes('enzyme'))return {key:'enzyme',label:p.category==='mask'?'Enzyme mask':'Enzyme'};
    const key=p.category||p.productKind||'';
    return {key:key||'product',label:typeNames[key]||(p.custom?'Your product':'Product')};
  }
  /* Her saved vision (Candle 01 lit). Build 154: nothing is locked. She adjusts a service, edits a pick or adds a
     service whenever she wants, and My Menu, Money and Today follow what she chose. */
  function menu(vision,c,world,other=[],state={}){
    const services=vision.services.filter(s=>s.inVision);
    const count=world.reduce((n,w)=>n+w.items.length+(w.makers||[]).length,0)+other.length;
    const finished=state.workspace || vision.saved;
    let usesIllustration=false;
    function pickRow(p,serviceId){
      const flag=vision.reviewSnapshot.flags.find(f=>f.id===serviceId && f.devices.some(d=>d.id===p.id));
      const name=p.name||'Unavailable item',type=typeOf(p);
      if(c.visualLabel(p)==='Illustration only')usesIllustration=true;
      const does=p.purpose&&p.purpose.length===110&&!/[.!?…]$/.test(p.purpose)?p.purpose.replace(/\s+\S*$/,'')+'…':p.purpose||'';
      const body='<span class="fa-pick-thumb" aria-hidden="true">'+c.pic(p)+'</span><span><small class="fa-pick-type" data-type="'+c.e(type.key)+'"><b>'+c.e(type.label)+'</b>'+(p.brandName?' · '+c.e(p.brandName):'')+'</small><strong>'+c.e(name)+'</strong>'+
        (does?'<small class="fa-pick-does">'+c.e(does)+'</small>':'')+
        (p.supplyNotes||[]).map(s=>'<small class="fa-pick-does">Supply to plan for · '+c.e(s.name)+(s.package?'. '+c.e(s.package):'')+'</small>').join('')+(p.unavailable?'<small>Unavailable</small>':'')+
        vision.offerings.filter(o=>(p.usedBy||[]).includes(o.id)).map(o=>'<small>Used by '+c.e(o.label)+'</small>').join('')+(flag?'<button type="button" class="mm-state-check" data-v-action="review-requirements" data-v-id="'+c.e(serviceId)+'">Check state rules →</button>':'')+(state.owned&&state.owned.has(p.id)?'<small class="fa-pick-owned">Already yours · $0</small>':'')+'</span>';
      /* Build 159 (the founder): one ⋯ on each thing in her saved vision opens a short sheet: replace it with another of
         its type, say she already owns it, or take it out with Undo. */
      const more=serviceId?'<button type="button" class="fa-pick-more" data-v-action="pick-menu" data-v-id="'+c.e(p.id)+'" data-service="'+c.e(serviceId)+'" aria-haspopup="dialog" aria-label="'+c.e('Options for '+name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg></button>':'';
      if(finished)return '<li class="fa-done-row'+(state.flash===p.id?' is-replaced':'')+'" data-done-id="'+c.e(p.id)+'" title="'+c.e(name)+'">'+body+more+'</li>';
      const manage=p.kind==='system' && !['shortlisted','preferred'].includes(p.state);
      return '<li class="fa-swipe" data-pick-id="'+c.e(p.id)+'" title="'+c.e(name)+'">'+swipeContent(c,p.id,name,body,manage?'manage-device':'remove-vision-pick',manage)+'</li>';
    }
    /* A maker she chose to work with: a pick like a product, one tap to take out. */
    function makerRow(b){
      const body='<span class="fa-pick-thumb" aria-hidden="true">'+c.pic(b,b.art||'supply',b.name)+'</span><span><small class="fa-pick-type"><b>Supplier</b>'+(b.partName?' · '+c.e(b.partName):'')+'</small><strong>'+c.e(b.name)+'</strong></span>';
      if(finished)return '<li class="fa-done-row" title="'+c.e(b.name)+'">'+body+'</li>';
      return '<li class="fa-swipe" title="'+c.e(b.name)+'">'+swipeContent(c,b.part+'|'+b.id,b.name,body,'remove-vision-maker')+'</li>';
    }
    /* Build 158: her menu items are no longer repeated here under "From My Menu"; My Menu shows them (the founder). */
    const blocks=world.map(({service:s,items,makers=[],deviceDecision=''})=>{
      const penNote=deviceDecision?'<p class="fa-world-empty">'+c.e(deviceDecision)+'</p>':'';
      const choices=s.treatments.filter(t=>t.selected).map(t=>t.name);
      const intent={open:'Opening with',considering:'Considering',later:'For later'}[s.intent];
      if(finished){
        const id=c.e(s.id),name=c.e(s.name),index=world.findIndex(w=>w.service===s);
        const orderButton=(direction,label,disabled)=>'<button type="button" data-v-action="order-'+direction+'" data-v-id="'+id+'" aria-label="Move '+name+' '+direction+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
        const order=world.length>1?'<div class="vision-order">'+orderButton('up','↑',index===0)+orderButton('down','↓',index===world.length-1)+'</div>':'';
        const head='<button type="button" class="fa-done-head" data-v-action="status" data-v-id="'+id+'" aria-label="Manage '+name+', '+c.e(intent||'In my vision')+'">'+c.pic(s)+'<span><small class="fa-timing">'+c.e(intent||'In my vision')+'</small><strong>'+name+'</strong>'+(choices.length?'<em>'+c.e(choices.join(' · '))+'</em>':'')+'</span><b aria-hidden="true">•••</b></button>';
        return '<section class="fa-world fa-world-done" data-world="'+id+'"><div class="fa-swipe fa-service-pick"><button type="button" class="fa-swipe-action" tabindex="-1" aria-hidden="true" data-v-action="quick-remove" data-v-id="'+id+'">Remove</button><div class="fa-swipe-face">'+head+order+'</div></div>'+
          penNote+(items.length||makers.length?'<ul class="fa-world-items">'+items.map(p=>pickRow(p,s.id)).join('')+makers.map(makerRow).join('')+'</ul>':'')+'<button type="button" class="fa-world-add" data-v-action="adjust-service" data-v-id="'+id+'"><span aria-hidden="true">+</span> Add to '+c.e(s.name.toLowerCase())+'</button></section>';
      }
      const body='<button type="button" class="fa-service-summary" data-v-action="status" data-v-id="'+c.e(s.id)+'" aria-label="'+c.e(s.name+': '+(intent||'')+'. Change')+'">'+c.pic(s)+'<span><strong>'+c.e(s.name)+'</strong><small>'+(s.intent==='later'?'<b class="fa-later">For later</b> ':'')+c.e([s.intent==='later'?'':intent,...choices].filter(Boolean).join(' · '))+'</small></span><span class="fa-cart-edit">Change</span></button>';
      return '<section class="fa-world" data-world="'+c.e(s.id)+'"><div class="fa-swipe fa-service-pick">'+swipeContent(c,s.id,s.name,body,'remove-vision-service')+'</div>'+
        penNote+(items.length||makers.length?'<ul class="fa-world-items">'+items.map(p=>pickRow(p,s.id)).join('')+makers.map(makerRow).join('')+'</ul>':penNote?'':'<p class="fa-world-empty">'+c.e(s.needs?'What it takes: '+s.needs:'Nothing chosen for '+s.name.toLowerCase()+' yet.')+'</p>')+
        '<button type="button" class="fa-world-add" data-v-action="world-add" data-v-id="'+c.e(s.id)+'"><span aria-hidden="true">+</span> '+c.e(items.length||makers.length?'Add to '+s.name.toLowerCase():'Explore products & equipment')+'</button></section>';
    }).join('');
    const extra=other.length?'<section class="fa-world"><h3 class="fa-world-other">Also saved</h3><ul class="fa-world-items">'+other.map(p=>pickRow(p,'')).join('')+'</ul></section>':'';
    const ready=vision.buildProgress.ready;
    const snap=vision.reviewSnapshot;
    const chips=[['open','Opening with'],['considering','Considering'],['later','For later']].map(([intent,label])=>{
      const group=services.filter(s=>s.intent===intent);
      return intent==='later' && !group.length?'':'<div data-intent="'+intent+'"><strong>'+group.length+' '+label+'</strong><small>'+c.e(group.map(s=>s.name).join(', ')||'None yet')+'</small></div>';
    }).join('');
    // Build 227: the label follows her vision as it stands, like the candle on My Road. Saved and emptied is not lit.
    const progressNow=vision.buildProgress||{}, litNow=vision.saved&&!!progressNow.ready;
    const header='<header class="mmv-head mm-review-head"><p class="mmv-kicker fa-lit">'+(state.candle||'')+(litNow?'Candle 01 · Lit':vision.saved?'Candle 01 · Not finished':'Candle 01 · Your vision')+'</p><div class="mm-vision-title"><h1>My service vision</h1></div><p>'+(litNow?'Your opening services. Change them any time; My Menu and Money follow what you choose.':vision.saved?(progressNow.total?'Add one pick to each service to light this candle again.':'Choose a service to light this candle again.'):'Review your opening services. Once you save your vision, you can turn one into a priced treatment in My Menu.')+'</p><div class="mm-snapshot">'+chips+'</div></header>';
    const names=snap.flags.map(f=>f.name);
    const notes=names.length?'<button type="button" class="mm-rule-card" data-v-action="review-requirements"><img src="/images/ember/default.svg" alt="" width="35" height="38"><span><strong>Heads up on '+c.e(names.join(', '))+'</strong><small>'+c.e(snap.role)+' profile · Check training and oversight rules in your state before buying equipment.</small><b>Requirements ›</b></span></button>':'';
    const handoff='<div class="mm-vision-dock"><button type="button" class="mm-vision-back" data-v-action="define" aria-label="Back to service selection" title="Back to service selection"><span aria-hidden="true">‹</span></button>'+
      '<button type="button" class="mm-finished" data-v-action="'+(vision.saved?'review-menu':'finish-service-vision')+'">Finished<svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>';
    if(finished)return '<div class="mmv-content fa-menu fa-cart fa-finished mm-review">'+header+
      '<div class="fa-cart-layout"><section class="fa-cart-lines" aria-label="Saved service list">'+(world.length?'<p class="vision-help">Tap a service to edit · Swipe left to remove</p>':'')+blocks+extra+notes+
      (usesIllustration?'<small class="fa-pick-caption">Pictures show the type of product, not the product itself.</small>':'')+'</section><button type="button" class="mm-edit-services" data-v-action="define">+ Add or edit services</button></div>'+handoff+'</div>';
    return '<div class="mmv-content fa-menu fa-cart mm-review">'+header+
      '<div class="fa-cart-layout"><section class="fa-cart-lines" aria-label="Your vision">'+
      (blocks||'<p>Choose the first service you want to offer.</p>')+extra+
      (ready && services.length?'<button type="button" class="fa-world-add fa-world-service" data-v-action="define"><span aria-hidden="true">+</span> Add another service</button>':'')+
      notes+
      (usesIllustration?'<small class="fa-pick-caption">Pictures show the type of product, not the product itself.</small>':'')+
      (count?'<button type="button" class="mmv-text fa-world-manage" data-vision-preview>Manage my collection</button>':'')+'</section>'+
      '</div>'+handoff+
      (vision.saved?c.action('Practice details','review','',{text:true}):'')+'</div>';
  }

  function open(host,{service,kind,id,idea,starter,focusPrice=false,backLabel='Back to menu',onSave}){
    const e=host.esc,vision=host.guide().vision,ui=root.MMCompanionUI.create(host);
    const existing=vision.offerings.find(o=>o.id===id), initialState=id?host.offeringState(id):null;
    if(!host.canWrite() || (id && !initialState))return;
    const group=vision.services.find(s=>s.id===service);
    if(!group?.inVision || !kinds[kind])return;
    const pack=kind==='package',bundle=kind==='bundle',composite=pack||bundle,label=kinds[kind].toLowerCase();
    const allowUpgrades=!composite && typeof host.G.completeMenu==='function';
    const savedRefs=composite?(existing?.includes||[]):(existing?.uses||idea?.uses||starter?.uses||[]);
    const refs=new Map(savedRefs.map(r=>[composite?r.offering:r.id,r]));
    const options=composite?vision.offerings.filter(o=>['treatment','enhancement'].includes(o.kind)&&vision.services.some(s=>s.id===o.service&&s.inVision)).map(o=>({id:o.id,name:o.label,detail:kinds[o.kind],uses:o.uses,item:vision.services.find(s=>s.id===o.service)})):
      (vision.collection.byService[service]?.items||[]).filter(o=>!o.unavailable).map(o=>({item:o,id:o.id,name:o.name,detail:o.brandName||(o.id.startsWith('my:')?'Your own product':o.kind)}));
    for(const [key,ref] of refs)if(!options.some(o=>o.id===key))options.push({id:key,name:ref.name||key,detail:ref.unavailable?'Unavailable in the library':'Missing from your plan',missing:true});
    const order=new Map([...refs.keys()].map((key,index)=>[key,index]));
    options.sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
    const chip=(value,text,on,html)=>'<button type="button" data-chip="'+e(value)+'" aria-pressed="'+on+'">'+(html||e(text))+'</button>';
    /* One screen (the founder, Build 49): a wide screen shows every product at once in a two-column grid; a phone keeps the first five and See more. */
    const fid='fa-form-'+Math.random().toString(36).slice(2,8),limit=root.matchMedia('(min-width:900px)').matches?Infinity:5;
    function choice(o,i){
      const ref=refs.get(o.id),required=idea?.uses.some(u=>u.id===o.id && u.why==='needs');
      const upgrade=ref?.upgrade;
      const role=allowUpgrades?'<div class="tm-role" hidden><input type="hidden" data-role value="'+(upgrade?'optional':'included')+'"><label data-extra-price>Extra charge per visit ($)<input type="number" step=".01" min="0" max="10000000" value="'+(upgrade?.amount??'')+'"></label></div>':'';
      const arrange=composite?'':'<span class="tm-arrange" '+(ref?'':'hidden')+'><button type="button" data-step="-1" aria-label="Move '+e(o.name)+' earlier">↑</button><button type="button" data-step="1" aria-label="Move '+e(o.name)+' later">↓</button></span>';
      const extraChoices=bundle?(o.uses||[]).filter(u=>u.role==='optional').map(u=>'<label class="tm-bundle-extra"><input type="checkbox" data-bundle-extra="'+e(u.id)+'"'+(ref?.with?.some(w=>w.id===u.id)?' checked':'')+'> Include '+e(u.upgrade?.name||u.name)+'</label>').join(''):'';
      return '<div class="fa-part"'+(i>=limit && !ref?' hidden':'')+'><label class="fa-choice"><input type="checkbox" name="part" value="'+e(o.id)+'"'+(ref?' checked':'')+(required?' disabled':'')+'>'+(o.item?'<span class="fa-pick-thumb" aria-hidden="true">'+ui.pic(o.item)+'</span>':'')+'<span><small>'+e(o.detail)+(required?' · Required for this idea':'')+'</small><strong>'+e(o.name)+'</strong></span></label>'+
        (pack?'<label class="fa-qty"'+(ref?'':' hidden')+'>Quantity<input type="number" min="1" max="20" step="1" value="'+(ref?.qty||1)+'"'+(ref?'':' disabled')+'></label>':'')+role+arrange+(extraChoices?'<div data-bundle-options '+(ref?'':'hidden')+'>'+extraChoices+'</div>':'')+'</div>';
    }
    const choices=options.map(choice).join('');
    const visitNow=group.treatments.some(t=>t.id===(existing?.visit||starter?.visit))?(existing?.visit||starter?.visit):'';
    /* The kind of treatment leads the form as chips (the founder, Build 47): no dropdowns, nothing tucked under a disclosure. */
    const visitOptions=group.treatments.filter(t=>t.selected || t.id===existing?.visit);
    const typeField=!idea && !pack && visitOptions.length?'<div class="fa-field"><span>Type of treatment</span><input type="hidden" name="visit" value="'+e(visitNow)+'"><div class="fa-chips" role="group" aria-label="Type of treatment">'+visitOptions.map(t=>chip(t.id,t.name,visitNow===t.id)).join('')+chip('','Decide later',!visitNow)+'</div></div>':'';
    const draftNow=existing?.status==='draft';
    const statusField='<div class="fa-field"><span>On my menu</span><input type="hidden" name="status" form="'+fid+'" value="'+(draftNow?'draft':'ready')+'"><div class="fa-chips fa-seg" role="group" aria-label="Menu status">'+chip('ready','Ready for my menu',!draftNow)+chip('draft','Still a draft',draftNow)+'</div></div>';
    const heading=existing?'Edit '+label:caption(kind,service);
    const sheet=host.openSheet(heading,'<div class="fa-draft fa-one"><div class="fa-layout"><header><p class="mmv-kicker">'+e(group.name)+'</p><h2>'+heading+'</h2>'+(kind==='enhancement'?'<p>An optional extra a client can book with a treatment.</p>':'')+'</header>'+
      '<form id="'+fid+'"><label class="fa-field">'+kinds[kind]+' name<input name="name" maxlength="60" placeholder="'+e(existing?.label||(service==='skin' && kind==='treatment'?'e.g. Signature Hydrating Facial':'Give it a name'))+'" value="'+e(initialState?.name||idea?.name||starter?.name||'')+'"'+(id?'':' required')+'></label>'+
      /* Price and time sit with the name, so she sets them beside the preview without scrolling past her products (Build 44). */
      typeField+'<div class="fa-pair">'+'<label class="fa-field">'+(pack?'Package price ($)':'Client price ($)')+'<input name="amount" type="number" min="0" max="10000000" step=".01" value="'+(existing?.amount??starter?.amount??'')+'"></label>'+
      '<label class="fa-field">'+(kind==='enhancement'?'Added time (minutes)':'Visit length (minutes)')+'<input name="minutes" type="number" min="'+(kind==='enhancement'?0:5)+'" max="600" step="1" value="'+(existing?.minutes??starter?.minutes??'')+'"></label></div>'+
      '<div class="fa-group" role="group" aria-labelledby="'+fid+'-l"><div class="fa-group-head"><span class="fa-legend" id="'+fid+'-l">'+ (pack?'Services in this package':bundle?'Service and upgrades in this visit':'From My Vision')+'</span>'+
      (options.some(o=>o.item && ui.visualLabel(o.item)==='Illustration only')?'<small class="fa-pick-caption">Pictures show the type of product</small>':'')+
      (allowUpgrades?'<button type="button" class="fa-quick" data-shelf-add>+ Add an add-on</button>':'')+'</div>'+
      '<div class="fa-parts">'+choices+'</div>'+
      (options.length?'':'<p class="fa-parts-empty">'+(composite?'Add a service to your menu first, then build it into a '+label+'.':'Nothing from your vision for '+e(group.name.toLowerCase())+' yet.')+'</p>')+
      (options.some((o,i)=>i>=limit&&!refs.has(o.id))?'<button type="button" class="mmv-text" data-draft-more>See more</button>':'')+
      '</div></form>'+
      '<section class="fa-preview" aria-label="'+kinds[kind]+' preview"><div class="fa-scene">'+ui.pic(group.treatments.find(t=>t.id===(existing?.visit||idea?.visit))||group)+'</div><div class="fa-preview-copy"><p class="mmv-kicker">'+kinds[kind]+' preview</p><h3 tabindex="-1"></h3><p class="fa-count"></p><ul></ul></div></section>'+
      '<div class="fa-status">'+statusField+(id?'<button class="mmv-text" type="button" data-remove>Remove '+label+'</button>':'')+'</div></div>'+
      '<footer><button class="mmv-text" type="button" data-act="close">'+e(backLabel)+'</button>'+
      '<button class="mmv-primary" type="submit" form="'+fid+'" data-save>Save '+label+'</button></footer></div>',true);
    const draft=sheet.querySelector('.fa-draft'), form=draft.querySelector('form'),field=k=>form.elements.namedItem(k);
    // Set price and Set time open here: the cursor goes to the first of the two still empty (audit, Build 170).
    if(focusPrice)(field('amount').value===''||field('minutes').value!==''?field('amount'):field('minutes')).focus();
    const save=draft.querySelector('[data-save]'),title=draft.querySelector('h3');
    const selection=()=>Array.from(form.querySelectorAll('[name=part]:checked'),input=>{
      const row=input.closest('.fa-part'), part={id:input.value,qty:pack?Number(row.querySelector('[type=number]').value):1};
      if(row.querySelector('[data-role]')?.value==='optional'){
        const value=row.querySelector('[data-extra-price] input').value;
        part.upgrade={use:part.id,...(refs.get(part.id)?.upgrade?.name?{name:refs.get(part.id).upgrade.name}:{}),...(value!==''?{amount:Number(value)}:{})};
      }
      if(bundle)part.with=Array.from(row.querySelectorAll('[data-bundle-extra]:checked'),el=>el.dataset.bundleExtra);
      return part;
    });
    function update(){
      const chosenRows=Array.from(form.querySelectorAll('[name=part]:checked'),input=>input.closest('.fa-part'));
      for(const row of form.querySelectorAll('.fa-part')){
        const checked=row.querySelector('[name=part]').checked,role=row.querySelector('.tm-role'),extra=row.querySelector('[data-extra-price]');
        const arrange=row.querySelector('.tm-arrange');
        if(arrange){
          arrange.hidden=!checked||chosenRows.length<2;
          arrange.querySelector('[data-step="-1"]').disabled=row===chosenRows[0];
          arrange.querySelector('[data-step="1"]').disabled=row===chosenRows.at(-1);
        }
        if(role){role.hidden=!checked || row.querySelector('[data-role]').value!=='optional';extra.hidden=role.hidden;extra.querySelector('input').disabled=!checked||extra.hidden}
        const bundleOptions=row.querySelector('[data-bundle-options]');if(bundleOptions)bundleOptions.hidden=!checked;
      }
      const picked=selection();
      const visual=group.treatments.find(t=>t.id===(field('visit')?.value||idea?.visit))||group;
      const cover=draft.querySelector('.fa-scene');
      if(cover.dataset.subject!==visual.id){cover.innerHTML=ui.pic(visual);cover.dataset.subject=visual.id}
      title.textContent=field('name').value.trim()||existing?.label||'Your '+label;
      const price=field('amount').value;
      draft.querySelector('.fa-count').textContent=[field('minutes').value?field('minutes').value+' min':'',price!==''?'$'+price:'',picked.length+' '+(pack?'part':'item')+(picked.length===1?'':'s')].filter(Boolean).join(' · ');
      draft.querySelector('ul').innerHTML=picked.map(({id,qty,upgrade})=>{const o=options.find(x=>x.id===id);return '<li><strong>'+e(o.name)+(pack?' × '+qty:'')+'</strong><small>'+e(upgrade?'Optional add-on'+(upgrade.amount==null?'':' · +'+ui.money(upgrade.amount)):o.detail)+'</small></li>'}).join('');
    }
    const initialParts=JSON.stringify(selection());
    function move(row,target,after){
      if(!row||!target||row===target)return;
      if(after)target.after(row);else target.before(row);
      update();
    }
    form.addEventListener('click',event=>{
      const btn=event.target.closest('[data-step]');if(!btn)return;
      const rows=Array.from(form.querySelectorAll('[name=part]:checked'),i=>i.closest('.fa-part')),row=btn.closest('.fa-part'),step=Number(btn.dataset.step);
      move(row,rows[rows.indexOf(row)+step],step>0);
      (btn.disabled?row.querySelector('[data-step]:not(:disabled)'):btn)?.focus();
    });
    form.querySelector('[data-shelf-add]')?.addEventListener('click',()=>root.MMMenuShelf.open(host,ui,service,new Set(selection().map(part=>part.id)),field('name').value,(pick,amount)=>{
      let input=Array.from(form.querySelectorAll('[name=part]')).find(el=>el.value===pick.id);
      if(!input){
        const item={id:pick.id,name:pick.name,detail:pick.brandName||pick.kind,item:pick};
        options.push(item);form.querySelector('.fa-parts').insertAdjacentHTML('beforeend',choice(item,0));form.querySelector('.fa-parts-empty')?.remove();
        input=form.querySelector('.fa-part:last-child [name=part]');
      }
      const row=input.closest('.fa-part');row.hidden=false;input.checked=true;
      row.querySelector('[data-role]').value='optional';row.querySelector('[data-extra-price] input').value=amount;input.focus();update();
    }));
    form.addEventListener('input',event=>{
      field('name').setCustomValidity('');
      if(pack && event.target.name==='part'){
        const quantity=event.target.closest('.fa-part').querySelector('.fa-qty');
        quantity.hidden=!event.target.checked;quantity.querySelector('input').disabled=quantity.hidden;
      }
      update();
    });
    form.querySelector('[data-draft-more]')?.addEventListener('click',event=>{
      const hidden=Array.from(form.querySelectorAll('.fa-part[hidden]'));
      hidden.slice(0,5).forEach(r=>{r.hidden=false});hidden[0]?.querySelector('input').focus();
      if(hidden.length<=5)event.currentTarget.remove();
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!id && !field('name').value.trim()){field('name').setCustomValidity('Enter a name.');field('name').reportValidity();return;}
      const parts=selection();
      if(bundle && (parts.filter(p=>vision.offerings.find(o=>o.id===p.id)?.kind==='treatment').length!==1 || parts.length>8 || (parts.length===1 && !parts[0].with.length))){
        host.toast('Choose one service and at least one upgrade or add-on for this visit.');return;
      }
      update();commit();
    });
    /* A chip sets the hidden field beside it and tells the form, so the preview follows. */
    draft.addEventListener('click',event=>{
      const picked=event.target.closest('[data-chip]');if(!picked)return;
      const box=picked.parentElement,input=box.previousElementSibling;
      input.value=picked.dataset.chip;
      for(const b of box.children)b.setAttribute('aria-pressed',String(b===picked));
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const current=()=>host.canWrite() && (!id || JSON.stringify(host.offeringState(id))===JSON.stringify(initialState));
    function finish(message){host.toast(message);host.closeThen(sheet,onSave||(()=>{}));}
    /* The preview is live beside the form, so Save is the one step (it was Preview, then Save). */
    function commit(){
      if(!current()){host.toast('Reopen this offering to use the latest saved plan.');return;}
      const picked=selection(),patch={service,kind,status:field('status')?.value||'draft',minutes:field('minutes').value||null,amount:field('amount').value||null};
      if(id)patch.id=id;else patch.approaches=group.approaches?.chosen||[];
      if(!id||field('name').value!==(initialState.name||''))patch.name=field('name').value.trim()||null;
      if(field('visit'))patch.visit=field('visit').value||null;
      if(JSON.stringify(picked)!==initialParts || !id){
        if(picked.length>(pack?12:24)){host.toast('Choose up to '+(pack?'12 parts.':'24 items.'));return;}
        if(picked.some(p=>options.find(x=>x.id===p.id)?.missing)){host.toast('Deselect the missing items before changing this selection.');return;}
        if(composite)patch.includes=picked.map(p=>({offering:p.id,qty:p.qty,...(p.with?.length?{with:p.with}:{})}));
        else {patch.uses=picked.map(p=>p.id);if(allowUpgrades)patch.upgrades=picked.filter(p=>p.upgrade).map(p=>p.upgrade)}
      }
      const before=new Set(host.guide().vision.offerings.map(o=>o.id));
      const after=host.change(p=>{
        if(!idea)return host.G.setOffering(p,host.knowledge,patch,host.today());
        const next=host.G.acceptSuggestion(p,host.knowledge,idea.id,patch,host.today());
        const added=next.offerings?.find(o=>!before.has(o.id));
        return added?host.G.setOffering(next,host.knowledge,{...patch,id:added.id},host.today()):next;
      }).vision.offerings;
      const key=id||after.find(o=>!before.has(o.id))?.id||(idea && host.menuSuggestions(service).find(i=>i.id===idea.id)?.accepted);
      const saved=key && host.offeringState(key);
      if(!saved){host.toast('This offering could not be saved.');return;}
      save.disabled=true;finish(kinds[kind]+' saved.');
    }
    draft.querySelector('[data-remove]')?.addEventListener('click',()=>host.confirmSheet({title:'Remove this '+label+'?',message:'Any package that includes it will keep a reference for you to review.',acceptLabel:'Remove '+label,cancelLabel:'Keep it'},accepted=>{
      if(!accepted||!current())return;
      host.change(p=>host.G.removeOffering(p,id,host.today()));
      if(!host.offeringState(id))finish(kinds[kind]+' removed.');
    }));
    update();
  }
  /* Build 159: the sheet behind a pick's ⋯ (the founder's item sheet). `replace` is 'type' where Replace swaps it for
     another of its type on the Facials shelf, any brand, in the same spot; elsewhere 'browse' opens the shelf it lives on. */
  const lower=s=>String(s).replace(/\b[A-Z][a-z]+\b/g,w=>w.toLowerCase());
  function pickSheet(c,p,{owned=false,replace='browse',serviceName='',ownable=true}={}){
    const type=typeOf(p),name=p.name||'Unavailable item';
    const noun=type.key==='product'||!type.key||/^Your /.test(type.label)?'product':lower(type.label),arrow='<i aria-hidden="true">›</i>';
    const head='<div class="fa-sheet-head"><span class="fa-pick-thumb" aria-hidden="true">'+c.pic(p)+'</span><span><small class="fa-pick-type" data-type="'+c.e(type.key)+'"><b>'+c.e(type.label)+'</b>'+(p.brandName?' · '+c.e(p.brandName):'')+'</small><strong>'+c.e(name)+'</strong></span></div>';
    const swap=replace==='type'
      ?'<button type="button" class="fa-sheet-action" data-pick-act="replace"><span><b>⇄ Replace with another '+c.e(noun)+'</b><small>Any brand, same spot. My Menu follows the swap.</small></span>'+arrow+'</button>'
      :'<button type="button" class="fa-sheet-action" data-pick-act="browse"><span><b>⇄ See other '+(p.kind==='system'?'equipment':'products')+'</b><small>Opens '+c.e(serviceName||'this service')+' on its shelf.</small></span>'+arrow+'</button>';
    const own=ownable?'<button type="button" class="fa-sheet-action fa-sheet-own" data-pick-act="own" role="switch" aria-checked="'+(owned?'true':'false')+'"><span><b>I already own this</b><small>Money will not count it as a purchase.</small></span><i class="fa-switch" aria-hidden="true"></i></button>':'';
    const remove='<button type="button" class="fa-sheet-action fa-sheet-remove" data-pick-act="remove"><span><b>Remove from '+c.e(serviceName||'my vision')+'</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V5h5v2M6.5 7l1 12.5h9L17.5 7M10 11v5.5M14 11v5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    return '<div class="fa-pick-sheet">'+head+'<div class="fa-sheet-actions">'+swap+own+remove+'</div></div>';
  }
  root.MMFacialDraft={open,menu,typeOf,pickSheet};
})(window);

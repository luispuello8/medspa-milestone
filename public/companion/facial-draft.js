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
  const deviceNames={led:'LED device',hydro:'Hydrodermabrasion device','micro-device':'Microneedling device'};
  function typeOf(p){
    if(p.kind==='system')return {key:'device',label:deviceNames[p.need]||'Device'};
    if((p.tags||[]).includes('enzyme'))return {key:'enzyme',label:p.category==='mask'?'Enzyme mask':'Enzyme'};
    const key=p.category||p.productKind||'';
    return {key:key||'product',label:typeNames[key]||(p.custom?'Your product':'Product')};
  }
  const lockIcon='<svg viewBox="0 0 24 24" aria-hidden="true" class="fa-lock-icon"><path d="M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11Z"/></svg>';
  /* Once Candle 01 is lit her vision is a finished thing (the founder, Build 50): no Change, no crosses, no plus rows,
     only what she created, with one quiet way to unlock it. `state.open` is true while she has it unlocked. */
  function menu(vision,c,world,other=[],state={}){
    const services=vision.services.filter(s=>s.inVision);
    const count=world.reduce((n,w)=>n+w.items.length+(w.makers||[]).length,0)+other.length;
    const locked=vision.completionMode==='locked';
    const finished=state.workspace || vision.saved;
    const editing=state.workspace && vision.completionMode==='editing';
    const seal=c.emberSeal(locked,locked?'vision-unlock':'finish-service-vision',locked?'Unlock vision to edit':'Lock my vision');
    let usesIllustration=false;
    function pickRow(p,serviceId){
      const flag=vision.reviewSnapshot.flags.find(f=>f.id===serviceId && f.devices.some(d=>d.id===p.id));
      const name=p.name||'Unavailable item',type=typeOf(p);
      if(c.visualLabel(p)==='Illustration only')usesIllustration=true;
      const does=p.purpose&&p.purpose.length===110&&!/[.!?…]$/.test(p.purpose)?p.purpose.replace(/\s+\S*$/,'')+'…':p.purpose||'';
      const body='<span class="fa-pick-thumb" aria-hidden="true">'+c.pic(p)+'</span><span><small class="fa-pick-type" data-type="'+c.e(type.key)+'"><b>'+c.e(type.label)+'</b>'+(p.brandName?' · '+c.e(p.brandName):'')+'</small><strong>'+c.e(name)+'</strong>'+
        (does?'<small class="fa-pick-does">'+c.e(does)+'</small>':'')+
        (p.supplyNotes||[]).map(s=>'<small class="fa-pick-does">Supply to plan for · '+c.e(s.name)+(s.package?'. '+c.e(s.package):'')+'</small>').join('')+(p.unavailable?'<small>Unavailable</small>':'')+
        vision.offerings.filter(o=>(p.usedBy||[]).includes(o.id)).map(o=>'<small>Used by '+c.e(o.label)+'</small>').join('')+(flag?'<button type="button" class="mm-state-check" data-v-action="review-requirements" data-v-id="'+c.e(serviceId)+'">Check state rules →</button>':'')+'</span>';
      /* A pencil on each thing in her saved vision opens the service where that thing lives, on its brand and type. */
      const pencil=!locked && serviceId?'<button type="button" class="mmv-status-edit fa-pick-edit" data-v-action="edit-pick" data-v-id="'+c.e(serviceId)+'" data-brand="'+c.e(p.brand||'')+'" data-type="'+c.e(p.kind==='system'?'device':p.category||'')+'" data-part="'+c.e(p.part||'')+'" aria-label="'+c.e('Edit '+name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h3.2L18.6 8.6a1.8 1.8 0 0 0 0-2.5l-.7-.7a1.8 1.8 0 0 0-2.5 0L5 15.8V19Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m13.8 7 3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>':'';
      if(finished)return '<li class="fa-done-row" title="'+c.e(name)+'">'+body+pencil+'</li>';
      const manage=p.kind==='system' && !['shortlisted','preferred'].includes(p.state);
      return '<li class="fa-swipe" data-pick-id="'+c.e(p.id)+'" title="'+c.e(name)+'">'+swipeContent(c,p.id,name,body,manage?'manage-device':'remove-vision-pick',manage)+'</li>';
    }
    /* A maker she chose to work with: a pick like a product, one tap to take out. */
    function makerRow(b){
      const body='<span class="fa-pick-thumb" aria-hidden="true">'+c.pic(b,b.art||'supply',b.name)+'</span><span><small class="fa-pick-type"><b>Supplier</b>'+(b.partName?' · '+c.e(b.partName):'')+'</small><strong>'+c.e(b.name)+'</strong></span>';
      if(finished)return '<li class="fa-done-row" title="'+c.e(b.name)+'">'+body+'</li>';
      return '<li class="fa-swipe" title="'+c.e(b.name)+'">'+swipeContent(c,b.part+'|'+b.id,b.name,body,'remove-vision-maker')+'</li>';
    }
    function menuRows(service) {
      const rows=(vision.offerings || []).filter(o=>o.service===service && ['treatment','enhancement'].includes(o.kind));
      if (!rows.length) return '';
      return '<section class="mq-vision-items"><h4>From My Menu</h4><ul>'+rows.map(o=>{
        const terms=[kinds[o.kind],o.amount!=null?c.money(o.amount):'Price to set',
          o.minutes===0?'During visit':o.minutes!=null?o.minutes+' min':'Time to set'];
        const links=o.uses.map(i=>[i.brandName,i.name||i.id].filter(Boolean).join(' · ')+(i.missing?' · Missing from Vision':''));
        return '<li><div><strong>'+c.e(o.label)+'</strong><small>'+c.e(terms.join(' · '))+'</small>'+
          (links.length?'<small>'+c.e(links.join(' / '))+'</small>':'')+'</div><button type="button" class="mmv-text" data-v-action="menu-edit-from-vision" data-v-id="'+c.e(o.id)+'" aria-label="Edit '+c.e(o.label)+' in My Menu">Edit in My Menu</button></li>';
      }).join('')+'</ul></section>';
    }
    const blocks=world.map(({service:s,items,makers=[],deviceDecision=''})=>{
      const penNote=deviceDecision?'<p class="fa-world-empty">'+c.e(deviceDecision)+'</p>':'';
      const choices=s.treatments.filter(t=>t.selected).map(t=>t.name);
      const intent={open:'Opening with',considering:'Considering',later:'For later'}[s.intent];
      if(finished)return '<section class="fa-world fa-world-done" data-world="'+c.e(s.id)+'"><div class="fa-done-head">'+c.pic(s)+'<span><small'+(s.intent==='later'?' class="fa-later"':'')+'>'+c.e(intent||'In my vision')+'</small><strong>'+c.e(s.name)+'</strong>'+(choices.length?'<em>'+c.e(choices.join(' · '))+'</em>':'')+'</span>'+(locked?'':'<button type="button" class="mm-adjust" data-v-action="adjust-service" data-v-id="'+c.e(s.id)+'" aria-label="Adjust '+c.e(s.name)+'">Adjust</button>')+'</div>'+
        penNote+(items.length||makers.length?'<ul class="fa-world-items">'+items.map(p=>pickRow(p,s.id)).join('')+makers.map(makerRow).join('')+'</ul>':'')+menuRows(s.id)+'</section>';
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
    const header='<header class="mmv-head mm-review-head"><p class="mmv-kicker fa-lit">'+(state.candle||'')+(locked||editing?'Candle 01 · Lit':'Candle 01 · Your vision')+'</p><div class="mm-vision-title"><h1>My service vision</h1></div><p>Review your opening services. Once you save your vision, you can turn one into a priced treatment in My Menu.</p><div class="mm-snapshot">'+chips+'</div></header>';
    const names=snap.flags.map(f=>f.name);
    const notes=names.length?'<button type="button" class="mm-rule-card" data-v-action="review-requirements"><img src="/images/ember/default.svg" alt="" width="35" height="38"><span><strong>Heads up on '+c.e(names.join(', '))+'</strong><small>'+c.e(snap.role)+' profile · Check training and oversight rules in your state before buying equipment.</small><b>Requirements ›</b></span></button>':'';
    const callToAction=locked?'My Menu':vision.completionMode==='editing'?'Build my vision':'Complete my vision';
    const handoff='<div class="mm-vision-dock">'+
      (locked?'<button type="button" class="mm-unlock-vision" data-v-action="vision-unlock">'+lockIcon+'Unlock to edit</button>':'<button type="button" class="mm-vision-back" data-v-action="define" aria-label="Back to service selection" title="Back to service selection"><span aria-hidden="true">‹</span></button>')+
      c.buildButton(callToAction,locked?'review-menu':'finish-service-vision')+'</div>';
    if(locked && state.workspace){
      const e=c.e;
      function picks(items,makers,serviceId){
        const brands=new Map();
        for(const item of items){
          const brand=item.brandName||'';
          if(!brands.has(brand))brands.set(brand,[]);
          const flagged=snap.flags.some(flag=>flag.id===serviceId && flag.devices.some(device=>device.id===item.id));
          brands.get(brand).push('<li>'+e(item.name||'Unavailable item')+(flagged?' <button type="button" class="vf-rules" data-v-action="review-requirements" data-v-id="'+e(serviceId)+'">Check state rules</button>':'')+'</li>');
        }
        for(const maker of makers)if(!brands.has(maker.name))brands.set(maker.name,[]);
        return Array.from(brands,([brand,rows])=>(brand?'<h4>'+e(brand)+'</h4>':'')+(rows.length?'<ul>'+rows.join('')+'</ul>':'')).join('');
      }
      function group(intent,label){
        const rows=world.filter(w=>w.service.intent===intent);
        if(!rows.length)return '';
        return '<section class="vf-group"><h2>'+label+'</h2>'+rows.map(({service,items,makers=[],deviceDecision})=>'<section data-world="'+e(service.id)+'"><h3>'+e(service.name)+'</h3>'+service.treatments.filter(t=>t.selected).map(t=>'<p>'+e(t.name)+'</p>').join('')+(deviceDecision?'<p>'+e(deviceDecision)+'</p>':'')+picks(items,makers,service.id)+menuRows(service.id)+'</section>').join('')+'</section>';
      }
      return '<div class="mmv-content vf-wrap vf-complete"><div class="vf-binding"><article class="vf-paper"><header class="vf-cover">'+(state.practiceName?'<small>'+e(state.practiceName)+'</small>':'')+'<p>'+state.candle+'Candle 01 · Lit</p><h1>My service vision</h1></header><div class="vf-unlock-row">'+seal+'</div><div class="vf-copy">'+group('open','Opening with')+'<div class="vf-future">'+group('considering','Considering')+group('later','For later')+'</div>'+(other.length?'<section class="vf-group"><h2>Other selections</h2>'+picks(other,[],'')+'</section>':'')+'<div class="vf-seal">'+state.candle+'</div></div></article></div>'+notes+'<button type="button" class="mm-menu-forward vf-menu" data-v-action="review-menu"><img src="/images/ember/default.svg" width="32" height="32" alt="">My Menu</button></div>';
    }
    if(finished)return '<div class="mmv-content fa-menu fa-cart fa-finished mm-review'+(editing?' vf-editing':'')+'">'+
      (editing?'<div class="vf-binding"><button class="vf-back" type="button" data-v-action="define" aria-label="Back to service selection">‹</button>'+seal+header+'</div>':header)+
      '<div class="fa-cart-layout"><section class="fa-cart-lines" aria-label="Saved service list">'+blocks+extra+notes+
      (usesIllustration?'<small class="fa-pick-caption">Pictures show the type of product, not the product itself.</small>':'')+'</section>'+(locked?'':'<button type="button" class="mm-edit-services" data-v-action="define">+ Add or edit services</button>')+'</div>'+(editing?'<div class="mm-vision-dock vf-build-dock"><button type="button" class="mm-menu-forward mm-done" data-v-action="finish-service-vision" aria-label="Done, lock my vision"><span>Done ✓</span></button></div>':handoff)+'</div>';
    return '<div class="mmv-content fa-menu fa-cart mm-review">'+header+
      '<div class="fa-cart-layout"><section class="fa-cart-lines" aria-label="Your vision">'+
      (blocks||'<p>Choose the first service you want to offer.</p>')+extra+
      (ready && services.length?'<button type="button" class="fa-world-add fa-world-service" data-v-action="define"><span aria-hidden="true">+</span> Add another service</button>':'')+
      notes+
      (vision.saved?'<button type="button" class="fa-unlock is-open" data-v-action="finish-service-vision">'+lockIcon+'<span><strong>Done changing</strong><small>Save my updated vision.</small></span><i aria-hidden="true">›</i></button>':'')+
      (usesIllustration?'<small class="fa-pick-caption">Pictures show the type of product, not the product itself.</small>':'')+
      (count?'<button type="button" class="mmv-text fa-world-manage" data-vision-preview>Manage my collection</button>':'')+'</section>'+
      '</div>'+handoff+
      (vision.saved?c.action('Practice details','review','',{text:true}):'')+'</div>';
  }

  function open(host,{service,kind,id,idea,starter,focusPrice=false,backLabel='Back to menu',onSave}){
    const e=host.esc,vision=host.guide().vision,ui=root.MMCompanionUI.create(host);
    const existing=vision.offerings.find(o=>o.id===id), initialState=id?host.offeringState(id):null;
    if(!host.canWrite() || vision.myMenu.locked || (id && !initialState))return;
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
    if(focusPrice)field('amount').focus();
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
    const current=()=>host.canWrite() && !host.guide().vision.myMenu.locked && (!id || JSON.stringify(host.offeringState(id))===JSON.stringify(initialState));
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
  root.MMFacialDraft={open,menu,typeOf};
})(window);

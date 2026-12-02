/* Offering editor. All plan writes go through the same host as the other Services screens. */
(function(root){
  'use strict';
  const kinds={treatment:'Treatment',enhancement:'Add-on',package:'Package'};
  const caption=(kind,service)=>kind==='treatment' && service==='skin'?'Create a facial service':kind==='enhancement'?'Create an add-on':'Create a '+kinds[kind].toLowerCase();

  function rows(vision,c,withPhotos=false,offers=vision.offerings){
    return offers.map(o=>{
      const parts=o.kind==='package'?o.includes.reduce((n,p)=>n+p.qty,0):0;
      const info=[o.minutes!=null?o.minutes+' min':'',parts?parts+(parts===1?' visit':' visits'):'',o.amount!=null?c.money(o.amount):'',o.status==='ready'?'Ready':'Draft',o.missing?'Review missing items':''].filter(Boolean).join(' · ');
      const group=vision.services.find(s=>s.id===o.service);
      const visual=withPhotos && (group?.treatments.find(t=>t.id===o.visit)||group);
      const photo=visual?'<span class="fa-menu-photo" aria-hidden="true">'+c.pic(visual)+'</span>':'';
      const origins=withPhotos?(o.uses||[]).map(ref=>{
        const pick=vision.collection.byService[o.service]?.items.find(item=>item.id===ref.id);
        return '<button type="button" class="mmv-text fa-origin" data-v-action="vision-pick" data-offering="'+c.e(o.id)+'" data-v-id="'+c.e(ref.id)+'">'+
          (pick?c.pic(pick):'')+c.e((ref.missing?'Review missing item · ':'')+(pick?.name||ref.name||ref.id))+'</button>';
      }).join(''):'';
      return '<div class="fa-offer-card"><button type="button" class="fa-menu-row" data-kind="'+c.e(o.kind)+'" data-v-action="edit-offering" data-v-id="'+c.e(o.id)+'">'+photo+'<span><small>'+kinds[o.kind]+'</small><strong>'+c.e(o.label)+'</strong><span>'+c.e(info)+'</span></span><i aria-hidden="true">›</i></button>'+(origins?'<div class="fa-origins"><small>From My Vision</small>'+origins+'</div>':'')+'</div>';
    }).join('');
  }
  const pickTitles={
    'prod:circadia-sample':'Pro Sample Kit',
    'prod:face-reality-barrier-balance-creamy-cleanser':'Barrier Balance Cleanser'
  };
  function pickTitle(p,name){
    if(p.custom)return name;
    if(p.kind==='system' && p.brandName && name.startsWith(p.brandName+' '))return name.slice(p.brandName.length+1);
    return pickTitles[p.id]||name.replace(/ Signature Facial bundle$/i,' Bundle');
  }
  function swipeContent(c,id,name,body,command,manage=false){
    const label=manage?'Manage':'Remove';
    const attrs=' data-v-action="'+command+'" data-v-id="'+c.e(id)+'" aria-label="'+c.e(label+' '+name)+'"';
    return '<button type="button" class="fa-swipe-action" tabindex="-1" aria-hidden="true"'+attrs+'>'+label+'</button>'+
      '<div class="fa-swipe-face">'+body+'<button type="button" class="fa-dismiss"'+attrs+'><span aria-hidden="true">'+(manage?'›':'×')+'</span></button></div>';
  }
  function menu(vision,c,picks){
    const services=vision.services.filter(s=>s.inVision);
    const serviceRows=services.map(s=>{
      const choices=s.treatments.filter(t=>t.selected).map(t=>t.name);
      const intent={open:'Planned for opening',considering:'Considering',later:'For later'}[s.intent];
      const preferences=[...(s.prefers||[]),...s.treatments.filter(t=>t.selected).flatMap(t=>t.prefers||[])];
      const body='<button type="button" class="fa-service-summary" data-v-action="service" data-v-id="'+c.e(s.id)+'" aria-label="Edit '+c.e(s.name)+'">'+c.pic(s)+'<span><strong>'+c.e(s.name)+'</strong><small>'+c.e([intent,...choices,...new Set(preferences)].filter(Boolean).join(' · '))+'</small></span></button>';
      return '<div class="fa-swipe fa-service-pick">'+swipeContent(c,s.id,s.name,body,'remove-vision-service')+'</div>';
    }).join('');
    let usesIllustration=false;
    function pickList(kind,title){
      const list=picks.filter(p=>p.kind===kind);
      if(!list.length)return '';
      const tiles=list.map(p=>{
        const name=p.name||'Unavailable item',label=pickTitle(p,name);
        if(c.visualLabel(p)==='Illustration only')usesIllustration=true;
        const brand=p.brandName?'<small class="fa-pick-brand">'+c.e(p.brandName)+'</small>':'';
        const body='<span class="fa-pick-thumb" aria-hidden="true">'+c.pic(p)+'</span><span>'+brand+'<strong>'+c.e(label)+'</strong>'+(p.unavailable?'<small>Unavailable</small>':'')+
          vision.offerings.filter(o=>(p.usedBy||[]).includes(o.id)).map(o=>'<small>Used by '+c.e(o.label)+'</small>').join('')+'</span>';
        const manage=kind==='system' && !['shortlisted','preferred'].includes(p.state);
        return '<li class="fa-swipe" data-pick-id="'+c.e(p.id)+'" title="'+c.e(name)+'">'+swipeContent(c,p.id,name,body,manage?'manage-device':'remove-vision-pick',manage)+'</li>';
      }).join('');
      return '<section class="fa-pick-group"><h3>'+title+' <small>'+list.length+'</small></h3><ul>'+tiles+'</ul></section>';
    }
    return '<div class="mmv-content fa-menu"><header class="mmv-head"><p class="mmv-kicker">Candle 01 · Services</p><h1>My service vision</h1></header>'+
      '<section class="fa-vision-section"><h2>Selected services</h2>'+serviceRows+
      (services.length<vision.services.length?'<button type="button" class="fa-add-service" data-v-action="define">＋ Add a service</button>':'')+'</section>'+
      '<section class="fa-vision-section fa-saved-picks"><div class="fa-vision-title"><h2><img src="/images/ember/default.svg" alt="" width="27" height="30">My saved picks <small>'+picks.length+'</small></h2><button type="button" class="mmv-text" data-vision-preview>Manage picks</button></div>'+
      (picks.length?pickList('product','Products')+pickList('system','Equipment')+(usesIllustration?'<small class="fa-pick-caption">Includes category illustrations</small>':''):'<p>Products and equipment you save will appear here.</p>')+'</section>'+
      (vision.saved?c.action('Edit my vision','define','',{primary:true}):c.action('Complete my vision','complete','',{primary:true,disabled:!vision.canSave}))+
      (vision.saved?c.action('Service pricing and practice details','review','',{text:true}):c.action('Back to browsing','vision-return','',{text:true}))+'</div>';
  }

  function serviceMenu(vision,c,ideas=[]){
    const services=vision.services.filter(s=>s.inVision || vision.offerings.some(o=>o.service===s.id));
    const selector=services.length===1?'<input type="hidden" data-offering-service value="'+c.e(services[0].id)+'">':
      '<label>Build a menu item for<select data-offering-service>'+services.map(s=>'<option value="'+c.e(s.id)+'">'+c.e(s.name)+'</option>').join('')+'</select></label>';
    const createTreatment=services.length===1 && services[0].id==='skin'?'Create a facial service':'Create a treatment';
    const hasParts=vision.offerings.some(o=>o.kind!=='package');
    const picks=Object.values(vision.collection.byService).flatMap(group=>group.items);
    const suggestions=ideas.filter(idea=>!idea.accepted && (hasParts||idea.kind!=='enhancement'));
    const savedGroups=[['treatment','Core Services'],['enhancement','Enhancements'],['package','Packages']].map(([kind,title])=>{
      const saved=vision.offerings.filter(o=>o.kind===kind);
      return saved.length?'<section class="fa-menu-group"><h2>'+title+'</h2>'+rows(vision,c,true,saved)+'</section>':'';
    }).join('');
    const suggested=suggestions.slice(0,5).map((idea,index)=>{
      const service=services.find(s=>s.id===idea.service);
      const visual=service?.treatments.find(t=>t.id===idea.visit)||service;
      const lead=index===0;
      const origin=picks.find(p=>p.id===idea.uses.find(ref=>ref.why==='needs')?.id);
      const ingredient=origin?'<span class="fa-idea-origin">'+c.pic(origin)+'<span>'+c.e(origin.name)+'</span></span>':'';
      return '<article class="fa-idea'+(lead?' is-featured':'')+'">'+(visual?c.pic(visual):'')+'<div><small>'+kinds[idea.kind]+'</small><h3>'+c.e(idea.name)+'</h3><p>'+c.e(idea.reason)+'</p>'+ingredient+
        c.action(idea.kind==='enhancement'?'Create enhancement':idea.service==='skin'?'Create this facial':'Create this service','customize-idea',idea.id,{primary:lead})+'</div></article>';
    }).join('');
    return '<div class="mmv-content fa-menu"><header class="mmv-head"><h1>My Menu</h1><p>The services your clients can book.</p></header>'+savedGroups+
      (suggested?'<section class="fa-menu-group"><h2>From your vision</h2>'+suggested+'</section>':'')+
      (!vision.offerings.length && !suggested?'<section class="fa-menu-intro">'+(services.length?c.pic(services[0]):'')+'<p>'+(picks.length?'Create a service with your saved products and equipment.':'Start in My Vision to choose the products and equipment for your service.')+'</p></section>':'')+
      (!picks.length?'<button type="button" class="mmv-button" data-act="vision">Start in My Vision</button>':'')+
      (services.length?selector+c.action(createTreatment,'new-offering','treatment',{primary:!suggested && picks.length>0}):'')+
      (hasParts?c.action('Create an add-on','new-offering','enhancement')+c.action('Create a package','new-offering','package'):'')+
      (picks.length?'<button type="button" class="mmv-text" data-act="vision">View my vision</button>':'')+'</div>';
  }

  function open(host,{service,kind,id,idea,backLabel='Back to menu',onSave}){
    const e=host.esc,vision=host.guide().vision,ui=root.MMCompanionUI.create(host);
    const existing=vision.offerings.find(o=>o.id===id), initialState=id?host.offeringState(id):null;
    if(id && !initialState)return;
    const group=vision.services.find(s=>s.id===service);
    if(!group || !kinds[kind])return;
    const pack=kind==='package',label=kinds[kind].toLowerCase();
    const savedRefs=pack?(existing?.includes||[]):(existing?.uses||idea?.uses||[]);
    const refs=new Map(savedRefs.map(r=>[pack?r.offering:r.id,r]));
    const options=pack?vision.offerings.filter(o=>o.kind!=='package').map(o=>({id:o.id,name:o.label,detail:kinds[o.kind],item:vision.services.find(s=>s.id===o.service)})):
      (vision.collection.byService[service]?.items||[]).filter(o=>!o.unavailable).map(o=>({item:o,id:o.id,name:o.name,detail:o.brandName||(o.id.startsWith('my:')?'Your own product':o.kind)}));
    for(const [key,ref] of refs)if(!options.some(o=>o.id===key))options.push({id:key,name:ref.name||key,detail:ref.unavailable?'Unavailable in the library':'Missing from your plan',missing:true});
    const choices=options.map((o,i)=>{
      const ref=refs.get(o.id),required=idea?.uses.some(u=>u.id===o.id && u.why==='needs');
      return '<div class="fa-part"'+(i>=5 && !ref?' hidden':'')+'><label class="fa-choice"><input type="checkbox" name="part" value="'+e(o.id)+'"'+(ref?' checked':'')+(required?' disabled':'')+'>'+(o.item?'<span class="fa-pick-thumb" aria-hidden="true">'+ui.pic(o.item)+'</span>':'')+'<span><small>'+e(o.detail)+(required?' · Required for this idea':'')+'</small><strong>'+e(o.name)+'</strong></span></label>'+
        (pack?'<label class="fa-qty"'+(ref?'':' hidden')+'>Quantity<input type="number" min="1" max="20" step="1" value="'+(ref?.qty||1)+'"'+(ref?'':' disabled')+'></label>':'')+'</div>';
    }).join('');
    const heading=existing?'Edit '+label:caption(kind,service);
    const sheet=host.openSheet(heading,'<div class="fa-draft"><header><p class="mmv-kicker">'+e(group.name)+'</p><h2>'+heading+'</h2>'+(kind==='enhancement'?'<p>An optional extra a client can book with a treatment.</p>':'')+'</header>'+
      '<div class="fa-layout"><form><label class="fa-field">'+kinds[kind]+' name<input name="name" maxlength="60" placeholder="'+e(existing?.label||(service==='skin' && kind==='treatment'?'e.g. Signature Hydrating Facial':'Give it a name'))+'" value="'+e(initialState?.name||idea?.name||'')+'"'+(id?'':' required')+'></label>'+
      (options.length?'<fieldset><legend>'+ (pack?'Which menu items are in this package?':'Which saved items does this '+(kind==='enhancement'?'add-on':'treatment')+' use?')+'</legend>'+choices+'</fieldset>':'')+
      (options.some(o=>o.item && ui.visualLabel(o.item)==='Illustration only')?'<small class="fa-pick-caption">Includes category illustrations</small>':'')+
      (options.some((o,i)=>i>=5&&!refs.has(o.id))?'<button type="button" class="mmv-text" data-draft-more>See more</button>':'')+
      '<label class="fa-field">'+(pack?'Package price ($)':'Client price ($)')+'<input name="amount" type="number" min="0" max="10000000" step=".01" value="'+(existing?.amount??'')+'"></label>'+
      '<details class="fa-options"><summary>Timing and menu details</summary><label class="fa-field">Duration (min)<input name="minutes" type="number" min="5" max="600" step="1" value="'+(existing?.minutes??'')+'"></label>'+
      (!idea && !pack && group.treatments.length?'<label class="fa-field">Visit type<select name="visit"><option value="">Choose later</option>'+group.treatments.map(t=>'<option value="'+e(t.id)+'"'+((existing?.visit||idea?.visit)===t.id?' selected':'')+'>'+e(t.name)+'</option>').join('')+'</select></label>':'')+
      (idea?'':'<label class="fa-field">Menu status<select name="status"><option value="draft">Draft</option><option value="ready"'+(existing?.status==='ready'?' selected':'')+' >Ready</option></select></label>')+'</details>'+
      '<button class="mmv-primary" type="submit">Preview '+label+'</button></form>'+
      '<section class="fa-preview" aria-label="'+kinds[kind]+' preview"><div class="fa-scene">'+ui.pic(group.treatments.find(t=>t.id===(existing?.visit||idea?.visit))||group)+'</div><div class="fa-preview-copy"><p class="mmv-kicker">'+kinds[kind]+' preview</p><h3 tabindex="-1"></h3><p class="fa-count"></p><ul></ul></div></section></div>'+
      '<footer><button class="mmv-primary" type="button" data-save hidden>Save '+label+'</button><button class="mmv-button" type="button" data-edit hidden>Edit draft</button>'+
      '<button class="mmv-text" type="button" data-act="close">'+e(backLabel)+'</button>'+(id?'<button class="mmv-text" type="button" data-remove>Remove '+label+'</button>':'')+'</footer></div>',true);
    const draft=sheet.querySelector('.fa-draft'), form=draft.querySelector('form'),field=k=>form.elements.namedItem(k);
    const save=draft.querySelector('[data-save]'),edit=draft.querySelector('[data-edit]'),title=draft.querySelector('h3');
    const selection=()=>Array.from(form.querySelectorAll('[name=part]:checked'),input=>({id:input.value,qty:pack?Number(input.closest('.fa-part').querySelector('[type=number]').value):1}));
    function update(){
      const picked=selection();
      const visual=group.treatments.find(t=>t.id===(field('visit')?.value||idea?.visit))||group;
      const cover=draft.querySelector('.fa-scene');
      if(cover.dataset.subject!==visual.id){cover.innerHTML=ui.pic(visual);cover.dataset.subject=visual.id}
      title.textContent=field('name').value.trim()||existing?.label||'Your '+label;
      const price=field('amount').value;
      draft.querySelector('.fa-count').textContent=[field('minutes').value?field('minutes').value+' min':'',price!==''?'$'+price:'',picked.length+' '+(pack?'part':'item')+(picked.length===1?'':'s')].filter(Boolean).join(' · ');
      draft.querySelector('ul').innerHTML=picked.map(({id,qty})=>{const o=options.find(x=>x.id===id);return '<li><strong>'+e(o.name)+(pack?' × '+qty:'')+'</strong><small>'+e(o.detail)+'</small></li>'}).join('');
    }
    const initialParts=JSON.stringify(selection());
    function reviewing(on){
      draft.classList.toggle('is-reviewing',on);edit.hidden=!on;save.hidden=!on;
      (on?title:field('name')).focus();
    }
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
      update();reviewing(true);
    });
    edit.addEventListener('click',()=>reviewing(false));
    const current=()=>host.canWrite() && (!id || JSON.stringify(host.offeringState(id))===JSON.stringify(initialState));
    function finish(message){host.toast(message);host.closeThen(sheet,onSave||(()=>{}));}
    save.addEventListener('click',()=>{
      if(!current()){host.toast('Reopen this offering to use the latest saved plan.');return;}
      const picked=selection(),patch={service,kind,status:field('status')?.value||'draft',minutes:field('minutes').value||null,amount:field('amount').value||null};
      if(id)patch.id=id;else patch.approaches=group.approaches?.chosen||[];
      if(!id||field('name').value!==(initialState.name||''))patch.name=field('name').value.trim()||null;
      if(field('visit'))patch.visit=field('visit').value||null;
      if(JSON.stringify(picked)!==initialParts || !id){
        if(picked.length>(pack?12:24)){host.toast('Choose up to '+(pack?'12 parts.':'24 items.'));return;}
        if(picked.some(p=>options.find(x=>x.id===p.id)?.missing)){host.toast('Deselect the missing items before changing this selection.');return;}
        if(pack)patch.includes=picked.map(p=>({offering:p.id,qty:p.qty}));else patch.uses=picked.map(p=>p.id);
      }
      const before=new Set(host.guide().vision.offerings.map(o=>o.id));
      const after=host.change(p=>idea?
        host.G.acceptSuggestion(p,host.knowledge,idea.id,patch,host.today()):
        host.G.setOffering(p,host.knowledge,patch,host.today())).vision.offerings;
      const key=id||after.find(o=>!before.has(o.id))?.id||(idea && host.menuSuggestions(service).find(i=>i.id===idea.id)?.accepted);
      const saved=key && host.offeringState(key);
      if(!saved){host.toast('This offering could not be saved.');return;}
      save.disabled=true;finish(kinds[kind]+' saved.');
    });
    draft.querySelector('[data-remove]')?.addEventListener('click',()=>host.confirmSheet({title:'Remove this '+label+'?',message:'Any package that includes it will keep a reference for you to review.',acceptLabel:'Remove '+label,cancelLabel:'Keep it'},accepted=>{
      if(!accepted||!current())return;
      host.change(p=>host.G.removeOffering(p,id,host.today()));
      if(!host.offeringState(id))finish(kinds[kind]+' removed.');
    }));
    update();
  }
  root.MMFacialDraft={open,menu,serviceMenu,rows};
})(window);

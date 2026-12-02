/* Offering editor. All plan writes go through the same host as the other Services screens. */
(function(root){
  'use strict';
  const kinds={treatment:'Treatment',enhancement:'Add-on',package:'Package'};
  const caption=(kind,service)=>kind==='treatment' && service==='skin'?'Create a facial service':kind==='enhancement'?'Create an add-on':'Create a '+kinds[kind].toLowerCase();

  function rows(vision,c,withPhotos=false){
    return vision.offerings.map(o=>{
      const parts=o.kind==='package'?o.includes.reduce((n,p)=>n+p.qty,0):0;
      const info=[o.minutes!=null?o.minutes+' min':'',parts?parts+(parts===1?' visit':' visits'):'',o.amount!=null?c.money(o.amount):'',o.status==='ready'?'Ready':'Draft',o.missing?'Review missing items':''].filter(Boolean).join(' · ');
      const group=vision.services.find(s=>s.id===o.service);
      const visual=withPhotos && o.kind==='treatment' && (group?.treatments.find(t=>t.id===o.visit)||group);
      const photo=visual?'<span class="fa-menu-photo" aria-hidden="true">'+c.pic(visual)+'</span>':'';
      return '<button type="button" class="fa-menu-row" data-kind="'+c.e(o.kind)+'" data-v-action="edit-offering" data-v-id="'+c.e(o.id)+'">'+photo+'<span><small>'+kinds[o.kind]+'</small><strong>'+c.e(o.label)+'</strong><span>'+c.e(info)+'</span></span><i aria-hidden="true">›</i></button>';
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
  function menu(vision,c,picks,images={}){
    const services=vision.services.filter(s=>s.inVision || vision.offerings.some(o=>o.service===s.id));
    const serviceRows=services.map(s=>{
      const choices=s.treatments.filter(t=>t.selected).map(t=>t.name);
      const intent={open:'Planned for opening',considering:'Considering',later:'For later'}[s.intent];
      return '<div class="fa-service-summary">'+c.pic(s)+'<div><strong>'+c.e(s.name)+'</strong><small>'+c.e([intent,...choices].filter(Boolean).join(' · '))+'</small></div></div>';
    }).join('');
    let usesIllustration=false;
    function pickList(kind,title){
      const list=picks.filter(p=>p.kind===kind);
      if(!list.length)return '';
      const tiles=list.map(p=>{
        const name=p.name||'Unavailable item',label=pickTitle(p,name);
        const visual={image:p.image||images[p.id]?.find(im=>['product_thumbnail','exact_model_thumbnail','vendor_bundle_art'].includes(im.kind))};
        if(c.visualLabel(visual)==='Illustration only')usesIllustration=true;
        const art=kind==='system'?({hydro:'hydro',led:'led','micro-device':'micro'}[p.need]||'device'):/\b(?:kit|bundle)\b/i.test(name)?'kit':'skincare';
        const brand=p.brandName?'<small class="fa-pick-brand">'+c.e(p.brandName)+'</small>':'';
        return '<li title="'+c.e(name)+'"><span class="fa-pick-thumb" aria-hidden="true">'+c.pic(visual,art)+'</span><span>'+brand+'<strong>'+c.e(label)+'</strong>'+(p.unavailable?'<small>Unavailable</small>':'')+'</span></li>';
      }).join('');
      return '<section class="fa-pick-group"><h3>'+title+' <small>'+list.length+'</small></h3><ul>'+tiles+'</ul></section>';
    }
    return '<div class="mmv-content fa-menu"><header class="mmv-head"><p class="mmv-kicker">Candle 01 · Services</p><h1>My service vision</h1></header>'+
      (serviceRows?'<section class="fa-vision-section"><h2>Selected services</h2>'+serviceRows+'</section>':c.action('Choose my services','define'))+
      '<section class="fa-vision-section fa-saved-picks"><div class="fa-vision-title"><h2><img src="/images/ember/default.svg" alt="" width="27" height="30">My saved picks <small>'+picks.length+'</small></h2><button type="button" class="mmv-text" data-vision-preview>Manage picks</button></div>'+
      (picks.length?pickList('product','Products')+pickList('system','Equipment')+(usesIllustration?'<small class="fa-pick-caption">Includes category illustrations</small>':''):'<p>Products and equipment you save will appear here.</p>')+'</section>'+
      (vision.saved?c.action('Edit my vision','define','',{primary:true}):c.action('Complete my vision','complete','',{primary:true,disabled:!vision.canSave}))+
      (vision.saved?c.action('Service pricing and practice details','review','',{text:true}):c.action('Back to browsing','vision-return','',{text:true}))+'</div>';
  }

  function serviceMenu(vision,c){
    const services=vision.services.filter(s=>s.inVision || vision.offerings.some(o=>o.service===s.id));
    const selector=services.length===1?'<input type="hidden" data-offering-service value="'+c.e(services[0].id)+'">':
      '<label>Build a menu item for<select data-offering-service>'+services.map(s=>'<option value="'+c.e(s.id)+'">'+c.e(s.name)+'</option>').join('')+'</select></label>';
    const createTreatment=services.length===1 && services[0].id==='skin'?'Create a facial service':'Create a treatment';
    const hasParts=vision.offerings.some(o=>o.kind!=='package');
    return '<div class="mmv-content fa-menu"><header class="mmv-head"><h1>My Menu</h1></header>'+
      (vision.offerings.length?'<div class="mj-routes">'+rows(vision,c,true)+'</div>':
        '<section class="fa-menu-intro">'+(services.length?c.pic(services[0]):'')+'<p>Create your first service using the products and equipment in your vision.</p></section>')+
      (services.length?selector+c.action(createTreatment,'new-offering','treatment',{primary:true}):'')+
      (hasParts?c.action('Create an add-on','new-offering','enhancement')+c.action('Create a package','new-offering','package'):'')+
      '<button type="button" class="mmv-text" data-act="vision">View my vision</button></div>';
  }

  function open(host,{service,kind,id,backLabel='Back to menu',onSave}){
    const e=host.esc,vision=host.guide().vision;
    const existing=vision.offerings.find(o=>o.id===id), initialState=id?host.offeringState(id):null;
    if(id && !initialState)return;
    const group=vision.services.find(s=>s.id===service);
    if(!group || !kinds[kind])return;
    const pack=kind==='package',label=kinds[kind].toLowerCase();
    const savedRefs=pack?(existing?.includes||[]):(existing?.uses||[]);
    const refs=new Map(savedRefs.map(r=>[pack?r.offering:r.id,r]));
    const options=pack?vision.offerings.filter(o=>o.kind!=='package').map(o=>({id:o.id,name:o.label,detail:kinds[o.kind]})):
      (vision.collection.byService[service]?.items||[]).filter(o=>!o.unavailable).map(o=>({id:o.id,name:o.name,detail:o.brandName||(o.id.startsWith('my:')?'Your own product':o.kind)}));
    for(const [key,ref] of refs)if(!options.some(o=>o.id===key))options.push({id:key,name:ref.name||key,detail:ref.unavailable?'Unavailable in the library':'Missing from your plan',missing:true});
    const choices=options.map((o,i)=>{
      const ref=refs.get(o.id);
      return '<div class="fa-part"'+(i>=5 && !ref?' hidden':'')+'><label class="fa-choice"><input type="checkbox" name="part" value="'+e(o.id)+'"'+(ref?' checked':'')+'><span><small>'+e(o.detail)+'</small><strong>'+e(o.name)+'</strong></span></label>'+
        (pack?'<label class="fa-qty"'+(ref?'':' hidden')+'>Quantity<input type="number" min="1" max="20" step="1" value="'+(ref?.qty||1)+'"'+(ref?'':' disabled')+'></label>':'')+'</div>';
    }).join('');
    const heading=existing?'Edit '+label:caption(kind,service);
    const sheet=host.openSheet(heading,'<div class="fa-draft"><header><p class="mmv-kicker">'+e(group.name)+'</p><h2>'+heading+'</h2>'+(kind==='enhancement'?'<p>An optional extra a client can book with a treatment.</p>':'')+'</header>'+
      '<div class="fa-layout"><form><label class="fa-field">'+kinds[kind]+' name<input name="name" maxlength="60" placeholder="'+e(existing?.label||(service==='skin' && kind==='treatment'?'e.g. Signature Hydrating Facial':'Give it a name'))+'" value="'+e(initialState?.name||'')+'"'+(id?'':' required')+'></label>'+
      (options.length?'<fieldset><legend>'+ (pack?'Which menu items are in this package?':'Which saved items does this '+(kind==='enhancement'?'add-on':'treatment')+' use?')+'</legend>'+choices+'</fieldset>':'')+
      (options.some((o,i)=>i>=5&&!refs.has(o.id))?'<button type="button" class="mmv-text" data-draft-more>See more</button>':'')+
      '<label class="fa-field">'+(pack?'Package price ($)':'Client price ($)')+'<input name="amount" type="number" min="0" max="10000000" step=".01" value="'+(existing?.amount??'')+'"></label>'+
      '<details class="fa-options"><summary>Timing and menu details</summary><label class="fa-field">Duration (min)<input name="minutes" type="number" min="5" max="600" step="1" value="'+(existing?.minutes??'')+'"></label>'+
      (!pack && group.treatments.length?'<label class="fa-field">Visit type<select name="visit"><option value="">Choose later</option>'+group.treatments.map(t=>'<option value="'+e(t.id)+'"'+(existing?.visit===t.id?' selected':'')+'>'+e(t.name)+'</option>').join('')+'</select></label>':'')+
      '<label class="fa-field">Menu status<select name="status"><option value="draft">Draft</option><option value="ready"'+(existing?.status==='ready'?' selected':'')+'>Ready</option></select></label></details>'+
      '<button class="mmv-primary" type="submit">Preview '+label+'</button></form>'+
      '<section class="fa-preview" aria-label="'+kinds[kind]+' preview">'+(service==='skin'?'<div class="fa-scene"></div>':'')+'<div class="fa-preview-copy"><p class="mmv-kicker">'+kinds[kind]+' preview</p><h3 tabindex="-1"></h3><p class="fa-count"></p><ul></ul></div></section></div>'+
      '<footer><button class="mmv-primary" type="button" data-save hidden>Save '+label+'</button><button class="mmv-button" type="button" data-edit hidden>Edit draft</button>'+
      '<button class="mmv-text" type="button" data-act="close">'+e(backLabel)+'</button>'+(id?'<button class="mmv-text" type="button" data-remove>Remove '+label+'</button>':'')+'</footer></div>',true);
    const draft=sheet.querySelector('.fa-draft'), form=draft.querySelector('form'),field=k=>form.elements.namedItem(k);
    const save=draft.querySelector('[data-save]'),edit=draft.querySelector('[data-edit]'),title=draft.querySelector('h3');
    const selection=()=>Array.from(form.querySelectorAll('[name=part]:checked'),input=>({id:input.value,qty:pack?Number(input.closest('.fa-part').querySelector('[type=number]').value):1}));
    function update(){
      const picked=selection();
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
      const picked=selection(),patch={service,kind,status:field('status').value,minutes:field('minutes').value||null,amount:field('amount').value||null};
      if(id)patch.id=id;else patch.approaches=group.approaches?.chosen||[];
      if(!id||field('name').value!==(initialState.name||''))patch.name=field('name').value.trim()||null;
      if(field('visit'))patch.visit=field('visit').value||null;
      if(JSON.stringify(picked)!==initialParts || !id){
        if(picked.length>(pack?12:24)){host.toast('Choose up to '+(pack?'12 parts.':'24 items.'));return;}
        if(picked.some(p=>options.find(x=>x.id===p.id)?.missing)){host.toast('Deselect the missing items before changing this selection.');return;}
        if(pack)patch.includes=picked.map(p=>({offering:p.id,qty:p.qty}));else patch.uses=picked.map(p=>p.id);
      }
      const before=new Set(host.guide().vision.offerings.map(o=>o.id));
      const after=host.change(p=>host.G.setOffering(p,host.knowledge,patch,host.today())).vision.offerings;
      const key=id||after.find(o=>!before.has(o.id))?.id;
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

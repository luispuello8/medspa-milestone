/* Offering editor. All plan writes go through the same host as the other Services screens. */
(function(root){
  'use strict';
  const kinds={treatment:'Treatment',enhancement:'Enhancement',package:'Package'};
  const caption=(kind,service)=>kind==='treatment' && service==='skin'?'Draft a facial':'Draft '+(kind==='enhancement'?'an enhancement':kind==='package'?'a package':'a treatment');

  function rows(vision,c,withPhotos=false){
    const firstTreatment=vision.offerings.find(o=>o.kind==='treatment');
    return vision.offerings.map(o=>{
      const parts=o.kind==='package'?o.includes.reduce((n,p)=>n+p.qty,0):0;
      const info=[o.minutes!=null?o.minutes+' min':'',parts?parts+(parts===1?' visit':' visits'):'',o.amount!=null?c.money(o.amount):'',o.status==='ready'?'Ready':'Draft',o.missing?'Review missing items':''].filter(Boolean).join(' · ');
      const group=vision.services.find(s=>s.id===o.service);
      const visual=withPhotos && o.kind==='treatment' && (group?.treatments.find(t=>t.id===o.visit)||group);
      const photo=visual?'<span class="fa-menu-photo" aria-hidden="true">'+c.pic(visual)+'</span>':'';
      return '<button type="button" class="fa-menu-row'+(photo && o===firstTreatment?' fa-featured':'')+'" data-kind="'+c.e(o.kind)+'" data-v-action="edit-offering" data-v-id="'+c.e(o.id)+'">'+photo+'<span><small>'+kinds[o.kind]+'</small><strong>'+c.e(o.label)+'</strong><span>'+c.e(info)+'</span></span><i aria-hidden="true">›</i></button>';
    }).join('');
  }
  function menu(vision,c){
    const services=vision.services.filter(s=>s.inVision || vision.offerings.some(o=>o.service===s.id));
    return '<div class="mmv-content fa-menu"><header class="mmv-head"><p class="mmv-kicker">Services · Assemble</p><h1>My service menu</h1></header>'+
      (vision.offerings.length?'<div class="mj-routes">'+rows(vision,c,true)+'</div>':'<p>Build your first treatment from the products and equipment you’ve chosen.</p>')+
      (services.length?'<label>Service<select data-offering-service>'+services.map(s=>'<option value="'+c.e(s.id)+'">'+c.e(s.name)+'</option>').join('')+'</select></label><div class="fa-create">'+
        Object.entries(kinds).map(([key,label])=>c.action('Add '+label.toLowerCase(),'new-offering',key,{disabled:key==='package'&&!vision.offerings.some(o=>o.kind!=='package')})).join('')+'</div>':'')+
      c.action('Review my services','review','',{primary:true})+c.action('Back to preferences','personalize','',{text:true})+'</div>';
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
    const sheet=host.openSheet(heading,'<div class="fa-draft"><header><p class="mmv-kicker">'+e(group.name)+' · Assemble</p><h2>'+heading+'</h2></header>'+
      '<div class="fa-layout"><form><label class="fa-field">'+kinds[kind]+' name<input name="name" maxlength="60" placeholder="'+e(existing?.label||(service==='skin' && kind==='treatment'?'e.g. Signature Hydrating Facial':'Give it a name'))+'" value="'+e(initialState?.name||'')+'"'+(id?'':' required')+'></label>'+
      (options.length?'<fieldset><legend>'+ (pack?'Treatments and enhancements':'Choose products and equipment')+'</legend>'+choices+'</fieldset>':'')+
      (options.some((o,i)=>i>=5&&!refs.has(o.id))?'<button type="button" class="mmv-text" data-draft-more>See more</button>':'')+
      '<details class="fa-options"><summary>Timing and menu details</summary><div class="fa-fields"><label class="fa-field">Duration (min)<input name="minutes" type="number" min="5" max="600" step="1" value="'+(existing?.minutes??'')+'"></label>'+
      '<label class="fa-field">Client price ($)<input name="amount" type="number" min="0" max="10000000" step=".01" value="'+(existing?.amount??'')+'"></label></div>'+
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
  root.MMFacialDraft={open,menu,rows};
})(window);

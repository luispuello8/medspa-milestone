/* Shared presentation helpers. No catalog, business calculations or storage. */
(function(root) {
  'use strict';
  const keys = new Set(['skincare','kit','micro','hydro','led','supply','education','facial','device','consultation','body']);
  const arr = x => Array.isArray(x) ? x : [];
  const ids = x => arr(x).map(r => r.id);
  const toggle = (xs,id) => xs.includes(id) ? xs.filter(x=>x!==id) : [...xs,id];
  const money = n => n == null ? 'To confirm' : new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n).replace(/\.00$/,'');
  function create(host) {
    const e=host.esc;
    const safeImage = im => im && ['own','reviewed'].includes(im.rights) && /^\/images\/[a-zA-Z0-9/_\-.]+$/.test(im.src) && !im.src.includes('..');
    const art = (r,key='skincare') => {const k=keys.has(r?.art)?r.art:keys.has(key)?key:'skincare';return `<svg class="mmv-art" viewBox="0 0 300 220" aria-hidden="true"><use href="/images/candle-01/art.svg#${k}"></use></svg>`;};
    const illustratedKeys = new Set(['skincare','kit','micro','hydro','led','supply','facial','device','education']);
    const skincarePhotos=new Set(['cleanser','exfoliant','mask','serum','moisturiser','spf']);
    function catalogImage(item){
      const allowed=['product_thumbnail','exact_model_thumbnail','vendor_bundle_art'];
      if(safeImage(item.image) && item.image.kind!=='brand_mark')return item.image;
      return host.knowledge?.images?.[item.id]?.find(im=>allowed.includes(im.kind) && safeImage(im));
    }
    function pictureSource(r={},key='skincare'){
      const category = skincarePhotos.has(r.category)?r.category:
        r.kind==='system'?({led:'led',hydro:'hydro','micro-device':'micro'}[r.need]||r.art||'device'):
        ['kit','bundle','sample'].includes(r.productKind || r.category || r.kind)?'kit':keys.has(r.art)?r.art:key;
      return catalogImage(r) || (illustratedKeys.has(category) || skincarePhotos.has(category)
        ? {src:'/images/candle-01/illustrations/'+category+'.webp',alt:''} : null);
    }
    function brandMark(name){
      if(typeof name!=='string' || !name.trim())return '';
      const initials=name.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();
      return `<span class="mmv-monogram" data-brand-name="${e(name)}" aria-hidden="true">${e(initials)}</span>`;
    }
    function pic(r={},key='skincare',brandName=r.brandName){
      // Build 163: a skincare product with no photo of its own is drawn as our own bottle in its line's tones.
      const bottle=!catalogImage(r)&&root.MMBottles?root.MMBottles.svg(r):'';
      if(bottle)return `<span class="mmv-picture is-bottle">${bottle}${brandMark(brandName)}</span>`;
      const image=pictureSource(r,key);
      const photo = image ? `<img class="mmv-real-image" src="${e(image.src)}" alt="${e(image.alt||'')}" loading="lazy" decoding="async">` : '';
      return `<span class="mmv-picture">${art(r,key)}${photo}${brandMark(brandName)}</span>`;
    }
    const visualLabel=(r={})=>{const image=catalogImage(r);return image?(image.label||''):'Illustration only'};
    const mark=(r={})=>`<span class="mmv-mark">${safeImage(r.image)&&r.image.kind==='brand_mark'?`<img src="${e(r.image.src)}" alt="" loading="lazy" decoding="async">`:''}<span>${e(r.name||'')}</span></span>`;
    const shortDate=date=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';
      const shown=host.fmt(date,'short');
      return date.slice(0,4)===host.today().slice(0,4)?shown:shown+', '+date.slice(0,4);
    };
    const staleNote=(stale,date,what='Details')=>stale?note(what+' need checking again'+(shortDate(date)?'. Last checked '+shortDate(date):'')+'.','warning'):'';
    const source=(url,caption='View source',date='')=>typeof url==='string'&&/^https:\/\/[a-zA-Z0-9.-]+(?:[/:?#]|$)/.test(url)?`<a class="mmv-source" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(caption)} ↗</a>${shortDate(date)?`<small class="mmv-date">Checked <time datetime="${e(date)}">${e(shortDate(date))}</time></small>`:''}`:'';
    const action=(label,cmd,id='',opts={})=>`<button type="button" class="${opts.primary?'mmv-primary':opts.text?'mmv-text':'mmv-button'}" data-v-action="${e(cmd)}" data-v-id="${e(id)}"${opts.disabled?' disabled':''}${opts.pressed==null?'':` aria-pressed="${!!opts.pressed}"`}>${e(label)}</button>`;
    const note=(s,tone='')=>`<p class="mmv-note ${tone?'mmv-'+tone:''}">${e(s)}</p>`;
    const systemPrice=(s={})=>{const p=s.price||{};if(p.kind==='quote')return 'Request a quote';if(s.priceSeen===false||p.kind==null)return 'Price not confirmed';if(p.kind==='cash'&&p.upfront!=null)return money(p.upfront)+' listed purchase price';if(p.kind==='lease')return 'Lease terms, not purchase price';if(p.kind==='monthly')return p.monthly!=null?money(p.monthly)+' per month':'Monthly terms to confirm';if(p.kind==='setup')return p.upfront!=null?money(p.upfront)+' setup':'Setup terms to confirm';return 'Confirm commercial terms';};
    /* Her own product (engine 1.7.24): one form everywhere. Only the name is needed. The brand and type she is browsing
       arrive filled in; a type is chosen by its picture, which is the picture her product then carries. */
    const ownTypes=[['cleanser','Cleanser','cleanser'],['enzyme','Enzyme','exfoliant'],['exfoliant','Exfoliant','exfoliant'],['mask','Mask','mask'],['serum','Serum','serum'],['moisturiser','Moisturizer','moisturiser'],['spf','SPF','spf'],['treatment','Treatment','skincare'],['activator','Activator','skincare'],['tool','Tool','supply'],['consumable','Supply','supply'],['kit','Kit','kit']];
    const ownTypeOf=item=>item?.category==='exfoliant'&&arr(item.tags).includes('enzyme')?'enzyme':item?.category||'';
    const ownPrice=item=>item?.price?.kind==='own'&&item.price.amount!=null?money(item.price.amount)+' · your price':'Your product';
    function ownProductForm(o={}){
      const item=o.item||null,types=o.service==='skin'?ownTypes:ownTypes.filter(t=>['tool','consumable','kit'].includes(t[0]));
      const type=item?ownTypeOf(item):types.some(t=>t[0]===o.type)?o.type:'';
      const brands=arr(o.brands),brand=item?item.brand||'':brands.some(b=>b.id===o.brand)?o.brand:'',other=item&&!item.brand?item.brandName||'':'';
      const tiles=types.map(([id,label,picture])=>'<label class="fd-own-type"><input type="radio" name="type" value="'+id+'"'+(id===type?' checked':'')+'><img src="/images/candle-01/illustrations/'+picture+'.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span>'+label+'</span></label>').join('');
      const brandField=brands.length?'<label class="fa-field">Brand<select name="brand"><option value="">No brand</option>'+brands.map(b=>'<option value="'+e(b.id)+'"'+(b.id===brand?' selected':'')+'>'+e(b.name)+'</option>').join('')+'<option value="other"'+(other?' selected':'')+'>Another brand</option></select></label>'+
        '<label class="fa-field" data-own-other'+(other?'':' hidden')+'>Brand name<input name="brandName" maxlength="40" value="'+e(other)+'" placeholder="Type the brand"></label>':
        '<label class="fa-field"><span>Brand <small>optional</small></span><input name="brandName" maxlength="40" value="'+e(other)+'"></label>';
      return '<form class="fd-own-form" data-own-product="'+e(o.service||'')+'"'+(item?' data-own-id="'+e(item.id)+'"':'')+'>'+
        '<label class="fa-field">Product name<input name="productName" maxlength="60" required value="'+e(item?.name||'')+'" placeholder="e.g. Pumpkin enzyme mask"></label>'+brandField+
        '<fieldset class="fd-own-types"><legend>Type <small>pick a picture</small></legend><div>'+tiles+'</div></fieldset>'+
        '<label class="fa-field"><span>Description <small>optional</small></span><textarea name="about" maxlength="160" rows="2" placeholder="What you use it for">'+e(item?.purpose||'')+'</textarea></label>'+
        '<label class="fa-field"><span>What you pay <small>optional</small></span><span class="fd-own-money"><span aria-hidden="true">$</span><input name="amount" inputmode="decimal" autocomplete="off" pattern="[0-9]{1,6}([.][0-9]{1,2})?" title="A number, like 38 or 38.50" value="'+(item?.price?.kind==='own'?e(String(item.price.amount)):'')+'" placeholder="0.00"></span></label>'+
        '<p class="fd-own-note">Only the name is needed. It stays in your plan, and your budget does not change.</p>'+
        '<button class="mmv-primary" type="submit"'+(o.canWrite===false?' disabled':'')+'>'+(item?'Save changes':'Add to collection')+'</button></form>';
    }
    function ownProductValues(form){
      const f=form.elements,type=f.type?.value||'',picked=f.brand?.value||'',brand=picked&&picked!=='other'?picked:'';
      return {name:f.productName.value.trim(),brand,brandName:brand||(f.brand&&picked!=='other')?'':(f.brandName?.value||'').trim(),category:type==='enzyme'?'exfoliant':type,tags:type==='enzyme'?['enzyme']:[],about:f.about.value.trim(),amount:f.amount.value.replace(/[$,\s]/g,'')};
    }
    const offerPrice=(o={})=>o.priceKind==='own'?(o.amount!=null?money(o.amount)+' · your price':'Your product'):o.priceKind==='retail' && o.amount!=null ? money(o.amount)+' retail price. Professional pricing with your account' : o.priceKind==='account'?'Professional login for pricing':o.priceKind==='quote'?'Request a quote':o.amount!=null&&['regular','wholesale'].includes(o.priceKind)?`${money(o.amount)}${o.per==='month'?'/month':o.per==='year'?'/year':''} · ${o.priceKind==='wholesale'?'professional':'regular'} price`:'Price to confirm';
    const wireImages=layer=>layer.addEventListener('error',ev=>{if(ev.target?.tagName==='IMG'&&ev.target.closest('.mmv-picture,.mmv-mark'))ev.target.remove();},true);
    const metric=(value,label)=>'<div class="mj-metric"><strong>'+e(value)+'</strong><span>'+e(label)+'</span></div>';
    const route=(label,cmd,id='',detail='')=>'<button type="button" class="mj-route" data-v-action="'+e(cmd)+'" data-v-id="'+e(id)+'"><span><strong>'+e(label)+'</strong>'+(detail?'<small>'+e(detail)+'</small>':'')+'</span><span aria-hidden="true">›</span></button>';
    const segments=(choices,selected,command)=>'<div class="mj-segments" role="group" aria-label="Review sections">'+choices.map(([id,label])=>action(label,command,id,{pressed:selected===id})).join('')+'</div>';
    /* Build 233 (the founder chose the corner price tag): the price as a tag beside the plus. A price with no number is never
       a zero: the tag says what she does to get one. The full sentence stays in offerPrice() for the details sheet. */
    const priceTag=(o={})=>{
      const per=o.per==='month'?'/mo':o.per==='year'?'/yr':'';
      if(o.priceKind==='own')return o.amount!=null?{big:money(o.amount),small:'your price'}:{big:'Yours',small:'your product'};
      /* Build 236 (the founder: "it should say an est"): a retail price that was read is her estimate, and says so. */
      if(o.amount!=null&&o.priceKind==='retail')return {big:money(o.amount)+' est.',small:'retail price'};
      if(o.amount!=null&&o.priceKind==='wholesale')return {big:money(o.amount)+per,small:'pro price'};
      if(o.amount!=null&&['regular','promo'].includes(o.priceKind))return {big:money(o.amount)+per,small:o.priceKind==='promo'?'promo price':'listed price'};
      if(o.priceKind==='account')return {big:'Pro price',small:'with account',ask:true};
      if(o.priceKind==='quote')return {big:'Quote',small:'needed',ask:true};
      return {big:'Price',small:'to confirm',ask:true};
    };
    /* What a product is for on the skin, in the order the sheet shows them. "general" (any skin) has no label of its own. */
    const focusOrder=['acne','aging','barrier','brightening','hydration'];
    const focusLabel=id=>({acne:'Acne',aging:'Wrinkles',barrier:'Barrier Restore',brightening:'Brightening',hydration:'Hydration'})[id]||'';
    const productTags=item=>[...new Set([item.kind==='system'?item.need:item.category||item.productKind,...arr(item.tags)].filter(t=>typeof t==='string'&&t))];
    function emberButton(label, detail, actionName, celebrate=false) {
      const attrs=actionName?'data-v-action="'+e(actionName)+'"':'data-open-vision';
      return '<button type="button" '+attrs+' class="mm-ember-button'+(celebrate?' mm-ember-bloom':'')+(actionName?'':' mmv-vision-pill')+'"><img src="/images/ember/default.svg" alt="" width="36" height="36"><span class="mm-ember-copy"><strong data-ember-label>'+e(label)+'</strong><small data-ember-detail aria-live="polite" aria-atomic="true">'+e(detail)+'</small></span></button>';
    }
    function menuClose(){
      return '<button type="button" class="md-close" data-act="close" aria-label="Close"><svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16"><path d="m5 5 10 10m0-10L5 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>';
    }
    function buildButton(label,action,disabled=false,hintId=''){
      return '<button type="button" class="mm-menu-forward" data-v-action="'+e(action)+'"'+(disabled?' disabled':'')+(hintId?' aria-describedby="'+e(hintId)+'"':'')+'><img src="/images/ember/default.svg" alt="" width="38" height="38"><span>'+e(label)+'</span></button>';
    }
    function emberSeal(locked,action,label,disabled=false,hintId){
      const shackle=locked?'M8 11 L8 7.8 C8 2.3 16 2.3 16 7.8 L16 11':'M8 11 L8 6.3 C8 1 18.2 1 18.2 5.1 L18.2 6.2';
      const badge='<svg aria-hidden="true" viewBox="0 0 24 24"><path class="vf-shackle" d="'+shackle+'"/><rect x="5.5" y="10" width="13" height="10" rx="2"/><path d="M12 14v2"/></svg>';
      return '<button class="vf-ember" type="button" data-v-action="'+e(action)+'" aria-label="'+e(label)+'" title="'+e(label)+'"'+(disabled?' disabled':'')+(hintId?' aria-describedby="'+e(hintId)+'"':'')+'><img src="/images/ember/default.svg" width="48" height="48" alt=""><span>'+badge+'</span>'+(locked?'<strong class="vf-unlock-caption">Your '+(action==='vision-unlock'?'vision':'menu')+' is locked<small><b>Click</b><i>Tap</i> Ember to edit</small></strong>':'')+'</button>';
    }
    return {menuClose,buildButton,emberSeal,emberButton,metric,route,segments,e,pic,pictureSource,mark,brandMark,source,action,note,visualLabel,systemPrice,offerPrice,priceTag,focusOrder,focusLabel,wireImages,money,shortDate,staleNote,productTags,ownProductForm,ownProductValues,ownPrice};
  }
  /* "Another brand" in her own product's form opens the field to type it. */
  if(root.document)root.document.addEventListener('change',ev=>{
    const select=ev.target;
    if(select?.name!=='brand' || !select.form?.classList.contains('fd-own-form'))return;
    const other=select.form.querySelector('[data-own-other]');
    if(!other)return;
    other.hidden=select.value!=='other';
    if(!other.hidden)other.querySelector('input').focus();
  });
  /* "Another brand" in her own product's form opens the field to type it. */
  if(root.document)root.document.addEventListener('change',ev=>{
    const select=ev.target;
    if(select?.name!=='brand' || !select.form?.classList.contains('fd-own-form'))return;
    const other=select.form.querySelector('[data-own-other]');
    if(!other)return;
    other.hidden=select.value!=='other';
    if(!other.hidden)other.querySelector('input').focus();
  });
  root.MMCompanionUI={create,arr,ids,toggle,money};
})(typeof window !== 'undefined' ? window : globalThis);

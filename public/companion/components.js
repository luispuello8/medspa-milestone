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
    const offerPrice=(o={})=>o.priceKind==='retail' && o.amount!=null ? money(o.amount)+' retail price. Professional pricing with your account' : o.priceKind==='account'?'Professional login for pricing':o.priceKind==='quote'?'Request a quote':o.amount!=null&&['regular','wholesale'].includes(o.priceKind)?`${money(o.amount)}${o.per==='month'?'/month':o.per==='year'?'/year':''} · ${o.priceKind==='wholesale'?'professional':'regular'} price`:'Price to confirm';
    const wireImages=layer=>layer.addEventListener('error',ev=>{if(ev.target?.tagName==='IMG'&&ev.target.closest('.mmv-picture,.mmv-mark'))ev.target.remove();},true);
    const metric=(value,label)=>'<div class="mj-metric"><strong>'+e(value)+'</strong><span>'+e(label)+'</span></div>';
    const route=(label,cmd,id='',detail='')=>'<button type="button" class="mj-route" data-v-action="'+e(cmd)+'" data-v-id="'+e(id)+'"><span><strong>'+e(label)+'</strong>'+(detail?'<small>'+e(detail)+'</small>':'')+'</span><span aria-hidden="true">›</span></button>';
    const segments=(choices,selected,command)=>'<div class="mj-segments" role="group" aria-label="Review sections">'+choices.map(([id,label])=>action(label,command,id,{pressed:selected===id})).join('')+'</div>';
    const productTags=item=>[...new Set([item.kind==='system'?item.need:item.category||item.productKind,...arr(item.tags)].filter(t=>typeof t==='string'&&t))];
    return {metric,route,segments,e,pic,pictureSource,mark,brandMark,source,action,note,visualLabel,systemPrice,offerPrice,wireImages,money,shortDate,staleNote,productTags};
  }
  root.MMCompanionUI={create,arr,ids,toggle,money};
})(typeof window !== 'undefined' ? window : globalThis);

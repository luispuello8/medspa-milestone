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
    const pic=(r={},key='skincare')=>`<span class="mmv-picture">${art(r,key)}${safeImage(r.image)&&r.image.kind!=='brand_mark'?`<img class="mmv-real-image" src="${e(r.image.src)}" alt="${e(r.image.alt||r.name||'')}" loading="lazy" decoding="async">`:''}</span>`;
    const visualLabel=(r={})=>safeImage(r.image)&&r.image.kind!=='brand_mark'?(r.image.label||''):'Representative illustration';
    const mark=(r={})=>`<span class="mmv-mark">${safeImage(r.image)&&r.image.kind==='brand_mark'?`<img src="${e(r.image.src)}" alt="" loading="lazy" decoding="async">`:''}<span>${e(r.name||'')}</span></span>`;
    const source=(url,caption='View source',date='')=>typeof url==='string'&&/^https:\/\/[a-zA-Z0-9.-]+(?:[/:?#]|$)/.test(url)?`<a class="mmv-source" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(caption)} ↗</a>${date?`<small class="mmv-date">Checked ${e(date)}</small>`:''}`:'';
    const action=(label,cmd,id='',opts={})=>`<button type="button" class="${opts.primary?'mmv-primary':opts.text?'mmv-text':'mmv-button'}" data-v-action="${e(cmd)}" data-v-id="${e(id)}"${opts.disabled?' disabled':''}${opts.pressed==null?'':` aria-pressed="${!!opts.pressed}"`}>${e(label)}</button>`;
    const note=(s,tone='')=>`<p class="mmv-note ${tone?'mmv-'+tone:''}">${e(s)}</p>`;
    const systemPrice=(s={})=>{const p=s.price||{};if(p.kind==='quote')return 'Request a quote';if(s.priceSeen===false||p.kind==null)return 'Price not confirmed';if(p.kind==='cash'&&p.upfront!=null)return money(p.upfront)+' listed purchase price';if(p.kind==='lease')return 'Lease terms, not purchase price';if(p.kind==='monthly')return p.monthly!=null?money(p.monthly)+' per month':'Monthly terms to confirm';if(p.kind==='setup')return p.upfront!=null?money(p.upfront)+' setup':'Setup terms to confirm';return 'Confirm commercial terms';};
    const offerPrice=(o={})=>o.priceKind==='account'?'Professional account pricing':o.priceKind==='quote'?'Request a quote':o.amount!=null&&['regular','wholesale'].includes(o.priceKind)?`${money(o.amount)}${o.per==='month'?'/month':o.per==='year'?'/year':''} · ${o.priceKind==='wholesale'?'professional':'regular'} price`:'Price to confirm';
    const wireImages=layer=>layer.addEventListener('error',ev=>{if(ev.target?.tagName==='IMG'&&ev.target.closest('.mmv-picture,.mmv-mark'))ev.target.remove();},true);
    return {e,pic,mark,source,action,note,visualLabel,systemPrice,offerPrice,wireImages,money};
  }
  root.MMCompanionUI={create,arr,ids,toggle,money};
})(typeof window !== 'undefined' ? window : globalThis);

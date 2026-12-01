/* Candle 01: reads only the MMGuide contract; no independent catalog or plan state. */
(function(root){
'use strict';
function create(host,M){
const U=root.MMCompanionUI,{arr,ids}=U,C=U.create(host),{e,pic,mark,source,action,note,money,visualLabel,offerPrice,systemPrice,staleNote}=C;
const title=(k,h,p='')=>`<header class="mmv-head"><p class="mmv-kicker">${e(k)}</p><h1>${e(h)}</h1>${p?`<p>${e(p)}</p>`:''}</header>`;
const foot=(label,cmd,back='',disabled=false)=>`<footer class="mmv-foot">${action(label,cmd,'',{primary:true,disabled})}<div class="mmv-foot-links">${back?action('Back',back,'',{text:true}):''}${action('Save and come back later','pause','',{text:true})}</div></footer>`;
const intentLabel={open:'Opening with',considering:'Considering',later:'For later'};
function intentions(id,val,name){return `<div class="mmv-intents" role="group" aria-label="${e(name||id)} intention">${[['open','Opening with'],['considering','Considering'],['later','For later'],['remove','Not included']].map(([k,l])=>`<button type="button" class="mmv-intent" data-v-action="intent" data-v-id="${e(id+'|'+k)}" aria-pressed="${k===(val||'remove')}">${e(l)}</button>`).join('')}</div>`;}
const localConcept=(key,alt)=>`<div class="mmv-concept">${pic({art:key})}<span>Representative illustration</span></div>`;
const scene=s=>'<span class="mmv-scene">'+pic(s)+'</span>';
const liveStrip=v=>`<details class="mmv-sofar"><summary>Your vision so far <span>View collection</span></summary>${M.items(v).map(x=>`<div class="mmv-mini"><strong>${e(x.name)}</strong><small>${e(arr(x.prefers).join(' · ')||intentLabel[x.intent]||'To explore')}</small></div>`).join('')||'<p class="mmv-muted">Choose services to start your collection.</p>'}</details>`;
function welcome(v){return title('Candle 01 · Your vision','Imagine your opening day.','Which services would you love to welcome someone in for?')+ '<div class="mmv-welcome-art"><img src="/images/medspa-milestone-logo.png" width="313" height="186" alt="Medspa Milestone"><img src="/images/ember/welcome-staircase.webp" width="750" height="575" alt=""></div>' +`<div class="mmv-paths"><button data-v-action="know" class="mmv-path"><span>✧</span><strong>I know what I want to offer</strong><small>Define your services and make them your own.</small></button><button data-v-action="discover" class="mmv-path"><span>◎</span><strong>Help me discover my options</strong><small>Explore inspiration and customize a starting point.</small></button></div>`+root.MMEmber.nudge(host,'welcome','Your progress saves as you go. Nothing is purchased in this milestone.');}
function kits(v){return title('Imagine · 1 of 3','Find a vision that feels like you.','Choose an editable starting point. It does not determine your professional eligibility.')+`<div class="mmv-grid">${arr(v.kits).map(k=>`<article class="mmv-card">${pic(k,'facial')}<div class="mmv-card-copy"><h3>${e(k.name)}</h3><p>${e(k.blurb)}</p><p class="mmv-muted">${e(k.note||'')}</p>${arr(k.unresearched).length?note('Some of these services still need research.'):''}${action(k.applied?'Applied · Customize':'Explore this vision','kit',k.id,{primary:!k.applied})}</div></article>`).join('')}</div>`+foot('Choose my own services','define','welcome');}
function define(v){
 const cards=v.services.map(s=>`<article class="mmv-card mmv-service-choice ${s.inVision?'is-selected':''}">
  <button type="button" class="mmv-service-card" data-v-action="toggle-service" data-v-id="${e(s.id)}" aria-label="${e(s.name)}" title="${e(intentLabel[s.intent]||s.name)}" aria-pressed="${!!s.inVision}">
   ${scene(s)}<span class="mmv-check" aria-hidden="true">${s.inVision?'✓':'+'}</span><strong>${e(s.name)}</strong>
  </button>
  <button type="button" class="mmv-customize" data-v-action="service" data-v-id="${e(s.id)}" aria-label="Customize ${e(s.name)}">Customize ›</button>
 </article>`).join('');
 return title('Imagine · 1 of 3','What would you love to offer?')+`<div class="mmv-grid mmv-service-grid">${cards}</div>`+
  foot('Personalize my services','personalize','welcome',!v.canSave);
}
function scopeGuidance(s) {
 if(s.confirmation==='outside')return root.MMVisionMoney.note('caution','You recorded that this service is outside your current scope. Confirm eligibility before offering it.');
 if(s.confirmation==='needed')return root.MMVisionMoney.note('caution','Confirm the requirements for your license before offering this service. You can keep it in your vision.');
 return '';
}
function service(v,id){const s=arr(v.services).find(x=>x.id===id);if(!s)return define(v);const t=M.targets(v).find(x=>x.service===id);return title('Imagine · 1 of 3',s.name,'Choose what you intend to offer at opening and what can wait.')+`<div class="mmv-concept">${scene(s)}<span>${e(visualLabel(s))}</span></div><section class="mmv-card mmv-block"><div class="mmv-row mmv-intent-row"><div><h3>${arr(s.treatments).length?'Category default':'Your intention'}</h3><p class="mmv-muted">${arr(s.treatments).length?'Individual treatment choices can differ.':'Choose the timing for this service.'}</p></div>${intentions(s.id,s.defaultIntent||s.intent,s.name)}</div>${s.fromAssessment&&!s.chosen?note('Suggested from your assessment. You can keep or change it.'):''}${arr(s.treatments).map(t=>`<div class="mmv-row mmv-intent-row"><div class="mmv-treatment-heading">${pic(t)}<div><strong>${e(t.name)}</strong>${t.note?`<small>${e(t.note)}</small>`:''}</div></div>${intentions(t.id,t.selected?t.intent:'',t.name)}</div>`).join('')}</section>${s.intent==='considering'?note('Exploring this service does not add its purchases to your opening budget.'):s.intent==='later'?note('Saved for future growth. Existing purchase commitments still stand.'):''}<section class="mmv-card mmv-block"><h2>What this involves</h2><p class="mmv-muted">${e(s.needs||'Requirements and purchasing details still need research.')}</p>${scopeGuidance(s)}${!s.researched?note('Opening costs are not researched yet. This is not a zero-cost service. Save your idea and verify equipment, scope and pricing before committing.','warning'):s.confirmation==='reported'?note('Review suitable options and confirm the requirements for your license before committing.') : ''}</section>${t?action(s.researched?'Explore products and equipment':'Save or explore your own preference','target',t.id,{primary:true}):''}`+foot('Back to my collection','define');}
function purchaseContext(v,x,g) {
 const shop=host.guide().shop;
 const n=shop.planning?.find(q=>q.id===x.planId) || shop.needs.find(q=>q.id===g?.need);
 if(!n)return '';
 return '<details class="mmv-card mmv-block"><summary>Equipment and costs</summary>'+
   (n.plan?note(n.why):'')+(n.quoteExpired?note('Your supplier quote has expired.','warning'):'')+
   (n.buy?.estimate!=null?'<p>Your estimate · '+money(n.buy.estimate)+'</p>':'')+
   action(n.plan?'Plan my equipment':'Record an estimate or quote','plan-cost',n.id)+
   (!n.plan?action('Compare purchase options','view-need',n.id):'')+'</details>';
}
function supply(o){return `<div class="mmv-supply">${pic(o,'supply')}<div><small>${e(visualLabel(o))}</small><strong>${e(o.name)}</strong><p>${e(o.package||o.note||'')}</p>${o.perVisit?'<small>Per visit, as recorded by the manufacturer</small>':'<small>Replacement or accessory, not a per-visit cost</small>'}${arr(o.packs).map(p=>`<small>${e(p.name)}${p.count?' · '+e(p.count)+' units':''}</small>`).join('')}${o.amount!=null&&o.priceKind==='regular'?`<small>${money(o.amount)} listed price</small>`:'<small>Cost to confirm</small>'}${staleNote(o.stale,o.checkedOn,'Supply details')}${source(o.source,'Supply details',o.checkedOn)}</div></div>`}
function offerDetails(o) {
 return '<div class="vm-card"><p class="mmv-kicker">'+e(o.kind||'Product')+'</p><h2>'+e(o.name)+'</h2>'+pic(o)+
   '<small>'+e(visualLabel(o))+'</small><p>'+e(offerPrice(o))+'</p>'+(o.package?'<p>'+e(o.package)+'</p>':'')+
   (o.pack?'<p>'+e(o.pack.count)+' '+e(o.pack.unit)+' per package</p>':'')+
   (o.vendorYield!=null?'<p>Manufacturer’s estimated yield · '+e(o.vendorYield)+' treatments</p>':'')+
   (arr(o.includes).length?'<p>Included · '+e(o.includes.join(', '))+'</p>':'')+
   (o.note?'<p>'+e(o.note)+'</p>':'')+(o.soldOut?note('Sold out when checked. Confirm availability.','warning'):'')+
   staleNote(o.stale,o.checkedOn,'Product details')+source(o.source,'Official product page',o.checkedOn)+
   '<button class="mmv-button" type="button" data-act="close">Back to collection</button></div>';
}
function product(o,p) {
 return '<article class="mmv-product">'+pic(o)+'<div><small>'+e(visualLabel(o))+'</small><h3>'+e(o.name)+'</h3><strong class="mmv-price-label">'+e(offerPrice(o))+'</strong>'+
   staleNote(o.stale,o.checkedOn,'Product details')+action('Product details','offer-detail',o.id,{text:true})+
   action(p.offers.includes(o.id)?'✓ Saved to vision':'+ Save to vision','offer',o.id,{pressed:p.offers.includes(o.id)})+'</div></article>';
}
function categoryPicture(record, treatment) {
 const specialized = ['micro','hydro','led'].includes(treatment.art);
 return pic(record.art === 'device' && specialized ? {...record,art:treatment.art} : record);
}
function system(o,p,g,x,brand,guide){
 const vm=root.MMVisionMoney, fit=host.fit(g.need,o.id), selected=p.systems.includes(o.id);
 const need=guide.shop.needs.find(n=>n.id===g.need);
 const budgetMissing=guide.money.capital==null;
 const estimate=need?.cost?.kind==='estimate'?need.cost.value:null;
 const tag=fit?vm.fitLabel(fit):'';
 const impact=tag?'<button class="mmv-impact" data-v-action="model-impact" data-v-id="'+e(o.id)+'">'+tag+' <span aria-hidden="true">›</span></button>':'';
 const byQuote=o.price?.kind==='quote';
 const inlineEstimate=selected && fit?.reason==='quote' && need && !need.committed &&
   !need.fromAnswers && !p.owned && need.buy?.quote==null && need.buy?.paid==null && estimate==null;
 const edit=selected&&need&&!impact?action(estimate!=null?'Edit estimate or add supplier quote':inlineEstimate?'I have a supplier quote':'Estimate or quote for '+need.title,'plan-cost',need.id):'';
 let question='';
 if(selected && byQuote){
  if(need?.buy?.quote!=null){
   question=vm.note('attention',e(need.title)+(need.quoteExpired?' has an expired quote. Ask for a current amount.':' has a recorded supplier quote.'));
  }else if(estimate!=null){
   question=vm.note('attention',e(need.title)+' · Your estimate is '+money(estimate)+'.');
  }else{
   question=vm.note('attention','Ask '+e(brand.name)+' for this model’s price.');
  }
  question+=source(brand.source,'Visit '+brand.name);
 }
 const field=inlineEstimate?'<details class="mmv-evidence"><summary>Add my estimate</summary><form class="mmv-card-estimate" data-need="'+e(need.id)+'"><label>Your estimate for '+e(need.title)+' ($)<input type="number" name="estimate" inputmode="decimal" step=".01" min="0" max="10000000" required></label><button class="mmv-button" type="submit">Preview estimate</button></form></details>':'';
 const kept=selected&&fit?.reason==='over'?vm.note('thoughtful','Saved in your vision. You can review the budget impact anytime.'):'';
 return `<article class="mmv-product"><div>${categoryPicture(o,x)}<small>${e(visualLabel(o))}</small></div><div><small>${e(brand.name)}</small><h3>${e(o.name)}</h3>${byQuote&&fit?.reason==='quote'?'':'<strong class="mmv-price-label">'+e(systemPrice(o))+'</strong>'}${action(selected?'✓ My choice':'I’m interested','system',o.id,{pressed:selected,disabled:p.owned&&!selected})}${impact}${!fit&&!budgetMissing?'<small>Budget impact is pending for this treatment.</small>':''}${selected&&estimate!=null&&(!byQuote||need.buy?.quote!=null)?'<p>Your estimate for '+e(need.title)+' · '+money(estimate)+'</p>':''}${question}${field}${kept}${edit}<details class="mmv-evidence"><summary>Model details</summary>${staleNote(brand.stale,brand.checkedOn,'Brand details')}${staleNote(o.price?.stale,o.price?.checkedOn||o.checkedOn,'Price details')}${o.verifyFirst?'<p>'+e(o.verifyFirst)+'</p>':''}${source(o.source,'Model source',o.checkedOn)}${arr(o.supplies).length?arr(o.supplies).map(supply).join(''):note('Model-specific supply research is not yet available.')}</details></div></article>`;
}
function treatmentPicker(targets,x,g,p){
 const chosen=[];
 const add=(items,kind)=>arr(items).forEach(item=>chosen.push({id:item.id,name:item.name,kind}));
 if(g?.kind!=='device')add(x.picks?.brands,'brand');
 add(x.picks?.systems,'system');
 add(x.picks?.offers,'offer');
 if(p.other)chosen.push({name:p.other});
 const preview=chosen.slice(0,2).map(item=>item.name).join(', ')+(chosen.length>2?' +'+(chosen.length-2):'');
 const list=chosen.map(item=>{
  const removable=item.kind && !(item.kind==='system' && p.owned);
  return '<li><span>'+e(item.name)+'</span>'+(removable?
   '<button type="button" data-v-action="unpick-'+e(item.kind)+'" data-v-id="'+e(item.id)+'" aria-label="Remove '+e(item.name)+'">Remove</button>':'')+'</li>';
 }).join('');
 return '<div class="mmv-picker"><label>Treatment<select aria-label="Treatment" data-v-field="target">'+
  targets.map(t=>'<option value="'+e(t.id)+'"'+(t.id===x.id?' selected':'')+'>'+e(t.name)+'</option>').join('')+
  '</select></label>'+(chosen.length?'<details class="mmv-chosen"><summary><strong>Selected</strong> '+e(preview)+'</summary><ul>'+list+'</ul></details>':'')+'</div>';
}
function personalize(v,id){
const ts=M.targets(v),x=ts.find(i=>i.id===id)||ts[0];if(!x)return title('Personalize · 2 of 3','Your preferences can wait.','You can revisit your future services anytime.')+foot('Reveal my vision','review','define');
const g=M.group(v,x),p=M.preference(v,x),others=ts.filter(t=>t.id!==x.id&&g&&M.group(v,t)?.key===g.key&&g.kind==='skincare'&&M.preference(v,t).brands.length);
const brands=arr(g?.brands).slice().sort((a,b)=>Number(arr(b.forTreatments).includes(x.name))-Number(arr(a.forTreatments).includes(x.name)));
function website(b) {
  try {
    const site = new URL(b.source);
    return source(b.source, 'Visit '+site.hostname.replace(/^www\./,''), b.checkedOn);
  } catch { return ''; }
}
const device=g?.kind==='device', guide=host.guide();
const models=device?brands.flatMap(b=>arr(b.systems).map(o=>system(o,p,g,x,b,guide))):[];
const brandCard=b=>{
 const selected=p.brands.includes(b.id);
 const browse=selected && arr(b.offers).length ? action('View products','brand-products',b.id,{text:true}):'';
 return `<article class="mmv-brand ${selected?'is-selected':''}">
  <button type="button" class="mmv-brand-toggle" data-v-action="brand" data-v-id="${e(b.id)}" aria-pressed="${selected}" aria-label="${e(b.name)}">
   <span class="mmv-brand-art">${categoryPicture(b,x)}<small>${e(visualLabel(b))}</small></span>
   <span class="mmv-check" aria-hidden="true">${selected?'✓':'+'}</span>${mark(b)}
  </button><div class="mmv-card-copy">${browse}${website(b)}
   ${b.account?'<details class="mmv-evidence"><summary>Account details</summary><p>'+e(b.account)+'</p></details>':''}${staleNote(b.stale,b.checkedOn,'Brand details')}</div></article>`;
};
const layout=host.recall('candle01:list')?'as-list':'';
const grid=rows=>'<div class="mmv-rail '+layout+'">'+rows.map(brandCard).join('')+'</div>';
const brandList=grid(brands.slice(0,4))+(brands.length>4?
 '<details class="mmv-extra-brands"><summary>More brands ('+e(brands.length-4)+')</summary>'+grid(brands.slice(4))+'</details>':'');
return title('Personalize · 2 of 3','Make it your own.')+treatmentPicker(ts,x,g,p)+
(g?.committed||arr(g?.conflicts).length?`<section class="mmv-card mmv-block mmv-order-context"><h3>Your existing commitments</h3>${g.committed?note((g.committed.name||g.committed.product||'A purchase')+' is already recorded in your plan. Your preferences do not cancel it.'):''}${arr(g.conflicts).map(c=>note(c.text,'warning')).join('')}</section>`:'')+
(models.length?'<section class="mmv-options"><h2>Choose a device</h2>'+
 (guide.money.capital==null?action('Add your budget to see how this fits','vision-budget',''):'')+
 '<p class="mmv-disclosure">Independent guide. We don’t resell these brands or have an affiliation with them.</p>'+
 '<div class="mmv-product-rail as-list">'+models.join('')+'</div></section>':'')+
(device&&models.length?'':brands.length?`<div class="mmv-sectionhead"><h2>${g.kind==='device'?'Explore manufacturers':'Explore brands'}</h2>${action(host.recall('candle01:list')?'Card view':'List view','layout','',{pressed:!!host.recall('candle01:list')})}</div><p class="mmv-disclosure">Independent guide. We don’t resell these brands or have an affiliation with them.</p>${brandList}`:note('Specific brand and system research is not available yet. Add your own preference or decide later.'))+
preferenceOptions(x,p,g,others)+
(brands.some(b=>arr(b.systems).some(o=>p.systems.includes(o.id))) && guide.shop.needs.some(n=>n.id===g?.need)?'':purchaseContext(v,x,g))+
foot(ts[ts.length-1].id===x.id?'Reveal my vision':'Explore next service','pref-next','pref-back');
}
function preferenceOptions(x,p,g,others){
 const custom=`<label>Another brand, product or system<input type="text" maxlength="60" data-v-field="other" data-v-id="${e(x.id)}" value="${e(p.other)}" placeholder="Enter your preference"></label>`;
 const later=action(p.later?'✓ Compare later':'Compare later','later','',{pressed:p.later});
 const owned=g?.kind==='device'?action(p.owned?'✓ I own this system':'I own this system','owned','',{pressed:p.owned,disabled:!p.owned&&p.systems.length!==1&&!p.other.trim()}):'';
 const share=others.map(t=>action('Use brands from '+t.name,'reuse',t.id)).join('')+
  (x.picks?.own && g?.kind==='skincare'?action('Use shared preferences','inherit','',{text:true}):'');
 const summary=p.other?'Your preference · '+p.other:p.owned?'You own this system':p.later?'Saved to compare later':'More options';
 return '<details class="mmv-card mmv-evidence mmv-more"><summary>'+e(summary)+'</summary><div class="mmv-block">'+custom+later+owned+share+'</div></details>';
}
function brandProducts(v,id,brandId){
 const x=M.find(v,id),g=x && M.group(v,x),brand=g?.brands.find(b=>b.id===brandId);
 if(!brand || !x)return personalize(v,id);
 const p=M.preference(v,x);
 return action('‹ Back to brands','back-to-brands',x.id,{text:true})+
  title(x.name,brand.name)+treatmentPicker(M.targets(v),x,g,p)+
  '<div class="mmv-package-list">'+arr(brand.offers).map(o=>product(o,p)).join('')+'</div>'+
  '<footer class="mmv-foot">'+action('Done','back-to-brands',x.id,{primary:true})+'</footer>';
}
function examples(x){
// A kind of visit with a range stays a card. Single observations are one list, by visit length (engine `browse`): never a range of their own.
const b=x.browse&&arr(x.browse.buckets).length?x.browse:null;
const row=r=>`<div class="mmv-source-row"><div><strong>${e(r.label)}</strong><small>${e(r.where)}${r.minutes?' · '+e(r.minutes)+' min':''}</small>${r.note?`<small>${e(r.note)}</small>`:''}${source(r.source,'View public menu',r.checkedOn)}</div><b>${money(r.amount)}</b></div>`;
const singles=b?`<details class="mmv-example mmv-evidence mmv-singles"${arr(x.examples).some(g=>g.evidence!=='thin')?'':' open'}><summary>Individual menu examples (${e(b.count)})</summary>${arr(b.buckets).map(k=>`<p class="mmv-kicker">${e(k.title)}</p>${arr(k.items).map(row).join('')}`).join('')}</details>`:'';
return `<div class="mmv-examples"><p class="mmv-kicker">What other practices charge</p><p class="mmv-examples-intro">Explore prices from real practice menus. Compare the treatment, visit length and what is included before setting your own price.</p>`+arr(x.examples).map((g,i)=>b&&g.evidence==='thin'?'':`<div class="mmv-example"><p class="mmv-kicker">${e(g.basis)}</p><strong>${g.low!=null&&g.high!=null?`${money(g.low)} to ${money(g.high)}`:'Published examples'}</strong><p>${e(g.count)} ${g.count===1?'practice':'practices'} in ${e(g.states)} ${g.states===1?'state':'states'}</p>${g.suggested!=null?action('Use '+money(g.suggested)+' as my starting price','suggest',x.id+'|'+i):''}<details class="mmv-evidence"><summary>View public menus</summary>${arr(g.items).map(r=>`<div class="mmv-source-row"><div><strong>${e(r.where)}</strong><small>${e(r.label)}${r.minutes?' · '+e(r.minutes)+' min':''}</small>${r.note?`<small>${e(r.note)}</small>`:''}${source(r.source,'View public menu',r.checkedOn)}</div><b>${money(r.amount)}</b></div>`).join('')}</details></div>`).join('')+singles+`<p class="mmv-examples-foot">Prices can change. These examples are not a recommended price.</p></div>`;}
function serviceMenu(v){
 const rows=arr(v.pricing?.items);
 return title('Your saved vision','My services & pricing')+
  (rows.length?'<div class="mmv-price-list">'+rows.map(r=>
   '<button type="button" data-v-action="price-service" data-v-id="'+e(r.key)+'"><strong>'+e(r.name)+'</strong><span>'+
   (r.amount==null?'Set price':money(r.amount))+' ›</span></button>').join('')+'</div>':
   note('Services you plan to open with will appear here.'))+
  action('View my vision','review','',{text:true});
}
function value(v,id){
 const r=arr(v.pricing?.items).find(row=>row.key===id);
 if(!r)return serviceMenu(v);
 const x=M.find(v,id)||r;
 return action('‹ Back to services','prices','',{text:true})+title('Service pricing',r.name)+
  `<section class="mmv-card mmv-block"><div class="mmv-fields"><label>Proposed price ($)<input type="number" inputmode="decimal" min="0" max="1000000" step="0.01" data-v-field="amount" data-v-id="${e(id)}" value="${e(r.amount??'')}" placeholder="Undecided"></label><label>Visit minutes (optional)<input type="number" inputmode="numeric" min="5" max="600" step="1" data-v-field="minutes" data-v-id="${e(id)}" value="${e(r.minutes??'')}" placeholder="Optional"></label></div></section>`+
  (arr(x.examples).length?'<details class="mmv-sofar"><summary>Compare published menus</summary>'+examples(x)+'</details>':'')+
  action('Done','prices','',{primary:true});
}
function review(v){
const all=M.items(v),imp=v.implications||{};
const section=(k,h)=>{const rows=all.filter(x=>x.intent===k);return rows.length?`<section class="mmv-menu-section"><p class="mmv-kicker">${e(intentLabel[k])}</p><h2>${e(h)}</h2>${rows.map(x=>{const p=x.picks||{};return `<article class="mmv-menu-row">${pic(x)}<div><div class="mmv-menu-line"><h3>${e(x.name)}</h3><span>${x.price?.amount!=null?money(x.price.amount):k==='open'?'To be priced':''}</span></div>${x.price?.minutes?`<small>${e(x.price.minutes)} min</small>`:''}<div class="mmv-mark-row">${arr(p.brands).map(mark).join('')}${arr(p.systems).map(mark).join('')}</div>${arr(p.offers).map(o=>`<small>${e(o.name)}</small>`).join('')}${x.category!==x.name?`<small>${e(x.category)}</small>`:''}${p.other?`<small>Your preference: ${e(p.other)}</small>`:''}${p.later?'<small>Explore options later</small>':''}${M.preference(v,x).owned?'<small>Already yours</small>':''}${k!=='later'?action('Edit '+x.name,'target',x.id,{text:true}):''}</div></article>`}).join('')}</section>`:''};
return title(v.saved?'My Vision':'Reveal · 3 of 3','Look what you’re creating.','Your opening menu and the ideas you’re keeping for later.')+`<div class="mmv-menu"><div class="mmv-menu-cover">${scene(v.services.find(s=>s.inVision)||{id:'skin'})}<div class="mmv-menu-cover-copy"><p>A DREAM TAKING SHAPE</p><h2>${e(host.guide().practiceName||'Your future practice.')}</h2><span>Personalized service collection</span></div></div><div class="mmv-menu-body"><p class="mmv-kicker">Planning preview · ${e(v.pricing?.set??0)} of ${e(v.pricing?.of??0)} opening prices set</p>${section('open','Your opening collection')}${section('considering','Explore what’s possible')}${section('later','Your future chapter')}<p class="mmv-menu-end"><img class="ember-avatar" src="/images/ember/celebration.svg" alt="Ember celebrating"><br>Imagined today. Refined as you grow.</p></div></div>`+
`<section class="mmv-card mmv-block mmv-name"><h2>Your working name</h2><label>Working practice name (optional)<input type="text" maxlength="60" autocomplete="organization" data-v-field="practice" data-v-id="practice_name" value="${e(host.guide().practiceName||'')}" placeholder="I haven’t decided yet"></label>${note('A name to plan with. It does not check that the name is available and it registers nothing. Change it whenever you like.')}</section>`+
`<section class="mmv-card mmv-block"><h2>What follows from your vision</h2>${[['Equipment to explore',imp.equipment],['Already yours',imp.alreadyHave],['Can wait',imp.waiting],['Research still needed',imp.unresearched],['Requirements to confirm',imp.needsConfirmation]].filter(a=>arr(a[1]).length).map(([h,a])=>`<div class="mmv-summary"><strong>${e(h)}</strong><p>${e(a.join(', '))}</p></div>`).join('')}${arr(host.guide().comply).filter(c=>c.scope&&(c.expired||c.status==='todo')).map(c=>note(c.title+' · '+c.note,'warning')).join('')}${note('A starting vision is not permission to offer services or confirmation of readiness. Nothing is purchased here.')}</section><div class="mmv-edits">${action('Edit services','define')}${action('Edit preferences','personalize')}${v.saved?action('My services & pricing','prices'):''}</div>`+foot(v.saved?'Done reviewing':'Complete my vision & light my candle',v.saved?'close':'complete','personalize',!v.canSave&&!v.saved);}
function celebrate(){
 const summary=host.transition('vision'), guide=host.guide();
 const {opening,treatments}=summary.accomplished;
 const names=treatments.length?treatments.map(t=>t.name):opening;
 const selected=new Intl.ListFormat('en-US').format(names);
 const nextArea=guide.areas.find(area=>area.id===summary.next?.area);
 const proceed=nextArea?action('Continue to '+nextArea.name,'next-milestone','',{primary:true}):
   action('Continue my journey','road','',{primary:true});
 return root.MMCandleCeremony.render(host,{
  litId:'menu',
  kicker:'Candle 01 complete',
  heading:'Your dream has a direction.',
  description:selected?'Saved in your opening vision: '+selected+'.':'Your opening vision is saved.',
  road:host.logic?.road(guide),
  guided:true,
  guidance:root.MMEmber.transition(host,summary,guide),
  actions:proceed+action('View my vision','review','',{text:true})
 });
}
function render(stage,v,id,brandId){if(stage==='celebrate')return celebrate();const pages={welcome:()=>welcome(v),kits:()=>kits(v),define:()=>define(v),service:()=>service(v,id),personalize:()=>personalize(v,id),products:()=>brandProducts(v,id,brandId),prices:()=>serviceMenu(v),value:()=>value(v,id),review:()=>review(v),celebrate};return `<div class="mmv-content">${(pages[stage]||pages.welcome)()}</div>`}
return {render,offerDetails,components:C};
}
root.MMCandle01Views={create};
})(typeof window !== 'undefined' ? window : globalThis);

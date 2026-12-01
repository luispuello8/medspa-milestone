/* Candle 01: reads only the MMGuide contract; no independent catalog or plan state. */
(function(root){
'use strict';
function create(host,M){
const U=root.MMCompanionUI,{arr,ids}=U,C=U.create(host),{e,pic,mark,source,action,note,money,visualLabel,offerPrice,systemPrice,staleNote}=C;
const title=(k,h,p='')=>`<header class="mmv-head"><p class="mmv-kicker">${e(k)}</p><h1>${e(h)}</h1>${p?`<p>${e(p)}</p>`:''}</header>`;
const foot=(label,cmd,back='',disabled=false)=>`<footer class="mmv-foot mmv-nav">${back?'<button class="mmv-nav-back" type="button" data-v-action="'+e(back)+'" aria-label="Back">‹</button>':''}${action(label,cmd,'',{primary:true,disabled})}</footer>`;
const intentLabel={open:'Opening with',considering:'Considering',later:'For later'};
function intentions(id,val,name){return `<div class="mmv-intents" role="group" aria-label="${e(name||id)} intention">${[['open','Opening with'],['considering','Considering'],['later','For later'],['remove','Not included']].map(([k,l])=>`<button type="button" class="mmv-intent" data-v-action="intent" data-v-id="${e(id+'|'+k)}" aria-pressed="${k===(val||'remove')}">${e(l)}</button>`).join('')}</div>`;}
const localConcept=(key,alt)=>`<div class="mmv-concept">${pic({art:key})}<span>Representative illustration</span></div>`;
const scene=s=>'<span class="mmv-scene">'+pic(s)+'</span>';
function visionSnapshot(v){
 const sections=Object.entries(intentLabel).map(([key,label])=>{
  const rows=M.items(v).filter(item=>item.intent===key).map(item=>'<li><strong>'+e(item.name)+'</strong>'+
   (arr(item.prefers).length?'<small>'+e(item.prefers.join(' · '))+'</small>':'')+
   (item.price?.amount!=null?'<small>'+money(item.price.amount)+'</small>':'')+'</li>').join('');
  return rows?'<section><h3>'+e(label)+'</h3><ul>'+rows+'</ul></section>':'';
 }).join('');
 return '<div class="vm-card mmv-snapshot"><h2>Your vision so far</h2>'+(sections||'<p>Your selected services will appear here.</p>')+
  '<button class="mmv-button" data-act="close">Back to where I was</button></div>';
}
function welcome(v){return title('Candle 01 · Your vision','Imagine your opening day.','Which services would you love to welcome someone in for?')+ '<div class="mmv-welcome-art"><img src="/images/medspa-milestone-logo.png" width="313" height="186" alt="Medspa Milestone"><img src="/images/ember/welcome-staircase.webp" width="750" height="575" alt=""></div>' +`<div class="mmv-paths"><button data-v-action="know" class="mmv-path"><span>✧</span><strong>I know what I want to offer</strong><small>Define your services and make them your own.</small></button><button data-v-action="discover" class="mmv-path"><span>◎</span><strong>Help me discover my options</strong><small>Explore inspiration and customize a starting point.</small></button></div>`+root.MMEmber.nudge(host,'welcome','Your progress saves as you go. Nothing is purchased in this milestone.');}
const kitVisuals={
 'kit:essential':['Facial studio','signature-facial'],
 'kit:advanced':['Facials + device treatments','hydrodermabrasion'],
 'kit:medical':['Injectables','neurotoxin-services'],
 'kit:boutique':['Facials now, injectables later','hydrating-facial']
};
function kitArt(k){
 const image=kitVisuals[k.id]?.[1];
 return pic(image?{...k,image:{src:'/images/industry/treatments/'+image+'.webp',rights:'own',alt:''}}:k,'facial');
}
function kitContents(v,k,intent,ids){
 const entries=[];
 for(const service of v.services){
  const treatments=service.treatments.filter(t=>arr(ids).includes(t.id));
  if(treatments.length)entries.push(...treatments.map(t=>t.name));
  else if(k.services[service.id]===intent)entries.push(service.name);
 }
 return entries.join(' · ');
}
function kits(v){
 const choices=arr(v.kits);
 return title('Imagine · 1 of 3','Pick a starting menu.','Preview a menu to see what it includes.')+
 '<section class="mmv-kits"><h2>'+choices.length+' sample menus</h2>'+choices.map(k=>
  '<button type="button" class="mmv-kit-row" data-v-action="preview-kit" data-v-id="'+e(k.id)+'">'+kitArt(k)+
  '<strong>'+e(kitVisuals[k.id]?.[0]||k.name)+'</strong><span>'+ (k.applied?'Applied ✓':'Preview ›')+'</span></button>').join('')+'</section>'+foot('Choose my own services','define','welcome');
}
function kitPreview(v,id){
 const k=arr(v.kits).find(row=>row.id===id);
 if(!k)return kits(v);
 const groups=[['Open with',kitContents(v,k,'open',k.treatments)],['Explore',kitContents(v,k,'considering',k.explore)],['Later',kitContents(v,k,'later',k.later)]];
 return title('Sample menu',kitVisuals[k.id]?.[0]||k.name)+
  '<div class="mmv-kit-preview">'+kitArt(k)+'<dl>'+groups.filter(row=>row[1]).map(([label,items])=>'<div><dt>'+e(label)+'</dt><dd>'+e(items)+'</dd></div>').join('')+'</dl></div>'+
  '<p class="mmv-muted">This template adds services to your vision. You choose equipment and check its budget impact separately.</p>'+
  foot(k.applied?'Continue with this menu':'Use this menu',k.applied?'define':'apply-kit','kits');
}
function define(v){
 const cards=v.services.map(s=>`<article class="mmv-card mmv-service-choice ${s.inVision?'is-selected':''}">
  <button type="button" class="mmv-service-card" data-v-action="toggle-service" data-v-id="${e(s.id)}" aria-label="${e(s.name)}" title="${e(intentLabel[s.intent]||s.name)}" aria-pressed="${!!s.inVision}">
   ${scene(s)}<span class="mmv-check" aria-hidden="true">${s.inVision?'✓':'+'}</span><span class="mmv-service-caption"><strong>${e(s.name)}</strong><small>${e(s.inVision?intentLabel[s.intent]:'Add service')}</small></span>
  </button>
  ${s.inVision?'<button type="button" class="mmv-customize" data-v-action="service" data-v-id="'+e(s.id)+'" aria-label="Options for '+e(s.name)+'" title="Service options">›</button>':''}
 </article>`).join('');
 return title('Imagine · 1 of 3','Choose your services.',v.services.length+' categories · '+v.services.filter(s=>s.inVision).length+' selected')+`<div class="mmv-grid mmv-service-grid">${cards}</div>`+
  foot('Choose products & equipment','personalize','welcome',!v.canSave);
}
function scopeGuidance(s) {
 if(s.confirmation==='outside')return root.MMVisionMoney.note('caution','You recorded that this service is outside your current scope. Confirm eligibility before offering it.');
 if(s.confirmation==='needed')return root.MMVisionMoney.note('caution','Confirm the requirements for your license before offering this service. You can keep it in your vision.');
 return '';
}
function menuCategory(v,id){
 const s=arr(v.services).find(row=>row.id===id);
 if(!s)return serviceMenu(v);
 function timing(key,name,selected){
  const options=[['open','Opening with'],['considering','Considering'],['later','For later'],['remove','Off my menu']];
  return '<label class="mmv-menu-timing"><strong>'+e(name)+'</strong><select aria-label="'+e(name)+'" data-v-field="intent" data-v-id="'+e(key)+'">'+
   options.map(([value,label])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 }
 const choices=s.treatments.length?s.treatments.map(t=>timing(t.id,t.name,t.selected?t.intent:'remove')).join(''):timing(s.id,s.name,s.intent);
 return title('My service menu',s.name,'Which services will clients be able to book?')+choices+foot('Back to my menu','prices');
}
function service(v,id){
 const s=arr(v.services).find(x=>x.id===id);
 if(!s)return define(v);
 const target=M.productTargets(v).find(x=>x.service===id);
 const options=arr(s.treatments).filter(t=>!s.group||t.group!==s.group);
 const specialties=options.map(t=>'<div class="mmv-row mmv-intent-row"><strong>'+e(t.name)+'</strong>'+intentions(t.id,t.selected?t.intent:'',t.name)+'</div>').join('');
 const details='<details class="mmv-sofar"><summary>What this involves</summary><p>'+e(s.needs||'Requirements and purchasing details still need research.')+'</p></details>';
 return '<div class="mmv-service-intro">'+scene(s)+title('Service options',s.name)+'</div>'+
  '<section class="mmv-service-timing"><h2>When would you offer this?</h2>'+intentions(s.id,s.defaultIntent||s.intent,s.name)+'</section>'+
  (options.length?'<details class="mmv-sofar"'+(!s.group?' open':'')+'><summary>Choose a treatment for equipment or supplies</summary>'+specialties+'</details>':'')+
  scopeGuidance(s)+(!s.researched?note('Equipment, scope and prices still need research.'):
   s.confirmation==='reported'?note('Confirm requirements for your license before committing.'):'')+details+
  foot(target?'Explore products & equipment':'Back to services',target?'first-product':'define',target?'define':'');
}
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
function treatmentPicker(targets,x,g,p,primary=false){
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
 const options=targets.map(t=>'<option value="'+e(t.id)+'"'+(t.id===x.id?' selected':'')+'>'+e(t.name)+'</option>').join('');
 const filter='<label class="mmv-filter"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg><span aria-hidden="true">Filter</span>'+
  '<select aria-label="Filter by service" data-v-field="target">'+options+'</select></label>';
 const heading=primary?title('Products & equipment · 2 of 3',x.name):'<span class="mmv-treatment-name">'+e(x.name)+'</span>';
 return '<div class="mmv-picker"><div class="mmv-picker-row">'+heading+filter+'</div>'+
  (chosen.length?'<details class="mmv-chosen"><summary><strong>Selected</strong> '+e(preview)+'</summary><ul>'+list+'</ul></details>':'')+'</div>';
}
function personalize(v,id){
const ts=M.productTargets(v),x=M.find(v,id)||ts[0];if(!x)return title('Products & equipment · 2 of 3','Your preferences can wait.')+foot('Build my service menu','prices','define');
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
const skincare=g?.kind==='skincare';
function brandRow(b){
 const selected=p.brands.includes(b.id);
 const thumbnail=b.image?b:arr(b.offers)[0]||b;
 const products=selected&&arr(b.offers).length?action('View products','brand-products',b.id,{text:true}):'';
 return `<article class="mmv-brand mmv-brand-row ${selected?'is-selected':''}">
  <button type="button" class="mmv-brand-toggle" data-v-action="brand" data-v-id="${e(b.id)}" aria-pressed="${selected}" aria-label="${e(b.name)}">
   <span class="mmv-row-label">${mark(b)}<small>${selected?'✓ Selected':'+ Select brand'}</small></span>
   <span class="mmv-row-thumb">${categoryPicture(thumbnail,x)}</span>
  </button>
  <details class="mmv-brand-info"><summary aria-label="Brand details for ${e(b.name)}" title="Brand details"><span aria-hidden="true">ⓘ</span><span class="mmv-sr">Details for ${e(b.name)}</span></summary><div>
   ${website(b)}<small>Medspa Milestone is independent. We don’t resell these brands or have an affiliation with them.</small>${b.account?'<p>'+e(b.account)+'</p>':''}${staleNote(b.stale,b.checkedOn,'Brand details')}
  </div></details>${products}</article>`;
}
const layout=skincare?'as-list mmv-brand-rows':host.recall('candle01:list')?'as-list':'';
const grid=rows=>'<div class="mmv-rail '+layout+'">'+rows.map(skincare?brandRow:brandCard).join('')+'</div>';
const brandList=skincare?grid(brands):grid(brands.slice(0,4))+(brands.length>4?
 '<details class="mmv-extra-brands"><summary>More brands ('+e(brands.length-4)+')</summary>'+grid(brands.slice(4))+'</details>':'');
return treatmentPicker(ts.some(t=>t.id===x.id)?ts:[x,...ts],x,g,p,true)+
(g?.committed||arr(g?.conflicts).length?`<section class="mmv-card mmv-block mmv-order-context"><h3>Your existing commitments</h3>${g.committed?note((g.committed.name||g.committed.product||'A purchase')+' is already recorded in your plan. Your preferences do not cancel it.'):''}${arr(g.conflicts).map(c=>note(c.text,'warning')).join('')}</section>`:'')+
(models.length?'<section class="mmv-options"><h2>Choose a device</h2>'+
 (guide.money.capital==null?action('Add your budget to see how this fits','vision-budget',''):'')+
 '<p class="mmv-disclosure">Independent guide. We don’t resell these brands or have an affiliation with them.</p>'+
 '<div class="mmv-product-rail as-list">'+models.join('')+'</div></section>':'')+
(device&&models.length?'':brands.length?`<div class="mmv-sectionhead"><h2>${g.kind==='device'?'Explore manufacturers':x.service==='skin'?'Facial products':'Explore brands'}</h2>${skincare?'<small>'+brands.length+' brands</small>':action(host.recall('candle01:list')?'Card view':'List view','layout','',{pressed:!!host.recall('candle01:list')})}</div><p class="mmv-disclosure">${skincare?'Independent guide · Illustrative thumbnails':'Independent guide. We don’t resell these brands or have an affiliation with them.'}</p>${brandList}`:(!g && x.treatments?.some(t=>t.group)?action('Choose a treatment to see its options','service',x.id):note('You can add your own preference or decide later.')))+
preferenceOptions(x,p,g,others)+
(brands.some(b=>arr(b.systems).some(o=>p.systems.includes(o.id))) && guide.shop.needs.some(n=>n.id===g?.need)?'':purchaseContext(v,x,g))+
foot(ts.at(-1)?.id===x.id?'Build my service menu':'Next service','pref-next','pref-back');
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
  title('Products',brand.name)+treatmentPicker(M.productTargets(v).some(t=>t.id===x.id)?M.productTargets(v):[x,...M.productTargets(v)],x,g,p)+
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
 const categories=arr(v.services).filter(s=>s.inVision);
 const groups=categories.map(s=>{
  const services=rows.filter(row=>row.service===s.id);
  const entries=services.map(row=>'<button type="button" data-v-action="price-service" data-v-id="'+e(row.key)+'"><strong>'+e(row.name)+'</strong><span>'+
   (row.amount==null?'Set price':money(row.amount))+' ›</span></button>').join('');
  return '<section class="mmv-menu-group"><h2>'+e(s.name)+'</h2>'+ (entries?'<div class="mmv-price-list">'+entries+'</div>':'<p class="mmv-muted">'+e(intentLabel[s.intent]||'To explore')+'</p>')+
   action(s.treatments.length?'Choose treatments':s.intent==='open'?'Edit timing':'Choose timing','menu-category',s.id,{text:true})+'</section>';
 }).join('');
 return title(v.saved?'Your saved vision':'Services · 3 of 3','My services & pricing','Choose what clients can book. Set a price now or leave it open.')+groups+
  foot(v.saved?'View my vision':'Reveal my vision','review',v.saved?'':'personalize');
}
function value(v,id){
 const r=arr(v.pricing?.items).find(row=>row.key===id);
 if(!r)return serviceMenu(v);
 const x=M.find(v,id)||r;
 return action('‹ Back to services','prices','',{text:true})+title('Service pricing',r.name)+
  `<section class="mmv-card mmv-block"><div class="mmv-fields"><label>Proposed price ($)<input type="number" inputmode="decimal" min="0" max="1000000" step="0.01" data-v-field="amount" data-v-id="${e(id)}" value="${e(r.amount??'')}" placeholder="Undecided"></label><label>Visit minutes (optional)<input type="number" inputmode="numeric" min="5" max="600" step="1" data-v-field="minutes" data-v-id="${e(id)}" value="${e(r.minutes??'')}" placeholder="Optional"></label></div></section>`+
  (arr(x.examples).length?'<details class="mmv-sofar"><summary>Compare published menus</summary>'+examples(x)+'</details>':'')+
  (x.id!==x.service&&M.group(v,x)?.kind==='skincare'?action('Customize products for this service','target',x.id,{text:true}):'')+
  action('Done','prices','',{primary:true});
}
function review(v){
const all=M.items(v),imp=v.implications||{};
const section=(k,h)=>{const rows=all.filter(x=>x.intent===k);return rows.length?`<section class="mmv-menu-section"><p class="mmv-kicker">${e(intentLabel[k])}</p><h2>${e(h)}</h2>${rows.map(x=>{const p=x.picks||{};return `<article class="mmv-menu-row">${pic(x)}<div><div class="mmv-menu-line"><h3>${e(x.name)}</h3><span>${x.price?.amount!=null?money(x.price.amount):k==='open'?'To be priced':''}</span></div>${x.price?.minutes?`<small>${e(x.price.minutes)} min</small>`:''}<div class="mmv-mark-row">${arr(p.brands).map(mark).join('')}${arr(p.systems).map(mark).join('')}</div>${arr(p.offers).map(o=>`<small>${e(o.name)}</small>`).join('')}${x.category!==x.name?`<small>${e(x.category)}</small>`:''}${p.other?`<small>Your preference: ${e(p.other)}</small>`:''}${p.later?'<small>Explore options later</small>':''}${M.preference(v,x).owned?'<small>Already yours</small>':''}${k!=='later'?(k==='open'?action('Edit '+x.name,'price-service',x.id,{text:true}):action('Edit opening plans','menu-category',x.service,{text:true})):''}</div></article>`}).join('')}</section>`:''};
return title(v.saved?'My Vision':'Reveal · 3 of 3','Look what you’re creating.','Your opening menu and the ideas you’re keeping for later.')+`<div class="mmv-menu"><div class="mmv-menu-cover">${scene(v.services.find(s=>s.inVision)||{id:'skin'})}<div class="mmv-menu-cover-copy"><p>A DREAM TAKING SHAPE</p><h2>${e(host.guide().practiceName||'Your future practice.')}</h2><span>Personalized service collection</span></div></div><div class="mmv-menu-body"><p class="mmv-kicker">Planning preview · ${e(v.pricing?.set??0)} of ${e(v.pricing?.of??0)} opening prices set</p>${section('open','Your opening collection')}${section('considering','Explore what’s possible')}${section('later','Your future chapter')}<p class="mmv-menu-end"><img class="ember-avatar" src="/images/ember/celebration.svg" alt="Ember celebrating"><br>Imagined today. Refined as you grow.</p></div></div>`+
`<section class="mmv-card mmv-block mmv-name"><h2>Your working name</h2><label>Working practice name (optional)<input type="text" maxlength="60" autocomplete="organization" data-v-field="practice" data-v-id="practice_name" value="${e(host.guide().practiceName||'')}" placeholder="I haven’t decided yet"></label>${note('A name to plan with. It does not check that the name is available and it registers nothing. Change it whenever you like.')}</section>`+
`<section class="mmv-card mmv-block"><h2>What follows from your vision</h2>${[['Equipment to explore',imp.equipment],['Already yours',imp.alreadyHave],['Can wait',imp.waiting],['Research still needed',imp.unresearched],['Requirements to confirm',imp.needsConfirmation]].filter(a=>arr(a[1]).length).map(([h,a])=>`<div class="mmv-summary"><strong>${e(h)}</strong><p>${e(a.join(', '))}</p></div>`).join('')}${arr(host.guide().comply).filter(c=>c.scope&&(c.expired||c.status==='todo')).map(c=>note(c.title+' · '+c.note,'warning')).join('')}${note('A starting vision is not permission to offer services or confirmation of readiness. Nothing is purchased here.')}</section><div class="mmv-edits">${action('Edit services','define')}${action('Edit products & equipment','personalize')}${action('My services & pricing','prices')}</div>`+foot(v.saved?'Done reviewing':'Complete my vision & light my candle',v.saved?'close':'complete','prices',!v.canSave&&!v.saved);}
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
function render(stage,v,id,brandId){if(stage==='celebrate')return celebrate();const pages={welcome:()=>welcome(v),kits:()=>kits(v),kitPreview:()=>kitPreview(v,id),define:()=>define(v),service:()=>service(v,id),menuCategory:()=>menuCategory(v,id),personalize:()=>personalize(v,id),products:()=>brandProducts(v,id,brandId),prices:()=>serviceMenu(v),value:()=>value(v,id),review:()=>review(v),celebrate};return `<div class="mmv-content">${(pages[stage]||pages.welcome)()}</div>`}
return {render,offerDetails,visionSnapshot,components:C};
}
root.MMCandle01Views={create};
})(typeof window !== 'undefined' ? window : globalThis);

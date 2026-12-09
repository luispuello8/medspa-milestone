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
function collection(v,savedSkincare=''){
 const items=M.items(v), guide=host.guide(), opening=items.filter(x=>x.intent==='open');
 const owned=new Set(), prefs=new Set(), relevant=new Map();
 for(const x of [...M.productTargets(v),...items]){
  const g=M.group(v,x),p=M.preference(v,x);
  if(g?.need)relevant.set(g.need,x);
  if(p.owned)owned.add(g.key);
  for(const id of [...(g?.kind==='device'?[]:p.brands),...p.systems,...p.offers])prefs.add(id);
  if(p.other)prefs.add(x.id+'|'+p.other);
 }
 const sections=Object.entries(intentLabel).map(([intent,label])=>{
  const rows=items.filter(x=>x.intent===intent);
  return rows.length?'<details class="mj-section" data-intent="'+e(intent)+'" open><summary>'+e(label)+' ('+rows.length+')</summary>'+rows.map(x=>{
   const p=M.preference(v,x),caption=[...new Set([...arr(x.prefers),...arr(x.picks?.offers).map(o=>o.name)])].join(' · ');
   return menuRow(x,caption||'Preferences open',p.owned?'Owned':p.later?'Decide later':'',intent==='later'?'menu-category':'collection-edit',x.id);
  }).join('')+'</details>':'';
 }).join('');
 const lists=guide.shop.needs.filter(n=>relevant.has(n.id)&&n.candidates.length).map(n=>
  C.route(n.title,'collection-compare',relevant.get(n.id).id,n.candidates.map(c=>c.record.product||c.record.vendor).join(' · '))).join('');
 return '<div class="vm-card mmv-snapshot"><div class="fd-collection-head"><button class="fd-collection-back" type="button" data-act="close" aria-label="Close collection">‹</button>'+title('Your vision','My collection')+'</div>'+savedSkincare+
  '<div class="mj-metrics">'+C.metric(opening.length,'Opening')+C.metric(items.length-opening.length,'Future ideas')+C.metric(prefs.size,'Preferences')+C.metric(owned.size,'Owned devices')+'</div>'+
  sections+(lists?'<h3>Shortlisted for comparison</h3>'+lists:'')+
  '<button class="mmv-button" data-act="close">Back to where I was</button></div>';
}
function welcome(v){return title('Candle 01 · Your vision','Imagine your opening day.','Which services would you love to welcome someone in for?')+ '<div class="mmv-welcome-art"><img src="/images/medspa-milestone-logo.png" width="313" height="186" alt="Medspa Milestone"><img src="/images/ember/welcome-staircase.webp" width="750" height="575" alt=""></div>' +`<div class="mmv-paths"><button data-v-action="know" class="mmv-path"><span>✧</span><strong>I know what I want to offer</strong><small>Define your services and make them your own.</small></button><button data-v-action="discover" class="mmv-path"><span>◎</span><strong>Help me discover my options</strong><small>Explore inspiration and customize a starting point.</small></button></div>`+root.MMEmber.nudge(host,'welcome','I’m Ember. Start with what you want to offer. I’ll carry your picks into My Menu, where you can price your first visit.');}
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
function kits(v,workspace=false){
 const choices=arr(v.kits);
 return title('Imagine · 1 of 3','Pick a starting menu.','Preview a menu to see what it includes.')+
 '<section class="mmv-kits"><h2>'+choices.length+' sample menus</h2>'+choices.map(k=>
  '<button type="button" class="mmv-kit-row" data-v-action="preview-kit" data-v-id="'+e(k.id)+'">'+kitArt(k)+
  '<strong>'+e(kitVisuals[k.id]?.[0]||k.name)+'</strong><span>'+ (k.applied?'Applied ✓':'Preview ›')+'</span></button>').join('')+'</section>'+foot('Choose my own services','define',workspace?'':'welcome');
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
/* Her answer to "when would you offer this?", shown once chosen and changed in the shared picker sheet (Build 41). */
const statusPill=(id,name,intent)=>'<button type="button" class="mmv-status-pill" data-intent="'+e(intent)+'" data-v-action="status" data-v-id="'+e(id)+'" aria-label="'+e(name+': '+(intentLabel[intent]||'Not included')+'. Change')+'">'+e(intentLabel[intent]||'Not included')+'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
/* Quick remove, the twin of the plus: one tap takes it out, and the message offers Undo (the founder, Build 46). */
const quickRemove=(id,name)=>'<button type="button" class="mmv-status-remove" data-v-action="quick-remove" data-v-id="'+e(id)+'" aria-label="'+e('Remove '+name+' from my vision')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 12h11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>';
/* An included service can be removed with the same tap that offers Undo. */
const includedService=(id,name)=>'<button type="button" class="mmv-status-remove mmv-included" data-v-action="quick-remove" data-v-id="'+e(id)+'" title="Tap to remove" aria-label="'+e(name+' included. Remove from my vision')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12 4.3 4.3 8.7-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
/* A pencil beside the check (the founder, Build 60): a service she already chose can be opened again to confirm or change
   what is in it. Only once her vision is saved: at the start a card is for choosing, and there is nothing to edit yet. */
const editService=(id,name)=>'<button type="button" class="mmv-status-edit" data-v-action="service" data-v-id="'+e(id)+'" aria-label="'+e('Edit '+name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h3.2L18.6 8.6a1.8 1.8 0 0 0 0-2.5l-.7-.7a1.8 1.8 0 0 0-2.5 0L5 15.8V19Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m13.8 7 3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>';
/* Candle 00 (Build 175): Ember's one line under a service card, in the note look Discover uses. */
const dirLine=l=>'<p class="mmv-dir-line" data-reason="'+e(l.reason)+'"><img src="/images/ember/default.svg" alt="" width="28" height="28"><span>'+(l.name?'<strong>'+e(l.name)+'</strong> · ':'')+e(l.text)+'</span></p>';
function define(v,selectionWorkspace){
 const order=M.serviceOrder(arr(v.services)),lines=M.serviceLines(order);
 const cards=order.map(s=>{const card=`<article class="mmv-status-card" data-intent="${e(s.inVision?s.intent:'remove')}">
  <button type="button" class="mmv-status-detail" data-v-action="service" data-v-id="${e(s.id)}" aria-label="See what ${e(s.name)} can include">
   ${scene(s)}<strong>${e(s.name)}</strong>
  </button>
  ${s.inVision?statusPill(s.id,s.name,s.intent)+(v.saved?editService(s.id,s.name):'')+includedService(s.id,s.name):`<button type="button" class="mmv-status-add" data-v-action="status-add" data-v-id="${e(s.id)}" aria-label="Add ${e(s.name)} to my vision"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>`}
 </article>`;return lines.has(s.id)?'<div class="mmv-dir">'+card+dirLine(lines.get(s.id))+'</div>':card}).join('');
 return title('Imagine · 1 of 3','What would you love to offer?',v.services.some(s=>s.fromAssessment&&s.inVision)?'Your assessment choices are included.':'Select the services you envision.')+(selectionWorkspace && !v.saved?root.MMEmber.nudge(host,'vision-first-step','Choose what you’ll open with. Next you’ll pick products or equipment, then price a visit in My Menu.'):'')+'<p class="mj-count">'+v.services.length+' services · '+v.services.filter(s=>s.inVision).length+' selected</p>'+`<div class="mmv-grid mmv-service-grid mmv-opening-choices">${cards}</div>`+
  (selectionWorkspace?'<button type="button" class="mmv-text mmv-sample-link" data-v-action="kits">Not sure where to start? See sample menus</button>':foot('Personalize my services','personalize','welcome',!v.canSave));
}
function menuCategory(v,id,editing=false){
 const s=arr(v.services).find(row=>row.id===id);
 if(!s)return serviceMenu(v);
 function timing(key,name,selected){
  const options=[['open','Opening with'],['considering','Considering'],['later','For later'],['remove','Off my menu']];
  return '<label class="mmv-menu-timing"><strong>'+e(name)+'</strong><select aria-label="'+e(name)+'" data-v-field="intent" data-v-id="'+e(key)+'">'+
   options.map(([value,label])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 }
 const choices=s.treatments.length?s.treatments.map(t=>timing(t.id,t.name,t.selected?t.intent:'remove')).join(''):timing(s.id,s.name,s.intent);
 return title('My service menu',s.name,'Which services will clients be able to book?')+choices+(editing?foot('Back to collection','close'):foot('Back to my menu','prices'));
}
function service(v,id,workspace=false){
 const s=arr(v.services).find(x=>x.id===id);
 if(!s)return define(v);
 const target=M.productTargets(v).find(x=>x.service===id);
 const options=arr(s.treatments);
 const specialties=options.map(t=>{
  const timing=t.selected?t.intent:'remove';
  return '<div class="mmv-treatment-tile">'+pic(t)+'<span><strong>'+e(t.name)+'</strong><select data-v-field="intent" data-v-id="'+e(t.id)+'" aria-label="Timing for '+e(t.name)+'">'+
   Object.entries({remove:'Not included',...intentLabel}).map(([key,label])=>'<option value="'+key+'"'+(key===timing?' selected':'')+'>'+label+'</option>').join('')+'</select>'+
   (t.selected && t.intent!=='later'?action('Explore '+t.name,'explore-treatment',t.id,{text:true}):'')+'</span></div>';
 }).join('');
 const details='<details class="mmv-sofar"><summary>What this involves</summary><p>'+e(s.needs||'Requirements and purchasing details still need research.')+'</p></details>';
 return '<div class="mmv-service-intro">'+scene(s)+title('Service options',s.name)+'</div>'+
  /* She is asked once. With an answer already given (on the card, or here), it is shown and can be changed. */
  (s.inVision?'<section class="mmv-service-timing mmv-service-status"><span>In your vision</span>'+statusPill(s.id,s.name,s.intent)+'</section>':
   '<section class="mmv-service-timing"><h2>When would you offer this?</h2>'+intentions(s.id,s.defaultIntent||s.intent,s.name)+'</section>')+
  (options.length?'<details class="mmv-sofar"'+(!s.group?' open':'')+'><summary>Choose a treatment for equipment or supplies</summary>'+specialties+'</details>':'')+
  (s.inVision?'<details class="fd-custom-product fd-own-add"><summary>Add my own product</summary>'+C.ownProductForm({service:s.id,brands:s.id==='skin'?(M.group(v,M.find(v,'skin'))?.brands||[]).map(b=>({id:b.id,name:b.name})):[],canWrite:host.canWrite?.()!==false})+'</details>':'')+
  (!s.researched?note('Equipment and prices still need research.'):'')+details+
  foot(target?'Explore products & equipment':'Back to services',target?'first-product':'define',target&&!workspace?'define':'');
}
/* A service with several kinds of treatment (laser, injectables, body): the same cards as the services list, one level in. */
function treatments(v,id){
 const s=arr(v.services).find(x=>x.id===id);
 if(!s)return define(v);
 const cards=arr(s.treatments).map(t=>`<article class="mmv-status-card" data-intent="${e(t.selected?t.intent:'remove')}">
  <button type="button" class="mmv-status-detail" data-v-action="treatment" data-v-id="${e(t.id)}" aria-label="${e((t.selected?'Options for ':'Add ')+t.name)}">
   ${scene(t)}<strong>${e(t.name)}</strong>${t.selected?'<span aria-hidden="true">›</span>':''}
  </button>
  ${t.selected?statusPill(t.id,t.name,t.intent)+quickRemove(t.id,t.name):`<button type="button" class="mmv-status-add" data-v-action="status-add" data-v-id="${e(t.id)}" aria-label="Add ${e(t.name)} to my vision"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>`}
 </article>`).join('');
 return title('Your services',s.name,'Tap + on each one you would offer.')+`<div class="mmv-grid mmv-service-grid">${cards}</div>`;
}
function purchaseContext(v,x,g) {
 const shop=host.guide().shop;
 const needId=g?.need || host.knowledge?.treatments?.find(t=>t.id===x.id)?.need;
 const n=shop.planning?.find(q=>q.id===x.planId) || shop.needs.find(q=>q.id===needId);
 if(!n)return '';
 return '<details class="mmv-card mmv-block"><summary>Equipment and costs</summary>'+
   (n.plan?note(n.why):'')+(n.quoteExpired?note('Your supplier quote has expired.','warning'):'')+
   (n.buy?.estimate!=null?'<p>Your estimate · '+money(n.buy.estimate)+'</p>':'')+
   action(n.plan?'Plan my equipment':'Record an estimate or quote','plan-cost',n.id)+
   (!n.plan?action('Compare purchase options','view-need',n.id):'')+'</details>';
}
function supply(o){return `<div class="mmv-supply">${pic(o,'supply')}<div><small>${e(visualLabel(o))}</small><strong>${e(o.name)}</strong><p>${e(o.package||o.note||'')}</p>${o.perVisit?'<small>Per visit, as recorded by the manufacturer</small>':'<small>Replacement or accessory, not a per-visit cost</small>'}${arr(o.packs).map(p=>`<small>${e(p.name)}${p.count?' · '+e(p.count)+' units':''}</small>`).join('')}${o.amount!=null&&o.priceKind==='regular'?`<small>${money(o.amount)} listed price</small>`:'<small>Cost to confirm</small>'}${staleNote(o.stale,o.checkedOn,'Supply details')}${source(o.source,'Supply details',o.checkedOn)}</div></div>`}
function offerDetails(o,discovery) {
 const purpose=o.purpose?.length===110 && !/[.!?]$/.test(o.purpose) ? o.purpose.replace(/\s+\S*$/,'')+'…' : o.purpose;
 const head=discovery ? '<header class="fd-detail-head"><div>'+pic(o)+'<small>'+e(visualLabel(o))+'</small></div><div><p class="mmv-kicker">'+e(discovery.brand)+'</p><h2>'+e(o.name)+'</h2><small>'+e([o.category,o.quantity && o.quantity.amount+' '+o.quantity.unit].filter(Boolean).join(' · '))+'</small></div></header>' :
   '<p class="mmv-kicker">'+e(o.kind||'Product')+'</p><h2>'+e(o.name)+'</h2>'+pic(o)+'<small>'+e(visualLabel(o))+'</small>';
 return '<div class="vm-card'+(discovery?' fd-detail':'')+'">'+head+
   (purpose?'<p>'+e(purpose)+'</p>':'')+'<p>'+e(offerPrice(o))+'</p>'+(o.package?'<p>'+e(o.package)+'</p>':'')+
   (o.pack?'<p>'+e(o.pack.count)+' '+e(o.pack.unit)+' per package</p>':'')+
   (o.vendorYield!=null?'<p>Manufacturer’s estimated yield · '+e(o.vendorYield)+' treatments</p>':'')+
   (arr(o.includes).length?'<p>Included · '+e(o.includes.join(', '))+'</p>':'')+
   /* What the maker says goes with it (library 15): an activator its directions name, or one it sells with it as a set. */
   (arr(o.requires).length?'<p>Needs · '+e(o.requires.map(x=>x.name).join(', '))+', sold separately</p>':'')+
   (arr(o.requiredBy).length?'<p>For · '+e(o.requiredBy.map(x=>x.name).join(', '))+'</p>':'')+
   (arr(o.soldWith).length?'<p>Sold with · '+e(o.soldWith.map(x=>x.name).join(', '))+'</p><small>'+e(o.soldWith[0].note)+'</small>':'')+
   (o.note?'<p>'+e(o.note)+'</p>':'')+(o.soldOut?note('Sold out when checked. Confirm availability.','warning'):'')+
   staleNote(o.stale,o.checkedOn,'Product details')+source(o.source,'Official product page',o.checkedOn)+
   (discovery?discovery.collectButton:'')+'<button class="mmv-button" type="button" data-act="close">'+(discovery?'Back to products':'Back to collection')+'</button></div>';
}
function product(o,p,brand) {
 return '<article class="mmv-product">'+pic(o,'skincare',brand.name)+'<div><small>'+e(visualLabel(o))+'</small><h3>'+e(o.name)+'</h3><strong class="mmv-price-label">'+e(offerPrice(o))+'</strong>'+
   staleNote(o.stale,o.checkedOn,'Product details')+action('Product details','offer-detail',o.id,{text:true})+
   action(p.offers.includes(o.id)?'✓ Saved to vision':'+ Save to vision','offer',o.id,{pressed:p.offers.includes(o.id)})+'</div></article>';
}
function categoryPicture(record, treatment, brand) {
 const specialized = ['micro','hydro','led'].includes(treatment.art);
 return pic(record.art === 'device' && specialized ? {...record,art:treatment.art} : record,'skincare',brand.name);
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
 if(selected && byQuote && !host.recall('ember:quote:'+o.id)){
  if(need?.buy?.quote!=null){
   question=vm.note('attention',e(need.title)+(need.quoteExpired?' has an expired quote. Ask for a current amount.':' has a recorded supplier quote.'));
  }else if(estimate!=null){
   question=vm.note('attention',e(need.title)+' · Your estimate is '+money(estimate)+'.');
  }else{
   question=vm.note('attention','Ask '+e(brand.name)+' for this model’s price.');
  }
  question+=source(brand.source,'Visit '+brand.name)+action('Dismiss tip','dismiss-tip','quote:'+o.id,{text:true});
 }
 const field=inlineEstimate?'<details class="mmv-evidence"><summary>Add my estimate</summary><form class="mmv-card-estimate" data-need="'+e(need.id)+'"><label>Your estimate for '+e(need.title)+' ($)<input type="number" name="estimate" inputmode="decimal" step=".01" min="0" max="10000000" required></label><button class="mmv-button" type="submit">Preview estimate</button></form></details>':'';
 const kept=selected&&fit?.reason==='over'?vm.note('thoughtful','Saved in your vision. You can review the budget impact anytime.'):'';
 const record=host.knowledge?.catalog?.records?.find(r=>r.id===o.id)||{};
 const details=(caption,content)=>'<details class="mj-section"><summary>'+caption+'</summary>'+content+'</details>';
 return '<article class="mmv-product mj-product-detail">'+(o.image?pic(o,'device',brand.name):'')+'<div>'+
  '<strong>'+e(systemPrice(o))+'</strong>'+(record.capability?'<p>'+e(record.capability)+'</p>':'')+
  impact+question+field+kept+edit+(!fit&&!budgetMissing?'<p>Budget impact needs confirmation.</p>':'')+
  (selected&&estimate!=null&&(!byQuote||need.buy?.quote!=null)?'<p>Your estimate for '+e(need.title)+' · '+money(estimate)+'</p>':'')+
  details('Consumables',arr(o.supplies).length?arr(o.supplies).map(supply).join(''):note('Ask the supplier for compatible supplies and replacement costs.'))+
  details('Training & requirements',(o.verifyFirst?'<p>'+e(o.verifyFirst)+'</p>':'')+note('Confirm training and operator requirements with the supplier and your licensing authority.'))+
  details('Purchase options','<p>'+e(systemPrice(o))+'</p>'+staleNote(o.price?.stale,o.price?.checkedOn||o.checkedOn,'Price details')+
   (record.otherCosts?'<p>'+e(record.otherCosts)+'</p>':'')+(need?action('Review estimate or quote','plan-cost',need.id):''))+
  details('Source',source(o.source,'Manufacturer website',o.checkedOn)+staleNote(brand.stale,brand.checkedOn,'Brand details'))+
  action(selected?'✓ My preference':'Save as my preference','system',o.id,{pressed:selected,disabled:p.owned&&!selected})+'</div></article>';

}
function treatmentPicker(targets,x,g,p,primary=false,context=''){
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
 const options=targets.map(t=>'<option value="'+e(t.id)+'"'+(t.id===x.id?' selected':'')+'>'+e(t.name)+(t.id===x.id?' · Current':t.prefers?.length?' · Personalized':' · To explore')+'</option>').join('');
 const filter='<label class="mmv-filter"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg><span aria-hidden="true">Filter</span>'+
  '<select aria-label="Filter by service" data-v-field="target">'+options+'</select></label>';
 const heading=context||primary?'<div class="mj-work-context">'+scene(x)+title(context||'Discover · 2 of 3',x.name,context?intentLabel[x.intent]:'')+'</div>':'<span class="mmv-treatment-name">'+e(x.name)+'</span>';
 return '<div class="mmv-picker"><div class="mmv-picker-row">'+heading+filter+'</div>'+
  (chosen.length?'<details class="mmv-chosen"><summary><strong>Selected</strong> '+e(preview)+'</summary><ul>'+list+'</ul></details>':'')+'</div>';
}
function workspace(v,id,editing=false){
 const targets=M.productTargets(v),x=M.find(v,id)||targets[0];
 if(!x)return personalize(v,id);
 const p=M.preference(v,x),g=M.group(v,x),device=g?.kind==='device',i=targets.findIndex(t=>t.id===x.id);
 const selected=[...arr(x.prefers),...arr(x.picks?.offers).map(o=>o.name)].join(' · ');
 const nav=treatmentPicker(targets.some(t=>t.id===x.id)?targets:[x,...targets],x,g,p,false,'Personalize · '+(i>=0?'Service '+(i+1)+' of '+targets.length:'Service preferences'));
 const browse=device?'Explore devices':g?.kind==='skincare'?(x.service==='peels'?'Explore professional peels':'Explore facial products'):g?'Explore brands and products':'Explore service options';
 const next=targets[i+1];
 const chooseTreatment=!g && x.treatments?.length;
 return nav+'<div class="mj-routes">'+(chooseTreatment?C.route('Choose treatments','service',x.id):C.route(browse,'browse',x.id,selected))+(device?C.route(p.owned?'Review my device':'I already own a device','own-path',x.id):'')+
  C.route(p.other?'Edit my preference':'Add my own preference','custom-path',x.id)+C.route(p.later?'✓ Deciding later':'Decide later','defer-path',x.id)+'</div>'+
  (editing?foot('Back to collection','close'):foot(next?'Next · '+next.name:'Review my vision','pref-next','pref-back'));
}
function personalChoice(v,id,owned){
 const x=M.find(v,id) || (owned && M.serviceOf(v,id));if(!x)return workspace(v,id);
 const g=M.group(v,x),p=M.preference(v,x);
 const options=arr(g?.brands).flatMap(b=>b.systems.map(o=>'<option value="'+e(o.id)+'"'+(p.systems.includes(o.id)?' selected':'')+'>'+e(b.name+' · '+o.name)+'</option>'));
 const titleText=owned?'Your existing device':'Your own preference';
 if(p.owned)return title(x.name,titleText)+note('Already recorded as yours: '+(x.prefers?.join(' · ')||p.other||g.title))+action('Correct ownership','owned')+foot('Back to service','back-workspace');
 return title(x.name,titleText)+ '<form class="mj-choice-form" data-choice-form="'+(owned?'owned':'custom')+'">'+
 (owned?'<label>Model<select name="model"><option value="">Enter my own model</option>'+options.join('')+'</select></label>':'')+
 '<label>Brand or model name<input name="custom" maxlength="60" value="'+e(p.other)+'" placeholder="Enter a name"'+(owned&&p.systems.length?' disabled':'')+(!owned?' required':'')+'></label>'+
 '<button class="mmv-primary" type="submit">'+(owned?'Record ownership':'Save my preference')+'</button></form>'+action('Back to service','back-workspace','',{text:true});
}
function modelData(v,id,modelId){
 const x=M.find(v,id),g=x&&M.group(v,x),brand=g?.brands.find(b=>b.systems.some(o=>o.id===modelId));
 if(!brand)return null;
 return {x,g,brand,o:brand.systems.find(o=>o.id===modelId),need:host.guide().shop.needs.find(n=>n.id===g.need)};
}
function photo(o,treatment,brand){
 return o.image?pic(o,'device',brand.name):'<span class="mmv-model-context">'+pic(treatment,'device',brand.name)+'<small>Treatment illustration</small></span>';
}
function shortlistButton(need,id){
 if(!need||need.product?.id===id)return '';
 const selected=need.candidates.some(c=>c.id===id);
 return action(selected?'✓ Shortlisted':'Shortlist','shortlist',id,{pressed:selected,disabled:!selected&&need.candidates.length>=3});
}
function modelCard(o,p,g,x,b,guide){
 const need=guide.shop.needs.find(n=>n.id===g.need),fit=host.fit(g.need,o.id);
 const label=fit?root.MMVisionMoney.fitLabel(fit):'';
 return '<article class="mj-model" data-model-name="'+e((b.name+' '+o.name).toLowerCase())+'" data-price-kind="'+e(o.price?.kind||'unknown')+'">'+
  '<button type="button" class="mj-model-open" data-v-action="explore-model" data-v-id="'+e(o.id)+'">'+photo(o,x,b)+'<span>'+e(b.name)+'</span><strong>'+e(o.name)+'</strong><small>'+e(systemPrice(o))+'</small></button>'+
  (p.systems.includes(o.id)?'<small class="mj-current">✓ '+(p.owned?'Owned':'My preference')+'</small>':'')+
  (label?'<button class="mmv-impact" data-v-action="model-impact" data-v-id="'+e(o.id)+'">'+label+' ›</button>':'')+
  shortlistButton(need,o.id)+'</article>';
}
function deviceDetail(v,id,modelId){
 const data=modelData(v,id,modelId);if(!data)return personalize(v,id);
 const {x,g,brand,o,need}=data;
 return action('‹ Back to devices','back-catalog','',{text:true})+title(x.name,o.name,brand.name)+(!o.image?'<figure class="mj-treatment-context">'+scene(x)+'<figcaption>Representative treatment</figcaption></figure>':'')+
  '<div class="mj-detail">'+system(o,M.preference(v,x),g,x,brand,host.guide())+'</div>'+
  shortlistButton(need,o.id);
}
function comparison(v,id,editing=false){
 const x=M.find(v,id),g=x&&M.group(v,x),need=host.guide().shop.needs.find(n=>n.id===g?.need);
 if(!x||!g)return workspace(v,id);
 const cards=arr(need?.candidates).map(c=>{
  const data=modelData(v,id,c.id);
  if(!data)return '<article class="mj-compare"><strong>'+e(c.record.product||c.record.vendor)+'</strong><p>Saved in Build.</p></article>';
  const {o,brand}=data;
  return '<article class="mj-compare"><h2>'+e(o.name)+'</h2><p>'+e(brand.name)+'</p><dl><dt>Equipment</dt><dd>'+e(systemPrice(o))+'</dd><dt>Consumables</dt><dd>'+e(arr(o.supplies).map(s=>s.name).join(', ')||'Confirm with supplier')+'</dd><dt>Training and terms</dt><dd>'+e(o.verifyFirst||'Confirm with supplier')+'</dd></dl>'+action('Explore','explore-model',o.id)+shortlistButton(need,o.id)+'</article>';
 }).join('');
 return title(x.name,'Your shortlist')+(cards?'<div class="mj-comparisons">'+cards+'</div>':note('Shortlist devices as you explore to compare them here.'))+(editing?foot('Back to collection','close'):foot('Back to devices','browse'));
}
function personalize(v,id,editing=false){
const ts=M.productTargets(v),x=M.find(v,id)||ts[0];if(!x)return title('Products & equipment · 2 of 3','Your preferences can wait.')+foot('Review my vision','prices','define');
const g=M.group(v,x),p=M.preference(v,x),others=ts.filter(t=>t.id!==x.id&&g&&M.group(v,t)?.key===g.key&&g.kind==='skincare'&&M.preference(v,t).brands.length);
const brands=arr(g?.brands).slice().sort((a,b)=>Number(arr(b.forTreatments).includes(x.name))-Number(arr(a.forTreatments).includes(x.name)));
function website(b) {
  try {
    const site = new URL(b.source);
    return source(b.source, 'Visit '+site.hostname.replace(/^www\./,''), b.checkedOn);
  } catch { return ''; }
}
const device=g?.kind==='device', guide=host.guide();
const models=device?brands.flatMap(b=>arr(b.systems).map(o=>modelCard(o,p,g,x,b,guide))):[];
const brandCard=b=>{
 const selected=p.brands.includes(b.id);
 const browse=selected && arr(b.offers).length ? action('View products','brand-products',b.id,{text:true}):'';
 return `<article class="mmv-brand ${selected?'is-selected':''}">
  <button type="button" class="mmv-brand-toggle" data-v-action="brand" data-v-id="${e(b.id)}" aria-pressed="${selected}" aria-label="${e(b.name)}">
   <span class="mmv-brand-art">${categoryPicture(b,x,b)}<small>${e(visualLabel(b))}</small></span>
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
   <span class="mmv-row-thumb">${categoryPicture(thumbnail,x,b)}</span>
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
 (models.length>=3?'<div class="mj-filters"><label>Search devices<input type="search" data-model-search placeholder="Model or manufacturer"></label><label>Pricing<select data-model-filter><option value="">All prices</option>'+[...new Set(brands.flatMap(b=>b.systems.map(o=>o.price?.kind||'unknown')))].map(k=>'<option value="'+e(k)+'">'+e(({quote:'Quote required',cash:'Listed price',lease:'Lease',monthly:'Monthly',setup:'Setup fee'})[k]||'To confirm')+'</option>').join('')+'</select></label></div>':'')+
 '<div class="mj-models">'+models.join('')+'</div><p data-model-empty hidden>No matching models.</p>'+C.route('My shortlist','compare',x.id,String(guide.shop.needs.find(n=>n.id===g.need)?.candidates.length||0)+' saved')+'</section>':'')+
(device&&models.length?'':brands.length?`<div class="mmv-sectionhead"><h2>${g.kind==='device'?'Explore manufacturers':x.service==='skin'?'Facial products':'Explore brands'}</h2>${skincare?'<small>'+brands.length+' brands</small>':action(host.recall('candle01:list')?'Card view':'List view','layout','',{pressed:!!host.recall('candle01:list')})}</div><p class="mmv-disclosure">${skincare?'Independent guide · Illustrative thumbnails':'Independent guide. We don’t resell these brands or have an affiliation with them.'}</p>${brandList}`:(!g && x.treatments?.some(t=>t.group)?action('Choose a treatment to see its options','service',x.id):note('You can add your own preference or decide later.')))+
preferenceOptions(x,p,g,others)+
(brands.some(b=>arr(b.systems).some(o=>p.systems.includes(o.id))) && guide.shop.needs.some(n=>n.id===g?.need)?'':purchaseContext(v,x,g))+
(editing?foot('Back to collection','close','pref-back'):foot(ts.at(-1)?.id===x.id?'Review my vision':'Next service','pref-next','pref-back'));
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
  '<div class="mmv-package-list">'+arr(brand.offers).map(o=>product(o,p,brand)).join('')+'</div>'+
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
function menuRow(x,description,status,cmd,id){
 return '<button class="mj-menu-row" type="button" data-v-action="'+e(cmd)+'" data-v-id="'+e(id)+'">'+pic(x)+
  '<span><strong>'+e(x.name)+'</strong><small>'+e(description)+'</small></span><span>'+e(status)+' ›</span></button>';
}
function review(v,section='open'){
 const items=M.items(v),opening=items.filter(x=>x.intent==='open'),future=items.filter(x=>x.intent!=='open'),q=v.pricing,imp=v.implications||{};
 const row=x=>menuRow(x,[...new Set([...arr(x.prefers),...arr(x.picks?.offers).map(o=>o.name)])].join(' · ')||intentLabel[x.intent],x.intent==='open'?(x.price?.amount!=null?money(x.price.amount):'Price not set'):'',x.intent==='open'?'price-service':'menu-category',x.intent==='open'?x.id:x.service);
 const priceRows=arr(q.items).map(x=>'<div class="mj-price">'+pic(x)+'<div><label for="opening-'+e(x.key)+'">'+e(x.name)+'</label>'+action('Guidance & duration','price-service',x.key,{text:true})+'</div><input id="opening-'+e(x.key)+'" type="number" inputmode="decimal" min="0" max="1000000" step=".01" data-v-field="amount" data-v-id="'+e(x.key)+'" value="'+e(x.amount??'')+'" placeholder="Unset"></div>').join('');
 const content=section==='pricing'?'<h2>Proposed service prices ($)</h2>'+ (priceRows||note('Opening services appear here.')):section==='future'?'<h2>Future ideas</h2>'+(future.map(row).join('')||note('Your future ideas will appear here.')):'<h2>Your opening menu</h2>'+(opening.map(row).join('')||note('You can keep exploring your future services.'));
 const checks=[['Equipment to explore',imp.equipment],['Already yours',imp.alreadyHave],['Can wait',imp.waiting],['Research still needed',imp.unresearched],['Requirements to confirm',imp.needsConfirmation]];
 const details=checks.filter(a=>arr(a[1]).length).map(([h,a])=>'<div class="mmv-summary"><strong>'+e(h)+'</strong><p>'+e(a.join(', '))+'</p></div>').join('');
 return title(v.saved?'My Vision':'Reveal · 3 of 3','Look what you’re creating.',host.guide().practiceName||'Your opening menu and future ideas.')+
 '<div class="mj-metrics">'+C.metric(opening.length,'Opening services')+C.metric(future.length,'Future ideas')+'<div class="mj-metric"><strong data-v-price-count>'+q.set+' of '+q.of+'</strong><span>Prices set</span></div></div>'+
 C.segments([['open','Opening menu'],['future','Future ideas'],['pricing','Pricing']],section,'review-section')+
 '<section class="mj-review-pane">'+content+'</section>'+
 (v.saved?action('Open My Menu','open-menu'):action('View my vision','offerings'))+
 '<details class="mj-section"><summary>What follows from your vision</summary>'+details+note('Confirm scope and requirements before offering services.')+'</details>'+
 '<button type="button" class="wd-button" data-act="decide" data-v="dec:brand-feel">Menu look · '+e(host.guide().areas.flatMap(a=>a.decisions).find(d=>d.id==='dec:brand-feel')?.chosen?.label || 'Choose your style')+'</button>'+
 '<details class="mj-section"><summary>Practice details</summary><label>Working practice name<input type="text" maxlength="60" data-v-field="practice" value="'+e(host.guide().practiceName||'')+'"></label>'+action('Edit services','define')+action('Edit products & equipment','personalize')+'</details>'+
 foot(v.saved?'Done reviewing':'Complete my vision',v.saved?'close':'complete','prices',!v.canSave&&!v.saved);
}
function celebrate(v){
 const selected=new Map();
 const add=(id,name,record,detail=name)=>{if(id && name && !selected.has(id))selected.set(id,{id,name,detail,record})};
 const services=v.services.filter(s=>s.inVision).sort((a,b)=>Number(b.intent==='open')-Number(a.intent==='open'));
 for(const service of services){
  add(service.id,service.name,service);
  const items=(v.collection.byService[service.id]?.items || []).filter(i=>!i.unavailable);
  for(const item of items.filter(i=>i.kind!=='system' && i.brandName && !i.custom)){
   add(item.brand || item.id,item.brandName,item,[item.brandName,item.name].join(' · '));
  }
  const choices=[service,...service.treatments.filter(t=>t.selected)].map(s=>s.picks).filter(Boolean);
  for(const picks of choices)for(const brand of picks.brands)add(brand.id,brand.name,brand);
  for(const item of items.filter(i=>i.kind==='system')){
   const model=host.knowledge.catalog.records.find(r=>r.id===item.id);
   add(item.id,model?.product || item.name,item,item.name);
  }
  for(const picks of choices)for(const model of picks.systems)add(model.id,model.name,model);
  for(const item of items.filter(i=>i.kind!=='system' && (!i.brandName||i.custom)))add(item.id,item.name,item);
  for(const picks of choices)if(picks.other)add('own:'+picks.other,picks.other,{name:picks.other});
 }
 const picks=[...selected.values()].map(p=>({...p,picture:C.pic(p.record)}));
 return root.MMCandleCeremony.vision(host,picks,action('Price my first treatment →','ceremony-price','',{primary:true})+action('Stay in Services','ceremony-stay','',{text:true}));
}
function render(stage,v,id,brandId,modelId,section,editing=false,selectionWorkspace=false){if(stage==='celebrate')return celebrate(v);const pages={welcome:()=>welcome(v),kits:()=>kits(v,selectionWorkspace),kitPreview:()=>kitPreview(v,id),define:()=>define(v,selectionWorkspace),treatments:()=>treatments(v,id),service:()=>service(v,id,selectionWorkspace),menuCategory:()=>menuCategory(v,id,editing),workspace:()=>workspace(v,id,editing),ownedChoice:()=>personalChoice(v,id,true),customChoice:()=>personalChoice(v,id,false),model:()=>deviceDetail(v,id,modelId),compare:()=>comparison(v,id,editing),personalize:()=>personalize(v,id,editing),products:()=>brandProducts(v,id,brandId),prices:()=>serviceMenu(v),value:()=>value(v,id),review:()=>review(v,section),celebrate};return `<div class="mmv-content">${(pages[stage]||pages.welcome)()}</div>`}
return {render,offerDetails,collection,modelData,components:C};
}
root.MMCandle01Views={create};
})(typeof window !== 'undefined' ? window : globalThis);

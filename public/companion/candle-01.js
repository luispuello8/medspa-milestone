/* Candle 01 controller: navigation is local UI memory; business writes use MMGuide. */
(function(root){
'use strict';
function open(host,entry,workspace){
const M=root.MMCandle01Model.create(host),V=root.MMCandle01Views.create(host,M),C=V.components;
const facial=root.MMFacialDiscovery?.create(host,M,C);
const treatmentMenu=root.MMTreatmentMenu.create(host,C,opts=>root.MMFacialDraft.open(host,{...opts,onSave:redraw}));
const chosenApproaches=M.vision().services.find(s=>s.id==='skin')?.approaches?.chosen||[];
/* Which brand she is looking at on another service's Discover screen (Build 48). */
const serviceFilter={brand:'',kind:''};
const filter={path:chosenApproaches.length>1?'hybrid':chosenApproaches[0]||host.recall('facials:browse'),brand:'',category:'',batch:1};
const stages=['myMenu','offerings','facialApproach','facialDiscovery','discover','welcome','kits','kitPreview','define','treatments','service','menuCategory','workspace','ownedChoice','customChoice','model','compare','personalize','products','prices','value','review','celebrate'];
let stage='welcome',active='',page=null,busy=false,disposeCeremony=null;
let productBrand='',modelId='',modelParent='personalize',catalogScroll=0,query='',priceFilter='';
let reviewSection='open',editOrigin='';
function applyFilters(){
 const search=page.querySelector('[data-model-search]'),filter=page.querySelector('[data-model-filter]');
 if(!search||!filter)return;
 search.value=query;filter.value=priceFilter;
 const cards=Array.from(page.querySelectorAll('[data-model-name]'));
 for(const card of cards)card.hidden=!card.dataset.modelName.includes(query.trim().toLowerCase())||(priceFilter&&card.dataset.priceKind!==priceFilter);
 const empty=page.querySelector('[data-model-empty]');if(empty)empty.hidden=cards.some(card=>!card.hidden);
}
let path=host.recall('candle01:path')||M.vision().path||'know';
const returnPoint=entry?.brandReturn;
const menuEntry=entry==='prices';
const collectionEdit=entry?.collectionEdit;
const layer=workspace || host.openFlow(collectionEdit?'Edit collection item':menuEntry?'My services & pricing':'Build your vision',menuEntry?'My services':'Your vision',!!returnPoint);layer.classList.add('mmv-flow');
const body=layer.querySelector('.c-flow-body');
const closeButton=layer.querySelector('.c-flow-top .c-x');
closeButton?.setAttribute?.('aria-label',collectionEdit?'Return to My collection':'Save and exit');
closeButton?.setAttribute?.('title',collectionEdit?'Return to My collection':'Save and exit');
C.wireImages(layer);
// No native dialogs. Only an explicit affirmative sheet action can write a guarded decision.
function guarded(title,message,acceptLabel,apply) {
 if(busy)return;
 busy=true;
 try {
  host.confirmSheet({title,message,acceptLabel,cancelLabel:'Keep as is'},accepted=>{
   busy=false;
   if(!accepted||layer.isConnected===false||layer.classList.contains?.('is-closing'))return;
   apply();
  });
 } catch(err) {busy=false;throw err}
}
function writeAndRedraw(fn){fn();redraw()}
function exitWorkspace(then){
 if(workspace){if(then)then();else host.showTab('today')}
 else if(then)host.closeThen(layer,then);
 else host.close();
}
function persistNav(){if(collectionEdit || entry==='myMenu')return;host.keep('candle01:stage',stage==='celebrate'?'offerings':['model','compare','products'].includes(stage)?'personalize':stage);host.keep('candle01:active',active||null);host.keep('candle01:path',path)}
function leaveCeremony(){if(disposeCeremony){disposeCeremony();disposeCeremony=null}}
function savedPicks(v){
 const picks=new Map();
 for(const group of Object.values(v.collection.byService))for(const item of group.items)picks.set(item.id,item);
 return [...picks.values()];
}
/* Her own product: a new one, or (the form names it) a change to one she has. Returns its id, or '' when nothing was saved. */
function collectOwnProduct(service,form){
 if(!host.canWrite()||!form.reportValidity())return '';
 const values=C.ownProductValues(form),editing=form.dataset.ownId||'';
 if(editing){
  const updated=M.write('collect',editing,values);
  const now=updated.collection.byService[service]?.items.find(i=>i.id===editing);
  if(!now){host.toast('Check the product name and try again.');return ''}
  host.toast('Product updated.');return editing;
 }
 const prior=new Set(M.vision().collection.byService[service]?.items.map(i=>i.id)||[]);
 const updated=M.write('collect','my:',{...values,state:'interested',service});
 const added=updated.collection.byService[service]?.items.find(i=>i.custom&&!prior.has(i.id));
 if(!added||!host.collectState(added.id)){host.toast('Check the product name and try again.');return ''}
 host.toast('Added to your collection.');return added.id;
}
/* One picker for every choice in this flow (when she would offer a service, a brand, a product type): a sheet of rows,
    the current one checked. It replaces the browser's own dropdowns (the founder, December 2). */
/* Build 233: a sheet may lead with a second, shorter choice as pills (her skin focus over the product types). `top` is
    { label, listLabel, options, current, onPick }; a tap on a pill is a choice like any row: it closes the sheet. */
/* Her skin focus on the Facials shelf (the row's pills and the sheet's pills both land here). The type she had picked
   stays when the new focus still has products of that type; otherwise she starts from every type. */
function setFocus(value){
 filter.focus=value;filter.batch=1;
 if(filter.category && !facial.pickerOptions(M.vision(),filter).types.some(t=>t.id===filter.category))filter.category='';
}
function choose(title,options,current,onPick,top){
 const pills=top?'<div class="mm-choice-top"><p class="mm-choice-label">'+C.e(top.label)+'</p><div class="mm-choice-pills" role="group" aria-label="'+C.e(top.label)+'">'+top.options.map(o=>
  '<button type="button" data-top-choice="'+C.e(o.id)+'" aria-pressed="'+(o.id===top.current)+'">'+C.e(o.label)+'</button>').join('')+'</div></div><h3 class="mm-choice-list-label">'+C.e(top.listLabel)+'</h3>':'';
 const sheet=host.openSheet(title,'<div class="mm-choices"><h2>'+C.e(title)+'</h2>'+pills+'<div role="listbox" aria-label="'+C.e(top?top.listLabel:title)+'">'+options.map(o=>
  '<button type="button" class="mm-choice" role="option" aria-selected="'+(o.id===current)+'" data-choice="'+C.e(o.id)+'"'+(o.tone?' data-tone="'+C.e(o.tone)+'"':'')+'>'+(o.mark||'<span class="mm-choice-dot" aria-hidden="true"></span>')+
  '<span><strong>'+C.e(o.label)+'</strong>'+(o.detail?'<small>'+C.e(o.detail)+'</small>':'')+'</span><i aria-hidden="true">'+(o.id===current?'✓':'')+'</i></button>').join('')+'</div></div>');
 sheet.addEventListener('click',ev=>{
  const pill=top && ev.target.closest('[data-top-choice]');
  if(pill && !sheet.dataset.chosen){sheet.dataset.chosen='true';host.close();top.onPick(pill.dataset.topChoice);return}
  const picked=ev.target.closest('[data-choice]');
  if(!picked || sheet.dataset.chosen)return;
  sheet.dataset.chosen='true';
  const choice=picked.dataset.choice;
  if(choice==='remove'){host.closeThen(sheet,()=>onPick(choice));return}
  host.close();onPick(choice);
 });
 sheet.querySelector('[aria-selected=true]')?.focus({preventScroll:true});
}
const statusChoices=[{id:'open',label:'Opening with',detail:'On your menu the day you open',tone:'open'},{id:'considering',label:'Considering',detail:'You are still deciding',tone:'considering'},{id:'later',label:'For later',detail:'Personalize it now. Leave it out of your opening budget.',tone:'later'},{id:'remove',label:'Not included',detail:'Take it out of your vision',tone:'remove'}];
function setStatus(id,value,after){
 const done=()=>{redraw();after?.()};
 if(value==='remove'){guarded('Remove from your vision?','This removes the selection and its planned treatments. Existing orders and spending stay in your plan.','Remove from vision',()=>{M.intent(id,value);done()});return}
 M.intent(id,value);
 /* A service stands where its furthest-ahead treatment stands, so her answer for the service is given to each treatment she chose (Build 51). */
 for(const t of M.vision().services.find(s=>s.id===id)?.treatments||[])if(t.selected && t.intent!==value)M.intent(t.id,value);
 done();
}
/* A service or one of its treatments, by id, with whether it is in her vision. */
function chosen(id){
 const v=M.vision(),s=v.services.find(x=>x.id===id);
 if(s)return {name:s.name,on:!!s.inVision,intent:s.intent,service:s};
 const t=v.services.flatMap(x=>x.treatments||[]).find(x=>x.id===id);
 return t?{name:t.name,on:!!t.selected,intent:t.intent,treatment:t}:null;
}
// Restore mixed child timings too. An order or recorded payment is never deleted here.
function changeService(id,value){
 if(!host.canWrite())return;
 const before=chosen(id);
 if(!before?.on)return;
 const kids=(before.service?.treatments||[]).filter(t=>t.selected).map(t=>[t.id,t.intent]);
 if(value==='remove'){M.intent(id,value);redraw()}else setStatus(id,value);
 const revision=host.revision();
 const label=statusChoices.find(o=>o.id===value)?.label;
 host.toast(value==='remove'?before.name+' removed from your vision.':before.name+' moved to '+label+'.','Undo',()=>{
  if(!host.canWrite())return;
  if(host.revision()!==revision){host.toast('Your plan changed. Review your services.');return}
  M.intent(id,before.intent);
  for(const [kid,intent] of kids)M.intent(kid,intent);
  redraw();
 });
}
function askStatus(id){
 if(!host.canWrite())return;
 const x=chosen(id);if(!x)return;
 const now=x.on?x.intent:'remove',find=cmd=>page.querySelector('[data-v-action="'+cmd+'"][data-v-id="'+root.CSS.escape(id)+'"]');
 const options=x.service?statusChoices.map(o=>o.id==='remove'?{...o,label:'Remove service',detail:'Saved purchases stay in your plan'}:o):statusChoices;
 choose('When would you offer '+x.name.toLowerCase()+'?',options,now,value=>{
  if(value!==now && x.service && x.on)return changeService(id,value);
  if(value!==now)setStatus(id,value,()=>(find('status')||find('status-add'))?.focus({preventScroll:true}));
 });
}
/* Tapping a service opens what it has, on one screen (the founder, Build 51: she is shopping, not digging through layers).
   Looking adds nothing: a service joins her vision when she picks something in it, or taps the plus on its card. */

function openService(id){
 const x=chosen(id);if(!x?.service)return;

 if(!(workspace && facial)){paint('service',id);return}
 paint(id==='skin'?(filter.path?'facialDiscovery':'facialApproach'):'discover',id);
}
/* The service whose products are on screen: facials on its own Discover, otherwise the one she opened. */
function browsing(){return stage==='discover'?M.serviceOf(M.vision(),active)?.id||'skin':'skin'}
/* Back from a service's Discover is the list of services. */
function discoverOrigin(){return ['define','Back to services','']}
/* The first thing she picks in a service puts the service in her vision, and the kind of treatment it belongs to with it.
   A service she keeps for later stays for later. */
function ensureInVision(serviceId,kindId){
 const s=M.vision().services.find(x=>x.id===serviceId);if(!s)return;
 const t=kindId && s.treatments.find(x=>x.id===kindId);
 if(t){if(!t.selected)M.intent(kindId,s.inVision?s.intent:'open')}
 else if(!s.inVision)M.intent(serviceId,'open');
}
function openTreatment(id){
 const x=chosen(id);if(!x?.treatment)return;
 const s=M.serviceOf(M.vision(),id);
 if(workspace && s){openService(s.id);return}
 paint('personalize',id);
}
/* Her vision as her world: each service in it with what she saved for it, and anything saved for a service no longer in it. */
function visionWorld(v){
 const order=(host.recall('vision:order')||'').split(',');
 const rank=s=>order.includes(s.id)?order.indexOf(s.id):order.length;
 const inVision=v.services.filter(s=>s.inVision).sort((a,b)=>rank(a)-rank(b)),ids=new Set(inVision.map(s=>s.id));
 const withKind=sid=>{const kinds=new Map(host.discover({service:sid}).items.map(i=>[i.id,i.productKind||'']));return (v.collection.byService[sid]?.items||[]).map(i=>({...i,productKind:kinds.get(i.id)||''}))};
 const penGroup=v.preferences.find(g=>g.key==='micro-device');
 const penModels=new Map((penGroup?.brands||[]).flatMap(b=>b.systems.map(o=>[o.id,o])));
 return [inVision.map(s=>{
  const items=withKind(s.id);
  if(s.id==='micro')for(const item of items)if(penModels.has(item.id))item.supplyNotes=penModels.get(item.id).supplies;
  const deviceDecision=s.id==='micro'?(penGroup?.owned?'Using your existing pen':v.deferredPen?'Device choice deferred':''):'';
  return {service:s,items,makers:makerPicks(v,s),deviceDecision};
 }),Object.keys(v.collection.byService).filter(sid=>!ids.has(sid)).flatMap(withKind)];
}
/* The makers she chose for a service: a pick like any other, shown in her vision and counted (Build 51). */
function makerPicks(v,s){return s.id==='skin'||!facial?[]:facial.serviceItems(v,s.id).makers.filter(m=>m.on)}
let visionReturn=null;
let adjustingService='',flash='';
let previouslyReady = null;
/* Build 256 (the founder, December 13, 2026: "it should be added like a cart effect, which is Personalize my services,
   so it knows it went here and says added"). A pick in Services no longer covers the bar with a message. A small dot
   travels from the + she tapped into the bar, and the bar's second line says what happened for a moment, then goes
   back to her count. Where there is no bar on screen, the message is the usual one at the top. Nothing is saved here.
   After an add, when the bar leads forward, it then asks "Done? Tap here to continue" and Ember gives a small hop
   (the founder, the same day: "done? click here to continue, something cute"). */
let dockNote = '', dockTimer = 0;
function tellDock(text, short, origin){
 const button=workspace?.querySelector('[data-open-vision].mmv-vision-pill'),status=button?.querySelector('[data-ember-detail]');
 if(!button || !status || !button.getClientRects().length){host.toast(text);return}
 const say=()=>{
  if(!workspace?.contains(button))return;
  dockNote=short;clearTimeout(dockTimer);
  status.setAttribute('aria-live','polite');status.textContent=short;
  button.classList.remove('is-added');void button.offsetWidth;button.classList.add('is-added');
  const rest=()=>{dockNote='';button.classList.remove('is-added','is-nudge');if(workspace?.contains(button))updateVisionCount(M.vision())};
  const nudge=()=>{
   if(!workspace?.contains(button) || !origin || button.dataset.direction!=='forward'){rest();return}
   dockNote='Done? '+(root.matchMedia?.('(hover: hover) and (pointer: fine)').matches?'Click':'Tap')+' here to continue';status.textContent=dockNote;button.classList.remove('is-added');button.classList.add('is-nudge');
   dockTimer=setTimeout(rest,4200);
  };
  button.classList.remove('is-nudge');
  dockTimer=setTimeout(nudge,1700);
 };
 const still=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(!origin || still || typeof document.body.animate!=='function'){say();return}
 const to=(button.querySelector('img')||button).getBoundingClientRect(),dot=document.createElement('span');
 dot.className='mmv-fly';dot.setAttribute('aria-hidden','true');dot.textContent='+';document.body.appendChild(dot);
 const x0=origin.left+origin.width/2-14,y0=origin.top+origin.height/2-14,x1=to.left+to.width/2-14,y1=to.top+to.height/2-14;
 const fly=dot.animate([{transform:'translate('+x0+'px,'+y0+'px) scale(1)',opacity:1},{transform:'translate('+((x0+x1)/2)+'px,'+(Math.min(y0,y1)-26)+'px) scale(1.08)',opacity:1,offset:.5},{transform:'translate('+x1+'px,'+y1+'px) scale(.4)',opacity:.25}],{duration:540,easing:'cubic-bezier(.3,.1,.3,1)'});
 fly.onfinish=fly.oncancel=()=>{dot.remove();say()};
}
/* Guide her to a real control on the current shelf. Only the engine decides what counts. */
function currentPickHint(progress){
 if(progress.ready)return null;
 if(stage==='facialApproach'){
  return {label:'Choose a facial approach',message:'Tap Hands-on, Device-assisted, or Hybrid to explore your facials.',target:page.querySelector('[data-v-action="facial-path"]')};
 }
 if(!['discover','facialDiscovery'].includes(stage) || (progress.next && active!==progress.next))return null;
 /* Facials follow the way she works (the founder, Build 55): the button names the half that is still missing. */
 const need=stage==='facialDiscovery'?M.vision().buildNeed:'';
 if(need==='equipment'){
  const onShelf=facialShelf()==='equipment';
  return {label:'Choose your facial equipment',message:'Tap + beside a machine to add it to your facials.',shelf:onShelf?'':'equipment',target:onShelf?page.querySelector('.fd-plus[data-v-action="facial-device-add"]:not(:disabled)'):null};
 }
 if(need==='skincare' && facialShelf()==='equipment')return {label:'Choose a skincare product',message:'',shelf:'skincare',target:null};
 const options=[
  ['brand-add','a maker'],['kind-add','a treatment'],['facial-item','a product'],['facial-device-add','a device']
 ].map(([action,name])=>({name,button:page.querySelector('.fd-plus[data-v-action="'+action+'"]:not(:disabled)')})).filter(option=>option.button);
 if(options.length){
  const names=options.map(o=>o.name);
  const choices=names.length===1?names[0]:names.slice(0,-1).join(', ')+' or '+names.at(-1);
  return {label:'Choose '+choices,message:'Tap + beside '+choices+' to add it to your vision.',target:options[0].button};
 }
 const brand=page.querySelector('[data-v-action="facial-brand"]');
 if(brand)return {label:'Explore skincare brands',message:'Open a brand, then tap + beside a product to save it.',target:brand};
 return {label:'Add your own product',message:'Open “Add my own product” to save a choice for this service.',target:page.querySelector('.fd-own-add summary')};
}
function finishedService(v){
 return ['facialDiscovery','discover'].includes(stage) && v.services.find(s=>s.id===active && s.personalized);
}
function enterMyMenu(){
 leaveCeremony();host.keep('menu:from-vision',true);exitWorkspace(()=>host.showTab('myMenu'));
}
/* Where Back beside the forward button leads: her vision while she adjusts a service from it, otherwise the chosen service
   before this one, and from the first service the list of services. */
function previousStep(){
 if(adjustingService)return {vision:true,label:'Back to my vision'};
 const list=M.vision().services.filter(s=>s.inVision),here=['facialApproach','facialDiscovery'].includes(stage)?'skin':active;
 const at=list.findIndex(s=>s.id===here),service=at>0?list[at-1]:null;
 return {service,label:service?'Back to '+service.name:'Back to services'};
}
function updateVisionCount(v){
 if(!workspace)return;
 const backButton=workspace.querySelector('.mmv-pill-back');
 if(backButton){
  backButton.hidden=!['facialApproach','facialDiscovery','discover'].includes(stage);
  if(!backButton.hidden){const label=previousStep().label;backButton.setAttribute('aria-label',label);backButton.title=label}
 }
 const button=workspace.querySelector('[data-open-vision].mmv-vision-pill');
 if(!button)return;
 const progress=v.buildProgress;
 const next=v.services.find(s=>s.id===progress.next);
 const hint=currentPickHint(progress);
 let label='Start my vision';
 const finished=finishedService(v);
 /* Build 226, corrected in Build 232: a saved vision that still holds a pick is one tap away ("Back to my vision"), even with
    an empty service in it. With no picks left there is no vision to go back to, so the first-time labels lead her on. */
 const backToSaved=!adjustingService && v.saved && !progress.ready && savedPicks(v).length>0;
 if(adjustingService || backToSaved)label='Back to my vision';
 else if(finished && next)label='Continue to '+next.name;
 else if(progress.ready)label='Build my vision';
 else if(hint)label=hint.label;
 else if(next)label=stage==='define'?'Personalize my services':'Continue to '+next.name;
 const shelfOf=adjustingService || (backToSaved && ['facialApproach','facialDiscovery','discover'].includes(stage)?browsing():'');
 const adjustingIn=shelfOf && v.services.find(s=>s.id===shelfOf),inThere=adjustingIn?(v.collection.byService[adjustingIn.id]?.items||[]).filter(i=>!i.unavailable).length:0;
 workspace.classList.toggle('is-replacing',!!filter.replacing);
 const inVisionCount=v.services.filter(x=>x.inVision).length;
 const detail=adjustingIn?inThere+(inThere===1?' item in ':' items in ')+adjustingIn.name:backToSaved?inVisionCount+(inVisionCount===1?' service':' services')+' in your vision':v.deferredPen?progress.complete+' of '+progress.total+' reviewed · Pen deferred':progress.total?progress.complete+' of '+progress.total+(progress.facial?' steps complete':' services complete'):'Choose your first service'; /* a hybrid facial is two steps (Build 64) */
 /* The two halves of a hybrid facial show a check as soon as she picks, without redrawing the page. */
 if(progress.facial)page?.querySelectorAll('.fd-shelf-switch [data-v-action="facial-shelf"]').forEach(tab=>{const key=tab.dataset.vId,text=(progress.facial[key]?'✓':key==='skincare'?'1':'2')+(key==='skincare'?' Backbar':' Equipment');if(tab.textContent!==text)tab.textContent=text});
 button.dataset.direction=!backToSaved && ((finished && next) || (stage==='define' && progress.total))?'forward':'';
 button.querySelector('[data-ember-label]').textContent=label;
 const status=button.querySelector('[data-ember-detail]');
 const reviewHint=label==='Build my vision' && host.canWrite() && !root.MMEmber.learned(host,'build')?' · Review your picks':'';
 const shown=dockNote||detail+reviewHint;   // Build 256: what she just added stays in view for a moment
 if(status.textContent!==shown)status.textContent=shown;
 button.classList.toggle('is-ready',progress.ready);
 if(progress.ready && previouslyReady===false)button.classList.add('mm-ember-bloom');
 if(!progress.ready)button.classList.remove('mm-ember-bloom');
 previouslyReady=progress.ready;
}
function learnProductDetails(){
 const hint=page.querySelector('#mm-hint-details');
 if(!hint)return;
 root.MMEmber.learn(host,'details');
 page.querySelector('[aria-describedby="mm-hint-details"]')?.removeAttribute('aria-describedby');
 hint.parentElement.remove();
}
function continueOn(){
 const v=M.vision(), progress=v.buildProgress;
 if(adjustingService){paint('offerings','',true);return;}
 /* Build 226: a saved vision that still holds a pick is one tap away, even with an empty service (the engine guides, it never blocks).
    Her vision shows each service with its own Add, so nothing is lost. With no picks left (Build 232) the first-time steps below lead. */
 if(v.saved && !progress.ready && savedPicks(v).length){paint('offerings','',true);root.scrollTo?.(0,0);return;}
 if(finishedService(v) && progress.next){openService(progress.next);return;}
 const hint=currentPickHint(progress);
 if(hint){
  /* In a hybrid facial the missing half is on the other shelf: take her there. */
  if(hint.shelf){filter.shelf=hint.shelf;redraw();root.scrollTo?.(0,0);return}
  const closed=hint.target?.closest('details:not([open])');
  if(closed && !hint.target.matches('summary'))closed.open=true;
  hint.target?.focus();
  host.toast(hint.message);return;
 }
 if(!progress.total){
  if(stage!=='define')paint('define','');
  page.querySelector('[data-v-action="status-add"]')?.focus();
  host.toast('Tap + on a service to include it in your vision.');
  return;
 }
 if(!progress.ready){
  openService(progress.next);return;
 }
 if(!host.canWrite())return;
 /* Review her choices before lighting Candle 01. */
 root.MMEmber.learn(host,'build');
 paint('offerings','');root.scrollTo?.(0,0);
 const heading=page.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}
function paint(next,id,back=false,keepScroll=false){
 const v=M.vision();if(!stages.includes(next))next='welcome';
 if(next!=='facialDiscovery')filter.replacing=null; /* Build 159: Replace ends when she leaves the shelf */
 /* In the workspace the list of services is home (Build 42): no welcome page in front of it, and an empty vision returns to it. */
 if(workspace && (next==='welcome'||next==='service'))next='define';
 /* A service's kinds of treatment are on its one Discover screen now (Build 51); the page between is gone from the Services tab. */
 if(next==='treatments')next=workspace && facial?'discover':v.services.some(s=>s.id===id && s.inVision && !s.group && s.treatments?.length)?'treatments':'define';
 if(next==='offerings' && !v.services.some(s=>s.inVision) && !savedPicks(v).length)next='define';
 /* Build 232 (the founder: "if nothing is there it goes to facial initial loading screen"): a vision with no picks left has
    nothing to review. She starts the service again on its first screen, never on an empty "My service vision". A vision
    that still has a pick keeps its page, with Add on the empty service. This replaces the Build 226 reading of the same report. */
 if(workspace && facial && !collectionEdit && next==='offerings' && !savedPicks(v).length){
  const first=v.services.find(s=>s.inVision && s.id===v.buildProgress.next) || v.services.find(s=>s.inVision);
  if(first){next=first.id==='skin'?'facialApproach':'discover';id=first.id;back=false;adjustingService=''}
 }
 /* In the Services tab every service's products open in the Facials look (Build 48); the older screens stay for the collection editor. */
 if(workspace && facial && !collectionEdit && ['personalize','workspace'].includes(next))next='discover';
 if(next==='discover'){
  const s=M.serviceOf(v,id);
  if(!s)next='define';
  else if(s.id==='skin')next=filter.path?'facialDiscovery':'facialApproach';
  else id=s.id;
 }
 if(next==='facialDiscovery' && !['hands-on','device-assisted','hybrid'].includes(filter.path))next='facialApproach';
 if(['facialApproach','facialDiscovery'].includes(next)){
  if(!facial || !v.services.some(s=>s.id==='skin'))next='define';
  else id='skin';
 }
 if(next==='value'&&!v.pricing.items.some(row=>row.key===id))next='prices';
 if(['service','menuCategory'].includes(next)&&!v.services.some(s=>s.id===id))next=next==='service'?'define':'prices';
 if(['personalize','workspace','ownedChoice','customChoice','model','compare'].includes(next)){
  const target=M.find(v,id) || (next==='ownedChoice' && M.serviceOf(v,id));
  id=target?id:M.productTargets(v)[0]?.id||'';
 }
 if(next==='offerings' && stage!=='offerings' && page)visionReturn={stage,active,scroll:root.scrollY,query,priceFilter,openBrands:Array.from(page.querySelectorAll('[data-device-brand][open]'),el=>el.dataset.deviceBrand)};
 if(active!==id){query='';priceFilter='';catalogScroll=0;serviceFilter.brand='';serviceFilter.kind=''}
 const same=stage===next&&page&&page.isConnected;
 if(stage==='celebrate'&&next!=='celebrate')leaveCeremony();
 stage=next;active=id||'';persistNav();
 if(stage==='offerings'||stage==='define')adjustingService='';
 const savedReview=stage==='offerings' && (v.saved || v.buildProgress.ready);
 layer.classList.toggle?.('mm-saved-review',savedReview);
 layer.classList.toggle?.('mmc-ceremony-mode',stage==='celebrate');
 host.setSegs(layer,(stage==='celebrate'||savedReview||menuEntry||collectionEdit||stage==='myMenu')?0:3,['welcome','kits','kitPreview','define','treatments','service'].includes(stage)?0:(['facialApproach','facialDiscovery','discover','workspace','ownedChoice','customChoice','personalize','products','model','compare'].includes(stage))?1:stage==='review'||stage==='celebrate'?3:2);
 const tag=layer.querySelector('.c-flow-tag');
 if(tag){
  const previewable=['facialApproach','facialDiscovery','discover','define','treatments','service','workspace','ownedChoice','customChoice','model','compare','personalize','products','review','prices','value','menuCategory'].includes(stage);
  if(workspace && !['myMenu','celebrate','offerings'].includes(stage)){
   tag.textContent='';
   /* Back beside the forward button (the founder, Build 67): she can step to the service before this one, not only onward. */
   if(!workspace.querySelector('.mmv-vision-pill'))workspace.insertAdjacentHTML('beforeend','<button type="button" class="mmv-pill-back" data-pill-back hidden><span aria-hidden="true">‹</span></button>'+C.emberButton('Start my vision','Choose your first service',''));
  }else{
   workspace?.querySelector('.mmv-pill-back')?.remove();
   workspace?.querySelector('.mmv-vision-pill')?.remove();
   tag.innerHTML=(savedReview||stage==='celebrate'||stage==='myMenu')?'':collectionEdit?'My collection':previewable?'<button type="button" class="mmv-vision-link" data-vision-preview aria-label="My collection">My collection</button>':'Your vision';
  }
 }
 const selectionWorkspace=Boolean(workspace && ['define','kits'].includes(stage));
 if(workspace){
  const toolbar=workspace.querySelector('.c-flow-top');
  let back=toolbar.querySelector('.mmv-nav-back');
  const backTo=adjustingService?['offerings','Back to my vision']:{kits:['define','Back to services'],treatments:['define','Back to services'],facialApproach:['define','Back to services'],facialDiscovery:finishedService(v)?['define','Back to services']:inBrand()?['brands','All brands']:['facialApproach','Change approach'],discover:stage==='discover'?discoverOrigin():null}[stage];
  if(backTo && !back){
   back=root.document.createElement('button');
   back.type='button';
   back.className='mmv-nav-back';
   back.textContent='‹';
   back.addEventListener('click',()=>goBack(back.dataset.destination));
   toolbar.prepend(back);
  }
  if(backTo){
   back.dataset.destination=backTo[0];back.setAttribute('aria-label',backTo[1]);back.title=backTo[1];
  }else if(back)back.remove();
 }
 const html=stage==='myMenu'?treatmentMenu.render(v):
   stage==='offerings'?root.MMFacialDraft.menu(v,C,...visionWorld(v),{workspace:!!workspace,practiceName:host.guide().practiceName,candle:host.candle(v.completionMode!=='draft'&&!!v.buildProgress.ready,'is-mini'),owned:ownedPicks(v),flash}):stage==='facialApproach'?facial.approach():
   stage==='facialDiscovery'?facial.discovery(v,filter):stage==='discover'?facial.serviceDiscovery(v,active,serviceFilter):V.render(stage,v,active,productBrand,modelId,reviewSection,!!collectionEdit,selectionWorkspace);
 if(same&&keepScroll){
  const top=page.scrollTop,rail=page.querySelector('.mmv-rail'),left=rail?.scrollLeft||0,focus=root.document.activeElement;
  const target=focus?.dataset?.vAction, field=focus?.dataset?.vField, targetId=focus?.dataset?.vId;
  const openDetails=Array.from(page.querySelectorAll('details[open]')).map(d=>d.querySelector('summary')?.textContent);
  page.innerHTML=html;page.scrollTop=top;
  const nr=page.querySelector('.mmv-rail');if(nr)nr.scrollLeft=left;
  page.querySelectorAll('details').forEach(d=>{if(openDetails.includes(d.querySelector('summary')?.textContent))d.open=true});
  if(target||field){const found=Array.from(page.querySelectorAll(target?'[data-v-action]':'[data-v-field]')).find(b=>(target?b.dataset.vAction===target:b.dataset.vField===field)&&b.dataset.vId===targetId);if(found&&!found.disabled)found.focus({preventScroll:true});else if(target?.startsWith('unpick-'))(page.querySelector('.mmv-chosen summary')||page.querySelector('[data-v-field=target]'))?.focus({preventScroll:true})}
 }else{
  // A rapid next/back action must not leave an exiting page in front of the current one.
  Array.from(body.children).forEach(x=>{if(x!==page)x.remove()});
  page=host.swap(body,html,back);page.classList.add('mmv-page');
  if(workspace && !same)root.scrollTo?.(0,0);
  if(stage==='celebrate'){
   page.classList.add('mmc-ceremony-page');leaveCeremony();
   disposeCeremony=root.MMCandleCeremony.mount(page,layer,host);
   page.querySelector('h1')?.focus({preventScroll:true});
  }
 }
 const inspect=page.querySelector('.fd-inspect[data-v-action="offer-detail"],.fd-inspect[data-v-action="facial-device-detail"]');
 if(inspect && !filter.replacing){
  root.MMEmber.controlHint(host,'details','Tap a photo or name for details. Tap + to add it to your picks.',inspect,inspect.closest('.fd-items,.fd-device-list'));
 }
 updateVisionCount(v);
 if(stage==='personalize')applyFilters();
 /* Equipment opens on its first brand, so the page is never a stack of closed rows (Build 44). After that her own opening and closing stands. */
 if(stage==='facialDiscovery' && !filter.devicesSeen){
  const first=page.querySelector('[data-device-brand]');
  if(first){filter.devicesSeen=true;if(!page.querySelector('[data-device-brand][open]'))first.open=true}
 }
}
/* Inside a skincare brand, Back means the list of brands; anywhere else in Discover it means the approach. */
/* The facial shelf on screen: the one she switched to, else the one her approach starts on. */
function facialShelf(){return filter.shelf||(filter.path==='device-assisted'?'equipment':'skincare')}
function inBrand(){return !!filter.brand && facialShelf()==='skincare'}
function goBack(destination){
 if(destination==='brands'){
  const previous=filter.brand;filter.brand='';filter.category='';filter.batch=filter.brandBatch||1;
  paint('facialDiscovery','skin',true);
  const origin=Array.from(page.querySelectorAll('.fd-brand')).find(b=>b.dataset.vId===previous);
  if(origin){origin.focus({preventScroll:true});origin.scrollIntoView({block:'nearest'});}
  return;
 }
 if(destination==='treatments'){paint('treatments',discoverOrigin()[2],true);return}
 paint(destination,'',true);
}
function movePref(delta){
 const v=M.vision(),ts=M.productTargets(v),i=ts.findIndex(x=>x.id===active),n=i+delta;
 if(i<0){paint('prices','',true);return}
 if(n<0)paint('define','',true);else if(n>=ts.length)paint(workspace?'offerings':'prices','');else paint('workspace',ts[n].id,delta<0);
}
function modelImpact(modelId){
 const v=M.vision(), x=M.find(v,active), group=M.group(v,x);
 const brand=group?.brands.find(b=>b.systems.some(o=>o.id===modelId));
 if(!brand)return;
 const model=brand.systems.find(o=>o.id===modelId), fit=host.fit(group.need,modelId);
 if(!fit)return;
 const guide=host.guide(), vm=root.MMVisionMoney, pref=M.preference(v,x);
 const need=guide.shop.needs.find(n=>n.id===group.need);
 const answer=fit.reason==='over'?vm.note('thoughtful',C.money(fit.over)+' over your opening budget of '+C.money(guide.money.capital)+', based on known costs.'):
  fit.reason==='quote'?vm.note('attention',C.e(brand.name)+' prices this model by quote.'+
   (need?.buy?.estimate!=null?' Your estimate for '+C.e(need.title)+' is '+C.money(need.buy.estimate)+'.':' You can record your own estimate for this treatment.')) : vm.fitDetail(fit);
 const sheet=host.openSheet(model.name,'<div class="vm-card mmv-impact-options"><h2>'+C.e(model.name)+'</h2>'+answer+
  '<button class="mmv-primary" data-impact="keep" '+(pref.owned&&!pref.systems.includes(modelId)?'disabled':'')+'>Keep it in my vision</button>'+
  '<button class="mmv-button" data-impact="later">Plan treatment for later</button>'+
  (need?'<button class="mmv-button" data-impact="estimate">Add my estimate or supplier quote</button>':'')+
  (guide.money.capital==null?'<button class="mmv-button" data-impact="budget">Add my opening budget</button>':'')+
  C.source(brand.source,'Visit '+brand.name)+'</div>');
 const revision=host.revision();
 sheet.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-impact]');if(!button||button.disabled)return;
  if(revision!==host.revision()||!host.canWrite()){host.toast('Your plan changed. Reopen this model to see its current impact.');return}
  button.disabled=true;
  host.closeThen(sheet,()=>{
   const choice=button.dataset.impact;
   if(choice==='estimate')return vm.planning(host,group.need,redraw);
   if(choice==='budget')return vm.investment(host,redraw);
   if(choice==='later'){
    const method=x.id===x.service?'setIntent':'setTreatmentIntent';
    return vm.preview(host,'Plan '+x.name+' for later',p=>host.G[method](p,host.knowledge,x.id,'later',host.today()),redraw);
   }
   if(!pref.systems.includes(modelId))prefAction('system',modelId);
   host.toast('Kept in your vision.');redraw();
  });
 });
}
/* Build 158: a sheet can refresh the tab while it is open, so this page may no longer be on screen. Then the tab is drawn again from her plan. */
function redraw(){if(page && !page.isConnected && host.refresh){host.refresh();return}paint(stage,active,false,true)}
function revealVision(){
 const binding=page?.querySelector('.vf-binding');
 if(!binding)return;
 binding.classList.add('vf-arriving');
 binding.querySelector('.vf-ember')?.focus({preventScroll:true});
}
function quickState(button,saved){
 button.setAttribute('aria-pressed',String(saved));
 button.textContent=saved?'✓':'+';
 button.setAttribute('aria-label',(saved?'Remove ':'Add ')+button.dataset.name+(saved?' from ':' to ')+button.dataset.destination);
}
function dependencyMessage(id){
 const offers=host.menuDependents(id);
 return offers.length?'Used by '+offers.map(o=>o.label).join(', ')+'. Removing it will flag the missing item in your menu.':'';
}
function toggleFacialItem(id,button,confirmed=false){
 if(!host.canWrite())return;
 const wasCollected=button.getAttribute('aria-pressed')==='true';
 if(wasCollected && !confirmed){
  const warning=dependencyMessage(id);
  if(warning){guarded('Remove this product?',warning,'Remove product',()=>toggleFacialItem(id,button,true));return}
 }
 const service=browsing();
 const updated=M.write('collect',id,wasCollected?null:{service,state:'interested'});
 const collected=!!host.collectState(id);
 // An older preference has no collectState entry. Its removal also has to release the old pick.
 const stillInCollection=wasCollected && updated.collection.byService[service]?.items.some(item=>item.id===id);
 if(collected===wasCollected || stillInCollection){host.toast('Your collection could not be updated.');return}
 if(!button.classList.contains('fd-plus')){
  button.setAttribute('aria-pressed',String(collected));button.textContent=facial.collectLabel(collected);
 }
 for(const quick of page.querySelectorAll('.fd-plus'))if(quick.dataset.vId===id)quickState(quick,collected);
 if(collected)ensureInVision(service,stage==='discover'?facial.serviceItems(M.vision(),service).products.find(i=>i.id===id)?.part:'');
 updateVisionCount(M.vision());
}
/* Build 159: open a pick where it lives, on its brand and type (the pencil's old job; "See other" in the ⋯ sheet). */
function editPick(id,brand,type,part){
 const service=M.vision().services.find(s=>s.id===id && s.inVision);
 if(!service || !host.canWrite())return;
 adjustingService=id;
 if(id==='skin' && workspace && facial && filter.path){
  filter.shelf=type==='device'?'equipment':'skincare';filter.brand=type==='device'?'':brand;filter.category=type==='device'?'':type;filter.batch=1;
  paint('facialDiscovery',id);
 }else{
  serviceFilter.brand=brand;serviceFilter.kind=part && part!==id?part:'';
  openService(id);
 }
 root.scrollTo?.(0,0);
}
/* What she already owns among her picks: a product through its opening inventory record (the same "I own this" Money
   uses), a machine through her device preference or Money's "I own this" on its need. */
function ownedPicks(v){
 const g=host.guide(),mine=new Set();
 for(const i of host.G.selectInventorySummary?.(g)?.items||[])if(i.owned && String(i.id).startsWith('vision:'))mine.add(String(i.id).slice(7));
 let plan=null;host.change(p=>{plan=p;return null},true);
 for(const item of savedPicks(v)){
  if(item.kind!=='system' || !item.need)continue;
  const need=(g.shop?.needs||[]).find(n=>n.id===item.need),first=(plan?.prefer?.[item.need]?.systems||[])[0];
  if(item.state==='owned' || (need?.state==='owned' && !need.providedBy && first===item.id))mine.add(item.id);
 }
 return mine;
}
/* "I already own this": a product joins her opening inventory as hers (Money: You already own, $0); a machine is
   recorded as hers the way Services always has. Off takes it back. Returns whether her plan now says what she asked. */
function setPickOwned(item,on){
 if(!host.canWrite())return false;
 const G=host.G,K=host.knowledge,D=host.today();
 if(item.kind==='system'){
  if(!item.need)return false;
  host.change(p=>{
   if(on)return G.setPreference(p,K,item.need,{systems:[item.id,...(p.prefer?.[item.need]?.systems||[]).filter(x=>x!==item.id)],owned:true},D);
   let next=G.setPreference(p,K,item.need,{owned:false},D);
   if(next.buy?.[item.need]?.status==='owned' && G.unownNeed)next=G.unownNeed(next,K,item.need,D);
   return next;
  });
 }else{
  if(on && item.state!=='planned')M.write('collect',item.id,{state:'planned'});
  host.openInventory();
  host.editInventory('vision:'+item.id,{owned:on,whereStatus:on?'at_home':'still_need'});
 }
 return ownedPicks(M.vision()).has(item.id)===on;
}
function openPickSheet(id,serviceId){
 const v=M.vision(),item=savedPicks(v).find(p=>p.id===id);if(!item)return;
 const service=v.services.find(s=>s.id===serviceId);
 const replace=serviceId==='skin' && item.kind==='product' && workspace && facial && filter.path?'type':'browse';
 const sheet=host.openSheet(item.name,root.MMFacialDraft.pickSheet(C,item,{owned:ownedPicks(v).has(id),replace,serviceName:service?.name||'',
  ownable:item.kind!=='system' || (!!item.need && item.state!=='committed')}),'compact');
 sheet.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-pick-act]');if(!button)return;
  const act=button.dataset.pickAct,current=savedPicks(M.vision()).find(p=>p.id===id);
  if(!current){host.close?.();return}
  if(act==='own'){
   const on=button.getAttribute('aria-checked')!=='true';
   if(!setPickOwned(current,on)){host.toast('That did not save. Try again.');return}
   button.setAttribute('aria-checked',String(on));redraw();
   host.toast(on?'Marked as yours. Money will not count it as a purchase.':'No longer marked as yours.');
   return;
  }
  host.closeThen(sheet,()=>{
   if(act==='replace')startReplace(current);
   else if(act==='browse')editPick(serviceId,current.brand||'',current.kind==='system'?'device':current.category||'',current.part||'');
   else if(act==='remove')removePick(current,service?.name||'your vision');
  });
 });
}
/* Replace (the founder): the Facials shelf with its type chips and brands, opened on this product's type across every
   brand. Replace swaps it in the same spot, and her menu's treatments that used the old one use the new one. */
function startReplace(item){
 if(!host.canWrite())return;
 const tags=C.productTags(item);
 adjustingService='skin';
 filter.shelf='skincare';filter.brand='';filter.batch=1;
 filter.category=tags.includes('enzyme')?'enzyme':item.category||tags[0]||'';
 filter.replacing={id:item.id,name:item.name};
 paint('facialDiscovery','skin');root.scrollTo?.(0,0);
}
function swapPick(p,oldId,newId){
 const G=host.G,K=host.knowledge,D=host.today(),was=(p.collect||{})[oldId];
 let next=G.collect(p,K,newId,{service:'skin',state:was?.state||'interested'},D);
 if(!next.collect?.[newId])return p;
 next=G.collect(next,K,oldId,null,D);
 if(next.collect?.[oldId])return p;
 const at=Object.keys(p.collect||{}).indexOf(oldId);
 if(at>=0){
  const order=Object.keys(next.collect).filter(k=>k!==newId);order.splice(Math.min(at,order.length),0,newId);
  next={...next,collect:Object.fromEntries(order.map(k=>[k,next.collect[k]]))};
 }
 for(const o of next.offerings||[]){
  if(!(o.uses||[]).includes(oldId))continue;
  next=G.setOffering(next,K,{id:o.id,uses:[...new Set(o.uses.map(u=>u===oldId?newId:u))],upgrades:(o.upgrades||[]).map(u=>u.use===oldId?{...u,use:newId}:u)},D);
 }
 return next;
}
function replaceWith(newId){
 const r=filter.replacing;if(!r || !host.canWrite() || newId===r.id)return;
 const name=host.discover({service:'skin'}).items.find(i=>i.id===newId)?.name||'your pick';
 const write=p=>swapPick(p,r.id,newId);
 const saved=root.MMConnected?.undoable?root.MMConnected.undoable('Replaced with '+name,write):(host.change(write),true);
 if(!saved || !savedPicks(M.vision()).some(p=>p.id===newId)){host.toast('That swap did not save. Try again.');return}
 filter.replacing=null;flash=newId;
 paint('offerings','',true);
 const row=page.querySelector('.fa-done-row[data-done-id="'+root.CSS.escape(newId)+'"]');
 row?.scrollIntoView({block:'center'});
 setTimeout(()=>{flash='';row?.classList.remove('is-replaced')},1700);
}
/* Remove from her vision with Undo. A product her menu uses says what it affects first. A machine she ordered or
   received lives in its planner, so that is where it opens. */
function removePick(item,where){
 if(!host.canWrite())return;
 const G=host.G,K=host.knowledge,D=host.today(),id=item.id;
 const write=item.kind==='product'?p=>G.collect(p,K,id,null,D):
  ['shortlisted','preferred'].includes(item.state) && item.need?p=>{
   const selected=p.prefer?.[item.need]?.systems||[];
   let next=selected.includes(id)?G.setPreference(p,K,item.need,{systems:selected.filter(x=>x!==id)},D):p;
   if(next.compare?.[item.need]?.[id])next=G.setCandidate(next,K,item.need,id,null,D);
   return next;
  }:null;
 if(!write){if(item.need)host.openNeed(item.need);return}
 const go=()=>{
  const done=root.MMConnected?.undoable?root.MMConnected.undoable('Removed '+item.name+' from '+where,write):(host.change(write),true);
  redraw();
  if(!done || savedPicks(M.vision()).some(p=>p.id===id))host.toast('Review this item in its planner.');
 };
 const warning=dependencyMessage(id);
 if(warning)guarded('Remove '+item.name+'?',warning,'Remove',go);else go();
}
function prefAction(cmd,id){
 const v=M.vision(),x=M.find(v,active);if(!x)return;
 const g=M.group(v,x),p=M.preference(v,x);
 const finish=()=>{if(stage==='products' && cmd==='brand' && id===productBrand)paint('personalize',active);else redraw()};
 if(cmd==='brand'){
  const b=g?.brands.find(b=>b.id===id);if(!b)return;
  if(p.brands.includes(id)&&p.offers.some(o=>b.offers.some(r=>r.id===o))){
   guarded('Remove this brand?','Its saved package preferences will also be removed from this treatment. Existing purchases stay in your plan.','Remove brand',()=>{M.updatePref(x.id,{brands:M.toggle(p.brands,id)});finish()});return;
  }
  M.updatePref(x.id,{brands:M.toggle(p.brands,id)});
 }else if(cmd==='offer'){
  if(!g?.brands.some(b=>p.brands.includes(b.id)&&b.offers.some(o=>o.id===id)))return;
  M.updatePref(x.id,{offers:M.toggle(p.offers,id)});
 }else if(cmd==='system'){
  const b=g?.brands.find(b=>b.systems.some(s=>s.id===id));if(!b)return;
  if(p.owned){host.toast('This system is recorded as yours. Only remove ownership if that record was incorrect. Compare other systems in Build.');return}
  const next=p.systems.includes(id)?[]:[id];
  M.updatePref(x.id,{systems:next,brands:p.brands.includes(b.id)?p.brands:[...p.brands,b.id],owned:false,other:next.length?'':p.other});
 }else if(cmd==='reuse'){
  const from=M.find(v,id);if(!from||!g||M.group(v,from)?.key!==g.key)return;
  const next=M.preference(v,from).brands;
  if(p.offers.length){guarded('Reuse these brands?','Packages that no longer belong to the chosen brands will be removed from this treatment.','Reuse brands',()=>writeAndRedraw(()=>M.updatePref(x.id,{brands:next})));return}
  M.updatePref(x.id,{brands:next});
 }else if(cmd==='inherit'){
  if(!x.picks?.own||g?.kind!=='skincare')return;
  guarded('Use shared preferences?','This treatment will follow the shared choices rather than its own saved preferences.','Use shared preferences',()=>writeAndRedraw(()=>M.write('setPreference',x.id,null)));return;
 }else if(cmd==='later'){
  M.updatePref(x.id,{later:!p.later});
 }else if(cmd==='owned'){
  if(!g||g.kind!=='device')return;
  if(p.owned){
   guarded('Correct ownership?','Only remove this ownership record if it was incorrect. Existing orders and spending stay in your plan.','Remove ownership',()=>writeAndRedraw(()=>M.updatePref(x.id,{owned:false})));return;
  }
  if(p.systems.length!==1&&!p.other.trim()){host.toast('Name the exact model you own first.');return}
  guarded('Already yours?','Record the named system as yours. This may remove an unnecessary new-purchase need from your plan.','Record ownership',()=>writeAndRedraw(()=>M.updatePref(x.id,{owned:true})));return;
 }
 finish();
}
// Presentation order only, saved with the other device preferences.
function moveService(id,target){
 const ids=[...page.querySelectorAll('.fa-world-done[data-world]')].map(el=>el.dataset.world);
 const from=ids.indexOf(id);
 if(!host.canWrite()||from<0||target<0||target>=ids.length||target===from)return;
 ids.splice(from,1);ids.splice(target,0,id);
 host.keep('vision:order',ids.join(','));
 redraw();
 page.querySelector('[data-world="'+root.CSS.escape(id)+'"] .fa-done-head')?.focus();
}
let gesture=null,revealed=null,hold;
layer.addEventListener('dragstart',ev=>{if(ev.target.closest('.fa-done-head'))ev.preventDefault()});
function cancelGesture(){
 clearTimeout(hold);
 if(gesture?.drag)page.querySelector('.vision-drop')?.classList.remove('vision-drop');
 gesture?.row.classList.remove('is-moving');
 gesture=null;
}
function revealRow(row){
 if(revealed){
  revealed.classList.remove('is-revealed');
  const button=revealed.querySelector('.fa-swipe-action');button.tabIndex=-1;button.setAttribute('aria-hidden','true');
 }
 revealed=row;
 if(row){
  row.classList.add('is-revealed');
  const button=row.querySelector('.fa-swipe-action');button.tabIndex=0;button.removeAttribute('aria-hidden');
 }
}
layer.addEventListener('keydown',()=>{delete layer.dataset.pointerInput},true);
layer.addEventListener('pointerdown',ev=>{
 layer.dataset.pointerInput='true';
 cancelGesture();
 const row=ev.target.closest('.fa-swipe');
 // The first demonstration is illustrative, including on touchscreens.
 if(row?.matches('.fa-service-pick') && document.querySelector('.et.is-on[data-et-step=swipe]'))return;
 if(revealed && revealed!==row)revealRow(null);
 gesture=row && ev.isPrimary && ev.button===0?{row,x:ev.clientX,y:ev.clientY,id:ev.pointerId}:null;
 if(gesture && ev.target.closest('.fa-done-head') && page.querySelectorAll('.fa-world-done').length>1){
  hold=root.setTimeout(()=>{
   if(!gesture || !row.isConnected)return;
   gesture.drag=true;row.classList.add('is-moving');host.buzz?.(18);
   row.setPointerCapture(ev.pointerId);
  },450);
 }
});
layer.addEventListener('pointermove',ev=>{
 if(!gesture||ev.pointerId!==gesture.id)return;
 if(!gesture.drag && Math.hypot(ev.clientX-gesture.x,ev.clientY-gesture.y)>9)clearTimeout(hold);
 if(gesture.drag){
  const target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.fa-world-done');
  page.querySelector('.vision-drop')?.classList.remove('vision-drop');
  target?.classList.add('vision-drop');
 }
});
layer.addEventListener('touchmove',ev=>{if(gesture?.drag && ev.cancelable)ev.preventDefault()},{passive:false});
layer.addEventListener('pointercancel',cancelGesture);
let swipedRow=null;
layer.addEventListener('pointerup',ev=>{
 if(!gesture || gesture.id!==ev.pointerId)return;
 const {row,x,y,drag}=gesture;cancelGesture();
 if(drag){
  const target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.fa-world-done');
  page.querySelector('.vision-drop')?.classList.remove('vision-drop');
  if(target)moveService(row.closest('[data-world]').dataset.world,[...page.querySelectorAll('.fa-world-done')].indexOf(target));
  return;
 }
 const dx=ev.clientX-x;
 if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(ev.clientY-y)*1.4){
  swipedRow=row;
  if(row.closest('.fa-world-done') && dx < -row.offsetWidth*.64){
   revealRow(null);changeService(row.closest('[data-world]').dataset.world,'remove');
  }else revealRow(dx<0?row:null);
  root.setTimeout(()=>{if(swipedRow===row)swipedRow=null},0);
 }
});
layer.addEventListener('keydown',ev=>{if(ev.key==='Escape' && revealed){const row=revealed;revealRow(null);row.querySelector('.fa-dismiss,.fa-done-head')?.focus();}});
layer.addEventListener('click',ev=>{
 if(swipedRow && swipedRow.contains(ev.target)){ev.preventDefault();return}
 if(workspace && ev.target.closest('[data-open-vision]')){
  continueOn();return;
 }
 if(workspace && ev.target.closest('[data-pill-back]')){
  const to=previousStep();
  if(to.vision)paint('offerings','',true);else if(to.service)openService(to.service.id);else paint('define','');
  root.scrollTo?.(0,0);return;
 }
 if(ev.target.closest('[data-vision-preview]')?.hasAttribute?.('data-vision-preview')){
  const shelfState={batch:1,category:'',layout:'list'};
  const savedShelf=()=>facial?.savedSkincare(shelfState,stage==='facialDiscovery' || (stage==='discover' && active==='micro'));
  const snapshot=()=>{
   const v=M.vision(), picks=savedPicks(v);
   const skinIds=new Set((facial?.collectedProducts()||[]).map(item=>item.id));
   const other=picks.filter(item=>!skinIds.has(item.id));
   const more=other.length?'<section class="mj-section"><h3>Other saved picks</h3><ul>'+other.map(item=>'<li class="mmv-treatment-choice">'+C.pic(item)+'<span>'+C.e(item.name||'Unavailable item')+'</span></li>').join('')+'</ul></section>':'';
   return V.collection(v,savedShelf()+more);
  };
  const sheet=host.openSheet('My collection',snapshot(),true);
  const contents=sheet.querySelector('.c-sheet-body');
  function refreshShelf(focusOn){
   updateVisionCount(M.vision());
   const section=contents.querySelector('.fd-saved');
   const expanded=new Set(Array.from(section.querySelectorAll('.fd-saved-item[open]'),d=>d.dataset.savedId));
   section.outerHTML=savedShelf()||'';
   const shelf=contents.querySelector('.fd-saved');
   if(shelf)shelf.querySelectorAll('.fd-saved-item').forEach(d=>{d.open=expanded.has(d.dataset.savedId)});
   (shelf?.querySelector(focusOn)||contents.querySelector('.fd-collection-back'))?.focus({preventScroll:true});
  }
  sheet.addEventListener('submit',event=>{
   const form=event.target.closest('.fd-custom-product form');if(!form)return;
   event.preventDefault();if(!host.canWrite())return;
   const saved=collectOwnProduct('skin',form);
   if(saved){shelfState.category='';refreshShelf(form.dataset.ownId?'.fd-saved-item[data-saved-id="'+root.CSS.escape(saved)+'"] summary':'.fd-own-add summary')}
  });
  sheet.addEventListener('change',event=>{
   const select=event.target.closest('[data-product-state]');if(!select||!host.canWrite())return;
   const id=select.dataset.productState;M.write('collect',id,{state:select.value});
   if(host.collectState(id)?.state!==select.value)host.toast('Your product could not be updated.');
   refreshShelf('[data-product-state="'+root.CSS.escape(id)+'"]');
  });
  sheet.addEventListener('click',event=>{
   const item=event.target.closest('[data-v-action]');if(!item)return;
   const {vAction:cmd,vId:id}=item.dataset;
   if(cmd==='remove-collected'){
    host.confirmSheet({title:'Remove this product?',message:dependencyMessage(id)||'Treatments that use it will flag the missing product.',acceptLabel:'Remove product',cancelLabel:'Keep product'},ok=>{
     if(!ok||!host.canWrite())return;
     const result=M.write('collect',id,null);
     if(result.collection.byService.skin?.items.some(i=>i.id===id)){host.toast('The product could not be removed.');return;}
     refreshShelf('.fd-saved-item:not([hidden]) summary');
    });return;
   }
   if(cmd==='draft-facial'){
    host.closeThen(sheet,()=>{host.keep('menu:add','skin');enterMyMenu()});return;
   }
   if(cmd==='collection-category'||cmd==='collection-layout'){
    if(cmd==='collection-category'){shelfState.category=id;shelfState.batch=1;}
    else shelfState.layout=id;
    refreshShelf('[data-v-action="'+cmd+'"][aria-pressed="true"]');
    return;
   }
   if(cmd==='collection-more'){
    const section=item.closest('.fd-saved');
    const hidden=Array.from(section.querySelectorAll('.fd-saved-item[hidden]'));
    shelfState.batch++;
    hidden.slice(0,facial.pageSize).forEach(d=>{d.hidden=false});
    hidden[0]?.querySelector('summary').focus();
    if(hidden.length<=facial.pageSize)item.remove();
    return;
   }
   const targetStage={'menu-category':'menuCategory','collection-compare':'compare','collection-edit':'workspace'}[cmd];
   if(!targetStage)return;
   const targetId=cmd==='menu-category'?M.find(M.vision(),id)?.service:id;
   if(!targetId)return;
   const scrollTop=contents.scrollTop;
   const collapsed=new Set(Array.from(contents.querySelectorAll('details[data-intent]:not([open])'),d=>d.dataset.intent));
   const expandedProducts=new Set(Array.from(contents.querySelectorAll('.fd-saved-item[open]'),d=>d.dataset.savedId));
   sheet._render=()=>{
    sheet._render=null;
    contents.innerHTML=snapshot();
    contents.querySelectorAll('details[data-intent]').forEach(d=>{if(collapsed.has(d.dataset.intent))d.open=false});
    contents.querySelectorAll('.fd-saved-item').forEach(d=>{d.open=expandedProducts.has(d.dataset.savedId)});
    const rows=Array.from(contents.querySelectorAll('[data-v-action]'));
    const focus=rows.find(row=>row.dataset.vId===id&&row.dataset.vAction===cmd)||
     rows.find(row=>row.dataset.vId===id)||contents.querySelector('[data-act="close"]');
    const section=focus.closest('details');
    if(section)section.open=true;
    contents.scrollTop=scrollTop;
    focus.focus({preventScroll:true});
    focus.scrollIntoView({block:'nearest'});
   };
   sheet._then=()=>{redraw();layer.querySelector('[data-vision-preview]')?.focus({preventScroll:true})};
   open(host,{collectionEdit:{stage:targetStage,id:targetId}});
  });return;
 }
 const b=ev.target.closest('[data-v-action]');
 const link=!b && ev.target.closest('.mmv-brand a.mmv-source');
 if(link && stage==='personalize' && page.contains(link)) {
  const brand=link.closest('.mmv-brand').querySelector('[data-v-action="brand"]').dataset.vId;
  const brandReturn={service:active,brand,list:!!host.recall('candle01:list'),sample:host.isSample()};
  root.history.replaceState({...root.history.state,brandReturn},'');
  return;
 }
 if(root.history?.state?.brandReturn)root.history.replaceState({layer:root.history.state.layer},'');
 if(!b||b.disabled||!page?.contains(b)||busy)return;
 const cmd=b.dataset.vAction,id=b.dataset.vId||'';
 if(cmd==='order-up'||cmd==='order-down'){
  const from=[...page.querySelectorAll('.fa-world-done')].indexOf(b.closest('.fa-world-done'));
  moveService(id,from+(cmd==='order-up'?-1:1));return;
 }
 if(cmd==='quick-remove' && b.closest('.fa-world-done')){revealRow(null);changeService(id,'remove');return}
 if(stage==='offerings' && cmd==='review')reviewSection='pricing';
 /* Build 236: a pill in the row is her skin focus. A type she had picked stays only if that focus has it. */
 if(stage==='facialDiscovery' && cmd==='facial-focus'){
  setFocus(id);redraw();
  page.querySelector('.fd-type-options [aria-pressed=true]')?.focus({preventScroll:true});return;
 }
 if(stage==='facialDiscovery' && cmd==='facial-tag'){
  filter.category=id;filter.batch=1;redraw();
  page.querySelector('.fd-type-options [aria-pressed=true]')?.focus({preventScroll:true});return;
 }
 if(cmd==='finish-service-vision'){
  if(!host.canWrite())return;
  const before=M.vision();
  if(!before.buildProgress.ready){continueOn();return}
  const after=host.change(p=>host.G.completeServiceVision({knowledge:host.knowledge,answers:host.answers(),asOf:host.today(),progress:p},path),true).vision;
  if(after.completionMode!=='saved')return;
  host.syncMenuTab?.(true);
  if(before.saved){redraw();revealVision();host.toast('Vision updated');}
  else paint('celebrate','',false);
  root.scrollTo?.(0,0);return;
 }
 if(cmd==='menu-edit-from-vision'){host.keep('menu:edit',id);enterMyMenu();return}
 if(cmd==='ceremony-menu'||cmd==='ceremony-price'){
  const v=M.vision(),family=v.services.find(s=>s.inVision && s.intent==='open') || v.services.find(s=>s.inVision);
  if(family)host.keep('menu:first-family',family.id);
  enterMyMenu();return;
 }
 if(cmd==='review-menu'||cmd==='open-menu'){enterMyMenu();return}
 if(cmd==='ceremony-stay'){if(workspace){paint('offerings','',true);revealVision()}else exitWorkspace(()=>host.openServices('vision'));return}
 if(cmd==='review-requirements'){exitWorkspace(()=>host.visionRequirements(id));return}
 if(cmd==='edit-review-services'){exitWorkspace(()=>host.openServices('vision'));return}
 if(cmd==='vision-return'){
  const origin=visionReturn;visionReturn=null;
  paint(origin?.stage||'define',origin?.active||'',true);
  if(origin){
   query=origin.query;priceFilter=origin.priceFilter;if(stage==='personalize')applyFilters();
   for(const el of page.querySelectorAll('[data-device-brand]'))el.open=origin.openBrands.includes(el.dataset.deviceBrand);
   root.scrollTo?.(0,origin.scroll);
  }
  workspace?.querySelector('.mmv-vision-pill')?.focus({preventScroll:true});return;
 }
 if(cmd==='adjust-service'){
  const service=M.vision().services.find(s=>s.id===id && s.inVision);
  if(!service || !host.canWrite())return;
  /* Build 158: straight to what the service can use; Back returns to her vision. Now or later is a tap on its label. */
  adjustingService=id;openService(id);
  return;
 }
 if(cmd==='edit-pick'){editPick(id,b.dataset.brand||'',b.dataset.type||'',b.dataset.part||'');return}
 /* Build 159 (the founder): the ⋯ on a pick in her saved vision, and Replace on the Facials shelf. */
 if(cmd==='pick-menu'){openPickSheet(id,b.dataset.service||'');return}
 if(stage==='facialDiscovery' && cmd==='replace-with'){replaceWith(id);return}
 if(cmd==='replace-cancel'){filter.replacing=null;paint('offerings','',true);return}
 if(cmd==='world-add'){
  /* From her vision, straight to what that service can use. */
  openService(id);return;
 }
 if(cmd==='remove-vision-maker'){
  if(!host.canWrite())return;
  const [part,brand]=id.split('|'),v=M.vision(),x=M.find(v,part);if(!x)return;
  const had=M.preference(v,x).brands;if(!had.includes(brand))return;
  M.updatePref(x.id,{brands:had.filter(b=>b!==brand)});revealRow(null);redraw();
  host.toast('Removed from your vision.','Undo',()=>{
   if(!host.canWrite())return;
   const now=M.vision(),y=M.find(now,part);if(y)M.updatePref(y.id,{brands:[...new Set([...M.preference(now,y).brands,brand])]});
   redraw();
  });
  return;
 }
 if(cmd==='manage-device'){
  const device=savedPicks(M.vision()).find(p=>p.id===id);
  if(device?.need)host.openNeed(device.need);
  return;
 }
 if(cmd==='remove-vision-pick'||cmd==='remove-vision-service'){
  if(!host.canWrite())return;
  const service=cmd==='remove-vision-service', v=M.vision();
  const item=service?v.services.find(s=>s.id===id && s.inVision):savedPicks(v).find(p=>p.id===id);
  if(!item)return;
  const message=service?'This removes the service and its selected treatment choices from your vision. Your saved products and menu offers stay in your plan.':
    [dependencyMessage(id),item.kind==='system'?'This also removes its shortlist notes and comparison quote.':''].filter(Boolean).join(' ')||'Remove this product from your vision?';
  guarded('Remove '+item.name+'?',message,'Remove',()=>{
   if(!host.canWrite())return;
   if(service)M.intent(id,'remove');
   else if(item.kind==='product')M.write('collect',id,null);
   else {
    const current=savedPicks(M.vision()).find(p=>p.id===id);
    if(!current || !['shortlisted','preferred'].includes(current.state)){redraw();return}
    host.change(p=>{
     const selected=p.prefer?.[item.need]?.systems||[];
     let next=selected.includes(id)?host.G.setPreference(p,host.knowledge,item.need,{systems:selected.filter(model=>model!==id)},host.today()):p;
     if(next.compare?.[item.need]?.[id])next=host.G.setCandidate(next,host.knowledge,item.need,id,null,host.today());
     return next;
    });
   }
   revealRow(null);redraw();
   const remaining=service?M.vision().services.some(s=>s.id===id && s.inVision):savedPicks(M.vision()).some(p=>p.id===id);
   host.toast(remaining?'Review this item in its planner.':'Removed from your vision.');
   page.querySelector('.fa-add-service, [data-vision-preview]')?.focus({preventScroll:true});
  });
  return;
 }

 if(stage==='myMenu' && treatmentMenu.act(cmd,M.vision(),redraw,b))return;
 if(cmd==='vision-pick'){host.keep('menu:return',b.dataset.offering);host.showVisionPick(id);return}
 if(stage!=='myMenu' && ['customize-idea','new-offering','edit-offering'].includes(cmd)){
  if(cmd==='edit-offering')host.keep('menu:edit',id);
  enterMyMenu();return;
 }
 if(cmd==='customize-idea'){
  const idea=M.vision().services.filter(s=>s.inVision).flatMap(s=>host.menuSuggestions(s.id)).find(i=>i.id===id);
  if(idea)root.MMFacialDraft.open(host,{id:idea.accepted||undefined,service:idea.service,kind:idea.kind,idea:idea.accepted?undefined:idea,onSave:redraw});
  return;
 }
 if(cmd==='new-offering'||cmd==='edit-offering'){
  const saved=cmd==='edit-offering'?M.vision().offerings.find(o=>o.id===id):null;
  const service=saved?.service||page.querySelector('[data-offering-service]')?.value;
  if(service)root.MMFacialDraft.open(host,{id:saved?.id,service,kind:saved?.kind||id,onSave:()=>stage==='myMenu'?redraw():host.showTab('myMenu')});
  return;
 }
 if(stage==='facialApproach' && cmd==='facial-path'){
  if(!['hands-on','device-assisted','hybrid'].includes(id))return;
  if(host.canWrite())M.write('setApproaches','skin',id==='hybrid'?['hands-on','device-assisted']:[id]);
  filter.path=id;filter.shelf='';filter.openBrands=[];filter.devicesSeen=false;filter.brand='';filter.category='';filter.batch=1;
  host.keep('facials:browse',id);
  paint('facialDiscovery','skin');return;
 }
 if(stage==='facialDiscovery' && cmd==='facial-brand'){
  filter.brandBatch=filter.batch;filter.brand=id;filter.category='';filter.batch=1;paint(stage,active);
  const crumb=page.querySelector('.fd-brand-crumb button');
  crumb?.focus({preventScroll:true});page.querySelector('.fd-head')?.scrollIntoView({block:'start'});return;
 }
 if(stage==='facialDiscovery' && cmd==='facial-shelf'){
  if(!['skincare','equipment'].includes(id)||b.getAttribute('aria-pressed')==='true')return;
  if(id==='skincare')filter.openBrands=Array.from(page.querySelectorAll('[data-device-brand][open]'),el=>el.dataset.deviceBrand);
  filter.shelf=id;redraw();
  if(id==='equipment' && filter.openBrands?.length)for(const el of page.querySelectorAll('[data-device-brand]'))el.open=filter.openBrands.includes(el.dataset.deviceBrand);
  if(!b.closest('.fd-shelf-switch'))root.scrollTo?.(0,0);
  page.querySelector('.fd-shelf-switch [aria-pressed="true"]')?.focus({preventScroll:true});
  return;
 }
 if(stage==='facialDiscovery' && cmd==='facial-more'){
  const rows='.fd-brands > button, .fd-section > .fd-items > article';
  const previous=Number(b.dataset.shown);
  filter.batch++;redraw();
  const firstNew=page.querySelectorAll(rows)[previous];
  if(firstNew){
   if(!firstNew.matches('button'))firstNew.tabIndex=-1;
   firstNew.focus({preventScroll:true});
   firstNew.scrollIntoView({block:'nearest'});
  }
  return;
 }
 if(['facialDiscovery','discover'].includes(stage) && cmd==='facial-item'){
  toggleFacialItem(id,b);return;
 }
 if(stage==='discover' && cmd==='service-brand'){
  serviceFilter.brand=id;redraw();
  page.querySelector('.fd-brand-chips [aria-pressed=true]')?.focus({preventScroll:true});return;
 }
 if(stage==='discover' && cmd==='service-brand-pick'){
  choose('Choose a brand',facial.servicePicker(M.vision(),active),serviceFilter.brand,value=>{serviceFilter.brand=value;redraw()});return;
 }
 if(stage==='discover' && cmd==='service-kind'){
  serviceFilter.kind=serviceFilter.kind===id?'':id;redraw();
  page.querySelector('.fd-kind-chips [aria-pressed=true]')?.focus({preventScroll:true});return;
 }
 if(stage==='discover' && cmd==='kind-add'){
  if(!host.canWrite())return;
  const t=chosen(id);if(!t?.treatment)return;
  const from=t.on?null:b.getBoundingClientRect(),what=t.name.replace(/ services$/i,'');
  if(t.on)M.intent(id,'remove');else ensureInVision(active,id);
  redraw();tellDock(what+(t.on?' removed from your vision.':' added to your vision.'),t.on?what+' removed':'✓ '+what+' added',from);
  page.querySelector('[data-v-action="kind-add"][data-v-id="'+root.CSS.escape(id)+'"]')?.focus({preventScroll:true});return;
 }
 if(stage==='discover' && (cmd==='brand-add'||cmd==='brand-detail')){
  const maker=facial.serviceItems(M.vision(),active).makers.find(r=>r.id===id);if(!maker)return;
  if(cmd==='brand-detail'){host.openSheet(maker.name,facial.makerNotes(maker));return}
  if(!host.canWrite())return;
  const adding=!maker.on;
  if(adding)ensureInVision(active,maker.part);
  const v=M.vision(),x=M.find(v,maker.part);if(!x)return;
  const from=adding?b.getBoundingClientRect():null;
  M.updatePref(x.id,{brands:M.toggle(M.preference(v,x).brands,id)});redraw();
  tellDock(maker.name+(adding?' added to your vision.':' removed from your vision.'),adding?'✓ '+maker.name+' added':maker.name+' removed',from);
  page.querySelector('[data-v-action="brand-add"][data-v-id="'+root.CSS.escape(id)+'"]')?.focus({preventScroll:true});return;
 }
 if(['facialDiscovery','discover'].includes(stage) && cmd==='own-detail'){
  const service=browsing();
  const item=M.vision().collection.byService[service]?.items.find(i=>i.id===id && i.custom);if(!item)return;
  const sheet=host.openSheet(item.name,facial.ownDetail(item,M.vision(),service),true);
  const back=()=>{redraw();page.querySelector('[data-v-action="own-detail"][data-v-id="'+root.CSS.escape(id)+'"]')?.focus({preventScroll:true})};
  sheet.addEventListener('submit',event=>{
   const form=event.target.closest('.fd-own-form');if(!form)return;
   event.preventDefault();
   if(collectOwnProduct(service,form))host.closeThen(sheet,back);
  });
  sheet.addEventListener('click',event=>{
   if(!event.target.closest('[data-v-action="own-remove"]'))return;
   host.confirmSheet({title:'Remove this product?',message:dependencyMessage(id)||'It will leave your collection.',acceptLabel:'Remove product',cancelLabel:'Keep product'},ok=>{
    if(!ok||!host.canWrite())return;
    const result=M.write('collect',id,null);
    if(result.collection.byService[service]?.items.some(i=>i.id===id)){host.toast('The product could not be removed.');return}
    updateVisionCount(M.vision());host.closeThen(sheet,()=>{redraw();page.querySelector('.fd-own-add summary')?.focus({preventScroll:true})});
   });
  });
  return;
 }
 if(stage==='facialDiscovery' && cmd==='facial-device-more'){
  const count=Number(b.dataset.shown);
  facial.moreDevices(id);redraw();
  const group=Array.from(page.querySelectorAll('[data-device-brand]')).find(el=>el.dataset.deviceBrand===id);
  group?.querySelectorAll('.fd-inspect')[count]?.focus();
  return;
 }
 if(['facialDiscovery','discover'].includes(stage) && (cmd==='facial-device-add'||cmd==='facial-device-detail')){
  const read=()=>stage==='discover'?facial.serviceItems(M.vision(),active).devices.find(item=>item.id===id):
   host.discover({service:'skin',approaches:['device-assisted']}).items.find(item=>item.kind==='system' && item.id===id);
  const device=read();if(!device)return;
  const save=()=>{
   if(!device.need)return;
   if(!host.canWrite())return;
   M.write('setCandidate',device.need,id,device.shortlisted?null:{});
   const after=read();
   if(!after || after.shortlisted===device.shortlisted){host.toast('The shortlist did not change. You can compare up to three options for this need.');return}
   const current=Array.from(page.querySelectorAll('.fd-plus')).find(el=>el.dataset.vId===id);
   if(current)quickState(current,after.shortlisted);
   if(after.shortlisted)ensureInVision(browsing(),stage==='discover'?after.part:'');
   if(stage==='discover' && active==='micro'){
    if(after.shortlisted && M.vision().services.find(s=>s.id==='micro')?.picks?.later)M.write('setPreference','micro',{later:false});
    paint('discover','micro',false,true);
   }else updateVisionCount(M.vision());
   return true;
  };
  if(cmd==='facial-device-detail'){
   const sheet=host.openSheet(device.name,facial.deviceNotes(device));
   learnProductDetails();
   const add=sheet.querySelector('[data-v-action="collect-equipment"]');
   add.addEventListener('click',()=>{
    if(add.disabled || !host.canWrite())return;
    if(!read()?.shortlisted && !save())return;
    add.disabled=true;
    host.closeThen(sheet,()=>{
     const origin=Array.from(page.querySelectorAll('[data-v-action="facial-device-detail"]')).find(row=>row.dataset.vId===id);
     origin?.focus({preventScroll:true});
    });
   });
   return;
  }
  if(!device.need || !host.canWrite())return;
  if(device.shortlisted)guarded('Remove from shortlist?',[dependencyMessage(id),'Any comparison quote or note for this option will also be removed.'].filter(Boolean).join(' '),'Remove option',save);
  else save();
  return;
 }
 if(cmd==='facial-continue'){paint('workspace','skin');return}
 if(cmd==='review-section'){
  reviewSection=['open','future','pricing'].includes(id)?id:'open';paint('review','',false,true);return;
 }
 if((stage==='review')&&['menu-category','price-service'].includes(cmd))editOrigin='review';
 if(cmd==='prices'&&editOrigin==='review'&&['value','menuCategory'].includes(stage)){
  editOrigin='';paint('review','',true);return;
 }
 if(cmd==='browse'||cmd==='compare'){paint(cmd==='browse'?'personalize':'compare',id||active);return}
 if(cmd==='explore-model'){
  if(!V.modelData(M.vision(),active,id))return;
  modelId=id;modelParent=stage;catalogScroll=page.scrollTop;paint('model',active);return;
 }
 if(cmd==='back-catalog'){
  paint(modelParent==='compare'?'compare':'personalize',active,true);page.scrollTop=catalogScroll;
  const button=Array.from(page.querySelectorAll('[data-v-action="explore-model"]')).find(el=>el.dataset.vId===modelId);
  button?.focus({preventScroll:true});return;
 }
 if(cmd==='shortlist'){
  const data=V.modelData(M.vision(),active,id);if(!data?.need||!host.canWrite())return;
  const existing=data.need.candidates.find(c=>c.id===id);
  if(existing&&(existing.quote!=null||existing.note)){
   guarded('Remove from shortlist?','This also removes the comparison quote or note saved for this option.','Remove option',()=>writeAndRedraw(()=>M.write('setCandidate',data.need.id,id,null)));return;
  }
  M.write('setCandidate',data.need.id,id,existing?null:{});redraw();return;
 }
 if(cmd==='defer-path'){
  prefAction('later','');return;
 }
 if(stage==='discover' && active==='micro' && ['pen-own','pen-skip','pen-resume'].includes(cmd)){
  if(!host.canWrite())return;
  if(cmd==='pen-own'){paint('ownedChoice','micro');return}
  if(cmd==='pen-skip')ensureInVision('micro','');
  M.write('setPreference','micro',{later:cmd==='pen-skip'});
  if(cmd==='pen-skip')host.toast('Device choice deferred. You can return to it in Services.');
  paint('discover','micro',false,true);return;
 }
 if(cmd==='own-path'||cmd==='custom-path'){paint(cmd==='own-path'?'ownedChoice':'customChoice',id);return}
 if(cmd==='back-workspace'){paint('workspace',active,true);return}
 if(cmd==='personalize'){
  const targets=M.productTargets(M.vision());
  if(!targets.length){paint(workspace?'offerings':'prices','');return}
  if(workspace && stage==='define' && facial && targets.some(x=>x.id==='skin')){
   paint('facialApproach','skin');return;
  }
  const last=host.recall('candle01:active');
  paint('workspace',targets.some(t=>t.id===last)?last:targets[0].id);return;
 }
 if(cmd==='menu-category'){paint('menuCategory',id);return}
 if(cmd==='price-service'){paint('value',id);return}
 if(cmd==='back-to-brands'){
  paint('personalize',id,true);
  const card=Array.from(page.querySelectorAll('.mmv-brand-toggle')).find(button=>button.dataset.vId===productBrand);
  if(card){const more=card.closest('.mmv-extra-brands');if(more)more.open=true;card.scrollIntoView({block:'nearest'});card.focus({preventScroll:true})}
  return;
 }
 if(cmd==='brand-products'){productBrand=id;paint('products',active);return}
 if(cmd==='brand'){
  const v=M.vision(), x=M.find(v,active), g=x && M.group(v,x);
  const b=g?.brands.find(b=>b.id===id);
  const pref=x && M.preference(v,x);
  if(b && g.kind!=='skincare' && !pref.brands.includes(id) && b.offers.length){
   M.updatePref(x.id,{brands:[...pref.brands,id]});
   productBrand=id;paint('products',active);return;
  }
 }
 if(['brand','offer','system','reuse','inherit','later','owned'].includes(cmd)){prefAction(cmd,id);return}
 if(cmd.startsWith('unpick-')){
  const kind=cmd.slice(7), x=M.find(M.vision(),active);
  if(x && ['brand','system','offer'].includes(kind)){
   const field={brand:'brands',system:'systems',offer:'offers'}[kind];
   if(M.preference(M.vision(),x)[field].includes(id)){
    prefAction(kind,id);
   }
  }
  return;
 }
 if(cmd==='know'||cmd==='discover'){path=cmd;paint(cmd==='know'?'define':'kits','');return}
 if(cmd==='preview-kit'){paint('kitPreview',id);return}
 if(cmd==='apply-kit'&&stage==='kitPreview'&&M.vision().kits.some(k=>k.id===active)){
  path='discover';M.write('applyKit',active);paint('define','');return;
 }
 if(cmd==='first-product'){
  const target=M.productTargets(M.vision()).find(x=>x.service===active);
  paint(target?.id==='skin' && workspace && facial?'facialApproach':target?'personalize':'define',target?.id);return;
 }
 if(cmd==='explore-treatment'){
  const v=M.vision(), t=M.find(v,id);
  if(t)paint(workspace && facial && t.service==='skin' && t.group==='skincare'?'facialApproach':'personalize',t.id);
  return;
 }
 if(cmd==='quick-remove'){
  /* One tap, no question; Undo puts it back with the treatments it had. */
  if(!host.canWrite())return;
  const x=chosen(id);if(!x?.on)return;
  const was=x.intent,kids=(x.service?.treatments||[]).filter(t=>t.selected).map(t=>[t.id,t.intent]);
  M.intent(id,'remove');redraw();
  page.querySelector('[data-v-action="status-add"][data-v-id="'+root.CSS.escape(id)+'"]')?.focus({preventScroll:true});
  host.toast(x.name+' removed from your vision.','Undo',()=>{
   if(!host.canWrite())return;
   M.intent(id,was);for(const [kid,value] of kids)M.intent(kid,value);
   redraw();
  });
  return;
 }
 if(cmd==='status-add'){
  if(!host.canWrite())return;
  const name=chosen(id)?.name||'Service';
  const from=b.getBoundingClientRect();
  M.intent(id,'open');redraw();tellDock(name+' added to your vision.','✓ '+name+' added',from);
  page.querySelector('[data-v-action="status"][data-v-id="'+root.CSS.escape(id)+'"]')?.focus({preventScroll:true});return;
 }
 if(cmd==='status'){
  askStatus(id);return;
 }
 if(stage==='facialDiscovery' && (cmd==='brand-pick'||cmd==='type-pick')){
  const options=facial.pickerOptions(M.vision(),filter),brands=cmd==='brand-pick';
  const withFocus=!brands && options.focuses.length>0;
  choose(brands?'Choose a brand':withFocus?'Product focus & type':'Product type',brands?options.brands:options.types,brands?filter.brand:filter.category,value=>{
   if(brands){filter.brand=value;filter.category=''}else filter.category=value;
   filter.batch=1;redraw();
   page.querySelector(brands?'[data-v-action="brand-pick"],.fd-brand':'.fd-type-options [aria-pressed=true]')?.focus({preventScroll:true});
  },withFocus?{label:'Skin focus',listLabel:'Product type',options:options.focuses,current:options.focus,onPick:value=>{
   setFocus(value);redraw();
   page.querySelector('.fd-type-options [aria-pressed=true]')?.focus({preventScroll:true});
  }}:null);return;
 }
 if(cmd==='intent'){
  const split=id.lastIndexOf('|'),key=id.slice(0,split),value=id.slice(split+1);
  if(split<1||!['open','considering','later','remove'].includes(value)||b.getAttribute('aria-pressed')==='true')return;
  if(value==='remove'){guarded('Remove from your vision?','This service or treatment will be removed from your vision. Existing orders and spending stay in your plan.','Remove from vision',()=>writeAndRedraw(()=>M.intent(key,value)));return}
  M.intent(key,value);redraw();return;
 }
 if(cmd==='dismiss-tip'){host.keep('ember:'+id,true);redraw();return}
 if(cmd==='layout'){host.keep('candle01:list',!host.recall('candle01:list'));redraw();return}
 if(cmd==='model-impact'){modelImpact(id);return}
 if(cmd==='vision-budget'){root.MMVisionMoney.investment(host,redraw);return}
 if(cmd==='plan-cost'){root.MMVisionMoney.planning(host,id,redraw);return}
 if(cmd==='offer-detail') {
  const v=M.vision(),groups=['facialDiscovery','discover'].includes(stage)?M.parts(v,browsing()).map(x=>M.group(v,x)):[M.group(v,M.find(v,active))];
  const brand=groups.flatMap(g=>g?.brands||[]).find(b=>b.offers.some(o=>o.id===id));
  const offer=brand?.offers.find(o=>o.id===id);
  if(!offer)return;
  const discovery=['facialDiscovery','discover'].includes(stage) ? {brand:brand.name,collectButton:facial.collectButton(id,!!v.collection.byService[browsing()]?.items.some(item=>item.id===id))} : null;
  const sheet=host.openSheet(offer.name,V.offerDetails({...offer,brandName:brand.name},discovery),!discovery);
  if(discovery){
   learnProductDetails();
   const collect=sheet.querySelector('[data-v-action="facial-item"]');
   /* Once she collects it the sheet goes back down by itself, to the products (the founder, Build 70). Taking it out leaves the sheet open. */
   collect.addEventListener('click',()=>{const was=collect.getAttribute('aria-pressed')==='true';toggleFacialItem(id,collect);if(!was && collect.getAttribute('aria-pressed')==='true')root.setTimeout(()=>host.closeThen(sheet,()=>{}),350)});
  }
  return;
 }
 if(cmd==='model-detail'){const [need,model]=id.split('|');host.openProduct(need,model);return}
 if(cmd==='view-money'||cmd==='view-build'||cmd==='view-need'){
  persistNav();busy=true;exitWorkspace(()=>{host.showTab(cmd==='view-money'?'money':'build');if(cmd==='view-need')host.openNeed(id)});return;
 }
 if(cmd==='discover-back'){goBack(['discover','facialApproach'].includes(stage)?'define':inBrand()?'brands':'facialApproach');return}
 if(cmd==='service'){if(workspace)openService(id);else paint('service',id);return}
 if(cmd==='treatment'){openTreatment(id);return}
 if(cmd==='target'){paint('personalize',id);return}
 if(cmd==='pref-next'){movePref(1);return}
 if(cmd==='pref-back'){if(stage==='personalize')paint('workspace',active,true);else movePref(-1);return}
 if(cmd==='suggest'){const [key,index]=id.split('|'),x=M.find(M.vision(),key),g=x?.examples[Number(index)];if(g?.suggested!=null){const apply=()=>writeAndRedraw(()=>M.write('setPrice',key,{amount:g.suggested}));if(x.price?.amount!=null&&x.price.amount!==g.suggested)guarded('Replace your proposed price?','Use this observed starting-price suggestion instead of your saved price.','Use suggested price',apply);else apply()}return}
 if(cmd==='clear-price'){const x=M.find(M.vision(),id),apply=()=>writeAndRedraw(()=>M.write('setPrice',id,{amount:null}));if(x?.price?.amount!=null)guarded('Leave this price undecided?','Your saved proposed price will be cleared. You can set a new price later.','Decide later',apply);else apply();return}
 if(cmd==='complete'){if(workspace){continueOn();return}const invalid=page.querySelector('input:invalid');if(invalid){invalid.reportValidity();return}if(!M.vision().canSave)return;busy=true;try{const was=M.vision().saved;const result=M.complete(path);if(result.saved){host.syncMenuTab?.(true);host.remember('your opening vision');host.buzz(14);paint(was?'review':'celebrate','');if(was)host.toast('Vision updated')}}finally{busy=false}return}
 if(cmd==='pause'||cmd==='close'){leaveCeremony();persistNav();exitWorkspace();return}
 if(cmd==='next-milestone'){
  busy=true;leaveCeremony();persistNav();
  exitWorkspace(()=>{
   const next=host.guide().next;
   if(next?.kind==='decision')host.startDecision(next.id);
   else if(next?.kind==='step')host.startSteps(next.areaId,next.id);
   else host.showTab('journey');
  });return;
 }
 if(cmd==='road'){busy=true;leaveCeremony();host.keep('candle01:stage','review');exitWorkspace(()=>host.showTab('journey'));return}
 if(stages.includes(cmd)&&cmd!=='celebrate'){paint(cmd,cmd==='personalize'?host.recall('candle01:active'):'',cmd==='define'||cmd==='welcome');return}
});
layer.addEventListener('submit',ev=>{
 const product=ev.target.closest('[data-own-product]');
 if(product && page.contains(product)){
  ev.preventDefault();
  const saved=collectOwnProduct(product.dataset.ownProduct,product);
  if(!saved)return;
  if(['facialDiscovery','discover'].includes(stage))ensureInVision(browsing(),'');
  updateVisionCount(M.vision());
  if(['facialDiscovery','discover'].includes(stage)){
   /* It appears where she is browsing: first under the brand and type she gave it. */
   redraw();
   for(const el of page.querySelectorAll('.fd-own-add'))el.open=false;
   const card=page.querySelector('[data-v-action="own-detail"][data-v-id="'+root.CSS.escape(saved)+'"]');
   (card||page.querySelector('.fd-own-add summary'))?.focus({preventScroll:true});card?.scrollIntoView({block:'nearest'});
  }else{product.reset();product.closest('details').open=false;product.closest('details').querySelector('summary').focus()}
  return;
 }
 const choice=ev.target.closest('[data-choice-form]');
 if(choice){
  ev.preventDefault();if(!page.contains(choice)||!host.canWrite()||!choice.reportValidity())return;
  const v=M.vision(),x=M.find(v,active) || (stage==='ownedChoice' && M.serviceOf(v,active)),group=x&&M.group(v,x);if(!x)return;
  const owned=choice.dataset.choiceForm==='owned',model=choice.elements.model?.value,custom=choice.elements.custom.value.trim();
  if(!model&&!custom){choice.elements.custom.focus();host.toast('Enter the model you own.');return}
  const brand=model&&group?.brands.find(b=>b.systems.some(o=>o.id===model));
  if(model&&!brand)return;
  const apply=()=>{if(owned && active==='micro')ensureInVision('micro','');M.updatePref(active,group?.kind==='device'?{systems:model?[model]:[],brands:brand?[brand.id]:[],other:model?'':custom,owned,...(owned?{later:false}:{})}: {other:custom});paint('workspace',active,true)};
  if(owned)guarded('Record this device as yours?','Your opening plan will account for the equipment you own.','Record ownership',apply);else apply();return;
 }
 const form=ev.target.closest('form.mmv-card-estimate');
 if(!form||!page.contains(form))return;
 ev.preventDefault();
 if(!form.reportValidity()||!host.canWrite())return;
 const need=host.guide().shop.needs.find(n=>n.id===form.dataset.need);
 if(!need||need.committed||need.fromAnswers||need.buy?.status==='owned'||need.buy?.estimate!=null||need.buy?.quote!=null||need.buy?.paid!=null){
  redraw();host.toast('Review the latest cost details.');return;
 }
 const estimate=form.elements.estimate.valueAsNumber;
 root.MMVisionMoney.preview(host,'Your estimate for '+need.title,
  p=>host.G.setBuy(p,host.knowledge,need.id,{estimate},host.today()),redraw);
});
layer.addEventListener('input',ev=>{
 if(ev.target.hasAttribute?.('data-model-search')){query=ev.target.value;applyFilters()}
});
layer.addEventListener('change',ev=>{
 const filterKey=ev.target.dataset.facialFilter;
 if(stage==='facialDiscovery' && (filterKey==='brand'||filterKey==='category')){
  filter[filterKey]=ev.target.value;filter.batch=1;
  redraw();page.querySelector('[data-facial-filter="'+filterKey+'"]')?.focus({preventScroll:true});return;
 }
 if(ev.target.name==='model'&&ev.target.closest('[data-choice-form]')){ev.target.form.elements.custom.disabled=!!ev.target.value;return}
 if(ev.target.hasAttribute?.('data-model-filter')){priceFilter=ev.target.value;applyFilters();return}

 const input=ev.target;if(!page?.contains(input)||!input.dataset?.vField||busy)return;
 const field=input.dataset.vField,id=input.dataset.vId,value=input.value;
 if(field==='target'){paint(stage==='workspace'?'workspace':'personalize',value);page.querySelector('[data-v-field="target"]')?.focus({preventScroll:true});return}
 if(field==='intent'){
  if(value==='remove'){
   // Restore the displayed saved selection before opening the sheet. Cancel leaves it unchanged.
   const selected=Array.from(input.options||[]).find(o=>o.defaultSelected);if(selected)input.value=selected.value;
   guarded('Remove from your vision?','This removes the selection and its planned treatments. Existing orders and spending stay in your plan.','Remove from vision',()=>writeAndRedraw(()=>M.intent(id,value)));return;
  }
  M.intent(id,value);redraw();return
 }
 if(field==='practice'){
  // Saved as she leaves the field. The cover follows without redrawing, so her place on the page is kept.
  const saved=M.name(value);input.value=saved;if(stage==='myMenu'){if(saved)host.toast('Your menu now carries your name.');return}const heading=page.querySelector('.mmv-head>p:last-child');if(heading)heading.textContent=saved||'Your opening menu and future ideas.';return
 }
 if(field==='other'){
  const x=M.find(M.vision(),id);if(!x)return;
  const p=M.preference(M.vision(),x),g=M.group(M.vision(),x);
  if(p.owned&&value.trim()!==p.other){input.value=p.other;host.toast('Remove an incorrect ownership record before changing the named system.');return}
  M.updatePref(id,{other:value.trim(),...(g?.kind==='device'&&value.trim()?{systems:[],owned:false}:{})});
  const owned=page.querySelector('[data-v-action="owned"]');if(owned){const fresh=M.preference(M.vision(),M.find(M.vision(),id));owned.disabled=!fresh.owned&&fresh.systems.length!==1&&!fresh.other.trim()}
  // A custom model replaces the catalog preference and its contextual finance controls.
  if(g?.kind==='device'&&value.trim())redraw();
  return
 }
 if(field==='amount'||field==='minutes'){
  if(!input.checkValidity()){input.reportValidity();return}
  const x=M.find(M.vision(),id);if(!x)return;
  if(value===''&&x.price?.[field]!=null){
   input.value=x.price[field];
   const label=field==='amount'?'price':'duration';
   guarded('Clear this saved '+label+'?','You can leave it undecided and set it again later.','Clear '+label,()=>writeAndRedraw(()=>M.write('setPrice',id,{[field]:null})));return;
  }
  M.write('setPrice',id,{[field]:value===''?null:Number(value)});
  const q=M.vision().pricing, count=page.querySelector('[data-v-price-count]');if(count)count.textContent=q.set+' of '+q.of;
 }
});
const v=M.vision(),resume=host.recall('candle01:stage'),remembered=host.recall('candle01:active');
if(workspace)workspace._refreshServices=redraw;
if(entry==='myMenu' && v.saved)paint('myMenu','');
else if(entry==='kits'||entry==='define')paint(entry);
else if(collectionEdit)paint(collectionEdit.stage,collectionEdit.id);
else if(returnPoint && M.find(v,returnPoint.service)) {
 host.keep('candle01:list',returnPoint.list);
 paint('personalize',returnPoint.service);
 const button=Array.from(page.querySelectorAll('[data-v-action="brand"]')).find(b=>b.dataset.vId===returnPoint.brand);
 const source=button?.closest('.mmv-brand')?.querySelector('a.mmv-source');
 if(source){const details=source.closest('.mmv-brand-info');if(details)details.open=true;const more=source.closest('.mmv-extra-brands');if(more)more.open=true;source.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});source.focus({preventScroll:true})}
} else if(menuEntry&&v.saved)paint('prices','');
else if(workspace && (entry==='vision'||(!entry && (resume==='offerings'||v.saved))) && (v.saved||v.buildProgress.ready))paint('offerings','');
else if(workspace)paint('define','');
else if(entry==='vision'&&v.saved)paint('review','');
else if(v.saved&&(!resume||resume==='welcome'||resume==='celebrate'||resume==='review'))paint('review','');
else if(stages.includes(resume)&&resume!=='celebrate')paint(resume,remembered);
else paint(workspace?'define':'welcome','');
if(entry==='myMenu'){
 const edit=host.recall('menu:edit'), add=host.recall('menu:add'), firstFamily=host.recall('menu:first-family');
 host.keep('menu:edit',null);host.keep('menu:add',null);host.keep('menu:first-family',null);
 if(edit && v.saved)treatmentMenu.editItem(edit,redraw);
 else if(firstFamily && v.saved)treatmentMenu.startFirst(v,firstFamily,redraw);
 else if(add && v.saved)treatmentMenu.act('menu-add-service',v,redraw,{dataset:{vId:add}});
 const target=host.recall('menu:return');
 if(target){
  host.keep('menu:return',null);
  page.querySelectorAll('[data-v-action="edit-offering"]').forEach(button=>{if(button.dataset.vId===target)button.focus();});
 }
}
if(entry?.serviceId && workspace)openService(entry.serviceId);
if(entry?.pickId && workspace){
 const pick=Array.from(page.querySelectorAll('[data-pick-id]')).find(el=>el.dataset.pickId===entry.pickId);
 if(pick){pick.tabIndex=-1;pick.focus();pick.scrollIntoView({block:'center'});}
 else if(M.productTargets(v).some(s=>s.id==='skin') && facial){
  const catalog=host.discover({service:'skin',approaches:['hands-on','device-assisted']}).items;
  const record=catalog.find(i=>i.id===entry.pickId);
  if(record){
   filter.path=record.kind==='system'?'device-assisted':'hands-on';
   filter.brand=record.brand||'';filter.category='';
   const position=catalog.filter(i=>i.brand===record.brand && i.kind===record.kind).findIndex(i=>i.id===record.id);
   filter.batch=Math.floor(Math.max(0,position)/5)+1;
   if(record.kind==='system')for(let i=1;i<filter.batch;i++)facial.moreDevices(record.brandName);
   paint('facialDiscovery','skin');
   const target=Array.from(page.querySelectorAll('.fd-plus')).find(btn=>btn.dataset.vId===record.id);
   if(target){const details=target.closest('details');if(details)details.open=true;target.focus();}
  }
 }
}
}
root.MMCompanionFlows=root.MMCompanionFlows||{};
root.MMCompanionFlows.candle01=open;
})(typeof window !== 'undefined' ? window : globalThis);

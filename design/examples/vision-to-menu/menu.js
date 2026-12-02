/* Review fixture for docs/contracts/my-menu.md. Only the idea reads and their
   acceptance identity are simulated. Offering saves use the shared engine. */
'use strict';
const G = window.MMGuide, K = window.MMGuideKnowledge;
const day = '2026-12-01', storageKey = 'medspa-menu-design-example-v1';
const mask = 'prod:face-reality-hydracalm-mask';
const cleanser = 'prod:face-reality-ultra-gentle-cleanser';
const device = 'MMV-020';
const ideas = [
  {id:'idea:hydrating-facial', name:'Hydrating Facial', kind:'treatment', visit:'trt:hydrating', uses:[mask,cleanser], photo:'facial', reason:'Your hands-on facial vision includes the Face Reality HydraCalm Mask.'},
  {id:'idea:signature-facial', name:'Signature Facial', kind:'treatment', visit:'trt:signature', uses:[cleanser,mask], photo:'facial', reason:'You saved a cleanser and a mask for facials.'},
  {id:'idea:led-enhancement', name:'LED Enhancement', kind:'enhancement', uses:[device], photo:'led', reason:'Your equipment picks include the Celluma PRO Series 2.'}
];
function startExample() {
  let p = G.setIntent({},K,'skin','open',day);
  p = G.setApproaches(p,K,'skin',['hands-on','device-assisted'],day);
  for (const id of [mask,cleanser]) p = G.collect(p,K,id,{state:'planned'},day);
  p = G.setPreference(p,K,'led',{systems:[device]},day);
  return {plan:G.saveVision(p,K,day,'know'), accepted:{}};
}
let example = startExample();
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (stored?.plan && stored?.accepted) example = stored;
} catch {}
const screen = document.querySelector('#screen');
const vision = () => G.build({progress:example.plan,knowledge:K,asOf:day,answers:{}}).vision;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const photo = key => '<div class="photo">'+document.getElementById(key+'-photo').innerHTML+'</div>';
const btn = (action,label,style='link',id='') => '<button type="button" data-action="'+action+'" data-id="'+esc(id)+'" class="'+style+'">'+esc(label)+'</button>';
const sectionNav = (label,action='vision',link='My Vision ↗') => '<div class="topline"><span class="eyebrow">'+label+'</span>'+btn(action,link)+'</div>';
const picks = () => vision().collection.byService.skin.items.filter(p=>!p.unavailable && p.state!=='later');
const catalog = G.build({progress:startExample().plan,knowledge:K,asOf:day,answers:{}}).vision.collection.byService.skin.items;
let returnOffer = null;
function eligible(idea){
  if(idea.kind==='enhancement' && !vision().offerings.some(o=>o.kind==='treatment'))return false;
  const required=idea.id==='idea:hydrating-facial'?[mask]:idea.uses;
  return required.every(id=>picks().some(p=>p.id===id));
}
const available = () => ideas.filter(i=>eligible(i) && !G.offeringState(example.plan,example.accepted[i.id]));
const amount = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n).replace(/\.00$/,'');
const summary = o => [o.minutes!=null?o.minutes+' min':'',o.amount!=null?amount(o.amount):'Price undecided','Draft'].filter(Boolean).join(' · ');
const group = (name,n) => '<div class="section-head"><h2>'+name+'</h2><span>'+n+'</span></div>';
const row = (action,id,image,title,detail) => '<button class="row" data-action="'+action+'" data-id="'+esc(id)+'">'+photo(image)+'<span><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small></span><span class="arrow" aria-hidden="true">›</span></button>';
function show(markup) {
  screen.innerHTML = markup;
  window.scrollTo(0,0);
  const title = screen.querySelector('h1');
  title.tabIndex = -1;
  title.focus({preventScroll:true});
}
function menu() {
  const offers=vision().offerings, suggestions=available();
  let html=sectionNav('Candle 01 complete')+'<h1>My Menu</h1><p class="lead">The services your clients can book.</p>';
  for (const [kind,label] of [['treatment','Core Services'],['enhancement','Enhancements']]) {
    const saved=offers.filter(o=>o.kind===kind);
    if(saved.length) html+=group(label,saved.length)+saved.map(o=>{
      const links=o.uses.map(u=>{
        const item=catalog.find(p=>p.id===u.id);
        return btn('item',(u.missing?'Restore ':'')+(item?.name||u.name),'link',o.id+'|'+u.id);
      });
      return '<div class="offer-card">'+row('edit',o.id,kind==='treatment'?'facial':'led',o.label,summary(o))+
        (links.length?'<div class="origin">From My Vision · '+links.join(' · ')+'</div>':'')+'</div>';
    }).join('');
  }
  if(suggestions.length) {
    html+=group('From your vision','Suggested');
    const [first,...rest]=suggestions;
    html+='<article class="idea">'+photo(first.photo)+'<div class="idea-copy"><span class="eyebrow">'+(first.kind==='treatment'?'Core service':'Enhancement')+'</span><h3>'+first.name+'</h3><p>'+first.reason+'</p>'+btn('create',first.kind==='treatment'?'Create this facial':'Create add-on','primary',first.id)+'</div></article>';
    if(rest.length) html+=group('More ideas',rest.length)+rest.map(i=>row('create',i.id,i.photo,i.name,i.reason)).join('');
  }
  if(!offers.length && !suggestions.length)html+='<p class="empty">Choose a product for your first facial.</p>'+btn('vision','Start in My Vision','primary');
  show(html+'<p class="footnote">Sample suggestions · This preview uses a separate example plan.</p>');
}
function myVision(focusId){
  const saved=picks();
  const lines=catalog.map(p=>{
    const selected=saved.some(x=>x.id===p.id);
    const uses=vision().offerings.filter(o=>o.uses.some(u=>u.id===p.id));
    return '<div class="pick-line" id="'+esc(p.id)+'" tabindex="-1"><span class="eyebrow">'+esc(p.brandName)+'</span><br><strong>'+esc(p.name)+'</strong>'+
      (uses.length?'<div class="small">Used by '+uses.map(o=>btn('edit',o.label,'link',o.id)).join(', ')+'</div>':'')+
      btn('toggle',selected?'Remove from vision':'Add to vision','link',p.id)+'</div>';
  }).join('');
  show(sectionNav('Services','menu','My Menu ↗')+'<h1>My Vision</h1><p class="lead">Facials · Hands-on and device-assisted</p>'+group('Facial picks',saved.length+' saved')+'<div class="picks">'+lines+'</div><div class="actions">'+(returnOffer?btn('edit','Back to this service','primary',returnOffer):btn('menu','Back to My Menu','primary'))+'</div>');
  if(focusId)document.getElementById(focusId)?.focus();
}
function editor(idea,id){
  const saved=id?G.offeringState(example.plan,id):null;
  const refs=saved?.uses||idea.uses.filter(id=>picks().some(p=>p.id===id));
  const heading=saved?'Edit menu item':idea.kind==='treatment'?'Create a facial':'Create an enhancement';
  show(sectionNav('My Menu','menu','Back to menu')+'<h1>'+heading+'</h1><p class="lead">'+esc(idea.reason)+'</p><form class="editor"><label class="field">Menu name<input required name="name" maxlength="60" value="'+esc(saved?.name||idea.name)+'"></label><fieldset><legend>From My Vision</legend>'+picks().filter(p=>refs.includes(p.id)||idea.uses.includes(p.id)).map(p=>'<label class="check"><input type="checkbox" name="use" value="'+esc(p.id)+'"'+(refs.includes(p.id)?' checked':'')+'>'+esc(p.name)+'</label>').join('')+'</fieldset><div class="pair"><label class="field">Client price ($)<input type="number" step=".01" min="0" max="10000000" name="price" placeholder="Decide later" value="'+esc(saved?.amount)+'"></label><label class="field">Duration (min)<input type="number" min="5" max="600" name="minutes" placeholder="Decide later" value="'+esc(saved?.minutes)+'"></label></div><button class="primary" type="submit">'+(saved?'Save changes':'Add to My Menu')+'</button><p role="alert" class="err" hidden></p></form>');
  screen.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const form=event.currentTarget, data=new FormData(form);
    const name=data.get('name').trim();
    if(!name){form.elements.name.focus();return;}
    const existingId=id||example.accepted[idea.id];
    const patch={service:'skin',kind:idea.kind,name,minutes:data.get('minutes')||null,amount:data.get('price')||null,status:'draft',approaches:[idea.kind==='treatment'?'hands-on':'device-assisted']};
    const chosen=data.getAll('use');
    const held=refs.filter(id=>picks().some(p=>p.id===id));
    if(!saved || chosen.length!==held.length || chosen.some(id=>!held.includes(id)))patch.uses=chosen;
    if(idea.visit) patch.visit=idea.visit;
    if(existingId) patch.id=existingId;
    const previousIds=new Set(vision().offerings.map(o=>o.id));
    const plan=G.setOffering(example.plan,K,patch,day);
    const savedId=existingId||plan.offerings?.find(o=>!previousIds.has(o.id))?.id;
    const result=G.offeringState(plan,savedId);
    if(!result){const alert=form.querySelector('[role=alert]');alert.hidden=false;alert.textContent='Your changes could not be saved.';return;}
    example={plan,accepted:{...example.accepted,[idea.id]:savedId}};
    try{localStorage.setItem(storageKey,JSON.stringify(example));}catch{}
    confirmation(idea,savedId,!!id);
  };
}
function confirmation(idea,id,edited){
  const o=vision().offerings.find(o=>o.id===id);
  const addon=available().find(i=>i.kind==='enhancement');
  show(sectionNav('My Menu','vision','My Vision ↗')+'<div class="success" aria-hidden="true">✓</div><h1>'+(edited?'Changes saved.':'Added to My Menu.')+'</h1><div class="saved">'+photo(idea.photo)+'<div><span class="eyebrow">'+(idea.kind==='treatment'?'Core service':'Enhancement')+'</span><h2>'+esc(o.label)+'</h2><p class="small">'+esc(summary(o))+'</p></div></div><div class="actions">'+btn('menu','Done','primary')+(addon && idea.kind==='treatment'?btn('create','Create an optional LED add-on','secondary',addon.id):'')+'</div>');
}
screen.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');
  if(!button)return;
  const {action,id}=button.dataset;
  if(action==='menu'){returnOffer=null;menu();}
  if(action==='vision'){returnOffer=null;myVision();}
  if(action==='item'){const [offer,pick]=id.split('|');returnOffer=offer;myVision(pick);}
  if(action==='toggle'){
    const selected=picks().some(p=>p.id===id);
    const plan=id===device?G.setPreference(example.plan,K,'led',{systems:selected?[]:[device]},day):
      G.collect(example.plan,K,id,selected?null:{state:'planned',service:'skin'},day);
    example={...example,plan};
    try{localStorage.setItem(storageKey,JSON.stringify(example));}catch{}
    myVision(id);
  }
  if(action==='create'){
    const idea=ideas.find(i=>i.id===id);
    if(idea && eligible(idea))editor(idea,example.accepted[id]);
  }
  if(action==='edit'){
    const idea=ideas.find(i=>example.accepted[i.id]===id);
    if(idea)editor(idea,id);
  }
});
menu();

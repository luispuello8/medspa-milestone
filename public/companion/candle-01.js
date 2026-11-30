/* Candle 01 controller: navigation is local UI memory; business writes use MMGuide. */
(function(root){
'use strict';
function open(host,entry){
const M=root.MMCandle01Model.create(host),V=root.MMCandle01Views.create(host,M),C=V.components;
const stages=['welcome','kits','define','service','personalize','value','review','celebrate'];
let stage='welcome',active='',page=null,busy=false;
let path=host.recall('candle01:path')||M.vision().path||'know';
const layer=host.openFlow('Build your vision','Your vision');layer.classList.add('mmv-flow');
const body=layer.querySelector('.c-flow-body');
C.wireImages(layer);
const confirmChange=msg=>root.confirm(msg);
function persistNav(){host.keep('candle01:stage',stage==='celebrate'?'review':stage);host.keep('candle01:active',active||null);host.keep('candle01:path',path)}
function paint(next,id,back=false,keepScroll=false){
 const v=M.vision();if(!stages.includes(next))next='welcome';
 if(next==='service'&&!v.services.some(s=>s.id===id))next='define';
 if(next==='personalize'){const ts=M.targets(v);id=ts.some(t=>t.id===id)?id:ts[0]?.id||''}
 const same=stage===next&&page&&page.isConnected;stage=next;active=id||'';persistNav();
 host.setSegs(layer,3,['welcome','kits','define','service'].includes(stage)?0:stage==='personalize'?1:stage==='value'?2:3);
 const html=V.render(stage,v,active);
 if(same&&keepScroll){
  const top=page.scrollTop,rail=page.querySelector('.mmv-rail'),left=rail?.scrollLeft||0,focus=root.document.activeElement;
  const target=focus?.dataset?.vAction, targetId=focus?.dataset?.vId;
  const openDetails=Array.from(page.querySelectorAll('details[open]')).map(d=>d.querySelector('summary')?.textContent);
  page.innerHTML=html;page.scrollTop=top;
  const nr=page.querySelector('.mmv-rail');if(nr)nr.scrollLeft=left;
  page.querySelectorAll('details').forEach(d=>{if(openDetails.includes(d.querySelector('summary')?.textContent))d.open=true});
  if(target){const found=Array.from(page.querySelectorAll('[data-v-action]')).find(b=>b.dataset.vAction===target&&b.dataset.vId===targetId);if(found)found.focus({preventScroll:true})}
 }else{
  // A rapid next/back action must not leave an exiting page in front of the current one.
  Array.from(body.children).forEach(x=>{if(x!==page)x.remove()});
  page=host.swap(body,html,back);page.classList.add('mmv-page');
  if(stage==='personalize'||stage==='kits')teachRail();
 }
}
function teachRail(){
 if(host.reduceMotion||host.recall('candle01:swipe'))return;
 const rail=page.querySelector('.mmv-rail');if(!rail||rail.scrollWidth<=rail.clientWidth+8)return;
 let stopped=false;const stop=()=>{stopped=true;host.keep('candle01:swipe',true)};
 rail.addEventListener('pointerdown',stop,{once:true,passive:true});
 rail.addEventListener('wheel',stop,{once:true,passive:true});
 host.after(550,()=>{if(stopped||!rail.isConnected||!page.contains(rail))return;host.keep('candle01:swipe',true);rail.scrollBy({left:42,behavior:'smooth'});host.after(700,()=>{if(!stopped&&rail.isConnected)rail.scrollTo({left:0,behavior:'smooth'})})});
}
function movePref(delta){
 const ts=M.targets(M.vision()),i=ts.findIndex(x=>x.id===active),n=i+delta;
 if(n<0)paint('define','',true);else if(n>=ts.length)paint('value','');else paint('personalize',ts[n].id,delta<0);
}
function redraw(){paint(stage,active,false,true)}
function prefAction(cmd,id){
 const v=M.vision(),x=M.find(v,active);if(!x)return;
 const g=M.group(v,x),p=M.preference(v,x);
 if(cmd==='brand'){
  const b=g?.brands.find(b=>b.id===id);if(!b)return;
  if(p.brands.includes(id)&&p.offers.some(o=>b.offers.some(r=>r.id===o))&&!confirmChange('Remove this brand and its saved package preferences?'))return;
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
  if(p.offers.length&&!confirmChange('Reuse these brands? Packages that no longer belong to your chosen brands will be removed.'))return;
  M.updatePref(x.id,{brands:next});
 }else if(cmd==='inherit'){
  if(!x.picks?.own||g?.kind!=='skincare'||!confirmChange('Use the shared preferences for this treatment instead of its own choices?'))return;
  M.write('setPreference',x.id,null);
 }else if(cmd==='later'){
  M.updatePref(x.id,{later:!p.later});
 }else if(cmd==='owned'){
  if(!g||g.kind!=='device')return;
  if(p.owned){if(!confirmChange('Remove this ownership record? Do this only if the device was recorded incorrectly. Existing orders and spending stay in your plan.'))return}
  else if(p.systems.length!==1&&!p.other.trim()){host.toast('Name the exact model you own first.');return}
  else if(!confirmChange('Record this named system as already yours? This can remove its new-purchase need from your plan.'))return;
  M.updatePref(x.id,{owned:!p.owned});
 }
 redraw();
}
layer.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-v-action]');if(!b||b.disabled||!page?.contains(b)||busy)return;
 const cmd=b.dataset.vAction,id=b.dataset.vId||'';
 if(['brand','offer','system','reuse','inherit','later','owned'].includes(cmd)){prefAction(cmd,id);return}
 if(cmd==='know'||cmd==='discover'){path=cmd;paint(cmd==='know'?'define':'kits','');return}
 if(cmd==='kit'){if(!confirmChange('Add this editable starting vision to your current choices? It can add or advance services.'))return;path='discover';M.write('applyKit',id);paint('define','');return}
 if(cmd==='service'){paint('service',id);return}
 if(cmd==='target'){paint('personalize',id);return}
 if(cmd==='pref-next'){movePref(1);return}
 if(cmd==='pref-back'){movePref(-1);return}
 if(cmd==='scroll'){page.querySelector('.mmv-rail')?.scrollBy({left:Number(id)*Math.max(180,page.querySelector('.mmv-rail').clientWidth*.8),behavior:host.reduceMotion?'auto':'smooth'});return}
 if(cmd==='suggest'){const [key,index]=id.split('|'),x=M.find(M.vision(),key),g=x?.examples[Number(index)];if(g?.suggested!=null){if(x.price?.amount!=null&&x.price.amount!==g.suggested&&!confirmChange('Replace your proposed price with this observed starting-price suggestion?'))return;M.write('setPrice',key,{amount:g.suggested});redraw()}return}
 if(cmd==='clear-price'){const x=M.find(M.vision(),id);if(x?.price?.amount!=null&&!confirmChange('Clear this proposed price? You can set it later.'))return;M.write('setPrice',id,{amount:null});redraw();return}
 if(cmd==='complete'){if(!M.vision().canSave)return;busy=true;try{const was=M.vision().saved;const result=M.complete(path);if(result.saved){host.remember('your opening vision');host.buzz(14);paint(was?'review':'celebrate','')}}finally{busy=false}return}
 if(cmd==='pause'||cmd==='close'){persistNav();host.close();return}
 if(cmd==='road'){host.keep('candle01:stage','review');host.closeThen(layer,()=>host.showTab('journey'));return}
 if(stages.includes(cmd)){paint(cmd,cmd==='personalize'?host.recall('candle01:active'):'',cmd==='define'||cmd==='welcome');return}
});
layer.addEventListener('change',ev=>{
 const input=ev.target;if(!page?.contains(input)||!input.dataset?.vField)return;
 const field=input.dataset.vField,id=input.dataset.vId,value=input.value;
 if(field==='intent'){
  if(value==='remove'&&!confirmChange('Remove this service or treatment from your vision? Any existing purchases stay in your plan.')){redraw();return}
  M.intent(id,value);redraw();return
 }
 if(field==='other'){
  const x=M.find(M.vision(),id);if(!x)return;
  const p=M.preference(M.vision(),x),g=M.group(M.vision(),x);
  if(p.owned&&value.trim()!==p.other){input.value=p.other;host.toast('Remove an incorrect ownership record before changing the named system.');return}
  M.updatePref(id,{other:value.trim(),...(g?.kind==='device'&&value.trim()?{systems:[],owned:false}:{})});
  const owned=page.querySelector('[data-v-action="owned"]');if(owned){const fresh=M.preference(M.vision(),M.find(M.vision(),id));owned.disabled=!fresh.owned&&fresh.systems.length!==1&&!fresh.other.trim()}
  // An explicit custom model clears an explored model; update its visible state without replacing the focused input.
  if(g?.kind==='device'&&value.trim())page.querySelectorAll('[data-v-action="system"]').forEach(b=>{b.setAttribute('aria-pressed','false');b.textContent='Explore this model';b.closest('.mmv-product')?.querySelector('.mmv-evidence')?.remove()});
  return
 }
 if(field==='amount'||field==='minutes'){
  if(!input.checkValidity()){input.reportValidity();return}
  const x=M.find(M.vision(),id);if(!x)return;
  if(value===''&&x.price?.[field]!=null&&!confirmChange('Clear this saved '+(field==='amount'?'price':'duration')+'?')){input.value=x.price[field];return}
  M.write('setPrice',id,{[field]:value===''?null:Number(value)});
  const q=M.vision().pricing, count=page.querySelector('[data-v-price-count]');if(count)count.textContent=q.set+' of '+q.of+' prices set';
 }
});
const v=M.vision(),resume=host.recall('candle01:stage'),remembered=host.recall('candle01:active');
if(entry==='vision'&&v.saved)paint('review','');
else if(v.saved&&(!resume||resume==='welcome'||resume==='celebrate'||resume==='review'))paint('review','');
else if(stages.includes(resume)&&resume!=='celebrate')paint(resume,remembered);
else paint('welcome','');
}
root.MMCompanionFlows=root.MMCompanionFlows||{};
root.MMCompanionFlows.candle01=open;
})(typeof window !== 'undefined' ? window : globalThis);

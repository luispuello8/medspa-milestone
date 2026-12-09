/* Candle 01: reads only the MMGuide contract; no independent catalog or plan state. */
(function(root){
'use strict';
const U=root.MMCompanionUI;
function create(host){
const {arr,ids,toggle}=U;
const vision=()=>host.guide().vision;
const items=v=>arr(v.services).filter(s=>s.inVision).flatMap(s=>{
 const ts=arr(s.treatments).filter(t=>t.selected);
 return ts.length?ts.map(t=>({...t,service:s.id,category:s.name,confirmation:s.confirmation,researched:s.researched})): [{...s,service:s.id,category:s.name}];
});
const targets=v=>items(v).filter(x=>x.intent==='open'||x.intent==='considering');
const category=s=>({...s,service:s.id,category:s.name});
const productTargets=v=>arr(v.services).filter(s=>s.inVision&&s.intent!=='later').flatMap(s=>{
 const specific=targets(v).filter(t=>t.service===s.id&&t.id!==s.id&&(!s.group||t.group!==s.group));
 return s.group||!specific.length?[category(s),...specific]:specific;
});
const find=(v,id)=>items(v).find(x=>x.id===id)||productTargets(v).find(x=>x.id===id);
/* What a service can show before it is in her vision (Build 51): the service itself where one choice covers it,
   otherwise each kind of treatment it has. Browsing reads this; only a pick puts anything in her vision. */
const parts=(v,sid)=>{const s=arr(v.services).find(x=>x.id===sid);if(!s)return [];return s.group||!arr(s.treatments).length?[category(s)]:byDirection(s.treatments).map(t=>({...t,service:s.id,category:s.name,confirmation:s.confirmation,researched:s.researched}))};
/* Candle 00 (Build 175): how she wants to start and what matters most to her order her treatments. The engine gives the
   order and Ember's words (guide.direction); this only applies them. Nothing is hidden, and with neither answer nothing
   moves. */
function direction(){return host.guide().direction||null}
function steered(d){return !!d&&(['lean','strategic','elevated'].includes(d.strategy)||(!!d.priority&&d.priority!=='undecided'))}
function byDirection(list){
 const d=direction();if(!steered(d))return list;
 const at=new Map(arr(d.order).map((id,i)=>[id,i])),rank=(x,i)=>at.has(x.id)?at.get(x.id):1e6+i;
 return list.map((x,i)=>[x,rank(x,i)]).sort((a,b)=>a[1]-b[1]).map(r=>r[0]);
}
/* The list of services in her direction: a service goes where its first treatment is. A service with no treatment of
   its own on our list (microneedling, peels) stays right after the service it follows today. */
function serviceOrder(services){
 const d=direction();if(!steered(d))return services;
 const rank=new Map(arr(d.services).map((id,i)=>[id,i])),head=[],after=new Map();
 let lead=null;
 for(const s of services){if(rank.has(s.id)){lead=s.id;after.set(s.id,[]);continue}(lead?after.get(lead):head).push(s)}
 return head.concat(...services.filter(s=>rank.has(s.id)).sort((a,b)=>rank.get(a.id)-rank.get(b.id)).map(s=>[s,...after.get(s.id)]));
}
/* Ember's lines on the list of services: on each service, the first thing she has not said yet on this list, from
   the engine's reasons for its treatments in order. One line a service, each thing said once. A price fact names its
   treatment when the service has several. */
function serviceLines(services){
 const d=direction(),said=new Set(),out=new Map();if(!d)return out;
 for(const s of services){
  const t=arr(d.treatments).find(x=>x.service===s.id&&x.text&&!said.has(x.reason));
  if(!t)continue;said.add(t.reason);
  out.set(s.id,{reason:t.reason,text:t.text,name:t.reason==='over'&&arr(s.treatments).length>1?t.name:''});
 }
 return out;
}
const serviceOf=(v,id)=>arr(v.services).find(s=>s.id===id||arr(s.treatments).some(t=>t.id===id))||null;
const group=(v,x)=>arr(v.preferences).find(g=>g.key===x?.group);
const preference=(v,x)=>{
 const g=group(v,x),p=x.picks||{};
 if(!g)return {brands:[],offers:[],systems:[],other:p.other||x.idea?.other||'',later:!!(p.later||x.idea?.later),owned:false};
 return {brands:ids(p.brands),offers:ids(p.offers),systems:ids(p.systems),other:p.other||'',later:!!p.later,owned:!!(g.kind==='device'&&g.owned)};
};
function write(method,...args){return host.change(p=>host.G[method](p,host.knowledge,...args,host.today())).vision}
function updatePref(id,patch){const v=vision(),x=find(v,id);if(!x)return v;const p=preference(v,x);return write('setPreference',id,{...p,...patch})}
function intent(id,value){const v=vision(),s=arr(v.services).find(s=>s.id===id);return write(s?'setIntent':'setTreatmentIntent',id,value)}
function complete(path){if(!vision().canSave)return vision();return host.change(p=>host.G.saveVision(p,host.knowledge,host.today(),path==='discover'?'discover':'know')).vision}
/* Her working name: the existing practice_name blank. It stays on her device and checks nothing. */
function name(value){return host.change(p=>host.G.setBlank(p,host.knowledge,'practice_name',String(value||''))).practiceName||''}
return {vision,items,targets,productTargets,find,parts,serviceOf,group,preference,write,updatePref,intent,complete,toggle,name,serviceOrder,serviceLines};
}
root.MMCandle01Model={create};
})(typeof window !== 'undefined' ? window : globalThis);

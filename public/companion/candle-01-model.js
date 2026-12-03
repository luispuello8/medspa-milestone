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
const parts=(v,sid)=>{const s=arr(v.services).find(x=>x.id===sid);if(!s)return [];return s.group||!arr(s.treatments).length?[category(s)]:s.treatments.map(t=>({...t,service:s.id,category:s.name,confirmation:s.confirmation,researched:s.researched}))};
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
return {vision,items,targets,productTargets,find,parts,serviceOf,group,preference,write,updatePref,intent,complete,toggle,name};
}
root.MMCandle01Model={create};
})(typeof window !== 'undefined' ? window : globalThis);

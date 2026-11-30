// Internal research operations. Pure functions; no writes, network, or customer state.
const list = x => Array.isArray(x) ? x : [];
const byId = xs => new Map(list(xs).map(x => [x.id,x]));
const unique = xs => [...new Set(xs)];
const date = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const age = (s,t) => date(s)&&date(t) ? (Date.parse(t)-Date.parse(s))/86400000 : null;
export const DISPOSITIONS = ['confirm','correction-needed','hold','retire','unresolved'];
export const ACTIONABLE = ['changed','moved','blocked','stale','not_checked'];
const live = xs => list(xs).filter(x=>x.status==='published');
export function reviewQueue(audit, decisions=[]){
  const events=list(audit.events), latest=new Map();
  for(const d of decisions){if(d.runId===audit.runId)latest.set(d.eventId,d);}
  const rank={high:0,normal:1,low:2};
  return events.filter(e=>e.recordStatus==='published'&&ACTIONABLE.includes(e.status)).map(e=>{
    const d=latest.get(e.eventId);
    const state=!d||d.disposition==='unresolved'?'open':d.disposition==='confirm'?'reviewed':'needs-change';
    return {...e,decision:d||null,reviewState:state};
  }).sort((a,b)=>(rank[a.severity]??3)-(rank[b.severity]??3)||a.recordId.localeCompare(b.recordId)||a.sourceUrl.localeCompare(b.sourceUrl));
}
export function addReview(audit,history,input){
  if(!audit.runId||!list(audit.events).some(e=>e.eventId===input.eventId))throw Error('Unknown audit event');
  if(!DISPOSITIONS.includes(input.disposition))throw Error('Invalid disposition');
  if(!String(input.reviewedBy||'').trim()||!String(input.reason||'').trim()||!date(input.reviewedOn))throw Error('Reviewer, date and reason required');
  if(input.disposition==='confirm'&&(!Array.isArray(input.evidence)||!input.evidence.length||input.evidence.some(e=>!/^https:\/\//.test(e.url||'')||!String(e.shows||'').trim())))throw Error('Confirmation requires exact evidence and source');
  const latest=list(history).filter(d=>d.runId===audit.runId&&d.eventId===input.eventId).at(-1);
  const record={runId:audit.runId,eventId:input.eventId,disposition:input.disposition,reviewedBy:input.reviewedBy.trim(),reviewedOn:input.reviewedOn,reason:input.reason.trim(),evidence:list(input.evidence).map(e=>({url:e.url,shows:e.shows})),supersedes:latest?latest.sequence:null,sequence:list(history).length+1};
  return [...list(history),record];
}
// A record may be relevant without being fully researched. Explicit relationship only.
export function coverage(library,ledger,guide,asOf){
  if(!date(asOf))throw Error('Explicit asOf required');
  const brands=byId(live(library.brands)), products=byId(live(library.products)), offers=live(library.offers), sources=byId(library.sources), assets=live(library.assets), led=byId(ledger.records);
  const all=[...list(guide.services).map(s=>({...s,service:s.id,isCategory:true})),...list(guide.treatments).map(t=>({...t,isCategory:false}))];
  return all.map(s=>{
    const links=list(library.links).filter(l=>l.service===s.service&&(s.isCategory||list(l.treatments).includes(s.id)));
    const bids=unique(links.map(l=>l.subject).filter(id=>brands.has(id))), pids=unique(links.map(l=>l.subject).filter(id=>products.has(id)));
    const directProducts=pids.map(id=>products.get(id));
    const deviceIds=unique([...directProducts.map(p=>p.ledger).filter(Boolean),...bids.flatMap(id=>list(brands.get(id).ledger))]).filter(id=>led.has(id));
    const deviceRecords=deviceIds.map(id=>led.get(id)).filter(r=>/device|system|equipment|microneedling|LED|laser/i.test(r.category||''));
    const prices=live(library.menuPrices).filter(p=>s.isCategory?p.service===s.id:p.treatment===s.id);
    const groups=Object.entries(prices.reduce((a,p)=>{(a[p.basis]??=[]).push(p);return a},{})).map(([basis,ps])=>({basis,observations:ps.length,practices:unique(ps.map(p=>p.practice+'|'+p.city+'|'+p.state)).length,states:unique(ps.map(p=>p.state)).length}));
    const subjectIds=new Set([s.id,...bids,...pids,...deviceIds]);
    const directSources=unique([...bids.flatMap(id=>list(brands.get(id).sources)),...directProducts.flatMap(p=>list(p.sources))]).map(id=>sources.get(id)).filter(Boolean);
    const commercial=offers.filter(o=>pids.includes(o.product));
    const flags={
      identity:true,
      brands:bids.length>0,
      equipment:deviceRecords.length>0,
      productPrice:commercial.some(o=>list(o.prices).some(p=>['regular','wholesale','account','quote'].includes(p.kind)))||deviceRecords.some(r=>r.check?.result==='price_and_product_on_page'||/quote/i.test(r.basis||'')),
      requirements:s.isCategory&&s.researched===true,
      marketEvidence:groups.some(g=>g.practices>=3),
      approvedVisual:assets.some(a=>a.subject===s.id&&['own','reviewed'].includes(a.rights)&&/^public\/images\//.test(a.path||'')),
      sourceEvidence:directSources.some(x=>list(x.shows).length>0&&date(x.readOn))
    };
    return {id:s.id,service:s.service,name:s.name,kind:s.isCategory?'service':'treatment',flags,brands:bids.length,products:pids.length,deviceRecords:deviceRecords.length,marketGroups:groups,reviewedVisuals:assets.filter(a=>subjectIds.has(a.subject)).length,staleSources:directSources.filter(x=>age(x.readOn,asOf)>31).length,unknownSourceDates:directSources.filter(x=>!date(x.readOn)).length,missing:Object.keys(flags).filter(k=>!flags[k]),note:'Coverage indicators count explicit links only; requirements and suitability require separate human review. No completeness score.'};
  });
}
// Optional reviewed DOM watches. Exact scoped text, never inference from a number elsewhere.
export function compareWatch(w,observed){
  if(w.status!=='reviewed')return {status:'not_checked',note:'Watch not calibrated'};
  if(!observed||observed.count!==1||typeof observed.text!=='string')return {status:'not_checked',note:'Expected one scoped element'};
  const normalize=s=>String(s).replace(/\s+/g,' ').trim();
  const actual=normalize(observed.text);
  if(!actual.includes(normalize(w.identity)))return {status:'not_checked',note:'Subject identity not present in scope'};
  if(!w.expected||!normalize(w.expected))return {status:'not_checked',note:'No reviewed baseline'};
  if(actual.includes(normalize(w.expected)))return {status:'unchanged',note:'Scoped evidence present; not human approval'};
  return {status:'changed',candidateObservation:{scopedText:actual.slice(0,1500)},note:'Baseline absent in identified scope; review required'};
}

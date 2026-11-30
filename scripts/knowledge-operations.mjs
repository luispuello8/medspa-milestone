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
  const events=[...list(audit.events),...list(audit.monitoring?.events)], latest=new Map();
  for(const d of decisions){if(d.runId===audit.runId)latest.set(d.eventId,d);}
  const rank={high:0,normal:1,low:2};
  return events.filter(e=>['published','monitor'].includes(e.recordStatus)&&ACTIONABLE.includes(e.status)&&(e.status!=='not_checked'||list(e.previousObservation).length>0||e.recordStatus==='monitor')).map(e=>{
    const d=latest.get(e.eventId);
    const state=!d||d.disposition==='unresolved'?'open':d.disposition==='confirm'?'reviewed':'needs-change';
    return {...e,decision:d||null,reviewState:state};
  }).sort((a,b)=>(rank[a.severity]??3)-(rank[b.severity]??3)||a.recordId.localeCompare(b.recordId)||a.sourceUrl.localeCompare(b.sourceUrl));
}
function latestDate(reviewed,audited){return date(audited)&&reviewed<audited;}
export function addReview(audit,history,input){
  if(!audit.runId||![...list(audit.events),...list(audit.monitoring?.events)].some(e=>e.eventId===input.eventId))throw Error('Unknown audit event');
  if(!DISPOSITIONS.includes(input.disposition))throw Error('Invalid disposition');
  if(!String(input.reviewedBy||'').trim()||!String(input.reason||'').trim()||!date(input.reviewedOn))throw Error('Reviewer, date and reason required');
  if(latestDate(input.reviewedOn,audit.startedAt?.slice(0,10)))throw Error('Review cannot predate the audit');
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
  if(w.mode==='exact'?actual===normalize(w.expected):actual.includes(normalize(w.expected)))return {status:'unchanged',note:'Scoped evidence present; not human approval'};
  // A closed FAQ row keeps its answer in the page without showing it. Found there, the words are still present.
  if(w.mode!=='exact'&&typeof observed.collapsed==='string'&&normalize(observed.collapsed).includes(normalize(w.expected)))return {status:'unchanged',note:'Scoped evidence present in a collapsed part of the page; not human approval'};
  return {status:'changed',candidateObservation:{scopedText:actual.slice(0,1500)},note:'Baseline absent in identified scope; review required'};
}

// Review configured discovery roots. An absent/failed previous snapshot is not a baseline.
export function discoveryDelta(target,current,previous){
  const ok=x=>x?.status==='observed'&&Array.isArray(x.links)&&x.links.length>0;
  if(!ok(current))return {id:target.id,status:'not_checked',added:[],missing:[],note:'No complete current catalog observation'};
  if(!ok(previous))return {id:target.id,status:'baseline',added:[],missing:[],note:'First observation; not evidence of new products'};
  const key=x=>x.url;
  const before=new Map(previous.links.map(x=>[key(x),x])),after=new Map(current.links.map(x=>[key(x),x]));
  return {id:target.id,status:'compared',added:current.links.filter(x=>!before.has(key(x))),missing:previous.links.filter(x=>!after.has(key(x))),renamed:current.links.filter(x=>before.has(key(x))&&before.get(key(x)).label!==x.label).map(x=>({url:x.url,before:before.get(x.url).label,after:x.label})),note:'Candidates only; missing link is not proof of discontinuation.'};
}
export function mergeMonitorPages(index,config){
  const rows=new Map(index.map(r=>[r.url,{...r,watches:[],discoveries:[],structured:[]}]));
  const add=(item,kind)=>{if(!/^https:\/\/[^/]+/.test(item.url||''))throw Error('Invalid monitor URL '+item.id);if(!rows.has(item.url))rows.set(item.url,{url:item.url,readOn:'',triedOn:'',wants:[],records:[],watches:[],discoveries:[],structured:[]});rows.get(item.url)[kind].push(item)};
  for(const w of list(config.watches))add(w,'watches');
  for(const d of list(config.discovery))add(d,'discoveries');
  for(const t of list(config.structured))add(t,'structured');
  return [...rows.values()];
}
export function monitoringReport(config,pages,previous={},run){
  const read=url=>pages instanceof Map?pages.get(url):pages[url];
  const events=[],snapshots=[],deltas=[];
  for(const w of list(config.watches)){
    const page=read(w.url);
    const valid=page&&!page.error&&!page.movedTo&&page.status>=200&&page.status<400;
    const x=valid?compareWatch(w,page.scoped?.[w.id]):{status:'not_checked',note:'Source not available at recorded address'};
    events.push({eventId:run.runId+'|watch|'+w.id,recordId:w.subject,recordKind:'watch',recordStatus:'monitor',field:w.field,sourceUrl:w.url,status:x.status,attemptedAt:page?run.today:null,lastVerifiedAt:w.baselineOn||null,previousObservation:[w.expected].filter(Boolean),candidateObservation:x.candidateObservation||null,severity:w.severity||'normal',note:x.note,reviewDisposition:'pending'});
  }
  for(const t of list(config.discovery)){
    const page=read(t.url);
    const ok=page&&!page.error&&!page.movedTo&&page.status>=200&&page.status<400&&page.catalogs?.[t.id]?.links?.length&&!page.catalogs[t.id].truncated;
    const current=ok?{id:t.id,status:'observed',observedOn:run.today,links:page.catalogs[t.id].links}:{id:t.id,status:'not_checked',observedOn:run.today,links:[],note:'Catalog unavailable, empty, moved or incomplete'};
    // Preserve a last successful snapshot across an intermittent failure, but never call it current.
    const previousItem=list(previous.discoverySnapshots).find(x=>x.id===t.id);
    const baseline=previousItem?.status==='observed'?previousItem:previousItem?.lastSuccessful;
    if(!ok&&baseline)current.lastSuccessful=baseline;
    const delta=discoveryDelta(t,current,baseline);
    snapshots.push(current);deltas.push(delta);
    for(const [kind,entries] of [['new-link',delta.added],['missing-link',delta.missing],['renamed-link',delta.renamed||[]]])for(const entry of entries)events.push({eventId:run.runId+'|'+t.id+'|'+kind+'|'+entry.url,recordId:t.id,recordKind:'discovery',recordStatus:'monitor',field:kind,sourceUrl:t.url,status:'changed',attemptedAt:run.today,lastVerifiedAt:null,previousObservation:[],candidateObservation:entry,severity:'normal',note:'Discovery candidate, not a published fact or recommendation',reviewDisposition:'pending'});
  }
  const structuredSnapshots=[],structuredDeltas=[];
  for(const t of list(config.structured)){
    const page=read(t.url),valid=page&&!page.error&&!page.movedTo&&page.status>=200&&page.status<400;
    const p=valid?structuredProductSnapshot(page.jsonLd||[],t.url):{records:[],conflicts:[]};
    const current={id:t.id,status:p.records.length&&!p.conflicts.length?'observed':'not_checked',observedOn:run.today,records:p.records,conflicts:p.conflicts};
    const prev=list(previous.structuredSnapshots).find(x=>x.id===t.id),baseline=prev?.status==='observed'?prev:prev?.lastSuccessful;
    if(current.status!=='observed'&&baseline)current.lastSuccessful=baseline;
    const delta=structuredDelta(current,baseline);
    structuredSnapshots.push(current);structuredDeltas.push({id:t.id,...delta});
    for(const change of delta.changes)events.push({eventId:run.runId+'|structured|'+t.id+'|'+change.key+'|'+change.field,recordId:t.subject,recordKind:'structured-observation',recordStatus:'monitor',field:change.field,sourceUrl:t.url,status:'changed',attemptedAt:run.today,lastVerifiedAt:null,previousObservation:[change.before].filter(v=>v!=null),candidateObservation:change.after,severity:'normal',note:'Merchant metadata changed. Verify exact variant and terms; never automatically update a published price or stock.',reviewDisposition:'pending'});
  }
  return {events,discoverySnapshots:snapshots,discoveryDeltas:deltas,structuredSnapshots,structuredDeltas};
}

// JSON-LD is merchant-provided metadata, not proof of a current professional or regular price.
// Only stable identifiers from a configured product page are compared. No checkout, credentials or patient data.
export function structuredProductSnapshot(documents,origin){
  const records=new Map(), conflicts=new Set();
  const text=v=>typeof v==='string'||typeof v==='number'?String(v).trim().slice(0,2000):'';
  const types=o=>list(Array.isArray(o['@type'])?o['@type']:[o['@type']]).map(t=>text(t).split('/').pop());
  const safeUrl=v=>{if(!v)return '';try{const u=new URL(v,origin);if(u.protocol!=='https:'||u.origin!==new URL(origin).origin)return '';u.hash='';return u.href;}catch{return ''}};
  function visit(o,depth=0){
    if(depth>12||o==null||typeof o!=='object')return;
    if(Array.isArray(o)){for(const x of o.slice(0,500))visit(x,depth+1);return;}
    if(types(o).includes('Product')){
      const sku=text(o.sku),gtin=text(o.gtin||o.gtin13||o.gtin14||o.gtin12||o.gtin8),url=safeUrl(o.url||o['@id']||'');
      const key=sku?'sku:'+sku:gtin?'gtin:'+gtin:url?'url:'+url:'';
      if(key&&text(o.name)){
        const offers=list(Array.isArray(o.offers)?o.offers:[o.offers]).filter(x=>x&&typeof x==='object'&&types(x).includes('Offer')).map(x=>({amount:text(x.price),currency:text(x.priceCurrency),availability:text(x.availability).split('/').pop(),url:safeUrl(x.url||''),priceValidUntil:text(x.priceValidUntil)})).filter(x=>x.amount||x.availability).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
        const value={key,sku,gtin,url,name:text(o.name),description:text(o.description),offers};
        if(records.has(key)&&JSON.stringify(records.get(key))!==JSON.stringify(value))conflicts.add(key);else records.set(key,value);
      }
    }
    for(const key of ['@graph','hasVariant','mainEntity','itemListElement','item'])if(o[key])visit(o[key],depth+1);
  }
  for(const raw of list(documents).slice(0,40)){try{const v=typeof raw==='string'?JSON.parse(raw):raw;visit(v);}catch{}}
  return {records:[...records.values()].filter(x=>!conflicts.has(x.key)).sort((a,b)=>a.key.localeCompare(b.key)),conflicts:[...conflicts],note:'Merchant structured observations only; not an independently verified price, stock or clinical claim.'};
}
export function structuredDelta(current,previous){
  if(current?.status!=='observed'||!list(current.records).length)return {status:'not_checked',changes:[]};
  if(previous?.status!=='observed'||!list(previous.records).length)return {status:'baseline',changes:[]};
  const old=new Map(previous.records.map(x=>[x.key,x])),now=new Map(current.records.map(x=>[x.key,x])),changes=[];
  for(const [key,p] of now){
    if(!old.has(key)){changes.push({key,field:'new-identity',before:null,after:p.name});continue}
    const b=old.get(key);
    for(const field of ['name','description','offers','sku','gtin'])if(JSON.stringify(p[field])!==JSON.stringify(b[field]))changes.push({key,field,before:b[field],after:p[field]});
  }
  for(const [key,p] of old)if(!now.has(key))changes.push({key,field:'missing-identity',before:p.name,after:null});
  return {status:'compared',changes};
}

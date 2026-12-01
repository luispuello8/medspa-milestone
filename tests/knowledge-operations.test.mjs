import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from '../scripts/audit.mjs';
import * as O from '../scripts/knowledge-operations.mjs';
import { renderKnowledgeCenter as R } from '../scripts/knowledge-report.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
(function(test,assert,A,O,R,library,ledger,guide,audit,config){
 const run={runId:"test-2027-01-02",today:"2027-01-02"};
 test("each record retains its own evidence age on shared URLs",()=>{
   const l={sources:[{id:"old",url:"https://example.org/",shows:["old"],readOn:"2026-09-01"},{id:"new",url:"https://example.org/",shows:["new"],readOn:"2026-12-31"}],brands:[{id:"a",status:"published",sources:["old"]},{id:"b",status:"published",sources:["new"]},{id:"c",status:"published",sources:["old","new"]}]};
   const idx=A.auditIndex(l,{records:[]});const ev=A.auditEvents(idx,new Map(),run).events;
   assert.equal(idx.length,1);assert.equal(ev.find(x=>x.recordId==="a").lastVerifiedAt,"2026-09-01");assert.equal(ev.find(x=>x.recordId==="a").status,"stale");assert.equal(ev.find(x=>x.recordId==="b").status,"not_checked");assert.equal(ev.find(x=>x.recordId==="c").lastVerifiedAt,"2026-09-01");
 });
 test("positive evidence is required, and same price for two durations is not conflated",()=>{
   const l={menuPrices:[{id:"a",source:"https://example.org/",amount:100,minutes:30,status:"published",readOn:"2026-11-30"},{id:"b",source:"https://example.org/",amount:100,minutes:60,status:"published",readOn:"2026-11-30"}]};
   const i=A.auditIndex(l,{records:[]}), [a,b]=i[0].wants;
   const pages=new Map([[i[0].url,{status:200,found:["$100"],missing:["$100"],foundKeys:[A.observationKey(a)],missingKeys:[A.observationKey(b)]}]]);
   const x=A.auditEvents(i,pages,run).events;
   assert.equal(x[0].status,"unchanged");assert.equal(x[1].status,"changed");
   pages.set(i[0].url,{status:200,found:[],missing:[]});
   assert.ok(A.auditEvents(i,pages,run).events.every(e=>e.status==="not_checked"));
 });
 test("review is append-only, exact evidence required to confirm, and canonical records remain unchanged",()=>{
   const before=JSON.stringify(audit), q=O.reviewQueue(audit);
   assert.ok(q.length>=4);
   const e=q[0],base={eventId:e.eventId,reviewedBy:"Reviewer",reviewedOn:"2026-12-01",reason:"Check the replacement page",disposition:"correction-needed"};
   let h=O.addReview(audit,[],base);assert.equal(h.length,1);assert.equal(O.reviewQueue(audit,h).find(x=>x.eventId===e.eventId).reviewState,"needs-change");
   assert.throws(()=>O.addReview(audit,h,{...base,disposition:"confirm"}),/exact evidence/);
   assert.throws(()=>O.addReview(audit,h,{...base,eventId:"unknown"}),/Unknown/);
   const h2=O.addReview(audit,h,{...base,disposition:"confirm",evidence:[{url:e.sourceUrl,shows:"Verified fixture text"}]});assert.equal(h2.length,2);assert.equal(h2[1].supersedes,1);assert.equal(h.length,1);assert.equal(O.reviewQueue(audit,h2).find(x=>x.eventId===e.eventId).reviewState,"reviewed");assert.equal(JSON.stringify(audit),before);
 });
 test("watch failure is not a change; changed exact field is a proposal",()=>{
   const w={status:"reviewed",identity:"SKU 1",expected:"SKU 1 | Pack 24",mode:"exact"};
   assert.equal(O.compareWatch(w,{count:0,text:""}).status,"not_checked");
   assert.equal(O.compareWatch(w,{count:1,text:"SKU 2 | Pack 24"}).status,"not_checked");
   assert.equal(O.compareWatch(w,{count:1,text:"SKU 1 | Pack 24"}).status,"unchanged");
   assert.equal(O.compareWatch(w,{count:1,text:"SKU 1 | Pack 48"}).status,"changed");
 });
 test("discovery preserves last successful baseline across blocked runs and never infers retirement",()=>{
   const t={id:"d",url:"https://example.org/catalog"},cfg={watches:[],discovery:[t]},a={url:"https://example.org/products/a",label:"A"},b={url:"https://example.org/products/b",label:"B"};
   const first=O.monitoringReport(cfg,new Map([[t.url,{status:200,catalogs:{d:{links:[a],truncated:false}}}]]),{},run);
   assert.equal(first.discoveryDeltas[0].status,"baseline");assert.equal(first.events.length,0);
   const blocked=O.monitoringReport(cfg,new Map([[t.url,{status:503}]]),first,run);
   assert.equal(blocked.discoverySnapshots[0].status,"not_checked");assert.equal(blocked.discoverySnapshots[0].lastSuccessful.links[0].url,a.url);
   const second=O.monitoringReport(cfg,new Map([[t.url,{status:200,catalogs:{d:{links:[b],truncated:false}}}]]),blocked,run);
   assert.equal(second.discoveryDeltas[0].added[0].url,b.url);assert.equal(second.discoveryDeltas[0].missing[0].url,a.url);assert.equal(second.events.length,2);assert.ok(second.events.every(e=>e.recordStatus==="monitor"));
 });
 test("real current catalog is reported without inflating gaps or changing source data",()=>{
   const before=JSON.stringify(library)+JSON.stringify(ledger)+JSON.stringify(guide);
   const rows=O.coverage(library,ledger,guide,"2026-11-30");
   assert.equal(rows.length,guide.services.length+guide.treatments.length);
   assert.equal(rows.find(x=>x.id==="inject").flags.requirements,true,"injectables have purchasing research since library 10");
   assert.equal(rows.find(x=>x.id==="skin").flags.brands,true);
   assert.equal(rows.find(x=>x.id==="trt:signature").flags.marketEvidence,true);
   assert.equal(rows.find(x=>x.id==="trt:signature").flags.approvedVisual,false);
   const merged=O.mergeMonitorPages(A.auditIndex(library,ledger),config);
   assert.equal(new Set(merged.map(x=>x.url)).size,merged.length);assert.ok(merged.some(x=>x.watches.length>0));assert.ok(merged.some(x=>x.discoveries.length>0));
   const html=R({library,ledger,guide,audit,decisions:[],asOf:"2026-11-30"});
   assert.ok(html.includes("Knowledge Center"));assert.ok(html.includes("MMV-029"));assert.ok(html.includes("Signature facial"));assert.ok(html.includes("No discovery snapshot"));
   assert.equal(JSON.stringify(library)+JSON.stringify(ledger)+JSON.stringify(guide),before);
 });
 test("dashboard escapes evidence and does not turn unsafe strings into links",()=>{
   const x=JSON.parse(JSON.stringify(audit));x.events=[{eventId:"x",recordId:"<script>bad</script>",recordKind:"test",recordStatus:"published",field:"test",sourceUrl:"javascript:alert(1)",status:"changed",severity:"high",previousObservation:["<img src=x onerror=alert(1)>"],note:"test"}];
   const html=R({library,ledger,guide,audit:x,decisions:[],asOf:"2026-11-30"});
   assert.ok(html.includes("&lt;script&gt;bad"));assert.ok(!html.includes('href="javascript:'));assert.ok(!html.includes("<img src=x"));
 });
})(test,assert,A,O,R,read('knowledge/research/library.json'),read('knowledge/research/vendor-ledger.json'),read('knowledge/guide/guide.json'),read('knowledge/research/audits/2026-11-baseline.json'),read('knowledge/research/monitoring.json'));

test('structured product observations distinguish variants and never infer regular pricing',()=>{
  const docs=[{"@type":"ProductGroup",hasVariant:[{"@type":"Product",sku:"A-24",name:"Kit 24",description:"24 kits",offers:{"@type":"Offer",price:100,priceCurrency:"USD",availability:"https://schema.org/InStock"}},{"@type":"Product",sku:"A-48",name:"Kit 48",description:"48 kits",offers:{"@type":"Offer",price:180,priceCurrency:"USD"}}]}];
  const first=O.structuredProductSnapshot(docs,"https://example.org/product");
  assert.equal(first.records.length,2);assert.equal(first.records[0].offers[0].amount,"100");assert.equal(first.records[0].offers[0].regular,undefined);
  const next=JSON.parse(JSON.stringify(docs));next[0].hasVariant[0].offers.price=110;next[0].hasVariant[0].description="24 kits, updated contents";next[0].hasVariant.pop();
  const changed=O.structuredDelta({status:"observed",records:O.structuredProductSnapshot(next,"https://example.org/product").records},{status:"observed",records:first.records});
  assert.equal(changed.status,"compared");assert.ok(changed.changes.some(c=>c.key==="sku:A-24"&&c.field==="offers"));assert.ok(changed.changes.some(c=>c.field==="description"));assert.ok(changed.changes.some(c=>c.key==="sku:A-48"&&c.field==="missing-identity"));
  assert.equal(O.structuredDelta({status:"not_checked",records:[]},{status:"observed",records:first.records}).status,"not_checked");
  assert.equal(O.structuredDelta({status:"observed",records:first.records},null).status,"baseline");
  const conflict=O.structuredProductSnapshot([docs[0].hasVariant[0],{...docs[0].hasVariant[0],name:"Different model"}],"https://example.org/product");
  assert.equal(conflict.records.length,0);assert.equal(conflict.conflicts[0],"sku:A-24");
});

test('published menu evidence rejects starting prices, mismatched duration and unrelated amounts',()=>{
  const w={price:100,minutes:60,label:"Signature Facial",basis:"menu"};
  assert.equal(A.priceEvidence("Signature Facial Price: $100 Duration: 60 min",w),true);
  assert.equal(A.priceEvidence("Signature Facial $10060 min",w),true);
  assert.equal(A.priceEvidence("Signature Facial Price: $100+ Duration: 60 min",w),false);
  assert.equal(A.priceEvidence("Signature Facial Price: from $100 Duration: 60 min",w),false);
  assert.equal(A.priceEvidence("Signature Facial Price: $100 Duration: 30 min",w),false);
  assert.equal(A.priceEvidence("Other service Price: $100 Duration: 60 min",w),false);
  assert.equal(A.priceEvidence("Signature Facial $1000 60 min",w),false);
  assert.equal(A.priceEvidence("Regular price $1,795.00",{price:1795}),true);
  assert.equal(A.priceEvidence("Price $49.95",{price:49.95}),true);
});

test('words inside a closed FAQ row count as present, and an exact watch never uses them', () => {
  const w = { status: 'reviewed', mode: 'contains', identity: 'minimum order requirement', expected: 'We do not have any order requirements.' };
  const page = { count: 1, text: 'Do you have an opening or minimum order requirement? +', collapsed: 'Do you have an opening or minimum order requirement? We do not have any order requirements.' };
  assert.equal(O.compareWatch(w, page).status, 'unchanged');
  assert.match(O.compareWatch(w, page).note, /collapsed/);
  assert.equal(O.compareWatch(w, { ...page, collapsed: page.text }).status, 'changed', 'gone from the whole page is still a change');
  assert.equal(O.compareWatch({ ...w, mode: 'exact' }, page).status, 'changed');
  assert.equal(O.compareWatch(w, { count: 1, text: 'Shipping', collapsed: page.collapsed }).status, 'not_checked', 'the subject must still be shown');
});

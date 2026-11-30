import test from 'node:test';
import {readFileSync} from 'node:fs';
import '../public/launch-model.js';
import '../public/launch-personalization.js';
import '../public/launch-knowledge.js';
import '../public/launch-engine.js';
import '../public/launch-decision-intelligence.js';
import '../public/launch-engine-adapter.js';
import {cleanSnapshot} from '../server/plan-worker.mjs';
const catalog=JSON.parse(readFileSync(new URL('../knowledge/drafts/decision-options-v2.json',import.meta.url),'utf8'));
const fixture=JSON.parse(readFileSync(new URL('../docs/examples/emma-profile.json',import.meta.url),'utf8')).snapshot;
function register(test,root,catalog,fixture,cleanSnapshot) {
 const D=root.MMDecision,E=root.MMEngine,A=root.MMEngineAdapter,asOf="2026-11-30";
 const copy=x=>JSON.parse(JSON.stringify(x)),ok=(x,m)=>{if(!x)throw Error(m||"Assertion failed")},eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m||`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`),reject=(f,m)=>{let caught=false;try{f()}catch(e){caught=true;if(m)ok(String(e).includes(m),String(e))}ok(caught,"Expected rejection")};
 const compare=(decisionId,goal,extra={})=>D.compareCatalog(E,catalog,{decisionId,goal,asOf,...extra});
 const makeRoom=()=>{const s=copy(fixture);s.answers.owned=[];return s;};
 const getPlan=s=>A.buildSnapshot(s,{asOf});
 const makeChoice=(s,baseLineId,id="expense:v2-bed-quote",amount=625)=>({expectedPlanHash:getPlan(s).hash,baseLineId,id,label:"Treatment bed quote",amount,basis:"quote",date:asOf});
 test("actual engine: reviewed catalog displays regular and renewal references but does not invent missing costs",()=>{
  const r=compare("website-booking","cost");eq(r.recommendation,null);eq(r.options[0].costs.total,null);eq(r.options[1].costs.total,null);
  eq(r.options[0].costs.summary.recurring.monthly,15.99);eq(r.options[1].costs.summary.recurring.monthly,28);
 });
 test("actual engine: treatment bed sale prices never become delivered estimates",()=>{
  const r=compare("treatment-bed","cost");ok(r.options.every(o=>o.costs.total===null));eq(r.options[0].costs.references[0].amount,479);eq(r.options[0].costs.references[0].usableAsBaseline,false);
 });
 test("workflow preference can distinguish two beds without claiming a price winner",()=>{
  const r=compare("treatment-bed","workflow");eq(r.recommendation,"skinact-cleo");ok(r.options[1].pros.length>0);
 });
 test("private quotes give comparable modeled costs without mutating market research",()=>{
  const old=JSON.stringify(catalog);
  const p=["skinact-elegance","skinact-cleo"].flatMap((optionId,i)=>[{optionId,key:"delivered-bed",amount:i?1600:650,basis:"quote",date:asOf},{optionId,key:"maintenance",amount:i?120:0,basis:"her_estimate"}]);
  const r=compare("treatment-bed","cost",{privateCostOverrides:p});eq(r.recommendation,"skinact-elegance");eq(r.options[0].costs.total,650);eq(r.options[1].costs.total,1720);eq(JSON.stringify(catalog),old);
 });
 test("expired quotes remain unknown",()=>{
  const r=compare("treatment-bed","cost",{privateCostOverrides:[{optionId:"skinact-elegance",key:"delivered-bed",amount:650,basis:"quote",date:"2026-11-01",expires:"2026-11-15"}]});
  eq(r.options[0].costs.total,null);ok(r.options[0].costs.missing.includes("delivered-bed"));
 });
 test("stale vendor evidence cannot produce a recommendation",()=>{const r=compare("treatment-bed","workflow",{asOf:"2027-01-01"});eq(r.recommendation,null);ok(r.options.every(x=>x.fit==="needs_confirmation"));});
 test("existing website and booking capabilities prevent needless purchase recommendation",()=>{
  const r=compare("website-booking","simplicity",{profile:{subscriptions:[{confirmedCaps:["cap:booking","cap:website"]}]}});
  eq(r.recommendation,null);eq(r.alreadyCovered,["cap:booking","cap:website"]);
 });
 test("a clinical requirement stays unresolved rather than implying medical suitability",()=>{
  const r=compare("website-booking","simplicity",{additionalRequiredCapabilities:["cap:clinical_records"]});ok(r.options.every(o=>o.unknownRequired.includes("cap:clinical_records")));eq(r.recommendation,null);
 });
 test("an unverified custom product cannot win by claiming a capability",()=>{
  const r=compare("treatment-bed","workflow",{customOptions:[{id:"custom:chair",decisionId:"treatment-bed",title:"My bed",url:"https://examplevendor.com/bed",amount:200,capabilities:[{id:"cap:adjustable_bed",status:"included"}]}]});
  eq(r.options[2].fit,"needs_confirmation");eq(r.recommendation,null);
 });
 test("affiliate fields cannot influence comparison",()=>{
  const c=copy(catalog);c.decisions[1].options[0].affiliateCommission=99999;
  eq(D.compareCatalog(E,c,{decisionId:"treatment-bed",goal:"workflow",asOf}).recommendation,"skinact-cleo");
 });
 test("custom product URL normalization and consent-limited submission",()=>{
  const p=D.normalizeCustomProduct({id:"custom:bed",decisionId:"treatment-bed",title:"My bed",amount:480,url:"https://shop.vendor.com/bed?secret=123#abc"});
  eq(p.url,"https://shop.vendor.com/bed");eq(p.basis,"her_estimate");eq(D.researchSubmission(p,{}),null);
  eq(D.researchSubmission(p,{sharePublicLink:true,confirmPublicPage:true}),{url:"https://shop.vendor.com/bed",category:"treatment-bed",status:"pending_review"});
  reject(()=>D.normalizeCustomProduct({...p,url:"https://me@shop.vendor.com/bed"}));reject(()=>D.researchSubmission({...p,url:"https://shop.vendor.com/checkout/123"},{sharePublicLink:true,confirmPublicPage:true}));
  reject(()=>D.researchSubmission({...p,decisionId:"my.private.category"},{sharePublicLink:true,confirmPublicPage:true}));
 });
 test("actual engine: room queue respects ownership and flexible linen collection",()=>{
  const s=copy(fixture),p=getPlan(s),q=D.purchasingQueue(p,root.MMKnowledge,A.profile(s.answers,s.work));
  ok(q.groups.alreadyHave.some(x=>x.key.includes("eq:chair")));ok(q.groups.buyWhenConvenient.some(x=>x.key==="eq:linens"));
 });
 test("dreamers defer purchasing and ordered assets require receipt review",()=>{
  const s=makeRoom();s.answers.stage="exploring";const q=D.purchasingQueue(getPlan(s),root.MMKnowledge,A.profile(s.answers,s.work));
  ok(q.groups.later.some(x=>x.key==="eq:linens"));
  const ordered={items:[{kind:"equipment",key:"a",assetId:"a",owned:true,title:"Bed",ref:{id:"eq:chair"}}]};
  eq(D.purchasingQueue(ordered,root.MMKnowledge,{assets:[{id:"a",status:"ordered"}]}).groups.review.length,1);
 });
 test("actual engine: replacing a legacy cost with a quote counts exactly once",()=>{
  const s=makeRoom(),old=JSON.stringify(s),p=getPlan(s);
  const r=D.previewCostChoice(A,s,makeChoice(s,"legacy:purchase-chair"),asOf);
  eq(r.impact.opening.knownDelta,625);eq(r.impact.opening.complete,false);eq(JSON.stringify(s),old);
  const next=getPlan(r.proposedSnapshot);eq(next.costs.lines.filter(l=>l.slot==="slot:chair"&&l.included).length,1);
  eq(next.costs.lines.find(l=>l.id==="legacy:purchase-chair").included,false);eq(r.beforeHash,p.hash);
 });
 test("switching to another quote retains the old alternative without double counting",()=>{
  const s=makeRoom(),one=D.previewCostChoice(A,s,makeChoice(s,"legacy:purchase-chair"),asOf);
  const two=D.previewCostChoice(A,one.proposedSnapshot,makeChoice(one.proposedSnapshot,"expense:v2-bed-quote","expense:second-bed",550),asOf);
  eq(two.impact.opening.knownDelta,-75);const next=getPlan(two.proposedSnapshot);
  eq(next.costs.lines.filter(l=>l.slot==="slot:chair"&&l.included).length,1);
  eq(next.costs.lines.find(l=>l.id==="expense:v2-bed-quote").included,false);
 });
 test("actual purchases and stale plan revisions cannot be overwritten",()=>{
  const s=makeRoom();reject(()=>D.previewCostChoice(A,s,makeChoice(s,"legacy:software"),asOf),"recorded purchase");
  reject(()=>D.previewCostChoice(A,s,{...makeChoice(s,"legacy:purchase-chair"),expectedPlanHash:"old"},asOf),"plan changed");
 });
 test("generated placeholder is replaced without leaving a second unknown cost",()=>{
  const s=makeRoom(),p=getPlan(s),base=p.costs.lines.find(l=>l.slot==="slot:buildout"&&l.included);
  ok(base&&base.id.startsWith("slot:"));const r=D.previewCostChoice(A,s,makeChoice(s,base.id,"expense:buildout",1200),asOf);
  eq(r.impact.opening.knownDelta,1200);const next=getPlan(r.proposedSnapshot);eq(next.costs.lines.filter(l=>l.slot==="slot:buildout"&&l.included).length,1);
 });
 test("private custom choice survives actual saved-plan sanitizer and uses one expense",()=>{
  const s=makeRoom(),p=getPlan(s),raw={id:"custom:bed",decisionId:"treatment-bed",title:"My chosen bed",url:"https://vendor.com/bed?private=1",amount:580};
  const r=D.previewCustomProductChoice(A,s,{product:raw,expectedPlanHash:p.hash,baseLineId:"legacy:purchase-chair",costLineId:"expense:custom-bed"},asOf);
  const saved=cleanSnapshot(r.proposedSnapshot),next=getPlan(saved);
  eq(saved.work.engine.customProducts[0].url,"https://vendor.com/bed");eq(saved.work.engine.customProducts[0].costLineId,"expense:custom-bed");
  eq(next.costs.lines.filter(l=>l.slot==="slot:chair"&&l.included).length,1);eq(next.costs.opening.known-p.costs.opening.known,580);
  eq(A.safeProgress(saved.work).customProducts.length,1);
 });
 test("saving an unpriced private product alone does not change the canonical financial plan",()=>{
  const s=makeRoom(),p=getPlan(s),next=D.addCustomProduct(s,{id:"custom:unpriced",decisionId:"treatment-bed",title:"Saved option",url:"https://vendor.com/bed",amount:null});
  eq(getPlan(next).hash,p.hash);eq(cleanSnapshot(next).work.engine.customProducts[0].amount,null);
 });
 test("removing an expense preserves private product metadata and unlinks the obsolete expense",()=>{
  const s=makeRoom(),p=getPlan(s),r=D.previewCustomProductChoice(A,s,{product:{id:"custom:bed",decisionId:"treatment-bed",title:"Bed",amount:580},expectedPlanHash:p.hash,baseLineId:"legacy:purchase-chair",costLineId:"expense:custom-bed"},asOf);
  const w=r.proposedSnapshot.work;w.engine.costLines=[];w.engine.costComparisons={};
  const exported=A.safeProgress(w);eq(exported.customProducts[0].costLineId,undefined);eq(exported.customProducts.length,1);
 });
 test("invalid custom product references and duplicate IDs rejected",()=>{
  const p={id:"custom:bed",decisionId:"treatment-bed",title:"My bed",amount:100};
  reject(()=>D.normalizeCustomProducts([p,p]));reject(()=>D.normalizeCustomProducts([{...p,costLineId:"expense:missing"}]));reject(()=>D.normalizeCustomProduct({...p,amount:-1}));
 });
}
register(test,globalThis,catalog,fixture,cleanSnapshot);

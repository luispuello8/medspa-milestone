// Read-only observation of current behavior, not a proposed production engine or passing regression suite.
// From repo root: node design/research/adaptive-journey-baseline.mjs
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const G=require('../../public/launch-guide.js');
const K=require('../../public/launch-guide-knowledge.js');
function probe(G,K) {
  const asOf='2026-11-30';
  const base={role:'esthetician',region:'Rhode Island',services:['skin'],stage:'planning',foundation:'not_started',location:'searching',owned:[],suppliers:'new',digital:[],blocker:'business'};
  const init=a=>{
    let p=G.begin(G.emptyProgress(),asOf);
    if(a.services.length){for(const id of a.services)p=G.setIntent(p,K,id,'open',asOf);p=G.saveVision(p,K,asOf,'know')}
    return p;
  };
  const capture=(name,a,p)=>{
    const g=G.build({answers:a,progress:p,knowledge:K,asOf});
    const b=g.areas.find(x=>x.id==='business');
    return {name,target:g.openingDate,timing:g.timing,stage:a.stage,next:g.next,practiceName:g.practiceName,
      business:{done:b.done,doneCount:b.doneCount,total:b.total,litOn:b.litOn,registerDue:b.steps.find(x=>x.id==='step:biz-register')?.due||null,
        steps:b.steps.map(x=>({id:x.id,done:x.done,fromAssessment:x.fromAssessment,due:x.due}))},
      effectiveOpeningServices:g.menu.now.map(x=>x.id),requirements:g.comply.map(x=>x.id),onFile:g.complySummary.onFile,scopeOpen:g.complySummary.scopeOpen,
      money:{spent:g.money.spent,quoted:g.money.quoted,capital:g.money.capital},queue:g.shop.queue};
  };
  const sample=[
    ['distant',{...base,target:'2027-11-30'}],
    ['middle',{...base,target:'2027-05-30'}],
    ['near',{...base,target:'2027-01-29'}],
    ['undated-explorer',{...base,stage:'exploring'}],
    ['no-services',{...base,stage:'exploring',services:[]}],
    ['reported-foundation',{...base,role:'rn',region:'Florida',services:['inject'],target:'2027-01-29',foundation:'reviewed',location:'secured'}],
    ['started-foundation',{...base,foundation:'started'}],
  ];
  const observations=sample.map(([n,a])=>capture(n,a,init(a)));
  const a=sample[0][1];let p=init(a);
  p=G.setBlank(p,K,'practice_name','Example Studio');
  observations.push(capture('working-name',a,p));
  p=G.choose(p,K,'dec:biz-help','cpa',asOf);
  p=G.setStep(p,K,'step:adviser-call',true,asOf);
  p=G.setStep(p,K,'step:biz-name',true,asOf);
  observations.push(capture('early-after-adviser-and-name',a,p));
  const moved=G.setBlank(p,K,'opening_date','2027-01-29');
  observations.push(capture('target-moved',a,moved));
  const clinical={...base,role:'rn',region:'Florida',services:['inject'],target:'2027-11-30'};
  const cp=init(clinical);
  observations.push(capture('inject-opening',clinical,cp));
  observations.push(capture('inject-removed',clinical,G.setIntent(cp,K,'inject','remove',asOf)));
  observations.push(capture('inject-later',clinical,G.setIntent(cp,K,'inject','later',asOf)));
  const first=G.markLit(G.emptyProgress(),K,'business','2026-10-01');
  const repeated=G.markLit(first,K,'business',asOf);
  const at=n=>observations.find(x=>x.name===n);
  const findings=[
    {id:'same-due-across-targets',observed:['middle','near'].every(n=>at(n).business.registerDue===at('distant').business.registerDue)},
    {id:'undated-filing-due',observed:!!at('undated-explorer').business.registerDue},
    {id:'no-services-adviser-next',observed:at('no-services').next?.id==='dec:biz-help'},
    {id:'premature-filing-next',observed:at('early-after-adviser-and-name').next?.id==='step:biz-register'},
    {id:'target-move-same-filing-due',observed:at('early-after-adviser-and-name').business.registerDue===at('target-moved').business.registerDue},
    {id:'reported-complete-with-open-requirements',observed:at('reported-foundation').business.done&&at('reported-foundation').onFile===0&&at('reported-foundation').requirements.length>0},
    {id:'started-infers-name',observed:!at('started-foundation').practiceName&&at('started-foundation').business.steps.find(x=>x.id==='step:biz-name').done},
    {id:'last-service-removed-ghost-requirement',observed:!at('inject-removed').effectiveOpeningServices.length&&at('inject-removed').requirements.includes('comp:scope-inject')},
    {id:'repeat-light-overwrites-first-date',observed:repeated.lit.business!==first.lit.business},
    {id:'working-name-is-local-only',observed:!G.shareable(p).blanks.practice_name}
  ];
  return {asOf,engine:G.VERSION,guide:K.id,library:K.libraryId,observations,findings,firstLit:first.lit.business,repeatedLit:repeated.lit.business};
}

console.log(JSON.stringify(probe(G,K),null,2));

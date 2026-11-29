import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../public/launch-engine.js');
const pilot = require('../public/launch-knowledge.js');
const AS_OF = '2026-11-29';
const clone = value => JSON.parse(JSON.stringify(value));
const source = {url:'https://example.org/official',title:'Fixture source',publisher:'Fixture authority',kind:'official',retrievedAt:AS_OF};
function rec(id, library, body, extra = {}) {
  return {id,library,version:1,materialVersion:1,status:'published',title:id,
    body,sources:[],reviewBy:'2027-02-01',editorial:true,...extra};
}
function fixture() {
  const milestone = (id,area,body={}) => rec(id,'milestones',{area,legacyId:id.slice(3),summary:'A useful decision.',action:'Record a decision.',appliesWhen:{always:true},questions:[],after:[],costSlots:[],...body});
  return {schemaVersion:'1.1',id:'test.1',records:[
    rec('svc:skin','services',{family:'facial_studio',support:'supported',needs:[{ref:'eq:chair',importance:'essential'},{ref:'cap:booking',importance:'common'}]}),
    rec('svc:micro','services',{family:'medical_aesthetics',support:'supported',needs:[{ref:'eq:device',importance:'essential'},{ref:'ms:device',importance:'common'},{ref:'cap:records',importance:'common'}]}),
    rec('svc:laser','services',{family:'medical_aesthetics',support:'not_supported_yet',needs:[]}),
    rec('svc:unsure','services',{family:'undecided',support:'not_supported_yet',needs:[]}),
    milestone('ms:region','business',{clarifies:'state',priority:0}),
    milestone('ms:services','business',{clarifies:'services',priority:0}),
    milestone('ms:scope','business',{questions:['q:scope'],contextScope:['state','role','service'],priority:10}),
    milestone('ms:space','location',{questions:['q:space'],commitment:'costly',contextScope:['state','service','location'],priority:20}),
    milestone('ms:tech','technology',{questions:['q:software'],costSlots:['slot:software'],contextScope:['service','vendor'],priority:25}),
    milestone('ms:costs','finances',{deferred:true,priority:80}),
    milestone('ms:opening','business',{after:[{ref:'ms:scope',strict:true}],priority:90}),
    milestone('ms:device','equipment',{appliesWhen:{service:['svc:micro']},costSlots:['slot:device','slot:tips','slot:maintenance']}),
    rec('eq:chair','equipment',{category:'furnishing',tier:'launch_essential',purpose:'A treatment chair.',questions:['q:fit'],ownedChecks:['Review your existing chair.'],consumables:[],costSlots:['slot:chair']}),
    rec('eq:device','equipment',{category:'device',tier:'launch_essential',purpose:'An exact model to confirm.',questions:['q:fit'],ownedChecks:['q:fit'],costSlots:['slot:device','slot:tips','slot:maintenance'],coverageDomains:['professional_scope']}),
    rec('cost:chair','costs',{slot:'slot:chair',itemRef:'eq:chair',kind:'opening',cadence:'one_time',required:false}),
    rec('cost:device','costs',{slot:'slot:device',itemRef:'eq:device',kind:'opening',cadence:'one_time',required:false}),
    rec('cost:tips','costs',{slot:'slot:tips',itemRef:'eq:device',kind:'recurring',cadence:'per_use',required:false}),
    rec('cost:maintenance','costs',{slot:'slot:maintenance',itemRef:'eq:device',kind:'recurring',cadence:'annual',required:false}),
    rec('cost:software','costs',{slot:'slot:software',kind:'recurring',cadence:'monthly',required:false}),
    rec('cost:optional','costs',{slot:'slot:optional',kind:'opening',cadence:'one_time',required:false,appliesWhen:{always:true}}),
    rec('q:scope','questions',{text:'Confirm the scope for {service} in {state}.',why:'A question to take to your adviser.',importance:'before_commit',scope:['state','role','service'],appliesWhen:{always:true},askWho:['Relevant board'],attachTo:[]}),
    rec('q:space','questions',{text:'Confirm this exact address.',importance:'before_commit',scope:['state','service','location'],appliesWhen:{always:true},askWho:['Local authority'],attachTo:[]}),
    rec('q:fit','questions',{text:'Confirm the suitability of {item}.',importance:'before_commit',scope:['state','role','service','location','asset'],appliesWhen:{always:true},askWho:['Qualified adviser'],attachTo:['eq:*']}),
    rec('q:software','questions',{text:'Confirm the exact subscription tier.',importance:'before_commit',scope:['vendor'],appliesWhen:{always:true},askWho:['Vendor'],attachTo:[]}),
    rec('tech:a','technology',{url:'https://example.org/a',capabilities:[{cap:'cap:booking',availability:'available'},{cap:'cap:records',availability:'available'}],fit:{families:['facial_studio','medical_aesthetics']},questions:['q:software'],costSlots:['slot:software']},{editorial:false,sources:[source],verifiedAt:AS_OF}),
    rec('tech:b','technology',{url:'https://example.org/b',capabilities:[{cap:'cap:booking',availability:'available'}],fit:{families:['facial_studio']},questions:['q:software'],costSlots:['slot:software']},{editorial:false,sources:[source],verifiedAt:AS_OF}),
    rec('warn:ma','warnings',{severity:'high',domain:'professional_scope',headline:'A fixture-specific issue',summary:'Confirm this fixture issue.',appliesWhen:{all:[{state:['Massachusetts']},{service:['svc:micro']}]},affects:['eq:device'],standing:'current',confirmWith:[]},{editorial:false,sources:[source],verifiedAt:AS_OF}),
    rec('cov:ma','coverage',{state:'Massachusetts',domain:'professional_scope',roles:['np'],services:['svc:micro'],level:'researched',reviewed:['warn:ma']},{editorial:false,sources:[source],verifiedAt:AS_OF}),
    rec('cov:default','coverage',{state:'*',domain:'professional_scope',level:'not_researched',reviewed:[],gaps:['Not researched.']})
  ]};
}
function profile(extra={}) { return {id:'emma',state:'Massachusetts',role:'np',stage:'planning',services:['svc:skin'],biggestChallenge:'technology',locationId:'room-1',assets:[],subscriptions:[],...extra}; }
function build(options={}) { return E.buildPlan({profile:profile(),progress:{},snapshot:fixture(),asOf:AS_OF,...options}); }
function complete(plan,key) { const item=plan.items.find(i=>i.key===key);return {state:'done',materialVersion:item.ref.materialVersion,contextKey:item.contextKey}; }
function freeze(value) { if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);} return value; }
function line(id,amount,extra={}) { return {id,slot:'slot:custom',amount,kind:'recurring',cadence:'monthly',basis:'actual',...extra}; }

test('SHA-256 matches Node on ASCII, UTF-8, surrogate and block-boundary vectors', () => {
  for (const value of ['', 'abc', 'a'.repeat(56), 'a'.repeat(127), 'Emma’s plan 🌱', '\ud800']) {
    assert.equal(E.sha256(value),createHash('sha256').update(value).digest('hex'));
  }
  assert.equal(E.canonicalStringify({z:0,a:{z:false,a:null}}),' {"a":{"a":null,"z":false},"z":0}'.trim());
});

test('conditions keep unknown distinct from false, including negation', () => {
  assert.equal(E.evaluateCondition({state:['Massachusetts']},{}),'unknown');
  assert.equal(E.evaluateCondition({not:{state:['Massachusetts']}},{}),'unknown');
  assert.equal(E.evaluateCondition({all:[{state:['Massachusetts']},{role:['rn']}]},profile()),'no');
  assert.equal(E.evaluateCondition({any:[{state:['Massachusetts']},{answer:{q:'owned',is:true}}]},profile()),'yes');
  assert.equal(E.evaluateCondition({answer:{q:'cost',is:0}},{answers:{cost:0}}),'yes');
  assert.equal(E.evaluateCondition({answer:{q:'lease',is:false}},{answers:{lease:{value:false,certainty:'unsure'}}}),'unknown');
  assert.equal(E.evaluateCondition({owns:['eq:chair']},{assets:[]}),'no');
  assert.equal(E.evaluateCondition({owns:['eq:chair']},{}),'unknown');
  assert.equal(E.evaluateCondition({answer:{q:'digital',contains:'booking'}},{answers:{digital:['booking','email']}}),'yes');
  assert.equal(E.evaluateCondition({answer:{q:'digital',contains:'booking'}},{answers:{digital:[]}}),'no');
  assert.equal(E.evaluateCondition({done:['ms:scope']},{profile:{},progress:{items:{'ms:scope':{state:'done'}}}}),'unknown');
  assert.equal(E.evaluateCondition({uses:['tech:a']},{subscriptions:[{id:'unknown'}]}),'unknown');
  assert.equal(E.evaluateCondition({serviceFamily:['medical_aesthetics']},{profile:{services:['svc:skin','svc:new']},index:{'svc:skin':{body:{family:'facial_studio'}}}}),'unknown');
});

test('validation rejects missing references, unsourced claims, cycles and unsafe URLs', () => {
  assert.deepEqual(E.validateSnapshot(fixture()),{valid:true,errors:[]});
  const missing=fixture();missing.records.find(r=>r.id==='ms:scope').body.questions=['q:missing'];
  assert.match(E.validateSnapshot(missing).errors.join(' '),/missing published reference/);
  const unsourced=fixture();unsourced.records.find(r=>r.id==='warn:ma').sources=[];
  assert.match(E.validateSnapshot(unsourced).errors.join(' '),/published facts need sources/);
  const disguised=fixture();Object.assign(disguised.records.find(r=>r.id==='tech:a'),{sources:[],editorial:true});
  assert.equal(E.validateSnapshot(disguised).valid,false);
  const cycle=fixture();cycle.records.find(r=>r.id==='ms:scope').body.after=[{ref:'ms:opening'}];
  assert.match(E.validateSnapshot(cycle).errors.join(' '),/Dependency cycle/);
  const unsafe=fixture();unsafe.records.find(r=>r.id==='tech:a').body.url='javascript:alert(1)';
  assert.equal(E.validateSnapshot(unsafe).valid,false);
  const malformed=fixture();malformed.records.push({library:'costs'});
  assert.doesNotThrow(()=>E.validateSnapshot(malformed));
  assert.equal(E.validateSnapshot(malformed).valid,false);
  assert.throws(()=>build({asOf:'2026-02-30'}),E.EngineInputError);
  assert.throws(()=>build({progress:{costLines:[null]}}),E.EngineInputError);
});

test('published pilot bundle builds with all ten libraries and editorial checklists', () => {
  assert.equal(E.validateSnapshot(pilot).valid,true);
  const p=build({snapshot:pilot,profile:profile({services:['svc:skin','svc:micro']})});
  assert.equal(p.firstPriority.legacyId,'tech');
  assert.equal(p.items.some(i=>i.ref.id==='eq:micro-device'),true);
  assert.equal(p.coverage.every(c=>c.level==='not_researched'),true);
  assert.equal(p.warnings.length,0);
  assert.equal(p.costs.lines.some(l=>l.amount!==null),false);
});

test('pure build does not mutate inputs and returns stable semantic hashes', () => {
  const args=freeze({profile:profile(),progress:{},snapshot:fixture(),asOf:AS_OF});
  const before=JSON.stringify(args),a=E.buildPlan(args),b=E.buildPlan(args);
  assert.deepEqual(a,b);assert.equal(JSON.stringify(args),before);
  assert.equal(a.hash.length,64);
  const rekeyed=clone(args);rekeyed.snapshot.records.reverse();
  assert.equal(E.buildPlan(rekeyed).hash,a.hash);
  const repeat=E.buildPlan({...args,previous:a});
  assert.equal(repeat.planVersion,1);
  const changed=E.buildPlan({...args,progress:{items:{'ms:tech':complete(a,'ms:tech')}},previous:a});
  assert.equal(changed.planVersion,2);assert.notEqual(changed.hash,a.hash);
});

test('challenge controls first useful step, while deferred finance is available when selected', () => {
  const tech=build();assert.equal(tech.firstPriority.itemKey,'ms:tech');
  assert.match(tech.firstPriority.why,/biggest challenge/);
  const finance=build({profile:profile({biggestChallenge:'finances'})});
  assert.equal(finance.firstPriority.itemKey,'ms:costs');
  assert.equal(build().items.find(i=>i.key==='ms:costs').status,'later');
  assert.equal(tech.snapshot.roadmap[0],tech.firstPriority.itemKey);
  assert.notEqual(tech.snapshot.roadmap[1],'ms:opening');
  assert.equal(build({progress:{items:{'ms:tech':{state:'in_progress'}}}}).items.find(i=>i.key==='ms:tech').progress,'exploring');
});

test('data-driven variants recognize existing work without completing or invalidating a step', () => {
  const s=fixture();s.records.find(r=>r.id==='ms:tech').body.variants=[
    {when:{answer:{q:'digital',contains:'booking'}},title:'Review your existing setup',summary:'Start with the tools you have.'}
  ];
  const fresh=build({snapshot:s});const progress={items:{'ms:tech':complete(fresh,'ms:tech')}};
  const pr=profile({answers:{digital:['booking']}}),changed=build({snapshot:s,profile:pr,progress});
  const item=changed.items.find(i=>i.key==='ms:tech');
  assert.equal(item.title,'Review your existing setup');assert.equal(item.attention.reviewNeeded,false);
  const uncompleted=build({snapshot:s,profile:pr}).items.find(i=>i.key==='ms:tech');
  assert.equal(uncompleted.progress,'not_started');
  assert.equal(fresh.items.find(i=>i.key==='ms:tech').title,'ms:tech');
});

test('unknown service/state adds clarification without implying every specialty', () => {
  const p=build({profile:profile({state:undefined,services:['svc:unsure']})});
  assert.equal(p.firstPriority.itemKey,'ms:region');
  assert.equal(p.items.some(i=>i.ref.id==='ms:device'||i.ref.id==='eq:device'),false);
  assert.equal(p.costs.lines.some(l=>l.slot==='slot:device'||l.slot==='slot:tips'),false);
  assert.equal(p.warnings.length,0);
  assert.equal(p.coverage.every(c=>c.level==='not_researched'),true);
  assert.equal(p.trace.some(t=>t.rule==='R-WARNING-LOCATION'),true);
});

test('unsupported service produces an honest notice and universal preparation, no invented device', () => {
  const p=build({profile:profile({services:['svc:laser']})});
  assert.equal(p.items.some(i=>i.kind==='service_notice'),true);
  assert.equal(p.items.some(i=>i.kind==='equipment'),false);
  assert.equal(p.items.some(i=>i.key==='ms:tech'),true);
  assert.equal(p.context.services[0].supported,false);
});

test('ownership recognizes progress but keeps suitability and recurring device costs', () => {
  const p=build({profile:profile({services:['svc:micro'],assets:[{id:'one',equipmentId:'eq:device',status:'owned'}]})});
  const device=p.items.find(i=>i.ref.id==='eq:device');
  assert.equal(device.status,'in_place');assert.equal(device.attention.confirmationNeeded,true);
  assert.equal(p.costs.lines.some(l=>l.slot==='slot:device'),false);
  assert.equal(p.costs.lines.filter(l=>l.slot==='slot:tips').length,1);
  assert.equal(p.costs.lines.filter(l=>l.slot==='slot:maintenance').length,1);
  assert.equal(E.checkCommitment(p,device.key,{}).requiresPrompt,true);
});

test('two assets in one category retain separate confirmations and cost instances', () => {
  const pr=profile({services:['svc:micro'],assets:[{id:'one',equipmentId:'eq:device',status:'owned'},{id:'two',equipmentId:'eq:device',status:'owned'}]});
  const p=build({profile:pr,progress:{costLines:[line('one-maint',120,{itemKey:'eq:device@one',slot:'slot:maintenance',cadence:'annual'})]}});
  assert.deepEqual(p.items.filter(i=>i.kind==='equipment').map(i=>i.key),['eq:device@one','eq:device@two']);
  const questions=p.dueDiligence.filter(q=>q.questionId==='q:fit');assert.equal(questions.length,2);assert.notEqual(questions[0].key,questions[1].key);
  assert.equal(p.costs.lines.filter(l=>l.slot==='slot:maintenance'&&l.included).length,2);
  assert.equal(p.costs.recurring.known,10);
  assert.equal(questions.every(q=>!/[{}]/.test(q.contextLabel)),true);
});

test('adding a second asset does not rename the first asset or erase its ongoing bill', () => {
  const one={id:'one',equipmentId:'eq:device',status:'owned'};
  const pr=profile({services:['svc:micro'],assets:[one]}),first=build({profile:pr});
  const key=first.items.find(i=>i.kind==='equipment').key;
  assert.equal(key,'eq:device@one');
  const progress={costLines:[line('first-maintenance',240,{slot:'slot:maintenance',itemKey:key,cadence:'annual'})]};
  const next=build({profile:{...pr,assets:[one,{id:'two',equipmentId:'eq:device',status:'owned'}]},progress,previous:first});
  assert.equal(next.items.some(i=>i.key===key),true);
  assert.equal(next.costs.lines.find(l=>l.id==='first-maintenance').included,true);
  assert.equal(next.costs.recurring.known,20);
});

test('recording one owned asset preserves expenses attached to its exact planned equipment need', () => {
  const pr=profile({services:['svc:micro']}),progress={costLines:[line('maintenance',1200,{slot:'slot:maintenance',itemKey:'eq:device',cadence:'annual',active:true,committed:false})]};
  const before=build({profile:pr,progress});assert.equal(before.costs.recurring.known,100);
  const after=build({profile:{...pr,assets:[{id:'one',equipmentId:'eq:device',status:'owned'}]},progress});
  const expense=after.costs.lines.find(l=>l.id==='maintenance');
  assert.equal(after.costs.recurring.known,100);assert.equal(expense.included,true);
  assert.equal(expense.itemKey,'eq:device@one');assert.equal(expense.originalItemKey,'eq:device');
  assert.equal(progress.costLines[0].itemKey,'eq:device','input history is unchanged');
  assert.equal(after.costs.lines.filter(l=>l.slot==='slot:maintenance'&&l.included).length,1);
  const wrongReference=build({profile:{...pr,assets:[{id:'one',equipmentId:'eq:device',status:'owned'}]},progress:{costLines:[{...progress.costLines[0],itemKey:'eq:unrelated'}]}});
  assert.equal(wrongReference.costs.lines.find(l=>l.id==='maintenance').included,false,'a shared slot never causes a guessed binding');
});

test('an ambiguous generic expense stays historical until assigned, while an explicit obligation continues', () => {
  const pr=profile({services:['svc:micro'],assets:[{id:'one',equipmentId:'eq:device',status:'owned'},{id:'two',equipmentId:'eq:device',status:'owned'}]});
  const expense=line('maintenance',1200,{slot:'slot:maintenance',itemKey:'eq:device',cadence:'annual',active:true,committed:false});
  const p=build({profile:pr,progress:{costLines:[expense]}}),retained=p.costs.lines.find(l=>l.id==='maintenance');
  assert.equal(retained.itemKey,'eq:device');assert.equal(retained.bindingNeedsReview,true);
  assert.equal(retained.recordedAmount,1200);assert.equal(retained.included,false);
  const committed=build({profile:pr,progress:{costLines:[{...expense,committed:true}]}}).costs.lines.find(l=>l.id==='maintenance');
  assert.equal(committed.itemKey,'eq:device');assert.equal(committed.bindingNeedsReview,true);assert.equal(committed.included,true);
});

test('confirmations re-open on location, role, asset or material question changes', () => {
  const pr=profile({services:['svc:micro'],assets:[{id:'one',equipmentId:'eq:device',status:'owned',model:'A'}]});
  const first=build({profile:pr}),fit=first.dueDiligence.find(q=>q.questionId==='q:fit');
  const progress={confirmations:{[fit.key]:{outcome:'confirmed',askedWho:'Qualified adviser',date:AS_OF}}};
  assert.equal(build({profile:pr,progress}).dueDiligence.find(q=>q.questionId==='q:fit').confirmed,true);
  for(const changed of [{...pr,locationId:'room-2'},{...pr,role:'rn'},{...pr,assets:[{...pr.assets[0],model:'B'}]}]){
    const next=build({profile:changed,progress}).dueDiligence.find(q=>q.questionId==='q:fit');
    assert.notEqual(next.key,fit.key);assert.equal(next.confirmed,false);
  }
  const revised=fixture();revised.records.find(r=>r.id==='q:fit').materialVersion=2;
  assert.equal(build({profile:pr,progress,snapshot:revised}).dueDiligence.find(q=>q.questionId==='q:fit').confirmed,false);
  const cosmetic=fixture();cosmetic.records.find(r=>r.id==='q:fit').version=2;
  assert.equal(build({profile:pr,progress,snapshot:cosmetic}).dueDiligence.find(q=>q.questionId==='q:fit').confirmed,true);
});

test('completed work remains historical and returns for review when context or requirements change', () => {
  const pr=profile({biggestChallenge:'business'}),first=build({profile:pr});
  const progress={items:{'ms:scope':complete(first,'ms:scope')}};
  const done=build({profile:pr,progress});assert.equal(done.items.find(i=>i.key==='ms:scope').currentlySatisfied,true);
  for(const change of [{state:'Rhode Island'},{role:'rn'},{services:['svc:micro']}]){
    const next=build({profile:{...pr,...change},progress,previous:done});
    const item=next.items.find(i=>i.key==='ms:scope');
    assert.equal(item.progress,'done');assert.equal(item.status,'in_place');assert.equal(item.attention.reviewNeeded,true);
    assert.equal(next.firstPriority.itemKey,'ms:scope');assert.equal(next.items.find(i=>i.key==='ms:opening').status,'later');
  }
  const revised=fixture();revised.records.find(r=>r.id==='q:scope').materialVersion=2;
  assert.equal(build({profile:pr,progress,snapshot:revised}).items.find(i=>i.key==='ms:scope').attention.reviewNeeded,true);
  assert.equal(build({progress:{items:{'ms:scope':{state:'done'}}}}).items.find(i=>i.key==='ms:scope').attention.reviewNeeded,true);
});

test('changing a subscription tier reopens the exact vendor confirmation and digital review', () => {
  const pr=profile({subscriptions:[{id:'a',techId:'tech:a',tier:'base',confirmedCaps:['cap:booking']}]}),first=build({profile:pr});
  const q=first.dueDiligence.find(q=>q.itemKeys.includes('ms:tech'));
  const progress={items:{'ms:tech':complete(first,'ms:tech')},confirmations:{[q.key]:{outcome:'confirmed',askedWho:'Vendor',date:AS_OF}}};
  const next=build({profile:{...pr,subscriptions:[{...pr.subscriptions[0],tier:'other'}]},progress});
  assert.equal(next.items.find(i=>i.key==='ms:tech').attention.reviewNeeded,true);
  assert.equal(next.dueDiligence.filter(q=>q.itemKeys.includes('ms:tech')).every(q=>!q.confirmed),true);
});

test('owned software removes capability duplication while its real bills remain overhead', () => {
  const pr=profile({subscriptions:[{id:'a',techId:'tech:a',confirmedCaps:['cap:booking']}]}),progress={costLines:[line('software',250,{slot:'slot:software'})]};
  const p=build({profile:pr,progress});
  assert.equal(p.items.some(i=>i.kind==='technology_choice'),false);
  assert.equal(p.items.some(i=>i.kind==='existing_technology'&&i.owned),true);
  assert.equal(p.costs.lines.filter(l=>l.slot==='slot:software'&&l.included).length,1);
  assert.equal(p.costs.recurring.known,250);
  const unknown=build({profile:profile({subscriptions:[{id:'other',label:'My existing tool',confirmedCaps:[]}]})});
  assert.equal(unknown.items.some(i=>i.kind==='existing_technology'),true);
});

test('technology ranking uses exact fit and capabilities, never commercial fields', () => {
  const pr=profile({services:['svc:skin','svc:micro']}),one=build({profile:pr});
  const choice=one.items.find(i=>i.kind==='technology_choice');
  assert.deepEqual(choice.candidates.map(c=>c.id),['tech:a']);
  const other=fixture();other.records.find(r=>r.id==='tech:b').body.commercial={commission:99999};
  other.records.find(r=>r.id==='tech:a').body.commercial={commission:0};
  assert.equal(build({profile:pr,snapshot:other}).hash,one.hash);
  const expired=fixture();expired.records.filter(r=>r.library==='technology').forEach(r=>r.reviewBy='2026-01-01');
  assert.equal(build({snapshot:expired}).items.find(i=>i.kind==='technology_choice').candidates.length,0);
});

test('costs distinguish unknown, true zero, annual/quarterly equivalents and per-use volume', () => {
  const result=E.summarizeCosts([
    line('annual',1200,{cadence:'annual'}),line('quarter',90,{cadence:'quarterly'}),line('zero',0),
    line('unknown',null),line('tips',12,{cadence:'per_use'}),line('tips-scenario',12,{cadence:'per_use',volume:5}),
    line('deposit',400,{kind:'opening',cadence:'one_time'})],AS_OF);
  assert.equal(result.recurring.known,190);assert.equal(result.recurring.unknown,2);assert.equal(result.recurring.complete,false);
  assert.equal(result.opening.known,400);assert.equal(result.lines.find(l=>l.id==='zero').known,true);
  assert.equal(result.lines.find(l=>l.id==='tips').bill,12);assert.equal(result.lines.find(l=>l.id==='tips').monthlyEquivalent,null);
  assert.throws(()=>E.summarizeCosts([line('bad',-1)],AS_OF),E.EngineInputError);
  assert.throws(()=>E.summarizeCosts([line('overflow',1e300,{quantity:1e300})],AS_OF),E.EngineInputError);
});

test('different cost instances add, versions of one instance use current evidence, alternatives count once', () => {
  const p=build({progress:{costLines:[
    line('one',10,{instanceId:'one'}),line('two',20,{instanceId:'two'}),
    line('old-quote',99,{basis:'quote',instanceId:'lease',expires:'2026-01-01'}),line('estimate',30,{basis:'her_estimate',instanceId:'lease'}),
    line('choice-a',40,{comparisonKey:'platform',selected:true}),line('choice-b',80,{comparisonKey:'platform',selected:false})
  ]}});
  assert.equal(p.costs.recurring.known,100);
  assert.equal(p.costs.lines.find(l=>l.id==='old-quote').included,false);
  const unresolved=build({progress:{costLines:[line('a',10,{comparisonKey:'same'}),line('b',20,{comparisonKey:'same'})]}});
  assert.equal(unresolved.costs.lines.some(l=>l.id==='unselected:same'&&l.amount===null),true);
  assert.throws(()=>build({progress:{costLines:[line('a',10,{comparisonKey:'same',selected:true}),line('b',20,{comparisonKey:'same',selected:true})]}}),E.EngineInputError);
});

test('removed recommendations preserve history; only real ongoing commitments remain recurring', () => {
  const p=build({progress:{costLines:[
    line('old-bill',30,{active:false}),line('old-quote',40,{basis:'quote',active:false}),
    line('ongoing-lease',200,{committed:true,active:false}),line('paid-device',900,{kind:'opening',cadence:'one_time',active:false})
  ]}});
  assert.equal(p.costs.recurring.known,200);assert.equal(p.costs.opening.known,900);
  assert.equal(p.costs.lines.find(l=>l.id==='old-bill').included,false);
  assert.equal(p.costs.lines.find(l=>l.id==='old-bill').recordedAmount,30);
  assert.equal(p.costs.lines.find(l=>l.id==='old-quote').included,false);
});

test('unattached optional slots stay out, dated reference amounts become unknown when stale', () => {
  const s=fixture();const chair=s.records.find(r=>r.id==='cost:chair');
  chair.body.amount=200;chair.body.basis='vendor_list_price';chair.sources=[source];chair.verifiedAt=AS_OF;
  assert.equal(build({snapshot:s}).costs.opening.known,200);
  chair.reviewBy='2026-11-01';const p=build({snapshot:s});
  assert.equal(p.costs.opening.known,0);assert.equal(p.costs.lines.find(l=>l.slot==='slot:chair').amount,null);
  assert.equal(p.costs.lines.some(l=>l.slot==='slot:optional'),false);
});

test('coverage is scoped to exact state/role/services and stale research degrades visibly', () => {
  const researched=build({profile:profile({services:['svc:micro']})});
  assert.equal(researched.coverage.find(c=>c.domain==='professional_scope').level,'researched');
  const mixed=build({profile:profile({services:['svc:micro','svc:skin']})});
  assert.equal(mixed.coverage.find(c=>c.domain==='professional_scope').level,'partial');
  const otherRole=build({profile:profile({role:'rn',services:['svc:micro']})});
  assert.equal(otherRole.coverage.find(c=>c.domain==='professional_scope').level,'not_researched');
  const stale=fixture();stale.records.find(r=>r.id==='cov:ma').reviewBy='2026-01-01';
  assert.equal(build({profile:profile({services:['svc:micro']}),snapshot:stale}).coverage.find(c=>c.domain==='professional_scope').level,'partial');
  const staleEvidence=fixture();staleEvidence.records.find(r=>r.id==='warn:ma').reviewBy='2026-01-01';
  assert.equal(build({profile:profile({services:['svc:micro']}),snapshot:staleEvidence}).coverage.find(c=>c.domain==='professional_scope').level,'partial');
});

test('commitment acknowledgement is contextual and re-arms for a material warning change', () => {
  const pr=profile({services:['svc:micro']}),first=build({profile:pr});
  const check=E.checkCommitment(first,'eq:device',{});assert.equal(check.requiresPrompt,true);
  const progress={acknowledgements:[{itemKey:'eq:device',fingerprint:check.fingerprint}]};
  assert.equal(E.checkCommitment(first,'eq:device',progress).requiresPrompt,false);
  const revised=fixture();revised.records.find(r=>r.id==='warn:ma').materialVersion=2;
  const next=build({profile:pr,progress,snapshot:revised});
  assert.equal(E.checkCommitment(next,'eq:device',progress).requiresPrompt,true);
});

test('removed item progress remains archived without being copied to new requirements', () => {
  const first=build({profile:profile({services:['svc:micro']})});
  const progress={items:{'eq:device':complete(first,'eq:device')}};
  const next=build({profile:profile({services:['svc:skin']}),progress,previous:first});
  assert.equal(next.archivedProgress.some(entry=>entry.key==='eq:device'&&entry.progress.state==='done'),true);
  assert.equal(next.items.find(i=>i.key==='eq:chair').progress,'not_started');
  assert.equal(next.changes.removed.includes('eq:device'),true);
});

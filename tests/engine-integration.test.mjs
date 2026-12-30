import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const KEY = 'mm-launch-preview-v2';
const AS_OF = '2026-11-29';
const plain = value => JSON.parse(JSON.stringify(value));
const html = readFileSync(new URL('../public/assessment.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script src="\/([^?]+)\?/g)].map(match => match[1]).filter(name => name !== 'plan-access.js');
const source = scripts.map(name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8')).join('\n');
function answers(extra = {}) {
  return {blocker:'digital',stage:'planning',region:'Massachusetts',role:'np',services:['skin'],
    foundation:'started',location:'found',owned:['chair'],suppliers:'new',digital:['booking'],platform:'ar',...extra};
}
function saved(extra = {}) {
  return {v:1,assessmentVersion:2,phase:'result',step:7,answers:answers(),
    work:{tasks:{},vendors:{},costs:{},purchases:{},digital:{},docs:{},routines:{},team:[],custom:[],inbox:[],calendar:[],seq:0},...extra};
}
// A clock for the app under test: settings.today holds its date, so a test of the real research library does not
// change its answer on the day a record is due for review.
function clock(day) {
  const at = new Date(day + 'T12:00:00Z').getTime();
  return class extends Date { constructor(...args) { if (args.length) super(...args); else super(at); } static now() { return at; } };
}
function app(initial = saved(), settings = {}) {
  const storage = initial instanceof Map ? initial : new Map([[KEY,JSON.stringify(initial)]]);
  const handlers = {}, prompts = [], scrolls = [], classes = new Set();
  let markup = '';
  const next = {disabled:false,focus(){}};
  const root = {classList:{toggle(name,on){on?classes.add(name):classes.delete(name);}},
    addEventListener(name,handler){handlers[name]=handler;},
    get innerHTML(){return markup;},set innerHTML(value){markup=value;},
    querySelector(selector){return selector.includes('continue')?next:{focus(){}};}};
  const document = {getElementById:()=>root,body:{dataset:{}},documentElement:{classList:{contains:()=>false}}};
  let window = {document,matchMedia:()=>({matches:true}),scrollTo:point=>scrolls.push(point),
    confirm:message=>{prompts.push(message);return settings.confirm !== false;},
    MMPlanAccess:{sync(){},canRequest:()=>false}};
  class FormData {
    constructor(form){this.values=form.values;}
    get(key){const value=this.values[key];return Array.isArray(value)?value[0]:value??null;}
    getAll(key){const value=this.values[key];return value==null?[]:Array.isArray(value)?value:[value];}
  }
  const context=vm.createContext({...window,document,FormData,setTimeout,clearTimeout,console,...(settings.today?{Date:clock(settings.today)}:{}),
    localStorage:{getItem:key=>storage.get(key)??null,setItem(key,value){if(settings.failWrites)throw Error('Unavailable');storage.set(key,value);},removeItem:key=>storage.delete(key)}});
  context.window=context; window=context;
  vm.runInContext(source,context);
  return {root,window,storage,prompts,scrolls,M:window.MMModel,A:window.MMEngineAdapter,
    state:()=>JSON.parse(storage.get(KEY)),
    plan(){const state=this.state();return this.M.build(state.answers,state.work,{asOf:AS_OF});},
    click(action,value='',field=''){handlers.click({target:{closest:()=>({dataset:{action,value,field}})}});},
    change(name,value){handlers.change({target:{name,value,closest:()=>null}});},
    submit(type,id,values){const form={dataset:{form:type,id},values,reportValidity:()=>true,closest(){return this;}};handlers.submit({target:form,preventDefault(){}});}
  };
}

test('actual assessment script order builds the engine result after exactly eight screens',()=>{
  const a=app(saved({phase:'assessment',step:0}));
  assert.equal(a.M.screens(a.state().answers).length,8);
  for(let i=0;i<8;i++)a.click('continue');
  // The guided app opens straight on Today; the old welcome screen is gone.
  assert.equal(a.state().phase,'workspace');
  assert.equal(a.state().view,'today');
  assert.match(a.root.innerHTML,/Your opening readiness/);
  assert.match(a.root.innerHTML,/What will you open with\?/);
  assert.doesNotMatch(a.root.innerHTML,/Your starting plan is ready|welcome-frame|guide-explore/);
  assert.equal(a.plan().canonical.firstPriority.legacyId,'tech');
  assert.equal(a.scrolls.at(-1).top,0);
});

test('example mode and undecided answers still produce an explorable canonical plan',()=>{
  const a=app();a.click('starter');
  assert.match(a.root.innerHTML,/Illustrative starter practice/);
  assert.match(a.root.innerHTML,/Your opening readiness/);
  assert.doesNotMatch(a.root.innerHTML,/could not load/);
  assert.equal(a.window.MMPlanBridge.isSample(),true);
  a.click('return-personal');
  assert.equal(a.state().answers.region,'Massachusetts');
  const p=a.M.build(answers({region:'undecided',services:['unsure'],digital:[]}),{},{asOf:AS_OF});
  assert.ok(p.canonical.firstPriority);
  assert.ok(p.canonical.coverage.every(row=>row.level==='not_researched'));
});

test('native state selection is kept mounted with the real engine scripts',()=>{
  const a=app(saved({phase:'assessment',step:2}));
  const before=a.root.innerHTML;
  a.change('region','Rhode Island');
  assert.equal(a.root.innerHTML,before);
  assert.equal(a.state().answers.region,'Rhode Island');
});

test('one cost calculation supplies monthly equivalents, full bills and the report',()=>{
  const a=app();a.click('nav','costs');
  a.submit('cost','insurance',{amount:'1200',quantity:'',cadence:'annual',status:'actual',due:'2026-12-15'});
  a.submit('cost','software',{amount:'150',quantity:'',cadence:'monthly',status:'quote',due:''});
  const state=a.state(),p=a.plan(),rows=a.M.costRows(state.answers,p,state.work);
  assert.equal(p.canonical.costs.recurring.known,250);
  assert.equal(a.M.costSummary(rows).monthly.known,250);
  assert.equal(rows.find(row=>row.id==='insurance').bill,1200);
  assert.equal(rows.find(row=>row.id==='insurance').total,100);
  assert.ok(p.canonical.costs.recurring.unknown>0);
  const document=a.window.MMReport.sections(p.canonical);
  assert.match(JSON.stringify(document),/250/);
  const pdf=a.window.MMPdf.buildPlan(p.canonical,{returnUrl:'https://medspamilestone.com/assessment.html'});
  assert.ok(pdf.startsWith('%PDF-'));
});

test('existing assets are recognized while model-specific running costs remain open',()=>{
  const a=app(saved({answers:answers({services:['skin','micro'],microDevice:'owned'})}));
  const p=a.plan();
  assert.ok(p.canonical.items.some(item=>item.ref.id==='eq:chair'&&item.owned));
  assert.ok(p.canonical.items.some(item=>item.ref.id==='eq:micro-device'&&item.owned));
  assert.ok(!p.canonical.costs.lines.some(line=>line.slot==='slot:micro-device'&&line.included));
  assert.ok(p.canonical.costs.lines.some(line=>line.slot==='slot:micro-consumables'&&line.included&&!line.known));
});

test('a saved confirmation applies only to its exact situation and history survives edits',()=>{
  const a=app();const p=a.plan();
  const question=p.canonical.dueDiligence.find(row=>row.questionId==='q:professional-scope');
  a.click('nav','documents');
  a.submit('engine-confirmation',question.key,{outcome:'confirmed',askedWho:question.askWho[0],date:AS_OF});
  assert.equal(a.plan().canonical.dueDiligence.find(row=>row.key===question.key).confirmed,true);
  const old=a.state();
  const changed=answers({...old.answers,region:'Rhode Island'});
  const after=a.M.build(changed,old.work,{asOf:AS_OF});
  const replacement=after.canonical.dueDiligence.find(row=>row.questionId==='q:professional-scope');
  assert.notEqual(replacement.key,question.key);
  assert.equal(replacement.confirmed,false);
  assert.equal(old.work.engine.confirmations[question.key].outcome,'confirmed');
});

test('task completion updates the canonical priority and changed context requests review',()=>{
  const a=app();a.click('guide-task','tech');a.click('complete','tech');
  const state=a.state(),p=a.plan();
  assert.equal(p.canonical.items.find(item=>item.legacyId==='tech').progress,'done');
  assert.notEqual(p.canonical.firstPriority?.legacyId,'tech');
  assert.equal(state.work.engine.items['ms:tech'].materialVersion,p.canonical.items.find(item=>item.legacyId==='tech').ref.materialVersion);
  const changed=a.M.build({...state.answers,services:['micro'],microDevice:'consider'},state.work,{asOf:AS_OF});
  const item=changed.canonical.items.find(row=>row.legacyId==='tech');
  assert.equal(item.attention.reviewNeeded,true);
  assert.equal(a.M.taskReadiness(changed.engineAnswers,changed,state.work,'tech').done,false);
});

test('recording a commitment asks once per context and keeps the open questions visible',()=>{
  const a=app();a.click('nav','purchases');
  const values={status:'ordered',cost:'250',vendor:'',date:AS_OF};
  a.submit('purchase','stool',values);
  assert.equal(a.prompts.length,1);
  assert.match(a.prompts[0],/confirmation/);
  assert.equal(a.state().work.purchases.stool.status,'ordered');
  assert.equal(a.state().work.engine.acknowledgements.length,1);
  a.submit('purchase','stool',{...values,status:'received'});
  assert.equal(a.prompts.length,1);
  assert.ok(a.plan().canonical.dueDiligence.some(row=>!row.confirmed));
});

test('multiple explicit expense instances add independently without a duplicate placeholder',()=>{
  const a=app();a.click('nav','costs');
  for(const [label,amount] of [['Device maintenance A','35'],['Device maintenance B','45']]){
    a.submit('engine-cost','',{slot:'slot:equipment-maintenance',label,amount,cadence:'monthly',basis:'quote',volume:'',date:''});
  }
  const p=a.plan();
  const lines=p.canonical.costs.lines.filter(line=>line.slot==='slot:equipment-maintenance'&&line.included);
  assert.equal(lines.length,2);
  assert.equal(lines.reduce((sum,line)=>sum+line.monthlyEquivalent,0),80);
  assert.equal(a.M.costSummary(a.M.costRows(a.state().answers,p,a.state().work)).monthly.known,80);
});

test('changing services retains signed obligations without treating an old bill as ongoing',()=>{
  const a=app();const w=a.state().work;
  w.engine.costLines=[
    {id:'expense:lease',slot:'slot:micro-maintenance',itemKey:'removed-device',label:'Device lease',amount:80,cadence:'monthly',kind:'recurring',basis:'quote',committed:true,active:false},
    {id:'expense:old-bill',slot:'slot:micro-consumables',itemKey:'removed-device',label:'Old supplies bill',amount:20,cadence:'monthly',kind:'recurring',basis:'actual',committed:false,active:false}
  ];
  const p=a.M.build(answers(),w,{asOf:AS_OF});
  assert.equal(p.canonical.costs.recurring.known,80);
  assert.equal(p.canonical.costs.lines.find(line=>line.id==='expense:old-bill').included,false);
  assert.equal(a.M.costSummary(a.M.costRows(answers(),p,w)).monthly.known,80);
});

test('cloud export keeps scoped progress and business costs but omits private working notes',()=>{
  const initial=saved();initial.work.tasks.tech={done:true,notes:'private planning note'};
  const a=app(initial),snapshot=plain(a.window.MMPlanBridge.snapshot());
  assert.equal(snapshot.work.engine.migrated,true);
  assert.equal(snapshot.work.engine.items['ms:tech'].state,'done');
  assert.doesNotMatch(JSON.stringify(snapshot),/private planning note/);
  const cloud=a.A.buildSnapshot(snapshot,{asOf:AS_OF});
  assert.equal(cloud.hash,a.plan().canonical.hash);
});

test('legacy removed-service costs and explicit commitments survive the cloud bridge',()=>{
  const initial=saved();
  initial.work.costs['micro-device']={amount:'4800',status:'actual',cadence:'monthly'};
  initial.work.costs['micro-service']={amount:'600',status:'quote',cadence:'annual',committed:true};
  const a=app(initial),snapshot=plain(a.window.MMPlanBridge.snapshot());
  assert.equal(snapshot.work.costs['micro-device'].amount,'4800');
  assert.equal(snapshot.work.costs['micro-service'].committed,true);
  const cloud=a.A.buildSnapshot(snapshot,{asOf:AS_OF});
  assert.equal(cloud.hash,a.plan().canonical.hash);
  assert.equal(cloud.costs.opening.known,4800);
  assert.equal(cloud.costs.recurring.known,50);
});

test('switching to itemized software excludes the previous aggregate while retaining its value',()=>{
  const initial=saved();
  initial.work.softwareMode='itemized';
  initial.work.costs.software={amount:'900',cadence:'monthly',status:'actual',committed:true};
  initial.work.softwareEntries={};
  for(const [id,base,features] of [['practice','30',['charting','sms']],['email','10',['email']]]){
    initial.work.softwareEntries[id]={pricing:'fixed',base,seatPrice:'',seats:'',nextSeats:'',cadence:'monthly',due:'',status:'actual',features};
  }
  const a=app(initial),p=a.plan();
  assert.equal(p.canonical.costs.recurring.known,40);
  assert.equal(a.state().work.costs.software.amount,'900');
  const profile=a.A.profile(initial.answers,initial.work);
  assert.ok(profile.subscriptions.some(row=>row.confirmedCaps.includes('cap:clinical_records')));
  assert.ok(profile.subscriptions.some(row=>row.confirmedCaps.includes('cap:messaging')));
});

test('itemized booking price cannot make an unpriced existing email tool look covered',()=>{
  const initial=saved({answers:answers({digital:['booking','email']})});
  initial.work.softwareMode='itemized';
  initial.work.softwareEntries={booking:{pricing:'fixed',base:'30',seatPrice:'',seats:'',nextSeats:'',cadence:'monthly',due:'',status:'quote',features:['booking']}};
  const a=app(initial),p=a.plan();
  assert.equal(p.canonical.costs.recurring.known,30);
  const tools=p.canonical.items.filter(row=>row.kind==='existing_technology');
  assert.equal(tools.length,2);
  const email=tools.find(row=>row.subscriptionId==='subscription:email');
  assert.ok(p.canonical.costs.lines.some(row=>row.itemKey===email.key&&row.included&&!row.known));
});

test('changing a received purchase to owned retains its recorded spending without another purchase',()=>{
  const initial=saved();initial.work.purchases.chair={status:'received',cost:'1000',vendor:'',date:AS_OF};
  const a=app(initial);assert.equal(a.plan().canonical.costs.opening.known,1000);
  a.click('nav','purchases');a.submit('purchase','chair',{status:'owned',cost:'1000',vendor:'',date:AS_OF});
  const p=a.plan();
  assert.equal(p.canonical.costs.opening.known,1000);
  assert.equal(p.canonical.costs.lines.filter(row=>row.slot==='slot:chair'&&row.included).length,1);
  const row=a.M.costRows(a.state().answers,p,a.state().work).find(row=>row.id==='purchase-chair');
  assert.equal(row.unit,'purchase');
});

test('source-backed vendor options replace historical hard-coded vendor price claims',()=>{
  // The research library says when each record is due for another look (reviewBy). Aesthetic Record, GlossGenius,
  // Square, Circadia and Face Reality were due on 2026-12-29. This test reads the real library, so it holds the
  // date inside that window. The last lines check the day after: a record past its date is not offered.
  const a=app(saved(),{today:'2026-12-29'});a.click('nav','digital');
  assert.match(a.root.innerHTML,/Aesthetic Record/);
  assert.doesNotMatch(a.root.innerHTML,/\$399|\$168|\$49|\$15\/user/);
  assert.match(a.root.innerHTML,/No vendor price is assumed/);
  const late=app(saved(),{today:'2026-12-30'});late.click('nav','digital');
  assert.doesNotMatch(late.root.innerHTML,/No vendor price is assumed/,'a record past its review date is not offered until it is checked again');
  assert.doesNotMatch(late.root.innerHTML,/\$399|\$168|\$49|\$15\/user/);
});

test('a broken knowledge bundle preserves a completed assessment instead of restarting it',()=>{
  const a=app();a.window.MMKnowledge={schemaVersion:'1.1',id:'broken',records:[]};
  a.window.MMEngineAdapter.legacyModel.ready=()=>true;
  // The pure build method can fail without a second questionnaire or discarded state.
  a.window.MMModel.build=()=>{throw Error('Unavailable plan');};
  a.window.MMPlanBridge.refresh();
  assert.notEqual(a.state().phase,'assessment','her completed assessment is kept, not restarted');
  assert.match(a.root.innerHTML,/Your answers are safe/);
  assert.match(a.root.innerHTML,/Try my plan again/);
});

test('review fixes: legacy done marks survive migration, skipped purchases add no cost, odd cadences and rounding are safe',()=>{
  // A done mark from older progress counts even if the item was not in the plan on the day migration ran.
  const migrated=app(saved({work:{...saved().work,tasks:{tech:{done:true}},engine:{v:1,migrated:true,items:{},confirmations:{},costLines:[],acknowledgements:[]}}}));
  const tech=migrated.plan().canonical.items.find(item=>item.legacyId==='tech');
  assert.equal(tech.progress,'done');
  // A purchase the owner chose to skip does not come back as an unpriced opening cost.
  const skip=app(saved({answers:answers({owned:[]}),work:{...saved().work,purchases:{chair:{status:'skip'}}}}));
  assert.ok(!skip.plan().canonical.costs.lines.some(line=>line.kind==='opening'&&/eq:chair/.test(line.itemKey||line.id)));
  // An unexpected saved cadence for a removed service no longer blocks the whole plan.
  const odd=app(saved({work:{...saved().work,costs:{'micro-service':{amount:'50',cadence:'weekly',status:'actual'}}}}));
  assert.doesNotThrow(()=>odd.plan());
  // Monthly equivalents are added exactly and rounded once: three $100 annual bills are $25.00 a month.
  const line=n=>({id:'bill-'+n,instanceId:'bill-'+n,slot:'slot:insurance',amount:100,cadence:'annual',kind:'recurring',basis:'actual',selected:true});
  const bills=app(saved({work:{...saved().work,engine:{v:1,migrated:true,items:{},confirmations:{},costLines:[line(1),line(2),line(3)],acknowledgements:[]}}}));
  assert.equal(bills.plan().canonical.costs.recurring.known,25);
});

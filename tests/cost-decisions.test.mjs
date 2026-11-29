import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {cleanSnapshot} from '../server/plan-worker.mjs';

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
  const context=vm.createContext({...window,document,FormData,setTimeout,clearTimeout,console,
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

const expense=(extra={})=>({slot:'slot:equipment-maintenance',label:'Maintenance quote A',amount:'35',cadence:'monthly',basis:'quote',volume:'',date:'',relation:'separate',...extra});
const amounts=a=>a.plan().canonical.costs.recurring.known;
const custom=a=>a.state().work.engine.costLines;

test('actual expense forms preserve competing quotes, count one chosen option and keep undecided choices open',()=>{
  const a=app();a.click('nav','costs');
  a.submit('engine-cost','',expense());
  const first=custom(a)[0].id;
  assert.ok(a.root.innerHTML.includes('value="compare:'+first+'"'));
  a.submit('engine-cost','',expense({label:'Maintenance quote B',amount:'45',relation:'compare:'+first,useQuote:'keep'}));
  const second=custom(a)[1].id,key=custom(a)[1].comparisonKey;
  assert.equal(amounts(a),35);
  assert.equal(custom(a).length,2);
  assert.equal(a.plan().canonical.costs.lines.filter(line=>line.comparisonKey===key&&line.included).length,1);
  assert.match(a.root.innerHTML,/Saved alternative/);
  a.submit('engine-comparison',key,{selectedId:second});
  assert.equal(amounts(a),45);
  a.submit('engine-comparison',key,{selectedId:''});
  assert.equal(amounts(a),0);
  assert.ok(a.plan().canonical.costs.lines.some(line=>line.id==='unselected:'+key&&line.included&&!line.known));
  a.submit('engine-cost','',expense({label:'A genuinely separate service',amount:'10'}));
  assert.equal(amounts(a),10);
  const reload=app(a.storage);assert.equal(amounts(reload),10);
  const round=cleanSnapshot(a.window.MMPlanBridge.snapshot());
  const after=a.A.buildSnapshot(round,{asOf:AS_OF});
  assert.equal(after.hash,a.plan().canonical.hash);
  assert.equal(round.work.engine.costComparisons[key].selectedId,'');
});

test('an alternative to a built-in cost uses its saved row without duplicating or overwriting the original amount',()=>{
  const a=app();a.click('nav','costs');
  a.submit('cost','rent',{amount:'2000',cadence:'monthly',status:'quote',due:''});
  a.submit('engine-cost','',expense({slot:'slot:rent',label:'Second space quote',amount:'1750',relation:'compare:legacy:rent',useQuote:'this'}));
  const second=custom(a)[0],key=second.comparisonKey;
  assert.equal(amounts(a),1750);
  assert.equal(a.state().work.costs.rent.amount,'2000');
  assert.equal(a.plan().canonical.costs.lines.find(line=>line.id==='legacy:rent').included,false);
  a.submit('engine-cost','legacy:rent',expense({slot:'slot:rent',label:'Treatment space',amount:'1800',relation:'group:'+key,useQuote:'keep'}));
  assert.equal(amounts(a),1750);
  assert.equal(a.state().work.costs.rent.amount,'1800');
  a.submit('engine-comparison',key,{selectedId:'legacy:rent'});
  assert.equal(amounts(a),1800);
  assert.equal(custom(a).length,1);
  assert.equal(a.A.buildSnapshot(cleanSnapshot(a.window.MMPlanBridge.snapshot()),{asOf:AS_OF}).hash,a.plan().canonical.hash);
});

test('software bills require explicit coverage, preserve amounts and reopen when the budgeting method changes',()=>{
  const a=app();a.click('nav','costs');
  a.submit('cost','software',{amount:'150',cadence:'monthly',status:'actual',due:''});
  a.submit('engine-cost','',expense({slot:'slot:software',label:'Business email bill',amount:'30',basis:'actual'}));
  const bill=custom(a)[0].id;
  assert.equal(amounts(a),150);
  let p=a.plan().canonical;
  assert.ok(p.costs.lines.some(line=>line.coverageFor===bill&&line.included&&!line.known));
  assert.equal(p.costs.lines.find(line=>line.id===bill).amount,30);
  assert.match(a.root.innerHTML,/Review software coverage: Business email bill/);
  assert.match(JSON.stringify(a.window.MMReport.sections(p)),/Software coverage needs review/);
  a.submit('engine-cost',bill,expense({slot:'slot:software',label:'Business email bill',amount:'30',basis:'actual',softwareCoverage:'included'}));
  assert.equal(amounts(a),150);
  assert.equal(a.plan().canonical.costs.lines.find(line=>line.id===bill).budgetCoverage,'included');
  a.submit('engine-cost',bill,expense({slot:'slot:software',label:'Business email bill',amount:'30',basis:'actual',softwareCoverage:'additional'}));
  assert.equal(amounts(a),180);
  a.click('software-mode','itemized');
  assert.equal(custom(a)[0].amount,30);
  assert.ok(a.plan().canonical.costs.lines.some(line=>line.coverageFor===bill));
  a.submit('subscription-add','',{slot:'booking'});
  a.submit('subscription','booking',{pricing:'fixed',base:'120',seatPrice:'',seats:'1',nextSeats:'1',cadence:'monthly',due:'',status:'actual'});
  assert.equal(amounts(a),120);
  a.submit('engine-cost',bill,expense({slot:'slot:software',label:'Business email bill',amount:'30',basis:'actual',softwareCoverage:'additional'}));
  assert.equal(amounts(a),150);
  assert.equal(custom(a)[0].softwareBasis,'itemized');
  const snapshot=cleanSnapshot(a.window.MMPlanBridge.snapshot());
  assert.equal(snapshot.work.engine.costLines[0].softwareCoverage,'additional');
  assert.equal(a.A.buildSnapshot(snapshot,{asOf:AS_OF}).hash,a.plan().canonical.hash);
});

test('invalid comparison choices cannot hide an actual purchase or join unrelated expense categories',()=>{
  const a=app();a.click('nav','costs');
  a.submit('engine-cost','',expense());const first=custom(a)[0].id;
  a.submit('engine-cost','',expense({label:'Quote B',amount:'40',relation:'compare:'+first,useQuote:'this'}));
  const second=custom(a)[1],key=second.comparisonKey;
  a.submit('engine-cost',second.id,expense({label:'Recorded bill B',amount:'40',basis:'actual',relation:'group:'+key,useQuote:'this'}));
  a.submit('engine-comparison',key,{selectedId:first});
  assert.equal(a.state().work.engine.costComparisons[key].selectedId,second.id);
  assert.equal(amounts(a),40);
  a.submit('engine-cost','',expense({slot:'slot:utilities',label:'Unrelated utility',amount:'90',relation:'compare:'+first,useQuote:'this'}));
  assert.equal(custom(a).length,2);
  assert.equal(amounts(a),40);
});

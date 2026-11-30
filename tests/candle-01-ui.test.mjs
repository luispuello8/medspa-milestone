import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const G=require('../public/launch-guide.js');
const K=require('../public/launch-guide-knowledge.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const fixtures=JSON.parse(read('docs/contracts/fixtures/candle-01.json')).fixtures;
const modules=['components.js','candle-01-model.js','candle-01-views.js','candle-01.js'].map(p=>read('public/companion/'+p));
(function(test,assert,G,K,fixtures,modules,shell,hostScript){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function setup(f){
    const w={}; for(const script of modules)new Function('window',script)(w);
    let progress=JSON.parse(JSON.stringify(f.progress));
    const memory=new Map();
    const host={G,knowledge:K,today:()=>f.asOf,guide:()=>G.build({answers:f.answers,progress,knowledge:K,asOf:f.asOf}),change:fn=>{progress=fn(progress);return host.guide()},esc,candle:()=>'<svg></svg>',keep:(k,v)=>v==null?memory.delete(k):memory.set(k,v),recall:k=>memory.get(k)||'',reduceMotion:true,remember:()=>{},buzz:()=>{},toast:()=>{},after:()=>{},setSegs:()=>{}};
    const M=w.MMCandle01Model.create(host),V=w.MMCandle01Views.create(host,M);
    return {w,host,M,V,progress:()=>progress};
  }
  for(const f of fixtures)test(`Candle 01 renders all applicable stages for ${f.id}`,()=>{
    const {M,V}=setup(f),v=M.vision();
    for(const stage of ['welcome','kits','define','value','review','celebrate']){
      const html=V.render(stage,v,'');assert.ok(html.length>100);assert.ok(!html.includes('undefined'));assert.ok(!html.includes('[object Object]'));
    }
    for(const s of v.services)assert.ok(V.render('service',v,s.id).includes(esc(s.name)));
    for(const t of M.targets(v))assert.ok(V.render('personalize',v,t.id).includes(esc(t.name)));
  });
  test('reviewed suggestion is optional and only an explicit price write sets it',()=>{
    const {M,V}=setup(fixtures.find(f=>f.id==='personalised'));
    M.write('setPrice','trt:signature',{amount:null});
    const g=M.find(M.vision(),'trt:signature').examples.find(x=>x.suggested!=null);
    assert.equal(g.suggested,120);assert.equal(g.count,9);assert.equal(g.states,5);
    const html=V.render('value',M.vision(),'');
    assert.ok(html.includes('data-v-id="trt:signature" value=""'));assert.ok(html.includes('Use $120 as my starting price'));
    assert.equal(M.find(M.vision(),'trt:signature').price?.amount??null,null);
    M.write('setPrice','trt:signature',{amount:g.suggested});assert.equal(M.find(M.vision(),'trt:signature').price.amount,120);
  });
  test('treatment preferences and equipment requirements derive from the same plan',()=>{
    const {M}=setup(fixtures.find(f=>f.id==='personalised'));
    M.updatePref('trt:acne',{brands:['brand:circadia'],offers:[]});
    assert.ok(M.find(M.vision(),'trt:signature').picks.brands.some(b=>b.id==='brand:circadia'));
    assert.ok(M.find(M.vision(),'trt:acne').picks.brands.some(b=>b.id==='brand:circadia'));
    M.intent('trt:hydro','open');assert.ok(M.vision().implications.equipment.includes('Hydro facial system'));
    M.intent('trt:hydro','later');assert.ok(!M.vision().implications.equipment.includes('Hydro facial system'));
    M.intent('micro','open');M.updatePref('micro',{systems:['MMV-026'],owned:true,other:''});
    assert.ok(M.vision().implications.alreadyHave.includes('Microneedling device'));assert.ok(!M.vision().implications.equipment.includes('Microneedling device'));
  });
  test('deferring a service never erases an ordered device or its spending',()=>{
    const {M,progress}=setup(fixtures.find(f=>f.id==='revising'));
    const before=JSON.stringify(progress().buy['micro-device']);
    M.intent('micro','open');M.intent('micro','later');
    assert.equal(JSON.stringify(progress().buy['micro-device']),before);assert.ok(M.vision().saved);
  });
  test('a newly provided engine brand appears without modifying the screen',()=>{
    const {M,V}=setup(fixtures.find(f=>f.id==='personalised')),v=M.vision();
    v.preferences.find(g=>g.key==='skincare').brands.push({id:'test:brand',name:'Fixture-only new brand',art:'skincare',image:null,account:'Fixture only',offers:[],systems:[],forTreatments:[]});
    assert.ok(V.render('personalize',v,'trt:signature').includes('Fixture-only new brand'));
  });
  test('image and price presentation respects the contract',()=>{
    const {host,w}=setup(fixtures[0]),C=w.MMCompanionUI.create(host);
    assert.ok(!C.pic({art:'kit',image:{src:'https://vendor.com/img.png',rights:'reference',kind:'product_thumbnail'}}).includes('https://'));
    assert.ok(C.pic({art:'kit',image:{src:'/images/test.webp',rights:'own',kind:'product_thumbnail'}}).includes('/images/test.webp'));
    assert.equal(C.source('javascript:alert(1)'),'');
    assert.equal(C.systemPrice({price:{kind:'lease',upfront:2999,monthly:999},priceSeen:true}),'Lease terms, not purchase price');
    assert.equal(C.systemPrice({price:{kind:'cash',upfront:1795},priceSeen:false}),'Price not confirmed');
    assert.equal(C.offerPrice({priceKind:'account',amount:336}),'Professional account pricing');
    assert.ok(modules.every(s=>!/\b(localStorage|sessionStorage)\b/.test(s)));
    assert.ok(shell.includes('/companion/candle-01.js'));assert.ok(hostScript.includes("openingServices('vision')"));
  });
  test('controller dispatch through a mocked host saves, resumes, and only completes on explicit action',()=>{
    const {M,host,w}=setup(fixtures.find(f=>f.id==='undecided'));
    let events,html='',closed=false;
    const body={children:[]};const cls={add:()=>{}};
    w.document={activeElement:null};w.confirm=()=>true;
    host.openFlow=()=>{events={};closed=false;body.children=[];return {classList:cls,querySelector:()=>body,addEventListener:(type,fn)=>{events[type]=fn}}};
    host.swap=(body,markup)=>{html=markup;const page={isConnected:true,classList:cls,scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[],contains:()=>true,remove:()=>{page.isConnected=false;body.children=body.children.filter(x=>x!==page)}};Object.defineProperty(page,'innerHTML',{set:s=>{html=s},get:()=>html});body.children.forEach(x=>{x.isConnected=false});body.children=[page];return page};
    host.close=()=>{closed=true};host.closeThen=(l,fn)=>{closed=true;fn()};host.showTab=()=>{};
    const click=(cmd,id='')=>events.click({target:{closest:()=>({disabled:false,dataset:{vAction:cmd,vId:id}})}});
    const change=(field,id,value)=>events.change({target:{dataset:{vField:field,vId:id},value,checkValidity:()=>true,reportValidity:()=>{}}});
    w.MMCompanionFlows.candle01(host);assert.ok(html.includes('Every practice begins'));
    click('know');click('service','skin');change('intent','trt:signature','open');click('define');click('personalize');
    assert.ok(html.includes('Signature facial'));click('brand','brand:circadia');click('offer','prod:circadia-dream');
    assert.ok(M.find(M.vision(),'trt:signature').picks.brands.some(x=>x.id==='brand:circadia'));
    assert.ok(M.find(M.vision(),'trt:signature').picks.offers.some(x=>x.id==='prod:circadia-dream'));
    click('pause');assert.ok(closed);w.MMCompanionFlows.candle01(host);assert.ok(html.includes('Make it your own'));
    click('pref-next');assert.ok(html.includes('What might you charge?'));assert.equal(M.find(M.vision(),'trt:signature').price?.amount??null,null);
    click('suggest','trt:signature|0');assert.equal(M.find(M.vision(),'trt:signature').price.amount,120);
    click('review');assert.ok(!M.vision().saved);assert.ok(html.includes('Complete my vision'));
    click('complete');assert.ok(M.vision().saved);assert.ok(html.includes('Your dream has a direction'));
    click('road');w.MMCompanionFlows.candle01(host,'vision');assert.ok(html.includes('My Vision'));assert.ok(html.includes('Dream Signature Facial bundle'));
  });
})(test,assert,G,K,fixtures,modules,read('public/companion.html'),read('public/companion.js'));

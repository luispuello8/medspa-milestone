import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const G=require('../public/launch-guide.js');
const K=require('../public/launch-guide-knowledge.js');
const Logic=require('../public/companion-logic.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const fixtures=JSON.parse(read('docs/contracts/fixtures/candle-01.json')).fixtures;
const modules=['components.js','vision-money.js','ember-guidance.js','candle-01-model.js','candle-ceremony.js','candle-01-views.js','treatment-menu.js','candle-01.js'].map(p=>read('public/companion/'+p));
(function(test,assert,G,K,fixtures,modules,shell,hostScript,Logic){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function setup(f){
    const w={}; for(const script of modules)new Function('window',script)(w);
    let progress=JSON.parse(JSON.stringify(f.progress));
    const memory=new Map();
    const host={G,knowledge:K,logic:Logic,today:()=>f.asOf,fmt:(date)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}),guide:()=>G.build({answers:f.answers,progress,knowledge:K,asOf:f.asOf}),change:fn=>{progress=fn(progress);return host.guide()},esc,candle:()=>'<svg></svg>',keep:(k,v)=>v==null?memory.delete(k):memory.set(k,v),recall:k=>memory.get(k)||'',reduceMotion:true,remember:()=>{},buzz:()=>{},toast:()=>{},after:()=>{},setSegs:()=>{}};
    host.transition=area=>G.transition({answers:f.answers,progress,knowledge:K,asOf:f.asOf},area);
    host.fit=(need,product)=>G.fit({answers:f.answers,progress,knowledge:K,asOf:f.asOf},need,product);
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
  test('templates preview their actual services and facial product choices inherit into the opening menu',()=>{
    const {M,V}=setup(fixtures.find(f=>f.id==='undecided'));
    const before=M.vision();
    const preview=V.render('kitPreview',before,'kit:advanced');
    assert.ok(preview.includes('Signature facial') && preview.includes('Microneedling') && preview.includes('Hydrodermabrasion'));
    assert.equal(M.vision().kit,before.kit);
    M.write('applyKit','kit:advanced');
    M.updatePref('skin',{brands:['brand:circadia']});
    let v=M.vision();
    assert.ok(M.productTargets(v).some(x=>x.id==='skin'));
    assert.ok(!M.productTargets(v).some(x=>x.id==='trt:signature'));
    assert.ok(M.find(v,'trt:signature').picks.brands.some(b=>b.id==='brand:circadia'));
    M.updatePref('trt:signature',{brands:[]});
    M.updatePref('skin',{brands:['brand:circadia']});
    v=M.vision();
    assert.equal(M.find(v,'trt:signature').picks.brands.length,0);
    assert.ok(V.render('prices',v,'').includes('Signature facial'));
    assert.equal(v.saved,false);
  });
  test('reviewed suggestion is optional and only an explicit price write sets it',()=>{
    const {M,V}=setup(fixtures.find(f=>f.id==='personalised'));
    M.write('setPrice','trt:signature',{amount:null});
    const g=M.find(M.vision(),'trt:signature').examples.find(x=>x.suggested!=null);
    assert.equal(g.suggested,120);assert.equal(g.count,9);assert.equal(g.states,5);
    const html=V.render('value',M.vision(),'trt:signature');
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
    assert.equal(C.offerPrice({priceKind:'account',amount:336}),'Professional login for pricing','the founder’s words, December 2');
    assert.ok(modules.every(s=>!/\b(localStorage|sessionStorage)\b/.test(s)));
    assert.ok(shell.includes('/companion/candle-01.js'));assert.ok(hostScript.includes("openingServices('vision')"));
  });
  test('stale details and existing order conflicts are displayed using engine fields',()=>{
    const f={...fixtures.find(f=>f.id==='revising'),asOf:'2027-01-15'}, {M,V}=setup(f);
    M.intent('micro','open');M.updatePref('micro',{systems:['MMV-078'],brands:['brand:crown']});
    const v=M.vision(),g=v.preferences.find(p=>p.key==='micro-device'),html=V.render('personalize',v,'micro')+V.render('model',v,'micro','','MMV-078');
    assert.ok(g.committed);assert.ok(g.conflicts.length);assert.ok(html.includes('Your existing commitments'));
    assert.ok(html.includes('The order stands until you change it.'));
    assert.ok(html.includes('Brand details need checking again'));assert.ok(html.includes('Supply details need checking again'));
    assert.ok(html.includes('Nov 30, 2026'));assert.ok(!html.includes('Checked 2026-11-30'));
  });
  test('brand preferences stay local until explicitly reused and kit art uses data',()=>{
    const {M,V}=setup(fixtures.find(f=>f.id==='undecided'));
    M.intent('trt:signature','open');M.intent('trt:acne','open');M.updatePref('trt:signature',{brands:['brand:circadia'],offers:['prod:circadia-dream']});
    assert.ok(M.find(M.vision(),'trt:signature').picks.brands.some(x=>x.id==='brand:circadia'));
    assert.ok(!M.find(M.vision(),'trt:acne').picks.brands.length);
    M.updatePref('trt:acne',{brands:['brand:circadia']});assert.ok(!M.find(M.vision(),'trt:acne').picks.offers.length);
    const v=M.vision();v.kits[0].art='led';assert.ok(V.render('kits',v,'').includes('/images/candle-01/art.svg#led'));
  });
  test('controller dispatch through a mocked host saves, resumes, and only completes on explicit action',()=>{
    const {M,host,w}=setup(fixtures.find(f=>f.id==='undecided'));
    let events,html='',closed=false,pending=null;
    const body={children:[]};const cls={add:()=>{}};
    w.document={activeElement:null};w.confirm=()=>{throw Error('Native confirmation must never be called')};
    host.confirmSheet=(options,callback)=>{assert.equal(pending,null);pending={options,callback}};
    const respond=accepted=>{assert.ok(pending);const p=pending;pending=null;p.callback(accepted)};
    host.openFlow=()=>{events={};closed=false;body.children=[];return {classList:cls,querySelector:()=>body,addEventListener:(type,fn)=>{events[type]=fn}}};
    host.swap=(body,markup)=>{html=markup;const page={isConnected:true,classList:cls,scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[],contains:()=>true,remove:()=>{page.isConnected=false;body.children=body.children.filter(x=>x!==page)}};Object.defineProperty(page,'innerHTML',{set:s=>{html=s},get:()=>html});body.children.forEach(x=>{x.isConnected=false});body.children=[page];return page};
    host.close=()=>{closed=true};host.closeThen=(l,fn)=>{closed=true;fn()};host.showTab=()=>{};
    const click=(cmd,id='')=>events.click({target:{closest:()=>({disabled:false,dataset:{vAction:cmd,vId:id}})}});
    const change=(field,id,value)=>{const target={dataset:{vField:field,vId:id},value,options:[{defaultSelected:true,value:'open'}],checkValidity:()=>true,reportValidity:()=>{}};events.change({target});return target};
    w.MMCompanionFlows.candle01(host);assert.ok(html.includes('Imagine your opening day'));
    click('discover');click('preview-kit','kit:essential');assert.ok(html.includes('Hydrating facial'));assert.equal(M.vision().kit,'');click('kits');click('welcome');
    click('know');click('service','skin');change('intent','trt:signature','open');
    const removed=change('intent','trt:signature','remove');assert.equal(removed.value,'open');assert.ok(M.find(M.vision(),'trt:signature'));respond(false);assert.ok(M.find(M.vision(),'trt:signature'));
    change('intent','trt:signature','remove');respond(true);assert.ok(!M.find(M.vision(),'trt:signature'));change('intent','trt:signature','open');click('define');click('personalize');
    assert.ok(html.includes('<h1>Facials</h1>'));click('browse','skin');click('brand','brand:circadia');click('brand-products','brand:circadia');click('offer','prod:circadia-dream');
    assert.ok(M.find(M.vision(),'trt:signature').picks.brands.some(x=>x.id==='brand:circadia'));
    assert.ok(M.find(M.vision(),'trt:signature').picks.offers.some(x=>x.id==='prod:circadia-dream'));
    click('unpick-brand','brand:circadia');assert.ok(pending);click('pref-next');assert.ok(html.includes('Back to brands'));respond(false);assert.ok(M.find(M.vision(),'trt:signature').picks.offers.some(x=>x.id==='prod:circadia-dream'));
    click('unpick-brand','brand:circadia');respond(true);assert.ok(!M.find(M.vision(),'trt:signature').picks.offers.length);click('brand','brand:circadia');click('brand-products','brand:circadia');click('offer','prod:circadia-dream');
    click('pause');assert.ok(closed);w.MMCompanionFlows.candle01(host);assert.ok(html.includes('<h1>Facials</h1>'));assert.ok(html.includes('Filter by service'));
    click('pref-next');assert.ok(html.includes('My services &amp; pricing'));click('price-service','trt:signature');change('amount','trt:signature','90');assert.equal(M.find(M.vision(),'trt:signature').price.amount,90);change('amount','trt:signature','');respond(true);click('prices');click('review');assert.ok(!M.vision().saved);assert.ok(html.includes('Complete my vision'));
    click('complete');assert.ok(M.vision().saved);assert.ok(html.includes('Your dream has a direction'));assert.ok(html.includes('data-mmc-ceremony'));assert.ok(html.includes('data-motion="still"'));const road=Logic.road(host.guide());assert.equal(road.stairs.find(s=>s.id==='menu').state,'lit');assert.ok(road.lit>=1);assert.ok(html.includes(road.lit+' of '+road.total+' candles lit'));assert.equal((html.match(/class="mmc-mini-candle is-lit"/g)||[]).length,road.lit);
    click('prices');click('price-service','trt:signature');assert.ok(html.includes('Proposed price'));assert.equal(M.find(M.vision(),'trt:signature').price?.amount??null,null);
    click('suggest','trt:signature|0');assert.equal(M.find(M.vision(),'trt:signature').price.amount,120);
    change('amount','trt:signature','145');click('suggest','trt:signature|0');assert.equal(M.find(M.vision(),'trt:signature').price.amount,145);respond(false);assert.equal(M.find(M.vision(),'trt:signature').price.amount,145);click('suggest','trt:signature|0');respond(true);assert.equal(M.find(M.vision(),'trt:signature').price.amount,120);
    const cleared=change('amount','trt:signature','');assert.equal(cleared.value,120);respond(false);assert.equal(M.find(M.vision(),'trt:signature').price.amount,120);
    click('clear-price','trt:signature');respond(true);assert.equal(M.find(M.vision(),'trt:signature').price?.amount??null,null);click('suggest','trt:signature|0');assert.equal(M.find(M.vision(),'trt:signature').price.amount,120);
    const savedOn=M.vision().savedOn;click('road');w.MMCompanionFlows.candle01(host);assert.ok(html.includes('My Vision'));assert.ok(!html.includes('data-mmc-ceremony'));assert.equal(M.vision().savedOn,savedOn);click('close');w.MMCompanionFlows.candle01(host,'vision');assert.ok(html.includes('My Vision'));assert.ok(html.includes('Dream Signature Facial bundle'));assert.ok(!html.includes('data-mmc-ceremony'));click('complete');assert.ok(!html.includes('data-mmc-ceremony'));
  });
})(test,assert,G,K,fixtures,modules,read('public/companion.html'),read('public/companion.js'),Logic);

test('host confirmation sheets resolve only after dismissal; repeated taps cannot repeat the write',()=>{
  const hostScript=read('public/companion.js'),start=hostScript.indexOf('  function close() {'),end=hostScript.indexOf("  window.addEventListener('popstate'",start);
  assert.ok(start>=0&&end>start);
  const events={},stack=[];let markup='',back=0,focused=0,responses=[];
  const layer={addEventListener:(name,fn)=>{events[name]=fn}};
  const document={activeElement:{isConnected:true,focus:()=>{focused++}}};
  const esc=s=>String(s).replace(/</g,'&lt;');
  const history={back:()=>{back++}};
  const openLayer=(kind,label,html)=>{assert.equal(kind,'sheet');markup=html;const wrap={...layer};stack.push(wrap);return wrap};
  const api=new Function('stack','document','history','openLayer','esc',hostScript.slice(start,end)+';return {close,confirmSheet}')(stack,document,history,openLayer,esc);
  const open=()=>api.confirmSheet({title:'Review <change>',message:'Existing orders stay',acceptLabel:'Remove'},accepted=>responses.push(accepted));
  const answer=value=>events.click({target:{closest:()=>({getAttribute:()=>value})}});
  let w=open();assert.ok(markup.includes('Review &lt;change>'));answer('yes');answer('yes');api.close();assert.equal(back,1);assert.deepEqual(responses,[]);stack.pop();w._then();w._then();assert.deepEqual(responses,[true]);assert.equal(focused,1);
  w=open();answer('no');stack.pop();w._then();assert.deepEqual(responses,[true,false]);
  w=open();api.close();stack.pop();w._then();assert.deepEqual(responses,[true,false,false]);
  w=open();stack.pop();w._then();assert.deepEqual(responses,[true,false,false,false]);
});
test('all canonical art keys have a local sprite symbol and first stair is Vision',()=>{
  const art=read('public/images/candle-01/art.svg'),keys=new Set([...art.matchAll(/<symbol id="([^"]+)"/g)].map(m=>m[1]));
  for(const name of [...Object.values(K.art.services),...Object.values(K.art.treatments),...K.kits.map(k=>k.art).filter(Boolean)])assert.ok(keys.has(name),name);
  const css=read('public/companion/candle-01.css'),logic=read('public/companion-logic.js');
  assert.ok(css.includes('.mmv-concept .mmv-picture{width:100%'));assert.ok(css.includes('.mmv-menu-cover-copy{padding:'));assert.ok(!css.includes('.mmv-menu-cover:after'));
  assert.ok(logic.includes("kind: 'menu', name: 'Vision'"));assert.ok(!modules.at(-1).includes('root.confirm'));
});

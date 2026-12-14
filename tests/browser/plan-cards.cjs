// Run with Node 24. Real UI with synthetic touch pointer events in WebKit.
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const fx=require('../fixtures/connected-lib.mjs'),origin='https://studio.test',errors=[];
let width;
async function pageFor(browser,base='app'){
 const p=await browser.newPage({viewport:{width,height:812},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.setDefaultTimeout(4000);
 await p.route('**/*',async r=>{
  let q=r.request(),u=new URL(q.url());
  if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.fulfill({json:{}});
  if(u.pathname==='/build.json')return r.fulfill({json:{}});
  const file=path.resolve(__dirname,'../../public'+u.pathname+(path.extname(u.pathname)?'':'.html'));
  return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404,body:''});
 });
 return p;
}
async function snap(p,name){
 await p.waitForTimeout(350);
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 console.log(name,overflow);assert.ok(overflow<=1);
 if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
}
async function sample(b,base){
 const p=await pageFor(b,base),{G,K,D}=fx;
 let plan=G.setIntent(fx.vision(),K,'micro','open',D);
 plan=G.setOffering(plan,K,{name:'Signature facial',service:'skin',kind:'treatment',approaches:['hands-on'],visit:'trt:signature',minutes:60,amount:90,status:'ready'},D);
 await p.goto(origin+'/companion?sample=1');
 await p.evaluate(({plan,answers})=>{let key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));s.guide=plan;s.answers=answers;localStorage.setItem(key,JSON.stringify(s))},{plan,answers:fx.A({services:['skin','micro'],microDevice:'consider'})});
 await p.reload();await p.click('nav [data-v=services]');await p.waitForSelector('.fa-world');return p;
}
async function swipe(p,sel,percent){
 await p.locator(sel).first().evaluate((el,percent)=>{
   let r=el.getBoundingClientRect(),x=r.left+r.width*.92,y=r.top+20;
   for(const [event,dx] of [['pointerdown',0],['pointermove',percent],['pointerup',percent]]){
    el.dispatchEvent(new PointerEvent(event,{clientX:x-r.width*dx,clientY:y,isPrimary:true,pointerId:97,pointerType:'touch',bubbles:true}));
   }
 },percent);
}
async function removal(b){
 const p=await sample(b,'app'),row='.fa-done-row[data-done-id="'+fx.CLEANSER+'"]';
 await swipe(p,row,.32);await snap(p,'2-service');await p.click('.card-reveal');
 await p.waitForSelector(row,{state:'detached'});await p.click('.mm-toast button');await p.waitForSelector(row);
 await p.click('nav [data-v=money]');await p.click('[data-ledger-group=setup-space] > summary');
 await p.locator('[data-ledger-group=setup-space]').evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-90));
 let bed='[data-row="need:chair"]';
 const total=()=>p.evaluate(()=>MMCompanionHost.guide().money.board.setup.total);
 const t=await total();await swipe(p,bed,.3);await snap(p,'2-after');await p.click('.card-reveal');await snap(p,'2-undo');
 assert.equal(await total(),t-479);await p.click('.mm-toast button');assert.equal(await total(),t);
 await swipe(p,bed,.85);assert.equal(await total(),t-479);await p.click('.mm-toast button');
 await p.click('[data-cx=moneyPane][data-id=monthly]');await p.click('[data-ledger-group=monthly-digital] > summary');
 const email='[data-remove-row="need:email:monthly"]';
 await p.click(email);await p.waitForSelector(email,{state:'detached'});await p.click('.mm-toast button');await p.waitForSelector(email);
 await p.click('[data-ledger-group=monthly-consumables] > summary');await p.click('[data-remove-row="supply:off:1"]');
 await p.waitForSelector('[data-remove-row="supply:off:1"]',{state:'detached'});await p.click('.mm-toast button');
 await p.close();
}
async function drag(p,from,to,shot,after=false){
 const src=p.locator(from).first(),dest=p.locator(to).first();
 await src.evaluate(el=>{let r=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+25,clientY:r.top+25,pointerType:'touch',pointerId:7,bubbles:true,isPrimary:true}))});
 await p.waitForSelector('.drag-ghost');await dest.evaluate((el,after)=>{
 let r=el.getBoundingClientRect();document.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+r.width/2,clientY:r.top+r.height*(after?.8:.2),pointerType:'touch',pointerId:7,bubbles:true,isPrimary:true}))},after);
 await p.waitForTimeout(120);
 if(shot)await snap(p,shot);
 await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:7,bubbles:true,isPrimary:true})));await p.waitForTimeout(350)
}
async function order(b){
 const p=await sample(b,'app');
 await drag(p,'.fa-done-head','.drag-targets [data-drop=considering]','3-moving');
 const timing=()=>p.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='skin').intent);
 assert.equal(await timing(),'considering');await snap(p,'3-after');
 await p.reload();await p.click('nav [data-v=services]');await p.waitForSelector('.fa-world');assert.equal(await timing(),'considering');
 assert.equal(await p.locator('[data-world]').first().getAttribute('data-world'),'micro');
 await p.locator('.fa-done-row').first().evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-220));
 await drag(p,'.fa-done-row','.fa-done-row:nth-child(2)',null,true);assert.equal(await p.locator('.fa-done-row').first().getAttribute('data-done-id'),fx.MASK);
 await p.click('nav [data-v=money]');await p.click('[data-ledger-group=setup-space] > summary');
 await p.locator('[data-ledger-group=setup-space]').evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-100));
 await drag(p,'[data-row="need:stool"]','[data-row="need:chair"]','3-money');
 const rows=()=>p.locator('[data-ledger-group=setup-space] .ml-row').evaluateAll(rr=>rr.map(e=>e.dataset.row));
 let ids=await rows();assert.ok(ids.indexOf('need:stool')<ids.indexOf('need:chair'));
 await p.reload();await p.click('nav [data-v=money]');await p.waitForSelector('.ml-card',{state:'attached'});assert.deepEqual(await rows(),ids);
 await p.close();
}

(async()=>{
 const b=await pw[process.env.ENGINE||'webkit'].launch();
 try{
  for(width of [375,1280]){await removal(b);await order(b);await room(b);}
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
})();

async function room(b){
 const p=await sample(b,'app');
 await p.click('nav [data-v=money]');await p.click('[data-cx=moneyPane][data-id=monthly]');
 await p.click('[data-ledger-group=monthly-consumables] > summary');
 await p.locator('[data-ledger-group=monthly-consumables]').evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-200));await snap(p,'4-entry');
 await p.click('.room-link');await p.waitForSelector('.room-list');await snap(p,'4-furniture');
 const get=()=>p.evaluate(()=>MMCompanionHost.guide().money.board.setup.total);
 let prev=await get();
 for(let i of [1,2,3]){
   await p.click('[data-room-group="'+i+'"]');await snap(p,'4-'+i);
   assert.ok(await p.locator('.room-list img').evaluateAll(nodes=>nodes.every(n=>n.naturalWidth>0)));
 }
 await p.click('[data-room-add="preset:gear_gloves"]');await snap(p,'4-after');
 assert.equal(await get(),Math.round((prev+12.99)*100)/100);
 await p.click('.cx-close');await p.reload();await p.click('nav [data-v=money]');await p.click('.room-link');
 await p.click('[data-room-group="3"]');assert.equal(await p.locator('[data-room-add="preset:gear_gloves"]').isDisabled(),true);
 await p.click('.cx-close');await p.click('[data-ledger-group=setup-space] > summary');
 await p.waitForSelector('[data-row="inv:preset:gear_gloves"]');await p.close();
}

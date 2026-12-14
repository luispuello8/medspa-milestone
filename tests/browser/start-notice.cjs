const { chromium }=require('playwright-core');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
 const errors=[];
 async function load(width,host='test.medspamilestone.com',signal=false) {
   const p=await b.newPage({viewport:{width,height:844},reducedMotion:'reduce', deviceScaleFactor:1.5});
   p.setDefaultTimeout(3200);
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.install();
   await p.route('**/*',r=>{
     const u=new URL(r.request().url());
     if(u.hostname==='buy.stripe.com')return r.fulfill({contentType:'text/html',body:'<p>Intercepted</p>'});
     if(u.hostname!==host)return r.abort();
     if(u.pathname==='/api/buy/recent')return r.fulfill({json:{recent:signal}});
     const file=path.join('public',u.pathname==='/start'?'start.html':u.pathname);
     return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
   });
   await p.goto('https://'+host+'/start?src=ig');
   return p;
 }
 const shot=(p,n)=>process.env.SHOTS?p.screenshot({path:path.join(process.env.SHOTS,n+'.png')}):null;
 try{
 for(const w of [390,320,375,1280]){
   const p=await load(w);
   const toast=p.locator('.mm-notice'),bar=p.locator('#mm-quick');
   assert.ok(await bar.isHidden());
   await p.clock.fastForward(28000);assert.ok(await toast.isHidden());
   await p.clock.fastForward(2400);
   assert.ok(await toast.isVisible(),'first highlight '+w);
   assert.match(await toast.innerText(),/free demo/);
   await shot(p,'intro-'+w);
   await p.clock.fastForward(9000);assert.ok(await toast.isHidden());
   await p.locator('[data-track=buy-hero]').evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().bottom+20));
   await bar.waitFor();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const rect=await bar.boundingBox();
   assert.ok(rect.height<=90 && rect.x>=0 && rect.width<=w,JSON.stringify(rect));
   await shot(p,'checkout-'+w);
   await p.clock.fastForward(21000);
   await toast.waitFor();await shot(p,'combined-'+w);assert.ok((await toast.boundingBox()).y+(await toast.boundingBox()).height<rect.y);
   await bar.locator('a').click();
   await p.waitForURL('https://buy.stripe.com/**');
   const url=new URL(p.url());
   assert.match(url.pathname,/^\/test_/);assert.match(url.searchParams.get('client_reference_id'),/^ig__/);
   console.log('PASS checkout in one click, source preserved',w);
   await p.close();
 }
 const p=await load(390,'app.medspamilestone.com',true);
 await p.clock.fastForward(31000);
 const toast=p.locator('.mm-notice');
 await toast.waitFor();assert.match(await toast.innerText(),/Someone purchased/);
 await shot(p,'fixture-only');
 await toast.locator('button').click();
 await p.clock.fastForward(32000);
 assert.ok(await toast.isHidden());await p.reload();await p.clock.fastForward(31000);
 assert.ok(await toast.isHidden());
 await p.locator('#numbers').scrollIntoViewIfNeeded();await p.locator('#mm-quick').waitFor();
 assert.match(await p.locator('#mm-quick a').getAttribute('href'),/^https:\/\/buy\.stripe\.com\/(?!test_)/);
 await p.close();
 const other=await load(390,'medspamilestone.com');
 await other.locator('#numbers').scrollIntoViewIfNeeded();await other.clock.fastForward(1000);
 assert.ok(await other.locator('#mm-quick').isHidden());await other.close();
 const m=await load(375,'app.medspamilestone.com','true');
 await m.evaluate(()=>document.querySelector('#mini-sheet').hidden=false);
 await m.clock.fastForward(31000);assert.ok(await m.locator('.mm-notice').isHidden());
 await m.evaluate(()=>document.querySelector('#mini-sheet').hidden=true);
 await m.clock.fastForward(30000);await m.locator('.mm-notice').waitFor(); assert.match(await m.locator('.mm-notice').innerText(),/free demo/);
 for(const ms of [10000,20000,10000,20000]) await m.clock.fastForward(ms);
 assert.match(await m.locator('.mm-notice strong').innerText(),/15 designs/);
 await m.locator('.mm-notice a').click();await m.locator('dialog[open]').waitFor();
 assert.ok(await m.locator('#mm-quick').isHidden());
 await m.close();assert.deepEqual(errors,[]);
 console.log('PASS sale fixture, missing checkout, dismissal, form, invalid signal, design preview');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

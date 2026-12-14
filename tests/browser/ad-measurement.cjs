// Offline Chrome test. Every request intercepted, including the Pixel library.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site='https://medspamilestone.com';
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
 try{
 const page=await browser.newPage({viewport:{width:375,height:812},serviceWorkers:'block'});
 page.setDefaultTimeout(4500);
 let loads=0;
 await page.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.href==='https://connect.facebook.net/en_US/fbevents.js'){
     loads++;
     return route.fulfill({contentType:'application/javascript',body:'window.mockLoaded=true'});
   }
   if(![site,'https://test.medspamilestone.com'].includes(u.origin))return route.abort();
   if(u.pathname==='/api/buy/claim')return route.fulfill({json:{state:'paid',email:'private@example.test',accessUntil:Date.now()+86400000,paidAt:Date.now(),adReceipt:{id:'a'.repeat(64),cents:8900}}});
   if(u.pathname.startsWith('/api/'))return route.fulfill({status:404,json:{}});
   const file=path.join(__dirname,'../../public',u.pathname+(path.extname(u.pathname)?'':'.html'));
   return fs.existsSync(file)?route.fulfill({path:file}):route.abort();
 });
 const settings=page.getByRole('button',{name:'Ad privacy choices'});
 const frame=()=>page.frames().find(f=>new URL(f.url()).pathname==='/ad-events');
 const queue=async n=>{
   await page.waitForSelector('iframe[src^="/ad-events"]',{state:'attached'});
   await page.frameLocator('iframe[src^="/ad-events"]').locator('script[src*="fbevents"]').waitFor({state:'attached'});
   const f=frame();
   await f.waitForFunction(n=>window.mockLoaded && fbq.queue.length>=n,n);
   return f.evaluate(()=>fbq.queue.map(args=>Array.from(args)));
 };
 const click='?fbclid=MockClick_123456789';
 await page.goto(site+'/start'+click+'&private=secret');
 const title=await page.locator('#fs-title').boundingBox();
 assert.ok((await page.locator('dialog[open]').boundingBox()).y>=title.y+title.height);
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('mm-ad-click-v2')),null);
 assert.equal(loads,0);
 await page.getByRole('button',{name:'Decline',exact:true}).click();
 await page.reload();
 assert.equal(loads,0);
 await settings.click();await page.getByRole('button',{name:'Allow',exact:true}).click();
 await page.evaluate(()=>{mmAdLead();mmAdLead();mmAdCheckout();mmAdCheckout()});
 const q=await queue(6);
 assert.equal(frame().url(),site+'/ad-events'+click);
 assert.deepEqual(q.slice(1),[['init','1921425322617435'],['track','PageView'],['track','ViewContent'],['track','Lead'],['track','InitiateCheckout']]);
 assert.equal(await frame().evaluate(()=>document.referrer),'');
 assert.equal(await frame().evaluate(()=>{try{return !!parent.document}catch{return false}}),false);
 await page.goto(site+'/welcome?session_id=cs_live_12345678');
 assert.deepEqual((await queue(3)).slice(2),[['track','Purchase',{value:89,currency:'USD'},{eventID:'a'.repeat(64)}]]);
 assert.equal(frame().url(),site+'/ad-events'+click);
 await page.reload();await page.locator('#paid').waitFor();
 assert.equal(loads,2);
 await settings.click();await page.getByRole('button',{name:'Decline',exact:true}).click();
 assert.equal(await page.locator('iframe[src^="/ad-events"]').count(),0);
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('mm-ad-click-v2')),null);
 await page.goto(site+'/start');
 assert.equal(loads,2);
 const stage='https://test.medspamilestone.com';
 await page.goto(stage+'/start?pixel_test=1');
 assert.equal(loads,2);
 await page.route(stage+'/ad-events?pixel_test=1',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(__dirname,'../../public/ad-events.html'),'utf8').replace("const qaID='';","const qaID='123456789012345';")}));
 await page.getByRole('button',{name:'Allow',exact:true}).click();
 assert.deepEqual((await queue(4)).slice(1),[['init','123456789012345'],['track','PageView'],['track','ViewContent']]);
 await page.goto(site+'/start');
 await page.addInitScript(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{value:true});try{localStorage.setItem('mm-ad-choice-v2','yes')}catch{}});
 await page.reload();
 assert.equal(loads,3);
 await page.goto('https://test.medspamilestone.com/start');
 assert.equal(await settings.count(),0);
 assert.equal(loads,3);
 console.log('PASS: opt-in, event allowlist, isolation, purchase, reload, withdrawal, GPC and staging exclusions');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

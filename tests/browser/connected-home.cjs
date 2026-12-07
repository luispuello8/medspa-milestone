const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const openMoneyFolds = require('./money-folds-open.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
(async()=>{
 const f=await import('../fixtures/connected-lib.mjs'), root=path.resolve(__dirname,'../../public'), browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
 try{for(const width of [320,390,1280]){
 const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});await openMoneyFolds(p);p.setDefaultTimeout(5500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(f.D+'T18:00:00Z'));
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='studio.test')return r.abort();if(u.pathname==='/build.json')return r.fulfill({json:{}});const file=path.join(root,u.pathname==='/companion'?'companion.html':u.pathname);return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''})});
 await p.goto('https://studio.test/companion?sample=1');
 let plan=f.lockedMenu();plan=f.G.setCost(plan,f.K,'cost:rent',{amount:1200,kind:'quote'},f.D);
 plan=f.G.setBuy(plan,f.K,'microderm-device',{status:'ordered',paid:784,ref:'PROOF-82'},f.D);
 await p.evaluate(({plan,answers})=>{const key='mm-companion-sample-v2';const s=JSON.parse(localStorage.getItem(key));s.guide=plan;s.answers=answers;s.firstName='Maya';localStorage.setItem(key,JSON.stringify(s))},{plan,answers:f.A()});await p.reload();
 const home=p.locator('.th-home'),modal=p.locator('.c-layer.is-open').last();assert.equal(await home.locator(':scope > *').count(),4);assert.equal(await home.locator('.cinema-staircase.is-four .cinema-tier').count(),4);assert(!await home.locator('.c-scene').count());
 await home.getByRole('button',{name:/Add to this week/i}).click();assert.equal(await home.locator('.th-row').count(),1);await home.locator('.hs-window').click();assert(await home.locator('.hs-pillar.is-started').count()>0);
 await home.locator('.th-item').click();await modal.getByRole('button',{name:'Add to calendar'}).click();const url=new URL(await modal.getByRole('link',{name:'Google Calendar'}).getAttribute('href'));assert.equal(url.searchParams.get('dates'),'20261130/20261207');
 let download=p.waitForEvent('download');await modal.getByRole('button',{name:'Download calendar event'}).click();const ics=fs.readFileSync(await (await download).path(),'utf8');assert.equal(ics.split('BEGIN:VEVENT').length,2);
 await modal.getByRole('button',{name:/Added to my calendar/}).click();await p.reload();assert.match(await home.locator('.th-item').innerText(),/Synced/);
 if(width===390 && process.env.MM_SCREEN_DIR)await p.screenshot({path:path.join(process.env.MM_SCREEN_DIR,'today-four-blocks.png')});
 await home.locator('[data-cx=date]').first().click();await modal.locator('[name=date]').fill('2026-12-15');await modal.getByRole('button',{name:'Save date'}).click();await p.waitForFunction(()=>document.querySelector('.hs-date').textContent.includes('Dec 15'));assert.equal(await home.locator(':scope > *').count(),4);
 await home.locator('.th-tools summary').click();await home.getByRole('button',{name:'Preview your Launch Blueprint'}).click();download=p.waitForEvent('download');await modal.getByRole('button',{name:'Download PDF'}).click();const pdf=fs.readFileSync(await (await download).path(),'latin1');assert(pdf.startsWith('%PDF-'));assert(pdf.split('/Type /Page ').length>4);assert(!/\bNaN\b/.test(pdf));await p.reload();
 await p.locator('nav [data-v=money]').click();await p.locator('[data-cx=moneyPane][data-id=monthly]').click();
 const net=p.locator('.ml-summary');assert.match(await net.innerText(),/est\.\/mo/);const rentRow=p.locator('.ml-row',{hasText:'Rent'});assert.match(await rentRow.innerText(),/\$1,200\/mo/);assert.match(await rentRow.innerText(),/Your quote/);assert.doesNotMatch(await rentRow.innerText(),/est\./);await p.locator(`[data-cx=editRow][data-id="cost:rent"]`).locator('xpath=ancestor::details/summary').click();
 if(width===390 && process.env.MM_SCREEN_DIR)await p.screenshot({path:path.join(process.env.MM_SCREEN_DIR,'money-monthly-ledger.png')});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await p.close();console.log(width+'px: four blocks, scheduling, calendar confirmation, date change, PDF and monthly costs passed');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

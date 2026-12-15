const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const openMoneyFolds = require('./money-folds-open.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
// Build 121 (Today in its final layout): the staircase moved into the Candle Journey tab, and Today is the greeting,
// one card, Waiting, three rows and the week. Today's "+ Add to this week" list was retired; a task goes on her week
// from View week ("Add a task to this week"). Builds 146-151 (one sheet per task, handoff "What we agree on": "Task
// options ... all go"): the per-task "Add to calendar" sheet (Google Calendar link, single-event file, "Added to my
// calendar" / Synced) went with Task options; her dates reach her calendar through View week › All dates.
// Build 161 (Today | My Road): Today is the greeting, one card, three rows and the week. Waiting and Planned for this
// week left Today; what she plans for the week is under View week, and Waiting is on My Road.
const BLOCKS=['th-strip','tc-deck','tw-work'];   // Build 165: the week, then one My Suite card. Since the workspace cards: greeting, one card, Your workspace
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
 const home=p.locator('.th-home'),modal=p.locator('.c-layer.is-open').last();
 const blocks=()=>home.locator(':scope > *').evaluateAll(els=>els.map(e=>e.classList[0]));
 const period=id=>p.locator('[data-cx=todayPeriod][data-id='+id+']').click();
 // Today: the greeting, one card, the week and My Suite. The candles are a card on the My Road tab, and the
 // old scene is not drawn.
 assert.deepEqual(await blocks(),BLOCKS);assert(!await home.locator('.c-scene').count());
 await period('journey');assert.equal(await home.locator('.hs-dial .hs-pillar').count(),await p.evaluate(()=>Math.min(2,7-MMCompanionHost.guide().homeJourney.lit)));assert(!await home.locator('.c-scene, .cinema-staircase').count());
 await period('today');
 // View week: she adds a task to this week, and it is listed as flexible this week.
 await p.locator('[data-cx=todayWeek]').click();await modal.locator('summary',{hasText:'Add a task to this week'}).click();
 const pin=modal.locator('[data-day-act=pin]').first(),id=await pin.getAttribute('data-key');await pin.click();
 await p.waitForFunction(id=>{const g=MMCompanionHost.guide();return g.roadmap.items.find(i=>i.id===id).week===g.desk.weekOf},id);
 const title=await p.evaluate(id=>MMCompanionHost.guide().roadmap.items.find(i=>i.id===id).title,id);
 await p.locator('.td-body[data-day-sheet=week]').waitFor();assert.match(await modal.innerText(),new RegExp('Flexible this week[\\s\\S]*'+title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'));
 // All dates lists her week and downloads the calendar file with the task's week (Monday to the next Monday, exclusive).
 await modal.locator('[data-act=week-calendar]').click();const dates=p.locator('.c-layer.is-open').last();
 assert.match(await dates.locator('.wd-dates li',{hasText:title}).innerText(),/Nov 30 – Dec 6/);
 let download=p.waitForEvent('download');await dates.getByRole('button',{name:'Download calendar file'}).click();const ics=fs.readFileSync(await (await download).path(),'utf8');
 const event=ics.split('BEGIN:VEVENT').slice(1).find(e=>e.includes('UID:'+id+'@'));assert.match(event||'',new RegExp('SUMMARY:This week: '+title));
 assert(event,'the task is in the calendar file');assert.match(event,/DTSTART;VALUE=DATE:20261130/);assert.match(event,/DTEND;VALUE=DATE:20261207/);
 while(await p.locator('.c-layer.is-open').count()){await p.keyboard.press('Escape');await p.waitForTimeout(450);}
 await period('journey');assert(await home.locator('.hs-pillar.is-current').count()===1);await period('today');
 if(width===390 && process.env.MM_SCREEN_DIR)await p.screenshot({path:path.join(process.env.MM_SCREEN_DIR,'today-four-blocks.png')});
 // The task she added is under View week (above); Today keeps its four blocks, and changing the launch date moves none.
 const planned=await blocks();assert.deepEqual(planned,BLOCKS);
 await home.locator('.th-launch-date[data-cx=date]').click();await modal.locator('[name=date]').fill('2026-12-15');await modal.getByRole('button',{name:'Save date'}).click();
 await p.waitForFunction(()=>document.querySelector('.th-launch-date').textContent.includes('Dec 15'));assert.deepEqual(await blocks(),planned);
 // Build 181: the launch date is on Today only, not on the candle card.
 await period('journey');assert.doesNotMatch(await home.locator('.hs-dial').innerText(),/Launch|Dec 15/);await period('today');
 // Build 242: one document. The profile menu saves My Opening Binder as a PDF in one tap; the Launch Blueprint preview is gone.
 await home.locator('.th-profile summary').click();download=p.waitForEvent('download');await home.locator('.th-profile [data-cx=binderPdf]').click();const pdf=fs.readFileSync(await (await download).path(),'latin1');assert(pdf.startsWith('%PDF-'));assert(pdf.split('/Type /Page ').length>4);assert(!/\bNaN\b/.test(pdf));await p.reload();
 await p.locator('nav [data-v=money]').click();await p.locator('[data-cx=moneyPane][data-id=monthly]').click();
 const net=p.locator('.ml-summary');assert.match(await net.innerText(),/est\.\/mo/);const rentRow=p.locator('.ml-row',{hasText:'Rent'});assert.match(await rentRow.innerText(),/\$1,200\/mo/);assert.match(await rentRow.innerText(),/Your quote/);assert.doesNotMatch(await rentRow.innerText(),/est\./);await p.locator(`[data-cx=editRow][data-id="cost:rent"]`).locator('xpath=ancestor::details/summary').click();
 if(width===390 && process.env.MM_SCREEN_DIR)await p.screenshot({path:path.join(process.env.MM_SCREEN_DIR,'money-monthly-ledger.png')});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await p.close();console.log(width+'px: Today blocks, four candles, a task on this week, calendar file, date change, PDF and monthly costs passed');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

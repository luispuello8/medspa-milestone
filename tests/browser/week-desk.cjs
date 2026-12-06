// Real Build 78 engine and customer UI. The disposable browser plan stays in this browser context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
async function check(browser, width, fixture) {
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',acceptDownloads:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5500);
  const origin='https://companion.test';
  await page.clock.setFixedTime(new Date(fixture.D+'T17:00:00Z'));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!==origin)return r.abort();
    if(url.pathname==='/build.json')return r.fulfill({json:{}});
    const file=path.join(assets,url.pathname==='/companion'?'companion.html':url.pathname);
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  try {
    await page.goto(origin+'/companion?sample=1');
    await page.locator('.wd-card').waitFor();
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(key));
      sample.guide=plan;sample.answers=answers;localStorage.setItem(key,JSON.stringify(sample));
    },{plan:fixture.lockedMenu(),answers:fixture.A()});
    await page.reload();
    const card=page.locator('.wd-card'), modal=page.locator('.c-layer.is-open').last();
    const read=()=>page.evaluate(()=>MMCompanionHost.guide());
    const initial=await read(),suggested=initial.desk.suggested;
    assert(suggested);
    await card.getByRole('button',{name:'Add to this week'}).click();
    const pinned=()=>card.locator('[data-v="'+suggested.id+'"]');
    assert.equal(await pinned().count(),1);
    await page.reload();
    assert.equal((await read()).desk.steps.filter(x=>x.id===suggested.id).length,1);
    // My Milestone has one list and no week card: the step's row says it is on her week, and opens the same step.
    await page.locator('nav [data-v=milestone]').click();
    await page.locator('.gm-tools summary').click();
    await page.getByRole('button',{name:'Browse launch steps'}).click();
    assert.equal(await page.locator('.wd-card').count(),0);
    assert.match(await page.locator('.cx-week[data-id="'+suggested.id+'"]').innerText(),/On this week/);
    await page.locator('.cx-list .cx-row-main[data-v="'+suggested.id+'"]').click();
    await modal.getByRole('button',{name:'Next week',exact:true}).click();
    await page.waitForFunction(()=>MMCompanionHost.guide().desk.later.length>0);
    assert.equal((await read()).desk.steps.length,0);
    await page.locator('nav [data-v="today"]').click();
    await card.getByRole('button',{name:'Calendar dates'}).click();
    const events=(await read()).calendar.events;
    const ev=events.find(x=>x.kind==='week'&&x.ref===suggested.id);
    assert(ev);assert.match(await modal.innerText(),/Calendar dates/);
    const downloading=page.waitForEvent('download');await modal.getByRole('button',{name:'Download calendar file'}).click();
    const data=fs.readFileSync(await (await downloading).path(),'utf8');
    assert.equal(data.split('UID:'+ev.uid+'\r\n').length-1,1);
    assert(data.includes('DTSTART;VALUE=DATE:'+ev.date.replaceAll('-','')));
    await modal.getByRole('button',{name:'Close',exact:true}).click();
    async function futureDetail(){
      await card.getByRole('button',{name:'Plan my week'}).click();
      await modal.locator('[data-v="'+suggested.id+'"]').click();
      await modal.getByRole('button',{name:'Remove from week',exact:true}).waitFor();
    }
    await futureDetail();await modal.getByRole('button',{name:'This week',exact:true}).click();
    await page.locator('nav [data-v="today"]').click();
    await pinned().click();
    await modal.getByRole('button',{name:'Remove from week',exact:true}).click();
    await page.reload();
    const end=await read();
    assert(!end.desk.steps.some(x=>x.id===suggested.id));
    assert(!end.calendar.events.some(x=>x.uid===ev.uid));
    assert.equal(end.desk.suggested.id,suggested.id);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.MM_WEEK_SHOTS && width===375){
      await card.screenshot({path:process.env.MM_WEEK_SHOTS});
    }
    const id='step:room-measure';
    await card.getByRole('button',{name:'Plan my week'}).click();
    await modal.getByText('See more steps',{exact:true}).click();
    await modal.locator('[data-v="'+id+'"]').click();
    await modal.getByRole('button',{name:'This week',exact:true}).click();
    await card.locator('[data-v="'+id+'"]').click();
    await modal.getByRole('button',{name:'Open this step'}).click();
    assert.match(await modal.innerText(),/Measure the room/);
    await modal.locator('[data-finish]').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().roadmap.items.find(i=>i.id==='step:room-measure').done);
    await page.locator('.c-layer.is-open').waitFor({state:'detached'});
    assert.equal(await card.locator('[data-v="'+id+'"]').count(),0);assert.match(await card.innerText(),/Recommended next/i);
    await page.reload();
    assert.equal(await card.locator('[data-v="'+id+'"]').count(),0);assert.match(await card.innerText(),/Recommended next/i);
    assert.equal((await read()).calendar.events.filter(x=>x.ref===id).length,0);
    assert.deepEqual(errors,[]);
    console.log(width+' px passed: recommendation, pin, reload, move from Journey, calendar, return and remove.');
  }finally{await page.close()}
}
(async()=>{
  const fixture=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const w of [320,375,1280])await check(browser,w,fixture)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


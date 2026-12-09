// Real Build 78 engine and customer UI. The disposable browser plan stays in this browser context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {road, step} = require('./lib/road.cjs');   // Build 165: My Milestone retired into My Road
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
    await page.locator('.th-home').waitFor();
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(key));
      sample.guide=plan;sample.answers=answers;localStorage.setItem(key,JSON.stringify(sample));
    },{plan:fixture.lockedMenu(),answers:fixture.A()});
    await page.reload();
    // Build 121 retired the "This week" card on Today (.wd-card). The week lives in the week strip's View week sheet:
    // "Flexible this week", "Add a task to this week" with + This week, and Plan my week / All dates at its foot.
    const card=page.locator('.tc-card:not([inert])'), modal=page.locator('.c-layer.is-open').last();
    const week=page.locator('.c-layer.is-open .td-body[data-day-sheet=week]');
    const read=()=>page.evaluate(()=>MMCompanionHost.guide());
    const viewWeek=async()=>{await page.locator('nav [data-v="today"]').click();const today=page.locator('[data-cx=todayPeriod][data-id=today]');if(await today.getAttribute('aria-pressed')!=='true')await today.click();await page.locator('[data-cx=todayWeek]').click();await week.waitFor();};
    const closeAll=async()=>{for(let i=0;i<4&&await page.locator('.c-layer.is-open').count();i++){await page.locator('.c-layer.is-open').last().locator('.cx-close').first().click();await page.waitForTimeout(450);}};
    // Builds 146-151: a step opens its one task sheet; "Do this later" holds Tomorrow, This week and Next week.
    const sheetFor=async title=>{const s=page.locator('.task-contract-sheet.is-open');await s.waitFor();assert.match(await s.innerText(),title);return s;};
    const later=async(s,when)=>{await s.locator('[data-ts=later]').click();await s.locator('[data-ts=schedule][data-value='+when+']').click();await s.waitFor({state:'detached'});};
    const initial=await read(),suggested=initial.desk.suggested;
    assert(suggested);
    const title=new RegExp(suggested.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    await viewWeek();
    await week.locator('details summary').filter({hasText:'Add a task to this week'}).click();
    await week.locator('[data-day-act=pin][data-key="'+suggested.id+'"]').click();
    const pinned=()=>week.locator('.td-row[data-ref="task:'+suggested.id+'"]');
    assert.equal(await pinned().count(),1);
    await closeAll();
    await page.reload();
    assert.equal((await read()).desk.steps.filter(x=>x.id===suggested.id).length,1);
    // My Road has no week card, and the step's candle opens the same step. (Build 137 removed the "On this week" pill
    // from milestone rows: "This week and Add to Today stay in a step's Task options", now the sheet's Do this later.
    // Build 165: the milestone's steps live on My Road.)
    await road(page);
    assert.equal(await page.locator('.wd-card').count(),0);
    await (await step(page,suggested.id,suggested.tile)).first().click();
    await later(await sheetFor(title),'next');
    await page.waitForFunction(()=>MMCompanionHost.guide().desk.later.length>0);
    assert.equal((await read()).desk.steps.length,0);
    await viewWeek();
    await week.locator('[data-act=week-calendar]').click();
    const events=(await read()).calendar.events;
    const ev=events.find(x=>x.kind==='week'&&x.ref===suggested.id);
    assert(ev);assert.match(await modal.innerText(),/Calendar dates/);
    const downloading=page.waitForEvent('download');await modal.getByRole('button',{name:'Download calendar file'}).click();
    const data=fs.readFileSync(await (await downloading).path(),'utf8');
    assert.equal(data.split('UID:'+ev.uid+'\r\n').length-1,1);
    assert(data.includes('DTSTART;VALUE=DATE:'+ev.date.replaceAll('-','')));
    await modal.getByRole('button',{name:'Close',exact:true}).click();
    await closeAll();
    // Plan my week lists it under its later week and opens the same step; This week brings it back.
    await viewWeek();
    await week.locator('[data-act=week-plan]').click();
    await modal.locator('[data-v="'+suggested.id+'"]').click();
    await later(await sheetFor(title),'this');
    await closeAll();
    await viewWeek();
    assert.equal(await pinned().count(),1,'back on this week');
    await closeAll();
    // Taking it off the week: since Build 151 the task sheet has no "Remove from week" (Task options went, handoff
    // "One sheet per task"); the + This week toggle in search (ui.actions.week) is the place that takes it off.
    await page.locator('button.ms-open:visible').first().click();
    await page.locator('.ms-layer input').fill(suggested.title);
    const toggle=page.locator('.ms-layer .ms-row').filter({hasText:suggested.title}).first().locator('.ms-quick');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await toggle.click();
    await page.waitForFunction(id=>!MMCompanionHost.guide().desk.steps.some(x=>x.id===id),suggested.id);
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
    await viewWeek();
    await week.locator('[data-act=week-plan]').click();
    await modal.getByText('See more steps',{exact:true}).click();
    await modal.locator('[data-v="'+id+'"]').click();
    await later(await sheetFor(/Measure the room/),'this');
    await closeAll();
    await viewWeek();
    await week.locator('.td-row[data-ref="task:'+id+'"] [data-day-act=open]').click();
    const measure=await sheetFor(/Measure the room/);
    await measure.locator('[data-ts=answer][data-value=yes]').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().roadmap.items.find(i=>i.id==='step:room-measure').done);
    await closeAll();
    await viewWeek();
    assert.equal(await week.locator('.td-row[data-ref="task:'+id+'"]').count(),0);
    await closeAll();
    // Build 161: nothing is lined up for Today, so the card offers three ways to start.
    assert.match(await card.innerText(),/Where would you like to start\?/i);
    await page.reload();
    await viewWeek();
    assert.equal(await week.locator('.td-row[data-ref="task:'+id+'"]').count(),0);
    await closeAll();
    assert.match(await card.innerText(),/Where would you like to start\?/i);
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


// The rent task follows her opening menu, scheduling it does not complete it, Today opens the same task, and the
// lease review carries the answered topic forward.
// Builds 146 and 151 (the one-sheet standard Lu approved, docs/contracts/task-sheet-standard.md): the rent task opens
// as one Ask and wait sheet (.task-contract-sheet). Its menu chips, its free-text note and its own "+ This week" /
// "Mark complete" buttons left with the old .rg-sheet room guide; the sheet lists her questions, schedules through
// "Do this later", and completes on "Answered" (docs/contracts/engine-parts.md, "Build 144: one sheet per task").
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter} = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';
async function check(browser, width, f) {
  const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(f.D + 'T18:00:00Z'));
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  try {
    await page.goto('https://studio.test/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    let plan = f.vision();
    for(const [name,visit,amount] of [['Signature facial','signature',95],['Hydro facial','hydro',165]]){
      plan=f.G.setOffering(plan,f.K,{name,service:'skin',kind:'treatment',approaches:['hands-on'],visit:'trt:'+visit,minutes:60,amount,status:'ready'},f.D);
    }
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...sample,guide:plan,answers}));
    },{plan,answers:f.A()});
    await page.reload();
    const nav=id=>page.locator('nav [data-v="'+id+'"]').click();
    // Build 165: the Space & Room steps live under its candle on My Road (My Milestone retired).
    await chapter(page,'space');
    const rent='step:space-included';
    const task=id=>page.locator('[data-act=week-item][data-v="'+id+'"]').first().click();
    const sheet=page.locator('.task-contract-sheet.is-open');
    const item=id=>page.evaluate(id=>{const g=MMCompanionHost.guide(),i=g.roadmap.items.find(x=>x.id===id);return {week:i.week===g.desk.weekOf,done:i.done};},id);
    const reviewAsks=()=>page.evaluate(()=>MMCompanionHost.guide().sheet.tasks['step:space-review'].plan.list.join('\n'));
    const LEASE_LAUNDRY=/Does the lease say whether laundry is included in the rent or billed separately\?/;
    assert.doesNotMatch(await reviewAsks(),LEASE_LAUNDRY,'the lease review waits for the rent answer');
    await task(rent);
    assert.match(await sheet.locator('h2').innerText(),/Ask what the rent includes/);
    assert.match(await sheet.locator('.ts-asks').innerText(),/washer and dryer for client towels/);
    assert.match(await sheet.locator('.ts-asks').innerText(),/hydro facial machine/);
    if(shots && width===375) await page.screenshot({path:path.join(shots,'space-room-task.png')});
    // Scheduling it for this week does not complete it.
    await sheet.locator('[data-ts=later]').click();
    await sheet.locator('[data-ts=schedule][data-value=this]').click();
    await sheet.waitFor({state:'detached'});
    assert.deepEqual(await item(rent),{week:true,done:false});
    // Build 161: Today offers it as the Space & Room way to start; Start puts it on Today, Open task opens it.
    await page.reload(); await nav('today');
    await page.locator('.th-home .tc-starter[data-id="task:'+rent+'"]').click();
    await task(rent);
    assert.match(await sheet.locator('h2').innerText(),/Ask what the rent includes/);
    assert.equal(await sheet.locator('[data-ts=stand][data-value=none]').getAttribute('aria-pressed'),'true');
    // Completing is its own tap.
    await sheet.locator('[data-ts=stand][data-value=done]').click();
    assert.equal((await item(rent)).done,true);
    await sheet.locator('.ts-foot [data-act=close]').click();
    await sheet.waitFor({state:'detached'});
    await chapter(page,'space');
    await task('step:space-review');
    assert.match(await sheet.locator('.ts-asks').innerText(),LEASE_LAUNDRY);
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().roadmap.items.find(i=>i.id==='step:space-included').done),true);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:'chrome'});
  try {for(const width of [375,1280]) {await check(browser,width,f);console.log(width+'px room guide passed');}}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

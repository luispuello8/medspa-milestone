// Connected workspace smoke test on a disposable plan, using the customer controls.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const R=require('./lib/road.cjs');
async function check(browser,width,f) {
  const page=await browser.newPage({viewport:{width,height:850},acceptDownloads:true,reducedMotion:'reduce'});
  const origin='https://companion.test',assets=path.resolve(__dirname,'../../public'),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.clock.setFixedTime(new Date(f.D+'T17:00:00Z'));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());if(url.origin!==origin)return r.abort();
    if(url.pathname==='/build.json')return r.fulfill({json:{}});
    const file=path.join(assets,url.pathname==='/companion'?'companion.html':url.pathname);
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  const top=()=>page.locator('.c-layer.is-open').last();
  const nav=id=>page.locator('nav [data-v="'+id+'"]').click();
  const read=()=>page.evaluate(()=>MMCompanionHost.guide());
  const close=async()=>{const n=await page.locator('.c-layer.is-open').count();await top().getByRole('button',{name:'Close',exact:true}).click();await page.waitForFunction(n=>document.querySelectorAll('.c-layer.is-open').length<n,n)};
  try {
    await page.goto(origin+'/companion?sample=1');await page.locator('.th-home').waitFor();
    let plan=f.G.setBuy(f.lockedMenu(),f.K,'microderm-device',{status:'ordered',paid:784,ref:'PROOF-80'},f.D);
    await page.evaluate(({plan,answers})=>{const k='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(k));s.guide=plan;s.answers=answers;localStorage.setItem(k,JSON.stringify(s));},{plan,answers:f.A()});await page.reload();
    // The plain row is not drawn. Build 181: the candle card on My Road (Today's second view) has two candles, the one
    // she is on and the next (the lit ones are under Completed), and the My Road tab carries the count.
    await page.locator('[data-cx=todayPeriod][data-id=journey]').click();
    assert.equal(await page.locator('.th-home .hs-dial .hs-pillar').count(),await page.evaluate(()=>Math.min(2,7-MMCompanionHost.guide().homeJourney.lit)));assert.equal(await page.locator('.cx-workspaces').count(),0);
    const focus=(await page.evaluate(()=>MMCompanionHost.guide())).candleFocus;assert.equal(await page.locator('.hs-pillar.is-current').count(),focus.candle?1:0);
    assert.equal(await page.locator('.cinema-next').count(),0);
    assert.match(await page.locator('[data-cx=todayPeriod][data-id=journey]').innerText(),new RegExp(focus.lit+'/7'));
    await page.locator('.th-tools summary').click();await page.locator('.th-tools [data-cx=foundation]').click();await top().locator('[data-foundation-field="region"]').click();
    // Build 175: one answer is one tap in a list going down (no dropdown, no Save).
    await top().getByRole('option',{name:'Rhode Island',exact:true}).click();
    await page.waitForFunction(()=>MMCompanionHost.guide().foundation.answers.region==='Rhode Island');
    await page.reload();assert.equal((await read()).foundation.answers.region,'Rhode Island');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mm-companion-sample-v2')).answers.region),'Massachusetts');
    // Build 165: My Milestone retired into My Road. A candle opens that milestone as one list under the dial.
    await R.road(page);
    assert.equal(await page.locator('.hs-pillar').count(),await page.evaluate(()=>Math.min(2,7-MMCompanionHost.guide().homeJourney.lit)));
    // Build 137 (inside a milestone, the page reads in one order): a tile opens that milestone as one list, nothing is
    // listed twice, and "← All milestones" goes back to the tiles. The overview has no list of its own, and the
    // "+ This week" pill and the checkbox-like box left every row: This week is in the step's own sheet (Do this later).
    // Build 162: one milestone is open at a time (Build 165: the candle she tapped on the dial).
    assert.equal(await page.locator('.mr-chapter').count(),1);
    assert.ok(await page.locator('.hs-dial :is(.hs-pillar,.hs-done-chip)[aria-pressed=true]').count()<=1);
    assert.equal(await page.getByText('This week',{exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Preview your Launch Blueprint'}).count(),0);
    const ids=()=>page.locator('.mr-chapter .mr-task-open').evaluateAll(rows=>rows.map(r=>r.dataset.v));
    await R.chapter(page,'business');let shown=await ids();assert(shown.length>0);assert.equal(new Set(shown).size,shown.length);
    assert.equal(await page.locator('.mr-chapter').count(),1);
    const pinned=shown[0];await page.locator('.mr-chapter .mr-task-open[data-v="'+pinned+'"]').click();
    await top().locator('[data-ts=later]').click();await top().locator('[data-ts=schedule][data-value=this]').click();
    await page.waitForFunction(id=>MMCompanionHost.guide().desk.steps.some(s=>s.id===id),pinned);
    assert.equal(await page.locator('.c-layer.is-open').count(),0);
    shown=await ids();assert.equal(new Set(shown).size,shown.length);
    await R.chapter(page,'space');assert.equal(await page.locator('.hs-pillar').count(),await page.evaluate(()=>Math.min(2,7-MMCompanionHost.guide().homeJourney.lit)));assert.equal(await page.locator('.mr-chapter').count(),1);
    assert.equal(await page.locator('.mr-chapter').getAttribute('data-chapter'),'space');
    if(process.env.MM_SCREEN_DIR && width===375){await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(process.env.MM_SCREEN_DIR,'milestone-phone.png')});}
    // Build 165: Service Safety is the first part of My Suite.
    await R.suite(page,'safety');
    const s=(await read()).safety, row=s.general.items.find(i=>i.from==='requirement');
    assert(row);
    // Service Safety has two parts (47a2559, after Build 138): "Practice records and notes" (her records, one place)
    // and "Full safety guide" (the habits). A record opens as its "Keep on file" task sheet (Builds 148-151), where
    // On file is the third pill.
    const records=()=>page.getByText('Practice records and notes',{exact:true}).click();
    const selectRow=state=>page.locator('[data-ss-panel="'+state+'"] [data-cx="safetyItem"][data-id="'+row.id+'"]').first();
    await records();await selectRow('attention').click();await top().locator('[data-ts=stand][data-value=done]').click();
    await page.waitForFunction(id=>MMCompanionHost.guide().comply.some(x=>x.id===id&&x.status==='onfile'),row.id);await close();
    await page.reload();await R.suite(page,'safety');
    await records();await page.getByRole('group',{name:'Safety views'}).getByRole('button',{name:'All',exact:true}).click();
    const group=page.locator('[data-ss-panel=records] details.task-service',{has:page.locator('[data-id="'+row.id+'"]')});await group.locator(':scope > summary').click();
    assert.match(await selectRow('records').innerText(),/On file/);
    assert.equal(await page.locator('[data-safety-section=records]').count(),1);assert.equal(await page.getByText('Full safety guide',{exact:true}).count(),1);
    // A habit shows the page it was read on, and her tick is saved. Each of her services' habits is listed once
    // (a habit every suite shares is under "Universal suite rules", so Facials has no card of its own here).
    const habit=(await read()).safety.services[0].habits[0].items[0];
    await page.getByText('Full safety guide',{exact:true}).click();
    const listed=await page.locator('.cx-habit').evaluateAll(b=>b.map(x=>x.dataset.id));assert.equal(new Set(listed).size,listed.length);assert(listed.includes(habit.id));
    await page.locator('.cx-habit[data-id="'+habit.id+'"]').click();assert(await top().getByRole('link',{name:habit.source.label}).isVisible());
    await top().locator('input[name=status][value=onfile]').check();await top().getByRole('button',{name:'Save status'}).click();   // Build 170: pills, no dropdown
    await page.waitForFunction(()=>MMCompanionHost.guide().safety.services[0].habits[0].items[0].done);
    assert.equal(await page.locator('.cx-habit .cx-check.done').count(),1);
    // The Launch Blueprint card lives on Today.
    await nav('today');await page.locator('.th-tools summary').click();await page.getByRole('button',{name:'Preview your Launch Blueprint'}).click();
    // Five sections, plus Opening essentials since Build 124 (engine/parts/blueprint.js, the inventory section).
    assert.deepEqual((await top().locator('.cx-paper section h2, .cx-paper section h3').allTextContents()).slice(-1),['Opening essentials']);
    assert.equal(await top().locator('.cx-paper section').count(),6);
    assert.match(await top().innerText(),/Rhode Island/);
    let down=page.waitForEvent('download');await top().getByRole('button',{name:'Download text'}).click();
    assert.match(fs.readFileSync(await (await down).path(),'utf8'),/Rhode Island/);
    await page.emulateMedia({media:'print'});assert(await top().locator('.cx-paper').isVisible());assert.equal(await page.locator('.c-nav').isVisible(),false);
    const pdf=await page.pdf({format:'Letter'});assert(pdf.length>5000);await page.emulateMedia({media:'screen'});await close();
    await nav('money');await page.getByRole('button',{name:'Mark numbers reviewed'}).click();assert((await read()).money.review.current);
    await nav('today');await page.locator('[data-cx=todayPeriod][data-id=journey]').click();assert.equal(await page.locator('.hs-stairs [data-id=money]').count(),0);assert.equal(await page.locator('.hs-done-chip[data-id=money]').count(),1,'Money is lit: under Completed');
    await nav('today');await page.locator('.th-profile:visible summary').first().click();await page.locator('.th-profile[open]').getByRole('button',{name:'My Practice',exact:true}).click();await nav('services');await page.locator('.mm-services').waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide.buy['microderm-device'].paid),784);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
    console.log(width+'px: Foundation, roadmap, shared safety record, Blueprint print and export, Money review and receipt passed.');
  }finally{await page.close()}
}
(async()=>{const f=await import('../fixtures/connected-lib.mjs');const b=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});try{for(const w of [320,375,1280])await check(b,w,f)}finally{await b.close()}})().catch(err=>{console.error(err);process.exitCode=1});

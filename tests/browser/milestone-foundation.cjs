// Connected workspace smoke test on a disposable plan, using the customer controls.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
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
    await page.goto(origin+'/companion?sample=1');await page.locator('.cinema-staircase.is-four').waitFor();
    let plan=f.G.setBuy(f.lockedMenu(),f.K,'microderm-device',{status:'ordered',paid:784,ref:'PROOF-80'},f.D);
    await page.evaluate(({plan,answers})=>{const k='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(k));s.guide=plan;s.answers=answers;localStorage.setItem(k,JSON.stringify(s));},{plan,answers:f.A()});await page.reload();
    // Today's four candles stand on the staircase, and the plain row is not drawn. The card under it is about the candle she is on.
    assert.equal(await page.locator('.th-home .cinema-staircase.is-four .cinema-tier').count(),4);assert.equal(await page.locator('.cx-workspaces').count(),0);
    const focus=(await page.evaluate(()=>MMCompanionHost.guide())).candleFocus;assert.equal(await page.locator('.cinema-tier.is-current').count(),focus.candle?1:0);
    assert.equal(await page.locator('.cinema-next').count(),0);
    assert.match(await page.locator('.road-intro').innerText(),new RegExp('^'+focus.lit+' of 7 candles lit'));
    await page.locator('.th-pills [data-cx=foundation]').click();await top().locator('[data-foundation-field="region"]').click();
    await top().locator('select').selectOption('Rhode Island');await top().getByRole('button',{name:'Save answer'}).click();
    await page.waitForFunction(()=>MMCompanionHost.guide().foundation.answers.region==='Rhode Island');
    await page.reload();assert.equal((await read()).foundation.answers.region,'Rhode Island');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mm-companion-sample-v2')).answers.region),'Massachusetts');
    await nav('milestone');
    await page.locator('.gm-tools summary').click();
    await page.getByRole('button',{name:'Browse launch steps'}).click();
    assert.equal(await page.locator('.cx-tile').count(),4);
    // One list under the tiles: a tile filters it, a row's pill puts the step on her week, and nothing is listed twice.
    assert.equal(await page.locator('.cx-list').count(),1);assert.match(await page.locator('.cx-list h2').innerText(),/Recommended order/);
    const ids=()=>page.locator('.cx-list .cx-row-main').evaluateAll(rows=>rows.map(r=>r.dataset.v));
    let shown=await ids();assert(shown.length>0);assert.equal(new Set(shown).size,shown.length);
    assert.equal(await page.getByText('This week',{exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Preview your Launch Blueprint'}).count(),0);
    const box=await page.locator('.cx-list .cx-box').first().boundingBox();assert(box.width<=24&&box.height<=24);
    const pill=page.locator('.cx-list .cx-week').first(),pinned=await pill.getAttribute('data-id');
    await pill.click();await page.waitForFunction(id=>MMCompanionHost.guide().desk.steps.some(s=>s.id===id),pinned);
    assert.match(await page.locator('.cx-week[data-id="'+pinned+'"]').innerText(),/On this week/);
    await page.locator('.cx-week[data-id="'+pinned+'"]').click();await page.waitForFunction(id=>!MMCompanionHost.guide().desk.steps.some(s=>s.id===id),pinned);
    await page.locator('.cx-tile').first().click();shown=await ids();assert(shown.length>0);assert.equal(new Set(shown).size,shown.length);
    assert.equal(await page.locator('.cx-list').count(),1);assert(await page.locator('.cx-tile.selected').count()===1);
    await page.getByRole('button',{name:'← All recommended',exact:true}).click();assert.match(await page.locator('.cx-list h2').innerText(),/Recommended order/);
    if(process.env.MM_SCREEN_DIR && width===375){await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(process.env.MM_SCREEN_DIR,'milestone-phone.png')});}
    await page.getByRole('button',{name:'Service Safety',exact:true}).click();
    const s=(await read()).safety, row=s.general.items.find(i=>i.from==='requirement');
    assert(row);assert(await page.getByRole('heading',{name:'Facials',exact:true}).isVisible());
    const selectRow=()=>page.locator('[data-cx="safetyItem"][data-id="'+row.id+'"]').first();
    await selectRow().click();await top().locator('select').selectOption('onfile');await top().getByRole('button',{name:'Save status'}).click();
    await page.waitForFunction(id=>MMCompanionHost.guide().comply.some(x=>x.id===id&&x.status==='onfile'),row.id);
    await page.reload();await nav('milestone');await page.locator('.gm-tools summary').click();await page.getByRole('button',{name:'Service Safety',exact:true}).click();assert.match(await selectRow().innerText(),/On file/);
    // Service Safety has two parts. A habit shows the page it was read on, and her tick is saved.
    assert.equal(await page.locator('.cx-part').count(),2);
    const habit=(await read()).safety.services[0].habits[0].items[0];
    await page.locator('.cx-habit[data-id="'+habit.id+'"]').click();assert(await top().getByRole('link',{name:habit.source.label}).isVisible());
    await top().locator('select').selectOption('onfile');await top().getByRole('button',{name:'Save status'}).click();
    await page.waitForFunction(()=>MMCompanionHost.guide().safety.services[0].habits[0].items[0].done);
    assert.equal(await page.locator('.cx-habit .cx-check.done').count(),1);
    // The Launch Blueprint card lives on Today.
    await nav('today');await page.getByRole('button',{name:'Preview your Launch Blueprint'}).click();
    assert.equal(await top().locator('.cx-paper section').count(),5);
    assert.match(await top().innerText(),/Rhode Island/);
    let down=page.waitForEvent('download');await top().getByRole('button',{name:'Download text'}).click();
    assert.match(fs.readFileSync(await (await down).path(),'utf8'),/Rhode Island/);
    await page.emulateMedia({media:'print'});assert(await top().locator('.cx-paper').isVisible());assert.equal(await page.locator('.c-nav').isVisible(),false);
    const pdf=await page.pdf({format:'Letter'});assert(pdf.length>5000);await page.emulateMedia({media:'screen'});await close();
    await nav('money');await page.getByRole('button',{name:'Mark numbers reviewed'}).click();assert((await read()).money.review.current);
    await nav('today');if(!await page.locator('.hs-pillar[data-id=money]').count())await page.locator('.hs-window').click();assert.match(await page.locator('.hs-pillar[data-id=money]').getAttribute('aria-label'),/complete/i);
    await nav('milestone');await page.locator('.gm-tools summary').click();await page.getByRole('button',{name:'Practice profile',exact:true}).click();await nav('services');await page.locator('.mm-services').waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide.buy['microderm-device'].paid),784);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
    console.log(width+'px: Foundation, roadmap, shared safety record, Blueprint print and export, Money review and receipt passed.');
  }finally{await page.close()}
}
(async()=>{const f=await import('../fixtures/connected-lib.mjs');const b=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});try{for(const w of [320,375,1280])await check(b,w,f)}finally{await b.close()}})().catch(err=>{console.error(err);process.exitCode=1});

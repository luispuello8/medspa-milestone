const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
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
    await nav('milestone');
    const tiles=page.locator('.cx-tile');
    for(const chapter of ['business','digital','vendors']){
      await page.locator('[data-cx=tile][data-id="'+chapter+'"]').click();
      assert.equal(await tiles.count(),0);
      if(chapter==='business'){
        await page.locator('.cx-list [data-v="comp:business-liability"]').click();
        assert.match(await page.locator('.ms-questions').innerText(),/policy cover this address/);
        if(shots && width===375)await page.screenshot({path:path.join(shots,'business-task.png')});
        await page.locator('[name=note]').fill('Broker reviewing Suite A.');
        await page.getByRole('button',{name:'Save note and set follow-up'}).click();
        await page.locator('[name=day]').fill(f.G.addDays(f.D,3));
        await page.getByRole('button',{name:'Save follow-up'}).click();
        await page.locator('[data-ms-chapter]').selectOption('digital');
        assert.equal(await page.locator('[data-ms-chapter]').inputValue(),'digital');
      }
      assert(await page.locator('.cx-list .cx-row-main').count()>0);
      if(chapter==='digital'){
        await page.locator('.cx-list [data-v="dec:cancellation"]').click();
        assert.match(await page.locator('.ms-questions').innerText(),/notice will you request/);
        if(shots && width===375)await page.screenshot({path:path.join(shots,'booking-task.png')});
        await page.locator('.c-layer.is-open button.c-x').first().click();
      }
      if(chapter==='vendors'){
        const step=page.locator('.cx-list [data-v="step:sup-apply"]');
        await step.click();
        assert.match(await page.locator('.ms-questions').innerText(),/supplier account.*Signature facial/i);
        if(shots && width===375)await page.screenshot({path:path.join(shots,'vendor-task.png')});
        await page.locator('.s-step [name=note]').fill('Rep asked for my certificate.');
        const pin=page.locator('[data-step-week]');
        await pin.click();
        assert.equal(await pin.getAttribute('aria-pressed'),'true');
        await pin.click();
        assert.equal(await pin.getAttribute('aria-pressed'),'false');
        await page.locator('.c-layer.is-open button.c-x').first().click();
      }
      await page.locator('.cx-back').click();
    }
    if(shots && width===375)await page.screenshot({path:path.join(shots,'my-milestone.png')});
    await page.locator('[data-cx=tile][data-id=space]').click();
    const rent='step:space-included';
    const task=id=>page.locator('[data-act=week-item][data-v="'+id+'"]').first().click();
    await task(rent);
    const sheet=page.locator('.rg-sheet');
    assert.match(await sheet.innerText(),/washer and dryer/);
    assert.match(await sheet.innerText(),/hydro facial machine/);
    assert.equal(await sheet.locator('.rg-chip').count(),2);
    await sheet.locator('textarea').fill('Washer and dryer included in rent.');
    await page.getByRole('button',{name:'Record suite terms'}).click();
    await page.locator('[name=name]').last().fill('Suite A');
    await page.locator('[name=rent]').fill('1450');
    await page.locator('[name=laundry]').selectOption('included');
    await page.getByRole('button',{name:'Use for opening'}).click();
    await task(rent);
    await page.getByRole('button',{name:'Set follow-up',exact:true}).click();
    await page.locator('[name=subject]').fill('Ask who pays for Suite A’s sink');
    await page.locator('[name=day]').fill(f.D);
    await page.getByRole('button',{name:'Save follow-up'}).click();
    await nav('milestone');
    assert.match(await page.locator('.ms-callbacks').innerText(),/Suite A/);
    await nav('today');await page.reload();
    assert.match(await page.locator('.fu-card').innerText(),/Suite A/);
    const dateControl=page.locator('.th-launch-date');
    await dateControl.click();
    await page.locator('input[name=date]').fill('');
    await page.getByRole('button',{name:'Save date',exact:true}).click();
    assert.match(await dateControl.innerText(),/Optional/);
    await dateControl.click();
    await page.locator('input[name=date]').fill('2027-03-11');
    await page.getByRole('button',{name:'Save date',exact:true}).click();
    await page.reload();
    assert.match(await dateControl.innerText(),/Mar 11, 2027/);
    assert.match(await page.locator('.fu-card').innerText(),/Suite A/);
    const before=await page.evaluate(()=>MMCompanionHost.guide());
    assert.match(before.areas.flatMap(a=>a.steps).find(s=>s.id==='step:sup-apply').note,/certificate/);
    assert(before.roadmap.callbacks.some(i=>i.id==='comp:business-liability' && i.followUp.date===f.G.addDays(f.D,3)));
    assert.match(before.comply.find(i=>i.id==='comp:business-liability').savedNote,/Broker reviewing/);
    assert.equal(before.money.expenses['cost:rent'].amount,1450);
    assert.equal(before.money.expenses['cost:laundry'].amount,0);
    assert(before.calendar.events.some(e=>e.kind==='callback' && e.date===f.D));
    if(shots && width===375)await page.screenshot({path:path.join(shots,'today-follow-up.png')});
    await page.locator('.fu-card [data-cx=callbackReply]').click();
    await page.locator('[name=answer]').fill('Landlord covers sink installation.');
    await page.getByRole('button',{name:'Save reply'}).click();
    await page.reload();assert.equal(await page.locator('.fu-card').count(),0);
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    assert.match(await page.locator('.fu-log').last().innerText(),/Landlord covers sink/);
    const downloading=page.waitForEvent('download');
    await page.locator('[data-log-pdf]').click();
    const download=await downloading;
    assert.equal(download.suggestedFilename(),'my-decision-log.pdf');
    assert.equal(fs.readFileSync(await download.path()).subarray(0,5).toString(),'%PDF-');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.reload();
    await nav('milestone');
    await page.locator('[data-cx=pane][data-id=safety]').click();
    assert.match(await page.locator('.cx-safety-grid').innerText(), /Universal suite rules/);
    assert.doesNotMatch(await page.locator('.cx-safety-grid').innerText(), /Aseptic technique for every injection/);
    await page.locator('[data-cx=safetyItem][data-id="comp:establishment"]').click();
    await page.locator('[name=status]').selectOption('na');
    await page.locator('[name=note]').fill('The licensing office confirmed coverage for this suite.');
    await page.getByRole('button',{name:'Save record',exact:true}).click();
    await page.reload();
    const savedRecord=await page.evaluate(()=>MMCompanionHost.guide().comply.find(r=>r.id==='comp:establishment'));
    assert.equal(savedRecord.status,'na');
    assert.match(savedRecord.savedNote,/coverage/);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:'chrome'});
  try {for(const width of [375,1280]) {await check(browser,width,f);console.log(width+'px room guide passed');}}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

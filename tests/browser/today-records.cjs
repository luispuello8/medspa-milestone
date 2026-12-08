/* ChatGPT's PR 76 walk (Build 116): one suite through Today, the launch date, a reply, My Decision Log and a suite rule record.
   Claude adapted it to chips (no native dropdowns) and the Money preview before Choose this suite. callback-log.cjs walks two suites. */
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
      // Build 137: no dropdowns inside a milestone; its own name is the page title.
      assert.equal(await page.locator('.mt-chapter select').count(),0);
      assert.equal((await page.locator('.mt-chapter h1').innerText()).trim(),await page.evaluate(id=>MMCompanionHost.guide().tiles.find(t=>t.id===id).label,chapter));
      assert(await page.locator('.cx-list .cx-row-main').count()>0);
      if(chapter==='vendors'){
        const step=page.locator('.cx-list [data-act=week-item][data-v^="step:"]').first();
        await step.click();
        // Build 129: a step opens its task sheet first; Work on this task opens the step with "+ This week".
        await page.locator('.c-layer.is-open [data-task-work]').last().click();
        const pin=page.locator('[data-step-week]');
        await pin.click();
        assert.equal(await pin.getAttribute('aria-pressed'),'true');
        await pin.click();
        assert.equal(await pin.getAttribute('aria-pressed'),'false');
        // The step sits on top of its task sheet: close both.
        for(let i=0;i<3 && await page.locator('.c-layer.is-open').count();i++){await page.locator('.c-layer.is-open').last().locator('button.c-x, .cx-close').first().click();await page.waitForTimeout(400);}
      }
      await page.locator('.cx-back[data-cx=tile]').click();
    }
    if(shots && width===375)await page.screenshot({path:path.join(shots,'my-milestone.png')});
    await page.locator('[data-cx=tile][data-id=space]').click();
    const rent='step:space-included';
    // Build 134: a step opens its task sheet first, from My Milestone too. The step's own sheet (the room guide, Set
    // follow-up, Record suite terms) is behind Task options, which is folded when the task has no suite yet.
    const task=async id=>{
      await page.locator('[data-act=week-item][data-v="'+id+'"]').first().click();
      const top=page.locator('.c-layer.is-open').last(), options=top.locator('[data-task-options]');
      await options.first().waitFor({state:'attached'});
      if(!await options.first().isVisible())await top.locator('details:not([open]) > summary').filter({hasText:/task options/i}).first().click();
      await options.first().click();
    };
    await task(rent);
    const sheet=page.locator('.rg-sheet');
    assert.match(await sheet.innerText(),/Laundry for client towels/);
    assert.match(await sheet.innerText(),/hydro facial machine/);
    assert.equal(await sheet.locator('.rg-chip').count(),2);
    await sheet.locator('.rq-more > summary').click(); // Sprint 2: the note is in the folded row
    await sheet.locator('textarea').fill('Washer and dryer included in rent.');
    { const more = page.locator('.c-layer.is-open .rq-more:not([open]) > summary'); if (await more.count()) await more.last().click(); } await page.getByRole('button',{name:'Record suite terms'}).click();
    await page.locator('[name=name]').last().fill('Suite A');
    await page.locator('[name=rent]').fill('1450');
    await page.locator('.fu-chips label').filter({hasText:'Included in rent'}).click();
    await page.getByRole('button',{name:'Choose this suite'}).click();
    await page.getByRole('button',{name:'Choose Suite A'}).click();
    await task(rent);
    { const more = page.locator('.c-layer.is-open .rq-more:not([open]) > summary'); if (await more.count()) await more.last().click(); } await page.getByRole('button',{name:'Set follow-up',exact:true}).click();
    await page.locator('[name=subject]').fill('Ask who pays for Suite A’s sink');
    await page.locator('[name=day]').fill(f.D);
    await page.getByRole('button',{name:'Save follow-up'}).click();
    await nav('milestone');
    assert.match(await page.locator('.ms-callbacks').innerText(),/Suite A/);
    await nav('today');await page.reload();
    assert.match(await page.locator('.tc-card:not([inert])[data-ref^="callback:"]').innerText(),/Suite A/);
    const dateControl=page.locator('.th-launch-date');
    await dateControl.click();
    await page.locator('input[name=date]').fill('');
    await page.getByRole('button',{name:'Save date',exact:true}).click();
    assert.match(await dateControl.innerText(),/Set launch date/); // Build 119: PR 78's date line
    await dateControl.click();
    await page.locator('input[name=date]').fill('2027-03-11');
    await page.getByRole('button',{name:'Save date',exact:true}).click();
    await page.reload();
    assert.match(await dateControl.innerText(),/Launch Mar 11/); // Build 121: the short date of the final layout
    assert.match(await page.locator('.tc-card:not([inert])[data-ref^="callback:"]').innerText(),/Suite A/);
    const before=await page.evaluate(()=>MMCompanionHost.guide());
    assert.equal(before.money.expenses['cost:rent'].amount,1450);
    assert.equal(before.money.expenses['cost:laundry'].amount,0);
    assert(before.calendar.events.some(e=>e.kind==='callback' && e.date===f.D));
    if(shots && width===375)await page.screenshot({path:path.join(shots,'today-follow-up.png')});
    await page.locator('.tc-card:not([inert])[data-ref^="callback:"] [data-cx=callbackReply]').click();
    await page.locator('[name=answer]').fill('Landlord covers sink installation.');
    await page.getByRole('button',{name:'Save reply'}).click();
    await page.reload();assert.equal(await page.locator('.tc-card:not([inert])[data-ref^="callback:"]').count(),0);
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    assert.match(await page.locator('.fu-log').filter({hasText:'Decisions and replies'}).innerText(),/Landlord covers sink/); // Claude: replies sit under Decisions and replies, by date
    const downloading=page.waitForEvent('download');
    await page.locator('[data-log-pdf]').click();
    const download=await downloading;
    assert.equal(download.suggestedFilename(),'my-decision-log.pdf');
    assert.equal(fs.readFileSync(await download.path()).subarray(0,5).toString(),'%PDF-');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.reload();
    await nav('milestone');
    // Build 124 brought the Launch milestones | Service Safety switch back to My Milestone (Build 122 had removed it).
    // The record itself still opens and saves.
    assert.equal(await page.locator('[data-cx=pane][data-id=safety]').count(), 1);
    await page.evaluate(()=>MMConnected.actions.safetyItem('comp:establishment'));
    // Build 129: a record that is also a milestone task opens its task sheet first; Edit record opens the form.
    await page.locator('.c-layer.is-open [data-task-work]').last().click();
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
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try {for(const width of [375,1280]) {await check(browser,width,f);console.log(width+'px room guide passed');}}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

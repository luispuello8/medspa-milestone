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
      // Build 162: the four milestones stay as tabs above the open one.
      assert.equal(await tiles.count(),4);
      assert.equal(await page.locator('[data-cx=tile][data-id="'+chapter+'"]').getAttribute('aria-pressed'),'true');
      // Build 137: no dropdowns inside a milestone; its own name is the page title.
      assert.equal(await page.locator('.mt-chapter select').count(),0);
      assert.equal((await page.locator('.mt-chapter h1').innerText()).trim(),await page.evaluate(id=>MMCompanionHost.guide().tiles.find(t=>t.id===id).label,chapter));
      assert(await page.locator('.cx-list .cx-row-main').count()>0);
      if(chapter==='vendors'){
        const step=page.locator('.cx-list [data-act=week-item][data-v^="step:"]').first(), id=await step.getAttribute('data-v');
        // Builds 146-151: a step opens as one task sheet; "Do this later" puts it on This week or Next week. (Work on
        // this task, Task options and the "+ This week" toggle that took it back went with "One sheet per task".)
        const schedule=async when=>{
          await step.click();
          const ts=page.locator('.task-contract-sheet.is-open');
          await ts.locator('[data-ts=later]').click();
          await ts.locator('[data-ts=schedule][data-value='+when+']').click();
          await ts.waitFor({state:'detached'});
          return page.evaluate(id=>{const g=MMCompanionHost.guide();return [g.roadmap.items.find(i=>i.id===id).week,g.desk.weekOf];},id);
        };
        let [week,weekOf]=await schedule('this');
        assert.equal(week,weekOf);
        [week,weekOf]=await schedule('next');
        assert.equal(week,f.G.addDays(weekOf,7));
      }
    }
    if(shots && width===375)await page.screenshot({path:path.join(shots,'my-milestone.png')});
    await page.locator('[data-cx=tile][data-id=space]').click();
    const rent='step:space-included';
    // Build 134: a step opens its task sheet first, from My Milestone too. The step's own sheet (the room guide, Set
    // follow-up, Record suite terms) is behind Task options, which is folded when the task has no suite yet.
    // Builds 146-151: the rent task is one sheet (Task options and its room guide went). The suite's own record in
    // Space & Room (Your suites) carries the same tour questions, the terms and Choose this suite.
    const close=async()=>{for(let i=0;i<4 && await page.locator('.c-layer.is-open').count();i++){await page.locator('.c-layer.is-open').last().locator('.cx-close').first().click();await page.waitForTimeout(400);}};
    await page.locator('.sr-card [data-cx=suite][data-id=new]').click();
    await page.locator('.c-layer.is-open .sr-form [name=name]').fill('Suite A');
    await page.locator('.c-layer.is-open .sr-form button[type=submit]').click();
    const sheet=page.locator('.c-layer.is-open .sr-body[data-suite=s1]');
    await sheet.waitFor();
    assert.match(await sheet.innerText(),/Laundry for client towels/);
    assert.match(await sheet.innerText(),/hydro facial machine/);
    const answer=async(q,fill)=>{
      await sheet.locator('.sr-q[data-key="'+rent+'#'+q+'@s1"]').click();
      const form=page.locator('.c-layer.is-open .rq-form');
      await form.waitFor();
      await fill(form);
      await form.locator('button[type=submit]').click();
      await sheet.waitFor();
    };
    await answer('rent',form=>form.locator('[name=rent]').fill('1450'));
    await answer('laundry',form=>form.locator('.fu-chips label').filter({hasText:'Included in rent'}).click());
    await sheet.getByRole('button',{name:'Choose this suite'}).click();
    const confirm=page.locator('.c-layer.is-open .sr-choose[data-suite-choose=s1]');
    await confirm.waitFor();
    assert.match(await page.locator('.c-layer.is-open').last().innerText(),/Choose Suite A\?/);
    await confirm.locator('[data-sr-yes]').click();
    await confirm.waitFor({state:'detached'});
    await close();
    // The follow-up: on the rent task's sheet she picks Suite A, says she has asked, and picks the day to check back.
    await page.locator('[data-act=week-item][data-v="'+rent+'"]').first().click();
    const ts=page.locator('.task-contract-sheet.is-open');
    await ts.waitFor();
    const suiteA=ts.locator('[data-ts=target]',{hasText:'Suite A'});
    await suiteA.click();
    await ts.locator('[data-ts=stand][data-value=wait]').click();
    await ts.locator('[data-ts=check][data-value=pick]').click();
    const day=ts.locator('input[data-day=check]');
    await day.fill(f.D);await day.dispatchEvent('change');
    await page.waitForTimeout(400);
    assert.match(await ts.locator('.ts-feedback').innerText(),/Check back/);
    await close();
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
    // Builds 146-151: the record opens as its one task sheet (Edit record and its status dropdown went). Her answer
    // (the building's license covers the room) and "Not part of my setup" are saved on the same record.
    const record=page.locator('.task-contract-sheet.is-open');
    await record.waitFor();
    await record.locator('[data-ts="field:cover"][data-value=building]').click();
    await page.waitForTimeout(300);
    await record.locator('[data-ts=skip]').click();
    await page.waitForTimeout(300);
    await page.reload();
    const savedRecord=await page.evaluate(()=>MMCompanionHost.guide().comply.find(r=>r.id==='comp:establishment'));
    assert.equal(savedRecord.status,'na');
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().sheet.tasks['comp:establishment'].plan.fields.find(x=>x.id==='cover').value),'building');
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try {for(const width of [375,1280]) {await check(browser,width,f);console.log(width+'px room guide passed');}}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

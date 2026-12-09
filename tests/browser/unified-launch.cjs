const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engines = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live=process.env.MM_TEST_STAGING==='1';
const shots = process.env.SHOTS || '';
async function capture(page,width,name) {
  if(!shots)return;
  fs.mkdirSync(shots,{recursive:true});
  await page.screenshot({path:path.join(shots,name+'-'+width+'.png')});
}

async function open(browser, width, f, plan, height = 812) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1, hasTouch: width < 760});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    MMCompanionHost.keep('today:cards',null);
    MMCompanionHost.keep('today:undo',null);
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan, answers: f.A()});
  await page.reload();
  await page.locator('nav [data-v=today]').click();
  return page;
}
async function run(){
  const f=await import('../fixtures/connected-lib.mjs'), engine=process.env.PW_ENGINE||'chromium';
  const browser=await engines[engine].launch(engine==='chromium'?{channel:process.env.PW_CHANNEL||undefined}:{});
  try{
    for(const width of [375,1280]){
      let p=f.G.recordSuiteTerms(f.lockedMenu(),f.K,'s2',{name:'Suite B',rent:1300,picked:true},f.D,'');
      p=f.G.setStep(p,f.K,"step:space-tour",true,f.D);
      p=f.G.syncOpeningInventory(f.input(p));
      p=f.G.updateOpeningInventory(f.input(p),'preset:gear_bed',{variant:'hydraulic'});
      p=f.G.setSupplyCost(p,f.K,f.SINGLE,18);
      p=f.G.reviewMoney(p,f.K,f.guide(p).money.review.rev,f.D);
      const page=await open(browser,width,f,p);
      const top=()=>page.locator('.c-layer.is-open').last();
      const nav=id=>page.locator('.c-nav [data-v='+id+']').click();
      const refs=()=>page.evaluate(()=>JSON.parse(MMCompanionHost.recall('today:cards')||'{}'));
      await capture(page,width,'today');
      // Build 161 (Today | My Road): Today shows one card. Edit Today goes to My Road, where she lines up to three tasks
      // (Today's plan, kept on this device); the first is the card on Today. Lining up changes nothing in her plan.
      assert.equal(await page.locator('.tc-deck > article').count(),1);
      assert.equal(await page.locator('.tc-dots, .tc-arrow, [data-slide-to]').count(),0);
      assert.deepEqual((await refs()).picks||[],[]);
      const planOf=()=>page.evaluate(()=>JSON.stringify(MMCompanionHost.guide().roadmap.items.map(i=>[i.id,i.done,i.week||''])));
      const planBefore=await planOf();
      await page.locator('.tc-card [data-cx=todayEdit]').first().click();
      await page.locator('.mr-tray').waitFor();
      await page.locator('.hs-window [data-cx=homeWindow][data-id=launch]').click();
      await page.locator('.hs-pillar[data-id=space]').click();
      const adds=page.locator('.mr-chapter .mr-add');
      const first=await adds.nth(0).getAttribute('data-id'), second=await adds.nth(1).getAttribute('data-id');
      await adds.nth(0).click();
      await page.locator('.mr-chapter .mr-add').first().click();
      assert.deepEqual((await refs()).picks,[first,second]);
      assert.equal(await page.locator('.mr-chapter .mr-chip.is-on').count(),2);
      await capture(page,width,'my-road');
      // The arrow moves the second task to Now; a reload keeps her order.
      await page.locator('.mr-slot .mr-up').first().click();
      assert.deepEqual((await refs()).picks,[second,first]);
      await page.reload();
      await nav('today');
      assert.deepEqual((await refs()).picks,[second,first]);
      const card=page.locator('.tc-card[data-state=pick]');
      assert.match(await card.innerText(),/Your pick\s*1 of 2/);
      assert.equal(await card.getAttribute('data-ref'),second);
      assert.match(await page.locator('.tc-next').innerText(),/Next up:/);
      assert.equal(await planOf(),planBefore,'lining up tasks does not change her plan');
      // Build 146: the rent task opens as one "Ask and wait" sheet, on her chosen suite. Answered completes it and
      // the sheet's own line says so (task sheet standard: one true line after she acts, replacing the payoff card).
      await nav('milestone');
      if(await page.locator('.mt-chapter').count())await page.locator('.mt-chapter .cx-back[data-cx=tile]').click();
      await page.locator('[data-cx=tile][data-id=space]').click();
      await page.locator('.cx-list [data-act=week-item][data-v="step:space-included"]').first().click();
      const sheet=page.locator('.task-contract-sheet.is-open');
      await sheet.waitFor();
      assert.equal(await page.locator('.c-layer.is-open').count(),1);
      assert.equal(await sheet.locator('[data-ts=target][aria-pressed=true]').innerText(),'Suite B');
      await sheet.locator('[data-ts=stand][data-value=done]').click();
      assert.ok((await sheet.locator('.ts-feedback span').innerText()).trim());
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().roadmap.items.find(i=>i.id==='step:space-included').done),true);
      await capture(page,width,'task-payoff');
      await sheet.locator('.ts-foot .primary').click();
      await sheet.waitFor({state:'detached'});
      // What the suite provides is recorded once, on the suite record (Build 123, "one home each"); the rent task
      // no longer asks it. Suite B provides the treatment bed, so the $749 bed leaves To open in Money.
      const bedCost=()=>page.evaluate(()=>MMCompanionHost.guide().money.expenses['need:chair']);
      assert.equal((await bedCost()).amount,749);
      await nav('milestone');
      if(await page.locator('.mt-chapter').count())await page.locator('.mt-chapter .cx-back[data-cx=tile]').click();
      await page.locator('[data-cx=tile][data-id=space]').click();
      await page.locator('.sr-card [data-cx=suite][data-id=s2]').click();
      await top().locator('[data-sr=edit]').first().click();
      const form=page.locator('.c-layer.is-open .sr-form form');
      await form.locator('.sr-pick',{hasText:'Treatment bed'}).click();
      await form.locator('button[type=submit]').click();
      await form.waitFor({state:'detached'});
      assert.match(await top().innerText(),/What comes with the room\s*Treatment bed/i);
      assert.equal((await bedCost()).amount,0);
      assert.equal((await bedCost()).fromSpace.label,'Suite B');
      for(let n=0;n<4&&await page.locator('.c-layer.is-open [data-act=close]').count();n++){await page.locator('.c-layer.is-open [data-act=close]').last().click();await page.waitForTimeout(250);}
      await nav('money');
      await page.evaluate(()=>MMConnected.actions.moneyPane('setup'));
      await page.locator('.ml-tabs').waitFor();
      assert.match((await page.locator('.ml-money').textContent()).replace(/\s+/g,' '),/Treatment bed\s*Provided by Suite B\s*\$0/i);
      await nav('milestone');
      if(await page.locator('.mt-chapter').count())await page.locator('.mt-chapter .cx-back[data-cx=tile]').click();
      await page.getByText('Recommended next move',{exact:true}).waitFor();
      await capture(page,width,'my-milestone');
      await page.locator('[data-cx=tile][data-id=space]').click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.recall('home:focus')),'');
      await page.getByRole('button',{name:'Focus here'}).click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.recall('home:focus')),'space');
      await page.reload();
      assert.equal(await page.evaluate(()=>MMConnected.G.suiteRecord(MMConnected.guide(),'s2').provides.find(x=>x.id==='chair').on),true);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(page.errors,[]);
      await page.close();
      const finish=await open(browser,width,f,f.finished());
      await finish.locator('.c-nav [data-v=milestone]').click();
      await finish.getByRole('heading',{name:'Your opening plan is complete'}).waitFor();
      assert.equal(await finish.locator('.le-candles svg').count(),7);
      assert.equal(await finish.locator('.le-finish li').count(),4);
      if(!f.G.markPracticeOpen)assert.equal(await finish.getByRole('button',{name:'Mark my practice open'}).isDisabled(),true);
      assert.equal(await finish.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.deepEqual(finish.errors,[]);
      await capture(finish,width,'finish-line');
      await finish.close();
      console.log(width+'px: Today plan on My Road, order kept on reload, suite payoff, focus and reload passed');
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

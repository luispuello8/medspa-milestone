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
      const refs=()=>page.evaluate(()=>JSON.parse(MMCompanionHost.recall('today:cards')));
      const before=await refs();
      await capture(page,width,'today');
      // Two staged choices save together. Closing discards both and Undo restores both after reload.
      async function editTwo(){
        await page.locator('.tc-card:not([inert]) [data-cx=todaySwap]').click();
        await top().locator('[data-edit-slot="1"]').click();
        await top().locator('[data-edit-filter=space]').click();
        await top().locator('[data-pick*="step:space-included"]').first().click();
        await top().locator('[data-edit-slot="2"]').click();
        assert.equal(await top().locator('[data-edit-filter]').count(),5);
        await top().locator('[data-edit-filter=space]').click();
        assert.equal(await top().locator('[data-pick*="step:space-included"]').first().isDisabled(),true);
        await top().locator('[data-pick]:enabled[aria-pressed=false]').first().click();
        assert.deepEqual(await refs(),before);
      }
      await editTwo();
      await top().getByRole('button',{name:'Close',exact:true}).first().click();
      await page.locator('.le-editor').waitFor({state:'detached'});
      assert.deepEqual(await refs(),before);
      await editTwo();
      await top().locator('[data-save-today]').click();
      await page.locator('.le-editor').waitFor({state:'detached'});
      const both=await refs();
      assert.equal(both.order[0],before.order[0]);
      assert.notEqual(both.order[1],before.order[1]);
      assert.notEqual(both.order[2],before.order[2]);
      await page.reload();
      await nav('today');
      assert.deepEqual(await refs(),both);
      await page.getByRole('button',{name:'Undo',exact:true}).click();
      assert.deepEqual(await refs(),before);
      await page.locator('.tc-card:not([inert]) [data-cx=todaySwap]').click();
      await top().locator('[data-edit-slot="1"]').click();
      await top().locator('[data-edit-filter="space"]').click();
      await capture(page,width,'edit-today');
      await top().locator('[data-pick*="step:space-included"]').first().click();
      assert.deepEqual((await refs()).order,before.order);
      await top().locator('[data-save-today]').click();
      await page.locator('.le-editor').waitFor({state:'detached'});
      const after=await refs();
      assert.equal(after.order[0],before.order[0]);assert.equal(after.order[2],before.order[2]);
      assert.match(after.picks[1],/space-included/);
      await page.locator('.tc-card:not([inert]) [data-slide-to="1"]').click();
      await page.locator('.tc-card:not([inert]) .tc-actions button').first().click();
      const bed=top().locator('[data-rent-suite] input[value=chair]');
      await bed.locator('..').click();
      await top().getByRole('button',{name:'Save & mark complete'}).click();
      assert.match(await top().locator('.le-payoff').innerText(),/Suite B provides.+treatment bed/is);
      assert.match(await top().locator('.le-payoff').innerText(),/\$749 to \$0/);
      await capture(page,width,'task-payoff');
      await top().locator('[data-payoff-money]').click();
      await page.locator('.ml-tabs').waitFor();
      await nav('milestone');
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
      console.log(width+'px: grouped edit, atomic save, stable slots, suite payoff, focus and reload passed');
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

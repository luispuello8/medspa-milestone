const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engines=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {suite}=require('./lib/road.cjs');   // Build 165: Service Safety and My suppliers are parts of My Suite
async function run(){
  const f=await import('../fixtures/connected-lib.mjs');
  const engine=process.env.PW_ENGINE||'chromium';
  const browser=await engines[engine].launch(engine==='chromium'?{channel:process.env.PW_CHANNEL||undefined}:{});
  try{for(const width of [375,1280]){
    const page=await browser.newPage({viewport:{width,height:width===375?664:812},hasTouch:width===375,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const assets=path.resolve(__dirname,'../../public');
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());if(u.host!=='studio.test')return r.abort();
      if(u.pathname==='/build.json')return r.fulfill({json:{}});
      const file=path.join(assets,u.pathname==='/companion'?'companion.html':u.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
    });
    await page.goto('https://studio.test/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    const plan=f.G.setIntent(f.begin(),f.K,'micro','open',f.D);
    const answers=f.A({role:'rn',services:['micro']});
    await page.evaluate(({plan,answers})=>{
      const k='mm-companion-sample-v2';
      localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),guide:plan,answers}));
    },{plan,answers});
    await page.reload();
    const top=()=>page.locator('.c-layer.is-open').last();
    const close=async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(380);};
    // Service Safety and the suppliers list are drawn in the My Suite page, not a sheet.
    const safety=()=>page.locator('#stage [data-suite-pane=safety]');
    await suite(page,'suppliers');
    await page.locator('#stage [data-suite-pane=suppliers]').getByRole('button',{name:'View arrangement'}).click();
    // Builds 148 to 151: the arrangement is a "Keep on file" task sheet (docs/contracts/engine-parts.md, Build 148).
    // Her provider is the record's own note once it is on file, and the monthly cost is the sheet's amount box
    // ("views[..].done.fields: the amount, when the record has a Money line").
    const sheet=page.locator('.task-contract-sheet.is-open');
    await sheet.waitFor();await page.waitForTimeout(520);   // tap-guard.js: a phone's second tap in the same spot within 500 ms is ignored
    const fold=async id=>{const s=sheet.locator('[data-fold="'+id+'"]:not([open]) summary');if(await s.count())await s.click();};
    const box=id=>sheet.locator('[data-field="'+id+'"]');
    const onFile=sheet.locator('[data-ts=stand][data-value=done]');
    if(width===375)await onFile.tap();else await onFile.click();
    await fold('note');await box('note').fill('Suite pickup service');await box('note').press('Tab');
    assert.equal(await onFile.getAttribute('aria-pressed'),'true');
    assert.equal(await box('note').inputValue(),'Suite pickup service');
    assert.equal(await box('amount').count(),1,'the arrangement has a box for its monthly cost (cost:waste)');
    await fold('amount');await box('amount').fill('45');await box('amount').press('Tab');
    assert.match(await sheet.locator('[data-info=amount]').innerText(),/Monthly/);
    assert.equal((await page.evaluate(()=>window.MMCompanionHost.guide().money.expenses['cost:waste'].amount)),45);
    await sheet.locator('.cx-close').click();await sheet.waitFor({state:'detached'});
    if(process.env.SHOTS && width===375){
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.SHOTS,'sharps-arrangement.png')});
    }
    await page.reload();await page.locator('nav [data-v=money]').click();
    await page.locator('[data-cx=moneyPane][data-id=monthly]').click();
    const row=page.locator('.ml-row[data-row="cost:waste"]');
    assert.equal(await row.count(),1);
    if(!await row.isVisible())await row.locator('xpath=ancestor::details[1]').locator(':scope > summary').click();
    assert.match(await row.innerText(),/\$45/,'one bill in Money');
    await row.getByRole('button',{name:'View arrangement'}).click();
    await sheet.waitFor();await page.waitForTimeout(520);   // tap-guard.js: a phone's second tap in the same spot within 500 ms is ignored
    assert.equal(await onFile.getAttribute('aria-pressed'),'true');
    await fold('note');assert.equal(await box('note').inputValue(),'Suite pickup service');
    await fold('amount');assert.equal(await box('amount').inputValue(),'45');
    await sheet.locator('.cx-close').click();await sheet.waitFor({state:'detached'});
    await suite(page,'safety');
    if(process.env.SHOTS && width===375)await page.screenshot({path:path.join(process.env.SHOTS,'safety-overview.png')});
    await safety().getByText('Practice records and notes',{exact:true}).click();
    await safety().getByRole('group',{name:'Safety views'}).getByRole('button',{name:'All',exact:true}).click();
    const expected=await page.evaluate(()=>{
      const c=window.MMCompanionHost.guide().safety.credentials;
      return [...c.general.items,...c.services.items].map(i=>i.id).sort();
    });
    const recordIds=await safety().locator('[data-ss-panel="records"] [data-cx=safetyItem]').evaluateAll(rows=>rows.map(r=>r.dataset.id).sort());
    assert.deepEqual(recordIds,expected);
    await safety().getByText('Full safety guide',{exact:true}).click();
    const guideIds=await safety().locator('[data-safety-section="guide"] [data-cx=safetyItem]').evaluateAll(rows=>rows.map(r=>r.dataset.id));
    assert(guideIds.length>0);
    assert(!guideIds.some(id=>recordIds.includes(id)));
    await safety().getByRole('button',{name:'My notes',exact:true}).click();
    assert.match(await safety().innerText(),/Suite pickup service/);
    await safety().getByRole('region',{name:'Your next safety step'}).getByRole('button',{name:'Open My Menu'}).click();
    await safety().waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.tab),'myMenu','Open My Menu leaves My Suite for My Menu');
    const vision=f.G.setIntent(f.vision(),f.K,'micro','open',f.D);
    const offering=f.G.setOffering(vision,f.K,{name:'Opening visit',service:'micro',kind:'treatment',minutes:45,amount:95,status:'ready'},f.D);
    await page.evaluate(plan=>window.MMCompanionHost.change(()=>plan),f.G.completeMenu(offering,f.K,f.D));
    await suite(page,'safety');
    const focus=()=>safety().getByRole('region',{name:'Your next safety step'});
    const question=await focus().getByRole('heading').textContent();
    await focus().getByRole('button',{name:'Answer this question'}).click();
    await top().getByRole('radio',{name:'I have an answer'}).check();
    await top().locator('textarea').fill('Recorded for opening.');
    if(width===375)await top().getByRole('button',{name:'Save answer'}).tap();
    else await top().getByRole('button',{name:'Save answer'}).click();
    await page.locator('.mq-form').waitFor({state:'detached'});
    assert.notEqual(await focus().getByRole('heading').textContent(),question);
    await page.reload();await suite(page,'safety');
    assert.notEqual(await focus().getByRole('heading').textContent(),question);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
    await page.close();console.log(width+'px: provider, single bill, reload and return from Money passed');
  }}finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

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
    await page.locator('[data-cx=tile][data-id=space]').click();
    const rent='step:space-included';
    const task=id=>page.locator('[data-act=week-item][data-v="'+id+'"]').first().click();
    await task(rent);
    const sheet=page.locator('.rg-sheet');
    assert.match(await sheet.innerText(),/Laundry for client towels/);
    assert.match(await sheet.innerText(),/hydro facial machine/);
    assert.equal(await sheet.locator('.rg-chip').count(),2);
    await sheet.locator('.rq-more > summary').click(); // Sprint 2: the note is in the folded row
    await sheet.locator('textarea').fill('Washer and dryer included in rent.');
    if(shots && width===375) await page.screenshot({path:path.join(shots,'space-room-task.png')});
    await sheet.locator('[data-room-week]').click();
    assert.equal(await sheet.locator('[data-room-week]').getAttribute('aria-pressed'),'true');
    await page.reload(); await nav('today'); await task(rent);
    assert.equal(await sheet.locator('textarea').inputValue(),'Washer and dryer included in rent.');
    await sheet.locator('[data-room-done]').click();
    await nav('milestone'); await page.locator('[data-cx=tile][data-id=space]').click();
    await task('step:space-review');
    assert.match(await sheet.innerText(),/Washer and dryer included in rent/);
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

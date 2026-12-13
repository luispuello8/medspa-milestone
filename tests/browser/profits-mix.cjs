// Build 110 (the founder, December 6: "mixed sliders ... for hydro facial, microneedling etc, then profits"). Each
// treatment in Profits has its own patients-a-week slider; the hero, the mix bar and the total follow; the total slider
// shares a new number out by her mix. The figures are the engine's (G.profits with perTreatment). SHOTS=dir saves pictures.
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
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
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
    plan=f.G.setSupplyCost(f.G.setSupplyCost(plan,f.K,f.SINGLE,18),f.K,f.SERIES,45);
    for(const group of f.guide(plan).money.board.monthly.groups){
      for(const line of group.lines)plan=f.G.setCost(plan,f.K,line.id,{kind:'quote',amount:line.id==='cost:rent'?1200:0},f.D);
    }
    for(const group of f.guide(plan).money.board.setup.groups){
      for(const line of group.lines){
        if(line.status==='missing')plan=f.G.setCost(plan,f.K,line.id,{kind:'quote',amount:line.id==='cost:business-registration'?250:0},f.D);
      }
    }
    // Build 124: the app builds her opening inventory when it saves, and its rows (her products, the speaker) join To open.
    // Price them too, through the inventory's own write, so her opening costs are complete and payback can be estimated.
    plan=f.G.syncOpeningInventory(f.input(plan));
    for(const item of f.G.selectInventorySummary(f.guide(plan)).unpriced)plan=f.G.updateOpeningInventory(f.input(plan),item.id,{confirmedPrice:0});
    await page.evaluate(({plan, answers}) => { const key = 'mm-companion-sample-v2', s = JSON.parse(localStorage.getItem(key)); Object.assign(s, {guide: plan, answers}); localStorage.setItem(key, JSON.stringify(s)); }, {plan, answers: f.A()});
    await page.reload();
    await page.locator('nav [data-v=myMenu]').click();
    const slip=page.getByRole('region',{name:'Opening cost payback estimate'});
    const results=[];
    for(const pace of [3,8,5]){
      const button=slip.getByRole('button',{name:pace+'/wk'});
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      const result=await slip.getByRole('status').innerText();
      assert.match(result,/toward bills per visit/);
      if(pace>=5)assert.match(result,/visits to recover opening costs/);
      results.push(result);
    }
    assert.equal(new Set(results).size,3);
    if(width===375){
      const bounds=await slip.boundingBox();
      assert(bounds.y>=0 && bounds.y+bounds.height<812);
    }
    if(shots && width===375){
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:path.join(shots,'menu-payback.png')});
    }
    await slip.getByRole('button',{name:'See my monthly profit'}).click();
    // Build 174: My Profits opens on a typical week at the pace she picked last on the slip (5 a week); it was the month.
    assert.equal(await page.locator('[data-cx=profitPeriod][data-id=week]').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('#pc-heading').innerText(),/· 5 visits/);
    const moneyViews=page.getByRole('group',{name:'Money views'});
    for(const view of ['Monthly','Profits','To open','Profits']){
      const tab=moneyViews.getByRole('button',{name:view,exact:true});
      await tab.click();assert.equal(await tab.getAttribute('aria-pressed'),'true');
    }
    // Drag a visible slider in each period before opening any treatment details.
    for(const period of ['day','week','month']){
      await page.locator('[data-cx=profitPeriod][data-id="'+period+'"]').click();
      const row=page.locator('.pc-treatment').first(),slider=row.getByRole('slider');
      // Build 247: the month's outcome comes first (the approved direction), so the first slider can start below the fold.
      await slider.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      const bounds=await slider.boundingBox(),before=await slider.inputValue(),nav=await page.locator('.c-nav').boundingBox();
      assert(bounds && bounds.width>75 && bounds.y+bounds.height<nav.y);
      await page.mouse.move(bounds.x+8,bounds.y+bounds.height/2);
      await page.mouse.down();
      await page.mouse.move(bounds.x+bounds.width*0.6,bounds.y+bounds.height/2,{steps:7});
      await page.mouse.up();
      assert.notEqual(await slider.inputValue(),before);
      assert.equal(await row.locator('output').innerText(),await slider.inputValue());
    }
    await page.locator('[data-plan-month]').fill('2027-03');
    await page.getByText('Edit working days',{exact:true}).click();
    for(const day of [1,3,5]){
      await page.locator('[data-workday="'+day+'"]').uncheck();
      if(day!==5)await page.getByText('Edit working days',{exact:true}).click();
    }
    await page.locator('[data-id=day][data-cx=profitPeriod]').click();
    const rows=page.locator('.pc-treatment');
    for(const [i,n] of [[0,2],[1,1]]){
      const row=rows.nth(i);
      const slider=row.getByRole('slider');assert(await slider.isVisible());await slider.fill(String(n));
    }
    const headline=page.locator('#pf-month-result strong');
    const summary=await headline.innerText();
    assert.match(summary,/1,266/);
    const shot=async period=>{
      if(!shots||width!==375)return;
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:path.join(shots,'profits-'+period+'.png')});
    };
    assert.match(await page.locator('#pc-recap').innerText(),/9 working days in March · 27 visits/);
    await shot('day');
    for(const [period,label] of [['week','4 / week'],['month','18 visits']]){
      await page.locator('[data-cx=profitPeriod][data-id="'+period+'"]').click();
      for(const row of await rows.all()){
        const slider=row.getByRole('slider');
        assert(await slider.isVisible());
        const original=await slider.inputValue();
        await slider.focus();await slider.press('ArrowRight');
        assert.equal(await row.locator('output').innerText(),String(Number(original)+1));
        await slider.press('ArrowLeft');
      }
      assert.equal(await rows.first().locator('[data-count-label]').innerText(),label);
      assert.equal(await headline.innerText(),summary);
      await shot(period);
    }
    assert.match(await page.locator('.pc-forecast').innerText(),/3,195/);

    await page.getByRole('slider',{name:'Signature facial visits per month'}).fill('19');
    assert.match(await page.locator('.pc-forecast').innerText(),/28 visits/);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try {
    for (const width of [320, 375, 1280]) { await check(browser, width, f); console.log(width + 'px: calendar periods and treatment counts passed.'); }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

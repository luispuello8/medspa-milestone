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
    const plan = f.G.setSupplyCost(f.menu(f.vision(), {single: 95}), f.K, f.SERIES, 20);
    await page.evaluate(({plan, answers}) => { const key = 'mm-companion-sample-v2', s = JSON.parse(localStorage.getItem(key)); Object.assign(s, {guide: plan, answers}); localStorage.setItem(key, JSON.stringify(s)); }, {plan, answers: f.A()});
    await page.reload();
    await page.locator('nav [data-v=myMenu]').click();
    await page.getByRole('button', {name: 'Build my menu', exact: true}).click();
    await page.locator('nav [data-v=money]').click();
    await page.locator('.ml-tabs [data-id=profits]').click();
    await page.locator('[data-plan-month]').fill('2027-03');
    await page.getByText('Edit working days',{exact:true}).click();
    for(const day of [1,3,5]){
      await page.locator('[data-workday="'+day+'"]').uncheck();
      if(day!==5)await page.getByText('Edit working days',{exact:true}).click();
    }
    await page.locator('[data-id=day][data-cx=profitPeriod]').click();
    await page.getByRole('slider',{name:'Classic Facial visits per working day'}).fill('2');
    await page.locator('.pf-card summary').nth(1).click();
    await page.getByRole('slider',{name:'Glow Series visits per working day'}).fill('1');
    const headline=page.locator('#pf-month-result');
    assert.match(await headline.innerText(),/27 planned visits · 9 working days/);
    const summary=await headline.locator('strong').innerText();
    for(const [period,n] of [['week','4'],['month','18']]){
      await page.locator('[data-cx=profitPeriod][data-id="'+period+'"]').click();
      assert.equal(await page.getByRole('slider',{name:'Classic Facial visits per '+period}).inputValue(),n);
      assert.equal(await headline.locator('strong').innerText(),summary);
    }
    await page.getByRole('slider',{name:'Classic Facial visits per month'}).fill('19');
    assert.match(await headline.innerText(),/28 planned visits/);
    if(shots&&width===375)await page.screenshot({path:path.join(shots,'monthly-profits-375.png')});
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

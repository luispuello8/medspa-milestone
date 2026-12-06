// A treatment awaiting a supply figure still earns its price and takes its booked time.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

(async () => {
  const { G, K, D, A, SINGLE, SERIES, vision, lockedMenu } = await import('../fixtures/connected-lib.mjs');
  const answers = A({role:'np', services:['skin', 'micro']});
  let plan = G.setIntent(vision(), K, 'micro', 'open', D);
  plan = G.setOffering(plan, K, {name:'Facial', service:'skin', kind:'treatment', visit:'trt:hydrating', uses:[], minutes:60, amount:95, status:'ready'}, D);
  plan = G.setOffering(plan, K, {name:'Needling', service:'micro', kind:'treatment', uses:[], minutes:30, amount:200, status:'ready'}, D);
  plan = G.setSupplyCost(lockedMenu(plan), K, SINGLE, 18);
  plan = G.setCost(plan, K, 'cost:insurance', {amount:119, kind:'quote'}, D);
  const publicDir = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const width of [375, 1280]) {
      const page = await browser.newPage({viewport:{width, height:812}, hasTouch:width === 375});
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== 'https://studio.test') return route.abort();
        const file = path.join(publicDir, url.pathname === '/companion' ? 'companion.html' : url.pathname);
        return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path:file}) : route.fulfill({status:404});
      });
      await page.addInitScript(snapshot => {
        const key = 'mm-launch-preview-v2';
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(snapshot));
      }, {v:1, phase:'workspace', answers, work:{guide:plan}});
      await page.goto('https://studio.test/companion');

      const navMoney = () => page.locator('nav [data-v=money]').click();
      const tab = id => page.locator('.ml-tabs [data-id="' + id + '"]').click();
      const hero = page.locator('#pf-hero');
      const form = id => page.locator('form.ml-inline[data-id="' + id + '"]');
      async function openInsurance() {
        const row = page.locator('.ml-row[data-row="cost:insurance"]');
        const group = page.locator('details.ml-group').filter({has:row});
        if (!await group.evaluate(el => el.open)) await group.locator('summary').first().click();
        await row.locator('.ml-edit').click();
      }

      await navMoney();
      await tab('profits');
      const slider = page.getByRole('slider', {name:/Weekly patients/});
      await slider.press('Home');
      for (let i = 0; i < 6; i++) await slider.press('ArrowRight');
      assert.match(await hero.innerText(), /\$3,835\/mo estimated revenue/);
      assert.match(await hero.innerText(), /Supply cost needed for Needling/);
      assert.match(await page.locator('#pf-week').innerText(), /4.5 hrs\/wk/);
      assert.doesNotMatch(await page.locator('#pf-week').innerText(), /est\. profit/);

      await form(SERIES).getByRole('spinbutton').fill('20');
      await form(SERIES).getByRole('button', {name:'Save'}).click();
      assert.match(await page.locator('[data-leaves-for="' + SERIES + '"]').innerText(), /\$180\/visit/);
      assert.match(await hero.innerText(), /Break-even: \d+ patients? \/ wk/);
      assert.match(await page.locator('#pf-week').innerText(), /4.5 hrs\/wk.*est\. profit/);

      await tab('monthly');
      await openInsurance();
      const annual = form('cost:insurance');
      assert.equal(await annual.getByRole('spinbutton').inputValue(), '119');
      await annual.getByRole('button', {name:'Save'}).click();
      await page.reload();
      await navMoney();
      await tab('monthly');
      await openInsurance();
      assert.equal(await annual.getByRole('spinbutton').inputValue(), '119');
      await tab('profits');
      assert.match(await page.locator('[data-leaves-for="' + SERIES + '"]').innerText(), /\$180\/visit/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width + ' px passed: complete mix, inline save, annual edit, reload');
    }
  } finally {
    await browser.close();
  }
})().catch(err => {console.error(err); process.exitCode = 1;});

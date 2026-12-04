const assert = require('node:assert/strict');
const { existsSync, statSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const root = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [320, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.setFixedTime(new Date(f.D + 'T18:00:00Z'));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'studio.test') return route.abort();
        if (url.pathname === '/build.json') return route.fulfill({ json: {} });
        const file = path.join(root, url.pathname === '/companion' ? 'companion.html' : url.pathname);
        return existsSync(file) && statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
      });
      await page.goto('https://studio.test/companion?sample=1');
      await page.locator('nav [data-v=services]').click();
      await page.getByText(/Next you’ll pick products or equipment/).waitFor();
      const seed = async (progress) => {
        await page.evaluate(({progress, answers}) => {
          const key = 'mm-companion-sample-v2', state = JSON.parse(localStorage.getItem(key));
          Object.assign(state, {guide: progress, answers}); localStorage.setItem(key, JSON.stringify(state));
        }, {progress, answers: f.A()});
        await page.reload();
      };
      await seed(f.vision());
      await page.locator('nav [data-v=services]').click();
      if (!await page.locator('[data-v-action=finish-service-vision]').count()) await page.getByRole('button', {name:'Build My Vision', exact:true}).click();
      await page.locator('[data-v-action=finish-service-vision]').last().click();
      await page.getByRole('button', {name:'Continue to My Menu'}).click();
      await page.getByRole('button', {name: 'Price my first treatment'}).click();
      await page.locator('.c-layer.is-open').last().waitFor();
      let plan = f.G.setSupplyCost(f.menu(), f.K, f.SINGLE, 20);
      await seed(plan);
      await page.getByRole('button', { name: 'Guide to your plan' }).click();
      await page.getByRole('heading', { name: 'How to use your plan' }).waitFor();
      await page.locator('.c-layer.is-open').last().getByRole('button', { name: 'Close' }).click();
      await page.locator('nav [data-v=myMenu]').click();
      await page.getByRole('button', { name: 'Build my menu', exact: true }).click();
      await page.getByRole('button', { name: 'View my numbers in Money' }).click();
      assert.equal(await page.locator('.ml-tabs [aria-pressed=true]').innerText(), 'My Menu');
      assert.match(await page.locator('.om-projection').innerText(), /Classic Facial/);
      assert.match(await page.locator('.om-projection').innerText(), /\$60/);
      await page.getByRole('button', { name: /Open My Practice/ }).click();
      const card = page.locator('.p-practice .lp-bridge');
      const step = await card.locator('[data-cx=startLaunchWeek]').getAttribute('data-id');
      const title = await card.locator('h2').innerText();
      await card.getByRole('button', { name: 'Add to this week & see it on Today' }).click();
      await page.locator('.th-plan').waitFor();
      assert.equal(await page.locator('.th-row .th-item').first().getAttribute('data-v'), step);
      assert.match(await page.locator('.th-plan').innerText(), new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      await page.reload();
      assert.equal(await page.locator('.th-row .th-item').count(), 1);
      await page.getByRole('button', { name: 'Guide to your plan' }).click();
      await page.getByRole('button', { name: 'Open My Practice', exact: true }).click();
      assert.equal(await card.locator('h2').innerText(), title);
      assert.equal(await card.locator('[data-cx=startLaunchWeek]').count(), 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width + 'px: menu price and supplies, first practice step, Today and reload passed.');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
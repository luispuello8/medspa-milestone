const assert = require('node:assert/strict');
const { existsSync, statSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
// Live mode uses an isolated sample plan on the deployed staging site.
const liveStaging = process.env.MM_TEST_STAGING === '1';
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const root = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
  try {
    for (const width of [320, 375, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 812 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(liveStaging ? 15000 : 6000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.setFixedTime(new Date(f.D + 'T18:00:00Z'));
      if (!liveStaging) await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'studio.test') return route.abort();
        if (url.pathname === '/build.json') return route.fulfill({ json: {} });
        const file = path.join(root, url.pathname === '/companion' ? 'companion.html' : url.pathname);
        return existsSync(file) && statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
      });
      await page.goto(liveStaging ? 'https://test.medspamilestone.com/companion?sample=1' : 'https://studio.test/companion?sample=1');
      await page.locator('nav [data-v=services]').click();
      const cards=page.locator('.mmv-opening-choices .mmv-status-card');
      await cards.first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const heights=await cards.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
      assert.equal(heights.length,6);
      assert.ok(Math.min(...heights)>0 && Math.max(...heights)-Math.min(...heights)<1,JSON.stringify(heights));
      assert.ok(await cards.evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth)));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual(errors,[]);
      console.log(width,heights);
      await page.close();
    }
  } finally {await browser.close();}
})();

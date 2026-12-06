const assert = require('node:assert/strict');
const openMoneyFolds = require('./money-folds-open.cjs');
const { existsSync, statSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

// A main action has to be readable wherever it is drawn: a filled button, never white words on the page behind it.
// (Build 89 drew these three with no background outside the connected pages; fixed in Build 90.)
const filled = async (button, name) => {
  const seen = await button.evaluate(b => { const s = getComputedStyle(b); return { background: s.backgroundColor, words: s.color }; });
  assert.notEqual(seen.background, 'rgba(0, 0, 0, 0)', name + ': the button has no background');
  assert.notEqual(seen.background, seen.words, name + ': the words are the colour of the button');
};

// Live mode uses an isolated sample plan on the deployed staging site.
const liveStaging = process.env.MM_TEST_STAGING === '1';
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const root = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [320, 375, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 812 }, reducedMotion: 'reduce' });
      await openMoneyFolds(page);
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
      await page.getByRole('button', { name: 'Guide to your plan' }).click();
      await page.getByRole('heading', { name: 'How to use your plan' }).waitFor();
      await page.locator('.c-layer.is-open').last().getByRole('button', { name: 'Close' }).click();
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
      await page.locator('[data-v-action=adjust-service]').click();
      await page.getByRole('button',{name:/Products & equipment/}).click();
      await page.locator('[data-v-action=facial-brand][data-v-id="brand:face-reality"]').click();
      const product=page.locator('[data-v-action=offer-detail]').first();
      await page.locator('#mm-hint-details').waitFor();
      const beforePicks=await page.evaluate(()=>MMCompanionHost.guide().vision.collection);
      await product.click();
      await page.locator('.fd-detail').waitFor();
      assert.deepEqual(await page.evaluate(()=>MMCompanionHost.guide().vision.collection),beforePicks);
      await page.getByRole('button',{name:'Back to products'}).click();
      assert.equal(await page.locator('#mm-hint-details').count(),0);
      await page.locator('.mmv-vision-pill').click();
      if (!await page.locator('[data-v-action=finish-service-vision]').count()) await page.getByRole('button', {name:'Build My Vision', exact:true}).click();
      await page.locator('[data-v-action=finish-service-vision]').last().click();
      const count=await page.evaluate(()=>MMCompanionHost.guide().homeJourney.lit);
      assert.equal(await page.locator('.mmc-road-count').innerText(),count+' of 7 candles lit');
      await page.getByRole('button', {name:'Continue to My Menu'}).click();
      await filled(page.getByRole('button', {name: 'Price my first treatment'}), 'Price my first treatment');
      await page.getByRole('button', {name: 'Price my first treatment'}).click();
      await page.locator('.c-layer.is-open').last().waitFor();
      const drawer=page.locator('.md-form');
      await drawer.locator('#mm-hint-first-treatment').waitFor();
      await drawer.getByRole('button',{name:/Dismiss tip/}).click();
      assert.equal(await drawer.locator('.mm-control-hint').count(),0);
      assert(await drawer.locator('button[type=submit]').evaluate(button=>button===document.activeElement));
      await drawer.locator('[data-visit="trt:signature"]').click();
      await drawer.locator('[name=name]').fill('Signature Facial');
      await drawer.locator('[name=amount]').fill('95');
      await drawer.locator('[name=minutes]').fill('60');
      await drawer.getByRole('button', {name:'Add 1 to menu'}).click();
      await drawer.waitFor({state:'detached'});
      await page.locator('nav [data-v=myMenu]').click();
      await page.getByRole('button', { name: 'Build my menu', exact: true }).click();
      const seal=page.locator('[data-v-action=menu-unlock]');
      await page.locator('#mm-hint-menu-unlock').waitFor();
      assert.equal(await seal.getAttribute('aria-describedby'),'mm-hint-menu-unlock');
      await seal.click();
      await page.getByRole('button', { name: 'Build my menu', exact: true }).click();
      await seal.waitFor();
      assert.equal(await page.locator('#mm-hint-menu-unlock').count(),0);
      await filled(page.getByRole('button', { name: 'View my numbers in Money' }), 'View my numbers in Money');
      await page.getByRole('button', { name: 'View my numbers in Money' }).click();
      // Build 96: "View my numbers" opens Profits, the sandbox built from her menu.
      assert.equal(await page.locator('.ml-tabs [aria-pressed=true]').innerText(), 'Profits');
      const pfCard=page.locator(".pf-card").first();
      assert.match(await pfCard.innerText(), /Signature Facial/);
      assert.match(await pfCard.innerText(), /Leaves \$85\/visit est\./, 'the sourced skincare estimate until she gives her own');
      assert.equal(await page.locator('.pf-card').count(), 1);
      assert(await page.locator('#pf-hero h2').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
      // No founder costs yet. Save the full supply cost without leaving the treatment.
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().money.review.canReview),false);
      const supply=pfCard.locator('form.ml-inline[data-kind=supply]');
      await supply.getByRole('spinbutton').fill('18');
      await supply.getByRole('button',{name:'Save'}).click();
      assert.equal(await page.locator('.ml-tabs [aria-pressed=true]').innerText(), 'Profits');
      assert.match(await page.locator('.c-toast[role=status]').innerText(), /Each \$95 facial leaves \$77 toward your fixed costs/);
      assert.match(await page.locator('.pf-card').first().innerText(), /Leaves \$77\/visit/);
      assert(await page.locator('.lp-link').evaluate(el=>Boolean(document.querySelector('.cx-review').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
      await page.getByRole('button',{name:'Mark numbers reviewed'}).click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().candles[2].state),'lit');
      await page.locator('nav [data-v=today]').click();
      assert.match(await page.locator('.road-intro').innerText(), /3 of 7/);
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'), /Business.*Start/i);
      await page.locator('nav [data-v=money]').click();
      await page.locator('.ml-tabs [data-id=profits]').click();
      await page.getByRole('button', { name: /Open My Milestone/ }).click();
      assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'milestone');
      await page.getByRole('heading',{name:'My Milestone',exact:true}).waitFor();
      const card = page.locator('.cx-page .lp-bridge');
      const step = await card.locator('[data-cx=startLaunchWeek]').getAttribute('data-id');
      const title = await card.locator('h2').innerText();
      await filled(card.getByRole('button', { name: 'Add to this week & see it on Today' }), 'Add to this week & see it on Today');
      await card.getByRole('button', { name: 'Add to this week & see it on Today' }).click();
      await page.locator('.th-plan').waitFor();
      assert.equal(await page.locator('.th-row .th-item').first().getAttribute('data-v'), step);
      assert.match(await page.locator('.th-plan').innerText(), new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      await page.reload();
      assert.equal(await page.locator('.th-row .th-item').count(), 1);
      const learned=await page.evaluate(()=>MMCompanionHost.recall('setup:hints').split(' '));
      for(const cue of ['details','first-treatment','menu-unlock'])assert(learned.includes(cue));
      await page.getByRole('button', { name: 'Guide to your plan' }).click();
      await page.getByRole('button', { name: 'Open My Milestone', exact: true }).click();
      assert.equal(await card.locator('h2').innerText(), title);
      assert.equal(await card.locator('[data-cx=startLaunchWeek]').count(), 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width + 'px: menu price and supplies, first practice step, Today and reload passed.');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
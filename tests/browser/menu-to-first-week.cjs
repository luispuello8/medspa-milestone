const assert = require('node:assert/strict');
const openMoneyFolds = require('./money-folds-open.cjs');
const { existsSync, statSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

// A main action has to be readable wherever it is drawn: a filled button, never white words on the page behind it.
// (Build 89 drew these three with no background outside the connected pages; fixed in Build 90.)
const shots = process.env.SHOTS || '';
const shot = async (page, width, name) => { if (shots && width === 375) await page.screenshot({path: path.join(shots, 'path-' + name + '.png')}); };
const filled = async (button, name) => {
  const seen = await button.evaluate(b => { const s = getComputedStyle(b); return { background: s.backgroundColor, words: s.color }; });
  assert.notEqual(seen.background, 'rgba(0, 0, 0, 0)', name + ': the button has no background');
  assert.notEqual(seen.background, seen.words, name + ': the words are the colour of the button');
};

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const root = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
  try {
    for (const width of [320, 375, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 812 }, reducedMotion: 'reduce' });
      await openMoneyFolds(page);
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
      // Build 107: the ceremony shows her picks and the Vision, My Menu, Profits chain, then opens Add a service.
      assert.match(await page.locator('.mmc-picks').innerText(), /picks? saved/);
      assert.deepEqual(await page.locator('.mmc-chain li strong').allInnerTexts(), ['Vision','My Menu','Profits']);
      await filled(page.getByRole('button', {name: 'Price my first treatment →'}), 'Price my first treatment →');
      await page.getByRole('button', {name: 'Price my first treatment →'}).scrollIntoViewIfNeeded();
      await shot(page, width, '1-ceremony-buttons');
      await page.getByRole('button', {name: 'Price my first treatment →'}).click();
      await page.locator('.c-layer.is-open .md-add').waitFor();
      assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'myMenu');
      await shot(page, width, '2-add-a-service');
      const drawer=page.locator('.md-form');
      await drawer.locator('#mm-hint-first-treatment').waitFor();
      await drawer.getByRole('button',{name:/Dismiss tip/}).click();
      assert.equal(await drawer.locator('.mm-control-hint').count(),0);
      assert(await drawer.locator('button[type=submit]').evaluate(button=>button===document.activeElement));
      let plan = f.G.setSupplyCost(f.menu(f.vision(), {single:95}), f.K, f.SERIES, 20);
      await seed(plan);
      await page.getByRole('button', { name: 'Guide to your plan' }).click();
      await page.getByRole('heading', { name: 'How to use your plan' }).waitFor();
      await page.locator('.c-layer.is-open').last().getByRole('button', { name: 'Close' }).click();
      await page.locator('nav [data-v=myMenu]').click();
      await page.getByRole('button', { name: 'Build my menu', exact: true }).click();
      const seal=page.locator('[data-v-action=menu-unlock]');
      await page.locator('#mm-hint-menu-unlock').waitFor();
      assert.equal(await seal.getAttribute('aria-describedby'),'mm-hint-menu-unlock');
      await seal.click();
      await page.getByRole('button', { name: 'Build my menu', exact: true }).click();
      await seal.waitFor();
      assert.equal(await page.locator('#mm-hint-menu-unlock').count(),0);
      await filled(page.getByRole('button', { name: 'See my monthly profit →' }), 'See my monthly profit →');
      await page.getByRole('button', { name: 'See my monthly profit →' }).scrollIntoViewIfNeeded();
      await shot(page, width, '3-menu-ready');
      await page.getByRole('button', { name: 'See my monthly profit →' }).click();
      // Build 96: "View my numbers" opens Profits, the sandbox built from her menu.
      assert.equal(await page.locator('.ml-tabs [aria-pressed=true]').innerText(), 'Profits');
      const pfCard=page.locator(".pf-card").first();
      assert.match(await pfCard.innerText(), /Classic Facial/);
      assert.match(await pfCard.innerText(), /Leaves \$85\/visit est\./, 'the sourced skincare estimate until she gives her own');
      assert.match(await page.locator('.pf-card').nth(1).innerText(), /Leaves \$70\/visit/);
      assert(await page.locator('#pf-hero h2').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
      // Her consumables are a row in Monthly; Profits follows.
      await page.locator('.ml-tabs [data-id=monthly]').click();
      const row=page.locator('.ml-row',{hasText:'Classic Facial consumables'});
      await row.locator('.ml-edit').click();
      const supply=page.locator('form.ml-inline[data-kind=supply]').first();
      await supply.locator('input').fill('18');
      await supply.getByRole('button',{name:'Save'}).click();
      assert.match(await page.locator('.ml-row',{hasText:'Classic Facial consumables'}).innerText(), /\$18\/visit/);
      await page.locator('.ml-tabs [data-id=profits]').click();
      assert.match(await page.locator('.pf-card').first().innerText(), /Leaves \$77\/visit/);
      assert(await page.locator('.pf-today').evaluate(el=>Boolean(document.querySelector('.cx-review').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
      await page.getByRole('button',{name:'Mark numbers reviewed'}).click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().candles[2].state),'lit');
      // A price edit not yet saved hides the bridge; Synced with My Menu brings it back.
      const price=page.locator('.pf-card input[data-pf=amount]').first();
      const was=await price.inputValue();
      await price.fill(String(Number(was)+5));
      assert(await page.locator('.pf-today').isHidden());
      await price.fill(was);
      assert.equal(await page.locator('#pf-save').innerText(),'Synced with My Menu ✓');
      await filled(page.getByRole('button', { name: 'Start Step 1 on Today →' }), 'Start Step 1 on Today →');
      // Build 107 first drew these words in the button's own colour; the words are light on the filled button.
      assert.equal(await page.getByRole('button', { name: 'Start Step 1 on Today →' }).evaluate(b => getComputedStyle(b).color), 'rgb(255, 250, 243)');
      await page.getByRole('button', { name: 'Start Step 1 on Today →' }).scrollIntoViewIfNeeded();
      await shot(page, width, '4-profits-bridge');
      await page.getByRole('button', { name: 'Start Step 1 on Today →' }).click();
      assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'today');
      await page.locator('.hs-pillar[data-id=business][aria-current=step]').waitFor();
      await shot(page, width, '5-today-business');
      await page.locator('nav [data-v=milestone]').click();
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
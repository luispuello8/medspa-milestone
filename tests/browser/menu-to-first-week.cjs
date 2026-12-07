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

// Live mode uses an isolated sample plan on the deployed staging site.
const liveStaging = process.env.MM_TEST_STAGING === '1';
(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const root = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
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
      await page.locator('nav [data-v=services]').click();
      await page.getByText(/Next you’ll pick products or equipment/).waitFor();
      await page.locator('[data-v-action=status-add][data-v-id=skin]').click();
      await page.locator('[data-v-action=service][data-v-id=skin]').click();
      await page.locator('[data-v-action=facial-path][data-v-id="hands-on"]').click();
      await page.locator('[data-v-action=facial-brand][data-v-id="brand:face-reality"]').click();
      const product=page.locator('[data-v-action=offer-detail]').first();
      await page.locator('#mm-hint-details').waitFor();
      const beforePicks=await page.evaluate(()=>MMCompanionHost.guide().vision.collection);
      await product.click();
      await page.locator('.fd-detail').waitFor();
      assert.deepEqual(await page.evaluate(()=>MMCompanionHost.guide().vision.collection),beforePicks);
      await page.getByRole('button',{name:'Back to products'}).click();
      assert.equal(await page.locator('#mm-hint-details').count(),0);
      await page.locator('[data-v-action=facial-item][data-v-id="prod:face-reality-ultra-gentle-cleanser"]').click();
      await page.getByRole('button',{name:/^Build my vision/i}).click();
      await page.locator('[data-v-action=finish-service-vision]').last().click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().homeJourney.lit),1);
      await shot(page,width,'1-ceremony-buttons');
      await page.getByRole('button', {name:'Price my first treatment →'}).click();
      await page.locator('.c-layer.is-open').last().waitFor();
      await shot(page,width,'2-add-a-service');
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
      const seal=page.locator('[data-v-action=menu-unlock]');
      await page.locator('#mm-hint-menu-unlock').waitFor();
      assert.equal(await seal.getAttribute('aria-describedby'),'mm-hint-menu-unlock');
      await seal.click();
      await page.getByRole('button', { name: 'Build my menu', exact: true }).click();
      await seal.waitFor();
      assert.equal(await page.locator('#mm-hint-menu-unlock').count(),0);
      await filled(page.getByRole('button', { name: 'See my monthly profit →' }), 'See my monthly profit →');
      await shot(page,width,'3-menu-ready');
      await page.getByRole('button', { name: 'See my monthly profit →' }).click();
      // Build 96: "View my numbers" opens Profits, the sandbox built from her menu.
      await page.locator('.ml-money .pc-plan').waitFor();
      const pfCard=page.locator(".pf-card").first();
      assert.match(await pfCard.innerText(), /Signature Facial/);
      assert.match(await pfCard.innerText(), /\$85 per visit est\./, 'the sourced skincare estimate until she gives her own');
      assert.equal(await page.locator('.pf-card').count(), 1);
      assert(await page.locator('#pf-month-result strong').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
      // No founder costs yet. Save the full supply cost without leaving the treatment.
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().money.review.canReview),false);
      if (!liveStaging && width===320) {
        const onward=page.getByRole('button',{name:'Start Step 1 on Today →'}),id=await onward.getAttribute('data-id');
        await onward.click();await page.locator('.hs-pillar[data-id=business][aria-current=step]').waitFor();
        assert.equal(await page.evaluate(()=>MMCompanionHost.guide().homeJourney.lit),2);
        await page.locator('nav [data-v=milestone]').click();await page.locator('[data-cx=tile][data-id=business]').click();
        await page.locator('[data-cx=week][data-id="'+id+'"]').click();
        await page.locator('nav [data-v=money]').click();
      }
      const openCard=async card=>{if(!await card.evaluate(d=>d.open))await card.locator(':scope > summary').click();const ed=card.locator('details.pc-edit');if(!await ed.evaluate(d=>d.open))await ed.locator(':scope > summary').click();};
      await openCard(pfCard);
      const supply=pfCard.locator('form.ml-inline[data-kind=supply]');
      await supply.getByRole('spinbutton').fill('18');
      await supply.getByRole('button',{name:'Save'}).click();
      await page.locator('.ml-money .pc-plan').waitFor();
      assert.match(await page.locator('.c-toast[role=status]').innerText(), /Each \$95 facial leaves \$77 toward your fixed costs/);
      assert.match(await page.locator('.pf-card').first().innerText(), /\$77 per visit/);
      assert(await page.locator('.lp-link').evaluate(el=>Boolean(document.querySelector('.cx-review').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
      const bridge=page.getByRole('button',{name:'Start Step 1 on Today →'});
      await filled(bridge,'Start Step 1 on Today');
      assert.equal(await bridge.evaluate(b=>getComputedStyle(b).color),'rgb(255, 250, 243)');
      if(shots){await bridge.scrollIntoViewIfNeeded();await shot(page,width,'4-profits-bridge');}
      await page.getByRole('button',{name:'Mark numbers reviewed'}).click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().candles[2].state),'lit');
      await page.locator('nav [data-v=today]').click();
      await shot(page,width,'5-today-business');
      assert.match(await page.locator('.road-intro').innerText(), /3 of 7/);
      assert.match(await page.locator('.hs-pillar.is-current').getAttribute('aria-label'), /Business.*Start/i);
      // Build 114 (PR 75): My Milestone has no separate "Recommended launch step" card; each row has its own "+ This week".
      await page.locator('nav [data-v=money]').click();
      if (!await page.locator('.ml-money .pc-plan').count()) await page.locator('.ml-tabs [data-id=profits]').click();
      await page.getByRole('button', { name: /Open My Milestone/ }).click();
      assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'milestone');
      await page.getByRole('heading',{name:'My Milestone',exact:true}).waitFor();
      const next = await page.evaluate(() => { const g = MMCompanionHost.guide(), s = g.desk.suggested; const i = s && g.roadmap.items.find(x => x.id === s.id); return i ? { id: i.id, title: i.title, tile: i.tile } : null; });
      assert.ok(next, 'the engine recommends a first step');
      const step = next.id, title = next.title;
      let pill = page.locator('[data-cx=week][data-id="' + step + '"]');
      if (!await pill.isVisible()) { await page.locator('[data-cx=tile][data-id="' + next.tile + '"]').click(); pill = page.locator('[data-cx=week][data-id="' + step + '"]'); }
      await pill.click();
      assert.equal(await pill.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.evaluate(id => MMCompanionHost.guide().roadmap.items.find(i => i.id === id).done, step), false, 'scheduling is not completing');
      await page.locator('nav [data-v=today]').click();
      await page.locator('.th-plan').waitFor();
      assert.equal(await page.locator('.th-row .th-item').first().getAttribute('data-v'), step);
      assert.ok((await page.locator('.th-plan').innerText()).includes(title), 'Today names the step');
      await page.reload();
      assert.equal(await page.locator('.th-row .th-item').count(), 1);
      const learned=await page.evaluate(()=>MMCompanionHost.recall('setup:hints').split(' '));
      for(const cue of ['details','first-treatment','menu-unlock'])assert(learned.includes(cue));
      await page.locator('nav [data-v=milestone]').click();
      if (!await page.locator('[data-cx=week][data-id="' + step + '"]').isVisible()) await page.locator('[data-cx=tile][data-id="' + next.tile + '"]').click();
      assert.equal(await page.locator('[data-cx=week][data-id="' + step + '"]').getAttribute('aria-pressed'), 'true', 'My Milestone shows it on this week after reload');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width + 'px: menu price and supplies, first practice step, Today and reload passed.');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
const assert = require('node:assert/strict');
const openMoneyFolds = require('./money-folds-open.cjs');
const { existsSync, statSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const R = require('./lib/road.cjs');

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
      // Build 166: one treatment at a time; the button says exactly what it adds.
      await drawer.getByRole('button', {name:'Add Signature Facial · $95 · 60m ✓'}).click();
      await drawer.waitFor({state:'detached'});
      // Build 154: nothing locks; the priced facial counts as soon as it is added.
      assert.equal(await page.locator('[data-v-action=menu-unlock],[data-v-action=menu-done],.vf-ember,#mm-hint-menu-unlock').count(),0,'no lock or seal');
      await page.getByRole('button', {name:'See my monthly profit', exact:true}).waitFor();
      await shot(page,width,'3-menu-ready');
      await page.locator('[data-cx=menuNumbers]').click();
      // Build 96: "View my numbers" opens Profits, the sandbox built from her menu.
      await page.locator('.ml-money .pc-plan').waitFor();
      const pfCard=page.locator(".pf-card").first();
      assert.match(await pfCard.innerText(), /Signature Facial/);
      assert.match(await pfCard.innerText(), /\$85 per visit est\./, 'the sourced skincare estimate until she gives her own');
      assert.equal(await page.locator('.pf-card').count(), 1);
      assert(await page.locator('#pf-month-result strong').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
      // The sample also has opening bills. Verify the founder can replace the treatment estimate here.

      const openCard=async card=>{const ed=card.locator('details.pc-edit');if(!await ed.evaluate(d=>d.open))await ed.locator(':scope > summary').click();};
      await openCard(pfCard);
      const supply=pfCard.locator('form.ml-inline[data-kind=supply]');
      await supply.getByRole('spinbutton').fill('18');
      await supply.getByRole('button',{name:'Save'}).click();
      await page.locator('.ml-money .pc-plan').waitFor();
      assert.match(await page.locator('.c-toast[role=status]').innerText(), /Each \$95 facial leaves \$77 toward your fixed costs/);
      assert.match(await page.locator('.pf-card').first().innerText(), /\$77 per visit/);
      await page.getByRole('button',{name:'Mark numbers reviewed'}).click();
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().candles[2].state),'lit');
      await filled(page.locator('[data-cx=startBusinessToday]'),'Start on My Road');
      await page.locator('[data-cx=launchSteps]').click();
      // Build 165: My Milestone retired into My Road. It opens on the candle with her next step (Up next); its sheet
      // plans it (Do this later, This week).
      await page.locator('.mr-chapter').waitFor();
      const recommendation=page.locator('.mr-chapter .mr-task:has(.mr-next) [data-act=week-item]').first();
      const step=await recommendation.getAttribute('data-v');
      await recommendation.click();
      await page.locator('.task-contract-sheet.is-open [data-ts=later]').click();
      await page.locator('.task-contract-sheet.is-open [data-ts=schedule][data-value=this]').click();
      await page.waitForFunction(()=>!document.querySelector('.c-layer.is-open'));
      assert.ok(await page.evaluate(id=>MMConnected.G.milestoneItem(MMConnected.guide(),id).week,step));
      // A step that waits on someone (its card says Ask and wait): she asks, then sets a check-back for this week.
      const asked=await page.evaluate(()=>{const g=MMConnected.guide();return Object.values(g.sheet.tasks).find(s=>s.kind==='wait'&&s.state==='open'&&g.roadmap.items.find(i=>i.id===s.id)?.tile==='business')?.id;});
      assert.ok(asked,'a Business step that waits on someone');
      await (await R.step(page,asked,'business')).first().click();
      const layer=page.locator('.task-contract-sheet.is-open');
      await layer.waitFor();
      assert.equal(await page.locator('.c-layer.is-open').count(),1);
      await layer.locator('[data-ts=stand][data-value=wait]').click();
      await layer.locator('[data-ts=check][data-value=week]').click();
      await layer.locator('footer [data-act=close]').click();
      await page.locator('nav [data-v=today]').click();
      await page.reload();await page.waitForFunction(()=>window.MMConnected?.host);
      assert.ok(await page.evaluate(id=>MMConnected.guide().calendar.events.some(e=>e.kind==='callback' && e.ref===id),asked));
      assert.equal(await page.evaluate(id=>MMConnected.G.milestoneItem(MMConnected.guide(),id).done,asked),false);
      const learned=await page.evaluate(()=>MMCompanionHost.recall('setup:hints').split(' '));
      for(const cue of ['details','first-treatment'])assert(learned.includes(cue));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width + 'px: menu price and supplies, first practice step, Today and reload passed.');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

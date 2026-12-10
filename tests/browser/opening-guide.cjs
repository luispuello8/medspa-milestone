// PW points to a node_modules directory containing playwright-core.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || require.resolve('playwright-core', { paths: [process.env.PW || process.cwd()] }));
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const origin = process.env.PREVIEW_URL || 'http://localhost:4274';
const local = new URL(origin).hostname === 'localhost';
const assetRoot = path.resolve(__dirname, '../../public');

async function journey(browser, embedded) {
  const width = embedded ? 375 : 1280;
  const ctx = await browser.newContext({ viewport: { width, height: 812 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await ctx.addInitScript(() => { const k = 'mm-companion-ui-v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({kept: {tour: 'off|'}})); });   // Build 183: Ember's tour has its own walk (build-183)
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(9000);
  if (local) {
    await ctx.route(origin + '/**', async route => {
      const name = new URL(route.request().url()).pathname;
      if (name.startsWith('/api/')) return route.fulfill({status:503, json:{available:false}});
      const file = name === '/landing' ? 'index.html' : name.slice(1) + (path.extname(name) ? '' : '.html');
      try { await route.fulfill({path:path.join(assetRoot,file)}); }
      catch { await route.fulfill({status:404,body:''}); }
    });
    await ctx.route('https://**', route => route.abort());
  }
  // /landing is the integrated test entry. The published app starts at /assessment.
  const popup = embedded && new URL(origin).hostname !== 'app.medspamilestone.com';
  const started=Date.now();
  await page.goto(origin + (popup ? '/landing' : '/assessment'));
  let form = page;
  if (popup) {
    await page.locator('a[data-bridge-cta]:visible').first().click();
    form = page.frameLocator('dialog iframe');
  }
  const submit = form.locator('[data-action="continue"]');
  await submit.first().waitFor();
  for (let i = 0; i < 8; i++) {
    for (const group of await form.locator('#app .choices').all()) {
      const preferred = group.locator('[data-value="esthetician"],[data-value="skin"]').first();
      if (await preferred.count()) {
        if (await preferred.getAttribute('aria-pressed') !== 'true') await preferred.click();
      } else if (!await group.locator('[aria-pressed="true"]').count()) await group.locator('button').first().click();
    }
    for (const s of await form.locator('#app select').all()) {
      const target = embedded ? 'Rhode Island' : 'Alaska';
      if (await s.locator('option').filter({hasText:target}).count()) await s.selectOption({label:target});
      else await s.selectOption({index:1});
    }
    await submit.click();
  }
  await page.waitForURL('**/companion?from=assessment');
  const intro = page.locator('.og-intro');
  await intro.waitFor();
  assert.equal(await page.evaluate(() => MMCompanionHost.isSample()), false);
  assert.match(await intro.innerText(), embedded ? /North Providence/ : /verified menu price in your state/);
  assert.equal(await intro.getByText('Example', {exact:true}).count(), 0);
  if (embedded) {
    await intro.locator('.og-example img[src="/images/ember/default.svg"]').evaluate(img => img.decode());
    assert.match(await intro.locator('.og-photo').getAttribute('src'), /signature-facial/);
    assert.equal(await intro.locator('.og-location').innerText(), 'North Providence, RI');
    assert.equal(await intro.locator('.og-rate strong').innerText(), '$111');
    assert.match(await intro.getByRole('link', {name:'Published menu'}).getAttribute('href'), /^https:/);
  }
  assert.equal(await intro.locator('.og-photo').evaluate(img => img.complete && img.naturalWidth > 0), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.ok(await page.evaluate(() =>
    document.querySelector('.og-intro header').getBoundingClientRect().top >=
    document.querySelector('.c-top').getBoundingClientRect().bottom));
  if (process.env.SHOT_DIR) await page.screenshot({path:path.join(process.env.SHOT_DIR, embedded ? 'opening-guide-phone.png' : 'opening-guide-desktop.png')});
  await intro.locator('summary').click();
  await intro.locator('[data-act=intro-later]').click();
  assert.equal(await intro.locator('[data-act=intro-later]').getAttribute('aria-pressed'),'true');
  await intro.locator('[data-act=intro-keep]').click();
  const downloaded = page.waitForEvent('download');
  await intro.locator('[data-pdf]').click();
  const pdf = await downloaded;
  assert.match(pdf.suggestedFilename(),/opening-guide\.pdf$/);
  const bytes = await fs.readFile(await pdf.path());
  assert.equal(bytes.subarray(0,4).toString(),'%PDF');
  await intro.getByRole('button',{name:'Build my service vision'}).click();
  await page.locator('[data-v-action=know]').click();
  await page.getByText('Opening with',{exact:true}).first().waitFor();
  assert.equal(await page.evaluate(()=>MMCompanionHost.guide().menu.items.find(i=>i.id==='skin')?.intent),'open');
  if (popup && local) {
    const action=(cmd,id)=>page.locator('[data-v-action="'+cmd+'"]'+(id?'[data-v-id="'+id+'"]':''));
    await action('service','skin').click();
    await action('facial-path','hybrid').click();
    await action('facial-brand','brand:face-reality').click();
    await action('facial-item','prod:face-reality-ultra-gentle-cleanser').click();
    await action('facial-shelf','equipment').first().click();
    const model=action('facial-device-add','MMV-001');
    if(!await model.isVisible())await page.locator('details[data-device-brand]').filter({has:model}).locator('summary').click();
    await model.click();
    await page.getByRole('button',{name:/^Build my vision/i}).click();
    await action('finish-service-vision').last().click();
    await page.getByRole('button',{name:'Price my first treatment →'}).click();
    // Build 166: one treatment at a time; the second opens from My Menu's Add a service.
    const drawer=page.locator('.mq-batch');
    for(const [id,price] of [['trt:signature','95'],['trt:hydro','165']]) {
      if(id==='trt:hydro')await page.locator('[data-v-action=menu-add-service][data-v-id=skin]').first().click();
      await drawer.locator('[data-visit="'+id+'"]').click();
      await drawer.locator('[name=amount]').fill(price);await drawer.locator('[name=minutes]').fill('60');
      await drawer.locator('footer button.is-ready').click();
      await drawer.waitFor({state:'detached'});
    }
    await page.getByRole('button',{name:'See my monthly profit',exact:true}).click();
    await page.locator('[data-pf=calendar]:visible').first().fill('6');
    const sig=page.locator('.pf-card').filter({hasText:'Signature facial'});if(!await sig.locator('.pc-edit').evaluate(d=>d.open))await sig.locator('summary').first().click();
    const supply=sig.locator('form[data-kind=supply]');
    await supply.locator('input').fill('18');await supply.getByRole('button',{name:'Save'}).click();
    // Build 134: the Profits bridge reads "Open My Milestone". It marks her numbers reviewed (candle 03) and opens My
    // Milestone at its recommended next move, which she puts on her week. It no longer adds a Business step to her
    // week by itself ("Start Step 1 on Today" left with Build 134; Today's This week list left with Build 121): Today's
    // one card (Build 142) recommends the Business task and the Business candle is the current one on the Journey.
    // Build 165: My Milestone retired into My Road; the bridge opens My Road on the candle she is on.
    await page.locator('.pf-today').getByRole('button',{name:/^Open My (Milestone|Road)$/}).click();
    await page.waitForFunction(()=>document.documentElement.dataset.tab==='today');
    await page.locator('.mr-chapter[data-chapter=business]').waitFor();
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().homeJourney.lit),3);
    // Build 162: the milestone opens with her next step (Build 165: the Up next row on My Road); its sheet plans it
    // (Do this later, This week).
    const first=page.locator('.mr-chapter .mr-task:has(.mr-next) [data-act=week-item]').first(), step=await first.getAttribute('data-v');
    await first.click();
    await page.locator('.task-contract-sheet.is-open [data-ts=later]').click();
    await page.locator('.task-contract-sheet.is-open [data-ts=schedule][data-value=this]').click();
    await page.waitForFunction(id=>MMConnected.G.milestoneItem(MMConnected.guide(),id).week,step);
    await page.locator('.c-nav [data-v=today]').click();
    await page.locator('[data-cx=todayPeriod][data-id=today]').click();   // Build 165: she was on My Road
    // Build 161: with nothing lined up, Today offers three ways to start, one per chapter, in Ember's order; the step
    // she planned for this week leads its chapter.
    assert.equal(await page.locator('.th-home .tc-starter[data-id="task:'+step+'"]').count(),1,'the step she planned is on Today once');
    const card=(await page.locator('.th-home .tc-starter').first().getAttribute('data-id')).replace(/^task:/,'').replace(/@.*$/,'');
    assert.equal(await page.evaluate(id=>MMConnected.G.milestoneItem(MMConnected.guide(),id).tile,card),'business','one Business task on Today');
    await page.locator('[data-cx=todayPeriod][data-id=journey]').click();
    // Build 181: Candle 00 comes first. She has not set her foundation in this walk, so it is Up next on the card, leading
    // to the next candle; Business comes later.
    await page.locator('.hs-stairs > [data-candle=foundation]:first-child').waitFor();
    assert.match(await page.locator('.hs-title').innerText(),/^Up next\s*00\s*My Foundation$/i);
    await page.locator('[data-cx=todayPeriod][data-id=today]').click();
    console.log('375 × 812, landing and Foundation through Vision, two menu prices, Profits and one Business task on Today: '+Math.round((Date.now()-started)/1000)+' seconds of scripted browser interaction.');
  }
  // Build 158: My Practice opens from the profile menu (its My Milestone link went in Build 134).
  await page.locator('.c-nav [data-v=today]').click();
  await page.locator('.th-profile:visible summary').first().click();
  await page.locator('.th-profile[open]').getByRole('button',{name:'My Practice',exact:true}).click();
  await page.getByRole('button',{name:'View my opening guide'}).click();
  await intro.waitFor();
  await page.goto(origin+'/assessment');
  await page.waitForURL('**/companion');
  assert.deepEqual(errors,[]);
  console.log('PASS', popup ? 'phone landing and popup' : embedded ? 'phone app assessment' : 'desktop direct assessment', '→ guide → PDF → Services → My Practice → returning plan');
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    await journey(browser,true);
    await journey(browser,false);
    const page=await browser.newPage();
    if(!local){
      await page.goto(origin+'/companion?from=guide');
      await page.waitForURL('**/assessment');
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});

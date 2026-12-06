// PW points to a node_modules directory containing playwright-core.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || require.resolve('playwright-core', { paths: [process.env.PW || process.cwd()] }));
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const origin = process.env.PREVIEW_URL || 'http://localhost:4274';
const local = new URL(origin).hostname === 'localhost';
const assetRoot = path.resolve(__dirname, '../../public');

async function journey(browser, embedded, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 812 }, hasTouch: width === 375, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(9000);
  if (local) {
    await ctx.route(origin + '/**', async route => {
      const name = new URL(route.request().url()).pathname;
      if (name.startsWith('/api/')) return route.fulfill({status:503, json:{available:false}});
      if (name === '/build.json') return route.fulfill({json:{}});
      const file = name === '/landing' ? 'index.html' : name.slice(1) + (path.extname(name) ? '' : '.html');
      try { await route.fulfill({path:path.join(assetRoot,file)}); }
      catch { await route.fulfill({status:404,body:''}); }
    });
    await ctx.route('https://**', route => route.abort());
  }
  const popup = embedded && new URL(origin).hostname !== 'app.medspamilestone.com';
  const snapshot = async name => {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.SHOT_DIR) await page.screenshot({path:path.join(process.env.SHOT_DIR, name + '-' + width + '.png')});
  };
  const active = page.locator('.gm-step[aria-current=step]');
  await page.goto(origin + (popup ? '/landing' : local ? '/companion' : '/'));
  let form = page;
  if (popup) {
    await page.locator('a[data-bridge-cta]:visible').first().click();
    form = page.frameLocator('dialog iframe');
  } else {
    assert.equal(await active.getAttribute('data-chapter'), 'foundation');
    assert.equal(await page.evaluate(() => localStorage.getItem('mm-companion-sample-v2')), null);
    assert.equal(await page.locator('.c-nav [aria-current=page]').getAttribute('data-v'), 'milestone');
    await snapshot('Foundation-start');
    await page.locator('.gm-launch-preview summary').click();
    assert.equal(await page.locator('.gm-launch-preview li').count(), 4);
    await active.getByRole('link', {name:'Start quick Foundation →'}).click();
  }
  const submit = form.locator('[data-action="continue"]');
  await submit.first().waitFor();
  for (let i = 0; i < 8; i++) {
    for (const group of await form.locator('#app .choices').all()) {
      const preferred = group.locator('[data-value="esthetician"],[data-value="skin"],[data-value="chair"]').first();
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
    if (i === 0 && !popup && width === 375) {
      const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('mm-launch-preview-v2')));
      await page.goto(origin + '/companion');
      await active.getByRole('link',{name:'Continue my Foundation →'}).click();
      await page.waitForURL('**/assessment?from=milestone');
      await submit.waitFor();
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mm-launch-preview-v2')).step), draft.step);
    }
  }
  await page.waitForURL('**/companion');
  await active.waitFor();
  assert.equal(await active.getAttribute('data-chapter'),'services');
  const baseline = page.locator('.gm-done[data-chapter=foundation]');
  assert.match(await baseline.innerText(), /esthetician/i);
  assert.match(await baseline.innerText(), embedded ? /Rhode Island/ : /Alaska/);
  assert.match(await baseline.innerText(), /item.*owned/);
  await snapshot(popup ? 'Landing-Vision' : 'Foundation-saved');
  const savedAnswers = await page.evaluate(() => MMCompanionHost.answers());
  await active.getByRole('button',{name:'Choose my services →'}).click();
  await page.getByText('Opening with',{exact:true}).first().waitFor();
  await page.reload();
  assert.equal(await active.getAttribute('data-chapter'),'services');
  assert.deepEqual(await page.evaluate(() => MMCompanionHost.answers()), savedAnswers);
  await page.locator('.gm-tools summary').click();
  await page.getByRole('button',{name:'My opening guide',exact:true}).click();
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
  if (local) {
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
    await page.locator('.vc-bridge').waitFor();
    await page.reload();
    assert.equal(await active.getAttribute('data-chapter'),'menu');
    assert(await page.locator('.gm-picks img').count() > 0);
    await active.getByRole('button',{name:'Price my first treatment →'}).click();
    const drawer=page.locator('.mq-batch');
    for(const [id,price] of [['trt:signature','95'],['trt:hydro','165']]) {
      await drawer.locator('[data-visit="'+id+'"]').click();
      const row=drawer.locator('[data-record="'+id+'"]');
      await row.locator('[name=amount]').fill(price);await row.locator('[name=minutes]').fill('60');
    }
    await drawer.getByRole('button',{name:'Add 2 to menu'}).click();
    await drawer.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.locked),false);
    await page.reload();
    await active.getByRole('button',{name:'Continue my menu →'}).click();
    assert.equal(await page.locator('.mq-batch').count(),0);
    await page.getByRole('button',{name:'Build my menu',exact:true}).click();
    await page.getByRole('button',{name:'See my monthly profit →'}).waitFor();
    await page.reload();
    assert.equal(await active.getAttribute('data-chapter'),'money');
    await active.getByRole('button',{name:'Review my numbers →'}).click();
    await page.locator('#pf-range').fill('6');
    const supply=page.locator('.pf-card').filter({hasText:'Signature facial'}).locator('form[data-kind=supply]');
    await supply.locator('input').fill('18');await supply.getByRole('button',{name:'Save'}).click();
    assert.match(await page.locator('.pf-card').filter({hasText:'Signature facial'}).innerText(), /Leaves \$77\/visit/);
    await page.getByRole('button',{name:'Mark numbers reviewed',exact:true}).click();
    assert.equal(await active.getAttribute('data-chapter'),'business');
    assert.match(await page.locator('.gm-setup summary').innerText(),/Foundation ✓ · 3 of 7 milestones/);
    assert.equal(await page.locator('[aria-current=step]').count(),1);
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().desk.steps.length),0);
    await page.locator('.c-toast').waitFor({state:'detached'});
    await snapshot('Business-next');
    const task = await active.locator('[data-cx=mapPin]').getAttribute('data-id');
    await active.getByRole('button',{name:'Add to this week →'}).click();
    await page.locator('.hs-pillar[data-id=business][aria-current=step]').waitFor();
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().homeJourney.lit),3);
    assert.equal(await page.locator('.th-plan .th-row').count(),1);
    await page.reload();
    assert.equal(await page.locator('.c-nav [aria-current=page]').getAttribute('data-v'),'today');
    assert.equal(await page.locator('.th-row .th-item').getAttribute('data-v'),task);
    await page.locator('nav [data-v=milestone]').click();
    assert.equal(await active.locator('[data-cx=mapPin]').count(),0);
    await active.getByRole('button',{name:'Open on Today →'}).click();
    await page.locator('.th-plan').waitFor();
  }
  await page.locator('.c-nav [data-v=milestone]').click();
  await page.locator('.gm-tools summary').click();
  await page.getByRole('button',{name:'Practice profile',exact:true}).click();
  await page.getByRole('button',{name:'View my opening guide'}).click();
  await intro.waitFor();
  await page.goto(origin+'/assessment');
  await page.waitForURL('**/companion');
  assert.deepEqual(errors,[]);
  const checks = local ? 'Foundation, map, opening guide PDF, Vision, menu draft and lock, Profits, Business and returning Today' : 'Foundation, map, opening guide PDF and Vision entry';
  console.log(width + ' × 812 ' + (popup ? 'landing assessment' : 'direct app') + ' passed: ' + checks + '.');
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try {
    await journey(browser,true,375);
    await journey(browser,false,375);
    await journey(browser,false,1280);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});

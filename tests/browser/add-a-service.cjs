// Build 105: the Add a service sheet (the founder's two mockups, December 4). Family pills, quick add without a price,
// the live line from G.visitPreview with its source, the A and B cards, Also offer as an add-on, a new family joining
// her vision as Opening, and Edit keeps its family. Real engine and customer UI. SHOTS=dir saves screenshots.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';
async function check(browser, width, fx) {
  const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const origin = 'https://companion.test';
  await page.clock.setFixedTime(new Date(fx.D + 'T17:00:00Z'));
  await page.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.origin !== origin) return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? r.continue() : r.abort();
    if (url.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, url.pathname === '/companion' ? 'companion.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  const key = 'mm-companion-sample-v2';
  try {
    await page.goto(origin + '/companion?sample=1');
    await page.locator('.wd-card').waitFor();
    await page.evaluate(({key, plan, answers}) => {
      const s = JSON.parse(localStorage.getItem(key)); s.guide = plan; s.answers = answers; localStorage.setItem(key, JSON.stringify(s));
    }, {key, plan: fx.menu(), answers: fx.A({region: 'Rhode Island'})});
    await page.reload();
    await page.locator('.wd-card').waitFor();
    await page.locator('.c-nav button:has-text("My Menu")').first().click();
    await page.locator('[data-v-action=menu-add-service]').first().click();
    const sheet = page.locator('.md-add');
    await sheet.waitFor();
    // Six families; hers is pressed, the others are marked as new.
    assert.equal(await sheet.locator('[data-family]').count(), 6);
    assert.equal(await sheet.locator('[data-family=skin]').getAttribute('aria-pressed'), 'true');
    assert.equal(await sheet.locator('[data-family=micro].is-new').count(), 1);
    assert.match(await sheet.locator('[data-net]').innerText(), /Type your price/);
    // Quick add fills the name and leaves the price to her.
    await sheet.locator('[data-visit="trt:dermaplaning"]').click();
    assert.equal(await sheet.locator('[name=name]').inputValue(), 'Dermaplaning');
    assert.equal(await sheet.locator('[name=amount]').inputValue(), '');
    assert.equal(await page.evaluate(() => document.activeElement?.name), 'amount');
    assert.equal(await sheet.locator('[data-visit="trt:dermaplaning"]').getAttribute('aria-pressed'), 'true');
    // The live line is the engine's, with est. and its source.
    await sheet.locator('[name=amount]').fill('95');
    await sheet.locator('[name=minutes]').fill('60');
    const net = await sheet.locator('[data-net]').innerText();
    assert.match(net, /After supplies: \$85 \/ visit est\. · \$85 \/ hr est\./);
    assert.match(net, /Servello facial skincare example, checked 2026-12-04/);
    assert.equal(await sheet.locator('[data-net] a').getAttribute('target'), '_blank');
    assert.equal((await sheet.locator('footer button').innerText()).trim(), 'Add to menu · $95');
    assert.match(await sheet.locator('[data-shelf=products]').innerText(), /\$10 est\. \/ visit/);
    if (shots) await page.screenshot({path: path.join(shots, 'Add-a-service-' + width + '.png')});
    // A new family: the name from the facial chip does not follow, Ember says what joining means.
    await sheet.locator('[data-family=micro]').click();
    assert.equal(await sheet.locator('[data-family=micro]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual([await sheet.locator('[name=name]').inputValue(), await sheet.locator('[name=amount]').inputValue()], ['', '']);
    assert.match(await sheet.locator('.md-family-note').innerText(), /Microneedling joins your vision as Opening when you add this/);
    assert.match(await sheet.locator('[data-net]').innerText(), /Type your price/);
    assert.match(await sheet.locator('.md-empty').innerText(), /Nothing saved for Microneedling yet/);
    await sheet.locator('[name=name]').fill('Collagen Microneedling');
    await sheet.locator('[name=amount]').fill('250');
    await sheet.locator('[name=minutes]').fill('75');
    // Also offer as an add-on asks for its own price.
    await sheet.locator('.md-switch').click();
    await sheet.locator('[name=addonAmount]').waitFor();
    await sheet.locator('[name=addonAmount]').fill('40');
    const box = await sheet.locator('.md-family-note').boundingBox(), foot = await sheet.locator('footer').boundingBox();
    assert.match(await sheet.locator('[data-net]').innerText(), /shows once a supply cost is in Money/);
    await page.evaluate(() => { const b = document.querySelector('.c-sheet-body'); b.scrollTop = b.scrollHeight; });
    if (shots) await page.screenshot({path: path.join(shots, 'New-family-' + width + '.png')});
    assert.ok(box && foot, 'note and footer are laid out');
    await sheet.locator('footer button').click();
    await sheet.waitFor({state: 'detached'});
    const plan = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide, key);
    const micro = plan.offerings.filter(o => o.service === 'micro');
    assert.deepEqual(micro.map(o => [o.kind, o.name, o.amount]).sort(), [['enhancement', 'Collagen Microneedling', 40], ['treatment', 'Collagen Microneedling', 250]].sort());
    assert.equal(plan.menu.micro.intent, 'open');
    await page.locator('.tm-cat h2:has-text("Microneedling")').first().waitFor();
    // Edit keeps its family: no pills, Save changes.
    await page.locator('[data-v-action=menu-inline-edit]').first().click();
    await page.locator('.md-add').waitFor();
    assert.equal(await page.locator('.md-add [data-family]').count(), 0);
    assert.equal((await page.locator('.md-add footer button').innerText()).trim(), 'Save changes');
    assert.deepEqual(errors, []);
    console.log(width + ' px passed: family pills, quick add without a price, live line with its source, add-on, a new family joins as Opening, Edit keeps its family.');
  } finally { await page.close(); }
}
(async () => {
  const fx = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try { for (const w of [320, 375, 1280]) await check(browser, w, fx); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

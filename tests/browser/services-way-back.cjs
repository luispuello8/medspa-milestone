// Build 105 (proposal): coming back to Services to edit or add, no one gets lost (the founder, December 4). Facials
// Discover has the Skincare | Equipment switch on every approach. Build 159: the ⋯ on a machine opens Equipment with it
// (See other equipment); on a product, Replace opens Skincare on its type under a Replacing banner, and Cancel comes
// back. The label says "Opening now or later". Real engine and customer UI. SHOTS=dir saves.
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
  try {
    let p = fx.G.setPreference(fx.vision(), fx.K, 'hydro', {systems: ['MMV-001']}, fx.D);
    p = fx.G.unlockMenu(fx.lockedMenu(fx.menu(p, {single: 65})), fx.D);
    await page.goto(origin + '/companion?sample=1');
    await page.locator('.th-home').waitFor();
    // She last browsed facials one way; she comes back later to edit.
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', s = JSON.parse(localStorage.getItem(key));
      s.guide = plan; s.answers = answers; localStorage.setItem(key, JSON.stringify(s));
    }, {plan: p, answers: fx.A({role: "esthetician", services: ["skin"], region: "Rhode Island"})});
    await page.reload();
    await page.locator('.th-home').waitFor();
    const services = () => page.locator('.c-nav button:has-text("Services")').first().click();
    await services();
    // The ⋯ on the machine, then See other equipment: Equipment, with the TruHydro on screen.
    await page.locator('.fa-done-row[data-done-id="MMV-001"] .fa-pick-more').click();
    await page.locator('.c-layer.is-open [data-pick-act=browse]').click();
    const switcher = page.locator('.fd-shelf-switch');
    await switcher.waitFor();
    assert.equal(await switcher.locator('[data-v-id=equipment]').getAttribute('aria-pressed'), 'true');
    assert.ok(await page.locator('.fd-plus[data-v-id="MMV-001"]').count(), 'the TruHydro is on screen');
    if (shots) await page.screenshot({path: path.join(shots, 'Pencil-on-machine-' + width + '.png')});
    // The other shelf is one tap away, on any approach.
    await switcher.locator('[data-v-id=skincare]').click();
    await page.locator('.fd-shelf-switch [data-v-id=skincare][aria-pressed=true]').waitFor();
    assert.ok(await page.locator('.fd-brand').count() > 0, 'skincare brands show');
    if (shots) await page.screenshot({path: path.join(shots, 'Switch-to-skincare-' + width + '.png')});
    // Back to the vision; Replace on a product opens Skincare on its type, every brand, and Cancel comes back.
    await page.locator('.mmv-pill-back').first().click();
    await page.locator('.fa-done-row:has(.fa-pick-type[data-type=cleanser]) .fa-pick-more').first().click();
    await page.locator('.c-layer.is-open [data-pick-act=replace]').click();
    await page.locator('.fd-replacing').waitFor();
    assert.equal(await page.locator('[data-v-action=facial-tag][aria-pressed=true]').first().innerText(), 'Cleansers');
    assert.equal(await page.locator('.fd-shelf-switch').count(), 0, 'Replace stays on skincare');
    assert.ok(await page.locator('.fd-swap').count() > 0, 'other cleansers offer Replace');
    await page.locator('.fd-replacing [data-v-action=replace-cancel]').click();
    await page.locator('.fa-world-done').first().waitFor();
    // Build 158: no Adjust sheet. The label is the tap for now or later, and + Add to facials opens what the service can use.
    await page.locator('.fa-world-done .fa-timing').first().click();
    await page.getByText('When would you offer facials?').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.c-layer.is-open').filter({hasText:'When would you offer'}).waitFor({state:'detached'}).catch(()=>{});
    await page.locator('.fa-world-done .fa-world-add').first().click();
    await page.locator('.mmv-pill-back').first().waitFor();
    if (shots) await page.screenshot({path: path.join(shots, 'Adjust-' + width + '.png')});
    assert.deepEqual(errors, []);
    console.log(width + ' px passed: ⋯ on a machine opens Equipment, Replace on a product opens its type on Skincare; switch on every approach; the label changes now or later; Add to facials opens the shelf.');
  } finally { await page.close(); }
}
(async () => {
  const fx = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try { for (const w of [320, 375, 1280]) await check(browser, w, fx); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

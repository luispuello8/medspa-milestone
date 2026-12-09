// Build 159 (the founder): the ⋯ on each pick in her saved vision. Replace opens the Facials shelf on that type, every
// brand, and swaps 1-for-1 in the same spot (her menu follows; Undo puts it back). "I already own this" moves a product
// or a machine to You already own in Money at $0. Remove has Undo, and asks first when her menu uses the product.
// Real engine and customer UI. SHOTS=dir saves pictures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';

async function check(browser, width, fx) {
  const page = await browser.newPage({viewport: {width, height: 860}, hasTouch: width <= 375, reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(7000);
  const origin = 'https://companion.test';
  await page.clock.setFixedTime(new Date(fx.D + 'T17:00:00Z'));
  await page.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.origin !== origin) return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? r.continue() : r.abort();
    if (url.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, url.pathname === '/companion' ? 'companion.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  const tap = loc => width <= 375 ? loc.tap() : loc.click();
  const sheet = () => page.locator('.c-layer.is-open').last();
  const row = id => page.locator('.fa-done-row[data-done-id="' + id + '"]');
  const more = id => row(id).locator('.fa-pick-more');
  const order = () => page.locator('.fa-world-done .fa-done-row').evaluateAll(rows => rows.map(r => r.dataset.doneId));
  const uses = () => page.evaluate(() => MMCompanionHost.guide().vision.offerings.map(o => [o.label, (o.uses || []).map(u => u.id)]));
  const owned = () => page.evaluate(() => MMCompanionHost.guide().money.board.setup.groups.filter(g => g.key === 'owned').flatMap(g => g.lines.map(l => [l.label, l.amount, l.need || ''])));
  const toast = () => page.locator('.mm-toast');
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at ' + width);
  const shot = async name => { if (shots && width === 375) await page.screenshot({path: path.join(shots, name + '.png')}); };
  try {
    let p = fx.G.setPreference(fx.vision(), fx.K, 'hydro', {systems: ['MMV-001']}, fx.D);
    p = fx.menu(p);
    await page.goto(origin + '/companion?sample=1');
    await page.locator('.th-home').waitFor();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', s = JSON.parse(localStorage.getItem(key));
      s.guide = plan; s.answers = answers; localStorage.setItem(key, JSON.stringify(s));
    }, {plan: p, answers: fx.A({role: 'esthetician', services: ['skin'], region: 'Rhode Island'})});
    await page.reload();
    await page.locator('.th-home').waitFor();
    await tap(page.locator('.c-nav button:has-text("Services")').first());
    await page.locator('.fa-world-done').first().waitFor();
    assert.equal(await page.locator('.fa-pick-edit').count(), 0, 'the pencil is gone');
    const before = await order();
    assert.deepEqual(before.slice(0, 3), [fx.CLEANSER, fx.MASK, fx.ENZYME]);
    await fits();
    await shot('Item-1-vision');

    // ⋯ on the cleanser: three choices.
    await tap(more(fx.CLEANSER));
    await sheet().locator('.fa-pick-sheet').waitFor();
    const words = await sheet().innerText();
    for (const w of ['Replace with another cleanser', 'I already own this', 'Remove from Facials']) assert(words.includes(w), w);
    assert(!/must|required|—/i.test(words), 'calm words');
    assert.equal(await sheet().locator('[data-pick-act=own]').getAttribute('aria-checked'), 'false');
    await shot('Item-2-sheet');

    // Replace: the shelf on Cleansers, every brand, under a Replacing banner.
    await tap(sheet().locator('[data-pick-act=replace]'));
    await page.locator('.fd-replacing').waitFor();
    assert.match(await page.locator('.fd-replacing').innerText(), /Replacing[\s\S]*Ultra Gentle Gel Cleanser/i);
    assert.equal(await page.locator('.fd-catalog-card:has(.fd-inspect[data-v-id="' + fx.CLEANSER + '"]) .fd-swap-state').innerText(), 'Current pick');
    assert.equal(await page.locator('.mmv-vision-pill').isVisible(), false, 'Cancel is the one way back while replacing');
    const shown = await page.locator('.fd-items .fd-inspect').evaluateAll(b => b.map(x => x.dataset.vId));
    const brands = await page.evaluate(ids => { const items = MMCompanionHost.discover({service: 'skin'}).items; return ids.map(id => (items.find(i => i.id === id) || {}).brandName); }, shown);
    assert(new Set(brands).size > 1, 'every brand, not only hers');
    const swap = page.locator('.fd-swap').first(), next = await swap.getAttribute('data-v-id');
    assert(next && next !== fx.CLEANSER);
    await fits();
    await shot('Item-3-replace');
    await tap(swap);
    await page.locator('.fa-world-done').first().waitFor();
    const after = await order();
    assert.equal(after[0], next, 'the new cleanser takes the same spot');
    assert(!after.includes(fx.CLEANSER));
    assert(!(await uses()).some(([, u]) => u.includes(fx.CLEANSER)), 'her menu no longer uses the old cleanser');
    assert((await uses()).find(([l]) => l === 'Classic Facial')[1].includes(next), 'Classic Facial uses the new one');
    assert.match(await toast().innerText(), /Replaced with/);
    await shot('Item-4-replaced');
    await tap(toast().locator('button'));
    await page.waitForFunction(id => document.querySelector('.fa-world-done .fa-done-row')?.dataset.doneId === id, fx.CLEANSER);
    assert.deepEqual((await order()).slice(0, 3), before.slice(0, 3), 'Undo puts the cleanser back');
    assert((await uses()).find(([l]) => l === 'Classic Facial')[1].includes(fx.CLEANSER));

    // I already own this: the mask moves to You already own, $0.
    await tap(more(fx.MASK));
    await tap(sheet().locator('[data-pick-act=own]'));
    await page.waitForFunction(() => document.querySelector('.c-layer.is-open [data-pick-act=own]')?.getAttribute('aria-checked') === 'true');
    assert((await owned()).some(([label, amount]) => label === 'HydraCalm Mask' && amount === 0), 'Money: You already own');
    await page.keyboard.press('Escape');
    await row(fx.MASK).locator('.fa-pick-owned').waitFor();
    assert.equal(await row(fx.MASK).locator('.fa-pick-owned').innerText(), 'Already yours · $0');
    await shot('Item-5-owned');
    await tap(more(fx.MASK));
    await tap(sheet().locator('[data-pick-act=own]'));
    await page.waitForFunction(() => document.querySelector('.c-layer.is-open [data-pick-act=own]')?.getAttribute('aria-checked') === 'false');
    assert(!(await owned()).some(([label]) => label === 'HydraCalm Mask'));
    await page.keyboard.press('Escape');
    await row(fx.MASK).locator('.fa-pick-owned').waitFor({state: 'detached'});

    // A machine: See other equipment, and owning it reaches Money the way Services always recorded it.
    await tap(more('MMV-001'));
    assert.match(await sheet().innerText(), /See other equipment/);
    await tap(sheet().locator('[data-pick-act=own]'));
    await page.waitForFunction(() => document.querySelector('.c-layer.is-open [data-pick-act=own]')?.getAttribute('aria-checked') === 'true');
    assert((await owned()).some(([, amount, need]) => need === 'hydro' && amount === 0), 'the hydro machine is hers at $0');
    await tap(sheet().locator('[data-pick-act=own]'));
    await page.waitForFunction(() => document.querySelector('.c-layer.is-open [data-pick-act=own]')?.getAttribute('aria-checked') === 'false');
    assert(!(await owned()).some(([, , need]) => need === 'hydro'));
    await page.keyboard.press('Escape');

    // Remove: her menu uses the enzyme, so it asks first; Undo brings it back.
    await tap(more(fx.ENZYME));
    await tap(sheet().locator('[data-pick-act=remove]'));
    const ask = page.locator('.c-layer.is-open').filter({hasText: 'Enzyme Boost'});
    await ask.waitFor();
    await tap(ask.getByRole('button', {name: 'Remove', exact: true}));
    await row(fx.ENZYME).waitFor({state: 'detached'});
    assert.match(await toast().innerText(), /Removed Line Repair Glow Oxygen Peel from Facials/);
    await shot('Item-6-removed');
    await tap(toast().locator('button'));
    await row(fx.ENZYME).waitFor();
    assert.deepEqual(errors, []);
    console.log(width + ' px passed: ⋯ sheet; Replace on Cleansers across ' + new Set(brands).size + ' brands, same spot, menu follows, Undo; owned product and machine reach Money at $0 and back; Remove asks when her menu uses it, Undo.');
  } finally { await page.close(); }
}
(async () => {
  const fx = await import('../fixtures/connected-lib.mjs');
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome'});
  try { for (const w of [375, 1280]) await check(browser, w, fx); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

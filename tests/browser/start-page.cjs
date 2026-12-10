// The /start landing page (Lu's Landing Page design, December 9, 2026; Builds 186 to 192).
// At 320, 375, 430, 820 and 1280 px: no sideways scroll, no page errors, every buy button carries the clip or guide
// she came from (?src=) to the free start while STRIPE_LINK is empty, and for each sample practice (Solo suite,
// Boutique, Advanced) the Profits card adds up the way the app's Money > Profits does (52/12 weeks a month).
// SHOTS=dir saves full-page pictures. ENGINE=webkit runs it in WebKit.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core'), webkit = process.env.ENGINE === 'webkit';
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';

// Worked out here, not read from the page: each practice's price and supplies per service, starting visits a week,
// how many bills it lists and their total.
const SCEN = {
  solo: {s: [[115, 15], [95, 10], [125, 18]], v: [1, 1, 1], rows: 7, bills: 1513},
  boutique: {s: [[115, 15], [165, 25], [140, 20]], v: [2, 1, 1], rows: 8, bills: 2482},
  advanced: {s: [[185, 25], [300, 35], [125, 15]], v: [2, 1, 1], rows: 10, bills: 4297}
};
function net(id, weekly) {
  const left = Math.round(SCEN[id].s.reduce((t, [p, c], i) => t + weekly[i] * (52 / 12) * (p - c), 0));
  const n = left - SCEN[id].bills;
  return (n >= 0 ? '+$' : '-$') + Math.abs(n).toLocaleString('en-US') + ' / mo';
}

async function check(browser, width) {
  const page = await browser.newPage({viewport: {width, height: width >= 1000 ? 900 : 812}, hasTouch: width < 1000, deviceScaleFactor: shots ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(8000);
  const origin = 'https://start.test';
  await page.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.origin !== origin) return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? r.continue() : r.abort();
    if (url.pathname === '/mm-analytics.js') return r.fulfill({status: 200, contentType: 'text/javascript', body: ''});
    const file = path.join(assets, url.pathname === '/start' ? 'start.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto(origin + '/start?src=guide-suite-rental');
  await page.waitForLoadState('load');

  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll');
  assert.equal(await page.locator('h1').count(), 1);
  assert.match(await page.locator('h1').innerText(), /^You have the skills\.\s+Let’s build your business\.$/);

  // Build 193: on a phone the first screen is the product. The first slider shows without scrolling,
  // the header button waits until the main one scrolls away, and the three points sit under the calculator.
  const phone = width < 640, desktop = width >= 1024;
  if (phone) {
    const h1Lines = await page.locator('h1').evaluate(el => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
    assert(h1Lines <= 3, 'headline lines: ' + h1Lines);
    const firstSlider = await page.locator('#service-sliders-container input[type=range]').first().boundingBox();
    assert(firstSlider.y + firstSlider.height <= 812, 'first slider ends at ' + Math.round(firstSlider.y + firstSlider.height) + ' px');
    // Build 196: the slider hint shows on phones too, in its short form, and the eyebrow names the app and who it is for.
    assert(await page.locator('#net-banner-pill').isVisible(), 'slider hint shows on a phone');
    assert.match(await page.locator('#net-banner-pill').textContent(), /Drag a slider to cover your bills/);
    assert.match(await page.locator('.ey-short').textContent(), /opening app for estheticians/i);
    assert.equal(await page.locator('#top-buy').isVisible(), false, 'header button waits on a phone');
    await page.locator('[data-track="buy-hero"]').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 40));
    await page.waitForFunction(() => document.body.classList.contains('past-hero'));
    assert(await page.locator('#top-buy').isVisible(), 'header button after scrolling');
    await page.evaluate(() => window.scrollTo(0, 0));
  } else assert(await page.locator('#top-buy').isVisible(), 'header button');
  assert.equal(await page.locator('.top-nav').isVisible(), desktop);
  assert.equal(await page.locator('.pts-top').isVisible(), desktop);
  assert.equal(await page.locator('.pts-under').isVisible(), !desktop);

  // Build 192: the calculator is the header; her questions come right after it.
  const order = await page.evaluate(() => [...document.querySelectorAll('main > section')].slice(0, 2).map(x => x.className));
  assert.match(order[0], /resp-hero-pad/, 'the hero with the calculator comes first');
  assert.match(order[1], /\bqs\b/, 'the questions come second');
  assert.match(await page.locator('.qs h2').innerText(), /^You learned how to treat clients\.\s+But who taught you how to open your own business\?$/);
  await page.locator('.bridge-art').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.bridge-art').classList.contains('seen'));
  assert.equal(await page.locator('.qs-q').count(), 4);
  assert.equal(await page.locator('.qs-card:visible').count(), 1, 'one answer open at a time');
  const visibleImages = async () => {
    await page.evaluate(async () => { for (const i of document.images) if (i.offsetParent) { i.scrollIntoView(); await new Promise(r => setTimeout(r, 60)); } });
    await page.waitForFunction(() => [...document.images].filter(i => i.offsetParent).every(i => i.complete), null, {timeout: 8000}).catch(() => {});
    return page.locator('img').evaluateAll(list => list.filter(i => i.offsetParent && (!i.complete || !i.naturalWidth)).map(i => i.getAttribute('src')));
  };
  for (const id of ['landlord', 'safety', 'order', 'cost']) {
    await page.locator('#qs-t-' + id).click();
    assert.equal(await page.locator('#qs-t-' + id).getAttribute('aria-expanded'), 'true');
    // Build 195: on phones and tablets the answer opens right under its question, the app screen before the button.
    if (!desktop) {
      assert.equal(await page.locator('#qs-p-' + id).evaluate(p => p.previousElementSibling.id), 'qs-t-' + id);
      const [sim, buy] = await Promise.all([page.locator('#qs-p-' + id + ' .sim').boundingBox(), page.locator('#qs-p-' + id + ' .qs-buy').boundingBox()]);
      assert(sim.y < buy.y, 'app screen before the button');
    }
    assert.equal(await page.locator('.qs-card:visible').count(), 1);
    assert(await page.locator('#qs-p-' + id).isVisible(), id + ' answer hidden');
    assert.deepEqual(await visibleImages(), [], 'images that did not load with ' + id + ' open');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll with ' + id + ' open');
  }
  await page.evaluate(() => window.scrollTo(0, 0));

  // Build 194: each answer is a working copy of the app she can use.
  await page.locator('#qs-t-cost').click();
  await page.locator('#sim-cost .sim-own').first().click();
  assert.equal(await page.locator('#sim-cost-total').textContent(), '$840');
  assert.match(await page.locator('#sim-cost-msg').textContent(), /You keep \$650/);
  await page.locator('#qs-t-landlord').click();
  await page.locator('#sim-landlord .sim-q.open .sim-chips button').first().click();
  assert.equal(await page.locator('#sim-ll-count').textContent(), '1 of 4 answered');
  assert.match(await page.locator('#sim-landlord .sim-q.open .sim-qt').textContent(), /utilities/);
  await page.locator('#qs-t-safety').click();
  await page.locator('#sim-sf-btn').click();
  assert.equal(await page.locator('#sim-sf-left').textContent(), '5');
  assert.match(await page.locator('#sim-sf-src').textContent(), /CDC/);
  await page.locator('#qs-t-order').click();
  await page.locator('#sim-od-btn').click();
  assert.equal(await page.locator('#sim-od-title').textContent(), 'What kind of space fits your start?');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll in the app copies');
  await page.evaluate(() => window.scrollTo(0, 0));

  // Buy buttons: her source rides along to the free start.
  const hrefs = await page.locator('[data-buy]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  assert(hrefs.length >= 5, 'buy buttons: ' + hrefs.length);
  for (const h of hrefs) assert.equal(h, '/assessment?src=guide-suite-rental');

  // Each sample practice: its tab, its bills (always open, adding up to the total shown) and its starting number.
  const head = page.locator('#net-banner-headline'), bills = page.locator('#bills-box');
  assert.equal(await page.locator('.sc-tab').count(), 3);
  // Phones and tablets: the bills fold into one row; a tap opens them. Desktop always shows them.
  if (!desktop) {
    assert.equal(await page.locator('#bills-toggle').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#bills-list').isVisible(), false, 'bills folded');
    await page.locator('#bills-toggle').click();
  }
  assert.equal(await page.locator('#bills-toggle').getAttribute('aria-expanded'), 'true');
  assert(await page.locator('#bills-list').isVisible(), 'bills open');
  for (const id of ['solo', 'boutique', 'advanced']) {
    if (id !== 'solo') await page.locator('#sc-' + id).click();
    assert.equal(await page.locator('#sc-' + id).getAttribute('aria-selected'), 'true');
    assert(await bills.isVisible(), 'bills box hidden');
    assert.match(await bills.innerText(), /(Estimated|Est\.) monthly bills/i);
    assert.match(await bills.innerText(), /Sample figures/);
    const amounts = await bills.locator('li span:last-child').allInnerTexts();
    assert.equal(amounts.length, SCEN[id].rows, id + ' bill rows');
    assert.equal(amounts.reduce((t, x) => t + Number(x.replace(/[$,]/g, '')), 0), SCEN[id].bills, id + ' bills add up');
    assert.equal(await page.locator('#bills-total').textContent(), '$' + SCEN[id].bills.toLocaleString('en-US'));
    assert.equal(await head.textContent(), net(id, SCEN[id].v), id + ' starting number');
    assert.equal(await page.locator('#service-sliders-container [data-row]').count(), 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll on ' + id);
  }
  assert.doesNotMatch(await page.locator('#profits-card-root').innerText(), /laser|botox|filler/i, 'only treatments the app covers');

  // Boutique: one more facial a week, then one more again, until the bills are covered.
  await page.locator('#sc-boutique').click();
  const more = page.getByRole('button', {name: 'Increase Signature Facial'});
  await more.scrollIntoViewIfNeeded();
  await more.click();
  assert.equal(await head.textContent(), net('boutique', [3, 1, 1]));
  await more.click();
  assert.equal(await head.textContent(), net('boutique', [4, 1, 1]));
  assert.match(await head.textContent(), /^\+\$/, 'four facials a week covers the boutique sample bills');
  assert.match(await page.locator('#net-banner-pill').textContent(), /Bills covered/);

  // One real drag across a slider: it stays the same element under her finger and the card follows to the end.
  const range = page.getByRole('slider', {name: 'Hydro Facial visits'});
  const handle = await range.elementHandle();
  await range.scrollIntoViewIfNeeded();
  // Build 195: on phones the result stays in view while she drags.
  if (!desktop) { const bb = await head.boundingBox(); assert(bb.y >= 0 && bb.y < 200, 'result in view while dragging: ' + Math.round(bb.y)); }
  const box = await range.boundingBox();
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2);
  await page.mouse.down();
  for (let k = 1; k <= 12; k++) await page.mouse.move(box.x + box.width * (0.1 + 0.92 * k / 12), box.y + box.height / 2);
  await page.mouse.up();
  assert.equal(await handle.evaluate(e => e.isConnected), true, 'the slider was replaced mid-drag');
  assert.equal(await range.inputValue(), '10');
  assert.equal(await head.textContent(), net('boutique', [4, 10, 1]));
  assert(box.height >= 24, 'slider touch area: ' + box.height);

  // Desktop: the road to opening shows its 7 milestones, and a tap shows what she decides there.
  if (width >= 1024) {
    assert.equal(await page.locator('.road-step').count(), 7);
    await page.locator('.road-step').nth(4).click();
    assert.match(await page.locator('#road-line').textContent(), /landlord/);
  } else assert.equal(await page.locator('.road-mini').isVisible(), false, 'the road waits for desktop');

  // Build 193: one decision connects to the next.
  await page.locator('#ch-signature').scrollIntoViewIfNeeded();
  await page.locator('#ch-signature').click();
  assert.equal(await page.locator('#ch-signature').getAttribute('aria-checked'), 'true');
  assert.equal(await page.locator('#ch-n').textContent(), '$100');
  assert.equal(await page.locator('#ch-gear').textContent(), 'None needed');
  await page.locator('#ch-hydro').click();
  assert.equal(await page.locator('#ch-n').textContent(), '$140');
  assert.equal(await page.locator('#ch-gear').textContent(), '+$1,999 est.');
  assert.match(await page.locator('#ch-name').textContent(), /Hydro Facial/);
  assert.equal(await page.locator('.pdf-toc li').count(), 6, 'the six plan parts, shown once in the PDF picture');
  assert.equal(await page.locator('#why-team').isVisible(), true, 'the founder draft stays off every host but test');
  assert.equal(await page.locator('#why-founder').isVisible(), false);
  assert.deepEqual(await visibleImages(), [], 'images that did not load in the new sections');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll in the new sections');

  // Month view names this month and its working days.
  await page.locator('#tf-btn-month').click();
  const now = new Date(), month = now.toLocaleDateString('en-US', {month: 'long'});
  let days = 0; for (let d = 1; d <= new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); d++) { const w = new Date(now.getFullYear(), now.getMonth(), d).getDay(); if (w && w < 6) days++; }
  assert.match(await page.locator('#working-days-label').textContent(), new RegExp('^' + days + ' working days in ' + month + ' · '));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll after changes');

  if (shots) {
    await page.reload(); await page.waitForLoadState('load');
    await page.screenshot({path: path.join(shots, 'start-' + width + '-full.png'), fullPage: true});
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = webkit ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  try {
    for (const width of [320, 375, 430, 820, 1280]) {
      await check(browser, width);
      console.log(width + ' px passed: no sideways scroll, images load, buy buttons carry ?src=, Profits card adds up, month view names ' + new Date().toLocaleDateString('en-US', {month: 'long'}) + '.');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

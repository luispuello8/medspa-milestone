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
  return (n >= 0 ? '+$' : '-$') + Math.abs(n).toLocaleString('en-US') + ' after known monthly costs';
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
  assert.match(await page.locator('h1').innerText(), /Before you sign a lease or buy a machine/);

  // Build 192: the calculator is the header; her questions come right after it.
  const order = await page.evaluate(() => [...document.querySelectorAll('main > section')].slice(0, 2).map(x => x.className));
  assert.match(order[0], /resp-hero-pad/, 'the hero with the calculator comes first');
  assert.match(order[1], /\bqs\b/, 'the questions come second');
  assert.equal(await page.locator('.qs h2').innerText(), 'Which question is keeping you stuck right now?');
  assert.equal(await page.locator('.qs-q').count(), 4);
  assert.equal(await page.locator('.qs-card:visible').count(), 1, 'one answer open at a time');
  const visibleImages = async () => {
    await page.evaluate(async () => { for (const i of document.images) if (i.offsetParent) { i.scrollIntoView(); await new Promise(r => setTimeout(r, 60)); } });
    await page.waitForFunction(() => [...document.images].filter(i => i.offsetParent).every(i => i.complete), null, {timeout: 8000}).catch(() => {});
    return page.locator('img').evaluateAll(list => list.filter(i => i.offsetParent && (!i.complete || !i.naturalWidth)).map(i => i.getAttribute('src')));
  };
  for (const id of ['landlord', 'safety', 'order', 'cost']) {
    await page.locator('#qs-t-' + id).click();
    assert.equal(await page.locator('#qs-t-' + id).getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('.qs-card:visible').count(), 1);
    assert(await page.locator('#qs-p-' + id).isVisible(), id + ' answer hidden');
    assert.deepEqual(await visibleImages(), [], 'images that did not load with ' + id + ' open');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll with ' + id + ' open');
  }
  await page.evaluate(() => window.scrollTo(0, 0));

  // Buy buttons: her source rides along to the free start.
  const hrefs = await page.locator('[data-buy]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  assert(hrefs.length >= 5, 'buy buttons: ' + hrefs.length);
  for (const h of hrefs) assert.equal(h, '/assessment?src=guide-suite-rental');

  // Each sample practice: its tab, its bills (always open, adding up to the total shown) and its starting number.
  const head = page.locator('#net-banner-headline'), bills = page.locator('#bills-box');
  assert.equal(await page.locator('.sc-tab').count(), 3);
  for (const id of ['solo', 'boutique', 'advanced']) {
    if (id !== 'solo') await page.locator('#sc-' + id).click();
    assert.equal(await page.locator('#sc-' + id).getAttribute('aria-selected'), 'true');
    assert(await bills.isVisible(), 'bills box hidden');
    assert.match(await bills.innerText(), /Estimated monthly bills/i);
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

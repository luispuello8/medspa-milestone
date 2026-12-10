// The /start landing page (Lu's Landing Page design, December 9, 2026; Build 186).
// At 320, 375, 430, 820 and 1280 px: no sideways scroll, no page errors, every buy button carries the clip or guide
// she came from (?src=) to the free start while STRIPE_LINK is empty, and the Profits card adds up the way the app's
// Money > Profits does (52/12 weeks a month, $3,000 of sample bills). SHOTS=dir saves full-page pictures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core'), webkit = process.env.ENGINE === 'webkit';
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';

// Worked out here, not read from the page: what is left after supplies and the $3,000 of bills.
const SAMPLE = [{price: 115, supplies: 15}, {price: 165, supplies: 25}, {price: 275, supplies: 35}];
function net(weekly) {
  const left = Math.round(SAMPLE.reduce((s, t, i) => s + weekly[i] * (52 / 12) * (t.price - t.supplies), 0));
  const n = left - 3000;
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

  // Build 191: her questions come first, right after the header, before the headline.
  const first = await page.evaluate(() => document.querySelector('main > section').className);
  assert.match(first, /\bqs\b/, 'the questions are the first section');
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

  // The estimated monthly bills are always open, and the bills listed add up to the $3,000 the card uses.
  const bills = page.locator('#bills-box');
  assert(await bills.isVisible(), 'bills box hidden');
  assert.match(await bills.innerText(), /Estimated monthly bills/i);
  const amounts = await bills.locator('li span:last-child').allInnerTexts();
  assert.equal(amounts.length, 6);
  assert.equal(amounts.reduce((t, a) => t + Number(a.replace(/[$,]/g, '')), 0), 3000);

  // The Profits card: the sample, then one more facial a week, then one more again.
  const head = page.locator('#net-banner-headline');
  assert.equal(await head.textContent(), net([2, 1, 1]));
  const more = page.getByRole('button', {name: 'Increase Signature Facial'});
  await more.scrollIntoViewIfNeeded();
  await more.click();
  assert.equal(await head.textContent(), net([3, 1, 1]));
  await more.click();
  assert.equal(await head.textContent(), net([4, 1, 1]));
  assert.match(await head.textContent(), /^\+\$/, 'four facials a week covers the sample bills');
  assert.match(await page.locator('#net-banner-pill').textContent(), /Bills covered/);

  // One real drag across a slider: it stays the same element under her finger and the card follows to the end.
  const range = page.getByRole('slider', {name: 'Glownar Hydro Facial visits'});
  const handle = await range.elementHandle();
  await range.scrollIntoViewIfNeeded();
  const box = await range.boundingBox();
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2);
  await page.mouse.down();
  for (let k = 1; k <= 12; k++) await page.mouse.move(box.x + box.width * (0.1 + 0.92 * k / 12), box.y + box.height / 2);
  await page.mouse.up();
  assert.equal(await handle.evaluate(e => e.isConnected), true, 'the slider was replaced mid-drag');
  assert.equal(await range.inputValue(), '10');
  assert.equal(await head.textContent(), net([4, 10, 1]));
  assert(box.height >= 24, 'slider touch area: ' + box.height);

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

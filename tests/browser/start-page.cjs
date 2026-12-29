// The /start landing page (Lu's Landing Page design, December 9, 2026; Builds 186 to 192; first screen redesigned in
// Builds 216 to 219: the calculator now sits in "Your numbers", under the dozen-places band).
// At 320, 375, 430, 820 and 1280 px: no sideways scroll, no page errors, every buy button is wired by buy-links.js
// (the free start with the clip or guide she came from, ?src=, on a host that does not sell), and for each sample practice (Solo suite,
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
// Build 230: a sample opens on the visits that cover its bills. Worked out here the same plain way: raise the
// visits one at a time, each to the first treatment that gets the month to zero or better, else in turn.
function startVisits(id) {
  const v = SCEN[id].v.slice(), n = v.length;
  const covered = w => !net(id, w).startsWith('-');
  for (let i = 0; i < 60 && !covered(v); i++) {
    let pick = i % n;
    for (let j = 0; j < n; j++) { const k = (i + j) % n, t = v.slice(); t[k]++; if (t[k] <= 12 && covered(t)) { pick = k; break; } }
    v[pick] = Math.min(12, v[pick] + 1);
  }
  return v;
}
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
    // Build 207: the worker serves the guides feed; with no live guide the library stays hidden.
    if (url.pathname === '/guides/feed.json') return r.fulfill({status: 200, contentType: 'application/json', body: '{"guides":[]}'});
    const file = path.join(assets, url.pathname === '/start' ? 'start.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto(origin + '/start?src=guide-suite-rental');
  await page.waitForLoadState('load');

  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll');
  assert.equal(await page.locator('h1').count(), 1);
  // Build 218 (the founder's picture): the headline sits on three lines, so "Let’s build" and "your business." may break.
  assert.match(await page.locator('h1').innerText(), /^You have the skills\.\s+Let’s build\s+your business\.$/);

  // Builds 216 to 219: the first screen sells the app, not the calculator: eyebrow, headline, price line, one buy button and
  // the three-phone tour. On a phone the buy button shows without scrolling and the header button waits until it
  // scrolls away (Build 193, kept).
  const phone = width < 640, desktop = width >= 1024;
  assert.match(await page.locator('.fs-eyebrow').textContent(), /opening app for estheticians/i);
  assert.equal(await page.locator('.fs-phones .fs-ph').count(), 3, 'the three-phone tour');
  if (phone) {
    const h1Lines = await page.locator('h1').evaluate(el => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
    assert(h1Lines <= 3, 'headline lines: ' + h1Lines);
    const heroBuy = await page.locator('[data-track="buy-hero"]').boundingBox();
    assert(heroBuy.y + heroBuy.height <= 812, 'hero buy button ends at ' + Math.round(heroBuy.y + heroBuy.height) + ' px');
    assert.equal(await page.locator('#top-buy').isVisible(), false, 'header button waits on a phone');
    await page.locator('[data-track="buy-hero"]').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 40));
    await page.waitForFunction(() => document.body.classList.contains('past-hero'));
    assert(await page.locator('#top-buy').isVisible(), 'header button after scrolling');
    await page.evaluate(() => window.scrollTo(0, 0));
  } else assert(await page.locator('#top-buy').isVisible(), 'header button');
  // Builds 276 and 340: Blog, App and Pricing sit in the top bar from a tablet up; on a phone they are in the footer. The logo goes home.
  assert.equal(await page.locator('.top-nav').isVisible(), !phone);
  assert.deepEqual(await page.locator('.top-nav a').evaluateAll(as => as.map(a => a.getAttribute('href'))), ['/guides', '/start', '/pricing']);
  assert.equal(await page.locator('a.top-home').getAttribute('href'), '/luis');
  assert.equal(await page.locator('a.top-home').isVisible(), true);
  // Build 213: one column at every width, the selling points under the card.
  assert.equal(await page.locator('.pts-top').isVisible(), false);
  assert.equal(await page.locator('.pts-under').isVisible(), true);

  // Build 216: the first screen (app tour), then the feeling (a dozen places), then the numbers (the calculator, moved
  // down from the first screen), then the real app to try, then the binder. Build 267 took the questions section out.
  const order = await page.evaluate(() => [...document.querySelectorAll('main > section')].slice(0, 5).map(x => x.id || x.className));
  assert.deepEqual(order, ['top', 'one-plan', 'numbers', 'try', 'take-home']);
  assert.equal(await page.locator('.qs, .qs-q, .qs-card').count(), 0, 'the questions section stays gone');
  // Builds 214 and 220: the dozen-places demo starts on the real app's My Road.
  assert.match(await page.locator('.dz-shot img').first().getAttribute('src'), /^\/images\/start\/plan\/road\.webp/);
  assert.equal(await page.locator('.dz-bit .dz-ico').count(), 6);
  const visibleImages = async () => {
    await page.evaluate(async () => { for (const i of document.images) if (i.offsetParent) { i.scrollIntoView(); await new Promise(r => setTimeout(r, 60)); } });
    await page.waitForFunction(() => [...document.images].filter(i => i.offsetParent).every(i => i.complete), null, {timeout: 8000}).catch(() => {});
    return page.locator('img').evaluateAll(list => list.filter(i => i.offsetParent && (!i.complete || !i.naturalWidth)).map(i => i.getAttribute('src')));
  };
  assert.deepEqual(await visibleImages(), [], 'images that did not load');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll');
  await page.evaluate(() => window.scrollTo(0, 0));

  assert.equal(await page.locator('.sim, .bridge').count(), 0, 'no drawn copies of the app');

  // Buy buttons: her source rides along to the free start.
  const hrefs = await page.locator('[data-buy]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  assert(hrefs.length >= 5, 'buy buttons: ' + hrefs.length);
  for (const h of hrefs) assert.equal(h, '/assessment?src=guide-suite-rental');

  // Each sample practice: its tab, its bills (always open, adding up to the total shown) and its starting number.
  const head = page.locator('#net-banner-headline'), bills = page.locator('#bills-box');
  assert.equal(await page.locator('.sc-tab').count(), 3);
  // Build 216: the calculator is the "Your numbers" section now, below the first screen. Build 230: it opens on the visits
  // that cover the bills, and the hint under the profit says so (Build 196's short phone hint went with that rewrite).
  await page.locator('#numbers').scrollIntoViewIfNeeded();
  assert(await page.locator('#net-banner-pill').isVisible(), 'slider hint shows');
  assert.match(await page.locator('#net-banner-pill').textContent(), phone ? /^✓ 4 visits a week cover your bills$/ : /^✓ 4 visits a week cover your bills\. Drag a slider to see more\.$/);
  // The bills fold into one row; a tap opens them (Build 231: the answer cards are gone, the row is the way in).
  assert.equal(await page.locator('#bills-toggle').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#bills-list').isVisible(), false, 'bills folded');
  await page.locator('#bills-toggle').click();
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
    const start = startVisits(id), startTotal = start.reduce((t, x) => t + x, 0);
    assert.equal(await head.textContent(), net(id, start), id + ' starting number');
    assert(!(await head.textContent()).startsWith('-'), id + ' opens with its bills covered');
    assert.match(await page.locator('#net-banner-pill').textContent(), new RegExp('^✓ ' + startTotal + ' visits a week cover your bills'), id + ' starting visits');
    assert.equal(await page.locator('#service-sliders-container [data-row]').count(), 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll on ' + id);
  }
  assert.doesNotMatch(await page.locator('#profits-card-root').innerText(), /laser|botox|filler/i, 'only treatments the app covers');

  // Boutique opens covered (Build 230). One facial fewer a week turns the month rose and says how much is missing;
  // one more brings it back, then one more again keeps it covered.
  await page.locator('#sc-boutique').click();
  const bStart = startVisits('boutique');
  const fewer = page.getByRole('button', {name: 'Decrease Signature Facial'}), more = page.getByRole('button', {name: 'Increase Signature Facial'});
  await more.scrollIntoViewIfNeeded();
  await fewer.click();
  const short = [bStart[0] - 1, bStart[1], bStart[2]];
  assert.equal(await head.textContent(), net('boutique', short));
  assert.match(await head.textContent(), /^-\$/, 'one facial fewer leaves the boutique bills uncovered');
  assert.match(await page.locator('#net-banner-pill').textContent(), phone ? /^Need [\d,]+ more a month$/ : /^Need [\d,]+ more a month to cover your bills$/);
  await more.click();
  assert.equal(await head.textContent(), net('boutique', bStart));
  assert.match(await head.textContent(), /^\+\$/, 'the boutique sample bills are covered again');
  assert.match(await page.locator('#net-banner-pill').textContent(), /Bills covered/);
  await more.click();
  assert.equal(await head.textContent(), net('boutique', [bStart[0] + 1, bStart[1], bStart[2]]));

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
  assert.equal(await head.textContent(), net('boutique', [bStart[0] + 1, 10, bStart[2]]));
  assert(box.height >= 24, 'slider touch area: ' + box.height);

  // Build 213: one column at every width, like the phone; the small road card is not shown.
  assert.equal(await page.locator('.road-mini').isVisible(), false);

  // The chain and the PDF picture left the page in Build 208.
  assert.equal(await page.locator('#why-team').isVisible(), true, 'the founder draft stays off every host but test');
  assert.equal(await page.locator('#why-founder').isVisible(), false);
  assert.deepEqual(await visibleImages(), [], 'images that did not load in the new sections');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll in the new sections');

  // Month view names this month and its working days.
  await page.locator('#tf-btn-month').click();
  const now = new Date(), month = now.toLocaleDateString('en-US', {month: 'long'});
  let days = 0; for (let d = 1; d <= new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); d++) { const w = new Date(now.getFullYear(), now.getMonth(), d).getDay(); if (w && w < 6) days++; }
  // Build 230: the total she plans is the big number (#pv-num); the label beside it names the unit and this month's working days.
  assert.equal(await page.locator('#working-days-label').textContent(), 'visits a month · ' + days + ' working days in ' + month);
  assert.equal(await page.locator('#pv-num').textContent(), String(Math.round((bStart[0] + 1 + 10 + bStart[2]) * 52 / 12)), 'visits a month');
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

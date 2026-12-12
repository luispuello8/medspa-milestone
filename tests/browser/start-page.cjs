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
  solo: {s: [[115, 15], [95, 10], [125, 18]], v: [2, 1, 1], rows: 7, bills: 1513},
  boutique: {s: [[115, 15], [165, 25], [140, 20]], v: [2, 2, 1], rows: 8, bills: 2482},
  advanced: {s: [[185, 25], [300, 35], [125, 15]], v: [3, 2, 1], rows: 10, bills: 4297}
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
    if (url.origin !== origin) return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? r.fulfill({contentType:'text/css',body:''}) : r.abort();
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
  assert.match(await page.locator('h1').innerText().then(t => t.replace(/\s+/g, ' ')), /^You have the skills\.\s+Let’s build your business\.$/);

  // The app tour now leads. The calculator follows One plan, with a dedicated anchor.
  const phone = width < 640, desktop = width >= 1024;
  const hero = page.locator('[data-track="buy-hero"]');
  assert((await hero.boundingBox()).y < 812, 'first purchase button within reach');
  await page.locator('#fs-ctl [aria-label="Show My Suite"]').click();
  assert.equal(await page.locator('#fs-ctl [aria-label="Show My Suite"]').getAttribute('aria-current'),'true');
  if (phone) {
    assert.equal(await page.locator('#top-buy').isVisible(), false, 'header button waits on a phone');
    await page.locator('#numbers').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.body.classList.contains('past-hero'));
    assert(await page.locator('#top-buy').isVisible(), 'header button after scrolling');
    await page.evaluate(() => window.scrollTo(0, 0));
  } else assert(await page.locator('#top-buy').isVisible(), 'header button');
  assert.deepEqual(await page.locator('main > section').evaluateAll(els=>els.slice(0,5).map(x=>x.id || x.className)),
    ['top','one-plan','numbers','try','qs']);
  assert.match(await page.locator('#net-banner-pill').textContent(), /4 visits a week/i);
  // Build 214: Lu's header stays on the questions.
  assert.match(await page.locator('.qs h2').innerText().then(t => t.replace(/\s+/g, ' ')), /^You learned how to treat clients\.\s+But who taught you how to open your own business\?$/);
  // Build 214: everything in one plan is the real app's My Road.
  assert.deepEqual(await page.locator('.dz-shot img').evaluateAll(list=>list.map(i=>new URL(i.src).pathname)),
    ['road','picked','today'].map(name=>'/images/start/plan/'+name+'.webp'));
  assert.equal(await page.locator('.dz-bit .dz-ico').count(), 6);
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
    // Build 195, and Build 213 on laptops too: the answer opens right under its question, the real app screen before the button.
    assert.equal(await page.locator('#qs-p-' + id).evaluate(p => p.previousElementSibling.id), 'qs-t-' + id);
    const [shot, buy] = await Promise.all([page.locator('#qs-p-' + id + ' .qs-shot img').boundingBox(), page.locator('#qs-p-' + id + ' .qs-buy').boundingBox()]);
    assert(shot.y < buy.y, 'app screen before the button');
    assert.equal(await page.locator('.qs-card:visible').count(), 1);
    assert(await page.locator('#qs-p-' + id).isVisible(), id + ' answer hidden');
    assert.deepEqual(await visibleImages(), [], 'images that did not load with ' + id + ' open');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll with ' + id + ' open');
  }
  await page.evaluate(() => window.scrollTo(0, 0));

  // Build 213 (Lu: "everything they see is actually what they get"): each answer shows the real app's own screen.
  assert.deepEqual(await page.locator('.qs-shot img').evaluateAll(l => l.map(i => i.getAttribute('src'))),
    ['/images/start/app-to-open.webp', '/images/start/app-suite-b.webp', '/images/start/app-safety.webp', '/images/start/app-today.webp']);
  assert.equal(await page.locator('.sim, .bridge').count(), 0, 'no drawn copies of the app');

  // Buy buttons: her source rides along to the free start.
  const hrefs = await page.locator('[data-buy]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  assert(hrefs.length >= 5, 'buy buttons: ' + hrefs.length);
  for (const h of hrefs) assert.equal(h, '/assessment?src=guide-suite-rental');

  // Each sample practice: its tab, its bills (always open, adding up to the total shown) and its starting number.
  const head = page.locator('#net-banner-headline'), bills = page.locator('#bills-box');
  assert.equal(await page.locator('.sc-tab').count(), 3);
  // The bills fold into one row; a tap opens them. Build 211: laptops fold them too, opened from + N more in the header.
  assert.equal(await page.locator('#bills-toggle').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#bills-more').evaluate(el=>el.getBoundingClientRect().height>0), false, 'bills folded');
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
    assert.equal(await head.textContent(), net(id, SCEN[id].v), id + ' starting number');
    assert.equal(await page.locator('#service-sliders-container [data-row]').count(), 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll on ' + id);
  }
  assert.doesNotMatch(await page.locator('#profits-card-root').innerText(), /laser|botox|filler/i, 'only treatments the app covers');

  // Boutique: one more facial a week, then one more again, and check the change in the monthly result.
  await page.locator('#sc-boutique').click();
  const more = page.getByRole('button', {name: 'Increase Signature Facial'});
  await more.scrollIntoViewIfNeeded();
  await more.click();
  assert.equal(await head.textContent(), net('boutique', [3, 2, 1]));
  await more.click();
  assert.equal(await head.textContent(), net('boutique', [4, 2, 1]));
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
  assert.equal(await range.inputValue(), '12');
  assert.equal(await head.textContent(), net('boutique', [4, 12, 1]));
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
  assert.match(await page.locator('#working-days-label').textContent(), new RegExp('^visits a month · ' + days + ' working days in ' + month + '$'));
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

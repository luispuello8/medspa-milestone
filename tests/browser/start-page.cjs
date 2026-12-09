// The sales page at /start (docs/mockups/start-page-b/README.md, approved by the founder on December 8, 2026).
// Checks at 375, 430 and 1280 px: no sideways scroll, no em dash, every buy button reads "Build my opening plan" with
// $89 and opens /assessment?src=... while STRIPE_LINK is empty, the comparison is a real table, the bottom buy bar
// shows once the hero button scrolls away, the engine loads only near the calculator, and the calculator's figures
// are the engine's own (G.profits on the same sample plan, worked out here in Node). SHOTS=dir saves pictures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';

/* The same sample plan the page builds, made here with the same engine writes, so the expected figures come from
   the engine and never from this test. */
function expected() {
  const G = require(path.join(assets, 'launch-guide.js'));
  const K = require(path.join(assets, 'launch-guide-knowledge.js'));
  require(path.join(assets, 'launch-guide-parts.js'));
  const D = '2026-12-03';
  const answers = {blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: []};
  const input = p => ({knowledge: K, asOf: D, progress: p, answers});
  let p = G.begin({openingDate: G.addDays(D, 98)}, D);
  p = G.setIntent(p, K, 'skin', 'open', D);
  p = G.setApproaches(p, K, 'skin', ['hands-on'], D);
  p = G.saveVision(p, K, D, 'know');
  p = G.setOffering(p, K, {name: 'Signature facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:signature', minutes: 60, amount: 95, status: 'ready'}, D);
  const facial = G.build(input(p)).money.verified.visit.treatments[0].id;
  p = G.setSupplyCost(p, K, facial, 18);
  for (const group of G.build(input(p)).money.board.monthly.groups) for (const line of group.lines) p = G.setCost(p, K, line.id, {kind: 'quote', amount: line.id === 'cost:rent' ? 1200 : 0}, D);
  const g = G.build(input(p));
  const usd = n => (n < 0 && Math.round(Math.abs(n)) ? '−$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US');
  return (price, perWeek) => {
    const r = G.profits(g, {perWeek, edits: {[facial]: {amount: price}}});
    return {month: usd(r.profit) + ' estimated monthly profit', visit: 'Each visit leaves you ' + usd(r.leavesPerVisit) + ' after supplies.',
      basis: 'Sample: ' + usd(r.treatments[0].supplies) + ' of supplies a visit and ' + usd(r.fixedMonthly) + ' of bills a month.'};
  };
}

async function check(browser, width, want) {
  const page = await browser.newPage({viewport: {width, height: width >= 1000 ? 900 : 812}, hasTouch: width < 1000, deviceScaleFactor: shots ? 2 : 1});
  const errors = [], engine = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(8000);
  const origin = 'https://start.test';
  await page.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.origin !== origin) return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? r.continue() : r.abort();
    if (/^\/launch-guide/.test(url.pathname)) engine.push(url.pathname);
    const file = path.join(assets, url.pathname === '/start' ? 'start.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto(origin + '/start?src=reel_dec9');
  await page.waitForLoadState('load');

  const layout = await page.evaluate(() => {
    const hero = document.querySelector('.hero').getBoundingClientRect();
    const plan = document.querySelector('.plan-section').getBoundingClientRect();
    return {
      heroRight: hero.right, heroBottom: hero.bottom, planLeft: plan.left, planTop: plan.top,
      calculatorNear: document.querySelector('#calc').getBoundingClientRect().top <= innerHeight + 400
    };
  });
  if (width >= 1000) assert(layout.planLeft >= layout.heroRight && layout.planTop < layout.heroBottom, 'desktop offer and product preview sit side by side');
  else assert(layout.planTop >= layout.heroBottom - 1, 'the mobile and tablet preview follows the offer');
  if (!layout.calculatorNear) assert.deepEqual(engine, [], 'engine loaded before the calculator was near the viewport');

  // No sideways scroll, no em dash in what she reads or hears.
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'sideways scroll');
  const text = await page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label],[alt]')].map(e => (e.getAttribute('aria-label') || '') + (e.getAttribute('alt') || '')).join(' '));
  assert(!/—/.test(text), 'em dash on the page');
  const html = fs.readFileSync(path.join(assets, 'start.html'), 'utf8');
  assert(!/—/.test(html), 'em dash in start.html');

  // Every buy button: the approved words, $89, and the assessment with her source while checkout is not live.
  const buys = await page.locator('[data-buy]').evaluateAll(as => as.map(a => ({text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})));
  assert(buys.length >= 5, 'buy buttons: ' + buys.length);
  for (const b of buys) {
    assert.equal(b.text, 'Build my opening plan $89');
    assert.equal(b.href, '/assessment?src=reel_dec9');
  }

  // The sections, in the spec's order.
  const heads = await page.locator('main h1, main h2').allInnerTexts();
  assert.deepEqual(heads.map(h => h.trim()), [
    'Before you spend thousands opening your own spa, spend $89 making a plan.',
    'See how your decisions come together.',
    'Try a facial and see what each visit leaves',
    'Check a suite before you sign.',
    'Everything you get for $89',
    'Get started in minutes.',
    'More than a template.',
    'Opening your own business shouldn\'t mean figuring everything out alone.',
    'Questions',
    'Open with a plan, not a guess.'
  ]);
  assert.equal(await page.locator('.list li').count(), 10);
  assert.equal(await page.locator('[aria-labelledby=faq] details').count(), 7);

  // The comparison is a real table: header cells, and a dash that says "Not included".
  assert.equal(await page.locator('.cmp table thead th[scope=col]').count(), 3);
  assert.equal(await page.locator('.cmp table tbody th[scope=row]').count(), 8);
  assert.equal(await page.locator('.cmp [aria-label="Not included"]').count(), 7);
  assert.equal(await page.locator('.cmp [aria-label="Included"]').count(), 9);

  // Every image has its size set; everything after the first screen waits to load.
  const imgs = await page.locator('main img').evaluateAll(list => list.map(i => ({w: i.getAttribute('width'), h: i.getAttribute('height'), lazy: i.getAttribute('loading'), src: i.getAttribute('src')})));
  for (const i of imgs) { assert(i.w && i.h, 'size on ' + i.src); assert.equal(i.lazy, 'lazy', i.src); assert(/\.webp$/.test(i.src), i.src); }

  // The bottom buy bar shows once the hero button has scrolled away.
  assert.equal(await page.locator('#dock').getAttribute('aria-hidden'), 'true');
  await page.locator('#calc').evaluate(el => el.scrollIntoView({block:'start'}));
  await page.waitForFunction(() => document.getElementById('dock').classList.contains('show'));

  // The calculator: the engine's figures for the sample, then for her own numbers.
  const month = page.locator('#calc-month'), visit = page.locator('#calc-visit'), basis = page.locator('#calc-basis');
  let w = want(95, 6);
  await page.waitForFunction(t => document.getElementById('calc-month').textContent === t, w.month);
  assert.equal(await visit.textContent(), w.visit);
  assert.equal(await basis.textContent(), w.basis);
  assert(engine.length === 3, 'engine files: ' + engine.join(', '));
  if (shots) await page.screenshot({path: path.join(shots, 'calc-' + width + '.png'), clip: await page.locator('.demo').boundingBox().then(b => ({x: 0, y: b.y, width, height: b.height + 60}))});
  const price = page.locator('#calc-price'), clients = page.locator('#calc-clients');
  await price.fill('120');
  w = want(120, 6);
  assert.equal(await month.textContent(), w.month);
  assert.equal(await visit.textContent(), w.visit);
  await clients.fill('10');
  w = want(120, 10);
  assert.equal(await month.textContent(), w.month);
  await clients.fill('0');
  w = want(120, 0);
  assert.equal(await month.textContent(), w.month);
  assert(/^−\$/.test(w.month), 'a month with no clients shows the bills as a loss: ' + w.month);
  await price.fill('');
  assert.equal(await month.textContent(), 'Type your facial price');
  await price.fill('$1,000');
  await clients.fill('abc');
  assert.equal(await month.textContent(), 'Type your clients per week');
  await clients.fill('6');
  w = want(1000, 6);
  assert.equal(await month.textContent(), w.month);
  // Enter does not leave the page.
  await clients.press('Enter');
  assert.equal(new URL(page.url()).pathname, '/start');

  // Change the treatment through its real controls and carry its own inputs into Money.
  const supplies = page.getByLabel('Supplies per visit'), list = page.locator('#sample-items');
  assert.match(await list.innerText(), /HydraCalm Mask/);
  await page.getByRole('radio', {name:'Hydro facial'}).check();
  assert.match(await list.innerText(), /Glownar TruHydro/);
  assert.match(await list.innerText(), /Supplier quote needed/);
  assert.match(await list.getByRole('link').innerText(), /\$2,950 listed/);
  assert(!/HydraCalm/.test(await list.innerText()));
  assert.equal(await month.textContent(), 'Enter supply cost per visit');
  await price.fill('120'); await supplies.fill('18');
  assert.equal(await month.textContent(), want(120, 6).month);
  await supplies.fill('0'); assert.match(await visit.textContent(), /\$120 after supplies/);
  await page.getByRole('radio', {name:'Signature facial'}).check();
  assert.equal(await price.inputValue(), '$1,000'); assert.equal(await supplies.inputValue(), '18');
  assert.match(await list.innerText(), /HydraCalm/);
  assert.equal(engine.length, 3, 'switching samples reuses the same engine');
  // Compare two independent suite tours. No user plan or storage is involved.
  const suite = page.locator('.sc'), tally = page.locator('#sc-tally');
  await suite.locator('summary').click();
  await page.getByLabel('Where is it?').fill('Example A');
  await suite.getByRole('button', {name:'Hydro facials', exact:true}).click();
  await suite.getByRole('button', {name:'I pay', exact:true}).click();
  assert.match(await tally.locator('p').first().innerText(), /1 extra cost/);
  await suite.getByRole('button', {name:'Suite B', exact:true}).click();
  assert.equal(await page.getByLabel('Where is it?').inputValue(), '');
  assert.equal(await page.locator('#sc-map').isVisible(), false);
  assert.equal(await suite.getByRole('button', {name:'I pay', exact:true}).count(), 0);
  await suite.getByRole('button', {name:'I have both numbers'}).click();
  assert.match(await tally.locator('p').last().innerText(), /4 still to ask/);
  await suite.getByRole('button', {name:'Suite A', exact:true}).click();
  assert.equal(await page.getByLabel('Where is it?').inputValue(), 'Example A');
  assert.match(await page.locator('#sc-map').getAttribute('href'), /query=Example%20A$/);
  assert.equal(await suite.getByRole('button', {name:'I pay', exact:true}).getAttribute('aria-pressed'), 'true');
  await suite.getByRole('button', {name:'I pay', exact:true}).click();
  assert(!/extra cost/.test(await tally.locator('p').first().innerText()));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await suite.locator('summary').click();

  // The questions open.
  const q = page.locator('details').filter({hasText: 'How long do I keep access?'});
  await q.locator('summary').click();
  assert.match(await q.innerText(), /12 months from the day you pay\. One payment, no subscription\./);

  if (shots) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('details[open] summary').click();
    await price.fill('95'); await clients.fill('6');
    await page.screenshot({path: path.join(shots, 'start-' + width + '-full.png'), fullPage: true});
  }
  await page.reload();
  await page.locator("#calc").scrollIntoViewIfNeeded();
  await page.waitForFunction(t => document.getElementById("calc-month").textContent === t, want(95, 6).month);
  await suite.locator("summary").click();
  assert.equal(await page.getByLabel("Where is it?").inputValue(), "");
  assert.equal(await suite.getByRole("button", {name:"Suite A",exact:true}).getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const want = expected();
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  try {
    for (const width of [320, 375, 390, 430, 820, 1000, 1280, 1440]) {
      await check(browser, width, want);
      console.log(width + ' px passed: sections in order, buy buttons to /assessment?src=, no sideways scroll, no em dash, real table, bottom bar, engine loads near the calculator, calculator equals G.profits.');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

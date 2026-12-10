/* Build 182 (the founder, December 9: "finish my suite", after the My Suite & Opening Binder studio): the top of My Suite.
    1. Ember's one line: the one thing worth doing next across Safety, Inventory and Suppliers, with one quiet button
       that opens that part (Inventory opens on Still need).
    2. Where you stand: three tiles, one per part, with how far she is (checks or questions left, things still needed,
       supplier accounts open and pending). The tiles are the switch between the parts; there is no second row of pills.
    3. The tiles follow her answers: a supplier marked Yes or Pending changes the Suppliers tile at once.
   375 x 812 (MM_WIDTH=320 runs it narrow), touch on; the walk pauses 520 ms between taps (tap-guard.js).
   ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site. MM_SHOT_DIR=<dir> saves the pictures. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.MM_SHOT_DIR || '';
const W = Number(process.env.MM_WIDTH || 375);

// Her menu, and three skincare lines picked in Services: each brings its supplier.
const founder = f => f.G.setPreference(f.menu(), f.K, 'skincare', {brands: ['brand:circadia', 'brand:face-reality', 'brand:skin-script']}, f.D);

async function open(browser, f) {
  const page = await browser.newPage({viewport: {width: W, height: 812}, reducedMotion: 'reduce', hasTouch: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    if (u.pathname.startsWith('/api/')) return r.fulfill({status: 401, json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan: founder(f), answers: f.A({})});
  await page.reload();
  page.tap = async loc => { await loc.tap(); await page.waitForTimeout(520); };
  page.tile = id => page.locator('#stage .su-tile[data-id=' + id + ']');
  page.says = async id => ((await page.tile(id).locator('small').count()) ? (await page.tile(id).locator('small').innerText()).trim() : '');
  page.shot = async name => { if (shots) { await page.waitForTimeout(250); await page.screenshot({path: path.join(shots, name + '-' + W + '.png')}); } };
  return page;
}

async function walk(browser, f) {
  const page = await open(browser, f);
  await page.tap(page.locator('nav [data-v=suite]'));
  await page.locator('#stage .su-stand').waitFor();
  const counts = await page.evaluate(() => { const g = MMCompanionHost.guide(), s = MMConnected.suiteCounts(g), names = MMConnected.supplierNames(g); return {need: s.items.total - s.items.have, total: s.items.total, safety: s.safety.text, suppliers: names.length}; });
  assert.ok(counts.need > 0 && counts.suppliers === 4, JSON.stringify(counts));

  // 2. Where you stand: three tiles with real counts; they are the switch, and no pill row is left.
  assert.deepEqual(await page.locator('#stage .su-tile').evaluateAll(els => els.map(e => e.dataset.id)), ['safety', 'inventory', 'suppliers']);
  assert.equal(await page.locator('#stage .su-panes, #stage [data-category-filter][aria-label="My Suite"]').count(), 0, 'no second row of pills');
  assert.equal(await page.says('safety'), counts.safety);
  assert.equal(await page.says('inventory'), counts.need + ' still needed');
  assert.equal(await page.says('suppliers'), '0 of 4 open');
  const fit = await page.evaluate(() => ({cut: [...document.querySelectorAll('#stage .su-tile :is(strong, small), #stage .su-ember p')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), wide: document.documentElement.scrollWidth - innerWidth}));
  assert.deepEqual(fit, {cut: [], wide: 0}, 'everything reads whole at ' + W + ' px');

  // 1. Ember's one line, with one quiet button (Safety keeps its one filled button).
  const ember = page.locator('#stage .su-ember');
  assert.equal(await ember.count(), 1);
  assert.match(await ember.locator('p').innerText(), new RegExp('^' + counts.need + ' things still to get for your room\\.'));
  await page.tap(page.locator('nav [data-v=suite]'));
  await page.tap(page.tile('safety'));
  await page.shot('182-suite-top');
  assert.equal(await page.locator('#stage .su-ember button').evaluate(b => getComputedStyle(b).backgroundColor), 'rgba(0, 0, 0, 0)', 'a quiet button');
  await page.tap(ember.getByRole('button', {name: /See what is left/}));
  assert.equal(await page.tile('inventory').getAttribute('aria-pressed'), 'true', 'it opens Inventory');
  assert.equal(await page.locator('#stage [data-suite-inventory] [data-oi-filter=need]').getAttribute('aria-pressed'), 'true', 'on Still need');
  await page.shot('182-still-need');

  // 3. The Suppliers tile follows her answers.
  await page.tap(page.tile('suppliers'));
  await page.locator('#stage [data-suite-pane=suppliers] .su-row').first().waitFor();
  const pill = (target, state) => page.locator('#stage [data-cx=supplierAccount][data-id="' + target + '"][data-state=' + state + ']');
  await page.tap(pill('brand:circadia', 'yes'));
  assert.equal(await page.says('suppliers'), '1 of 4 open');
  await page.tap(pill('brand:face-reality', 'pending'));
  assert.equal(await page.says('suppliers'), '1 of 4 open · 1 pending');
  assert.equal(await page.tile('suppliers').getAttribute('aria-pressed'), 'true');
  await page.shot('182-suppliers');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await walk(browser, f);
    console.log(engine + ' ' + W + 'px: My Suite opens with Ember\'s one line and Where you stand; the tiles switch the parts and follow her answers');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

/* Build 179 (the founder, December 9):
    1. Inventory: "finish thumbnails". Every row has a picture: the room photos, the seven drawn in code, and each vision
       product in its Services picture (a photo or our own bottle). No row shows the old ◇.
    2. Inventory: "remove show fewer or more and let the user filter out". Every row shows; Still need narrows the list.
    3. Profits: "everything should always be saving". No "Like these numbers?" card; a price saves to My Menu as she
       leaves the field, and Undo takes it back.
    4. Today: "remove my suite from home page after my suite is done". The card shows while her suite has work left
       and leaves Home once it is done; the My Suite tab stays on the bar.
   375 x 812 (MM_WIDTH=320 runs it narrow, 1024 wide), touch on; the walk pauses 520 ms between taps (tap-guard.js).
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

// Her menu (it uses a Christina product), and three skincare lines picked in Services: each brings its supplier.
function founder(f) {
  const {G, K, D} = f;
  return G.setPreference(f.menu(), K, 'skincare', {brands: ['brand:circadia', 'brand:face-reality', 'brand:skin-script']}, D);
}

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
  page.suppliers = async () => {
    await page.tap(page.locator('nav [data-v=suite]'));
    await page.tap(page.locator('[data-cx=suitePane][data-id=suppliers]'));
    await page.locator('#stage [data-suite-pane=suppliers] .su-row').first().waitFor();
  };
  page.pill = (target, state) => page.locator('#stage [data-cx=supplierAccount][data-id="' + target + '"][data-state=' + state + ']');
  page.pressed = () => page.evaluate(() => [...document.querySelectorAll('#stage [data-cx=supplierAccount][aria-pressed=true]')].map(b => b.dataset.id + '=' + b.dataset.state).sort());
  page.shot = async name => { if (shots) { await page.waitForTimeout(300); await page.screenshot({path: path.join(shots, name + '.png'), fullPage: true}); } };
  return page;
}

async function walk(browser, f) {
  const page = await open(browser, f);
  // 1 and 2. Inventory: a picture on every row, every row shown, the filter narrows.
  await page.tap(page.locator('nav [data-v=suite]'));
  await page.tap(page.locator('[data-cx=suitePane][data-id=inventory]'));
  const inv = page.locator('#stage [data-suite-inventory]');
  await inv.locator('.oi-row').first().waitFor();
  const all = await inv.locator('.oi-row').count();
  assert.ok(all >= 15, 'every row shows: ' + all);
  assert.equal(await inv.locator('details').count(), 0, 'no Show more or Show fewer');
  assert.equal(await inv.locator('.oi-placeholder').count(), 0, 'no row without a picture');
  assert.equal(await inv.locator('.oi-row:not(:has(.oi-product-thumb, .oi-pic))').count(), 0, 'every row has a picture');
  const drawn = await inv.locator('.oi-row img[src$=".svg"]').evaluateAll(list => list.map(img => img.getAttribute('src')));
  for (const name of ['steamer', 'speaker', 'camera', 'tripod', 'video-light', 'phone-mic', 'overhead']) assert.ok(drawn.includes('/images/items/' + name + '.svg'), name + ' has its picture');
  assert.equal(await inv.locator('.oi-row[data-id="preset:gear_trash"] img').getAttribute('src'), '/images/industry/supplies/waste-bin.webp');
  assert.ok(await inv.locator('.oi-row[data-id^="vision:"] .oi-pic .mmv-picture').count() >= 3, 'vision products bring their Services picture');
  const broken = await inv.locator('.oi-row img').evaluateAll(list => list.filter(img => !img.complete || !img.naturalWidth).map(img => img.getAttribute('src')));
  assert.deepEqual(broken, [], 'every picture loads');
  const sizes = await inv.locator('.oi-row :is(.oi-product-thumb, .oi-pic)').evaluateAll(list => [...new Set(list.map(el => Math.round(el.getBoundingClientRect().width) + 'x' + Math.round(el.getBoundingClientRect().height)))]);
  assert.equal(sizes.length, 1, 'one picture size on every row: ' + sizes);
  const need = await page.evaluate(() => { const s = MMGuide.selectInventorySummary(MMCompanionHost.guide()); return s.items.filter(i => !i.hasItem && !i.optional).length; });
  const filter = inv.locator('[data-oi-filter=need]');
  if (await filter.isVisible()) await page.tap(filter);
  else { await page.tap(inv.locator('.oi-views .cf-more')); await page.tap(page.locator('.cf-pop').getByRole('button', {name: 'Still need', exact: true})); }
  await inv.locator('[data-oi-filter=need][aria-pressed=true]').waitFor({state: 'attached'});
  assert.equal(await inv.locator('.oi-row').count(), need, 'Still need narrows the list');
  assert.ok(need < all);
  await page.shot('179-inventory');

  // 3. Profits saves as she leaves the field.
  await page.tap(page.locator('nav [data-v=money]'));
  await page.tap(page.locator('.ml-tabs [data-id=profits]'));
  await page.locator('#pf-month-result').waitFor();
  assert.equal(await page.locator('#pf-save').count(), 0);
  assert.doesNotMatch(await page.locator('.ml-money').innerText(), /Like these numbers|Synced with My Menu/);
  const card = page.locator('.pf-card').first(), id = await card.locator('[data-pf=amount]').getAttribute('data-offer');
  const was = await page.evaluate(id => MMCompanionHost.guide().vision.offerings.find(o => o.id === id).amount, id);
  if (!await card.locator('.pc-edit').evaluate(d => d.open)) await page.tap(card.locator('.pc-edit > summary'));
  await card.locator('[data-pf=amount]').fill(String(was + 10));
  await card.locator('[data-pf=amount]').press('Enter');
  await page.waitForFunction(([id, n]) => MMCompanionHost.guide().vision.offerings.find(o => o.id === id).amount === n, [id, was + 10]);
  assert.match(await page.locator('.mm-toast').innerText(), /Saved to My Menu/);
  assert.ok(await page.locator('.pf-card').first().locator('.pc-edit').evaluate(d => d.open), 'her editor stays open');
  await page.shot('179-profits');
  await page.locator('.mm-toast').getByRole('button', {name: 'Undo'}).click();
  await page.waitForFunction(([id, n]) => MMCompanionHost.guide().vision.offerings.find(o => o.id === id).amount === n, [id, was]);
  await page.reload();
  await page.locator('nav [data-v=today]').waitFor();
  assert.equal(await page.evaluate(id => MMCompanionHost.guide().vision.offerings.find(o => o.id === id).amount, id), was, 'Undo is kept');

  // 4. The My Suite card: there while work is left, gone from Home once her suite is done.
  await page.tap(page.locator('nav [data-v=today]'));
  await page.locator('.tc-suite').waitFor();
  assert.equal(await page.evaluate(() => MMConnected.suiteDone(MMCompanionHost.guide())), false);
  // The rule itself: every item in hand, every record on file, every account open. One gap keeps the card.
  const rule = await page.evaluate(() => {
    const ui = MMConnected, real = {counts: ui.suiteCounts, names: ui.supplierNames, account: ui.supplierAccount};
    const g = JSON.parse(JSON.stringify(MMCompanionHost.guide())), c = g.safety.credentials;
    for (const i of [].concat(c.general?.items || [], c.services?.items || [])) i.done = true;
    const run = (have, accounts) => {
      ui.suiteCounts = () => ({safety: {lead: 'done'}, items: {have, total: 10}});
      ui.supplierNames = () => ['Circadia', 'Skin Script'];
      ui.supplierAccount = (x, target) => accounts[target] || '';
      try { return ui.suiteDone(g); } finally { Object.assign(ui, {suiteCounts: real.counts, supplierNames: real.names, supplierAccount: real.account}); }
    };
    const open = {'brand:circadia': 'yes', 'brand:skin-script': 'yes'};
    return [run(10, open), run(9, open), run(10, {'brand:circadia': 'yes', 'brand:skin-script': 'pending'})];
  });
  assert.deepEqual(rule, [true, false, false], 'done only when items, records and accounts are all done');
  await page.evaluate(() => { MMConnected.suiteDone = () => true; MMCompanionHost.refresh(); });
  await page.locator('.tc-suite').waitFor({state: 'detached'});
  assert.equal(await page.locator('nav [data-v=suite]').count(), 1, 'the My Suite tab stays on the bar');
  await page.shot('179-today-done');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await walk(browser, f);
    console.log(engine + ' ' + W + 'px: a picture on every Inventory row, no folds, the filter narrows; Profits saves as she leaves a field; the My Suite card leaves Home when done');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

/* Build 178: My Suite › Suppliers, "Account open?" No · Pending · Yes on every supplier (the founder, December 9:
   "we need to have an option yes no pending").
    1. Nothing is pressed until she says; the Vendors tag shows once, above the list, not on every row.
    2. One tap each: Pending shows its check-back day, Yes counts, the tally above says "1 open · 1 pending", and the
       application row names the open account. No is its own answer.
    3. A tap on the pressed one is Undo. What she said is still there after a reload.
    4. Nothing runs past the screen at this width.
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
  const pane = page.locator('#stage [data-suite-pane=suppliers]');
  await page.suppliers();
  // 1. Four suppliers (Christina from a product on her menu), nothing pressed, the Vendors tag once.
  const rows = pane.locator('.su-row');
  assert.deepEqual((await rows.locator('strong').allInnerTexts()).sort(), ['Christina', 'Circadia', 'Face Reality', 'Skin Script']);
  assert.deepEqual(await page.pressed(), [], 'not knowing is not No');
  assert.equal(await pane.locator('.su-tag').count(), 1, 'the milestone tag shows once');
  assert.equal(await pane.locator('.su-row .su-tag').count(), 0);
  for (const row of await rows.all()) {
    assert.match(await row.locator('.su-account').innerText(), /Account open\?\s*No\s*Pending\s*Yes/);
    for (const b of await row.locator('[data-cx=supplierAccount]').all()) assert.ok((await b.boundingBox()).height >= 36, 'a pill is big enough to tap');
  }
  await page.shot('suppliers-' + W + '-fresh');

  // 2. One tap each.
  await page.tap(page.pill('brand:face-reality', 'pending'));
  await page.tap(page.pill('brand:circadia', 'yes'));
  await page.tap(page.pill('brand:skin-script', 'no'));
  assert.deepEqual(await page.pressed(), ['brand:circadia=yes', 'brand:face-reality=pending', 'brand:skin-script=no']);
  const back = f.G.addDays(f.D, f.K.connect.sheet.check.weekDays);
  const pending = pane.locator('.su-row[data-supplier="brand:face-reality"] .su-check');
  assert.match(await pending.innerText(), /Waiting to hear back · Check in/);
  assert.equal(await pane.locator('.su-check').count(), 1, 'only Pending has a check-back line');
  assert.equal(await pane.locator('.su-head small').innerText(), '1 open · 1 pending');
  assert.match(await pane.innerText(), /Apply for your first supplier account\s*Account open: Circadia/);
  const step = () => page.evaluate(() => { const i = MMCompanionHost.guide().roadmap.items.find(x => x.id === 'step:sup-apply'); return [i.done, i.state, i.completionSource, i.followUps.map(x => x.date)]; });
  assert.deepEqual(await step(), [true, 'done', 'suppliers', [back]]);
  await page.shot('suppliers-' + W + '-answered');

  // 3. Undo, then a reload keeps the rest.
  await page.tap(page.pill('brand:circadia', 'yes'));
  assert.deepEqual(await page.pressed(), ['brand:face-reality=pending', 'brand:skin-script=no']);
  assert.deepEqual(await step(), [false, 'waiting', '', [back]]);
  assert.equal(await pane.locator('.su-head small').innerText(), '1 pending');
  await page.reload();
  await page.locator('nav [data-v=suite]').waitFor();
  await page.suppliers();
  assert.deepEqual(await page.pressed(), ['brand:face-reality=pending', 'brand:skin-script=no'], 'what she said stays after a reload');

  // 4. Nothing wider than the screen.
  const over = await page.evaluate(() => [...document.querySelectorAll('#stage [data-suite-pane=suppliers] *')].filter(el => el.getBoundingClientRect().right > innerWidth + 0.5).map(el => el.className || el.tagName).slice(0, 5));
  assert.deepEqual(over, [], 'nothing runs past the screen');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await walk(browser, f);
    console.log(engine + ' ' + W + 'px: Account open? No · Pending · Yes on each supplier, one tap, Undo, kept after a reload');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

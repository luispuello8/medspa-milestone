// Build 132: the founder's two checks, through the app's own save and reload, at phone size.
//  1. An unpaid bed marked "Suite provides" on her list: Opening essentials, the suite record and Money agree, and
//     Money shows $0. A bed she paid for stays hers.
//  2. Two of a product kept in "Backbar cabinet": there after a reload, on her device only.
// The two checks operate the visible Inventory editor, then reload and verify Money and privacy.
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
//   SHOTS=<folder>     save a screenshot per check
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.SHOTS || '';
const BED = 'preset:gear_bed', PRODUCT = 'vision:prod:face-reality-ultra-gentle-cleanser';

// A sealed menu, Suite A passed over, Suite B chosen for opening and providing nothing yet.
function founder(f, paidBed) {
  const {G, K, D} = f, sync = p => G.syncOpeningInventory(f.input(p));
  let p = G.recordSuiteTerms(f.lockedMenu(), K, 's1', {name: 'Suite A', rent: 1450, picked: true}, D, 'Chose Suite A for opening');
  p = G.saveSuiteRecord(p, K, 's2', {name: 'Suite B'}, D);
  p = G.recordSuiteTerms(p, K, 's2', {name: 'Suite B', rent: 1300}, D);
  p = sync(G.chooseSuite(p, K, 's2', D));
  return paidBed ? G.updateOpeningInventory(f.input(p), BED, {whereStatus: 'ordered', confirmedPrice: 520, paid: true}) : p;
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit'
    ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce'}
    : {viewport: {width: 375, height: 812}, hasTouch: true, deviceScaleFactor: shots ? 2 : 1, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [], sent = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { const body = r.postData(); if (body) sent.push(r.url() + ' ' + body); });
  page.setDefaultTimeout(live ? 15000 : 8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const shot = async name => { if (shots) { await page.waitForTimeout(250); await page.screenshot({path: path.join(shots, 'suite-spot-' + engine + '-' + name + '.png')}); } };
  const text = async loc => (await loc.innerText()).replace(/\s+/g, ' ').trim();
  const closeAll = async () => { for (let i = 0; i < 4 && await page.locator('.c-layer.is-open').count(); i++) { await page.locator('.c-layer.is-open').last().locator('.cx-close').first().click(); await page.waitForTimeout(500); } };
  const nav = async id => { await page.locator('nav [data-v=' + id + ']').click(); await page.waitForTimeout(250); };
  const row = id => page.evaluate(id => {
    const g = MMCompanionHost.guide(), i = MMGuide.selectInventorySummary(g).items.find(x => x.id === id);
    const l = g.money.board.setup.groups.flatMap(x => x.lines).find(x => x.sourceEntityId === id);
    return {status: i.status, place: i.place, provided: i.provided, option: i.suiteOption, quantity: i.quantity ?? null, spot: i.spot, money: l ? [l.amount, l.note || ''] : null};
  }, id);
  const save = (id, patch) => page.evaluate(({id, patch}) => { MMCompanionHost.editInventory(id, patch); MMCompanionHost.refresh(); }, {id, patch});
  const seed = async plan => {
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Ruby', guide: plan, answers}));
    }, {plan, answers: f.A()});
    await page.reload();
    await page.locator('nav [data-v=today]').waitFor();
  };
  const inventory = async () => {
    await nav('today');
    const tab = page.locator('[data-cx=todayPeriod][data-id=today]');
    if (await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
    await page.locator('[data-cx=todayInventory]').click();
    const inv = page.locator('.c-layer.is-open [data-inventory]');
    await inv.waitFor();
    const more = inv.locator('[data-list=gear]');
    if (await more.count() && !(await more.evaluate(el => el.open))) await more.locator('summary').click();
    return inv;
  };

  try {
    await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
    if (!live) await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
      if (u.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    await seed(founder(f, false));

    // ------------------------------------------------ 1. A suite-provided bed at $0
    let bed = await row(BED);
    assert.deepEqual([bed.status, bed.option, bed.money[0]], ['still_need', {state: 'off'}, 479], 'the bed starts on her list, with its estimate');
    let editorList=await inventory();
    await editorList.locator('[data-id="'+BED+'"]').click();
    await page.getByRole('radio',{name:'Suite provides',exact:true}).check();
    await shot('1-edit');
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});
    await closeAll();
    bed = await row(BED);
    assert.deepEqual([bed.status, bed.place, bed.provided, bed.option], ['in_suite', 'In Suite B', {id: 's2', label: 'Suite B'}, {state: 'on'}]);
    assert.deepEqual(bed.money, [0, 'Provided by Suite B']);
    // Her list.
    let inv = await inventory();
    assert.match(await text(inv.locator('[data-id="' + BED + '"]')), /Treatment bed.*Suite provides.*In Suite B/i);
    const gearList=inv.locator('[data-list=gear]');
    if(await gearList.evaluate(el=>el.open))await gearList.locator('summary').click();
    if(shots)await page.locator('.c-toast').waitFor({state:'detached'});
    await shot('1-inventory');
    await closeAll();
    // The suite's own record.
    await page.evaluate(() => MMConnected.actions.suite('s2'));
    const record = page.locator('.c-layer.is-open .sr-body[data-suite=s2]');
    await record.waitFor();
    assert.match(await text(record), /Treatment bed/i);
    assert.equal(await page.evaluate(() => MMGuide.suiteRecord(MMCompanionHost.guide(), 's2').provides.find(x => x.id === 'chair').on), true);
    assert.match(await text(record), /Provides: Treatment bed/i, 'the dated entry is in the suite\'s history');
    await shot('1-suite-record');
    await closeAll();
    // Money.
    await nav('money');
    await page.evaluate(() => MMConnected.actions.moneyPane('setup'));
    if (await page.locator('[data-cx=moneyFolds][data-id=open]').count()) await page.locator('[data-cx=moneyFolds][data-id=open]').click();
    const money = (await page.locator('.ml-money').innerText()).replace(/\s+/g, ' ');
    const at = money.indexOf('Treatment bed');
    assert.ok(at >= 0, 'the bed has a row in Money, To open');
    assert.match(money.slice(at, at + 110), /\$0/, 'and it is $0: ' + money.slice(at, at + 110));
    assert.match(money.slice(at, at + 110), /Provided by Suite B/);
    await page.locator('.ml-money').getByText('Treatment bed', {exact: true}).first().scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -160));
    await shot('1-money');
    // Still so after a reload.
    await page.reload();
    await page.locator('nav [data-v=today]').waitFor();
    bed = await row(BED);
    assert.deepEqual([bed.status, bed.money], ['in_suite', [0, 'Provided by Suite B']]);
    console.log('1. Suite-provided bed: In Suite B on her list, ticked on the suite record, $0 "Provided by Suite B" in Money, kept after a reload');

    inv=await inventory();await inv.locator('[data-id="'+BED+'"]').click();
    await page.getByRole('radio',{name:'I own this',exact:true}).check();
    await page.getByRole('radio',{name:'At home',exact:true}).check();
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});
    assert.deepEqual([(await row(BED)).status,(await row(BED)).provided],['at_home',null]);
    await inv.locator('[data-id="'+BED+'"]').click();
    await page.getByRole('radio',{name:'Suite provides',exact:true}).check();
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});
    await inv.locator('[data-id="'+BED+'"]').click();
    await page.getByRole('radio',{name:'Still need',exact:true}).check();
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});
    assert.deepEqual([(await row(BED)).status,(await row(BED)).money[0]],['still_need',479]);
    await closeAll();
    // A bed she paid for stays hers.
    await seed(founder(f, true));
    bed = await row(BED);
    assert.deepEqual([bed.option, bed.money[0]], [{state: 'yours', why: 'paid'}, 520]);
    editorList=await inventory();await editorList.locator('[data-id="'+BED+'"]').click();
    assert.equal(await page.getByRole('radio',{name:'Suite provides',exact:true}).count(),0);
    await closeAll();
    await save(BED,{suiteProvides:true});
    bed = await row(BED);
    assert.deepEqual([bed.status, bed.provided, bed.money[0]], ['ordered', null, 520], 'nothing she paid for is replaced');
    console.log('   A bed she paid $520 for stays hers: the choice is not offered and a save changes nothing');

    // ------------------------------------------------ 2. Two bottles in the Backbar cabinet
    await seed(founder(f, false));
    editorList=await inventory();
    await editorList.locator('[data-id="'+PRODUCT+'"]').click();
    await page.getByRole('radio',{name:'I own this',exact:true}).check();
    await page.getByRole('radio',{name:'In Suite B',exact:true}).check();
    await page.getByLabel('How many?').fill('2');
    await page.getByLabel('Exact location (optional)').fill('Backbar cabinet');
    await shot('2-edit');
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});
    let product = await row(PRODUCT);
    assert.deepEqual([product.quantity, product.place, product.spot], [2, 'In Suite B', 'Backbar cabinet']);
    await page.reload();
    await page.locator('nav [data-v=today]').waitFor();
    product = await row(PRODUCT);
    assert.deepEqual([product.quantity, product.place, product.spot], [2, 'In Suite B', 'Backbar cabinet'], 'still there after a reload');
    assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').includes('Backbar cabinet'))), true, 'kept on her device');
    assert.equal(await page.evaluate(() => JSON.stringify(MMGuide.shareable(MMCompanionHost.guideState ? MMCompanionHost.guideState() : JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide)).includes('Backbar')), false, 'not in the copy that may leave her device');
    assert.deepEqual(sent.filter(x => x.includes('Backbar')), [], 'and in no request the page made');
    inv = await inventory();
    assert.match(await text(inv.locator('[data-id="' + PRODUCT + '"]')), /2 bottles · Backbar cabinet/i, 'the current list shows how many and where');
    await inv.locator('.oi-views .cf-more').click(); await page.locator('.cf-pop').getByRole('button',{name:'Have it',exact:true}).click();   // Build 164: inside the filter list
    assert.equal(await inv.locator('[data-id="'+BED+'"]').count(),0);
    assert.match(await text(inv.locator('[data-id="'+PRODUCT+'"]')),/2 bottles · Backbar cabinet/);
    await shot('2-inventory');
    await closeAll();
    console.log('2. Two bottles in "Backbar cabinet": there after a reload, on her device only (' + sent.length + ' requests with a body, none with her words)');

    let comparing=f.G.saveSuiteRecord(f.lockedMenu(),f.K,'s1',{name:'Suite A'},f.D);
    comparing=f.G.saveSuiteRecord(comparing,f.K,'s2',{name:'Suite B'},f.D);
    await seed(comparing);inv=await inventory();await inv.locator('[data-id="'+BED+'"]').click();
    await page.locator('.oi-suite-picker summary').click();
    await page.locator('.oi-suite-picker').getByRole('button',{name:'Suite B',exact:true}).click();
    await page.locator('.sr-body[data-suite=s2]').waitFor();
    await closeAll();
    assert.deepEqual(errors, [], 'no script errors');
    console.log((live ? 'test.medspamilestone.com' : 'local files') + ' · ' + engine + ' · both checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(String(e && e.stack || e).split('\n').slice(0, 8).join('\n')); process.exit(1); });

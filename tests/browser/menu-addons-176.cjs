// Build 176 (Lu, December 9: "add an add on should be here with the picture... just keep it simple add-on that is
// it"): My Menu's add-ons, walked on a founder with two facials on her menu and the LED device chosen in Services.
//  1. My Menu has no add-on ideas card ("Want to offer quick add-ons?"). The Add-ons section is her add-ons, then one
//     "Add an add-on" row, in that order.
//  2. The Add an add-on sheet has no "+ My own add-on" text button. The last tile of its grid is "Add-on" (her own
//     name and price).
//  3. A quick add-on links its one product by itself: no product tiles, no "My own product". LED Light links the LED
//     device she chose; Hydrojelly Mask (nothing fits it) links nothing.
//  4. Her own add-on is a name, a price and an added time: no product tiles, no "My own product". It saves with them.
// 390 x 844, touch on; the walk pauses 520 ms between taps (tap-guard.js). ENGINE=webkit runs it in WebKit;
// MM_TEST_STAGING=1 runs it on the test site. MM_SHOT_DIR=<dir> saves the pictures; MM_WIDTH=320 runs it narrow.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.MM_SHOT_DIR || '';
const W = Number(process.env.MM_WIDTH || 390);

/* Two facials on her menu, priced and timed, and the LED device chosen in Services (her facials use machines too). */
function founder(f) {
  const {G, K, D} = f;
  let p = G.setApproaches(f.vision(), K, 'skin', ['hands-on', 'device-assisted'], D);
  p = G.setPreference(p, K, 'led', {systems: ['MMV-020']}, D);
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  return p;
}

async function open(browser, f) {
  const page = await browser.newPage({viewport: {width: W, height: 844}, reducedMotion: 'reduce', hasTouch: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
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
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan: founder(f), answers: f.A({owned: ['linens']})});
  await page.reload();
  page.tap = async loc => { await loc.tap(); await page.waitForTimeout(520); };
  page.calm = () => page.waitForTimeout(600);
  page.shot = async (name, loc) => {
    if (!shots) return;
    if (loc) await loc.evaluate(el => el.scrollIntoView({block: 'start'}));
    await page.waitForTimeout(300);
    await page.screenshot({path: path.join(shots, name + '.png')});
  };
  page.offers = () => page.evaluate(() => MMCompanionHost.guide().vision.offerings.filter(o => o.kind === 'enhancement')
    .map(o => ({label: o.label, amount: o.amount, minutes: o.minutes, uses: (o.uses || []).map(u => u.id)})));
  return page;
}

async function walk(browser, f) {
  const page = await open(browser, f);
  try {
    await page.tap(page.locator('nav [data-v=myMenu]'));
    const section = page.locator('[data-menu-section="Add-ons"]');
    await section.waitFor();
    // 1. No ideas card; with no add-ons yet the section is just its "Add an add-on" row.
    assert.equal(await page.locator('.tm-quick-addons').count(), 0, 'no "Want to offer quick add-ons?" card on My Menu');
    assert.equal(await section.locator('[data-menu-line]').count(), 0);
    const addRow = section.locator('[data-v-action=menu-add-extra]');
    assert.match(await addRow.innerText(), /Add an add-on/);

    // 2. The sheet: the ideas, then one "Add-on" tile. No "My own add-on" text button.
    await page.tap(addRow);
    const sheet = page.locator('.mq-batch');
    await sheet.waitFor(); await page.calm();
    assert.equal(await sheet.locator('button.mmv-text', {hasText: /My own add-on/}).count(), 0, 'no "+ My own add-on" text button');
    const tiles = sheet.locator('.mq-grid > button');
    const last = tiles.last();
    assert.equal(await last.getAttribute('data-custom-extra'), '', 'the last tile is her own add-on');
    assert.match(await last.innerText(), /^Add-on\s*Your own name and price/);
    assert.ok(await tiles.filter({hasText: /LED Light/}).count() === 1 && await tiles.filter({hasText: 'Hydrojelly Mask'}).count() === 1);
    // Build 177 (Lu): every tile has its picture, as treatment tiles do; the Add-on tile a plus.
    const n = await tiles.count();
    assert.equal(await sheet.locator('.mq-grid > button > i.mq-thumb').count(), n, 'a thumbnail on every add-on tile');
    assert.deepEqual(await sheet.locator('.mq-grid > button:not([data-custom-extra]) > i.mq-thumb').evaluateAll(els => els.filter(i => !i.querySelector('img, svg')).length), 0, 'each add-on shows a picture (a photo, or our own bottle)');
    assert.match(await tiles.filter({hasText: 'Hydrojelly Mask'}).locator('i.mq-thumb img').getAttribute('src'), /illustrations\/mask\.webp$/, 'a mask for the Hydrojelly Mask');
    const broken = await sheet.locator('.mq-grid i.mq-thumb img').evaluateAll(imgs => Promise.all(imgs.map(i => i.decode().then(() => '', () => i.getAttribute('src')))));
    assert.deepEqual(broken.filter(Boolean), [], 'every picture loads');
    await page.shot('addon-sheet');

    // 3. Quick add-ons link their product by themselves: no tiles, no "My own product".
    await page.tap(tiles.filter({hasText: /LED Light/}));
    const led = sheet.locator('.mq-addon').filter({has: page.locator('input[name=name][value="LED Light"]')});
    await led.waitFor();
    assert.equal(await led.locator('.mq-uses, [data-own-product], [data-own]').count(), 0, 'LED Light: one product fits, linked for her');
    await led.locator('[name=amount]').fill('20');
    await page.tap(led.getByRole('button', {name: '+10 min'}));
    await page.tap(tiles.filter({hasText: 'Hydrojelly Mask'}));
    const mask = sheet.locator('.mq-addon').filter({has: page.locator('input[name=name][value="Hydrojelly Mask"]')});
    await mask.waitFor();
    assert.equal(await mask.locator('.mq-uses, [data-own-product], [data-own]').count(), 0, 'Hydrojelly Mask: nothing fits, no product block');
    await mask.locator('[name=amount]').fill('25');

    // 4. Her own: a name, a price and an added time.
    await page.tap(sheet.locator('.mq-grid [data-custom-extra]'));
    const own = sheet.locator('.mq-addon').last();
    assert.equal(await own.locator('[name=name]').inputValue(), '', 'her own add-on starts empty');
    assert.equal(await own.locator('.mq-uses, [data-own-product], [data-own]').count(), 0, 'her own add-on: no product block');
    assert.deepEqual(await own.locator('label').allInnerTexts().then(t => t.map(x => x.trim().split('\n')[0])), ['Name', 'Add-on price ($)', 'Added time (min)']);
    await own.locator('[name=name]').fill('Brow tint');
    await own.locator('[name=amount]').fill('15');
    await page.tap(own.getByRole('button', {name: 'During visit'}));
    assert.equal(await sheet.locator('.mq-grid [data-custom-extra]').count(), 1, 'the Add-on tile stays, for another one');
    await page.shot('addon-custom', own);
    const save = sheet.locator('footer button');
    assert.equal((await save.innerText()).trim(), 'Add 3 to menu');
    await page.tap(save);
    await sheet.waitFor({state: 'detached'});
    await page.waitForFunction(() => MMCompanionHost.guide().vision.offerings.filter(o => o.kind === 'enhancement').length === 3);
    assert.deepEqual(await page.offers(), [
      {label: 'LED Light', amount: 20, minutes: 10, uses: ['MMV-020']},
      {label: 'Hydrojelly Mask', amount: 25, minutes: null, uses: []},
      {label: 'Brow tint', amount: 15, minutes: 0, uses: []}
    ]);

    // 1 again: her add-ons first, each a card with its picture, then the one row.
    await page.calm();
    const order = await section.evaluate(s => [...s.children].map(c => c.matches('[data-menu-line]') ? 'card' : c.dataset.vAction || c.className));
    assert.deepEqual(order.filter(x => x === 'card' || x === 'menu-add-extra'), ['card', 'card', 'card', 'menu-add-extra'], 'add-ons, then Add an add-on: ' + JSON.stringify(order));
    const ledCard = section.locator('[data-menu-line]').filter({hasText: 'LED Light'});
    assert.equal(await ledCard.locator('img').count() > 0, true, 'LED Light shows its picture');
    assert.equal(await page.locator('.tm-quick-addons').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'nothing wider than the screen');
    await page.shot('menu-addons', section);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await walk(browser, f);
    console.log(engine + ' ' + W + 'px: My Menu lists her add-ons then Add an add-on; the sheet keeps it simple');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

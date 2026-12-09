// Build 172 (the founder's live test, December 9): My Menu and Money, walked on a returning founder's plan.
//  1. Add a service: with a price and no visit time the button first says "Set time for …" and takes her to the time
//     box; nothing is added until she sets a time or taps again (then it says "time later"). Build 171 added it at once.
//  2. One editor per treatment: Set time on My Menu, Set time in Money and the pencil all open the same sheet. It
//     says "saved" when she saves and "off your menu" when she takes the treatment off. Build 171 opened an older
//     sheet for Set time and Set price.
//  3. Profits: it starts on 5 visits a week (Build 171: break-even + 2, or 10 while a supply cost was missing), and
//     "My Profits →" on My Menu's payback line opens it on the pace she picked there (3, 5 or 8 a week).
//  4. Add a service: the family names are the services' own (Chemical peels, Laser and energy treatments, Body
//     treatments), as in Services and My Menu. Build 171 had its own three names.
// 375 x 667, touch on; the walk pauses 520 ms between taps, as a person does (tap-guard.js ignores a second touch on
// another control within 500 ms). ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site.
// Each check runs on its own page and the walk reports all four, so a failure in one never hides another.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';

/* Two facials on her menu, priced and timed, and two suites with rent: her menu counts and has bills. */
function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.setSpace(p, 's2', {name: 'Suite B', rent: 1300, contact: 'Maria'});
  return p;
}

async function open(browser, f) {
  const page = await browser.newPage({viewport: {width: 375, height: 667}, reducedMotion: 'reduce', hasTouch: true});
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
  page.sheet = () => page.locator('.c-layer.is-open').last();
  page.offers = () => page.evaluate(() => MMCompanionHost.guide().vision.offerings.map(o => ({id: o.id, label: o.label, kind: o.kind, amount: o.amount, minutes: o.minutes})));
  page.focused = () => page.evaluate(() => document.activeElement?.name || '');
  page.toast = async () => (await page.locator('.c-toast').last().innerText()).trim();
  return page;
}

/* The Add a service sheet from My Menu, on a Facials treatment that is not on her menu yet. */
async function addSheet(page) {
  await page.tap(page.locator('nav [data-v=myMenu]'));
  await page.tap(page.locator('[data-v-action=menu-add-service][data-v-id=skin]').first());
  const sheet = page.locator('.mq-batch');
  await sheet.waitFor();
  return sheet;
}
async function pickNew(page, sheet) {
  const taken = (await page.offers()).map(o => o.label.toLowerCase());
  const visits = sheet.locator('.mq-pick [data-visit]');
  for (let i = 0; i < await visits.count(); i++) {
    const visit = visits.nth(i);
    if (!await visit.isVisible()) continue;
    const id = await visit.getAttribute('data-visit');
    if (id === 'trt:signature' || id === 'trt:hydro') continue;
    await page.tap(visit);
    const name = (await sheet.locator('[name=name]').inputValue()).trim();
    if (!taken.includes(name.toLowerCase())) return name;
    await page.tap(sheet.getByRole('button', {name: 'Change', exact: true}));
  }
  throw new Error('no Facials treatment left to add');
}

// 1. The time, like the price: asked for once, then her choice.
async function timeStep(browser, f) {
  const page = await open(browser, f);
  try {
    const sheet = await addSheet(page), cta = sheet.locator('footer button');
    const before = (await page.offers()).length;
    const name = await pickNew(page, sheet);
    await sheet.locator('[name=minutes]').fill('');
    await sheet.locator('[name=amount]').fill('110');
    assert.equal(await cta.innerText(), 'Set time for ' + name + ' ↓', 'with a price and no time the button asks for the time');
    assert.equal(await sheet.locator('.mq-next').innerText(), 'Next: tap a time');
    await page.tap(cta);
    await page.waitForFunction(() => document.activeElement?.name === 'minutes', null, {timeout: 2500}).catch(() => {});
    assert.equal(await page.focused(), 'minutes', 'Set time takes her to the time box');
    assert.equal((await page.offers()).length, before, 'nothing is added without a time on the first tap');
    assert.equal(await cta.innerText(), 'Add ' + name + ' · $110 · time later ✓', 'a second tap is her choice, and it says so');
    // A time chip: the button names the time.
    const chip = sheet.locator('[data-times] [data-min]').first(), min = await chip.getAttribute('data-min');
    await page.tap(chip);
    assert.equal(await cta.innerText(), 'Add ' + name + ' · $110 · ' + min + 'm ✓');
    // She clears it again and adds it anyway: her choice, no time.
    await sheet.locator('[name=minutes]').fill('');
    await page.tap(cta);
    await sheet.waitFor({state: 'detached'});
    const added = (await page.offers()).find(o => o.label === name);
    assert.ok(added, name + ' is on her menu');
    assert.deepEqual([added.amount, added.minutes ?? null], [110, null]);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 2. One sheet for a treatment, wherever she starts; one honest toast.
async function oneEditor(browser, f) {
  const page = await open(browser, f);
  try {
    await page.evaluate(() => { const h = MMCompanionHost; h.change(p => h.G.setOffering(p, h.knowledge, {name: 'Hydro Glow', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydro', minutes: null, amount: 150, status: 'ready'}, h.today()), true); h.refresh(); });
    const glow = (await page.offers()).find(o => o.label === 'Hydro Glow').id;
    const isEditor = async (from) => {
      const sheet = page.sheet();
      await sheet.waitFor(); await page.calm();
      assert.equal(await sheet.locator('form.md-add').count(), 1, from + ' opens the treatment editor');
      assert.equal(await sheet.getByRole('button', {name: 'Remove from My Menu', exact: true}).count(), 1, from + ': the editor can take it off her menu');
      assert.equal(await sheet.getByRole('button', {name: 'More treatment options', exact: true}).count(), 0, from + ': no second editor behind it');
      return sheet;
    };
    // My Menu's Set time.
    await page.tap(page.locator('nav [data-v=myMenu]'));
    const row = page.locator('[data-menu-line="' + glow + '"]');
    await page.tap(row.locator('.tm-row-task'));
    let sheet = await isEditor('My Menu\'s Set time');
    assert.equal(await page.focused(), 'minutes', 'Set time puts the cursor in the time box');
    await page.keyboard.press('Escape'); await page.calm();
    // Money's Set time: the same sheet.
    await page.tap(page.locator('nav [data-v=money]'));
    await page.tap(page.locator('.ml-tabs [data-id=profits]'));
    const waiting = page.locator('.pf-waiting-row', {hasText: 'Hydro Glow'});
    await page.tap(waiting.locator('[data-cx=fixInMenu]'));
    sheet = await isEditor('Money\'s Set time');
    assert.equal(await page.focused(), 'minutes');
    await sheet.locator('[name=minutes]').fill('50');
    await page.tap(sheet.locator('footer button[type=submit]'));
    await sheet.waitFor({state: 'detached'});
    assert.equal(await page.toast(), 'Hydro Glow saved.', 'one toast that says what happened');
    assert.equal((await page.offers()).find(o => o.id === glow).minutes, 50);
    // The pencil: the same sheet, and it takes the treatment off, asked first.
    await page.locator('.c-toast').waitFor({state: 'detached', timeout: 8000}).catch(() => {});
    await page.tap(page.locator('nav [data-v=myMenu]'));
    await page.tap(page.locator('[data-menu-line="' + glow + '"] .tm-edit'));
    sheet = await isEditor('The pencil');
    await page.tap(sheet.getByRole('button', {name: 'Remove from My Menu', exact: true}));
    const confirm = page.locator('.c-layer.is-open [data-mm-confirm=yes]');
    await confirm.waitFor();
    assert.match(await page.sheet().innerText(), /Take Hydro Glow off your menu\?/);
    await page.tap(confirm);
    await page.waitForFunction(id => !MMCompanionHost.guide().vision.offerings.some(o => o.id === id), glow);
    await page.calm();
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'both sheets close');
    assert.equal(await page.toast(), 'Hydro Glow is off your menu.');
    assert.equal(await page.locator('[data-menu-line="' + glow + '"]').count(), 0);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 3. Profits starts on 5 a week, and on the pace she picked on My Menu's payback line.
async function profitsPace(browser, f) {
  const page = await open(browser, f);
  try {
    const week = async () => {
      await page.locator('#pc-heading').waitFor();
      assert.equal(await page.locator('.pf-period [aria-pressed=true]').getAttribute('data-id'), 'week', 'Profits shows a typical week');
      const text = await page.locator('#pc-heading i').innerText(), m = text.match(/· (\d+(?:\.\d+)?) visits/);
      assert.ok(m, text);
      return Number(m[1]);
    };
    await page.tap(page.locator('nav [data-v=money]'));
    await page.tap(page.locator('.ml-tabs [data-id=profits]'));
    assert.equal(await week(), 5, 'Profits starts on 5 visits a week');
    for (const pace of [8, 3]) {
      await page.tap(page.locator('nav [data-v=myMenu]'));
      const slip = page.locator('.tm-payback');
      await slip.waitFor();
      await page.tap(slip.locator('[data-v-action=menu-pace][data-v-id="' + pace + '"]'));
      await page.tap(slip.getByRole('button', {name: 'See my monthly profit', exact: true}));
      await page.waitForFunction(() => document.documentElement.dataset.tab === 'money');
      assert.equal(await week(), pace, 'My Profits opens on the ' + pace + ' a week she picked');
    }
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 4. One name per family.
async function familyNames(browser, f) {
  const page = await open(browser, f);
  try {
    const sheet = await addSheet(page);
    await page.tap(sheet.getByRole('button', {name: 'Filter', exact: true}));
    const names = (await sheet.locator('.mq-filter-list [data-filter-family]').allTextContents()).map(s => s.replace(/^\+\s*/, '').trim());
    const services = await page.evaluate(() => MMCompanionHost.guide().vision.services.map(s => s.name));
    assert.deepEqual([...names].sort(), [...services].sort(), 'the sheet uses the services\' own names');
    for (const name of ['Chemical peels', 'Laser and energy treatments', 'Body treatments']) assert.ok(names.includes(name), name);
    assert.equal((await sheet.locator('[data-eyebrow]').textContent()).trim(), 'My Menu · Facials');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  const failed = [];
  try {
    for (const [name, check, said] of [
      ['1 time step', timeStep, 'Add a service asks for the time once, then adds with "time later" only when she taps again'],
      ['2 one editor', oneEditor, 'Set time, Money and the pencil open one treatment editor; saved and removed say so'],
      ['3 profits pace', profitsPace, 'Profits starts on 5 a week and opens on the pace picked on My Menu'],
      ['4 family names', familyNames, 'Add a service uses the services\' own family names'],
    ]) {
      try { await check(browser, f); console.log(engine + ' 375px: ' + said); }
      catch (e) { failed.push(name); console.error('FAILED ' + name + ': ' + (e.message || e).split('\n')[0]); }
    }
  } finally { await browser.close(); }
  if (failed.length) { console.error(failed.length + ' of 4 failed: ' + failed.join(', ')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });

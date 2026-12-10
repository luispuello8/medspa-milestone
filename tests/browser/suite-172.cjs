// Build 174 (the founder's "go ahead and fix these", December 9): the My Suite ideas from the Build 170 audit.
//  1. Today's My Suite row speaks Safety's own measure (checks left today, or questions left) and moves when she ticks
//     a check. It used to say "0/5 safety" (records on file) while Safety said "7 checks left today".
//  2. An inventory item's "Choose your suite first" opens the suite; closing the suite brings her back to the item,
//     also after choosing the suite there.
//  3. A fresh plan's Suppliers part has one clear way to Services, where the products that bring suppliers are picked.
//  4. My Suite keeps her open lists when she visits another tab, and reopens on the part she left after a reload.
//  5. A toast never covers the header (the profile picture) or the tab bar, and both kinds of toast sit in one place.
// 375 x 667, touch on. ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';

function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.setSpace(p, 's2', {name: 'Suite B', rent: 1300, contact: 'Maria'});
  p = G.choose(p, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  p = G.setStep(p, K, 'step:space-needs', true, D);
  p = G.setStep(p, K, 'step:space-tour', true, D);
  return p;
}

async function open(browser, f, plan = true) {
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
  if (plan) {
    await page.locator('nav [data-v=services]').click();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
    }, {plan: founder(f), answers: f.A({owned: ['linens']})});
    await page.reload();
  }
  await page.locator('nav [data-v=today]').click();
  page.calm = () => page.waitForTimeout(600);
  page.sheet = () => page.locator('.c-layer.is-open').last();
  page.layers = () => page.locator('.c-layer.is-open').count();
  page.suite = async pane => {
    await page.locator('nav [data-v=suite]').click();
    const pill = page.locator('[data-cx=suitePane][data-id=' + pane + ']');
    if (await pill.getAttribute('aria-pressed') !== 'true') await pill.click();
    await page.locator('#stage [data-suite-pane=' + pane + ']').waitFor();
    await page.calm();
  };
  return page;
}

const results = [];
async function part(name, fn) {
  try { await fn(); results.push([true, name]); } catch (e) { results.push([false, name, String(e && e.message || e).split('\n').slice(0, 3).join(' ')]); }
}

// 1. The Today row and Safety say the same thing, and the row moves with a tick.
async function todayRow(browser, f) {
  const page = await open(browser, f);
  try {
    await page.suite('safety');
    const lead = (await page.locator('#stage .ss-focus').innerText()).replace(/\s+/g, ' ');
    const m = lead.match(/(\d+) checks? left today/);
    assert.ok(m, 'Safety leads with checks left today: ' + lead);
    const n = Number(m[1]);
    const row = async () => { await page.locator('nav [data-v=today]').click(); await page.calm(); return (await page.locator('.tc-suite small').innerText()).replace(/\s+/g, ' '); };
    const before = await row();
    assert.match(before, new RegExp('^' + n + ' checks? left\\b'), 'Today says what Safety says (' + n + ' checks left): ' + before);
    await page.suite('safety');
    await page.locator('#stage .ss-focus').getByRole('button', {name: 'Mark checked today'}).click();
    await page.calm();
    const after = await row();
    assert.match(after, new RegExp('^' + (n - 1) + ' checks? left\\b'), 'a tick moves the Today row: ' + after);
    // The whole line shows: it wraps rather than cutting off the suppliers count.
    assert.ok(await page.locator('.tc-suite small').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'the My Suite line is not cut off');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 2. Choose your suite first, then back to the same item.
async function backToItem(browser, f) {
  const page = await open(browser, f);
  try {
    await page.suite('inventory');
    // A room item a suite can provide: its sheet asks her to choose a suite first.
    const ids = await page.evaluate(() => MMGuide.selectInventorySummary(MMCompanionHost.guide()).items.filter(i => i.suiteOption?.state === 'no-suite').map(i => ({id: i.id, name: i.name})));
    assert.ok(ids.length, 'the founder plan has an item waiting on a suite');
    const item = ids[0];
    await page.evaluate(id => MMConnected.actions.openingItem(id), item.id);
    let sheet = page.sheet();
    await sheet.locator('.oi-suite-picker > summary').click();
    await sheet.locator('.oi-suite-picker').getByRole('button', {name: 'Suite B'}).click();
    await page.locator('.c-layer.is-open .sr-body[data-suite=s2]').waitFor();
    await page.calm();
    // Close the suite without choosing: the item comes back.
    await page.sheet().locator('.cx-close').click();
    await page.waitForTimeout(900);
    assert.equal(await page.layers(), 1, 'one sheet open after closing the suite');
    assert.equal((await page.sheet().locator('h2').innerText()).trim(), item.name, 'closing the suite brings back ' + item.name);
    // Again, choosing Suite B there: after the suite closes, the item offers Suite provides.
    sheet = page.sheet();
    await sheet.locator('.oi-suite-picker > summary').click();
    await sheet.locator('.oi-suite-picker').getByRole('button', {name: 'Suite B'}).click();
    const record = page.locator('.c-layer.is-open .sr-body[data-suite=s2]');
    await record.waitFor();
    await page.calm();
    await record.locator('[data-sr=choose]').click();
    await page.locator('.c-layer.is-open [data-sr-yes]').waitFor();
    await page.calm();
    await page.locator('.c-layer.is-open [data-sr-yes]').click();
    await record.waitFor();
    await page.calm();
    await page.sheet().locator('.cx-close').click();
    await page.waitForTimeout(900);
    assert.equal(await page.layers(), 1, 'one sheet open after choosing and closing the suite');
    assert.equal((await page.sheet().locator('h2').innerText()).trim(), item.name, 'and it is ' + item.name + ' again');
    assert.equal(await page.sheet().locator('.oi-suite-picker').count(), 0, 'no longer asks to choose a suite');
    assert.ok(await page.sheet().getByText('Suite provides').count(), 'Suite provides is one of her choices now');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 3. A fresh plan: Suppliers has one way to Services.
async function suppliersEmpty(browser, f) {
  const page = await open(browser, f, false);
  try {
    await page.suite('suppliers');
    const pane = page.locator('#stage [data-suite-pane=suppliers]');
    assert.equal(await page.evaluate(() => MMConnected.supplierNames(MMCompanionHost.guide()).length), 0, 'a fresh plan has no suppliers yet');
    const go = pane.getByRole('button', {name: 'Choose products in Services'});
    assert.equal(await go.count(), 1, 'one button to Services: ' + (await pane.innerText()).replace(/\s+/g, ' ').slice(0, 200));
    await go.click();
    await page.calm();
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'), 'services', 'it opens Services');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 4. The part she left survives a visit to another tab and a reload. Build 179: Inventory shows every row, no folds.
async function remembers(browser, f) {
  const page = await open(browser, f);
  try {
    await page.suite('inventory');
    assert.equal(await page.locator('#stage [data-suite-pane=inventory] details.oi-more').count(), 0, 'no Show more: the filter narrows the list');
    const rows = await page.locator('#stage [data-suite-pane=inventory] .oi-row').count();
    assert.ok(rows > 3, 'every row shows');
    assert.equal(await page.locator('#stage [data-suite-pane=inventory] .oi-row .oi-placeholder').count(), 0, 'every row has a picture');
    await page.locator('nav [data-v=money]').click();
    await page.calm();
    await page.locator('nav [data-v=suite]').click();
    await page.locator('#stage [data-suite-pane]').waitFor();
    await page.calm();
    assert.equal(await page.locator('#stage [data-suite-pane]').getAttribute('data-suite-pane'), 'inventory', 'My Suite comes back on Inventory');
    assert.equal(await page.locator('#stage [data-suite-pane=inventory] .oi-row').count(), rows, 'the same rows after another tab');
    await page.reload();
    await page.locator('nav [data-v=suite]').click();
    await page.locator('#stage [data-suite-pane]').waitFor();
    assert.equal(await page.locator('#stage [data-suite-pane]').getAttribute('data-suite-pane'), 'inventory', 'after a reload My Suite opens on Inventory, where she left it');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

// 5. Toasts: clear of the header and the tab bar, and both kinds in one place.
async function toasts(browser, f) {
  const page = await open(browser, f);
  try {
    await page.suite('inventory');
    const box = sel => page.evaluate(s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? {top: r.top, bottom: r.bottom, left: r.left, right: r.right} : null; }, sel);
    const meets = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const header = await page.evaluate(() => [...document.querySelectorAll('.th-profile summary, .c-profile-slot, .th-tools button, .th-brand')].map(el => el.getBoundingClientRect()).filter(r => r.width && r.height).map(r => ({top: r.top, bottom: r.bottom, left: r.left, right: r.right})));
    assert.ok(header.length, 'the header controls are on screen');
    // A plain toast: Item saved.
    const id = await page.evaluate(() => MMGuide.selectInventorySummary(MMCompanionHost.guide()).items.find(i => i.hasItem)?.id);
    await page.evaluate(id => MMConnected.actions.openingItem(id), id);
    await page.calm();
    await page.sheet().getByRole('button', {name: 'Save changes'}).click();
    await page.locator('.c-toast.is-on').waitFor();
    await page.waitForTimeout(400);
    const plain = await box('.c-toast');
    const nav = await box('.c-nav');
    assert.ok(plain, 'the Item saved toast shows');
    for (const h of header) assert.ok(!meets(plain, h), 'the toast covers a header control: ' + JSON.stringify({plain, h}));
    assert.ok(!meets(plain, nav), 'the toast covers the tab bar: ' + JSON.stringify({plain, nav}));
    // An undo toast: Remove from opening. It sits where the plain one sat.
    await page.waitForTimeout(4600);
    const gone = await page.evaluate(() => MMGuide.selectInventorySummary(MMCompanionHost.guide()).items.find(i => i.whereStatus === 'still_need' && i.confirmedPrice === null && !i.paid && !i.optional)?.id);
    await page.evaluate(id => MMConnected.actions.openingItem(id), gone);
    await page.calm();
    await page.sheet().locator('.oi-options > summary').click();
    await page.calm();
    await page.sheet().getByRole('button', {name: 'Remove from opening'}).click();
    await page.locator('.mm-toast').waitFor();
    await page.waitForTimeout(400);
    const undo = await box('.mm-toast');
    for (const h of header) assert.ok(!meets(undo, h), 'the undo toast covers a header control');
    assert.ok(!meets(undo, await box('.c-nav')), 'the undo toast covers the tab bar');
    assert.ok(Math.abs(undo.bottom - plain.bottom) <= 4, 'both toasts sit in one place: ' + plain.bottom + ' and ' + undo.bottom);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await part('1. Today says what Safety says, and a tick moves it', () => todayRow(browser, f));
    await part('2. Choose your suite first, then back to the item', () => backToItem(browser, f));
    await part('3. Suppliers on a fresh plan: one way to Services', () => suppliersEmpty(browser, f));
    await part('4. Open lists survive another tab; a reload reopens her part', () => remembers(browser, f));
    await part('5. Toasts clear of the header and the bar, in one place', () => toasts(browser, f));
  } finally { await browser.close(); }
  for (const [ok, name, why] of results) console.log((ok ? 'PASS ' : 'FAIL ') + engine + ' 375px: ' + name + (why ? '  ·  ' + why : ''));
  if (results.some(r => !r[0])) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });

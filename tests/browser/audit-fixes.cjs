// Build 170 (the founder's audit, December 9): My Suite, My Menu and Money, walked on a returning founder's plan.
//  1. Safety: a double tap on Mark checked today checks one rule (it used to check the next one too, unseen).
//  2. Safety: a record's status is three one-tap pills, never a native dropdown; "See more" stays open after a record
//     closes.
//  3. Inventory: Remove from opening says what happened and Undo puts the item back, in My Suite and in Money.
//  4. Inventory: after saving a row deep in the gear list she is where she was (Safari used to jump away).
//  5. Money: a treatment with a price but no visit time says "add a visit time", and Set time opens it on the time box
//     (the button used to say Set price and open nothing).
//  6. My Menu: a quick add-on's prices open fully above the tab bar, and the page ends close to the bar (Build 168 had
//     left about 60 px more empty page above it).
//  7. A suite record: a quick answer to one of its questions brings back the record alone, never the step sheet on
//     top of it as well (a busy phone is simulated).
// 375 x 667, touch on. ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter} = require('./lib/road.cjs');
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

async function open(browser, f, width = 375, height = 667) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', hasTouch: true});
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
  await page.locator('nav [data-v=today]').click();
  page.calm = () => page.waitForTimeout(600);
  page.sheet = () => page.locator('.c-layer.is-open').last();
  page.doubleTap = async (loc, gap = 150) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.touchscreen.tap(x, y); await page.waitForTimeout(gap); await page.touchscreen.tap(x, y);
    await page.waitForTimeout(700);
  };
  page.inventory = () => page.evaluate(() => MMGuide.selectInventorySummary(MMCompanionHost.guide()).items.map(i => i.id));
  return page;
}

async function suite(browser, f) {
  const page = await open(browser, f);
  try {
    await page.locator('nav [data-v=suite]').click();
    await page.locator('#stage [data-suite-pane=safety]').waitFor();
    // 1. One double tap, one check.
    const rules = () => page.evaluate(() => MMCompanionHost.guide().safety.binder.rules.filter(r => r.checked).map(r => r.id));
    assert.deepEqual(await rules(), []);
    await page.doubleTap(page.locator('#stage .ss-focus').getByRole('button', {name: 'Mark checked today'}));
    assert.equal((await rules()).length, 1, 'a double tap on Mark checked today checks one rule: ' + (await rules()).join(', '));

    // 2. A record: pills, no dropdown; See more stays open after the record closes.
    const rec = page.locator('#stage [data-safety-section=records]');
    if (!await rec.evaluate(d => d.open)) { await rec.locator(':scope > summary').click(); await page.calm(); }
    const more = rec.locator('[data-ss-panel=attention] details.ss-more').first();
    await more.locator('summary').click(); await page.calm();
    await more.locator('.ss-row').first().click();
    await page.sheet().waitFor(); await page.calm();
    assert.equal(await page.sheet().locator('select').count(), 0, 'no native dropdown on a record');
    await page.keyboard.press('Escape'); await page.calm();
    assert.equal(await more.evaluate(d => d.open), true, 'See more stays open after the record closes');
    // A habit in the full guide: its status is one-tap pills, never a native dropdown.
    const guide = page.locator('#stage [data-safety-section=guide]');
    if (!await guide.evaluate(d => d.open)) { await guide.locator(':scope > summary').click(); await page.calm(); }
    await guide.locator('.cx-habit').first().click();
    await page.sheet().waitFor(); await page.calm();
    assert.equal(await page.sheet().locator('select').count(), 0, 'no native dropdown on a habit');
    assert.ok(await page.sheet().locator('input[type=radio][name=status]').count() >= 2, 'its status is pills');
    await page.sheet().locator('input[type=radio][name=status]').last().check();
    await page.sheet().getByRole('button', {name: 'Save status'}).click(); await page.calm();
    assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'saved and closed');

    // 3. Remove from opening, then Undo.
    await page.locator('[data-cx=suitePane][data-id=inventory]').click();
    const inv = page.locator('#stage [data-suite-inventory]');
    await inv.waitFor(); await page.calm();
    const before = await page.inventory();
    const row = inv.locator('.oi-row[data-id="preset:gear_trolley"]');
    if (await row.count()) {
      if (!await row.isVisible()) { await inv.locator('details.oi-more[data-list=gear] > summary').click(); await page.calm(); }
      await row.click();
      await page.sheet().locator('.oi-form').waitFor(); await page.calm();
      await page.sheet().getByText('More details', {exact: true}).click();
      await page.sheet().getByRole('button', {name: 'Remove from opening'}).click();
      await page.calm();
      assert.equal((await page.inventory()).length, before.length - 1, 'the trolley is off her list');
      const toast = page.locator('.mm-toast');
      assert.match(await toast.innerText(), /off your opening list/, 'it says so');
      await toast.getByRole('button', {name: 'Undo'}).click(); await page.calm();
      assert.deepEqual(await page.inventory(), before, 'Undo puts it back');
    }

    // 4. Save a row deep in the gear list: she stays where she was.
    const gear = inv.locator('details.oi-more[data-list=gear]');
    if (!await gear.evaluate(d => d.open)) { await gear.locator(':scope > summary').click(); await page.calm(); }
    const deep = gear.locator('.oi-row').last(), id = await deep.getAttribute('data-id');
    await deep.scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, 120)); await page.calm();
    const top0 = await deep.evaluate(e => Math.round(e.getBoundingClientRect().top));
    await deep.click();
    await page.sheet().locator('.oi-form').waitFor(); await page.calm();
    await page.sheet().locator('label', {hasText: 'I own this'}).click();
    await page.sheet().getByRole('button', {name: 'Save changes'}).click();
    await page.locator('.oi-form').waitFor({state: 'detached'}); await page.calm();
    const top1 = await inv.locator('.oi-row[data-id="' + id + '"]').evaluate(e => Math.round(e.getBoundingClientRect().top));
    assert.ok(Math.abs(top1 - top0) <= 4, 'the row she saved stays where it was: ' + top0 + ' -> ' + top1);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function menuMoney(browser, f) {
  const page = await open(browser, f);
  try {
    // 5. A treatment with a price and no visit time, added after the others.
    await page.evaluate(() => { const h = MMCompanionHost; h.change(p => h.G.setOffering(p, h.knowledge, {name: 'Hydro Glow', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydro', minutes: null, amount: 150, status: 'ready'}, h.today()), true); h.refresh(); });
    const glow = await page.evaluate(() => MMCompanionHost.guide().vision.offerings.find(o => o.label === 'Hydro Glow').id);
    await page.locator('nav [data-v=money]').click();
    const profits = page.locator('[data-cx=moneyTab][data-id=profits], [data-money-tab=profits], button:has-text("Profits")').first();
    if (await profits.count()) { await profits.click(); await page.calm(); }
    const waiting = page.locator('.pf-waiting-row', {hasText: 'Hydro Glow'});
    await waiting.waitFor();
    assert.match(await waiting.innerText(), /add a visit time/i, 'it names only what is missing');
    assert.doesNotMatch(await waiting.innerText(), /price and visit time/i);
    const fix = waiting.locator('[data-cx=fixInMenu]');
    assert.equal((await fix.innerText()).trim(), 'Set time');
    await fix.click();
    await page.sheet().waitFor(); await page.calm();
    assert.equal(await page.evaluate(() => document.activeElement?.name), 'minutes', 'Set time opens on the time box');
    await page.keyboard.press('Escape'); await page.calm();

    // 6. My Menu: a quick add-on just above the bar opens its prices above the bar.
    await page.locator('nav [data-v=myMenu]').click(); await page.calm();
    const qa = page.locator('.tm-quick-addons .tm-qa-row').first();
    if (await qa.count()) {
      const navTop = await page.locator('.c-nav').first().evaluate(n => n.getBoundingClientRect().top);
      await qa.evaluate((el, navTop) => { const r = el.getBoundingClientRect(); scrollBy(0, r.bottom - (navTop - 8)); }, navTop);
      await page.calm();
      await qa.click(); await page.calm();
      const prices = page.locator('.tm-quick-addons .tm-qa-prices:not([hidden])').first();
      const box = await prices.boundingBox(), nav = await page.locator('.c-nav').first().boundingBox();
      assert.ok(box.y + box.height <= nav.y + 1, 'the prices open above the bar: ' + JSON.stringify({box, nav}));
    }
    // The page ends close to the bar: no more than its own height of empty page above it.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.calm();
    const gap = await page.evaluate(() => {
      const nav = document.querySelector('.c-nav').getBoundingClientRect(); let low = -1e9;
      for (const x of document.getElementById('stage').querySelectorAll('button, a, input, img, p, h2, h3, li, strong, small, summary, label')) {
        const s = getComputedStyle(x); if (s.position === 'fixed' || s.display === 'none' || s.visibility === 'hidden') continue;
        const q = x.getBoundingClientRect(); if (!q.width || !q.height || q.top > innerHeight || q.bottom < 0) continue;
        low = Math.max(low, q.bottom);
      }
      return Math.round(nav.top - low);
    });
    assert.ok(gap >= 0 && gap <= 100, 'the page ends close to the bar, nothing under it: ' + gap + ' px');
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

/* 7. A suite record hands over to one of its questions and comes back when that closes (ui.returnTo, connected.js).
   On a busy phone the "come back" timer started by the first hand-over could run late, just after the question
   closed: the record came back AND the step sheet opened on top of it (live acceptance in Safari's engine, Build 170).
   Here a busy phone is simulated: the come-back timer that started before Save runs right after the sheet closes. */
async function suiteRecord(browser, f) {
  const page = await open(browser, f);
  try {
    await chapter(page, 'space');
    await page.locator('.sr-card [data-cx=suite][data-id=s2]').click();
    const record = page.locator('.c-layer.is-open .sr-body[data-suite=s2]');
    await record.waitFor();
    await page.calm();
    await page.evaluate(() => {
      const real = window.setTimeout, clear = window.clearTimeout, held = new Map(); let n = 0;
      window.__busy = {held, ever: 0, real, clear, savedAt: null};
      window.setTimeout = function (fn, ms, ...rest) {
        const b = window.__busy;
        if (b.savedAt == null && typeof fn === 'function' && String(fn).includes('pendingTimer')) { b.ever++; const id = 'busy' + (++n); held.set(id, fn); return id; }
        return real.call(window, fn, ms, ...rest);
      };
      window.clearTimeout = function (id) { if (!held.delete(id)) clear.call(window, id); };
      addEventListener('popstate', () => { const b = window.__busy; if (b.savedAt == null) return; for (const [id, fn] of [...held]) { held.delete(id); fn(); } });
    });
    await record.locator('.sr-q[data-key*="#rent@s2"]').click();
    const form = page.locator('.c-layer.is-open .rq-form');
    await form.waitFor();
    await form.locator('[name=rent]').fill('1350');
    await page.evaluate(() => { window.__busy.savedAt = performance.now(); });
    await form.locator('button[type=submit]').click();
    await page.waitForTimeout(900);
    const state = await page.evaluate(() => ({
      ever: window.__busy.ever,
      open: [...document.querySelectorAll('.c-layer.is-open')].map(l => l.querySelector('.sr-body') ? 'record' : l.classList.contains('task-contract-sheet') ? 'step' : 'other'),
    }));
    await page.evaluate(() => { window.setTimeout = window.__busy.real; window.clearTimeout = window.__busy.clear; });
    assert.ok(state.ever >= 1, 'the come-back timer was seen');
    assert.deepEqual(state.open, ['record'], 'after Save only the suite record is open, no step sheet on top: ' + state.open.join(', '));
    assert.match((await record.innerText()).replace(/\s+/g, ' '), /\$1,350 a month/i);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await suite(browser, f);
    console.log(engine + ' 375px: one check per double tap, pills, Undo, she keeps her place');
    await menuMoney(browser, f);
    console.log(engine + ' 375px: Set time, add-on prices above the bar, the page ends at the bar');
    await suiteRecord(browser, f);
    console.log(engine + ' 375px: a quick answer from a suite record brings back the record alone');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

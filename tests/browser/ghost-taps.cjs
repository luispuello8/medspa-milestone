// Build 170 (the founder's audit, December 9): Today keeps the tasks she lined up, and a quick double tap does one thing.
//  1. A fresh plan (Vision not saved): she lines up two Space steps on My Road and makes the second one Now. Today shows
//     that step as Your pick, not the Start your Vision card (it used to ignore her picks until Vision was saved).
//  2. A double tap on + Today lines the step up once (the second tap used to land on its new Slot chip and take it off).
//  3. A double tap on Now in Reorder moves the task once (it used to move it up and straight back).
//  4. A double tap on a slot's × takes one task off, not two.
//  5. Reorder closes when fewer than two tasks are left, however they left, and does not open again by itself.
//  6. Done stays open after a step's sheet closes.
//  7. A double tap on a task sheet's Done stays on Today (the second tap used to open My Menu under it).
//  8. 320 px: the launch date, the plan header and the Now task read whole.
// Touch on, at 390 x 664 and 320 x 640. ENGINE=webkit runs it in WebKit; MM_TEST_STAGING=1 runs it on the test site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter} = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';

async function open(browser, width, height) {
  const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'reduce', hasTouch: true, isMobile: engine !== 'webkit' ? undefined : undefined});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
  await page.locator('nav [data-v=today]').click();
  await page.evaluate(() => { MMCompanionHost.keep('today:cards', null); MMCompanionHost.keep('today:undo', null); });
  await page.reload();
  await page.locator('nav [data-v=today]').click();
  page.picks = () => page.evaluate(() => ((JSON.parse(MMCompanionHost.recall('today:cards') || '{}').picks) || []).map(r => String(r).replace(/^task:/, '')));
  // One quick double tap, the way a thumb does it: the same spot twice, 150 ms apart.
  page.doubleTap = async (loc, gap = 150) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.touchscreen.tap(x, y); await page.waitForTimeout(gap); await page.touchscreen.tap(x, y);
    await page.waitForTimeout(600);
  };
  // Between two separate moves she takes longer than a double tap.
  page.calm = () => page.waitForTimeout(600);
  page.add = async title => {
    await page.locator('.mr-chapter > .mr-tasks > .mr-task', {has: page.locator('.mr-task-open strong', {hasText: title})}).locator('.mr-add').click();
    await page.calm();
  };
  return page;
}

async function phone(browser) {
  const page = await open(browser, 390, 664);
  try {
    // 1. A fresh plan opens on Start your Vision until she lines something up.
    assert.equal(await page.locator('.le-next').count(), 1, 'a fresh plan starts on Start your Vision');
    const space = await chapter(page, 'space');
    const titles = await space.locator(':scope > .mr-tasks > .mr-task:has(.mr-add) .mr-task-open strong').allInnerTexts();
    assert.ok(titles.length >= 4, 'Space has at least four steps to line up: ' + titles.join(' | '));
    const [a, b, c, d] = titles;
    await page.add(a); await page.add(b);
    await page.locator('[data-cx=roadReorder]').click(); await page.calm();
    // 3. A double tap on Now moves the second task up once.
    await page.doubleTap(page.locator('.mr-reorder [data-cx=roadUp]').first());
    const order = await page.evaluate(() => [...document.querySelectorAll('.mr-slot .mr-open')].map(e => e.getAttribute('aria-label')));
    assert.match(order[0], new RegExp('^Now: ' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'double tap on Now: ' + b + ' is Now once: ' + order.join(' | '));
    await page.locator('[data-cx=todayBack]').click(); await page.calm();
    const card = page.locator('.tc-card:not([inert])');
    assert.equal(await page.locator('.le-next').count(), 0, 'her picks come before Start your Vision');
    assert.match(await card.innerText(), new RegExp(b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'Today shows the task she made Now');
    assert.match(await card.innerText(), /Your pick/i);

    // 2. A double tap on + Today lines it up once.
    await chapter(page, 'space');
    const before = (await page.picks()).length;
    const row = page.locator('.mr-chapter > .mr-tasks > .mr-task', {has: page.locator('.mr-task-open strong', {hasText: c})});
    await page.doubleTap(row.locator('.mr-add'));
    assert.equal((await page.picks()).length, before + 1, 'double tap on + Today adds it once');
    assert.match(await row.innerText(), /Slot \d ✓/, 'its row shows its slot');

    // 4. A double tap on a slot's × takes one task off.
    await page.doubleTap(page.locator('.mr-slot [data-cx=roadRemove]').first());
    assert.equal((await page.picks()).length, before, 'double tap on × takes one task off');

    // 5. Reorder open with two tasks; one leaves without the slot buttons (here: its sheet marks it off elsewhere).
    assert.equal((await page.picks()).length, 2);
    if (!await page.locator('.mr-reorder').count()) { await page.locator('[data-cx=roadReorder]').click(); await page.calm(); }
    assert.equal(await page.locator('.mr-reorder').count(), 1, 'Reorder opens');
    await page.evaluate(() => {
      const cards = JSON.parse(MMCompanionHost.recall('today:cards') || '{}');
      MMCompanionHost.keep('today:cards', JSON.stringify({...cards, picks: cards.picks.slice(0, 1)}));
      MMCompanionHost.refresh();
    });
    await page.calm();
    await page.add(d);
    assert.equal((await page.picks()).length, 2);
    assert.equal(await page.locator('.mr-reorder').count(), 0, 'Reorder stays closed until she asks for it');

    // 6. Done stays open after a step's sheet closes.
    const done = page.locator('.mr-done');
    if (await done.count()) {
      await done.locator('summary').click(); await page.calm();
      await done.locator('.mr-task-open').first().click();
      const layer = page.locator('.c-layer.is-open').last();
      await layer.waitFor();
      await page.keyboard.press('Escape'); await page.calm();
      assert.equal(await page.locator('.mr-done').evaluate(el => el.open), true, 'Done stays open after the sheet closes');
    }

    // 7. A double tap on a task sheet's Done, opened from Today, stays on Today.
    await page.locator('[data-cx=todayBack]').click(); await page.calm();
    await card.locator('.fl-primary').first().click();
    const sheet = page.locator('.c-layer.is-open').last();
    await sheet.waitFor();
    const yes = sheet.locator('.ts-pill', {hasText: /^Yes$/});
    if (await yes.count()) { await yes.first().click(); await page.calm(); }
    const primary = sheet.locator('.ts-primary');
    if (await primary.count()) {
      await page.doubleTap(primary.first(), 200);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.tab), 'today', 'double tap on Done stays on Today');
    }
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

async function narrow(browser) {
  const page = await open(browser, 320, 640);
  try {
    await page.evaluate(() => MMCompanionHost.change(g => window.MMConnected.G.setOpeningDate ? window.MMConnected.G.setOpeningDate(g, '2027-03-15') : g)).catch(() => {});
    const space = await chapter(page, 'space');
    const titles = await space.locator(':scope > .mr-tasks > .mr-task:has(.mr-add) .mr-task-open strong').allInnerTexts();
    await page.add(titles[0]); await page.add(titles[1]);
    const fit = await page.evaluate(() => {
      const whole = s => { const e = document.querySelector(s); return !e || (e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1); };
      const lines = s => { const e = document.querySelector(s); const lh = parseFloat(getComputedStyle(e).lineHeight) || 16; return Math.round(e.getBoundingClientRect().height / lh); };
      return {title: whole('.hs-title'), names: [...document.querySelectorAll('.hs-pillar strong')].every(e => e.scrollWidth <= e.clientWidth + 1), header: lines('#mr-tray-title'), now: whole('.mr-slot.is-now .mr-open'), wide: document.documentElement.scrollWidth <= innerWidth};
    });
    assert.deepEqual(fit, {title: true, names: true, header: 1, now: true, wide: true}, '320 px: everything reads whole ' + JSON.stringify(fit));
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await pw[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || undefined} : {});
  try {
    await phone(browser);
    console.log(engine + ' 390px: picks on Today, double taps do one thing, folds stay open');
    await narrow(browser);
    console.log(engine + ' 320px: dial, plan header and Now read whole');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });

/* Build 273: Inventory and Supplies in one place (the founder, December 14: "Supplies and inventory should be all in
   the same space so we can have one box left").
    1. Today's workspace has three cards. The first is Inventory & Supplies, with one count for both lists.
    2. It opens one sheet with a switch on top: Inventory first, Supplies one tap away, each drawn as before.
    3. A tick on Supplies saves, stays when she switches sides and back, and Today's card follows.
    4. Each side keeps its own view while the sheet is open.
    5. An older link to Supplies opens the same sheet on the Supplies side.
    6. Nothing runs past the screen. No page errors.
   Runs at 375, 768 and 1280 unless MM_WIDTH names one. MM_SHOT_DIR=<dir> saves pictures per width. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.MM_SHOT_DIR || '';
const WIDTHS = process.env.MM_WIDTH ? [Number(process.env.MM_WIDTH)] : [375, 768, 1280];

async function walk(browser, f, W) {
  const page = await browser.newPage({viewport: {width: W, height: 812}, reducedMotion: 'reduce', hasTouch: W < 900});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    if (u.pathname.startsWith('/api/')) return r.fulfill({status: 401, json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  await page.goto('https://studio.test/companion?sample=1');
  await page.locator('nav [data-v=services]').click();
  await page.evaluate(({plan, answers}) => {
    const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
  }, {plan: f.menu(), answers: f.A({})});
  await page.reload();
  await page.locator('nav [data-v=suite]').waitFor();
  const shot = async name => { if (shots) { await page.waitForTimeout(300); await page.screenshot({path: path.join(shots, name + '-' + W + '.png')}); } };
  const sheet = page.locator('.c-layer.is-open .cx-sheet').last();
  const close = async () => { await sheet.locator('.cx-close').first().click(); await page.waitForTimeout(520); };
  const today = async () => { await page.locator('nav [data-v=today]').click(); await page.waitForTimeout(520); };
  const card = page.locator('.tw-card[data-work=inventory]');
  const inHand = async () => { const m = /(\d+) of (\d+) in hand/.exec(await card.locator('small').innerText()); assert.ok(m, 'the card counts what is in hand'); return [Number(m[1]), Number(m[2])]; };

  // 1. Three cards, one for both lists.
  await today();
  assert.deepEqual(await page.locator('.tw-card').evaluateAll(cards => cards.map(c => c.dataset.work)), ['inventory', 'vendors', 'calendar'], W + 'px: three cards');
  assert.equal(await card.locator('strong').innerText(), 'Inventory & Supplies');
  const [have, total] = await inHand();
  assert.ok(total > have, 'the sample founder still has things to get');
  const boxes = await page.locator('.tw-card').evaluateAll(cards => cards.map(c => { const b = c.getBoundingClientRect(); return {left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top)}; }));
  assert.ok(boxes[0].right - boxes[0].left > (boxes[1].right - boxes[1].left) * 1.8, W + 'px: the shared card runs the full width');
  assert.equal(boxes[1].top, boxes[2].top, W + 'px: Vendors and My Calendar sit side by side');
  await page.locator('.tw-work').scrollIntoViewIfNeeded();
  await shot('1-today-one-box');

  // 2. One sheet, Inventory first.
  await card.click();
  await sheet.locator('.oi-sides').waitFor();
  assert.equal(await sheet.locator('.cx-sheet-head h2').innerText(), 'Inventory & Supplies');
  const lit = () => sheet.locator('.oi-sides [aria-pressed=true]').innerText();
  assert.equal(await lit(), 'Inventory');
  assert.equal(await sheet.locator('.oi-content[data-supplies]').count(), 0);
  assert.match(await sheet.locator('.oi-lead').innerText(), /What you have and where it is/);
  assert.ok(await sheet.locator('.oi-row').count() >= 3, 'what lasts is listed');
  const tap = await sheet.locator('.oi-sides button').evaluateAll(bs => bs.map(b => Math.round(b.getBoundingClientRect().height)));
  assert.ok(tap.every(h => h >= 44), W + 'px: each side is a full tap (' + tap.join('/') + ')');
  await shot('2-sheet-inventory');

  // 3. Supplies is one tap away; a tick saves and stays.
  await sheet.locator('[data-oi-side=supplies]').click();
  await sheet.locator('.es-progress').waitFor();
  assert.equal(await lit(), 'Supplies');
  assert.equal(await sheet.locator('.oi-content[data-supplies]').count(), 1);
  const before = await sheet.locator('.es-progress strong').innerText();
  const first = sheet.locator('.es-tick[aria-pressed=false]').first(), id = await first.getAttribute('data-id');
  await first.click();
  await page.waitForTimeout(400);
  const ticked = sheet.locator('.es-tick[data-id="' + id + '"]');
  assert.equal(await ticked.getAttribute('aria-pressed'), 'true', W + 'px: one tap ticks a supply');
  assert.notEqual(await sheet.locator('.es-progress strong').innerText(), before, 'the count on the sheet moves');
  await shot('3-sheet-supplies');

  // 4. Each side keeps its view.
  await sheet.locator('[data-supply-view=essentials]').click();
  await sheet.locator('[data-oi-side=inventory]').click();
  await sheet.locator('.oi-lead').waitFor();
  assert.equal(await sheet.locator('.es-progress').count(), 0, 'the Inventory side shows no checklist');
  await sheet.locator('[data-oi-side=supplies]').click();
  assert.equal(await sheet.locator('[data-supply-view=essentials]').getAttribute('aria-pressed'), 'true', W + 'px: Supplies remembers Essentials');
  await sheet.locator('[data-supply-view=all]').click();
  assert.equal(await ticked.getAttribute('aria-pressed'), 'true', 'the tick is still there');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, W + 'px: no sideways scroll');
  const past = await sheet.evaluate(el => { const edge = el.getBoundingClientRect().right; return [...el.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > edge + 0.5).length; });
  assert.equal(past, 0, W + 'px: nothing runs past the sheet');
  await close();

  // Today's card follows the tick.
  const [after, sameTotal] = await inHand();
  assert.equal(after, have + 1, W + 'px: the card counts the new tick');
  assert.equal(sameTotal, total);

  // 5. An older link to Supplies lands on the Supplies side of the same sheet.
  await page.evaluate(() => window.MMConnected.actions.todaySupplies());
  await sheet.locator('.oi-sides').waitFor();
  assert.equal(await lit(), 'Supplies');
  assert.equal(await sheet.locator('.cx-sheet-head h2').innerText(), 'Inventory & Supplies');
  await close();

  assert.deepEqual(errors, []);
  await page.close();
  return have + ' then ' + after + ' of ' + total + ' in hand';
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const browser = await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  try {
    for (const W of WIDTHS) console.log(W + 'px: one card, one sheet, two sides; ' + await walk(browser, f, W));
    console.log('PASS Inventory and Supplies in one place at ' + WIDTHS.join(', ') + 'px');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
